// Uma fila de carros que anda por um caminho às horas certas, igual em todos os aparelhos: a caravana da festa e a polícia que vem atrás dela.
// O caminho faz-se uma vez; cada carro só diz, a cada segundo, a quantos segundos de caminho vai. São carros a sério: cedem às pancadas e
// empurram quem se puser à frente. Só existem na rua quando se está por perto.
import * as THREE from 'three';
import { Vehicle } from '../vehicle.js';
import { enche } from '../carros/visual.js';
import { faixa, naFaixa } from '../veiculos/circuito.js';
import { lerp } from '../util.js';

const { hypot, atan2, atan, exp, max, min } = Math, q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), CIMA = new THREE.Vector3(0, 1, 0), LADO = new THREE.Vector3(1, 0, 0);
// Arranca e para sem solavancos: 0 antes de zero, e um segundo e meio de atraso depois de embalado
export const arranca = t => t < 0 ? 0 : t < 3 ? t * t / 6 : t - 1.5;
export const trava = (u, fim) => { const r = fim - u; return fim - (r > 3 ? r : r < -3 ? 0 : (r + 3) ** 2 / 12); };

// Do ponto a ao ponto b pelas ruas, ida e volta (a faixa é um anel; só se usa a ida). Devolve o caminho e os segundos da ida
export function* caminho(g, pontos, vmax = 14) {
  const R = g.traffic.roads, L = [], P = [], junta = (x, z) => { const u = L[L.length - 1]; if (!u || hypot(u[0] - x, u[1] - z) > 0.8) L.push([x, z]); };
  for (let i = 1; i < pontos.length; i++) { for (const c of R.route(pontos[i - 1][0], pontos[i - 1][1], pontos[i][0], pontos[i][1])) junta(c[0], c[1]); yield; }
  let resto = 0; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], l = hypot(bx - ax, bz - az); let u = resto; for (; u < l; u += 6) P.push([ax + (bx - ax) * u / l, az + (bz - az) * u / l]); resto = u - l; }
  const F = yield* faixa(g, [...P, ...P.slice(1, -1).reverse()], vmax); F.ida = F.T[P.length - 1]; return F;
}
// A quantos segundos do caminho se passa mais perto de um ponto, só na ida
export function passaEm(F, x, z) { let m = 1e9, r = 0; for (let i = 0; i < F.length - 1 && F.T[i] <= F.ida; i++) { const [ax, az] = F[i], dx = F[i + 1][0] - ax, dz = F[i + 1][1] - az, u = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = hypot(ax + dx * u - x, az + dz * u - z); if (d < m) { m = d; r = F.T[i] + (F.T[i + 1] - F.T[i]) * u; } } return r; }

