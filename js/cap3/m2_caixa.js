// As peças da encomenda do Mano Zau: a caixa que se abre aba a aba, os chinelos (vinte e quatro, todos do pé esquerdo), a mesa do controlo com os
// papéis e o carimbo, e a loja da Mana Chinela, feita num contentor. Só o que aparece neste caminho da missão.
import * as THREE from 'three';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { em } from '../gente/moveis.js';
import { col, shade } from '../geo.js';
import { lerp, smooth } from '../util.js';
import { GRADE } from './m2_comum.js';
import { naMao } from './m2_mercado.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, min, max, floor } = Math, CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), F = V(), L = V(), A = V(), B = V(), P = V(), D = V();
const eixos = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };

// ---------- Os chinelos ----------
export const CORES = ['#c9342b', '#1f6fb0', '#e0b12e', '#2f8a57', '#e6e1d6', '#7a3f8c'];
// Uma sola, com a biqueira para +z. lado: 1 é o pé esquerdo, −1 o direito (o dedo grande fica para dentro)
const SOLA = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * PI, z = cos(a) * 0.125, k = (z + 0.125) / 0.25; return [sin(a) * lerp(0.036, 0.051, smooth(0, 0.8, k)), z, 0.017 * smooth(0.35, 1, k)]; });
export function sola(g, x, y, z, cor, lado = 1, alto = 0.018) {
  const c = col(cor), e = shade(cor, 0.72), P0 = i => { const [a, b, d] = SOLA[i % 14]; return [x + a - lado * d, z + b]; }; for (let i = 0; i < 14; i++) { const [ax, az] = P0(i), [bx, bz] = P0(i + 1), l = Math.hypot(bx - ax, bz - az) || 1, n = [-(bz - az) / l, 0, (bx - ax) / l]; g.quad([ax, y + alto, az], [bx, y + alto, bz], [x, y + alto, z], [x, y + alto, z], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], c); g.quad([ax, y, az], [bx, y, bz], [bx, y + alto, bz], [ax, y + alto, az], n, [[0, 0], [1, 0], [1, 1], [0, 1]], e); }
}
const tiras = (g, x, y, z, cor, lado) => { const c = shade(cor, 0.55), t = [x - lado * 0.012, y + 0.02, z + 0.072]; for (const s of [-1, 1]) g.tube([t, [x + s * 0.03, y + 0.043, z + 0.02], [x + s * 0.041, y + 0.018, z - 0.028]], 0.0052, 5, c); };
export const CHINELO = (i = 0, lado = 1) => g => { sola(g, 0, 0, 0, CORES[i % 6], lado); tiras(g, 0, 0, 0, CORES[i % 6], lado); };
// Um molho de oito, uns em cima dos outros: junta-se um do pé esquerdo com um do direito e fica uma pilha de pares
export const MOLHO = (k, lado) => g => { for (let i = 0; i < 8; i++) { g.m = new THREE.Matrix4().makeRotationY(((i * 5 + k) % 3 - 1) * 0.035).setPosition(0, i * 0.022, 0); sola(g, 0, 0, 0, CORES[(i + k * 2) % 6], lado); if (i === 7) tiras(g, 0, 0, 0, CORES[(i + k * 2) % 6], lado); } g.m = null; };
// Os que estão dentro da caixa: quatro colunas, seis andares
const DENTRO = n => g => { for (let i = 0; i < n; i++) { const c = i % 4, y = 0.012 + floor(i / 4) * 0.036; sola(g, -0.17 + c * 0.1133, y, 0, CORES[(i * 5 + floor(i / 4)) % 6]); if (i >= n - 4) tiras(g, -0.17 + c * 0.1133, y, 0, CORES[(i * 5 + floor(i / 4)) % 6], 1); } };
// Dois chinelos atados, para oferecer. São os dois do pé esquerdo
export const PRENDA = g => { for (const s of [-1, 1]) { sola(g, s * 0.056, 0, 0, '#1f6fb0', 1); tiras(g, s * 0.056, 0, 0, '#1f6fb0', 1); } g.tube([[-0.06, 0.03, -0.02], [0, 0.045, -0.01], [0.06, 0.03, -0.02]], 0.0035, 4, col('#e6e1d6')); };

