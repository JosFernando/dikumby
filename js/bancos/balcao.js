// O balcão do banco. O dinheiro passa mesmo de mão em mão: quem guarda tira-o do bolso, pousa-o, a caixa puxa-o, conta-o e mete-o
// na gaveta; quem levanta espera que ela o conte, e só depois o apanha e guarda. Serve a quem joga e a quem está na fila.
// Também aqui: a fila que anda, com o número no painel, gente que sai pela porta e gente que entra.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { Leva } from '../gente/assalto.js';
import { Guia } from '../gente/guia.js';
import { inclina } from '../gente/gestos.js';
import { noSitio } from '../gente/maos.js';
import { POSE } from '../gente/poses.js';
import { smooth, wrapAngle } from '../util.js';
const { sin, atan2, hypot, abs, min, max, floor, random, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), BAIXO = V(0, -1, 0), W = V(), X = V(), P = V(), PUNHO = V(0.03, -0.12, 0.035), SUL = PI;

// ---------- Maços de notas ----------
const NOTA = ['#5f8f6a', '#a8784a', '#5a7fa8', '#9a5f7a', '#7f8a4a'], CINTA = '#f2eee2', K0 = [0, 0, 0, 0];
// n por m maços, h de altura, com a base em y. Cada maço: 16 por 7 cm
export function pilha(b, x, y, z, n, m, h, sem = 0) { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const t = max(1, h - ((i * 5 + j * 3 + sem) % 3)); for (let u = 0; u < t; u++) { const a = x + (i - (n - 1) / 2) * 0.175 + sin(u * 3 + i) * 0.004, c = z + (j - (m - 1) / 2) * 0.085, d = y + u * 0.034, e = col(NOTA[(i + j * 2 + sem) % 5]); b.box(a - 0.08, d, c - 0.036, a + 0.08, d + 0.031, c + 0.036, e, K0); b.box(a - 0.02, d - 0.001, c - 0.037, a + 0.02, d + 0.0325, c + 0.037, col(CINTA), K0); } } }
const FEITOS = new Map();
// Um maço para trazer na mão: 1 folhas soltas, 2 um maço, 3 três maços atados
export function maco(g, tam = 1) {
  let q = FEITOS.get(tam); if (!q) { const b = new GB(); if (tam === 1) for (let i = 0; i < 4; i++) { b.m = new THREE.Matrix4().makeRotationY(-0.24 + i * 0.16).setPosition(0, 0.002 + i * 0.003, 0); b.box(-0.075, 0, -0.035, 0.075, 0.002, 0.035, col(NOTA[(i * 2) % 5]), null, true); b.m = null; } else pilha(b, 0, 0, 0, 1, 1, tam === 2 ? 1 : 3, 2); FEITOS.set(tam, q = b.build()); }
  const m = new THREE.Mesh(q, g.M.prop); m.castShadow = false; return m;
}
export const tamanho = v => abs(v) >= 20000 ? 3 : abs(v) >= 4000 ? 2 : 1;

