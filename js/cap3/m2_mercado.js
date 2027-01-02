// Peças da banca em «O primeiro kumbu»: o que se compra no mercado, a mesa que se abre, o pano, o letreiro do preço, e a mão que vende: tira da mesa,
// estende, e a outra mão recebe. Os gestos contam o tempo cá fora (passo), porque quem compra pode estar longe da vista e sem corpo.
import * as THREE from 'three';
import { col, shade } from '../geo.js';
import { em } from '../gente/moveis.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { lerp, smooth } from '../util.js';
import { GRADE } from './m2_comum.js';
const { sin, cos, PI, min, max, atan2 } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), A = V(), B = V(), C = V(), P = V(), D = V(), F = V(), L = V();
const eixos = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };

// ---------- A mercadoria ----------
const VIDRO = ['#d9701c', '#b3261a', '#5f9a3a'], CASCA = ['#dd931f', '#c7a02a', '#b9562b', '#8d9a33'], PANO = ['#b3261a', '#1f4a86', '#1f6f54', '#d9a522'];
const GARRAFA = (g, i) => { const c = VIDRO[i % 3]; g.lathe(0, 0, [[0.001, 0], [0.03, 0.001], [0.032, 0.01], [0.032, 0.128], [0.024, 0.155], [0.0125, 0.185], [0.0125, 0.218]], 10, col(c)); g.lathe(0, 0, [[0.0327, 0.055], [0.0327, 0.105]], 10, col('#f1ead8')); g.lathe(0, 0, [[0.016, 0.216], [0.0165, 0.231], [0.001, 0.234]], 9, col('#d8c35a')); };
const MANGA = (g, i) => { g.sphere(0, 0.037, 0, 0.054, 0.037, 0.039, col(CASCA[i % 4]), null, 9, 7); g.sphere(0.018, 0.044, 0.006, 0.037, 0.031, 0.033, shade(CASCA[(i + 2) % 4], 1.05), null, 8, 6); g.box(-0.058, 0.04, -0.003, -0.05, 0.05, 0.003, col('#4b3a1e'), null, true); };
const BONE = (g, i) => { const c = col(PANO[i % 4]), e = shade(PANO[i % 4], 0.72); g.lathe(0, 0, [[0.087, 0], [0.088, 0.03], [0.078, 0.072], [0.048, 0.1], [0.012, 0.109], [0.001, 0.109]], 14, c); g.sphere(0, 0.109, 0, 0.011, 0.007, 0.011, e, null, 7, 5); for (let k = -3; k < 3; k++) { const a = k * 0.27, b = a + 0.27, p = (w, r) => [sin(w) * r, 0.016 - (r > 0.1 ? 0.012 : 0), cos(w) * r], q = (w, r) => { const v = p(w, r); v[1] -= 0.006; return v; }, R = 0.166 - Math.abs(k + 0.5) * 0.012; g.quad(p(a, 0.082), p(a, R), p(b, R), p(b, 0.082), [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], e); g.quad(q(b, 0.082), q(b, R), q(a, R), q(a, 0.082), [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], shade(PANO[i % 4], 0.5)); g.quad(q(a, R), q(b, R), p(b, R), p(a, R), [sin(a), 0, cos(a)], [[0, 0], [1, 0], [1, 1], [0, 1]], e); } };
// pe: a que altura a mão lhe pega; raio: quanto o meio fica afastado da palma. P: preços (barato, justo, caro); base: o que dá num dia bom
export const MERC = {
  gasosa: { f: GARRAFA, cor: '#c8452f', pe: 0.085, raio: 0.045, P: [150, 250, 400], base: 2500, um: 'uma gasosa', uma: 'Uma gasosa', nome: 'GASOSA' },
  manga: { f: MANGA, cor: '#d9a522', pe: 0.036, raio: 0.055, P: [100, 200, 350], base: 2250, um: 'uma manga', uma: 'Uma manga', nome: 'MANGA' },
  bone: { f: BONE, cor: '#2f7f86', pe: 0.03, raio: 0.088, P: [300, 500, 800], base: 2000, um: 'um boné', uma: 'Um boné', nome: 'BONÉ' },
};
export const UM = (t, i = 0) => g => MERC[t].f(g, i);
// Três em fila, para arrumar de uma vez. Ao longo de x
export const PASSO = { gasosa: 0.1, manga: 0.125, bone: 0.19 };
export const TRES = (t, i = 0) => g => { for (let k = 0; k < 3; k++) em(g, (k - 1) * PASSO[t], 0, 0, () => MERC[t].f(g, i + k)); };
// Uma grade com n coisas dentro, das 15 que leva
export const CHEIA = (t, n = 15) => g => {
  GRADE(MERC[t].cor)(g); if (t === 'gasosa') { for (let k = 0; k < n; k++) em(g, -0.19 + (k % 5) * 0.095, -0.105 + Math.floor(k / 5) * 0.105, 0, () => GARRAFA(g, Math.floor(k / 5)), 0.013); } else if (t === 'manga') { for (let k = 0; k < n * 1.6; k++) { const c = Math.floor(k / 12), i = k % 12; em(g, -0.18 + (i % 4) * 0.12 + (c % 2) * 0.03, -0.11 + Math.floor(i / 4) * 0.11, k * 1.9, () => MANGA(g, k), 0.02 + (n > 10 ? 0.1 : 0.03) + c * 0.062); } } else for (let k = 0; k < n; k++) { const i = k % 2, c = Math.floor(k / 2); em(g, -0.13 + i * 0.25, -0.02, i ? 0.1 : -0.1, () => BONE(g, i * 2 + c), 0.02 + c * 0.024); }
};
export const NOTA = (i = 0) => g => { const c = ['#8fae7a', '#b98a6a', '#8a97b8'][i % 3]; g.box(-0.074, 0, -0.033, 0.074, 0.0024, 0.033, col(c), null, true); g.box(-0.056, 0.0025, -0.022, -0.02, 0.003, 0.022, shade(c, 0.7)); g.box(0.02, 0.0025, -0.008, 0.062, 0.003, 0.008, shade(c, 1.25)); };
export const LICENCA = g => { g.box(-0.14, 0, -0.1, 0.14, 0.002, 0.1, col('#efe8d4'), null, true); g.box(-0.125, 0.0021, -0.088, 0.125, 0.0026, -0.066, col('#2b5f8a')); for (let i = 0; i < 5; i++) g.box(-0.12, 0.0021, -0.045 + i * 0.024, i === 4 ? 0.02 : 0.11, 0.0025, -0.037 + i * 0.024, col('#8d8a80')); g.lathe(0.085, 0.062, [[0.026, 0.0021], [0.024, 0.0027], [0.001, 0.0027]], 14, col('#a33a2a')); };

