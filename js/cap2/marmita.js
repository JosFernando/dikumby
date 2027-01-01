// A marmita da Mamã Joaquina: três latas empilhadas numa armação com asa. Serve-se à concha, empilha-se, fecha-se e leva-se na mão,
// sempre a prumo. Também a mesa posta (tachos, pratos, gindungo) e os gestos: Concha, Frasco, pega e pousa.
import * as THREE from 'three';
import { col, shade } from '../geo.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { V, guiado } from '../cap1/cenas.js';
import { clamp, lerp, smooth } from '../util.js';
const { sin, cos, PI, min, floor } = Math, CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), F = V(), E = V(), A = V(), B = V(), C = V(), D = V(), P = V(), X = V(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion();
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); E.set(cos(y), 0, -sin(y)); };

// ---------- Peças ----------
export const RL = 0.078, HL = 0.082, FUNDO = 0.014, ALCA = 0.335, andar = i => FUNDO + i * HL; // raio e altura de cada lata, onde assenta e a altura da asa
const BRILHO = [0, 0.35, 0, 0], ACO = ['#c2c8cd', '#aeb5bb', '#c2c8cd'];
export const LATA = i => g => { const c = col(ACO[i]); g.lathe(0, 0, [[0.001, 0], [RL - 0.006, 0], [RL, 0.006], [RL, HL - 0.012], [RL + 0.003, HL - 0.009], [RL + 0.003, HL - 0.001], [RL - 0.004, HL - 0.001], [RL - 0.006, 0.01], [0.001, 0.008]], 22, c, BRILHO); };
// O que vai em cada lata, com o fundo em y = 0 (cresce em altura quando se serve)
const TOMATE = '#b8501c';
export const COMIDA = [
  g => { const c = col('#ece2ca'); g.sphere(0, 0.02, 0, RL - 0.009, 0.034, RL - 0.009, c, null, 16, 8); g.sphere(0.018, 0.04, -0.012, 0.04, 0.018, 0.036, shade('#ece2ca', 0.96), null, 10, 6); },
  null, // o bombô vai aos bocados: BOMBO
  g => { g.lathe(0, 0, [[RL - 0.008, 0], [RL - 0.008, 0.05], [0.001, 0.053]], 20, col(TOMATE), [0, 0.5, 0, 0]); for (const [x, z, r, c] of [[0.03, 0.016, 0.021, '#e8d9b8'], [-0.034, 0.022, 0.019, '#d9c49a'], [-0.006, -0.036, 0.02, '#4c7a34'], [0.036, -0.026, 0.014, '#5a8a3c'], [-0.03, -0.02, 0.012, '#c8391f'], [0.004, 0.044, 0.012, '#3f6b2c']]) g.sphere(x, 0.052, z, r, r * 0.55, r, col(c), null, 8, 5); },
];
// A armação: prato de baixo e duas hastes; a tampa traz os fechos e a asa
const HASTE = '#6f777d', LX = RL + 0.011;
export const ARMACAO = g => { g.lathe(0, 0, [[0.001, 0], [RL + 0.006, 0], [RL + 0.008, 0.004], [RL + 0.006, 0.01], [0.001, 0.012]], 22, col('#9aa2a8'), BRILHO); for (const s of [-1, 1]) g.box(s * LX - 0.003, 0.002, -0.011, s * LX + 0.003, 0.268, 0.011, col(HASTE), null, true); };
export const TAMPA = g => { const y = andar(3); g.lathe(0, 0, [[RL + 0.004, y - 0.008], [RL + 0.006, y + 0.004], [RL * 0.8, y + 0.014], [0.001, y + 0.017]], 22, col('#cfd5d9'), BRILHO); for (const s of [-1, 1]) { g.box(s * LX - 0.006, y - 0.034, -0.014, s * LX + 0.006, y + 0.012, 0.014, shade(HASTE, 0.8), null, true); g.tube([[s * LX, y, 0], [s * LX, ALCA - 0.022, 0], [s * (LX - 0.016), ALCA - 0.002, 0], [s * 0.045, ALCA, 0]], 0.0042, 6, col(HASTE)); } g.tube([[-0.047, ALCA, 0], [0.047, ALCA, 0]], 0.0095, 8, col('#c8391f')); /* o risco de esmalte por onde a Lueji a conhece */ g.box(-0.02, y + 0.0165, -0.03, 0.02, y + 0.018, 0.03, col('#2f7f86')); };
const CORPO = g => { ARMACAO(g); for (let i = 0; i < 3; i++) { g.m = new THREE.Matrix4().makeTranslation(0, andar(i), 0); LATA(i)(g); g.m = null; } g.m = new THREE.Matrix4().makeTranslation(0, andar(2) + 0.012, 0); COMIDA[2](g); g.m = null; };
// A marmita já feita: o corpo (com o calulu na lata de cima) e a tampa, que se pode tirar
export function marmita(m, x, y, z, yaw = 0) { const o = m.coisa(CORPO, x, y, z, { yaw }), t = m.coisa(TAMPA, 0, 0, 0); o.add(t); o.tampa = t; return o; }

