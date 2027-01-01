// Luanda: costa, planalto, ruas, estradas e quarteirões, levantados a partir dos dados de mapa.js.
// O que se constrói em cada quarteirão está em quarteiroes.js; os lugares únicos em marcos.js; a beira das estradas em beira.js.
import * as THREE from 'three';
import { GB, GC, col, shade, nivel, reune } from './geo.js';
import { Pedacos, relevo } from './pedacos.js';
import { Vizinhos } from './vizinhos.js';
import { rng, clamp, lerp, smooth, fbm, vnoise } from './util.js';
import { U, SOMA } from './materials.js';
import { setHeightFn } from './water.js';
import { leve, soNaPlaca } from './ficheiros.js';
import { Catalogo } from './portas/catalogo.js';
import { SEA, OX, OZ, LADO, FX, FZ, N, CELL, AV, ST, CX0, CX1, CZ0, CZ1, QUAY, GRELHAS, LARGOS, ACESSOS, NOS, VIAS, ILHA, MUSSULO, MUSSULO_L, FORTE, FALESIA, MORROS, PLACES, PLANOS, costa, segDist, plano, no, tracado } from './mapa.js';
import { FIO } from './linha/traco.js';
import { panoTexture } from './people.js';
import { KINDS, CHAO, SOMBRA } from './quarteiroes.js';
import { marcos } from './marcos.js';
import { beiras } from './beira.js';
import { vegetacao } from './vegetacao.js';
import { brio } from './brio.js';
import { folhaBase } from './mapa2d.js';
export { AV, ST, CX0, CX1, CZ0, CZ1, QUAY, ILHA, PLACES };
// Primeiro sítio com nome que exista no mapa: sitio('kilamba', 'mutamba')
export const sitio = (...L) => PLACES[L.find(k => PLACES[k])];

// ---------- Altura natural do terreno ----------
let SD = 0, PD = 0, SM = 0; // distância à costa e à zona plana mais próxima, do último ponto pedido
const PL = PLANOS.filter(p => p.id !== 'cais' && !/^autodromo/.test(p.id)) /* estes não puxam pelo resto do planalto */, foraDe = (p, x, z) => { const a = x < p.x0 ? p.x0 - x : x > p.x1 ? x - p.x1 : 0, b = z < p.z0 ? p.z0 - z : z > p.z1 ? z - p.z1 : 0; return Math.sqrt(a * a + b * b); };
const ALTOS = Object.values(MORROS);
function planalto(x, z) { let s = 0, w = 0, m = 1e9; for (const p of PL) { const d = foraDe(p, x, z), q = 1 / ((d + 20) * (d + 20)); s += q * p.y; w += q; if (d < m) m = d; } PD = m; return s / w; }
export function rawH(x, z) {
  const c = SD = costa(x, z); let h = -13;
  if (c > -110) {
    let terra = 0; if (c > -8) {
      terra = Math.max(1, planalto(x, z) + (fbm(x * 0.0065 + 4, z * 0.0065 + 9, 4) - 0.42) * 26 * smooth(6, 170, PD)); terra = Math.min(terra, 2.4 + Math.max(0, c - 34) * 0.13); // a faixa junto ao mar é baixa
      // Miradouro da Lua: um tabuleiro alto cortado em ravinas
      const mesa = smooth(230, 80, Math.hypot(x - 1236, (z - 1346) * 1.25)); if (mesa > 0) terra = lerp(terra, 36 + (fbm(x * 0.01, z * 0.01, 3) - 0.5) * 7, mesa);
      const [fx0, fz0, fx1, fz1] = FALESIA, ra = smooth(0, 30, Math.min(x - fx0, fx1 - x, z - fz0, fz1 + 24 - z)); if (ra > 0) terra = lerp(terra, 3 + 45 * Math.pow(1 - Math.abs(2 * fbm(x * 0.028, z * 0.028, 3) - 1), 2.2), ra);
    }
    // Baía e porto são fundos logo ao pé do cais; nas praias a água desce devagar
    const cais = x < CX0 + 2 ? smooth(520, 470, z) : z < CZ0 && x < 262 ? 1 : 0, fundo = lerp(-2.7 + Math.min(0, c) * 0.12, -4.6 - Math.min(8, Math.max(0, -c) * 0.09), cais); h = lerp(fundo, terra, smooth(-6, 46, c));
  }
  if (x < -290 && z < 640) { const [d, lado] = segDist(x, z, ILHA), dd = d - (lado < 0 ? 16 : 0) - 34 + (vnoise(x * 0.02, z * 0.02) - 0.5) * 10; h = Math.max(h, dd < 0 ? 0.85 : dd < 22 ? 0.85 - dd * 0.145 : -2.34 - (dd - 22) * 0.1); const r = Math.hypot(x - FORTE[0], z - FORTE[1]); h = Math.max(h, r < 104 ? 26 * smooth(100, 42, r) + 0.6 * smooth(104, 90, r) - 1.2 * smooth(92, 104, r) : -1.2 - (r - 104) * 0.12); }
  if (x > -60 && x < 480 && z > 1000) { const [d, , k] = segDist(x, z, MUSSULO), i = Math.min(MUSSULO_L.length - 2, Math.floor(k)), dd = d - lerp(MUSSULO_L[i], MUSSULO_L[i + 1], k - i) + (vnoise(x * 0.025, z * 0.025) - 0.5) * 14; h = Math.max(h, dd < 0 ? 0.7 + 1.1 * smooth(0, -16, dd) : dd < 22 ? 0.7 - dd * 0.14 : -2.38 - (dd - 22) * 0.1); }
  SM = Math.max(h, -13); for (const [mx, mz, r0, r1, y] of ALTOS) { let r = Math.hypot(x - mx, z - mz); if (r > r1 + 36) continue; r += (vnoise(x * 0.06, z * 0.06) - 0.5) * 0.36 * Math.min(r1, Math.max(0, r - r0) * 2); h = Math.max(h, r < r1 ? SEA + (y - SEA) * smooth(r1, r0, r) : SEA - (r - r1) * 0.22); }
  return Math.max(h, -13);
}
const PW = 80, PC = LADO / PW; // quadrados de 32 m para procurar passeios e estradas

// Curvas verticais das estradas: o perfil mais parecido com y sem quebras de inclinação (n = metros em que uma subida arredonda).
// Sem isto a subida acabava em bico no cruzamento e os carros levantavam voo. Sistema de cinco diagonais, resolvido directamente
function curvasAoAlto(y, fixo, corre, L) {
  const n = y.length; if (n < 5) return y; const A = Array.from({ length: n }, () => [0, 0, 0]), b = new Array(n).fill(0), k4 = L ** 4 / 500;
  for (let i = 0; i < n; i++) { const w = fixo[i] !== null ? 1e9 : (corre[Math.min(n - 1, i + 1)] - corre[Math.max(0, i - 1)]) / 2; A[i][0] += w; b[i] += w * (fixo[i] ?? y[i]); }
  for (let i = 1; i < n - 1; i++) { const p = Math.max(0.2, corre[i] - corre[i - 1]), q = Math.max(0.2, corre[i + 1] - corre[i]), c = [1 / p, -1 / p - 1 / q, 1 / q], w = k4 * 2 / (p + q); for (let u = 0; u < 3; u++) for (let t = u; t < 3; t++) A[i - 1 + u][t - u] += w * c[u] * c[t]; }
  for (let i = 0; i < n; i++) { const d = A[i][0]; for (let u = 1; u < 3 && i + u < n; u++) { const m = A[i][u] / d; for (let t = u; t < 3; t++) if (i + t < n) A[i + u][t - u] -= m * A[i][t]; b[i + u] -= m * b[i]; } }
  const o = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let u = 1; u < 3 && i + u < n; u++) s -= A[i][u] * o[i + u]; o[i] = s / A[i][0]; } return o.map((v, i) => fixo[i] ?? v);
}
export class City {
  constructor(T, M, Q, scene) {
    Object.assign(this, { T, M, Q, scene, r: rng(1975), fac: new Map(), det: new Map(), gnd: new Map(), letras: new Map(), quadra: null, pg: [], bg: [], terras: [], longe: [], juntos: [], limites: Object.assign([OX, OZ, FX, FZ], { x0: OX, z0: OZ, x1: FX, z1: FZ }) }); // limites do mundo, por índice ou por nome
    for (const k of ['props', 'boxes', 'obbs', 'cyls', 'trimesh', 'lamps', 'parking', 'loops', 'signals', 'palms', 'trees', 'baobabs', 'tufts', 'nodes', 'edges', 'vendors', 'stops', 'comidas', 'blocks', 'tops', 'fachadas', 'sinais', 'bandeiras', 'paths']) this[k] = [];
    this.signGB = new GB(); this.boardGB = new GB('aC', 4); this.letGB = new GB(); this.neonGB = new GB(); this.panoGB = new GB('aK', 4); this.portas = new Catalogo(this); this.placas = []; this.vizinhos = new Vizinhos(this);
    /* onde está cada cartaz de rua (ver cartazes.js) */ this.quadros = []; const B = this.boardGB, quad = B.quad; B.quad = (a, b, c, d, n, uv, cl) => { const s = p => [p[0], p[1] + nivel.y, p[2]], q = { a: s(a), b: s(b), d: s(d), n, uv }; this.quadros.push(q); return quad.call(B, a, b, c, d, n, uv, cl, [...q.b.map((v, i) => (v + q.d[i]) / 2), Math.hypot(b[0] - a[0], b[2] - a[2])]); };
  }
  // Pedaços de cidade: fgb = paredes e telhados (vêem-se de longe), dgb = pormenores (só perto), ggb = chão
  fgb(x, z) { const g = this.chunk(this.fac, x, z, 'aF', 160); g.cat = this.portas; return g; }
  dgb(x, z) { return this.chunk(this.det, x, z, 'aF', 120); }
  ggb(x, z) { return this.chunk(this.gnd, x, z, 'aG', 240); }
  chunk(map, x, z, name, L) { const k = Math.floor((x - OX) / L) * 4096 + Math.floor((z - OZ) / L); let g = map.get(k); if (!g) map.set(k, g = new GC(name, 4)); return g; }
  solid(x0, y0, z0, x1, y1, z1, s = 'pave') { this.boxes.push([x0, y0, z0, x1, y1, z1, s]); }
  // Caixa rodada: centro, meias medidas e rumo (casas viradas a estradas que curvam)
  solidR(x, z, w, d, y0, y1, yaw, s = 'pave') { this.obbs.push([x, z, w, d, y0, y1, yaw, s]); }
  // Constrói como se a rua estivesse a zero e sobe tudo para a altura do bairro
  comNivel(y, f) {
    if (!y) { f(); return; } const L = [[this.props, 2], [this.parking, 1], [this.palms, 1], [this.trees, 1], [this.baobabs, 1], [this.tufts, 1], [this.cyls, 1], [this.boxes, 1], [this.boxes, 4], [this.obbs, 4], [this.obbs, 5], [this.tops, 4]].map(([a, k]) => [a, k, a.length]), nt = this.trimesh.length, nf = this.fachadas.length;
    nivel.y += y; try { f(); } finally { nivel.y -= y; }
    for (const [a, k, n] of L) for (let q = n; q < a.length; q++) a[q][k] += y; for (let q = nt; q < this.trimesh.length; q++) { const v = this.trimesh[q][0]; for (let i = 1; i < v.length; i += 3) v[i] += y; } for (let q = nf; q < this.fachadas.length; q++) this.fachadas[q].y += y;
  }

