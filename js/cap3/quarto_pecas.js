// Peças de «O quarto»: a cama às peças, a vassoura e o pó, as portadas da janela, a mala e a roupa nos cabides. As medidas da cama são as da
// cama de casal de js/casas/mobilia.js, para no fim a montada à mão e a da casa serem a mesma.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { almofada, fofo } from '../casas/fofos.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { clamp, lerp, smooth } from '../util.js';
const { sin, cos, PI, min, max, abs, hypot } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
const A = V(), B = V(), C = V(), P = V(), D = V(), F = V(), L = V(), Q = new THREE.Quaternion();
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };
export const MAD = '#6b4526', LENCOL = '#efe9dc', LARG = 1.44, COMP = 2.0;

// ---------- A cama às peças ----------
// Cada uma com a base em y = 0 e o centro na origem, na posição em que fica montada
export const CABECEIRA = g => { const c = col(MAD), e = shade(MAD, 0.8), w = LARG / 2 + 0.05; g.box(-w, 0, -0.035, w, 0.96, 0.035, c, null, true); for (let i = -3; i <= 3; i++) g.box(i * 0.19 - 0.025, 0.55, 0.035, i * 0.19 + 0.025, 0.89, 0.05, e); g.box(-w - 0.015, 0.94, -0.045, w + 0.015, 0.975, 0.045, e); };
export const PES = g => { const c = col(MAD), e = shade(MAD, 0.7), w = LARG / 2 + 0.03; g.box(-w, 0.1, -0.025, w, 0.28, 0.025, c, null, true); for (const s of [-1, 1]) g.box(s * (w - 0.07) - 0.04, 0, -0.04, s * (w - 0.07) + 0.04, 0.1, 0.04, e, null, true); };
// Uma travessa: ao comprido em z
const travessa = (g, x) => { const c = col(MAD); g.box(x - 0.02, 0, -COMP / 2, x + 0.02, 0.18, COMP / 2, c, null, true); g.box(x - 0.035, 0.03, -COMP / 2 + 0.05, x + 0.035, 0.06, COMP / 2 - 0.05, shade(MAD, 0.85)); };
export const TRAVESSAS = g => { g.m = new THREE.Matrix4().makeRotationY(PI / 2); travessa(g, -0.035); travessa(g, 0.035); g.m = null; for (const x of [-0.62, 0.62]) g.box(x - 0.02, -0.004, -0.085, x + 0.02, 0.19, 0.085, col('#c9a565')); };
export const TRAVESSA = g => travessa(g, 0);
// As ripas, presas por duas fitas: enroladas vão ao colo, estendidas ficam de travessa a travessa
const RIPAS = 13;
export const RIPAS_CHAO = g => { for (let i = 0; i < RIPAS; i++) { const z = (i + 0.5) * (COMP - 0.06) / RIPAS; g.box(-LARG / 2 + 0.02, 0, z - 0.045, LARG / 2 - 0.02, 0.018, z + 0.045, shade('#c79c63', 0.9 + (i * 7 % 5) * 0.045), null, true); } for (const x of [-0.5, 0.5]) g.box(x - 0.02, 0.018, 0.02, x + 0.02, 0.0205, COMP - 0.08, col('#e8e2d2')); };
export const RIPAS_ROLO = g => { const r = 0.13; for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI, k = new THREE.Matrix4().makeRotationX(a); k.setPosition(0, r + cos(a) * (r - 0.012), sin(a) * (r - 0.012)); g.m = k; g.box(-LARG / 2 + 0.02, -0.012, -0.036, LARG / 2 - 0.02, 0.012, 0.036, shade('#c79c63', 0.88 + (i * 7 % 5) * 0.045), null, true); } g.m = new THREE.Matrix4().makeRotationZ(PI / 2).setPosition(0, r, 0); for (const x of [-0.5, 0.5]) g.lathe(0, 0, [[r * 1.02, x - 0.022], [r * 1.05, x], [r * 1.02, x + 0.022]], 16, col('#e8e2d2')); g.m = null; };
// O colchão novo vem enrolado e apertado por duas fitas
export const COLCHAO_ROLO = g => { const r = 0.2, n = 22; g.m = new THREE.Matrix4().makeRotationZ(PI / 2).setPosition(0, r, 0); const H = LARG / 2 - 0.02; g.lathe(0, 0, [[0.03, -H], [0.07, -H - 0.006], [0.11, -H], [0.15, -H - 0.006], [r - 0.015, -H], [r, -H + 0.02], [r, H - 0.02], [r - 0.015, H], [0.15, H + 0.006], [0.11, H], [0.07, H + 0.006], [0.03, H]], n, col('#e9e4d8')); for (const x of [-0.42, 0.42]) g.lathe(0, 0, [[r * 0.985, x - 0.03], [r * 0.99, x], [r * 0.985, x + 0.03]], n, col('#2f6f7d')); for (const s of [-1, 1]) for (const q of [0.055, 0.095, 0.135]) g.lathe(0, 0, s > 0 ? [[q - 0.006, H + 0.002], [q + 0.006, H + 0.002]] : [[q + 0.006, -H - 0.002], [q - 0.006, -H - 0.002]], n, shade('#e9e4d8', 0.72)); g.m = null; };
// Estendido, de z = 0 a z = COMP, à grossura de quem já encheu
export const COLCHAO = g => { fofo(g, 0, 0, COMP / 2, LARG, 0.24, COMP, 0.04, col('#e9e4d8'), null, 0.012); for (let i = -3; i <= 3; i++) g.box(i * 0.19 - 0.012, 0.2405, 0.06, i * 0.19 + 0.012, 0.242, COMP - 0.06, col('#a9bcc4')); };
// A roupa da cama: dobrada ao colo e estendida, com as medidas do colchão. dobra: a parte virada para trás
export const DOBRADA = cor => g => { for (let i = 0; i < 4; i++) fofo(g, (i % 2) * 0.008, i * 0.032, 0, 0.44 - (i % 2) * 0.012, 0.034, 0.32, 0.014, shade(cor, 0.94 + (i % 2) * 0.08), null, 0); };
export const LENCOL_CAMA = g => { const c = col(LENCOL); fofo(g, 0, 0.235, COMP / 2 + 0.005, LARG + 0.014, 0.014, COMP + 0.012, 0.006, c, null, 0); for (const s of [-1, 1]) g.box(s * (LARG / 2 + 0.006) - 0.003, 0.03, 0.02, s * (LARG / 2 + 0.006) + 0.003, 0.24, COMP - 0.02, shade(LENCOL, 0.94)); g.box(-LARG / 2, 0.03, COMP + 0.002, LARG / 2, 0.24, COMP + 0.008, shade(LENCOL, 0.94)); };
export const COLCHA = cor => g => { const c = col(cor), C2 = shade(cor, 0.72), L2 = LARG / 2; fofo(g, 0, 0.195, 1.31, LARG + 0.064, 0.09, 1.426, 0.035, c, null, 0); for (const s of [-1, 1]) g.box(s * (L2 + 0.022) - 0.01, -0.07, 0.61, s * (L2 + 0.022) + 0.01, 0.26, 2.01, c); g.box(-L2 - 0.025, -0.07, 2.01, L2 + 0.025, 0.26, 2.03, c); for (const q of [1.0, 1.5, 1.86]) g.box(-L2, 0.2825, q - 0.035, L2, 0.2865, q + 0.035, C2); fofo(g, 0, 0.215, 0.58, LARG + 0.07, 0.082, 0.22, 0.035, col(LENCOL), null, 0); };
export const ALMOFADAS = g => { for (const s of [-1, 1]) { g.m = new THREE.Matrix4().makeTranslation(s * LARG * 0.245, 0, 0); almofada(g, LARG * 0.45, 0.165, 0.45, col(LENCOL)); g.m = null; } };
export const ALMOFADA = g => almofada(g, LARG * 0.45, 0.165, 0.45, col(LENCOL)), DUAS_ALMOFADAS = g => { for (const y of [0, 0.145]) { g.m = new THREE.Matrix4().makeRotationY(y ? 0.07 : 0).setPosition(y * 0.1, y + 0.02, 0); almofada(g, LARG * 0.45, 0.165, 0.45, y ? col(LENCOL) : shade(LENCOL, 0.95)); g.m = null; } };
export const PARAFUSO = g => { g.sphere(0, 0, 0, 0.014, 0.014, 0.008, col('#c9ced1'), null, 8, 6); g.box(-0.009, -0.002, 0.006, 0.009, 0.002, 0.0095, col('#4b5054')); };
export const CHAVE_FENDAS = g => { g.tube([[0, 0.02, 0], [0, 0.1, 0]], [0.015, 0.017], 8, col('#d9a441')); g.tube([[0, 0.02, 0], [0, -0.09, 0]], 0.0038, 6, col('#aeb4b8')); };
// A mesinha de cabeceira com o candeeiro. A lâmpada acende-se à parte
export const MESINHA = g => { const c = col(MAD), e = shade(MAD, 0.78); g.box(-0.23, 0.04, -0.2, 0.23, 0.46, 0.2, c, null, true); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.19 - 0.02, 0, b * 0.16 - 0.02, a * 0.19 + 0.02, 0.04, b * 0.16 + 0.02, e); g.box(-0.245, 0.46, -0.215, 0.245, 0.485, 0.215, e, null, true); g.box(-0.2, 0.27, 0.2, 0.2, 0.43, 0.212, shade(MAD, 1.12)); g.sphere(0, 0.35, 0.222, 0.016, 0.016, 0.014, col('#c9b06a')); g.lathe(0, -0.02, [[0.001, 0.486], [0.07, 0.486], [0.07, 0.5], [0.018, 0.515], [0.014, 0.64], [0.001, 0.642]], 12, col('#8a6a3f')); g.lathe(0, -0.02, [[0.115, 0.645], [0.075, 0.815]], 14, shade('#ead9b4', 0.86)); g.lathe(0, -0.02, [[0.073, 0.815], [0.113, 0.645]], 14, shade('#ead9b4', 0.7)); };
// A caixa de cartão onde veio a roupa da cama
export const CAIXA = g => { const c = '#b98d58'; g.box(-0.27, 0, -0.2, 0.27, 0.02, 0.2, shade(c, 0.7), null, true); for (const s of [-1, 1]) { g.box(s * 0.265 - 0.006, 0, -0.2, s * 0.265 + 0.006, 0.3, 0.2, col(c)); g.box(-0.27, 0, s * 0.195 - 0.006, 0.27, 0.3, s * 0.195 + 0.006, shade(c, 0.93)); g.m = new THREE.Matrix4().makeRotationZ(-s * 0.95).setPosition(s * 0.27, 0.3, 0); g.box(-0.004, 0, -0.19, 0.004, 0.17, 0.19, shade(c, 1.06)); g.m = null; } g.box(-0.09, 0.12, 0.2012, 0.09, 0.2, 0.2022, col('#8a5f33')); };

