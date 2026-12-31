// O Chão é Maré: a água sobe por cima da Boavista e só se salva quem estiver no alto. Há um bairro de lajes por acabar para trepar, saltos entre
// telhados e ganchos onde se lança o cabo. A última laje só leva três pessoas: a quarta a chegar vai à água.
// São voltas de dois minutos e meio, cada uma mais depressa do que a anterior. O nível da água é uma conta feita a partir das horas, igual para
// todos. Só vê a cheia quem está a jogar: o resto da cidade continua em seco.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { acaso } from '../comum.js';
import { R, G } from '../physics.js';
import { clamp, damp, fmtKz, smooth } from '../util.js';
import { SEA } from '../materials.js';
import { seaState } from '../water.js';
import { Base, chapa } from './base.js';
import { conta } from './macos.js';

const { hypot, round, floor, min, max, abs, sin, cos, atan2, random, PI } = Math, VOLTA = 150, SECO = 26, AGUENTA = 22, DESCE = 12, RAIO = 150, LEVA = 3;
// O meio do areal da Boavista
export const TELHADOS = { x: 313, z: -553 };
// Cada laje: x, z, largura, fundo, altura do topo. Sobe-se de duas em duas, à roda, até à torre da água
const L1 = 1.95, L2 = 3.85, L3 = 5.75, L4 = 7.65, TOPO = 9.55;
const LAJES = [
  [0, 0, 3.6, 3.6, TOPO], [0, -3.9, 4.2, 4.2, L4], [0, 3.9, 4.2, 4.2, L4], [4.3, -3.9, 4.4, 4.4, L3], [-4.3, 3.9, 4.4, 4.4, L3], [5.6, 2.9, 4, 4, L3], [-5.6, -2.9, 4, 4, L3],
  [8.8, -4.1, 4.6, 5.2, L2], [-8.8, 4.1, 4.6, 5.2, L2], [1.2, -9.2, 5.4, 4.2, L2], [-1.2, 9.2, 5.4, 4.2, L2],
  [13.4, -4.1, 4.6, 4.6, L1], [-13.4, 4.1, 4.6, 4.6, L1], [8.2, -9.3, 5, 4.6, L1], [-8.2, 9.3, 5, 4.6, L1], [11, 3.4, 5, 5.4, L1], [-11, -3.4, 5, 5.4, L1], [-4.4, -10, 4.6, 4.8, L1], [4.4, 10, 4.6, 4.8, L1]
], CORES = ['#d8cdb8', '#3f9aa0', '#d98a5b', '#c9b48a', '#7fa36b', '#cfd6d2', '#c96f5a', '#8fb3c7', '#e0c36a'];
// Caixotes para começar a subir: x, z, lado
const CAIXOTES = [[16.6, -3.2, 1], [-16.6, 3.4, 1], [8.8, -12.5, 1], [-8.8, 12.5, 1], [14.4, 4.4, 1], [-14.4, -4.4, 1], [-5, -13.3, 1], [5, 13.3, 1], [5.6, 5.6, 0.95, L1], [-5.6, -5.6, 0.95, L1]];
// Ganchos: laje onde estão e o sítio do poste, à beira dela
const GANCHOS = [[1, -1.7, -5.6], [2, 1.7, 5.6], [5, 7.2, 1.3], [6, -7.2, -1.3], [3, 6.1, -5.7], [4, -6.1, 5.7]], ALC = 11.5;
// ---------- A água ----------
const voltas = e => max(1, floor((e.t1 - e.t0) / 1000 / VOLTA)), sobe = k => max(48, 92 - k * 15);
// Em que volta e a quantos segundos dela
export const volta = (e, T) => { const u = (T - e.t0) / 1000, n = voltas(e), D = (e.t1 - e.t0) / 1000 / n, k = clamp(floor(u / D), 0, n - 1); return { k, n, u: u - k * D, D, f: min(1, D / VOLTA) }; };
// A altura da água acima do areal: sobe até ficar por baixo da última laje, aguenta e foge
export const cheiaDe = (e, T) => { const { k, u, f } = volta(e, T), a = SECO * f, s = sobe(k) * f, h = AGUENTA * f, m = TOPO - 0.35; if (u < a) return 0; if (u < a + s) return m * (0.25 * smooth(0, 1, (u - a) / s) + 0.75 * (u - a) / s); if (u < a + s + h) return m; return m * (1 - smooth(0, DESCE * f, u - a - s - h)); };
const fase = (e, T) => { const { k, u, f } = volta(e, T), a = SECO * f, s = sobe(k) * f, h = AGUENTA * f; return u < a ? ['seco', a - u] : u < a + s ? ['sobe', a + s - u] : u < a + s + h ? ['topo', a + s + h - u] : ['desce', 0]; };

