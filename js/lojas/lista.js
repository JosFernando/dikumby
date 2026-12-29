// O que se vende nas cantinas e mini-mercados, como é cada coisa por fora, e que lojas há. Nomes e rótulos inventados.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';

// Cada coisa desenha-se de pé, em tamanho real, com a base na origem. b: construtor; e: atributo do material (só nas paredes da sala)
const garrafa = (cor, rot, tampa, h = 0.235, r = 0.033) => (b, e) => { b.lathe(0, 0, [[0.001, 0], [r, 0.002], [r, h * 0.6], [r * 0.42, h * 0.8], [r * 0.4, h * 0.93], [0.001, h * 0.93]], 9, cor, e); b.lathe(0, 0, [[r * 1.04, h * 0.2], [r * 1.04, h * 0.5]], 9, col(rot), e); b.lathe(0, 0, [[r * 0.5, h * 0.92], [r * 0.5, h], [0.001, h]], 8, col(tampa), e); };
const pacote = (w, h, d, cor, faixa) => (b, e) => { b.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, col(cor), e, true); b.box(-w / 2 - 0.001, h * 0.3, -d / 2 - 0.001, w / 2 + 0.001, h * 0.66, d / 2 + 0.001, col(faixa), e); b.box(-w / 2 + 0.008, h, -d * 0.16, w / 2 - 0.008, h + 0.012, d * 0.16, shade(cor, 0.8), e); };
const lata = (r, h, cor, faixa) => (b, e) => { b.lathe(0, 0, [[0.001, 0], [r, 0.002], [r, h], [r * 0.86, h + 0.002], [0.001, h]], 12, [0.6, 0.62, 0.65], e); b.lathe(0, 0, [[r * 1.012, h * 0.12], [r * 1.012, h * 0.88]], 12, col(cor), e); b.lathe(0, 0, [[r * 1.02, h * 0.4], [r * 1.02, h * 0.62]], 12, col(faixa), e); };
const saquinho = (cor, faixa, w = 0.1, h = 0.13) => (b, e) => { b.lathe(0, 0, [[0.001, 0], [w * 0.42, 0.004], [w * 0.5, h * 0.35], [w * 0.36, h * 0.8], [w * 0.12, h * 0.86], [w * 0.3, h]], 8, col(cor), e); b.lathe(0, 0, [[w * 0.47, h * 0.22], [w * 0.505, h * 0.36], [w * 0.47, h * 0.5]], 8, col(faixa), e); };
const pao = (b, e) => { b.sphere(0, 0.032, 0, 0.032, 0.034, 0.105, col('#c98a43'), e, 9, 7); for (let k = -1; k <= 1; k++) b.cbox(0, 0.063, k * 0.052, 0.034, 0.008, 0.012, col('#e8c386'), e); };
const manga = (b, e) => { b.sphere(0, 0.054, 0, 0.038, 0.054, 0.034, col('#e0962c'), e, 10, 8); b.sphere(0.007, 0.07, 0.006, 0.034, 0.038, 0.03, col('#c8452a'), e, 9, 6); b.tube([[0, 0.104, 0], [0.004, 0.118, 0]], 0.004, 4, col('#5b3a22'), e); };
const banana = (b, e) => { const a = col('#e6bf2e'), f = [[-0.012, 0.006, 0], [0.006, 0.03, 0], [0.014, 0.075, 0], [0.008, 0.12, 0], [-0.01, 0.152, 0]]; b.tube(f, [0.008, 0.017, 0.02, 0.017, 0.008], 7, a, e); b.tube([[-0.01, 0.15, 0], [-0.02, 0.17, 0]], [0.007, 0.006], 5, col('#6f7a2a'), e); b.sphere(-0.013, 0.005, 0, 0.006, 0.006, 0.006, col('#2a1c12'), e, 5, 4); };
// Carapau na brasa, embrulhado em papel pardo pela cauda
const carapau = (b, e) => { b.lathe(0, 0, [[0.001, 0], [0.022, 0.004], [0.036, 0.085], [0.034, 0.088], [0.001, 0.05]], 8, col('#c9b08a'), e); b.sphere(0, 0.12, 0, 0.026, 0.085, 0.015, col('#8f7a5c'), e, 10, 8); b.sphere(0.001, 0.12, 0.002, 0.0235, 0.075, 0.0155, col('#b9a27a'), e, 9, 7); for (let k = 0; k < 4; k++) b.cbox(0, 0.09 + k * 0.022, 0, 0.042 - k * 0.004, 0.004, 0.0335 - k * 0.002, col('#2e211a'), e); b.sphere(0.012, 0.183, 0.009, 0.004, 0.004, 0.004, col('#f0ead8'), e, 5, 4); };
const saca = (cor, faixa) => (b, e) => { b.box(-0.075, 0, -0.045, 0.075, 0.2, 0.045, col(cor), e, true); b.box(-0.05, 0.2, -0.02, 0.05, 0.225, 0.02, shade(cor, 0.85), e, true); b.box(-0.077, 0.06, -0.047, 0.077, 0.15, 0.047, col(faixa), e); };