// ---------- A mesa posta ----------
export const PANO = g => { g.box(-0.41, 0, -0.41, 0.41, 0.005, 0.41, col('#e9e2d0'), null, true); for (const s of [-1, 1]) { g.box(-0.41, 0.005, s * 0.34 - 0.02, 0.41, 0.0058, s * 0.34 + 0.02, col('#c8391f')); g.box(s * 0.34 - 0.02, 0.005, -0.32, s * 0.34 + 0.02, 0.0062, 0.32, col('#c8391f')); g.box(-0.41, -0.09, s * 0.41 - 0.003, 0.41, 0.004, s * 0.41 + 0.003, col('#e2dac6'), null, true); g.box(s * 0.41 - 0.003, -0.09, -0.41, s * 0.41 + 0.003, 0.004, 0.41, col('#e2dac6'), null, true); } };
const TACHO = (cor, dentro) => g => { const c = col(cor), i = shade(cor, 0.7); g.lathe(0, 0, [[0.001, 0], [0.098, 0], [0.114, 0.014], [0.116, 0.098], [0.121, 0.102], [0.121, 0.108], [0.11, 0.108], [0.108, 0.02]], 24, c, [0, 0.4, 0, 0]); for (const s of [-1, 1]) g.tube([[s * 0.112, 0.088, -0.03], [s * 0.146, 0.092, -0.02], [s * 0.146, 0.092, 0.02], [s * 0.112, 0.088, 0.03]], 0.0065, 6, i); dentro(g); };
export const TACHO_FUNGE = TACHO('#8f979d', g => { g.sphere(0, 0.066, 0, 0.107, 0.022, 0.107, col('#ece2ca'), null, 18, 7); g.sphere(0.03, 0.08, 0.02, 0.05, 0.014, 0.044, shade('#ece2ca', 0.95), null, 10, 5); });
export const TACHO_CALULU = TACHO('#b03a24', g => { g.lathe(0, 0, [[0.108, 0.074], [0.001, 0.078]], 22, col(TOMATE), [0, 0.5, 0, 0]); for (const [x, z, r, c] of [[0.05, 0.02, 0.026, '#e8d9b8'], [-0.05, 0.035, 0.024, '#d9c49a'], [-0.01, -0.055, 0.025, '#4c7a34'], [0.055, -0.04, 0.018, '#5a8a3c'], [-0.055, -0.03, 0.016, '#c8391f'], [0.01, 0.065, 0.015, '#3f6b2c'], [0.0, 0.01, 0.018, '#e8d9b8']]) g.sphere(x, 0.078, z, r, r * 0.5, r, col(c), null, 8, 5); });
export const PRATO = g => g.lathe(0, 0, [[0.001, 0], [0.05, 0], [0.09, 0.013], [0.087, 0.017], [0.05, 0.006], [0.001, 0.006]], 20, col('#efece4'), [0, 0.4, 0, 0]);
// Os cinco bocados de bombô, em três mãos-cheias (k): a mesma arrumação no prato e na lata
const BB = [[-0.028, -0.02, 0.3, 0.022], [0.026, -0.026, 1.5, 0.024], [0.004, 0.03, 0.9, 0.024], [-0.012, 0.002, 2.2, 0.044], [0.03, 0.016, 0.1, 0.042]], MAOS = [[0, 1], [2], [3, 4]];
export const BOMBO = k => g => { for (const i of MAOS[k]) { const [x, z, w, y] = BB[i]; g.m = new THREE.Matrix4().makeRotationY(w).setPosition(x, y, z); g.sphere(0, 0, 0, 0.017, 0.015, 0.034, col('#e3b45c'), null, 9, 6); g.sphere(0, 0.004, 0, 0.0175, 0.012, 0.022, shade('#c98a32', 0.95), null, 8, 5); g.m = null; } };
// As pintas de gindungo por cima do calulu
export const PINTAS = g => { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.012 + Math.sqrt(i / 16) * 0.05; g.sphere(cos(a) * r, 0.056, sin(a) * r, 0.0042, 0.0025, 0.0042, col(i % 3 ? '#d42a12' : '#f0a020'), null, 5, 4); } };
// O frasco de gindungo, com a tampa furada
export const GINDUNGO = g => { g.lathe(0, 0, [[0.001, -0.05], [0.026, -0.05], [0.028, -0.044], [0.028, 0.026], [0.02, 0.034]], 14, col('#c3301a'), [0, 0.6, 0, 0]); g.lathe(0, 0, [[0.0286, -0.026], [0.0286, 0.012]], 14, col('#f1ead6')); g.lathe(0, 0, [[0.022, 0.03], [0.022, 0.05], [0.001, 0.052]], 12, col('#e2b13c')); };
export const CONCHA = pau => g => { const c = col(pau ? '#9a6b3c' : '#a9b1b7'); g.lathe(0, 0, [[0.001, -0.022], [0.02, -0.019], [0.034, -0.004], [0.037, 0.008], [0.033, 0.008], [0.029, -0.002], [0.001, -0.013]], 14, c, pau ? null : BRILHO); g.tube([[0.03, 0.004, 0], [0.026, 0.06, 0], [0.006, 0.15, 0], [0, 0.265, 0]], pau ? [0.007, 0.0065, 0.0065, 0.0085] : [0.004, 0.0042, 0.0045, 0.006], 7, c); };
const BOCADO = [g => g.sphere(0, 0.012, 0, 0.034, 0.022, 0.034, col('#ece2ca'), null, 10, 6), null, g => { g.lathe(0, 0, [[0.031, 0.004], [0.001, 0.006]], 12, col(TOMATE), [0, 0.5, 0, 0]); g.sphere(0.01, 0.008, 0.004, 0.014, 0.01, 0.014, col('#e8d9b8'), null, 7, 5); g.sphere(-0.013, 0.008, -0.006, 0.011, 0.009, 0.011, col('#4c7a34'), null, 7, 5); }];
export const bocado = (m, i) => m.coisa(BOCADO[i], 0, -50, 0);

