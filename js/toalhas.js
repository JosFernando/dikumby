// Toalhas de praia estendidas na areia, ao pé das sombrinhas: na Ilha, no bar da praia e do lado do mar do Mussulo. Quem lá chega deita-se (js/mod/sentar.js).
// c.toalhas: [x, y, z, yaw]; os pés ficam para onde aponta o yaw, virados para a água
import { col, shade } from './geo.js';
import { LISO } from './pecas.js';
const { sin, cos, hypot, abs, floor } = Math, L = 1.86, W = 0.84;
// Riscas ao comprido, riscas atravessadas, barras nas pontas e quadrados: [desenho, cores]
const PANOS = [[0, '#c8391f', '#f1e9d6', '#1f6f86'], [1, '#e0a530', '#f3ecdc', '#c8391f'], [2, '#1f7f86', '#f1e9d6', '#e0a530'], [1, '#2f5a8f', '#f3efe4', '#2f5a8f'], [3, '#b8452c', '#1d1a18', '#e6b33c'], [0, '#3d7a4b', '#f1e9d6', '#e0a530'], [2, '#d8632f', '#f6efe0', '#7a2f4a']];
const cor = ([d, a, b, e], i, j, N, M) => (d === 0 ? (i === 0 || i === N - 1 ? e : i % 2 ? a : b) : d === 1 ? (j % 4 === 0 ? e : j % 2 ? a : b) : d === 2 ? (j < 2 || j >= M - 2 ? e : j === 2 || j === M - 3 ? b : a) : (i + j) % 2 ? a : (i + 2 * j) % 5 === 0 ? e : b);

export function toalha(c, x, z, yaw, n) {
  const P = PANOS[n % PANOS.length], N = 7, M = 16, g = c.dgb(x, z), s = sin(yaw), k = cos(yaw), Y = (a, b) => { const X = x + a * k + b * s, Z = z - a * s + b * k; return [X, c.height(X, Z) + 0.016 + 0.007 * sin(a * 9 + n) * sin(b * 5 + n * 2) + (abs(b) > L / 2 - 0.03 ? -0.008 : 0), Z]; };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a0 = (i / N - 0.5) * W, a1 = ((i + 1) / N - 0.5) * W, b0 = (j / M - 0.5) * L, b1 = ((j + 1) / M - 0.5) * L, A = Y(a0, b0), B = Y(a0, b1), C = Y(a1, b1), D = Y(a1, b0), ux = C[0] - A[0], uy = C[1] - A[1], uz = C[2] - A[2], vx = D[0] - B[0], vy = D[1] - B[1], vz = D[2] - B[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = hypot(nx, ny, nz) * (ny < 0 ? -1 : 1); nx /= l; ny /= l; nz /= l; g.quad(A, B, C, D, [nx, ny, nz], [[0, 0], [0, 1], [1, 1], [1, 0]], shade(cor(P, i, j, N, M), 0.92), LISO); }
  (c.toalhas ||= []).push([x, c.height(x, z), z, yaw]);
}
// Ao pé de cada sombrinha da praia que tenha cadeiras: à frente delas, com a cabeça à sombra e os pés para o mar
export function toalhas(c) {
  const r = c.r, T = c.props, muito = (x, z) => T.some(p => p[0] !== 'parasol' && hypot(p[1] - x, p[3] - z) < 1.25) || c.palms.some(p => hypot(p[0] - x, p[2] - z) < 1.3) || (c.toalhas || []).some(t => hypot(t[0] - x, t[2] - z) < 1.7); let n = floor(r() * 7);
  for (let i = 0; i < T.length - 1; i++) {
    const p = T[i], q = T[i + 1]; if (p[0] !== 'parasol' || q[0] !== 'chair' || hypot(p[1] - q[1], p[3] - q[3]) > 2 || c.surface(p[1], p[3], 'terrain') !== 'sand') continue; const ilha = p[1] < -600, yaw = q[4] + r.range(-0.12, 0.12), s = sin(yaw), k = cos(yaw); if (!r.chance(ilha ? 0.5 : 0.8)) continue;
    // Uma ou duas, lado a lado
    const duas = r.chance(0.4); for (const a of duas ? [-0.62, 0.62] : [r.range(-0.3, 0.3)]) { const x = p[1] + s * 1.75 + k * a, z = p[3] + k * 1.75 - s * a, h = c.height(x, z), d = c.height(x + s * 0.9, z + k * 0.9), e = c.height(x - s * 0.9, z - k * 0.9); if (muito(x, z) || d < -0.9 || abs(d - e) > 0.42 || abs(d + e - 2 * h) > 0.16) continue; toalha(c, x, z, yaw + (duas ? r.range(-0.06, 0.06) : 0), n++); }
  }
}
