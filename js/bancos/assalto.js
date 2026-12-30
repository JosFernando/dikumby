// O assalto ao Banco da Baía, por conta de quem joga. Entra-se com uma arma, puxa-se o lenço para a cara e o salão deita-se
// ao chão. O Sô Zé pousa a pistola, baixa-se a grade, o gerente abre o cofre e enche-se o saco: gavetas, cofre, caixa 17 e o
// que houver de valor nas outras salas. Cada coisa se vê ir da prateleira para a mão e da mão para o saco. Depois é fugir, e
// contar o kumbu quando a polícia desistir. Ninguém se magoa: aqui dentro não há tiro que acerte. Tudo inventado.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { POSE, noCorpo } from '../gente/poses.js';
import { maoLivre, noSitio } from '../gente/maos.js';
import { gesto, inclina } from '../gente/gestos.js';
import { Leva } from '../gente/assalto.js';
import { nasCostas, semAlca } from '../gente/carga.js';
import { objecto } from '../gente/aderecos.js';
import { ARMA, LISTA } from '../armas/lista.js';
import { monta } from '../armas/modelos.js';
import { lugar } from '../carros/sentado.js';
import { Planos, guiado, vaiPara } from '../cap1/cenas.js';
import { rumo, semFicar } from '../missoes/golpe.js';
import { S0 } from '../missoes/golpe_sala.js';
import { maco } from './balcao.js';
import { dampAngle, fmtKz, smooth, wrapAngle } from '../util.js';
const { sin, cos, atan2, hypot, abs, min, max, ceil, random, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SUL = PI, BAIXO = V(0, -1, 0), CIMA = V(0, 1, 0), pick = L => L[(random() * L.length) | 0], K0 = [0, 0, 0, 0];
const A = V(), B = V(), F = V(), L = V(), P = V(), D = V(), PUNHO = V(0.03, -0.12, 0.035);
// Segundos até a polícia chegar, e quanto demora a fechadura do cofre
const POLICIA = 150, TARDE = 35, FECHADURA = 22, CHEIO = 7000;

// ---------- O que se veste e o que se leva ----------
// Lenço por cima do nariz, com a ponta para baixo, preso ao osso da cabeça
let gLenco, gSaco; const lenco = g => { if (!gLenco) { const b = new GB(), c = col('#a3202a'), e = col('#f2e6d0'); b.sphere(0, 0.045, 0.024, 0.083, 0.066, 0.1, c, K0, 20, 12); b.lathe(0, 0.052, [[0.001, -0.115], [0.03, -0.07], [0.062, -0.02], [0.072, 0.02]], 14, c, K0); for (let i = 0; i < 7; i++) { const a = -1.05 + i * 0.35; b.sphere(sin(a) * 0.08, 0.05 + (i % 2) * 0.022, 0.026 + cos(a) * 0.097, 0.007, 0.007, 0.005, e, K0, 6, 4); } b.sphere(0, 0.052, -0.082, 0.03, 0.02, 0.018, c, K0, 8, 6); gLenco = b.build(); } const m = new THREE.Mesh(gLenco, g.M.prop); m.castShadow = true; return m; };
// Saco de lona com a boca aberta: a origem é a pega. Cresce conforme se enche
const saco = g => { if (!gSaco) { const b = new GB(), c = col('#2c3338'), d = col('#3c464c'), e = col('#12161a'); b.lathe(0, 0, [[0.001, -0.44], [0.1, -0.435], [0.15, -0.39], [0.17, -0.29], [0.15, -0.17], [0.115, -0.1], [0.125, -0.05], [0.118, -0.05], [0.105, -0.1], [0.001, -0.12]], 18, c); b.lathe(0, 0, [[0.116, -0.112], [0.124, -0.1], [0.116, -0.088]], 18, col('#b98a55')); b.tube([[-0.115, -0.06, 0], [-0.08, 0.0, 0], [0, 0.018, 0], [0.08, 0.0, 0], [0.115, -0.06, 0]], 0.011, 6, d); b.lathe(0, 0, [[0.001, -0.115], [0.1, -0.11]], 14, e); gSaco = b.build(); } const m = new THREE.Mesh(gSaco, g.M.prop); m.castShadow = true; return m; };
const joia = g => { const b = new GB(); b.cbox(0, 0.03, 0, 0.17, 0.05, 0.13, col('#5a1f3a')); b.cbox(0, 0.03, 0, 0.174, 0.008, 0.134, col('#d6a62c')); return new THREE.Mesh(b.build(), g.M.prop); };
const VALOR = {
  relogio: { nome: 'Levar o relógio de ouro', kz: 500, m: g => objecto(g, 'relogio') || joia(g), p: [9.32, 0.83, 1.0], de: [9.0, 1.72] },
  moedas: { nome: 'Levar as moedas antigas', kz: 400, p: [-5.5, 0.46, -10.35], de: [-5.5, -9.72], m: g => { const b = new GB(); b.cbox(0, 0.05, 0, 0.3, 0.1, 0.22, col('#4b3320')); for (let i = 0; i < 6; i++) b.lathe(-0.1 + (i % 3) * 0.1, -0.05 + (i > 2) * 0.1, [[0.001, 0.1], [0.032, 0.1], [0.032, 0.108 + (i % 3) * 0.008], [0.001, 0.108 + (i % 3) * 0.008]], 12, col(i % 2 ? '#d6a62c' : '#c2c8ca'), [0, 0.4, 0, 0]); return new THREE.Mesh(b.build(), g.M.prop); } },
  estatueta: { nome: 'Levar a estatueta', kz: 350, p: [7.35, 1.35, -1.28], de: [7.4, -0.68], m: g => { const b = new GB(), c = col('#3a2416'); b.lathe(0, 0, [[0.001, 0], [0.05, 0], [0.05, 0.02], [0.028, 0.035], [0.034, 0.08], [0.024, 0.12], [0.036, 0.15], [0.018, 0.175], [0.03, 0.2], [0.022, 0.235], [0.001, 0.24]], 12, c); return new THREE.Mesh(b.build(), g.M.prop); } },
  papeis: { nome: 'Levar o envelope do Falcato', kz: 250, p: [8.95, 1.41, -10.5], de: [8.95, -9.82], m: g => { const b = new GB(); b.cbox(0, 0.012, 0, 0.32, 0.024, 0.22, col('#d8c08a')); b.cbox(0, 0.026, 0, 0.05, 0.008, 0.05, col('#a3202a')); return new THREE.Mesh(b.build(), g.M.prop); }, diz: 'Nomes, datas e contas. Isto vale mais do que dinheiro.' },
};
export const melhor = W => { const serve = id => ARMA[id]?.mun && W.inv[id] && ARMA[id].grupo !== 6; return serve(W.id) ? W.id : serve(W.ult) ? W.ult : LISTA.find(a => serve(a.id))?.id; };

// ---------- Gente rendida ----------
const eixos = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };
// Mãos ao alto, de pé, sentado ou a andar: as palmas à altura das orelhas, viradas para a frente
class Rende { constructor(e) { this.e = e; this.E = new Leva('E'); this.D = new Leva('D'); this.E.corpo = this.D.corpo = true; this.on = 1; this.ex = random() * 9; e.aposPose = this.f = (b, dt) => this.faz(b, dt); } faz(b, dt) { if (b.rag) return; b.root.updateWorldMatrix(true, false); b.bones[4].updateWorldMatrix(true, false); eixos(b.root.rotation.y); const t = this.e.dono ? this.ex + (this.t = (this.t || 0) + dt) : 0; for (const [k, s] of [[this.E, 1], [this.D, -1]]) { if (this.on) { A.set(0, 0.06, 0).applyMatrix4(b.bones[4].matrixWorld).addScaledVector(L, s * 0.27).addScaledVector(F, 0.13); A.y += sin(t * 5 + s) * 0.006; k.vai(A, P.copy(F).addScaledVector(L, -s * 0.25), D.copy(CIMA).addScaledVector(L, s * 0.12), 10, 9); } else k.solta(7); k.faz(b, dt, 0.9); } } larga() { this.on = 0; if (this.e.aposPose === this.f) this.e.aposPose = null; if (this.e._b) for (const l of ['E', 'D']) maoLivre(this.e._b, l); } }
const quieto = e => { e.st = 'idle'; e.wt = 1e9; e.sp = 0; e.ia = null; e.face = false; };
const chao = e => { quieto(e); e.senta = 0; e.mao = null; e.gesto(POSE.refem, 1e9); };

