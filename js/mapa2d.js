// O mapa de Luanda em papel claro: terra, água, casas, ruas, símbolos e o traço da rota.
// Serve o minimapa, o mapa grande e a escolha da banda; ninguém mais desenha mapas.
import { SEA, OX, OZ, LADO, N, CELL, GRELHAS, LARGOS, plano } from './mapa.js';
import { FIO } from './linha/traco.js';
import { clamp, lerp } from './util.js';

export const LETRA = '"Saira Condensed","Arial Narrow",Arial';
const MAR = [158, 211, 230], FUNDO = [112, 180, 209], AREIA = [247, 235, 194], TERRA = [237, 229, 210], BAIRRO = [231, 224, 208], BARRO = [235, 216, 189], LARGO = [222, 219, 211];
export const COR = { mar: '#70b4d1', casa: '#cdbea6', rota: '#1660e0', texto: '#3a2a20', claro: 'rgba(255,252,245,.94)' };
// Cor de cada tipo de quarteirão; os outros ficam da cor do bairro
const QUADRA = [[/parque|mausoleu|independencia|heroinas|ginga|vivendas|miramar|condominio/, '#c4dfae'], [/mercado|hoji|saopaulo|congolenses/, '#ffd69a'], [/campo|coqueiros|cidadela/, '#a9d38f'], [/musseque/, '#ebcfae'], [/porto|industria|armazens|cervejeira/, '#d3d4d8']];

// ---------- A folha inteira, feita uma vez ao abrir o jogo ----------
export function folhaBase(city, S) {
  const K = S / LADO, c = tela(S, S), g = c.getContext('2d'), P = 512, q = LADO / P, t = tela(P, P), tg = t.getContext('2d'), im = tg.createImageData(P, P), D = im.data;
  for (let j = 0, k = 0; j < P; j++) for (let i = 0; i < P; i++, k += 4) {
    const x = OX + (i + 0.5) * q, z = OZ + (j + 0.5) * q, p = plano(x, z); let a; if (p) a = p.s === 'dirt' ? BARRO : p.g ? BAIRRO : LARGO; else if (city.surface(x, z) === 'sand') a = AREIA; else { const s = clamp((city.height(x, z) - city.height(x - 7, z - 7)) * 2.2, -15, 9); a = [TERRA[0] + s, TERRA[1] + s, TERRA[2] + s]; } D[k] = a[0]; D[k + 1] = a[1]; D[k + 2] = a[2]; D[k + 3] = 255;
  }
  tg.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(t, 0, 0, S, S);
  // A água tem de ter a borda nítida: lê-se a altura ponto a ponto, com meio ponto de transição
  { const m = tela(S, S), mg = m.getContext('2d'), w = mg.createImageData(S, S), W = w.data, H = city.H, V = N + 1, f = LADO / S / CELL; for (let j = 0, k = 0; j < S; j++) { const v = Math.min(N - 0.001, (j + 0.5) * f), J = v | 0, b = v - J; for (let i = 0; i < S; i++, k += 4) { const u = Math.min(N - 0.001, (i + 0.5) * f), I = u | 0, a = u - I, n = J * V + I, h0 = H[n] + (H[n + 1] - H[n]) * a, h1 = H[n + V] + (H[n + V + 1] - H[n + V]) * a, h = SEA - (h0 + (h1 - h0) * b); if (h < -0.25) continue; const d = h > 9 ? 1 : h > 0 ? h / 9 : 0; W[k] = MAR[0] + (FUNDO[0] - MAR[0]) * d; W[k + 1] = MAR[1] + (FUNDO[1] - MAR[1]) * d; W[k + 2] = MAR[2] + (FUNDO[2] - MAR[2]) * d; W[k + 3] = h > 0.25 ? 255 : (h + 0.25) * 510; } } mg.putImageData(w, 0, 0); g.drawImage(m, 0, 0); m.width = m.height = 1; }
  g.save(); g.scale(K, K); g.translate(-OX, -OZ);
  // Os planos à beira da água (centro e cais) tapam-na até ao muro
  for (const p of ORLA()) { g.fillStyle = rgb(p.g ? BAIRRO : LARGO); g.fillRect(p.x0, p.z0, p.x1 - p.x0, p.z1 - p.z0); }
  for (const D of GRELHAS) for (let j = 0; j < D.z.length - 1; j++) for (let i = 0; i < D.x.length - 1; i++) { const k = D.tipos[j][i], q = QUADRA.find(q => q[0].test(k)); if (q) { g.fillStyle = q[1]; g.fillRect(D.x[i] + D.hx[i], D.z[j] + D.hz[j], D.x[i + 1] - D.hx[i + 1] - D.x[i] - D.hx[i], D.z[j + 1] - D.hz[j + 1] - D.z[j] - D.hz[j]); } }
  { const [x0, z0, x1, z1] = LARGOS.aeroporto.r; g.fillStyle = '#c3c6cc'; g.fillRect(x0, z0, x1 - x0, z1 - z0); for (const [a, b, w, d, k] of city.pista || []) { g.fillStyle = k; g.fillRect(a, b, w, d); } const e = LARGOS.estadio.r; g.fillStyle = '#a9d38f'; g.fillRect(e[0] + 40, e[1] + 25, e[2] - e[0] - 70, e[3] - e[1] - 50); }
  casas(g, city); ruas(g, city); g.restore(); return c;
}
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, rgb = a => `rgb(${a.map(Math.round).join()})`;
const ORLA = () => GRELHAS.filter(g => g.id === 'centro').map(g => ({ g, x0: g.x[0] - g.folga[0], z0: g.z[0] - g.folga[1], x1: g.x[g.x.length - 1] + g.folga[2], z1: g.z[g.z.length - 1] + g.folga[3] })).concat([{ x0: LARGOS.cais.r[0], z0: LARGOS.cais.r[1], x1: LARGOS.cais.r[2], z1: LARGOS.cais.r[3] }]);

