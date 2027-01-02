// Entrar em todo o lado: as lojas com letreiro têm a porta aberta às horas de serviço, e nas casas bate-se à porta e alguém vem abrir.
// O que se vê da rua está em js/portas/frente.js; quem mora e quem atende em gente.js; bater à porta e a casa por dentro em casa.js;
// as salas das outras lojas em salas.js e o que lá se faz em servicos.js. As cantinas usam a sala de js/lojas.
import * as THREE from 'three';
import { Frentes, ergue, TIPO } from '../portas/frente.js';
import { lojasDaRua, aberta, horas } from '../portas/ramos.js';
import { Vizinhos } from '../portas/casa.js';
import { sala as salaDe } from '../portas/salas.js';
import { Servicos } from '../portas/servicos.js';
import { tinta, acaso } from '../portas/gente.js';
import { TINTAS } from '../casas/plantas.js';
import { gesto } from '../gente/gestos.js';
import { leve } from '../ficheiros.js';
import { G as FG } from '../physics.js';
const { abs, sin, cos, floor, hypot, max, atan2 } = Math, GR = 32, ck = (i, j) => (i + 200) * 4096 + j + 200;
const FECHA = 0.5, EMPURRA = 0.28; // segundos: a folha da porta a fechar; andar contra a porta até se entrar sozinho

export default class Portas {
  constructor(g) {
    const c = g.city, n = this.n = g.n; this.g = g; this.L = lojasDaRua(c); this.C = c.portas; this.C.fecha(this.L.map(l => l.b)); this.C.vazio = (x, y, z) => (g.phys.steps > 2 ? !g.phys.cast(x, y, z, 0, 1, 0, 0.05, FG.RAY_STATIC) : null); const tel = leve(g.Q);
    this.R = tel ? 40 : 64; this.RC = tel ? 24 : 40; this.MAX = tel ? 14 : 36; this.G = new Map(); for (const l of this.L) { const k = ck(floor(l.x / GR), floor(l.z / GR)); (this.G.get(k) || this.G.set(k, []).get(k)).push(l); }
    this.F = new Frentes(g, this.R); this.pecas = new Map(); this.t = 0; this.ux = 1e9; this.uz = 0; this.sig = ''; this.aqui = []; this.abertas = new Set(); this.viva = null; this.fch = null; this.emp = 0; this.V = new Vizinhos(this); this.S = new Servicos(this);
    // As salas da rua e das casas são muitas: cada uma ergue-se à entrada e deita-se abaixo à saída
    n.ouve('saiu', (id, s) => { const casa = id.startsWith('vizinho:'); if (casa) this.V.saiu(s); else this.V.comprou(); if (casa || s.rua) { s.desmonta(); n.salas.delete(id); } });
  }
  guarda() { const v = this.V.guarda(), s = this.S.guarda(); return v || s ? { ...(v && { v }), ...(s && { s }) } : undefined; }
  carrega(o) { this.larga(); this.V.carrega(o?.v); this.S.carrega(o?.s); }

