// Dinâmica completa do automóvel a 120 Hz. Todas as forças são minhas; o Rapier resolve colisões.
// O aspecto (níveis, vidros, amolgadelas, portas, rodas) está em carros/visual.js; as fichas em carros/modelos.js.
import * as THREE from 'three';
import { R, G, DT } from './physics.js';
import { SPECS, carGeo } from './carbody.js';
import { clamp, lerp, damp, smooth, vnoise } from './util.js';
import { waveHeight } from './water.js';
import { BLINDAGEM } from './armas/lista.js';
import { Aspecto, WheelRenderer, enche, montra } from './carros/visual.js';
export { carGeo, WheelRenderer, enche, montra };

// Superfícies: aderência, resistência ao rolamento, irregularidade
export const SURF = { asphalt: [1, 0.012, 0], pave: [0.94, 0.016, 0.003], dirt: [0.72, 0.035, 0.022], sand: [0.58, 0.095, 0.02], car: [0.8, 0.02, 0] };
const PB = 1.885, PC = 1.45, pac = s => Math.sin(PC * Math.atan(PB * s));   // Fórmula mágica normalizada (pico em s=1)
const V = () => new THREE.Vector3(); const f = V(), up = V(), lf = V(), v = V(), w = V(), F = V(), Tq = V(), r = V(), pv = V(), n = V(), wf = V(), ws = V(), t1 = V(), t2 = V(), q = new THREE.Quaternion(), com = V();
// Ângulo máximo das rodas da frente conforme a velocidade (m/s). Os condutores artificiais usam a mesma conta
export const angMax = u => u > 52 ? 0.1 * Math.pow(52 / u, 0.8) : lerp(0.62, 0.1, Math.pow(clamp(u / 52, 0, 1), 0.62));

// Ajudas de quem joga: um pouco mais de goma do que a dos carros da rua, e quanto o carro segura sozinho quando se levanta o pé (no telemóvel segura mais)
const PEGA = 1.12, SOLTA = 0.085, SOLTAT = 0.13;

// Caixas de colisão: [meia largura, meia altura, meio comprimento, x, y, z, atrito, cantos redondos]
const CARGA = { caixa: [1.17, 1.12, 3.1], contentor: [1.2, 1.16, 3.6], basculante: [1.2, 1.1, 1.45], cisterna: [1.1, 1.1, 2.72], lixo: [1.17, 1.08, 3.05], reboque: [1.18, 0.86, 1.08], bombeiros: [1.18, 0.62, 2.62], valores: [1, 0.56, 2.42] };
function caixas(S) {
  const L = [], ent = (hx, y0, y1, z0, z1, x = 0, fr = 0.3, rd = 0.08) => L.push([hx, (y1 - y0) / 2, (z1 - z0) / 2, x, (y0 + y1) / 2, (z0 + z1) / 2, fr, rd]), l2 = S.L / 2, w2 = S.W / 2;
  if (S.obra === 'camiao') { const c = CARGA[S.carga], z1 = S.z0 - (S.carga === 'valores' || S.carga === 'bombeiros' ? 0 : 0.14); ent(Math.min(1, w2 - 0.1), 0.52, 1.1, -l2 + 0.03, S.z0 + 0.1); ent(w2 - 0.05, S.sill - 0.02, S.H > 2.55 ? 2.42 : S.H - 0.06, S.z0, S.z1 - 0.02); ent(c[0], c[1], c[2], -l2 + 0.02, z1, 0, 0.8, 0.03); if (S.carga === 'basculante') { for (const s of [1, -1]) ent(0.06, 1.45, 2.45, -l2 + 0.05, z1, s * (c[0] - 0.06), 0.4, 0.02); for (const z of [-l2 + 0.05, z1 - 0.1]) ent(c[0], 1.45, 2.45, z, z + 0.1, 0, 0.4, 0.02); } if (S.carga === 'reboque') ent(c[0], 1.08, 2.4, z1 - 0.12, z1); return L; }
  if (S.obra === 'autocarro') { ent(w2 - 0.03, 0.42, S.H - 0.06, -l2 + 0.03, l2 - 0.03, 0, 0.3, 0.12); return L; } if (S.obra === 'buggy') { ent(w2 - 0.12, 0.38, 0.84, -1.62, 1.68); ent(0.5, 0.84, 1.52, -0.66, 0.24); return L; }
  const y0 = S.sill + 0.12, y1 = Math.max(...S.deck.map(p => p[1])) - 0.05, zt = S.bed; if (zt) { const [a, b, fy] = zt; ent(w2, y0, y1, b, l2, 0, 0.3, 0.09); ent(w2, y0, fy, -l2, b, 0, 0.9, 0); for (const s of [1, -1]) ent(0.08, fy, y1, a, b, s * (w2 - 0.08), 0.3, 0); ent(w2, fy, y1, -l2, -l2 + 0.12, 0, 0.3, 0); } else ent(w2, y0, y1, -l2, l2, 0, 0.3, 0.09);
  const zc = (S.roof[0][0] + S.rr) / 2 * 0.4 + S.rr * 0.6, z2 = S.rf + (S.roof[S.roof.length - 1][0] - S.rf) * 0.35; ent(S.W * 0.39, y1 - 0.1, S.H, zc, z2, 0, 0.3, 0.09); return L;
}
// Modos de condução por classe: rapidez do volante, barra estabilizadora, travões, demora da caixa, quanto a traseira foge
const JEITO = { citadino: [14, 0.14, 1, 0.2, 0.9], berlina: [12.5, 0.16, 1.05, 0.2, 0.9], desportivo: [16, 0.6, 1.2, 0.11, 1.15], luxo: [10.5, 0.12, 1.05, 0.18, 0.8], jipe: [11.5, 0.2, 1, 0.2, 0.85], 'todo-o-terreno': [10.5, 0.05, 0.92, 0.26, 0.95], carrinha: [10.5, 0.1, 0.92, 0.26, 1], trabalho: [9.5, 0.1, 0.85, 0.28, 0.8], transporte: [9.5, 0.08, 0.82, 0.3, 0.8], pesado: [6.5, 0.08, 0.56, 0.42, 0.5], praia: [13.5, 0.1, 0.95, 0.2, 1.15], 'serviço': [13, 0.3, 1.12, 0.16, 0.95] };

