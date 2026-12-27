// Os painéis da Comissão e o papel que lá se cola: desenrolar a folha com as mãos, alisar, e mudar de sítio um cartaz mal posto.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { anuncio } from '../anuncios.js';
import { Guia } from '../gente/guia.js';
import { maosCola, maosFolha } from '../gente/gestos.js';
import { maoLivre } from '../gente/maos.js';
import { smooth, clamp } from '../util.js';
const { sin, cos, PI } = Math, LW = 0.31, LH = 0.465, LY = 1.28, FRENTE = 0.034, C = new THREE.Vector3();

// Três lugares, um para cada lista. Não se cola nas paredes de ninguém
export const painel = g => { const p = col('#7a5a3a'), t = col('#d9d2c0'); for (const a of [-1, 1]) g.cbox(a * 1.02, 0.95, 0, 0.07, 1.9, 0.07, p); g.cbox(0, LY, 0, 2.1, 1.12, 0.05, t); g.cbox(0, 1.88, 0, 2.2, 0.08, 0.1, p); g.cbox(0, 0.7, 0, 2.2, 0.06, 0.1, p); for (const a of [-0.35, 0.35]) g.cbox(a, LY, 0.028, 0.012, 1.08, 0.006, p); };
const lx = i => (i - 1) * 0.7;
// Ponto do mundo em frente ao lugar i do painel f, a d metros da madeira
const onde = (f, i, d) => { const s = sin(f.yaw), c = cos(f.yaw), x = lx(i); return { x: f.x + c * x + s * d, z: f.z - s * x + c * d }; };
export function folha(m, P, i, nome, z = FRENTE) {
  const [u0, v0, u1, v1] = anuncio(nome), b = new GB(); b.quad([-LW, -LH, 0], [LW, -LH, 0], [LW, LH, 0], [-LW, LH, 0], [0, 0, 1], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [1, 1, 1]); const k = new THREE.Mesh(b.build(), m.g.M.board); k.position.set(lx(i), LY, z); k.uv = [v0, v1]; P.add(k); m.noFim(() => k.geometry.dispose()); return k;
}
// Só se vê a parte de cima, até onde já se desenrolou (u de 0 a 1)
function desenrola(k, u) { const p = k.geometry.attributes.position, t = k.geometry.attributes.uv, y = LH - 2 * LH * u, v = k.uv[1] + (k.uv[0] - k.uv[1]) * u; for (const i of [0, 1]) { p.setY(i, y); t.setY(i, v); } p.needsUpdate = t.needsUpdate = true; }
// A câmara de lado, para se ver o papel e quem cola
function camara(g, f, i, dono) { const l = i > 1 ? -1 : 1, a = onde(f, i + l * 1.9, 1.75), o = onde(f, i + l * 0.1, 0.12); g.n.m.gente?.olho?.usa((P, A) => { P.set(a.x, f.y + 1.62, a.z); A.set(o.x, f.y + 1.22, o.z); return 44; }, dono); }
async function chega(m, f, i) { const g = m.g, q = new Guia(g).liga(), p = onde(f, i, 0.56), fim = () => { q.apos = null; if (q.on) { maoLivre(g.player.b, 'E'); maoLivre(g.player.b, 'D'); g.n.m.gente?.olho?.solta(q); g.hud.race(); q.larga(); } }; m.noFim(fim); camara(g, f, i, q); q.vai(p.x, p.z, f.yaw + PI, 1.7); let t = 0; await m.espera(dt => (t += dt) > 0.35 && q.la); await m.dorme(0.25); return { q, fim }; }

// Cola a folha «nome» no lugar i do painel f
export async function colar(m, f, i, nome, z = FRENTE + 0.004) {
  const g = m.g, { q, fim } = await chega(m, f, i), k = folha(m, f.P, i, nome, z), b = new GB(); b.tube([[-LW, 0, 0], [LW, 0, 0]], 0.024, 9, col('#efe9da')); const rolo = new THREE.Mesh(b.build(), g.M.prop); f.P.add(rolo); m.noFim(() => { rolo.removeFromParent(); rolo.geometry.dispose(); }); let t = 0, u = 0, s = 0, w = 0; const p = onde(f, i, FRENTE);
  q.apos = c => maosCola(c, w, C.set(p.x, f.y + LY, p.z), LH, u, t); await m.espera(dt => { t += dt; w = smooth(0, 0.32, t) * (1 - smooth(2.5, 2.85, t)); u = 0.03 + 0.97 * smooth(0.35, 2.3, t); desenrola(k, u); rolo.position.set(lx(i), LY + LH - 2 * LH * u, z + 0.02); rolo.scale.set(1, 1 - 0.65 * u, 1 - 0.65 * u); rolo.visible = u < 0.99; g.hud.race(null, null, null, clamp(t / 2.5, 0, 1), 'A colar e a alisar'); if ((s -= dt) < 0 && t < 2.3) { s = 0.3; g.audio.burst?.(0.17, 1500, 700, 0.06); } return t > 2.85 || g.player.st === 'rag'; }); desenrola(k, 1); fim(); return k;
}
// Passa uma folha do lugar a para o lugar b, sem a rasgar
export async function muda(m, f, k, a, b) {
  const g = m.g, { q, fim } = await chega(m, f, a); let t = 0, w = 0, i = a, s = 0; const D = 0.9 + 0.55 * Math.abs(b - a); q.apos = c => { const p = onde(f, i, k.position.z); maosFolha(c, w, C.set(p.x, f.y + LY, p.z), LW - 0.02); };
  await m.espera(dt => { t += dt; w = smooth(0, 0.35, t) * (1 - smooth(D + 1.3, D + 1.65, t)); const solta = smooth(0.4, 0.95, t) * (1 - smooth(D + 0.75, D + 1.2, t)), v = smooth(0.85, D + 0.75, t), i0 = i; i = a + (b - a) * v; k.position.set(lx(i), LY, FRENTE + 0.004 + 0.11 * solta); k.rotation.set(0.1 * solta, 0, 0.12 * (1 - v)); const p = onde(f, i, 0.56); q.cola(p.x, p.z, f.yaw + PI, Math.abs(i - i0) * 0.7 / Math.max(dt, 0.001)); g.hud.race(null, null, null, clamp(t / (D + 1.3), 0, 1), 'A descolar com jeito'); if ((s -= dt) < 0) { s = 0.42; g.audio.burst?.(0.2, 2100, 900, 0.05); } return t > D + 1.65 || g.player.st === 'rag'; }); k.position.set(lx(b), LY, FRENTE); k.rotation.set(0, 0, 0); fim();
}
