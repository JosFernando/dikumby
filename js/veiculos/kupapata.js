// Kupapatas: a mota nova para os que andam na rua, a viagem vista do banco de trás, o serviço de kupapata
// e de fretes para o jogador, e as kingas que andam no trânsito.
import * as THREE from 'three';
import { Driver } from '../traffic.js';
import { PLACES } from '../city.js';
import { zona } from '../bairros.js';
import { Body, quemJa } from '../people.js';
import { G } from '../physics.js';
import { SEA } from '../materials.js';
import { col } from '../geo.js';
import { CORES } from '../moto.js';
import { clamp, damp, dampAngle, wrapAngle, smooth, fmtKz } from '../util.js';
import { V, sombra } from './base.js';
import { DuasRodas, S_MOTAS, poeCapacete, tiraCapacete } from './duasrodas.js';
import { RAKE, modeloMota, capaceteGeo } from './modmotas.js';
import { vagar } from '../vagar.js';
import { novo, bloco, letras, placa, MATE, LACA } from './geometria.js';

const X = V(1, 0, 0), t1 = V(), t2 = V(), t3 = V(), lug = V(), hip = Math.hypot, rnd = (a, b) => a + (b - a) * Math.random(), pick = L => L[Math.floor(Math.random() * L.length)], POVO = Array.from({ length: 14 }, (_, i) => 'p' + i), gente = () => pick(POVO);
// O mesmo peso que estradas.js dá a cada estrada
const custo = e => e.len / (e.ln > 2 ? 1.6 : e.main ? 1.25 : 1);

// ---------- Corpos que passam da rua para o banco de trás e voltam ----------
function tiraCorpo(g, e) { const D = g.peds, b = e.corpo ? e.corpo() : e.b, i = D.list.indexOf(e); if (i >= 0) D.list.splice(i, 1); if ('_b' in e) { e._b = null; if (D.corpos) D.corpos--; } e.gone = true; e.body = null; return b; }
function poeCorpo(g, b, x, y, z, yaw, o) { const D = g.peds, P = V(x, y, z); b.root.quaternion.identity(); b.root.rotation.set(0, yaw, 0); b.root.position.copy(P); b.root.visible = true; if (D.recebe) return D.recebe(b, P, yaw, o); const e = { b, pos: P, yaw, L: null, s: 0, dir: 1, sp: 0, base: 1.3, st: 'idle', t: 0, off: 0, body: null, ped: true, lod: 0, ...o }; D.list.push(e); return e; }
function diz(g, e, t, seg = 3, alt = 2) { g.vida?.fala?.diz(e, t, seg, alt); }
const chaoEm = (g, x, y, z) => { const h = g.phys.cast(x, y + 1.6, z, 0, -1, 0, 5, G.RAY_STATIC); return h ? y + 1.6 - h.timeOfImpact : g.city.ground(x, z); };

// Entra na estrada que leva ao nó pedido (ou numa qualquer), sempre pela faixa de fora: em duas rodas anda-se encostado à direita
function entra(d, nx) {
  const R = d.T.roads, c = d.g.city, n = d.to, L0 = c.nodes[n].e; let ne = null; if (nx !== undefined) { for (const id of L0) if (R.other(c.edges[id], n) === nx) ne = c.edges[id]; } else { const o = L0.map(i => c.edges[i]).filter(e => e !== d.e); ne = o.length ? pick(o) : d.e; }
  if (!ne) return false; const lane = (ne.ln || 1) - 1, L = R.lane(ne, n, lane); d.from = n; d.lane = lane; d.e = ne; d.to = R.other(ne, n); if (!L.length) return false; const a = d.pts[d.pts.length - 1] || L[0]; d.pts.push(...R.turn(a, L[0], c.nodes[n].dead), ...L); (d.gates ||= []).push(d.gate); d.gate = { n: d.to, p: L[L.length - 1], e: ne }; return true;
}
// Cópia de uma geometria com a pintura já nos vértices, para o material dos objectos
function pintada(geo, cor) { const g = geo.clone(), c = g.attributes.color, e = g.attributes.aMat, k = col(cor); for (let i = 0; i < c.count; i++) if (e.getZ(i) === 1) c.setXYZ(i, c.getX(i) * k[0], c.getY(i) * k[1], c.getZ(i) * k[2]); g.deleteAttribute('aMat'); return g; }

// ================= A mota nova por cima da que anda no trânsito =================
export class Montada {
  constructor(K, m) {
    const g = this.g = K.g, M = modeloMota('mota'), S = S_MOTAS.mota, mat = K.tinta(m.cor); this.K = K; this.m = m; this.velha = m.root.children[0]; this.y0 = m.yaw; this.giro = 0; this.sp0 = m.sp; this.lod = 0;
    // Faz-se passar por uma mota a sério só para sentar as pessoas: mesmos punhos, mesmos pousa-pés
    const f = this.f = Object.assign(Object.create(DuasRodas.prototype), { game: g, S, M3: M, rp: V().copy(m.pos), rq: new THREE.Quaternion(), fwd: m.fwd, ys: [0, 0], chao: 2, caida: false, lean: 0, emp: 0, esforco: 0, guiador: 0, pedalada: 0, speed: 0, assento: [0, 0, 0], pendura: [0, 0, 0] }); f.gl = V(S.punho[0], S.punho[1] - M.cab[1], S.punho[2] - M.cab[2]).applyAxisAngle(X, -RAKE);
    const P = this.perto = new THREE.Group(), p = (geo, pai = P) => { const q = new THREE.Mesh(geo, mat); q.castShadow = q.receiveShadow = true; pai.add(q); return q; }; p(M.quadro); const c = new THREE.Group(); c.position.set(...M.cab); c.rotation.x = RAKE; P.add(c); this.garfo = new THREE.Group(); c.add(this.garfo); p(M.frente, this.garfo);
    const r = M.rodas[0]; this.rf = p(M.rf, this.garfo); this.rf.position.set(r[0], r[1] - M.cab[1], r[2] - M.cab[2]).applyAxisAngle(X, -RAKE); this.rt = p(M.rt); this.rt.position.set(...M.rodas[1]); P.visible = false; m.root.add(P); m.som ||= { tipo: 'mota', rot: 0, carga: 0 };
    // Muitas levam um cliente atrás
    const quem = !m.livre && Math.random() < (g.Q.motas > 2 ? 0.45 : 0.35) && quemJa(POVO); if (quem) { this.pas = new Body(g, quem, rnd(0.94, 1.02)); poeCapacete(g, this.pas, pick(['#e9e4d8', '#1f4f8a', '#b3261a'])); }
  }
  update(dt) {
    const g = this.g, m = this.m, f = this.f, cd = m.pos.distanceTo(g.camera.position), perto = cd < (g.Q.cars > 11 ? 46 : 32); if (perto !== this.perto.visible) { this.perto.visible = perto; this.velha.visible = !perto; }
    f.rp.copy(m.pos); f.rq.setFromEuler(m.root.rotation); f.speed = m.sp; f.lean = m.root.rotation.z; f.ys[0] = f.ys[1] = m.pos.y; const w = wrapAngle(m.yaw - this.y0) / Math.max(dt, 1e-3); this.y0 = m.yaw; f.guiador = damp(f.guiador, clamp(w * 1.25 / Math.max(2.5, m.sp), -0.5, 0.5), 8, dt); const r = m.sp / 5.6, ac = m.sp - this.sp0; this.sp0 = m.sp; m.som.rot = damp(m.som.rot, clamp(0.2 + (r - Math.floor(r)) * 0.5 + (r > 1 ? 0.12 : 0), 0, 1), 9, dt); m.som.carga = damp(m.som.carga, ac > 0.001 ? 0.8 : 0.2, 6, dt);
    if (perto) { this.giro += m.sp / 0.3 * dt; this.garfo.rotation.y = f.guiador; this.rf.rotation.x = this.rt.rotation.x = this.giro; if (m.b && !m.b.rag) { const B = m.b.bones, acena = m.para > 0 && m.chama; if (acena) for (let i = 0; i < 3; i++) (this.q ||= [0, 1, 2].map(() => new THREE.Quaternion()))[i].copy(B[8 + i].quaternion); f.aposPose(m.b, dt); if (acena) for (let i = 0; i < 3; i++) B[8 + i].quaternion.copy(this.q[i]); } }
    if (this.pas) { const vis = cd < 150; this.pas.root.visible = vis; this.lod += dt; if (vis && (cd < 40 && !(g.eco?.ap > 1 && cd > 13) || this.lod > (g.eco?.ap > 1 ? 0.2 : 0.06))) { f.senta(this.pas, this.lod, true); this.lod = 0; this.pp = null; } else if (vis) { /* entre duas poses segue agarrado à mota */ const R = this.pas.root.position, q = this.pp ||= R.clone().sub(m.pos); R.copy(m.pos).add(q); } if (m.para > 0 && m.sp < 0.3) this.apeia(); }
  }
  // Mancha escura debaixo das rodas: sem ela a mota parece voar, porque o mapa de sombras não apanha pneus tão finos
  sombra() { const m = this.m; if (m.pos.distanceToSquared(this.g.camera.position) < 3600) sombra(this.g, m.pos.x, m.pos.y, m.pos.z, m.yaw, 0.62, 2.1); }
  // Chamaram a mota: o cliente que ia nela desce ali mesmo
  apeia() { const g = this.g, m = this.m, b = this.pas, x = m.pos.x - m.fwd.z * 1.2, z = m.pos.z + m.fwd.x * 1.2; this.pas = null; tiraCapacete(b); const e = poeCorpo(g, b, x, chaoEm(g, x, m.pos.y, z), z, m.yaw - 1.57, {}); diz(g, e, pick(['Fico já aqui. Obrigada, kota!', 'Tá bom aqui, wí. Valeu!', 'É já aqui. Fica com o troco.']), 3); }
  fim() {
    const g = this.g, m = this.m, b = this.pas; this.pas = null; if (!b) return; if (m.b || g.peds.list.length > 60) { tiraCapacete(b); b.dispose(); return; }
    // A mota foi ao chão: quem ia atrás cai também e levanta-se a refilar
    tiraCapacete(b); const f = m.sp * 0.6, e = poeCorpo(g, b, m.pos.x - m.fwd.x * 0.5, m.pos.y + 0.1, m.pos.z - m.fwd.z * 0.5, m.yaw, {}); g.peds.hit(e, { x: m.fwd.x * f, y: 2.4, z: m.fwd.z * f }, { x: 0, y: 1, z: 0 }); g.n.daqui(4.6, () => { if (!e.gone) diz(g, e, pick(['Aiué, o meu joelho!', 'Nunca mais subo numa mota!', 'E quem é que me paga a camisa?']), 3); });
  }
}