class Roubo {
  constructor(m, s) {
    Object.assign(this, { m, g: m.g, n: m.n, p: m.p, s, b: s.banco, kz: 0, t: POLICIA, anda: false, fora: false, sir: 0, act: null, mandou: 0, cofreT: -1, nivel: 3, L: new Set(), tx: '', deu: 0 }); this.saco = saco(this.g); this.saco.scale.setScalar(0.72); this.mE = new Leva('E'); this.mD = new Leva('D'); for (const k of [this.mE, this.mD]) k.v = 3.4; this.V = [];
    this.nota = maco(this.g, 3); this.nota.visible = false; this.g.scene.add(this.nota); m.noFim(() => this.limpa());
  }
  limpa() { const p = this.p; p.forcaMira = null; p.carga = 0; if (p.aposPose === this.f) p.aposPose = null; for (const l of ['E', 'D']) maoLivre(p.b, l); semAlca(this.saco); this.saco.removeFromParent(); this.nota.removeFromParent(); this.cara?.removeFromParent(); for (const v of this.V) v.m.removeFromParent(); this.g.hud.timer(); }
  w(x, y, z) { return this.s.mundo(x, y, z); }
  ca(x, z) { const P = this.p.pos; return hypot(P.x - this.s.O.x - x, P.z - this.s.O.z - z); }
  diz(e, t, seg = 2.4) { if (e && !e.gone) this.g.vida.fala.diz(e, t, seg); }
  // ---------- O saco ----------
  costas() { this.saco.scale.setScalar(0.72 + 0.4 * min(1, this.kz / CHEIO)); nasCostas(this.saco, this.p.b, this.g.M.prop); }
  naMao() { semAlca(this.saco); this.saco.removeFromParent(); this.p.b.bones[7].add(this.saco); this.saco.position.set(0, -0.1, 0.02); this.saco.quaternion.identity(); }
  // Uma coisa para o saco. o: { p: ponto no mundo, vezes, tira(i): o que se deixa de ver, seg }
  tira(o) { this.act = { ...o, t: 0, i: 0, u: 0, fim: 9, vezes: o.vezes || 1 }; const p = this.p; p.preso = true; p.vel.set(0, 0, 0); this.yaw = atan2(o.p.x - p.pos.x, o.p.z - p.pos.z); this.naMao(); p.aposPose = this.f = (b, dt) => this.corpo(b, dt); }
  corpo(b, dt) {
    const a = this.act, p = this.p; if (!a) { this.mE.solta(9); this.mD.solta(9); this.mE.faz(b, dt); this.mD.faz(b, dt); if (!this.mE.uso && !this.mD.uso && p.aposPose === this.f) p.aposPose = null; return; }
    const y0 = p.pos.y, baixo = a.p.y - y0 < 0.62 ? 1 : 0, w = smooth(0, 0.22, a.t) * (1 - smooth(a.fim - 0.2, a.fim, a.t)); if (baixo) noCorpo(b, POSE.mexe, w, this.g.time, 0.3); else inclina(b, 0.16 * w); eixos(p.yaw); const h = baixo ? 0.62 : 0.92;
    /* a esquerda segura a boca do saco aberta */ A.copy(p.pos).addScaledVector(F, baixo ? 0.42 : 0.3).addScaledVector(L, 0.2); A.y = y0 + h; this.mE.vai(A, P.copy(L).negate(), D.copy(BAIXO).addScaledVector(F, 0.35), 14, 11);
    const u = a.u; if (u < 0.5) { B.copy(a.p); const dx = B.x - p.pos.x, dz = B.z - p.pos.z, d = hypot(dx, dz) || 1, k = min(d, 0.68) / d; B.set(p.pos.x + dx * k, B.y + 0.05, p.pos.z + dz * k); this.mD.vai(B, BAIXO, D.copy(F).addScaledVector(BAIXO, 0.35), 15, 11); } else { B.copy(A).addScaledVector(L, -0.1).addScaledVector(F, 0.03); B.y += 0.05 - 0.14 * smooth(0.74, 0.9, u); this.mD.vai(B, P.copy(L).addScaledVector(BAIXO, 0.4), D.copy(BAIXO).addScaledVector(L, 0.3), 15, 11); }
    this.mE.faz(b, dt, 0.35); this.mD.faz(b, dt, u > 0.36 && u < 0.86 ? 0.35 : 0.8); const tem = a.nota !== false && u > 0.4 && u < 0.86; this.nota.visible = tem && !a.coisa; const o = a.coisa || this.nota; if (tem) { const q = b.bones[10]; q.updateWorldMatrix(true, false); o.position.copy(PUNHO).applyMatrix4(q.matrixWorld); o.rotation.set(0.2, p.yaw, 0); if (a.coisa) o.visible = true; }
  }
  // Devolve verdadeiro enquanto as mãos estão ocupadas
  mexe(dt) {
    const a = this.act; if (!a) return false; const VOLTA = 0.72, p = this.p; a.fim = 0.16 + a.vezes * VOLTA + 0.22; a.t += dt; p.yaw = dampAngle(p.yaw, this.yaw, 13, dt); const k = (a.t - 0.16) / VOLTA, i = min(a.vezes - 1, max(0, Math.floor(k))); a.u = min(1, max(0, k - i));
    if (a.u > 0.42 && a.i === i) { a.i = i + 1; a.tira?.(i); this.g.audio.burst?.(0.09, 2300, 900, 0.06, 'bandpass', 0.7); } if (a.u > 0.84 && (a.j | 0) === i) { a.j = i + 1; this.soma(a.kz / a.vezes); if (a.coisa) a.coisa.visible = false; this.g.audio.burst?.(0.14, 1500, 500, 0.07, 'lowpass', 0.6); }
    if (a.t < a.fim) return true; this.act = null; this.nota.visible = false; p.preso = false; this.costas(); a.feito?.(); return false;
  }
  soma(v) { this.kz += v; this.m.d.kz = Math.round(this.kz); this.p.carga = 1 - 0.2 * min(1, this.kz / CHEIO); this.saco.scale.setScalar(0.72 + 0.4 * min(1, this.kz / CHEIO)); }
  // ---------- O relógio da polícia ----------
  tempo(dt) {
    if (!this.anda) return; const g = this.g, W = this.n.m.armas; if (W.ultTiro > this.tiro) { this.tiro = W.ultTiro; if (g.time > (this.avT || 0)) { this.avT = g.time + 5; this.t = max(0, this.t - 20); this.m.junto(this.m.fala('Gerente', pick(['Não dispare! Lá fora ouve-se tudo!', 'Calma! Assim a polícia vem mais depressa!']))); } }
    if (!this.fora) { this.t -= dt * (this.b.gA ? 1 : 1.35); g.hud.timer(max(0, this.t)); if (this.t < 10 && g.time > this.sir) { this.sir = g.time + 1; g.audio.tone?.(620, 620, 0.05, 0.05, 'square'); } if (this.t <= 0) { this.fora = true; this.t = 25; g.hud.timer(); this.b.poe('alarme'); this.m.junto(this.m.fala('Polícia', 'Saiam com as mãos no ar!')); } return; }
    if ((this.t -= dt) < 0 && this.nivel < 5) { this.t = 25; this.nivel++; } if (g.time > this.sir) { this.sir = g.time + 0.5; this.alto ^= 1; g.audio.tone?.(this.alto ? 960 : 720, this.alto ? 720 : 960, 0.46, 0.035, 'square'); }
  }
  // ---------- O gerente ----------
  async gerente(e) {
    const { m, b, s } = this, vive = () => !e.gone && this.n.dentro === s; this.mandou = 1; const R = new Rende(e); quieto(e); e.gesto(POSE.senta, 0.01); await m.dorme(0.5); e.senta = 0; e.larga?.(); await m.dorme(0.5); let C = [[7.5, 0.05], [7.35, 1.83], [6.1, 1.83]], fim = [1.02, -4.42], seg = 0;
    const anda = async () => { let la = false; e.ia = (q, dt) => { e.tr = 9; e.rodeio = 0; e.bate = false; const x = e.pos.x - s.O.x, z = e.pos.z - s.O.z; let [X, Z] = C.length ? C[0] : rumo(x, z, ...fim); const d = hypot(X - x, Z - z); if (C.length && d < 0.3) C.shift(); if (!C.length && hypot(fim[0] - x, fim[1] - z) < 0.22) { la = true; return { sp: 0, yaw: fim[2] ?? SUL, k: 7 }; } return { tx: X - x, tz: Z - z, sp: 2.5, k: 8, livre: true }; }; seg = 0; await m.espera(dt => { seg += dt || 0; return la || !vive() || seg > 26; }); if (vive() && !la) { const q = this.w(fim[0], 0, fim[1]); e.pos.x = q.x; e.pos.z = q.z; } };
    await anda(); if (!vive()) return; e.yaw = SUL; R.larga(); const D_ = new Leva('D'), E_ = new Leva('E'), PA = V(0, 0, -1), CI = V(0, 1, 0.15).normalize(), y = this.w(0, 0, 0).y; e.aposPose = (c, dt) => { const a = 0.25 + 0.55 * sin(b.roda * 1.6); D_.vai(A.set(s.O.x + 1.5 + cos(a) * 0.4, y + 1.15 + sin(a) * 0.4, s.O.z - 4.93), PA, CI, 16); E_.vai(B.set(s.O.x + 0.78, y + 1.34, s.O.z - 5.0), PA, CI, 16); inclina(c, 0.1); D_.faz(c, dt, 0.35); E_.faz(c, dt, 0.9); };
    this.diz(e, 'Fechadura de tempo. É esperar!', 3); this.cofreT = FECHADURA; await m.espera(dt => { this.cofreT -= dt || 0; b.roda += (dt || 0) * (this.cofreT < 1.2 ? 6 : 0.9); return this.cofreT <= 0 || !vive(); }); if (!vive()) return; e.aposPose = null; if (e._b) for (const l of ['E', 'D']) maoLivre(e._b, l);
    const R2 = new Rende(e); C = [[-0.2, -3.9]]; fim = [-0.7, -3.2, 0.5]; this.g.audio.golpe?.('chapa', 0.5); await m.dorme(0.3); await anda(); b.cofre(true); this.g.audio.porta?.('ferro', ...this.w(1.5, 1.2, -5.2).toArray()); this.g.audio.tone?.(70, 44, 1.1, 0.22, 'sawtooth'); this.diz(e, 'Está aberto! Leve e vá-se embora!', 3); await m.dorme(1.6); R2.larga(); if (vive()) chao(e);
  }
}

