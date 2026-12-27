// Tudo o que se passa lá em cima, fora as aeronaves: pára-quedas, painel de voo, tecto de nuvens,
// limites do mundo, câmara nos olhos de quem conduz e o sopro do rotor em cima das pessoas.
import * as THREE from 'three';
import { GB, shade } from '../geo.js';
import { G } from '../physics.js';
import * as MAT from '../materials.js';
import { PLACES } from '../city.js';
import { waveHeight } from '../water.js';
import { clamp, damp, dampAngle, lerp, smooth, wrapAngle } from '../util.js';
import { el } from '../nucleo.js';
import { veste } from '../icones.js';
import { vento } from './voadores.js';
import { prepara, agarra, perna } from './maos.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), t1 = V(), t2 = V(), w = V(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), Y180 = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI);

// Fronteiras do mundo, sejam as do mapa antigo ou as do novo
export function limites(g) {
  const W = MAT.WORLD || 960, m = { x0: -W, x1: W, z0: -W, z1: W }; if (g.city.limites) return Object.assign(m, g.city.limites);
  if (PLACES.aeroporto) import('../mapa.js').then(o => { if (o.LADO) Object.assign(m, { x0: o.OX, x1: o.OX + o.LADO, z0: o.OZ, z1: o.OZ + o.LADO }); }).catch(() => {}); return m;
}

// ---------- A vela ----------
let VELA = null, SACO = null;
const NASCER = ['#7a1f1a', '#c8391f', '#e8641f', '#f2a01f', '#f7d34a'];
function geoVela() {
  if (VELA) return VELA; const g = new GB('aK', 4), e = [-1, 0, 0, 0], n = 9, R = 6.3, A = 0.72, C = [[1.5, 0], [1.05, 0.26], [0.1, 0.3], [-1.5, 0.02]], P = (k, j, b) => { const a = lerp(-A, A, k / (n * 2)), r = R + C[j][1] * (b ? 0 : 1) + (k % 2 ? 0.09 : 0) * (b ? 0 : 1) - (b ? 0.03 : 0); return [Math.sin(a) * r, Math.cos(a) * r - 0.1 + C[j][0] * 0.09, C[j][0]]; };
  for (let k = 0; k < n * 2; k++) { const c = shade(NASCER[4 - Math.abs((k >> 1) - 4)], 0.9), a = lerp(-A, A, (k + 0.5) / (n * 2)), N = [Math.sin(a), Math.cos(a), 0], M = [-N[0], -N[1], 0], uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (let j = 0; j < 3; j++) g.quad(P(k, j), P(k, j + 1), P(k + 1, j + 1), P(k + 1, j), N, uv, c, e); g.quad(P(k, 0, 1), P(k + 1, 0, 1), P(k + 1, 3, 1), P(k, 3, 1), M, uv, c.map(v => v * 0.8), e); g.quad(P(k, 0), P(k + 1, 0), P(k + 1, 0, 1), P(k, 0, 1), [0, 0, 1], uv, c.map(v => v * 0.25), e); }
  // Nove caixas, dez costelas: dois cordões por costela até às correias dos ombros
  for (let i = 0; i <= n; i++) for (const j of [0, 3]) { const p = P(i * 2, j, 1), s = i < 5 ? -1 : 1; g.tube([[s * 0.2, 0.42, j ? -0.05 : 0.07], p], 0.007, 3, [0.7, 0.68, 0.62], e); } for (const s of [1, -1]) for (const z of [0.05, -0.05]) g.tube([[s * 0.17, -0.05, z * 0.6], [s * 0.2, 0.44, z]], 0.014, 4, [0.03, 0.03, 0.035], e); for (const s of [1, -1]) g.tube([[s * 0.205, 0.44, 0.0], [s * 0.25, 0.4, 0.03], [s * 0.24, 0.345, 0.03], [s * 0.2, 0.36, 0.0]], 0.011, 4, shade('#e8641f', 0.9), e);
  return VELA = g.build();
}
function geoSaco() {
  if (SACO) return SACO; const g = new GB('aK', 4), e = [-1, 0, 0, 0], p = shade('#1d2a30', 0.8), l = shade('#e8641f', 0.9); g.cbox(0, -0.09, -0.165, 0.31, 0.42, 0.12, p, e); g.cbox(0, -0.04, -0.235, 0.24, 0.24, 0.04, p, e); g.cbox(0, 0.06, -0.232, 0.25, 0.04, 0.055, l, e); g.cbox(0, -0.2, -0.228, 0.25, 0.025, 0.05, l, e);
  for (const s of [1, -1]) g.tube([[s * 0.1, 0.1, -0.12], [s * 0.115, 0.158, -0.02], [s * 0.112, 0.1, 0.085], [s * 0.112, -0.02, 0.122], [s * 0.135, -0.15, 0.075], [s * 0.15, -0.25, -0.08]], [0.017, 0.019, 0.017, 0.016, 0.015, 0.014], 5, l, e); g.tube([[0.11, 0.03, 0.118], [0, 0.026, 0.126], [-0.11, 0.03, 0.118]], 0.012, 4, l, e); return SACO = g.build();
}
// Uma vela no ar: serve para o jogador e para os amigos
export class Vela {
  constructor(g) { this.g = g; this.m = new THREE.Mesh(geoVela(), g.M.pano); this.m.castShadow = true; this.m.visible = false; g.scene.add(this.m); this.k = 0; }
  // k = 0 fechada, 1 aberta; gir = inclinação da volta; trava = 0..1 puxar as pontas
  poe(x, y, z, yaw, k, gir = 0, trava = 0, balanco = 0) { const m = this.m, g = this.g, ab = k < 1 ? 0.08 + 0.92 * smooth(0, 1, k) + Math.sin(k * 9) * 0.1 * (1 - k) : 1, r = Math.sin(g.time * 5.3) * 0.004; m.visible = k > 0.02; m.position.set(x, y, z); m.quaternion.setFromEuler(e1.set(-0.05 - trava * 0.16 + balanco * 0.5, yaw, gir * 0.42)); m.scale.set(ab * (1 + r), lerp(0.75, 1, smooth(0, 0.6, k)), lerp(0.3, 1, smooth(0.1, 0.9, k)) * (1 - trava * 0.06)); }
  // Depois de pousar cai para trás e murcha
  murcha(dt, chao) { const m = this.m; if (!this.cai) this.cai = { t: 0, x: m.position.x, y: m.position.y, z: m.position.z, yaw: e1.setFromQuaternion(m.quaternion).y }; const c = this.cai, k = Math.min(1, (c.t += dt) / 1.5), s = smooth(0, 1, k); m.position.set(c.x - Math.sin(c.yaw) * 5.2 * s, lerp(c.y, chao - 0.35, s), c.z - Math.cos(c.yaw) * 5.2 * s); m.quaternion.setFromEuler(e1.set(-1.15 * s, c.yaw, 0.1 * s)); m.scale.set(1 - 0.25 * s, 1 - 0.86 * s, 1 - 0.1 * s); return c.t > 5; }
  tira() { this.g.scene.remove(this.m); }
}

