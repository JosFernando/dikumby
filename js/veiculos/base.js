// Base dos veículos que não são carros: motas, triciclo, bicicleta, helicóptero e avião.
// step() corre 120 vezes por segundo, por isso aqui não se criam objectos: tudo usa vectores partilhados.
import * as THREE from 'three';
import { R, G } from '../physics.js';
import { damp } from '../util.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Y = V(0, 1, 0), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), ZERO = { x: 0, y: 0, z: 0 }, tl = V();
// Força e binário do passo actual, no mundo
export const F = V(), T = V();
// Quem está sentado numa mota não choca com ela enquanto cai: grupo dos veículos sem os corpos caídos
const SEM_CAIDOS = ((2 << 16) | (0xffff & ~16)) >>> 0;

export class VeiculoBase {
  // o = { caixas: [[hx, hy, hz, x, y, z]…], com: [y, z], inercia: [ix, iy, iz], soYaw, atrito }
  constructor(game, S, pos, yaw, cor, o) {
    Object.assign(this, { game, S, kind: S.kind, color: cor || S.cor || '#8a8a8a', health: 100, dents: 0, dead: false, removed: false, keep: false, driver: null, moved: true, speed: 0, fwdSpeed: 0, steer: 0, load: 0, airT: 0, sub: 0, power: 0, gear: 1, rpm: 0, nitro: 1, nitroOn: false, lightsOn: false, siren: false, hazard: false, cable: null, pancada: 0 });
    this.contacts = 0; this.som = { tipo: S.som, rot: 0, carga: 0 }; this.ctl = { throttle: 0, brake: 0, steer: 0, hand: 1, nitro: false };
    this.pos = V().copy(pos); this.quat = new THREE.Quaternion().setFromAxisAngle(Y, yaw); this.pp = this.pos.clone(); this.pq = this.quat.clone(); this.rp = this.pos.clone(); this.rq = this.quat.clone();
    this.vel = V(); this.g = V(); this.w = V(); this.fwd = V(Math.sin(yaw), 0, Math.cos(yaw)); this.up = V(0, 1, 0); this.lf = V(Math.cos(yaw), 0, -Math.sin(yaw));
    const W = game.phys.world, m = S.mass, d = R.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }).setAngularDamping(o.travaRot ?? 0.4)
      .setAdditionalMassProperties(m, { x: 0, y: o.com[0], z: o.com[1] }, { x: o.inercia[0], y: o.inercia[1], z: o.inercia[2] }, { x: 0, y: 0, z: 0, w: 1 });
    this.body = W.createRigidBody(d); this.body.userData = this; if (o.soYaw) this.body.setEnabledRotations(false, true, false, true);
    this.cols = o.caixas.map(([hx, hy, hz, x, y, z]) => { const c = W.createCollider(R.ColliderDesc.roundCuboid(hx - 0.05, hy - 0.05, hz - 0.05, 0.05).setTranslation(x, y, z).setDensity(0).setFriction(o.atrito ?? 0.3).setRestitution(0.08).setCollisionGroups(G.VEH).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(m * 24), this.body); game.phys.own(c, this); return c; });
    // Malha: um grupo com a versão de perto (peças que mexem) e a de longe (uma só malha)
    this.mat = game.M.makeCar(this.color); this.uL = this.mat.userData.uL.value; this.mat.userData.uDirt.value = 0.12;
    this.mesh = new THREE.Group(); this.perto = new THREE.Group(); this.mesh.add(this.perto); this.longe = null; game.scene.add(this.mesh); game.vehicles.add(this); (game.meusV ||= new Set()).add(this);
  }
  peca(geo, x = 0, y = 0, z = 0, pai = this.perto, mat = this.mat, sombra = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sombra; m.receiveShadow = sombra; pai.add(m); return m; }
  poeLonge(geo) { this.longe = new THREE.Mesh(geo, this.mat); this.longe.visible = false; this.longe.castShadow = true; this.mesh.add(this.longe); }
  local(p, o = V()) { return o.copy(p).sub(this.pos).applyQuaternion(q.copy(this.quat).invert()); }
  world(p, o = V()) { return o.copy(p).applyQuaternion(this.quat).add(this.pos); }
  // Ponto do veículo desenhado neste fotograma (já com inclinação)
  ponto(x, y, z, o) { return o.set(x, y, z).applyQuaternion(this.rq).add(this.rp); }
  dent(P, N, dv) { this.dents++; this.pancada = Math.max(this.pancada, dv); }
  paint(c) { this.color = c; this.mat.userData.uPaint.value.set(c); }
  repair() { this.health = 100; this.dead = false; this.burn = 0; this.nitro = 1; this.dents = 0; this.paint(this.cor0 || this.color); }
  teleport(x, y, z, yaw) { const b = this.body; b.setTranslation({ x, y, z }, true); b.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true); b.setLinvel(ZERO, true); b.setAngvel(ZERO, true); this.pos.set(x, y, z); this.pp.copy(this.pos); this.rp.copy(this.pos); this.quat.setFromAxisAngle(Y, yaw); this.pq.copy(this.quat); this.rq.copy(this.quat); this.fwd.set(Math.sin(yaw), 0, Math.cos(yaw)); this.up.set(0, 1, 0); this.vel.set(0, 0, 0); this.pancada = 0; }
  get podeEndireitar() { return this.speed < 6 && (!!this.caida || this.up.y < 0.55); }
  endireita() { if (!this.podeEndireitar) return false; this.flip(); return true; }
  flip() { this.teleport(this.pos.x, this.pos.y + 0.5, this.pos.z, Math.atan2(this.fwd.x, this.fwd.z)); }
  remove() { const g = this.game; if (this.removed) return; this.removed = true; this.capsula(false); this.larga?.(); for (const c of this.cols) g.phys.disown(c); g.phys.world.removeRigidBody(this.body); g.scene.remove(this.mesh); this.mat.dispose(); g.vehicles.delete(this); g.meusV.delete(this); g.onVehicleRemoved?.(this); }
  // Lê o corpo físico. Devolve false quando está a dormir e não há nada a fazer
  le(dt) {
    const b = this.body; this.pp.copy(this.pos); this.pq.copy(this.quat); if (b.isSleeping() && !this.driver && !this.cable) { this.speed = this.fwdSpeed = 0; this.vel.set(0, 0, 0); this.w.set(0, 0, 0); return false; }
    const p = b.translation(), r = b.rotation(), v = b.linvel(), w = b.angvel(); this.pos.set(p.x, p.y, p.z); this.quat.set(r.x, r.y, r.z, r.w); this.g.set(v.x, v.y, v.z).sub(this.vel).multiplyScalar(1 / dt / 9.81); this.vel.set(v.x, v.y, v.z); this.w.set(w.x, w.y, w.z); this.speed = this.vel.length();
    this.fwd.set(0, 0, 1).applyQuaternion(this.quat); this.up.set(0, 1, 0).applyQuaternion(this.quat); this.lf.set(1, 0, 0).applyQuaternion(this.quat); this.fwdSpeed = this.vel.dot(this.fwd); F.set(0, 0, 0); T.set(0, 0, 0); this.pancada = damp(this.pancada, 0, 6, dt); return true;
  }
  aplica() { if (this.cable) this.cable.apply(this, F, T, tl.copy(this.pos)); const b = this.body, wk = !!this.driver || !!this.cable; b.resetForces(false); b.resetTorques(false); b.addForce(F, wk); b.addTorque(T, wk); }
  // Quem voa desliga a cápsula do jogador, que senão anda por baixo a empurrar carros
  capsula(d) { if (d === !!this.semCaps) return; this.semCaps = d; this.game.player?.cl.setEnabled(!d); }
  // Passa pelos outros sem lhes bater (só o chão e as paredes contam)
  fantasma(on) { if (!!this.fant === on) return; this.fant = on; for (const c of this.cols) c.setCollisionGroups(on ? G.FANT : G.VEH); }
  // Binário que leva o corpo à atitude pedida: inclinar > 0 = nariz para baixo, rolar < 0 = para a esquerda (rad); guinar em rad/s, + = esquerda
  atitude(inclinar, rolar, guinar, k, c) { const I = this.S.in; q.setFromEuler(e1.set(inclinar, Math.atan2(this.fwd.x, this.fwd.z), rolar)).multiply(q2.copy(this.quat).invert()); const s = q.w < 0 ? -2 : 2; T.x += I * (q.x * s * k - this.w.x * c); T.z += I * (q.z * s * k - this.w.z * c); T.y += I * (guinar - this.w.y) * c; }
  posicao(a) { this.rp.lerpVectors(this.pp, this.pos, a); this.rq.slerpQuaternions(this.pq, this.quat, a); }
  // Troca entre perto e longe, com folga para não piscar na fronteira
  detalhe(lim) { const c = this.game.camera.position, d = this.rp.distanceTo(c); this.dCam = d; if (!this.longe) return; const l = this.longe.visible, novo = l ? d > lim * 0.92 : d > lim; if (novo !== l || this.semLod !== false) { this.semLod = false; this.longe.visible = novo; this.perto.visible = !novo; } }
  // Atira o jogador do veículo com esta velocidade: o corpo sai de onde estava sentado, já na pose em que ia
  ejecta(v) {
    const g = this.game, p = g.player; if (p.car !== this || this.remoto) return; if (g.cable && this.cable === g.cable) p.dropCable(); this.driver = null; this.abandoned = true; const c = this.ctl; c.throttle = c.brake = c.steer = 0; c.hand = 1; c.nitro = false; this.nitroOn = false; p.car = null; p.jp = null; p.st = 'foot'; p.pos.copy(p.b.root.position); p.pos.y += 0.12; p.yaw = Math.atan2(this.fwd.x, this.fwd.z); this.capsula(false); this.semRag(0.9);
    p.ragdoll(v.clone(), V(0, 0.3, 0)); g.missions?.onExit?.(this); g.n?.avisa('saiuCarro', this);
  }
  semRag(seg) { for (const c of this.cols) c.setCollisionGroups(SEM_CAIDOS); this.ragT = seg; }
  render(a, dt) { if (this.ragT > 0 && (this.ragT -= dt) <= 0) for (const c of this.cols) c.setCollisionGroups(this.fant ? G.FANT : G.VEH); this.posicao(a); this.mesh.position.copy(this.rp); this.mesh.quaternion.copy(this.rq); }
}

// Sombra de contacto debaixo do veículo: as de fx.js só servem carros. Chamar a partir de fx.extra
const mS = new THREE.Matrix4(), eS = new THREE.Euler(0, 0, 0, 'YXZ'), qS = new THREE.Quaternion(), pS = V(), sS = V();
export function sombra(g, x, y, z, yaw, larg, comp) { const B = g.fx.blob, n = B.count; if (n >= 64) return; B.setMatrixAt(n, mS.compose(pS.set(x, y + 0.03, z), qS.setFromEuler(eS.set(0, yaw, 0)), sS.set(larg, 1, comp))); B.count = n + 1; B.instanceMatrix.needsUpdate = true; }