  // ---------- O que se vê da rua ----------
  *porPerto(x, z, r) { for (let i = floor((x - r) / GR); i <= floor((x + r) / GR); i++) for (let j = floor((z - r) / GR); j <= floor((z + r) / GR); j++) for (const l of this.G.get(ck(i, j)) || []) { const d = hypot(l.x - x, l.z - z); if (d < r) yield [d, l]; } }
  degrau(x, y, z, nx, nz) { return y - this.g.city.ground(x + nx * 0.9, z + nz * 0.9); }
  peca(k, f) { let p = this.pecas.get(k); if (!p) { if (this.pecas.size > 360) this.pecas.clear(); this.pecas.set(k, p = ergue(f())); } return p; }
  daLoja(l, a) { return this.peca('l' + l.n + (a ? 'a' : 'f'), () => { const b = l.b; return { ...b, k: l.k, D: l.D, cor: l.parede, faixa: l.faixa, luz: true, aberta: a, grade: l.faixa, aro: l.faixa, degrau: this.degrau(b.x, b.y, b.z, b.nx, b.nz) }; }); }
  daCasa(q, luz, viva) { return this.peca(`c${q.k}${luz ? 'l' : ''}${viva ? 'v' : ''}`, () => { const H = this.C.casas[q.casa], T = TINTAS[tinta(H)]; return { ...q, w: 0.5, h: 2.15, k: TIPO.casa, D: 3.1 + H.sd * 0.9, cor: T.a, faixa: T.b, luz, viva, folha: q.cor, aberta: true, degrau: 0 }; }); }
  // Há porta de loja neste pedaço de passeio? As cenas da rua (js/gente/cenas.js) não se põem à frente dela
  tapa(x, z, r) { return !this.porPerto(x, z, r + 0.9).next().done; }
  // Quem está à volta: as lojas mais perto, abertas ou fechadas, e as casas que têm a porta aberta para a rua
  junta() {
    const g = this.g, P = g.focus, h = g.sky.hour, L = []; for (const q of this.porPerto(P.x, P.z, this.R)) L.push(q); L.sort((a, b) => a[0] - b[0]); if (L.length > this.MAX) L.length = this.MAX; this.aqui = L.filter(q => q[0] < 14).map(q => q[1]);
    const S = L.map(([, l]) => { const a = aberta(l, h); return ['l' + l.n + a, () => this.daLoja(l, a)]; }), v = this.viva; if (v && !v.folha1) S.push(['v' + v.k, () => this.daCasa(v, h > 17.5 || h < 6.5, true)]); this.abertas.clear();
    if (h > 6.6 && h < 19.4) { const dia = this.V.dia, C = this.C; for (const q of C.perto(P.x, P.z, this.RC, 400)) { const H = C.casas[q.casa], x = acaso(q.casa, dia); if (x > 0.16 || q.k !== H.de + floor(x / 0.16 * H.n)) continue; this.abertas.add(q.k); if (v?.k !== q.k) S.push(['c' + q.k, () => this.daCasa(q, false, false)]); } }
    this.ux = P.x; this.uz = P.z; const s = S.map(q => q[0]).join(); if (s === this.sig) return; this.sig = s; this.F.poe(S.map(q => q[1]()));
  }
  // ---------- A porta de casa que está a mexer: uma de cada vez ----------
  folha(v) { this.fv = v; const f = this.viva?.folha1; /* uma porta de apartamento mexe a sua folha */ if (f) f(v); else this.F.uFolha.value = v; }
  abre(q, v = 0) { this.fch = null; if (this.viva !== q) this.viva?.folha1?.(0); this.viva = q; this.folha(v); if (!q.folha1) this.junta(); }
  fechaEm(seg) { if (this.viva) this.fch = { t: seg }; }
  larga() { this.fch = null; if (!this.viva) return; this.viva.folha1?.(0); this.viva = null; this.t = 0; this.ux = 1e9; }
  fecha(dt) {
    const c = this.fch, q = this.viva; if (!c || (c.t -= dt) > 0) return; if (!c.v) { c.v = 1; this.g.audio.porta?.('madeiraFecha', q.x, q.y + 1, q.z); } const v = max(0, this.fv - dt / FECHA); this.folha(v); if (!v) this.larga();
  }