// ================= Kinga no trânsito: bicicleta a sério, levada por um caminho =================
class Kinga {
  constructor(K, s, quem) {
    const g = this.g = K.g; this.K = K; const d = this.d = new Driver(g.traffic, { kind: 'bicicleta' }, s.e, s.from, (s.e.ln || 1) - 1), L = d.pts; let m = 1e9, i = 0; L.forEach((p, k) => { const q = hip(p.x - s.p.x, p.z - s.p.z); if (q < m) { m = q; i = k; } }); d.pts = L.slice(Math.min(i, Math.max(0, L.length - 3))); d.extend = () => entra(d);
    const p = d.pts[0]; this.c = V(p.x, p.y, p.z); this.yaw = Math.atan2(p.dx, p.dz); this.off = 1.5; this.sp = 3.6; this.lim = rnd(3.7, 4.8); this.alvo = V(p.x - p.dz * 1.5, p.y, p.z + p.dx * 1.5); this.lod = 0; this.sino = rnd(6, 20);
    const v = this.v = new DuasRodas(g, 'bicicleta', this.alvo.clone().setY(p.y + 0.02), this.yaw, pick(['#2f7f46', '#b3261a', '#1f5fa8', '#d9a21b', '#3a3d42'])); v.kinga = this; v.driver = this; v.step = dt => this.passo(dt); v.render = (a, q) => { DuasRodas.prototype.render.call(v, a, q); if (this.b) this.monta(q); }; this.b = new Body(g, quem, rnd(0.95, 1.03));
  }
  // Física: o corpo segue o caminho por velocidade, por isso continua a bater e a ser empurrado
  passo(dt) {
    const v = this.v; if (!v.le(dt)) return; const b = v.body, A = this.alvo, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), ex = clamp(A.x - v.pos.x, -1.5, 1.5), ez = clamp(A.z - v.pos.z, -1.5, 1.5); b.setLinvel({ x: fx * this.sp + ex * 5, y: clamp((A.y - v.pos.y) * 14, -7, 7), z: fz * this.sp + ez * 5 }, true); const yb = Math.atan2(v.fwd.x, v.fwd.z), w = clamp(wrapAngle(this.yaw - yb) * 9, -4, 4); b.setAngvel({ x: 0, y: w, z: 0 }, true);
    v.ys[0] = v.ys[1] = A.y; v.chao = 2; v.airT = 0; v.lean = damp(v.lean, clamp(-w * this.sp / 9.81, -0.4, 0.4) + (this.sp < 0.4 ? 0.05 : 0), 6, dt); v.guiador = damp(v.guiador, clamp(w * 1.1 / Math.max(2, this.sp), -0.5, 0.5), 8, dt); v.roda += this.sp / 0.34 * dt; v.rodaT = v.roda; const ped = this.sp > 0.6 && !this.trava; v.cad = damp(v.cad, ped ? 2.4 + this.sp * 0.8 : 0, 4, dt); v.pedalada += v.cad * dt; v.som.rot = clamp(this.sp / 11, 0, 1); v.som.carga = ped ? 0.4 : 0; if (v.pancada > 2.3) this.caiu = true;
  }
  monta(dt) { const v = this.v, b = this.b; this.lod += dt; b.root.visible = v.dCam < 150; if (!b.root.visible) return; if (v.dCam < 40 && !(this.g.eco?.ap > 1 && v.dCam > 13) || this.lod > (this.g.eco?.ap > 1 ? 0.2 : 0.06)) { v.senta(b, this.lod, false); this.lod = 0; } else { b.root.position.set(...v.assento).applyQuaternion(v.rq).add(v.rp); b.root.quaternion.copy(v.rq); } }
  update(dt) {
    const g = this.g, v = this.v, d = this.d, P = this.c, pts = d.pts; if (v.removed) return this.fim(); if (v.driver !== this) return this.levada(); if (this.caiu) return this.derruba(); if (P.distanceToSquared(g.focus) > 34000 || P.y < SEA - 1) return this.fim();
    while (pts.length > 1) { const p = pts[0], q = pts[1], dx = q.x - p.x, dz = q.z - p.z; if ((P.x - p.x) * dx + (P.z - p.z) * dz > (dx * dx + dz * dz) * 0.35 || hip(P.x - p.x, P.z - p.z) < 1.5) pts.shift(); else break; } if (pts.length < 10 && !d.extend() && pts.length < 2) return this.fim();
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); let vt = this.lim * (g.sky.wet > 0.4 ? 0.8 : 1), tx = pts[0].x, tz = pts[0].z, D = 0, px = P.x, pz = P.z; for (let i = 0; i < Math.min(5, pts.length); i++) { const p = pts[i]; D += hip(p.x - px, p.z - pz); px = p.x; pz = p.z; if (D < 4.2) { tx = p.x; tz = p.z; } }
    const G0 = d.gates?.[0] || d.gate, st = G0.p, dg = (st.x - P.x) * st.dx + (st.z - P.z) * st.dz; if (dg < -3) d.gates?.shift(); else if (dg < 16 && g.city.nodes[G0.n].signal && g.traffic.light(G0.n, Math.abs(st.dx) > Math.abs(st.dz)) === 0) vt = Math.min(vt, Math.sqrt(Math.max(0, 3.4 * (dg + 1))));
    // Passa por fora dos carros parados; se não couber, espera
    let a = 99, b = 99, c = 99; const ve = (ox, oz, w, l, os) => { const rx = ox - P.x, rz = oz - P.z, f = rx * fx + rz * fz; if (f < 0.3 || f > 11 + l) return; const s = -rx * fz + rz * fx, q = Math.max(0, os + (f - l - 1.1) * 0.8); if (Math.abs(s - 1.5) < w + 0.36) a = Math.min(a, q); if (Math.abs(s - 2.2) < w + 0.36) b = Math.min(b, q); if (Math.abs(s - 0.4) < w + 0.36) c = Math.min(c, q); };
    for (const o of g.vehicles) { if (o === v || o.boat || Math.abs(o.pos.x - P.x) > 16 || Math.abs(o.pos.z - P.z) > 16) continue; const al = Math.abs(o.fwd.x * fx + o.fwd.z * fz); ve(o.pos.x, o.pos.z, (al * o.S.W + (1 - al) * o.S.L) / 2, (al * o.S.L + (1 - al) * o.S.W) / 2, o.vel.x * fx + o.vel.z * fz); } for (const m of g.motos) ve(m.pos.x, m.pos.z, 0.4, 0.9, m.sp * (m.fwd.x * fx + m.fwd.z * fz)); let gentes = false; for (const e of g.peds.list) if (e.st !== 'rag' && Math.abs(e.pos.x - P.x) < 9 && Math.abs(e.pos.z - P.z) < 9) { const q = a; ve(e.pos.x, e.pos.z, 0.4, 0.3, 0); if (a < q) gentes = true; } const J = g.player; if (!J.car) { const q = a; ve(J.pos.x, J.pos.z, 0.45, 0.4, 0); if (a < q) gentes = true; }
    const la = clamp(G0.e.hw - g.traffic.roads.offset(G0.e, (G0.e.ln || 1) - 1) - 0.55, 0.3, 2.2); let o = Math.min(1.5, la), q = Math.min(a, vt); if (la > 1.8 && Math.min(b, vt) > q + 0.4) { o = la; q = Math.min(b, vt); } if (Math.min(c, vt) > q + 1.2) { o = 0.4; q = Math.min(c, vt); } this.off = damp(this.off, o, 1.6, dt); vt = Math.min(vt, q); this.sino -= dt; if (gentes && this.sino < 0 && v.dCam < 26) { this.sino = rnd(7, 16); K_sino(g, v.pos); if (Math.random() < 0.5) diz(g, { pos: v.pos }, pick(['Olha a kinga!', 'Dá licença, família!', 'Cuidado aí à frente!']), 2.2, 1.9); }
    this.trava = vt < this.sp - 0.1; this.sp = vt < this.sp ? Math.max(vt, this.sp - dt * 3.6) : Math.min(vt, this.sp + dt * 1.3); if (this.sp > 0.2) this.yaw = dampAngle(this.yaw, Math.atan2(tx - P.x, tz - P.z), 1.6 + this.sp * 0.5, dt); const f2x = Math.sin(this.yaw), f2z = Math.cos(this.yaw); P.x += f2x * this.sp * dt; P.z += f2z * this.sp * dt; P.y = damp(P.y, pts[0].y, 7, dt); this.alvo.set(P.x - f2z * this.off, P.y, P.z + f2x * this.off);
  }
  livra() { const v = this.v; delete v.step; delete v.render; v.kinga = null; if (v.driver === this) v.driver = null; }
  // Bateram-lhe: a bicicleta tomba e o ciclista rebola
  derruba() { const g = this.g, v = this.v, b = this.b, w = v.vel.clone(), J = g.player.car; this.b = null; this.livra(); v.abandoned = true; v.pancada = 0; v.tomba(v.lean < 0 ? -1 : 1); const e = poeCorpo(g, b, v.pos.x, v.pos.y + 0.15, v.pos.z, this.yaw, {}); g.peds.hit(e, { x: w.x * 0.9, y: 2.2, z: w.z * 0.9 }, { x: 0, y: 0.8, z: 0 }); if (J && J.pos.distanceTo(v.pos) < J.S.L / 2 + 2.6 && J.speed > 2) { g.police.crime(0.22, 'Derrubaste um ciclista'); g.n.daqui(4.4, () => { if (!e.gone) diz(g, e, pick(['Não me viste, chefe?!', 'A minha kinga nova, epá!', 'Conduzes com os pés?!']), 3); }); } this.K.kingas.delete(this); }
  // O jogador tirou-lha
  levada() { const g = this.g, v = this.v, b = this.b, l = v.lf; this.b = null; this.livra(); if (b) { const x = v.pos.x + l.x * 0.9, z = v.pos.z + l.z * 0.9, e = poeCorpo(g, b, x, chaoEm(g, x, v.pos.y, z), z, this.yaw, {}); g.peds.hit(e, { x: l.x * 2.6, y: 1.4, z: l.z * 2.6 }, { x: l.x, y: 0.5, z: l.z }); if (v.driver === 'player') { g.police.crime(0.2, 'Alguém viu o roubo da kinga'); g.n.avisa('crime', 'roubo', { x: v.pos.x, z: v.pos.z, grau: 0.3 }); } g.n.daqui(3.4, () => { if (!e.gone) diz(g, e, pick(['Ei! A minha kinga!', 'Agarra que é ladrão!', 'Volta aqui, ó malandro!']), 3); }); } this.K.kingas.delete(this); }
  fim() { const v = this.v; this.b?.dispose(); this.b = null; if (!v.removed) { this.livra(); v.remove(); } this.K.kingas.delete(this); }
}
// Campainha: dois toques de metal
function K_sino(g, p) { const d = p.distanceTo(g.camera.position), k = 0.16 / (1 + d * 0.12); for (const t of [0, 0.13]) { g.audio.tone?.(2350, 2310, 0.32, k, 'sine', t); g.audio.tone?.(3720, 3690, 0.2, k * 0.5, 'sine', t); } }

