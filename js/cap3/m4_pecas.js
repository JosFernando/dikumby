// Peças de «A casa e o casamento»: o jornal das casas, o contrato, o sofá que se leva a dois, a mesa às peças, o quadro e o martelo, o pano, o envelope,
// as alianças e o bolo. Os gestos servem a quem joga e a qualquer outra pessoa (passo(b, dt) depois da pose); os de dois corpos mandam nos dois.
import * as THREE from 'three';
import { aoAlcance, mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { em, mesa as MOVEL } from '../gente/moveis.js';
import { col, shade } from '../geo.js';
import { clamp, lerp, smooth, wrapAngle } from '../util.js';
import { G as FG } from '../physics.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, min, max, abs, hypot, atan2 } = Math, CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), F = V(), L = V(), A = V(), B = V(), C = V(), P = V(), D = V(), N = V(), T = V(), M4 = new THREE.Matrix4(), X1 = V(), Y1 = V(), Z1 = V(), Q1 = new THREE.Quaternion();
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); }, larga = b => { for (const l of ['E', 'D']) maoLivre(b, l); };

// ---------- No quintal ----------
// O jornal aberto em cima da mesa: duas folhas, e os anúncios das casas com uma roda a caneta à volta de dois deles
export const JORNAL = (g, so = 0) => {
  const p = col('#e9e3d2'), t = col('#8f8b80'), e = col('#3a3a38'); for (const s of so ? [so] : [-1, 1]) { g.box(min(s * 0.3, 0), 0, -0.2, max(s * 0.3, 0), 0.004, 0.2, shade('#e9e3d2', s > 0 ? 1 : 0.95), null, true); g.box(min(s * 0.28, s * 0.02), 0.0042, -0.185, max(s * 0.28, s * 0.02), 0.0047, -0.15, e); for (let c = 0; c < 2; c++) for (let i = 0; i < 9; i++) { const x = s * (0.03 + c * 0.13); g.box(min(x, x + s * (i % 4 === 3 ? 0.06 : 0.115)), 0.0042, -0.13 + i * 0.034, max(x, x + s * (i % 4 === 3 ? 0.06 : 0.115)), 0.0046, -0.118 + i * 0.034, t); } }
  if (so < 0) return; /* a primeira página, que se vê com o jornal fechado */ g.box(0.02, -0.0008, -0.185, 0.28, -0.0002, -0.13, e, null, true); for (let i = 0; i < 8; i++) g.box(0.02, -0.0008, -0.11 + i * 0.036, i % 3 === 2 ? 0.17 : 0.28, -0.0002, -0.098 + i * 0.036, t, null, true);
  for (const [x, z] of [[0.09, -0.06], [0.215, 0.07]]) { const P = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * PI * 2.1; P.push([x + cos(a) * 0.062, 0.006, z + sin(a) * 0.036]); } g.tube(P, 0.0022, 4, col('#b3261a')); } void p;
};
export const PRANCHETA = g => { g.box(-0.12, -0.006, -0.17, 0.12, 0, 0.17, col('#7a5130'), null, true); g.box(-0.105, 0.0002, -0.15, 0.105, 0.002, 0.14, col('#f4f0e6'), null, true); g.box(-0.04, 0.001, 0.135, 0.04, 0.012, 0.165, col('#9aa0a4'), null, true); g.box(-0.03, 0.0022, 0.1, 0.085, 0.0027, 0.114, col('#2b5f8a')); for (let i = 0; i < 7; i++) g.box(i === 6 ? -0.09 : -0.09 + (i % 3) * 0.02, 0.0022, 0.07 - i * 0.027, i === 6 ? 0.02 : 0.09, 0.0026, 0.076 - i * 0.027, col(i === 6 ? '#3a3a38' : '#a7a396')); };
export const CANETA = g => { g.lathe(0, 0, [[0.001, 0], [0.002, 0.004], [0.0045, 0.016], [0.0045, 0.125], [0.001, 0.13]], 7, col('#1f3f8a')); };

