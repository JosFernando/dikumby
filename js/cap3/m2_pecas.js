// Peças da obra do Calemba em «O primeiro kumbu»: o muro que sobe bloco a bloco, o carrinho de mão que se empurra e se vira, a areia que passa a
// massa em cima da tábua, e os gestos com a pá, a colher, o saco e o balde. Os pontos dos gestos estão à frente do corpo de quem os faz.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { R, G as FG } from '../physics.js';
import { ATRAS, Carrinho } from '../hiper/carrinho.js';
import { ferramenta } from '../gente/ferramentas.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { BL } from '../casas/obra_fases.js';
import { clamp, lerp, smooth, wrapAngle } from '../util.js';
const { sin, cos, PI, min, max, abs, hypot, floor } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
const A = V(), B = V(), C = V(), P = V(), D = V(), T = V(), F = V(), L = V(), N = V(), X = V(), Y = V(), Z = V(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion();
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };
// Um ponto à frente de quem trabalha: f metros em frente, e para a esquerda, à altura y dos pés
const corpo = (b, f, e, y, o) => { const r = b.root.position, k = b.root.scale.x; return o.set(r.x + (F.x * f + L.x * e) * k, r.y + y * k, r.z + (F.z * f + L.z * e) * k); };
const larga = b => { for (const l of ['E', 'D']) maoLivre(b, l); };
export const BLOCO = '#9b968d', AREIA = '#d2b27c', CIMENTO = '#8d8b88', MASSA = '#8f897d', CHAPA = '#3f6f9c';
const PAU = '#8a6238', PRETO = '#23272a';

// ---------- As coisas ----------
// Um bloco de cimento, com os dois buracos à vista por cima
const umBloco = (g, x, y, z, l, c, alto = 0.192) => { const d = BL.d / 2; g.box(x - l / 2, y, z - d, x + l / 2, y + alto, z + d, c, null, true); const b = l > 0.3 ? [-0.1, 0.1] : [0]; for (const k of b) g.top(x + k - 0.062, z - 0.042, x + k + 0.062, z + 0.042, y + alto + 0.0008, shade(BLOCO, 0.3)); };
export const UM_BLOCO = g => umBloco(g, 0, 0, 0, 0.408, shade(BLOCO, 0.95));
// Dois blocos um em cima do outro: é o que se leva de cada vez
export const DOIS = g => { umBloco(g, 0, 0, 0, 0.408, shade(BLOCO, 0.95)); umBloco(g, 0, 0.196, 0, 0.408, shade(BLOCO, 0.88)); };
export const SACO_CIM = g => { const n = 10, w = 0.25, d = 0.17, h = 0.13; for (let i = 0; i < n; i++) { const a = -w + i * 2 * w / n, b = a + 2 * w / n, k = x => h * (0.72 + 0.28 * Math.sqrt(max(0, 1 - (x / w) ** 4))), c = shade('#cfc8b6', 0.93 + (i * 7 % 4) * 0.03), q = i === 3 || i === 6 ? shade('#2f5f8a', 1) : c; g.quad([a, k(a), d], [b, k(b), d], [b, k(b), -d], [a, k(a), -d], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], q); for (const s of [1, -1]) s > 0 ? g.quad([a, 0, d], [b, 0, d], [b, k(b), d], [a, k(a), d], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], q) : g.quad([b, 0, -d], [a, 0, -d], [a, k(a), -d], [b, k(b), -d], [0, 0, -1], [[0, 0], [1, 0], [1, 1], [0, 1]], q); } for (const s of [-1, 1]) g.box(min(s * w, s * (w + 0.016)), 0.03, -d + 0.01, max(s * w, s * (w + 0.016)), 0.085, d - 0.01, shade('#b9a98a', 1), null, true); g.box(-w, -0.001, -d, w, 0.002, d, shade('#cfc8b6', 0.7), null, true); };
// O mesmo, já vazio: papel amachucado no chão
export const SACO_VAZIO = g => { for (let i = 0; i < 6; i++) { g.m = new THREE.Matrix4().makeRotationY(i * 0.25 - 0.6).setPosition(-0.17 + i * 0.07, 0.012 + (i % 2) * 0.012, sin(i * 2.1) * 0.03); g.box(-0.06, -0.01, -0.15, 0.06, 0.012, 0.15, i === 2 ? col('#2f5f8a') : shade('#cfc8b6', 0.85 + (i % 3) * 0.07), null, true); g.m = null; } };
const aro = (g, r, y, c, t = 0.006) => g.tube(Array.from({ length: 15 }, (_, i) => [cos(i / 14 * 2 * PI) * r, y, sin(i / 14 * 2 * PI) * r]), t, 5, c);
export const BALDE = cor => g => { const c = col(cor); g.lathe(0, 0, [[0.001, 0], [0.105, 0], [0.145, 0.27]], 18, c); g.lathe(0, 0, [[0.138, 0.27], [0.1, 0.012], [0.001, 0.012]], 18, shade(cor, 0.6)); aro(g, 0.143, 0.268, shade(cor, 1.2)); g.tube([[-0.145, 0.25, 0], [-0.135, 0.33, 0], [-0.07, 0.4, 0], [0, 0.415, 0], [0.07, 0.4, 0], [0.135, 0.33, 0], [0.145, 0.25, 0]], 0.005, 5, col('#8f9599')); g.tube([[-0.04, 0.413, 0], [0.04, 0.413, 0]], 0.011, 6, col(PRETO)); };
const DISCO = cor => g => g.lathe(0, 0, [[0.125, 0], [0.06, 0.006], [0.001, 0.008]], 18, col(cor));
export const TAMBOR = g => { g.lathe(0, 0, [[0.001, 0.001], [0.28, 0.001], [0.285, 0.28], [0.3, 0.29], [0.285, 0.3], [0.285, 0.57], [0.3, 0.58], [0.285, 0.59], [0.28, 0.86], [0.268, 0.86], [0.27, 0.6], [0.001, 0.6]], 22, col('#2f6db0')); aro(g, 0.276, 0.862, shade('#2f6db0', 0.7), 0.009); };
const AGUA = g => g.lathe(0, 0, [[0.27, 0], [0.001, 0]], 20, [0.16, 0.27, 0.3]);
// A tábua onde se amassa: contraplacado velho, sujo de outras massas
export const TABUA = g => { g.box(-0.78, 0, -0.6, 0.78, 0.022, 0.6, col('#a07a4c'), null, true); for (let i = 0; i < 9; i++) g.top(-0.7 + (i * 37 % 13) / 13 * 1.1, -0.5 + (i * 23 % 11) / 11 * 0.7, -0.5 + (i * 37 % 13) / 13 * 1.1, -0.34 + (i * 23 % 11) / 11 * 0.7, 0.0225 + i * 0.0002, shade(MASSA, 0.95 + (i % 3) * 0.08)); for (const s of [-1, 1]) g.box(-0.78, 0.022, s * 0.585 - 0.015, 0.78, 0.05, s * 0.585 + 0.015, shade('#a07a4c', 0.78), null, true); };
export const NIVEL = g => { g.box(-0.3, 0, -0.012, 0.3, 0.055, 0.012, col('#e0b12e'), null, true); g.box(-0.035, 0.02, -0.0135, 0.035, 0.046, 0.0135, [0.35, 0.75, 0.3], null, true); for (const s of [-1, 1]) g.box(s * 0.285 - 0.016, -0.001, -0.0135, s * 0.285 + 0.016, 0.056, 0.0135, col(PRETO), null, true); };
export const CAPACETE = g => { g.lathe(0, 0, [[0.118, 0], [0.116, 0.05], [0.095, 0.105], [0.055, 0.138], [0.001, 0.148]], 20, col('#f2c230')); g.lathe(0, 0, [[0.05, 0.128], [0.09, 0.098], [0.112, 0.05], [0.114, 0.001]], 20, shade('#f2c230', 0.5)); g.m = new THREE.Matrix4().makeScale(1, 1, 1.22).setPosition(0, 0, 0.012); g.lathe(0, 0, [[0.112, 0.004], [0.138, -0.004], [0.138, 0.002], [0.112, 0.011]], 22, shade('#f2c230', 0.92)); g.m = null; g.box(-0.012, 0.06, -0.118, 0.012, 0.152, 0.118, shade('#f2c230', 1.1)); };
// O cordel por onde se alinha o muro, entre duas estacas
export const CORDEL = (x0, x1, y) => g => { for (const x of [x0, x1]) g.box(x - 0.018, 0, -0.018, x + 0.018, y + 0.12, 0.018, col(PAU), null, true); g.tube([[x0, y, 0], [(x0 + x1) / 2, y - 0.004, 0], [x1, y, 0]], 0.003, 4, col('#f3efe2')); };

