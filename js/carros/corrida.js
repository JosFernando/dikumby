// Os dois carros do autódromo: o kart, todo tubo e motor à vista, e o monolugar, de rodas de fora e asas.
// Não saem do gerador dos automóveis: cada peça é uma pele à volta de um caminho (casulo), uma lâmina ou um tubo.
// Só números, sem three, como o resto da obra (obra.js). Eixos: +z para a frente, +y para cima, +x para o lado esquerdo.
import { lerp } from '../util.js';
import { MT, C, un, S3, sub, curva } from './formas.js';
import { rodasLonge, volante } from './pormenores.js';

const { cos, sin, abs, sign, pow, hypot, max, PI } = Math, TAU = PI * 2;
const NEG = [0.02, 0.021, 0.023], CARB = [0.03, 0.031, 0.034], ACO = [0.5, 0.5, 0.52], BR = C.w;

// Pele à volta de um caminho. P: [x, y, z, meia largura, meia altura, quadratura do contorno (2 redondo, 4 quase caixa)].
// de e ate: que parte da volta se faz (0 à esquerda, .25 em cima); dentro = -1 vira a pele para dentro; liso: quantos troços entre dois pontos
function casulo(g, P, n, cor, m, { liso = 1, de = 0, ate = 1, dentro = 1 } = {}) {
  let L = P.map(p => [p[0], p[1], p[2], p[3], p[4], p[5] ?? 2.6]);
  if (liso > 1) { const t = [0]; for (let i = 1; i < L.length; i++) t.push(t[i - 1] + max(1e-4, hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1], L[i][2] - L[i - 1][2]))); const F = [0, 1, 2, 3, 4, 5].map(c => curva(L.map((p, i) => [t[i], p[c]]))), O = []; for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < liso; k++) O.push(F.map(f => f(lerp(t[i], t[i + 1], k / liso)))); O.push(L[L.length - 1]); L = O; }
  const ni = L.length - 1, fecha = ate - de > 0.999, e = (v, q) => sign(v) * pow(abs(v), 2 / q);
  const T = L.map((_, i) => { const a = L[max(0, i - 1)], b = L[Math.min(ni, i + 1)], x = b[0] - a[0], z = b[2] - a[2], l = hypot(x, z) || 1; return [x / l, z / l]; });
  const Q = L.map((p, i) => { const r = []; for (let j = 0; j <= n; j++) { const a = lerp(de, ate, j / n) * TAU, u = p[3] * e(cos(a), p[5]), w = p[4] * e(sin(a), p[5]); r.push([p[0] + T[i][1] * u, p[1] + w, p[2] - T[i][0] * u]); } return r; });
  g.grade(ni, n, (i, j) => { const a = Q[max(0, i - 1)][j], b = Q[Math.min(ni, i + 1)][j], c = Q[i][j > 0 ? j - 1 : fecha ? n - 1 : 0], d = Q[i][j < n ? j + 1 : fecha ? 1 : n], p = Q[i][j], o = sub(p, L[i]); let N = S3(sub(b, a), sub(d, c)); const l = hypot(...N); if (l < 1e-7 || L[i][3] < 0.004) N = [T[i][0] * (i ? 1 : -1), 0, T[i][1] * (i ? 1 : -1)]; else { N = [N[0] / l, N[1] / l, N[2] / l]; if (N[0] * o[0] + N[1] * o[1] + N[2] * o[2] < 0) N = [-N[0], -N[1], -N[2]]; } if (dentro < 0) N = [-N[0], -N[1], -N[2]]; return [p, N]; }, cor, m);
}
// Lâmina de dois lados: f(u, v) → ponto, u de -1 a 1 de través, v de 0 a 1 ao comprido
function lamina(g, f, ni, nj, cor, m, esp = 0.008, corB = NEG) {
  const em = (i, j) => f(i / ni * 2 - 1, j / nj), nor = (i, j) => { const N = un(S3(sub(em(Math.min(ni, i + 1), j), em(max(0, i - 1), j)), sub(em(i, Math.min(nj, j + 1)), em(i, max(0, j - 1))))); return N[1] < 0 ? [-N[0], -N[1], -N[2]] : N; };
  g.grade(ni, nj, (i, j) => [em(i, j), nor(i, j)], cor, m); g.grade(ni, nj, (i, j) => { const p = em(i, j), N = nor(i, j); return [[p[0] - N[0] * esp, p[1] - N[1] * esp, p[2] - N[2] * esp], [-N[0], -N[1], -N[2]]]; }, corB, MT.fosco);
}
// Para o modelo de longe ficam só alguns anéis de cada pele; as tábuas são duas faces
const poupa = (lo, P, k) => lo ? P.filter((_, i) => k.includes(i)) : P;
const tabua = (g, x, e, y0, y1, z0, z1, cor, m, lo) => { if (!lo) { g.bloco(x - e, y0, z0, x + e, y1, z1, cor, m); return; } for (const d of [1, -1]) g.face([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [d, 0, 0], cor, m); };
// Quem guia, para o modelo de longe: um fato e um capacete
function piloto(g, y, z, pernas) {
  g.bloco(-0.17, y, z - 0.13, 0.17, y + 0.46, z + 0.1, C.p, MT.tinta, { semBaixo: true, sx: 1.12 }); g.sphere(0, y + 0.66, z + 0.02, 0.125, 0.14, 0.15, BR, MT.branco, 5, 4); g.face([-0.1, y + 0.62, z + 0.165], [0.1, y + 0.62, z + 0.165], [0.1, y + 0.71, z + 0.15], [-0.1, y + 0.71, z + 0.15], [0, 0.2, 1], NEG, MT.lustro);
  if (pernas) for (const s of [1, -1]) { g.tube([[s * 0.2, y + 0.4, z], [s * 0.13, y + 0.36, z + 0.38]], 0.045, 3, C.p, MT.tinta); g.tube([[s * 0.11, y + 0.06, z + 0.05], [s * 0.17, y + 0.2, z + 0.42], [s * 0.14, y + 0.04, z + 0.72]], 0.06, 3, C.p, MT.tinta); }
}

// ---------- Kart ----------
export function kart(g, S, nv) {
  g.no('corpo'); const R = S.R, zf = S.zf, zr = S.zr, n = [10, 6, 4][nv], q = [4, 2, 1][nv], T = (p, r = 0.016, cor = C.p, m = MT.tinta) => g.tube(p, r, nv ? 4 : 7, cor, m), K = { F: { S: { deck: [[-0.95, 0.3], [0.95, 0.3]], roof: null, aberto: true } }, zA: 0.66, lug: [[0, 0.13, -0.2]], vol: [0, 0.56, 0.2, 0.14, 0.62], y0: 0.1 };
  // Tabuleiro, rasto ao chão
  g.bloco(-0.29, 0.05, -0.34, 0.29, 0.064, 0.74, ACO, MT.metal);
  // Carenagens: bico, pranchas dos lados, pára-choques de trás e a tabuleta à frente do volante
  casulo(g, poupa(nv > 1, [[-0.5, 0.15, 0.56, 0.02, 0.02], [-0.47, 0.15, 0.62, 0.09, 0.07], [-0.26, 0.155, 0.82, 0.11, 0.085], [0, 0.16, 0.86, 0.12, 0.09], [0.26, 0.155, 0.82, 0.11, 0.085], [0.47, 0.15, 0.62, 0.09, 0.07], [0.5, 0.15, 0.56, 0.02, 0.02]], [1, 3, 5]), n, C.p, MT.tinta, { liso: q });
  for (const s of [1, -1]) { casulo(g, poupa(nv > 1, [[s * 0.49, 0.15, 0.36, 0.015, 0.02], [s * 0.5, 0.15, 0.33, 0.085, 0.07], [s * 0.53, 0.155, 0.08, 0.115, 0.085], [s * 0.53, 0.16, -0.22, 0.105, 0.085], [s * 0.52, 0.16, -0.33, 0.08, 0.07], [s * 0.52, 0.16, -0.35, 0.01, 0.02]], [1, 2, 4]), n, C.p, MT.tinta, { liso: q }); }
  casulo(g, [[-0.66, 0.17, -0.8, 0.015, 0.02], [-0.63, 0.17, -0.84, 0.05, 0.065], [0, 0.17, -0.9, 0.05, 0.07], [0.63, 0.17, -0.84, 0.05, 0.065], [0.66, 0.17, -0.8, 0.015, 0.02]], n, NEG, MT.preto, { liso: nv ? 1 : 2 });
  lamina(g, (u, v) => [u * lerp(0.2, 0.12, v), lerp(0.2, 0.6, v), lerp(0.7, 0.4, v) - 0.05 * u * u], nv ? 2 : 6, nv ? 1 : 4, C.p, MT.tinta, 0.012); g.face([-0.11, 0.29, 0.643], [0.11, 0.29, 0.643], [0.085, 0.5, 0.486], [-0.085, 0.5, 0.486], [0, 0.6, 0.8], BR, MT.branco);
  if (nv === 2) { piloto(g, 0.14, -0.3, true); g.bloco(-0.5, 0.1, -0.44, -0.24, 0.36, -0.1, ACO, MT.metal, { semBaixo: true }); rodasLonge(g, S); return K; }
  g.letreiro('e:jindungo', [-0.075, 0.33, 0.625], [0.15, 0, 0], [0, 0.13, -0.098], [0, 0.6, 0.8]); for (const s of [1, -1]) g.letreiro('p:carga', [s * 0.648, 0.13, s > 0 ? 0.13 : -0.17], [0, 0, s > 0 ? -0.34 : 0.34], [0, 0.055, 0], [s, 0, 0]);
  // Quadro de tubos
  for (const s of [1, -1]) { T([[s * 0.16, 0.085, 0.76], [s * 0.3, 0.085, 0.66], [s * 0.31, 0.085, 0.2], [s * 0.33, 0.085, -0.5], [s * 0.26, 0.09, -0.74]]); T([[s * 0.31, 0.085, 0.24], [s * 0.46, 0.12, 0.24]], 0.011); T([[s * 0.33, 0.085, -0.24], [s * 0.46, 0.12, -0.24]], 0.011); T([[s * 0.2, 0.09, -0.74], [s * 0.2, 0.15, -0.86]], 0.012); } T([[-0.16, 0.085, 0.76], [0.16, 0.085, 0.76]]); T([[-0.31, 0.085, 0.42], [0.31, 0.085, 0.42]], 0.013); T([[-0.33, 0.085, -0.4], [0.33, 0.085, -0.4]]);
  // Direcção: coluna, braços, mangas e pedais
  T([[0, 0.14, 0.6], [0, 0.53, 0.24]], 0.013, ACO, MT.cromo); for (const s of [1, -1]) { T([[s * 0.02, 0.15, 0.56], [s * 0.44, R, zf + 0.05]], 0.008, ACO, MT.cromo); T([[s * 0.3, 0.1, zf + 0.02], [s * 0.5, R, zf]], 0.02); T([[s * 0.13, 0.07, 0.64], [s * 0.13, 0.21, 0.7], [s * 0.08, 0.23, 0.705]], 0.008, ACO, MT.cromo); }
  T([[0.06, 0.25, 0.5], [0.06, 0.42, 0.34]], 0.006, NEG, MT.preto);
  // Depósito entre as pernas
  g.bloco(-0.085, 0.066, 0.26, 0.085, 0.22, 0.46, [0.72, 0.7, 0.62], MT.lustro, { b: nv ? 0 : 0.02 }); g.disco(0, 0.226, 0.36, 1, 1, 0.03, 8, [0.5, 0.03, 0.02], MT.preto);
  // Banco: uma concha de fibra
  const pf = curva([[0, 0.2], [0.22, 0.115], [0.42, 0.085], [0.6, 0.13], [0.8, 0.36], [1, 0.62]]), pz = curva([[0, 0.06], [0.22, -0.06], [0.42, -0.22], [0.6, -0.36], [0.8, -0.44], [1, -0.49]]), aba = curva([[0, 0.02], [0.3, 0.1], [0.6, 0.16], [0.85, 0.13], [1, 0.05]]), ns = [8, 4][nv], nb = [12, 6][nv];
  const banco = (i, j, k) => { const v = i / nb, u = j / ns * 2 - 1, c = pow(abs(u), 2.4) * aba(v), h = 0.01, dy = pf(v + h) - pf(v - h), dz = pz(v + h) - pz(v - h), l = hypot(dy, dz) || 1, ny = -dz / l, nz = dy / l; return [u * lerp(0.185, 0.2, v), pf(v) + ny * (c + k), pz(v) + nz * (c + k)]; };
  for (const [k, d, cor, m] of [[0.006, 1, [0.045, 0.045, 0.05], MT.preto], [-0.006, -1, CARB, MT.lustro]]) g.grade(nb, ns, (i, j) => { const a = banco(i, max(0, j - 1), k), b = banco(i, Math.min(ns, j + 1), k), c = banco(max(0, i - 1), j, k), e = banco(Math.min(nb, i + 1), j, k); let N = un(S3(sub(b, a), sub(e, c))); const p = banco(i, j, k), o = [0 - p[0], 0.5 - p[1], 0 - p[2]]; if ((N[0] * o[0] + N[1] * o[1] + N[2] * o[2]) * d < 0) N = [-N[0], -N[1], -N[2]]; return [p, N]; }, cor, m); g.bloco(-0.12, 0.13, -0.315, 0.12, 0.44, -0.3, C.p, MT.tinta, { b: 0 });
  // Motor do lado direito, com cabeça de alhetas, filtro, carburador e escape até atrás
  const b = nv ? {} : { b: 0.012 }; g.bloco(-0.46, 0.1, -0.44, -0.27, 0.24, -0.16, [0.4, 0.4, 0.42], MT.metal, b); for (let k = 0; k < (nv ? 2 : 6); k++) { const y = 0.25 + k * (nv ? 0.06 : 0.022); g.bloco(-0.45, y, -0.4, -0.29, y + (nv ? 0.04 : 0.012), -0.22, [0.3, 0.3, 0.31], MT.metal); } g.bloco(-0.41, 0.24, -0.36, -0.33, 0.4, -0.26, [0.18, 0.18, 0.19], MT.metal); g.disco(-0.462, 0.17, -0.3, 0, -1, 0.055, nv ? 6 : 12, [0.66, 0.66, 0.68], MT.cromo); T([[-0.37, 0.4, -0.31], [-0.37, 0.43, -0.31]], 0.012, BR, MT.branco);
  casulo(g, [[-0.37, 0.3, 0.1, 0.005, 0.005], [-0.37, 0.3, 0.09, 0.055, 0.055, 2], [-0.37, 0.3, -0.06, 0.055, 0.055, 2], [-0.37, 0.28, -0.1, 0.022, 0.022, 2], [-0.37, 0.26, -0.18, 0.022, 0.022, 2]], n, NEG, MT.preto); casulo(g, [[-0.34, 0.3, -0.38, 0.018, 0.018, 2], [-0.28, 0.27, -0.56, 0.022, 0.022, 2], [-0.24, 0.25, -0.62, 0.048, 0.048, 2], [-0.1, 0.25, -0.7, 0.055, 0.055, 2], [0.06, 0.25, -0.7, 0.05, 0.05, 2], [0.1, 0.25, -0.7, 0.02, 0.02, 2], [0.26, 0.25, -0.74, 0.018, 0.018, 2]], n, [0.62, 0.6, 0.57], MT.cromo, { liso: nv ? 1 : 2 });
  // Radiador do lado esquerdo, eixo de trás com disco e coroa
  g.bloco(0.27, 0.12, -0.44, 0.31, 0.4, -0.2, [0.1, 0.1, 0.11], MT.metal); g.letreiro('radiador', [0.313, 0.13, -0.21], [0, 0, -0.22], [0, 0.25, 0], [1, 0, 0]); T([[-0.52, R, zr], [0.52, R, zr]], 0.02, ACO, MT.cromo); for (const [x, r, cor] of [[0.2, 0.085, [0.42, 0.42, 0.44]], [-0.2, 0.08, [0.5, 0.42, 0.2]]]) for (const s of [1, -1]) g.disco(x + s * 0.005, R, zr, 0, s, r, nv ? 8 : 14, cor, MT.metal); g.bloco(0.18, R + 0.02, zr + 0.03, 0.23, R + 0.09, zr + 0.1, [0.5, 0.05, 0.03], MT.preto);
  volante(g, ...K.vol, 0.02); return K;
}

// ---------- Monolugar ----------
export function monolugar(g, S, nv) {
  g.no('corpo'); const R = S.R, zf = S.zf, zr = S.zr, n = [18, 10, 6][nv], q = [3, 1, 1][nv], lo = nv === 2, T = (p, r = 0.014, cor = CARB, m = MT.lustro) => g.tube(p, r, nv ? 4 : 6, cor, m), par = f => { f(1); f(-1); }, K = { F: { S: { deck: [[-2.4, 0.5], [-0.6, 0.66], [0.4, 0.66], [1.5, 0.5], [2.4, 0.22]], roof: null, aberto: true } }, zA: 0.95, lug: [[0, 0.27, -0.42]], vol: [0, 0.645, 0.16, 0.12, 0.34], y0: 0.24 };
  // Bico branco, casco com a cor da equipa, boca do lugar aberta em cima
  casulo(g, lo ? [[0, 0.2, 2.3, 0.05, 0.03], [0, 0.26, 1.88, 0.14, 0.1]] : [[0, 0.19, 2.31, 0.004, 0.004], [0, 0.195, 2.3, 0.06, 0.035], [0, 0.21, 2.18, 0.1, 0.06], [0, 0.26, 1.88, 0.14, 0.105]], n, BR, MT.branco, { liso: q });
  casulo(g, poupa(lo, [[0, 0.26, 1.88, 0.14, 0.105], [0, 0.33, 1.5, 0.18, 0.165], [0, 0.375, 1, 0.25, 0.245], [0, 0.38, 0.6, 0.31, 0.28], [0, 0.38, 0.4, 0.335, 0.29, 3]], [0, 2, 4]), n, C.p, MT.tinta, { liso: q });
  casulo(g, poupa(lo, [[0, 0.38, 0.4, 0.335, 0.29, 3], [0, 0.38, 0, 0.35, 0.29, 3], [0, 0.38, -0.66, 0.36, 0.28, 3]], [0, 2]), n, C.p, MT.tinta, { de: 1 / 3, ate: 7 / 6, liso: lo ? 1 : 2 });
  casulo(g, lo ? [[0, 0.38, 0.4, 0.3, 0.27, 3], [0, 0.38, -0.66, 0.32, 0.26, 3]] : [[0, 0.36, 1.25, 0.16, 0.16], [0, 0.38, 0.6, 0.27, 0.25], [0, 0.38, 0.38, 0.3, 0.262, 3], [0, 0.38, -0.66, 0.32, 0.25, 3]], lo ? 4 : n, NEG, MT.fosco, { dentro: -1, ...(lo ? { de: 1 / 3, ate: 7 / 6 } : {}) });
  // Tampa do motor com a entrada de ar por cima da cabeça
  casulo(g, poupa(lo, [[0, 0.56, -0.6, 0.15, 0.39, 2.4], [0, 0.53, -0.8, 0.185, 0.42, 2.4], [0, 0.46, -1.2, 0.2, 0.35, 2.4], [0, 0.37, -1.75, 0.13, 0.21, 2.2], [0, 0.32, -2.1, 0.07, 0.1, 2], [0, 0.31, -2.2, 0.03, 0.04, 2]], [0, 2, 4]), n, C.p, MT.tinta, { liso: q }); casulo(g, poupa(lo, [[0, 0.33, -0.64, 0.36, 0.24, 3], [0, 0.3, -1.2, 0.3, 0.2, 3], [0, 0.26, -1.8, 0.17, 0.13, 2.6], [0, 0.25, -2.08, 0.06, 0.05, 2]], [0, 2]), lo ? 4 : n, CARB, MT.lustro, { liso: nv ? 1 : 2 });
  g.face([-0.13, 0.6, -0.598], [0.13, 0.6, -0.598], [0.11, 0.94, -0.598], [-0.11, 0.94, -0.598], [0, 0, 1], NEG, MT.fosco); if (!lo) { casulo(g, [[0, 0.865, -0.5, 0.105, 0.085, 2.4], [0, 0.865, -0.62, 0.12, 0.1, 2.4]], n, C.p, MT.tinta); casulo(g, [[0, 0.865, -0.5, 0.095, 0.076, 2.4], [0, 0.865, -0.6, 0.09, 0.07, 2.4]], n, NEG, MT.fosco, { dentro: -1 }); g.bloco(-0.14, 0.6, -0.6, 0.14, 0.76, -0.53, [0.05, 0.05, 0.055], MT.preto, { b: 0.02 }); g.bloco(-0.07, 0.968, -0.7, 0.07, 1.0, -0.6, [0.9, 0.62, 0.05], MT.lustro); }
  // Barbatana
  for (const s of [1, -1]) { const x = s * 0.006, N = [s, 0, 0]; g.face([x, 0.8, -1.0], [x, 0.56, -1.75], [x, 0.84, -1.95], [x, 0.94, -1.1], N, BR, MT.branco); }
  // Flancos: entrada de ar escura, a afunilar para trás
  par(s => { casulo(g, poupa(lo, [[s * 0.53, 0.37, 0.36, 0.2, 0.185, 3.4], [s * 0.55, 0.365, 0.1, 0.235, 0.195, 3.2], [s * 0.54, 0.34, -0.5, 0.235, 0.175, 3], [s * 0.43, 0.29, -1.05, 0.2, 0.135, 2.8], [s * 0.27, 0.25, -1.55, 0.1, 0.09, 2.4], [s * 0.2, 0.24, -1.7, 0.02, 0.03, 2]], [0, 2, 4]), lo ? 4 : n, C.p, MT.tinta, { liso: q }); if (lo) g.face([s * 0.35, 0.2, 0.365], [s * 0.72, 0.2, 0.365], [s * 0.72, 0.54, 0.365], [s * 0.35, 0.54, 0.365], [0, 0, 1], NEG, MT.fosco); else { casulo(g, [[s * 0.53, 0.37, 0.36, 0.188, 0.172, 3.4], [s * 0.53, 0.37, 0.12, 0.15, 0.13, 3]], n, NEG, MT.fosco, { dentro: -1 }); g.face([s * 0.36, 0.22, 0.13], [s * 0.7, 0.22, 0.13], [s * 0.7, 0.52, 0.13], [s * 0.36, 0.52, 0.13], [0, 0, 1], [0.008, 0.008, 0.009], MT.fosco); g.letreiro(s > 0 ? 'p:carga' : 'p:maresia', [s * 0.792, 0.33, s > 0 ? 0.06 : -0.52], [0, 0, s > 0 ? -0.58 : 0.58], [0, 0.09, 0], [s, 0, 0]); } });
  // Fundo e difusor
  const pl = curva([[-1.95, 0.46], [-1.2, 0.56], [-1.02, 0.76], [0.3, 0.78], [0.6, 0.62], [0.95, 0.24]]); lamina(g, (u, v) => { const z = lerp(0.95, -1.95, v); return [u * pl(z), 0.085 + 0.02 * u * u * (v > 0.3 ? 1 : 0), z]; }, lo ? 1 : 2, [12, 6, 2][nv], CARB, MT.preto, 0.02); if (!lo) lamina(g, (u, v) => [u * 0.47, lerp(0.085, 0.3, v * v), lerp(-1.8, -2.24, v)], 6, 3, CARB, MT.fosco, 0.01);
  // Asa da frente: três lâminas que sobem para trás, com tábuas nas pontas
  for (let k = 0; k < (lo ? 1 : 3); k++) lamina(g, (u, v) => { const a = abs(u), c = lo ? 0.36 : 0.145; return [u * 0.91, 0.1 + k * 0.042 + v * (lo ? 0.13 : 0.055) + 0.02 * a * a, 2.44 - 0.16 * pow(a, 1.6) - k * 0.118 - v * c]; }, lo ? 2 : 12, 1, [CARB, C.p, BR][k], [MT.preto, MT.tinta, MT.branco][k]); par(s => tabua(g, s * 0.918, 0.012, 0.07, 0.27, 1.98, 2.36, C.p, MT.tinta, lo));
  // Asa de trás
  lamina(g, (u, v) => [u * 0.5, lerp(0.8, 0.88, v), lerp(-2.08, -2.32, v)], 1, lo ? 1 : 3, CARB, MT.lustro, 0.02); lamina(g, (u, v) => [u * 0.5, lerp(0.89, 1.0, v), lerp(-2.3, -2.43, v)], 1, lo ? 1 : 2, C.p, MT.tinta, 0.014, C.b2); par(s => tabua(g, s * 0.511, 0.011, 0.34, 1.01, -2.44, -2.02, C.p, MT.tinta, lo)); if (!lo) { lamina(g, (u, v) => [u * 0.5, lerp(0.38, 0.43, v), lerp(-2.1, -2.3, v)], 1, 1, CARB, MT.lustro); g.bloco(-0.045, 0.28, -2.28, 0.045, 0.4, -2.24, CARB, MT.preto); } g.face([-0.045, 0.28, -2.29], [0.045, 0.28, -2.29], [0.045, 0.4, -2.29], [-0.045, 0.4, -2.29], [0, 0, -1], [0.5, 0.01, 0.01], MT.luz(2));
  if (lo) { piloto(g, 0.3, -0.38, false); g.tube([[-0.28, 0.75, -0.4], [-0.14, 0.94, 0.26], [0.14, 0.94, 0.26], [0.28, 0.75, -0.4]], 0.028, 3, CARB, MT.lustro); rodasLonge(g, S); return K; }
  g.letreiro('p:carga', [-0.4, 0.895, -2.306], [0.8, 0, 0], [0, 0.1, -0.118], [0, 0.7, 0.7]); par(s => { g.letreiro('e:jindungo', [s * 0.526, 0.62, s > 0 ? -2.1 : -2.36], [0, 0, s > 0 ? -0.26 : 0.26], [0, 0.26, 0], [s, 0, 0]); T([[s * 0.06, 0.45, -1.9], [s * 0.06, 0.72, -2.06], [s * 0.06, 0.83, -2.16]], 0.014); });
  // Braços da suspensão, tirantes e condutas dos travões
  par(s => { const xi = S.W / 2 - (S.twf || S.tw) - 0.03, xt = S.W / 2 - S.tw - 0.03; for (const [y0, y1] of [[0.44, 0.46], [0.2, 0.2]]) { T([[s * 0.17, y0, zf + 0.3], [s * xi, y1, zf]]); T([[s * 0.2, y0, zf - 0.28], [s * xi, y1, zf]]); T([[s * 0.16, y0 + 0.02, zr + 0.34], [s * xt, y1 + 0.02, zr]]); T([[s * 0.12, y0 + 0.02, zr - 0.2], [s * xt, y1 + 0.02, zr]]); } T([[s * 0.17, 0.46, zf - 0.02], [s * xi, 0.22, zf]], 0.01); T([[s * 0.1, R, zr], [s * xt, R, zr]], 0.026, ACO, MT.metal); g.bloco(s > 0 ? xi - 0.06 : -xi - 0.02, 0.2, zf - 0.12, s > 0 ? xi + 0.02 : -xi + 0.06, 0.48, zf + 0.14, NEG, MT.preto, { b: 0.02 }); g.bloco(s > 0 ? xt - 0.06 : -xt - 0.02, 0.2, zr - 0.14, s > 0 ? xt + 0.02 : -xt + 0.06, 0.48, zr + 0.14, NEG, MT.preto, { b: 0.02 });
    // Espelhos e defletores
    T([[s * 0.3, 0.6, 0.5], [s * 0.47, 0.69, 0.48]], 0.01); g.bloco(s > 0 ? 0.44 : -0.58, 0.665, 0.46, s > 0 ? 0.58 : -0.44, 0.735, 0.51, C.p, MT.tinta, { b: 0.012 }); g.face([s * 0.455, 0.675, 0.457], [s * 0.565, 0.675, 0.457], [s * 0.565, 0.725, 0.457], [s * 0.455, 0.725, 0.457], [0, 0, -1], [0.4, 0.45, 0.5], MT.cromo); for (let k = 0; k < 2; k++) for (const d of [1, -1]) { const x = s * (0.42 + k * 0.1) + d * 0.004; g.face([x, 0.1, 0.72 - k * 0.1], [x, 0.1, 0.5 - k * 0.06], [x, 0.44 - k * 0.1, 0.5 - k * 0.06], [x, 0.36 - k * 0.1, 0.7 - k * 0.1], [d, 0, 0], CARB, MT.lustro); } });
  // Arco de protecção à volta da cabeça
  const arco = [[-0.27, 0.63, -0.52], [-0.285, 0.78, -0.42], [-0.27, 0.885, -0.16], [-0.2, 0.935, 0.14], [-0.1, 0.95, 0.3], [0, 0.953, 0.34], [0.1, 0.95, 0.3], [0.2, 0.935, 0.14], [0.27, 0.885, -0.16], [0.285, 0.78, -0.42], [0.27, 0.63, -0.52]]; g.tube(arco, 0.026, nv ? 5 : 8, CARB, MT.lustro); g.tube([[0, 0.95, 0.335], [0, 0.85, 0.45], [0, 0.65, 0.53]], [0.02, 0.018, 0.022], nv ? 4 : 6, CARB, MT.lustro);
  // Rebordo acolchoado da boca, pára-vento e banco
  for (const s of [1, -1]) g.tube([[s * 0.2, 0.655, 0.38], [s * 0.24, 0.648, 0], [s * 0.25, 0.64, -0.5]], 0.026, nv ? 4 : 6, [0.05, 0.05, 0.055], MT.preto); g.tube([[-0.2, 0.655, 0.38], [-0.1, 0.676, 0.42], [0.1, 0.676, 0.42], [0.2, 0.655, 0.38]], 0.02, nv ? 4 : 6, [0.05, 0.05, 0.055], MT.preto); g.face([-0.2, 0.24, -0.56], [0.2, 0.24, -0.56], [0.2, 0.64, -0.6], [-0.2, 0.64, -0.6], [0, 0.1, 1], [0.05, 0.05, 0.055], MT.preto);
  if (!nv) { volante(g, ...K.vol, 0.3); g.no('volante'); g.no('corpo'); }
  return K;
}