// Saco grande de papel ou plástico, com rótulo; e um molho de couve com quiabos
const sacao = (cor, faixa, w, h, d) => (b, e) => { b.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, col(cor), e, true); b.box(-w * 0.42, h, -d * 0.14, w * 0.42, h + 0.028, d * 0.14, shade(cor, 0.82), e, true); b.box(-w / 2 - 0.0012, h * 0.34, -d / 2 - 0.0012, w / 2 + 0.0012, h * 0.74, d / 2 + 0.0012, col(faixa), e, true); b.box(-w * 0.27, h * 0.42, d / 2 + 0.001, w * 0.27, h * 0.66, d / 2 + 0.003, col('#fff8e8'), e, true); };
const couve = (b, e) => { for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.05 : 0; b.sphere(Math.cos(a) * r - 0.02, 0.085 + (i % 3) * 0.012, Math.sin(a) * r * 0.8, 0.045, 0.06, 0.022, shade(i % 2 ? '#3f8a35' : '#5aa845', 0.95), e, 7, 5); } b.tube([[-0.02, 0, 0], [-0.02, 0.07, 0]], [0.022, 0.03], 7, col('#dbe6c0'), e); for (let i = 0; i < 4; i++) b.tube([[0.055 + i * 0.012, 0.012 + (i % 2) * 0.02, -0.04], [0.06 + i * 0.012, 0.012 + (i % 2) * 0.02, 0.05]], [0.011, 0.003], 5, col('#6f9a35'), e); b.lathe(-0.02, 0, [[0.032, 0.03], [0.034, 0.045]], 8, col('#c8391f'), e); };

