// Peças de «A criança»: o bebé que passa de uns braços para outros, o berço às peças e inteiro, o móbil de lata, a manta, a alcofa, e os gestos para isso
// tudo. Os gestos servem a quem joga e a qualquer outra pessoa (passo(b, dt) depois da pose). O bebé é um embrulho com cara: ninguém lhe pega senão ao colo.
import * as THREE from 'three';
import { aoAlcance, mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { guiado } from '../cap1/cenas.js';
import { COLCHAO_B, FUNDO, LADO, PONTA, RAIO_B } from '../familia/bebe.js';
import { GB, col, shade } from '../geo.js';
import { clamp, damp, lerp, smooth } from '../util.js';
const UV = [[0, 0], [1, 0], [1, 1], [0, 1]], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { sin, cos, PI, min, max, abs, hypot, atan2, sqrt } = Math, CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), F = V(), L = V(), A = V(), B = V(), C = V(), P = V(), D = V(), T = V(), X1 = V(), Y1 = V(), Z1 = V(), M4 = new THREE.Matrix4(), R0 = new THREE.Quaternion();
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); }, larga = b => { for (const l of ['E', 'D']) maoLivre(b, l); };
// O meio dos ombros, no mundo, com a pose que o corpo tem agora
const ombros = (b, o) => { const B = b.bones, r = b.root; o.set(0, 0, 0); R0.identity(); for (let k = 0; k < 3; k++) { o.add(T.copy(B[k].position).applyQuaternion(R0)); R0.multiply(B[k].quaternion); } T.copy(B[5].position).add(B[8].position).multiplyScalar(0.5); return o.add(T.applyQuaternion(R0)).multiplyScalar(r.scale.x).applyQuaternion(r.quaternion).add(r.position); };