// ---------- A mesa ----------
// Fechada vai ao alto, com as pernas dobradas nas costas; aberta tem o tampo a ALTURA
export const ALTURA = 0.74, TX = 0.65, TZ = 0.27;
const TAMPO = g => { const c = col('#8fa7a0'); g.box(-TX, -0.026, -TZ, TX, 0, TZ, c, null, true); g.box(-TX - 0.006, -0.032, -TZ - 0.006, TX + 0.006, -0.006, -TZ, shade('#8fa7a0', 0.62), null, true); g.box(-TX - 0.006, -0.032, TZ, TX + 0.006, -0.006, TZ + 0.006, shade('#8fa7a0', 0.62), null, true); };
const PERNA = d => g => { const c = [0.42, 0.43, 0.45], h = ALTURA - 0.03; for (const s of [-1, 1]) g.tube([[0, 0, s * d], [0, -h, s * (d + 0.01)]], 0.013, 6, c); g.tube([[0, -h + 0.1, -d], [0, -h + 0.1, d]], 0.01, 5, c); };
export const FECHADA = g => { g.m = new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, TZ + 0.006, 0); TAMPO(g); const b = g.m; for (const s of [-1, 1]) { g.m = b.clone().multiply(new THREE.Matrix4().makeRotationZ(-s * PI / 2).setPosition(s * 0.5, -0.045 - (s > 0 ? 0.028 : 0), 0)); PERNA(s > 0 ? 0.2 : 0.17)(g); } g.m = null; };
// A mesa às peças, para se abrir: u de 0 (ao alto) a 1 (de pé nas quatro pernas)
export class Mesa {
  constructor(m, x, y, z, yaw) { this.y = y; this.o = m.coisa(TAMPO, x, y, z, { yaw }); this.o.rotation.order = 'YXZ'; this.p = [-1, 1].map(s => { const k = m.coisa(PERNA(s > 0 ? 0.2 : 0.17), 0, 0, 0); this.o.add(k); k.position.set(s * 0.5, -0.03, 0); k.s = s; return k; }); this.poe(0); }
  poe(u) { const a = smooth(0.3, 1, u), q = smooth(0, 0.62, u); this.o.rotation.x = PI / 2 * (1 - a); this.o.position.y = this.y + lerp(TZ + 0.006, ALTURA, smooth(0, 0.85, u)); for (const k of this.p) k.rotation.z = -k.s * PI / 2 * (1 - q); }
  beira(s, v) { this.o.updateWorldMatrix(true, false); return this.o.localToWorld(v.set(s * 0.4, -0.012, -TZ)); }
}
// Levanta a borda de cá com as duas mãos: as pernas caem para o sítio e o tampo deita-se
export class AbreMesa {
  constructor(t, { seg = 3, som } = {}) { this.T = t; this.seg = seg; this.som = som; this.t = 0; }
  passo(b, dt) { if (this.feito) return; const t = this.t += dt, S = this.seg, w = smooth(0, 0.4, t) * (1 - smooth(S - 0.35, S, t)), u = smooth(0.45, S - 0.55, t); this.T.poe(u); eixos(b.root.rotation.y); inclina(b, lerp(0.62, 0.2, u) * w); for (const s of [1, -1]) { this.T.beira(s, A); mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(CIMA).multiplyScalar(u).addScaledVector(BAIXO, 1 - u).addScaledVector(F, 0.4), D.copy(F).addScaledVector(BAIXO, 0.35 * (1 - u)), 0.3, true); } for (const [i, k] of [0.35, 0.62, 0.97].entries()) if (u > k && !(this.n > i)) { this.n = i + 1; this.som?.(i); } if (t >= S) { this.feito = true; this.T.poe(1); for (const l of ['E', 'D']) maoLivre(b, l); } }
}
// O pano da banca: tapa o tampo e cai do lado de quem compra. Origem à borda de cá, z para fora
export const COMP = TZ * 2 + 0.02;
export const TOALHA = g => { const R = ['#d9a522', '#7a1f2b', '#1f6f54', '#d9a522', '#1f4a86', '#b3261a'], n = 12, w = (TX * 2 + 0.05) / n; for (let i = 0; i < n; i++) { const x = -TX - 0.025 + i * w, c = R[i % 6]; for (let j = 0; j < 7; j++) g.box(x, 0, j * COMP / 7, x + w, 0.004, (j + 1) * COMP / 7, shade(c, j % 2 ? 0.95 : 1.05), null, true); for (let j = 0; j < 3; j++) g.box(x, -0.12 * (j + 1), COMP, x + w, -0.12 * j + 0.002, COMP + 0.005, shade(c, (i % 2 ? 0.8 : 1) * (j === 2 ? 0.75 : 1)), null, true); } };
export const TROUXA = g => { for (const [i, c] of ['#d9a522', '#7a1f2b', '#1f6f54', '#1f4a86'].entries()) g.box(-0.17 + i * 0.004, i * 0.016, -0.12, 0.17 - i * 0.004, 0.015 + i * 0.016, 0.12, col(c), null, true); };
// O letreiro de cartão, com o preço escrito à mão
export function letreiro(m, nome, preco) {
  const o = m.coisa(g => g.box(-0.17, 0, -0.004, 0.17, 0.22, 0.004, col('#b98d55'), null, true), 0, -50, 0), c = document.createElement('canvas'); c.width = 340; c.height = 220; const k = c.getContext('2d'); k.fillStyle = '#c99f66'; k.fillRect(0, 0, 340, 220); k.strokeStyle = '#a97f48'; k.lineWidth = 2; for (let y = 14; y < 220; y += 15) { k.beginPath(); k.moveTo(0, y); k.lineTo(340, y); k.stroke(); } k.textAlign = 'center'; k.fillStyle = '#1d1a17'; k.save(); k.translate(170, 74); k.rotate(-0.03); k.font = '700 66px "Saira Condensed","Arial Narrow",sans-serif'; k.fillText(nome, 0, 0); k.restore(); k.fillStyle = '#a3201a'; k.save(); k.translate(170, 176); k.rotate(0.02); k.font = '800 92px "Saira Condensed","Arial Narrow",sans-serif'; k.fillText(`${preco} Kz`, 0, 0); k.restore();
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4; const M = m.g.M.quadro(T), q = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.21), M); q.position.set(0, 0.11, 0.0055); o.add(q); o.rotation.order = 'YXZ'; m.noFim(() => { q.geometry.dispose(); T.dispose(); M.dispose(); }); return o;
}

