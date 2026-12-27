// Cenas de rua: gente que sobe e desce nas paragens, comitiva com batedores, ambulância com pressa, carro avariado que se pode ajudar a empurrar.
import * as THREE from 'three';
import { Vehicle } from '../vehicle.js';
import { Body } from '../people.js';
import { SPECS, coresDe } from './modelos.js';
import { Leve } from './fluxo.js';
import { lugarPara, pessoa } from './sentado.js';
import { motoGB } from '../moto.js';
import { GB, col } from '../geo.js';
import { G } from '../physics.js';
import { clamp, damp, wrapAngle } from '../util.js';
const rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[Math.floor(Math.random() * a.length)], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), t1 = V(), t2 = V(), t3 = V();

// ---------- Subir e descer ----------
const portaDe = v => v.kind === 'autocarro' || v.kind === 'minibus' ? v.S.L / 2 - 1.1 : v.S.candongo ? -0.35 : -0.5;
const aPorta = (v, out) => v.world(t1.set(-v.S.W / 2 - 0.5, 0, portaDe(v)), out);
function sobe(v) {
  let t = 0; return (e, dt) => { t += dt; if (v.removed || v.speed > 2.5 || t > 9 || e.st === 'flee') { e.ia = null; return; } const s = v.ai?.serv; if (s?.fase) s.seg = Math.min(14, Math.max(s.seg, s.t + 1.3)); aPorta(v, t2); const dx = t2.x - e.pos.x, dz = t2.z - e.pos.z; if (Math.hypot(dx, dz) < 0.65) { const L = v.asp?.gente; if (L && L.length < (v.S.lugares || 4) - 1) { let k = 1; while (L.some(q => q[0] === k)) k++; L.push(lugarPara(e, k)); } v.game.peds.remove(e); return; } return { tx: dx, tz: dz, sp: 2 }; };
}
const livrePed = e => !e.keep && !e.friend && !e.officer && !e.ia && !e.sala && !e.b.basin && (e.st === 'walk' || e.st === 'idle');
// Alguém desce e segue pelo passeio
function desce(T, v) { const g = T.game, P = g.peds; if (P.list.length > g.Q.peds + 5) return; aPorta(v, t3); const L = P.perto.em(t3.x, t3.z, 14)[0]; if (!L) return; let m = 1e9, s = 0; const pr = 2 * (L[2] - L[0] + L[3] - L[1]); for (let k = 0; k < pr; k += 3) { const q = P.at(L, k), d = Math.hypot(q[0] - t3.x, q[1] - t3.z); if (d < m) { m = d; s = k; } } if (m > 14) return; const o = v.asp?.gente?.pop(), q = o && pessoa(g, v, o), e = P.spawn({ pos: t3.clone().setY(v.pos.y), look: q?.look, set: { L, s, st: 'walk', off: rnd(-0.6, 0.6), ...(q && { variante: q.v, escala: q.escala }) } }); if (e) e.yaw = Math.atan2(-v.fwd.z, v.fwd.x); }
export function embarca(T, v, s) {
  const g = T.game; if (v.pos.distanceToSquared(g.camera.position) > 2500) return; aPorta(v, t2); const x = t2.x, z = t2.z, max = v.kind === 'taxi' ? (v.ocupado ? 0 : 1) : 2; let n = 0; for (const e of g.peds.list) { if (n >= max) break; if (!livrePed(e) || Math.hypot(e.pos.x - x, e.pos.z - z) > 11) continue; n++; e.ia = sobe(v); }
  if (v.kind === 'taxi' ? v.ocupado : Math.random() < 0.6) g.n?.daqui(0.9, () => { if (!v.removed && v.speed < 0.6) desce(T, v); });
}

