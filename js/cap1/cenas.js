// Peças dos três capítulos: planos de câmara no quintal, dormir ao relento, levar à boca o que está na mesa, gente que se senta e
// que serve, e a boleia que se vê chegar, andar e parar. Tudo o que é criado aqui vai-se embora com o guião (m.noFim, m.coisa).
import * as THREE from 'three';
import { Guia } from '../gente/guia.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { segura } from '../gente/carga.js';
import Sentar from '../mod/sentar.js';
import { Vehicle } from '../vehicle.js';
import { Rumo } from '../veiculos/rumo.js';
import { Corrida } from '../veiculos/corrida.js';
import { Passageiro, desce } from '../veiculos/passageiro.js';
import { col, shade } from '../geo.js';
import { clamp, damp, lerp, smooth, wrapAngle } from '../util.js';
const { sin, cos, acos, atan2, hypot, min, max, PI, abs } = Math;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), F = V(), L = V(), A = V(), B = V(), C = V(), E = V(), N = V(), P = V(), D = V(), X = V(), M4 = new THREE.Matrix4(), QP = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion();
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };

// ---------- Câmara ----------
// Pontos do quintal ([x, y, z], x para o lado do portão, z para a rua), uma pessoa, ou uma função que escreve o ponto
// Um sítio reservado: quem anda na rua não entra no círculo (a, r). Quem lá estiver e não se vir sai logo; quem se vir dá meia volta. Acaba com fim()
export function sossego(m, a, r = 5) {
  const g = m.g, D = g.peds; let t = 0, on = true; m.junto(m.espera(dt => {
    if (!on) return true; if ((t -= dt || 0) > 0) return false; t = 0.3; for (const e of [...D.list]) {
      if (e.keep || e.friend || e.officer || e.intocavel || e.j || e.gone || !e.pos || e.st === 'rag') continue; const x = e.pos.x - a.x, z = e.pos.z - a.z, d = hypot(x, z); if (d > r + 2.5) continue; if (d < r + 1 && !e.fixo && !g.traffic.visible(e.pos.x, e.pos.y, e.pos.z)) { D.remove(e); continue; }
      if (e.st === 'idle' && !e.fixo) { if (e.roda) D.sai(e); e.senta = 0; e.wt = 0; } if (e.st === 'walk' && e.L && !e.lider && sin(e.yaw) * x + cos(e.yaw) * z < -0.2 * d && g.time > (e.voltou || 0)) { e.voltou = g.time + 3; e.dir = -e.dir; e.o = -e.o; e.od = e.off = -e.off; }
    } return false;
  })); return () => { on = false; };
}
export class Planos {
  constructor(m, q) { this.m = m; this.q = q; this.O = m.n.m.casas.olho; this.fora = []; m.noFim(() => this.solta()); }
  // Quem passa na rua entre a câmara e a cena fica fora deste plano
  frente(c, o) { const g = this.m.g, dx = o.x - c.x, dz = o.z - c.z, D = hypot(dx, dz); if (g.n.dentro || D < 0.5) return; for (const e of g.peds.list) { if (e.gone || e.corta || e.nomeM || e.sala || !e.pos || abs(e.pos.y + 1 - c.y) > 3) continue; const x = e.pos.x - c.x, z = e.pos.z - c.z, u = (x * dx + z * dz) / D; if (u > -0.6 && u < D - 0.6 && abs(x * dz - z * dx) / D < 0.75 + u * 0.32) { e.corta = true; this.fora.push(e); } } }
  voltam() { for (const e of this.fora) e.corta = false; this.fora.length = 0; }
  limpa(on) { this.m.n.plano = on; document.body.classList.toggle('plano', on); }
  ponto(a, o) { if (typeof a === 'function') return a(o) || o; if (Array.isArray(a)) { const q = this.q, [x, z] = q.p(a[0], a[2]); return o.set(x, q.y + a[1], z); } const p = a.pos || a; return o.set(p.x, p.y + (a.alto ?? 1.4), p.z); }
  // ate, olhaAte: a câmara desliza até lá em seg segundos. cine: sem botões nem mapa por cima
  ve(de, olha, fov = 45, { ate, olhaAte, seg = 6, dura = 0.9, livre = false, cine = false } = {}) {
    let t = 0, tf = 0; const a = V(), b = V(); this.m.n.cine = cine; this.limpa(true); this.voltam(); return this.O.usa((p, o, dt) => { t += dt || 0; const k = smooth(0, seg, t); this.ponto(de, p); if (ate) p.lerp(this.ponto(ate, a), k); this.ponto(olha, o); if (olhaAte) o.lerp(this.ponto(olhaAte, b), k); if ((tf -= dt || 0) < 0) { tf = 0.3; this.frente(p, o); } return fov; }, this, dura, livre);
  }
  // A câmara fica num canto e vira-se para quem anda; as teclas continuam a mandar, contadas a partir dela
  segue(de, fov = 48, alto = 0.95, dura = 0.8) { const p = this.m.p, a = V(); this.m.n.cine = false; this.limpa(false); this.voltam(); return this.O.usa((P, o) => { this.ponto(de, P); o.set(p.pos.x, p.pos.y + alto, p.pos.z); a.subVectors(o, P); p.cam.yaw = atan2(a.x, a.z); p.cam.pitch = 0.16; p.cam.t = null; return fov; }, this, dura); }
  /* qualquer plano da missão larga a câmara, mesmo que tenha sido outro a pô-la */ solta() { this.m.n.cine = false; this.limpa(false); this.voltam(); const d = this.O.dono; if (d !== this && d instanceof Planos) { d.voltam(); this.O.solta(d); } else this.O.solta(this); }
}
// Pede uma tecla a quem está sentado, deitado ou preso numa cena
export const pede = (m, id, txt, { tecla = 'E', quando } = {}) => { m.n.cine = false; return m.espera(() => (!quando || quando()) && m.n.accao('cap:' + id, txt, { d: -3, tecla, sempre: true })); };
// Uma cena em que o corpo é nosso. f(G) recebe o Guia; no fim o jogador volta a mandar, corra como correr
export async function guiado(m, f) { const G = new Guia(m.g); m.p.dropCable?.(); m.p.largaCoisa?.(); G.liga(); try { return await f(G); } finally { G.apos = null; G.larga(); for (const l of ['E', 'D']) maoLivre(m.p.b, l); } }
export async function vaiPara(m, G, a, yaw, vel = 1.7, seg = 6) { let t = 0; G.vai(a.x, a.z, yaw, vel); await m.espera(dt => (t += dt || 0) > seg || G.la && (yaw === undefined || abs(wrapAngle(m.p.yaw - yaw)) < 0.14)); }

