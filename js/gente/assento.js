// O corpo sentado a qualquer altura: as pernas dobram-se até os pés assentarem no chão, e ficam penduradas se o assento for alto.
// Serve a quem joga (js/mod/sentar.js) e a quem se vê do outro lado da rede (js/rede.js).
import { noCorpo, POSE } from './poses.js';
import { clamp, lerp } from '../util.js';
const { sin, acos, cos, min } = Math;
export const ANCA = 0.83; // assento à altura h: a raiz do corpo desce ANCA − h
export const CHAO = 99;   // sentado no chão, no lugar dos centímetros
// b: corpo, já com a raiz descida de d metros; w: quanto da pose se vê; t: segundos; s: sorte da pessoa
export function sentado(b, d, w, t, s = 0.3) {
  const h = ANCA - d, k = min(1, w * 1.4); noCorpo(b, h < 0.36 ? POSE.degrau : POSE.senta, w, t, s); if (b.rag) return; const M = b.md, fi = -0.1 - clamp(0.46 - h, 0, 0.3) * 1.15;
  for (let i = 0; i < 2; i++) {
    const p = M.perna[i], j = 11 + i * 3, T = p.u.length(), S = p.f.length(), q = (b.hy - d + p.o.y - S * cos(fi) - M.pe[i][1]) / T; let c, f = fi; /* c: coxa, f: canela, medidas a partir da vertical */
    if (q > 0.3) { c = -1.42; f = -0.03 + sin(t * 1.5 + i * 2.6 + s * 9) * 0.07 * w; } else c = -acos(clamp(q, -0.86, 0.3));
    const B = b.bones; B[j].rotation.x = lerp(B[j].rotation.x, c, k); B[j + 1].rotation.x = lerp(B[j + 1].rotation.x, f - c, k); B[j + 2].rotation.x = lerp(B[j + 2].rotation.x, q > 0.3 ? 0.35 : -f, k);
  }
}
// O mesmo para um amigo da rede: v são os centímetros que a raiz desceu, ou CHAO
export function amigoSentado(b, v, w, t) { if (v === CHAO) noCorpo(b, POSE.chao, w, t, 0.7); else sentado(b, v / 100 * w, w, t); }
export const desce = v => (v === CHAO ? 0 : v / 100);
