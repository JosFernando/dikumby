// Superfícies das carroçarias. O corpo é uma faixa que dá a volta ao carro (frente, canto, lado, canto, traseira) com
// vincos e juntas; por cima vão o capô, a mala e o habitáculo, com vidros a sério. Três níveis: 0 perto, 1 médio, 2 longe.
// Eixos: +z para a frente, +y para cima, +x para o lado esquerdo do carro (o do volante).
import { Tijolos } from '../tijolos.js';
import { clamp, lerp } from '../util.js';
import { uvc } from './atlas.js';

// Curva por pontos, sem ondas; um terceiro valor num ponto marca um vinco (a curva parte-se ali)
const troco = p => { const n = p.length, s = k => k < 0 || k >= n - 1 ? 0 : (p[k + 1][1] - p[k][1]) / (p[k + 1][0] - p[k][0] || 1e-6), T = p.map((_, k) => { const a = s(k - 1), b = s(k); return k === 0 ? b : k === n - 1 ? a : a * b <= 0 ? 0 : 2 * a * b / (a + b); }); return z => { if (z <= p[0][0]) return p[0][1]; if (z >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (z > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (z - p[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * T[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * T[i + 1]; }; };
export const curva = p => troco(p);
export const perfil = p => { const L = []; let a = 0; for (let i = 1; i < p.length; i++) if (p[i][2] || i === p.length - 1) { L.push([p[i][0], troco(p.slice(a, i + 1))]); a = i; } return t => { for (const [m, f] of L) if (t <= m) return f(t); return L[L.length - 1][1](t); }; };

// aMat: metal, rugosidade, tipo (0 cor do vértice, .5 com verniz, 1 tinta do carro, 2 desenho sobre a tinta, 3 desenho opaco, 4 desenho recortado, 5 segunda cor, 6 matrícula), luz
export const MT = { tinta: [0.35, 0.3, 1, 0], branco: [0.1, 0.32, 0.5, 0], faixa: [0.3, 0.3, 5, 0], preto: [0, 0.62, 0, 0], lustro: [0.1, 0.16, 0.5, 0], fosco: [0, 0.92, 0, 0], vidro: [0.55, 0.05, 0, 0], cromo: [1, 0.14, 0, 0], metal: [0.85, 0.45, 0, 0], pano: [0, 0.96, 0, 0], sobre: [0.35, 0.3, 2, 0], desenho: [0, 0.42, 3, 0], recorte: [0.1, 0.4, 4, 0], chapa: [0, 0.4, 6, 0], frase: [0.1, 0.4, 7, 0], destino: [0, 0.4, 8, 0], farol: [0.2, 0.08, 3, 8], tras: [0.2, 0.1, 3, 9], lateral: [0.2, 0.1, 3, 10], luz: k => [0.25, 0.1, 0, k] };
export const C = { p: [1, 1, 1], b: [0.018, 0.018, 0.02], b2: [0.045, 0.045, 0.048], w: [0.86, 0.85, 0.82], c: [0.78, 0.78, 0.8], v: [0.022, 0.028, 0.032], cz: [0.32, 0.33, 0.34], int: [0.05, 0.048, 0.046], bege: [0.3, 0.24, 0.17] };
const S3 = (a, b, c) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];   // produto externo
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], un = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const suave = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Caixa e esfera à volta dos vértices, com a mesma conta do three
const volta = P => { const a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity]; for (let k = 0; k < P.length; k++) { const j = k % 3; if (P[k] < a[j]) a[j] = P[k]; if (P[k] > b[j]) b[j] = P[k]; } const c = a.map((v, j) => (v + b[j]) * 0.5); let r = 0; for (let k = 0; k < P.length; k += 3) { const x = c[0] - P[k], y = c[1] - P[k + 1], z = c[2] - P[k + 2], d = x * x + y * y + z * z; if (d > r) r = d; } return { caixa: [a, b], esfera: [...c, Math.sqrt(r)] }; };
// Peças da chapa que podem ter cor própria. O número vai escrito nos vértices (obra.js) e a cor em uPec (materials.js)
export const PECAS = { capo: 1, mala: 2, pfe: 3, pfd: 4, pte: 5, ptd: 6, pcf: 7, pct: 8 };
// Malha com peças: cada troço de índices pertence a uma peça (porta, capô…) e pode ser vidro
export class Malha extends Tijolos {
  constructor() { super('aMat', 4); this.seg = []; this.no('corpo'); }
  no(peca, vidro = false) { const u = this.seg[this.seg.length - 1]; if (u && u.a === this.i.length) this.seg.pop(); this.seg.push({ peca, vidro, a: this.i.length }); return this; }
  tri(a, b, c) { const p = this.p, n = this.n, A = a * 3, B = b * 3, D = c * 3, x1 = p[B] - p[A], y1 = p[B + 1] - p[A + 1], z1 = p[B + 2] - p[A + 2], x2 = p[D] - p[A], y2 = p[D + 1] - p[A + 1], z2 = p[D + 2] - p[A + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; if (x * x + y * y + z * z < 2e-11) return; x * (n[A] + n[B] + n[D]) + y * (n[A + 1] + n[B + 1] + n[D + 1]) + z * (n[A + 2] + n[B + 2] + n[D + 2]) < 0 ? this.i.push(a, c, b) : this.i.push(a, b, c); }
  q4(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  // f(i, j) → [ponto, normal, u, v]
  grade(ni, nj, f, c, m) { const id = []; for (let i = 0; i <= ni; i++) { const r = []; for (let j = 0; j <= nj; j++) { const q = f(i, j); r.push(this.vert(q[0][0], q[0][1], q[0][2], q[1][0], q[1][1], q[1][2], q[2] ?? 0, q[3] ?? 0, typeof c === 'function' ? c(i, j) : c, m)); } id.push(r); } for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) this.q4(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]); }
  face(a, b, c, d, n, cor, m, uv) { const q = [a, b, c, d].map((p, k) => this.vert(p[0], p[1], p[2], n[0], n[1], n[2], uv ? uv[k][0] : 0, uv ? uv[k][1] : 0, cor, m)); this.q4(...q); }
  // Caixa com quinas chanfradas: b = chanfro
  bloco(x0, y0, z0, x1, y1, z1, cor, m, { b = 0, semBaixo = false, sx = 1, sz = 1 } = {}) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = (x, y) => cx + (x - cx) * (y > (y0 + y1) / 2 ? sx : 1), Z = (z, y) => cz + (z - cz) * (y > (y0 + y1) / 2 ? sz : 1), P = (x, y, z) => [X(x, y), y, Z(z, y)];
    for (const s of [1, -1]) { const x = s > 0 ? x1 : x0, z = s > 0 ? z1 : z0; this.face(P(x, y0 + b, z0 + b), P(x, y0 + b, z1 - b), P(x, y1 - b, z1 - b), P(x, y1 - b, z0 + b), [s, 0, 0], cor, m); this.face(P(x0 + b, y0 + b, z), P(x1 - b, y0 + b, z), P(x1 - b, y1 - b, z), P(x0 + b, y1 - b, z), [0, 0, s], cor, m); }
    this.face(P(x0 + b, y1, z0 + b), P(x1 - b, y1, z0 + b), P(x1 - b, y1, z1 - b), P(x0 + b, y1, z1 - b), [0, 1, 0], cor, m); if (!semBaixo) this.face(P(x0 + b, y0, z0 + b), P(x1 - b, y0, z0 + b), P(x1 - b, y0, z1 - b), P(x0 + b, y0, z1 - b), [0, -1, 0], cor, m);
    if (b) { const r = 0.7071; for (const s of [1, -1]) { const x = s > 0 ? x1 : x0; for (const t of [1, -1]) { const z = t > 0 ? z1 : z0; this.face(P(x, y0 + b, z - t * b), P(x, y1 - b, z - t * b), P(x - s * b, y1 - b, z), P(x - s * b, y0 + b, z), [s * r, 0, t * r], cor, m); } this.face(P(x, y1 - b, z0 + b), P(x, y1 - b, z1 - b), P(x - s * b, y1, z1 - b), P(x - s * b, y1, z0 + b), [s * r, r, 0], cor, m); } for (const t of [1, -1]) { const z = t > 0 ? z1 : z0; this.face(P(x0 + b, y1 - b, z), P(x1 - b, y1 - b, z), P(x1 - b, y1, z - t * b), P(x0 + b, y1, z - t * b), [0, r, t * r], cor, m); } }
  }
  // Disco virado para um lado (nx, ny, nz são um eixo do carro)
  disco(x, y, z, eixo, s, r, n, cor, m, cel) { const o = [0, 0, 0]; o[eixo] = s; const a = (eixo + 1) % 3, b = (eixo + 2) % 3, id = []; const cen = this.vert(x, y, z, ...o, ...(cel ? uvc(cel, 0.5, 0.5) : [0, 0]), cor, m); for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2, p = [x, y, z]; p[a] += Math.cos(t) * r; p[b] += Math.sin(t) * r; const uv = cel ? uvc(cel, 0.5 + (eixo === 2 ? p[0] - x : p[2] - z) / r * 0.49, 0.5 + (p[1] - y) / r * 0.49) : [0, 0]; id.push(this.vert(...p, ...o, ...uv, cor, m)); } for (let k = 0; k < n; k++) this.tri(cen, id[k], id[k + 1]); }
  // Quadrado com desenho da folha, virado para n. a: canto de baixo à esquerda de quem olha; d: deslocação para a direita; h: para cima
  letreiro(cel, a, d, h, n, m = MT.recorte, cor = C.w) { const p = [a, [a[0] + d[0], a[1] + d[1], a[2] + d[2]], [a[0] + d[0] + h[0], a[1] + d[1] + h[1], a[2] + d[2] + h[2]], [a[0] + h[0], a[1] + h[1], a[2] + h[2]]]; this.face(...p, n, cor, m, m[2] >= 6 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [uvc(cel, 0, 0), uvc(cel, 1, 0), uvc(cel, 1, 1), uvc(cel, 0, 1)]); }
  // Devolve os números prontos, com os índices arrumados por peça: { p, n, u, c, e, i, pecas: { nome: [início, quantos] }, vidros: … }. Quem lhes dá corpo é carbody.js
  fecha() { const L = this.seg, ant = this.i, op = new Map(), vi = new Map(); L.forEach((s, k) => { const b = k + 1 < L.length ? L[k + 1].a : ant.length; if (b <= s.a) return; const M = s.vidro ? vi : op; let q = M.get(s.peca); if (!q) M.set(s.peca, q = []); for (let i = s.a; i < b; i++) q.push(ant[i]); }); const I = [], pecas = {}, vidros = {}; for (const [M, O] of [[op, pecas], [vi, vidros]]) for (const [n, q] of M) { O[n] = [I.length, q.length]; for (const i of q) I.push(i); } let nOp = 0; for (const n in pecas) nOp += pecas[n][1]; const f = a => new Float32Array(a), P = f(this.p); return { p: P, n: f(this.n), u: f(this.u), c: f(this.c), e: f(this.e), i: this.count < 65536 ? new Uint16Array(I) : new Uint32Array(I), pecas, vidros, nOp, total: I.length, ...volta(P) }; }
}

