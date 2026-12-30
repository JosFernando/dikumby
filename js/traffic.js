// Trânsito à volta do jogador. Ao longe os carros são só movimento sobre a faixa (carros/fluxo.js); perto são carros completos, com
// um condutor (Driver). Estacionados em carros/vagas.js, cenas de rua em carros/cenas.js. Peões em peoes.js, polícia em policia.js.
import * as THREE from 'three';
import { Vehicle, angMax, enche } from './vehicle.js';
import { coresDe } from './carbody.js';
import { GB } from './geo.js';
import { clamp, lerp, damp, Perto } from './util.js';
import { Roads } from './estradas.js';
import { SEA } from './materials.js';
import { Rota, Leve, Fluxo, andar } from './carros/fluxo.js';
import { Vagas } from './carros/vagas.js';
import { Cenas, embarca } from './carros/cenas.js';
import { ponta } from './carros/mistura.js';
const rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[Math.floor(Math.random() * a.length)], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), tv = V(), tv2 = V();
export const kindColor = k => pick(coresDe(k));

// Onde vai estar daqui a meio segundo, um, um e meio e dois quem segue estes pontos à velocidade u
export function adiante(pts, x, z, u) {
  const o = []; let i = 0, d = 0, ax = x, az = z; for (const t of [0.5, 1, 1.5, 2]) { const D = u * t; x = ax; z = az; while (i < pts.length) { const p = pts[i], l = Math.hypot(p.x - ax, p.z - az); if (d + l >= D) { const k = l ? (D - d) / l : 0; x = ax + (p.x - ax) * k; z = az + (p.z - az) * k; break; } d += l; ax = p.x; az = p.z; x = ax; z = az; i++; } o.push(x, z); } return o;
}
const DESCULPAS = ['Aiué! Apareceu do nada!', 'Epá, desculpa! Não te vi, juro!', 'Estás bem? Mexe lá os braços!', 'Ai, a minha cabeça… Estás inteiro? Diz alguma coisa!', 'Calma, calma! Já parei, já parei!'];