// ---------- O bairro ----------
class Bairro {
  constructor(g, h) {
    this.g = g; const c = g.city, O = this.O = { x: TELHADOS.x, z: TELHADOS.z, y: c.ground(TELHADOS.x, TELHADOS.z) }; for (let i = -16; i <= 16; i += 8) for (let j = -16; j <= 16; j += 8) O.y = max(O.y, c.ground(O.x + i, O.z + j) - 0.12);
    const b = new GB(), cim = col('#a9a196'), esc = col('#6d675f'), vid = col('#1c2a30'), pau = col('#8a6238'), fer = col('#5b3a2a'), lar = col('#f0652f'), azul = col('#2f62b8'), B = this.corpo = g.phys.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(O.x, O.y, O.z)), solido = (x, y, z, hx, hy, hz) => g.phys.world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(0.8).setCollisionGroups(G.STATIC), B);
    LAJES.forEach(([x, z, w, d, t], i) => {
      const cor = col(CORES[(i * 5 + floor(acaso(h, i) * 3)) % CORES.length]), n = max(1, round(t / 1.92)); solido(x, t / 2 - 1, z, w / 2, t / 2 + 1, d / 2); b.box(x - w / 2 + 0.09, -2, z - d / 2 + 0.09, x + w / 2 - 0.09, t - 0.2, z + d / 2 - 0.09, i ? cor : col('#e8e2d2')); b.cbox(x, t - 0.1, z, w, 0.2, d, cim);
      /* pilares à vista, vigas a meio, portas e janelas; em cima, os ferros à espera do andar seguinte */
      for (const a of [-1, 1]) for (const e of [-1, 1]) { b.box(x + a * (w / 2 - 0.13) - 0.13, -2, z + e * (d / 2 - 0.13) - 0.13, x + a * (w / 2 - 0.13) + 0.13, t - 0.2, z + e * (d / 2 - 0.13) + 0.13, cim); if (i > 6 && acaso(h, i * 9 + a * 2 + e) < 0.6) for (const [p, q] of [[-0.06, -0.06], [0.06, 0.05], [0.05, -0.05]]) b.cbox(x + a * (w / 2 - 0.16) + p, t + 0.24, z + e * (d / 2 - 0.16) + q, 0.025, 0.48, 0.025, fer); }
      for (let k = 0; k < n; k++) { const y0 = k * 1.92; if (k) b.cbox(x, y0, z, w - 0.1, 0.16, d - 0.1, cim); for (const [fx, fz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const L = fx ? d : w, porta = !k && acaso(h, i * 31 + fx * 3 + fz) < 0.4, ww = porta ? 0.85 : min(1.25, L * 0.3), hh = porta ? 1.6 : 0.85, y = porta ? 0.8 : y0 + 1.08; for (const s of porta ? [0] : L > 4.5 ? [-1, 1] : [0]) { const u = s * L * 0.24, X = x + (fx ? fx * (w / 2 - 0.085) : u), Z = z + (fz ? fz * (d / 2 - 0.085) : u); b.cbox(X, y, Z, fx ? 0.05 : ww + 0.14, hh + 0.14, fz ? 0.05 : ww + 0.14, esc); b.cbox(X + fx * 0.02, y, Z + fz * 0.02, fx ? 0.05 : ww, hh, fz ? 0.05 : ww, porta ? pau : vid); } } }
      if (i > 2 && acaso(h, i + 60) < 0.4) { const s = acaso(h, i + 61) < 0.5 ? 1 : -1; b.lathe(x + s * (w / 2 - 0.55), z - s * (d / 2 - 0.55), [[0.02, t], [0.4, t], [0.42, t + 0.75], [0.34, t + 0.86], [0.12, t + 0.9], [0.02, t + 0.9]], 12, i % 2 ? azul : col('#23262a')); solido(x + s * (w / 2 - 0.55), t + 0.44, z - s * (d / 2 - 0.55), 0.36, 0.44, 0.36); }
    });
    for (const [x, z, l, t = 0] of CAIXOTES) { b.box(x - l / 2, t ? t - 0.02 : -0.5, z - l / 2, x + l / 2, t + l, z + l / 2, pau); for (const k of [0.12, 0.5, 0.88]) { b.cbox(x, t + l * k, z, l + 0.05, 0.1, l + 0.05, shade(pau, 0.75)); } solido(x, t + l / 2 - 0.2, z, l / 2, l / 2 + 0.2, l / 2); }
    /* a última laje: beira às riscas e um mastro a dizer quantos leva */ for (let k = 0; k < 24; k++) { const s = k % 4, u = -1.5 + floor(k / 4) * 0.6; b.cbox(s < 2 ? u : (s - 2.5) * 3.62, TOPO - 0.1, s < 2 ? (s - 0.5) * 3.62 : u, s < 2 ? 0.3 : 0.03, 0.2, s < 2 ? 0.03 : 0.3, lar); }
    for (const [i, x, z] of GANCHOS) { const t = LAJES[i][4]; b.cbox(x, t + 0.8, z, 0.12, 1.6, 0.12, esc); b.cbox(x, t + 1.6, z, 0.34, 0.14, 0.34, lar); for (let k = 0; k < 8; k++) { const a = k * PI / 4; b.cbox(x + cos(a) * 0.16, t + 1.82 + sin(a) * 0.16, z, 0.1, 0.1, 0.07, lar); } solido(x, t + 0.8, z, 0.08, 0.8, 0.08); }
    const m = this.m = new THREE.Mesh(b.build(), g.M.prop); m.position.set(O.x, O.y, O.z); m.castShadow = m.receiveShadow = true; g.scene.add(m);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext?.('2d'); if (x) { x.fillStyle = '#f0652f'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 50px "Lilita One",sans-serif'; x.fillText('SÓ CABEM', 128, 38, 236); x.font = '400 66px "Lilita One",sans-serif'; x.fillText('3', 128, 92); const t = this.tex = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; this.mt = new THREE.MeshLambertMaterial({ map: t }); const p = new THREE.PlaneGeometry(1.9, 0.95); this.pl = p; for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(p, this.mt); l.position.set(sin(k * PI / 2) * 1.83, TOPO - 0.85, cos(k * PI / 2) * 1.83); l.rotation.y = k * PI / 2; m.add(l); } }
    /* a jangada: sobe com a água, e é nela que espera quem já caiu */ const j = new GB(), tab = col('#a5763f'); for (let k = 0; k < 9; k++) j.cbox(-3.2 + k * 0.8, 0.42, 0, 0.74, 0.12, 5, shade(tab, 0.85 + (k % 3) * 0.12)); for (const a of [-1.8, 0, 1.8]) for (const e of [-2.4, 0, 2.4]) j.lathe(e, a, [[0.02, 0], [0.32, 0], [0.32, 0.36], [0.02, 0.36]], 9, col(e ? '#2f62b8' : '#c9742a')); for (const a of [-1, 1]) for (const e of [-1, 1]) j.cbox(a * 3.45, 0.95, e * 2.35, 0.09, 1, 0.09, esc); for (const e of [-1, 1]) j.cbox(0, 1.4, e * 2.35, 6.9, 0.06, 0.06, lar);
    this.J = { x: O.x - 3, z: O.z + 23.5 }; this.J.y0 = c.ground(this.J.x, this.J.z) + 0.02; const q = this.jm = new THREE.Mesh(j.build(), g.M.prop); q.castShadow = true; q.position.set(this.J.x, this.J.y0, this.J.z); g.scene.add(q); this.jc = g.phys.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(this.J.x, this.J.y0, this.J.z)); g.phys.world.createCollider(R.ColliderDesc.cuboid(3.6, 0.24, 2.5).setTranslation(0, 0.24, 0).setFriction(0.9).setCollisionGroups(G.STATIC), this.jc);
  }
  // A jangada vai com a água. Quem está em cima sobe com ela
  jangada(n, dt) { const J = this.J, y = max(J.y0, this.O.y + n - 0.22) + (n > 0.4 ? sin(this.g.time * 1.3) * 0.05 : 0), dy = y - this.jm.position.y; if (!dy) return; const P = this.g.player; if (!P.car && P.st === 'foot' && abs(P.pos.x - J.x) < 3.7 && abs(P.pos.z - J.z) < 2.6 && abs(P.pos.y - this.jm.position.y - 0.48) < 0.5) { P.pos.y += dy; } this.jm.position.y = y; this.jc.setNextKinematicTranslation({ x: J.x, y, z: J.z }); }
  tira() { const g = this.g; g.phys.world.removeRigidBody(this.corpo); g.phys.world.removeRigidBody(this.jc); for (const m of [this.m, this.jm]) { m.removeFromParent(); m.geometry.dispose(); } this.tex?.dispose(); this.mt?.dispose(); this.pl?.dispose(); }
}

