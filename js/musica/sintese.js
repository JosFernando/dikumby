// As amostras de todos os instrumentos, feitas por contas (nada gravado, nada copiado).
// Funções puras: correm no operário (operario.js) ou, sem ele, às fatias na página.
const TAU = Math.PI * 2, { sin, cos, exp, abs, min, max, tanh, sqrt, round, floor, pow, PI } = Math;
export const P = 44100, M = 24000; // percussão e melodia
export const hz = n => 440 * 2 ** ((n - 69) / 12);
export const acaso = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = r => { let s = 0; for (let i = 0; i < 6; i++) s += r(); return (s - 3) / 0.7071; };

// ---------- Ferramentas ----------
// Filtro biquadrático no próprio vector. voltas = 1 deixa um laço em regime permanente (sem estalo na junção).
export function filtra(a, sr, tipo, f, q = 0.707, db = 0, voltas = 0) {
  f = min(f, sr * 0.47); const w = TAU * f / sr, c = cos(w), s = sin(w), al = s / (2 * q), A = pow(10, db / 40), rA = 2 * sqrt(A) * al; let b0, b1, b2, a0, a1, a2;
  if (tipo === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (tipo === 'hp') { b0 = b2 = (1 + c) / 2; b1 = -(1 + c); a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (tipo === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (tipo === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = b1; a2 = 1 - al / A; }
  else if (tipo === 'ls') { b0 = A * (A + 1 - (A - 1) * c + rA); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - rA); a0 = A + 1 + (A - 1) * c + rA; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - rA; }
  else { b0 = A * (A + 1 + (A - 1) * c + rA); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - rA); a0 = A + 1 - (A - 1) * c + rA; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - rA; }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const n = a.length;
  for (let v = 0; v < voltas; v++) for (let i = 0; i < n; i++) { const x = a[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; }
  for (let i = 0; i < n; i++) { const x = a[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; a[i] = y; } return a;
}
const ruido = (n, r) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = r() * 2 - 1; return a; };
const soma = (o, a, g = 1, i0 = 0) => { const n = min(a.length, o.length - i0); for (let i = max(0, -i0); i < n; i++) o[i + i0] += a[i] * g; return o; };
const env = (a, f, sr) => { for (let i = 0; i < a.length; i++) a[i] *= f(i / sr); return a; };
const sat = (a, k) => { const m = 1 / tanh(k); for (let i = 0; i < a.length; i++) a[i] = tanh(a[i] * k) * m; return a; };
// Um modo: seno que se apaga (t60 em segundos), por recorrência
function modo(o, sr, f, amp, t60, i0 = 0, fase = 0) {
  if (f > sr * 0.46 || !amp) return; const w = TAU * f / sr, d = pow(10, -3 / (t60 * sr)), k = 2 * d * cos(w), d2 = d * d; let y0 = amp * sin(fase), y1 = amp * d * sin(w + fase); const n = min(o.length, i0 + round(t60 * sr * 1.4));
  for (let i = i0; i < n; i++) { o[i] += y0; const y = k * y1 - d2 * y0; y0 = y1; y1 = y; }
}
// Peso K da medida de volume (ITU-R BS.1770): serve para pôr todas as amostras com a mesma presença
export const peso = (a, sr) => { const b = Float32Array.from(a); filtra(b, sr, 'hs', 1682, 0.707, 4); return filtra(b, sr, 'hp', 38, 0.5); };
function nivela(a, sr, alvo = 0.1, jan = 0.06) { const b = peso(a, sr), n = min(b.length, round(jan * sr)); let s = 0, m = 0; for (let i = 0; i < b.length; i++) { s += b[i] * b[i]; if (i >= n) s -= b[i - n] * b[i - n]; if (s > m) m = s; } const g = alvo / sqrt(m / n || 1); for (let i = 0; i < a.length; i++) a[i] *= g; return a; }
const acabamento = (a, sr, s = 0.004) => { const n = min(a.length, round(s * sr)); for (let i = 0; i < n; i++) { const k = i / n; a[a.length - 1 - i] *= k * k * (3 - 2 * k); } return a; };
function semDC(a) { let m = 0; for (const x of a) m += x; m /= a.length; for (let i = 0; i < a.length; i++) a[i] -= m; return a; }
// Transformada rápida, para os sons largos (coro e tapetes)
function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let L = 2; L <= n; L <<= 1) { const a = TAU / L, wr = cos(a), wi = sin(a), h = L >> 1; for (let i = 0; i < n; i += L) { let cr = 1, ci = 0; for (let k = 0; k < h; k++) { const p = i + k, q = p + h, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
}
// Soma harmónicos espalhados em frequência, com fases ao acaso: dá um laço perfeito e com muita gente dentro
function largo(o, sr, r, f0, amp, cents, abre = 1) {
  const N = o.length, H = N >> 1, re = new Float64Array(N), im = new Float64Array(N), A = new Float64Array(H);
  for (let k = 1; k * f0 < sr * 0.45; k++) { const f = f0 * k, a = amp(f, k); if (a < 1e-5) continue; const c = f / sr * N, bw = max(0.8, (2 ** (cents / 1200) - 1) * f0 * pow(k, abre) / sr * N), i0 = max(1, floor(c - bw * 3.2)), i1 = min(H - 1, floor(c + bw * 3.2)); for (let i = i0; i <= i1; i++) { const x = (i - c) / bw; A[i] += a * exp(-x * x) / sqrt(bw); } }
  for (let i = 1; i < H; i++) { const p = r() * TAU; re[i] = A[i] * cos(p); im[i] = A[i] * sin(p); } fft(re, im); for (let i = 0; i < N; i++) o[i] = re[i];
}
// Onda em dente de serra sem dobras (polyBLEP); w vai de 0 a 1
const blep = (t, d) => t < d ? (t /= d, t + t - t * t - 1) : t > 1 - d ? (t = (t - 1) / d, t * t + t + t + 1) : 0;
// Ressonâncias da boca: [frequência, largura, ganho]
const VOGAL = { a: [[780, 110, 1], [1250, 130, 0.55], [2750, 180, 0.28], [3500, 220, 0.16]], e: [[500, 90, 1], [1850, 140, 0.42], [2600, 180, 0.3], [3500, 220, 0.14]], i: [[310, 70, 1], [2200, 150, 0.32], [2950, 190, 0.28], [3600, 220, 0.14]], o: [[480, 90, 1], [880, 110, 0.5], [2600, 180, 0.12], [3400, 220, 0.07]], u: [[330, 80, 1], [760, 110, 0.28], [2400, 180, 0.06], [3300, 220, 0.04]] };
const formante = (V, f) => { let s = 0; for (const [c, b, g] of V) { const x = (f - c) / b; s += g / (1 + x * x * 0.5); } return s; };

// ---------- Percussão ----------
function bombo(o, sr, r, { f0, f1, tf, td, cauda = 0, clique = 0.2, fc = 2500, k = 1.2 }) {
  let w = 0; for (let i = 0; i < o.length; i++) { const t = i / sr; w += TAU * (f1 + (f0 - f1) * exp(-t / tf)) / sr; o[i] = sin(w) * ((1 - cauda) * exp(-t / td) + cauda * exp(-t / (td * 2.6))) * min(1, t / 0.0006); } sat(o, k);
  const c = filtra(filtra(ruido(round(sr * 0.012), r), sr, 'hp', fc * 0.4), sr, 'lp', fc * 2.2); soma(o, env(c, t => exp(-t / 0.0022), sr), clique * 2);
}
// Tambor de pele: o tom desce um nada depois da pancada, os modos altos morrem depressa
function pele(o, sr, r, { f, desce = 0.1, tq = 0.03, modos, mao = 0.3, fm = 1500, dm = 0.006 }) {
  for (const [q, a, t60] of modos) { let w = 0; const fk = f * q, n = min(o.length, round(t60 * sr * 1.3)); if (fk > sr * 0.45) continue; const d = pow(10, -3 / (t60 * sr)); let e = a; for (let i = 0; i < n; i++) { w += TAU * fk * (1 + desce * exp(-i / sr / tq)) / sr; o[i] += sin(w) * e * min(1, i / (sr * 0.0007)); e *= d; } }
  const c = filtra(filtra(ruido(round(sr * dm * 7), r), sr, 'bp', fm, 0.8), sr, 'lp', fm * 2.6); soma(o, env(c, t => exp(-t / dm) * min(1, t / 0.0004), sr), mao * 3);
}
const ABERTO = [[1, 1, 0.62], [1.59, 0.42, 0.3], [2.14, 0.22, 0.2], [2.3, 0.2, 0.2], [2.65, 0.13, 0.14], [2.92, 0.1, 0.12], [3.5, 0.06, 0.09]];
const palma = (o, sr, r, t, f, g) => { const c = ruido(round(sr * 0.13), r), d = Float32Array.from(c); filtra(c, sr, 'bp', f, 1.3); filtra(d, sr, 'bp', f * 2.1, 1.6); soma(c, d, 0.7); soma(o, env(c, t => (exp(-t / 0.005) + 0.16 * exp(-t / 0.028)) * min(1, t / 0.0005), sr), g, round(t * sr)); };
// Raspar: uma fila de dentes de bambu (ou de lata) a bater na vareta
function raspa(o, sr, r, { dur, dentes, sobe = 0, corpo, chio = 0.12, forma }) {
  const e = new Float32Array(o.length), n = min(o.length, round(dur * sr)); for (let k = 0; k < dentes; k++) { const x = (k + 0.15 + r() * 0.35) / dentes, u = sobe ? pow(x, 1 - sobe) : x, i = floor(u * n), a = forma(x) * (0.6 + r() * 0.5); for (let j = 0; j < 14 && i + j < e.length; j++) e[i + j] += a * (r() * 2 - 1) * exp(-j / 5); }
  for (let i = 0; i < n; i++) e[i] += (r() * 2 - 1) * chio * forma(i / n) * 0.25; for (const [f, q, g] of corpo) soma(o, filtra(Float32Array.from(e), sr, 'bp', f, q), g * sqrt(q));
}
const BAMBU = [[1150, 3, 0.5], [2450, 4, 1], [3600, 5, 0.75], [5400, 4, 0.3]], METAL = [[2100, 6, 0.5], [3900, 8, 0.9], [5900, 9, 0.8], [8200, 6, 0.4]];
function sementes(o, sr, r, { sobe, desce, f, q, graos }) { const a = ruido(o.length, r); let g = 0; const k = exp(-TAU * graos / sr); for (let i = 0; i < a.length; i++) { g = g * k + (r() < graos / sr * 1.6 ? 0.5 + r() : 0); const t = i / sr; a[i] *= (0.25 + g) * (t < sobe ? sin(t / sobe * PI / 2) ** 2 : exp(-(t - sobe) / desce)); } filtra(a, sr, 'hp', f * 0.6); filtra(a, sr, 'pk', f, q, 9); soma(o, a); }
function chapa(o, sr, r, f, modos, t, golpe) { for (const [q, a, k] of modos) { modo(o, sr, f * q, a * (r() < 0.5 ? 1 : -1), t * k); modo(o, sr, f * q * 1.004, a * 0.4, t * k * 0.8); } const c = filtra(ruido(round(sr * 0.02), r), sr, 'hp', 1400); soma(o, env(c, t => exp(-t / 0.0016), sr), golpe); }
const LATA = [[1, 0.8, 0.9], [2.27, 1, 0.7], [3.29, 0.7, 0.55], [4.5, 0.65, 0.4], [5.96, 0.5, 0.3], [8.08, 0.35, 0.22], [10.3, 0.2, 0.15]];
// Gente a gritar uma sílaba, sem palavras
function grito(o, sr, r, { vozes, curva, v, v2, sobe = 0.03, dur, sopro = 0.05 }) {
  const e = new Float32Array(o.length); for (const f of vozes) { let w = r(); const at = floor(r() * 0.03 * sr), des = 1 + (r() - 0.5) * 0.03, dd = dur * (0.85 + r() * 0.25); for (let i = at; i < o.length; i++) { const t = (i - at) / sr, u = min(1, t / dd), c = u * (curva.length - 1), j = min(curva.length - 2, floor(c)), k = curva[j] + (curva[j + 1] - curva[j]) * (c - j); const d = f * des * k * (1 + 0.006 * sin(TAU * 5.6 * t + f)) / sr; w += d; w -= floor(w); const a = min(1, t / sobe) * (u > 0.65 ? max(0, 1 - (u - 0.65) / 0.35) : 1); e[i] += ((2 * w - 1 - blep(w, d)) * 0.8 + (r() * 2 - 1) * sopro) * a; } }
  filtra(e, sr, 'lp', 3800, 0.6); const V = VOGAL[v], W = VOGAL[v2 || v]; for (let k = 0; k < 4; k++) { const a = filtra(Float32Array.from(e), sr, 'bp', V[k][0], V[k][0] / (V[k][1] * 1.6)), b = v2 ? filtra(Float32Array.from(e), sr, 'bp', W[k][0], W[k][0] / (W[k][1] * 1.6)) : null; for (let i = 0; i < o.length; i++) { const m = b ? min(1, max(0, i / sr / dur * 1.6 - 0.2)) : 0; o[i] += a[i] * V[k][2] * (1 - m) + (b ? b[i] * W[k][2] * m : 0); } }
}

// ---------- Melodia ----------
// Corda: parciais com pancada em p, captador em q, cada um com o seu fim
function corda(o, sr, r, f, { p = 0.14, q = 0, alfa = 0.6, T = 2.4, b = 0.08, B = 6e-5, N = 40, duo = 0.35, dedo = 0.1, fd = 2600, dd = 0.004 }) {
  for (let k = 1; k <= N; k++) { const fk = f * k * sqrt(1 + B * k * k); if (fk > sr * 0.44) break; const a = sin(k * PI * p) * (q ? sin(k * PI * q) : 1) * pow(k, -alfa), t = T / (1 + b * (k - 1) + (fk / 9000) ** 2 * 6); modo(o, sr, fk, a, t); modo(o, sr, fk + duo * (0.6 + k * 0.05), a * 0.32, t * 0.7); }
  const n = min(o.length, round(sr * 0.0012)); for (let i = 0; i < n; i++) o[i] *= i / n; if (dedo) soma(o, env(filtra(ruido(round(sr * dd * 8), r), sr, 'bp', fd, 1), t => exp(-t / dd), sr), dedo * 2);
}
// Laço de harmónicos certos: várias palhetas ou lábios ligeiramente desafinados. L = duração do laço, f fica múltiplo de 1/L
const encaixa = (f, L) => round(f * L) / L;
function laco(o, sr, L, partes, amp, { ataque, fv = 0, prof = 0, tremor = 0 } = {}) { // partes: [f, ganho, fase]
  for (const [f, g, ph] of partes) {
    const K = min(80, floor(min(sr * 0.44, 9000) / f)), A = new Float64Array(K + 1), S = new Float64Array(K + 1), D = new Float64Array(K + 1).fill(1), Q = new Float64Array(K + 1); let n = 0; for (let k = 1; k <= K; k++) { const a = amp(k * f, k) * g; if (a < 4e-5) continue; n = k; const fi = ph * k * k + k; A[k] = a * cos(fi); S[k] = a * sin(fi); Q[k] = ataque ? exp(-1 / (sr * ataque(k, k * f))) : 0; }
    const w = TAU * f / sr, m = fv ? prof * f / fv : 0, wv = TAU * fv / sr; for (let i = 0; i < o.length; i++) { const p = w * i + (m ? m * sin(wv * i) : 0), c1 = cos(p), s1 = sin(p); let c = 1, s = 0, y = 0; for (let k = 1; k <= n; k++) { const t = c * c1 - s * s1; s = s * c1 + c * s1; c = t; if (ataque) { D[k] *= Q[k]; y += (s * A[k] + c * S[k]) * (1 - D[k]); } else y += s * A[k] + c * S[k]; } o[i] += y; }
  }
  if (tremor) for (let i = 0; i < o.length; i++) o[i] *= 1 + tremor * sin(TAU * fv * i / sr + 1);
}
function teclas(o, sr, f, { i1 = 1.1, i2 = 0.35, T = 1.6 }) { const w = TAU * f / sr, w14 = TAU * f * 14 / sr, alto = f * 14 < sr * 0.4; for (let i = 0; i < o.length; i++) { const t = i / sr, e = exp(-t / (T * 0.5)) * 0.7 + exp(-t / (T * 1.6)) * 0.3; o[i] = (sin(w * i + i1 * exp(-t / 0.35) * sin(w * i)) + 0.42 * sin(w * 1.0008 * i + (alto ? i2 * exp(-t / 0.07) * sin(w14 * i) : 0))) * e * min(1, t / 0.0018); } }
function serra(o, sr, f, { formas, env: ev, corte, q = 0.9, tom }) { // formas: [desvio, tipo 0 serra 1 quadrada, ganho]
  for (const [des, tp, g] of formas) { let w = 0.1 + des * 7 % 1; w -= floor(w); for (let i = 0; i < o.length; i++) { const d = f * (1 + des) * (tom ? tom(i / sr) : 1) / sr; w += d; if (w >= 1) w -= 1; let y; if (tp) { const w2 = w + 0.5 >= 1 ? w - 0.5 : w + 0.5; y = (w < 0.5 ? 1 : -1) + blep(w, d) - blep(w2, d); } else y = 2 * w - 1 - blep(w, d); o[i] += y * g; } }
  // filtro que nunca rebenta (forma trapezoidal), com o corte a mexer
  let s1 = 0, s2 = 0, a1 = 0, a2 = 0, a3 = 0; const k = 1 / q; for (let i = 0; i < o.length; i++) { const t = i / sr; if (!(i & 7)) { const g = Math.tan(PI * min(0.45, corte(t) / sr)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; } const v3 = o[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; o[i] = v2 * ev(t); }
}
const cai = (a, t0) => t => min(1, t / a) * exp(-max(0, t - a) / t0);

export const FER = { ruido, soma, env, sat, modo, pele, raspa, chapa, grito, palma, blep, gauss, VOGAL, METAL, TAU };

// ---------- Livro de receitas ----------
// nome: [ritmo, segundos, função(o, sr, r), { b: nota de base (MIDI), l: [início, fim] do laço em segundos, cru: sem nivelar }]
export const R = {
  // bombos
  bk: [M, 0.3, (o, s, r) => bombo(o, s, r, { f0: 230, f1: 55, tf: 0.017, td: 0.095, cauda: 0.12, clique: 0.24, fc: 2600, k: 2.1 })],
  bd: [P, 0.16, (o, s, r) => bombo(o, s, r, { f0: 300, f1: 92, tf: 0.011, td: 0.042, clique: 0.4, fc: 3000, k: 2.4 })],
  bh: [M, 0.36, (o, s, r) => bombo(o, s, r, { f0: 190, f1: 50, tf: 0.02, td: 0.13, cauda: 0.12, clique: 0.12, fc: 2200, k: 1.5 })],
  bz: [M, 0.3, (o, s, r) => bombo(o, s, r, { f0: 128, f1: 60, tf: 0.022, td: 0.1, cauda: 0.1, clique: 0.05, fc: 1300, k: 1.1 })],
  bp: [M, 0.32, (o, s, r) => bombo(o, s, r, { f0: 165, f1: 58, tf: 0.03, td: 0.1, cauda: 0.15, clique: 0.2, fc: 1800, k: 1.9 })],
  br: [M, 0.6, (o, s, r) => pele(o, s, r, { f: 66, desce: 0.12, tq: 0.05, modos: [[1, 1, 0.95], [1.59, 0.5, 0.42], [2.14, 0.3, 0.3], [2.3, 0.24, 0.24], [2.65, 0.2, 0.2], [3.6, 0.1, 0.12]], mao: 0.35, fm: 420, dm: 0.012 })],
  b8: [16000, 1.5, (o, s) => { let w = 0; for (let i = 0; i < o.length; i++) { const t = i / s; w += TAU * 55 * (1 + 1.6 * exp(-t / 0.012)) / s; o[i] = sin(w) * exp(-t / 0.62) * min(1, t / 0.002); } sat(o, 1.7); filtra(o, s, 'lp', 900); }, { b: 33 }],
  // caixas, aro, palmas
  cx: [P, 0.2, (o, s, r) => { modo(o, s, 188, 0.7, 0.16); modo(o, s, 331, 0.4, 0.1); modo(o, s, 498, 0.16, 0.07); const n = filtra(filtra(ruido(o.length, r), s, 'hp', 1300), s, 'pk', 4200, 0.8, 5); soma(o, env(n, t => exp(-t / 0.045) * min(1, t / 0.0006), s), 0.5); }],
  cm: [P, 0.26, (o, s, r) => { pele(o, s, r, { f: 236, desce: 0.05, modos: [[1, 0.6, 0.15], [1.59, 0.45, 0.12], [2.3, 0.35, 0.09]], mao: 0.4, fm: 2600, dm: 0.003 }); const n = ruido(o.length, r); let g = 0; for (let i = 0; i < n.length; i++) { if (r() < 0.02) g = 0.5 + r() * 0.8; g *= 0.985; n[i] *= 0.4 + g; } filtra(n, s, 'hp', 1900); filtra(n, s, 'pk', 5200, 0.7, 4); soma(o, env(n, t => exp(-t / 0.055) * min(1, t / 0.002), s), 0.55); }],
  cr: [P, 0.3, (o, s, r) => { modo(o, s, 172, 0.9, 0.2); modo(o, s, 286, 0.5, 0.12); const n = filtra(filtra(ruido(o.length, r), s, 'hp', 900), s, 'pk', 2600, 0.8, 5); soma(o, env(n, t => (exp(-t / 0.03) + 0.35 * exp(-t / 0.085)) * min(1, t / 0.0005), s), 0.75); sat(o, 1.5); }],
  ar: [P, 0.07, (o, s, r) => { modo(o, s, 1720, 0.8, 0.045); modo(o, s, 2560, 0.55, 0.035); modo(o, s, 470, 0.5, 0.04); soma(o, env(filtra(ruido(300, r), s, 'hp', 2000), t => exp(-t / 0.001), s), 0.4); }],
  pm: [P, 0.17, (o, s, r) => { palma(o, s, r, 0.001, 1250, 1); palma(o, s, r, 0.004, 1650, 0.5); }],
  pg: [P, 0.26, (o, s, r) => { for (let i = 0; i < 11; i++) palma(o, s, r, max(0, 0.022 + gauss(r) * 0.011), 880 + r() * 1000, 0.35 + r() * 0.5); }],
  pe: [P, 0.24, (o, s, r) => { const n = filtra(filtra(ruido(o.length, r), s, 'bp', 1350, 0.9), s, 'hp', 600); soma(o, env(n, t => (t < 0.026 ? exp(-(t % 0.0095) / 0.0035) * 0.8 : exp(-(t - 0.026) / 0.045)) * min(1, t / 0.0004), s), 2); }],
  // pratos e coisas de abanar
  ch: [P, 0.06, (o, s, r) => { for (const f of [410, 609, 739, 1045, 1080, 1600]) for (let k = 5; k < 25; k += 2) modo(o, s, f * k * 1.31, 1 / k, 0.06, 0, r() * 6); soma(o, env(ruido(o.length, r), t => exp(-t / 0.012), s), 0.35); filtra(filtra(o, s, 'hp', 7200), s, 'hp', 6000); env(o, t => exp(-t / 0.014) * min(1, t / 0.0004), s); }],
  ca: [P, 0.34, (o, s, r) => { for (const f of [410, 609, 739, 1045, 1080, 1600]) for (let k = 5; k < 25; k += 2) modo(o, s, f * k * 1.31, 1 / k, 0.7, 0, r() * 6); soma(o, env(ruido(o.length, r), t => exp(-t / 0.1), s), 0.3); filtra(filtra(o, s, 'hp', 6500), s, 'hp', 5000); env(o, t => exp(-t / 0.095) * min(1, t / 0.0006), s); }],
  sk: [P, 0.11, (o, s, r) => sementes(o, s, r, { sobe: 0.016, desce: 0.022, f: 7200, q: 1.1, graos: 900 })],
  sq: [P, 0.075, (o, s, r) => sementes(o, s, r, { sobe: 0.009, desce: 0.013, f: 8200, q: 1.2, graos: 900 })],
  sc: [P, 0.17, (o, s, r) => sementes(o, s, r, { sobe: 0.03, desce: 0.04, f: 4600, q: 0.9, graos: 320 })],
  fe: [32000, 0.55, (o, s, r) => { for (const [f, a, t] of [[3950, 0.7, 0.9], [5320, 0.5, 0.8], [6870, 0.6, 0.6], [9240, 0.4, 0.45], [11800, 0.25, 0.3]]) { modo(o, s, f, a, t, 0, r()); modo(o, s, f * 1.0016, a * 0.6, t * 0.9); } }],
  pt: [32000, 1.4, (o, s, r) => { for (let i = 0; i < 46; i++) modo(o, s, 900 * pow(1.062, i) * (1 + r() * 0.03), 0.4 + r() * 0.6, 1.1 + r() * 1.2 - i * 0.015, 0, r() * 6); const n = filtra(ruido(o.length, r), s, 'hp', 4200); soma(o, env(n, t => exp(-t / 0.3), s), 1.6); filtra(o, s, 'hp', 1500); env(o, t => min(1, t / 0.0015) * (0.4 + 0.6 * exp(-t / 0.12)) * exp(-t / 0.55), s); }],
  // dikanza (reco-reco de bambu) e raspador de metal
  dl: [P, 0.15, (o, s, r) => raspa(o, s, r, { dur: 0.125, dentes: 17, sobe: 0.12, corpo: BAMBU, forma: x => 0.55 + 0.45 * sin(x * PI * 0.9 + 0.3) })],
  dc: [P, 0.08, (o, s, r) => raspa(o, s, r, { dur: 0.055, dentes: 8, corpo: BAMBU, forma: x => 1 - 0.6 * x })],
  da: [P, 0.17, (o, s, r) => raspa(o, s, r, { dur: 0.14, dentes: 21, sobe: 0.25, corpo: [[850, 2.5, 0.6], ...BAMBU], forma: x => (0.4 + 0.75 * x) * (x > 0.93 ? (1 - x) / 0.07 : 1) })],
  rm: [P, 0.15, (o, s, r) => raspa(o, s, r, { dur: 0.115, dentes: 22, corpo: METAL, chio: 0.08, forma: x => 0.5 + 0.5 * x })],
  rs: [P, 0.07, (o, s, r) => raspa(o, s, r, { dur: 0.045, dentes: 8, corpo: METAL, chio: 0.08, forma: x => 1 - 0.5 * x })],
  // ngoma: grave, média, aguda; estalo e abafada
  ng: [M, 0.55, (o, s, r) => pele(o, s, r, { f: 98, desce: 0.13, tq: 0.035, modos: ABERTO, mao: 0.28, fm: 900, dm: 0.007 })],
  nm: [M, 0.42, (o, s, r) => pele(o, s, r, { f: 147, desce: 0.1, tq: 0.028, modos: ABERTO.map(m => [m[0], m[1], m[2] * 0.82]), mao: 0.32, fm: 1300, dm: 0.006 })],
  na: [M, 0.34, (o, s, r) => pele(o, s, r, { f: 206, desce: 0.08, tq: 0.022, modos: ABERTO.map(m => [m[0], m[1], m[2] * 0.62]), mao: 0.36, fm: 1700, dm: 0.005 })],
  nt: [M, 0.13, (o, s, r) => pele(o, s, r, { f: 330, desce: 0.05, modos: [[1, 0.45, 0.07], [1.59, 0.5, 0.075], [2.3, 0.6, 0.07], [3.4, 0.5, 0.06], [4.6, 0.35, 0.05]], mao: 1, fm: 2300, dm: 0.006 })],
  nb: [M, 0.13, (o, s, r) => pele(o, s, r, { f: 170, desce: 0.12, tq: 0.015, modos: [[1, 1, 0.1], [1.59, 0.4, 0.06], [2.3, 0.2, 0.05]], mao: 0.45, fm: 750, dm: 0.007 })],
  // latas, sinetas, clave, vibraslap, apito, puíta
  la: [M, 0.24, (o, s, r) => chapa(o, s, r, 545, LATA, 0.2, 0.5)],
  lb: [M, 0.32, (o, s, r) => { chapa(o, s, r, 262, LATA, 0.27, 0.4); modo(o, s, 131, 0.7, 0.2); }],
  ag: [M, 0.36, (o, s, r) => chapa(o, s, r, 740, [[1, 1, 1], [2.71, 0.55, 0.6], [5.2, 0.3, 0.35], [8.1, 0.14, 0.2]], 0.42, 0.25)],
  cl: [P, 0.09, (o, s) => { modo(o, s, 2460, 1, 0.085); modo(o, s, 5350, 0.18, 0.04); }],
  vb: [32000, 0.85, (o, s, r) => { const e = new Float32Array(o.length); let t = 0.002; for (let k = 0; t < 0.8; k++) { const a = exp(-t / 0.27) * (0.7 + r() * 0.4), i = floor(t * s); for (let j = 0; j < 40; j++) if (i + j < e.length) e[i + j] += a * (r() * 2 - 1) * exp(-j / 9); t += 0.027 + r() * 0.004 + (k & 1) * 0.004; } for (const [f, q, g] of [[2350, 9, 1], [3480, 11, 0.8], [5100, 7, 0.35]]) soma(o, filtra(Float32Array.from(e), s, 'bp', f, q), g * 3); }],
  ap: [M, 0.42, (o, s, r) => { let w = 0, w2 = 0; for (let i = 0; i < o.length; i++) { const t = i / s, tr = sin(TAU * 34 * t), f = 2830 + 95 * tanh(tr * 3); w += TAU * f / s; w2 += TAU * f * 1.51 / s; o[i] = (sin(w) + 0.12 * sin(w2)) * (0.72 + 0.28 * tr) * min(1, t / 0.012) * min(1, max(0, (0.4 - t) / 0.03)); } soma(o, env(filtra(ruido(o.length, r), s, 'bp', 3300, 1.2), t => min(1, t / 0.01) * min(1, max(0, (0.4 - t) / 0.03)), s), 0.18); }],
  ac: [M, 0.15, (o, s, r) => { let w = 0; for (let i = 0; i < o.length; i++) { const t = i / s, tr = sin(TAU * 34 * t + 1); w += TAU * (2840 + 90 * tanh(tr * 3)) / s; o[i] = sin(w) * (0.75 + 0.25 * tr) * min(1, t / 0.008) * min(1, max(0, (0.145 - t) / 0.025)); } soma(o, env(filtra(ruido(o.length, r), s, 'bp', 3300, 1.2), t => min(1, t / 0.006) * min(1, max(0, (0.145 - t) / 0.025)), s), 0.2); }],
  ps: [M, 0.32, (o, s, r) => { let w = 0; for (let i = 0; i < o.length; i++) { const t = i / s, d = (92 + 128 * min(1, t / 0.2)) * (1 + 0.02 * (r() - 0.5)) / s; w += d; w -= floor(w); o[i] = (2 * w - 1 - blep(w, d)) * (0.75 + 0.5 * r()) * sin(min(1, t / 0.3) * PI) ** 0.6; } const c = Float32Array.from(o); filtra(o, s, 'bp', 430, 1.6); soma(o, filtra(c, s, 'bp', 1050, 2.4), 0.6); }],
  pd: [M, 0.26, (o, s, r) => { let w = 0; for (let i = 0; i < o.length; i++) { const t = i / s, d = (205 - 95 * min(1, t / 0.2)) * (1 + 0.02 * (r() - 0.5)) / s; w += d; w -= floor(w); o[i] = (2 * w - 1 - blep(w, d)) * (0.75 + 0.5 * r()) * sin(min(1, t / 0.24) * PI) ** 0.6; } const c = Float32Array.from(o); filtra(o, s, 'bp', 360, 1.6); soma(o, filtra(c, s, 'bp', 900, 2.4), 0.5); }],
  // tambor electrónico do kuduro (dá notas), pancada de energia, sobe e desce
  kt: [P, 0.22, (o, s, r) => { bombo(o, s, r, { f0: 420, f1: hz(50), tf: 0.012, td: 0.06, clique: 0.25, fc: 2400, k: 2.6 }); filtra(o, s, 'pk', 1100, 0.9, 5); }, { b: 50 }],
  su: [20000, 1.8, (o, s, r) => { const n = ruido(o.length, r); let l = 0, b = 0; for (let i = 0; i < o.length; i++) { const u = i / o.length, c = 2 * sin(PI * min(0.23, (350 * pow(24, u)) / s)); l += c * b; const h = n[i] - l - b * 0.55; b += c * h; o[i] = b * pow(u, 1.7) * (u > 0.985 ? (1 - u) / 0.015 : 1); } }],
  de: [16000, 1.5, (o, s, r) => { const n = ruido(o.length, r); let l = 0, b = 0, w = 0; for (let i = 0; i < o.length; i++) { const t = i / s, c = 2 * sin(PI * min(0.18, (5200 * exp(-t / 0.28) + 160) / s)); l += c * b; const h = n[i] - l - b * 0.7; b += c * h; w += TAU * (38 + 70 * exp(-t / 0.12)) / s; o[i] = l * 0.8 * exp(-t / 0.35) + sin(w) * 0.6 * exp(-t / 0.4) * min(1, t / 0.002); } }],
  // gente: gritos curtos sem palavras e o ulular das kotas
  g1: [M, 0.34, (o, s, r) => grito(o, s, r, { vozes: [146, 163, 172, 188, 205], curva: [1.12, 1.2, 1.02, 0.86], v: 'e', dur: 0.3 })],
  g2: [M, 0.42, (o, s, r) => grito(o, s, r, { vozes: [138, 155, 178, 196, 268, 297], curva: [0.95, 1.16, 1.12, 0.9], v: 'o', dur: 0.38 })],
  g3: [M, 0.3, (o, s, r) => grito(o, s, r, { vozes: [262, 283, 306, 330], curva: [1, 1.22, 1.3, 1.05], v: 'e', v2: 'i', dur: 0.27 })],
  ul: [16000, 1.15, (o, s, r) => { const e = new Float32Array(o.length); for (const f of [905, 1010]) { let w = 0; for (let i = 0; i < o.length; i++) { const t = i / s, l = sin(TAU * (8.6 + f * 0.0004) * t + f), d = f * (1 + 0.09 * tanh(l * 2.5) + 0.05 * sin(t * 3)) / s; w += d; w -= floor(w); e[i] += (sin(TAU * w) + 0.3 * sin(2 * TAU * w) + 0.12 * sin(3 * TAU * w)) * (0.62 + 0.38 * abs(l)) * min(1, t / 0.07) * min(1, max(0, (1.12 - t) / 0.18)); } } soma(o, e); }],
  // guitarra eléctrica limpa de semba, a mesma abafada, e viola
  ...Object.fromEntries([50, 57, 63, 69, 76].map(n => ['gt' + n, [M, 1.25, (o, s, r) => { corda(o, s, r, hz(n), { p: 0.13, q: 0.21, alfa: 0.42, T: 3.6 - (n - 50) * 0.055, b: 0.055, dedo: 0.12, fd: 3200, dd: 0.0025 }); filtra(o, s, 'hp', 95); filtra(o, s, 'pk', 2500, 0.8, 5); filtra(o, s, 'lp', 5600, 0.8); nivela(o, s, 0.2); sat(o, 0.9); acabamento(o, s, 0.16); }, { b: n }]])),
  ...Object.fromEntries([52, 64].map(n => ['gm' + n, [M, 0.26, (o, s, r) => { corda(o, s, r, hz(n), { p: 0.11, q: 0.21, alfa: 0.5, T: 0.42, b: 0.16, dedo: 0.35, fd: 2400, dd: 0.004 }); filtra(o, s, 'hp', 110); filtra(o, s, 'pk', 1800, 0.8, 4); filtra(o, s, 'lp', 4800); acabamento(o, s, 0.05); }, { b: n }]])),
  ...Object.fromEntries([45, 55, 65, 74].map(n => ['vl' + n, [M, 1.15, (o, s, r) => { corda(o, s, r, hz(n), { p: 0.17, alfa: 0.95, T: 2.3 - (n - 45) * 0.035, b: 0.13, dedo: 0.2, fd: 1500, dd: 0.004 }); filtra(o, s, 'pk', 108, 1.6, 4); filtra(o, s, 'pk', 215, 1.6, 4); filtra(o, s, 'pk', 2900, 1, 3); filtra(o, s, 'hp', 70); acabamento(o, s, 0.2); }, { b: n }]])),
  // baixo eléctrico (dedo), baixo de sintetizador
  ...Object.fromEntries([28, 34, 40, 47].map(n => ['bx' + n, [16000, 1.2, (o, s, r) => { corda(o, s, r, hz(n), { p: 0.19, q: 0.16, alfa: 0.75, T: 2.9 - (n - 28) * 0.05, b: 0.2, B: 9e-5, N: 26, duo: 0.12, dedo: 0.05, fd: 900, dd: 0.006 }); modo(o, s, hz(n), 0.16, 2.2); filtra(o, s, 'pk', 720, 0.8, 3); filtra(o, s, 'lp', 2600, 0.7); acabamento(o, s, 0.2); }, { b: n }]])),
  ...Object.fromEntries([31, 43].map(n => ['bs' + n, [16000, 0.8, (o, s) => { serra(o, s, hz(n), { formas: [[0, 0, 0.6], [0.0035, 1, 0.35]], env: cai(0.003, 0.42), corte: t => 170 + hz(n) * 2 + 1500 * exp(-t / 0.075), q: 1.5 }); let w = 0; for (let i = 0; i < o.length; i++) { w += TAU * hz(n) / s; o[i] += sin(w) * 0.55 * min(1, i / s / 0.004) * exp(-i / s / 0.5); } sat(o, 1.2); acabamento(o, s, 0.08); }, { b: n }]])),
  // teclas, marimba, kissange, hungu
  ...Object.fromEntries([48, 58, 68, 78].map(n => ['tc' + n, [M, 1.35, (o, s) => { teclas(o, s, hz(n), { i1: 1.25 - (n - 48) * 0.022, i2: 0.32, T: 2 - (n - 48) * 0.03 }); acabamento(o, s, 0.3); }, { b: n }]])),
  ...Object.fromEntries([50, 62, 74].map(n => ['mr' + n, [M, 0.75, (o, s, r) => { const f = hz(n), T = 0.95 - (n - 50) * 0.018; modo(o, s, f, 1, T); modo(o, s, f * 1.0025, 0.25, T * 0.8); modo(o, s, f * 3.93, 0.34, T * 0.24); modo(o, s, f * 9.4, 0.16, T * 0.09); soma(o, env(filtra(ruido(900, r), s, 'bp', 1100, 0.8), t => exp(-t / 0.004), s), 0.6); acabamento(o, s, 0.1); }, { b: n }]])),
  ...Object.fromEntries([57, 67, 77].map(n => ['ks' + n, [M, 1.05, (o, s, r) => { const f = hz(n), T = 1.7 - (n - 57) * 0.03; modo(o, s, f, 1, T); modo(o, s, f * 1.0018, 0.3, T * 0.8); modo(o, s, f * 5.42, 0.2, T * 0.16); modo(o, s, f * 12.1, 0.08, 0.06); modo(o, s, 310, 0.18, 0.12); const z = ruido(o.length, r), w = TAU * f / s; for (let i = 0; i < z.length; i++) { const t = i / s, e = exp(-t / 0.28); z[i] *= max(0, sin(w * i + 0.6) - 0.55 + e * 0.12) * e; } filtra(z, s, 'hp', 2300); filtra(z, s, 'pk', 4300, 1.1, 6); soma(o, z, 0.75); soma(o, env(filtra(ruido(700, r), s, 'bp', 1900, 1), t => exp(-t / 0.002), s), 0.4); acabamento(o, s, 0.2); }, { b: n }]])),
  ...Object.fromEntries([53, 55].map((n, k) => ['hu' + n, [M, 0.6, (o, s, r) => { corda(o, s, r, hz(n), { p: 0.31, alfa: 0.5, T: 1.15, b: 0.1, dedo: 0.5, fd: 2100, dd: 0.003 }); const c = Float32Array.from(o); filtra(o, s, 'pk', k ? 820 : 560, 1.4, 9); filtra(o, s, 'lp', 3200); const z = env(filtra(ruido(o.length, r), s, 'bp', 3000, 0.9), t => exp(-t / 0.12), s); for (let i = 0; i < z.length; i++) z[i] *= max(0, c[i]); soma(o, z, 0.5); acabamento(o, s, 0.12); }, { b: n }]])),
  // concertina, metais, flauta, saxofone, órgão: laços
  ...Object.fromEntries([55, 63, 71].map(n => { const f = encaixa(hz(n), 1); return ['cn' + n, [20000, 1, (o, s) => laco(o, s, 1, [[f, 1, 0], [f + 3, 0.85, 0.4], [f * 2 + 2, 0.3, 0.9]], (x, k) => (k & 1 ? 1 : 0.72) * pow(k, -0.55) * (0.35 + formante([[900, 420, 1], [1900, 600, 0.8], [3200, 800, 0.35]], x)) / (1 + (x / 4200) ** 4)), { b: 69 + 12 * Math.log2(f / 440), l: [0, 1] }]]; })),
  ...Object.fromEntries([51, 60, 69].map(n => { const f = encaixa(hz(n), 1); return ['mt' + n, [20000, 1.4, (o, s, r) => { laco(o, s, 1, [[f, 1, 0.3], [f + 1, 0.8, 1.1], [f - 1, 0.7, 2]], (x, k) => pow(k, -0.5) * (0.3 + formante([[620, 300, 0.8], [1300, 500, 1], [2400, 700, 0.5]], x)) / (1 + (x / 3600) ** 3), { ataque: (k, x) => 0.011 + x * 0.0000105 }); const c = ruido(round(s * 0.03), r); soma(o, env(filtra(c, s, 'bp', 1500, 0.8), t => exp(-t / 0.007), s), 0.8); }, { b: 69 + 12 * Math.log2(f / 440), l: [0.4, 1.4] }]]; })),
  ...Object.fromEntries([67, 77].map(n => { const f = encaixa(hz(n), 1); return ['fl' + n, [20000, 1.4, (o, s, r) => { laco(o, s, 1, [[f, 1, 0]], (x, k) => [0, 1, 0.34, 0.16, 0.05, 0.025][k] || 0, { ataque: () => 0.022, fv: 5, prof: 0.0052, tremor: 0.1 }); const L = s, z = ruido(L, r); filtra(z, s, 'bp', f * 2, 0.7, 0, 1); filtra(z, s, 'lp', 6500, 0.7, 0, 1); for (let i = 0; i < o.length; i++) { const t = i / s; o[i] += z[i % L] * (0.1 + 0.5 * exp(-t / 0.03)); } }, { b: 69 + 12 * Math.log2(f / 440), l: [0.4, 1.4] }]]; })),
  ...Object.fromEntries([54, 64].map(n => { const f = encaixa(hz(n), 1); return ['sx' + n, [20000, 1.4, (o, s, r) => { laco(o, s, 1, [[f, 1, 0.7]], (x, k) => pow(k, -0.35) * (0.16 + formante([[520, 230, 1], [1150, 380, 0.7], [2300, 600, 0.34]], x)) / (1 + (x / 3400) ** 3), { ataque: (k, x) => 0.016 + x * 0.000008, fv: 5, prof: 0.0045, tremor: 0.08 }); const z = ruido(s, r); filtra(z, s, 'bp', 1700, 0.6, 0, 1); for (let i = 0; i < o.length; i++) o[i] += z[i % s] * (0.12 + 0.5 * exp(-i / s / 0.02)); }, { b: 69 + 12 * Math.log2(f / 440), l: [0.4, 1.4] }]]; })),
  ...Object.fromEntries([54, 68].map(n => { const f = encaixa(hz(n), 1); return ['og' + n, [20000, 1, (o, s) => { for (const [q, g] of [[0.5, 0.35], [1, 1], [1.5, 0.3], [2, 0.6], [3, 0.24], [4, 0.2], [6, 0.08]]) { const w = TAU * encaixa(f * q, 1) / s, fv = 6; for (let i = 0; i < o.length; i++) o[i] += g * sin(w * i + q * 0.004 * f / fv * sin(TAU * fv * i / s)) * (1 + 0.12 * sin(TAU * fv * i / s + q)); } }, { b: 69 + 12 * Math.log2(f / 440), l: [0, 1] }]]; })),
  // tapete, coro «á», coro «u», voz sozinha
  ...Object.fromEntries([48, 60, 72].map(n => ['pa' + n, [12000, 16384 / 12000, (o, s, r) => largo(o, s, r, hz(n), (f, k) => pow(k, -1.15) / (1 + (f / 1900) ** 2), 34, 0.9), { b: n, l: [0, 16384 / 12000] }]])),
  ...Object.fromEntries([50, 59, 68].map(n => ['co' + n, [M, 32768 / M, (o, s, r) => largo(o, s, r, hz(n), (f, k) => pow(k, -0.75) * formante(VOGAL.a.map(v => [v[0] * (n > 60 ? 1.13 : 1), v[1] * 1.5, v[2]]), f), 26, 1), { b: n, l: [0, 32768 / M] }]])),
  ...Object.fromEntries([53, 65].map(n => ['cu' + n, [12000, 16384 / 12000, (o, s, r) => largo(o, s, r, hz(n), (f, k) => pow(k, -0.7) * formante(VOGAL.u.map(v => [v[0] * (n > 60 ? 1.15 : 1), v[1] * 1.5, v[2]]), f), 26, 1), { b: n, l: [0, 16384 / 12000] }]])),
  ...Object.fromEntries([57, 65, 73].map(n => { const f = encaixa(hz(n), 1); return ['vz' + n, [20000, 1.4, (o, s, r) => { const V = VOGAL.e.map((v, i) => [(v[0] + VOGAL.a[i][0]) / 2 * (n > 62 ? 1.14 : 1), v[1] * 1.3, v[2]]); laco(o, s, 1, [[f, 1, 0.9]], (x, k) => pow(k, -0.85) * (0.03 + formante(V, x)), { ataque: () => 0.03, fv: 5, prof: 0.0075, tremor: 0.07 }); const z = ruido(s, r); filtra(z, s, 'bp', 2500, 0.6, 0, 1); for (let i = 0; i < o.length; i++) o[i] += z[i % s] * 0.045; }, { b: 69 + 12 * Math.log2(f / 440), l: [0.4, 1.4] }]]; })),
  // sintetizadores: ponta do kuduro, toque curto
  ...Object.fromEntries([60, 72].map(n => ['ld' + n, [M, 0.6, (o, s) => { serra(o, s, hz(n), { formas: [[0, 1, 0.5], [0.006, 0, 0.45], [-0.005, 0, 0.35]], env: t => min(1, t / 0.002) * (0.75 + 0.25 * exp(-t / 0.05)) * (t > 0.5 ? max(0, (0.6 - t) / 0.1) : 1), corte: t => 1500 + 4200 * exp(-t / 0.12), q: 1.1, tom: t => 1 + 0.12 * exp(-t / 0.012) }); }, { b: n }]])),
  ...Object.fromEntries([57, 69].map(n => ['pk' + n, [M, 0.5, (o, s) => { serra(o, s, hz(n), { formas: [[0, 0, 0.5], [0.004, 0, 0.4], [-0.0045, 1, 0.2]], env: cai(0.0015, 0.13), corte: t => 420 + 4600 * exp(-t / 0.045), q: 1.6 }); acabamento(o, s, 0.06); }, { b: n }]])),
};
// Faz uma amostra: devolve as contas prontas a pôr num AudioBuffer
export function faz(nome, livro = R) { const [sr, d, f, x = {}] = livro[nome], n = round(sr * d), o = new Float32Array(n); let h = 7; for (const c of nome) h = h * 31 + c.charCodeAt(0) | 0; f(o, sr, acaso(h)); semDC(o); if (!x.cru) nivela(o, sr, 0.1, x.j || (x.l ? 0.2 : 0.06)); if (!x.l) acabamento(o, sr); return { a: o, sr, b: x.b ?? null, l: x.l || null }; }
