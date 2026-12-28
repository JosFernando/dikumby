// Mota e bicicleta. O corpo físico só roda à volta do eixo vertical; a inclinação, o cavalinho e o salto são
// estados próprios, com inércia, e entram na atitude desenhada. Ao cair, o corpo solta-se e tomba de verdade.
import * as THREE from 'three';
import { R, G } from '../physics.js';
import { SURF } from '../vehicle.js';
import { clamp, lerp, damp, smooth, wrapAngle, ESPERA } from '../util.js';
import { VeiculoBase, V, F, T, sombra } from './base.js';
import { modeloMota, RAKE, capaceteGeo } from './modmotas.js';
import { prepara, cintura, empunha, perna, junta, inclina } from './maos.js';

const X = V(1, 0, 0), Y = V(0, 1, 0), t = V(), t2 = V(), q = new THREE.Quaternion(), qg = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ');
// potencia W, forca N, vmax m/s, ar N/(m/s)², eixo [frente, trás], inc = inclinação máxima, agil = rapidez a deitar
// banco/atras = [altura do assento, z]; punho e pousa em coordenadas do veículo; tronco = quanto se debruça
const BASE = { chamado: 'Mota', som: 'mota', W: 0.76, sill: 0.3, roof: [[0.35, 1.4]], back: { pipes: [-0.13] }, travao: 12.8, solta: 2.1, mu: 1.14, curso: 0.09 };
export const S_MOTAS = {
  mota: { ...BASE, kind: 'mota', nome: 'Kissonde 150', L: 2, H: 1.5, cam: 1.35, mass: 215, red: 9000, in: 60, front: { h: [0, 0, 0.89, 0.89] }, potencia: 10200, forca: 960, vmax: 31, ar: 0.42, eixo: [0.63, -0.6], inc: 0.78, agil: 110, marchas: [8, 14, 20, 26, 34], banco: [0.862, -0.2], atras: [0.9, -0.53], punho: [0.315, 1.038, 0.225], pousa: [0.18, 0.345, 0.09], pousaTras: [0.17, 0.41, -0.33], tronco: 0.1, capacete: true },
  rapida: { ...BASE, kind: 'rapida', nome: 'Onça RR', som: 'mota', L: 2.05, H: 1.35, cam: 1.5, mass: 262, red: 13500, in: 72, front: { h: [0, 0.08, 0.84, 0.84] }, potencia: 78000, forca: 2050, vmax: 54, ar: 0.4, travao: 15, solta: 2.6, mu: 1.3, eixo: [0.715, -0.69], inc: 0.93, agil: 130, marchas: [16, 25, 34, 43, 56], banco: [0.805, -0.27], atras: [0.925, -0.6], punho: [0.262, 0.905, 0.39], pousa: [0.18, 0.375, -0.2], pousaTras: [0.16, 0.45, -0.42], tronco: 0.62, capacete: true, agudo: 1.5 },
  bicicleta: { ...BASE, kind: 'bicicleta', nome: 'Kinga da Praia', chamado: 'Bicicleta', som: 'bicicleta', L: 1.85, W: 0.6, H: 1.45, cam: 1.3, mass: 92, red: 100, in: 26, front: { h: [0, 0, 0.8, 0.8] }, back: { pipes: [] }, potencia: 190, forca: 175, vmax: 17, ar: 0.3, travao: 8.6, solta: 0.7, mu: 1.05, eixo: [0.56, -0.5], inc: 0.58, agil: 125, banco: [0.985, -0.24], atras: [0.8, -0.52], punho: [0.278, 1.02, 0.145], tronco: 0.3, pedal: true },
};
const POSE_GUIA = { sit: true, guia: true, fecha: 3 }, POSE_TRAS = { sit: true, hold: true };