// ---------- A mudança ----------
// Sofá de dois lugares: o comprimento em x, olha para +z
export const SOFA_L = 1.5, SOFA_P = 0.76;
export const SOFA = (cor = '#8c4a2f', alm = '#d9a441') => g => {
  const w = SOFA_L / 2, d = SOFA_P / 2, c = col(cor), e = shade(cor, 0.78), b = shade(cor, 1.1); for (const x of [-w + 0.08, w - 0.08]) for (const z of [-d + 0.07, d - 0.09]) g.box(x - 0.025, 0, z - 0.025, x + 0.025, 0.1, z + 0.025, col('#3b2617'), null, true); g.box(-w, 0.1, -d, w, 0.26, d, e, null, true); for (const s of [-1, 1]) g.box(s > 0 ? 0.008 : -w + 0.15, 0.26, -d + 0.18, s > 0 ? w - 0.15 : -0.008, 0.415, d + 0.012, b, null, true);
  g.box(-w, 0.26, -d, w, 0.78, -d + 0.19, c, null, true); for (const s of [-1, 1]) { g.box(s > 0 ? w - 0.15 : -w, 0.26, -d + 0.19, s > 0 ? w : -w + 0.15, 0.56, d, c, null, true); g.sphere(s * (w - 0.075), 0.56, 0.05, 0.085, 0.035, d * 0.86, b, null, 9, 6); } em(g, 0.42, -0.06, -0.2, () => { g.sphere(0, 0.55, 0, 0.19, 0.17, 0.07, col(alm), null, 10, 8); });
};
// A mesa de jantar às peças: o tampo tem a cara de cima em y = 0 (fica a ALTO_M), e as pernas descem dos cantos
export const ALTO_M = 0.745, MW = 1.2, MD = 0.76, CANTO = (i, k = 1) => [(i % 2 ? 1 : -1) * (MW / 2 - 0.09) * k, (i > 1 ? 1 : -1) * (MD / 2 - 0.09) * k];
export const TAMPO_M = g => { const c = '#9a6a3c'; for (let i = 0; i < 5; i++) { const z = -MD / 2 + i * MD / 5; g.box(-MW / 2, -0.035, z + 0.001, MW / 2, 0, z + MD / 5 - 0.001, shade(c, 0.93 + (i * 3 % 5) * 0.035), null, true); } for (const s of [-1, 1]) { g.box(-MW / 2 + 0.06, -0.1, s * (MD / 2 - 0.075) - 0.012, MW / 2 - 0.06, -0.035, s * (MD / 2 - 0.075) + 0.012, shade(c, 0.74), null, true); g.box(s * (MW / 2 - 0.075) - 0.012, -0.1, -MD / 2 + 0.06, s * (MW / 2 - 0.075) + 0.012, -0.035, MD / 2 - 0.06, shade(c, 0.74), null, true); } };
// Ao alto da origem: pousada no tampo virado, cresce para cima
export const PERNA_M = g => { const c = '#8a5a33'; g.box(-0.032, 0, -0.032, 0.032, ALTO_M - 0.036, 0.032, col(c), null, true); g.box(-0.026, ALTO_M - 0.036, -0.026, 0.026, ALTO_M - 0.03, 0.026, shade(c, 0.5)); };
// A mesa já de pé, numa peça só
export const MESA_P = g => { em(g, 0, 0, 0, () => TAMPO_M(g), ALTO_M); for (let i = 0; i < 4; i++) { const [x, z] = CANTO(i); g.box(x - 0.032, 0, z - 0.032, x + 0.032, ALTO_M - 0.035, z + 0.032, col('#8a5a33'), null, true); } };
// Quatro pernas atadas, para levar de uma vez
export const PERNAS = g => { for (let i = 0; i < 4; i++) { const x = (i % 2 - 0.5) * 0.07, y = 0.035 + (i > 1 ? 0.068 : 0); g.box(-0.35, y - 0.032, x - 0.032, 0.35, y + 0.032, x + 0.032, shade('#8a5a33', 0.94 + i * 0.04), null, true); } for (const x of [-0.2, 0.2]) g.box(x - 0.012, -0.002, -0.073, x + 0.012, 0.14, 0.073, col('#efe6d0')); };
// A mesa desmontada, pronta a levar: o tampo de pé, com a cara para a frente, e as quatro pernas atadas por trás. PERNA_K(i): onde cada perna vai deitada,
// em medidas do tampo (a cara em y = 0)
export const PERNA_K = i => [-0.354, -0.068, (i - 1.5) * 0.1];
export const MESA_K = g => { em(g, 0, 0, 0, () => em(g, 0, 0, 0, () => { TAMPO_M(g); for (let i = 0; i < 4; i++) { const [x, y, z] = PERNA_K(i); g.box(x, y - 0.032, z - 0.032, x + ALTO_M - 0.036, y + 0.032, z + 0.032, shade('#8a5a33', 0.94 + i * 0.04), null, true); } for (const x of [-0.24, 0.24]) g.box(x - 0.011, -0.106, -0.215, x + 0.011, -0.1, 0.215, col('#efe6d0')); }, 0, PI / 2), MD / 2); };
// Uma cadeira de madeira, igual às que ficam em casa, e duas encaixadas uma na outra, para levar de uma vez
export const CAD_M = g => { const c = '#8a5a33', e = shade(c, 0.7); g.box(-0.21, 0.42, -0.21, 0.21, 0.465, 0.21, col(c), null, true); g.box(-0.2, 0.44, -0.2175, 0.2, 0.96, -0.1825, col(c), null, true); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.18 - 0.0175, 0, b * 0.18 - 0.0175, a * 0.18 + 0.0175, 0.42, b * 0.18 + 0.0175, e, null, true); };
export const PAR_CAD = g => { CAD_M(g); const o = g.m, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(PI, 0, 0)).setPosition(0, 0.966, 0.03); g.m = o ? o.clone().multiply(m) : m; CAD_M(g); g.m = o; };
// A porta da rua escancarada para dentro: o que se vê lá ao fundo, e a folha, que encolhe à medida que roda (scale.x). Medidas da portaria das casas
export const PORTA_L = 1.5, VAO_RUA = cor => g => {
  const w = PORTA_L / 2, h = 2.28, z = 0.176, n = [0, 0, 1], u = [[0, 0], [1, 0], [1, 1], [0, 1]], q = (a, b, c, d, cor) => g.quad(a, b, c, d, n, u, col(cor)); g.box(-w - 0.012, 0.02, 0.09, w + 0.012, h + 0.012, z - 0.002, col(cor), null, true); const i = 0.36, b = 0.5, t = 1.95;
  q([-w, 0.03, z], [w, 0.03, z], [i, b, z], [-i, b, z], '#6f5a42'); q([-w, 0.03, z], [-i, b, z], [-i, t, z], [-w, h, z], '#4a3f33'); q([i, b, z], [w, 0.03, z], [w, h, z], [i, t, z], '#3c342b'); q([-i, t, z], [i, t, z], [w, h, z], [-w, h, z], '#2f2a25'); q([-i, b, z], [i, b, z], [i, t, z], [-i, t, z], '#7d6c55'); q([-0.13, 1.1, z + 0.001], [0.2, 1.1, z + 0.001], [0.2, 1.68, z + 0.001], [-0.13, 1.68, z + 0.001], '#dfe9ec'); q([0.03, 1.1, z + 0.002], [0.045, 1.1, z + 0.002], [0.045, 1.68, z + 0.002], [0.03, 1.68, z + 0.002], '#4a3f33');
};
export const FOLHA_RUA = cor => g => { const w = PORTA_L, c = shade(cor, 0.72); g.box(0, 0.02, 0, w, 2.28, 0.012, col(cor), null, true); for (const [a, b] of [[0.2, 1.05], [1.2, 2.08]]) g.box(0.16, a, 0.012, w - 0.26, b, 0.02, c, null, true); g.box(w - 0.2, 0.95, 0.012, w - 0.12, 1.1, 0.07, col('#c9b06a'), null, true); };
export const PANO_MESA = (ca, cb) => g => { const w = MW / 2 + 0.16, d = MD / 2 + 0.15, k = 12, a = col(ca), b = col(cb), p = (x, z) => { const X = clamp(x, -MW / 2, MW / 2), Z = clamp(z, -MD / 2, MD / 2), f = abs(x - X) + abs(z - Z); return [X + Math.sign(x - X) * min(0.02, abs(x - X)), 0.006 - f, Z + Math.sign(z - Z) * min(0.02, abs(z - Z))]; }; for (let i = 0; i < k; i++) for (let j = 0; j < 8; j++) { const x0 = -w + i * 2 * w / k, x1 = x0 + 2 * w / k, z0 = -d + j * 2 * d / 8, z1 = z0 + 2 * d / 8, q = [p(x0, z1), p(x1, z1), p(x1, z0), p(x0, z0)], u = V(...q[1]).sub(V(...q[0])), v = V(...q[3]).sub(V(...q[0])), n = u.cross(v); if (n.lengthSq() < 1e-9) continue; n.normalize(); g.quad(q[0], q[1], q[2], q[3], [n.x, n.y, n.z], [[0, 0], [1, 0], [1, 1], [0, 1]], i === 1 || i === k - 2 || j === 1 || j === 6 ? b : a); } };
export const TOALHA_M = PANO_MESA('#efe6d0', '#b3261a');
// O quadro: um imbondeiro ao fim da tarde. Olha para +z, com a origem no meio
// A mesma toalha, dobrada
export const TOALHA_D = g => { const a = '#efe6d0', b = '#b3261a'; for (let i = 0; i < 5; i++) g.box(-0.16, i * 0.011, -0.115, 0.16, i * 0.011 + 0.0098, 0.115, shade(a, 0.9 + (i % 2) * 0.08), null, true); g.box(-0.161, 0.046, 0.07, 0.161, 0.0552, 0.095, col(b)); g.box(-0.161, 0.046, -0.095, 0.161, 0.0552, -0.07, col(b)); };
export const QW = 0.74, QH = 0.52;
export const QUADRO = g => {
  const w = QW / 2, h = QH / 2; g.box(-w - 0.035, -h - 0.035, -0.012, w + 0.035, h + 0.035, 0.008, col('#4a301c'), null, true); ['#e8a33a', '#ee8b2e', '#dd6a2c', '#b8482c', '#8c3528'].forEach((c, i) => g.box(-w, h - (i + 1) * QH / 5, 0.008, w, h - i * QH / 5, 0.0105, col(c))); g.sphere(0.17, 0.03, 0.01, 0.075, 0.075, 0.004, col('#ffe08a'), null, 16, 8); g.box(-w, -h, 0.0105, w, -h + 0.1, 0.013, col('#3a2115'));
  const t = col('#2a1710'); g.box(-0.16, -h + 0.08, 0.013, -0.07, 0.03, 0.017, t, null, true); for (const [x, y, r] of [[-0.25, 0.1, 0.055], [-0.16, 0.15, 0.06], [-0.05, 0.14, 0.06], [0.03, 0.08, 0.045], [-0.3, 0.05, 0.035]]) { g.tube([[-0.115, 0.01, 0.0155], [x, y, 0.0155]], 0.011, 5, t); g.sphere(x, y, 0.0155, r, r * 0.45, 0.004, col('#4a3a1a'), null, 9, 6); }
};
export const PREGO = g => { g.lathe(0, 0, [[0.001, 0], [0.0025, 0.008], [0.0025, 0.05], [0.006, 0.051], [0.006, 0.055], [0.001, 0.055]], 7, col('#8e9397')); };
// O martelo: o cabo sobe de y = 0 (onde se pega) até à cabeça, que bate para +z
export const MARTELO = g => { g.tube([[0, -0.07, 0], [0, 0.22, 0]], 0.0135, 7, col('#a9794a')); g.box(-0.016, 0.205, -0.045, 0.016, 0.24, 0.05, col('#4a4f55'), null, true); g.box(-0.02, 0.202, 0.05, 0.02, 0.243, 0.066, col('#6a7076'), null, true); };

