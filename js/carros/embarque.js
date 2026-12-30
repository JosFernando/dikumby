// Entrar, sair, saltar em andamento e roubar, passo a passo: a pessoa vai até à porta, abre-a, mete uma perna, baixa a
// cabeça, senta-se e fecha. Quem vai ao volante reage: deixa-se puxar, rende-se, resiste ou arranca.
// Passagem é o movimento do corpo entre a rua e o banco; serve ao jogador, a quem é tirado do carro e a quem sai a discutir.
import * as THREE from 'three';
import { G } from '../physics.js';
import { carGeo } from '../carbody.js';
import { clamp, damp, dampAngle, lerp, smooth, wrapAngle } from '../util.js';
import { prepara, braco, perna } from '../veiculos/maos.js';
import { senta, levanta, lugar, tiraDe, pessoa } from './sentado.js';
import { despe } from '../gente/aderecos.js';
import { mao } from '../gente/maos.js';
const { sin, cos, abs, min, max, hypot, atan2, sign, PI, random } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), om = V(), mh = V(), Y = V(0, 1, 0), q1 = Q(), q2 = Q(), q3 = Q(), iq = Q(), pick = a => a[(random() * a.length) | 0], N = 17, sq = [Q(), Q(), Q()];
const rumoDe = v => atan2(v.fwd.x, v.fwd.z), tr = V();
// O rumo de um corpo que pode estar inclinado (o ângulo y de Euler engana quando se olha para trás)
const rumoR = R => { tr.set(0, 0, 1).applyQuaternion(R.quaternion); return atan2(tr.x, tr.z); };

// ---------- Fotografia de um corpo, medida a partir do carro ----------
const nova = () => ({ q: Array.from({ length: N }, Q), p: Array.from({ length: N }, () => V()), r: V(), pes: [V(), V()], y: 0, e: 1 });
export function foto(b, v, A = nova()) {
  const R = b.root, B = b.bones; R.updateMatrixWorld(true); iq.copy(v.rq).invert(); for (let i = 0; i < N; i++) { A.q[i].copy(B[i].quaternion); A.p[i].copy(B[i].position); }
  A.r.copy(R.position).sub(v.rp).applyQuaternion(iq); t1.set(0, 0, 1).applyQuaternion(R.quaternion).applyQuaternion(iq); A.y = atan2(t1.x, t1.z); A.e = R.scale.x; for (const k of [0, 1]) B[13 + k * 3].getWorldPosition(A.pes[k]).sub(v.rp).applyQuaternion(iq); return A;
}

// ---------- Portas ----------
export const nomePorta = (s, tras) => (tras ? 'pt' : 'pf') + (s > 0 ? 'e' : 'd');
const PUX = new Map();
// Onde a mão pega na porta fechada: [x (sem lado), y, z] do puxador de fora
export function puxador(v, k = 0) { const id = v.kind + k; let r = PUX.get(id); if (r) return r; const S = v.S, P = S.portas?.[k], u = carGeo(v.kind, 0).userData, z = P ? P[1] + (S.dPux ?? 0.13) + 0.085 : 0, y = u.deck ? u.deck(z) - (S.yPux ?? 0.125) : (u.lug?.[0]?.[1] ?? 0.6) + 0.25; PUX.set(id, r = [S.W / 2, y, z]); return r; }
// Um ponto da porta fechada, levado para onde a porta está agora
export function naPorta(v, nome, x, y, z, o) { const p = v.asp?.pecas.get(nome), D = p?.D; o.set(x, y, z); if (D) { if (D.correr) { o.x += D.s * 0.075 * min(1, p.a * 5); o.z -= D.L * max(0, p.a - 0.08) / 0.92; } else { o.x -= D.h[0]; o.z -= D.h[2]; o.applyQuaternion(q3.setFromAxisAngle(D.e, D.k * p.a)); o.x += D.h[0]; o.z += D.h[2]; } } return o.applyQuaternion(v.rq).add(v.rp); }
// Dá para fazer isto com este carro? (corpo inteiro lá dentro, com as rodas no chão)
export const anima = v => !v.boat && !v.assento && !v.remoto && v.asp?.n === 0 && v.up.y > 0.75 && !!lugar(v, 0);
// Lado por onde se entra: o de quem conduz, a não ser que lá esteja uma parede ou outro carro encostado
export function ladoDaPorta(g, v, s0 = 1, z = 0) { const tapa = s => { const w = t1.set(s, 0, 0).applyQuaternion(v.quat); if (g.phys.cast(v.pos.x, v.pos.y + 0.9, v.pos.z, w.x, w.y, w.z, v.S.W / 2 + 0.85, G.RAY_STATIC)) return true; v.world(t2.set(s * (v.S.W / 2 + 0.45), 0.4, z), t2); for (const o of g.vehicles) { if (o === v || o.removed || o.pos.distanceToSquared(t2) > 60) continue; const l = o.local(t2, t3); if (abs(l.x) < o.S.W / 2 + 0.2 && abs(l.z) < o.S.L / 2 + 0.2 && abs(l.y) < 2.5) return true; } return false; }; return !tapa(s0) ? s0 : !tapa(-s0) ? -s0 : 0; }
// Uma mão puxada para um ponto, se lá chegar
function maoEm(b, lado, alvo, k, cot = 0.3) { if (!(k > 0.01)) return; const B = b.bones; k *= 1 - smooth(0.6, 0.95, B[lado > 0 ? 5 : 8].getWorldPosition(om).distanceTo(alvo)); if (k < 0.01) return; braco(b, lado, B[lado > 0 ? 7 : 10].getWorldPosition(mh).lerp(alvo, k), cot); }

