// A casa que se constrói: os terrenos, as cinco fases e o que se vê da rua em cada momento, bloco a bloco.
// As contas, os pedreiros e quem trabalha estão em js/mod/lote.js; os trabalhos que se fazem à mão, em obra_passos.js.
import * as THREE from 'three';
import { Montagem } from '../civica/palco.js';
import { col, shade } from '../geo.js';
import { cil } from '../missoes/guiao.js';
import { fmtKz } from '../util.js';
const { sin, cos, min, max, round, floor, PI, abs } = Math;

// Terrenos de 14 × 15 metros, planos e à beira da estrada, medidos com a cidade montada. A frente (+z) olha para a rua
export const LOTES = {
  zango: { nome: 'Zango', x: 1555, z: -135.7, yaw: -PI / 2, preco: 9000, quem: ['Kota Evaristo', 'kotal'], txt: 'Longe, mas a rua é larga e o vizinho é boa gente.' },
  camama: { nome: 'Camama', x: 1120, z: 955.9, yaw: PI, preco: 16000, quem: ['Dona Quitéria', 'kotab'], txt: 'A meio caminho de tudo. Já há luz no poste.' },
  benfica: { nome: 'Benfica', x: 861, z: 1345.8, yaw: PI, preco: 26000, quem: ['Sô Hilário', 'kotaj'], txt: 'Perto do mar e do mercado. Vale ouro daqui a uns anos.' },
};
// kz: material; mao: o que levam os pedreiros
export const FASES = [
  { id: 'fundacao', nome: 'Fundação', kz: 6000, mao: 3500, txt: 'Marcar, abrir os caboucos e encher de betão', mat: '40 sacos de cimento, areia, brita e ferro' },
  { id: 'paredes', nome: 'Paredes', kz: 8500, mao: 5000, txt: 'Subir as paredes, bloco a bloco', mat: '900 blocos, cimento e areia' },
  { id: 'cobertura', nome: 'Cobertura', kz: 5000, mao: 4000, txt: 'Tapar a casa antes que chova', mat: 'Barrotes e chapas de zinco', laje: 9500, matLaje: 'Ferro, tábuas de cofragem e betão para a laje' },
  { id: 'portas', nome: 'Portas, água e luz', kz: 6500, mao: 3000, txt: 'Porta, janelas, tanque de água e quadro da luz', mat: 'Porta, duas janelas, tanque, tubos e fios' },
  { id: 'acabamento', nome: 'Reboco e pintura', kz: 5000, mao: 3500, txt: 'Rebocar, pintar, fechar o quintal e plantar uma árvore', mat: 'Cimento-cola, tinta, blocos do muro e portão' },
];
export const CORES_CASA = [{ nome: 'Amarelo-manga', c: '#e0b04a' }, { nome: 'Azul-céu', c: '#7fb0c8' }, { nome: 'Verde-capim', c: '#8fb07a' }, { nome: 'Barro', c: '#c47a52' }, { nome: 'Branco', c: '#e9e4d6' }, { nome: 'Rosa-velho', c: '#d39a92' }];
export const kzFase = (f, tel) => FASES[f].laje && tel === 'laje' ? FASES[f].laje : FASES[f].kz;

// ---------- Medidas ----------
export const CASA = { x0: -5, x1: 5, z0: -6.3, z1: 2.3, h: 2.73, base: 0.14 }, FIADAS = 13, BL = { w: 0.42, h: 0.21, d: 0.16 }, MURO_Z = 6.9, PORTA_X = -2.4;
export const PILHA = [4.6, 4.9], BETONEIRA = [5.6, 3.3];
// Vãos: [de, até, primeira fiada, última fiada]
const VAO = { frente: [[-2.95, -1.85, 0, 10], [1.1, 2.9, 4, 10]], tras: [[-1.6, 0.2, 5, 10]], lados: [[-3.2, -1.6, 4, 10]] };
const ran0 = s => { let r = s; return () => (r = (r * 16807) % 2147483647) / 2147483647; };