// ---------- O muro ----------
// Numa malha só: desenha-se até à peça n. Fiadas pares de blocos inteiros, ímpares com meio bloco em cada ponta. No espaço do terreno
export const MURO = { x0: -4.5, z: 7.05, base: 0.06, fiadas: 5, por: 7 }, MX1 = MURO.x0 + MURO.por * BL.w;
export const PECAS = (() => { const O = [], { x0, por, fiadas } = MURO; for (let f = 0; f < fiadas; f++) { if (f % 2) { O.push({ f, x: x0 + BL.w / 4, l: BL.w / 2 }); for (let i = 1; i < por; i++) O.push({ f, x: x0 + i * BL.w, l: BL.w }); O.push({ f, x: x0 + por * BL.w - BL.w / 4, l: BL.w / 2 }); } else for (let i = 0; i < por; i++) O.push({ f, x: x0 + (i + 0.5) * BL.w, l: BL.w }); } return O; })();
export const pecaY = p => MURO.base + p.f * BL.h + 0.016;
export class Muro {
  constructor(m, t) {
    this.t = t; const ate = this.ate0 = [], { x0, z } = MURO; this.o = m.coisa(g => {
      g.box(x0 - 0.05, -0.05, z - 0.13, MX1 + 0.05, MURO.base, z + 0.13, col('#a7a39a'), null, true); ate.push(g.i.length);
      PECAS.forEach((p, i) => { const y = MURO.base + p.f * BL.h, l = p.l, d = BL.d / 2; g.box(p.x - l / 2, y - 0.002, z - d + 0.012, p.x + l / 2, y + BL.h - 0.006, z + d - 0.012, shade(MASSA, 0.86), null, true); umBloco(g, p.x, y + 0.016, z, l - 0.012, shade(BLOCO, [0.86, 0.95, 0.9, 1, 0.92][(i * 7 + p.f * 3) % 5])); ate.push(g.i.length); });
    }, t.x, t.y, t.z, { yaw: t.yaw }); this.poe(0);
    const a = t.em((x0 + MX1) / 2, z); bloco(m, a.x, t.y + 0.6, a.z, (MX1 - x0) / 2, 0.6, BL.d / 2, t.yaw);
  }
  poe(n) { this.n = clamp(n, 0, PECAS.length); this.o.geometry.setDrawRange(0, this.ate0[this.n]); }
  // Onde assenta a peça i, no mundo, com a base no sítio
  onde(i) { const p = PECAS[i], a = this.t.em(p.x, MURO.z); return { x: a.x, y: this.t.y + pecaY(p), z: a.z, l: p.x }; }
}
export function bloco(m, x, y, z, hx, hy, hz, yaw = 0) { const w = m.g.phys.world, k = w.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: 0, y: sin(yaw / 2), z: 0, w: cos(yaw / 2) }).setCollisionGroups(FG.STATIC)); let on = true; const tira = () => { if (!on) return; on = false; w.removeCollider(k, false); }; m.noFim(tira); return tira; }

