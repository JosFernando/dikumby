// Roubar uma loja pede uma ferramenta. De dia, com gente ao balcão, é preciso uma arma; de noite, com a porta fechada, um pé-de-cabra
// (depressa e com barulho) ou uma gazua (devagar e calado), e a gazua abre também a caixa do dinheiro. O cofre do Banco da Baía só vai
// com berbequim ou com uma carga (js/bancos/assalto.js). Aqui está o que se leva, quem vende, o alarme e o que cada casa lembra.
// Igrejas, postos médicos, escolas e o memorial ficam de fora: não têm porta de loja (js/portas/ramos.js).
import * as THREE from 'three';
import { el } from '../nucleo.js';
import { ALTO } from '../interior.js';
import { ARMA, LISTA } from '../armas/lista.js';
import { caixa } from '../roubos/pecas.js';
import { fmtKz, clamp } from '../util.js';
const { sin, cos, hypot, max, min, ceil, random, round } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const FERRA = [
  { id: 'gazua', nome: 'Gazua', desc: 'Abre caixas do dinheiro e portas, sem barulho. Se falhares duas vezes, parte.', preco: 300, max: 9 },
  { id: 'pe', nome: 'Pé-de-cabra', desc: 'Abre a porta de uma loja fechada num instante. Faz barulho e não se gasta.', preco: 1500, max: 1 },
  { id: 'berbequim', nome: 'Berbequim', desc: 'Fura o cofre do banco. Demora, mas o alarme não vem mais cedo. Não se gasta.', preco: 6000, max: 1 },
  { id: 'carga', nome: 'Carga', desc: 'Rebenta o cofre do banco em segundos. A polícia ouve e vem mais depressa.', preco: 3500, max: 3 },
], FER = Object.fromEntries(FERRA.map(f => [f.id, f]));
// Quanto há na caixa de cada género de casa: [menos, mais]
const FUNDO = { comida: [1100, 2600], farmacia: [1600, 3400], salao: [800, 1900], roupa: [1400, 3200], oficina: [1200, 2800], hotel: [2200, 4600], telefones: [2400, 5200], ferragem: [1700, 3600], moveis: [2400, 5000], banco: [1900, 4200], ginasio: [1000, 2300], cinema: [1800, 3800], discos: [900, 2100], fotos: [900, 1900], livros: [800, 1800] };
const MEMORIA = 3, CALADO = 75, BARULHO = 38, HA = 9;
const CSS = `#roubo{align-self:center;background:rgba(14,20,24,.78);padding:5px 14px;border-radius:4px;font:700 17px/1.25 var(--ui);color:#ffe2b0;font-variant-numeric:tabular-nums}#roubo.ja{color:#fff;background:rgba(170,34,24,.86)}.toque #roubo{font-size:15px;padding:3px 11px}`;