// ---------- Casas e ruas a traço, em metros; J = janela {x0, z0, x1, z1} ou nada para tudo ----------
export function casas(g, city, J) {
  let n = 0; const cheio = () => { if (++n % 400 === 0) { g.fill(); g.beginPath(); } }; g.fillStyle = COR.casa; const f = (x, z, r) => !J || (x + r > J.x0 && x - r < J.x1 && z + r > J.z0 && z - r < J.z1); g.beginPath();
  for (const b of city.boxes) { const w = b[3] - b[0], d = b[5] - b[2]; if (b[4] - b[1] > 2.5 && w > 3 && w < 200 && f(b[0] + w / 2, b[2] + d / 2, (w > d ? w : d) / 2)) { g.rect(b[0], b[2], w, d); cheio(); } }
  for (const b of city.obbs) { if (!f(b[0], b[1], b[2] + b[3])) continue; const c = Math.cos(b[6]), s = Math.sin(b[6]), ax = c * b[2], az = -s * b[2], bx = s * b[3], bz = c * b[3]; g.moveTo(b[0] - ax - bx, b[1] - az - bz); g.lineTo(b[0] + ax - bx, b[1] + az - bz); g.lineTo(b[0] + ax + bx, b[1] + az + bz); g.lineTo(b[0] - ax + bx, b[1] - az + bz); g.closePath(); cheio(); }
  g.fill();
}
// Primeiro todas as bordas, depois todos os miolos, para os cruzamentos ficarem abertos; as grandes por cima das pequenas
const VIA = e => (e.ln > 2 ? 3 : e.main ? 2 : e.dirt ? 0 : 1), BORDA = ['#c49b70', '#b5a48b', '#c98f22', '#bd6a1c'], MIOLO = ['#f8e6ca', '#ffffff', '#ffdb78', '#ffb258'], LARG = [12, 13, 19, 26];
// A linha do comboio: risco escuro com travessas claras, por baixo das ruas
function linha(g, J, minimo) { const w = Math.max(5, minimo * 0.8), faz = () => { g.beginPath(); let on = false; for (const [x, , z] of FIO) { const d = !J || (x > J.x0 - 9 && x < J.x1 + 9 && z > J.z0 - 9 && z < J.z1 + 9); if (d) on ? g.lineTo(x, z) : g.moveTo(x, z); on = d; } g.stroke(); }; g.lineCap = 'butt'; g.lineJoin = 'round'; g.strokeStyle = '#4a4038'; g.lineWidth = w; faz(); g.setLineDash?.([w * 1.5, w * 1.5]); g.strokeStyle = '#f7f1e3'; g.lineWidth = w * 0.52; faz(); g.setLineDash?.([]); }
// O autódromo: uma fita de alcatrão com borda clara, fechada
function pista(g, city, J, minimo) { const L = city.autodromo?.L; if (!L || J && (J.x1 < 1370 || J.x0 > 1584 || J.z1 < 126 || J.z0 > 618)) return; const w = Math.max(15, minimo); g.lineJoin = 'round'; g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.strokeStyle = '#ffffff'; g.lineWidth = w + 5; g.stroke(); g.strokeStyle = '#6d6a6b'; g.lineWidth = w; g.stroke(); }
export function ruas(g, city, J, minimo = 0, de = 0) {
  linha(g, J, minimo); pista(g, city, J, minimo);
  g.lineCap = g.lineJoin = 'round'; const L = [[], [], [], []]; for (const e of city.edges) { const b = e.cxm ||= caixa(e); if (!J || (b[2] > J.x0 && b[0] < J.x1 && b[3] > J.z0 && b[1] < J.z1)) L[VIA(e)].push(e); }
  for (const miolo of [0, 1]) for (let n = de; n < 4; n++) { if (!L[n].length) continue; const w = Math.max(LARG[n], minimo * (0.7 + n * 0.3)), b = Math.max(1.6, minimo * 0.24); g.strokeStyle = (miolo ? MIOLO : BORDA)[n]; g.lineWidth = miolo ? w - b * 2 : w; g.beginPath(); for (const e of L[n]) { const P = e.pts; g.moveTo(P[0][0], P[0][2]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][2]); } g.stroke(); }
}
const caixa = e => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of e.pts) { a = Math.min(a, p[0]); b = Math.min(b, p[2]); c = Math.max(c, p[0]); d = Math.max(d, p[2]); } return [a - 14, b - 14, c + 14, d + 14]; };

