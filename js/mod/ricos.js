// Gente com muito kumbu: doze pessoas ricas com rotina, seguranças armados e carro com motorista (js/ricos/gente.js). Pode-se falar com elas,
// pedir trabalho e ganhar-lhes a confiança; ou assaltá-las, peça a peça, e ficar com o que trazem. Os seguranças vêem quem se chega de
// mais ou traz arma na mão, avisam duas vezes e só depois agem. Quem foi assaltado lembra-se da cara, reforça a guarda e manda cobrar.
import * as THREE from 'three';
import { Vehicle } from '../vehicle.js';
import { Driver } from '../traffic.js';
import { SPECS } from '../carros/modelos.js';
import { carGeo, pedeGeo } from '../carbody.js';
import { temMalha } from '../people.js';
import { POSE } from '../gente/poses.js';
import { gesto } from '../gente/gestos.js';
import { com } from '../gente/vias.js';
import { GUARDA, JEITO, RICO, RICOS, rua, turno } from '../ricos/gente.js';
import { LevarBens } from '../ricos/levar.js';
import { SITIOS } from '../comum.js';
import { PLACES } from '../mapa.js';
import { meioDaRua } from '../acontece/base.js';
import { TIPOS, deQuem } from './bens.js';
import { clamp, fmtKz, rng } from '../util.js';

const { hypot, atan2, max, min, abs, round, random, floor, sin, cos } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = L => L[floor(random() * L.length)], rnd = (a, b) => a + (b - a) * random(), cem = v => max(100, round(v / 100) * 100), VER = 95, PERDE = 128;
// Vai até e.po e fica lá virado para e.po.yaw
const posto = e => () => { const q = e.po, dx = q.x - e.pos.x, dz = q.z - e.pos.z, d = hypot(dx, dz); return d > (q.r || 0.3) ? { tx: dx, tz: dz, sp: min(q.v || 1.7, 0.4 + d * 1.4), k: 8 } : { tx: 0, tz: 0, sp: 0, yaw: q.yaw, k: 5 }; };
const PEDE = ['O relógio, o fio e o kumbu. Já!', 'Passa tudo o que brilha!', 'Mãos à vista. Esvazia os bolsos!'];
// O que corre em cada fase: as outras têm o nome da própria fase
const PASSO = { alarme: 'aflicao', embora: 'partida' };

export default class Ricos {
  constructor(g) {
    this.g = g; const n = this.n = g.n; this.A = this.B = null; this.S = {}; this.t = this.tm = 0; this.alerta = -9; this.falhas = 0;
    n.ouve('bateu', (e, _, __, autor) => { if (autor === g.player && this.A?.todos.includes(e)) this.A.gz = 'bateu'; });
    n.ouve('ko', e => { const A = this.A; if (A && e === A.e) this.caiu(A); }); n.ouve('disparo', (x, z) => { const A = this.A, W = n.m.armas; if (A && W && g.time - W.ultTiro < 0.4 && hypot(x - A.P.x, z - A.P.z) < 46) A.gz ||= 'tiro'; });
    for (const k of ['morto', 'detido']) n.ouve(k, () => { const A = this.A; if (A) { A.cena = false; A.acaba = true; } this.B = this.manda(this.B); });
    n.dica({ id: 'ricos', grupo: 'Rua', titulo: 'Gente com muito kumbu', txt: 'Fala com educação e podes ganhar trabalho. Com arma na mão, os seguranças avisam só duas vezes.' });
  }
  est(id) { return this.S[id] ||= { vil: 0, ate: -9, mais: 0, val: 0, cob: 0, gorj: -9, pres: -9, conf: 0 }; }
  get dia() { return this.n.m.bens?.dia ?? 0; }
  get hoje() { return this.n.m.bens?.hoje ?? 0; }
  diz(e, L, seg = 2.8) { return !!e && !e.gone && !!this.g.vida?.fala?.diz(e, typeof L === 'string' ? L : pick(L), seg); }
  // Onde está esta pessoa agora: o passeio, ou null se está em casa ou ainda assustada
  agora(i) { const T = this.dia < this.est(RICOS[i].id).ate ? null : turno(i, this.hoje, this.g.sky.hour), P = T && rua(this.g, T.k); return P ? { ...T, P } : null; }
  // Para «O que fazer»: a pessoa mais perto
  perto() { const F = this.g.focus; let b = null, m = 1e9; for (let i = 0; i < RICOS.length; i++) { const o = this.agora(i), d = o && hypot(o.P.x - F.x, o.P.z - F.z); if (o && d < m) { m = d; b = { x: o.P.x, z: o.P.z, i }; } } return b; }
  notas(i) { const r = rng(this.hoje * 37 + i * 101 + 5), [a, b] = RICOS[i].kz; return cem((a + r() * (b - a)) * (this.dia - this.alerta < 1 ? 0.6 : 1)); }

