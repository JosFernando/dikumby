// Carrinha furada: a carrinha de valores anda às voltas ao bairro com a porta de trás a bater, e de poucos em poucos segundos cai-lhe um maço.
// Por onde ela passa e onde cada maço cai são contas iguais para todos, feitas a partir das horas: ninguém manda a carrinha a ninguém. Só se
// põe um carro a sério na rua quando ela anda por perto; de longe é um ponto no mapa. O que um apanha some para todos.
import * as THREE from 'three';
import { GB } from '../geo.js';
import { acaso, cifra, SITIOS } from '../comum.js';
import { PLACES } from '../mapa.js';
import { Vehicle } from '../vehicle.js';
import { poeNoTransito } from '../veiculos/rumo.js';
import { faixa, naFaixa, volta } from '../veiculos/circuito.js';
import { com } from '../gente/vias.js';
import { fmtKz, lerp } from '../util.js';
import { colunas, longe, maco, macos, tilinta } from './macos.js';

const { hypot, floor, max, min, sin, cos, abs, atan2 } = Math, PASSO = 5.5, FICA = 46, MAX = 10, CAI = 0.62, PERTO = 210, ATRAS = 3.1, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), P3 = new THREE.Vector3(), UM = new THREE.Vector3(1, 1, 1), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), CIMA = new THREE.Vector3(0, 1, 0), LADO = new THREE.Vector3(1, 0, 0);
const PORTAS = ['cfe', 'cfd']; let GM = null;

export class Carrinha {
  constructor(M, e, o) { this.M = M; this.g = M.g; this.e = e; this.h = cifra(e.i); this.s = o?.s | 0; this.cedo = this.movel = true; this.foi = new Set(); this.L = []; this.k = -1; this.u = 0; this.o = {}; this.tm = 0; this.q = null; this.it = this.prepara(); }
  *prepara() {
    const g = this.g, e = this.e, s = this.h % 100 / 15, C = [[e.x, e.z, 1700], [e.x, e.z, 1000], [e.x, e.z, 2500], ...SITIOS.map(k => PLACES[k]).sort((a, b) => hypot(a.x - e.x, a.z - e.z) - hypot(b.x - e.x, b.z - e.z)).slice(0, 3).map(p => [p.x, p.z, 1700])]; let L = null;
    for (const [x, z, t] of C) if ((L = yield* volta(g, x, z, t, s))) break; if (!L) { this.mau = true; return; } this.P = yield* faixa(g, L); this.onde(); this.M.marcaJ();
  }
  // Quantos segundos leva de caminho; antes de começar está parada na partida
  get pausa() { return false; }
  get anda() { return max(0, (this.g.comum.agora - this.e.t0) / 1000); }
  onde() { const o = naFaixa(this.P, this.u = this.anda, this.o); (this.q ||= {}).x = o.x; this.q.z = o.z; this.q.y = o.y; return o; }
  // Aonde levar quem quer ir ter com ela: um bocado mais à frente, para a ver chegar
  get chega() { return this.P ? naFaixa(this.P, this.anda + 9, {}) : null; }
  update(dt) {
    const g = this.g; if (this.it) { const t = performance.now(); let r; do r = this.it.next(); while (!r.done && performance.now() - t < 2.5); if (r.done) this.it = null; return; } if (!this.P) return;
    const o = this.onde(), F = g.focus, d = hypot(o.x - F.x, o.z - F.z), v = this.v, T = g.comum.agora; if ((this.tm -= dt) < 0) { this.tm = 0.2; const m = g.marcas?.get('evento'); if (m) { m.x = o.x; m.z = o.z; } }
    if (!v && d < PERTO && T > this.e.t0 - 6000 && T < this.e.t1) this.poe(o); else if (v && (v.removed || d > PERTO + 60)) { if (!v.removed) v.remove(); this.v = null; } if (this.v) this.viva(this.v, o, d, dt); if (T >= this.e.t0) this.caidos(T);
  }