// n: nome; p: preço; en: energia; t: come, bebe ou cura; h: altura; w: largura; sa: 'a' ou 'o' (Tirar a gasosa, o pão)
export const COISA = {
  agua: { n: 'Água fresca', a: 'a água', p: 100, en: 15, t: 'bebe', h: 0.235, w: 0.075, d: garrafa([0.42, 0.66, 0.76], '#1c62b8', '#f1f4f6') },
  gasosa: { n: 'Gasosa', a: 'a gasosa', p: 200, en: 25, t: 'bebe', h: 0.225, w: 0.075, d: garrafa(col('#d9641e'), '#fff1d0', '#c8391f', 0.225, 0.031) },
  mucua: { n: 'Sumo de múcua', a: 'o sumo de múcua', p: 300, en: 35, t: 'bebe', h: 0.215, w: 0.08, d: garrafa(col('#d8b48c'), '#5b2f7a', '#3d7a4b', 0.215, 0.036) },
  kissangua: { n: 'Kissângua', a: 'a kissângua', p: 250, en: 30, t: 'bebe', h: 0.24, w: 0.08, d: garrafa(col('#d8c9a0'), '#7a4a26', '#e0a530', 0.24, 0.036) },
  bolachas: { n: 'Bolachas', a: 'as bolachas', p: 150, en: 20, t: 'come', h: 0.17, w: 0.075, d: pacote(0.062, 0.17, 0.062, '#c8391f', '#fbe3a0') },
  ginguba: { n: 'Ginguba torrada', a: 'a ginguba', p: 100, en: 18, t: 'come', h: 0.13, w: 0.11, d: saquinho('#b9783a', '#f4e7c4') },
  sardinha: { n: 'Sardinha em lata', a: 'a sardinha', p: 400, en: 35, t: 'come', h: 0.06, w: 0.095, d: lata(0.043, 0.06, '#1f5f8a', '#f0c33a') },
  pao: { n: 'Pão quente', a: 'o pão', p: 100, en: 20, t: 'come', h: 0.068, w: 0.09, d: pao },
  // Só na rua, da bacia das zungueiras
  fruta: { n: 'Manga da época', a: 'a manga', p: 150, en: 25, t: 'come', h: 0.11, w: 0.076, d: manga },
  banana: { n: 'Banana', a: 'a banana', p: 100, en: 20, t: 'come', h: 0.17, w: 0.05, d: banana },
  peixe: { n: 'Carapau grelhado', a: 'o carapau', p: 300, en: 35, t: 'come', h: 0.2, w: 0.075, d: carapau },
  // Dos hipermercados (js/hiper). t 'casa': vai para a despensa e dá doses para cozinhar; 'dar': é para oferecer
  arroz: { n: 'Arroz', a: 'o arroz', p: 900, en: 0, t: 'casa', dose: 10, h: 0.3, w: 0.2, d: sacao('#f4efe0', '#c8391f', 0.19, 0.27, 0.1) },
  fuba: { n: 'Fuba de bombó', a: 'a fuba', p: 500, en: 0, t: 'casa', dose: 5, h: 0.25, w: 0.17, d: sacao('#e9d9b4', '#2f6f4a', 0.16, 0.225, 0.09) },
  feijao: { n: 'Feijão', a: 'o feijão', p: 450, en: 0, t: 'casa', dose: 5, h: 0.21, w: 0.14, d: sacao('#7a3a2a', '#f0c33a', 0.13, 0.185, 0.07) },
  massa: { n: 'Massa', a: 'a massa', p: 250, en: 0, t: 'casa', dose: 3, h: 0.25, w: 0.1, d: pacote(0.09, 0.24, 0.055, '#1f5fa8', '#f2c230') },
  oleo: { n: 'Óleo de palma', a: 'o óleo de palma', p: 700, en: 0, t: 'casa', dose: 7, h: 0.27, w: 0.09, d: garrafa(col('#c84a12'), '#f7e7b0', '#7a1f12', 0.27, 0.041) },
  legumes: { n: 'Couve e quiabo', a: 'os legumes', p: 400, en: 0, t: 'casa', dose: 4, h: 0.17, w: 0.2, d: couve },
  ovos: { n: 'Ovos', a: 'os ovos', p: 600, en: 0, t: 'casa', dose: 6, h: 0.09, w: 0.2, d: (b, e) => { b.box(-0.095, 0, -0.065, 0.095, 0.045, 0.065, col('#b9ab98'), e, true); for (let i = 0; i < 6; i++) b.sphere(-0.062 + (i % 3) * 0.062, 0.05, i < 3 ? -0.03 : 0.03, 0.024, 0.032, 0.024, col(i % 2 ? '#e0b48c' : '#ecd3b4'), e, 7, 5); } },
  frango: { n: 'Frango', a: 'o frango', p: 1200, en: 0, t: 'casa', dose: 12, h: 0.13, w: 0.22, d: (b, e) => { b.box(-0.11, 0, -0.08, 0.11, 0.025, 0.08, col('#f3f1ea'), e, true); b.sphere(0, 0.06, 0, 0.085, 0.052, 0.062, col('#eac39a'), e, 11, 8); for (const s of [-1, 1]) b.sphere(s * 0.052, 0.05, 0.05, 0.026, 0.026, 0.045, col('#e2b388'), e, 7, 5); b.box(-0.035, 0.105, -0.025, 0.035, 0.113, 0.025, col('#c8391f'), e, true); } },
  peixef: { n: 'Peixe fresco', a: 'o peixe fresco', p: 1000, en: 0, t: 'casa', dose: 10, h: 0.09, w: 0.3, d: (b, e) => { b.box(-0.15, 0, -0.07, 0.15, 0.022, 0.07, col('#f3f1ea'), e, true); for (const [z, k] of [[-0.028, '#6f8c9a'], [0.03, '#c4604e']]) { b.sphere(-0.01, 0.045, z, 0.11, 0.024, 0.03, col(k), e, 11, 6); b.sphere(-0.012, 0.039, z, 0.1, 0.024, 0.031, col('#dfe4e2'), e, 10, 5); b.box(0.095, 0.028, z - 0.022, 0.135, 0.056, z + 0.022, col(k), e, true); } } },
  leite: { n: 'Leite', a: 'o leite', p: 350, en: 25, t: 'bebe', dose: 1, h: 0.21, w: 0.08, d: pacote(0.07, 0.2, 0.07, '#f4f6f8', '#2a6fb0') },
  sabao: { n: 'Sabão', a: 'o sabão', p: 300, en: 0, t: 'casa', dose: 0, h: 0.08, w: 0.2, d: pacote(0.19, 0.07, 0.065, '#2f8fa8', '#f4f6f0') },
  fraldas: { n: 'Fraldas', a: 'as fraldas', p: 1200, en: 0, t: 'casa', dose: 0, h: 0.26, w: 0.26, d: pacote(0.25, 0.24, 0.12, '#7ac0dd', '#fff4c9') },
  flores: { n: 'Ramo de flores', a: 'as flores', p: 800, en: 0, t: 'dar', h: 0.4, w: 0.16, d: (b, e) => { b.lathe(0, 0, [[0.012, 0], [0.03, 0.02], [0.075, 0.24], [0.07, 0.24], [0.02, 0.1]], 9, col('#f3eadb'), e); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.028 + (i % 3) * 0.016 : 0, y = 0.27 + (i % 4) * 0.026; b.sphere(Math.cos(a) * r, y, Math.sin(a) * r, 0.024, 0.022, 0.024, col(['#c8241c', '#f0607a', '#f6c21c', '#f7f1e3'][i % 4]), e, 7, 5); } for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; b.tube([[0, 0.2, 0], [Math.cos(a) * 0.075, 0.3, Math.sin(a) * 0.075]], [0.012, 0.004], 4, col('#3f7a35'), e); } } },
  boneca: { n: 'Boneca de pano', a: 'a boneca', p: 1500, en: 0, t: 'dar', h: 0.27, w: 0.15, d: (b, e) => { b.lathe(0, 0, [[0.001, 0], [0.065, 0.004], [0.03, 0.13], [0.026, 0.165], [0.001, 0.17]], 9, col('#c8391f'), e); b.lathe(0, 0, [[0.064, 0.02], [0.056, 0.05]], 9, col('#f0b429'), e); b.sphere(0, 0.205, 0, 0.042, 0.044, 0.04, col('#8f5f40'), e, 10, 8); b.sphere(0, 0.222, -0.006, 0.045, 0.04, 0.042, col('#17110d'), e, 9, 6); for (const s of [-1, 1]) { b.sphere(s * 0.045, 0.232, -0.004, 0.018, 0.018, 0.018, col('#17110d'), e, 6, 5); b.tube([[s * 0.028, 0.145, 0], [s * 0.068, 0.1, 0.012]], [0.012, 0.011], 5, col('#8f5f40'), e); b.sphere(s * 0.015, 0.208, 0.038, 0.0045, 0.0055, 0.003, col('#1d1310'), e, 5, 4); b.sphere(s * 0.006, 0.19, 0.0375, 0.006, 0.002, 0.003, col('#7a2f26'), e, 5, 3); } } },
  // Das lojas de bairro (js/lojas/temas.js)
  bolo: { n: 'Bolo de ginguba', a: 'o bolo de ginguba', p: 300, en: 30, t: 'come', h: 0.075, w: 0.115, d: (b, e) => { b.lathe(0, 0, [[0.001, 0], [0.052, 0.002], [0.058, 0.045], [0.05, 0.062], [0.001, 0.068]], 12, col('#a8692e'), e); b.lathe(0, 0, [[0.051, 0.06], [0.04, 0.072], [0.001, 0.075]], 12, col('#e9cf9a'), e); for (let i = 0; i < 5; i++) b.sphere(Math.cos(i * 1.257) * 0.028, 0.074, Math.sin(i * 1.257) * 0.028, 0.008, 0.006, 0.006, col('#8a4a22'), e, 6, 4); } },
  gelado: { n: 'Gelado de múcua', a: 'o gelado', p: 250, en: 22, t: 'come', h: 0.12, w: 0.075, d: (b, e) => { b.lathe(0, 0, [[0.001, 0], [0.022, 0.002], [0.034, 0.07], [0.031, 0.07], [0.001, 0.05]], 12, col('#5b2f7a'), e); b.lathe(0, 0, [[0.0265, 0.022], [0.0325, 0.05]], 12, col('#f7f1e3'), e); b.sphere(0, 0.082, 0, 0.033, 0.034, 0.033, col('#efe0c4'), e, 11, 8); b.sphere(0.012, 0.104, 0.008, 0.016, 0.014, 0.016, col('#c98a43'), e, 7, 5); } },
  carne: { n: 'Carne de vaca', a: 'a carne', p: 1400, en: 0, t: 'casa', dose: 14, h: 0.07, w: 0.2, d: (b, e) => { b.box(-0.1, 0, -0.07, 0.1, 0.022, 0.07, col('#f3f1ea'), e, true); for (const [x, z, k] of [[-0.045, 0.012, '#a3231c'], [0.042, -0.012, '#b3302a']]) { b.sphere(x, 0.038, z, 0.046, 0.024, 0.048, col(k), e, 10, 6); b.sphere(x + 0.012, 0.05, z - 0.014, 0.018, 0.013, 0.02, col('#f0d6cc'), e, 7, 4); } } },
  carrinho: { n: 'Carrinho de lata', a: 'o carrinho de lata', p: 900, en: 0, t: 'dar', h: 0.095, w: 0.17, d: (b, e) => { b.box(-0.08, 0.022, -0.034, 0.08, 0.05, 0.034, col('#c8391f'), e, true); b.box(-0.036, 0.05, -0.03, 0.05, 0.09, 0.03, col('#e0e3e5'), e, true); b.box(-0.03, 0.058, -0.031, 0.043, 0.08, 0.031, col('#23303a'), e, true); b.box(-0.081, 0.03, -0.035, 0.081, 0.037, 0.035, col('#f0c33a'), e, true); for (const x of [-0.05, 0.05]) for (const z of [-0.036, 0.036]) { b.sphere(x, 0.022, z, 0.022, 0.022, 0.009, col('#17181a'), e, 10, 6); b.sphere(x, 0.022, z * 1.16, 0.009, 0.009, 0.006, col('#c9ced2'), e, 7, 4); } } },
  piao: { n: 'Pião', a: 'o pião', p: 300, en: 0, t: 'dar', h: 0.09, w: 0.07, d: (b, e) => { b.lathe(0, 0, [[0.001, 0], [0.004, 0.012], [0.03, 0.045], [0.031, 0.055], [0.016, 0.072], [0.007, 0.075], [0.007, 0.09], [0.001, 0.09]], 12, col('#8a4f24'), e); b.lathe(0, 0, [[0.0285, 0.041], [0.032, 0.05]], 12, col('#c8391f'), e); b.lathe(0, 0, [[0.032, 0.054], [0.0245, 0.065]], 12, col('#f0c33a'), e); } },
  pensos: { n: 'Caixa de pensos', a: 'os pensos', p: 600, en: 55, t: 'cura', h: 0.09, w: 0.14, d: pacote(0.13, 0.09, 0.05, '#f3f1ea', '#1f9d6a') },
};
// Só para encher prateleiras: arroz, óleo, sabão, massa, leite, velas
export const ENCHE = [saca('#efe7d2', '#c8391f'), garrafa(col('#d9a51f'), '#1f6f4a', '#e8e4d8', 0.27, 0.04), pacote(0.09, 0.06, 0.055, '#5a8fc2', '#f7f1e3'), pacote(0.07, 0.2, 0.05, '#2f6fa8', '#f2c230'), lata(0.05, 0.13, '#f0ede2', '#2f8f5a'), saca('#d8b98a', '#5b3a22'), pacote(0.11, 0.15, 0.06, '#7a2f5a', '#f0c9dc'), lata(0.037, 0.115, '#b3261a', '#f7e7b0')];