// ---------- A janela ----------
// Portada de tábuas, com a dobradiça em x = 0 e a folha para s. Fechada fica no plano da parede
export const PORTADA = (s, w, h) => g => { const c = '#4d7a6a'; for (let i = 0; i < 4; i++) { const a = i * w / 4 + 0.004, b = (i + 1) * w / 4 - 0.004; g.box(min(s * a, s * b), -h / 2, 0, max(s * a, s * b), h / 2, 0.022, shade(c, 0.9 + (i * 3 % 4) * 0.06), null, true); } for (const y of [-h * 0.32, h * 0.32]) g.box(min(s * 0.01, s * (w - 0.01)), y - 0.04, 0.022, max(s * 0.01, s * (w - 0.01)), y + 0.04, 0.04, shade(c, 0.78)); g.box(s * (w - 0.05) - 0.012, -0.05, 0.022, s * (w - 0.05) + 0.012, 0.05, 0.045, col('#c9b06a')); };
// Teia de aranha num canto do tecto: raios e voltas finas
export const TEIA = (r = 0.5) => g => { const c = [0.78, 0.77, 0.74], n = 6, p = (i, k) => { const a = i / (n - 1) * PI / 2; return [cos(a) * r * k, -0.14 * k * (1 + 0.5 * sin(a * 2)), sin(a) * r * k]; }; for (let i = 0; i < n; i++) g.tube([[0, 0, 0], p(i, 1)], 0.0022, 3, c); for (const k of [0.3, 0.5, 0.72, 0.93]) for (let i = 0; i < n - 1; i++) { const a = p(i, k), b = p(i + 1, k); g.tube([a, [(a[0] + b[0]) / 2 * 0.94, (a[1] + b[1]) / 2 - 0.012, (a[2] + b[2]) / 2 * 0.94], b], 0.0017, 3, c); } };