export class Comboio {
  // L: [{ tipo, cor, de: a partir de que segundo existe, u(t): segundos de caminho, lado(t): metros para a berma, sirene, pisca, gente, lock }]
  constructor(g, F, L, longe = 230) { this.g = g; this.F = F; this.longe = longe; this.L = L.map(o => ({ o, v: null, uv: 0, u: 0, l: 0, p: {}, a: {}, b: {} })); }
  onde(i, t, o = {}) { const c = this.L[i].o; naFaixa(this.F, c.u(t), o); return this.berma(o, c.lado?.(t) || 0); }
  berma(o, l) { if (l) { o.x -= o.dz * l; o.z += o.dx * l; } return o; }
  update(dt, t, F = this.g.focus) {
    const g = this.g; for (const c of this.L) {
      if (t < (c.o.de ?? -1e9)) continue; const u0 = c.u, l0 = c.l, u = c.u = c.o.u(t), o = this.berma(naFaixa(this.F, u, c.p), c.l = c.o.lado?.(t) || 0), d = c.d = hypot(o.x - F.x, o.z - F.z); c.k = dt > 0 ? min(1.4, max(0, (u - u0) / dt)) : 0; c.vl = dt > 0 && c.v ? max(-3, min(3, (c.l - l0) / dt)) : 0; let v = c.v;
      if (v && (v.removed || (d > this.longe + 50 && g.player.car !== v))) { if (!v.removed) v.remove(); v = c.v = null; } if (!v && d < this.longe && (g.vaga?.() ?? true)) v = this.poe(c, o); if (!v) continue;
      c.uv = u; v.health = 100; v.dents = 0; v.sub = 0; v.contacts = 4; const sp = o.v * c.k; v.rpm = 900 + sp * 160; v.load = sp > 1 ? 0.5 : 0.1; v.siren = !!(typeof c.o.sirene === 'function' ? c.o.sirene(t) : c.o.sirene); v.hazard = !!c.o.pisca; const a = naFaixa(this.F, u + 0.6, c.b); c.vira = max(-0.5, min(0.5, atan2(o.dz * a.dx - o.dx * a.dz, o.dx * a.dx + o.dz * a.dz) * 1.1));
    }
  }
  poe(c, o) {
    const g = this.g; g.traffic.desocupa?.(o.x, o.z, 8); const v = c.v = new Vehicle(g, c.o.tipo, c.o.cor, new THREE.Vector3(o.x, o.y + 0.05, o.z), atan2(o.dx, o.dz), { dirt: 0.2 }); v.keep = v.moved = v.semCobrador = true; v.driver = v.ai = this; v.lock = c.o.lock || 'Esse não para'; v.engineOn = true; v.body.setGravityScale(0, true); v.step = dt => this.leva(c, v, dt); c.uv = c.u; if (c.o.gente) enche(v, c.o.gente); return v;
  }
  leva(c, v, dt) {
    c.uv += dt * (c.k || 0); const o = this.berma(naFaixa(this.F, c.uv, c.a), c.l), sp = o.v * (c.k || 0), b = v.body, p = b.translation(), r = b.rotation(); v.pp.copy(v.pos); v.pq.copy(v.quat); v.pos.set(p.x, p.y, p.z); v.quat.set(r.x, r.y, r.z, r.w); q1.setFromAxisAngle(CIMA, atan2(o.dx, o.dz) - (sp > 0.5 ? atan(c.vl / max(sp, 4)) : 0)).multiply(q2.setFromAxisAngle(LADO, -atan(o.sobe)));
    const ex = o.x - p.x, ey = o.y + 0.03 - p.y, ez = o.z - p.z, vx = o.dx * sp, vy = o.sobe * sp, vz = o.dz * sp; if (ex * ex + ey * ey + ez * ez > 64) { b.setTranslation({ x: o.x, y: o.y + 0.03, z: o.z }, true); b.setRotation(q1, true); b.setLinvel({ x: vx, y: vy, z: vz }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); v.pos.set(o.x, o.y + 0.03, o.z); v.pp.copy(v.pos); v.quat.copy(q1); v.pq.copy(q1); }
    else { const l = b.linvel(), w = b.angvel(), k = 1 - exp(-dt * 16), K = 6; b.setLinvel({ x: lerp(l.x, vx + ex * K, k), y: lerp(l.y, vy + ey * K, k), z: lerp(l.z, vz + ez * K, k) }, true); q2.copy(v.quat).invert().premultiply(q1); const s = (q2.w < 0 ? -2 : 2) * K; b.setAngvel({ x: lerp(w.x, q2.x * s, k), y: lerp(w.y, q2.y * s, k), z: lerp(w.z, q2.z * s, k) }, true); }
    v.vel.set(vx, vy, vz); v.speed = v.fwdSpeed = sp; v.fwd.set(0, 0, 1).applyQuaternion(v.quat); v.up.set(0, 1, 0).applyQuaternion(v.quat); const f = sp / v.S.R; for (const k of v.wheels) { k.omega = f; k.rot += f * dt; k.steer = k.rear ? 0 : c.vira || 0; }
  }
  // Os que já não fazem falta ficam para quem gere os acontecimentos os tirar quando ninguém vê
  tira(sobra) { for (const c of this.L) { const v = c.v; if (!v || v.removed) continue; delete v.step; v.body.setGravityScale(1, true); v.driver = v.ai = v.chamado = null; v.siren = false; v.keep = false; v.lock = null; if (sobra) sobra(v); else v.remove(); c.v = null; } }
}
// d metros antes de um certo segundo do caminho
export function antesDe(F, u, d) { let k = F.T.findIndex(t => t >= u); if (k < 0) k = F.length - 1; while (k > 0 && d > 0) { const l = hypot(F[k][0] - F[k - 1][0], F[k][1] - F[k - 1][1]); if (l >= d) return F.T[k] - (F.T[k] - F.T[k - 1]) * d / l; d -= l; k--; } return F.T[k]; }
