// Malas perdidas: à volta de um sítio há malas cheias de kumbu escondidas, uma de cada vez. Não se vêem no mapa: a etiqueta diz se está frio
// ou quente e o telefone apita mais depressa quanto mais perto se estiver. Quem abrir uma fica com ela, e para toda a gente passa-se à
// seguinte. O sítio de cada mala é uma conta igual para todos; aos outros só se manda quantas já foram.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { acaso, cifra } from '../comum.js';
import { em } from '../gente/moveis.js';
import { gestoDe } from '../gente/gestos.js';
import { clamp, fmtKz } from '../util.js';
import { colunas, tilinta } from './macos.js';

const { hypot, sin, cos, sqrt, max } = Math, LONGE = 180, GRAUS = [[95, 'Frio'], [52, 'Morno'], [22, 'Quente'], [0, 'A ferver!']];
let FECHADA = null, ABERTA = null;
const COURO = '#7a3f1d', LATAO = '#d8a63a';
// A mala deitada no chão, com a pega virada para +z. A tampa roda no eixo de trás; a = quanto abre
const mala = a => {
  const g = new GB(), c = col(COURO), d = shade(COURO, 0.72), l = col(LATAO); g.cbox(0, 0.085, 0, 0.74, 0.15, 0.5, c); for (const x of [-0.26, 0.26]) g.cbox(x, 0.085, 0, 0.07, 0.158, 0.51, d); for (const x of [-0.36, 0.36]) for (const z of [-0.24, 0.24]) g.cbox(x, 0.08, z, 0.05, 0.15, 0.05, l); g.tube([[-0.12, 0.1, 0.25], [-0.1, 0.11, 0.33], [0.1, 0.11, 0.33], [0.12, 0.1, 0.25]], 0.018, 6, d);
  if (a) { g.cbox(0, 0.162, 0, 0.68, 0.006, 0.44, [0.05, 0.02, 0.02]); /* maços arrumados, cada nota da sua cor */ const N = ['#2f7f6a', '#8d4f93', '#c9742a', '#3d6fa8'].map(col), T = col('#f4efe2'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -0.245 + i * 0.163, z = -0.145 + j * 0.145, y = 0.185 + ((i * 7 + j * 5) % 3) * 0.012; g.cbox(x, y, z, 0.15, 0.05, 0.125, N[(i + j * 2) % 4]); g.cbox(x, y, z, 0.03, 0.053, 0.128, T); } }
  em(g, 0, -0.25, 0, () => { g.cbox(0, 0.045, 0.25, 0.74, 0.09, 0.5, c); for (const x of [-0.26, 0.26]) g.cbox(x, 0.046, 0.25, 0.07, 0.098, 0.51, d); for (const x of [-0.17, 0.17]) g.cbox(x, 0.03, 0.505, 0.08, 0.05, 0.02, l); if (a) g.cbox(0, 0.001, 0.25, 0.68, 0.004, 0.44, [0.42, 0.12, 0.1]); }, 0.162, -a); return g.build();
};

