// As mãos numa cantina, passo a passo: abrir o saco de pano, correr o vidro do frigorífico, tirar e pôr de volta, pousar
// tudo no balcão, pagar de mão em mão e levar. E a caixa assaltada: a ameaça, a gaveta, as notas para dentro de um saco.
import * as THREE from 'three';
import { maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { objecto } from '../gente/aderecos.js';
import { Barra } from '../gente/guia.js';
import { Assalto, Cena, Leva } from '../gente/assalto.js';
import { ALTO } from '../interior.js';
import { clamp, damp, dampAngle, smooth, wrapAngle, fmtKz } from '../util.js';
import { COISA, naMao, sacoDePano, ASA, FUNDO } from './lista.js';
import { SITIO, TAMPO, VIDRO, FR0 } from './sala.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, random } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = a => a[(random() * a.length) | 0], CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
const A = V(), P = V(), D = V(), F = V(), L = V(), Q = V(), PLANO = { d: 2.35, a: 0.98, f: 52, s: 1 }, PRAT = { d: 2.1, a: 0.8, f: 56, s: -1 };
const eixos = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); }, em = (o, R, f, l, h) => o.set(R.x + F.x * f + L.x * l, R.y + h, R.z + F.z * f + L.z * l);
// Um saco de plástico pende a direito, esteja a mão como estiver
const QP = new THREE.Quaternion(), QY = new THREE.Quaternion(), pende = (m, y) => { if (!m?.parent) return; m.parent.getWorldQuaternion(QP); m.quaternion.copy(QP.invert()).multiply(QY.setFromAxisAngle(CIMA, y)); };
// Os testes obrigam a um desfecho da caixa: 'da' ou 'nega'
export const obriga = { jeito: null };
export const FALA = {
  tudo: ['É tudo?', 'Mais alguma coisa?', 'Deixa ver o que levas.'], obrigado: ['Obrigado! Volta sempre.', 'Kuia bué. Volta sempre!', 'Vai com Deus. Até amanhã!'],
  pede: ['Isto é um assalto! Abre a caixa!', 'A caixa! Já! Mete tudo no saco!', 'Ninguém se mexe! Abre a caixa!'], depressa: ['Depressa!', 'Tudo! As notas grandes também!', 'Mais rápido!'], sai: ['Ninguém sai daqui durante cinco minutos!', 'Quietos! Ninguém viu nada!'],
  da: ['Calma, calma! Eu abro!', 'Está bem, está bem… é só isto que há.', 'Leva, leva! Não faças mal a ninguém!'], nega: ['Aqui não! Sai da minha loja!', 'Nesta casa trabalha-se! Fora!', 'Comigo não! Rua!'], falta: ['Falta-te kumbu. Deixa aí alguma coisa.', 'Isto não chega, meu bem. Tira alguma coisa do saco.'],
};

// ---------- O saco de pano: na mão esquerda, no balcão ou dobrado no bolso ----------
export class Saco {
  constructor(g) { this.g = g; this.mE = new Leva('E'); this.mD = new Leva('D'); this.mE.corpo = this.mD.corpo = true; this.m = null; this.aberto = false; this.k = 0; this.pouso = null; this.sw = 0; this.braco = (b, dt) => this.leva(b, dt); }
  // Sai do bolso e abre-se; volta a ficar pequeno quando se fecha
  abre() { if (this.aberto) return; const g = this.g; if (!this.m) { this.m = new THREE.Mesh(sacoDePano(), g.M.prop); this.m.name = 'saco de pano'; this.m.receiveShadow = true; g.scene.add(this.m); } this.aberto = true; this.pouso = null; this.k = 0; this.segue(); g.audio.burst?.(0.12, 1800, 700, 0.06, 'bandpass', 0.7); }
  fecha(ja) { this.aberto = false; this.pouso = null; if (ja) { this.k = 0; this.mE.on = this.mD.on = false; this.mE.w = this.mD.w = 0; const p = this.g.player; if (p.aposPose && (p.aposPose === this.braco || p.aposPose === this.arr)) { p.aposPose = null; maoLivre(p.b, 'E'); maoLivre(p.b, 'D'); } this.arr = null; } this.desenha(0); }
  // Enquanto quem joga anda, é este o gesto que corre depois da pose
  segue() { const p = this.g.player; if (!p.aposPose) p.aposPose = this.braco; }
  pendura(b, k = 15) { eixos(b.root.rotation.y); em(A, b.root.position, 0.03, 0.27, 0.8); this.mE.vai(A, P.copy(L).negate(), D.copy(BAIXO).addScaledVector(F, 0.12), k, 9); }
  // À frente da barriga, de boca aberta, para lá meter uma coisa
  oferece(b, k = 12) { eixos(b.root.rotation.y); em(A, b.root.position, 0.34, 0.17, 1.16); this.mE.vai(A, P.copy(CIMA).addScaledVector(L, -0.3), D.copy(F).addScaledVector(L, -0.15), k, 11); }
  leva(b, dt) {
    const p = this.g.player; if (b.rag || p.car || p.emb) { if (p.aposPose === this.braco && b.rag) p.aposPose = null; return; } if (this.aberto && !this.pouso) this.pendura(b, 13); else this.mE.solta(8); this.mD.solta(8); this.mE.faz(b, dt); this.mD.faz(b, dt); if (!this.aberto && !this.mE.uso && !this.mD.uso && p.aposPose === this.braco) p.aposPose = null;
  }
  // No fim de cada fotograma, com os corpos já no sítio
  desenha(dt) {
    const m = this.m; if (!m) return; const g = this.g, p = g.player, b = p.b; this.k = damp(this.k, this.aberto ? 1 : 0, 11, dt); const ve = this.k > 0.03 && !b.rag && !p.car && (this.pouso || b.root.visible); m.visible = !!ve; if (!ve) return; const e = 0.25 + 0.75 * this.k;
    if (this.pouso) { m.position.copy(this.pouso); m.rotation.set(0, this.pouso.yaw, 0); m.scale.setScalar(1); return; }
    b.bones[7].localToWorld(Q.set(-0.018, -0.085, 0)); this.sw = damp(this.sw, clamp(p.speed * 0.05, 0, 0.3), 6, dt); this.vira = damp(this.vira ?? 0, this.mE.d.y < -0.5 ? PI / 2 : 0, 9, dt); m.scale.setScalar(e); m.position.set(Q.x, Q.y - ASA * e, Q.z); m.rotation.set(sin(b.ph * 2) * 0.1 * min(1, p.speed / 3) + this.sw * 0.35, p.yaw + this.vira, 0, 'YXZ');
  }
  poe(q, yaw) { this.pouso = q.clone(); this.pouso.yaw = yaw; this.g.audio.golpe?.('corpo', 0.12, q.x, q.y, q.z); }
  agarra() { this.pouso = null; }
}

