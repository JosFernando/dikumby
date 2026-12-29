// Comércio de bairro: as lojas novas das centralidades, da cidade e dos bairros. Procura paredes viradas à rua que estejam livres e com o
// passeio desimpedido, abre lá a porta e põe o letreiro. O que cada loja é, a que horas abre e o que vende está em js/portas/ramos.js e
// js/lojas/temas.js. Vem depois de todas as obras: os letreiros antigos ficam com o número que tinham (é por ele que se guardam as compras).
import { col, shade } from '../geo.js';
import { rng } from '../util.js';
import { LOTES } from '../casas/obra_fases.js';
const { floor, round, hypot, min, max, abs } = Math, E = [9, 1, 1, 0.3];

// Letreiros por género de zona (js/textures.js). O 68 é a loja de materiais: ver FERRAGENS
const KILAMBA = [69, 53, 52, 48, 59, 54, 60, 50, 57, 49, 67, 62, 58, 64, 71, 66, 56, 70, 65, 55, 63, 51], CIDADE = [61, 48, 56, 54, 66, 52, 55, 60, 53, 58, 67, 49, 64, 57, 69, 59, 62, 50, 63, 71, 70, 65], BAIRRO = [51, 53, 50, 59, 71, 69, 62, 58, 70, 52, 60, 64, 63, 55, 49, 56];
// Quantas lojas novas leva cada bairro
const QUANTAS = {
  novavida: [16, KILAMBA], kilamba: [64, KILAMBA], sequele: [8, KILAMBA], talatona: [4, KILAMBA],
  mutamba: [6, CIDADE], ingombota: [10, CIDADE], ingombotas: [4, CIDADE], kinaxixi: [8, CIDADE], baixa: [4, CIDADE], coqueiros: [3, CIDADE], maculusso: [10, CIDADE], maianga: [8, CIDADE], martires: [4, CIDADE], combatentes: [5, CIDADE], clotilde: [5, CIDADE], vilaalice: [5, CIDADE], cruzeiro: [4, CIDADE], valodia: [6, CIDADE], prenda: [4, CIDADE], miramar: [2, CIDADE],
  camama: [4, BAIRRO], viana: [6, BAIRRO], cacuaco: [5, BAIRRO], bita: [4, BAIRRO], golf2: [3, BAIRRO], zango: [8, BAIRRO], calemba: [2, BAIRRO], catambor: [2, BAIRRO], samba: [2, BAIRRO], kikolo: [2, BAIRRO], cassequel: [4, BAIRRO], palanca: [3, BAIRRO], rangel: [3, BAIRRO], patricio: [3, BAIRRO], popular: [2, BAIRRO], precol: [3, BAIRRO], terranova: [2, BAIRRO], triangulo: [2, BAIRRO], ctt: [3, BAIRRO], nelito: [2, BAIRRO], sambizanga: [3, BAIRRO], cuca: [1, BAIRRO],
};
// Onde se compra material para a obra: uma ao pé de cada terreno (js/mod/lote.js) e outras espalhadas pela cidade
const FERRAGENS = [...Object.values(LOTES).map(l => [l.x, l.z]), [1380, 700], [866, -345], [1210, -500], [805, -850], [1080, 500], [525, -345], [-60, 330]];
const DENSO = /^(novavida|kilamba|sequele)$/, NAO = /^(porto|armazens|industria|cervejeira|prisao|aterro|escola|hospital|universidade|campo|parque|mausoleu2?|palacio|ministerios|assembleia|tribunal|condominio)$/;