// ---------- O luando ----------
const PALHA = '#c9a565', PALHA2 = '#b88f4c', RISCA = '#a3482a';
export const LUANDO = {
  comp: 1.92, larg: 0.92, raio: 0.082,
  // Enrolado, deitado ao longo de x, com a base em y = 0
  rolo: g => { const r = 0.082; g.m = new THREE.Matrix4().makeRotationZ(PI / 2).setPosition(0, r, 0); g.lathe(0, 0, [[0.001, -0.46], [r * 0.5, -0.455], [r * 0.55, -0.462], [r, -0.46], [r, 0.46], [r * 0.55, 0.462], [r * 0.5, 0.455], [0.001, 0.46]], 14, col(PALHA)); for (const y of [-0.4, -0.2, 0, 0.2, 0.4]) g.lathe(0, 0, [[r, y - 0.012], [r * 1.02, y], [r, y + 0.012]], 14, col(abs(y) > 0.3 ? RISCA : PALHA2)); for (const y of [-0.3, 0.3]) g.lathe(0, 0, [[r * 1.03, y - 0.006], [r * 1.05, y], [r * 1.03, y + 0.006]], 12, col('#5b4326')); g.m = null; },
  // Estendido, de z = 0 a z = comp
  chao: g => { for (let i = 0; i < 24; i++) { const z = i * 0.08; g.box(-0.46, 0, z + 0.002, 0.46, 0.011, z + 0.078, i === 1 || i === 3 || i === 20 || i === 22 ? col(RISCA) : shade(i % 2 ? PALHA : PALHA2, 0.94 + (i * 7 % 5) * 0.03), null, true); } for (const x of [-0.3, 0, 0.3]) g.box(x - 0.006, 0.011, 0, x + 0.006, 0.0125, 1.92, col('#8a6a38'), null, true); },
};
// O luando já no chão, com o princípio em (x, z) e a abrir para yaw. u: 0 enrolado, 1 aberto
export class Esteira {
  constructor(m, a, yaw) { this.m = m; this.a = a; this.yaw = yaw; this.pano = m.coisa(LUANDO.chao, a.x, a.y + 0.004, a.z, { yaw }); this.rolo = m.coisa(LUANDO.rolo, a.x, a.y, a.z, { yaw }); this.poe(0); const c = LUANDO.comp / 2, x = a.x + sin(yaw) * c, z = a.z + cos(yaw) * c; this.leito = [x, a.y + 0.012, z, yaw + PI]; }
  em(d, o, y = 0) { return o.set(this.a.x + sin(this.yaw) * d, this.a.y + y, this.a.z + cos(this.yaw) * d); }
  poe(u) { this.u = u; const k = clamp(u, 0, 1), r = Math.sqrt(1 - k * 0.97); this.pano.visible = k > 0.01; this.pano.scale.z = max(0.001, k); this.rolo.visible = k < 0.995; this.rolo.scale.set(1, r, r); this.em(k * LUANDO.comp + LUANDO.raio * r * 0.6, this.rolo.position); this.rolo.rotation.set(0, this.yaw, 0); this.rolo.rotateX(k * 14); this.rolo.position.y = this.a.y + LUANDO.raio * r; this.rolo.translateY(-LUANDO.raio * r); }
  // Enquanto lá está, serve para deitar como as toalhas da praia
  serve(on) { const T = this.m.g.city.toalhas ||= [], i = T.indexOf(this.leito); if (on && i < 0) { T.push(this.leito); this.m.noFim(() => this.serve(false)); } else if (!on && i >= 0) T.splice(i, 1); }
}
// Baixa-se a uma ponta, dá-lhe um empurrão com as duas mãos e ele acaba de se abrir sozinho
export async function desenrola(m, es) {
  const g = m.g, p0 = es.em(-0.4, V()), T = 3.1; let t = 0, som = 0; await guiado(m, async G => {
    await vaiPara(m, G, p0, es.yaw); G.apos = (b, dt) => {
      t += dt; const w = smooth(0, 0.45, t) * (1 - smooth(T - 0.5, T, t)), emp = smooth(0.55, 1.15, t), mais = smooth(0.95, 2.3, t); es.poe(min(1, emp * 0.24 + mais * 0.76)); if (emp > 0.05 && es.u < 1 && (som -= dt) < 0) { som = 0.11; g.audio.burst?.(0.1, 1500, 700, 0.035, 'bandpass', 0.7); }
      noCorpo(b, POSE.mexe, w, g.time, 0.3); inclina(b, 0.2 * w); eixos(b); const d = min(es.u * LUANDO.comp, 0.36), larga = smooth(1.35, 1.75, t); for (const s of [1, -1]) { es.em(d + 0.02, A, lerp(LUANDO.raio * 1.9, 0.02, larga)).addScaledVector(L, s * 0.17); mao(b, s > 0 ? 'E' : 'D', A, w * smooth(0.1, 0.5, t), P.copy(CIMA).negate().addScaledVector(F, 0.25 * (1 - larga)), D.copy(F).addScaledVector(CIMA, -0.15), 0.5, true); }
    }; await m.espera(() => t >= T); es.poe(1);
  }); es.serve(true);
}