const GEO = new Map();
export function geoDe(id) { let g = GEO.get(id); if (!g) { const b = new GB(); COISA[id].d(b, null); GEO.set(id, g = b.build()); } return g; }
// Uma dessas coisas à solta, com o material das coisas
export function malha(g, id) { const m = new THREE.Mesh(geoDe(id), g.M.prop); m.receiveShadow = true; m.name = id; return m; }

// ---------- Uma coisa na mão: de pé para o polegar; o pão agarra-se por cima ----------
export function naMao(g, id, lado) { const o = COISA[id], m = malha(g, id), s = lado === 'D' ? 1 : -1; if (id === 'pao') { m.rotation.z = s * Math.PI / 2; m.position.set(s * (0.018 + o.h), -0.088, 0); } else { m.rotation.x = Math.PI / 2; m.position.set(s * (0.018 + o.w / 2), -0.09, -o.h * 0.5); } return m; }

// ---------- O saco de pano de quem compra: boca aberta, duas asas, losangos samakaka ----------
let GS = null;
export function sacoDePano() {
  if (GS) return GS; const b = new GB(), C = [col('#17110d'), col('#c8321f'), col('#f0b429'), col('#f7f1e3')], W = 0.17, D = 0.075, H = 0.34, dentro = [0.05, 0.035, 0.03];
  // As quatro faces pendem da boca (y = 0) para baixo; por dentro é escuro
  const face = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, n = Math.max(1, Math.round(l / 0.085)), P = (u, v, f = 0) => [x0 + dx * u + nx * f, -H + v * H, z0 + dz * u + nz * f]; b.quad(P(0, 0), P(1, 0), P(1, 1), P(0, 1), [nx, 0, nz], [[0, 0], [1, 0], [1, 1], [0, 1]], C[0]); b.quad(P(1, 0), P(0, 0), P(0, 1), P(1, 1), [-nx, 0, -nz], [[0, 0], [1, 0], [1, 1], [0, 1]], dentro);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const u = (i + 0.5) / n, v = (j + 0.5) / 4, a = 0.47 / n, c = 0.118, k = C[1 + (i + j) % 2]; b.quad(P(u - a, v, 0.0012), P(u, v - c, 0.0012), P(u + a, v, 0.0012), P(u, v + c, 0.0012), [nx, 0, nz], [[0, 0], [1, 0], [1, 1], [0, 1]], k); b.quad(P(u - a * 0.42, v, 0.0022), P(u, v - c * 0.42, 0.0022), P(u + a * 0.42, v, 0.0022), P(u, v + c * 0.42, 0.0022), [nx, 0, nz], [[0, 0], [1, 0], [1, 1], [0, 1]], C[3]); } };
  face(-W, D, W, D); face(W, D, W, -D); face(W, -D, -W, -D); face(-W, -D, -W, D); b.quad([-W, -H, -D], [W, -H, -D], [W, -H, D], [-W, -H, D], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], C[0]); b.quad([-W, -H + 0.006, D], [W, -H + 0.006, D], [W, -H + 0.006, -D], [-W, -H + 0.006, -D], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], dentro);
  for (const z of [-D, D]) b.tube([[-0.085, -0.02, z], [-0.075, 0.09, z * 0.55], [-0.02, 0.155, 0], [0.02, 0.155, 0], [0.075, 0.09, z * 0.55], [0.085, -0.02, z]], 0.0085, 6, C[1]); return GS = b.build();
}
// Altura das asas, do meio da mão à boca do saco
export const ASA = 0.15, FUNDO = 0.34;

