// A rua de trás da Comarca, a Rua do Polo Industrial: vazia enquanto lá se trabalha, com o gerador que tosse e os dois holofotes.
// É da história antiga (fuga.js) e das missões do capítulo 2.
import * as THREE from 'three';
import { R, G as FG } from '../physics.js';
import { shade } from '../geo.js';
import { VALA } from './fuga_sitios.js';
import { Vigias } from './vigias.js';
import { clamp } from '../util.js';
const { hypot, random } = Math, Y = VALA.y;

// Os lugares de estacionar da rua de trás ficam guardados: senão nascia um furgão em cima do cabo
export function lugares(m, on) { m.vagas = on; const E = m.g.traffic.estac; if (E?.reserva) for (let x = 1219; x <= 1292; x += 3) for (const z of [-674.8, -685.2]) E.reserva(x, z, on); }
// Enquanto se anda à volta da vala, a Rua do Polo Industrial fica vazia: nem carros, nem quem lá esteja parado a conversar
export function ruaVazia(m, on = true) { const g = m.g, T = g.traffic; if (m.vazia === undefined) { m.vazia = T.max; m.gente = g.densa ?? 1; m.noFim(() => { T.max = m.vazia; lugares(m, false); }); } T.max = on ? 0 : m.vazia; if (on !== !!m.vagas) lugares(m, on); g.density = on ? 0 : m.gente; if (!on) return; T.desocupa(1255, -680, 70); const perto = p => hypot(p.x - 1255, p.z + 676) < 62; for (const u of [...g.vehicles]) if (u !== m.d.v && u.ai && !u.keep && !u.owned && !u.remoto && u.driver !== 'player' && perto(u.pos)) { u.ai.larga?.(); u.remove(); } for (const e of [...g.peds.list]) if (!e.keep && !e.meu && !e.sala && !e.gone && perto(e.pos)) g.peds.remove(e); if (!m.varre) { m.varre = 0.5; m.junto(m.espera(dt => { if ((m.varre -= dt || 0) > 0 || !m.vagas) return false; m.varre = 0.5; varre(m); return false; })); } }
/* Quem vinha de longe ainda entrava na rua: desvia-se antes de se ver. Ninguém some à vista de quem joga */
function varre(m) { const g = m.g, T = g.traffic, L = T.fluxo.L, P = g.focus, na = p => p.z < -662 && p.z > -700 && hypot(p.x - 1255, p.z + 680) < 110, some = p => na(p) && (hypot(p.x - P.x, p.z - P.z) > 46 || !T.visible(p.x, p.y, p.z)); for (let i = L.length - 1; i >= 0; i--) if (some(L[i].p)) T.fluxo.tira(i); for (const u of [...g.vehicles]) { const a = u.ai; if (a && u.driver === a && !u.keep && !u.owned && !u.remoto && (a.mode === 'traffic' || a.mode === 'panic') && some(u.pos)) { a.larga?.(); u.remove(); } } }
// Duas pilhas de tubos de esgoto, de um metro, uma de cada lado do caminho para a vala: quem está entre elas não é visto das torres
export const TUBOS = { x: VALA.x, z: -671.5, folga: 1.05, meio: 0.5, r: 0.45 };
const PILHA = g => { const { r, meio } = TUBOS, h = r * (1 + Math.sqrt(3)); [[-r, r], [r, r], [0, h]].forEach(([x, y], k) => { const c = ['#a8a296', '#9b9488', '#b1ab9f'][k], z = k === 2 ? 0.05 : 0; g.m = new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y, z); g.lathe(0, 0, [[r - 0.07, -meio], [r, -meio], [r, meio], [r - 0.07, meio]], 26, shade(c, 0.9)); g.lathe(0, 0, [[r - 0.07, meio], [r - 0.07, -meio]], 26, shade(c, 0.34)); g.m = null; }); for (const s of [-1, 1]) g.box(s * (r * 2 + 0.07) - 0.07, 0, -0.3, s * (r * 2 + 0.07) + 0.07, 0.11, 0.3, shade('#8d6a43', 0.9), null, true); };
export function tubos(m) {
  if (m.tubos) return m.tubos; const W = m.g.phys.world, { x, z, folga, meio, r } = TUBOS, bloco = (px, h0, h1, hx) => { const k = W.createCollider(R.ColliderDesc.cuboid(hx, (h1 - h0) / 2, meio).setTranslation(px, Y + (h0 + h1) / 2, z).setCollisionGroups(FG.STATIC)); m.noFim(() => W.removeCollider(k, false)); };
  return m.tubos = [-1, 1].map(s => { const px = x + s * (folga + r * 2); bloco(px, 0, r * 2, r * 2); bloco(px, r * 2, r * 3.7, r * 0.8); return m.coisa(PILHA, px, Y, z, { yaw: s < 0 ? Math.PI : 0 }); });
}
// O gerador da Comarca trabalha, tosse, e enquanto tosse os holofotes apagam-se e ninguém ouve nada
export class Gerador {
  constructor(m, W, bom = 5.6, mau = 3) { Object.assign(this, { m, g: m.g, W, bom, mau, t: bom, mal: false, s: 0 }); }
  passo(dt) {
    const g = this.g, A = g.audio, P = g.focus, v = clamp(1.15 - hypot(P.x - 1255, P.z + 650) / 90, 0.1, 1); this.t -= dt; this.s -= dt; if (this.t <= 0) { this.mal = !this.mal; this.t = this.mal ? this.mau : this.bom; this.s = 0; if (this.mal) g.vida.fala.diz({ x: 1251.5, y: Y + 3.2, z: -666.4 }, 'Cof! Cof! Cof!', 2.4, 0, 'gerador'); }
    if (this.s <= 0) { if (this.mal) { this.s = 0.34 + random() * 0.25; A.burst?.(0.16, 210, 60, 0.42 * v); A.tone?.(74, 38, 0.2, 0.2 * v, 'sawtooth'); } else { this.s = 0.24; A.tone?.(58, 56, 0.27, 0.075 * v, 'sawtooth'); } } const on = !this.mal || this.t < 0.45 && ((this.t * 14) | 0) % 2 === 0; for (const F of this.W.F) F.on = on;
  }
}
export const holofotes = m => { const W = new Vigias(m, { enche: 0.85, vaza: 0.6, texto: 'Holofote em cima de ti' }), T = m.c.prisao.torres, h = Y + 9.1; W.farol([T[0][0], h, T[0][1] - 1.95], [[1233, -671.2, 0.3], [1258, -670.9, 0.3]], { raio: 2.5, vel: 4.6 }); W.farol([T[1][0], h, T[1][1] - 1.95], [[1278, -670.8, 0.2], [1243, -671.3, 0.3]], { raio: 2.5, vel: 4.2 }); return W; };
