// A câmara de quem anda a pé e ao volante: não atravessa paredes, não salta por causa de um poste, e quando ninguém lhe mexe põe-se
// devagar atrás de quem anda. Tudo à parte de js/player.js, que só lhe diz onde quer estar.
import { clamp, damp, smooth, wrapAngle } from './util.js';
import { R, G } from './physics.js';
const { sin, cos, abs, max, min, exp, sign } = Math, RAIO = 0.2; let bola = null; const O = { x: 0, y: 0, z: 0 }, D3 = { x: 0, y: 0, z: 0 }, ROT = { x: 0, y: 0, z: 0, w: 1 };

// Até onde a câmara pode recuar a partir de t, na direcção d (unitária). Uma bola do tamanho da frente da câmara, e não um raio: assim as
// esquinas não passam para dentro da imagem. Devolve a distância livre
function livre(g, t, x, y, z, D) {
  const F = g.phys; bola ||= new R.Ball(RAIO); O.x = t.x; O.y = t.y; O.z = t.z; D3.x = x; D3.y = y; D3.z = z; const h = F.world.castShape(O, ROT, D3, bola, 0, D, true, undefined, G.RAY_CAM); if (!h) return D; const a = h.time_of_impact ?? h.toi ?? 0; if (a > 0.03) return a;
  /* a bola já começa encostada a uma parede: o raio do meio diz o resto */ const r = F.cast(t.x, t.y, t.z, x, y, z, D + 0.35, G.RAY_CAM); return r ? max(0.2, r.timeOfImpact - 0.3) : D;
}
// C: a câmara (guarda aqui C.d, distância de agora, e C.perto, o aperto que aí vem). dist: a que se quer
export function recolhe(g, C, x, y, z, dist, dt) {
  const t = C.t, F = g.phys; C.d = damp(C.d, dist, dist > C.d ? (C.colou > 0 ? 2.6 : 5) : 7, dt); if (C.colou > 0) C.colou -= dt; if (dist < 0.3) { C.real = 9; return C.d; } let D = livre(g, t, x, y, z, C.d);
  if (D < C.d - 0.05) {
    // Coisa fina (um poste, uma palmeira, uma ombreira ao longe): dos dois lados vê-se bem, por isso não se mexe
    if (D < C.d - 0.55) { const c = 0.6 / C.d, a = F.cast(t.x, t.y, t.z, x + z * c, y, z - x * c, C.d, G.RAY_CAM), b = !a && F.cast(t.x, t.y, t.z, x - z * c, y, z + x * c, C.d, G.RAY_CAM); if (!a && !b) { C.fino = (C.fino || 0) + dt; if (C.fino < 1.2) D = C.d; } else C.fino = 0; }
  } else C.fino = 0;
  // Paredes que aí vêm de lado: encurta-se um pouco antes de lá chegar, e a imagem não dá um salto
  if (dist > 1.5 && !g.player.car) { let m = 1; for (const s of [-1, 1]) { const c = cos(0.34), n = sin(0.34) * s, h = F.cast(t.x, t.y, t.z, x * c + z * n, y, z * c - x * n, C.d, G.RAY_CAM); if (h) m = min(m, h.timeOfImpact / C.d); } C.perto = damp(C.perto ?? 1, 1 - (1 - m) * 0.42, m < (C.perto ?? 1) ? 5 : 2.4, dt); D = min(D, max(1.1, C.d * C.perto)); } else C.perto = 1;
  if (D < C.d - 0.02) { C.d = max(D, C.d - dt * (D < C.d * C.perto - 0.05 ? 60 : 8)); C.colou = 0.35; } return C.real = max(0.22, min(D, C.d + 0.02));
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