  // ---------- À porta, a pé ----------
  // Está a andar para (nx, nz)?
  anda(nx, nz) { const I = this.g.input, a = this.g.player.cam.yaw, x = I.moveY * sin(a) - I.moveX * cos(a), z = I.moveX * sin(a) + I.moveY * cos(a); return x * nx + z * nz > 0.55; }
  porta(dt) {
    const g = this.g, n = this.n, J = g.player, P = J.pos, h = g.sky.hour; let l = null, m = 1.75, u = 0; for (const q of this.aqui) { const b = q.b, dx = P.x - b.x, dz = P.z - b.z, d = dx * b.nx + dz * b.nz, k = dx * b.nz - dz * b.nx; if (d > 0 && d < m && abs(k) < b.w + 0.3 && abs(P.y - b.y) < 1.2) { m = d; l = q; u = k; } }
    if (l) {
      const a = aberta(l, h); if (n.accao('porta:loja', a ? `Entrar · ${l.nome}` : `Fechado · ${horas(l)}`, { d: 0.3 + m * 0.4 })) { if (a) this.entra(l); else this.batente(l); return; }
      const R = n.m.roubos; if (!a && R?.pode() && n.accao('porta:arromba', 'Arrombar a porta', { tecla: 'G', d: 0.3 + m * 0.4 })) { R.porta(l, l.b, () => this.entra(l, true)); return; }
      if (a && m < 0.62 && abs(u) < l.b.w - 0.1 && this.anda(-l.nx, -l.nz)) { if ((this.emp += dt) > EMPURRA) { this.emp = 0; this.entra(l); } } else this.emp = 0; return;
    }
    this.emp = 0; if (J.speed > 5.2) return; const q = this.C.perto(P.x, P.z, 1.7, 3).find(q => { const dx = P.x - q.x, dz = P.z - q.z; return dx * q.nx + dz * q.nz > 0.1 && abs(dx * q.nz - dz * q.nx) < 0.85 && abs(P.y - q.y) < 1.2 && sin(J.yaw) * -q.nx + cos(J.yaw) * -q.nz > 0.2; }); if (q) this.V.aviso(q);
  }
  batente(l) { const g = this.g, b = l.b; gesto(g, 'mexe', { seg: 0.9, alvo: new THREE.Vector3(b.x, b.y + 1.2, b.z) }); g.audio.porta?.('chapa', b.x, b.y + 1.2, b.z); }
  // vazia: por uma porta arrombada, com a loja fechada
  async entra(l, vazia) {
    const n = this.n; if (this.indo) return; this.indo = true; try { const s = this.sala(l); if (!s) return; s.rua = l; s.vazia = !!vazia; n.salas.set(s.id, s); if (!await s.entra()) { s.desmonta(); n.salas.delete(s.id); } } catch (e) { n.erro('portas', e); } finally { this.indo = false; }
  }
  sala(l) { return l.t === 'cantina' ? this.n.m.lojas?.daRua(l) : salaDe(l, this); }
  // Também se sai a andar: contra a porta, sem carregar em nada. De uma loja com coisas por pagar no saco, não
  saida(dt) {
    const g = this.g, s = this.n.dentro, P = g.player.pos, x = P.x - s.O.x - s.saidaP[0], z = P.z - s.O.z; if (abs(x) < 0.55 && z > s.F / 2 - 0.72 && s === this.n.dentro && (!s.itens?.length || s.vazia) && this.n.livre() && !this.n.act && this.anda(0, 1)) { if ((this.emp += dt) > EMPURRA) { this.emp = 0; s.sai(); } } else this.emp = 0;
  }
  // A cantina aberta mais perto de um sítio
  cantina(x, z) { const h = this.g.sky.hour; let b = null, m = 420; for (const l of this.L) if (l.t === 'cantina' && aberta(l, h)) { const d = hypot(l.x - x, l.z - z); if (d < m) { m = d; b = l; } } return b; }
  update(dt) {
    const g = this.g, n = this.n, s = n.dentro; if (s) { if (s.rua || s.predio || s.id.startsWith('vizinho:')) this.saida(dt); if (s.predio) { this.fecha(dt); this.V.update(dt); } return; }
    this.t -= dt; if (this.t < 0 && (hypot(g.focus.x - this.ux, g.focus.z - this.uz) > 2.5 || this.t < -2)) { this.t = 0.22; this.junta(); } this.fecha(dt); this.V.update(dt);
    if (n.livre({ sala: false }) && !g.police.level && !g.missions.run && !n.act) this.porta(dt); else this.emp = 0;
  }
}