// ---------- Batedor de mota ----------
let geoBat = null;
class Batedor {
  constructor(C, c, lado) {
    const g = this.g = C.g; this.C = C; this.c = c; c.mota = this; c.S = { L: 2.1, W: 0.95 }; c.off = c.offA = lado * 0.95; if (!geoBat) { const b = motoGB('#e6e4dc'), az = col('#123f8c'); b.box(-0.27, 0.62, -0.92, -0.13, 0.92, -0.52, col('#e6e4dc'), null, true); b.box(0.13, 0.62, -0.92, 0.27, 0.92, -0.52, col('#e6e4dc'), null, true); b.box(-0.275, 0.72, -0.925, 0.275, 0.79, -0.515, az, null, true); b.tube([[0, 0.92, -0.86], [0, 1.28, -0.88]], 0.012, 6, [0.4, 0.4, 0.4]); b.sphere(0, 1.31, -0.88, 0.05, 0.05, 0.05, [0.05, 0.16, 0.9], null, 8, 6); geoBat = b.build(); }
    this.root = new THREE.Group(); const m = new THREE.Mesh(geoBat, g.M.prop); m.castShadow = m.receiveShadow = true; this.root.add(m); g.scene.add(this.root); this.b = new Body(g, 'policia', 0.98); this.yaw = Math.atan2(c.hx, c.hz); this.lean = 0;
  }
  anda(dt) {
    const c = this.c, g = this.g, y = Math.atan2(c.hx, c.hz), w = wrapAngle(y - this.yaw) / Math.max(dt, 1e-3); this.yaw = y; this.lean = damp(this.lean, clamp(-w * c.sp / 9.81, -0.5, 0.5), 6, dt); const r = this.root, d2 = (c.p.x - g.camera.position.x) ** 2 + (c.p.z - g.camera.position.z) ** 2; r.visible = this.b.root.visible = d2 < 32400; if (!r.visible) return; r.position.set(c.p.x, c.p.y, c.p.z); r.rotation.set(0, y, this.lean + (c.sp < 0.4 ? 0.06 : 0), 'YXZ'); this.b.root.position.copy(t1.set(0, -0.07, -0.16).applyEuler(r.rotation).add(r.position)); this.b.root.rotation.copy(r.rotation); this.b.pose(dt, { sit: true, guia: true, speed: 0 });
    for (const v of g.vehicles) { const ox = c.p.x - v.pos.x, oz = c.p.z - v.pos.z; if (ox * ox + oz * oz > 20 || v.boat) continue; const a = ox * v.fwd.x + oz * v.fwd.z, s = ox * v.fwd.z - oz * v.fwd.x; if (Math.abs(a) < v.S.L / 2 + 0.7 && Math.abs(s) < v.S.W / 2 + 0.25 && Math.hypot(v.vel.x - c.hx * c.sp, v.vel.z - c.hz * c.sp) > 3.4) { this.cai(v); return; } }
  }
  luz(longe) { const c = this.c; if (this.root.visible && (this.g.time * 6 | 0) & 1) longe.halo(c.p.x - c.hx * 0.88, c.p.y + 1.31, c.p.z - c.hz * 0.88, 0.05, 0.2, 1.1, 0.8); }
  // Leva uma pancada: a mota cai para um lado e o agente levanta-se
  cai(v) {
    const g = this.g, c = this.c, f = c.sp * 0.6, o = g.props.queda('mota0', c.p.x, c.p.y + 0.15, c.p.z, this.yaw); o.body.setLinvel({ x: v.vel.x * 0.8 + c.hx * f, y: 2.2, z: v.vel.z * 0.8 + c.hz * f }, true); o.body.setAngvel({ x: rnd(-3, 3), y: rnd(-4, 4), z: rnd(-3, 3) }, true); const b = this.b, e = { b, pos: V(c.p.x, c.p.y, c.p.z), yaw: this.yaw, L: null, s: 0, dir: 1, sp: 0, base: 1.3, st: 'idle', t: 0, off: 0, body: null, ped: true, lod: 0 }; this.b = null; b.root.rotation.set(0, this.yaw, 0); b.root.visible = true; b.root.updateMatrixWorld(true); g.peds.list.push(e); g.peds.hit(e, { x: v.vel.x * 0.7 + c.hx * f, y: 2.6, z: v.vel.z * 0.7 + c.hz * f }, { x: v.vel.x * 0.2, y: 1, z: v.vel.z * 0.2 }); g.audio.crash(0.4 / (1 + b.root.position.distanceTo(g.camera.position) * 0.05)); if (v.driver === 'player') g.police.crime(1.2, 'Derrubaste um batedor da comitiva'); const L = this.C.T.fluxo.L, i = L.indexOf(c); if (i >= 0) L.splice(i, 1); this.fim();
  }
  fim() { this.g.scene.remove(this.root); this.b?.dispose(); this.b = null; this.morto = true; }
}