export class Vehicle {
  constructor(game, kind, color, pos, yaw, o = {}) {
    this.game = game; this.kind = kind; const S = this.S = { travel: 0.2, ...SPECS[kind] }; this.color = color; this.o = o; this.health = 100; this.dents = 0; this.dead = false; this.nitro = 1; this.tune = 1; this.blinda = 0;
    this.ctl = { throttle: 0, brake: 0, steer: 0, hand: 0, nitro: false }; this.steer = 0; this.gear = 1; this.rpm = 900; this.shiftT = 0; this.speed = 0; this.fwdSpeed = 0; this.driver = null; this.lightsOn = false; this.airT = 0; this.slipFx = 0; this.sub = 0; this.engineOn = false; this.assist = 1; this.tick = (Math.random() * 2) | 0; this.siren = false; this.horn = 0; this.pisca = 0; this.der = 0; this.furos = 0; this.load = 0;
    this.J = JEITO[S.pesado ? 'pesado' : S.classe] || JEITO.berlina; this.som = { tipo: S.som || 'carro', rot: 0, carga: 0 };
    const W = game.phys.world, m = S.mass, H = Math.min(S.H, 2.4), cy = S.com[0], cz = S.com[1]; this.Iy = m / 12 * (S.W * S.W + S.L * S.L) * 0.95;
    const d = R.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }).setAngularDamping(0.12).setAdditionalMassProperties(m, { x: 0, y: cy, z: cz }, { x: m / 12 * (H * H + S.L * S.L) * 0.95, y: this.Iy, z: m / 12 * (S.W * S.W + H * H) * 1.25 }, { x: 0, y: 0, z: 0, w: 1 });
    const b = this.body = W.createRigidBody(d); b.userData = this; this.cols = []; for (const [hx, hy, hz, x, y, z, fr, rd] of caixas(S)) { const c = rd && hy > rd + 0.02 ? R.ColliderDesc.roundCuboid(hx - rd, hy - rd, hz - rd, rd) : R.ColliderDesc.cuboid(hx, hy, hz), k = W.createCollider(c.setTranslation(x, y, z).setDensity(0).setFriction(fr).setRestitution(0.1).setCollisionGroups(G.VEH).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(m * 24), b); game.phys.own(k, this); this.cols.push(k); }
    // Rodas
    const kS = S.k, comp0 = m * 9.81 / 4 / kS; this.kS = kS; const ax = S.W / 2 - S.tw / 2 - 0.02, Iw = 0.5 * (12 + m * 0.007) * S.R * S.R; this.wheels = [[1, S.zf, 0], [-1, S.zf, 0], [1, S.zr, 1], [-1, S.zr, 1]].map(([s, z, rear]) => ({ x: s * ax, z, side: s, rear, ay: S.R + S.travel - comp0, comp: comp0, omega: 0, rot: Math.random() * 6, steer: 0, hit: false, slip: 0, sr: 0, sa: 0, Fz: 0, surf: 'asphalt', cp: V(), cn: new THREE.Vector3(0, 1, 0), driven: S.drive === 'AWD' || (S.drive === 'RWD') === !!rear, I: Iw, furo: 0 }));
    this.nd = this.wheels.filter(k => k.driven).length;
    this.pos = V().copy(pos); this.quat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw); this.pp = this.pos.clone(); this.pq = this.quat.clone(); this.rp = this.pos.clone(); this.rq = this.quat.clone(); this.vel = V(); this.fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); this.up = new THREE.Vector3(0, 1, 0); this.g = V();
    // Visual
    this.asp = new Aspecto(this, o); this.mat = this.asp.mat; this.uL = this.mat.userData.uL.value; this.mesh = this.asp.mesh; this.mesh.position.copy(this.pos); this.mesh.quaternion.copy(this.quat); if (S.candongo) this.placa = this.asp; game.vehicles.add(this);
  }
  remove() { if (this.removed) return; const g = this.game; for (const c of this.cols) g.phys.disown(c); g.phys.world.removeRigidBody(this.body); g.vehicles.delete(this); this.removed = true; g.onVehicleRemoved?.(this); this.asp.fim(); }
  local(p, out = V()) { return out.copy(p).sub(this.pos).applyQuaternion(q.copy(this.quat).invert()); }
  world(p, out = V()) { return out.copy(p).applyQuaternion(this.quat).add(this.pos); }

  step(dt0) {
    const b = this.body, S = this.S, c = this.ctl, J = this.J; this.pp.copy(this.pos); this.pq.copy(this.quat);
    if (!this.driver && !this.cable && b.isSleeping()) { this.speed = this.fwdSpeed = 0; return; }
    const eu = this.driver === 'player', full = eu || this.o.full, M = eu ? this.game.mundo : null, fo = M ? M.forca : 1, al = 1 + 0.22 * (fo - 1); /* fo e al: as regras da cidade podem dar mais força aos carros, e com ela mais velocidade de ponta */ this.tick ^= 1; const p = b.translation(), rq = b.rotation(); this.pos.set(p.x, p.y, p.z); this.quat.set(rq.x, rq.y, rq.z, rq.w); if (!full && this.tick) return; const lv = b.linvel(), av = b.angvel(); v.set(lv.x, lv.y, lv.z); w.set(av.x, av.y, av.z); const dt = full ? dt0 : dt0 * 2;
    f.set(0, 0, 1).applyQuaternion(this.quat); up.set(0, 1, 0).applyQuaternion(this.quat); lf.set(1, 0, 0).applyQuaternion(this.quat); this.fwd.copy(f); this.up.copy(up);
    this.g.copy(v).sub(this.vel).multiplyScalar(1 / dt / 9.81); this.vel.copy(v); this.speed = v.length(); const vf = this.fwdSpeed = v.dot(f), av0 = Math.abs(vf), wl = w.length(); if (wl > 11) { w.multiplyScalar(11 / wl); b.setAngvel({ x: w.x, y: w.y, z: w.z }, true); }
    com.set(0, S.com[0], S.com[1]).applyQuaternion(this.quat).add(this.pos); F.set(0, 0, 0); Tq.set(0, 0, 0); const phys = this.game.phys, on = this.driver && !this.dead, W = this.wheels;

    // Direcção: ângulo máximo cai com a velocidade; ajuda de contra-brecagem
    const mx = angMax(av0), beta = this.speed > 5 && vf > 2 ? Math.atan2(v.dot(lf), vf) : 0; let tgt = c.steer * mx + (full ? clamp(beta, -0.6, 0.6) * (0.58 + 0.2 * this.der) * this.assist * (W[2].hit ? 1 : 0) : 0); let towB = 0; if (this.towed && this.cable?.b === this && !this.driver) { const C = this.cable, A = C.a; if (C.lb.z > 0 && A.vel) { t1.copy(C.pa).sub(C.pb); const lz = t1.dot(f), L = t1.length() || 1; tgt = clamp(Math.atan2(t1.dot(lf), Math.max(lz, 0.6)), -0.55, 0.55); if (C.tension <= 0) towB = clamp(t2.copy(v).sub(A.vel).dot(t1) / L * 0.22, 0, 0.5); } } 
    // Volante com juízo: as rodas da frente nunca viram mais do que a goma aguenta, e a curva sai sempre com a força toda em vez de seguir em frente a chiar
    if (full && this.assist && vf > 4 && !c.hand && this.der < 0.3 && (W[0].hit || W[1].hit)) { const cf = Math.atan2(v.dot(lf) + w.dot(up) * (S.zf - S.com[1]), vf), fg = (SURF[W[0].surf][0] < 0.8 ? 0.24 : 0.145) * 1.2; tgt = lerp(tgt, clamp(tgt, cf - fg, cf + fg), smooth(4, 9, vf)); }
    tgt = clamp(tgt, -0.68, 0.68); this.steer = damp(this.steer, tgt, full ? J[0] * lerp(1, 0.42, clamp(av0 / 45, 0, 1)) : 9, dt); const ack = this.steer;
    // Derrapagem comandada: começa com o travão de mão (ou com as rodas de trás a patinar) e aguenta-se com o pé no gás
    if (full) { const ab = Math.abs(beta), quer = c.hand > 0.5 && av0 > 5 ? 1 : c.throttle > 0.3 && av0 > 6 && (this.der > 0.3 ? ab > 0.1 : ab > 0.16 && S.drive !== 'FWD' && Math.max(Math.abs(W[2].sr), Math.abs(W[3].sr)) > 1.15) ? 0.85 : 0; this.der = damp(this.der, quer, quer > this.der ? 11 : 2.4, dt); if (this.der < 0.01) this.der = 0; }

    // Motor e caixa
    let thr = on ? c.throttle : 0, brk = c.brake, rev = false; if (on) { const so = eu && c.semRe; /* só travar: no telemóvel a marcha atrás tem botão próprio */ if (this.gear === -1) { if (c.throttle > 0.1 && vf > -1.5) this.gear = 1; else if (so) { thr = 0; if (vf > -0.3) this.gear = 1; } else { thr = c.brake; brk = c.throttle; rev = true; } } else if (c.brake > 0.1 && vf < 0.8 && c.throttle < 0.1 && !so) { this.gear = -1; thr = c.brake; brk = 0; rev = true; } } else brk = Math.max(brk, this.towed ? 0.012 + towB : this.neutro ? 0.004 : 0.12); if (full && on && thr < 0.05 && brk < 0.05) brk = av0 < 0.9 ? 0.16 : (this.game.tel ? SOLTAT : SOLTA) * smooth(0, 6, av0); /* sem pé no acelerador o motor segura o carro, e parado não descai */ if (rev) thr *= clamp((12.5 + vf) / 2.5, 0, 1) * clamp(1.6 - vf * vf * Math.abs(Math.tan(this.steer)) / (S.zf - S.zr) / 5, 0.12, 1);
    let wo = 0; for (const k of W) if (k.driven) wo += k.omega; wo /= this.nd; const G1 = S.gears, ratio = (this.gear < 0 ? G1[0] * 0.95 : G1[this.gear - 1]) * S.final / al, eng = Math.abs(wo) * ratio * 9.5493, idle = S.ele ? 0 : S.pesado ? 620 : S.red > 7000 ? 980 : 820, clutch = clamp(eng / (idle * 2.2 + 1), 0, 1), free = S.ele ? eng : lerp(idle, S.red * 0.6, thr); this.rpm = damp(this.rpm, on ? Math.max(idle, lerp(Math.max(eng, free), eng, clutch)) : 0, 15, dt);
    this.shiftT = Math.max(0, this.shiftT - dt); if (this.gear > 0 && this.shiftT <= 0 && on && !S.ele) { const sp = av0 / S.R * 9.5493 * S.final / al, re = sp * G1[this.gear - 1]; if (re > S.red * lerp(0.6, 0.95, thr) && this.gear < G1.length && (thr > 0.05 || re > S.red * 0.95)) { this.gear++; this.shiftT = J[3]; this.shifted = 1; } else if (this.gear > 1 && sp * G1[this.gear - 2] < S.red * lerp(0.38, 0.74, thr)) { this.gear--; this.shiftT = J[3] * 0.6; } }
    const x = clamp(this.rpm / S.red, 0, 1.1), curve = x > 1.02 ? 0 : S.ele ? Math.min(1, 0.36 / Math.max(x, 0.05)) : clamp(0.52 + 1.5 * x - 1.12 * x * x * (0.8 + 0.32 * x), 0, 1.05); let nit = 1; if (c.nitro && this.nitro > 0 && thr > 0.3 && on) { nit = 1.75; this.nitro = Math.max(0, this.nitro - dt / 4.5); this.nitroOn = true; } else { this.nitroOn = false; this.nitro = Math.min(1, this.nitro + dt / 26); }
    let Te = this.shiftT > 0 ? 0 : S.torque * this.tune * fo / BLINDAGEM[this.blinda].massa * curve * thr * nit * clamp(this.health / 45, 0.35, 1); if (this.sub > 0.6) Te = 0; Te -= (1 - thr) * S.torque * (S.pesado ? 0.16 : 0.1) * x * (on ? 1 : 0); let Tw = Te * ratio * 0.88 * (rev ? -1 : Math.sign(this.gear)) / this.nd * (Te < 0 && !rev ? Math.sign(wo) || 0 : 1); if (rev) Tw = Math.max(Tw, -0.34 * S.mass * 9.81 * S.R / this.nd); this.load = thr; this.som.rot = x; this.som.carga = thr;

    // Suspensão
    let contacts = 0; const trav = S.travel, city = this.game.city; for (const k of W) {
      r.set(k.x, k.ay, k.z).applyQuaternion(this.quat).add(this.pos); const Rr = S.R - (k.furo ? 0.05 * k.furo : 0), L = trav + Rr, h = phys.cast(r.x + up.x * 0.35, r.y + up.y * 0.35, r.z + up.z * 0.35, -up.x, -up.y, -up.z, L + 0.35, this.fant ? G.RAY_STATIC : G.RAY_WHEEL, b, true); k.hit = false;
      if (h && h.timeOfImpact > 0.01) { const d = h.timeOfImpact - 0.35, nn = h.normal; if (nn.x * up.x + nn.y * up.y + nn.z * up.z > 0.25) { k.hit = true; k.cp.set(r.x - up.x * d, r.y - up.y * d, r.z - up.z * d); k.cn.set(nn.x, nn.y, nn.z); const hd = h.collider.handle; k.surf = phys.owner.get(hd) ? 'car' : city.surface(k.cp.x, k.cp.z, city.tags.get(hd)); let cm = trav - (d - Rr); const rough = SURF[k.surf][2]; if (rough) cm += (vnoise(k.cp.x * 1.7, k.cp.z * 1.7) - 0.5) * rough * Math.min(1, this.speed / 7) * 2; if (k.furo) cm += Math.sin(k.rot * 1) * 0.012 * k.furo * Math.min(1, this.speed / 4); k.comp = clamp(cm, 0, trav + 0.16); contacts++; } }
      if (!k.hit) k.comp = Math.max(0, k.comp - dt * 3); }
    const cr = 2 * Math.sqrt(this.kS * S.mass / 4), arb = this.kS * J[1]; for (let i = 0; i < 4; i++) { const k = W[i]; if (!k.hit) { k.Fz = 0; continue; } r.copy(k.cp).sub(com); pv.crossVectors(w, r).add(v); const cv = -pv.dot(k.cn), o = W[i ^ 1]; let Fz = this.kS * k.comp + cr * (cv > 0 ? 0.24 : 0.42) * cv + arb * (k.comp - o.comp); if (k.comp > trav * 0.92) Fz += this.kS * 5 * (k.comp - trav * 0.92) + cr * 0.6 * Math.max(cv, 0); k.Fz = clamp(Fz, 0, S.mass * 9.81 * 3.2); F.addScaledVector(k.cn, k.Fz); t1.crossVectors(r, t2.copy(k.cn).multiplyScalar(k.Fz)); Tq.add(t1); }

    // Pneus: escorregamento combinado + integração implícita da rotação da roda
    const pega = (full && this.assist ? PEGA : 1) * (fo > 1 ? 1 + 0.15 * (fo - 1) : 1) * (M && M.peso < 1 ? M.peso ** -0.3 : 1), wet = 1 - 0.3 * this.game.sky.wet, Fz0 = S.mass * 9.81 / 4, soltura = 1 - 0.2 * this.der * J[4]; let sfx = 0; const vr = full ? 3 : 5, cot = ack === 0 ? 0 : 1 / Math.tan(ack), ei = S.W / 2 / (S.zf - S.zr), Tb0 = brk * S.mass * 9.81 * S.R * 1.25 * J[2] / BLINDAGEM[this.blinda].massa;
    for (let i = 0; i < 4; i++) { const k = W[i], mate = W[i ^ 1]; k.steer = k.rear || ack === 0 ? 0 : Math.atan(1 / (cot - k.side * ei)); let Td = k.driven ? Tw : 0; if (k.driven) Td -= clamp((k.omega - mate.omega) * (S.drive === 'FWD' ? 28 : 75), -900, 900);
      let Tb = Tb0 * (k.rear ? 0.2 : 0.36); if (k.rear && c.hand) Tb += c.hand * S.mass * 9.81 * S.R * 0.62; k.slip = 0;
      if (!k.hit) { const nw = k.omega + Td / k.I * dt, bd = (Tb + 4) / k.I * dt; k.omega = Math.abs(nw) < bd ? 0 : nw - Math.sign(nw) * bd; k.omega = clamp(k.omega, -320, 320); k.rot = (k.rot + k.omega * dt) % 6283.18; continue; }
      const cs = Math.cos(k.steer), sn = Math.sin(k.steer); wf.set(f.x * cs + lf.x * sn, f.y * cs + lf.y * sn, f.z * cs + lf.z * sn); wf.addScaledVector(k.cn, -wf.dot(k.cn)).normalize(); ws.crossVectors(k.cn, wf); r.copy(k.cp).sub(com); pv.crossVectors(w, r).add(v); const vx = pv.dot(wf), vy = pv.dot(ws), sf = SURF[k.surf], loose = sf[0] < 0.8;
      const mu = S.mu * pega * sf[0] * (loose ? (S.drive === 'AWD' ? 1.1 : 1) : wet) * (k.rear ? 1.04 * soltura : 1) * (k.furo ? 1 - 0.42 * k.furo : 1) * (1 - 0.1 * (k.Fz / Fz0 - 1)), D = Math.max(0, mu) * k.Fz, kp = loose ? 0.2 : 0.105, ap = loose ? 0.24 : 0.145, den = Math.max(Math.abs(vx), vr), ny = -vy / den / ap, rol = sf[1] + (k.furo ? 0.055 * k.furo : 0); if (full && this.assist && !c.hand) { /* controlo de tracção e travões que não prendem: nunca mais força do que a goma passa ao chão, contando com a que já vai na curva */ const Fm = D * S.R * Math.sqrt(Math.max(0.2, 1 - 0.8 * Math.min(1, ny * ny))); if (k.driven && this.der < 0.3) { const q = Fm * (S.drive !== 'FWD' && J[4] > 1 ? 1.25 : 1.04); Td = clamp(Td, -q, q); } if (brk > 0.05 && Math.abs(vx) > 2) Tb = Math.min(Tb, Fm * ((k.omega * S.R - vx) / den * Math.sign(vx) < -kp * 1.05 ? 0.72 : 1.05)); } else if (brk > 0.05 && this.assist && Math.abs(vx) > 4) { if ((k.omega * S.R - vx) / den * Math.sign(vx) < -0.13) Tb *= 0.25; }
      let Fx = 0, Fy = 0; const sN = full ? 4 : 2, h = dt / sN, Kx = D * PB * PC / kp / den * S.R; for (let s = 0; s < sN; s++) { const nx = (k.omega * S.R - vx) / den / kp, rho = Math.hypot(nx, ny) + 1e-6, m = D * pac(rho) / rho; Fx = m * nx; Fy = m * ny; const Ieff = k.I + h * Kx * S.R / (1 + rho * rho), nw = k.omega + h * (Td - Fx * S.R) / Ieff, bd = h * (Tb + rol * k.Fz * S.R) / Ieff; k.omega = Math.abs(nw) < bd ? 0 : nw - Math.sign(nw) * bd; if (full && this.assist && k.driven && !c.hand && s === 0 && nx * Math.sign(Td) > (rev ? 0.5 : 1.7) && Td * vx >= 0) Td *= this.der > 0.3 ? 0.72 : 0.45; k.sr = nx; k.vs = Math.abs(vy) + Math.abs(k.omega * S.R - vx); k.slip = Math.max(0, rho - 1) * Math.min(1, k.vs / 4); }
      k.sa = ny; if (loose || k.furo) { const dr = Math.min(1, this.speed / 5); Fx -= Math.sign(vx) * k.Fz * rol * dr; } k.rot = (k.rot + k.omega * dt) % 6283.18; const lat = Math.abs(vx) < 1.2 ? S.mass / 4 / dt * 0.5 : 1e9; Fy = clamp(Fy, -Math.abs(vy) * lat, Math.abs(vy) * lat);
      F.x += wf.x * Fx + ws.x * Fy; F.y += wf.y * Fx + ws.y * Fy; F.z += wf.z * Fx + ws.z * Fy; t2.set(wf.x * Fx + ws.x * Fy, wf.y * Fx + ws.y * Fy, wf.z * Fx + ws.z * Fy); r.y += 0.12; t1.crossVectors(r, t2); Tq.add(t1); sfx = Math.max(sfx, k.slip); k.Fx = Fx; k.Fy = Fy; }
    this.slipFx = sfx; this.contacts = contacts; this.airT = contacts ? 0 : this.airT + dt;
    /* com carros mais fortes, ou quase sem peso, a goma não chega para passar a força ao chão: um empurrão a direito, que não mexe nas curvas */
    if (M && contacts > 1 && (fo > 1 || M.peso < 1)) { const lua = 1 - M.peso, a = rev ? 0 : (3.4 * (fo - 1) + 2.6 * lua) * (on ? thr : 0) * clamp(1 - av0 / 75, 0, 1); if (a) F.addScaledVector(f, S.mass * a); if (lua && brk > 0.05 && av0 > 0.6) F.addScaledVector(v, -S.mass * 3.4 * lua * brk / av0); }
    // Estabilidade: segura o pião. A derrapar deixa rodar mais, mas nunca sem travão
    if (full && this.assist && contacts > 1 && av0 > 4) { const wy = w.dot(up), lim = S.mu * pega * 9.81 / Math.max(av0, 6) * (1.02 + 0.75 * this.der) + (this.der > 0.3 ? 0.12 : 1 / Math.max(av0, 8)), ex = Math.abs(wy) - lim; if (ex > 0) Tq.addScaledVector(up, -Math.sign(wy) * Math.min(ex, 1.6) * this.Iy * (this.der > 0.3 ? 3.4 : lerp(5.5, 16, smooth(13, 27, av0)))); 
      // O volante escolhe o ângulo da derrapagem (17° ao meio, 39° todo para dentro). Com o travão de mão puxado, ou já de lado, roda à vontade
      const ab = Math.abs(beta); if (this.der > 0.25 && ab > 0.2 && ab < 1.4 && !c.hand) { const sb = Math.sign(beta), e = ab - clamp(0.3 - 0.38 * sb * c.steer, 0.04, 0.68) * Math.min(1, J[4]); if (e > 0) Tq.addScaledVector(up, this.Iy * (sb * Math.min(e * 11, 7) - (wy * sb < 0 ? wy * Math.min(1, e * 4) * 1.6 : 0))); if (c.throttle > 0.3) F.addScaledVector(f, S.mass * 1.7 * this.der * c.throttle); } }
    // A recuar roda o que o volante manda e mais nada; só o travão de mão solta a frente (meia-volta de fuga)
    if (rev && vf < -0.5 && contacts > 1 && !c.hand) { const lm = 6.5 / Math.max(av0, 1), wy = w.dot(up) - clamp(vf * Math.tan(this.steer) / (S.zf - S.zr), -lm, lm); Tq.addScaledVector(up, -clamp(wy, -1.5, 1.5) * this.Iy * 7); }
    // Aerodinâmica
    F.addScaledVector(v, -0.6 * S.cd * this.speed * (this.nitroOn ? 0.8 : 1)); F.addScaledVector(up, -S.down * v.lengthSq()); if (full && contacts === 0 && this.sub < 0.1) { Tq.addScaledVector(lf, (c.throttle - c.brake) * S.mass * 1.5).addScaledVector(up, c.steer * S.mass * 0.8).addScaledVector(w, -S.mass * 0.5); }
    // Parado com o travão de mão: não escorrega na subida
    if (c.hand > 0.5 && !c.throttle && !c.brake && contacts > 2 && this.speed < 0.3 && up.y > 0.8) F.addScaledVector(f, -S.mass * vf / dt * 0.9);
    // Capotado: ajuda a endireitar
    if (eu && up.y < 0.35 && this.speed < 4) Tq.addScaledVector(f, -c.steer * S.mass * 16);
    this.buoy(dt, 0.55); if (this.cable) this.cable.apply(this, F, Tq, com); b.resetForces(false); b.resetTorques(false); const wk = !!this.driver || !!this.cable; b.addForce(F, wk); b.addTorque(Tq, wk);
  }
  buoy(dt, frac) { if (this.pos.y > 1.6 || this.game.city.inCity(this.pos.x, this.pos.z)) { this.sub = 0; return; } const S = this.S, t = this.game.time; let sub = 0; for (const [x, z] of [[0.8, 1.7], [-0.8, 1.7], [0.8, -1.7], [-0.8, -1.7]]) { r.set(x, 0.55, z).applyQuaternion(this.quat).add(this.pos); const d = clamp((waveHeight(r.x, r.z, t) - r.y) / 0.9, 0, 1); if (d <= 0) continue; sub += d / 4; const fr = S.mass * 9.81 * frac * d * (this.dead ? 0.7 : 1.35) / 2.2; F.y += fr; r.sub(com); pv.crossVectors(w, r).add(v); t2.set(-pv.x * 0.9, -pv.y * 1.6, -pv.z * 0.9).multiplyScalar(S.mass * 0.32 * d); F.add(t2); t2.y += fr; Tq.add(t1.crossVectors(r, t2)); } this.sub = sub; if (sub > 0.7 && this.driver) { this.health -= dt * 9; } }

  // Uns segundos sem bater nos outros carros (js/traffic.js, impasse num cruzamento)
  fantasma(on) { if (!!this.fant === on) return; this.fant = on; for (const c of this.cols) c.setCollisionGroups(on ? G.FANT : G.VEH); }
  // Amassar a chapa no ponto de impacto
  dent(P, N, dv) {
    if (this.driver === 'player' && this.game.mundo.dura) return; const lp = this.local(t1.set(P.x, P.y, P.z), V()), ln = new THREE.Vector3(N.x, N.y, N.z).applyQuaternion(q.copy(this.quat).invert()); if (ln.dot(t2.set(lp.x, lp.y - this.S.com[0], lp.z)) > 0) ln.negate(); ln.y *= 0.35; ln.normalize(); if (!this.driver && !this.alarme && dv > 1.6 && (this.trancado || this.temAlarme)) this.alarme = 9; if (!this.asp.bate(lp, ln, dv)) return; this.dents++; if (dv > 6.5 && Math.abs(lp.x) > this.S.W * 0.3) { const i = this.wheels.findIndex(k => k.side === Math.sign(lp.x) && Math.abs(k.z - lp.z) < this.S.R * 1.5); if (i >= 0 && !this.wheels[i].furo && Math.random() < 0.3) this.fura(i); }
  }
  // Pneu furado: 0 frente esquerda, 1 frente direita, 2 trás esquerda, 3 trás direita
  fura(i) { const k = this.wheels[i]; if (!k || k.furo || (this.driver === 'player' && this.game.mundo.dura)) return false; k.furo = 1; this.furos++; this.dents++; this.body.wakeUp(); const g = this.game, d = g.camera.position.distanceTo(this.pos); if (d < 60) { g.audio.burst(0.5, 3200, 500, 0.4 / (1 + d * 0.06)); g.fx.dust(k.cp, 4, [0.5, 0.48, 0.45], 0.5); } if (this.driver === 'player') { g.hud?.toast('Furou um pneu. Vai devagar até à oficina.', 'alerta'); g.n?.avisa('furou', this, i); } return true; }
  remenda(i) { this.wheels.forEach((k, j) => { if (i === undefined || i === j) k.furo = 0; }); this.furos = this.wheels.reduce((s, k) => s + (k.furo ? 1 : 0), 0); this.body.wakeUp(); }
  repair() { this.health = 100; this.dead = false; this.dents = 0; this.nitro = 1; this.burn = 0; this.remenda(); this.asp.arranja(); this.queimado = false; }
  paint(c) { this.color = c; this.mat.userData.uPaint.value.set(c); this.asp.pinta(); }
  porta(nome, seg, quanto, mudo) { return this.asp.abre(nome, seg, quanto, mudo); }
  flip() { const y = Math.atan2(this.fwd.x, this.fwd.z), p = this.body.translation(); this.body.setTranslation({ x: p.x, y: p.y + 0.9, z: p.z }, true); this.body.setRotation({ x: 0, y: Math.sin(y / 2), z: 0, w: Math.cos(y / 2) }, true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true); }
  teleport(x, y, z, yaw) { this.body.setTranslation({ x, y, z }, true); this.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true); this.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.body.setAngvel({ x: 0, y: 0, z: 0 }, true); this.pos.set(x, y, z); this.pp.copy(this.pos); this.quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw); this.pq.copy(this.quat); this.vel.set(0, 0, 0); this.der = 0; for (const k of this.wheels) k.omega = 0; }

  // Macaco: levanta um canto do carro só no desenho (h de 0 a 1), enquanto se troca o pneu i
  ergue() { const k = this.wheels[this.macaco.i], h = this.macaco.h; this.mesh.position.y += h * 0.035; t1.set(-(k.rear ? -1 : 1) * h * 0.012, 0, k.side * h * 0.034); q.set(t1.x / 2, 0, t1.z / 2, 1).normalize(); this.mesh.quaternion.multiply(q); }
  // Alarme: dois tons aos soluços e os quatro piscas
  apita(dt) { const g = this.game, a = this.alarme, b = this.alarme = this.dead || (this.driver && this.driver !== 'player') ? 0 : Math.max(0, a - dt), i = Math.ceil(b / 0.42); if (b && i !== Math.ceil(a / 0.42)) { const d = this.rp.distanceTo(g.camera.position), f = i % 2 ? 1180 : 860; if (d < 70) g.audio.tone(f, f * 0.98, 0.3, 0.09 / (1 + d * 0.07), 'square'); } }

  render(a, dt) {
    this.rp.lerpVectors(this.pp, this.pos, a); this.rq.slerpQuaternions(this.pq, this.quat, a); this.mesh.position.copy(this.rp); this.mesh.quaternion.copy(this.rq); if (this.macaco) this.ergue(); const L = this.uL, c = this.ctl, S = this.S, g = this.game, on = this.driver && !this.dead, noite = g.sky.night > 0.25 || g.sky.rain > 0.4; this.lightsOn = !!on && (this.farois ?? noite); L[0] = on && !S.velho && !this.lightsOn ? 1 : 0; L[1] = damp(L[1], this.lightsOn ? 1 : 0, 12, dt); const br = on && ((c.brake > 0.05 && this.gear > 0) || (this.gear < 0 && c.throttle > 0.05) || c.hand); L[2] = damp(L[2], br ? 1 : this.lightsOn ? 0.28 : 0, 18, dt); L[3] = on && this.gear < 0 ? 1 : 0;
    if (S.police || S.emerg) { const t = g.time * 5, s = this.siren; L[4] = s ? (Math.sin(t * 2.2) > 0 && Math.sin(t * 13) > -0.3 ? 1 : 0.02) : 0; L[5] = s ? (Math.sin(t * 2.2) < 0 && Math.sin(t * 13) > -0.3 ? 1 : 0.02) : 0; if (s && S.emerg === 'azul') L[4] = Math.max(L[4], L[5]); }
    const bl = (g.time + this.wheels[0].z) % 0.86 < 0.45; if (this.alarme > 0) this.apita(dt); L[6] = !bl ? 0 : this.dead || this.hazard || this.alarme > 0 || (this.siren && S.emerg === 'laranja') ? 3 : on ? this.pisca : 0; if (S.lanterna) L[7] = damp(L[7], on && (noite || !this.ocupado) ? 1 : 0, 6, dt);
    if (this.dead && !this.queimado) { this.queimado = true; this.asp.rebenta(); } this.asp.anda(dt);
  }
}

