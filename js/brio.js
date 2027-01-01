// O brio dos bairros: no fim de tudo, quando a cidade já tem casas, portas e letreiros, acrescenta o que faz uma rua parecer vivida.
//   árvores de passeio nos bairros que quase não as tinham, muitas delas acácias-rubras em flor;
//   buganvílias por cima dos muros e um vaso de cada lado do portão;
//   frentes de casa nos musseques (c.frentes), para as cenas de rua de js/gente/cenas.js também lá acontecerem.
// Tem o seu próprio sorteio e só acrescenta ao fim das listas: nada do que já existia muda de sítio nem de número.
// As flores não custam desenho nenhum a mais: são as mesmas árvores, com outra cor de folha (ver materials.js e vegetacao.js).
import { GRELHAS } from './mapa.js';
import { shade } from './geo.js';
import { mat } from './pecas.js';
import { mural } from './bairros.js';
import { leve } from './ficheiros.js';
import { Perto, rng } from './util.js';

// Que parte dos lugares de árvore do passeio fica ocupada (o que não está aqui leva 0.62)
const MATO = { porto: 0.2, armazens: 0.28, industria: 0.3, cervejeira: 0.3, prisao: 0, aterro: 0.1, musseque: 0.52, zango: 0.55, zangopraca: 0.5, autoconst: 0.4, hoji: 0.45, saopaulo: 0.4, congolenses: 0.4, cacuacopraia: 0.35, mercado: 0.4, campo: 0.5, mausoleu: 0.4, mausoleu2: 0.4, kilamba: 0.7, kilambapraca: 0.7 };
// Cor da copa (p[4] de c.trees): 0 verde, 1 acácia-rubra, 2 buganvília, 3 acácia-amarela, 4 buganvília branca
export const FLOR = [null, [2.8, 0.11, 0.09], [2.7, 0.1, 2.6], [2.9, 1.15, 0.12], [2.7, 1.5, 4.2]];
const LISO = [9, 1, 1, 0.4], POTE = ['#b4623c', '#c8c2b4', '#a8502f', '#3b6f8c', '#8d877c'], TALO = ['#4f7d3a', '#5f8a45', '#6d8f3f'];

