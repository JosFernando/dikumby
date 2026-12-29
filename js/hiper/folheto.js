// Uma folha só para todos os papéis de uma sala: etiquetas, placas dos corredores e cartazes. Cada desenho ganha o seu canto e
// no fim é tudo uma textura e uma malha.
import * as THREE from 'three';
import { GB } from '../geo.js';

export class Folheto {
  constructor(W = 1024, H = 1024, px = 1) { const c = this.c = document.createElement('canvas'); this.W = W; this.H = H; c.width = W * px; c.height = H * px; this.x = c.getContext('2d'); this.x.scale(px, px); this.b = new GB(); this.X = this.Y = this.A = 0; this.L = []; }
  // Guarda lugar para um desenho de w × h; desenha(c, w, h) corre já, com a origem no canto dele
  novo(w, h, desenha) { if (this.X + w > this.W) { this.X = 0; this.Y += this.A; this.A = 0; } if (this.Y + h > this.H) { console.warn('folheto: não cabem mais papéis'); return [0, 0, 1, 1]; } const q = [this.X, this.Y, w, h]; this.X += w; this.A = Math.max(this.A, h); this.pinta(q, desenha); return q; }
  pinta([a, d, w, h], desenha) { const x = this.x; x.save(); x.beginPath(); x.rect(a, d, w, h); x.clip(); x.translate(a, d); desenha(x, w, h); x.restore(); if (this.t) this.t.needsUpdate = true; }
  // Cola-o na sala: centro x, y, z, virado para yaw, com w × h metros. dois: vê-se dos dois lados
  poe(q, x, y, z, yaw, w, h, dois) { const { W, H } = this, u0 = (q[0] + 0.6) / W, u1 = (q[0] + q[2] - 0.6) / W, v1 = 1 - (q[1] + 0.6) / H, v0 = 1 - (q[1] + q[3] - 0.6) / H; for (const l of dois ? [0, Math.PI] : [0]) { const c = Math.cos(yaw + l) * w / 2, s = -Math.sin(yaw + l) * w / 2, nx = Math.sin(yaw + l), nz = Math.cos(yaw + l), e = l || dois ? 0.004 : 0, X = x + nx * e, Z = z + nz * e; this.b.quad([X - c, y - h / 2, Z - s], [X + c, y - h / 2, Z + s], [X + c, y + h / 2, Z + s], [X - c, y + h / 2, Z - s], [nx, 0, nz], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [1, 1, 1]); } }
  // A malha, já na sala. A sala deita fora a textura e o material quando se desmonta
  cola(k, brilho = 0.12) { const t = this.t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const M = k.g.M.quadro(t, brilho), m = new THREE.Mesh(this.b.build(), M); m.name = 'papéis'; k.s.grupo.add(m); k.s.descarta.push(t, m.geometry, M); return m; }
}