// Condutor artificial: segue faixas, trava para obstáculos, respeita semáforos, encosta para apanhar gente, contorna quem está parado
export class Driver extends Rota {
  constructor(T, v, e, from, lane, i0 = 0) {
    super(T); this.v = v; this.id = Math.random(); v.driver = this; v.ai = this; this.limit = andar(v.kind); this.stuck = 0; this.rev = 0; this.stop = 0; this.skill = 1; this.look = 0; this.horn = rnd(2, 8); this.pp = rnd(6, 40); this.side = 0; this.cede = 0; this.serv = null; this.passa = null; this.olha = (Math.random() * 3) | 0; this.vq = 1e9; this.quem = null; this.qgap = 1e9;
    const S = v.S; this.pe = S?.gears ? clamp(3.4 * S.mass * S.R / (S.torque * S.gears[0] * S.final * 0.88), 0.22, 1) : 0.7; if (e) this.join(e, from, lane, i0);
  }
  // Distância de um ponto ao caminho que falta fazer; (sx, sz) fica com a direcção do caminho nesse sítio
  aoCaminho(x, z, n = 11) { const p = this.pts; let ax = this.v.pos.x, az = this.v.pos.z, m = 1e9; for (let i = 0; i < n && i < p.length; i++) { const bx = p[i].x, bz = p[i].z, dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2; if (d < m) { m = d; this.sx = dx; this.sz = dz; } ax = bx; az = bz; } return Math.sqrt(m); }
  // Este carro está em cima do meu caminho? Conta a largura ou o comprimento dele conforme está virado para o caminho, e não para mim
  noCaminho(o, x, z, folga, n = 11) { const d = this.aoCaminho(x, z, n), h = Math.hypot(this.sx, this.sz) || 1, k = Math.min(1, Math.abs((o.fwd ? o.fwd.x : o.hx) * this.sx + (o.fwd ? o.fwd.z : o.hz) * this.sz) / h); return d <= this.v.S.W / 2 + (o.S.W * k + o.S.L * Math.sqrt(1 - k * k)) / 2 + folga; }
  // Quanto se pode encostar à direita e à esquerda sem sair da estrada
  folga() { const e = this.aqui?.e || this.e, S = this.v.S, off = this.T.roads.offset(e, this.aqui?.lane ?? this.lane ?? 0); this.fd = clamp(e.hw - off - S.W / 2 - 0.25, 0, 1.7); this.fe = off + e.hw - S.W / 2 - 0.4; }
  update(dt) {
    if (this.sombra && this.sombra.guia(this, dt)) return; /* é de outro jogador */ const v = this.v, c = v.ctl, g = this.g, S = v.S, T = this.T, sp = v.fwdSpeed; if (v.dead) { c.throttle = 0; c.brake = 0.3; return; } if (this.mode === 'park') { const q = sp > 1.4; c.throttle = 0; c.brake = q ? 0.85 : 0; c.hand = q ? 0 : 1; return; }
    const race = this.mode !== 'traffic', foge = this.foge = !race && this.medo > g.time, cur = v.pos, fx = v.fwd.x, fz = v.fwd.z; let tx, tz, vt = race ? this.limit * (g.sky.wet > 0.4 ? 0.85 : 1) : foge ? Math.min(this.limit * 1.7, 27) : Math.min(this.limit, this.prioridade ? 99 : 17) * this.ritmo(); this.dg = 99;
    if (this.mode === 'direct') { const t = this.target; tx = t.x; tz = t.z; vt = this.dv; }
    else {
      while (this.pts.length > 1) { const p = this.pts[0], q = this.pts[1], dx = q.x - p.x, dz = q.z - p.z; if ((cur.x - p.x) * dx + (cur.z - p.z) * dz > (dx * dx + dz * dz) * 0.35 || (cur.x - p.x) ** 2 + (cur.z - p.z) ** 2 < 6.76) { this.pts.shift(); this.done = (this.done || 0) + 1; } else break; }
      if (this.pts.length < 16) { if (!this.extend() && this.pts.length < 3) { c.throttle = 0; c.brake = 1; this.finished = true; return; } }
      const Ld = clamp((S.L > 6.6 ? 5.2 : 3.6) + sp * (race ? 0.42 : 0.38), 4, 22), ab = race ? 7.6 : 2.7, al = race ? 8.6 * this.skill * Math.min(1.12, S.mu) : 3.1; let d = 0, px = cur.x, pz = cur.z; tx = this.pts[0].x; tz = this.pts[0].z;
      for (let i = 0; i < Math.min(this.pts.length, race ? 32 : 22); i++) {
        const p = this.pts[i]; d += Math.sqrt((p.x - px) ** 2 + (p.z - pz) ** 2); px = p.x; pz = p.z; if (d <= Ld) { tx = p.x; tz = p.z; } const pv = p.v > 90 ? 1e3 : p.v * (race ? 1.95 * this.skill : S.L > 6.6 ? 0.8 : 1); if (pv < 1e3) vt = Math.min(vt, Math.sqrt(pv * pv + 2 * ab * Math.max(0, d - 3)));
        if (i > 0 && i < this.pts.length - 1 && p.v > 90) { const a = this.pts[i - 1], b = this.pts[i + 1], x1 = p.x - a.x, z1 = p.z - a.z, x2 = b.x - p.x, z2 = b.z - p.z, l1 = Math.sqrt(x1 * x1 + z1 * z1), l2 = Math.sqrt(x2 * x2 + z2 * z2), k = Math.abs(x1 * z2 - z1 * x2) / (l1 * l2 * (l1 + l2) * 0.5 + 0.01); if (k > 0.004) { const m2 = al / k; vt = Math.min(vt, Math.sqrt(m2 + 2 * ab * 0.85 * Math.max(0, d - 9))); } }
      }
      if (!race) vt = this.regras(dt, vt);
    }
    // Obstáculos à frente. No trânsito normal vê-se de três em três fotogramas; entretanto vale o que se viu
    let block = null, bgap = 1e9; if (!this.ram) {
      if (race || --this.olha < 0) {
        this.olha = 2; this.vq = 1e9; this.quem = null; const look = 7 + sp * (race ? 0.7 : 1.3) + (race ? 0 : sp * sp * 0.09), perto = 11 + sp * 0.5, R = look + 9, og = this.passa?.o, w0 = S.W / 2 + 0.25, x0 = cur.x, z0 = cur.z, chk = (ox, oz, w, l, os, o, H) => {
          if (this.fura > 0 && this.furaC.has(o)) return; const dx = ox - x0, dz = oz - z0, a = dx * fx + dz * fz; if (a < 0.3 || a > look + 6) return; const s = Math.abs(dx * fz - dz * fx), lim = w0 + w; if (!(H && o !== og && s < 4.2 && a < 16 && this.junta(H, this.dg))) { if (a < 0.5) return; if (race) { if (s > lim) return; } else { /* conta o caminho que vou fazer; o que está só à frente do nariz conta se já lhe vou tocar */ const toca = s < lim - 0.45 && a - S.L / 2 - l < 0.7 + sp * 0.4; if (!toca && ((a > perto && s > 26) || (o.S ? !this.noCaminho(o, ox, oz, 0.25 + Math.abs(this.side) * 0.5) : this.aoCaminho(ox, oz) > lim + Math.abs(this.side) * 0.5))) return; } if (o === og && s > lim - 0.5) return; }
          const gap = a - S.L / 2 - l; if (gap < -0.25 && !o.S && s > S.W / 2 + 0.12) return; /* encostado à porta, não à frente */ let q; if (race) q = Math.max(0, os + (gap - 1.5) * 1.6); else { const m = o === og ? 0.7 : parado(o) && !this.serv ? 6 : 2.7; q = gap < m ? os + (gap - m) * 0.9 : Math.min(os + (gap - m) * 0.85, Math.sqrt(Math.max(0, os) ** 2 + (this.prioridade ? 12 : 6.6) * (gap - m))); if (o === og) q = Math.max(q, gap > 0.9 ? 1.5 : 0); q = Math.max(0, q); } if (q < this.vq) { this.vq = q; this.quem = o; this.qgap = gap; } };
        for (const o of g.vehicles) { const p = o.pos; if (o === v || o.boat || p.x - x0 > R || x0 - p.x > R || p.z - z0 > R || z0 - p.z > R) continue; const al = Math.abs(o.fwd.x * fx + o.fwd.z * fz); chk(p.x, p.z, lerp(o.S.L, o.S.W, al) / 2, lerp(o.S.W, o.S.L, al) / 2, o.vel.x * fx + o.vel.z * fz, o, !race && o.ai && o.driver === o.ai && o.ai.mode === 'traffic' && !o.ai.serv ? o.ai.aqui : null); }
        if (!race) for (const o of T.estorvos) { const p = o.pos; if (p.x - x0 > R || x0 - p.x > R || p.z - z0 > R || z0 - p.z > R) continue; const al = Math.min(1, Math.abs(o.fwd.x * fx + o.fwd.z * fz)), sl = Math.sqrt(1 - al * al); chk(p.x, p.z, (o.S.W * al + o.S.L * sl) / 2, (o.S.L * al + o.S.W * sl) / 2, 0, o); }
        const pl = g.player; if (!pl.car && (!race || S.police)) { chk(pl.pos.x, pl.pos.z, pl.via || 0.6, 0.5, 0, pl); if (pl.via && Math.abs(pl.vel.x) + Math.abs(pl.vel.z) > 1.2) chk(pl.pos.x + pl.vel.x * 0.6, pl.pos.z + pl.vel.z * 0.6, 0.6, 0.5, 0, pl); }
        if (!race) { for (const o of T.fluxo.L) { const p = o.p; if (p.x - x0 > R || x0 - p.x > R || p.z - z0 > R || z0 - p.z > R) continue; const al = o.hx * fx + o.hz * fz, k = Math.abs(al); chk(p.x, p.z, lerp(o.S.L, o.S.W, k) / 2, lerp(o.S.W, o.S.L, k) / 2, o.sp * al, o, o.stop > 0 ? null : o.aqui); } }
        if (!race && (this.inside !== undefined || this.dg < 4 + sp * 1.3) && !(this.fura > 0)) { const o = this.cruza(sp); if (o) { this.vq = 0; this.quem = o; this.qgap = 1; } }
        this.vc = this.vq; if (!race) for (const m of g.motos || []) chk(m.pos.x, m.pos.z, 0.3, 0.95, m.sp * (m.fwd.x * fx + m.fwd.z * fz), m); if (!race || this.mode === 'follow') for (const p of g.peds.list) if (Math.abs(p.pos.y - cur.y) < 2.6 && (!race || p.st !== 'rag')) chk(p.pos.x, p.pos.z, 0.5, p.st === 'rag' ? 0.9 : 0.4, 0, p); if (!race) for (const p of T.pe) if (Math.abs(p.pos.y - cur.y) < 2.6) chk(p.pos.x, p.pos.z, 0.6, 0.5, 0, p);
      }
      const v0 = vt; if (this.vq < vt) { vt = this.vq; block = this.quem; bgap = this.qgap; }
      // Gente a atravessar sem fim: ao fim de uns segundos buzina e avança devagarinho, e o passeio espera pela sua vez
      if (!race && block && !block.S && block !== g.player) { if (this.wait > (caido(block) ? 16 : this.pac ??= rnd(5, 9)) && (g.peds.list.includes(block) || g.motos?.includes(block))) { this.pac = rnd(4, 8); this.avanca = 4; this.wait = 0; if (cur.distanceToSquared(g.camera.position) < 1600) g.aiHorn = rnd(0.12, 0.3); } if (this.avanca > 0) vt = Math.max(vt, Math.min(1.9, v0, this.vc)); } if (this.avanca > 0) this.avanca -= dt;
    }
    if (this.fura > 0) vt = Math.min(vt, 2.6); if (this.volta > 0) vt = Math.min(vt, 3); let room = true; if (race && this.mode !== 'direct' && this.mode !== 'follow' && !this.ram && this.pts.length > 2) {
      // Corrida e perseguição: escolhe por que lado ultrapassa
      const look = 14 + sp * 1.3; let o = null, bd = 1e9; for (const u of g.vehicles) { if (u === v || u.boat) continue; const ox = u.pos.x - cur.x, oz = u.pos.z - cur.z, a = ox * fx + oz * fz; if (a > look || a < -(S.L + u.S.L) / 2 - 1) continue; const s = ox * fz - oz * fx; if (Math.abs(s) > (S.W + u.S.W) / 2 + (u === this.dg0 ? 3 : 1.1)) continue; if (a > 4 && u.vel.x * fx + u.vel.z * fz > sp + 1.5) continue; if (a < bd) { bd = a; o = u; } }
      let want = 0; if (o) { if (o !== this.dg0) { this.dg0 = o; this.dgs = 0; } const lat = this.lado(o), cl = (S.W + o.S.W) / 2 + 0.9 + Math.abs(this.ux * o.fwd.z - this.uz * o.fwd.x) * o.S.L * 0.4, off = T.roads.offset(this.e, this.lane || 0), lo = off - this.e.hw + 1.2, hi = off + this.e.hw - 1.2; let bc = 1e9; for (const k of [1, -1]) { const w = lat + k * cl, c = Math.abs(w) + Math.abs(w - this.side) * 0.6 + (w < lo || w > hi ? 60 : 0) - (this.dgs === k ? 4 : 0); if (c < bc) { bc = c; want = w; this.dgn = k; } } this.dgs = this.dgn; room = bc < 55; want = clamp(want, lo, hi); } else this.dg0 = null;
      const r = (o ? 3.6 : 1.8) * dt; this.side += clamp(want - this.side, -r, r); if (block && room) vt = Math.max(vt, Math.min(sp * 0.95, block.vel ? Math.hypot(block.vel.x, block.vel.z) + 7 : 7)); tx += fz * this.side; tz -= fx * this.side;
    } else if (!race) { this.contorna(dt, block, bgap); if (this.passa) vt = Math.min(vt, this.prioridade ? 11 : this.passa.side > 3 ? 4.4 : 6.5); else if (block?.S && bgap < 0.4 && this.wait > 7 && parado(block)) { this.falhou = (this.falhou || 0) + 1; if (this.atrasLivre(S.L / 2 + 4.4)) this.re = 3; else { this.fura = 4; this.furaT = 0; this.furaC = new Set([block]); } this.wait = 0; } const want = this.passa ? this.passa.side : this.serv ? this.serv.meio ? 0 : -this.fd : this.cede > 0 ? -this.fc : this.bias || 0, r = (this.passa ? this.prioridade ? 3.2 : 2.3 : this.cede > 0 ? 1.5 : 0.9) * dt * Math.min(1, Math.abs(sp) * 0.4); this.side += clamp(want - this.side, -r, r); if (this.side && this.pts.length > 1) { const q = this.mira(clamp((S.L > 6.6 ? 5.2 : 3.6) + sp * 0.38, 4, 22)); tx = q.x + q.ez * this.side; tz = q.z - q.ex * this.side; } } else this.side = damp(this.side, this.bias || 0, 1.2, dt);
    // Pilotos de corrida presos ou capotados voltam à pista
    if (this.name && v.driver === this) { if (this.done !== this.dn0) { this.dn0 = this.done; this.lost = 0; } else this.lost = (this.lost || 0) + dt; if (this.lost > 6 && this.pts.length > 3 && (!this.shy || cur.distanceTo(g.focus) > 45)) { const p = this.pts[1], q = this.pts[2]; if (T.clear(p.x, p.z, 6)) { const hp = v.health; v.repair(); v.health = Math.max(hp, 50); v.teleport(p.x, p.y + 0.15, p.z, Math.atan2(q.x - p.x, q.z - p.z)); this.lost = this.rev = this.stuck = this.side = 0; } else this.pts.shift(); } }
    const dx = tx - cur.x, dz = tz - cur.z, lx = dx * fz - dz * fx, lz = dx * fx + dz * fz, D = Math.hypot(dx, dz) || 1, al = Math.atan2(lx, lz), mx = angMax(Math.abs(sp)); let st = Math.atan(2 * (S.zf - S.zr) * Math.sin(al) / D) / mx; if (Math.abs(al) > 1.7) st = Math.sign(al); st -= clamp(v.body.angvel().y * 0.06, -0.3, 0.3) * (race ? 1 : 0.4);
    c.hand = 0; c.nitro = false; if (this.re > 0) { const w = Math.max(0, -sp); this.re -= w * dt; this.tre = (this.tre || 0) + dt; c.steer = 0; c.throttle = 0; c.brake = w < 1.6 ? 0.5 : 0; this.tras = 1; if (this.re <= 0 || this.tre > 5) this.re = this.tre = 0; return; } if (this.volta > 0) this.volta -= dt; if (this.rev > 0) { this.rev -= dt; c.throttle = 0; c.brake = 0.75; c.steer = -Math.sign(al || 1) * 0.9; return; } c.steer = clamp(st, -1, 1); const er = vt - sp; c.throttle = er > 0 ? race ? clamp(er * 0.6, 0, 1) : clamp(er * 0.36, 0, 1) * (this.foge ? 1 : this.prioridade ? Math.min(1, this.pe * 1.5) : this.pe) : 0; c.brake = er < -0.4 && sp > 0.4 ? clamp(-er * (race ? 0.3 : 0.2), 0, 1) : 0; if (vt < 0.4 && sp < 0.6) { c.throttle = 0; c.brake = 0; c.hand = 1; }
    if (race) {
      if (Math.abs(al) > 0.5) c.throttle = Math.min(c.throttle, 0.4); if (sp > 5 && !v.o.full) { const be = Math.atan2(v.vel.x * fz - v.vel.z * fx, sp); c.steer = clamp(c.steer + clamp(be, -0.4, 0.4) * 0.7 / mx, -1, 1); let sr = 0; for (const k of v.wheels) if (k.driven) sr = Math.max(sr, Math.abs(k.sr)); if (sr > 1.1) c.throttle *= 0.45; }
      if (Math.abs(al) > 0.9 && sp > 9) { c.throttle *= 0.4; c.hand = this.mode === 'direct' && Math.abs(al) > 1.5 ? 1 : 0; }
    }
    const want = vt > 1.5 || (race && block && this.mode !== 'follow' && !block.isPlayer); if (want && Math.abs(sp) < 0.7) { this.stuck += dt; if (this.stuck > (race ? 1.3 : 3)) { this.stuck = 0; this.rev = race ? rnd(0.9, 1.7) : 1.2; } } else if (sp > 2) this.stuck = 0;
    if (block && vt < 1 && sp < 1) { this.wait = (this.wait || 0) + dt; this.horn -= dt; if (this.horn < 0) { this.horn = rnd(3, 11) * (T.ponta ? 0.8 : 1.3); if (cur.distanceToSquared(g.camera.position) < 1600) g.aiHorn = rnd(0.15, 0.5); } } else this.wait = 0; if (!race) this.impasse(dt, block); this.tras = c.brake > 0.05 || c.hand ? 1 : 0;
  }
  // O ponto do caminho a D metros à frente do sítio onde o carro vai, e a direcção da rua aí
  mira(D) { /* quem está longe da linha olha um pouco mais para a frente, para não se atravessar */
    const P = this.v.pos, p = this.pts, n = p.length; let m = 1e9, j = 0, u = 0; for (let i = 0; i < Math.min(4, n - 1); i++) { const dx = p[i + 1].x - p[i].x, dz = p[i + 1].z - p[i].z, t = clamp(((P.x - p[i].x) * dx + (P.z - p[i].z) * dz) / (dx * dx + dz * dz || 1), i ? 0 : -2, 1), q = (P.x - p[i].x - dx * t) ** 2 + (P.z - p[i].z - dz * t) ** 2; if (q < m) { m = q; j = i; u = t; } }
    let x = p[j].x + (p[j + 1].x - p[j].x) * u, z = p[j].z + (p[j + 1].z - p[j].z) * u; { const dx = p[j + 1].x - p[j].x, dz = p[j + 1].z - p[j].z, h = Math.hypot(dx, dz) || 1; D += Math.min(2.5, Math.max(0, Math.abs(this.side - ((P.x - x) * dz - (P.z - z) * dx) / h) - 1) * 0.8); } for (let i = j; ; i++) { const a = p[i], b = p[i + 1], h = Math.hypot(b.x - a.x, b.z - a.z) || 1, ex = (b.x - a.x) / h, ez = (b.z - a.z) / h, l = Math.hypot(b.x - x, b.z - z); if (l >= D || i + 2 >= n) return { x: x + ex * Math.min(D, l + 4), z: z + ez * Math.min(D, l + 4), ex, ez }; D -= l; x = b.x; z = b.z; }
  }
  // De que lado do meu caminho está o outro carro, e quanto (positivo = esquerda)
  lado(o) { const P = o.pos || o.p; let m = 1e9, j = 0; for (let i = 0; i < Math.min(12, this.pts.length - 1); i++) { const p = this.pts[i], d = (p.x - P.x) ** 2 + (p.z - P.z) ** 2; if (d < m) { m = d; j = i; } } const p = this.pts[j], q = this.pts[j + 1], l = Math.hypot(q.x - p.x, q.z - p.z) || 1; this.ux = (q.x - p.x) / l; this.uz = (q.z - p.z) / l; return (P.x - p.x) * this.uz - (P.z - p.z) * this.ux; }

