// Dar e receber em mão. O dinheiro sai do bolso de quem paga, passa de uma mão para a outra e é guardado; a coisa
// comprada vem de volta e fica na mão. troca(g, e, [[coisa, 1 dá quem joga | -1 dá a outra pessoa], …], fim).
// Só ocupa os braços: a conversa continua, e quem se for embora a meio larga a troca. fim corre sempre, uma vez só.
import * as THREE from 'three';
import { maoLivre } from './maos.js';
import { inclina } from './gestos.js';
import { Leva } from './assalto.js';
import { objecto } from './aderecos.js';
import { COISA, naMao } from '../lojas/lista.js';
import { clamp, damp, dampAngle } from '../util.js';
const { sin, cos, min, max, hypot, atan2 } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
const A = V(), P = V(), D = V(), F = V(), L = V(), M = V(), T = V();
const eixos = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); }, em = (R, f, l, h) => A.set(R.x + F.x * f + L.x * l, R.y + h, R.z + F.z * f + L.z * l);
// Quanto dura cada passagem, quando é que a mão sai do bolso, quando muda de dono e quando já está guardada
const DURA = 1.08, SAI = 0.3, MUDA = 0.6, GUARDA = 0.98, LONGE = 2.4;
const papel = c => c === 'notas' || c === 'panfleto' || c === 'cartoes';