// ---------- A areia que passa a massa ----------
const TA = col(AREIA), TC = col('#a5a29d'), TM = col(MASSA), TS = shade(AREIA, 0.8), rui = (a, r) => 0.5 + 0.5 * sin(a * 5 + r * 31) * cos(a * 3 - r * 17);
export class Massa {
  // areia 0–1 (altura), cim 0–1 (o cinzento por cima), cova 0–1 (o buraco para a água), agua 0–1, mexe 0–1 (tudo ligado)
  constructor(m, x, y, z, { r = 0.46, h = 0.27 } = {}) {
    this.r = r; this.h = h; this.e = { areia: 0, cim: 0, cova: 0, agua: 0, mexe: 0 }; const n = 20, K = 9; this.V = []; this.o = m.coisa(g => { const q = (i, k) => { const a = i / n * 2 * PI, u = k / K; return [a, u]; }; for (let k = 0; k < K; k++) for (let i = 0; i < n; i++) { const c = [q(i, k + 1), q(i + 1, k + 1), q(i + 1, k), q(i, k)], p = c.map(([a, u]) => [cos(a) * u, 0, sin(a) * u]); g.quad(p[1], p[0], p[3], p[2], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], TA); for (const j of [1, 0, 3, 2]) this.V.push(c[j]); } }, x, y, z);
    this.ag = m.coisa(g => g.lathe(0, 0, [[0.17, 0], [0.001, 0.001]], 18, [0.19, 0.24, 0.25]), x, y, z); this.ag.castShadow = false; this.poe({});
  }
  alto(a, u) { const { areia, cova, mexe } = this.e, c = 0.5 + 0.5 * cos(PI * min(1, u)), b = c * lerp(1, 0.62, mexe) - cova * 0.72 * Math.exp(-((u / 0.36) ** 2)); return max(0, this.h * (b + (rui(a, u) - 0.5) * lerp(0.1, 0.2, mexe) * c)) * Math.sqrt(areia); }
  poe(o) {
    const e = Object.assign(this.e, o), G = this.o.geometry, p = G.attributes.position, c = G.attributes.color, R0 = this.r * (0.45 + 0.55 * Math.cbrt(e.areia)) * lerp(1, 1.16, e.mexe); this.o.visible = e.areia > 0.01; this.ag.visible = e.agua > 0.04 && e.mexe < 0.5; if (!this.o.visible) return;
    this.V.forEach(([a, u], i) => { const w = u * (1 + (rui(a + 1, u) - 0.5) * 0.16); p.setXYZ(i, cos(a) * w * R0, this.alto(a, u) + 0.002, sin(a) * w * R0); const q = rui(a * 1.7, u), cz = e.cim * smooth(0.95, 0.5, u + (q - 0.5) * 0.5), lig = smooth(0, 1, e.mexe * 1.7 - q * 0.7), mo = 1 - 0.34 * e.agua * max(e.mexe, smooth(0.5, 0.2, u)); for (let k = 0; k < 3; k++) { const s = lerp(lerp(TS[k], TA[k], q), TC[k], cz); c.setComponent(i, k, lerp(s, TM[k], lig) * mo); } });
    p.needsUpdate = c.needsUpdate = true; G.computeVertexNormals(); G.boundingSphere = null; this.ag.position.y = this.o.position.y + this.h * Math.sqrt(e.areia) * 0.42; this.ag.scale.setScalar(max(0.05, e.agua * (1 - e.mexe * 1.6)));
  }
}