  // ---------- De meio em meio segundo ----------
  update(dt) { const g = this.g; if (g.state !== 'play') return; if ((this.t -= dt) < 0) { this.t = 0.5; if (!this.n.dentro) this.lento(); } if (this.A) this.vive(this.A, dt); if (this.B) this.cobram(this.B, dt); }
  lento() {
    const g = this.g, n = this.n, F = g.focus, A = this.A, ocupado = g.missions.run || n.act; if ((this.tm -= 0.5) < 0) { this.tm = 3; this.marcas(); }
    if (A) { const d = hypot(A.P.x - F.x, A.P.z - F.z), longe = min(d, A.d ?? d) > PERDE, h = g.sky.hour; if (longe || (A.acaba && !this.vista(A)) || (ocupado && A.fase === 'calma' && !this.vista(A))) return this.desfaz(A); if (A.fase === 'calma' && (h > A.ate || h < 7) && !n.falando) this.embora(A); return; }
    if (ocupado || g.cut || g.dying) return; if (!this.B) this.cobranca(); let b = -1, m = 210, o = null; for (let i = 0; i < RICOS.length; i++) { const q = this.agora(i); if (!q || q.ate - g.sky.hour < 0.25) continue; const d = hypot(q.P.x - F.x, q.P.z - F.z); if (d < m) { m = d; b = i; o = q; } } if (b < 0) return;
    const R = RICOS[b], pronta = [R.look, 'segrico', 'segrica'].map(l => temMalha(l, 12)).every(Boolean); if (m > VER || m < 14 || (!o.P.festa || m < 48) && g.traffic.visible(o.P.x, o.P.y + 1, o.P.z) /* na festa, a esta distância, é mais uma pessoa entre muitas */ || (!pronta && m > 45)) return; this.poe(b, o);
  }
  vista(A) { const g = this.g; return [A.e, ...A.S, A.v].some(q => q && !q.gone && !q.removed && g.traffic.visible(q.pos.x, q.pos.y + 1, q.pos.z)); }
  marcas() { const n = this.n; RICOS.forEach((R, i) => { const A = this.A?.R === R ? this.A : null, o = A ? (/^(calma|aviso|alarme|rendido)$/.test(A.fase) ? { P: A.P } : null) : this.agora(i); n.marca('rico:' + R.id, o && { x: o.P.x, z: o.P.z, nome: R.quem, letra: 'R', cor: '#b8862a', longe: 340 }); }); }

  // ---------- Pôr na rua ----------
  poe(i, T) {
    const g = this.g, c = g.city, R = RICOS[i], s = this.est(R.id), P = T.P, S = SPECS[R.carro[0]], yaw = atan2(P.dx, P.dz), rx = -P.dz, rz = P.dx; let K = null;
    for (const u of [0, 6, -6, 12, -12, 17, -17]) { const x = P.m.x + P.dx * u + rx * P.lat, z = P.m.z + P.dz * u + rz * P.lat, E = g.traffic.roads.nearestEdge(x, z), y = c.ground(x, z), h = S.L / 2 + 0.7; if (!E || abs(E.d - P.lat) > 0.9 || abs(y - P.y) > 0.7 || g.traffic.encostado(x - P.dx * h, z - P.dz * h, P.dx, P.dz, h * 2, S.W / 2) || !this.n.m.lei?.cabe(x, y, z, yaw, S)) continue; K = { x, y, z }; break; }
    if (!K && !P.festa && ++this.falhas < 4) return null; this.falhas = 0; const q = (K && c.acha(K.x + rx * (S.W / 2 + 2.5), K.z + rz * (S.W / 2 + 2.5), 0.9, 2.6, 0.3)) || P, y0 = K ? atan2(K.x - q.x, K.z - q.z) : P.yaw, X = q.x, Z = q.z, lua = i % 2;
    const pessoa = (x, z, a, look, v, esc) => { const e = g.peds.spawn({ pos: V(x, c.ground(x, z), z), look, set: { keep: true, st: 'idle', yaw: a, wt: 1e9, variante: v, ...(esc && { escala: esc }) } }); if (!e) return null; e.yaw = a; e.po = { x, z, yaw: a }; e.ia = posto(e); return e; };
    /* quem já lá estava a conversar dá o lugar: isto acontece sempre fora da vista */ for (const o of g.peds.emRedor(X, Z, 4.2, [])) if (!o.keep && !o.officer && !o.friend && !o.intocavel || o.roda && !o.keep) g.peds.remove(o);
    const e = pessoa(X, Z, y0, R.look, 0); if (!e) return null; e.rico = R; e.tipo = 'formal'; const L = [], quantos = min(g.tel ? 2 : 4, R.segs + s.mais + (this.dia - this.alerta < 1 ? 1 : 0));
    for (let k = 0; k < quantos; k++) { const a = y0 + [0.85, -2.2, -1.1, 2.4][k], r = 1.95 + (k % 2) * 0.35, p = c.acha(X + sin(a) * r, Z + cos(a) * r, 0.45, 1.2, 0.2) || { x: X + sin(a) * r, z: Z + cos(a) * r }, q = pessoa(p.x, p.z, a, (k + lua) % 3 === 1 ? 'segrica' : 'segrico', (k + i) % ((k + lua) % 3 === 1 ? 2 : 3), 1.02); if (!q) continue; q.guardaDe = R.id; const lu = g.n.m.combate.ficha(q); lu.grupo = 'rico'; lu.coragem = 0.95; q.po0 = { ...q.po }; L.push(q); }
    let v = null, d = null; if (K) { pedeGeo(R.carro[0], 0, 200); v = new Vehicle(g, R.carro[0], R.carro[1], V(K.x, K.y + 0.08, K.z), yaw, { dirt: 0.05 }); d = new Driver(g.traffic, v); v.blinda = 2; v.calada = true; d.mode = 'park'; v.driver = d; v.ai = d; v.keep = true; v.cond = { pele: 0, roupa: 0, P: { look: 'segrico', v: (i + 1) % 3, escala: 1.02 } }; }
    const A = this.A = { R, i, s, P: { x: X, z: Z, y: c.ground(X, Z), yaw: y0 }, e, S: L, todos: [e, ...L], v, d: 99, D: d, k: null, fase: 'calma', t: 0, tg: rnd(1, 4), perto: 0, al: 0, mt: 0, gz: '', ate: T.ate, notas: this.notas(i), y0 };
    const B = this.n.m.bens; A.bens = R.bens.map(k => B.novo(k, R.id)); if (R.jeito === 'esperto') A.bens.forEach((q, k) => { if (k < 2) q.falso = true; }); e.kz = A.notas + A.bens.reduce((a, q) => a + q.v, 0); this.marcas(); return A;
  }
  desfaz(A) { const g = this.g; if (!A) return; if (this.A === A) this.A = null; const C = g.companhia; for (const k of [...(C?.L || [])]) if (A.v && k.v === A.v) { k.fim = k.saiu = null; const e = C.desce(k, { ja: true }); if (e && !e.gone) g.peds.remove(e); } for (const e of [A.e, ...A.S]) if (e && !e.gone) { if (e.lu) e.lu.aoFim = null; g.n.m.combate?.esquece(e); g.peds.remove(e); } const v = A.v; if (v && !v.removed) { if (v.driver === 'player' || g.player.car === v) v.keep = false; else v.remove(); } this.marcas(); }

