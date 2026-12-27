// O chão de uma sala: por onde se passa entre os móveis. Mede-se uma vez com a física (um passo depois de a sala ser montada) e serve para quem
// vive em casa ir da cozinha ao sofá sem atravessar paredes, para as crianças brincarem às escondidas e para achar onde se dança.
import { R } from '../physics.js';
import { ALTO } from '../interior.js';
const { floor, hypot, abs, min, max, sin, cos, PI } = Math, C = 0.25, SO_PAREDES = ((0xffff << 16) | 1) >>> 0;

export class Chao {
  // s: a sala; corpo: raio de quem anda
  constructor(s, corpo = 0.21) {
    const W = s.n.g.phys.world, forma = new R.Cylinder(0.62, corpo), q = { x: 0, y: 0, z: 0, w: 1 }; this.s = s; this.nx = floor((s.W - corpo * 2) / C) + 1; this.nz = floor((s.F - corpo * 2) / C) + 1; this.x0 = -(this.nx - 1) * C / 2; this.z0 = -(this.nz - 1) * C / 2; const v = this.v = new Uint8Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) v[j * this.nx + i] = W.intersectionWithShape({ x: s.O.x + this.x0 + i * C, y: ALTO + 0.86, z: s.O.z + this.z0 + j * C }, q, forma, undefined, SO_PAREDES) ? 1 : 0;
    // Só conta o chão a que se chega vindo da porta
    const [x, z] = s.saidaP, k = this.cel(x, z - 0.4), L = [k]; if (k >= 0) { v[k] = 2; while (L.length) { const a = L.pop(), i = a % this.nx, j = (a / this.nx) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = i + di, n = j + dj, b = n * this.nx + m; if (m >= 0 && n >= 0 && m < this.nx && n < this.nz && v[b] === 0) { v[b] = 2; L.push(b); } } } }
  }
  // Coordenadas da sala → casa do mapa (a mais perto que esteja livre se o ponto calhar num móvel)
  ij(x, z) { return [min(this.nx - 1, max(0, Math.round((x - this.x0) / C))), min(this.nz - 1, max(0, Math.round((z - this.z0) / C)))]; }
  cel(x, z) { const [i, j] = this.ij(x, z), n = this.nx; let b = -1, m = 1e9; for (let r = 0; r < 9; r++) { for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (max(abs(di), abs(dj)) !== r) continue; const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= n || c >= this.nz || this.v[c * n + a] === 1) continue; const d = hypot(this.x0 + a * C - x, this.z0 + c * C - z); if (d < m) { m = d; b = c * n + a; } } if (b >= 0 && r * C > m) break; } return b; }
  ponto(k) { return [this.x0 + (k % this.nx) * C, this.z0 + ((k / this.nx) | 0) * C]; }
  livre(x, z) { const i = Math.round((x - this.x0) / C), j = Math.round((z - this.z0) / C); return i >= 0 && j >= 0 && i < this.nx && j < this.nz && this.v[j * this.nx + i] === 2; }
  vista(a, b) { const d = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, floor(d / 0.1)); for (let k = 0; k <= n; k++) if (!this.livre(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false; return true; }
  // Os pontos de A até B. O último é sempre B, mesmo que seja uma cadeira
  caminho(ax, az, bx, bz) {
    const n = this.nx, v = this.v, a = this.cel(ax, az), b = this.cel(bx, bz); if (a < 0 || b < 0 || a === b) return [[bx, bz]]; const de = new Int32Array(v.length).fill(-1), g = new Float32Array(v.length).fill(1e9), [tx, tz] = this.ponto(b), H = k => { const [x, z] = this.ponto(k); return hypot(x - tx, z - tz); }, L = [a]; g[a] = 0; let ok = false;
    while (L.length) { let m = 0; for (let k = 1; k < L.length; k++) if (g[L[k]] + H(L[k]) < g[L[m]] + H(L[m])) m = k; const c = L.splice(m, 1)[0]; if (c === b) { ok = true; break; } const i = c % n, j = (c / n) | 0; for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { if (!di && !dj) continue; const x = i + di, z = j + dj, k = z * n + x; if (x < 0 || z < 0 || x >= n || z >= this.nz || v[k] === 1) continue; if (di && dj && (v[j * n + x] === 1 || v[z * n + i] === 1)) continue; const q = g[c] + (di && dj ? 1.414 : 1) * C; if (q < g[k] - 1e-6) { if (g[k] > 1e8) L.push(k); g[k] = q; de[k] = c; } } }
    if (!ok) return [[bx, bz]]; const P = []; for (let k = b; k >= 0; k = de[k]) P.unshift(this.ponto(k)); const O = []; let i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !this.vista(P[i], P[j])) j--; O.push(P[j]); i = j; } if (hypot(P[P.length - 1][0] - bx, P[P.length - 1][1] - bz) > 0.06) O.push([bx, bz]); return O;
  }
  // O sítio mais desafogado, de preferência perto de (x, z): [x, z, folga]
  largo(x = 0, z = 0, peso = 0.12) { let b = null, m = -1e9; for (let k = 0; k < this.v.length; k++) { if (this.v[k] !== 2) continue; const [a, c] = this.ponto(k); let f = 1.6; for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const d = hypot(i, j) * C; if (d < f && !this.livre(a + i * C, c + j * C)) f = d; } const q = f - hypot(a - x, c - z) * peso; if (q > m) { m = q; b = [a, c, f]; } } return b; }
  // Cantos escondidos: chão livre encostado a móveis ou paredes, longe uns dos outros. n: quantos
  cantos(n, longe) { const L = []; for (let k = 0; k < this.v.length; k++) { if (this.v[k] !== 2) continue; const [a, c] = this.ponto(k); let q = 0; for (let w = 0; w < 8; w++) if (!this.livre(a + sin(w * PI / 4) * 0.45, c + cos(w * PI / 4) * 0.45)) q++; if (q >= 3 && q < 7 && (!longe || hypot(a - longe[0], c - longe[1]) > 1.6)) L.push([a, c, q]); } L.sort((a, b) => b[2] - a[2]); const O = []; for (const p of L) if (O.every(o => hypot(o[0] - p[0], o[1] - p[1]) > 1.5)) { O.push(p); if (O.length >= n) break; } return O; }
}

// Leva alguém da sala até (x, z), a pé, pelo caminho livre. fim() corre quando chega (ou ao fim de 15 segundos)
export function leva(s, chao, e, x, z, { v = 1.15, yaw, fim } = {}) {
  const O = s.O, L = chao.caminho(e.pos.x - O.x, e.pos.z - O.z, x, z); let t = 0, para = 0; e.larga(); e.senta = 0; e.fita = null; e.face = false; e.st = 'idle';
  e.ia = (_, dt) => {
    t += dt; if (para) { para += dt; if (para > 0.42) { e.ia = null; if (yaw !== undefined) e.yaw = yaw; fim?.(); } return { tx: 0, tz: 0, sp: 0, yaw, k: 9, livre: true }; } const q = L[0], dx = O.x + q[0] - e.pos.x, dz = O.z + q[1] - e.pos.z, d = hypot(dx, dz);
    if (d < (L.length > 1 ? 0.2 : 0.07) || t > 15) { L.shift(); if (!L.length || t > 15) { if (t > 15) { e.pos.x = O.x + x; e.pos.z = O.z + z; } para = 0.001; } return { tx: dx, tz: dz, sp: L.length ? v : 0, k: 9, livre: true }; } return { tx: dx, tz: dz, sp: min(v, 0.3 + d * 2.2), k: 9, livre: true };
  };
  return e;
}