export default class Roubos {
  constructor(g) {
    const n = g.n; this.g = g; this.n = n; this.zera(); n.estilo('roubos', CSS); n.ouve('saiu', (id, s) => this.saiu(id, s)); for (const q of ['morto', 'detido', 'comeca']) n.ouve(q, () => this.larga());
    n.dica({ id: 'roubos', grupo: 'Armas', titulo: 'Cada roubo pede a sua ferramenta', txt: 'De dia, uma <b>arma</b>. De noite, <b>pé-de-cabra</b> ou <b>gazua</b> na porta e gazua na caixa. No cofre do banco, <b>berbequim</b> ou <b>carga</b>.' });
  }
  zera() { this.t = {}; this.mem = {}; this.nt = null; this.al = null; this.pT = 0; this.chip(); }
  guarda() { const o = {}; if (Object.values(this.t).some(Boolean)) o.f = { ...this.t }; if (Object.keys(this.mem).length) o.m = { ...this.mem }; return Object.keys(o).length ? o : undefined; }
  carrega(o) { this.zera(); for (const f of FERRA) { const k = clamp(+o?.f?.[f.id] | 0, 0, f.max); if (k) this.t[f.id] = k; } for (const id in o?.m || {}) if (/^[a-z0-9:]{1,24}$/.test(id) && Number.isFinite(+o.m[id])) this.mem[id] = +o.m[id]; }
  larga() { this.nt = null; this.al = null; this.chip(); }
  get dia() { return this.n.m.perfil?.dia ?? 0; }
  tem(id) { return this.t[id] | 0; }
  // Devolve quantas entraram mesmo
  da(id, k = 1) { const f = FER[id]; if (!f) return 0; const q = min(f.max, this.tem(id) + k) - this.tem(id); if (q > 0) this.t[id] = this.tem(id) + q; return max(0, q); }
  gasta(id) { if (this.tem(id)) this.t[id]--; if (!this.t[id]) delete this.t[id]; }
  // Para a roda do que se leva (js/armas/roda.js)
  leva() { return FERRA.filter(f => this.tem(f.id)).map(f => ({ id: 'ferra:' + f.id, ferra: f.id, tipo: 'ferra', nome: f.nome, n: this.tem(f.id), desc: f.desc })); }
  // Assaltada há pouco tempo: a caixa está vazia e a fechadura é nova
  ha(id) { const d = this.mem[id]; if (d === undefined) return false; if (this.dia - d >= MEMORIA || this.dia < d) { delete this.mem[id]; return false; } return true; }
  marca(id) { this.mem[id] = this.dia; const L = Object.keys(this.mem); if (L.length > 40) delete this.mem[L.reduce((a, b) => (this.mem[a] <= this.mem[b] ? a : b))]; }
  cenas() { return this.C ||= import('../roubos/cenas.js').then(C => { this.n.estilo('trinco', C.CSS); return C; }, e => { this.C = null; this.g.hud.toast('Sem rede. Tenta outra vez.', 'alerta'); throw e; }); }

  // ---------- Quem vende ----------
  loja(ids, titulo, sub, caro = 1) {
    const n = this.n; return n.menu({ titulo, sub, voltar: 'Já chega', itens: () => ids.map(id => { const f = FER[id], k = this.tem(id), cheio = k >= f.max; return { nome: f.max > 1 && k ? `${f.nome} · levas ${k}` : f.nome, desc: f.desc, preco: cheio ? 0 : n.preco('arma', round(f.preco * caro / 50) * 50), valor: cheio ? f.max > 1 ? 'Não cabe mais' : 'Já tens' : '', ok: !cheio, fica: true, faz: () => { this.da(id); this.g.audio.ruido?.('o_fecho', 0.5); this.g.save(); } }; }) }).espera;
  }
  precisaArma() { return this.falta('Com gente ao balcão, só com uma arma de fogo ou uma lâmina. De noite, com a loja fechada, chega uma gazua.', [], true); }
  faisca() { return this.n.m.armas?.loja?.fp; }
  falta(txt, ids = [], arma) {
    const g = this.g, n = this.n, F = this.faisca(), l = ids.some(i => i !== 'gazua' && i !== 'carga') ? n.m.lote?.ferragem?.() : null; g.audio.ui?.(2); return n.menu({ titulo: arma ? 'Falta-te uma arma' : 'Falta-te uma ferramenta', sub: txt, voltar: 'Está bem', itens: [F && { nome: 'Marcar o Faísca no mapa', desc: 'Vende tudo da mala do carro, sem perguntas.', faz: () => { g.userGoal(F.x, F.z); g.hud.toast('Caminho marcado: Faísca'); } }, l && { nome: `Marcar ${l.nome}`, desc: 'Vende pé-de-cabra e berbequim ao balcão.', faz: () => { g.userGoal(l.x, l.z); g.hud.toast(`Caminho marcado: ${l.nome}`); } }].filter(Boolean) });
  }
  // A melhor arma para mostrar a alguém: a que está na mão, senão uma de fogo, senão uma de perto
  // A chave de rodas toda a gente a tem: não assusta quem está ao balcão
  serve(id) { const W = this.n.m.armas, a = ARMA[id]; return !!a && !!W?.tem(id) && (a.mun ? a.grupo !== 6 : a.tipo === 'perto' && id !== 'chave'); }
  arma() { const W = this.n.m.armas; if (!W) return null; const s = id => this.serve(id); return s(W.id) ? W.id : s(W.ult) ? W.ult : (LISTA.find(a => a.mun && s(a.id)) || LISTA.find(a => s(a.id)))?.id || null; }