// ---------- A caixa aberta ----------
const W = 0.24, H = 0.27, Z = 0.17, CART = '#b58a56';
const FUNDO = g => { const c = col(CART), i = shade(CART, 0.62), e = 0.006; g.box(-W, 0, -Z, W, e, Z, i, null, true); for (const s of [-1, 1]) { g.box(min(s * W, s * (W - e)), 0, -Z, max(s * W, s * (W - e)), H, Z, c, null, true); g.box(-W, 0, min(s * Z, s * (Z - e)), W, H, max(s * Z, s * (Z - e)), c, null, true); } g.box(-0.13, 0.07, Z, 0.05, 0.17, Z + 0.0015, col('#8e6a3e')); };
const ABA = fita => g => { g.box(-W + 0.002, -0.0025, 0, W - 0.002, 0.0025, Z - 0.002, shade(CART, 0.94), null, true); if (fita) g.box(-W + 0.002, 0.0026, Z - 0.03, W - 0.002, 0.0034, Z + 0.022, col('#d9c9a0')); }, ABINHA = g => g.box(0, -0.0025, -Z + 0.008, 0.11, 0.0025, Z - 0.008, shade(CART, 0.82), null, true);
export class CaixaAberta {
  constructor(m, x, y, z, yaw = 0, n = 24) {
    this.m = m; this.o = m.coisa(FUNDO, x, y, z, { yaw }); this.o.rotation.order = 'YXZ'; const filho = (f, a, b, c, w) => { const k = m.coisa(f, 0, 0, 0); this.o.add(k); k.rotation.order = 'YXZ'; k.position.set(a, b, c); k.rotation.y = w; return k; };
    this.perto = filho(ABA(1), 0, H, -Z, 0); this.longe = filho(ABA(0), 0, H - 0.001, Z, PI); this.dos = [filho(ABINHA, -W, H - 0.006, 0, 0), filho(ABINHA, W, H - 0.006, 0, PI)]; this.conta(n); this.poe(0, 0, 0);
  }
  conta(n) { if (this.d) this.m.tiraCoisa(this.d); this.n = n; this.d = null; if (n) { this.d = this.m.coisa(DENTRO(n), 0, 0, 0); this.o.add(this.d); this.d.position.set(0, 0, 0); } }
  // De 0 (fechada) a 1 (caída para fora): a aba de cá, a de lá e as duas pequenas
  poe(a, b, c) { this.perto.rotation.x = -a * 3.65; this.longe.rotation.x = -b * 3.65; for (const k of this.dos) k.rotation.z = c * 3.5; }
  get aberta() { return this.perto.rotation.x < -1; }
  lugar(x, y, z) { this.o.updateWorldMatrix(true, false); return this.o.localToWorld(V(x, y, z)); }
  fora() { for (const k of [this.d, this.perto, this.longe, ...this.dos, this.o]) if (k) this.m.tiraCoisa(k); }
}
// Abre (ou fecha) a caixa com as duas mãos: uma aba, a outra, e as pequenas para os lados. Serve para quem está de qualquer dos lados compridos
export class AbreCaixa {
  constructor(c, { fecha = false, som } = {}) { Object.assign(this, { c, fecha, som }); this.t = 0; this.T = 3.5; this.n = 0; }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, T = this.T, u = this.fecha ? T - t : t, K = this.c; eixos(b.root.rotation.y); const w = smooth(0, 0.35, t) * (1 - smooth(T - 0.35, T, t)), f1 = smooth(0.4, 1.2, u), f2 = smooth(1.45, 2.25, u), f3 = smooth(2.5, 3.05, u);
    /* a de cá é a que está do lado de quem abre */ const vira = A.copy(F).applyQuaternion(B0.copy(K.o.quaternion).invert()).z < 0, p = vira ? K.longe : K.perto, l = vira ? K.perto : K.longe; if (vira) K.poe(f2, f1, f3); else K.poe(f1, f2, f3); K.o.updateWorldMatrix(true, true); inclina(b, w * 0.22);
    const k12 = smooth(1.2, 1.45, u), k23 = smooth(2.25, 2.5, u); for (const s of [1, -1]) { const d = K.dos[0].getWorldPosition(C0).sub(K.o.position).dot(L) * s > 0 ? K.dos[0] : K.dos[1]; p.localToWorld(A.set(0, 0, Z - 0.02)).addScaledVector(L, s * 0.12); l.localToWorld(B.set(0, 0, Z - 0.02)).addScaledVector(L, s * 0.12); A.lerp(B, k12); d.localToWorld(B.set(0.09, 0, 0)); A.lerp(B, k23); A.y += 0.012; mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(BAIXO).addScaledVector(L, -s * 0.35), D.copy(F).addScaledVector(CIMA, -0.15), 0.35, true); }
    for (const [i, k] of [0.5, 1.55, 2.6].entries()) if (t > k && this.n <= i) { this.n = i + 1; this.som?.(i); } if (t >= T) { this.feito = true; K.poe(this.fecha ? 0 : 1, this.fecha ? 0 : 1, this.fecha ? 0 : 1); for (const k of ['E', 'D']) maoLivre(b, k); }
  }
}
const B0 = new THREE.Quaternion(), C0 = V();

