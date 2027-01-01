// Trabalho de obra com a ferramenta mesmo nas mãos: pá, martelo, talocha e rolo de pintar. Serve a quem joga (gesto(g, 'cava', { seg, alvo }))
// e a quem trabalha na obra (trabalha(g, e, 'cava', alvo)). A ferramenta vai da mão que a guia até ao sítio onde toca.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { aoAlcance, mao, maoLivre } from './maos.js';
import { damp, smooth } from '../util.js';
const { sin, cos, PI, hypot, floor } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), F = V(), L = V(), A = V(), B = V(), P = V(), D = V(), T = V(), X = V(), Y = V(), Z = V(), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), M = new THREE.Matrix4(), QI = new THREE.Quaternion(), EX = V(1, 0, 0);
const PAU = col('#8a6238'), ACO = [0.42, 0.44, 0.46], geos = {};
// Todas as ferramentas têm o punho em y = 0 e apontam para baixo; +Z é a face que trabalha
const DESENHO = {
  pa: g => { g.tube([[0, 0, 0], [0, -1.02, 0]], 0.017, 7, PAU); g.tube([[-0.06, 0.02, 0], [0.06, 0.02, 0]], 0.016, 6, PAU); g.box(-0.018, -1.12, -0.012, 0.018, -0.98, 0.012, ACO, null, true); g.box(-0.11, -1.36, -0.007, 0.11, -1.1, 0.007, ACO, null, true); for (const s of [-1, 1]) g.box(s * 0.11 - 0.006, -1.34, -0.006, s * 0.11 + 0.006, -1.1, 0.024, ACO, null, true); },
  martelo: g => { g.tube([[0, 0.07, 0], [0, -0.26, 0]], 0.014, 7, PAU); g.box(-0.018, -0.3, -0.05, 0.018, -0.25, 0.062, ACO, null, true); g.box(-0.024, -0.305, 0.05, 0.024, -0.245, 0.075, [0.3, 0.31, 0.33], null, true); },
  colher: g => { g.tube([[0, 0.05, 0.035], [0, -0.06, 0.035], [0, -0.09, 0]], 0.013, 6, PAU); g.box(-0.055, -0.33, -0.004, 0.055, -0.08, 0.004, ACO, null, true); g.box(-0.042, -0.31, 0.004, 0.042, -0.12, 0.016, col('#a7a39a'), null, true); },
  talocha: g => { g.tube([[0, 0.06, 0], [0, -0.05, 0]], 0.015, 6, PAU); g.box(-0.14, 0.05, -0.14, 0.14, 0.062, 0.14, col('#c9a56a'), null, true); g.sphere(0, 0.07, 0, 0.11, 0.05, 0.1, col('#a7a39a'), null, 9, 5); },
  rolo: g => { g.tube([[0, 0.12, 0], [0, -1.05, 0]], 0.013, 6, PAU); g.tube([[0, -1.05, 0], [0.1, -1.1, 0], [0.1, -1.17, 0], [0.085, -1.17, 0]], 0.006, 5, ACO); g.tube([[-0.095, -1.17, 0], [0.085, -1.17, 0]], 0.036, 10, col('#efe9dc')); },
};
export function ferramenta(g, nome) { const G = geos[nome] ||= (() => { const b = new GB(); DESENHO[nome](b); return b.build(); })(), m = new THREE.Mesh(G, g.M.prop); m.castShadow = true; g.scene.add(m); return m; }
// Punho em a, ponta para o lado de d, face virada para n
function aponta(m, a, d, n) { Y.copy(d).negate().normalize(); Z.copy(n).addScaledVector(Y, -n.dot(Y)).normalize(); X.crossVectors(Y, Z); m.position.copy(a); m.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };
const poe = (o, b, f, e, y) => { const r = b.root.position, k = b.root.scale.x; return o.set(r.x + (F.x * f + L.x * e) * k, r.y + y * k, r.z + (F.z * f + L.z * e) * k); };
const inclina = (b, a) => { b.bones[1].quaternion.multiply(QI.setFromAxisAngle(EX, a)); b.bones[3]?.quaternion.multiply(QI.setFromAxisAngle(EX, -a * 0.3)); };
const fecha = b => b.fecha?.(3);
// Entre dois momentos de um movimento que se repete: K = [[quando 0–1, …valores]]
const R = []; function entre(K, u) { let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; const a = K[i], c = K[i + 1], k = smooth(a[0], c[0], u); for (let j = 1; j < a.length; j++) R[j - 1] = a[j] + (c[j] - a[j]) * k; return R; }
const pega = (S, nome, id = 'item') => S[id] ||= ferramenta(S.g, nome), som = (S, k, f) => { if (S.n !== k) { S.n = k; f(S.g.audio); } };
// punho (frente, esquerda, altura), ponta (idem), quanto se dobra
const CAVA = [[0, 0.12, -0.2, 1.08, 0.78, 0.02, 0.34, 0.26], [0.2, 0.3, -0.12, 0.9, 0.8, 0, -0.1, 0.5], [0.42, 0.16, -0.16, 0.7, 0.88, 0.02, 0.08, 0.56], [0.68, 0.12, -0.24, 1.06, 0.52, 0.92, 0.7, 0.16], [0.8, 0.12, -0.24, 1.06, 0.52, 0.92, 0.72, 0.14], [1, 0.12, -0.2, 1.08, 0.78, 0.02, 0.34, 0.26]];
const ALTO_PAREDE = [0.85, 1.75], de = b => b.root.position;