// ---------- Saltar, cair, abrir, planar, pousar ----------
export class Paraquedas {
  constructor(g) { this.g = g; this.st = 0; this.v = V(); this.yaw = 0; this.gir = 0; this.k = 0; this.trava = 0; this.t = 0; this.bal = 0; this.alto = 99; this.velas = []; this.puxa = V(); }
  get activo() { return this.st > 0; }
  // Sai de uma aeronave em voo. Devolve falso se estiver baixo de mais
  salta(v) {
    const g = this.g, p = g.player; if (p.car !== v) return false; const lado = v.lf, meu = !v.remoto; if (g.cable && v.cable === g.cable) p.dropCable();
    if (meu) { const ok = !v.dead && v.health > 22 && !v.molhado; v.driver = ok ? 'auto' : null; v.auto = ok ? { sobe: 0, my: 0, st: 0, guina: 0, gas: 0 } : null; v.ai = null; v.abandoned = true; const c = v.ctl; c.throttle = c.brake = c.steer = c.hand = 0; v.nitroOn = false; v.capsula?.(false); v.semRag?.(1.2); }
    p.car = null; p.jp = null; p.st = 'foot'; t1.copy(v.rp).addScaledVector(lado, v.S.W * 0.5 + 0.75).addScaledVector(v.up, -0.9); this.v.copy(v.vel).addScaledVector(lado, 2.4); this.v.y -= 0.6; this.comeca(t1.x, t1.y, t1.z, Math.atan2(v.fwd.x, v.fwd.z)); g.missions?.onExit?.(v); g.n.avisa('saiuCarro', v); return true;
  }
  comeca(x, y, z, yaw) {
    const g = this.g, p = g.player; this.st = 1; this.t = 0; this.k = 0; this.gir = 0; this.trava = 0; this.flare = 1; this.y0 = y; this.yaw = yaw; this.passo = 0; this.meu = g.n.comeca('paraquedas', () => this.fim()); p.place(x, y, z); p.yaw = yaw; p.grounded = false; p.b.root.visible = true; p.guia = this.g_ ||= dt => this.guia(dt); this.saco(p.b); g.audio.burst?.(0.5, 300, 900, 0.16, 'bandpass'); g.n.dicaT = 0; g.n.dicaP = 0; g.n.ensina('t:queda');
  }
  saco(b) { if (this.mo?.parent) return; this.mo = new THREE.Mesh(geoSaco(), this.g.M.pano); this.mo.castShadow = true; b.bones[2].add(this.mo); this.mo.position.set(0, 0.02, 0); }
  // Distância dos pés ao chão ou à água
  altura() { const g = this.g, P = g.player.pos, h = g.phys.cast(P.x, P.y + 0.6, P.z, 0, -1, 0, 260, G.RAY_WHEEL), mar = g.city.inCity(P.x, P.z) ? -99 : waveHeight(P.x, P.z, g.time), a = h ? h.timeOfImpact - 0.6 : 260; this.mar = P.y - mar < a; this.normal = h; return Math.min(a, P.y - mar); }
  abre(auto) { if (this.st !== 1) return; const g = this.g; this.st = 2; this.k = 0; this.vela ||= new Vela(g); this.vela.cai = null; g.audio.burst?.(0.35, 900, 160, 0.4); g.audio.burst?.(0.16, 200, 80, 0.5, 'lowpass', 0.7, 0.42); g.player.cam.shake = 0.9; g.n.dicaT = 0; g.n.dicaP = 0; g.n.ensina('t:vela'); if (auto) g.hud.toast('A vela abriu sozinha, por segurança', 'alerta'); }
  guia(dt) {
    const g = this.g, p = g.player, I = g.input, P = p.pos, v = this.v, preso = g.cut || g.menuOpen, mx = preso ? 0 : I.moveX, my = preso ? 0 : I.moveY; this.t += dt; vento(g, w); const alto = this.alto = this.altura();
    if (this.st === 1) {
      // De barriga para baixo cai-se a 50 m/s; de cabeça, mais depressa e para a frente
      const vt = my > 0.2 ? 62 : my < -0.2 ? 46 : 52, frente = my > 0.2 ? 19 : my < -0.2 ? 1 : 7; this.yaw -= mx * 1.7 * dt; this.gir = damp(this.gir, mx, 4, dt); v.y += (-9.81 + (v.y < 0 ? 1 : -1) * 9.81 * v.y * v.y / (vt * vt)) * dt; const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); v.x = damp(v.x, fx * frente + w.x, 0.6, dt); v.z = damp(v.z, fz * frente + w.z, 0.6, dt); p.cam.shake = Math.max(p.cam.shake, clamp(-v.y / 52, 0, 1) * 0.32);
      if (this.t > 0.45 && !preso && I.jump) this.abre(); else if (this.t > 0.75 && alto < 58 + Math.max(0, -v.y - 12) * 1.15) this.abre(true);
    } else {
      this.k = Math.min(1, this.k + dt / 1.05); if (this.k >= 1) this.st = 3; const pica = Math.max(0, my), trava = Math.max(0, -my); this.trava = damp(this.trava, trava, 6, dt); this.gir = damp(this.gir, mx, 2.6, dt); this.yaw -= this.gir * 1.05 * this.k * dt * (1 - this.trava * 0.35);
      // Travar perto do chão levanta a vela durante segundo e meio: é o toque macio da aterragem
      const f = trava > 0.5 && alto < 7 && this.flare > 0; if (f) this.flare -= dt / 1.7; else if (trava < 0.2) this.flare = Math.min(1, this.flare + dt * 0.4); const ajuda = alto < 3 && !trava ? 2.4 : 0, desce = f ? 1.2 : 4.5 + pica * 2.8 + Math.abs(this.gir) * 1.5 - trava * (alto < 7 ? -0.8 : 1.3) - ajuda, vf = lerp(8.8, 12.8, pica) * (1 - this.trava * (f ? 0.72 : 0.5));
      const a = lerp(1.4, 2.6, this.k); v.y = damp(v.y, -desce + w.y * 0.4, this.k < 1 ? lerp(0.9, 3.2, this.k) : 2.4, dt); v.x = damp(v.x, Math.sin(this.yaw) * vf + w.x * 0.8, a * 0.62, dt); v.z = damp(v.z, Math.cos(this.yaw) * vf + w.z * 0.8, a * 0.62, dt); this.bal = damp(this.bal, (pica - this.trava) * 0.22 + Math.sin(g.time * 1.3) * 0.03, 2.2, dt);
    }
    // Mexe a cápsula para não atravessar paredes
    const ox = P.x, oz = P.z; p.rb.setTranslation({ x: P.x, y: P.y + 0.88, z: P.z }, true); p.cc.computeColliderMovement(p.cl, { x: v.x * dt, y: v.y * dt, z: v.z * dt }, undefined, G.CHAR); const m = p.cc.computedMovement(); P.x += m.x; P.y += m.y; P.z += m.z; const L = g.n.m.transportes?.mundo; if (L) { P.x = clamp(P.x, L.x0 + 26, L.x1 - 26); P.z = clamp(P.z, L.z0 + 26, L.z1 - 26); } p.rb.setTranslation({ x: P.x, y: P.y + 0.88, z: P.z }, true); p.speed = Math.hypot(v.x, v.z); p.vel.set(v.x, 0, v.z); p.yaw = dampAngle(p.yaw, this.yaw, 9, dt); p.air = 1; p.swim = false; p.st === 'foot' && this.corpo(dt);
    const quer = Math.hypot(v.x, v.z) * dt, fez = Math.hypot(P.x - ox, P.z - oz), parede = quer > 0.02 && fez < quer * 0.35, chao = p.cc.computedGrounded() || (alto < 0.05 && !this.mar);
    if (chao) { this.pousa(); return; } if (this.mar && alto < -0.85) { this.pousa(true); return; } if (parede && Math.hypot(v.x, v.z) > 5.5) { v.multiplyScalar(-0.25); v.y = -2; this.larga(P.y - Math.max(0, alto)); const k = V(v.x, -1, v.z); this.acaba(); p.ragdoll(k, V(0, 0.4, 0)); p.hurt(14); g.audio.golpe ? g.audio.golpe('queda', 1, P.x, P.y, P.z) : g.audio.hit?.(); }
  }
  pousa(mar) {
    const g = this.g, p = g.player, v = this.v, vz = -v.y, vh = Math.hypot(v.x, v.z), y = p.pos.y - Math.max(0, this.alto), aberta = this.st > 1; this.ult = { vz, vh, x: p.pos.x, z: p.pos.z, aberta, suave: this.flare < 0.97 && vz < 2.6 };
    if (mar) { this.larga(p.pos.y); this.acaba(); g.fx.splash(p.pos, 16, 1.6); g.audio.burst?.(0.4, 700, 200, 0.4); if (vz > 16) p.hurt((vz - 16) * 3); g.n.avisa('paraquedas', this.ult); return; }
    if (vz > 7.5 || vh > 14.5) { const k = V(v.x * 0.5, 0.6, v.z * 0.5); this.larga(y); this.acaba(); p.ragdoll(k, V(0, 0.3, 0)); p.hurt((vz - 5) * 6); g.audio.hit?.(); g.n.avisa('paraquedas', this.ult); return; }
    this.larga(y); this.acaba(); p.place(p.pos.x, y + 0.02, p.pos.z); p.yaw = this.yaw; p.grounded = true; p.vel.set(v.x * 0.55, 0, v.z * 0.55); g.audio.step?.(); g.audio.burst?.(0.3, 500, 140, 0.2); if (aberta) { g.hud.toast(this.ult.suave ? 'Aterragem de pena' : 'Pés no chão', 'bom'); g.n.avisa('paraquedas', this.ult); }
  }
  larga(chao) { if (this.vela?.m.visible) { this.vela.chao = chao; this.velas.push(this.vela); this.vela = null; } }
  acaba() { const g = this.g; if (!this.st) return; this.st = 0; if (this.meu && g.n.act?.nome === 'paraquedas') g.n.acaba('pousou'); else this.fim(); }
  fim() { const p = this.g.player; this.st = 0; if (p.guia === this.g_) p.guia = null; if (this.mo) { this.mo.removeFromParent(); this.mo = null; } if (this.vela) this.vela.m.visible = false; }
  // Pose: barriga para baixo de braços abertos, ou pendurado nas correias com as mãos nos punhos
  corpo(dt) {
    const p = this.g.player, b = p.b, P = p.pos, t = this.g.time, R = b.root, ab = smooth(0.1, 0.8, this.st === 1 ? 0 : this.k), deita = (this.st === 1 ? smooth(0.1, 0.9, this.t) : 1) * (1 - ab); b.pose(dt, { air: true }); R.quaternion.setFromEuler(e1.set(lerp(-this.bal, 1.34 + (this.g.input.moveY > 0.2 ? 0.5 : 0), deita), p.yaw, (this.gir || 0) * lerp(0.34, 0.5, deita))); const h = lerp(1.42, 0.95, deita); R.position.set(P.x, P.y + h, P.z).sub(t1.set(0, h, 0).applyQuaternion(R.quaternion)); prepara(b);
    const tr = Math.sin(t * 13) * 0.012 * deita, B = b.bones; B[4].rotation.set(-0.62 * deita + 0.12 * ab, 0, 0); for (const s of [1, -1]) {
      t2.set(s * lerp(0.62, 0.245, ab), lerp(1.52 + tr, 1.77 - this.trava * 0.4 - (s * this.gir < 0 ? Math.abs(this.gir) * 0.3 : 0), ab), lerp(-0.14, 0.04, ab)); agarra(b, s, R.localToWorld(t2), 0.35, 0, 0);
      t2.set(s * lerp(0.2, 0.11, ab), lerp(0.2 + tr, 0.1 + this.trava * 0.22, ab), lerp(-0.34, 0.12 + this.trava * 0.32 + Math.sin(t * 1.7 + s) * 0.03, ab)); perna(b, s, R.localToWorld(t2), 0.1, lerp(0.9, 0.25, ab));
    }
  }
  update(dt) {
    const g = this.g, p = g.player; if (this.st && (p.car || p.st !== 'foot' || g.dying || g.state !== 'play')) { this.larga(p.pos.y); this.acaba(); }
    if (this.st > 1) { this.vela ||= new Vela(g); t1.set(0, 1.42, -0.04).applyQuaternion(p.b.root.quaternion).add(p.b.root.position); this.vela.poe(t1.x, t1.y, t1.z, p.yaw, this.k, this.gir, this.trava, this.bal); }
    for (let i = this.velas.length - 1; i >= 0; i--) if (this.velas[i].murcha(dt, this.velas[i].chao)) { this.velas[i].tira(); this.velas.splice(i, 1); }
    if (this.st) { const s = -this.v.y; this.som = damp(this.som || 0, clamp(s / 50, 0, 1), 3, dt); if ((this.passo -= dt) < 0) { this.passo = 0.16; g.audio.burst?.(0.3, 420 + this.som * 900, 300 + this.som * 500, 0.03 + this.som * 0.12, 'bandpass', 0.6); } }
    g.n.poe('pq', this.st ? [this.st, Math.round(this.yaw * 100) / 100, Math.round(this.gir * 10) / 10] : null);
  }
  // Câmara mais atrás, para se ver a vela e o chão
  depois(dt) { const g = this.g, c = g.camera, p = g.player; this.rec = damp(this.rec || 0, this.st === 0 || p.cam.mode === 2 ? 0 : this.st === 1 ? 2.6 : 5.4, 2.4, dt); if (this.rec < 0.05) return; c.getWorldDirection(t1); if (this.st && p.cam.idle > 1.6) { p.cam.yaw = dampAngle(p.cam.yaw, this.yaw, 1.8, dt); p.cam.pitch = damp(p.cam.pitch, this.st === 1 ? 0.62 : 0.3, 1.2, dt); } const h = g.phys.cast(c.position.x, c.position.y, c.position.z, -t1.x, -t1.y, -t1.z, this.rec + 0.3, G.RAY_CAM); c.position.addScaledVector(t1, -(h ? Math.max(0, h.timeOfImpact - 0.3) : this.rec)); if (this.st === 1) { c.fov = damp(c.fov, 76, 3, dt); c.updateProjectionMatrix(); } }
}

