// O quintal do Sô Adão no dia da boda: o arco com flores, a passadeira do portão, a mesa do bolo, o varão da roupa e o biombo, as cadeiras dos
// convidados e, à noite, as luzinhas. Monta-se com o ecrã escuro e some-se no fim. Medidas do quintal: x para a esquerda de quem sai, z para a rua.
import * as THREE from 'three';
import { Montagem } from '../civica/palco.js';
import { cadeira, coluna, em, gambiarra, garrafa, mesa, mesaR } from '../gente/moveis.js';
import { flores, ramo } from '../missoes/boda_sitio.js';
import { col, shade } from '../geo.js';
const { sin, cos, PI, atan2, hypot, max } = Math, BR = '#f4f0e6', PAU = '#a67c4a', PAU2 = '#6b4a30', SAMA = ['#b3261a', '#17181c', '#f0c84a', '#17181c'], FIT = ['#c8391f', '#f0c84a', '#2f8f4a', '#2f6db0', '#f4f0e6'];

export const ARCO = [1.65, -0.15], LIVRO = [1.65, 0.05], ALT_LIVRO = 0.96, BOLO_EM = [-3.0, 2.35], ALT_BOLO = 0.766, VARAO = [-3.42, -0.28], ALT_VARAO = 1.7, ALT_BIOMBO = 1.5, RUMO_CAD = 2.28;
// Os lugares sentados: na cerimónia, à esquerda da passadeira; na festa, encostados ao muro da frente
export const CAD_CER = [[0.3, 1.35], [0.3, 2.15], [-0.35, 1.35], [-0.35, 2.15]], CAD_FES = [[-0.95, 3.22], [-0.3, 3.22], [0.35, 3.22]];
export { ramo };