// ================= Clientes =================
// calma = quanto custa cada susto, tempo e paga multiplicam; no pedido, % é o bairro
const CLIENTES = [
  { k: 'calmo', w: 4, calma: 1, tempo: 1, paga: 1, pede: ['%, faz favor. Com calma, hã.', '%, kota. Quanto é que fazes?', 'Leva-me para casa: %.', '%. Vai pela via boa.'] },
  { k: 'pressa', w: 3, calma: 0.7, tempo: 0.78, paga: 1.35, pede: ['%, rápido! O chefe já ligou três vezes.', '%! Estou atrasada, voa!', 'Tenho entrevista. %, depressa!'] },
  { k: 'medo', w: 2, calma: 1.7, tempo: 1.2, paga: 1.2, pede: ['É a minha primeira vez… %, devagar.', '%. Se deitares muito, eu salto!'] },
  { k: 'mercado', w: 2, look: ['mama1', 'mama2'], calma: 1.45, tempo: 1.1, paga: 1.25, pede: ['%, meu filho. Cuidado com os ovos!', '%. Levo aqui o jantar de seis.'] },
  { k: 'banga', w: 1, calma: 0.35, tempo: 0.85, paga: 1.15, pede: ['%! Mostra lá o que essa mota dá.', '% com estilo, wi. Hoje há festa.'] },
];
const FRETES = [
  { k: 'arca', w: 3, calma: 1.1, tempo: 1.15, paga: 1.5, pede: ['Esta arca vai para %. Ainda não está paga!', 'É a arca da minha irmã. %, devagar.'] },
  { k: 'colchao', w: 2, calma: 0.6, tempo: 1, paga: 1.3, pede: ['Um colchão para %. Eu vou a segurar.', 'Mudança! O colchão fica em %.'] },
  { k: 'grades', w: 3, calma: 1.6, tempo: 1.1, paga: 1.6, pede: ['Gasosa para %. Se partir, pagas tu.', 'É para uma festa em %. Com jeito!'] },
];
const SUSTO = { trava: ['Epá, trava com calma!', 'Quase beijava o teu capacete!'], deita: ['Tás a deitar muito isto!', 'Endireita, endireita!'], lomba: ['Aiué, as minhas costas!', 'Viste essa lomba ou não?'], cavalo: ['Baixa a roda, maluco!', 'Isto não é circo!'], bate: ['Cuidado, homem!', 'Queres matar-me?!'] };
const SUSTO_C = { trava: ['Ouviste? Escorregou tudo!', 'Olha a carga!'], deita: ['Vai tombar, vai tombar!', 'Mais devagar nas curvas!'], lomba: ['Partiu-se alguma coisa aí!', 'Viste essa lomba ou não?'], bate: ['A minha mercadoria!', 'Isso vais descontar!'], cavalo: ['Mais devagar!'] };
const BOM = ['Obrigada. Conduzes bem!', 'Ficou leve. Até amanhã!', 'Toma, fica com o troco.', 'Vou dizer às primas para te chamarem.'], MAU = ['Nunca mais, ouviste?', 'As pernas ainda me tremem…', 'Pago, mas para a próxima vou a pé.'], TARDE = ['Perdi a hora. Toma metade.', 'Com esta demora ia a pé!'];
const BOM_C = ['Tudo inteiro. Sim senhor!', 'Nem um risco. Toma, mereceste.', 'Ajudas a descarregar? Estou a brincar. Obrigado!'], MAU_C = ['Olha o estado disto!', 'Metade está partida. Pago metade.'];
const PASSEIO = ['Segura bem, vou por uma kikonda!', 'Tá-se bem aí atrás?', 'De carro ficavas aí uma hora.', 'Olha os candongueiros, param em qualquer lado.', 'Eu era de escritório. Aqui apanho vento.', 'Esta via, quando chove, só de barco.', 'Vês este pôr do sol? É meu todos os dias.', 'Se vires um buraco, avisa.'];
const sorte = L => { let s = 0; for (const c of L) s += c.w; let r = Math.random() * s; for (const c of L) if ((r -= c.w) < 0) return c; return L[0]; };