// ---------- As lojas ----------
// perto: onde procurar parede (js/mapa.js); caixa: quanto há na gaveta; abre: horas; quem, look e v: quem está ao balcão
export const LOJAS = [
  { id: 'marecheia', nome: 'Mini-mercado Maré Cheia', placa: 'MARÉ CHEIA · MINI-MERCADO', perto: [-126, 300], fundo: '#0e5a6b', cor: '#fff3dc', toldo: '#0e7f8f', quem: 'Dona Arlete', look: 'func4', v: 1, caixa: [9000, 22000], parede: '#e2e6df', faixa: '#0e7f8f', chao: '#b7b2a4', abre: [7, 22] },
  { id: 'beiramar', nome: 'Cantina Beira-Mar', placa: 'CANTINA BEIRA-MAR', perto: [262, 930], bairro: 'samba', fundo: '#2a6fb0', cor: '#ffffff', toldo: '#2a6fb0', quem: 'Mana Jacira', look: 'mama4', v: 0, caixa: [5000, 12000], parede: '#dfe9ee', faixa: '#2a6fb0', chao: '#b8a98c', abre: [6, 23] },
  { id: 'boahora', nome: 'Cantina Boa Hora', placa: 'CANTINA BOA HORA', perto: [525, -575], bairro: 'sambizanga', fundo: '#c8391f', cor: '#fff3dc', toldo: '#c8391f', quem: 'Mano Nelito', look: 'func6', v: 0, caixa: [4000, 9000], parede: '#eadfc4', faixa: '#c8391f', chao: '#a89a82', abre: [6, 23] },
  { id: 'irmaos', nome: 'Cantina Três Irmãos', placa: 'CANTINA TRÊS IRMÃOS', perto: [982, -460], bairro: 'cazenga', fundo: '#e0a530', cor: '#2a1a10', toldo: '#d98a1a', quem: 'Tia Domingas', look: 'kotab', v: 0, caixa: [4000, 9000], parede: '#f0e2b8', faixa: '#d98a1a', chao: '#a89a82', abre: [6, 23] },
  { id: 'bomdia', nome: 'Loja Bom Dia', placa: 'LOJA BOM DIA', perto: [1418, 715], bairro: 'kilamba', fundo: '#2f8f5a', cor: '#ffffff', toldo: '#2f8f5a', quem: 'Mana Luzia', look: 'func5', v: 0, caixa: [7000, 16000], parede: '#e3e8d8', faixa: '#2f8f5a', chao: '#b9b4a6', abre: [7, 22] },
  { id: 'kotamiguel', nome: 'Cantina do Kota Miguel', placa: 'CANTINA DO KOTA MIGUEL', perto: [1210, -515], bairro: 'viana', fundo: '#5b2f7a', cor: '#f3e3c8', toldo: '#7a4a9a', quem: 'Kota Miguel', look: 'avo2', v: 0, caixa: [4000, 10000], parede: '#e8dcc8', faixa: '#7a4a9a', chao: '#a08f78', abre: [6, 22] },
];
export const LOJA = Object.fromEntries(LOJAS.map(l => [l.id, l]));
