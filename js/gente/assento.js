// O corpo sentado a qualquer altura: as pernas dobram-se até os pés assentarem no chão, e ficam penduradas se o assento for alto.
// Também o caminho de sentado para deitado, no chão ou em cima do assento. Serve a quem joga (js/mod/sentar.js) e a quem se vê do outro lado da rede (js/rede.js).
import { noCorpo, POSE } from './poses.js';
import { deitado, noChao, levantado } from './deitado.js';
import { ladeira } from './leito.js';
import { paraCabeca } from '../casas/fofos.js';
import { noSitio } from './maos.js';
import { clamp, damp, lerp, smooth } from '../util.js';
const { sin, acos, cos, abs, min, max, round, hypot, floor } = Math;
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
  if (h >= 0.36) { noSitio(b, 'E', 6, w); if (floor(s * 4.999) !== 2) noSitio(b, 'D', 6, w); } /* as mãos pousam nas coxas, onde elas ficaram */
}
// ---------- De sentado a deitado ----------
// q: { chao, h } o assento, e o leito de js/gente/leito.js: { H, lado, estreito, pes, alm, pl, dy }. k: já sentado. v: já em cima do assento, virado ao comprido. u: deitado. r: de lado, a dormir
const sobe = v => smooth(0, 0.72, v);
// A raiz do corpo em relação ao chão dos pés: desce para o assento, e sobe para cima dele quando a pessoa põe lá as pernas
export const raiz = (q, k, v) => (q.chao ? 0 : lerp(-(ANCA - q.h) * k, q.H || 0, sobe(v)));
export function acomoda(b, q, k, v, u, r, t, s, pe = 0.7) {
  if (q.chao) { noCorpo(b, POSE.chao, k, t, pe); noChao(b, k, pe); } else { const p = sobe(v); if (p < 1) sentado(b, (ANCA - q.h) * k, k, t); if (p > 0) { noCorpo(b, POSE.chao, p, t, 0.7); noChao(b, p, 0.7); } }
  b.jaz = u > 0.35 ? q : null; /* js/fx.js põe-lhe a sombra ao comprido */ if (u > 0) deitado(b, { u, r, lado: q.lado, t, s, H: q.dy || 0, pl: q.pl, alm: q.alm, estreito: q.estreito, pes: q.pes });
}
// A dormir numa cama: (x, y, z) é onde fica a anca, já à altura do colchão, e yaw para onde apontam os pés. Chama-se depois da pose de pé; r: 0 de costas, 1 de lado
export function naCama(b, x, y, z, yaw, { lado = 1, r = 1, t = 0, s = 0.8, alm = 0.085 } = {}) { b.root.position.set(x, y, z); b.root.rotation.set(0, yaw, 0); acomoda(b, { chao: true, h: 0, lado, alm }, 1, 1, 1, r, t, s); }
// O que se diz aos outros, num número só: 1 a 80, centímetros que a raiz desceu para o assento; CHAO, no chão; daí para cima, deitado:
// 200 de costas, 300 a dormir virado para a direita, 400 para a esquerda, mais os centímetros do assento; e mais 1000 se é estreito, 2000 se além disso é curto.
// Quem tem um jogo mais antigo lê 99 em vez disto tudo, e vê a pessoa sentada no chão
export const diz = (q, alvo) => (alvo > 1 ? (q.pes < 0.8 ? 2000 : q.estreito ? 1000 : 0) + (alvo < 3 ? 200 : q.lado < 0 ? 300 : 400) + clamp(round((q.H || 0) * 100), 0, 95) : q.chao ? CHAO : clamp(round((ANCA - q.h) * 100), 1, 80));
export const LIMITE = 2499;

// Um amigo da rede sentado, deitado ou a dormir: do número que ele manda sai o assento e o corpo vai até lá devagar
export class Assento {
  // ja: quem aqui chega já o encontra assim, e não o vê a deitar-se
  constructor(g, sem, cod, ja) { this.g = g; this.k = this.v = this.u = this.r = 0; this.c = 0; this.s = sem; this.q = { chao: true, h: 0 }; if (ja) { this.k = 1; if (cod >= 200) { this.v = this.u = 1; this.r = cod % 1000 >= 300 ? 1 : 0; } } }
  le(c, P, yaw) {
    const L = c >= 200, n = c % 1000, cm = n % 100; if (!L) { if (this.v > 0.02 || this.u > 0.02) return; /* primeiro levanta-se de onde estava deitado */ this.q = c === CHAO ? { chao: true, h: 0 } : { chao: false, h: ANCA - c / 100 }; return; }
    const lado = n >= 400 ? 1 : n >= 300 ? -1 : this.q.lado || 1, chao = cm < 5, estreito = c >= 1000; this.q = { ...this.q, chao, H: cm / 100, h: chao ? 0 : this.q.chao ? cm / 100 - (estreito ? 0 : 0.04) : this.q.h, lado, estreito, pes: c >= 2000 ? 0.52 : 0.87, alm: !estreito && cm > 12 ? 0.085 : 0 };
  }
  // cod: 0 quando está de pé. Devolve quanto sobe ou desce a raiz do corpo; undefined quando já não há nada a fazer
  passo(dt, cod, P, yaw) {
    if (cod !== this.c) { if (cod) this.le(cod, P, yaw); this.c = cod; } else if (cod && cod < 200 && this.q.H !== undefined && this.v < 0.02 && this.u < 0.02) this.le(cod, P, yaw);
    const q = this.q, d = cod >= 200, dorme = d && cod % 1000 >= 300; if (d) { if (this.k > 0.96) { this.v = min(1, this.v + dt / (q.chao ? 0.3 : 1.05)); if (this.v > 0.98) this.u = min(1, this.u + dt / 1.9); } this.r = clamp(this.r + (dorme && this.u > 0.97 ? dt / 1.3 : -dt / 1.1), 0, 1); }
    else { this.r = max(0, this.r - dt / 0.6); if (this.r < 0.5) this.u = max(0, this.u - dt / 1.2); if (this.u < 0.06) this.v = max(0, this.v - dt / 0.8); }
    const em = cod || this.u > 0.1 || this.v > 0.15; this.k = damp(this.k, em ? 1 : 0, 7, dt); if (!em && this.k < 0.004) { this.k = 0; this.q = { chao: true, h: 0 }; return undefined; }
    // Cada um mede a ladeira do seu lado: assim o corpo assenta mesmo quando a rede arredonda a posição
    if (d && q.chao && (q.pl === undefined || hypot(P.x - this.x, P.z - this.z) > 0.08 || abs(yaw - this.y) > 0.06) && this.g.time > (this.t || 0)) { this.t = this.g.time + 0.5; this.x = P.x; this.z = P.z; this.y = yaw; const l = ladeira(this.g, P.x, P.y, P.z, yaw); q.pl = l ? l.pl : null; q.dy = l ? l.dy : 0; }
    /* na mesma sala, também se vê a almofada do sofá ir para debaixo da cabeça dele */ const s = this.g.n.dentro; if (s && q.estreito && (this.v > 0 || this.sofa)) { const B = this.sofa ||= s.k.sofas?.find(B => hypot(B.x + s.O.x - P.x, B.z + s.O.z - P.z) < 1.4); if (B?.alm) paraCabeca(B.alm, P.x - s.O.x, q.H || 0.42, P.z - s.O.z, yaw, this.v); if (!this.v) this.sofa = null; }
    return raiz(q, this.k, this.v);
  }
  corpo(b, t) { const u = this.u; acomoda(b, this.q, this.k, this.v, u, this.r, t, this.s); if (!u && this.du) levantado(b); this.du = u > 0; }
}