// ---------- Câmara nos olhos (tecla C até à terceira): vê-se do sítio da cabeça ----------
export function olhos(g, v, dt, M) {
  const p = g.player, C = p.cam, c = g.camera, b = p.b, cab = b.bones[4], on = !!v && C.mode === 2 && !v.remoto && p.car === v && b.root.visible; if (M.semCabeca && (M.semCabeca !== b || !on)) { M.semCabeca.bones[4].scale.setScalar(1); M.semCabeca = null; } if (!on) return false; if (!M.semCabeca) { cab.scale.setScalar(0.001); M.semCabeca = b; }
  b.root.updateMatrixWorld(true); cab.getWorldPosition(t1); const olha = C.idle < 1.6 ? wrapAngle(C.yaw - Math.atan2(v.fwd.x, v.fwd.z)) : 0, alto = C.idle < 1.6 ? C.pitch - 0.14 : 0; M.olha = damp(M.olha || 0, clamp(olha, -2.2, 2.2), 14, dt); M.alto = damp(M.alto || 0, alto, 14, dt);
  // Na mota o horizonte só acompanha metade da inclinação, que é como a cabeça faz
  e1.setFromQuaternion(v.rq); const s = v.boat && !v.voa ? 0.45 : v.voa ? 0.85 : 0.5, duas = v.S.comando === 'guiador' || !v.boat, baixo = duas ? 0.2 : 0.07; q1.setFromEuler(e1.set(e1.x * (v.voa ? 0.9 : 0.6), e1.y, e1.z * s)); t2.set(0, 0.11, 0.11).applyQuaternion(q1); c.position.copy(t1).add(t2); q2.setFromEuler(e1.set(-baixo - M.alto, M.olha, 0)); c.quaternion.copy(q1).multiply(Y180).multiply(q2); c.fov = damp(c.fov, 70 + clamp(v.speed * 0.25, 0, 16), 5, dt); c.updateProjectionMatrix(); return true;
}

