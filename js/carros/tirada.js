// Tirar outro jogador do carro. Quem puxa vai até à porta, abre-a e agarra. Quem vai ao volante sente a porta a abrir e tem pouco
// mais de um segundo para acelerar e fugir. Se não fugir, é no jogo dele que o corpo sai e cai, e o carro fica para quem puxou:
// toda a gente à volta vê o mesmo, ao mesmo tempo. Só vale entre quem tem o fogo amigo ligado (js/mod/fogo.js).
// Acontecimento (tc): [de quem, fase, x]
//   1 estou a puxar (x: lado da porta)   0 larguei   2 já estou cá fora (x: lado)   3 não dá (x: 1 fugi a tempo, 2 agora não)
import * as THREE from 'three';
import { ACOES } from '../golpes.js';
import { clamp, lerp, smooth } from '../util.js';
import { Embarque, Passagem, anima, crime, debruca, foto, naPorta, nomePorta, puxador } from './embarque.js';
import { lugar } from './sentado.js';
const { sin, abs, min, max, hypot, atan2, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), t1 = V(), t2 = V();
const LARGA = 0, PEDE = 1, FORA = 2, NAO = 3, TEMPO = 1.25, AUSENTE = 64, OCUPADO = [1, 2, 7] /* em missão, num desafio, numa corrida */, EMPURRAO = Object.keys(ACOES).indexOf('empurrao');
const deOnde = v => /^bici/.test(v.kind) ? 'da bicicleta' : v.assento ? 'da mota' : v.S.portasBus || v.S.pesado ? 'do volante' : 'do carro';
// A queda, igual em todos os jogos: para fora e um pouco para trás. De uma mota cai-se para o lado contrário de quem empurra
const queda = (v, s) => { const L = t1.set(v.assento ? -s : s, 0, 0).applyQuaternion(v.rq), f = v.fwd; return v.assento ? { x: L.x * 2.3, z: L.z * 2.3 } : { x: L.x * 1.7 - f.x * 1.2, z: L.z * 1.7 - f.z * 1.2 }; };

