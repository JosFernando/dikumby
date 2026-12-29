// Um carro ou uma pessoa da rua que toda a gente vê. Tem um dono: o jogador que o põe a andar. Nos outros ecrãs há uma sombra, com o mesmo corpo,
// que segue as notícias do dono. O corpo é sempre o mesmo objecto do jogo (Leve, Vehicle ou Peao): o que muda é quem manda nele.
//   o.j       a ficha, seja minha ou de outro          o.sombra (Leve, Peao) e v.ai.sombra (Vehicle)   a ficha, só enquanto o dono é outro
import * as THREE from 'three';
import { PESSOA, TRAVA, SIRENE, FIXO, SEM, CAIDO, COCORAS, TEM, preve } from './fio.js';
import { OBJECTOS } from '../gente/aderecos.js';
import { clamp, damp, dampAngle, lerp } from '../util.js';
const { sin, cos, atan2, hypot, exp, min, max, abs, sqrt } = Math, q1 = new THREE.Quaternion(), ZERO = { x: 0, y: 0, z: 0 }, LONGE = 3.2;

export class Ficha {
  constructor(K, tipo, uid, de) { this.K = K; this.g = K.g; this.tipo = tipo; this.uid = uid; this.de = de; this.ep = 1; this.vaga = -1; this.o = null; this.D = null; this.T = null; this.env = null; this.on = false; this.marca = 0; this.ouvi = 0; this.espera = 0; this.dado = 0; this.P = { x: 0, y: 0, z: 0 }; this.A = null; }
  get fixo() { return !!this.T && !!(this.T.fl & FIXO); }
  // Onde está agora, a contar pela última notícia do dono
  onde() { const T = this.T; return preve(T, clamp((this.K.agora() - T.t) / 1000, 0, LONGE), this.P); }
  // Chegou uma notícia. t: a que horas do meu relógio aconteceu
  novo(r, t) {
    const a = this.T; if (a && t < a.t - 5) return; r.t = t; this.T = r; this.ouvi = this.K.agora(); if (this.tipo === PESSOA || !this.o) return;
    /* dentro de um cruzamento, os meus carros dão-lhe a vez como a qualquer outro */ const o = this.o.ai || this.o, g = this.g, N = g.city.nodes[g.traffic.roads.nearest(r.x, r.z)]; if (N && !N.dead && abs(r.v) > 0.8 && hypot(N.x - r.x, N.z - r.z) < N.r + 1) { if (o.inside !== N.id) { o.inside = N.id; o.tin = g.time; o.vi = 0; } } else o.inside = undefined;
  }

  // ---------- Carro de longe ----------
  anda(c, dt) {
    const T = this.T; if (!T) return true; const P = this.onde(), p = c.p, x = P.x - p.x, y = P.y - p.y, z = P.z - p.z, D = x * x + z * z; if (D > 64 || !this.pos1) { this.pos1 = true; p.x = P.x; p.y = P.y; p.z = P.z; c.hx = T.sx; c.hz = T.sz; c.pit = T.pit; }
    else { const k = 1 - exp(-6 * dt), v = this.velho ? 0 : T.v * dt; p.x += T.sx * v + (x - T.sx * v) * k; p.y += T.pit * v + (y - T.pit * v) * k; p.z += T.sz * v + (z - T.sz * v) * k; const r = min(1, dt * 7); c.hx += (T.sx - c.hx) * r; c.hz += (T.sz - c.hz) * r; const h = hypot(c.hx, c.hz) || 1; c.hx /= h; c.hz /= h; c.pit += (T.pit - c.pit) * r; }
    const f = T.fl & 3; c.sp = c.vt = this.velho ? 0 : abs(T.v); c.dx = c.hx; c.dz = c.hz; c.dy = c.pit; c.pisca = f; c.tras = T.fl & TRAVA ? 1 : 0; c.sirene = !!(T.fl & SIRENE); c.stop = f === 3 && c.sp < 0.4 ? 3 : 0; c.preso = 0; c.pose(); return true;
  }
  // A notícia já é velha de mais para adivinhar
  get velho() { return this.K.agora() - this.T.t > LONGE * 1000; }

