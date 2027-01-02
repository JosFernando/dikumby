// As coisas das missões nas mãos, do princípio ao fim: chegar perto, baixar-se, pegar-lhes pelos lados, erguer, levar, abrir a mala do carro com
// uma mão, arrumar lá dentro com as duas e fechar. Também entrega a uma pessoa, que estende os braços e fica com elas. As medidas saem da própria malha.
//   const c = new Carga(g);  await-se por fora: c.pega(malha, o)  c.poe(ponto, o)  c.guarda(carro, o)  c.tira(carro, malha, o)  c.da(pessoa, o)
//   c.recebe(pessoa, malha) tira-a dos braços de alguém; segura(g, pessoa, malha) põe-na lá. Às costas: c.pega(malha, { costas: true }), ou logo com nasCostas(malha, corpo)
//   Cada um devolve uma função que diz se já acabou (o guião espera por ela). c.ja(malha) põe-na logo nos braços; c.larga() devolve-a sem gesto nenhum
import * as THREE from 'three';
import { mao, maoLivre } from './maos.js';
import { inclina } from './gestos.js';
import { GB, col } from '../geo.js';
import { eixos, noPeito } from '../mod/objectos.js';
import { lugar } from '../carros/sentado.js';
import { clamp, lerp, smooth, damp, dampAngle, wrapAngle } from '../util.js';
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q4 = () => new THREE.Quaternion();
const CIMA = V(0, 1, 0), F = V(), L = V(), C = V(), P = V(), Q = Q4(), QA = Q4(), QY = Q4(), q1 = Q4(), t1 = V(), t2 = V(), PL = V(), DE = V(), M = V(), W = V();
const frente = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); eixos(y); };

// Tamanho de uma malha: centro e meias medidas, já com a escala
export function medidas(o) { const G = o.geometry; if (!G.boundingBox) G.computeBoundingBox(); const B = G.boundingBox, s = o.scale.x; return { c: V((B.min.x + B.max.x) / 2, (B.min.y + B.max.y) / 2, (B.min.z + B.max.z) / 2).multiplyScalar(s), h: V((B.max.x - B.min.x) / 2, (B.max.y - B.min.y) / 2, (B.max.z - B.min.z) / 2).multiplyScalar(s) }; }
// Como se lhe pega. gira: de lado para quem pega (a largura passa a ser o fundo). As coisas miúdas vão numa só mão
export function comoSePega(o, gira, uma) {
  const m = medidas(o), hx = gira ? m.h.z : m.h.x, hz = gira ? m.h.x : m.h.z, hy = m.h.y, my = /* por baixo do meio, que é onde o peso assenta; o que é muito alto agarra-se mais acima */ hy > 0.33 ? 0.2 : hy > 0.05 ? -hy * 0.5 : hy * 0.5, y = hy + my, e = o.jeito || {};
  if (uma) return { uma: 1, c: m.c, cy: 0, r: max(hx, hz), h: hy, p: [-0.29, max(hy + 0.06, 0.87 - hy), 0.05], m: [0, hy - 0.01, 0], pe: 0.4, y: hy * 2, baixa: clamp(1.15 - hy * 1.1, 0.4, 1), dobra: 0.14, lento: 0.95, ao: 0.05, t: [0.32, 0.44], ...e };
  return { c: m.c, cy: 0, r: hx, h: hy, fz: hz, p: [0, 1.05 - my, 0.165 + hz], m: [min(hx, 0.44), my, hz > 0.33 ? -0.3 : -hz * 0.25], pe: 0.29 + hz, y, baixa: clamp(1 - (y - 0.42) / 0.5, 0, 1), dobra: 0.1, lento: 0.84, pesado: 0, abre: 0.15, t: [0.42, 0.66], ...e };
}
// Onde se arruma uma coisa num carro. Com mala: por trás, e fecha-se. Caixa aberta: por trás. Carro aberto ou sem mala: no banco de trás, por cima da porta
// quem: de que lado está quem a leva
export function sitioDe(v, quem) {
  if (v.bau) return { tipo: 'caixa', p: V(0, v.bau[0], v.bau[1]), pe: V(0, 0, v.bau[1] - 0.74), yaw: 0 }; // a caixa das entregas, atrás do piloto
  const S = v.S, m = v.asp?.boca?.(); if (S.bed) return { tipo: 'caixa', p: V(0, S.bed[2] + 0.02, S.bed[0] + 0.5), pe: V(0, 0, S.bed[0] - 0.46), yaw: 0 };
  if (m && !(S.capota && v.asp.capAlvo)) return { tipo: 'mala', p: V(0, m.chao, m.meio), teto: m.alta ? 0 : m.teto, alto: m.alta ? S.H - m.chao - 0.16 : m.teto - 0.36, pe: V(0, 0, m.beira - 0.42), yaw: 0 };
  const a = lugar(v, 0), t = S.L < 8 && lugar(v, 2), z = t ? t.z : a ? a.z - 0.6 : -S.L * 0.16, y = t ? t.y + 0.04 : a ? a.y - 0.12 : (S.sill || 0.5), l = quem && v.local(quem, W).x < 0 ? -1 : 1; return { tipo: 'banco', p: V(0, y, z), pe: V(l * (S.W / 2 + 0.4), 0, z), yaw: -l * PI / 2 };
}

