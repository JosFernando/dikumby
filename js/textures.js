// Texturas geradas no arranque (as fotográficas estão em assets/, ver luz.js).
import * as THREE from 'three';
import { vnoise, fbm, hash2, clamp, rng, smooth } from './util.js';
import { desenhaAnuncios } from './anuncios.js';
import { leve, soNaPlaca } from './ficheiros.js';

const finish = (t, aniso = 8) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
};

// Empacota: R = albedo, G/B = normal xy, A = altura. Uma só leitura dá cor + relevo.
function packed(size, fn, strength) {
  const h = new Float32Array(size * size), al = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = fn(x / size, y / size, x, y); h[y * size + x] = r[0]; al[y * size + x] = r[1]; }
  const d = new Uint8Array(size * size * 4), m = size - 1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, dx = h[y * size + ((x + 1) & m)] - h[y * size + ((x - 1) & m)], dy = h[((y + 1) & m) * size + x] - h[((y - 1) & m) * size + x];
    d[i * 4] = clamp(al[i], 0, 1) * 255; d[i * 4 + 1] = clamp(0.5 - dx * strength, 0, 1) * 255; d[i * 4 + 2] = clamp(0.5 - dy * strength, 0, 1) * 255; d[i * 4 + 3] = clamp(h[i], 0, 1) * 255;
  }
  return finish(new THREE.DataTexture(d, size, size, THREE.RGBAFormat));
}

