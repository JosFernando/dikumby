// Arrombar a porta de uma loja fechada, abrir a caixa do dinheiro com a gazua e tirar de lá as notas: o que se vê e o que se carrega.
// A fechadura é um jogo de reflexos inventado (um ponteiro a passar numa zona verde). Só se pede quando é preciso (js/mod/roubos.js).
import * as THREE from 'three';
import { Cena } from '../gente/assalto.js';
import { inclina } from '../gente/gestos.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { objecto } from '../gente/aderecos.js';
import { el } from '../nucleo.js';
import { gazua, peDeCabra } from './pecas.js';
import { dampAngle, smooth, wrapAngle } from '../util.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, random, floor } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = a => a[(random() * a.length) | 0], CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
const A = V(), B = V(), P = V(), D = V(), F = V(), L = V(), eixos = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); }, em = (o, R, f, l, h) => o.set(R.x + F.x * f + L.x * l, R.y + h, R.z + F.z * f + L.z * l);
export const CSS = `.trinco{position:absolute;left:73%;bottom:36%;transform:translateX(-50%);text-align:center;color:var(--salt);font:700 16px/1.2 var(--ui);text-shadow:0 1px 3px rgba(0,0,0,.8);pointer-events:none}
.trinco .d{position:relative;width:112px;height:112px;margin:0 auto 8px;border-radius:50%;background:radial-gradient(circle,#39434a 0 34%,#1a2227 35% 64%,rgba(12,20,25,.9) 65%);box-shadow:0 0 0 3px rgba(247,241,227,.75),0 6px 18px rgba(0,0,0,.5)}
.trinco .z,.trinco .p{position:absolute;inset:0;border-radius:50%}.trinco .z{-webkit-mask:radial-gradient(circle,transparent 0 44px,#000 45px);mask:radial-gradient(circle,transparent 0 44px,#000 45px)}
.trinco .p::before{content:'';position:absolute;left:50%;top:3px;width:5px;height:50px;margin-left:-2.5px;border-radius:3px;background:#ffe9c2;box-shadow:0 0 6px rgba(0,0,0,.7)}.trinco .p::after{content:'';position:absolute;left:50%;top:50%;width:15px;height:15px;margin:-7.5px;border-radius:50%;background:#ffe9c2}
.trinco p{display:flex;gap:7px;justify-content:center;margin:0 0 5px}.trinco p i{width:13px;height:13px;border-radius:50%;background:rgba(12,20,25,.85);box-shadow:0 0 0 2px rgba(247,241,227,.7)}.trinco p i.on{background:#6fd98a}.trinco.mau .d{animation:tmau .3s}.trinco.bom .d{animation:tbom .3s}@keyframes tmau{0%,60%{transform:translateX(-6px);box-shadow:0 0 0 3px #ff5a4a}30%{transform:translateX(6px)}}@keyframes tbom{0%{transform:scale(1.09);box-shadow:0 0 0 4px #7fe08a}}
.toque .trinco{bottom:112px}.toque .trinco .d{width:96px;height:96px}.toque .trinco .p::before{height:43px}.toque .trinco .z{-webkit-mask:radial-gradient(circle,transparent 0 37px,#000 38px);mask:radial-gradient(circle,transparent 0 37px,#000 38px)}`;
// Os testes acertam sempre, falham sempre ou jogam a sério (null)
export const obriga = { trinco: null };

