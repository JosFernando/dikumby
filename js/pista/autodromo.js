// O Autódromo da Banda, encostado ao Estádio 11 de Novembro: a única pista feita só para correr, de carro e de mota. Aqui está o desenho da volta e
// tudo o que se vê à volta dela: alcatrão, lancis às riscas, gravilha, pneus, bancada, boxes e torre. As provas são as da Liga (js/pista/prova.js).
import { shade, col } from '../geo.js';
import { LARGOS } from '../mapa.js';
import { anuncio } from '../anuncios.js';
import { mat, LISO, UV, muro, grade, bancada, holofote, mastro, lajedo } from '../pecas.js';
const { PI, hypot, tan, acos, atan2, sin, cos, min, max, abs, floor, round, ceil } = Math;

export const MEIA = 6.6, PASSO = 3, PARTIDA = 84; // meia largura do alcatrão; metros entre pontos; metros da saída do gancho até ao risco
// Os cantos da volta, no sentido em que se corre: [x, z, raio]. O primeiro é o fim do gancho, antes da recta da meta
const CANTOS = [[1501, 595, 29], [1501, 337, 34], [1404, 345, 19], [1394, 284, 24], [1454, 254, 21], [1446, 206, 17], [1396, 194, 21], [1392, 147, 25], [1561, 143, 38], [1566, 350, 420], [1561, 595, 29]];
// A volta em pontos [x, z, meia largura, 1, para que lado vira (1 = esquerda, −1 = direita, 0 = recta), raio], a começar na saída do gancho
let L0 = null;
export function linha() {
  if (L0) return L0; const n = CANTOS.length, C = CANTOS.map(([x, z, R], i) => { const [px, pz] = CANTOS[(i + n - 1) % n], [qx, qz] = CANTOS[(i + 1) % n], a = hypot(x - px, z - pz), b = hypot(qx - x, qz - z), ax = (x - px) / a, az = (z - pz) / a, bx = (qx - x) / b, bz = (qz - z) / b, ang = acos(max(-1, min(1, ax * bx + az * bz))), t = R * tan(ang / 2), lado = az * bx - ax * bz > 0 ? 1 : -1; return { A: [x - ax * t, z - az * t], B: [x + bx * t, z + bz * t], ax, az, R, ang, lado }; });
  const L = [], poe = (x, z, lado, R) => { const u = L[L.length - 1]; if (!u || hypot(u[0] - x, u[1] - z) > 0.4) L.push([x, z, MEIA, 1, lado, R]); };
  for (let i = 0; i < n; i++) {
    const a = C[i].B, q = C[(i + 1) % n], d = hypot(q.A[0] - a[0], q.A[1] - a[1]), k = max(1, round(d / PASSO)); for (let j = 0; j < k; j++) poe(a[0] + (q.A[0] - a[0]) * j / k, a[1] + (q.A[1] - a[1]) * j / k, 0, 0);
    /* o canto: um arco certo, com o centro do lado para onde se vira */ const m = max(2, round(q.R * q.ang / PASSO)), cx = q.A[0] + q.az * q.lado * q.R, cz = q.A[1] - q.ax * q.lado * q.R; for (let j = 0; j < m; j++) { const t = q.ang * j / m * q.lado, vx = q.A[0] - cx, vz = q.A[1] - cz, c = cos(t), s = sin(t); poe(cx + vx * c + vz * s, cz - vx * s + vz * c, q.R > 200 ? 0 : q.lado, q.R > 200 ? 0 : q.R); }
  }
  return L0 = L;
}
// Direcção em cada ponto da volta
const rumos = L => L.map((_, i) => { const n = L.length, a = L[(i + n - 1) % n], b = L[(i + 1) % n], h = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / h, (b[1] - a[1]) / h]; });
// O risco da meta e o rumo de quem o passa
export function meta() { const L = linha(), i = round(PARTIDA / PASSO), T = rumos(L)[i]; return { x: L[i][0], z: L[i][1], tx: T[0], tz: T[1], yaw: atan2(T[0], T[1]) }; }
export const NA_PISTA = (x, z, f = 0) => linha().some(p => hypot(p[0] - x, p[1] - z) < MEIA + f);