// ---------- O berço às peças ----------
// As duas pontas, costas com costas, e os dois lados, atados: é assim que se levam. Cada molho tem a base em y = 0
export const PONTAS = g => { PONTA(g, -0.035); PONTA(g, 0.035); for (const x of [-0.15, 0.15]) g.cbox(x, 0.45, 0, 0.018, 0.38, 0.115, col('#efe6d0')); };
export const LADOS = g => { g.m = new THREE.Matrix4().makeTranslation(0, -0.25, 0); LADO(g, -0.03); LADO(g, 0.03); g.m = null; for (const z of [-0.25, 0.25]) g.cbox(0, 0.185, z, 0.105, 0.4, 0.018, col('#efe6d0')); };
// O fundo com o colchão em cima
export const CAMA_B = g => { g.m = new THREE.Matrix4().makeTranslation(0, -0.245, 0); FUNDO(g); COLCHAO_B(g); g.m = null; };
export const UMA = g => PONTA(g);
export const UM_LADO = g => { g.m = new THREE.Matrix4().makeTranslation(0, -0.435, 0); LADO(g); g.m = null; };
// O pau que segura o móbil, preso à cabeceira, e o gancho onde ele fica
export const GANCHO = [0, 1.5, -0.14];
export const ARCO = g => { const c = col('#a9743f'); g.tube([[0, 0.3, -0.486], [0, 0.9, -0.486], [0, 1.34, -0.478], [0, 1.5, -0.4], [0, 1.54, -0.27], [0, 1.53, -0.14]], 0.013, 8, c); for (const y of [0.34, 0.54]) g.cbox(0, y, -0.478, 0.07, 0.03, 0.026, shade('#a9743f', 0.7)); g.tube([[0, 1.53, -0.14], [0, 1.512, -0.14]], 0.004, 5, col('#8d9499')); };
// O móbil do Dedé, cortado de latas: um sol, um peixe, uma ave e um candongueiro. A origem é o gancho
export const MOBIL = g => {
  const fio = col('#d8d2c0'), pau = col('#8a5a33'), q = [[0.15, 0, 0.17], [-0.15, 0, 0.24], [0, 0.15, 0.21], [0, -0.15, 0.27]]; g.tube([[0, 0, 0], [0, -0.07, 0]], 0.0016, 4, fio); g.cbox(0, -0.075, 0, 0.32, 0.01, 0.012, pau); g.cbox(0, -0.085, 0, 0.012, 0.01, 0.32, pau); for (const [x, z, h] of q) g.tube([[x, -0.08, z], [x, -0.08 - h + 0.03, z]], 0.0014, 4, fio); const y = i => -0.08 - q[i][2];
  g.sphere(0.15, y(0), 0, 0.042, 0.042, 0.005, col('#f2c230'), null, 14, 8); for (let i = 0; i < 8; i++) { const a = i * PI / 4; g.sphere(0.15 + cos(a) * 0.055, y(0) + sin(a) * 0.055, 0, 0.011, 0.011, 0.004, col('#e0822a'), null, 7, 5); }
  g.sphere(-0.15, y(1), 0, 0.058, 0.027, 0.005, col('#2f8f9a'), null, 14, 8); g.sphere(-0.215, y(1), 0, 0.014, 0.03, 0.004, col('#2f8f9a'), null, 8, 6); g.sphere(-0.118, y(1) + 0.007, 0.0055, 0.005, 0.005, 0.002, col('#f4efe2'), null, 6, 4);
  g.sphere(0, y(2), 0.15, 0.05, 0.016, 0.005, col('#c8391f'), null, 12, 7); g.sphere(0.012, y(2) + 0.022, 0.15, 0.016, 0.032, 0.004, col('#c8391f'), null, 8, 6); g.sphere(0.056, y(2) + 0.01, 0.15, 0.014, 0.01, 0.004, col('#1f1d1b'), null, 7, 5);
  const t = y(3); g.cbox(0, t, -0.15, 0.125, 0.032, 0.007, col('#2f78c4')); g.cbox(-0.006, t + 0.029, -0.15, 0.108, 0.027, 0.007, col('#f4f1e8')); for (const x of [-0.04, -0.008, 0.024]) g.cbox(x, t + 0.03, -0.15, 0.022, 0.016, 0.0085, col('#23333a')); for (const x of [-0.038, 0.036]) g.sphere(x, t - 0.018, -0.15, 0.013, 0.013, 0.006, col('#1b1b1c'), null, 9, 6);
};
// O que se pinta na ponta dos pés: quatro demãos cada desenho, numa face virada para +z, à volta da origem
const mancha = (x, y, rx, ry, c, z = 0) => g => g.sphere(x, y, z, rx, ry, 0.005, col(c), null, 16, 8);
const varias = (...L) => g => { for (const f of L) f(g); };
const raios = (k, c) => g => { for (let i = 0; i < 4; i++) { const a = i * PI / 2 + k; g.m = new THREE.Matrix4().makeRotationZ(a).setPosition(cos(a) * 0.103, sin(a) * 0.103, 0); g.sphere(0, 0, 0, 0.031, 0.011, 0.005, col(c), null, 10, 6); } g.m = null; };
export const DESENHO = {
  sol: [mancha(0, 0, 0.066, 0.066, '#f2c230'), raios(0, '#e0822a'), raios(PI / 4, '#e0822a'), varias(mancha(-0.022, 0.014, 0.007, 0.009, '#3a2415', 0.004), mancha(0.022, 0.014, 0.007, 0.009, '#3a2415', 0.004), g => g.tube([[-0.026, -0.016, 0.006], [-0.012, -0.028, 0.008], [0.012, -0.028, 0.008], [0.026, -0.016, 0.006]], 0.0035, 5, col('#3a2415')))],
  peixe: [mancha(0.015, 0, 0.115, 0.056, '#2f8f9a'), varias(mancha(-0.118, 0.024, 0.032, 0.022, '#2f8f9a'), mancha(-0.118, -0.024, 0.032, 0.022, '#2f8f9a')), varias(mancha(0.082, 0.014, 0.014, 0.014, '#f6f2e8', 0.004), mancha(0.085, 0.014, 0.006, 0.006, '#14110d', 0.008), ...[-0.045, -0.005, 0.035].map(x => mancha(x, 0, 0.011, 0.03, '#f0c84a', 0.004))), g => { for (const y of [-0.088, -0.112]) g.tube([-3, -2, -1, 0, 1, 2, 3].map(i => [i * 0.048, y + (i % 2 ? 0.01 : -0.006), 0.002]), 0.0045, 5, col('#3f74b8')); }],
  imbondeiro: [varias(mancha(0, -0.042, 0.05, 0.075, '#8a5a3a'), mancha(0, -0.1, 0.085, 0.016, '#c49a5a')), g => { for (const [x, y] of [[-0.11, 0.075], [-0.055, 0.105], [0, 0.112], [0.055, 0.105], [0.11, 0.075]]) g.tube([[x * 0.22, 0.01, 0.001], [x * 0.6, 0.055, 0.002], [x, y, 0.002]], 0.0075, 6, col('#8a5a3a')); }, varias(...[[-0.115, 0.085], [-0.058, 0.118], [0.002, 0.124], [0.06, 0.117], [0.115, 0.084]].map(([x, y]) => mancha(x, y, 0.033, 0.019, '#4f8f3e', 0.002))), g => { for (const [x, y] of [[-0.09, 0.03], [-0.035, 0.045], [0.045, 0.04], [0.095, 0.03]]) { g.tube([[x, y + 0.045, 0.004], [x, y, 0.004]], 0.0018, 4, col('#5b4326')); g.sphere(x, y - 0.014, 0.004, 0.008, 0.016, 0.004, col('#d9a441'), null, 8, 6); } }],
};
export const PINCEL = g => { g.lathe(0, 0, [[0.001, 0], [0.011, 0.012], [0.012, 0.035], [0.011, 0.04]], 9, col('#3d2a1c')); g.lathe(0, 0, [[0.0125, 0.038], [0.013, 0.062], [0.008, 0.066]], 9, col('#a9b0b4')); g.lathe(0, 0, [[0.008, 0.064], [0.0095, 0.11], [0.006, 0.2], [0.001, 0.204]], 9, col('#c8391f')); };
export const LATA_T = cor => g => { g.lathe(0, 0, [[0.001, 0], [0.05, 0], [0.05, 0.1], [0.046, 0.1], [0.045, 0.082], [0.001, 0.082]], 16, col('#aeb4b6')); g.lathe(0, 0, [[0.0452, 0.084], [0.001, 0.0845]], 16, col(cor)); g.lathe(0, 0, [[0.0505, 0.025], [0.051, 0.07]], 16, col(cor)); };

