// Comer e beber à vista. A coisa sai do saco, abre-se, vai à boca às dentadas e fica mesmo mais pequena a cada uma; mastiga-se, e no fim limpa-se a boca.
// O que vem em pacote segura-se com a esquerda e tira-se com a direita. De prato, come-se com garfo (Garfo). Quem conta o tempo é gesto() em gestos.js.
import * as THREE from 'three';
import { mao } from './maos.js';
import { COISA, geoDe, naMao } from '../lojas/lista.js';
import { col, GB } from '../geo.js';
import { smooth, clamp, damp } from '../util.js';
const { sin, cos, max, min, exp, floor, random } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), F = V(), L = V(), A = V(), P = V(), D = V(), Q = V(), BOCA = V(), EIXO = V(), E2 = V(), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); }, poe = (o, b, f, e, y) => { const r = b.root.position, k = b.root.scale.x; return o.set(r.x + (F.x * f + L.x * e) * k, r.y + y * k, r.z + (F.z * f + L.z * e) * k); };

// Dentadas: n; cor: por dentro; resto: o que fica por comer (caroço, casca, espinha, copo), em parte da altura; eixo: ao longo de que lado se come
const MORDE = { pao: { n: 4, cor: '#f1dfb8', resto: 0, eixo: 2, de: -0.105, ate: 0.105 }, fruta: { n: 4, cor: '#f4b83c', resto: 0.3 }, banana: { n: 4, cor: '#f7efcb', resto: 0.3 }, peixe: { n: 4, cor: '#efe7d8', resto: 0.42 }, bolo: { n: 3, cor: '#c58b4c', resto: 0 }, gelado: { n: 4, cor: '#f6ecd8', resto: 0.6 } };
const PACOTE = { bolachas: { n: 4, cor: '#c98a43', t: [0.021, 0.021, 0.005] }, ginguba: { n: 5, cor: '#a8632c', t: [0.008, 0.008, 0.011] }, sardinha: { n: 4, cor: '#9aa6a8', t: [0.009, 0.013, 0.026] } }, GOLES = [[1.2, 2.1], [2.6, 3.4], [3.85, 4.6]];
export const modo = (id, bebe) => bebe ? 'bebe' : PACOTE[id] ? 'pacote' : 'morde';
const N = (id, bebe) => bebe ? GOLES.length : (PACOTE[id] || MORDE[id] || MORDE.fruta).n, quando = (id, bebe, i) => bebe ? GOLES[i][0] + 0.18 : PACOTE[id] ? 1.55 + i * 1.12 : 1.02 + i * 1.2;
export const dura = (id, bebe) => bebe ? 5.5 : quando(id, false, N(id) - 1) + 1.35;
export const bocados = N;