// ---------- Estilos: recuo do lado, da frente e da traseira conforme a altura (0 em baixo, 1 na linha de cintura) ----------
// t: linhas de cada nível; pc: até onde sobe o pára-choques; pp: onde começa a porta
export const ESTILOS = {
  macio: { lado: [[0, 0.075], [0.07, 0.03], [0.2, 0.018], [0.42, 0.002], [0.6, 0], [0.8, 0.014], [0.93, 0.04], [1, 0.078]], frente: [[0, 0.11], [0.08, 0.035], [0.2, 0.006], [0.42, 0], [0.62, 0.025], [0.8, 0.085], [1, 0.2]], tras: [[0, 0.1], [0.1, 0.03], [0.25, 0], [0.5, 0], [0.62, 0.03, 1], [0.85, 0.045], [1, 0.1]], t: [[0, 0.08, 0.2, 0.42, 0.62, 0.8, 0.93, 1], [0, 0.2, 0.62, 0.93, 1], [0, 0.6, 1]], pc: 0.62, pp: 0.2 },
  vincado: { lado: [[0, 0.07], [0.07, 0.03], [0.2, 0.034], [0.42, 0.022], [0.68, 0, 1], [0.84, 0.026], [0.95, 0.05], [1, 0.08]], frente: [[0, 0.09], [0.08, 0.025], [0.2, 0], [0.42, 0.006], [0.62, 0.03], [0.84, 0.09], [1, 0.19]], tras: [[0, 0.09], [0.1, 0.02], [0.25, 0], [0.55, 0.006], [0.68, 0.05, 1], [0.9, 0.055], [1, 0.1]], t: [[0, 0.08, 0.2, 0.42, 0.55, 0.68, 0.84, 0.95, 1], [0, 0.2, 0.68, 0.95, 1], [0, 0.68, 1]], pc: 0.55, pp: 0.2 },
  musculo: { lado: [[0, 0.06], [0.08, 0.02], [0.22, 0.045], [0.45, 0.05], [0.7, 0.012, 1], [0.86, 0.02], [0.95, 0.05], [1, 0.1]], frente: [[0, 0.05], [0.08, 0], [0.2, 0.02], [0.45, 0.06], [0.7, 0.17], [0.86, 0.29], [1, 0.42]], tras: [[0, 0.12], [0.1, 0.05], [0.25, 0.02], [0.45, 0], [0.7, 0.02, 1], [0.86, 0.09], [1, 0.12]], t: [[0, 0.08, 0.22, 0.45, 0.58, 0.7, 0.86, 0.95, 1], [0, 0.22, 0.7, 0.95, 1], [0, 0.6, 1]], pc: 0.58, pp: 0.22 },
  quadrado: { lado: [[0, 0.05], [0.05, 0.02], [0.2, 0.008], [0.5, 0], [0.62, 0, 1], [0.66, 0.012], [0.92, 0.016], [1, 0.05]], frente: [[0, 0.05], [0.06, 0.012], [0.2, 0], [0.42, 0], [0.5, 0.012], [0.9, 0.022], [1, 0.07]], tras: [[0, 0.05], [0.08, 0.012], [0.22, 0], [0.42, 0], [0.5, 0.012], [0.92, 0.02], [1, 0.05]], t: [[0, 0.06, 0.2, 0.42, 0.62, 0.66, 0.92, 1], [0, 0.2, 0.62, 0.92, 1], [0, 0.62, 1]], pc: 0.42, pp: 0.2 },
  classico: { lado: [[0, 0.06], [0.06, 0.02], [0.2, 0.012], [0.46, 0.004], [0.66, 0, 1], [0.7, 0.012], [0.92, 0.03], [1, 0.06]], frente: [[0, 0.1], [0.08, 0.05], [0.2, 0.03], [0.4, 0.02], [0.66, 0.008], [0.9, 0.012], [1, 0.06]], tras: [[0, 0.09], [0.08, 0.05], [0.2, 0.03], [0.4, 0.02], [0.66, 0.01], [0.9, 0.02], [1, 0.07]], t: [[0, 0.06, 0.2, 0.46, 0.66, 0.7, 0.92, 1], [0, 0.2, 0.66, 0.92, 1], [0, 0.66, 1]], pc: 0.2, pp: 0.2 },
  jipe: { lado: [[0, 0.06], [0.08, 0.02], [0.24, 0.01], [0.5, 0.004], [0.7, 0, 1], [0.82, 0.018], [0.94, 0.036], [1, 0.07]], frente: [[0, 0.12], [0.1, 0.03], [0.24, 0], [0.45, 0], [0.55, 0.018], [0.82, 0.04], [0.94, 0.06], [1, 0.12]], tras: [[0, 0.12], [0.1, 0.03], [0.24, 0], [0.45, 0], [0.55, 0.03, 1], [0.86, 0.04], [1, 0.06]], t: [[0, 0.1, 0.24, 0.45, 0.55, 0.7, 0.82, 0.94, 1], [0, 0.24, 0.7, 0.94, 1], [0, 0.7, 1]], pc: 0.55, pp: 0.24 },
  caixa: { lado: [[0, 0.05], [0.06, 0.012], [0.22, 0.004], [0.5, 0], [0.7, 0.002, 1], [0.76, 0.008], [0.92, 0.012], [1, 0.022]], frente: [[0, 0.08], [0.06, 0.02], [0.2, 0], [0.4, 0.004], [0.6, 0.02], [0.8, 0.05], [1, 0.11]], tras: [[0, 0.05], [0.08, 0.01], [0.24, 0], [0.4, 0], [0.45, 0.012], [0.9, 0.018], [1, 0.022]], t: [[0, 0.07, 0.22, 0.4, 0.55, 0.7, 0.76, 0.92, 1], [0, 0.22, 0.7, 0.92, 1], [0, 0.7, 1]], pc: 0.4, pp: 0.22 },
};

