// Construtor de geometria com atributos extra por vértice (as contas estão em tijolos.js; aqui ganham corpo).
import * as THREE from 'three';
import { Tijolos, col, shade, nivel, tintas } from './tijolos.js';
const _c = new THREE.Color(); tintas.outra = h => { _c.set(h); return [_c.r, _c.g, _c.b]; };
export { col, shade, nivel };

export class GB extends Tijolos {
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.name) g.setAttribute(this.name, new THREE.Float32BufferAttribute(this.e, this.size)); g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

// O mesmo construtor para a cidade: escreve logo em memória compacta (36 bytes por vértice em vez de 60)
// e larga-a depois de a placa gráfica ter a sua cópia. Só serve para malhas paradas.
const VAZIO = new Uint8Array(0), half = THREE.DataUtils.toHalfFloat; export const larga = a => a.onUpload(function () { this.array = VAZIO; });
const cresce = (A, T, n) => { const B = new T(n); B.set(A); return B; }, tom = v => v >= 1 ? 255 : v * 255 + 0.5;
export class GC extends GB {
  constructor(name = null, size = 4) { super(name, size); this.k = 0; this.cap = 0; this.P = new Float32Array(0); this.V = new Float32Array(0); this.O = new Int8Array(0); this.C = new Uint8Array(0); this.E = new Uint16Array(0); this._e = null; this._h = [0, 0, 0, 0]; }
  get count() { return this.k; }
  vert(x, y, z, nx, ny, nz, u, v, c, e) {
    const M = this.m; if (M) { const m = M.elements, X = x, Y = y, Z = z, p = nx, q = ny, r = nz; x = m[0] * X + m[4] * Y + m[8] * Z + m[12]; y = m[1] * X + m[5] * Y + m[9] * Z + m[13]; z = m[2] * X + m[6] * Y + m[10] * Z + m[14]; nx = m[0] * p + m[4] * q + m[8] * r; ny = m[1] * p + m[5] * q + m[9] * r; nz = m[2] * p + m[6] * q + m[10] * r; }
    const k = this.k++; if (k >= this.cap) this.abre(k + 1);
    const a = k * 3, b = k * 4, l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1), P = this.P, O = this.O, C = this.C; P[a] = x; P[a + 1] = y + nivel.y; P[a + 2] = z; this.V[k * 2] = u; this.V[k * 2 + 1] = v; O[b] = Math.round(nx * l); O[b + 1] = Math.round(ny * l); O[b + 2] = Math.round(nz * l);
    C[b] = tom(c[0]); C[b + 1] = tom(c[1]); C[b + 2] = tom(c[2]); C[b + 3] = 255;
    if (this.name) { const h = this.meios(e), E = this.E; E[b] = h[0]; E[b + 1] = h[1]; E[b + 2] = h[2]; E[b + 3] = h[3]; }
    return k;
  }
  abre(q) { let n = Math.max(256, this.cap * 2); while (n < q) n *= 2; this.cap = n; this.P = cresce(this.P, Float32Array, n * 3); this.V = cresce(this.V, Float32Array, n * 2); this.O = cresce(this.O, Int8Array, n * 4); this.C = cresce(this.C, Uint8Array, n * 4); if (this.name) this.E = cresce(this.E, Uint16Array, n * 4); }
  meios(e) { const h = this._h; if (e !== this._e || !e) { this._e = e; for (let q = 0; q < 4; q++) h[q] = e ? half(e[q] || 0) : 0; } return h; }
  // Quatro vértices de uma vez (é quase tudo o que a cidade tem): normal, cor e estilo calculados uma só vez
  quad(a, b, c, d, n, uv, cl, e) {
    const k = this.k; if (k + 4 > this.cap) this.abre(k + 4); this.k = k + 4; const M = this.m, m = M && M.elements, P = this.P, V = this.V, O = this.O, C = this.C, E = this.name && this.E, h = E && this.meios(e), Y0 = nivel.y; let nx = n[0], ny = n[1], nz = n[2];
    if (m) { const p = nx, q = ny, r = nz; nx = m[0] * p + m[4] * q + m[8] * r; ny = m[1] * p + m[5] * q + m[9] * r; nz = m[2] * p + m[6] * q + m[10] * r; }
    const l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1), ox = Math.round(nx * l), oy = Math.round(ny * l), oz = Math.round(nz * l), r0 = tom(cl[0]), g0 = tom(cl[1]), b0 = tom(cl[2]);
    for (let q = 0; q < 4; q++) {
      const p = q === 0 ? a : q === 1 ? b : q === 2 ? c : d, x = p[0], y = p[1], z = p[2], j = k + q, i = j * 3, o = j * 4, w = uv[q];
      if (m) { P[i] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13] + Y0; P[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; } else { P[i] = x; P[i + 1] = y + Y0; P[i + 2] = z; }
      V[j * 2] = w[0]; V[j * 2 + 1] = w[1]; O[o] = ox; O[o + 1] = oy; O[o + 2] = oz; C[o] = r0; C[o + 1] = g0; C[o + 2] = b0; C[o + 3] = 255; if (E) { E[o] = h[0]; E[o + 1] = h[1]; E[o + 2] = h[2]; E[o + 3] = h[3]; }
    } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  build() { const { geo } = reune([this]); return geo; }
}