const W1 = [1, 1, 1], BET = [2, 0, 0, 0], RELVA = [3, 0, 0, 0], AREIA = [5, 0, 0, 0];
const VERM = col('#c22318'), BRAN = col('#eeeae0'), PRETO = col('#17171a'), AZUL = col('#174f9c'), LAR = col('#f0652f');

export function constroi(c) {
  const Y = LARGOS.autodromo.y; c.comNivel(Y, () => {
    const L = linha(), T = rumos(L), n = L.length, I = i => (i % n + n) % n, P = (i, o, y) => { i = I(i); return [L[i][0] + T[i][1] * o, y, L[i][1] - T[i][0] * o]; }; c.autodromo = { L, Y, meia: MEIA, ramal: ramal(c) };
    const S = [0]; for (let i = 1; i <= n; i++) S.push(S[i - 1] + hypot(L[i % n][0] - L[i - 1][0], L[i % n][1] - L[i - 1][1]));
    /* a linha escurecida pela borracha: por dentro nos cantos, por fora à entrada e à saída */ const B = L.map(p => p[4] * 5.2), M = B.map((_, i) => { let q = 0, w = 0; for (let j = -9; j <= 9; j++) { const k = 10 - abs(j); q += B[I(i + j)] * k; w += k; } return max(-4.2, min(4.2, q / w)); });
    const N = [0, 1, 0], faixa = (g, i, a, b, ya, yb, cl, e, ea) => { const A = P(i, a, ya), Q = P(i, b, yb), C = P(i + 1, b, yb), D = P(i + 1, a, ya), u = [[b, S[i]], [a, S[i]], [a, S[i + 1]], [b, S[i + 1]]]; if (!ea) return g.quad(Q, A, D, C, N, u, cl, e); const v = [[Q, u[0], e], [A, u[1], e], [D, u[2], ea], [C, u[3], ea]].map(([p, t, x]) => g.vert(p[0], p[1], p[2], 0, 1, 0, t[0], t[1], cl, x)); g.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); };
    const tv = [], ti = [], kv = [], ki = [], sv = [], si = [], fita = (V, J, i, F) => { const o = V.length / 3; for (const j of [i, i + 1]) for (const [a, y] of F) V.push(...P(j, a, y)); const m = F.length; for (let k = 0; k < m - 1; k++) J.push(o + k, o + k + 1, o + m + k, o + k + 1, o + m + k + 1, o + m + k); };
    /* que lancil leva cada bocado: o de dentro em todo o canto, o de fora à saída */ const dentro = new Int8Array(n), fora = new Int8Array(n), brita = new Float32Array(n); for (let i = 0; i < n; i++) if (L[i][4]) { for (let j = -2; j <= 2; j++) dentro[I(i + j)] = L[i][4]; if (!L[I(i + 1)][4] || L[I(i + 1)][4] !== L[i][4]) for (let j = -2; j <= 7; j++) fora[I(i + j)] = -L[i][4]; for (let j = -5; j <= 5; j++) brita[I(i + j)] = -L[i][4]; }
    const MF = MEIA + 1.25, ALTO = 0.07;
    for (let i = 0; i < n; i++) {
      const g = c.ggb(L[i][0], L[i][1]), j = I(i + 1); faixa(g, i, -MEIA, MEIA, ALTO, ALTO, W1, [0, MEIA, M[i], 0.6], [0, MEIA, M[j], 0.6]); fita(tv, ti, i, [[MEIA + 0.7, -0.06], [MEIA, ALTO], [-MEIA, ALTO], [-MEIA - 0.7, -0.06]]);
      for (const s of [1, -1]) {
        const k = dentro[i] === s || fora[i] === s; if (k) { const cl = [VERM, BRAN][floor(i / 1) % 2]; faixa(g, i, s > 0 ? MEIA : -MF, s > 0 ? MF : -MEIA, s > 0 ? ALTO : 0.13, s > 0 ? 0.13 : ALTO, cl, BET); faixa(g, i, s > 0 ? MF : -MF - 0.4, s > 0 ? MF + 0.4 : -MF, s > 0 ? 0.13 : 0, s > 0 ? 0 : 0.13, cl, BET); fita(kv, ki, i, s > 0 ? [[MF + 0.45, -0.03], [MF, 0.13], [MEIA, ALTO]] : [[-MEIA, ALTO], [-MF, 0.13], [-MF - 0.45, -0.03]]); } else faixa(g, i, s > 0 ? MEIA : -MEIA - 0.7, s > 0 ? MEIA + 0.7 : -MEIA, s > 0 ? ALTO : -0.02, s > 0 ? -0.02 : ALTO, [0.55, 0.52, 0.48], [0, 9, 0, 0]);
        /* relva à beira, e gravilha do lado de fora dos cantos */ const a = s * (MEIA + 0.6), b = s * (MEIA + 5), d = s * (MEIA + 11.5), lim = L[i][5] && s === L[i][4] ? min(MEIA + 5, L[i][5] - 1) : MEIA + 5; if (lim > MEIA + 1) faixa(g, i, min(a, s * lim), max(a, s * lim), 0.02, 0.02, W1, RELVA); if (brita[i] === s && !NA_BOX(P(i, d, 0))) { faixa(g, i, min(b, d), max(b, d), 0.035, 0.035, [1.25, 1.12, 0.92], AREIA); fita(sv, si, i, s > 0 ? [[d, 0.03], [b, 0.03]] : [[b, 0.03], [d, 0.03]]); }
      }
    }
    c.trimesh.push([tv, ti, 'asphalt'], [kv, ki, 'pave']); if (sv.length) c.trimesh.push([sv, si, 'sand']);
    pneus(c, L, T, brita, P, n, I); meta_(c, P, S); boxes(c); publico(c); volta_(c, P, n);
  });
}
// Por onde se chega: do cruzamento com a Via Expressa até ao portão, de quinze em quinze metros
function ramal(c) { const A = c.acessos?.at(-1), L = []; if (!A) return null; for (const [x, , z] of A.fita) { const u = L[L.length - 1]; if (!u || hypot(u[0] - x, u[1] - z) > 15) L.push([x, z]); } L.push([1488, 545]); return { L, em: (x, z) => dentroDoLargo(x, z, 0) }; }
// A zona das boxes, entre as duas rectas: aí não há gravilha
const NA_BOX = p => p[0] > 1506 && p[0] < 1554 && p[2] > 384 && p[2] < 560;