// ---------- A vassoura e o pó ----------
// Cabo ao comprido em y, com as cerdas em baixo: a ponta que toca no chão está na origem
export const VASSOURA = g => { g.tube([[0, 0.16, 0], [0, 1.36, 0]], 0.0125, 8, col('#b98d58')); g.sphere(0, 1.365, 0, 0.015, 0.02, 0.015, col('#a3202a'), null, 8, 6); g.box(-0.135, 0.125, -0.024, 0.135, 0.17, 0.024, col('#a3202a'), null, true); for (let i = 0; i < 9; i++) { const x = -0.12 + i * 0.03; g.tube([[x, 0.13, 0], [x * 1.18, 0.002, (i % 2 ? 1 : -1) * 0.012]], [0.014, 0.019], 5, shade('#d9b870', 0.86 + (i * 5 % 4) * 0.07)); } };
export const PA = g => { const c = col('#2f6db0'); g.box(-0.13, 0, -0.01, 0.13, 0.008, 0.2, c, null, true); for (const s of [-1, 1]) g.box(s * 0.126 - 0.004, 0, -0.01, s * 0.126 + 0.004, 0.05, 0.18, c); g.box(-0.13, 0, -0.018, 0.13, 0.06, -0.008, c); g.tube([[0, 0.045, -0.012], [0, 0.085, -0.16]], 0.013, 7, shade('#2f6db0', 0.8)); };
export const SACO = g => { const c = '#23272b'; g.lathe(0, 0, [[0.001, 0], [0.17, 0.006], [0.215, 0.1], [0.2, 0.24], [0.165, 0.33], [0.19, 0.38], [0.175, 0.378], [0.15, 0.32], [0.001, 0.3]], 13, col(c)); for (let i = 0; i < 6; i++) { const a = i * 1.05; g.sphere(cos(a) * 0.15, 0.34, sin(a) * 0.15, 0.04, 0.05, 0.03, shade(c, 1.25), null, 6, 5); } };
// Um monte de pó e folhas secas numa malha só. Cada floco tem casa (x, z) e vai para o monte (tx, tz) quando a vassoura passa. k: 0 espalhado, 1 varrido
export class Po {
  constructor(m, L, [tx, tz], y, r = 0.55, n = 26, [cx, cz] = [0, 0]) {
    this.pelicula(m, L, cx, cz, y);
    this.L = L; this.y = y; this.t = [tx, tz]; this.n = n; this.K = L.map(() => 0); this.f = []; const b = new GB(), H = ['#8a7a5c', '#6f6149', '#a08a60', '#7a5a34', '#94866a']; let s = 77; const u = () => (s = s * 16807 % 2147483647) / 2147483647;
    L.forEach(([x, z], j) => { for (let i = 0; i < n; i++) { const a = u() * 6.283, d = Math.sqrt(u()) * r, folha = i % 5 === 0, w = folha ? 0.035 + u() * 0.03 : 0.012 + u() * 0.026, v0 = b.count, q = u() * 3.1; b.m = new THREE.Matrix4().makeRotationY(q); if (folha) { const c = shade(i % 2 ? '#8a5a2a' : '#a8813e', 0.8 + u() * 0.4); b.sphere(0, 0.008, 0, w, 0.006, w * 0.45, c, null, 6, 4); } else b.sphere(0, 0.003, 0, w, 0.006 + u() * 0.007, w * (0.6 + u() * 0.4), shade(H[i % 5], 0.8 + u() * 0.35), null, 6, 4); b.m = null; const e = Math.sqrt(u()) * 0.17, c = u() * 6.283; this.f.push({ j, v0, v1: b.count, x: x + cos(a) * d, z: z + sin(a) * d, tx: tx + cos(c) * e, tz: tz + sin(c) * e * 0.8, h: 0.075 * (1 - e / 0.19) * u(), at: u() * 0.55 }); } });
    this.base = Float32Array.from(b.p); const o = this.o = new THREE.Mesh(b.build(), m.g.M.prop); o.frustumCulled = false; o.receiveShadow = true; m.g.scene.add(o); m.noFim(() => this.tira()); L.forEach((_, j) => this.poe(j, 0));
  }
  // A película de pó no chão: escurece-o, mais nos sítios por varrer, e vai-se embora com a vassoura
  pelicula(m, L, cx, cz, y) {
    const nx = 32, nz = 30, W = 6.36, F = 5.96, P = [], I = [], w = this.w = []; let s = 4241; const u = () => (s = s * 16807 % 2147483647) / 2147483647; const R = Array.from({ length: 9 * 9 }, u), ruido = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = smooth(0, 1, a - i), g = smooth(0, 1, b - j), q = (p, r) => R[(r % 9) * 9 + p % 9]; return lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), g); };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = cx + (i / nx - 0.5) * W, z = cz + (j / nz - 0.5) * F; P.push(x, y + 0.0015, z); w.push({ b: 0.2 + 0.34 * ruido(i * 0.23, j * 0.25) + 0.1 * u(), z: L.map(([a, b]) => 0.62 * Math.exp(-(((x - a) ** 2 + (z - b) ** 2) / 0.42)) * (0.75 + 0.5 * u())) }); if (i < nx && j < nz) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(I); this.mp = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true, depthWrite: false, fog: false, toneMapped: false }); this.pel = new THREE.Mesh(g, this.mp); this.pel.frustumCulled = false; this.pel.renderOrder = 1; m.g.scene.add(this.pel);
  }
  tinge() { const c = this.pel.geometry.attributes.color, a = c.array, K = this.K, r = K.reduce((x, y) => x + y, 0) / K.length; this.w.forEach((w, i) => { let d = w.b * (1 - r); for (let j = 0; j < K.length; j++) d += w.z[j] * (1 - K[j]); d = min(1, d); a[i * 3] = 1 - 0.66 * d; a[i * 3 + 1] = 1 - 0.72 * d; a[i * 3 + 2] = 1 - 0.8 * d; }); c.needsUpdate = true; this.pel.visible = r < 0.999; }
  poe(j, k) { this.K[j] = k; this.tinge(); const p = this.o.geometry.attributes.position, a = p.array, b = this.base; for (const f of this.f) { if (f.j !== j) continue; const u = smooth(f.at, f.at + 0.45, k), x = lerp(f.x, f.tx, u), z = lerp(f.z, f.tz, u), y = this.y + f.h * u + sin(PI * u) * 0.035; for (let i = f.v0; i < f.v1; i++) { a[i * 3] = b[i * 3] + x; a[i * 3 + 1] = b[i * 3 + 1] + y; a[i * 3 + 2] = b[i * 3 + 2] + z; } } p.needsUpdate = true; }
  // Apanhado com a pá: o monte encolhe até desaparecer
  apanha(k) { const p = this.o.geometry.attributes.position, a = p.array, b = this.base; for (const f of this.f) { const u = smooth(f.at, f.at + 0.45, k), e = 1 - u; for (let i = f.v0; i < f.v1; i++) { a[i * 3] = b[i * 3] * e + f.tx; a[i * 3 + 1] = b[i * 3 + 1] * e + this.y + f.h * e + u * 0.05; a[i * 3 + 2] = b[i * 3 + 2] * e + f.tz; } } p.needsUpdate = true; this.o.visible = k < 0.99; }
  tira() { this.o.removeFromParent(); this.o.geometry.dispose(); this.pel.removeFromParent(); this.pel.geometry.dispose(); this.mp.dispose(); }
}
const X1 = V(), Y1 = V(), Z1 = V(), M4 = new THREE.Matrix4();
// A vassoura nas duas mãos: a ponta vai e vem no chão à frente dos pés. de, para: para que lado se empurra o pó (yaw)
export class Varre {
  constructor(o, y, { seg = 3.4, cada, alto = 0 } = {}) { this.o = o; this.y = y; this.seg = seg; this.cada = cada; this.alto = alto; this.t = 0; this.s0 = 0; }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, T = this.seg, w = smooth(0, 0.35, t) * (1 - smooth(T - 0.3, T, t)), o = this.o, fase = t * 4.1, v = sin(fase); eixos(b); inclina(b, (this.alto ? -0.14 : 0.22) * w); b.bones[1].rotateY(v * 0.13 * w); b.bones[4].rotateX((this.alto ? -0.35 : 0.2) * w); const r = b.root.position;
    // Ponta no chão (ou no canto do tecto), punho de cima ao pé do ombro direito
    if (this.alto) { B.set(r.x, this.y + this.alto + 0.06 * sin(fase), r.z).addScaledVector(F, 0.62).addScaledVector(L, 0.1 + 0.14 * cos(fase)); C.set(r.x, r.y + 0.98, r.z).addScaledVector(F, 0.24).addScaledVector(L, -0.06); } else { B.set(r.x, this.y + 0.004 + 0.035 * max(0, cos(fase)) , r.z).addScaledVector(F, 0.56 + 0.07 * v).addScaledVector(L, 0.34 * v - 0.02); C.set(r.x, r.y + 1.27, r.z).addScaledVector(F, 0.2).addScaledVector(L, -0.13 - 0.05 * v); }
    Y1.subVectors(C, B).normalize(); X1.copy(L).addScaledVector(Y1, -L.dot(Y1)).normalize(); Z1.crossVectors(X1, Y1); o.quaternion.setFromRotationMatrix(M4.makeBasis(X1, Y1, Z1)); o.position.copy(B); const c = abs(C.distanceTo(B));
    for (const [l, d] of [['D', this.alto ? 0.42 : min(1.2, c - 0.02)], ['E', this.alto ? 0.16 : min(0.84, c - 0.38)]]) { A.copy(B).addScaledVector(Y1, this.alto ? c - 0.28 + d * 0.6 : d); const s = l === 'E' ? 1 : -1; mao(b, l, A.addScaledVector(L, s * 0.012), w, P.copy(L).multiplyScalar(-s).addScaledVector(F, l === 'E' ? -0.2 : 0.3), D.copy(F).addScaledVector(BAIXO, 0.35), 0.12, true); } b.fecha?.(3);
    if (v > 0.2 && this.s0 <= 0.2) this.cada?.(t / T, B); this.s0 = v; this.k = clamp((t - 0.35) / (T - 0.8), 0, 1); if (t >= T) { this.feito = true; for (const l of ['E', 'D']) maoLivre(b, l); }
  }
}

