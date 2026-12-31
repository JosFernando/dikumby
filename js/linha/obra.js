// O que se constrói na rua para o comboio: balastro, carris e travessas, passagens de nível, os apeadeiros da Textang e da Filda e os
// candeeiros deles. As estações do Bungo e de Viana estão em quarteiroes.js; o comboio que anda está em js/mod/comboio.js.
import { col, shade } from '../geo.js';
import { plano } from '../mapa.js';
import { leve } from '../ficheiros.js';
import { mat, LISO, telheiro } from '../pecas.js';
import { FIO, ESTACOES, PASSAGENS, RESGUARDO, DESVIO, desvio, naLinha, perto, tapaLinha } from './traco.js';
const { abs, hypot, max, min, round, floor, PI, atan2 } = Math, UV = [[0, 0], [1, 0], [1, 1], [0, 1]], BAL = [5, 0, 0, 0];

// Junta os pontos que estão em linha recta, para gastar poucos vértices
function poupa(P, e = 0.02) { const L = [P[0]]; let a = 0; for (let i = 2; i < P.length; i++) { const A = P[a], B = P[i], dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = dx * dx + dz * dz || 1; let mau = l > 3600; for (let k = a + 1; k < i && !mau; k++) { const t = ((P[k][0] - A[0]) * dx + (P[k][2] - A[2]) * dz) / l; if (hypot(P[k][0] - A[0] - dx * t, P[k][2] - A[2] - dz * t) > e || abs(P[k][1] - A[1] - dy * t) > e) mau = true; } if (mau) { L.push(P[i - 1]); a = i - 1; } } L.push(P[P.length - 1]); return L; }
const lados = P => P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], u = hypot(p[0] - a[0], p[2] - a[2]) || 1, v = hypot(b[0] - p[0], b[2] - p[2]) || 1; let dx = (i ? (p[0] - a[0]) / u : 0) + (i < P.length - 1 ? (b[0] - p[0]) / v : 0), dz = (i ? (p[2] - a[2]) / u : 0) + (i < P.length - 1 ? (b[2] - p[2]) / v : 0); const l = hypot(dx, dz) || 1; return [-dz / l, dx / l]; });

