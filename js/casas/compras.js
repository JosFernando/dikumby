// As compras em casa: abre-se o saco à frente da bancada, cada coisa sai à vista e fica em cima dela, e o resto vai para a despensa.
// A despensa conta-se em doses (o campo «dose» de js/lojas/lista.js): é com elas que se cozinha sem ir à praça.
import * as THREE from 'three';
import { NaLoja } from '../lojas/balcao.js';
import { COISA, malha, naMao } from '../lojas/lista.js';
import { chegaA } from '../hiper/carrinho.js';
import { clamp, smooth, wrapAngle } from '../util.js';
const { sin, cos, abs, min, max, floor, ceil, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), A = V(), P = V(), D = V(), F = V(), L = V(), CAM = { d: 2.3, a: 0.92, f: 54, s: -1 };
const eixos = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };

// ---------- Contas ----------
export const eCasa = id => Object.hasOwn(COISA, id) && COISA[id].t === 'casa';
export const doses = c => max(0, Object.keys(c.desp).reduce((s, id) => s + COISA[id].dose * c.desp[id], 0) - c.uso);
export const custoDoses = kz => ceil(kz / 100);
// Tira doses: o pacote aberto vai-se gastando (uso) e sai da despensa quando acaba
export function gasta(c, n) {
  if (n <= 0 || doses(c) < n) return false; c.uso += n; const M = () => Object.keys(c.desp).filter(id => COISA[id].dose > 0 && COISA[id].dose <= c.uso).sort((a, b) => COISA[b].dose - COISA[a].dose)[0]; for (let id = M(); id; id = M()) { c.uso -= COISA[id].dose; tira1(c, id); } return true;
}
export const tira1 = (c, id) => { if (!(c.desp[id] > 0)) return false; if (--c.desp[id] < 1) delete c.desp[id]; return true; };
export const guarda1 = (c, id, n = 1) => { c.desp[id] = min(99, (c.desp[id] || 0) + n); };
// O que vem de um jogo gravado
export function limpaDesp(o, uso) { const d = {}; if (o && typeof o === 'object') for (const id of Object.keys(o).slice(0, 40)) if (eCasa(id)) { const n = floor(+o[id]); if (n > 0) d[id] = min(99, n); } const m = max(0, ...Object.keys(d).map(id => COISA[id].dose)); return { desp: d, uso: Number.isFinite(uso) && uso > 0 ? floor(min(uso, max(0, m - 1))) : 0 }; }

// ---------- A bancada ----------
// q: a peça devolvida por mobilia.cozinha. Os sítios livres (na medida da peça: z para a frente), a altura e onde se fica de pé
export function bancada(q, n) {
  if (!n) return { h: 0.702, L: [[-0.12, 0.19], [0.1, 0.17], [-0.36, 0.2], [0.1, -0.06]], pe: [-0.12, 0.66] };
  const geo = n > 1 ? 0.86 : 0.58, C = q.larg - geo - 0.06, u0 = -q.larg / 2, a = u0 + C * 0.27 + 0.27, b = u0 + C * 0.74 - 0.3, k = max(1, floor((b - a) / 0.2 + 0.3)), S = [], m = (a + b) / 2, passo = k > 1 ? min(0.24, (b - a - 0.16) / (k - 1)) : 0;
  for (const z of [-0.06, 0.16]) for (let i = 0; i < k; i++) S.push([m + (i - (k - 1) / 2) * passo, z]); return { h: 0.907, L: S, pe: [m - (k < 2 ? 0.1 : 0), 0.65] };
}