// ---------- A manta, a alcofa e o saco ----------
const SAMAKAKA = ['#a3202a', '#14110d', '#f0c84a', '#f6f2e8'], padrao = (i, j) => SAMAKAKA[j % 4 === 3 ? (i % 2 ? 2 : 1) : (i + j) % 3 === 0 ? 3 : j % 2 ? 1 : 0];
export const MANTA_D = g => { for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) g.box(-0.15 + i * 0.05, k * 0.015, -0.11 + k * 0.002, -0.1 + i * 0.05, k * 0.015 + 0.014, 0.11, col(padrao(i, k + 2)), null, true); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) g.box(-0.148 + i * 0.05, 0.0445, -0.104 + j * 0.053, -0.102 + i * 0.05, 0.047, -0.055 + j * 0.053, col(padrao(i, j))); };
// A manta por cima do embrulho, dos pés (z = ZP) até ao peito. Nasce encolhida nos pés: quem tapa é que a puxa
const ZP = 0.345, ZC = -0.05;
export const MANTA = g => {
  const N = 14, M = 10, pt = (i, j) => { const u = i / N * 2 - 1, z = lerp(ZC, ZP, j / M), r = sqrt(max(0, 1 - ((z - 0.09) / 0.262) ** 2)), a = (1 - (u + 1) / 2) * PI, s = abs(u) > 0.86 ? (abs(u) - 0.86) / 0.14 : 0; return [cos(a) * (0.132 * r + 0.012) + (u < 0 ? -1 : 1) * s * 0.055, max(0.008, 0.09 * r + 0.122 * r * sin(a) - 0.055 * (1 - sin(a)) * r), z]; };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j); X1.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); Y1.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]); Z1.crossVectors(X1, Y1).normalize(); g.quad(a, b, c, d, [Z1.x, Z1.y, Z1.z], UV, col(padrao(i, j))); }
};
// Cesto com asas, a boca virada para cima e a cabeça para −z. O fundo da criança fica a ALT_A
export const ALT_A = 0.07;
export const ALCOFA = g => {
  const c = '#c49a5a', W = 0.19, D2 = 0.36, H = 0.2, N = 22, q = (i, k) => { const a = i / N * 2 * PI; return [cos(a) * W * k, 0, sin(a) * D2 * k]; }; for (let j = 0; j < 7; j++) { const y = j * H / 7, k = 0.86 + j * 0.02, L = []; for (let i = 0; i <= N; i++) { const p = q(i, k); L.push([p[0], y + 0.016, p[2]]); } g.tube(L, 0.0165, 6, shade(c, j % 2 ? 1.05 : 0.88)); }
  for (const s of [-1, 1]) g.tube([[s * W * 0.97, H - 0.01, -0.12], [s * (W + 0.015), H + 0.1, -0.07], [s * (W + 0.02), H + 0.13, 0], [s * (W + 0.015), H + 0.1, 0.07], [s * W * 0.97, H - 0.01, 0.12]], 0.011, 7, shade(c, 0.8)); g.sphere(0, 0.045, 0, W * 0.84, 0.028, D2 * 0.84, col('#f6f2e8'), null, 20, 8); { const L = []; for (let i = 0; i <= N; i++) { const p = q(i, 0.985); L.push([p[0], H + 0.002, p[2]]); } g.tube(L, 0.021, 7, col('#f6f2e8')); } g.sphere(0, 0.075, -0.22, 0.11, 0.022, 0.07, col('#ffffff'), null, 12, 7);
};
export const BOLSA = g => { const c = '#3d7a8c'; g.box(-0.2, 0.01, -0.085, 0.2, 0.24, 0.085, col(c), null, true); g.sphere(0, 0.24, 0, 0.198, 0.045, 0.084, shade(c, 0.86), null, 14, 7); g.box(-0.13, 0.05, 0.085, 0.13, 0.17, 0.103, shade(c, 1.14), null, true); g.tube([[-0.12, 0.235, 0], [-0.1, 0.34, 0], [0, 0.372, 0], [0.1, 0.34, 0], [0.12, 0.235, 0]], 0.011, 7, shade(c, 0.6)); g.lathe(0.222, 0.01, [[0.001, 0.05], [0.026, 0.05], [0.026, 0.15], [0.016, 0.165], [0.014, 0.19], [0.001, 0.195]], 12, col('#f4f1e8')); for (const [x, e] of [[-0.06, '#f2c230'], [0, '#c8391f'], [0.06, '#f6f2e8']]) g.sphere(x, 0.11, 0.104, 0.017, 0.017, 0.004, col(e), null, 9, 6); };
export const PAPEL = g => { g.box(-0.105, 0, -0.148, 0.105, 0.0016, 0.148, col('#f4f0e6'), null, true); g.box(-0.07, 0.0017, -0.125, 0.07, 0.0022, -0.108, col('#1f7a4a')); for (let i = 0; i < 7; i++) g.box(-0.08, 0.0017, -0.085 + i * 0.022, i % 3 === 2 ? 0.02 : 0.08, 0.0021, -0.079 + i * 0.022, col('#a7a396')); g.box(-0.05, 0.0017, 0.112, 0.08, 0.0021, 0.114, col('#3a3a38')); };

