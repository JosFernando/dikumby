// A blindagem à vista. 1: chapa aparafusada nas portas; 2: mais o capô; 3: mais quebra-mato, traseira e saias das rodas; 4: mais grades nos vidros e faróis no tecto.
// As chapas tiram a forma da própria carroçaria: servem em qualquer carro e abrem com as portas. Só se carrega este ficheiro quando há um carro blindado por perto.
import * as THREE from 'three';
import { carGeo, temGeo } from '../carbody.js';
import { GB } from '../geo.js';
const ACO = [0.115, 0.12, 0.128], ACO2 = [0.07, 0.073, 0.078], PARAF = [0.3, 0.31, 0.32], FERRO = [0.022, 0.023, 0.025], LUZ = [0.95, 0.92, 0.8], un = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };

// Mapa de alturas de uma peça: para cada ponto (a, b), o mais que ela sai na direcção k * eixo c
class Alto {
  constructor(b, nomes, a, bb, c, k, nx, ny, so) {
    const P = b.attributes.position.array, I = b.index.array, U = b.userData; this.nx = nx; this.ny = ny; const lo = this.lo = [9, 9], hi = this.hi = [-9, -9], F = nomes.map(n => U.pecas[n] || U.vidros[n]).filter(Boolean), T = [];
    for (const [i0, q] of F) for (let i = i0; i < i0 + q; i += 3) { const v = [0, 1, 2].map(j => { const o = I[i + j] * 3; return [P[o + a], P[o + bb], P[o + c] * k]; }); if (so && !v.every(so)) continue; T.push(v); for (const p of v) for (const e of [0, 1]) { lo[e] = Math.min(lo[e], p[e]); hi[e] = Math.max(hi[e], p[e]); } }
    this.ok = T.length > 0; const H = this.h = new Float32Array(nx * ny).fill(-99), dx = (hi[0] - lo[0]) / (nx - 1) || 1, dy = (hi[1] - lo[1]) / (ny - 1) || 1; this.d = [dx, dy];
    for (const [A, B, C] of T) { const x0 = Math.max(0, Math.ceil((Math.min(A[0], B[0], C[0]) - lo[0]) / dx - 1e-6)), x1 = Math.min(nx - 1, Math.floor((Math.max(A[0], B[0], C[0]) - lo[0]) / dx + 1e-6)), y0 = Math.max(0, Math.ceil((Math.min(A[1], B[1], C[1]) - lo[1]) / dy - 1e-6)), y1 = Math.min(ny - 1, Math.floor((Math.max(A[1], B[1], C[1]) - lo[1]) / dy + 1e-6)), D = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(D) < 1e-9) continue;
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const X = lo[0] + x * dx, Y = lo[1] + y * dy, u = ((B[1] - C[1]) * (X - C[0]) + (C[0] - B[0]) * (Y - C[1])) / D, v = ((C[1] - A[1]) * (X - C[0]) + (A[0] - C[0]) * (Y - C[1])) / D, w = 1 - u - v; if (u < -0.01 || v < -0.01 || w < -0.01) continue; const h = u * A[2] + v * B[2] + w * C[2], i = x * ny + y; if (h > H[i]) H[i] = h; } }
  }
  // O mais alto à volta de (x, y); -99 se ali não há peça
  em(x, y, r = 0.05) { let m = -99; const X = (x - this.lo[0]) / this.d[0], Y = (y - this.lo[1]) / this.d[1], q = Math.ceil(r / this.d[0]), p = Math.ceil(r / this.d[1]), i0 = Math.round(X), j0 = Math.round(Y); if (i0 < 0 || j0 < 0 || i0 >= this.nx || j0 >= this.ny || this.h[i0 * this.ny + j0] < -50) return -99; for (let i = Math.max(0, i0 - q); i <= Math.min(this.nx - 1, i0 + q); i++) for (let j = Math.max(0, j0 - p); j <= Math.min(this.ny - 1, j0 + p); j++) m = Math.max(m, this.h[i * this.ny + j]); return m; }
}