  // ---------- Fora do vulgar: o que os seguranças vêem ----------
  vive(A, dt) {
    const g = this.g, J = g.player, c = J.car, P = (c || J).pos, e = A.e && !A.e.gone ? A.e : null, E = e ? e.pos : A.v && !A.v.removed ? A.v.pos : A.P; A.t += dt; A.d = hypot(P.x - E.x, P.z - E.z); if (g.cut || g.dying || A.acaba && A.fase !== 'foi') return;
    if (e && A.d < 24 && A.fase === 'calma') this.n.ensina('ricos'); this[PASSO[A.fase] || A.fase](A, dt, A.d);
  }
  muda(A, f) { A.fase = f; A.t = 0; }
  olha(a, P) { return atan2(P.x - a.pos.x, P.z - a.pos.z); }
  // Alguma coisa que obrigue a agir já?
  aperto(A, d, dt) {
    const W = this.n.m.armas; if (A.gz) { const p = A.gz; A.gz = ''; return p; } const q = W?.visivel && W.mira && W.a.mun && W.naMira; A.mt = q && q.dist < 26 && A.todos.includes(q.e) ? A.mt + dt : 0; if (A.mt > 0.35) return 'mira'; if (A.v && !A.v.removed && A.v.driver !== A.D) return 'carro'; if (d < 14) for (const o of A.todos) if (o.st === 'rag' && !o.gone) return 'bateu'; return '';
  }
  motivo(A, d) {
    const g = this.g, J = g.player, W = this.n.m.armas; if (this.n.dentro || (J.car && d > 7)) return ''; if (W?.visivel && (W.a?.mun || W.a?.assusta) && d < 14) return 'arma'; if (A.s.vil && d < 12) return 'conhece'; if (d < 8 && this.n.m.bens.mostra(A.R.id)) return 'usa'; return A.perto > ((this.n.m.fama?.suspeita || 0) > 60 ? 2.5 : 8) ? 'perto' : '';
  }
  chega(A, d, dt) { const J = this.g.player, falando = this.n.falando; if (falando) return; A.perto = d < 3.2 && !J.car && J.speed < 1.4 ? A.perto + dt : max(0, A.perto - dt * 1.5); }

  // ---------- Calma ----------
  calma(A, dt, d) {
    const g = this.g, e = A.e, por = this.aperto(A, d, dt); if (por) return this.alarme(A, por); this.chega(A, d, dt); const m = this.motivo(A, d); if (m) { this.muda(A, 'aviso'); A.m = m; A.n = 0; A.ct = 0; return; }
    if ((A.tg -= dt) < 0 && !this.n.falando) { A.tg = rnd(7, 13); const x = random(); if (x < 0.42) e.gesto?.(POSE.telefona, rnd(6, 10), 'telefone'); else if (x < 0.75) { e.gesto?.(pick([POSE.conversa, POSE.mostra]), rnd(3, 5)); const q = pick(A.S); if (q) e.po.yaw = this.olha(e, q.pos); } else { e.po.yaw = A.y0 + rnd(-0.7, 0.7); e.gesto?.(POSE.patrao, rnd(4, 7)); } for (const q of A.S) if (random() < 0.6) q.gesto?.(POSE.guarda, rnd(6, 11)); }
    this.convite(A, d);
  }
  // Falar: com quem manda, enquanto os seguranças deixarem
  convite(A, d) { const n = this.n, e = A.e; if (d > 3.4 || this.g.missions.run || !n.livre({ sala: false }) || e.st !== 'idle') return; const deve = this.divida(A.R.id); if (n.accao('rico:fala', deve ? 'Falar do que levaste' : `Falar com ${A.R.nome}`, { d: 0.3 })) this.fala(A).catch(q => n.erro('ricos', q)); }

  // ---------- Dois avisos ----------
  aviso(A, dt, d) {
    const g = this.g, J = g.player, e = A.e, P = (J.car || J).pos; const por = this.aperto(A, d, dt); if (por) return this.alarme(A, por); if (this.n.falando) return; this.chega(A, d, dt); const m = this.motivo(A, d); if (m && m !== A.m && m === 'arma') { A.m = m; A.t = 0; A.n = 0; }
    if (!m) { if ((A.ct += dt) > 1.4) { this.volta(A); return; } } else A.ct = 0; const L = A.S.filter(q => !q.gone && q.st === 'idle'), q = L.sort((a, b) => hypot(a.pos.x - P.x, a.pos.z - P.z) - hypot(b.pos.x - P.x, b.pos.z - P.z))[0], ux = (P.x - A.P.x) / (d || 1), uz = (P.z - A.P.z) / (d || 1), k = clamp(d * 0.55, 0.75, 1.7);
    e.po.yaw = this.olha(e, P); if (d < 4) { e.po.x = A.P.x - ux * 0.7; e.po.z = A.P.z - uz * 0.7; } for (const o of L) { if (o === q) { o.po = { x: A.P.x + ux * k, z: A.P.z + uz * k, yaw: this.olha(o, P), v: 2.6, r: 0.22 }; } else o.po = { ...o.po0, yaw: this.olha(o, P) }; }
    const arma = A.m === 'arma', diz = L => { A.n++; if (q) { this.diz(q, L); q.gesto?.(POSE.aponta, 1.7); } else this.diz(e, L); }; if (!A.n && A.t > 0.2) diz(GUARDA[A.m] || GUARDA.perto); else if (A.n === 1 && A.t > (arma ? 2.8 : 4.6) && m) diz(arma ? GUARDA.arma : GUARDA.outra); else if (m && A.t > (arma ? 5.6 : 9.6)) return arma ? this.alarme(A, 'arma') : this.embora(A);
    if (A.m !== 'arma') this.convite(A, d);
  }
  volta(A) { this.muda(A, 'calma'); A.perto = 0; A.tg = 2; const e = A.e; e.po = { x: A.P.x, z: A.P.z, yaw: A.y0 }; for (const q of A.S) q.po = { ...q.po0 }; }

