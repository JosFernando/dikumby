// Sentar: em bancos, cadeiras, muros, canteiros e degraus, na rua ou dentro de casa, e no chão onde não houver nada.
// Quem pára virado para um assento vê «E Sentar». Em «Falar» (V) há «Sentar», que serve em qualquer lado. Andar levanta.
//   aqui()  senta-se no que houver mais perto, ou no chão      cod  o que se diz aos outros (centímetros que o corpo desceu; 99 = chão)
import { Guia } from '../gente/guia.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { sentado, ANCA, CHAO } from '../gente/assento.js';
import { ALTO } from '../interior.js';
import { G as FG } from '../physics.js';
import { damp, clamp, lerp, smooth } from '../util.js';
const { sin, cos, atan2, hypot, abs, min, max, PI, round, random } = Math;
// Bancos e cadeiras soltos da rua: altura, onde fica a anca, onde ficam os pés, e meia largura do banco
const MOVEIS = { bench: { h: 0.48, z: -0.06, pe: 0.5, u: 0.62 }, chair: { h: 0.44, z: -0.03, pe: 0.46, u: 0 } };

export default class Sentar {
  constructor(g) { this.g = g; this.n = g.n; this.G = new Guia(g); this.t = this.par = 0; this.q = this.s = null; this.f = dt => this.passo(dt); }
  get cod() { const q = this.q; return !q || this.fase === 'vai' || this.fase === 'sai' || this.fase === 'fora' ? 0 : q.chao ? CHAO : clamp(round((ANCA - q.h) * 100), 1, 80); }
  // ---------- Onde ----------
  livre(x, z, y) { const g = this.g; for (const e of g.peds.emRedor(x, z, 0.62, this.L ||= [])) if (abs(e.pos.y - y) < 1.2) return false; if (g.rede.on) for (const a of g.rede.amigos.values()) if (hypot(a.pos.x - x, a.pos.z - z) < 0.5 && abs(a.pos.y - y) < 1.2) return false; return true; }
  acha(largo) { return this.movel(largo) || this.sala(largo) || this.muro(largo); }
  movel(largo) {
    const g = this.g, P = g.player.pos; if (g.n.dentro) return null; let mel = null, md = largo ? 1.9 : 1.15;
    for (const k in MOVEIS) for (const o of g.props.types[k]?.items || []) {
      const x = P.x - o.pos.x, z = P.z - o.pos.z; if (abs(x) > 2.6 || abs(z) > 2.6 || abs(o.pos.y - P.y) > 0.5) continue; const m = o.mat, M = MOVEIS[k]; if (m[5] < 0.97) continue; const v = o.fixed ? null : o.body.linvel(); if (v && abs(v.x) + abs(v.y) + abs(v.z) > 0.25) continue;
      const yaw = atan2(m[8], m[10]), s = sin(yaw), c = cos(yaw), a = x * c - z * s, b = x * s + z * c, em = (u, w) => [o.pos.x + u * c + w * s, o.pos.z - u * s + w * c]; if (b < 0.02) continue; // por trás há o encosto
      const d = hypot(a - clamp(a, -M.u, M.u), max(0, b - 0.27)); if (d > md) continue; for (const u of M.u ? [clamp(a, -M.u, M.u), 0, -0.6, 0.6] : [0]) { const [sx, sz] = em(u, M.z); if (!this.livre(sx, sz, P.y)) continue; const [px, pz] = em(u, M.pe); mel = { x: sx, z: sz, y: o.pos.y - 0.02, h: M.h, yaw, px, pz, o: o.fixed ? null : o }; md = d; break; }
    }
    if (mel) { const h = g.phys.cast(mel.px, mel.y + 1, mel.pz, 0, -1, 0, 1.6); if (h) { const y = mel.y + 1 - h.timeOfImpact; if (abs(y - mel.y) < 0.3) { mel.h += mel.y - y; mel.y = y; } } } return mel;
  }
  // Dentro de casa: sofás, cadeiras e camas que a sala anotou (k.assentos: [x, z, yaw, altura, estrado]). Chega-se de frente se houver espaço; senão de lado ou por trás
  sala(largo) {
    const p = this.g.player, s = this.n.dentro, L = s?.k?.assentos; if (!L?.length) return null; const a = p.pos.x - s.O.x, b = p.pos.z - s.O.z; let mel = null, md = largo ? 1.7 : 1.05;
    for (const [x, z, yaw, h, y0 = 0] of L) {
      const dx = x - a, dz = z - b, l = hypot(dx, dz), y = ALTO + y0; if (l > md + 0.5 || abs(y - p.pos.y) > 0.14 || !largo && l > 0.45 && (dx * sin(p.yaw) + dz * cos(p.yaw)) / l < 0.25 || !this.livre(x + s.O.x, z + s.O.z, y)) continue;
      const S = sin(yaw), C = cos(yaw), k = dz * S - dx * C < 0 ? -1 : 1; let q = null; for (const [u, w, D, r] of [[0, 1, [0.46, 0.6, 0.75, 0.92], 0.2], [k, 0.16, [0.5, 0.65, 0.8, 1], 0.26], [-k, 0.16, [0.5, 0.65, 0.8, 1], 0.26], [0, -1, [0.55, 0.7, 0.85], 0.26]]) { for (const d of D) { const X = x + (u * C + w * S) * d, Z = z + (w * C - u * S) * d; if (s.vago(X, Z, r)) { q = [X, Z]; break; } } if (q) break; } if (!q) continue;
      const d = min(hypot(q[0] - a, q[1] - b), l); if (d < md) { md = d; mel = { x: x + s.O.x, z: z + s.O.z, y, h, yaw, px: q[0] + s.O.x, pz: q[1] + s.O.z, s }; }
    } return mel;
  }
  // Tudo o resto que é fixo: muros baixos, canteiros, degraus, blocos. Mede-se a altura, a borda, o fundo e a folga
  muro(largo) {
    if (this.n.dentro) return null; const g = this.g, p = g.player, P = p.pos, raio = (x, y, z, dx, dy, dz, m, N) => g.phys.cast(x, y, z, dx, dy, dz, m, FG.RAY_STATIC, null, N), topo = (x, z) => { const h = raio(x, P.y + 1.2, z, 0, -1, 0, 1.75); return !h ? -9 : h.timeOfImpact < 0.01 ? 9 : 1.2 - h.timeOfImpact; };
    for (const a of largo ? [0, 0.5, -0.5, PI, 1.1, -1.1, 2.4, -2.4] : [0, 0.4, -0.4, PI]) {
      const s = sin(p.yaw + a), c = cos(p.yaw + a); let h = -9, d = 0; for (const r of largo ? [0.4, 0.6, 0.85, 1.1] : [0.38, 0.55, 0.75]) { const q = topo(P.x + s * r, P.z + c * r); if (q > 0.27 && q < 0.72) { h = q; d = r; break; } if (q >= 0.72) break; } if (h < 0) continue;
      const f = raio(P.x, P.y + h - 0.07, P.z, s, 0, c, d + 0.06, true); if (!f) continue; let nx = f.normal.x, nz = f.normal.z; const l = hypot(nx, nz); if (l < 0.8) continue; nx /= l; nz /= l; if (nx * s + nz * c > -0.45) continue;
      const ex = P.x + s * f.timeOfImpact, ez = P.z + c * f.timeOfImpact; let u = 0; const em = (a, v) => [ex - nx * v + nz * a, ez - nz * v - nx * a], igual = (a, v) => abs(topo(...em(a, v)) - h) < 0.045; if (!igual(0, 0.08)) continue;
      if (!igual(0.24, 0.08)) u = -0.2; else if (!igual(-0.24, 0.08)) u = 0.2; if (u && !(igual(u + 0.2, 0.08) && igual(u - 0.2, 0.08))) continue; if (!igual(u, 0.17)) continue; const fundo = igual(u, 0.34) ? 0.34 : 0.17;
      const F = em(u, -0.34), f0 = topo(...F), H = h - f0; if (f0 > 0.2 || f0 < -0.42 || H < 0.27 || H > 0.7) continue; const [x, z] = em(u, fundo > 0.2 ? 0.22 : 0.1), y = P.y + f0;
      if (raio(...[em(u, -0.03)].flatMap(q => [q[0], y + H * 0.6, q[1]]), nx, 0, nz, 0.42) || raio(x, y + H + 0.1, z, 0, 1, 0, 1.02) || !this.livre(x, z, y)) continue; const [px, pz] = em(u, -0.24); return { x, z, y, h: H, yaw: atan2(nx, nz), px, pz, fx: F[0] + nx * 0.08, fz: F[1] + nz * 0.08 };
    } return null;
  }
  // O chão debaixo de quem se senta: o ponto mais alto à volta (na beira de um passeio ninguém se enterra)
  chao(P) { let y = -1e9; for (const [a, b] of [[0, 0], [0.24, 0], [-0.24, 0], [0, 0.24], [0, -0.24]]) { const h = this.g.phys.cast(P.x + a, P.y + 0.9, P.z + b, 0, -1, 0, 1.5, FG.RAY_STATIC), q = h ? P.y + 0.9 - h.timeOfImpact : y; if (q < P.y + 0.06) y = max(y, q); } return y < -1e8 ? P.y : y; }
  // ---------- Sentar e levantar ----------
  pode() { const g = this.g, p = g.player; return this.n.livre() && !this.q && !p.guia && p.grounded && !p.agarrado && !g.cable && !(p.rolaT > 0); }
  aqui() { if (this.q) { this.levanta(); return true; } if (!this.pode()) return false; const s = this.acha(true); if (s) this.senta(s); else { const P = this.g.player.pos; this.senta({ x: P.x, z: P.z, y: this.chao(P), h: 0, yaw: this.g.player.yaw, px: P.x, pz: P.z, chao: true }); } return true; }
  senta(q) {
    const g = this.g, p = g.player, G = this.G; this.q = q; this.T = 0; this.k = 0; this.fase = 'vai'; this.s = null; this.sem = random(); G.liga(); G.fixo = q.y; G.senta = G.alto = G.pose = 0; G.apos = (b, dt) => this.corpo(b, dt); p.guia = this.f; p.preso = false; p.sentado = true; this.ux = undefined; if (q.o) q.o.body.setBodyType(1, true); /* a cadeira não foge enquanto lá se está */ G.vai(q.px, q.pz, undefined, 1.9); this.t0 = g.time;
  }
  passo(dt) {
    const g = this.g, p = g.player, G = this.G, q = this.q; if (!q) return; if (this.ux !== undefined && hypot(p.pos.x - this.ux, p.pos.z - this.uz) > 0.7) { this.fecha(true); return; } /* alguém pôs o jogador noutro sítio */ this.T += dt;
    if (this.fase === 'vai') { if (G.la || this.T > 3) { G.yaw = q.yaw; if (abs(sin((p.yaw - q.yaw) / 2)) < 0.12 || this.T > 4.2 || q.chao) { this.fase = 'desce'; this.T = 0; } } }
    else if (this.fase === 'desce') { this.k = min(1, this.k + dt / (q.chao ? 0.9 : 0.75)); if (this.k >= 1) { this.fase = 'la'; this.T = 0; } }
    else if (this.fase === 'sai') { this.k = max(0, this.k - dt / 0.55); if (this.k <= 0) { const f = q.s?.livreEm(q.px - q.s.O.x, q.pz - q.s.O.z); /* entre o sofá e a mesa não se cabe: dá mais um passo */ if (!f || hypot(f[0] + q.s.O.x - q.px, f[1] + q.s.O.z - q.pz) < 0.06) { this.fecha(); return; } this.fase = 'fora'; this.T = 0; G.vai(f[0] + q.s.O.x, f[1] + q.s.O.z, undefined, 1.9); } }
    else if (this.fase === 'fora' && (G.la || this.T > 2)) { this.fecha(); return; }
    if (this.fase !== 'vai' && this.fase !== 'fora') { const u = smooth(0, 1, this.k), sai = this.fase === 'sai', x0 = sai ? q.fx ?? q.px : q.px, z0 = sai ? q.fz ?? q.pz : q.pz; G.cola(lerp(x0, q.x, u), lerp(z0, q.z, u), q.yaw, 0); G.alto = q.chao ? 0 : -(ANCA - q.h) * u; } G.passo(dt); this.ux = p.pos.x; this.uz = p.pos.z;
    if (this.fase === 'la') { p.stam = min(1, p.stam + dt / 3); p.regen -= dt * 2; } // quem se senta recupera mais depressa
  }
  corpo(b, dt) { const q = this.q; if (!q || this.fase === 'vai' || this.fase === 'fora') return; const u = smooth(0, 1, this.k), t = this.g.time; if (q.chao) noCorpo(b, POSE.chao, u, t, this.sem < 0.4 ? 0.3 : 0.7); else sentado(b, (ANCA - q.h) * u, u, t, 0.3); const d = sin(this.k * PI) * (this.fase === 'la' ? 0 : 0.42); if (d > 0.01) { b.bones[1].rotation.x += d * 0.6; b.bones[2].rotation.x += d * 0.4; b.bones[4].rotation.x -= d * 0.7; } /* o peito vai à frente a sentar e a levantar */ }
  levanta() { if (!this.q || this.fase === 'sai' || this.fase === 'fora') return; if (this.fase === 'vai') { this.fecha(); return; } this.fase = 'sai'; this.T = 0; }
  // Põe-se de pé onde ficaram os pés. «solto»: outra coisa tomou conta do corpo, e não se lhe mexe
  fecha(solto) { const p = this.g.player, q = this.q, G = this.G; if (!q) return; this.q = null; this.fase = ''; p.sentado = false; if (q.o && !q.o.broken) q.o.body.setBodyType(0, true); G.alto = 0; G.apos = null; G.fixo = undefined; if (solto) { G.on = false; if (p.guia === this.f) p.guia = null; return; } G.larga(); this.par = -0.6; }
  update(dt) {
    const g = this.g, n = this.n, p = g.player, I = g.input;
    if (this.q) {
      if (p.guia !== this.f || g.dying || g.cut || p.st !== 'foot' || p.car || p.agarrado) { this.fecha(true); return; } if (this.fase === 'sai' || this.fase === 'fora' || g.menuOpen || g.paused) return;
      if (this.fase === 'vai' ? this.T > 0.4 && hypot(I.moveX, I.moveY) > 0.3 : hypot(I.moveX, I.moveY) > 0.3 || I.hit.Space) { I.hit.Space = 0; this.levanta(); return; }
      if (this.fase === 'la') { if (I.touch.on || this.T < 5) { if (n.accao('levantar', 'Levantar', { d: 4 })) this.levanta(); } else if (I.hit.KeyE && !n.falando) { I.hit.KeyE = 0; this.levanta(); } } return;
    }
    if (g.state !== 'play' || p.speed > 0.15 || n.act || g.police.level || !this.pode()) { this.par = min(this.par, 0); this.s = null; return; } this.par += dt; if (this.par < 0.35) return; if ((this.t -= dt) <= 0) { this.t = 0.3; this.s = this.acha(false); }
    if (this.s && n.accao('sentar', 'Sentar', { d: 3.4 })) this.senta(this.s);
  }
}