// ---------- O carrinho de mão ----------
const CX = { id: 'obra', nome: '', cor: CHAPA, cor2: PRETO }, EIX = { y: 0.19, z: 0.66 }, PUNHO = [0.285, 0.6, -0.74], LEVE = 0.13;
const folha = (g, a, b, c, d, cor) => { const u = V(...b).sub(A.set(...a)), v = V(...d).sub(A), n = u.cross(v).normalize(), uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; g.quad(a, b, c, d, n.toArray(), uv, col(cor)); n.negate(); g.quad(b, a, d, c, n.toArray(), uv, shade(cor, 0.72)); };
const CAIXA = g => {
  const t = [[-0.3, 0.62, -0.4], [0.3, 0.62, -0.4], [0.3, 0.6, 0.46], [-0.3, 0.6, 0.46]], f = [[-0.2, 0.35, -0.2], [0.2, 0.35, -0.2], [0.2, 0.35, 0.24], [-0.2, 0.35, 0.24]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; folha(g, f[i], f[j], t[j], t[i], CHAPA); } folha(g, f[3], f[2], f[1], f[0], CHAPA); g.tube([...t, t[0]], 0.011, 6, shade(CHAPA, 1.25));
  for (const s of [-1, 1]) { g.tube([[s * 0.06, EIX.y, EIX.z], [s * 0.15, 0.32, 0.26], [s * 0.2, 0.335, -0.2], [s * PUNHO[0], PUNHO[1], PUNHO[2] + 0.1]], 0.015, 7, shade('#5b6066', 1)); g.tube([[s * PUNHO[0], PUNHO[1] - 0.004, PUNHO[2] + 0.11], [s * PUNHO[0], PUNHO[1], PUNHO[2] - 0.05]], 0.02, 8, col(PRETO)); g.tube([[s * 0.19, 0.34, -0.12], [s * 0.22, 0.012, -0.24], [s * 0.22, 0.012, -0.34], [s * 0.21, 0.36, -0.26]], 0.013, 6, shade('#5b6066', 0.9)); g.tube([[s * 0.06, EIX.y, EIX.z], [s * 0.16, 0.5, 0.4]], 0.01, 6, shade('#5b6066', 0.8)); } g.tube([[-0.07, EIX.y, EIX.z], [0.07, EIX.y, EIX.z]], 0.014, 6, col('#9aa1a5'));
};
const RODA = g => { g.m = new THREE.Matrix4().makeRotationZ(PI / 2); g.lathe(0, 0, [[0.12, -0.03], [0.165, -0.036], [0.188, -0.018], [0.188, 0.018], [0.165, 0.036], [0.12, 0.03]], 20, col('#1b1e21')); g.lathe(0, 0, [[0.03, -0.03], [0.05, -0.02], [0.12, -0.026], [0.12, 0.026], [0.05, 0.02], [0.03, 0.03]], 20, shade('#c8a13a', 0.9)); g.m = null; };
const MONTE = g => { const n = 14; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const q = (i, k) => { const a = i / n * 2 * PI, u = k / 4, s = 1 + 0.12 * sin(a * 3 + k); return [cos(a) * u * 0.27 * s, 0.17 * (1 - u * u) + 0.012 * sin(a * 4 + k * 2), sin(a) * u * 0.38 * s]; }, c = [q(i + 1, k + 1), q(i, k + 1), q(i, k), q(i + 1, k)]; g.quad(...c, [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], shade(AREIA, 0.9 + ((i * 5 + k * 3) % 4) * 0.05)); } };
const H = V();
export class CarroMao extends Carrinho {
  constructor(m, x, y, z, yaw) {
    super(m.g, CX, x, y, z, yaw); const g = m.g, malha = f => { const b = new GB(); f(b); const o = new THREE.Mesh(b.build(), g.M.prop); o.castShadow = o.receiveShadow = true; this.minhas.push(o.geometry); return o; }; this.minhas = []; const c = malha(CAIXA); this.m.geometry = c.geometry;
    this.roda = malha(RODA); this.roda.position.set(0, EIX.y, EIX.z); this.m.add(this.roda); this.carga = malha(MONTE); this.carga.geometry.computeVertexNormals(); this.carga.position.set(0, 0.46, 0.02); this.m.add(this.carga); this.th = this.t1 = 0; this.cheia(0); this.poe(); m.noFim(() => { this.some(); for (const k of this.minhas) k.dispose(); });
    /* parado também ocupa o seu lugar */ this.calco = null;
  }
  // Quanta areia leva, de 0 a 1
  cheia(k) { this.q0 = k; this.carga.visible = k > 0.02; this.carga.scale.set(0.5 + 0.5 * Math.cbrt(k), max(0.02, k), 0.5 + 0.5 * Math.cbrt(k)); this.carga.position.y = 0.37 + 0.16 * k; }
  // Levanta-se à volta da roda da frente: th é o ângulo
  poe() { if (!this.roda) { super.poe(); return; } const th = this.th, s = sin(this.yaw), c = cos(this.yaw), y0 = EIX.y * cos(th) - EIX.z * sin(th), z0 = EIX.y * sin(th) + EIX.z * cos(th), dz = EIX.z - z0, dy = EIX.y - y0; this.m.rotation.set(th, this.yaw, 0, 'YXZ'); this.m.position.set(this.x + s * dz, this.y + dy, this.z + c * dz); const a = this.xa === undefined ? 0 : (this.x - this.xa) * s + (this.z - this.za) * c; this.xa = this.x; this.za = this.z; this.roda.rotation.x += a / 0.188; this.m.updateMatrixWorld(true); }
  punhos(s, o) { return this.m.localToWorld(o.set(s * PUNHO[0], PUNHO[1], PUNHO[2])); }
  anda(dt, locked) { this.th += (LEVE - this.th) * (1 - Math.exp(-7 * dt)); super.anda(dt, locked); }
  barra(k = 15) { const s0 = sin(this.yaw), c0 = cos(this.yaw); for (const s of [1, -1]) { this.punhos(s, A); A.x += c0 * s * 0.022; A.z -= s0 * s * 0.022; (s > 0 ? this.mE : this.mD).vai(A, P.set(-c0 * s, -0.15, s0 * s), D.set(s0 * 0.45, -0.9, c0 * 0.45), k, 12); } }
  // Agarrado pelas mãos numa cena: o corpo b já está no sítio
  nasMaos(b, w = 1) { const s0 = sin(this.yaw), c0 = cos(this.yaw); for (const s of [1, -1]) { this.punhos(s, A); A.x += c0 * s * 0.022; A.z -= s0 * s * 0.022; mao(b, s > 0 ? 'E' : 'D', A, w, P.set(-c0 * s, -0.15, s0 * s), D.set(s0 * 0.45, -0.9 + this.th, c0 * 0.45), 0.2, true); } b.fecha?.(3); }
  solto() { /* fica em pé onde o largam */ this.th = 0; this.v = this.w = 0; this.poe(); }
  // Em que ponto fica o corpo de quem o leva
  atras(o, d = ATRAS) { return o.set(this.x - sin(this.yaw) * d, this.y, this.z - cos(this.yaw) * d); }
}

