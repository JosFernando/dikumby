// O maestro: lê uma faixa (desenhos e melodias de faixas.js) e marca cada nota no relógio do áudio, com avanço.
// Não sabe nada do jogo: serve tanto para tocar como para medir num OfflineAudioContext.
import { R, acaso } from './sintese.js';
const NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, ESC = { maior: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10], dorico: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10] };
const CIFRA = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 9: [0, 4, 7, 10, 14], m9: [0, 3, 7, 10, 14], maj9: [0, 4, 7, 11, 14], add9: [0, 4, 7, 14], sus: [0, 5, 7], sus2: [0, 2, 7], '7sus': [0, 5, 7, 10], m7b5: [0, 3, 6, 10], dim: [0, 3, 6, 9], 5: [0, 7] };
// Onde caem as semicolcheias de cada balanço, em fracções de passo (medido em quem toca, não na máquina)
const BALANCO = { recto: [0, 0, 0, 0], semba: [0, -0.03, -0.09, -0.12], suave: [0, 0.05, 0, 0.06], rua: [0, 0.02, -0.05, -0.09], salao: [0, 0.07, -0.02, 0.05], norte: [0, -0.05, 0, -0.07], arrasta: [0, 0.17, 0, 0.19] };
const db = x => 10 ** (x / 20);