export class Tirar {
  constructor(g, F) {
    this.g = g; this.F = F; this.eu = null; this.alvo = null; this.livreT = -9; this.k = 0; const n = g.n;
    n.recebeDe('tc', (a, quem, f, x) => this.chega(a, quem, f, x), true); n.ouve('jogadorSaiu', a => { if (this.eu?.a === a) this.solta(); });
    n.dica({ id: 'tirar', grupo: 'Amigos', titulo: 'Tirar alguém do carro', txt: 'Ao pé de um carro parado, com outro jogador ao volante, <b>G</b> abre a porta e puxa. Se te puxarem a ti, acelera logo: tens pouco mais de um segundo. Quem desliga o fogo amigo não tira ninguém nem é tirado.' });
  }
  manda(a, f, x = 0) { if (a.bot) { if (f === PEDE) this.g.n.m.bots.puxado(a, x, this); return; } this.g.n.evento('tc', a.id, f, x); }
  // ---------- Quem puxa ----------
  pode(a, v) { return this.F.entre(a) && !a.fa.prot && !this.g.n.m.combate?.treino && v.driver === a && !v.dead && !v.removed && !v.boat && !v.voa && !v.chofer && !(a.e.a & AUSENTE) && !OCUPADO.includes(a.e.m?.faz) && v.speed < 4 && v.up.y > 0.75 && (!!v.assento || (v.asp?.n === 0 && !!lugar(v, 0))) && this.g.time > (a.tcE || 0); }
  oferece() {
    const g = this.g, n = g.n, p = g.player; if (p.car || p.emb || g.missions.run || !n.livre({ sala: false })) { this.alvo = null; return; } if (--this.k <= 0) { this.k = 5; const v = p.nearestCar(2.2); this.alvo = v?.remoto ? v : null; }
    const v = this.alvo, a = v?.remoto; if (a && this.pode(a, v) && n.accao('tirar', `Tirar ${a.nome} ${deOnde(v)}`, { tecla: 'G', d: 0.35 })) this.comeca(v, a);
  }
  comeca(v, a) { const p = this.g.player; p.dropCable(); p.largaCoisa(); p.danca = false; this.F.prot = 0; this.alvo = null; p.emb = new Tirada(p, v, a, this); }
  // ---------- O que os outros dizem ----------
  chega(a, quem, f, x) {
    const g = this.g, R = g.rede, T = g.time, eu = quem === R.eu, q = eu ? null : R.amigos.get(quem), s = x < 0 ? -1 : 1; if (!eu && !q) return;
    if (f === PEDE) {
      if (eu && !this.pedido(a, s)) return; const v = eu ? g.player.car : q.v; if (!v || v.removed || a.pos.distanceTo(v.pos) > 9) return; a.puxa = { v, s, q, t: T, fora: 0 };
      if (q) { q.susto = { olha: s * 1.2, luta: a.pos, s, ate: T + 3.4 }; v.tirando = T + 3.4; if (v.asp?.tem?.(nomePorta(s))) v.porta(nomePorta(s), 3, 1); }
    } else if (f === LARGA) { a.puxa = null; if (q) this.acalma(q); else if (this.eu?.a === a) this.solta(); }
    else if (f === FORA) { const v = a.v; a.susto = null; if (v) a.puxado = { s, t: T, ...queda(v, s) }; if (q?.puxa) q.puxa.fora = T; }
    else if (f === NAO) { this.acalma(a); if (q) q.puxa = null; const E = g.player.emb; if (eu && E?.a === a && E.nega) E.nega(x === 1); }
  }
  acalma(a) { if (a.susto && a.v && !a.v.removed) a.v.asp?.fecha?.(nomePorta(a.susto.s)); a.susto = null; if (a.v) a.v.tirando = 0; }
  // ---------- Quem vai ao volante ----------
  pedido(a, s) {
    const g = this.g, p = g.player, v = p.car, T = g.time, nao = k => { this.manda(a, NAO, k); return false; };
    if (!v || p.alheio || v.driver !== 'player' || v.boat || v.voa || v.dead || !this.F.atinge(a) || g.dying || g.cut || g.menuOpen || g.n.dentro || g.missions.run || g.rede.corrida || g.n.m.desafio?.D || g.n.m.combate?.treino || ['corrida', 'desafio'].includes(g.n.act?.nome) || this.eu || T < this.livreT || T < (a.tcT || 0)) return nao(2);
    const l = v.local(a.pos, t2); if (abs(l.x) > v.S.W / 2 + 2.4 || abs(l.z) > v.S.L / 2 + 2) return nao(2); if (v.speed > 5) return nao(1);
    const M = v.assento, nome = nomePorta(s), porta = v.asp?.tem?.(nome) ? nome : null; a.tcT = T + 10; this.eu = { a, v, s, porta, t: 0, dur: M ? 0.35 : TEMPO, z: v.S.portasBus ? v.S.portasBus[0] : v.S.portas?.[0] ? v.S.portas[0][1] - 0.13 : 0 };
    p.susto = { olha: s * 1.2, luta: a.pos, s }; if (porta) v.porta(porta, 9, 1); if (!M) g.hud.hint(`${a.nome} está a puxar-te para fora. Acelera!`, 1.6, `${a.nome} está a puxar-te para fora. Acelera!`); g.input.treme?.(0.5); g.audio.voz?.('susto', v.pos.x, v.pos.y + 1, v.pos.z, /^(kiala|p\d*[13579])/.test(p.b.look)); return true;
  }
  solta() { const E = this.eu; if (!E) return; this.eu = null; this.g.player.susto = null; if (E.porta && !E.v.removed) E.v.asp?.fecha(E.porta); }
  vitima(dt) {
    const g = this.g, p = g.player, E = this.eu, { a, v, s } = E; E.t += dt; if (p.car !== v || v.removed || v.dead || g.dying || !g.rede.amigos.has(a.id)) { this.solta(); return; }
    if (v.speed > 2.4) { this.manda(a, NAO, 1); this.livreT = g.time + 2; this.solta(); g.hud.toast('Fugiste a tempo', 'bom'); return; }
    v.world(t1.set(s * (v.S.W / 2 + 0.5), 0, E.z), t1); if (hypot(t1.x - a.pos.x, t1.z - a.pos.z) > 3.4) { this.manda(a, NAO, 1); this.solta(); return; } p.cam.shake = max(p.cam.shake, 0.18); if (E.t > E.dur) this.tirado(E);
  }
  // Já cá para fora: o corpo sai pela porta, puxado, e cai no passeio ou na estrada
  tirado({ a, v, s, porta }) {
    const g = this.g, p = g.player, b = p.b, S = v.S, Q = queda(v, s), L = v.assento ? null : lugar(v, 0); this.eu = null; p.susto = null; this.livreT = g.time + 12; this.F.quem = { a, t: g.time }; this.manda(a, FORA, s);
    if (L && anima(v) && b.sent?.v === v) {
      if (b.pas) b.pas = null; const de = foto(b, v), eF = b.sent.e; if (porta) v.porta(porta, 9, 1); p.passa = v; p.exit({ s, x: S.W / 2 + (L.y > 0.9 ? 0.95 : 1.02), z: L.z - 0.92, yaw: s * 1.9 }); p.passa = null; new Passagem(b, v, { s, de, eF, dentro: false, porta: null, dur: 0.6, dobra: 0.85 }); p.emb = new Puxado(p, Q);
    } else { p.exit({ s: v.assento ? -s : s, x: S.W / 2 + 0.5, z: v.assento ? 0 : (L?.z ?? 0) - 0.5, salta: true }); cai(p, Q); }
    g.hud.toast(`${a.nome} tirou-te ${deOnde(v)}`, 'alerta'); g.n.avisa('tirado', a, v);
  }
  // ---------- Quem está a ver ----------
  // O corpo de quem puxa, debruçado para dentro do carro, com as mãos no braço de quem lá vai
  corpo(a, B) {
    const P = a.puxa, T = this.g.time, t = T - P.t - 0.3, u = P.fora ? (T - P.fora) / 0.72 : 0; if (P.v.assento || t < 0) return; if (u > 1.1) { a.puxa = null; return; } const X = P.q ? P.q.b : this.g.player.b;
    debruca(B, P.s, 0.95 * smooth(0, 0.24, t) * (1 - smooth(0.05, 0.6, u)), smooth(0.06, 0.26, t) * (1 - smooth(0.8, 0.95, u)), X?.root.visible ? X : null);
  }
  update(dt) {
    const g = this.g, T = g.time; if (!g.rede.on) { if (this.eu) this.solta(); return; } this.oferece(); if (this.eu) this.vitima(dt);
    for (const a of g.rede.amigos.values()) { if (a.puxa && (T - a.puxa.t > 4.2 || a.e?.c || a.puxa.v.removed)) a.puxa = null; if (a.susto && T > a.susto.ate) this.acalma(a); }
  }
}