export function brio(c) {
  const r = rng(61803), pobre = leve(c.Q), O = new Perto(16), antes = c.trees.length;
  /* o que não se pode tapar: coisas soltas, postes, letreiros, paragens, carros estacionados e comida de rua */
  for (const p of c.props) if (p[0] !== 'fruit') O.poe([p[1], p[3], p[0] === 'lamp' ? 3.2 : 1.5], p[1], p[3]); for (const q of c.cyls) O.poe([q[0], q[2], q[3] + 1.1], q[0], q[2]); for (const q of c.sinais) O.poe([q[0], q[1], 2.4], q[0], q[1]);
  for (const q of c.stops || []) O.poe([q[0], q[1], 7], q[0], q[1]); for (const q of c.comidas || []) O.poe([q[0], q[1], 5], q[0], q[1]); for (const q of c.parking) O.poe([q[0], q[2], 2.1], q[0], q[2]); for (const q of c.signals || []) O.poe([q.x, q.z, 15], q.x, q.z);
  for (const t of c.trees) O.poe([t[0], t[2], 5.2], t[0], t[2]); for (const t of c.palms) O.poe([t[0], t[2], 5.2], t[0], t[2]); for (const b of c.boxes) if (b[3] - b[0] < 60 && b[5] - b[2] < 60) O.poe({ b }, b[0], b[2], b[3], b[5]);
  for (const b of c.obbs) { const R = Math.hypot(b[2], b[3]); O.poe({ o: b, s: Math.sin(b[6]), k: Math.cos(b[6]) }, b[0] - R, b[1] - R, b[0] + R, b[1] + R); }
  const livre = (x, z, y, f = 0) => { if (c.naVia(x, z, 0.3)) return false; for (const q of O.em(x, z, 8)) { if (q.b) { const b = q.b; if (b[4] > y + 0.1 && x > b[0] - 0.45 - f && x < b[3] + 0.45 + f && z > b[2] - 0.45 - f && z < b[5] + 0.45 + f) return false; continue; } if (q.o) { const b = q.o, dx = x - b[0], dz = z - b[1]; if (b[5] > y + 0.1 && Math.abs(dx * q.k - dz * q.s) < b[2] + 0.45 + f && Math.abs(dx * q.s + dz * q.k) < b[3] + 0.45 + f) return false; continue; } if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < (q[2] + f) ** 2) return false; } return true; };

  // ---------- Árvores de passeio: cada lado do quarteirão tem a sua espécie, com uma ou outra diferente pelo meio ----------
  const petalas = (x, z, y, R) => { if (pobre) return; const g = c.dgb(x, z), m = g.m; g.m = null; for (let k = 0; k < 13; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * R, t = r() * 3.14, s = r.range(0.035, 0.07), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, u = Math.cos(t) * s, v = Math.sin(t) * s, h = y + 0.012; g.quad([X - u, h, Z - v], [X + v, h, Z - u], [X + u, h, Z + v], [X - v, h, Z + u], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], shade('#c8371f', r.range(0.6, 1)), LISO); } g.m = m; };
  for (const D of GRELHAS) for (let j = 0; j < D.z.length - 1; j++) for (let i = 0; i < D.x.length - 1; i++) {
    const kind = D.tipos[j][i], T = MATO[kind] ?? 0.62, x0 = D.x[i] + D.hx[i], x1 = D.x[i + 1] - D.hx[i + 1], z0 = D.z[j] + D.hz[j], z1 = D.z[j + 1] - D.hz[j + 1], y = D.y + 0.16;
    for (const [L, f, k0] of [[x1 - x0, k => [x0 + k, z0 + 1.5], 1], [x1 - x0, k => [x0 + k, z1 - 1.5], 1], [z1 - z0, k => [x0 + 1.5, z0 + k], 0.85], [z1 - z0, k => [x1 - 1.5, z0 + k], 0.85]]) {
      const q = r(), tema = q < 0.44 ? 1 : q < 0.52 ? 3 : 0; for (let k = 14; k < L - 10; k += 17) {
        const a = r(), b = r(), d = r(), [x, z] = f(k); if (a > T * k0 || !livre(x, z, y)) continue; const e = b < 0.74 ? tema : b < 0.9 ? 1 : 0, s = (e === 1 ? 0.82 : 0.7) + d * 0.34;
        c.trees.push([x, y, z, s, e]); O.poe([x, z, 5.2], x, z); if (e === 1) petalas(x, z, y, 2.1 * s); } }
  }
  /* entre as que já lá estavam, uma em cada seis também floriu */ for (let i = 0; i < antes; i++) { const q = r(); if (c.trees[i].length < 5) c.trees[i][4] = q < 0.14 ? 1 : q < 0.17 ? 3 : 0; }

  // ---------- Muros: buganvília por cima, vaso ao lado do portão ----------
  for (const [ax, az, bx, bz, h, y, V, mx, mz] of c.murosV || []) {
    const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; let nx = -dz, nz = dx; if ((mx - ax) * nx + (mz - az) * nz < 0) { nx = -nx; nz = -nz; } /* para dentro */
    const a = r(), b = r(), t = r(), q = r(), vao = s => V.some(v => s > v[0] - 1.3 && s < v[1] + 1.3);
    if (h > 1.15 && h < 2.6 && L > 3.4 && a < 0.42) for (const s of L > 16 && b < 0.5 ? [L * (0.14 + t * 0.1), L * (0.62 + t * 0.24)] : [L * (b < 0.5 ? 0.16 : 0.84)]) {
      if (vao(s)) continue; const x = ax + dx * s + nx * 0.86, z = az + dz * s + nz * 0.86, e = (h + 0.16) / 4.7; let bom = !c.naVia(x, z, 0.5); for (const o of O.em(x, z, 3)) if (o.length === 3 && o[2] === 5.2 && Math.hypot(o[0] - x, o[1] - z) < 2.4) bom = false;
      if (bom) c.trees.push([x, y, z, e, q < 0.8 ? 2 : 4]); }
    if (V.length && !(pobre && b < 0.5) && q < 0.6) for (const v of V) if (v[1] - v[0] < 3.2) for (const s of [v[0] - 0.36, v[1] + 0.36]) {
      if (s < 0.2 || s > L - 0.2) continue; const x = ax + dx * s - nx * 0.34, z = az + dz * s - nz * 0.34; if (c.naVia(x, z, 0.3)) continue; vaso(c, x, y, z, r); c.cyls.push([x, y + 0.25, z, 0.17, 0.25]); }
  }

  /* muros cegos e compridos, das fábricas e das escolas: painéis pintados do lado da rua */ for (const [ax, az, bx, bz, h, y, V, mx, mz, kind] of c.murosL || []) {
    const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; let nx = -dz, nz = dx; if ((mx - ax) * nx + (mz - az) * nz > 0) { nx = -nx; nz = -nz; } if (h < 1.9 || L < 24 || !/^(cervejeira|industria|armazens|escola|porto)$/.test(kind)) continue;
    for (let s = 9 + r() * 6; s < L - 7;) { const w = r.pick([4.5, 6, 6, 7.5]), a = r(), k = r.int(0, 7); if (a < 0.62 && !V.some(v => s + w / 2 > v[0] - 1 && s - w / 2 < v[1] + 1)) mural(c, ax + dx * s + nx * 0.13, y + Math.min(0.45, (h - 1.5) / 2), az + dz * s + nz * 0.13, nx, nz, w, 1.5, k); s += w + 5 + r() * 12; }
  }

  // ---------- Frentes dos musseques tortos (js/beira.js): a casa diz o centro, o rumo e as medidas ----------
  const F = c.frentes ||= []; for (const [x, z, yaw, w, d] of c.casario || []) { const nx = Math.sin(yaw), nz = Math.cos(yaw), X = x + nx * (d / 2 + 0.16), Z = z + nz * (d / 2 + 0.16); if (w > 3.4) F.push({ x: X, z: Z, y: c.ground(X + nx, Z + nz), nx, nz, larg: w, alt: 2.6, kind: 'casario', folga: 4, torta: true }); }
  c.brio = { arvores: c.trees.length - antes, frentes: F.length };
}