// ---------- A mala e a roupa ----------
export const MALA = { w: 0.62, d: 0.4, h: 0.2, cor: '#7a4630' };
export const MALA_FUNDO = g => { const { w, d, h, cor } = MALA, c = col(cor), e = shade(cor, 0.7), f = h * 0.72; g.box(-w / 2, 0, -d / 2, w / 2, 0.012, d / 2, c, null, true); for (const s of [-1, 1]) { g.box(s * (w / 2 - 0.006) - 0.006, 0, -d / 2, s * (w / 2 - 0.006) + 0.006, f, d / 2, c); g.box(-w / 2, 0, s * (d / 2 - 0.006) - 0.006, w / 2, f, s * (d / 2 - 0.006) + 0.006, c); g.box(s * 0.17 - 0.016, 0, d / 2, s * 0.17 + 0.016, f, d / 2 + 0.005, e); } g.box(-w / 2 + 0.012, 0.012, -d / 2 + 0.012, w / 2 - 0.012, 0.02, d / 2 - 0.012, col('#d9c39a')); g.tube([[-0.07, f * 0.6, d / 2 + 0.004], [-0.06, f * 0.6, d / 2 + 0.04], [0.06, f * 0.6, d / 2 + 0.04], [0.07, f * 0.6, d / 2 + 0.004]], 0.008, 6, e); };
// A tampa, com a dobradiça na origem: fechada desce para +z
export const MALA_TAMPA = g => { const { w, d, h, cor } = MALA, c = shade(cor, 1.06), e = shade(cor, 0.7), f = h * 0.28; g.box(-w / 2, f - 0.012, 0, w / 2, f, d, c, null, true); for (const s of [-1, 1]) { g.box(s * (w / 2 - 0.006) - 0.006, 0, 0, s * (w / 2 - 0.006) + 0.006, f, d, c); g.box(s * 0.17 - 0.016, 0, d - 0.001, s * 0.17 + 0.016, f, d + 0.006, e); } g.box(-w / 2, 0, d - 0.012, w / 2, f, d, c); g.box(-w / 2, 0, 0, w / 2, f, 0.012, c); };
// Peças de roupa: dobradas dentro da mala e penduradas no cabide. O gancho do cabide está na origem
export const PECAS = [['camisa', '#e8e2d4'], ['pano', '#a3482a'], ['calcas', '#2c3f63']];
export const DOBRA = ([, cor]) => g => { const c = col(cor); fofo(g, 0, 0, 0, 0.26, 0.05, 0.3, 0.018, c, null, 0); g.box(-0.1, 0.0505, -0.02, 0.1, 0.052, 0.1, shade(cor, 0.8)); if (cor === '#a3482a') for (let i = 0; i < 4; i++) g.box(-0.1 + i * 0.056, 0.052, -0.1, -0.07 + i * 0.056, 0.0535, -0.05, col('#e6b422')); };
export const CABIDE = ([tipo, cor]) => g => {
  const f = col('#8b9196'), c = col(cor), e = shade(cor, 0.82); g.tube([[0.0, -0.005, 0], [0.014, 0.012, 0], [0.0, 0.026, 0], [-0.013, 0.014, 0]], 0.0035, 5, f); g.tube([[0, -0.005, 0], [0, -0.06, 0]], 0.0035, 5, f); g.tube([[-0.2, -0.13, 0], [0, -0.06, 0], [0.2, -0.13, 0]], 0.006, 5, col('#8a6238')); g.tube([[-0.2, -0.13, 0], [0.2, -0.13, 0]], 0.005, 5, col('#8a6238'));
  if (tipo === 'calcas') { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(s * (0.03 + i * 0.045) - 0.024, -0.72 + (i === 1 ? 0.01 : 0), -0.03 + (i % 2) * 0.012, s * (0.03 + i * 0.045) + 0.024, -0.118, 0.014 + (i % 2) * 0.012, i % 2 ? c : e, null, true); return; }
  const H = tipo === 'pano' ? 0.94 : 0.7; for (let i = 0; i < 7; i++) { const x = -0.18 + i * 0.06, cai = abs(i - 3) * 0.022; g.box(x - 0.032, -H, -0.034 + (i % 2) * 0.014, x + 0.032, -0.075 - cai, 0.026 + (i % 2) * 0.014, i % 2 ? c : e, null, true); if (tipo === 'pano') for (const y of [-0.3, -0.52, -0.74]) g.box(x - 0.02, y, 0.0265 + (i % 2) * 0.014, x + 0.02, y + 0.06, 0.029 + (i % 2) * 0.014, col(i % 2 ? '#e6b422' : '#1b1e22')); }
  if (tipo === 'camisa') { for (const s of [-1, 1]) for (let j = 0; j < 3; j++) g.box(s * (0.215 + j * 0.008) - 0.03, -0.3 - j * 0.06, -0.026, s * (0.215 + j * 0.008) + 0.03, -0.15 - j * 0.05, 0.026, j % 2 ? c : e); for (let i = 0; i < 5; i++) g.sphere(0, -0.16 - i * 0.1, 0.042, 0.007, 0.007, 0.004, col('#7c7568'), null, 6, 4); g.tube([[-0.05, -0.085, 0.03], [0, -0.13, 0.042], [0.05, -0.085, 0.03]], 0.013, 5, c); }
};