// ---------- O dinheiro a passar ----------
// q: { x, y, z } o meio do guiché, em coordenadas da sala, com o tampo em y; o cliente está do lado de +z e a caixa do lado de −z
export class Troca {
  constructor(g, s, q, guarda, valor = 1000) {
    this.g = g; this.s = s; this.q = q; this.guarda = guarda; this.t = 0; this.seg = guarda ? 3.7 : 3.5; this.fim = false; this.j = new Leva('D'); this.c = new Leva('D'); this.cE = new Leva('E'); for (const k of [this.j, this.c, this.cE]) k.v = 2.6; this.m = maco(g, tamanho(valor)); this.m.visible = false; g.scene.add(this.m); this.onde = null; this.i = 0; this.som = 0; this.aoTrocar = null;
  }
  // Ponto do balcão: dx para o lado, dy acima do tampo, dz para o cliente
  em(dx, dy, dz, o) { const O = this.s.O, q = this.q; return o.set(O.x + q.x + dx, this.s.mundo(0, 0, 0).y + q.y + dy, O.z + q.z + dz); }
  leva(k, dx, dy, dz, lado, vel, r) { k.vai(this.em(dx, dy, dz, W), BAIXO, X.set(lado * 0.12, -0.12, lado), vel, r); }
  passo(dt) {
    if (this.fim) return; const t = this.t += dt, S = this.passos ||= this.guarda ? this.entra() : this.sai(); while (this.i < S.length && t >= S[this.i][0]) S[this.i++][1](); this.f?.(t, dt); if (t >= this.seg) this.acaba();
  }
  conta(t, dt) { const u = sin(t * 13); this.leva(this.c, 0.07 + u * 0.03, 0.09 + abs(u) * 0.02, -0.24, 1, 22); this.leva(this.cE, -0.07, 0.07, -0.25, 1, 16); if ((this.som -= dt) < 0) { this.som = 0.17; this.g.audio.burst?.(0.05, 4200, 2600, 0.03, 'highpass'); } }
  gaveta() { this.leva(this.c, 0.02, -0.2, -0.42, 1, 10); this.leva(this.cE, -0.1, -0.03, -0.36, 1, 10); }
  toca() { const a = this.g.audio; a.golpe?.('chapa', 0.1, ...this.em(0, 0, -0.4, P).toArray()); }
  entra() {
    const c = this.c, j = this.j; return [[0.5, () => { this.onde = 'j'; this.leva(j, 0.05, 0.05, 0.1, -1, 9); }], [1.2, () => { this.pousa(0.05, 0.1); j.solta(); this.aoTrocar?.(); this.leva(c, 0.06, 0.03, 0.05, 1, 9); }], [1.75, () => { this.onde = 'c'; this.leva(c, 0.03, 0.05, -0.24, 1, 8); }], [2.15, () => { this.som = 0; this.f = this.conta; }], [2.95, () => { this.f = null; this.toca(); this.gaveta(); }], [3.3, () => { this.onde = null; c.solta(6); this.cE.solta(6); }]];
  }
  sai() {
    const c = this.c, j = this.j; return [[0.1, () => { this.toca(); this.gaveta(); }], [0.55, () => { this.onde = 'c'; this.leva(c, 0.04, 0.08, -0.25, 1, 9); }], [0.85, () => { this.som = 0; this.f = this.conta; }], [1.55, () => { this.f = null; this.cE.solta(6); this.leva(c, 0.05, 0.045, 0.07, 1, 8); }], [2.05, () => { this.pousa(0.05, 0.08); c.solta(6); this.leva(j, 0.05, 0.03, 0.09, -1, 9); }], [2.5, () => { this.onde = 'j'; this.aoTrocar?.(); this.bolso = true; j.solta(5); }], [3.05, () => { this.onde = null; }]];
  }
  pousa(dx, dz) { this.onde = 'mesa'; this.em(dx, 0.003, dz, this.m.position); this.m.rotation.set(0, 0.1, 0); this.g.audio.burst?.(0.07, 2600, 900, 0.05, 'bandpass', 0.8); }
  // Mão no bolso: ao princípio para tirar, ou no fim para guardar
  get noBolso() { const t = this.t; return this.guarda ? smooth(0, 0.28, t) * (1 - smooth(0.42, 0.66, t)) : smooth(2.6, 2.95, t) * (1 - smooth(3.15, 3.5, t)); }
  segue(b, k) { if (this.onde !== k) return; const o = b.bones[10]; b.root.updateWorldMatrix(true, false); o.updateWorldMatrix(true, false); this.m.position.copy(PUNHO).applyMatrix4(o.matrixWorld); this.m.rotation.set(0.15, b.root.rotation.y, 0); }
  cliente(b, dt) { const w = this.noBolso; inclina(b, 0.13 * this.j.w); b.bones[4].rotation.x += 0.24 * smooth(0, 0.4, this.t) * (1 - smooth(this.seg - 0.5, this.seg, this.t)); this.j.faz(b, dt, 0.5); if (w > 0.01) noSitio(b, 'D', 2, w); this.segue(b, 'j'); this.m.visible = !!this.onde && !(this.onde === 'j' && w > 0.72); }
  caixa(b, dt) { const w = max(this.c.w, this.cE.w), longe = this.c.on ? smooth(-0.3, 0.05, this.c.a.z - this.s.O.z - this.q.z) : 0; inclina(b, (0.08 + 0.3 * longe) * this.c.w); b.bones[4].rotation.x += 0.2 * w; this.c.faz(b, dt, 0.5); this.cE.faz(b, dt, 0.5); this.segue(b, 'c'); }
  acaba() { if (this.fim) return; this.fim = true; this.m.removeFromParent(); this.onde = null; this.aoTrocar?.(); this.aoTrocar = null; }
}