  // ---------- Regras da estrada: semáforos, prioridade, paragens, sirenes ----------
  regras(dt, vt) {
    const v = this.v, g = this.g, T = this.T, cur = v.pos, sp = v.fwdSpeed, G0 = this.aqui, st = G0.p, dg = this.dg = (st.x - cur.x) * st.dx + (st.z - cur.z) * st.dz; let pisca = 0; this.folga();
    if (dg < -3) { if (this.gates?.length) { const G = this.gates.shift(); this.inside = G.n; this.vi = G.vira || 0; this.tin = g.time; } } else if (dg < 40) {
      if (G0.vira) pisca = G0.vira; const N = g.city.nodes[G0.n]; let stop = false, lim = 0.6; if (this.prioridade || this.foge) vt = Math.min(vt, 9 + dg * 0.2); else if (N.signal) { const s = T.light(G0.n, Math.abs(st.dx) > Math.abs(st.dz)); /* quem já passou a linha acaba a manobra; à esquerda espera-se pela aberta já dentro do cruzamento */ const fica = (s === 0 && dg > -1.2) || (s === 1 && dg > 7) || (dg < 12 && dg > -1 && (this.cheia(G0, dt) || this.empatado(N, dt))), esq = G0.vira === 1 && dg < 12 && this.esquerda(N, G0, s !== 2); stop = fica || esq; if (!fica) lim = -2.3; } else if (!N.dead && N.e.length > 2 && dg < 13) stop = (dg > -1 && (this.cheia(G0, dt) || this.empatado(N, dt))) || this.vez(N, G0, dg, this.quem ? this.qgap : 1e9); if (stop) vt = Math.min(vt, Math.sqrt(Math.max(0, 5.2 * (dg - lim))));
    }
    if (this.inside !== undefined) { const N = g.city.nodes[this.inside], ix = cur.x - N.x, iz = cur.z - N.z; if (ix * ix + iz * iz > (N.r + 5) ** 2 && ix * v.fwd.x + iz * v.fwd.z > 0) { if (N.res === this) N.res = null; this.inside = undefined; } else if (N.res === this && !(this.wait > 4)) N.resT = g.time; }
    // Parado depois de uma pancada, com os quatro piscas
    if (this.foge) { if (this.stop > 0) { this.stop = 0; v.hazard = false; } this.serv = null; } else if (this.stop > 0) { this.stop -= dt; vt = 0; v.hazard = true; if (this.stop <= 0) { this.stop = 0; v.hazard = false; } } else if (!this.prioridade) vt = this.servico(dt, vt, dg);
    // Sirene atrás: encosta e deixa passar
    if (T.sirenes.length && !this.prioridade && T.atras(this, cur.x, cur.z, v.fwd.x, v.fwd.z)) { const e = this.aqui.e; if (!(this.cede > 0) && e.ln > 1 && (this.aqui.lane ?? 0) < e.ln - 1 && dg > 14 && sp > 2) this.muda((this.aqui.lane ?? 0) + 1); if (!(this.cede > 0)) this.fc = T.encostado(cur.x - v.fwd.z * this.fd, cur.z + v.fwd.x * this.fd, v.fwd.x, v.fwd.z, 20, v.S.W / 2) ? 0 : this.fd; this.cede = 1.6; } if (this.cede > 0) { this.cede -= dt; vt = Math.min(vt, 3.4); pisca = 2; }
    if (this.serv) pisca = this.serv.fase ? 0 : 2; else if (this.arranca > 0) { this.arranca -= dt; pisca = 1; } if (this.passa) pisca = this.passa.volta ? 2 : 1; else if (this.mudou > 0) { this.mudou -= dt; pisca = this.mudouP; } v.pisca = pisca; return vt;
  }
  // Alguém empatado no meio do cruzamento, no caminho que vou fazer: espero cá fora em vez de o trancar ainda mais
  empatado(N, dt) {
    if ((this.nm = (this.nm || 0) - 1) <= 0) { this.nm = 6; this.em = false; const v = this.v, r = N.r + 2.5; for (const o of this.g.vehicles) { const a = o.ai; if (o === v || !a || o.driver !== a || o.speed > 1.4) continue; const dx = o.pos.x - N.x, dz = o.pos.z - N.z; if (dx * dx + dz * dz < r * r && this.noCaminho(o, o.pos.x, o.pos.z, 0.5, 14)) { this.em = true; break; } } }
    this.tem = this.em ? (this.tem || 0) + dt : 0; return this.em && this.tem < 25;
  }
  // Quem vem a atravessar-se no meu caminho dentro do cruzamento: olha dois segundos à frente. O jogador passa sempre primeiro; depois quem
  // segue em frente; entre iguais, quem entrou primeiro. Devolve o carro a quem se cede, ou nada
  cruza(sp) {
    const v = this.v, P = v.pos, f = v.fwd, den = this.inside !== undefined, vi = den ? this.vi : this.aqui.vira || 0; let I = null;
    const ve = (p, hx, hz, s, vx, vz, S, a) => {
      const dx = p.x - P.x, dz = p.z - P.z; if (s < 1.6 || dx * dx + dz * dz > 480 || hx * f.x + hz * f.z > 0.8) return false;
      if (a) { const w = a.inside !== undefined ? a.vi || 0 : a.aqui?.vira || 0; if (a.inside === undefined && (den || !vi || w)) return false; if (den && a.inside === this.inside && (!vi !== !w ? !vi : (this.tin || 0) < (a.tin || 0) || (this.tin === a.tin && this.id < a.id))) return false; }
      I ||= adiante(this.pts, P.x, P.z, Math.max(sp, 2.2)); const r = hx * f.x + hz * f.z < -0.8 && !vi && !a?.vi && !(a?.aqui?.vira === 1) ? 0.4 + (v.S.W + S.W) / 2 : 0.9 + (v.S.L + S.L) / 4; for (let k = 0; k < 4; k++) { const t = (k + 1) / 2; if ((I[2 * k] - p.x - vx * t) ** 2 + (I[2 * k + 1] - p.z - vz * t) ** 2 < r * r) return true; } return false;
    };
    for (const o of this.g.vehicles) if (o !== v && o.driver && !o.boat && !o.fant && ve(o.pos, o.fwd.x, o.fwd.z, o.speed, o.vel.x, o.vel.z, o.S, o.driver === o.ai && o.ai.mode === 'traffic' ? o.ai : null)) return o;
    for (const m of this.g.motos || []) if (!m.verm && ve(m.pos, m.fwd.x, m.fwd.z, m.sp, m.fwd.x * m.sp, m.fwd.z * m.sp, DUAS, m.d)) return m;
    for (const c of this.T.fluxo.L) if (ve(c.p, c.hx, c.hz, c.sp, c.hx * c.sp, c.hz * c.sp, c.S, c)) return c; return null;
  }
  // Impasse: eu espero por ele, e ele (ou quem ele espera) espera por mim. O primeiro a dar por isso passa devagarinho pelos outros da roda
  impasse(dt, block) {
    const v = this.v, g = this.g; if (this.fura > 0) { if ((this.fura -= dt) <= 0) { let em = false; for (const o of g.vehicles) if (o !== v && !o.boat && Math.abs(o.pos.y - v.pos.y) < 2.5) { const l = o.local(v.pos, tv); if (Math.abs(l.x) < (o.S.W + v.S.W) / 2 + 0.3 && Math.abs(l.z) < (o.S.L + v.S.L) / 2 + 0.2) { em = true; break; } } if (em && this.furaT < 24) this.fura = 0.6; else { this.fura = 0; this.furaC = null; v.fantasma?.(false); } } this.furaT += dt; return; }
    if (!(this.wait > 3) || !block?.ai || (this.tim = (this.tim || 0) - dt) > 0) return; this.tim = 0.6; const C = new Set(); let o = block; for (let k = 0; k < 8 && o && o !== v && o.ai && o.driver === o.ai && o.ai.wait > 2 && !(o.ai.fura > 0) && !C.has(o); k++) { C.add(o); o = o.ai.quem; } if (o !== v) return;
    this.fura = 5; this.furaT = 0; this.furaC = C; this.wait = 0; const J = g.player.car; if (!J || J.pos.distanceToSquared(v.pos) > 100) v.fantasma?.(true);
  }
  // Candongueiros onde há gente à espera, autocarros nas paragens, táxis a quem chama
  servico(dt, vt, dg) {
    const v = this.v, S = v.S, g = this.g, T = this.T, sp = v.fwdSpeed, P = v.pos, s = this.serv, f = v.fwd; if (s) {
      s.t += dt; if (!s.fase) { const a = (s.x - P.x) * f.x + (s.z - P.z) * f.z; vt = Math.min(vt, Math.sqrt(4.6 * Math.max(0, a - 0.3))); if ((a < 1.2 && sp < 0.8) || a < -4 || s.t > (s.nosso ? 60 : 14)) { s.fase = 1; s.t = 0; v.hazard = true; if (S.candongo) v.porta('ptd', s.nosso ? 1e4 : s.seg - 0.7); if (!s.nosso) embarca(T, v, s); } }
      else { vt = 0; if (s.t > s.seg) { this.serv = null; v.hazard = false; this.arranca = 2.2; this.pp = rnd(14, 42) * (v.kind === 'taxi' ? 1.8 : v.kind === 'autocarro' ? 1.3 : 1); if (v.kind === 'taxi' && !s.nosso) v.ocupado = !v.ocupado; const d2 = P.distanceToSquared(g.camera.position); if (S.candongo && d2 < 2500) { g.aiHorn = rnd(0.12, 0.3); g.n?.daqui(0.45, () => { g.aiHorn = 0.14; }); } } } return vt;
    }
    if (!(S.candongo || v.kind === 'autocarro' || v.kind === 'taxi') || (this.pp -= dt) > 0 || this.passa || this.cede > 0) return vt; this.pp = 0.5; if (dg < 24 || sp < 3 || this.inside !== undefined) return vt; if (this.aqui.e.ln > 1 && (this.aqui.lane ?? 0) < this.aqui.e.ln - 1) { if (dg > 55 && !this.coluna && !this.plan && Math.random() < 0.4) this.muda((this.aqui.lane ?? 0) + 1); return vt; } const a = T.espera(v, dg - 10, S.candongo ? 1 : v.kind === 'taxi' ? 2 : 0); if (!a) { if (this.pp0 === undefined) this.pp0 = 0; if (++this.pp0 > 60) { this.pp0 = 0; this.pp = 20; } return vt; }
    const meio = this.fd < 0.4 || T.encostado(P.x - f.z * this.fd, P.z + f.x * this.fd, f.x, f.z, a.a + 6, S.W / 2); if (meio && (S.L > 6.6 || Math.random() < 0.5)) return vt; this.pp0 = 0; this.serv = { x: P.x + f.x * a.a, z: P.z + f.z * a.a, meio, fase: 0, t: 0, seg: v.kind === 'autocarro' ? rnd(6, 10) : v.kind === 'taxi' ? rnd(4, 6) : rnd(4.5, 8.5), paragem: a.paragem }; return vt;
  }
  // Contornar quem está parado: muda de faixa na avenida; na rua de uma faixa passa pelo meio se não vier ninguém
  contorna(dt, o, gap) {
    const v = this.v, S = v.S, T = this.T, f = v.fwd, P = v.pos, s = this.passa; if (s) {
      s.t += dt; const q = s.o.pos || s.o.p, a = (q.x - P.x) * f.x + (q.z - P.z) * f.z; s.volta = a < -(S.L + s.S.L) / 2 + 1; if (a < -(S.L + s.S.L) / 2 - 1.2 || (s.t > 13 && (this.falhou = (this.falhou || 0) + 1)) || s.o.removed || (s.o.S ? (s.o.vel ? Math.hypot(s.o.vel.x, s.o.vel.z) : s.o.sp) > 3 : s.o.gone || !caido(s.o))) this.passa = null; return;
    }
    const e = this.aqui?.e, pr = this.prioridade, OS = o?.S ? virado(o, f) : caido(o) ? DEITADO : null; if (!OS || !e || this.serv || this.stop > 0 || this.cede > 0 || (this.inside !== undefined && !pr) || this.rev > 0 || this.re > 0) { this.farto = 0; return; } const so = !o.S ? 0 : o.vel ? Math.hypot(o.vel.x, o.vel.z) : o.sp, quieto = !o.S || parado(o) || (pr && !(o.ai || o).prioridade && ((o.ai || o).cede > 0 || so < 4)); if (!quieto && !(e.ln > 1 && so < this.limit * 0.55 && this.dg > 40)) { this.farto = 0; return; } this.farto = (this.farto || 0) + dt; if (this.farto < (pr ? 0.12 : quieto ? 0.35 : 1.8)) return; this.farto = quieto ? 0 : 0.6;
    if (e.ln > 1 && !pr) { const l = this.aqui.lane ?? 0, L = l > 0 ? [l - 1, l + 1] : [1]; /* já encostado a quem está parado: primeiro recua o que falta para poder virar */ if (quieto && gap < 5 && Math.abs(v.fwdSpeed) < 1 && (this.nre || 0) < 4 && this.atrasLivre(S.L / 2 + 7.6 - gap)) { this.nre = (this.nre || 0) + 1; this.re = 6.4 - gap; return; } for (const n of L) if (n < e.ln && this.muda(n)) { this.nre = 0; return; } if (l > 0 || !quieto) return; }
    if (!quieto || (this.dg < 16 + S.L && !pr) || gap > 26) return; const lat = this.lado(o), x = lat + (S.W + OS.W) / 2 + (pr || !o.S ? 0.5 : 0.75); if (o.estorvo && (this.falhou > 0 || (this.wait || 0) > 11 + this.id * 5)) { T.cortadas.set(e.id, this.g.time + 100); if (this.meia()) { this.falhou = 0; return; } } if (x > this.fe || x < 0.3) return; const dx = P.x + f.z * x, dz = P.z - f.x * x; if (pr ? T.carroNo(v, dx, dz, f.x, f.z, 1, gap + OS.L + 9, S.W / 2 + 0.2, o, 1) : !this.cabe(o, OS, gap, x, dx, dz)) return; const falta = Math.sqrt(13 * x) - gap; if (falta > 0.7 && !pr && this.recuou !== o) { this.recuou = o; if (this.atrasLivre(S.L / 2 + falta + 1.4)) { this.re = falta; return; } } this.passa = { o, S: OS, side: x, t: 0 }; this.tpc = 0;
  }
  // Ninguém atrás, nem carro nem gente, até a metros do meio do carro
  atrasLivre(a) { const v = this.v, P = v.pos, f = v.fwd, S = v.S, g = this.g; if (this.T.carroNo(v, P.x, P.z, -f.x, -f.z, S.L / 2 + 0.2, a, S.W / 2 + 0.2)) return false; const ve = p => { const dx = p.x - P.x, dz = p.z - P.z, b = -(dx * f.x + dz * f.z); return b > S.L / 2 - 0.3 && b < a + 0.6 && Math.abs(dx * f.z - dz * f.x) < S.W / 2 + 0.6; }; for (const e of g.peds.list) if (ve(e.pos)) return false; for (const m of g.motos || []) if (ve(m.pos)) return false; return !!g.player.car || !ve(g.player.pos); }
  // Rua cortada: dá meia-volta ali mesmo e segue por onde veio. Os compridos e quem vai em coluna não conseguem
  meia() {
    const v = this.v, P = v.pos, R = this.T.roads, G0 = this.aqui, e = G0?.e; if (!e || this.inside !== undefined || v.S.L > 6.6 || this.coluna || this.prioridade || this.field) return false; const L = R.lane(e, G0.n, 0); let i = 0; while (i < L.length && (L[i].x - P.x) * L[i].dx + (L[i].z - P.z) * L[i].dz < 3.5) i++; const p = L[i]; if (L.length - i < 2 || Math.hypot(p.x - P.x, p.z - P.z) > 14 || this.T.carroNo(v, p.x, p.z, -p.dx, -p.dz, -6, 24, 1.3)) return false;
    this.gates = []; this.join(e, G0.n, 0, i); if (this.plan) this.plan = []; this.side = 0; this.volta = 7; this.wait = this.stuck = 0; this.passa = null; this.virou = true; return true;
  }
  // Bateu numa mota ou numa pessoa: pára com os quatro piscas e pede desculpa, em vez de seguir como se nada fosse
  susta() {
    const v = this.v, g = this.g; if (this.mode !== 'traffic' || this.foge || this.prioridade || this.stop > 0) return; this.stop = this.inside !== undefined ? rnd(2.6, 4) : rnd(4.5, 8); this.serv = this.passa = null; v.hazard = true; if (v.pos.distanceToSquared(g.camera.position) < 1500) { g.aiHorn = 0.25; g.n?.daqui(1.1, () => { if (!v.removed && v.driver === this) g.vida.fala.diz(v, pick(DESCULPAS), 3, 2); }); }
  }
  // Dá para passar por `o` chegando-me x metros para a esquerda? Quem está parado ou vai no meu sentido conta até ao sítio onde volto à faixa;
  // quem vem de frente só conta se lá chega antes de eu acabar. Quem espera há muito aceita uma folga menor
  cabe(o, OS, gap, x, X, Z) {
    const v = this.v, S = v.S, f = v.fwd, farto = (this.tpc = (this.tpc || 0) + 0.35) > 9, fim = gap + S.L + OS.L + (farto ? 0.5 : 2.5), t = fim / 6.2 + (farto ? 0.4 : 1.1), m = S.W / 2 + (farto ? 0.22 : 0.38);
    const ve = (px, pz, L, W, vx, vz) => { const dx = px - X, dz = pz - Z, a = dx * f.x + dz * f.z; if (Math.abs(dx * f.z - dz * f.x) > m + W / 2) return false; const va = vx * f.x + vz * f.z; if (va < -0.8) return a > -4 && a - L / 2 + va * t < fim + 2; if (a < 0) return x > 1 && va > 2 && a + L / 2 > -4 - va * 0.9; return a - L / 2 < fim; };
    for (const q of this.g.vehicles) if (q !== v && q !== o && !q.boat && ve(q.pos.x, q.pos.z, q.S.L, q.S.W, q.vel.x, q.vel.z)) return false; for (const c of this.T.fluxo.L) if (c !== o && ve(c.p.x, c.p.z, c.S.L, c.S.W, c.hx * c.sp, c.hz * c.sp)) return false; for (const q of this.T.estorvos) if (q !== o && ve(q.pos.x, q.pos.z, q.S.L, q.S.W, 0, 0)) return false; for (const m of this.g.motos || []) if (ve(m.pos.x, m.pos.z, 2, 0.7, m.fwd.x * m.sp, m.fwd.z * m.sp)) return false; return true;
  }
  muda(n) { const v = this.v, P = v.pos, R = this.T.roads, G0 = this.aqui, dl = R.offset(G0.e, n) - R.offset(G0.e, G0.lane ?? 0); /* o corredor mede-se na faixa nova, e não ao lado do sítio onde o carro vai */ const F = R.lane(G0.e, G0.from, n); let q = null, m = 1e9; for (const p of F) { const d = (p.x - P.x) ** 2 + (p.z - P.z) ** 2; if (d < m) { m = d; q = p; } } if (!q) return false; const h = Math.hypot(q.dx, q.dz) || 1, ex = q.dx / h, ez = q.dz / h, a = (P.x - q.x) * ex + (P.z - q.z) * ez; if (this.T.carroNo(v, q.x + ex * a, q.z + ez * a, ex, ez, -10 - v.speed * 0.3, 17, 1.25)) return false; const L = this.outraFaixa(n, P.x, P.z, 7 + v.speed * 0.5); if (!L) return false; this.pts = L; this.mudou = 2.4; this.mudouP = dl > 0 ? 2 : 1; return true; }
}
// Carro que não vai arrancar tão cedo: avariado, abandonado, com os quatro piscas
// Comprimento e largura de um carro (ou objecto) vistos por quem vai na direcção f
const virado = (o, f) => { const k = Math.min(1, Math.abs((o.fwd ? o.fwd.x : o.hx) * f.x + (o.fwd ? o.fwd.z : o.hz) * f.z)), s = Math.sqrt(1 - k * k); return k > 0.985 ? o.S : { L: o.S.L * k + o.S.W * s, W: o.S.W * k + o.S.L * s }; };
const DUAS = { L: 2, W: 0.7 }, DEITADO = { L: 1.9, W: 1.3 }, caido = o => o?.st === 'rag' || o?.st === 'ergue';
const parado = o => !!o.S && (o.vel ? o.speed < 0.6 && (o.hazard || !o.driver || o.dead) : o.sp < 0.4 && o.stop > 2);