// ---------- A fechadura: o ponteiro anda à roda e carrega-se quando passa no verde ----------
const VOLTA = [1.7, 1.9, 2.1, 2.3], LARGA = [1.05, 0.95, 0.85, 0.75];
export class Trinco {
  constructor(n, toque, quem = '') { this.n = n; this.i = 0; this.erros = 0; this.a = random() * 6; this.k = toque ? 1.22 : 1; const c = this.c = el('div', 'trinco'), d = el('div', 'd'); this.eZ = el('i', 'z'); this.eP = el('i', 'p'); d.append(this.eZ, this.eP); const p = el('p'); this.eI = Array.from({ length: n }, () => { const q = el('i'); p.append(q); return q; }); this.t = el('span', '', quem); c.append(d, p, this.t); document.querySelector('#hud').append(c); this.nova(); }
  nova() { const i = min(this.i, 3); this.w = LARGA[i] * this.k; this.v = VOLTA[i] * (this.i % 2 ? -1 : 1); this.z = this.a + Math.sign(this.v) * (1.9 + random() * 2.4); const g = q => (q * 180 / PI).toFixed(1); this.eZ.style.background = `conic-gradient(from ${g(this.z - this.w / 2)}deg,#5fd07a 0 ${g(this.w)}deg,transparent 0)`; }
  // Devolve 'bom', 'mau', 'feito' ou ''
  anda(dt, toca) {
    this.a += this.v * dt; this.eP.style.transform = `rotate(${(this.a * 180 / PI).toFixed(1)}deg)`; if (!toca) return ''; const ok = obriga.trinco ?? abs(wrapAngle(this.a - this.z)) < this.w / 2 + 0.05; this.c.classList.remove('bom', 'mau'); void this.c.offsetWidth; this.c.classList.add(ok ? 'bom' : 'mau'); if (!ok) { this.erros++; return 'mau'; } this.eI[this.i].className = 'on'; if (++this.i >= this.n) return 'feito'; this.nova(); return 'bom';
  }
  texto(t) { if (this.t.textContent !== t) this.t.textContent = t; }
  fecha() { this.c.remove(); }
}

const PLANO = { d: 2.15, a: 0.95, f: 50, s: 1 }, PORTA = { d: 2.5, a: 0.8, f: 52, s: 1 };
// ---------- Alguém a trabalhar com as duas mãos numa coisa que não se mexe ----------
class Obra extends Cena {
  // o: { pe: {x,z}, yaw, alvo: V }
  constructor(M, o, fim) { const p = M.g.player; super(p, { gone: false, st: 'idle', pos: o.alvo, escala: 0.0001 }, null, null); this.M = M; this.o = o; this.aoFim = fim; this.f = 'chega'; for (const k of [this.mE, this.mD]) k.v = 3; }
  get foco() { return this.o.alvo; } get plano() { return this.o.porta ? PORTA : PLANO; }
  la(dt, v = 2.6) { const p = this.p, R = p.pos, dx = this.o.pe.x - R.x, dz = this.o.pe.z - R.z, d = hypot(dx, dz), q = d > 1e-4 ? min(1 - Math.exp(-10 * dt), v * dt / d) : 0, m = p.desloca(dx * q, -2 * dt, dz * q); p.vel.set(0, 0, 0); p.speed = dt > 0 ? hypot(m.x, m.z) / dt : 0; p.yaw = dampAngle(p.yaw, d > 0.6 ? atan2(dx, dz) : this.o.yaw, 12, dt); return hypot(this.o.pe.x - R.x, this.o.pe.z - R.z); }
  corpo(dt, inc = 0, abre = 0.5) { const b = this.p.b; this.pose(dt, { olha: this.o.alvo }); if (this.w0 > 0.01) noCorpo(b, POSE.mexe, this.w0, this.g.time, 0.3); this.inc = (this.inc || 0) + (inc - (this.inc || 0)) * (1 - Math.exp(-9 * dt)); if (this.inc > 0.004) inclina(b, this.inc); this.fE = this.mE.faz(b, dt, abre); this.fD = this.mD.faz(b, dt, abre); }
  chega(dt) { const d = this.la(dt); this.corpo(dt); if ((d < 0.1 && abs(wrapAngle(this.o.yaw - this.p.yaw)) < 0.25) || this.ft > 1.3) this.comeca(); }
  // A gazua numa mão, a outra a fazer força
  fechadura(dt) {
    const g = this.g, n = g.n, M = this.M, T = this.T ||= new Trinco(this.o.pinos || 3, g.input.touch.on, this.dizG()), a = this.o.alvo; this.la(dt); eixos(this.p.yaw); if (!this.gz) { this.gz = gazua(g); g.scene.add(this.gz); } const m = this.torce = max(0, (this.torce || 0) - dt * 3), k = sin(this.t * 9) * 0.003;
    this.mD.vai(A.copy(a).addScaledVector(F, -0.055).addScaledVector(L, -0.015 + k), P.copy(L).addScaledVector(BAIXO, 0.5), D.copy(F).addScaledVector(L, 0.25), 14, 10); this.mE.vai(B.copy(a).addScaledVector(F, -0.035).addScaledVector(L, 0.05).addScaledVector(CIMA, -0.02 - 0.012 * m), P.copy(L).negate(), D.copy(F).addScaledVector(L, -0.4), 14, 10); this.corpo(dt, this.o.inc ?? 0.22);
    this.gz.position.copy(a).addScaledVector(F, -0.1).addScaledVector(L, k); this.gz.rotation.set(0.08 * m, this.p.yaw, sin(this.t * 5) * 0.12 + m * 0.6, 'YXZ'); this.gz.visible = this.ft > 0.25;
    const r = T.anda(dt, this.ft > 0.3 && n.accao('gazua', 'Rodar a gazua', { d: 0, sempre: true })); if (!r) return; this.torce = 1; if (r === 'mau') { g.audio.golpe?.('chapa', 0.12, a.x, a.y, a.z); if (T.erros % 2 === 0) { M.gasta('gazua'); g.audio.tone?.(2300, 1500, 0.07, 0.05, 'square'); if (!M.tem('gazua')) { g.hud.toast('A gazua partiu-se e não levas mais nenhuma', 'alerta'); this.larga(); return; } } T.texto(this.dizG(T.erros % 2)); return; }
    g.audio.tiro?.('recarga', a.x, a.y, a.z); if (r === 'feito') { T.fecha(); this.T = null; this.gz.removeFromParent(); this.gz = null; this.aberto(); }
  }
  dizG(torta) { const k = this.M.tem('gazua'); return torta ? 'A gazua está torta: mais uma e parte' : `Carrega no verde · ${k === 1 ? '1 gazua' : k + ' gazuas'}`; }
  // Acabar, bem ou mal, passa sempre por aqui
  remate(ok) { if (!this.acaba()) return; this.aoFim?.(ok, this.kz); }
  larga() { this.remate(false); }
  acaba() { this.T?.fecha(); this.T = null; this.gz?.removeFromParent(); this.gz = null; this.barra?.removeFromParent(); this.barra = null; this.maco?.removeFromParent(); this.maco = null; return super.acaba(); }
}

