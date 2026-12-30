// A cidade parada são centenas de pedaços do mesmo material (paredes, chão, relevo, letreiros…). Cada pedaço visível era uma
// ordem à placa gráfica, e cada ordem custa tempo ao processador, sobretudo nos telemóveis. Aqui juntam-se numa só malha por
// zona: antes de cada desenho escolhem-se as fatias que a câmara (ou o sol, para as sombras) apanha. O three.js desenha a
// primeira e deixa tudo posto (programa, memórias, estado); as outras seguem logo atrás numa ordem só.
import * as THREE from 'three';
import { fatia, larga } from './geo.js';

const M4 = new THREE.Matrix4(), F = new THREE.Frustum(); let GL = null, MD = null;
const dentro = (P, E, j) => { const x = E[j], y = E[j + 1], z = E[j + 2], r = -E[j + 3]; for (let k = 0; k < 6; k++) { const p = P[k], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < r) return false; } return true; };

export class Pedacos extends THREE.Mesh {
  // L = fatias { x, y, z, r (esfera), a, n (primeiro índice e quantos), a1, n1 (o mesmo, versão de longe), s (sombra: 0 não, 1 só perto, 2 sempre) }
  constructor(geo, mat, L, { far = Infinity, relevo = Infinity } = {}) {
    super(geo, mat); const N = this.N = L.length, i32 = () => new Int32Array(N); this.far = far; this.relevo = relevo; this.E = new Float32Array(N * 4); this.A = [i32(), i32()]; this.Q = [i32(), i32()]; this.lod = new Uint8Array(N); this.S = new Uint8Array(N); this.so = new Uint8Array(N); this.D = new Float32Array(N);
    /* V = as que estão ao alcance, da mais perto para a mais longe; I e C = o que vai na ordem (bytes e índices) */ this.V = i32(); this.nv = 0; this.I = i32(); this.C = i32(); this.nd = 0; const X = geo.index.array; this.b = X.BYTES_PER_ELEMENT; this.tipo = this.b === 4 ? 5125 : 5123;
    L.forEach((p, i) => { this.E.set([p.x, p.y, p.z, p.r], i * 4); this.A[0][i] = p.a; this.Q[0][i] = p.n; this.A[1][i] = p.a1 ?? p.a; this.Q[1][i] = p.n1 ?? p.n; this.S[i] = p.s || 0; });
    let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const p of L) [p.x, p.y, p.z].forEach((v, k) => { a[k] = Math.min(a[k], v - p.r); b[k] = Math.max(b[k], v + p.r); }); const c = a.map((v, k) => (v + b[k]) / 2); let R = 0; for (const p of L) R = Math.max(R, Math.hypot(p.x - c[0], p.y - c[1], p.z - c[2]) + p.r); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(...c), R);
    this.receiveShadow = true; this.matrixAutoUpdate = false; this.visible = false;
  }
  // Três vezes por segundo: que fatias estão ao alcance, com que pormenor, e quais fazem sombra (R = até onde)
  perto(c, R) {
    const { E, D, V, S, so, lod, far, relevo, N } = this; let n = 0, s = 0;
    for (let i = 0, j = 0; i < N; i++, j += 4) { const d = Math.max(0, Math.hypot(E[j] - c.x, E[j + 1] - c.y, E[j + 2] - c.z) - E[j + 3]); if (d >= far) continue; D[i] = d + E[j + 3] * 0.5; V[n++] = i; lod[i] = d > relevo ? 1 : 0; s |= so[i] = S[i] === 2 || S[i] && d < R ? 1 : 0; }
    V.subarray(0, n).sort((a, b) => D[a] - D[b]); this.nv = n; this.visible = n > 0; this.castShadow = !!s;
  }
  intersectsFrustum(f) { for (let k = 0; k < this.nv; k++) if (dentro(f.planes, this.E, this.V[k] * 4)) return true; return false; }
  escolhe(cam, sombra) {
    M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); F.setFromProjectionMatrix(M4, cam.coordinateSystem, cam.reversedDepth); const { E, V, I, C, A, Q, lod, so, b, nv } = this, P = F.planes; let n = 0;
    for (let k = 0; k < nv; k++) { const i = V[k]; if (sombra && !so[i] || !dentro(P, E, i * 4)) continue; const l = lod[i]; I[n] = A[l][i] * b; C[n++] = Q[l][i]; }
    const g = this.geometry.drawRange; g.start = n ? I[0] / b : 0; g.count = n ? C[0] : 0; this.nd = n;
  }
  resto(r) {
    const n = this.nd - 1; if (n < 1 || r.saltou === this) return; const gl = r.getContext(), { I, C, tipo } = this; if (gl !== GL) { GL = gl; MD = gl.getExtension('WEBGL_multi_draw'); }
    if (MD) MD.multiDrawElementsWEBGL(gl.TRIANGLES, C, 1, tipo, I, 1, n); else for (let k = 1; k <= n; k++) gl.drawElements(gl.TRIANGLES, C[k], tipo, I[k]); let t = 0; for (let k = 1; k <= n; k++) t += C[k]; r.info.update(t, gl.TRIANGLES, 1);
  }
  onBeforeRender(r, cena, cam) { this.escolhe(cam, false); }
  onAfterRender(r) { this.resto(r); }
  onBeforeShadow(r, o, cam, sol) { this.escolhe(sol, true); }
  onAfterShadow(r) { this.resto(r); }
}

// O relevo: blocos com os mesmos vértices e duas listas de triângulos (perto e longe). T = [{ pos, nor, perto, longe, s }]
export function relevo(T, mat, o) {
  let nv = 0, ni = 0; for (const t of T) { nv += t.pos.length / 3; ni += t.perto.length + (t.longe?.length || 0); } const P = new Float32Array(nv * 3), O = new Int8Array(nv * 4), X = new Uint32Array(ni), L = []; let v = 0, i = 0;
  for (const t of T) { const n = t.pos.length / 3, bota = K => { const a = i; for (let q = 0; q < K.length; q++) X[i++] = K[q] + v; return a; }; P.set(t.pos, v * 3); O.set(t.nor, v * 4); const f = fatia(P, v, n, bota(t.perto), t.perto.length); if (t.longe) { f.a1 = bota(t.longe); f.n1 = t.longe.length; } f.s = t.s; L.push(f); v += n; }
  const g = new THREE.BufferGeometry(), I = larga(new THREE.InterleavedBuffer(O, 4)); g.setAttribute('position', larga(new THREE.BufferAttribute(P, 3))); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(I, 3, 0, true)); g.setAttribute('aSand', new THREE.InterleavedBufferAttribute(I, 1, 3, true)); g.setIndex(larga(new THREE.BufferAttribute(X, 1))); return new Pedacos(g, mat, L, o);
}
