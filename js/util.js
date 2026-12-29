// Utilitários matemáticos partilhados por todos os módulos.
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;
export const wrapAngle = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
export const dampAngle = (a, b, k, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-k * dt));

export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(f.range(a, b + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  return f;
}

export function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Ruído de valor suave; se period > 0 repete em mosaico.
export function vnoise(x, y, period = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const w = period ? (n => ((n % period) + period) % period) : (n => n);
  const a = hash2(w(xi), w(yi)), b = hash2(w(xi + 1), w(yi)), c = hash2(w(xi), w(yi + 1)), d = hash2(w(xi + 1), w(yi + 1));
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 4, period = 0) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x + i * 17, y + i * 31, period); n += a; a *= 0.5; x *= 2; y *= 2; period *= 2; }
  return s / n;
}

// Procura por quadrados: guarda coisas num ponto ou numa caixa e devolve as que estão perto, sem percorrer a cidade toda
export class Perto {
  constructor(lado = 64) { this.l = lado; this.m = new Map(); this.n = 0; }
  poe(o, x0, z0, x1 = x0, z1 = z0) { const l = this.l; for (let i = Math.floor(x0 / l); i <= Math.floor(x1 / l); i++) for (let j = Math.floor(z0 / l); j <= Math.floor(z1 / l); j++) { const k = (i + 2048) * 4096 + j + 2048; let q = this.m.get(k); if (!q) this.m.set(k, q = []); q.push(o); } this.n++; return o; }
  em(x, z, r) { const l = this.l, o = new Set(); for (let i = Math.floor((x - r) / l); i <= Math.floor((x + r) / l); i++) for (let j = Math.floor((z - r) / l); j <= Math.floor((z + r) / l); j++) { const q = this.m.get((i + 2048) * 4096 + j + 2048); if (q) for (const e of q) o.add(e); } return [...o]; }
}

// Curva Catmull-Rom amostrada a passo quase constante. pts: [[x,z],...]
export function sampleSpline(pts, step) {
  const out = [], P = i => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    const n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
export const fmtKz = n => Math.round(n).toLocaleString('pt-PT').replace(/\u00a0/g, ' ') + ' Kz';
// Quem trava até parar e continua a carregar não quer recuar logo: segundos parado antes da marcha atrás, em todos os transportes
export const ESPERA = globalThis.matchMedia?.('(pointer:coarse)')?.matches ? 0.7 : 0.42;