// ---------- A porta da rua ----------
class Porta extends Obra {
  constructor(M, o, com, fim) { super(M, { ...o, porta: true, pinos: 3, inc: 0.2 }, fim); this.com = com; }
  comeca() { this.muda(this.com === 'pe' ? 'forca' : 'fechadura'); }
  aberto() { const a = this.o.alvo; this.g.audio.porta?.('abre', a.x, a.y, a.z); this.remate(true); }
  // Três esticões: a ponta fica na frincha e é o cabo que anda
  forca(dt) {
    const g = this.g, t = this.ft, a = this.o.alvo; this.la(dt); eixos(this.p.yaw); if (!this.barra) { this.barra = peDeCabra(g); g.scene.add(this.barra); } const q = (t - 0.35) / 0.66, i = max(0, floor(q)), u = q - i, w = q < 0 ? 0 : u < 0.5 ? smooth(0, 0.5, u) : 1 - smooth(0.62, 0.95, u), ang = 0.12 + (0.62 + i * 0.1) * w;
    A.copy(F).multiplyScalar(-cos(ang)).addScaledVector(L, -sin(ang)).addScaledVector(CIMA, -0.1).normalize(); this.barra.position.copy(a); this.barra.lookAt(B.copy(a).add(A)); this.barra.visible = t > 0.12; const M1 = V().copy(a).addScaledVector(A, 0.34), M2 = V().copy(a).addScaledVector(A, 0.56); this.mE.vai(M1, BAIXO, D.copy(L).negate().addScaledVector(F, 0.3), 16, 11); this.mD.vai(M2, BAIXO, D.copy(L).addScaledVector(F, 0.3), 16, 11); this.corpo(dt, 0.12 + 0.16 * w, 0.4);
    if (q >= 0 && u > 0.48 && this.esti !== i) { this.esti = i; g.audio.golpe?.('chapa', 0.4 + i * 0.12, a.x, a.y, a.z); g.audio.ruido?.('o_fecho', 0.5); this.p.cam.shake = max(this.p.cam.shake || 0, 0.12 + i * 0.06); if (i > 1) { this.barra.removeFromParent(); this.barra = null; this.aberto(); } }
  }
}
export function porta(M, F0, com, fim) {
  const g = M.g, tx = F0.nz, tz = -F0.nx, w = min(0.42, (F0.w || 0.6) * 0.6), R = g.player.pos, s = (R.x - F0.x) * tx + (R.z - F0.z) * tz > 0 ? 1 : -1, y = R.y + (com === 'pe' ? 1.12 : 1.04), x = F0.x + tx * w * s, z = F0.z + tz * w * s, f = com === 'pe' ? 0.72 : 0.56;
  return g.player.emb = new Porta(M, { alvo: V(x, y, z), pe: { x: x + F0.nx * f, z: z + F0.nz * f }, yaw: atan2(-F0.nx, -F0.nz) }, com, fim);
}

