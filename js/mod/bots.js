// Os oito jogadores comandados pelo jogo, nas cidades abertas e nas salas partilhadas (nas privadas só entra quem tem o link). A agenda é a mesma para toda a gente (js/bots.js); aqui faz-se o caminho pelas
// ruas, conduz-se, anda-se a pé e responde-se a quem estiver por perto. O estado de cada um entra pela porta por onde entram os outros jogadores
// (Rede.recebe), e por isso têm corpo, carro, nome e ponto no mapa como toda a gente. Só o painel de quem gere diz quem são.
// Não se fazem passar por pessoas: não aceitam amizade, kumbu nem conversa escrita, não ganham prémios e não contam nos números.
import * as THREE from 'three';
import { FARRA, BOTS, ETAPA, caminhada, ficha, quemAnda, visita } from '../bots.js';
import { arranca, trava } from '../acontece/comboio.js';
import { acaso, cifra } from '../comum.js';
import { calhas, escreve } from '../perfil/aspecto.js';
import { faixa, naFaixa } from '../veiculos/circuito.js';
import { SPECS } from '../carbody.js';
import { Vehicle } from '../vehicle.js';
import { G } from '../physics.js';
import { vagar } from '../vagar.js';
import { clamp, wrapAngle } from '../util.js';
import { GESTOS } from './papo.js';
import { TEL } from '../versao.js';

const { abs, atan, atan2, cos, floor, hypot, max, min, round, sin, sqrt } = Math, VMAX = 12.5, PARTE = 2.6 /* s para entrar e pôr o cinto */, PASSO = 3.3, CAIDO = 4, DANCA = 32, TRAVA = 1, ACELERA = 64, NOVA_VISITA = 12000;
const FESTA_CARRO = { festao: [-327.4, 177.7], carnaval: [-327.4, 177.7], ano: [-327.4, 177.7] }, q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), CIMA = new THREE.Vector3(0, 1, 0), LADO = new THREE.Vector3(1, 0, 0), t1 = new THREE.Vector3();
const rodado = s => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// Os números dos veículos levam a matrícula lá dentro, como os de toda a gente (js/rede.js)
const nidDe = n => { const A = 'ABCDEFGHJKLMNPRSTUVXYZ', d = (k, m) => String(floor(acaso(n, k) * m)).padStart(2, '0'); return `MAR${d(1, 100)}${d(2, 100)}${A[floor(acaso(n, 3) * 22)]}${A[floor(acaso(n, 4) * 22)]}x${n.toString(36).slice(0, 5)}`; };

// O que respondem a cada frase pronta (a ordem é a de FRASES, em js/rede.js)
const RESPOSTA = [['Tudo fixe, e contigo?', 'Na boa, mô wi.', 'Sempre a bumbar.', 'Estou na paz.'], ['Bora!', 'Vai andando, já vou.', 'Agora não dá, tenho de ir ali.'], ['Estou aqui.', 'Anda lá, eu espero.'], ['Já vou aí.', 'Diz lá.', 'Que é que foi?'], ['Valeu, vou a pé.', 'Fica para a próxima.', 'Estou perto, obrigado na mesma.'], ['Aiué! Onde?', 'Bazei!', 'Não vi nada, não sei de nada.'], ['Valeu!', 'A tua também.', 'É a banda, wi.'], ['Sem maka.', 'Já passou.', 'Tá-se bem.']];
const caraDe = f => (c => typeof c === 'string' ? c : escreve(c))(calhas(rodado(f.p), { corpo: f.corpo }));