// Esfera à volta de n vértices a partir do vértice v, com a fatia da lista de triângulos que lhes toca
export function fatia(P, v, n, a, m) {
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const de = v * 3, ate = (v + n) * 3; for (let k = de; k < ate; k += 3) { const x = P[k], y = P[k + 1], z = P[k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2, z = (z0 + z1) / 2; let r = 0; for (let k = de; k < ate; k += 3) { const d = (P[k] - x) ** 2 + (P[k + 1] - y) ** 2 + (P[k + 2] - z) ** 2; if (d > r) r = d; } return { x, y, z, r: Math.sqrt(r), a, n: m, s: 0 };
}
// Junta vários construtores iguais numa só geometria: { geo, L }, com a fatia de cada um (ver pedacos.js)
const COMPACTO = [['P', Float32Array, 3], ['V', Float32Array, 2], ['O', Int8Array, 4], ['C', Uint8Array, 4], ['E', Uint16Array, 4]], SOLTO = [['p', Float32Array, 3], ['u', Float32Array, 2], ['n', Float32Array, 3], ['c', Float32Array, 3], ['e', Float32Array, 0]];
export function reune(G) {
  const cp = G[0] instanceof GC, nome = G[0].name, S = G[0].size, N = G.map(g => g.count), nv = N.reduce((s, n) => s + n, 0), ni = G.reduce((s, g) => s + g.i.length, 0), L = [], X = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni), g = new THREE.BufferGeometry();
  const [P, V, O, C, E] = (cp ? COMPACTO : SOLTO).map(([f, T, q], j) => { if (j === 4 && !nome) return null; const s = q || S, a = new T(nv * s); let v = 0; G.forEach((o, k) => { a.set(cp ? o[f].subarray(0, N[k] * s) : o[f], v * s); v += N[k]; if (cp) o[f] = null; }); return a; }); let v = 0, i = 0;
  G.forEach((o, k) => { const I = o.i, a = i; for (let q = 0; q < I.length; q++) X[i++] = I[q] + v; L.push(fatia(P, v, N[k], a, I.length)); v += N[k]; if (cp) o.i = []; });
  const quatro = a => new THREE.InterleavedBufferAttribute(larga(new THREE.InterleavedBuffer(a, 4)), 3, 0, true), tres = (a, s) => larga(new THREE.BufferAttribute(a, s)); g.setAttribute('position', tres(P, 3)); g.setAttribute('normal', cp ? quatro(O) : tres(O, 3)); g.setAttribute('uv', tres(V, 2)); g.setAttribute('color', cp ? quatro(C) : tres(C, 3)); if (E) g.setAttribute(nome, cp ? larga(new THREE.Float16BufferAttribute(E, 4)) : tres(E, S)); g.setIndex(tres(X, 1));
  if (L.length === 1) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(L[0].x, L[0].y, L[0].z), L[0].r); return { geo: g, L };
}