  // ---------- Uma porta fechada ----------
  pode() { const g = this.g, n = this.n; return !g.missions.run && !g.police.level && !n.act && !g.player.emb && !!n.m.armas; }
  // F: a porta { x, y, z, nx, nz, w }; entra(): abre a sala sem ninguém. l: { id, nome }
  porta(l, F, entra) {
    if (this.ha(l.id)) { this.g.hud.toast('Puseram um cadeado novo depois do assalto', 'alerta'); return; } const pe = this.tem('pe'), gz = this.tem('gazua'); if (!pe && !gz) return void this.falta('A porta está trancada. Abre com uma gazua ou com um pé-de-cabra.', ['gazua', 'pe']); const vai = com => this.arromba(l, F, com, entra).catch(e => this.n.erro('roubos', e)); if (!pe || !gz) return void vai(pe ? 'pe' : 'gazua');
    this.n.menu({ titulo: l.nome, sub: 'Fechada, sem ninguém lá dentro', voltar: 'Deixar estar', itens: [{ nome: 'Com a gazua', desc: 'Calado: tens mais tempo até o alarme tocar', faz: () => vai('gazua') }, { nome: 'Com o pé-de-cabra', desc: 'Num instante, mas ouve-se na rua toda', faz: () => vai('pe') }] });
  }
  async arromba(l, F, com, entra) {
    const g = this.g, n = this.n, C = await this.cenas(); if (g.player.emb || g.player.car || !this.pode() || hypot(g.player.pos.x - F.x, g.player.pos.z - F.z) > 4) return; n.m.armas.escolhe('maos', 1);
    C.porta(this, F, com, ok => { if (com === 'pe') { const P = g.player.pos; n.avisa('crime', 'arromba', { x: P.x, z: P.z, grau: 0.35, serio: false, autor: g.player, porque: 'Arrombaste uma loja' }); } if (!ok) return; this.nt = { id: null, l, com, t: com === 'pe' ? BARULHO : CALADO, kz: 0 }; n.daqui(0.12, () => entra()); });
  }
  // ---------- Lá dentro, nas lojas da rua (js/portas/salas.js) ----------
  poe(s, l) {
    const b = s.cofrinho; s.cx = null; if (!b) return; const [x, y, z, yaw] = b, m = caixa(this.g); m.position.set(x, y, z); m.rotation.y = yaw; s.grupo.add(m); s.cx = { m, x, y, z, yaw, pe: [x + sin(yaw) * 0.68, z + cos(yaw) * 0.68] }; if (this.ha(l.id)) for (const q of m.notas) q.visible = false;
  }
  kz(l) { const [a, b] = FUNDO[l.t] || [900, 2200]; return round((a + (b - a) * random()) / 50) * 50; }
  dentro(s, l, dt) {
    if (s.cx === undefined && s.grupo) this.poe(s, l); const g = this.g, n = this.n, p = g.player; if (p.emb || !n.livre() || n.act || g.missions.run) { this.pT = g.time; return; } if (p.speed > 0.8) this.pT = g.time; const c = s.cx, x = p.pos.x - s.O.x, z = p.pos.z - s.O.z; void dt; if (!c) return;
    const d = hypot(x - c.pe[0], z - c.pe[1]), pronto = s.vazia || g.time - this.pT > 0.9; if (d < 1.25 && pronto && !s.roubada && !this.ha(l.id) && (s.vazia || s.e && !s.e.gone && s.e.st !== 'rag') && n.accao('caixa', s.vazia ? 'Abrir a caixa do dinheiro' : 'Assaltar a caixa', { tecla: 'G', d: 0.5 + d * 0.2 })) this.caixa(s, l).catch(e => n.erro('roubos', e));
    const A = s.atm; if (A && s.vazia && !s.semNotas) { const e = hypot(x - A[0], z - A[1]); if (e < 1.1 && n.accao('atm', 'Abrir a caixa automática', { tecla: 'G', d: 0.4 + e * 0.2 })) this.atm(s, l, A).catch(q => n.erro('roubos', q)); }
  }
  // Onde estão as coisas da caixa, no mundo
  alvos(m, pe, yaw) {
    const w = (v, o = V()) => m.localToWorld(o.copy(v)); m.updateWorldMatrix(true, true); return { alvo: w(m.fecho), pe, yaw, abre: k => m.abre(k), pega: (o, k) => { const a = 1.75 * k; return w(V(-0.06, 0.13 + sin(a) * 0.24, -0.12 + cos(a) * 0.25), o); }, borda: o => w(V(-0.185, 0.1, 0.07), o), nota: (o, i) => w(V(-0.1 + 0.1 * (i % 3), 0.12, 0), o), leva: i => { const q = m.notas[i]; if (q) q.visible = false; }, n: 3 };
  }
  async caixa(s, l) {
    const g = this.g, n = this.n, dia = !s.vazia, arma = dia && this.arma(); if (dia && !arma) return void this.precisaArma(); if (!dia && !this.tem('gazua')) return void this.falta('A caixa tem fechadura. Abre com uma gazua.', ['gazua']);
    const C = await this.cenas(); if (n.dentro !== s || g.player.emb) return; s.roubada = s.assalto = true; if (dia && !await C.ameaca(this, s, arma)) { s.roubada = s.assalto = false; C.baixa(s); return; }
    C.dinheiro(this, { ...this.alvos(s.cx.m, { x: s.O.x + s.cx.pe[0], z: s.O.z + s.cx.pe[1] }, s.cx.yaw + Math.PI), trancada: !dia, pinos: 3, kz: round(this.kz(l) * (dia ? 1 : 0.8) / 50) * 50 }, (ok, kz) => { if (dia) { this.alarme(s, l, ARMA[arma]?.mun ? 2.1 : 1.6); n.daqui(0.5, () => C.baixa(s)); } else if (!kz) s.roubada = s.assalto = false; if (kz) { this.marca(l.id); this.ganha(kz, dia ? 'Assalto à caixa' : 'Da caixa'); } });
  }
  async atm(s, l, A) {
    if (!this.tem('gazua')) return void this.falta('A caixa automática tem fechadura. Abre com uma gazua.', ['gazua']); const C = await this.cenas(), g = this.g, n = this.n; if (n.dentro !== s || g.player.emb) return; const y = ALTO, x = s.O.x - 4.09, z = s.O.z + A[1]; s.semNotas = true;
    C.dinheiro(this, { alvo: V(x + 0.02, y + 1.02, z - 0.3), pe: { x: x + 0.68, z }, yaw: -Math.PI / 2, trancada: true, pinos: 4, nota: (o, i) => o.set(x + 0.03, y + 0.92 + (i % 2) * 0.02, z + 0.06 * (i - 1)), n: 4, kz: round((1800 + 1800 * random()) / 50) * 50 }, (ok, kz) => { if (kz) this.ganha(kz, 'Da caixa automática'); else s.semNotas = false; this.alarme(s, l, 1.3); });
  }
  ganha(kz, motivo) { const g = this.g; if (this.nt) this.nt.kz += kz; g.stats.caixas = (g.stats.caixas || 0) + 1; this.n.recebe(kz, motivo); g.save(); }
  // ---------- A mesma coisa numa cantina, num mini-mercado ou no hiper, de noite (js/mod/lojas.js) ----------
  async naLoja(s, l, o) {
    if (!this.tem('gazua')) return void this.falta('A caixa tem fechadura. Abre com uma gazua.', ['gazua']); const C = await this.cenas(), n = this.n; if (n.dentro !== s || this.g.player.emb) return 0; s.roubada = true; return new Promise(f => C.dinheiro(this, { ...this.alvos(o.m, o.pe, o.yaw), trancada: true, pinos: 3, kz: o.kz }, (ok, kz) => { if (kz) { this.marca(l.id); this.ganha(kz, 'Da caixa'); } else s.roubada = false; f(kz); }));
  }