function cai(p, Q) { const g = p.game; p.ragdoll(V(Q.x, 0.9, Q.z), V(Q.x * 0.3, 0.1, Q.z * 0.3), { zona: 'tronco', tensao: 0.95, min: 0.9 }); g.audio.golpe?.('corpo', 0.5, p.pos.x, p.pos.y, p.pos.z); p.cam.shake = max(p.cam.shake, 0.6); p.hurt(4); }
// Quem está a ser puxado: não manda no corpo até bater no chão
class Puxado {
  constructor(p, Q) { this.p = p; this.Q = Q; this.t = 0; }
  larga() { const p = this.p; if (p.emb === this) p.emb = null; p.b.pas?.larga(); }
  passo(dt) { const p = this.p, b = p.b; this.t += dt; p.vel.set(0, 0, 0); p.desloca(0, -2 * dt, 0); p.speed = 0; p.grounded = true; p.mostra(dt, { speed: 0, firme: true, agarrado: 1, luta: 1 }); if (b.pas && b.pas.u < 0.82 && this.t < 1) return; const r = b.root; p.pos.x = r.position.x; p.pos.z = r.position.z; t1.set(0, 0, 1).applyQuaternion(r.quaternion); p.yaw = atan2(t1.x, t1.z); this.larga(); cai(p, this.Q); }
}