// ---------- Uma mão só ----------
// Vai buscar uma coisa leve à mesa ou à caixa e fica com ela à frente do peito. Devolve a função que a larga
export async function ergue(m, e, o, { tomba = 0.5, seg = 1.25, k = { l: -0.1, f: 0.32, h: 1.14 } } = {}) {
  const p0 = o.position.clone(), q0 = o.quaternion.clone(), C = V(), X = V(); let t = 0; o.rotation.order = 'YXZ'; const meio = v => v.set(0, 0.022, 0).addScaledVector(L, 0.025).addScaledVector(F, 0.085), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(tomba, e.yaw, 0, 'YXZ'));
  const f = (b, dt) => { e.outra?.(b); t += dt; eixos(e.yaw); const w = smooth(0, 0.4, t), u = smooth(0.45, seg - 0.05, t); C.copy(p0).sub(meio(X)); B.set(e.pos.x, e.pos.y + k.h, e.pos.z).addScaledVector(L, k.l).addScaledVector(F, k.f); C.lerp(B, u); C.y += sin(PI * u) * 0.05; o.position.copy(C).add(meio(X)); o.quaternion.slerpQuaternions(q0, q1, u); o.updateMatrixWorld(true); inclina(b, 0.28 * w * (1 - u)); mao(b, 'D', C, w, P.copy(L).addScaledVector(BAIXO, 0.25), D.copy(F).addScaledVector(CIMA, 0.1), lerp(0.7, 0.15, smooth(0.3, 0.45, t)), true); };
  e.aposPose = f; await m.espera(() => t >= seg || e.gone); o.rotation.set(0, e.yaw, 0); return naMao(m, e, o, { k, tomba });
}
// Quem joga, visto como uma pessoa qualquer, para estas funções lhe servirem também: as mãos dele mandam-se por G.apos
export const comoPessoa = (m, G) => ({ get pos() { return m.p.pos; }, get yaw() { return m.p.yaw; }, get _b() { return m.p.b; }, set aposPose(f) { G.apos = f; }, get aposPose() { return G.apos; }, gone: false });

