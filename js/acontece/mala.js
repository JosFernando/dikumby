// Malas perdidas: à volta de um sítio há malas cheias de kumbu escondidas. Não se vêem no mapa: a etiqueta diz se está frio ou quente e o
// telefone apita mais depressa quanto mais perto se estiver da que falta. Quem abrir uma fica com ela, quem estiver ao pé leva uma parte. O
// sítio de cada mala é uma conta igual para todos; aos outros só se manda quais já foram. Com mais gente à procura há mais rondas.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { acaso, cifra } from '../comum.js';
import { em } from '../gente/moveis.js';
import { gestoDe } from '../gente/gestos.js';
import { clamp, fmtKz } from '../util.js';
import { colunas, tilinta } from './macos.js';
import { Chao } from './sitio.js';

const { hypot, sin, cos, sqrt, max, min, round } = Math, LONGE = 180, RONDAS = 3, PAUSA = 12, AJUDA = 20, GRAUS = [[95, 'Frio'], [52, 'Morno'], [22, 'Quente'], [0, 'A ferver!']];
let FECHADA = null, ABERTA = null;
const COURO = '#7a3f1d', LATAO = '#d8a63a', NOTAS = [[0.3, 0.72, 0.55], [0.75, 0.48, 0.78], [0.95, 0.62, 0.3]];
// A mala deitada no chão, com a pega virada para +z. A tampa roda no eixo de trás; a = quanto abre
export const mala = a => {
  const g = new GB(), c = col(COURO), d = shade(COURO, 0.72), l = col(LATAO); g.cbox(0, 0.085, 0, 0.74, 0.15, 0.5, c); for (const x of [-0.26, 0.26]) g.cbox(x, 0.085, 0, 0.07, 0.158, 0.51, d); for (const x of [-0.36, 0.36]) for (const z of [-0.24, 0.24]) g.cbox(x, 0.08, z, 0.05, 0.15, 0.05, l); g.tube([[-0.12, 0.1, 0.25], [-0.1, 0.11, 0.33], [0.1, 0.11, 0.33], [0.12, 0.1, 0.25]], 0.018, 6, d);
  if (a) { g.cbox(0, 0.162, 0, 0.68, 0.006, 0.44, [0.05, 0.02, 0.02]); /* maços arrumados, cada nota da sua cor */ const N = ['#2f7f6a', '#8d4f93', '#c9742a', '#3d6fa8'].map(col), T = col('#f4efe2'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -0.245 + i * 0.163, z = -0.145 + j * 0.145, y = 0.185 + ((i * 7 + j * 5) % 3) * 0.012; g.cbox(x, y, z, 0.15, 0.05, 0.125, N[(i + j * 2) % 4]); g.cbox(x, y, z, 0.03, 0.053, 0.128, T); } }
  em(g, 0, -0.25, 0, () => { g.cbox(0, 0.045, 0.25, 0.74, 0.09, 0.5, c); for (const x of [-0.26, 0.26]) g.cbox(x, 0.046, 0.25, 0.07, 0.098, 0.51, d); for (const x of [-0.17, 0.17]) g.cbox(x, 0.03, 0.505, 0.08, 0.05, 0.02, l); if (a) g.cbox(0, 0.001, 0.25, 0.68, 0.004, 0.44, [0.42, 0.12, 0.1]); }, 0.162, -a); return g.build();
};