// Pedaço à volta de quem joga, ao pormenor: só se refaz quando se anda umas dezenas de metros
export class Pedaco {
  constructor(city, lado = 1024) { this.c = city; this.px = lado; this.L = 0; this.x = this.z = 1e9; this.k = 0; }
  // Garante que há mapa num círculo de raio r (metros) à volta de (x, z)
  em(x, z, r) {
    const d = Math.max(Math.abs(x - this.x), Math.abs(z - this.z)); if (this.L && d + r <= this.L / 2 && this.L < r * 4.2) return this; const cv = this.cv ||= tela(this.px, this.px), g = cv.getContext('2d'), L = this.L = r * 2 + 110, k = this.k = this.px / L, X = this.x = x, Z = this.z = z, J = this.J = { x0: X - L / 2, z0: Z - L / 2, x1: X + L / 2, z1: Z + L / 2 };
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = COR.mar; g.fillRect(0, 0, this.px, this.px); g.setTransform(k, 0, 0, k, -J.x0 * k, -J.z0 * k); recorta(g, this.c, J); casas(g, this.c, J); ruas(g, this.c, J); return this;
  }
  desenha(g) { g.drawImage(this.cv, this.J.x0, this.J.z0, this.L, this.L); }
}
// Passa para g a parte da folha inteira que cai na janela J
export function recorta(g, city, J) { const K = city.mapK, x0 = clamp(J.x0, OX, OX + LADO - 1), z0 = clamp(J.z0, OZ, OZ + LADO - 1), x1 = clamp(J.x1, x0 + 0.5, OX + LADO), z1 = clamp(J.z1, z0 + 0.5, OZ + LADO); g.imageSmoothingQuality = 'high'; g.drawImage(city.map, (x0 - OX) * K, (z0 - OZ) * K, (x1 - x0) * K, (z1 - z0) * K, x0, z0, x1 - x0, z1 - z0); }

