// Peças de «Alguém especial»: o ferro de brasas e a camisa de samakaka, a lata dos botões, a esponja e a espuma, a porta do carro que se abre com a
// mão no puxador, a cadeira que se puxa, os copos e a conta. Os gestos servem a quem joga e a qualquer outra pessoa (passo(b, dt) depois da pose).
import * as THREE from 'three';
import { aoAlcance, mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { naPorta, nomePorta, puxador } from '../carros/embarque.js';
import { col, shade } from '../geo.js';
import { clamp, lerp, smooth } from '../util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, min, max, abs, floor } = Math, CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), F = V(), L = V(), A = V(), B = V(), C = V(), P = V(), D = V(), N = V(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), M4 = new THREE.Matrix4();
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); }, larga = b => { for (const l of ['E', 'D']) maoLivre(b, l); }, U4 = [[0, 0], [1, 0], [1, 1], [0, 1]];

// ---------- A tábua de engomar ----------
// Uma mesa comprida com uma manta por cima. x para a esquerda de quem engoma, z para longe dele
export const TAMPO = 0.86;
export const ENGOMAR = g => { const p = col('#8a6238'), m = col('#d9cfb4'); g.box(-0.62, TAMPO - 0.05, -0.31, 0.62, TAMPO - 0.02, 0.31, p, null, true); g.box(-0.635, TAMPO - 0.022, -0.325, 0.635, TAMPO, 0.325, m, null, true); for (const s of [-1, 1]) { g.box(-0.635, TAMPO - 0.1, min(s * 0.325, s * 0.329), 0.635, TAMPO - 0.02, max(s * 0.325, s * 0.329), shade('#d9cfb4', 0.86), null, true); for (const k of [-1, 1]) g.box(s * 0.55 - 0.025, 0, k * 0.24 - 0.025, s * 0.55 + 0.025, TAMPO - 0.05, k * 0.24 + 0.025, shade('#8a6238', 0.8)); } g.box(-0.55, 0.2, -0.02, 0.55, 0.24, 0.02, shade('#8a6238', 0.7), null, true); };
export const TIJOLO = g => { g.box(-0.1, 0, -0.13, 0.1, 0.06, 0.13, col('#a4512f'), null, true); };
// O ferro: a ponta para +z, a base em y = 0, a pega em cima
export const PEGA = 0.17;
export const FERRO = g => {
  const c = col('#3b3e42'), e = shade('#3b3e42', 1.35), fogo = [2.2, 0.62, 0.08], b = [[-0.055, -0.1], [0.055, -0.1], [0.055, 0.03], [0, 0.125], [-0.055, 0.03]]; for (const [y0, y1, k, cor] of [[0, 0.016, 1.06, e], [0.016, 0.075, 0.96, c], [0.075, 0.088, 1.02, e]]) { for (let i = 0; i < 5; i++) { const p = b[i], q = b[(i + 1) % 5], n = [q[1] - p[1], 0, -(q[0] - p[0])], l = Math.hypot(n[0], n[2]) || 1; g.quad([p[0] * k, y0, p[1] * k], [p[0] * k, y1, p[1] * k], [q[0] * k, y1, q[1] * k], [q[0] * k, y0, q[1] * k], [-n[0] / l, 0, -n[2] / l], U4, cor); g.quad([0, y1, 0], [q[0] * k, y1, q[1] * k], [p[0] * k, y1, p[1] * k], [p[0] * k, y1, p[1] * k], [0, 1, 0], U4, cor); } }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(min(s * 0.0528, s * 0.0545), 0.03, -0.078 + i * 0.036, max(s * 0.0528, s * 0.0545), 0.05, -0.058 + i * 0.036, fogo, null, true); g.box(-0.03, 0.03, -0.0985, 0.03, 0.05, -0.0965, fogo, null, true);
  for (const z of [-0.07, 0.05]) g.box(-0.007, 0.086, z - 0.007, 0.007, PEGA, z + 0.007, e); g.tube([[0, PEGA, -0.088], [0, PEGA + 0.006, -0.01], [0, PEGA, 0.068]], 0.0155, 9, col('#8a5a30')); g.sphere(0, 0.098, 0.088, 0.012, 0.014, 0.018, e, null, 7, 5);
};
// O abano de palha: a pega na origem, a folha para +y
export const ABANO = g => { const c = col('#d2ab62'), r = col('#a3482a'); g.tube([[0, -0.07, 0], [0, 0.07, 0]], 0.011, 7, col('#8a6238')); for (let i = 0; i < 7; i++) { const y = 0.06 + i * 0.034, w = 0.06 + sin((i + 0.6) / 7 * PI) * 0.09; g.box(-w, y, -0.004, w, y + 0.033, 0.004, i % 3 === 1 ? r : shade('#d2ab62', 0.94 + (i % 2) * 0.1), null, true); } g.box(-0.07, 0.29, -0.005, 0.07, 0.3, 0.005, c, null, true); };