export function constroi(c) {
  const G = grelha(c), r = rng(61027), T = []; let n = 0;
  for (const [bairro, [quantas, nomes]] of Object.entries(QUANTAS)) {
    const denso = DENSO.test(bairro), F = c.fachadas.filter(f => f.bairro === bairro && !f.usada && f.st < 6.5 && abs(f.st - 4) > 0.4 && f.alt >= 2.9 && f.larg >= (f.st > 4.5 ? 5.6 : 4.4) && f.folga >= 1.5 && !NAO.test(f.kind) && !c.sagrado(f.x, f.z, 4)); // de armazém não se faz loja
    for (let i = F.length - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [F[i], F[j]] = [F[j], F[i]]; }
    if (!denso) F.sort((a, b) => (a.st > 4.5) - (b.st > 4.5)); else if (bairro === 'novavida') F.sort((a, b) => b.larg - a.larg); /* primeiro a frente da galeria */ let ha = 0, k = floor(r() * nomes.length);
    for (const f of F) {
      if (ha >= quantas) break; const L = vaos(f, denso ? floor(f.larg / 6) : 1); let pos = 0;
      for (const v of L) { if (ha >= quantas) break; const p = ponto(f, v.u), afasta = denso ? 5.6 : 11; if (T.some(t => hypot(t.x - p.x, t.z - p.z) < afasta) || !desimpedido(c, G, f, v.u)) continue; let i = -1; for (let q = 0; q < nomes.length; q++) { const s = nomes[(k + q) % nomes.length]; if (!(s === 61 && bairro !== 'mutamba') && !T.some(t => t.i === s && hypot(t.x - p.x, t.z - p.z) < 120)) { i = s; k += q + 1; break; } } if (i < 0) { i = nomes[k % nomes.length]; k++; } abre(c, f, v, i, bairro, r); T.push({ x: p.x, z: p.z, i }); ha++; pos++; }
      if (pos) { f.usada = true; const m = pos > 1 ? 0 : L[0].u, q = ponto(f, m, 2); c.lamps.push([q.x, q.z, 8.5, 1, 0.84, 0.6]); }
    }
    n += ha;
  }
  /* sempre no fim, para as outras ficarem com o número que têm */ const rf = rng(61031); for (const [x, z] of FERRAGENS) {
    const D = f => hypot(f.x - x, f.z - z), L = c.fachadas.filter(f => !f.usada && D(f) < 330 && f.st < 6.5 && abs(f.st - 4) > 0.4 && f.alt >= 2.9 && f.larg >= (f.st > 4.5 ? 5.6 : 4.4) && f.folga >= 1.5 && !NAO.test(f.kind) && !c.sagrado(f.x, f.z, 4)).sort((a, b) => D(a) - D(b));
    for (const f of L) { const v = vaos(f, 1)[0], p = ponto(f, v.u); if (T.some(t => hypot(t.x - p.x, t.z - p.z) < 8) || !desimpedido(c, G, f, v.u)) continue; abre(c, f, v, 68, f.bairro, rf); f.usada = true; T.push({ x: p.x, z: p.z, i: 68 }); n++; const q = ponto(f, v.u, 2); c.lamps.push([q.x, q.z, 8.5, 1, 0.84, 0.6]); break; }
  }
  c.comercio = { n, T };
}
const ponto = (f, u, d = 1.1) => ({ x: f.x + f.nz * u + f.nx * d, z: f.z - f.nx * u + f.nz * d });