// ---------- De uma mão para a outra, por cima da banca ----------
// Onde a mão direita descansa, à frente do corpo: { l, f, h } em metros (l para a esquerda)
const PEITO = { l: -0.17, f: 0.3, h: 1.02 }, BOLSO = { l: -0.24, f: 0.06, h: 0.9 };
const ponto = (r, y, k, v) => { eixos(y); return v.set(r.x, r.y + k.h, r.z).addScaledVector(L, k.l).addScaledVector(F, k.f); };
// O meio da coisa em relação à palma: as que vão ao alto ficam ao lado da mão; o papel sai entre o polegar e o indicador
const folga = (y, K, v) => { eixos(y); return K.pe ? v.set(0, 0, 0).addScaledVector(L, K.raio).addScaledVector(F, 0.03) : v.set(0, 0.022, 0).addScaledVector(L, 0.025).addScaledVector(F, 0.085); };
const agarra = (b, a, w, y, K, abre) => { eixos(y); mao(b, 'D', a, w, P.copy(L).addScaledVector(BAIXO, K.pe ? 0 : 0.25), D.copy(F).addScaledVector(CIMA, 0.1), abre, true); };
// de, para: quem dá e quem recebe; null é quem joga. origem: a coisa está pousada e vai-se buscá-la. donde/onde: PEITO ou BOLSO. v: pressa
export class Troca {
  constructor(m, G, de, para, o, { origem = false, pe = 0, raio = 0.045, alto = 1.08, donde = 'bolso', onde = 'peito', v = 1 } = {}) {
    const T = this.T = {}; T.a = origem ? 0.6 : 0; T.b = T.a + 0.85; T.c = T.b + 0.3; T.d = T.c + 0.75; T.f = T.d + 0.3; Object.assign(this, { m, G, de, para, o, origem, pe, raio, v, t: 0, onde, donde: donde === 'peito' ? PEITO : BOLSO, vai: onde === 'peito' ? PEITO : BOLSO });
    const p = m.p, A0 = de ? de.pos : p.pos, B0 = para ? para.pos : p.pos, a = atan2(B0.x - A0.x, B0.z - A0.z); this.a = a; this.pa = A0; this.pb = B0; if (de) { de.face = false; de.yaw = a; } if (para) { para.face = false; para.yaw = a + PI; } this.M = V((A0.x + B0.x) / 2, (A0.y + B0.y) / 2 + alto, (A0.z + B0.z) / 2); this.p0 = o.position.clone(); this.q0 = o.quaternion.clone(); this.r = o.rotation.y; this.C = V(); this.R = V(); this.w = this.u = 0;
    o.visible = true; if (!origem && donde !== 'peito') o.rotation.set(0, pe ? a : a + PI / 2, 0); const da = b => this.da(b), rc = b => this.recebe(b); if (de) de.aposPose = da; else G.apos = da; if (para) para.aposPose = rc; else G.apos = rc; this.passo(0);
  }
  passo(dt) {
    const { T, M, C, R, o, a, pe } = this, t = this.t += dt * this.v, K = this; const O = B.set(0, pe, 0);
    /* a mão que dá */ folga(a, K, A); if (this.origem) { const c = D.copy(this.p0).add(O).sub(A); ponto(this.pa, a, PEITO, C).lerp(c, smooth(0, T.a - 0.08, t)); C.lerp(P.copy(M).sub(A), smooth(T.a, T.b, t)); C.y += sin(PI * smooth(T.a, T.b, t)) * 0.05; } else ponto(this.pa, a, this.donde, C).lerp(P.copy(M).sub(A), smooth(0, T.b, t)); this.w = smooth(0, this.origem ? 0.35 : this.donde === PEITO ? 0.01 : 0.3, t) * (1 - smooth(T.c, T.c + 0.5, t));
    if (t < T.a) { o.position.copy(this.p0); } else if (t < (T.b + T.c) / 2) { folga(a, K, A); o.position.copy(C).add(A).sub(O); } this.k = this.origem ? smooth(0, 0.45, t) * (1 - smooth(T.a + 0.1, T.b - 0.1, t)) : 0;
    /* a mão que recebe */ folga(a + PI, K, A); const M2 = V().copy(M).sub(A); ponto(this.pb, a + PI, PEITO, R).lerp(M2, smooth(T.b - 0.65, T.b, t)); if (t > T.c) R.copy(M2).lerp(ponto(this.pb, a + PI, this.vai, V()), smooth(T.c, T.d, t)); this.u = smooth(T.b - 0.65, T.b - 0.3, t) * (this.vai === BOLSO || !this.fica ? 1 - smooth(T.d, T.f, t) : 1);
    if (t >= (T.b + T.c) / 2) { folga(a + PI, K, A); o.position.copy(R).add(A).sub(O); if (!this.ja) { this.ja = 1; this.m.g.audio.ruido?.(pe ? 'o_toque' : 'o_papel', 0.35); } if (this.vai === BOLSO && t > T.d - 0.05) o.visible = false; }
    o.updateMatrixWorld(true); return this.feito = t >= T.f;
  }
  da(b) { this.de?.outra?.(b); const { T, t } = this; inclina(b, 0.06 * this.w + 0.3 * this.k); agarra(b, this.C, this.w, this.a, this, t < T.a - 0.1 ? 0.7 : lerp(0.15, 0.7, smooth(T.b + 0.05, T.c, t))); if (this.w > 0 && t < T.c) b.fecha?.(t > T.a ? 2 : 0); }
  recebe(b) { this.para?.outra?.(b); const { T, t } = this; inclina(b, 0.06 * this.u); agarra(b, this.R, this.u, this.a + PI, this, lerp(0.85, 0.15, smooth(T.b, T.c, t))); }
  solta() { for (const e of [this.de, this.para]) if (e) { e.aposPose = e.outra || null; if (e._b) maoLivre(e._b, 'D'); } else { this.G.apos = null; maoLivre(this.m.p.b, 'D'); } }
}
// Fica com a coisa na mão, à frente do corpo, mesmo a andar. Solta-se com a função devolvida. k: { l, f, h }; tomba: papel que se lê
export function naMao(m, e, o, { pe = 0, raio = 0.045, k = PEITO, tomba = 0, gira } = {}) {
  const K = { pe, raio }, h = V(), d = (gira ?? o.rotation.y) - e.yaw; let on = true, w = 1; o.rotation.order = 'YXZ'; const poe = () => { ponto(e.pos, e.yaw, k, h); folga(e.yaw, K, A); o.position.copy(h).add(A); o.position.y -= pe; o.rotation.set(tomba, e.yaw + d, 0); }; e.aposPose = b => { if (!on) return; agarra(b, h, w, e.yaw, K, 0.15); b.fecha?.(2); };
  m.junto(m.espera(() => { if (!on || e.gone) return true; poe(); return false; })); poe(); return () => { on = false; e.aposPose = e.outra || null; if (e._b) maoLivre(e._b, 'D'); };
}
// Passa a coisa da mão direita para a esquerda, e fica com ela aí, mesmo enquanto paga ou recebe o troco com a outra. ao: onde fica, se já lá houver uma
const LADO_E = { l: 0.19, f: 0.28, h: 0.98 };
export function outraMao(m, e, o, { pe = 0, raio = 0.045, ao = [0, 0] } = {}) {
  const K = { pe, raio }, h = V(), c = V(), p0 = o.position.clone(), d = o.rotation.y - e.yaw, antes = e.outra, S = 0.5; let on = true, t = 0; o.rotation.order = 'YXZ';
  /* o meio da coisa para a mão esquerda: o espelho da direita */ const meio = v => { eixos(e.yaw); return v.set(0, 0, 0).addScaledVector(L, -raio).addScaledVector(F, 0.03); };
  const poe = dt => { t += dt; ponto(e.pos, e.yaw, LADO_E, h); h.add(meio(A)).addScaledVector(F, ao[0]); h.y += ao[1] - pe; o.position.copy(h); if (t < S) o.position.lerp(B.copy(p0), 1 - smooth(0.12, S, t)); o.rotation.set(0, e.yaw + d, 0); };
  const f = b => { if (!on) return; antes?.(b); const w = smooth(0, 0.28, t); if (t < S) { folga(e.yaw, K, A); c.copy(o.position).sub(A); c.y += pe; agarra(b, c, 1 - smooth(0.3, S, t), e.yaw, K, 0.3); } if (antes) return; c.copy(o.position).sub(meio(A)); c.y += pe; mao(b, 'E', c, w, P.copy(L).multiplyScalar(-1), D.copy(F).addScaledVector(CIMA, 0.1), 0.15, true); b.fecha?.(t < S ? 3 : 1); };
  e.outra = f; e.aposPose = f; m.junto(m.espera(dt => { if (!on || e.gone) return true; poe(dt || 0); return false; })); poe(0);
  return () => { on = false; if (e.outra === f) e.outra = null; if (e.aposPose === f) e.aposPose = null; if (e._b) maoLivre(e._b, 'E'); };
}