// ---------- A camisa ----------
// Deitada ao comprido: a gola para +x. Triângulos pretos, vermelhos e brancos, com riscas amarelas
const CRU = '#ece2c9', CORTES = [[-0.34, 0.36, -0.2, 0.2], [0.14, 0.34, 0.2, 0.3], [0.14, 0.34, -0.3, -0.2]];
export const CAMISA = g => {
  for (const [x0, x1, z0, z1] of CORTES) { g.box(x0, 0, z0, x1, 0.012, z1, col(CRU), null, true); const nx = Math.round((x1 - x0) / 0.0875), nz = Math.round((z1 - z0) / 0.08), a = (x1 - x0) / nx, d = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const X = x0 + i * a, Z = z0 + j * d, y = 0.0126, k = (i + j) % 2, t = (p, q, r, c) => g.quad(p, q, r, r, [0, 1, 0], U4, c), e = 0.007; t([X + e, y, Z + e], [X + e, y, Z + d - e], [X + a - e, y, Z + (k ? d - e : e)], col(k ? '#1d1a1a' : '#b3261e')); if (!k) t([X + a - e, y, Z + d - e], [X + a - e, y, Z + e * 3], [X + e * 3, y, Z + d - e], col('#1d1a1a')); } for (let i = 1; i < nx; i += 2) g.box(x0 + i * a - 0.005, 0.0122, z0, x0 + i * a + 0.005, 0.0134, z1, col('#e3a92b'), null, true); }
  g.box(0.352, 0.002, -0.075, 0.395, 0.022, 0.075, col('#b3261e'), null, true); g.box(-0.34, 0.0135, -0.013, 0.36, 0.0155, 0.013, col('#f3ead4'), null, true); for (let i = 0; i < 6; i++) g.lathe(-0.28 + i * 0.118, 0, [[0.001, 0.0195], [0.009, 0.019], [0.0095, 0.0155]], 9, col('#1d1a1a'));
};
// As dobras de quem esteve amarrotada num cesto: cinco zonas, uma por passagem do ferro
export const PASSAGENS = [[-0.27, 0.3, -0.13], [-0.27, 0.3, 0.0], [-0.27, 0.3, 0.13], [0.15, 0.33, -0.25], [0.15, 0.33, 0.25]];
export const RUGAS = k => g => { const [x0, x1, z] = PASSAGENS[k], n = k < 3 ? 6 : 3; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n), w = sin(i * 2.7 + k * 1.9) * 0.05, h = 0.008 + ((i * 5 + k * 3) % 4) * 0.0025; g.tube([[x - w, 0.008, z - 0.062], [x + w * 0.4, 0.010, z - 0.01], [x + w, 0.008, z + 0.062]], [0.002, h, 0.002], 6, shade(i % 3 === 1 ? '#8f2a20' : CRU, 0.8 + (i % 2) * 0.1)); } };
// Dobrada em quadrado, com a gola à vista: é assim que se leva
export const CAMISA_DOBRADA = g => { for (let i = 0; i < 3; i++) g.box(-0.16 + i * 0.002, i * 0.016, -0.13, 0.16 - i * 0.002, i * 0.016 + 0.0155, 0.13, i % 2 ? shade(CRU, 0.9) : col(CRU), null, true); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const X = -0.155 + i * 0.0775, Z = -0.125 + j * 0.083, y = 0.0482, k = (i + j) % 2; g.quad([X + 0.006, y, Z + 0.006], [X + 0.006, y, Z + 0.077], [X + 0.07, y, Z + (k ? 0.077 : 0.006)], [X + 0.07, y, Z + (k ? 0.077 : 0.006)], [0, 1, 0], U4, col(k ? '#1d1a1a' : '#b3261e')); } g.box(-0.07, 0.047, 0.07, 0.07, 0.062, 0.122, col('#b3261e'), null, true); g.box(-0.011, 0.0485, -0.13, 0.011, 0.0505, 0.07, col('#f3ead4'), null, true); };
// Engomar: o ferro vai da direita para a esquerda, carrega e volta ao tijolo. T.v(x, y, z, o): um ponto da mesa no mundo
export class Engoma {
  constructor(o, T, { casa = [-0.5, TAMPO + 0.06, 0.02], cada } = {}) { Object.assign(this, { o, T, cada }); this.casa = V(...casa); this.p = this.casa.clone(); this.de = this.casa.clone(); this.t = 0; this.w = 0; this.h = 0; }
  // Uma passagem: devolve logo; acaba quando livre volta a ser verdade
  passa(k, torto) { const [x0, x1, z] = PASSAGENS[k]; this.s = { k, a: V(x0, TAMPO + 0.016, z), b: V(x1, TAMPO + 0.016, z), t: 0, torto }; this.de.copy(this.p); }
  volta() { this.s = { a: this.casa, b: this.casa, t: 0, fim: true }; this.de.copy(this.p); }
  get livre() { return !this.s; }
  passo(b, dt) {
    if (this.feito) return; this.t += dt; eixos(b); const { o, T, p } = this, s = this.s; this.w = min(1, this.w + dt * 2.4); if (this.sai) { this.w -= dt * 4.8; if (this.w <= 0) { this.feito = true; larga(b); return; } } let w = smooth(0, 1, this.w), k = 0;
    if (s) { s.t += dt; const u = smooth(0, 0.42, s.t), v = smooth(0.46, s.fim ? 0.47 : 1.5, s.t); p.lerpVectors(this.de, s.a, u); p.y += sin(PI * u) * 0.07; if (v > 0) { p.lerpVectors(s.a, s.b, v); p.z += s.torto ? sin(v * 14) * 0.022 : 0; } k = v; this.cada?.(s, v, o); if (s.t > (s.fim ? 0.6 : 1.62)) this.s = null; }
    T.v(p.x, p.y, p.z, o.position); o.rotation.set(0, b.root.rotation.y + PI / 2, 0); /* quanto mais longe está o ferro, mais o corpo se debruça; o que sobrar fica ao alcance do braço */ this.d = (this.d ?? 0.2) + (0.24 + clamp((p.z + 0.12) * 0.85, 0, 0.28) - (this.d ?? 0.2)) * min(1, dt * 5); inclina(b, this.d * w); b.bones[4].rotateX(0.12 * w); A.copy(o.position); A.y += PEGA + 0.012; if (w > 0.9 && s && !s.fim) { const y = A.y; aoAlcance(b, 'D', A, 0.02); o.position.x = A.x; o.position.z = A.z; A.y = y; } mao(b, 'D', A, w, P.copy(BAIXO), D.copy(F).addScaledVector(L, 0.12), 0.35, true); /* a esquerda estica o pano, à frente do ferro */ this.h += ((p.x > 0.12 ? -0.46 : 0) - this.h) * min(1, dt * 5); T.v(0.47 + (this.h < -0.2 ? 0.06 : 0), TAMPO + 0.022, -0.12, B); mao(b, 'E', B, w, P.copy(BAIXO), D.copy(F).addScaledVector(L, -0.2), 0.45, true); b.fecha?.((b.fechada || 0) | 2);
  }
}
// Abanar as brasas: o ferro está no tijolo, o abano vai e vem ao lado dele
export class Abana {
  constructor(o, alvo, { seg = 2.6, cada } = {}) { Object.assign(this, { o, seg, cada }); this.a = alvo.clone(); this.p0 = o.position.clone(); this.q0 = o.quaternion.clone(); this.t = 0; this.n = 0; }
  passo(b, dt) {
    if (this.feito) return; const { o, seg } = this, t = this.t += dt, e = smooth(0.1, 0.6, t) * (1 - smooth(seg - 0.6, seg - 0.1, t)), w = smooth(0, 0.35, t) * (1 - smooth(seg - 0.25, seg, t)), f = t * 10.5, k = sin(f) * 0.42 + 0.12; eixos(b); inclina(b, 0.16 * w); b.bones[4].rotateX(0.22 * w);
    A.copy(this.a).addScaledVector(L, -0.25).addScaledVector(F, -0.07); A.y += 0.15 + sin(f) * 0.03; A.lerpVectors(this.p0, A, e); /* o cabo sai da mão para a esquerda, e a folha sobe e desce */ D.copy(L).multiplyScalar(cos(k)).addScaledVector(CIMA, sin(k)).addScaledVector(F, 0.12).normalize(); N.copy(L).multiplyScalar(-sin(k)).addScaledVector(CIMA, cos(k)); B.crossVectors(D, N).normalize(); N.crossVectors(B, D); Q.setFromRotationMatrix(M4.makeBasis(B, D, N)); o.position.copy(A); o.quaternion.slerpQuaternions(this.q0, Q, e); mao(b, 'D', A, w, P.copy(N).negate(), C.copy(F), 0.4, true); b.fecha?.(2);
    const n = floor(f / (2 * PI)); if (n > this.n && e > 0.9) { this.n = n; this.cada?.(t / seg); } if (t >= seg) { this.feito = true; larga(b); }
  }
}