// ---------- Carro avariado ----------
const FALA_DONO = ['Morreu-me aqui, epá. Deve ser a bateria.', 'Aqueceu outra vez. Este kota não me respeita.', 'O mecânico disse que vinha já. Foi de manhã.', 'Dá aí uma mãozinha, faz favor!', 'Logo hoje, com este sol todo.'], FALA_FORCA = ['Força, força!', 'Um, dois, três… empurra!', 'Já vai pegar, já vai!', 'Mete a segunda, kota!', 'Isto é ginásio de graça!'], FALA_PEGOU = ['Pegou! Bué obrigado, salvaste o meu dia!', 'Aí sim! Toma, para uma gasosa fresca.', 'Eh pá, abençoado empurrão!'];
let geoTri = null; const triangulo = () => { if (geoTri) return geoTri; const b = new GB(), v = [0.95, 0.05, 0.03], L = [[-0.24, 0.03, 0], [0.24, 0.03, 0], [0, 0.45, 0]]; for (let i = 0; i < 3; i++) b.tube([L[i], L[(i + 1) % 3]], 0.028, 6, v); b.tube([[-0.2, 0.02, -0.12], [0.2, 0.02, 0.12]], 0.012, 4, [0.2, 0.2, 0.2]); b.tube([[0.2, 0.02, -0.12], [-0.2, 0.02, 0.12]], 0.012, 4, [0.2, 0.2, 0.2]); return geoTri = b.build(); };
class Avaria {
  constructor(C, s, modo) {
    const T = this.T = C.T, g = this.g = C.g, tipo = pick(['kota', 'kota', 'hatchv', 'candongo', 'pickups', 'break', 'hatchv']), S = this.S = SPECS[tipo], p = s.p, fd = clamp(s.e.hw - T.roads.offset(s.e, s.lane) - S.W / 2 - 0.2, 0, 1.6); this.modo = modo; this.dx = p.dx; this.dz = p.dz; const x = p.x - p.dz * fd, z = p.z + p.dx * fd, v = this.v = new Vehicle(g, tipo, pick(coresDe(tipo)), V(x, p.y + 0.03, z), Math.atan2(p.dx, p.dz), { dirt: 0.75 }); v.keep = true; v.hazard = true; v.lock = 'Está avariado. Não pega.'; v.ctl.hand = modo === 'empurra' ? 0 : 1;
    this.lado = s.p; this.e = s.e; this.from = s.from; this.lane = s.lane; const L = T.roads.lane(s.e, s.from, s.lane), u = L[L.length - 1]; this.resto = Math.hypot(u.x - p.x, u.z - p.z); this.gente = []; this.t = 0; this.m = 0; this.f = 0; this.fala = rnd(1, 4); this.dur = rnd(16, 30); this.y0 = Math.atan2(p.dx, p.dz);
    if (modo === 'parado') { const m = this.tri = new THREE.Mesh(triangulo(), g.M.prop); m.position.set(x - p.dx * (S.L / 2 + 12), 0, z - p.dz * (S.L / 2 + 12)); m.position.y = g.city.ground(m.position.x, m.position.z) + 0.01; m.rotation.y = Math.atan2(p.dx, p.dz); g.scene.add(m); } else v.asp.gente = [[0, 1, 4]];
  }
  local(e, x, z, k = 0) { this.v.world(t1.set(x, 0, z), t2); const dx = t2.x - e.pos.x, dz = t2.z - e.pos.z, d = Math.hypot(dx, dz), y = Math.atan2(this.v.fwd.x, this.v.fwd.z); if (d > 0.16) return { tx: dx, tz: dz, sp: Math.max(this.v.speed, Math.min(2, d * 2.4)) }; return { yaw: y + k }; }
  // Põe as pessoas quando o jogador se aproxima
  poeGente() {
    const g = this.g, S = this.S, v = this.v, nova = (x, z, f, pose) => { v.world(t1.set(x, 0, z), t2); const e = g.peds.spawn({ pos: t2.clone().setY(g.city.ground(t2.x, t2.z)), look: 'p' + pick([0, 2, 3, 5, 6, 7, 9, 11, 12]), set: { keep: true, st: 'idle', ia: f, poseExtra: pose } }); if (e) { e.yaw = this.y0; this.gente.push(e); } return e; };
    if (this.modo === 'parado') { this.dono = nova(-S.W / 2 - 0.42, S.L / 2 - 0.35, e => this.empurram ? this.local(e, -0.5, -S.L / 2 - 0.42) : this.local(e, -S.W / 2 - 0.42, S.L / 2 - 0.35, 1.25)); if (Math.random() < 0.6) nova(-S.W / 2 - 1.2, -0.4, e => this.empurram ? this.local(e, 0.5, -S.L / 2 - 0.42) : this.local(e, -S.W / 2 - 1.2, -0.4, 1.5)); }
    else for (const x of [-0.5, 0.5]) this.dono = nova(x, -S.L / 2 - 0.42, e => this.local(e, x, -S.L / 2 - 0.42), { hold: true });
  }
  tiraGente(solta) { for (const e of this.gente) if (!e.gone && this.g.peds.list.includes(e)) { if (solta) { e.keep = false; e.ia = null; e.poseExtra = null; e.st = 'idle'; } else this.g.peds.remove(e); } this.gente = []; }
  update(dt) {
    const g = this.g, v = this.v, n = g.n, d = v.pos.distanceTo(g.focus); this.t += dt; if (v.removed || v.dead) { this.tiraGente(true); return this.fim(); } if (d > 330 || (this.t > 420 && d > 70 && !g.traffic.visible(v.pos.x, v.pos.y, v.pos.z))) return this.fim(true); const perto = d < 95; if (perto && !this.gente.length && !this.pegou) this.poeGente(); else if (d > 130 && this.gente.length) this.tiraGente(); if (this.pegou) { if ((this.festa -= dt) < 0) { this.tiraGente(true); return this.fim(); } return; }
    if (this.modo === 'parado') { if (d < 60 && v.asp.n < 2 && !v.asp.pecas.has('capo') && !this.empurram) v.porta('capo', 1e9, 0.9); if (d < 60 && Math.random() < dt * 5 && !this.empurram) { v.world(t1.set(rnd(-0.3, 0.3), this.S.H * 0.55, this.S.L / 2 - 0.55), t2); g.fx.smoke.add({ x: t2.x, y: t2.y, z: t2.z, vy: rnd(0.5, 1), vx: rnd(-0.2, 0.2), vz: rnd(-0.2, 0.2), l: 1.8, s0: 0.12, s1: 0.8, r: 0.82, g: 0.82, b: 0.82, a: 0.24 }); } }
    // Empurrar: a velocidade sobe com a força de quem lá está
    const npc = this.modo === 'empurra' && this.gente.length ? 1 : this.empurram ? 0.8 : 0, eu = this.eu ? this.f : 0, alvo = npc * 0.85 + eu * 1.15; if (this.modo === 'empurra' || this.empurram) { let ff = alvo; v.ctl.hand = alvo > 0.05 ? 0 : 1; v.neutro = alvo > 0.05; const h = g.phys.cast(v.pos.x + v.fwd.x * (this.S.L / 2 + 0.15), v.pos.y + 0.7, v.pos.z + v.fwd.z * (this.S.L / 2 + 0.15), v.fwd.x, 0, v.fwd.z, 2.2, G.RAY_ALL, v.body); if (h) ff = 0; const vf = v.fwdSpeed, m = this.S.mass; if (ff > 0.05 || vf > 0.05) { const j = clamp((ff - vf) * 3 * dt, -0.05, 0.03) * m; v.body.applyImpulse({ x: v.fwd.x * j, y: 0, z: v.fwd.z * j }, true); const w = v.body.angvel(), y = wrapAngle(this.y0 - Math.atan2(v.fwd.x, v.fwd.z)); v.body.setAngvel({ x: w.x, y: clamp(y * 2, -0.2, 0.2), z: w.z }, true); } this.m += Math.max(0, vf) * dt; if (perto) this.dur -= dt * (eu > 0.3 ? 2.2 : 1); this.tosse = (this.tosse ?? 2.5) - dt; if (this.tosse < 0 && vf > 0.4) { this.tosse = rnd(2.2, 4); this.arranque(d, false); } if ((this.modo === 'empurra' && !this.eu && this.dur < 0) || (this.eu && this.m > 5 && this.dur < 0) || (this.eu && this.m > 13) || this.m > this.resto - 9) this.pega(); }
    this.accoes(d, n); this.fala -= dt; if (this.fala < 0 && d < 22 && this.gente.length) { this.fala = rnd(6, 13); g.vida?.fala.solta(pick(this.gente), pick(this.modo === 'empurra' || this.empurram ? FALA_FORCA : FALA_DONO), 2.8); }
  }
  // Ajudar: só a pé, atrás do carro
  accoes(d, n) {
    const g = this.g, pl = g.player, v = this.v; if (!n || d > 12 || pl.car || this.eu || !n.livre() || n.act || g.missions.run || g.police.level) return; v.world(t1.set(0, 0, -this.S.L / 2 - 0.5), t2); const D = Math.hypot(pl.pos.x - t2.x, pl.pos.z - t2.z); if (D < 2 && n.accao('empurra', 'Ajudar a empurrar', { d: D }) && n.comeca('empurrar', () => this.largou())) {
      if (this.modo === 'parado') { this.empurram = true; v.asp.fecha?.('capo'); const o = this.dono, e = this.gente.find(q => q !== o); if (o && !o.gone) { g.peds.remove(o); this.gente = this.gente.filter(q => q !== o); } v.asp.gente = [[0, 1, 4]]; if (e) e.poseExtra = { hold: true }; } else { const e = this.gente[1]; if (e) { g.peds.remove(e); this.gente.splice(1, 1); } }
      this.eu = true; this.f = 0; this.lugar = 0.5; g.hud.hint('<b>W</b> fazer força · <b>S</b> largar', 5, 'Manípulo para a frente para fazer força, para trás para largar.'); pl.guia = dt => this.guia(dt);
    }
  }
  guia(dt) {
    const g = this.g, p = g.player, I = g.input, v = this.v, y = Math.atan2(v.fwd.x, v.fwd.z), my = g.menuOpen || g.cut ? 0 : I.moveY; this.f = damp(this.f, clamp(my, 0, 1), 4, dt); v.world(t1.set(this.lugar, 0, -this.S.L / 2 - 0.5), t2); p.pos.set(damp(p.pos.x, t2.x, 14, dt), g.city.ground(t2.x, t2.z) + 0.02, damp(p.pos.z, t2.z, 14, dt)); p.yaw = y; p.vel.copy(v.vel); p.speed = v.speed; p.grounded = true; p.rb.setTranslation({ x: p.pos.x, y: p.pos.y + 0.88, z: p.pos.z }, true); const b = p.b; b.root.visible = p.cam.mode !== 2; b.root.position.copy(p.pos); b.root.rotation.set(0.16 + this.f * 0.16, y, 0, 'YXZ'); b.pose(dt, { speed: v.speed * 1.2 + this.f * 0.15, hold: true }); if (my < -0.5 || p.st === 'rag' || v.removed) g.n.acaba('largou');
  }
  largou() { const p = this.g.player; p.guia = null; this.eu = false; this.f = 0; p.b.root.rotation.set(0, p.yaw, 0); if (!this.pegou && this.modo === 'parado') { this.v.ctl.hand = 1; } }
  arranque(d, bom) { const a = this.g.audio, k = 1 / (1 + d * 0.08); if (d > 60) return; if (!a.ligar?.(this.v, bom)) for (let i = 0; i < (bom ? 3 : 4); i++) a.burst(0.09, 520, 140, 0.3 * k, 'bandpass', 1.4, i * 0.13); if (bom) a.tone(46, 92, 0.7, 0.35 * k, 'sawtooth', 0.4); this.v.world(t1.set(0.4, 0.3, -this.S.L / 2), t2); for (let i = 0; i < (bom ? 9 : 4); i++) this.g.fx.smoke.add({ x: t2.x, y: t2.y, z: t2.z, vx: -this.v.fwd.x * rnd(0.4, 1.4), vy: rnd(0.2, 0.6), vz: -this.v.fwd.z * rnd(0.4, 1.4), l: 1.6, s0: 0.14, s1: 0.9, r: 0.22, g: 0.22, b: 0.23, a: 0.4 }); }
  pega() {
    const g = this.g, v = this.v, T = this.T, ajudou = this.eu; this.pegou = true; this.festa = 5; this.arranque(v.pos.distanceTo(g.focus), true); if (ajudou) { g.n.acaba('pegou'); g.n.recebe(Math.round(rnd(6, 14)) * 50, 'Uma gasosa pela ajuda'); g.stats.empurroes = (g.stats.empurroes || 0) + 1; } v.asp.fecha?.('capo'); v.hazard = false; v.lock = null; v.keep = false; v.neutro = false; v.asp.gente = []; v.ctl.hand = 0;
    for (const e of this.gente) e.poseExtra = { wave: true }, e.ia = () => ({ yaw: this.y0 }); const e = this.gente[0], fl = pick(FALA_PEGOU); if (v.pos.distanceTo(g.focus) < 30) g.vida?.fala.diz(ajudou || !e ? { pos: v.pos } : e, ajudou ? fl : pick(['Pegou! Vai, vai, vai!', 'Não desligues mais isso!']), 3.4, ajudou ? 2.1 : 1.95);
    const L = T.roads.lane(this.e, this.from, this.lane); let k = 0; while (k < L.length - 2 && (L[k].x - v.pos.x) * L[k].dx + (L[k].z - v.pos.z) * L[k].dz < 4) k++; g.n?.daqui(1.3, () => { if (v.removed || v.driver || v.dead) return; v.driver = null; new T.Driver(T, v, this.e, this.from, this.lane, k); v.ai.arranca = 2; v.ai.side = -Math.max(0, v.ai.fd || 0.8); });
  }
  fim(tudo) { if (this.eu) this.g.n.acaba('fim'); if (this.tri) this.g.scene.remove(this.tri); this.tiraGente(!tudo); if (tudo && !this.v.removed && !this.pegou && this.v !== this.g.player.car) this.v.remove(); this.morto = true; }
}