// ---------- O corpo entre a rua e o banco ----------
export class Passagem {
  // s: lado do carro (1 é o esquerdo); dentro: a entrar ou a sair; dur: segundos; porta: peça a que a mão de fora se agarra;
  // dobra: quanto se curva para caber; de: fotografia do princípio; eF: tamanho do corpo cá fora; livre: sem pés presos (motas, barcos)
  constructor(b, v, o = {}) { this.b = b; this.v = v; this.s = 1; this.k = 0; this.dentro = true; this.dur = 0.62; this.dobra = 0.5; this.t = 0; Object.assign(this, o); this.A = o.de || foto(b, v); this.T = nova(); this.eF = o.eF ?? (this.dentro ? this.A.e : b.root.scale.x); this.lp = this.A.r.clone(); this.lq = Q().copy(v.rq).invert().multiply(b.root.quaternion); const L = lugar(v, 0); this.alto = !this.livre && L && L.y > 0.9 ? L.chao : 0; b.pas = this; }
  get u() { return min(1, this.t / this.dur); }
  // Chamar depois de a pose de destino estar feita e a raiz no sítio de destino. Verdadeiro quando acaba
  aplica(dt) {
    const { b, v, A, T, s, dentro } = this, R = b.root, B = b.bones; this.t += dt; const u = this.u; if (!dentro) { R.scale.setScalar(this.eF); R.rotation.set(0, R.rotation.y, 0); }
    if (dentro && this.porta && !this.fechou && u > 0.6) { this.fechou = true; v.asp?.fecha(this.porta); } if (u >= 1) { this.larga(); this.fim?.(); return true; }
    foto(b, v, T); const F = dentro ? A : T, D = dentro ? T : A, w = dentro ? u : 1 - u, L = this.livre, lp = this.lp;
    // Caminho da raiz: primeiro ao longo do carro e para baixo (ou para cima, num camião), depois para dentro
    lp.set(lerp(F.r.x, D.r.x, smooth(L ? 0 : 0.2, 1, w)), lerp(F.r.y, D.r.y, smooth(0, this.alto ? 0.6 : 0.76, w)) + (L ? sin(PI * w) * L : 0), lerp(F.r.z, D.r.z, smooth(0.02, 0.8, w)));
    const y = L ? D.y + wrapAngle(F.y - D.y) * (1 - smooth(0, 0.8, w)) : dentro ? w < 0.55 ? s * 0.22 + wrapAngle(F.y - s * 0.22) * (1 - smooth(0, 0.55, w)) : lerp(s * 0.22, 0, smooth(0.55, 1, w)) : w > 0.5 ? lerp(s * 1.1, 0, smooth(0.5, 1, w)) : s * 1.1 + wrapAngle(F.y - s * 1.1) * (1 - smooth(0, 0.5, w));
    t1.set(0, 0, 1).applyQuaternion(v.rq); q1.setFromAxisAngle(Y, atan2(t1.x, t1.z) + y); q2.copy(v.rq).multiply(q3.setFromAxisAngle(Y, y)); R.quaternion.copy(q1.slerp(q2, smooth(0.15, 0.85, w))); this.lq.copy(v.rq).invert().multiply(R.quaternion); R.position.copy(lp).applyQuaternion(v.rq).add(v.rp); R.scale.setScalar(lerp(this.eF, D.e, smooth(0.3, 0.9, w)));
    // Pose: de uma para a outra, com o tronco dobrado a passar por baixo do tejadilho
    const kp = smooth(0.08, 0.86, w), c = this.dobra * sin(PI * clamp(w * 1.06, 0, 1)); for (let i = 0; i < N; i++) { B[i].quaternion.copy(F.q[i]).slerp(D.q[i], kp); B[i].position.lerpVectors(F.p[i], D.p[i], kp); }
    if (c > 0.001) { B[1].rotateX(c * 0.5); B[2].rotateX(c * 0.4); B[1].rotateZ(s * c * 0.42); B[4].rotateX(c * 0.12); } prepara(b); if (L) return false;
    // Pés: o de dentro entra primeiro e sai por último; cada um levanta-se por cima da soleira. Num camião o de fora passa pelo degrau
    const kk = smooth(0, 0.07, w) * (1 - smooth(0.93, 1, w)); for (const lado of [1, -1]) {
      const i = lado > 0 ? 0 : 1, dn = lado === -s, k = dn ? smooth(0.04, 0.5, w) : smooth(0.48, 0.97, w), a = F.pes[i], d = D.pes[i], j = 11 + i * 3; if (this.alto && !dn) { const m = smooth(0.12, 0.5, w), n = smooth(0.56, 0.97, w); t2.set(s * (v.S.W / 2 + 0.02), this.alto - 0.24, lerp(a.z, d.z, 0.3)); t1.lerpVectors(a, t2, m); t1.y += sin(PI * m) * 0.1; t1.lerp(d, n); t1.y += sin(PI * n) * 0.14; } else { t1.lerpVectors(a, d, k); t1.y += sin(PI * k) * (this.alto ? 0.2 : max(0.1, (v.S.sill || 0.2) * 0.45 + 0.09)); }
      t1.applyQuaternion(v.rq).add(v.rp); for (let n = 0; n < 3; n++) sq[n].copy(B[j + n].quaternion); perna(b, lado, t1, 0.12, -0.22 * k); if (kk < 1) for (let n = 0; n < 3; n++) B[j + n].quaternion.slerp(sq[n], 1 - kk);
    }
    // Mão de fora: na beira da porta ao meter-se lá dentro, no puxador de dentro para a fechar (ou para a empurrar ao sair)
    if (this.porta && v.asp?.tem(this.porta)) { const [px, py, pz] = puxador(v, this.k), beira = dentro ? smooth(0, 0.1, u) * (1 - smooth(0.3, 0.46, u)) : smooth(0.4, 0.55, u) * (1 - smooth(0.8, 1, u)), pega = dentro ? smooth(0.5, 0.64, u) * (1 - smooth(0.9, 1, u)) : 1 - smooth(0.2, 0.42, u); if (beira > 0.01) maoEm(b, s, naPorta(v, this.porta, s * px, py + 0.12, pz - 0.02, t2), beira); if (pega > 0.01) maoEm(b, s, naPorta(v, this.porta, s * (px - 0.12), py - 0.03, pz + 0.12, t2), pega); }
    return false;
  }
  // Volta a pôr o corpo onde vai a passagem, com o carro já no sítio em que se desenha
  poe() { const R = this.b.root, v = this.v; R.position.copy(this.lp).applyQuaternion(v.rq).add(v.rp); R.quaternion.copy(v.rq).multiply(this.lq); }
  larga() { const b = this.b, R = b.root; if (b.pas === this) b.pas = null; if (!this.dentro) { R.scale.setScalar(this.eF); R.rotation.set(0, rumoR(R), 0); } }
}