export class Arruma extends NaLoja {
  // o: { q: a peça, n: nível da cozinha, c: a casa, postas: os sítios já com coisas em cima }
  constructor(p, lojas, s, o, fim) {
    super(p, lojas, s, { pos: V(s.O.x + o.q.x, p.pos.y, s.O.z + o.q.z), st: 'idle', escala: 1 }, fim); this.o = o; this.B = bancada(o.q, o.n); this.yaw = wrapAngle(o.q.yaw + PI); this.M = lojas.mochila; const todas = Object.keys(this.M).filter(id => eCasa(id) && this.M[id] > 0), L = []; /* primeiro uma de cada, depois as repetidas */ for (let k = 0; L.length < 8 && k < 8; k++) for (const id of todas) if (this.M[id] > k && L.length < 8) L.push(id);
    const vagos = this.B.L.map((_, i) => i).filter(i => !o.postas[i]); this.baixo = o.n ? 0 : 0.35; /* a mesa do fogareiro é baixa: dobram-se os joelhos */ this.vez = vagos.slice(0, min(5, L.length)).map((i, j) => [L[j], i]); this.i = 0; const [x, z] = o.q.P(...this.B.pe); this.px = x; this.pz = z; this.cF = this.S(V(), ...this.ponto(0, 0.1)); this.vis = V().copy(this.cF); this.f = 'chega'; this.saco.abre();
  }
  // O sítio i da bancada, na medida da sala
  ponto(i, h = 0) { const [x, z] = this.o.q.P(...this.B.L[i]); return [x, this.B.h + h, z]; }
  get foco() { return this.cF; } get plano() { return CAM; }
  la(dt) { return chegaA(this, dt, this.s.O.x + this.px, this.s.O.z + this.pz, this.yaw); }
  corpo(dt, inc = 0, fecha = 0, colhe = 0) { this.pose(dt, { olha: this.vis, dir: this.dir, fecha, colhe }); this.maos(dt, inc); }
  chega(dt) { const d = this.la(dt); this.mD.solta(8); this.saco.pendura(this.p.b); this.corpo(dt); if ((d < 0.09 && abs(wrapAngle(this.yaw - this.p.yaw)) < 0.3) || (this.ft > 2.2 && d < 0.45)) { if (!this.vez.length) this.remata1(); else this.muda('tira'); } else if (this.ft > 3) this.remata1(); /* não chega lá: arruma-se sem se ver */ }
  // A mão direita entra na boca do saco, que a esquerda segura à frente
  tira(dt) {
    this.la(dt); const b = this.p.b; this.saco.oferece(b); eixos(this.p.yaw); const t = this.ft, R = b.root.position; A.set(R.x + F.x * 0.33 + L.x * 0.15, 0, R.z + F.z * 0.33 + L.z * 0.15); A.y = this.p.pos.y + (t < 0.2 ? 1.12 : t < 0.42 ? 0.94 : 1.14); this.mD.vai(A, P.copy(L), D.copy(BAIXO).addScaledVector(F, 0.3), 13); this.vis.set(A.x, this.p.pos.y + 0.95, A.z);
    if (t > 0.4 && !this.item) { const id = this.vez[this.i][0]; if (!(this.M[id] > 0)) { this.larga(); return; } this.item = naMao(this.g, id, 'D'); b.bones[10].add(this.item); this.g.audio.burst?.(0.09, 2600, 1100, 0.06, 'highpass', 0.6); } this.corpo(dt, 0.12, this.item ? 2 : 0); if (t > 0.6) this.muda('poe');
  }
  poe(dt) {
    this.la(dt); const [id, i] = this.vez[this.i], q = COISA[id], t = this.ft; eixos(this.p.yaw); this.S(this.vis, ...this.ponto(i, q.h * 0.6)); A.copy(this.vis).addScaledVector(L, -(q.w / 2 + 0.01)); A.y += t < 0.3 ? 0.13 : 0.015; this.mD.vai(A, P.copy(L).addScaledVector(F, 0.15), D.copy(F).addScaledVector(L, 0.25), 12); this.saco.pendura(this.p.b); const [, z] = this.B.L[i]; const k = smooth(0, 0.3, t); this.corpo(dt, clamp(0.3 + (0.16 - z) * 1.3 + (0.9 - this.B.h) * 0.9 - q.h * 0.3, 0.15, 0.66) * k, 2, this.baixo * k);
    if ((t > 0.42 && this.fD < 0.12) || t > 0.85) { this.soltaCoisa(); this.pousa1(id, i); if (++this.i < this.vez.length) this.muda('tira'); else this.muda('remata'); }
  }
  pousa1(id, i) { const m = malha(this.g, id), { o } = this; this.S(m.position, ...this.ponto(i)); m.rotation.y = o.q.yaw + sin(i * 7.3) * 0.22; this.g.scene.add(m); this.s.compras.push(m); o.postas[i] = m; this.passa(id); this.g.audio.golpe?.('corpo', 0.1, m.position.x, m.position.y, m.position.z); }
  passa(id, n = 1) { guarda1(this.o.c, id, n); if ((this.M[id] -= n) < 1) delete this.M[id]; }
  // O que não cabe em cima da bancada vai direito para a despensa
  remata(dt) { this.la(dt); this.mD.solta(7); this.saco.pendura(this.p.b); this.corpo(dt); if (this.ft > 0.28) this.remata1(); }
  remata1() { for (const id of Object.keys(this.M)) if (eCasa(id)) this.passa(id, this.M[id]); this.feitoTudo = true; this.acaba(); }
  larga() { if (this.acabou) return; this.soltaCoisa(); this.acaba(); }
  acaba() { if (this.acabou) return false; this.soltaCoisa(); this.saco.fecha(); return super.acaba(); }
}
// O que ficou em cima da bancada já está arrumado quando se volta a entrar
export function limpaBancada(s) { for (const m of s?.compras || []) m.removeFromParent(); if (s) { s.compras = []; s.postas = {}; } }
