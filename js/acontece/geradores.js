// Apagão Total: um bocado da cidade fica às escuras. Metade de quem joga liga geradores; a outra metade caça-a com a lanterna. Cada gerador que
// pega acende mesmo a rua à volta e tira ali um esconderijo a quem caça: na luz ninguém é apanhado.
// São voltas pelo relógio, iguais em todos os aparelhos, e em cada uma trocam-se os lados. Quem joga sozinho liga, e a cidade põe os guardas.
// Os geradores ligados dizem-se numa conta de seis bits que cada um soma à dos outros. Só vê a noite quem está a jogar.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { acaso } from '../comum.js';
import { U } from '../materials.js';
import { R, G } from '../physics.js';
import { clamp, damp, fmtKz, wrapAngle } from '../util.js';
import { POSE } from '../gente/poses.js';
import { temMalha } from '../people.js';
import { gerador } from '../missoes/luz_sitios.js';
import { Vigias } from '../missoes/vigias.js';
import { Base, chapa } from './base.js';
import { conta } from './macos.js';
import { Chao } from './sitio.js';

const { hypot, round, floor, min, max, abs, sin, cos, atan2, random, PI } = Math, V = new THREE.Vector3(), N = 6, VOLTA = 165, PAUSA = 9, LUZ = 17, SALVO = 10, PUXA = 3.6, TODOS = 63, LIGA = 1, CACA = 2, HORA = 22.4;
const GUARDAS = ['segur1', 'segur2', 'estiv1'], NOMES = ['Guarda do Breu', 'Vigia', 'Ronda'];
let FORMA = null; // as peças, feitas uma vez: o gerador com o mastro, e o que brilha
const forma = () => FORMA ||= (() => { const b = new GB(), fer = col('#5d666b'), esc = col('#23272a'); gerador(b, '#c98a1f'); b.lathe(-0.72, 0, [[0.001, 0], [0.2, 0], [0.2, 0.06], [0.045, 0.1], [0.04, 3.3], [0.001, 3.3]], 8, fer); b.cbox(-0.72, 3.34, 0, 0.9, 0.05, 0.05, fer); for (const s of [-1, 1]) { b.cbox(-0.72 + s * 0.36, 3.22, 0.03, 0.34, 0.24, 0.12, esc); } b.cbox(-0.58, 0.4, 0, 0.26, 0.02, 0.02, esc); const l = new GB(); for (const s of [-1, 1]) for (const z of [-0.035, 0.095]) l.cbox(-0.72 + s * 0.36, 3.22, z, 0.29, 0.19, 0.012, [4.2, 3.3, 2]); return { g: b.build(), l: l.build() }; })();

export class Geradores extends Base {
  constructor(M, e, o) { super(M, e, o); this.pm = false; this.lado = 0; this.mask = 0; this.k = -1; this.cap = 0; this.por = 0; this.vi = new Map(); this.P = []; this.L = []; this.pux = -1; this.pt = 0; this.w = [0, 0, 0, 0, 0, 0]; this.pena = 0; this.dentro = false; }
  prepara() {
    const c = this.g.city, e = this.e, C = this.C = new Chao(c, e.x, e.z, 78), b = C.ponto(e.x, e.z, 40) || { x: e.x, z: e.z, y: c.ground(e.x, e.z) }; this.q = b; this.M.marcaJ();
  }
  get chega() { const q = this.q || this.e; return { x: q.x + 1.5, z: q.z + 2 }; }
  get D() { const s = (this.e.t1 - this.e.t0) / 1000; return s / max(1, round(s / VOLTA)); }
  get volta() { return clamp(floor(this.seg / this.D), 0, max(1, round((this.e.t1 - this.e.t0) / 1000 / VOLTA)) - 1); }
  // Segundos que faltam nesta volta
  get falta() { return max(0, (this.k + 1) * this.D - this.seg); }
  get acesos() { let n = 0; for (let i = 0; i < N; i++) if (this.mask >> i & 1) n++; return n; }
  get gente() { return this.outros().filter(a => a.ev[1] > 0); }
  // Os seis sítios de cada volta: à roda, uns mais longe do que outros
  sitios(k) { const L = []; for (let i = 0; i < N; i++) { const a = (i + acaso(this.h, k * 20 + i) * 0.6) / N * 2 * PI + k, r = 27 + acaso(this.h, k * 20 + 7 + i) * 34; let p = null; for (const f of [1, 0.8, 1.15, 0.6]) if ((p = this.C.ponto(this.q.x + sin(a) * r * f, this.q.z + cos(a) * r * f, 16)) && !L.some(o => hypot(o.x - p.x, o.z - p.z) < 14)) break; else p = null; if (!p) { p = this.C.ponto(this.q.x + sin(a) * 30, this.q.z + cos(a) * 30, 40); if (!p || L.some(o => hypot(o.x - p.x, o.z - p.z) < 6)) p = { x: this.q.x + sin(a) * 24, z: this.q.z + cos(a) * 24, y: 0 }; } p.y = this.g.city.ground(p.x, p.z); p.a = acaso(this.h, k * 20 + 14 + i) * 6.28; L.push(p); } return L; }