// Instrumentos de altura certa. at ataque, so largada (s), hum tremor da mão e atr atraso (ms), o oitava de casa, soa passos que uma nota soa sozinha
const fam = p => Object.keys(R).filter(k => k.length === 4 && k.startsWith(p));
export const INS = {
  gt: { a: fam('gt'), at: 0.001, so: 0.11, hum: 6, o: 64, soa: 4, ras: 13 }, gm: { a: fam('gm'), at: 0.001, so: 0.03, hum: 5, o: 57, soa: 1, ras: 9 }, vl: { a: fam('vl'), at: 0.001, so: 0.16, hum: 7, o: 57, soa: 5, ras: 16 },
  bx: { a: fam('bx'), at: 0.003, so: 0.05, hum: 4, atr: 5, o: 28, soa: 2, grave: 1 }, bs: { a: fam('bs'), at: 0.002, so: 0.04, hum: 1, o: 31, soa: 1.6, grave: 1 }, b8: { a: ['b8'], at: 0.001, so: 0.09, hum: 1, o: 29, soa: 6, grave: 1, liga: 1 },
  tc: { a: fam('tc'), at: 0.001, so: 0.18, hum: 6, o: 57, soa: 6, ras: 5 }, og: { a: fam('og'), at: 0.012, so: 0.07, hum: 4, o: 57, soa: 3 }, pa: { a: fam('pa'), at: 0.28, so: 0.5, hum: 0, o: 55, soa: 16 },
  mr: { a: fam('mr'), at: 0.001, so: 0.3, hum: 5, o: 62, soa: 4, ras: 8 }, ks: { a: fam('ks'), at: 0.001, so: 0.35, hum: 5, o: 64, soa: 5, ras: 10 }, hu: { a: fam('hu'), at: 0.001, so: 0.12, hum: 6, o: 50, soa: 3 },
  cn: { a: fam('cn'), at: 0.028, so: 0.05, hum: 6, o: 62, soa: 2 }, mt: { a: fam('mt'), at: 0.004, so: 0.07, hum: 6, o: 58, soa: 2 }, fl: { a: fam('fl'), at: 0.02, so: 0.09, hum: 6, o: 72, soa: 2, liga: 1 }, sx: { a: fam('sx'), at: 0.012, so: 0.09, hum: 8, atr: 6, o: 58, soa: 2, liga: 1 },
  co: { a: fam('co'), at: 0.06, so: 0.13, hum: 9, o: 60, soa: 3 }, cu: { a: fam('cu'), at: 0.1, so: 0.2, hum: 9, o: 60, soa: 4 }, vz: { a: fam('vz'), at: 0.035, so: 0.1, hum: 9, atr: 8, o: 62, soa: 2, liga: 1 },
  ld: { a: fam('ld'), at: 0.001, so: 0.03, hum: 1, o: 69, soa: 1.4 }, pk: { a: fam('pk'), at: 0.001, so: 0.06, hum: 2, o: 64, soa: 2, ras: 2 },
};
for (const k in INS) INS[k].a = INS[k].a.map(n => [n, R[n][3].b]).sort((a, b) => a[1] - b[1]);
// Percussão: letra do desenho → [amostra, velocidade, força]. ac = acento por semicolcheia dentro da batida
const uma = (s, r = 1) => ({ X: [s, r, 1], x: [s, r, 0.8], o: [s, r, 0.52], ',': [s, r, 0.28] });
export const KIT = {
  bk: uma('bk'), bd: uma('bd'), bh: uma('bh'), bz: uma('bz'), bp: uma('bp'), br: { ...uma('br'), a: ['br', 1.42, 0.55], A: ['br', 1.42, 0.85] }, cx: uma('cx'), cm: { ...uma('cm'), r: ['cm', 1.04, 0.36] }, cr: uma('cr'), ar: uma('ar'), pe: uma('pe'), pm: { ...uma('pm'), hum: 7 }, cl: uma('cl'), fe: { ...uma('fe'), hum: 4 }, vb: uma('vb'),
  pg: { ...uma('pg'), p: ['pm', 1, 0.75], P: ['pm', 0.93, 0.95], hum: 9 }, ch: { ...uma('ch'), a: ['ca', 1, 0.6], A: ['ca', 1, 0.85], ac: [1, 0.62, 0.84, 0.66], hum: 2 },
  sk: { X: ['sk', 1, 1], x: ['sk', 1, 0.78], o: ['sq', 1, 0.6], ',': ['sq', 1.05, 0.36], ac: [1, 0.7, 0.88, 0.74], hum: 4 }, sc: { ...uma('sc'), ac: [1, 0.7, 0.9, 0.75], hum: 6 },
  dk: { D: ['da', 1, 1], d: ['dl', 1, 0.78], u: ['dc', 1.04, 0.62], i: ['dc', 1.1, 0.38], hum: 4 }, rp: { R: ['rm', 1, 1], r: ['rs', 1, 0.7], i: ['rs', 1.1, 0.4], hum: 3 },
  ng: { G: ['ng', 1, 1], g: ['ng', 1, 0.6], M: ['nm', 1, 0.95], m: ['nm', 1, 0.56], A: ['na', 1, 0.92], a: ['na', 1, 0.52], T: ['nt', 1, 0.9], t: ['nt', 1, 0.5], B: ['nb', 1, 0.85], b: ['nb', 1, 0.48], i: ['nb', 1.3, 0.24], hum: 7, vai: 'gmabti' },
  cg: { H: ['na', 1.34, 0.95], h: ['na', 1.34, 0.56], L: ['na', 1, 0.95], l: ['na', 1, 0.56], T: ['nt', 1.18, 0.85], t: ['nt', 1.18, 0.45], B: ['nb', 1.5, 0.75], b: ['nb', 1.5, 0.4], i: ['nb', 1.7, 0.22], hum: 6, vai: 'hltbi' },
  la: { A: ['la', 1, 1], a: ['la', 1, 0.55], B: ['lb', 1, 1], b: ['lb', 1, 0.55], C: ['la', 1.31, 0.9], c: ['la', 1.31, 0.5], hum: 6 }, ag: { A: ['ag', 1.335, 0.9], a: ['ag', 1.335, 0.5], B: ['ag', 1, 1], b: ['ag', 1, 0.55], hum: 4 },
  ap: { W: ['ap', 1, 1], w: ['ac', 1, 0.9], v: ['ac', 0.94, 0.7], hum: 8 }, pu: { U: ['ps', 1, 1], u: ['ps', 1.12, 0.6], D: ['pd', 1, 0.95], d: ['pd', 1.1, 0.55], hum: 8 }, gr: { E: ['g1', 1, 1], O: ['g2', 1, 1], I: ['g3', 1, 0.9], U: ['ul', 1, 0.8], e: ['g1', 1.12, 0.7], hum: 10 },
  kt: { G: [-5, 1], M: [0, 0.95], A: [5, 0.9], S: [7, 0.9], g: [-5, 0.55], m: [0, 0.52], a: [5, 0.5], hum: 1, afina: 'kt' }, fx: { S: ['su', 1, 1], D: ['de', 1, 1], C: ['pt', 1, 1], c: ['pt', 1.12, 0.6] },
};
const cifra = s => { const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(s); if (!m) throw new Error('cifra ' + s); const ac = x => x === '#' ? 1 : x === 'b' ? -1 : 0, r = (NOTA[m[1]] + ac(m[2]) + 12) % 12; if (!CIFRA[m[3]]) throw new Error('cifra ' + s); return { r, i: CIFRA[m[3]], b: m[4] ? (NOTA[m[4]] + ac(m[5]) + 12) % 12 : r }; };
const perto = (pc, o) => { let n = Math.floor(o / 12) * 12 + pc; while (n < o - 6) n += 12; while (n > o + 5) n -= 12; return n; };
const semente = s => { let h = 7; for (const c of s) h = h * 31 + c.charCodeAt(0) | 0; return h; };

