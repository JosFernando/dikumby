// Assaltar, passo a passo: chegar-se, agarrar pela gola ou apontar, a pessoa decide, leva a mão ao bolso, estende o
// dinheiro, quem rouba tira-lho da mão, guarda-o e manda-a embora. E a carteira tirada por trás, sem ninguém dar por isso.
// Os dois corpos andam juntos: quem joga passa por player.emb; a vítima por e.ia, e.poseExtra e e.aposPose.
import * as THREE from 'three';
import { mao, maoLivre } from './maos.js';
import { inclina } from './gestos.js';
import { objecto } from './aderecos.js';
import { Barra } from './guia.js';
import { clamp, damp, dampAngle, smooth, wrapAngle } from '../util.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, random } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = a => a[(random() * a.length) | 0], CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
const A = V(), P = V(), D = V(), F = V(), L = V(), M = V(), PERTO = { d: 2.5, a: 1.12, f: 52 }, BOLSO = { d: 2.3, a: 0.95, f: 50, s: -1 };
// Frente e esquerda de quem está virado para y; e um ponto à frente (f), à esquerda (l) e à altura (h) dos pés
const eixos = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };
const em = (o, R, f, l, h) => o.set(R.x + F.x * f + L.x * l, R.y + h, R.z + F.z * f + L.z * l);

const DIZ = {
  nega: ['Nem penses!', 'Trabalhei para isto! Não levas nada!', 'Comigo não!', 'Larga-me! Não tenho medo!'],
  escapa: ['Socorro! Larga-me!', 'Não, não, não!', 'Aiué! Larga!'],
  da: ['Toma, toma! Não me faças mal!', 'É tudo o que tenho…', 'Leva, leva!', 'Calma! Está aqui, toma!', 'Que vergonha… toma, leva!'],
  fone: ['Leva o telefone, leva tudo!', 'O telefone também?! Toma…'],
  vai: ['Vai! Sem olhar para trás!', 'Desaparece!', 'Nem uma palavra a ninguém!'],
  susto: ['Aiué!', 'Ei! Quê isso?!', 'Mamã ué!'],
  mao: ['Epá! Tira a mão daí!', 'O que é isso no meu bolso?!', 'Ei! Mão fora do meu bolso!'],
  falta: ['A minha carteira! Gatuno!', 'Meu kumbu! Agarra gatuno!', 'Epá, roubaram-me! Agora mesmo!'],
};
// Os testes obrigam a um desfecho: da, nega, escapa (assalto); bem, mal, nota (carteira)
export const manda = { jeito: null };

// Uma mão com peso e caminho próprios: o alvo pode mudar de sítio de repente, que a mão vai até lá sem saltar
export class Leva {
  constructor(lado) { this.lado = lado; this.w = 0; this.on = false; this.a = V(); this.p = V(); this.d = V(); this.A = V(); this.P = V(); this.D = V(); this.k = 12; this.r = 11; }
  vai(a, p, d, k = 12, r = 11) { this.A.copy(a); this.P.copy(p); this.D.copy(d); this.k = k; this.r = r; this.on = true; return this; }
  solta(r = 8) { this.on = false; this.r = r; return this; }
  // Com corpo = true a mão vai com quem anda: só se amortece o que falta para o alvo, e não o caminho todo
  acompanha(r) { const R = r.position, y = r.rotation.y, o = this.r0; if (this.uso && o) { const q = y - this.y0, c = cos(q), s = sin(q), v = (a, px, pz, nx, nz) => { const x = a.x - px, z = a.z - pz; a.x = nx + x * c + z * s; a.z = nz - x * s + z * c; }; v(this.a, o.x, o.z, R.x, R.z); this.a.y += R.y - o.y; v(this.p, 0, 0, 0, 0); v(this.d, 0, 0, 0, 0); } (this.r0 ||= V()).copy(R); this.y0 = y; }
  // Depois de a pose estar feita. Devolve quanto falta para a mão chegar ao alvo
  faz(b, dt, abre) {
    if (this.corpo) this.acompanha(b.root);
    this.w = damp(this.w, this.on ? 1 : 0, this.r, dt); if (!this.on && this.w < 0.02) { if (this.uso) { maoLivre(b, this.lado); this.uso = false; } return 9; }
    if (!this.uso) { this.a.copy(this.A); this.p.copy(this.P); this.d.copy(this.D); this.uso = true; } else { const q = 1 - Math.exp(-this.k * dt), v = this.v; /* v: a mão nunca vai mais depressa do que isto (m/s) */ this.a.lerp(this.A, v ? Math.min(q, v * dt / Math.max(1e-4, this.a.distanceTo(this.A))) : q); this.p.lerp(this.P, q); this.d.lerp(this.D, q); }
    return mao(b, this.lado, this.a, this.w, this.p, this.d, abre) + this.a.distanceTo(this.A);
  }
}

