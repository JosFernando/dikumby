// Portas da cidade. Cada parede de casa passa por aqui quando é construída (js/geo.js, wall): as portas que o desenho das
// fachadas pinta (js/materials.js, M.facade) ficam com o sítio certo, para se poder bater e entrar. Os letreiros das lojas
// guardam-se em c.placas (js/city.js, sign). Nada disto gasta sorteios: a cidade fica igual com ou sem portas.
import * as THREE from 'three';
import { nivel } from '../geo.js';
const f = Math.fround, meio = v => THREE.DataUtils.fromHalfFloat(THREE.DataUtils.toHalfFloat(v)), K = f(0.1031), L = f(33.33), fr = v => f(v - Math.floor(v));
// A conta h1() do programa das fachadas, passo a passo em vírgula flutuante de 32 bits
export function h1(a, b) {
  let x = fr(f(f(a) * K)), y = fr(f(f(b) * K)), z = x; const d = f(f(f(x * f(y + L)) + f(y * f(z + L))) + f(z * f(x + L))); x = f(x + d); y = f(y + d); z = f(z + d); return fr(f(f(x + y) * z));
}
export const CORES = [[0.28, 0.14, 0.07], [0.07, 0.2, 0.3], [0.3, 0.3, 0.29], [0.06, 0.22, 0.14]]; // as quatro tintas das portas pintadas
// Onde mora gente. O resto (porto, armazéns, escola, igreja, hospital…) não tem portas de casa
const FORA = /^(porto|armaz|industria|prisao|aterro|escola|universidade|hospital|josina|palacio|minist|assembleia|igreja|mausoleu|nazare|carmo|se$|centrocomercial|escritorios|estadio|cidadela|bungo$|ferro$|touros$|aeroporto|campo|mercado|praca|parque|oficina|banco|museu)/;
const CEL = 16, ULT = 48, dobra = (A, n) => { const B = new A.constructor(Math.max(1024, n * 2)); B.set(A); return B; };