// ---------- Peças ----------
// Fio com bandeirinhas em bico, de p a q
function bandeiras(a, p, q, n, s = 0) {
  const P = [], dx = q[0] - p[0], dz = q[2] - p[2], l = hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, at = t => [p[0] + dx * t, p[1] + (q[1] - p[1]) * t - sin(PI * t) * 0.2, p[2] + dz * t], uv = [[0.5, 0], [1, 1], [0, 1], [0, 1]]; for (let i = 0; i <= 10; i++) P.push(at(i / 10)); a.tube(P, 0.005, 3, col('#d8d2c2'));
  for (let i = 0; i < n; i++) { const [x, y, z] = at((i + 0.5) / n), c = col(FIT[(i + s) % FIT.length]), w = 0.085, B = [x, y - 0.2, z], D = [x - ux * w, y, z - uz * w], E = [x + ux * w, y, z + uz * w]; a.quad(B, D, E, E, [uz, 0, -ux], uv, c); a.quad(B, E, D, D, [-uz, 0, ux], uv, c); }
}
// Um cabide: a origem é o gancho, por onde se pega
const CABIDE = g => { g.tube([[0, 0, 0], [0.018, -0.02, 0], [0.012, -0.045, 0], [0, -0.06, 0]], 0.0032, 5, col('#9aa1a5')); g.tube([[-0.2, -0.125, 0], [-0.1, -0.078, 0], [0, -0.06, 0], [0.1, -0.078, 0], [0.2, -0.125, 0]], 0.0075, 6, col(PAU)); };
const chato = (g, k, f) => { const m = g.m; g.m = new THREE.Matrix4().makeScale(1, 1, k); f(); g.m = m; };
// A roupa do dia, pendurada: o vestido, o fato e o pano de samakaka. f: cortada para corpo de mulher
export const ROUPA = (k, f) => g => {
  CABIDE(g); if (k === 'vestido') { const c = col(BR), d = shade(BR, 0.9); chato(g, 0.42, () => { g.lathe(0, 0, [[0.27, -1.28], [0.262, -1.12], [0.2, -0.82], [0.14, -0.56], [0.13, -0.5]], 22, c); g.lathe(0, 0, [[0.134, -0.5], [0.136, -0.455]], 22, col('#d9b45a')); g.lathe(0, 0, [[0.13, -0.455], [0.165, -0.3], [0.175, -0.18], [0.14, -0.115], [0.06, -0.085], [0.001, -0.08]], 22, c); }); for (let i = 0; i < 6; i++) { const q = -1 + i * 0.4; g.tube([[q * 0.11, -0.53, 0.055], [q * 0.18, -0.9, 0.088], [q * 0.235, -1.26, 0.11]], 0.006, 4, d); } return; }
  if (k === 'samakaka') { chato(g, 0.4, () => { const H = f ? 1.16 : 0.66, n = f ? 9 : 5; for (let i = 0; i < n; i++) { const y0 = -0.13 - H * (i + 1) / n, y1 = -0.13 - H * i / n, r = y => (f ? 0.17 + max(0, -y - 0.5) * 0.07 : 0.2), c = i % 2 ? '#17181c' : '#b3261a'; g.lathe(0, 0, [[r(y0), y0], [r(y1), y1]], 22, col(c)); for (let j = 0; j < 9; j++) { const q = (j / 9) * 2 * PI + (i % 2) * 0.35, R = r((y0 + y1) / 2) + 0.002, w = 0.021, yy = (y0 + y1) / 2; g.quad([sin(q - w / R) * R, yy, cos(q - w / R) * R], [sin(q) * R, yy - 0.032, cos(q) * R], [sin(q + w / R) * R, yy, cos(q + w / R) * R], [sin(q) * R, yy + 0.032, cos(q) * R], [sin(q), 0, cos(q)], [[0, 0], [1, 0], [1, 1], [0, 1]], col(i % 2 ? '#f0c84a' : '#f4f0e6')); } } g.lathe(0, 0, [[f ? 0.17 : 0.2, -0.13], [0.13, -0.1], [0.06, -0.082], [0.001, -0.08]], 22, col('#b3261a')); }); if (!f) for (const s of [-1, 1]) g.tube([[s * 0.075, -0.76, 0], [s * 0.08, -1.27, 0]], 0.056, 8, col('#202227')); return; }
  const c = f ? BR : '#22304a', d = shade(c, f ? 0.9 : 0.72); for (const s of [-1, 1]) { g.tube([[s * 0.072, -0.7, 0], [s * 0.078, -1.28, 0]], 0.058, 9, shade(c, 0.94)); g.tube([[s * 0.17, -0.135, 0], [s * 0.212, -0.24, 0.004], [s * 0.232, -0.5, 0.016], [s * 0.226, -0.73, 0.03]], 0.046, 8, col(c)); } chato(g, 0.44, () => { g.lathe(0, 0, [[0.198, -0.76], [0.196, -0.62], [0.17, -0.45], [0.186, -0.26], [0.19, -0.15], [0.12, -0.1], [0.06, -0.082], [0.001, -0.08]], 22, col(c)); });
  g.quad([0, -0.43, 0.0795], [0.052, -0.105, 0.064], [-0.052, -0.105, 0.064], [-0.052, -0.105, 0.064], [0, 0.05, 1], [[0, 0], [1, 1], [0, 1], [0, 1]], col('#fdfbf5')); for (const s of [-1, 1]) g.tube([[s * 0.055, -0.1, 0.06], [s * 0.045, -0.25, 0.084], [0, -0.44, 0.086]], 0.012, 5, d); for (const y of [-0.47, -0.56]) g.sphere(0, y, 0.082, 0.0085, 0.0085, 0.005, col('#d9b45a'), null, 6, 4);
};
// A roupa de todos os dias, atirada por cima do biombo
export const VELHA = g => { const c = col('#5b7a9c'), d = shade('#5b7a9c', 0.86); for (const s of [-1, 1]) { g.box(-0.2, -0.34 - (s > 0 ? 0.05 : 0), s * 0.03 - 0.008, 0.2, 0.012, s * 0.03 + 0.008, s > 0 ? c : d, null, true); g.tube([[0.2, -0.02, s * 0.03], [0.245, -0.16, s * 0.036], [0.25, -0.3, s * 0.03]], 0.034, 6, c); } g.tube([[-0.2, 0.006, 0], [0.2, 0.006, 0]], 0.036, 8, c); };
// Um folho do biombo: moldura de pau, pano cru e uma barra de samakaka. De (x0, z0) a (x1, z1)
function folho(a, x0, z0, x1, z1) {
  const l = hypot(x1 - x0, z1 - z0), h = ALT_BIOMBO, t = 0.018; em(a, (x0 + x1) / 2, (z0 + z1) / 2, atan2(z0 - z1, x1 - x0), () => {
    for (const s of [-1, 1]) a.box(s * (l / 2 - t) - t, 0, -t, s * (l / 2 - t) + t, h, t, col(PAU2), null, true); for (const y of [0.1, h - 0.045]) a.box(-l / 2, y, -t, l / 2, y + 0.045, t, col(PAU2), null, true); a.box(-l / 2 + 0.03, 0.14, -0.006, l / 2 - 0.03, h - 0.04, 0.006, col('#e8dcc2'), null, true);
    const n = 6; for (const y of [0.3, 1.16]) for (let i = 0; i < n; i++) { const w = (l - 0.08) / n, x = -l / 2 + 0.04 + i * w; for (const s of [-1, 1]) a.box(x, y, s * 0.0075 - 0.0015, x + w, y + 0.1, s * 0.0075 + 0.0015, col(SAMA[i % 4]), null, true); }
  });
}
const tacho = (a, x, z, y, r, cor, comida) => { a.lathe(x, z, [[0.001, y], [r * 0.72, y], [r, y + r * 0.5], [r * 1.04, y + r * 0.55], [r * 0.94, y + r * 0.5], [0.001, y + r * 0.42]], 18, col(cor)); a.sphere(x, y + r * 0.42, z, r * 0.9, r * 0.2, r * 0.9, col(comida), null, 12, 6); };

