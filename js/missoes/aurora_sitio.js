// O último capítulo, «O nascer do sol»: sítios, coisas e câmaras. As duas cadeiras de plástico, o termo do café, a lata do casamento presa
// atrás, o cabo do Tio Beto e as lembranças, que se vêem uma a uma nos lugares onde aconteceram.
import * as THREE from 'three';
import { cadeira } from '../gente/moveis.js';
import { col } from '../geo.js';
import { temMalha } from '../people.js';
import { clamp, lerp } from '../util.js';
const { PI, sin, cos, atan2, hypot, max, min } = Math; export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// A Ilha acaba num largo redondo com o farol; o sol nasce um pouco à direita dele. SOL é o rumo do sol às seis menos um quarto
export const SOL = 2.86, FAROL = { x: -640, z: -548 }, PARA = { x: -631.5, z: -547 }, LUG = { x: -615, z: -565, yaw: SOL }, AVARIA = { x: -640, z: -40 };
export const em = (p, u, d) => ({ x: p.x + sin(p.yaw) * d + cos(p.yaw) * u, z: p.z + cos(p.yaw) * d - sin(p.yaw) * u, y: p.y, yaw: p.yaw });
// A porta de casa da família, virada para a rua
export const porta = n => { const F = n.m.casas?.F[n.m.familia?.s.casa]; return F ? { x: F.x, z: F.z, y: F.y, yaw: Math.atan2(F.nx, F.nz) } : null; };

// ---------- Coisas ----------
export const cadeiras = g => { cadeira(g, 0, 0, 0, '#f2efe6'); const m = g.m; g.m = new THREE.Matrix4().makeTranslation(0, 0.09, 0.03).premultiply(m || new THREE.Matrix4()); cadeira(g, 0, 0, 0, '#2f7f9e'); g.m = m; };
export const umaCadeira = cor => g => cadeira(g, 0, 0, 0, cor);
export const termo = g => { const v = col('#b3203f'), c = col('#d9d4c6'); g.lathe(0, 0, [[0.001, 0], [0.05, 0], [0.05, 0.2], [0.036, 0.235], [0.001, 0.235]], 12, v); g.lathe(0, 0, [[0.001, 0.235], [0.036, 0.235], [0.036, 0.285], [0.001, 0.288]], 12, c); g.lathe(0, 0, [[0.0515, 0.04], [0.0515, 0.055]], 12, c); g.tube([[0.05, 0.17, 0], [0.085, 0.15, 0], [0.085, 0.08, 0], [0.05, 0.06, 0]], 0.008, 5, c); };
// Uma lata esquecida do cortejo, a arrastar por um fio
export function lata(m, v) {
  const L = v.S.L / 2, k = m.coisa(g => { g.tube([[0, 0.42, 0], [0.02, 0.16, -0.3], [0, 0.07, -0.62]], 0.006, 4, col('#d8cfb8')); g.m = new THREE.Matrix4().makeRotationZ(PI / 2).setPosition(0.06, 0.06, -0.7); g.lathe(0, 0, [[0.001, 0], [0.045, 0], [0.045, 0.12], [0.001, 0.12]], 10, col('#c8c8c4')); g.lathe(0, 0, [[0.046, 0.03], [0.046, 0.09]], 10, col('#c8391f')); g.m = null; }, 0, 0, 0);
  k.removeFromParent(); k.position.set(0.25, -0.3, -L - 0.02); v.mesh.add(k); return k;
}

// ---------- Câmara ----------
// Planos seguidos sem prender o corpo de quem joga (que pode estar sentado). Cada um: { de, ate, olha, olhaAte, fov, seg, fala, faz }
export async function planos(m, L) {
  const { g, n } = m, c0 = g.camera, f0 = c0.fov, ant = n.vista, c1 = n.cine, A = V3(), O = V3(), q = V3(); let P = L[0], t = 0, dur = 4; n.cine = true;
  n.vista = c => { const k = clamp(t / dur, 0, 1), s = k * k * (3 - 2 * k); A.set(...P.de); if (P.ate) A.lerp(q.set(...P.ate), s); O.set(...P.olha); if (P.olhaAte) O.lerp(q.set(...P.olhaAte), s); c.position.copy(A); c.lookAt(O); const f = P.fovAte ? lerp(P.fov, P.fovAte, s) : P.fov || 45; if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } };
  try { for (P of L) { t = 0; dur = P.seg || (P.fala ? max(3, 1.6 + P.fala[1].length * 0.062) : 4); P.faz?.(); let lida = !P.fala; if (P.fala) m.fala(...P.fala).then(() => { lida = true; }, () => { lida = true; }); await m.espera(dt => { t += dt || 0; return lida && t > (P.fala ? 1.2 : dur) && (!P.todo || t >= dur); }); } } finally { n.vista = ant || null; n.cine = c1; if (c0.fov !== f0) { c0.fov = f0; c0.updateProjectionMatrix(); } m.p.cam.t = null; }
}
// Esvazia um sítio para a câmara: nem carros nem gente a passar à frente
export function vazio(m, x, z, r = 16) { const g = m.g; g.traffic.desocupa(x, z, r); for (const e of [...g.peds.list]) if (!e.keep && !e.meu && !e.sala && !e.gone && hypot(e.pos.x - x, e.pos.z - z) < r) g.peds.remove(e); }
// Espera que as figuras finas estejam prontas, sem demorar muito
export async function prontas(m, looks, seg = 5) { let s = 0; await m.espera(dt => { s += dt || 0; let ok = true; for (const l of looks) if (l && !temMalha(l, seg)) ok = false; return ok && s > 0.7 || s > seg; }); }
// Fixa o volante de um carro rebocado no ponto (x, z)
export function segue(v, x, z) { const f = v.fwd, dx = x - v.pos.x, dz = z - v.pos.z, al = atan2(dx * f.z - dz * f.x, dx * f.x + dz * f.z), D = hypot(dx, dz) || 1; v.ctl.steer = clamp(Math.atan(2 * (v.S.zf - v.S.zr) * sin(al) / D) / 0.45, -0.8, 0.8); v.ctl.throttle = 0; }
export { min };