// Carga para o triciclo: arca, colchão ou grades de gasosa. Origem no meio, em baixo
const CARGA = {}; function geoCarga(k) {
  if (CARGA[k]) return CARGA[k]; const g = novo();
  if (k === 'arca') { const B = [0.84, 0.85, 0.84], A = [0.03, 0.22, 0.5]; bloco(g, -0.5, 0.03, -0.3, 0.5, 0.6, 0.3, B, LACA, 0.03); bloco(g, -0.51, 0.6, -0.31, 0.51, 0.7, 0.31, [0.9, 0.9, 0.89], LACA, 0.035); for (const s of [-1, 1]) { letras(g, 'Frijá', { mapa: (u, v) => [s * u, 0.36 + v, s * 0.302], n: [0, 0, s], alt: 0.13, esp: 0.24, cor: A, e: LACA, inclina: 0.18 }); placa(g, [-0.5, 0.26, s * 0.301], [0.5, 0.26, s * 0.301], [0.5, 0.3, s * 0.301], [-0.5, 0.3, s * 0.301], A, LACA); } bloco(g, -0.09, 0.6, 0.31, 0.09, 0.635, 0.335, [0.05, 0.05, 0.05], MATE, 0.008); for (const x of [-0.44, 0.44]) for (const z of [-0.24, 0.24]) bloco(g, x - 0.03, 0, z - 0.03, x + 0.03, 0.04, z + 0.03, [0.03, 0.03, 0.03], MATE, 0.005); }
  else if (k === 'colchao') { const seg = 22; for (let v = 0; v < 2; v++) { const r = v ? 0.19 : 0.32; g.m = new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0, 0.33, 0); g.lathe(0, 0, v ? [[0.02, -0.56], [r, -0.56], [r, 0.56], [0.02, 0.56]] : [[0.2, -0.53], [r - 0.03, -0.55], [r, -0.5], [r, -0.3, [0.55, 0.62, 0.72]], [r, -0.28, [0.82, 0.8, 0.74]], [r, 0.28, [0.82, 0.8, 0.74]], [r, 0.3, [0.55, 0.62, 0.72]], [r, 0.5], [r - 0.03, 0.55], [0.2, 0.53]], seg, v ? [0.6, 0.57, 0.5] : [0.55, 0.62, 0.72]); g.m = null; } for (const x of [-0.3, 0.3]) { g.m = new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x, 0.33, 0); g.lathe(0, 0, [[0.322, -0.02], [0.33, 0], [0.322, 0.02]], seg, [0.45, 0.08, 0.05]); g.m = null; } }
  else { const C = [[0.62, 0.05, 0.03], [0.04, 0.2, 0.5], [0.85, 0.5, 0.04]]; let i = 0; for (const [x, y, z] of [[-0.26, 0, 0], [0.26, 0, 0], [-0.26, 0.29, 0.02], [0.26, 0.29, -0.02], [0.02, 0.58, 0]]) { const c = C[i++ % 3], d = c.map(q => q * 0.6); bloco(g, x - 0.24, y, z - 0.17, x + 0.24, y + 0.05, z + 0.17, d, MATE, 0.004); for (const s of [-1, 1]) { bloco(g, x - 0.24, y + 0.04, z + s * 0.17 - 0.012, x + 0.24, y + 0.22, z + s * 0.17 + 0.012, c, MATE, 0.004); bloco(g, x + s * 0.24 - 0.012, y + 0.04, z - 0.17, x + s * 0.24 + 0.012, y + 0.24, z + 0.17, c, MATE, 0.004); } for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) g.lathe(x - 0.19 + a * 0.076, z - 0.12 + b * 0.08, [[0.028, y + 0.05], [0.028, y + 0.19], [0.012, y + 0.25], [0.013, y + 0.275], [0.001, y + 0.276]], 5, a % 2 ? [0.2, 0.09, 0.02] : [0.03, 0.16, 0.05]); } }
  const q = g.build(); q.deleteAttribute('aMat'); return CARGA[k] = q;
}

export class Kupapatas {
  constructor(g, M) {
    this.g = g; this.M = M; this.mont = new Map(); this.kingas = new Set(); this.tintas = []; this.via = null; this.s = null; this.kT = 4; vagar.poe(function* () { for (const k of ['mota', 'bicicleta', 'tresrodas', 'rapida']) { modeloMota(k); yield; } capaceteGeo(); }); const vida = g.vida; (g.fx.extra ||= []).push(() => { for (const M of this.mont.values()) M.sombra(); });
    // A viagem continua a escolher-se no menu de vida.js; o que muda é que agora se vai mesmo em cima da mota
    if (vida) { this.viagem0 = vida.viagem.bind(vida); this.vai0 = vida.vai.bind(vida); vida.viagem = (modo, m) => { this.mt = modo === 'kupapata' ? m : null; /* pedida no telemóvel: já sabe para onde é */ if (this.mt?.dest && !g.missions.run && !g.police.level) { const o = m.dest; m.dest = null; if (g.player.money >= o.preco) return this.leva(o, m); } return this.viagem0(modo, m); }; vida.vai = (o, modo) => modo === 'kupapata' ? this.leva(o, this.mt) : this.vai0(o, modo); const L = modeloMota('mota').longe; vida.geoMota = CORES.map(c => pintada(L, c)); }
  }
  tinta(i) { let t = this.tintas[i]; if (!t) { t = this.tintas[i] = this.g.M.makeCar(CORES[i]); t.userData.uDirt.value = 0.22; } return t; }