  // ---------- A carrinha ----------
  poe(o) {
    const g = this.g; g.traffic.desocupa?.(o.x, o.z, 9); const v = this.v = new Vehicle(g, 'valores', this.pinta || '#e9e6dc', new THREE.Vector3(o.x, o.y + 0.05, o.z), atan2(o.dx, o.dz), { dirt: 0.35 }); v.keep = v.moved = true; v.driver = this; v.lock = 'Esta não pára para ninguém'; v.abre = true; v.hazard = true; v.engineOn = true; v.body.setGravityScale(0, true); v.body.setLinvel({ x: o.dx * o.v, y: 0, z: o.dz * o.v }, true); v.step = dt => this.leva(v, dt); this.uv = this.u;
  }
  // Segue o caminho pela hora, mas é um carro a sério: cede às pancadas e empurra quem se puser à frente
  leva(v, dt) {
    const p0 = this.pausa; if (!p0) this.uv += dt; const o = naFaixa(this.P, this.uv, this.a ||= {}), b = v.body, p = b.translation(), r = b.rotation(), sp = this.anda > 0 && !p0 ? o.v : 0; v.pp.copy(v.pos); v.pq.copy(v.quat); v.pos.set(p.x, p.y, p.z); v.quat.set(r.x, r.y, r.z, r.w); q1.setFromAxisAngle(CIMA, atan2(o.dx, o.dz)).multiply(q2.setFromAxisAngle(LADO, -Math.atan(o.sobe))); const ex = o.x - p.x, ey = o.y + 0.03 - p.y, ez = o.z - p.z, vx = o.dx * sp, vy = o.sobe * sp, vz = o.dz * sp;
    if (ex * ex + ey * ey + ez * ez > 64) { b.setTranslation({ x: o.x, y: o.y + 0.03, z: o.z }, true); b.setRotation(q1, true); b.setLinvel({ x: vx, y: vy, z: vz }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); v.pos.set(o.x, o.y + 0.03, o.z); v.pp.copy(v.pos); v.quat.copy(q1); v.pq.copy(q1); }
    else { const l = b.linvel(), w = b.angvel(), k = 1 - Math.exp(-dt * 16), K = 6; b.setLinvel({ x: lerp(l.x, vx + ex * K, k), y: lerp(l.y, vy + ey * K, k), z: lerp(l.z, vz + ez * K, k) }, true); q2.copy(v.quat).invert().premultiply(q1); const s = (q2.w < 0 ? -2 : 2) * K; b.setAngvel({ x: lerp(w.x, q2.x * s, k), y: lerp(w.y, q2.y * s, k), z: lerp(w.z, q2.z * s, k) }, true); }
    v.vel.set(vx, vy, vz); v.speed = v.fwdSpeed = sp; v.fwd.set(0, 0, 1).applyQuaternion(v.quat); v.up.set(0, 1, 0).applyQuaternion(v.quat); const f = sp / v.S.R; for (const k of v.wheels) { k.omega = f; k.rot += f * dt; k.steer = k.rear ? 0 : this.vira || 0; }
  }
  viva(v, o, d, dt) {
    const g = this.g; this.uv = this.u; v.health = 100; v.dents = 0; v.sub = 0; v.contacts = 4; v.rpm = 900 + o.v * 160; v.load = 0.4; const a = naFaixa(this.P, this.u + 0.6, this.b ||= {}); this.vira = Math.max(-0.5, Math.min(0.5, atan2(o.dz * a.dx - o.dx * a.dz, o.dx * a.dx + o.dz * a.dz) * 1.1));
    /* as portas de trás abertas, a bater */ for (const k of PORTAS) { const D = v.asp.pecas?.get(k); if (D) { D.t = 1; D.alto = D.D.max * (0.7 + 0.3 * sin(g.time * (k === 'cfe' ? 4.6 : 3.7)) * (o.v > 1 ? 1 : 0)); } else if (v.asp.n >= 0 && v.asp.n < 2) v.asp.abre(k, 1, 0.8, true); }
    /* notas soltas a voar atrás */ if (d < 70 && o.v > 2 && (this.tn = (this.tn || 0) - dt) < 0) { this.tn = 0.13; const c = [[0.3, 0.72, 0.55], [0.75, 0.48, 0.78], [0.95, 0.62, 0.3]][(Math.random() * 3) | 0]; g.fx.spark.add({ x: o.x - o.dx * ATRAS + (Math.random() - 0.5) * 1.6, y: o.y + 1.2 + Math.random() * 0.9, z: o.z - o.dz * ATRAS + (Math.random() - 0.5) * 1.6, vx: -o.dx * 1.4 + (Math.random() - 0.5) * 2.2, vy: 0.9 + Math.random() * 1.4, vz: -o.dz * 1.4 + (Math.random() - 0.5) * 2.2, l: 1.6 + Math.random(), s0: 0.13, s1: 0.1, r: c[0], g: c[1], b: c[2], a: 0.9, grav: 1.5, drag: 1.6 }); }
  }