  // ---------- Entrar e sair da noite ----------
  entra() { this.quer = true; }
  convida(d) { const g = this.g; if (this.e.t1 - g.comum.agora < 25000 || !this.solto || g.player.car || d > 45 || g.missions.run) return; if (this.quer || (d < 7 && g.n.accao('geradores:entra', 'Entrar no Apagão Total', { tecla: 'E', d: 0.6 }))) { this.quer = false; this.junta(); } }
  async junta() {
    if (this.pm || this.meio) return; const g = this.g, C = g.comum; this.meio = true; for (const l of GUARDAS) temMalha(l, 4); g.fade(1); await g.escuro?.(700); if (this.morto) return void g.fade(0); this.meio = false; this.pm = this.dentro = true; this.k = -1; C.breu = HORA; const S = g.sky; if (S.comum) { S.hour = HORA; S.envT = 99; } this.corta(); g.fade(0); this.M.manda();
  }
  corta() { const q = this.q, A = this.g.n.m.apagao; if (A && !(A.c?.dono === 'geradores')) A.apaga(q.x, q.z, 150, { seg: Infinity, calado: true, dono: 'geradores' }); }
  async sai(txt) {
    if (!this.pm) return; const g = this.g; this.pm = this.dentro = false; g.eventoGoal?.(null); this.lado = 0; this.limpa(); this.M.manda(); if (txt) this.diz(txt); await this.dia();
  }
  // Volta a hora da cidade e a luz da rua
  async dia(ja) { const g = this.g, C = g.comum, A = g.n.m.apagao; const f = () => { C.breu = 0; if (A?.c?.dono === 'geradores') A.fim(true); if (g.sky.comum) { g.sky.hour = C.hora(); g.sky.envT = 99; } if (this.tocha) { this.tocha = false; A?.liga(false); } U.uAcesoN.value = 0; for (const v of U.uAceso.value) v.w = 0; }; if (!C.breu) return f(); if (ja) return f(); g.fade(1); await g.escuro?.(700); f(); g.fade(0); }