// ---------- A caixa do dinheiro ----------
class Dinheiro extends Obra {
  // o: { alvo, pe, yaw, trancada, pinos, abre(k), pega(o, k), nota(o, i), leva(i), n, kz }
  constructor(M, o, fim) { super(M, o, fim); this.kz = 0; this.i = 0; this.k = 0; }
  comeca() { this.muda(this.o.trancada ? 'fechadura' : 'tampa'); }
  aberto() { this.muda('tampa'); }
  tampa(dt) { const o = this.o; this.la(dt); eixos(this.p.yaw); const k = smooth(0.18, 0.6, this.ft); if (k > 0 && !this.feito) { this.feito = true; this.g.audio.porta?.('cofre', o.alvo.x, o.alvo.y, o.alvo.z); } o.abre?.(this.k = k); this.segura(k); this.mD.solta(9); this.corpo(dt, 0.2); if (this.ft > 0.68) { this.muda('tira'); } }
  // Levanta a tampa e, com ela aberta, a mão fica na beira da caixa
  segura(k) { if (this.o.borda && (this.f === 'tira' || k > 0.55)) this.mE.vai(this.o.borda(A), P.copy(L).negate().addScaledVector(BAIXO, 0.4), D.copy(F).addScaledVector(BAIXO, 0.3), 14, 10); else if (this.o.pega) this.mE.vai(this.o.pega(A, k), P.copy(F).addScaledVector(BAIXO, 1 - k), D.copy(CIMA).multiplyScalar(k).addScaledVector(F, 1 - k * 0.6), 14, 10); else this.mE.vai(A.copy(this.o.alvo).addScaledVector(L, 0.24).addScaledVector(F, -0.06), BAIXO, F, 12, 9); }
  // Mão à nota, nota ao bolso. Andar para outro lado é ir-se embora com o que já está guardado
  tira(dt) {
    const o = this.o, g = this.g, seg = 0.62, u = this.ft / seg; this.la(dt); eixos(this.p.yaw); this.segura(1); o.nota(B, this.i); const mao = u < 0.5; if (mao) this.mD.vai(B, BAIXO, D.copy(F).addScaledVector(BAIXO, 0.5), 17, 12); else { em(A, this.p.pos, 0.13, -0.2, 0.98); this.mD.vai(A, P.copy(L), D.copy(BAIXO).addScaledVector(F, 0.3), 15, 12); }
    if (u > 0.42 && !this.maco) { this.maco = objecto(g, 'notas'); if (this.maco) this.p.b.bones[10].add(this.maco); o.leva?.(this.i); g.audio.ruido?.('o_papel', 0.4); } this.corpo(dt, mao ? 0.26 : 0.12, 0.4);
    if (u >= 1) { this.maco?.removeFromParent(); this.maco = null; this.i++; this.kz = Math.round(o.kz * this.i / o.n / 50) * 50; this.ft = 0; g.audio.ruido?.('o_pano', 0.35); if (this.i >= o.n) this.remate(true); }
  }
  larga() { if (this.f === 'tira' && this.maco) this.kz = Math.round(this.o.kz * (this.i + 1) / this.o.n / 50) * 50; this.remate(this.kz > 0); }
}
export const dinheiro = (M, o, fim) => { M.g.player.emb = new Dinheiro(M, o, fim); };