  update(dt) {
    const g = this.g, br = g.sky.night > 0.25 || g.sky.rain > 0.4 ? 1 : 0; for (const t of this.tintas) if (t) { const L = t.userData.uL.value; L[1] = L[7] = damp(L[1], br, 6, dt); L[2] = L[1] * 0.28; }
    for (const m of g.motos) { this.Mota ||= m.constructor; if (!this.mont.has(m)) this.mont.set(m, new Montada(this, m)); } for (const [m, M] of this.mont) if (m.removed) { M.fim(); this.mont.delete(m); } else M.update(dt);
    this.poeKingas(dt); for (const k of this.kingas) k.update(dt); if (this.via) this.viaja(dt); this.servico(dt);
  }
  // Quantas kingas andam na rua: poucas, menos à noite e à chuva
  poeKingas(dt) {
    const g = this.g; if (g.fechada) { /* rua fechada para uma prova */ for (const k of [...this.kingas]) if (k.v.driver === k) k.fim(); this.kT = 1; return; } this.kT -= dt; if (this.kT > 0) return; this.kT = 2.5; const h = g.sky.hour, q = Math.max(1, Math.round((g.Q.motas ?? 3) * 0.6)) * (g.density ?? 1) * (g.comum?.regra('transito') ?? 1), n = Math.round(q * (g.sky.rain > 0.4 ? 0.2 : 1) * (h < 5.4 || h > 21.5 ? 0.3 : 1)); if (this.kingas.size >= n) return; const s = g.traffic.spot(this.quente ? 60 : 24, 130); this.quente = true; if (!s || s.e.len <= 40) return; const quem = quemJa(POVO); if (quem) this.kingas.add(new Kinga(this, s, quem)); else this.kT = 0.5;
  }

  // ================= Ir à pendura =================
  // Nós por onde a mota passa e ponto da estrada onde encosta
  rota(d, T) {
    const R = this.g.traffic.roads, c = this.g.city, B = R.nearestEdge(T.x, T.z); if (!B) return null; const e = B.e, seg = i => hip(e.pts[i][0] - e.pts[i - 1][0], e.pts[i][2] - e.pts[i - 1][2]); let sa = B.t * seg(B.i); for (let i = 1; i < B.i; i++) sa += seg(i); const r = { x: B.x, z: B.z, y: B.y, e, plano: [], ultimo: 0 };
    // Já está nessa rua e o sítio é mais à frente
    if (d.e === e && !d.gates?.length) { const p = d.pts[0]; if (p && (B.x - p.x) * p.dx + (B.z - p.z) * p.dz > 22) return r; }
    let m = 1e9, F = null, n = 0, outro = 0; for (const [a, s, b] of [[e.a, sa, e.b], [e.b, e.len - sa, e.a]]) { const f = R.field(a), k = f[d.to] + s; if (k < m) { m = k; F = f; n = a; outro = b; } } if (m > 9e8) return null;
    let u = d.to, ant = d.e; for (let k = 0; u !== n; k++) { if (k > 160) return null; let b = null, q = 1e9; for (const id of c.nodes[u].e) { const x = c.edges[id], w = F[R.other(x, u)] + custo(x) + (x === ant ? 120 : 0); if (w < q) { q = w; b = x; } } if (!b) return null; u = R.other(b, u); ant = b; r.plano.push(u); }
    r.plano.push(outro); return r;
  }
  leva(o, m) {
    const g = this.g, n = g.n, p = g.player, T = o.p || PLACES[o.k], ok = m && !m.removed && m.b && m.d, r = ok ? this.rota(m.d, T) : null; if (p.money < o.preco) return; p.money -= o.preco; g.audio.ui(1); g.resume();
    if (!r || !n.comeca('kupapata', mot => this.fimViagem(mot))) return this.vai0({ ...o, preco: 0 }, 'kupapata');
    let M = this.mont.get(m); if (!M) this.mont.set(m, M = new Montada(this, m)); if (M.pas) M.apeia(); m.livre = true; const d = m.d, W = this.via = { o, m, r, f: M.f, T, st: 'sobe', k: 0, t: 0, fala: 2.4, yaw: m.yaw, y0: p.yaw, de: p.pos.clone(), lim: m.lim, preso: 0, total: 0 };
    d.extend = () => { for (let k = 0; k < 5 && r.plano.length; k++) if (entra(d, r.plano.shift())) return true; return false; }; m.para = 1.5; m.chama = false; p.preso = true; p.ocupado = g.time + 1; p.guia = this.gv ||= dt => this.guiaPendura(dt); p.dropCable?.(); this.M.capacete('#e9e4d8'); g.hud.objective(`De mota para ${T.nome}`, 'Kupapata'); g.setRoute(r.x, r.z, true); n.ensina('t:pendura'); diz(g, m, pick(['Põe o capacete. Hoje há controlo.', 'Sobe, sobe. Segura-te bem!', 'Bora lá. Segura-te a mim.']), 3, 1.95);
    if (p.pos.distanceTo(m.pos) > 4.5) { W.st = 'corta'; g.fade(1); n.daqui(0.55, () => { if (this.via === W) { W.st = 'anda'; W.k = 1; m.para = 0.4; p.cam.yaw = m.yaw; p.cam.t = null; g.fade(0); } }); }
  }
  // Chamado por player.js em vez do andar a pé: aqui só se segura o corpo; quem o põe no banco é viaja(), já com a mota no sítio
  guiaPendura() { const p = this.g.player, m = this.via?.m; if (!m) return; p.speed = m.sp; p.vel.set(m.fwd.x * m.sp, 0, m.fwd.z * m.sp); p.grounded = true; p.swim = false; p.air = 0; }
  viaja(dt) {
    const g = this.g, n = g.n, p = g.player, I = g.input, W = this.via, m = W.m, f = W.f, r = W.r, C = p.cam, b = p.b; W.t += dt; p.ocupado = g.time + 1; p.preso = true; if (m.removed) return this.viagemPerdida();
    if (n.accao('tr:salta', 'Saltar a viagem', { d: 0, sempre: true })) { const o = W.o; n.acaba('salta'); this.vai0({ ...o, preco: 0 }, 'kupapata'); return; }
    f.lugares(b, true); lug.set(...f.pendura).applyQuaternion(f.rq).add(f.rp); b.root.visible = C.mode !== 2; t3.set(m.pos.x - m.fwd.x * 0.53, m.pos.y + 0.1, m.pos.z - m.fwd.z * 0.53);
    if (W.st === 'sobe') { m.para = Math.max(m.para, 0.35); W.k = Math.min(1, W.k + dt / 0.75); const k = smooth(0, 1, W.k); b.root.position.lerpVectors(W.de, lug, k); b.root.position.y += Math.sin(Math.PI * k) * 0.4; b.root.rotation.set(0, W.y0 + wrapAngle(m.yaw - W.y0) * k, 0); b.pose(dt, { speed: 0, air: W.k < 0.7, sit: W.k > 0.55 }); p.pos.lerpVectors(W.de, t3, k); if (W.k >= 1) { W.st = 'anda'; g.audio.burst?.(0.1, 400, 120, 0.25); } }
    else if (W.st === 'desce') { m.para = Math.max(m.para, 1); W.k = Math.min(1, W.k + dt / 0.6); const k = smooth(0, 1, W.k); b.root.position.lerpVectors(W.de, W.ate, k); b.root.position.y += Math.sin(Math.PI * k) * 0.3; b.root.rotation.set(0, m.yaw, 0); b.pose(dt, { speed: 0, air: W.k > 0.25 && W.k < 0.9, sit: W.k < 0.35 }); p.pos.lerpVectors(t3, W.ate, k); if (W.k >= 1) { n.acaba('chegou'); return; } }
    else if (W.st !== 'corta') { f.senta(b, dt, true); b.root.visible = C.mode !== 2; p.pos.copy(t3); this.conduz(dt, W, m, r); }
    p.rb.setTranslation({ x: p.pos.x, y: p.pos.y - 600, z: p.pos.z }, false); p.yaw = m.yaw; const dy = wrapAngle(m.yaw - W.yaw); W.yaw = m.yaw; C.yaw += dy; if (C.idle > 1.6) { C.yaw = dampAngle(C.yaw, m.yaw, 1.4, dt); C.pitch = damp(C.pitch, 0.16, 1.4, dt); }
    if (W.st === 'anda' && !W.sai && (I.pressed('KeyF') || (I.touch.on && n.accao('tr:apeia', 'Descer já aqui', { d: 0, tecla: 'T', sempre: true })))) { W.sai = true; diz(g, m, 'Aqui? Tá bom, encosto já.', 2.4); }
  }
  // Leva a mota até à porta: abranda de longe e encosta
  conduz(dt, W, m, r) {
    const g = this.g, P = m.c, G0 = m.d.gates?.[0] || m.d.gate, dx = r.x - P.x, dz = r.z - P.z, D = hip(dx, dz), frente = dx * m.fwd.x + dz * m.fwd.z, final = G0.e === r.e && !r.plano.length; let lim = 15; W.total += m.sp * dt; W.fala -= dt;
    if (W.fala < 0 && D > 90) { W.fala = rnd(9, 15); diz(g, m, pick(PASSEIO), 3.4, 1.95); } if (final && D < 110) { if (!W.jaFala && D < 80) { W.jaFala = true; diz(g, m, 'É já ali. Prepara-te para descer.', 2.6, 1.95); } lim = Math.min(lim, Math.sqrt(2 * 2.5 * Math.max(0, frente - 1)) + 0.25); if (frente < 1.3) W.fim = true; }
    if (W.sai) lim = 0; m.lim = Math.max(0, W.sai ? m.lim - dt * 5 : lim); if (W.fim || (W.sai && m.lim <= 0)) { m.para = 6; if (m.sp < 0.25) this.apeia(W, m); return; }
    // Preso no engarrafamento tempo de mais: o resto do caminho faz-se sem se ver
    W.preso = m.sp < 0.6 ? W.preso + dt : 0; if (W.preso > 32 || W.t > 420) { const o = W.o; g.n.acaba('salta'); this.vai0({ ...o, preco: 0 }, 'kupapata'); }
  }
  apeia(W, m) { const g = this.g; W.st = 'desce'; W.k = 0; W.de.copy(lug); const x = m.pos.x - m.fwd.z * 1.35 - m.fwd.x * 0.2, z = m.pos.z + m.fwd.x * 1.35 - m.fwd.z * 0.2; W.ate = V(x, chaoEm(g, x, m.pos.y, z) + 0.04, z); diz(g, m, W.sai && !W.fim ? 'Ficas aqui? Tudo bem, já está pago.' : pick(['Mesmo no portão, kota. Boa sorte!', 'Chegámos inteiros. Até à próxima!', 'Está entregue. Chama quando quiseres.']), 3.2, 1.95); }
  viagemPerdida() {
    const g = this.g, p = g.player, W = this.via, m = W.m, o = W.o, x = p.pos.x, y = p.pos.y, z = p.pos.z; if (m.b) { g.n.acaba('salta'); this.vai0({ ...o, preco: 0 }, 'kupapata'); return; }
    const meio = Math.round(o.preco / 2); g.n.acaba('queda'); p.place(x, y + 0.1, z, m.yaw); p.ragdoll(V(m.fwd.x * m.sp * 0.7, 2.6, m.fwd.z * m.sp * 0.7), V(0, 0.4, 0)); p.hurt(6); p.money += meio; g.hud.toast(`A mota foi ao chão. Devolveram-te ${fmtKz(meio)}`, 'alerta');
  }
  fimViagem(mot) {
    const g = this.g, p = g.player, W = this.via; this.via = null; if (!W) return; const m = W.m; p.guia = null; g.hud.objective(''); g.setRoute(); if (!m.removed) { delete m.d.extend; m.d.plan = null; m.d.field = null; m.lim = 11; m.para = mot === 'chegou' ? 2.6 : 1.2; m.livre = false; if (m.d.pts.length < 3) m.d.extend(); }
    if (mot === 'chegou') { const cy = p.cam.yaw; p.place(W.ate.x, W.ate.y, W.ate.z, m.yaw - 1.2); p.cam.yaw = cy; g.stats.viagens = (g.stats.viagens || 0) + 1; if (W.fim) g.hud.toast('O piloto deixou-te mesmo à porta', 'bom'); g.save(); } else if (mot !== 'queda') p.place(p.pos.x, p.pos.y + 0.1, p.pos.z, m.yaw);
  }