// ---------- A partitura: transforma o texto da faixa em acontecimentos, compasso a compasso ----------
export class Partitura {
  constructor(f) {
    this.f = f; this.s = semente(f.id); this.esc = ESC[f.modo]; this.canais = { fx: ['fx', -7, 0, 0.35], ...f.c }; this.secs = []; let k = 0; for (const [nome, n, h, partes, x = {}] of f.f) { this.secs.push({ nome, de: k, n, h: this.harmonia(f.h[h]), partes: partes.split(' ').filter(Boolean), ...x }); k += n; } this.n = k; this.s16 = 15 / f.bpm; this.seg = k * 16 * this.s16; this.bal = BALANCO[f.bal || 'recto']; this.d = new Map(); this.acaba = new Map();
    for (const S of this.secs) for (const p of S.partes) this.desenho(p, f.d[p]); for (const v in f.v || {}) for (const c in f.v[v]) if (c !== 'cala') this.desenho('v:' + v + c, f.v[v][c], c);
  }
  harmonia(t) { return t.split('|').map(b => b.trim().split(/\s+/).map(cifra)); }
  desenho(nome, t, canal = nome.split('/')[0]) {
    if (t === undefined) throw new Error(`${this.f.id}: falta o desenho ${nome}`); const C = this.canais[canal]; if (!C) throw new Error(`${this.f.id}: falta o canal ${canal}`); const x = { canal, tipo: '', n: 1 };
    if (KIT[C[0]]) { x.g = t.replace(/[\s|]/g, ''); x.tipo = 'p'; x.n = x.g.length / 16; }
    else if (t[0] === '~') { const m = /^~(?:\(([-\d,]+)\))?(.*)$/s.exec(t); x.tipo = 'm'; x.mais = m[1] ? m[1].split(',').map(Number) : []; x.notas = []; let p = 0; for (const q of m[2].replace(/\|/g, ' ').trim().split(/\s+/)) { const a = /^(?:(-)|([b#]?)([1-9])([',]*))(?::(\d+))?(!?)$/.exec(q); if (!a) throw new Error(`${this.f.id} ${nome}: nota ${q}`); const d = +(a[5] || 2); if (!a[1]) x.notas.push({ p, d, ac: a[2] === '#' ? 1 : a[2] === 'b' ? -1 : 0, g: +a[3] - 1, o: [...a[4]].reduce((s, c) => s + (c === "'" ? 1 : -1), 0), f: !!a[6] }); p += d; } x.n = p / 16; }
    else { x.tipo = t[0]; const g = t.slice(1).replace(/[\s|]/g, ''); x.n = g.length / 16; x.notas = []; for (let i = 0; i < g.length; i++) { const c = g[i]; if (c === '.' || c === '-') continue; let d = 1; while (g[i + d] === '-') d++; x.notas.push({ p: i, d, c }); } }
    if (x.n !== Math.floor(x.n) || !x.n) throw new Error(`${this.f.id} ${nome}: ${x.n} compassos`); this.d.set(nome, x); return x;
  }
  seccao(k) { let i = this.secs.length - 1; while (i > 0 && this.secs[i].de > k) i--; return this.secs[i]; }
  acorde(S, b, p) { const H = S.h[b % S.h.length]; return H[Math.min(H.length - 1, Math.floor(p * H.length / 16))]; }
  // Põe em ev os acontecimentos do compasso k: { t passo, ms desvio, c canal, a amostra, r velocidade, v força, n nota, d passos }
  compasso(k, ev) {
    const f = this.f, S = this.seccao(k), b = k - S.de, r = acaso(this.s + k * 7919), ult = b === S.n - 1, V = ult && S.v ? f.v[S.v] : null, cala = V?.cala?.split(' ') || [], feito = new Set(), nivel = S.g ? db(S.g) : 1;
    for (const p of S.partes) { const x = this.d.get(p); if (V && V[x.canal] !== undefined) { if (!feito.has(x.canal)) { feito.add(x.canal); this.toca(this.d.get('v:' + S.v + x.canal), S, b, 0, r, ev, 0, 16, nivel); } continue; } if (S.fora && ult && S.fora.includes(x.canal)) continue; this.toca(x, S, b, b % x.n, r, ev, 0, cala.includes(x.canal) ? 8 : 16, nivel); }
    if (V) for (const c in V) if (c !== 'cala' && !feito.has(c)) this.toca(this.d.get('v:' + S.v + c), S, b, 0, r, ev, 0, 16, nivel);
    if (!b && S.p) ev.push({ t: 0, ms: 0, c: 'fx', a: 'pt', r: 1, v: S.p, fx: 1 }); if (S.sobe && b === S.n - 1 - (S.sobe > 1 ? 1 : 0)) ev.push({ t: Math.max(0, 16 - 1.8 / this.s16 + (S.sobe > 1 ? 16 : 0)), ms: 0, c: 'fx', a: 'su', r: 1, v: 0.8, fx: 1 }); if (!b && S.desce) ev.push({ t: 0, ms: 0, c: 'fx', a: 'de', r: 1, v: S.desce, fx: 1 });
    ev.sort((a, c) => a.t + a.ms / this.s16 / 1000 - c.t - c.ms / this.s16 / 1000); return S;
  }
  toca(x, S, b, pb, r, ev, de, ate, nivel) {
    const f = this.f, C = this.canais[x.canal], o = C[5] || {}, K = KIT[C[0]], bal = this.bal, lento = o.atr || 0, tr = S.tr || 0;
    if (x.tipo === 'p') { const hum = K.hum ?? 1.2; for (let i = de; i < ate; i++) { let c = x.g[pb * 16 + i]; if (c === '.') continue; let v = 1; if (c === '?') { if (r() > 0.42) continue; c = K.vai ? K.vai[Math.floor(r() * K.vai.length)] : K.o ? 'o' : K.u ? 'u' : 'i'; v = 0.8; } const q = K[c]; if (!q) throw new Error(`${f.id} ${x.canal}: letra ${c}`); const ms = (r() + r() - 1) * hum + lento, rate = 1 + (r() - 0.5) * (hum > 3 ? 0.022 : 0.006); if (K.afina) ev.push({ t: i + bal[i & 3], ms, c: x.canal, a: K.afina, r: 2 ** ((perto(f.tom % 12, 48) + tr + q[0] - 50) / 12), v: q[1] * v * nivel }); else ev.push({ t: i + bal[i & 3], ms, c: x.canal, a: q[0], r: q[1] * rate * (o.r || 1), v: q[2] * v * nivel * (K.ac ? K.ac[i & 3] : 1) * (0.93 + r() * 0.14) }); } return; }
    const I = INS[C[0]], hum = I.hum, base = pb * 16; for (let j = 0; j < x.notas.length; j++) {
      const q = x.notas[j], p = q.p - base; if (p < de || p >= ate) continue; const ms = (r() + r() - 1) * hum + (I.atr || 0) + lento, ac = (p % 4 ? p % 2 ? 0.86 : 0.93 : p ? 0.98 : 1.03) * (0.94 + r() * 0.12) * nivel, t = p + bal[p & 3]; const poe = (n, d, v, m = 0) => ev.push({ t, ms: ms + m, c: x.canal, n: n + tr, d, v, i: I });
      if (x.tipo === 'm') { const oit = o.o ?? I.o, t0 = perto(f.tom % 12, oit), nota = g => t0 + this.esc[((g % 7) + 7) % 7] + 12 * Math.floor(g / 7), d = q.d * (o.gate ?? 0.94), v = ac * (q.f ? 1.2 : 1); const n0 = nota(q.g) + q.ac + 12 * q.o; poe(n0, d, v); if (x.mais.length) { const A = this.acorde(S, b, p), no = n => A.i.some(i => (A.r + i - n) % 12 === 0); x.mais.forEach((m, i) => { let n1 = nota(q.g + m) + 12 * q.o; if (no(n0) && !no(n1)) for (let k = 3; k < 10; k++) if (no(n0 - k)) { n1 = n0 - k; break; } poe(n1, d, v * 0.72, 4 + i * 3); }); } }
      else if (x.tipo === '_') { const A = this.acorde(S, b, p), lo = o.o ?? I.o; let n = A.b; while (n < lo) n += 12; while (n >= lo + 12) n -= 12; const seg = () => { const L = S.h.length, H = S.h[b % L], u = Math.floor(p * H.length / 16) + 1; return u < H.length ? H[u] : S.h[(b + 1) % L][0]; }; const alvo = () => { let m = seg().b; while (m < lo) m += 12; while (m >= lo + 12) m -= 12; return m; }; const c = q.c, terca = A.i.includes(3) ? 3 : A.i.includes(5) && !A.i.includes(4) ? 5 : 4, set = A.i.includes(11) ? 11 : A.i.includes(9) ? 9 : 10; const nn = c === 'c' ? alvo() - 1 : c === 'k' ? alvo() + 1 : c === 'w' ? alvo() - 2 : n + { 1: 0, 2: 2, 3: terca, 4: 5, 5: 7, 6: 9, 7: set, 8: 12, 9: 14, v: -5, u: -12 }[c]; if (!(nn > 0)) throw new Error(`${f.id} ${x.canal}: baixo ${c}`); poe(nn, q.d > 1 ? q.d * 0.96 : Math.min(I.soa, 1.05) * (o.gate ?? 1), ac); }
      else { const A = this.acorde(S, b, p), lo = o.o ?? I.o - 5; if (x.tipo === '#') { const i = +q.c - 1; if (!(i >= 0)) throw new Error(`${f.id} ${x.canal}: arpejo ${q.c}`); poe(this.voz(A, lo, i), Math.max(q.d, o.soa ?? I.soa), ac); } else { const n = Math.min(o.z || 4, Math.max(3, A.i.length)), v = ac * ({ X: 1.12, x: 0.92, o: 0.62, u: 0.7 }[q.c] ?? 0.9) / Math.sqrt(n / 1.6), d = q.d > 1 ? q.d * 0.97 : o.gate ?? 0.9, ras = o.ras ?? I.ras ?? 0; for (let i = 0; i < n; i++) poe(this.voz(A, lo, q.c === 'u' ? n - 1 - i : i), d, v * (0.92 + r() * 0.16), i * ras); } }
    }
  }
  // A nota i do acorde, a contar da primeira acima de lo: assim as mãos quase não saem do sítio
  voz(A, lo, i) { const L = A.i.length, pcs = A._ ||= A.i.map(x => (A.r + x) % 12).sort((a, b) => a - b); let n = 0, m = lo; for (; ; m++) { const pc = m % 12; if (pcs.includes(pc)) { if (n === i) return m; n++; } if (n > 40 + L) return m; } }
  amostras() { const s = new Set(['pt', 'su', 'de']); for (const c in this.canais) { const i = this.canais[c][0]; if (INS[i]) INS[i].a.forEach(a => s.add(a[0])); else for (const q of Object.values(KIT[i])) if (Array.isArray(q) && typeof q[0] === 'string') s.add(q[0]); if (KIT[i]?.afina) s.add(KIT[i].afina); } return [...s]; }
}
const LIVRO = new Map(); export const partitura = f => { let p = LIVRO.get(f.id); if (!p) LIVRO.set(f.id, p = new Partitura(f)); return p; };

// ---------- Amostras prontas ----------
export class Banco {
  constructor() { this.m = new Map(); this.bytes = 0; }
  poe(nome, x) { const b = new AudioBuffer({ length: x.a.length, numberOfChannels: 1, sampleRate: x.sr }); b.copyToChannel(x.a, 0); this.m.set(nome, { b, n: x.b, l: x.l }); this.bytes += x.a.byteLength; }
  tem(L) { for (const n of L) if (!this.m.has(n)) return false; return true; }
}
// Sala pequena com madeira e gente: a mesma para toda a música
export function sala(ctx, seg = 1.25, brilho = 5200, seed = 5) { const sr = ctx.sampleRate, n = Math.round(seg * sr), b = ctx.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const a = b.getChannelData(c), r = acaso(seed + c * 77), pre = Math.round(0.014 * sr); let y = 0, e = 0; for (let i = pre; i < n; i++) { const t = (i - pre) / sr, k = 1 - Math.exp(-6.283 * (900 + brilho * Math.exp(-t / 0.22)) / sr); y += k * ((r() * 2 - 1) * Math.exp(-6.9 * t / seg) - y); a[i] = y; } for (const [t, g] of [[0.017, 0.5], [0.023, 0.42], [0.031, 0.36], [0.041, 0.3], [0.053, 0.24]]) a[Math.round((t + c * 0.0017 + r() * 0.002) * sr)] += g * (r() < 0.5 ? 1 : -1) * 0.25; for (let i = 0; i < n; i++) e += a[i] * a[i]; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) a[i] *= e; } return b; }
// Curva da mesa: direita até 0,62 e a dobrar com calma daí para cima; nenhum pico passa de 0,82 (a sala ainda se junta depois)
let CURVA; const curva = () => { if (CURVA) return CURVA; const n = 4097, c = CURVA = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 2, a = Math.abs(x), y = a < 0.62 ? a : 0.62 + 0.2 * Math.tanh((a - 0.62) / 0.2); c[i] = Math.sign(x) * y; } return c; };

// ---------- Tocar uma faixa ----------
export class Tocador {
  // t0: hora do áudio a que a faixa começa (pode ser no passado: entra a meio). rev: entrada da sala. leve: sem estéreo nem efeitos, para colunas longe
  constructor(ctx, banco, faixa, destino, { t0 = ctx.currentTime + 0.05, rev = null, leve = false, ganho = 1 } = {}) {
    this.ctx = ctx; this.banco = banco; this.f = faixa; this.p = partitura(faixa); this.s16 = this.p.s16; this.t0 = t0; this.k = Math.max(0, Math.floor((ctx.currentTime - t0) / (16 * this.s16))); this.ev = []; this.i = 0; this.tb = 0; this.fimT = t0 + this.p.seg; this.ultimo = 0; this.leve = leve; this.acabou = false; this.n = 0; const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
    this.sai = G(ganho); const cl = ctx.createWaveShaper(); cl.curve = curva(); this.soma = G(db(faixa.nivel ?? -6) * 0.5); this.soma.connect(cl).connect(this.sai).connect(destino); this.mel = ctx.createBiquadFilter(); this.mel.type = 'lowpass'; this.mel.frequency.value = 20000; this.mel.Q.value = 0.8; this.bomba = G(1); this.mel.connect(this.bomba).connect(this.soma);
    if (rev && !leve) { this.rev = G(1); this.rev.connect(rev); } this.canal = {};
  }
  strip(nome) {
    let c = this.canal[nome]; if (c) return c; const [ins, g, pan = 0, rv = 0, ec = 0, o = {}] = this.p.canais[nome], X = this.ctx, I = INS[ins]; c = this.canal[nome] = { e: X.createGain(), ins, uv: 0, un: 0, uf: 0 }; c.e.gain.value = db(g) * (pan && !this.leve ? 1.414 : 1); let s = c.e; const fil = (t, f) => { const b = X.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = 0.6; s.connect(b); s = b; }; if (o.hp) fil('highpass', o.hp); if (o.lp) fil('lowpass', o.lp);
    const bus = I && !I.grave && !o.seco || o.mel ? this.mel : o.bomba ? this.bomba : this.soma; if (pan && !this.leve) { const p = X.createStereoPanner(); p.pan.value = Math.max(-0.82, Math.min(0.82, pan * 1.75)); s.connect(p).connect(bus); } else s.connect(bus);
    if (rv && this.rev) { const v = X.createGain(); v.gain.value = rv * 0.72; s.connect(v).connect(this.rev); } if (ec && !this.leve) { const v = X.createGain(); v.gain.value = ec; s.connect(v).connect(this.eco()); } return c;
  }
  eco() { if (this.ecoE) return this.ecoE; const X = this.ctx, d = this.ecoE = X.createDelay(1.2), fb = X.createGain(), lp = X.createBiquadFilter(), p = X.createStereoPanner(); d.delayTime.value = this.s16 * (this.f.eco || 3); lp.type = 'lowpass'; lp.frequency.value = 2600; fb.gain.value = 0.36; p.pan.value = 0.25; d.connect(lp); lp.connect(fb).connect(d); lp.connect(p).connect(this.soma); return d; }
  // Marca tudo o que cai antes de «ate». Notas que já passaram (o jogo engasgou) ficam para trás em vez de se atropelarem
  // Depois da hora «lim» só marca o que está mesmo a cair: o resto fica para o fotograma seguinte (o primeiro toque de cada instrumento custa a montar)
  agenda(ate, lim = Infinity) {
    const agora = this.ctx.currentTime, cedo = agora + 0.3, fica = t => t > ate || (t > cedo && performance.now() > lim); for (let voltas = 0; voltas < 4000; voltas++) {
      if (this.i >= this.ev.length) { const tb = this.t0 + this.k * 16 * this.s16; if (this.k >= this.p.n) { this.acabou = true; return; } if (fica(tb - 0.03)) return; this.ev.length = 0; this.i = 0; this.tb = tb; const S = this.p.compasso(this.k, this.ev); if (S !== this.S || this.k === S.de) { this.S = S; this.filtro(S, tb); } this.k++; if (!this.ev.length) continue; }
      const e = this.ev[this.i], t = this.tb + e.t * this.s16 + e.ms / 1000; if (fica(t)) return; this.i++; if (t < agora - 0.004) continue; this.nota(e, Math.max(t, agora));
    }
  }
  filtro(S, tb) { const q = this.mel.frequency, t = Math.max(tb, this.ctx.currentTime); if (S.f) { const fim = this.t0 + (S.de + S.n) * 16 * this.s16, u = Math.min(1, Math.max(0, (t - this.t0 - S.de * 16 * this.s16) / (S.n * 16 * this.s16))); q.setValueAtTime(S.f[0] * (S.f[1] / S.f[0]) ** u, t); q.exponentialRampToValueAtTime(S.f[1], fim); this.filtrado = 1; } else if (this.filtrado) { q.setValueAtTime(20000, t); this.filtrado = 0; } }
  nota(e, t) {
    const X = this.ctx, c = this.strip(e.c), B = this.banco.m, s = X.createBufferSource(), g = X.createGain(); let fim;
    if (e.i) { const L = e.i.a; let m = L[0], dm = 1e9; for (const a of L) { const d = Math.abs(a[1] - e.n + 1.5); if (d < dm) { dm = d; m = a; } } const q = B.get(m[0]); if (!q) return; const r = 2 ** ((e.n - q.n) / 12), I = e.i, d = Math.max(0.03, e.d * this.s16); s.buffer = q.b; if (q.l) { s.loop = true; s.loopStart = q.l[0]; s.loopEnd = q.l[1]; } if (I.liga && c.uf > t - 0.05 && Math.abs(c.un - e.n) < 8 && c.un !== e.n) { s.playbackRate.setValueAtTime(r * 2 ** ((c.un - e.n) / 12), t); s.playbackRate.exponentialRampToValueAtTime(r, t + 0.055); } else s.playbackRate.value = r; c.un = e.n; c.uf = t + d; const G = g.gain; if (I.at > 0.004) { G.setValueAtTime(0.0001, t); G.linearRampToValueAtTime(e.v, t + Math.min(I.at, d * 0.8)); } else G.setValueAtTime(e.v, t); G.setTargetAtTime(0, t + d, I.so / 4); fim = t + d + I.so * 1.7; s.start(t, q.l && I.at > 0.05 ? (e.n * 0.137) % 0.9 : 0); s.stop(fim); }
    else { const q = B.get(e.a); if (!q) return; s.buffer = q.b; s.playbackRate.value = e.r; g.gain.value = e.v; s.start(t); fim = t + q.b.duration / e.r; if (this.f.bomba && e.c === 'bombo') { const G = this.bomba.gain; G.setTargetAtTime(1 - this.f.bomba, t, 0.005); G.setTargetAtTime(1, t + 0.05, 0.075); } }
    s.connect(g).connect(c.e); if (fim > this.ultimo) this.ultimo = fim; this.n++;
  }
  // Onde vai a música à hora t do áudio
  onde(t) { const x = Math.max(0, t - this.t0) / this.s16; return { passo: Math.floor(x) & 15, fase: x / 4 % 1, compasso: Math.floor(x / 16), seg: t - this.t0 }; }
  volume(v, k = 0.08) { if (v === this.uv || !Number.isFinite(v)) return; this.uv = v; this.sai.gain.setTargetAtTime(v, this.ctx.currentTime, k); this.rev?.gain.setTargetAtTime(v, this.ctx.currentTime, k); }
  // Sai com jeito: apaga o som e só se desliga quando a última nota marcada acabar
  cala(seg = 0.25) { if (this.morto) return; this.morto = true; this.acabou = true; this.volume(0, seg / 4); this.fimT = Math.max(this.ctx.currentTime + seg * 1.5, this.ultimo + 0.05); }
  limpa(t) { if (t < Math.max(this.fimT, this.ultimo) + (this.morto ? 0 : 1.6)) return false; this.sai.disconnect(); this.rev?.disconnect(); this.ecoE?.disconnect(); return true; }
}