  // ---------- Carro completo ----------
  // Por fotograma. Falso quando alguém daqui se meteu com o carro: a partir daí é meu, e segue a vida que lhe derem
  guia(a, dt) {
    const v = a.v, T = this.T, g = this.g, c = v.ctl, S = v.S; if (!this.fixo && this.mexido(a, v) && this.K.reclama(this)) return false; if (!T) return true;
    const P = this.onde(), A = this.A ||= { p: new THREE.Vector3().copy(v.pos), q: new THREE.Quaternion().copy(v.quat), v: new THREE.Vector3() }, u = this.velho ? 0 : T.v; A.p.set(P.x, P.y, P.z); A.v.set(T.sx * u, T.pit * u, T.sz * u);
    if (T.q) A.q.set(...T.q); else { const k = sqrt(max(0, (1 + T.sz) / 2)), s = k > 1e-3 ? T.sx / (2 * k) : 1, n = -Math.atan(T.pit) / 2, i = sin(n), j = cos(n); A.q.set(k * i, s * j, -s * i, k * j); }
    const f = T.fl & 3, sp = abs(u), G = S.gears; v.pisca = f === 3 ? 0 : f; v.hazard = f === 3; v.siren = !!(T.fl & SIRENE); v.semCondutor = !!(T.fl & SEM); c.throttle = sp > 0.6 && !(T.fl & TRAVA) ? 0.4 : 0; c.brake = T.fl & TRAVA ? 0.3 : 0; c.hand = c.steer = 0; v.gear = u < -0.3 ? -1 : max(1, v.gear); a.tras = c.brake ? 1 : 0; a.wait = sp < 0.3 ? (a.wait || 0) + dt : 0; a.side = 0;
    if (G && !S.ele) { const w = sp / S.R * 9.55 * S.final; if (v.gear > 0) { while (v.gear < G.length && w * G[v.gear - 1] > S.red * 0.55) v.gear++; while (v.gear > 1 && w * G[v.gear - 2] < S.red * 0.4) v.gear--; } v.rpm = damp(v.rpm, clamp(w * G[max(1, v.gear) - 1], S.red * 0.13, S.red), 12, dt); } v.engineOn = true; v.load = c.throttle; v.som.rot = clamp(v.rpm / (S.red || 6000), 0, 1); v.som.carga = c.throttle;
    if (T.est === 2 && !v.dead) g.explode(v); return true;
  }
  mexido(a, v) { const g = this.g; return a.mode !== 'traffic' || a.medo > g.time || a.stop > 0 || !!a.serv || !!a.plan || !!a.leva || !!a.chamado || !!v.chamado || !!v.leva || !!v.lock || v.keep || !!v.cable || !!v.susto || v.furos > this.fu0 || v.health < this.h0 - 0.5; }
  // Por passo da física: o corpo vai atrás do sítio pela velocidade, por isso bate e é empurrado como os outros
  passo(v, dt) {
    const b = v.body, A = this.A, p = b.translation(), r = b.rotation(); v.pp.copy(v.pos); v.pq.copy(v.quat); v.pos.set(p.x, p.y, p.z); v.quat.set(r.x, r.y, r.z, r.w); if (!A) return; A.p.addScaledVector(A.v, dt); const ex = A.p.x - p.x, ey = A.p.y - p.y, ez = A.p.z - p.z;
    if (ex * ex + ey * ey + ez * ez > 49) { b.setTranslation(A.p, true); b.setRotation(A.q, true); b.setLinvel(A.v, true); b.setAngvel(ZERO, true); v.pos.copy(A.p); v.pp.copy(A.p); v.quat.copy(A.q); v.pq.copy(A.q); }
    else { const l = b.linvel(), w = b.angvel(), k = 1 - exp(-dt * 20), K = 6; b.setLinvel({ x: lerp(l.x, A.v.x + ex * K, k), y: lerp(l.y, A.v.y + ey * K, k), z: lerp(l.z, A.v.z + ez * K, k) }, true); q1.copy(v.quat).invert().premultiply(A.q); const s = (q1.w < 0 ? -2 : 2) * K; b.setAngvel({ x: lerp(w.x, q1.x * s, k), y: lerp(w.y, q1.y * s, k), z: lerp(w.z, q1.z * s, k) }, true); v.steer = damp(v.steer, clamp(q1.y * s * v.S.L * 0.6 / max(3, abs(v.fwdSpeed)), -0.5, 0.5), 8, dt); }
    v.vel.copy(A.v); v.speed = A.v.length(); v.fwd.set(0, 0, 1).applyQuaternion(v.quat); v.up.set(0, 1, 0).applyQuaternion(v.quat); v.fwdSpeed = A.v.dot(v.fwd); v.contacts = v.up.y > 0.5 ? 4 : 0; const w = v.fwdSpeed / v.S.R; for (const k of v.wheels) { k.omega = w; k.rot += w * dt; k.hit = v.up.y > 0.5; k.slip = 0; k.steer = k.rear ? 0 : v.steer; }
  }

