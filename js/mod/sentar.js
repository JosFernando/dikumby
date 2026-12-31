// Sentar, deitar e dormir: em bancos, cadeiras, sofás, camas, muros, canteiros e degraus, na rua ou dentro de casa, nas toalhas da praia e no chão.
// Quem pára virado para um assento vê «E Sentar»; sentado, «G Deitar» se lá couber ao comprido; deitado, «G Dormir». Em «Falar» (V) há «Sentar» e «Deitar», que servem em qualquer lado. Andar levanta.
//   aqui()  senta-se no que houver mais perto, ou no chão      deitar()  o mesmo, mas deitado      cod  o que se diz aos outros (assento.js)
// Progresso, de 0 a 1: k sentado, v já ao comprido em cima do assento, u deitado, r virado de lado, a dormir. alvo: 0 de pé, 1 sentado, 2 deitado, 3 a dormir
import { Guia } from '../gente/guia.js';
import { ANCA, acomoda, raiz, diz } from '../gente/assento.js';
import { levantado } from '../gente/deitado.js';
import { noTerreno, noAssento, ladeira } from '../gente/leito.js';
import { duraHora } from '../horas.js';
import { ALTO } from '../interior.js';
import { paraCabeca } from '../casas/fofos.js';
import { G as FG } from '../physics.js';
import { clamp, damp, dampAngle, lerp, smooth, wrapAngle, fmtKz } from '../util.js';
const { sin, cos, atan2, hypot, abs, min, max, PI, round, random } = Math, pick = L => L[Math.floor(random() * L.length)];
// Bancos e cadeiras soltos da rua: altura, onde fica a anca, onde ficam os pés, e meia largura do banco
const MOVEIS = { bench: { h: 0.48, z: -0.06, pe: 0.5, u: 0.62 }, chair: { h: 0.44, z: -0.03, pe: 0.46, u: 0 } };

