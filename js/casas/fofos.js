// Coisas fofas das casas: caixas de arestas redondas (colchões, assentos, encostos, braços de sofá) e almofadas de cantos puxados, com cheio no meio.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { smooth } from '../util.js';
const { sin, cos, PI, min, max, floor, pow } = Math, HP = PI / 2;

// Caixa de arestas redondas com a base em y e o centro em (x, z). r: raio da aresta; bojo: quanto o tampo incha ao meio; m: pedaços em cada canto
export function fofo(g, x, y, z, w, h, d, r, cl, e, bojo = 0, m = r < 0.025 ? 1 : r < 0.045 ? 2 : 3) {
  r = min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3); const a = w / 2 - r, b = h / 2 - r, c = d / 2 - r, yc = y + h / 2, L = 4 * (m + 1), R = 2 * (m + 1), k = g.count;
  for (let j = 0; j < R; j++) { const s = j <= m ? 1 : -1, f = (j <= m ? j : j - 1) / m * HP, ny = cos(f), q = sin(f), E = s > 0 ? cl : cl.map(v => v * (0.62 + 0.3 * q)); /* por baixo é mais escuro: a luz não chega às juntas */ for (let i = 0; i <= L; i++) { const l = i % L, Q = floor(l / (m + 1)), t = (Q + (l % (m + 1)) / m) * HP, nx = cos(t), nz = sin(t); g.vert(x + (Q === 0 || Q === 3 ? a : -a) + nx * q * r, yc + s * b + ny * r, z + (Q < 2 ? c : -c) + nz * q * r, nx * q, ny, nz * q, i / L, y, E, e); } }
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < L; i++) { const A = k + j * (L + 1) + i, C = A + L + 1; g.i.push(A, A + 1, C, A + 1, C + 1, C); }
  // O tampo: plano, ou com o cheio de quem tem espuma lá dentro
  const n = bojo ? 6 : 1, t = g.count; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, v = j / n * 2 - 1, p = 1 - u * u, q = 1 - v * v, B = bojo * p * p * q * q, bu = bojo * -4 * u * p * q * q / max(a, 0.01), bv = bojo * -4 * v * q * p * p / max(c, 0.01), l = Math.hypot(bu, 1, bv); g.vert(x + u * a, y + h + B, z + v * c, -bu / l, 1 / l, -bv / l, u, v, cl, e); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const A = t + j * (n + 1) + i, C = A + n + 1; g.i.push(C, C + 1, A + 1, C, A + 1, A); }
  g.quad([x - a, y, z - c], [x + a, y, z - c], [x + a, y, z + c], [x - a, y, z + c], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], cl, e);
}
// Almofada deitada, com o centro na origem: w ao comprido (x), h de grossura no meio (y), d de fundo (z). Os lados entram um pouco e os cantos ficam puxados
export function almofada(g, w, h, d, cl, e, n = 8) {
  const k = g.count, N = n + 1, P = [], S = [], id = (i, j, f) => (f && i > 0 && j > 0 && i < n && j < n ? N * N : 0) + j * N + i;
  for (const f of [1, -1]) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = sin((i / n * 2 - 1) * HP), v = sin((j / n * 2 - 1) * HP), t = pow(max(0, (1 - u * u * u * u) * (1 - v * v * v * v)), 0.62); P.push([w / 2 * u * (1 - 0.07 * (1 - v * v)), f * h / 2 * t, d / 2 * v * (1 - 0.07 * (1 - u * u))]); S.push([0, 0, 0]); }
  const T = [], face = (a, b, c) => { T.push(a, b, c); const [A, B, C] = [P[a], P[b], P[c]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const s of [a, b, c]) for (let i = 0; i < 3; i++) S[s][i] += q[i]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let [A, B, C, D] = [id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)]; face(C, D, B); face(C, B, A); [A, B, C, D] = [id(i, j, 1), id(i + 1, j, 1), id(i, j + 1, 1), id(i + 1, j + 1, 1)]; face(A, B, D); face(A, D, C); }
  for (let i = 0; i < P.length; i++) { const q = S[i], l = Math.hypot(...q) || 1; g.vert(...P[i], q[0] / l, q[1] / l, q[2] / l, 0, 0, cl, e); } for (const t of T) g.i.push(k + t);
}
// Uma almofada que se pode mudar de sítio: em pé no canto do sofá, encostada para trás; ou deitada debaixo de uma cabeça
const EU = new THREE.Euler(), Q0 = new THREE.Quaternion(), P0 = new THREE.Vector3();
export function solta(k, [x, y, z], yaw, w, h, d, cor, inclina = 0.3) {
  const g = new GB('aS', 4); almofada(g, w, d, h, col(cor), [0, 0, 0, 0]); const m = k.malha(g.build(), k.g.M.sala, x, y, z); m.quaternion.setFromEuler(EU.set(HP - inclina, yaw, 0, 'YXZ')); m.casa = { p: m.position.clone(), q: m.quaternion.clone(), h: d }; return m;
}
// w: 0 no seu canto, 1 debaixo da cabeça de quem está deitado com a anca em (x, z) da sala, os pés para yaw e a pele do assento à altura y
export function paraCabeca(m, x, y, z, yaw, w) {
  const c = m.casa, k = smooth(0.1, 0.95, w); if (!k) { m.position.copy(c.p); m.quaternion.copy(c.q); m.scale.y = 1; return; }
  m.position.lerpVectors(c.p, P0.set(x - sin(yaw) * 0.74, y + c.h * 0.27, z - cos(yaw) * 0.74), k); m.position.y += sin(k * PI) * 0.14; m.quaternion.slerpQuaternions(c.q, Q0.setFromEuler(EU.set(0, yaw, 0, 'YXZ')), k); m.scale.y = 1 - 0.42 * smooth(0.8, 1, k); // com a cabeça em cima, amachuca
}
