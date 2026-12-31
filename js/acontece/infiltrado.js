// O Infiltrado: o grupo leva uma mala de kumbu a pé, da Marginal até à Fortaleza, mas um deles trabalha em segredo para os gatunos. A meio do
// caminho pára tudo para votar, e o mais votado sai, mesmo que seja inocente. Se chegar pelo menos metade do kumbu ganha o grupo; se não, o traidor.
// São cinco lugares: primeiro as pessoas que lá estão, e a cidade preenche o que faltar. Não há quem mande: a conta de quem é o traidor sai do
// número do acontecimento, feita pela pessoa com a chapa mais baixa, que a diz aos outros; cada um soma o que os outros já estragaram.
import * as THREE from 'three';
import { acaso } from '../comum.js';
import { clamp, damp, fmtKz } from '../util.js';
import { gestoDe } from '../gente/gestos.js';
import { POSE } from '../gente/poses.js';
import { temMalha } from '../people.js';
import { chapa } from './base.js';
import { conta, longe, tilinta } from './macos.js';
import { Quente } from './quente.js';
import { Chao } from './sitio.js';

const { hypot, round, floor, min, max, sin, cos, atan2, random, PI } = Math, LUGARES = 5, VOTA = 28, ESPERA = 34, NINGUEM = 9e6, V = new THREE.Vector3();
export const PARTIDA = { x: -350, z: -20 }, CHEGADA = { x: -396, z: 462 }, MEIO = 212;
// Quem a cidade põe no grupo: nome, aspecto, o que diz ao começar
const GENTE = [['Tonico', 'barbeir', 'Bora, malta. Ninguém se separa.'], ['Edmilson', 'func6', 'Olho na mala, por favor.'], ['Gilson', 'lotad', 'Eu cá só confio em mim.'], ['Marlene', 'tranc', 'Isto cheira-me mal.'], ['Adilson', 'mecan2', 'Andem, que está quente.']];
const TEL = ['Já vou, é uma chamada.', 'Só um minuto, wi.', 'Estou, mãe?', 'Vão andando, já vos apanho.'], CAIU = ['Epá, caiu kumbu da mala!', 'Quem mexeu na mala?', 'A mala vai aberta!'];
// Ao que se manda: [conta] 1 está no grupo · 2 leva a mala · 4 foi expulso
const DENTRO = 1, LEVA = 2, FORA = 4;

export class Infiltrado extends Quente {
  constructor(M, e, o) {
    super(M, e, o); const c = this.g.city; this.q = { x: PARTIDA.x, z: PARTIDA.z, y: c.ground(PARTIDA.x, PARTIDA.z) }; this.pm = false; this.perda = 0; this.voto = 0; this.tr = 0; this.exp = 0; this.tv = 0; this.fim = 0; this.ch = 0; this.vi = 0; this.N = []; this.rasto = []; this.pid = 0; this.sus = 0; this.tc = 0; this.tt = 14; this.tg2 = 0; this.pagou = false; this.dentro = false; this.cedo = true;
  }
  get eu() { return chapa(this.g.rede.eu) + 10; }
  // As pessoas a sério no grupo, por ordem da chapa: a primeira faz as contas
  get gente() { const L = this.outros().filter(a => a.ev[1] & DENTRO).map(a => ({ c: chapa(a.id) + 10, nome: a.nome, a, fora: !!(a.ev[1] & FORA) })); if (this.pm) L.push({ c: this.eu, nome: 'tu', eu: true, fora: this.exp === this.eu }); return L.sort((a, b) => a.c - b.c); }
  get mando() { return this.pm && this.gente[0]?.eu; }
  get codigo() { return this.tr % 1e7; }
  // Quantos lugares preenche a cidade
  get extra() { return this.tr ? floor(this.tr / 1e7) : this.lugares(); }
  lugares() { const n = this.gente.length; return n > 2 ? 0 : max(0, LUGARES - max(1, n)); }
  get traidor() { return this.pm && !!this.tr && this.codigo === this.eu; }
  get expulso() { return this.pm && this.exp === this.eu; }
  get pct() { let s = this.perda; for (const a of this.outros()) s += a.ev[6] || 0; return clamp(100 - s, 0, 100); }
  get vota() { return !!this.tv && !this.exp && this.seg < this.tv + VOTA + 3; }
  get anda() { return !!this.tr && !this.fim && !this.vota; }
  nomeDe(c) { return c === this.eu ? 'tu' : c <= LUGARES ? GENTE[c - 1]?.[0] || 'Alguém' : this.gente.find(p => p.c === c)?.nome || 'Quem se foi embora'; }
  fora() { return false; }
  get chega() { const q = this.q; return this.tr && !this.fim ? { x: q.x + 3, z: q.z - 12 } : { x: PARTIDA.x - 2, z: PARTIDA.z - 9 }; }
  get olha() { return this.q; }