// ---------- Falas ----------
const F = {
  susto: ['Ei! O que é isso?!', 'Aiué, o meu carro!', 'Larga-me! Larga-me!', 'Socorro! Estão a roubar-me!', 'Não faz isso! É o carro do trabalho!', 'Epá, epá, epá!'],
  rende: ['Calma, calma! Leva o carro!', 'Não dispara! Já estou a sair!', 'Tá bom, tá bom! Fica com ele!', 'Leva tudo, só não me faz mal!'],
  luta: ['Aqui não, gatuno!', 'Este carro ainda está a crédito!', 'Tira a mão da minha porta!', 'Hoje não é o teu dia!'],
  foge: ['Gatuno! Nem penses!', 'Sai daí! Vou arrancar!', 'Fecha, fecha, fecha!', 'Comigo não!'],
  gente: ['Aiué, mamã!', 'Corre, corre, corre!', 'Eu desço já aqui!', 'Me deixa sair!', 'Paragem! Paragem!', 'Eh, o meu troco!'],
};
export const ditos = F;

// ---------- Roubo ----------
// O crime é o mesmo de sempre: conta mais se um agente viu, e muito mais se o carro é da polícia
export function crime(g, v) { const cop = v.S.police, viu = !cop && g.police.perto(v.pos); g.police.crime(cop ? 1.6 : viu ? 0.6 : 0.3, cop ? 'Roubaste um carro-patrulha' : 'Um agente viu o roubo', cop || viu); g.peds.scare(v.pos, 16); }
export const comCondutor = v => !!v.ai && v.driver === v.ai && !v.dead;
// Estacionado e fechado à chave: quase um em cada três, sempre os mesmos carros. Os velhos ficam abertos
export const fechado = v => !v.meu && !v.owned && !v.driver && !v.keep && !v.moved && !v.arrombado && !!v.temAlarme;
// O corpo de quem conduz, sentado, mesmo que ainda ninguém o tivesse visto de perto
function sentado(g, v) { const b = g.desenho.vol.corpo(v); if (!b.sent) senta(b, v, 0, 1 / 60, v.susto); return b; }
// Tira o motorista da cabeça do carro
function semDono(v) { const D = v.ai; D?.larga?.(); v.driver = null; v.ai = null; v.cond = null; v.hazard = false; v.susto = null; const c = v.ctl; c.throttle = c.brake = c.steer = 0; c.hand = 1; }
// Quem conduz sai pelo seu pé, com a porta a abrir. [x, z] onde fica de pé, no referencial do carro; devolve a pessoa
export function apeia(g, v, s, set = {}, { x, z, dur = 0.85, yaw = 1.2, dobra = 0.5, pose, fim } = {}) {
  const S = v.S, L = lugar(v, 0), b = sentado(g, v), de = foto(b, v), eF = b.sent.e, nome = nomePorta(s), p = v.world(t4.set(s * (x ?? S.W / 2 + 0.62), 0, z ?? (S.portas?.[0] ? S.portas[0][1] - 0.12 : L.z)), V()); p.y = g.city.ground(p.x, p.z);
  if (v.asp.tem(nome)) v.porta(nome, dur + 0.45, 1); const e = tiraDe(g, v, p, rumoDe(v) + s * yaw, { keep: true, st: 'idle', ...set }); if (!e) return null; new Passagem(e.b, v, { s, de, eF, dentro: false, dur, dobra, porta: v.asp.tem(nome) ? nome : null }); if (pose) e.poseExtra = pose; e.aposPose = (b, dt) => { if (!b.pas) { e.aposPose = null; return; } if (b.pas.aplica(dt)) { e.aposPose = null; fim?.(e); } }; return e;
}
// Alguém da rua, já ao pé da porta, abre-a, senta-se ao volante e fecha. fim(): já se pode arrancar
export function senta_se(g, e, v, s, fim) {
  const nome = nomePorta(s), tem = v.asp.tem(nome), H = V(), lado = s > 0 ? 'E' : 'D'; let t = 0, foi = false; if (tem) v.porta(nome, 9, 1); e.larga?.(); e.st = 'idle'; e.ia = (q, dt) => {
    t += dt; if (v.removed || v.driver) { e.b.segura(lado, null); e.ia = null; if (!foi) { foi = true; fim?.(false); } return; } const P = v.S.portas?.[0], w = v.world(t1.set(s * (v.S.W / 2 + 0.52), 0, P ? P[1] - 0.12 : 0.1), t1), k = 1 - Math.exp(-9 * dt); e.pos.x += (w.x - e.pos.x) * k; e.pos.z += (w.z - e.pos.z) * k; if (tem) { const m = puxador(v); e.b.segura(lado, naPorta(v, nome, s * m[0], m[1], m[2], H), 0.05); }
    if (t > 0.42 && !foi) { foi = true; const b = e.b; b.segura(lado, null); const de = foto(b, v); despe(b); e._b = null; g.peds.corpos--; g.peds.remove(e); (v.cond ||= { pele: 0, roupa: 0 }).P = { look: e.look, v: e.v, escala: e.escala }; v.entrando = true; const pronto = () => { if (!v.entrando) return; v.entrando = false; fim?.(true); }; g.desenho.vol.L.set(v, b); new Passagem(b, v, { s, de, porta: tem ? nome : null, dur: 0.75, fim: pronto }); g.n.daqui(1.3, pronto); } return { tx: 0, tz: 0, sp: 0, yaw: rumoDe(v) - s * PI / 2, k: 10 }; };
}
// Os passageiros saem a correr, uns atrás dos outros, pelo lado do passeio. Os que não cabem na conta saem sem se ver
const MAX = { movel: 1, baixa: 2, media: 3, alta: 5, ultra: 6 };
export function fogem(g, v, { espera = 0.15, anda = 0.32 } = {}) {
  const A = v.asp, L = A?.gente; if (!L?.length) return 0; const S = v.S, n = min(L.length, MAX[g.qname] ?? 2), vao = L.slice().sort((a, b) => a[0] - b[0]).slice(0, n); A.gente = L.filter(o => !vao.includes(o)).slice(0, n * 3); let k = 0; const corre = o => {
    const i = o[0], l = lugar(v, i); A.gente = A.gente.filter((q, j) => q !== o && j % 3 !== 0); if (v.removed || !l || A.n !== 0) return; const P = pessoa(g, v, o), correr = v.kind.startsWith('candongo') || S.portasBus, tras = !!S.portas?.[1] && l.z < S.portas[0][1] - 0.1, s = correr ? -1 : abs(l.x) < 0.12 ? (random() < 0.5 ? 1 : -1) : sign(l.x), nome = nomePorta(s, tras), Pt = S.portas?.[tras ? 1 : 0], z = S.portasBus ? S.portasBus[0] : Pt ? (correr && tras ? Pt[0] - 0.45 : Pt[1] - 0.1) : l.z, b = g.peds.tiraCorpo(P.look, P.v, P.escala);
    if (!senta(b, v, i, 1 / 60)) { g.peds.guarda(b); return; } const de = foto(b, v), eF = b.sent.e; levanta(b); if (A.tem(nome)) v.porta(nome, 1.4, 1); const p = v.world(t4.set(s * (S.W / 2 + 0.75), 0, z), V()); p.y = g.city.ground(p.x, p.z); const e = g.peds.recebe(b, p, rumoDe(v) + s * 1.4, { keep: true, st: 'idle', ia: () => ({ tx: 0, tz: 0, sp: 0 }) }); new Passagem(b, v, { s, de, eF, dentro: false, dur: 0.62, dobra: 0.6, porta: null });
    if (random() < 0.6) g.vida?.fala?.diz(e, pick(F.gente), 1.8); e.aposPose = (b, dt) => { if (b.pas && !b.pas.aplica(dt)) return; e.aposPose = null; e.ia = null; e.keep = false; if (v.speed > 3) { e.pos.copy(b.root.position); g.peds.hit(e, { x: v.vel.x * 0.8, y: 1, z: v.vel.z * 0.8 }); } else g.peds.assusta(e, v.pos, 1); }; };
  for (const o of vao) { const d = espera + anda * k++; if (g.n) g.n.daqui(d, () => corre(o)); else corre(o); } if (g.n) g.n.daqui(espera + anda * k + 0.1, () => { if (A.gente.length) A.gente = []; }); return n;
}