  // ---------- Cada volta ----------
  nova(k) {
    const g = this.g; this.k = k; this.mask = 0; this.ganhou = false; this.fechou = false; this.pux = -1; this.pena = 0; this.semBarra(); this.limpa(); this.P = this.sitios(k); this.w.fill(0); this.t0 = g.time;
    /* os lados: toda a gente por uma ordem que muda de volta para volta, um para cada lado */ const L = [chapa(g.rede.eu), ...this.gente.map(a => chapa(a.id))].sort((a, b) => acaso(k + 3, a % 9973) - acaso(k + 3, b % 9973)), i = L.indexOf(chapa(g.rede.eu)); this.lado = L.length > 1 && i % 2 ? CACA : LIGA; this.corta(); this.monta(); this.M.manda(); const A = g.n.m.apagao, t = this.lado === CACA; if (A && A.tocha !== t) A.liga(t); this.tocha = true;
    g.hud.big?.(t ? 'Caça na escuridão' : 'Liga os geradores', 'alto'); this.diz(t ? 'Aponta a lanterna a quem liga geradores. Na luz ninguém é apanhado.' : 'Liga os seis geradores. Foge das lanternas e descansa na luz.');
  }
  monta() {
    const g = this.g, F = forma(), W = g.phys.world, B = this.corpo = W.createRigidBody(R.RigidBodyDesc.fixed()); this.L = this.P.map(p => { const m = new THREE.Mesh(F.g, g.M.prop), l = new THREE.Mesh(F.l, g.M.neon); m.position.set(p.x, p.y, p.z); m.rotation.y = p.a; m.castShadow = true; l.position.copy(m.position); l.rotation.y = p.a; l.visible = false; g.scene.add(m, l); W.createCollider(R.ColliderDesc.cuboid(0.46, 0.4, 0.28).setTranslation(p.x, p.y + 0.4, p.z).setRotation({ x: 0, y: sin(p.a / 2), z: 0, w: cos(p.a / 2) }).setCollisionGroups(G.STATIC), B); return { m, l }; });
    this.brilho ||= b => this.brilha(b); const X = (g.fx.extra ||= []); if (!X.includes(this.brilho)) X.push(this.brilho); this.som ||= g.audio.laco?.('a_gerador', 'lowpass', 1300, 0.5, g.audio.amb);
  }
  limpa() { const g = this.g; for (const { m, l } of this.L) { m.removeFromParent(); l.removeFromParent(); } this.L = []; if (this.corpo) { g.phys.world.removeRigidBody(this.corpo); this.corpo = null; } this.foraGuardas(); const X = g.fx.extra, i = X?.indexOf(this.brilho) ?? -1; if (i >= 0) X.splice(i, 1); this.som?.vol(0, 0.3); for (let i = 0; i < N; i++) g.n.marca?.('ger' + i, null); this.semBarra(); g.player.peso = 1; }
  // Em cada gerador, uma luzinha vermelha a piscar; no que está ligado, o clarão da lâmpada
  brilha(b) { const t = this.g.time; if (this.g.n.dentro) return; this.P.forEach((p, i) => { const k = this.w[i], y = p.y; if (k > 0.05) { for (const s of [-1, 1]) b.add({ x: p.x + cos(p.a) * (-0.72 + s * 0.36), y: y + 3.22, z: p.z - sin(p.a) * (-0.72 + s * 0.36), l: 0.05, s0: 1.5 * k, s1: 1.5 * k, r: 1.7, g: 1.25, b: 0.7, a: 0.7 }); } else if (this.lado === LIGA || (t * 0.6 + i * 0.3) % 1 < 0.5) { const f = (t * 1.2 + i * 0.37) % 1 < 0.5 ? 1 : 0.3; b.add({ x: p.x, y: y + 0.78, z: p.z, l: 0.05, s0: 0.34, s1: 0.34, r: 2.2 * f, g: 0.25 * f, b: 0.12 * f, a: 0.9 }); } }); }
  // Acende-se a rua à volta de cada um
  luzes(dt) { const Q = U.uAceso.value; let n = 0; for (let i = 0; i < N; i++) { const on = this.mask >> i & 1, p = this.P[i], q = Q[i]; this.w[i] = damp(this.w[i], on ? 1 : 0, on ? 5 : 9, dt); const t = on && this.w[i] < 0.9 ? (random() < 0.25 ? 0.35 : 1) : 1; q.set(p.x, p.z, p.y, this.w[i] < 0.02 ? 0 : this.w[i] * t); if (q.w) n = 1; const L = this.L[i]; if (L) L.l.visible = this.w[i] > 0.1; } U.uAcesoN.value = n; if (this.som) { let d = 99; const F = this.g.player.pos; this.P.forEach((p, i) => { if (this.mask >> i & 1) d = min(d, hypot(p.x - F.x, p.z - F.z)); }); this.som.vol(d < 42 ? (1 - d / 42) ** 2 * 0.45 : 0, 0.25); this.som.poupa?.(0.3); } }
  // Está-se à luz de um gerador?
  naLuz(x, z) { return this.P.some((p, i) => (this.mask >> i & 1) && hypot(p.x - x, p.z - z) < SALVO); }