export class Bot {
  constructor(M, v) {
    this.M = M; this.g = M.g; this.v = v; this.f = ficha(v); this.av = caraDe(this.f); this.id = this.f.id; this.E = new Map(); this.modo = ''; this.x = this.z = this.y = 0; this.yaw = 0; this.sp = 0; this.u = 0; this.k = 0; this.lat = null; this.fala = null; this.caiT = this.foraT = 0; this.quedas = 0; this.vida = 100; this.t = 0; this.calado = 0; this.vistoT = 0;
  }
  // ---------- O caminho de cada etapa ----------
  // De onde o carro ficou, na etapa anterior, até ao sítio novo; e o que se faz lá a pé. Faz-se devagar, em js/vagar.js, uma vez só
  etapa(j) { let e = this.E.get(j); if (!e) { this.E.set(j, e = { j, pronta: false }); vagar.poe(() => this.prepara(e)); for (const k of this.E.keys()) if (k < j - 4) this.E.delete(k); } return e; }
  *prepara(e) {
    const g = this.g, R = g.traffic.roads, j = e.j, C = caminhada(this.v, this.f, j, g.comum.E, g.comum.sozinha, k => this.M.chamado(this.v, k)), a = C[j], u = C[j - 1]; let P = null;
    /* de quatro em quatro etapas pega noutro carro, à porta do sítio onde está: assim nunca é preciso saber mais do que quatro caminhos para trás */ const fresco = b => ({ x: b.cx ?? b.x, z: b.cz ?? b.z, yaw: b.yaw ?? 0, n: j });
    if (j % 4 && !(a.ja && a.jaE === j)) { const ant = this.E.get(j - 1) || {}; if (!this.E.has(j - 1)) this.E.set(j - 1, ant); if (!ant.pronta) { ant.j = j - 1; yield* this.prepara(ant); } P = ant.fim; } P ||= u?.e ? this.berma(u.e, 0) : fresco(u || a); e.a = a; e.ja = a.ja && a.jaE === j ? a.ja : 0; /* chamado a meio da etapa: aparece ao volante umas ruas ao lado, com outro carro, e é com esse que fica */ if (e.ja) { const E = R.nearestEdge(a.sx, a.sz), l = hypot(E.dx, E.dz) || 1, s = (a.x - E.x) * E.dx + (a.z - E.z) * E.dz < 0 ? -1 : 1, ux = E.dx / l * s, uz = E.dz / l * s, h = max(0, E.e.hw - 1.2); P = { x: E.x - uz * h, z: E.z + ux * h, yaw: atan2(ux, uz), n: j }; } e.carro = e.ja ? this.f.carro(j + 60) : j % 4 && this.E.get(j - 1)?.carro || this.f.carro(floor(j / 4)); e.nid = nidDe(e.carro.n); e.S = SPECS[e.carro.tipo]; e.de = P; e.ida = 0; e.fim = P;
    if (e.ja || (u && u !== a)) {
      const D = FESTA_CARRO[a.e?.k], q = D ? { x: D[0], z: D[1] } : a.e ? this.berma(a.e, 1) : { x: a.cx, z: a.cz }, L = [], junta = (x, z) => { const w = L[L.length - 1]; if (!w || hypot(w[0] - x, w[1] - z) > 0.8) L.push([x, z]); }, d = { x: sin(P.yaw), z: cos(P.yaw) }, A = R.nearestEdge(P.x + d.x * 6, P.z + d.z * 6), B = R.nearestEdge(q.x, q.z);
      if (A && B) {
        for (const c of R.route(A.x, A.z, B.x, B.z, d)) junta(c[0], c[1]); yield; const T = []; let resto = 0; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], l = hypot(bx - ax, bz - az); let s = resto; for (; s < l; s += 6) T.push([ax + (bx - ax) * s / l, az + (bz - az) * s / l]); resto = s - l; }
        if (T.length > 8) { /* o circuito fecha-se nas duas pontas: a volta fica para fora do que se percorre */ const [p0, p1] = T, ux = (p1[0] - p0[0]) / 6, uz = (p1[1] - p0[1]) / 6; const N = 3 + min(6, max(0, Math.ceil(-((P.x - p0[0]) * ux + (P.z - p0[1]) * uz) / 6))); T.unshift(...Array.from({ length: N }, (_, i) => [p0[0] - ux * (N - i) * 6, p0[1] - uz * (N - i) * 6])); const F = yield* faixa(g, [...T, ...T.slice(1, -1).reverse()], VMAX); let i0 = 2, d0 = 1e9; for (let i = 2; i < N + 3; i++) { const o = naFaixa(F, F.T[i]), l = hypot(o.x - P.x, o.z - P.z); if (l < d0) { d0 = l; i0 = i; } } const u0 = F.T[i0]; e.junta = clamp(d0 / 1.1, 4.4, 9); { const o = naFaixa(F, u0); e.desl = [P.x - o.x, P.z - o.z]; } let n = T.length - 4, p = null; /* o lugar no fim: à direita, encostado, e livre */ for (; n > 8; n--) { const o = naFaixa(F, F.T[n]), E = R.nearestEdge(o.x, o.z), hw = E?.e.hw || 4, l = max(0, hw - 1.2 - R.offset(E.e, 0)); p = { x: o.x - o.dz * l, z: o.z + o.dx * l, y: o.y, yaw: atan2(o.dx, o.dz), l }; const no = abs(o.dx * E.dx + o.dz * E.dz) < 0.97 * (hypot(E.dx, E.dz) || 1) || E.d > hw + 0.5 || [E.e.a, E.e.b].some(i => { const N = g.city.nodes[i]; return N.e.length > 2 && hypot(N.x - o.x, N.z - o.z) < 13; }); if (!no && !(g.city.parking || []).some(k => hypot(k[0] - p.x, k[2] - p.z) < 5.6)) break; } if (F.T[n] - u0 <= 225 && p) { e.F = F; e.u0 = u0; e.ida = F.T[n] - u0; e.fim = { ...p, n: P.n }; } }
      }
      if (!e.ida) { /* longe de mais ou sem rua: fica onde estava, a passear */ e.a = u || a; }
    }
    yield; e.pe = this.passeio(e, j); e.pronta = true;
  }
  // Junto à estrada mais perto de um acontecimento, a uns passos dele
  berma(o, k) { const R = this.g.traffic.roads, a = acaso(cifra(o.i || 'x'), 20 + this.v.i) * 6.28; let b = null; for (const r of [34, 26, 45, 18]) { b = R.nearestEdge(o.x + sin(a) * r, o.z + cos(a) * r); if (b && hypot(b.x - o.x, b.z - o.z) > 14) break; } const l = hypot(b.dx, b.dz) || 1, h = b.e.hw - 1.2; return k ? { x: b.x, z: b.z } : { x: b.x - b.dz / l * h, z: b.z + b.dx / l * h, yaw: atan2(b.dx, b.dz) }; }
  // O que faz a pé: uma lista de sítios com a hora a que lá chega e a que de lá sai (segundos da etapa)
  passeio(e, j) {
    const g = this.g, f = e.fim, S = e.S, r = rodado(this.v.s + j * 977), s = sin(f.yaw), c = cos(f.yaw), P = [], em = (l, a) => ({ x: f.x + c * l + s * a, z: f.z - s * l + c * a }), W = S.W / 2, L = S.L / 2, porta = em(W + 0.85, 0.2), atras = [em(W + 0.7, -L - 0.7), em(-W - 0.9, -L - 0.9)], ev = e.a.e; let t = e.ida ? PARTE + e.ida + 4.8 : 0;
    const vai = (q, pausa = 0, faz = '', olha = null) => { const u = P[P.length - 1]; if (u) t += hypot(q.x - u.x, q.z - u.z) / PASSO; P.push({ x: q.x, z: q.z, t0: t, t1: t += pausa, faz, olha }); }; e.sai = t; vai(porta); for (const q of atras) vai(q);
    const Z = g.peds?.z, v = Z?.volta?.(atras[1].x, atras[1].z, 14), fim = ETAPA / 1000 - 1.5 - (e.ja || 0), volta = q => (hypot(q.x - atras[1].x, q.z - atras[1].z) + 9) / PASSO + 1;
    /* sem passeio por perto: dá umas voltas curtas à roda do carro, com paragens */ const livre = (u, q) => { const l = hypot(q.x - u.x, q.z - u.z) || 1, y = g.city.ground(u.x, u.z) + 0.9, sx = (q.x - u.x) / l, sz = (q.z - u.z) / l; return ![-0.35, 0, 0.35].some(k => g.phys.cast(u.x + sz * k, y, u.z - sx * k, sx, (g.city.ground(q.x, q.z) + 0.9 - y) / l, sz, l, G.RAY_STATIC)); }, voltinha = () => { const c0 = P[P.length - 1]; for (let i = 0; i < 16; i++) { const a = r() * 6.28, l = 7 + r() * 17, q = g.city.acha(c0.x + sin(a) * l, c0.z + cos(a) * l, 0.6, 5, 0.5), u = P[P.length - 1], pausa = 8 + r() * 24; if (!q || hypot(q.x - u.x, q.z - u.z) < 3 || !livre(u, q) || !livre(q, c0) || t + hypot(q.x - u.x, q.z - u.z) / PASSO + pausa + volta(q) > fim) continue; vai(q, pausa, r() < 0.2 ? 'danca' : '', { x: q.x + (r() - 0.5) * 9, z: q.z + (r() - 0.5) * 9 }); } const u = P[P.length - 1]; t = u.t1 = max(u.t1, fim - volta(u)); };
    if (ev) { const N = ev.k === 'ano' || ev.k === 'festao' || ev.k === 'carnaval' ? { x: -355, z: 72 } : ev, a = acaso(this.f.p, 31) * 6.28, d = FARRA.has(ev.k) ? 5 + r() * 5 : 9 + r() * 5, q = g.city.acha(N.x + sin(a) * d, N.z + cos(a) * d, 0.6, 7, 0.5) || N; const u = P[P.length - 1], ate = fim - volta(q) - t - hypot(q.x - u.x, q.z - u.z) / PASSO; if (ate > 10) vai(q, ate, FARRA.has(ev.k) ? 'danca' : 'olha', N); }
    else if (v?.L || e.a.vem) { const L0 = v?.L; if (e.a.vem && e.ida) { /* veio ter com alguém: chega-se ao pé, diz qualquer coisa e fica por ali */ const q = g.city.acha(e.a.x, e.a.z, 0.6, 7, 0.5) || e.a, u = P[P.length - 1]; if (hypot(q.x - u.x, q.z - u.z) < 95) vai(q, 18, 'gesto', { x: e.a.x, z: e.a.z }); } if (!L0) voltinha(); else { let q = null; for (let i = 0; i < 14; i++) { const k = (r() - 0.5) * 2 * (14 + 40 * r()), w = Z.ponto(L0, v.s + k, {}), off = (r() - 0.5) * 0.7, n = { x: w.x + w.dz * off, z: w.z - w.dx * off }, pausa = 7 + r() * 26, u = P[P.length - 1]; if (t + hypot(n.x - u.x, n.z - u.z) / PASSO + pausa + volta(n) > fim) continue; q = n; const m = r(); vai(n, pausa, m < 0.22 ? 'danca' : m < 0.36 ? 'gesto' : '', { x: n.x + (r() - 0.5) * 9 + w.dz * 6, z: n.z + (r() - 0.5) * 9 - w.dx * 6 }); } if (!q) vai(atras[1], max(0, fim - t - 5)); else { const u = P[P.length - 1]; u.t1 = max(u.t1, fim - volta(u)); t = u.t1; } } }
    else voltinha();
    for (const q of [...atras].reverse()) vai(q); vai(porta, 999); return P;
  }
  // ---------- Onde devia estar, e onde está ----------
  perto() { const c = this.g.camera.position; return hypot(this.x - c.x, this.z - c.z); }
  passo(dt, T) {
    const g = this.g, s = (T - this.v.t0) / 1000, j = floor(s * 1000 / ETAPA), t0 = s - j * ETAPA / 1000, e = this.etapa(j); if (t0 > ETAPA / 1000 - 40) this.etapa(j + 1); if (!e.pronta) return !!this.modo; const D = this.perto(), t = t0 - (e.ja || 0);
    if (this.caiT) { if (g.time < this.caiT) { this.sp = 0; return true; } this.caiT = 0; this.vida = 100; }
    const quer = e.ida && t < e.sai - 0.4, novo = !this.modo || this.j !== j;
    if (!this.modo) { this.j = j; if (quer) { this.modo = 'roda'; this.u = trava(arranca(t - PARTE), e.ida); this.volante(e, dt, t, 1e9); } else { this.modo = 'pe'; const q = this.alvo(e, t); this.x = q.x; this.z = q.z; this.y = g.city.ground(q.x, q.z); this.yaw = q.yaw ?? 0; } return true; }
    if (novo) { this.j = j; this.k = 0; this.lx = undefined; this.u = 0; if (this.modo === 'roda' && !quer) this.modo = 'pe'; }
    if (quer && !this.apeado && this.modo === 'pe') { const q = e.pePorta ||= this.porta(e), d = hypot(q.x - this.x, q.z - this.z); if (d < 1.3 || D > 340) { if (this.semCarro(e, D)) { this.sai(20); return true; } this.modo = 'roda'; this.u = 0; this.lx = undefined; this.tE = g.time; } else { this.anda(dt, q, d > 12 ? 6.4 : PASSO + 0.6, D); return true; } }
    if (this.modo === 'pe') this.carroParado(e, t, D);
    if (this.modo === 'roda') { this.volante(e, dt, t, D); if (!quer && this.u >= e.ida - 0.08) { this.modo = 'pe'; const q = this.porta(e, e.fim); this.x = q.x; this.z = q.z; this.y = g.city.ground(q.x, q.z); this.yaw = e.fim.yaw + 1.4; this.sp = 0; } return true; }
    if (this.fogeT > g.time) { const J = g.player.pos, l = hypot(this.x - J.x, this.z - J.z) || 1; this.junto = null; this.anda(dt, { x: this.x + (this.x - J.x) / l * 8, z: this.z + (this.z - J.z) / l * 8 }, 6.8, D); return true; }
    if (this.vemT > g.time) { /* viu alguém parado ali perto: vai cumprimentar */ const J = g.player.pos, l = hypot(J.x - this.x, J.z - this.z); if (l > 46 || g.player.car || J.y > 200) this.vemT = 0; else { this.anda(dt, l > 2.6 ? { x: J.x + (this.x - J.x) / l * 2.1, z: J.z + (this.z - J.z) / l * 2.1 } : { x: this.x, z: this.z }, l > 12 ? 5.4 : PASSO + 0.4, D); return true; } }
    const q = this.alvo(e, t), d = hypot(q.x - this.x, q.z - this.z); this.anda(dt, q, d > 9 ? 6.6 : d > 3 ? 4.6 : PASSO, D); return true;
  }
  porta(e, f = e.de) { const s = sin(f.yaw), c = cos(f.yaw), l = e.S.W / 2 + 0.85; return { x: f.x + c * l + s * 0.2, z: f.z - s * l + c * 0.2 }; }
  alvo(e, t) { const P = e.pe; let i = 0; while (i < P.length - 1 && t > P[i].t1) i++; const q = P[i], u = P[i - 1]; if (t >= q.t0 || !u) return { x: q.x, z: q.z, faz: q.faz, olha: q.olha }; const k = clamp((t - u.t1) / max(0.01, q.t0 - u.t1), 0, 1); return { x: u.x + (q.x - u.x) * k, z: u.z + (q.z - u.z) * k }; }
  // O carro dele fica mesmo parado à porta: quem chega depois também o vê, e pode levá-lo
  carroParado(e, t, D) {
    const g = this.g; if (D > 190) { e.tinha = false; return; } if (e.tinha || D > 150 || this.apeado || this.caiT || !e.S) return; const f = e.ida && t < e.sai ? e.de : e.fim; e.tinha = true; for (const v of g.vehicles) if (v.nid === e.nid && !v.removed) return;
    if (g.city.acha && [...g.vehicles].some(v => !v.removed && abs(v.pos.x - f.x) < 2.6 && abs(v.pos.z - f.z) < 2.6)) return; const m = /^(MAR)(\d\d)(\d\d)([A-Z]{2})x/.exec(e.nid), v = new Vehicle(g, e.carro.tipo, e.carro.cor, new THREE.Vector3(f.x, g.city.ground(f.x, f.z) + 0.12, f.z), f.yaw, { matricula: m ? `${m[1]}-${m[2]}-${m[3]}-${m[4]}` : undefined, dirt: 0.2, rosto: 0 }); v.nid = e.nid; v.abandoned = true; v.ctl.hand = 1;
  }
  // O carro que deixou à porta já lá não está: alguém o levou
  semCarro(e, D) { const g = this.g, m = g.player.car; if (m?.nid === e.nid) return true; if (D > 90) return false; for (const v of g.vehicles) if (v.nid === e.nid && !v.removed) return hypot(v.pos.x - e.de.x, v.pos.z - e.de.z) > 6 || !!v.remoto || v.dead; return !!e.tinha; }

  // ---------- Ao volante ----------
  // u: a quantos segundos do caminho vai. Persegue a hora da agenda, mas espera por quem estiver à frente
  volante(e, dt, t, D) {
    const g = this.g, F = e.F, certo = trava(arranca(t - PARTE), e.ida), atraso = certo - this.u, o = this.o ||= {}; naFaixa(F, this.u + e.u0, o); let k = atraso > 0.05 ? min(1.35, 1 + atraso * 0.15) : atraso < -0.4 ? 0.6 : 1;
    if (D > 260) { this.u = certo; k = 1; } else { const dE = g.time - (this.tE ?? -99) - 1.6; if (dE < 0) k = 0; else if (this.u < 6) k = min(k, 1, max(0.12, dE / 3.8)); k = min(k, (e.ida - this.u) / 2.4 + 0.14); if (this.preso > 12) { this.fura = g.time + 5; this.preso = 0; } if (!(this.fura > g.time)) k *= this.livre(e, o); this.preso = k < 0.05 && this.u > 0.2 ? (this.preso || 0) + dt : max(0, (this.preso || 0) - dt * 2); this.k += clamp(k - this.k, -dt * (k < 0.05 ? 1.3 : 0.8), dt * 0.42); this.u = min(this.u + dt * this.k, max(this.u, min(e.ida, certo + 0.2))); }
    naFaixa(F, this.u + e.u0, o); const a = naFaixa(F, this.u + e.u0 + 0.7, this.o2 ||= {}), vv = this.u >= e.ida ? 0 : o.v * this.k * (this.u < 3 && certo < 3 ? clamp(arranca(t - PARTE) ? min(1, (t - PARTE) / 3) : 0, 0, 1) : 1);
    /* à saída vem da berma para a faixa, e à chegada volta para ela */ const P = e.de, Q = e.fim, m = clamp(this.u / (e.junta || 4.4), 0, 1), n = clamp((e.ida - this.u) / 3.4, 0, 1), s1 = m * m * (3 - 2 * m), s2 = n * n * (3 - 2 * n); let x = o.x, z = o.z, y = o.y, w = atan2(o.dx, o.dz); if (s1 < 1) { x += e.desl[0] * (1 - s1); z += e.desl[1] * (1 - s1); y = g.city.ground(x, z); w = P.yaw + wrapAngle(w - P.yaw) * s1; } if (s2 < 1) { const l = Q.l * (1 - s2); x -= o.dz * l; z += o.dx * l; w -= (1 - s2) * s2 * 0.9 * 0.6; }
    const vx = dt > 0 && this.modo === 'roda' && this.lx !== undefined && D < 1e8 ? clamp((x - this.lx) / dt, -20, 20) : o.dx * vv, vz = dt > 0 && this.lx !== undefined && D < 1e8 ? clamp((z - this.lz) / dt, -20, 20) : o.dz * vv; this.x = this.lx = x; this.z = this.lz = z; this.y = y; this.yaw = w; this.vx = D > 260 ? o.dx * vv : vx; this.vz = D > 260 ? o.dz * vv : vz; this.sobe = o.sobe; this.sp = hypot(this.vx, this.vz); this.vira = clamp(atan2(o.dz * a.dx - o.dx * a.dz, o.dx * a.dx + o.dz * a.dz) * 1.1, -0.5, 0.5); this.carro = e; e.tinha = D < 200;
  }
  // Quanto pode andar: 1 com a rua livre, 0 com alguém em cima
  livre(e, o) {
    const g = this.g, L = e.S.L / 2, W = e.S.W / 2, v = o.v * this.k, ate = L + 3 + v * 0.7 + v * v / 9, X = this.x, Z = this.z; let q = 1; const vê = (x, z, y, l, w, sp) => { const dx = x - X, dz = z - Z, a = dx * o.dx + dz * o.dz; if (a < 0.5 || a > ate + l || abs(y - this.y) > 2.6 || abs(dx * o.dz - dz * o.dx) > W + w + 0.25) return; const folga = a - L - l - 1.6, vt = max(0, sp) + sqrt(max(0, 7 * folga)); q = min(q, folga <= 0 ? 0 : clamp(vt / max(2, o.v), 0, 1)); };
    for (const c of g.vehicles) { if (c.removed || c.nid === e.nid || abs(c.pos.x - X) > 40 || abs(c.pos.z - Z) > 40) continue; const k = abs(c.fwd.x * o.dx + c.fwd.z * o.dz); vê(c.pos.x, c.pos.z, c.pos.y, (c.S.L * k + c.S.W * (1 - k)) / 2, (c.S.W * k + c.S.L * (1 - k)) / 2, (c.vel?.x || 0) * o.dx + (c.vel?.z || 0) * o.dz); }
    for (const c of g.traffic.fluxo?.L || []) { if (abs(c.p.x - X) > 40 || abs(c.p.z - Z) > 40) continue; const k = abs(c.hx * o.dx + c.hz * o.dz); vê(c.p.x, c.p.z, c.p.y, (c.S.L * k + c.S.W * (1 - k)) / 2, (c.S.W * k + c.S.L * (1 - k)) / 2, c.sp * (c.hx * o.dx + c.hz * o.dz)); }
    const J = g.player; if (!J.car && J.pos.y < 200) vê(J.pos.x, J.pos.z, J.pos.y, 0.3, 0.45, 0); for (const p of g.peds?.list || []) if (abs(p.pos.x - X) < 30 && abs(p.pos.z - Z) < 30) vê(p.pos.x, p.pos.z, p.pos.y, 0.3, 0.35, 0); return q;
  }

  // ---------- A pé ----------
  anda(dt, q, vel, D) {
    const g = this.g, dx = q.x - this.x, dz = q.z - this.z, d = hypot(dx, dz); if (D > 300) { this.x = q.x; this.z = q.z; this.y = g.city.ground(q.x, q.z); this.sp = d > 0.05 ? PASSO : 0; if (d > 0.05) this.yaw = atan2(dx, dz); this.faz = q.faz; return; }
    const J = this.junto; if (J && d < 7) { /* alguém parou ao pé dele: vira-se para essa pessoa */ this.sp += clamp(0 - this.sp, -dt * 9, dt * 9); this.yaw += wrapAngle(atan2(J.x - this.x, J.z - this.z) - this.yaw) * min(1, dt * 5); this.faz = ''; return; }
    if (d < 0.35 + (this.sp < 0.3 ? 0.5 : 0)) { this.sp = max(0, this.sp - dt * 12); this.faz = q.faz; if (q.olha) this.yaw += wrapAngle(atan2(q.olha.x - this.x, q.olha.z - this.z) - this.yaw) * min(1, dt * 4); this.presoP = 0; return; }
    this.faz = ''; let a = atan2(dx, dz); if (D < 140 && (this.tR = (this.tR || 0) - dt) <= 0) { this.tR = 0.14; this.desvia = this.rumo(a, min(d, 1.5)); } if (D < 140 && this.desvia !== undefined) a += this.desvia; this.sp += clamp(min(vel, d * 3) - this.sp, -dt * 12, dt * 9); this.yaw += wrapAngle(a - this.yaw) * min(1, dt * 9); const x0 = this.x, z0 = this.z, p = this.desvia === null ? 0 : this.sp * dt; if (this.desvia !== null) { this.x += sin(a) * p; this.z += cos(a) * p; } else this.sp = 0; this.y += (g.city.ground(this.x, this.z) - this.y) * min(1, dt * 12);
    this.presoP = hypot(this.x - x0, this.z - z0) < p * 0.3 + 1e-4 || (this.desvia && d > 1) ? (this.presoP || 0) + dt : max(0, (this.presoP || 0) - dt); if (this.presoP > 9) { this.desvia = 0; this.tR = 1.6; if (this.presoP > 11) this.presoP = 0; }
  }
  // O rumo livre mais perto do que se quer, em raios curtos à altura da cintura; null se não houver nenhum
  rumo(a, d) { const g = this.g, y = this.y + 0.75; for (const k of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) { const s = sin(a + k), c = cos(a + k); let b = !!g.phys.cast(this.x, y, this.z, s, 0, c, max(0.8, d), G.RAY_STATIC); if (!b) for (const v of g.vehicles) { if (abs(v.pos.x - this.x) > 7 || abs(v.pos.z - this.z) > 7 || abs(v.pos.y - this.y) > 2.4) continue; const l = v.local(t1.set(this.x + s * 0.7, this.y + 0.6, this.z + c * 0.7), t1); if (abs(l.x) < v.S.W / 2 + 0.28 && abs(l.z) < v.S.L / 2 + 0.28) { b = true; break; } } if (!b) return k; } return null; }

  // ---------- O que lhe acontece ----------
  cai(seg = 4.6) { if (this.caiT > this.g.time) return; this.caiT = this.g.time + seg; this.quedas++; this.sp = 0; this.junto = null; if (this.quedas > 2) this.sai(seg + 6); }
  // Vai-se embora: volta a entrar uns minutos depois
  sai(seg) { this.foraT ||= this.g.time + seg; }
  diz(i) { this.fala = [i, (this.fala?.[1] || 0) + 1]; this.t = 0; }
  // Responde por palavras suas: só se lê aqui, ao pé dele
  responde(txt) { const a = this.g.rede.amigos.get(this.id); if (a) this.g.vida.fala.diz(a, txt, 3.2, 2.3, 'jog'); }

  // ---------- O que os outros vêem ----------
  estado(T) {
    const f = this.f, r2 = x => round(x * 100) / 100, r3 = x => round(x * 1000) / 1000, e = this.carro, roda = this.modo === 'roda'; let c = null, fl = 0, y = this.y; if (roda) { q1.setFromAxisAngle(CIMA, this.yaw).multiply(q2.setFromAxisAngle(LADO, -atan(this.sobe || 0))); y += 0.03; const k = this.sp > (this.spA ?? 0) + 0.02; c = [e.carro.tipo, e.carro.cor, e.nid, r3(q1.x), r3(q1.y), r3(q1.z), r3(q1.w), r2(this.vx), r2((this.sobe || 0) * this.sp), r2(this.vz), r3(this.vira || 0), (this.sp < (this.spA ?? 0) - 0.12 || this.sp < 0.2 ? TRAVA : 0) | (k ? ACELERA : 0), round(900 + this.sp * 165), 100, 0, 0]; this.spA = this.sp; }
    else { if (this.caiT > this.g.time) fl |= CAIDO; else if (this.faz === 'danca' && this.sp < 0.3) fl |= DANCA; }
    return { n: f.nome, l: this.av[1] === '1' ? 'kiala' : 'p0', r: this.av.charCodeAt(23) % 6, v: this.av, q: this.v.t0, t: round(performance.now()), p: [r3(this.x), r3(y), r3(this.z), r2(wrapAngle(this.yaw))], s: r2(this.sp), a: fl, c, b: null, f: this.fala, m: [f.banda, '', 0, this.faz === 'danca' && !roda ? 6 : 0, '', 0, f.nivel, f.kz, f.dias], h: null, k: null, w: null, x: { fa: [1, round(this.vida / 5) * 5, 0] } };
  }
}

