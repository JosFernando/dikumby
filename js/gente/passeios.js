// Passeios: a volta de cada quarteirão, as passadeiras que as ligam, o que lá está de pé (postes, bancas, árvores)
// e quadrados que se enchem em cada fotograma sem deixar lixo.
import { Perto, clamp } from '../util.js';
import { G } from '../physics.js';

// Como o Perto de util.js, mas para coisas que se mexem: limpa-se e volta a encher
export class Quadros {
  constructor(l) { this.l = l; this.m = new Map(); this.cheios = []; }
  limpa() { for (const q of this.cheios) q.length = 0; this.cheios.length = 0; }
  poe(o, x, z) { const k = (Math.floor(x / this.l) + 2048) * 4096 + Math.floor(z / this.l) + 2048; let q = this.m.get(k); if (!q) this.m.set(k, q = []); if (!q.length) this.cheios.push(q); q.push(o); }
  em(x, z, r, out) { out.length = 0; const l = this.l, a = Math.floor((x - r) / l), b = Math.floor((x + r) / l), c = Math.floor((z - r) / l), d = Math.floor((z + r) / l); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const q = this.m.get((i + 2048) * 4096 + j + 2048); if (q) for (let n = 0; n < q.length; n++) out.push(q[n]); } return out; }
}
// De PAS em PAS metros guarda-se, uma vez, até onde se pode ir para cada lado sem tocar numa parede (em DEC metros). FOLGA: meio corpo e uma mão travessa
const PAS = 0.8, DEC = 0.02, FOLGA = 0.34, LARG = 2.2;
const RAIO = { lamp: 0.2, tlight: 0.2, bin: 0.35, bench: 0.75, stall: 1.15, parasol: 0.25, chair: 0.32, crate: 0.4, barrel: 0.38, tyre: 0.4, cone: 0.24, bidao: 0.22, grade: 0.32 };

// Um carreiro (linha de pontos) serve de passeio: vai-se até ao fim e volta-se
export function carreiro(P) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, t = 0; const C = P.map(([x, z], i) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); return i ? t += Math.hypot(x - P[i - 1][0], z - P[i - 1][1]) : 0; }), L = [x0, z0, x1, z1]; L.P = P; L.C = C; L.len = t; return L; }

// Um carreiro não anda por cima da estrada: os pontos que lá caem chegam-se à berma; onde só a atravessa, parte-se em dois
export function foraDaEstrada(P, R) {
  const out = []; let t = []; const fecha = () => { if (t.length > 3) out.push(t); t = []; };
  for (let i = 0; i < P.length; i++) {
    let [x, z] = P[i], ok = true; const A = P[Math.max(0, i - 1)], B = P[Math.min(P.length - 1, i + 1)], ux = B[0] - A[0], uz = B[1] - A[1], l = Math.hypot(ux, uz) || 1;
    for (let k = 0; k < 4; k++) {
      const E = R.nearestEdge(x, z), hw = E?.e.hw; if (!E || E.d > hw + 0.9) break; const h = Math.hypot(E.dx, E.dz) || 1; if (k > 2 || Math.abs(ux * E.dx + uz * E.dz) / (l * h) < 0.7) { ok = E.d > hw + 0.3; break; }
      let nx = -E.dz / h, nz = E.dx / h; const q = E.d > 0.6 ? [x, z] : t[t.length - 1] || B; if ((q[0] - E.x) * nx + (q[1] - E.z) * nz < 0) { nx = -nx; nz = -nz; } x = E.x + nx * (hw + 1.4); z = E.z + nz * (hw + 1.4);
    }
    if (!ok) { fecha(); continue; } const u = t[t.length - 1], d = u ? Math.hypot(x - u[0], z - u[1]) : 9; if (d > 13) fecha(); if (d > 1.5) t.push([x, z]);
  }
  fecha(); return out;
}