  update(dt) {
    const g = this.g, J = g.player; if (!this.q) return this.prepara(); if (this.seg < 0) return; const P = this.onde, d = this.d = hypot(P.x - this.q.x, P.z - this.q.z); if (!this.pm) return this.meio ? null : this.convida(d); if (d > 135 || g.missions.run || g.n.dentro) return void this.sai('Saíste do apagão.');
    const k = this.volta; if (k !== this.k) this.nova(k); J.ocupado = max(J.ocupado || 0, g.time + 0.3); g.eventoGoal?.(0); let muda = false; for (const a of this.gente) { const v = a.ev[2] | 0; if (floor(v / 64) === this.k) { const m = this.mask | v % 64; if (m !== this.mask) { for (let i = 0; i < N; i++) if ((m ^ this.mask) >> i & 1) this.pegou(i, a.nome); this.mask = m; muda = true; } } const n = (a.ev[4] | 0); if (this.vi.has(a.id) && n > this.vi.get(a.id) && a.ev[5] === chapa(g.rede.eu) && this.lado === CACA) { this.s = min(9999, this.s + 15); this.paga(0.25, `Apanhaste ${a.nome}`); g.audio.success?.(); muda = true; } this.vi.set(a.id, n); }
    if (muda) this.M.manda(); this.luzes(dt); this.marcas(dt); if (this.mask === TODOS) return this.cheia(dt); if (this.falta < 0.7 && !this.fechou) this.fecha(); if (J.car || !this.solto) { this.largaCorda(); if (this.W) this.W.k = 0; return; }
    if (this.lado === LIGA) { this.guardas(dt); if (!this.meio) this.corda(dt); if (!this.meio) this.fuga(dt); } else this.cacar(dt);
  }
  paga(k, txt) { const g = this.g, kz = max(50, round(g.n.ganho(this.e.kz * k) / 10) * 10); g.n.recebe(kz, txt); }
  // No mapa, os que faltam ligar
  marcas(dt) { if ((this.tm = (this.tm || 0) - dt) > 0) return; this.tm = 0.5; for (let i = 0; i < N; i++) { const on = this.mask >> i & 1; this.g.n.marca?.('ger' + i, { x: this.P[i].x, z: this.P[i].z, letra: '', cor: on ? '#ffe27a' : '#ff6a4a', nome: on ? 'Gerador ligado' : 'Gerador apagado', simb: 'lanterna', so: true }); } }

