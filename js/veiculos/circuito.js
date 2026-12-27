// Uma volta fechada pelas ruas à volta de um sítio. Para o mesmo sítio e a mesma semente sai sempre igual: numa corrida da cidade toda a
// gente vê os mesmos marcos. Fazem-se aos bocados, para não prender o jogo (são geradores: cada yield é uma pausa possível).
import { SEA } from '../materials.js';

const hip = Math.hypot, F = 6, MUNDO = [-960, 1600, -1040, 1520], cabe = (x, z, m) => x > MUNDO[0] + m && x < MUNDO[1] - m && z > MUNDO[2] + m && z < MUNDO[3] - m;
// Uma linha de pontos, outra vez marcada de seis em seis metros
const passos = L => { const M = []; let resto = 0; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], l = hip(bx - ax, bz - az); for (let u = resto; u < l; u += F) M.push([ax + (bx - ax) * u / l, az + (bz - az) * u / l]); resto = (resto - l) % F; if (resto < 0) resto += F; } return M; };
// Que parte da linha passa por cima de si mesma
const repete = M => { let r = 0; for (let i = 0; i < M.length; i++) for (let j = i + 9; j < M.length - 9; j++) if (hip(M[i][0] - M[j][0], M[i][1] - M[j][1]) < 6) { r++; break; } return r / M.length; };

// Três cantos ligados pelo caminho que os carros fariam, com o mínimo de rua repetida. Devolve os pontos, com .tam (metros) e .rep; ou nada,
// se à volta não houver ruas que cheguem
export function* circuito(g, x0, z0, alvo, semente = 0) {
  const R = g.traffic.roads, D = alvo / 3.3, E = R.nearestEdge(x0, z0); let best = null, bs = 1e9; if (!E) return null;
  for (let k = 0; k < 15; k++) {
    const a = k * 0.4189 + 0.2 + semente, q = [[E.x, E.z]]; for (const b of [a, a + 1.1]) { const x = x0 + Math.sin(b) * D, z = z0 + Math.cos(b) * D, e = cabe(x, z, 40) && R.nearestEdge(x, z); if (e && e.y > SEA + 0.6 && hip(e.x - x, e.z - z) < D * 0.6) q.push([e.x, e.z]); } if (q.length < 3) { yield; continue; }
    const L = []; for (let i = 0; i < 3; i++) { const A = q[i], B = q[(i + 1) % 3], r = R.route(A[0], A[1], B[0], B[1]); for (const c of r) { const u = L[L.length - 1]; if (!u || hip(u[0] - c[0], u[1] - c[1]) > 0.8) L.push(c); } yield; }
    const M = passos(L), rep = repete(M), tam = M.length * F, sc = Math.abs(tam - alvo) / alvo + rep * 2.4; if (M.length > 30 && sc < bs) { bs = sc; best = M; best.tam = tam; best.rep = rep; } yield;
  }
  return best && best.tam >= alvo * 0.35 ? best : null;
}