export class Traffic {
  constructor(game) {
    this.game = game; this.Driver = Driver; const c = game.city; this.roads = new Roads(c); this.max = game.Q.cars; this.t = 0; this.parked = new Map(); this.sirenes = []; this.corre = []; this.pe = []; /* os outros jogadores que andam a pé (mod/juntos.js) */ this.ponta = false; this.tp = 0; this.lim = 58; this.estorvos = []; this.te = 0; this.cortadas = new Map(); this.paragens = new Perto(60); (c.stops || []).forEach(s => this.paragens.poe(s, s[0], s[1])); this.fluxo = new Fluxo(this); this.estac = new Vagas(this); this.cenas = new Cenas(this); this.buildLights();
  }
  // ---------- Semáforos ----------
  light(n, ew) { const t = (((this.game.time + (this.game.relogio || 0) + (n * 7) % 26) % 26) + 26) % 26, k = ew ? (t + 13) % 26 : t; return k < 10.5 ? 2 : k < 12.5 ? 1 : 0; }
  buildLights() {
    const S = this.game.city.signals; let n = 0; for (const s of S) n += s.poles.length; /* são centenas e estão sempre no desenho: uma lente de dez triângulos chega, e do lado de lá está a caixa */ const g = new THREE.CircleGeometry(0.11, 10); g.attributes.position.setZ(0, 0.045); g.deleteAttribute('uv'); this.lm = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), Math.max(1, n * 3)); this.lm.frustumCulled = false; this.lm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = V(0, 1, 0), um = V(1, 1, 1); let i = 0; this.cruz = []; this.lt = 0; this.cc = new THREE.Color();
    for (const s of S) { const L = []; for (const p of s.poles) { const o = this.game.props.spawn('tlight', p[0], (s.y || 0) + 0.16, p[1], p[2]); q.setFromAxisAngle(Y, p[2]); for (let k = 0; k < 3; k++) { tv.set(0, 2.73 + k * 0.31, 0.25).applyQuaternion(q).add(tv2.set(p[0], (s.y || 0) + 0.16, p[1])); this.lm.setMatrixAt(i, M.compose(tv, q, um)); L.push({ i, ew: Math.abs(Math.sin(p[2])) > 0.5, k, o, s: -1 }); i++; } } this.cruz.push({ n: s.node, L, c: -1 }); } this.game.scene.add(this.lm); this.semaforos(1);
  }
  // Só se mexe nos cruzamentos que mudaram de cor (ou perderam um poste)
  semaforos(dt) {
    this.lt -= dt; if (this.lt > 0) return; this.lt = 0.12; let d = false, m = false; for (const x of this.cruz) { const a = this.light(x.n, false), b = this.light(x.n, true); let c = a * 3 + b; for (const l of x.L) if (l.o.broken) c += 9 << (l.i % 12); if (c === x.c) continue; x.c = c; for (const l of x.L) { const s = l.ew ? b : a, on = l.o.broken ? -2 : s === [2, 1, 0][l.k] ? 1 : 0; if (on === l.s) continue; l.s = on; d = true; const C = [[0.05, 2.6, 0.9], [3.2, 1.5, 0.05], [3.6, 0.09, 0.05]][l.k], f = on === -2 ? 0 : on ? 1 : 0.012; this.lm.setColorAt(l.i, this.cc.setRGB(C[0] * f, C[1] * f, C[2] * f)); if (on === -2) { this.lm.setMatrixAt(l.i, new THREE.Matrix4().makeScale(0, 0, 0)); m = true; } } } if (d && this.lm.instanceColor) this.lm.instanceColor.needsUpdate = true; if (m) this.lm.instanceMatrix.needsUpdate = true;
  }

  // ---------- Perguntas sobre o espaço ----------
  clear(x, z, r) { for (const v of this.game.vehicles) if (Math.hypot(v.pos.x - x, v.pos.z - z) < r) return false; for (const c of this.fluxo.L) if (Math.hypot(c.p.x - x, c.p.z - z) < r) return false; return true; }
  // Tira o trânsito de um sítio onde uma missão vai pôr carros: dois carros no mesmo lugar rebentam. Os do jogador, dos amigos e das missões ficam
  desocupa(x, z, r = 7) { const g = this.game, perto = p => Math.hypot(p.x - x, p.z - z) < r, L = this.fluxo.L; for (const v of [...g.vehicles]) { const a = v.ai; if (v.keep || v.owned || v.remoto || v.driver === 'player' || v === g.player?.car || v.cable || !perto(v.pos)) continue; if (!v.driver) v.remove(); else if (v.driver === a && (a.mode === 'traffic' || a.mode === 'panic')) { a.larga(); v.remove(); } } for (let i = L.length - 1; i >= 0; i--) if (perto(L[i].p)) this.fluxo.tira(i); }
  visible(x, y, z) { const c = this.game.camera; tv.set(x, y + 1, z).project(c); return tv.z < 1 && Math.abs(tv.x) < 1.15 && Math.abs(tv.y) < 1.2; }
  // Sítio numa faixa entre rmin e rmax do jogador, fora da vista se for perto
  spot(rmin, rmax) { const P = this.game.focus, E = this.roads.perto(P.x, P.z, rmax); if (!E.length) return null; for (let k = 0; k < 14; k++) { const e = pick(E), from = Math.random() < 0.5 ? e.a : e.b, lane = (Math.random() * (e.ln || 1)) | 0, L = this.roads.lane(e, from, lane); if (L.length < 4) continue; const i = (Math.random() * (L.length - 3)) | 0, p = L[i], d = Math.hypot(p.x - P.x, p.z - P.z); if (d < rmin || d > rmax || !this.clear(p.x, p.z, 9)) continue; if (d < 125 && this.visible(p.x, p.y, p.z)) continue; return { e, from, lane, i, p }; } return null; }
  spawn(kind, s) { const v = new Vehicle(this.game, kind, kindColor(kind), V(s.p.x, s.p.y + 0.12, s.p.z), Math.atan2(s.p.dx, s.p.dz)); const d = new Driver(this, v, s.e, s.from, s.lane, s.i); v.body.setLinvel({ x: s.p.dx * 8, y: 0, z: s.p.dz * 8 }, true); for (const k of v.wheels) k.omega = 8 / v.S.R; return d; }
  // Há algum carro neste corredor? de a0 a a1 metros à frente de (x, z); m = meia largura; contra = conta quem vem em sentido contrário mais longe
  carroNo(eu, x, z, fx, fz, a0, a1, m, menos = null, contra = 0) {
    const ve = (px, pz, L, W, vx, vz) => { const dx = px - x, dz = pz - z, a = dx * fx + dz * fz, s = Math.abs(dx * fz - dz * fx); if (s > m + W / 2) return false; const va = vx * fx + vz * fz; return a + L / 2 > a0 && a - L / 2 < a1 + (contra && va < -1 ? -va * 2 : 0); };
    for (const v of this.game.vehicles) if (v !== eu && v !== menos && !v.boat && ve(v.pos.x, v.pos.z, v.S.L, v.S.W, v.vel.x, v.vel.z)) return true; for (const c of this.fluxo.L) if (c !== menos && ve(c.p.x, c.p.z, c.S.L, c.S.W, c.hx * c.sp, c.hz * c.sp)) return true; return false;
  }
  // Há carros estacionados ou parados neste corredor junto ao passeio?
  encostado(x, z, fx, fz, L, m) { if (this.estac.ocupa(x, z, fx, fz, L, m + 0.15)) return true; for (const v of this.game.vehicles) { if (v.driver || v.boat) continue; const dx = v.pos.x - x, dz = v.pos.z - z, a = dx * fx + dz * fz; if (a > 0 && a < L + v.S.L / 2 && Math.abs(dx * fz - dz * fx) < m + v.S.W / 2 + 0.15) return true; } return false; }
  // Objectos pesados caídos na estrada perto do jogador: motas, postes, bancas, troncos. Cada um conta como um carro parado
  procuraEstorvos() {
    const g = this.game, P = g.focus, E = this.estorvos, R = this.roads; E.length = 0; for (const [k, t] of this.cortadas) if (t < g.time) this.cortadas.delete(k);
    const poe = (o, x, y, z, ax, az, L, W) => { const N = R.nearestEdge(x, z); if (!N || N.d > N.e.hw + L * 0.3 || Math.abs(y - N.y) > 1.6) return; const h = Math.hypot(ax, az) || 1, e = o.est ||= { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 }, fwd: { x: 0, z: 1 }, S: { L, W }, speed: 0, hazard: true, estorvo: o }; e.pos.x = x; e.pos.y = y; e.pos.z = z; e.fwd.x = ax / h; e.fwd.z = az / h; e.S.L = L; e.S.W = W; E.push(e); };
    for (const k of ['mota0', 'mota1', 'mota2', 'lamp', 'tlight', 'stall', 'bench', 'barrel']) for (const o of g.props.types[k]?.items || []) {
      if (o.fixed || Math.abs(o.pos.x - P.x) > 125 || Math.abs(o.pos.z - P.z) > 125 || o.pos.y < SEA) continue; const m = o.mat, alto = k === 'lamp' || k === 'tlight', a = alto ? 4 : k === 'stall' || k === 'bench' ? 0 : 8, H = k === 'lamp' ? 7.4 : 3.6; if (alto && m[5] > 0.75) continue;
      if (alto) poe(o, o.pos.x + m[4] * H / 2, o.pos.y, o.pos.z + m[6] * H / 2, m[4], m[6], H * Math.hypot(m[4], m[6]), 0.7); else poe(o, o.pos.x, o.pos.y, o.pos.z, m[a], m[a + 2], k === 'barrel' ? 0.9 : k[0] === 'm' ? 1.9 : 2.2, k === 'barrel' ? 0.7 : 1.1);
    }
    for (const o of g.n?.m.estragos?.arv?.caidas?.values() || []) if (Math.abs(o.pos.x - P.x) < 135 && Math.abs(o.pos.z - P.z) < 135 && Math.abs(o.u.y) < 0.5) poe(o, o.pos.x + o.u.x * o.alto / 2, o.pos.y, o.pos.z + o.u.z * o.alto / 2, o.u.x, o.u.z, o.alto + 1, 0.9);
  }
  // Um carro a sério em cima do sítio de um de longe? Então ainda não pode passar a completo
  tapado(c) {
    // Nem em cima de uma pessoa, de uma mota ou do jogador: um corpo preso debaixo de um carro que aparece atira-o pelo ar
    { const g = this.game, fx = c.hx, fz = c.hz, L = c.S.L / 2, W = c.S.W / 2, em = (p, f, l) => { const dx = p.x - c.p.x, dz = p.z - c.p.z, a = dx * fx + dz * fz; return a > -L - f && a < L + f + c.sp * 0.3 && Math.abs(dx * fz - dz * fx) < W + l && Math.abs(p.y - c.p.y) < 2.6; }; for (const p of g.peds.list) if (em(p.pos, p.st === 'rag' ? 0.9 : 0.4, p.st === 'rag' ? 0.9 : 0.4)) return true; for (const m of g.motos || []) if (em(m.pos, 1.1, 0.6)) return true; const J = g.player; if (J && !J.car && em(J.pos, 0.6, 0.5)) return true; }
    for (const v of this.game.vehicles) { if (v.boat) continue; const dx = v.pos.x - c.p.x, dz = v.pos.z - c.p.z; if (dx * dx + dz * dz > 200) continue; const al = Math.abs(v.fwd.x * c.hx + v.fwd.z * c.hz), a = Math.abs(dx * c.hx + dz * c.hz), s = Math.abs(dx * c.hz - dz * c.hx); if (a < (v.S.L * al + v.S.W * (1 - al) + c.S.L) / 2 + 0.05 && s < (v.S.W * al + v.S.L * (1 - al) + c.S.W) / 2 + 0.05 && Math.abs(v.pos.y - c.p.y) < 2.6) return true; /* nem no meio de um cruzamento com outro já a atravessar-se */ if (c.inside !== undefined && v.speed > 2 && al < 0.75 && dx * dx + dz * dz < 90) return true; } return false; }
  // Sítio onde encostar a apanhar gente: uma paragem, ou pessoas no passeio. gente: 0 só paragens, 1 candongueiro, 2 táxi
  espera(v, ate, gente) {
    const P = v.pos, f = v.fwd, a1 = Math.min(ate, 30), dir = (x, z) => { const dx = x - P.x, dz = z - P.z, a = dx * f.x + dz * f.z, d = -dx * f.z + dz * f.x; return a > 9 + v.speed * 0.6 && a < a1 && d > 1 && d < 9 ? a : 0; };
    if (gente < 2) for (const s of this.paragens.em(P.x + f.x * 18, P.z + f.z * 18, 24)) { const a = dir(s[0], s[1]); if (a) return { a, paragem: s }; } if (!gente || Math.random() > (gente > 1 ? 0.12 : 0.3)) return null;
    for (const p of this.game.peds.list) if ((p.st === 'idle' || p.st === 'walk') && !p.officer && !p.sala) { const a = dir(p.pos.x, p.pos.z); if (a) return { a }; } return Math.random() < (gente > 1 ? 0.03 : 0.16) && a1 > 26 ? { a: a1 - 2 } : null;
  }
  // Sirene a aproximar-se por trás, na mesma direcção
  atras(eu, x, z, hx, hz) { for (const s of this.sirenes) { if (s === eu || s === eu.v || s.ai && s.ai === eu) continue; const p = s.pos || s.p, fx = s.fwd ? s.fwd.x : s.hx, fz = s.fwd ? s.fwd.z : s.hz, dx = x - p.x, dz = z - p.z, a = dx * fx + dz * fz; if (a < 2 || a > 62 || Math.abs(dx * fz - dz * fx) > 7.5 || fx * hx + fz * hz < 0.6) continue; return s; } return null; }

  // ---------- Do longe para o perto e de volta ----------
  // Um carro de longe passa a carro completo, no mesmo sítio e à mesma velocidade
  encarna(c) {
    const g = this.game, S = c.S, v = new Vehicle(g, c.tipo, c.hex, V(c.p.x, c.p.y + 0.015, c.p.z), Math.atan2(c.hx, c.hz), { matricula: c.placa, frase: c.frase, destino: c.destino, dirt: c.dirt, gasto: c.gasto }), q = c.q, sp = c.sp; v.body.setRotation(q, true); v.quat.set(q.x, q.y, q.z, q.w); v.pq.copy(v.quat); v.rq.copy(v.quat); v.mesh.quaternion.copy(v.quat); v.body.setLinvel({ x: c.hx * sp, y: c.pit * sp, z: c.hz * sp }, true); v.vel.set(c.hx * sp, c.pit * sp, c.hz * sp); v.speed = v.fwdSpeed = sp; for (const k of v.wheels) k.omega = sp / S.R; if (!S.ele) while (v.gear < S.gears.length && sp / S.R * 9.55 * S.final * S.gears[v.gear - 1] > S.red * 0.5) v.gear++;
    const d = new Driver(this, v); d.pts = c.pts.slice(c.k + 1); for (const k of ['e', 'from', 'lane', 'to', 'gate', 'prevGate', 'limit', 'inside', 'vi', 'tin', 'field', 'ateLa', 'rua', 'coluna', 'guia', 'prioridade', 'plan', 'cena']) if (c[k] !== undefined) d[k] = c[k]; d.gates = c.gates ? c.gates.slice() : []; d.side = -c.off; d.pp = c.pp; c.larga(d); v.cond = c.cond; if (c.sirene) v.siren = true; if (c.stop > 0 && !c.sombra) { d.serv = { x: c.p.x, z: c.p.z, fase: 1, t: 0, seg: c.stop }; v.hazard = true; } if (c.tras) { v.ctl.brake = 0.1; v.uL[2] = 1; }
    v.uL[1] = g.sky.night > 0.25 || g.sky.rain > 0.4 ? 1 : 0; v.asp.gente = c.gente || []; if (!c.gente) { const n = S.lugares || 4; enche(v, v.asp.cara?.porta === 'a:gira' ? rnd(2, 4.9) | 0 : S.candongo ? rnd(4, 13) | 0 : v.kind === 'autocarro' || v.kind === 'minibus' ? rnd(6, 20) | 0 : Math.random() < 0.5 ? 0 : Math.min(n - 1, rnd(1, 3) | 0)); } v.ocupado = c.ocupado ?? Math.random() < 0.5; c.cena?.troca?.(c, v); const i = this.fluxo.L.indexOf(c); if (i >= 0) this.fluxo.L.splice(i, 1); if (c.j) { const J = v.j = c.j; c.j = null; J.o = v; J.K.numera(v, J); if (c.sombra) J.segue(); } return d;
  }
  // Só volta a ser desenho um carro inteiro, na estrada e a andar normalmente
  pode(v, a) { if (a.sombra) return !v.dead && !v.dents && !v.furos && v.asp && !v.asp.pecas.size && v.health > 99.5 && v.up.y > 0.8 && !v.cable && !v.towed; return a.mode === 'traffic' && !(a.fica > this.game.time) && !(a.re > 0) && !(a.volta > 0) && !v.fant && !v.keep && !v.owned && !v.lock && !v.cable && !v.towed && !v.moved && !v.furos && !v.dents && v.asp && !v.asp.pecas.size && v.health > 99.5 && v.up.y > 0.8 && v.contacts > 1 && a.pts.length > 3 && a.gate && !(a.stop > 0) && !a.passa && !(a.rev > 0) && Math.abs(a.side) < 2 && v.fwdSpeed > -0.3; }
  desencarna(v, a) {
    const c = new Leve(this.fluxo, v.kind, null, { cor: v.color, placa: v.matricula, frase: v.frase, destino: v.destino, gente: v.asp.gente.slice(), cond: v.cond, dirt: v.mat.userData.uDirt.value, gasto: v.asp.novoG, limit: a.limit, sp: Math.max(0, v.fwdSpeed) }), P = v.pos; c.p.x = P.x; c.p.y = P.y; c.p.z = P.z; c.hx = v.fwd.x; c.hz = v.fwd.z; const h = Math.hypot(c.hx, c.hz) || 1; c.pit = v.fwd.y / h; c.hx /= h; c.hz /= h; const p0 = a.pts[0], perto = !!p0 && (p0.x - P.x) * c.hx + (p0.z - P.z) * c.hz < 0.6; c.pts = a.sombra ? [] : [{ x: P.x, y: P.y, z: P.z, dx: c.hx, dz: c.hz, v: 99 }, ...(perto ? a.pts.slice(1) : a.pts)];
    for (const k of ['e', 'from', 'lane', 'to', 'gate', 'prevGate', 'inside', 'vi', 'tin', 'field', 'ateLa', 'rua', 'coluna', 'guia', 'prioridade', 'plan', 'cena']) if (a[k] !== undefined) c[k] = a[k]; c.gates = a.gates ? a.gates.slice() : []; c.pp = Math.max(a.pp, 4); c.ocupado = v.ocupado; c.sirene = !!v.siren; if (a.serv?.fase) { c.stop = Math.max(0.5, a.serv.seg - a.serv.t); } a.larga(c); c.passa(); c.pose(); c.vt = c.sp; c.d = a.d || 0; this.fluxo.L.push(c); c.cena?.troca?.(v, c); if (v.j) { const J = c.j = v.j; v.j = null; J.o = c; if (a.sombra) J.segue(); } v.remove(); return c;
  }

  update(dt) {
    const g = this.game, P = g.focus, F = this.fluxo, vj = g.player?.car ? g.player.car.speed : 0, sx = P.x - this.ux, sz = P.z - this.uz; this.ux = P.x; this.uz = P.z; if (sx * sx + sz * sz > 6400) { F.salta(); this.estac.t = 0; } this.semaforos(dt); if ((this.te -= dt) < 0) { this.te = 0.6; this.procuraEstorvos(); } this.tp -= dt; if (this.tp < 0) { this.tp = 1; this.ponta = ponta(g.sky.hour); } const lim = this.lim = Math.max(58, (g.desenho?.r1 || 0) * 1.02) + Math.min(90, vj * 0.95); this.sirenes.length = this.corre.length = 0; let n = 0, pior = null, pd = 0;
    for (const v of g.vehicles) { if ((v.siren || v.abre) && v.driver && !v.dead && !v.remoto) this.sirenes.push(v); const a = v.ai; if (a && v.driver === a && a.mode !== 'traffic' && a.mode !== 'park' && a.mode !== 'panic') this.corre.push(v); } for (const c of F.L) if (c.sirene) this.sirenes.push(c);
    for (const v of g.vehicles) {
      const a = v.ai; if (!a || v.driver !== a) continue; if (a.mode === 'traffic' || a.mode === 'panic') { let d = Math.hypot(v.pos.x - P.x, v.pos.z - P.z); if (!a.sombra && (d > (a.guia ? 420 : 215) || v.pos.y < SEA - 3 || ((a.wait > 14 || v.up.y < 0.3) && d > 45 && !a.guia && !this.visible(v.pos.x, v.pos.y, v.pos.z) && !g.juntos?.aVista(v.pos.x, v.pos.z, 70)) || (v.dead && d > 90))) { a.larga(); v.remove(); continue; } for (const r of this.corre) d = Math.min(d, Math.hypot(v.pos.x - r.pos.x, v.pos.z - r.pos.z) + 14); a.d = d; if (d > lim + 28 && this.pode(v, a)) { this.desencarna(v, a); continue; } n++; if (d > pd && this.pode(v, a)) { pd = d; pior = v; } } /* um condutor avariado não pára a cidade: encosta, e quem está de fora deixa de o ver */ try { a.update(dt); } catch (e) { g.n?.erro('condutor', e); a.avarias = (a.avarias || 0) + 1; v.ctl.throttle = 0; v.ctl.brake = 1; if (a.avarias > 8) { a.sombra = undefined; a.mode = 'park'; if (v !== g.player?.car && !v.keep) { try { a.larga(); } catch { /* sem cruzamento para largar */ } v.remove(); } } }
    }
    F.update(dt); this.n = n; const lenta = g.eco?.ap || 0, M = Math.round(this.max * (g.eco?.parte ?? 1) * (g.comum?.regra('transito') ?? 1) * (this.calmo ?? 1) * (g.fechada ? 0 : g.n?.act?.nome === 'corrida' ? 0.35 : 1)); let c = null, cd = lim; for (const o of F.L) { if (o.mota) continue; let d = o.d || 999; for (const r of this.corre) d = Math.min(d, Math.hypot(o.p.x - r.pos.x, o.p.z - r.pos.z) + 14); if (o.empata > 2 && d < 150) d = Math.min(d, 25); if (d < cd && !this.tapado(o)) { cd = d; c = o; } }
    if (c) { const preso = c.empata > 2; if (n < M || (M && cd < 34 + vj * 0.6 && n < M + (lenta ? 2 : 4))) { const D = this.encarna(c); if (preso) D.fica = g.time + 25; } else if (pior && pd > cd + 14) { this.desencarna(pior, pior.ai); this.encarna(c); } }
    this.estac.update(dt); this.cenas.update(dt); for (const v of g.vehicles) if (v.abandoned && v.pos.distanceTo(P) > 190 && v !== g.player.car && !v.keep) v.remove();
  }
  // Chamado pelo desenho: carros ao longe, estacionados e adereços das cenas
  desenha(longe, cam) { this.fluxo.desenha(longe); this.estac.desenha(longe); this.cenas.desenha?.(longe, cam); }
}