  // ---------- Quem liga ----------
  corda(dt) {
    const g = this.g, n = g.n, J = g.player, p = J.pos; if (this.pux < 0) { let k = -1, m = 1.75; for (let i = 0; i < N; i++) if (!(this.mask >> i & 1)) { const d = hypot(this.P[i].x - p.x, this.P[i].z - p.z); if (d < m) { m = d; k = i; } } if (k >= 0 && J.st === 'foot' && n.accao('geradores:liga', 'Ligar o gerador', { tecla: 'E', d: 0.3 })) { this.pux = k; this.pt = 0; this.pn = 0; J.yaw = atan2(this.P[k].x - p.x, this.P[k].z - p.z); this.px = p.x; this.pz = p.z; J.largaCoisa?.(); } return; }
    const i = this.pux, q = this.P[i]; if (hypot(p.x - this.px, p.z - this.pz) > 0.9 || this.mask >> i & 1) return this.largaCorda(); this.pt += dt; J.yaw += clamp(wrapAngle(atan2(q.x - p.x, q.z - p.z) - J.yaw), -6 * dt, 6 * dt); if (this.pt > this.pn) { this.pn += 1.15; g.player.b.gesto?.(POSE.puxa, 1.1); g.audio.ruido?.('m_arranca', 0.28 + this.pt * 0.06, 0, 0.8 + this.pt * 0.08); this.barulho(q); } g.hud.race?.(1, 1, 0, clamp(this.pt / PUXA, 0, 1), 'A puxar a corda'); this.barra = true;
    if (this.pt >= PUXA) { this.semBarra(); this.pux = -1; this.mask |= 1 << i; this.pegou(i); this.s = min(9999, this.s + 10); this.paga(1 / 6, ''); this.M.manda(); }
  }
  largaCorda() { if (this.pux < 0) return; this.pux = -1; this.pt = 0; this.semBarra(); }
  semBarra() { if (this.barra) { this.barra = false; this.g.hud.race?.(); } }
  pegou(i, nome) { const g = this.g, p = this.P[i]; if (!p) return; const n = this.acesos + (this.mask >> i & 1 ? 0 : 1), d = hypot(p.x - g.player.pos.x, p.z - g.player.pos.z); g.audio.ruido?.('m_arranca', d < 30 ? 0.6 : 0.2); g.audio.tone?.(180, 520, 0.35, 0.12, 'triangle'); if (d < 34) for (let k = 0; k < 10; k++) g.fx.spark.add({ x: p.x, y: p.y + 3.2, z: p.z, vx: (random() - 0.5) * 3, vy: random() * 2, vz: (random() - 0.5) * 3, l: 0.5 + random() * 0.4, s0: 0.07, s1: 0.02, r: 2, g: 1.4, b: 0.6, a: 1, grav: 7, drag: 1 }); if (n < N) this.diz(nome ? `${nome} ligou um gerador: ${n} de ${N}.` : `Gerador ligado: ${n} de ${N}.`); this.recua(i); }
  // Se alguém que caça te aponta a lanterna de perto, tens um segundo para fugir da luz dela
  fuga(dt) {
    const g = this.g, p = g.player.pos; if (g.time < this.pena || this.naLuz(p.x, p.z)) { this.vh = 0; return; } let r = null; for (const a of this.gente) { if (a.ev[1] !== CACA || !a.pos) continue; const x = p.x - a.pos.x, z = p.z - a.pos.z, d = hypot(x, z); if (d > 6.5 || abs(a.pos.y - p.y) > 2.5) continue; const y = a.b?.root?.rotation.y ?? a.yaw ?? 0; if (d < 1.6 || (x * sin(y) + z * cos(y)) / d > 0.86) { r = a; break; } }
    this.vh = clamp((this.vh || 0) + (r ? dt / 1.1 : -dt * 0.8), 0, 1); if (this.vh > 0.02 && this.pux < 0) { g.hud.race?.(1, 1, 0, this.vh, 'Luz em cima de ti'); this.barra = true; } else if (!this.vh && this.pux < 0) this.semBarra(); if (this.vh >= 1) this.apanhado(r.nome, chapa(r.id));
  }
  async apanhado(quem, c = 0) {
    if (this.meio) return; const g = this.g, J = g.player; this.meio = true; this.vh = 0; this.largaCorda(); this.semBarra(); this.cap++; this.por = c; this.M.manda(); g.audio.fail?.(); g.hud.big?.('Apanharam-te!', 'alto'); if (quem) this.diz(`${quem} apontou-te a lanterna.`); g.fade(1); await g.escuro?.(800); if (this.morto || g.dying || !this.pm) { this.meio = false; return void g.fade(0); } if (J.b.rag) J.b.endRagdoll?.(); J.st = 'foot'; J.place(this.q.x, g.city.ground(this.q.x, this.q.z) + 0.05, this.q.z, random() * 6.28); J.cam.yaw = J.yaw; g.focus.copy(J.pos); this.pena = g.time + 6; if (this.W) this.W.k = 0; g.fade(0); this.meio = false;
  }

