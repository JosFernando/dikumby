// Os circuitos da Liga das Ruas: por onde passam, a linha que um bom piloto faria (abre, corta por dentro, volta a abrir) e a velocidade a que se
// aguenta cada curva. Tudo sai das ruas da cidade: aqui só está escrito o sítio dos cruzamentos por onde cada circuito passa.
import { SURF } from '../vehicle.js';
import { clamp } from '../util.js';
import { PARTIDA as RISCO, linha } from './autodromo.js';
const { hypot, sqrt, abs, min, max, round, floor, atan2 } = Math;

export const D = 3; // metros entre dois pontos da linha
// nos: ao pé de cada cruzamento, na ordem em que se passa; fecha: volta ao princípio; voltas: as de uma corrida
export const PISTAS = [
  { id: 'marginal', t: [106.4, 102.7, 85.3], nome: 'Volta da Marginal', bairro: 'Ingombotas', fecha: true, voltas: 2, d: 'Rectas largas na Marginal, cantos apertados na Baixa', nos: [[-340, -120], [-340, 0], [-340, 120], [-340, 240], [-230, 240], [-120, 240], [-120, 120], [0, 120], [0, 0], [0, -120], [-120, -120], [-120, -240], [0, -240], [0, -360], [-120, -360], [-230, -360], [-340, -360], [-340, -240]] },
  { id: 'talatona', t: [46.3, 45.5, 38.5], nome: 'Circuito de Talatona', bairro: 'Talatona', fecha: true, voltas: 3, d: 'Curto e às voltas: ganha quem trava bem', nos: [[770, 1130], [770, 1230], [870, 1230], [870, 1330], [970, 1330], [970, 1230], [970, 1130], [870, 1130]] },
  { id: 'kilamba', t: [59.8, 59.2, 50.2], nome: 'Quarteirões do Kilamba', bairro: 'Kilamba', fecha: true, voltas: 2, d: 'Doze cantos entre os prédios, sem descanso', nos: [[1290, 715], [1375, 715], [1460, 715], [1545, 715], [1545, 800], [1545, 885], [1460, 885], [1460, 800], [1375, 800], [1375, 885], [1290, 885], [1290, 800]] },
  { id: 'hoji', t: [120.2, 118.7, 96.8], nome: 'Volta do Hoji-ya-Henda', bairro: 'Cazenga', fecha: true, voltas: 2, d: 'Avenida abaixo, musseque acima', nos: [[695, -460], [695, -345], [695, -230], [695, -115], [695, 0], [810, 0], [810, -115], [925, -115], [925, 0], [1040, 0], [1040, -115], [1040, -230], [1040, -345], [925, -345], [925, -460], [1040, -460], [1040, -575], [925, -575], [810, -575], [695, -575]] },
  { id: 'zango', t: [54, 54.5, 44], nome: 'Poeira do Zango', bairro: 'Zango', fecha: true, voltas: 3, partida: 315, d: 'Terra batida: o carro foge, aguenta-o', nos: [[1420, -250], [1480, -250], [1480, -330], [1540, -330], [1540, -250], [1540, -170], [1540, -90], [1480, -90], [1480, -170], [1420, -170]] },
  { id: 'ilha', t: [63.8, 59, 45.4], nome: 'Do Farol à Baixa', bairro: 'Ilha do Cabo', fecha: false, voltas: 1, d: 'Ilha fora, com o mar ao lado, sempre a fundo', nos: [[-640, -548], [-340, 480], [-340, 360], [-340, 240], [-340, 120], [-340, 0], [-340, -120], [-340, -240], [-340, -360], [-340, -480]] },
  { id: 'expresso', t: [72.4, 68.4, 53.9], nome: 'Expresso de Luanda', bairro: 'Via Expressa', fecha: false, voltas: 1, d: 'Quase três quilómetros de via rápida: conta o motor', nos: [[940, -850], [1346, -722], [1372, -575], [1370, -170], [1238, 465], [1215, 715], [1196, 910], [1110, 1330], [860, 1420]] },
  { id: 'grande', t: [106.8, 101.8, 82.1], nome: 'Grande Volta de Luanda', bairro: 'Baixa e Samba', fecha: true, voltas: 1, d: 'A prova da Coroa: Marginal, Samba e subida', nos: [[-340, 480], [-190, 885], [232, 925], [462, 1046], [668, 985], [700, 480], [470, 600], [340, 480], [230, 480], [120, 480], [0, 480], [-120, 480], [-230, 480]] },
  // O Autódromo da Banda: a pista própria, com as mesmas curvas para carros e para motas. A segunda é gémea da primeira (irma) e não tem arco seu
  { id: 'autodromo', t: [56, 54.5, 45], nome: 'Autódromo da Banda', bairro: 'Ao lado do 11 de Novembro', fecha: true, voltas: 3, partida: RISCO, linha, d: 'Pista própria: esses, gancho e uma recta de quase 400 metros' },
  { id: 'motodromo', t: [0, 0, 0, 65.5, 49], irma: 'autodromo', motas: true, nome: 'Autódromo · motas', bairro: 'Ao lado do 11 de Novembro', fecha: true, voltas: 3, partida: RISCO, linha, d: 'De capacete e joelho perto do chão' },
  { id: 'kartodromo', t: [0, 0, 0, 0, 0, 55], irma: 'autodromo', pista: 'kart', nome: 'Autódromo · karts', bairro: 'Ao lado do 11 de Novembro', fecha: true, voltas: 2, partida: RISCO, linha, d: 'Rente ao chão, roda com roda' },
  { id: 'formula', t: [0, 0, 0, 0, 0, 0, 40], irma: 'autodromo', pista: 'monolugar', nome: 'Autódromo · monolugares', bairro: 'Ao lado do 11 de Novembro', fecha: true, voltas: 4, partida: RISCO, linha, d: 'Asas, pneus largos e travagens no último metro' },
];
const ACEL = 9.81, BORDA = 1.9, TRAVA = 7.2;

