// O hipermercado por dentro: entrada com carrinhos, fruta e legumes, padaria, talho e peixaria, cinco corredores, frios, paletes,
// electrodomésticos e quatro caixas (duas abertas). x para a direita de quem entra, z para a porta; a mesma planta serve os dois.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { TEL } from '../versao.js';
import { fmtKz } from '../util.js';
import { COISA } from '../lojas/lista.js';
import { registo, lugar, noFr, doFr, TAMPO, SITIO } from '../lojas/sala.js';
import { carrinho } from './carro.js';
import { distintivo, promo, cartaz } from './arte.js';
import { Folheto } from './folheto.js';
const { sin, cos, PI, min, max, abs, hypot, floor } = Math, E0 = [0, 0, 0, 0], MX = new THREE.Matrix4(), LET = '"Lilita One","Arial Black",sans-serif', EST = '"Arial Narrow",Arial,sans-serif';

export const TAM = [30, 24, 5.2], SAIDA = -11, VAO = 2.6;
// As quatro caixas: onde assenta cada balcão. Só as duas primeiras têm gente
export const CAIXAS = [0, 1, 2, 3].map(i => ({ i, x: -7.2 + 3.6 * i, z: 4.2, r: -PI / 2 })), ABERTAS = [1, 2];
export const GONDOLAS = [-6.5, -3.5, -0.5, 2.5, 5.5], GZ = [-8.4, 0.2], ANTENA = { x: -9, z: 9.5 }, CARRINHOS = { x: -12.55, z: 8.6 }, BALCAO2 = { x: 10.2, z: 8.6 };

// ---------- Enchimento: volumes simples, para haver muitos ----------
const cx = (w, h, d, c, f) => [w, h, d, (b, e) => { b.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, col(c), e); if (f) b.quad([-w * 0.42, h * 0.3, d / 2 + 0.002], [w * 0.42, h * 0.3, d / 2 + 0.002], [w * 0.42, h * 0.72, d / 2 + 0.002], [-w * 0.42, h * 0.72, d / 2 + 0.002], [0, 0, 1], UV, col(f), e); }];
const gf = (r, h, c, t, f) => [r * 2.2, h, r * 2, (b, e) => { b.lathe(0, 0, [[r, 0], [r, h * 0.6], [r * 0.4, h * 0.84], [r * 0.4, h * 0.93, t], [0.001, h, t]], TEL ? 5 : 7, col(c), e); if (f) b.box(-r * 0.8, h * 0.18, r * 0.5, r * 0.8, h * 0.5, r * 1.02, col(f), e); }];
const lt = (r, h, c, f) => [r * 2.15, h, r * 2, (b, e) => { b.lathe(0, 0, [[r, 0], [r, h * 0.3], [r, h * 0.31, f], [r, h * 0.7, f], [r, h * 0.71], [r, h], [0.001, h, '#c9cdd0']], TEL ? 6 : 8, col(c), e); }];
const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
const MOLHO = {
  graos: [cx(0.15, 0.2, 0.09, '#efe7d2', '#c8391f'), cx(0.14, 0.19, 0.08, '#d8b98a', '#5b3a22'), cx(0.13, 0.18, 0.08, '#7a3a2a', '#f0c33a'), cx(0.15, 0.21, 0.09, '#e9d9b4', '#2f6f4a')],
  massas: [cx(0.09, 0.24, 0.06, '#1f5fa8', '#f2c230'), cx(0.1, 0.2, 0.05, '#c8391f', '#fff3dc'), gf(0.04, 0.27, '#d9a51f', '#e8e4d8', '#1f6f4a'), gf(0.04, 0.26, '#c84a12', '#7a1f12', '#f7e7b0')],
  latas: [lt(0.042, 0.11, '#b3261a', '#f7e7b0'), lt(0.05, 0.07, '#1f5f8a', '#f0c33a'), lt(0.045, 0.12, '#2f8f5a', '#f0ede2'), lt(0.05, 0.13, '#e0a530', '#5b2f1a')],
  doces: [cx(0.12, 0.17, 0.06, '#7a2f5a', '#f0c9dc'), cx(0.07, 0.18, 0.06, '#c8391f', '#fbe3a0'), cx(0.16, 0.09, 0.07, '#5b3a22', '#f0b429'), cx(0.13, 0.2, 0.07, '#f0b429', '#c8391f'), lt(0.05, 0.13, '#5b3a22', '#e8d9b8')],
  casa: [cx(0.17, 0.24, 0.07, '#2f8fa8', '#ffffff'), gf(0.045, 0.27, '#7ac0dd', '#1c62b8', '#ffffff'), cx(0.2, 0.07, 0.07, '#6fae4a', '#f4f6f0'), gf(0.045, 0.25, '#8a5aa8', '#f0b429', '#f6eaff'), cx(0.24, 0.22, 0.12, '#f4f6f8', '#e07a9a')],
  bebe: [gf(0.036, 0.24, '#d9641e', '#c8391f', '#fff1d0'), gf(0.036, 0.25, '#7fb4c4', '#f1f4f6', '#1c62b8'), gf(0.04, 0.24, '#d8b48c', '#3d7a4b', '#5b2f7a'), gf(0.036, 0.24, '#3f7a35', '#f0c33a', '#f7f1e3'), lt(0.034, 0.12, '#c8391f', '#fff1d0')],
  leites: [cx(0.075, 0.2, 0.07, '#f4f6f8', '#2a6fb0'), cx(0.075, 0.2, 0.07, '#f7f1e3', '#c8391f'), lt(0.045, 0.09, '#f7f1e3', '#5fb0d8'), cx(0.13, 0.05, 0.08, '#f0c33a', '#fff8e8')],
};
// Corredores: o que está de cada lado, o que se pode tirar e a que altura da mão. Cada lado: [família, coisas]
const LADOS = [
  [['graos', ['arroz', 'fuba', 'feijao']], ['massas', ['massa', 'oleo', 'arroz']]],
  [['latas', ['sardinha', 'feijao', 'oleo']], ['doces', ['bolachas', 'ginguba', 'leite']]],
  [['bebe', ['agua', 'gasosa', 'mucua']], ['leites', ['leite', 'ovos', 'bolachas']]],
  [['casa', ['sabao', 'fraldas', 'pensos']], ['graos', ['fuba', 'massa', 'feijao']]],
  [['casa', ['fraldas', 'sabao', 'boneca']], ['doces', ['boneca', 'flores', 'bolachas']]],
];
const PLACAS = [['1', 'Arroz · Fuba', 'Feijão · Massa'], ['2', 'Óleo · Enlatados', 'Conservas'], ['3', 'Bolachas · Doces', 'Bebidas'], ['4', 'Leite · Ovos', 'Limpeza'], ['5', 'Bebé · Higiene', 'Brinquedos · Flores']];
const T = (c, t, x, y, px, cor, w, f = EST, p = 800) => { c.fillStyle = cor; c.font = `${p} ${px}px ${f}`; c.fillText(t, x, y, w); };