export class Mala {
  constructor(M, e, o) { this.M = M; this.g = M.g; this.e = e; this.h = cifra(e.i); this.cedo = true; this.s = o?.s | 0; this.vaga = min(RONDAS - 1, o?.v | 0); this.mask = o?.m | 0; this.L = null; this.mm = new Map(); this.velhas = []; this.vi = new Map(); this.dentro = this.s > 0; this.tb = this.tp = this.tv = 0; this.aq = 0; this.d = 1e9; this.p = null; }
  // As malas da ronda r: na rua ou num quintal aberto, nunca na estrada, no mar ou atrás de um muro, e longe umas das outras
  sitios(r) {
    const e = this.e, C = this.C, L = [], antes = r ? this.sitios(r - 1) : []; for (let k = 0; k < e.q; k++) { let m = null; for (let t = 0; t < 14 && !m; t++) { const u = r * 500 + k * 32 + t * 2, a = 34 + sqrt(acaso(this.h, u)) * 104, b = acaso(this.h, u + 1) * 6.28319, p = C.ponto(e.x + sin(b) * a, e.z + cos(b) * a, 18); if (p && hypot(p.x - e.x, p.z - e.z) < 150 && L.every(q => !q || hypot(q.x - p.x, q.z - p.z) > (t > 9 ? 14 : 28)) && antes.every(q => !q || hypot(q.x - p.x, q.z - p.z) > 10)) m = { ...p, k, yaw: acaso(this.h, u + 9000) * 6.28 }; } L.push(m); } return L;
  }
  comeca(r) { this.arruma(); this.vaga = r; this.L = this.sitios(r); this.todas = this.L.reduce((s, p, k) => p ? s | 1 << k : s, 0); this.tv = 0; this.aq = 0; this.abre = null; this.p = null; this.d = 1e9; }
  get faltam() { return this.L ? this.L.filter(p => p && !(this.mask >> p.k & 1)).length : this.e.q; }
  // Quantas rondas há: uma para quem anda sozinho, mais uma por cada pessoa que já tenha encontrado alguma
  get rondas() { return clamp(this.M.quadro().length + (this.s ? 1 : 0), 1, RONDAS); }
  get fim() { return !!this.L && !this.faltam && (this.vaga + 1 >= this.rondas || this.g.comum.agora > this.e.t1 - 40000); }
  // Carregou em «Ir já para lá» ou marcou no mapa: está a jogar
  entra() { this.dentro = true; }
  update(dt) {
    const g = this.g, F = g.focus, n = g.n, J = g.player, e = this.e; if (!this.C) { this.C = new Chao(g.city, e.x, e.z, 156); return; } if (!this.L) { const m = this.mask; this.comeca(this.vaga); this.mask = m & this.todas; return; }
    this.velhas = this.velhas.filter(v => { v.t -= dt; const P = v.m.position, d = hypot(P.x - F.x, P.z - F.z); if (v.t > 0 || (d < 60 && v.t > -40 && g.traffic.visible(P.x, P.y, P.z))) return true; g.scene.remove(v.m); return false; }); if (g.comum.agora < e.t0) return; this.outros();
    if (!this.faltam) { this.some(); if (this.vaga + 1 < this.rondas && g.comum.agora < e.t1 - 40000 && (this.tv += dt) > PAUSA) { this.mask = 0; this.comeca(this.vaga + 1); this.M.manda(); this.diz('Há mais malas escondidas!'); } return; }
    if (hypot(e.x - F.x, e.z - F.z) > 260) { this.d = 1e9; this.p = null; this.some(); return; }
    let p = null, d = 1e9; for (const q of this.L) { if (!q || this.mask >> q.k & 1) continue; const u = hypot(q.x - F.x, q.z - F.z); this.ve(q, u); if (u < d) { d = u; p = q; } } this.d = d; this.p = p; this.brilha(p, d, dt);
    if (n.dentro || g.dying || g.cut || g.state !== 'play') return; if (!this.dentro) { this.tp = d < 60 && !J.car ? this.tp + dt : 0; if (this.tp > 6) this.dentro = true; } if (this.dentro && !this.disse && d < 110 && !g.missions.run) { this.disse = true; if (!this.s) g.hud.toast('O telefone apita mais depressa ao pé de uma mala.'); }
    if (this.abre) { if (J.car || J.st !== 'foot') { this.abre = null; this.aq = 0; this.M.manda(); } else if ((this.abre.t -= dt) <= 0) this.minha(this.abre.p); return; } if (this.dentro) this.apita(d, dt);
    if (d < 2.4 && !J.car && J.st === 'foot' && !g.missions.run && ![...g.rede.amigos.values()].some(a => a.ev?.[0] === this.M.cod && a.ev[1] === this.vaga && a.ev[5] === p.k + 1) && n.livre({ sala: false }) && n.accao('mala', 'Abrir a mala', { tecla: 'G', d: 0.5 })) { gestoDe(g, { x: p.x, y: p.y + 0.15, z: p.z }, 1.3); this.abre = { p, t: 1 }; this.aq = p.k + 1; this.dentro = true; this.M.manda(); g.audio.burst?.(0.08, 900, 300, 0.2); }
  }
  // O que os outros já abriram. Junta-se à minha conta e segue também na minha: quem chegar depois fica a saber por qualquer um
  outros() {
    const g = this.g; let muda = false; for (const a of g.rede.amigos.values()) { const v = a.ev; if (v?.[0] !== this.M.cod || v[4] !== 2) continue; if (v[1] > this.vaga && v[1] < RONDAS) { this.mask = 0; this.comeca(v[1]); muda = true; } if (v[1] === this.vaga) { const novo = v[2] & this.todas & ~this.mask, s0 = this.vi.get(a.id); if (novo) { muda = true; this.mask |= novo; for (let k = 0; k < this.L.length; k++) if (novo >> k & 1) { if (s0 === undefined) this.sem(k); else this.foi(this.L[k], v[3] > s0 ? a : null); } } } this.vi.set(a.id, v[3]); } if (muda) this.M.manda();
  }
  // Mais depressa e mais agudo ao pé; calado quando se está longe, num carro a andar, ou a falar com alguém
  apita(d, dt) { const g = this.g; if (d > 110 || g.n.falando || g.missions.run || (g.player.car?.speed || 0) > 9) return; if ((this.tb -= dt) > 0) return; const k = clamp(1 - d / 110, 0, 1); this.tb = 1.75 - 1.58 * k ** 0.7; g.audio.tone?.(620 + 720 * k * k, 640 + 760 * k * k, 0.055, 0.03 + 0.05 * k, 'square'); if (d < 22) g.input.treme?.(0.05); }