// Às costas, a tiracolo: a alça atravessa o peito e as mãos ficam livres. Devolve o sítio no espaço do osso do peito
const alca = new WeakMap();
export function costas(o) { const m = medidas(o), q = Q4().setFromAxisAngle(t1.set(0, 0, 1), m.h.x > m.h.y * 1.2 ? 0.62 : 0.2), p = V(0.01, -0.02, -0.13 - m.h.z).sub(m.c.applyQuaternion(q)); return { p, q }; }
export function nasCostas(o, b, M) {
  const k = costas(o); o.removeFromParent(); b.bones[2].add(o); o.position.copy(k.p); o.quaternion.copy(k.q); o.visible = true; let a = alca.get(o);
  if (!a && M) { const G = new GB(), s = 1 / o.scale.x; G.tube([[-0.085, 0.2, 0.055], [-0.1, 0.225, -0.015], [-0.085, 0.17, -0.1], [-0.01, 0.04, -0.125], [0.1, -0.09, -0.105], [0.165, -0.165, -0.03], [0.165, -0.17, 0.04], [0.105, -0.11, 0.115], [0.02, 0.0, 0.142], [-0.055, 0.12, 0.118], [-0.085, 0.2, 0.055]], 0.0125, 6, col('#23211d')); a = new THREE.Mesh(G.build(), M); a.quaternion.copy(k.q).invert(); a.position.copy(k.p).negate().applyQuaternion(a.quaternion).multiplyScalar(s); a.scale.setScalar(s); alca.set(o, a); } if (a) o.add(a); return o;
}
export function semAlca(o) { const a = alca.get(o); if (a) { a.removeFromParent(); a.geometry.dispose(); alca.delete(o); } }
// Uma pessoa com a coisa ao peito, segura com as duas mãos. de: vem de outras mãos, sem saltos
export function segura(g, e, o, de) {
  const K = comoSePega(o), O = g.n.m.objectos, rel = Q4(), p0 = de ? V().copy(o.position) : null, dq = Q4().copy(o.quaternion); let t = 0; if (!e || e.gone) return o; if (!p0) { g.scene.attach(o); o.position.set(e.pos.x, e.pos.y + 0.95, e.pos.z); } const antes = e.aposPose; e.leva = o; o.dono = e;
  e.aposPose = (b, dt, x) => { antes?.(b, dt, x); if (b.rag || o.dono !== e || !o.parent) { if (o.dono !== e || !o.parent) { if (e.leva === o) e.leva = null; e.aposPose = antes || null; for (const l of ['E', 'D']) maoLivre(b, l); } return; } t += dt; noPeito(b, K, rel, dt, C, QA); P.copy(C).sub(t1.copy(K.c).applyQuaternion(QA)); const u = p0 ? smooth(0, 0.5, t) : 1; if (p0) { o.position.lerpVectors(p0, P, u); o.quaternion.slerpQuaternions(dq, QA, u); } else { o.position.copy(P); o.quaternion.copy(QA); } o.updateMatrixWorld(true); C.copy(K.c).applyQuaternion(o.quaternion).add(o.position); const w = p0 ? smooth(0, 0.18, t) : 1; O.maos(b, K, w, C, o.quaternion); }; return o;
}