// Chapa em facetas assente num mapa: põe pontos (x, y, altura + folga) no espaço do carro com f, e fecha as beiras com a grossura
function chapa(g, A, X, Y, f, dir, { off = 0.012, gr = 0.014, cor = ACO, furos = true } = {}) {
  const n = X.length - 1, m = Y.length - 1, H = X.map(x => Y.map(y => A.em(x, y))), tem = (i, j) => i >= 0 && j >= 0 && i < n && j < m && H[i][j] > -50 && H[i + 1][j] > -50 && H[i][j + 1] > -50 && H[i + 1][j + 1] > -50, p = (i, j, k = 0) => f(X[i], Y[j], H[i][j] + off + (k ? 0 : gr)), UV = [[0, 0], [1, 0], [1, 1], [0, 1]]; let ha = 0;
  const face = (a, b, c, d, cl, fora) => { const s = (u, v) => u.map((q, i) => q - v[i]), u = s(b, a), v = s(d, a); let N = un([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); if (N[0] * fora[0] + N[1] * fora[1] + N[2] * fora[2] < 0) g.quad(a, d, c, b, N.map(q => -q), UV, cl); else g.quad(a, b, c, d, N, UV, cl); };
  const meio = (a, b) => a.map((q, i) => q - b[i]);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { if (!tem(i, j)) continue; ha++; const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1), M = a.map((q, k) => (q + b[k] + c[k] + d[k]) / 4), t = (i + j) % 2 ? 1 : 0.93; face(a, b, c, d, cor.map(q => q * t), dir); for (const [ii, jj, q, w, q1, w1] of [[i - 1, j, a, d, p(i, j, 1), p(i, j + 1, 1)], [i + 1, j, b, c, p(i + 1, j, 1), p(i + 1, j + 1, 1)], [i, j - 1, a, b, p(i, j, 1), p(i + 1, j, 1)], [i, j + 1, d, c, p(i, j + 1, 1), p(i + 1, j + 1, 1)]]) if (!tem(ii, jj)) face(q, w, w1, q1, ACO2, meio(q.map((z, k) => (z + w[k]) / 2), M)); }
  if (furos) for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { if (H[i][j] < -50 || !(tem(i, j) || tem(i - 1, j) || tem(i, j - 1) || tem(i - 1, j - 1)) || (i > 0 && i < n && j > 0 && j < m)) continue; const x = X[i] + (i === 0 ? 0.03 : i === n ? -0.03 : 0), y = Y[j] + (j === 0 ? 0.03 : j === m ? -0.03 : 0), c = f(x, y, H[i][j] + off + gr + 0.002); g.cbox(...c, ...dir.map(q => q ? 0.008 : 0.02), PARAF); }
  return ha;
}
const entre = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