  // ---------- Alarme ----------
  alarme(A, por) {
    if (!/^(calma|aviso|embora)$/.test(A.fase)) return; const g = this.g, n = this.n, W = n.m.armas, R = A.R, e = A.e; const dentro = !e; this.muda(A, 'alarme'); A.por = por; A.al = 0; A.fogo = /tiro|mira|arma/.test(por) || (W?.visivel && !!W.a?.mun); this.solta(A);
    A.S.forEach((q, i) => this.ataca(A, q, i)); if (dentro) return this.arranca(A, true); e.larga?.(); if (e.st !== 'idle') return; if (R.jeito === 'duro') { A.solto = g.time + 1.4; n.daqui(0.7, () => { if (this.A === A && A.fase === 'alarme') this.duro(A); }); } else if (R.jeito === 'generoso' && !/tiro|bateu/.test(por)) n.daqui(1.3, () => { if (this.A === A && A.fase === 'alarme') this.rende(A); }); else n.daqui(R.jeito === 'medroso' ? 0.45 : 1, () => { if (this.A === A && A.fase === 'alarme' && !A.k && e.st === 'idle') this.paraOCarro(A, { frio: 2.5, medroso: 4.4, esperto: 3.7, generoso: 3 }[R.jeito]); });
  }
  ataca(A, q, i) { const C = this.n.m.combate; if (q.gone || q.st !== 'idle' && q.st !== 'walk' || q.lu?.ko) return; const p = GUARDA[A.fogo ? 'alarme' : 'socos']; C.hostil(q, { estilo: 'seguranca', grupo: 'rico', coragem: 0.95, forca: 0.8, vida: 100, comecou: false, espera: 0.7 + i * 0.4, arma: A.fogo ? 'bengo' : null, fala: i ? '' : pick(p) }); }
  duro(A) { const e = A.e, C = this.n.m.combate; if (!e || e.gone || e.st !== 'idle') return; C.hostil(e, { estilo: 'seguranca', grupo: 'rico', coragem: 0.98, forca: 0.7, vida: 90, comecou: false, espera: 0.5, arma: A.fogo ? 'cunene' : null, fala: 'Comigo não, wi! Comigo não!' }); }
  // Quem ainda dá luta
  vivos(A) { return A.S.filter(q => !q.gone && !q.lu?.ko && q.lu?.hostil); }
  // Enquanto dura: quem os segue de arma na mão puxa pelas armas deles; quem é apontado, ou fica sozinho, rende-se
  aflicao(A, dt, d) {
    const g = this.g, W = this.n.m.armas, e = A.e, L = this.vivos(A); if (!A.fogo && ((W?.visivel && W.a?.mun) || W?.perigo() === 2)) { A.fogo = true; for (const q of L) { q.lu.arma = 'bengo'; q.lu.espera = q.lu.t + 0.7; } if (e?.lu?.hostil) { e.lu.arma = 'cunene'; e.lu.espera = e.lu.t + 1; } }
    if (!e || e.gone) { if (!A.k) this.muda(A, 'foi'); return; } if (e.st !== 'idle') { A.al = 0; return; } const mira = W?.visivel && W.mira && W.a.mun && W.naMira?.e === e && W.naMira.dist < 20; A.al = mira ? A.al + dt : 0; if (e.lu?.hostil) { if (e.lu.hp < e.lu.max * 0.5 || (!L.length && A.al > 0.8)) this.rende(A); return; }
    if (A.pe && d > 60) return this.muda(A, 'foi'); if (g.time < (A.solto || 0) || A.t < 0.4) return; if (A.al > 0.35 || (d < 3.2 && (A.fogo ? !!W?.visivel : !L.length)) || (!L.length && d < 9)) this.rende(A);
  }
  paraOCarro(A, corre, calmo) {
    const g = this.g, e = A.e, v = A.v; if (!e || e.gone) return; if (!v || v.removed || v.dead || v.driver !== A.D || v.speed > 2 || !g.companhia) return this.aPe(A); e.po = { ...e.pos, yaw: e.yaw }; /* sem a carroçaria completa não há portas nem bancos: se ainda não chegou, faz-se já */ carGeo(v.kind, 0); const k = A.k = g.companhia.vem(e, v, r => { if (A.k !== k) return; if (!r) { A.k = null; if (this.A === A && A.e && !A.e.gone && A.e.st === 'idle') this.aPe(A); return; } A.e = null; r.saiu = q => { if (this.A === A && q) { A.k = null; A.e = q; q.rico = A.R; q.po = { x: q.pos.x, z: q.pos.z, yaw: q.yaw }; } }; if (!calmo || A.fase !== 'embora') this.arranca(A, true); }, { corre, max: 15, longe: 34, fica: true }); if (!k) this.aPe(A);
  }
  aPe(A) { const e = A.e, C = this.n.m.combate, J = this.g.player; A.pe = true; if (!e || e.gone || e.st !== 'idle') return; e.vai = null; if (A.fase === 'embora') { this.muda(A, 'foi'); this.g.companhia?.solta(e); return; } C.toma(e); e.lu.alvo = J; C.foge(e, 0.05); }
  // Larga o que estava a fazer para ficar de novo às ordens daqui
  solta(A) { const k = A.k; if (k && k.st !== 'dentro' && A.e) { A.k = null; this.g.companhia.desiste(k); } }
  arranca(A, pressa) {
    const g = this.g, v = A.v, D = A.D; if (!v || v.removed || v.driver !== D) return; const E = g.traffic.roads.nearestEdge(v.pos.x, v.pos.z), e = E.e, de = E.dx * v.fwd.x + E.dz * v.fwd.z >= 0 ? e.a : e.b, l = (e.ln || 1) - 1, L = g.traffic.roads.lane(e, de, l); let k = 0, m = 1e9; L.forEach((p, i) => { const d = hypot(p.x - v.pos.x, p.z - v.pos.z); if (d < m) { m = d; k = i; } }); D.gates = []; D.join(e, de, l, min(k + 2, max(0, L.length - 2))); D.mode = 'traffic'; v.ctl.hand = 0; v.hazard = false; v.engineOn = true; if (pressa) { D.medo = g.time + 60; D.skill = 1; } this.muda(A, pressa && A.fase !== 'depois' ? 'fuga' : 'foi'); A.pt = 0;
  }
  // A pessoa rende-se: mãos no ar, virada para quem a ameaça
  rende(A) {
    const g = this.g, J = g.player, C = this.n.m.combate, e = A.e; if (!e || e.gone || e.st !== 'idle') return; this.solta(A); if (e.lu?.meu) C.calma(e, 'idle'); if (e.fogo) this.n.m.armas?.H.desarma(e); e.vai = null; e.larga?.(); e.wt = 1e9; e.keep = true; e.ia = () => ({ tx: 0, tz: 0, sp: 0, yaw: this.olha(e, J.pos), k: 7 }); e.poseExtra = { maosAoAr: 1 }; const outra = A.rendeu; A.rendeu = true; this.muda(A, 'rendido'); A.longe = 0; if (!outra) this.diz(e, JEITO[A.R.jeito].rende, 3);
    if (A.R.jeito === 'generoso' || !this.vivos(A).length) { A.manso = true; for (const q of A.S) if (q.lu?.hostil) { C.calma(q, 'idle'); this.n.m.armas?.H.desarma(q); q.ia = posto(q); q.po = { x: q.pos.x, z: q.pos.z, yaw: this.olha(q, J.pos) }; } }
  }
  // Com quem protegem debaixo de mira, ou com uma arma mesmo ao pé, ninguém dispara. Só se já houver tiros
  refem(A) { for (const q of this.vivos(A)) if (q.lu.arma) q.lu.espera = q.lu.t + 0.5; if (!A.ref && this.vivos(A).length) { A.ref = true; this.diz(this.vivos(A)[0], GUARDA.refem); } }