// Quem joga ao guiché. s.guiche: { x, y, z }; e: quem atende. Devolve se chegou ao fim. fecha(): o que fica feito, aconteça o que acontecer
export async function atende(g, s, e, valor, feito) {
  let fim = false, bem = false; const n = g.n, q = s.guiche, J = g.player; let pago = false; const faz = () => { if (!pago) { pago = true; feito(); } }; if (!q || !e || e.gone || !e._b || g.cut || J.emb || !n.comeca('balcao', () => { fim = true; })) { faz(); return true; }
  const G = new Guia(g), O = n.m.gente.olho, T = new Troca(g, s, q, valor > 0, valor), ant = e.aposPose, a = s.mundo(q.x + 1.28, 1.74, q.z + 1.9), b = s.mundo(q.x - 0.05, q.y + 0.12, q.z - 0.05); T.aoTrocar = faz; const viva = () => !fim && n.dentro === s && !g.dying; let t = 0, k = 0;
  J.dropCable?.(); J.largaCoisa?.(); G.liga(); const lx = s.O.x + q.x, lz = s.O.z + q.z + 0.7; G.vai(lx, lz, SUL, 2.2); O.usa((p, o) => { p.copy(a); p.x -= smooth(0, 5, t) * 0.12; o.copy(b); return 42; }, T, 0.55, true);
  G.apos = (c, dt) => { if (k) T.cliente(c, dt); }; const meu = (c, dt) => { ant?.(c, dt, e); if (k) T.caixa(c, dt); }; e.aposPose = meu;
  try { await n.m.gente.cada(dt => { t += dt; if (!k && (t > 2.2 || G.la && abs(wrapAngle(J.yaw - SUL)) < 0.15)) k = 1; if (k) T.passo(dt); return !viva() || T.fim; }); } finally { faz(); T.acaba(); if (e.aposPose === meu) e.aposPose = ant || null; if (e._b) for (const l of [7, 10]) e._b.bones[l].quaternion.identity(); for (const l of [7, 10]) J.b.bones[l].quaternion.identity(); O.solta(T); bem = viva(); G.apos = null; G.larga(); if (n.act?.nome === 'balcao') n.acaba('fim'); }
  return bem;
}

