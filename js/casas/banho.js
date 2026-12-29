// O banho, do princípio ao fim e à vista: tirar a roupa (por baixo há sempre calções ou fato de banho), água, sabão, passar
// por água, toalha e vestir. Serve o balde e o chuveiro, dentro de casa ou num quintal. Quem chama diz onde fica cada coisa.
import * as THREE from 'three';
import { Guia } from '../gente/guia.js';
import { mao } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { balde } from '../gente/moveis.js';
import { GB, col } from '../geo.js';
import { CORES, CIMA, BAIXO, PES, escreve } from '../perfil/aspecto.js';
import { lookDe, temMalha } from '../people.js';
import { clamp, damp, lerp, smooth } from '../util.js';
import { leve } from '../ficheiros.js';

const { sin, cos, PI, hypot, atan2, random } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), F = V(), L = V(), A = V(), P = V(), D = V(), C = V(), ACIMA = V(0, 1, 0), ABAIXO = V(0, -1, 0), R = () => random() - 0.5;
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };
// Ponto à frente (f), à esquerda (e) e à altura (y) dos pés
const poe = (o, b, f, e, y) => { const r = b.root.position; return o.set(r.x + F.x * f + L.x * e, r.y + y, r.z + F.z * f + L.z * e); };
const cabeca = (b, o) => b.bones[4].localToWorld(o.set(0, 0.12, 0.02)), sobe = (a, z, t) => smooth(a, z, t), arco = (t, T, a = 0.28) => smooth(0, a, t) * (1 - smooth(T - a, T, t));
// Uma mão num ponto do mundo que pode estar longe: o braço vai até onde chega
const chega = (b, lado, q, w, p, d, abre = 0.6) => mao(b, lado, q, w, p, d, abre);

// Coisas pequenas, feitas à medida
const G0 = {}, geo = (id, f) => G0[id] ||= (() => { const b = new GB(); f(b); return b.build(); })();
export const COISA = {
  caneca: g => { g.lathe(0, 0, [[0.001, 0], [0.045, 0], [0.052, 0.1], [0.046, 0.1], [0.04, 0.012], [0.001, 0.012]], 11, col('#e6b32a')); g.tube([[0.05, 0.085, 0], [0.085, 0.07, 0], [0.085, 0.03, 0], [0.047, 0.02, 0]], 0.007, 5, col('#c99a1c')); },
  sabonete: g => g.sphere(0, 0, 0, 0.042, 0.02, 0.028, col('#8fc7b4'), null, 9, 6),
  toalha: g => { for (const [x, y, z, a, b, c] of [[0, 0, 0, 0.12, 0.05, 0.075], [0.06, -0.05, 0.01, 0.07, 0.075, 0.05], [-0.06, -0.06, 0, 0.065, 0.085, 0.045], [0.01, -0.12, 0.01, 0.06, 0.08, 0.035]]) g.sphere(x, y, z, a, b, c, col('#e9e3d3'), null, 9, 6); g.cbox(0.005, -0.185, 0.012, 0.09, 0.018, 0.03, col('#2f7f86')); },
  dobrada: g => { g.cbox(0, 0, 0, 0.3, 0.05, 0.22, col('#e9e3d3')); g.cbox(0, 0.012, 0.1115, 0.302, 0.012, 0.002, col('#2f7f86')); g.cbox(0, 0.05, 0, 0.29, 0.035, 0.21, col('#ddd6c4')); },
};
export const malha = (g, id, f) => { const m = new THREE.Mesh(geo(id, f || COISA[id]), g.M.prop); m.receiveShadow = true; return m; };
// Peça de roupa: dobrada no banco, ou pendurada das mãos, com pregas, e sempre a cair a direito
const roupa = (g, cor, tipo) => malha(g, `r${tipo}${cor}`, k => { const c = col(cor), e = c.map(v => v * 0.78); if (tipo === 'd') { k.cbox(0, 0, 0, 0.27, 0.045, 0.2, c); k.cbox(0, 0.012, 0.101, 0.272, 0.012, 0.002, e); } else if (tipo === 'cima') { for (let i = 0; i < 8; i++) k.cbox(-0.1575 + i * 0.045, -0.25 + (i % 3) * 0.006, (i % 2) * 0.02, 0.05, 0.5, 0.022, i % 2 ? c : e); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.cbox(s * (0.2 + i * 0.035), -0.1 - i * 0.035, (i % 2) * 0.018, 0.04, 0.19, 0.022, i % 2 ? e : c); } else for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.cbox(s * (0.028 + i * 0.036), -0.33 + (i === 0 ? 0.03 : 0), (i % 2) * 0.022 + (s > 0 ? 0.01 : 0), 0.04, 0.66 - (i === 0 ? 0.06 : 0), 0.026, i % 2 ? c : e); });