  rendido(A, dt, d) {
    const g = this.g, n = this.n, J = g.player, W = n.m.armas, e = A.e; if (!e || e.gone) return this.muda(A, 'foi'); if (A.cena || g.time < (A.graca || 0)) return this.refem(A); if (e.st !== 'idle') return; if (W?.visivel && W.a.mun && (d < 6.5 && g.time - W.ultTiro > 1.6 || d < 16 && W.mira && W.naMira?.e === e)) this.refem(A); if (e.poseExtra?.maosAoAr === undefined) e.poseExtra = { maosAoAr: 1 };
    A.longe = d > 15 ? A.longe + dt : 0; if (A.longe > 3 || A.t > 30) { e.poseExtra = null; this.muda(A, 'alarme'); A.solto = g.time + 3; return this.paraOCarro(A, 3.6); }
    if (d < 2.7 && !J.emb && !g.missions.run && n.livre({ sala: false }) && n.accao('rico:leva', 'Levar os bens', { tecla: 'G', d: 0.12 })) this.leva(A);
  }
  itens(A) { const g = this.g, n = this.n, B = n.m.bens, L = []; if (A.notas) L.push({ mao: 'notas', fica: () => { const k = A.notas; A.notas = 0; n.recebe(k, 'Levaste'); } }); for (const q of A.bens) L.push({ mao: TIPOS[q.k].mao, fica: () => { A.bens = A.bens.filter(x => x !== q); q.d = this.dia; B.poe(q); g.hud.toast(`${TIPOS[q.k].t} · ${fmtKz(q.v)}`, 'bom'); } }); return L; }
  leva(A) { const J = this.g.player, e = A.e, L = this.itens(A); if (!L.length) return; A.cena = true; e.poseExtra = null; J.emb = new LevarBens(J, e, { F: { pede: PEDE }, da: JEITO[A.R.jeito].da, mais: JEITO[A.R.jeito].da, kz: () => 0, diz: (x, T, s) => this.diz(x, T, s), fim: q => this.levou(A, q) }, L); }
  // q: quantas coisas mudaram de mãos
  levou(A, q) {
    const g = this.g, n = this.n, e = A.e, R = A.R, s = A.s; A.cena = false; A.graca = g.time + 1.5; if (!q) { if (e && !e.gone && e.st === 'idle') this.rende(A); return; } const dia = this.dia, S = g.stats; S.ricos = (S.ricos || 0) + 1; s.vil = 1; s.ate = dia + 2; s.mais = min(2, s.mais + 1); s.cob = dia + 1; s.val = n.m.bens.conta(n.m.bens.de(R.id).filter(q => !q.falso)); this.alerta = dia; this.muda(A, 'depois');
    const X = A.P.x, Z = A.P.z; n.daqui(rnd(4, 7), () => { if (g.state === 'play' && !g.dying) n.avisa('crime', 'assalto', { x: X, z: Z, autor: g.player, grau: 1.2, serio: true, porque: `Assaltaste ${/^Dona/.test(R.nome) ? 'a ' : /^(Kota|Mano|Eng)/.test(R.nome) ? 'o ' : ''}${R.nome}` }); }); g.audio.success?.(); g.save?.();
    if (e && !e.gone) { this.diz(e, JEITO[R.jeito].vai, 3.2); if (e.st === 'idle') { e.poseExtra = null; e.po = { x: e.pos.x, z: e.pos.z, yaw: e.yaw }; e.ia = posto(e); n.daqui(0.8, () => { if (this.A === A && A.e === e && !e.gone && e.st === 'idle') this.paraOCarro(A, 3.4); }); } }
  }
  depois(A, dt, d) { if (A.t > 5 && d > 40 && !this.vivos(A).length) this.muda(A, 'foi'); if (A.t > 25 && !this.vivos(A).length) this.muda(A, 'foi'); }