// ---------- Gestos ----------
// A concha vai ao tacho, sobe, vira-se por cima da lata e volta. A mão direita anda sempre agarrada ao cabo. servir(k): quanto já está na lata
export class Concha {
  constructor(c, bola, tacho, lata, { vezes = 2, seg = 2.2, servir, som } = {}) { Object.assign(this, { c, bola, tacho, lata, vezes, seg, servir, som }); this.p0 = c.position.clone(); this.q0 = c.quaternion.clone(); this.t = 0; this.n = 0; bola.removeFromParent(); c.add(bola); bola.position.set(0, 0, 0); bola.visible = false; }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, T0 = 0.55, T = T0 + this.seg * this.vezes, fim = T + 0.75; eixos(b); const w = smooth(0, 0.42, t) * (1 - smooth(fim - 0.4, fim, t)), k = clamp((t - T0) / this.seg, 0, this.vezes), i = min(this.vezes - 1, floor(k)), f = k - i, u = smooth(0.2, 0.5, f) * (1 - smooth(0.8, 1, f)), v = smooth(0.48, 0.6, f) * (1 - smooth(0.76, 0.86, f)), mexe = smooth(0, 0.05, f) * (1 - smooth(0.16, 0.24, f));
    C.lerpVectors(this.tacho, this.lata, u); C.y += sin(PI * u) * 0.1 + 0.055 * u; C.addScaledVector(E, sin(f * 40) * 0.022 * mexe).addScaledVector(F, cos(f * 40) * 0.022 * mexe); const a = smooth(0, 0.5, t) * (1 - smooth(T, fim - 0.35, t)); this.c.position.lerpVectors(this.p0, C, a);
    B.copy(CIMA).multiplyScalar(lerp(0.95, 0.42, v)).addScaledVector(F, -lerp(0.26, 0.92, v)).addScaledVector(E, -0.12).normalize(); QA.setFromUnitVectors(CIMA, B); this.c.quaternion.copy(this.q0).slerp(QA, a); D.copy(CIMA).applyQuaternion(this.c.quaternion); inclina(b, 0.2 * w + 0.05 * u * w); A.copy(this.c.position).addScaledVector(D, 0.165).addScaledVector(E, -0.022);
    b.fecha?.((b.fechada || 0) | 2); mao(b, 'D', A, w, P.copy(E), X.crossVectors(E, D), 0.45, true); this.bola.visible = f > 0.17 && f < 0.6 && k < this.vezes; if (f > 0.58 && this.n <= i) { this.n = i + 1; this.som?.(); this.de = i; } if (this.n) this.servir?.((min(1, (f - 0.58) / 0.1) + this.n - 1) / this.vezes); if (t >= fim) { this.servir?.(1); this.feito = true; this.bola.visible = false; this.c.position.copy(this.p0); this.c.quaternion.copy(this.q0); maoLivre(b, 'D'); }
  }
}
// O frasco vira-se por cima da lata e sacode-se seg segundos. cai(): uma pitada
export class Frasco {
  constructor(o, a, { seg = 1.2, cai } = {}) { Object.assign(this, { o, a, seg, cai }); this.p0 = o.position.clone(); this.q0 = o.quaternion.clone(); this.t = 0; this.s = 0; }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, T = 2.5 + this.seg; eixos(b); const w = smooth(0, 0.42, t) * (1 - smooth(T - 0.4, T, t)), u = smooth(0.5, 1.1, t) * (1 - smooth(T - 1.1, T - 0.5, t)), v = smooth(0.95, 1.25, t) * (1 - smooth(T - 1.3, T - 1.05, t)), h = v * 2.05, sac = v > 0.9 ? sin(t * 26) : 0;
    B.copy(CIMA).multiplyScalar(cos(h)).addScaledVector(F, sin(h)); QA.setFromAxisAngle(E, h).multiply(this.q0); C.copy(this.a).addScaledVector(F, -0.045); C.y += 0.125 + sac * 0.012; this.o.position.lerpVectors(this.p0, C, u); this.o.position.y += sin(PI * u) * 0.05; this.o.quaternion.copy(QA); if (sac && (this.s -= dt) < 0) { this.s = 0.12; this.cai?.(); }
    inclina(b, 0.18 * w); b.fecha?.((b.fechada || 0) | 2); mao(b, 'D', A.copy(this.o.position).addScaledVector(E, -0.03), w, P.copy(E), X.crossVectors(E, B), 0.45, true); if (t >= T) { this.feito = true; this.o.position.copy(this.p0); this.o.quaternion.copy(this.q0); maoLivre(b, 'D'); }
  }
}