// ---------- Cenas de loja: o corpo de quem joga vai a um ponto da sala, com o saco na mão ----------
export class NaLoja extends Cena {
  constructor(p, L, s, e, fim) { super(p, e, L, fim); this.L = L; this.s = s; this.saco = L.saco; this.mE = L.saco.mE; this.mD = L.saco.mD; }
  S(o, x, y, z) { return o.set(this.s.O.x + x, ALTO + y, this.s.O.z + z); }
  passo(dt, locked) { if (this.t > 0.35 && this.g.input.hit.KeyE) { this.g.input.hit.KeyE = 0; this.rapido = 2.2; } super.passo(dt * (this.rapido || 1), locked); }
  ate(dt, x, z, yaw, v = 2.7) { const p = this.p, R = p.pos, dx = this.s.O.x + x - R.x, dz = this.s.O.z + z - R.z, d = hypot(dx, dz), q = d > 1e-4 ? min(1 - Math.exp(-10 * dt), v * dt / d) : 0, m = p.desloca(dx * q, -2 * dt, dz * q); p.vel.set(0, 0, 0); p.speed = dt > 0 ? hypot(m.x, m.z) / dt : 0; p.yaw = dampAngle(p.yaw, d > 0.6 ? atan2(dx, dz) : yaw, 12, dt); return hypot(this.s.O.x + x - R.x, this.s.O.z + z - R.z); }
  maos(dt, inc = 0) { const b = this.p.b; this.inc = damp(this.inc || 0, inc, 9, dt); if (this.inc > 0.004) inclina(b, this.inc); this.fE = this.mE.faz(b, dt); this.fD = this.mD.faz(b, dt); }
  // O corpo volta a quem joga: o braço do saco continua, o outro larga-se devagar
  soltaMaos() { const p = this.p; if (p.b.rag) { maoLivre(p.b, 'E'); maoLivre(p.b, 'D'); return; } if (p.aposPose && p.aposPose !== this.saco.braco) return; p.aposPose = this.saco.braco; }
  soltaCoisa() { this.item?.removeFromParent(); this.item = null; }
}

