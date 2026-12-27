// Ir a pé de um ponto a outro à volta das paredes, numa grelha de um metro (Chao, js/acontece/sitio.js). Devolve os pontos onde se vira, com o
// primeiro e o último no sítio pedido, ou null se não houver por onde passar.
const { hypot, abs, min, max, floor, SQRT2 } = Math, PAREDE = 1, CHEIO = 2, RUA = 4;
const VIZ = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, SQRT2], [1, -1, SQRT2], [-1, 1, SQRT2], [-1, -1, SQRT2]];

export function atalho(C, ax, az, bx, bz) {
  const N = C.N, B = C.B, dentro = (i, j) => i >= 0 && j >= 0 && i < N && j < N, passa = (i, j) => dentro(i, j) && !(B[j * N + i] & PAREDE);
  // A célula de um ponto ou, se estiver encostado a uma parede, a livre mais próxima
  const cel = (x, z) => { const i = floor(x - C.X), j = floor(z - C.Z); let m = 1e9, o = -1; for (let r = 0; r <= 3 && o < 0; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (max(abs(a), abs(b)) !== r || !passa(i + a, j + b)) continue; const d = hypot(C.X + i + a + 0.5 - x, C.Z + j + b + 0.5 - z); if (d < m) { m = d; o = (j + b) * N + i + a; } } return o; };
  const s = cel(ax, az), f = cel(bx, bz); if (s < 0 || f < 0) return null; const fi = f % N, fj = (f - fi) / N, h = (i, j) => { const a = abs(i - fi), b = abs(j - fj); return max(a, b) + (SQRT2 - 1) * min(a, b); };
  const custo = new Float32Array(N * N).fill(1e9), de = new Int32Array(N * N).fill(-1), feito = new Uint8Array(N * N), M = [], P = []; let n = 0;
  const mete = (q, p) => { let i = n++; while (i) { const a = (i - 1) >> 1; if (P[a] <= p) break; M[i] = M[a]; P[i] = P[a]; i = a; } M[i] = q; P[i] = p; }, tira = () => { const o = M[0], q = M[--n], p = P[n]; let i = 0; for (;;) { let a = i * 2 + 1; if (a >= n) break; if (a + 1 < n && P[a + 1] < P[a]) a++; if (P[a] >= p) break; M[i] = M[a]; P[i] = P[a]; i = a; } M[i] = q; P[i] = p; return o; };
  custo[s] = 0; mete(s, h(s % N, floor(s / N))); let ok = false; while (n) { const q = tira(); if (q === f) { ok = true; break; } if (feito[q]) continue; feito[q] = 1; const i = q % N, j = (q - i) / N; for (const [a, b, l] of VIZ) { const I = i + a, J = j + b; if (!passa(I, J) || (a && b && (!passa(I, j) || !passa(i, J)))) continue; const w = J * N + I, k = B[w], c = custo[q] + l * (k & RUA ? 1.15 : k & CHEIO ? 1.6 : 1); if (c < custo[w] - 1e-4) { custo[w] = c; de[w] = q; mete(w, c + h(I, J)); } } }
  if (!ok) return null; const L = []; for (let q = f; q >= 0; q = de[q]) L.push(q); L.reverse();
  // Tira os pontos por onde se passa a direito
  const X = q => C.X + (q % N) + 0.5, Z = q => C.Z + floor(q / N) + 0.5, limpo = (p, q) => { const x0 = X(p), z0 = Z(p), dx = X(q) - x0, dz = Z(q) - z0, m = Math.ceil(hypot(dx, dz) / 0.35); for (let i = 1; i < m; i++) { const a = floor(x0 + dx * i / m - C.X), b = floor(z0 + dz * i / m - C.Z); if (!passa(a, b)) return false; } return true; };
  const T = [[ax, az]]; let i = 0; while (i < L.length - 1) { let k = i + 1; for (let j = min(L.length - 1, i + 40); j > i + 1; j -= 1) if (limpo(L[i], L[j])) { k = j; break; } i = k; if (i < L.length - 1) T.push([X(L[i]), Z(L[i])]); } T.push([bx, bz]); return T;
}