// Fios de água: muitos riscos finos numa malha só, que roda ao acaso em cada fotograma. raio em cima e em baixo, altura 1
const fios = (id, n, r0, r1, l) => G0[id] ||= (() => { const P = [], N = [], I = []; for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / n), y0 = -(i % 5) * 0.03, y1 = -1 + (i % 7) * 0.05, k = P.length / 3; for (let j = 0; j < 4; j++) { const b = j * PI / 2, e = l * (0.6 + (i % 3) * 0.35); for (const [y, r] of [[y0, r0], [y1, r1]]) { P.push(cos(a) * q * r + cos(b) * e, y, sin(a) * q * r + sin(b) * e); N.push(cos(b), 0, sin(b)); } } for (let j = 0; j < 4; j++) { const u = k + j * 2, v = k + (j + 1) % 4 * 2; I.push(u, u + 1, v, v, u + 1, v + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; })();
const AGUA = { m: null }, matAgua = () => AGUA.m ||= new THREE.MeshBasicMaterial({ color: '#86bfe0', transparent: true, opacity: 0.72, depthWrite: false });

// O que as mãos fazem em cada momento. t: segundos dentro do passo, T: quanto dura
const FAZ = {
  // Pela cabeça: as mãos agarram a bainha, sobem até passar a cabeça e descem à frente com a peça
  cima(b, w, t, T) { const k = sobe(0.12, 0.52, t / T), d = sobe(0.62, 0.9, t / T), y = lerp(lerp(0.96, 1.86, k), 1.12, d), f = 0.16 + 0.13 * sin(PI * k) * (1 - d) + 0.14 * d - 0.08 * k * (1 - d), e = lerp(0.15, 0.1, k); b.bones[4].rotateX(0.3 * sin(PI * clamp(k, 0, 1)) * w); for (const s of [1, -1]) chega(b, s > 0 ? 'E' : 'D', poe(A, b, f, e * s, y), w, P.copy(L).multiplyScalar(-s), D.copy(k > 0.5 && d < 0.5 ? ACIMA : F).addScaledVector(ABAIXO, 0.4), 0.8); },
  // Pelas pernas: dobra-se, leva as mãos das ancas aos tornozelos e endireita-se
  baixo(b, w, t, T) { const k = sobe(0.12, 0.5, t / T) * (1 - sobe(0.66, 0.96, t / T)); noCorpo(b, POSE.mexe, w * k, 0, 0.3); inclina(b, 0.22 * w * k); for (const s of [1, -1]) chega(b, s > 0 ? 'E' : 'D', poe(A, b, 0.12 + 0.18 * k, 0.17 * s, lerp(0.92, 0.32, k)), w, P.copy(L).multiplyScalar(-s), D.copy(ABAIXO).addScaledVector(F, 0.3), 0.7); },
  // Pousar no banco ou tirar de lá, tocar na torneira, meter a caneca no balde
  vai(b, w, t, T, o) { const q = o.q, r = b.root.position, y = q.y - r.y; if (y < 0.8) { noCorpo(b, POSE.mexe, w * smooth(0.8, 0.4, y), 0, 0.3); inclina(b, 0.12 * w); } chega(b, 'D', A.copy(q), w * sobe(0, 0.35, t), P.copy(ABAIXO).addScaledVector(L, 0.25), D.copy(F).addScaledVector(ABAIXO, y < 0.8 ? 0.7 : 0.05), 0.6); },
  // Caneca acima da cabeça, a virar devagar
  despeja(b, w, t, T, o) { const k = sobe(0.05, 0.36, t / T); cabeca(b, C); poe(A, b, 0.24, -0.22, 1.1).lerp(C.addScaledVector(ACIMA, 0.27).addScaledVector(L, -0.12).addScaledVector(F, 0.04), k); b.bones[4].rotateX((-0.16 + 0.38 * k) * w); chega(b, 'D', A, w, P.copy(L).addScaledVector(ABAIXO, 0.2), D.copy(L).multiplyScalar(0.7).addScaledVector(F, 0.5).addScaledVector(ACIMA, 0.3), 0.9); if (k > 0.6) { cabeca(b, C); C.addScaledVector(F, 0.1).addScaledVector(L, 0.05 + 0.02 * sin(t * 9)); C.y += 0.02 * cos(t * 9) - 0.02; chega(b, 'E', C, w * sobe(0.6, 1, k) * 0.95, P.copy(F).negate().addScaledVector(L, -0.3), D.copy(ACIMA).addScaledVector(L, -0.4), 0.8); } },
  // As duas mãos na cabeça, a esfregar
  cabelo(b, w, t) { b.bones[4].rotateX((0.16 + sin(t * 2.1) * 0.06) * w); b.bones[2].rotateY(sin(t * 1.7) * 0.05 * w); cabeca(b, C); for (const s of [1, -1]) { const a = t * 8.5 + (s > 0 ? 0 : 1.6); A.copy(C).addScaledVector(L, s * (0.105 + 0.012 * sin(a))).addScaledVector(F, 0.015 + 0.045 * cos(a)); A.y += 0.015 + 0.03 * sin(a); chega(b, s > 0 ? 'E' : 'D', A, w, P.copy(L).multiplyScalar(-s), D.copy(ACIMA).addScaledVector(F, -0.35).addScaledVector(L, -s * 0.35), 0.95); } },
  // Sabão: braço esquerdo de cima a baixo, peito, e depois o braço direito
  sabao(b, w, t, T) {
    const q = t / T, a = t * 7.5, um = 1 - sobe(0.34, 0.42, q), tres = sobe(0.64, 0.72, q), s = tres > 0.5 ? -1 : 1, lado = s > 0 ? 'E' : 'D', outro = s > 0 ? 'D' : 'E', braco = s > 0 ? um : tres; if (braco > 0.02) { chega(b, lado, poe(A, b, 0.4, 0.24 * s, 1.16), w * braco, P.copy(ABAIXO), D.copy(F), 0.5); const v = 0.5 + 0.5 * sin(t * 3.4); b.bones[lado === 'E' ? 5 : 8].getWorldPosition(C); b.bones[lado === 'E' ? 7 : 10].getWorldPosition(A); C.lerp(A, 0.18 + 0.62 * v); C.y += 0.045; chega(b, outro, C, w * braco, P.copy(ABAIXO).addScaledVector(L, s * 0.2), D.copy(L).multiplyScalar(s).addScaledVector(F, 0.5), 0.7); }
    const m = 1 - braco; if (m > 0.02) { poe(A, b, 0.155, (s > 0 ? -1 : 1) * 0.02 + 0.09 * cos(a), 1.2 + 0.07 * sin(a)); chega(b, outro, A, w * m, P.copy(F).negate(), D.copy(L).multiplyScalar(s).addScaledVector(ACIMA, 0.35), 0.75); } b.bones[4].rotateX(0.2 * w);
  },
  // Passar por água: as mãos descem pela cara e pelos ombros
  agua(b, w, t) { const v = (t * 0.75) % 1, k = smooth(0, 0.85, v), alto = 1 - smooth(0.86, 1, v); b.bones[4].rotateX((-0.22 + 0.2 * k) * w); cabeca(b, C); for (const s of [1, -1]) { A.copy(C).addScaledVector(F, 0.1 + 0.03 * k).addScaledVector(L, s * lerp(0.045, 0.13, k)); A.y = lerp(C.y + 0.05, b.root.position.y + 1.22, k); chega(b, s > 0 ? 'E' : 'D', A, w * lerp(0.35, 1, alto), P.copy(F).negate().addScaledVector(L, -s * 0.3), D.copy(ACIMA).addScaledVector(L, -s * 0.5), 0.85); } },
  // Toalha: cabeça, cara e braço
  toalha(b, w, t, T) { const q = t / T, a = t * 10; cabeca(b, C); if (q < 0.55) { const k = sobe(0.32, 0.42, q); b.bones[4].rotateX((0.22 - 0.1 * k) * w); for (const s of [1, -1]) { A.copy(C).addScaledVector(L, s * lerp(0.1, 0.05, k) + 0.02 * sin(a)).addScaledVector(F, lerp(0.03, 0.12, k) + 0.03 * cos(a)); A.y += lerp(0.05, -0.05, k) + 0.02 * sin(a); chega(b, s > 0 ? 'E' : 'D', A, w, P.copy(F).multiplyScalar(-k).addScaledVector(L, -s), D.copy(ACIMA).addScaledVector(L, -s * 0.3), 0.95); } } else { const v = 0.5 + 0.5 * sin(t * 4.2); chega(b, 'E', poe(A, b, 0.4, 0.22, 1.16), w, P.copy(ABAIXO), D.copy(F), 0.5); b.bones[5].getWorldPosition(C); b.bones[7].getWorldPosition(A); C.lerp(A, 0.15 + 0.65 * v); C.y += 0.05; chega(b, 'D', C, w, P.copy(ABAIXO), D.copy(L).addScaledVector(F, 0.5), 0.7); } },
  nada() {},
};

// Como se fica para o banho: calções, e em cima nada ou um top, conforme o corpo. Dois passos: primeiro a peça de cima
export function fatos(av) {
  const n = (L, id) => L.findIndex(c => c.id === id), f = !!av.corpo, calcao = { baixo: n(BAIXO, 'desporto'), baixoC: 17, baixoP: 0 }, cima = { cima: n(CIMA, f ? 'topo' : 'nu'), cimaP: 0, chapeu: 0, oculos: 0, mochila: 0, ...(f ? { cimaC: 20, cimaD: 5 } : null) }, c = CIMA[av.cima], tudo = c?.inteiro || c?.com || c?.id === 'bubu'; return [{ ...av, ...cima, ...(tudo ? calcao : null) }, { ...av, ...cima, ...calcao, pes: n(PES, 'descalco') }].map(a => lookDe(escreve(a)));
}

// o: { chao, agua: {x, y, z} (balde ou cabeça do chuveiro), balde: true|false, poeBalde, caneca (malha que já lá está dentro), torneira, pe: [x, z, yaw] onde se fica
//      debaixo de água, alto (o degrau da base), banco: {x, y, z}, seco: [x, z, yaw], olho, vista: (P, A) => campo, sabao, fim(), hora(k) }
export class Banho {
  constructor(g, o) { this.g = g; this.o = o; this.G = new Guia(g); this.v = 1; this.t = 0; this.T = 1; this.f = null; this.W = 0; this.molha = 0; this.espuma = 0; this.res = 0; this.coisas = []; }
  // A roupa do banho cose-se à parte: pede-se logo ao entrar em casa, para estar pronta quando for precisa
  static prepara(g) { const av = g.n.m.perfil?.aspecto?.(); if (av) for (const l of fatos(av)) temMalha(l, 6); }
  poe(m, x, y, z, yaw = 0) { m.position.set(x, y, z); m.rotation.set(0, yaw, 0); this.g.scene.add(m); this.coisas.push(m); return m; }
  mao(m, dx = 0, dy = -0.085, dz = 0.02, rx = 0) { if (this.m) this.m.removeFromParent(); this.m = m; if (m) { m.position.set(dx, dy, dz); m.rotation.set(rx, 0, 0); } }
  async ate(f, seg = 9) { const n = this.g.n; let t = this.g.time + seg; while (!f() && !this.o.fim() && this.g.time < t) await n.espera(0.03); return !this.o.fim(); }
  // Um passo com as mãos: nome do gesto, segundos, meio (0 a 1) e o que acontece a meio
  async faz(nome, T, { q, meio, em = 0.5, cada, cola } = {}) { this.f = typeof nome === 'function' ? nome : FAZ[nome]; this.q = q; this.t = 0; this.T = T; this.cola = cola; let ok = false; await this.ate(() => { const k = this.t / this.T; cada?.(k); if (!ok && k >= em) { ok = true; meio?.(); } return k >= 1; }, T + 4); if (!ok) meio?.(); }
  async anda(x, z, yaw, vel = 1.25) { this.f = null; this.G.vai(x, z, yaw, vel); await this.ate(() => this.G.la, 6); await this.ate(() => Math.abs(Math.atan2(sin(this.g.player.yaw - yaw), cos(this.g.player.yaw - yaw))) < 0.25, 1); }
  // Roupa pendurada: vai com a mão direita (ou com as duas) mas cai sempre a direito
  pende(m) { this.pe0?.removeFromParent(); this.pe0 = m; if (m) { m.visible = false; this.g.scene.add(m); } }
  veste(look) { const p = this.g.player; if (look !== undefined && p.st !== 'rag') p.vestir(p.b.variant || 0, look); this.g.audio.burst?.(0.16, 1500, 700, 0.07, 'bandpass', 0.6); }

  // A água que se vê: do chuveiro ao chão, ou da caneca à cabeça e daí pelos ombros abaixo
  corrente(b) {
    const o = this.o, chuva = this.cai, jorro = this.verte > 0 && this.m, on = chuva || jorro; if (!on) { if (this.ag) for (const m of this.ag) m.visible = false; return; } this.ag ||= [fios('chuva', 46, 0.06, 0.2, 0.0046), fios('jorro', 12, 0.014, 0.036, 0.008), fios('ombros', 34, 0.09, 0.25, 0.0044)].map(g => { const m = new THREE.Mesh(g, matAgua()); m.renderOrder = 3; this.g.scene.add(m); this.coisas.push(m); return m; }); const [c, j, e] = this.ag, gira = random() * 6.3, topo = cabeca(b, C).y + 0.06; c.visible = !!chuva; j.visible = !!jorro; e.visible = true;
    if (chuva) { c.position.set(o.agua.x, o.agua.y, o.agua.z); c.scale.set(1, o.agua.y - o.chao - 0.02, 1); c.rotation.y = gira; } if (jorro) { this.m.localToWorld(A.set(0, 0.09, 0)); j.position.set(lerp(A.x, C.x, 0.35), Math.max(A.y, topo + 0.06), lerp(A.z, C.z, 0.35)); j.scale.set(1, Math.max(0.08, j.position.y - topo + 0.04), 1); j.rotation.y = gira; } e.position.set(C.x, topo, C.z); e.scale.set(1, (jorro ? 0.85 : 0.6) + random() * 0.12, 1); e.rotation.y = gira * 1.7;
  }
  passo(b, dt) {
    const g = this.g, w0 = this.W; this.t += dt * this.v; if (this.m && this.m.parent !== b.bones[10]) b.bones[10].add(this.m); if (this.f) this.at = this.f; this.W = damp(w0, this.f ? 1 : 0, 9, dt); if (this.at && this.W > 0.02) { eixos(b); const w = this.W * (this.cola ? 1 : 1 - smooth(this.T - 0.18, this.T, this.t) * 0.35); this.at(b, w, this.t, this.T, this); } if (this.m || this.pe0) b.fecha?.((b.fechada || 0) | 2); if (this.pe0) { const m = this.pe0; b.root.updateMatrixWorld(true); b.bones[10].localToWorld(A.set(0, -0.09, 0)); b.bones[7].localToWorld(C.set(0, -0.09, 0)); if (A.distanceTo(C) < 0.42) A.add(C).multiplyScalar(0.5); m.visible = true; m.position.copy(A); m.rotation.set(sin(this.t * 5) * 0.05, b.root.rotation.y, sin(this.t * 6) * 0.05); }
    this.corrente(b); const S = g.fx.smoke, lento = leve(g.Q) ? 0.55 : 1, y0 = this.o.chao + 0.03;
    if (this.cai) { /* chuveiro aberto */ const q = this.o.agua; this.res += dt * 85 * lento; cabeca(b, C); for (; this.res > 1; this.res--) { const h = random(); if (h < 0.68) S.add({ x: q.x + R() * 0.13, y: q.y - 0.02, z: q.z + R() * 0.13, vx: R() * 0.35, vy: -2.6, vz: R() * 0.35, l: 0.5, s0: 0.045, s1: 0.06, r: 0.62, g: 0.8, b: 0.92, a: 0.75, grav: 9.8, drag: 0.05, floor: y0 }); else if (h < 0.86) S.add({ x: C.x + R() * 0.2, y: C.y + 0.02 - random() * 0.35, z: C.z + R() * 0.2, vx: R() * 1.5, vy: 0.3 + random() * 0.6, vz: R() * 1.5, l: 0.4, s0: 0.036, s1: 0.05, r: 0.7, g: 0.86, b: 0.96, a: 0.8, grav: 9.8, drag: 0.3, floor: y0 }); else S.add({ x: q.x + R() * 0.5, y: y0 + 0.01, z: q.z + R() * 0.5, vx: R() * 0.9, vy: 0.5 + random() * 0.5, vz: R() * 0.9, l: 0.25, s0: 0.03, s1: 0.08, r: 0.85, g: 0.92, b: 0.97, a: 0.5, grav: 8, drag: 0.6, floor: y0 - 0.02 }); } if ((this.som = (this.som || 0) - dt) < 0) { this.som = 0.34; g.audio.burst?.(0.5, 3400, 2700, 0.045, 'highpass', 0.6); } }
    if (this.verte > 0 && this.m) { /* a caneca a despejar */ this.verte -= dt; this.res += dt * 120 * lento; this.m.getWorldPosition(A); cabeca(b, C); for (; this.res > 1; this.res--) { const h = random(); if (h < 0.6) S.add({ x: lerp(A.x, C.x, 0.65) + R() * 0.06, y: C.y + 0.18, z: lerp(A.z, C.z, 0.65) + R() * 0.06, vx: R() * 0.3, vy: -0.9, vz: R() * 0.3, l: 0.42, s0: 0.04, s1: 0.06, r: 0.62, g: 0.8, b: 0.92, a: 0.8, grav: 9.8, drag: 0.1, floor: y0 }); else S.add({ x: C.x + R() * 0.28, y: C.y - random() * 0.5, z: C.z + R() * 0.28, vx: R() * 1.3, vy: 0.2 * random(), vz: R() * 1.3, l: 0.55, s0: 0.04, s1: 0.055, r: 0.7, g: 0.86, b: 0.96, a: 0.85, grav: 9.8, drag: 0.2, floor: y0 }); } }
    if (this.espuma > 0.02) { /* espuma nos braços, no peito e no cabelo */ this.esp = (this.esp || 0) + dt * 26 * this.espuma * lento; for (; this.esp > 1; this.esp--) { const h = random(); if (h < 0.3) { cabeca(b, C); C.x += R() * 0.17; C.y += 0.02 + R() * 0.08; C.z += R() * 0.17; } else if (h < 0.7) { eixos(b); poe(C, b, 0.13, R() * 0.26, 1.08 + random() * 0.25); } else { const s = h < 0.85 ? 5 : 8; b.bones[s].getWorldPosition(C); b.bones[s + 2].getWorldPosition(A); C.lerp(A, 0.1 + random() * 0.8); C.y += 0.03; } S.add({ x: C.x, y: C.y, z: C.z, vx: 0, vy: -0.03, vz: 0, l: 1.1 + random() * 0.7, s0: 0.05 + random() * 0.03, s1: 0.075, r: 1, g: 1, b: 1, a: 0.8, grav: 0.02, drag: 2, floor: y0 }); } }
  }

  async corre() {
    const g = this.g, o = this.o, n = g.n, p = g.player, A0 = g.n.m.perfil?.aspecto?.(), av = A0 || null, [meio, banho] = av ? fatos(av) : [], q0 = p.look, som = (...a) => g.audio.burst?.(...a), B = o.banco, hora = k => o.hora?.(k), cor = i => CORES[i]?.[0] || '#8a7a55'; if (meio) { temMalha(meio, 0.05); temMalha(banho, 0.05); }
    this.G.liga(); this.G.apos = (b, dt) => this.passo(b, dt); this.G.senta = 0; const tb = o.poeBalde && this.poe(malha(g, 'balde', k => balde(k, 0, 0)), o.agua.x, o.chao, o.agua.z), can = malha(g, 'caneca'), toalha = this.poe(malha(g, 'dobrada'), B.x, B.y, B.z, B.yaw || 0); let rc = null, rb = null;
    try {
      o.olho.usa(o.vista, this, 0.8); await this.anda(...o.seco); if (o.fim()) return; await this.ate(() => !meio || temMalha(meio, 0.05) && temMalha(banho, 0.05), 14); this.pronto = !!meio && temMalha(meio, 0.05) && temMalha(banho, 0.05);
      // Roupa: primeiro a de cima, depois a de baixo; fica dobrada no banco, ao pé da toalha
      const larga = async (gesto, look, c) => { await this.faz(gesto, gesto === 'cima' ? 1.5 : 1.7, { em: gesto === 'cima' ? 0.56 : 0.5, meio: () => { this.veste(look); this.pende(roupa(g, c, gesto)); }, cola: true }); let m = null; await this.faz('vai', 0.95, { q: V(B.x, B.y + 0.1 + (rc ? 0.05 : 0), B.z), em: 0.62, meio: () => { this.pende(null); m = this.poe(roupa(g, c, 'd'), B.x + 0.01, B.y + 0.085 + (rc ? 0.045 : 0), B.z, (B.yaw || 0) + (rc ? 0.12 : -0.06)); som(0.09, 700, 300, 0.05, 'lowpass', 0.7); } }); return m; };
      if (this.pronto) { rc = await larga('cima', meio, cor(av.cimaC)); if (o.fim()) return; rb = await larga('baixo', banho, cor(av.baixoC)); if (o.fim()) return; }
      hora(0.2); this.G.alto = 0; await this.anda(...o.pe); this.G.alto = o.alto || 0; if (o.fim()) return;
      const molha = async (vezes, seg) => { if (!o.balde) { await this.faz(vezes > 1 ? 'cabelo' : 'agua', seg, { cola: true }); return; } for (let i = 0; i < vezes && !o.fim(); i++) { const la = o.caneca?.visible; if (!la) this.mao(can, 0.0, -0.1, 0.03, -1.5); await this.faz('vai', 0.85, { q: V(o.agua.x, o.chao + 0.3, o.agua.z), em: 0.6, meio: () => { if (la) { o.caneca.visible = false; this.mao(can, 0.0, -0.1, 0.03, -1.5); } som(0.3, 900, 380, 0.13, 'lowpass', 0.7); g.fx.smoke.add({ x: o.agua.x, y: o.chao + 0.3, z: o.agua.z, vy: 0.5, l: 0.3, s0: 0.05, s1: 0.16, r: 0.85, g: 0.93, b: 0.98, a: 0.5, grav: 6 }); }, cola: true }); await this.faz('despeja', 1.55, { em: 0.42, meio: () => { this.verte = 0.62 / this.v; som(0.62, 1700, 420, 0.17, 'lowpass', 0.7); }, cola: true }); } this.mao(null); if (o.caneca) o.caneca.visible = true; };
      const vira = async () => { this.G.yaw = o.pe[2]; await this.ate(() => false, 0.4 / this.v); }, torneira = async abre => { if (o.balde) return; await this.faz('vai', 0.8, { q: o.torneira, em: 0.7, meio: () => { this.cai = abre; g.audio.tone?.(abre ? 320 : 240, abre ? 420 : 180, 0.09, 0.03, 'triangle'); } }); this.G.yaw = o.mira ?? o.pe[2] + PI; await this.ate(() => false, 0.5 / this.v); };
      await torneira(true); if (o.fim()) return; await molha(2, 2.6); if (o.fim()) return; hora(0.3);
      // Com a água fechada, sabão nos braços e no peito
      const sab = o.sabao ? malha(g, 'sabonete') : null; if (!o.balde) this.cai = false; if (sab) this.mao(sab, 0, -0.1, 0.03); if (o.mira !== undefined) this.G.yaw = o.mira; await this.faz('sabao', 4.2, { cada: k => { this.espuma = o.sabao ? smooth(0.05, 0.5, k) : 0; if ((k * 12 | 0) !== this.ks) { this.ks = k * 12 | 0; som(0.12, 2400, 1500, 0.025, 'bandpass', 0.8); } }, cola: true }); this.mao(null); if (o.fim()) return; await this.faz('cabelo', 1.6, { cola: true }); if (o.fim()) return; hora(0.25);
      if (o.balde) await vira(); else this.cai = true; const p0 = this.espuma; this.sai = true; const lava = molha(o.balde ? 2 : 1, 2.8); while (!o.fim() && this.espuma > 0.02 && p0) { this.espuma = Math.max(0, this.espuma - 0.045 * this.v); await n.espera(0.06); } this.espuma = 0; await lava; if (o.fim()) return; if (!o.balde) { this.f = null; await vira(); await torneira(false); }
      this.G.alto = 0; await this.anda(...o.seco, 1.1); if (o.fim()) return; hora(0.15);
      const sobraY = B.y; await this.faz('vai', 0.9, { q: V(B.x, sobraY + 0.12, B.z), em: 0.6, meio: () => { toalha.visible = false; for (const m of [rc, rb]) if (m) m.position.y -= 0.085; this.mao(malha(g, 'toalha')); } }); await this.faz('toalha', 3.2, { cada: k => { if ((k * 9 | 0) !== this.ks) { this.ks = k * 9 | 0; som(0.14, 1300, 700, 0.03, 'bandpass', 0.6); } }, cola: true }); await this.faz('vai', 0.8, { q: V(B.x, B.y + 0.1, B.z), em: 0.6, meio: () => { this.mao(null); toalha.visible = true; toalha.position.y = B.y; toalha.position.x += 0.02; toalha.rotation.y += 0.2; for (const m of [rc, rb]) if (m) m.position.y += 0.085; } }); if (o.fim()) return;
      if (this.pronto) { const volta = async (m, c, gesto, look) => { await this.faz('vai', 0.8, { q: V(B.x, B.y + 0.14, B.z), em: 0.6, meio: () => { if (m) m.visible = false; this.pende(roupa(g, c, gesto)); } }); await this.faz(gesto, gesto === 'cima' ? 1.4 : 1.6, { em: 0.52, meio: () => { this.pende(null); this.veste(look); }, cola: true }); }; await volta(rb, cor(av.baixoC), 'baixo', meio); if (o.fim()) return; await volta(rc, cor(av.cimaC), 'cima', q0); this.vestiu = true; }
      this.feito = true; hora(0.1);
    } finally {
      this.f = null; this.cai = false; this.espuma = 0; this.mao(null); this.pende(null); if (this.pronto && !this.vestiu && p.look !== q0 && p.st !== 'rag') this.veste(q0); o.olho.solta(this); this.G.alto = 0; this.G.apos = null; this.G.larga(); for (const m of this.coisas) m.removeFromParent();
    }
    return !!this.feito;
  }
}