// Muros de pneus por trás da gravilha: blocos às cores, presos uns aos outros
function pneus(c, L, T, brita, P, n, I) {
  for (let i = 0; i < n; i++) {
    const s = brita[i]; if (!s || brita[I(i + 1)] !== s) continue; const o = s * (MEIA + 12.4), A = P(i, o, 0), B = P(i + 1, o, 0), dx = B[0] - A[0], dz = B[2] - A[2], l = hypot(dx, dz); if (NA_BOX(A) || L.some(p => hypot(p[0] - A[0], p[1] - A[2]) < MEIA + 8) || !dentroDoLargo(A[0], A[2])) continue; const yaw = atan2(-dz, dx), g = c.dgb(A[0], A[2]), m = g.m, k = max(1, round(l / 1.3)), w = l / k; g.m = mat(A[0], 0, A[2], yaw);
    for (let j = 0; j < k; j++) { const cl = (i + j) % 4 === 0 ? BRAN : (i + j) % 4 === 2 ? VERM : PRETO; for (const y of [0, 0.34, 0.68]) g.box(j * w + 0.03, y, -0.36, (j + 1) * w - 0.03, y + 0.3, 0.36, cl, LISO); } g.m = m; c.solidR(A[0] + dx / 2, A[2] + dz / 2, l / 2, 0.38, -0.4, 1.02, yaw);
  }
}
const dentroDoLargo = (x, z, f = 2) => ['autodromo', 'autodromo2'].some(k => { const [a, b, d, e] = LARGOS[k].r; return x > a + f && x < d - f && z > b + f && z < e - f; });

