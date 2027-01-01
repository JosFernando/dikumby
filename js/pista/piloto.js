// Quem conduz um carro numa prova: segue a linha da pista, trava onde é preciso, escolhe por que lado passa, gasta o nitro nas rectas e, de vez
// em quando, engana-se. Não sabe nada de semáforos nem de prioridades: isso é da outra gente (js/traffic.js), de quem herda o que os outros
// ficheiros esperam encontrar num condutor.
import { Driver } from '../traffic.js';
import { angMax } from '../vehicle.js';
import { clamp, damp } from '../util.js';
import { D, mede, onde, ponto, situa } from './tracado.js';
const { hypot, sqrt, abs, atan, atan2, sin, sign, min, max, round, random } = Math, rnd = (a, b) => a + (b - a) * random();

export class Piloto extends Driver {
  // o: { arte: 0.8–1, gana: 0–1 (a que ponto se mete), nitro: 0–1, falha: segundos entre enganos }
  constructor(T, v, P, o = {}) {
    super(T, v); this.P = P; this.o = { arte: 0.94, gana: 0.5, nitro: 0.5, falha: 40, ...o }; this.mode = 'race'; this.prova = true; this.para = true; this.i = 0; this.volta = -1; this.m = 0; this.lado = 0; this.desvio = 0; this.fio = 1; this.err = 0; this.te = rnd(0.5, 1.2) * this.o.falha; this.preso = 0; this.tras_ = 0; this.q = {}; this.alvo = null; this.manha = rnd(-0.5, 0.5);
    this.pega = this.agarra(v.S); /* as asas colam o carro ao chão: quanto mais depressa, mais se pode virar */ this.asa = v.S.pista ? v.S.down / (v.S.mass * 9.81) : 0; this.poeNaLinha();
  }
  // Quanto se agarra de lado o que se conduz, em raiz
  agarra(S) { return sqrt((this.v.o?.goma || 1.12) * min(S.pista ? 1.9 : 1.42, S.mu) * 0.92); }
  // O volante que leva ao ponto da frente: al = ângulo até lá (+ = esquerda), L = distância
  vira(al, L, sp, w) {
    const v = this.v, S = v.S, P = this.P, mx = angMax(abs(sp)); let st = atan(2 * (S.zf - S.zr) * sin(al) / L) / mx; if (abs(al) > 1.7) st = sign(al); /* depressa, o carro foge de frente: numa curva comprida é preciso virar mais do que a geometria pede */ if (sp > 14) st += 0.0055 * P.k[P.i_(w.i + round(sp * 0.25 / D))] * sp * sp * min(1, (sp - 14) / 10) / mx; st -= clamp(v.body.angvel().y * 0.06, -0.3, 0.3);
    if (sp > 5) { const be = atan2(v.vel.x * v.fwd.z - v.vel.z * v.fwd.x, sp); st += clamp(be, -0.4, 0.4) * 0.6 / mx; } return clamp(st, -1, 1);
  }
  larga() { }
  poeNaLinha() { situa(this.P, this, this.v.pos.x, this.v.pos.z); }
  update(dt) {
    if (this.sombra && this.sombra.guia(this, dt)) return; const v = this.v, c = v.ctl, g = this.g, S = v.S, P = this.P, sp = v.fwdSpeed; c.nitro = false; if (v.dead) { c.throttle = 0; c.brake = 0.3; return; } const w = mede(P, this, v.pos.x, v.pos.z);
    if (this.para) { c.throttle = 0; c.steer = 0; c.brake = sp > 1.4 ? 0.85 : 0; c.hand = sp > 1.4 ? 0 : 1; return; } c.hand = 0;
    /* a que velocidade se pode ir aqui e já a seguir */
    if ((this.te -= dt) < 0) { this.te = rnd(0.6, 1.4) * this.o.falha; this.err = rnd(0.9, 1.5); } if (this.err > 0) this.err -= dt; const molha = 1 - 0.16 * g.sky.wet, k = this.o.arte * this.pega * molha * (this.err > 0 ? 1.13 : 1); let vt = 90; const a0 = sp * 0.1 / D, a1 = sp * 0.42 / D + 1; for (let j = Math.floor(a0); j <= a1; j++) { const u = P.v[P.i_(w.i + j)] * k; vt = min(vt, this.asa ? u / sqrt(1 - min(0.5, this.asa * u * u)) : u); } if (abs(w.lado - this.lado) > 1.2 && vt < 40) vt *= 0.94;
    if (this.solta > 0) { this.solta -= dt; vt = min(vt, this.freio ?? 9); } vt = min(vt * (this.fio > 1 ? 1 + (this.fio - 1) * 0.35 : this.fio), this.limite ?? 99);
    /* quem vai à frente: passa-se por onde houver mais rua */
    const fx = v.fwd.x, fz = v.fwd.z, x0 = v.pos.x, z0 = v.pos.z, look = 7 + sp * 1.15, lc = (P.x[w.i] - P.cx[w.i]) * P.tz[w.i] - (P.z[w.i] - P.cz[w.i]) * P.tx[w.i], hi = max(0.2, P.w[w.i] + 0.5 - lc), lo = min(-0.2, -P.w[w.i] - 0.5 - lc); let o = null, bd = 1e9, bl = 0;
    const ve = (u, x, z, vx, vz, W) => { const dx = x - x0, dz = z - z0, a = dx * fx + dz * fz; if (a > look || a < -3.4 || a > bd) return; const l = dx * fz - dz * fx; if (abs(l) > S.W / 2 + W + (u === this.passo ? 2.4 : 0.8) || a < 2 && abs(l) < 0.6) return; const va = vx * fx + vz * fz; if (a > 5 && va > sp + 1) return; o = u; bd = a; bl = l; this.vo = va; this.Wo = W; };
    for (const u of g.vehicles) if (u !== v && !u.boat && abs(u.pos.x - x0) < 60 && abs(u.pos.z - z0) < 60) { const al = abs(u.fwd.x * fx + u.fwd.z * fz); ve(u, u.pos.x, u.pos.z, u.vel.x, u.vel.z, (u.S.W * al + u.S.L * sqrt(max(0, 1 - al * al))) / 2); } for (const u of this.T.fluxo.L) if (abs(u.p.x - x0) < 60 && abs(u.p.z - z0) < 60) { const al = abs(u.hx * fx + u.hz * fz); ve(u, u.p.x, u.p.z, u.hx * u.sp, u.hz * u.sp, (u.S.W * al + u.S.L * sqrt(max(0, 1 - al * al))) / 2); }
    for (const e of g.peds.list) if (e.pos && abs(e.pos.x - x0) < 40 && abs(e.pos.z - z0) < 40 && !e.sala && abs(e.pos.y - v.pos.y) < 4) { const i = onde(P, e.pos.x, e.pos.z, w.i, this.qp ||= {}, 16).i; if (hypot(e.pos.x - P.cx[i], e.pos.z - P.cz[i]) < P.w[i] + 0.8) ve(e, e.pos.x, e.pos.z, 0, 0, 0.7); }
    { const J = g.player; if (!J.car && J.pos && abs(J.pos.x - x0) < 40 && abs(J.pos.z - z0) < 40 && abs(J.pos.y - v.pos.y) < 4) ve(J, J.pos.x, J.pos.z, 0, 0, 0.9); /* quem caiu na pista */ }
    let quer = clamp(this.manha, lo, hi); if (o) { const la = w.lado + bl, cl = S.W / 2 + this.Wo + 0.55 + (o.driver === 'player' ? 0.35 * (1 - this.o.gana) : 0), A = la + cl, B = la - cl, ca = A > hi ? 99 : abs(A - w.lado) - (this.passo === o && this.por > 0 ? 2.5 : 0), cb = B < lo ? 99 : abs(B - w.lado) - (this.passo === o && this.por < 0 ? 2.5 : 0); if (min(ca, cb) < 90) { this.por = ca < cb ? 1 : -1; quer = ca < cb ? A : B; if (bd > 2 && abs(bl) < S.W / 2 + this.Wo + 0.1) vt = min(vt, max(this.vo + 2.5 + bd * 0.9, 5)); } else if (bd > 0) vt = min(vt, max(this.vo + (bd - S.L * 0.5 - 3) * 0.9, 3.5)); this.passo = o; } else this.passo = null;
    const r = (o ? 4.2 : 1.7) * dt * min(1, sp / 7); this.lado += clamp(quer - this.lado, -r, r);
    /* volante: aponta a um ponto da linha mais à frente quanto mais depressa se vai */
    const A = ponto(P, w.s + 4.2 + sp * 0.4, this.lado, this.q), dx = A.x - x0, dz = A.z - z0, lx = dx * fz - dz * fx, lz = dx * fx + dz * fz, L = hypot(dx, dz) || 1, al = atan2(lx, lz);
    if (this.tras_ > 0) { this.tras_ -= dt; c.throttle = 0; c.brake = 0.75; c.steer = -sign(al || 1) * 0.9; return; } c.steer = this.vira(al, L, sp, w);
    this.vt = vt; const er = vt - sp; c.throttle = er > 0 ? clamp(er * 0.7, 0, 1) : 0; c.brake = er < -0.4 && sp > 0.4 ? clamp(-er * 0.34, 0, 1) : 0; if (abs(al) > 0.5) c.throttle = min(c.throttle, 0.45); let sr = 0; for (const q of v.wheels) if (q.driven) sr = max(sr, abs(q.sr)); if (sr > 1.2 && sp > 4) c.throttle *= this.recta ? 0.9 : 0.55;
    if (this.arranque > 0) { this.arranque -= dt; c.throttle = min(c.throttle, 0.75); }
    /* nitro: só numa recta comprida, e quem vem atrás gasta-o primeiro */
    let recta = true; for (let j = 0; j < 22; j += 3) if (P.v[P.i_(w.i + j)] * k < sp + 7) { recta = false; break; } if (recta && !o && v.nitro > (this.usa ? 0.05 : 1.05 - this.o.nitro * 0.6 - (this.fio > 1 ? 0.25 : 0))) { c.nitro = c.throttle > 0.6; this.usa = c.nitro; } else this.usa = false;
    /* preso ou virado: recua; se não der, volta à linha */
    if (abs(sp) < 1 && vt > 2) { this.preso += dt; if (this.preso > 1.2 && !this.recuou) { this.recuou = 1; this.tras_ = rnd(0.8, 1.4); } } else if (sp > 4) { this.preso = 0; this.recuou = 0; } if (this.preso > 4.2 || v.up.y < 0.2 && (this.virado = (this.virado || 0) + dt) > 2 || w.d > 22) this.volta_();
  }
  volta_() { const v = this.v, p = ponto(this.P, this.w.s + 3, clamp(this.lado, -2, 2)); for (const u of this.g.vehicles) if (u !== v && hypot(u.pos.x - p.x, u.pos.z - p.z) < 6) return; v.repair(); v.teleport(p.x, this.P.y[p.i] + 0.15, p.z, p.yaw); this.preso = this.recuou = this.virado = 0; }
}