// ---------- Ao colo ----------
// A criança deitada num braço, com a cabeça para o lado «lado» (1: o esquerdo de quem pega). Anda com quem anda e respira com quem respira
export class Colo {
  constructor(o, { lado = 1 } = {}) { this.o = o; this.lado = lado; this.t = 0; this.w = 1; this.olha = 1; this.p = V(); this.q = new THREE.Quaternion(); }
  // Onde ela fica, ao peito de b: escreve em p e q, sem mexer em nada
  onde(b) {
    eixos(b); const s = this.lado, e = b.root.scale.x, r = sin(this.t * 1.55); ombros(b, this.p).addScaledVector(F, 0.235 * e).addScaledVector(L, 0.02 * s).addScaledVector(CIMA, -0.255 * e + 0.005 * r); Z1.copy(L).multiplyScalar(-s).addScaledVector(CIMA, -0.24 + 0.02 * r).addScaledVector(F, 0.1).normalize(); Y1.copy(CIMA).addScaledVector(F, -0.55); X1.crossVectors(Y1, Z1).normalize(); Y1.crossVectors(Z1, X1); this.q.setFromRotationMatrix(M4.makeBasis(X1, Y1, Z1)); this.p.addScaledVector(Y1, -0.09).addScaledVector(Z1, -0.05); return this;
  }
  // As mãos seguem a criança. k: 1 aninhada no braço, 0 com as duas palmas por baixo
  maos(b, w, k = 1) {
    const { o, lado: s } = this; eixos(b); Z1.set(0, 0, 1).applyQuaternion(o.quaternion); Y1.set(0, 1, 0).applyQuaternion(o.quaternion); C.copy(o.position).addScaledVector(Y1, 0.085).addScaledVector(Z1, 0.05); const h = 1 - k;
    A.copy(C).addScaledVector(Z1, 0.12 * k).addScaledVector(F, 0.09 * k).addScaledVector(L, s * 0.12 * h).addScaledVector(CIMA, -0.035 * k - 0.095 * h); P.copy(F).multiplyScalar(-k).addScaledVector(CIMA, 0.4 * k + h); D.copy(L).multiplyScalar(-s * k).addScaledVector(F, 0.1 * k + h).addScaledVector(BAIXO, 0.1 * k); const um = s > 0 ? 'E' : 'D', dois = s > 0 ? 'D' : 'E'; aoAlcance(b, um, A); mao(b, um, A, w, P, D, 0.3, true);
    B.copy(C).addScaledVector(Z1, 0.1 * k).addScaledVector(L, -s * 0.12 * h).addScaledVector(CIMA, -0.1); P.copy(CIMA).addScaledVector(F, -0.15); D.copy(L).multiplyScalar(s * k * 0.8).addScaledVector(F, 0.5 * k + h); aoAlcance(b, dois, B); mao(b, dois, B, w, P, D, 0.35, true);
  }
  cara(b, k = 1) { const w = this.olha * k; b.bones[4].rotateX(0.3 * w); b.bones[4].rotateY(0.3 * this.lado * w); }
  poe() { const { o } = this; o.position.copy(this.p); o.quaternion.copy(this.q); }
  passo(b, dt = 0) { this.t += dt; this.cara(b); this.onde(b).poe(); this.maos(b, this.w); }
  // Fica ao colo de quem joga (que passa a andar devagar) ou de outra pessoa
  liga(m, e) {
    const g = m.g, { o } = this; if (o.parent !== g.scene) g.scene.attach(o); o.visible = true; this.m = m; this.e = e; this.on = true; if (e) { let u = g.time; e.aposPose = b => { const d = min(0.1, max(0, g.time - u)); u = g.time; this.passo(b, d); }; } else { const p = m.p; p.peso = 0.5; p.colo = this.K ||= { K: {}, leva: false, quieto: false, pesado: true }; p.aposPose = (b, dt) => this.passo(b, dt || 0); } if (!this.f) { this.f = 1; m.noFim(() => this.larga()); } return this;
  }
  larga() { if (!this.on) return this; this.on = false; const { m, e } = this; if (e) { if (!e.gone) { e.aposPose = null; if (e._b) larga(e._b); } } else { const p = m.p; p.peso = 1; if (p.colo === this.K) p.colo = null; p.aposPose = null; larga(p.b); } return this; }
}
// De uns braços para outros, cara a cara. de: o colo de quem dá; devolve o de quem recebe. dou: é quem joga que dá, e a pessoa e que recebe
export async function passaBebe(m, e, de, { dou = false, seg = 3.8 } = {}) {
  const { p, g } = m, { o } = de, a = atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z), para = new Colo(o, { lado: -de.lado }); let t = 0; de.larga(); e.face = false; e.yaw = a + PI; para.t = de.t; if (o.parent !== g.scene) g.scene.attach(o);
  const u = () => smooth(1.1, seg - 1.0, t), junta = () => { if (!de.ok || !para.ok) return; const k = u(); o.position.lerpVectors(de.p, para.p, k); o.position.y += 0.035 * sin(PI * k); o.quaternion.slerpQuaternions(de.q, para.q, k); };
  const da = b => { const k = u(); inclina(b, 0.1 * sin(PI * min(1, k * 1.15))); de.cara(b, 1 - 0.4 * k); de.onde(b); de.ok = 1; junta(); de.maos(b, 1 - smooth(0.66, 0.95, k), 1 - smooth(0, 0.3, k)); }, recebe = b => { const k = u(); inclina(b, 0.1 * smooth(0.2, 1, t) * (1 - k)); para.cara(b, smooth(0.2, 1, t)); para.onde(b); para.ok = 1; junta(); para.maos(b, smooth(0.25, 1.1, t), smooth(0.72, 1, k)); };
  await guiado(m, async G => { G.cola(p.pos.x, p.pos.z, a, 0); G.yaw = a; e.aposPose = b => (dou ? recebe : da)(b); G.apos = (b, dt) => { t += dt; de.t += dt; para.t += dt; (dou ? da : recebe)(b); }; await m.espera(() => t >= seg); }); e.aposPose = null; if (e._b) larga(e._b); return para.liga(m, dou ? e : undefined);
}
// Deita a criança no sítio «alvo» (um Object3D do berço, da alcofa), ou tira-a de lá: dobra os joelhos, chega-se e só larga quando ela assenta
export class Deita {
  constructor(colo, alvo, { seg = 3.4, baixo = 0.85, dobra = 0.5, tira = false, arco = 0.1, ao } = {}) { Object.assign(this, { colo, alvo, seg, baixo, dobra, tira, arco, ao }); this.t = 0; this.P = V(); this.Q = new THREE.Quaternion(); colo.larga(); }
  passo(b, dt) {
    if (this.feito) return; const { colo, alvo, tira } = this, { o } = colo, v = clamp((this.t += dt) / this.seg, 0, 1), k = tira ? 1 - smooth(0.42, 0.88, v) : smooth(0.1, 0.6, v), d = tira ? smooth(0, 0.36, v) * (1 - smooth(0.48, 0.92, v)) : smooth(0.04, 0.54, v) * (1 - smooth(0.72, 1, v)); if (!this.s) { this.s = 1; colo.m?.g.scene.attach(o); } noCorpo(b, POSE.mexe, d * this.baixo, 0, 0.3); inclina(b, this.dobra * d); colo.cara(b, 1); colo.t += dt; alvo.updateWorldMatrix(true, false); alvo.matrixWorld.decompose(this.P, this.Q, T); colo.onde(b);
    o.position.lerpVectors(colo.p, this.P, k); o.position.y += this.arco * sin(PI * k); o.quaternion.slerpQuaternions(colo.q, this.Q, k); colo.maos(b, tira ? smooth(0.06, 0.38, v) : 1 - smooth(0.68, 0.94, v), tira ? smooth(0.62, 1, v) : 1 - smooth(0.04, 0.3, v)); if (!tira && k >= 1 && !this.ja) { this.ja = 1; this.ao?.(); }
    if (v >= 1) { this.feito = true; if (tira) { colo.onde(b).poe(); this.ao?.(); } else { alvo.add(o); o.position.set(0, 0, 0); o.quaternion.identity(); larga(b); } }
  }
}