// ---------- Deitar e dormir à vista ----------
export class Sono {
  constructor(m) { this.m = m; this.S = new Sentar(m.g); m.noFim(() => { if (this.S.q) this.S.fecha(true); }); }
  async deita(es) { const S = this.S; es.serve(true); const [x, y, z, yaw] = es.leito, q = S.toalha(true) || { x, z, y, h: 0, yaw, px: x, pz: z, chao: true, vira: true, toalha: true, L: { x, z, H: 0, yaw, lado: 1, pes: 0.87, pl: [0, 0], dy: 0 } }; /* há sempre lugar: a missão nunca salta a noite por ter alguém ao pé */ S.senta(q, 2); let t = 0; await this.m.espera(dt => (t += dt || 0) > 14 || S.u >= 1 || !S.q); return !!S.q; }
  // As horas passam no céu até à hora «ate», em seg segundos. J anda mais depressa
  async dorme(ate, seg = 9, { galo = true, k: conta } = {}) {
    const m = this.m, g = m.g, S = this.S, Y = g.sky, h0 = Y.hour, total = ((ate - h0) % 24 + 24) % 24; Y.so(); let f = 0, cantou = !galo; S.sono = () => {}; S.alvo = 3; S.T = 0; await m.espera(() => !S.q || S.r >= 1); await m.espera(dt => { const dep = g.input.k.KeyJ ? 3 : 1; f = min(1, f + (dt || 0) * dep / seg); Y.hour = (h0 + total * smooth(0, 1, f)) % 24; Y.envT += (dt || 0) * 3; conta?.(f); if (!cantou && f > 0.72) { cantou = true; m.n.m.casas.galo?.(); } return f >= 1 || !S.q; }); Y.hour = ate % 24; Y.envT = 99; const p = g.player; p.health = 100; p.stam = 1; p.energia = max(p.energia || 0, 60); if (S.q) { S.alvo = 2; S.T = 0; await m.espera(() => !S.q || S.r <= 0); }
  }
  async levanta() { const S = this.S; S.levanta(); let t = 0; await this.m.espera(dt => !S.q || (t += dt || 0) > 9); if (S.q) S.fecha(); }
  // Sentar num banco: q como em js/mod/sentar.js. apos(b, dt) corre depois da pose, para as mãos
  async senta(q, apos) { const S = this.S; S.senta(q, 1); const c = S.G.apos; S.G.apos = (b, dt) => { c(b, dt); apos?.(b, dt); }; let t = 0; await this.m.espera(dt => (t += dt || 0) > 9 || S.k >= 1 || !S.q); return !!S.q; }
}