  // ---------- Os guardas de quem joga sem adversários ----------
  // Cada um anda à volta de um gerador apagado. Quando esse acende, recua para o escuro e aparece ao pé de outro
  get quantos() { const c = this.gente.filter(a => a.ev[1] === CACA).length; return max(0, (U.uCorte.value && this.g.eco?.apMax === 3 ? 2 : 3) - c); }
  guardas(dt) {
    const g = this.g, q = this.quantos; if (!this.W) { if (!q) return; this.W = new Vigias({ g, noFim() {} }, { alcance: 8.5, enche: 1.25, vaza: 0.5, ouve: 8, texto: 'Luz em cima de ti' }); this.W.calmo = () => { const p = g.player.pos; return g.time < this.pena || this.naLuz(p.x, p.z); }; }
    if ((this.tg = (this.tg || 0) - dt) < 0) { this.tg = 0.8; const L = this.W.L; for (const w of [...L]) { const e = w.e; if (e.gone || e.st === 'rag') { this.W.larga(w); if (!e.gone) { e.keep = false; } continue; } if (w.sai && (g.time > w.sai + 5) && (!g.traffic.visible(e.pos.x, e.pos.y + 1, e.pos.z) || hypot(e.pos.x - g.player.pos.x, e.pos.z - g.player.pos.z) > 45 || g.time > w.sai + 14)) { this.W.larga(w); g.peds.remove(e); } } if (this.W.L.length < q) this.poeGuarda(); }
    const w = this.W.update(dt); if (w) { g.vida?.fala?.diz(w.e, 'Apanhei-te!', 1.6); this.apanhado('', 0); }
  }
  poeGuarda() {
    const g = this.g, J = g.player.pos, ha = GUARDAS.filter(l => temMalha(l)), look = ha[this.W.L.length % (ha.length || 1)]; if (!look) return; const tem = new Set(this.W.L.map(w => w.ger)), L = []; for (let i = 0; i < N; i++) if (!(this.mask >> i & 1) && !tem.has(i)) L.push([hypot(this.P[i].x - J.x, this.P[i].z - J.z), i]); L.sort((a, b) => a[0] - b[0]); const o = L.find(([d]) => d > 17 || g.time - this.t0 < 1); if (!o) return; const i = o[1], p = this.P[i], Q = this.ronda(p); if (!Q.length) return; const a = Q[floor(random() * Q.length)]; if (g.time - this.t0 > 3 && g.traffic.visible(a[0], p.y + 1, a[1])) return;
    const e = g.peds.spawn({ pos: V.set(a[0], g.city.ground(a[0], a[1]), a[1]).clone(), look, set: { keep: true, st: 'idle', face: false, yaw: random() * 6.28 } }); if (!e) return; e.nomeM = NOMES[this.W.L.length % 3]; e.intocavel = true; const w = this.W.junta(e, Q, { vel: 1.25 }); w.ger = i;
  }
  // Quatro ou cinco passos em redor, só por chão livre e sem paredes entre eles
  ronda(p) { const L = [], c = this.C, a0 = random() * 6.28, s = random() < 0.5 ? 1 : -1; for (let k = 0; k < 6; k++) { const a = a0 + s * k * PI / 3, r = 3.2 + random() * 2.4, x = p.x + sin(a) * r, z = p.z + cos(a) * r; if (c.em(x, z) & 1 || abs(this.g.city.ground(x, z) - p.y) > 0.6) continue; const u = L[L.length - 1]; if (u && this.parede(u[0], u[1], x, z)) continue; L.push([x, z, k % 2 ? 1.6 + random() * 1.6 : 0, k % 2 ? a : undefined]); } if (L.length > 2 && this.parede(L[0][0], L[0][1], L[L.length - 1][0], L[L.length - 1][1])) return [...L, ...L.slice(1, -1).reverse()]; return L; }
  parede(x, z, X, Z) { const n = max(1, floor(hypot(X - x, Z - z))); for (let i = 1; i < n; i++) if (this.C.em(x + (X - x) * i / n, z + (Z - z) * i / n) & 1) return true; return false; }
  // O barulho de puxar a corda chama o guarda mais perto
  barulho(p) { if (!this.W) return; let o = null, m = 26; for (const w of this.W.L) { const d = hypot(w.e.pos.x - p.x, w.e.pos.z - p.z); if (d < m && !w.sai) { m = d; o = w; } } if (o && !o.vem) { o.vem = true; const Q = o.rota, a = atan2(o.e.pos.x - p.x, o.e.pos.z - p.z); this.W.chama(o, [[p.x + sin(a) * 2.2, p.z + cos(a) * 2.2, 1.5, a + PI]], { vel: m < 12 ? 1.9 : 2.6, fica: false }).then(() => { o.vem = false; if (Q && o.ger >= 0) o.rota = Q; }); } }
  recua(i) { if (!this.W) return; const p = this.P[i]; for (const w of this.W.L) if (w.ger === i || hypot(w.e.pos.x - p.x, w.e.pos.z - p.z) < SALVO) { const a = atan2(w.e.pos.x - p.x, w.e.pos.z - p.z); w.sai = this.g.time; w.ger = -1; w.rota = [[p.x + sin(a) * 26, p.z + cos(a) * 26, 30]]; w.i = 0; w.t = 0; w.vel = 3.4; w.uma = null; this.g.vida?.fala?.diz(w.e, ['A luz! Recua!', 'Aqui não dá. Bora!', 'Aka, acenderam isto!'][floor(random() * 3)], 2); } }
  foraGuardas() { if (!this.W) return; const L = this.W.L.map(w => w.e); this.W.fim(); this.W = null; for (const e of L) if (!e.gone) { e.keep = false; e.intocavel = false; this.g.peds.remove(e); } }

