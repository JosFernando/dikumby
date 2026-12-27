// Onde se passa cada acontecimento. Uma grelha de um metro à volta do sítio marcado diz o que é parede, o que está ocupado e o que é estrada, e
// é dela que sai chão livre, plano e com caminho a direito até à rua: nada fica atrás de um muro. Só conta o desenho da cidade, nunca o que
// anda por lá, para dar o mesmo em todos os aparelhos.
import { SEA } from '../materials.js';

const { floor, ceil, hypot, abs, min, max, sin, cos, round, PI } = Math, PAREDE = 1, CHEIO = 2, RUA = 4, DEGRAU = 0.42;

export class Chao {
  constructor(c, x, z, raio) {
    this.c = c; const N = this.N = raio * 2 + 1, X = this.X = floor(x) - raio, Z = this.Z = floor(z) - raio; this.B = new Uint8Array(N * N); const toca = (a, b, r) => a > X - r && a < X + N + r && b > Z - r && b < Z + N + r;
    /* o que está em pé e não deixa passar, e os degraus baixos, onde se anda mas não se põe nada */ const conta = (a, b, y0, y1) => { const y = c.ground(a, b); return y1 < y + 0.06 || y0 > y + 3 ? 0 : y1 > y + 0.45 && y0 < y + 1.75 ? PAREDE | CHEIO : CHEIO; };
    for (const b of c.boxes) { if (b[3] < X - 1 || b[0] > X + N + 1 || b[5] < Z - 1 || b[2] > Z + N + 1) continue; const k = conta((b[0] + b[3]) / 2, (b[2] + b[5]) / 2, b[1], b[4]); if (k) this.caixa(b[0] - 0.5, b[2] - 0.5, b[3] + 0.5, b[5] + 0.5, k); }
    for (const b of c.obbs) if (toca(b[0], b[1], b[2] + b[3] + 1)) { const k = conta(b[0], b[1], b[4], b[5]); if (k) this.torta(b[0], b[1], b[2] + 0.5, b[3] + 0.5, b[6], k); }
    for (const q of c.cyls) if (toca(q[0], q[2], q[3] + 1)) { const k = conta(q[0], q[2], q[1] - q[4], q[1] + q[4]); if (k) this.disco(q[0], q[2], q[3] + 0.4, k); }
    for (const [a, b, d, e, v, I] of c.malhas || []) { if (d < X - 1 || a > X + N + 1 || e < Z - 1 || b > Z + N + 1) continue; for (let i = 0; i < I.length; i += 3) { const p = I[i] * 3, q = I[i + 1] * 3, r = I[i + 2] * 3, x = (v[p] + v[q] + v[r]) / 3, z = (v[p + 2] + v[q + 2] + v[r + 2]) / 3; if (!toca(x, z, 9)) continue; const k = conta(x, z, min(v[p + 1], v[q + 1], v[r + 1]), max(v[p + 1], v[q + 1], v[r + 1])); if (k) this.bico(v[p], v[p + 2], v[q], v[q + 2], v[r], v[r + 2], k); } }
    for (const p of c.props) if (toca(p[1], p[3], 1)) this.disco(p[1], p[3], 0.55, PAREDE | CHEIO); for (const L of [c.palms, c.trees, c.baobabs]) for (const p of L) if (toca(p[0], p[2], 1)) this.disco(p[0], p[2], 0.95, CHEIO);
    for (const v of c.vendors) if (toca(v[0], v[1], 2)) this.disco(v[0], v[1], 1.2, CHEIO); for (const p of c.parking) if (toca(p[0], p[2], 4)) this.disco(p[0], p[2], 2.7, CHEIO); for (const v of c.livre || []) if (toca(v[0], v[1], v[2] + 1)) this.disco(v[0], v[1], v[2], CHEIO); for (const v of c.stops || []) if (toca(v[0], v[1], 4)) this.disco(v[0], v[1], 2.6, CHEIO);
    for (const e of c.edges) for (let i = 1; i < e.pts.length; i++) { const a = e.pts[i - 1], b = e.pts[i], r = e.hw + 1; if (max(a[0], b[0]) < X - r || min(a[0], b[0]) > X + N + r || max(a[2], b[2]) < Z - r || min(a[2], b[2]) > Z + N + r) continue; this.troco(a[0], a[2], b[0], b[2], e.hw); } for (const q of Object.values(c.nos || {})) if (toca(q.x, q.z, q.R + 3)) { this.disco(q.x, q.z, q.R + 2.2, CHEIO); this.disco(q.x, q.z, q.R - 1, RUA); }
  }
  // As células que tocam em cada forma
  linhas(x0, z0, x1, z1, f) { const N = this.N, i0 = max(0, floor(x0 - this.X)), i1 = min(N - 1, floor(x1 - this.X)), j0 = max(0, floor(z0 - this.Z)), j1 = min(N - 1, floor(z1 - this.Z)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * N + i, this.X + i + 0.5, this.Z + j + 0.5); }
  caixa(x0, z0, x1, z1, k) { const B = this.B; this.linhas(x0, z0, x1, z1, q => { B[q] |= k; }); }
  torta(x, z, w, d, yaw, k) { const B = this.B, c = cos(yaw), s = sin(yaw), m = 0.5 * (abs(c) + abs(s)), R = abs(w * c) + abs(d * s), T = abs(w * s) + abs(d * c); this.linhas(x - R, z - T, x + R, z + T, (q, a, b) => { a -= x; b -= z; if (abs(a * c - b * s) < w + m && abs(a * s + b * c) < d + m) B[q] |= k; }); }
  disco(x, z, r, k) { const B = this.B; r += 0.5; this.linhas(x - r, z - r, x + r, z + r, (q, a, b) => { if (hypot(a - x, b - z) < r) B[q] |= k; }); }
  bico(ax, az, bx, bz, cx, cz, k) {
    const B = this.B, m = 0.8, L = [[ax, az, bx, bz], [bx, bz, cx, cz], [cx, cz, ax, az]]; this.linhas(min(ax, bx, cx) - m, min(az, bz, cz) - m, max(ax, bx, cx) + m, max(az, bz, cz) + m, (q, x, z) => {
      if ((B[q] & k) === k) return; let a = 0, b = 0, perto = false; for (const [x0, z0, x1, z1] of L) { const dx = x1 - x0, dz = z1 - z0, s = dx * (z - z0) - dz * (x - x0), l = dx * dx + dz * dz, t = l ? max(0, min(1, ((x - x0) * dx + (z - z0) * dz) / l)) : 0; if (s > 0) a++; else if (s < 0) b++; if (hypot(x - x0 - dx * t, z - z0 - dz * t) < m) perto = true; } if (perto || !a || !b) B[q] |= k;
    });
  }
  troco(ax, az, bx, bz, hw) { const B = this.B, dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, r = hw + 1.1; this.linhas(min(ax, bx) - r, min(az, bz) - r, max(ax, bx) + r, max(az, bz) + r, (q, x, z) => { const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l)), d = hypot(x - ax - dx * t, z - az - dz * t); if (d < r) B[q] |= d < hw - 0.4 ? RUA | CHEIO : CHEIO; }); }
  em(x, z) { const i = floor(x - this.X), j = floor(z - this.Z); return i < 0 || j < 0 || i >= this.N || j >= this.N ? PAREDE | CHEIO : this.B[j * this.N + i]; }

  // Chega-se cá a direito vindo da estrada, sem paredes nem degraus altos pelo caminho?
  daRua(x, z, longe = 46) {
    const c = this.c; for (let k = 0; k < 24; k++) { const a = k * PI / 12, dx = sin(a), dz = cos(a); let t = 0.7, q = 0; for (; t < longe && !(q = this.em(x + dx * t, z + dz * t) & (PAREDE | RUA)); t += 0.7); if (q !== RUA) continue; let y = c.ground(x, z), bem = true; for (let u = 0.6; u < t + 0.6 && bem; u += 0.6) { const h = c.ground(x + dx * u, z + dz * u); bem = abs(h - y) < DEGRAU && h > SEA + 0.35; y = h; } if (bem) return true; } return false;
  }
  // Procura em caracol a partir de (x, z) o primeiro ponto que serve
  caracol(x, z, longe, serve) { for (let r = 0; r <= longe; r += 1.5) for (let k = 0, n = max(1, round(r * 2.6)); k < n; k++) { const a = k / n * 6.2832 + r, o = serve(x + cos(a) * r, z + sin(a) * r); if (o) return o; } return null; }
  // Um ponto na rua onde pousar uma coisa pequena
  ponto(x, z, longe) {
    const c = this.c; return this.caracol(x, z, longe, (a, b) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (this.em(a + i, b + j) & CHEIO) return null; const y = c.ground(a, b); if (y < SEA + 0.6) return null; for (let k = 0; k < 6; k++) if (abs(c.ground(a + cos(k * 1.047) * 0.9, b + sin(k * 1.047) * 0.9) - y) > 0.25) return null; return this.daRua(a, b) ? { x: a, z: b, y } : null; });
  }
  // Um rectângulo livre e plano: de −w a w para os lados, de z0 a z1 para a frente. A frente fica virada para onde está o sítio marcado, e é
  // por aí que se entra
  terreiro(x, z, w, z0, z1, longe, desnivel = 0.22) {
    const N = this.N, B = this.B, c = this.c; let S = this.S; if (!S) { S = this.S = new Int32Array((N + 1) * (N + 1)); for (let j = 0; j < N; j++) for (let i = 0, s = 0; i < N; i++) { s += B[j * N + i] & CHEIO ? 1 : 0; S[(j + 1) * (N + 1) + i + 1] = S[j * (N + 1) + i + 1] + s; } }
    const vago = (x0, y0, x1, y1) => { const a = floor(x0 - this.X), b = floor(y0 - this.Z), e = ceil(x1 - this.X), d = ceil(y1 - this.Z); return a >= 0 && b >= 0 && e <= N && d <= N && !(S[d * (N + 1) + e] - S[b * (N + 1) + e] - S[d * (N + 1) + a] + S[b * (N + 1) + a]); };
    return this.caracol(x, z, longe, (a, b) => {
      const dx = x - a, dz = z - b, G = [[0, dz], [1, dx], [2, -dz], [3, -dx]].sort((p, q) => q[1] - p[1] || p[0] - q[0]); for (const [k] of G) {
        const s = [0, 1, 0, -1][k], o = [1, 0, -1, 0][k], P = (u, v) => [a + u * o + v * s, b - u * s + v * o], [ax, az] = P(-w, z0), [bx, bz] = P(w, z1); if (!vago(min(ax, bx), min(az, bz), max(ax, bx), max(az, bz))) continue;
        const y = c.ground(a, b); if (y < SEA + 0.6) return null; let bem = true; for (let i = -2; i <= 2 && bem; i++) for (let j = 0; j <= 4 && bem; j++) { const [u, v] = P(w * i / 2, z0 + (z1 - z0) * j / 4); bem = abs(c.ground(u, v) - y) < desnivel; } if (!bem) continue; const [u, v] = P(0, z1 - 0.6); if (this.daRua(u, v)) return { x: a, z: b, y, yaw: k > 2 ? -PI / 2 : k * PI / 2 };
      } return null;
    });
  }
}

