// Árvores e palmeiras que se partem. Cada uma aguenta pancada conforme a grossura; quando não aguenta mais, estala, solta folhas
// e tomba com peso a sério: o tronco é um corpo do mundo, empurra carros e coisas, magoa quem estiver debaixo e fica no chão.
// Volta a estar de pé quando já ninguém a vê. Os imbondeiros abanam mas nunca caem, e as árvores dos sítios de respeito também não.
//   de(colisor)  leva(j, força, { dx, dz, P, carro, quem })  cai(j, { dx, dz, w, vb, carro })  explosao(P, força)
// A força vale o mesmo que os m/s de um carro de 1200 kg a bater de frente.
import * as THREE from 'three';
import { R, G } from '../physics.js';
import { GB, shade } from '../geo.js';
import { clamp, damp, rng } from '../util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), t1 = V(), t2 = V(), up = V(), S1 = V(1, 1, 1), M = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), C = new THREE.Color();
const { hypot, sin, cos, min, max, sqrt, random, PI } = Math, rnd = (a, b) => a + random() * (b - a), SEMCARRO = ((4 << 16) | (0xffff & ~2)) >>> 0;
const VERDE = { trees: ['#5f7d33', '#7c8f3c', '#4c6a2c', '#93923f'], palms: ['#6f8a3a', '#8d8f45', '#a08a4a'], baobabs: ['#6d8238', '#8a8c42'] };
const GRITO = ['Cuidado com a árvore!', 'A árvore vai cair!', 'Sai daí, sai daí!', 'Aiué, a árvore!'];