// ---------- Quem puxa, passo a passo ----------
class Tirada extends Embarque {
  constructor(p, v, a, T) { super(p, v); this.a = a; this.T = T; }
  passo(dt, locked) {
    const { p, v, g, a } = this; this.t += dt; this.ft += dt; p.stam = clamp(p.stam + dt / 7, 0, 1); p.air = 0; if (v.removed || v.dead || g.dying || p.car || p.agarrado || p.preso || p.guia || locked || p.health < this.vida - 3 || (v.driver && v.driver !== a) || (!this.fora && !g.rede.amigos.has(a.id))) return this.larga(); this.vida = p.health; this[this.f](dt);
  }
  pede() { if (this.pediu) return; this.pediu = true; this.T.manda(this.a, PEDE, this.s); }
  larga() { const pediu = this.pediu && !this.fora; this.pediu = false; super.larga(); if (pediu) this.T.manda(this.a, LARGA); }
  falha(txt, seg = 5) { this.larga(); this.a.tcE = this.g.time + seg; this.g.hud.toast(txt); }
  ja() { this.falha('Não há espaço para chegar à porta', 3); }
  // Resposta de quem vai ao volante
  nega(fugiu) { if (this.fora) return; this.pediu = false; if (fugiu) this.escapou(); else this.falha(`Agora não dá para tirar ${this.a.nome} dali`, 8); }
  escapou() { const { p, v, g, s, a } = this, L = t1.set(s, 0, 0).applyQuaternion(v.rq), x = L.x * 1.8 + v.fwd.x * 0.9, z = L.z * 1.8 + v.fwd.z * 0.9; this.larga(); a.tcE = g.time + 3; p.empurrao(x, z); p.b.toca('cambaleia', { cola: 0.07, espelho: s < 0 }); g.audio.golpe?.('chapa', 0.3, v.pos.x, v.pos.y, v.pos.z); g.hud.toast(`${a.nome} arrancou a tempo`); }
  chega(dt) { const p = this.p; p.vel.set(0, 0, 0); this.muda(this.v.assento ? 'empurra' : this.porta ? 'abre' : 'puxa'); this[this.f](dt); }
  saiu() { if (this.fora) return true; if (this.a.v === this.v || this.v.driver) return false; const { g, v } = this; this.fora = true; this.tF = this.ft; if (this.porta) v.porta(this.porta, 9, 1); crime(g, v); g.n.avisa('tirouJogador', this.a, v); return true; }
  abre(dt) {
    const { p, v, s, porta } = this, m = puxador(v), a = v.asp.pecas.get(porta)?.a ?? 0, lado = s > 0 ? 'E' : 'D'; if (!this.abriu && this.desiste()) return this.larga(); if (v.speed > 3.2) return this.escapou();
    this.encosta(dt, v.S.W / 2 + 0.5 + a * 0.1, this.z - a * 0.06, -PI / 2 + 0.12); naPorta(v, porta, s * m[0], m[1], m[2], this.H); p.b.segura(lado, this.H, 0.05); this.pose(dt); if (this.ft < 0.17) return; if (!this.abriu) { this.abriu = true; v.porta(porta, 9, 1); this.pede(); return; } if (a > 0.7 || this.ft > 0.75) { p.b.segura(lado, null); this.muda('puxa'); }
  }
  corpo() { const b = this.a.b; return b?.root.visible ? b : null; }
  puxa(dt) {
    const { v, s, a } = this, W = v.S.W / 2, t = this.ft, zs = lugar(v, 0)?.z ?? this.z, z0 = min(zs - 0.1, this.z + 0.34); this.pede();
    if (!this.saiu()) { if (v.speed > 3) return this.escapou(); if (t > 2.6) return this.falha(`${a.nome} não largou o volante`); const q = sin(t * 19) * 0.09 * smooth(0.2, 0.4, t); this.encosta(dt, W + 0.42 - q * 0.6, z0, -1.25 + q); this.agarra(dt, 0.9 * smooth(0, 0.24, t) + q, smooth(0.06, 0.26, t)); return; }
    const u = (t - this.tF) / 0.72; this.encosta(dt, lerp(W + 0.42, W + 0.72, smooth(0, 0.5, u)), lerp(z0, zs + 0.2, smooth(0, 0.7, u)), lerp(-1.25, -2.75, smooth(0.1, 0.9, u)), 10); this.agarra(dt, 0.95 * (1 - smooth(0.05, 0.6, u)) - 0.12 * smooth(0.4, 0.8, u), 1 - smooth(0.8, 0.95, u)); if (u > 1.02) this.entra();
  }
  // De uma mota, é um empurrão: quem lá vai cai para o outro lado
  empurra(dt) {
    const { p, v, g, a } = this; if (!this.pediu && !this.fora) { p.b.toca('empurrao', { cola: 0.07 }); g.n.evento('lt', EMPURRAO, 0, 10); this.pede(); } this.encosta(dt, v.S.W / 2 + 0.36, this.z, -PI / 2); this.pose(dt); if (this.saiu()) { if (this.ft - this.tF > 0.35) this.entra(); } else if (v.speed > 4) this.escapou(); else if (this.ft > 2.2) this.falha(`${a.nome} segurou-se bem`);
  }
}