// Onde podem ficar as portas de uma fachada, ao longo da parede (0 = meio). Nos prédios calham nas montras que o desenho já lá tem; nas casas é uma porta de enrolar
function vaos(f, quer) {
  if (!f.bw || f.st > 3.4) return [{ u: 0, rolo: true }]; const n = max(1, round(f.larg / f.bw)), l = f.larg / n, q = max(1, min(quer, n)), L = []; for (let i = 0; i < q; i++) { const j = min(n - 1, q === 1 ? n >> 1 : floor(i * (n - 1) / (q - 1) + 0.5)); L.push({ u: (j + 0.5) * l - f.larg / 2, w: min(4.7, f.larg / q - 0.6) }); } return L;
}
// Tudo o que pode estar à frente de uma porta, arrumado por quadrados de 16 m
const LADO = 16, chave = (x, z) => floor(x / LADO) * 4096 + floor(z / LADO);
function grelha(c) {
  const M = new Map(), poe = (x0, z0, x1, z1, y0, y1) => { const q = [x0, z0, x1, z1, y0, y1]; for (let a = floor(x0 / LADO); a <= floor(x1 / LADO); a++) for (let b = floor(z0 / LADO); b <= floor(z1 / LADO); b++) { const k = a * 4096 + b, L = M.get(k); L ? L.push(q) : M.set(k, [q]); } };
  for (const b of c.boxes) if (b[3] - b[0] < 400 && b[5] - b[2] < 400) poe(b[0], b[2], b[3], b[5], b[1], b[4]); for (const o of c.obbs) { const R = hypot(o[2], o[3]), e = min(o[2], o[3]) < 0.6 ? 1 : 0.86; poe(o[0] - R * e, o[1] - R * e, o[0] + R * e, o[1] + R * e, o[4], o[5]); } for (const q of c.cyls) poe(q[0] - q[3], q[2] - q[3], q[0] + q[3], q[2] + q[3], q[1] - q[4], q[1] + q[4]);
  for (const L of [c.trees, c.palms]) for (const t of L) poe(t[0] - 0.4, t[2] - 0.4, t[0] + 0.4, t[2] + 0.4, t[1], t[1] + 4); for (const p of c.props) poe(p[1] - 0.6, p[3] - 0.6, p[1] + 0.6, p[3] + 0.6, p[2], p[2] + 1.2); for (const v of c.vendors) poe(v[0] - 1, v[1] - 1, v[0] + 1, v[1] + 1, -99, 999); return M;
}
// Passeio direito, sem muro, árvore, poste ou banca, e sem outro letreiro em cima
function desimpedido(c, G, f, u) {
  for (const d of [0.7, 1.5, 2.4]) for (const s of [-0.7, 0.7]) { const p = ponto(f, u + s, d), y = c.ground(p.x, p.z) - f.y; if (y > 0.12 || y < -0.35) return false; }
  const a = ponto(f, u - 1.05, 0.35), b = ponto(f, u + 1.05, 2.9), x0 = min(a.x, b.x), x1 = max(a.x, b.x), z0 = min(a.z, b.z), z1 = max(a.z, b.z), V = new Set([chave(x0, z0), chave(x1, z0), chave(x0, z1), chave(x1, z1)]); for (const k of V) for (const q of G.get(k) || []) if (q[0] < x1 && q[2] > x0 && q[1] < z1 && q[3] > z0 && q[4] < f.y + 2.2 && q[5] > f.y + 0.25) return false;
  return !c.sinais.some(s => abs((s[0] - f.x) * f.nx + (s[1] - f.z) * f.nz) < 3 && abs((s[0] - f.x) * f.nz - (s[1] - f.z) * f.nx - u) < 4.9);
}

