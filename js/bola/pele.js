// A bola de futebol a sério: doze gomos de cinco lados e vinte de seis, cheios de ar, com as costuras afundadas entre eles.
// g: um GB; R: o raio; fino: a bola do jogo, vista de perto; senão, a das ruas, com menos bicos.
const { sqrt, hypot } = Math, OURO = (1 + sqrt(5)) / 2, um = ([x, y, z]) => { const l = hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
let gomos = null;
// Os gomos: [centro, cantos por ordem, é dos de cinco lados?]
function corta() {
  const V = []; for (const a of [-1, 1]) for (const b of [-OURO, OURO]) V.push([0, a, b], [a, b, 0], [b, 0, a]); const viz = V.map((v, i) => V.map((w, j) => [hypot(v[0] - w[0], v[1] - w[1], v[2] - w[2]), j]).filter(([d, j]) => j !== i && d < 2.01).map(q => q[1])), G = [];
  const roda = (c, L) => { const u = um(mix([0, 0, 0], [L[0][0] - c[0], L[0][1] - c[1], L[0][2] - c[2]], 1)), w = cruz(um(c), u); return L.map(p => { const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; return [Math.atan2(ponto(d, w), ponto(d, u)), p]; }).sort((a, b) => a[0] - b[0]).map(q => q[1]); }, meio = L => L.reduce((a, p) => [a[0] + p[0] / L.length, a[1] + p[1] / L.length, a[2] + p[2] / L.length], [0, 0, 0]);
  V.forEach((v, i) => { const L = viz[i].map(j => mix(v, V[j], 1 / 3)), c = meio(L); G.push([c, roda(c, L), true]); });
  for (let i = 0; i < 12; i++) for (const j of viz[i]) for (const k of viz[i]) if (i < j && j < k && viz[j].includes(k)) { const L = [[i, j], [j, i], [j, k], [k, j], [i, k], [k, i]].map(([a, b]) => mix(V[a], V[b], 1 / 3)), c = meio(L); G.push([c, roda(c, L), false]); }
  return G;
}
export function pele(g, R, fino = true, claro = [0.93, 0.93, 0.9], escuro = [0.022, 0.024, 0.03]) {
  const N = fino ? 3 : 1, A = fino ? [0.45, 0.8, 0.93, 1] : [0.9, 1];
  for (const [c, L, cinco] of gomos ||= corta()) {
    const cor = cinco ? escuro : claro, B = [], C = um(c); for (let i = 0; i < L.length; i++) for (let k = 0; k < N; k++) B.push(um(mix(L[i], L[(i + 1) % L.length], k / N)));
    const m = B.length, v0 = g.vert(C[0] * R, C[1] * R, C[2] * R, ...C, 0, 0, cor, null); let ant = -1;
    A.forEach((t, q) => { const cost = t === 1, r = R * (cost ? 0.968 : t > 0.9 ? 0.99 : 1), k = cost ? [cor[0] * 0.3 + 0.03, cor[1] * 0.3 + 0.03, cor[2] * 0.3 + 0.03] : cor; let v1 = -1; for (const b of B) { const d = um(mix(C, b, t)), s = t > 0.9 ? 0.38 : 0, n = um([d[0] + (b[0] - C[0]) * s, d[1] + (b[1] - C[1]) * s, d[2] + (b[2] - C[2]) * s]), v = g.vert(d[0] * r, d[1] * r, d[2] * r, ...n, 0, 0, k, null); if (v1 < 0) v1 = v; } for (let i = 0; i < m; i++) { const j = (i + 1) % m; if (!q) g.i.push(v0, v1 + i, v1 + j); else g.i.push(ant + i, v1 + i, v1 + j, ant + i, v1 + j, ant + j); } ant = v1; });
  }
  return g;
}