// ---------- Amigos em linha ----------
// A mesma passagem vista de fora: quem estava a pé senta-se, quem ia sentado sai, e a porta abre e fecha
function aoPe(b, v, i, P, m, px) {
  if (b.pas || !v || v.removed || v.asp?.n !== 0 || v.boat || v.assento || v.up.y < 0.75 || v.speed > 5) return null; const S = v.S, L = lugar(v, i); if (!L) return null; const l = v.local(P, t1), bus = S.portasBus, tras = !!S.portas?.[1] && L.z < S.portas[0][1] - 0.1, s = px ? px.s : bus ? -1 : i === 0 || abs(L.x) < 0.12 ? (l.x < 0 ? -1 : 1) : sign(L.x), Pt = S.portas?.[tras ? 1 : 0], z = bus ? bus[0] : Pt ? Pt[1] - 0.12 : L.z;
  if (hypot(l.x - s * (S.W / 2 + 0.55), l.z - z) > m) return null; const n = nomePorta(s, tras), porta = v.asp.tem(n) ? n : null, alto = L.y > 0.9; if (porta && !px) v.porta(porta, 1.15, 1); return { s, porta, dobra: alto ? 0.25 : clamp(0.5 + (1.42 - L.y - L.alto) * 1.1, 0.35, 0.9), dur: L.x * s < 0 ? 1 : 0.78 };
}
export function amigoEntra(b, v, i) { const o = aoPe(b, v, i, b.root.position, 2.4); if (o) new Passagem(b, v, o); }
// px: { s } se foi outra pessoa que o puxou cá para fora por esse lado (tirada.js)
export function amigoSai(b, P, px) { const { v, i, e } = b.sent, o = aoPe(b, v, i, P, px ? 5 : 2.8, px), de = o && foto(b, v); levanta(b); if (o) new Passagem(b, v, { ...o, ...(px && { porta: null, dur: 0.6, dobra: 0.85 }), de, eF: e, dentro: false }); }
// Debruçado para dentro do carro, com as mãos no ombro e no braço de quem lá está (o corpo B)
export function debruca(b, s, k, mao, B) { const O = b.bones; O[1].rotateX(k * 0.5); O[2].rotateX(k * 0.42); O[4].rotateX(-k * 0.35); prepara(b); if (!B || mao < 0.01) return; B.bones[s > 0 ? 5 : 8].getWorldPosition(t2); B.bones[s > 0 ? 6 : 9].getWorldPosition(t3); t2.y += 0.02; maoEm(b, -s, t2, mao, 0.35); maoEm(b, s, t3, mao, 0.35); }

// Já cá fora e parado: a mão de dentro encosta-se à porta e acompanha-a até fechar. Não prende ninguém: quem anda larga-a
function fechaCom(p, v, porta, s) {
  const H = V(), P = V(), D = V(0, 1, 0); let T = 0, w = 0; const eu = (b, dt) => {
    T += dt; const a = v.asp?.pecas.get(porta)?.a ?? 0, vai = T < 1.1 && a > 0.1 && p.speed < 0.6 && p.st === 'foot' && !p.emb && !p.car && !v.removed && !b.rag; w = damp(w, vai ? 1 : 0, vai ? 13 : 9, dt); if (!vai && w < 0.03) { if (p.gesticula === eu) p.gesticula = null; return; } if (v.removed || b.rag) return;
    const m = puxador(v); naPorta(v, porta, s * (m[0] + 0.012), m[1] + 0.1, m[2] - 0.05, H); naPorta(v, porta, s * (m[0] - 0.2), m[1] + 0.1, m[2] - 0.05, P).sub(H); D.set(sin(b.root.rotation.y) * 0.6, 1, cos(b.root.rotation.y) * 0.6); mao(b, s > 0 ? 'D' : 'E', H, w, P, D, 0.45);
  }; return eu;
}