  // ---------- O alarme ----------
  alarme(s, l, grau) { if (this.nt) this.nt.feito = true; if (s.def.loja) { this.n.m.lojas.alarme(s, grau); return; } if (this.al) { this.al.grau = max(this.al.grau, grau); return; } this.al = { s, l, grau, t: 0, som: 0.5, feito: false, cor: s.focos[0]?.cor.slice() }; if (s.focos[0]) s.focos[0].alerta = true; }
  toca(dt, a) {
    const g = this.g, n = this.n, d = n.dentro === a.s; a.t += dt; if ((a.som -= dt) < 0) { a.som = 0.42; a.vez = !a.vez; const k = d ? 1 : clamp(1 - hypot(g.focus.x - a.l.x, g.focus.z - a.l.z) / 70, 0, 1); if (k > 0.02) g.audio.fundo?.('r_alarme', 0.35 * k, 0.6); const f = a.s.focos[0]; if (d && f) { if (a.vez) { f.cor[0] = 1; f.cor[1] = 0.2; f.cor[2] = 0.14; } else for (let i = 0; i < 3; i++) f.cor[i] = a.cor[i]; a.s.luzes(); } }
    if (!a.feito && !g.cut && (a.t > 3.6 || (!d && a.t > 1.2))) { a.feito = true; n.avisa('crime', 'caixa', { x: a.l.x, z: a.l.z, grau: a.grau, serio: true, autor: g.player, porque: `Assalto: ${a.l.nome}` }); } if (a.t > 24 || (!d && a.feito && a.t > 14)) this.al = null;
  }
  // Uma linha só: quanto falta para o alarme
  get activo() { return !!this.c && !this.c.hidden; }
  chip(t, ja) { let c = this.c; if (!t) { if (c) c.hidden = true; return; } if (!c) { c = this.c = el('p'); c.id = 'roubo'; document.querySelector('#low')?.prepend(c); } c.hidden = false; if (c.textContent !== t) c.textContent = t; c.classList.toggle('ja', !!ja); }
  saiu(id, s) { const q = this.nt; if (!q || q.id !== id) return; this.nt = null; this.chip(); if (!q.feito && q.kz) this.g.hud.toast(`Ninguém deu por nada · ${fmtKz(q.kz)}`, 'bom'); void s; }
  update(dt) {
    if (this.C && !this.g.player.emb) document.querySelector('.trinco')?.remove(); if (this.al) this.toca(dt, this.al); const q = this.nt, n = this.n, s = n.dentro; if (!q) return; if (!q.id) { if (s?.vazia) { q.id = s.id; q.s = s; } else if ((q.esp = (q.esp || 0) + dt) > HA) this.nt = null; return; } if (s !== q.s) return; if (q.feito) { this.chip('Alarme! Sai daqui', true); return; }
    if (!this.g.cut) q.t -= dt; this.chip(`Alarme em ${max(0, ceil(q.t))} s`, q.t < 10); if (q.t <= 0) this.alarme(s, q.l, 1.3);
  }
}