const FEITAS = new Map();
function pecas(tipo, S, nivel, rodas) {
  const ch = tipo + nivel; let R = FEITAS.get(ch); if (R) return R; const b = carGeo(tipo, 0), U = b.userData, C = U.pecas, L2 = S.L / 2, W2 = S.W / 2, O = {}, em = n => O[n] || (O[n] = new GB()); R = new Map(); const E = new Map(), alto = (...a) => { const k = a.slice(0, 5).join(); let q = E.get(k); if (!q) E.set(k, q = new Alto(b, ...a)); return q; };
  // Portas: chapa entre a soleira e a janela. Nível 4: ripas de ferro à frente do vidro
  for (const s of [1, -1]) for (const k of ['pf', 'pt']) {
    const nome = k + (s > 0 ? 'e' : 'd'); if (!C[nome]) continue; const A = alto([nome], 2, 1, 0, s, 48, 40), f = (z, y, x) => [s * x, y, z]; if (!A.ok) continue; const z0 = A.lo[0] + 0.05, z1 = A.hi[0] - 0.05, y0 = A.lo[1] + 0.05, y1 = Math.min(A.hi[1] - 0.17, y0 + 0.62); if (z1 - z0 > 0.25 && y1 - y0 > 0.12) chapa(em(nome), A, entre(z0, z1, 4), entre(y0, y1, 3), f, [s, 0, 0]);
    const vd = 'v_' + k[1] + nome[2]; if (nivel > 3 && U.vidros[vd]) { const V = alto([vd], 2, 1, 0, s, 40, 24), g = em(nome); if (V.ok) for (const q of [0.24, 0.5, 0.76]) { const y = V.lo[1] + (V.hi[1] - V.lo[1]) * q, P = []; for (const z of entre(V.lo[0], V.hi[0], 14)) { const x = V.em(z, y, 0.03); if (x > -50) P.push([s * (x + 0.024), y, z]); } if (P.length > 2) g.tube([P[0], P[P.length >> 1], P[P.length - 1]], 0.011, 4, FERRO); } }
  }
  // Capô: chapa ao meio com três respiros
  if (nivel > 1 && C.capo) { const A = alto(['capo'], 0, 2, 1, 1, 48, 40), f = (x, z, y) => [x, y, z], w = Math.min(0.46, A.hi[0] - 0.12), z0 = A.lo[1] + 0.2, z1 = A.hi[1] - 0.12; if (A.ok && z1 - z0 > 0.25) { const g = em('capo'); chapa(g, A, entre(-w, w, 4), entre(z0, z1, 4), f, [0, 1, 0]); for (let k = -1; k <= 1; k++) { const z = (z0 + z1) / 2 + k * 0.13, y = A.em(0, z, 0.1); if (y > -50) g.cbox(0, y + 0.036, z, w * 0.9, 0.022, 0.05, ACO2); } } }
  if (nivel > 2) {
    // Quebra-mato: dois montantes, arco e chapa por baixo. Fica preso ao pára-choques e cai com ele
    const so = p => p[2] > 0, F = alto(['pcf', 'corpo', 'capo'], 0, 1, 2, 1, 56, 48, p => p[2] > L2 * 0.55), frente = (x, y, r = 0.1) => F.em(x, y, r); let top = 0.62; for (let y = 0.5; y < 1.3; y += 0.03) if (frente(0, y, 0.03) > F.em(0, 0.5, 0.2) - 0.22) top = y; top = Math.min(1.22, Math.max(0.66, top)) + 0.02; const y0 = Math.max(S.sill ? S.sill + 0.05 : 0.28, 0.27), g = em(C.pcf ? 'pcf' : 'corpo'), w = W2 * 0.66, zm = Math.max(...entre(y0, top, 6).map(y => Math.max(frente(0, y, 0.12), frente(w * 0.5, y, 0.12)))) + 0.075; if (zm > 0) {
      g.tube([[-w * 1.02, y0 + 0.06, zm - 0.17], [-w, y0 + 0.16, zm - 0.03], [-w * 0.95, top - 0.1, zm], [-w * 0.8, top, zm], [w * 0.8, top, zm], [w * 0.95, top - 0.1, zm], [w, y0 + 0.16, zm - 0.03], [w * 1.02, y0 + 0.06, zm - 0.17]], 0.034, 7, FERRO); for (const s of [1, -1]) { g.box(s * w * 0.36 - 0.02, y0 - 0.02, zm - 0.12, s * w * 0.36 + 0.02, top + 0.01, zm + 0.012, ACO2, null, true); g.lathe && g.sphere(s * w * 0.62, top + 0.075, zm - 0.01, 0.062, 0.062, 0.034, FERRO, null, 12, 8); g.sphere(s * w * 0.62, top + 0.075, zm + 0.012, 0.05, 0.05, 0.02, LUZ, null, 12, 8); g.tube([[s * w * 0.62, top, zm], [s * w * 0.62, top + 0.03, zm]], 0.014, 5, FERRO); }
      for (const q of [0.36, 0.68]) g.tube([[-w * 0.98, y0 + (top - y0) * q, zm], [w * 0.98, y0 + (top - y0) * q, zm]], 0.022, 6, FERRO); const N = un([0, -0.45, 1]); g.quad([-w * 0.82, y0 - 0.06, zm - 0.12], [w * 0.82, y0 - 0.06, zm - 0.12], [w * 0.82, y0 + 0.14, zm - 0.015], [-w * 0.82, y0 + 0.14, zm - 0.015], N, [[0, 0], [1, 0], [1, 1], [0, 1]], ACO); }
    // Atrás: barra e chapa ao longo do pára-choques
    const T = alto(['pct', 'corpo', 'mala'], 0, 1, 2, -1, 56, 48, p => p[2] > L2 * 0.55), gt = em(C.pct ? 'pct' : 'corpo'), yb = y0 + 0.2, zt = Math.max(T.em(0, yb, 0.14), T.em(w * 0.6, yb, 0.14)); if (zt > 0) { gt.box(-w, yb - 0.075, -zt - 0.05, w, yb + 0.075, -zt - 0.012, ACO, null, true); for (const x of entre(-w + 0.06, w - 0.06, 5)) gt.cbox(x, yb, -zt - 0.053, 0.022, 0.022, 0.008, PARAF); }
    // Saias: meia chapa por cima dos pneus de trás
    const gc = em('corpo'); for (const [x, z, r] of rodas) { const s = Math.sign(x), X = W2 + 0.014, n = 8, UV = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (let i = 0; i < n; i++) { const a = -0.92 + 1.84 * i / n, c = -0.92 + 1.84 * (i + 1) / n, h = q => r + (r + 0.03) * Math.cos(q * 0.98), l = r + 0.02, A0 = [s * X, r + 0.02, z + a * l], B0 = [s * X, r + 0.02, z + c * l], C0 = [s * X, Math.max(r + 0.03, h(c * 1.35)), z + c * l], D0 = [s * X, Math.max(r + 0.03, h(a * 1.35)), z + a * l]; g.quad.call(gc, ...(s > 0 ? [B0, A0, D0, C0] : [A0, B0, C0, D0]), [s, 0, 0], UV, ACO); } gc.cbox(s * (X - 0.004), r + 0.02, z, 0.014, 0.03, (r + 0.02) * 1.86, ACO2); for (const q of [-0.6, 0, 0.6]) gc.cbox(s * (X + 0.004), r + 0.1, z + q * r, 0.008, 0.022, 0.022, PARAF); }
  }
  // Nível 4: pala no pára-brisas, grade no óculo e quatro faróis no tecto
  if (nivel > 3) {
    const g = em('corpo'), pb = U.vidros.v_pb && alto(['v_pb'], 0, 1, 2, 1, 40, 24), vt = U.vidros.v_vt && alto(['v_vt'], 0, 1, 2, -1, 40, 24);
    if (pb?.ok) { const y1 = pb.hi[1] - 0.015, y0 = y1 - (pb.hi[1] - pb.lo[1]) * 0.2, w = pb.hi[0] * 0.8; chapa(g, pb, entre(-w, w, 6), entre(y0, y1, 1), (x, y, z) => [x, y, z], [0, 0.6, 1], { off: 0.02 }); const yt = S.H + 0.035, z = Math.max(-L2, pb.em(0, y1, 0.04)) - 0.12; g.tube([[-w * 0.92, yt - 0.03, z], [-w * 0.86, yt + 0.02, z], [w * 0.86, yt + 0.02, z], [w * 0.92, yt - 0.03, z]], 0.016, 5, FERRO); for (const q of [-0.66, -0.24, 0.24, 0.66]) { g.sphere(q * w, yt + 0.085, z, 0.06, 0.06, 0.036, FERRO, null, 12, 8); g.sphere(q * w, yt + 0.085, z + 0.022, 0.048, 0.048, 0.02, LUZ, null, 12, 8); } }
    if (vt?.ok && C.mala && !S.bed) for (const q of [0.3, 0.55, 0.8]) { const y = vt.lo[1] + (vt.hi[1] - vt.lo[1]) * q, P = []; for (const x of entre(vt.lo[0], vt.hi[0], 14)) { const z = vt.em(x, y, 0.03); if (z > -50) P.push([x, y, -z - 0.026]); } if (P.length > 2) g.tube([P[0], P[P.length >> 1], P[P.length - 1]], 0.011, 4, FERRO); }
  }
  for (const k in O) if (O[k].count) R.set(k, O[k].build()); FEITAS.set(ch, R); if (FEITAS.size > 14) { const [k0, r0] = FEITAS.entries().next().value; FEITAS.delete(k0); for (const q of r0.values()) q.dispose(); } return R;
}

export class Blindado {
  constructor(A, nivel) { this.A = A; const v = A.v, S = v.S, zr = Math.min(...v.wheels.map(k => k.z)); this.L = [...pecas(v.kind, S, nivel, v.wheels.filter(k => k.z < zr + 0.1).map(k => [k.x, k.z, S.R]))].map(([nome, geo]) => { const m = new THREE.Mesh(geo, A.g.M.prop); m.castShadow = m.receiveShadow = true; return [nome, m]; }); this.acerta(); }
  // Cada chapa vai com a sua peça: roda com a porta aberta e some-se com a que caiu
  acerta() { const A = this.A; for (const [nome, m] of this.L) { const pai = A.pecas.get(nome)?.m || A.mesh; if (m.parent !== pai) pai.add(m); m.visible = !A.fora.has(nome); } }
  fim() { for (const [, m] of this.L) m.parent?.remove(m); this.L.length = 0; }
}
export const pronta = t => temGeo(t, 0);