// ---------- Painel de voo ----------
const CSS = `#voo{position:absolute;right:20px;bottom:250px;width:184px;font:400 15px/1.15 var(--text,sans-serif);color:var(--salt);text-shadow:0 1px 3px rgba(0,0,0,.7);display:grid;gap:3px}
#voo[hidden]{display:none}#voo b{font:400 34px/1 var(--sign,sans-serif);display:flex;align-items:baseline;gap:5px;justify-content:flex-end}#voo b small{font-size:15px;opacity:.8}
#voo p{margin:0;display:flex;justify-content:space-between;gap:8px;background:rgba(14,20,24,.5);padding:3px 8px;border-radius:3px}#voo p em{font-style:normal;font-variant-numeric:tabular-nums}
#voo .mau{background:var(--lat);color:#fff}#voo i{display:block;height:5px;background:rgba(247,241,227,.22);position:relative;border-radius:2px;overflow:hidden}#voo i:after{content:'';position:absolute;inset:0 auto 0 0;width:var(--v,0%);background:var(--foam)}
.mao.voo{display:none}#touch[data-voo] .mao.roda{display:none!important}#touch[data-voo] .mao.voo{display:block}#touch[data-voo=vela] .mao.pe,#touch[data-voo=queda] .mao.pe,#touch[data-voo=passeio] .mao{display:none!important}
#touch .mao.voo [data-so]{display:none}#touch[data-voo=heli] .mao.voo [data-so~=heli],#touch[data-voo=aviao] .mao.voo [data-so~=aviao],#touch[data-voo=vela] .mao.voo [data-so~=vela],#touch[data-voo=queda] .mao.voo [data-so~=queda]{display:grid}`;
export class PainelVoo {
  constructor(g) {
    this.g = g; g.n.estilo('voo', CSS); const E = this.e = el('div'); E.id = 'voo'; E.hidden = true; this.alt = el('b'); this.altT = document.createTextNode('0'); this.alt.append(this.altT, el('small', '', 'm')); this.vs = el('p'); this.vsT = el('em'); this.vs.append(el('span', '', 'Sobe'), this.vsT); this.ru = el('p'); this.ruT = el('em'); this.ruN = el('span', '', 'Rumo'); this.ru.append(this.ruN, this.ruT); this.av = el('p', 'mau'); this.av.hidden = true; this.ba = el('i'); E.append(this.alt, this.vs, this.ru, this.av, this.ba); document.querySelector('#hud').append(E); this.t = 0;
    // Botões de voo no telemóvel, no lugar dos do carro
    const T = document.querySelector('#touch'), m = el('div', 'mao voo'); this.toque = T; for (const [k, i, t, so, c] of [['Space', 'sobe', 'Subir', 'heli aviao', 'gr sobe'], ['ShiftLeft', 'desce', 'Descer', 'heli aviao', 'gr desce'], ['KeyW', 'acelera', 'Acelerar', 'aviao', 'gr anda'], ['KeyS', 'trava', 'Cortar o motor', 'aviao', 'gr trava'], ['KeyE', 'rodaD', 'Rodar para a direita', 'heli', 'gr'], ['KeyQ', 'rodaE', 'Rodar para a esquerda', 'heli', 'gr'], ['KeyF', 'sai', 'Sair', 'heli aviao', ''], ['Space', 'paraquedas', 'Abrir', 'queda', 'gr sobe'], ['KeyS', 'trava', 'Travar', 'vela', 'gr desce']]) { const b = el('button', c); b.type = 'button'; b.dataset.k = k; b.dataset.so = so; veste(b, i, t); m.append(b); if (k === 'KeyF') this.bF = b; } T?.append(m);
  }
  modo(m) { if (m === this.m) return; this.m = m; const T = this.toque; if (T) { if (m) T.dataset.voo = m; else delete T.dataset.voo; for (const k of ['KeyW', 'KeyS', 'Space', 'ShiftLeft', 'KeyQ', 'KeyE']) if (this.g.input.touch.on) this.g.input.k[k] = 0; } }
  update(dt, v, pq, passeio) {
    const g = this.g, ar = v?.voa ? v : null, on = (!!ar || pq.st > 0) && !g.cut; this.modo(ar ? ar.remoto ? '' : ar.kind : pq.st === 1 ? 'queda' : pq.st ? 'vela' : passeio ? 'passeio' : ''); if (this.e.hidden === on) this.e.hidden = !on; if (!on || (this.t -= dt) > 0) return; this.t = 0.08; const alto = ar ? ar.altChao >= 89 || ar.altChao > 40 ? ar.pos.y - ar.S.patim + (g.city.inCity(ar.pos.x, ar.pos.z) ? 0 : 1.8) : ar.altChao : Math.max(0, pq.alto), vy = ar ? ar.vel.y : pq.v.y, yaw = ar ? Math.atan2(ar.fwd.x, ar.fwd.z) : pq.yaw, r = ((Math.round(180 - yaw * 57.2958) % 360) + 360) % 360, N = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(r / 45) % 8];
    this.altT.data = alto < 10 ? alto.toFixed(1).replace('.', ',') : Math.round(alto); this.vs.firstChild.textContent = vy < -0.15 ? 'Desce' : 'Sobe'; this.vsT.textContent = Math.abs(vy).toFixed(1).replace('.', ',') + ' m/s'; this.ruT.textContent = `${N} ${r}°`; let a = '';
    if (ar) { if (ar.dead) a = 'Avaria total'; else if (ar.molhado) a = 'Na água'; else if (ar.health < (ar.kind === 'heli' ? 22 : 18)) a = ar.kind === 'heli' ? 'Sem motor: desce e puxa no fim' : 'Sem motor: plana e escolhe o chão'; else if (ar.lim > 0.05) a = 'Volta para trás'; else if (ar.pos.y > ar.S.teto - 14) a = 'Tecto: não sobe mais'; else if (ar.perda > 0.25) a = 'Perda! Baixa o nariz, acelera'; else if (ar.kind === 'heli' && ar.rot < 0.7 && ar.driver === 'player') a = 'Rotor a ganhar rotações'; else if (vy < -7 && ar.altChao < 30) a = 'Desces depressa'; } else if (pq.st === 1 && pq.alto < 150) a = 'Abre a vela'; if (a !== this.a) { this.a = a; this.av.textContent = a; this.av.hidden = !a; }
    this.ba.hidden = !ar; if (ar) this.ba.style.setProperty('--v', Math.round((ar.kind === 'heli' ? ar.rot : ar.gas) * 100) + '%'); if (this.bF) { const s = !!ar && ar.altChao > 26; veste(this.bF, s ? 'paraquedas' : 'sai', s ? 'Saltar' : 'Sair'); } if (ar?.kind === 'aviao') this.ruN.textContent = ar.flaps > 0.75 ? 'Flaps 2' : ar.flaps > 0.25 ? 'Flaps 1' : 'Rumo'; else this.ruN.textContent = 'Rumo';
  }
}

