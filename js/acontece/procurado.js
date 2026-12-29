// Procurado: uma pessoa oferece-se para ser o alvo e a cidade inteira vai atrás dela. Ganha se chegar ao fim sem ser apanhada; se a apanharem,
// ganha quem a apanhou. Ninguém é alvo sem querer: é preciso carregar em «Quero ser o alvo». Quem estiver sozinho tem a polícia toda à perna.
import { clamp, fmtKz } from '../util.js';
import { TEL } from '../versao.js';
import { Base, chapa } from './base.js';
import { conta, longe } from './macos.js';

const { hypot, round, min, max } = Math, APANHA = 1.3, DE_4 = 4, MIN = 25;
// O segundo número do que se manda: 0 nada, 1 sou o alvo, 2 apanhei o alvo cujo número vai a seguir
export class Procurado extends Base {
  constructor(M, e, o) { super(M, e, o); this.st = 0; this.quem = 0; this.vivo = 0; this.t = 0; this.ap = 0; this.tm = 0; this.movel = this.semIr = true; this.q = null; this.z = null; }
  // O botão do cartão (K): quem quer ser o alvo
  get botoes() { return this.alvo || this.seg < 0 || this.falta < MIN ? [] : [{ t: 'Quero ser o alvo', f: () => { const g = this.g; if (this.solto && !g.missions.run && !g.n.act) this.ofereco(); } }]; }
  get anuncio() { return this.alvo ? 'Já há quem fuja. Segue o alvo no mapa e apanha-o!' : `Falta quem queira ser o alvo. ${TEL ? 'Toca na etiqueta' : `Carrega em ${this.g.input.cm?.diz?.('KeyK') || 'K'}`} para te ofereceres.`; }
  get alvo() { if (this.st === 1) return 'eu'; let m = null; for (const a of this.outros()) if (a.ev[1] === 1 && (!m || chapa(a.id) < chapa(m.id))) m = a; return m; }
  get falta() { return (this.e.t1 - this.g.comum.agora) / 1000; }
  entra() { this.dentro = true; }
  update(dt) {
    const g = this.g, n = g.n; if (this.seg < 0) return; const A = this.alvo; if (this.st === 2 && (this.t -= dt) < 0) { this.st = 0; this.M.manda(); } if (A === 'eu') return this.sou(dt);
    if (!A) { if (this.q) { this.q = this.z = null; g.n.marca('evento'); } this.sem(); if (this.solto && this.falta > MIN && !g.missions.run && !n.act && n.livre({ carro: true, sala: false }) && (this.dentro || this.seg < 40) && n.accao('procurado', 'Quero ser o alvo', { tecla: 'G', d: 0.72 })) this.ofereco(); return; }
    /* o alvo vê-se no mapa de poucos em poucos segundos; se parar, vê-se sempre */ const P = this.onde, d = this.d = hypot(A.pos.x - P.x, A.pos.z - P.z); if ((this.tm -= dt) < 0 || (A.e?.v !== undefined && A.e.v < 1)) { this.tm = DE_4; this.z = { x: A.pos.x, z: A.pos.z }; this.q = { ...this.z }; const m = g.marcas.get('evento'); if (m) { m.x = this.z.x; m.z = this.z.z; } else this.M.marcaJ(); }
    if (d < 90 && !this.l) this.l = this.luz('#ff4a3a', 0, 0, 0, 0.7, 16); if (this.l) { this.l.visible = d < 110 && d > 5; this.l.position.set(A.pos.x, A.pos.y + 2.2, A.pos.z); } if (!this.solto || g.missions.run) return; const R = g.player.car || A.e?.c ? 6.5 : 2.6;
    if (d < R && Math.abs(A.pos.y - P.y) < 3.5) { this.dentro = true; this.ap += dt; this.barra = true; g.hud.race?.(1, 1, 0, clamp(this.ap / APANHA, 0, 1), `A apanhar ${A.nome}`); if (this.ap > APANHA) this.apanhei(A); } else { this.ap = max(0, this.ap - dt); if (!this.ap) this.semBarra(); }
  }
  semBarra() { if (this.barra) { this.barra = false; this.g.hud.race?.(); } }
  sem() { if (this.l) this.l = this.apaga(this.l); this.semBarra(); this.ap = 0; }
  apanhei(A) { const g = this.g; this.sem(); this.st = 2; this.quem = chapa(A.id); this.t = 9; this.s += 3; g.n.recebe(this.e.kz, `Apanhaste ${A.nome}`); g.audio.success?.(); this.confete(this.onde, 30); this.M.manda(); }
  // Só o próprio se oferece. Fica a valer até ao fim, até o apanharem, ou até desistir entrando numa casa
  ofereco() { const g = this.g; if (this.alvo) return this.diz('Já há um alvo a fugir. Vai atrás!'); this.dentro = true; this.st = 1; this.t0 = g.time; this.vivo = 0; this.so = !this.outros().length && ![...g.rede.amigos.values()].length; this.M.manda(); g.hud.big?.('Procura-se: tu!', 'alto'); g.audio.tone?.(300, 700, 0.6, 0.2, 'sawtooth'); this.diz(this.so ? 'A polícia quer-te. Aguenta até ao fim sem que te apanhem.' : 'Toda a cidade sabe onde andas. Foge!'); g.n.marca('evento'); }
  sou(dt) {
    const g = this.g, J = g.player, eu = chapa(g.rede.eu); this.q = { x: this.onde.x, z: this.onde.z }; this.vivo += dt; if ((this.tp = (this.tp || 0) + dt) > 1) { this.tp = 0; const p = round(this.vivo); if (p !== this.pv) { this.pv = p; if (p % 10 === 0) { this.s++; this.M.manda(); } } }
    /* sozinho na cidade: três estrelas que não se apagam */ if (this.so && g.time - this.t0 > 3 && g.police.on && !g.dying) { g.police.heat = max(g.police.heat, 3); } const C = this.outros().find(a => a.ev[1] === 2 && a.ev[2] === eu); if (C) return this.perdi(C.nome);
    /* outro ofereceu-se no mesmo instante: fica o que tiver o número mais baixo */ if (this.outros().some(a => a.ev[1] === 1 && chapa(a.id) < eu)) { this.st = 0; this.M.manda(); this.diz('Alguém se ofereceu primeiro. Vai atrás!'); this.M.marcaJ(); return; }
    if (g.n.dentro || g.missions.run) { this.st = 0; this.alivia(); this.M.manda(); return this.diz('Escondeste-te. Já não és o alvo.'); } if (g.dying || J.algemado) return this.perdi('');
  }
  alivia() { if (this.so) this.g.police.heat = min(this.g.police.heat, 0.9); }
  perdi(quem) { const g = this.g; this.st = 0; this.so = false; const kz = round(this.e.kz * clamp(this.vivo / 300, 0, 0.6) / 50) * 50; g.audio.fail?.(); if (!g.dying) g.hud.banner(quem ? `${quem} apanhou-te` : 'Apanharam-te', `Aguentaste ${conta(this.vivo * 1000)}`, 'mau'); if (kz) g.n.recebe(kz, 'Pelo tempo que aguentaste'); this.M.manda(); this.M.marcaJ(); }
  // Chegou ao fim sem ser apanhado
  escapou() { const g = this.g, k = clamp(this.vivo / 120, 0.2, 1), kz = round(this.e.kz * 1.5 * k / 50) * 50; this.alivia(); this.s += 5; g.n.recebe(kz, 'Escapaste a toda a gente'); g.audio.success?.(); this.confete(this.onde, 50); this.st = 0; }
  get estado() { return [this.st, this.st === 2 ? this.quem : 0, this.s]; }
  get curto() { return this.st === 1 ? 'Foge!' : this.z ? longe(this.d || 0) : ''; }
  sub() { const A = this.alvo; return A === 'eu' ? `És tu! Aguentas há ${conta(this.vivo * 1000)}` : A ? `${A.nome} · ${longe(this.d || 0)}` : this.falta > MIN ? 'Falta quem queira ser o alvo' : 'Está a acabar'; }
  get txt() { return `Uma pessoa oferece-se para ser o alvo e a cidade vai atrás dela. Quem a apanhar leva ${fmtKz(this.e.kz)}; se ninguém conseguir, leva ela ${fmtKz(this.e.kz * 1.5)}.`; }
  nota(s) { return `${s} ${s === 1 ? 'ponto' : 'pontos'}`; }
  tira() { if (this.st === 1) { if (this.falta < 3) this.escapou(); else this.alivia(); this.st = 0; } this.sem(); }
}