// Para as corridas de rua: a volta vai de cruzamento em cruzamento e cortam-se os bicos, que é ir a um sítio e voltar pela mesma rua. Assim
// nunca é preciso fazer inversão de marcha, nem na emenda. Começa no ponto mais perto do sítio pedido
const semBicos = C => { for (let i = 0; i < C.length && C.length > 3;) { const n = C.length; if (C[(i + n - 1) % n] === C[(i + 1) % n]) { const j = (i + 1) % n; C.splice(Math.max(i, j), 1); C.splice(Math.min(i, j), 1); i = 0; } else i++; } return C; };
export function* volta(g, x0, z0, alvo, semente = 0) {
  const R = g.traffic.roads, N = g.city.nodes, D = alvo / 3.3, A = R.nearest(x0, z0); let best = null, bs = 1e9; if (!N[A]) return null;
  for (let k = 0; k < 18; k++) {
    const a = k * 0.349 + 0.2 + semente, d = D * (0.75 + 0.6 * (k * 0.618 % 1)), q = [A]; for (const b of [a, a + 1.15]) { const x = x0 + Math.sin(b) * d, z = z0 + Math.cos(b) * d, n = cabe(x, z, 40) ? R.nearest(x, z) : -1; if (N[n] && !q.includes(n) && N[n].y > SEA + 0.6 && hip(N[n].x - x, N[n].z - z) < D * 0.6) q.push(n); } if (q.length < 3) { yield; continue; }
    let C = []; for (let i = 0; i < 3; i++) { C.push(...R.caminho(q[i], q[(i + 1) % 3]).slice(0, -1)); yield; } C = semBicos(C); if (C.length < 4) continue;
    const L = []; let falta = false; for (let i = 0; i < C.length; i++) { const u = C[i], v = C[(i + 1) % C.length]; let e = null; for (const id of N[u].e) { const o = g.city.edges[id]; if (R.other(o, u) === v && (!e || o.len < e.len)) e = o; } if (!e) { falta = true; break; } const P = u === e.a ? e.pts : [...e.pts].reverse(); for (const p of P) { const w = L[L.length - 1]; if (!w || hip(w[0] - p[0], w[1] - p[2]) > 0.8) L.push([p[0], p[2]]); } } if (falta) continue;
    const M = passos(L); if (M.length < 40) continue; let i0 = 0, m = 1e9; M.forEach((p, i) => { const l = hip(p[0] - x0, p[1] - z0); if (l < m) { m = l; i0 = i; } }); const n = M.length; let bico = 0; for (let i = 0; i < n; i++) { const p = M[(i + n - 2) % n], o = M[i], c = M[(i + 2) % n]; if ((o[0] - p[0]) * (c[0] - o[0]) + (o[1] - p[1]) * (c[1] - o[1]) < -45) { bico++; i += 4; } } /* curvas muito fechadas */
    const rep = repete(M), tam = n * F, sc = Math.abs(tam - alvo) / alvo + rep * 2.4 + m / 250 + bico * 0.35; if (sc < bs) { bs = sc; best = [...M.slice(i0), ...M.slice(0, i0)]; best.tam = tam; best.rep = rep; best.longe = m; } yield;
  }
  return best && best.tam >= alvo * 0.35 ? best : null;
}
// Os marcos de uma volta: de tantos em tantos metros, o último em cima da partida
export function marcos(g, L, passo, raio, min = 6) { const n = Math.max(min, Math.round(L.tam / passo)), P = []; for (let i = 1; i <= n; i++) { const [x, z] = L[Math.min(L.length - 1, Math.round(i / n * (L.length - 1)))]; P.push({ x, z, y: g.city.ground(x, z), r: raio }); } return P; }
// Quem anda à volta sem parar e à vista de todos: a mesma volta, mas pela faixa da direita, com os cantos arredondados e a velocidade que um
// carro levaria em cada curva. Devolve os pontos com .T, o segundo em que se passa em cada um; quem souber que horas são sabe onde ele vai
export function* faixa(g, L, vmax = 11) {
  const R = g.traffic.roads, n = L.length, em = i => L[(i + n) % n], D = []; for (let i = 0; i < n; i++) { const E = R.nearestEdge(L[i][0], L[i][1]); D.push(E ? R.offset(E.e, 0) : 2.1); if (i % 24 === 23) yield; }
  let P = L.map((p, i) => { const a = em(i - 1), b = em(i + 1), dx = b[0] - a[0], dz = b[1] - a[1], l = hip(dx, dz) || 1, o = (D[(i + n - 1) % n] + D[i] + D[(i + 1) % n]) / 3; return [p[0] - dz / l * o, p[1] + dx / l * o]; });
  for (let k = 0; k < 3; k++) P = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n]; return [(a[0] + b[0]) / 4 + p[0] / 2, (a[1] + b[1]) / 4 + p[1] / 2]; }); yield;
  const l = P.map((p, i) => hip(P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1])), v = P.map((p, i) => { const a = P[(i + n - 2) % n], b = P[(i + 2) % n], A = Math.atan2(p[0] - a[0], p[1] - a[1]), B = Math.atan2(b[0] - p[0], b[1] - p[1]), c = Math.abs(Math.atan2(Math.sin(B - A), Math.cos(B - A))) / Math.max(4, (hip(p[0] - a[0], p[1] - a[1]) + hip(b[0] - p[0], b[1] - p[1])) / 2); return Math.max(3.4, Math.min(vmax, Math.sqrt(3 / Math.max(c, 1e-4)))); });
  for (let i = 2 * n; i--;) { const a = i % n, b = (a + 1) % n; v[a] = Math.min(v[a], Math.sqrt(v[b] * v[b] + 2 * 2.2 * l[a])); } for (let i = 0; i < 2 * n; i++) { const a = i % n, b = (a + 1) % n; v[b] = Math.min(v[b], Math.sqrt(v[a] * v[a] + 2 * 1.7 * l[a])); }
  let t = 0; P.T = [0]; for (let i = 0; i < n; i++) { t += 2 * l[i] / (v[i] + v[(i + 1) % n]); P.T.push(t); } P.dura = t; P.v = v; P.y = []; for (let i = 0; i < n; i++) { P.y.push(g.city.ground(P[i][0], P[i][1])); if (i % 60 === 59) yield; } return P;
}
// Onde vai quem anda numa faixa dessas, u segundos depois de partir: lugar, rumo e velocidade, escritos em o
export function naFaixa(P, u, o = {}) {
  const n = P.length, T = P.T; u = (u % P.dura + P.dura) % P.dura; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= u) a = m; else b = m; } const d = T[a + 1] - T[a], j = (a + 1) % n, v0 = P.v[a], v1 = P.v[j], s = u - T[a], L = (v0 + v1) / 2 * d, q = L ? (v0 * s + (v1 - v0) * s * s / (2 * d)) / L : 0;
  const A = P[(a + n - 1) % n], B = P[a], C = P[j], E = P[(a + 2) % n], c = k => { const p = A[k], x = B[k], y = C[k], z = E[k]; return [x + q * (0.5 * (y - p) + q * (p - 2.5 * x + 2 * y - 0.5 * z + q * (0.5 * (z - p) + 1.5 * (x - y)))), 0.5 * (y - p) + q * (2 * (p - 2.5 * x + 2 * y - 0.5 * z) + 3 * q * (0.5 * (z - p) + 1.5 * (x - y)))]; }, X = c(0), Z = c(1), h = hip(X[1], Z[1]) || 1;
  o.x = X[0]; o.z = Z[0]; o.y = P.y[a] + (P.y[j] - P.y[a]) * q; o.dx = X[1] / h; o.dz = Z[1] / h; o.sobe = (P.y[j] - P.y[a]) / (L || 1); o.v = v0 + (v1 - v0) * (d ? s / d : 0); return o;
}