// ---------- Quem marca as cenas ----------
export class Cenas {
  constructor(T) { this.T = T; this.g = T.game; this.t = 1; this.com = rnd(110, 200); this.amb = rnd(60, 130); this.ava = rnd(25, 60); this.bat = []; this.saidas = []; this.avaria = null; }
  pode() { const g = this.g; return g.state === 'play' && !g.missions?.run && !g.cut && (g.density ?? 1) > 0.6; }
  // Carros com prioridade, em fila, que vão passar pela rua do jogador. Saem um a um do mesmo sítio, longe da vista
  fila(tipos, o) {
    const T = this.T, F = T.fluxo, R = T.roads, P = this.g.focus, N = this.g.city.nodes, s = F.sitio(false, e => e.main && !e.dirt && e.len > 34); if (!s) return null; const L = R.lane(s.e, s.from, 0), i = Math.min(s.i, L.length - 4), p = L[i]; if (!p) return null; const rua = R.nearestEdge(P.x, P.z)?.e, dn = n => (N[n].x - p.x) ** 2 + (N[n].z - p.z) ** 2, alvo = rua ? dn(rua.a) < dn(rua.b) ? rua.a : rua.b : R.nearest(P.x, P.z), C = [];
    this.saidas.push({ tipos: tipos.slice(), s: { e: s.e, from: s.from, lane: 0, i, p }, limit: o.limit, coluna: tipos.length > 1 ? new Map() : null, campo: R.field(alvo), rua, C, t: 0 }); this.sai(0); return C;
  }
  sai(dt) {
    for (let k = this.saidas.length - 1; k >= 0; k--) {
      const q = this.saidas[k], F = this.T.fluxo; if ((q.t -= dt) > 0 || !F.livre(q.s.p.x, q.s.p.z, 7.5)) continue; const t = q.tipos.shift(), c = new Leve(F, t.tipo, q.s, { cor: t.cor, limit: q.limit, sp: 9 }); c.coluna = q.coluna; c.guia = true; c.prioridade = true; c.field = q.campo; c.ateLa = true; c.rua = q.rua; c.sirene = !!t.sirene; F.L.push(c); q.C.push(c); q.t = 1.1; if (t.bat) this.bat.push(new Batedor(this, c, t.bat)); if (!q.tipos.length) this.saidas.splice(k, 1);
    }
  }
  comitiva() { const C = this.fila([{ tipo: 'policia', bat: -1 }, { tipo: 'policia', bat: 1 }, { tipo: 'policia', sirene: true }, { tipo: 'suvluxo', cor: '#0b0c0e' }, { tipo: 'limusina', cor: '#0a0b0d' }, { tipo: 'suvluxo', cor: '#0b0c0e' }, { tipo: 'policiaSUV', sirene: true }], { limit: 15.5 }); this.ultima = C || this.ultima; return !!C; }
  ambulancia() { const C = this.fila([{ tipo: 'ambulancia', sirene: true }], { limit: 18 }); this.ultima = C || this.ultima; return !!C; }
  avariado(modo = Math.random() < 0.55 ? 'parado' : 'empurra', s) { if (this.avaria) return false; if (!s) for (let k = 0; k < 5 && !s; k++) { s = this.T.fluxo.sitio(false, e => (e.main || e.ln > 1) && !e.dirt && e.len > 70); if (s) { s.lane = (s.e.ln || 1) - 1; const L = this.T.roads.lane(s.e, s.from, s.lane); s.i = Math.min(s.i, Math.max(3, L.length - 9)); s.p = L[s.i]; if (!s.p || !this.T.clear(s.p.x, s.p.z, 9)) s = null; } } if (!s) return false; this.avaria = new Avaria(this, s, modo); return true; }
  update(dt) {
    const g = this.g; if (this.saidas.length) this.sai(dt); for (let i = this.bat.length - 1; i >= 0; i--) { const b = this.bat[i]; if (!b.morto && !this.T.fluxo.L.includes(b.c)) b.fim(); if (b.morto) this.bat.splice(i, 1); else b.anda(dt); } if (this.avaria) { this.avaria.update(dt); if (this.avaria?.morto) { this.avaria = null; this.ava = rnd(100, 200); } }
    if (!this.pode()) return; const h = g.sky.hour; if (!this.avaria && (this.ava -= dt) < 0) { this.ava = 12; this.avariado(); } if ((this.amb -= dt) < 0) this.amb = this.ambulancia() ? rnd(170, 320) : 15; if (h > 6.5 && h < 20.5 && (this.com -= dt) < 0) this.com = !g.police.level && this.comitiva() ? rnd(280, 460) : 20;
  }
  desenha(longe) { for (const b of this.bat) b.luz(longe); }
}