// ---------- Levar pela asa ----------
// Pendurada na mão, sempre a prumo, com a asa ao comprido do braço que anda
const PALMA = V(0, -0.088, 0.016);
export function pendura(o, b, lado = 'D') {
  b.bones[lado === 'D' ? 10 : 7].add(o); o.updateMatrixWorld = function () { A.copy(PALMA).applyMatrix4(this.parent.matrixWorld); this.matrixWorld.makeRotationY(b.root.rotation.y - PI / 2 + (this.meia || 0)); this.matrixWorld.setPosition(A.x, A.y - ALCA, A.z); for (const c of this.children) c.updateMatrixWorld(true); };
}
// Ao colo de quem vai sentado num carro: segue a anca, virada para a frente
export function noColo(o, b, v) {
  b.bones[0].add(o); o.updateMatrixWorld = function () { A.setFromMatrixPosition(this.parent.matrixWorld); const w = Math.atan2(v.fwd.x, v.fwd.z); this.matrixWorld.makeRotationY(w); this.matrixWorld.setPosition(A.x + sin(w) * 0.3, A.y + 0.1, A.z + cos(w) * 0.3); for (const c of this.children) c.updateMatrixWorld(true); };
}
// Larga-a no mundo, no sítio exacto onde está
export function despendura(m, o) { if (Object.hasOwn(o, 'updateMatrixWorld')) { o.updateMatrixWorld(); delete o.updateMatrixWorld; o.matrixWorld.decompose(A, QA, X); o.removeFromParent(); o.position.copy(A); o.quaternion.copy(QA); m.g.scene.add(o); } return o; }
const naMao = (m, o) => { pendura(o, m.p.b); m.peso = { m: o, como: 'marmita', b: m.p.b, passo: () => { if (m.p.st === 'foot' && !m.p.car) m.p.b.fecha?.((m.p.b.fechada || 0) | 2); } }; m.p.b.fecha?.(2); };
// Fica logo na mão (recomeços)
export function jaNaMao(m, o) { m.largaPeso(); naMao(m, o); return o; }
// A mão direita vai à asa, fecha-se, ergue e a marmita fica pendurada ao lado do corpo. corpo: para quem está sentado, quem pode chamar passo(b, dt)
export class Pega {
  constructor(m, o, { seg = 1.7, dobra = 0.5 } = {}) { this.m = m; this.o = o; this.seg = seg; this.dobra = dobra; this.t = 0; this.p0 = o.position.clone(); this.q0 = o.quaternion.clone(); }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, T = this.seg, o = this.o; eixos(b); const w = smooth(0, 0.5, t), s = smooth(0.62, T - 0.15, t); inclina(b, this.dobra * smooth(0.05, 0.5, t) * (1 - smooth(0.7, T - 0.2, t))); if (t > 0.55) b.fecha?.((b.fechada || 0) | 2);
    B.copy(b.root.position).addScaledVector(E, -0.27).addScaledVector(F, 0.06); B.y += 0.69; C.copy(this.p0); C.y += ALCA; A.lerpVectors(C, B, s); A.y += sin(PI * s) * 0.09; o.position.copy(A); o.position.y -= ALCA; QB.setFromAxisAngle(CIMA, b.root.rotation.y - PI / 2); if (t === dt || o.meia === undefined) o.meia = QB.dot(this.q0) ** 2 < 0.5 ? PI : 0; /* pega-se pelo lado que estiver mais à mão */ QB.setFromAxisAngle(CIMA, b.root.rotation.y - PI / 2 + o.meia); o.quaternion.copy(this.q0).slerp(QB, s);
    A.y += 0.022; P.copy(BAIXO).addScaledVector(E, 0.9 * s); X.copy(F).multiplyScalar(1 - s * 0.4).addScaledVector(BAIXO, 0.35 + 0.9 * s); mao(b, 'D', A, w, P, X, 0.35, true); if (t >= T) { this.feito = true; maoLivre(b, 'D'); naMao(this.m, o); }
  }
}
// De pé: pede a tecla, vira-se e pega
export async function pega(m, o, q = {}) { if (q.texto) await m.usa(o, q.texto, 0, { r: 1.6, alt: 0.9, ...q }); m.largaPeso(); await guiado(m, async G => { const p = m.p; G.vai(p.pos.x, p.pos.z, Math.atan2(o.position.x - p.pos.x, o.position.z - p.pos.z), 1); const u = new Pega(m, o, q); G.apos = (b, dt) => u.passo(b, dt); await m.espera(() => u.feito); }); m.p.b.fecha?.(2); return o; }
// Pousa-a em a = { x, y, z, yaw } sem a largar pelo caminho
export class Pousa {
  constructor(m, a, { seg = 1.6, dobra = 0.4 } = {}) { const o = this.o = despendura(m, m.peso.m); m.peso = null; this.m = m; this.a = a; this.seg = seg; this.dobra = dobra; this.t = 0; this.p0 = o.position.clone(); this.q0 = o.quaternion.clone(); this.q1 = new THREE.Quaternion().setFromAxisAngle(CIMA, a.yaw || 0); if (this.q0.dot(this.q1) ** 2 < 0.5) this.q1.setFromAxisAngle(CIMA, (a.yaw || 0) + PI); }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, T = this.seg, o = this.o, a = this.a; eixos(b); const s = smooth(0, T - 0.65, t), w = 1 - smooth(T - 0.45, T, t); inclina(b, this.dobra * smooth(0.1, T - 0.6, t) * (1 - smooth(T - 0.4, T, t))); if (t < T - 0.55) b.fecha?.((b.fechada || 0) | 2); o.position.lerpVectors(this.p0, C.set(a.x, a.y, a.z), s); o.position.y += sin(PI * s) * 0.12; o.quaternion.copy(this.q0).slerp(this.q1, s);
    A.copy(o.position); A.y += ALCA + 0.022; mao(b, 'D', A, w, P.copy(BAIXO).addScaledVector(E, 0.9 * (1 - s)), X.copy(F).multiplyScalar(0.6 + 0.4 * s).addScaledVector(BAIXO, 1.25 - 0.9 * s), 0.35, true); if (s >= 1 && !this.ja) { this.ja = 1; this.m.g.audio.golpe?.('chapa', 0.12, a.x, a.y, a.z); } if (t >= T) { this.feito = true; o.position.set(a.x, a.y, a.z); maoLivre(b, 'D'); b.fecha?.(0); }
  }
}
export async function pousa(m, a, q = {}) { if (q.texto) await m.usa(a, q.texto, 0, { r: 1.5, alt: 0.9, ...q }); let o; await guiado(m, async G => { const p = m.p; G.vai(p.pos.x, p.pos.z, Math.atan2(a.x - p.pos.x, a.z - p.pos.z), 1); const u = new Pousa(m, a, q); o = u.o; G.apos = (b, dt) => u.passo(b, dt); await m.espera(() => u.feito); }); return o; }