// ---------- Gestos ----------
// Punho em a, ponta para o lado de d, face virada para n
function aponta(o, a, d, n) { Y.copy(d).negate().normalize(); Z.copy(n).addScaledVector(Y, -n.dot(Y)).normalize(); X.crossVectors(Y, Z); o.position.copy(a); o.quaternion.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); }
const R1 = []; function entre(K, u) { let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; const a = K[i], c = K[i + 1], k = smooth(a[0], c[0], u); for (let j = 1; j < a.length; j++) R1[j - 1] = a[j] + (c[j] - a[j]) * k; return R1; }
export const tool = (m, nome) => { const o = ferramenta(m.g, nome); o.visible = false; m.noFim(() => o.removeFromParent()); return o; };
// O que vai na pá: um punhado que se vê entre cravar e virar
export function naPa(m, pa, cor = AREIA) { const o = m.coisa(g => { for (const [x, z, r] of [[0, 0, 0.1], [0.045, 0.05, 0.065], [-0.05, 0.03, 0.06], [0.01, -0.06, 0.06]]) g.sphere(x, r * 0.3, z, r, r * 0.55, r, shade(cor, 0.9 + r), null, 9, 6); }, 0, 0, 0); o.removeFromParent(); pa.add(o); o.position.set(0, -1.23, 0.012); o.rotation.x = PI / 2; o.visible = false; return o; }
// Pá nas mãos: a direita no punho de cima, a esquerda pelo cabo abaixo, até onde o braço chegar
function pega(b, S, o, a, w = 1) { T.copy(CIMA).applyQuaternion(o.quaternion).negate(); mao(b, 'D', C.copy(a).addScaledVector(CIMA, 0.018), w, P.copy(BAIXO).addScaledVector(F, 0.35), D.copy(L).addScaledVector(F, 0.5), 0.75, true); const k = S.esq ??= 0.5, q = mao(b, 'E', C.copy(a).addScaledVector(T, k).addScaledVector(CIMA, -0.012), w, P.copy(CIMA).addScaledVector(L, -0.45), D.copy(L).negate().addScaledVector(F, 0.45), 0.5, true); S.esq = clamp(k + (q > 0.004 ? -q * 0.8 : 0.006), 0.24, 0.56); S.falta = max(S.falta || 0, q); b.fecha?.(3); }
// De pé com a pá, a andar: a folha para baixo, à frente do corpo
export function comPa(pa, b, S, w = 1) { eixos(b); corpo(b, 0.14, -0.2, 1.06, A); corpo(b, 0.5, 0.34, 0.34, B); D.copy(B).sub(A).normalize(); if (w < 1) { B.copy(pa.position); Q1.copy(pa.quaternion); } aponta(pa, A, D, P.copy(F).addScaledVector(CIMA, 0.3)); if (w < 1) { pa.position.lerpVectors(B, pa.position, w); pa.quaternion.slerpQuaternions(Q1, pa.quaternion, w); A.copy(pa.position); } pega(b, S, pa, A, w); }