export class Catalogo {
  constructor(c) { this.c = c; this.n = 0; this.P = new Float32Array(0); this.H = new Uint16Array(0); this.T = new Uint8Array(0); this.casas = []; this.ap = new Map(); /* apartamentos (js/predios/predio.js), com números muito acima dos das casas */ this.sd = NaN; this.casa = null; this.pronto = false; this.U = new Float64Array(ULT * 10); this.nu = 0; }
  // g é o construtor de geometria: já traz a matriz da casa; e = [estilo, altura do piso, largura do vão, semente]
  parede(g, ax, az, bx, bz, y0, y1, cl, e) {
    const st = e[0]; if (this.pronto || st > 9.4 || y1 - y0 < 2.3) return;
    const m = g.m && g.m.elements, X = (x, z) => m ? m[0] * x + m[8] * z + m[12] : x, Z = (x, z) => m ? m[2] * x + m[10] * z + m[14] : z, x0 = X(ax, az), z0 = Z(ax, az), dx = X(bx, bz) - x0, dz = Z(bx, bz) - z0, l = Math.hypot(dx, dz); if (l < 1.6) return; this.U.set([x0, z0, dx, dz, l, y0 + nivel.y, e[1], st, e[2], e[3]], this.nu++ % ULT * 10);
    if (st < 4.5 || st > 6.5) return; const q = this.c.quadra; if (q && FORA.test(q.kind)) return;
    const y = y0 + nivel.y, bw = meio(e[2]), sd = meio(e[3]), s = f(sd * 17), s3 = f(sd * 3), n = Math.max(1, Math.round(l / bw)), nx = -dz / l, nz = dx / l;
    if (e[3] !== this.sd || !this.casa) { this.sd = e[3]; this.casa = { sd: e[3], x: x0, z: z0, y, a: 0, b: 0, pisos: Math.max(1, Math.round((y1 - y0) / e[1])), st, cor: cl, kind: q?.kind || 'fora', bairro: q?.bairro || null, de: this.n, n: 0, lx: 0, lz: 0, k: 0 }; this.casas.push(this.casa); }
    const C = this.casa; C.k++; C.lx += x0 + dx / 2; C.lz += z0 + dz / 2; if (C.k === 1) C.a = l; else if (C.k === 2) C.b = l;
    for (let i = 0; i < n; i++) { const h = h1(f(i + s), s); if (h > (st > 5.5 ? 0.42 : 0.34) - 0.008) continue; const u = (i + 0.5) * bw / l, hb = h1(f(f(i * 2.7) + s3), s3), k = this.n++; if (k * 5 + 5 > this.P.length) { this.P = dobra(this.P, k * 5 + 5); this.H = dobra(this.H, k + 1); this.T = dobra(this.T, k + 1); } this.P.set([x0 + dx * u, y, z0 + dz * u, nx, nz], k * 5); this.H[k] = this.casas.length - 1; this.T[k] = hb < 0.3 ? 0 : hb < 0.55 ? 1 : hb < 0.75 ? 2 : 3; C.n++; }
  }
  // A parede, das últimas a subir, onde está pregado um letreiro em (x, z) virado para (nx, nz)
  mura(x, z, nx, nz) {
    const U = this.U; let M = null, m = 0.45; for (let k = Math.min(ULT, this.nu) - 1; k >= 0; k--) { const o = k * 10, l = U[o + 4], ax = -U[o + 3] / l, az = U[o + 2] / l; if (ax * nx + az * nz < 0.95) continue; const a = x - U[o], b = z - U[o + 1], d = Math.abs(a * ax + b * az - 0.17), u = (a * U[o + 2] + b * U[o + 3]) / l; if (d < m && u > 0.4 && u < l - 0.4) { m = d; M = { x: U[o], z: U[o + 1], dx: U[o + 2] / l, dz: U[o + 3] / l, l, y0: U[o + 5], fh: U[o + 6], st: U[o + 7], bw: U[o + 8], sd: U[o + 9], nx: ax, nz: az, u }; } } return M;
  }
  // Com a cidade de pé: o centro de cada casa, e uma grelha para achar depressa as portas à volta de um ponto
  // bocas: portas de loja; a porta pintada que lhes fica por baixo deixa de ser porta de casa
  fecha(bocas = []) {
    if (this.pronto) return; this.pronto = true; this.U = null; for (const C of this.casas) { C.x = C.lx / C.k; C.z = C.lz / C.k; } const G = this.G = new Map(), P = this.P; this.viva = new Uint8Array(this.n); const tapa = [...this.c.fachadas.filter(q => q.usada).map(q => q.frente || q), ...bocas];
    const longe = new Map(); for (const q of tapa) { const k = Math.floor(q.x / CEL) * 4096 + Math.floor(q.z / CEL); (longe.get(k) || longe.set(k, []).get(k)).push(q); }
    const coberta = (x, z) => { const i = Math.floor(x / CEL), j = Math.floor(z / CEL); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of longe.get((i + a) * 4096 + j + b) || []) if (Math.hypot(q.x - x, q.z - z) < 2.4) return true; return false; };
    // As montras largas (w é meia largura) tapam também as portas pintadas mais para o lado: essas ficam marcadas com 3
    const montra = (x, z, nx, nz) => { const i = Math.floor(x / CEL), j = Math.floor(z / CEL); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of longe.get((i + a) * 4096 + j + b) || []) if (q.w > 1.8 && q.nx * nx + q.nz * nz > 0.9 && Math.abs((x - q.x) * nx + (z - q.z) * nz) < 1 && Math.abs((z - q.z) * nx - (x - q.x) * nz) < q.w + 0.5) return true; return false; };
    for (let k = 0; k < this.n; k++) { const x = P[k * 5], z = P[k * 5 + 2]; if (this.c.sagrado(x, z) || coberta(x, z)) continue; const c = Math.floor(x / CEL) * 4096 + Math.floor(z / CEL); (G.get(c) || G.set(c, []).get(c)).push(k); this.viva[k] = montra(x, z, P[k * 5 + 3], P[k * 5 + 4]) ? 3 : 1; }
    this.c = null; this.casa = null;
  }
  // As portas a menos de r metros, da mais perto para a mais longe: [{ k, d, x, y, z, nx, nz, casa, cor }]
  perto(x, z, r = 3, max = 12) {
    const L = [], P = this.P, i0 = Math.floor((x - r) / CEL), i1 = Math.floor((x + r) / CEL), j0 = Math.floor((z - r) / CEL), j1 = Math.floor((z + r) / CEL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const k of this.G.get(i * 4096 + j) || []) { const d = Math.hypot(P[k * 5] - x, P[k * 5 + 2] - z); if (d < r) L.push([d, k]); } L.sort((a, b) => a[0] - b[0]); return L.filter(q => !this.tapada(q[1])).slice(0, max).map(([d, k]) => this.porta(k, d));
  }
  // A porta por onde se bate à casa i: a primeira que não ficou tapada por uma loja; sem nenhuma, null
  // livre: só serve uma porta a que se chegue a pé, sem outro prédio encostado à frente
  entrada(i, livre = false) { const C = this.casas[i]; if (!C) return this.ap.get(i)?.ent || null; /* num apartamento, a do prédio */ let p = -1; for (let k = C.de; k < C.de + C.n; k++) if (this.viva[k]) { if (!this.tapada(k)) return this.porta(k); if (p < 0) p = k; } return p < 0 || livre ? null : this.porta(p); }
  // Há um prédio em cima do passeio desta porta? Pergunta-se uma vez à física (vazio, posto por js/mod/portas.js) e fica sabido: 2 = passa-se, 3 = tapada
  tapada(k) { const v = this.viva[k]; if (v !== 1) return v === 3; const o = k * 5, P = this.P, r = this.vazio?.(P[o] + P[o + 3] * 0.9, P[o + 1] + 1.2, P[o + 2] + P[o + 4] * 0.9); if (r == null) return false; this.viva[k] = r ? 2 : 3; return !r; }
  porta(k, d = 0) { const P = this.P, o = k * 5; return { k, d, x: P[o], y: P[o + 1], z: P[o + 2], nx: P[o + 3], nz: P[o + 4], casa: this.H[k], cor: this.T[k] }; }
}