export function ergue(k, s, L, M) {
  const g = s.g, H = L.H, b = k.gb, q = (x, y, z, w, h, d, c, o) => k.caixa(x, y, z, w, h, d, c, { solido: false, ...o }), br = '#eceee8', cz = '#8f979c', esc = '#3a3f43', pau = '#a9814f', F = new Folheto(1024, 1536, TEL ? 0.6 : 1);
  const poe = (f, x, y, z, yaw = 0, e = 1) => { b.m = MX.makeRotationY(yaw); if (e !== 1) b.m.scale(new THREE.Vector3(e, e, e)); b.m.setPosition(x, y, z); f(b, E0); b.m = null; }, sorte = (i, j) => (((i * 73 + j * 151 + H.semente * 37) * 2654435761 >>> 0) % 1000) / 1000;
  // Uma fila de coisas iguais em grupos, de A para B ao longo de uma prateleira. eixo: 'x' ou 'z'; yaw: para onde olham os rótulos
  const fila = (fam, a, B, y, fixo, eixo, yaw, n0, salta) => { const P = MOLHO[fam]; let p = a, i = n0; while (p < B - 0.05) { const [w, h, , f] = P[floor(sorte(i, n0) * P.length)], n = 3 + floor(sorte(i, n0 + 7) * 4); for (let u = 0; u < n && p + w < B; u++, p += w + 0.006) { const m = p + w / 2; if (salta?.(m) || sorte(i * 9 + u, n0 + 3) < 0.05) continue; eixo === 'z' ? poe(f, fixo, y, m, yaw) : poe(f, m, y, fixo, yaw); } p += 0.03; i++; } };
  const etiqueta = {}, tag = id => etiqueta[id] ||= F.novo(170, 48, etiq(H, L, id));
  s.prod = []; const poeProd = (id, p, n, yaw, pe, py, ty) => { s.prod.push(lugar(k, s, id, p, n, yaw, pe, py)); const nx = sin(yaw), nz = cos(yaw); F.poe(tag(id), p[0] + nx * ty[0], ty[1], p[2] + nz * ty[0], yaw, 0.32, 0.09); };

  // ---------- Casca: barra de cor, tecto com vigas e condutas, luzes compridas ----------
  for (const x of [-14.985, 14.985]) { q(x, 0, 0, 0.03, 0.3, 24, esc); q(x, 3.9, 0, 0.04, 0.7, 24, H.cor); q(x, 3.8, 0, 0.05, 0.1, 24, H.cor2); } q(0, 3.9, -11.985, 30, 0.7, 0.04, H.cor); q(0, 3.8, -11.98, 30, 0.1, 0.05, H.cor2); q(3.15, 3.9, 11.985, 23.7, 0.7, 0.04, H.cor); q(3.15, 3.8, 11.98, 23.7, 0.1, 0.05, H.cor2); q(3, 0, 11.985, 24, 0.3, 0.03, esc);
  for (let z = -9; z <= 9; z += 4.5) q(0, 4.86, z, 30, 0.34, 0.2, '#c9cdca'); for (const x of [-8, 7.2]) k.gb.tube([[x, 4.62, -12], [x, 4.62, 12]], 0.24, TEL ? 7 : 10, col('#d4d8d6'), E0);
  for (const x of [-10.8, -5, -2, 1, 4, 7.4, 11.6]) for (const [z, l] of [[-6.4, 5], [0, 4], [6.6, 5]]) { q(x, 4.5, z, 0.2, 0.07, l, '#dfe3e2'); k.neon(x, 4.475, z, 0.13, 0.025, l - 0.1, '#f6faff', 3.2); }
  s.fo = [[-10, -5.5, 0.92], [0, -6, 0.95], [-1.5, 6, 0.95], [9.6, -5.5, 0.9], [-11, 6.5, 0.85], [11, 6, 0.9]].map(([x, z, f]) => k.foco(x, 4.2, z, 13.5, [1, 0.96, 0.88], f));

  // ---------- Entrada: carrinhos encaixados, calha, antenas, tapete ----------
  q(SAIDA, 0.004, 10.7, 2.5, 0.012, 2, '#33373a', { tipo: 'alcatifa' }); for (const x of [-14.6, -13.35]) q(x, 0.42, 8.35, 0.05, 0.05, 5, H.cor2); s.comboio = []; for (const [x, n] of [[-14.25, 9], [-13.6, 7]]) { for (let i = 0; i < n; i++) { b.m = mat(x, 6.4 + i * 0.27, 0); carrinho(b, H, E0, i < n - 2 || TEL); b.m = null; } k.solido(x, 0, 6 + n * 0.135 + 0.35, 0.62, 1.02, n * 0.27 + 0.95); }
  // A calha separa quem entra de quem sai; na saída, duas antenas que apitam
  for (const y of [0.45, 0.95]) b.tube([[-9, y, 3.6], [-9, y, 9.2]], 0.024, 8, col('#c3c9cc'), E0); for (const z of [3.6, 6.4, 9.2]) k.cilindro(-9, 0, z, 0.035, 1, '#aeb5b9', { solido: false }); k.solido(-9, 0, 6.4, 0.08, 1, 5.7);
  s.ant = []; for (const [x, z, r] of [[-9, 9.65, 0], [-9, 11.7, 0]]) { q(x, 0, z, 0.34, 1.45, 0.035, '#e6e9ea', { yaw: r }); q(x, 0.2, z, 0.24, 1.1, 0.045, '#c4cacc', { yaw: r }); q(x, 0, z, 0.4, 0.1, 0.12, esc, { yaw: r }); k.solido(x, 0, z, 0.36, 1.45, 0.1); } for (const x of [-12.75, -9.28]) { q(x, 0, 9.3, 0.035, 1.45, 0.34, '#e6e9ea'); q(x, 0, 9.3, 0.12, 0.1, 0.4, esc); k.solido(x, 0, 9.3, 0.1, 1.45, 0.36); }
  { const m = new GB(); for (const [x, z] of [[-9, 9.65], [-9, 11.7], [-12.75, 9.3], [-9.28, 9.3]]) m.box(x - 0.05, 1.45, z - 0.05, x + 0.05, 1.56, z + 0.05, [2.6, 0.12, 0.06], null, true); s.luzAnt = k.malha(m.build(), g.M.neon); s.luzAnt.visible = false; }

  // ---------- Caixas ----------
  s.caixas = CAIXAS.map(f => {
    const o = (x, y, z, w, h, d, c, p) => { const [X, Z] = noFr(f, x, z); q(X, y, Z, w, h, d, c, { yaw: f.r, ...p }); }, S = (x, z, w, h, d) => { const [X, Z] = noFr(f, x, z); k.solido(X, 0, Z, w, h, d, f.r); }, aberta = ABERTAS.includes(f.i);
    o(0.75, 0, -1.05, 3.9, 0.94, 0.5, '#d9dcd8'); o(0.75, 0.16, -0.792, 3.9, 0.5, 0.016, H.cor); o(0.75, 0.66, -0.79, 3.9, 0.05, 0.02, H.cor2); o(0.75, 0, -1.05, 3.92, 0.1, 0.52, esc); o(0.75, 0.94, -1.05, 4, 0.05, 0.58, cz, { brilho: 0.4 }); S(0.75, -1.05, 3.9, 0.98, 0.52);
    // Tapete rolante, leitor com vidro e bacia dos sacos
    o(-0.42, 0.985, -1.05, 1.5, 0.02, 0.44, '#1c1f21'); for (let i = 0; i < 7; i++) o(-1.06 + i * 0.21, 1.003, -1.05, 0.012, 0.004, 0.44, '#33383b'); for (const z of [-1.29, -0.81]) o(-0.42, 0.985, z, 1.54, 0.035, 0.03, '#b9c0c4', { brilho: 0.5 }); o(0.86, 0.985, -1.03, 0.36, 0.016, 0.34, '#11161a', { brilho: 0.9 }); { const [X, Z] = noFr(f, 0.86, -1.03); k.neon(X, 1.0, Z, 0.2, 0.003, 0.015, '#ff3020', 1.6, f.r); }
    o(2.28, 0.985, -1.05, 0.8, 0.016, 0.5, '#a9b0b3', { brilho: 0.5 }); o(2.68, 0.985, -1.05, 0.03, 0.16, 0.5, '#b9c0c4'); const R = registo(k, g, f);
    // Coluna com o número, aceso só onde há gente
    { const [X, Z] = noFr(f, -1.1, -1.12); k.cilindro(X, 0.98, Z, 0.025, 1.42, '#9aa2a6', { solido: false }); q(X, 2.3, Z, 0.36, 0.42, 0.13, aberta ? H.cor : '#6a7074'); if (aberta) for (const e of [-1, 1]) k.neon(X, 2.3, Z + e * 0.07, 0.37, 0.018, 0.012, '#7dff9a', 1.6); const num = on => (c, W, Q) => { c.fillStyle = on ? H.cor : '#6a7074'; c.fillRect(0, 0, W, Q); c.textAlign = 'center'; c.textBaseline = 'middle'; T(c, 'CAIXA', W / 2, 18, 22, '#fff', W - 8); T(c, String(f.i + 1), W / 2, 68, 80, on ? H.cor2 : '#aeb4b8', W, LET, 400); }, n = F.novo(96, 112, num(aberta)); R.placa = on => F.pinta(n, num(on)); for (const e of [0, PI]) F.poe(n, X, 2.52, Z + (e ? -1 : 1) * 0.067, e, 0.34, 0.4); }
    if (!aberta) {
      const aviso = (c, W, Q) => { const e = W / 200; c.fillStyle = '#c8241c'; c.fillRect(0, 0, W, Q); c.textAlign = 'center'; c.textBaseline = 'middle'; T(c, 'CAIXA FECHADA', W / 2, 25 * e, 28 * e, '#fff', W - 12 * e); T(c, 'Vai à do lado', W / 2, 49 * e, 17 * e, '#ffd9c9', W - 12 * e, EST, 600); }, [X, Z] = noFr(f, -0.4, -1.05), [A, B] = noFr(f, -1.05, 0.25), corda = G => G.tube([[A + 0.96, 0.9, B], [A + 0.4, 0.78, B], [A - 0.5, 0.78, B], [A - 1, 0.9, B]], 0.018, 6, col('#c8241c'), E0);
      if (f.i && f.i !== 3) { F.poe(F.novo(200, 64, aviso), X, 1.17, Z, 0, 0.5, 0.17, true); q(X, 1.0, Z, 0.5, 0.09, 0.02, esc); corda(b); k.solido(A, 0, B, 2, 1, 0.08); }
      else { /* as caixas 1 e 4 abrem quando alguém lá faz o turno: papel e corda à parte, para se poderem tirar */ const G = new GB(); corda(G); G.box(X - 0.25, 1.0, Z - 0.01, X + 0.25, 1.09, Z + 0.01, col(esc), E0); const L = [k.malha(G.build(), g.M.sala), ...[0, PI].map(e => k.quadro(X, 1.17, Z + (e ? -0.004 : 0.004), e, 0.5, 0.17, aviso, { brilho: 0.12 }))], C = s.colisor(A, 0.5, B, 1, 0.5, 0.04); R.abreCaixa = on => { for (const m of L) m.visible = !on; C.setEnabled(!on); R.placa(on); }; }
    }
    // Cadeira de quem lá está, divisória baixa para a caixa seguinte, com pastilhas e revistas à vista
    { const [X, Z] = noFr(f, 0.55, -1.95); k.cilindro(X, 0, Z, 0.03, 0.55, esc, { solido: false }); k.cilindro(X, 0.55, Z, 0.19, 0.06, '#2a2e31', { solido: false }); } o(0.75, 0, -2.3, 3.4, 1.05, 0.08, '#dfe2dd'); o(0.75, 1.05, -2.3, 3.44, 0.05, 0.12, H.cor2); S(0.75, -2.3, 3.4, 1.1, 0.1);
    if (f.i < 3) { for (const y of [0.3, 0.62]) { o(-0.1, y, -2.42, 1.5, 0.02, 0.16, '#b9c0c4'); for (let i = 0; i < 9; i++) { const [X, Z] = noFr(f, -0.75 + i * 0.16, -2.43), P = MOLHO.doces[floor(sorte(i, f.i * 5 + y * 10) * 4)]; poe(P[3], X, y + 0.02, Z, f.r + PI, 0.8); } } o(1.5, 0.35, -2.36, 1.1, 0.62, 0.03, esc); for (let i = 0; i < 4; i++) o(1.12 + i * 0.26, 0.5 + (i % 2) * 0.02, -2.385, 0.2, 0.28, 0.012, ['#c8391f', '#1c62b8', '#f0b429', '#2f8f5a'][(i + f.i) % 4]); }
    return Object.assign({}, f, R, { fr: { x: f.x, z: f.z, r: f.r }, aberta, gav: 0, gavQ: 0 });
  });
  // Do lado de lá da última caixa: vedação, plantas e a saída por dentro da loja
  q(7.3, 0, 4.2, 2.5, 1.0, 0.1, '#dfe2dd'); q(7.3, 1.0, 4.2, 2.54, 0.05, 0.14, H.cor2); k.solido(7.3, 0, 4.2, 2.6, 1.05, 0.14); for (const x of [6.6, 7.4, 8.1]) { k.cilindro(x, 0, 4.75, 0.2, 0.42, '#c9a27a', { solido: false }); b.sphere(x, 0.72, 4.75, 0.27, 0.38, 0.27, col('#3f7a35'), E0, 8, 6); } k.solido(7.35, 0, 4.75, 2, 0.8, 0.4);

  // ---------- Cinco estantes duplas ----------
  const [G0, G1] = GZ, GL = G1 - G0, GM = (G0 + G1) / 2, NY = [0.14, 0.52, 0.9, 1.28, 1.66], VI = 2;
  GONDOLAS.forEach((X, i) => {
    q(X, 0, GM, 0.9, 0.14, GL, esc); q(X, 0.14, GM, 0.05, 1.9, GL, '#d4d8d4'); q(X, 2.02, GM, 0.12, 0.06, GL, H.cor); k.solido(X, 0, GM, 0.9, 2.05, GL); for (let z = G0; z <= G1 + 0.01; z += GL / 7) q(X, 0.14, z, 0.86, 1.88, 0.025, '#c3c8c5');
    for (const l of [-1, 1]) {
      const [fam, itens] = LADOS[i][l < 0 ? 0 : 1], yaw = l * PI / 2, fx = X + l * 0.29, zi = itens.map((_, j) => G0 + 1.5 + j * 2.8);
      NY.forEach((y, j) => { const w = j > 3 ? 0.32 : 0.42; if (j) q(X + l * (0.02 + w / 2), y - 0.02, GM, w, 0.02, GL, '#e4e7e2'); q(X + l * (0.02 + (j ? w : 0.42)), y - 0.045, GM, 0.012, 0.05, GL, j === VI ? H.cor : H.cor2); const n = i * 40 + (l > 0 ? 20 : 0) + j; if (TEL && j === 4) return; fila(fam, G0 + 0.05, G1 - 0.05, y, X + l * (j > 3 ? 0.22 : 0.3), 'z', yaw, n, j === VI ? m => zi.some(z => abs(m - z) < 0.4) : null); });
      // À altura da mão: três de cada, com etiqueta
      itens.forEach((id, j) => { const o = COISA[id], z = zi[j], y = NY[VI]; for (let u = -1; u <= 1; u++) poe(o.d, X + l * 0.16, y, z + u * o.w * 1.16, yaw); poeProd(id, [X + l * 0.33, y, z], [0, 0, 1], yaw, [X + l * 0.86, z], -yaw, [0.125, y - 0.02]); });
    }
    // Topos: pilha em promoção, virada para as caixas e para os frios
    for (const [z, d, fam] of [[G1 + 0.24, 1, 'bebe'], [G0 - 0.24, -1, 'latas']]) { q(X, 0, z, 0.86, 0.12, 0.42, esc); for (let j = 0; j < 4; j++) { q(X, 0.12 + j * 0.42, z, 0.84, 0.02, 0.4, '#e4e7e2'); fila(LADOS[(i + j) % 5][d > 0 ? 1 : 0][0] || fam, X - 0.4, X + 0.4, 0.14 + j * 0.42, z + d * 0.1, 'x', d > 0 ? 0 : PI, i * 11 + j + (d > 0 ? 300 : 400)); } q(X, 1.8, z, 0.86, 0.2, 0.42, H.cor); k.solido(X, 0, z, 0.86, 2, 0.42); }
    // Placa do corredor, pendurada
    { const [n, a, B] = PLACAS[i], p = F.novo(256, 116, (c, W, Q) => { c.fillStyle = H.cor; c.fillRect(0, 0, W, Q); c.fillStyle = H.cor2; c.fillRect(0, 0, 76, Q); c.textAlign = 'center'; c.textBaseline = 'middle'; T(c, n, 38, 62, 92, H.cor, 70, LET, 400); c.textAlign = 'left'; T(c, a, 88, 38, 32, '#fff', W - 96); T(c, B, 88, 80, 32, '#fff', W - 96); }), x = X + 1.5 - (i > 3 ? 0 : 0); F.poe(p, x, 3.28, 0.6, 0, 1.55, 0.7, true); for (const u of [-0.6, 0.6]) q(x + u, 3.63, 0.6, 0.012, 1.25, 0.012, esc); }
  });

  // ---------- Fruta e legumes ----------
  const FR = [['#e0962c', '#c8452a', 0.05], ['#d8321f', null, 0.042], ['#7fae3a', null, 0.05], ['#e6bf2e', null, 0.045], ['#6f9a35', null, 0.035], ['#e8932a', null, 0.046], ['#5b2f4a', null, 0.05], ['#c9a27a', null, 0.05]];
  const caixote = (x, y, z, w, d, incl, k0, yaw) => { const [c, c2, r] = FR[k0 % FR.length]; b.m = MX.makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationX(incl)).setPosition(x, y, z); b.box(-w / 2, 0, -d / 2, w / 2, 0.03, d / 2, col(pau), E0, true); for (const e of [-1, 1]) { b.box(e * w / 2 - 0.012, 0, -d / 2, e * w / 2 + 0.012, 0.13, d / 2, col('#c49a62'), E0, true); b.box(-w / 2, 0, e * d / 2 - 0.012, w / 2, 0.13, e * d / 2 + 0.012, col('#c49a62'), E0, true); } const n = floor(w / (r * 2.15)), m = floor(d / (r * 2.15)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = sorte(i + k0 * 9, j); if (a < 0.06) continue; b.sphere(-w / 2 + (i + 0.5) * w / n, 0.1 + a * 0.035, -d / 2 + (j + 0.5) * d / m, r, r * 0.95, r, c2 && a > 0.5 ? col(c2) : shade(c, 0.86 + a * 0.24), E0, TEL ? 5 : 6, 3); } b.m = null; };
  for (let i = 0; i < 9; i++) { const z = -8.4 + i * 1.24; caixote(-14.36, 0.72, z, 1.16, 0.62, 0.3, i + H.semente, PI / 2); caixote(-14.7, 1.12, z, 1.16, 0.42, 0.42, i * 3 + 1, PI / 2); } q(-14.45, 0, -3.44, 0.85, 0.6, 11.2, '#8a6238', { tipo: 'madeira' }); q(-14, 0.14, -3.44, 0.03, 0.34, 11.2, '#a9814f', { tipo: 'madeira' }); k.solido(-14.4, 0, -3.44, 1, 1.2, 11.2); q(-14.86, 1.6, -3.44, 0.2, 0.5, 11.2, '#2f6f35'); for (const z of [-7, -3.4, 0.2]) k.neon(-14.6, 1.98, z, 0.5, 0.03, 3, '#fff0d0', 1.7);
  { const X = -10.5; q(X, 0, -4, 2, 0.62, 6.6, '#8a6238', { tipo: 'madeira' }); for (const e of [-1, 1]) q(X + e * 1.01, 0.12, -4, 0.02, 0.38, 6.6, H.cor); for (let i = 0; i < 5; i++) for (const e of [-1, 1]) caixote(X + e * 0.5, 0.68, -6.64 + i * 1.32, 1.24, 0.86, 0.2, i * 2 + (e > 0 ? 5 : 2), e * PI / 2); k.solido(X, 0, -4, 2, 0.95, 6.6); }
  poeProd('fruta', [-9.72, 0.86, -5.98], [0, 0, 1], PI / 2, [-9.02, -5.98], -PI / 2, [0.26, 0.6]); poeProd('banana', [-9.72, 0.86, -3.34], [0, 0, 1], PI / 2, [-9.02, -3.34], -PI / 2, [0.26, 0.6]); poeProd('legumes', [-14.05, 0.9, -5.92], [0, 0, 1], PI / 2, [-13.45, -5.92], -PI / 2, [0.1, 0.52]); poeProd('fruta', [-14.05, 0.9, -2.2], [0, 0, 1], PI / 2, [-13.45, -2.2], -PI / 2, [0.1, 0.52]);
  // Balança pendurada e cachos de banana num pau
  k.cilindro(-10.5, 2.0, -4, 0.012, 2.6, esc, { solido: false }); b.lathe(-10.5, -4, [[0.001, 1.52], [0.2, 1.56], [0.22, 1.62]], 12, col('#c3c9cc'), E0); k.cilindro(-10.5, 1.78, -4, 0.13, 0.24, H.cor2, { solido: false }); for (const e of [-0.19, 0.19]) q(-10.5 + e, 1.62, -4, 0.006, 0.34, 0.006, esc);

  // ---------- Padaria, à esquerda, antes dos carrinhos ----------
  q(-14.5, 0, 4.1, 0.9, 0.86, 2.5, '#7a5232', { tipo: 'madeira' }); q(-14.5, 0.86, 4.1, 0.96, 0.04, 2.56, '#4a3020', { tipo: 'madeira', brilho: 0.3 }); q(-14.9, 0.9, 4.1, 0.1, 1.5, 2.5, '#5b3a22', { tipo: 'madeira' }); for (const y of [1.3, 1.7]) { q(-14.68, y, 4.1, 0.42, 0.025, 2.4, '#a9814f', { tipo: 'madeira' }); for (let i = 0; i < 16; i++) poe(COISA.pao.d, -14.66 + (i % 2) * 0.05, y + 0.025, 3.02 + i * 0.145, PI / 2, 1.05); } for (const z of [3.35, 4.1, 4.85]) { q(-14.4, 0.9, z, 0.56, 0.09, 0.62, '#c49a62'); q(-14.4, 0.93, z, 0.5, 0.075, 0.56, '#f3eee0'); for (let i = 0; i < 10; i++) if (z !== 4.1 || i > 4) poe(COISA.pao.d, -14.52 + (i / 5 | 0) * 0.22, 1.0, z - 0.2 + (i % 5) * 0.1, PI / 2); } k.solido(-14.5, 0, 4.1, 0.95, 2.3, 2.56); poeProd('pao', [-14.2, 1.0, 4.1], [0, 0, 1], PI / 2, [-13.62, 4.1], -PI / 2, [0.195, 0.84]); k.neon(-14.5, 2.36, 4.1, 0.6, 0.03, 2.3, '#ffd9a0', 1.8);

  // ---------- Frios ao longo da parede do fundo ----------
  const frio = (x0, x1, fam, itens) => { const w = x1 - x0, xm = (x0 + x1) / 2; q(xm, 0, -11.5, w, 0.34, 0.95, '#e6eaec'); q(xm, 0.34, -11.9, w, 1.75, 0.12, '#dfe5e8', { brilho: 0.3 }); q(xm, 2.05, -11.6, w, 0.24, 0.8, H.cor); k.neon(xm, 2.0, -11.24, w - 0.1, 0.03, 0.04, '#dff2ff', 2); k.neon(xm, 0.5, -11.83, w - 0.1, 1.45, 0.008, '#cfe6ef', 0.12); for (const x of [x0, x1]) { q(x, 0, -11.52, 0.05, 2.28, 0.96, '#cfd6d9'); } q(xm, 0.1, -11.02, w, 0.14, 0.015, esc); k.solido(xm, 0, -11.5, w, 2.3, 0.96);
    const xi = itens.map((_, j) => x0 + w * (j + 0.5) / itens.length); [0.36, 0.72, 1.06, 1.42].forEach((y, j) => { if (j) q(xm, y - 0.02, -11.56 - j * 0.03, w - 0.08, 0.02, 0.56 - j * 0.05, '#c3ccd0', { brilho: 0.4 }); fila(fam, x0 + 0.06, x1 - 0.06, y, -11.36 - j * 0.045, 'x', 0, 500 + j + floor(xm * 7) + 140, j === 2 ? m => xi.some(x => abs(m - x) < 0.36) : null); });
    itens.forEach((id, j) => { const o = COISA[id], y = 1.06; for (let u = -1; u <= 1; u++) poe(o.d, xi[j] + u * o.w * 1.16, y, -11.62); poeProd(id, [xi[j], y, -11.42], [1, 0, 0], 0, [xi[j], -10.62], PI, [0.1, y - 0.03]); }); };
  frio(-13.8, -9, 'leites', ['leite', 'ovos', 'agua']); frio(-8.8, -4, 'bebe', ['gasosa', 'mucua', 'kissangua']);
  // Talho e peixaria: balcão com gelo atrás do vidro, balança e azulejo
  { const x0 = -3.4, x1 = 5.4, xm = 1; k.caixa(xm, 0, -11.99, 9.2, 3.6, 0.06, '#f2f4f2', { tipo: 'azulejo', solido: false }); q(xm, 0, -10.75, x1 - x0, 0.72, 0.9, '#dfe5e8'); q(xm, 0.1, -10.29, x1 - x0, 0.4, 0.015, H.cor); q(xm, 0.5, -10.285, x1 - x0, 0.05, 0.02, H.cor2); q(xm, 0.72, -10.75, x1 - x0, 0.05, 0.9, '#c3ccd0', { brilho: 0.5 }); k.solido(xm, 0, -10.75, x1 - x0, 1.05, 0.9); b.m = MX.makeRotationX(-0.12).setPosition(xm, 0.8, -10.72); b.box(-4.35, 0, -0.38, 4.35, 0.04, 0.4, col('#eaf4f8'), [0, 0.7, 0, 0], true); b.m = null; for (let i = 0; i < 70; i++) { const x = x0 + 0.12 + sorte(i, 5) * 8.5, z = -11.08 + sorte(i, 9) * 0.7; b.cbox(x, 0.85, z, 0.05, 0.03, 0.05, col('#f4fbff'), [0, 0.8, 0, 0]); }
    for (let i = 0; i < 22; i++) { const x = x0 + 0.3 + i * 0.185, z = -10.95 + (i % 3) * 0.2; if (abs(x + 1.4) < 0.42 && z > -10.7) continue; const c = ['#6f8c9a', '#c4604e', '#8f9a8c', '#b9c4c8'][i % 4]; b.m = MX.makeRotationY(0.25 + (i % 2) * 0.12).setPosition(x, 0.875, z); b.sphere(0, 0, 0, 0.05, 0.028, 0.17, col(c), [0, 0.5, 0, 0], 8, 5); b.sphere(0, -0.006, 0.01, 0.044, 0.026, 0.15, col('#dfe4e2'), [0, 0.4, 0, 0], 7, 4); b.box(-0.05, -0.006, -0.23, 0.05, 0.006, -0.15, col(c), E0, true); b.m = null; } for (let i = 0; i < 9; i++) { const x = 1.5 + i * 0.42; if (abs(x - 3.2) < 0.45) continue; q(x, 0.85, -10.95, 0.34, 0.03, 0.24, '#f3f1ea'); b.sphere(x, 0.91, -10.95, 0.12, 0.05, 0.085, col(i % 3 ? '#a83a32' : '#eac39a'), [0, 0.25, 0, 0], 9, 6); if (i % 3) b.box(x - 0.1, 0.935, -11, x + 0.1, 0.955, -10.985, col('#f0ddd0'), E0); }
    q(xm, 1.34, -10.42, x1 - x0, 0.03, 0.34, '#dfe8ea', { brilho: 0.8 }); for (const x of [x0 + 0.02, xm, x1 - 0.02]) q(x, 0.77, -10.32, 0.03, 0.58, 0.03, '#b9c0c4', { brilho: 0.6 }); k.neon(xm, 1.31, -10.42, x1 - x0 - 0.1, 0.02, 0.05, '#fff4e4', 1.8); q(0.9, 1.37, -10.45, 0.34, 0.06, 0.26, '#c3c9cc', { brilho: 0.4 }); q(0.9, 1.43, -10.52, 0.3, 0.2, 0.04, esc); k.neon(0.9, 1.5, -10.498, 0.2, 0.07, 0.004, '#7dffb0', 1.2);
    poeProd('peixef', [-1.4, 0.875, -10.42], [1, 0, 0], 0, [-1.4, -9.72], PI, [0.14, 0.62]); poeProd('frango', [3.2, 0.875, -10.42], [1, 0, 0], 0, [3.2, -9.72], PI, [0.14, 0.62]); for (const x of [-2.4, 0, 3.6]) { q(x, 2.05, -11.85, 1.3, 0.03, 0.03, '#b9c0c4'); for (let i = 0; i < 4; i++) q(x - 0.45 + i * 0.3, 1.62 + (i % 2) * 0.08, -11.85, 0.04 + (i % 3) * 0.03, 0.4, 0.02, i % 2 ? '#c3c9cc' : '#8a6238', { brilho: 0.4 }); } }

  // ---------- Armazém: paletes à direita ----------
  const palete = (x, z, f) => { for (const e of [-0.45, 0, 0.45]) q(x, 0, z + e, 1.2, 0.09, 0.1, '#a9814f', { tipo: 'madeira' }); q(x, 0.09, z, 1.2, 0.03, 1.1, '#c49a62', { tipo: 'madeira' }); f(x, z); };
  const sacas = (c, fx, n) => (x, z) => { for (let j = 0; j < n; j++) for (let i = 0; i < 6; i++) { const a = x - 0.38 + (i % 3) * 0.38, d = z - 0.26 + (i / 3 | 0) * 0.52, y = 0.22 + j * 0.17; b.sphere(a, y, d, 0.205, 0.1, 0.28, shade(c, 0.9 + sorte(i, j) * 0.14), E0, TEL ? 7 : 9, 5); if (d > z || j === n - 1) q(a, y - 0.03, d, 0.2, 0.11, 0.53, fx); } k.solido(x, 0, z, 1.2, 0.2 + n * 0.17, 1.1); }, packs = (c, t, n) => (x, z) => { for (let j = 0; j < n; j++) for (let i = 0; i < 6; i++) { const a = x - 0.39 + (i % 3) * 0.39, d = z - 0.27 + (i / 3 | 0) * 0.54, y = 0.12 + j * 0.29; q(a, y, d, 0.36, 0.2, 0.5, c, { brilho: 0.5 }); for (let u = 0; u < 6; u++) k.cilindro(a - 0.12 + (u % 3) * 0.12, y + 0.2, d - 0.12 + (u / 3 | 0) * 0.24, 0.035, 0.07, t, { solido: false, lados: 6 }); } k.solido(x, 0, z, 1.2, 0.14 + n * 0.29, 1.1); };
  palete(9.6, -8.6, sacas('#f1ead6', '#c8391f', 6)); palete(11.6, -8.6, sacas('#e2d0a8', '#2f6f4a', 5)); palete(13.6, -8.6, sacas('#2a2a2c', '#6a6a6e', 4)); palete(9.6, -5.8, packs('#a9d0dc', '#1c62b8', 4)); palete(11.6, -5.8, packs('#e08a4a', '#c8391f', 4)); palete(13.6, -5.8, sacas('#d8b98a', '#5b3a22', 5));
  poeProd('arroz', [8.62, 0.9, -8.6], [0, 0, 1], -PI / 2, [8.12, -8.6], PI / 2, [0.12, 0.82]); q(8.66, 0, -8.6, 0.42, 0.88, 0.9, '#8a6238', { tipo: 'madeira' }); k.solido(8.66, 0, -8.6, 0.42, 0.9, 0.9);

  // ---------- Electrodomésticos e casa, à direita ----------
  q(11.8, 0.004, 3.4, 6.2, 0.01, 9.2, shade(H.cor, 0.5), { tipo: 'alcatifa' }); const ELE = (x, z, w, h, d, c, f, yaw) => { k.caixa(x, 0, z, w, h, d, c, { yaw, brilho: 0.35 }); f?.(); };
  for (let i = 0; i < 4; i++) { const z = -1.2 + i * 0.86, c = i % 2 ? '#c3c9cc' : '#f1f3f3'; ELE(14.6, z, 0.72, 1.75, 0.72, c); q(14.235, 1.16, z, 0.012, 0.015, 0.7, esc); q(14.22, 1.25, z - 0.27, 0.03, 0.3, 0.025, '#8f979c'); q(14.22, 0.6, z - 0.27, 0.03, 0.4, 0.025, '#8f979c'); }
  for (let i = 0; i < 3; i++) { const z = 2.6 + i * 0.8; ELE(14.62, z, 0.66, 0.88, 0.66, i === 1 ? '#3a3f43' : '#f1f3f3'); if (i < 2) { q(14.62, 0.88, z, 0.62, 0.02, 0.62, esc); for (const a of [-0.15, 0.15]) for (const d of [-0.15, 0.15]) k.cilindro(14.62 + a, 0.9, z + d, 0.08, 0.02, '#17181a', { solido: false, lados: 10 }); q(14.285, 0.16, z, 0.012, 0.44, 0.5, '#17181a', { brilho: 0.8 }); } else { b.m = MX.makeRotationZ(PI / 2).setPosition(14.29, 0.46, z); b.lathe(0, 0, [[0.21, 0], [0.24, 0.02], [0.17, 0.035]], 16, col('#9aa2a6'), [0, 0.6, 0, 0]); b.lathe(0, 0, [[0.001, 0.03], [0.17, 0.03]], 16, col('#1a2024'), [0, 0.9, 0, 0]); b.m = null; } }
  // Parede de televisões: três ecrãs acesos
  q(14.93, 1.15, 7.6, 0.05, 2.3, 4.6, esc); s.tvs = []; for (const [z, y, w] of [[6.3, 1.9, 1.5], [8.1, 1.95, 1.75], [6.6, 2.85, 0.95], [8.4, 3.0, 0.8]]) { q(14.86, y - w * 0.3, z, 0.06, w * 0.6, w * 1.04, '#0d0e10'); const m = F.novo(150, 88, (c, W, Q) => { const f = c.createLinearGradient(0, 0, 0, Q); f.addColorStop(0, '#f0a04a'); f.addColorStop(0.55, '#d8482a'); f.addColorStop(0.56, '#1c4a6b'); f.addColorStop(1, '#0a2438'); c.fillStyle = f; c.fillRect(0, 0, W, Q); c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(W * (0.3 + (z % 1) * 0.5), Q * 0.5, 13, PI, 0); c.fill(); c.fillStyle = 'rgba(0,0,0,.5)'; for (let i = 0; i < 9; i++) { const h = 8 + sorte(i, z * 10 | 0) * 24; c.fillRect(i * 18, Q * 0.55 - h, 13, h); } }); s.tvs.push(m); F.poe(m, 14.826, y, z, -PI / 2, w, w * 0.56); }
  // Sala montada: sofá, tapete, mesa; ventoinhas e fogareiros numa mesa
  { const x = 11.4, z = 0.4; k.caixa(x, 0.12, z, 2, 0.32, 0.85, H.cor, { tipo: 'tecido', solido: false }); q(x, 0.44, z - 0.34, 2, 0.46, 0.2, shade(H.cor, 0.85), { tipo: 'tecido' }); for (const e of [-0.95, 0.95]) q(x + e, 0.12, z, 0.2, 0.52, 0.88, shade(H.cor, 0.8), { tipo: 'tecido' }); q(x - 0.6, 0.44, z + 0.02, 0.4, 0.34, 0.14, H.cor2, { tipo: 'tecido', yaw: 0.3 }); k.solido(x, 0, z - 0.1, 2.1, 0.75, 0.9); q(x, 0.014, z + 1.35, 2.4, 0.012, 1.4, H.cor2, { tipo: 'alcatifa' }); q(x, 0.32, z + 1.4, 1, 0.04, 0.55, '#7a5232', { tipo: 'madeira' }); for (const a of [-0.42, 0.42]) for (const d of [-0.2, 0.2]) q(x + a, 0, z + 1.4 + d, 0.05, 0.32, 0.05, '#4a3020'); k.solido(x, 0, z + 1.4, 1, 0.36, 0.55); }
  { const x = 11.4, z = 4.5; q(x, 0, z, 2.4, 0.74, 0.9, '#dfe2dd'); q(x, 0.74, z, 2.5, 0.04, 1, '#7a5232', { tipo: 'madeira' }); k.solido(x, 0, z, 2.5, 0.8, 1); for (let i = 0; i < 3; i++) { const X = x - 0.85 + i * 0.5; k.cilindro(X, 0.78, z - 0.1, 0.11, 0.03, esc, { solido: false }); k.cilindro(X, 0.81, z - 0.1, 0.015, 0.22, '#8f979c', { solido: false }); b.m = MX.makeRotationX(PI / 2).setPosition(X, 1.16, z - 0.06); b.lathe(0, 0, [[0.17, -0.03], [0.18, 0], [0.17, 0.03]], 14, col(['#c8391f', '#f1f3f3', '#1c62b8'][i]), E0); for (let u = 0; u < 3; u++) { const a = u * 2.09; b.quad([cos(a) * 0.03, 0, sin(a) * 0.03], [cos(a + 0.5) * 0.15, 0.01, sin(a + 0.5) * 0.15], [cos(a) * 0.155, 0.02, sin(a) * 0.155], [cos(a - 0.2) * 0.1, 0.01, sin(a - 0.2) * 0.1], [0, 1, 0], UV, col('#dfe5e8'), E0); } b.m = null; } for (let i = 0; i < 3; i++) { const X = x + 0.55 + (i % 2) * 0.35, r = 0.13 - i * 0.02; b.lathe(X, z + (i - 1) * 0.26, [[0.001, 0.78], [r, 0.78], [r * 1.05, 0.78 + r * 1.2], [r * 0.95, 0.78 + r * 1.2], [0.02, 0.78 + r * 1.35], [0.02, 0.8 + r * 1.55], [0.001, 0.8 + r * 1.55]], 12, col(['#9aa2a6', '#c8391f', '#3a3f43'][i]), [0, 0.5, 0, 0]); } }
  // Balcão de quem vende e manda entregar
  k.caixa(BALCAO2.x, 0, BALCAO2.z, 2.4, 0.98, 0.6, '#dfe2dd'); q(BALCAO2.x, 0.2, BALCAO2.z - 0.31, 2.4, 0.5, 0.02, H.cor); q(BALCAO2.x, 0.98, BALCAO2.z, 2.5, 0.05, 0.68, '#4a3020', { tipo: 'madeira', brilho: 0.3 }); { const X = BALCAO2.x + 0.7, Z = BALCAO2.z - 0.12, p = '#1b1f22'; q(X, 1.03, Z, 0.2, 0.014, 0.15, '#3a4247'); q(X, 1.044, Z, 0.045, 0.14, 0.02, '#3a4247'); q(X, 1.15, Z + 0.02, 0.5, 0.3, 0.026, p); q(X, 1.165, Z + 0.036, 0.468, 0.268, 0.006, '#2a6f93', { brilho: 0.8 }); q(X, 1.03, BALCAO2.z + 0.17, 0.4, 0.018, 0.14, p); q(X, 1.048, BALCAO2.z + 0.17, 0.37, 0.004, 0.115, '#60696e'); } /* o computador de quem vende: ecrã com pé e teclado */ q(BALCAO2.x - 0.6, 1.03, BALCAO2.z, 0.3, 0.02, 0.22, '#efe9d8');

  // ---------- Placas grandes na barra de cor ----------
  const car = {};
  const faixa = (t, x, y, z, yaw, w, cor = '#ffffff') => { const p = F.novo(min(512, max(150, t.length * 26)), 56, (c, W, Q) => { c.clearRect(0, 0, W, Q); c.textAlign = 'center'; c.textBaseline = 'middle'; T(c, t, W / 2, Q * 0.54, 46, cor, W - 12, LET, 400); }); F.poe(p, x, y, z, yaw, w, w * 56 / p[2]); };
  faixa('FRUTA E LEGUMES', -14.955, 4.25, -3.4, PI / 2, 4.6); faixa('PADARIA', -14.955, 4.25, 4.1, PI / 2, 2.2, H.cor2); faixa('FRIOS E BEBIDAS', -8.9, 4.25, -11.955, 0, 4.6); faixa('TALHO E PEIXARIA', 1, 4.25, -11.955, 0, 5, H.cor2); faixa('ARMAZÉM', 11.6, 4.25, -11.955, 0, 2.6); faixa('CASA E ELECTRO', 14.955, 4.25, 3.6, -PI / 2, 4.4); faixa('OBRIGADO! VOLTA SEMPRE', 1.5, 4.25, 11.955, PI, 6.2, H.cor2);
  { const p = F.novo(512, 100, (c, W, Q) => { c.fillStyle = H.cor; c.fillRect(0, 0, W, Q); distintivo(c, 56, Q / 2, 44, H); c.textAlign = 'left'; c.textBaseline = 'middle'; T(c, H.nome, 116, Q * 0.54, 74, '#fff', W - 126, LET, 400); }); F.poe(p, -2, 3.5, 7.1, 0, 5.2, 1.02, true); for (const u of [-2.4, 2.4]) q(-2 + u, 4, 7.1, 0.014, 0.9, 0.014, esc); }
  // Cartazes nas paredes que ficavam vazias
  for (const [i, x, y, z, a, w] of [[3, 14.96, 2.45, -7.2, -PI / 2, 2.4], [0, -14.96, 2.75, -10.6, PI / 2, 1.7], [2, -2.6, 2.4, 11.95, PI, 2.2], [1, 2.2, 2.4, 11.95, PI, 2.2], [3, 7, 2.4, 11.95, PI, 2.2]]) { const e = sin(a) * 0.02, o = cos(a) * 0.02; q(x - e, y - w / 2 - 0.05, z - o, abs(cos(a)) > 0.5 ? w + 0.1 : 0.03, w + 0.1, abs(cos(a)) > 0.5 ? 0.03 : w + 0.1, H.cor); F.poe(car[i] ||= F.novo(256, 256, cartaz(H, i)), x, y, z, a, w, w); }
  // Promoção do dia: papel grande à entrada dos corredores
  s.promo = F.novo(256, 160, promo(H, COISA[L.dia().id].n, L.normal(L.dia().id), L.preco(L.dia().id))); s.dPromo = L.dia().d; for (const x of [-9.2, 7.2]) { F.poe(s.promo, x, 2.95, 1.5, 0, 1.5, 0.94, true); for (const u of [-0.6, 0.6]) q(x + u, 3.4, 1.5, 0.012, 1.45, 0.012, esc); }
  { const p = F.novo(230, 150, (c, W, Q) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, W, Q); c.fillStyle = H.cor; c.fillRect(0, 0, W, 34); c.textAlign = 'center'; c.textBaseline = 'middle'; T(c, 'LEVA UM CARRINHO', W / 2, 18, 25, '#fff', W - 12); T(c, 'Cabem 24 coisas', W / 2, 60, 27, '#1c1410', W - 16); T(c, 'Paga-se nas caixas', W / 2, 92, 23, '#4a3020', W - 16, EST, 600); T(c, 'e leva-se até ao carro', W / 2, 120, 23, '#4a3020', W - 16, EST, 600); }); F.poe(p, -14.96, 2.2, 8.4, PI / 2, 1.9, 1.24); }
  F.cola(k, 0.16); s.folheto = F; s.tagDe = etiqueta;

  // ---------- Gente ----------
  s.fan = null; s.gav = s.gavQ = 0; s.vidros = []; const quer = p => () => !M.manda.vazia && Math.random() < p, U = `hiper${H.semente}`;
  ABERTAS.forEach((i, j) => { const c = s.caixas[i], [nome, look, v] = H.caixas[j], [x, z] = noFr(c.fr, SITIO.dono[0], SITIO.dono[1]); c.nome = nome; c.oDono = k.pessoa({ x, z, yaw: c.r, look, variante: v, nome, olha: true }); });
  s.oGuarda = k.pessoa({ x: -7.9, z: 9.9, yaw: -PI / 2 - 0.35, look: 'segur1', variante: H.semente, nome: H.seg, olha: true, amigo: false }); s.oVende = k.pessoa({ x: BALCAO2.x, z: BALCAO2.z + 0.75, yaw: PI, look: 'func1', variante: H.semente, nome: H.vende, olha: true, r: 2.3, texto: 'Móveis e electrodomésticos', faz: e => s.def.loja.vende(s, e) });
  s.fregues = [
    { x: -9.0, z: -4.7, yaw: -PI / 2, look: 'mama4', modo: 'olha', p: 0.8 }, { x: -4.55, z: -5.6, yaw: PI / 2, look: 'func3', modo: 'olha', p: 0.7 }, { x: 0.95, z: -2.4, yaw: -PI / 2, look: 'jov5', modo: 'telefona', p: 0.6 }, { x: 0.4, z: -9.45, yaw: PI, look: 'kotab', modo: 'olha', p: 0.8 }, { x: 11.6, z: 6.4, yaw: PI / 2, look: 'jov3', modo: 'olha', p: 0.7 }, { x: -7.4, z: -10.3, yaw: PI, look: 'jov8', modo: 'olha', p: 0.5 },
  ].map(o => k.pessoa({ ...o, quando: quer(o.p) }));
  s.ativa = s.caixas[ABERTAS[0]]; escolhe(s);
}
const mat = (x, z, yaw) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);