// ---------- O quintal ----------
// dia: o varão e o biombo; cer: as cadeiras da cerimónia; fes: a mesa da comida e as cadeiras ao muro. As luzes acendem-se à parte
export class Boda {
  constructor(m, q, { nomes, op = ['vestido', 'fato', 'samakaka'] }) {
    this.m = m; this.q = q; const g = m.g, novo = () => new Montagem(g, q.x, q.y, q.z, q.yaw); this.L = { base: this.base(novo(), nomes), dia: this.dia(novo(), op.length), cer: this.cer(novo()), fes: this.fes(novo()), luz: this.luz(novo()) }; for (const k in this.L) this.L[k].acaba(); this.L.base.mostra(true); this.on = true;
    m.noFim(() => this.tira());
  }
  // Uma das três arrumações de cada vez
  poe(k, luz = false) { if (!this.on) return; for (const c of ['dia', 'cer', 'fes']) this.L[c].mostra(c === k); this.L.luz.mostra(luz); this.acesa = luz; }
  tira() { if (!this.on) return; this.on = this.acesa = false; for (const k in this.L) this.L[k].tira(); }
  base(A, nomes) {
    const a = A.a, [ax, az] = ARCO;
    // A passadeira, do portão ao arco
    for (const [z, d] of [[0.72, 1.45], [2.17, 1.45]]) A.caixa(ax, 0.004, z + d / 2, 1.06, 0.012, d, '#efe8d8'); for (const s of [-1, 1]) for (let k = 0; k < 14; k++) A.caixa(ax + s * 0.47, 0.016, 0.83 + k * 0.207, 0.1, 0.004, 0.2, SAMA[k % 4]);
    // O arco: dois paus, panos caídos dos cantos e flores em cima
    for (const s of [-1, 1]) { A.tubo([[ax + s * 0.72, 0, az], [ax + s * 0.72, 2.34, az]], 0.035, PAU, 7); A.solido(ax + s * 0.72, 0, az, 0.1, 2.2, 0.1); const P = []; for (let k = 0; k <= 8; k++) { const t = k / 8; P.push([ax + s * (0.72 * (1 - t) + 0.01), 2.32 - sin(t * PI) * 0.2, az + 0.02]); } A.tubo(P, 0.034, BR, 6); for (let k = 0; k < 3; k++) A.tubo([[ax + s * (0.7 + k * 0.035), 2.28, az + 0.02], [ax + s * (0.735 + k * 0.03), 1.25, az + 0.04 - (k % 2) * 0.03], [ax + s * (0.71 + k * 0.035), 0.1, az + 0.03]], 0.03, shade(BR, 0.94 + (k % 2) * 0.06), 6); } A.tubo([[ax - 0.8, 2.34, az], [ax + 0.8, 2.34, az]], 0.032, PAU, 7);
    for (const [x, r, n] of [[-0.72, 0.2, 15], [-0.36, 0.14, 9], [0, 0.22, 17], [0.36, 0.14, 9], [0.72, 0.2, 15]]) flores(a, ax + x, 2.38, az + 0.02, r, n, Math.round(x * 3 + 7)); for (const s of [-1, 1]) flores(a, ax + s * 0.74, 0.2, az + 0.06, 0.16, 11, s + 3);
    // A mesa alta do livro
    const [lx, lz] = LIVRO, h = ALT_LIVRO; mesaR(a, lx, lz, 0.28, h - 0.002, BR, PAU2); a.lathe(lx, lz, [[0.25, h - 0.5], [0.285, h - 0.2], [0.282, h - 0.01]], 22, col(BR)); A.solido(lx, 0, lz, 0.42, h, 0.42);
    // A mesa do bolo, com toalha até meio
    const [bx, bz] = BOLO_EM, b = ALT_BOLO; mesaR(a, bx, bz, 0.37, b - 0.002, BR, PAU2); a.lathe(bx, bz, [[0.33, b - 0.44], [0.385, b - 0.18], [0.374, b - 0.008]], 24, col(BR)); for (let k = 0; k < 18; k++) { const q = k / 18 * 2 * PI; a.sphere(bx + sin(q) * 0.376, b - 0.09, bz + cos(q) * 0.376, 0.016, 0.016, 0.016, col(SAMA[k % 4]), null, 5, 4); } A.solido(bx, 0, bz, 0.52, b, 0.52);
    // Paus altos no muro da frente, para os fios das bandeirinhas e das luzes
    for (const [x, z] of [[-3.15, 3.58], [0.86, 3.58]]) A.tubo([[x, 0, z], [x, 2.56, z]], 0.028, PAU, 6); const C1 = [-4.7, 2.42, -0.5], C2 = [-1.65, 2.46, -0.5], C4 = [4.7, 2.42, -0.5], P1 = [-3.15, 2.53, 3.58], P2 = [0.86, 2.53, 3.58]; bandeiras(a, C1, P1, 11, 0); bandeiras(a, P1, C2, 12, 2); bandeiras(a, C2, P2, 13, 1); bandeiras(a, P2, C4, 15, 3);
    // O portão: flores nos pilares e uma faixa com os nomes, virada para a rua
    for (const x of [1.02, 2.98]) { flores(a, x, 2.17, 3.7, 0.17, 12, x > 2 ? 2 : 5); A.tubo([[x, 2.1, 3.7], [x, 2.78, 3.7]], 0.022, PAU, 6); } A.caixa(2, 2.4, 3.712, 1.94, 0.34, 0.016, BR); A.quadro(2, 2.57, 3.7285, 0, 1.94, 0.34, (c, w, k) => { c.fillStyle = BR; c.fillRect(0, 0, w, k); for (let i = 0; i < 40; i++) { c.fillStyle = SAMA[i % 4]; c.fillRect(i * w / 40, 0, w / 40 + 1, k * 0.1); c.fillRect(i * w / 40, k * 0.9, w / 40 + 1, k * 0.1); } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#a3241a'; c.font = `400 ${Math.round(k * 0.5)}px "Lilita One","Arial Black",sans-serif`; c.fillText(nomes, w / 2, k * 0.53, w * 0.92); }, { px: 190 });
    return A;
  }
  // O varão com as peças penduradas (elas são coisas à parte) e o biombo
  dia(A, n) {
    const a = A.a, [vx, vz] = VARAO, w = 0.24 + n * 0.24; for (const s of [-1, 1]) { A.tubo([[vx + s * w, 0.02, vz], [vx + s * w, ALT_VARAO + 0.012, vz]], 0.014, '#8d9296', 8); A.tubo([[vx + s * w, 0.02, vz - 0.2], [vx + s * w, 0.02, vz + 0.2]], 0.014, '#8d9296', 8); } A.tubo([[vx - w - 0.03, ALT_VARAO - 0.012, vz], [vx + w + 0.03, ALT_VARAO - 0.012, vz]], 0.011, '#b9bec2', 8); A.solido(vx - 0.1, 0, vz, w * 2 - 0.22, 1.5, 0.16);
    const P = [[-1.94, 0.1], [-1.44, 0.24], [-0.94, 0.1], [-0.44, 0.24]]; for (let i = 1; i < P.length; i++) folho(a, ...P[i - 1], ...P[i]); A.solido(-1.17, 0, 0.17, 1.44, ALT_BIOMBO, 0.14); return A;
  }
  cer(A) { for (const [x, z] of CAD_CER) { cadeira(A.a, x, z, RUMO_CAD, BR); A.solido(x, 0, z, 0.36, 0.44, 0.36); } return A; }
  fes(A) {
    const a = A.a; for (const [x, z] of CAD_FES) { cadeira(a, x, z, PI, BR); A.solido(x, 0, z, 0.36, 0.44, 0.36); } mesa(a, -1.55, -0.5, 1.75, 0.5, 0.76, BR); a.box(-2.44, 0.42, -0.262, -0.66, 0.765, -0.252, col(BR), null, true); for (let i = 0; i < 16; i++) a.box(-2.44 + i * 0.11125, 0.5, -0.252, -2.44 + (i + 1) * 0.11125, 0.56, -0.248, col(SAMA[i % 4]), null, true); A.solido(-1.55, 0, -0.5, 1.75, 0.78, 0.5);
    for (const [x, r, c, d] of [[-2.2, 0.17, '#3a3f46', '#e9dfc4'], [-1.82, 0.16, '#a5542e', '#c9661f'], [-1.44, 0.16, '#3a3f46', '#5b7a34'], [-1.08, 0.14, '#a5542e', '#8a4f2a']]) tacho(a, x, -0.52, 0.77, r, c, d); for (let i = 0; i < 6; i++) a.lathe(-0.82, -0.44, [[0.001, 0.77 + i * 0.012], [0.1, 0.772 + i * 0.012], [0.105, 0.78 + i * 0.012], [0.001, 0.776 + i * 0.012]], 16, col('#f4f2ec')); for (const [x, c] of [[-0.95, '#d9711f'], [-0.86, '#2f8f4a'], [-1.27, '#b3261a']]) garrafa(a, x, -0.66, 0.77, c);
    em(a, 4.48, 2.25, -PI / 2, () => coluna(a, 0, 0, 0, 1.05)); A.solido(4.48, 0, 2.25, 0.46, 1.05, 0.56); return A;
  }
  luz(A) { const a = A.a, C = x => [x, 2.4, -0.48], P1 = [-3.15, 2.46, 3.58], P2 = [0.86, 2.46, 3.58]; for (const [p, q] of [[C(-4.2), P1], [P1, C(-0.9)], [C(-0.9), P2], [P2, C(2.6)], [C(2.6), [4.9, 2.2, 3.5]]]) gambiarra(a, A.n, [p, q]); return A; }
}
