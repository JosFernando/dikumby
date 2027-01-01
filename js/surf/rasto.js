// O risco branco que a prancha deixa na parede: fica na água onde ela passou, sobe com a onda e desfaz-se em dois segundos.
import * as THREE from 'three';
const { hypot, max, min, pow, random, sin, cos } = Math, VIVE = 2.3, PASSO = 0.3;
export class Rasto {
  constructor(g, n = 54) {
    this.g = g; this.n = n; this.L = []; const G = this.G = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    G.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 9), 3).setUsage(THREE.DynamicDrawUsage)); G.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 12), 4).setUsage(THREE.DynamicDrawUsage)); G.setIndex(idx); G.setDrawRange(0, 0);
    const m = this.m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; g.scene.add(m);
  }
  // k: força do risco (a velocidade e a curva); só se guarda um ponto novo a cada palmo
  poe(x, z, k) { const a = this.L[0]; if (a && hypot(x - a.x, z - a.z) < PASSO) return; if (a && hypot(x - a.x, z - a.z) > 3) this.L.length = 0; this.L.unshift({ x, z, t: 0, k: min(1, k), r: 0.65 + random() * 0.35 }); if (this.L.length > this.n - 1) this.L.pop(); }
  // ponta: onde a prancha vai agora (ou nada, se já não risca). alt(x, z): a altura da água ali
  passa(dt, alt, ponta) {
    const L = this.L; for (const q of L) q.t += dt; while (L.length && L[L.length - 1].t > VIVE) L.pop(); const Q = ponta && L.length ? [{ ...ponta, t: 0, k: L[0].k, r: 1 }, ...L] : L, N = min(Q.length, this.n), m = this.m; m.visible = N > 2; if (!m.visible) return; const P = this.G.attributes.position.array, C = this.G.attributes.color.array;
    for (let i = 0; i < N; i++) { const q = Q[i], a = Q[max(0, i - 1)], b = Q[min(N - 1, i + 1)], dx = a.x - b.x, dz = a.z - b.z, l = hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, u = q.t / VIVE, w = (0.09 + 0.5 * pow(u, 0.55)) * (0.6 + 0.4 * q.k), al = q.k * q.r * pow(1 - u, 1.4) * 0.85 * min(1, (N - 1 - i) / 4); for (let j = -1; j < 2; j++) { const o = (i * 3 + j + 1), x = q.x + nx * w * j, z = q.z + nz * w * j; P[o * 3] = x; P[o * 3 + 1] = alt(x, z) + 0.05; P[o * 3 + 2] = z; C[o * 4] = 0.84; C[o * 4 + 1] = 0.93; C[o * 4 + 2] = 0.95; C[o * 4 + 3] = j ? 0 : al; } }
    this.G.attributes.position.needsUpdate = this.G.attributes.color.needsUpdate = true; this.G.setDrawRange(0, (N - 1) * 12);
  }
  tira() { this.m.removeFromParent(); this.G.dispose(); this.m.material.dispose(); }
}