  update(dt) {
    const g = this.g, n = g.n, J = g.player, P = this.onde; if (this.seg < 0) return; this.ouve(dt); const q = this.q;
    /* onde anda a mala */ const D = this.dono && this.dono !== 'eu' && this.dono !== 'npc' ? g.rede.amigos.get(this.dono) : null; if (D) { q.x = D.pos.x; q.z = D.pos.z; q.y = D.pos.y; } else if (this.minha) { q.x = P.x; q.z = P.z; q.y = P.y; } else if (this.dono === 'npc' && this.npL && !this.npL.gone) { q.x = this.npL.pos.x; q.z = this.npL.pos.z; q.y = this.npL.pos.y; }
    if ((this.tm -= dt) < 0) { this.tm = 0.2; const m = g.marcas.get('evento'); if (m) { m.x = q.x; m.z = q.z; m.quando = this.minha ? () => false : null; } } const d = this.d = hypot(q.x - P.x, q.z - P.z); this.desenha(dt); this.destino(dt);
    if (g.missions.run) { if (this.minha) this.solta(); return; }
    if (!this.pm) return this.convida(d); if (d > 170 && !this.fim) return this.desiste();
    if (!this.tr) { this.montaNP(); if (this.mando && (this.seg > ESPERA || g.time - this.tp0 > (this.gente.length > 1 ? 16 : 9))) this.comeca(); return; }
    if (!this.disse) this.arranca(); this.montaNP(); if (this.fim) return this.acaba(); if (this.mando && this.tv && !this.exp && this.seg > this.tv + VOTA) this.contaVotos(); if (this.vota) return this.votar(dt); this.fechaVoto();
    if (this.mando) { if (!this.tv && q.z > MEIO) { this.tv = max(1, floor(this.seg)); this.M.manda(); return; } if (hypot(q.x - CHEGADA.x, q.z - CHEGADA.z) < 7 && this.dono) return this.termina(this.pct >= 50 ? 1 : 2); if (this.pct <= 0 || this.e.t1 - g.comum.agora < 9000) return this.termina(2); }
    /* a rasto de quem a leva, para os outros a seguirem */ const R = this.rasto, u = R[R.length - 1]; if (!u || hypot(u.x - q.x, u.z - q.z) > 1.1) { R.push({ x: q.x, z: q.z }); if (R.length > 40) R.shift(); }
    if (d < 3.4) J.ocupado = max(J.ocupado || 0, g.time + 0.3); /* ao pé da mala não se mete conversa a quem passa */ if (this.minha) { if (n.dentro || g.dying || J.st === 'rag' || J.algemado || J.car) return this.solta(); J.peso = 0.68; } this.ladroes(dt); this.sabota(dt); this.npcTraidor(dt); if (!this.solto) return;
    if (!this.dono) { this.chao = (this.chao || 0) + dt; if (!this.expulso && d < 2 && !J.car && J.st === 'foot' && n.accao('infiltrado:mala', 'Pegar na mala', { tecla: 'E', d: 0.4 })) return this.apanha(); if (this.chao > (this.traidor ? 2 : 15) && this.mando && !this.gente.some(p => !p.eu && !p.fora)) this.entregaNP(); return; } this.chao = 0;
    if (this.dono === 'npc' && !this.traidor && !this.expulso && d < 2.2 && !J.car && n.accao('infiltrado:mala', 'Levar eu a mala', { tecla: 'E', d: 0.7 })) this.apanha();
  }
  // Entra-se no grupo enquanto não se votou
  convida(d) {
    const g = this.g, n = g.n; if (this.fim || this.tv || this.gente.length >= LUGARES || !this.solto || g.player.car || d > 22 || (!this.tr && this.e.t1 - g.comum.agora < 150000)) return; if (this.quer || (d < 7 && n.accao('infiltrado:entra', 'Entrar no grupo', { tecla: 'E', d: 0.6 }))) { this.quer = false; this.pm = this.dentro = true; this.tp0 = g.time; this.voto = 0; this.M.manda(); g.audio.ui?.(1); this.diz(this.tr ? 'Entraste a meio. Ajuda a levar a mala.' : 'Estás no grupo. Espera pelos outros.'); }
  }
  entra() { if (!this.pm) this.quer = true; }
  desiste() { if (this.minha) this.solta(); this.pm = false; this.dentro = false; this.foraNP(); this.g.player.peso = 1; this.g.eventoGoal?.(null); this.M.manda(); this.diz('Ficaste para trás. O grupo seguiu sem ti.'); }
  // A pessoa que faz as contas escolhe o traidor, sem o dizer a ninguém
  comeca() { const L = this.gente, k = this.lugares(), s = floor(acaso(this.h, 40 + L.length + (this.volta || 0) * 7) * (L.length + k)); this.tr = k * 1e7 + (s < L.length ? L[s].c : s - L.length + 1); this.M.manda(); }
  arranca() {
    const g = this.g; this.disse = true; const t = this.traidor; g.hud.big?.(t ? 'És o infiltrado!' : 'Há um infiltrado', 'alto'); g.audio.tone?.(t ? 220 : 330, t ? 160 : 520, 0.6, 0.16, 'sawtooth'); this.diz(t ? 'Ninguém sabe. Faz a mala perder mais de metade sem te apanharem.' : 'Levem a mala até à Fortaleza. Repara em quem se atrasa e em quem mexe na mala.'); if (!t && !this.dono && this.d < 60) g.n.dica?.({ id: 'infiltrado', grupo: 'Acontecimentos', titulo: 'O Infiltrado', txt: 'Pega na mala e segue pela Marginal até à luz, na Fortaleza.', toque: 'Pega na mala e segue pela Marginal até à luz, na Fortaleza.' }); g.eventoGoal?.(CHEGADA); this.falaNP();
  }
  // O que os outros já disseram: vale sempre o primeiro que chegou de quem faz as contas
  ouve() {
    const O = this.outros(); let muda = false, cham = this.ch; for (const a of O) { const [, f, n, , x, z, , , tr, exp, tv, fim, ch] = a.ev; cham += ch || 0; if (tr && (!this.tr || (this.tr !== tr && chapa(a.id) + 10 < this.eu))) { this.tr = tr; muda = true; } if (tv && !this.tv) { this.tv = tv; muda = true; } if (exp && !this.exp) { this.exp = exp; muda = true; } if (fim && !this.fim) { this.fim = fim; muda = true; }
      const tem = f & LEVA; if (n > this.n || (n === this.n && tem && this.minha && chapa(a.id) + 10 < this.eu) || (n === this.n && tem && !this.dono)) { if (this.minha) this.g.player.peso = 1; if (tem) this.muda(a.id, n); else if (Number.isFinite(x) && x) this.muda(null, n, x, z); } }
    if (this.dono && this.dono !== 'eu' && this.dono !== 'npc' && !this.g.rede.amigos.has(this.dono)) this.cai(this.q); if (cham > this.vi) { this.vi = cham; if (this.pm && this.anda) this.alarme(); } if (muda && this.pm) this.M.manda();
  }
  apanha() { const g = this.g, J = g.player, npc = this.dono === 'npc'; this.muda('eu', this.n + 1); this.npL = null; this.chao = 0; tilinta(g); gestoDe(g, { x: this.q.x, y: this.q.y + (npc ? 0.9 : 0.2), z: this.q.z }, 0.8); J.largaCoisa?.(); if (!this.dica1) { this.dica1 = true; this.diz('A mala pesa: corre-se menos. Segue a linha do mapa.'); } this.M.manda(); }
  solta() { const g = this.g; g.player.peso = 1; this.cai(g.n.dentro ? { x: g.n.dentro.saidaP?.x ?? this.q.x, z: g.n.dentro.saidaP?.z ?? this.q.z } : this.onde); this.chao = 0; }
  perde(p, txt) { if (this.fim || this.pct <= 0) return; this.perda = min(100, this.perda + p); this.notas(); this.M.manda(); if (txt) this.diz(txt, 'alerta'); }
  // Umas notas a voar da mala
  notas() { const q = this.q, g = this.g; if (this.d > 60) return; for (let i = 0; i < 14; i++) g.fx.spark.add({ x: q.x, y: q.y + 0.7, z: q.z, vx: (random() - 0.5) * 3, vy: 1.5 + random() * 2, vz: (random() - 0.5) * 3, l: 1.4 + random(), s0: 0.13, s1: 0.1, r: 0.35, g: 0.75, b: 0.5, a: 0.95, grav: 3, drag: 1.6 }); g.audio.ruido?.('o_papel', 0.4); }