export function makeTextures(Q = {}) {
  const T = {};
  // Ruído genérico: 4 campos independentes em canais diferentes
  { const s = 256, d = new Uint8Array(s * s * 4);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = (y * s + x) * 4, u = x / s, v = y / s;
      d[i] = fbm(u * 4, v * 4, 6, 4) * 255; d[i + 1] = fbm(u * 8 + 3, v * 8 + 9, 5, 8) * 255; d[i + 2] = hash2(x, y) * 255; d[i + 3] = fbm(u * 16 + 5, v * 16 + 1, 4, 16) * 255; }
    T.noise = finish(new THREE.DataTexture(d, s, s, THREE.RGBAFormat)); }
  // Calçada portuguesa: pedras irregulares (Voronoi, ladrilho = 2 m)
  { const N = 22, px = [], cell = (i, j) => { const a = ((i % N) + N) % N, b = ((j % N) + N) % N; return [i + 0.2 + 0.6 * hash2(a, b + 300), j + 0.2 + 0.6 * hash2(a + 700, b), hash2(a + 31, b + 57)]; };
    T.calcada = packed(512, (u, v) => {
      const x = u * N, y = v * N, xi = Math.floor(x), yi = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = cell(xi + i, yi + j), d = Math.max(Math.abs(c[0] - x), Math.abs(c[1] - y)) * 0.75 + Math.hypot(c[0] - x, c[1] - y) * 0.25; if (d < d1) { d2 = d1; d1 = d; id = c[2]; } else if (d < d2) d2 = d; }
      const e = smooth(0.02, 0.16, d2 - d1); return [e * (0.75 + id * 0.25), 0.25 + e * (0.5 + id * 0.25)];
    }, 1.1); }
  // Areia / terra
  T.sand = packed(256, (u, v, x, y) => { const r = Math.sin((v * 14 + fbm(u * 4, v * 4, 3, 4) * 3.0) * Math.PI * 2) * 0.5 + 0.5, g = hash2(x, y), n = fbm(u * 6, v * 6, 4, 6); return [r * 0.35 + n * 0.5 + g * 0.1, 0.66 + (g - 0.5) * 0.22 + (n - 0.5) * 0.4]; }, 0.9);
  // Ondulação fina da água (só normal)
  T.ripple = packed(256, (u, v) => { let h = 0; for (let i = 0; i < 9; i++) { const a = i * 2.399, k = 2 + i, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k) || 1; h += Math.sin((u * kx + v * ky) * Math.PI * 2 + i * 1.7) / (3 + i); } return [0.5 + h * 0.22 + (fbm(u * 12, v * 12, 3, 12) - 0.5) * 0.35, 0.5]; }, 2.2);

  const canvas = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  T.canvas = canvas;

  // Folha de palmeira
  T.frond = canvas(128, 512, (g, w, h) => {
    const r = rng(5); g.lineCap = 'round';
    for (let i = 0; i < 92; i++) { const t = i / 92, y = h - 10 - t * (h - 24), len = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.13)) * 58; for (const s of [-1, 1]) { const l = 78 + r() * 50; g.strokeStyle = `rgb(${l * 0.62 + r() * 30},${l},${l * 0.34})`; g.lineWidth = 3.6 - t * 1.6; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * len * 0.6, y - 10, w / 2 + s * len, y - 24 - r() * 12); g.stroke(); } }
    g.strokeStyle = '#8d8447'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 14); g.stroke();
  });
  // Tufo de folhas para copas
  T.leaf = canvas(256, 256, (g, w) => { const r = rng(9), folha = (x, y, a, L, l) => { g.save(); g.translate(x, y); g.rotate(a); const W = L * (0.2 + r() * 0.1), c = k => `rgb(${l * 0.62 * k | 0},${l * k | 0},${l * 0.3 * k | 0})`, f = s => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.25, s * W * 1.5, L * 0.7, s * W * 1.1, L, 0); g.closePath(); }; g.fillStyle = c(0.82); f(1); g.fill(); g.fillStyle = c(1.08); f(-1); g.fill(); g.strokeStyle = c(1.35); g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.94, 0); g.stroke(); g.restore(); }; g.lineCap = 'round';
    for (let layer = 0; layer < 3; layer++) for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283 + r() * 0.5, R0 = 52 + r() * 62 - layer * 12, bend = (r() - 0.5) * 0.9; let x = w / 2 + (r() - 0.5) * 34, y = w / 2 + (r() - 0.5) * 34, b = a; g.strokeStyle = '#4b3b24'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); const n = 7; for (let i = 0; i < n; i++) { x += Math.cos(b) * R0 / n; y += Math.sin(b) * R0 / n; b += bend / n; g.lineTo(x, y); } g.stroke(); x = w / 2; y = w / 2; b = a; for (let i = 0; i < n; i++) { x += Math.cos(b) * R0 / n; y += Math.sin(b) * R0 / n; b += bend / n; const l = 46 + layer * 24 + r() * 46; for (const s of [-1, 1]) folha(x, y, b + s * (0.55 + r() * 0.6), 15 + r() * 11, l); if (i === n - 1) folha(x, y, b, 22, l + 14); } } g.fillStyle = '#fff'; g.fillRect(0, 0, 11, 11); }); // o canto branco serve aos troncos das árvores ao longe
  // Tufo de capim seco
  T.grass = canvas(128, 128, (g, w, h) => { const r = rng(3); g.lineCap = 'round'; for (let i = 0; i < 70; i++) { const x = 20 + r() * 88, l = 110 + r() * 70; g.strokeStyle = `rgb(${l},${l * 0.86},${l * 0.42})`; g.lineWidth = 1.6 + r() * 1.6; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + (r() - 0.5) * 14, h - 50, x + (r() - 0.5) * 60, h - 60 - r() * 58); g.stroke(); } });
  // Partícula suave + brilho
  T.puff = canvas(128, 128, (g, w) => { const r = rng(12); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r() * 30, x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d, q = 14 + r() * 20, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); } });
  T.glow = canvas(64, 64, (g, w) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });

  // Letreiros (nomes fictícios) num só atlas 4x8
  T.signNames = ['OFICINA TIO BETO', 'CANTINA DA AVÓ', 'FARMÁCIA KIANDA', 'PADARIA BOA ONDA', 'SALÃO ESTRELA', 'HOTEL WELWITSCHIA', 'CASA DO FUNJE', 'BAR O IMBONDEIRO', 'PEIXARIA DA ILHA', 'TELEMÓVEIS KUIA', 'LIVRARIA PALANCA', 'BANCO DA BAÍA', 'MODA SAMAKAKA', 'CAFÉ QUISSAMA', 'GELADOS MÚCUA', 'PORTO DE LUANDA', 'ALFAIATE MUXIMA', 'RECAUCHUTAGEM 24H', 'MERCADO DO BAIRRO', 'GINÁSIO GUERREIRO', 'CINE ATLÂNTICO', 'FRUTAS DA ZUNGA', 'DISCOS SEMBA', 'POLÍCIA',
    'CANTINA MAMÃ ZEFA', 'RECARGAS E GELADOS', 'MAGOGA & PINCHOS', 'ROULOTTE KUYA', 'MUFETE DA TIA ANA', 'FRANGO GRELHADO', 'BARBEARIA DO ZÉ', 'TRANÇAS DA NELA', 'CANTINA DO MWATA', 'PNEUS USADOS', 'PARAGEM', 'ESCOLA DO BAIRRO',
    'PILOTO 200 KZ', 'GELO E ÁGUA FRESCA', 'IGREJA DO BAIRRO', 'CÓPIAS E FOTOS', 'KILAMBA', 'RAINHA GINGA', 'PALÁCIO DE FERRO', 'ASSEMBLEIA NACIONAL', 'COMITÉ DO BAIRRO', 'PEÇAS AUTO', 'FUNJE & CALULU', 'LAVAGEM AUTO',
    'FLORES DO KWANZA', 'BRINQUEDOS KANDENGUE', 'TALHO DO KOTA', 'CANTINA DA ESQUINA', 'FARMÁCIA MULEMBA', 'PADARIA SOL NASCENTE', 'PASTELARIA DOCE COCO', 'PANOS DA SAMBA', 'SAPATARIA PÉ LEVE', 'DESPORTO PALANCA', 'SALÃO GINGA', 'BARBEARIA RISCA CERTA', 'TELEFONES BUÉ', 'CAFÉ DA MUTAMBA', 'CHURRASCO BRASA VIVA', 'MUAMBA & COMPANHIA', 'GELADOS IMBONDEIRO', 'GINÁSIO FORÇA KWANZA', 'LIVRARIA SEKULU', 'MÓVEIS KUBICO', 'FERRAGEM BOM ALICERCE', 'MINI-MERCADO DA BANDA', 'FRUTAS DA HUÍLA', 'PEIXARIA CACHUCHO'];
  const pal = [['#c8391f', '#fff3dc'], ['#f2b632', '#2a1a10'], ['#0d6b4e', '#f3fff6'], ['#7a3b1d', '#ffe7c2'], ['#123f73', '#e9f4ff'], ['#f4efe2', '#8c1d18'], ['#1c1c1c', '#ffc93c'], ['#0b6f86', '#ffffff']];
  const kl = leve(Q) ? 0.5 : 1; T.signs = soNaPlaca(canvas(2048 * kl, 3072 * kl, g => {
    const w = 2048, h = 3072; g.scale(kl, kl);
    for (let i = 0; i < 72; i++) { const x = (i % 3) * w / 3, y = Math.floor(i / 3) * h / 24, p = i === 23 ? ['#143a7a', '#fff'] : i === 34 ? ['#1c5fae', '#fff'] : i > 40 && i < 44 ? ['#d8d0c0', '#4a3420'] : pal[(i * 5 + (i >> 2)) % 8], W = w / 3, H = h / 24; g.fillStyle = p[0]; g.fillRect(x, y, W, H); g.strokeStyle = p[1]; g.globalAlpha = 0.5; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, W - 18, H - 18); g.globalAlpha = 1; g.fillStyle = p[1]; let fs = 78; g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = `800 ${fs}px "Arial Narrow", Arial, sans-serif`; fs -= 3; } while (g.measureText(T.signNames[i]).width > W - 60); g.fillText(T.signNames[i], x + W / 2, y + H / 2 + 4); }
  }));
  // Frases dos vidros (esquerda) e linhas (direita) dos candongueiros
  T.taxi = soNaPlaca(canvas(1024, 512, (g, w, h) => { const A = ['FÉ E PACIÊNCIA', 'FILHO DE ZUNGUEIRA', 'MÃE NÃO TEM PREÇO', 'INVEJA CANSA', 'DEVAGAR E BEM', 'TÁ-SE BEM, MÔ KOTA', 'KUIA BUÉ', 'QUEM CORRE CANSA'], B = ['MUTAMBA', 'SÃO PAULO', '1.º DE MAIO', 'CAZENGA', 'KILAMBA', 'BENFICA', 'VIANA', 'ILHA'], C = ['#c8281c', '#1b1b1d', '#0b4f8a', '#d9a21b', '#1f6b3a', '#c8281c', '#5b2f7a', '#1b1b1d']; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { const x = j * 512, y = i * 64; g.fillStyle = j ? '#141414' : C[i]; g.fillRect(x, y, 512, 64); g.fillStyle = j ? '#ffd23a' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = 52; do { g.font = `800 ${f}px "Arial Narrow", Arial, sans-serif`; f -= 2; } while (g.measureText((j ? B : A)[i]).width > 470); g.fillText((j ? B : A)[i], x + 256, y + 34); } }));
  // Anúncios de rua: MOCO, marcas inventadas, partidos inventados e festas (ver anuncios.js)
  { const L = Q.anuncios || 2048; T.boards = soNaPlaca(canvas(L, L, g => desenhaAnuncios(g, L))); T.boardsL = soNaPlaca(canvas(L / 2, L / 2, g => desenhaAnuncios(g, L / 2, true))); }
  return T;
}