// ---------- Conversa à mesa ----------
// Quem está sentado olha para quem tem à frente e, quando fala, mexe a mão. alvo: ponto a fitar, ou nada
export class Fita {
  constructor() { this.w = this.f = this.t = 0; this.q = new THREE.Quaternion(); }
  passo(b, dt, alvo, fala) {
    this.t += dt; this.w = damp(this.w, alvo ? 1 : 0, 5, dt); this.f = damp(this.f, fala ? 1 : 0, 4, dt); const o = b.bones, t = this.t;
    if (this.f > 0.01) { const r = max(0, sin(t * 1.55)), k = this.f * r * (2 - r), x = o[8].rotation, a = o[9].rotation; x.x = lerp(x.x, -0.72 + sin(t * 3.1) * 0.1, k); x.z = lerp(x.z, -0.16, k); a.x = lerp(a.x, -1.3 + sin(t * 4.3) * 0.2, k); }
    if (alvo) (this.a ||= V()).copy(alvo); if (this.w < 0.01 || !this.a) return; b.root.updateMatrixWorld(true); o[4].getWorldPosition(A); o[4].getWorldQuaternion(QP); B.set(0, 0, 1).applyQuaternion(QP); C.subVectors(this.a, A).normalize(); if (fala) { C.y += sin(t * 5.2) * 0.05 * this.f; C.normalize(); }
    const g = acos(clamp(B.dot(C), -1, 1)), q = this.q.setFromUnitVectors(B, C); if (g > 0.85) q.slerp(Q0, 1 - 0.85 / g); q.slerp(Q0, 1 - this.w * 0.9); o[4].parent.getWorldQuaternion(Q1); o[4].quaternion.copy(Q1.invert().multiply(q.multiply(QP)));
  }
}