// ---------- Folhas a cair ----------
class Folhas {
  constructor(g, n) {
    const f = new GB(), c = [1, 1, 1]; for (const s of [1, -1]) { const k = [f.vert(-0.09, 0, 0, 0, s, 0, 0, 0, c), f.vert(0, 0.012, 0.042, 0, s, 0, 0, 0, c), f.vert(0.09, 0, 0, 0, s, 0, 0, 0, c), f.vert(0, 0.012, -0.042, 0, s, 0, 0, 0, c)]; s > 0 ? f.i.push(k[0], k[1], k[2], k[0], k[2], k[3]) : f.i.push(k[0], k[2], k[1], k[0], k[3], k[2]); }
    this.g = g; this.n = n; this.L = []; this.i = 0; const m = this.m = new THREE.InstancedMesh(f.build(), g.M.prop, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.array.fill(0); for (let k = 0; k < n; k++) { m.setColorAt(k, C.set('#6f8a3a')); this.L.push({ l: 0 }); } m.frustumCulled = false; m.receiveShadow = true; m.visible = false; g.scene.add(m);
  }
  solta(x, y, z, r, n, cores, s = 1, chao = y - 6) { for (let k = 0; k < n; k++) { const j = this.i = (this.i + 1) % this.n, a = random() * 6.28, d = sqrt(random()) * r; Object.assign(this.L[j], { x: x + cos(a) * d, y: y + rnd(-0.5, 0.5) * r, z: z + sin(a) * d, vx: rnd(-1, 1), vy: rnd(-0.6, 0.9), vz: rnd(-1, 1), a: random() * 6.28, b: random() * 6.28, w: rnd(1.5, 4), f: random() * 6, s: s * rnd(0.7, 1.5), l: rnd(12, 20), chao }); this.m.setColorAt(j, C.set(cores[(random() * cores.length) | 0]).multiplyScalar(rnd(0.75, 1.15))); } this.m.instanceColor.needsUpdate = true; this.vivo = true; }
  update(dt) {
    if (!this.vivo) return; let ha = false; const m = this.m; for (let j = 0; j < this.n; j++) { const p = this.L[j]; if (p.l <= 0) continue; ha = true; p.l -= dt; if (p.y > p.chao + 0.02) { p.f += dt * p.w; p.vy = damp(p.vy, -1.5, 1.6, dt); p.vx = damp(p.vx, sin(p.f) * 0.9, 2, dt); p.vz = damp(p.vz, cos(p.f * 0.8) * 0.9, 2, dt); p.x += p.vx * dt; p.y = max(p.chao + 0.02, p.y + p.vy * dt); p.z += p.vz * dt; p.a += dt * p.w; p.b = sin(p.f * 1.3) * 0.9; } else p.b = damp(p.b, 0.06, 6, dt); if (p.l <= 0) { m.instanceMatrix.array.fill(0, j * 16, j * 16 + 16); continue; } const k = p.s * min(1, p.l); M.compose(t1.set(p.x, p.y, p.z), q1.setFromAxisAngle(Y, p.a).multiply(q2.setFromAxisAngle(t2.set(1, 0, 0), p.b)), t2.set(k, k, k)).toArray(m.instanceMatrix.array, j * 16); }
    m.visible = this.vivo = ha; m.instanceMatrix.needsUpdate = true;
  }
}

export class Arvores {
  constructor(g, E) {
    this.g = g; this.E = E; const P = this.P = g.city.plantas, mv = g.qname === 'movel'; this.max = mv ? 6 : 14; this.nf = mv ? 60 : 150; this.ini = []; this.total = 0; for (const T of P?.tipos || []) { this.ini.push([this.total, T]); this.total += T.n; } this.dano = new Map(); this.caidas = new Map(); this.abanos = new Map(); this.tr = 0; this.L = [];
  }
  // Só se ergue o que é preciso quando a primeira árvore cai
  prepara() {
    if (this.folhas) return; const g = this.g, r = rng(31), f = new GB(), casca = shade('#5d4a38', 0.8), miolo = [0.62, 0.44, 0.25], n = 9, b = [], c = []; for (let k = 0; k <= n; k++) { const a = (k % n) / n * 6.2832, x = cos(a), z = sin(a), h = 0.17 + (k % n ? r() : 0.5) * 0.17; b.push(f.vert(x * 0.32, -0.3, z * 0.32, x, 0.1, z, 0, 0, casca), f.vert(x * 0.25, h, z * 0.25, x, 0.1, z, 0, 0, casca)); c.push(f.vert(x * 0.25, h, z * 0.25, -x * 0.3, 0.95, -z * 0.3, 0, 0, miolo)); r(); }
    const m = f.vert(0, 0.15, 0, 0, 1, 0, 0, 0, shade('#a5793f', 0.8)); for (let k = 0; k < n; k++) { const i = k * 2; f.i.push(b[i], b[i + 1], b[i + 2], b[i + 2], b[i + 1], b[i + 3], m, c[k + 1], c[k]); } this.toco = new THREE.InstancedMesh(f.build(), g.M.tronco, 26); this.toco.count = 0; this.toco.frustumCulled = false; this.toco.castShadow = this.toco.receiveShadow = true; g.scene.add(this.toco); this.folhas = new Folhas(g, this.nf);
  }
  de(h) { return this.g.city.planta?.get(h); }
  acha(j) { for (let k = this.ini.length - 1; k >= 0; k--) { const [n, T] = this.ini[k]; if (j >= n) { const i = j - n, p = T.L[i]; if (!p) return null; const h = Math.abs(sin(p[0] * 12.9 + p[2] * 78.2)) * 43758.5 % 1; return { T, i, p, h, k: T.k, s: p[3], sy: p[3] * (0.9 + h * 0.25) }; } } return null; }
  limite(q) { return q.k === 'baobabs' || this.g.city.sagrado?.(q.p[0], q.p[2], 2) ? Infinity : q.k === 'palms' ? 11.5 * q.s : 4.5 + 5.5 * q.s; }
  falta(j) { const q = this.acha(j); return q && !this.caidas.has(j) ? this.limite(q) - (this.dano.get(j)?.d || 0) : 0; }
  // O tronco à frente de quem bate, para a pancada ir direita a ele: {x, z, d} ou nada
  frente(P, yaw, r = 1.9) { const fx = sin(yaw), fz = cos(yaw); let m = r, b = null; for (const [n, T] of this.ini) if (T.k !== 'baobabs') for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const i of T.cel.get(this.P.cela(P.x, P.z) + a * 64 + c) || []) { const p = T.L[i], dx = p[0] - P.x, dz = p[2] - P.z, d = hypot(dx, dz); if (d < m && d > 0.1 && (dx * fx + dz * fz) / d > 0.6 && Math.abs(p[1] - P.y) < 1.2 && !this.caidas.has(n + i)) { m = d; b = p; } } return b && { x: b[0], z: b[2], d: m }; }
  // Pancada. Verdadeiro se a árvore se partiu
  leva(j, F, o = {}) {
    if (!(F > 0) || this.caidas.has(j)) return false; const q = this.acha(j); if (!q) return false; const D = this.dano.get(j) || { d: 0 }, lim = this.limite(q); if (D.d + F >= lim && !(this.caidas.size > this.max + 9)) { this.cai(j, { w: clamp(0.3 + F * 0.05, 0.35, 1.7), ...o }); return true; }
    if (F > 0.25) { D.d = min(D.d + F * (o.cota ?? 1), lim * 0.97); D.t = this.g.time; this.dano.set(j, D); } this.abana(j, q, F, o); return false;
  }
  // Estremece da raiz à copa e deixa cair umas folhas
  abana(j, q, F, o) {
    const g = this.g, l = hypot(o.dx || 0, o.dz || 0) || 1, grande = q.k === 'baobabs', d = g.camera.position.distanceTo(t1.set(...q.p)); if (d > 130) return; const A = this.abanos.get(j), a = clamp(F * (grande ? 0.0012 : 0.007), 0.004, 0.075); if (!A || A.a * Math.exp(-A.t * 2.6) < a) this.abanos.set(j, { q, t: 0, a, dx: (o.dx || 1) / l, dz: (o.dz || 0) / l });
    if (F < 0.05 || d > 70) return; this.prepara(); const n = min(grande ? 8 : 26, Math.ceil(F * 2.2)), [x, y, z] = q.p; this.folhas.solta(x, y + this.copa(q)[1], z, this.copa(q)[0] * 0.8, n, VERDE[q.k], q.k === 'palms' ? 1.5 : 1, g.city.ground(x, z)); g.audio.burst(0.5 + min(0.6, F * 0.06), 4600, 2400, min(0.12, 0.02 + F * 0.012) / (1 + d * 0.06), 'highpass', 0.7);
  }
  copa(q) { return q.k === 'palms' ? [2.4 * q.s, 7.9 * q.sy] : q.k === 'trees' ? [2.2 * q.s, 4.6 * q.sy] : [4.5 * q.s, 7.5 * q.sy]; }
  estalo(x, y, z, k) { const A = this.g.audio, d = this.g.camera.position.distanceTo(t1.set(x, y, z)), v = k / (1 + d * 0.045); if (d > 220) return; A.burst(0.06, 2900, 700, 0.55 * v, 'bandpass', 1); A.burst(0.12, 900, 180, 0.5 * v); for (let i = 0; i < 6; i++) A.burst(rnd(0.02, 0.06), rnd(1500, 3400), rnd(400, 900), rnd(0.12, 0.34) * v, 'bandpass', 1.6, rnd(0.05, 0.75)); A.tone(rnd(105, 135), 46, 0.75, 0.12 * v, 'sawtooth', 0.04); }
  tombo(o) {
    const g = this.g, A = g.audio, p = o.pos, d = g.camera.position.distanceTo(p), v = o.forte / (1 + d * 0.045); if (d > 220) return; A.burst(0.4, 260, 48, 0.75 * v); A.tone(68, 28, 0.38, 0.55 * v); A.burst(1.1, 4800, 1700, 0.16 * v, 'highpass', 0.7, 0.02); for (let i = 0; i < 4; i++) A.burst(0.05, rnd(1300, 2600), 500, 0.16 * v, 'bandpass', 1.4, rnd(0.03, 0.4));
    if (d < 110) { const n = o.alto; for (let i = 0; i < 7; i++) { const k = 0.25 + i * 0.12; t2.set(p.x + o.u.x * n * k, 0, p.z + o.u.z * n * k); t2.y = g.city.ground(t2.x, t2.z); g.fx.dust(t2, 1, [0.5, 0.4, 0.3], 0.7 + k * 0.6, 0.9); } const c = t2.set(p.x + o.u.x * n, p.y + max(0.5, o.u.y * n), p.z + o.u.z * n); this.folhas.solta(c.x, c.y + 0.4, c.z, o.copa * 1.1, this.nf >> 2, VERDE[o.q.k], o.q.k === 'palms' ? 1.5 : 1, g.city.ground(c.x, c.z)); }
    const c = g.player.cam; c.shake = max(c.shake, min(1.6, 9 * o.forte / (4 + d))); g.peds.scare(p, 13);
  }
  // Parte-se e tomba. w: rotação com que arranca; vb: velocidade a que o carro leva o pé do tronco (0 = roda sobre o toco)
  cai(j, { dx = 1, dz = 0, w = 0.5, vb = 0, carro = null, rede = false } = {}) {
    const g = this.g, W = g.phys.world, q = this.acha(j), col = g.city.plCol?.[j]; if (!q || !col || this.caidas.has(j)) return null; this.prepara(); if (this.caidas.size >= this.max) this.aperta(); const [x, y, z, s] = q.p, sy = q.sy, palma = q.k === 'palms', l = hypot(dx, dz) || 1; dx /= l; dz /= l; col.setEnabled(false); this.abanos.delete(j); this.dano.delete(j);
    const A = V(0, palma ? 0 : -0.3 * sy, 0), B = palma ? V(sin(1.4) * 0.75 * s, 8.2 * sy, 0) : V(0.1 * s, 4 * sy, 0), eixo = B.clone().sub(A), C0 = palma ? B : V(0, 4.6 * sy, 0), alto = C0.length(), r = (palma ? 0.17 : 0.16) * s, sobe = palma ? 0.17 : 0.3 * sy + 0.15, mt = palma ? 200 * s : 110 * s * s, mc = palma ? 34 * s : 46 * s * s, ang = q.h * 6.28;
    const body = W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y + sobe, z).setRotation({ x: 0, y: sin(ang / 2), z: 0, w: cos(ang / 2) }).setAngularDamping(0.28).setLinearDamping(0.05)), o = { k: 'tronco', tronco: true, prop: true, fixed: false, d: { mass: mt + mc }, j, q, body, cols: [], pos: V(x, y, z), S: V(s, sy, s), m0: q.T.mat.slice(q.i * 16, q.i * 16 + 16), t: 0, wa: 0, sobe, sobe0: sobe, alto, raio: r, copa: palma ? 1.5 * s : 1.7 * s, u: V(0, 1, 0), forte: palma ? 1 : 0.55 + 0.4 * s, feriu: new Set(), rede };
    const e = eixo.clone().normalize(), qe = new THREE.Quaternion().setFromUnitVectors(Y, e), m = A.clone().add(B).multiplyScalar(0.5), junta = (d, k) => { const c = W.createCollider(d.setMass(k).setFriction(0.85).setRestitution(0.05).setCollisionGroups(carro ? SEMCARRO : G.PROP), body); g.phys.own(c, o); o.cols.push(c); }; junta(R.ColliderDesc.capsule(max(0.1, eixo.length() / 2 - r), r).setTranslation(m.x, m.y, m.z).setRotation({ x: qe.x, y: qe.y, z: qe.z, w: qe.w }), mt);
    { const a = palma ? 0.3 * s : 0.68 * s, b = palma ? 0.25 * s : 0.34 * s; junta(R.ColliderDesc.roundCuboid(a, a * 0.85, a, b).setTranslation(C0.x, C0.y, C0.z), mc); } const hc = (mt * m.y + mc * C0.y) / (mt + mc) - A.y; o.vej = carro ? (vb > 0 ? 0.12 : 0.95) : 0;
    if (vb > 0) { /* só o bastante para chegar deitada ao chão: mais depressa, dava a volta e ficava de pernas para o ar */ const k = -min(0.7 * vb / hc, 1.7 / sqrt(hc / 4.9)); body.setLinvel({ x: dx * vb * 0.3, y: 1 + vb * 0.06, z: dz * vb * 0.3 }, true); body.setAngvel({ x: dz * k, y: rnd(-0.5, 0.5), z: -dx * k }, true); } else { body.setLinvel({ x: dx * w * hc, y: 0, z: dz * w * hc }, true); body.setAngvel({ x: dz * w, y: 0, z: -dx * w }, true); if (g.city.corpo) o.joint = W.createImpulseJoint(R.JointData.spherical({ x, y: y + sobe + A.y, z }, { x: A.x, y: A.y, z: A.z }), g.city.corpo, body, true); }
    this.caidas.set(j, o); (q.T.mov ||= new Map()).set(q.i, o.pos); this.tocos(); this.estalo(x, y + 0.5, z, palma ? 1 : 0.85); const d = g.camera.position.distanceTo(o.pos); if (d < 110) { t2.set(x, y + 0.5, z); g.fx.dust(t2, 3, [0.5, 0.4, 0.28], 0.45, 0.8); for (let i = 0; i < 3; i++) g.props.shard(t2, t1.set(dx * 4, 1, dz * 4), i ? '#a9814e' : '#5d4a38', rnd(0.45, 0.9)); this.folhas.solta(x, y + C0.y, z, o.copa * 1.2, this.nf >> 2, VERDE[q.k], palma ? 1.5 : 1, g.city.ground(x, z)); }
    let falou = false; for (const e of g.peds.emRedor(x, z, alto + 4, [])) { if (e.st === 'rag' || e.keep || e.officer) continue; g.peds.assusta(e, o.pos, 3); if (!falou && !e.crianca) { falou = true; g.vida?.fala?.diz(e, GRITO[(random() * GRITO.length) | 0], 2.2); } } return o;
  }
  tocos() { const T = this.toco; let n = 0; for (const o of this.caidas.values()) if (n < 26) { const [x, y, z, s] = o.q.p; T.setMatrixAt(n++, M.compose(t1.set(x, y, z), q1.setFromAxisAngle(Y, o.q.h * 6.28), t2.set(s, s, s))); } T.count = n; T.instanceMatrix.needsUpdate = true; }
  naVia(o) { const R = this.g.traffic?.roads; if (!R) return false; for (const k of [0, 0.4, 0.8, 1.1]) { const N = R.nearestEdge(o.pos.x + o.u.x * o.alto * k, o.pos.z + o.u.z * o.alto * k); if (N && N.d < N.e.hw + 0.2) return true; } return false; }
  seVe(o) { const T = this.g.traffic, p = o.q.p, n = o.alto; return T.visible(p[0], p[1] + 2, p[2]) || T.visible(p[0], p[1] + n, p[2]) || T.visible(o.pos.x, o.pos.y, o.pos.z) || T.visible(o.pos.x + o.u.x * n, o.pos.y, o.pos.z + o.u.z * n); }
  // Demasiadas no chão: levanta-se a que estiver mais longe de quem joga
  aperta() { const P = this.g.focus; let b = null, m = 45; for (const o of this.caidas.values()) { const d = min(hypot(o.pos.x - P.x, o.pos.z - P.z), hypot(o.q.p[0] - P.x, o.q.p[2] - P.z)); if (d > m) { m = d; b = o; } } if (b) this.repoe(b); }
  repoe(o) {
    const g = this.g, W = g.phys.world, c = g.cable; if (c && (c.a === o || c.b === o)) g.player.dropCable(); if (g.player.emp?.o === o) g.player.largaCoisa(); if (o.joint) W.removeImpulseJoint(o.joint, false); for (const k of o.cols) g.phys.disown(k); W.removeRigidBody(o.body); o.removed = true; this.livra(o); g.city.plCol[o.j].setEnabled(true); this.caidas.delete(o.j); o.q.T.mov.delete(o.q.i); this.P.poe(o.q.T, o.q.i, o.m0); this.tocos();
  }
  // As pessoas da rua dão a volta ao tronco caído
  ocupa(o) { const O = this.g.peds?.z?.obs; if (!O || o.obs) return; o.obs = []; for (let k = 0.6; k < o.alto + o.copa * 0.6; k += 0.9) { const x = o.pos.x + o.u.x * k, z = o.pos.z + o.u.z * k, h = k > o.alto - o.copa * 0.8 ? 0.8 : 0.35, b = { x, z, hx: h, hz: h }; O.poe(b, x, z); o.obs.push(b); } }
  livra(o) { const O = this.g.peds?.z?.obs; if (O && o.obs) for (const b of o.obs) for (const c of O.cheios) { const i = c.indexOf(b); if (i >= 0) { c.splice(i, 1); break; } } o.obs = null; }
  // Quem está debaixo enquanto ela cai
  esmaga(o, wa) {
    const g = this.g, A = o.pos, hx = o.u.x * o.alto, hy = o.u.y * o.alto, hz = o.u.z * o.alto, l2 = hx * hx + hz * hz; if (l2 < 1.2) return; const toca = p => { const k = clamp(((p.x - A.x) * hx + (p.z - A.z) * hz) / l2, 0.1, 1.15), c = k > 0.74, dy = A.y + hy * k - p.y; if (hypot(p.x - A.x - hx * k, p.z - A.z - hz * k) > (c ? o.copa * 0.85 : o.raio + 0.3) || dy > 2.05 + (c ? o.copa * 0.4 : 0) || dy < -0.6) return 0; const v = max(wa, o.wa * 0.9) * o.alto * k * (c ? 0.55 : 1); return v > 1.5 ? v : 0; }, vel = v => V(o.u.x * v * 0.35 + rnd(-0.5, 0.5), 1.2, o.u.z * v * 0.35 + rnd(-0.5, 0.5));
    const P = g.player; if (!P.car && P.st === 'foot' && !P.preso && !g.cut && !g.n.dentro && !o.feriu.has(P)) { const v = toca(P.pos); if (v) { o.feriu.add(P); P.hurt(clamp(5 + v * 4.6, 8, 46)); if (P.health > 0) P.ragdoll(vel(v), null, { zona: 'tronco', tomba: 2 }); g.n.m.combate?.voz('dor', P); } }
    for (const e of g.peds.emRedor(A.x + hx * 0.5, A.z + hz * 0.5, o.alto * 0.6 + 2.5, this.L)) { if (o.feriu.has(e) || e.intocavel || e.crianca || e.st === 'rag' || e.sala) continue; const v = toca(e.pos); if (v) { o.feriu.add(e); g.peds.hit(e, vel(min(v, 6))); } } this.L.length = 0;
  }
  // Rebentou alguma coisa: tudo o que está perto leva, conforme a distância
  explosao(P, F, o = {}) { const R0 = 9, L = []; for (const [n, T] of this.ini) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of T.cel.get(this.P.cela(P.x, P.z) + a * 64 + b) || []) { const p = T.L[i], d = hypot(p[0] - P.x, p[2] - P.z); if (d < R0 && Math.abs(p[1] - P.y) < 6) L.push([n + i, d, p]); } for (const [j, d, p] of L) if (this.leva(j, F * (1 - d / R0), { dx: p[0] - P.x, dz: p[2] - P.z, w: clamp(F * (1 - d / R0) * 0.12, 0.7, 2.6), ...o })) this.E.conta(j, p[0] - P.x, p[2] - P.z, 0); }

  update(dt) {
    const g = this.g, W = g.phys.world; for (const [j, a] of this.abanos) { a.t += dt; const { T, i, p, h, s, sy } = a.q, k = a.t > 2.2 ? 0 : a.a * Math.exp(-a.t * 2.6) * sin(a.t * (a.q.k === 'palms' ? 9 : 14)); M.compose(t1.set(p[0], p[1], p[2]), q1.setFromAxisAngle(t2.set(a.dz, 0, -a.dx), k).multiply(q2.setFromAxisAngle(Y, h * 6.28)), up.set(s, sy, s)); this.P.poe(T, i, M.elements); if (!k && a.t > 2.2) this.abanos.delete(j); }
    for (const o of this.caidas.values()) {
      const b = o.body; o.t += dt; if (o.vej && (o.vej -= dt) <= 0) { o.vej = 0; for (const c of o.cols) c.setCollisionGroups(G.PROP); } if (b.isSleeping() && !o.sobe && !o.joint) { if (!o.quieto) { o.quieto = true; this.ocupa(o); } continue; } if (o.quieto) { o.quieto = false; this.livra(o); }
      const p = b.translation(), r = b.rotation(), w = b.angvel(), wa = hypot(w.x, w.y, w.z), u = o.u.copy(Y).applyQuaternion(q1.set(r.x, r.y, r.z, r.w)); if (o.joint && (u.y < 0.4 || o.t > 6)) { W.removeImpulseJoint(o.joint, true); o.joint = null; } o.sobe = max(0, o.sobe - dt * o.sobe0 / 0.2); o.pos.set(p.x - u.x * o.sobe, p.y - u.y * o.sobe, p.z - u.z * o.sobe); this.P.poe(o.q.T, o.q.i, M.compose(o.pos, q1, o.S).elements);
      if (!o.bateu) { if (u.y < 0.93) this.esmaga(o, wa); if (u.y < 0.55 && o.wa > 0.7 && wa < o.wa * 0.62 || u.y < 0.42 && wa < 0.45) { o.bateu = true; this.tombo(o); } } o.wa = wa; if (p.y < -16) o.t = 1e4;
    }
    this.folhas?.update(dt); if ((this.tr -= dt) > 0) return; this.tr = 0.7; const F = g.focus, T = g.time; for (const o of this.caidas.values()) { const a = hypot(o.pos.x - F.x, o.pos.z - F.z), b = hypot(o.q.p[0] - F.x, o.q.p[2] - F.z); if (o.t > 240 && a > 170 && b > 170 || /* atravessada na estrada: assim que ninguém esteja a olhar */ o.t > 12 && a > 28 && b > 28 && o.quieto && this.naVia(o) && (min(a, b) > 130 || !this.seVe(o))) { this.repoe(o); break; } } for (const [j, D] of this.dano) if (T - D.t > 200) this.dano.delete(j);
  }
}