  // ---------- Quem a cidade põe no grupo ----------
  montaNP() {
    const g = this.g, k = this.fim ? 0 : this.extra; if (this.fim) return; for (let i = 0; i < LUGARES; i++) { let e = this.N[i]; const deve = i < k && this.exp !== i + 1; if (e && (e.gone || !deve)) { if (!e.gone) this.larga1(e); this.N[i] = null; if (this.npL === e) { this.npL = null; if (this.dono === 'npc') { this.cai(this.q); } } continue; } if (e || !deve || this.d > 60) continue; const [nome, look] = GENTE[i]; if (!temMalha(look)) continue; const a = i * 1.35 + 0.6, x = this.q.x + sin(a) * (2.3 + i * 0.2), z = this.q.z + cos(a) * (2.3 + i * 0.2) - (this.tr ? 6 : 0), p = g.city.acha(x, z, 0.5, 5, 0.3) || { x, z };
      e = g.peds.spawn({ pos: V.set(p.x, g.city.ground(p.x, p.z), p.z).clone(), look, set: { keep: true, st: 'idle', face: false, yaw: atan2(this.q.x - p.x, this.q.z - p.z) } }); if (!e) return; e.nomeM = nome; e.gr0 = i; e.tel = 0; e.perto = 0; e.atras = 0; e.pausa = 0; e.intocavel = true; e.ia = (x, s) => this.guiaNP(e, s || 0.03); this.N[i] = e; return; /* um por imagem */ }
  }
  larga1(e) { e.ia = null; e.keep = false; e.intocavel = false; e.aposPose = null; if (e.st !== 'rag') this.g.peds.volta?.(e); }
  foraNP() { for (const e of this.N) if (e && !e.gone) this.larga1(e); this.N = []; this.npL = null; if (this.dono === 'npc') { this.dono = null; } }
  // Para onde vai cada um: à espera, à volta da mala, atrás de quem a leva, ou à frente com ela na mão
  guiaNP(e, dt) {
    const g = this.g, q = this.q, P = e.pos; if (!this.tr || this.vota || this.fim) { const X = q.x - P.x, Z = q.z - P.z, D = hypot(X, Z); return D > 4.5 ? { tx: X, tz: Z, sp: min(4.5, D * 0.6), k: 8 } : { tx: 0, tz: 0, sp: 0, yaw: atan2(X, Z), k: 6 }; }
    if (e.pausa > 0) { e.pausa -= dt; return { tx: 0, tz: 0, sp: 0, yaw: e.yaw, k: 6 }; }
    if (e === this.npL && this.dono === 'npc') { const L = this.rota(), a = L[min(this.pid, L.length - 1)], X = a.x - P.x, Z = a.z - P.z, D = hypot(X, Z); if (D < 2.2 && this.pid < L.length - 1) this.pid++; const espera = !this.expulso && !this.traidor && this.d > 26; return { tx: X, tz: Z, sp: espera ? 0 : 3.1, k: 7 }; }
    /* atrás de quem leva a mala, cada um no seu lugar */ const R = this.rasto, k = 2 + e.gr0, fila = this.dono && R.length > k + 1, a = fila ? R[R.length - 1 - k] : { x: q.x + sin(e.gr0 * 1.35 + 2.2) * 2.3, z: q.z + cos(e.gr0 * 1.35 + 2.2) * 2.3 }, l = fila ? ((e.gr0 & 1) * 2 - 1) * 0.8 : 0, b = R[max(0, R.length - k)] || q, ux = b.x - a.x, uz = b.z - a.z, m = hypot(ux, uz) || 1, X = a.x + uz / m * l - P.x, Z = a.z - ux / m * l - P.z, D = hypot(X, Z); if (e.colar) { const x = q.x - P.x, z = q.z - P.z, D = hypot(x, z); return { tx: x, tz: z, sp: min(5.8, 1 + D), k: 9 }; } if (D > 14) e.longeT = (e.longeT || 0) + dt; return D < 0.7 ? { tx: 0, tz: 0, sp: 0, yaw: atan2(q.x - P.x, q.z - P.z), k: 6 } : { tx: X, tz: Z, sp: min(6.4, 0.8 + D * 0.95), k: 8 };
  }
  // O passeio da Marginal, aos bocados, sempre em chão livre. É uma conta feita uma vez
  rota() { if (this.L) return this.L; const c = this.g.city, L = []; for (let z = PARTIDA.z + 14; z < 425; z += 24) { const C = new Chao(c, -351, z, 12), p = C.ponto(-351, z, 9); L.push(p || { x: -351, z }); } for (const k of [0.35, 0.7, 1]) L.push({ x: -351 + (CHEGADA.x + 351) * k, z: 425 + (CHEGADA.z - 425) * k }); this.L = L; this.pid = 0; return L; }
  entregaNP() { const L = this.N.filter((e, i) => e && !e.gone && i + 1 !== this.codigo); if (!L.length) return; const e = this.npL = L[0], R = this.rota(); this.pid = max(0, R.findIndex(p => p.z > this.q.z + 3)); this.muda('npc', this.n + 1); this.M.manda(); this.g.vida?.fala?.diz(e, this.traidor ? 'Eu levo a mala. Venham atrás.' : 'Ninguém pega? Levo eu.', 2.6); }
  falaNP() { const F = this.g.vida?.fala, L = this.N.filter(e => e && !e.gone); L.slice(0, 2).forEach((e, i) => this.g.n.daqui(1.6 + i * 3, () => { if (!e.gone && !this.fim) F?.diz(e, GENTE[e.gr0][2], 2.6); })); }