// ---------- Primeira parte: dentro do banco ----------
const GRITO = ['Aiué, minha mãe!', 'Calma! Calma!', 'Eu só vim pagar a luz!', 'Ninguém se mexe, avó!', 'Leva a minha senha, leva!'];
async function dentro(m) {
  const { g, n, p } = m, s = n.dentro; if (s?.id !== 'sede') m.falha('O banco já fechou'); semFicar(m); const b = s.banco, G = b.G, W = n.m.armas; s.fila?.fecha(); const R = m.r = new Roubo(m, s); m.d.kz = 0; b.normal(); b.presa = true; s.def.armas = true; m.noFim(() => { s.def.armas = false; }); m.semPolicia(); n.m.portas?.S?.assaltaram?.();
  const vivos = (...Q) => Q.map(o => o?.e).filter(e => e && !e.gone && !e.corta), fila = vivos(...G.fila, ...G.reserva), sent = vivos(...G.sentados), caixas = vivos(G.caixa2, G.lueji, G.outra), ger = vivos(G.gerente)[0], ze = vivos(G.ze)[0]; for (const e of [...fila, ...sent, ...caixas, ger, ze]) if (e) { e.intocavel = true; quieto(e); }
  for (const k in VALOR) { const q = VALOR[k], o = q.m(g); o.position.copy(R.w(...q.p)); g.scene.add(o); R.V.push({ ...q, m: o, k }); }

  // O lenço, a arma e o salão no chão
  const cara = R.cara = lenco(g), Q = new Planos(m, null), pt = (...a) => { const q = R.w(...a); return o => o.copy(q); }, rosto = (y = 1.5) => o => o.set(p.pos.x, p.pos.y + y, p.pos.z), arma = melhor(W); W.escolhe('maos', 1);
  await guiado(m, async H => {
    const k = R.w(-0.1, 0, 7.7), mE = new Leva('E'), mD = new Leva('D'); let fase = 0, t = 0; H.apos = (c, dt) => {
      if (!fase) return; t += dt; const sobe = smooth(0.3, 0.62, t), o = c.bones[4]; c.root.updateWorldMatrix(true, false); o.updateWorldMatrix(true, false); eixos(p.yaw); if (t > 0.28 && !cara.parent) c.bones[4].add(cara); cara.position.y = -0.075 * (1 - sobe); cara.scale.set(1, 0.55 + 0.45 * sobe, 1);
      for (const [q, l] of [[mE, 1], [mD, -1]]) { if (t < 0.8) q.vai(A.set(l * 0.085, -0.03 + 0.1 * sobe, 0.075).applyMatrix4(o.matrixWorld), P.copy(L).multiplyScalar(-l).addScaledVector(F, -0.5), D.copy(CIMA).addScaledVector(F, -0.25), 16, 13); else q.solta(9); q.faz(c, dt, 0.4); }
    };
    H.vai(k.x, k.z, SUL, 2.6); Q.ve(pt(-0.75, 1.62, 5.6), rosto(1.48), 33, { ate: pt(-0.5, 1.6, 5.85), seg: 3, dura: 0.35, livre: true, cine: true }); let e = 0; await m.espera(dt => (e += dt || 0) > 3 || H.la && abs(wrapAngle(p.yaw - SUL)) < 0.12); fase = 1; await m.dorme(1.15); if (!cara.parent) p.b.bones[4].add(cara); cara.position.y = 0; cara.scale.setScalar(1);
    H.apos = null; for (const l of ['E', 'D']) maoLivre(p.b, l); R.costas(); W.escolhe(arma, 1); g.audio.tiro?.('recarga', p.pos.x, p.pos.y + 1.2, p.pos.z); const alvo = p.forcaMira = R.w(-1.6, 1.35, 3); Q.ve(pt(2.55, 2.05, 10.1), pt(-2.2, 1.0, 5.4), 56, { ate: pt(2.2, 1.95, 9.8), seg: 4, dura: 0.01, livre: true, cine: true });
    m.junto(m.fala(n.nome(), 'Isto é um assalto! Toda a gente no chão!')); await m.dorme(0.5); fila.forEach((e, i) => n.daqui(0.1 + i * 0.22, () => { if (!e.gone) { chao(e); R.diz(e, GRITO[i % GRITO.length], 2.2); } })); for (const e of [...sent, ...caixas]) { n.daqui(0.15 + random() * 0.5, () => { if (e.gone) return; if (caixas.includes(e)) { e.larga(); e.mao = null; } else { e.mao = null; e.gesto(POSE.senta, 1e9); } new Rende(e); }); } n.daqui(1.7, () => R.diz(sent[1], GRITO[3], 2)); g.audio.voz?.('susto', p.pos.x - 4, p.pos.y + 1.4, p.pos.z - 2);
    let t2 = 0; await m.espera(dt => { t2 += dt || 0; alvo.copy(R.w(-1.6 + 2.6 * smooth(0.8, 2.6, t2), 1.35, 3)); return t2 > 3; });
  }); Q.solta(); p.forcaMira = null;

  // O Sô Zé
  if (ze) {
    p.cam.yaw = atan2(ze.pos.x - p.pos.x, ze.pos.z - p.pos.z); p.cam.pitch = 0.08; p.cam.t = null; const hD = new Leva('D'), hE = new Leva('E'), peito = V(); let t = 0, ve = 0, forca = 0, pis = null; const tiro = W.ultTiro; ze.larga(); ze.yaw = atan2(p.pos.x - ze.pos.x, p.pos.z - ze.pos.z); let baixa = 0;
    ze.aposPose = (c, dt) => { eixos(c.root.rotation.y); if (!baixa) { noSitio(c, 'D', 1, smooth(0, 0.4, t)); A.copy(ze.pos).addScaledVector(F, 0.42).addScaledVector(L, 0.24); A.y += 1.28; hE.vai(A, F, CIMA, 9, 7); } else { A.copy(ze.pos).addScaledVector(F, 0.36 + 0.12 * baixa).addScaledVector(L, -0.12); A.y += 1.05 - 0.98 * baixa; if (pis) hD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.6), F, 12, 12); else hD.solta(8); hE.vai(B.copy(c.root.position).addScaledVector(F, 0.2).addScaledVector(L, 0.34).setY(ze.pos.y + 1.45 - 0.7 * baixa), F, CIMA, 9, 9); } hD.faz(c, dt, 0.5); hE.faz(c, dt, 0.9); };
    R.diz(ze, 'Calma… calma lá com isso!', 3); m.obj('Aponta ao Sô Zé antes que ele carregue no alarme');
    await m.espera(dt => {
      t += dt; peito.set(ze.pos.x, ze.pos.y + 1.25, ze.pos.z); m.marcaEm(ze, 0.7, 2); const c = g.camera, x = peito.x - c.position.x, y = peito.y - c.position.y, z = peito.z - c.position.z, d = hypot(x, y, z) || 1; c.getWorldDirection(D); const mira = W.mira && (D.x * x + D.y * y + D.z * z) / d > 0.985; if (!forca && n.accao('as:ze', 'Apontar ao segurança', { tecla: 'G', d: -6 })) forca = 1; if (forca) { p.forcaMira = peito; p.yaw = dampAngle(p.yaw, atan2(peito.x - p.pos.x, peito.z - p.pos.z), 12, dt); }
      ve = mira || forca ? ve + dt : 0; g.hud.timer(max(0, 9 - t)); return ve > 0.45 || t > 9 || W.ultTiro > tiro;
    }); g.hud.timer(); m.semMarca(); m.obj(''); if (t > 9 || W.ultTiro > tiro) { R.t -= TARDE; R.diz(ze, 'O alarme já foi! Mas eu paro aqui.', 3); g.audio.tone?.(1400, 1400, 0.3, 0.06, 'square'); } else R.diz(ze, 'Pronto, pronto! Não ganho para isto.', 3);
    // Pousa a pistola e empurra-a pelo chão
    pis = monta(g, 'bengo'); if (pis && ze._b) { ze._b.bones[10].add(pis); pis.position.copy(PUNHO); } ze.gesto(POSE.encolhe, 1e9); let u = 0; await m.espera(dt => { u += dt || 0; baixa = smooth(0.35, 1.0, u); return u > 1.15; }); if (pis) { const de = R.w(1.62, 0.03, 9.62), ate = R.w(0.75, 0.03, 8.75), o = pis; o.removeFromParent(); g.scene.add(o); m.noFim(() => o.removeFromParent()); o.position.copy(de); o.rotation.set(0, 0.7, PI / 2); pis = null; g.audio.golpe?.('chapa', 0.15, de.x, de.y, de.z); let q = 0; m.junto(m.espera(dt => { q += dt || 0; const k = 1 - (1 - min(1, q / 0.9)) ** 2; o.position.lerpVectors(de, ate, k); o.rotation.y = 0.7 + k * 5; return q > 0.9; })); R.pistola = o; }
    await m.dorme(0.35); ze.aposPose = null; if (ze._b) for (const l of ['E', 'D']) maoLivre(ze._b, l); chao(ze); p.forcaMira = null;
  }

  // Por ordem de cada um: grade, portinhola, gerente, gavetas, cofre e o que mais houver
  R.anda = true; R.tiro = W.ultTiro; const mundo = (x, z, y = 0) => { const q = R.w(x, y, z); return { x: q.x, y: q.y, z: q.z }; }, botao = mundo(...S0.botao), bate = (q, txt) => { p.yaw = atan2(q.x - p.pos.x, q.z - p.pos.z); return gesto(g, 'mexe', { seg: 0.5, alvo: { ...q, y: q.y + 1.2 } }); };
  const aberto = () => b.gk < 0.25, X = [], junta = (id, x, z, r, texto, quando, faz, tecla) => X.push({ id, x, z, r, texto, quando, faz, tecla });
  junta('grade', S0.botao[0], S0.botao[1] - 0.45, 1.25, () => b.gA ? 'Subir a grade e sair' : 'Baixar a grade da rua', () => g.time > (R.gT || 0) && (b.gA ? !!R.kz || R.fora : !R.kz && !R.sai), () => { R.gT = g.time + 1.6; bate({ ...botao, z: botao.z + 0.5 }); if (b.gA) { b.gv = 0.7; b.grade(0); R.sai = true; if (!R.carro) R.carro = carro(m); } else { b.gv = 0.7; b.grade(1); } g.audio.porta?.('ferro', botao.x, botao.y + 1, botao.z); });
  junta('porta', 5.9, 3.65, 1.1, 'Abrir a portinhola', () => !b.pA, () => { bate(mundo(5.9, 3)); b.portinhola(true); });
  if (ger) junta('ger', 8.9, 0.6, 2.7, 'Mandar abrir o cofre', () => !R.mandou, () => { p.forcaMira = V(ger.pos.x, ger.pos.y + 0.9, ger.pos.z); p.yaw = atan2(ger.pos.x - p.pos.x, ger.pos.z - p.pos.z); n.daqui(1.4, () => { p.forcaMira = null; }); m.junto(m.falas([[n.nome(), 'O cofre. Agora, se faz favor.'], ['Gerente', 'Eu abro! Mas a fechadura demora.']])); m.junto(R.gerente(ger)); }); else R.mandou = 1, b.cofre(true);
  b.gav.forEach((o, i) => junta('gav' + i, o.onde[0], o.onde[1], 0.85, 'Esvaziar a gaveta', () => o.notas.visible, () => { o.uA = 1; g.audio.porta?.('abre', ...R.w(o.onde[0], 0.9, 2.5).toArray()); R.tira({ p: R.w(o.onde[0], 0.94, 2.5), kz: o.kz, vezes: o.kz > 400 ? 2 : 1, tira: k => { if (o.kz <= 400 || k) o.notas.visible = false; } }); }));
  b.macos.forEach((o, i) => junta('maco' + i, o.onde[0], o.onde[1], 1.0, 'Meter no saco', () => b.vA && o.visible, () => R.tira({ p: R.w(o.position.x, o.position.y + 0.1, o.position.z), kz: 500, vezes: 2, tira: k => { o.scale.y = k ? 1 : 0.5; if (k) o.visible = false; } })));
  let c17 = 0; const J17 = joia(g); J17.visible = false; g.scene.add(J17); m.noFim(() => J17.removeFromParent()); junta('c17', S0.c17[0], S0.c17[1], 1.1, () => c17 ? 'Levar as joias' : 'Abrir a caixa 17', () => b.vA && c17 < 2, () => { const q = R.w(S0.c17[0], 1.95, S0.c17[1] - 0.7); if (!c17) { c17 = 1; p.yaw = SUL; gesto(g, 'mexe', { seg: 0.6, alvo: q }); b.porta17(true); g.audio.porta?.('ferro', q.x, q.y, q.z); } else { c17 = 2; R.tira({ p: q, kz: 1200, coisa: J17 }); } });
  for (const v of R.V) junta('val:' + v.k, v.de[0], v.de[1], 1.0, v.nome, () => !v.levado, () => { v.levado = 1; R.tira({ p: v.m.position.clone(), kz: v.kz, coisa: v.m, feito: () => { if (v.diz) m.junto(m.fala(n.nome(), v.diz)); } }); });
  if (R.pistola) junta('pis', 0.75, 8.75, 1.0, 'Apanhar a pistola', () => R.pistola?.parent, () => { const o = R.pistola; gesto(g, 'apanha', { seg: 0.9, alvo: o.position }); n.daqui(0.55, () => { o.removeFromParent(); W.da('bengo', 15); g.hud.toast('Guardaste a pistola do Sô Zé', 'bom'); }); });
  const perto = f => { let q = null, md = 1e9; for (const x of X) { if (!f(x) || !x.quando()) continue; const d = R.ca(x.x, x.z); if (d < md) { md = d; q = x; } } return q; }, acha = id => X.find(x => x.id === id), cofre = { x: S0.cofre[0], z: S0.cofre[1] }, saida = { x: 0, z: 9.9 };
  const plano = () => { const kz = R.kz ? ` · ${fmtKz(Math.round(R.kz))}` : ''; if (R.sai || R.kz && !b.gA) { if (R.sai || R.fora) return ['Foge pela porta da rua', saida]; } if (!b.gA && !R.kz) return ['Baixa a grade: o botão está ao lado da porta', acha('grade')]; if (!b.pA) return ['Abre a portinhola, à direita do balcão', acha('porta')]; if (!R.mandou) return ['Vai ao gabinete e manda o gerente abrir o cofre', acha('ger')]; const gav = perto(x => /^gav/.test(x.id)); if (!b.vA) { const f = R.cofreT > 0 ? `O cofre abre em ${ceil(R.cofreT)} s` : 'O gerente vai abrir o cofre'; return gav ? [`${f}. Esvazia as gavetas`, gav] : [f, cofre]; } const mc = !R.fora && perto(x => /^(maco|c17)/.test(x.id)); if (mc) return ['Enche o saco no cofre' + kz, mc]; return b.gA ? ['Sobe a grade e foge' + kz, acha('grade')] : ['Foge pela porta da rua', saida]; };
  await m.espera(dt => {
    if (n.dentro !== s) return true; dt = dt || 0; R.tempo(dt); if (R.mexe(dt)) { m.semMarca(); return false; } if (b.presa && !b.gA && aberto() && (R.kz || R.sai)) b.presa = false; else if (b.gA) b.presa = true; const [txt, q] = plano(); if (txt !== R.tx) { R.tx = txt; m.obj(txt); } if (q) m.marcaEm(mundo(q.x, q.z), 0.75, 1.8); if (!n.livre()) return false;
    let k = null, md = 9; for (const x of X) { if (!x.quando()) continue; const d = R.ca(x.x, x.z) / x.r; if (d < 1 && d < md) { md = d; k = x; } } if (k && n.accao('as:' + k.id, typeof k.texto === 'function' ? k.texto() : k.texto, { d: md - 5 })) k.faz(); return false;
  }); R.anda = false; m.semMarca(); m.obj(''); g.hud.timer(); if (!R.kz) m.falha('Saíste de mãos a abanar');
}