  // ---------- Os maços ----------
  // O maço k: a que horas cai e onde. Sai pela porta de trás, para um lado ou para o outro
  maco(k) { const t = (k + 0.6 + 0.5 * acaso(this.h, k * 2)) * PASSO, o = naFaixa(this.P, t, {}), l = (acaso(this.h, k * 2 + 1) - 0.5) * 2.6, x = o.x - o.dx * (ATRAS + 0.5) - o.dz * l, z = o.z - o.dz * (ATRAS + 0.5) + o.dx * l; return { k, t: this.e.t0 + t * 1000, x, z, y: this.g.city.ground(x, z), dx: o.dx * o.v * 0.3, dz: o.dz * o.v * 0.3, a: acaso(this.h, k + 500) * 6.28, no: false }; }
  caidos(T) {
    const g = this.g, J = g.player, F = g.focus, w = floor((T - this.e.t0) / 1000 / PASSO); if (this.k < 0) this.k = max(0, w - floor(FICA / PASSO) - 1); while (this.k <= w) { const p = this.maco(this.k++); if (p.t < this.e.t1 - 4000) this.L.push(p); } let novo = false;
    for (const a of g.rede.amigos.values()) if (a.ev?.[0] === this.M.cod && a.ev[2]) for (let i = 0; i < 30; i++) if (a.ev[2] >> i & 1 && !this.foi.has(a.ev[1] + i)) { this.foi.add(a.ev[1] + i); novo = true; } if (novo) this.M.manda(); const c = J.car, P = c ? c.pos : J.pos, R = c ? 3.1 : 1.8, pode = !g.n.dentro && J.st !== 'rag' && !g.dying && !g.cut; let mexe = false, sujo = this.sujo; this.sujo = false;
    for (let i = this.L.length - 1; i >= 0; i--) {
      const p = this.L[i], u = (T - p.t) / 1000; if (u > FICA || this.foi.has(p.k)) { this.L.splice(i, 1); sujo = true; continue; } if (u < 0) continue; if (u < CAI) mexe = true; else if (!p.no) { p.no = sujo = true; if (hypot(p.x - F.x, p.z - F.z) < 40) g.fx.dust?.({ x: p.x, y: p.y + 0.1, z: p.z }, 2); }
      if (p.no && pode && abs(p.x - P.x) < R && abs(p.z - P.z) < R && hypot(p.x - P.x, p.z - P.z) < R && abs(p.y - P.y) < 2.8) { this.L.splice(i, 1); sujo = true; this.foi.add(p.k); this.s++; g.n.recebe(this.e.kz, '', true); tilinta(g); this.M.manda(); }
    }
    if (mexe || sujo || this.mexia) this.desenha(T); this.mexia = mexe; if (sujo) this.luzes();
  }
  desenha(T) {
    const g = this.g; if (!this.m) { GM ||= (() => { const b = new GB(); maco(b); return b.build(); })(); const m = this.m = new THREE.InstancedMesh(GM, g.M.prop, MAX); m.count = 0; m.frustumCulled = false; m.castShadow = true; g.scene.add(m); } let n = 0;
    for (const p of this.L) { const u = min(1, (T - p.t) / 1000 / CAI); if (u < 0 || n >= MAX) continue; const s = 1 - u; E3.set(s * 5, p.a, s * 3); P3.set(p.x + p.dx * s, p.y + s * (1.25 + u * 1.4), p.z + p.dz * s); M4.compose(P3, Q.setFromEuler(E3), UM); this.m.setMatrixAt(n++, M4); } this.m.count = n; this.m.instanceMatrix.needsUpdate = true;
  }
  luzes() {
    const g = this.g, L = this.L.filter(p => p.no), b = this.c ||= g.missions.makeMarker('#ffc93c'); b.geometry.dispose(); b.visible = L.length > 0; if (L.length) { const o = L[0]; b.geometry = colunas(L.map(p => [p.x - o.x, p.y - o.y, p.z - o.z])); b.position.set(o.x, o.y, o.z); }
    L.forEach((p, k) => g.n.marca('carrinha:' + k, { x: p.x, z: p.z, nome: 'Maço de kumbu', cor: '#ffc93c', letra: '•', longe: 170 })); for (let k = L.length; k < (this.marcas || 0); k++) g.n.marca('carrinha:' + k); this.marcas = L.length;
  }

  // ---------- O que se lê ----------
  // Aos outros vai o que já se foi dos últimos trinta, apanhado por mim ou por outra pessoa: mais do que os que podem estar no chão
  get estado() { const b = max(0, this.k - 30); let m = 0; for (let i = 0; i < 30; i++) if (this.foi.has(b + i)) m |= 1 << i; return [b, m, this.s]; }
  get resta() { return this.e.t1; }
  sub(d) { if (this.mau) return 'Hoje ela não sai'; if (!this.P) return 'A sair da garagem'; const s = this.s ? this.M.lugarDe(this.s) + macos(this.s) : '', o = this.o; return d > 60 ? [s, `${longe(d)}${s ? '' : ` · ${com('em', this.g.rede.lugar(o.x, o.z))}`}`].filter(Boolean).join(' · ') : s || 'Vai atrás dela!'; }
  get txt() { return `A carrinha de valores anda às voltas com a porta de trás aberta, a perder kumbu. Vai atrás dela: cada maço vale ${fmtKz(this.e.kz)}, e quem apanhar mais leva outros ${fmtKz(this.premio)}.`; }
  nota(s) { return macos(s); }
  get premio() { return this.e.kz * 6; }
  tira() {
    const g = this.g, v = this.v; this.it = null; this.v = null; if (v && !v.removed) { delete v.step; v.abre = v.hazard = false; v.lock = null; v.driver = null; v.body.setGravityScale(1, true); for (const k of PORTAS) v.asp.fecha?.(k); if (!poeNoTransito(g, v)) { v.keep = false; v.abandoned = true; this.M.sobra(v); } }
    if (this.m) { g.scene.remove(this.m); this.m.dispose(); this.m = null; } if (this.c) { g.scene.remove(this.c); this.c.geometry.dispose(); this.c.material.dispose(); this.c = null; } for (let k = 0; k < (this.marcas || 0); k++) g.n.marca('carrinha:' + k); this.marcas = 0; this.L = [];
  }
}