  // ---------- O traidor da cidade ----------
  // Ora pára ao telefone e daí a pouco vêm os gatunos, ora se encosta à mala e caem notas. Os inocentes também têm as suas manias
  npcTraidor(dt) {
    const c = this.codigo, g = this.g; if (!this.mando || !this.extra || !this.dono) return; const T = c <= LUGARES && this.exp !== c ? this.N[c - 1] : null; if ((this.tt -= dt) < 0) { this.tt = (this.exp ? 17 : 23) + random() * 6; if (T && !T.gone) { this.vez = (this.vez || 0) + 1; if (this.vez % 2) this.chamada(T, true); else { T.colar = true; T.tc = 0; } } }
    if (T?.colar) { T.tc += dt; const D = hypot(T.pos.x - this.q.x, T.pos.z - this.q.z); if (D < 1.7) { T.colar = false; T.perto++; T.gesto(POSE.mexe, 0.8); this.perde(8, 'Caiu kumbu da mala!'); const o = this.N.find(e => e && e !== T && !e.gone); if (o) g.vida?.fala?.diz(o, CAIU[floor(random() * 3)], 2.4); } else if (T.tc > 9) T.colar = false; }
    /* e um inocente que também se atrasa ao telefone */ if ((this.tg2 -= dt) < -26) { this.tg2 = 0; const L = this.N.filter((e, i) => e && !e.gone && i + 1 !== c && e !== this.npL); if (L.length) this.chamada(L[floor(random() * L.length)], false); }
  }
  chamada(e, mau) { e.pausa = 3.4; e.tel++; e.gesto(POSE.telefona, 3.2, 'telefone'); this.g.vida?.fala?.diz(e, TEL[floor(random() * TEL.length)], 2.4); if (mau) this.g.n.daqui(5, () => { if (this.anda && !e.gone) { this.ch++; this.M.manda(); } }); }

