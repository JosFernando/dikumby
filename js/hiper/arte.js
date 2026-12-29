// Desenhos dos hipermercados: a fruta em relevo do totem e os cartazes das montras.
import { col, shade } from '../geo.js';
import { fmtKz } from '../util.js';
const { PI } = Math, LISO = [9, 1, 1, 0.3];

// Três frutas de volume achatado: manga, abacaxi e tomate
export function fruta(g, x, y, z, k, r) {
  if (k === 0) { g.sphere(x, y, z, r * 0.82, r, 0.05, col('#f0a02c'), LISO, 14, 8); g.sphere(x + r * 0.2, y + r * 0.24, z, r * 0.62, r * 0.6, 0.065, col('#e0602a'), LISO, 12, 7); g.box(x - 0.03, y + r * 0.95, z - 0.03, x + 0.03, y + r * 1.25, z + 0.03, col('#5b3a22'), LISO, true); }
  else if (k === 1) { g.sphere(x, y - r * 0.1, z, r * 0.66, r * 0.9, 0.05, col('#e0a530'), LISO, 14, 8); for (let i = -2; i <= 2; i++) { const a = i * 0.38; g.quad([x - 0.05, y + r * 0.7, z + 0.03], [x + 0.05, y + r * 0.7, z + 0.03], [x + Math.sin(a) * r * 0.9, y + r * 0.7 + Math.cos(a) * r * 0.75, z + 0.03], [x + Math.sin(a) * r * 0.9, y + r * 0.7 + Math.cos(a) * r * 0.75, z + 0.03], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], shade('#4f9a35', 0.9), LISO); g.quad([x + 0.05, y + r * 0.7, z - 0.03], [x - 0.05, y + r * 0.7, z - 0.03], [x + Math.sin(a) * r * 0.9, y + r * 0.7 + Math.cos(a) * r * 0.75, z - 0.03], [x + Math.sin(a) * r * 0.9, y + r * 0.7 + Math.cos(a) * r * 0.75, z - 0.03], [0, 0, -1], [[0, 0], [1, 0], [1, 1], [0, 1]], shade('#4f9a35', 0.9), LISO); } }
  else { g.sphere(x, y, z, r * 0.95, r * 0.86, 0.05, col('#d8321f'), LISO, 14, 8); for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5; g.box(x + Math.cos(a) * r * 0.2 - 0.07, y + r * 0.72 + Math.sin(a) * 0.05, z - 0.06, x + Math.cos(a) * r * 0.2 + 0.07, y + r * 0.84 + Math.sin(a) * 0.05, z + 0.06, col('#3f7a35'), LISO, true); } }
}