  // Ficou no chão: revistam-se os bolsos
  caiu(A) { this.solta(A); if (/^(foi|depois)$/.test(A.fase)) return; this.muda(A, 'caido'); A.e.fica = 13; for (const [i, q] of A.S.entries()) if (!q.lu?.hostil) this.ataca(A, q, i); }
  caido(A, dt, d) {
    const g = this.g, n = this.n, e = A.e, J = g.player; if (!e || e.gone) return this.muda(A, 'foi'); if (e.st !== 'rag') { if (e.st === 'idle') { A.rev = null; this.rende(A); } return; } if (A.rev) { if (J.speed > 1.3 || J.st !== 'foot' || d > 3.2) { A.rev = null; return; } if ((A.rev -= dt) <= 0) { A.rev = null; const L = this.itens(A); L.forEach(q => q.fica()); this.levou(A, L.length); n.m.fama?.muda({ r: -2 }); } return; }
    if (d < 2.4 && (A.notas || A.bens.length) && !g.missions.run && n.livre({ sala: false }) && n.accao('rico:leva', 'Revistar', { tecla: 'G', d: 0.12 }) && gesto(g, 'apanha', { seg: 1.9, alvo: { x: e.pos.x, y: e.pos.y + 0.2, z: e.pos.z } })) A.rev = 1.45;
  }

  // ---------- A fugir no carro ----------
  fuga(A, dt, d) {
    const g = this.g, v = A.v; if (!v || v.removed) return this.muda(A, 'foi'); if (!A.k || A.e) { /* saiu do carro por outra razão */ if (A.e && !A.e.gone && A.e.st === 'idle') return d < 16 ? this.rende(A) : this.muda(A, 'foi'); return; } A.pt = v.speed < 1.3 && d < 13 && A.t > 2.5 ? A.pt + dt : max(0, A.pt - dt); if (v.driver !== A.D || A.pt > 2.4 || v.health < 42) return this.sai(A);
  }
  sai(A) { const g = this.g, k = A.k, v = A.v; if (!k) return; if (v.driver === A.D) { A.D.mode = 'park'; A.D.medo = 0; } A.k = null; k.saiu = null; this.muda(A, 'alarme'); A.solto = g.time + 9; const e = g.companhia.desce(k, { fim: q => { if (this.A !== A || q.gone) return; q.ia = posto(q); if (A.d < 20) this.rende(A); else this.aPe(A); } }); if (e) { A.e = e; e.rico = A.R; e.po = { x: e.pos.x, z: e.pos.z, yaw: e.yaw }; e.kz = A.notas + A.bens.reduce((a, q) => a + q.v, 0); A.todos = [e, ...A.S]; } }

  // ---------- Vão-se embora com calma ----------
  embora(A) { if (!A.e || !/^(calma|aviso)$/.test(A.fase)) return; this.muda(A, 'embora'); const q = A.S.find(o => !o.gone && o.st === 'idle'); this.diz(q || A.e, GUARDA.sai); this.paraOCarro(A, 1.75, true); A.foram = false; }
  partida(A, dt, d) { const por = this.aperto(A, d, dt); if (por) return this.alarme(A, por); if (A.e) return; if (!A.foram) return this.sobem(A); if (A.t > 13 || A.K.every(k => k.gone || k.st === 'dentro')) this.arranca(A, false); }
  sobem(A) { const g = this.g; A.foram = true; A.K = A.S.filter(q => !q.gone && q.st === 'idle' && !q.lu?.ko).map(q => g.companhia.vem(q, A.v, () => {}, { corre: 2.6, max: 12, longe: 30, fica: true }) || (g.companhia.solta(q), null)).filter(Boolean); A.t = 0; }
  foi(A, dt, d) { if (d > 75 && !this.vista(A)) this.desfaz(A); }