  // ---------- Quando o traidor és tu ----------
  sabota(dt) {
    const g = this.g, n = g.n; this.tc -= dt; this.tk -= dt; if (!this.traidor || this.expulso || !this.solto || g.player.car) return; const J = g.player.pos;
    if (this.dono && this.d < 2.8 && this.tk < 0) { if (n.accao('infiltrado:tira', 'Tirar notas da mala', { tecla: 'G', d: 0.5 })) { this.tk = 20; gestoDe(g, { x: this.q.x, y: this.q.y + 0.8, z: this.q.z }, 0.6); this.visto(J, 8); this.perde(9); } return; }
    if (this.tc < 0 && n.accao('infiltrado:chama', 'Chamar os gatunos', { tecla: 'G', d: 0.9 })) { this.tc = 36; g.audio.ui?.(1); g.player.b.gesto?.(POSE.telefona, 1.6, 'telefone'); this.visto(J, 11); this.ch++; this.M.manda(); }
  }
  // Alguém do grupo estava a olhar?
  visto(J, r) { let k = 0; for (const e of this.N) if (e && !e.gone) { const x = J.x - e.pos.x, z = J.z - e.pos.z, D = hypot(x, z); if (D < r && (D < 2.5 || (x * sin(e.yaw) + z * cos(e.yaw)) / (D || 1) > 0.1)) k++; } this.sus += k ? 1 : 0.3; this.g.n.daqui(1.2, () => this.diz(k ? 'Alguém te viu. Tem cuidado.' : 'Ninguém deu por nada.', k ? 'alerta' : 'bom')); }

