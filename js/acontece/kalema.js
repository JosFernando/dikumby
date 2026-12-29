// A Grande Kalema: o mar da baía foge de repente e deixa o fundo à mostra, em frente à Ilha, com coisas que lá estavam há muito. Quanto mais
// longe se for, mais valem. Um minuto antes do fim toca a sirene; depois vem a onda, e quem ela apanhar lá em baixo perde metade do que leva.
// O nível do mar é uma conta feita a partir das horas (nivelDe), igual para a cidade toda, esteja cada um a jogar a isto ou não: a Mare trata dela.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { BAIA, acaso } from '../comum.js';
import { clamp, fmtKz, smooth } from '../util.js';
import { SEA } from '../materials.js';
import { seaState } from '../water.js';
import { gestoDe } from '../gente/gestos.js';
import { Base } from './base.js';
import { Espalhados, longe, tilinta } from './macos.js';

const { hypot, floor, round, min, max, abs, sin, cos, random, PI } = Math, FUNDO = -8.2, VAZA = 34, SIRENE = 58, ONDA = 24, BATE = 11, COISAS = 30, MARGEM = -590, Z0 = -185, Z1 = 70;
// O meio da praia de dentro da Ilha, onde se junta quem vai jogar; e a faixa de mar onde a onda conta
export const KALEMA = BAIA; const naFaixa = (x, z) => x > -640 && x < -330 && z > -260 && z < 300;
// Mais curta do que isto não cabe tudo: as partes encolhem
const parte = e => { const L = (e.t1 - e.t0) / 1000, k = min(1, L / 170); return { L, vaza: VAZA * k, sirene: L - SIRENE * k, onda: L - ONDA * k, bate: BATE * k }; };
export const nivelDe = (e, T) => { const u = (T - e.t0) / 1000, p = parte(e); if (u <= 0) return 0; if (u < p.onda) return FUNDO * smooth(0, p.vaza, u) - 0.9 * clamp((u - p.vaza) / (p.onda - p.vaza), 0, 1); const v = (u - p.onda) / p.bate; if (v < 1) return (FUNDO - 0.9) + (0.7 - FUNDO + 0.9) * smooth(0, 1, v); return 0.7 * max(0, 1 - (v - 1) / 0.9); };
// Onde vai a frente da onda: vem do meio da baía para a praia. Antes e depois não há
const frente = (e, T) => { const u = (T - e.t0) / 1000, p = parte(e), v = (u - p.onda) / p.bate; return v < 0 || v > 1.12 ? null : { x: -455 + (MARGEM - 14 + 455) * v, v }; };