  // ---------- Conversa ----------
  divida(id) { const s = this.est(id), B = this.n.m.bens; return s.vil && (B.de(id).length || s.val > 0); }
  async fala(A) {
    const g = this.g, n = this.n, R = A.R, e = A.e, s = A.s, B = n.m.bens, F = n.m.fama, r = F?.respeito ?? 0, sus = F?.suspeita ?? 0, meu = () => this.A === A && !e.gone && /^(calma|aviso)$/.test(A.fase), dia = this.dia, fecha = t => n.conversa(R.nome, t, null, { corpo: e }); A.perto = 0;
    if (this.divida(R.id)) {
      const L = B.de(R.id), falta = max(0, s.val - B.conta(L.filter(q => !q.falso))), k = await n.conversa(R.nome, 'Tens coragem de voltar aqui. Fala.', [L.length && { t: 'Devolver o que levei', v: 'dá' }, falta > 0 && { t: 'Pagar o que falta', v: 'paga', preco: cem(falta) }, { t: 'Enganei-me na rua', v: '' }].filter(Boolean), { corpo: e }); if (!k || !meu()) return;
      if (k === 'dá') { gesto(g, 'da', { seg: 1.1, alvo: e }); for (const q of L) B.tira(q); s.val = falta; } else s.val = max(0, B.conta(L.filter(q => !q.falso))); if (s.val > 0) return fecha('Falta o resto. Eu conto tudo.'); s.vil = s.cob = 0; s.mais = max(0, s.mais - 1); const kz = cem(B.conta(L) * 0.2); F?.muda({ r: 5, s: -6 }); if (k === 'dá') { await fecha('Nunca vi ninguém devolver. Toma, pela coragem.'); n.recebe(kz, 'Agradecimento'); } else await fecha('Contas certas. Esquece-se o resto.'); g.save?.(); return this.volta(A);
    }
    if (s.vil) { await fecha('Contigo não tenho mais conversa.'); return; }
    const L = [{ t: 'Cumprimentar com respeito', v: 'ola' }, !B.entrega && { t: 'Pedir trabalho', v: 'bumba' }, { t: 'Pedir um conselho', v: 'sabe' }, { t: 'Só ia a passar', v: '' }].filter(Boolean), k = await n.conversa(R.nome, pick(R.ola), L, { corpo: e }); if (!k || !meu()) return; const p = 1 + min(5, s.conf) * 0.12;
    if (k === 'sabe') return fecha(pick(R.sabe));
    if (k === 'ola') {
      if (sus > 55) return fecha('Já ouvi falar de ti. E não foi bem.'); if (r + s.conf * 8 >= 60 && dia - s.pres > 3) { s.pres = dia; const q = B.novo(pick(['oculos', 'fone', 'oculos', 'fio']), R.id, { dado: true }); await fecha('Gosto de gente séria. Isto é para ti.'); if (!meu()) return; gesto(g, 'da', { seg: 1.1, alvo: e }); B.poe(q); g.hud.toast(`${TIPOS[q.k].t}. Está em «Bens», no telemóvel`, 'bom'); g.save?.(); return; }
      if (r + s.conf * 8 >= 35 && dia > s.gorj) { s.gorj = dia; await fecha('Boa educação merece um refresco. Toma.'); if (meu()) n.recebe(cem(rnd(500, 1100) * p), 'Gorjeta'); return; } return fecha(dia > s.gorj ? 'Igualmente. Trabalha, que isso vem.' : 'Outra vez? Já nos vimos hoje!');
    }
    if (sus > 55) return fecha('Trabalho? A polícia fala muito de ti.'); const D = this.destino(A); if (!D) return fecha('Hoje não preciso. Volta amanhã.'); const kz = cem((1500 + hypot(D.x - A.P.x, D.z - A.P.z) * 1.4) * p); if (!await n.conversa(R.nome, `Leva esta pasta ${com('a', D.nome)}. Fechada. São ${fmtKz(kz)}.`, [{ t: 'Pode contar comigo', v: true }, { t: 'Hoje não', v: false }], { corpo: e }) || !meu()) return;
    gesto(g, 'da', { seg: 1.1, alvo: e }); const q = B.novo('pasta', R.id, { leva: { ...D, kz } }); q.v = cem(kz * 1.9); B.poe(q); B.marca(); if (!g.missions.run) g.setRoute(D.x, D.z); g.avisos?.poe?.({ txt: `Entrega a pasta ${com('a', D.nome)}. Tens até amanhã.`, gr: 'bens' }); g.save?.();
  }
  destino(A) { const g = this.g, c = g.city, L = SITIOS.map(k => PLACES[k]).filter(p => { const d = hypot(p.x - A.P.x, p.z - A.P.z); return d > 380 && d < 1300; }); for (let i = 0; i < 30 && L.length; i++) { const o = pick(L), E = g.traffic.roads.nearestEdge(o.x + rnd(-80, 80), o.z + rnd(-80, 80)), m = E && meioDaRua(c, E.e); if (!m || c.sagrado?.(m.x, m.z, 30) || hypot(m.x - 1255, m.z + 601) < 190) continue; const s = random() < 0.5 ? -1 : 1, q = c.acha(m.x - m.dz * s * (m.hw + 1.7), m.z + m.dx * s * (m.hw + 1.7), 0.6, 5, 0.4); if (!q || hypot(q.x - m.x, q.z - m.z) > m.hw + 7) continue; const nome = g.rede.lugar(q.x, q.z); if (!nome || /^fora/.test(nome)) continue; return { x: q.x, z: q.z, yaw: atan2(m.x - q.x, m.z - q.z), nome }; } return null; }
  // Confiaram-te uma pasta e ficaste com ela; ou entregaste-a como deve ser
  traiu(id, v) { const s = this.est(id); s.vil = 1; s.conf = 0; s.val = max(s.val, v); s.cob = this.dia + 1; this.n.m.fama?.muda({ r: -3 }); }
  confia(id) { if (RICO[id]) this.est(id).conf++; }