  // ---------- As malas na rua ----------
  ve(p, d) { let m = this.mm.get(p.k); if (!m) { if (d > 110) return; FECHADA ||= mala(0); m = new THREE.Mesh(FECHADA, this.g.M.prop); m.position.set(p.x, p.y, p.z); m.rotation.y = p.yaw; m.castShadow = true; this.g.scene.add(m); this.mm.set(p.k, m); } m.visible = d < 120; }
  // Um brilho de vez em quando, e a luz só quando já se está em cima dela
  brilha(p, d, dt) {
    const g = this.g; if (d < 11 && !this.luz) { const b = this.luz = g.missions.makeMarker('#36c5d8'); b.geometry.dispose(); b.geometry = colunas([[0, 0, 0]]); b.scale.set(0.3, 1, 0.3); } if (this.luz) { this.luz.visible = d < 11; if (p) this.luz.position.set(p.x, p.y + 0.55, p.z); }
    if (d < 30 && (this.tl = (this.tl || 0) - dt) < 0) { this.tl = 1.4; g.fx.spark.add({ x: p.x, y: p.y + 0.32, z: p.z, vx: 0, vy: 0.25, vz: 0, l: 0.7, s0: 0.24, s1: 0.02, r: 1.6, g: 1.4, b: 0.8, a: 0.9 }); }
  }
  some() { if (this.luz) this.luz.visible = false; }
  arruma() { for (const m of this.mm.values()) this.g.scene.remove(m); this.mm.clear(); this.some(); }
  // Abre-se à vista de quem lá está
  aberta(p) { const g = this.g, m = this.mm.get(p.k); if (!m) return; this.mm.delete(p.k); ABERTA ||= mala(1.75); m.geometry = ABERTA; m.visible = true; this.velhas.push({ m, t: 9 }); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, s = 0.5 + Math.random() * 1.6, c = NOTAS[i % 3]; g.fx.spark.add({ x: p.x, y: p.y + 0.3, z: p.z, vx: sin(a) * s, vy: 2 + Math.random() * 2.6, vz: cos(a) * s, l: 1.2 + Math.random(), s0: 0.13, s1: 0.09, r: c[0], g: c[1], b: c[2], a: 0.95, grav: 3, drag: 1.4 }); } this.tb = 1; }
  /* já tinha ido quando cheguei */ sem(k) { const m = this.mm.get(k); if (m) { this.g.scene.remove(m); this.mm.delete(k); } }
  minha(p) { const g = this.g; this.abre = null; this.aq = 0; if (this.mask >> p.k & 1) return; this.s++; this.mask |= 1 << p.k; this.aberta(p); g.n.recebe(this.e.kz, 'Mala perdida'); tilinta(g); g.audio.success?.(); this.M.manda(); this.diz(this.resto()); }
  foi(p, a) {
    const g = this.g, J = g.player.pos, d = hypot(p.x - J.x, p.z - J.z); if (this.abre?.p === p) { this.abre = null; this.aq = 0; } this.aberta(p); const parte = this.dentro && !g.player.car && !g.n.dentro && d < AJUDA; if (parte) { g.n.recebe(round(this.e.kz * 0.2 / 50) * 50, 'Ajudaste a encontrar a mala'); tilinta(g); } if (this.dentro) this.diz(`${a ? a.nome : 'Alguém'} abriu uma mala. ${this.resto()}`);
  }
  resto() { const f = this.faltam; return f ? `${f === 1 ? 'Falta' : 'Faltam'} ${f}` : this.fim ? 'Era a última' : 'Já vêm mais'; }
  diz(txt) { const g = this.g, F = g.focus; if (txt && hypot(this.e.x - F.x, this.e.z - F.z) < LONGE && g.state === 'play' && !g.cut) { if (g.avisos?.poe) g.avisos.poe({ txt, gr: 'mala' }); else g.hud.toast(txt); } }

  // ---------- O que se lê ----------
  get estado() { return [this.vaga, this.mask, this.s, 2, this.aq]; }
  get resta() { return this.e.t1; }
  get grau() { return GRAUS.find(([d]) => this.d >= d)?.[1] || GRAUS[0][1]; }
  // No telemóvel a etiqueta só tem lugar para uma palavra
  get curto() { return this.L && this.faltam && this.d < LONGE ? this.grau : ''; }
  sub(d) { const s = this.s ? `${this.M.lugarDe(this.s)}${this.nota(this.s)}` : ''; if (this.fim) return s ? `${s} · já não há mais` : 'Já abriram todas'; if (d > LONGE) return this.M.fica(d); return !this.faltam ? 'Já vêm mais malas…' : `${this.grau} · ${this.resto().toLowerCase()}`; }
  get txt() { const e = this.e; return `Há ${e.q === 1 ? 'uma mala de kumbu escondida' : `${e.q} malas de kumbu escondidas`} aqui à volta. O telefone apita mais depressa ao pé ${e.q === 1 ? 'dela' : 'de uma'}. Cada mala dá ${fmtKz(e.kz)} a quem a abrir${e.q > 1 ? '; com mais gente à procura, vêm mais' : ''}.`; }
  nota(s) { return `${s} ${s === 1 ? 'mala' : 'malas'}`; }
  get premio() { return this.e.kz; }
  tira() { const g = this.g; this.arruma(); for (const v of this.velhas) g.scene.remove(v.m); this.velhas = []; if (this.luz) { g.scene.remove(this.luz); this.luz.geometry.dispose(); this.luz.material.dispose(); this.luz = null; } }
}