// ---------- Segunda parte: a rua ----------
// Se não houver carro à porta, já lá está um, com a chave na ignição
function carro(m) { const g = m.g, O = m.p.pos; for (const v of g.vehicles) if (!v.removed && !v.dead && !v.boat && !v.driver && !v.remoto && v.S.W > 1 && v.speed < 1 && hypot(v.pos.x + 330, v.pos.z - 174) < 22) return v; void O; g.traffic.desocupa?.(-332.75, 171.5, 7); return m.carroEm('sedan', -332.75, 171.5, '#39424a', { yaw: PI }); }
async function fuga(m) {
  const { g, n, p, r: R } = m, P = g.police, v0 = R.carro && !R.carro.removed ? R.carro : carro(m); m.semPolicia(false); P.on = true; P.crime(R.nivel, 'Assalto ao banco!', true); P.heat = max(P.heat, R.nivel - 0.1); P.seen = 0; P.quando = g.time; let no = null, tx = ''; const poe = v => { semAlca(R.saco); R.saco.removeFromParent(); const l = v.S.W < 1 ? null : lugar(v, 1); if (l) { v.mesh.add(R.saco); R.saco.position.set(l.x, l.y + 0.4, l.z + 0.05); R.saco.quaternion.identity(); } else { R.costas(); } falta = !l && !(v.S.W < 1); }; let falta = false; /* o carro pode ainda estar a ser montado: tenta-se outra vez */
  await m.espera(() => { const v = p.car; if (v !== no) { no = v; if (v) { poe(v); p.carga = 0; } else { R.costas(); p.carga = 1 - 0.2 * min(1, R.kz / CHEIO); } } else if (v && falta && lugar(v, 1)) poe(v); if (!P.level) return true; const t = v ? 'Despista a polícia' : 'Entra no carro e foge'; if (t !== tx) { tx = t; m.obj(t); } if (!v && !v0.removed && !v0.dead) { m.marcaEm(v0, 2.2, 2.8); g.setRoute(v0.pos.x, v0.pos.z, true); } else m.semMarca(); return false; }); m.semMarca(); m.obj('');
}