// A pista toda, feita aos bocados (cada yield é uma pausa possível): x, z, y (chão), s (metros desde a partida), nx, nz (o lado), w (quanto a rua
// dá para cada lado da linha do meio), cx, cz (a linha do meio), k (curvatura, com sinal), v (velocidade), t (se está na recta), g (aderência)
export function* traca(g, def) {
  if (def.linha) return yield* pista(g, def.linha().map(p => [p[0], p[1], p[2], 1]), def);
  const R = g.traffic.roads, c = g.city, N = c.nodes, C = []; for (const [x, z] of def.nos) { const n = R.nearest(x, z), u = C[C.length - 1]; if (u === undefined) C.push(n); else if (n !== u) C.push(...R.caminho(u, n).slice(1)); } if (def.fecha) C.push(...R.caminho(C[C.length - 1], C[0]).slice(1)); yield;
  /* a linha do meio da rua, de cruzamento em cruzamento */
  const L = []; for (let i = 1; i < C.length; i++) { let e = null; for (const id of N[C[i - 1]].e) { const o = c.edges[id]; if (R.other(o, C[i - 1]) === C[i] && (!e || o.len < e.len)) e = o; } if (!e) return null; const P = e.a === C[i - 1] ? e.pts : [...e.pts].reverse(); for (const p of P) { const u = L[L.length - 1]; if (!u || hypot(u[0] - p[0], u[1] - p[2]) > 0.6) L.push([p[0], p[2], e.hw, e.dirt ? SURF.dirt[0] : 1]); else u[2] = min(u[2], e.hw); } }
  return yield* pista(g, L, def);
}
// A partir de uma linha de pontos [x, z, meia largura, aderência] (ou só [x, z], e a largura sai da rua que lá estiver)
export function* pista(g, L, def) {
  const c = g.city, fecha = !!def.fecha; if (fecha && hypot(L[0][0] - L[L.length - 1][0], L[0][1] - L[L.length - 1][1]) < 0.6) L.pop(); const M = []; let resto = 0; const m = L.length; /* de três em três metros */
  for (let i = 0; i < (fecha ? m : m - 1); i++) { const a = L[i], b = L[(i + 1) % m], l = hypot(b[0] - a[0], b[1] - a[1]); let u = resto; for (; u < l; u += D) M.push([a[0] + (b[0] - a[0]) * u / l, a[1] + (b[1] - a[1]) * u / l, b[2] ?? larg(g, a, b), b[3] ?? 1]); resto = u - l; }
  /* a partida: a meio da primeira recta, e a grelha cabe toda atrás dela */ const p0 = round((def.partida ?? 60) / D); const tira = M.splice(0, p0); if (fecha) M.push(...tira); const n = M.length, i_ = fecha ? i => (i % n + n) % n : i => clamp(i, 0, n - 1);
  const X = Float64Array.from(M, p => p[0]), Z = Float64Array.from(M, p => p[1]), W = Float64Array.from(M, (p, i) => max(1, min(p[2], M[i_(i - 1)][2], M[i_(i + 1)][2]) - BORDA)), px = X.slice(), pz = Z.slice(); yield;
  /* a linha do piloto: uma régua que se dobra o menos possível sem sair da rua. Nos circuitos abertos as pontas ficam presas */
  const prende = i => { let b = 1e9, d0 = 1, w = 0, bx = 0, bz = 0; for (let j = i - 5; j < i + 5; j++) { if (!fecha && (j < 0 || j > n - 2)) continue; const a = i_(j), q = i_(j + 1), dx = X[q] - X[a], dz = Z[q] - Z[a], t = clamp(((px[i] - X[a]) * dx + (pz[i] - Z[a]) * dz) / (dx * dx + dz * dz || 1), 0, 1), x = X[a] + dx * t, z = Z[a] + dz * t, d = hypot(px[i] - x, pz[i] - z), l = min(W[a], W[q]); if (d - l < b) { b = d - l; d0 = d; w = l; bx = x; bz = z; } } if (b > 0) { px[i] = bx + (px[i] - bx) / d0 * w; pz[i] = bz + (pz[i] - bz) / d0 * w; } };
  for (let k = 0, N = def.recta ? 24 : 420; k < N; k++) { /* numa recta anda-se pelo meio: só se alisa */ const forca = k < 60 ? 0 : 1; for (let i = fecha ? 0 : 2; i < (fecha ? n : n - 2); i++) { const a = i_(i - 1), b = i_(i + 1); if (forca) { const e = i_(i - 2), f = i_(i + 2); px[i] += 0.8 * ((4 * (px[a] + px[b]) - px[e] - px[f]) / 6 - px[i]); pz[i] += 0.8 * ((4 * (pz[a] + pz[b]) - pz[e] - pz[f]) / 6 - pz[i]); } else { px[i] = (px[a] + px[b]) / 2; pz[i] = (pz[a] + pz[b]) / 2; } if (k % 3 === 2 || k > 400) prende(i); } if (k % 12 === 11) yield; }
  const f = () => new Float32Array(n), P = { def, n, fecha, x: Float32Array.from(px), z: Float32Array.from(pz), cx: Float32Array.from(X), cz: Float32Array.from(Z), w: Float32Array.from(W), y: f(), s: f(), l: f(), tx: f(), tz: f(), k: f(), v: f(), g: Float32Array.from(M, p => p[3]) }; yield;
  let s = 0; for (let i = 0; i < n; i++) { const b = i_(i + 1), a = i_(i - 1); P.s[i] = s; P.l[i] = !fecha && i === n - 1 ? 0 : hypot(px[b] - px[i], pz[b] - pz[i]); s += P.l[i]; const dx = px[b] - px[a], dz = pz[b] - pz[a], l = hypot(dx, dz) || 1; P.tx[i] = dx / l; P.tz[i] = dz / l; P.y[i] = c.ground(px[i], pz[i]); if (i % 50 === 49) yield; } P.L = s;
  /* curvatura pela circunferência que passa por três pontos afastados de seis metros; mais do que 230 km/h ninguém precisa */
  for (let i = 0; i < n; i++) { const a = i_(i - 2), b = i_(i + 2), x1 = px[i] - px[a], z1 = pz[i] - pz[a], x2 = px[b] - px[i], z2 = pz[b] - pz[i], l1 = hypot(x1, z1), l2 = hypot(x2, z2), l3 = hypot(px[b] - px[a], pz[b] - pz[a]); P.k[i] = l1 * l2 * l3 ? 2 * (z1 * x2 - x1 * z2) / (l1 * l2 * l3) : 0; }
  /* no alto de uma lomba, a chegar a uma curva, o carro fica leve e agarra menos: conta como se a curva fosse mais apertada */
  const Y = new Float64Array(n); for (let i = 0; i < n; i++) { let q = 0; for (let j = -2; j <= 2; j++) q += P.y[i_(i + j)]; Y[i] = q / 5; } const lomba = i => { const a = i_(i - 4), b = i_(i + 4), h = hypot(px[b] - px[a], pz[b] - pz[a]) / 2 || 1; const c = max(0, (2 * Y[i] - Y[a] - Y[b]) / (h * h)); if (!c) return 0; let K = 0; for (let j = 0; j < 16; j++) K = max(K, abs(P.k[i_(i + j)])); return c * min(1, K / 0.003); };
  for (let i = 0; i < n; i++) { const K = max(abs(P.k[i]), abs(P.k[i_(i - 1)]), abs(P.k[i_(i + 1)])) + 0.9 * max(lomba(i), lomba(i_(i + 2)), lomba(i_(i - 2))); P.v[i] = min(64, sqrt(ACEL * P.g[i] / max(K, 1e-4))); } for (let r = 0; r < (fecha ? 2 : 1); r++) for (let i = n - 1; i >= 0; i--) { const b = i_(i + 1); if (b !== i) P.v[i] = min(P.v[i], sqrt(P.v[b] ** 2 + 2 * TRAVA * P.g[i] * P.l[i])); }
  /* cantos: onde a linha vira a sério. Servem para as chapas com setas */
  P.cantos = []; for (let i = 0; i < n; i++) if (abs(P.k[i]) > 0.024 && abs(P.k[i]) >= abs(P.k[i_(i - 1)]) && abs(P.k[i]) > abs(P.k[i_(i + 1)])) { const u = P.cantos[P.cantos.length - 1]; if (u && i - u.i < 8) { if (abs(P.k[i]) > abs(u.k)) { u.i = i; u.k = P.k[i]; } } else P.cantos.push({ i, k: P.k[i] }); }
  P.i_ = i_; return P;
}
const larg = (g, a, b) => { const E = g.traffic.roads.nearestEdge((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return E && E.d < 8 ? E.e.hw : 6; };

// Onde vai quem está em (x, z), sabendo o ponto da linha onde ia (i0): devolve em o o ponto i, os metros s desde a partida, o desvio para o lado e a
// distância. Só se procura perto de onde se estava: quem corta caminho por outra rua não anda para a frente
export function onde(P, x, z, i0, o = {}, janela = 12) {
  let b = 1e9, bi = i0; for (let j = -4; j <= janela; j++) { const i = P.i_(i0 + j), d = (P.x[i] - x) ** 2 + (P.z[i] - z) ** 2; if (d < b) { b = d; bi = i; } } const dx = x - P.x[bi], dz = z - P.z[bi]; o.i = bi; o.lado = dx * P.tz[bi] - dz * P.tx[bi]; o.d = !P.fecha && (!bi || bi === P.n - 1) ? abs(o.lado) : sqrt(b); o.s = P.s[bi] + clamp(dx * P.tx[bi] + dz * P.tz[bi], !P.fecha && !bi ? -120 : -D, !P.fecha && bi === P.n - 1 ? 60 : D); return o;
}
// Conta os metros de quem corre desde a partida, volta a volta. q guarda { i, s, volta, m, w }; quem ainda está atrás do risco leva metros a menos
export function situa(P, q, x, z) { const e = maisPerto(P, x, z), w = onde(P, x, z, e.i, q.w ||= {}); q.i = e.i; q.s = w.s; q.volta = P.fecha && w.s > P.L / 2 ? -1 : 0; q.m = q.volta * P.L + w.s; return w; }
export function mede(P, q, x, z) { const w = onde(P, x, z, q.i, q.w ||= {}); q.i = w.i; if (P.fecha) { if (w.s - q.s < -P.L / 2) q.volta++; else if (w.s - q.s > P.L / 2) q.volta--; } q.s = w.s; q.m = q.volta * P.L + w.s; return w; }
// O ponto da linha mais perto, procurando em toda
export function maisPerto(P, x, z) { let b = 1e9, bi = 0; for (let i = 0; i < P.n; i++) { const d = (P.x[i] - x) ** 2 + (P.z[i] - z) ** 2; if (d < b) { b = d; bi = i; } } return { i: bi, d: sqrt(b) }; }
// O ponto que fica d metros à frente (ou atrás, se d for negativo) da partida ou de outro ponto, com o desvio pedido
export function ponto(P, s, lado = 0, o = {}) { const L = P.L; let u = P.fecha ? (s % L + L) % L : clamp(s, -80, L); if (u < 0) { o.x = P.x[0] + P.tx[0] * u; o.z = P.z[0] + P.tz[0] * u; o.tx = P.tx[0]; o.tz = P.tz[0]; o.i = 0; } else { let a = 0, b = P.n; while (b - a > 1) { const m = (a + b) >> 1; if (P.s[m] <= u) a = m; else b = m; } const q = P.i_(a + 1), f = P.l[a] ? clamp((u - P.s[a]) / P.l[a], 0, 1) : 0; o.i = a; o.x = P.x[a] + (P.x[q] - P.x[a]) * f; o.z = P.z[a] + (P.z[q] - P.z[a]) * f; o.tx = P.tx[a] + (P.tx[q] - P.tx[a]) * f; o.tz = P.tz[a] + (P.tz[q] - P.tz[a]) * f; const h = hypot(o.tx, o.tz) || 1; o.tx /= h; o.tz /= h; } o.x += o.tz * lado; o.z -= o.tx * lado; o.yaw = atan2(o.tx, o.tz); return o; }
// Quanto tempo leva uma volta a este andar: serve para marcar os tempos do ouro, da prata e do bronze
export function dura(P, k, ponta, arranca = 5.5) { let v = 0, t = 0; for (let r = P.fecha ? 2 : 1; r--;) { t = 0; for (let i = 0; i < P.n; i++) { if (!P.l[i]) continue; const a = arranca * max(0.05, 1 - (v / ponta) ** 2), u = min(ponta, P.v[i] * k, sqrt(v * v + 2 * a * P.l[i])); t += P.l[i] / max(3, (u + v) / 2); v = u; } } return t; }
export const relogio = s => `${floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