// ---------- Tirar uma coisa da prateleira, e pô-la de volta ----------
export class Tira extends NaLoja {
  constructor(p, L, s, q, volta, fim) {
    const c = V(s.O.x + q.p[0], ALTO + q.p[1], s.O.z + q.p[2]); super(p, L, s, { pos: c, st: 'idle', escala: 1 }, fim); this.q = q; this.o = COISA[q.id]; this.volta = !!volta; const i = volta ? q.M.findIndex(m => !m.visible) : q.M.findIndex(m => m.visible); this.m = q.M[max(0, i)]; this.c = this.S(V(), this.m.position.x, this.m.position.y + this.o.h * 0.52, this.m.position.z); this.cF = this.c.clone(); this.novo = !this.saco.aberto; this.vidro = q.frigo ? s.vidros[q.p[2] < s.vidros[1].z0 + 0.02 ? 0 : 1] : null; this.f = 'chega';
    if (this.vidro) { const v = this.vidro, z = q.p[2]; this.ab = min(VIDRO - 0.05, v.d > 0 ? z + 0.12 - v.z0 : v.z0 + VIDRO - z + 0.12); this.h0 = v.d > 0 ? max(v.z0 + 0.06, z - 0.18) : min(v.z0 + VIDRO - 0.06, z + 0.5); }
  }
  get foco() { return this.cF; } get plano() { return PRAT; }
  corpo(dt, fecha = 0, inc = 0.06) { this.pose(dt, { olha: this.c, fecha: (this.saco.aberto && !this.saco.pouso ? 1 : 0) | fecha }); this.maos(dt, inc); }
  parado(dt) { return this.ate(dt, this.q.pe[0], this.q.pe[1], this.q.py); }
  // A caminho da prateleira, o saco sai do bolso se ainda lá estava
  chega(dt) {
    const b = this.p.b, d = this.parado(dt), t = this.ft; if (this.novo) { if (t < 0.24) { eixos(this.p.yaw); this.bolsoE(); } else { this.saco.abre(); this.saco.oferece(b); } } else this.saco.oferece(b, 8); this.corpo(dt); const ja = !this.novo || t > 0.55; if (ja && d < 0.1 && abs(wrapAngle(this.q.py - this.p.yaw)) < 0.3) this.muda(this.volta ? 'doSaco' : this.vidro ? 'corre' : 'mao'); else if (t > 1.7) d < 0.4 ? this.muda(this.volta ? 'doSaco' : this.vidro ? 'corre' : 'mao') : this.larga();
  }
  bolsoE() { em(A, this.p.pos, -0.02, 0.2, 0.92); this.mE.vai(A, P.copy(L).negate(), D.copy(BAIXO).addScaledVector(F, -0.25), 14); }
  // A palma na barra do vidro, e o vidro corre com ela
  corre(dt) {
    const v = this.vidro, t = this.ft; this.parado(dt); this.saco.oferece(this.p.b, 8); if (t > 0.2) { if (!this.feito) { this.feito = true; this.g.audio.burst?.(0.3, 420, 900, 0.07, 'bandpass', 0.6); } v.q = this.ab; } this.S(A, v.x - 0.03, 1.015, this.h0 + v.d * v.a); eixos(this.p.yaw); this.mD.vai(A, P.copy(F), D.copy(CIMA).addScaledVector(L, v.d * 0.35), 17); this.corpo(dt); if (t > 0.24 && v.a > this.ab - 0.07 || t > 0.8) this.muda(this.volta ? 'poe' : 'mao');
  }
  // A mão chega à coisa pelo lado direito; ao pão, por cima
  naCoisa(k = 16) { eixos(this.p.yaw); if (this.q.id === 'pao') { A.copy(this.c); A.y += this.o.h * 0.5; this.mD.vai(A, P.copy(BAIXO), D.copy(F), k); } else { A.copy(this.c).addScaledVector(L, -((this.q.w ?? this.o.w) / 2 + 0.008)).addScaledVector(F, -0.012); this.mD.vai(A, P.copy(L).addScaledVector(F, 0.15), D.copy(F).addScaledVector(L, 0.25), k); } }
  mao(dt) { const t = this.ft; this.parado(dt); this.saco.oferece(this.p.b, 8); this.naCoisa(); this.corpo(dt, t > 0.18 ? 2 : 0, 0.16); if ((this.fD < 0.05 && t > 0.16) || t > 0.55) { this.m.visible = false; this.item = naMao(this.g, this.q.id, 'D'); this.p.b.bones[10].add(this.item); this.g.audio.burst?.(0.05, 2400, 1200, 0.07, 'bandpass', 1.2); this.muda('mete'); } }
  // Da prateleira para a boca do saco
  boca(h, k) { const m = this.saco.m; eixos(this.p.yaw); em(A, this.p.pos, 0.37, 0.05, 1.04 + h); if (m && !this.saco.pouso) { A.x += (m.position.x - A.x) * 0.5; A.z += (m.position.z - A.z) * 0.5; } this.mD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.35), D.copy(F).addScaledVector(BAIXO, 0.5), k); }
  mete(dt) {
    const t = this.ft; this.parado(dt); this.saco.oferece(this.p.b, 12); if (t < 0.13) { em(A, this.p.pos, 0.42, -0.1, 1.2); eixos(this.p.yaw); em(A, this.p.pos, 0.42, -0.1, max(1.12, min(1.35, this.c.y - this.p.pos.y))); this.mD.vai(A, P.copy(L), D.copy(F), 13); } else this.boca(t < 0.36 ? 0.14 : 0, 13); this.corpo(dt, this.item ? 2 : 0, 0.03); if (this.vidro && t > 0.1) this.vidro.q = 0;
    if (t > 0.44 && this.item) { this.soltaCoisa(); this.L.meteu(this.s, this.q.id); this.g.audio.burst?.(0.09, 1500, 500, 0.08, 'bandpass', 0.7); } if (t > 0.52) this.acaba();
  }
  // O contrário: a mão vai ao saco, traz a coisa e deixa-a onde estava
  doSaco(dt) { const t = this.ft; this.parado(dt); this.saco.oferece(this.p.b, 12); this.boca(t < 0.2 ? 0 : 0.16, 14); if (t > 0.2 && !this.item) { this.item = naMao(this.g, this.q.id, 'D'); this.p.b.bones[10].add(this.item); this.L.tirou(this.s, this.q.id); this.g.audio.burst?.(0.08, 1500, 700, 0.06, 'bandpass', 0.7); } this.corpo(dt, this.item ? 2 : 0, 0.05); if (t > 0.36) this.muda(this.vidro ? 'corre' : 'poe'); }
  poe(dt) { const t = this.ft; this.parado(dt); this.saco.oferece(this.p.b, 8); this.naCoisa(14); this.corpo(dt, t < 0.3 ? 2 : 0, 0.16); if ((this.fD < 0.04 && t > 0.2) || t > 0.55) { this.soltaCoisa(); this.m.visible = true; if (this.vidro) this.vidro.q = 0; this.g.audio.burst?.(0.04, 900, 500, 0.07, 'bandpass', 1.1); this.acaba(); } }
  larga() { if (this.acabou) return; const tinha = !!this.item; this.soltaCoisa(); if (this.vidro) this.vidro.q = 0; if (tinha) { if (this.volta) this.m.visible = true; else this.L.meteu(this.s, this.q.id); } if (this.novo && !this.saco.aberto) this.mE.solta(9); this.acaba(); }
}