// ---------- Terceira parte: contar ----------
async function contar(m) {
  const { g, n, p, r: R } = m; let no = p.car, s = null, tx = ''; const diz = t => { if (t !== tx) { tx = t; m.obj(t); } };
  // Nunca no meio da estrada: há um sítio livre ali ao pé, fora do alcance dos carros, e é lá que se conta
  await m.espera(() => { if (p.car !== no) { no = p.car; s = null; if (!no) R.costas(); } if (p.car) { diz('Sai do carro num sítio calmo e conta o kumbu'); m.semMarca(); return false; } if (!s || hypot(s.x - p.pos.x, s.z - p.pos.z) > 45) { s = g.city.acha(p.pos.x, p.pos.z, 1, 40) || g.city.acha(p.pos.x, p.pos.z, 0.6, 60, 0.3) || { x: p.pos.x, y: p.pos.y, z: p.pos.z }; m.marcaEm(s, 1); } diz('Leva o saco para o passeio e conta o kumbu'); return hypot(s.x - p.pos.x, s.z - p.pos.z) < 1.9 && abs(p.pos.y - s.y) < 1.6 && n.accao('as:conta', 'Contar o kumbu', { d: 0.3 }); }); m.semMarca(); m.obj('');
  // Virado para onde a câmara tem espaço à frente e não fica na faixa dos carros
  const y = (() => { let bom = p.yaw, nota = -9; for (let i = 0; i < 12; i++) { const a = p.yaw + i * PI / 6, dx = sin(a) * 1.75 + cos(a), dz = cos(a) * 1.75 - sin(a), h = g.phys.cast(s.x, s.y + 1.05, s.z, dx / 2.02, 0.05, dz / 2.02, 2.8), E = g.traffic.roads.nearestEdge(s.x + dx, s.z + dz), q = (h ? h.timeOfImpact ?? h.toi ?? 0 : 2.8) - (E && E.d < E.e.hw + 0.4 ? 1.2 : 0) - abs(wrapAngle(a - p.yaw)) * 0.08; if (q > nota) { nota = q; bom = a; } } return wrapAngle(bom); })();
  const c = { x: s.x, y: p.pos.y, z: s.z }, f = V(sin(y), 0, cos(y)), l = V(cos(y), 0, -sin(y)), chaoY = s.y ?? c.y, Q = new Planos(m, null), total = Math.round(R.kz), N = 5, M = [];
  await guiado(m, async H => {
    n.m.armas?.escolhe('maos', 1); await vaiPara(m, H, c, y, 1.8, 3); c.y = p.pos.y; H.yaw = y; semAlca(R.saco); R.saco.removeFromParent(); g.scene.add(R.saco); R.saco.rotation.set(0, y, 0); /* o saco à direita, os maços à frente e à esquerda, do lado da câmara: nada tapa a cara nem as mãos */ R.saco.position.set(c.x + f.x * 0.34 - l.x * 0.4, chaoY + 0.44 * R.saco.scale.x, c.z + f.z * 0.34 - l.z * 0.4); R.cara?.removeFromParent(); for (let i = 0; i < N; i++) { const o = maco(g, 3); o.visible = false; g.scene.add(o); M.push(o); m.noFim(() => o.removeFromParent()); }
    H.pose = POSE.ajoelha; const mE = new Leva('E'), mD = new Leva('D'); let t = 0; const VOLTA = 0.62, boca = V(R.saco.position.x + l.x * 0.05, chaoY + 0.42, R.saco.position.z + l.z * 0.05), sitio = i => { const a = 0.5 + 0.02 * (i % 2), e = -0.04 + 0.19 * (i % 2); return A.set(c.x + f.x * a + l.x * e, chaoY + 0.02 + 0.105 * (i >> 1), c.z + f.z * a + l.z * e); }, coxa = V(c.x + f.x * 0.27 + l.x * 0.13, chaoY + 0.5, c.z + f.z * 0.27 + l.z * 0.13), mostra = V(c.x + f.x * 0.36 + l.x * 0.03, chaoY + 0.78, c.z + f.z * 0.36 + l.z * 0.03);
    H.apos = (b, dt) => { eixos(y); if (t < 0.35) return; const k = (t - 0.5) / VOLTA, i = max(0, min(N - 1, Math.floor(k))), u = k - i, fim = smooth(N + 0.2, N + 0.8, k); inclina(b, -0.42 * fim); b.bones[4].rotation.x -= 0.4 * fim; for (let j = 0; j < min(N, Math.floor(k)); j++) { if (j === N - 1 && k >= N + 0.35) break; M[j].visible = true; sitio(j); M[j].position.copy(A); M[j].rotation.set(0, y + (j % 3) * 0.12, 0); } /* mesmo que falhe uma imagem, nenhum maço fica no ar */ mE.vai(coxa, BAIXO, D.copy(F).addScaledVector(L, -0.2), 12, 9); if (k < N) { const q = sitio(i); q.y += 0.09; if (u < 0.45) mD.vai(boca, BAIXO, D.copy(BAIXO).addScaledVector(F, 0.5), 15, 10); else mD.vai(q, BAIXO, F, 15, 10); if (u >= 0.86) { M[i].visible = true; sitio(i); M[i].position.copy(A); M[i].rotation.set(0, y + (i % 3) * 0.12, 0); } } else { /* no fim levanta um maço e mostra-o */ if (k < N + 0.35) mD.vai(B.copy(sitio(N - 1)).setY(A.y + 0.09), BAIXO, F, 15, 10); else { mD.vai(mostra, D.copy(L).addScaledVector(F, -0.4), P.copy(CIMA).addScaledVector(L, 0.35), 7, 9); } } mE.faz(b, dt, 0.4); mD.faz(b, dt, 0.4); /* o maço que vai na mão, só depois de a mão estar no sítio */ const leva = k < N ? u > 0.4 && u < 0.86 ? i : -1 : k >= N + 0.35 ? N - 1 : -1; if (leva >= 0) { const o = M[leva], h = b.bones[10]; h.updateWorldMatrix(true, false); o.visible = true; o.position.copy(PUNHO).applyMatrix4(h.matrixWorld); if (k < N) o.rotation.set(0, y, 0); else o.rotation.set(1.1, y + 0.5, 0, 'YXZ'); } };
    Q.ve(o => o.set(c.x + f.x * 1.75 + l.x * 1.0, c.y + 1.15, c.z + f.z * 1.75 + l.z * 1.0), o => o.set(c.x + f.x * 0.26 - l.x * 0.04, c.y + 0.56, c.z + f.z * 0.26 - l.z * 0.04), 50, { seg: 4, dura: 0.6, cine: true }); let dito = 0; await m.espera(dt => { t += dt || 0; const k = min(1, max(0, (t - 0.7) / (N * VOLTA))); g.hud.race(null, null, null, k, fmtKz(Math.round(total * k / 50) * 50)); const i = Math.floor(k * N); if (i > dito) { dito = i; g.audio.tone?.(780 + i * 90, 1180 + i * 90, 0.07, 0.06, 'triangle'); } return t > 0.7 + N * VOLTA + 0.7; }); g.hud.race(); m.junto(m.fala(n.nome(), total >= 4500 ? 'Isto sim, é kumbu!' : 'Já dá para o mês.')); await m.dorme(1.3); H.pose = 0; H.apos = null; for (const o of M) o.visible = false; R.saco.visible = false; await m.dorme(0.4);
  }); Q.solta();
}

export function missao(g) {
  const H = g.n.m.missoes, L_ = { nome: 'Por tua conta', cor: '#7a2a22' }; return [L_, { id: 'assaltobanco', t: 'Assalto ao Banco da Baía', quem: 'O assalto', avulsa: true, semVolta: true, salas: ['sede'], premio: m => m.d.kz || 0, fim: 'Kumbu contado', depois: () => { (g.stats.bancos = (g.stats.bancos || 0) + 1); H.publica('Assalto na Marginal', 'Levaram um saco de kumbu do Banco da Baía, em pleno dia. Ninguém se magoou. O banco reabre depois de arranjar a grade.'); g.n.m.fama?.muda?.({ r: 1, s: 12 }, true); }, passos: [{ nome: 'No banco', faz: dentro }, { nome: 'A fuga', faz: fuga }, { nome: 'O kumbu', faz: contar }] }];
}
export const comeca = g => g.n.m.missoes.corre(...missao(g));