// Uma dentada de verdade: o que está acima do corte recolhe até ele, em meia-lua, e fica da cor de dentro
function corta(m, eixo, c, r, cor) {
  const G0 = m.userData.g0 ||= m.geometry, G = m.geometry === G0 ? (m.geometry = G0.clone()) : m.geometry, p0 = G0.attributes.position, p = G.attributes.position, q0 = G0.attributes.color, q = G.attributes.color, a = eixo, u = (a + 1) % 3, v = (a + 2) % 3, X = [0, 0, 0]; m.userData.meu = true;
  for (let i = 0; i < p0.count; i++) { X[0] = p0.getX(i); X[1] = p0.getY(i); X[2] = p0.getZ(i); const d = X[u] * X[u] + X[v] * X[v], l = c + min(1, d / (r * r)) * r * 0.3 + sin(X[u] * 900 + X[v] * 700) * 0.0012, fora = X[a] > l; if (fora) X[a] = l; p.setXYZ(i, X[0], X[1], X[2]); if (fora) q.setXYZ(i, cor[0], cor[1], cor[2]); else q.setXYZ(i, q0.getX(i), q0.getY(i), q0.getZ(i)); } p.needsUpdate = q.needsUpdate = true; if (G.boundingSphere === null) G.computeBoundingSphere();
}
const tira = m => { if (!m) return; m.removeFromParent(); if (m.userData.meu) m.geometry.dispose(); };
export function largaComida(S) { tira(S.item); tira(S.item2); tira(S.pedaco); S.item = S.item2 = S.pedaco = null; }
const pedaco = (g, id) => { const o = PACOTE[id], b = new GB(); b.sphere(0, 0, 0, ...o.t, col(o.cor), null, 8, 6); const m = new THREE.Mesh(b.build(), g.M.prop); m.userData.meu = true; m.position.set(0.05, -0.142, 0.03); return m; };
function migalhas(S, cor, n) { const g = S.g, c = col(cor), k = 1.5; for (let i = 0; i < n; i++) g.fx?.smoke?.add({ x: BOCA.x + F.x * 0.03, y: BOCA.y - 0.02, z: BOCA.z + F.z * 0.03, vx: F.x * 0.3 + (random() - 0.5) * 0.5, vy: random() * 0.4, vz: F.z * 0.3 + (random() - 0.5) * 0.5, l: 0.5 + random() * 0.25, s0: 0.012, s1: 0.009, r: min(1, c[0] * k), g: min(1, c[1] * k), b: min(1, c[2] * k), a: 0.95, grav: 6, drag: 0.4 }); }
// Cada dentada ou gole: som, e o que dá a quem come
function provou(S, i, bebe) { if (S.n > i) return false; S.n = i + 1; const f = S.o.meio, n = S.total; S.o.meio = null; S.g.audio.ruido?.(bebe ? 'o_bebe' : 'o_come', 0.32); f?.(); S.o.cada?.(i, n); return true; }
// Vai buscar a coisa ao saco que se traz a tiracolo, atrás da anca
const aoSaco = b => { poe(A, b, -0.13, -0.24, 1.02); P.copy(F); D.copy(BAIXO).addScaledVector(F, -0.3); };
// As costas da mão passam pela boca
const limpa = (b, k) => { A.copy(BOCA).addScaledVector(F, 0.045).addScaledVector(L, 0.05 - 0.13 * k); A.y -= 0.012; P.copy(F).addScaledVector(BAIXO, 0.25); D.copy(L).addScaledVector(CIMA, 0.12); };
const segue = (S, R, o, r = 15) => { (S.p ||= A.clone()).sub(S.r0 ||= R.clone()).add(R); S.r0.copy(R); S.p.lerp(A, 1 - exp(-r * (S.dt || 0.02))); return S.p; }, segue2 = (S, R, r = 13) => { (S.p2 ||= A.clone()).sub(S.r2 ||= R.clone()).add(R); S.r2.copy(R); S.p2.lerp(A, 1 - exp(-r * (S.dt || 0.02))); return S.p2; };
const mastiga = (b, S, k) => { if (k > 0.01) b.bones[4].rotateX((0.045 + sin(S.t * 13.5) * 0.026) * k); }, naBoca = b => b.bones[4].localToWorld(BOCA.set(0, 0.03, 0.12));

export function aBoca(b, w, S, bebe) { const id = S.o.coisa; S.total ||= N(id, bebe); eixos(b); if (bebe) goles(b, w, S, id); else if (PACOTE[id]) doPacote(b, w, S, id); else asDentadas(b, w, S, id); }

