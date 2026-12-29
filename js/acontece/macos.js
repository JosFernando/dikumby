// Maços de kumbu: a forma de um, as colunas de luz que os mostram de longe e as contas por palavras. Serve à caça (js/mod/eventos.js) e à chuva.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { em } from '../gente/moveis.js';

export const conta = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const longe = d => d < 950 ? `${Math.max(10, Math.round(d / 10) * 10)} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`;
export const macos = n => `${n} ${n === 1 ? 'maço' : 'maços'}`;
// Três molhos de notas, atados
export const maco = g => { for (const [x, y, z, r, c] of [[-0.2, 0, 0, 0.15, '#2f7f6a'], [0.22, 0, 0.06, -0.4, '#8d4f93'], [0.02, 0.18, 0.02, 0.7, '#c9742a']]) em(g, x, z, r, () => { g.cbox(0, 0.09, 0, 0.46, 0.17, 0.23, col(c)); g.cbox(0, 0.09, 0, 0.09, 0.178, 0.238, col('#f4efe2')); }, y); };
// Uma coluna de luz por cada ponto [x, y, z], tudo numa peça só
export const colunas = (L, r = 0.75, y0 = 0) => { const a = new THREE.CylinderGeometry(r, r, 9, 14, 1, true).translate(0, 4.5 + y0, 0), P = a.attributes.position, N = a.attributes.normal, U = a.attributes.uv, I = a.index.array, n = P.count, p = new Float32Array(n * 3 * L.length), m = new Float32Array(n * 3 * L.length), u = new Float32Array(n * 2 * L.length), i = new Uint16Array(I.length * L.length); L.forEach(([x, y, z], k) => { for (let j = 0; j < n; j++) { p[(k * n + j) * 3] = P.getX(j) + x; p[(k * n + j) * 3 + 1] = P.getY(j) + y; p[(k * n + j) * 3 + 2] = P.getZ(j) + z; } m.set(N.array, k * n * 3); u.set(U.array, k * n * 2); for (let j = 0; j < I.length; j++) i[k * I.length + j] = I[j] + k * n; }); a.dispose(); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(p, 3)); b.setAttribute('normal', new THREE.BufferAttribute(m, 3)); b.setAttribute('uv', new THREE.BufferAttribute(u, 2)); b.setIndex(new THREE.BufferAttribute(i, 1)); return b; };
// O tilintar de quem apanha
export const tilinta = g => { g.audio.tone?.(990, 1320, 0.1, 0.1, 'triangle'); g.audio.tone?.(1480, 1760, 0.13, 0.09, 'triangle', 0.08); };
// Maços pousados no chão, cada um com a sua luz por cima. Tirar um não refaz os outros: some só o que é dele
let FORMA = null; const M4 = new THREE.Matrix4(), EIXO = new THREE.Vector3(0, 1, 0), Q4 = new THREE.Quaternion(), UM = new THREE.Vector3(1, 1, 1), P4 = new THREE.Vector3();
export class Espalhados {
  // luz: a grossura da coluna e a que altura começa
  constructor(g, L, cor = '#ffc93c', forma = null, luz = []) {
    this.g = g; this.L = L; const o = this.o = L[0]; if (!o) return; FORMA ||= (() => { const b = new GB(); maco(b); return b.build(); })(); const m = this.m = new THREE.InstancedMesh(forma || FORMA, g.M.prop, L.length); m.castShadow = true; m.position.set(o.x, o.y, o.z); L.forEach((p, i) => m.setMatrixAt(i, M4.compose(P4.set(p.x - o.x, p.y - o.y, p.z - o.z), Q4.setFromAxisAngle(EIXO, p.k * 1.7), UM))); g.scene.add(m);
    const b = this.b = g.missions.makeMarker(cor); b.geometry.dispose(); b.geometry = colunas(L.map(p => [p.x - o.x, p.y - o.y, p.z - o.z]), ...luz); b.position.copy(m.position); b.visible = true;
  }
  tira(k) { const i = this.L.findIndex(p => p.k === k); if (i < 0 || !this.m) return; M4.makeScale(0, 0, 0); this.m.setMatrixAt(i, M4); this.m.instanceMatrix.needsUpdate = true; const I = this.b.geometry.index, n = I.count / this.L.length; I.array.fill(0, i * n, (i + 1) * n); I.needsUpdate = true; }
  limpa() { if (!this.m) return; this.m.removeFromParent(); this.m.dispose(); this.b.removeFromParent(); this.b.geometry.dispose(); this.b.material.dispose(); this.m = this.b = null; }
}