  // ---------- Mudar de mãos ----------
  // Passa a seguir o dono
  segue() {
    const o = this.o, g = this.g; if (!o) return; o.j = this; this.pos1 = true; if (this.tipo === PESSOA) { g.peds.sai(o); o.lider = o.cruz = o.meta = o.fita = null; o.ia = undefined; o.sombra = this; o.stS = o.st; this.queda = o.st === 'rag' || o.st === 'ergue'; return; }
    const a = o.ai || o; a.larga?.(); a.sombra = this; a.gates = []; a.gate = a.prevGate = undefined; a.pts = []; a.inside = undefined; if (!o.ai) { a.k = 0; a.off = a.offA = 0; return; }
    a.serv = a.passa = null; a.mode = 'traffic'; a.stop = a.rev = a.re = a.volta = a.side = 0; a.medo = 0; a.plan = null; this.h0 = o.health; this.fu0 = o.furos || 0; this.A = null; o.fantasma?.(false); o.step = dt => this.passo(o, dt); o.body.setGravityScale(0, true); o.body.wakeUp(); if (this.fixo) o.lock ||= 'Este está em serviço';
  }
  // Deixa de seguir: o corpo volta às leis de toda a gente, na estrada mais perto. Falso se não há estrada que lhe sirva
  solta() {
    const o = this.o, g = this.g; if (!o) return false; if (this.tipo === PESSOA) { o.sombra = undefined; if (o.st === 'walk' || o.st === 'idle') { if (o.pq && o.pt > 60) o.larga(); if (!o.L) g.peds.volta(o); if (o.st === 'idle') { o.t = 0; o.wt = 1 + Math.random() * 3; } } return true; }
    const a = o.ai || o, v = o.ai ? o : null; a.sombra = undefined; if (v) { delete v.step; v.body.setGravityScale(1, true); v.semCondutor = false; this.A = null; if (/em serviço$/.test(v.lock || '')) v.lock = null; } return this.estrada(a, v);
  }
  estrada(a, v) {
    const R = this.g.traffic.roads, P = v ? v.pos : a.p, hx = v ? v.fwd.x : a.hx, hz = v ? v.fwd.z : a.hz, E = R.nearestEdge(P.x, P.z); const h = hypot(E.dx, E.dz) || 1, de = (E.dx * hx + E.dz * hz) / h >= 0 ? E.e.a : E.e.b, l = E.e.ln > 1 && E.d > R.offset(E.e, 0) + 1.7 ? E.e.ln - 1 : 0, L = R.lane(E.e, de, l); if (L.length < 2) { if (v) { a.mode = 'park'; v.abandoned = true; } return false; }
    let i = 0; while (i < L.length - 1 && (L[i].x - P.x) * L[i].dx + (L[i].z - P.z) * L[i].dz < 5) i++; a.gates = []; a.inside = undefined; a.join(E.e, de, l, i); a.pp = 20 + Math.random() * 25; if (v) { a.wait = a.stuck = 0; return true; }
    a.pts.unshift({ x: P.x, y: P.y, z: P.z, dx: hx, dz: hz, v: 99 }); a.k = 0; a.u = 0; a.off = a.offA = 0; a.stop = a.pisca = a.tras = 0; a.sirene = false; a.passa(); return E.d < E.e.hw + 6;
  }