export class Carga {
  sitio(v) { return sitioDe(v, this.g.player.pos); }
  constructor(g) { this.g = g; this.q = null; this.fila = []; this.passo = (b, dt) => this.corpo(b, dt); this.meu = b => this.g.player.b === b; }
  get o() { return this.q?.o; }
  get levo() { return !!this.q?.naMao && this.q.fase === 'leva'; }

  // ---------- Começar ----------
  novo(o, K, rel) { const q = this.q = { o, K, rel: rel || Q4(), fase: 'leva', t: 0, T: 0, w: 0, wm: 1, cima: 0, de: { p: V(), q: Q4() }, para: { p: V(), q: Q4() }, u: 1, naMao: false, leva: false, quieto: true, pesado: false, lento: 1, pose: {}, olho: V(), tampa: 0, mais: 0 }; return q; }
  prende() { const g = this.g, pl = g.player; g.n.m.objectos.carga = this; pl.colo = this.q; pl.aposPose = this.passo; pl.largaCoisa?.(); g.n.m.armas?.escolhe?.('maos', 1); }
  // Já nos braços, sem gesto (recomeços a meio de uma missão)
  ja(o) { this.larga(); const g = this.g; o.parent?.remove(o); g.scene.add(o); const q = this.novo(o, comoSePega(o, false)); q.naMao = q.leva = true; q.quieto = false; this.prende(); return q; }
  // Já arrumada no carro, sem gesto
  jaNoCarro(v, o) { const q = { o, K: comoSePega(o, false), para: { p: V(), q: Q4() }, olho: V() }, s = sitioDe(v); this.noCarro(q, v, s); this.g.scene.add(o); o.position.copy(q.para.p); o.quaternion.copy(q.para.q); v.mesh.updateWorldMatrix(true, false); v.mesh.attach(o); o.visible = s.tipo !== 'mala'; if (s.tipo === 'banco') v.cheio = true; return o; }
  // A coisa sai das mãos sem gesto e fica onde estiver. Devolve-a
  larga() { const q = this.q, pl = this.g.player; if (!q) return null; this.q = null; this.fila = []; if (pl.colo === q) pl.colo = null; if (pl.aposPose === this.passo) pl.aposPose = null; if (this.g.n.m.objectos?.carga === this) this.g.n.m.objectos.carga = null; if (!pl.b.rag) for (const l of ['E', 'D']) maoLivre(pl.b, l); q.o.visible = true; return q.o; }

