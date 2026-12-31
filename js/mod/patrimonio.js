// Sítios com história, no lugar onde ficam de verdade: a Fortaleza de São Pedro da Barra, o Museu da Escravatura, o memorial
// de Kifangondo e o Ilhéu dos Pássaros. São sítios de visita e de respeito: não se parte, não se rouba, não há lá eventos.
import * as THREE from 'three';
import { shade } from '../geo.js';
import { mat, LISO, UV, duasAguas, quatroAguas, mastro } from '../pecas.js';
import { escadaria } from '../marcos.js';
import { disco } from '../beira.js';
import { MORROS, SEA } from '../mapa.js';
import { el } from '../nucleo.js';

const { sin, cos, atan2, hypot, PI, abs, min, max, floor } = Math, W1 = [1, 1, 1], BRANCO = '#f1ebdd', PEDRA = '#d9c9a4', TELHA = '#a3532f';
const COR = '#6b5a49', KIF = [1064, -937];
const B = MORROS.barra, M = MORROS.escravatura, I = MORROS.passaros, I2 = MORROS.passaros2;
// Rumo da porta de cada um, virada a terra
const PB = [0.08, 0.997], PM = [0.952, -0.306];
export const SITIOS = [
  { id: 'barra', nome: 'Fortaleza de São Pedro da Barra', sub: 'Morro de Cassandama', x: B[0] + PB[0] * 11, z: B[1] + PB[1] * 11, t: ['Vigiava a entrada da baía, em fogo cruzado com um forte que havia na Ilha.', 'As obras da muralha começaram em 1703 e foi a cidade que as pagou.', 'Sobe ao parapeito: dali vê-se o porto inteiro.'] },
  { id: 'escravatura', nome: 'Museu Nacional da Escravatura', sub: 'Morro da Cruz', x: M[0] + PM[0] * 9.5, z: M[1] + PM[1] * 9.5, t: ['A capela é do século XVII. Aqui baptizavam as pessoas escravizadas antes de as embarcarem para as Américas.', 'O museu guarda a memória delas, para que ninguém esqueça.'] },
  { id: 'kifangondo', nome: 'Memorial de Kifangondo', sub: 'Cacuaco', x: KIF[0] + 6.5, z: KIF[1] + 4, t: ['Fica no sítio da batalha de 10 de Novembro de 1975.', 'No dia seguinte Angola era independente.'] },
];