// ---------- Os botões ----------
export const CORB = ['#c9342b', '#1f6fb0', '#e0b12e', '#2f8a57', '#f3ead4', '#7a3f8c', '#d9531e'];
export const BOTAO = i => g => { const c = CORB[i % 7], r = 0.017 + (i % 3) * 0.003; g.lathe(0, 0, [[r, 0.001], [r, 0.006], [r * 0.82, 0.008], [r * 0.74, 0.006], [0.001, 0.006]], 14, col(c)); for (const [x, z] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) g.box(x * 0.005 - 0.0018, 0.0062, z * 0.005 - 0.0018, x * 0.005 + 0.0018, 0.0068, z * 0.005 + 0.0018, [0.03, 0.03, 0.03]); };
export const LATA_B = g => { const c = col('#2f7f86'); g.lathe(0, 0, [[0.001, 0.002], [0.052, 0], [0.052, 0.08], [0.049, 0.08], [0.049, 0.006], [0.001, 0.006]], 18, c); g.lathe(0, 0, [[0.0525, 0.026], [0.0525, 0.054]], 18, col('#e9dfc4')); };
export const TAMPA_B = g => { g.lathe(0, 0, [[0.054, -0.012], [0.055, 0.003], [0.05, 0.006], [0.001, 0.006]], 18, col('#256a70')); };
// Saltam de uma vez e cada um vai para o seu sítio: L [{ o, a (onde cai), t0 }]. Devolve verdade quando estão todos quietos
export class Entorna {
  constructor(L0, de, y) { this.L = L0; this.y = y; this.t = 0; for (const [i, q] of L0.entries()) { q.p0 = de.clone(); q.o.position.copy(de); q.o.visible = true; q.T = 0.55 + (i % 5) * 0.09; q.k = 0.24 + (i % 4) * 0.07; q.g = 5 + (i * 3 % 7); } }
  passo(dt) { const t = this.t += dt; let fim = true; for (const q of this.L) { const u = clamp(t / q.T, 0, 1), r = clamp((t - q.T) / 0.5, 0, 1); q.o.position.lerpVectors(q.p0, q.a, u * 0.86 + r * (2 - r) * 0.14); q.o.position.y = u < 1 ? lerp(q.p0.y, this.y, u * u) + sin(PI * u) * q.k * 0.5 : this.y + abs(sin(r * PI * 2)) * 0.03 * (1 - r); q.o.rotation.set(u < 1 ? t * q.g : sin(r * 9) * 0.5 * (1 - r), q.g, 0); if (r < 1) fim = false; } return fim; }
}
// De cócoras: a mão direita apanha um de cada vez e deita-o na palma da esquerda. L: as malhas; cada(i)
export class Cata {
  constructor(L0, { cada, seg = 0.62, guarda = true } = {}) { Object.assign(this, { L: L0.map(o => ({ o, p0: o.position.clone() })), cada, seg, guarda }); this.t = 0; this.T = 0.75 + L0.length * seg + 0.75; }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, { T, seg } = this, w = smooth(0, 0.6, t) * (1 - smooth(T - 0.6, T, t)); eixos(b); noCorpo(b, POSE.mexe, w, 0, 0.3); inclina(b, 0.26 * w); b.bones[4].rotateX(0.12 * w); const r = b.root.position, k = b.root.scale.x;
    /* a palma da esquerda, à frente do joelho */ C.set(r.x, r.y + lerp(0.95, 0.5, w) * k, r.z).addScaledVector(F, 0.36).addScaledVector(L, 0.13); mao(b, 'E', C, max(w, 0.001), P.copy(CIMA).addScaledVector(L, -0.2), D.copy(F).addScaledVector(L, -0.4), 0.3, true);
    const i = clamp(floor((t - 0.7) / seg), -1, this.L.length), q = this.L[i], u = (t - 0.7) / seg - i; B.copy(C).addScaledVector(L, -0.1).addScaledVector(F, 0.02); B.y += 0.1; if (q) { A.copy(q.p0); A.y += 0.045; if (u < 0.5) A.lerpVectors(B, A, smooth(0, 0.42, u)); else { A.lerp(B, smooth(0.55, 0.95, u)); q.o.position.copy(A); q.o.position.y -= 0.035; if (!q.ja) { q.ja = 1; this.cada?.(i); } } } else A.copy(B); mao(b, 'D', A, w, P.copy(BAIXO).addScaledVector(L, 0.2), D.copy(F).addScaledVector(BAIXO, 0.9), 0.5, true);
    for (const [j, x] of this.L.entries()) if (j < i || t > T - 0.75) { const a = j * 2.4; x.o.position.copy(C).addScaledVector(F, 0.03 + cos(a) * 0.022).addScaledVector(L, -0.02 + sin(a) * 0.022); x.o.position.y += 0.026 + j * 0.004; x.o.rotation.set(0.2, a, 0.1); if (this.guarda && t > T - 0.35) x.o.visible = false; } if (t >= T) { this.feito = true; larga(b); }
  }
}

