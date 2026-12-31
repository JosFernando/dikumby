// A câmara de quem anda a pé e ao volante: não atravessa paredes, não salta por causa de um poste, e quando ninguém lhe mexe põe-se
// devagar atrás de quem anda. Tudo à parte de js/player.js, que só lhe diz onde quer estar.
import { clamp, damp, smooth, wrapAngle } from './util.js';
import { R, G } from './physics.js';
const { sin, cos, abs, max, min, exp, sign } = Math, RAIO = 0.2; let bola = null; const O = { x: 0, y: 0, z: 0 }, O2 = { x: 0, y: 0, z: 0 }, D3 = { x: 0, y: 0, z: 0 }, ROT = { x: 0, y: 0, z: 0, w: 1 };

// Até onde a câmara pode recuar a partir de t, na direcção d (unitária). Uma bola do tamanho da frente da câmara, e não um raio: assim as
// esquinas não passam para dentro da imagem. Devolve a distância livre
function livre(g, t, x, y, z, D) {
  const F = g.phys; bola ||= new R.Ball(RAIO); O.x = t.x; O.y = t.y; O.z = t.z; D3.x = x; D3.y = y; D3.z = z; const h = F.world.castShape(O, ROT, D3, bola, 0, D, true, undefined, G.RAY_CAM); if (!h) return D; const a = h.time_of_impact ?? h.toi ?? 0; if (a > 0.03) return a;
  /* a bola já começa encostada a uma parede: o raio do meio diz o resto */ const r = F.cast(t.x, t.y, t.z, x, y, z, D + 0.35, G.RAY_CAM); return r ? max(0.2, r.timeOfImpact - 0.3) : D;
}
// C: a câmara (guarda aqui C.d, distância de agora, e C.perto, o aperto que aí vem). dist: a que se quer. ja: põe-se logo lá, sem deslizar.
// O sítio onde a câmara quer ficar só depende da parede e de quem joga, nunca de onde ela está agora: dantes dependia, e quem ficasse parado ao pé de
// um edifício via-a ir e vir sem descanso, mais ainda com o tempo entre imagens a variar
export function recolhe(g, C, x, y, z, dist, dt, ja, pe) {
  const t = C.t, F = g.phys; C.up ||= 0; if (dist < 0.3) { C.d = ja ? dist : damp(C.d, dist, 9, dt); C.up = 0; C.real = 9; return C.d; } let A = livre(g, t, x, y, z, dist), duro = A < dist - 0.02;
  // Coisa fina (um poste, uma palmeira, uma ombreira ao longe): dos dois lados vê-se bem, por isso não se mexe. Só se ela lá ficar é que a câmara passa, com calma, para a frente
  if (A < dist - 0.55) { const c = 0.6 / dist, a = F.cast(t.x, t.y, t.z, x + z * c, y, z - x * c, dist, G.RAY_CAM), b = !a && F.cast(t.x, t.y, t.z, x - z * c, y, z + x * c, dist, G.RAY_CAM); if (!a && !b) { C.fino = min(2, (C.fino || 0) + dt); duro = false; if (C.fino < 1.4) A = dist; } else C.fino = 0; } else C.fino = max(0, (C.fino || 0) - dt * 2);
  // Paredes que aí vêm de lado: encurta-se um pouco antes de lá chegar, e a imagem não dá um salto
  let p = 1; if (dist > 1.5) { const c = cos(0.34); for (const s of [-1, 1]) { const n = sin(0.34) * s, h = F.cast(t.x, t.y, t.z, x * c + z * n, y, z * c - x * n, dist, G.RAY_CAM); if (h) p = min(p, 1 - (1 - h.timeOfImpact / dist) * 0.42); } } C.perto = ja ? p : damp(C.perto ?? 1, p, p < (C.perto ?? 1) ? 5 : 2.4, dt);
  // Para dentro: com uma parede pelo meio chega lá em três ou quatro imagens; sem nada pelo meio, desliza. Para fora: espera um nada (pode vir outra coluna) e sai devagar
  const T = min(A, max(1.1, dist * C.perto)); if (C.calma > 0) C.calma -= dt; if (ja) { C.d = T; C.colou = 0; } else if (T < C.d) { C.d = duro && A < C.d ? max(A, C.d - max(dt * 26, (C.d - A) * (1 - exp(-24 * dt)))) : damp(C.d, T, 7, dt); if (duro) C.colou = 1.1; } else { if (C.colou > 0) C.colou -= dt; if (!(C.colou > 0.8)) C.d = damp(C.d, T, C.calma > 0 ? 1.3 : C.colou > 0 ? 2.4 : 5, dt); }
  // Apertada contra uma parede, sobe um pouco e espreita por cima do ombro, até onde o tecto deixar
  let q = pe && A < 1.2 ? (1.2 - A) * 0.75 : 0; if (q > 0.02) { const h = F.cast(t.x, t.y, t.z, 0, 1, 0, q + 0.25, G.RAY_CAM); if (h) q = max(0, min(q, h.timeOfImpact - 0.25)); } C.up = ja ? q : damp(C.up, q, 6, dt); let D = C.d; if (C.up > 0.03) { O2.x = t.x; O2.y = t.y + C.up; O2.z = t.z; D = min(D, livre(g, O2, x, y, z, D)); } return C.real = max(0.22, D);
}
// Quem acaba de mudar de sítio (uma porta, um táxi, uma cena): a câmara nasce já no lugar onde vai ficar. Se atrás há uma parede, põe-se um
// pouco de lado, o mínimo que chegue para se ver bem, em vez de nascer colada à nuca e ir-se afastando
export function arruma(g, C, P, h, dist) {
  const F = g.phys, cp = cos(C.pitch), dy = sin(C.pitch); let mel = null; const t = { x: P.x, y: P.y + h, z: P.z };
  for (const o of [0, 0.4, -0.4, 0.75, -0.75, 1.1, -1.1, 1.45, -1.45]) { const a = C.yaw + o, D = min(dist, livre(g, t, -sin(a) * cp, dy, -cos(a) * cp, dist)), v = D - abs(o) * 0.8; if (!mel || v > mel.v + 0.05) mel = { v, o, D }; if (!o && D > 1.95) break; }
  C.yaw += mel.o; C.vx = C.vz = C.vai = C.fino = C.st = C.ix = C.iy = 0; C.sh = 0.34; const w = F.cast(t.x, t.y, t.z, -cos(C.yaw), 0, sin(C.yaw), 0.58, G.RAY_CAM); C.enc = w ? max(0, (w.timeOfImpact - 0.24) / 0.34) : 1; const s = 0.34 * C.enc; t.x -= cos(C.yaw) * s; t.z += sin(C.yaw) * s; C.t = P.clone().set(t.x, t.y, t.z); C.calma = 0; recolhe(g, C, -sin(C.yaw) * cp, dy, -cos(C.yaw) * cp, dist, 0, true, true); C.calma = 1.6;
}
// Quem anda sem mexer na câmara vê-a rodar devagar para trás de si. De costas ou de lado parado não se mexe. tel: num telemóvel é mais ligeira, que o
// polegar direito nem sempre está livre
export function acompanha(p, C, dt, tel) {
  const v = p.speed; if (C.idle < (tel ? 0.55 : 1.6) || v < 1.3) { C.vai = 0; return; } C.vai = damp(C.vai || 0, 1, 1.6, dt); const d = wrapAngle(p.yaw - C.yaw), a = abs(d), w = (tel ? 0.95 : 0.45) * min(1, a * 1.5) * (1 - smooth(1.75, 2.35, a)) * smooth(1.2, 4, v); C.yaw += sign(d) * min(a, w * C.vai * dt); C.pitch = damp(C.pitch, 0.2, 0.7 * C.vai, dt);
}
// Ao largar o dedo a imagem ainda desliza um nada, como quem empurra e larga
export function deslize(C, lx, ly, dedos, dt) {
  if (dedos) { const k = 1 / max(dt, 0.012); C.ix = damp(C.ix || 0, clamp(lx * k, -5, 5), 16, dt); C.iy = damp(C.iy || 0, clamp(ly * k, -3, 3), 16, dt); return [lx, ly]; } if (!C.ix && !C.iy) return [lx, ly]; const q = exp(-7.5 * dt); C.ix *= q; C.iy *= q; if (abs(C.ix) + abs(C.iy) < 0.05) C.ix = C.iy = 0; return [lx + C.ix * dt, ly + C.iy * dt];
}