  // ---------- Quem vem cobrar ----------
  // No dia a seguir, dois homens de fato vêm a pé ter com quem ficou com o que não é seu. Uma vez por cada assalto
  cobranca() {
    const g = this.g, n = this.n, J = g.player, dia = this.dia, R = RICOS.find(r => { const s = this.S[r.id]; return s?.cob && dia >= s.cob && this.divida(r.id); }); if (!R || J.car || J.st !== 'foot' || J.swim || J.speed > 5 || g.police.level || !n.livre({ sala: false }) || g.city.sagrado?.(J.pos.x, J.pos.z, 30) || random() > 0.06) return; const c = g.city; if (!['segrico'].every(l => temMalha(l, 12))) return;
    for (let i = 0; i < 12; i++) { const a = random() * 6.28, r = rnd(26, 40), q = c.acha(J.pos.x + sin(a) * r, J.pos.z + cos(a) * r, 0.8, 5, 0.4); if (!q || abs(c.ground(q.x, q.z) - J.pos.y) > 1.5 || g.traffic.visible(q.x, c.ground(q.x, q.z) + 1, q.z)) continue; const L = [0, 1].map(k => { const x = q.x + k * 1.1, e = g.peds.spawn({ pos: V(x, c.ground(x, q.z), q.z), look: 'segrico', set: { keep: true, st: 'idle', wt: 1e9, variante: k * 2, escala: 1.02 } }); if (!e) return null; const lu = n.m.combate.ficha(e); lu.grupo = 'cobra'; e.ia = () => { const P = J.pos, dx = P.x - e.pos.x - k * 0.9, dz = P.z - e.pos.z, d = hypot(dx, dz); return d > 2.1 ? { tx: dx, tz: dz, sp: min(3.4, 0.6 + d * 0.5), k: 8 } : { tx: 0, tz: 0, sp: 0, yaw: this.olha(e, P), k: 7 }; }; return e; }).filter(Boolean); if (L.length) this.B = { R, L, t: 0, fase: 'vem' }; return; }
  }
  manda(B) { if (B) for (const e of B.L) if (!e.gone) { if (e.lu?.hostil) this.n.m.combate.calma(e, 'idle'); this.g.companhia?.solta(e); } return null; }
  cobram(B, dt) {
    const g = this.g, n = this.n, J = g.player, e = B.L[0]; B.t += dt; B.L = B.L.filter(q => !q.gone); if (!B.L.length) { this.B = null; return; } const d = hypot(e.pos.x - J.pos.x, e.pos.z - J.pos.z); if (B.fase === 'luta') { if (d > 70 || !B.L.some(q => q.lu?.hostil)) { if (B.t > 4) this.B = this.manda(B); } return; } if (B.fase !== 'vem') return; if (d > 75 || B.t > 60 || g.missions.run || n.act || g.police.level) { this.B = this.manda(B); return; }
    if (!B.disse && d < 11) { B.disse = true; this.diz(e, 'Espera aí. Temos um recado para ti.', 3); } if (d < 3 && n.livre({ sala: false })) { B.fase = 'fala'; this.cobra(B).catch(q => n.erro('ricos', q)); } if (B.L.some(q => q.lu?.hostil)) this.briga(B);
  }
  briga(B) { B.fase = 'luta'; B.t = 0; const s = this.est(B.R.id); s.cob = 0; B.L.forEach((q, k) => { if (!q.gone && q.st === 'idle') this.n.m.combate.hostil(q, { estilo: 'seguranca', grupo: 'cobra', coragem: 0.9, forca: 0.75, vida: 85, espera: 0.8 + k * 0.6, arma: k ? null : 'bengo', fala: k ? '' : 'Tu é que escolheste.' }); }); }
  async cobra(B) {
    const g = this.g, n = this.n, R = B.R, s = this.est(R.id), H = n.m.bens, L = H.de(R.id), kz = cem(max(s.val, H.conta(L)) * 0.8), e = B.L[0], k = await n.conversa('Quem vem cobrar', `Viemos buscar o que é ${deQuem(R.nome)}.`, [L.length && { t: 'Está aqui. Levem.', v: 'dá' }, { t: 'Pagar e esquecer', v: 'paga', preco: kz }, { t: 'Venham buscar', v: 'luta' }].filter(Boolean), { corpo: e, seg: 14 }); if (this.B !== B) return; if (e.gone || B.fase === 'luta') return;
    if (!k || k === 'luta') return this.briga(B); if (k === 'dá') { gesto(g, 'da', { seg: 1.1, alvo: e }); for (const q of L) H.tira(q); } else for (const q of L) q.de = ''; s.vil = s.cob = s.val = 0; this.diz(e, 'Assim é que se fala. Boa tarde.', 3); g.save?.(); n.daqui(1.5, () => { if (this.B === B) this.B = this.manda(B); });
  }

  // ---------- Guardar ----------
  guarda() { const o = {}; for (const id in this.S) { const s = this.S[id]; if (s.vil || s.mais || s.conf || s.gorj > 0 || s.pres > 0 || s.ate > 0) o[id] = [s.vil, s.ate, s.mais, s.val, s.cob, s.gorj, s.pres, s.conf]; } return Object.keys(o).length ? { S: o, a: this.alerta } : undefined; }
  carrega(o) { this.desfaz(this.A); this.A = null; this.B = this.manda(this.B); this.S = {}; this.alerta = Number.isFinite(o?.a) ? min(o.a, this.dia) : -9; if (o?.S && typeof o.S === 'object') for (const id of Object.keys(RICO)) { const a = o.S[id]; if (!Array.isArray(a)) continue; const N = (i, x, y, d) => (Number.isFinite(a[i]) ? clamp(Math.floor(a[i]), x, y) : d); this.S[id] = { vil: N(0, 0, 1, 0), ate: min(N(1, -9, 1e7, -9), this.dia + 2), mais: N(2, 0, 2, 0), val: N(3, 0, 60000, 0), cob: min(N(4, 0, 1e7, 0), this.dia + 1), gorj: min(N(5, -9, 1e7, -9), this.dia), pres: min(N(6, -9, 1e7, -9), this.dia), conf: N(7, 0, 99, 0) }; } }
}