export class Mala {
  constructor(M, e, o) { this.M = M; this.g = M.g; this.e = e; this.h = cifra(e.i); this.s = o?.s | 0; this.j = o?.v | 0; this.S = []; this.q0 = null; this.tb = 0; this.t = 0; this.velhas = []; this.volta = 0; }
  get vaga() { return this.j; }
  // A mala j: na rua ou num quintal, nunca na estrada nem no mar, e longe da que veio antes
  sitio(j) {
    if (this.S[j] !== undefined) return this.S[j]; const c = this.g.city, e = this.e, a = j ? this.sitio(j - 1) || e : e; let m = null;
    for (let t = 0; t < 10 && !m; t++) { const k = j * 40 + t * 2, r = 34 + sqrt(acaso(this.h, k)) * 106, b = acaso(this.h, k + 1) * 6.28319, x = e.x + sin(b) * r, z = e.z + cos(b) * r; if (c.surface(x, z) === 'sea') continue; const p = c.acha(x, z, 0.7, 14, 0.35); if (p && hypot(p.x - e.x, p.z - e.z) < 160 && (t > 6 || hypot(p.x - a.x, p.z - a.z) > 50)) m = { ...p, yaw: acaso(this.h, k + 900) * 6.28 }; }
    return this.S[j] = m;
  }
  get fim() { return this.j >= this.e.q; }
  // Quem vem de fora vai para o meio da zona, não para cima da mala
  update(dt) {
    const g = this.g, F = g.focus, n = g.n; for (const a of g.rede.amigos.values()) if (a.ev?.[0] === this.M.cod && a.ev[1] > this.j && a.ev[1] <= this.e.q) this.foi(a, a.ev[1]);
    this.velhas = this.velhas.filter(v => { v.t -= dt; const d = hypot(v.m.position.x - F.x, v.m.position.z - F.z); if (v.t > 0 || (d < 60 && v.t > -40 && g.traffic.visible(v.m.position.x, v.m.position.y, v.m.position.z))) return true; g.scene.remove(v.m); return false; });
    if (this.fim) return this.some(); if (this.volta > 0) { this.volta -= dt; return; } if (hypot(this.e.x - F.x, this.e.z - F.z) > 260) return; const p = this.sitio(this.j); if (!p) { this.j++; return; } if (!this.m) this.poe(p);
    const d = this.d = hypot(p.x - F.x, p.z - F.z); this.luz.visible = d < 11; if (d < 30 && (this.tl = (this.tl || 0) - dt) < 0) { this.tl = 1.4; g.fx.spark.add({ x: p.x, y: p.y + 0.32, z: p.z, vx: 0, vy: 0.25, vz: 0, l: 0.7, s0: 0.24, s1: 0.02, r: 1.6, g: 1.4, b: 0.8, a: 0.9 }); }
    if (n.dentro || g.dying || g.cut || g.state !== 'play') return; if (this.abre) { if ((this.abre -= dt) <= 0) { this.abre = 0; this.minha(p); } return; } this.apita(d, dt);
    if (d < 2.4 && !g.player.car && !g.missions.run && n.livre({ sala: false }) && n.accao('mala', 'Abrir a mala', { tecla: 'G', d: 0.5 })) { gestoDe(g, { x: p.x, y: p.y + 0.15, z: p.z }, 1.3); this.abre = 1; g.audio.burst?.(0.08, 900, 300, 0.2); }
  }
  // Mais depressa e mais agudo ao pé; calado quando se está longe, ao volante a fugir, ou a falar com alguém
  apita(d, dt) { const g = this.g; if (d > 110 || g.n.falando || g.missions.run) return; if ((this.tb -= dt) > 0) return; const k = clamp(1 - d / 110, 0, 1); this.tb = 1.75 - 1.58 * k ** 0.7; g.audio.tone?.(620 + 720 * k * k, 640 + 760 * k * k, 0.055, 0.03 + 0.05 * k, 'square'); if (d < 22) g.input.treme?.(0.05); }
  poe(p) { const g = this.g; FECHADA ||= mala(0); const m = this.m = new THREE.Mesh(FECHADA, g.M.prop); m.position.set(p.x, p.y, p.z); m.rotation.y = p.yaw; m.castShadow = true; g.scene.add(m); const b = this.luz = g.missions.makeMarker('#36c5d8'); b.geometry.dispose(); b.geometry = colunas([[0, 0, 0]]); b.position.copy(m.position); b.position.y += 0.55; b.scale.set(0.5, 1, 0.5); b.visible = false; }
  some() { const g = this.g; if (this.m) { g.scene.remove(this.m); this.m = null; } if (this.luz) { g.scene.remove(this.luz); this.luz.geometry.dispose(); this.luz.material.dispose(); this.luz = null; } }
  // A mala abre-se à vista de quem lá está e a seguinte só aparece daí a uns segundos
  aberta() { const g = this.g, m = this.m; if (m) { ABERTA ||= mala(1.75); m.geometry = ABERTA; this.velhas.push({ m, t: 9 }); this.m = null; const P = m.position; for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, s = 0.5 + Math.random() * 1.6, c = [[0.3, 0.72, 0.55], [0.75, 0.48, 0.78], [0.95, 0.62, 0.3]][i % 3]; g.fx.spark.add({ x: P.x, y: P.y + 0.3, z: P.z, vx: sin(a) * s, vy: 2 + Math.random() * 2.6, vz: cos(a) * s, l: 1.2 + Math.random(), s0: 0.13, s1: 0.09, r: c[0], g: c[1], b: c[2], a: 0.95, grav: 3, drag: 1.4 }); } } this.some(); this.volta = 4; this.tb = 1; }
  minha() { const g = this.g; this.s++; this.j++; this.aberta(); g.n.recebe(this.e.kz, 'Mala perdida'); tilinta(g); g.audio.success?.(); this.M.manda(); this.diz(this.fim ? 'Era a última mala' : ''); }
  foi(a, j) { const perto = this.d < 60; this.abre = 0; this.j = max(this.j, j); if (perto) this.aberta(); else { this.some(); this.volta = 2; } this.diz(`${a.nome} abriu uma mala. ${this.fim ? 'Era a última' : 'Procura a seguinte!'}`); }
  diz(t) { const g = this.g, F = g.focus; if (t && hypot(this.e.x - F.x, this.e.z - F.z) < LONGE && g.state === 'play' && !g.cut) g.hud.toast(t); }

  // ---------- O que se lê ----------
  get estado() { return [this.j, 0, this.s]; }
  get resta() { return this.e.t1; }
  get grau() { return GRAUS.find(([d]) => this.d >= d)?.[1] || GRAUS[0][1]; }
  // No telemóvel a etiqueta só tem lugar para uma palavra
  get curto() { const e = this.e, F = this.g.focus; return this.fim || this.volta > 0 || !this.m || hypot(e.x - F.x, e.z - F.z) > LONGE ? '' : this.grau; }
  sub(d) { const s = this.s ? this.nota(this.s) : ''; if (this.fim) return s ? `${s} · já não há mais` : 'Já abriram todas'; if (d > LONGE) return this.M.fica(d); return this.volta > 0 || !this.m ? 'Há outra por aí…' : `${this.grau} · mala ${this.j + 1} de ${this.e.q}`; }
  get txt() { const e = this.e; return `Perderam-se ${e.q} malas de kumbu aqui à volta, e só se procura uma de cada vez. O telefone apita mais depressa ao pé dela. Quem a abrir fica com ${fmtKz(e.kz)}.`; }
  nota(s) { return `${s} ${s === 1 ? 'mala' : 'malas'}`; }
  get premio() { return this.e.kz; }
  tira() { this.some(); for (const v of this.velhas) this.g.scene.remove(v.m); this.velhas = []; }
}