// ---------- Lavar o carro ----------
export const ESPONJA = g => { g.box(-0.062, -0.022, -0.042, 0.062, 0.022, 0.042, col('#e8c34a'), null, true); for (let i = 0; i < 9; i++) g.box(-0.05 + (i * 37 % 10) * 0.01, 0.0222, -0.034 + (i * 23 % 7) * 0.01, -0.044 + (i * 37 % 10) * 0.01, 0.0228, -0.028 + (i * 23 % 7) * 0.01, shade('#e8c34a', 0.6)); };
export const ESPUMA = (i, ru, rv) => g => { for (let k = 0; k < 34; k++) { const a = k * 2.4 + i, r = Math.sqrt((k + 0.5) / 34), s = (0.014 + ((k * 7 + i) % 5) * 0.0065) * (1.15 - r * 0.4); g.sphere(cos(a) * r * ru, s * 0.3, sin(a) * r * rv, s, s * 0.6, s, shade('#f4f8fb', 0.95 + (k % 3) * 0.03), null, 9, 6); } };
// Esfregar em círculos à volta de c: u e v são os lados da chapa, n o que sai dela
export class Esfrega {
  constructor(o, c, u, v, n, { seg = 3, ru = 0.24, rv = 0.16, cada, dobra = 0.2, baixo = 0 } = {}) { Object.assign(this, { o, seg, ru, rv, cada, dobra, baixo }); this.c = c.clone(); this.u = u.clone().normalize(); this.v = v.clone().normalize(); this.n = n.clone().normalize(); this.t = 0; this.k = -1; }
  passo(b, dt) {
    if (this.feito) return; const { o, c, u, v, n, seg } = this, t = this.t += dt, w = smooth(0, 0.45, t) * (1 - smooth(seg - 0.4, seg, t)), f = t * 6.4, q = clamp((t - 0.4) / (seg - 0.9), 0, 1), r = 0.35 + 0.65 * q; eixos(b); if (this.baixo) noCorpo(b, POSE.mexe, w * this.baixo, 0, 0.3); inclina(b, this.dobra * w); b.bones[4].rotateX(0.1 * w);
    A.copy(c).addScaledVector(u, cos(f) * this.ru * r).addScaledVector(v, sin(f) * this.rv * r).addScaledVector(n, 0.022 + 0.25 * (1 - w)); o.visible = w > 0.15; o.position.copy(A); B.copy(v); Q.setFromRotationMatrix(M4.makeBasis(N.crossVectors(n, B).normalize(), n, B)); o.quaternion.copy(Q); A.addScaledVector(n, 0.03); mao(b, 'D', A, w, P.copy(n).negate(), D.copy(F).addScaledVector(CIMA, abs(n.y) > 0.6 ? 0 : 0.7), 0.5, true); B.copy(c).addScaledVector(L, 0.36).addScaledVector(n, 0.03); mao(b, 'E', B, w * 0.85, P.copy(n).negate(), D.copy(F).addScaledVector(CIMA, abs(n.y) > 0.6 ? 0 : 0.7), 0.5, true);
    const k = floor(f / PI); if (k > this.k) { this.k = k; if (w > 0.8) this.cada?.(q, A); } if (t >= seg) { this.feito = true; o.visible = false; larga(b); }
  }
}