  // ---------- Pessoa ----------
  // Verdadeiro enquanto é do outro. Falso: alguém daqui lhe falou, lhe bateu ou lhe pregou um susto, e passa a ser minha
  vive(e, dt) {
    const T = this.T, m = this.g.peds; e.t += dt; if (e.st === 'rag' && this.queda) { m.tomba(e, dt); if (e.st === 'rag') { if (!(T.fl & CAIDO)) e.fica = 0.05; } return true; } if (e.st === 'ergue') { if (!this.queda) return !this.K.reclama(this); e._b?.avanca(e.pos); if (e._b ? !e._b.aErguer || e.t > 6 : e.t > 1.25) { e.st = e.stS = 'idle'; e.t = 0; e.larga(); this.queda = false; } m.mostra(e, dt); return true; }
    if (!this.fixo && (e.st !== e.stS || e.ia || e.keep || e.friend || e.fita || e.lider || e.roda || e.aposPose || e.face || e.body)) { if (this.K.reclama(this)) return false; } if (!T) return true;
    const P = this.onde(), u = this.velho ? 0 : T.v, x = P.x - e.pos.x, z = P.z - e.pos.z, D = hypot(x, z); if (T.fl & CAIDO && !this.queda && !e.intocavel) { this.queda = true; e.pos.x = lerp(e.pos.x, P.x, 0.5); e.pos.z = lerp(e.pos.z, P.z, 0.5); if (m.hit(e, { x: T.sx * u, y: 1.6, z: T.sz * u }, { x: T.sx * u * 0.3, y: 1.2, z: T.sz * u * 0.3 })) { e.fica = 30; e.stS = 'rag'; return true; } this.queda = false; }
    if (D > 7) { e.pos.x = P.x; e.pos.z = P.z; e.yaw = T.yaw; e.ty = 0; } else { const k = 1 - exp(-7 * dt), v = u * dt; e.pos.x += T.sx * v + (x - T.sx * v) * k; e.pos.z += T.sz * v + (z - T.sz * v) * k; }
    const y0 = e.yaw; e.yaw = dampAngle(e.yaw, T.yaw, 9, dt); e.gira = abs(e.yaw - y0) / max(dt, 1e-3); e.sp = damp(e.sp, u, 8, dt); e.st = e.stS = T.fl & COCORAS ? 'cower' : u > 0.05 ? 'walk' : 'idle'; if (e.wt < 1e6) e.wt = 1e9;
    const p = T.pose, mao = T.fl & TEM ? OBJECTOS[T.mao] || null : null; if (p !== (e.pq || 0) || (p && e.mao !== mao)) { if (p) e.gesto(p, 1e9, mao); else e.larga(); } else if (p && e.pt < 1e8) e.pt = 1e9;
    e.ty -= dt; if (e.ty < 0) { const h = this.g.city.ground(e.pos.x, e.pos.z); e.chaoY = abs(h - P.y) < 1.2 ? h : P.y; e.ty = u < 0.05 ? 1.5 : 0.2; } e.pos.y = abs(e.pos.y - e.chaoY) > 3 ? e.chaoY : damp(e.pos.y, e.chaoY, 14, dt); m.mostra(e, dt); return true;
  }
}
