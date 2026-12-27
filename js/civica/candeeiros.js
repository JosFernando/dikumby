// «Um candeeiro em cada poste»: quando a Luz no Bairro governa, os postes de madeira dos musseques acendem-se à noite.
// A luz no chão vem de um segundo mapa de luz (trocado em U.uLamp); as lâmpadas são duas malhas com as mais próximas.
import * as THREE from 'three';
import { U } from '../materials.js';
import { GB, col } from '../geo.js';
const N = 130, { hypot } = Math;

export class Candeeiros {
  constructor(g) { this.g = g; this.on = false; this.t = 0; this.x = this.z = 1e9; }
  get postes() { return this.g.city.postesBairro || []; }
  liga(on) {
    on = !!on && this.postes.length > 0; if (on === this.on) return; this.on = on; const c = this.g.city; this.base ||= U.uLamp.value; if (!on) { U.uLamp.value = this.base; if (this.b) this.b.visible = this.l.visible = false; return; }
    if (!this.novo) { const L = c.lamps; c.lamps = [...L, ...this.postes.map(p => [p[0], p[2], 12.5, 1, 0.86, 0.6])]; try { c.lightMap(); this.novo = U.uLamp.value; } finally { c.lamps = L; } } U.uLamp.value = this.novo;
    if (!this.b) { const a = new GB(), n = new GB(); a.tube([[0, 0, 0], [0.35, 0.22, 0], [0.75, 0.2, 0]], 0.022, 5, [0.3, 0.31, 0.32]); a.box(0.6, 0.1, -0.09, 1.0, 0.18, 0.09, col('#5a5f63'), null, true); n.box(0.64, 0.075, -0.065, 0.96, 0.1, 0.065, [3.6, 3.0, 2.0], null, true); this.b = new THREE.InstancedMesh(a.build(), this.g.M.prop, N); this.l = new THREE.InstancedMesh(n.build(), this.g.M.neon, N); for (const m of [this.b, this.l]) { m.frustumCulled = false; m.count = 0; this.g.scene.add(m); } } this.b.visible = this.l.visible = true; this.x = 1e9; this.t = 0;
  }
  update(dt) {
    if (!this.on || (this.t -= dt) > 0) return; this.t = 1; const P = this.g.focus; if (hypot(P.x - this.x, P.z - this.z) < 18) return; this.x = P.x; this.z = P.z; const L = this.postes.map(p => [(p[0] - P.x) ** 2 + (p[2] - P.z) ** 2, p]).filter(q => q[0] < 52900).sort((a, b) => a[0] - b[0]).slice(0, N), o = this.o ||= new THREE.Object3D(); L.forEach(([, p], i) => { o.position.set(p[0], p[1], p[2]); o.rotation.y = p[3] || 0; o.updateMatrix(); this.b.setMatrixAt(i, o.matrix); this.l.setMatrixAt(i, o.matrix); }); for (const m of [this.b, this.l]) { m.count = L.length; m.instanceMatrix.needsUpdate = true; }
  }
}