// ---------- Ao balcão: duas pessoas, uma de cada lado ----------
export class AoBalcao extends NaLoja {
  constructor(p, L, s, fim) { super(p, L, s, s.oDono.e, fim); const e = this.e, f = this.fr = s.fr || FR0; this.cr = cos(f.r); this.sr = sin(f.r); this.R0 = wrapAngle(PI + f.r); this.prende(); e.senta = 0; this.yv = f.r; this.kv = 7; this.olhaV = V(); this.pv.olha = this.olhaV; }
  get foco() { return this.e.pos; } get plano() { return PLANO; }
  // As contas fazem-se no referencial do balcão, que pode estar noutro sítio da sala e virado para outro lado
  S(o, x, y, z) { const f = this.fr; return o.set(this.s.O.x + x * this.cr + z * this.sr + f.x, ALTO + y, this.s.O.z + z * this.cr - x * this.sr + f.z); }
  ate(dt, x, z, yaw, v) { const f = this.fr; return super.ate(dt, x * this.cr + z * this.sr + f.x, z * this.cr - x * this.sr + f.z, yaw, v); }
  devolve() { this.e._b?.fotografa(0.34); const r = super.devolve(); if (!this.e.gone) this.e.face = true; return r; }
  diz(L, seg = 2.2) { const t = typeof L === 'string' ? L : pick(L); this.L.diz(this.e, t, seg); }
  // Para onde olha quem está ao balcão: um ponto da sala, ou a cara de quem compra
  olhaPara(x, y, z) { if (x === undefined) this.cara(this.p, this.olhaV); else this.S(this.olhaV, x, y, z); }
}

