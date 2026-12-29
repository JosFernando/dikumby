// O arco aos quadrados que marca uma partida, com o letreiro, as três luzes e as chapas de setas nas curvas. Serve a corrida de rua dos acontecimentos
// (js/acontece/corrida.js) e os circuitos da Liga das Ruas (js/pista/prova.js).
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { R, G } from '../physics.js';
import { em } from '../gente/moveis.js';
const { round, floor, max, min, abs, sin, cos } = Math, BRANCO = '#f7f1e3', PRETO = '#17130f';
// Uma seta «›» numa chapa virada para +z; m = 1 aponta para a direita de quem a vê, −1 para a esquerda
const seta = (g, x, m, cor) => { const h = 0.36, r = 0.34, t = 0.3, f = L => { const Q = L.map(([a, b]) => [(x + a) * m, b, 0.05]); if (m < 0) Q.reverse(); g.quad(...Q, [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], cor); }; f([[r, 0], [r + t, 0], [t, h], [0, h]]); f([[0, -h], [t, -h], [r + t, 0], [r, 0]]); };

export class Arco {
  // q: { x, y, z, yaw, W meia largura }; setas: [{ x, y, z, yaw, m }]
  constructor(g, q, { nome = 'CORRIDA DE RUA', cor = '#f0652f', setas = [], solido = true } = {}) {
    this.g = g; this.luzN = -1; const b = new GB(), o = col(cor), w = col(BRANCO), p = col(PRETO), W = q.W, cw = 2 * W / max(16, round(2 * W / 0.62)), T = min(3.6, W * 0.45);
    em(b, 0, 0, q.yaw, () => {
      for (const s of [-1, 1]) { b.cbox(s * W, 2.7, 0, 0.42, 6.6, 0.42, o); for (const y of [0.55, 1.75, 2.95, 4.15]) b.cbox(s * W, y, 0, 0.44, 0.5, 0.44, w); b.cbox(s * W, 0.1, 0, 0.95, 0.3, 0.95, p); }
      for (let i = 0; i * cw < 2 * W - 0.01; i++) for (let j = 0; j < 2; j++) { const x = -W + (i + 0.5) * cw, c = (i + j) % 2 ? w : p; if (abs(x) + cw / 2 > T + 0.05) b.cbox(x, 5.42 + j * 0.55, 0, cw, 0.55, 0.2, c); if (abs(x) < W - 1.1) b.top(x - cw / 2, -0.55 + j * 0.55, x + cw / 2, j * 0.55, 0.05, c); }
      b.cbox(0, 5.695, 0, T * 2, 1.24, 0.26, o); b.cbox(0, 4.78, 0, 2.1, 0.52, 0.3, p);
    });
    for (const s of setas) em(b, s.x - q.x, s.z - q.z, s.yaw, () => { b.cbox(0, 1.55, 0, 3.1, 1.12, 0.07, w); b.cbox(0, 1.55, -0.02, 3.24, 1.26, 0.05, p); for (const x of [-1.15, 1.15]) b.cbox(x, 0.5, -0.05, 0.09, 1.1, 0.09, p); em(b, 0, 0, 0, () => { for (const x of [-1.17, -0.32, 0.53]) seta(b, x, s.m, o); }, 1.55); }, s.y - q.y);
    const m = this.m = new THREE.Mesh(b.build(), g.M.prop); m.position.set(q.x, q.y, q.z); m.castShadow = true; g.scene.add(m);
    /* letreiro, dos dois lados */
    const c = document.createElement('canvas'); c.width = 512; c.height = 80; const x = c.getContext?.('2d'); if (x) { x.fillStyle = cor; x.fillRect(0, 0, 512, 80); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 58px "Lilita One",sans-serif'; x.fillText(nome, 256, 44, 480); const t = this.tex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const mt = this.mt = new THREE.MeshLambertMaterial({ map: t }), pl = new THREE.PlaneGeometry(T * 2 - 0.1, 1.1); this.letra = [0, 1].map(k => { const l = new THREE.Mesh(pl, mt); l.position.set(0, 5.695, k ? 0.14 : -0.14).applyAxisAngle(new THREE.Vector3(0, 1, 0), q.yaw); l.rotation.y = q.yaw + (k ? 0 : Math.PI); m.add(l); return l; }); }
    /* as três luzes da partida */
    const s = new GB(); for (const k of [1, 0, -1]) for (const z of [-0.17, 0.17]) s.sphere(k * 0.62, 4.78, z, 0.2, 0.2, 0.09, [1, 1, 1], null, 12, 8); const l = this.luzes = new THREE.Mesh(s.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); l.rotation.y = q.yaw; m.add(l); this.luz(0);
    if (solido) { const B = this.corpo = g.phys.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(q.x, q.y, q.z).setRotation({ x: 0, y: sin(q.yaw / 2), z: 0, w: cos(q.yaw / 2) })); for (const k of [-1, 1]) g.phys.world.createCollider(R.ColliderDesc.cuboid(0.24, 3.2, 0.24).setTranslation(k * W, 3, 0).setCollisionGroups(G.STATIC), B); }
  }
  // n luzes vermelhas acesas; 4 = todas verdes
  luz(n) { if (n === this.luzN) return; this.luzN = n; const a = this.luzes.geometry.attributes.color; if (!a) return; const v = a.count / 6; for (let i = 0; i < a.count; i++) { const k = floor(i / v / 2), c = n === 4 ? [0.12, 1, 0.25] : k < n ? [1, 0.09, 0.04] : [0.09, 0.03, 0.03]; a.setXYZ(i, ...c); } a.needsUpdate = true; }
  tira() { const g = this.g, m = this.m; if (!m) return; if (this.corpo) g.phys.world.removeRigidBody(this.corpo); g.scene.remove(m); m.geometry.dispose(); this.luzes.geometry.dispose(); this.luzes.material.dispose(); this.letra?.[0].geometry.dispose(); this.tex?.dispose(); this.mt?.dispose(); this.m = this.corpo = null; }
}