// ---------- O mar ----------
export class Mare {
  constructor(g, e) { this.g = g; this.e = e; this.ts = 0; this.molhou = 0; }
  update(dt, ha) {
    const g = this.g, T = g.comum.agora, e = this.e, n = ha ? nivelDe(e, T) : seaState.nivel + clamp(-seaState.nivel, -dt * 2, dt * 2); seaState.nivel = abs(n) < 0.002 ? 0 : n; if (!ha) return seaState.nivel !== 0;
    const F = g.focus, d = hypot(F.x - KALEMA.x, F.z - KALEMA.z), u = (T - e.t0) / 1000, p = parte(e), k = clamp(1.1 - d / 700, 0, 1); if (u > p.sirene && u < p.onda + p.bate && k > 0 && (this.ts -= dt) < 0) { this.ts = 3.2; g.audio.tone?.(380, 760, 1.5, 0.12 * k, 'sawtooth'); g.audio.tone?.(760, 380, 1.5, 0.1 * k, 'sawtooth', 1.55); }
    this.vaga(frente(e, T), d, dt); if (this.f && !g.n.dentro && !g.dying && !g.cut) this.apanha(); return true;
  }
  // A onda que se vê: um rolo comprido, com espuma por cima, a correr para a praia
  vaga(f, d, dt) {
    const g = this.g; this.f = f; if (!f || d > 900) { if (this.m) this.m.visible = false; return; } if (!this.m) { const N = 90, P = [], C = [], I = [], S = [[16, -1.4, 0.05], [9.5, 0.6, 0.12], [5, 3, 0.22], [2, 5.6, 0.45], [0.1, 7.2, 0.95], [-2.4, 7.5, 1], [-4.4, 6.2, 0.95], [-4.6, 4.9, 0.7], [-2.6, 3.2, 0.18], [-1.7, 1.2, 0.1], [-2.6, -0.4, 0.75], [-5.5, -1.4, 0.95]], a = new THREE.Color('#0d4a52'), b = new THREE.Color('#eaf4f2'), c = new THREE.Color(); for (let i = 0; i <= N; i++) { const z = -270 + i * 6.4, h = 0.8 + 0.3 * sin(i * 0.7) * cos(i * 0.23); for (const [x, y, k] of S) { P.push(x + sin(i * 0.41) * 2.2, y * (y > 0 ? h : 1), z); c.copy(a).lerp(b, k); C.push(c.r, c.g, c.b); } } const n = S.length; for (let i = 0; i < N; i++) for (let j = 0; j < n - 1; j++) { const q = i * n + j; I.push(q, q + n, q + 1, q + 1, q + n, q + n + 1); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals(); this.m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, side: THREE.DoubleSide, transparent: true, opacity: 0.93 })); this.m.frustumCulled = false; g.scene.add(this.m); }
    const m = this.m, s = f.v < 0.12 ? f.v / 0.12 : f.v > 0.9 ? max(0.02, 1 - (f.v - 0.9) / 0.22) : 1; m.visible = true; m.position.set(f.x, SEA + seaState.nivel - 0.4, 0); m.scale.set(1, s, 1); const F = g.focus; if (abs(F.x - f.x) < 120) { for (let i = 0; i < 5; i++) { const z = F.z + (random() - 0.5) * 90; g.fx.spark.add({ x: f.x + (random() - 0.5) * 3, y: m.position.y + 6.4 * s, z, vx: -9 + random() * 4, vy: 2 + random() * 3, vz: (random() - 0.5) * 3, l: 0.9, s0: 0.5, s1: 1.3, r: 0.9, g: 0.95, b: 0.95, a: 0.5, grav: 6, drag: 0.6 }); } if ((this.tr = (this.tr || 0) - dt) < 0) { this.tr = 0.35; g.audio.burst?.(0.7, 420, 120, 0.3 * clamp(1.2 - abs(F.x - f.x) / 110, 0.1, 1)); } g.player.cam.shake = max(g.player.cam.shake, 0.5 * clamp(1 - abs(F.x - f.x) / 60, 0, 1)); }
  }
  // Apanhou-me lá em baixo: rebolo e vou dar à praia. Quem estiver em seco, de barco ou a voar não tem nada
  apanha() {
    const g = this.g, J = g.player, c = J.car, P = c ? c.pos : J.pos; if (this.levou === this.e.i || !naFaixa(P.x, P.z) || this.f.x > P.x + 1.5 || P.x < MARGEM - 3) return; if (P.y > SEA + 0.6 || g.city.ground(P.x, P.z) > SEA + 0.15 || (c && (c.S.barco || c.barco || c.kind === 'chata' || c === g.lancha || P.y > g.city.height(P.x, P.z) + 3))) return; if (g.missions.run) return; this.levou = this.e.i; this.rola(P);
  }
  async rola(P) {
    const g = this.g, J = g.player, z = P.z; if (J.car) J.exit(); if (J.st !== 'rag') J.ragdoll(new THREE.Vector3(-7, 4.5, (random() - 0.5) * 3)); g.audio.burst?.(1.4, 900, 90, 0.6); J.cam.shake = 2.4; g.n.m.eventos?.J?.molha?.(); await g.n.espera(0.9); if (g.dying) return; g.cut = true; g.fade(1); await g.n.espera(0.7); const p = g.city.acha(-607, clamp(z, -200, 220), 0.8, 14, 0.5) || KALEMA; if (J.b.rag) J.b.endRagdoll?.(); J.st = 'foot'; J.place(p.x, g.city.ground(p.x, p.z) + 0.02, p.z, PI / 2); g.focus.copy(J.pos); g.cut = false; g.fade(0); g.hud.big?.('A kalema apanhou-te', 'alto');
  }
  tira() { if (this.m) { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.dispose(); this.m = null; } seaState.nivel = 0; }
}

// ---------- O que ficou no fundo ----------
const FORMAS = [
  () => { const b = new GB(), M = col('#6b4a2c'), O = col('#d9a93a'); b.cbox(0, 0.26, 0, 0.9, 0.5, 0.56, M); b.cbox(0, 0.6, 0, 0.94, 0.2, 0.6, shade(M, 0.8)); for (const x of [-0.3, 0.3]) b.cbox(x, 0.36, 0, 0.09, 0.72, 0.63, O); b.cbox(0, 0.48, 0.31, 0.14, 0.16, 0.05, O); return b.build(); },
  () => { const b = new GB(), B = col('#b5623a'); b.lathe(0, 0, [[0.02, 0], [0.18, 0.02], [0.3, 0.3], [0.32, 0.5], [0.2, 0.78], [0.11, 0.9], [0.17, 1.02], [0.12, 1.02]], 14, B); return b.build(); },
  () => { const b = new GB(), O = col('#e8b93e'); for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.05 + 0.03 * i * (i < 14 ? 1 : 0.35); b.cbox(cos(a) * min(r, 0.42), 0.04 + (i < 14 ? 0 : 0.07) + (i % 3) * 0.03, sin(a) * min(r, 0.42), 0.17, 0.035, 0.17, shade(O, 0.85 + (i % 4) * 0.09)); } return b.build(); }
], NOMES = ['Uma arca antiga', 'Um pote de barro', 'Moedas do tempo dos reis']; const G3 = [];

