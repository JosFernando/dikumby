// Ferramentas de modelação dos veículos: cascas lisas, rodas, caixas de canto quebrado e letras pintadas à mão.
// Tudo cai numa só geometria com cor e aMat por vértice, para usar a pintura dos carros sem materiais novos.
import * as THREE from 'three';
import { GB, col } from '../geo.js';

// aMat = [metal, rugosidade, pintura (1 = cor do veículo, 0.5 = lacado com a cor do vértice), luz]
export const TINTA = [0.1, 0.25, 1, 0], LACA = [0.1, 0.25, 0.5, 0], MATE = [0, 0.72, 0, 0], BORRACHA = [0, 0.93, 0, 0], CROMO = [0.95, 0.2, 0, 0], ACO = [0.75, 0.42, 0, 0], VIDRO = [0.5, 0.05, 0, 0], LONA = [0, 0.95, 0, 0], FAROL = [0.1, 0.12, 0, 1], STOP = [0, 0.3, 0, 2], PISCA = [0, 0.3, 0, 6], MOSTRADOR = [0, 0.5, 0, 7];
export const PRETO = [0.02, 0.02, 0.022], GRAFITE = [0.07, 0.07, 0.075], PRATA = [0.62, 0.62, 0.64], BRANCO = [0.86, 0.85, 0.82], ESCURO = [0.035, 0.037, 0.04], COURO = [0.05, 0.035, 0.028];
export const novo = () => new GB('aMat', 4);
const RZ = new THREE.Matrix4().makeRotationZ(Math.PI / 2), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
// Põe a matriz de trabalho: posição, rotação (rad) e, se x, com o eixo dos tornos deitado ao longo de x
export const em = (g, x, y, z, rx = 0, ry = 0, rz = 0, deitado = false) => { m1.makeRotationFromEuler(eu.set(rx, ry, rz)).setPosition(x, y, z); g.m = (deitado ? m2.multiplyMatrices(m1, RZ) : m1).clone(); return g; };
export const solto = g => { g.m = null; return g; };

// ---------- Casca: secções seguidas, normais lisas. secs[i][j] = [x, y, z] ----------
// o = { anel, tinta(i, j) -> [cor, aMat] | null, cor, e, dentro, pontas }
const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
export function casca(g, secs, o = {}) {
  const n = secs.length, k = secs[0].length, J = o.anel ? k : k - 1, nor = secs.map(s => s.map(() => [0, 0, 0])); let vol = 0;
  const c = [0, 0, 0]; let q = 0; for (const s of secs) for (const p of s) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; q++; } c[0] /= q; c[1] /= q; c[2] /= q;
  for (let i = 0; i < n - 1; i++) { const cs = [0, 0, 0]; for (const p of secs[i]) for (let t = 0; t < 3; t++) cs[t] += p[t] / k; for (let j = 0; j < J; j++) { const j2 = (j + 1) % k, a = secs[i][j], b = secs[i + 1][j], d = secs[i][j2], e = secs[i + 1][j2]; A.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]); B.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]); N.crossVectors(A, B); vol += N.x * (a[0] + e[0] - 2 * cs[0]) + N.y * (a[1] + e[1] - 2 * cs[1]) + (o.anel ? 0 : N.z * (a[2] - c[2]) * 0.2); for (const [y, z] of [[i, j], [i + 1, j], [i, j2], [i + 1, j2]]) { const v = nor[y][z]; v[0] += N.x; v[1] += N.y; v[2] += N.z; } } }
  let s = vol < 0 ? -1 : 1; if (o.dentro) s = -s; for (const l of nor) for (const v of l) { const h = Math.hypot(...v) || 1; v[0] *= s / h; v[1] *= s / h; v[2] *= s / h; }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < J; j++) { const j2 = (j + 1) % k, t = o.tinta ? o.tinta(i, j) : [o.cor, o.e]; if (!t) continue; const cl = col(t[0] || [1, 1, 1]), e = t[1] || o.e, L = s > 0 ? [[i, j], [i + 1, j], [i + 1, j2], [i, j2]] : [[i, j], [i, j2], [i + 1, j2], [i + 1, j]], v = L.map(([a, b]) => { const p = secs[a][b], m = nor[a][b]; return g.vert(p[0], p[1], p[2], m[0], m[1], m[2], a, b, cl, e); }); g.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
  if (o.pontas) for (const [i, z] of [[0, -1], [n - 1, 1]]) { const S = secs[i], cl = col(o.corPonta || o.cor || [1, 1, 1]), m = [0, 0, 0]; for (const p of S) for (let t = 0; t < 3; t++) m[t] += p[t] / k; const cv = g.vert(m[0], m[1], m[2], 0, 0, z, 0, 0, cl, o.ePonta || o.e), vs = S.map(p => g.vert(p[0], p[1], p[2], 0, 0, z, 0, 0, cl, o.ePonta || o.e)); for (let j = 0; j < J; j++) { const a = S[j], b = S[(j + 1) % k], cz = (a[0] - m[0]) * (b[1] - m[1]) - (a[1] - m[1]) * (b[0] - m[0]); cz * z > 0 ? g.i.push(cv, vs[j], vs[(j + 1) % k]) : g.i.push(cv, vs[(j + 1) % k], vs[j]); } }
  return g;
}
// Secção em superelipse no plano z: rx, ry meias medidas, n expoente (2 = elipse, 4 = quase caixa)
export const oval = (x, y, z, rx, ry, seg = 14, n = 2, fundo = 1) => Array.from({ length: seg }, (_, j) => { const t = j / seg * Math.PI * 2 + Math.PI / seg, c = Math.cos(t), s = Math.sin(t); return [x + Math.sign(c) * Math.abs(c) ** (2 / n) * rx, y + Math.sign(s) * Math.abs(s) ** (2 / n) * ry * (s < 0 ? fundo : 1), z]; });