  // ---------- Os gatunos ----------
  alarme() { this.diz('Alguém avisou os gatunos! Protejam a mala.', 'alerta'); this.g.audio.voz?.('susto', this.q.x, this.q.y, this.q.z); this.falta = (this.falta || 0) + 2; }
  // Quem leva a mala (ou quem faz as contas, se for alguém da cidade) põe-nos na rua
  ladroes(dt) {
    const g = this.g, q = this.q, meu = this.minha || (this.dono === 'npc' && this.mando); this.G = this.G.filter(e => { if (e.gone) return false; if (e.st === 'rag') { e.ia = null; e.keep = false; return false; } if (hypot(e.pos.x - q.x, e.pos.z - q.z) > 70) { g.peds.remove(e); return false; } return true; }); if (!meu) { this.falta = 0; if (this.G.length) this.foraGatunos(); return; }
    if (this.falta > 0 && this.G.length < 3) { this.falta--; const k = this.G.length; this.chama(); for (const e of this.G.slice(k)) { e.vg = 4.9 + random() * 0.5; e.ia = () => ({ tx: this.q.x - e.pos.x, tz: this.q.z - e.pos.z, sp: e.sai ? 5.6 : e.vg, k: 8 }); } }
    for (const e of this.G) { if (e.sai) continue; const D = hypot(e.pos.x - q.x, e.pos.z - q.z); /* os do grupo que são sérios metem-se à frente */ for (let i = 0; i < this.N.length; i++) { const a = this.N[i]; if (!a || a.gone || i + 1 === this.codigo || a.pausa > 0 || a === this.npL) continue; const x = e.pos.x - a.pos.x, z = e.pos.z - a.pos.z, l = hypot(x, z); if (l < 1.7 && random() < dt * 0.55) { a.gesto(POSE.empurra, 0.7); g.peds.hit(e, new THREE.Vector3(x / (l || 1) * 3.4, 1.8, z / (l || 1) * 3.4)); break; } }
      if (e.st === 'rag') continue; e.agarra = D < 1.35 ? (e.agarra || 0) + dt : 0; if (e.agarra > 0.5) { e.sai = true; e.mao = 'notas'; this.perde(13, 'Um gatuno levou um molho de notas!'); const a = atan2(e.pos.x - q.x, e.pos.z - q.z) + (random() - 0.5); e.ia = () => ({ tx: sin(a), tz: cos(a), sp: 5.4, k: 6 }); } }
  }
  mao() { if (this.dono !== 'npc') return super.mao(); const e = this.npL, b = e?._b; if (!b?.bones || !b.root.visible) return null; b.bones[10].getWorldPosition(V); return { b, x: V.x, y: V.y, z: V.z, yaw: b.root.rotation.y }; }