  // ================= Na praça =================
  servicos(s) {
    if (s.tipo !== 'praca') return []; const g = this.g, livre = !g.missions.run && !g.n.act && !g.police.level;
    return [{ nome: 'Ir com um piloto', desc: 'Vês a viagem toda ou saltas para o fim', valor: 'Destino ›', ok: livre, faz: () => { g.n.fechaTudo(); g.resume(); this.daPraca(s); } }, { nome: 'Trabalhar de piloto', desc: 'Emprestam-te a mota e ficam com um quinto do que fizeres', valor: 'Turno', ok: livre, faz: () => this.turno(s) }];
  }
  daPraca(s) {
    const g = this.g, R = g.traffic.roads, q = R.nearestEdge(s.x, s.z), T = this.Mota; if (!T || !q) { g.hud.toast('Agora não há nenhum livre. Espera um pouco'); return; } let b = null, m = 1e9; for (const from of [q.e.a, q.e.b]) { const lane = (q.e.ln || 1) - 1; R.lane(q.e, from, lane).forEach((p, i, L) => { const d = hip(p.x - s.x, p.z - s.z); if (d < m && i < L.length - 1) { m = d; b = { e: q.e, from, lane, i, p }; } }); } if (!b) return;
    const k = new T(g.vida, b); k.livre = true; k.sp = 0; k.para = 25; g.motos.push(k); this.mont.set(k, new Montada(this, k)); g.vida.viagem('kupapata', k); k.para = 25;
  }
  turno(s) { const v = this.M.sitios.entrega(s, 'mota', 0); this.esp = { s, v, ate: this.g.time + 150 }; this.g.hud.hint('A mota está à porta. <b>F</b> para subir e o turno começa', 6, 'A mota está à porta. Toca em Entrar e o turno começa'); }