export class ChaoMare extends Base {
  constructor(M, e, o) { super(M, e, o); this.q = { ...TELHADOS }; this.cedo = true; this.nv = 0; this.k = -1; this.fora1 = -1; this.t10 = 0; this.cheg = 0; this.ar = 0; this.tg = 0; this.gt = 0; this.dentro = this.s > 0; }
  get anuncio() { return `Trepa às lajes da Boavista: a água vai subir. ${this.M.ir}`; }
  get chega() { return { x: TELHADOS.x - 3, z: TELHADOS.z + 23.5 }; }
  get aqui() { const P = this.onde; return hypot(P.x - TELHADOS.x, P.z - TELHADOS.z); }
  get V() { return volta(this.e, this.g.comum.agora); }
  // De pé na última laje?
  naUltima(P) { const O = this.B?.O; return !!O && abs(P.x - O.x) < 1.95 && abs(P.z - O.z) < 1.95 && P.y > O.y + TOPO - 0.5; }
  monta(d) { const g = this.g; if (!this.B && d < 240) this.B = new Bairro(g, this.h); else if (this.B && d > 300) { this.B.tira(); this.B = null; } }
  update(dt) {
    const g = this.g, T = g.comum.agora, J = g.player, d = this.aqui, e = this.e; this.monta(d); if (T < e.t0) return; const V = this.V, [f, falta] = fase(e, T), P = J.pos; this.f = f; this.falta = falta; if (V.k !== this.k) this.nova(V.k);
    /* entra-se a pé, chegando ao bairro ou à jangada enquanto está seco */ if (!J.car && d < 30 && (f === 'seco' || this.dentro)) { if (!this.dentro) { this.dentro = true; this.diz('Sobe! Trepa às lajes e lança o cabo aos ganchos cor de laranja.'); } } const vale = this.dentro && !J.car && !g.n.dentro && d < 125;
    const alvo = vale ? cheiaDe(e, T) : 0; this.nv = abs(alvo - this.nv) < 0.4 ? alvo : this.nv + clamp(alvo - this.nv, -dt * 3, dt * 3); const O = this.B?.O; if (this.nv > 0.01 && O) seaState.cheia = { x: TELHADOS.x, z: TELHADOS.z, r: RAIO, y: O.y - SEA + this.nv }; else seaState.cheia = null; this.B?.jangada(this.nv, dt); if (!vale || !O || g.missions.run) { this.larga(); return; }
    if (f === 'seco' && falta < 9 && this.av !== V.k) { this.av = V.k; g.audio.trecho?.('r_sirene', 0.45, 0.62, 0.62, 3); g.hud.big?.('A água vem aí!', 'alto'); }
    if (this.fora1 === V.k) { this.cheg = 0; return this.larga(); }
    /* na água nada-se pouco tempo: ou se volta a trepar, ou a corrente leva */ const agua = O.y + this.nv, dentroAgua = this.nv > 0.5 && P.y < agua - 0.95 && f !== 'desce'; if (dentroAgua && J.st === 'foot' && !J.guia) { this.ar += dt; g.hud.race?.(1, 1, 0, clamp(1 - this.ar / 5, 0, 1), 'Sai da água!'); this.barra = true; if (this.ar > 5) return this.caiu(); } else { this.ar = max(0, this.ar - dt * 0.6); this.semBarra(); }
    if (f === 'sobe' || f === 'topo') { this.t10 += dt; if (this.t10 > 10) { this.t10 = 0; this.ganha(1, 0.02); } } this.cabo(dt); this.ultima(dt, f);
    if (f === 'desce' && this.fim !== V.k) { this.fim = V.k; if (P.y > O.y + 4) { g.audio.success?.(); this.confete(P, 60); g.hud.big?.('Salvaste-te!', 'alto'); this.ganha(6, 1, 'Ficaste em seco'); } }
  }
  // O alto do bairro: na última laje quem chega em quarto vai abaixo
  ultima(dt, f) {
    const g = this.g, J = g.player; if (!this.naUltima(J.pos) || f === 'seco' || f === 'desce') { if (this.cheg) { this.cheg = 0; this.te = 0; this.M.manda(); } return; } if (!this.cheg) { this.cheg = max(1, round(this.V.u * 10)); this.te = 0; this.M.manda(); }
    const eu = chapa(g.rede.eu), antes = this.outros().filter(a => a.ev[1] > 0 && (a.ev[1] < this.cheg || (a.ev[1] === this.cheg && chapa(a.id) < eu))); if (antes.length < LEVA) { this.te = 0; return; } this.te = (this.te || 0) + dt; if (this.te < 0.1) this.diz('Já lá estão três: não cabes!', 'alerta'); J.cam.shake = max(J.cam.shake, 0.25); if (this.te > 2.2) { this.te = 0; const a = random() * 6.283; J.ragdoll(new THREE.Vector3(sin(a) * 6, 3.4, cos(a) * 6)); g.audio.voz?.('susto', J.pos.x, J.pos.y, J.pos.z); this.cheg = 0; this.M.manda(); }
  }
  ganha(p, k, txt = '') { const g = this.g, kz = max(10, round(g.n.ganho(this.e.kz * k) / 10) * 10); this.s = min(9999, this.s + p); if (txt) g.n.recebe(kz, txt); else g.n.recebe(kz, '', true); this.M.manda(); }
  semBarra() { if (this.barra) { this.barra = false; this.g.hud.race?.(); } }
  nova(k) { this.k = k; this.fora1 = -1; this.t10 = 0; this.ar = 0; this.cheg = 0; this.te = 0; if (k && this.dentro) this.diz(`Volta ${k + 1}: a água vem mais depressa.`); this.M.manda(); }
  // A água levou-me: espero a volta seguinte na jangada
  async caiu() {
    const g = this.g, J = g.player; this.semBarra(); this.fora1 = this.k; this.ar = 0; g.audio.ruido?.('a_onda', 0.7, 0, 0.8); J.cam.shake = 1.2; g.hud.big?.('A água levou-te', 'alto'); this.M.manda(); await g.escuro?.(700); const B = this.B; if (g.dying || !B) return void g.fade(0); if (J.b.rag) J.b.endRagdoll?.(); J.st = 'foot'; J.guia = null; J.place(B.J.x + (random() - 0.5) * 4, B.jm.position.y + 0.55, B.J.z + (random() - 0.5) * 2.4, PI); J.cam.yaw = PI; g.focus.copy(J.pos); g.fade(0); this.diz('Esperas aqui pela volta seguinte.');
  }