// Cabo de reboque: mola amortecida entre dois corpos, só puxa.
export class Cable {
  constructor(game, a, la, b, lb, len) { Object.assign(this, { game, a, la, b, lb, len, k: 26000, tension: 0 }); this.pa = V(); this.pb = V(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(17 * 3), 3)); this.line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xd8b25a })); this.line.frustumCulled = false; game.scene.add(this.line); if (a.wheels) a.cable = this; if (b.wheels) b.cable = this; }
  bodyOf(o) { return o.body; }
  point(o, l, out) { const b = this.bodyOf(o); if (!b) return out.copy(o.pos).add(l); const p = b.translation(), rq = b.rotation(); return out.copy(l).applyQuaternion(q.set(rq.x, rq.y, rq.z, rq.w)).add(t2.set(p.x, p.y, p.z)); }
  force() { this.point(this.a, this.la, this.pa); this.point(this.b, this.lb, this.pb); const d = this.pb.distanceTo(this.pa); n.copy(this.pb).sub(this.pa).multiplyScalar(1 / (d || 1)); const va = this.velAt(this.a, this.pa, new THREE.Vector3()), vb = this.velAt(this.b, this.pb, new THREE.Vector3()), rel = vb.sub(va).dot(n), st = d - this.len; const mm = Math.min(this.a.S?.mass || 400, this.b.S?.mass || this.b.body.mass?.() || 80); this.tension = st > 0 ? clamp(st * mm * 22 + rel * mm * 5, 0, mm * 60) : 0; return this.tension; }
  velAt(o, p, out) { const b = o.body; if (!b || o.isPlayer) return out.set(0, 0, 0); const v = b.velocityAtPoint(p); return out.set(v.x, v.y, v.z); }
  apply(veh, F, Tq, com) { const T = this.force(); if (T <= 0) return; const s = veh === this.a ? 1 : -1, P = veh === this.a ? this.pa : this.pb; t2.copy(n).multiplyScalar(T * s); F.add(t2); Tq.add(t1.crossVectors(r.copy(P).sub(com), t2)); }
  // Para objectos que não são veículos
  stepLoose(dt) { for (const [o, s] of [[this.a, 1], [this.b, -1]]) { if (o.wheels || o.isPlayer || !o.body) continue; const T = this.force(); if (T > 0) { const P = s > 0 ? this.pa : this.pb; o.body.applyImpulseAtPoint({ x: n.x * T * s * dt, y: n.y * T * s * dt, z: n.z * T * s * dt }, P, true); } } }
  render() { this.point(this.a, this.la, this.pa); this.point(this.b, this.lb, this.pb); const a = this.line.geometry.attributes.position, d = this.pa.distanceTo(this.pb), sag = Math.max(0, this.len - d) * 0.45; for (let i = 0; i <= 16; i++) { const t = i / 16; a.setXYZ(i, lerp(this.pa.x, this.pb.x, t), Math.max(lerp(this.pa.y, this.pb.y, t) - Math.sin(t * Math.PI) * sag, 0.06 + Math.min(this.pa.y, this.pb.y) - 1), lerp(this.pa.z, this.pb.z, t)); } a.needsUpdate = true; return d; }
  release() { this.game.scene.remove(this.line); this.line.geometry.dispose(); if (this.a.cable === this) this.a.cable = null; if (this.b.cable === this) this.b.cable = null; this.dead = true; }
}