// ---------- O pedido ----------
// Três panos dobrados: a cor do fundo, o desenho e a barra
export const PANOS = { sol: ['#d9a522', '#b3261a', '#16110e', 'Sol e barro'], mar: ['#1f5f7a', '#efe6d0', '#d9a522', 'Azul do mar'], samakaka: ['#b3261a', '#16110e', '#efe6d0', 'Samakaka'] };
export const PANO = k => g => { const [a, b, c] = PANOS[k] || PANOS.sol; for (let i = 0; i < 4; i++) g.box(-0.17 + i * 0.002, i * 0.024, -0.125, 0.17 - i * 0.002, i * 0.024 + 0.022, 0.125, shade(a, 0.84 + i * 0.05), null, true); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = -0.14 + i * 0.056, z = -0.08 + j * 0.08; g.box(x - 0.016, 0.0945, z - 0.022, x + 0.016, 0.0962, z + 0.022, col((i + j) % 2 ? b : c)); } for (const z of [-0.118, 0.108]) g.box(-0.164, 0.0945, z, 0.164, 0.0958, z + 0.01, col(c)); };
// Vários, num monte, para a banca
export const MONTE_PANO = (k, n = 4) => g => { for (let i = 0; i < n; i++) em(g, (i % 2) * 0.008, (i % 3) * 0.006, (i % 2) * 0.05, () => PANO(k)(g), i * 0.097); };
export const ENVELOPE = g => { const c = '#efe6d0'; g.box(-0.1, 0, -0.06, 0.1, 0.011, 0.06, col(c), null, true); g.tube([[-0.097, 0.012, -0.057], [0, 0.012, 0.012], [0.097, 0.012, -0.057]], 0.0014, 4, shade(c, 0.6)); g.sphere(0, 0.012, 0.008, 0.013, 0.003, 0.013, col('#b3261a'), null, 9, 5); };
export const CARTA = g => { g.box(-0.1, -0.001, -0.14, 0.1, 0.001, 0.14, col('#f6f1e4'), null, true); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) g.box(-0.08, min(s * 0.0011, s * 0.0015), -0.11 + i * 0.025, 0.08 - (i % 4) * 0.022, max(s * 0.0011, s * 0.0015), -0.103 + i * 0.025, col('#5d6a8a')); };