export default class Bots {
  constructor(g) {
    this.g = g; this.L = []; this.t = 0; this.fora = new Map(); this.cd = new Map(); this.V = new Map(); this.meus = []; this.soT = 0; this.vemEm = 25; this.olaT = 0; const n = g.n;
    /* o que aconteceu a um deles à frente de alguém chega a quem está na mesma cidade: [lugar, visita, 1 caiu | 2 vai-se embora, segundos] */ n.recebeDe('bt', (a, x) => { if (a.bot || !Array.isArray(x)) return; const b = this.L[x[0] | 0], T = g.comum.seg; if (!b || b.v.k % 1000 !== x[1] || abs(T - x[3]) > 40) return; if (x[2] === 1) b.cai(); else b.sai(1); });
    /* quem anda sozinho pede uma visita: [lugar, visita, etapa, x, z], as três últimas. Todos os jogos marcam a mesma */ n.recebeDe('bv', (a, x) => { if (a.bot || !Array.isArray(x) || x.length > 15) return; for (let i = 0; i + 4 < x.length; i += 5) this.marca(x.slice(i, i + 5), a.id); });
    /* o mesmo, mas para já: [lugar, visita, etapa, x, z, segundo da etapa em que arranca, de onde vem] */ n.recebeDe('bj', (a, x) => { if (!a.bot && Array.isArray(x) && x.length === 8) this.marcaJa(x, a.id); });
  }
  get on() { const R = this.g.rede; return !!(R?.on && (R.ponte?.cidade || R.ponte?.aberta) && R.estadoT !== 'dorme' && this.g.state === 'play'); }
  // ---------- Visitas ----------
  // A cidade é grande e quem chega pode andar muito tempo sem ver ninguém: quem está sozinho chama, sem dar por isso, o que andar mais perto
  chave1(i, k, j) { return `${i}:${k}:${j}`; }
  chamado(v, j) { return this.V.get(this.chave1(v.i, v.k % 1000, j)) || null; }
  marca(q, de) {
    const [i, k, j, x, z] = q, M = this.g.city.limites; if (q.some(s => !Number.isFinite(s)) || !(i >= 0 && i < BOTS) || j < 1 || j > 40 || x < M[0] || x > M[2] || z < M[1] || z > M[3]) return false; const c = this.chave1(i, k, j), h = this.V.get(c); if (h && h.de <= de) return h.de === de; const b = this.L[i]; if (b && b.v.k % 1000 === k && b.j !== undefined && j <= b.j) { if (b.E.has(j)) return false; }
    const E = this.g.traffic.roads?.nearestEdge(x, z); if (!E || E.d > 90) return false; if (this.V.size > 60) this.V.delete(this.V.keys().next().value); this.V.set(c, { nome: '', x, z, cx: E.x, cz: E.z, vem: true, de }); if (b && b.v.k % 1000 === k) for (const n of [...b.E.keys()]) if (n >= j) b.E.delete(n); return true;
  }
  marcaJa(q, de) {
    const [i, k, j, x, z, ja, sx, sz] = q, M = this.g.city.limites, R = this.g.traffic.roads, fora = (x, z) => x < M[0] || x > M[2] || z < M[1] || z > M[3]; if (q.some(s => !Number.isFinite(s)) || !(i >= 0 && i < BOTS) || j < 1 || j > 40 || ja < 1 || ja > 200 || fora(x, z) || fora(sx, sz) || hypot(sx - x, sz - z) > 420) return false; const c = this.chave1(i, k, j), h = this.V.get(c); if (h && h.de <= de) return h.de === de; const E = R?.nearestEdge(x, z), A = R?.nearestEdge(sx, sz); if (!E || E.d > 90 || !A || A.d > 60) return false;
    if (this.V.size > 60) this.V.delete(this.V.keys().next().value); this.V.set(c, { nome: '', x, z, cx: E.x, cz: E.z, vem: true, de, ja, jaE: j, sx: A.x, sz: A.z }); const b = this.L[i]; if (b && b.v.k % 1000 === k) { for (const n of [...b.E.keys()]) if (n >= j) b.E.delete(n); if (b.j === undefined || b.j <= j) { b.modo = ''; b.j = undefined; b.apeado = false; b.caiT = b.vemT = b.fogeT = 0; b.junto = null; b.ola = 0; b.lx = undefined; } } return true;
  }
  // Logo à chegada a uma cidade com pouca gente à vista: um deles, que ande longe de todos, vem de umas ruas ao lado e em meio minuto está cá
  ja() {
    const g = this.g, J = g.player.pos, R = g.traffic.roads, T = g.comum.agora, G = g.rede.gente().filter(a => a.e && a.pos.y < 200), longe = (x, z, r) => hypot(x - J.x, z - J.z) > r && !G.some(a => hypot(a.pos.x - x, a.pos.z - z) < r); let m = null;
    for (const b of this.L) { if (!b || b.j === undefined || !b.modo || b.foraT || b.caiT > g.time) continue; const s = (T - b.v.t0) / 1000, j = floor(s * 1000 / ETAPA), t = s - j * ETAPA / 1000, resta = ETAPA / 1000 - t; if (j < 1 || resta < 125 || b.v.t1 - T < resta * 1000 || this.chamado(b.v, j) || b.E.get(j)?.a?.e || !longe(b.x, b.z, 260)) continue; if (!m || resta > m.resta) m = { b, j, t, resta }; } if (!m) return false;
    const B = R.nearestEdge(J.x, J.z); if (!B || B.d > 60) return false; let q = null; for (let i = 0, a0 = Math.random() * 6.28; i < 12 && !q; i++) { const a = a0 + i * 2.4, r = 150 + (i % 4) * 28, E = R.nearestEdge(J.x + sin(a) * r, J.z + cos(a) * r); if (!E || E.d > 45 || E.e.hw < 3 || abs(E.y - B.y) > 14 || !longe(E.x, E.z, 115) || (i < 8 && g.traffic.visible(E.x, E.y, E.z))) continue; const l = hypot(E.dx, E.dz) || 1, k = (J.x - E.x) * E.dx + (J.z - E.z) * E.dz < 0 ? -1 : 1, L = R.route(E.x, E.z, B.x, B.z, { x: E.dx / l * k, z: E.dz / l * k }); let c = 0; for (let i = 1; i < L.length; i++) c += hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (c > 110 && c < 430) q = E; } if (!q) return false;
    const x = [m.b.v.i, m.b.v.k % 1000, m.j, round(J.x), round(J.z), round(m.t + 4), round(q.x), round(q.z)]; if (!this.marcaJa(x, g.rede.eu || '')) return false; g.n.poe('bj', x); this.ultimo = m; return true;
  }
  chama(dt) {
    const g = this.g, J = g.player, R = g.rede; if ((this.tc = (this.tc || 0) - dt) > 0) return; this.tc = 1; if (J.pos.y > 200 || g.n.dentro || g.cut || g.dying || g.missions.run || g.n.act || g.police.level) return; let d = 1e9, ha = 0; for (const a of R.amigos.values()) if (a.e && a.pos.y < 200) { const l = hypot(a.pos.x - J.pos.x, a.pos.z - J.pos.z); d = min(d, l); if (l < 210) ha++; } /* a pé e parado por ali, vêm dois; nos telemóveis, um */ this.jaT = (this.jaT ?? 4) - 1; if (ha < (TEL ? 1 : 2) && this.jaT <= 0 && !J.car) { this.jaT = 6; if (this.ja()) { this.jaT = ha ? 150 : 55; this.soT = 0; return; } } if (d < 210) { this.soT = 0; return; } if (++this.soT < this.vemEm) return;
    const T = g.comum.agora; let m = null; for (const b of this.L) { if (!b || b.j === undefined || b.foraT || b.caiT > g.time) continue; const j = floor((T - b.v.t0) / ETAPA) + 1, falta = (b.v.t0 + j * ETAPA - T) / 1000, l = hypot(b.x - J.pos.x, b.z - J.pos.z); if (l > 1450 || falta < 6 || b.v.t1 - T < (falta + 200) * 1000 || this.chamado(b.v, j)) continue; const s = falta + l / 9; if (!m || s < m.s) m = { s, b, j }; }
    if (!m) { this.soT = this.vemEm - 20; return; } const q = [m.b.v.i, m.b.v.k % 1000, m.j, round(J.pos.x), round(J.pos.z)]; this.soT = 0; this.vemEm = 60; if (this.marca(q, R.eu || '')) { this.meus = [...this.meus, ...q].slice(-15); g.n.poe('bv', this.meus); this.ultimo = m; }
  }
  // Uma frase pronta (V) dita ao pé de um deles tem resposta; e um gesto também
  ouve(i) { const b = this.aoPe(16), g = this.g; if (!b || !RESPOSTA[i]) return; const L = RESPOSTA[i], t = L[floor(Math.random() * L.length)]; b.calado = g.time + 40; b.ola = 1; if (i === 3) b.vemT = g.time + 14; if (i === 2) b.vemT = g.time + 8; if (b.sp < 2) b.junto = { x: g.player.pos.x, z: g.player.pos.z }; g.n.daqui(0.7 + Math.random() * 0.8, () => { b.responde(t); if (i === 5) b.fogeT = g.time + 6; }); }
  gesto(i) { const b = this.aoPe(14), g = this.g, a = b && g.rede.amigos.get(b.id), q = GESTOS[i === 4 ? 4 : i === 5 ? 0 : i]; if (!a || !q) return; b.ola = 1; b.vemT = g.time + 5; g.n.daqui(0.6 + Math.random() * 0.6, () => { if (b.sp < 1.5) a.gesto = { k: q[2], fim: g.time + q[3], w: 0 }; }); }
  aoPe(r) { const J = this.g.player.pos; let m = null, d = r; for (const b of this.L) { if (!b || b.modo !== 'pe' || b.caiT > this.g.time) continue; const l = hypot(b.x - J.x, b.z - J.z); if (l < d) { d = l; m = b; } } return m; }
  // Para o menu: quem anda na rua daquela cidade a esta hora
  naRua(sala) { const C = this.g.comum; return quemAnda(sala, C.agora, this.quantos, C.E, C.sozinha).filter(b => !b.volta).map(b => { const v = visita(sala, b.i, C.agora); return { nome: b.nome, av: v ? caraDe(ficha(v)) : null }; }); }
  // Quantos há: quem gere o jogo pode pôr menos, ou nenhum
  get quantos() { const r = this.g.comum?.regra('bots'); return r === null || r === undefined ? BOTS : r; }
  conta(b, tipo) { this.g.n.poe('bt', [b.v.i, b.v.k % 1000, tipo, round(this.g.comum.seg)]); }
  tira(i) { const b = this.L[i]; if (!b) return; this.L[i] = null; this.g.rede.sai(b.id); }
  update(dt) {
    const g = this.g, R = g.rede; if (!this.on) { this.jaT = 4; if (this.L.length) { for (let i = 0; i < BOTS; i++) this.tira(i); this.L.length = 0; } return; } if (g.time - (R.chegou || 0) < 1.5 || !g.peds?.z || !g.traffic?.roads) return;
    const T = g.comum.agora, S = R.ponte.sala, n = this.quantos; this.chama(dt);
    for (let i = 0; i < BOTS; i++) {
      let b = this.L[i]; const v = i < n ? visita(S, i, T) : null; if (b && (!v || v.s !== b.v.s)) { this.tira(i); b = null; } if (!v || (this.fora.get(v.s) || 0) > T || R.fora.has(b?.id)) { if (b) this.tira(i); continue; }
      if (!b) b = this.L[i] = new Bot(this, v); if (b.foraT && g.time > b.foraT) { this.conta(b, 2); this.fora.set(v.s, (floor((T - v.t0) / ETAPA) + 2) * ETAPA + v.t0); this.tira(i); continue; }
      if (!b.passo(dt, T)) continue; this.repara(b, dt); b.t -= dt; if (b.t > 0) continue; const D = b.perto(); b.t = D < 60 ? 0.066 : D < 240 ? 0.1 : D < 420 ? 0.25 : 1; R.recebe(b.id, b.estado(T), b);
    }
  }
  // Quem está ao pé, e o que lhe bate
  repara(b, dt) {
    const g = this.g, J = g.player; if ((b.tr = (b.tr || 0) - dt) > 0) return; b.tr = 0.2; const a = g.rede.amigos.get(b.id), D = b.perto(); b.junto = null; if (D > 60 || !a || b.modo !== 'pe' || b.caiT > g.time) { return; }
    for (const v of g.vehicles) { if (v.removed || !(v.speed > 3.5) || abs(v.pos.x - b.x) > 5 || abs(v.pos.z - b.z) > 5) continue; const l = v.local(t1.set(b.x, b.y + 0.8, b.z), t1); if (abs(l.x) < v.S.W / 2 + 0.3 && abs(l.z) < v.S.L / 2 + 0.5 && abs(l.y) < 2) { a.vel.copy(v.vel).multiplyScalar(0.6); b.cai(5.5); this.conta(b, 1); return; } }
    const d = hypot(J.pos.x - b.x, J.pos.z - b.z), vivo = !J.car && J.pos.y < 200 && !g.dying && !g.cut; if (vivo && d > 5 && d < 38 && !b.ola && !b.junto && g.time > this.olaT && J.speed < 0.6 && !g.police.level && !g.n.act && !g.n.falando && !g.missions.run && !g.input.aim && !(b.fogeT > g.time) && !g.phys.cast(b.x, b.y + 1.5, b.z, (J.pos.x - b.x) / d, 0, (J.pos.z - b.z) / d, d - 0.5, G.RAY_STATIC)) { b.vemT = g.time + 13; this.olaT = g.time + 110 + Math.random() * 90; } if (!vivo || d > 9) { b.ola = d > 25 ? 0 : b.ola; return; } if (d < 3.4 && J.speed < 1.2 && b.sp < 5.6) b.junto = { x: J.pos.x, z: J.pos.z };
    if (d < 6 && !b.ola && g.time > (b.calado || 0) && !(a.lutaT > g.time)) { b.ola = 1; b.calado = g.time + 45 + Math.random() * 50; const q = GESTOS[Math.random() < 0.8 ? 0 : 2]; if (b.sp < 1.5 || b.junto) a.gesto = { k: q[2], fim: g.time + q[3], w: 0 }; if (Math.random() < 0.55) b.diz(Math.random() < 0.7 ? 0 : 6); }
  }
  de(a) { return a?.bot ? this.L.find(b => b?.id === a.id) || null : null; }
  // Levou um murro, um tiro ou uma pancada. Não perde nem dá nada a ninguém: cai, levanta-se, e à terceira vai-se embora
  dano(a, v, derruba = 0) { const b = this.de(a), g = this.g; if (!b || b.caiT > g.time) return false; b.vida = max(0, b.vida - v); b.calado = g.time + 40; if (b.modo === 'pe' && b.sp < 0.3) b.yaw = atan2(g.player.pos.x - b.x, g.player.pos.z - b.z); if (b.modo === 'roda') { if (b.vida <= 0) { b.vida = 100; b.sai(3); } return true; } const ko = b.vida <= 0; b.fogeT = g.time + (ko || derruba > 0.75 ? 13 : 6); if (ko || derruba > 0.75) { if (ko) b.vida = 100; b.cai(ko ? 6 : 4.4); this.conta(b, 1); } return true; }
  // Alguém o puxa para fora do carro: num segundo e pouco ou foge, ou vem cá para fora e perde o carro
  puxado(a, s, T) { const g = this.g, b = this.de(a), eu = g.rede.eu; if (!b) return; g.n.daqui(1.25, () => { const v = a.v; if (this.de(a) !== b || !v || v.removed || b.modo !== 'roda' || b.sp > 2.4) { T.chega(a, eu, 3, 1); return; } T.chega(a, eu, 2, s); const S = v.S; v.world(t1.set((s || 1) * (S.W / 2 + 1.7), 0, 0.2), t1); b.modo = 'pe'; b.apeado = true; b.x = t1.x; b.z = t1.z; b.y = g.city.ground(t1.x, t1.z); b.cai(3.4); b.t = 0; b.sai(16); g.rede.recebe(b.id, b.estado(), b); }); }
  // Não faz amizades: ao fim de uns segundos diz que não
  pedido(a) { this.g.n.daqui(6 + Math.random() * 4, () => { if (this.g.rede.amigos.has(a.id)) this.g.hud.toast(`${a.nome} não aceitou o pedido`); }); }
}