// ---------- A porta ----------
// Abre (ou fecha) a porta da frente com a mão no puxador: é a mão que manda na porta. s: 1 a de quem conduz, −1 a do lado
export class Porta {
  constructor(v, { s = -1, fecha = false, seg = 1.7, ate = 1 } = {}) { Object.assign(this, { v, s, fecha, seg, ate }); this.nome = nomePorta(s, false); this.m = puxador(v, 0); this.t = 0; }
  passo(b, dt) {
    if (this.feito) return; const { v, s, m, seg, nome } = this, A0 = v.asp, t = this.t += dt, w = smooth(0, 0.45, t) * (1 - smooth(seg - 0.3, seg, t)), k = smooth(0.5, seg - 0.3, t); eixos(b); if (!this.ja && t > 0.42) { this.ja = 1; if (!this.fecha) v.porta(nome, 90, 1); } const p = A0?.pecas?.get(nome); if (p && this.ja) p.mao = (this.fecha ? 1 - k : k) * this.ate;
    naPorta(v, nome, s * (m[0] + 0.02), m[1], m[2], A); inclina(b, 0.14 * w); N.set(-s, 0, 0).applyQuaternion(v.quat); mao(b, s < 0 ? 'D' : 'E', A, w, P.copy(N).addScaledVector(BAIXO, 0.2), D.copy(F).addScaledVector(CIMA, 0.1), 0.4, true); b.fecha?.(w > 0.7 ? (s < 0 ? 2 : 1) : 0);
    if (t >= seg) { this.feito = true; larga(b); if (p) { if (this.fecha) A0.fecha(nome); else p.t = 90; } }
  }
}
// Puxa uma cadeira pelas costas, a recuar com ela. de, ate: onde está e onde fica (a cadeira olha para +z dela)
export class PuxaCadeira {
  constructor(m, o, ate, { seg = 1.9 } = {}) { this.p = m.p; this.o = o; this.seg = seg; this.p0 = o.position.clone(); this.p1 = ate.clone(); this.t = 0; this.w = o.rotation.y; }
  passo(b, dt) {
    if (this.feito) return; const { o, seg } = this, t = this.t += dt, w = smooth(0, 0.45, t) * (1 - smooth(seg - 0.35, seg, t)), u = smooth(0.5, seg - 0.4, t); eixos(b); o.position.lerpVectors(this.p0, this.p1, u); o.position.y = this.p0.y + sin(PI * u) * 0.012; inclina(b, 0.24 * w); const fx = sin(this.w), fz = cos(this.w); for (const s of [1, -1]) { A.set(o.position.x - fx * 0.23 + fz * s * 0.16, o.position.y + 0.87, o.position.z - fz * 0.23 - fx * s * 0.16); mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(BAIXO), D.copy(F).addScaledVector(BAIXO, 0.35), 0.35, true); } b.fecha?.(w > 0.7 ? 3 : 0); if (t >= seg) { this.feito = true; larga(b); }
  }
}