  // ---------- A votação ----------
  // Pára tudo a meio do caminho. Cada um escolhe em segredo; quem tiver mais votos sai do grupo
  votar(dt) {
    const g = this.g, n = g.n; if (this.minha) g.player.peso = 0.68; if (this.G.length) { this.foraGatunos(); this.falta = 0; } if (!this.aberta) { this.aberta = true; g.audio.trecho?.('r_sirene', 0.25, 0.4, 0.4, 1); g.hud.big?.('Votação!', 'alto'); this.N.forEach(e => e && !e.gone && (e.pausa = 0)); if (this.solto || n.livre({ carro: true })) n.daqui(1.1, () => this.boletim()); }
  }
  // O que se reparou em cada um
  pista(p) { if (p.a) { const D = hypot(p.a.pos.x - this.q.x, p.a.pos.z - this.q.z); return p.a.ev[1] & LEVA ? 'Leva a mala' : D < 6 ? 'Anda sempre ao pé da mala' : `Está a ${longe(D)} da mala`; } const e = this.N[p.c - 1]; if (!e) return ''; const L = []; if (e === this.npL) L.push('leva a mala'); if (e.tel) L.push(e.tel > 1 ? `parou ${e.tel} vezes ao telefone` : 'parou uma vez ao telefone'); if (e.perto) L.push('estava ao pé da mala quando caiu kumbu'); const t = L.join(' e ') || 'nada de estranho'; return t[0].toUpperCase() + t.slice(1); }
  boletim() {
    const g = this.g, n = g.n; if (!this.vota || this.fb || this.expulso || g.state !== 'play' || g.dying) return; if (n.pilha.length) n.fechaTudo(); const L = [...this.gente.filter(p => !p.eu).map(p => ({ ...p })), ...Array.from({ length: this.extra }, (_, i) => ({ c: i + 1, nome: GENTE[i][0] }))];
    this.fb = n.menu({ titulo: 'Quem é o infiltrado?', sub: 'Quem tiver mais votos sai do grupo. Podem enganar-se.', classe: 'lado', vivo: true, itens: () => [...L.map(p => ({ nome: p.nome, desc: this.pista(p), faz: () => this.votaEm(p.c) })), { nome: 'Não votar', desc: 'Ninguém fica a saber', faz: () => this.votaEm(NINGUEM) }], fim: () => { this.fb = null; } });
  }
  votaEm(c) { this.voto = c; this.M.manda(); this.diz(c === NINGUEM ? 'Não votaste em ninguém.' : `Votaste em ${this.nomeDe(c)}.`); }
  contaVotos() {
    const U = new Map(), poe = c => { if (c && c !== NINGUEM) U.set(c, (U.get(c) || 0) + 1); }; for (const p of this.gente) poe(p.eu ? this.voto : p.a.ev[7]); const k = this.extra, t = this.codigo, so = this.gente.length < 2;
    /* os da cidade: um em cada três acerta; o traidor aponta sempre para outro. Contra uma pessoa a sério só votam se a viram */ for (let i = 0; i < k; i++) { const r = acaso(this.h, 200 + i), outro = () => { const L = Array.from({ length: k }, (_, j) => j + 1).filter(j => j !== i + 1 && j !== t); return L[floor(acaso(this.h, 300 + i) * L.length)]; }; if (i + 1 === t) poe(outro()); else if (t <= LUGARES) poe(r < 0.34 ? t : outro()); else poe(r < clamp(so ? this.sus * 0.36 : 0.35, 0, 0.92) ? t : outro()); }
    const L = [...U].sort((a, b) => b[1] - a[1] || acaso(this.h, a[0] % 997) - acaso(this.h, b[0] % 997)); this.exp = L.length ? L[0][0] : NINGUEM; this.M.manda();
  }
  fechaVoto() {
    if (!this.exp || this.contou) return; this.contou = true; this.fb?.fecha(); const g = this.g, x = this.exp, era = x === this.codigo; if (x === NINGUEM) { this.diz('Ninguém saiu. Sigam caminho!'); return; } g.audio[era ? 'success' : 'fail']?.(); if (x === this.eu) { g.hud.banner('Votaram em ti', this.traidor ? 'Descobriram-te: já não podes estragar nada.' : 'Eras inocente. Se a mala chegar, ainda recebes a tua parte.', 'mau'); if (this.minha) this.solta(); return; }
    g.hud.banner(`${this.nomeDe(x)} sai do grupo`, era ? 'Era o infiltrado! Agora é só levar a mala.' : 'Era inocente. O infiltrado continua entre vocês.', era ? 'bom' : 'mau'); const e = x <= LUGARES && this.N[x - 1]; if (e) this.g.vida?.fala?.diz(e, era ? 'Está bem, apanharam-me!' : 'Eu? Vocês enganaram-se!', 3); if (this.dono === 'npc' && this.npL === e) this.cai(this.q);
  }

