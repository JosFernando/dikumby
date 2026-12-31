// Três rodas de carga: corpo rígido com três suspensões. A roda da frente está sozinha, por isso numa curva
// apertada levanta a roda de dentro e, se o condutor insistir, tomba. Com X põe-se outra vez de pé.
import * as THREE from 'three';
import { G } from '../physics.js';
import { SURF } from '../vehicle.js';
import { clamp, damp } from '../util.js';
import { VeiculoBase, V, F, T, sombra } from './base.js';
import { modeloMota, RAKE } from './modmotas.js';
import { DuasRodas } from './duasrodas.js';
import { prepara, empunha, perna } from './maos.js';

const X = V(1, 0, 0), t = V(), P = V(), r = V(), pv = V(), f = V(), dir = V(), lat = V(), com = V(), q = new THREE.Quaternion();
export const S_TRES = { kind: 'tresrodas', nome: 'Jimbo 250', chamado: 'Três rodas', som: 'mota', L: 3.25, W: 1.32, H: 1.55, cam: 2.6, mass: 430, red: 7200, in: 260, sill: 0.3, roof: [[0.35, 1.4]], front: { h: [0, 0, 0.91, 0.91] }, back: { pipes: [-0.18] }, potencia: 11500, forca: 1750, vmax: 15.3, ar: 0.9, travao: 11, solta: 2.2, mu: 1.16, curso: 0.07, com: [0.5, -0.32], marchas: [4, 7.5, 11.5, 17], banco: [0.907, 0.08], atras: [0.62, -1.02], punho: [0.315, 1.058, 0.625], pousa: [0.33, 0.37, 0.42], tronco: 0.06, capacete: true, grave: 1 };

