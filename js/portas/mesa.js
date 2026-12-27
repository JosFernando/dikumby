// Uma mesa com gente à volta. Os lugares de cada planta, sentar quem lá está e quem joga, os pratos, de onde se vê. Serve à mesa dos vizinhos
// (casa.js), à do pedido (js/familia/pedido.js) e à de casa (js/familia/lar.js).
import { ALTO } from '../interior.js';
import { Guia } from '../gente/guia.js';
import { POSE } from '../gente/poses.js';
const { sin, cos, max, hypot, PI } = Math;
export const CADEIRA = 0.45;
// Onde está a mesa de cada planta (x, z, volta) e onde fica de pé quem abre a porta
export const MESAS = { quarto: [-0.5, -0.72, 0], t1: [-0.75, -2.6, PI / 2], t3: [-4.4, 0.45, 0], cobertura: [0, -3.9, PI / 2] }, PE = { quarto: [0.46, -0.12], t1: [-1.15, 3.0], t3: [-2.75, -0.35], cobertura: [3.9, 3.3] };
// Os lugares à roda da mesa, na sala: [x, z, volta, prato x, prato z]; iguais aos de mesaJantar (js/casas/mobilia.js)
export function lugares(planta, n) { const [x, z, yaw] = MESAS[planta], w = n > 1 ? 1.9 : 1.2, d = n > 1 ? 0.95 : 0.76, seis = planta === 'cobertura' || (planta === 't3' && n > 1), L = seis ? [[-0.5, 1], [0.5, 1], [-0.5, -1], [0.5, -1], [0, 1], [0, -1]] : [[-0.27, 1], [0.27, 1], [-0.27, -1], [0.27, -1]], c = cos(yaw), s = sin(yaw); return L.map(([u, k]) => { const a = u * w * (seis ? 0.62 : 1), b = k * (d / 2 + 0.2); return [x + a * c + b * s, z - a * s + b * c, yaw + (k > 0 ? PI : 0), x + a * c + k * (d / 2 - 0.17) * s, z - a * s + k * (d / 2 - 0.17) * c]; }); }

export class Mesa {
  // s: a sala; lug: os lugares dela (lugares(planta, n))
  constructor(g, s, planta, lug) { const J = g.player; Object.assign(this, { g, s, lug, m: MESAS[planta], B: [], onde: [J.pos.x - s.O.x, J.pos.z - s.O.z], G: new Guia(g), cam: null }); }
  get N() { return this.g.n.m.noite?.mesa; }
  // Senta alguém no lugar i, com ou sem prato
  senta(e, i, p, pose = POSE.mesa, coisa = null) { const c = this.lug[i], O = this.s.O; e.ia = null; e.pos.x = O.x + c[0]; e.pos.z = O.z + c[1]; e.yaw = c[2]; e.face = false; e.fita = null; e.senta = CADEIRA; e.larga?.(); e.gesto?.(pose, 1e9, coisa); if (p) this.prato(p, i); }
  prato(p, i) { const q = this.N?.prato(p), c = this.lug[i], O = this.s.O; if (!q) return; q.visible = true; q.position.set(O.x + c[3], ALTO + 0.775, O.z + c[4]); this.g.scene.add(q); this.B.push(q); }
  joga(i, pose = POSE.mesa) { const c = this.lug[i], O = this.s.O, J = this.g.player, G = this.G; J.pos.x = O.x + c[0]; J.pos.z = O.z + c[1]; J.yaw = c[2]; G.liga(); G.fixo = ALTO; G.yaw = c[2]; G.senta = CADEIRA; G.pose = pose; this.eu = i; }
  // De onde se vê: 'todos' de lado, 'eles' por cima do nosso ombro, 'nos' do lado deles
  ve(k = 'todos') {
    if (this.cam === k) return; const g = this.g, n = g.n, [mx, mz] = this.m, c = this.lug[this.eu ?? 0], nx0 = c[0] - mx, nz0 = c[1] - mz, [, , yaw] = this.m, f = Math.sign(nx0 * sin(yaw) + nz0 * cos(yaw)) || 1, X = sin(yaw) * f, Z = cos(yaw) * f, C = n.m.casas, L = k === 'eles' ? C.camara(this.s, mx - X * 0.62, 0.98, mz - Z * 0.62, X + Z * 0.42, Z - X * 0.42, 2.5, 1.5) : k === 'nos' ? C.camara(this.s, mx + X * 0.62, 0.98, mz + Z * 0.62, -X + Z * 0.42, -Z - X * 0.42, 2.5, 1.5) : C.camara(this.s, mx, 0.95, mz, -mx * 0.6 + 0.5 + nx0 * 0.9, -mz * 0.6 + 0.35 + nz0 * 0.9, 2.5, 1.95);
    const ja = !this.cam; this.cam = k; this.L = L; if (ja) n.m.gente.olho.usa((P, A) => { P.copy(this.L.P); P.x += sin(g.time * 0.16) * 0.1; A.copy(this.L.A); return this.cam === 'todos' ? 50 : 44; }, this, 0.05);
  }
  // Levanta-se quem joga, tiram-se os pratos
  fim() { const g = this.g, n = g.n, J = g.player, s = this.s; n.m.gente.olho.solta(this); for (const q of this.B) { q.removeFromParent(); this.N?.larga_(q); } this.B.length = 0; this.G.larga(); if (n.dentro === s && !g.dying) { const f = s.livreEm(this.onde[0], this.onde[1]); J.place(s.O.x + f[0], ALTO + 0.04, s.O.z + f[1], J.yaw); J.cam.t = null; } }
}