// ---------- A mesa ----------
// O copo tem o centro na origem, para ir à boca. cor: o sumo
export const COPO = cor => g => { const v = [0.74, 0.84, 0.86]; g.lathe(0, 0, [[0.001, -0.055], [0.029, -0.055], [0.036, 0.055], [0.0335, 0.055], [0.033, 0.036], [0.001, 0.036]], 18, v); g.lathe(0, 0, [[0.0298, -0.048], [0.0355, 0.034]], 18, col(cor)); g.lathe(0, 0, [[0.0332, 0.0365], [0.001, 0.0368]], 18, shade(cor, 1.15)); g.tube([[0.012, -0.03, 0], [0.026, 0.1, 0.004]], 0.0028, 5, col('#c9342b')); };
export const BANDEJA = g => { g.lathe(0, 0, [[0.001, 0], [0.19, 0], [0.205, 0.018], [0.198, 0.018], [0.186, 0.007], [0.001, 0.007]], 26, col('#8a5a30')); };
export const CONTA = g => { g.lathe(0, 0, [[0.001, 0], [0.07, 0], [0.095, 0.012], [0.09, 0.013], [0.068, 0.005], [0.001, 0.005]], 22, col('#f0ead9')); g.box(-0.035, 0.006, -0.055, 0.035, 0.0075, 0.055, col('#fbf8ee'), null, true); for (let i = 0; i < 5; i++) g.box(-0.026, 0.0076, -0.04 + i * 0.016, i === 4 ? 0.026 : 0.012 - (i % 2) * 0.008, 0.0079, -0.036 + i * 0.016, col(i === 4 ? '#1d1a1a' : '#8d8a80')); };
// Um copo na mão direita: sai da mesa, encontra o outro no meio e volta. M: onde se tocam; lado: para que lado recua (a mão de cada um)
export class Brinda {
  constructor(o, M, { seg = 2.6, aoTocar } = {}) { this.o = o; this.M = M.clone(); this.seg = seg; this.aoTocar = aoTocar; this.p0 = o.position.clone(); this.t = 0; }
  passo(b, dt) {
    if (this.feito) return; const { o, seg } = this, t = this.t += dt, w = smooth(0, 0.42, t) * (1 - smooth(seg - 0.4, seg, t)), u = smooth(0.45, 1.05, t) * (1 - smooth(1.5, seg - 0.45, t)), e = smooth(0.95, 1.12, t) * (1 - smooth(1.2, 1.45, t)); eixos(b); B.copy(this.M).addScaledVector(F, -0.075 + 0.037 * e); B.y += 0.03 * sin(PI * clamp((t - 0.9) / 0.6, 0, 1)); C.lerpVectors(this.p0, B, u); C.y += sin(PI * u) * 0.02; o.position.copy(C); inclina(b, 0.12 * w * (0.4 + 0.6 * u)); A.copy(C).addScaledVector(L, -0.044); mao(b, 'D', A, w, P.copy(L), D.copy(F).addScaledVector(CIMA, 0.08), 0.35, true); b.fecha?.(w > 0.7 ? 2 : 0);
    if (e > 0.9 && !this.ja) { this.ja = 1; this.aoTocar?.(); } if (t >= seg) { o.position.copy(this.p0); this.feito = true; maoLivre(b, 'D'); }
  }
}
// Oferece a mão, com a palma para cima: para tirar para dançar, ou para ajudar a sair do carro
export class DaMao { constructor(seg = 2.2, alto = 1.02) { this.t = 0; this.seg = seg; this.alto = alto; } passo(b, dt) { if (this.feito) return; const t = this.t += dt, w = smooth(0, 0.5, t) * (1 - smooth(this.seg - 0.5, this.seg, t)), r = b.root.position; eixos(b); inclina(b, 0.1 * w); A.set(r.x, r.y + this.alto, r.z).addScaledVector(F, 0.5).addScaledVector(L, -0.1); mao(b, 'D', A, w, P.copy(CIMA).addScaledVector(L, 0.15), D.copy(F), 0.6, true); if (t >= this.seg) { this.feito = true; maoLivre(b, 'D'); } } }