// ---------- A folha dos letreiros: 1024 × 1024, dois nomes, o slogan e oito cartazes ----------
// Cada pedaço em [x, y, w, h] sobre a folha
export const PEDACO = { nome: i => [0, i * 128, 1024, 128], slogan: i => [0, 256 + i * 64, 1024, 64], cartaz: (i, k) => [k * 256, 384 + i * 256, 256, 256], totem: i => [i * 512, 896, 512, 128] };
const T = (c, t, x, y, px, cor, max, f = '"Arial Narrow",Arial,sans-serif', p = 800) => { c.fillStyle = cor; c.font = `${p} ${px}px ${f}`; c.fillText(t, x, y, max); };
const bola = (c, x, y, a, b, cor, luz = 'rgba(255,255,255,.35)') => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); c.fillStyle = luz; c.beginPath(); c.ellipse(x - a * 0.32, y - b * 0.36, a * 0.28, b * 0.2, -0.5, 0, 7); c.fill(); };
// O desenho de cada cartaz, num quadrado de 256
const DES = [
  { t: 'FRUTA FRESCA', s: 'Da horta para a tua mesa', f: ['#f7e6b8', '#f0b429'], d(c) { for (const [x, y, a, b, k] of [[70, 178, 38, 46, '#e8932a'], [186, 180, 40, 36, '#d8321f'], [128, 150, 34, 44, '#e0a530'], [112, 200, 30, 26, '#7fae3a'], [156, 204, 28, 24, '#c8391f']]) bola(c, x, y, a, b, k); c.strokeStyle = '#3f7a35'; c.lineWidth = 7; c.lineCap = 'round'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(128, 112); c.quadraticCurveTo(128 + i * 12, 92, 128 + i * 22, 84 + Math.abs(i) * 5); c.stroke(); } } },
  { t: 'PEIXE DO DIA', s: 'Chegou hoje de manhã', f: ['#d5ecf3', '#4a9fc0'], d(c) { for (const [x, y, k, e] of [[128, 136, '#6f8c9a', 1], [118, 184, '#c8553a', 0.9]]) { c.save(); c.translate(x, y); c.scale(e, e); c.fillStyle = k; c.beginPath(); c.moveTo(-84, 0); c.quadraticCurveTo(-20, -40, 56, -4); c.lineTo(88, -26); c.lineTo(80, 0); c.lineTo(88, 26); c.lineTo(56, 4); c.quadraticCurveTo(-20, 40, -84, 0); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-56, -6, 7, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(-57, -6, 3.4, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-34 + i * 20, 0, 13, -1, 1); c.stroke(); } c.restore(); } } },
  { t: 'PÃO QUENTE', s: 'De hora a hora', f: ['#f6dfb6', '#c9843a'], d(c) { for (const [x, y, a] of [[92, 160, -0.35], [140, 176, -0.35], [176, 148, -0.35]]) { c.save(); c.translate(x, y); c.rotate(a); bola(c, 0, 0, 62, 24, '#b8702c', 'rgba(255,240,200,.35)'); c.strokeStyle = '#f0d090'; c.lineWidth = 6; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 28 - 8, 12); c.lineTo(i * 28 + 8, -12); c.stroke(); } c.restore(); } c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 5; for (const x of [98, 128, 158]) { c.beginPath(); c.moveTo(x, 118); c.bezierCurveTo(x - 14, 106, x + 14, 96, x, 82); c.stroke(); } } },
  { t: 'TUDO PARA A CASA', s: 'Levas hoje, arrumas hoje', f: ['#e6dff2', '#7a5aa8'], d(c) { c.fillStyle = '#e8453c'; c.beginPath(); c.moveTo(128, 82); c.lineTo(212, 142); c.lineTo(44, 142); c.fill(); c.fillStyle = '#fff6e4'; c.fillRect(64, 142, 128, 74); c.fillStyle = '#4a3020'; c.fillRect(112, 162, 32, 54); c.fillStyle = '#5fb0d8'; c.fillRect(74, 158, 26, 26); c.fillRect(156, 158, 26, 26); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(74, 158, 26, 26); c.strokeRect(156, 158, 26, 26); } },
];
// O distintivo: um cesto de quitanda (Kitanda) ou o sol a sair da bruma (Cacimbo)
export function distintivo(c, x, y, r, H) {
  c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = H.cor2; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.fillStyle = H.cor; c.beginPath(); c.arc(0, 0, 0.86, 0, 7); c.fill(); c.beginPath(); c.arc(0, 0, 0.84, 0, 7); c.clip();
  if (H.semente === 1) { for (const [a, b, q, k] of [[-0.3, -0.16, 0.24, '#e8932a'], [0.28, -0.18, 0.25, '#d8321f'], [0, -0.32, 0.25, '#f6c21c']]) { c.fillStyle = k; c.beginPath(); c.arc(a, b, q, 0, 7); c.fill(); } c.fillStyle = '#f7f1e3'; c.beginPath(); c.moveTo(-0.66, 0); c.lineTo(0.66, 0); c.lineTo(0.44, 0.6); c.lineTo(-0.44, 0.6); c.fill(); c.strokeStyle = H.cor; c.lineWidth = 0.07; for (const h of [0.2, 0.4]) { c.beginPath(); c.moveTo(-0.6, h); c.lineTo(0.6, h); c.stroke(); } for (const a of [-0.3, 0, 0.3]) { c.beginPath(); c.moveTo(a, 0); c.lineTo(a * 0.8, 0.6); c.stroke(); } }
  else { c.fillStyle = H.cor2; c.beginPath(); c.arc(0, 0.1, 0.4, 0, 7); c.fill(); c.strokeStyle = H.cor2; c.lineWidth = 0.08; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = PI + i * PI / 6; c.beginPath(); c.moveTo(Math.cos(a) * 0.52, 0.1 + Math.sin(a) * 0.52); c.lineTo(Math.cos(a) * 0.7, 0.1 + Math.sin(a) * 0.7); c.stroke(); } c.strokeStyle = '#eaf4f6'; c.lineWidth = 0.13; for (const [h, a, b] of [[0.16, -0.8, 0.5], [0.4, -0.5, 0.8], [0.63, -0.7, 0.3]]) { c.beginPath(); c.moveTo(a, h); c.lineTo(b, h); c.stroke(); } }
  c.restore();
}
// Um dos quatro cartazes, num quadrado de 256
export const cartaz = (H, k) => (c, w, h) => { const D = DES[k], f = c.createLinearGradient(0, 0, 0, h); c.textAlign = 'center'; c.textBaseline = 'middle'; f.addColorStop(0, D.f[0]); f.addColorStop(1, D.f[1]); c.fillStyle = f; c.fillRect(0, 0, w, h); c.save(); D.d(c); c.restore(); c.fillStyle = H.cor; c.fillRect(0, 0, w, 50); T(c, D.t, w / 2, 27, 34, '#ffffff', w - 16); c.fillStyle = H.cor2; c.fillRect(0, h - 26, w, 26); T(c, D.s, w / 2, h - 12, 19, '#1c1410', w - 14); };
export function folha(c, L) {
  c.textAlign = 'center'; c.textBaseline = 'middle'; L.forEach((H, i) => {
    let [x, y, w, h] = PEDACO.nome(i); c.fillStyle = H.cor; c.fillRect(x, y, w, h); distintivo(c, x + 74, y + h / 2, 56, H); c.textAlign = 'left'; T(c, H.nome, x + 150, y + h * 0.55, 112, '#ffffff', w - 176, '"Lilita One","Arial Black",sans-serif', 400); c.textAlign = 'center';
    [x, y, w, h] = PEDACO.slogan(i); c.fillStyle = H.cor2; c.fillRect(x, y, w, h); T(c, H.slogan, x + w / 2, y + h * 0.55, 44, '#1c1410', w - 60);
    [x, y, w, h] = PEDACO.totem(i); c.fillStyle = H.cor; c.fillRect(x, y, w, h); T(c, H.nome.split(' ')[0].toUpperCase(), x + w / 2, y + 26, 40, H.cor2, w - 30); T(c, H.nome.split(' ').slice(1).join(' '), x + w / 2, y + 84, 84, '#ffffff', w - 30, '"Lilita One","Arial Black",sans-serif', 400);
    DES.forEach((D, k) => { const [x, y, w, h] = PEDACO.cartaz(i, k); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); cartaz(H, k)(c, w, h); c.restore(); });
  });
}
// Papel de promoção pendurado do tecto
export const promo = (H, nome, de, por) => (c, W, Q) => { c.fillStyle = H.cor2; c.fillRect(0, 0, W, Q); c.fillStyle = '#c8241c'; c.fillRect(0, 0, W, Q * 0.3); c.textAlign = 'center'; c.textBaseline = 'middle'; T(c, 'PROMOÇÃO DO DIA', W / 2, Q * 0.16, Q * 0.17, '#fff', W * 0.92); T(c, nome, W / 2, Q * 0.44, Q * 0.15, '#1c1410', W * 0.9); T(c, fmtKz(por), W / 2, Q * 0.69, Q * 0.3, '#c8241c', W * 0.9); T(c, 'em vez de ' + fmtKz(de), W / 2, Q * 0.91, Q * 0.1, '#4a3020', W * 0.9, undefined, 600); };