// Uma pazada inteira: crava em S, faz alavanca, ergue, roda o corpo e vira em T. yS e yT: para onde o corpo olha em cada um; hS, hT: alturas
export class Pazada {
  constructor(pa, G, a, { yS, yT, hS = 0.1, hT = 0.62, dS = 1.25, dT = 1.2, seg = 3.3, carga, cada, mola } = {}) { Object.assign(this, { pa, G, a, yS, yT, seg, carga, cada, mola: mola || {} }); this.dy = wrapAngle(yT - yS); this.t = 0; this.n = 0; this.p0 = pa.position.clone(); this.q0 = pa.quaternion.clone();
    this.K = [[0, 0.14, -0.2, 1.06, 0.9, 0.1, 0.45, 0.1, 0, 0, 0], [0.12, 0.1, -0.22, 1.02, dS - 0.22, 0.03, hS + 0.28, 0.26, 0, 0, 0.1], [0.24, 0.36, -0.17, 0.8, dS + 0.14, 0.02, hS - 0.03, 0.58, 0, 0, 0.3], [0.33, 0.27, -0.19, 0.72, dS + 0.08, 0.02, hS + 0.25, 0.52, 0, 0, 0.3], [0.5, 0.1, -0.24, 0.98, 1.2, 0, max(hS, hT) + 0.24, 0.14, 0, 0.9, 0], [0.56, 0.14, -0.22, 1.02, dT, 0, hT + 0.2, 0.18, 0, 1, 0], [0.66, 0.15, -0.22, 1.04, dT, 0, hT + 0.14, 0.24, 2.2, 1, 0], [0.74, 0.14, -0.22, 1.04, dT - 0.05, 0, hT + 0.22, 0.16, 1.2, 1, 0], [1, 0.14, -0.2, 1.06, 0.9, 0.1, 0.45, 0.1, 0, 0, 0]]; }
  passo(b, dt) {
    if (this.feito) return; const { pa, G, a, carga } = this, t = this.t += dt, u = min(1, t / this.seg), k = entre(this.K, u); const vira = k[8], roda = abs(vira - (this.v0 || 0)) / max(dt, 1e-4); this.v0 = vira; G.cola(a.x, a.z, this.yS + this.dy * vira, roda > 0.25 ? 0.55 : 0); eixos(b);
    const [fa, ea, ya, fb, eb, yb, inc, rol, , joe] = k; if (joe > 0.01) noCorpo(b, POSE.mexe, joe, t, 0.3); inclina(b, inc); b.bones[4].rotateX(0.2 * smooth(0.1, 0.6, inc)); corpo(b, fa, ea, ya, A); corpo(b, fb, eb, yb, B); T.copy(B).sub(A).normalize(); N.copy(CIMA).addScaledVector(F, -0.25).applyAxisAngle(T, -rol); aponta(pa, A, T, N); const e = smooth(0, 0.3, t); if (e < 1) { pa.position.lerpVectors(this.p0, pa.position, e); pa.quaternion.slerpQuaternions(this.q0, pa.quaternion, e); A.copy(pa.position); } pega(b, this.mola, pa, A, 1);
    if (carga) carga.visible = u > 0.27 && rol < 1.2 && u < 0.7; B.set(0, -1.25, 0).applyQuaternion(pa.quaternion).add(pa.position); const n = (u > 0.2) + (u > 0.62); if (n > this.n) { this.n = n; this.cada?.(n, B); } if (u >= 1) this.feito = true;
  }
}
// Mexer a massa: cada volta empurra, puxa e vira. Entre voltas fica à espera, com a pá pousada no monte
export class Mexe {
  constructor(pa, { d = 1.05, h = 0.1, seg = 1.5, cada, mola } = {}) { this.pa = pa; this.seg = seg; this.cada = cada; this.mola = mola || {}; this.u = 1; this.k0 = 0; this.K = [[0, 0.16, -0.2, 1.0, d, 0.02, h + 0.16, 0.2, 0, 0], [0.24, 0.36, -0.15, 0.84, d + 0.26, -0.04, h - 0.03, 0.54, 0, 0.18], [0.46, 0.2, -0.2, 0.86, d - 0.02, 0.1, h + 0.05, 0.42, 0, 0.16], [0.62, 0.16, -0.22, 0.98, d + 0.06, 0.1, h + 0.28, 0.24, 0.2, 0.04], [0.78, 0.16, -0.22, 1.0, d + 0.04, -0.06, h + 0.2, 0.22, 2.1, 0], [1, 0.16, -0.2, 1.0, d, 0.02, h + 0.16, 0.2, 0, 0]]; }
  volta() { this.u = 0; this.som = 0; }
  get ocupado() { return this.u < 1; }
  passo(b, dt, w = 1) {
    this.k0 = min(1, this.k0 + dt / 0.5); if (this.u < 1) { this.u = min(1, this.u + dt / this.seg); if (this.u > 0.2 && !this.som) { this.som = 1; this.cada?.(0); } if (this.u > 0.74 && this.som === 1) { this.som = 2; this.cada?.(1); } } const k = entre(this.K, this.u), e = smooth(0, 1, this.k0) * w; eixos(b); if (k[8] > 0.01) noCorpo(b, POSE.mexe, k[8] * e, 0, 0.3); inclina(b, k[6] * e); b.bones[4].rotateX(0.22 * e); corpo(b, k[0], k[1], k[2], A); corpo(b, k[3], k[4], k[5], B); T.copy(B).sub(A).normalize(); N.copy(CIMA).addScaledVector(F, -0.3).applyAxisAngle(T, -k[7]); const p0 = X.copy(this.pa.position).clone(); Q1.copy(this.pa.quaternion); aponta(this.pa, A, T, N); if (e < 1) { this.pa.position.lerpVectors(p0, this.pa.position, 0.2 + 0.8 * e); this.pa.quaternion.slerpQuaternions(Q1.clone(), this.pa.quaternion, 0.2 + 0.8 * e); A.copy(this.pa.position); } pega(b, this.mola, this.pa, A, 1);
  }
}
// Uma coisa segura com as duas mãos que passa por pontos à frente do corpo. K: [[quando, frente, esquerda, altura, tomba, dobra-se]…]; c: o ponto da
// coisa que segue o caminho; hw: meia largura, por onde as mãos lhe pegam; boca: por onde sai o que leva
export class Passa {
  constructor(o, K, { c = [0, 0, 0], hw = 0.2, hy = 0, hz = 0, boca, cada, solta, yaw = 0, joelho = 0 } = {}) { Object.assign(this, { o, K, hw, hy, hz, cada, solta, yaw, joelho }); this.c = V(...c); this.boca = boca && V(...boca); this.t = 0; this.T = K[K.length - 1][0]; this.p0 = o.position.clone(); this.q0 = o.quaternion.clone(); this.M = V(); }
  passo(b, dt) {
    if (this.feito) return; const { o, c } = this, t = this.t += dt, k = entre(this.K, min(this.T, t)), e = smooth(0, 0.35, t), w = smooth(0, 0.16, t) * (this.solta ? 1 - smooth(this.T - 0.25, this.T, t) : 1); eixos(b); if (this.joelho) noCorpo(b, POSE.mexe, this.joelho * smooth(0.2, 0.9, k[4]), t, 0.3); inclina(b, k[4]); b.bones[4].rotateX(0.24 * smooth(0, 0.5, e));
    Q.setFromAxisAngle(CIMA, b.root.rotation.y + this.yaw); Q1.setFromAxisAngle(L, k[3]); Q1.multiply(Q); corpo(b, k[0], k[1], k[2], A); A.sub(C.copy(c).applyQuaternion(Q1)); o.position.lerpVectors(this.p0, A, e); o.quaternion.slerpQuaternions(this.q0, Q1, e); o.visible = true;
    for (const s of [1, -1]) { C.set(0, 0, 0); this.yaw ? C.set(0, this.hy, 0).addScaledVector(H.set(cos(-this.yaw), 0, -sin(-this.yaw)), s * this.hw) : C.set(s * this.hw, this.hy, this.hz); C.applyQuaternion(o.quaternion).add(o.position); mao(b, s > 0 ? 'E' : 'D', C, w, P.copy(L).multiplyScalar(-s).addScaledVector(CIMA, 0.35), D.copy(F).addScaledVector(CIMA, -0.1), 0.25, true); }
    if (this.boca) this.M.copy(this.boca).applyQuaternion(o.quaternion).add(o.position); this.cada?.(t, k[3], this.M, dt); if (t >= this.T) { this.feito = true; if (this.solta) larga(b); }
  }
}
// A mão direita com a colher estende a massa, a esquerda apoia-se no joelho ou no bloco. a, b: as pontas da cama; cresce(k): quanto já está
export class Colher {
  constructor(o, a, c, { seg = 3, cada, baixo = 1 } = {}) { this.o = o; this.a = a.clone(); this.b = c.clone(); this.seg = seg; this.cada = cada; this.baixo = baixo; this.t = 0; this.n = 0; this.p0 = o.position.clone(); }
  passo(b, dt) {
    if (this.feito) return; const { o } = this, t = this.t += dt, S0 = this.seg, w = smooth(0, 0.4, t) * (1 - smooth(S0 - 0.4, S0, t)), k = this.k = clamp((t - 0.5) / (S0 - 1), 0, 1), f = t * 7; eixos(b); noCorpo(b, POSE.mexe, w * this.baixo, t, 0.3); inclina(b, 0.18 * w + 0.1 * (1 - this.baixo) * w); b.bones[4].rotateX(0.1 * w);
    B.lerpVectors(this.a, this.b, k); B.y += 0.035 + 0.02 * max(0, sin(f)); B.addScaledVector(F, 0.03 * cos(f)); /* a folha vai quase deitada, com o punho virado para quem trabalha */ D.copy(F).multiplyScalar(0.62).addScaledVector(L, 0.5).addScaledVector(CIMA, -0.3 - 0.12 * sin(f)).normalize(); A.copy(B).addScaledVector(D, -0.25); T.copy(D); aponta(o, A, D, N.copy(BAIXO).addScaledVector(F, 0.2)); o.visible = w > 0.15; mao(b, 'D', A, w, P.copy(BAIXO).addScaledVector(L, 0.5), D.copy(T).addScaledVector(CIMA, 0.2), 0.45, true); b.fecha?.(2); corpo(b, 0.42, 0.2, lerp(0.95, 0.5, this.baixo), A); mao(b, 'E', A, w * 0.9, P.copy(BAIXO), D.copy(F), 0.5, true);
    const n = floor(f / PI); if (n > this.n) { this.n = n; if (n % 2 && k > 0 && k < 1) this.cada?.(k, B); } if (t >= S0) { this.feito = true; o.visible = false; larga(b); }
  }
}
// Acertar o bloco: a esquerda segura-o, a direita bate-lhe com o maço de borracha. bate(): uma pancada
export class Bate {
  constructor(o, c, { baixo = 1, cada } = {}) { this.o = o; this.c = c.clone(); this.baixo = baixo; this.cada = cada; this.t = 0; this.u = 1; this.sai = 0; }
  bate() { this.u = 0; this.deu = false; }
  get ocupado() { return this.u < 1; }
  passo(b, dt) {
    const t = this.t += dt, { o, c } = this; if (this.fim) this.sai = min(1, this.sai + dt / 0.4); const w = smooth(0, 0.4, t) * (1 - this.sai); if (this.u < 1) { this.u = min(1, this.u + dt / 0.5); if (this.u > 0.42 && !this.deu) { this.deu = true; this.cada?.(); } } const u = this.u, h = u < 0.42 ? smooth(0, 0.22, u) * (1 - smooth(0.26, 0.42, u)) : 0.25 * smooth(0.42, 0.6, u) * (1 - smooth(0.7, 1, u)); eixos(b); noCorpo(b, POSE.mexe, w * this.baixo, t, 0.3); inclina(b, (0.16 + 0.12 * (1 - this.baixo)) * w); b.bones[4].rotateX(0.12 * w);
    B.copy(c).addScaledVector(L, -0.1).addScaledVector(CIMA, 0.05 + 0.16 * h); A.copy(B).addScaledVector(F, -0.24).addScaledVector(L, -0.06).addScaledVector(CIMA, 0.03 + 0.1 * h); D.copy(B).sub(A).normalize(); T.copy(D); aponta(o, A, D, N.copy(BAIXO)); o.visible = w > 0.3; mao(b, 'D', A, w, P.copy(L).addScaledVector(BAIXO, 0.5), D.copy(T), 0.5, true); A.copy(c).addScaledVector(L, 0.15).addScaledVector(CIMA, 0.012); mao(b, 'E', A, w, P.copy(BAIXO), D.copy(F).addScaledVector(L, -0.4), 0.5, true); b.fecha?.(2); if (this.sai >= 1) { this.feito = true; o.visible = false; larga(b); }
  }
}
// Pó e areia a cair de M até ao chão y
export const cai = (m, M, y, dt, cor = [0.62, 0.5, 0.33], S = {}) => { if ((S.t = (S.t || 0) + dt) < 0.03) return; S.t = 0; const s = m.g.fx?.smoke; if (!s) return; for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, r = Math.random() * 0.07; s.add({ x: M.x + cos(a) * r, y: M.y, z: M.z + sin(a) * r, vx: cos(a) * 0.12, vy: -0.4, vz: sin(a) * 0.12, l: 0.5, s0: 0.05, s1: 0.11, r: cor[0], g: cor[1], b: cor[2], a: 0.75, grav: 6, drag: 0.4, floor: y + 0.02 }); } };
// O fio de água entre a boca do balde e o monte
export function fio(m) { const o = m.coisa(g => g.tube([[0, 0, 0], [0.004, -0.5, 0], [0, -1, 0]], 0.02, 8, [0.5, 0.66, 0.7]), 0, 0, 0); o.castShadow = false; o.visible = false; return { o, poe(M, y, on) { o.visible = on; if (on) { o.position.copy(M); o.scale.set(1, max(0.05, M.y - y), 1); o.rotation.y = Math.random() * 6; } } }; }
// O balde com o que leva dentro: 0 vazio, 1 cheio
export function comBalde(m, cor, dentro, x, y, z, yaw = 0) { const o = m.coisa(BALDE(cor), x, y, z, { yaw }), d = m.coisa(DISCO(dentro), 0, 0, 0); d.removeFromParent(); o.add(d); o.cheio = k => { d.visible = k > 0.03; d.position.y = 0.03 + 0.19 * k; d.scale.setScalar(0.86 + 0.2 * k); }; o.cheio(0); return o; }
export function tambor(m, x, y, z) { const o = m.coisa(TAMBOR, x, y, z), a = m.coisa(AGUA, x, y + 0.79, z); a.castShadow = false; bloco(m, x, y + 0.43, z, 0.27, 0.43, 0.27); return o; }
// Espetada no monte (ou encostada): com a folha em baixo e o cabo para o ar
export function crava(pa, x, y, z, yaw, tomba = 0.14, fundo = 0.2) { pa.rotation.set(-tomba, yaw, 0, 'YXZ'); pa.updateMatrix(); A.set(0, -1.36, 0).applyQuaternion(pa.quaternion); pa.position.set(x - A.x, y - fundo - A.y, z - A.z); pa.visible = true; }
// Volta a ficar espetada: a pá vai das mãos ao sítio e só lá é que se larga
export class Larga { constructor(pa, S, f, seg = 0.9) { this.pa = pa; this.S = S; this.seg = seg; this.t = 0; this.p0 = pa.position.clone(); this.q0 = pa.quaternion.clone(); f(pa); this.p1 = pa.position.clone(); this.q1 = pa.quaternion.clone(); pa.position.copy(this.p0); pa.quaternion.copy(this.q0); }
  passo(b, dt) { if (this.feito) return; const t = this.t += dt, k = smooth(0, this.seg * 0.72, t), w = 1 - smooth(this.seg * 0.74, this.seg, t); eixos(b); inclina(b, 0.16 * sin(PI * min(1, t / this.seg))); this.pa.position.lerpVectors(this.p0, this.p1, k); this.pa.quaternion.slerpQuaternions(this.q0, this.q1, k); pega(b, this.S, this.pa, A.copy(this.pa.position), w); if (t >= this.seg) { this.feito = true; larga(b); } } }