// Vaso de barro com uma planta de folhas em bico
function vaso(c, x, y, z, r) {
  const g = c.dgb(x, z), m = g.m; g.m = mat(x, y, z, r() * 6.283); const k = shade(POTE[(r() * POTE.length) | 0], r.range(0.75, 0.95)), h = r.range(0.3, 0.4); g.lathe(0, 0, [[0.11, 0], [0.17, h * 0.85], [0.19, h * 0.87], [0.19, h], [0.15, h], [0.02, h - 0.04, '#3a2a1e']], 8, k, LISO);
  const t = shade(TALO[(r() * 3) | 0], r.range(0.75, 1)), n = 9; for (let i = 0; i < n; i++) { const a = i * 2.4, L = 0.34 + (i % 3) * 0.1, e = 0.55 + (i % 4) * 0.22, cx = Math.cos(a), cz = Math.sin(a), A = [cx * 0.03, h - 0.03, cz * 0.03], P = [cx * L * 0.55 * Math.cos(e), h + L * 0.62 * Math.sin(e) + 0.05, cz * L * 0.55 * Math.cos(e)], B = [cx * L * Math.cos(e * 0.8), h + L * Math.sin(e * 0.8), cz * L * Math.cos(e * 0.8)], w = 0.028; for (const s of [1, -1]) { const q = [[A[0] - cz * w * s, A[1], A[2] + cx * w * s], [P[0] - cz * w * 1.3 * s, P[1], P[2] + cx * w * 1.3 * s], [B[0], B[1], B[2]], [P[0] + cz * w * 1.3 * s, P[1], P[2] - cx * w * 1.3 * s]]; g.quad(...q, [-cx * 0.35 * s, 0.9, -cz * 0.35 * s], [[0, 0], [1, 0], [1, 1], [0, 1]], t.map(v => v * (s > 0 ? 1 : 0.8)), LISO); } }
  g.m = m;
}