// ---------- Da mesa à boca ----------
// A coisa é que manda: sai da mesa, vai à boca, volta ao sítio, e a mão direita vai agarrada a ela
export const COME = { pao: { w: 0.036, l: 0.1, t0: 0.32, t1: 2.2 }, caneca: { w: 0.046, l: 0.044, r: 0.042, t0: PI / 2, t1: 2.62 } };
export class Boca {
  constructor(g) { this.g = g; this.o = null; }
  // o: malha solta no mundo, com o centro na origem (ver centrada)
  leva(o, tipo, { meio, fim } = {}) { this.o = o; this.k = COME[tipo]; this.tipo = tipo; this.p0 = o.position.clone(); this.t = 0; this.meio = meio; this.fim = fim; this.b = null; }
  get livre() { return !this.o; }
  passo(b, dt) {
    if (this.mast > 0) { this.mast -= dt; b.bones[4].rotateX(sin(this.mast * 15) * 0.022); } const o = this.o, K = this.k; if (!o) return; this.t += dt; const t = this.t, T = 3, bebe = this.tipo === 'caneca'; eixos(b);
    const w = smooth(0, 0.42, t) * (1 - smooth(T - 0.4, T, t)), u = smooth(0.48, 1.15, t) * (1 - smooth(1.85, 2.5, t)), gira = bebe ? smooth(0.62, 1, u) : smooth(0.1, 1, u); inclina(b, 0.13 * w * (1 - u)); b.bones[4].rotateX((bebe ? -0.16 : 0.12) * u); b.root.updateMatrixWorld(true); b.bones[4].localToWorld(B.set(0, 0.05, 0.118));
    const h = lerp(K.t0, K.t1, gira); E.copy(F).multiplyScalar(cos(h)).addScaledVector(CIMA, sin(h)); N.copy(F).multiplyScalar(-sin(h)).addScaledVector(CIMA, cos(h)); C.copy(B).addScaledVector(E, -K.l * (bebe ? 1 : o.scale.z) + (bebe ? 0 : 0.02)); if (bebe) C.addScaledVector(N, -K.r * 0.85); C.lerpVectors(this.p0, C, u); C.y += sin(PI * u) * 0.03;
    o.position.copy(C); /* a caneca de pé tem a asa virada para longe da boca; o pão fica ao comprido */ if (bebe) M4.makeBasis(X.copy(N).negate(), E, D.crossVectors(X, E)); else M4.makeBasis(X.crossVectors(N, E), N, E); QP.setFromRotationMatrix(M4); if (u <= 0.001) this.q0 ? o.quaternion.copy(this.q0) : (this.q0 = o.quaternion.clone()); else o.quaternion.copy(this.q0 || QP).slerp(QP, min(1, u * 5));
    A.copy(C).addScaledVector(L, -K.w); b.fecha?.((b.fechada || 0) | 2); mao(b, 'D', A, w, P.copy(L), D.crossVectors(L, E), 0.42, true); if (!this.b && t > 1.3) { this.b = 1; const a = this.g.audio; if (bebe) { a.ruido?.('o_bebe', 0.35); } else { for (const e of [0, 0.13, 0.24]) e || a.ruido?.('o_come', 0.3); this.mast = 1.9; } this.meio?.(); }
    if (t >= T) { o.position.copy(this.p0); if (this.q0) o.quaternion.copy(this.q0); this.o = this.q0 = null; maoLivre(b, 'D'); this.fim?.(); }
  }
}

// ---------- De um sítio para outro ----------
// Uma coisa que muda de sítio na mão de quem joga: a mão vai lá, agarra, leva e larga. passo(b, dt) depois da pose; feito quando acaba
export class Muda {
  constructor(o, a, { seg = 1.8, alto = 0.13, topo = 0.035, cai = 0, dobra = 0.3, lado = 'D', aoLargar } = {}) { Object.assign(this, { o, a, seg, alto, topo, cai, dobra, lado, aoLargar }); this.p0 = o.position.clone(); this.t = 0; }
  passo(b, dt) {
    if (this.feito) return; const { o, a, seg, p0 } = this, t = this.t += dt; eixos(b); const w = smooth(0, 0.42, t) * (1 - smooth(seg - 0.42, seg, t)), u = smooth(0.5, seg - 0.6, t), c = smooth(seg - 0.62, seg - 0.38, t) * this.cai, s = this.lado === 'D' ? 1 : -1; inclina(b, this.dobra * w); o.position.lerpVectors(p0, a, u); o.position.y += sin(PI * u) * this.alto; A.copy(o.position); A.y += this.topo; o.position.y -= c; b.fecha?.(this.lado === 'D' ? 2 : 1);
    mao(b, this.lado, A, w, P.copy(BAIXO).addScaledVector(L, 0.25 * s).addScaledVector(F, 0.15), D.copy(F).addScaledVector(BAIXO, 0.45), 0.4, true); if (u >= 1 && !this.ja) { this.ja = 1; this.aoLargar?.(); } if (t >= seg) { this.feito = true; maoLivre(b, this.lado); }
  }
}