// ---------- As balizas e a festa ----------
// O sítio depende só de onde foi marcado. A festa foge sempre do lugar das balizas: se houver as duas ao mesmo tempo, não ficam uma em cima da outra
export const LARGA = 5.2, FUNDO = [-4.7, 7.9]; const JA = new Map(), guarda = (k, f) => { if (!JA.has(k)) { if (JA.size > 40) JA.clear(); JA.set(k, f()); } return JA.get(k); }, chave = (t, x, z) => `${t}:${round(x)}:${round(z)}`;
// Tantas balizas lado a lado quantas couberem, até três
export const sitioBola = (c, x, z) => guarda(chave('b', x, z), () => { const C = new Chao(c, x, z, 104); for (const [n, longe, d] of [[3, 44, 0.2], [2, 58, 0.2], [1, 78, 0.22], [1, 92, 0.4]]) { const p = C.terreiro(x, z, n * LARGA / 2 + 0.95, ...FUNDO, longe, d); if (p) return { ...p, n }; } return null; });
export const sitioFesta = (c, x, z) => guarda(chave('f', x, z), () => { const C = new Chao(c, x, z, 104), b = sitioBola(c, x, z); if (b) { const s = sin(b.yaw), o = cos(b.yaw), m = (FUNDO[0] + FUNDO[1]) / 2; C.disco(b.x + s * m, b.z + o * m, b.n * LARGA / 2 + 6.5, CHEIO); } return C.terreiro(x, z, 3.8, -1.2, 9.8, 60, 0.2) || C.terreiro(x, z, 3.5, -1, 8.6, 92, 0.35) || b && { ...b, junto: true }; });
// As cenas de rua que calhem dentro do rectângulo arrumam-se, e não voltam enquanto isto se for repetindo. Quem lá estiver a meio de alguma coisa acaba-a
export function arreda(g, p, w, z0, z1) {
  const C = g.n.m.gente?.cenas; if (!C) return; const s = sin(p.yaw), o = cos(p.yaw), m = (z0 + z1) / 2, X = p.x + s * m, Z = p.z + o * m; for (const c of C.q.em(X, Z, 18)) { const [tw, td] = c.T.tam, x = c.x + c.s * td / 2 - X, z = c.z + c.c * td / 2 - Z, r = max(tw, td) / 2; if (abs(x * o - z * s) > w + r || abs(x * s + z * o) > (z1 - z0) / 2 + r) continue; c.partido = max(c.partido, g.time - 5); if (c.viva && !c.saindo && !c.ocupada) C.parte(c); }
}
