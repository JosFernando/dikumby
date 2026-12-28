// O que se atira com a mão: pedras, petardos da época e latas de fumo. A apontar vê-se a curva; o objecto voa, bate,
// ressalta e rola até parar. O petardo só faz barulho (toda a gente olha para lá); o fumo tapa a vista a quem persegue.
import * as THREE from 'three';
import { smooth } from '../util.js';
import { monta } from './modelos.js';
import { ARMA } from './lista.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + (b - a) * Math.random(), t1 = V(), t2 = V(), D = V(), P0 = V(), VEL = V();
const FORCA = 15.5, SAI = 0.29, NA = 26;

export class Atirar {
  constructor(A) { this.A = A; this.g = A.g; this.L = []; this.nuvens = []; this.vai = null; this.ruido = null; }
  // De onde sai e com que velocidade: um pouco acima da linha do olhar
  tiro(p, v) { const g = this.g, pl = g.player; g.camera.getWorldDirection(D); const h = Math.hypot(D.x, D.z) || 1e-3, a = Math.atan2(D.y, h) + 0.2, y = pl.yaw; p.set(pl.pos.x - Math.cos(y) * 0.24 + Math.sin(y) * 0.32, pl.pos.y + 1.78, pl.pos.z + Math.sin(y) * 0.24 + Math.cos(y) * 0.32); v.set(D.x / h * Math.cos(a), Math.sin(a), D.z / h * Math.cos(a)).multiplyScalar(FORCA); v.x += pl.vel.x * 0.6; v.z += pl.vel.z * 0.6; }
  antes(dt, pronto, mira, I) {
    const A = this.A, g = this.g, pl = g.player, t = g.time, a = A.a; if (this.vai) pl.apronta = true; if (!pronto) return; if (mira) pl.apronta = true; if (I.hit.M0 && t >= A.proxT && !this.vai) { const s = g.n.m.combate?.respeito(pl.pos); if (s) { g.hud.toast(s.motivo || 'Aqui guarda-se respeito.'); return; } A.proxT = t + a.cad; this.vai = { t, a }; pl.b.toca('lanca', { cola: 0.07 }); pl.stam = Math.max(0, pl.stam - 0.03); }
  }
  update(dt) {
    const g = this.g, A = this.A, pl = g.player, t = g.time, q = this.vai; if (q && pl.st !== 'foot') { this.vai = null; A.M.vazia = false; } else if (q && t - q.t > SAI) { if (!q.foi) { q.foi = true; this.tiro(P0, VEL); this.lanca(q.a.id, P0, VEL, pl); A.M.vazia = true; A.tira(q.a.id, 1); g.audio.golpe?.('vento', 0.7, P0.x, P0.y, P0.z); } else if (t - q.t > 0.62) { this.vai = null; A.M.vazia = false; } }
    this.arco(A.mira && A.a.tipo === 'atira' && !q); for (const p of [...this.L]) this.voa(p, dt); for (const c of [...this.nuvens]) this.nuvem(c, dt); if (this.ruido && t - this.ruido.t > 8) this.ruido = null;
  }
  lanca(id, p, v, quem) { const m = monta(this.g, id); if (!m) return null; m.position.copy(p); this.g.scene.add(m); const o = { id, a: ARMA[id], m, v: v.clone(), w: V(rnd(-9, 9), rnd(-4, 4), rnd(-9, 9)), quem, t: 0, bat: 0, par: 0 }; this.L.push(o); return o; }
  tira(p) { p.m.removeFromParent(); const i = this.L.indexOf(p); if (i >= 0) this.L.splice(i, 1); }
  voa(p, dt) {
    const g = this.g, pos = p.m.position; p.t += dt; if (!p.par) { for (let r = dt; r > 0; r -= 1 / 60) { const h = Math.min(r, 1 / 60); p.v.y -= 9.81 * h; const l = p.v.length() * h; if (l < 1e-5) break; t1.copy(p.v).normalize(); const c = this.A.B.raio(pos, t1, l + 0.06, p.quem); if (c.t < l + 0.06) { if (!this.bate(p, c, t1)) return; break; } pos.addScaledVector(p.v, h); } p.m.rotation.x += p.w.x * dt; p.m.rotation.y += p.w.y * dt; p.m.rotation.z += p.w.z * dt; }
    if (p.a.pavio && p.t > p.a.pavio) { if (p.id === 'petardo') this.rebenta(pos); else this.nuvens.push({ x: pos.x, y: pos.y, z: pos.z, t: 0, d: 14, r: 0, k: 0 }); this.tira(p); return; } if (p.id === 'fumo' && p.t > 0.5) this.g.fx.smoke.add({ x: pos.x, y: pos.y + 0.05, z: pos.z, vx: rnd(-0.4, 0.4), vy: 0.8, vz: rnd(-0.4, 0.4), l: 0.8, s0: 0.1, s1: 0.7, r: 0.86, g: 0.86, b: 0.84, a: 0.4, drag: 1.5, grav: -0.2 }); if (!p.a.pavio && p.t > (p.par ? 14 : 20)) this.tira(p); if (pos.y < -30) this.tira(p);
  }
  // Bateu em alguma coisa. Falso se o objecto desapareceu
  bate(p, c, d) {
    const g = this.g, pos = p.m.position, vel = p.v.length(); pos.addScaledVector(d, Math.max(0, c.t - 0.05)); if (c.agua) { g.fx.splash(pos, 6, 0.4); g.audio.burst(0.12, 900, 260, 0.12); this.tira(p); return false; } const n = c.n ? t2.set(c.n.x, c.n.y, c.n.z).normalize() : t2.copy(d).negate();
    if (c.e || c.amigo) { if (c.e && p.a.dano && vel > 4) { const C = g.n.m.combate; C?.fere(c.e, { dano: p.a.dano * (c.zona === 'cabeca' ? 1.8 : 1), tipo: 'pedra', zona: c.zona, de: p.quem?.pos, forca: p.a.forca, derruba: p.a.derruba, autor: p.quem }); g.audio.golpe?.('soco', 0.6, pos.x, pos.y, pos.z); if (p.quem === g.player) this.A.acertou(c.e.lu?.ko); } p.v.multiplyScalar(-0.18); p.v.y = 0.4; return true; }
    if (c.alvo) c.alvo.acerta(pos, p.quem, p.a); const v = c.dono?.wheels ? c.dono : null; if (v && vel > 5 && !v.remoto && !p.bat) { const l = v.local(pos, t1), S = v.S; if (p.id === 'pedra' && !v.boat && S.roof && l.y > S.H * 0.6 && !(v.blinda > 1)) { const N = t1.copy(n).applyQuaternion(v.quat.clone().invert()); v.asp?.parte?.(N.z > 0.45 ? 'v_pb' : N.z < -0.45 ? 'v_vt' : 'v_' + (l.z > 0 ? 'f' : 't') + (N.x > 0 ? 'e' : 'd')); g.audio.golpe?.('vidro', 0.8, pos.x, pos.y, pos.z); } else g.audio.golpe?.('chapa', 0.4, pos.x, pos.y, pos.z); if (!v.driver && v.temAlarme) v.alarme = 9; else if (v.ai && v.driver === v.ai) { v.ai.medo = g.time + 5; g.aiHorn = 0.6; } }
    else if (c.dono?.prop && vel > 6) { const o = c.dono; if (o.fixed) { if (o.d.break && o.d.break < 260) g.props.break(o, { x: p.v.x * 6, y: 4, z: p.v.z * 6 }, pos); } else o.body.applyImpulseAtPoint({ x: p.v.x * 0.5, y: 0.5, z: p.v.z * 0.5 }, pos, true); } if (vel > 2.5 && !v) g.audio.burst(0.05, 1500, 420, Math.min(0.2, vel * 0.016) / (1 + g.camera.position.distanceTo(pos) * 0.08), 'bandpass');
    p.bat++; const k = p.v.dot(n); p.v.addScaledVector(n, -(1 + (p.id === 'pedra' ? 0.32 : 0.38)) * k).multiplyScalar(0.66); p.w.multiplyScalar(0.6); pos.addScaledVector(n, 0.02); if (n.y > 0.6 && p.v.length() < 0.9) p.par = 1; return true;
  }
  rebenta(P) {
    const g = this.g, n = g.n, x = P.x, y = P.y, z = P.z, r = (s, k) => ({ x, y: y + 0.1, z, vx: rnd(-s, s), vy: rnd(0.5, s), vz: rnd(-s, s), l: rnd(0.2, 0.5) * k }); if (!g.audio.toca?.('t_pistola', { v: 3.8, r: 0.7, x, y, z, raio: 320, eco: 0.8 })) g.audio.tiro('pistola', x, y, z); g.fx.glow.add({ x, y: y + 0.1, z, l: 0.09, s0: 1.1, s1: 2, r: 6, g: 4, b: 2, a: 1, drag: 0, grav: 0 }); for (let i = 0; i < 16; i++) g.fx.spark.add({ ...r(6, 1), s0: 0.1, s1: 0.02, r: 5, g: 2.6, b: 0.7, a: 1, drag: 2.5, grav: 6 }); for (let i = 0; i < 5; i++) g.fx.smoke.add({ ...r(1.4, 3), s0: 0.3, s1: 1.5, r: 0.8, g: 0.8, b: 0.8, a: 0.4, drag: 2.4, grav: -0.3 });
    this.ruido = { x, z, t: g.time }; for (const e of g.peds.emRedor(x, z, 24, [])) { if (e.officer || e.keep) continue; const d = Math.hypot(e.pos.x - x, e.pos.z - z); if (d < 4.5) g.peds.assusta(e, { x, z }, d); else g.peds.atende(e, x, z, rnd(1.6, 3.4)); } n.avisa('petardo', x, z);
  }
  nuvem(c, dt) { const g = this.g; c.t += dt; if (c.t > c.d) { this.nuvens.splice(this.nuvens.indexOf(c), 1); return; } if (!c.ass) { c.ass = true; g.peds.scare(c, 6); g.audio.burst(1.4, 2600, 900, 0.16, 'highpass'); } c.r = 4.3 * smooth(0, 2.4, c.t) * (1 - 0.7 * smooth(c.d - 2.5, c.d, c.t)); if (c.t < c.d - 2) for (c.k += dt * (c.t < 1.5 ? 20 : 9); c.k > 1; c.k--) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * c.r * 0.75; g.fx.smoke.add({ x: c.x + Math.cos(a) * r, y: c.y + rnd(0.2, 1.5), z: c.z + Math.sin(a) * r, vx: Math.cos(a) * 0.5, vy: rnd(0.05, 0.35), vz: Math.sin(a) * 0.5, l: rnd(2.2, 3.4), s0: 1.1, s1: 3.6, r: 0.84, g: 0.85, b: 0.83, a: 0.5, drag: 0.7, grav: -0.03 }); } }
  // Há fumo entre estes dois sítios?
  tapa(a, b) { for (const c of this.nuvens) { const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1e-6, u = Math.min(1, Math.max(0, ((c.x - a.x) * dx + (c.z - a.z) * dz) / l2)), x = a.x + dx * u - c.x, z = a.z + dz * u - c.z; if (x * x + z * z < c.r * c.r * 0.8 && Math.abs(c.y - a.y) < 5) return true; } return false; }
  // Curva de pontinhos até onde vai cair. Com p e v é a de uma coisa qualquer que vá nas mãos (js/mod/objectos.js)
  arco(on, p, v) {
    const g = this.g; if (!on) { if (this.pa) this.pa.visible = false; return; } if (!this.pa) { const m = this.pa = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 5), new THREE.MeshBasicMaterial({ color: 0xf7f1e3, transparent: true, opacity: 0.85, fog: false }), NA + 1); m.frustumCulled = false; g.scene.add(m); this.mt = new THREE.Matrix4(); } if (p) { P0.copy(p); VEL.copy(v); } else this.tiro(P0, VEL); let n = 0; const m = this.pa, h = 0.05; t2.copy(P0); let fim = false; for (let i = 0; i < NA && !fim; i++) { t1.copy(VEL); VEL.y -= 9.81 * h; const l = t1.length() * h; D.copy(t1).normalize(); const c = this.A.B.raio(t2, D, l, g.player); if (c.t < l) { t2.addScaledVector(D, c.t); fim = true; } else t2.addScaledVector(t1, h); const s = fim ? 3.4 : 1; if (i > 1 || fim) m.setMatrixAt(n++, this.mt.makeScale(s, s, s).setPosition(t2)); }
    m.count = n; m.instanceMatrix.needsUpdate = true; m.visible = true;
  }
}
