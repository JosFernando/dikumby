// Stand Mô Kota, no canto vazio ao lado da Mutamba: o edifício, o pátio, o prato giratório e, no porto, o contentor das
// encomendas. Só o que está sempre lá; o negócio (ver, regatear, assinar, receber a chave) está em js/mod/stand.js.
import * as THREE from 'three';
import { col, GB } from '../geo.js';

const LISO = [9, 1, 1, 0.25], POLIDO = [9, 1, 1, 0.8], PI = Math.PI;
export const COR = { noite: '#14304a', fogo: '#e2571e', cal: '#f1ece0', luz: '#ffd9a8', pau: '#6b4526' };
// O meio do prato. A frente do stand olha para oeste, para o largo da Mutamba
const X = -83, Z = 275;

// Bandeirinhas num fio com barriga
function fio(c, A, B, n, cores) {
  const g = c.dgb((A[0] + B[0]) / 2, (A[2] + B[2]) / 2), P = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - Math.sin(t * PI) * 0.75, A[2] + (B[2] - A[2]) * t], dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz), N = [-dz / l, 0.1, dx / l]; g.tube(Array.from({ length: 9 }, (_, i) => P(i / 8)), 0.012, 4, [0.2, 0.2, 0.2], LISO);
  for (let i = 0; i < n; i++) { const a = P((i + 0.12) / n), b = P((i + 0.72) / n), p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.4, (a[2] + b[2]) / 2], k = col(cores[i % cores.length]), uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; g.quad(a, p, p, b, N, uv, k, LISO); g.quad(b, p, p, a, N.map(v => -v), uv, k, LISO); }
}
// Caixa rodada no pormenor da cidade
const torta = (g, x, y, z, yaw, w, h, d, cor, e = LISO) => { const m = g.m; g.m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z); g.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, col(cor), e, true); g.m = m; };