  // ---------- Fim ----------
  termina(f) { this.fim = f; this.fb?.fecha(); this.M.manda(); }
  acaba() {
    if (this.pagou) return; this.pagou = true; const g = this.g, J = g.player, t = this.traidor, p = this.pct, ganhou = t ? this.fim === 2 : this.fim === 1; J.peso = 1; g.eventoGoal?.(null); this.fb?.fecha(); this.foraGatunos(); const quem = t ? 'O infiltrado eras tu' : `O infiltrado era ${this.nomeDe(this.codigo)}`;
    let kz = 0; if (t) kz = this.fim === 2 && !this.expulso ? this.e.kz : 0; else if (this.fim === 1) kz = this.e.kz * p / 100 * (this.expulso ? 0.6 : 1); this.s += ganhou && !(t && this.expulso) ? 60 + round(t ? 40 : p * 0.4) : 5; if (kz) g.n.recebe(max(100, round(g.n.ganho(kz) / 50) * 50), t ? 'O teu golpe resultou' : 'A mala chegou à Fortaleza'); g.audio[ganhou ? 'success' : 'fail']?.(); if (ganhou) this.confete(this.onde, 50); g.n.daqui(kz ? 1.4 : 0, () => { if (g.state === 'play' && !g.cut) g.hud.banner(this.fim === 1 ? `Chegaram ${round(p)} % do kumbu` : 'A mala não chegou', `${quem}.`, ganhou ? 'bom' : 'mau'); }); this.M.manda(); this.dono = null; this.n++; this.foraNP();
  }
  // A luz no fim do caminho
  destino() { const ve = this.pm && this.anda; if (ve && !this.ld) { const c = this.g.city; this.ld = this.luz('#c9a6ff', CHEGADA.x, c.ground(CHEGADA.x, CHEGADA.z), CHEGADA.z, 4, 16); } if (this.ld) this.ld.visible = ve; }
  desenha(dt) { if (this.fim) { if (this.m) this.m.visible = this.l.visible = false; return; } super.desenha(dt); }

  get estado() { const q = this.q; return [(this.pm ? DENTRO : 0) | (this.minha || (this.dono === 'npc' && this.mando) ? LEVA : 0) | (this.expulso ? FORA : 0), this.minha || !this.dono || (this.dono === 'npc' && this.mando) ? this.n : 0, this.s, round(q.x * 10) / 10, round(q.z * 10) / 10, round(this.perda), this.voto, this.tr, this.exp, this.tv, this.fim, this.ch]; }
  get resta() { return this.vota ? this.e.t0 + (this.tv + VOTA) * 1000 : !this.tr && this.pm ? min(this.e.t0 + ESPERA * 1000, this.g.comum.agora + max(0, (this.gente.length > 1 ? 16 : 9) - (this.g.time - this.tp0)) * 1000) : this.e.t1; }
  get curto() { return !this.pm || !this.tr || this.fim ? '' : this.vota ? 'Vota!' : `${round(this.pct)} %`; }
  sub(d) {
    if (this.fim) return this.fim === 1 ? `Chegaram ${round(this.pct)} % do kumbu` : 'A mala não chegou'; if (!this.pm) return d > 40 ? this.M.fica(d) : this.tv ? 'Já votaram: o grupo está fechado' : 'Junta-te ao grupo'; if (!this.tr) return 'À espera do resto do grupo'; if (this.vota) return this.voto ? 'Votaste. Espera pelos outros' : 'Votação a decorrer'; const q = this.q, f = hypot(q.x - CHEGADA.x, q.z - CHEGADA.z); return `${this.traidor ? 'Infiltrado · ' : ''}${round(this.pct)} % · faltam ${longe(f)}`;
  }
  get anuncio() { return `O grupo sai da Marginal com uma mala de kumbu, e um deles é traidor. ${this.d > 60 || this.d === undefined ? this.M.ir : 'Junta-te!'}`; }
  get txt() { return `Leva-se uma mala de kumbu a pé, da Marginal à Fortaleza, mas alguém do grupo é traidor em segredo. A meio vota-se em quem sai. Se chegar mais de metade, ganha o grupo, até ${fmtKz(this.e.kz)}; se não, ganha o infiltrado.`; }
  nota(s) { return `${s} ${s === 1 ? 'ponto' : 'pontos'}`; }
  get premio() { return round(this.e.kz * 0.4 / 50) * 50; }
  tira() { this.fb?.fecha(); this.foraNP(); super.tira(); this.ld = this.apaga(this.ld); this.g.player.peso = 1; this.g.eventoGoal?.(null); for (const k of ['mala', 'entra', 'tira', 'chama']) this.g.n.tira('infiltrado:' + k); }
}
