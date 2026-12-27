// O cão dentro do carro, da carrinha, do barco ou atrás na mota: uma malha só para ele, filha da carroçaria, para ir
// colado ao banco mesmo a alta velocidade. No lugar do lado leva a cabeça de fora da janela.
import * as THREE from 'three';
import { temGeo, carGeo } from '../carbody.js';
const { sin, cos, sign, min } = Math;

export class Boleia {
  constructor(K) { this.K = K; this.g = K.game; this.m = null; this.s = { P: null, N: null, x: 0, y: 0, z: 0, yaw: 0 }; this.v = null; this.W = new THREE.Vector3(); }
  // Sítio onde se senta, no espaço do veículo: [x, y, z, rumo]. null se não há lugar à vista (vai lá dentro, mas não se vê)
  lugar(v, esc = 1) {
    const S = v.S; if (v.boat) return [0.2, S.H * 0.45, S.L * 0.24, 0.3]; if (v.kind === 'pickup') return [0.1, S.H * 0.42, -S.L * 0.3, 0.5]; if (S.atras) return [0, S.atras[0] - 0.02, S.atras[1] - 0.12, 0.1];
    if (!S.tipo || !temGeo(v.kind, 0)) return null; const u = carGeo(v.kind, 0).userData, L = u.lug; if (!L || L.length < 2) return null; const cheio = new Set((v.asp?.gente || []).map(e => e[0])); if (v.leva) cheio.add(v.leva.i); if (this.g.rede?.malta?.().some(a => a.v === v || a.carro === v)) cheio.add(1);
    for (const i of [1, 3, 2]) if (L[i] && !cheio.has(i)) { const [x, y, z] = L[i], s = sign(x) || -1, tecto = u.roof ? u.roof(Math.max(S.rr, min(S.rf, z))) : y + 0.9; return [x + s * 0.06, min(Math.max(y - 0.06, (u.deck?.(z) ?? 0) - 0.42 * esc), tecto - 0.86 * esc), z - 0.06, s * 0.95]; } return null;
  }
  faz(d) {
    const K = this.K, m = K.m, n = K.v, g = new THREE.BufferGeometry(), at = (k, a) => { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; }; this.s.P = new Float32Array(n * 3); this.s.N = new Float32Array(n * 3); this.aP = at('position', this.s.P); this.aN = at('normal', this.s.N); this.aC = at('color', new Float32Array(n * 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(m.i), 1)); this.m = new THREE.Mesh(g, this.g.M.prop); this.m.frustumCulled = false; this.m.castShadow = false; this.m.receiveShadow = true;
  }
  sobe(d, v) { if (!this.m) this.faz(d); const K = this.K, o = d.slot * K.v * 3; this.aC.array.set(K.C.subarray(o, o + K.v * 3)); this.aC.needsUpdate = true; this.v = v; v.mesh.add(this.m); this.m.visible = false; this.t = 0; }
  desce() { this.m?.removeFromParent(); this.v = null; }
  // Cada fotograma da viagem. d.pos fica no lugar dele, para as vozes e o mapa
  leva(d, dt) {
    const g = this.g, K = this.K, v = this.v, c = g.camera.position; if ((this.t -= dt) <= 0 || !this.L) { this.t = 1; this.L = this.lugar(v, d.esc); } const L = this.L; if (!L) { d.pos.copy(v.pos); this.m.visible = false; return; } v.world(this.W.set(L[0], L[1], L[2]), d.pos); const f = v.fwd; d.yaw = Math.atan2(f.x, f.z) + L[3]; d.sp = 0; const janela = !v.boat && v.kind !== 'pickup' && !v.S.atras;
    d.st = 'senta'; d.t = 9; d.arfa = v.speed > 2 || K.calor; const q = d.yaw + (janela ? sign(L[3]) * 0.35 : 0) + sin(g.time * 0.31) * 0.5; d.olha = this.O ||= {}; d.olha.x = d.pos.x + sin(q) * 6; d.olha.z = d.pos.z + cos(q) * 6; this.m.visible = d.pos.distanceToSquared(c) < 3600; if (!this.m.visible) return;
    this.s.x = L[0]; this.s.y = L[1]; this.s.z = L[2]; this.s.yaw = L[3]; K.pose(d, dt, 0, this.s); this.aP.needsUpdate = this.aN.needsUpdate = true;
  }
}