export class DuasRodas extends VeiculoBase {
  // fx.js e a rede lêem ou escrevem contacts: numa mota não há lista de rodas, por isso é sempre 0
  get contacts() { return 0; } set contacts(v) { /* ver acima */ }
  constructor(game, kind, pos, yaw, cor) {
    const S = { ...S_MOTAS[kind] }, mz = (S.eixo[0] + S.eixo[1]) / 2;
    super(game, S, pos, yaw, cor, { caixas: [[0.17, 0.33, S.L / 2 - 0.1, 0, 0.74, mz], [0.07, 0.26, S.L / 2 - 0.04, 0, 0.3, mz]], com: [0.5, mz], inercia: [S.in, S.in, S.in * 0.4], soYaw: true, atrito: 0.15, travaRot: 0.5 });
    this.cols[1].setEnabled(false); this.wheels = []; this.roda = 0; this.rodaT = 0; this.lean = 0; this.leanV = 0; this.incl = 0; this.inclV = 0; this.emp = 0; this.empV = 0; this.chao = 2; this.guiador = 0; this.pedalada = Math.random() * 6; this.cad = 0; this.slip = 0; this.mk = { cp: V() }; this.ys = [pos.y, pos.y]; this.comp = [0, 0]; this.solto = 0; this.salto = null; this.assento = [0, 0, 0]; this.pendura = [0, 0, 0]; this.esforco = 0; this.jogo = 0; this.pernas = 1;
    const M = this.M3 = modeloMota(kind); this.quadro = this.peca(M.quadro); this.coluna = new THREE.Group(); this.coluna.position.set(...M.cab); this.coluna.rotation.x = RAKE; this.perto.add(this.coluna); this.garfo = new THREE.Group(); this.coluna.add(this.garfo); this.peca(M.frente, 0, 0, 0, this.garfo);
    const f = M.rodas[0]; t.set(f[0], f[1] - M.cab[1], f[2] - M.cab[2]).applyAxisAngle(X, -RAKE); this.rf = this.peca(M.rf, t.x, t.y, t.z, this.garfo); this.rt = this.peca(M.rt, ...M.rodas[1]); if (M.pedais) { this.crank = this.peca(M.crank, ...M.pedais); this.ped = [1, -1].map(s => this.peca(M.pedal, s * 0.11, 0, 0, this.perto, this.mat, false)); } this.poeLonge(M.longe); this.descanso = this.peca(M.pe, 0, 0, 0, this.perto, this.mat, false);
    this.gl = V(S.punho[0], S.punho[1] - M.cab[1], S.punho[2] - M.cab[2]).applyAxisAngle(X, -RAKE); this.lean = -0.17;
  }
  get pose() { return this.remoto ? POSE_TRAS : POSE_GUIA; }