export class Triciclo extends VeiculoBase {
  get contacts() { return 0; } set contacts(v) { /* sem lista de rodas para fx.js */ }
  constructor(game, pos, yaw, cor) {
    const S = { ...S_TRES }; super(game, S, pos, yaw, cor, { caixas: [[0.62, 0.21, 0.72, 0, 0.77, -0.91], [0.2, 0.34, 0.72, 0, 0.72, 0.42]], com: S.com, inercia: [300, 330, 100], travaRot: 0.7, atrito: 0.4 });
    this.wheels = []; const M = this.M3 = modeloMota('tresrodas'), W = this.rodas = M.rodas.map(([x, y, z], i) => ({ x, y, z, i, comp: 0, giro: 0, hit: false, chao: 0, mk: { cp: V() } })), wb = W[0].z - W[1].z, fr = (S.com[1] - W[1].z) / wb; for (const w of W) { w.peso = S.mass * (w.i ? (1 - fr) / 2 : fr); w.k = w.peso * 9.81 / S.curso; w.c = 2 * Math.sqrt(w.k * w.peso) * 0.42; } this.wb = wb;
    this.peca(M.quadro); this.coluna = new THREE.Group(); this.coluna.position.set(...M.cab); this.coluna.rotation.x = RAKE; this.perto.add(this.coluna); this.garfo = new THREE.Group(); this.coluna.add(this.garfo); this.peca(M.frente, 0, 0, 0, this.garfo); const a = M.rodas[0]; t.set(a[0], a[1] - M.cab[1], a[2] - M.cab[2]).applyAxisAngle(X, -RAKE); this.cubo = t.y; W[0].m = this.peca(M.rf, t.x, t.y, t.z, this.garfo); for (const w of W.slice(1)) w.m = this.peca(M.rt, w.x, w.y, w.z); this.poeLonge(M.longe);
    this.gl = V(S.punho[0], S.punho[1] - M.cab[1], S.punho[2] - M.cab[2]).applyAxisAngle(X, -RAKE); this.guiador = 0; this.lean = this.emp = this.esforco = this.pedalada = 0; this.ys = [pos.y, pos.y]; this.chao = 3; this.assento = [0, 0, 0]; this.pendura = [0, 0, 0]; this.slip = 0; this.areia = 0; this.jogo = 0;
  }
  step(dt) {
    if (!this.le(dt)) return; const S = this.S, c = this.ctl, m = S.mass, g = this.game, on = !!this.driver && !this.dead && this.health > 0, vf = this.fwdSpeed, av = Math.abs(vf); com.set(0, S.com[0], S.com[1]).applyQuaternion(this.quat).add(this.pos);
    // Direcção limitada pela velocidade: o limite fica um nada acima do ponto em que a roda de dentro levanta
    const lim = Math.min(0.6, Math.atan(this.wb * 7.4 / Math.max(vf * vf, 1))), alvo = c.steer * (c.hand && av > 4 ? lim * 1.5 : lim); this.guiador = damp(this.guiador, alvo, av > 6 ? 11 : 15, dt); this.steer = this.guiador; const nit = on && c.nitro && c.throttle > 0 && this.nitro > 0.01; const parada = DuasRodas.prototype.paraRe.call(this, dt, vf); let chao = 0, slip = 0, areia = 0;
    let motriz = 0; if (on) { if (c.throttle > 0 && vf > -0.6) motriz = Math.min(S.forca, S.potencia / Math.max(vf, 1)) * c.throttle * (nit ? 1.3 : 1) * clamp((S.vmax * (nit ? 1.12 : 1) - vf) / 1.6, 0, 1); if (c.brake > 0 && vf < 0.4 && !parada) motriz -= c.brake * m * 1.6 * clamp(1 + vf / 2, 0, 1); }
    const trava = on && c.brake > 0 && (vf > 0.4 || c.semRe || parada) ? c.brake * S.travao : on && c.throttle < 0.05 && c.brake < 0.05 && this.driver === 'player' ? S.solta : 0;
    for (const w of this.rodas) {
      P.set(w.x, 0.7, w.z).applyQuaternion(this.quat).add(this.pos); const h = this.up.y > 0.25 && g.phys.cast(P.x, P.y, P.z, -this.up.x, -this.up.y, -this.up.z, 0.7 + S.curso, G.RAY_WHEEL, this.body); w.hit = !!h; w.comp = 0; if (!h) { w.giro += (w.i ? Math.max(vf, c.throttle * 6) : vf) / 0.29 * dt; continue; }
      w.comp = 0.7 + S.curso - h.timeOfImpact; P.addScaledVector(this.up, -h.timeOfImpact); w.mk.cp.copy(P); r.copy(P).sub(com); pv.crossVectors(this.w, r).add(this.vel); const N = clamp(w.k * w.comp + Math.max(0, w.comp - 0.11) * w.k * 3 - pv.dot(this.up) * w.c, 0, m * 14); chao++;
      const sf = SURF[g.city.surface(P.x, P.z, g.city.tags.get(h.collider.handle))] || SURF.asphalt, mu = sf[0] * S.mu * (1 - 0.28 * g.sky.wet); if (sf[0] < 0.75) areia = 1; dir.copy(this.fwd); if (!w.i) dir.applyAxisAngle(this.up, this.guiador); lat.crossVectors(this.up, dir); const vl = pv.dot(lat), vd = pv.dot(dir);
      let fl = -vl * w.peso * 13, fd = (w.i ? motriz / 2 : 0) - Math.sign(vd) * Math.min(1, Math.abs(vd)) * w.peso * (trava + (w.i && c.hand ? 6.5 : 0) + (on || c.hand ? 0 : 0.4) + sf[1] * 9.81 + (areia ? 0.7 : 0.1)); const L = mu * N, tot = Math.hypot(fl, fd); if (tot > L) { fl *= L / tot; fd *= L / tot; slip = Math.max(slip, clamp((tot / L - 1) * 0.35 + Math.abs(vl) * 0.08, 0, 1)); }
      f.copy(this.up).multiplyScalar(N).addScaledVector(lat, fl).addScaledVector(dir, fd); F.add(f); /* a força de lado entra acima do chão: inclina-se nas curvas, mas não tomba por qualquer coisa */ r.y += 0.14; T.add(pv.crossVectors(r, f)); w.giro += vd / 0.29 * dt;
    }
    this.areia = areia; this.chao = chao; this.slip = av > 2 ? slip : 0; this.airT = chao ? 0 : this.airT + dt; F.addScaledVector(this.vel, -S.ar * this.speed); this.ys[0] = this.ys[1] = this.pos.y;
    // Peso do condutor para o lado de dentro ajuda um pouco a não tombar
    if (on && chao) T.addScaledVector(this.fwd, c.steer * m * 0.12 * clamp(av / 6, 0, 1));
    /* barra estabilizadora: numa curva normal deita-se uns graus e endireita logo; só com o travão de mão puxado é que levanta a roda e tomba */ { const [, A, B] = this.rodas; if (A.hit && B.hit) this.tomba = (A.mk.cp.y - B.mk.cp.y) / (A.x - B.x); if (chao && !c.hand && this.up.y > 0.5) { t.set(1, 0, 0).applyQuaternion(this.quat); T.addScaledVector(this.fwd, -m * (26 * (t.y - (this.tomba || 0)) + 3.4 * this.w.dot(this.fwd))); } }
    DuasRodas.prototype.motor.call(this, dt, on, vf, av); if (this.pancada > 5.2 && this.driver === 'player') this.cair = this.cair || (this.vp ? this.vp.clone() : this.vel.clone()); if (this.driver === 'player' && this.up.y < 0.35 && !this.cair) this.cair = this.vel.clone(); this.aplica();
  }
  aoEntrar() { this.cair = null; this.pancada = 0; if (this.up.y < 0.5) this.flip(); }
  teleport(...a) { super.teleport(...a); this.cair = null; if (this.rodas) for (const w of this.rodas) w.comp = 0; }
  render(a, dt) {
    super.render(a, dt); const g = this.game, S = this.S, L = this.uL, c = this.ctl; this.vp = this.vp || V(); if (this.pancada < 1) this.vp.copy(this.vel); if (this.remoto) { for (const w of this.rodas) { w.giro += this.fwdSpeed / 0.29 * dt; w.comp = S.curso; } this.guiador = damp(this.guiador, clamp(this.body.angvel().y * this.wb / Math.max(2, this.speed), -0.6, 0.6), 8, dt); this.som.rot = clamp((this.rpm || 0) / S.red, 0, 1); this.som.carga = c.throttle; this.chao = 3; }
    this.detalhe(g.Q.cars > 11 ? 48 : 34); this.garfo.rotation.y = this.guiador; this.arrasta(); for (const w of this.rodas) { w.m.rotation.x = w.giro; const d = damp(w.d || 0, clamp(w.comp - S.curso, -0.06, 0.05), 20, dt); w.d = d; w.m.position.y = (w.i ? w.y : this.cubo) + d; }
    const on = !!this.driver && !this.dead; this.lightsOn = on && (g.sky.night > 0.25 || g.sky.rain > 0.4); L[1] = damp(L[1], this.lightsOn ? 1 : 0, 12, dt); L[2] = damp(L[2], on && (c.brake > 0.05 && this.gear > 0 || c.hand) ? 1 : L[1] * 0.28, 18, dt); L[7] = L[1];
    if (this.dCam < 70 && this.speed > 3) for (const w of this.rodas) if (w.hit && w.i) this.rasto(w, dt); if (this.cair && !this.remoto) { const v = this.cair; this.cair = null; t.copy(v).multiplyScalar(0.7); t.y = Math.max(0, t.y) + 1.8; this.ejecta(t); this.caiu = g.time; g.n?.m.transportes?.caiu?.(this); }
  }
  rasto(w, dt) { const fx = this.game.fx, p = w.mk.cp, s = this.speed; if (!this.areia && this.slip > 0.16) { fx.mark(w.mk, 0.11, this.vel, clamp(this.slip * 0.7, 0.1, 0.6)); if (Math.random() < this.slip * dt * 30) fx.smoke.add({ x: p.x, y: p.y + 0.12, z: p.z, vx: this.vel.x * 0.2, vy: 0.6, vz: this.vel.z * 0.2, l: 0.9, s0: 0.35, s1: 1.8, r: 0.6, g: 0.6, b: 0.6, a: 0.17, drag: 1.2, grav: -0.2 }); } else if (this.areia && Math.random() < dt * s * 0.7) { const k = 0.75 - this.game.sky.night * 0.6; fx.smoke.add({ x: p.x, y: p.y + 0.1, z: p.z, vx: this.vel.x * 0.22 + Math.random() - 0.5, vy: 0.5 + Math.random(), vz: this.vel.z * 0.22 + Math.random() - 0.5, l: 1 + Math.random(), s0: 0.3, s1: 2.4, r: 0.5 * k, g: 0.3 * k, b: 0.19 * k, a: 0.2, drag: 1, grav: -0.05 }); } }
  sombra() { if (this.dCam < 70 && this.up.y > 0.4) sombra(this.game, this.rp.x - this.fwd.x * 0.3, this.pos.y, this.rp.z - this.fwd.z * 0.3, Math.atan2(this.fwd.x, this.fwd.z), this.S.W * 1.15, this.S.L * 1.0); }
}
// Quem conduz senta-se, agarra o guiador e apoia os pés tal como numa mota
for (const k of ['lugares', 'senta', 'aposPose', 'punho', 'poseGuia', 'marca', 'arrasta']) Triciclo.prototype[k] = DuasRodas.prototype[k];
Object.defineProperty(Triciclo.prototype, 'pose', Object.getOwnPropertyDescriptor(DuasRodas.prototype, 'pose'));
// À pendura vai-se sentado no chão da caixa, de joelhos para cima e agarrado aos taipais
Triciclo.prototype.poseTras = function (b) { const B = b.bones, z = this.S.atras[1]; B[0].rotation.x = -0.12; B[1].rotation.x = 0.1; B[4].rotation.y = Math.sin(this.game.time * 0.7) * 0.4; prepara(b); for (const s of [1, -1]) { empunha(b, s, this.ponto(s * 0.62, 0.965, z + 0.2, t), this.rq, 0.1, 0.05, 0.9); perna(b, s, this.ponto(s * 0.17, 0.69, z + 0.56, t), 0.16, 0); } };