export default class Sentar {
  constructor(g) { this.g = g; this.n = g.n; this.G = new Guia(g); this.t = this.par = 0; this.q = this.s = this.L = null; this.k = this.v = this.u = this.r = 0; this.alvo = 1; this.f = dt => this.passo(dt); this.vago = (x, z, y) => this.livre(x, z, y); }
  get cod() { const q = this.q; return !q || this.fase === 'vai' || this.fase === 'sai' || this.fase === 'fora' ? 0 : diz(this.A, this.L && this.k >= 1 ? this.alvo : 1); }
  get dorme() { return !!this.q && this.alvo === 3 && this.r >= 1; }
  // ---------- Onde ----------
  livre(x, z, y) { const g = this.g; for (const e of g.peds.emRedor(x, z, 0.62, this.E ||= [])) if (abs(e.pos.y - y) < 1.2) return false; if (g.rede.on) for (const a of g.rede.amigos.values()) if (hypot(a.pos.x - x, a.pos.z - z) < 0.5 && abs(a.pos.y - y) < 1.2) return false; return true; }
  acha(largo) { return this.toalha(largo) || this.movel(largo) || this.sala(largo) || this.muro(largo); }
  // Toalhas estendidas na areia (js/toalhas.js): [x, y, z, yaw], com os pés para onde aponta o yaw
  toalha(largo) {
    const g = this.g, P = g.player.pos; if (g.n.dentro) return null; let mel = null, md = largo ? 1.7 : 1.2; for (const t of g.city.toalhas || []) { const x = P.x - t[0], z = P.z - t[2]; if (abs(x) > 2.6 || abs(z) > 2.6 || abs(P.y - t[1]) > 0.7) continue; const s = sin(t[3]), c = cos(t[3]), w = x * s + z * c, d = hypot(x - s * clamp(w, -0.7, 0.7), z - c * clamp(w, -0.7, 0.7)); if (d < md && this.livre(t[0], t[2], P.y) && this.livre(t[0] - s * 0.6, t[2] - c * 0.6, P.y)) { md = d; mel = t; } }
    if (!mel) return null; const [x, y, z, yaw] = mel, l = ladeira(g, x, y, z, yaw); return l ? { x, z, y, h: 0, yaw, px: x, pz: z, chao: true, vira: true, toalha: true, L: { x, z, H: 0, yaw, lado: random() < 0.5 ? 1 : -1, pes: 0.87, ...l } } : null;
  }
  movel(largo) {
    const g = this.g, P = g.player.pos; if (g.n.dentro) return null; let mel = null, md = largo ? 1.9 : 1.15;
    for (const k in MOVEIS) for (const o of g.props.types[k]?.items || []) {
      if (o.presa) continue; const x = P.x - o.pos.x, z = P.z - o.pos.z; if (abs(x) > 2.6 || abs(z) > 2.6 || abs(o.pos.y - P.y) > 0.5) continue; const m = o.mat, M = MOVEIS[k]; if (m[5] < 0.97) continue; const v = o.fixed ? null : o.body.linvel(); if (v && abs(v.x) + abs(v.y) + abs(v.z) > 0.25) continue;
      const yaw = atan2(m[8], m[10]), s = sin(yaw), c = cos(yaw), a = x * c - z * s, b = x * s + z * c, em = (u, w) => [o.pos.x + u * c + w * s, o.pos.z - u * s + w * c]; if (b < 0.02) continue; // por trás há o encosto
      const d = hypot(a - clamp(a, -M.u, M.u), max(0, b - 0.27)); if (d > md) continue; for (const u of M.u ? [clamp(a, -M.u, M.u), 0, -0.6, 0.6] : [0]) { const [sx, sz] = em(u, M.z); if (!this.livre(sx, sz, P.y)) continue; const [px, pz] = em(u, M.pe); mel = { x: sx, z: sz, y: o.pos.y - 0.02, h: M.h, yaw, px, pz, o: o.fixed ? null : o, banco: M.u ? u || 1e-6 : 0 }; md = d; break; }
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
  pode() { const g = this.g, p = g.player; return this.n.livre() && !this.q && !p.guia && !p.colo && p.grounded && !p.agarrado && !g.cable && !(p.rolaT > 0); }
  // No chão, aqui mesmo
  terra(x, z, yaw, L) { const P = this.g.player.pos; return { x, z, y: L ? P.y : this.chao(P), h: 0, yaw, px: x, pz: z, chao: true, vira: !!L, L }; }
  aqui() { if (this.q) { if (this.alvo > 1) this.senta1(); else this.levanta(); return true; } if (!this.pode()) return false; const s = this.acha(true); if (s) this.senta(s); else { const P = this.g.player.pos; this.senta(this.terra(P.x, P.z, this.g.player.yaw)); } return true; }
  // Deitar já, de onde se estiver: no assento mais perto onde se caiba ao comprido, ou no chão. Devolve falso e deixa em «nega» a razão
  deitar() {
    this.nega = ''; if (this.q) return this.alvo > 1 || this.fase === 'vai' || this.deita(); if (!this.pode()) { this.nega = 'Agora não dá para te deitares'; return false; }
    const s = this.acha(true), P = this.g.player.pos, L = s && (s.L || this.leito(s)); if (L && typeof L === 'object') { s.L = L; this.senta(s, 2); return true; }
    const y = this.chao(P), K = noTerreno(this.g, P.x, y, P.z, this.g.player.yaw, this.vago); if (typeof K === 'string') { this.nega = K; return false; } this.senta({ ...this.terra(K.x, K.z, K.yaw, K), y }, 2); return true;
  }
  leito(q) { return q.chao ? noTerreno(this.g, q.x, q.y, q.z, q.yaw, this.vago) : noAssento(this.g, q, this.vago, this.sem < 0.5 ? 1 : -1); }
  senta(q, alvo = 1) {
    const g = this.g, p = g.player, G = this.G; this.q = q; this.T = 0; this.k = this.v = this.u = this.r = 0; this.fase = 'vai'; this.s = null; this.sem = random(); this.alvo = alvo; this.pressa = 0; this.L = null; this.A = { chao: !!q.chao, h: q.h }; if (alvo > 1) this.n.m.armas?.escolhe('maos', true); if (q.L) this.poeLeito(q.L); G.liga(); G.fixo = q.y; G.senta = G.alto = G.pose = 0; G.apos = (b, dt) => this.corpo(b, dt); p.guia = this.f; p.preso = false; p.sentado = true; this.ux = undefined; if (q.o) q.o.body.setBodyType(1, true); /* a cadeira não foge enquanto lá se está */ G.vai(q.px, q.pz, undefined, 1.9); this.t0 = g.time;
  }
  // Onde se vai ficar deitado. No chão, quem já está virado para o sítio certo não precisa de dar a volta
  poeLeito(L) { const q = this.q; this.L = L; this.cl = 0; this.mexeu = false; Object.assign(this.A, { H: L.H, lado: L.lado, estreito: L.estreito, pes: L.pes, alm: L.alm, pl: L.pl, dy: L.dy }); const d = abs(wrapAngle(L.yaw - q.yaw)); this.tv = q.chao ? (d < 0.06 && hypot(L.x - q.x, L.z - q.z) < 0.03 ? 0.01 : 0.35 + d * 0.5) : 1.1; }
  deita() { const L = this.leito(this.q); if (!L || typeof L === 'string') { this.nega = L || 'Aqui não cabes ao comprido'; return false; } this.poeLeito(L); this.n.m.armas?.escolhe('maos', true); this.alvo = 2; this.T = 0; return true; }
  senta1() { this.alvo = 1; this.T = 0; }
  passo(dt) {
    const g = this.g, p = g.player, G = this.G, q = this.q, L = this.L; if (!q) return; if (this.ux !== undefined && hypot(p.pos.x - this.ux, p.pos.z - this.uz) > 0.7) { this.fecha(true); return; } /* alguém pôs o jogador noutro sítio */ this.T += dt;
    if (this.fase === 'vai') { if (G.la || this.T > 3) { G.yaw = q.yaw; if (abs(sin((p.yaw - q.yaw) / 2)) < 0.12 || this.T > 4.2 || (q.chao && !q.vira)) { this.fase = 'desce'; this.T = 0; } } }
    else if (this.fase === 'desce') { this.k = min(1, this.k + dt / (q.chao ? 0.9 : 0.75)); if (this.k >= 1) { this.fase = 'la'; this.T = 0; if (!L && this.alvo < 2) { const l = this.leito(q); this.cabe = !!l && typeof l === 'object'; } else this.cabe = true; } }
    else if (this.fase === 'la') this.muda(dt);
    else if (this.fase === 'sai') { this.k = max(0, this.k - dt * (1 + this.pressa) / (q.chao ? 0.75 : 0.55)); if (this.k <= 0) { const f = q.s?.livreEm(q.px - q.s.O.x, q.pz - q.s.O.z); /* entre o sofá e a mesa não se cabe: dá mais um passo */ if (!f || hypot(f[0] + q.s.O.x - q.px, f[1] + q.s.O.z - q.pz) < 0.06) { this.fecha(); return; } this.fase = 'fora'; this.T = 0; G.vai(f[0] + q.s.O.x, f[1] + q.s.O.z, undefined, 1.9); } }
    else if (this.fase === 'fora' && (G.la || this.T > 2)) { this.fecha(); return; }
    if (this.fase !== 'vai' && this.fase !== 'fora') {
      const u = smooth(0, 1, this.k), sai = this.fase === 'sai', x0 = sai ? q.fx ?? q.px : q.px, z0 = sai ? q.fz ?? q.pz : q.pz; let x = lerp(x0, q.x, u), z = lerp(z0, q.z, u), yaw = q.yaw;
      if (L && this.v > 0) { const w = smooth(q.chao ? 0 : 0.12, 1, this.v); x = lerp(x, L.x, w); z = lerp(z, L.z, w); yaw += wrapAngle(L.yaw - q.yaw) * w; } G.cola(x, z, yaw, 0); G.alto = raiz(this.A, u, this.v); this.almofada(this.v);
    } G.passo(dt); this.ux = p.pos.x; this.uz = p.pos.z; p.olhos = this.v > 0 ? lerp(1.12, (this.A.H || 0) + 0.52, smooth(0, 1, max(this.u, this.v * 0.25))) : undefined;
    if (this.fase === 'la') { const m = this.u > 0.9 ? 2 : 1; p.stam = min(1, p.stam + dt / 3 * m); p.regen -= dt * 2 * m; if (L && this.alvo > 1) this.vista(dt); if (this.dorme) this.sono(dt); } // quem se senta recupera mais depressa, e quem se deita ainda mais
  }
  // Com o rato quieto, a câmara vem mostrar quem se deita: dos pés para a cabeça, um pouco de lado, do lado com mais espaço. Quem lhe mexer fica com ela, até adormecer
  vista(dt) {
    const g = this.g, C = g.player.cam, L = this.L, q = this.q; if (C.trava || C.mode === 2 || g.menuOpen) return; if (C.idle < dt * 1.5) this.mexeu = true; if (this.mexeu && !(this.alvo > 2 && C.idle > 2.5)) return;
    if (!this.cl) { let m = -1; const f = L.estreito ? wrapAngle(q.yaw - L.yaw) : 0; for (const s of [1, -1]) { const a = L.yaw + s * 0.95, h = g.phys.cast(L.x, q.y + (L.H || 0) + 0.6, L.z, sin(a), 0.35, cos(a), 3.4, FG.RAY_STATIC), d = (h ? h.timeOfImpact : 3.4) + (f * s > 0 ? 2 : 0) + (wrapAngle(C.yaw + PI - L.yaw) * s > 0 ? 0.3 : 0); if (d > m) { m = d; this.cl = s; } } }
    C.yaw = dampAngle(C.yaw, L.yaw + PI + this.cl * (this.alvo > 2 ? 1 + sin(this.ts * 0.25) * 0.45 : 0.95), 1.3, dt); C.pitch = damp(C.pitch, 0.36, 1.2, dt);
  }
  // De sentado a deitado e de deitado a dormir, e tudo ao contrário. A sair, sobrepõem-se: vira-se, senta-se e põe-se de pé de seguida
  muda(dt) {
    const a = this.L ? this.alvo : min(this.alvo, 1), f = 1 + this.pressa; if (a > 1) { if (this.v < 1) this.v = min(1, this.v + dt / this.tv); else if (this.u < 1) this.u = min(1, this.u + dt / 1.9); this.r = clamp(this.r + (a > 2 && this.u >= 1 ? dt / 1.35 : -dt / 1.1), 0, 1); return; }
    this.r = max(0, this.r - dt * f / 0.7); if (this.r < 0.55) this.u = max(0, this.u - dt * f / 1.2); if (this.u < 0.05) this.v = max(0, this.v - dt * f / max(0.3, this.tv * 0.8 || 0)); if (!a && !this.u && !this.v) { this.fase = 'sai'; this.T = 0; }
  }
  almofada(w) { const L = this.L, s = this.q?.s; if (L?.sofa?.alm && s) paraCabeca(L.sofa.alm, L.x - s.O.x, L.H, L.z - s.O.z, L.yaw, w); }
  corpo(b) {
    const q = this.q; if (!q || this.fase === 'vai' || this.fase === 'fora') return; const k = smooth(0, 1, this.k); acomoda(b, this.A, k, this.v, this.u, this.r, this.g.time, this.sem, this.sem < 0.4 && this.alvo < 2 && !this.L ? 0.3 : 0.7); if (!this.u && this.du) levantado(b); this.du = this.u > 0;
    const d = sin(this.k * PI) * (this.fase === 'la' ? 0 : 0.42); if (d > 0.01) { b.bones[1].rotation.x += d * 0.6; b.bones[2].rotation.x += d * 0.4; b.bones[4].rotation.x -= d * 0.7; } /* o peito vai à frente a sentar e a levantar */
  }
  levanta() { if (!this.q || this.fase === 'sai' || this.fase === 'fora') return; if (this.fase === 'vai') { this.fecha(); return; } if (this.alvo === 3) this.acorda(); this.alvo = 0; if (this.fase === 'desce') this.fase = 'sai'; this.T = 0; }
  // Põe-se de pé onde ficaram os pés. «solto»: outra coisa tomou conta do corpo, e não se lhe mexe
  fecha(solto) { const p = this.g.player, q = this.q, G = this.G; if (!q) return; if (this.du) levantado(p.b); this.du = false; this.almofada(0); this.q = this.L = null; this.fase = ''; this.k = this.v = this.u = this.r = 0; this.alvo = 1; p.sentado = false; p.olhos = undefined; if (q.o && !q.o.broken) q.o.body.setBodyType(0, true); G.alto = 0; G.apos = null; G.fixo = undefined; if (solto) { G.on = false; if (p.guia === this.f) p.guia = null; return; } G.larga(); this.par = -0.6; }

  // ---------- Dormir ----------
  // Só: vira-se de lado e as horas correm à vista, até de manhã ou até alguém o acordar. Nas cidades online a hora é de todos: o corpo descansa mais depressa e mais nada
  get minha() { const c = this.n.m.casas; return !!c?.aqui && c.tem(c.aqui); }
  naoDorme() { const g = this.g, n = this.n; return g.police.level ? 'Com a polícia atrás ninguém dorme' : g.missions.run || g.missions.taxi || n.act ? 'Acaba primeiro o que tens em mãos' : n.dentro && !this.minha ? 'Nesta casa não te deixam dormir' : !n.dentro && g.sky.rain > 0.35 && !this.g.phys.cast(g.player.pos.x, g.player.pos.y + 1, g.player.pos.z, 0, 1, 0, 9, FG.RAY_STATIC) ? 'Com esta chuva ninguém prega olho' : ''; }
  dormir() {
    const g = this.g, m = this.naoDorme(); if (m) { g.hud.toast(m, 'alerta'); return false; } if (this.L?.cama && this.minha) { this.n.m.casas.dorme(); return true; } const h = g.sky.hour, S = g.sky;
    this.alvo = 3; this.T = this.h = this.ts = 0; this.vida = this.hp = g.player.health; this.so = !(S.comum && !S.propria) && !S.presa && !(g.rede.on && g.rede.gente().length); this.ate = h >= 18.5 || h < 4 ? (30 - h) % 24 : 3; this.noite = h >= 20 || h < 4; return true;
  }
  sono(dt) {
    const g = this.g, p = g.player, S = g.sky; this.ts += dt; const d = this.so ? dt / 0.9 * smooth(0, 1.5, this.ts) : dt * 0.35; if (this.so) { S.hour = (S.hour + d) % 24; S.envT += dt * 3; } this.h += d;
    if (p.health < this.hp - 0.5 || g.police.level) { this.acorda(true); this.alvo = 0; this.pressa = 1; return; } p.health = max(p.health, min(100, this.vida + min(60, this.h * 8))); this.hp = p.health;
    if (this.so ? this.h >= this.ate : this.h >= 8 && !this.disse) { if (this.so) { this.acorda(); this.alvo = 2; this.T = 0; } else { this.disse = true; g.hud.toast('Corpo descansado: mais vida e mais fôlego', 'bom'); } }
  }
  acorda(susto) {
    const g = this.g, p = g.player, n = this.n, h = this.h; this.disse = false; this.h = 0; if (!(h > 0.4)) return; p.stam = 1; p.energia = max(p.energia || 0, min(60, h * 8)); if (h > 4) g.stats.noites = (g.stats.noites || 0) + 1; if (susto) return;
    let t = h > 4 ? 'Corpo descansado: mais vida e mais fôlego' : 'Uma soneca faz milagres', k = 'bom'; /* de noite, ao relento, nem toda a gente que passa é de confiança */ if (this.so && this.noite && !n.dentro && h > 2.5 && p.money > 800 && random() < 0.16) { if (g.dogs?.meu) t = 'O teu cão não deixou ninguém chegar perto'; else { const v = round(min(1200, p.money * (0.03 + random() * 0.04)) / 10) * 10; p.money -= v; t = pick([`Acordaste mais leve: levaram-te ${fmtKz(v)} do bolso`, `Alguém passou por aqui: faltam-te ${fmtKz(v)}`]); k = 'alerta'; } }
    if (this.so) g.hud.banner(g.sky.clock, t, k); else g.hud.toast(t, k); g.save(); n.avisa('dormiu', n.dentro?.id || 'rua', h);
  }
  // Uma acção com tecla para quem já está sentado: no computador o aviso sai ao fim de uns segundos, mas a tecla continua a servir
  tecla(id, txt, k = 'E') { const n = this.n, I = this.g.input, c = 'Key' + k; if (I.touch.on || this.T < 5) return n.accao(id, txt, { d: 4, tecla: k }); if (!I.hit[c] || n.falando || n.venc[k]) return false; I.hit[c] = 0; return true; }
  update(dt) {
    const g = this.g, n = this.n, p = g.player, I = g.input;
    if (this.q) {
      if (p.guia !== this.f || g.dying || g.cut || p.st !== 'foot' || p.car || p.agarrado) { this.fecha(true); return; } if (this.fase === 'sai' || this.fase === 'fora' || g.menuOpen || g.paused) return; const anda = hypot(I.moveX, I.moveY) > 0.3;
      if (this.fase === 'vai' ? this.T > 0.4 && anda : anda || I.hit.Space) { I.hit.Space = 0; if (this.alvo) this.levanta(); return; }
      if (this.fase !== 'la' || !this.alvo) return; const a = this.alvo;
      if (a === 3) { if (this.tecla('acordar', 'Acordar')) { this.acorda(); this.alvo = 2; this.T = 0; } }
      else if (a === 2) { if (this.tecla('levantar', 'Levantar')) this.levanta(); else if (this.u > 0.85 && this.tecla('dormir', 'Dormir', 'G')) this.dormir(); }
      else if (!this.u && !this.v) { if (this.tecla('levantar', 'Levantar')) this.levanta(); else if (this.cabe && this.tecla('deitar', 'Deitar', 'G') && !this.deita()) g.hud.toast(this.nega, 'alerta'); }
      return;
    }
    if (g.state !== 'play' || p.speed > 0.15 || n.act || g.police.level || !this.pode()) { this.par = min(this.par, 0); this.s = null; return; } this.par += dt; if (this.par < 0.35) return; if ((this.t -= dt) <= 0) { this.t = 0.3; this.s = this.acha(false); }
    const s = this.s; if (s && n.accao('sentar', s.toalha ? 'Deitar' : 'Sentar', { d: 3.4 })) this.senta(s, s.toalha ? 2 : 1);
  }
}