// Caixa com as arestas de cima quebradas: apanha a luz como chapa dobrada
export function bloco(g, x0, y0, z0, x1, y1, z1, cor, e, b = 0.02) {
  const S = [[x0, y0, z0, x1, z1], [x0, y1 - b, z0, x1, z1], [x0 + b, y1, z0 + b, x1 - b, z1 - b]], cl = col(cor), P = S.map(([a, y, c, d, f]) => [[a, y, f], [d, y, f], [d, y, c], [a, y, c]]), nn = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const k = (j + 1) % 4, n = nn[j]; g.quad(P[i][j], P[i][k], P[i + 1][k], P[i + 1][j], i ? [n[0] * 0.7, 0.7, n[2] * 0.7] : n, uv, cl, e); }
  g.quad(P[2][0], P[2][1], P[2][2], P[2][3], [0, 1, 0], uv, cl, e); g.quad(P[0][3], P[0][2], P[0][1], P[0][0], [0, -1, 0], uv, cl, e); return g;
}
// Placa fina de quatro cantos, com as duas faces
export function placa(g, a, b, c, d, cor, e) { A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); N.crossVectors(A, B).normalize(); const uv = [[0, 0], [1, 0], [1, 1], [0, 1]], cl = col(cor); g.quad(a, b, c, d, [N.x, N.y, N.z], uv, cl, e); g.quad(d, c, b, a, [-N.x, -N.y, -N.z], uv, cl, e); return g; }