export class Troca {
  constructor(g, e) {
    const p = this.p = g.player, esq = (e.cesto && !e.semCesto) || !!e.mao, meu = g.n?.m.armas?.visivel ? 'E' : 'D'; /* a mão que está livre */ this.g = g; this.e = e; this.bacia = !!e.cesto && !e.semCesto; this.L = []; this.k = 0; this.t = 0; this.fins = []; this.espera = 0; this.eu = { q: p, m: new Leva(meu), lado: meu, inc: 0, falta: 0 }; this.ela = { q: e, m: new Leva(esq ? 'E' : 'D'), lado: esq ? 'E' : 'D', inc: 0, falta: 0 }; this.eu.m.corpo = this.ela.m.corpo = true;
    this.fp = (b, dt) => this.meu(b, dt); this.fe = (b, dt) => this.dela(b, dt); this.visto = g.time; p.aposPose = this.fp; e.aposPose = this.fe; if (!e.senta && !e.preso && !e.ia) { this.cara = e.face; e.face = true; }
  }
  junta(L, fim) { this.L.push(...L); if (fim) this.fins.push(fim); return this; }
  get passo() { return this.L[this.k]; }
  // ---- Quem joga: aqui corre também o relógio da troca ----
  meu(b, dt) {
    const { p, e, g } = this, d = hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z), parado = hypot(g.input.moveX, g.input.moveY) < 0.1; this.visto = g.time; if (this.saiu) { this.recolhe(b, dt, this.eu); return; }
    if (e.gone || /^(rag|ergue|flee)$/.test(e.st) || e.aposPose !== this.fe || p.speed > 1.7 || p.emb || p.guia || p.car || p.st !== 'foot' || p.swim || b.rag || d > LONGE) { this.larga(); return; }
    // Está longe de mais para as mãos se tocarem: quem joga chega-se um passo
    const D0 = 0.98; if (d > D0 + 0.12 && this.espera < 1.3 && parado) { p.vaiA = { x: e.pos.x + (p.pos.x - e.pos.x) / d * D0, z: e.pos.z + (p.pos.z - e.pos.z) / d * D0, v: 1.25 }; } const q = this.passo; if (!q) { this.larga(); return; } if (parado) p.yaw = dampAngle(p.yaw, atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z), 7, dt);
    if (this.t > SAI + 0.06 && this.t < MUDA && d > 1.3 && this.espera < 1.3) this.espera += dt; else this.t += dt * (this.bacia && q[1] < 0 && !papel(q[0]) ? 0.8 : 1);
    this.move(b, dt, this.eu, q[1] > 0); if (this.t >= DURA) { this.t = 0; this.k++; this.espera = 0; if (this.k >= this.L.length) { this.guardou = this.eu.item && q[1] < 0 && !papel(q[0]) ? q[0] : null; this.larga(); } }
  }
  // ---- A outra pessoa ----
  dela(b, dt) { const { e, g } = this; if (this.saiu || b.rag) { this.recolhe(b, dt, this.ela); return; } if (g.time - this.visto > 0.4) { this.larga(); return; } const q = this.passo; if (q) this.move(b, dt, this.ela, q[1] < 0); }
  // Onde as mãos se encontram: a meio dos dois, à altura do peito de quem estiver mais baixo
  meio(o) { const { p, e } = this, B = e._b, y = B ? B.bones[2].getWorldPosition(T).y - 0.15 : p.pos.y + 1.1; return o.set((p.pos.x + e.pos.x) / 2, clamp(min(y, p.pos.y + 1.15), p.pos.y + 0.55, p.pos.y + 1.2), (p.pos.z + e.pos.z) / 2); }
  move(b, dt, X, da) {
    const { t, g } = this, [coisa] = this.passo, R = b.root.position, s = b.root.scale.x, l = X.lado === 'E' ? 1 : -1, H = X.m; eixos(b.root.rotation.y); let curva = 0;
    // A coisa aparece quando a mão sai do bolso (ou do cesto) e muda de dono a meio
    if (da && t > SAI && t < MUDA && !X.item) { this.poe(X, coisa); g.audio.burst?.(0.08, papel(coisa) ? 2200 : 1300, papel(coisa) ? 900 : 500, 0.06, 'bandpass', 0.7); } if (da && t >= MUDA && X.item && X.de === this.k) this.tira(X); if (!da && t >= MUDA && X.de !== this.k) { this.tira(X); this.poe(X, coisa); g.audio.burst?.(0.06, 2600, 1100, 0.07, 'bandpass', 0.8); } if (!da && papel(coisa) && t > GUARDA && X.item) this.tira(X);
    if (da && t < SAI) { /* ao bolso; quem vende vai buscar ao cesto, à banca ou ao regaço */ const v = X !== this.eu && !papel(coisa); if (v && this.bacia) { /* vai acima, à bacia que leva à cabeça */ em(R, 0.13, 0.2 * l, 1.83 * s); P.copy(L).multiplyScalar(-l).addScaledVector(BAIXO, 0.3); D.copy(CIMA).addScaledVector(L, -0.35 * l); } else if (v) { em(R, 0.3, 0.24 * l, 0.82 * s); P.copy(BAIXO).addScaledVector(L, -0.4 * l); D.copy(F).addScaledVector(BAIXO, 0.7); curva = 0.12; } else { em(R, -0.02, 0.2 * l, 0.92 * s); P.copy(L).multiplyScalar(-l); D.copy(BAIXO).addScaledVector(F, -0.25); } if (t > 0.14) A.y += sin(t * 30) * 0.01; H.vai(A, P, D, 13, 13); }
    else if (t < MUDA + (da ? 0.05 : 0.02)) { /* as duas mãos encontram-se: quem dá por baixo, quem recebe de palma para cima */ this.meio(M); A.copy(M).addScaledVector(F, da ? 0.03 : -0.05); A.y += da ? 0.035 : -0.035; if (!da && t < SAI - 0.05) { H.solta(8); } else { P.copy(CIMA).addScaledVector(L, -0.45 * l); D.copy(F).addScaledVector(L, -0.06 * l); H.vai(A, P, D, 12, 11); } }
    else if (da) H.solta(8);
    else if (papel(coisa)) { em(R, -0.02, 0.2 * l, 0.92 * s); P.copy(L).multiplyScalar(-l); D.copy(BAIXO).addScaledVector(F, -0.25); if (t < GUARDA + 0.02) H.vai(A, P, D, 11, 11); else H.solta(8); }
    else { em(R, 0.3, 0.13 * l, 1.14 * s); P.copy(L).multiplyScalar(-l); D.copy(F).addScaledVector(CIMA, 0.12); H.vai(A, P, D, 9, 9); }
    if (t > 0.24 && t < MUDA + 0.04) curva = max(curva, clamp(X.falta * 3.4, 0, 0.52)); X.inc = damp(X.inc, curva, 8, dt); if (X.inc > 0.004) inclina(b, X.inc); if (X.item) b.fecha((b.fechada || 0) | (X.lado === 'E' ? 1 : 2)); const f = H.faz(b, dt); X.falta = f > 5 ? 0 : f;
  }
  poe(X, coisa) { const b = X === this.eu ? this.p.b : this.e._b; X.de = this.k; X.item = COISA[coisa] ? naMao(this.g, coisa, X.lado) : objecto(this.g, coisa); if (X.item && b) b.bones[X.lado === 'E' ? 7 : 10].add(X.item); }
  tira(X) { X.item?.removeFromParent(); X.item = null; }
  recolhe(b, dt, X) { X.m.solta(8); X.inc = damp(X.inc, 0, 9, dt); if (X.inc > 0.004 && !b.rag) inclina(b, X.inc); if (!b.rag) X.m.faz(b, dt); if (!X.m.uso || b.rag) { maoLivre(b, X.lado); const q = X.q, f = X === this.eu ? this.fp : this.fe; if (q.aposPose === f) q.aposPose = null; } }
  // Acabou, ou alguém foi embora: as mãos descem devagar e o que ficou por dizer diz-se
  larga() {
    if (this.saiu) return; this.saiu = true; const { p, e, g } = this; if (g.troca === this) g.troca = null; if (this.cara !== undefined && !e.gone && e.face === true) e.face = this.cara; const onde = this.eu.item && this.guardou && COISA[this.guardou] ? this.eu.item.parent.localToWorld(V(0, -0.09, 0)) : null; this.tira(this.eu); this.tira(this.ela); if (e.aposPose !== this.fe && e._b) maoLivre(e._b, this.ela.lado); else if (e.gone) e.aposPose = null; if (onde && p.aposPose === this.fp) { maoLivre(p.b, this.eu.lado); p.aposPose = null; /* quem vem a seguir pega na coisa onde ela está */ } if (p.b.rag && p.aposPose === this.fp) p.aposPose = null;
    const L = this.fins; this.fins = []; for (const f of L) try { f(onde); } catch (x) { g.n?.erro('troca', x); }
  }
}

// Há alguém em condições de receber? Devolve a troca em curso (nova ou a que já corria com essa pessoa), ou null
export function troca(g, e, L, fim) {
  const p = g.player, a = g.troca; if (a && !a.saiu && a.e === e) return a.junta(L, fim); const d = e && e.pos ? hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z) : 9;
  if (a && !a.saiu || !e || e.gone || !e._b || e._b.rag || e.aposPose || p.aposPose || p.emb || p.guia || p.car || p.swim || p.st !== 'foot' || p.b.rag || d > LONGE - 0.1 || d < 0.3 || Math.abs(e.pos.y - p.pos.y) > 0.9 || /^(rag|ergue|flee|cower)$/.test(e.st)) { fim?.(null); return null; }
  return (g.troca = new Troca(g, e)).junta(L, fim);
}