// ---------- O que é comum: dois corpos numa cena que quem joga pode largar quando quiser ----------
export class Cena {
  constructor(p, e, rua, fim) {
    const g = p.game, I = g.input; this.p = p; this.e = e; this.g = g; this.rua = rua; this.fim = fim; this.t = this.ft = 0; this.vida = p.health; this.mE = new Leva('E'); this.mD = new Leva('D'); this.vE = new Leva('E'); this.vD = new Leva('D'); this.nota = null; this.kz = 0; this.pv = {}; this.solto = 0;
    this.m0 = hypot(I.moveX, I.moveY) > 0.4 ? atan2(I.moveX, I.moveY) : null; p.dropCable?.(); p.largaCoisa?.(); p.danca = false; p.b.para(0.12);
  }
  muda(f) { this.f = f; this.ft = 0; this.feito = false; }
  // Tudo o que faz largar a meio: cair, levar uma pancada, a outra pessoa cair, ou andar para outro lado
  passo(dt, locked) {
    const { p, e, g } = this; this.t += dt; this.ft += dt; p.stam = clamp(p.stam + dt / 9, 0, 1); p.air = 0; if (g.dying || p.agarrado || p.preso || p.guia || locked || p.swim || p.car || p.health < this.vida - 2.5 || e.gone || e.st === 'rag' || e.st === 'ergue' || (this.ia && e.ia !== this.ia) || this.desiste(dt)) return this.larga(); this.vida = p.health; this[this.f](dt);
  }
  desiste(dt) { const I = this.g.input, m = hypot(I.moveX, I.moveY); if (m < 0.3) this.m0 = null; const quer = this.m0 === null ? m > 0.5 : m > 0.5 && abs(wrapAngle(atan2(I.moveX, I.moveY) - this.m0)) > 1; this.solto = quer ? this.solto + dt : 0; return this.solto > 0.16 || (this.t > 0.3 && I.pressed('Space')); }
  // A vítima deixa de mandar em si: fica onde está, virada para yv
  prende() { const { e, g } = this; if (e.roda) g.peds.sai(e); e.lider = null; e.cruz = null; e.fita = null; e.face = false; e.larga(); e.st = 'idle'; e.t = 0; e.wt = 1e9; this.yv = e.yaw; this.kv = 6; this.ia = e.ia = () => ({ tx: 0, tz: 0, sp: 0, yaw: this.yv, k: this.kv }); e.poseExtra = this.pv; e.aposPose = (b, dt) => this.vitima(b, dt); const R = g.n.m.armas?.rendidos; if (R) g.n.m.armas.rendidos = R.filter(q => q.e !== e); }
  devolve() { const { e } = this; if (!this.ia) return false; const era = e.ia === this.ia; if (era) e.ia = null; if (e.poseExtra === this.pv) e.poseExtra = null; e.aposPose = null; if (e.mao === this.coisa) e.mao = null; this.ia = null; if (e._b) { maoLivre(e._b, 'E'); maoLivre(e._b, 'D'); } if (era) { e.wt = 1; e.t = 0; } return era && !e.gone; }
  // Anda até ficar a D da vítima, na linha que as une
  anda(dt, D, vm = 3.4, k = 9) {
    const p = this.p, R = p.pos, E = this.e.pos; let dx = R.x - E.x, dz = R.z - E.z; const d = hypot(dx, dz) || 1e-3; dx /= d; dz /= d; const q = clamp((D - d) * (1 - Math.exp(-k * dt)), -vm * dt, vm * dt), m = p.desloca(dx * q, -2 * dt, dz * q); p.vel.set(0, 0, 0); p.speed = dt > 0 ? hypot(m.x, m.z) / dt : 0; p.yaw = dampAngle(p.yaw, atan2(-dx, -dz), 12, dt); return hypot(R.x - E.x, R.z - E.z);
  }
  pose(dt, s) { const p = this.p, b = p.b; s.speed = p.speed > 0.25 ? min(p.speed, 7) : 0; s.firme = true; if (s.olha === undefined) s.olha = this.cara(this.e, this.cE ||= V()); p.mostra(dt, s); const pa = Math.floor(b.ph / PI + 0.04); if (pa !== p.pa) { p.pa = pa; if (p.speed > 0.7) this.g.audio.step(''); } }
  // A cara de alguém, para onde os olhos vão
  cara(e, o) { return o.set(e.pos.x, e.pos.y + (e === this.p ? 1.6 : 1.6 * (e.escala || 1)), e.pos.z); }
  maos(dt) { const b = this.p.b; /* debruça-se um nada para chegar ao que lhe estendem */ this.inc = damp(this.inc || 0, this.arma && this.f === 'passa' ? 0.16 : 0, 9, dt); if (this.inc > 0.004) inclina(b, this.inc); const a = this.mE.faz(b, dt), c = this.mD.faz(b, dt); this.falta = this.livre === 'E' ? a : c; }
  // O bolso de quem vai na linha: do lado da mão que lá vai
  bolso(o, R, lado, h = 0.92) { const s = lado === 'E' ? 1 : -1; em(o, R, -0.02, 0.2 * s, h); P.copy(L).multiplyScalar(-s); D.copy(BAIXO).addScaledVector(F, -0.25); return o; }
  // Tira a coisa da mão da vítima para a de quem rouba
  recebe() { const { p, e, g } = this; e.mao = null; this.nota = objecto(g, this.coisa); if (this.nota) p.b.bones[this.livre === 'E' ? 7 : 10].add(this.nota); this.tem = true; g.audio.burst(0.07, 2600, 1100, 0.09, 'bandpass', 0.8); }
  guardaNota() { this.nota?.removeFromParent(); this.nota = null; }
  paga(motivo) { if (this.pago || !this.tem) return; this.pago = true; this.guardaNota(); this.g.audio.burst(0.05, 900, 420, 0.07, 'bandpass', 0.9); if (this.kz) this.g.n.recebe(this.kz, motivo); this.e.kz = max(0, (this.e.kz || 0) - this.kz); }
  // Mãos de quem joga: soltam-se devagar, já com quem joga a mandar
  soltaMaos() { const p = this.p, b = p.b, H = [this.mE, this.mD]; for (const h of H) h.solta(9); if (p.aposPose || b.rag) { maoLivre(b, 'E'); maoLivre(b, 'D'); return; } const f = (c, dt) => { let ainda = false; for (const h of H) { h.faz(c, dt); if (h.uso) ainda = true; } if (!ainda || c.rag || p.car || p.emb) { maoLivre(c, 'E'); maoLivre(c, 'D'); if (p.aposPose === f) p.aposPose = null; } }; p.aposPose = f; }
  acaba() { if (this.acabou) return false; this.acabou = true; const p = this.p; if (p.emb === this) p.emb = null; this.guardaNota(); this.soltaMaos(); this.bar?.fecha(); this.bar = null; if (this.disse) this.g.hud.leg.solta(); this.fim?.(); return true; }
}