// ---------- Montar uma ferramenta no cofre: sai do saco, vai nas duas mãos até à porta e fica lá presa ----------
const LADO = { d: 2.05, a: 1.02, f: 50, s: 1 };
class Monta extends Obra {
  // o: { peca, alvo: onde fica, pe, yaw, tipo: 'berbequim' | 'carga', solta: já lá está, só se puxa, de: ponto no chão de onde se tira a peça, em vez do saco }
  constructor(M, o, fim) { super(M, o, fim); this.W = M.n.m.armas; this.arma = this.W?.id; if (this.arma && this.arma !== 'maos') this.W.escolhe('maos', 1); }
  get plano() { return LADO; }
  comeca() { this.muda(this.o.solta ? 'puxa' : 'saca'); }
  // Onde cada mão pega na peça, esteja ela onde estiver
  pega(q) { const berb = this.o.tipo === 'berbequim'; if (berb) { this.mD.vai(A.copy(q).addScaledVector(F, -0.35).addScaledVector(CIMA, -0.13).addScaledVector(L, -0.03), P.copy(L).addScaledVector(F, 0.35), D.copy(L).addScaledVector(F, 0.7), 16, 12); this.mE.vai(B.copy(q).addScaledVector(F, -0.25).addScaledVector(L, 0.075).addScaledVector(CIMA, -0.02), P.copy(L).negate(), D.copy(F).addScaledVector(BAIXO, 0.25), 16, 12); } else { this.mD.vai(A.copy(q).addScaledVector(F, -0.05).addScaledVector(L, -0.135), P.copy(L), D.copy(F).addScaledVector(CIMA, 0.5), 16, 12); this.mE.vai(B.copy(q).addScaledVector(F, -0.05).addScaledVector(L, 0.135), P.copy(L).negate(), D.copy(F).addScaledVector(CIMA, 0.5), 16, 12); } }
  // A mão direita vai atrás ao saco e volta com a peça
  saca(dt) { this.la(dt); eixos(this.p.yaw); const de = this.o.de; if (de) { this.w0 = smooth(0, 0.4, this.ft); this.mD.vai(A.copy(de).addScaledVector(CIMA, 0.1), BAIXO, D.copy(F).addScaledVector(BAIXO, 0.3), 12, 10); this.corpo(dt, 0.1); if (this.ft > 0.85) { this.p0 = this.o.peca.position.clone(); this.r0 = this.o.peca.rotation.clone(); this.g.audio.ruido?.('o_metal', 0.4); this.muda('leva'); } return; } em(A, this.p.pos, -0.12, -0.26, 1.08); this.mD.vai(A, P.copy(L), D.copy(F).negate().addScaledVector(BAIXO, 0.4), 13, 10); this.corpo(dt, 0.04); if (this.ft > 0.42) { this.g.audio.ruido?.('o_pano', 0.4); this.muda('leva'); } }
  leva(dt) { const o = this.o, k = smooth(0, 0.95, this.ft); this.la(dt); eixos(this.p.yaw); const q = o.peca.position; em(q, this.p.pos, 0.3, -0.1 * (1 - k), 1.0); q.lerp(o.alvo, smooth(0.25, 1, k)); const u = o.de ? smooth(0, 0.55, this.ft) : 1; if (u < 1) { q.lerpVectors(this.p0, A.copy(q), u); this.w0 = 1 - u; } o.peca.rotation.set(o.de ? this.r0.x * (1 - u) : 0, this.p.yaw + PI, o.de ? this.r0.z * (1 - u) : 0); o.peca.visible = !!o.de || this.ft > 0.06; this.pega(q); this.corpo(dt, 0.12 * k); if (this.ft > 0.98) { q.copy(o.alvo); this.g.audio.golpe?.('chapa', 0.3, q.x, q.y, q.z); this.muda('firma'); o.encosta?.(); } }
  // Fica um instante com as duas mãos: o berbequim já a morder, a carga a ser apertada contra a porta
  firma(dt) { const o = this.o, q = o.peca.position; this.la(dt); eixos(this.p.yaw); this.pega(q); this.corpo(dt, 0.2, 0.4); if (this.ft > (o.tipo === 'berbequim' ? 1 : 0.7)) this.remate(true); }
  puxa(dt) { const o = this.o, q = o.peca.position, u = this.ft, k = u > 0.35 && u < 1.25 ? max(0, sin((u - 0.35) / 0.9 * PI * 2)) : 0; this.la(dt); eixos(this.p.yaw); q.copy(o.alvo).addScaledVector(F, -0.045 * k); o.peca.rotation.z = k * 0.22; this.pega(q); this.corpo(dt, 0.2 - 0.14 * k, 0.4); if (k > 0.9 && !this.bat) { this.bat = 1; this.g.audio.ruido?.('o_metal', 0.5); this.g.fx.sparks({ x: q.x, y: q.y, z: q.z + 0.06 }, 4, { x: 0, z: 1 }); } else if (k < 0.3) this.bat = 0; if (u > 1.35) { q.copy(o.alvo); o.peca.rotation.z = 0; this.remate(true); } }
  acaba() { const r = super.acaba(); if (r && this.arma && this.arma !== 'maos') this.W.escolhe(this.arma, 1); return r; }
}
export const monta = (M, o, fim) => { M.g.player.emb = new Monta(M, o, fim); };