export class Compra extends AoBalcao {
  constructor(p, L, s, fim) { super(p, L, s, fim); this.itens = [...s.itens]; this.total = L.total(s); this.i = 0; this.soma = 0; this.f = 'chega'; this.vis = V(); }
  corpo(dt, inc = 0) { const m = !this.saco.pouso; this.pose(dt, { olha: this.ve(), fecha: (m ? 1 : 0) | (this.nota ? 2 : 0) }); this.maos(dt, inc); }
  ve() { return /^(regista|gaveta)$/.test(this.f) ? this.S(this.vis, 1.1, TAMPO + 0.25, -1.1) : this.cara(this.e, this.vis); }
  la(dt) { return this.ate(dt, ...SITIO.cliente, this.R0); }
  chega(dt) { const d = this.la(dt); this.olhaPara(); this.saco.oferece(this.p.b, 9); this.corpo(dt); if (!this.saudou) { this.saudou = true; this.diz(FALA.tudo, 1.6); } if ((d < 0.09 && abs(wrapAngle(this.R0 - this.p.yaw)) < 0.25) || this.ft > 1.3) this.muda('pousa'); }
  asas(o) { return this.S(o, SITIO.saco[0], TAMPO + FUNDO + ASA, SITIO.saco[1]); }
  pousa(dt) { this.la(dt); eixos(this.p.yaw); this.mE.vai(this.asas(A), P.copy(CIMA).addScaledVector(L, -0.3), D.copy(F), 11, 11); this.corpo(dt, 0.17); this.olhaPara(SITIO.saco[0], TAMPO + 0.3, SITIO.saco[1]); if ((this.fE < 0.06 && this.ft > 0.3) || this.ft > 0.75) { this.saco.poe(this.S(Q, SITIO.saco[0], TAMPO + FUNDO, SITIO.saco[1]), this.R0); this.mE.solta(9); this.muda('regista'); } }
  // Cada coisa sai do saco, passa pela caixa, soma e volta para dentro
  regista(dt) {
    this.la(dt); this.mE.solta(9); this.corpo(dt); const seg = this.i < 4 ? 0.62 : 0.34, u = this.u = this.ft / seg, id = this.itens[this.i]; if (!id) { this.larga(); return; } const a = this.g.audio;
    if (u > 0.24 && !this.item) { this.item = naMao(this.g, id, 'D'); this.e.b.bones[10].add(this.item); this.mudaS = true; } if (u > 0.6 && !this.bip) { this.bip = true; this.soma += this.L.custa(id, this.s); this.s.poeVisor(this.soma, COISA[id].n); a.tone?.(1750, 1750, 0.07, 0.05, 'square'); } if (u >= 1) { this.soltaCoisa(); this.bip = false; this.i++; this.ft = 0; if (this.i >= this.itens.length) { this.s.poeVisor(this.total); this.muda('pede'); } }
  }
  pede(dt) { const t = this.ft; this.la(dt); if (!this.feito) { this.feito = true; this.diz(`São ${fmtKz(this.total)}.`, 2); } this.olhaPara(); eixos(this.p.yaw); if (t < 0.36) this.mD.vai(this.bolso(A, this.p.pos, 'D'), P, D, 13); else { if (!this.nota) { this.nota = objecto(this.g, 'notas'); this.p.b.bones[10].add(this.nota); this.g.audio.burst?.(0.09, 2100, 900, 0.06, 'bandpass', 0.7); } this.estende(); } this.corpo(dt, t > 0.36 ? 0.1 : 0); if (t > 0.78) this.muda('passa'); }
  estende() { this.S(A, 1.1, TAMPO + 0.2, -0.99); this.mD.vai(A, P.copy(CIMA).addScaledVector(L, 0.5), D.copy(F).addScaledVector(L, -0.1), 11); }
  passa(dt) { this.la(dt); this.olhaPara(); this.estende(); this.corpo(dt, 0.12); if ((this.fV < 0.09 && this.ft > 0.15) || this.ft > 0.55) { const n = this.g.n; if (!n.paga(this.total, this.L.nome(this.s))) { this.diz(FALA.falta, 2.4); this.larga(); return; } this.nota.removeFromParent(); this.nota = null; this.nV = objecto(this.g, 'notas'); this.e.b.bones[7].add(this.nV); this.pago = true; this.L.pagou(this.s, this.itens, this.total); this.g.audio.burst?.(0.07, 2600, 1100, 0.08, 'bandpass', 0.8); this.muda('gaveta'); } }
  // As notas vão para a gaveta
  gaveta(dt) { const t = this.ft, s = this.s, a = this.g.audio; this.la(dt); this.mD.solta(8); this.corpo(dt); this.yv = this.fr.r + (t < 0.72 ? 0.42 : 0); if (t > 0.1 && !this.abriu) { this.abriu = true; s.gavQ = 1; a.tone?.(2100, 2100, 0.16, 0.05, 'triangle'); a.tone?.(2800, 2800, 0.22, 0.04, 'triangle', 0.07); } if (t > 0.56 && this.nV) { this.nV.removeFromParent(); this.nV = null; a.burst?.(0.06, 1500, 800, 0.06, 'bandpass', 0.9); } if (t > 0.72 && s.gavQ) { s.gavQ = 0; s.poeVisor(this.total, 'Pago. Volta sempre!'); a.golpe?.('corpo', 0.1, this.e.pos.x, ALTO + 1, this.e.pos.z); } if (t > 0.82) this.muda('leva'); }
  leva(dt) { this.la(dt); this.olhaPara(); eixos(this.p.yaw); this.mE.vai(this.asas(A), P.copy(CIMA).addScaledVector(L, -0.3), D.copy(F), 9, 8); this.corpo(dt, 0.16); if (!this.feito) { this.feito = true; this.diz(pick(FALA.obrigado).replace('Obrigado', this.e.mulher ? 'Obrigada' : 'Obrigado'), 2.4); } if ((this.fE < 0.05 && this.ft > 0.3) || this.ft > 0.75) { this.saco.agarra(); this.acaba(); } }
  larga() { if (this.acabou) return; this.saco.agarra(); this.acaba(); }
  acaba() { this.soltaCoisa(); this.nota?.removeFromParent(); this.nota = null; this.nV?.removeFromParent(); this.nV = null; this.s.gavQ = 0; if (!this.pago) this.s.poeVisor(0); const r = super.acaba(); if (r) this.devolve(); return r; }
  // ---- Quem está ao balcão ----
  vitima(b, dt) {
    const { f, ft: t } = this, [bx, bz] = SITIO.saco, [gx, gz] = SITIO.caixa; eixos(b.root.rotation.y);
    if (f === 'regista') {
      const u = this.u || 0, id = this.itens[this.i], pao = id === 'pao'; if (u < 0.26 || u > 0.78) { this.S(A, bx + 0.02, TAMPO + FUNDO + (u < 0.26 ? 0.02 : 0.07), bz - 0.04); this.vD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.6), D.copy(F).addScaledVector(BAIXO, 0.7), 17); this.olhaPara(bx, TAMPO + 0.3, bz); } else { this.S(A, 1.06, TAMPO + 0.27, -1.2); this.vD.vai(A, pao ? P.copy(BAIXO).addScaledVector(F, 0.3) : P.copy(L), D.copy(F).addScaledVector(CIMA, 0.1), 15); this.olhaPara(1.15, TAMPO + 0.25, -1.1); }
      this.S(A, gx - 0.12, TAMPO + (u > 0.5 && u < 0.7 ? 0.19 : 0.23), gz - 0.12); this.vE.vai(A, P.copy(BAIXO), D.copy(F).addScaledVector(L, 0.3), 14); inclina(b, 0.08);
    } else if (f === 'pede' || f === 'passa') { this.vD.solta(9); if (f === 'pede' && t < 0.2) this.vE.solta(9); else { this.S(A, 1.12, TAMPO + (f === 'passa' ? 0.19 : 0.14), f === 'passa' ? -1.06 : -1.14); this.vE.vai(A, P.copy(CIMA).addScaledVector(L, -0.35), D.copy(F).addScaledVector(L, -0.1), 11); } inclina(b, 0.12); }
    else if (f === 'gaveta') { this.olhaPara(gx, TAMPO + 0.1, gz - 0.3); if (t < 0.28) this.S(A, gx - 0.02, TAMPO + 0.2, gz - 0.3); else if (t < 0.6) this.S(A, gx, TAMPO + 0.11, gz - 0.27); else this.S(A, gx, TAMPO + 0.1, gz - 0.2 - 0.27 * this.s.gav); this.vE.vai(A, P.copy(t < 0.6 ? BAIXO : F), D.copy(t < 0.6 ? F : L).addScaledVector(CIMA, t < 0.6 ? 0 : 0.4), 13); inclina(b, 0.1); }
    else if (f === 'leva') { this.vE.solta(8); if (t > 0.1) { em(A, b.root.position, 0.3, -0.24, 1.36); this.vD.vai(A, P.copy(F), D.copy(CIMA).addScaledVector(L, sin(t * 16) * 0.3), 12); } } else { this.vE.solta(8); this.vD.solta(8); }
    this.fV = this.vE.faz(b, dt); this.vD.faz(b, dt);
  }
}