// Uma linha pelos pontos P = [x, y da cabeça do carril, z]
function via(c, P0, tel, { chao = true } = {}) {
  const P = poupa(P0), n = lados(P), g = [0.62, 0.58, 0.53], fer = [0.27, 0.2, 0.16], lus = [0.5, 0.48, 0.46], tv = [], ti = [];
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], na = n[i - 1], nb = n[i], mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, G = c.ggb(mx, mz), D = c.dgb(mx, mz), pt = (p, m, d, y) => [p[0] + m[0] * d, p[1] + y, p[2] + m[1] * d], uv = L => L.map(p => [p[0], p[2]]);
    const dentro = plano(mx, mz), fora = dentro ? 2.35 : 3.2, bx = dentro ? -0.24 : -0.72, q = (d0, y0, d1, y1, nn) => { const L = [pt(a, na, d0, y0), pt(a, na, d1, y1), pt(b, nb, d1, y1), pt(b, nb, d0, y0)]; G.quad(...L, nn, uv(L), g, BAL); };
    q(-1.75, -0.15, 1.75, -0.15, [0, 1, 0]); q(-fora, bx, -1.75, -0.15, [-na[0] * 0.4, 1, -na[1] * 0.4]); q(1.75, -0.15, fora, bx, [na[0] * 0.4, 1, na[1] * 0.4]);
    if (!dentro && chao) { const o = tv.length / 3; for (const [p, m] of [[a, na], [b, nb]]) for (const [d, y] of [[-3.2, -0.72], [-1.75, -0.12], [1.75, -0.12], [3.2, -0.72]]) tv.push(...pt(p, m, d, y)); for (let k = 0; k < 3; k++) ti.push(o + k, o + k + 1, o + 4 + k, o + k + 1, o + 5 + k, o + 4 + k); }
    for (const s of [-1, 1]) { const d = s * 0.72, e = 0.036; D.quad(pt(a, na, d - e, 0), pt(a, na, d + e, 0), pt(b, nb, d + e, 0), pt(b, nb, d - e, 0), [0, 1, 0], UV, lus, [9, 1, 1, 0.8]); for (const k of [-1, 1]) { const L = k > 0 ? [pt(a, na, d + e, -0.14), pt(b, nb, d + e, -0.14), pt(b, nb, d + e, 0), pt(a, na, d + e, 0)] : [pt(b, nb, d - e, -0.14), pt(a, na, d - e, -0.14), pt(a, na, d - e, 0), pt(b, nb, d - e, 0)]; D.quad(...L, [na[0] * k, 0, na[1] * k], UV, fer, LISO); } }
  }
  if (tv.length) c.trimesh.push([tv, ti, 'dirt']);
  /* travessas de betão, menos por baixo das estradas */ const passo = tel ? 1.6 : 1.1, k0 = shade('#a49c8e', 0.72); let resto = 0; for (let i = 1; i < P0.length; i++) { const a = P0[i - 1], b = P0[i], L = hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L; for (; resto < L; resto += passo) { const t = resto / L, x = a[0] + dx * resto, y = a[1] + (b[1] - a[1]) * t - 0.1, z = a[2] + dz * resto; if (PASSAGENS.some(p => hypot(p.x - x, p.z - z) < p.hw + (p.i ? 0.6 : 11))) continue; const D = c.dgb(x, z), h = 0.13, w = 1.2, X = (u, v, Y) => [x + dx * u - dz * v, y + Y, z + dz * u + dx * v]; D.quad(X(-h, -w, 0), X(-h, w, 0), X(h, w, 0), X(h, -w, 0), [0, 1, 0], UV, k0, LISO); if (!tel) for (const s of [-1, 1]) D.quad(...(s > 0 ? [X(h, -w, 0), X(h, w, 0), X(h, w, -0.1), X(h, -w, -0.1)] : [X(-h, w, 0), X(-h, -w, 0), X(-h, -w, -0.1), X(-h, w, -0.1)]), [dx * s, 0, dz * s], UV, k0, LISO); } resto -= L; }
}
const chaoEm = (c, x, z) => { const p = plano(x, z); if (p) return p.y; const q = c.nearPath(x, z); return q && q.d < q.hw + 0.5 ? q.y : c.height(x, z); };
// Passagem de nível: lajes de betão entre os carris com rampa dos dois lados, cruz de Santo André, luzes e a base da cancela
function passagem(c, P) {
  const o = naLinha(P.s), tx = o.tx, tz = o.tz, l = hypot(tx, tz), ux = tx / l, uz = tz / l, nx = -uz, nz = ux, hw = P.hw + 0.6, tv = [], ti = [], C = [0.82, 0.82, 0.82], e = [0, 9, 0, 0], D = c.dgb(P.x, P.z), G = c.ggb(P.x, P.z);
  /* a estrada tem lombo: o meio é 5 cm mais alto do que as bermas */ const U = [-1, -0.5, 0, 0.5, 1], lombo = u => P.i && P.i < 5 ? 0.05 * (1 - abs(u)) : 0, fila = (d, dy) => U.map(s => { const u = s * hw, q = naLinha(P.s + u), x = q.x + nx * d, z = q.z + nz * d; return [x, dy === null ? chaoEm(c, x, z) + 0.012 + lombo(s) : q.y + dy, z]; }), d1 = P.i === 0 ? 11.6 : 1.5, /* numa rua a subir as lajes acompanham um pouco a ladeira, e a rampa é mais comprida */ meia = d => { const q = naLinha(P.s); return chaoEm(c, q.x + nx * d, q.z + nz * d); }, la = P.i === 4 ? 6.4 : 3.9, k4 = P.i === 4 ? max(-0.09, min(0.09, (meia(la) - meia(-la)) / la * 0.35)) : 0, L = [fila(-d1 - la + 1.5, null), fila(-d1, -0.012 - k4), fila(1.5, -0.012 + k4), fila(la, null)];
  for (let k = 1; k < 4; k++) for (let j = 1; j < 5; j++) { const A = L[k - 1], B = L[k], q = [A[j - 1], B[j - 1], B[j], A[j]], v1 = [q[1][0] - q[0][0], q[1][2] - q[0][2]], v2 = [q[2][0] - q[1][0], q[2][2] - q[1][2]]; if (v1[1] * v2[0] - v1[0] * v2[1] < 0) q.reverse(); G.quad(...q, [0, 1, 0], q.map(p => [p[0], p[2]]), C, e); const n = tv.length / 3; tv.push(...q[0], ...q[1], ...q[2], ...q[3]); ti.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  c.trimesh.push([tv, ti, 'asphalt']);
  /* a estrada: direcção e meia largura no sítio */ let ex = nx, ez = nz, m = 1e9; for (const E of c.edges) for (let i = 1; i < E.pts.length; i++) { const a = E.pts[i - 1], b = E.pts[i], X = b[0] - a[0], Z = b[2] - a[2], q = X * X + Z * Z, t = q ? max(0, min(1, ((P.x - a[0]) * X + (P.z - a[2]) * Z) / q)) : 0, d = hypot(P.x - a[0] - X * t, P.z - a[2] - Z * t); if (d < m) { m = d; ex = X / Math.sqrt(q); ez = Z / Math.sqrt(q); P.e = E; } }
  if (ex * nx + ez * nz < 0) { ex = -ex; ez = -ez; } P.ex = ex; P.ez = ez; P.postes = []; const br = [0.86, 0.85, 0.82], vm = shade('#c8281c', 0.95), pr = [0.05, 0.05, 0.055];
  for (const s of [1, -1]) { // à direita de quem chega, dos dois lados da linha
    const dl = P.i === 0 && s > 0 ? 15 : 5.4, rx = -ez * s, rz = ex * s; /* quem chega do lado −s anda para +s·e */ const px = P.x - ex * s * dl + rx * (P.hw + 1.1), pz = P.z - ez * s * dl + rz * (P.hw + 1.1), y = chaoEm(c, px, pz) + (plano(px, pz) ? 0.16 : 0), yaw = atan2(-ex * s, -ez * s), M = D.m;
    D.m = mat(px, y, pz, yaw); D.box(-0.06, 0, -0.06, 0.06, 3.1, 0.06, br, LISO); for (const a of [-1, 1]) { D.m = mat(px, y + 2.85, pz, yaw).multiply(mat(0, 0, 0.08, 0, 0, a * 0.72)); D.box(-0.62, -0.08, 0, 0.62, 0.08, 0.03, br, LISO, true); for (const b of [-1, 1]) D.box(b > 0 ? 0.42 : -0.62, -0.081, -0.002, b > 0 ? 0.62 : -0.42, 0.081, 0.034, vm, LISO, true); } D.m = mat(px, y, pz, yaw);
    D.box(-0.42, 1.98, 0.02, 0.42, 2.34, 0.1, pr, LISO, true); D.box(-0.2, 0, 0.12, 0.2, 1.05, 0.5, shade('#d9a51e', 0.9), LISO); D.m = M; c.solidR(px, pz, 0.24, 0.3, y - 0.5, y + 3, yaw, 'pave'); P.postes.push({ x: px, y, z: pz, yaw, s, dl, comp: P.hw + 1.4 });
  }
  c.lamps.push([P.x + ex * 6, P.z + ez * 6, 13, 1, 0.86, 0.6]);
}
// Cais ao longo da linha direita (eixo x): dA…dB ao lado do eixo, com degraus a meio e rampas nas pontas
function cais(c, e, s, dA, dB, rua) {
  const x0 = e.x - e.hl, x1 = e.x + e.hl, Y = naLinha(e.s).y, T = Y + 0.92, za = e.z + s * dA, zb = e.z + s * dB, z0 = min(za, zb), z1 = max(za, zb), F = c.fgb(e.x, z0), D = c.dgb(e.x, z0), cm = shade('#b9b2a6', 0.85), am = shade('#e6b32a', 0.9), pe = Y - 1.6;
  F.box(x0, pe, z0, x1, T, z1, cm, LISO); c.solid(x0, pe, z0, x1, T, z1); D.box(x0, T, s > 0 ? z0 : z1 - 0.42, x1, T + 0.012, s > 0 ? z0 + 0.42 : z1, am, LISO);
  for (const k of [-1, 1]) { const a = k > 0 ? x1 : x0, b = a + k * 6.5, yb = Y - 0.3, q = [[a, T, z0], [a, T, z1], [b, yb, z1], [b, yb, z0]]; if (k > 0) q.reverse(); F.quad(...q, [k * 0.18, 1, 0], UV, cm, LISO); for (const w of [-1, 1]) { const z = w > 0 ? z1 : z0, A = [[a, pe, z], [b, pe, z], [b, yb, z], [a, T, z]]; F.quad(...(w * k > 0 ? A : [A[1], A[0], A[3], A[2]]), [0, 0, w], UV, cm, LISO); } const v = [a, T, z0, a, T, z1, b, yb, z1, b, yb, z0]; c.trimesh.push([v, [0, 1, 2, 0, 2, 3], 'pave']); }
  if (rua) for (let k = 0; k < 3; k++) { const h = T - 0.24 * (k + 1), a = z1 + k * 0.42, b = a + 0.42; F.box(e.x - 6, pe, a, e.x + 6, h, b, cm, LISO); c.solid(e.x - 6, pe, a, e.x + 6, h, b); }
  const zc = (z0 + z1) / 2; telheiro(c, e.x - 13, zc - 1.35, e.x + 13, zc + 1.35, 2.9, '#9a4a30', { y: T, passo: 6.5 }); for (const x of [-9.5, -3.2, 3.2, 9.5]) c.props.push(['bench', e.x + x, T + 0.02, zc + s * 0.55, s > 0 ? PI : 0]); for (const x of [-20, 20]) { D.box(e.x + x - 0.05, T, zc - 0.05, e.x + x + 0.05, T + 3.6, zc + 0.05, [0.3, 0.31, 0.32], LISO); D.box(e.x + x - 0.35, T + 3.55, zc - 0.12, e.x + x + 0.35, T + 3.66, zc + 0.12, [0.3, 0.31, 0.32], LISO); c.neonGB.box(e.x + x - 0.3, T + 3.52, zc - 0.09, e.x + x + 0.3, T + 3.55, zc + 0.09, [1.5, 1.3, 0.95]); c.lamps.push([e.x + x, zc, 13, 1, 0.88, 0.66]); }
  for (const x of [-16.5, 16.5]) { for (const k of [-1.5, 1.5]) D.box(e.x + x + k - 0.05, T, zc - 0.05, e.x + x + k + 0.05, T + 2.6, zc + 0.05, [0.3, 0.31, 0.32], LISO); for (const n of [-1, 1]) c.letreiro(e.nome.toUpperCase(), e.x + x, T + 2.3, zc + n * 0.14, 0, n, 3.4, { fundo: '#7a2f22', cor: '#ffe7c2', h: 0.62, caixa: n > 0 }); }
}
// Pára-choques no fim da linha
function batente(c, x, y, z, yaw) { const D = c.dgb(x, z), M = D.m; D.m = mat(x, y, z, yaw); for (const s of [-0.72, 0.72]) { D.box(s - 0.09, 0, -0.5, s + 0.09, 1.05, 0.1, [0.25, 0.25, 0.26], LISO); D.box(s - 0.16, 0.75, 0.1, s + 0.16, 1.07, 0.3, [0.08, 0.08, 0.08], LISO, true); } D.box(-1.25, 0.72, -0.12, 1.25, 1.1, 0.1, shade('#c8281c', 0.9), LISO, true); for (const u of [-0.75, 0, 0.75]) D.box(u - 0.18, 0.721, -0.121, u + 0.18, 1.101, 0.105, [0.9, 0.9, 0.88], LISO, true); D.m = M; c.solidR(x, z, 1.3, 0.35, y - 0.4, y + 1.1, yaw, 'pave'); }

export function constroi(c) {
  const tel = leve(c.Q);
  /* o que a cidade tinha posto no caminho da linha: sai. As coisas das estações entram depois */ const limpa = (L, x, z, r) => { if (!L) return; let k = 0; for (const o of L) if (!tapaLinha(o[x], o[z], r, r > 1 ? 0 : -0.4) || plano(o[x], o[z])?.id === 'viana' && perto(o[x], o[z], 31)?.d > 2.6 || plano(o[x], o[z])?.id === 'centro' && perto(o[x], o[z], 31)?.d > 2.6) L[k++] = o; L.length = k; };
  limpa(c.props, 1, 3, 0.4); limpa(c.trees, 0, 2, 1.2); limpa(c.palms, 0, 2, 0.6); limpa(c.baobabs, 0, 2, 3); limpa(c.tufts, 0, 2, 0); limpa(c.parking, 0, 2, 2.6);
  const a = ESTACOES[1].s, T = DESVIO.ate; via(c, FIO.filter(p => p[3] <= a - T).map(p => [p[0], p[1], p[2]]).concat([ponto(a - T)]), tel); via(c, [ponto(a + T), ...FIO.filter(p => p[3] > a + T).map(p => [p[0], p[1], p[2]])], tel);
  for (const s of [1, -1]) { const L = []; for (let u = a - T; u <= a + T + 0.01; u += 4) { const p = naLinha(u), l = hypot(p.tx, p.tz), d = desvio(u, s); L.push([p.x - p.tz / l * d, p.y, p.z + p.tx / l * d]); } via(c, L, tel, { chao: s > 0 }); }
  via(c, RESGUARDO, tel); batente(c, -170, 0.36, -396.6, PI); batente(c, -179.9, 0.36, -396.6, PI); batente(c, 1201.5, 14.36, -480, -PI / 2);
  for (const P of PASSAGENS) passagem(c, P);
  const [, tx, fi] = ESTACOES; cais(c, tx, 1, DESVIO.larg + 1.7, DESVIO.larg + 5, true); cais(c, tx, -1, DESVIO.larg + 1.7, DESVIO.larg + 5, false); cais(c, fi, 1, 1.7, 5.4, true);
}
const ponto = s => { const p = naLinha(s); return [p.x, p.y, p.z]; };