// ---------- O caminho: da cor das setas (js/rumo.js), com borda branca, que se vê em cima de qualquer rua ----------
export function rota(g, pts, k, larg = 6, cor = COR.rota) { if (!(pts?.length > 1)) return; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.strokeStyle = '#fff'; g.lineWidth = (larg + 4) / k; g.stroke(); g.strokeStyle = cor; g.lineWidth = larg / k; g.stroke(); }

// ---------- Símbolos: quadro de 24 por 24, cheios ----------
const SIMB = {
  sol: ['M4.500 16a7.500 7.500 0 0 1 15 0z', 'M11 2.500h2v4h-2zM4.300 6.100l1.400-1.400 2.700 2.700L7 8.800zM19.700 6.100l-1.400-1.400-2.700 2.700L17 8.800zM2 18h20v2.200H2z'],
  raio: ['M13.500 2 5 13.500h5.500L9 22l10-12.500h-6z'], malta: ['M8 11.200a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600zM1.500 19.500c0-4.200 2.600-6.500 6.500-6.500s6.500 2.300 6.500 6.500z', 'M16.500 11.200a3 3 0 1 0-1.800-5.400 5.200 5.200 0 0 1 0 4.900c.5.300 1.100.5 1.800.5zM16.500 19.500h6c0-4.200-2.400-6.500-6-6.500-.6 0-1.200.1-1.700.2 1.200 1.500 1.700 3.700 1.700 6.300z'],
  casa: ['M12 3 2 11.500l1.500 1.700 1.700-1.400V20.500h5V15h3.600v5.500h5v-8.700l1.700 1.400 1.500-1.700z'], chave: ['M15 2.500a6.300 6.300 0 0 0-6 8.200l-6.500 6.500V21.500h4.600V19h2.500v-2.500H12l1.300-1.300A6.300 6.300 0 1 0 15 2.500zm1.700 3.200a1.900 1.900 0 1 1 0 3.800 1.900 1.900 0 0 1 0-3.800z'],
  saco: ['M7 8V7a5 5 0 0 1 10 0v1h3.200l-1.200 13H5L3.800 8zm2.200 0h5.600V7a2.800 2.800 0 0 0-5.600 0z'], ferramenta: ['M21 7a5.800 5.800 0 0 1-7.600 6.600l-6.200 6.200a2.500 2.500 0 0 1-3.500-3.500l6.300-6.100A5.800 5.800 0 0 1 17.200 3L13.600 6.600l.7 3.100 3.100.7z'],
  carro: ['M6 5h12l2.300 5.700V19h-3.400v-2H7.100v2H3.700v-8.300zm1.400 2.200L6.100 10.500h11.800l-1.300-3.300zM7 15.300a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zm10 0a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z'], etiqueta: ['M3 3h9.500l9 9-9.500 9.500-9-9zM7.500 9.200a1.700 1.700 0 1 0 0-3.400 1.700 1.700 0 0 0 0 3.400z'],
  volante: ['M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zm0 2.700a6.800 6.800 0 0 1 6.400 4.600H5.600A6.800 6.800 0 0 1 12 5.200zM5.200 12.400l4.200.6 1.100 5.600a6.800 6.800 0 0 1-5.300-6.200zm8.300 6.200 1.100-5.600 4.200-.6a6.800 6.800 0 0 1-5.300 6.200z'], reboque: ['M3 16V8.500h4L9.500 13H13V4.500l7 3-1 2-3.700-1.500V13H21v3.500h-1.300a2.500 2.500 0 0 1-5 0H9.300a2.500 2.500 0 0 1-5 0H3z'],
  mota: ['M5.800 19.500a4.300 4.300 0 1 0 0-8.600 4.300 4.300 0 0 0 0 8.600zm0-2.400a1.900 1.900 0 1 1 0-3.800 1.900 1.900 0 0 1 0 3.800zM18.200 19.500a4.300 4.300 0 1 0 0-8.600 4.300 4.300 0 0 0 0 8.600zm0-2.400a1.900 1.900 0 1 1 0-3.800 1.900 1.900 0 0 1 0 3.800z', 'M6 8.500h6l2-1L13 5.200h-2.300V3h4l3.700 9-2 .8-1.200-2.700-3 5.400H9.500L8.700 11H6z'], van: ['M2.500 6h13l6 5.800V18h-2.300a2.500 2.500 0 0 1-5 0H9.300a2.500 2.500 0 0 1-5 0H2.500zm2.200 2.200v3.300h3.800V8.200zm6 0v3.300h6.500l-3.300-3.300z'],
  aviao: ['M12 1.800c1 0 1.700 1 1.700 2.700V9l7.800 4.700v2.200l-7.800-2.500v4.300l2.300 1.700v1.900L12 20.100l-4 1.200v-1.900l2.300-1.700v-4.300l-7.800 2.500v-2.200L10.300 9V4.500c0-1.700.7-2.700 1.700-2.700z'], barco: ['M11 2.500V12H5zM13 5l5.500 7H13zM2.500 14h19l-2.700 6h-13.600z'], nota: ['M9 4.500 19.500 2v14a3.200 3.200 0 1 1-2.300-3.100V7l-5.900 1.400v9.800A3.200 3.200 0 1 1 9 15.100z'],
  arma: ['M2.500 6.200h18.300c.700 0 1.200.500 1.200 1.200v3.800h-8.700l-1 2.500c-.300.800-1 1.300-1.900 1.300H9.300l-1.300 5H3.200l1.700-7.400c-1.500-.400-2.400-1.500-2.400-3z'],
  cromo: ['M5 2.300h14v19.400H5zm2.200 2.200v9.700h9.600V4.500zm1.300 12v2h7v-2z'], alvo: ['M12 2.800a9.200 9.200 0 1 0 0 18.400 9.200 9.200 0 0 0 0-18.400zm0 2.700a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zm0 3.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'], escudo: ['M12 2.300 20.500 5v6.500c0 5.200-3.600 8.600-8.500 10.200-4.900-1.600-8.500-5-8.500-10.200V5z'], urna: ['M9 2.500h6.500l1 6.500h-8.500zM3 10.500h18V21H3zM7 13v2h10v-2z'], bandeira: ['M4.500 2.500h2.400v19H4.500zM8.300 3.800h12l-3.200 4.400 3.200 4.400h-12z'],
  jornal: ['M2.500 4.500h15v13.700c0 .5.100.9.300 1.300H4.500a2 2 0 0 1-2-2zM19 8h2.500v9.500a1.300 1.300 0 0 1-2.500 0zM5 7.300v3.700h10V7.300zm0 5.700v1.600h10V13zm0 3.300v1.600h6.500v-1.600z'], coracao: ['M12 21 4 13.200C1.500 10.700 1.700 7 4.200 5.200 6.700 3.500 10 4.200 12 7c2-2.800 5.300-3.500 7.800-1.800 2.500 1.800 2.700 5.500.2 8z'], estrela: ['M12 2l3.100 6.400 7 .9-5.100 4.900 1.300 7L12 17.800l-6.300 3.400 1.300-7L1.900 9.300l7-.9z'],
  prato: ['M5.500 2h1.600v6h1.400V2h1.600v7.200a2.600 2.600 0 0 1-1.500 2.300V22H7V11.500a2.600 2.600 0 0 1-1.500-2.300zM15 2c2.700 1.200 3.800 4.300 3.800 8.500V14h-1.600v8H15z'], bola: ['M12 2.800a9.200 9.200 0 1 0 0 18.400 9.200 9.200 0 0 0 0-18.400zm0 5.300 4 2.900-1.500 4.700h-5L8 11z'], banca: ['M3.500 3.500h17L22 9a3.300 3.300 0 0 1-3.500 2.700A3.500 3.500 0 0 1 12 11a3.500 3.500 0 0 1-6.500.7A3.300 3.300 0 0 1 2 9zM4 13.500h2.300V18h11.400v-4.500H20V21H4z'],
  monumento: ['M12 2 21.500 7.300V9h-19V7.300zM4.800 10.500h2.700v6.300H4.800zM10.600 10.500h2.800v6.300h-2.800zM16.500 10.500h2.700v6.300h-2.700zM2.500 18.300h19V21h-19z'], palmeira: ['M10.900 22c.6-4 .6-7 .3-10C8 10.500 5.300 11.300 3.200 14c0-4.200 2.500-6.300 6-5.900C7.400 6.200 5.200 5.800 2.800 6.800c2.500-3.700 6.700-3.700 9-.6 1.900-3.500 5.600-4 9-1.300-2.900-.3-5 .8-6.200 2.900 3.700-.7 6.200 1.400 6.700 5.400-2.100-2-4.700-2.800-7.600-1.500.4 3.600.4 6.800 0 10.300z'], cruz: ['M9.200 3h5.600v6.200H21v5.600h-6.200V21H9.200v-6.200H3V9.200h6.200z'], pessoa: ['M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-5 3.200-8 8-8s8 3 8 8z'], porto: ['M11 7.700a3 3 0 1 1 2 0V10h3.500v2H13v6.700c2.700-.4 4.700-2 5.300-4.200l-1.800.5 3-4.500 2 5-1.500-.6c-1 3.900-4.100 6.100-8 6.100s-7-2.200-8-6.100l-1.500.6 2-5 3 4.500-1.800-.5c.6 2.200 2.600 3.800 5.300 4.200V12H7.500v-2H11z'], olho: ['M12 5C6.500 5 3 9 1.500 12 3 15 6.500 19 12 19s9-4 10.500-7C21 9 17.500 5 12 5zm0 3.200a3.800 3.800 0 1 1 0 7.600 3.800 3.800 0 0 1 0-7.600z'],
};
const CAM = {}, caminhos = n => (CAM[n] ??= typeof Path2D === 'undefined' ? [] : SIMB[n].map(d => new Path2D(d)));
const CLARA = {}, clara = c => (CLARA[c] ??= (() => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(c); return m ? parseInt(m[1], 16) * 0.3 + parseInt(m[2], 16) * 0.59 + parseInt(m[3], 16) * 0.11 > 150 : false; })());
export const temSimbolo = n => !!SIMB[n];
// Um símbolo solto, do tamanho t, centrado em (x, y)
export function simbolo(g, n, x, y, t, cor) { if (!SIMB[n]) return; g.save(); g.translate(x - t / 2, y - t / 2); g.scale(t / 24, t / 24); g.fillStyle = cor; for (const p of caminhos(n)) g.fill(p, 'evenodd'); g.restore(); }
// Chapa redonda com borda branca. alvo: em gota, com o bico no sítio exacto (para o que se procura agora)
export function chapa(g, x, y, { s = 1, cor = '#f0652f', simb, letra = '', alvo } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(30,24,18,.28)'; g.beginPath(); if (alvo) g.ellipse(0, 0, 6, 2.6, 0, 0, 7); else g.arc(0, 1.500, 11.500, 0, 7); g.fill(); if (alvo) g.translate(0, -18);
  g.fillStyle = '#fff'; g.beginPath(); if (alvo) { g.moveTo(0, 18.500); g.quadraticCurveTo(-3, 11, -8.500, 7.500); g.arc(0, 0, 11.500, 2.42, 0.72); g.quadraticCurveTo(3, 11, 0, 18.500); } else g.arc(0, 0, 11, 0, 7); g.fill(); g.fillStyle = cor; g.beginPath(); g.arc(0, 0, 9.200, 0, 7); g.fill();
  const t = clara(cor) ? '#231811' : '#fff'; if (SIMB[simb]) simbolo(g, simb, 0, 0, 13, t); else if (letra) { g.fillStyle = t; g.font = `800 ${letra.length > 1 ? 10 : 13}px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letra, 0, 0.8); } g.restore();
}
// Quem joga: seta vermelha de borda branca, a apontar para onde olha
export function seta(g, x, y, a, s = 1, cor = '#d42a1c') { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = cor; g.strokeStyle = '#fff'; g.lineWidth = 3.200; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -12.500); g.lineTo(8.600, 9.600); g.lineTo(0, 4.800); g.lineTo(-8.600, 9.600); g.closePath(); g.stroke(); g.fill(); g.restore(); }
export function escrito(g, t, x, y, cor = COR.texto, borda = COR.claro, l = 4) { g.lineWidth = l; g.lineJoin = 'round'; g.strokeStyle = borda; g.strokeText(t, x, y); g.fillStyle = cor; g.fillText(t, x, y); }

// ---------- Que símbolo e que família tem cada marca ----------
const POR_LETRA = { M: 'sol', L: 'raio', B: 'malta', O: 'ferramenta', K: 'mota', V: 'aviao', C: 'carro', T: 'etiqueta', E: 'volante', A: 'reboque', S: 'escudo', Lj: 'saco', H: 'aviao', F: 'olho', '♪': 'nota', '✓': 'urna', '★': 'estrela', '♥': 'coracao', '⚑': 'bandeira' };
const POR_ID = [[/^casa:/, q => (q.letra === 'K' ? 'casa' : 'chave')], [/^tr:cais/, 'barco'], [/^tr:praca/, 'mota'], [/^tr:voos/, 'aviao'], [/^savana/, 'alvo'], [/^comicio:|^banca/, 'bandeira'], [/folha/, 'jornal']];
export const simboloDe = (id, q) => { if (q.simb) return q.simb; for (const [r, s] of POR_ID) if (r.test(id)) return typeof s === 'function' ? s(q) : s; return POR_LETRA[q.letra]; };
export const FAMILIAS = [['missoes', 'Missões', 'sol', '#19a7bd'], ['lojas', 'Lojas', 'saco', '#d9531e'], ['armas', 'Armas', 'arma', '#5b6b2a'], ['casas', 'Casas', 'casa', '#2f7d4a'], ['carros', 'Carros', 'carro', '#c78a10'], ['transportes', 'Transportes', 'van', '#2c6fb3'], ['noite', 'Noite', 'nota', '#c01f78'], ['cidade', 'Cidade', 'monumento', '#6b5a49']];
export const familiaDe = (id, q) => (/^casa:/.test(id) ? 'casas' : /^tr:/.test(id) ? 'transportes' : /^savana|^faisca|^caixa:/.test(id) ? 'armas' : /loja/.test(id) || q.letra === 'Lj' ? 'lojas' : /^frota|^stand/.test(id) || /^[EACO]$/.test(q.letra) ? 'carros' : q.letra === '♪' ? 'noite' : /^favor/.test(id) || /^[MLB?!]$/.test(q.letra) ? 'missoes' : 'cidade');
