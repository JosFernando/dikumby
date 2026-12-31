// Rede de estradas: faixas, curvas nos cruzamentos, estrada mais próxima e caminhos.
// Nós: { id, x, z, y, e: [ids das estradas], signal, dead }. Estradas: { id, a, b, pts: [[x, y, z]…], len, hw, ln (faixas por sentido), main, nome }.
import { clamp, lerp, Perto } from './util.js';
const custo = e => e.len / (e.ln > 2 ? 1.6 : e.main ? 1.25 : 1);

export class Roads {
  constructor(city) {
    this.c = city; for (const n of city.nodes) n.r = Math.max(...n.e.map(e => city.edges[e].hw), 6); this.out = new Map(); this.segs = new Perto(80);
    for (const e of city.edges) for (let i = 1; i < e.pts.length; i++) { const a = e.pts[i - 1], b = e.pts[i]; this.segs.poe({ e, i }, Math.min(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[2], b[2])); }
  }
  other(e, n) { return e.a === n ? e.b : e.a; }
  // Distância do meio da estrada ao meio da faixa (0 = a de dentro)
  offset(e, lane) { return e.ln > 1 ? (e.ln > 2 ? 2.5 : 2.6) + 3.5 * Math.min(lane, e.ln - 1) : e.pts.length > 2 ? 2.7 : 2.1; }
  // Estradas com algum troço a menos de r metros (aproximado por quadrados de 80 m)
  perto(x, z, r) { const k = Math.round(x / 20) + ',' + Math.round(z / 20) + ',' + r; if (this.pk === k) return this.pv; this.pk = k; return this.pv = [...new Set(this.segs.em(x, z, r).map(s => s.e))]; }
  // Pontos da faixa, no sentido from→to, recuados dos cruzamentos
  lane(e, from, lane) { lane = Math.min(lane, (e.ln || 1) - 1); const key = e.id * 8 + (from === e.a ? 0 : 1) + lane * 2; let o = this.out.get(key); if (o) return o; const P = from === e.a ? e.pts : [...e.pts].reverse(), A = this.c.nodes[from], Bn = this.c.nodes[this.other(e, from)], off = this.offset(e, lane); o = []; let L = 0; const seg = []; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]); seg.push([L, l, P[i - 1], P[i]]); L += l; } const s0 = A.r + 1.5, s1 = L - (Bn.dead ? 4 : Bn.r + 6.4); for (let s = s0; s <= s1; s += Math.max(5, (s1 - s0) / Math.max(1, Math.round((s1 - s0) / 6)))) { const g = seg.find(q => s <= q[0] + q[1] + 1e-6) || seg[seg.length - 1], t = (s - g[0]) / g[1], dx = (g[3][0] - g[2][0]) / g[1], dz = (g[3][2] - g[2][2]) / g[1]; o.push({ x: lerp(g[2][0], g[3][0], t) - dz * off, y: lerp(g[2][1], g[3][1], t), z: lerp(g[2][2], g[3][2], t) + dx * off, dx, dz, v: 99 }); } this.out.set(key, o); return o; }
  turn(a, b, dead) { const cr = a.dx * b.dz - a.dz * b.dx, dot = a.dx * b.dx + a.dz * b.dz, o = []; if (!dead && dot < -0.7) return this.inverte(a, b); if (dead) { const rx = -a.dz, rz = a.dx, w = Math.abs((b.x - a.x) * rx + (b.z - a.z) * rz) / 2 || 3; for (let k = 1; k < 10; k++) { const t = k / 10 * Math.PI, R = Math.max(w, 7.5), f = Math.sin(t) * R * 1.35 + 3, s = Math.cos(t) * w + Math.sin(2 * t) * -1.6; o.push({ x: a.x + a.dx * f - rx * (w - s) * 1, y: a.y, z: a.z + a.dz * f - rz * (w - s) * 1, dx: 0, dz: 0, v: 4.5 }); } return o; } let cx, cz; if (Math.abs(cr) < 0.2) { cx = (a.x + b.x) / 2; cz = (a.z + b.z) / 2; } else { const t = ((b.x - a.x) * b.dz - (b.z - a.z) * b.dx) / cr; cx = a.x + a.dx * t; cz = a.z + a.dz * t; } const n = 7, v = Math.abs(cr) < 0.2 ? 99 : cr > 0 ? 5.2 : 7; for (let k = 1; k < n; k++) { const t = k / n, i = 1 - t; o.push({ x: i * i * a.x + 2 * i * t * cx + t * t * b.x, y: lerp(a.y, b.y, t), z: i * i * a.z + 2 * i * t * cz + t * t * b.z, dx: 0, dz: 0, v }); } return o; }
  // Voltar para trás num cruzamento: abre primeiro para o lado do passeio, dá a volta com o raio que um carro consegue e só depois entra na faixa.
  // Contas em metros para a frente (u) e para o lado da outra faixa (l); D é a distância entre as duas faixas
  inverte(a, b) {
    const lx = a.dz, lz = -a.dx, D = (b.x - a.x) * lx + (b.z - a.z) * lz, fb = (b.x - a.x) * a.dx + (b.z - a.z) * a.dz, sg = D < 0 ? -1 : 1, d = Math.abs(D), R = Math.max(d / 2, 6.2), falta = 2 * R - d, abre = Math.min(2.6, falta * 0.62), sai = falta - abre, uc = Math.max(8.6, fb + 3.4), o = [], poe = (u, l, v) => o.push({ x: a.x + a.dx * u + lx * l * sg, y: a.y, z: a.z + a.dz * u + lz * l * sg, dx: 0, dz: 0, v });
    poe(uc * 0.34, -abre * 0.3, 6); poe(uc * 0.7, -abre * 0.85, 4.4); const m = d / 2 + (sai - abre) / 2; for (let k = 0; k <= 8; k++) { const t = k / 8 * Math.PI; poe(uc + Math.sin(t) * R, m - Math.cos(t) * R, 3.5); } if (uc - fb > 5) poe((uc + fb) / 2, d + sai * 0.5, 4.4); return o;
  }
  nearest(x, z) { let m = 1e9, o = 0; for (const n of this.c.nodes) { const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < m) { m = d; o = n.id; } } return o; }
  // Troço de estrada mais próximo: procura em quadrados cada vez maiores
  nearestEdge(x, z) { for (let r = 40; r < 4000; r *= 2) { let m = 1e9, o = null; for (const { e, i } of this.segs.em(x, z, r)) { const a = e.pts[i - 1], b = e.pts[i], dx = b[0] - a[0], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t); if (d < m) { m = d; o = { e, d, x: a[0] + dx * t, z: a[2] + dz * t, y: lerp(a[1], b[1], t), i, t, dx, dz }; } } if (o && m <= r) return o; } return null; }
  // Custo de todos os nós até um destino (Dijkstra com monte binário)
  field(t) {
    const N = this.c.nodes, d = new Float32Array(N.length).fill(1e9), H = [[0, t]]; d[t] = 0;
    const sobe = i => { while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, desce = () => { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= H.length) break; if (k + 1 < H.length && H[k + 1][0] < H[k][0]) k++; if (H[i][0] <= H[k][0]) break; [H[k], H[i]] = [H[i], H[k]]; i = k; } };
    while (H.length) { const [m, u] = H[0], f = H.pop(); if (H.length) { H[0] = f; desce(); } if (m > d[u] + 1e-3) continue; for (const id of N[u].e) { const e = this.c.edges[id], w = this.other(e, u), nd = m + custo(e); if (nd < d[w] - 1e-3) { d[w] = nd; H.push([nd, w]); sobe(H.length - 1); } } } return d;
  }
  // Nós do melhor caminho entre dois cruzamentos, com os dois incluídos
  caminho(a, b) { const f = this.field(b), o = [a]; let u = a, g = 0; while (u !== b && g++ < 300) { let m = 1e9, w = -1; for (const id of this.c.nodes[u].e) { const e = this.c.edges[id], v = this.other(e, u), d = f[v] + custo(e); if (d < m) { m = d; w = v; } } if (w < 0) break; o.push(u = w); } return o; }
  // Nó com nome (NOS em mapa.js)
  no(nome) { return this.c.nodes.find(n => n.nome === nome)?.id; }
  // Cada ponto traz a estrada por onde se chega a ele e se ela vai no sentido em que foi desenhada (1) ou ao contrário (-1). vira: para onde o carro aponta; voltar para trás conta mais 130 metros
  // Ao autódromo só se entra por um ramal, que não é rua do mapa: o caminho vai até ao pé dele, segue-o e só depois aponta ao sítio. Para sair é igual
  route(ax, az, bx, bz, vira) {
    const R = this.c.autodromo?.ramal, a = R?.em(ax, az), b = R?.em(bx, bz); if (!R || !!a === !!b) return this.pelas(ax, az, bx, bz, vira); const L = R.L, x = a ? bx : ax, z = a ? bz : az; let k = 0, m = 14; L.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; k = i; } });
    if (b) return m < 14 ? [[ax, az], ...L.slice(k + 1), [bx, bz]] : [...this.pelas(ax, az, ...L[0], vira).slice(0, -1), ...L, [bx, bz]]; const V = [...L].reverse(); return m < 14 ? [[ax, az], ...V.slice(0, L.length - k), [bx, bz]] : [[ax, az], ...V, ...this.pelas(...L[0], bx, bz).slice(1)];
  }
  pelas(ax, az, bx, bz, vira) { const A = this.nearestEdge(ax, az), B = this.nearestEdge(bx, bz); if (!A || !B) return []; if (A.e === B.e) return [[ax, az], [A.x, A.z], [B.x, B.z, A.e, B.i + B.t >= A.i + A.t ? 1 : -1], [bx, bz]]; const fa = this.field(B.e.a), fb = this.field(B.e.b), dl = (E, n) => Math.hypot(this.c.nodes[n].x - E.x, this.c.nodes[n].z - E.z)  / (E.e.ln > 2 ? 1.6 : E.e.main ? 1.25 : 1); let best = 1e9, s = 0, f = fa; for (const n of [A.e.a, A.e.b]) for (const [F, m] of [[fa, B.e.a], [fb, B.e.b]]) { const N = this.c.nodes[n], tras = vira && (N.x - ax) * vira.x + (N.z - az) * vira.z < -8 ? 130 : 0, d = dl(A, n) + F[n] + dl(B, m) + tras; if (d < best) { best = d; s = n; f = F; } } const edgePart = (E, n, rev) => { const p = []; if (n === E.e.a) for (let i = E.i - 1; i >= 0; i--) p.push(E.e.pts[i]); else for (let i = E.i; i < E.e.pts.length; i++) p.push(E.e.pts[i]); const o = (n === E.e.a) === !!rev ? 1 : -1; return (rev ? p.reverse() : p).map(q => [q[0], q[2], E.e, o]); }; const J = this.c.nodes[s], out = Math.hypot(ax - J.x, az - J.z) < 13 ? [[ax, az]] : [[ax, az], [A.x, A.z], ...edgePart(A, s)]; let u = s, g = 0; while (f[u] > 0.01 && g++ < 90) { let b = null, m = 1e9; for (const id of this.c.nodes[u].e) { const e = this.c.edges[id], w = this.other(e, u), d = f[w] + custo(e); if (d < m) { m = d; b = e; } } const P = b.a === u ? b.pts : [...b.pts].reverse(); out.push(...P.map(q => [q[0], q[2], b, b.a === u ? 1 : -1])); u = this.other(b, u); } out.push(...edgePart(B, u, true), [B.x, B.z, B.e, u === B.e.a ? 1 : -1], [bx, bz]); return out; }
}