  // ---------- O cabo ----------
  // O gancho mais perto que esteja acima de mim e à frente da câmara
  gancho() { const g = this.g, P = g.player.pos, O = this.B.O, fx = sin(g.player.cam.yaw), fz = cos(g.player.cam.yaw); let q = null, m = 1e9; for (const [i, x, z] of GANCHOS) { const y = O.y + LAJES[i][4], a = O.x + x - P.x, b = O.z + z - P.z, d = hypot(a, b), h = y - P.y; if (h < 0.9 || h > 6.4 || d > ALC || d < 1 || y < O.y + this.nv + 0.2) continue; const v = d - 5 * (a * fx + b * fz) / d; if (v < m) { m = v; q = { i, x: O.x + x, z: O.z + z, y, d }; } } return q; }
  cabo(dt) { const g = this.g, J = g.player; this.linha(); if ((this.tg -= dt) > 0 || J.guia || J.st !== 'foot' || !J.grounded || g.n.act) return; const q = this.gancho(); if (q && g.n.accao('telhados:cabo', 'Lançar o cabo', { tecla: 'E', d: 0.6 })) this.lanca(q); }
  lanca(q) {
    const g = this.g, J = g.player, P = J.pos, L = LAJES[q.i], O = this.B.O, p0 = P.clone(), k = 0.75, x1 = O.x + L[0] + clamp(q.x - O.x - L[0], -L[2] / 2 + k, L[2] / 2 - k), z1 = O.z + L[1] + clamp(q.z - O.z - L[1], -L[3] / 2 + k, L[3] / 2 - k), y1 = q.y + 0.03, D = hypot(x1 - p0.x, z1 - p0.z), dur = 0.35 + clamp(D / 11, 0.5, 1.1), yaw = atan2(x1 - p0.x, z1 - p0.z); let t = 0; this.tg = 5; J.largaCoisa(); J.danca = false; J.vy = 0; J.air = 0; J.vel.set(0, 0, 0); J.capsula(true); this.fio = { x: q.x, y: q.y + 1.8, z: q.z, t: 0 }; g.audio.ruido?.('o_fecho', 0.5); g.audio.voz?.('esforco', P.x, P.y, P.z);
    J.guia = dt => { t += dt; const u = clamp((t - 0.35) / (dur - 0.35), 0, 1), s = u * u * (3 - 2 * u); J.yaw += clamp(Math.atan2(sin(yaw - J.yaw), cos(yaw - J.yaw)), -9 * dt, 9 * dt); P.set(p0.x + (x1 - p0.x) * s, p0.y + (y1 - p0.y) * smooth(0, 0.86, u) + sin(u * PI) * 0.55, p0.z + (z1 - p0.z) * s); J.speed = 0; J.mostra(dt, u > 0 ? { speed: 0, air: true, vy: 2, hold: true } : { speed: 0, hold: true, firme: false }); if (this.fio) this.fio.t = t; if (u < 1 && this.g.state === 'play') return; J.guia = null; J.capsula(false); J.place(x1, y1, z1, yaw); J.grounded = true; J.b.amortece?.(0.4); g.audio.step(); this.fio = null; };
  }
  // O fio, da mão ao gancho
  linha() { const g = this.g, f = this.fio; if (!f) { if (this.fm) this.fm.visible = false; return; } if (!this.fm) { this.fm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 5).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#2a2119' })); this.fm.frustumCulled = false; g.scene.add(this.fm); } const m = this.fm, a = A3.copy(g.player.pos); a.y += 1.55; g.player.b.bones?.[10]?.getWorldPosition(a); const b = B3.set(f.x, f.y, f.z), k = clamp(f.t / 0.3, 0.05, 1); b.lerpVectors(a, b, k); const l = a.distanceTo(b); m.visible = true; m.position.copy(a); m.scale.set(1, max(0.01, l), 1); m.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); }
  larga() { this.semBarra(); if (this.fm) this.fm.visible = false; }

  get estado() { return [this.cheg | 0, this.fora1 >= 0 ? 1 : 0, this.s]; }
  get resta() { const T = this.g.comum.agora; return T < this.e.t0 ? this.e.t0 : T + (this.falta || 0) * 1000 || this.e.t1; }
  get curto() { return this.dentro && this.f !== 'desce' ? conta((this.falta || 0) * 1000) : ''; }
  sub(d) { const V = this.V, v = V.n > 1 ? `Volta ${V.k + 1}/${V.n}` : ''; if (!this.dentro) return d > 60 ? this.M.fica(d) : 'Sobe às lajes, a pé'; if (this.fora1 === V.k) return `${v} · espera a próxima`; const t = this.f === 'seco' ? 'sobe às lajes' : this.f === 'sobe' ? `água a ${this.nv.toFixed(1).replace('.', ',')} m` : this.f === 'topo' ? 'aguenta no alto!' : 'a água foi-se'; return [v, t].filter(Boolean).join(' · '); }
  get txt() { return `A água sobe pela Boavista. Trepa às lajes, salta entre telhados e lança o cabo aos ganchos cor de laranja. A última laje só leva três pessoas. Quem ficar em seco leva ${fmtKz(this.e.kz)}.`; }
  nota(s) { return `${s} ${s === 1 ? 'ponto' : 'pontos'}`; }
  get premio() { return this.e.kz; }
  tira() { seaState.cheia = null; this.larga(); this.fio = null; const J = this.g.player; if (J.guia && this.g.state === 'play') { J.guia = null; J.capsula?.(false); } this.fm?.removeFromParent(); this.fm = null; const P = J.pos, B = this.B; if (B) { const alto = P.y > B.O.y + 0.8 && this.aqui < 30 && !J.car; B.tira(); this.B = null; if (alto) { const y = this.g.city.ground(P.x, P.z); if (P.y - y > 2.5) J.place(P.x, y + 0.05, P.z, J.yaw); } } }
}
const A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