function asDentadas(b, w, S, id) {
  const o = COISA[id], K = MORDE[id] || MORDE.fruta, t = S.t, R = b.root.position, n = K.n, fim = quando(id, false, n - 1), a0 = K.de ?? 0, a1 = K.ate ?? (o?.h || 0.1), pm = K.eixo ? 0 : a1 / 2, eixo = K.eixo ?? 1; let v = 0, m = 0; for (let i = 0; i < n; i++) { const q = quando(id, false, i); v = max(v, smooth(q - 0.36, q - 0.03, t) * (1 - smooth(q + 0.16, q + 0.46, t))); m = max(m, smooth(q + 0.12, q + 0.3, t) * (1 - smooth(q + 0.8, q + 1.05, t))); }
  if (o && t > 0.36 && !S.item && !S.acabou) { S.item = naMao(S.g, id, 'D'); S.z0 = S.item.position.z; b.bones[10].add(S.item); S.c = a1; S.g.audio.burst?.(0.06, 1800, 800, 0.05, 'bandpass', 0.8); }
  b.bones[4].rotateX(0.13 * v); mastiga(b, S, m); naBoca(b); for (let i = 0; i < n; i++) if (t > quando(id, false, i) + 0.08 && provou(S, i, false)) { const sobra = a0 + (a1 - a0) * K.resto; S.c = a1 - (a1 - sobra) * (i + 1) / n; migalhas(S, K.cor, 4); if (i === n - 1 && !K.resto) { tira(S.item); S.item = null; S.acabou = true; } else if (S.item) { corta(S.item, eixo, S.c, (o?.w || 0.07) / 2, col(K.cor)); S.item.position.z = S.z0 + max(0, pm + 0.045 - S.c); } }
  if (S.item) b.fecha((b.fechada || 0) | 2); const c = max(S.c ?? a1, pm + 0.045), l = o?.w || 0.07; EIXO.copy(F).multiplyScalar(-0.55).addScaledVector(CIMA, 0.6).normalize();
  if (t < 0.4) aoSaco(b); else if (t > fim + 0.62) { const k = smooth(fim + 0.62, fim + 1.05, t); if (K.resto && S.item && k < 0.55) { aoSaco(b); if (k > 0.45) { tira(S.item); S.item = null; S.acabou = true; } } else limpa(b, k); }
  else { poe(Q, b, 0.3, -0.12, 1.17); EIXO.lerp(CIMA, 1 - v).normalize(); A.copy(BOCA).addScaledVector(EIXO, -(c - pm - 0.014)).lerp(Q, 1 - v).addScaledVector(L, -(l / 2 + 0.004)); P.copy(L); D.crossVectors(P, EIXO); } mao(b, 'D', segue(S, R), w, P, D, 0.9, true);
}

function goles(b, w, S, id) {
  const o = COISA[id], t = S.t, R = b.root.position, h = o?.h || 0.22, l = o?.w || 0.075, tampa = id !== 'leite', G = GOLES; let v = 0, qual = 0; G.forEach(([a, z], i) => { const q = smooth(a - 0.3, a + 0.02, t) * (1 - smooth(z - 0.1, z + 0.2, t)); if (q > v) { v = q; qual = i; } });
  if (o && t > 0.36 && !S.item && !S.acabou) { S.item = naMao(S.g, id, 'D'); b.bones[10].add(S.item); S.g.audio.burst?.(0.06, 1800, 800, 0.05, 'bandpass', 0.8); } if (S.item) b.fecha((b.fechada || 0) | 2);
  b.bones[4].rotateX(-(0.2 + qual * 0.07) * v); mastiga(b, S, t > G[2][1] ? 0 : v * 0.35); naBoca(b); G.forEach(([a], i) => { if (t > a + 0.18) provou(S, i, true); }); EIXO.copy(F).multiplyScalar(-0.88).addScaledVector(CIMA, -0.3 - qual * 0.17).normalize(); const E = 4.95;
  if (t < 0.4) aoSaco(b); else if (t > E) { aoSaco(b); if (t > E + 0.24 && S.item) { tira(S.item); S.item = null; S.acabou = true; } } else { poe(Q, b, 0.3, -0.12, 1.17); EIXO.lerp(CIMA, 1 - v).normalize(); A.copy(BOCA).addScaledVector(EIXO, -h * 0.46).lerp(Q, 1 - v).addScaledVector(L, -(l / 2 + 0.004)); P.copy(L); D.crossVectors(P, EIXO); } mao(b, 'D', segue(S, R), w, P, D, 0.9, true);
  // A esquerda desenrosca a tampa e, no fim, limpa a boca
  const u = smooth(0.42, 0.6, t) * (1 - smooth(1.0, 1.2, t)), z = smooth(4.7, 4.85, t) * (1 - smooth(5.25, 5.45, t)); if (tampa && t > 0.98 && S.item && !S.aberta) { S.aberta = true; corta(S.item, 1, h * 0.915, l / 4, [0.05, 0.05, 0.05]); S.g.audio.ruido?.('o_sopro', 0.12); }
  if (u > 0.01 && tampa) { const g = sin(t * 15) * 0.35; poe(A, b, 0.3, -0.12 + 0.01, 1.17 + h / 2 + 0.03); P.copy(BAIXO); D.copy(L).multiplyScalar(-1).addScaledVector(F, 0.45 + g); mao(b, 'E', segue2(S, R, 18), w * u, P, D, 0.6, true); } else if (z > 0.01) { const k = smooth(4.8, 5.3, t); A.copy(BOCA).addScaledVector(F, 0.045).addScaledVector(L, -0.05 + 0.13 * k); A.y -= 0.012; P.copy(F).addScaledVector(BAIXO, 0.25); D.copy(L).multiplyScalar(-1).addScaledVector(CIMA, 0.12); mao(b, 'E', segue2(S, R, 18), w * z, P, D, 0.6, true); } else S.p2 = S.r2 = null;
}