// ---------- O jogador ----------
export const forca = { jeito: null }; // os testes escolhem aqui a reacção de quem é roubado
const PARADO = { speed: 0, firme: true };
export class Embarque {
  constructor(p, v, f = 'vai') {
    const g = p.game, I = g.input; this.p = p; this.v = v; this.g = g; this.f = f; this.ft = 0; this.t = 0; this.vida = p.health; this.preso = 0; this.tenta = 0; this.volta = 0; this.H = V(); this.m0 = hypot(I.moveX, I.moveY) > 0.4 ? atan2(I.moveX, I.moveY) : null; const S = v.S; this.bus = S.portasBus; this.z = this.bus ? S.portasBus[0] : S.portas?.[0] ? S.portas[0][1] - 0.13 : lugar(v, 0)?.z ?? v.assento?.[2] ?? 0; const l = v.local(p.pos, t1); this.s = v.assento ? (l.x < 0 ? -1 : 1) : this.bus ? -1 : ladoDaPorta(g, v, 1, this.z); const n = nomePorta(this.s || 1); this.porta = v.asp?.tem?.(n) ? n : null;
    if (f === 'vai' && comCondutor(v)) { this.jeito = forca.jeito || this.reage(); if (this.jeito !== 'foge') this.prende(); }
  }
  muda(f) { this.f = f; this.ft = 0; }
  // Como reage quem vai ao volante. Da primeira vez, e nas missões, deixa-se sempre puxar
  reage() { const g = this.g, v = this.v, D = v.ai, r = random(), A = g.n?.m.armas, T = g.stats.tut ||= {}; if (g.missions.run || !T.roubo) return v.S.portasBus ? 'rende' : 'puxa'; if (A?.visivel && A.a?.mun) return r < 0.8 ? 'rende' : 'foge'; if (v.S.portasBus) return 'rende'; if (v.S.police) return 'puxa'; const pode = D.mode === 'traffic' && !D.quem && !v.S.pesado && !(D.stop > 0); return r < 0.16 && pode ? 'foge' : r > 0.86 ? 'luta' : 'puxa'; }
  // O condutor trava, assustado. Se o roubo não for para a frente, volta ao trânsito
  prende() { const v = this.v, D = v.ai; if (!D || this.D) return; this.D = D; this.modo = D.mode; D.mode = 'park'; }
  devolve() { const D = this.D, v = this.v; this.D = null; v.susto = null; if (!D || v.removed || v.driver !== D) return; D.mode = this.modo; v.ctl.hand = 0; }
  // Largar a meio: a porta fecha-se, o carro volta à vida dele e quem ia a ser puxado cai
  larga() { const { p, v } = this; if (p.emb === this) p.emb = null; const b = p.b; b.segura('E', null); b.segura('D', null); this.devolve(); if (this.abriu && this.porta && !v.removed) v.asp?.fecha(this.porta); if (this.e && !this.caiu) this.cai(); }
  passo(dt, locked) {
    const { p, v, g } = this; this.t += dt; this.ft += dt; p.stam = clamp(p.stam + dt / 7, 0, 1); p.air = 0; if (this.f === 'sai' || this.f === 'salta') return this[this.f](dt); if (v.removed || v.dead || g.dying || p.agarrado || p.preso || p.guia || locked || p.health < this.vida - 3 || (v.driver && v.driver !== v.ai)) return this.larga(); this.vida = p.health; this[this.f](dt);
  }
  // Mexer noutra direcção, ou carregar outra vez em F, desiste
  desiste() { const I = this.g.input, m = hypot(I.moveX, I.moveY); if (this.t < 0.25) return false; if (I.pressed('KeyF')) return true; if (m < 0.3) { this.m0 = null; return false; } return this.m0 === null ? m > 0.5 : abs(wrapAngle(atan2(I.moveX, I.moveY) - this.m0)) > 1; }
  rumo(a = -PI / 2) { return rumoDe(this.v) + this.s * a; }
  pose(dt, s = PARADO) { const p = this.p, b = p.b; p.mostra(dt, s); const pa = Math.floor(b.ph / PI + 0.04); if (pa !== p.pa) { p.pa = pa; if (p.speed > 0.7) this.g.audio.step(''); } }
  // Encosta-se a um ponto do referencial do carro, virado para a
  encosta(dt, x, z, a, k = 12) { const p = this.p, P = p.pos, w = this.v.world(t1.set(this.s * x, 0, z), t1), q = 1 - Math.exp(-k * dt), m = p.desloca((w.x - P.x) * q, -2 * dt, (w.z - P.z) * q); p.vel.set(0, 0, 0); p.speed = dt > 0 ? hypot(m.x, m.z) / dt : 0; p.yaw = dampAngle(p.yaw, this.rumo(a), k, dt); }
  // ---- Ir até à porta ----
  vai(dt) {
    const { p, v, g, s } = this, I = g.input, P = p.pos, S = v.S; if (this.desiste() || v.speed > 7 || this.t > 7) return this.larga(); if (!s) return this.ja();
    const W = S.W / 2, H = S.L / 2, l = v.local(P, t1), lx = l.x, lz = l.z, ax = s * (W + (v.assento ? 0.32 : 0.5)), az = this.z, hx = W + 0.52, hz = H + 0.5; let tx = ax, tz = az, fim = true; if (lx * s < W - 0.05) { fim = false; if (abs(lz) > H + 0.12) { tx = s * hx; tz = sign(lz) * hz; } else { const e = this.volta ||= abs(hz - lz) + abs(hz - az) < abs(-hz - lz) + abs(-hz - az) ? 1 : -1; tx = (lx < 0 ? -1 : 1) * hx; tz = e * hz; } }
    const w = v.world(t2.set(tx, 0, tz), t2), dx = w.x - P.x, dz = w.z - P.z, d = hypot(dx, dz), vm = I.run && !p.estafado ? 5.8 : 4, q = fim ? min(vm, 0.9 + d * 4) : vm, yf = this.rumo(); if (fim && d < 0.2 && (v.assento || abs(wrapAngle(yf - p.yaw)) < 0.7)) return this.chega(dt);
    const k = q / max(d, 0.05); p.vel.x = damp(p.vel.x, dx * k, 11, dt); p.vel.z = damp(p.vel.z, dz * k, 11, dt); const m = p.desloca(p.vel.x * dt, -2 * dt, p.vel.z * dt); p.speed = hypot(m.x, m.z) / max(dt, 1e-3); p.yaw = dampAngle(p.yaw, fim && d < 0.6 ? yf : atan2(dx, dz), 12, dt); this.pose(dt, { speed: min(p.speed, 7), firme: true }); if (p.carroBate(dt)) return;
    // Preso num poste ou noutro carro: tenta a outra volta e, se já está perto, escorrega o que falta
    if (p.speed < q * 0.25 && this.ft > 0.35) this.preso += dt; else this.preso = max(0, this.preso - dt); if (this.preso > (fim && d < 1.3 ? 0.1 : 0.45)) { this.preso = 0; if (fim && d < 1.3) { this.de = P.clone(); this.muda('desliza'); } else if (this.tenta++ === 0 && !fim) { this.volta = -(this.volta || 1); } else this.ja(); }
  }
  desliza(dt) { const p = this.p, u = smooth(0, 0.3, this.ft), w = this.v.world(t1.set(this.s * (this.v.S.W / 2 + 0.5), 0, this.z), t1); p.pos.x = lerp(this.de.x, w.x, u); p.pos.z = lerp(this.de.z, w.z, u); p.pos.y = damp(p.pos.y, p.chaoEm(p.pos.x, p.pos.y, p.pos.z) + 0.02, 16, dt); p.rb.setTranslation({ x: p.pos.x, y: p.pos.y + 0.88, z: p.pos.z }, true); p.yaw = dampAngle(p.yaw, this.rumo(), 12, dt); p.speed = 0; this.pose(dt); if (this.ft > 0.3) this.chega(0); }
  // Sem caminho até à porta: entra-se como dantes, de uma vez
  ja() { const { p, v } = this; this.devolve(); p.emb = null; p.enter(v); }
  chega(dt) {
    const { p, v, g } = this; p.vel.set(0, 0, 0); if (v.assento) return this.entra(); if (!anima(v)) return this.ja(); if (comCondutor(v)) { if (this.jeito === 'rende') { this.muda('rende'); this.rende(dt); return; } v.susto = { olha: this.s * 1.15 }; } if (!this.porta) { this.muda(comCondutor(v) ? 'puxa' : 'espera'); this.pose(dt); return; } this.muda('abre'); this.abre(dt);
  }
  espera(dt) { this.encosta(dt, this.v.S.W / 2 + 0.45, this.z, -PI / 2); this.pose(dt); if (this.ft > 0.06) this.entra(); }
  // ---- Abrir ----
  abre(dt) {
    const { p, v, g, s, porta } = this, m = puxador(v), a = v.asp.pecas.get(porta)?.a ?? 0, lado = s > 0 ? 'E' : 'D'; if (!this.abriu && this.desiste()) return this.larga(); if (v.speed > 2.5) return this.larga();
    this.encosta(dt, v.S.W / 2 + 0.5 + a * 0.1, this.z - a * 0.06, -PI / 2 + 0.12); naPorta(v, porta, s * m[0], m[1], m[2], this.H); p.b.segura(lado, this.H, 0.05); this.pose(dt); if (this.ft < 0.17) return;
    if (!this.abriu) { if (this.jeito === 'foge' && comCondutor(v)) return this.arranca(); if (fechado(v)) return this.muda('vidro'); this.abriu = true; v.porta(porta, 9, 1); return; }
    if (a > 0.7 || this.ft > 0.75) { p.b.segura(lado, null); this.muda(comCondutor(v) ? (this.jeito === 'luta' ? 'luta' : 'puxa') : 'entra'); if (this.f === 'entra') this.entra(); }
  }
  // Fechado à chave: a porta não cede, parte-se o vidro, mete-se a mão e abre-se por dentro
  vidro(dt) {
    const { p, v, g, s, porta } = this, t = this.ft, b = p.b, m = puxador(v), lado = s > 0 ? 'E' : 'D', vz = nomePorta(s).replace('p', 'v_'); this.encosta(dt, v.S.W / 2 + 0.52, this.z + 0.12 * smooth(0.3, 0.5, t), -PI / 2 + 0.1); const H = naPorta(v, porta, s * (t > 0.75 ? m[0] - 0.14 : m[0] + (t < 0.32 ? abs(sin(t * 40)) * 0.03 : 0)), t > 0.75 ? m[1] + 0.02 : m[1], m[2] + (t > 0.75 ? 0.1 : 0), this.H);
    if (t < 0.32) { b.segura(lado, H, 0.05); if (!this.abana) { this.abana = true; g.audio.golpe?.('chapa', 0.22, v.pos.x, v.pos.y, v.pos.z); } } else if (!this.murro) { this.murro = true; b.segura(lado, null); naPorta(v, porta, s * (m[0] - 0.05), m[1] + 0.3, m[2] + 0.12, this.J = V()); b.toca(s > 0 ? 'ganchoD' : 'gancho', { cola: 0.08, alvo: this.J }); } else if (t > 0.56 && !this.partiu) { this.partiu = true; v.arrombado = true; v.asp.parte(vz); if (v.temAlarme) { v.alarme = 10; } const viu = g.police.perto(v.pos); g.police.crime(viu ? 0.5 : 0.18, viu ? 'Um agente viu-te partir o vidro' : 'Partiram o vidro de um carro', viu); g.peds.scare(v.pos, 6); p.cam.shake = max(p.cam.shake, 0.25); }
    if (t > 0.78) b.segura(lado, H, 0.02); this.pose(dt); if (t > 1.15) { this.abriu = true; this.gazua = true; v.porta(porta, 9, 1); this.muda('abre'); }
  }
  // ---- Sentar ----
  entra() {
    const { p, v, s } = this, b = p.b; b.segura('E', null); b.segura('D', null); b.para(0); this.devolve(); const M = v.assento, de = foto(b, v), L = lugar(v, 0), baixo = L ? L.y + L.alto + (L.y > 0.9 ? 9 : 0) : 9; p.emb = null; new Passagem(b, v, M ? { s, de, livre: 0.14, dobra: 0.12, dur: 0.42 } : { s, de, porta: this.porta, dur: (L.x * s < 0 ? 0.95 : 0.72) + (L.y > 0.9 ? 0.12 : 0), dobra: L.y > 0.9 ? 0.3 : clamp(0.55 + (1.42 - baixo) * 1.1, 0.4, 0.95) }); if (this.gazua) v.semChave = this.g.time + 1.75; p.passa = v; p.enter(v, true); p.passa = null; p.poeNoCarro(1 / 60);
  }
  // ---- Puxar quem conduz ----
  // Inclina-se lá para dentro; as mãos vão ao ombro e ao braço da vítima
  agarra(dt, k, mao, B = this.corpo()) { this.pose(dt); debruca(this.p.b, this.s, k, mao, B); }
  corpo() { const g = this.g; return this.e ? this.e._b : comCondutor(this.v) ? sentado(g, this.v) : null; }
  diz(L, seg = 2) { const g = this.g, e = this.e; if (random() < 0.85) g.vida?.fala?.diz(e || { pos: this.v.pos }, pick(L), seg, e ? undefined : this.v.S.H + 0.3); }
  puxa(dt) {
    const { p, v, g, s } = this, W = v.S.W / 2, t = this.ft, zs = lugar(v, 0).z, m0 = 0.3; if (!this.e) {
      if (!comCondutor(v)) { this.muda('entra'); return this.entra(); } if (!this.gritou) { this.gritou = true; this.diz(F.susto); } this.encosta(dt, W + 0.42, min(zs - 0.1, this.z + 0.34), -1.25); this.agarra(dt, 0.95 * smooth(0, 0.24, t), smooth(0.06, 0.26, t)); if (t < m0) return;
      v.susto = null; (g.stats.tut ||= {}).roubo = 1; const alto = lugar(v, 0).y > 0.9; crime(g, v); this.e = apeia(g, v, s, { ia: () => ({ tx: 0, tz: 0, sp: 0 }) }, { x: W + (alto ? 0.95 : 1.02), z: zs - 0.92, dur: alto ? 0.8 : 0.72, yaw: 1.9, dobra: 0.85, pose: { agarrado: 1, luta: 1 } }); if (v.asp.pecas.get(this.porta)) v.porta(this.porta, 9, 1); semDono(v); this.D = null; this.ft = m0; if (!this.e) { this.muda('entra'); return this.entra(); } return;
    }
    const u = (t - m0) / 0.72; this.encosta(dt, lerp(W + 0.42, W + 0.72, smooth(0, 0.5, u)), lerp(min(zs - 0.1, this.z + 0.34), zs + 0.2, smooth(0, 0.7, u)), lerp(-1.25, -2.75, smooth(0.1, 0.9, u)), 10); this.agarra(dt, 0.95 * (1 - smooth(0.05, 0.6, u)) - 0.12 * smooth(0.4, 0.8, u), 1 - smooth(0.8, 0.95, u)); if (u > 0.82 && !this.caiu) this.cai(); if (u > 1.02) { fogem(g, v); this.entra(); }
  }
  // Larga a vítima: cai de lado, meio metro para trás do carro
  cai() { const { v, g, s, e } = this, b = e._b; this.caiu = true; if (e.gone || e.st === 'rag') return; if (b) { e.pos.x = b.root.position.x; e.pos.z = b.root.position.z; e.yaw = rumoR(b.root); b.pas?.larga(); } e.aposPose = null; e.poseExtra = null; e.ia = null; e.keep = false; e.long = true; const L = t1.set(s, 0, 0).applyQuaternion(v.rq), f = v.fwd; g.peds.hit(e, { x: L.x * 1.7 - f.x * 1.2, y: 0.9, z: L.z * 1.7 - f.z * 1.2 }, { x: L.x * 0.5, y: 0.1, z: L.z * 0.5 }, { zona: 'tronco', tensao: 0.95 }); g.audio.golpe?.('corpo', 0.4, e.pos.x, e.pos.y, e.pos.z); g.n?.avisa('roubouCarro', v, e); }
  // Resiste: um bocado de luta à porta, empurra quem o quer tirar e sai para brigar
  luta(dt) {
    const { p, v, g, s } = this, W = v.S.W / 2, t = this.ft, zs = lugar(v, 0).z; if (!comCondutor(v)) return this.larga(); if (!this.gritou) { this.gritou = true; this.diz(F.luta, 2.2); v.susto = { olha: s * 1.2, luta: p.pos, s }; } const q = sin(t * 19) * 0.12 * smooth(0.2, 0.4, t); this.encosta(dt, W + 0.44 - q * 0.6, min(zs - 0.1, this.z + 0.34), -1.25 + q); this.agarra(dt, 0.8 * smooth(0, 0.24, t) + q, smooth(0.06, 0.26, t)); if (t > 0.3 && !this.apitou) { this.apitou = true; if (g.aiHorn !== undefined) g.aiHorn = max(g.aiHorn || 0, 0.7); p.cam.shake = max(p.cam.shake, 0.3); } if (t < 1.05) return;
    (g.stats.tut ||= {}).roubo = 1; const D = v.ai, C = g.n?.m.combate, L = V(s, 0, 0).applyQuaternion(v.rq); v.susto = null; const e = apeia(g, v, s, { ia: () => ({ tx: 0, tz: 0, sp: 0 }) }, { dur: 0.7, yaw: 1.5, z: zs - 0.45, x: W + 0.75, fim: e => { e.ia = null; e.keep = false; C?.hostil?.(e, { alvo: p, coragem: 0.9, forca: 0.9, fala: true }); } }); semDono(v); this.D = null; p.emb = null; p.b.segura('E', null); p.b.segura('D', null); p.empurrao(L.x * 3.4, L.z * 3.4); p.b.toca('cambaleia', { cola: 0.07 }); p.hurt(4); g.audio.golpe?.('soco', 0.6, p.pos.x, p.pos.y + 1.2, p.pos.z); g.police.crime(0.2, 'Confusão com um condutor', false); if (e) g.peds.scare(v.pos, 9);
  }
  // Arranca com a mão de quem rouba ainda no puxador
  arranca() { const { p, v, g, s } = this, D = v.ai, L = t1.set(s, 0, 0).applyQuaternion(v.rq); this.devolve(); D.medo = g.time + 9; D.stop = 0; v.hazard = false; v.ctl.hand = 0; this.diz(F.foge); p.emb = null; p.b.segura('E', null); p.b.segura('D', null); p.empurrao(L.x * 1.8 + v.fwd.x * 0.9, L.z * 1.8 + v.fwd.z * 0.9); p.b.toca('cambaleia', { cola: 0.07, espelho: s < 0 }); g.audio.golpe?.('chapa', 0.3, v.pos.x, v.pos.y, v.pos.z); g.police.crime(0.1, 'Tentativa de roubo', false); }
  // Com uma arma apontada: abre a porta, sai de mãos no ar, afasta-se e corre
  rende(dt) {
    const { p, v, g, s } = this, W = v.S.W / 2, t = this.ft, zs = lugar(v, 0).z, A = g.n?.m.armas?.a, longa = !!A?.longa || /cacadeira|espingarda/.test(A?.tipo), arma = !!A?.mun && g.n.m.armas.visivel; if (!this.e && !comCondutor(v)) return this.larga(); this.encosta(dt, W + 1.45, this.z - 0.25, -PI / 2 + 0.15, 7); this.pose(dt, { ...PARADO, speed: p.speed > 0.4 ? p.speed : 0, ...(!arma ? null : longa ? { fuzil: 1 } : { pistola: 1 }) }); if (t > 0.12 && !this.gritou) { this.gritou = true; this.diz(F.rende, 2.4); v.susto = { olha: s * 1.2 }; } if (t < 0.6) return;
    if (!this.e) { (g.stats.tut ||= {}).roubo = 1; crime(g, v); this.e = apeia(g, v, s, { ia: () => ({ tx: 0, tz: 0, sp: 0 }) }, { x: W + 0.68, z: zs - 1, dur: 0.95, yaw: 1.4, pose: { maosAoAr: 1 }, fim: e => g.n.daqui(0.35, () => { if (e.gone || e.st === 'rag') return; e.poseExtra = null; e.ia = null; e.keep = false; g.peds.assusta(e, p.pos, 1); g.n.avisa('roubouCarro', v, e); }) }); this.caiu = true; if (this.porta) v.porta(this.porta, 9, 1); this.abriu = true; semDono(v); this.D = null; fogem(g, v, { espera: 0.5 }); if (!this.e) return this.larga(); } if (t > 1.5) { this.jeito = null; this.muda('vai'); this.t = 0; }
  }
  // ---- Sair ----
  sai(dt) { const { p } = this, I = this.g.input; p.vel.set(0, 0, 0); p.desloca(0, -2 * dt, 0); p.speed = 0; p.grounded = true; this.pose(dt); const P = p.b.pas, anda = hypot(I.moveX, I.moveY) > 0.3; if (!P || (P.u > 0.7 && anda)) { p.emb = null; if (!anda && this.porta && !p.gesticula) p.gesticula = fechaCom(p, this.v, this.porta, this.s); } }
  // Saltar em andamento: atira-se de lado e, já no chão, rebola (ou cai desamparado, se ia depressa)
  salta(dt) {
    const { p, v, g, s } = this, W = v.S.W / 2, U = this.U; p.pos.copy(v.world(t1.set(s * (W + 0.75), 0, this.zl), t1)); const h = p.chaoEm(p.pos.x, p.pos.y + 0.3, p.pos.z); p.pos.y = max(h, p.pos.y - 0.4) + 0.02; p.rb.setTranslation({ x: p.pos.x, y: p.pos.y - 600, z: p.pos.z }, false); p.yaw = rumoDe(v) + s * 0.7; p.speed = 0; p.mostra(dt, { speed: 0, air: true, vy: -3 }); if (p.b.pas) return; p.emb = null; const L = t1.set(s, 0, 0).applyQuaternion(v.rq); U.set(v.vel.x * 0.93 + L.x * 2.3, 0, v.vel.z * 0.93 + L.z * 2.3); const V0 = hypot(U.x, U.z); p.grounded = true; p.capsula(); g.fx.poeira?.(p.pos, 5, 0.8); if (V0 < 10.5) { p.vel.copy(U); p.yaw = atan2(U.x, U.z); p.rolaT = 0.78; p.rolaX = U.x / V0; p.rolaZ = U.z / V0; p.rolaV = V0; p.rolaN = V0 > 6.5 ? 1 : 0; p.carroT = g.time + 1.3; p.b.toca('rola', { cola: 0.12 }); p.hurt(max(0, V0 - 4) * 1.5); g.audio.golpe?.('corpo', 0.5, p.pos.x, p.pos.y, p.pos.z); p.cam.shake = max(p.cam.shake, 0.4); } else { p.ragdoll(V(U.x, 0.9, U.z), null, { tensao: 0.9, min: 1, tomba: 5 }); p.hurt(min(34, (V0 - 8) * 2)); }
  }
}
// F ao volante: sai pela porta, ou atira-se se o carro vai a andar
export function sair(p) {
  const g = p.game, v = p.car, S = v.S, sp = v.speed, z0 = S.portasBus ? S.portasBus[0] : S.portas?.[0] ? S.portas[0][1] - 0.13 : null; if (v.remoto || v.boat || v.assento || !anima(v) || !p.b.sent || p.b.sent.v !== v) { const M = !v.boat && !v.remoto && v.assento && sp < 5, de = M && foto(p.b, v); p.exit(); if (de && p.st === 'foot' && !p.car) { new Passagem(p.b, v, { s: v.local(p.pos, t1).x < 0 ? -1 : 1, de, dentro: false, livre: 0.12, dobra: 0.15, dur: 0.42, eF: p.b.root.scale.x }); p.emb = new Embarque(p, v, 'sai'); } return; }
  const L = lugar(v, 0), s = S.portasBus ? -1 : ladoDaPorta(g, v, 1, z0 ?? L.z); if (!s) return p.exit(); const b = p.b; if (b.pas) b.pas = null; const de = foto(b, v), eF = b.sent.e, E = new Embarque(p, v, sp < 3 ? 'sai' : 'salta'), porta = E.porta = v.asp.tem(nomePorta(s)) ? nomePorta(s) : null, alto = L.y > 0.9, baixo = L.y + L.alto; E.s = s; E.zl = L.z + 0.1; if (sp < 3) { if (porta) v.porta(porta, 1.05, 1); p.passa = v; p.exit({ s, x: S.W / 2 + 0.55, z: z0 ?? L.z, yaw: s * 1.15 }); p.passa = null; new Passagem(b, v, { s, de, eF, dentro: false, porta, dur: (L.x * s < 0 ? 1 : 0.78) + (alto ? 0.1 : 0), dobra: alto ? 0.25 : clamp(0.5 + (1.42 - baixo) * 1.1, 0.35, 0.9) }); }
  else { if (porta) v.porta(porta, 0.9, 1); p.passa = v; p.exit({ s, x: S.W / 2 + 0.75, z: E.zl, yaw: s * 0.7, salta: true }); p.passa = null; E.U = V(); p.capsula(true); new Passagem(b, v, { s, de, eF, dentro: false, porta: null, dur: 0.3, dobra: 0.9 }); } p.emb = E;
}