// ---------- Roda com o eixo em x, centrada na origem ----------
// o = { r, l (meia largura do pneu), aro, raios, seg, tipo: 'raios'|'liga', corAro, disco }
export function roda(o) {
  const g = novo(), { r, l, seg = 20 } = o, a = o.aro ?? r * 0.76, C = o.corAro || PRATA, E = o.eAro || CROMO; em(g, 0, 0, 0, 0, 0, 0, true);
  g.lathe(0, 0, [[a, -l * 0.62], [a + (r - a) * 0.45, -l], [r * 0.975, -l * 0.62], [r, 0], [r * 0.975, l * 0.62], [a + (r - a) * 0.45, l], [a, l * 0.62]], seg, PRETO, BORRACHA);
  g.lathe(0, 0, [[a, l * 0.62], [a - 0.014, l * 0.5], [a - 0.02, 0], [a - 0.014, -l * 0.5], [a, -l * 0.62]], seg, C, E);
  g.lathe(0, 0, [[0.012, -l * 1.5], [r * 0.13, -l * 1.4], [r * 0.13, l * 1.4], [0.012, l * 1.5]], 10, o.corCubo || PRATA, ACO);
  if (o.disco) { g.lathe(0, 0, [[r * 0.28, l * 1.35], [r * 0.5, l * 1.35], [r * 0.5, l * 1.5], [r * 0.28, l * 1.5], [r * 0.28, l * 1.35]], 16, PRATA, CROMO); } solto(g);
  if (o.tipo === 'liga') for (let k = 0; k < (o.raios || 5); k++) { const t = k / (o.raios || 5) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), w = 0.03, p = [-s * w, c * w]; g.m = null; for (const x of [-l * 0.35, l * 0.35]) { const q = [[x, c * r * 0.1 + p[0] * 1.4, s * r * 0.1 + p[1] * 1.4], [x, c * a + p[0], s * a + p[1]], [x, c * a - p[0], s * a - p[1]], [x, c * r * 0.1 - p[0] * 1.4, s * r * 0.1 - p[1] * 1.4]]; placa(g, ...q, C, E); } }
  else for (let k = 0; k < (o.raios || 16); k++) { const t = k / (o.raios || 16) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), x = (k % 2 ? 1 : -1) * l * 1.1; g.tube([[x, c * r * 0.11, s * r * 0.11], [0, c * a, s * a]], 0.0035, 3, C, E); }
  return g;
}