// ---------- Pôr no lugar ----------
// Leva com as duas mãos uma coisa de onde está até um sítio. pega: onde se lhe pega, em metros dela; q: como fica virada; porcima: sobe primeiro e só desce
// quando já está por cima do sítio (para passar por cima do lado do berço)
export class Poisa {
  constructor(o, ate, { q, yaw = 0, pega = V(), larg = 0.17, seg = 2.4, alto = 0.06, porcima = 0, baixo = 0.5, dobra = 0.28, aoLargar } = {}) { Object.assign(this, { o, ate, pega, larg, seg, alto, porcima, baixo, dobra, aoLargar }); this.p0 = o.position.clone(); this.q0 = o.quaternion.clone(); this.q1 = q ? q.clone() : new THREE.Quaternion().setFromAxisAngle(CIMA, yaw); this.t = 0; }
  passo(b, dt) {
    if (this.feito) return; const { o, ate, p0, seg, porcima: h } = this, t = this.t += dt, w = smooth(0, 0.45, t) * (1 - smooth(seg - 0.4, seg, t)), u = clamp((t - 0.5) / (seg - 1.05), 0, 1), k = smooth(0, h ? 0.66 : 1, u); eixos(b); noCorpo(b, POSE.mexe, this.baixo * smooth(0, 1, h ? max(0, u * 2 - 1) : u) * (1 - smooth(seg - 0.5, seg, t)), 0, 0.3); inclina(b, this.dobra * w); b.bones[4].rotateX(0.16 * w);
    o.position.lerpVectors(p0, ate, k); if (h) o.position.y = lerp(lerp(p0.y, max(p0.y, ate.y + h), smooth(0, 0.45, u)), ate.y, smooth(0.62, 1, u)); else o.position.y += this.alto * sin(PI * k); o.quaternion.slerpQuaternions(this.q0, this.q1, k); C.copy(this.pega).applyQuaternion(o.quaternion).add(o.position);
    for (const s of [1, -1]) { A.copy(C).addScaledVector(L, s * this.larg); aoAlcance(b, s > 0 ? 'E' : 'D', A); mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(L).multiplyScalar(-s).addScaledVector(CIMA, 0.35), D.copy(F).addScaledVector(CIMA, 0.1), 0.35, true); } if (u >= 1 && !this.ja) { this.ja = 1; this.aoLargar?.(); } if (t >= seg) { this.feito = true; larga(b); }
  }
}