  // ---------- Terreno ----------
  async terrain(tick) {
    const V = N + 1, H = this.H = new Float32Array(V * V), S1 = this.areal = new Uint8Array(V * V), dentro = new Uint8Array(V * V), near = new Float32Array(V * V).fill(1e9), ny = new Float32Array(V * V);
    this.tracar(); const cava = (x, y, z, hw) => { const ci = Math.round((x - OX) / CELL), cj = Math.round((z - OZ) / CELL), R = Math.ceil((hw + 21) / CELL); for (let j = Math.max(0, cj - R); j <= Math.min(N, cj + R); j++) for (let i = Math.max(0, ci - R); i <= Math.min(N, ci + R); i++) { const k = j * V + i, d = Math.hypot(OX + i * CELL - x, OZ + j * CELL - z) - hw; if (d < near[k]) { near[k] = d; ny[k] = y; } } };
    const FAIXA = { comercio: 9, armazens: 16, casas: 7, praia: 5 }; for (const P of [...this.paths, ...this.acessos]) for (const [x, y, z] of P.fita) cava(x, y, z, P.hw + (FAIXA[P.beira] || 0)); /* esta sai do bairro a subir depressa: entre dois pontos a areia tapava o asfalto */ for (const P of this.paths) if (P.name === 'mulenvos1') for (let i = 1; i < 5; i++) for (const t of [0.25, 0.5, 0.75]) { const a = P.fita[i - 1], b = P.fita[i]; cava(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), P.hw + (FAIXA[P.beira] || 0) + 0.01); } for (const q of Object.values(this.nos)) cava(q.x, q.y, q.z, q.R); { /* a linha do comboio: ao pé das estradas manda a terra mais baixa das duas, e à beira dos bairros o chão fica rente ao passeio */ const n1 = near.slice(), y1 = ny.slice(); near.fill(1e9); for (const [x, y, z] of FIO) if (!plano(x, z)) cava(x, y - 0.4, z, 2.4);
      for (let k = 0; k < near.length; k++) { if (near[k] > 21) { near[k] = n1[k]; ny[k] = y1[k]; continue; } const x = OX + (k % V) * CELL, z = OZ + Math.floor(k / V) * CELL; if (n1[k] <= near[k] || (near[k] > 0 && PLANOS.some(p => foraDe(p, x, z) < 4.6))) { near[k] = n1[k]; ny[k] = y1[k]; } else if (n1[k] < 12) ny[k] = lerp(Math.min(ny[k], y1[k]), ny[k], smooth(2, 12, n1[k])); } }
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const x = OX + i * CELL, z = OZ + j * CELL, k = j * V + i, p = plano(x, z); let h;
        if (p) { // por baixo da cidade não se vê; à beira do cais desce a pique para a água
          dentro[k] = 1; const a = [x - p.x0, p.x1 - x, z - p.z0, p.z1 - z], e = Math.min(...a), s = a.indexOf(e); h = p.y - (e < CELL * 1.1 ? 0.1 : 0.7);
          if ((p.id === 'centro' || p.id === 'cais') && e < CELL * 1.2) { const nx = s === 0 ? p.x0 - 9 : s === 1 ? p.x1 + 9 : x, nz = s === 2 ? p.z0 - 9 : s === 3 ? p.z1 + 9 : z; if (!plano(nx, nz) && rawH(nx, nz) < -1.4) h = -5; }
        } else {
          h = rawH(x, z); const c = SD, antes = SM, subiu = h > SM; S1[k] = 255 * Math.max(x < CX0 && Math.hypot(x - FORTE[0], z - FORTE[1]) > 100 || (x > -60 && x < 480 && z > 1040 && c < 0) ? 1 : 0, smooth(4.4, 1.6, h) * smooth(70, 34, c));
          const molda = h => { if (h > -1.4 || c > 0) for (const p of PLANOS) { const d = foraDe(p, x, z); if (d < 46) h = lerp(p.y - 0.03, h, smooth(0, 46, d)); } return near[k] < 21 ? lerp(ny[k] - 0.4, h, smooth(5, 21, near[k])) : h; };
          h = molda(h); if (subiu) (this.semMorro ||= []).push([k, molda(antes)]);
        } H[k] = h;
      } if (j % 80 === 0) await tick();
    }
    setHeightFn((x, z) => this.height(x, z), (x, z) => this.abrigo(x, z));
    // Blocos de 256 m, cada um com dois desenhos (perto e longe, com saia para tapar frinchas); vão todos numa malha só (pedacos.js)
    const S = 40, blocos = [], mudo = (i, j) => { const a = j * V + i, b = a + 1, c = a + V, d = c + 1; return dentro[a] && dentro[b] && dentro[c] && dentro[d] || Math.max(H[a], H[b], H[c], H[d]) < -8; };
    for (let bj = 0; bj < N / S; bj++) for (let bi = 0; bi < N / S; bi++) {
      const pos = [], nor = [], perto = [], longe = []; let mx = -99, mn = 99; const vert = (x, h, z, nx, ny2, nz, s) => { pos.push(x, h, z); nor.push(nx * 127, ny2 * 127, nz * 127, s >> 1); };
      for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) { const gi = bi * S + i, gj = bj * S + j, h = this.at(gi, gj); if (h > -3) { mx = Math.max(mx, h); mn = Math.min(mn, h); } const nx = this.at(gi - 1, gj) - this.at(gi + 1, gj), nz = this.at(gi, gj - 1) - this.at(gi, gj + 1), l = Math.hypot(nx, 2 * CELL, nz); vert(OX + gi * CELL, h, OZ + gj * CELL, nx / l, 2 * CELL / l, nz / l, S1[gj * V + gi]); }
      const id = (i, j) => j * (S + 1) + i, cel = (L, i, j, p) => { const a = id(i, j), b = id(i + p, j), c = id(i, j + p), d = id(i + p, j + p); L.push(a, c, b, b, c, d); };
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) if (!mudo(bi * S + i, bj * S + j)) cel(perto, i, j, 1); if (!perto.length) continue;
      for (let j = 0; j < S; j += 2) for (let i = 0; i < S; i += 2) { const q = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].filter(([a, b]) => !mudo(bi * S + a, bj * S + b)); if (q.length === 4) cel(longe, i, j, 2); else for (const [a, b] of q) cel(longe, a, b, 1); }
      const saia = (a, b, vira) => { const o = pos.length / 3; for (const k of [a, b]) vert(pos[k * 3], pos[k * 3 + 1] - 3, pos[k * 3 + 2], nor[k * 4] / 127, nor[k * 4 + 1] / 127, nor[k * 4 + 2] / 127, nor[k * 4 + 3] * 2); vira ? longe.push(a, b, o, b, o + 1, o) : longe.push(a, o, b, b, o, o + 1); };
      for (let k = 0; k < S; k += 2) { if (!mudo(bi * S + k, bj * S)) saia(id(k, 0), id(k + 2, 0), true); if (!mudo(bi * S + k, bj * S + S - 1)) saia(id(k, S), id(k + 2, S), false); if (!mudo(bi * S, bj * S + k)) saia(id(0, k), id(0, k + 2), false); if (!mudo(bi * S + S - 1, bj * S + k)) saia(id(S, k), id(S, k + 2), true); }
      blocos.push({ pos, nor, perto, longe, s: mx - mn > 14 ? 2 : 0 }); if ((bi + bj * 10) % 20 === 0) await tick();
    }
    blocos.push(this.horizonte()); const relva = relevo(blocos, this.M.terrain, { relevo: this.Q.relevo || 420 }); this.scene.add(relva); this.juntos.push(relva);
    // Textura de alturas para a água
    this.abrigar(); const d = new Uint16Array(N * N * 2); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = OX + (i + 0.5) * CELL, z = OZ + (j + 0.5) * CELL, p = plano(x, z), k = (j * N + i) * 2; d[k] = THREE.DataUtils.toHalfFloat(p ? p.y : this.height(x, z)); d[k + 1] = THREE.DataUtils.toHalfFloat(this.abr[j * N + i]); }
    const t = this.heightTex = new THREE.DataTexture(d, N, N, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  }
  // Quanto mar aberto há do lado de onde vêm as ondas: dá água calma na baía, no porto e atrás do Mussulo
  abrigar() {
    const M = N / 2, L = CELL * 2, a = new Float32Array(M * M).fill(1), D = [[-0.94, -0.34, 0.36], [-0.78, 0.62, 0.24], [-0.99, 0.12, 0.26], [-0.62, -0.78, 0.14]], h = (x, z) => this.H[clamp(Math.round((z - OZ) / CELL), 0, N) * (N + 1) + clamp(Math.round((x - OX) / CELL), 0, N)];
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = OX + (i + 0.5) * L, z = OZ + (j + 0.5) * L; if (h(x, z) > -1) { a[j * M + i] = 0.3; continue; } let s = 0; for (const [dx, dz, w] of D) { let t = L; for (; t < 1050; t += L) { const u = x + dx * t, v = z + dz * t; if (u < OX || v < OZ || v > FZ) { t = 1050; break; } if (h(u, v) > -1.2) break; } s += w * (0.14 + 0.86 * smooth(40, 1000, t)); } a[j * M + i] = s; }
    const b = this.abr = new Float32Array(N * N), at = (i, j) => a[clamp(j, 0, M - 1) * M + clamp(i, 0, M - 1)]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i >> 1, v = j >> 1, p = i & 1 ? 1 : -1, q = j & 1 ? 1 : -1; b[j * N + i] = at(u, v) * 0.4 + (at(u + p, v) + at(u, v + q)) * 0.2 + (at(u + p, v + q) + at(u - p, v - q)) * 0.1; }
  }
  abrigo(x, z) { const fx = clamp((x - OX) / CELL - 0.5, 0, N - 1.001), fz = clamp((z - OZ) / CELL - 0.5, 0, N - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * N + i, A = this.abr; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + N] * (1 - u) + A[k + N + 1] * u) * v; }
  // Terra a perder de vista para lá do limite do mapa, a leste e a norte
  horizonte() {
    const pos = [], nor = [], idx = [], P = 80, faz = (x0, z0, nx, nz) => { const o = pos.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * P, z = z0 + j * P, f = (a, b) => a <= FX && b >= OZ ? this.height(a, b) - 1.6 : rawH(a, b); const h = f(x, z), a = f(x - 30, z) - f(x + 30, z), b = f(x, z - 30) - f(x, z + 30), l = Math.hypot(a, 60, b); pos.push(x, h, z); nor.push(a / l * 127, 60 / l * 127, b / l * 127, 0); if (i < nx && j < nz) { const q = o + j * (nx + 1) + i; idx.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); } } };
    { // o Mussulo continua para sul até se perder na névoa
      const X = []; for (let x = 180; x < 500; x += CELL) X.push(x); [0, 50, 120, 230, 380, 600, 880, 1250, 1700].forEach((s, k, L) => { for (const x of X) { const h = this.height(x, FZ - 1); pos.push(x + s * 0.42 + s * s * 0.00008, k === L.length - 1 ? -9 : h > SEA ? h : Math.min(h, SEA - 0.4), FZ - 2 + s); nor.push(0, 127, 0, 127); } if (k) for (let i = 1; i < X.length; i++) { const a = (k - 1) * X.length + i - 1, b = k * X.length + i - 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } }); }
    faz(FX - 10, OZ - 440, 20, 38); faz(FX - 10 - 7 * P, OZ - 440, 7, 6); return { pos, nor, perto: idx, s: 0 };
  }
  at(i, j) { return this.H[clamp(j, 0, N) * (N + 1) + clamp(i, 0, N)]; }
  height(x, z) { let fx = (x - OX) / CELL, fz = (z - OZ) / CELL; fx = fx < 0 ? 0 : fx > N - 0.001 ? N - 0.001 : fx; fz = fz < 0 ? 0 : fz > N - 0.001 ? N - 0.001 : fz; const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, H = this.H, k = j * (N + 1) + i, a = H[k], b = H[k + 1], c = H[k + N + 1], d = H[k + N + 2]; return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); }
  // Está numa zona plana de ruas (ou no cais, na pista, num largo)?
  inCity(x, z) { return !!plano(x, z); }
  // Igrejas, escolas, hospitais e memorial: aqui ninguém assalta nem parte paredes
  sagra(x0, z0, x1, z1) { (this.sagrados ||= []).push([x0, z0, x1, z1]); }
  sagrado(x, z, m = 0) { return !!this.sagrados?.some(q => x > q[0] - m && x < q[2] + m && z > q[1] - m && z < q[3] + m); }
  // Altura da rua nesse sítio: a do bairro nas zonas planas, a do terreno fora delas
  base(x, z) { const p = plano(x, z); return p ? p.y : this.height(x, z); }
  // Altura do chão (passeio, estrada ou terreno)
  // Procura, à volta de (x, z), um sítio plano com R metros livres de paredes, plantas, adereços e estrada. null se não houver
  acha(x, z, R, max = 40, folga = 0.6) {
    const M = max + R + 4, F = R + folga, y0 = this.ground(x, z), perto = (a, b, r = 0) => Math.abs(a - x) < M + r && Math.abs(b - z) < M + r, V = (k, r = M) => this.vizinhos.em(k, x, z, r);
    const A = V('boxes').filter(b => b[4] > y0 - 2 && b[3] > x - M && b[0] < x + M && b[5] > z - M && b[2] < z + M), B = V('obbs').filter(b => perto(b[0], b[1], b[2] + b[3])).map(b => [b, Math.cos(b[6]), Math.sin(b[6])]);
    const C = []; for (const k of V('cyls')) if (perto(k[0], k[2], k[3])) C.push([k[0], k[2], k[3]]); for (const p of V('props')) if (perto(p[1], p[3])) C.push([p[1], p[3], 0.5]); for (const L of ['palms', 'trees', 'baobabs']) for (const p of V(L)) if (perto(p[0], p[2])) C.push([p[0], p[2], 0.9]); for (const v of [...V('vendors').map(v => [v[0], v[1], 0.8]), ...V('parking', M + 3).map(p => [p[0], p[2], 2.6]), ...V('livre')]) if (perto(v[0], v[1], v[2])) C.push(v);
    /* uma estrada conta se algum troço dela passa por aqui; dela só interessam os troços que cá chegam */ const T = V('edges', M + 24), ve = new Set(); for (const { e, a, b, i } of T) if ((!i && perto(a[0], a[2], e.hw)) || (Math.min(a[0], b[0]) < x + M && Math.max(a[0], b[0]) > x - M && Math.min(a[2], b[2]) < z + M && Math.max(a[2], b[2]) > z - M)) ve.add(e);
    const E = T.filter(t => ve.has(t.e)).map(({ e, a, b }) => { const dx = b[0] - a[0], dz = b[2] - a[2]; return [a[0], a[2], dx, dz, dx * dx + dz * dz || 1, e.hw + F]; });
    // O que tapou o último ponto costuma tapar o seguinte: passa para a frente da sua lista, e a lista para a frente das outras
    const tapa = [[E, (e, X, Z) => { const u = X - e[0], v = Z - e[1], t = Math.max(0, Math.min(1, (u * e[2] + v * e[3]) / e[4])); return Math.hypot(u - e[2] * t, v - e[3] * t) < e[5]; }],
      [A, (b, X, Z, y) => b[4] > y + 0.3 && b[1] < y + 3 && Math.hypot(Math.max(b[0] - X, 0, X - b[3]), Math.max(b[2] - Z, 0, Z - b[5])) < F],
      [B, ([b, c, s], X, Z, y) => { if (b[5] < y + 0.3 || b[4] > y + 3) return false; const dx = X - b[0], dz = Z - b[1]; return Math.hypot(Math.max(Math.abs(dx * c - dz * s) - b[2], 0), Math.max(Math.abs(dx * s + dz * c) - b[3], 0)) < F; }],
      [C, (k, X, Z) => Math.hypot(k[0] - X, k[1] - Z) < F + k[2]]];
    const livre = (X, Z) => { const y = this.ground(X, Z); if (y < SEA + 0.5) return false; for (let q = 0; q < 4; q++) { const [L, toca] = tapa[q]; for (let i = 0; i < L.length; i++) if (toca(L[i], X, Z, y)) { const o = L[i], t = tapa[q]; L[i] = L[0]; L[0] = o; tapa[q] = tapa[0]; tapa[0] = t; return false; } }
      for (let k = 0; k < 6; k++) if (Math.abs(this.ground(X + Math.cos(k * 1.047) * R, Z + Math.sin(k * 1.047) * R) - y) > 0.3) return false; return true; };
    for (let r = 0; r <= max; r += 1.5) for (let k = 0, n = Math.max(1, Math.round(r * 2.6)); k < n; k++) { const a = k / n * 6.2832 + r, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (livre(X, Z)) return { x: X, z: Z, y: this.ground(X, Z) }; } return null;
  }
  ground(x, z) { const p = plano(x, z); if (p) { const L = this.bg[Math.floor((z - OZ) / PC) * PW + Math.floor((x - OX) / PC)]; if (L) for (const b of L) if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) return p.y + 0.16; return p.y; } const y = this.height(x, z), q = this.nearPath(x, z); return q && q.d < q.hw + 0.25 ? Math.max(y, q.y) : y; }
  // Estrada de fora das grelhas mais próxima (até uns 30 m): distância ao eixo, altura e meia largura
  nearPath(x, z) { const i = Math.floor((x - OX) / PC), j = Math.floor((z - OZ) / PC); let m = 1e9, y = 0, hw = 0; for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) { const L = a < 0 || a >= PW ? null : this.pg[b * PW + a]; if (!L) continue; for (let k = 0; k < L.length; k += 7) { const ax = L[k], az = L[k + 2], dx = L[k + 3] - ax, dz = L[k + 5] - az, l = dx * dx + dz * dz, t = l ? clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1) : 0, d = Math.hypot(x - ax - dx * t, z - az - dz * t) - L[k + 6]; if (d < m) { m = d; y = L[k + 1] + (L[k + 4] - L[k + 1]) * t; hw = L[k + 6]; } } } return m + hw < 32 ? { d: m + hw, y, hw } : null; }
  // Em cima da faixa de rodagem de uma estrada
  naVia(x, z, f = 0.2) { const q = this.nearPath(x, z); return !!q && q.hw > 3.9 /* os calçadões também são caminhos */ && q.d < q.hw + f; }
  dirtRoad(x, z) { for (const t of this.terras) if (x > t[0] && x < t[2] && z > t[1] && z < t[3]) return true; return false; }
  surface(x, z, tag) { if (tag && tag !== 'terrain') return tag === 'asphalt' && this.dirtRoad(x, z) ? 'dirt' : tag; const i = clamp(Math.round((x - OX) / CELL), 0, N), j = clamp(Math.round((z - OZ) / CELL), 0, N); return this.areal[j * (N + 1) + i] > 110 ? 'sand' : 'dirt'; }

  // ---------- Estradas ----------
  no(x, z, y = 0) { this.nodes.push({ id: this.nodes.length, x, z, y, e: [] }); return this.nodes.length - 1; }
  edge(a, b, pts, hw, ln, main, o) { let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); const e = { id: this.edges.length, a, b, pts, hw, ln, len, main: !!main, ...o }; this.edges.push(e); this.nodes[a].e.push(e.id); this.nodes[b].e.push(e.id); return e; }
  // Traçado e altura das estradas que ligam os bairros, antes de esculpir o terreno
  tracar() {
    this.nos = {}; for (const k in NOS) { const [x, z, f, alt] = NOS[k]; let hw = 0; for (const v of VIAS) if (v.de === k || v.para === k) hw = Math.max(hw, v.hw); let y = 0; for (let q = 0; q < 8; q++) y += rawH(x + Math.cos(q * 0.785) * 16, z + Math.sin(q * 0.785) * 16) / 8; const p = plano(x, z); this.nos[k] = { nome: k, x, z, y: p ? p.y + 0.03 : alt || Math.max(1.1, y + 0.3), R: f ? 15 : hw + 3.2, fim: !!f }; }
    for (const v of VIAS) {
      const s = tracado(v), n = s.length, E = [no(v.de), no(v.para)], fixo = new Array(n).fill(null), corre = [0]; for (let i = 1; i < n; i++) corre.push(corre[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
      E.forEach((q, k) => { const p = q.g && PLANOS.find(p => p.g === q.g), N1 = q.g ? null : this.nos[k ? v.para : v.de]; for (let t = 0; t < n; t++) { const i = k ? n - 1 - t : t, [x, z] = s[i]; if (p ? !(x >= p.x0 - 4 && x <= p.x1 + 4 && z >= p.z0 - 4 && z <= p.z1 + 4) : Math.hypot(x - N1.x, z - N1.z) > N1.R + 2) break; /* os últimos metros já à altura do bairro: sem isto a rampa acabava num degrau */ fixo[i] = p ? p.y : N1.y; } });
      /* nas passagens de nível manda a altura dos carris */ for (let i = 0; i < n; i++) if (fixo[i] === null) for (const q of FIO) if (Math.abs(q[0] - s[i][0]) < 3.2 && Math.hypot(q[0] - s[i][0], q[2] - s[i][1]) < 3.2) { fixo[i] = q[1] - 0.08; break; }
      const a = fixo.findIndex(q => q === null), b = n - 1 - [...fixo].reverse().findIndex(q => q === null), nat = s.map(q => Math.max(rawH(q[0], q[1]) + 0.25, 0.95)); let y = nat.map((q, i) => fixo[i] ?? lerp(a > 0 ? fixo[a - 1] : q, lerp(b < n - 1 ? fixo[b + 1] : q, q, b < n - 1 ? smooth(0, 64, corre[b + 1] - corre[i]) : 1), a > 0 ? smooth(0, 64, corre[i] - corre[a - 1]) : 1));
      for (let k = v.hw > 10 ? 200 : 70; k > 0; k--) y = y.map((q, i) => fixo[i] ?? (y[Math.max(0, i - 1)] + q * 2 + y[Math.min(n - 1, i + 1)]) / 4); if (!/^(sub4|sub5|prenda2)$/.test(v.id)) /* nestas três a mudança empurrava lojas para outro sítio, e o número delas está gravado nos jogos */ y = curvasAoAlto(y, fixo, corre, v.hw > 10 ? 150 : 60);
      // A fita de asfalto começa na borda do bairro ou do círculo do cruzamento
      const fita = [], corta = (p, q, dentro) => { let a = 0, b = 1; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; dentro(lerp(p[0], q[0], m), lerp(p[2], q[2], m)) ? a = m : b = m; } return [lerp(p[0], q[0], b), lerp(p[1], q[1], b), lerp(p[2], q[2], b)]; };
      const pts = s.map((q, i) => [q[0], y[i], q[1]]), dentroDe = k => { const q = E[k]; if (q.g) { const p = PLANOS.find(p => p.g === q.g); return (x, z) => x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1; } const N1 = this.nos[k ? v.para : v.de]; return (x, z) => Math.hypot(x - N1.x, z - N1.z) < N1.R - 1.4; }, D0 = dentroDe(0), D1 = dentroDe(1);
      for (let i = 0; i < n; i++) { const p = pts[i], d0 = D0(p[0], p[2]), d1 = D1(p[0], p[2]); if (i && !d0 && D0(pts[i - 1][0], pts[i - 1][2])) fita.push(corta(pts[i - 1], p, D0)); if (d1 && i && !D1(pts[i - 1][0], pts[i - 1][2])) { fita.push(corta(p, pts[i - 1], D1)); break; } if (!d0 && !d1) fita.push(p); }
      const tan = fita.map((p, i) => { const a = fita[Math.max(0, i - 1)], b = fita[Math.min(fita.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l, (b[1] - a[1]) / l]; });
      this.paths.push({ name: v.id, v, nome: v.nome, hw: v.hw, ln: v.ln, main: !!v.main, beira: v.beira, pts, fita, tan });
      for (let i = 1; i < fita.length; i++) { const p = fita[i - 1], q = fita[i]; this.poePath(p, q, v.hw); }
    }
    for (const q of Object.values(this.nos)) this.poePath([q.x, q.y, q.z], [q.x, q.y, q.z], q.R);
    // Entradas dos largos: fita curta da borda da estrada até lá dentro
    this.acessos = ACESSOS.map(a => { const P = this.paths.find(p => p.name === a.via); let m = 1e9, o; for (const q of P.fita) { const d = Math.hypot(q[0] - a.x, q[2] - a.z); if (d < m) { m = d; o = q; } } const k = (P.hw - 0.4) / m, A = [lerp(o[0], a.x, k), o[1] + 0.01, lerp(o[2], a.z, k)], B = [a.x, plano(a.x, a.z).y + 0.01, a.z], L = Math.hypot(B[0] - A[0], B[2] - A[2]), n = Math.max(2, Math.ceil(L / 5)), T = [(B[0] - A[0]) / L, (B[2] - A[2]) / L, (B[1] - A[1]) / L], fita = [], em = (d, y) => fita.push([A[0] + T[0] * d, y, A[2] + T[1] * d]); /* nas avenidas com passeio a entrada passa por cima dele, com o lancil rebaixado */ const C = P.beira === 'comercio' && L > 9 ? 4.6 : 0, y0 = C ? A[1] + 0.13 : A[1]; if (C) { em(0, A[1]); em(1, y0); } for (let i = 0; i <= n; i++) em(C + (L - C) * i / n, lerp(y0, B[1], smooth(0, 1, i / n))); for (let i = 1; i < fita.length; i++) this.poePath(fita[i - 1], fita[i], a.hw); return { ...a, hw: a.hw, ln: 1, fita, tan: fita.map(() => T) }; });
  }
  poePath(p, q, hw) { const i = Math.floor(((p[0] + q[0]) / 2 - OX) / PC), j = Math.floor(((p[2] + q[2]) / 2 - OZ) / PC); if (i < 0 || j < 0 || i >= PW || j >= PW) return; (this.pg[j * PW + i] ||= []).push(p[0], p[1], p[2], q[0], q[1], q[2], hw); }

  roads() {
    const W = [1, 1, 1], PV = [2, 0, 0, 0], wl = shade('#b9b0a0', 0.8);
    for (const D of GRELHAS) this.malha(D);
    // Largos sem ruas: cais, pista do aeroporto, estádio, mercados à beira da estrada
    for (const id in LARGOS) { const { r: q, y, s } = LARGOS[id]; this.comNivel(y, () => { const g = this.ggb((q[0] + q[2]) / 2, (q[1] + q[3]) / 2); g.top(q[0], q[1], q[2], q[3], 0, id === 'cais' ? [0.36, 0.35, 0.33] : s === 'dirt' ? W : [0.42, 0.41, 0.39], s === 'dirt' ? [5, 0, 0, 0] : PV); this.solid(q[0], -16, q[1], q[2], 0, q[3], s); if (id !== 'cais') this.saiote(q, -3); }); }
    { const q = this.ggb(0, -560); q.wall(QUAY[2], QUAY[1], QUAY[0], QUAY[1], -8, 0, wl, PV); q.wall(QUAY[0], QUAY[1], QUAY[0], QUAY[3], -8, 0, wl, PV); q.wall(QUAY[2], QUAY[3], QUAY[2], QUAY[1], -8, 0, wl, PV); }
    this.fitas();
  }
  saiote(q, y0, cor = shade('#8d8478', 0.75)) { const k2 = [2, 0, 0, 0], passo = 120, faz = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / passo); for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, x0 = lerp(ax, bx, a), z0 = lerp(az, bz, a), x1 = lerp(ax, bx, b), z1 = lerp(az, bz, b); this.ggb((x0 + x1) / 2, (z0 + z1) / 2).wall(x0, z0, x1, z1, y0, 0, cor, k2); } }; faz(q[0], q[1], q[0], q[3]); faz(q[0], q[3], q[2], q[3]); faz(q[2], q[3], q[2], q[1]); faz(q[2], q[1], q[0], q[1]); }
  // Uma grelha de ruas: cruzamentos, troços, passeios de fora com as saídas, semáforos
  malha(D) {
    const { x: X, z: Z, hx, hz, y } = D, nx = X.length, nz = Z.length, W = [1, 1, 1], T5 = [5, 0, 0, 0], p = PLANOS.find(p => p.g === D), n0 = D.n0 = this.nodes.length, id = D.id2 = (i, j) => n0 + i * nz + j, tx = (i, j) => !!D.terra?.x.some(t => t[0] === i && j >= t[1] && j < t[2]), tz = (i, j) => !!D.terra?.z.some(t => t[0] === j && i >= t[1] && i < t[2]);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) this.no(X[i], Z[j], y);
    this.comNivel(y, () => {
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = X[i], z = Z[j], a = hx[i], b = hz[j], terra = [j && tx(i, j - 1), j < nz - 1 && tx(i, j), i && tz(i - 1, j), i < nx - 1 && tz(i, j)].filter(Boolean).length > 1; this.ggb(x, z).top(x - a, z - b, x + a, z + b, 0, W, terra ? T5 : [0, 9, 0, 0]); if (terra) this.terras.push([x - a, z - b, x + a, z + b]);
        if (j < nz - 1) { const z0 = z + b, z1 = Z[j + 1] - hz[j + 1], L = z1 - z0, t = tx(i, j), ln = a > 7 ? 2 : 1; this.ggb(x, (z0 + z1) / 2).quad([x - a, 0, z1], [x + a, 0, z1], [x + a, 0, z0], [x - a, 0, z0], [0, 1, 0], [[a, L], [-a, L], [-a, 0], [a, 0]], W, t ? T5 : [0, a, L, ln]); this.edge(id(i, j), id(i, j + 1), [[x, y, z], [x, y, Z[j + 1]]], a, ln, a > 7, { nome: D.nx[i], ...(t && { dirt: true }) }); if (t) this.terras.push([x - a, z0, x + a, z1]); }
        if (i < nx - 1) { const x0 = x + a, x1 = X[i + 1] - hx[i + 1], L = x1 - x0, t = tz(i, j), ln = b > 7 ? 2 : 1; this.ggb((x0 + x1) / 2, z).quad([x0, 0, z + b], [x1, 0, z + b], [x1, 0, z - b], [x0, 0, z - b], [0, 1, 0], [[b, 0], [b, L], [-b, L], [-b, 0]], W, t ? T5 : [0, b, L, ln]); this.edge(id(i, j), id(i + 1, j), [[x, y, z], [X[i + 1], y, z]], b, ln, b > 7, { nome: D.nz[j], ...(t && { dirt: true }) }); if (t) this.terras.push([x0, z - b, x1, z + b]); }
        if (D.sinais === 'centro' ? i === 0 || i === 3 || j === 4 : D.sinais === 'main' && (a > 7 || b > 7)) { this.signals.push({ node: id(i, j), x, z, y, hx: a, hz: b }); this.nodes[id(i, j)].signal = true; }
      }
      // Passeios de fora, abertos onde sai uma estrada
      const S = { O: [], L: [], N: [], S: [] }; for (const v of VIAS) for (const [ref, q] of [[v.de, v.p[0]], [v.para, v.p[v.p.length - 1]]]) { const n = no(ref); if (n.g !== D) continue; const dx = q[0] - n.x, dz = q[1] - n.z; Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? S.O : S.L).push([n.z, v.hw]) : (dz < 0 ? S.N : S.S).push([n.x, v.hw]); } if (D.id === 'centro') S.N.push([-120, 6], [0, 9], [120, 6]);
      const anel = D.passeio || 1, fx0 = X[0] - hx[0], fx1 = X[nx - 1] + hx[nx - 1], fz0 = Z[0] - hz[0], fz1 = Z[nz - 1] + hz[nz - 1], tira = (vert, a0, a1, s0, s1, L, k) => { let q = s0; const c = L.map(l => [l[0] - l[1], l[0] + l[1]]).sort((a, b) => a[0] - b[0]); c.push([s1, s1]); for (const [a, b] of c) { for (; a - q > 0.5;) { const e = a - q > 150 ? q + 120 : a; this.block(...(vert ? [a0, q, a1, e] : [q, a0, e, a1]), k, k); q = e; } if (b > a) { const R = vert ? [a0, a, a1, b] : [a, a0, b, a1]; this.ggb((R[0] + R[2]) / 2, (R[1] + R[3]) / 2).top(...R, 0, W, [0, 9, 0, 0]); } q = b; } };
      tira(true, p.x0, fx0, p.z0, p.z1, S.O, D.id === 'centro' ? 4 : anel); tira(true, fx1, p.x1, p.z0, p.z1, S.L, anel); tira(false, p.z0, fz0, fx0, fx1, S.N, anel); tira(false, fz1, p.z1, fx0, fx1, S.S, anel); D.saidas = S;
      this.solid(p.x0, -16, p.z0, p.x1, 0, p.z1, 'asphalt'); this.saiote([p.x0, p.z0, p.x1, p.z1], D.id === 'centro' ? -7 : -3, D.id === 'centro' ? shade('#b9b0a0', 0.8) : undefined);
    });
  }
  // Estradas entre bairros: fita de asfalto com bermas de terra e linhas, mais o círculo de cada cruzamento
  fitas() {
    const W = [1, 1, 1], BER = [5, 0, 0, 0];
    for (const P of [...this.paths, ...this.acessos]) {
      const { hw, ln, fita: F, tan: T } = P, prof = [[-hw - 2.6, -0.75], [-hw, 0], [0, 0.05], [hw, 0], [hw + 2.6, -0.75]], LI = P.v ? [0, hw, 6e4, ln] : [0, 9, 0, 0], tv = [], ti = []; let v = 40;
      const lin = F.map((p, i) => { if (i) v += Math.hypot(p[0] - F[i - 1][0], p[2] - F[i - 1][2]); const [tx, tz, s] = T[i], rx = -tz, rz = tx, q = prof.map(f => [p[0] + rx * f[0], p[1] + f[1], p[2] + rz * f[0]]); return { q, v, up: [-tx * s, 1, -tz * s], r: [rx, rz] }; });
      // As pontas entram pelo cruzamento ou pelo bairro dentro: a fita acaba a direito e o círculo é redondo, e nas faixas de fora ficava uma vala de 40 cm
      if (P.v) for (const [r, sg] of [[P.v.de, -1], [P.v.para, 1]]) { const G = no(r).g, N1 = G ? null : this.nos[r], L = sg < 0 ? lin[0] : lin[lin.length - 1], [tx, tz] = T[sg < 0 ? 0 : T.length - 1], e = N1 ? Math.max(1, N1.R - 0.8 - Math.sqrt(Math.max(0, N1.R * N1.R - hw * hw))) : 1.2 + hw * Math.min(Math.abs(tx), Math.abs(tz)) / Math.max(Math.abs(tx), Math.abs(tz)), h = N1 ? N1.y + 0.058 : PLANOS.find(p => p.g === G).y - 0.004, o = { q: L.q.map((a, j) => [a[0] + sg * tx * e, j % 4 ? h : a[1], a[2] + sg * tz * e]), v: L.v + sg * e, up: [0, 1, 0], r: L.r }; if (sg < 0) lin.unshift(o); else lin.push(o); }
      for (const l of lin) for (const a of l.q) tv.push(...a);
      for (let i = 1; i < lin.length; i++) { const A = lin[i - 1], B = lin[i], g = this.ggb((A.q[2][0] + B.q[2][0]) / 2, (A.q[2][2] + B.q[2][2]) / 2);
        for (let k = 0; k < 4; k++) { const ber = k === 0 || k === 3, e = ber ? BER : LI, s = k === 0 ? -0.28 : k === 3 ? 0.28 : 0, V = (L, j) => g.vert(...L.q[j], L.up[0] + L.r[0] * s, 1, L.up[2] + L.r[1] * s, prof[j][0], L.v, W, e), a = V(A, k), b = V(A, k + 1), c = V(B, k), d = V(B, k + 1); g.i.push(a, b, c, b, d, c); const t = (i - 1) * 5 + k, u = i * 5 + k; ti.push(t, t + 1, u, t + 1, u + 1, u); } }
      this.trimesh.push([tv, ti, 'asphalt']); if (!P.v) continue; const id = r => { const q = no(r); return q.g ? q.g.id2(q.i, q.j) : (this.nos[r].id ??= this.novoNo(r)); }; P.e = this.edge(id(P.v.de), id(P.v.para), P.pts.map(p => p.slice()), hw, ln, P.main, { nome: P.nome, via: P.name });
    }
    for (const q of Object.values(this.nos)) { const L = [[0.01, q.y + 0.06], [q.R, q.y + 0.06], [q.R + 2, q.y - 0.6]].reverse(), d = new GB('aG', 4); d.lathe(q.x, q.z, L, 26, W, [0, 9, 0, 0]); this.trimesh.push([d.p, d.i, 'asphalt']); this.ggb(q.x, q.z).lathe(q.x, q.z, L, 26, W, [0, 9, 0, 0]); }
  }
  novoNo(k) { const q = this.nos[k], i = this.no(q.x, q.z, q.y); Object.assign(this.nodes[i], { nome: k, r2: q.R, ...(q.fim && { dead: true }) }); return i; }
  block(x0, z0, x1, z1, inner = 1, ring = 1) {
    const g = this.ggb((x0 + x1) / 2, (z0 + z1) / 2), y = 0.16, W = [1, 1, 1], s = 4, big = x1 - x0 > 30 && z1 - z0 > 30; const cb = shade('#c9c3b6', 0.75), k2 = [2, 0, 0, 0];
    g.wall(x0, z1, x1, z1, 0, y, cb, k2); g.wall(x1, z1, x1, z0, 0, y, cb, k2); g.wall(x1, z0, x0, z0, 0, y, cb, k2); g.wall(x0, z0, x0, z1, 0, y, cb, k2);
    if (!big) g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], W, [ring, 0, 0, 0]);
    else { const e = [ring, 0, 0, 0]; g.top(x0, z0, x1, z0 + s, y, W, e); g.top(x0, z1 - s, x1, z1, y, W, e); g.top(x0, z0 + s, x0 + s, z1 - s, y, W, e); g.top(x1 - s, z0 + s, x1, z1 - s, y, W, e); g.top(x0 + s, z0 + s, x1 - s, z1 - s, y, inner === 2 ? [0.36, 0.34, 0.31] : W, [inner, 0, 0, 0]); this.loops.push([x0 + 2, z0 + 2, x1 - 2, z1 - 2]); }
    const B = [x0, z0, x1, z1]; this.blocks.push(B); for (let j = Math.floor((z0 - OZ) / PC); j <= Math.floor((z1 - OZ) / PC); j++) for (let i = Math.floor((x0 - OX) / PC); i <= Math.floor((x1 - OX) / PC); i++) (this.bg[j * PW + i] ||= []).push(B); this.solid(x0, -1, z0, x1, y, z1, inner === 5 ? 'dirt' : 'pave');
  }


  // ---------- Edifícios ----------
  building(x0, z0, x1, z1, h, st, color, o = {}) {
    const g = this.fgb((x0 + x1) / 2, (z0 + z1) / 2), D = this.dgb((x0 + x1) / 2, (z0 + z1) / 2), y0 = o.y ?? 0.16, r = this.r, c = col(color), sd = o.seed ?? r(), fh0 = st === 2 ? 3.7 : st === 4 ? h : 3.3, fl = Math.max(1, Math.round(h / fh0)), fh = h / fl, bw = st === 2 ? 2.6 : st === 3 ? 4.4 : st === 4 ? 5 : st === 5 ? 3 : 3.4;
    const W = (ax, az, bx, bz, a, b) => { const L = Math.hypot(bx - ax, bz - az); g.wall(ax, az, bx, bz, a, b, c, [st, fh, L / Math.max(1, Math.round(L / bw)), sd]); };
    const y1 = y0 + h; W(x0, z1, x1, z1, y0, y1); W(x1, z1, x1, z0, y0, y1); W(x1, z0, x0, z0, y0, y1); W(x0, z0, x0, z1, y0, y1);
    const P = [9, 1, 1, sd], rf = shade('#8d877c', 0.55 + r() * 0.25), w = x1 - x0, d = z1 - z0; g.top(x0, z0, x1, z1, y1, rf, P); if (o.fundo) { const fc = shade('#8d877c', 0.8), a = y0 - o.fundo; g.wall(x0, z1, x1, z1, a, y0, fc, P); g.wall(x1, z1, x1, z0, a, y0, fc, P); g.wall(x1, z0, x0, z0, a, y0, fc, P); g.wall(x0, z0, x0, z1, a, y0, fc, P); } const nf = this.fachadas.length; if (!o.noCol) { this.solid(x0, y0 - 1 - (o.fundo || 0), z0, x1, y1, z1, 'pave'); this.anotaFachadas(x0, z0, x1, z1, y0, h, st, fh, bw, sd); } this.tops.push([x0, z0, x1, z1, y1, st === 2 ? [0.16, 0.2, 0.22] : c]);
    if (st === 4 || o.plain) return y1;
    const t = 0.28, ph = st === 5 ? 0.35 : 0.95, pc = c.map(v => v * 0.9); for (const b of [[x0 - 0.1, z0 - 0.1, x1 + 0.1, z0 + t], [x0 - 0.1, z1 - t, x1 + 0.1, z1 + 0.1], [x0 - 0.1, z0 + t, x0 + t, z1 - t], [x1 - t, z0 + t, x1 + 0.1, z1 - t]]) (h > 24 ? g : D).box(b[0], y1 - 0.15, b[1], b[2], y1 + ph, b[3], pc, P, true);
    // Lajes contínuas (modernismo tropical) ou varandas
    if (st === 3) for (let q = nf; q < this.fachadas.length; q++) this.fachadas[q].pala = [[-1e3, 1e3, 1.05, fh]];
    if (st === 3) for (let k = 1; k <= fl; k++) { const y = y0 + k * fh, e = 1.05, s = shade('#ded6c6', 0.85); D.box(x0 - e, y - 0.22, z0 - e, x1 + e, y, z1 + e, s, P, true); if (k < fl && k > 0) { for (const b of [[x0 - e, z1 + e - 0.08, x1 + e, z1 + e], [x0 - e, z0 - e, x1 + e, z0 - e + 0.08]]) D.box(b[0], y, b[1], b[2], y + 0.85, b[3], c, P); } }
    if (st === 1 && fl > 1 && fl < 16) { const n = Math.max(1, Math.round(w / bw)), m = w / n, cols = [r.int(0, n - 1), r.int(0, n - 1)], s = shade('#cfc7b8', 0.8); for (let i = nf; i < this.fachadas.length; i++) { const F = this.fachadas[i]; if (F.nz) F.pala = cols.map(q => { const a = (x0 + q * m + 0.15 - F.x) * F.nz, b = a + (m - 0.3) * F.nz; return [Math.min(a, b), Math.max(a, b), 1.15, fh]; }); } for (const q of new Set(cols)) for (let k = 1; k < fl; k++) { const y = y0 + k * fh, a = x0 + q * m + 0.15, b = a + m - 0.3; for (const [zz, dir] of [[z1, 1], [z0, -1]]) { const zA = dir > 0 ? zz : zz - 1.15, zB = dir > 0 ? zz + 1.15 : zz; D.box(a, y - 0.05, zA, b, y + 0.12, zB, s, P, true); const f = dir > 0 ? zB - 0.07 : zA; D.box(a, y + 0.12, f, b, y + 1.0, f + 0.07, pc, P); } } }
    if ((st === 1 || st === 5) && fl > 1 && !o.y) { const n = Math.max(1, Math.round(w / bw)), m = w / n, nd = Math.max(1, Math.round(d / bw)), md = d / nd, ac = Math.min(9, 2 + (fl * n >> 3)), cw = shade('#d2d0c8', 0.85), ck = [0.07, 0.07, 0.07]; for (let q = 0; q < ac; q++) { const k = r.int(1, fl - 1), yy = y0 + k * fh + 0.12, s = r.int(0, 3); if (s < 2) { const a = x0 + (r.int(0, n - 1) + 0.5) * m + r.range(-0.3, 0.3), zz = s ? z1 : z0 - 0.34; D.box(a - 0.42, yy, zz, a + 0.42, yy + 0.58, zz + 0.34, cw, P, true); D.box(a - 0.3, yy + 0.08, s ? zz + 0.34 : zz - 0.012, a + 0.12, yy + 0.5, s ? zz + 0.352 : zz, ck, P); } else { const b = z0 + (r.int(0, nd - 1) + 0.5) * md + r.range(-0.3, 0.3), xx = s === 3 ? x1 : x0 - 0.34; D.box(xx, yy, b - 0.42, xx + 0.34, yy + 0.58, b + 0.42, cw, P, true); D.box(s === 3 ? xx + 0.34 : xx - 0.012, yy + 0.08, b - 0.3, s === 3 ? xx + 0.352 : xx, yy + 0.5, b + 0.12, ck, P); } } }
    // Telhado: depósitos de água, ar condicionado e antenas
    if (w > 7 && d > 7) { const n = r.int(1, 3), T = []; for (let q = nf; q < this.fachadas.length; q++) this.fachadas[q].tralha = T; /* o que há no telhado, para quem lá sobe (js/predios) */ for (let i = 0; i < n; i++) { const a = r.range(x0 + 2, x1 - 3), b = r.range(z0 + 2, z1 - 3); T.push([a, b]); if (r.chance(0.5)) D.lathe(a, b, [[0.95, y1], [1, y1 + 0.2], [1, y1 + 1.7], [0.5, y1 + 2.1], [0.02, y1 + 2.15]], 10, col(r.pick(['#1b3f7a', '#1c1c1e', '#1b3f7a', '#8f9297'])), P); else D.box(a - 1, y1, b - 0.8, a + 1, y1 + 1.4, b + 0.8, shade('#b9bab8', 0.7), P); } if (h > 14) { g.box(x0 + w * 0.35, y1, z0 + d * 0.35, x0 + w * 0.65, y1 + 3, z0 + d * 0.65, pc, P); if (r.chance(0.5)) D.box(x0 + w * 0.5 - 0.07, y1 + 3, z0 + d * 0.5 - 0.07, x0 + w * 0.5 + 0.07, y1 + 9, z0 + d * 0.5 + 0.07, [0.5, 0.05, 0.04], P); } }
    return y1;
  }
  // ---------- Fachadas viradas à rua: os módulos pedem-nas em constroi(cidade) para pôr portas, montras e letreiros ----------
  anotaFachadas(x0, z0, x1, z1, y, h, st, fh, bw, sd) { const q = this.quadra; if (!q || Math.abs(y - q.y) > 0.4 || h < 2.6) return; for (const [nx, nz, d, L] of [[-1, 0, x0 - q.x0, z1 - z0], [1, 0, q.x1 - x1, z1 - z0], [0, -1, z0 - q.z0, x1 - x0], [0, 1, q.z1 - z1, x1 - x0]]) if (d < 9 && L > 3.6) this.fachadas.push({ b: [x0, z0, x1, z1], x: nx ? (nx < 0 ? x0 : x1) : (x0 + x1) / 2, z: nz ? (nz < 0 ? z0 : z1) : (z0 + z1) / 2, y, nx, nz, larg: L, alt: h, kind: q.kind, bairro: q.bairro, st, folga: d, fh, bw: L / Math.max(1, Math.round(L / bw)), sd }); }
  // Pede uma fachada livre: { perto: [x, z], kind: 'bairro|media', bairro, larg, alt, max }. Devolve a mais próxima (e reserva-a) ou null
  fachada({ perto = [0, 0], kind, bairro, larg = 5, alt = 2.8, max = 500 } = {}) {
    const K = kind && new Set(kind.split('|')), Bs = new Set((bairro || '').split('|')), B = bairro && this.fachadas.some(f => Bs.has(f.bairro)) && Bs; if (typeof perto === 'string') { const q = sitio(...perto.split('|')); perto = q ? [q.x, q.z] : [0, 0]; } let o = null, m = max; for (const f of this.fachadas) { if (f.usada || f.larg < larg || f.alt < alt || (K && !K.has(f.kind)) || (B && !B.has(f.bairro))) continue; const d = Math.hypot(f.x - perto[0], f.z - perto[1]); if (d >= m) continue; if (this.sinais.some(s => Math.abs((s[0] - f.x) * f.nx + (s[1] - f.z) * f.nz) < 3 && Math.abs((s[0] - f.x) * f.nz - (s[1] - f.z) * f.nx) < f.larg / 2 + 1)) continue; m = d; o = f; }
    if (o) { o.usada = true; o.frente = { x: o.x + o.nx * 1.15, z: o.z + o.nz * 1.15, y: o.y, yaw: Math.atan2(o.nx, o.nz) }; } return o;
  }
  // Caixa encostada à fachada: u ao longo da parede (0 = meio), v altura a partir do chão, d distância para fora
  naFachada(f, u0, u1, v0, v1, d0, d1, cor, e = [9, 1, 1, 0.3], gb = this.dgb(f.x, f.z)) { const m = gb.m; gb.m = MF.makeRotationY(Math.atan2(f.nx, f.nz)).setPosition(f.x, f.y, f.z); gb.box(u0, v0, Math.min(d0, d1), u1, v1, Math.max(d0, d1), col(cor), e, true); gb.m = m; }
  // Porta com aro, degrau, montras, toldo, letreiro e néon. Devolve f.frente: o ponto à frente da porta (serve para interior() e lugar()).
  // O letreiro vai para a borda da laje ou da varanda quando a há por cima; e a porta tem degraus quando a rua fica mais baixa
  portaria(f, { letreiro, fundo = '#c8391f', cor = '#fff3dc', porta = '#4a3222', aro = '#d8d0c0', larg = 1.25, u = 0, montra = false, toldo, neon, aberta = false, altura, nivel, patamar } = {}) {
    const w = larg / 2, L = f.larg / 2 - 0.3, B = (...a) => this.naFachada(f, ...a); B(u - w - 0.14, u + w + 0.14, 0, 2.42, 0, 0.09, aro); B(u - w, u + w, 0.02, 2.28, 0.05, 0.11, aberta ? '#0c0b0a' : porta); if (!aberta) { B(u + w - 0.2, u + w - 0.12, 0.95, 1.1, 0.1, 0.17, '#c9b06a'); B(u - w + 0.16, u + w - 0.26, 1.2, 2.08, 0.1, 0.125, shade(porta, 0.72)); B(u - w + 0.16, u + w - 0.26, 0.2, 1.05, 0.1, 0.125, shade(porta, 0.72)); } B(u - w - 0.3, u + w + 0.3, 0, 0.05, 0, 0.7, '#a9a294'); this.degraus(f, u, patamar || w + 0.3);
    if (montra) for (const s of [-1, 1]) { const a = u + s * (w + 0.45), b = Math.max(-L, Math.min(L, u + s * (w + 3))); if (Math.abs(b - a) < 0.9 || Math.sign(b - a) !== s) continue; B(Math.min(a, b) - 0.08, Math.max(a, b) + 0.08, 0.5, 2.2, 0, 0.08, aro); B(Math.min(a, b), Math.max(a, b), 0.58, 2.12, 0.05, 0.1, [0.045, 0.06, 0.07], [9, 1, 1, 0.9]); this.naFachada(f, Math.min(a, b) + 0.06, Math.max(a, b) - 0.06, 1.98, 2.05, 0.1, 0.12, [0.9, 0.8, 0.55], null, this.neonGB); }
    if (toldo) { const a = Math.max(-L, u - Math.max(w + 0.6, montra ? 3 : 1.6)), b = Math.min(L, u + Math.max(w + 0.6, montra ? 3 : 1.6)), n = Math.max(2, Math.round((b - a) / 0.55)), g = this.dgb(f.x, f.z), tx = f.nz, tz = -f.nx, P = (q, v, d) => [f.x + tx * q + f.nx * d, f.y + v, f.z + tz * q + f.nz * d]; for (let k = 0; k < n; k++) { const q0 = lerp(a, b, k / n), q1 = lerp(a, b, (k + 1) / n), c = k % 2 ? col('#f0e8d6') : col(toldo); for (const s of [1, -1]) { const A = P(q0, 2.42, 1.25), Bq = P(q1, 2.42, 1.25), C = P(q1, 2.74, 0.02), D = P(q0, 2.74, 0.02); s > 0 ? g.quad(A, Bq, C, D, [f.nx * 0.4, 0.9, f.nz * 0.4], [[0, 0], [1, 0], [1, 1], [0, 1]], c, [9, 1, 1, 0.2]) : g.quad(Bq, A, D, C, [f.nx * 0.2, -0.9, f.nz * 0.2], [[0, 0], [1, 0], [1, 1], [0, 1]], c.map(v => v * 0.6), [9, 1, 1, 0.2]); } this.naFachada(f, q0, q1, 2.24, 2.43, 1.24, 1.26, c); } }
    if (letreiro) { const h = altura || Math.min(0.85, Math.max(0.5, f.larg * 0.1)), W = Math.min(f.larg - 0.5, Math.max(2.4, letreiro.length * h * 0.62)), v0 = nivel || Math.max(2.82 + h / 2, Math.min(f.alt - h / 2 - 0.05, 3.36)), uu = Math.max(-f.larg / 2 + W / 2 + 0.1, Math.min(f.larg / 2 - W / 2 - 0.1, u)), pl = f.pala?.find(q => q[0] < uu + W / 2 && q[1] > uu - W / 2 && q[3] - 0.25 < v0 + h / 2), dd = pl ? pl[2] : 0, v = pl ? pl[3] + h / 2 - 0.32 : v0; this.letreiro(letreiro, f.x + f.nz * uu + f.nx * (0.13 + dd), f.y + v, f.z - f.nx * uu + f.nz * (0.13 + dd), f.nx, f.nz, W, { h, fundo, cor }); if (neon) for (const s of [-1, 1]) this.naFachada(f, uu - W / 2 - 0.06, uu + W / 2 + 0.06, v + s * (h / 2 + 0.05) - 0.03, v + s * (h / 2 + 0.05) + 0.03, 0.1 + dd, 0.17 + dd, col(neon).map(q => q * 2.4), null, this.neonGB); }
    return f.frente;
  }
  // Patamar e degraus à frente de uma porta quando o passeio está mais baixo do que a soleira
  degraus(f, u, w, fundo = 0.9) { const P = d => [f.x + f.nz * u + f.nx * d, f.z - f.nx * u + f.nz * d], y = f.y + nivel.y, b = y - this.ground(...P(fundo + 0.2)); if (!(b > 0.1 && b < 2.2)) return 0; const n = Math.ceil(b / 0.19) - 1, yaw = Math.atan2(f.nx, f.nz); for (let k = 0; k <= n; k++) { const d1 = fundo + k * 0.28, t = -k * b / (n + 1); this.naFachada(f, u - w - k * 0.12, u + w + k * 0.12, -b - 0.3, t, 0, d1, shade('#a9a294', 1 - k * 0.05)); const p = P(d1 / 2); this.solidR(p[0], p[1], w + k * 0.12, d1 / 2, f.y - b - 0.3, f.y + t, yaw); } return b; }
  // Letreiro com texto à escolha (até 128 diferentes na cidade): (x, y, z) no meio, (nx, nz) para onde olha, w e h em metros
  letreiro(texto, x, y, z, nx, nz, w, { h = w / 8, fundo = '#c8391f', cor = '#fff3dc', caixa = true } = {}) {
    const id = [texto, fundo, cor].join('|'); let k = this.letras.get(id); if (k === undefined) { if (this.letras.size >= 128) { console.warn('letreiros: não cabem mais', texto); return; } if (!this.letCv) { this.letCv = document.createElement('canvas'); const kl = leve(this.Q) ? 0.5 : 1; this.letCv.width = this.letCv.height = 2048 * kl; this.letCv.getContext('2d').scale(kl, kl); } k = this.letras.size; this.letras.set(id, k); const g = this.letCv.getContext('2d'), X = (k % 4) * 512, Y = (k >> 2) * 64; g.fillStyle = fundo; g.fillRect(X, Y, 512, 64); g.strokeStyle = cor; g.globalAlpha = 0.45; g.lineWidth = 2; g.strokeRect(X + 4, Y + 4, 504, 56); g.globalAlpha = 1; g.fillStyle = cor; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(X + 256, Y + 34); g.scale(Math.min(1.6, Math.max(0.6, 8 * h / w)), 1); let s = 44; const M = 470 / Math.min(1.6, Math.max(0.6, 8 * h / w)); do { g.font = `800 ${s}px "Arial Narrow", Arial, sans-serif`; s -= 2; } while (g.measureText(texto).width > M && s > 12); g.fillText(texto, 0, 0); g.restore(); }
    const u0 = (k % 4) / 4 + 0.0008, u1 = (k % 4 + 1) / 4 - 0.0008, v1 = 1 - (k >> 2) / 32 - 0.0008, v0 = 1 - ((k >> 2) + 1) / 32 + 0.0008, tx = nz * w / 2, tz = -nx * w / 2; this.letGB.quad([x - tx, y - h / 2, z - tz], [x + tx, y - h / 2, z + tz], [x + tx, y + h / 2, z + tz], [x - tx, y + h / 2, z - tz], [nx, 0, nz], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [1, 1, 1]);
    if (caixa) this.naFachada({ x, y, z, nx, nz }, -w / 2, w / 2, -h / 2, h / 2, -0.12, -0.01, [0.05, 0.05, 0.05]); this.sinais.push([x, z]);
  }
  // o: { y0 altura da soleira, rolo: [meia largura, cor] quando a frente é uma porta de enrolar } – só as lojas onde se entra o trazem (js/mod/portas.js)
  sign(x, y, z, nx, nz, w, i, h = w / 5.3, o = null) { this.sinais.push([x, z]); if (o) { if (i === 15) i = [1, 21, 24, 32][this.placas.length % 4]; /* o porto só há um */ this.placas.push({ x, y: y + nivel.y, z, nx, nz, w, h, i, y0: (o.y0 ?? 0.16) + nivel.y, rolo: o.rolo || null, f: o.f || null, m: o.f ? null : o.m || this.portas.mura(x, z, nx, nz), kind: o.kind || this.quadra?.kind || 'fora', bairro: o.bairro || this.quadra?.bairro || null }); } const u0 = (i % 3) / 3, v1 = 1 - Math.floor(i / 3) / 24, tx = nz * w / 2, tz = -nx * w / 2; this.signGB.quad([x - tx, y - h / 2, z - tz], [x + tx, y - h / 2, z + tz], [x + tx, y + h / 2, z + tz], [x - tx, y + h / 2, z - tz], [nx, 0, nz], [[u0, v1 - 1 / 24], [u0 + 1 / 3, v1 - 1 / 24], [u0 + 1 / 3, v1], [u0, v1]], [1, 1, 1]); this.naFachada({ x, y, z, nx, nz }, -w / 2, w / 2, -h / 2, h / 2, -0.16, -0.012, [0.05, 0.05, 0.05], [9, 1, 1, 0]); }
  split(x0, z0, x1, z1, min, cb) { const w = x1 - x0, d = z1 - z0, r = this.r; if (w > min * 2 && w >= d) { const m = x0 + w * r.range(0.42, 0.58); this.split(x0, z0, m, z1, min, cb); this.split(m, z0, x1, z1, min, cb); } else if (d > min * 2) { const m = z0 + d * r.range(0.42, 0.58); this.split(x0, z0, x1, m, min, cb); this.split(x0, m, x1, z1, min, cb); } else cb(x0, z0, x1, z1); }

  // Placa de loja encostada à parede do lado que dá para a rua
  placa(ax, az, bx, bz, s = this.r.int(1, 22), alt = 2.92, max = 5.2, o = {}) { const q = this.quadra; if (!q) return; const L = [[ax - q.x0, -1, 0, ax, (az + bz) / 2, bz - az], [q.x1 - bx, 1, 0, bx, (az + bz) / 2, bz - az], [q.z1 - bz, 0, 1, (ax + bx) / 2, bz, bx - ax], [az - q.z0, 0, -1, (ax + bx) / 2, az, bx - ax]].sort((a, b) => a[0] - b[0])[0]; if (L[0] < 10 && L[5] > 3) this.sign(L[3] + L[1] * 0.17, alt, L[4] + L[2] * 0.17, L[1], L[2], Math.min(max, L[5] - 0.6), s, undefined, o); }

  // «respira» devolve o ecrã ao navegador de vez em quando: num telemóvel fraco isto demora segundos e os botões têm de responder
  async buildBlocks(respira) {
    let n = 0; for (const D of GRELHAS) for (let j = 0; j < D.z.length - 1; j++) for (let i = 0; i < D.x.length - 1; i++) { await respira(); this.comNivel(D.y, () => { this.r = rng(7919 + 977 * n++); this.quarteirao(D, i, j); }); } this.quadra = null; this.r = rng(1975);
  }
  quarteirao(D, i, j) {
    const r = this.r, kind = D.tipos[j][i], b = { x0: D.x[i] + D.hx[i], x1: D.x[i + 1] - D.hx[i + 1], z0: D.z[j] + D.hz[j], z1: D.z[j + 1] - D.hz[j + 1], y: 0.16, kind, bairro: D.bairro[j][i], g: D.id, i, j, nome: D.quadras?.[j][i] }; b.cx = (b.x0 + b.x1) / 2; b.cz = (b.z0 + b.z1) / 2; b.W = b.x1 - b.x0; b.D = b.z1 - b.z0; this.quadra = b;
    if (/^(hospital|josina|escola|mausoleu2?|nazare|carmo|se)$/.test(kind)) this.sagra(b.x0, b.z0, b.x1, b.z1); const [dentro, anel] = CHAO[kind] || [2, 1]; this.block(b.x0, b.z0, b.x1, b.z1, dentro, anel); try { (KINDS[kind] || KINDS.media)(this, b); } catch (e) { console.error('quarteirão ' + kind, e); }
    // Árvores de passeio e mobiliário de rua
    const s = SOMBRA[kind] ?? 0.42; if (s) for (const [L, f] of [[b.W, k => [[b.x0 + k, b.z0 + 1.5], [b.x0 + k, b.z1 - 1.5]]], [b.D, k => [[b.x0 + 1.5, b.z0 + k], [b.x1 - 1.5, b.z0 + k]]]]) for (let k = 14; k < L - 10; k += 17) for (const [x, z] of f(k)) if (r.chance(s * (L === b.W ? 1 : 0.45))) this.trees.push([x, 0.16, z, r.range(0.65, 1)]);
    for (let k = 0; k < 4; k++) { const t = r.pick(['bin', 'bench', 'bin', 'crate', 'cone']), s = r.int(0, 3), u = r.range(12, Math.min(b.W, b.D) - 12), p = [[b.x0 + u, b.z0 + 3.2, 0], [b.x0 + u, b.z1 - 3.2, 3.14], [b.x0 + 3.2, b.z0 + u, 1.57], [b.x1 - 3.2, b.z0 + u, -1.57]][s]; this.props.push([t, p[0], 0.2, p[1], p[2]]); }
  }
  containers(x, z, nx, nz, y = 0) { const r = this.r, C = ['#a8321f', '#1f4f7a', '#2f6d4a', '#c98a1f', '#8c8f90', '#6b2f22', '#d9d3c4']; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const h = r.int(1, 3), a = x + (i - (nx - 1) / 2) * 13, b = z + (j - (nz - 1) / 2) * 6.4; for (let k = 0; k < h; k++) { const c = shade(r.pick(C), 0.9), g = this.fgb(a, b), D = this.dgb(a, b), y0 = y + k * 2.62, e = [9, 1, 1, r()]; g.box(a - 6.1, y0, b - 1.22, a + 6.1, y0 + 2.59, b + 1.22, c, e); for (let q = -5.6; q < 5.9; q += 0.8) for (const s of [-1, 1]) D.box(a + q, y0 + 0.18, b + s * 1.22 - 0.05, a + q + 0.35, y0 + 2.4, b + s * 1.22 + 0.05, c.map(v => v * 0.82), e); } this.solid(a - 6.1, y - 0.5, b - 1.22, a + 6.1, y + h * 2.62, b + 1.22); this.tops.push([a - 6.1, b - 1.22, a + 6.1, b + 1.22, y + h * 2.62, [0.2, 0.17, 0.14]]); } }

  streetFurniture() {
    const r = this.r; for (const e of this.edges) { if (e.via) continue; const a = this.nodes[e.a], b = this.nodes[e.b], y = a.y, L = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, rx = -dz, rz = dx; let s = 1;
      for (let t = 24; t < L - 20; t += e.main ? 27 : e.dirt ? 48 : 36) { const o = e.hw + 0.7, x = a.x + dx * t + rx * o * s, z = a.z + dz * t + rz * o * s; const yaw = Math.atan2(-rx * s, -rz * s); if (!this.naVia(x, z)) { this.props.push(['lamp', x, y + 0.16, z, yaw]); this.lamps.push([x - rx * s * 2.3, z - rz * s * 2.3, 17, 1, 0.74, 0.42]); } const x2 = a.x + dx * t - rx * o * s, z2 = a.z + dz * t - rz * o * s; if (e.main && !this.naVia(x2, z2)) { this.props.push(['lamp', x2, y + 0.16, z2, yaw + Math.PI]); this.lamps.push([x2 + rx * s * 2.3, z2 + rz * s * 2.3, 17, 1, 0.74, 0.42]); } s = -s; }
      if (!e.main) for (let t = 17; t < L - 17; t += 7) for (const q of [-1, 1]) if (r.chance(e.dirt ? 0.09 : 0.2)) this.parking.push([a.x + dx * t + rx * (e.hw - (e.hw < 5.6 ? 0.95 : 1.25)) * q, y, a.z + dz * t + rz * (e.hw - (e.hw < 5.6 ? 0.95 : 1.25)) * q, Math.atan2(dx * q, dz * q)]); }
    for (const s of this.signals) { const p = [[s.hx + 0.8, s.hz + 0.8, Math.PI], [-s.hx - 0.8, -s.hz - 0.8, 0], [s.hx + 0.8, -s.hz - 0.8, -Math.PI / 2], [-s.hx - 0.8, s.hz + 0.8, Math.PI / 2]]; s.poles = p.map(q => { let x = s.x + q[0], z = s.z + q[1]; /* onde uma avenida entra de lado no cruzamento, o poste chega-se para fora dela */ for (let d = 1; d < 7 && this.naVia(s.x + q[0], z, 0.5); d++) z = s.z + q[1] + Math.sign(q[1]) * d; return [x, z, q[2]]; }); }
    this.placasDeRua();
  }
  // Placas com o nome das ruas nos cruzamentos das grelhas
  placasDeRua() {
    const nomes = new Map(), cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const g = cv.getContext('2d'), G = this.ruaGB = new GB(); g.fillStyle = '#123a6b'; g.fillRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
    const vaga = t => { let k = nomes.get(t); if (k === undefined) { if (nomes.size >= 128) return -1; nomes.set(t, k = nomes.size); const X = (k % 4) * 256, Y = (k >> 2) * 32; g.fillStyle = '#123a6b'; g.fillRect(X, Y, 256, 32); g.strokeStyle = '#eef1f4'; g.lineWidth = 2; g.strokeRect(X + 3, Y + 3, 250, 26); g.fillStyle = '#f4f6f8'; const c = t.replace('Avenida', 'Av.').replace('Alameda', 'Al.').replace('Comandante', 'Cmdte.').toUpperCase(); let s = 19; do { g.font = `700 ${s}px "Arial Narrow", Arial, sans-serif`; s--; } while (g.measureText(c).width > 236 && s > 9); g.fillText(c, X + 128, Y + 17); } return k; };
    for (const D of GRELHAS) for (let i = 0; i < D.x.length; i++) for (let j = 0; j < D.z.length; j++) {
      if ((i * 3 + j) % 2 && D.id !== 'centro') continue; const x = D.x[i] - D.hx[i] - 1.5, z = D.z[j] + D.hz[j] + 1.5, y = D.y + 0.16, d = this.dgb(x, z); if (this.nodes[D.id2(i, j)].e.length < 3 && D.id === 'centro' && i === 0) continue; d.tube([[x, y, z], [x, y + 2.75, z]], 0.035, 5, [0.35, 0.36, 0.37], [9, 1, 1, 0]);
      for (const [t, h, ax] of [[D.nx[i], 2.62, 0], [D.nz[j], 2.34, 1]]) { const k = vaga(t); if (k < 0) continue; const u0 = (k % 4) / 4, v1 = 1 - (k >> 2) / 32, w = 0.95, H = 0.12; for (const s of [-1, 1]) { const n = ax ? [0, s] : [s, 0], e = 0.02, tx = n[1] * w, tz = -n[0] * w, px = x + n[0] * e, pz = z + n[1] * e; G.quad([px - tx, y + h - H, pz - tz], [px + tx, y + h - H, pz + tz], [px + tx, y + h + H, pz + tz], [px - tx, y + h + H, pz - tz], [n[0], 0, n[1]], [[u0, v1 - 1 / 32], [u0 + 0.25, v1 - 1 / 32], [u0 + 0.25, v1], [u0, v1]], [1, 1, 1]); } }
    } this.ruaCv = cv;
  }

  // Mapa de luz dos candeeiros visto de cima
  lightMap() { const S = leve(this.Q) ? 1024 : 2048, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter'; const k = S / LADO; const L = [...this.lamps.filter(l => !l[6]), ...this.lamps.filter(l => l[6])]; for (const [x, z, R, a, b, d, M] of L) { const px = (x - OX) * k, py = (z - OZ) * k; if (M) { const t = M[3] * 255 | 0; g.save(); g.globalCompositeOperation = 'multiply'; g.translate(px, py); g.rotate(-M[0]); g.fillStyle = `rgb(${t},${t},${t})`; g.fillRect(-M[1] * k, -M[2] * k, M[1] * 2 * k, M[2] * 2 * k); g.restore(); } const q = R * k, gr = g.createRadialGradient(px, py, 0, px, py, q); const f = v => `rgba(${a * 255 | 0},${b * 255 | 0},${d * 255 | 0},${v})`; gr.addColorStop(0, f(0.72)); gr.addColorStop(0.25, f(0.5)); gr.addColorStop(0.6, f(0.17)); gr.addColorStop(1, f(0)); g.fillStyle = gr; g.fillRect(px - q, py - q, q * 2, q * 2); }
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; U.uLamp.value = soNaPlaca(t); }

  meshes() {
    const FD = this.Q.detalhe || 330, poe = (g, mat) => { if (!g?.i.length) return; const m = new THREE.Mesh(g.build(), mat); m.receiveShadow = true; m.matrixAutoUpdate = false; this.scene.add(m); };
    // Muitos pedaços numa malha só (pedacos.js); s = 1 faz sombra só perto, 2 sempre
    const junta = (G, mat, s, o) => { G = G.filter(g => g.i.length); if (!G.length) return; const { geo, L } = reune(G); for (const p of L) p.s = s; const m = new Pedacos(geo, mat, L, o); this.scene.add(m); this.juntos.push(m); };
    // Por zonas de z × z pedaços, para a placa só guardar as paredes e os pormenores dos bairros por onde se passa
    const zonas = (M, z) => { const Z = new Map(); for (const [k, g] of M) { const q = Math.floor(Math.floor(k / 4096) / z) * 64 + Math.floor((k & 4095) / z); (Z.get(q) || Z.set(q, []).get(q)).push(g); } return Z.values(); };
    for (const G of zonas(this.fac, 4)) junta(G, this.M.facade, 2); for (const G of zonas(this.det, 2)) junta(G, this.M.facade, 1, { far: FD }); junta([...this.gnd.values()], this.M.ground, 0);
    this.M.uPano.value = panoTexture(); junta(this.reparte(this.panoGB, 160), this.M.pano, 0, { far: FD * 1.2 }); junta(this.reparte(this.signGB, 320), this.M.sign, 0, { far: FD * 2 }); poe(this.boardGB, this.M.board); if (this.letCv) junta(this.reparte(this.letGB, 320), this.letMat ||= this.M.letreiro(this.letCv), 0, { far: FD * 2 }); poe(this.neonGB, this.M.neon); if (this.ruaGB) junta(this.reparte(this.ruaGB, 320), this.M.letreiro(this.ruaCv), 0, { far: 120 }); this.fac = this.gnd = this.det = null;
    // Bandeira de Angola na Fortaleza, na Assembleia e no Palácio
    { const t = this.T.canvas(256, 170, (g, w, h) => { g.fillStyle = '#cc092f'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#0a0a0a'; g.fillRect(0, h / 2, w, h / 2); g.strokeStyle = g.fillStyle = '#ffcb00'; g.lineWidth = 7; const cx = w / 2, cy = h / 2; g.beginPath(); g.arc(cx, cy, 34, -1.35, 1.25); g.stroke(); for (let k = 0; k < 8; k++) { const a = -1.25 + k * 0.33; g.beginPath(); g.moveTo(cx + Math.cos(a - 0.08) * 36, cy + Math.sin(a - 0.08) * 36); g.lineTo(cx + Math.cos(a) * 45, cy + Math.sin(a) * 45); g.lineTo(cx + Math.cos(a + 0.08) * 36, cy + Math.sin(a + 0.08) * 36); g.fill(); } g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 34, cy + 8); g.quadraticCurveTo(cx - 4, cy + 8, cx + 28, cy + 36); g.stroke(); g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? 5 : 12.5; g.lineTo(cx - 2 + Math.cos(a) * q, cy - 14 + Math.sin(a) * q); } g.fill(); }); const g = new THREE.PlaneGeometry(4.8, 3.2, 14, 2); g.translate(2.4, 0, 0); const m = this.M.flag(t); for (const [x, y, z] of this.bandeiras) { const f = new THREE.Mesh(g, m); f.position.set(x, y, z); f.castShadow = true; f.rotation.y = -0.5; this.scene.add(f); (this.panos ||= []).push(f); } }
    if (this.farol) { const g = new THREE.CylinderGeometry(0.4, 14, 260, 16, 1, true); g.translate(0, -130, 0); g.rotateX(Math.PI / 2); const m = this.beam = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...SOMA, side: THREE.DoubleSide, uniforms: { k: U.uNight }, vertexShader: 'varying float d; void main(){ d=-position.z/260.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float d; uniform float k; void main(){ gl_FragColor=vec4(vec3(1.,.85,.6)*pow(max(1.-abs(d),0.),2.)*.22*k,1.); }' })); m.position.set(...this.farol); m.renderOrder = 55; this.scene.add(m); }
  }
  // Parte uma lista grande em pedaços por zona, para só desenhar o que está perto
  reparte(g, L) { const M = new Map(), E = g.size; for (let t = 0; t < g.i.length; t += 3) { const a = g.i[t], k = Math.floor((g.p[a * 3] - OX) / L) * 4096 + Math.floor((g.p[a * 3 + 2] - OZ) / L); let q = M.get(k); if (!q) M.set(k, q = { g: new GB(g.name, E), m: new Map() }); for (let v = 0; v < 3; v++) { const o = g.i[t + v]; let n = q.m.get(o); if (n === undefined) { n = q.g.p.length / 3; q.m.set(o, n); q.g.p.push(g.p[o * 3], g.p[o * 3 + 1], g.p[o * 3 + 2]); q.g.n.push(g.n[o * 3], g.n[o * 3 + 1], g.n[o * 3 + 2]); q.g.u.push(g.u[o * 2], g.u[o * 2 + 1]); q.g.c.push(g.c[o * 3], g.c[o * 3 + 1], g.c[o * 3 + 2]); if (g.name) for (let e = 0; e < E; e++) q.g.e.push(g.e[o * E + e]); } q.g.i.push(n); } } return [...M.values()].map(q => q.g); }

  async build(tick) {
    const crono = this.crono = {}, t = async (n, f) => { const a = performance.now(); await f(); crono[n] = Math.round(performance.now() - a); await tick(); }; let ar = performance.now(); const respira = () => performance.now() - ar > 40 ? tick().then(() => { ar = performance.now(); }) : null;
    await tick('A esculpir a costa e a Ilha…', 0.18); await t('terreno', () => this.terrain(tick)); await tick('A abrir ruas e avenidas…', 0.3); await t('ruas', () => this.roads()); await tick('A erguer a Baixa e os bairros…', 0.36); await t('quarteiroes', () => this.buildBlocks(respira)); await tick('A levantar casas até ao Cacuaco…', 0.45); await t('marcos', () => marcos(this, respira)); await t('beiras', () => beiras(this, respira)); await t('mobilia', () => this.streetFurniture());
    let u = performance.now(); for (const [k, o] of (await this.obras || []).entries()) { if (performance.now() - u > 60) { await tick(); u = performance.now(); } const r = this.r; this.r = rng(9000 + (o.semente ?? 20 + k)); try { o.constroi(this); } catch (e) { console.error('obra ' + o.nome, e); } this.r = r; } this.placas.push(...(this.tarde || [])); await tick('A plantar palmeiras e imbondeiros…', 0.52); await t('brio', () => brio(this)); await t('vegetacao', () => vegetacao(this)); await tick('A ligar os candeeiros…', 0.58); await t('luzes', () => this.lightMap()); await t('malhas', () => this.meshes()); await tick('A desenhar o mapa…', 0.62); await t('mapa', () => this.drawMap());
  }
  // Duas a três vezes por segundo decide o que se vê com pormenor, o que se vê ao longe e o que não se vê
  update(dt, cam) {
    if (this.beam) this.beam.rotation.y += dt * 0.55; this.plantas?.update(dt, cam); this._t = (this._t ?? 9) + dt; if (this._t < 0.3) return; this._t = 0; const c = cam.position, R = (this.Q.shadowR || 44) + 40;
    for (const m of this.juntos) m.perto(c, R); for (const f of this.panos || []) f.visible = f.position.distanceToSquared(c) < 125000; for (const m of this.longe) { const u = m.userData, s = m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere, d = Math.max(0, Math.hypot(s.center.x - c.x, s.center.y - c.y, s.center.z - c.z) - s.radius); m.visible = d < u.far && d >= (u.near || 0); if (u.sombra) m.castShadow = d < R; }
  }

  // Física estática
  physics(R, world, G) {
    const body = this.corpo = world.createRigidBody(R.RigidBodyDesc.fixed()), tag = this.tags = new Map(), add = (d, t) => { const c = world.createCollider(d.setCollisionGroups(G.STATIC).setFriction(0.8), body); tag.set(c.handle, t); return c; };
    const h = new Float32Array(this.H.length); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) h[i * (N + 1) + j] = this.H[j * (N + 1) + i]; add(R.ColliderDesc.heightfield(N, N, h, { x: LADO, y: 1, z: LADO }).setTranslation(OX + LADO / 2, 0, OZ + LADO / 2), 'terrain');
    for (const b of this.boxes) add(R.ColliderDesc.cuboid((b[3] - b[0]) / 2, (b[4] - b[1]) / 2, (b[5] - b[2]) / 2).setTranslation((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2), b[6]);
    for (const [x, z, w, d, y0, y1, yaw, t] of this.obbs) add(R.ColliderDesc.cuboid(w, (y1 - y0) / 2, d).setTranslation(x, (y0 + y1) / 2, z).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }), t);
    /* as últimas são as plantas, pela ordem de vegetacao.js: número da planta de cada colisor */ const P = this.planta = new Map(), pc = this.plCol = [], pi = this.plantaI ?? 1e9; this.cyls.forEach((c, i) => { const k = add(R.ColliderDesc.cylinder(c[4], c[3]).setTranslation(c[0], c[1], c[2]), 'pave'); if (i >= pi) { P.set(k.handle, i - pi); pc.push(k); } }); /* bancadas, passeios e rampas ficam guardados: quem procura chão livre (js/acontece/sitio.js) tem de os ver */ this.malhas = []; for (const t of this.trimesh) { const v = new Float32Array(t[0]), k = new Uint32Array(t[1]); add(R.ColliderDesc.trimesh(v, k), t[2]); if (t[2] === 'asphalt' || !k.length) continue; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < v.length; i += 3) { a = Math.min(a, v[i]); c = Math.max(c, v[i]); b = Math.min(b, v[i + 2]); d = Math.max(d, v[i + 2]); } this.malhas.push([a, b, c, d, v, k]); } this.trimesh = [];
  }

  // Mapa 2D (minimapa e mapa grande): mapK = píxeis por metro
  drawMap() { const S = this.mapSize = this.Q.mapa || 1920; this.mapK = S / LADO; this.map = folhaBase(this, S); }
}
const MF = new THREE.Matrix4();