export function ergue(c) {
  const y = c.ground(X, Z); if (c.boxes.some(b => b[3] > X - 27 && b[0] < X + 13 && b[5] > Z - 13 && b[2] < Z + 14 && b[4] > y + 0.4 && b[1] < y + 3)) { console.warn('stand: terreno ocupado'); return; }
  // As árvores e os adereços que o quarteirão lá tinha saem com as raízes
  const sai = (x, z) => x > X - 28 && x < X + 13 && z > Z - 14.5 && z < Z + 15; for (const k of ['trees', 'palms']) for (const q of c[k]) if (sai(q[0], q[2])) c.cyls = c.cyls.filter(w => Math.hypot(w[0] - q[0], w[2] - q[2]) > 0.3); c.trees = c.trees.filter(q => !sai(q[0], q[2])); c.palms = c.palms.filter(q => !sai(q[0], q[2])); c.props = c.props.filter(q => !sai(q[1], q[3]));
  const f = c.fgb(X, Z), d = c.dgb(X, Z), D = (x, z) => c.dgb(x, z), cal = col(COR.cal), n = col(COR.noite), solido = (x0, y0, z0, x1, y1, z1) => c.solid(x0, y + y0, z0, x1, y + y1, z1);
  const F = (x0, y0, z0, x1, y1, z1, k, e = LISO, g = f) => g.box(x0, y + y0, z0, x1, y + y1, z1, k, e, true);
  // Chão do pátio e chão polido lá dentro
  c.ggb(X - 17, Z).top(X - 26.5, Z - 13, X - 8, Z + 13.4, y + 0.02, [1.25, 1.22, 1.18], [0, 9, 0, 0]); F(X - 8, -0.05, Z - 12, X + 11.7, 0.022, Z + 12, [0.68, 0.655, 0.61], [9, 1, 1, 0.42], d);
  // Paredes, tecto, frontão e colunas. A frente fica aberta: os carros entram e saem por ali
  F(X + 11.7, 0, Z - 12, X + 12, 4.7, Z + 12, cal); solido(X + 11.7, 0, Z - 12, X + 12, 4.7, Z + 12); F(X + 3.4, 0, Z - 12, X + 11.7, 4.7, Z - 11.75, cal); solido(X + 3.4, 0, Z - 12, X + 11.7, 4.7, Z - 11.75); F(X + 1.5, 0, Z + 11.75, X + 11.7, 4.7, Z + 12, cal); solido(X + 1.5, 0, Z + 11.75, X + 11.7, 4.7, Z + 12);
  F(X - 8, 4.7, Z - 12.4, X + 12.2, 5.05, Z + 12.4, [0.86, 0.85, 0.82]); solido(X - 8.2, 4.7, Z - 12.4, X + 12.2, 5.05, Z + 12.4); F(X - 8.25, 4.45, Z - 12.65, X - 8, 5.7, Z + 12.65, n); for (const s of [-1, 1]) F(X - 8, 4.45, s > 0 ? Z + 12.4 : Z - 12.65, X + 12.2, 5.7, s > 0 ? Z + 12.65 : Z - 12.4, n); F(X + 11.95, 4.45, Z - 12.65, X + 12.2, 5.7, Z + 12.65, n);
  for (const z of [-11.6, -4, 4, 11.6]) { d.lathe(X - 7.5, Z + z, [[0.24, y], [0.24, y + 0.12], [0.15, y + 0.16], [0.15, y + 4.7]], 14, col('#d9d5ca'), LISO); solido(X - 7.66, 0, Z + z - 0.16, X - 7.34, 4.7, Z + z + 0.16); }
  const N = c.neonGB, fogo = col(COR.fogo); N.box(X - 8.33, y + 4.36, Z - 12.65, X - 8.26, y + 4.44, Z + 12.65, fogo.map(v => v * 2.4), null, true); for (const z of [-8.6, -2.9, 2.9, 8.6]) N.box(X - 6.4, y + 4.63, Z + z - 0.05, X + 10.4, y + 4.69, Z + z + 0.05, [1.9, 1.85, 1.7], null, true);
  c.letreiro('STAND MÔ KOTA', X - 8.38, y + 5.08, Z, -1, 0, 9.4, { h: 1.14, fundo: COR.noite, cor: COR.luz }); c.letreiro('AUTOMÓVEIS · TROCAS · PRESTAÇÕES', X + 1.6, y + 5.08, Z - 12.78, 0, -1, 9, { h: 0.95, fundo: COR.noite, cor: COR.luz });
  // Prato giratório
  d.lathe(X, Z, [[0.001, y + 0.03], [3.3, y + 0.03], [3.3, y + 0.13], [3.2, y + 0.16], [0.001, y + 0.16]], 44, col('#23272d'), POLIDO); N.lathe(X, Z, [[3.32, y + 0.06], [3.35, y + 0.08], [3.32, y + 0.1]], 44, fogo.map(v => v * 1.9)); c.cyls.push([X, y + 0.08, Z, 3.3, 0.08]);
  // Escritório: secretária, ecrã com a factura aberta, cadeiras, pastas e o chaveiro na parede
  const ex = X + 8.7, ez = Z - 7.4; F(ex - 0.42, 0.7, ez - 1.05, ex + 0.42, 0.76, ez + 1.05, col(COR.pau), POLIDO, d); F(ex + 0.3, 0, ez - 1, ex + 0.38, 0.7, ez + 1, col('#50331c'), LISO, d); for (const s of [-1, 1]) F(ex - 0.38, 0, ez + s * 0.98 - 0.03, ex + 0.38, 0.7, ez + s * 0.98 + 0.03, col('#50331c'), LISO, d); solido(ex - 0.42, 0, ez - 1.05, ex + 0.42, 0.78, ez + 1.05);
  F(ex - 0.05, 0.76, ez - 0.1, ex + 0.05, 0.92, ez + 0.1, [0.08, 0.08, 0.09], LISO, d); F(ex - 0.03, 0.88, ez - 0.32, ex + 0.02, 1.26, ez + 0.32, [0.06, 0.06, 0.07], LISO, d); for (let k = 0; k < 3; k++) F(ex - 0.2 + k * 0.04, 0.76, ez + 0.55 + k * 0.03, ex + 0.1 + k * 0.04, 0.775 + k * 0.012, ez + 0.78 + k * 0.03, k % 2 ? [0.9, 0.89, 0.85] : [0.62, 0.7, 0.78], LISO, d);
  for (const [x, z, r] of [[ex - 1.15, ez - 0.45, 0.2], [ex - 1.15, ez + 0.5, -0.25], [ex + 1.05, ez, PI]]) { torta(D(x, z), x, y + 0.42, z, r, 0.48, 0.07, 0.48, COR.fogo); torta(D(x, z), x - Math.cos(r) * 0.22, y + 0.48, z + Math.sin(r) * 0.22, r, 0.06, 0.5, 0.46, COR.fogo); torta(D(x, z), x, y, z, r, 0.07, 0.42, 0.07, '#2a2d31'); torta(D(x, z), x, y, z, r, 0.4, 0.04, 0.4, '#2a2d31'); }
  F(X + 11.35, 0, Z - 11.6, X + 11.7, 2.1, Z - 9.4, col('#50331c'), LISO, d); solido(X + 11.35, 0, Z - 11.6, X + 11.7, 2.1, Z - 9.4); for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) F(X + 11.2, 0.22 + r * 0.47, Z - 11.5 + k * 0.186, X + 11.36, 0.56 + r * 0.47 - ((k * 7 + r) % 3) * 0.02, Z - 11.34 + k * 0.186, col(['#14304a', '#e2571e', '#5a7a3a', '#8a2f2a', '#d8c9a4'][(k * 3 + r * 2) % 5]), LISO, d);
  F(X + 11.62, 1.2, Z - 8.6, X + 11.7, 2.05, Z - 7.2, col(COR.pau), LISO, d); for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) if ((k + r * 2) % 5) F(X + 11.57, 1.3 + r * 0.19, Z - 8.48 + k * 0.18, X + 11.62, 1.39 + r * 0.19, Z - 8.45 + k * 0.18, (k + r) % 3 ? [0.75, 0.73, 0.68] : fogo, LISO, d);
  { const x = X + 11.2, z = Z - 6.2; F(x - 0.17, 0, z - 0.17, x + 0.17, 0.95, z + 0.17, [0.86, 0.87, 0.88], LISO, d); d.lathe(x, z, [[0.06, y + 0.95], [0.14, y + 1.03], [0.15, y + 1.34], [0.02, y + 1.38]], 12, [0.35, 0.6, 0.78], POLIDO); solido(x - 0.17, 0, z - 0.17, x + 0.17, 1.35, z + 0.17); }
  // Pátio: três lugares em espinha e o recinto das entregas, com risca laranja
  const patio = [-8.6, -3.1, 2.4].map(z => ({ x: X - 17, z: Z + z, y: y, yaw: -PI / 2 + 0.36 })); for (const p of patio) for (const s of [-1, 1]) { const a = p.yaw, x = p.x + Math.cos(a) * s * 1.5, z = p.z - Math.sin(a) * s * 1.5; torta(D(x, z), x, y + 0.012, z, a, 0.1, 0.02, 5.2, '#e9e6dc'); }
  const E = { x: X - 17, z: Z + 9.2, y, yaw: -PI / 2 }; for (const s of [-1, 1]) { torta(D(E.x, E.z), E.x, y + 0.012, E.z + s * 1.9, 0, 6.6, 0.02, 0.14, COR.fogo); torta(D(E.x, E.z), E.x + s * 3.25, y + 0.012, E.z, 0, 0.14, 0.02, 3.8, COR.fogo); }
  { const x = X - 12.6, z = Z + 12.4, g = D(x, z); torta(g, x, y, z, 0, 0.07, 1.4, 0.07, '#2a2d31'); c.cyls.push([x, y + 0.7, z, 0.06, 0.7]); c.letreiro('ENTREGAS', x - 0.1, y + 1.5, z, -1, 0, 1.9, { h: 0.4, fundo: COR.fogo, cor: '#fff7e8' }); }
  // Totem à beira da rua, mastros e bandeirinhas
  { const x = X - 26.8, z = Z - 13.4, g = D(x, z); torta(g, x, y, z, 0, 0.24, 6.4, 0.24, COR.noite); c.cyls.push([x, y + 3.2, z, 0.16, 3.2]); for (const s of [-1, 1]) c.letreiro('MÔ KOTA', x, y + 5.7, z + s * 0.28, 0, s, 3, { h: 1.05, fundo: COR.fogo, cor: '#fff7e8' }); }
  const M = [[X - 26.8, y + 5, Z - 13.4], [X - 26.6, y + 5, Z + 14]], K = [COR.fogo, '#f7f1e3', COR.noite, '#f1b52a']; { const [x, , z] = M[1], g = D(x, z); torta(g, x, y, z, 0, 0.12, 5.2, 0.12, '#d9d5ca'); c.cyls.push([x, y + 2.6, z, 0.09, 2.6]); } fio(c, [X - 8.2, y + 5.5, Z - 12.6], M[0], 26, K); fio(c, [X - 8.2, y + 5.5, Z + 12.6], M[1], 26, K); fio(c, M[0], M[1], 36, K);
  c.lamps.push([X + 1, Z, 17, 1, 0.94, 0.82], [X - 17, Z, 16, 1, 0.88, 0.7]); (c.livre ||= []).push([X + 2, Z, 15], [X - 12, Z - 7, 10], [X - 12, Z + 7, 10], [X - 22, Z - 7, 9], [X - 22, Z + 7, 9], [X - 29, Z + 8, 7]);
  c.stand = { x: X, z: Z, y, prato: { x: X, z: Z, y: y + 0.16, yaw: -PI / 2 + 0.5 }, patio, dentro: { x: X + 6.4, z: Z + 7, y: y + 0.022, yaw: -PI / 2 - 0.5 }, entrega: E, vende: { x: X - 5.2, z: Z - 5.6, yaw: -PI / 2 }, mural: { x: X + 11.68, y: y + 2.75, z: Z + 1.6 }, ecra: { x: ex + 0.026, y: y + 1.07, z: ez } }; porto(c);
}

