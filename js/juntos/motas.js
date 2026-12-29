// As motas com piloto que andam na rua, vistas nos jogos dos outros. São poucas e todas parecidas: chega o andamento, sem ficha. Quem se mete
// com uma (chama o piloto, sobe, ou dá-lhe com o carro) fica com ela, e o dono tira a sua.
import { PARADA, preve } from './fio.js';
import { Mota } from '../vida.js';
import { clamp, dampAngle } from '../util.js';
const { exp, atan2, sin, cos, hypot, abs } = Math, LONGE = 3200;

export class MotaDe extends Mota {
  constructor(K, id, vaga, r, t) { super(K.g.vida, { p: { x: r.x, y: r.y, z: r.z, dx: r.sx, dz: r.sz } }, (r.fl & 3) % 3); this.K = K; this.sombra = true; this.d = { inside: undefined, aqui: undefined, vi: 0, tin: 0, id: 1e9, larga() { } }; this.off = 0; this.de = id; this.vaga = vaga; this.P = { x: r.x, y: r.y, z: r.z }; this.novo(r, t); }
  novo(r, t) { r.t = t; this.T = r; this.para = r.fl & PARADA ? 1 : 0; this.chama = !!this.para; /* dentro de um cruzamento, os meus carros contam com ela */ const g = this.g, N = g.city.nodes[g.traffic.roads.nearest(r.x, r.z)], d = this.d; if (N && !N.dead && r.v > 0.8 && hypot(N.x - r.x, N.z - r.z) < N.r + 1) { if (d.inside !== N.id) { d.inside = N.id; d.tin = g.time; } } else d.inside = undefined; }
  update(dt) {
    const T = this.T, h = (this.K.agora() - T.t), p = this.pos, u = h > LONGE ? 0 : T.v; if (h > LONGE + 900) { /* o dono calou-se */ if (!this.minha(true)) this.K.semMota(this); return; } const P = preve(T, clamp(h, 0, LONGE) / 1000, this.P), x = P.x - p.x, z = P.z - p.z, y0 = this.yaw;
    if (hypot(x, z) > 9) p.set(P.x, P.y, P.z); else { const k = 1 - exp(-6 * dt), v = u * dt; p.x += T.sx * v + (x - T.sx * v) * k; p.z += T.sz * v + (z - T.sz * v) * k; p.y += (P.y - p.y) * k; } this.c.copy(p); this.sp = abs(u); this.yaw = dampAngle(this.yaw, T.yaw, 8, dt); const w = atan2(sin(this.yaw - y0), cos(this.yaw - y0)) / dt; this.lean += (clamp(-w * this.sp / 9.81, -0.55, 0.55) - this.lean) * (1 - exp(-6 * dt)); this.fwd.set(sin(this.yaw), 0, cos(this.yaw)); this.mostra(dt); if (!this.bate() && p.distanceToSquared(this.g.focus) > 48000) this.K.semMota(this);
  }
  // Passa a ser daqui: uma mota a sério, na faixa mais perto. Nada, se não há estrada que lhe sirva
  minha(calado) {
    const g = this.g, R = g.traffic.roads, p = this.pos, E = R.nearestEdge(p.x, p.z); if (!E || E.d > E.e.hw + 5) return null; const de = E.dx * this.fwd.x + E.dz * this.fwd.z >= 0 ? E.e.a : E.e.b, l = Math.max(0, (E.e.ln || 1) - 1), L = R.lane(E.e, de, l); if (L.length < 4) return null; let i = 0; while (i < L.length - 3 && (L[i].x - p.x) * L[i].dx + (L[i].z - p.z) * L[i].dz < 2) i++;
    const m = new Mota(g.vida, { e: E.e, from: de, lane: l, i, p: L[i] }, this.cor); m.pos.copy(p); m.off = clamp((p.x - L[i].x) * -L[i].dz + (p.z - L[i].z) * L[i].dx, -1.75, 1.9); m.c.set(p.x + this.fwd.z * m.off, p.y, p.z - this.fwd.x * m.off); m.yaw = this.yaw; m.fwd.copy(this.fwd); m.sp = this.sp; m.lean = this.lean; m.para = this.para ? 14 : 0; m.chama = this.chama; if (!calado) this.K.manda(['m', this.vaga, 1], this.de); this.K.semMota(this); g.vida.motas.push(m); return m;
  }
}
