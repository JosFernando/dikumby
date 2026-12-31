// O horário dos comboios. Anda pelo relógio da cidade: toda a gente vê o mesmo comboio no mesmo sítio, sem nada ir pela rede.
// Há dois, em linha única, que se cruzam sempre na Textang. Só contas.
import { FIO, COMPRIDA, ESTACOES, PASSAGENS } from './traco.js';

const VMAX = 17, AC = 0.75, LAT = 1.75, DS = 2; // m/s, m/s², aperto nas curvas, passo da conta
export const CARRO = 15.6, NC = 3, MEIO = CARRO * NC / 2; // comprimento de cada carruagem com o engate, quantas, e meio comboio
const N = Math.ceil(COMPRIDA / DS) + 1, lim = new Float32Array(N).fill(VMAX);
{ // velocidade que cada curva deixa
  const R = FIO.map((p, i) => { const a = FIO[Math.max(0, i - 2)], b = FIO[Math.min(FIO.length - 1, i + 2)], u = [p[0] - a[0], p[2] - a[2]], v = [b[0] - p[0], b[2] - p[2]], lu = Math.hypot(...u), lv = Math.hypot(...v); if (!lu || !lv) return 1e4; const s = Math.abs(u[0] * v[1] - u[1] * v[0]) / (lu * lv); return s < 1e-3 ? 1e4 : (lu + lv) / 2 / Math.asin(Math.min(1, s)); });
  for (const [i, p] of FIO.entries()) { const v = Math.max(7, Math.sqrt(LAT * R[i])); for (let k = Math.max(0, Math.floor((p[3] - MEIO) / DS)); k <= Math.min(N - 1, Math.ceil((p[3] + MEIO) / DS)); k++) if (v < lim[k]) lim[k] = v; }
}
// Tempo de cada troço entre estações, a contar do arranque: t[k] para s0 + k·DS
const troco = (a, b) => { const n = Math.max(2, Math.round((b - a) / DS)), h = (b - a) / n, v = new Float32Array(n + 1), T = new Float32Array(n + 1); for (let k = 0; k <= n; k++) v[k] = lim[Math.min(N - 1, Math.round((a + k * h) / DS))]; v[0] = v[n] = 0; for (let k = 1; k <= n; k++) v[k] = Math.min(v[k], Math.sqrt(v[k - 1] ** 2 + 2 * AC * h)); for (let k = n - 1; k >= 0; k--) v[k] = Math.min(v[k], Math.sqrt(v[k + 1] ** 2 + 2 * AC * h)); for (let k = 1; k <= n; k++) T[k] = T[k - 1] + h / Math.max(0.35, (v[k] + v[k - 1]) / 2); return { a, b, n, h, T, dura: T[n] }; };
const E = ESTACOES.map(e => e.s), TR = [troco(E[0], E[1]), troco(E[1], E[2]), troco(E[2], E[3])], PARA = 13, NOTERMO = 16, X = TR[1].dura + PARA + TR[2].dura, M = Math.max(TR[0].dura, X);
export const MEIACICLO = Math.ceil(M + PARA + M + NOTERMO), CICLO = MEIACICLO * 2;
// As etapas de um comboio num ciclo: [de, até, tipo, ...]. Sai do Bungo aos 0 s e de Viana a meio
const ET = []; { let t = 0; const anda = (k, dir) => { ET.push({ de: t, ate: t + TR[k].dura, k, dir }); t += TR[k].dura; }, fica = (e, ate, dir) => { ET.push({ de: t, ate, e, dir }); t = ate; };
  anda(0, 1); fica(1, M + PARA, 1); anda(1, 1); fica(2, t + PARA, 1); anda(2, 1); fica(3, MEIACICLO, -1); anda(2, -1); fica(2, t + PARA, -1); anda(1, -1); fica(1, MEIACICLO + M + PARA, -1); anda(0, -1); fica(0, CICLO, 1); }
const tempo = (T, k) => { const t = (T / 1000 + k * MEIACICLO) % CICLO; return t < 0 ? t + CICLO : t; }, suave = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
// Onde está o comboio k (0 ou 1) à hora T (ms): s do meio, v com sinal, dir (1 = para Viana), est (parado em…), porta 0…1, falta (s para arrancar), prox
export function estado(k, T, o = {}) {
  const t = tempo(T, k); let e = ET[ET.length - 1]; for (const q of ET) if (t < q.ate) { e = q; break; } o.dir = e.dir; o.t = t;
  if (e.e !== undefined) { o.s = E[e.e]; o.v = 0; o.est = e.e; o.falta = e.ate - t; o.porta = Math.min(suave((t - e.de - 0.8) / 1.1), suave((e.ate - t - 1.4) / 1.1)); o.prox = e.e + e.dir; if (o.prox < 0 || o.prox > 3) o.prox = e.e; o.chega = 0; return o; }
  const q = TR[e.k], u = e.dir > 0 ? t - e.de : e.ate - t; let a = 0, b = q.n; while (b - a > 1) { const m = (a + b) >> 1; if (q.T[m] <= u) a = m; else b = m; } const d = q.T[b] - q.T[a]; o.s = q.a + (a + (d ? (u - q.T[a]) / d : 0)) * q.h; o.v = d ? e.dir * q.h / d : 0; o.est = null; o.porta = 0; o.falta = 0; o.prox = e.dir > 0 ? e.k + 1 : e.k; o.chega = e.ate - t; return o;
}
// Quando é que o comboio 0 tapa cada passagem, no ciclo dele: [[de, até], …]
const quando = (s, dir) => { for (const e of ET) if (e.k !== undefined && e.dir === dir) { const q = TR[e.k]; if (s >= q.a && s <= q.b) { const u = q.T[Math.max(0, Math.min(q.n, Math.round((s - q.a) / q.h)))]; return dir > 0 ? e.de + u : e.ate - u; } } const e = ET.find(e => e.dir === dir && e.k !== undefined); return s < E[0] ? (dir > 0 ? 0 : ET.find(q => q.k === 0 && q.dir < 0).ate) : e.de; };
export const AVISO = 12; // segundos de campainha antes de o comboio chegar
const JAN = PASSAGENS.map(p => [1, -1].map(dir => { const L = MEIO + 1.5, c = p.hw + 2; return [quando(p.s - dir * (L + c), dir) - AVISO, quando(p.s + dir * (L + c), dir) + 0.8]; }));
// 0 aberta; > 0 fechada (há quantos segundos está a fechar)
export function fechada(i, T) { let r = 0; for (let k = 0; k < 2; k++) { const t = tempo(T, k); for (const [a, b] of JAN[i]) for (const d of [0, CICLO, -CICLO]) if (t + d >= a && t + d <= b) r = Math.max(r, t + d - a + 0.001); } return r; }
// Segundos até ao próximo comboio parar na estação e, em cada sentido
export function proximo(e, dir, T) { let m = 1e9; for (let k = 0; k < 2; k++) { const t = tempo(T, k); for (const q of ET) if (q.e === e && (q.dir === dir || e === 0 || e === 3)) { if (t >= q.de && t < q.ate - 3) return 0; let d = q.de - t; if (d < 0) d += CICLO; m = Math.min(m, d); } } return m; }