// ---------- Os papéis ----------
export const CARTA = g => { g.box(-0.05, 0, -0.033, 0.05, 0.0018, 0.033, col('#e9d9c4'), null, true); g.box(-0.05, 0.0019, -0.033, 0.05, 0.0023, -0.02, col('#a33a2a')); g.box(-0.042, 0.0019, -0.013, -0.014, 0.0024, 0.024, col('#5d4030')); for (let i = 0; i < 3; i++) g.box(-0.006, 0.0019, -0.01 + i * 0.012, 0.04 - i * 0.008, 0.0023, -0.005 + i * 0.012, col('#8d8a80')); };
// carimbos: quantas vezes o carimbo já lá bateu
export const GUIA = (carimbos = 0) => g => { g.box(-0.105, 0, -0.145, 0.105, 0.0016, 0.145, col('#f3efe2'), null, true); g.box(-0.09, 0.0017, -0.13, 0.09, 0.0021, -0.105, col('#2b5f8a')); for (let i = 0; i < 7; i++) g.box(-0.09, 0.0017, -0.085 + i * 0.022, i % 3 === 2 ? 0.02 : 0.085, 0.002, -0.079 + i * 0.022, col('#9a968a')); for (let i = 0; i < carimbos; i++) { const x = i ? -0.03 : 0.045, z = i ? 0.085 : 0.098; g.lathe(x, z, [[0.029, 0.0017], [0.028, 0.0024], [0.021, 0.0024], [0.02, 0.0018]], 16, col('#a33a2a')); g.box(x - 0.016, 0.0018, z - 0.004, x + 0.016, 0.0025, z + 0.004, col('#a33a2a')); } };
export const CARIMBO = g => { g.lathe(0, 0, [[0.03, 0], [0.03, 0.014], [0.012, 0.022], [0.01, 0.055], [0.018, 0.07], [0.016, 0.086], [0.001, 0.092]], 14, col('#6b3f22')); g.lathe(0, 0, [[0.031, 0], [0.031, 0.006]], 14, col('#a33a2a')); };
export const LIVRO = g => { g.box(-0.13, 0, -0.17, 0.13, 0.03, 0.17, col('#1f3a5c'), null, true); g.box(-0.122, 0.004, -0.164, 0.134, 0.026, 0.164, col('#efe8d4'), null, true); g.box(-0.07, 0.0301, -0.1, 0.07, 0.0312, -0.05, col('#d8cfae')); };
// Pega no carimbo, bate com ele no papel e volta a pousá-lo. alvos: um ponto por pancada; bate(i) troca o papel pelo carimbado
export class Carimba {
  constructor(o, alvos, bate) { Object.assign(this, { o, alvos, bate }); this.p0 = o.position.clone(); this.t = 0; this.n = 0; }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, N = this.alvos.length, T = 0.55 + N * 0.95 + 0.9, { o, p0 } = this, w = smooth(0, 0.4, t) * (1 - smooth(T - 0.35, T, t)); eixos(b.root.rotation.y); o.position.copy(p0); let sobe = 0.05 * smooth(0.45, 0.6, t);
    for (let i = 0; i < N; i++) { const a = 0.55 + i * 0.95, k = smooth(a, a + 0.45, t); o.position.lerp(this.alvos[i], k); sobe = lerp(sobe, 0.15, k) * (1 - smooth(a + 0.48, a + 0.6, t)) + 0.05 * smooth(a + 0.68, a + 0.85, t); if (t > a + 0.6 && this.n <= i) { this.n = i + 1; this.bate?.(i); } } const v = smooth(T - 0.85, T - 0.4, t); o.position.lerp(p0, v); o.position.y += sobe * (1 - v) + sin(PI * v) * 0.05;
    inclina(b, 0.24 * w); A.copy(o.position).addScaledVector(CIMA, 0.1); mao(b, 'D', A, w, P.copy(BAIXO).addScaledVector(L, 0.2), D.copy(F).addScaledVector(BAIXO, 0.2), 0.18, true); b.fecha?.(w > 0.5 ? 2 : 0); if (t >= T) { this.feito = true; o.position.copy(p0); b.fecha?.(0); maoLivre(b, 'D'); }
  }
}

