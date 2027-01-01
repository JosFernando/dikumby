// A cozinha do quintal da Mamã Joaquina: fogareiro com a chaleira, caixote, luando enrolado e balde. Só lá está enquanto ela lá estiver.
// Pontos em coordenadas do quintal (js/mod/quintal.js). Serve às missões dos capítulos que começam ou acabam em casa.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { fogareiro } from '../gente/moveis.js';
import { LUANDO } from './cenas.js';
const { hypot } = Math;
export const FOGO = [-2.55, -0.16], CAIXOTE = [-1.98, -0.42], ROLO = [-1.28, -0.79], BAL = [3.98, -0.11];
const E0 = col('#7d8489'), LATA = col('#aab1b5');
const chaleira = (g, x, y, z) => { g.lathe(x, z, [[0.001, y], [0.095, y], [0.105, y + 0.03], [0.1, y + 0.1], [0.05, y + 0.14], [0.001, y + 0.145]], 14, LATA, [0, 0.5, 0, 0]); g.sphere(x, y + 0.155, z, 0.014, 0.014, 0.014, col('#23262b'), null, 7, 5); g.tube([[x + 0.09, y + 0.05, z], [x + 0.14, y + 0.08, z], [x + 0.17, y + 0.13, z]], 0.014, 6, LATA); g.tube([[x - 0.06, y + 0.12, z], [x - 0.05, y + 0.21, z], [x + 0.05, y + 0.21, z], [x + 0.06, y + 0.12, z]], 0.008, 5, col('#23262b')); };
// Balde aberto, com asa. A água é outra malha, que sobe e desce
export const BALDE = g => { const c = col('#c8391f'), e = shade('#c8391f', 0.72); g.lathe(0, 0, [[0.001, 0], [0.108, 0], [0.152, 0.295], [0.157, 0.3], [0.143, 0.3], [0.1, 0.014]], 18, c); g.lathe(0, 0, [[0.1, 0.014], [0.001, 0.014]], 18, e); for (const s of [-1, 1]) g.box(s * 0.155 - 0.008, 0.262, -0.014, s * 0.155 + 0.008, 0.288, 0.014, e); g.tube([[-0.158, 0.275, 0], [-0.166, 0.215, 0.06], [-0.1, 0.19, 0.135], [0, 0.18, 0.158], [0.1, 0.19, 0.135], [0.166, 0.215, 0.06], [0.158, 0.275, 0]], 0.0045, 5, col('#c9ced1')); };

// O que está no quintal enquanto a Mamã Joaquina lá estiver: fogareiro com a chaleira, caixote, luando enrolado e balde
export function cenario(g) {
  const q = g.n.m.quintal.meu, L = [], poe = (f, x, z) => { const b = new GB(); f(b); const m = new THREE.Mesh(b.build(), g.M.prop), a = q.em(x, z); m.position.set(a.x, q.y, a.z); m.rotation.y = q.yaw; m.castShadow = m.receiveShadow = true; g.scene.add(m); L.push(m); return m; }; g.n.m.quintal.t = 0;
  poe(b => { fogareiro(b, 0, 0); chaleira(b, 0, 0.285, 0); }, ...FOGO); poe(b => { const c = '#a9814f'; b.box(-0.27, 0, -0.18, 0.27, 0.5, 0.18, shade(c, 0.6), null); for (const y of [0.02, 0.19, 0.36]) for (const s of [-1, 1]) { b.box(-0.275, y, s * 0.185 - 0.006, 0.275, y + 0.12, s * 0.185 + 0.006, col(c)); b.box(s * 0.275 - 0.006, y, -0.185, s * 0.275 + 0.006, y + 0.12, 0.185, shade(c, 0.9)); } b.box(-0.285, 0.49, -0.195, 0.285, 0.51, 0.195, shade(c, 1.12)); }, ...CAIXOTE);
  const C = { rolo: poe(LUANDO.rolo, ...ROLO), balde: poe(BALDE, ...BAL), tira() { const f = g.fx.extra, i = f ? f.indexOf(fumo) : -1; if (i >= 0) f.splice(i, 1); for (const m of L) { m.removeFromParent(); m.geometry.dispose(); } } }, f0 = q.v(FOGO[0] + 0.17, 0.43, FOGO[1]); let r = 0; const fumo = (n, dt) => { if ((r += dt * 5) < 1) return; r = 0; if (hypot(f0.x - g.focus.x, f0.z - g.focus.z) > 26) return; n.add({ x: f0.x, y: f0.y, z: f0.z, vx: 0.03, vy: 0.32, vz: 0.02, l: 1.4, s0: 0.03, s1: 0.16, r: 0.92, g: 0.94, b: 0.95, a: 0.2, grav: -0.05, drag: 0.4 }); }; (g.fx.extra ||= []).push(fumo); return C;
}