// ---------- Nuvens do tecto ----------
export function nuvens(g, v, dt, M) {
  const S = v.S, k = smooth(S.teto - 60, S.teto - 5, v.pos.y); if (k < 0.02) return; M.nuvT = (M.nuvT || 0) + dt * (2 + k * 7); const n = 1 - g.sky.night * 0.82; while (M.nuvT > 1) { M.nuvT--; const a = Math.atan2(v.vel.x, v.vel.z) + (Math.random() - 0.5) * 2.4, d = 26 + Math.random() * 46, y = S.teto + 6 + (Math.random() - 0.35) * 26; g.fx.smoke.add({ x: v.pos.x + Math.sin(a) * d + v.vel.x * 0.8, y, z: v.pos.z + Math.cos(a) * d + v.vel.z * 0.8, vx: 1.4, vy: 0, vz: 0.8, l: 3.4 + Math.random() * 2, s0: 12 + Math.random() * 6, s1: 20 + Math.random() * 9, r: 0.93 * n, g: 0.95 * n, b: 0.98 * n, a: 0.1 + k * 0.22, drag: 0, grav: 0 }); }
  if (v.pos.y > S.teto - 8 && v.driver === 'player' && (M.avTecto || -99) < g.time - 25) { M.avTecto = g.time; g.hud.toast('Estás nas nuvens. Mais alto do que isto não sobe', 'alerta'); }
}
export function fronteira(g, v, M) { if (v.lim > 0.12 && v.driver === 'player' && (M.avLim || -99) < g.time - 14) { M.avLim = g.time; g.hud.toast('Aqui acaba o mapa. O vento empurra-te para casa', 'alerta'); } }