// A caixa mais perto de quem joga é a que atende: passa a ser ela a gaveta, o visor e a pessoa da sala
export function escolhe(s) {
  const p = s.g.player; if (p.emb && s.poeVisor) return; const x = p.pos.x - s.O.x, z = p.pos.z - s.O.z; let m = 1e9, c = s.ativa; for (const i of ABERTAS) { const q = s.caixas[i], [a, b] = doFr(q.fr, x, z), d = hypot(a - SITIO.cliente[0], b - SITIO.cliente[1]); if (d < m - 0.2) { m = d; c = q; } } if (c === s.ativa && s.poeVisor) return;
  if (s.ativa) s.ativa.gavQ = 0; s.ativa = c; s.fr = c.fr; s.oDono = c.oDono; s.dono = c.oDono?.e && s.gente.includes(c.oDono.e) ? c.oDono.e : null; s.gaveta = c.gaveta; s.notas = c.notas; s.poeVisor = c.poeVisor; s.abre = c.abre; s.quem = c.nome; s.gav = c.gav; s.gavQ = c.gavQ;
}
// Quem entra encontra as gavetas fechadas e as etiquetas do dia
export function chega(s) {
  const L = s.def.loja, H = L.H, D = L.dia(); s.apita = 0; s.luzAnt.visible = false; for (const c of s.caixas) { c.gavQ = 0; for (const m of c.notas) m.visible = true; c.poeVisor(0); } s.gavQ = 0; if (s.oVende.e) s.vende = s.oVende.e; if (s.dPromo === D.d) return; s.dPromo = D.d;
  for (const id in s.tagDe) s.folheto.pinta(s.tagDe[id], etiq(H, L, id)); s.folheto.pinta(s.promo, promo(H, COISA[D.id].n, L.normal(D.id), L.preco(D.id)));
}
const etiq = (H, L, id) => (c, W, Q) => { const P = L.dia().id === id; c.fillStyle = P ? '#c8241c' : H.cor2; c.fillRect(0, 0, W, Q); c.fillStyle = P ? '#ffe14a' : '#fffaf0'; c.fillRect(3, 3, W - 6, Q - 6); c.textAlign = 'center'; c.textBaseline = 'middle'; T(c, COISA[id].n, W / 2, 15, 17, '#3a2a1c', W - 14, EST, 700); T(c, fmtKz(L.preco(id)), W / 2, 34, 23, '#c8241c', W - 14); };
export function mexe(s, dt) { const c = s.ativa; if (c) c.gavQ = s.gavQ; for (const q of s.caixas) if (q.gav > 0.001 || q.gavQ) { q.gav += (q.gavQ - q.gav) * (1 - Math.exp(-13 * dt)); q.abre(q.gav); } if (c) s.gav = c.gav; if (s.apita > 0) { s.apita -= dt; s.luzAnt.visible = floor(s.apita * 5) % 2 === 0 && s.apita > 0; } }