// ---------- A caixa assaltada ----------
export class Caixa extends AoBalcao {
  constructor(p, L, s, fim) {
    super(p, L, s, fim); const W = this.g.n.m.armas, a = W?.visivel ? W.a : null; this.fogo = !!a?.mun; this.longa = this.fogo && (!!a.longa || /cacadeira|espingarda/.test(a.tipo)); this.lamina = a?.tipo === 'perto'; this.arma = this.fogo || this.lamina; this.livre = 'E'; this.jeito = this.decide(); this.kz = L.naGaveta(s); this.n = 0; this.f = 'chega'; this.z = this.longa ? -0.12 : this.fogo ? -0.3 : SITIO.cliente[1]; L.assusta(s);
  }
  decide() { if (obriga.jeito) return obriga.jeito; const T = this.g.stats.tut ||= {}; if (!T.caixa) { T.caixa = 1; return 'da'; } if (this.s.negou) return this.arma ? 'da' : 'nega'; return random() < (this.fogo ? 0.92 : this.lamina ? 0.8 : 0.55) ? 'da' : 'nega'; }
  la(dt) { return this.ate(dt, SITIO.cliente[0], this.z, this.R0); }
  // Com arma, aponta-se; sem ela, um murro no balcão e o dedo na cara
  corpo(dt, inc = 0) { if (this.fogo) this.aponta1(); const fE = this.temSaco ? 1 : 0; this.pose(dt, this.arma ? (this.fogo ? { fecha: fE } : { guarda: 'bastao', fecha: fE }) : { fecha: fE | (this.cerra ? 8 : 0) }); if (this.lamina) this.mostraLamina(0.36, 1.12); this.maos(dt, inc); if (this.temSaco) pende(this.nota, this.p.yaw + 0.5); }
  chega(dt) { const d = this.la(dt); this.olhaPara(); if (this.saco.aberto) this.saco.pendura(this.p.b); if (!this.falou && this.ft > 0.08) { this.falou = true; this.g.hud.say(this.g.n.nome(), pick(FALA.pede)); this.disse = true; } this.corpo(dt); if ((d < 0.12 && abs(wrapAngle(this.R0 - this.p.yaw)) < 0.3) || this.ft > 1.4) this.muda('ameaca'); }
  ameaca(dt) {
    const t = this.ft, p = this.p, g = this.g; this.la(dt); this.olhaPara(); if (t > 0.12) this.pv.maosAoAr = 1; if (!this.arma) { this.cerra = true; eixos(p.yaw); const bate = t > 0.34; if (!bate) em(A, p.pos, 0.18, -0.24, 1.62); else this.S(A, 1.14, TAMPO + 0.045, -0.9); this.mD.vai(A, P.copy(bate ? L : L).addScaledVector(BAIXO, bate ? 0.2 : 0), D.copy(F).addScaledVector(CIMA, bate ? 0 : 0.9), bate ? 34 : 13); if (t > 0.42 && !this.feito) { this.feito = true; g.audio.golpe?.('soco', 0.6, p.pos.x, p.pos.y + 1, p.pos.z - 0.5); g.audio.burst?.(0.12, 260, 90, 0.3, 'lowpass', 0.9); p.cam.shake = max(p.cam.shake, 0.22); this.e._b?.reage({ zona: 'tronco', x: 0, z: -1, forca: 0.35 }); } }
    this.corpo(dt, this.arma ? 0.05 : t > 0.34 ? 0.24 : 0); if (t > 1.05) { if (this.jeito === 'nega') { this.diz(FALA.nega, 2.2); this.muda('nega'); } else { this.diz(FALA.da, 2.2); this.muda('abre'); } }
  }
  apoia() { if (this.arma) return; eixos(this.p.yaw); this.S(A, 1.14, TAMPO + 0.045, -0.88); this.mD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.2), D.copy(F), 12); }
  abre(dt) { const t = this.ft; this.la(dt); this.apoia(); this.corpo(dt, this.arma ? 0.04 : 0.18); this.pv.maosAoAr = t < 0.15 ? 1 : 0; this.yv = this.fr.r + 0.42; if (t > 0.4 && this.e.mao !== 'saco') { this.e.mao = 'saco'; this.g.audio.burst?.(0.16, 3200, 1500, 0.06, 'highpass', 0.6); } if (t > 0.55 && !this.feito) { this.feito = true; this.s.gavQ = 1; this.g.audio.tone?.(2100, 2100, 0.16, 0.05, 'triangle'); } if (t > 0.85) { this.bar = new Barra('A encher o saco', { cor: '#c8391f' }); this.muda('enche'); } }
  // Três mãos-cheias de notas. Quem tiver pressa leva o que já lá está
  enche(dt) {
    const seg = 0.78, u = this.u = this.ft / seg, g = this.g, n = g.n; this.la(dt); this.apoia(); this.corpo(dt, this.arma ? 0.04 : 0.18); this.pv.maosAoAr = 0; this.yv = this.fr.r + (u < 0.45 ? 0.46 : 0.16); this.bar.poe((this.n + min(1, u)) / 3, undefined, this.n ? `No saco · ${fmtKz(this.parte())}` : 'A encher o saco'); if (u > 0.36 && !this.nV) { this.nV = objecto(g, 'notas'); this.e.b.bones[7].add(this.nV); const m = this.s.notas[this.n]; if (m) m.visible = false; g.audio.burst?.(0.08, 2100, 900, 0.05, 'bandpass', 0.7); }
    if (u >= 1) { this.nV?.removeFromParent(); this.nV = null; this.n++; this.ft = 0; g.audio.burst?.(0.12, 3000, 1400, 0.05, 'highpass', 0.6); if (this.n === 1) g.hud.say(n.nome(), pick(FALA.depressa)); if (this.n >= 3) { this.muda('passa'); return; } } if (this.n > 0 && n.accao('agarra', 'Levar já', { tecla: 'G', d: 0, sempre: true })) this.muda('passa');
  }
  parte() { return Math.round(this.kz * this.n / 3 / 100) * 100; }
  passa(dt) {
    const t = this.ft, b = this.p.b; if (this.longa) this.z = -0.32; /* com a arma em baixo já cabe mais perto do balcão */ this.la(dt); this.nV?.removeFromParent(); this.nV = null; this.bar?.fecha(); this.bar = null; this.apoia(); this.yv = this.fr.r; this.olhaPara(); if (this.fogo) this.p.mao && (this.p.mao.mira = !this.longa); const B = this.e._b; if (B) { B.bones[10].localToWorld(A.set(0, -0.09, 0)); eixos(this.p.yaw); A.addScaledVector(F, -0.03); this.mE.vai(A, P.copy(L).negate().addScaledVector(BAIXO, 0.3), D.copy(F).addScaledVector(CIMA, 0.1), 10, 8); } this.corpo(dt, 0.3);
    if ((this.fE < 0.08 && t > 0.28) || t > 0.9) { this.e.mao = null; this.nota = objecto(this.g, 'saco'); if (this.nota) b.bones[7].add(this.nota); this.temSaco = true; this.tem = true; this.kz = this.parte(); this.g.audio.burst?.(0.12, 3000, 1300, 0.07, 'highpass', 0.6); this.muda('guarda'); }
  }
  // Para as costas, e a caminho da porta
  guarda(dt) { const t = this.ft; this.la(dt); eixos(this.p.yaw); if (t < 0.22) em(A, this.p.pos, 0.2, 0.3, 1.0); else em(A, this.p.pos, -0.16, 0.24, 1.06); this.mE.vai(A, P.copy(t < 0.22 ? L : F).multiplyScalar(t < 0.22 ? -1 : 1), D.copy(BAIXO).addScaledVector(F, t < 0.22 ? 0.2 : -0.4), 12); this.corpo(dt); this.pv.maosAoAr = 1; if (this.nota && t > 0.3) this.nota.scale.setScalar(max(0.05, 1 - (t - 0.3) * 5)); if (t > 0.48) { this.temSaco = false; this.paga('Assalto à caixa'); if (!this.feito) { this.feito = true; this.g.hud.say(this.g.n.nome(), pick(FALA.sai)); } } if (t > 0.6) this.acabaBem(); }
  grau() { return this.fogo ? 2.3 : this.lamina ? 1.6 : 1.2; }
  acabaBem() { const kz = this.kz; if (!this.acaba()) return; this.devolve(); this.L.assaltada(this.s, this.e, kz, this.grau()); }
  // Quem não tem medo tira um pau de baixo do balcão
  nega(dt) {
    const { p, e, g } = this, t = this.ft; this.pv.maosAoAr = 0; this.pv.guarda = 'bastao'; if (t > 0.1 && e.mao !== 'pau') e.mao = 'pau'; this.la(dt); this.olhaPara(); this.apoia(); this.corpo(dt, 0.05); if (t > 0.42 && !this.feito) { this.feito = true; e._b?.toca('bastonada', { cola: 0.07 }); } if (t < 0.68) return; if (!this.acaba()) return; this.devolve(); p.empurrao(4.2 * this.sr, 4.2 * this.cr); p.b.toca('cambaleia', { cola: 0.07 }); p.hurt(8); g.audio.golpe?.('soco', 0.6, p.pos.x, p.pos.y + 1.3, p.pos.z); p.cam.shake = max(p.cam.shake, 0.4); this.L.negou(this.s, e, this.grau());
  }
  larga() { if (this.acabou) return; const f = this.f, tem = this.tem; if (tem) { this.acabaBem(); return; } if (!this.acaba()) return; const e = this.e; if (e.mao === 'saco') e.mao = null; this.devolve(); if (f === 'chega' && this.ft < 0.3) { this.L.calma(this.s); return; } this.L.falhou(this.s, e, min(1, this.grau() * 0.6)); }
  acaba() { this.nV?.removeFromParent(); this.nV = null; if (this.temSaco) this.paga('Assalto à caixa'); this.s.gavQ = this.n ? 1 : 0; return super.acaba(); }
  vitima(b, dt) {
    const { f, ft: t } = this, [gx, gz] = SITIO.caixa; eixos(b.root.rotation.y);
    if (f === 'abre') { this.olhaPara(gx, TAMPO + 0.1, gz - 0.2); if (t > 0.2) { this.S(A, gx, TAMPO + 0.1, gz - 0.21 - 0.27 * this.s.gav); this.vE.vai(A, P.copy(F), D.copy(L).addScaledVector(CIMA, 0.4), 12); } if (t > 0.18) { if (t < 0.42) em(A, b.root.position, 0.24, -0.16, 0.86); else this.S(A, 0.86, TAMPO + 0.47, -1.27); this.vD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.3), D.copy(F).addScaledVector(BAIXO, 0.3), 11); } inclina(b, t < 0.42 ? 0.22 : 0.08); }
    else if (f === 'enche') { const u = this.u || 0; this.S(A, 0.86, TAMPO + 0.47, -1.27); this.vD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.3), D.copy(F).addScaledVector(BAIXO, 0.3), 12); if (u < 0.44) { this.S(A, gx - 0.11 + this.n * 0.11, TAMPO + 0.1 + sin(t * 22) * 0.012, gz - 0.27); this.vE.vai(A, P.copy(BAIXO), D.copy(F).addScaledVector(L, 0.1), 15); this.olhaPara(gx, TAMPO, gz - 0.27); } else { this.S(A, 0.93, TAMPO + (u > 0.76 ? 0.42 : 0.54), -1.25); this.vE.vai(A, P.copy(BAIXO).addScaledVector(L, -0.6), D.copy(F).addScaledVector(L, -0.7), 13); this.olhaPara(0.9, TAMPO + 0.35, -1.2); } inclina(b, 0.1); }
    else if (f === 'passa') { this.vE.solta(8); this.S(A, 0.88, TAMPO + 0.5, -0.95); this.vD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.2), D.copy(F), 10); inclina(b, 0.24); } else { this.vE.solta(10); this.vD.solta(10); if (f === 'ameaca' || f === 'guarda') inclina(b, -0.08); }
    this.vE.faz(b, dt); this.vD.faz(b, dt); if (this.e.mao === 'saco') { b.fecha((b.fechada || 0) | 2); pende(b.maoM, b.root.rotation.y + 0.4); }
  }
}
for (const k of ['aponta1', 'mostraLamina']) Caixa.prototype[k] = Assalto.prototype[k];