// ---------- O contentor, no porto ----------
export const CT = { L: 6.6, W: 2.5, H: 2.65 };
function porto(c) {
  const s = c.acha(48, -572, 8.4, 60, 0.4); if (!s) { console.warn('stand: sem lugar no porto para o contentor'); return; } const { L, W, H } = CT, k = col('#c8501e'), y = s.y, x = s.x, z = s.z - 3.2, g = c.dgb(x, z), F = (x0, y0, z0, x1, y1, z1, q, e = LISO) => g.box(x + x0, y + y0, z + z0, x + x1, y + y1, z + z1, q, e, true); // a boca olha para sul (+z)
  F(-W / 2, 0.02, -L / 2, W / 2, 0.14, L / 2, [0.24, 0.17, 0.11]); F(-W / 2, H - 0.08, -L / 2, W / 2, H, L / 2, k); F(-W / 2, 0.14, -L / 2, W / 2, H - 0.08, -L / 2 + 0.07, k); for (const u of [-1, 1]) { F(u * W / 2 - 0.035, 0.14, -L / 2, u * W / 2 + 0.035, H - 0.08, L / 2, k); for (let i = 0; i < 15; i++) F(u * (W / 2 + 0.05) - 0.03, 0.2, -L / 2 + 0.25 + i * 0.44, u * (W / 2 + 0.05) + 0.03, H - 0.14, -L / 2 + 0.45 + i * 0.44, k.map(v => v * 0.86)); for (const q of [-1, 1]) F(u * W / 2 - 0.08, 0, q * L / 2 - 0.08, u * W / 2 + 0.08, H + 0.02, q * L / 2 + 0.08, k.map(v => v * 0.7)); }
  c.solid(x - W / 2 - 0.08, y, z - L / 2, x - W / 2 + 0.04, y + H, z + L / 2); c.solid(x + W / 2 - 0.04, y, z - L / 2, x + W / 2 + 0.08, y + H, z + L / 2); c.solid(x - W / 2, y, z - L / 2 - 0.06, x + W / 2, y + H, z - L / 2 + 0.08); c.solid(x - W / 2, y + H - 0.08, z - L / 2, x + W / 2, y + H, z + L / 2); c.letreiro('STAND MÔ KOTA', x - W / 2 - 0.16, y + 1.6, z, -1, 0, 4.4, { h: 0.6, fundo: '#c8501e', cor: '#fff7e8' });
  c.lamps.push([x, z + 5, 13, 1, 0.86, 0.62]); c.livre.push([x, z + 3, 9], [x, z + 10, 6]); c.porto417 = { x, z, y, yaw: 0, sai: { x, z: z + L / 2 + 4.6, yaw: 0 }, homem: { x: x + 3.4, z: z + L / 2 + 1.6, yaw: 0.2 } };
}
// Uma porta do contentor (s: 1 ou -1): a dobradiça é a origem
export function porta417(s) { const g = new GB(), w = CT.W / 2 - 0.02, k = col('#c8501e'); g.box(Math.min(0, -s * w), 0.14, -0.035, Math.max(0, -s * w), CT.H - 0.08, 0.035, k, null, true); for (const u of [0.32, 0.74]) { g.tube([[-s * w * u, 0.2, 0.07], [-s * w * u, CT.H - 0.16, 0.07]], 0.02, 6, [0.62, 0.62, 0.6]); g.cbox(-s * w * u, 1.1, 0.09, 0.26, 0.04, 0.03, [0.62, 0.62, 0.6]); } for (const v of [0.8, 1.6, 2.2]) g.cbox(-s * w * 0.5, v, 0.04, w * 0.9, 0.05, 0.02, k.map(q => q * 0.8)); return g.build(); }