// A folha por escrever, em duas metades: a de cima roda sobre a dobra. Cada linha é uma peça, que cresce para +x à medida que se escreve
export const FOLHA_W = 0.17, FOLHA_H = 0.11, FOLHA_B = g => g.box(-FOLHA_W / 2, 0, 0, FOLHA_W / 2, 0.001, FOLHA_H, col('#f8f3e6'), null, true), FOLHA_T = g => g.box(-FOLHA_W / 2, 0, -FOLHA_H, FOLHA_W / 2, 0.001, 0, col('#f8f3e6'), null, true);
export const LINHA_T = comp => g => { const c = col('#25366e'), d = 0.0013, U = [[0, 0], [0, 1], [1, 1], [1, 0]], f = x => 0.003 * sin(x * 1150) + 0.0012 * sin(x * 510), t = 0.0011; for (let x = 0, i = 0; x < comp; x += d, i++) { if (i % 19 > 15 - (i % 3)) continue; const a = f(x), b = f(x + d); g.quad([x, 0.0005, a - t], [x, 0.0005, a + t], [x + d, 0.0005, b + t], [x + d, 0.0005, b - t], [0, 1, 0], U, c); } };
// Uma base de palha escura, para não se escrever em cima da toalha
export const BASE = g => { g.box(-0.29, 0, -0.19, 0.29, 0.003, 0.19, col('#54704a'), null, true); for (let i = 0; i < 9; i++) g.box(-0.285 + i * 0.066, 0.003, -0.185, -0.285 + i * 0.066 + 0.04, 0.0036, 0.185, col('#47613f'), null, true); };
// O envelope aberto: duas folhas coladas de três lados, com a boca para −z, e a aba que se dobra por cima
export const ENV_B = g => { const c = col('#efe6d0'), e = shade('#efe6d0', 0.9); g.box(-0.1, 0, -0.06, 0.1, 0.0012, 0.06, e, null, true); g.box(-0.1, 0.0115, -0.05, 0.1, 0.0125, 0.06, c, null, true); for (const s of [-1, 1]) g.box(min(s * 0.1, s * 0.0985), 0, -0.05, max(s * 0.1, s * 0.0985), 0.0125, 0.06, e, null, true); g.box(-0.1, 0, 0.0585, 0.1, 0.0125, 0.06, e, null, true); };
export const ENV_ABA = g => { const P = [[0.1, 0.002], [0.1, -0.004], [0.03, -0.056], [0.012, -0.063], [-0.012, -0.063], [-0.03, -0.056], [-0.1, -0.004], [-0.1, 0.002]], U = [[0, 0], [1, 0], [1, 1], [0, 1]], c = col('#f4ecd8'), d = shade('#efe6d0', 0.86); for (let i = 0; i < 3; i++) { const [a, b] = [P[i], P[i + 1]], [e, f] = [P[7 - i], P[6 - i]]; g.quad([e[0], 0.001, e[1]], [a[0], 0.001, a[1]], [b[0], 0.001, b[1]], [f[0], 0.001, f[1]], [0, 1, 0], U, c); g.quad([a[0], 0, a[1]], [e[0], 0, e[1]], [f[0], 0, f[1]], [b[0], 0, b[1]], [0, -1, 0], U, d); } };
export const SELO = g => g.sphere(0, 0, 0, 0.0135, 0.0035, 0.0135, col('#b3261a'), null, 10, 6);
// No mercado: a mesa dos panos, e os mesmos panos estendidos numa corda entre dois paus
const DESENHO = (g, k, x, y0, y1, z0, z1) => { const [a, b, c] = PANOS[k], w = (z1 - z0) / 4, n = Math.round((y1 - y0) / w), h = (y1 - y0) / n; g.box(x - 0.004, y0, z0, x + 0.004, y1, z1, col(a), null, true); for (let i = 0; i < 4; i++) for (let j = 0; j < n; j++) { const m = z0 + (i + 0.5) * w, y = y0 + (j + 0.5) * h, r = w * 0.34, q = (i + j) % 2 ? b : c, s = [[0, 0], [1, 0], [1, 1], [0, 1]]; g.quad([x + 0.0062, y, m + r], [x + 0.0062, y - r, m], [x + 0.0062, y, m - r], [x + 0.0062, y + r, m], [1, 0, 0], s, col(q)); } for (const y of [y0, y1 - 0.05]) g.box(x - 0.005, y, z0 - 0.001, x + 0.0055, y + 0.05, z1 + 0.001, col(c), null, true); };
export const BANCA_PANO = g => { MOVEL(g, 0, 0, 0.74, 1.95, 0.72, '#8a5a33'); DESENHO(g, 'sol', 0.375, 0.34, 0.735, -0.98, 0.98); g.box(-0.38, 0.72, -0.985, 0.38, 0.735, 0.985, col('#efe4c8'), null, true); };
export const VARAL_PANO = g => { for (const z of [-1.5, 1.5]) g.tube([[0, -0.1, z], [0, 2.25, z]], 0.03, 7, col('#6b4a2c')); g.tube([[0, 2.16, -1.5], [0, 2.12, 0], [0, 2.16, 1.5]], 0.009, 5, col('#d8cdb4')); ['mar', 'samakaka', 'sol', 'mar'].forEach((k, i) => DESENHO(g, k, 0.005 + (i % 2) * 0.006, 0.86, 2.12, -1.34 + i * 0.68, -0.76 + i * 0.68)); };

// ---------- O casamento ----------
const OURO = '#e0b13a';
// Na almofada vão as duas; no dedo é um aro só, com o eixo em y
export const ALIANCA = g => { g.lathe(0, 0, [[0.0098, -0.0028], [0.0116, -0.0024], [0.0121, 0], [0.0116, 0.0024], [0.0098, 0.0028], [0.0092, 0], [0.0098, -0.0028]], 18, col(OURO)); };
export const ALMOFADINHA = g => { g.sphere(0, 0.03, 0, 0.12, 0.034, 0.12, col('#f4efe4'), null, 14, 8); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.sphere(x * 0.082, 0.028, z * 0.082, 0.045, 0.022, 0.045, col('#f4efe4'), null, 8, 6); g.sphere(x * 0.115, 0.026, z * 0.115, 0.011, 0.011, 0.011, col(OURO), null, 7, 5); } g.tube([[-0.06, 0.062, 0.02], [0, 0.066, 0], [0.06, 0.062, 0.02]], 0.005, 5, col('#b3261a')); };
export const LIVRO_C = g => { for (const s of [-1, 1]) { g.box(min(s * 0.2, 0), 0, -0.14, max(s * 0.2, 0), 0.03, 0.14, col('#f4efe2'), null, true); g.box(min(s * 0.21, 0), -0.008, -0.15, max(s * 0.21, 0), 0, 0.15, col('#6b2a22'), null, true); for (let i = 0; i < 7; i++) g.box(min(s * 0.18, s * 0.03), 0.0302, -0.11 + i * 0.032, max(s * 0.18 - (i % 3) * s * 0.02, s * 0.03), 0.0308, -0.104 + i * 0.032, col('#8a8577')); } };
// O bolo de dois andares, com a barra de samakaka. corte: falta uma fatia
const ANDAR = (g, r, y, h, falta) => { const n = 26, c = col('#fbf4e4'), d = col('#8a4f2a'), a0 = falta ? 0.24 : 0; for (let i = 0; i < n; i++) { const a = a0 + i / n * (2 * PI - 2 * a0), b = a0 + (i + 1) / n * (2 * PI - 2 * a0), p = (w, R, q) => [sin(w) * R, q, cos(w) * R], k = (a + b) / 2, U = [[0, 0], [1, 0], [1, 1], [0, 1]]; g.quad(p(a, r, y), p(b, r, y), p(b, r, y + h), p(a, r, y + h), [sin(k), 0, cos(k)], U, c); g.quad(p(a, r, y + h), p(b, r, y + h), p(b, 0.001, y + h), p(a, 0.001, y + h), [0, 1, 0], U, c); } if (falta) for (const s of [-1, 1]) { const w = s * a0, p = (R, q) => [sin(w) * R, q, cos(w) * R], N = [-s * cos(w), 0, s * sin(w)], q = s > 0 ? [p(r, y), p(0, y), p(0, y + h), p(r, y + h)] : [p(0, y), p(r, y), p(r, y + h), p(0, y + h)]; g.quad(...q, N, [[0, 0], [1, 0], [1, 1], [0, 1]], d); const z = (R, f) => [sin(w) * R + N[0] * 0.001, y + h * f, cos(w) * R + N[2] * 0.001], m = s > 0 ? [z(r, 0.46), z(0, 0.46), z(0, 0.56), z(r, 0.56)] : [z(0, 0.46), z(r, 0.46), z(r, 0.56), z(0, 0.56)]; g.quad(...m, N, [[0, 0], [1, 0], [1, 1], [0, 1]], c); } for (let k = 0; k < 24; k++) { const q = k / 24 * 2 * PI; if (falta && (q < a0 || q > 2 * PI - a0)) continue; g.sphere(sin(q) * r, y + 0.018, cos(q) * r, 0.014, 0.014, 0.014, col(['#c8391f', '#17181c', '#f0c84a'][k % 3]), null, 5, 4); } };
export const BOLO = corte => g => { g.lathe(0, 0, [[0.001, 0], [0.25, 0], [0.25, 0.012], [0.001, 0.012]], 22, col('#d8dadb')); ANDAR(g, 0.205, 0.012, 0.13, corte); ANDAR(g, 0.125, 0.142, 0.11, false); for (let k = 0; k < 7; k++) { const q = k * 2.4, r = 0.055 * Math.sqrt(k / 7); g.sphere(sin(q) * r, 0.268 - k * 0.002, cos(q) * r, 0.026, 0.021, 0.026, col(['#c8391f', '#f4f0e6', '#f0c84a'][k % 3]), null, 7, 5); } };
// A faca: a lâmina para +z, o cabo para −z, e o sítio da mão na origem
export const FACA = g => { g.tube([[0, 0, -0.055], [0, 0, 0.055]], 0.0125, 7, col('#4a2f1c')); g.box(-0.0015, -0.02, 0.055, 0.0015, 0.012, 0.28, col('#d7dbde'), null, true); };
export const FATIA = g => { g.lathe(0, 0, [[0.001, 0], [0.07, 0], [0.095, 0.011], [0.095, 0.014], [0.001, 0.006]], 16, col('#f4f2ec')); g.box(-0.035, 0.007, -0.05, 0.035, 0.06, 0.05, col('#8a4f2a'), null, true); g.box(-0.036, 0.06, -0.051, 0.036, 0.072, 0.051, col('#fbf4e4'), null, true); g.box(-0.036, 0.03, -0.051, 0.036, 0.037, 0.051, col('#fbf4e4'), null, true); };