// O risco aos quadrados, os lugares da grelha e o pórtico das publicidades
function meta_(c, P, S) {
  const i0 = round(PARTIDA / PASSO), q = meta(), g = c.ggb(q.x, q.z), y = 0.085, em = (a, o) => [q.x + q.tx * a + q.tz * o, y, q.z + q.tz * a - q.tx * o], rect = (a0, a1, o0, o1, cl) => g.quad(em(a0, o1), em(a0, o0), em(a1, o0), em(a1, o1), [0, 1, 0], [[o1, a0], [o0, a0], [o0, a1], [o1, a1]], cl, BET), w = [0.86, 0.86, 0.83], p = [0.05, 0.05, 0.05], m = 0.6;
  for (let j = 0; j < 22; j++) for (let k = 0; k < 2; k++) rect(k * m, (k + 1) * m, -MEIA + j * m, -MEIA + (j + 1) * m, (j + k) % 2 ? w : p); for (let k = 0; k < 8; k++) { const a = -(6 + k * 5.4) + 2.6, o = (k % 2 ? -1 : 1) * 2.4; rect(a, a + 0.14, o - 1.15, o + 1.15, w); for (const s of [-1.15, 1.03]) rect(a - 1.1, a, o + s, o + s + 0.12, w); }
}

// Boxes, via das boxes e torre, por dentro da volta
function boxes(c) {
  const g = c.ggb(1514, 470); g.top(1508.6, 392, 1521, 552, 0.03, [0.5, 0.49, 0.47], BET); c.solid(1508.6, -0.5, 392, 1521, 0.03, 552, 'pave'); for (const z of [404, 540]) { g.top(1506.6, z - 9, 1508.7, z + 9, 0.03, [0.5, 0.49, 0.47], BET); } g.top(1512.2, 396, 1512.34, 548, 0.05, [0.85, 0.85, 0.82], BET);
  muro(c, 1508.4, 416, 1508.4, 528, 1.05, '#e8e4da', { y: 0, e: 0.3, topo: '#c22318' });
  /* o edifício: nove boxes de porta aberta, terraço por cima e pala */ const x0 = 1521, x1 = 1531.5, z0 = 424, z1 = 516, nb = 9, lz = (z1 - z0) / nb, f = c.fgb(1526, 470), D = c.dgb(1526, 470), pa = shade('#ece8de', 0.92), ci = shade('#8b8f92', 0.7), es = [0.1, 0.1, 0.11];
  f.box(x0 + 5.6, 0, z0, x1, 4.1, z1, pa, LISO); f.box(x0 - 0.8, 4.1, z0 - 0.4, x1 + 0.4, 4.5, z1 + 0.4, shade('#c22318', 0.9), LISO, true); f.box(x0, 3.2, z0, x0 + 0.3, 4.1, z1, pa, LISO, true); c.solid(x0 + 5.6, -1, z0, x1, 4.5, z1); c.solid(x0 - 0.8, 4.1, z0 - 0.4, x0 + 5.6, 4.5, z1 + 0.4);
  const CORES = ['#f0652f', '#1c5fae', '#e6b32a', '#0f8f7a', '#c22318', '#7a2ea0', '#2f2f33', '#3d7a4b', '#e07a1a'];
  for (let k = 0; k <= nb; k++) { const z = z0 + k * lz; f.box(x0, 0, z - 0.14, x0 + 5.6, 4.1, z + 0.14, pa, LISO); c.solid(x0, -1, z - 0.14, x0 + 5.6, 4.1, z + 0.14); if (k === nb) break; g.top(x0, z, x0 + 5.6, z + lz, 0.035, [0.4, 0.4, 0.41], BET); f.box(x0 - 0.02, 3.25, z + 0.3, x0 + 0.02, 4.02, z + lz - 0.3, shade(CORES[k], 0.95), LISO); /* ferramentas, pneus e bidões lá dentro */ D.box(x0 + 4.9, 0.03, z + 0.6, x0 + 5.5, 1.02, z + 3.1, shade(CORES[k], 0.8), LISO); D.box(x0 + 5.5, 1.5, z + 0.5, x0 + 5.6, 2.6, z + 3.3, es, LISO); for (let q = 0; q < 3; q++) for (let h = 0; h < 2 + (k + q) % 2; h++) D.lathe(x0 + 4.9, z + lz - 1 - q * 0.75, [[0.2, 0.05 + h * 0.24], [0.33, 0.07 + h * 0.24], [0.33, 0.25 + h * 0.24], [0.2, 0.27 + h * 0.24]], 10, PRETO, LISO); c.solid(x0 + 4.4, -1, z + 0.5, x0 + 5.6, 1.1, z + lz - 0.5); }
  /* varanda do terraço */ grade(c, x0 - 0.6, z0, x0 - 0.6, z1, { h: 1.05, y: 4.5, cor: '#d9d6cf', passo: 1.4, solido: false });
  /* a torre, na ponta de cá da meta */ const tx = 1526, tz = 408; f.box(tx - 3.4, 0, tz - 3.6, tx + 3.4, 11.2, tz + 3.6, pa, LISO); f.box(tx - 4.3, 11.2, tz - 4.5, tx + 4.3, 11.55, tz + 4.5, shade('#c22318', 0.9), LISO, true); f.box(tx - 4, 11.55, tz - 4.2, tx + 4, 13.9, tz + 4.2, [0.045, 0.07, 0.085], [9, 1, 1, 0.9]); for (const [a, b] of [[-4, -4.2], [4, -4.2], [4, 4.2], [-4, 4.2], [-4, 0], [4, 0]]) f.box(tx + a - 0.1, 11.55, tz + b - 0.1, tx + a + 0.1, 13.9, tz + b + 0.1, pa, LISO); f.box(tx - 4.6, 13.9, tz - 4.8, tx + 4.6, 14.3, tz + 4.8, shade('#c22318', 0.9), LISO, true); c.solid(tx - 3.4, -1, tz - 3.6, tx + 3.4, 14.3, tz + 3.6);
  /* a torre dos lugares: oito linhas com três cores */ f.box(tx - 3.47, 3, tz - 1.3, tx - 3.4, 10.4, tz + 1.3, es, LISO); const nn = c.neonGB; for (let k = 0; k < 8; k++) { const y = 9.6 - k * 0.86; nn.box(tx - 3.52, y, tz - 1.05, tx - 3.47, y + 0.5, tz - 0.55, [1.5, 0.9, 0.12]); nn.box(tx - 3.52, y + 0.12, tz - 0.3, tx - 3.47, y + 0.4, tz + 0.35 + ((k * 37) % 5) * 0.14, [0.5, 1.2, 1.4]); }
  c.letreiro('AUTÓDROMO DA BANDA', tx - 3.5, 12.72 - 1.95, tz, -1, 0, 6.6, { h: 0.82, fundo: '#a01c14', cor: '#ffffff' });
  /* parque dos concorrentes por trás das boxes */ g.top(1531.5, 400, 1549, 540, 0.02, [0.62, 0.55, 0.47], AREIA); for (const [x, z, k] of [[1540, 436, '#e9e6df'], [1540, 462, '#1c5fae'], [1540, 490, '#e0a530']]) { f.box(x - 1.25, 0.95, z - 5, x + 1.25, 3.7, z + 4.2, shade(k, 0.85), LISO, true); f.box(x - 1.15, 0.55, z + 4.5, x + 1.15, 2.9, z + 6.3, shade(k, 0.7), LISO, true); f.box(x - 1.1, 1.75, z + 6.3, x + 1.1, 2.7, z + 6.34, [0.05, 0.08, 0.09], LISO); for (const dz of [-4, -2.9, 5.4]) for (const s of [-1, 1]) D.box(x + s * 1.02 - 0.15, 0, z + dz - 0.48, x + s * 1.02 + 0.15, 0.96, z + dz + 0.48, PRETO, LISO); c.solid(x - 1.25, -1, z - 5, x + 1.25, 3.7, z + 6.3); }
}