  // ---------- O que se pode pedir ----------
  // Onde pôr os pés para chegar a C, com o corpo virado para lá. Coisas quadradas agarram-se pelos lados e nunca pelos cantos
  chega(c, yaw, pe, nome) { return { n: nome || 'chega', x: c.x - sin(yaw) * pe, z: c.z - cos(yaw) * pe, yaw }; }
  pega(o, { uma = false, bolso = false, costas: ombro = false, yaw: rumo } = {}) {
    const pl = this.g.player, m = medidas(o); this.larga(); o.updateWorldMatrix(true, false); o.matrixWorld.decompose(P, Q, W); C.copy(m.c).applyQuaternion(Q).add(P); const y0 = atan2(2 * (Q.x * Q.z + Q.w * Q.y), 1 - 2 * (Q.x * Q.x + Q.y * Q.y)), a = atan2(C.x - pl.pos.x, C.z - pl.pos.z), k = Math.round(wrapAngle(a - y0) / (PI / 2)), gira = abs(k) % 2 === 1; let yaw = y0 + k * PI / 2; if (uma) yaw = a; if (rumo !== undefined) yaw = rumo;
    this.g.scene.attach(o); const q = this.novo(o, comoSePega(o, gira, uma), Q4().setFromAxisAngle(CIMA, wrapAngle(y0 - yaw))); q.de.p.copy(o.position); q.de.q.copy(o.quaternion); q.centro = C.clone(); q.cima = smooth(0.1, 0.8, C.y - m.h.y - pl.pos.y); q.olho.copy(C); this.prende();
    const c = C.clone(); if (uma) { frente(yaw); c.addScaledVector(L, 0.13); } this.fila = [this.chega(c, yaw, q.K.pe), { n: 'baixa', T: q.K.t[0] }, { n: 'ergue', T: q.K.t[1] }]; if (bolso) this.fila.push({ n: 'bolso', T: 0.55 }); if (ombro) this.fila.push({ n: 'ombro', T: 0.75 }); this.segue(); return this.feito();
  }
  // Tira a coisa dos braços de quem a segura, cara a cara
  recebe(e, o) { const f = this.pega(o, { yaw: atan2(e.pos.x - this.g.player.pos.x, e.pos.z - this.g.player.pos.z) }); this.q.cima = 1; return f; }
  // Pousa em ponto { x, y, z, yaw }: no chão, numa mesa, na areia
  poe(p, { yaw, rumo } = {}) { const q = this.q, pl = this.g.player; if (!q) return () => true; const a = rumo ?? atan2(p.x - pl.pos.x, p.z - pl.pos.z), g0 = yaw ?? a; q.para.q.setFromAxisAngle(CIMA, g0); q.para.p.set(p.x, p.y, p.z); if (yaw === undefined) q.para.q.multiply(q.rel); this.alvo(q); this.fila = [this.chega(C, a, q.K.pe), { n: 'pousa', T: q.K.t[0] * 1.15 }, { n: 'solta', T: q.K.t[1] * 0.62 }]; this.segue(); return this.feito(); }
  // O centro de onde a coisa vai ficar, para os olhos e para as contas do corpo
  alvo(q) { C.copy(q.K.c).applyQuaternion(q.para.q).add(q.para.p); (q.centro ||= V()).copy(C); q.olho.copy(C); q.cima = smooth(0.1, 0.8, C.y - q.K.h - this.g.player.pos.y); }
  // Arruma no carro: abre a mala (se a tiver), põe lá dentro e fecha. A coisa fica presa ao carro
  guarda(v, { fecha = true, lado, alto = 0, z } = {}) { const q = this.q; if (!q) return () => true; const s = this.sitio(v); if (z !== undefined) s.p.z = z; /* caixa aberta: a que distância do meio fica, e em cima de quê */ if (lado !== undefined) s.pe.x = s.p.x = lado; s.p.y += alto; q.carro = v; q.sitio = s; this.noCarro(q, v, s); const f = [this.aoCarro(v, s)]; if (s.tipo === 'mala') f.push({ n: 'abre', T: 0.62 }); f.push({ n: 'arruma', T: s.tipo === 'mala' ? 0.85 : 0.72 }, { n: 'solta', T: 0.26, meio: 1 }); if (s.tipo === 'mala' && fecha) f.push({ n: 'fecha', T: 0.62 }); this.fila = f; this.segue(); return this.feito(); }
  // Tira do carro o que lá estava arrumado
  // lado: a que distância do meio da caixa aberta está a coisa, para se ficar mesmo atrás dela
  tira(v, o, { fecha = true, lado } = {}) {
    this.larga(); const s = this.sitio(v); if (lado !== undefined) s.pe.x = lado; const q = this.novo(o, comoSePega(o, false), Q4()); o.updateWorldMatrix(true, false); o.matrixWorld.decompose(P, Q, W); this.g.scene.attach(o); q.carro = v; q.sitio = s; q.de.p.copy(P); q.de.q.copy(Q); if (s.tipo === 'mala') o.visible = false; C.copy(q.K.c).applyQuaternion(Q).add(P); q.centro = C.clone(); q.olho.copy(C); q.cima = 1; q.virado = true; this.prende();
    const f = [this.aoCarro(v, s)]; if (s.tipo === 'mala') f.push({ n: 'abre', T: 0.62 }); f.push({ n: 'baixa', T: 0.5, mostra: 1 }, { n: 'ergue', T: 0.8 }); if (s.tipo === 'mala' && fecha) f.push({ n: 'fecha', T: 0.62 }); this.fila = f; this.segue(); return this.feito();
  }
  // Com a coisa nos braços abre-se a mala um passo atrás, e só depois se chega à frente
  aoCarro(v, s) { const f = s.tipo === 'mala' && this.q.K && !this.q.K.uma ? min(0.34, this.q.K.fz + 0.16) : 0; t2.copy(s.pe); t2.z -= f; v.world(t2, t1); this.q.longe = f ? t1.clone() : null; this.q.perto = f ? v.world(s.pe, V()) : null; return { n: 'chega', x: t1.x, z: t1.z, yaw: atan2(v.fwd.x, v.fwd.z) + s.yaw, carro: 1 }; }
  noCarro(q, v, s) { q.para.q.copy(v.quat); if (s.yaw) q.para.q.multiply(q1.setFromAxisAngle(CIMA, s.yaw)); /* o que não cabe de pé vai deitado */ const deita = s.alto && q.K.h * 2 > s.alto && !q.K.uma, h = deita ? q.K.fz : q.K.h; if (deita) q.para.q.multiply(q1.setFromAxisAngle(t1.set(1, 0, 0), -PI / 2)); t2.copy(s.p); if (s.teto) t2.y = max(0.36, s.teto - h * 2); if (deita && !s.teto) t2.z += min(0.25, max(0, q.K.h - 0.35)); t2.y += h; v.world(t2, C); q.para.p.copy(C).sub(t1.copy(q.K.c).applyQuaternion(q.para.q)); (q.centro ||= V()).copy(C); q.olho.copy(C); q.cima = 1; }
  // Entrega a uma pessoa: os dois esticam os braços e ela fica com a coisa
  da(e) { const q = this.q, pl = this.g.player; if (!q) return () => true; const a = atan2(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z); q.quem = e; q.olho.set(e.pos.x, e.pos.y + 1.45, e.pos.z); q.cima = 1; const d = hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z), pe = 0.62 + (q.K.fz ?? q.K.r) * 2; this.fila = [d < pe + 0.35 && d > pe - 0.3 ? { n: 'vira', T: 0.25, yaw: a } : this.chega(e.pos, a, pe), { n: 'estende', T: 0.5 }, { n: 'dado', T: 0.42 }]; this.segue(); return this.feito(); }
  // O guião pergunta em cada passo se já acabou. Se quem joga cair ou entrar num carro a meio, acaba-se sem gesto
  feito() { const q = this.q; let t = 0; return dt => { t += dt || 0; if (t > 9 && this.q === q) this.salta(); return this.q !== q || !this.fila.length && (q.fase === 'leva' || q.fase === 'fim'); }; }
  // Sem mais gestos: cada passo que falta fica como se tivesse acontecido
  salta() { for (let i = 0; i < 12 && this.q && (this.fila.length || this.q.passo); i++) { const s = this.q.passo; if (s) this.fim(s); else this.segue(); } }
  segue() { const q = this.q, s = this.fila.shift(); if (!q) return; q.t = 0; q.passo = s || null; if (!s) { q.fase = q.naMao ? 'leva' : 'fim'; q.T = 0; if (q.naMao) { q.leva = true; q.quieto = false; q.w = 0; q.cima = 0; } else this.larga(); return; } q.fase = s.n; q.T = s.T || 0; q.leva = false; q.quieto = true; this.entra(s); }

  // ---------- As fases ----------
  entra(s) {
    const q = this.q, v = q.carro, A = this.g.audio; if (s.n === 'abre') { v.asp?.abre?.('mala', 40, 1); q.tampa = 1; } if (s.n === 'ergue') { if (q.o.dono) { q.o.dono = null; q.de.p.copy(q.o.position); q.de.q.copy(q.o.quaternion); } q.naMao = true; A.burst?.(0.05, 900, 300, 0.12); } if (s.n === 'fecha') q.tampa = 1;
    if (s.n === 'baixa' && s.mostra) q.o.visible = true; if (s.n === 'dado') this.passa(q);
  }
  fim(s) {
    const q = this.q, g = this.g, A = g.audio, o = q.o, p = o.position; q.passo = null;
    if (s.n === 'pousa') { o.position.copy(q.para.p); o.quaternion.copy(q.para.q); q.naMao = false; A.golpe?.('chao', 0.3, p.x, p.y, p.z); } else if (s.n === 'arruma') { o.position.copy(q.para.p); o.quaternion.copy(q.para.q); q.naMao = false; q.carro.mesh.attach(o); if (q.sitio.tipo === 'banco') q.carro.cheio = true; A.golpe?.('chao', 0.45, q.para.p.x, q.para.p.y, q.para.p.z); }
    else if (s.n === 'fecha') { q.tampa = 0; q.carro.asp?.fecha?.('mala'); if (!q.naMao && o.parent === q.carro.mesh) o.visible = false; } else if (s.n === 'bolso') { o.visible = false; q.naMao = false; } else if (s.n === 'ombro') { q.naMao = false; nasCostas(o, g.player.b, g.M.prop); } else if (s.n === 'ergue') { q.naMao = true; o.visible = true; if (q.carro) q.carro.cheio = false; } else if (s.n === 'dado' && q.quem) q.naMao = false;
    this.segue();
  }
  // Antes de o corpo se mexer: chama-a o módulo dos objectos
  antes(dt) {
    const q = this.q, g = this.g, pl = g.player; if (!q) return; const K = q.K, pose = q.pose, s = q.passo; if (pl.aposPose !== this.passo && !pl.aposPose && pl.st === 'foot' && !pl.car) pl.aposPose = this.passo; if (pl.colo !== q) pl.colo = q; if (g.input?.hit) g.input.hit.M0 = 0; q.t += dt; let w = 0; pose.olha = undefined; pose.fecha = 0;
    if (s && (pl.st !== 'foot' || pl.car || pl.swim)) { this.salta(); return; }
    if (s) {
      pose.olha = q.olho; const u = q.T ? clamp(q.t / q.T, 0, 1) : 1; if (s.yaw !== undefined) q.yaw = s.yaw;
      if (s.n === 'chega') { const x = s.x - pl.pos.x, z = s.z - pl.pos.z, d = hypot(x, z), dy = abs(wrapAngle(s.yaw - pl.yaw)); if (d > 0.05 && q.t < (s.carro ? 2.6 : 1.5)) pl.vaiA = { x: s.x, z: s.z, v: d > 0.8 ? 2 : 1.4 }; if (d < 0.4 || q.t > 1) pl.yaw = dampAngle(pl.yaw, s.yaw, 12, dt); if (s.d0 === undefined || d < s.d0 - 0.02) { s.d0 = d; s.td = q.t; } const preso = q.t - s.td > 0.4 && d < 0.7; if (((d < 0.09 || preso) && dy < 0.12) || q.t > (s.carro ? 3.2 : 1.9)) { this.fim(s); return; } }
      else { if (q.yaw !== undefined) pl.yaw = dampAngle(pl.yaw, q.yaw, 12, dt); if (s.n === 'baixa') w = smooth(0, 0.95, u); else if (s.n === 'ergue') w = 1 - smooth(0.06, 0.94, u); else if (s.n === 'pousa' || s.n === 'arruma') w = smooth(0, 0.92, u); else if (s.n === 'solta') w = s.meio ? 1 - 0.6 * smooth(0, 1, u) : 1 - smooth(0.04, 1, u); const vai = q.longe && (s.n === 'arruma' || s.n === 'baixa' ? q.perto : s.n === 'ergue' || s.n === 'fecha' ? q.longe : null); if (vai && hypot(vai.x - pl.pos.x, vai.z - pl.pos.z) > 0.05) pl.vaiA = { x: vai.x, z: vai.z, v: 1.1 }; if (q.t >= q.T) { this.fim(s); if (!this.q || this.q !== q) return; } }
    }
    if (q.carro && s) this.camara(dt); q.w = w; const j = w * K.baixa * (1 - q.cima * 0.85); pose.baixa = K.uma ? 0 : j; pose.colhe = K.uma ? j : 0; pose.leva = q.naMao && !K.uma && s?.n !== 'abre' && s?.n !== 'fecha' ? 1 - w : 0; q.lento = q.leva ? K.lento : 1; q.pesado = !!K.pesado;
  }
  // A câmara dá a volta para se ver o que as mãos fazem, em vez de ficar atrás das costas
  camara(dt) { const pl = this.g.player, c = pl.cam, q = this.q; if (!c || this.g.n.vista || q.yaw === undefined) return; const lado = q.lado ||= sin(wrapAngle(c.yaw - q.yaw)) > 0 ? 1 : -1; c.yaw = dampAngle(c.yaw, q.yaw + lado * 0.95, 2.6, dt); }

  // ---------- Depois da pose: a coisa e as mãos ----------
  corpo(b, dt) {
    const q = this.q; if (!q || b.rag) return; q.feito = true; const K = q.K, O = this.g.n.m.objectos, o = q.o, s = q.passo, n = q.fase, u = q.T ? clamp(q.t / q.T, 0, 1) : 1, y = b.root.rotation.y; if (q.leva && !K.uma) O.parede(b, q);
    const firme = q.naMao ? 1 : q.w; if (!K.uma) { b.bones[1].rotation.y *= 1 - 0.75 * firme; b.bones[2].rotation.y *= 1 - 0.75 * firme; } let inc = q.w * K.dobra * (1 - q.cima); if (q.carro && (n === 'arruma' || n === 'solta' || n === 'baixa' || n === 'ergue')) inc += 0.34 * q.w; if (n === 'estende') inc += 0.08 * smooth(0, 0.8, u); if (abs(inc) > 0.002) inclina(b, inc);
    let wm = 1; if (n === 'chega' || n === 'vira') wm = q.naMao ? 1 : 0; else if (n === 'baixa') wm = smooth(0.1, 0.95, u); else if (n === 'solta') wm = 1 - smooth(0, 0.7, u);
    // Onde vai a coisa
    if (q.naMao) {
      noPeito(b, K, q.rel, dt, C, QA); if (K.uma && n === 'bolso') { frente(y); t1.copy(b.root.position).addScaledVector(L, -0.24).addScaledVector(F, -0.16); t1.y += 0.96; C.lerp(t1, smooth(0, 0.85, u)); } q.torto = damp(q.torto || 0, (n === 'abre' || n === 'fecha') && !K.uma ? 1 : 0, 11, dt); if (q.torto > 0.01) { frente(y); C.addScaledVector(L, 0.13 * q.torto); C.y += 0.03 * q.torto; }
      P.copy(C).sub(t1.copy(K.c).applyQuaternion(QA)); Q.copy(QA);
      if (n === 'ombro') { const B = b.bones[2], k = q.nas ||= costas(o), e = smooth(0.02, 0.95, u); B.updateWorldMatrix(true, false); B.matrixWorld.decompose(t2, q1, W); t2.copy(k.p).applyMatrix4(B.matrixWorld); q1.multiply(k.q); P.lerp(t2, e); frente(y); P.addScaledVector(L, -0.34 * sin(PI * e)); P.y += 0.16 * sin(PI * e); Q.slerpQuaternions(QA, q1, e); }
      if (n === 'ergue') { const e = smooth(0, 1, u); t2.copy(P); P.lerpVectors(q.de.p, t2, q.carro ? smooth(0.3, 1, u) : e); P.y = lerp(q.de.p.y, t2.y, smooth(0, q.carro ? 0.5 : 0.86, u)) + (q.carro ? 0.1 * sin(PI * u) : 0); Q.slerpQuaternions(q.de.q, QA, smooth(0.05, 0.9, u)); }
      else if (n === 'pousa' || n === 'arruma') { const e = smooth(0.05, 0.92, u); t2.copy(P); P.lerpVectors(t2, q.para.p, e); P.y = lerp(t2.y, q.para.p.y, smooth(n === 'arruma' ? 0.45 : 0.15, 1, u)) + (n === 'arruma' ? 0.12 * sin(PI * min(1, u * 1.1)) : 0); Q.slerpQuaternions(QA, q.para.q, smooth(0.05, 0.85, u)); }
      else if (n === 'estende') { frente(y); const e = smooth(0, 0.9, u); P.addScaledVector(F, 0.17 * e); P.y += 0.03 * e; }
      if (n !== 'dado') { o.position.copy(P); o.quaternion.copy(Q); o.updateMatrixWorld(true); C.copy(K.c).applyQuaternion(Q).add(P); }
    } else { frente(y); C.copy(q.centro || b.root.position); QA.setFromAxisAngle(CIMA, y); Q.copy(QA); }
    if (n === 'ombro') { O.maos(b, K, 1 - smooth(0.2, 0.5, u), C, Q); b.bones[2].updateWorldMatrix(true, false); M.set(-0.1, 0.19, 0.075).applyMatrix4(b.bones[2].matrixWorld); frente(y); const w = smooth(0.25, 0.55, u) * (1 - smooth(0.88, 1, u)); if (w > 0.01) mao(b, 'D', M, w, PL.copy(F).negate(), DE.copy(CIMA).addScaledVector(L, 0.5).normalize(), 0.7, true); return; }
    if (n === 'dado') wm = 1 - smooth(0.25, 0.8, u); if (n === 'dado') C.copy(K.c).applyQuaternion(o.quaternion).add(o.position); if (n === 'fim') return;
    // A mão da tampa: a direita sobe com ela até onde o braço chega, e a esquerda aguenta a coisa por baixo
    const tampa = n === 'abre' || n === 'fecha'; if (tampa) { this.tampa(b, q, n, u); if (q.naMao) { frente(y); M.copy(C).addScaledVector(F, 0.02); M.y -= K.h + 0.005; mao(b, 'E', M, 1, PL.copy(CIMA), DE.copy(F).addScaledVector(L, -0.45).normalize(), 0.5, true); } q.sai = 1; return; }
    const baixar = n === 'baixa' || n === 'pousa' || n === 'solta' || n === 'ergue' || n === 'arruma', alto = baixar && wm > 0.02 ? O.falta(b, K, C, q.naMao ? Q : null) : 0; q.mais = damp(q.mais, n === 'baixa' ? alto * q.w * q.w : alto * wm, 22, dt); if (q.mais > 0.004) inclina(b, q.mais); if (wm > 0.01) O.maos(b, K, wm, C, q.naMao ? Q : null);
  }
  tampa(b, q, n, u) {
    const v = q.carro, A = v.asp, y = b.root.rotation.y, k = n === 'abre' ? smooth(0.18, 0.95, u) : 1 - smooth(0.34, 0.86, u); frente(y); A?.poeTampa?.(k); const alvo = A?.pegaTampa?.(t1); if (!alvo) return; const w = n === 'abre' ? smooth(0, 0.18, u) * (1 - smooth(0.86, 1, u)) : smooth(0, 0.3, u) * (1 - smooth(0.9, 1, u)); v.world(alvo, W); const sobe = 1.98 * b.root.scale.x + b.root.position.y; W.y = min(W.y, sobe); mao(b, 'D', W, w, PL.copy(n === 'abre' ? CIMA : F).multiplyScalar(n === 'abre' ? 1 : 0.4).addScaledVector(CIMA, n === 'abre' ? 0 : -1).normalize(), DE.copy(F).addScaledVector(CIMA, 0.3 * k), 0.5, false);
    if (!q.naMao && n === 'fecha') { W.addScaledVector(L, 0.34); mao(b, 'E', W, w * 0.9, PL, DE, 0.5, false); } if (n === 'fecha' && u > 0.9 && !q.bateu) { q.bateu = 1; A.somPorta?.('carroFecha'); }
  }
  // A coisa passa para as mãos da outra pessoa, que a leva ao peito
  passa(q) { q.naMao = false; segura(this.g, q.quem, q.o, true); }
  // Se o corpo não teve pose neste passo (caiu, está num carro), a coisa vai com ele na mesma
  depois() { const q = this.q; if (!q) return; const pl = this.g.player; if (q.naMao && !q.feito) { const o = q.o; if (pl.car) { o.visible = false; return; } o.visible = true; const y = pl.yaw; frente(y); QA.setFromAxisAngle(CIMA, y).multiply(q.rel); C.copy(pl.pos).addScaledVector(L, q.K.p[0]).addScaledVector(F, q.K.p[2]); C.y += pl.b.rag ? 0.3 : q.K.p[1]; o.position.copy(C).sub(t1.copy(q.K.c).applyQuaternion(QA)); o.quaternion.copy(QA); } else if (q.naMao) q.o.visible = true; q.feito = false; }
}