export class Kalema extends Base {
  constructor(M, e, o) {
    super(M, e, o); this.mask = o?.m | 0; this.saco = 0; this.nk = 0; this.cedo = false; const g = this.g, L = this.L = []; for (let k = 0; k < COISAS; k++) { const f = (k + acaso(this.h, k * 3)) / COISAS, d = 11 + 66 * Math.pow(f, 0.85), x = MARGEM + d, z = Z0 + (Z1 - Z0) * acaso(this.h, k * 3 + 1); L.push({ k, x, z, y: g.city.height(x, z), v: round(e.kz * (1 + 2.4 * d / 77) / 10) * 10, t: floor(acaso(this.h, k * 3 + 2) * 3) }); }
  }
  get chega() { return { x: KALEMA.x, z: KALEMA.z }; }
  get faltam() { return COISAS - this.L.filter(p => this.mask >> p.k & 1).length; }
  // Só se põem à vista depois de a água descer
  mostra() { if (this.E) return; this.E = [0, 1, 2].map(t => new Espalhados(this.g, this.L.filter(p => p.t === t && !(this.mask >> p.k & 1)), '#ffc93c', G3[t] ||= FORMAS[t](), [0.32, 1.25])); }
  some(k) { this.E?.[this.L[k].t]?.tira(k); }
  update(dt) {
    const g = this.g, J = g.player, T = g.comum.agora, u = this.seg, p = parte(this.e), P = this.onde; if (u < p.vaza * 0.75) return; this.mostra(); let m = this.mask; for (const a of this.outros()) m |= a.ev[2]; if (m !== this.mask) { for (let k = 0; k < COISAS; k++) if ((m & ~this.mask) >> k & 1) this.some(k); this.mask = m; this.M.manda(); }
    if (u > p.sirene && !this.av) { this.av = true; if (this.dentro || naFaixa(P.x, P.z)) { g.hud.big?.('A kalema vem aí!', 'alto'); this.diz('Foge para a areia seca, já!', 'alerta'); } } if (!this.solto) return;
    if (u < p.onda && !J.car) for (const q of this.L) if (!(this.mask >> q.k & 1) && abs(q.x - P.x) < 1.6 && abs(q.z - P.z) < 1.6 && abs(q.y - P.y) < 2.5) { this.mask |= 1 << q.k; this.some(q.k); this.saco += q.v; this.nk++; this.dentro = true; tilinta(g); gestoDe(g, { x: q.x, y: q.y + 0.3, z: q.z }, 0.7); g.hud.toast(`${NOMES[q.t]} · +${fmtKz(q.v)} no saco`); this.M.manda(); break; }
    /* o que se leva só conta em terra seca */ if (this.saco && (P.y > SEA + 0.75 || P.x < MARGEM - 8)) { g.n.recebe(this.saco, `Trouxeste ${this.nk} ${this.nk === 1 ? 'achado' : 'achados'} do fundo`); this.s = min(9999, this.s + round(this.saco / 10)); this.saco = this.nk = 0; this.M.manda(); }
  }
  // A onda leva metade
  molha() { if (!this.saco) return; const v = floor(this.saco / 2); this.saco = 0; this.nk = 0; if (v) { this.g.n.recebe(v, 'O que a onda te deixou'); this.s = min(9999, this.s + round(v / 10)); this.M.manda(); } }
  get estado() { return [0, this.mask, this.s]; }
  get resta() { const p = parte(this.e), T = this.g.comum.agora; return T < this.e.t0 + p.onda * 1000 ? this.e.t0 + p.onda * 1000 : this.e.t1; }
  get curto() { return this.saco ? fmtKz(this.saco) : ''; }
  sub(d) { const u = this.seg, p = parte(this.e); if (u > p.onda) return 'A onda está a passar'; if (u > p.sirene) return this.saco ? `Foge! Levas ${fmtKz(this.saco)}` : 'Sai do fundo da baía!'; if (this.saco) return `Levas ${fmtKz(this.saco)}: guarda-os em terra`; return d > 130 ? this.M.fica(d) : u < p.vaza ? 'O mar está a fugir' : `${this.faltam} achados no fundo`; }
  get txt() { return `O mar vai fugir da baía e deixar o fundo à mostra. O que está mais longe vale mais, mas só conta em terra seca. Quando tocar a sirene, foge: quem a onda apanhar perde metade.`; }
  nota(s) { return fmtKz(s * 10); }
  get premio() { return this.e.kz * 12; }
  tira() { for (const x of this.E || []) x.limpa(); this.E = null; if (this.saco) this.molha(); }
}