  // ---------- Quem caça ----------
  cacar(dt) { const g = this.g, A = g.n.m.apagao; if (A && !A.tocha && (this.tl = (this.tl || 0) + dt) > 4) { this.tl = 0; A.liga(true); } if (!this.gente.some(a => a.ev[1] === LIGA)) { if ((this.so = (this.so || 0) + dt) > 6) { this.so = 0; this.lado = LIGA; this.M.manda(); if (A?.tocha) A.liga(false); this.diz('Ficaste sem ninguém para caçar. Agora ligas tu os geradores.'); } } else this.so = 0; }

  // ---------- O fim da volta ----------
  cheia(dt) { const g = this.g; if (this.ganhou) { if (this.W) this.foraGuardas(); return; } this.ganhou = this.fechou = true; g.n.m.apagao?.volta(3); const eu = this.lado === LIGA; if (eu) { this.s = min(9999, this.s + 20); this.paga(1, 'A luz voltou à banda'); this.confete(g.player.pos, 60); g.audio.success?.(); } g.hud.big?.(eu ? 'Fez-se luz!' : 'Acenderam tudo', 'alto'); g.audio.voz?.('claque', this.q.x, this.q.y + 1.5, this.q.z); if (this.falta > 20) this.diz(`Próxima volta daqui a ${round(this.falta)} segundos.`); this.M.manda(); }
  fecha() { this.fechou = true; const g = this.g; if (this.lado === CACA) { this.s = min(9999, this.s + 20); this.paga(1, 'A banda ficou às escuras'); g.audio.success?.(); } else { g.audio.fail?.(); this.diz(`Faltaram ${N - this.acesos} geradores. Fica para a próxima volta.`); } this.M.manda(); }

  get estado() { return [this.pm ? this.lado || LIGA : 0, this.k < 0 ? 0 : this.k * 64 + this.mask, this.s, this.cap, this.por]; }
  get resta() { return this.pm && this.k >= 0 ? this.g.comum.agora + this.falta * 1000 : this.e.t1; }
  get curto() { return this.pm && this.k >= 0 ? `${this.acesos}/${N}` : ''; }
  sub(d) { if (!this.pm) return d > 60 ? this.M.fica(d) : 'Entra e escolhe-se o teu lado'; const n = this.acesos; if (n === N) return 'Tudo aceso! Espera pela próxima'; if (this.g.time < this.pena) return 'Volta a tentar'; return this.lado === CACA ? `Caça · ${n} de ${N} ligados` : `Geradores ligados: ${n} de ${N}`; }
  get anuncio() { return `Vai tudo às escuras. Uns ligam geradores, outros caçam-nos com lanternas. ${this.M.ir}`; }
  get txt() { return `O bairro fica às escuras. Metade liga os seis geradores e a outra metade caça-a com lanternas. Cada gerador acende a rua à volta, e na luz ninguém é apanhado. Se ficar tudo aceso ganha quem liga, ${fmtKz(this.e.kz)}; se não, ganha quem caça.`; }
  nota(s) { return `${s} ${s === 1 ? 'ponto' : 'pontos'}`; }
  tira() { this.morto = true; this.pm = false; this.g.eventoGoal?.(null); this.limpa(); if (this.g.comum.breu) this.dia(this.g.state !== 'play'); for (const k of ['liga', 'entra']) this.g.n.tira('geradores:' + k); }
}