// ---------- Uma mão num sítio ----------
// A mão vai a um ponto, faz o que tem a fazer e volta: a torneira, o interruptor, a portada, a porta. gira: quanto o punho roda lá; bate: pancadas
export class Toca {
  constructor(c, { seg = 1.9, lado = 'D', palma, dedos, abre = 0.35, ao, gira = 0, bate = 0, cada, dobra = 0.1, baixo = 0 } = {}) { Object.assign(this, { c: c.clone(), seg, lado, palma, dedos, abre, ao, gira, bate, cada, dobra, baixo }); this.t = 0; this.n = 0; }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, T0 = this.seg, w = smooth(0, 0.5, t) * (1 - smooth(T0 - 0.45, T0, t)), u = smooth(0.55, T0 - 0.5, t), s = this.lado === 'D' ? 1 : -1; eixos(b); if (this.baixo) noCorpo(b, POSE.mexe, w * this.baixo, t, 0.3); inclina(b, this.dobra * w); A.copy(this.c); if (this.palma) P.copy(this.palma); else P.copy(F); if (this.dedos) D.copy(this.dedos); else D.copy(CIMA).addScaledVector(F, 0.3);
    if (this.bate) { const q = clamp((t - 0.5) / (T0 - 1), 0, 0.999) * this.bate, f = q % 1, k = abs(sin(f * PI)); A.addScaledVector(F, -0.11 * k); const n = Math.floor(q + 0.02) + (t > 0.5 ? 1 : 0); if (n > this.n && n <= this.bate) { this.n = n; this.cada?.(n); } b.fecha?.(w > 0.5 ? (s > 0 ? 2 : 1) : 0); } if (this.gira) { const a = this.gira * u; N.copy(P).cross(D); D.multiplyScalar(cos(a)).addScaledVector(N, sin(a)); }
    aoAlcance(b, this.lado, A); mao(b, this.lado, A, w, P, D, this.abre, true); if (u > 0.5 && !this.ja) { this.ja = 1; this.ao?.(); } if (t >= T0) { this.feito = true; maoLivre(b, this.lado); }
  }
}
// Assina: a esquerda segura a prancheta e a direita escreve. o: a caneta; c: onde se começa; x: para onde corre a escrita
export class Assina {
  constructor(o, c, x, { seg = 3, segura, cada, comp = 0.1 } = {}) { Object.assign(this, { o, c: c.clone(), x: x.clone().normalize(), seg, segura, cada, comp }); this.t = 0; this.n = -1; }
  passo(b, dt) {
    if (this.feito) return; const { o, c, x, seg } = this, t = this.t += dt, w = smooth(0, 0.45, t) * (1 - smooth(seg - 0.4, seg, t)), u = clamp((t - 0.6) / (seg - 1.2), 0, 1), e = u > 0 && u < 1 ? 1 : 0; eixos(b); inclina(b, 0.16 * w); b.bones[4].rotateX(0.3 * w); N.set(x.z, 0, -x.x); B.copy(c).addScaledVector(x, u * this.comp + 0.006 * sin(t * 21) * e).addScaledVector(N, 0.009 * sin(t * 17) * e); B.y += 0.03 * (1 - w) + (e ? 0 : 0.014);
    D.copy(CIMA).addScaledVector(F, -0.55).addScaledVector(L, -0.35).normalize(); o.visible = w > 0.15; o.position.copy(B); o.quaternion.setFromUnitVectors(CIMA, D); A.copy(B).addScaledVector(D, 0.075).addScaledVector(F, -0.045); A.y += 0.012; aoAlcance(b, 'D', A); mao(b, 'D', A, w, P.copy(BAIXO).addScaledVector(L, 0.55), N.copy(F).addScaledVector(BAIXO, 0.35), 0.1, true); b.fecha?.(w > 0.6 ? 2 : 0);
    if (this.segura) { A.copy(typeof this.segura === 'function' ? this.segura() : this.segura); aoAlcance(b, 'E', A); mao(b, 'E', A, w, P.copy(L).multiplyScalar(-1).addScaledVector(CIMA, 0.4), D.copy(F), 0.3, true); } const n = Math.floor(u * 6); if (n !== this.n && e) { this.n = n; this.cada?.(n); } if (t >= seg) { this.feito = true; o.visible = false; larga(b); }
  }
}
// Escreve linhas numa folha, uma a uma. linhas: [{ a, b, tinta }], do princípio ao fim de cada uma; a caneta sai de onde está e volta para lá
export class Escreve {
  constructor(o, linhas, { segura, seg = 1.1, cada } = {}) { Object.assign(this, { o, ls: linhas, segura, sg: seg, cada }); this.T = 1.1 + linhas.length * seg; this.p0 = o.position.clone(); this.q0 = o.quaternion.clone(); this.t = 0; this.n = -1; for (const l of linhas) { l.tinta.visible = false; } }
  passo(b, dt) {
    if (this.feito) return; const { o, ls, sg, T: T0 } = this, t = this.t += dt, w = smooth(0, 0.45, t) * (1 - smooth(T0 - 0.42, T0, t)), q = clamp((t - 0.6) / sg, 0, ls.length - 0.0001), i = Math.floor(q), f = q - i, k = min(1, f / 0.8), l = ls[i], p = ls[i + 1], e = t > 0.6 && f < 0.8 && t < T0 - 0.5 ? 1 : 0, r = f > 0.8 && p ? smooth(0.8, 1, f) : 0; eixos(b); inclina(b, 0.2 * w); b.bones[4].rotateX(0.3 * w); B.copy(l.a).lerp(l.b, k); if (r) B.lerp(p.a, r); N.copy(F); B.addScaledVector(N, 0.004 * sin(t * 19) * e); B.y += 0.03 * (1 - w) + (e ? 0.001 : 0.014);
    for (let j = 0; j <= i; j++) { const m = ls[j].tinta; m.visible = t > 0.6; m.scale.x = j < i ? 1 : max(0.002, k); } D.copy(CIMA).addScaledVector(F, -0.55).addScaledVector(L, -0.35).normalize(); const u = smooth(0, 0.45, t) * (1 - smooth(T0 - 0.45, T0, t)); Q1.setFromUnitVectors(CIMA, D); o.position.lerpVectors(this.p0, B, u); o.quaternion.slerpQuaternions(this.q0, Q1, u);
    D.set(0, 1, 0).applyQuaternion(o.quaternion); A.copy(o.position).addScaledVector(D, 0.07).addScaledVector(F, 0.015).addScaledVector(L, 0.008); A.y += 0.014; aoAlcance(b, 'D', A); mao(b, 'D', A, w, P.copy(BAIXO).addScaledVector(L, 0.55), N.copy(F).addScaledVector(BAIXO, 0.35), 0.1, true); b.fecha?.(w > 0.6 ? 2 : 0); if (this.segura) { A.copy(this.segura); aoAlcance(b, 'E', A); mao(b, 'E', A, w, P.copy(BAIXO), D.copy(F).addScaledVector(L, -0.9), 0.3, true); }
    const n = i * 5 + Math.floor(k * 4.99); if (n !== this.n && e) { this.n = n; this.cada?.(n); } if (t >= T0) { this.feito = true; o.position.copy(this.p0); o.quaternion.copy(this.q0); larga(b); }
  }
}
// Dobra um papel: a mão leva a borda por cima e assenta-a do outro lado. h: a metade que roda (sobre o x dela); comp: da dobra à borda
export class Dobra {
  constructor(h, comp, { seg = 1.9, lado = 'D', ao } = {}) { Object.assign(this, { h, comp, seg, lado, ao }); this.t = 0; }
  passo(b, dt) {
    if (this.feito) return; const { h, comp, seg } = this, t = this.t += dt, w = smooth(0, 0.45, t) * (1 - smooth(seg - 0.4, seg, t)), u = smooth(0.5, seg - 0.65, t), a = PI * u, s = this.lado === 'D' ? 1 : -1; eixos(b); inclina(b, 0.22 * w); b.bones[4].rotateX(0.25 * w); h.rotation.x = a; h.updateWorldMatrix(true, false); A.set(0, 0.004, -comp * 0.94).applyMatrix4(h.matrixWorld); A.y += 0.022; A.addScaledVector(F, -0.035); aoAlcance(b, this.lado, A); mao(b, this.lado, A, w, P.copy(BAIXO).addScaledVector(L, 0.2 * s), D.copy(F).addScaledVector(BAIXO, 0.3), 0.22, true); if (u >= 1 && !this.ja) { this.ja = 1; this.ao?.(); } if (t >= seg) { this.feito = true; maoLivre(b, this.lado); }
  }
}
// Mete papéis num envelope, um a um: a mão vai à lata, tira, leva à boca e empurra. os: os papéis; boca e dentro: pontos; yaw: como ficam lá dentro
export class Mete {
  constructor(os, boca, dentro, yaw, { seg = 1.25, cada } = {}) { Object.assign(this, { os, boca: boca.clone(), dentro: dentro.clone(), seg, cada }); this.q1 = new THREE.Quaternion().setFromAxisAngle(CIMA, yaw); this.ini = os.map(o => [o.position.clone(), o.quaternion.clone()]); this.T = 0.35 + os.length * seg + 0.3; this.fora = boca.clone().sub(dentro).setY(0).normalize(); this.t = 0; this.n = -1; }
  passo(b, dt) {
    if (this.feito) return; const { os, boca, dentro, seg, ini, fora } = this, t = this.t += dt, w = smooth(0, 0.4, t) * (1 - smooth(this.T - 0.4, this.T, t)), q = clamp((t - 0.35) / seg, 0, os.length - 0.0001), i = Math.floor(q), f = t > 0.35 + os.length * seg ? 1 : q - i, [p0, q0] = ini[i], o = os[i], ve = smooth(0.26, 0.64, f), va = smooth(0.66, 0.88, f); eixos(b); inclina(b, 0.24 * w); b.bones[4].rotateX(0.26 * w);
    o.position.lerpVectors(p0, boca, ve).lerp(dentro, va); o.position.y += 0.08 * sin(PI * ve) + 0.0011 * i * va; o.quaternion.slerpQuaternions(q0, this.q1, ve); A.copy(o.position); if (f < 0.26) { B.copy(i ? dentro : p0).addScaledVector(fora, i ? 0.1 : 0); B.y += i ? 0.02 : 0.1; A.copy(B).lerp(p0, smooth(0, 0.24, f)); A.y += 0.05 * sin(PI * smooth(0, 0.24, f)); } A.addScaledVector(fora, 0.05 * va + (i && f < 0.26 ? 0 : 0)); A.y += 0.018; aoAlcance(b, 'D', A); mao(b, 'D', A, w, P.copy(BAIXO).addScaledVector(L, 0.25), D.copy(F).addScaledVector(BAIXO, 0.45), f > 0.2 && f < 0.9 ? 0.16 : 0.4, true); if (f > 0.84 && this.n < i) { this.n = i; this.cada?.(i); } if (t >= this.T) { this.feito = true; maoLivre(b, 'D'); }
  }
}
// Martela um prego na parede: a esquerda segura o prego, a direita bate. o: o martelo; c: a cabeça do prego; dir: para dentro da parede. bate(): uma pancada
export class Martela {
  constructor(o, c, dir, { cada } = {}) { this.o = o; this.c = c.clone(); this.dir = dir.clone().normalize(); this.cada = cada; this.t = 0; this.u = 1; this.sai = 0; }
  bate() { this.u = 0; this.deu = false; }
  get ocupado() { return this.u < 1; }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, { o, c, dir } = this; if (this.fim) this.sai = min(1, this.sai + dt / 0.45); const w = smooth(0, 0.45, t) * (1 - this.sai); if (this.u < 1) { this.u = min(1, this.u + dt / 0.55); if (this.u > 0.44 && !this.deu) { this.deu = true; this.cada?.(); } } const u = this.u, h = u < 1 ? (u < 0.44 ? smooth(0, 0.24, u) * (1 - smooth(0.28, 0.44, u)) : 0.3 * smooth(0.46, 0.7, u) * (1 - smooth(0.75, 1, u))) : 0; eixos(b); inclina(b, 0.06 * w); b.bones[4].rotateX(-0.12 * w);
    /* a cabeça do martelo encosta ao prego; o cabo vem para baixo e para quem bate */ const a = 0.5 + 0.95 * h; Z1.copy(dir).multiplyScalar(cos(a - 0.5)).addScaledVector(CIMA, sin(a - 0.5)); Y1.copy(CIMA).multiplyScalar(cos(a - 0.5)).addScaledVector(dir, -sin(a - 0.5)); X1.crossVectors(Y1, Z1); M4.makeBasis(X1, Y1, Z1); o.quaternion.setFromRotationMatrix(M4); o.position.copy(c).addScaledVector(dir, -0.008 - 0.1 * h).addScaledVector(CIMA, 0.1 * h).addScaledVector(Z1, -0.066).addScaledVector(Y1, -0.222); A.copy(o.position); aoAlcance(b, 'D', A); o.position.copy(A); o.visible = w > 0.3;
    mao(b, 'D', A, w, P.copy(L).addScaledVector(dir, 0.2), D.copy(Y1).multiplyScalar(0.25).addScaledVector(Z1, 1), 0.2, true); b.fecha?.(w > 0.6 ? 2 : 0); if (!this.solta) { A.copy(c).addScaledVector(dir, 0.012).addScaledVector(CIMA, -0.05).addScaledVector(L, 0.05); aoAlcance(b, 'E', A); mao(b, 'E', A, w, P.copy(dir).addScaledVector(L, -0.4), D.copy(CIMA).addScaledVector(L, -0.45), 0.15, true); } else maoLivre(b, 'E'); if (this.sai >= 1) { this.feito = true; o.visible = false; larga(b); }
  }
}

