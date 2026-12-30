// As ferramentas e as caixas de quem rouba, desenhadas com o construtor de geometria e pintadas com o material das coisas (M.prop).
// Tudo inventado para o jogo: servem para se ver o que está a acontecer, não para ensinar nada.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
const FERRO = [0.2, 0.21, 0.23], ESCURO = [0.03, 0.031, 0.035], CLARO = [0.42, 0.43, 0.45], VERDE = col('#2f5a4a'), LARANJA = col('#d9661e'), geos = new Map();
const geo = (k, f) => { let q = geos.get(k); if (!q) { const b = new GB(); f(b); geos.set(k, q = b.build()); q.partilhada = true; } return q; }, malha = (g, k, f) => { const m = new THREE.Mesh(geo(k, f), g.M.prop); m.castShadow = false; return m; };

// Gazua: um araminho com a ponta dobrada. A origem é onde os dedos pegam; a ponta vai para +z
export const gazua = g => malha(g, 'gazua', b => { b.tube([[0, 0, -0.03], [0, 0, 0.05], [0, 0.002, 0.1], [0, 0.012, 0.112]], 0.0026, 5, CLARO); b.cbox(0, 0, -0.045, 0.012, 0.007, 0.05, ESCURO); });
// Pé-de-cabra: a ponta que entra na porta está na origem, o cabo vai por +z
export const COMP = 0.68;
export const peDeCabra = g => malha(g, 'pe', b => { b.tube([[0, 0, -0.01], [0, 0.012, 0.04], [0, 0.045, 0.085], [0, 0.03, 0.14], [0, 0, 0.2], [0, 0, COMP - 0.05], [0, -0.02, COMP]], 0.0125, 7, LARANJA); b.cbox(0, 0.002, 0.004, 0.036, 0.008, 0.05, FERRO); b.cbox(0, -0.026, COMP + 0.008, 0.03, 0.008, 0.04, FERRO); });
// Berbequim: a broca vai para −z e a origem é a ponta dela, encostada ao cofre. À parte, a roda que gira
export const berbequim = g => {
  const o = malha(g, 'berbequim', b => { b.cbox(0, 0, 0.27, 0.1, 0.12, 0.2, VERDE); b.cbox(0, 0.066, 0.27, 0.07, 0.016, 0.17, shade('#2f5a4a', 0.6)); b.cbox(0, 0, 0.16, 0.07, 0.08, 0.05, ESCURO); b.cbox(0, -0.13, 0.31, 0.045, 0.16, 0.065, ESCURO); b.cbox(0, -0.215, 0.315, 0.07, 0.03, 0.1, VERDE); b.cbox(0.09, 0.0, 0.2, 0.1, 0.028, 0.028, ESCURO); for (const s of [-1, 1]) { b.tube([[s * 0.05, 0.03, 0.2], [s * 0.15, 0.09, 0.02]], 0.008, 5, FERRO); b.cbox(s * 0.155, 0.093, 0.012, 0.05, 0.05, 0.02, ESCURO); } b.tube([[0, -0.2, 0.33], [0.02, -0.5, 0.36], [0.06, -1.0, 0.3]], 0.006, 5, ESCURO); });
  const r = malha(g, 'broca', b => { b.tube([[0, 0, 0.14], [0, 0, 0.09]], 0.019, 8, CLARO); b.cbox(0.017, 0, 0.115, 0.01, 0.012, 0.03, ESCURO); b.tube([[0, 0, 0.09], [0, 0, 0.0]], 0.0065, 6, FERRO); }); o.add(r); o.broca = r; return o;
};
// Carga: um embrulho de fita com uma luz que pisca. Cola-se de costas (z = 0) e a luz fica para +z
export const carga = g => { const o = malha(g, 'carga', b => { b.cbox(0, 0, 0.035, 0.24, 0.16, 0.07, col('#a9814f')); for (const y of [-0.045, 0.045]) b.cbox(0, y, 0.036, 0.245, 0.022, 0.074, ESCURO); b.cbox(0.02, 0.0, 0.078, 0.1, 0.06, 0.018, ESCURO); b.tube([[-0.03, 0.0, 0.08], [-0.08, 0.03, 0.09], [-0.1, -0.02, 0.07]], 0.004, 5, col('#b3261a')); }), l = new THREE.Mesh(geo('luzinha', b => b.cbox(0.045, 0.012, 0.09, 0.014, 0.014, 0.008, [1, 0.12, 0.06])), g.M.neon || g.M.prop); o.add(l); o.luz = l; return o; };
// Caixa do dinheiro, de chapa, com a tampa à parte. A frente é +z; assenta em y = 0
const W = 0.34, D = 0.24, H = 0.13, COR = '#7a2a22';
export const caixa = g => {
  const o = malha(g, 'caixad', b => { const c = col(COR), e = shade(COR, 0.45); b.cbox(0, 0.006, 0, W, 0.012, D, c); for (const s of [-1, 1]) { b.cbox(s * (W / 2 - 0.004), H / 2, 0, 0.008, H, D, c); b.cbox(0, H / 2, s * (D / 2 - 0.004), W, H, 0.008, c); } b.cbox(0, 0.05, 0, W - 0.02, 0.004, D - 0.02, e); b.cbox(0, H - 0.03, D / 2 + 0.004, 0.05, 0.045, 0.01, CLARO); b.cbox(0, H - 0.036, D / 2 + 0.01, 0.006, 0.016, 0.002, [0.004, 0.004, 0.005]); });
  const t = malha(g, 'tampad', b => { const c = col(COR); b.cbox(0, 0.012, D / 2, W + 0.012, 0.024, D + 0.01, c); b.tube([[-0.05, 0.024, D / 2], [-0.04, 0.05, D / 2], [0.04, 0.05, D / 2], [0.05, 0.024, D / 2]], 0.006, 5, CLARO); }); t.position.set(0, H, -D / 2); o.add(t); o.tampa = t;
  o.notas = [-0.1, 0, 0.1].map((x, i) => { const n = malha(g, 'macod' + i, b => { const c = col(['#4f8a5a', '#8a5a3a', '#3f6f9a'][i]); for (let j = 0; j < 3; j++) b.cbox((j % 2) * 0.004, 0.009 + j * 0.017, 0, 0.085, 0.015, 0.17, shade(['#4f8a5a', '#8a5a3a', '#3f6f9a'][i], 0.9 + j * 0.12)); b.cbox(0, 0.026, 0, 0.088, 0.054, 0.028, col('#efe6d0')); void c; }); n.position.set(x, 0.052, 0); o.add(n); return n; });
  // k: 0 fechada, 1 aberta; a tampa levanta-se para trás, do lado de lá
  o.abre = k => { t.rotation.x = -1.75 * k; }; o.boca = new THREE.Vector3(0, H - 0.02, 0); o.fecho = new THREE.Vector3(0, H - 0.036, D / 2 + 0.012); return o;
};