// ---------- Assalto de frente ----------
export class Assalto extends Cena {
  constructor(p, e, rua, fim) {
    super(p, e, rua, fim); const g = this.g, W = g.n.m.armas, a = W?.visivel ? W.a : null; this.fogo = !!a?.mun; this.longa = this.fogo && (!!a.longa || /cacadeira|espingarda/.test(a.tipo)); this.lamina = a?.tipo === 'perto'; this.arma = this.fogo || this.lamina; this.livre = this.arma ? 'E' : 'D'; this.D = this.fogo ? 1.32 : this.lamina ? 1.2 : 0.84; /* a que distância se recebe o dinheiro */ this.Dt = this.arma ? 1.04 : this.D;
    this.fone = e.mao === 'telefone'; this.coisa = this.fone ? 'telefone' : 'notas'; this.pano = /^(zunga|mama)/.test(e.look) || e.tipo === 'venda'; this.prende(); this.f = 'chega'; this.jeito = this.decide(); this.kz = rua.kz(e) + (this.fone ? 100 * (8 + ((random() * 16) | 0)) : 0);
  }
  // Quem é valente luta; de vez em quando alguém arranca-se das mãos. Com uma arma à frente quase toda a gente dá
  decide() { if (manda.jeito) return manda.jeito; const lu = this.g.n.m.combate.ficha(this.e), c = lu.venda ? 0 : lu.coragem, T = this.g.stats.tut ||= {}; if (this.fogo) return c > 0.9 && random() < 0.4 ? 'escapa' : 'da'; if (c > (this.lamina ? 0.85 : 0.7)) return 'nega'; if (T.assalto && !this.lamina && random() < 0.15) return 'escapa'; T.assalto = 1; return 'da'; }
  get foco() { return this.g.input.aim ? null : this.e.pos; }
  // A câmara chega-se e põe-se de lado: vêem-se as duas caras e o que passa de mão em mão
  get plano() { return PERTO; }
  olham() { const R = this.p.pos, E = this.e.pos; this.yv = atan2(R.x - E.x, R.z - E.z); }
  // A pose de quem ameaça, conforme o que tem na mão
  ameaca(dt, k = 1) { if (this.fogo) this.aponta1(); const s = this.arma ? (this.fogo ? {} : { guarda: 'bastao' }) : { agarra: k, fecha: this.cerra ? 9 : 1 }; this.pose(dt, s); }
  // O cano vai ao peito; uma arma comprida baixa enquanto a mão esquerda recebe o dinheiro
  aponta1() { const M = this.p.mao, e = this.e, f = this.f; if (!M?.a) return; M.mira = !this.longa || !/^(passa|guarda)$/.test(f) && !(f === 'tira' && this.ft > 0.45); M.temAlvo = true; M.alvo.set(e.pos.x, e.pos.y + 1.24 * (e.escala || 1), e.pos.z); }
  // Lâmina ou pau: braço à frente, ponta virada à pessoa sem lhe tocar; acena um nada quando se fala
  mostraLamina(f = 0.34, h = 1.1, k = 11) { const t = this.t; eixos(this.p.yaw); em(A, this.p.pos, f + sin(t * 5.3) * 0.012, -0.2 + sin(t * 3.1) * 0.015, h + sin(t * 6.7) * 0.012); this.mD.vai(A, P.copy(L).addScaledVector(CIMA, 0.25), D.copy(BAIXO).addScaledVector(F, 0.62), k); }
  // Mão esquerda na gola: preso ao peito da vítima, mexe-se com ela
  gola(k = 12) { const b = this.e._b; if (!b) return; b.bones[2].localToWorld(A.set(-0.055, 0.075, 0.125)); eixos(this.p.yaw); this.mE.vai(A, P.copy(F).addScaledVector(L, -0.2), D.copy(CIMA).addScaledVector(L, -0.75), k); }
  // Punho direito atrás, pronto; de vez em quando finge que vai
  punho(finge = 0) { this.cerra = true; eixos(this.p.yaw); em(A, this.p.pos, -0.04 + finge * 0.24, -0.33 + finge * 0.08, 1.4 + finge * 0.05); this.mD.vai(A, P.copy(L).addScaledVector(F, 0.35), D.copy(CIMA).addScaledVector(F, 0.45), 16); }
  chega(dt) {
    const d = this.anda(dt, this.D, 3.6); this.olham(); if (this.ft > 0.1 && !this.disse) { this.disse = true; const g = this.g; g.hud.say(g.n.nome(), pick(this.rua.F.pede)); if (random() < 0.6) this.rua.diz(this.e, DIZ.susto, 1.1); this.e._b?.reage({ zona: 'tronco', x: this.e.pos.x - this.p.pos.x, z: this.e.pos.z - this.p.pos.z, forca: 0.3 }); }
    this.ameaca(dt, 0.6); if (!this.arma && d < 1.3) this.gola(9); if (this.lamina) this.mostraLamina(0.3, 1.02); this.maos(dt); const virada = abs(wrapAngle(this.yv - this.e.yaw)) < 0.8; if (abs(d - this.D) < 0.13 && virada && this.ft > 0.2) this.muda(this.arma ? 'aponta' : 'agarra'); else if (this.ft > 1.8) d < this.D + 0.45 ? this.muda(this.arma ? 'aponta' : 'agarra') : this.larga();
  }
  // Sem arma: gola agarrada, abanão, punho no ar
  agarra(dt) {
    const t = this.ft, g = this.g, e = this.e; if (!this.feito) { this.feito = true; g.audio.golpe?.('corpo', 0.25, e.pos.x, e.pos.y + 1.2, e.pos.z); } this.pv.agarrado = 0.55; this.pv.luta = 0.35 + 0.5 * smooth(0.5, 0.1, t); const ab = sin(t * 13) * 0.05 * smooth(0, 0.2, t) * (1 - smooth(0.55, 0.9, t)); this.anda(dt, this.D + ab, 3, 16); this.olham(); this.ameaca(dt); this.gola(18); const fi = smooth(0.62, 0.74, t) * (1 - smooth(0.78, 0.98, t)); this.punho(fi); if (fi > 0.8 && !this.fingiu) { this.fingiu = true; e._b?.reage({ zona: 'cabeca', x: sin(this.p.yaw), z: cos(this.p.yaw), forca: 0.22 }); } this.maos(dt); if (t > 1.08) this.resolve();
  }
  // Com arma: mãos no ar, um passo atrás
  aponta(dt) { this.pv.maosAoAr = 1; this.anda(dt, this.D, 2.2); this.olham(); this.ameaca(dt); if (this.lamina) this.mostraLamina(0.34 + 0.1 * smooth(0.05, 0.25, this.ft) * (1 - smooth(0.3, 0.6, this.ft)), 1.12); this.maos(dt); if (this.ft > 0.85) this.resolve(); }
  resolve() { const r = this.rua, e = this.e; if (this.jeito === 'nega') { r.diz(e, DIZ.nega, 2); this.muda('nega'); } else if (this.jeito === 'escapa') { r.diz(e, DIZ.escapa, 1.6); this.muda('escapa'); } else { r.diz(e, this.fone ? DIZ.fone : DIZ.da, 2); this.muda('tira'); } }
  // A vítima procura o dinheiro (ou estende logo o telefone que tinha na mão) e oferece-o
  tira(dt) { const t = this.ft; this.pv.luta = 0.15; if (t > 0.42 && this.e.mao !== this.coisa) { this.e.mao = this.coisa; this.g.audio.burst(0.09, 2100, 900, 0.06, 'bandpass', 0.7); } this.anda(dt, t > 0.5 ? this.Dt : this.D, 2); this.olham(); if (t >= 0.55) this.cerra = false; this.ameaca(dt); if (this.lamina) this.mostraLamina(0.26, 1.06); if (!this.arma) { this.gola(18); if (t < 0.55) this.punho(); else this.mao0(); } else if (t > 0.6) this.mao0(); this.maos(dt); if (t > 1) this.muda('passa'); }
  // A mão livre abre-se à espera do dinheiro, e vai buscá-lo
  mao0() { const s = this.livre === 'E' ? 1 : -1; eixos(this.p.yaw); em(A, this.p.pos, this.arma ? 0.4 : 0.24, 0.16 * s, 1.14); (this.livre === 'E' ? this.mE : this.mD).vai(A, P.copy(CIMA).addScaledVector(L, -0.4 * s), D.copy(F), 10); }
  passa(dt) {
    this.anda(dt, this.Dt, 2); this.olham(); this.ameaca(dt); if (this.lamina) this.mostraLamina(0.2, 1.04); if (!this.arma) this.gola(18); const s = this.livre === 'E' ? 1 : -1, H = this.livre === 'E' ? this.mE : this.mD, B = this.e._b; if (B) { B.bones[10].localToWorld(A.set(0, -0.15, 0.03)); eixos(this.p.yaw); A.addScaledVector(F, -0.02); H.vai(A, P.copy(L).multiplyScalar(-s).addScaledVector(BAIXO, 0.5), D.copy(F).addScaledVector(CIMA, 0.15), 14); } this.maos(dt);
    if ((this.falta < 0.09 && this.ft > 0.2) || this.ft > 0.55) { this.recebe(); this.muda('guarda'); }
  }
  guarda(dt) { const H = this.livre === 'E' ? this.mE : this.mD; this.anda(dt, this.D, 2); this.olham(); this.ameaca(dt, 0.7); if (this.lamina) this.mostraLamina(0.28, 1.06); if (!this.arma) this.gola(18); eixos(this.p.yaw); if (this.ft > 0.1) { this.bolso(A, this.p.pos, this.livre); H.vai(A, P, D, 11); } this.maos(dt); if (this.ft > 0.44) this.paga(this.fone ? 'Assalto · com telefone' : 'Assalto'); if (this.ft > 0.56) this.muda('manda'); }
  // Manda-a embora: um empurrão, ou um gesto com a arma
  manda(dt) {
    const { p, e, g } = this, t = this.ft; if (!this.feito) { this.feito = true; g.hud.say(g.n.nome(), pick(DIZ.vai)); if (!this.arma) { p.b.toca('empurrao', { cola: 0.08 }); this.mE.solta(16); this.mD.solta(16); } else H0(this).solta(9); } this.anda(dt, this.D, 1); this.olham(); if (this.fogo) this.aponta1(); this.pose(dt, this.lamina ? { guarda: 'bastao' } : {}); if (this.lamina) this.mostraLamina(0.44, 1.2, 16); this.maos(dt); if (t > (this.arma ? 0.28 : 0.19)) { if (!this.arma) g.audio.golpe?.('corpo', 0.35, e.pos.x, e.pos.y + 1.2, e.pos.z); this.acabaBem(); }
  }
  foge(kz, quantos) { const { e, g, p, rua } = this, C = g.n.m.combate; if (!this.devolve() || e.st === 'rag' || e.st === 'ergue') return; const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, l = hypot(dx, dz) || 1; C.toma(e); e.lu.alvo = p; C.falaT = g.time + 1; if (!this.arma) { e.lu.kx += dx / l * 2.2; e.lu.kz += dz / l * 2.2; e.b.toca('cambaleia', { cola: 0.08, vel: 1.5 }); C.foge(e, 0.35); } else C.foge(e, 0.05); rua.gatuno(e, kz, quantos); }
  acabaBem() { const kz = this.kz; if (!this.acaba()) return; const S = this.g.stats; S.roubos = (S.roubos || 0) + 1; this.foge(kz, 6); }
  // Valente: agarra o braço de quem rouba, torce e atira-o para trás
  nega(dt) {
    const { p, e, g, rua } = this, t = this.ft; this.pv.luta = 1; this.anda(dt, this.D + sin(t * 17) * 0.05, 3, 16); this.olham(); this.ameaca(dt); if (this.lamina) this.mostraLamina(0.3, 1.1); if (!this.arma) { this.gola(18); this.punho(); } this.maos(dt); if (t < 0.55) return; const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, l = hypot(dx, dz) || 1, C = g.n.m.combate; if (!this.acaba() || !this.devolve()) return; e.b.toca('empurrao', { cola: 0.08 }); p.empurrao(dx / l * 3.6, dz / l * 3.6); p.b.toca('cambaleia', { cola: 0.07 }); p.hurt(3); g.audio.golpe?.('soco', 0.5, p.pos.x, p.pos.y + 1.2, p.pos.z); p.cam.shake = max(p.cam.shake, 0.3); rua.gatuno(e, 0); C.hostil(e, { estilo: 'rua', grupo: 'gatuno', comecou: false, fala: '' }); rua.C?.E.add(e);
  }
  // Arranca-se das mãos e foge aos gritos
  escapa(dt) { const { p, e, g } = this, t = this.ft; this.pv.luta = 1; if (!this.feito) { this.feito = true; e.b.toca('solta', { cola: 0.08 }); this.mE.solta(14); this.mD.solta(12); } this.anda(dt, this.D + 0.1 * smooth(0, 0.3, t), 3); this.olham(); this.ameaca(dt, 0.4); this.maos(dt); if (t < 0.36) return; if (!this.acaba()) return; if (!this.arma) { p.b.toca('cambaleia', { cola: 0.09, vel: 1.5 }); g.audio.golpe?.('corpo', 0.3, p.pos.x, p.pos.y + 1.2, p.pos.z); } this.foge(0, 4); }
  larga() { const f = this.f, tem = this.tem; if (this.acabou) return; if (tem) this.paga('Assalto'); const kz = this.pago ? this.kz : 0; if (!this.acaba()) return; const { e, g } = this; if (g.dying || e.gone) { this.devolve(); return; } if (f === 'chega' && this.ft < 0.25) { this.devolve(); e.assaltado = false; return; } this.foge(kz, kz ? 6 : 3); }
  // ---- O corpo de quem é assaltado ----
  vitima(b, dt) {
    const { f, ft: t } = this, R = b.root.position, s = b.root.scale.x; eixos(b.root.rotation.y); const nota = f === 'tira' && t > 0.5 || f === 'passa';
    if (f === 'chega') { if (!this.arma && this.ft > 0.15) { em(A, R, 0.3, 0.17, 1.2 * s); this.vE.vai(A, P.copy(F), D.copy(CIMA), 10); em(A, R, 0.3, -0.17, 1.2 * s); this.vD.vai(A, P.copy(F), D.copy(CIMA), 10); } }
    else if (f === 'agarra' || (f === 'nega' && !this.arma)) { this.p.b.bones[7].getWorldPosition(M); A.copy(M).addScaledVector(F, 0.02); A.y -= 0.01; this.vD.vai(A, P.copy(L).addScaledVector(F, 0.3), D.copy(CIMA).addScaledVector(L, 0.5), 13); if (f === 'nega') { A.addScaledVector(F, 0.1); A.y -= 0.03; this.vE.vai(A, P.copy(L).negate().addScaledVector(F, 0.3), D.copy(CIMA).addScaledVector(L, -0.5), 14); } else { em(A, R, 0.27, 0.21, 1.34 * s); this.vE.vai(A, P.copy(F).addScaledVector(L, -0.2), D.copy(CIMA), 10); } }
    else if (f === 'tira' || f === 'passa' || f === 'guarda') {
      if (nota) { eixos(b.root.rotation.y); em(A, R, this.arma ? 0.5 : 0.34, this.arma ? -0.1 : 0.05, 1.12 * s); this.vD.vai(A, P.copy(CIMA).addScaledVector(L, 0.5), D.copy(F).addScaledVector(L, this.arma ? 0.05 : 0.3), 9); inclina(b, this.arma ? 0.1 : 0.02); }
      else if (f === 'tira') { if (this.pano) { em(A, R, 0.13, -0.05, 1 * s); P.copy(F).negate(); D.copy(BAIXO).addScaledVector(L, 0.7); } else { em(A, R, 0.0, -0.19, 0.9 * s); P.copy(L); D.copy(BAIXO).addScaledVector(F, -0.2); } if (t > 0.2) { A.y += sin(t * 26) * 0.014; } this.vD.vai(A, P, D, 13); inclina(b, 0.1); }
      else { em(A, R, 0.26, -0.2, 1.36 * s); this.vD.vai(A, P.copy(F), D.copy(CIMA), 8); }
      if (this.arma) this.vE.solta(7); else { em(A, R, 0.24, 0.24, 1.32 * s); this.vE.vai(A, P.copy(F), D.copy(CIMA), 8); }
    } else { this.vE.solta(10); this.vD.solta(10); }
    // Os olhos vão ao bolso, depois à cara de quem rouba
    const c = f === 'tira' && t < 0.55 ? 1 : 0; this.pv.olha = c ? null : this.cara(this.p, this.cP ||= V()); this.cab = damp(this.cab || 0, c, 9, dt); if (this.cab > 0.01) { b.bones[4].rotateX(this.cab * 0.5); b.bones[4].rotateY(-this.cab * 0.45); } this.vE.faz(b, dt); this.vD.faz(b, dt);
  }
}
const H0 = c => (c.livre === 'E' ? c.mE : c.mD);