// ---------- O berço de pé ----------
// Balança nas meias-luas sem escorregar. toca(f): um empurrão; deita: onde a criança fica
export class Berco {
  constructor(m, c, yaw = 0) {
    this.m = m; this.c = c.clone(); this.yaw = yaw; this.a = this.v = 0; const G = this.g = new THREE.Group(); G.rotation.order = 'YXZ'; m.g.scene.add(G); this.deita = new THREE.Object3D(); this.deita.position.set(0, 0.35, -0.03); G.add(this.deita); this.passo(0); let on = true; this.fim = () => { if (!on) return; on = false; for (const o of [...G.children]) if (o.isMesh) m.tiraCoisa(o); G.removeFromParent(); }; m.noFim(this.fim); m.junto(m.espera(dt => { if (on) this.passo(dt || 0); return !on; }));
  }
  poe(f, x = 0, y = 0, z = 0) { const o = typeof f === 'function' ? this.m.coisa(f, 0, 0, 0) : f; this.g.add(o); o.position.set(x, y, z); o.rotation.set(0, 0, 0); return o; }
  toca(f = 0.5) { this.v += f; }
  passo(dt) { const n = max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.a * 9 - this.v * (this.duro ?? 0.42)) * h; this.a = clamp(this.a + this.v * h, -0.24, 0.24); } this.g.position.copy(this.c); this.g.position.y += RAIO_B * (1 - cos(this.a)); this.g.rotation.set(0, this.yaw, this.a); if (this.mobil) { this.mobil.rotation.y += dt * (0.25 + abs(this.v) * 0.8); this.mobil.rotation.z = -this.a * 0.8; } }
  em(x, y, z, o = V()) { return this.g.localToWorld(o.set(x, y, z)); }
}
// A mão no berço, a embalar: vai com ele até fim = true
export class Embala {
  constructor(k, { x = -0.25, z = 0.05, lado = 'D', baixo = 0.55, dobra = 0.28 } = {}) { Object.assign(this, { k, x, z, lado, baixo, dobra }); this.t = this.s = 0; }
  passo(b, dt) { if (this.feito) return; this.t += dt; if (this.fim) this.s = min(1, this.s + dt / 0.5); const w = smooth(0, 0.6, this.t) * (1 - this.s); eixos(b); noCorpo(b, POSE.mexe, w * this.baixo, 0, 0.3); inclina(b, this.dobra * w); b.bones[4].rotateX(0.22 * w); this.k.em(this.x, 0.625, this.z, A); aoAlcance(b, this.lado, A); mao(b, this.lado, A, w, P.copy(BAIXO).addScaledVector(F, 0.2), D.copy(F).addScaledVector(BAIXO, 0.35), 0.3, true); if (this.s >= 1) { this.feito = true; larga(b); } }
}
// Segura uma coisa de pé, com as duas mãos em cima dela, até fim = true. c: o meio da borda; larg: meia distância entre as mãos
export class Ampara {
  constructor(c, { larg = 0.17, baixo = 0.7, dobra = 0.25 } = {}) { Object.assign(this, { c, larg, baixo, dobra }); this.t = this.s = 0; }
  passo(b, dt) { if (this.feito) return; this.t += dt; if (this.fim) this.s = min(1, this.s + dt / 0.5); const w = smooth(0, 0.6, this.t) * (1 - this.s); eixos(b); noCorpo(b, POSE.mexe, w * this.baixo, 0, 0.3); inclina(b, this.dobra * w); for (const s of [1, -1]) { A.copy(this.c).addScaledVector(L, s * this.larg); aoAlcance(b, s > 0 ? 'E' : 'D', A); mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(BAIXO).addScaledVector(F, 0.3), D.copy(F).addScaledVector(BAIXO, 0.3), 0.3, true); } if (this.s >= 1) { this.feito = true; larga(b); } }
}
// Puxa a manta dos pés até ao peito. o: a malha de MANTA, no sítio da criança
export class Tapa {
  constructor(o, { seg = 2.8, baixo = 0.8, dobra = 0.5, ao } = {}) { Object.assign(this, { o, seg, baixo, dobra, ao }); this.t = 0; const p = o.geometry.attributes.position; this.b = Float32Array.from(p.array); this.poe(0); }
  poe(k) { this.k = k; const p = this.o.geometry.attributes.position, a = p.array, b = this.b, e = max(0.03, k); for (let i = 0; i < a.length; i += 3) { a[i + 1] = b[i + 1] + 0.05 * (1 - k) * (0.4 + 0.6 * abs(sin(b[i + 2] * 40))); a[i + 2] = ZP - (ZP - b[i + 2]) * e; } p.needsUpdate = true; if (k >= 1) this.o.geometry.computeBoundingSphere(); }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, S = this.seg, w = smooth(0, 0.6, t) * (1 - smooth(S - 0.5, S, t)), k = smooth(0.6, S - 0.7, t); eixos(b); noCorpo(b, POSE.mexe, w * this.baixo, 0, 0.3); inclina(b, this.dobra * w); b.bones[4].rotateX(0.2 * w); this.o.visible = t > 0.35; this.poe(k); this.o.updateWorldMatrix(true, false); for (const s of [1, -1]) { A.set(0, 0.2, ZP - (ZP - ZC) * max(0.03, k)).applyMatrix4(this.o.matrixWorld).addScaledVector(L, s * 0.1); aoAlcance(b, s > 0 ? 'E' : 'D', A); mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(BAIXO).addScaledVector(L, -s * 0.3), D.copy(F).addScaledVector(BAIXO, 0.45), 0.25, true); } if (k >= 1 && !this.ja) { this.ja = 1; this.ao?.(); } if (t >= S) { this.feito = true; larga(b); }
  }
}
// Pinta à roda de um ponto, com o pincel na mão direita. cada(i): acabou a demão i (são quatro)
export class Pinta {
  constructor(o, c, u, v, n, { seg = 5, raio = 0.085, baixo = 0.85, dobra = 0.4, cada } = {}) { Object.assign(this, { o, seg, raio, baixo, dobra, cada }); this.c = c.clone(); this.u = u.clone(); this.v = v.clone(); this.n = n.clone(); this.t = 0; this.k = 0; }
  passo(b, dt) {
    if (this.feito) return; const { o, n, seg } = this, t = this.t += dt, w = smooth(0, 0.5, t) * (1 - smooth(seg - 0.5, seg, t)), q = clamp((t - 0.6) / (seg - 1.3), 0, 1), f = t * 5.2, r = this.raio * (0.3 + 0.7 * abs(sin(q * PI * 2))); eixos(b); noCorpo(b, POSE.mexe, w * this.baixo, 0, 0.3); inclina(b, this.dobra * w); b.bones[4].rotateX(0.2 * w); A.copy(this.c).addScaledVector(this.u, cos(f) * r).addScaledVector(this.v, sin(f) * r * 0.8).addScaledVector(n, 0.004 + 0.2 * (1 - w)); Y1.copy(n).multiplyScalar(0.8).addScaledVector(F, -0.35).addScaledVector(L, -0.3).normalize(); o.visible = w > 0.15; o.position.copy(A); o.quaternion.setFromUnitVectors(CIMA, Y1);
    A.addScaledVector(Y1, 0.125); aoAlcance(b, 'D', A); mao(b, 'D', A, w, P.copy(L).addScaledVector(BAIXO, 0.5), D.copy(F).addScaledVector(BAIXO, 0.55), 0.25, true); b.fecha?.(w > 0.5 ? 2 : 0); const i = Math.floor(q * 3.999); while (this.k <= i && q > 0.1) this.cada?.(this.k++); if (t >= seg) { while (this.k < 4) this.cada?.(this.k++); this.feito = true; o.visible = false; larga(b); }
  }
}