// ---------- Gente que serve e que se senta ----------
// Pousa o que traz ao peito num ponto, sem o largar da mão pelo caminho. larg: meia largura
export async function serve(m, e, o, alvo, yaw, { larg = 0.22, seg = 1.15 } = {}) {
  const p0 = o.position.clone(), q0 = o.quaternion.clone(), q1 = new THREE.Quaternion().setFromAxisAngle(CIMA, yaw); let t = 0; o.dono = null; if (e.leva === o) e.leva = null; e.yaw = atan2(alvo.x - e.pos.x, alvo.z - e.pos.z); e.face = false;
  await new Promise((fim, mal) => {
    e.aposPose = (b, dt) => { t += dt; const k = smooth(0.05, seg, t), w = 1 - smooth(seg + 0.05, seg + 0.4, t); eixos(b); inclina(b, 0.42 * smooth(0.1, seg, t) * (1 - smooth(seg + 0.1, seg + 0.5, t))); o.position.lerpVectors(p0, alvo, k); o.position.y += sin(PI * k) * 0.04; o.quaternion.slerpQuaternions(q0, q1, k); b.root.updateMatrixWorld(true); for (const s of [1, -1]) { A.copy(o.position).addScaledVector(L, s * larg); A.y += 0.012; mao(b, s > 0 ? 'E' : 'D', A, w, P.copy(L).multiplyScalar(-s).addScaledVector(CIMA, 0.5), D.copy(F).addScaledVector(CIMA, -0.15), 0.35, true); } if (t > seg + 0.5) { e.aposPose = null; for (const l of ['E', 'D']) maoLivre(b, l); } };
    m.espera(dt => { if (e.gone) return true; /* longe da vista ninguém faz a pose: conta-se à mesma */ if (!e._b || !e.visto) t += dt || 0; return t > seg + 0.5; }).then(fim, mal);
  }); e.aposPose = null; o.position.copy(alvo); o.quaternion.copy(q1); if (m.g.audio.burst) m.g.audio.burst(0.05, 1300, 500, 0.06, 'bandpass', 0.8); return o;
}
export const traz = (m, e, o, de) => segura(m.g, e, o, de);
// Quanto baixa a anca quando a coxa já dobrou k (0 a 1): assim os pés ficam no chão do princípio ao fim
const baixaA = k => (1 - cos(1.45 * k)) / (1 - cos(1.45));
// Senta uma pessoa num banco (a: { x, z }), a partir de onde está de pé, mesmo ao lado
export async function sentaPessoa(m, e, a, yaw, alto = 0.44, seg = 1, pose = POSE.mesa) {
  e.face = false; e.st = 'idle'; e.wt = 1e9; e.ia = () => ({ tx: 0, tz: 0, sp: 0, yaw, k: 8 }); let t = 0; await m.espera(dt => (t += dt || 0) > 1.6 || abs(wrapAngle(e.yaw - yaw)) < 0.12); e.ia = null; e.yaw = yaw; const x0 = e.pos.x, z0 = e.pos.z; let j = 0; t = 0; /* recua até ao banco e só no fim é que dobra os joelhos: senão via-se sentado no ar */
  await m.espera(dt => { t += dt || 0; const k = smooth(0, 0.72, t / seg), h = smooth(0.42, 1, t / seg); e.pos.x = lerp(x0, a.x, k); e.pos.z = lerp(z0, a.z, k); if (h > 0 && !j) { j = 1; e.gesto(pose, 1e9); } if (j) { e.sentaK = h; e.senta = max(0.001, (0.83 * (e.escala || 1) - alto) * baixaA(h)); } return t >= seg || e.gone; }); e.sentaK = undefined;
}
export async function levantaPessoa(m, e, a, seg = 0.7) { const x0 = e.pos.x, z0 = e.pos.z, s0 = e.senta || 0; let t = 0; e.gesto(0, 0); await m.espera(dt => { t += dt || 0; const k = smooth(0, 1, t / seg); e.pos.x = lerp(x0, a.x, k); e.pos.z = lerp(z0, a.z, k); e.sentaK = 1 - k; e.senta = k < 1 ? max(0.001, s0 * baixaA(1 - k)) : 0; return t >= seg || e.gone; }); e.senta = 0; e.sentaK = undefined; }