// Os lugares sentados da bancada: [x, y, z], ao nível do banco e virados à pista
const BX0 = 1481, BX1 = 1489.6, BZ0 = 432, BZ1 = 524, FILAS = 11, DEGRAU = 0.46;
export function ASSENTOS() { const L = [], p = (BX1 - BX0) / FILAS, Y = LARGOS.autodromo.y; for (let k = 1; k < FILAS; k++) for (let z = BZ0 + 1.2; z < BZ1 - 1; z += 0.78) L.push([BX1 - (k + 0.62) * p, Y + 0.7 + (k + 1) * DEGRAU, z + (k % 2) * 0.3]); return L; }
// A bancada, de costas para o estádio, com a cobertura e as bandeiras
function publico(c) {
  const x0 = BX0, x1 = BX1, z0 = BZ0, z1 = BZ1, f = c.fgb(1485, 478), k = shade('#6f6a62', 0.8); bancada(c, x0, z0, x1, z1, -1, 0, FILAS, { y: 0, base: 0.7, passo: DEGRAU, cores: ['#c22318', '#c22318', '#c22318', '#1b1b1d', '#1b1b1d', '#1b1b1d', '#e6b32a', '#e6b32a'] }); f.box(x0 - 0.3, 0, z0, x0, 7.2, z1, shade('#e2ddd1', 0.88), LISO); c.solid(x0 - 0.3, -1, z0, x0, 7.2, z1);
  for (let z = z0 + 4; z < z1; z += 12) { f.tube([[x0 + 0.4, 5.6, z], [x0 + 0.4, 10.4, z], [x1 + 0.6, 11.3, z]], [0.16, 0.14, 0.09], 6, k, LISO); }
  f.quad([x0 - 1, 10.42, z1 + 0.6], [x1 + 1, 11.52, z1 + 0.6], [x1 + 1, 11.52, z0 - 0.6], [x0 - 1, 10.42, z0 - 0.6], [-0.1, 0.99, 0], UV, shade('#eceae2', 0.95), LISO); f.quad([x0 - 1, 10.36, z0 - 0.6], [x1 + 1, 11.46, z0 - 0.6], [x1 + 1, 11.46, z1 + 0.6], [x0 - 1, 10.36, z1 + 0.6], [0.1, -0.99, 0], UV, shade('#eceae2', 0.5), LISO); f.box(x1 + 0.9, 11.2, z0 - 0.6, x1 + 1.05, 11.9, z1 + 0.6, shade('#c22318', 0.9), LISO, true);
  grade(c, 1491.6, 424, 1491.6, 530, { h: 2.4, y: 0, cor: '#9aa0a2', passo: 1.6 }); lajedo(c, 1489.6, 424, 1494, 530, 2, 0.03, [0.55, 0.53, 0.5]); for (let i = 0; i < 6; i++) mastro(c, 1480.6 + 9, z0 - 3 - i * 5, 9, 0, i % 2 === 0);
  /* a entrada, vinda da estrada: do portão até à pista */ const g = c.ggb(1487, 545); g.top(1480, 537, 1495, 553, 0.03, [0.42, 0.41, 0.39], [0, 9, 0, 0]); c.solid(1480, -0.5, 537, 1495, 0.03, 553, 'asphalt');
}