// ---------- O corpo ----------
export class Forma {
  constructor(g, S, nv) {
    this.g = g; this.S = S; this.nv = nv; const E = this.E = { ...ESTILOS[S.est || 'macio'], ...S.E }; this.T = nv === 0 && S.t0 || E.t[nv];
    this.z1 = S.z1 ?? S.L / 2; this.z0 = S.z0 ?? -S.L / 2; this.W2 = S.W / 2; this.ra = S.R + S.arch; this.eix = S.eixos || [S.zf, S.zr]; this.deck = curva(S.deck); this.roof = S.roof && !S.aberto && curva(S.roof);
    this.fS = perfil(E.lado); this.fF = perfil(E.frente); this.fB = perfil(E.tras); this.vinco = new Set(E.lado.filter(p => p[2]).map(p => p[0])); const kf = S.kf ?? 1, kt = S.kt ?? 1; this.KF = t => this.fF(t) * kf; this.KB = t => this.fB(t) * kt;
    const cf = this.cf = S.cf || [0.36, 0.42, 1, 0.08], ct = this.ct = S.ct || [0.3, 0.34, 1, 0.06]; const z1m = this.z1 - this.KF(1) - 0.04, z0m = this.z0 + this.KB(1) + 0.04, tem = this.eix.some(a => a > this.z0 && a < this.z1), ef = Math.max(...this.eix.filter(a => a < this.z1)), er = Math.min(...this.eix.filter(a => a > this.z0));
    this.zsF = Math.min(z1m, Math.max(this.z1 - cf[1], tem ? ef + this.ra + 0.02 : -99)); this.zsR = Math.max(z0m, Math.min(this.z0 + ct[1], tem ? er - this.ra - 0.02 : 99));
    this.pf = S.pf || [0.1, 3]; this.pt = S.pt || [0.07, 3]; this.zm = S.zm ?? 0; this._topo = new Map();
  }
  // Meia largura da planta, antes dos recuos
  wp(z) { const f = z > this.zm ? (z - this.zm) / (this.z1 - this.zm) : (this.zm - z) / (this.zm - this.z0), [k, p] = z > this.zm ? this.pf : this.pt; return this.W2 * (1 - k * Math.pow(clamp(f, 0, 1.15), p)) - (this.S.cintura || 0) * Math.exp(-Math.pow((z - this.zm - 0.1) / 0.75, 2)); }
  // x do lado à altura t; os guarda-lamas alargam à volta das rodas
  lx(z, t) { let d = 9; for (const a of this.eix) d = Math.min(d, Math.abs(z - a)); return this.wp(z) - this.fS(t) + (this.S.flare ?? 0.02) * Math.exp(-Math.pow(d / (this.ra * 1.1), 4)) * (1 - suave(0.62, 1, t)); }
  // Ponto da planta: u de 0 a 1 frente, 1 a 2 canto, 2 a 3 lado, 3 a 4 canto de trás, 4 a 5 traseira
  plano(u, t) {
    if (u >= 2 && u <= 3) { const z = lerp(this.zsF, this.zsR, u - 2); return [this.lx(z, t), z]; }
    const fr = u < 2, k = fr ? u : 5 - u, zs = fr ? this.zsF : this.zsR, K = fr ? this.cf : this.ct, dir = fr ? 1 : -1, ze = fr ? this.z1 - this.KF(t) : this.z0 + this.KB(t), w = this.lx(zs, t), xc = w * (1 - K[0]), bow = K[3]; if (k <= 1) return [k * xc, ze - dir * bow * k * k]; const q = k - 1, za = ze - dir * bow, zC = za - dir * (2 * bow / xc) * (w - xc), a = (1 - q) * (1 - q), b = 2 * K[2] * q * (1 - q), c = q * q, d = a + b + c; return [(a * xc + b * w + c * w) / d, (a * za + b * zC + c * zs) / d];
  }
  topo(u) { const k = Math.round(u * 1e4); let y = this._topo.get(k); if (y === undefined) this._topo.set(k, y = this.deck(this.plano(u, 1)[1]) + (this.S.topoF && u < 2 ? this.S.topoF * (1 - clamp(u - 1, 0, 1)) : 0)); return y; }
  baixo(u) { const S = this.S; return u < 2 ? lerp(S.bf ?? S.sill - 0.01, S.sill, suave(0.6, 2, u)) : u > 3 ? lerp(S.sill, S.bt ?? S.sill + 0.03, suave(3, 4.4, u)) : S.sill; }
  em(u, t) { const [x, z] = this.plano(u, t), b = this.baixo(u); return [x, b + (this.topo(u) - b) * t, z]; }
  tDeY(u, y) { const b = this.baixo(u); return clamp((y - b) / (this.topo(u) - b), 0, 1); }
  // Normal para fora; lado: -1 vista por baixo de um vinco, 1 por cima
  nor(u, t, lado = 0) { const e = 0.006, h = 0.012, a = this.em(Math.max(0, u - h), t), b = this.em(Math.min(5, u + h), t); let du = sub(b, a); if (u < h) du = [1, 0, 0]; else if (u > 5 - h) du = [-1, 0, 0]; const t0 = lado > 0 ? t : Math.max(0, t - e), t1 = lado < 0 ? t : Math.min(1, t + e), dt = sub(this.em(u, t1), this.em(u, t0)); return un(S3(du, dt)); }
  arco(z) { if (this.nv > 1) return -9; for (const a of this.eix) { const d = Math.abs(z - a); if (d < this.ra - 1e-5) return Math.max(this.S.sill, this.S.R + Math.sqrt(this.ra * this.ra - d * d)); } return -9; }
  uDeZ(z) { return 2 + (this.zsF - z) / (this.zsF - this.zsR); }
  uDeX(x, t, tras = false) { let a = 0, b = 2; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; this.plano(tras ? 5 - m : m, t)[0] < x ? a = m : b = m; } return tras ? 5 - a : a; }

  // Colunas à volta de meia carroçaria. juntas: posições z que têm de cair numa coluna
  colunas(juntas) {
    const nv = this.nv, nF = [4, 2, 1][nv], nC = [4, 2, 1][nv], nA = [10, 6, 0][nv], ra = this.ra, L = []; for (let i = 0; i < nF; i++) L.push({ u: i / nF }); for (let i = 0; i < nC; i++) L.push({ u: 1 + i / nC });
    let Z = [{ z: this.zsF }, { z: this.zsR }]; if (nv < 2) for (const a of this.eix) { if (a > this.zsF || a < this.zsR) continue; Z.push({ z: a + ra, o: 0 }, { z: a + ra, o: 1, d: 1 }); for (let k = 1; k < nA; k++) Z.push({ z: a + ra * Math.cos(k / nA * Math.PI), d: 1 }); Z.push({ z: a - ra, o: 0, d: 1 }, { z: a - ra, o: 1 }); } else for (const a of this.eix) if (a < this.zsF && a > this.zsR) Z.push({ z: a });
    for (const z of juntas) { if (z > this.zsF - 0.01 || z < this.zsR + 0.01) continue; Z = Z.filter(q => q.o !== undefined || Math.abs(q.z - z) > 0.03 || q.j); if (Z.some(q => Math.abs(q.z - z) < 0.004)) continue; Z.push({ z, j: 1, d: this.arco(z) > -1 }); }
    Z.sort((a, b) => b.z - a.z || (a.o || 0) - (b.o || 0)); const gap = [0.3, 0.8, 9][nv], O = []; Z.forEach((q, i) => { O.push(q); const n = Z[i + 1]; if (n && q.z - n.z > gap) { const k = Math.ceil((q.z - n.z) / gap); for (let m = 1; m < k; m++) O.push({ z: lerp(q.z, n.z, m / k), d: q.d && n.d }); } });
    for (const q of O) L.push({ u: this.uDeZ(q.z), z: q.z, a: q.d ? (this.arco(q.z) < 0 ? Math.max(this.S.sill, this.S.R) : this.arco(q.z)) : -9 }); for (let i = 1; i <= nC; i++) L.push({ u: 3 + i / nC }); for (let i = 1; i <= nF; i++) L.push({ u: 4 + i / nF }); return L;
  }
}
export { S3, sub, un, suave };