// ---------- A dois ----------
// Um móvel comprido levado por duas pessoas: quem joga pega atrás e anda como sempre; a outra vai à frente, às arrecuas, e o móvel vai entre as duas
export class ADois {
  constructor(m, e, o, { comp = SOFA_L / 2, base = 0.42, larg = 0.27, pega = 0.13, folga = 0.34, gira = -PI / 2 } = {}) { Object.assign(this, { m, e, o, comp, base, larg, pega, gira }); this.d = comp * 2 + folga * 2; this.w = m.p.yaw; this.k = this.pega1 = 0; this.quer = 1; this.on = true; e.ia = null; e.face = false; e.senta = 0; e.st = 'idle'; e.wt = 1e9; this.x = m.p.pos.x; this.z = m.p.pos.z; }
  // Cada um no seu lugar, e o móvel já no ar
  poe(w) { const p = this.m.p; this.w = w; this.x = p.pos.x; this.z = p.pos.z; this.frente(0); }
  frente(dt) { const { e, m } = this, p = m.p, x = p.pos.x + sin(this.w) * this.d, z = p.pos.z + cos(this.w) * this.d, l = dt > 0 ? hypot(x - e.pos.x, z - e.pos.z) / dt : 0; e.pos.x = x; e.pos.z = z; if (e.chao === undefined) e.pos.y = m.chao(x, z); e.yaw = wrapAngle(this.w + PI); e.sp = -min(1.6, l); }
  liga() { const { m, e } = this, p = m.p; p.peso = 0.42; p.colo = this.colo ||= { K: {}, leva: false, quieto: false, pesado: true }; p.aposPose = (b, dt) => this.maos(b, dt || 0, 1); e.aposPose = b => this.maos(b, 0, -1); m.noFim(() => this.larga()); return this; }
  // O corpo de quem joga anda virado para o móvel; w segue-o com o peso que o móvel tem
  passo(dt) { if (!this.on) return; const p = this.m.p, dx = p.pos.x - this.x, dz = p.pos.z - this.z; this.x = p.pos.x; this.z = p.pos.z; const anda = hypot(dx, dz) / max(dt, 0.001); if (anda > 0.15) { const q = wrapAngle(atan2(dx, dz) - this.w), w = wrapAngle(this.w + clamp(abs(q) > 2.4 ? 0 : q, -1, 1) * min(1, dt * 2.4)); if (!this.parede(w) || this.parede(this.w)) this.w = w; } p.veda = this.parede(this.w); p.yaw = this.w; if (this.quer) { this.pega1 = min(1, this.pega1 + dt / 0.5); if (this.pega1 >= 1) this.k = min(1, this.k + dt / 0.8); } else { this.k = max(0, this.k - dt / 0.8); if (!this.k) this.pega1 = max(0, this.pega1 - dt / 0.45); } this.frente(dt); this.move(smooth(0, 1, this.k)); }
  get noAr() { return this.k >= 1; }
  get noChao() { return !this.k && !this.pega1; }
  move(k) { const { o, m, e } = this, p = m.p, c = this.chao ?? min(p.b.root.position.y, e.pos.y); o.position.set((p.pos.x + e.pos.x) / 2, c + this.base * k + 0.012 * sin(m.g.time * 7) * min(1, abs(e.sp)) * k, (p.pos.z + e.pos.z) / 2); o.rotation.set(0, this.w + this.gira, 0); }
  // A parede que está à frente de quem vai às arrecuas: devolve para que lado não se pode andar
  parede(w) { const p = this.m.p.pos, r = this.m.g.phys.cast(p.x, p.y + 0.8, p.z, sin(w), 0, cos(w), this.d + 0.22, FG.RAY_STATIC, null, true), n = r && (r.normal || r.normal1); if (!n) return null; const l = hypot(n.x, n.z); return l > 0.3 ? { x: -n.x / l, z: -n.z / l } : null; }
  maos(b, dt, s) { const { o } = this, y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); const k = smooth(0, 1, this.k), h = smooth(0, 1, this.pega1), baixo = (1 - k) * h; if (baixo > 0.02) noCorpo(b, POSE.mexe, baixo * 0.9, 0, 0.3); inclina(b, 0.1 * h + 0.34 * baixo); C.set(sin(this.w), 0, cos(this.w)); for (const l of [1, -1]) { A.copy(o.position).addScaledVector(C, -s * (this.comp - 0.03)).addScaledVector(L, l * this.larg); A.y += this.pega; aoAlcance(b, l > 0 ? 'E' : 'D', A, 0); mao(b, l > 0 ? 'E' : 'D', A, h, P.copy(CIMA).addScaledVector(L, -l * 0.25), D.copy(F), 0.45, true); } }
  larga() { if (!this.on) return; this.on = false; const { m, e } = this, p = m.p; p.peso = 1; p.veda = null; if (p.colo === this.colo) p.colo = null; p.aposPose = null; larga(p.b); if (e && !e.gone) { e.aposPose = null; e.sp = 0; if (e._b) larga(e._b); } }
}
// A mesa montada de pernas para o ar: cada um pega numa ponta, levanta, roda e pousa. o: a mesa inteira, com o tampo na origem e o comprimento em x
export class Vira {
  constructor(m, e, o, yaw, y0, { seg = 3.4, aoPousar } = {}) { Object.assign(this, { m, e, o, yaw, y0, seg, aoPousar }); this.t = 0; o.rotation.order = 'YXZ'; }
  mao2(b, w, a) { eixos(b); inclina(b, 0.4 * w * (1 - smooth(0.25, 0.8, this.h))); const lado = F.x * cos(this.yaw) - F.z * sin(this.yaw) > 0 ? -1 : 1; for (const s of [1, -1]) { A.set(cos(this.yaw), 0, -sin(this.yaw)).multiplyScalar(lado * (MW / 2 - 0.01)).add(this.o.position).addScaledVector(L, s * (0.07 + 0.15 * abs(cos(a)))); A.y -= 0.018 * cos(a); aoAlcance(b, s > 0 ? 'E' : 'D', A, 0); mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(L).multiplyScalar(-s).addScaledVector(CIMA, 0.5), D.copy(F).addScaledVector(CIMA, 0.1), 0.4, true); } }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, S = this.seg, w = smooth(0, 0.45, t) * (1 - smooth(S - 0.35, S, t)), u = smooth(0.55, S - 0.55, t), r = smooth(0.22, 0.78, u), h = this.h = lerp(0.004, ALTO_M, u) + sin(PI * u) * 0.34, a = PI * (1 - r); this.a = a; this.o.position.y = this.y0 + h; this.o.rotation.set(a, this.yaw, 0, 'YXZ'); if (!this.lig) { this.lig = 1; this.e.aposPose = q => this.mao2(q, this.w || 0, this.a || 0); } this.w = w; this.mao2(b, w, a); if (u >= 1 && !this.ja) { this.ja = 1; this.aoPousar?.(); } if (t >= S) { this.feito = true; larga(b); this.e.aposPose = null; if (this.e._b) larga(this.e._b); }
  }
}
// A aliança: quem dá segura a mão do outro por baixo com a esquerda, e com a direita faz o aro correr até ao dedo. deb/para: os dois corpos
export class Anel {
  constructor(o, M, { seg = 4.2, aoPor } = {}) { this.o = o; this.M = M.clone(); this.seg = seg; this.aoPor = aoPor; this.t = 0; }
  get w() { return smooth(0.1, 0.8, this.t) * (1 - smooth(this.seg - 0.7, this.seg - 0.05, this.t)); }
  // Onde fica o anelar da mão esquerda que se estende: à frente da palma, do lado de fora
  dedo(out) { return out.copy(this.M).addScaledVector(this.fr, 0.07).addScaledVector(this.lr, 0.012).addScaledVector(CIMA, 0.004); }
  recebe(b) { eixos(b); this.fr = (this.fr || V()).copy(F); this.lr = (this.lr || V()).copy(L); const w = this.w; inclina(b, 0.05 * w); b.bones[4].rotateX(0.2 * w); A.copy(this.M); aoAlcance(b, 'E', A); mao(b, 'E', A, w, P.copy(BAIXO), D.copy(F).addScaledVector(BAIXO, 0.08), 0.2, true); if (this.posto) this.noDedo(); }
  noDedo() { const { o } = this; this.dedo(o.position); o.quaternion.setFromUnitVectors(CIMA, this.fr); o.visible = this.w > 0.25; }
  da(b, dt) {
    if (this.feito) return; const t = this.t += dt, { o, M, seg } = this, w = this.w, u = smooth(0.95, 1.9, t), v = smooth(1.9, 2.7, t); eixos(b); if (!this.fr) { this.fr = F.clone().multiplyScalar(-1); this.lr = L.clone().multiplyScalar(-1); } inclina(b, 0.08 * w); b.bones[4].rotateX(0.24 * w); A.copy(M).addScaledVector(BAIXO, 0.035).addScaledVector(F, 0.0); aoAlcance(b, 'E', A); mao(b, 'E', A, w, P.copy(CIMA), D.copy(F).addScaledVector(L, -0.35), 0.3, true);
    if (!this.posto) { const r = b.root.position; B.set(r.x, r.y + 1.14, r.z).addScaledVector(F, 0.24).addScaledVector(L, -0.13); this.dedo(C).addScaledVector(this.fr, 0.055 * (1 - v)); o.position.lerpVectors(B, C, u); o.visible = t > 0.35; T.copy(CIMA).lerp(this.fr, u).normalize(); o.quaternion.setFromUnitVectors(CIMA, T); if (v >= 1) { this.posto = true; this.aoPor?.(); } } else this.noDedo();
    const sai = this.posto ? smooth(2.7, 3.3, t) : 0; A.copy(o.position).addScaledVector(F, -0.075).addScaledVector(CIMA, 0.028 + 0.06 * sai).addScaledVector(L, -0.02 - 0.08 * sai); aoAlcance(b, 'D', A); mao(b, 'D', A, smooth(0.15, 0.6, t) * (1 - smooth(seg - 1.1, seg - 0.4, t)), P.copy(BAIXO).addScaledVector(L, 0.35), D.copy(F).addScaledVector(BAIXO, 0.25), 0.12, true); if (t >= seg) { this.feito = true; o.visible = false; larga(b); }
  }
}
// Cortam o bolo os dois, com a mão de um por cima da do outro. o: a faca; c: o meio do bolo; yaw: para onde olha a lâmina
export class Corta {
  constructor(o, c, yaw, { seg = 4, cada } = {}) { Object.assign(this, { o, c: c.clone(), yaw, seg, cada }); this.t = 0; this.n = 0; }
  passo(b, dt) {
    if (this.feito) return; const { o, c, yaw, seg } = this, t = this.t += dt, w = this.w = smooth(0, 0.6, t) * (1 - smooth(seg - 0.6, seg, t)), q = [smooth(1, 1.7, t) * (1 - smooth(1.9, 2.2, t)), smooth(2.4, 3, t) * (1 - smooth(3.15, 3.45, t))], k = q[0] + q[1], lado = smooth(2.1, 2.4, t) * 2 - 1; eixos(b); inclina(b, 0.2 * w); T.set(sin(yaw), 0, cos(yaw)); N.set(cos(yaw), 0, -sin(yaw)); o.position.copy(c).addScaledVector(T, -0.27).addScaledVector(N, lado * 0.03 * w); o.position.y += 0.19 - 0.135 * k; o.rotation.set(0.1 * (1 - k), yaw + lado * 0.16, 0, 'YXZ'); o.visible = w > 0.2;
    A.copy(o.position); aoAlcance(b, 'D', A); mao(b, 'D', A, w, P.copy(L).addScaledVector(BAIXO, 0.7), D.copy(T).addScaledVector(BAIXO, 0.1), 0.15, true); b.fecha?.(w > 0.6 ? 2 : 0); const n = (q[0] > 0.9 ? 1 : 0) + (q[1] > 0.9 ? 1 : 0); if (n > this.n || t > 2.4 && this.n === 1 && q[1] > 0.9) { this.n = max(this.n + 1, n); this.cada?.(this.n); } if (t >= seg) { this.feito = true; o.visible = false; larga(b); }
  }
  // A mão do par, por cima
  junta(b, lado = 'E') { if (this.feito || !this.w) { maoLivre(b, lado); return; } eixos(b); inclina(b, 0.18 * this.w); A.copy(this.o.position).addScaledVector(CIMA, 0.035); aoAlcance(b, lado, A); mao(b, lado, A, this.w, P.copy(BAIXO), D.set(sin(this.yaw), 0, cos(this.yaw)), 0.3, true); }
}