// ---------- Na rua, a sair com as compras: o saco ainda vem na mão e vai para as costas ----------
export function arruma(saco) { const g = saco.g, p = g.player; if (!saco.aberto || saco.pouso || p.b.rag || p.car) { saco.fecha(true); return; } let t = 0; const antes = saco.braco, f = (b, dt) => { t += dt; if (t < 1.1 && !p.emb && !p.car) { saco.leva(b, dt); return; } if (t < 1.6 && !p.emb && !p.car && !b.rag) { eixos(b.root.rotation.y); em(A, b.root.position, -0.15, 0.22, 1.1); saco.mE.vai(A, P.copy(F), D.copy(BAIXO).addScaledVector(F, -0.4), 11); if (t > 1.3) saco.aberto = false; saco.mD.solta(9); saco.mE.faz(b, dt); saco.mD.faz(b, dt); return; } saco.aberto = false; saco.mE.solta(9); saco.mD.solta(9); saco.mE.faz(b, dt); saco.mD.faz(b, dt); if ((!saco.mE.uso && !saco.mD.uso) || b.rag) { maoLivre(b, 'E'); maoLivre(b, 'D'); if (p.aposPose === f) p.aposPose = null; } }; if (p.aposPose && p.aposPose !== antes) { saco.fecha(true); return; } p.aposPose = saco.arr = f; }