// ---------- Letras pintadas: traços em vez de texturas ----------
const LT = { A: ['0,0 2,6 4,0', '0.8,2.2 3.2,2.2'], B: ['0,0 0,6 3,6 4,5 4,4 3,3.2 0,3.2', '3,3.2 4,2.2 4,1 3,0 0,0'], C: ['4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1'], D: ['0,0 0,6 2.6,6 4,4.6 4,1.4 2.6,0 0,0'], E: ['4,0 0,0 0,6 4,6', '0,3.1 3.2,3.1'], F: ['0,0 0,6 4,6', '0,3.1 3,3.1'], G: ['4,5 3,6 1,6 0,5 0,1 1,0 3,0 4,1 4,2.8 2.4,2.8'], H: ['0,0 0,6', '4,0 4,6', '0,3.1 4,3.1'], I: ['0,0 0,6'], J: ['0,1 1,0 2.2,0 3.2,1 3.2,6'], K: ['0,0 0,6', '4,6 0,2.6', '1.4,3.7 4,0'], L: ['0,6 0,0 3.8,0'], M: ['0,0 0,6 2.3,2.4 4.6,6 4.6,0'], N: ['0,0 0,6 4,0 4,6'], O: ['1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0'], P: ['0,0 0,6 3,6 4,5 4,3.8 3,2.8 0,2.8'], Q: ['1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0', '2.4,1.6 4.2,-0.4'], R: ['0,0 0,6 3,6 4,5 4,3.8 3,2.8 0,2.8', '2,2.8 4,0'], S: ['4,5 3,6 1,6 0,5 0,4 1,3.2 3,2.8 4,2 4,1 3,0 1,0 0,1'], T: ['0,6 4,6', '2,6 2,0'], U: ['0,6 0,1 1,0 3,0 4,1 4,6'], V: ['0,6 2,0 4,6'], W: ['0,6 1.1,0 2.4,4.4 3.7,0 4.8,6'], X: ['0,0 4,6', '0,6 4,0'], Y: ['0,6 2,3 4,6', '2,3 2,0'], Z: ['0,6 4,6 0,0 4,0'], 0: ['1,0 0,1 0,5 1,6 3,6 4,5 4,1 3,0 1,0'], 1: ['0,4.8 1.4,6 1.4,0'], 2: ['0,5 1,6 3,6 4,5 4,4 0,0 4,0'], 3: ['0,6 4,6 1.8,3.6 3,3.4 4,2.4 4,1 3,0 1,0 0,1'], 4: ['3,0 3,6 0,2 4.2,2'], 5: ['4,6 0.4,6 0,3.2 3,3.6 4,2.6 4,1 3,0 1,0 0,1'], 6: ['3.6,6 1,4 0,2.4 0,1 1,0 3,0 4,1 4,2.4 3,3.3 0.6,3'], 7: ['0,6 4,6 1.4,0'], 8: ['1,3.2 0,4.2 0,5 1,6 3,6 4,5 4,4.2 3,3.2 1,3.2 0,2.2 0,1 1,0 3,0 4,1 4,2.2 3,3.2'], 9: ['0.4,0 3,2 4,3.6 4,5 3,6 1,6 0,5 0,3.6 1,2.7 3.4,3'], '-': ['0.4,3 2.6,3'], '.': ['0,0 0,0.4'], '&': ['4,0 0.8,4.6 1.6,6 2.6,5 0,1.6 1,0 2.4,0 4,2.2'] };
const LARG = { I: 0.2, M: 4.6, W: 4.8, 1: 1.6, '-': 3, '.': 0.3, J: 3.2, ' ': 1.6 }, SINAL = { '\u0301': '1.8,6.9 2.9,8', '\u0303': '0.6,7 1.4,7.7 2.6,7 3.4,7.7', '\u0302': '0.8,7 2,7.9 3.2,7', '\u0327': '2,0 2.4,-1 1.5,-1.5', '\u0300': '2.2,6.9 1.1,8' };
const GL = {}; const glifo = c => GL[c] ||= (LT[c] || []).map(t => t.split(' ').map(p => p.split(',').map(Number)));
export const largura = (t, alt) => { let x = 0; for (const c of t.toUpperCase().normalize('NFD')) if (!SINAL[c]) x += (LARG[c] ?? 4) + 1.5; return (x - 1.5) * alt / 6; };
// mapa(u, v) -> [x, y, z] põe cada ponto na superfície; u para a direita de quem lê, v para cima, em metros. n = normal para fora
export function letras(g, texto, { mapa, n, alt = 0.1, esp = 0.18, cor = BRANCO, e = LACA, meio = true, inclina = 0 }) {
  const k = alt / 6, t = esp * alt / 2, cl = col(cor); let x = meio ? -largura(texto, alt) / 2 : 0, ant = 0; const seg = (a, b, ox) => { const ax = ox + a[0] * k + a[1] * k * inclina, ay = a[1] * k, bx = ox + b[0] * k + b[1] * k * inclina, by = b[1] * k, l = Math.hypot(bx - ax, by - ay) || 1e-3, dx = (bx - ax) / l * t, dy = (by - ay) / l * t, P = [[ax - dx + dy, ay - dy - dx], [bx + dx + dy, by + dy - dx], [bx + dx - dy, by + dy + dx], [ax - dx - dy, ay - dy + dx]].map(p => mapa(p[0], p[1])), nn = typeof n === 'function' ? n((ax + bx) / 2, (ay + by) / 2) : n; g.quad(P[0], P[1], P[2], P[3], nn, [[0, 0], [1, 0], [1, 1], [0, 1]], cl, e); };
  for (const c of texto.toUpperCase().normalize('NFD')) { if (SINAL[c]) { const L = SINAL[c].split(' ').map(p => p.split(',').map(Number)); for (let i = 1; i < L.length; i++) seg(L[i - 1], L[i], ant); continue; } for (const L of glifo(c)) for (let i = 1; i < L.length; i++) seg(L[i - 1], L[i], x); ant = x; x += ((LARG[c] ?? 4) + 1.5) * k; }
  return g;
}
export const triangulos = o => { let n = 0; o.traverse?.(m => { if (m.geometry) n += (m.geometry.index?.count || m.geometry.attributes.position.count) / 3; }); return n; };