// ---------- A fila que anda ----------
// L: pessoas (na fila as primeiras `quantos`; as outras estão lá fora e entram depois). c: { x, z } o guiché, sai/entra: caminhos em coordenadas da sala
export class Fila {
  constructor(g, s, { caixa, q, gente, quantos = 3, sai, entra, passo = 1.0, chama }) { Object.assign(this, { g, s, caixa, q, sai, entra, passoZ: passo, chama }); this.T = null; this.quantos = quantos; this.L = gente.filter(e => e && !e.gone).map((e, i) => { const u = { e, i, st: i < quantos ? 'fila' : 'fora', t: 5 + i * 3, pose: e.pq, mao: e.mao }; u.pose ||= POSE.bolsos; e.ia = () => this.cabeca(u); e.face = false; if (u.st === 'fora') this.esconde(u); return u; }); this.ordem = this.L.filter(u => u.st === 'fila'); this.espera = 2.5; }
  esconde(u) { const q = this.s.mundo(0, 0, 13.2); u.e.corta = true; u.e.pos.x = q.x; u.e.pos.z = q.z; u.e.sp = 0; }
  lugar(i) { return [this.q.x + (i % 2 ? 0.07 : -0.05), this.q.z + 0.76 + i * this.passoZ]; }
  // Para onde vai cada pessoa neste momento
  cabeca(u) {
    const e = u.e, O = this.s.O; if (u.st === 'fora') return { sp: 0, yaw: 0, k: 5 }; let x, z, fim = false; if (u.st === 'fila') { const i = this.ordem.indexOf(u); [x, z] = this.lugar(i); if (u.C && u.C.length) [x, z] = u.C[0]; else fim = true; } else [x, z] = u.C[0] || [0, 10];
    const dx = O.x + x - e.pos.x, dz = O.z + z - e.pos.z, d = hypot(dx, dz), perto = fim ? 0.1 : 0.4; if (d < perto || fim && u.la && d < 0.3) { if (fim) { u.la = true; if (!e.pq && !u.emTroca) e.gesto(u.pose, 1e9, u.mao); return { sp: 0, yaw: SUL + (u.vira || 0), k: 5 }; } u.C.shift(); if (!u.C.length && u.st === 'sai') { u.st = 'fora'; u.t = 7 + random() * 9; this.esconde(u); } return { tx: dx, tz: dz, sp: 0.8, k: 6, livre: true }; }
    /* quem joga no caminho: espera um bocado e depois pede licença */ const J = this.g.player.pos, jx = J.x - e.pos.x, jz = J.z - e.pos.z, D = hypot(jx, jz); if (D < 0.8 && jx * dx + jz * dz > 0.35 * D * d && (u.par = (u.par || 0) + 0.016) < 2) return { sp: 0, yaw: atan2(jx, jz), k: 5 }; if (D > 1.1) u.par = 0;
    u.la = false; if (e.pq) e.larga(); return { tx: dx, tz: dz, sp: min(fim ? 0.4 + d * 1.6 : 1.3, 1.3), k: 6, livre: true };
  }
  passo(dt) {
    const T = this.T, F = this.ordem; for (const u of this.L) if (u.st === 'fora' && (u.t -= dt) < 0 && F.length < this.quantos) { u.st = 'fila'; u.C = this.entra.map(q => q.slice()); const q = this.s.mundo(u.C[0][0], 0, u.C[0][1]); u.e.pos.x = q.x; u.e.pos.z = q.z; u.e.yaw = SUL; u.e.corta = false; u.la = false; F.push(u); }
    if (T) { T.passo(dt); if (T.fim) this.despacha(); return; } const u = F[0]; if (!u || !u.la || (this.espera -= dt) > 0) return; const e = u.e, c = this.caixa(); if (!c?._b || !e._b || c.aposPose) return; const N = this.T = new Troca(this.g, this.s, this.q, random() < 0.5, [1000, 5000, 20000][floor(random() * 3)]); u.emTroca = true; e.larga(); N.u = u; N.k = c; e.aposPose = (b, d) => N.cliente(b, d); c.aposPose = N.f1 = (b, d) => N.caixa(b, d);
  }
  despacha() { const T = this.T, u = T.u; this.T = null; T.acaba(); this.limpa(u.e); if (T.k.aposPose === T.f1) this.limpa(T.k); u.emTroca = false; u.la = false; u.st = 'sai'; u.C = this.sai.map(q => q.slice()); this.ordem.shift(); this.espera = 1.6 + random() * 2; this.chama?.(); }
  limpa(e) { e.aposPose = null; if (e._b) for (const l of [7, 10]) e._b.bones[l].quaternion.identity(); }
  // Pára tudo onde está: para um guião ou um assalto tomarem conta das pessoas
  fecha() { const T = this.T; this.T = null; if (T) { T.acaba(); this.limpa(T.u.e); if (T.k.aposPose === T.f1) this.limpa(T.k); } for (const u of this.L) if (!u.e.gone) { u.e.ia = null; u.e.sp = 0; u.e.wt = 1e9; } }
  get dentro() { return this.L.filter(u => u.st !== 'fora').map(u => u.e); }
}