  // ================= Serviço: apanhar clientes ou fretes e levá-los inteiros =================
  serve(v) { return v && !v.remoto && !v.dead && (v.kind === 'mota' || v.kind === 'rapida' || v.kind === 'tresrodas'); }
  // Ponto de uma rua qualquer, à distância pedida, com lugar para alguém esperar no passeio
  beira(min, max) {
    const g = this.g, R = g.traffic.roads, P = g.focus, E = R.perto(P.x, P.z, max); if (!E.length) return null;
    for (let k = 0; k < 70; k++) { const e = pick(E), lane = (e.ln || 1) - 1, L = R.lane(e, Math.random() < 0.5 ? e.a : e.b, lane); if (L.length < 4) continue; const p = L[1 + Math.floor(Math.random() * (L.length - 2))], d = hip(p.x - P.x, p.z - P.z); if (d < min || d > max) continue; const rx = -p.dz, rz = p.dx, b = e.hw - R.offset(e, lane), px = p.x + rx * (b + 1.2), pz = p.z + rz * (b + 1.2), y = chaoEm(g, px, p.y, pz); if (Math.abs(y - p.y) > 0.9 || y < SEA + 0.5 || g.phys.cast(p.x, p.y + 0.9, p.z, rx, 0, rz, b + 1.7, G.RAY_STATIC)) continue; return { x: p.x + rx * (b - 1), y: p.y, z: p.z + rz * (b - 1), px, py: y, pz, yaw: Math.atan2(-rx, -rz), d }; } return null;
  }
  anda(ax, az, bx, bz) { const L = this.g.traffic.roads.route(ax, az, bx, bz); let d = 0; for (let i = 1; i < L.length; i++) d += hip(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return d || hip(bx - ax, bz - az); }
  marcaEm(q) { const g = this.g, m = this.anel ||= g.missions.makeMarker('#ffb52e'); m.visible = !!q; if (q) { m.position.set(q.x, q.y + 0.03, q.z); m.scale.set(2.4, 2.6, 2.4); g.setRoute(q.x, q.z, true); g.n.marca('tr:cliente', { x: q.x, z: q.z, letra: '●', cor: '#ffb52e', nome: 'Cliente' }); } else { g.setRoute(); g.n.marca('tr:cliente', null); } }
  comeca(v, quota = 0) {
    const g = this.g, n = g.n; if (this.s || !n.comeca('servico', m => this.acabou(m))) { g.hud.toast('Acaba primeiro o que tens a meio', 'alerta'); return false; } g.missions.endTaxi?.(); const frete = v.kind === 'tresrodas'; this.esp = null;
    this.s = { v, frete, quota, st: 'novo', t: 1.4, n: 0, kz: 0, seq: 0, fora: 0, conf: 1 }; g.hud.banner(frete ? 'Fretes' : 'Piloto de mota', frete ? 'Carrega, segura e entrega a tempo' : 'Apanha o cliente e leva-o inteiro'); n.ensina('t:servico'); return true;
  }
  servico(dt) {
    const g = this.g, n = g.n, v = g.player.car, S = this.s; if (!S) { if (this.esp) { if (v && v.kind === 'mota' && !v.remoto && (v === this.esp.v || (!this.esp.v && v.alugado))) this.comeca(v, 0.2); else if (g.time > this.esp.ate) this.esp = null; } else if (this.serve(v) && v.speed < 3 && !n.act && !g.missions.run && !g.police.level && n.accao('tr:serv', v.kind === 'tresrodas' ? 'Fazer fretes' : 'Trabalhar de piloto', { tecla: 'T', d: 4 })) this.comeca(v); return; }
    if (S.v.removed || S.v.dead || g.missions.run) return n.acaba('fim'); if (v !== S.v) { S.fora += dt; if (S.fora > 6 && S.cli && !S.avisou && !S.v.caida) { S.avisou = true; diz(g, S.cli, 'Ei! E eu, fico aqui?', 3, 1.9); } if (S.fora > 16) n.acaba('largou'); if (S.st === 'leva') this.relogio(S); return; } S.fora = 0; S.avisou = false;
    if (v.speed < 1.5 && (S.st === 'novo' || S.st === 'buscar') && n.accao('tr:serv', 'Acabar o turno', { tecla: 'T', d: 6 })) return n.acaba('fim');
    S.t -= dt; const q = S.q, perto = q && hip(v.pos.x - q.x, v.pos.z - q.z), e = S.e;
    if (S.st === 'novo') { if (S.t < 0) this.novo(S); }
    else if (S.st === 'buscar') {
      if (!e || e.gone || e.st === 'rag') { this.larga(S); S.st = 'novo'; S.t = 3; return; } e.poseExtra = { wave: perto < 60 && !S.vem }; if (perto > 420) { this.larga(S); S.st = 'novo'; S.t = 1; return; }
      if (perto < 6 && v.speed < 1.2) { if (g.police.level) { diz(g, e, 'Com a polícia atrás de ti? Nem pensar!', 3); this.larga(S); S.st = 'novo'; S.t = 7; return; } if (!S.vem) { S.vem = g.time; e.st = 'goto'; e.arrived = false; diz(g, e, 'Boa! Espera só que eu subo.', 2.2); } const l = v.lf, s = (e.pos.x - v.pos.x) * l.x + (e.pos.z - v.pos.z) * l.z > 0 ? 1 : -1; e.goal = { x: v.pos.x + l.x * s * 0.8 - v.fwd.x * 0.5, z: v.pos.z + l.z * s * 0.8 - v.fwd.z * 0.5 }; const d = hip(e.pos.x - v.pos.x, e.pos.z - v.pos.z); if (d < 1.75 || e.arrived || g.time - S.vem > 6) this.monta(S, e); } else if (S.vem && perto > 8) { S.vem = 0; e.st = 'idle'; e.goal = null; }
    } else if (S.st === 'sobe') { if (v.speed > 2.5) v.ctl.brake = 1; if (S.k >= 1) this.parte(S); }
    else if (S.st === 'leva') {
      if (S.sai) { if (v.speed < 1.6) this.desce(S, 0); return; } this.relogio(S); this.conforto(S, v, dt); if (S.conf <= 0) { S.sai = true; diz(g, S.cli, S.frete ? 'Pára! Pára já! Descarrego aqui.' : 'Pára já! Vou a pé, que é melhor.', 3.4, 1.9); g.hud.objective('Pára para o cliente descer', 'Kupapata'); } else if (S.fim - g.time < -30) { S.sai = true; diz(g, S.cli, 'Deixa estar, desço já aqui.', 3, 1.9); g.hud.objective('Pára para o cliente descer', 'Kupapata'); } else if (perto < 6 && v.speed < 1.2) this.desce(S, 1);
    }
    else if (S.st === 'desce' && S.k <= 0) this.solta(S);
  }
  relogio(S) { const g = this.g, l = S.fim - g.time; g.hud.timer(l); if (l < 0 && !S.tarde) { S.tarde = true; g.hud.toast('Vais com atraso: o cliente paga menos', 'alerta'); } }
  // Aparece um cliente a acenar na berma
  novo(S) {
    const g = this.g, q = this.beira(55, 230) || this.beira(30, 420); if (!q) { S.t = 1.5; return; } const T = S.tipo = sorte(S.frete ? FRETES : CLIENTES), e = S.e = g.peds.spawn({ pos: V(q.px, q.py, q.pz), look: T.look ? pick(T.look) : gente(), set: { keep: true, st: 'idle', face: true, fixo: true, chao: q.py } }); if (!e) { S.t = 1.5; return; }
    e.yaw = q.yaw; S.q = q; S.st = 'buscar'; S.vem = 0; this.marcaEm(q); g.hud.objective(S.frete ? 'Pára junto da carga' : 'Pára junto do cliente', S.frete ? 'Frete de mota' : 'Kupapata'); if (S.frete) { const m = S.carga = new THREE.Mesh(geoCarga(T.k), g.M.prop); m.castShadow = m.receiveShadow = true; const fx = Math.cos(q.yaw), fz = -Math.sin(q.yaw); m.position.set(q.px + fx * 1.15, chaoEm(g, q.px + fx * 1.15, q.py, q.pz + fz * 1.15), q.pz + fz * 1.15); m.rotation.y = q.yaw; g.scene.add(m); }
  }
  monta(S, e) { const g = this.g, b = tiraCorpo(g, e); S.e = null; S.cli = { b, pos: V(e.pos.x, e.pos.y, e.pos.z) }; S.de = V(e.pos.x, e.pos.y, e.pos.z); S.k = 0; S.y0 = e.yaw; S.st = 'sobe'; if (!S.frete) poeCapacete(g, b, '#e9e4d8'); if (S.carga) S.c0 = S.carga.position.clone(); this.marcaEm(null); g.audio.burst?.(0.09, 420, 130, 0.22); }
  // Já em cima: diz para onde vai e começa a contar
  parte(S) {
    const g = this.g, v = S.v, T = S.tipo, q = this.beira(230, 760) || this.beira(120, 1100); if (!q) { S.st = 'leva'; this.desce(S, 0); return; } const d = this.anda(v.pos.x, v.pos.z, q.x, q.z), Z = zona(q.x, q.z)?.[0] || 'Já ali à frente'; S.q = q; S.d = d; S.conf = 1; S.tarde = S.sai = false; S.st = 'leva'; S.susto = 0; S.fim = g.time + (17 + d / (S.frete ? 6.6 : 8.8)) * T.tempo; S.paga = (S.frete ? 420 : 250) + d * (S.frete ? 1.25 : 0.95); this.marcaEm(q); g.hud.objective(S.frete ? `Entrega a carga: ${Z}` : `Leva o cliente: ${Z}`, S.frete ? 'Frete de mota' : 'Kupapata'); const f = pick(T.pede).replace('%', Z); diz(g, S.cli, f[0].toUpperCase() + f.slice(1), 3.6, 1.95); g.audio.ui?.(1);
  }
  // Cada susto custa paciência; a conduzir certo ela volta aos poucos
  conforto(S, v, dt) {
    const g = this.g, vf = v.fwdSpeed, ac = (vf - (S.vf ?? vf)) / Math.max(dt, 1e-3); S.vf = vf; S.ac = damp(S.ac || 0, ac, 9, dt); S.susto -= dt; const k = S.tipo.calma, F = S.frete ? SUSTO_C : SUSTO; let q = null, m = 0;
    if (S.ac < -5.4) { m += (-S.ac - 5.4) * 0.09; q = 'trava'; } const lean = S.frete ? Math.abs(v.g.dot(v.lf)) * 0.75 : Math.abs(v.lean || 0); if (lean > 0.5 && vf > 5) { m += (lean - 0.5) * 0.9; q = 'deita'; } if (v.emp > 0.2) { m += 0.22; q = 'cavalo'; } if (v.airT > 0.3) { m += 0.16; q = 'lomba'; } if (v.jogo > 0.65 && !S.jg) { S.conf -= 0.05 * k; q = 'lomba'; S.fala2 = true; } S.jg = v.jogo > 0.4; if (v.pancada > 1.4 && !S.pc) { S.conf -= clamp(v.pancada * 0.035, 0.05, 0.3) * k; q = 'bate'; S.fala2 = true; } S.pc = v.pancada > 0.6;
    S.conf = clamp(S.conf - m * k * dt + (m ? 0 : 0.012 * dt), 0, 1); if (q && S.susto < 0 && (S.fala2 || m > 0.12) && S.tipo.k !== 'banga') { S.susto = 4.5; diz(g, S.cli, pick(F[q]), 2.4, 1.95); } S.fala2 = false; g.hud.race(1, 1, 0, S.conf, S.frete ? 'Estado da carga' : 'Paciência do cliente');
  }
  desce(S, chegou) { const g = this.g; S.st = 'desce'; S.k = 1; S.chegou = chegou; S.resta = S.fim - g.time; const v = S.v, x = v.pos.x - v.fwd.z * 1.3 - v.fwd.x * 0.4, z = v.pos.z + v.fwd.x * 1.3 - v.fwd.z * 0.4; S.de = V(x, chaoEm(g, x, v.pos.y, z), z); S.y0 = Math.atan2(v.fwd.x, v.fwd.z); if (S.carga) S.c0 = V(x - v.fwd.x * 1.3, chaoEm(g, x - v.fwd.x * 1.3, v.pos.y, z - v.fwd.z * 1.3), z - v.fwd.z * 1.3); this.marcaEm(null); g.hud.timer(); g.hud.race(); g.hud.objective(''); }
  // Posto no chão: paga, comenta e vai à vida dele
  solta(S) {
    const g = this.g, p = g.player, b = S.cli.b; tiraCapacete(b); const e = poeCorpo(g, b, S.de.x, S.de.y, S.de.z, S.y0 - 1.5, {}); S.cli = null; S.st = 'novo'; S.t = 2.6; if (S.carga) { const m = S.carga; S.carga = null; g.n.daqui(14, () => { g.scene.remove(m); }); } if (!S.chegou) { S.seq = 0; g.hud.toast('Ficaste sem o dinheiro desta viagem', 'alerta'); return; }
    const bom = S.conf > 0.8, kz0 = S.paga * S.tipo.paga * (0.45 + 0.55 * S.conf) * (1 + Math.min(S.seq, 8) * 0.06) * (S.tarde ? 0.5 : 1), gorj = S.tarde ? 0 : (bom ? S.paga * 0.18 : 0) + Math.max(0, S.resta) * 5, tot = g.n.ganho(Math.round((kz0 + gorj) * (g.comum?.regra('viagens') || 1) * (1 - S.quota) / 10) * 10); p.money += tot; S.n++; S.kz += tot; S.seq = S.conf > 0.5 && !S.tarde ? S.seq + 1 : 0; g.stats.kupapata = (g.stats.kupapata || 0) + 1; this.M.recorde.kupapata = Math.max(this.M.recorde.kupapata || 0, S.n);
    diz(g, e, pick(S.tarde ? TARDE : S.frete ? bom ? BOM_C : MAU_C : S.conf > 0.5 ? BOM : MAU), 3.4); g.audio.success?.(); g.hud.toast(`${S.frete ? 'Carga entregue' : 'Cliente entregue'} · +${fmtKz(tot)}${gorj > 40 && !S.quota ? ` (${fmtKz(Math.round(gorj / 10) * 10)} de gorjeta)` : ''}`, 'bom'); if (S.seq && S.seq % 4 === 0) g.hud.toast(`${S.seq} seguidas sem um susto. Já pedem por ti!`, 'bom'); g.save();
  }
  // O jogador foi ao chão: quem ia atrás vai também
  caiu(v) {
    const S = this.s, g = this.g; if (!S || S.v !== v || !S.cli) return; const b = S.cli.b; tiraCapacete(b); const w = v.vp || v.vel, e = poeCorpo(g, b, v.pos.x - v.fwd.x * 0.5, v.pos.y + 0.12, v.pos.z - v.fwd.z * 0.5, Math.atan2(v.fwd.x, v.fwd.z), {}); g.peds.hit(e, { x: w.x * 0.6 + v.lf.x, y: 2.2, z: w.z * 0.6 + v.lf.z }, { x: 0, y: 0.8, z: 0 }); S.cli = null; S.seq = 0; S.st = 'novo'; S.t = 7; if (S.carga) { const m = S.carga; S.carga = null; const P = m.getWorldPosition(t1).clone(); g.scene.add(m); m.position.set(P.x, chaoEm(g, P.x, P.y, P.z), P.z); g.n.daqui(16, () => { g.scene.remove(m); }); }
    this.marcaEm(null); g.hud.timer(); g.hud.race(); g.hud.objective(''); const kz = Math.min(250, g.player.money); g.player.money -= kz; g.hud.toast(`${S.frete ? 'A carga foi ao chão' : 'O cliente foi ao chão'}. Pagaste a pomada: −${fmtKz(kz)}`, 'mau'); g.n.daqui(4.2, () => { if (!e.gone) diz(g, e, pick(['Nunca mais ando contigo!', 'Aprende a conduzir primeiro!', 'O meu joelho, epá…']), 3); });
  }
  larga(S) { const g = this.g, e = S.e; if (e && !e.gone) { e.keep = false; e.poseExtra = null; e.fixo = false; if (e.st === 'goto') e.st = 'idle'; } S.e = null; if (S.carga) { g.scene.remove(S.carga); S.carga = null; } this.marcaEm(null); g.hud.objective(''); }
  acabou(m) { const g = this.g, S = this.s; this.s = null; if (!S) return; if (S.cli) { const b = S.cli.b, v = S.v, x = v.pos.x - v.fwd.z * 1.2, z = v.pos.z + v.fwd.x * 1.2; tiraCapacete(b); const e = poeCorpo(g, b, x, chaoEm(g, x, v.pos.y, z), z, S.y0 || 0, {}); diz(g, e, 'Fico a pé, então. Muito bonito!', 3); } S.cli = null; this.larga(S); g.hud.timer(); g.hud.race(); if (m === 'largou') g.hud.toast('Largaste a mota: fim do turno'); if (S.n) g.hud.banner('Fim do turno', `${S.n} ${S.frete ? (S.n > 1 ? 'fretes' : 'frete') : S.n > 1 ? 'viagens' : 'viagem'} · ${fmtKz(S.kz)}`, 'bom'); }

  // Já com o veículo desenhado no sítio certo: senta quem vai atrás e põe a carga na caixa
  depois(dt) {
    const S = this.s; if (!S?.cli) return; const v = S.v, b = S.cli.b; S.cli.pos.copy(v.rp); if (S.st === 'sobe' || S.st === 'desce') { S.k = clamp(S.k + dt / 0.65 * (S.st === 'sobe' ? 1 : -1), 0, 1); const k = smooth(0, 1, S.k); v.lugares(b, true); lug.set(...v.pendura).applyQuaternion(v.rq).add(v.rp); b.root.visible = true; b.root.position.lerpVectors(S.de, lug, k); b.root.position.y += Math.sin(Math.PI * k) * 0.38; b.root.rotation.set(0, S.y0 + wrapAngle(Math.atan2(v.fwd.x, v.fwd.z) - S.y0) * k, 0); b.pose(dt, { speed: 0, air: S.k > 0.1 && S.k < 0.75, sit: S.k > 0.5 }); this.carrega(S, v, k); } else if (!v.caida) { v.senta(b, dt, true); this.carrega(S, v, 1); }
  }
  carrega(S, v, k) { const m = S.carga; if (!m) return; t1.set(0, 0.61, -1.2).applyQuaternion(v.rq).add(v.rp); m.position.lerpVectors(S.c0, t1, k); m.position.y += Math.sin(Math.PI * k) * 0.8; m.quaternion.copy(v.rq); }
}