  step(dt) {
    if (!this.le(dt)) return; if (this.caida) { this.passoCaida(dt); return; }
    const S = this.S, c = this.ctl, m = S.mass, g = this.game, on = !!this.driver && !this.dead && this.health > 0, vf = this.fwdSpeed, av = Math.abs(vf), vl = this.vel.dot(this.lf), wb = S.eixo[0] - S.eixo[1], k = m * 9.81 / 2 / S.curso, cz = 2 * Math.sqrt(k * m / 2) * 0.5; let chao = 0, mu = 0, res = 0, areia = 0;
    for (let i = 0; i < 2; i++) {
      const z = S.eixo[i], x = this.pos.x + this.fwd.x * z, zz = this.pos.z + this.fwd.z * z, h = g.phys.cast(x, this.pos.y + 0.75, zz, 0, -1, 0, 1.05, G.RAY_WHEEL, this.body); this.comp[i] = 0; if (!h) { this.ys[i] = this.pos.y - 0.25; continue; }
      const y = this.pos.y + 0.75 - h.timeOfImpact, ant = this.ys[i]; this.ys[i] = y; const cp = S.curso + y - this.pos.y - (i ? 0 : Math.sin(this.emp) * wb); if (cp <= 0) continue; if (y - ant > 0.07 && av > 7) this.solavanco(y - ant, i); const sf = SURF[g.city.surface(x, zz, g.city.tags.get(h.collider.handle))] || SURF.asphalt; mu += sf[0]; res += sf[1]; if (sf[0] < 0.75) areia = 1; chao++; this.comp[i] = cp; F.y += clamp(k * cp - this.vel.y * cz, 0, m * 32);
    }
    this.areia = areia; if (chao) { mu = mu / chao * S.mu * (1 - 0.28 * g.sky.wet); res /= chao; } const noAr = this.airT; this.airT = chao ? 0 : this.airT + dt; this.chao = chao;
    const rampa = Math.atan2(this.ys[1] - this.ys[0], wb);
    if (chao) {
      if (noAr > 0.12) this.aterra(noAr, rampa); this.incl = damp(this.incl, rampa, 15, dt); this.inclV = 0;
      // Motor ou pernas, travões, ar, subidas e descidas
      let a = 0, puxa = 0; if (on) { const nit = c.nitro && c.throttle > 0; puxa = nit && this.nitro > 0.01 ? 1 : 0; const fo = this.driver === 'player' ? this.game.mundo.forca : 1, P = S.pedal ? S.potencia * (puxa ? 3.3 : 2.3 - 1.3 * smooth(1.5, 5, vf)) * this.pernas : S.potencia * (puxa ? 1.3 : 1) * fo, Fm = S.pedal ? S.forca * (puxa ? 1.7 : 1) * this.pernas : S.forca * (puxa ? 1.34 : 1) * (1 + 0.3 * (fo - 1)); if (c.throttle > 0 && vf > -0.6) a = Math.min(Fm, P / Math.max(vf, 1)) * c.throttle * clamp(((puxa ? 1.1 : 1) * (S.pedal ? 1 : 1 + 0.22 * (fo - 1)) * S.vmax - vf) / 2, 0, 1) / m; const parada = this.paraRe(dt, vf); if (c.brake > 0 && (c.semRe || parada && vf < 0.4)) a -= clamp(vf * 4, -1, 1) * c.brake * S.travao; /* só travar, nunca recuar */ else if (c.brake > 0) a -= vf > 0.4 ? c.brake * S.travao : c.brake * 1.7 * clamp(1 + vf / 1.7, 0, 1); /* sem acelerar, o motor segura a mota */ else if (c.throttle < 0.05 && this.driver === 'player') a -= clamp(vf * 0.8, -1, 1) * S.solta; }
      const mao = c.hand ? 1 : 0; if (mao) a -= Math.sign(vf) * (on ? 4.6 : 5) * clamp(av * 1.4, 0, 1); if (!on && !mao) a -= vf * 0.35; a -= vf * av * S.ar / m + Math.sign(vf) * (res * 9.81 * (S.pedal ? 0.55 : 1) + (areia ? 0.5 : 0.05)) * clamp(av, 0, 1); a = clamp(a, -mu * 13.4, mu * 9.81); const aM = a; a += 9.81 * Math.sin(rampa) * (av < 0.3 && !on ? 0 : 1); F.addScaledVector(this.fwd, a * m);
      // Aderência de lado: com o travão de trás preso a roda foge
      const foge = mao && av > 4 ? 0.4 : 1; F.addScaledVector(this.lf, clamp(-vl * m * 11, -mu * m * 9.81 * 1.12 * foge, mu * m * 9.81 * 1.12 * foge)); this.slip = clamp(Math.max(foge < 1 ? 0.35 + Math.abs(vl) * 0.12 : 0, Math.abs(vl) * 0.16 - 0.15, c.brake > 0.9 && av > 9 && !areia ? 0.16 : 0), 0, 1);
      // Virar: devagar pelo guiador, depressa pela inclinação
      const r = smooth(1.6, 6.5, av), im = Math.min(S.inc, Math.atan(mu * 1.02)), wS = vf * Math.tan(c.steer * 0.62) / wb, wSl = clamp(wS, -mu * 8.8 / Math.max(av, 0.6), mu * 8.8 / Math.max(av, 0.6)), alvoI = on ? lerp(-Math.atan(wSl * vf / 9.81), -c.steer * im, r) : av > 1 ? this.lean : -0.17; this.leanV += ((alvoI - this.lean) * S.agil * (this.caiT ? 0.4 : 1) - this.leanV * 1.75 * Math.sqrt(S.agil)) * dt; this.lean += this.leanV * dt;
      const wL = -9.81 * Math.tan(this.lean) / Math.max(av, 2.4), w = on ? lerp(wSl, wL, r) + (foge < 1 ? c.steer * 1.5 : 0) : 0; T.y = S.in * (w - this.w.y) * 18; this.guiador = damp(this.guiador, clamp(lerp(c.steer * 0.62, wL * wb / Math.max(av, 3.2) + (alvoI - this.lean) * 0.24, r), -0.62, 0.62), 16, dt);
      // Cavalinho: a tracção levanta a frente, o peso fá-la descer; Shift é puxar o guiador
      const tr = Math.max(0, aM), cima = S.pedal ? 0 : (tr * 0.62 - 9.81 * 0.6 * Math.cos(this.emp) * (puxa && vf > 1.5 && vf < S.vmax * 0.72 ? 0.42 : 1)) / 0.74; this.empV += (cima - Math.max(0, this.emp - (S.potencia > 3e4 ? 0.62 : 0.46)) * 60 - this.empV * (this.emp > 0 ? 3.2 : 0)) * dt; this.emp += this.empV * dt; if (this.emp <= 0) { if (this.empV < -1.1) this.solavanco(0.1, 0); this.emp = 0; this.empV = Math.max(0, this.empV); }
      if (this.emp > 0.13 && on) { this.cav = (this.cav || 0) + vf * dt; } else if (this.cav) { if (this.cav > 12) this.fezCav = this.cav; this.cav = 0; }
      if (!on && av > 2.6) { this.solto += dt; if (this.solto > 0.55) this.tomba(this.lean < 0 ? -1 : 1); } else this.solto = 0;
    } else {
      // No ar: a frente segue a trajectória; travar puxa a mota para trás (dá para dar a volta)
      if (noAr === 0) this.salto = { x: this.pos.x, y: this.pos.y, z: this.pos.z, v: 0 }; const atras = on && c.brake > 0.5 && !S.pedal && this.airT > 0.12; this.inclV += (atras ? (-6.2 - this.inclV) * 5 : (wrapAngle(clamp(Math.atan2(-this.vel.y, Math.max(3, av)) * 0.55, -0.4, 0.6) - this.incl)) * 13 - this.inclV * 5.5) * dt; this.incl += this.inclV * dt; if (this.salto) this.salto.v += this.inclV * dt;
      this.emp = damp(this.emp, 0, 3, dt); this.leanV += ((on ? -c.steer * 0.35 : this.lean) - this.lean) * 20 * dt - this.leanV * 6 * dt; this.lean += this.leanV * dt; T.y = S.in * (c.steer * 0.9 - this.w.y) * 3; this.guiador = damp(this.guiador, c.steer * 0.3, 8, dt); this.slip = 0;
    }
    this.roda += vf / 0.3 * dt; if (!(c.hand && av > 2 && chao)) this.rodaT += (chao ? vf : Math.max(vf, c.throttle * 14)) / 0.3 * dt; this.motor(dt, on, vf, av); this.pancadas(on); this.aplica();
  }
  // Travar até parar não é recuar: com o travão ainda em baixo, a mota fica parada um bocado antes de andar para trás
  paraRe(dt, vf) { const c = this.ctl; this.espera = c.brake < 0.1 ? 0 : vf > 1.4 ? ESPERA : Math.max(0, (this.espera || 0) - dt); return this.espera > 0; }
  // Rotações, mudanças e fôlego
  motor(dt, on, vf, av) {
    const S = this.S, c = this.ctl; this.load = on ? c.throttle : 0;
    if (S.pedal) { const p = this.driver === 'player' ? this.game.player : null; if (p) { const f = c.throttle > 0 && c.nitro; if (f) p.stam = clamp(p.stam - dt / 9 - dt / 6, 0, 1); else p.stam = clamp(p.stam + dt / 9, 0, 1); this.nitro = p.stam; this.pernas = f && p.stam < 0.02 ? 0.55 : 1; } else this.pernas = 1; const pedala = on && c.throttle > 0.05 && this.chao; this.cad = damp(this.cad, pedala ? 3.6 + av * (c.nitro ? 0.72 : 0.62) : 0, 5, dt); this.pedalada += this.cad * dt; this.rpm = this.cad * 7; this.som.rot = clamp(av / 11, 0, 1); this.som.carga = clamp(this.cad / 10, 0, 1); this.esforco = damp(this.esforco, pedala && c.nitro && this.pernas > 0.6 ? 1 : 0, 4, dt); return; }
    const M = S.marchas; let G0 = this.gear > 0 ? this.gear : 1, r = av / M[G0 - 1]; if (vf < -0.3) { this.gear = -1; r = av / 5; } else { if (this.troca > 0) this.troca -= dt; else if (r > 0.9 && G0 < M.length) { G0++; this.troca = 0.28; this.shifted = 1; } else if (G0 > 1 && av / M[G0 - 2] < 0.62) { G0--; this.troca = 0.2; } this.gear = G0; r = av / M[G0 - 1]; }
    const alvo = on ? S.red * clamp(Math.max(0.14, r * 0.94, c.throttle * 0.42 * (1 - av / 9), this.chao ? 0 : c.throttle * 0.95), 0, 1) : 0; this.rpm = damp(this.rpm, alvo, on ? 11 : 5, dt); this.nitro = clamp(this.nitro + (on && c.nitro && c.throttle > 0 ? -dt / 4.5 : dt / 22), 0, 1); this.nitroOn = false; this.som.rot = clamp(this.rpm / S.red, 0, 1); this.som.carga = on ? Math.max(0.12, c.throttle) : 0;
  }
  solavanco(h, i) { const s = clamp(h * 7, 0.3, 1.6); this.jogo = Math.max(this.jogo, s); if (this.driver === 'player') { const C = this.game.player.cam; C.shake = Math.min(1.6, C.shake + s * 0.5); } this.bateuChao = s; }
  aterra(ar, rampa) { const d = Math.abs(wrapAngle(this.incl - rampa)), queda = Math.max(0, -this.vel.y); this.incl = rampa + wrapAngle(this.incl - rampa); this.solavanco(clamp(queda / 40, 0.05, 0.24), 0); if (this.salto) { this.fezSalto = { t: ar, d: Math.hypot(this.pos.x - this.salto.x, this.pos.z - this.salto.z), v: Math.round(Math.abs(this.salto.v) / 6.283) }; this.salto = null; } if (d > 0.95 || queda > 17) { this.fezSalto = null; this.pancada = 9; this.mau = 1; } }
  // Decide se a pancada chega para atirar quem vai em cima
  pancadas(on) { if (this.pancada < (this.S.pedal ? 4.4 : 5.6)) return; if (this.driver === 'player' || !this.driver) this.cair = this.cair || (this.vp ? this.vp.clone() : this.vel.clone()); }
  tomba(lado = 1) {
    if (this.caida) return; this.caida = true; this.solto = 0; const b = this.body; b.setEnabledRotations(true, true, true, true); this.cols[1].setEnabled(true); q.copy(this.quat).multiply(this.atitudeQ()); b.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true); t.set(0, 0, 1).applyQuaternion(this.quat).multiplyScalar(lado * 2.2); b.setAngvel({ x: t.x, y: (Math.random() - 0.5) * 2, z: t.z }, true); b.setAngularDamping(1.1); for (const c of this.cols) c.setFriction(0.55); this.quat.copy(q); this.pq.copy(q); this.lean = this.incl = this.emp = 0; this.leanV = this.inclV = this.empV = 0; this.slip = 0;
  }
  levanta() {
    if (!this.caida) return; this.caida = false; const b = this.body, yaw = Math.atan2(this.fwd.x, this.fwd.z), y = this.game.city.ground(this.pos.x, this.pos.z), lado = this.lf.y > 0 ? 1 : -1, h = this.game.phys.cast(this.pos.x, this.pos.y + 0.9, this.pos.z, 0, -1, 0, 4, G.RAY_WHEEL, b); b.setEnabledRotations(false, true, false, true); this.cols[1].setEnabled(false); b.setAngularDamping(0.5); for (const c of this.cols) c.setFriction(0.15); this.teleport(this.pos.x, h ? this.pos.y + 0.9 - h.timeOfImpact + 0.02 : y + 0.05, this.pos.z, yaw); this.lean = lado * 1.15; this.leanV = 0; this.caiT = 0; this.ys[0] = this.ys[1] = this.pos.y;
  }
  passoCaida() { this.airT = 0; this.chao = 0; this.slip = 0; this.rpm = 0; this.som.rot = this.som.carga = 0; this.cad = 0; this.aplica(); }
  flip() { if (this.caida) this.levanta(); else super.flip(); }
  teleport(...a) { super.teleport(...a); this.lean = this.incl = this.emp = this.leanV = this.inclV = this.empV = 0; this.airT = 0; this.salto = null; this.cair = null; this.ys[0] = this.ys[1] = a[1]; }
  aoEntrar() { this.levanta(); this.cair = null; this.pancada = 0; this.vp = null; }
  atitudeQ() { return q.setFromEuler(e1.set(this.incl - this.emp, 0, this.lean)); }

  render(a, dt) {
    super.render(a, dt); const S = this.S, g = this.game, L = this.uL, c = this.ctl; this.jogo = damp(this.jogo, 0, 9, dt); if (S.pedal && this.health < 8) this.health = 8; // sem depósito não há o que arda
    if (!this.caida) {
      if (this.remoto) { this.lean = damp(this.lean, clamp(-Math.atan(this.body.angvel().y * this.fwdSpeed / 9.81), -S.inc, S.inc), 8, dt); this.incl = damp(this.incl, 0, 8, dt); this.guiador = damp(this.guiador, clamp(this.body.angvel().y * 1.2 / Math.max(3, this.speed), -0.5, 0.5), 8, dt); this.roda += this.fwdSpeed / 0.3 * dt; this.rodaT = this.roda; const p = c.throttle && S.pedal; this.cad = damp(this.cad, p ? 4 + this.speed * 0.6 : 0, 5, dt); this.pedalada += this.cad * dt; this.som.rot = clamp((this.rpm || 0) / S.red, 0, 1); this.som.carga = c.throttle; }
      const z1 = S.eixo[1]; if (this.emp > 0) { t.set(0, -Math.sin(this.emp) * z1, z1 * (1 - Math.cos(this.emp))).applyQuaternion(this.rq); this.rp.add(t); } this.rq.multiply(this.atitudeQ()); this.rp.y += Math.sin(g.time * 47) * 0.012 * this.jogo; this.mesh.position.copy(this.rp); this.mesh.quaternion.copy(this.rq);
    }
    this.vp = this.vp || V(); if (this.pancada < 1) this.vp.copy(this.vel); this.detalhe(g.Q.cars > 11 ? 48 : 34);
    this.garfo.rotation.y = this.guiador; this.rf.rotation.x = this.roda; this.rt.rotation.x = this.rodaT; if (this.crank) { const p = this.pedalada, P = this.M3.pedais; this.crank.rotation.x = p; for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; this.ped[i].position.set(s * 0.112, P[1] - Math.sin(p) * 0.17 * s, P[2] + Math.cos(p) * 0.17 * s); } }
    this.arrasta(); this.descanso.visible = !this.driver && !this.caida;
    const on = !!this.driver && !this.dead; this.lightsOn = on && !S.pedal && (g.sky.night > 0.25 || g.sky.rain > 0.4); L[1] = damp(L[1], this.lightsOn || (on && S.pedal && g.sky.night > 0.3) ? 1 : 0, 12, dt); L[2] = damp(L[2], on && (c.brake > 0.05 && this.gear > 0 || c.hand) ? 1 : L[1] * 0.28, 18, dt); L[7] = L[1]; this.rastos(dt);
    if (this.cair && !this.remoto) { const v = this.cair; this.cair = null; this.cai(v); }
  }
  // Quem vai em cima voa por cima do guiador e a mota tomba
  cai(v) { const g = this.game, eu = this.driver === 'player'; if (eu) { g.audio.golpe ? g.audio.golpe('queda', 1, this.pos.x, this.pos.y, this.pos.z) : g.audio.hit?.(); t2.copy(v).multiplyScalar(0.72); t2.y = Math.max(t2.y, 0) + 1.6 + Math.min(2.4, v.length() * 0.1); this.ejecta(t2); this.caiu = g.time; g.n?.m.transportes?.caiu?.(this); } this.pancada = 0; this.mau = 0; this.tomba(this.lean < 0 ? -1 : 1); }
  rastos(dt) {
    const g = this.game, fx = g.fx, s = this.speed; if (this.caida || !this.chao || this.dCam > 70 || this.remoto && !s) return; const z1 = this.S.eixo[1]; this.mk.cp.set(this.pos.x + this.fwd.x * z1, this.ys[1], this.pos.z + this.fwd.z * z1);
    if (this.bateuChao) { if (this.bateuChao > 0.7 && this.areia) fx.dust(this.mk.cp, 3, undefined, 0.6); if (this.driver === 'player' && this.bateuChao > 0.35) g.audio.burst(0.09, 260, 70, 0.16 * Math.min(1, this.bateuChao)); this.bateuChao = 0; }
    if (!this.areia && this.slip > 0.14 && s > 3) { fx.mark(this.mk, this.S.pedal ? 0.035 : 0.09, this.vel, clamp(this.slip * 0.7, 0.1, 0.6)); if (Math.random() < this.slip * dt * 40 && !this.S.pedal) fx.smoke.add({ x: this.mk.cp.x, y: this.mk.cp.y + 0.12, z: this.mk.cp.z, vx: this.vel.x * 0.2, vy: 0.6, vz: this.vel.z * 0.2, l: 0.9, s0: 0.35, s1: 1.9, r: 0.6, g: 0.6, b: 0.6, a: 0.18, drag: 1.2, grav: -0.2 }); }
    else if (this.areia && s > 3 && Math.random() < dt * s * 0.9) { const k = 0.75 - g.sky.night * 0.6; fx.smoke.add({ x: this.mk.cp.x, y: this.mk.cp.y + 0.1, z: this.mk.cp.z, vx: this.vel.x * 0.22 + Math.random() - 0.5, vy: 0.5 + Math.random(), vz: this.vel.z * 0.22 + Math.random() - 0.5, l: 1 + Math.random(), s0: 0.3, s1: 2.4, r: 0.5 * k, g: 0.3 * k, b: 0.19 * k, a: 0.22, drag: 1, grav: -0.05 }); }
  }
  sombra() { if (this.dCam < 60) sombra(this.game, this.rp.x, Math.max(this.ys[0], this.ys[1], this.pos.y - 0.1), this.rp.z, Math.atan2(this.fwd.x, this.fwd.z), this.caida ? 1.1 : 0.62, this.S.L * 1.05); }

  // ---------- Pessoas em cima ----------
  lugares(b, tras) { const S = this.S, B = tras ? S.atras : S.banco, o = tras ? this.pendura : this.assento, k = b.root.scale.x; o[0] = 0; o[1] = B[0] + (tras ? 0.075 : 0.07) - b.hy * k + (tras ? 0 : this.esforco * 0.1); o[2] = B[1] + (tras ? 0 : this.esforco * 0.12); return o; }
  // Senta um corpo que não é o do jogador (amigo ou cliente)
  // O corpo faz a pose antes de a mota se desenhar: guarda-se quem lá vai, e no desenho anda o mesmo que ela
  marca(b) { const L = this.emCima ||= [], r = this.r0 ||= { p: V(), q: new THREE.Quaternion() }; r.p.copy(this.rp); r.q.copy(this.rq); if (!L.includes(b)) L.push(b); }
  arrasta() { const L = this.emCima, r = this.r0; if (!L?.length) return; q.copy(r.q).invert().premultiply(this.rq); for (const b of L) if (!b.rag && !b.pas && b.root.visible) { b.root.position.sub(r.p).applyQuaternion(q).add(this.rp); b.root.quaternion.premultiply(q); } L.length = 0; }
  senta(b, dt, tras) { this.marca(b); const o = this.lugares(b, tras); b.root.visible = true; b.root.position.set(o[0], o[1], o[2]).applyQuaternion(this.rq).add(this.rp); b.root.quaternion.copy(this.rq); b.pose(dt, tras ? POSE_TRAS : POSE_GUIA); tras ? this.poseTras(b, dt) : this.poseGuia(b, dt); }
  aposPose(b, dt) { this.marca(b); this.lugares(b, false); b.root.position.set(...this.assento).applyQuaternion(this.rq).add(this.rp); this.poseGuia(b, dt); }
  punho(s, o) { o.copy(this.gl); o.x *= s; return o.applyAxisAngle(Y, this.guiador).applyAxisAngle(X, RAKE).add(t2.set(...this.M3.cab)).applyQuaternion(this.rq).add(this.rp); }
  poseGuia(b, dt) {
    const S = this.S, B = b.bones, av = this.speed, C = this.cor ||= { tr: S.tronco, pe: 0, ol: 0 }; C.tr = damp(C.tr, S.tronco + clamp(av / S.vmax, 0, 1) * (S.pedal ? 0.12 : 0.2) + this.esforco * 0.42 - this.emp * 0.35, 4, dt); C.pe = damp(C.pe, av < 0.9 && this.chao && !this.caida && Math.abs(this.lean) < 0.3 ? 1 : 0, 7, dt); C.ol = damp(C.ol, clamp(this.guiador * 1.3 - this.lean * 0.5, -0.7, 0.7), 5, dt);
    const bal = this.esforco * Math.cos(this.pedalada) * 0.09; 
    const curva = T => { B[0].rotation.set(T * 0.35, 0, -bal - this.lean * 0.1); B[1].rotation.set(T * 0.45, 0, bal * 0.5 - this.lean * 0.12); B[2].rotation.set(T * 0.3, C.ol * 0.18 + this.guiador * 0.4, 0); B[3].rotation.set(-T * 0.35, -this.guiador * 0.2, 0); B[4].rotation.set(-T * 0.6 + 0.04, C.ol - this.guiador * 0.2, this.lean * 0.35); };
    // Cada corpo tem o seu tamanho: o tronco dobra-se o que for preciso para os braços chegarem ao guiador, com os cotovelos um nada dobrados
    const agarra = () => { for (const s of [1, -1]) { this.punho(s, t); if (s > 0) qg.setFromAxisAngle(Y, this.guiador).premultiply(this.rq); empunha(b, s, t, qg, S.tronco > 0.5 ? 0.5 : 0.35, 0.12, S.tronco > 0.5 ? 1 : 0.75); junta(); } };
    let al = b.alcanca ?? 0; if (b.alcanca === undefined) for (let k = 0; k < 7; k++) { curva(C.tr + al); agarra(); al = inclina(al, 0.75); } this.dobrado = C.tr + al; curva(C.tr + al); agarra(); b.alcanca = inclina(al, 0.75); prepara(b);
    for (const s of [1, -1]) {
      
      if (S.pedal && C.pe < 0.5) { const p = this.ped[s > 0 ? 0 : 1].position; this.ponto(p.x + s * 0.012, p.y + 0.1, p.z - 0.07, t); perna(b, s, t, 0.04, 0.12 + Math.cos(this.pedalada + (s > 0 ? 0 : Math.PI)) * 0.2); continue; }
      // Parado, o pé esquerdo desce ao chão
      const P = S.pousa || [0.112, 0.3, 0.0]; this.ponto(P[0] * s, P[1] + 0.085, P[2] - 0.05, t); if (s > 0 && C.pe > 0.01) { this.ponto(0.33, 0.1, S.banco[1] + 0.2, t2); t2.y = this.ys[0] * 0.5 + this.ys[1] * 0.5 + 0.1; t.lerp(t2, C.pe); } perna(b, s, t, s > 0 ? lerp(0.16, 0.3, C.pe) : 0.16, S.pedal ? 0 : 0.12 * (1 - C.pe));
    }
  }
  poseTras(b, dt) {
    const S = this.S, B = b.bones, D = this.dobrado || 0; B[0].rotation.x = D * 0.12; B[1].rotation.x = 0.08 + D * 0.2; B[2].rotation.x = D * 0.12; B[3].rotation.x = -D * 0.2; B[4].rotation.set(0.02 - D * 0.2, clamp(-this.lean, -0.5, 0.5), 0); prepara(b); const zc = S.banco[1] + 0.13, y = S.banco[0] + 0.27; for (const s of [1, -1]) { this.ponto(s * 0.152, y - D * 0.03, zc - 0.13 + D * 0.13, t); cintura(b, s, t, this.rq); const P = S.pousaTras || [0.12, 0.34, -0.42]; this.ponto(P[0] * s, P[1] + 0.085, P[2] - 0.04, t); perna(b, s, t, 0.2, 0.1); }
  }
}
// Capacete: prende-se ao osso da cabeça e tira-se quando se desce
export function poeCapacete(g, b, cor = '#e9e4d8') { if (b.capacete) return b.capacete; const mat = g.M.makeCar(cor), m = new THREE.Mesh(capaceteGeo(), mat); m.castShadow = true; b.bones[4].add(m); return b.capacete = m; }
export function tiraCapacete(b) { if (!b?.capacete) return; b.capacete.removeFromParent(); b.capacete.material.dispose(); b.capacete = null; }
