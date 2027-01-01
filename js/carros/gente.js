// Gente dentro dos carros: figuras simples, sentadas, vistas pelos vidros. Quatro desenhos ao todo, por instâncias.
import * as THREE from 'three';
import { GB } from '../geo.js';

export const PELE = ['#4a2b1a', '#5b3622', '#3a2115', '#6d432b', '#2f1a11', '#7d5237'], ROUPA = ['#d9d4c6', '#b8402a', '#2f5d8a', '#d8a531', '#3c6b45', '#1d1f24', '#8a4a86', '#e07a2c', '#5f6b72', '#2aa0a0'];
// À sombra do tejadilho: as cores já vão mais escuras do que as de quem anda na rua
const cP = PELE.map(c => new THREE.Color(c).multiplyScalar(0.95)), cR = ROUPA.map(c => new THREE.Color(c).multiplyScalar(0.42));
export const N_PELE = PELE.length, N_ROUPA = ROUPA.length;

// Origem no assento, virada para +z. A cor de cada instância multiplica: pele num desenho, roupa no outro
export function figura(volante) {
  const w = [1, 1, 1], cab = [0.13, 0.12, 0.12], P = new GB(), R = new GB(); P.sphere(0, 0.71, 0.03, 0.083, 0.112, 0.098, w, null, 8, 6); P.sphere(0, 0.75, 0.008, 0.09, 0.09, 0.101, cab, null, 8, 5); P.tube([[0, 0.5, 0], [0, 0.63, 0.015]], 0.05, 5, w);
  const m = volante ? [[0.24, 0.2, 0.2], [0.16, 0.31, 0.44]] : [[0.24, 0.17, 0.14], [0.1, 0.12, 0.33]]; for (const s of [1, -1]) { P.tube([[s * m[0][0], m[0][1], m[0][2]], [s * m[1][0], m[1][1], m[1][2]]], [0.04, 0.034], 4, w); P.sphere(s * m[1][0], m[1][1], m[1][2] + 0.03, 0.045, 0.04, 0.05, w, null, 5, 4); R.tube([[s * 0.17, 0.48, 0], [s * 0.23, 0.36, 0.03], [s * m[0][0], m[0][1], m[0][2]]], [0.062, 0.056, 0.05], 5, w); R.tube([[s * 0.09, 0.07, -0.02], [s * 0.12, 0.09, 0.42], [s * 0.12, -0.2, 0.5]], [0.09, 0.075, 0.06], 5, [0.22, 0.23, 0.28]); }
  R.sphere(0, 0.29, -0.01, 0.2, 0.3, 0.125, w, null, 9, 7); return [P.build(), R.build()];
}
// Quem corre no autódromo: capacete (a cor dele) num desenho, fato (a cor do carro) no outro
export function pilotoDe() {
  const w = [1, 1, 1], esc = [0.02, 0.022, 0.025], P = new GB(), R = new GB(); P.sphere(0, 0.72, 0.02, 0.118, 0.13, 0.14, w, null, 12, 9); P.sphere(0, 0.735, 0.05, 0.108, 0.05, 0.123, esc, null, 12, 5); P.box(-0.07, 0.6, 0.02, 0.07, 0.65, 0.13, w, null, true); for (const s of [1, -1]) P.sphere(s * 0.125, 0.41, 0.4, 0.042, 0.045, 0.05, esc, null, 6, 5);
  for (const s of [1, -1]) { R.tube([[s * 0.17, 0.5, 0], [s * 0.25, 0.37, 0.12], [s * 0.13, 0.4, 0.38]], [0.068, 0.056, 0.042], 6, w); R.tube([[s * 0.09, 0.07, -0.02], [s * 0.19, 0.22, 0.42], [s * 0.13, 0.03, 0.84]], [0.092, 0.072, 0.05], 6, w); R.sphere(s * 0.13, 0.04, 0.89, 0.045, 0.085, 0.06, esc, null, 6, 5); }
  R.sphere(0, 0.29, -0.01, 0.2, 0.31, 0.13, w, null, 10, 8); R.tube([[0, 0.52, 0], [0, 0.62, 0.01]], 0.07, 7, esc); return [P.build(), R.build()];
}
export class Ocupantes {
  constructor(game) {
    this.g = game; this.n = [0, 0, 0]; this.cap = 72; const M = game.M; this.d = [0, 1, 2].map(k => (k > 1 ? pilotoDe() : figura(!k)).map(geo => { const m = new THREE.InstancedMesh(geo, M.prop, this.cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, cP[0]); m.frustumCulled = false; m.count = 0; game.scene.add(m); return m; })); this.A = new THREE.Matrix4(); this.M4 = new THREE.Matrix4();
  }
  comeca() { this.n[0] = this.n[1] = this.n[2] = 0; }
  // tipo 0 condutor, 1 passageiro, 2 piloto do autódromo; pele e roupa são índices (ou cores)
  poe(mat, l, k, tipo, pele, roupa) { const i = this.n[tipo]; if (i >= this.cap) return; this.n[tipo]++; this.A.makeScale(k, k, k); this.A.setPosition(l[0], l[1], l[2]); this.M4.multiplyMatrices(mat, this.A); const [P, R] = this.d[tipo]; P.setMatrixAt(i, this.M4); R.setMatrixAt(i, this.M4); P.setColorAt(i, pele?.isColor ? pele : cP[pele % N_PELE]); R.setColorAt(i, roupa?.isColor ? roupa : cR[roupa % N_ROUPA]); }
  acaba() { for (let k = 0; k < 3; k++) for (const m of this.d[k]) { const n = this.n[k]; if (m.count || n) { m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } } }
}