// ---------- As mãos ----------
// Duas mãos numa coisa que vai de um ponto a outro. o: { de, ate } com posição e volta; larg: meia distância entre as mãos; topo: altura da pega
export class Duas {
  constructor(o, ate, { seg = 1.5, yaw, larg = 0.14, topo = 0.02, alto = 0.16, dobra = 0.25, baixo = 0, aoMeio, aoLargar, fica } = {}) { Object.assign(this, { o, ate, seg, larg, topo, alto, dobra, baixo, aoMeio, aoLargar, fica }); this.p0 = o.position.clone(); this.q0 = o.quaternion.clone(); this.q1 = yaw === undefined ? this.q0.clone() : new THREE.Quaternion().setFromAxisAngle(CIMA, yaw); this.t = 0; }
  passo(b, dt) {
    if (this.feito) return; const { o, ate, seg, p0 } = this, t = this.t += dt; eixos(b); const w = smooth(0, 0.4, t) * (1 - smooth(seg - 0.35, seg, t)), u = smooth(0.45, seg - 0.5, t); if (this.baixo) noCorpo(b, POSE.mexe, w * this.baixo, t, 0.3); inclina(b, this.dobra * w); o.position.lerpVectors(p0, ate, u); o.position.y += sin(PI * u) * this.alto; o.quaternion.slerpQuaternions(this.q0, this.q1, u); if (u > 0.5 && !this.m) { this.m = 1; this.aoMeio?.(); }
    for (const s of [1, -1]) { A.copy(o.position).addScaledVector(L, s * this.larg); A.y += this.topo; mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(L).multiplyScalar(-s).addScaledVector(CIMA, 0.35), D.copy(F).addScaledVector(CIMA, 0.1), 0.35, true); } if (u >= 1 && !this.ja) { this.ja = 1; this.aoLargar?.(); } if (t >= seg) { this.feito = true; for (const l of ['E', 'D']) maoLivre(b, l); }
  }
}
// Ajoelha-se de um lado, põe a mão no parafuso e roda a chave de fendas. o: a chave; c: o parafuso; para onde ele entra: dir
export class Aperta {
  constructor(o, c, dir, { seg = 2.2, cada } = {}) { this.o = o; this.c = c.clone(); this.dir = dir.clone().normalize(); this.seg = seg; this.cada = cada; this.t = 0; this.r = -1; }
  passo(b, dt) {
    if (this.feito) return; const { o, c, dir, seg } = this, t = this.t += dt, w = smooth(0, 0.4, t) * (1 - smooth(seg - 0.35, seg, t)), gira = t * 7.5, v = sin(gira); eixos(b); noCorpo(b, POSE.mexe, w, 0, 0.3); inclina(b, 0.34 * w); b.bones[4].rotateX(0.18 * w); Y1.copy(dir).negate(); Q.setFromUnitVectors(CIMA, Y1); o.visible = w > 0.05; o.position.copy(c).addScaledVector(Y1, 0.092 + 0.05 * (1 - w)); o.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromAxisAngle(CIMA, gira));
    A.copy(c).addScaledVector(Y1, 0.165); mao(b, 'D', A, w, P.copy(L).addScaledVector(CIMA, -0.3 + 0.35 * v), D.copy(dir).addScaledVector(CIMA, 0.25 * v), 0.1, true); B.copy(c).addScaledVector(L, 0.16).addScaledVector(CIMA, 0.1); mao(b, 'E', B, w, P.copy(BAIXO), D.copy(dir).addScaledVector(L, -0.3), 0.3, true); const r = Math.floor(gira / PI); if (r !== this.r && w > 0.7) { this.r = r; this.cada?.(t / seg); } if (t >= seg) { this.feito = true; o.visible = false; for (const l of ['E', 'D']) maoLivre(b, l); }
  }
}
// Pano que se sacode e cai estendido na cama: sai dobrado das mãos e abre-se com uma onda. o: a malha estendida, com a origem à cabeceira e o pano para yaw
export class Estende {
  constructor(o, { seg = 2.3, comp = COMP, som, pes = false } = {}) { this.o = o; this.seg = seg; this.comp = comp; this.som = som; this.pes = pes; this.t = 0; const p = o.geometry.attributes.position; this.b = Float32Array.from(p.array); this.poe(0); }
  poe(k) { this.k = k; const p = this.o.geometry.attributes.position, a = p.array, b = this.b, c = this.comp, e = smooth(0, 0.62, k), cai = smooth(0.35, 1, k); for (let i = 0; i < a.length; i += 3) { const z = this.pes ? c - b[i + 2] : b[i + 2], u = z / c, onda = sin(u * 6.5 - k * 9) * 0.1 * (1 - cai) * (0.3 + u), arco = 0.55 * sin(PI * min(1, u * 0.55 + 0.45)) * (1 - cai); a[i] = b[i] * (0.96 + 0.04 * cai); a[i + 1] = (b[i + 1] < -0.02 ? b[i + 1] * cai /* o que cai da borda só cai no fim */ : b[i + 1]) + (onda + arco) * smooth(0, 0.2, k) + (1 - e) * 0.05; const q = z * (0.16 + 0.84 * e); a[i + 2] = this.pes ? c - q : q; } p.needsUpdate = true; this.o.geometry.computeVertexNormals(); if (k >= 1) this.o.geometry.computeBoundingSphere(); }
  // Quem estende está aos pés da cama, virado para a cabeceira, ou ao lado: as mãos seguram a ponta de cá e sacodem-na
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, T = this.seg, w = smooth(0, 0.3, t) * (1 - smooth(T - 0.35, T, t)), k = smooth(0.35, T - 0.35, t), sac = sin(PI * clamp((t - 0.3) / 0.9, 0, 1)); eixos(b); inclina(b, (0.1 + 0.3 * smooth(0.45, 1, k)) * w); this.poe(k); if (t > 0.45 && !this.s1) { this.s1 = 1; this.som?.(); } const r = b.root.position; for (const s of [1, -1]) { A.set(r.x, r.y + lerp(0.92, 1.42, sac) - 0.2 * smooth(0.5, 1, k), r.z).addScaledVector(F, 0.34 + 0.12 * k).addScaledVector(L, s * 0.34); mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(BAIXO).addScaledVector(L, -s * 0.2), D.copy(F).addScaledVector(CIMA, 0.1), 0.15, true); } b.fecha?.(3); if (t >= T) { this.feito = true; this.poe(1); for (const l of ['E', 'D']) maoLivre(b, l); }
  }
}
export const perto2 = (a, b) => hypot(a.x - b.x, a.z - b.z);
// Uma coisa enrolada que se abre no chão ou na cama: o rolo anda e o pano aparece atrás dele. a: onde começa (THREE.Vector3); yaw: para onde se abre
export class Rola {
  // esp: a que altura o pano fica, em fracção, enquanto não enche (1 = já cheio)
  constructor(rolo, pano, a, yaw, { comp = COMP, raio = 0.13, seg = 2.9, esp = 1, som, aoAbrir } = {}) { Object.assign(this, { rolo, pano, comp, raio, seg, esp, som, aoAbrir }); this.a = a.clone(); this.yaw = yaw; this.t = 0; this.n = 0; pano.position.copy(a); pano.rotation.set(0, yaw, 0); this.poe(0, esp); }
  poe(u, e = 1) { const { rolo, pano, raio } = this, k = clamp(u, 0, 1), r = Math.sqrt(1 - k * 0.96); this.u = u; pano.visible = k > 0.01; pano.scale.set(1, e, max(0.001, k)); rolo.visible = k < 0.995; rolo.scale.set(1, r, r); const d = k * this.comp + raio * r * 0.6; rolo.rotation.set(0, this.yaw, 0); rolo.rotateX(k * this.comp / raio * 0.55); rolo.position.set(this.a.x + sin(this.yaw) * d, this.a.y + raio * r, this.a.z + cos(this.yaw) * d); rolo.translateY(-raio * r); }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, T = this.seg, w = smooth(0, 0.45, t) * (1 - smooth(T - 0.95, T - 0.45, t)), u = min(1, smooth(0.55, 1.15, t) * 0.24 + smooth(0.95, T - 0.55, t) * 0.76), enche = lerp(this.esp, 1, smooth(T - 1.1, T, t)); this.poe(u, enche); eixos(b); if ((this.n -= dt) < 0 && u > 0.03 && u < 1) { this.n = 0.11; this.som?.(u); } if (u >= 1 && !this.ja) { this.ja = 1; this.aoAbrir?.(); }
    noCorpo(b, POSE.mexe, w * (this.a.y > b.root.position.y + 0.15 ? 0.45 : 1), t, 0.3); inclina(b, 0.3 * w); const d = min(u * this.comp, 0.34), larga = smooth(1.3, 1.7, t); for (const s of [1, -1]) { A.copy(this.a).addScaledVector(F, d + 0.02).addScaledVector(L, s * 0.26); A.y += lerp(this.raio * 1.9, 0.06, larga); mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(BAIXO).addScaledVector(F, 0.3 * (1 - larga)), D.copy(F).addScaledVector(CIMA, -0.15), 0.45, true); }
    if (t >= T) { this.feito = true; this.poe(1, 1); for (const l of ['E', 'D']) maoLivre(b, l); }
  }
}
// Atira uma almofada para o sítio dela: balança-a nas duas mãos, larga, e ela cai
export class Atira {
  constructor(o, ate, { seg = 1.35, yaw = 0, aoCair } = {}) { this.o = o; this.ate = ate.clone(); this.seg = seg; this.aoCair = aoCair; this.p0 = o.position.clone(); this.q0 = o.quaternion.clone(); this.q1 = new THREE.Quaternion().setFromAxisAngle(CIMA, yaw); this.t = 0; }
  passo(b, dt) {
    if (this.feito) return; const { o, seg } = this, t = this.t += dt, r = b.root.position; eixos(b); const pega = smooth(0, 0.35, t), atras = smooth(0.3, 0.6, t), vai = smooth(0.58, 0.82, t), solto = clamp((t - 0.82) / (seg - 0.95), 0, 1), w = pega * (1 - smooth(0.84, 1.15, t)); inclina(b, (0.1 + 0.2 * vai) * w);
    B.set(r.x, r.y + 1.02 - 0.1 * atras + 0.28 * vai, r.z).addScaledVector(F, 0.34 - 0.06 * atras + 0.24 * vai); if (!solto) { o.position.lerpVectors(this.p0, B, smooth(0.05, 0.4, t)); this.s0 = o.position.clone(); } else { o.position.lerpVectors(this.s0, this.ate, solto); o.position.y += sin(PI * solto) * 0.16; o.quaternion.slerpQuaternions(this.q0, this.q1, smooth(0, 0.9, solto)); }
    for (const s of [1, -1]) { A.copy(solto ? B : o.position).addScaledVector(L, s * 0.25); mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(L).multiplyScalar(-s), D.copy(F).addScaledVector(CIMA, 0.3), 0.4, true); } if (solto >= 1 && !this.ja) { this.ja = 1; this.aoCair?.(); } if (t >= seg + 0.1) { this.feito = true; for (const l of ['E', 'D']) maoLivre(b, l); }
  }
}
// Abre ou fecha a tampa da mala com as duas mãos. tampa: grupo com a dobradiça em x; a0, a1: ângulos; mala: a própria, para saber onde está a beira
export class Tampa {
  constructor(tampa, a0, a1, { seg = 1.9, fundo = 0.4, som } = {}) { Object.assign(this, { tampa, a0, a1, seg, fundo, som }); this.t = 0; }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, T = this.seg, w = smooth(0, 0.4, t) * (1 - smooth(T - 0.4, T, t)), u = smooth(0.5, T - 0.5, t); eixos(b); inclina(b, 0.3 * w * (1 - 0.5 * u)); this.tampa.rotation.x = lerp(this.a0, this.a1, u); if (u > 0.02 && !this.ja) { this.ja = 1; this.som?.(); } this.tampa.updateWorldMatrix(true, false);
    for (const s of [1, -1]) { this.tampa.localToWorld(A.set(-s * 0.17, 0.05, this.fundo)); mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(F).addScaledVector(CIMA, -0.5), D.copy(CIMA).addScaledVector(F, 0.6), 0.3, true); } if (t >= T) { this.feito = true; for (const l of ['E', 'D']) maoLivre(b, l); }
  }
}
// Pendura um cabide: sobe do peito ao varão, o gancho encaixa e a outra mão compõe a roupa. o: o cabide, com o gancho na origem; alvo: o ponto do varão
export class Pendura {
  constructor(o, alvo, yaw, { seg = 2.3, som } = {}) { this.o = o; this.alvo = alvo.clone(); this.yaw = yaw; this.seg = seg; this.som = som; this.t = 0; }
  passo(b, dt) {
    if (this.feito) return; const { o } = this, t = this.t += dt, T = this.seg, w = smooth(0, 0.35, t) * (1 - smooth(T - 0.75, T - 0.35, t)), u = smooth(0.35, T - 0.95, t), r = b.root.position, c = smooth(T - 1.1, T - 0.75, t) * (1 - smooth(T - 0.35, T, t)); eixos(b); B.set(r.x, r.y + 1.36, r.z).addScaledVector(F, 0.34).addScaledVector(L, -0.06); o.position.lerpVectors(B, this.alvo, u); o.position.y += 0.05 * sin(PI * u); o.rotation.set(0, this.yaw, 0.06 * sin(t * 9) * (1 - u) + 0.05 * sin(t * 11) * smooth(T - 0.9, T - 0.7, t) * (1 - smooth(T - 0.4, T, t))); b.bones[4].rotateX(-0.3 * u * w);
    A.copy(o.position).addScaledVector(CIMA, -0.055); mao(b, 'D', A, w, P.copy(L).addScaledVector(F, 0.3), D.copy(CIMA).addScaledVector(F, 0.35), 0.2, true); A.copy(o.position).addScaledVector(CIMA, -0.34 - 0.1 * c).addScaledVector(L, 0.13).addScaledVector(F, -0.05); mao(b, 'E', A, max(w * 0.9, c), P.copy(F), D.copy(CIMA).addScaledVector(F, 0.4), 0.6, true); if (u >= 1 && !this.ja) { this.ja = 1; this.som?.(); }
    if (t >= T) { this.feito = true; o.position.copy(this.alvo); o.rotation.set(0, this.yaw, 0); for (const l of ['E', 'D']) maoLivre(b, l); }
  }
}
// A vassoura ao alto na mão direita, para andar com ela: o: a vassoura; y: o chão
export function aoAlto(o, b, y, w = 1) { eixos(b); const r = b.root.position; B.set(r.x, y + 0.07 + (r.y - y), r.z).addScaledVector(L, -0.33).addScaledVector(F, 0.2); Y1.set(0, 1, 0).addScaledVector(L, 0.1).addScaledVector(F, -0.06).normalize(); X1.copy(L).addScaledVector(Y1, -L.dot(Y1)).normalize(); Z1.crossVectors(X1, Y1); Q.setFromRotationMatrix(M4.makeBasis(X1, Y1, Z1)); if (w >= 1) { o.position.copy(B); o.quaternion.copy(Q); } else { o.position.lerp(B, w); o.quaternion.slerp(Q, w); } A.copy(o.position).addScaledVector(D.set(0, 1, 0).applyQuaternion(o.quaternion), 0.98); mao(b, 'D', A, min(1, w * 1.4), P.copy(L), D.copy(F).addScaledVector(CIMA, 0.15), 0.1, true); b.fecha?.(2); }
// De cócoras: a pá no chão com a mão esquerda e a vassoura curta na direita a empurrar o monte lá para dentro
export class Apanha {
  constructor(vas, pa, a, y, { seg = 3.4, cada } = {}) { Object.assign(this, { vas, pa, y, seg, cada }); this.a = a.clone(); this.t = 0; this.s0 = 0; this.k = 0; this.v0 = vas.position.clone(); this.vq = vas.quaternion.clone(); this.p0 = pa.position.clone(); this.pq = pa.quaternion.clone(); }
  passo(b, dt) {
    if (this.feito) return; const { vas, pa, a } = this, t = this.t += dt, T = this.seg, w = smooth(0, 0.5, t) * (1 - smooth(T - 0.45, T, t)), e = smooth(0, 0.5, t), f = t * 4.4, v = sin(f); eixos(b); noCorpo(b, POSE.mexe, w, t, 0.3); inclina(b, 0.12 * w); this.k = clamp((t - 0.6) / (T - 1.3), 0, 1); const yaw = b.root.rotation.y, sobe = smooth(T - 0.5, T, t) * 0.42;
    /* a pá vem do lado esquerdo, com a boca virada para o monte */ C.copy(a).addScaledVector(L, 0.27 - 0.05 * this.k).addScaledVector(F, -0.03); C.y = this.y + sobe; pa.position.lerpVectors(this.p0, C, e); Q.setFromAxisAngle(CIMA, yaw - PI / 2); pa.quaternion.slerpQuaternions(this.pq, Q, e); A.copy(pa.position).addScaledVector(L, 0.15); A.y += 0.075; mao(b, 'E', A, smooth(0, 0.4, t), P.copy(BAIXO).addScaledVector(F, 0.2), D.copy(L).negate().addScaledVector(F, 0.2), 0.12, true);
    B.copy(a).addScaledVector(L, -0.2 + 0.13 * max(0, v) * w).addScaledVector(F, 0.02); B.y = this.y + 0.02 + 0.03 * max(0, cos(f)) * w + sobe * 0.5; Y1.set(0, 1, 0).addScaledVector(L, -0.62).addScaledVector(F, -0.28).normalize(); X1.copy(F).addScaledVector(Y1, -F.dot(Y1)).normalize(); Z1.crossVectors(X1, Y1); Q.setFromRotationMatrix(M4.makeBasis(X1, Y1, Z1)); vas.position.lerpVectors(this.v0, B, e); vas.quaternion.slerpQuaternions(this.vq, Q, e); A.copy(vas.position).addScaledVector(D.set(0, 1, 0).applyQuaternion(vas.quaternion), 0.52); mao(b, 'D', A, smooth(0, 0.4, t), P.copy(L).addScaledVector(CIMA, -0.2), D.copy(F).addScaledVector(CIMA, 0.2), 0.1, true);
    b.fecha?.(3); if (v > 0.3 && this.s0 <= 0.3 && w > 0.8) this.cada?.(this.k); this.s0 = v; if (t >= T) this.feito = true;
  }
}
// De pé, com a pá cheia na esquerda e a vassoura na direita; deita: 0 direita, 1 virada sobre o saco
export function comPa(pa, vas, b, y, deita = 0) { eixos(b); const r = b.root.position; aoAlto(vas, b, y); C.set(r.x, r.y + 0.9 - 0.12 * deita, r.z).addScaledVector(F, 0.34 + 0.1 * deita).addScaledVector(L, 0.17); pa.position.copy(C); pa.quaternion.setFromAxisAngle(CIMA, b.root.rotation.y).multiply(Q.setFromAxisAngle(D.set(1, 0, 0), 1.15 * deita)); A.set(0, 0.07, -0.1).applyQuaternion(pa.quaternion).add(C); mao(b, 'E', A, 1, P.copy(BAIXO).addScaledVector(F, 0.1), D.copy(F), 0.12, true); b.fecha?.(3); }
// Roda a chave na fechadura com a mão direita, duas voltas, e empurra a porta com a esquerda. c: o buraco da fechadura; dir: para dentro da porta
export class Roda {
  constructor(o, c, dir, { seg = 3.1, de, cada } = {}) { this.o = o; this.c = c.clone(); this.dir = dir.clone().normalize(); this.seg = seg; this.cada = cada; this.t = 0; this.v = 0; this.de = de?.clone(); }
  passo(b, dt) {
    if (this.feito) return; const { o, c, dir } = this, t = this.t += dt, T = this.seg, r = b.root.position, entra = smooth(0.35, 0.95, t), g1 = smooth(1.15, 1.5, t), g2 = smooth(1.75, 2.1, t), gira = (g1 + g2) * PI, empurra = smooth(2.3, 2.9, t), w = smooth(0, 0.35, t) * (1 - smooth(T - 0.3, T, t)); eixos(b); inclina(b, 0.16 * w); b.bones[4].rotateX(0.2 * w * (1 - empurra));
    B.set(r.x, r.y + 1.05, r.z).addScaledVector(F, 0.3).addScaledVector(L, -0.14); if (this.de && t < 0.3) B.lerpVectors(this.de, B, t / 0.3); C.copy(c).addScaledVector(dir, -0.045); o.position.lerpVectors(B, C, entra); o.visible = t > 0.24; /* a palheta aponta para dentro: o eixo da chave é o y da malha */ Q.setFromUnitVectors(CIMA, dir); o.quaternion.copy(Q).premultiply(new THREE.Quaternion().setFromAxisAngle(dir, gira));
    A.copy(o.position).addScaledVector(dir, -0.052).addScaledVector(L, -0.014); const a = -0.35 + 0.7 * (g1 - smooth(1.5, 1.74, t) + g2); if (w > 0.3) b.fecha?.((b.fechada || 0) | 2); mao(b, 'D', A, w, P.copy(L).multiplyScalar(cos(a)).addScaledVector(CIMA, sin(a)), D.copy(dir).addScaledVector(CIMA, 0.12), 0.12, true); if (empurra > 0) { A.copy(c).addScaledVector(L, 0.42).addScaledVector(CIMA, 0.25).addScaledVector(dir, 0.03 * empurra); mao(b, 'E', A, empurra * w, P.copy(dir), D.copy(CIMA).addScaledVector(dir, 0.1), 0.9, true); }
    const n = (g1 > 0.9) + (g2 > 0.9) + (empurra > 0.8); if (n > this.v) { this.v = n; this.cada?.(n); } if (t >= T) { this.feito = true; for (const l of ['E', 'D']) maoLivre(b, l); }
  }
}