// Parede direita entre dois pontos, com choque
function parede(c, F, a, b, y0, y1, e, cor) {
  const L = hypot(b[0] - a[0], b[1] - a[1]), th = atan2(-(b[1] - a[1]), b[0] - a[0]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, m = F.m; F.m = mat(x, 0, z, th); F.box(-L / 2, y0, -e / 2, L / 2, y1, e / 2, cor, LISO, true); F.m = m; c.solidR(x, z, L / 2, e / 2, y0, y1, th);
}
function barra(c) {
  const [X, Z] = B, y = c.height(X, Z), F = c.fgb(X, Z), D = c.dgb(X, Z), k = shade(PEDRA, 0.86), k2 = shade(PEDRA, 0.7), ap = atan2(PB[1], PB[0]);
  // Cinco cantos: a porta fica a meio do lado virado a terra
  const V = [...Array(5)].map((_, i) => { const a = ap + PI / 5 + i * PI * 2 / 5; return [X + cos(a) * 16.6, Z + sin(a) * 16.6]; }), T = y + 2.6;
  V.forEach((p, i) => {
    const q = V[(i + 1) % 5]; if (i === 4) { const u = [q[0] - p[0], q[1] - p[1]], L = hypot(...u), e = t => [p[0] + u[0] * t, p[1] + u[1] * t], v = 1.7 / L; parede(c, F, p, e(0.5 - v), y - 5, T, 1.1, k); parede(c, F, e(0.5 + v), q, y - 5, T, 1.1, k); /* pórtico */ const th = atan2(-u[1], u[0]), g = e(0.5); F.m = mat(g[0], 0, g[1], th); F.box(-2.6, y + 2.7, -0.75, 2.6, y + 3.5, 0.75, shade(BRANCO, 0.9), LISO, true); for (const s of [-1, 1]) F.box(s * 2.15 - 0.45, y - 2, -0.75, s * 2.15 + 0.45, y + 2.7, 0.75, shade(BRANCO, 0.9), LISO); F.box(-1.1, y + 3.5, -0.4, 1.1, y + 4.3, 0.4, shade(BRANCO, 0.9), LISO); F.m = null; c.solidR(g[0], g[1], 2.6, 0.75, y + 2.7, y + 3.5, th); return; }
    parede(c, F, p, q, y - 5, T, 1.1, k); /* ameias do lado do mar, uma falhada pelo tempo */ const L = hypot(q[0] - p[0], q[1] - p[1]), th = atan2(-(q[1] - p[1]), q[0] - p[0]), n = floor(L / 2.4); D.m = mat((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, th); for (let j = 0; j < n; j++) if ((j * 7 + i * 3) % 6 !== 4) D.box(-L / 2 + (j + 0.22) * L / n, T, -0.55, -L / 2 + (j + 0.78) * L / n, T + 0.55, 0.55, k2, LISO); D.m = null;
  });
  // Guaritas nos cantos
  for (const [i, p] of V.entries()) { F.lathe(p[0], p[1], [[1.25, y - 5], [1.15, T - 0.3], [1.35, T], [1.3, T + 0.15]], 10, k, LISO); if (i % 2 === 0) { F.lathe(p[0], p[1], [[1.05, T], [1.05, T + 2], [1.25, T + 2.1], [0.7, T + 2.8], [0.04, T + 3.2]], 10, shade(BRANCO, 0.86), LISO); c.cyls.push([p[0], T + 1.2, p[1], 1.1, 1.4]); } c.cyls.push([p[0], y - 1, p[1], 1.25, 3.7]); }
  // Plataforma do lado do mar, com rampa, e quatro canhões a apontar à barra
  const am = ap + PI, C = cos(am), S = sin(am), loc = (f, l) => [X + C * f - S * l, Z + S * f + C * l], th = atan2(-S, C), P = y + 1.25; { const [a, b] = loc(9.2, 0); F.m = mat(a, 0, b, th); F.box(-2.6, y - 1, -6.4, 2.6, P, 6.4, k2, LISO, true); F.m = null; c.solidR(a, b, 2.6, 6.4, y - 1, P, th); }
  for (const s of [-1, 1]) { const v = [], t = [], q = (f, l, h) => { const [a, b] = loc(f, l); return [a, h, b]; }, A = q(3.2, s * 3.4 - 1, y + 0.02), A2 = q(3.2, s * 3.4 + 1, y + 0.02), E = q(6.7, s * 3.4 - 1, P), E2 = q(6.7, s * 3.4 + 1, P); F.quad(A2, A, E, E2, [0, 1, 0], UV, k2, LISO); v.push(...A, ...A2, ...E2, ...E); t.push(0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2); c.trimesh.push([v, t, 'pave']); }
  for (const l of [-4.8, -1.6, 1.6, 4.8]) { const [a, b] = loc(10.4, l), [d, e] = loc(12.6, l * 1.04); D.tube([[a, P + 0.72, b], [d, P + 0.92, e]], [0.2, 0.13], 8, [0.05, 0.05, 0.05], LISO); D.m = mat(a, P, b, th); D.box(-0.75, 0.06, -0.3, 0.55, 0.6, 0.3, shade('#6b4a2a', 0.7), LISO); D.m = null; c.solidR(a, b, 0.7, 0.3, P, P + 0.95, th); }
  // Casa da guarda, meio em ruína, com telhado só de um lado
  { const [a, b] = loc(-1.5, -7), t2 = th; F.m = mat(a, y, b, t2); F.box(-3.6, 0, -2.4, 3.6, 2.9, 2.4, shade(BRANCO, 0.84), LISO); duasAguas(F, -3.6, -2.4, 3.6, 2.4, 2.9, 1.3, shade(TELHA, 0.8), shade(BRANCO, 0.84), { eixo: 'x', e: 0.35 }); D.m = F.m; D.box(-0.6, 0, 2.4, 0.6, 2.1, 2.46, shade('#4a3322', 0.8), LISO); for (const u of [-2.3, 2.3]) D.box(u - 0.45, 1, 2.4, u + 0.45, 2, 2.45, [0.05, 0.05, 0.06], LISO); D.m = F.m = null; c.solidR(a, b, 3.6, 2.4, y - 0.5, y + 4, t2); }
  { const [a, b] = loc(-1, 6); mastro(c, a, b, 9, y); }
  // Escada desde terra, e chão de laje
  c.ggb(X, Z).lathe(X, Z, [[13.4, y + 0.03], [6, y + 0.04], [0.02, y + 0.05]], 24, W1, [1, 0, 0, 0]); const pts = []; for (let d = 34; d > 13.6; d -= 3.4) pts.push([X + PB[0] * d, Z + PB[1] * d]); escadaria(c, pts, 1.5, PEDRA, 0.12);
  c.letreiro('SÃO PEDRO DA BARRA', X + PB[0] * 14.4, y + 3.12, Z + PB[1] * 14.4, PB[0], PB[1], 4.6, { h: 0.55, fundo: '#e9dfc8', cor: '#5a3a22', caixa: false }); c.lamps.push([X, Z, 22, 1, 0.8, 0.5]); disco(c, X, Z, 19); c.sagra(X - 24, Z - 24, X + 24, Z + 24);
}
function museu(c) {
  const [X, Z] = M, y = c.height(X, Z), F = c.fgb(X, Z), D = c.dgb(X, Z), w = shade(BRANCO, 0.97), az = shade('#7d8a94', 0.8), th = atan2(PM[0], PM[1]); // +z local = frente da capela, virada à estrada
  const C = cos(th), S = sin(th), loc = (a, b) => [X + a * C + b * S, Z - a * S + b * C], caixa = (x0, z0, x1, z1, h) => { F.box(x0, -1.5, z0, x1, h, z1, w, LISO); const [a, b] = loc((x0 + x1) / 2, (z0 + z1) / 2); c.solidR(a, b, (x1 - x0) / 2, (z1 - z0) / 2, y - 0.6, y + h, th); };
  F.m = D.m = mat(X, y, Z, th);
  // Capela: frontão, porta de madeira, óculo, cruz e sineira
  caixa(-3.2, -7, 3.2, 4, 4.6); duasAguas(F, -3.2, -7, 3.2, 4, 4.6, 2.1, shade(TELHA, 0.95), w, { eixo: 'z', e: 0.3 }); F.box(-3.4, -0.6, 3.9, 3.4, 5, 4.25, w, LISO); for (let k = 0; k < 6; k++) F.box(-3.1 + k * 0.52, 5 + k * 0.4, 3.9, 3.1 - k * 0.52, 5.42 + k * 0.4, 4.25, w, LISO); F.box(-0.07, 7.4, 4.02, 0.07, 8.9, 4.14, az, LISO); F.box(-0.42, 8.25, 4.02, 0.42, 8.39, 4.14, az, LISO); D.box(-0.95, 0, 4.25, 0.95, 2.7, 4.3, shade('#5a3a22', 0.85), LISO); D.box(-1.15, 0, 4.24, 1.15, 2.95, 4.27, shade(PEDRA, 0.8), LISO); D.sphere(0, 4.25, 4.22, 0.42, 0.42, 0.06, [0.06, 0.07, 0.09], LISO, 12, 6); for (const s of [-1, 1]) for (const z of [-5, -2, 1]) D.box(s * 3.2 - 0.05, 1.7, z - 0.4, s * 3.2 + 0.05, 3.1, z + 0.4, [0.07, 0.08, 0.1], LISO);
  // Casa Grande ao lado, com alpendre
  caixa(3.2, -6.4, 9.4, 1, 3.4); quatroAguas(F, 3.2, -6.4, 9.6, 1, 3.4, 1.7, shade(TELHA, 0.9), 0.5); for (const x of [4.6, 6.4, 8.2]) { D.box(x - 0.45, x === 6.4 ? 0 : 0.95, 1, x + 0.45, 2.3, 1.05, x === 6.4 ? shade('#5a3a22', 0.85) : [0.07, 0.08, 0.1], LISO); D.box(x - 0.6, x === 6.4 ? 2.3 : 0.82, 1, x + 0.6, x === 6.4 ? 2.42 : 0.93, 1.09, shade(PEDRA, 0.8), LISO); }
  F.m = D.m = null;
  // Murete branco à roda, aberto à frente
  { const n = 18, R = 12.6, f = atan2(PM[1], PM[0]); for (let k = 0; k < n; k++) { if (k === 0 || k === n - 1) continue; const a = f + k / n * PI * 2, b = f + (k + 1) / n * PI * 2; parede(c, F, [X + cos(a) * R, Z + sin(a) * R], [X + cos(b) * R, Z + sin(b) * R], y - 1.4, y + 0.75, 0.35, w); } }
  c.ggb(X, Z).lathe(X, Z, [[12.4, y + 0.03], [6, y + 0.04], [0.02, y + 0.05]], 24, W1, [1, 0, 0, 0]); const pts = []; for (let d = 47; d > 12; d -= 3.2) pts.push([X + PM[0] * d, Z + PM[1] * d]); escadaria(c, pts, 1.3, '#cfc6b2', 0.12); { const [a, b] = loc(-7, 6); mastro(c, a, b, 8, y); }
  { const [a, b] = loc(6.4, 1.12); c.letreiro('MUSEU DA ESCRAVATURA', a, y + 2.95, b, PM[0], PM[1], 4.4, { h: 0.5, fundo: '#f1ebdd', cor: '#3a3f45', caixa: false }); } c.lamps.push([X, Z, 20, 1, 0.85, 0.6]); disco(c, X, Z, 14); c.sagra(X - 22, Z - 22, X + 22, Z + 22);
}
function kifangondo(c) {
  const [X, Z] = KIF, y = c.ground(X, Z), F = c.fgb(X, Z), D = c.dgb(X, Z), b = shade('#e4e0d6', 0.9), v = shade('#a8322a', 0.85); for (let k = 0; k < 3; k++) { const r = 7 - k * 1.1; F.box(X - r, y - 1, Z - r, X + r, y + 0.18 * (k + 1), Z + r, shade('#cfc8b8', 0.86 + k * 0.05), LISO); c.solid(X - r, y - 1, Z - r, X + r, y + 0.18 * (k + 1), Z + r); } const Y = y + 0.54;
  // Duas lâminas de betão que se encostam, e a vermelha entre elas
  for (const [s, h, cl] of [[-1, 17, b], [1, 14, b]]) { const x0 = X + s * 2.1, x1 = X + s * 0.35, P = (x, hh, z) => [x, Y + hh, Z + z]; for (const n of [-1, 1]) { const q = [P(x0 - 0.6, 0, n * 0.9), P(x0 + 0.6, 0, n * 0.9), P(x1 + 0.3, h, n * 0.45), P(x1 - 0.3, h, n * 0.45)]; F.quad(...(n > 0 ? q : [q[1], q[0], q[3], q[2]]), [0, 0, n], UV, cl, LISO); } for (const n of [-1, 1]) { const q = [P(x0 + n * 0.6, 0, -n * -0.9), P(x0 + n * 0.6, 0, -n * 0.9), P(x1 + n * 0.3, h, -n * 0.45), P(x1 + n * 0.3, h, n * 0.45)]; F.quad(...q, [n, 0, 0], UV, cl, LISO); } c.solid(min(x0, x1) - 0.4, Y, Z - 0.9, max(x0, x1) + 0.4, Y + h * 0.6, Z + 0.9); }
  F.box(X - 0.24, Y, Z - 0.3, X + 0.24, Y + 19.5, Z + 0.3, v, LISO); c.solid(X - 0.3, Y, Z - 0.35, X + 0.3, Y + 19, Z + 0.35);
  // Muro baixo com painéis em relevo
  F.box(X - 5.2, Y, Z - 4.2, X + 5.2, Y + 2.1, Z - 3.8, b, LISO); c.solid(X - 5.2, Y, Z - 4.2, X + 5.2, Y + 2.1, Z - 3.8); for (let k = 0; k < 5; k++) { const x = X - 4.1 + k * 2.05; D.box(x - 0.8, Y + 0.35, Z - 3.8, x + 0.8, Y + 1.75, Z - 3.74, shade('#7c5a3a', 0.8), LISO); for (let j = 0; j < 3; j++) D.box(x - 0.6 + j * 0.42, Y + 0.45, Z - 3.74, x - 0.34 + j * 0.42, Y + 1.15 + ((k + j) % 3) * 0.16, Z - 3.68, shade('#9a7448', 0.85), LISO); }
  c.letreiro('KIFANGONDO · 1975', X, Y + 0.62, Z + 2.2, 0, 1, 4.2, { h: 0.6, fundo: '#e4e0d6', cor: '#7a1f1a', caixa: true }); c.solid(X - 2.1, Y, Z + 1.95, X + 2.1, Y + 0.95, Z + 2.2); F.box(X - 2.1, Y, Z + 1.95, X + 2.1, Y + 0.95, Z + 2.17, b, LISO); for (const s of [-1, 1]) mastro(c, X + s * 5.6, Z + 5.2, 9, y + 0.18); c.lamps.push([X, Z + 3, 20, 1, 0.9, 0.7]); disco(c, X, Z, 11); c.sagra(X - 11, Z - 11, X + 11, Z + 11);
}
function ilheu(c) {
  // Mangue baixo: copas de árvore pequenas, enterradas até meio, em moitas
  const r = c.r; for (const [m, n, R] of [[I, 15, 25], [I2, 4, 8]]) for (let k = 0; k < n; k++) { const a = r.range(0, PI * 2), d = R * Math.sqrt(r.range(0.05, 1)), X = m[0] + cos(a) * d, Z = m[1] + sin(a) * d; for (let j = r.int(2, 4); j > 0; j--) { const x = X + r.range(-3, 3), z = Z + r.range(-3, 3), s = r.range(0.34, 0.6), y = c.height(x, z); if (y > 0.1) c.trees.push([x, y - s * 1.9, z, s]); } } disco(c, I[0], I[1], 34); disco(c, I2[0], I2[1], 16);
  { const x = I[0] + 6, z = I[1] - 26, y = max(c.height(x, z), SEA + 0.1), D = c.dgb(x, z); for (const s of [-1.1, 1.1]) D.box(x + s - 0.06, y - 1, z - 0.06, x + s + 0.06, y + 1.9, z + 0.06, shade('#6b4a2a', 0.8), LISO); c.letreiro('RESERVA NATURAL', x, y + 1.5, z - 0.1, 0, -1, 2.8, { h: 0.6, fundo: '#2f6b3f', cor: '#f4efe2' }); }
}
export function constroi(c) { barra(c); museu(c); kifangondo(c); ilheu(c); c.sagra(I[0] - 50, I[1] - 50, I[0] + 80, I[1] + 80); }

// ---------- Aves do ilhéu: pousadas à beira da água; levantam voo quando alguém se chega ----------
const NA = 26, tA = new THREE.Matrix4(), tQ = new THREE.Quaternion(), tE = new THREE.Euler(), tV = new THREE.Vector3(), tS = new THREE.Vector3();
function geometrias(g) {
  const uma = (rosa, voa) => { const G = new THREE.BufferGeometry(), p = [], n = [], q = [], c = rosa ? [0.93, 0.55, 0.56] : [0.93, 0.93, 0.9], cx = (x0, y0, z0, x1, y1, z1, k) => { const b = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); b.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); p.push(...b.attributes.position.array); n.push(...b.attributes.normal.array); for (let i = 0; i < 36; i++) q.push(...k); }, pr = [0.12, 0.1, 0.1], pn = rosa ? [0.85, 0.4, 0.42] : [0.15, 0.14, 0.12];
    if (voa) { cx(-0.1, -0.08, -0.3, 0.1, 0.1, 0.3, c); cx(-0.04, 0, 0.3, 0.04, 0.07, 0.75, c); cx(-0.03, 0, 0.75, 0.03, 0.05, 0.92, pr); cx(-0.03, -0.03, -0.85, 0.03, 0.02, -0.3, pn); cx(-0.85, 0.03, -0.14, -0.1, 0.07, 0.16, c); cx(0.1, 0.03, -0.14, 0.85, 0.07, 0.16, c); }
    else { cx(-0.02, 0, -0.02, 0.02, 0.55, 0.02, pn); if (!rosa) cx(0.05, 0, 0, 0.09, 0.55, 0.04, pn); cx(-0.13, 0.52, -0.26, 0.13, 0.8, 0.2, c); cx(-0.07, 0.56, -0.42, 0.07, 0.7, -0.24, c); cx(-0.045, 0.74, 0.16, 0.045, 1.12, 0.24, c); cx(-0.04, 1.08, 0.18, 0.04, 1.18, 0.36, c); cx(-0.02, 1.08, 0.36, 0.02, 1.13, 0.5, pr); }
    G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(q, 3)); return G; };
  return [[0, 0], [0, 1], [1, 0], [1, 1]].map(([r, v]) => uma(r, v));
}
export default class Patrimonio {
  constructor(g) {
    this.g = g; const n = this.n = g.n, eu = this; this.v = {}; this.t = 0;
    for (const s of SITIOS) { const y = g.city.ground(s.x, s.z); n.marca('mh:' + s.id, { x: s.x, z: s.z, letra: 'Mh', simb: 'monumento', cor: COR, longe: 300, nome: s.nome }); n.lugar({ id: 'mh:' + s.id, x: s.x, y, z: s.z, r: 3.2, texto: 'Ler a placa', quando: () => !n.act, faz: () => eu.placa(s) }); }
    n.marca('mh:passaros', { x: I[0], z: I[1], letra: 'Mh', simb: 'monumento', cor: '#2f6b3f', longe: 300, nome: 'Ilhéu dos Pássaros' });
  }
  guarda() { return { v: this.v }; }
  carrega(o) { this.v = o?.v && typeof o.v === 'object' ? { ...o.v } : {}; }
  get vistos() { return SITIOS.filter(s => this.v[s.id]).length; }
  get total() { return SITIOS.length; }
  perto() { const P = this.g.player.pos, L = SITIOS.filter(s => !this.v[s.id]), T = L.length ? L : SITIOS, s = T.reduce((a, b) => hypot(b.x - P.x, b.z - P.z) < hypot(a.x - P.x, a.z - P.z) ? b : a); return { x: s.x, z: s.z }; }
  placa(s) {
    const n = this.n, nova = !this.v[s.id]; this.v[s.id] = 1; n.painel({ titulo: s.nome, sub: s.sub, classe: 'lado', constroi: b => { for (const t of s.t) { const p = el('p'); p.textContent = t; p.style.cssText = 'margin:0 0 12px;font-size:17px;line-height:1.45;flex:none'; b.append(p); } if (nova) { const p = el('p'); p.textContent = `Sítios com história: ${this.vistos} de ${this.total}`; p.style.cssText = 'margin:4px 0 0;opacity:.8;flex:none'; b.append(p); } } });
    if (nova) { n.ganha?.(150, null, true); n.avisa?.('historia_lida', s.id); }
  }
  // As aves só existem quando se está perto da baía do Mussulo
  aves() {
    const g = this.g, c = g.city, G = geometrias(g), mt = new THREE.MeshLambertMaterial({ vertexColors: true }); this.L = []; let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < NA; k++) { const m = k % 5 === 4 ? I2 : I; for (let j = 0; j < 40; j++) { const a = r() * PI * 2, d = (m === I ? 20 : 8) + r() * 22, x = m[0] + cos(a) * d, z = m[1] + sin(a) * d, y = c.height(x, z); if (y < SEA + 0.75 || y > SEA + 2.6) continue; this.L.push({ x, y: max(y, SEA - 0.05), z, a: r() * 6.28, f: r() * 6.28, v: 0, rosa: k % 5 < 3 ? 1 : 0, s: 0.95 + r() * 0.35 }); break; } }
    this.M = G.map(q => { const m = new THREE.InstancedMesh(q, mt, NA); m.count = 0; m.frustumCulled = false; g.scene.add(m); return m; });
  }
  update(dt) {
    const g = this.g, P = g.player.pos, dx = P.x - 540, dz = P.z - 1350, d2 = dx * dx + dz * dz, on = d2 < 62500 && !g.n.dentro; if (!on) { if (this.M && this.vis) { this.vis = false; for (const m of this.M) m.visible = false; } return; } if (!this.M) this.aves(); if (!this.vis) { this.vis = true; for (const m of this.M) m.visible = true; }
    this.t += dt; const C = [0, 0, 0, 0]; for (const a of this.L) {
      const d = hypot(a.x - P.x, a.z - P.z); if (!(a.v > 0) && d < 17) { a.v = 0.001; a.r = 26 + a.f * 4; } if (a.v > 0) a.v += dt; const voa = a.v > 0; if (voa && a.v > 14 && d > 30) a.v = 0; let x = a.x, y = a.y, z = a.z, yaw = a.a; if (voa) { const k = min(1, a.v / 3) * min(1, max(0, 14 - a.v) / 3 + (d < 30 ? 1 : 0)), w = a.f + a.v * 0.42; x += cos(w) * a.r * k; z += sin(w) * a.r * k; y += k * (9 + a.f); yaw = atan2(-sin(w), cos(w)); } else yaw += sin(this.t * 0.3 + a.f) * 0.5;
      const i = (a.rosa ? 2 : 0) + (voa ? 1 : 0); tE.set(voa ? sin(this.t * 9 + a.f) * 0.05 : sin(this.t * 0.8 + a.f) > 0.75 ? 0.35 : 0, yaw, voa ? 0.25 : 0, 'YXZ'); tA.compose(tV.set(x, y + (voa ? sin(this.t * 9 + a.f) * 0.12 : 0), z), tQ.setFromEuler(tE), tS.setScalar(a.s)); this.M[i].setMatrixAt(C[i]++, tA); }
    this.M.forEach((m, i) => { m.count = C[i]; m.instanceMatrix.needsUpdate = true; });
  }
}