// ---------- A carteira, por trás ----------
// Quem joga cola-se às costas da pessoa e mete-lhe a mão no bolso. Um ponteiro vai e vem: carregar no verde tira, fora do verde é apanhado
export class Carteira extends Cena {
  constructor(p, e, rua, fim) {
    super(p, e, rua, fim); const w = { jovem: 0.17, formal: 0.2, venda: 0.2, desporto: 0.17, kota: 0.26, mama: 0.22 }[e.tipo] || 0.21, c = 0.3 + random() * 0.4, luz = this.g.sky.hour > 19.5 || this.g.sky.hour < 5.5 ? 0.05 : 0; this.zona = [c - w / 2 - luz / 2, c + w / 2 + luz / 2]; this.f = 'segue'; this.livre = 'D'; this.coisa = 'notas'; this.kz = 100 * max(1, Math.round(rua.kz(e) * (0.4 + random() * 0.35) / 100)); this.D = 0.47; this.lado = -0.06; this.vist = 0;
  }
  get foco() { return this.f === 'segue' && this.t < 0.12 ? null : this.e.pos; }
  get plano() { return BOLSO; }
  desiste(dt) { const I = this.g.input, m = hypot(I.moveX, I.moveY); if (m < 0.3) this.m0 = null; /* quem já vinha a andar atrás da pessoa pode continuar a carregar para a frente */ const quer = m > 0.5 && this.m0 === null ? I.moveY < -0.3 || abs(I.moveX) > 0.7 : this.m0 !== null && m > 0.5 && abs(wrapAngle(atan2(I.moveX, I.moveY) - this.m0)) > 1.2; this.solto = quer ? this.solto + dt : 0; return this.solto > 0.16 || (this.t > 0.3 && I.pressed('Space')); }
  // Segue a pessoa às arrecuas do olhar dela: meio passo atrás, um nada para o lado do bolso
  cola(dt, D = this.D) { const p = this.p, R = p.pos, e = this.e, y = e.yaw; eixos(y); const tx = e.pos.x - F.x * D + L.x * this.lado, tz = e.pos.z - F.z * D + L.z * this.lado, dx = tx - R.x, dz = tz - R.z, d = hypot(dx, dz), v = min(5, (e.sp || 0) + d * 5), k = d > 1e-3 ? min(1, v * dt / d) : 0, m = p.desloca(dx * k, -2 * dt, dz * k); p.vel.set(0, 0, 0); p.speed = dt > 0 ? damp(p.speed, hypot(m.x, m.z) / dt, 12, dt) : 0; p.yaw = dampAngle(p.yaw, d > 0.5 ? atan2(dx, dz) : y + 0.42 /* ombro direito à frente: o braço chega ao bolso sem o peito tocar nas costas */, 10, dt); return d; }
  // Bolso de trás, do lado direito: anda com a anca
  alcanca(k = 14) { const b = this.e._b; if (!b) return; b.bones[0].localToWorld(A.set(-0.1, -0.09 + 0.012 * sin(this.t * 9), -0.125)); eixos(this.e.yaw); this.mD.vai(A, P.copy(F).addScaledVector(L, 0.7), D.copy(BAIXO).addScaledVector(F, 0.3), k, 9); }
  corpo(dt, w) { this.pose(dt, { olha: null }); const b = this.p.b; /* dobra-se o que for preciso para lá chegar, conforme a altura de cada um */ this.dob = clamp((this.dob ?? 0.13) + (this.f === 'segue' && this.mD.uso ? clamp(this.falta - 0.03, -0.05, 0.12) * dt * 9 : 0), 0.1, 0.5); inclina(b, this.dob * w); /* de olhos no bolso */ b.bones[4].rotateX(0.32 * w); b.bones[4].rotateY(-0.3 * w); this.maos(dt); }
  segue(dt) {
    const { p, e, g } = this, n = g.n, I = g.input, d = this.cola(dt); if (d < 0.5) this.alcanca(); this.corpo(dt, smooth(0, 0.4, this.t)); eixos(e.yaw); const cx = p.pos.x - e.pos.x, cz = p.pos.z - e.pos.z, tras = (cx * F.x + cz * F.z) / (hypot(cx, cz) || 1); this.vist = tras > -0.1 ? this.vist + dt : 0; if (this.vist > 0.35 || !/^(walk|idle)$/.test(e.st) || e.ia) return e.ia ? this.larga() : this.apanhado(); if (d > 0.28 && !this.bar) { if (this.t > 2.6) this.larga(); return; }
    if (!this.bar) { this.bar = new Barra('Carrega no verde', { cor: 'transparent', zona: this.zona }); this.tb = 0; } this.tb += dt; const m = 0.5 - 0.5 * cos(this.tb * (g.input.touch?.on ? 3.1 : 3.7)); this.m = m; this.bar.poe(0, m); const tira = n.accao('bolso', 'Tirar agora', { tecla: 'G', d: 0, sempre: true }) || (this.tb > 0.15 && (I.pressed('KeyE') || I.pressed('M0'))); if (tira) I.hit.KeyE = I.hit.M0 = 0; const j = manda.jeito; if (tira || (j && this.tb > 0.5)) { const bem = j ? j !== 'mal' : m >= this.zona[0] && m <= this.zona[1]; this.bar.fecha(); this.bar = null; if (bem) { this.muda('puxa'); } else this.apanhado(); } else if (this.tb > 7) this.apanhado();
  }
  puxa(dt) { this.cola(dt, this.D + 0.12 * smooth(0, 0.3, this.ft)); if (this.ft < 0.16) this.alcanca(); else { if (!this.tem) { this.nota = objecto(this.g, 'notas'); this.p.b.bones[10].add(this.nota); this.tem = true; this.g.audio.burst(0.07, 1500, 700, 0.05, 'bandpass', 0.8); } eixos(this.p.yaw); this.bolso(A, this.p.pos, 'D'); if (this.ft < 0.34) A.addScaledVector(F, 0.2); this.mD.vai(A, P, D, 12); } this.corpo(dt, 1 - smooth(0.1, 0.5, this.ft)); if (this.ft > 0.62) this.bem(); }
  bem() {
    const { e, g, rua, kz } = this; this.paga('Mão leve'); if (!this.acaba()) return; e.assaltado = true; const S = g.stats; S.carteiras = (S.carteiras || 0) + 1; const poli = g.peds.emRedor(this.p.pos.x, this.p.pos.z, 13, []).some(q => q.officer && !q.gone); if (manda.jeito !== 'nota' && (manda.jeito || random() > (poli ? 0.7 : 0.22))) return;
    g.n.daqui(poli ? 0.8 : 3 + random() * 3.5, () => { if (e.gone || e.ia || !(e.st === 'walk' || e.st === 'idle') || g.dying || rua.dist(e) > 20) return; e.st = 'idle'; e.t = 0; e.wt = 3; e.larga(); let t = 0; const T = [new Leva('E'), new Leva('D')], f = e.aposPose = (b, dt) => { t += dt; eixos(b.root.rotation.y); T.forEach((h, i) => { const s = i ? -1 : 1; if (t < 1) { em(A, b.root.position, 0.02 - 0.12 * (sin(t * 11 + i * 2) > 0 ? 1 : 0), 0.2 * s, 0.92 * b.root.scale.x); h.vai(A, P.copy(L).multiplyScalar(-s), D.copy(BAIXO), 16); } else h.solta(9); h.faz(b, dt); }); b.bones[4].rotateX(0.4 * (1 - smooth(0.8, 1.2, t))); if (t > 1.5 && e.aposPose === f) { e.aposPose = null; maoLivre(b, 'E'); maoLivre(b, 'D'); } }; g.n.daqui(1.05, () => { if (e.gone || e.st === 'rag') return; if (rua.dist(e) < 20) { rua.diz(e, DIZ.falta, 2.4); const C = g.n.m.combate; C.toma(e); e.lu.alvo = g.player; C.falaT = g.time + 1; C.foge(e, 0.1); rua.gatuno(e, kz, 4); } }); });
  }
  // A mão ficou presa: a pessoa vira-se de repente, sacode o braço e grita (ou vai à luta)
  apanhado() {
    const { p, e, g, rua } = this, C = g.n.m.combate; if (!this.acaba()) return; const livre = !e.gone && (e.st === 'walk' || e.st === 'idle') && !e.ia; if (!livre) return; e.assaltado = true; const lu = C.ficha(e), dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, l = hypot(dx, dz) || 1; e.st = 'idle'; e.t = 0; e.wt = 3; e.larga(); rua.diz(e, DIZ.mao, 2); let t = 0; const y = atan2(dx, dz), cb = e.ia = (q, dt) => { t += dt; if (t > 0.2 && !cb.deu) { cb.deu = true; e.b.toca('empurrao', { cola: 0.08 }); } if (t > 0.38 && !cb.caiu) { cb.caiu = true; if (rua.dist(e) < 1.7 && p.st === 'foot' && !p.car && !p.emb) { p.empurrao(dx / l * 2.8, dz / l * 2.8); p.b.toca('cambaleia', { cola: 0.08, vel: 1.3 }); g.audio.golpe?.('corpo', 0.35, p.pos.x, p.pos.y + 1.2, p.pos.z); p.cam.shake = max(p.cam.shake, 0.2); } } if (t > 0.8) { if (e.ia === cb) e.ia = null; if (e.gone || e.st === 'rag') return null; if (lu.coragem > 0.6 && !lu.venda) { C.hostil(e, { estilo: 'rua', grupo: 'gatuno', comecou: false, fala: '' }); rua.gatuno(e, 0, 2); rua.C?.E.add(e); } else { C.toma(e); lu.alvo = p; C.falaT = g.time + 1; C.foge(e, 0.1); rua.gatuno(e, 0, 3); } return null; } return { tx: 0, tz: 0, sp: 0, yaw: y, k: 13 }; };
  }
  larga() { if (this.tem) this.paga('Mão leve'); if (this.acaba() && this.pago) this.e.assaltado = true; }
}