function doPacote(b, w, S, id) {
  const o = COISA[id], K = PACOTE[id], t = S.t, R = b.root.position, n = K.n, h = o.h, fim = quando(id, false, n - 1), guarda = fim + 0.62; let v = 0, m = 0, d = 0; for (let i = 0; i < n; i++) { const q = quando(id, false, i); v = max(v, smooth(q - 0.34, q - 0.02, t) * (1 - smooth(q + 0.12, q + 0.4, t))); d = max(d, smooth(q - 0.74, q - 0.5, t) * (1 - smooth(q - 0.4, q - 0.2, t))); m = max(m, smooth(q + 0.1, q + 0.28, t) * (1 - smooth(q + 0.75, q + 1.0, t))); }
  // O pacote sai do saco com a direita e passa para a esquerda
  if (t > 0.36 && !S.item && !S.acabou) { S.item = naMao(S.g, id, t < 0.72 ? 'D' : 'E'); S.na = t < 0.72 ? 'D' : 'E'; b.bones[S.na === 'D' ? 10 : 7].add(S.item); S.g.audio.ruido?.('o_papel', 0.16); } if (S.item && S.na === 'D' && t > 0.74) { tira(S.item); S.item = naMao(S.g, id, 'E'); S.na = 'E'; b.bones[7].add(S.item); } if (S.item) b.fecha((b.fechada || 0) | (S.na === 'D' ? 2 : 1));
  b.bones[4].rotateX(0.16 * max(d, 0.5 * smooth(0.7, 1, t) * (1 - v)) * (1 - smooth(fim, fim + 0.4, t)) + 0.05 * v); mastiga(b, S, m); naBoca(b); for (let i = 0; i < n; i++) { const q = quando(id, false, i); if (t > q - 0.46 && t < q + 0.06 && !S.pedaco && !(S.n > i)) { S.pedaco = pedaco(S.g, id); b.bones[10].add(S.pedaco); if (S.item) S.g.audio.ruido?.('o_papel', 0.07); } if (t > q + 0.07 && provou(S, i, false)) { tira(S.pedaco); S.pedaco = null; migalhas(S, K.cor, 2); } }
  // Direita: tira, mete na boca, e no fim limpa-se
  poe(E2, b, 0.29, 0.03, 1.12 + h / 2); if (t < 0.4) aoSaco(b); else if (t < 0.82) { poe(A, b, 0.3, -0.05, 1.14); P.copy(L); D.copy(F).addScaledVector(CIMA, 0.05); } else if (t > guarda) limpa(b, smooth(guarda + 0.05, guarda + 0.5, t)); else { A.copy(E2); A.y += 0.05 - 0.03 * d; A.addScaledVector(L, -0.035).addScaledVector(F, -0.05); if (t < 1.2) A.x += sin(t * 38) * 0.004; Q.copy(BOCA).addScaledVector(F, 0.03).addScaledVector(L, -0.045); Q.y -= 0.085; A.lerp(Q, v); P.copy(BAIXO).addScaledVector(L, 0.55).addScaledVector(F, 0.2).lerp(E2.copy(F).multiplyScalar(-0.75).addScaledVector(L, 0.5), v); D.copy(F).addScaledVector(BAIXO, 0.7).addScaledVector(L, 0.4).lerp(E2.copy(CIMA).addScaledVector(L, 0.35).addScaledVector(F, -0.25), v); } mao(b, 'D', segue(S, R, null, 16), w, P, D, 0.85, true);
  // Esquerda: segura o pacote à frente do peito e no fim guarda-o
  const e = smooth(0.5, 0.75, t) * (1 - smooth(guarda + 0.5, guarda + 0.7, t)); if (t < guarda) { poe(A, b, 0.29, 0.03 + (o.w || 0.08) / 2, 1.12); P.copy(L).multiplyScalar(-1); D.copy(F).addScaledVector(CIMA, 0.02); } else { poe(A, b, -0.1, 0.24, 1.0); P.copy(F); D.copy(BAIXO); if (t > guarda + 0.32 && S.item) { tira(S.item); S.item = null; S.acabou = true; } } if (e > 0.01) mao(b, 'E', segue2(S, R, 12), w * e, P, D, 0.7, true);
}

