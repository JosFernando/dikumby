// A prancha: dois metros, bico levantado, três quilhas. Uma malha só, com as cores nos vértices.
import * as THREE from 'three';
const { sin, pow, PI, abs } = Math;
export const COMP = 2.05, CONVES = 0.055; // comprimento e altura do convés por cima da linha de água
const larg = u => 0.275 * pow(sin(PI * Math.min(1, 0.09 + u * 0.93)), 0.62), curva = u => 0.17 * pow(Math.max(0, u - 0.55) / 0.45, 2) + 0.05 * pow(Math.max(0, 0.25 - u) / 0.25, 2);
export function prancha(g, cor = '#f4efe2', risca = '#e2563c') {
  const pos = [], col = [], idx = [], A = new THREE.Color(cor), B = new THREE.Color(risca), C = new THREE.Color('#ded8c8'), N = 22, W = [-1, -0.82, -0.3, -0.1, 0.1, 0.3, 0.82, 1]; const v = (x, y, z, c) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  for (let i = 0; i <= N; i++) { const u = i / N, z = (u - 0.5) * COMP, l = i === N ? 0.006 : larg(u), y = curva(u); for (const w of W) v(w * l, y + CONVES * (abs(w) === 1 ? 0.52 : 1 - 0.1 * abs(w)), z, abs(w) < 0.2 || (u > 0.72 && u < 0.79) ? B : A); for (const w of [...W].reverse()) v(w * l, y + (abs(w) === 1 ? 0.028 : 0), z, C); }
  const M = W.length * 2; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, c, b, b, c, d); }
  const k0 = v(0, 0.03, -COMP / 2, A); for (let j = 0; j < M; j++) idx.push(k0, j, (j + 1) % M);
  for (const [x, z] of [[0, -0.86], [-0.14, -0.72], [0.14, -0.72]]) { const a = v(x, 0.01, z + 0.07, B), b = v(x, 0.01, z - 0.06, B), c = v(x * 1.15, -0.12, z - 0.09, B); idx.push(a, b, c, c, b, a); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx); G.computeVertexNormals(); const m = new THREE.Mesh(G, g.M.prop); m.castShadow = true; return m;
}