// ---------- A boleia ----------
// Uma carrinha com alguém conhecido ao volante: aparece ao longe, encosta, abre-se a porta, vai-se lá dentro e desce-se no fim
export class Boleia {
  constructor(m, { tipo = 'candongo', cor = '#2b78bd', look = 'dede', nome = 'Dedé', convite = 'Entrar na carrinha' } = {}) { this.m = m; this.g = m.g; Object.assign(this, { tipo, cor, look, nome, texto: convite }); this.st = 'nada'; m.noFim(() => this.larga()); m.junto(m.espera(dt => { this.passo(dt || 0); return this.st === 'fim'; })); }
  get convite() { return this.st === 'espera' || this.st === 'vem' ? this.texto : ''; }
  cria(x, y, z, yaw) { const g = this.g, v = new Vehicle(g, this.tipo, this.cor, V(x, y, z), yaw, { dirt: 0.3, rosto: 0 }); v.semCobrador = true; v.cond = { pele: 0, roupa: 0, P: { look: this.look, v: 0, escala: 1 } }; if (v.asp?.gente) v.asp.gente = []; v.keep = true; v.chamado = this; this.m.M.temp.push(v); return this.v = v; }
  // Já na faixa do lado de quem espera, uns 130 m antes: chega depressa e não precisa de dar a volta
  origem(alvo, falta = 130) {
    const g = this.g, R = g.traffic.roads, c = g.city, q = R.nearestEdge(alvo.x, alvo.z); if (!q || q.d > q.e.hw + 45) return null; const h = hypot(q.dx, q.dz) || 1, lado = (alvo.z - q.z) * q.dx / h - (alvo.x - q.x) * q.dz / h; let e = q.e, de = lado > 0 ? e.a : e.b, i = -1, resto = falta;
    for (let n = 0; n < 4; n++) {
      const via = (e.ln || 1) - 1, l = R.lane(e, de, via); if (l.length < 2) return null; if (i < 0) { let m = 1e9; l.forEach((p, k) => { const d = hypot(p.x - alvo.x, p.z - alvo.z); if (!n && d < m) { m = d; i = k; } }); if (n) i = l.length - 1; }
      while (i > 1 && resto > 0) { resto -= hypot(l[i].x - l[i - 1].x, l[i].z - l[i - 1].z); i--; } if (resto <= 0) return { p: l[i], e, from: de, lane: via, i };
      const p = l[0]; let b = null, bd = 0.5; for (const id of c.nodes[de].e) { const x = c.edges[id]; if (x === e || x.dirt) continue; const o = R.other(x, de), k = R.lane(x, o, (x.ln || 1) - 1), u = k[k.length - 1]; if (!u) continue; const d = u.dx * p.dx + u.dz * p.dz; if (d > bd) { bd = d; b = [x, o]; } } if (!b) return null; [e, de] = b; i = -1;
    } return null;
  }
  // Vem de fora da vista até ao pé de alvo. Devolve falso se ainda não há de onde vir
  chama(alvo) { const g = this.g, T = g.traffic; T.calmo = 0.2; /* menos carros enquanto se vai de boleia: a viagem é para ver, não para esperar */ const perto = this.origem(alvo, 72), s = perto && !T.visible(perto.p.x, perto.p.y, perto.p.z) ? perto : /* à vista ninguém aparece do nada: vem de mais longe */ this.origem(alvo) || Corrida.prototype.sitio.call({ g }, alvo); if (!s) return false; T.desocupa?.(s.p.x, s.p.z); const v = this.cria(s.p.x, s.p.y + 0.12, s.p.z, atan2(s.p.dx, s.p.dz)); new T.Driver(T, v, s.e, s.from, s.lane, s.i); v.body.setLinvel({ x: s.p.dx * 8, y: 0, z: s.p.dz * 8 }, true); for (const k of v.wheels) k.omega = 8 / v.S.R; this.r = new Rumo(g, v); if (!this.r.vai(alvo.x, alvo.z, { so: 900 })) return false; this.st = 'vem'; return true; }
  // Já parada à espera, sem chegar de lado nenhum (recomeços)
  estaciona(x, z, yaw) { this.g.traffic.desocupa(x, z); const v = this.cria(x, this.m.chao(x, z) + 0.12, z, yaw); v.ctl.hand = 1; v.entrando = true; /* já lá está ao volante */ this.st = 'saiu'; return v; }
  async espera(alvo) { let t = 0; await this.m.espera(dt => { if (this.st !== 'nada') return true; if ((t -= dt || 0) > 0) return false; t = 0.7; return this.chama(alvo); }); }
  passo(dt) {
    const v = this.v; if (!v || !this.r || this.st === 'fim') return; if (v.removed || v.dead) { this.st = 'fim'; if (!this.m.fim) this.perdeu = true; return; } this.r.passo(dt); if (this.st === 'vem' && this.r.parou) { this.st = 'espera'; this.buzina(); this.aoChegar?.(); } if (this.st === 'vai' && this.r.parou) this.st = 'chegou';
  }
  buzina(n = 2) { const a = this.g.audio; for (let i = 0; i < n; i++) { a.toca?.('a_buzina', { v: 0.5, quando: i * 0.42 }); } }
  // F ao pé da carrinha
  sobe() { const p = this.g.player; if (p.emb || p.swim || !this.convite) return; if (this.v.speed > 0.8) { this.g.vida?.fala?.diz(this.v, 'Calma, deixa-me encostar!', 2, this.v.S.H + 0.35); return; } p.dropCable?.(); p.largaCoisa?.(); p.danca = false; this.g.n.m.telemovel?.fecha?.(); this.g.n.guiado = true; document.body.classList.add('boleia'); this.vista?.('sobe'); p.emb = new Passageiro(p, this.v, this); }
  sentou() { this.dentro = true; this.g.player.cam.t = null; }
  // Bate-se a porta de correr antes de andar
  fechaPorta() { this.v.asp?.fecha?.('ptd'); }
  saiu() { this.dentro = false; this.sossega(true); this.g.traffic.calmo = 1; if (this.st !== 'fim') { this.st = 'saiu'; this.m.junto(this.m.dorme(1.9).then(() => this.fechaPorta())); } }
  // F lá dentro: só se desce com a carrinha parada
  para() { if (this.st === 'chegou' || this.st === 'espera') { this.vista?.('desce'); desce(this.g.player); return; } if (this.g.time > (this.tp || 0)) { this.tp = this.g.time + 4; this.g.hud.diz?.(this.nome, 'Já paro. Falta pouco.', 2); } }
  parte(alvo) { this.st = 'vai'; this.v.ai.limit = 15; this.r.solta(); return this.r.vai(alvo.x, alvo.z, { so: 260 }); }
  get falta() { return this.st === 'chegou' ? 0 : this.r?.falta || 0; }
  // Só se quem joga pedir: escurece, o relógio anda, e volta-se a ver já perto do fim
  async salta() { const { g, m, r } = this; if (this.st !== 'vai' || r.falta < 95 || this.pulo) return; this.pulo = true; g.fade(1); await m.dorme(0.7); if (this.st === 'vai') { const h = r.falta / 2600; g.sky.hour = (g.sky.hour + h) % 24; g.sky.envT = 99; r.salta(46); g.player.pos.copy(this.v.pos); g.focus.copy(this.v.pos); g.player.cam.t = null; g.player.cam.yaw = atan2(this.v.fwd.x, this.v.fwd.z); } await m.dorme(0.35); g.fade(0); this.pulo = false; }
  // perto: ainda se está ao pé da carrinha, e ninguém precisa de chamar outra
  sossega(perto) { const g = this.g; if (perto) this.m.junto(this.m.espera(() => this.st === 'fim' || g.n.dentro || hypot(g.player.pos.x - this.v.pos.x, g.player.pos.z - this.v.pos.z) > 25).then(() => { g.n.guiado = false; })); else g.n.guiado = false; document.body.classList.remove('boleia'); }
  larga() { this.sossega(); this.g.traffic.calmo = 1; const v = this.v; if (!v) return; this.st = 'fim'; v.chamado = null; if (this.g.player.car === v && v.leva === this) this.g.player.exit(); v.leva = null; if (!v.removed && this.r) { try { this.r.larga(); } catch { /* já não há quem conduza */ } } }
}