// ---------- A loja da Mana Chinela ----------
// Um contentor de frente aberta, pintado, com prateleiras e chinelos do pé direito pendurados. Frente para +z
export const LOJA = g => {
  const c = '#2f7f86', X = 3, Y = 2.55, Z1 = 1.2, e = 0.05; g.box(-X, 0, -Z1, X, 0.12, Z1, shade(c, 0.5), null, true); g.box(-X, 0.12, -Z1, X, Y, -Z1 + e, col(c), null, true); g.box(-X, Y - 0.1, -Z1, X, Y, Z1, shade(c, 0.9), null, true); for (const s of [-1, 1]) g.box(min(s * X, s * (X - e)), 0.12, -Z1, max(s * X, s * (X - e)), Y, Z1, shade(c, 0.94), null, true);
  for (let i = 0; i < 20; i++) { const x = -X + 0.1 + i * 0.3; g.box(x, 0.16, -Z1 - 0.03, x + 0.13, Y - 0.12, -Z1, shade(c, 0.86)); } for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const z = -Z1 + 0.12 + i * 0.32; g.box(min(s * X, s * (X + 0.03)), 0.16, z, max(s * X, s * (X + 0.03)), Y - 0.12, z + 0.14, shade(c, 0.84)); }
  /* as duas folhas da porta, abertas para os lados, e o toldo */ for (const s of [-1, 1]) g.box(min(s * (X - 0.02), s * (X + 1.1)), 0.14, Z1 - 0.03, max(s * (X - 0.02), s * (X + 1.1)), Y - 0.1, Z1 + 0.03, shade(c, 1.06), null, true); for (let i = 0; i < 12; i++) { const a = -X + i * 0.5; g.quad([a, Y - 0.35, Z1 + 1.25], [a + 0.5, Y - 0.35, Z1 + 1.25], [a + 0.5, Y - 0.04, Z1], [a, Y - 0.04, Z1], [0, 0.97, 0.24], [[0, 0], [1, 0], [1, 1], [0, 1]], col(i % 2 ? '#efe4c8' : '#c4512f')); g.quad([a + 0.5, Y - 0.358, Z1 + 1.25], [a, Y - 0.358, Z1 + 1.25], [a, Y - 0.048, Z1], [a + 0.5, Y - 0.048, Z1], [0, -0.97, -0.24], [[0, 0], [1, 0], [1, 1], [0, 1]], shade(i % 2 ? '#efe4c8' : '#c4512f', 0.6)); } for (const s of [-1, 1]) g.tube([[s * (X - 0.05), 0, Z1 + 1.2], [s * (X - 0.05), Y - 0.35, Z1 + 1.2]], 0.022, 7, [0.7, 0.7, 0.68]);
  /* prateleiras */ for (const y of [0.55, 1.05, 1.55]) { g.box(-X + 0.1, y, -Z1 + e, X - 0.1, y + 0.03, -Z1 + 0.42, col('#a07a4c'), null, true); for (let i = 0; i < 9; i++) { if ((i * 7 + floor(y * 10)) % 5 === 1) continue; const x = -X + 0.45 + i * 0.64; g.box(x - 0.15, y + 0.03, -Z1 + 0.08, x + 0.15, y + 0.14, -Z1 + 0.38, shade(['#d8cfae', '#c9342b', '#1f6fb0'][(i + floor(y * 2)) % 3], 0.9), null, true); } }
  /* um cordel com os direitos pendurados, à espera dos esquerdos */ g.tube([[-X + 0.1, 2.2, Z1 - 0.16], [0, 2.14, Z1 - 0.16], [X - 0.1, 2.2, Z1 - 0.16]], 0.006, 4, col('#e6e1d6')); for (let i = 0; i < 12; i++) { const x = -2.6 + i * 0.47; g.m = new THREE.Matrix4().makeRotationX(-PI / 2 + 0.06).setPosition(x, 2.02, Z1 - 0.16); sola(g, 0, 0, 0, CORES[i % 6], -1); tiras(g, 0, 0, 0, CORES[i % 6], -1); } g.m = null;
};
// Duas grades viradas ao contrário: um banco
// O guarda-sol da Mana Chinela: oito gomos, pé com peso, e dá sombra a duas pessoas sentadas
export const GUARDA_SOL = g => {
  const U = [[0, 0], [1, 0], [1, 1], [0, 1]], A = col('#e0a530'), B = col('#f3ead6'), r = 1.5, h = 2.02, H = 2.46, n = 8; g.lathe(0, 0, [[0.23, 0], [0.23, 0.07], [0.05, 0.1], [0.045, 0.3]], 14, col('#6d6a63')); g.tube([[0, 0.05, 0], [0, H + 0.05, 0]], 0.021, 7, col('#d9d5c8'));
  for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, p = [Math.cos(a) * r, h, Math.sin(a) * r], q = [Math.cos(b) * r, h, Math.sin(b) * r], c = [0, H, 0], m = (a + b) / 2, N = [Math.cos(m) * 0.28, 0.96, Math.sin(m) * 0.28], cor = i % 2 ? A : B, aba = v => [v[0] * 1.005, v[1] - 0.13, v[2] * 1.005], s = shade(cor, 0.72); g.quad(c, q, p, c, N, U, cor); g.quad(c, p, q, c, N.map(v => -v), U, s); g.quad(p, q, aba(q), aba(p), [Math.cos(m), 0, Math.sin(m)], U, cor); g.quad(q, p, aba(p), aba(q), [-Math.cos(m), 0, -Math.sin(m)], U, s); }
};
export const BANCO = cor => g => { for (const y of [0, 0.235]) em(g, 0, 0, y ? 0.12 : 0, () => GRADE(y ? cor : '#2f7f86')(g), y); g.box(-0.25, 0.465, -0.175, 0.25, 0.485, 0.175, col('#a07a4c'), null, true); };