// ---------- De dia, com gente: mãos ao ar e a caixa aberta ----------
const PEDE = ['Isto é um assalto! Abre a caixa!', 'Ninguém se mexe! Quero a caixa aberta!', 'A caixa! Já!'], DA = ['Está bem, está bem! Já está aberta!', 'Calma! Leva tudo, leva!', 'Toma, toma! Só não magoes ninguém!'], GRITO = ['Aiué! Mamã!', 'É assalto! Baixa-te!', 'Socorro!'];
export async function ameaca(M, s, arma) {
  const g = M.g, n = g.n, p = g.player, W = n.m.armas, e = s.e, diz = (q, L) => { if (q && !q.gone) g.vida.fala.diz(q, pick(L), 2.4, 1.95); }; s.def.armas = true; if (W.id !== arma) W.escolhe(arma, 1); p.preso = true; let ok = false; for (const q of s.gente) g.vida.fala.cala?.(q); g.vida.fala.cala?.(e);
  try {
    const mira = p.forcaMira = V(e.pos.x, e.pos.y + 1.2, e.pos.z); p.vel.set(0, 0, 0); p.yaw = atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z); p.cam.yaw = p.yaw; p.cam.t = null; void mira; await n.espera(0.25); if (n.dentro !== s) return false; g.hud.say(n.nome(), pick(PEDE)); g.audio.voz?.('susto', e.pos.x, e.pos.y + 1.5, e.pos.z, e.mulher ? 1.2 : 0.4);
    n.daqui(0.45, () => { if (e.gone) return; e.larga?.(); e.senta = 0; e.mao = null; e.st = 'idle'; e.wt = 1e9; e.ia = () => ({ tx: 0, tz: 0, sp: 0, yaw: atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z), k: 7 }); e.poseExtra = { maosAoAr: 1 }; s.rende = e; }); s.gente.forEach((q, i) => { if (q === e || q.gone || q.officer) return; n.daqui(0.5 + i * 0.16, () => { if (q.gone || n.dentro !== s) return; diz(q, GRITO); if (q.senta) { q.poseExtra = { maosAoAr: 1 }; return; } q.larga?.(); q.face = false; q.st = 'cower'; q.t = 0; }); });
    await n.espera(1.25); if (n.dentro !== s) return false; diz(e, DA); await n.espera(1.05); ok = n.dentro === s && !g.dying && p.st === 'foot';
  } finally { p.preso = false; p.forcaMira = null; } if (ok) W.escolhe('maos', 1); return ok;
}
export const baixa = s => { const e = s.rende; s.rende = null; if (!e || e.gone) return; e.poseExtra = null; e.ia = null; e.face = false; e.st = 'cower'; e.t = 0; };