// ---------- O sopro do rotor: as pessoas seguram o chapéu e recuam ----------
const chapeu = (b, dt, e) => { const g = e.sopro?.g; if (!g || g.time > e.sopro.fim) { e.aposPose = null; e.sopro = null; return; } e.sopro.k = damp(e.sopro.k, g.time > e.sopro.fim - 0.4 ? 0 : 1, 7, dt); if (e.sopro.k < 0.25) return; prepara(b); b.bones[1].rotation.x += 0.16; b.bones[4].rotation.x += 0.24; b.bones[4].getWorldPosition(t1); t2.set(-0.07, 0.17, 0.05).applyQuaternion(b.root.quaternion).add(t1); agarra(b, -1, t2, 0.9, 0, 0); if (e.sopro.dois) { t2.set(0.14, -0.02, 0.2).applyQuaternion(b.root.quaternion).add(t1); agarra(b, 1, t2, 0.4, 0, 0); } };
export function sopro(g, v) {
  if (v.kind !== 'heli' || v.rot < 0.65 || v.altChao > 13) return; const x = v.pos.x, z = v.pos.z, y = v.pos.y - v.altChao - v.S.patim, r = 15 - v.altChao * 0.4; for (const e of g.peds.list) { const dx = e.pos.x - x, dz = e.pos.z - z, d = Math.hypot(dx, dz); if (d > r || Math.abs(e.pos.y - y) > 3 || e.st === 'rag' || e.gone) continue; if (e.sopro) e.sopro.fim = g.time + 1; else if (!e.aposPose) { e.sopro = { g, k: 0, fim: g.time + 1, dois: Math.random() < 0.45 }; e.aposPose = chapeu; } if (d < 7.5 && !e.keep && !e.officer && e.st !== 'flee' && e.st !== 'cower') { e.st = 'flee'; e.t = 0; e.long = false; e.fx = dx; e.fz = dz; } }
}