// O muro à volta de tudo, com a publicidade, e os projectores
function volta_(c, P, n) {
  const [a0, b0, a1, b1] = LARGOS.autodromo.r, [d0, , d1, e1] = LARGOS.autodromo2.r, o = { y: 0, e: 0.24, topo: '#c22318', fundo: 0.6 }, H = 1.25, cor = '#ece8de', f = 0.6;
  muro(c, a0 + f, b0 + f, a1 - f, b0 + f, H, cor, o); muro(c, a0 + f, b0 + f, a0 + f, b1 - f, H, cor, o); muro(c, a0 + f, b1 - f, d0 + f, b1 - f, H, cor, o); muro(c, a1 - f, b0 + f, d1 - f, e1 - f, H, cor, o); muro(c, d0 + f, e1 - f, d1 - f, e1 - f, H, cor, o); muro(c, d0 + f, b1 - f, d0 + f, e1 - f, H, cor, { ...o, vaos: [[537 - b1 + f, 553 - b1 + f]] });
  const placa = (nome, x, z, nx, nz, w = 7, y = 0.5, h = w / 2.6) => { const [u0, v0, u1, v1] = anuncio(nome), tx = nz * w / 2, tz = -nx * w / 2, g = c.dgb(x, z), th = atan2(nx, nz); c.boardGB.quad([x - tx, y, z - tz], [x + tx, y, z + tz], [x + tx, y + h, z + tz], [x - tx, y + h, z - tz], [nx, 0, nz], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], W1); g.m = mat(x, 0, z, th); g.box(-w / 2 - 0.08, y - 0.08, -0.16, w / 2 + 0.08, y + h + 0.08, -0.02, [0.12, 0.12, 0.13], LISO, true); for (const s of [-1, 1]) g.box(s * w * 0.34 - 0.08, 0, -0.14, s * w * 0.34 + 0.08, y, -0.04, [0.2, 0.2, 0.2], LISO); g.m = null; c.solidR(x, z, w / 2, 0.16, -0.5, y + h, th); };
  /* cartazes à beira da pista, virados para quem lá vem */ placa('moco1', 1501, 306, 0, 1, 9, 1.3); placa('dikumby', 1489, 303, 0.1, 0.995, 9, 1.3); placa('moco2', 1575.6, 250, -1, 0, 8, 1.4); placa('palanca', 1575.8, 300, -1, 0, 8, 1.4); placa('corrida', 1575.8, 400, -1, 0, 8, 1.4); placa('moco3', 1575.8, 470, -1, 0, 8, 1.4); placa('clube', 1470, 133.4, 0, 1, 8, 1.4); placa('moco4', 1430, 133.4, 0, 1, 8, 1.4); placa('seguradora', 1377, 240, 1, 0, 8, 1.4);
  for (const [x, z, cx, cz] of [[1548, 540, 1561, 520], [1548, 392, 1561, 420], [1520, 556, 1504, 560], [1516, 380, 1501, 400], [1532, 300, 1561, 300], [1540, 210, 1561, 200], [1490, 164, 1490, 143], [1420, 166, 1410, 148], [1420, 226, 1420, 200], [1478, 244, 1452, 236], [1424, 306, 1400, 300], [1450, 318, 1450, 340]]) { holofote(c, x, z, 15, cx, cz); }
  for (let i = 0; i < n; i += 6) { const [x, , z] = P(i, 0, 0); c.lamps.push([x, z, 21, 0.8, 0.78, 0.72]); } for (const z of [440, 470, 500]) c.lamps.push([1516, z, 18, 0.34, 0.33, 0.31], [1526, z, 9, 0.9, 0.8, 0.6]); c.lamps.push([1486, 545, 16, 0.9, 0.8, 0.62]);
}