// Cada um: (corpo, peso 0–1, { g, t, o: { alvo } }). S.item, S.item2: as ferramentas, que quem chama tira no fim
export const OBRA = {
  // Pá: espeta, faz alavanca e atira a terra para o lado
  cava(b, w, S) { const u = S.t % 1.7 / 1.7, k = entre(CAVA, u), m = pega(S, 'pa'); eixos(b); inclina(b, k[6] * w); poe(A, b, k[0], k[1], k[2]); poe(B, b, k[3], k[4], k[5]); D.copy(B).sub(A).normalize(); aponta(m, A, D, P.copy(CIMA).addScaledVector(F, -0.3)); fecha(b); T.copy(D); mao(b, 'D', A, w, P.copy(BAIXO).addScaledVector(F, 0.4), D.copy(L).addScaledVector(T, 0.3), 0.8); A.addScaledVector(T, 0.5); mao(b, 'E', A, w, P.copy(CIMA).addScaledVector(L, -0.4), D.copy(L).negate().addScaledVector(F, 0.3), 0.6);
    const n = floor(S.t / 1.7) * 2 + (u > 0.64 ? 2 : u > 0.18 ? 1 : 0); som(S, n, a => { if (n % 2) a.burst?.(0.16, 1500, 420, 0.09, 'bandpass', 0.8); else if (n) { a.burst?.(0.22, 700, 260, 0.05, 'bandpass', 0.7); S.g.fx?.poeira?.(B, 3, 0.5, S.o.po || [0.5, 0.38, 0.26]); } }); },
  // Martelo: a esquerda segura o prego, a direita dá três pancadas e pára para olhar
  martela(b, w, S) { const c = S.t % 2.5, u = c < 1.8 ? c % 0.6 / 0.6 : 1, h = u < 0.55 ? 1 - smooth(0.32, 0.55, u) : smooth(0.6, 1, u), m = pega(S, 'martelo'); eixos(b); inclina(b, 0.12 * w); const q = S.o.alvo, y = q?.y !== undefined ? Math.min(1.75, Math.max(0.7, q.y - de(b).y)) : 1.3; poe(B, b, 0.52, 0.02, y); poe(A, b, 0.36 - 0.06 * h, -0.16 - 0.06 * h, y - 0.02 + 0.2 * h); aoAlcance(b, 'D', A); D.copy(F).multiplyScalar(1 - h * 0.75).addScaledVector(CIMA, 0.12 + h).addScaledVector(L, 0.35 * (1 - h)).normalize(); T.copy(D); aponta(m, A, D, P.copy(F).addScaledVector(CIMA, -0.6 * h)); fecha(b); mao(b, 'D', A, w, P.copy(L).addScaledVector(F, 0.2), D.copy(F).addScaledVector(CIMA, 0.1), 0.7); poe(A, b, 0.46, 0.13, y - 0.02); mao(b, 'E', A, w, P.copy(F).addScaledVector(L, -0.5), D.copy(CIMA).addScaledVector(L, -0.6), 0.7);
    const n = floor(S.t / 2.5) * 3 + Math.min(3, floor((c + 0.27) / 0.6)); som(S, n, a => { if (n) a.golpe?.('chave', 0.32, B.x, B.y, B.z); }); },
  // Talocha e colher: a massa sai da tábua e alisa-se em arcos na parede
  reboca(b, w, S) { const u = S.t * 2.1, h = 0.5 - 0.5 * cos(S.t * 0.62), fi = S.o.alvo?.fiada /* a assentar blocos: a colher anda por cima da última fiada */, y = fi ? Math.min(1.7, Math.max(0.45, S.o.alvo.y - de(b).y)) + 0.05 * h : ALTO_PAREDE[0] + (ALTO_PAREDE[1] - ALTO_PAREDE[0]) * h, m = pega(S, 'colher'), n2 = pega(S, 'talocha', 'item2'), c = pas(S, b); eixos(b); inclina(b, (0.16 - 0.14 * h + Math.max(0, 1.15 - y) * 0.6) * w); poe(A, b, c, 0.02 + sin(u) * 0.24, y + cos(u * 2) * 0.08); aoAlcance(b, 'D', A); D.copy(L).multiplyScalar(-sin(u + 1.2) * 0.8).addScaledVector(CIMA, 0.8).normalize(); aponta(m, A, D, F); fecha(b); T.copy(A).addScaledVector(F, -0.05); mao(b, 'D', T, w, P.copy(F), D, 0.7); poe(A, b, 0.32, 0.3, 1.06); aponta(n2, A, BAIXO, F); A.y -= 0.03; mao(b, 'E', A, w, P.copy(CIMA).addScaledVector(L, -0.3), D.copy(F).addScaledVector(L, -0.3), 0.5); som(S, floor(u / PI), a => a.burst?.(0.3, 2400, 1300, 0.035, 'bandpass', 1.1)); },
  // Rolo de cabo comprido: para cima e para baixo, um passo para o lado em cada volta
  pinta(b, w, S) { const u = 0.5 - 0.5 * cos(S.t * 2.5), y = 0.62 + 1.75 * u, e = 0.12 * sin(S.t * 0.8), m = pega(S, 'rolo'), c = pas(S, b) + 0.02; eixos(b); inclina(b, (0.14 - 0.2 * u) * w); poe(A, b, 0.3, -0.12 + e * 0.5, 0.78 + 0.52 * u); poe(B, b, c, 0.04 + e, y); D.copy(B).sub(A); const l = D.length(); D.divideScalar(l || 1); T.copy(D); A.copy(B).addScaledVector(T, -1.17); aponta(m, A, D, F); fecha(b); const q = Math.max(0.05, 1.17 - l); A.addScaledVector(T, q); mao(b, 'D', A, w, P.copy(L).addScaledVector(F, 0.3), D.copy(T).addScaledVector(F, 0.4), 0.7); A.addScaledVector(T, 0.36); mao(b, 'E', A, w, P.copy(L).negate().addScaledVector(F, 0.3), D.copy(T).addScaledVector(F, 0.4), 0.7); som(S, floor(S.t * 2.5 / PI), a => a.burst?.(0.34, 1500, 900, 0.028, 'bandpass', 0.9)); },
};
// A que distância está a parede: quem chama dá o alvo, senão conta-se com um braço
const pas = (S, b) => { const q = S.o.alvo; if (!q) return 0.56; const d = hypot(q.x - de(b).x, q.z - de(b).z) / b.root.scale.x; return Math.min(0.66, Math.max(0.4, d)); };
export const tiraFerramentas = S => { for (const k of ['item', 'item2']) { S[k]?.removeFromParent(); S[k] = null; } };

// Quem trabalha na obra: fica parado a fazer isto até o largarem (devolve a função que o larga)
export function trabalha(g, e, nome, alvo, o = {}) {
  const S = { g, t: Math.random() * 3, o: { alvo, ...o }, n: -1 }, antes = e.aposPose; let w = 0; const passo = (b, dt = 1 / 30) => { const anda = (e.sp || 0) > 0.25 || e.st !== 'idle' || b.rag; if (b.rag) { tiraFerramentas(S); return; } S.t += dt; w = damp(w, anda || S.para ? 0 : 1, 7, dt); if (w < 0.03) { tiraFerramentas(S); return; } OBRA[nome](b, w, S); };
  e.aposPose = passo; const larga = () => { tiraFerramentas(S); if (e.aposPose === passo) { e.aposPose = antes || null; const b = e._b; if (b && !b.rag) { maoLivre(b, 'E'); maoLivre(b, 'D'); } } }; larga.S = S; return larga;
}