// A frente de uma loja: porta de enrolar nas casas, letreiro, toldo às riscas e o que se deixa à porta
const RISCAS = ['#c8391f', '#1f6f8f', '#2f8f5a', '#d98a1a', '#7a4a9a', '#b0506a'];
function abre(c, f, v, i, bairro, r) {
  const B = (...a) => c.naFachada(f, ...a), { u } = v, kind = f.kind; let w = v.w || min(4.8, f.larg - 0.6), alt = f.st < 2.5 ? 2.98 : 2.78; w = max(3.2, w);
  if (v.rolo) { const m = min(1.35, f.larg / 2 - 0.9), cp = shade(r.pick(['#2e5e8c', '#3e7a5a', '#8c8f90', '#a85a3a', '#2f7d84']), 0.85), g = 1.95, H = min(0.9, f.alt - 2.3); w = min(w, H * 5.3); alt = 2.57 + w / 10.6; B(u - m, u + m, 0, 2.5, 0, 0.05, [0.03, 0.03, 0.035]); B(u - m, u + m, g, 2.5, 0.05, 0.1, cp); for (let s = g + 0.2; s < 2.4; s += 0.28) B(u - m, u + m, s, s + 0.04, 0.1, 0.12, cp.map(q => q * 0.65)); for (const s of [-1, 1]) B(u + s * m - 0.06, u + s * m + 0.06, 0, 2.5, 0, 0.09, shade('#d8d0c0', 0.9)); const F = { ...f, x: f.x + f.nz * u, z: f.z - f.nx * u }; /* numa casa baixa o letreiro fica à frente da beira do telhado, em dois braços */ const d = f.alt < alt + w / 10.6 + 0.12 ? 0.5 : 0.17; if (d > 0.2) for (const s of [-0.36, 0.36]) B(u + s * w - 0.025, u + s * w + 0.025, 2.6, 2.65, 0, d - 0.1, [0.05, 0.05, 0.05]); letreiro(c, f, u, alt, w, i, { y0: f.y, rolo: [m, cp], f: F, kind, bairro }, d); }
  else { const M = { x: f.x - f.nz * f.larg / 2, z: f.z + f.nx * f.larg / 2, dx: f.nz, dz: -f.nx, l: f.larg, y0: f.y, fh: f.fh, st: f.st, bw: f.bw, sd: f.sd, nx: f.nx, nz: f.nz, u: f.larg / 2 + u }; letreiro(c, f, u, alt, w, i, { y0: f.y, m: M, kind, bairro }); if (kind !== 'vivendas' && r.chance(0.55)) toldo(c, f, u, min(1.9, w / 2 - 0.1), 2.44, r.pick(RISCAS)); }
  const p = ponto(f, u, 1.6); c.livre.push([p.x, p.z, 2.6]); enfeita(c, f, u, i, r);
}
function letreiro(c, f, u, alt, w, i, o, d = 0.17) { c.sign(f.x + f.nz * u + f.nx * d, f.y + alt, f.z - f.nx * u + f.nz * d, f.nx, f.nz, w, i, w / 5.3, o); }
// Toldo de lona, em duas cores, inclinado para a rua
function toldo(c, f, u, m, v, cor) {
  const g = c.dgb(f.x, f.z), P = (q, y, d) => [f.x + f.nz * q + f.nx * d, f.y + y, f.z - f.nx * q + f.nz * d], n = round(m * 2 / 0.42), UV = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (let k = 0; k < n; k++) { const a = u - m + 2 * m * k / n, b = a + 2 * m / n, k1 = k % 2 ? col('#f0e8d6') : col(cor), A = P(a, v - 0.3, 1.15), Q = P(b, v - 0.3, 1.15), C = P(b, v, 0.02), D = P(a, v, 0.02); g.quad(A, Q, C, D, [f.nx * 0.4, 0.9, f.nz * 0.4], UV, k1, E); g.quad(Q, A, D, C, [f.nx * 0.2, -0.9, f.nz * 0.2], UV, k1.map(q => q * 0.6), E); c.naFachada(f, a, b, v - 0.46, v - 0.3, 1.13, 1.16, k1); }
}
// Baldes de flores, caixas de fruta, sacos de carvão, bola na montra: encostado à parede, ao lado da porta, onde não se tropeça
const PETALA = ['#c8391f', '#e0b52a', '#c9527f', '#efe9dc', '#7a4a9a'];
function enfeita(c, f, u, i, r) {
  const g = c.dgb(f.x, f.z), m = g.m, s = r.chance(0.5) ? 1 : -1, u0 = u + s * 2.05; if (abs(u0) > f.larg / 2 - 0.4) return; const P = (q, d) => ponto(f, u0 + q, d), no = (q, d, h) => { const p = P(q, d); return (x, y, z) => [p.x + x, f.y + y, p.z + z]; };
  if (i === 48) for (let k = 0; k < 3; k++) { const o = no((k - 1) * 0.36, 0.34 + (k % 2) * 0.1), [x, y, z] = o(0, 0, 0); g.lathe(x, z, [[0.11, y], [0.15, y + 0.3], [0.13, y + 0.3]], 9, col(['#2a68b0', '#8f9599', '#3d7a4b'][k]), E); for (let q = 0; q < 7; q++) { const a = q * 2.4, d = 0.05 + (q % 3) * 0.045, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, h = y + 0.46 + (q % 4) * 0.05; g.box(X - 0.006, y + 0.26, Z - 0.006, X + 0.006, h, Z + 0.006, col('#3f7a3a'), E); g.sphere(X, h + 0.03, Z, 0.045, 0.04, 0.045, col(PETALA[(q + k) % 5]), E, 6, 4); } }
  else if (i === 70 || i === 69 || i === 51) for (let k = 0; k < 2; k++) { const [x, y, z] = no((k - 0.5) * 0.56, 0.36)(0, 0, 0); g.box(x - 0.24, y, z - 0.24, x + 0.24, y + 0.3 + k * 0.12, z + 0.24, shade('#a5794a', 0.9), E, true); for (let q = 0; q < 9; q++) g.sphere(x - 0.15 + (q % 3) * 0.15, y + 0.34 + k * 0.12, z - 0.15 + floor(q / 3) * 0.15, 0.07, 0.065, 0.07, col(k ? '#e08a1e' : ['#c8391f', '#7fa33a'][q % 2]), E, 6, 4); }
  else if (i === 62) { const [x, y, z] = no(0, 0.42)(0, 0, 0); g.lathe(x, z, [[0.02, y + 0.42], [0.24, y + 0.5], [0.28, y + 0.72], [0.26, y + 0.72], [0.02, y + 0.6]], 12, col('#23272a'), E); for (let q = 0; q < 3; q++) { const a = q * 2.09, X = x + Math.cos(a) * 0.2, Z = z + Math.sin(a) * 0.2; g.box(X - 0.015, y, Z - 0.015, X + 0.015, y + 0.52, Z + 0.015, col('#23272a'), E); } }
  else if (i === 54 || i === 61 || i === 64) { const [x, y, z] = no(0, 0.5)(0, 0, 0); g.lathe(x, z, [[0.2, y], [0.2, y + 0.03], [0.03, y + 0.05], [0.03, y + 0.7], [0.32, y + 0.71], [0.32, y + 0.74], [0.01, y + 0.74]], 12, col('#efe9dc'), E); for (const q of [-1, 1]) { const X = x + f.nz * q * 0.5, Z = z - f.nx * q * 0.5; g.box(X - 0.17, y + 0.4, Z - 0.17, X + 0.17, y + 0.44, Z + 0.17, shade('#c8391f', 0.9), E, true); for (const a of [-0.14, 0.14]) for (const b of [-0.14, 0.14]) g.box(X + a - 0.012, y, Z + b - 0.012, X + a + 0.012, y + 0.4, Z + b + 0.012, col('#8f9599'), E); } c.cyls.push([x, y + 0.37, z, 0.3, 0.37]); }
  else if (r.chance(0.4)) { const [x, y, z] = no(0, 0.36)(0, 0, 0); g.lathe(x, z, [[0.13, y], [0.2, y + 0.36], [0.17, y + 0.36], [0.01, y + 0.33]], 10, shade('#a5482c', 0.95), E); for (let q = 0; q < 8; q++) { const a = q * 2.4, d = 0.1 + (q % 3) * 0.06; g.sphere(x + Math.cos(a) * d, y + 0.5 + (q % 4) * 0.09, z + Math.sin(a) * d, 0.1, 0.08, 0.1, shade('#3f7a3a', 0.8 + (q % 3) * 0.14), E, 6, 4); } }
  g.m = m;
}