export class Passeios {
  constructor(g, loops) {
    const c = g.city; this.g = g; this.loops = loops; this.quad = new Perto(80); this.obs = new Quadros(8); this.sombras = new Quadros(24); this.trav = []; for (const L of loops) { L.per = 2 * (L.P ? L.len : L[2] - L[0] + L[3] - L[1]); L.tr = []; L.y = undefined; this.quad.poe(L, L[0], L[1], L[2], L[3]); }
    for (const p of c.props) { const r = RAIO[p[0]]; if (r) this.obs.poe({ x: p[1], z: p[3], hx: r, hz: r }, p[1], p[3]); } for (const t of c.trees) { this.obs.poe({ x: t[0], z: t[2], hx: 0.3, hz: 0.3 }, t[0], t[2]); this.sombras.poe({ x: t[0], z: t[2] }, t[0], t[2]); } for (const t of c.palms) this.obs.poe({ x: t[0], z: t[2], hx: 0.28, hz: 0.28 }, t[0], t[2]);
    for (const q of c.cyls) if (q[3] < 1.6 && q[1] - q[4] < 1.2 && q[1] + q[4] > 0.4) this.obs.poe({ x: q[0], z: q[2], hx: q[3], hz: q[3] }, q[0], q[2]); for (const b of c.boxes) { const hx = (b[3] - b[0]) / 2, hz = (b[5] - b[2]) / 2; if (hx < 3 && hz < 3 && b[4] - Math.max(b[1], 0.16) > 0.25 && b[1] < 1.4) this.obs.poe({ x: b[0] + hx, z: b[2] + hz, hx, hz }, b[0] + hx, b[2] + hz); }
    this.passadeiras(c); this.p = { x: 0, z: 0, dx: 0, dz: 0 }; this.L1 = []; this.L2 = [];
  }
  // Uma passadeira por braço de cada cruzamento, onde o chão a tem pintada (estradas com mais de 30 m)
  passadeiras(c) {
    const lado = (x, z) => { let o = null, m = 1.3; for (const L of this.quad.em(x, z, 4)) { const s = this.junto(L, x, z); if (this.dj < m) { m = this.dj; o = { L, s }; } } return o; };
    for (const n of c.nodes) { if (n.e.length < 2 || n.dead) continue; for (const id of n.e) { const e = c.edges[id]; if (e.len < 34) continue; const P = e.a === n.id ? e.pts : [...e.pts].reverse(), q = P[1], l = Math.hypot(q[0] - P[0][0], q[2] - P[0][2]) || 1, dx = (q[0] - P[0][0]) / l, dz = (q[2] - P[0][2]) / l; let per = 0; for (const o of n.e) { if (o === id) continue; const f = c.edges[o], R = f.a === n.id ? f.pts : [...f.pts].reverse(), m = Math.hypot(R[1][0] - R[0][0], R[1][2] - R[0][2]) || 1; if (Math.abs(((R[1][0] - R[0][0]) * dx + (R[1][2] - R[0][2]) * dz) / m) < 0.6) per = Math.max(per, f.hw); } if (!per) continue;
      const k = per + 2.7, x = n.x + dx * k, z = n.z + dz * k, w = e.hw + 2, a = lado(x - dz * w, z + dx * w), b = lado(x + dz * w, z - dx * w); if (!a || !b || a.L === b.L) continue; const T = { a, b, x, z, nx: -dz, nz: dx, w: e.hw, n: n.id, ew: Math.abs(dx) > Math.abs(dz), sinal: !!n.signal, dx, dz, y: P[0][1] }; this.trav.push(T); a.L.tr.push({ s: a.s, T, l: 0 }); b.L.tr.push({ s: b.s, T, l: 1 }); } }
  }
  // Ponto a s metros do canto; em out fica também a direcção
  ponto(L, s, o = this.p) {
    if (L.P) { const P = L.P, C = L.C, n = C.length - 2; s = ((s % L.per) + L.per) % L.per; const v = s > L.len, d = v ? L.per - s : s; let i = Math.min(n, (d / L.len * (n + 1)) | 0); while (i > 0 && C[i] > d) i--; while (i < n && C[i + 1] < d) i++; const a = P[i], b = P[i + 1], l = C[i + 1] - C[i] || 1, t = (d - C[i]) / l, k = v ? -1 / l : 1 / l; o.x = a[0] + (b[0] - a[0]) * t; o.z = a[1] + (b[1] - a[1]) * t; o.dx = (b[0] - a[0]) * k; o.dz = (b[1] - a[1]) * k; return o; }
    const w = L[2] - L[0], d = L[3] - L[1], p = L.per; s = ((s % p) + p) % p; if (s < w) { o.x = L[0] + s; o.z = L[1]; o.dx = 1; o.dz = 0; } else if ((s -= w) < d) { o.x = L[2]; o.z = L[1] + s; o.dx = 0; o.dz = 1; } else if ((s -= d) < w) { o.x = L[2] - s; o.z = L[3]; o.dx = -1; o.dz = 0; } else { o.x = L[0]; o.z = L[3] - (s - w); o.dx = 0; o.dz = -1; } return o; }
  // Onde na volta fica o ponto mais perto de (x, z); a distância fica em this.dj
  junto(L, x, z) {
    if (L.P) { const P = L.P, C = L.C; let m = 1e9, s = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], dx = P[i][0] - a[0], dz = P[i][1] - a[1], l = C[i] - C[i - 1] || 1, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (l * l), 0, 1), D = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (D < m) { m = D; s = C[i - 1] + t * l; } } this.dj = m; return s; }
    const w = L[2] - L[0], d = L[3] - L[1], cx = clamp(x, L[0], L[2]), cz = clamp(z, L[1], L[3]), C = [[cx, L[1], cx - L[0]], [L[2], cz, w + cz - L[1]], [cx, L[3], w + d + L[2] - cx], [L[0], cz, 2 * w + d + L[3] - cz]]; let m = 1e9, s = 0; for (const q of C) { const D = Math.hypot(x - q[0], z - q[1]); if (D < m) { m = D; s = q[2]; } } this.dj = m; return s; }
  // Quanto há de livre para cada lado no bocado i do passeio. Só se mede quando lá passa alguém, e fica guardado
  mede(L, i) {
    const T = L.lg, g = this.g, p = this.ponto(L, (i + 0.5) * PAS), x = p.x, z = p.z, lx = p.dz, lz = -p.dx, y = g.city.ground(x, z) + 0.8, raio = (o, k, m) => { const h = g.phys.cast(x + lx * o, y, z + lz * o, lx * k, 0, lz * k, m, G.RAY_STATIC); return h ? h.timeOfImpact ?? h.toi : -1; }; let a = raio(0, 1, LARG), b = a === 0 ? 0 : raio(0, -1, LARG), lo, hi;
    if (a !== 0 && b !== 0) { hi = (a < 0 ? LARG : a) - FOLGA; lo = FOLGA - (b < 0 ? LARG : b); }
    else { /* o passeio entra pela parede dentro: passa-se por fora, do lado que der menos volta */ a = raio(LARG, -1, LARG); b = raio(-LARG, 1, LARG); const e = a > 0 ? LARG - a + FOLGA : 9, d = b > 0 ? LARG - b + FOLGA : 9; if (Math.min(e, d) > LARG - FOLGA) { lo = 1; hi = -1; } else if (e <= d) { lo = e; hi = LARG - FOLGA; } else { lo = FOLGA - LARG; hi = -d; } }
    T[2 * i] = Math.ceil(lo / DEC); T[2 * i + 1] = Math.floor(hi / DEC);
  }
  // Para quem vai no ponto s, virado para dir: entre que desvios (this.lo, this.hi) cabe daqui até alc metros à frente. Devolve false se está tapado de lado a lado
  larg(L, s, dir = 1, alc = 2.4) {
    const per = L.per, m = L.P ? L.len : per, N = Math.max(1, Math.floor(m / PAS)), T = L.lg ||= new Int8Array(2 * N).fill(-128); let lo = -9, hi = 9; for (let k = -0.4, n = 0; k <= alc; k += PAS, n++) {
      let u = (((s + k * dir) % per) + per) % per, v = dir; if (u > m) { u = per - u; v = -v; } const i = Math.min(N - 1, (u / PAS) | 0); if (T[2 * i] === -128) this.mede(L, i); let a = T[2 * i] * DEC, b = T[2 * i + 1] * DEC; if (a > b) { if (!n) continue; this.lo = this.hi = 0; return false; } if (v < 0) { const c = a; a = -b; b = -c; } a = Math.max(lo, a); b = Math.min(hi, b); if (a > b) { if (n > 1) break; /* aos ziguezagues: conta o que está já aqui */ lo = hi = clamp((lo + hi) / 2, b, a); break; } lo = a; hi = b;
    } this.lo = lo; this.hi = hi; return true;
  }
  // Onde acaba o bocado tapado à frente (posição no passeio), ou null se é comprido de mais para lhe dar a volta
  depois(L, s, dir) { let v = false; for (let k = 0.4; k < 22; k += PAS) { const ok = this.larg(L, s + k * dir, dir, 0.4); if (ok && v) return s + (k + 0.9) * dir; if (!ok) v = true; } return null; }
  volta(x, z, r = 30) { let o = null, m = r; for (const L of this.quad.em(x, z, r)) { const s = this.junto(L, x, z); if (this.dj < m) { m = this.dj; o = { L, s, d: m }; } } return o; }
  // Segundos de vermelho que ainda faltam a quem vem nessa rua (0 se está verde ou amarelo)
  vermelho(n, ew) { const g = this.g, t = (((g.time + (g.relogio || 0) + (n * 7) % 26) % 26) + 26) % 26, k = ew ? (t + 13) % 26 : t; return k < 12.5 ? 0 : 26 - k; }
  // Pode atravessar? T: passadeira, vel: metros por segundo de quem passa
  livre(T, vel, vg) {
    if (T.sinal) return this.vermelho(T.n, T.ew) > (T.w * 2) / vel * 0.8; for (const v of vg.em(T.x, T.z, 34, this.L1)) { if (v.speed < 1.5) continue; const dx = T.x - v.pos.x, dz = T.z - v.pos.z, D = Math.hypot(dx, dz); if (D < 34 && (dx * v.vel.x + dz * v.vel.z) / (D * v.speed || 1) > 0.75 && D < v.speed * 3.2 + 5) return false; } return true;
  }
  // Desvio lateral livre à frente: devolve quanto para a esquerda de quem anda (a, dx, dz), ou null se está tudo tapado
  desvio(e, dx, dz, cx, cz, off, gente, carros, alcance = 2.8, min0 = -9, max0 = 9) {
    const lx = dz, lz = -dx, B = this.L2; let n = 0; const mete = (x, z, hx, hz, folga) => { const rx = x - e.pos.x, rz = z - e.pos.z, f = rx * dx + rz * dz, ha = Math.abs(dx) * hx + Math.abs(dz) * hz, hl = Math.abs(dz) * hx + Math.abs(dx) * hz; if (f < -ha * 0.6 || f > alcance + ha) return; const l = (x - cx) * lx + (z - cz) * lz; B[n++] = l - hl - folga; B[n++] = l + hl + folga; };
    for (const o of this.obs.em(e.pos.x + dx * 1.4, e.pos.z + dz * 1.4, 3.2, this.L1)) mete(o.x, o.z, o.hx, o.hz, 0.3); for (const v of carros.em(e.pos.x, e.pos.z, 6, this.L1)) if (v.speed < 1.5 && !v.boat) { const a = Math.abs(v.fwd.x), b = Math.abs(v.fwd.z); mete(v.pos.x, v.pos.z, (a * v.S.L + b * v.S.W) / 2, (b * v.S.L + a * v.S.W) / 2, 0.35); }
    /* quem vem de frente vê-se de longe: conta onde vai estar quando se cruzarem, e cada um chega-se à sua direita */ let vem = 0; for (const q of gente.em(e.pos.x + dx * 2.6, e.pos.z + dz * 2.6, 3.4, this.L1)) { if (q === e || q.grupo && q.grupo === e.grupo || q.st === 'rag' && q.t > 3) continue; const qs = q.sp || 0, vx = Math.sin(q.yaw) * qs, vz = Math.cos(q.yaw) * qs, fr = vx * dx + vz * dz; if (qs > 0.4 && fr > qs * 0.5 && qs >= e.sp - 0.15) continue; const f = (q.pos.x - e.pos.x) * dx + (q.pos.z - e.pos.z) * dz, junta = Math.max(0.5, e.sp - fr), t = clamp(f / junta, 0, 2.2); if (f > (fr < -0.3 ? 6 : alcance) || f < -0.35) continue; if (fr < -0.3) vem = 1; const la = (vx * lx + vz * lz) * t; mete(q.pos.x + lx * la - (f > 2.5 ? dx * (f - 2.5) : 0), q.pos.z + lz * la - (f > 2.5 ? dz * (f - 2.5) : 0), 0.26, 0.26, 0.3); }
    off = clamp(off, min0, max0); if (!n) return off; let m = 1e9, r = null; for (let k = -4; k <= 4; k++) { const o = clamp(k * 0.4, min0, max0); let t = 0; for (let i = 0; i < n; i += 2) if (o > B[i] && o < B[i + 1]) { t = 1; break; } if (t) continue; const c = Math.abs(o - off) + Math.abs(o) * 0.12 + (o < off ? 0 : vem ? 0.7 : 0.06); if (c < m) { m = c; r = o; } } let t = 0; for (let i = 0; i < n; i += 2) if (off > B[i] && off < B[i + 1]) { t = 1; break; } return t ? r : off;
  }
}
