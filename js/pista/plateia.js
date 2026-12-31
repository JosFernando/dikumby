// Quem está na bancada do autódromo: gente sentada, de figuras simples e por instâncias (dois desenhos ao todo). Num dia qualquer são poucos; quando
// há prova a bancada enche, e saltam do banco à passagem de quem vai a abrir. Só gente adulta.
import * as THREE from 'three';
import { figura, PELE, ROUPA } from '../carros/gente.js';
import { ASSENTOS } from './autodromo.js';
const { sin, max, min, floor, random, abs, PI } = Math, UM = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), PI / 2), M = new THREE.Matrix4();

export class Plateia {
  constructor(g) {
    this.g = g; const S = ASSENTOS(), N = this.N = min(S.length, g.Q.leve ? 54 : g.Q.peds > 20 ? 190 : g.Q.peds > 12 ? 130 : 84); for (let i = S.length - 1; i > 0; i--) { const j = floor(random() * (i + 1)); [S[i], S[j]] = [S[j], S[i]]; } this.L = S.slice(0, N).map(p => ({ p, k: 0.92 + random() * 0.12, f: random() * 6.28, u: 0, h: 0 }));
    this.d = figura(false).map((geo, i) => { const m = new THREE.InstancedMesh(geo, g.M.prop, N), C = i ? ROUPA : PELE, c = new THREE.Color(); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let j = 0; j < N; j++) m.setColorAt(j, c.set(C[floor(random() * C.length)]).multiplyScalar(i ? 0.8 : 1)); g.scene.add(m); return m; }); this.L.forEach((q, i) => this.poe(i)); for (const m of this.d) m.computeBoundingSphere(); this.i = 0; this.cheia(false);
  }
  poe(i) { const q = this.L[i]; M.compose(P.set(q.p[0] + q.h * 0.16, q.p[1] + q.h * 0.42, q.p[2]), Q, UM).scale(P.set(q.k, q.k, q.k)); for (const m of this.d) m.setMatrixAt(i, M); }
  cheia(sim) { const n = sim ? this.N : max(8, floor(this.N * 0.22)); if (n !== this.n) { this.n = n; for (const m of this.d) m.count = n; } }
  // calor 0–1: quanto se está a passar à frente da bancada
  update(dt, calor) {
    const T = this.g.time; for (let k = 0, n = min(this.n, 34); k < n; k++) { const i = this.i = (this.i + 1) % this.n, q = this.L[i], de = max(0, (T - (q.t || T))), a = q.u; q.t = T; q.u += ((random() < calor * 0.9 ? 1 : 0) - q.u) * min(1, de * 5); const h = q.u * (0.55 + 0.45 * abs(sin(T * 6.5 + q.f))); if (abs(h - q.h) < 0.01 && abs(a - q.u) < 0.01) continue; q.h = h; this.poe(i); } for (const m of this.d) m.instanceMatrix.needsUpdate = true;
  }
  tira() { for (const m of this.d) { this.g.scene.remove(m); m.geometry.dispose(); m.dispose(); } }
}