export class Terreno {
  constructor(g, id, L = LOTES[id]) { Object.assign(this, { g, id, L, x: L.x, z: L.z, yaw: L.yaw, C: cos(L.yaw), S: sin(L.yaw), M: null, chave: '' }); }
  get y() { if (this._y === undefined) { let y = -99; for (const a of [-6.6, -3.3, 0, 3.3, 6.6]) for (const b of [-7, -3.5, 0, 3.5, 7]) { const [x, z] = this.p(a, b); y = max(y, this.g.city.ground(x, z)); } this._y = y + 0.03; } return this._y; }
  p(x, z) { return [this.x + this.C * x + this.S * z, this.z - this.S * x + this.C * z]; }
  em(x, z, h = 0) { const [X, Z] = this.p(x, z), fora = z > 7.3 || abs(x) > 7; return { x: X, z: Z, y: (fora ? this.g.city.ground(X, Z) : this.y) + h }; }
  local(X, Z) { const a = X - this.x, b = Z - this.z; return [this.C * a - this.S * b, this.S * a + this.C * b]; }
  dentro(X, Z, f = 0) { const [x, z] = this.local(X, Z); return abs(x) < 7 + f && z > -7.4 - f && z < 7.4 + f; }
  // A porta da rua, para a casa que lá se abre depois de pronta
  get porta() { const a = this.em(PORTA_X, CASA.z1 + 0.75, CASA.base), b = this.em(PORTA_X, CASA.z1, CASA.base); return { ...a, yaw: this.yaw, nx: this.S, nz: this.C, px: b.x, pz: b.z }; }
  mostra(S) { const k = S ? [S.f, round((S.p || 0) * 100), S.tel, S.cor, S.luz, S.mat ? 1 : 0, S.meu ? 1 : 0, S.noite ? 1 : 0, S.semCarro ? 1 : 0, S.andaime ? 1 : 0, S.de ? S.de.flat().map(v => round(v * 20)) : '', S.fe ?? ''].join() : ''; if (k === this.chave) return; this.chave = k; const velha = this.M; this.M = null; if (S) { this.M = ergue(this, S); this.M.mostra(true); } velha?.tira(); }
}

// ---------- Blocos ----------
const TOM = [0.86, 0.95, 0.9, 1.0, 0.92];
// Uma parede de a0 a a1, com n fiadas e os vãos abertos. eixo 'x' (frente e trás) ou 'z' (lados)
function parede(k, eixo, c, a0, a1, y0, n, vaos, cor, resto = 1) {
  const a = k.a, d = BL.d / 2, cx = (u0, u1, y, h, t, e) => eixo === 'x' ? a.box(u0, y, c - d + e, u1, y + h, c + d - e, t, null) : a.box(c - d + e, y, u0, c + d - e, y + h, u1, t, null);
  for (let f = 0; f < n; f++) { const y = y0 + f * BL.h, L = [[a0, a1]]; for (const [v0, v1, f0, f1] of vaos) if (f >= f0 && f < f1) { const q = L.findIndex(([p, r]) => p < v0 && r > v1); if (q >= 0) L.splice(q, 1, [L[q][0], v0], [v1, L[q][1]]); }
    const fim = f === n - 1 ? a0 + (a1 - a0) * resto : a1; let i = f; for (const [p, r0] of L) { const r = min(r0, fim); if (r - p < 0.06) continue; cx(p, r, y, BL.h, shade(cor, 0.62), 0.012); for (let u = p - (f % 2 ? BL.w / 2 : 0); u < r - 0.02; u += BL.w, i++) { const s = max(p, u), e = min(r, u + BL.w); if (e - s > 0.05) cx(s + 0.006, e - 0.006, y + 0.004, BL.h - 0.014, shade(cor, TOM[(i * 7 + f * 3) % 5]), 0); } } }
}
// A mesma parede lisa, já rebocada
function lisa(k, eixo, c, a0, a1, y0, y1, vaos, cor, d = BL.d / 2 + 0.02) {
  const a = k.a, cx = (u0, u1, v0, v1) => { if (u1 - u0 < 0.02 || v1 - v0 < 0.02) return; eixo === 'x' ? a.box(u0, v0, c - d, u1, v1, c + d, cor, null, true) : a.box(c - d, v0, u0, c + d, v1, u1, cor, null, true); }; let u = a0;
  for (const [v0, v1, f0, f1] of vaos) { cx(u, v0, y0, y1); cx(v0, v1, y0, y0 + f0 * BL.h); cx(v0, v1, y0 + f1 * BL.h, y1); u = v1; } cx(u, a1, y0, y1);
}
const LADOS = [['x', CASA.z1, CASA.x0, CASA.x1, VAO.frente], ['x', CASA.z0, CASA.x0, CASA.x1, VAO.tras], ['z', CASA.x0 + 0.08, CASA.z0, CASA.z1, VAO.lados], ['z', CASA.x1 - 0.08, CASA.z0, CASA.z1, VAO.lados]];
function solidos(k, h) { for (const [e, c, a0, a1, V] of LADOS) { const s = (u0, u1, y0, y1) => { if (y1 - y0 < 0.05 || u1 - u0 < 0.05) return; const w = u1 - u0; e === 'x' ? k.solido((u0 + u1) / 2, y0, c, w, y1 - y0, 0.2) : k.solido(c, y0, (u0 + u1) / 2, 0.2, y1 - y0, w); }; let u = a0; for (const [v0, v1, f0, f1] of V) { s(u, v0, CASA.base, CASA.base + h); if (f0) s(v0, v1, CASA.base, CASA.base + min(h, f0 * BL.h)); if (h > f1 * BL.h) s(v0, v1, CASA.base + f1 * BL.h, CASA.base + h); u = v1; } s(u, a1, CASA.base, CASA.base + h); } }