// Outra pessoa pousa no chão o que traz nos braços: agacha-se com a coisa até lá, larga e levanta-se
export async function poeNoChao(m, e, o, d, yaw, hw = 0.2, seg = 1.2) {
  const p0 = o.position.clone(), q0 = o.quaternion.clone(), q1 = new THREE.Quaternion().setFromAxisAngle(CIMA, yaw); let t = 0; o.dono = null; if (e.leva === o) e.leva = null; e.face = false; e.yaw = Math.atan2(d.x - e.pos.x, d.z - e.pos.z);
  e.aposPose = (b, dt) => { t += dt; const k = smooth(0.1, seg, t), w = smooth(0, 0.8 * seg, t) * (1 - smooth(seg + 0.1, seg + 0.7, t)), h = 1 - smooth(seg, seg + 0.3, t); eixos(b); noCorpo(b, POSE.mexe, w, t, 0.3); inclina(b, 0.3 * w); o.position.lerpVectors(p0, d, k); o.quaternion.slerpQuaternions(q0, q1, k); b.root.updateMatrixWorld(true); for (const s of [1, -1]) { C.copy(o.position).addScaledVector(L, s * hw); C.y += 0.1; mao(b, s > 0 ? 'E' : 'D', C, h, P.copy(L).multiplyScalar(-s).addScaledVector(CIMA, 0.25), D.copy(F).addScaledVector(CIMA, -0.3), 0.3, true); } };
  await m.espera(dt => { if (!e._b || !e.visto) t += dt || 0; return e.gone || t > seg + 0.7; }); e.aposPose = null; if (e._b) larga(e._b); o.position.copy(d); o.quaternion.copy(q1); m.g.audio.golpe?.('chao', 0.3, d.x, d.y, d.z);
}