// ---------- De prato e garfo ----------
// O garfo na mão: sai por entre o polegar e o indicador, como quem pega num lápis. T: para onde aponta no osso da mão; o resto são as contas de o pôr a apontar para onde se quer
let GF = null; const garfo = () => { if (GF) return GF; const b = new GB(), c = [0.66, 0.68, 0.71]; b.tube([[0, 0, -0.075], [0, 0.005, 0.03], [0, 0.001, 0.085]], [0.0055, 0.004, 0.0034], 6, c); b.cbox(0, 0.0015, 0.099, 0.025, 0.0034, 0.032, c); for (const x of [-0.0096, -0.0032, 0.0032, 0.0096]) b.cbox(x, 0.003, 0.128, 0.0034, 0.003, 0.036, c); return GF = b.build(); };
const T = V(0.42, -0.72, 0.55).normalize(), PEGA = V(0.036, -0.078, 0.028), PALMA = V(0.02, -0.082, 0), N1 = V(1, 0, 0).addScaledVector(T, -T.x).normalize(), N2 = V().crossVectors(T, N1), PONTA = V().copy(PEGA).addScaledVector(T, 0.143), conta = o => [o.dot(T), o.dot(N1), o.dot(N2)];
const CD = conta(V(0, -1, 0)), CP = conta(V(1, 0, 0)), CQ = conta(V().copy(PONTA).sub(PALMA)), M1 = V(), M2 = V(), monta = (o, c) => o.copy(EIXO).multiplyScalar(c[0]).addScaledVector(M1, c[1]).addScaledVector(M2, c[2]), QG = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(N1.clone().negate(), T), N1.clone().negate(), T));
// centro: () => onde está a comida no mundo; disco: a comida desenhada, que vai minguando; n: garfadas; cor: a do bocado que vai no garfo; provou: chama-se a cada uma
export class Garfo {
  constructor(g, { centro, disco, n = 5, cada = 1.35, ini = 0.7, cor = [0.6, 0.4, 0.2], cabeca = 0.2, provou }) {
    this.g = g; this.centro = centro; this.disco = disco; this.n = n; this.cada = cada; this.cabeca = cabeca; this.t = -ini; this.i = 0; this.provou = provou; this.m = new THREE.Mesh(garfo(), g.M.prop); this.m.position.copy(PEGA); this.m.quaternion.copy(QG); this.w = 0; this.C = V(); this.X = V(); this.Y = V();
    const b = new GB(); b.sphere(0, 0.008, 0.132, 0.014, 0.009, 0.017, cor, null, 8, 6); this.bocado = new THREE.Mesh(b.build(), g.M.prop); this.bocado.visible = false; this.m.add(this.bocado);
  }
  get fim() { return this.i >= this.n && this.t > this.n * this.cada + 0.2; }
  get dura() { return this.n * this.cada + 1.1; }
  // Chama-se depois da pose, a cada fotograma
  faz(b, dt) {
    this.t += dt; const t = this.t, n = this.n, M = b.bones[10]; this.w = damp(this.w, t > n * this.cada ? 0 : 1, 7, dt); if (this.m.parent !== M) M.add(this.m); eixos(b); const k = clamp(floor(t / this.cada), 0, n - 1), u = clamp(t / this.cada - k, 0, 1), v = t < 0 ? 0 : smooth(0.36, 0.62, u) * (1 - smooth(0.74, 0.97, u)), pica = t < 0 ? 0 : smooth(0.08, 0.24, u) * (1 - smooth(0.32, 0.44, u)), m = t < 0 ? 0 : max(smooth(0.74, 0.86, u), this.i > 0 ? 1 - smooth(0.25, 0.5, u) : 0) * this.w;
    b.bones[4].rotateX((this.cabeca - 0.14 * v) * this.w); if (m > 0.01) b.bones[4].rotateX(sin(t * 13.5) * 0.024 * m); naBoca(b); this.bocado.visible = t > 0 && this.i <= k && u > 0.24 && this.i < n;
    if (u > 0.68 && t > 0 && this.i <= k) { this.i = k + 1; this.g.audio.ruido?.('o_come', 0.3); if (this.disco) { const s = Math.sqrt(max(0.02, 1 - this.i / n)); this.disco.scale.set(s, s, 1); if (this.i >= n) this.disco.visible = false; } this.provou?.(this.i, n); }
    const C = this.C.copy(this.centro()), a = k * 2.3, r = this.disco ? this.disco.scale.x : 1; C.addScaledVector(L, sin(a) * 0.045 * r).addScaledVector(F, cos(a) * 0.04 * r); C.y += 0.06 - 0.05 * pica; const alto = sin(v * Math.PI) * 0.03;
    EIXO.copy(F).multiplyScalar(0.42).addScaledVector(BAIXO, 0.78).addScaledVector(L, 0.4).normalize(); E2.copy(F).multiplyScalar(-0.66).addScaledVector(L, 0.52).addScaledVector(CIMA, 0.5).normalize(); EIXO.lerp(E2, v).normalize(); A.copy(C).lerp(BOCA, v); A.y += alto; A.addScaledVector(F, 0.05 * sin(v * Math.PI)); (this.p ||= A.clone()).lerp(A, 1 - exp(-22 * dt)); A.copy(this.p);
    P.copy(BAIXO).multiplyScalar(0.55).addScaledVector(L, 0.7).addScaledVector(F, -0.5); M1.copy(P).addScaledVector(EIXO, -P.dot(EIXO)).normalize(); M2.crossVectors(EIXO, M1); const X = this.X.copy(A), Y = this.Y; monta(D, CD); monta(P, CP); monta(Q, CQ); X.sub(Q);
    for (let i = 0; i < 3; i++) { mao(b, 'D', X, i ? 1 : this.w, P, D, 0.3, true); if (i > 1 || this.w < 0.97) break; M.updateWorldMatrix(true, false); X.add(A).sub(Y.copy(PONTA).applyMatrix4(M.matrixWorld)); } b.fecha?.((b.fechada || 0) | 2);
  }
  larga() { this.m.removeFromParent(); this.bocado.geometry.dispose(); }
}