// ---------- O que se vê ----------
const TERRA = '#b1905f', BETAO = '#a7a39a', BLOCO = '#9b968d', PAU = '#8a6238';
export function ergue(t, S) {
  const { f, p = 0, tel = 'zinco', meu } = S, k = new Montagem(t.g, t.x, t.y, t.z, t.yaw), a = k.a, C = (...q) => k.caixa(...q), r = ran0(11 + t.id.length * 37), feita = f >= 5, { x0, x1, z0, z1, base } = CASA;
  C(0, -0.62, 0, 14.2, 0.62, 15, TERRA, { solido: true }); for (let i = 0; i < 15; i++) C(-6 + r() * 12, 0, 2.8 + r() * 4, 0.5 + r() * 1.1, 0.006, 0.4 + r() * 0.8, shade(TERRA, 0.88 + r() * 0.18), { yaw: r() * 3 });
  if (!meu) { vende(k, t); return k.acaba(); }
  if (f === 0) fundacao(k, p, S.de); else { C(0, -0.05, (z0 + z1) / 2, x1 - x0 + 0.24, base + 0.05, z1 - z0 + 0.24, BETAO, { solido: true }); if (f === 1) { const n = p * FIADAS, c = Math.ceil(n); for (const [i, [e, w, a0, a1, V]] of LADOS.entries()) parede(k, e, w, a0, a1, base, c, V, BLOCO, i ? 1 : c - n > 0.01 ? 1 - (c - n) : 1); if (c) solidos(k, max(0.2, (c - 1) * BL.h)); for (const x of [x0, x1]) for (const z of [z0, z1]) for (const d of [-0.05, 0.05]) k.tubo([[x + (x < 0 ? 0.1 : -0.1) + d, base, z + (z < 0 ? 0.08 : -0.08) - d], [x + (x < 0 ? 0.1 : -0.1) + d, base + CASA.h + 0.35, z + (z < 0 ? 0.08 : -0.08) - d]], 0.008, '#6b4a38', 4); if (c > 7 || S.andaime) andaime(k, z1 + 0.75); } }
  if (f >= 2 && !feita) { const reb = f === 4 ? p : 0; for (const [e, w, a0, a1, V] of LADOS) if (reb < 0.3) parede(k, e, w, a0, a1, base, FIADAS, V, BLOCO); else lisa(k, e, w, a0, a1, base, base + CASA.h, V, reb < 0.6 ? col('#b9b4a8') : col(CORES_CASA[S.cor || 0].c)); solidos(k, CASA.h); }
  if (f === 2) { cobertura(k, tel, p); andaime(k, z1 + 0.75); } if (f > 2) cobertura(k, tel, 1); if (tel !== 'laje' && (f > 2 || f === 2 && p >= 0.85)) remate(k, f === 4 && p >= 0.6 || feita ? CORES_CASA[S.cor || 0].c : f === 4 && p >= 0.3 ? '#b9b4a8' : BLOCO, f === 4 && p >= 0.3 || feita ? 0.1 : 0.08);
  if (f === 3) vaos(k, p, S); if (f === 4) vaos(k, 1, S);
  if (feita) pronta(k, { ...S, id: t.id });
  if (!feita) { estaleiro(k, S, r); placa(k, S); }
  return k.acaba();
}
// Por vender: estacas nos cantos, cordel e a placa
function vende(k, t) {
  const Q = [[-6.8, -7.2], [6.8, -7.2], [6.8, 7.2], [-6.8, 7.2]]; Q.forEach(([x, z], i) => { const b = Q[(i + 1) % 4]; k.caixa(x, 0, z, 0.07, 0.7, 0.07, PAU); k.tubo([[x, 0.6, z], [(x + b[0]) / 2, 0.52, (z + b[1]) / 2], [b[0], 0.6, b[1]]], 0.006, '#e8d9a0', 4); });
  for (let i = 0; i < 14; i++) { const x = -5.8 + ((i * 37) % 23) / 2, z = -6.4 + ((i * 53) % 25) / 2; for (let q = 0; q < 5; q++) { const w = q * 1.26 + i; k.tubo([[x, 0, z], [x + cos(w) * 0.12, 0.2 + (q % 3) * 0.06, z + sin(w) * 0.12]], 0.008, ['#7f9a4a', '#a5a052', '#6b8a3a'][i % 3], 3); } }
  for (const x of [-0.8, 0.8]) k.caixa(x, 0, 6.4, 0.08, 1.75, 0.08, PAU, { solido: true }); k.quadro(0, 1.25, 6.45, 0, 1.9, 1.05, (c, w, h) => { c.fillStyle = '#f3ecd8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2f7a55'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16); c.textAlign = 'center'; c.fillStyle = '#2f7a55'; c.font = '400 46px "Lilita One","Arial Black",sans-serif'; c.fillText('VENDE-SE', w / 2, h * 0.4, w - 40); c.fillText('TERRENO', w / 2, h * 0.7, w - 40); c.fillStyle = '#2a211a'; c.font = '700 19px Arial'; c.fillText('14 × 15 m · ' + fmtKz(t.L.preco), w / 2, h * 0.89, w - 40); });
}
// T: num turno a meias cada um faz um bocado, por qualquer ordem: [estacas], [caboucos], [betão], cada um de 0 a 1
function fundacao(k, p, T) {
  const { x0, x1, z0, z1 } = CASA, Q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], n = min(4, round(p / 0.33 * 4)), ha = i => (T ? T[0][i % 4] >= 1 : i % 4 < n); for (let i = 0; i < 4; i++) if (ha(i)) k.caixa(Q[i][0], 0, Q[i][1], 0.06, 0.5, 0.06, PAU); for (let i = 0; i < 4; i++) { const b = Q[(i + 1) % 4]; if (ha(i) && ha(i + 1) && (T || i + 1 < n || n === 4)) k.tubo([[Q[i][0], 0.32, Q[i][1]], [b[0], 0.32, b[1]]], 0.007, '#e8e2d0', 4); }
  if (T ? !T[1].some(v => v > 0) : p <= 0.33) return; const c = min(1, (p - 0.33) / 0.33), e = max(0, (p - 0.66) / 0.34), S = [[x0, x1, z1, 0], [x0, x1, z0, 0], [z0, z1, x0, 1], [z0, z1, x1, 1]], m = c * 4;
  S.forEach(([a0, a1, w, v], i) => { const g = T ? T[1][i] : min(1, max(0, m - i)); if (g <= 0) return; const l = (a1 - a0) * g, u = a0 + l / 2, B = (y, h, larg, cor) => v ? k.caixa(w, y, u, larg, h, l, cor) : k.caixa(u, y, w, l, h, larg, cor); B(0.002, 0.012, 0.5, '#5f4a30'); const L = T ? T[2][i] : min(1, max(0, e * 4 - i)); if (L > 0) { const q = l * L, z = a0 + q / 2; v ? k.caixa(w, 0.012, z, 0.44, 0.05, q, BETAO) : k.caixa(z, 0.012, w, q, 0.05, 0.44, BETAO); }
    /* a terra que se tirou, em montes ao lado */ if (T ? L < 1 : e < 0.9) for (let j = 0; j < 3; j++) { const z = a0 + l * (j + 0.5) / 3, d = 0.62 * (w > -2 && !v || v && w > 0 ? 1 : -1); k.a.sphere(v ? w + d : z, 0.02, v ? z : w + d, 0.42, 0.2, 0.34, shade('#8f6d42', 0.9 + (j % 2) * 0.12), null, 8, 5); } });
}
// Zinco às chapas ou laje de betão. p: quanto já está
function cobertura(k, tel, p) {
  const { x0, x1, z0, z1, h, base } = CASA, y = base + h, W = x1 - x0 + 0.7, mz = (z0 + z1) / 2, D = z1 - z0 + 0.9;
  if (tel === 'laje') { if (p < 1) { k.caixa(0, y - 0.03, mz, x1 - x0 + 0.5, 0.03, z1 - z0 + 0.5, '#b08a55'); for (let i = 0; i < 5; i++) for (const z of [z0 + 1.6, mz, z1 - 1.6]) k.tubo([[-3.8 + i * 1.9, base, z], [-3.8 + i * 1.9, y - 0.03, z]], 0.04, PAU, 6); } const c = min(1, p / 0.7); if (c > 0) { const w = (x1 - x0 + 0.5) * c; k.caixa(x0 - 0.25 + w / 2, y, mz, w, 0.15, z1 - z0 + 0.5, p < 1 ? '#8f8b82' : BETAO); } if (p >= 1) { for (const [x, z, a, b] of [[0, z0 - 0.17, W - 0.2, 0.12], [0, z1 + 0.17, W - 0.2, 0.12], [x0 - 0.17, mz, 0.12, D - 0.5], [x1 + 0.17, mz, 0.12, D - 0.5]]) k.caixa(x, y + 0.15, z, a, 0.32, b, '#b9b4a8'); for (const [x, z] of [[-3.6, -1], [-3.6, 1]]) for (const d of [0, 0.1]) k.tubo([[x + d, y + 0.1, z], [x + d, y + 0.95, z]], 0.008, '#6b4a38', 4); k.solido(0, y, mz, W - 0.2, 0.15, D - 0.4); } return; }
  const nb = 5, bt = min(1, p / 0.25) * nb; for (let i = 0; i < floor(bt); i++) k.tubo([[x0 - 0.3, y + 0.05 + 0.06 * (4 - i), z1 - 0.3 - i * (z1 - z0 - 0.6) / 4 + 0.02], [x1 + 0.3, y + 0.05 + 0.06 * (4 - i), z1 - 0.3 - i * (z1 - z0 - 0.6) / 4 + 0.02]], 0.045, PAU, 5);
  const N = 12, n = round(max(0, (p - 0.25) / 0.6) * N), a = k.a; if (!n) return; a.m = new THREE.Matrix4().makeRotationX(-0.03).setPosition(0, y + 0.23, mz); const l = W / N; for (let i = 0; i < min(N, n); i++) for (let j = 0; j < 4; j++) a.box(-W / 2 + i * l + j * l / 4, 0, -D / 2, -W / 2 + i * l + (j + 1) * l / 4 - 0.004, 0.022 + (j % 2) * 0.026, D / 2, shade('#a3a9ac', 0.9 + ((i * 5 + j) % 4) * 0.045), null, true); if (p >= 0.95) for (const [x, z] of [[-4, -2.6], [-1.2, 1.9], [1.4, -1.4], [3.8, 2.4], [4.3, -2.9]]) a.sphere(x, 0.1, z, 0.17, 0.1, 0.14, shade('#8b8478', 0.9), null, 7, 5); a.m = null;
}
// O que falta de parede até ao zinco, que sobe para a frente: fiada cortada à frente e atrás, e as empenas dos lados
function remate(k, cor, d) { const { x0, x1, z0, z1, h, base } = CASA, y = base + h - 0.01, mz = (z0 + z1) / 2, alto = z => 0.235 + 0.03 * (z - mz), a = k.a; for (const [z, s] of [[z1, 1], [z0, -1]]) { a.box(x0, y, z - d, x1, y + alto(z - s * d) - (s > 0 ? 0 : 0.005), z + d, shade(cor, 0.94), null, true); } for (const x of [x0 + 0.08, x1 - 0.08]) for (let i = 0; i < 8; i++) { const u = z0 + (z1 - z0) * i / 8, v = z0 + (z1 - z0) * (i + 1) / 8; a.box(x - d, y, u, x + d, y + alto((u + v) / 2), v, shade(cor, 0.94), null, true); } }
// Porta e janelas. p: 0,25 a porta; 0,5 as janelas; 0,75 o tanque; 1 a luz. Num turno a meias é S.fe que diz o que já está (um bit por coisa)
const FE = { porta: [1, 0.24], frente: [2, 0.49], lados: [4, 0.49], tanque: [8, 0.74], luz: [16, 0.99] }, tem = (S, p, q) => (S.fe === undefined || S.f !== 3 ? p >= FE[q][1] : !!(S.fe & FE[q][0]));
function vaos(k, p, S) {
  const { z0, z1, x0, x1, base } = CASA, y = base, aro = '#e9e3d2', jan = (x, z, w, dir) => { const Y = y + 4 * BL.h, H = 6 * BL.h, v = dir === 'z'; const B = (dx, dy, l, h, d, c) => v ? k.caixa(x, Y + dy, z + dx, d, h, l, c) : k.caixa(x + dx, Y + dy, z, l, h, d, c); B(0, 0, w, H, 0.05, '#23303a'); for (const q of [-1, 0, 1]) B(q * (w / 2 - 0.03), 0, 0.06, H, 0.13, aro); for (const q of [0, H - 0.06]) B(0, q, w, 0.06, 0.13, aro); for (let i = 1; i < 6; i++) B(-w / 2 + i * w / 6, 0, 0.018, H, 0.2, '#4a4f52'); };
  if (tem(S, p, 'porta')) { k.caixa(PORTA_X, y, z1, 1.1, 2.1, 0.12, '#6b3f26'); for (const s of [-1, 1]) k.caixa(PORTA_X + s * 0.53, y, z1, 0.08, 2.1, 0.24, aro); k.caixa(PORTA_X, y + 2.04, z1, 1.1, 0.07, 0.24, aro); for (const h of [0.22, 1.12]) k.caixa(PORTA_X, y + h, z1 + 0.065, 0.76, 0.72, 0.02, '#7d4c30'); cil(k.a, PORTA_X + 0.38, y + 1.0, z1 + 0.1, 0.03, 0.06, col('#d8b24a'), 8); k.solido(PORTA_X, y, z1, 1.1, 2.1, 0.16); }
  if (tem(S, p, 'frente')) { jan(2, z1, 1.8); jan(-0.7, z0, 1.8); } if (tem(S, p, 'lados')) { jan(x0 + 0.08, -2.4, 1.6, 'z'); jan(x1 - 0.08, -2.4, 1.6, 'z'); }
  if (tem(S, p, 'tanque')) tanque(k); if (tem(S, p, 'luz')) luz(k, S);
}
function tanque(k) { const x = CASA.x1 + 0.85, z = -4.6; for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) k.caixa(x + a, 0, z + b, 0.12, 1.5, 0.12, BETAO); k.caixa(x, 1.5, z, 1.24, 0.1, 1.24, BETAO); cil(k.a, x, 1.6, z, 0.55, 1.05, col('#1f2a33'), 16); cil(k.a, x, 2.65, z, 0.32, 0.1, col('#2a3844'), 14); k.tubo([[x - 0.55, 1.7, z], [x - 0.75, 1.7, z], [x - 0.75, 0.6, z]], 0.02, '#5f8fb0', 5); k.solido(x, 0, z, 1.24, 2.7, 1.24); }
function luz(k, S) {
  const { z1, x0, base } = CASA, y = base; k.caixa(PORTA_X + 1.05, y + 1.35, z1 + 0.13, 0.34, 0.46, 0.12, '#c9ccc8'); k.caixa(PORTA_X + 1.05, y + 1.55, z1 + 0.195, 0.2, 0.16, 0.012, '#23303a'); k.caixa(PORTA_X, y + 2.32, z1 + 0.16, 0.14, 0.16, 0.12, '#3a3d40'); k.caixa(PORTA_X, y + 2.24, z1 + 0.17, 0.1, 0.1, 0.1, '#ffe2a8', { neon: 2.2 });
  /* o fio vem do poste: esticado e direito com contrato, a balouçar numa cana com a puxada */ if (S.luz === 'puxada') { k.tubo([[x0 - 0.9, 0, 6.6], [x0 - 0.8, 3.3, 6.5]], 0.035, PAU, 5); k.tubo([[x0 - 0.8, 3.3, 6.5], [x0 - 0.2, 2.5, 4.4], [x0 + 0.1, y + 2.6, z1 + 0.1], [PORTA_X + 1.05, y + 1.8, z1 + 0.12]], 0.012, '#b3261a', 4); } else k.tubo([[-6.7, 5.2, 7.2], [-3.6, 4.1, 4.8], [PORTA_X + 1.05, y + 2.9, z1 + 0.12], [PORTA_X + 1.05, y + 1.8, z1 + 0.12]], 0.012, '#17191c', 4);
  if (S.luz !== 'puxada') { cil(k.a, -6.7, 0, 7.2, 0.08, 5.4, col('#8f8b82'), 8); k.solido(-6.7, 0, 7.2, 0.16, 5, 0.16); }
}
function andaime(k, z) { const y = 1.25; for (const x of [-4.4, -1.45, 1.45, 4.4]) for (const d of [-0.4, 0.4]) k.tubo([[x, 0, z + d], [x, 2.35, z + d]], 0.03, PAU, 5); for (const d of [-0.28, 0, 0.28]) k.caixa(1.5, y, z + d, 6.1, 0.05, 0.26, '#b08a55'); k.solido(1.5, y, z, 6.1, 0.06, 0.84); for (const x of [-1.45, 1.45, 4.4]) k.caixa(x, y - 0.1, z, 0.08, 0.1, 0.9, PAU); }
export const ANDAIME = { x: 1.5, z: CASA.z1 + 0.75, y: 1.31 };
// Carrinho de mão pousado nos dois pés, com a roda à frente
function carrinho(a, x, z, w) { const F = col('#3f6f9c'), P = col(PAU); a.m = new THREE.Matrix4().makeRotationY(w).setPosition(x, 0, z); a.quad([-0.3, 0.62, -0.36], [0.3, 0.62, -0.36], [0.2, 0.36, -0.2], [-0.2, 0.36, -0.2], [0, 0.5, -0.8], [[0, 0], [1, 0], [1, 1], [0, 1]], F); a.box(-0.2, 0.33, -0.2, 0.2, 0.37, 0.3, F, null, true); for (const s of [-1, 1]) { a.tube([[s * 0.24, 0.34, 0.5], [s * 0.22, 0.4, -0.2], [s * 0.27, 0.6, -0.95]], 0.017, 5, P); a.tube([[s * 0.2, 0.36, -0.25], [s * 0.24, 0, -0.36]], 0.015, 5, col('#23272a')); a.box(s * 0.27 - 0.015, 0.36, -0.28, s * 0.27 + 0.015, 0.62, 0.36, F, null, true); } a.box(-0.27, 0.36, 0.34, 0.27, 0.6, 0.37, F, null, true); a.box(-0.27, 0.36, -0.3, 0.27, 0.58, -0.27, F, null, true); a.box(-0.035, 0.0, 0.38, 0.035, 0.34, 0.72, col('#23272a'), null, true); a.m = null; }
// Betoneira, material e carrinho de mão
function estaleiro(k, S, r) {
  const [bx, bz] = BETONEIRA, a = k.a; if (S.f < 3 || S.f === 4) { for (const s of [-1, 1]) k.tubo([[bx + s * 0.36, 0, bz - 0.3], [bx + s * 0.36, 0.75, bz], [bx + s * 0.36, 0, bz + 0.3]], 0.025, '#c8791f', 5); a.m = new THREE.Matrix4().makeRotationZ(0.5).setPosition(bx, 0.85, bz); a.lathe(0, 0, [[0.05, -0.42], [0.34, -0.3], [0.4, 0.05], [0.24, 0.42], [0.2, 0.42], [0.34, 0.04], [0.05, -0.3]], 14, col('#e08a2a')); a.m = null; k.solido(bx, 0, bz, 0.8, 1.2, 0.7); }
  /* numa missão o carrinho de mão é outro, que se empurra */ if (!S.semCarro) carrinho(a, 0.9, 5.6, 0.5); if (!S.mat) return; const q = 1 - S.p, [px, pz] = PILHA, B = (x, z, w, h, d, c) => k.caixa(px + x, 0, pz + z, w, h, d, c, { solido: h > 0.3 });
  if (S.f === 0 || S.f === 4 || S.f === 1) { a.lathe(px - 1.9, pz + 1.0, [[1.0, -0.05], [0.92, 0], [0.55, 0.3 * q + 0.06], [0.2, 0.5 * q + 0.08], [0.001, 0.54 * q + 0.08]], 14, col('#d2b27c')); for (let i = 0; i < round(2 + 8 * q); i++) k.caixa(px + 1.1 + (i % 2) * 0.02, floor(i / 2) * 0.13, pz - 0.5 + (i % 2) * 0.72, 0.44, 0.125, 0.68, shade('#c9c3b2', 0.9 + r() * 0.12)); }
  if (S.f === 0) { a.lathe(px - 0.2, pz + 1.2, [[0.8, -0.05], [0.7, 0], [0.4, 0.26], [0.001, 0.4]], 12, col('#8f8b85')); for (let i = 0; i < 9; i++) k.tubo([[-6.4 + i * 0.05, 0.03 + (i % 3) * 0.02, -2], [-6.4 + i * 0.05, 0.03 + (i % 3) * 0.02, 3]], 0.01, '#6b4a38', 4); }
  if (S.f === 1) { const n = round(4 + 24 * q); for (let i = 0; i < n; i++) { const c = floor(i / 8), l = i % 8; k.caixa(px - 0.9 + (l % 4) * 0.45, c * 0.2, pz - 0.35 + floor(l / 4) * 0.2, 0.42, 0.195, 0.17, shade(BLOCO, 0.88 + r() * 0.16)); } k.solido(px - 0.2, 0, pz - 0.25, 1.8, 0.2 * Math.ceil(n / 8), 0.42); }
  if (S.f === 2 && S.tel === 'laje') { B(-0.2, 0, 2.2, 0.2 + 0.25 * q, 0.6, '#b08a55'); a.lathe(px - 1.7, pz + 1.1, [[0.8, -0.05], [0.7, 0], [0.4, 0.26], [0.001, 0.4]], 12, col('#8f8b85')); } else if (S.f === 2) { for (let i = 0; i < round(1 + 7 * q); i++) k.caixa(px - 0.3, i * 0.03, pz, 2.6, 0.026, 0.86, shade('#a3a9ac', 0.9 + (i % 3) * 0.06)); for (let i = 0; i < 4; i++) k.caixa(px - 0.2, 0, pz + 0.75 + i * 0.12, 2.8, 0.1, 0.1, PAU); }
  if (S.f === 3) { if (!tem(S, S.p, 'porta')) { k.caixa(px - 0.4, 0, pz + 0.2, 0.98, 0.12, 2.0, '#6b3f26'); } for (let i = 0; i < 2; i++) if (!tem(S, S.p, i ? 'frente' : 'lados')) k.caixa(px + 0.9, i * 0.14, pz, 1.1, 0.12, 1.4, i ? '#e9e3d2' : '#d8d2c0'); if (!tem(S, S.p, 'tanque')) { cil(a, px - 1.8, 0, pz + 0.5, 0.55, 1.05, col('#1f2a33'), 16); } }
  if (S.f === 4) { for (let i = 0; i < 4; i++) cil(a, px + 0.05 + (i % 2) * 0.34, 0, pz - 0.6 + floor(i / 2) * 0.34, 0.15, 0.32, col(['#e9e4d6', '#d8d2c0'][i % 2]), 12); }
}
function placa(k, S) { for (const x of [-6.35, -4.95]) k.caixa(x, 0, 6.75, 0.07, 1.55, 0.07, PAU); k.quadro(-5.65, 1.12, 6.8, 0, 1.6, 0.9, (c, w, h) => { c.fillStyle = '#f3ecd8'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f5f8a'; c.fillRect(0, 0, w, h * 0.3); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '400 25px "Lilita One","Arial Black",sans-serif'; c.fillText('OBRA EM CURSO', w / 2, h * 0.22, w - 16); c.fillStyle = '#2a211a'; c.font = '700 21px Arial'; c.fillText(FASES[S.f].nome, w / 2, h * 0.52, w - 16); c.fillStyle = '#d8cfb6'; c.fillRect(w * 0.1, h * 0.66, w * 0.8, h * 0.13); c.fillStyle = '#35b46f'; c.fillRect(w * 0.1, h * 0.66, w * 0.8 * (S.f + S.p) / 5, h * 0.13); c.fillStyle = '#5b5348'; c.font = '700 14px Arial'; c.fillText(`Fase ${S.f + 1} de 5`, w / 2, h * 0.93); }); }

// ---------- Pronta ----------
function pronta(k, S) {
  const { x0, x1, z0, z1, base, h } = CASA, cor = CORES_CASA[S.cor || 0].c, y = base; for (const [e, w, a0, a1, V] of LADOS) { lisa(k, e, w, a0, a1, y, y + h, V, col(cor)); } solidos(k, h);
  /* barra escura em baixo, com o vão da porta */ for (const [u0, u1] of [[x0, -2.95], [-1.85, x1]]) k.caixa((u0 + u1) / 2, y, z1 + 0.105, u1 - u0, 0.42, 0.02, shade(cor, 0.6)); for (const s of [x0 + 0.08 - 0.105, x1 - 0.08 + 0.105]) k.caixa(s, y, (z0 + z1) / 2, 0.02, 0.42, z1 - z0, shade(cor, 0.6));
  cobertura(k, S.tel, 1); vaos(k, 1, S); k.caixa(PORTA_X, 0, z1 + 0.55, 1.7, 0.14, 0.9, '#8f887c', { solido: true }); k.caixa(PORTA_X, y + 2.62, z1 + 0.55, 1.9, 0.07, 1.0, S.tel === 'laje' ? '#b9b4a8' : '#a3a9ac');
  /* passeio até ao portão */ for (let i = 0; i < 6; i++) k.caixa(PORTA_X, 0, z1 + 1.35 + i * 0.6, 1.0, 0.03, 0.5, shade('#b9b4a8', 0.92 + (i % 2) * 0.08));
  /* muro com portão e o número */ const mu = shade(cor, 0.92); for (const [u0, u1] of [[-7, PORTA_X - 0.75], [PORTA_X + 0.75, 7]]) { k.caixa((u0 + u1) / 2, 0, MURO_Z, u1 - u0, 1.15, 0.16, mu, { solido: true }); k.caixa((u0 + u1) / 2, 1.15, MURO_Z, u1 - u0, 0.06, 0.22, '#e9e3d2'); } for (const s of [-1, 1]) { k.caixa(s * 7, 0, 0, 0.16, 1.5, 14, '#a39d92', { solido: true }); k.caixa(PORTA_X + s * 0.75, 0, MURO_Z, 0.26, 1.5, 0.26, '#e9e3d2', { solido: true }); }
  /* o portão está aberto, encostado para dentro */ k.caixa(PORTA_X + 0.75, 0.05, MURO_Z - 0.75, 0.05, 1.2, 1.3, '#3f6b63', { solido: true }); for (let i = 0; i < 5; i++) k.caixa(PORTA_X + 0.72, 0.1, MURO_Z - 1.3 + i * 0.27, 0.03, 1.1, 0.04, '#2f514b');
  k.quadro(PORTA_X - 1.5, 0.72, MURO_Z + 0.09, 0, 0.5, 0.36, (c, w, q) => { c.fillStyle = '#2f5f8a'; c.fillRect(0, 0, w, q); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '400 34px "Lilita One","Arial Black",sans-serif'; c.fillText({ zango: '27', camama: '114', benfica: '8' }[S.id] || '1', w / 2, q * 0.78); }, { px: 96 });
  /* mangueira ainda nova, banco e estendal */ const [ax, az] = [4.4, 4.7], a = k.a; k.tubo([[ax, 0, az], [ax + 0.05, 1.1, az], [ax - 0.03, 1.9, az + 0.04]], 0.07, '#6b5138', 7); for (const [x, u, z, s] of [[0, 2.35, 0, 0.85], [0.5, 2.1, 0.2, 0.55], [-0.45, 2.15, -0.25, 0.6], [0.1, 2.75, -0.1, 0.55]]) a.sphere(ax + x, u, az + z, s, s * 0.72, s, shade('#4f7f3a', 0.85 + s * 0.2), null, 9, 6); for (let i = 0; i < 6; i++) a.sphere(ax + cos(i * 1.1) * 0.62, 1.85 + (i % 3) * 0.16, az + sin(i * 1.1) * 0.62, 0.055, 0.075, 0.055, col(i % 2 ? '#e08a2a' : '#c9a03a'), null, 6, 5); k.solido(ax, 0, az, 0.2, 1.9, 0.2);
  k.caixa(1.9, 0.4, z1 + 0.45, 1.5, 0.05, 0.38, '#8a5a34'); for (const s of [-0.6, 0.6]) k.caixa(1.9 + s, 0, z1 + 0.45, 0.08, 0.4, 0.32, '#6b4a2e'); k.solido(1.9, 0, z1 + 0.45, 1.5, 0.45, 0.38);
  if (S.tel === 'laje') { const Y = base + h + 0.15; cil(a, 3.4, Y, -4.6, 0.5, 0.95, col('#2a68b0'), 14); a.m = new THREE.Matrix4().makeRotationX(-0.9).setPosition(-3.4, Y + 0.75, 1.2); a.lathe(0, 0, [[0.001, 0], [0.3, 0.05], [0.42, 0.14], [0.4, 0.14], [0.28, 0.06], [0.001, 0.02]], 14, col('#d6d9da')); a.m = null; k.tubo([[-3.4, Y, 1.2], [-3.4, Y + 0.75, 1.2]], 0.025, '#8f9599', 5); }
}