// ---------- O pano velho ----------
// Um lençol por cima de uma coisa arrumada (meias medidas W, H, D; aberto por baixo). Quem o puxa fica à frente, em +z
const PW = 0.56, PH = 0.74, PD = 0.27;
export const PANO_VELHO = g => { const N = 16, M = 24, T0 = 2 * PH + 2 * PD, c = '#a89a80', pt = (i, j) => { const x = -PW + i / N * 2 * PW, v = j / M * T0; return v < PH ? [x, v, PD] : v < PH + 2 * PD ? [x, PH, PD - (v - PH)] : [x, PH - (v - PH - 2 * PD), -PD]; }; for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = pt(i, j), b = pt(i + 1, j), d = pt(i + 1, j + 1), e = pt(i, j + 1), v = j / M * T0, n = v < PH ? [0, 0, 1] : v < PH + 2 * PD ? [0, 1, 0] : [0, 0, -1]; g.quad(a, b, d, e, n, UV, shade(c, 0.9 + ((i * 7 + j * 5) % 6) * 0.03 + (i % 5 === 2 ? -0.1 : 0))); } };
export class Destapa {
  constructor(o, { seg = 3.4, ao } = {}) { this.o = o; this.seg = seg; this.ao = ao; this.t = 0; const a = o.geometry.attributes.position.array, n = a.length / 3; this.b = Float32Array.from(a); this.v = new Float32Array(n); for (let i = 0; i < n; i++) { const y = a[i * 3 + 1], z = a[i * 3 + 2]; this.v[i] = z > PD - 0.001 && y < PH - 0.001 ? y : y > PH - 0.001 ? PH + PD - z : PH + 2 * PD + PH - y; } this.poe(0, 0); }
  // s: quanto já escorregou para cá; q: quanto já caiu no chão
  poe(s, q) {
    const p = this.o.geometry.attributes.position, a = p.array, b = this.b, hy = this.hy = PH + 0.3 * smooth(0, 0.5, s), hz = this.hz = PD + 0.05 + 0.4 * s, T1 = PH + 2 * PD; for (let i = 0; i < this.v.length; i++) { const v = this.v[i], x = b[i * 3], y0 = b[i * 3 + 1], z0 = b[i * 3 + 2], e = smooth(0, 0.32, s * (T1 + 0.35) - max(0, v - PH)) * (v < PH ? smooth(0, 0.25, s) : 1), l = abs(v - PH), o = sin(x * 15 + v * 7); let X = x * (1 - 0.18 * e), Y = y0 + 0.006 * sin(x * 23 + v * 9), Z = z0 + 0.014 * o * (y0 < PH - 0.02 ? 1 : 0.2); Y = lerp(Y, max(0.02, hy - l * 0.62), e); Z = lerp(Z, hz + (v > PH ? -0.04 : 0.03) + 0.03 * o, e); if (q > 0) { X = lerp(X, x * 0.62 - 0.05, q); Y = lerp(Y, 0.02 + 0.07 * (0.5 + 0.5 * sin(x * 21 + v * 13)) * (1 - abs(x) / PW * 0.7), q); Z = lerp(Z, hz + 0.12 * sin(v * 8 + x * 5), q); } a[i * 3] = X; a[i * 3 + 1] = Y; a[i * 3 + 2] = Z; } p.needsUpdate = true; this.o.geometry.computeVertexNormals(); this.o.geometry.computeBoundingSphere();
  }
  passo(b, dt) {
    if (this.feito) return; const t = this.t += dt, S = this.seg, w = smooth(0, 0.5, t) * (1 - smooth(S - 1.0, S - 0.55, t)), s = smooth(0.6, S - 1.3, t), q = smooth(S - 1.0, S - 0.35, t); eixos(b); inclina(b, 0.3 * w * (1 - 0.7 * s)); this.poe(s, q); if (s > 0.35 && !this.ja) { this.ja = 1; this.ao?.(); } this.o.updateWorldMatrix(true, false); for (const l of [1, -1]) { A.set(0, this.hy, this.hz).applyMatrix4(this.o.matrixWorld).addScaledVector(L, l * 0.3); aoAlcance(b, l > 0 ? 'E' : 'D', A); mao(b, l > 0 ? 'E' : 'D', A, w, P.copy(BAIXO).addScaledVector(L, -l * 0.3), D.copy(F).addScaledVector(CIMA, 0.1), 0.25, true); } b.fecha?.(w > 0.6 ? 3 : 0); if (t >= S) { this.feito = true; larga(b); }
  }
}
// Malha solta com várias peças, para o que se monta sem passar por m.coisa
export const malha = (m, f, mat) => { const g = new GB(); f(g); return new THREE.Mesh(g.build(), mat || m.g.M.prop); };
export { V, CIMA, BAIXO, damp, hypot };
