// Cenas de rua: o engraxador, as tranças, o dominó, o fogareiro ao fim do dia… Escolhem-se os lugares uma vez, ao começar,
// a partir das fachadas livres da cidade (qualquer que ela seja); só existem de verdade à volta do jogador e às horas certas.
// O que cada cena tem está em oficios.js; aqui trata-se de abrir, manter, assustar, partir e fechar.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { Perto, rng, clamp } from '../util.js';
import { G as FG, R as RA } from '../physics.js';
import { SEA, U } from '../materials.js';
import { sitio } from '../city.js';
import { tipoZona } from './quem.js';
import { TIPOS, aberta } from './oficios.js';
import { Vizinhos } from '../vizinhos.js';
import { vagar } from '../vagar.js';
const { sin, cos, hypot, atan2, abs, min, max, PI } = Math, rnd = (a, b) => a + (b - a) * Math.random(), V = (x, y, z) => new THREE.Vector3(x, y, z);
const LIM = { movel: 9, baixa: 17, media: 26, alta: 42, ultra: 60 }, CHAO = ((4 << 16) | 8) >>> 0; // colisão só com quem anda a pé: os carros passam por cima e partem

export class Cenas {
  constructor(G) {
    const g = this.g = G.g; this.G = G; this.vivas = []; this.geos = {}; this.t = 0.1; this.tc = 0; this.n = 0; this.max = LIM[g.qname] || 17; this.inicio(); vagar.poe(() => this.adianta()); this.R = rng(90125); this.W = []; this.cl = [0, 0, 0];
    g.n.ouve('disparo', (x, z) => { for (const c of this.vivas) if (hypot(c.x - x, c.z - z) < 40) c.medo = g.time; });
  }
  // ---------- Escolher os lugares (aos bocados, para não prender o jogo) ----------
  // q: todas as cenas; qt: as de cada ofício
  inicio() { this.L = []; this.q = new Perto(60); this.qt = {}; this.V = new Vizinhos(this.g.vida); this.gen = this.prepara(); this.lim = 0; }
  // Por trás do menu: os lugares todos, e as coisas das cenas à volta de onde se começa
  * adianta() { while (this.gen) { this.lim = 0; if (this.gen.next().done) this.gen = null; yield; } const P = this.g.focus; for (const c of this.q.em(P.x, P.z, 90)) { this.geo(c); yield; } }
  * prepara() {
    const c = this.g.city, R = rng(20261); for (const k in TIPOS) { TIPOS[k].onde?.(this, R); if (performance.now() > this.lim) yield; } const F = c.fachadas.filter(f => !f.usada && f.larg > 4 && f.kind !== 'mausoleu'); for (let i = F.length - 1; i > 0; i--) { const j = R.int(0, i); [F[i], F[j]] = [F[j], F[i]]; }
    for (const f of F) { const n = f.larg > 26 ? 2 : 1; for (let k = 0; k < n; k++) this.tenta(f, R, n > 1 ? (k ? 0.27 : -0.27) * f.larg : 0); if (performance.now() > this.lim) yield; }
    /* os musseques não têm fachadas: lá a gente senta-se à porta de casa (js/brio.js). Ficam no fim, com outro sorteio, e só onde ainda não há ninguém por perto */
    const B = c.frentes || [], R2 = rng(40127); for (let i = B.length - 1; i > 0; i--) { const j = R2.int(0, i); [B[i], B[j]] = [B[j], B[i]]; } for (const f of B) { if (R2.chance(f.beco ? 0.55 : 0.25) || this.q.em(f.x, f.z, 30).some(o => hypot(o.x - f.x, o.z - f.z) < 30) || (f.torta && this.g.phys.cast(f.x + f.nx * 0.1, f.y + 1.1, f.z + f.nz * 0.1, f.nx, 0, f.nz, 7, FG.RAY_STATIC)) /* dentro de um quintal murado ninguém as via */) continue; this.tol = f.torta ? 0.15 : 0.09; this.tenta(f, R2, 0); this.tol = 0.09; if (performance.now() > this.lim) yield; }
  }
  tenta(f, R, u0) {
    const z = tipoZona(f.x, f.z), yaw = atan2(f.nx, f.nz); let a = this.escolhe(R, f, z); if (!a) return; for (let k = 0; k < 3; k++) { const T = TIPOS[a], folga = f.larg / 2 - T.tam[0] / 2 - 0.35 - abs(u0); if (folga < 0) return; const u = u0 + R.range(-1, 1) * min(folga, 7), x = f.x + f.nz * u, zz = f.z - f.nx * u; if (!this.cabe(x, f.y, zz, yaw, T.tam[0], T.tam[1])) continue;
      const lugar = { viva: null }, id = this.poe(a, x, f.y, zz, yaw, { lugar, f }); const b = R.chance(0.75) && this.escolhe(R, f, z, a); if (b && TIPOS[b].tam[0] <= T.tam[0] + 1.4 && this.cabe(x, f.y, zz, yaw, TIPOS[b].tam[0], TIPOS[b].tam[1], true)) this.poe(b, x, f.y, zz, yaw, { lugar, f }); return id; }
  }
  // Que ofício calha nesta parede: pesa a zona, o tipo de prédio e o que já há por perto. nao: não pode coincidir nas horas com esse
  escolhe(R, f, z, nao) {
    const P = []; let s = 0; for (const k in TIPOS) { const T = TIPOS[k]; let w = T.peso?.[z] || 0; if (T.kinds) w = T.kinds.includes(f.kind) ? T.pk : 0; if (!w || T.tam[0] > f.larg - 0.6) continue; if (nao && (k === nao || cruza(T.h, TIPOS[nao].h) > 1.2)) continue; for (const c of this.qt[k]?.em(f.x, f.z, T.longe || 95) || []) { const d = hypot(c.x - f.x, c.z - f.z); w *= d < (T.longe || 0) ? 0 : d < 60 ? 0.05 : 0.4; } if (!w) continue; s += w; P.push([k, w]); }
    if (!P.length) return null; let r = R() * s; for (const [k, w] of P) if ((r -= w) <= 0) return k; return P[0][0];
  }
  // Há espaço? Chão direito, nada no meio, longe de portas, paragens e de outras cenas
  cabe(x, y, z, yaw, w, d, junto) {
    const g = this.g, s = sin(yaw), c = cos(yaw), P = (a, b) => [x + a * c + b * s, z - a * s + b * c], [cx, cz] = P(0, d / 2), r = hypot(w, d) / 2, K = g.city.vizinhos; if (y < SEA + 0.3) return false; /* o quintal é de quem lá mora */ for (const l of g.city.quintais || []) if (hypot(l[0] - cx, l[1] - cz) < r + l[2]) return false;
    if (junto !== true) { const fav = junto === 'favor'; for (const o of this.q.em(x, z, 21)) if (hypot(o.x - x, o.z - z) < (fav ? (o.T.tam[0] + w) / 2 + 0.8 : 21)) return false; if (fav) for (const o of this.vivas) if (hypot(o.x - x, o.z - z) < 7) return false; for (const l of g.n.lugares) if (hypot(l.x - cx, l.z - cz) < r + (l.r || 2) + 0.4) return false; for (const p of this.V.em('postos', cx, cz, r + 2)) if (hypot(p.x - cx, p.z - cz) < r + 2) return false; for (const q of K.em('stops', cx, cz, r + 5.5)) if (hypot(q[0] - cx, q[1] - cz) < r + 5.5) return false; for (const q of K.em('comidas', cx, cz, r + 5)) if (hypot(q[0] - cx, q[1] - cz) < r + 5) return false; }
    for (const o of g.peds.z.obs.em(cx, cz, r + 1.5, this.W)) { if (o.cena) continue; const dx = o.x - x, dz = o.z - z, a = dx * c - dz * s, b = dx * s + dz * c, k = max(o.hx, o.hz); if (abs(a) < w / 2 + k && b > -0.1 && b < d + k * 0.6) return false; }
    if (g.n.m.portas?.tapa(cx, cz, w / 2)) return false; for (const a of [-w / 2, 0, w / 2]) for (const b of [0.3, d]) { const p = P(a, b); if (abs(g.city.ground(p[0], p[1]) - y) > (this.tol || 0.09)) return false; }
    const raio = (a, b, yy, dir, l) => { const p = P(a, b); return !!g.phys.cast(p[0], y + yy, p[1], sin(dir), 0, cos(dir), l, FG.RAY_STATIC); }; for (const yy of [0.35, 1.3]) { if (raio(0, 0.5, yy, yaw + PI / 2, w / 2) || raio(0, 0.5, yy, yaw - PI / 2, w / 2)) return false; for (const a of [-w * 0.42, 0, w * 0.42]) if (raio(a, 0.12, yy, yaw, d)) return false; } return true;
  }
  // o: { lugar (dois ofícios que se revezam no mesmo sítio), f, dados }
  poe(tipo, x, y, z, yaw, o = {}) { const T = TIPOS[tipo], c = { id: this.L.length, tipo, T, x, y, z, yaw, s: sin(yaw), c: cos(yaw), lugar: o.lugar || { viva: null }, pes: [], o: null, partido: -1e9, medo: -1e9, ...o }; this.L.push(c); this.q.poe(c, x, z); (this.qt[tipo] ||= new Perto(60)).poe(c, x, z); const [w, d] = T.tam; if (d > 1.9 && !T.semObs) { const p = this.em(c, 0, d / 2), a = abs(c.s) > 0.7; this.g.peds.z.obs.poe({ x: p.x, z: p.z, hx: (a ? d : w) / 2 - 0.2, hz: (a ? w : d) / 2 - 0.2, cena: true }, p.x, p.z); } return c; }
  // Do sítio da cena para o mundo
  em(c, a, b) { return { x: c.x + a * c.c + b * c.s, z: c.z - a * c.s + b * c.c }; }

  // ---------- Abrir ----------
  abre(c) {
    const g = this.g, T = c.T, R = rng(c.id * 7919 + 13), v = variante(c); c.viva = true; c.lugar.viva = c; this.vivas.push(c); c.R0 = R; c.v = v; c.t = 0; c.saindo = false; c.o = (T.gente?.(semRepetir(R), c, v, this) || []).filter(Boolean).map((p, i) => ({ ...p, i, papel: p.papel || 'cena', ...this.em(c, p.x, p.z), yaw: c.yaw + (p.r || 0) }));
    for (const o of c.o) { o.mira = { x: o.x + sin(o.yaw) * 6, z: o.z + cos(o.yaw) * 6 }; this.nasce(c, o); } this.monta(c); T.abre?.(c, this); return c;
  }
  // As coisas de um ofício (a banca, o banco, a panela): fazem-se uma vez por variante
  temGeo(c) { return !c.T.malha || !!this.geos[c.tipo + variante(c)]; }
  geo(c) { const T = c.T, v = variante(c), k = c.tipo + v; if (!T.malha) return null; if (this.geos[k]) return this.geos[k]; const a = new GB(), l = new GB(); T.malha(a, rng(v * 31 + 5), v, l); return this.geos[k] = { a: a.build(), l: l.count ? l.build() : null }; }
  monta(c) {
    const g = this.g, T = c.T, q = this.geo(c); if (q) { const m = c.m = new THREE.Mesh(q.a, g.M.prop); m.position.set(c.x, c.y, c.z); m.rotation.y = c.yaw; m.castShadow = !!T.sombra; m.receiveShadow = true; g.scene.add(m); if (q.l) { const b = new THREE.Mesh(q.l, g.M.bulb); m.add(b); } }
    if (T.sol) { const W = g.phys.world, b = c.corpo = W.createRigidBody(RA.RigidBodyDesc.fixed().setTranslation(c.x, c.y, c.z).setRotation({ x: 0, y: sin(c.yaw / 2), z: 0, w: cos(c.yaw / 2) })); for (const [x0, z0, x1, z1, h] of T.sol) W.createCollider(RA.ColliderDesc.cuboid((x1 - x0) / 2, h / 2, (z1 - z0) / 2).setTranslation((x0 + x1) / 2, h / 2, (z0 + z1) / 2).setCollisionGroups(CHAO), b); }
  }
  nasce(c, o) {
    const g = this.g, D = g.peds, set = { keep: true, meu: true, st: 'idle', wt: 1e9, yaw: o.yaw, posto: o, cena: c, fixo: true, medroso: true, preso: !!o.preso, oficio: o.oficio, idade: o.idade || 'adulto', semCesto: !!o.semCesto, semChapeu: true, base: 1.25, off: 0, mudo: !!o.mudo, costas: o.costas, intocavel: !!o.intocavel }; if (o.variante !== undefined) set.variante = o.variante; if (o.escala) set.escala = o.escala; else if (o.idade === 'kota') set.escala = rnd(0.92, 0.98); const y = o.y ?? g.city.ground(o.x, o.z), e = o.e = D.spawn({ pos: V(o.x, y, o.z), look: o.look, set }); if (!e) return;
    e.senta = o.senta || 0; e.fita = o.mira; e.L = null; if (o.sem !== undefined) e.sem = o.sem; if (o.pi !== undefined) e.pi = o.pi; if (o.eixo) e.eixo = this.em(c, o.eixo[0], o.eixo[1]); if (o.y !== undefined) e.chao = o.y; if (c.T.serve) e.serve = (q, p) => c.T.serve(c, o, q, p, this); const p = c.pes[o.i]; if (p && p.look === o.look) this.G.pes.liga(e, p); else { const q = c.pes[o.i] = this.G.pes.de(e); q.fixo = true; } this.posa(c, o); return e;
  }
  posa(c, o) { const e = o.e; let k = typeof o.pose === 'function' ? o.pose(c, o) : o.pose; if (Array.isArray(k)) { k = k[(Math.random() * k.length) | 0]; if (Array.isArray(k)) { e.gesto(k[0], rnd(6, 14), k[1] || null); return; } } if (k) e.gesto(k, o.muda ? rnd(6, 14) : 1e9, o.mao || null); }

  // ---------- Manter: cada um no seu lugar, com a sua pose ----------
  cuida(c) {
    const g = this.g, D = g.peds, T = g.time, com = this.G.conv.com; let n = 0; for (const o of c.o) {
      const e = o.e; if (!e || o.saiu) continue; if (e.gone) { o.e = null; o.saiu = true; continue; } n++; if (e === com || e.ia || e.guiado || (e.st !== 'idle' && e.st !== 'walk')) { o.calma = 0; continue; } const d = hypot(e.pos.x - o.x, e.pos.z - o.z);
      if (d > 0.3) { /* fora do lugar ninguém continua sentado, a vender ou a jogar */ e.senta = 0; if (e.pq && e.pt > 100) { e.larga(); e.fita = null; } if (T - c.medo < 9) continue; if (!o.calma) { o.calma = T + (c.medo > 0 && T - c.medo < 30 ? rnd(2, 8) : rnd(0.4, 1.6)); continue; } if (T > o.calma) { o.calma = 0; this.casa(c, o); } continue; }
      if (e.st === 'walk') { e.st = 'idle'; } e.L = null; e.wt = 1e9; e.t = 0; if (o.senta && !e.senta) e.senta = o.senta; if (!e.face && e.fita !== o.mira) e.fita = o.mira; if (!e.fixo) e.fixo = true; if (!e.pq && o.pose && !e.face) this.posa(c, o); if (c.T.falas && !o.fora) this.roda(c, e);
    } c.n = n;
  }
  // Quem conversa na mesma cena partilha uma roda (os balões são tratados em mod/gente.js)
  roda(c, e) { const D = this.g.peds; if (!c.roda || c.roda.fim) { c.roda = { g: [], x: c.x, z: c.z, t: 1e9, tv: 1e9, vez: 0, anda: false, tipo: 'cena', falas: c.T.falas, espera: true }; } const R = c.roda; if (R.g.includes(e)) return; if (e.roda && e.roda !== R) return; R.g.push(e); e.roda = e.grupo = R; if (R.g.length > 1 && R.espera) { R.espera = false; D.rd.push(R); } }
  // Volta a pé ao seu lugar e retoma o que fazia
  casa(c, o) {
    const e = o.e, D = this.g.peds; if (e.roda) D.sai(e); e.larga(); e.fita = null; e.face = false; e.senta = 0; e.fixo = false; e.st = 'idle'; e.t = 0; e.wt = 1e9; e.L = null; let t = 0; e.ia = (q, dt) => { t += dt; const x = o.x - e.pos.x, z = o.z - e.pos.z, d = hypot(x, z); if (d < 0.13 || t > 22) { e.pos.x = o.x; e.pos.z = o.z; e.ia = null; e.st = 'idle'; e.t = 0; e.fita = o.mira; e.fixo = true; e.senta = o.senta || 0; return null; } return { tx: x, tz: z, sp: min(1.7, 0.4 + d * 1.5), k: 9 }; };
  }
  // ---------- Fechar: a gente arruma e vai-se embora a pé; as coisas somem quando ninguém está a ver ----------
  parte(c) { c.saindo = true; c.lugar.viva = null; for (const o of c.o) { const e = o.e; if (!e || e.gone) continue; this.solta(e); } c.T.fecha?.(c, this); }
  solta(e) { const D = this.g.peds; if (e.roda) D.sai(e); e.serve = null; e.posto = null; e.cena = null; e.keep = false; e.fixo = e.medroso = e.preso = false; e.semChapeu = false; e.senta = 0; e.fita = null; e.ia = null; if (e.st === 'idle') { e.larga(); e.t = 0; e.wt = rnd(0.4, 3.5); } const p = e.pes; if (p) p.dono = e; }
  tira(c) {
    const g = this.g, i = this.vivas.indexOf(c); if (i >= 0) this.vivas.splice(i, 1); if (!c.saindo) { for (const o of c.o) if (o.e && !o.e.gone) g.peds.remove(o.e); c.T.fecha?.(c, this); } if (c.lugar.viva === c) c.lugar.viva = null; c.viva = false; c.saindo = false; if (c.m) { c.m.removeFromParent(); c.m = null; } if (c.corpo) { g.phys.world.removeRigidBody(c.corpo); c.corpo = null; } if (c.roda) { c.roda.t = -1; c.roda = null; } c.o = null;
  }
  // Um carro por cima das coisas: voam tábuas, foge toda a gente, e só amanhã é que se arruma isto
  parteTudo(c, v) {
    const g = this.g; c.partido = g.time; if (c.m) { c.m.removeFromParent(); c.m = null; } if (c.corpo) { g.phys.world.removeRigidBody(c.corpo); c.corpo = null; } const p = { x: c.x + c.s * 0.9, y: c.y + 0.5, z: c.z + c.c * 0.9 }; for (const k of c.T.cacos || ['#8a6238', '#ece8dd', '#c8391f']) for (let i = 0; i < 3; i++) g.props.shard(p, v.vel, col(k).length ? new THREE.Color(...col(k)) : k); g.fx.dust(p, 6); g.audio.crash(0.4); c.medo = g.time; for (const o of c.o) if (o.e && !o.e.gone) { const e = o.e; e.senta = 0; e.fixo = false; if (e.st === 'idle' || e.st === 'walk') g.peds.assusta(e, v.pos, 1); } const D = g.peds, q = c.o.find(o => o.e && !o.e.gone)?.e; if (q) this.G.reac.grita(q, ['A minha vida toda aí no chão!', 'Olha o que fizeste ao meu negócio!', 'Aiué, as minhas coisas!'], 3, 0); D.scare?.(p, 9);
  }
  // Há música a tocar numa cena ao pé?
  som(p, r) { for (const c of this.vivas) if (c.T.som && !c.saindo && hypot(c.x - p.x, c.z - p.z) < r) return true; return false; }
  festa(P) { let f = 0; for (const c of this.vivas) if (c.T.som && !c.saindo && !c.som) f = max(f, 1.1 - hypot(c.x - P.x, c.z - P.z) / 38); return min(1, f); }
  // Cena viva mais perto de um certo tipo
  perto(P, tipo, r = 40) { let o = null, m = r; for (const c of this.vivas) if (c.tipo === tipo && !c.saindo) { const d = hypot(c.x - P.x, c.z - P.z); if (d < m) { m = d; o = c; } } return o; }

  gere() {
    const g = this.g, P = g.focus, h = g.sky.hour, dia = this.G.dia(), chove = g.sky.rain > 0.3, T = g.time; let n = 0; for (const c of [...this.vivas]) { const d = c.d = hypot(c.x - P.x, c.z - P.z); if (d > 100) { this.tira(c); continue; } if (c.saindo) { if (d > 45 || !g.traffic.visible(c.x, c.y + 0.6, c.z) || T - c.partido < 3) this.tira(c); continue; } n += c.o.length; if ((!aberta(c.T, h, dia) || (chove && !c.T.chuva)) && !c.o.some(o => o.e && o.e === this.G.conv.com) && !c.ocupada) { this.parte(c); continue; } this.cuida(c); }
    const cheia = n >= this.max; if (cheia && (this.troca = (this.troca || 0) - 1) > 0) return; this.troca = 5; let b = null, m = 82; for (const c of this.q.em(P.x, P.z, 84)) { if (c.viva || c.lugar.viva || T - c.partido < 240 || T - (c.fechou || -99) < 5) continue; if (!aberta(c.T, h, dia) || (chove && !c.T.chuva)) continue; const d = hypot(c.x - P.x, c.z - P.z); if (d < m && (d > 34 || !this.quente || !g.traffic.visible(c.x, c.y + 0.8, c.z) || g.peds.tapada(c.x + c.s * 0.6, c.z + c.c * 0.6)) && (!c.T.pode || c.T.pode(c, this))) { m = d; b = c; } } if (b && this.quente && !this.temGeo(b)) { /* primeiro as coisas; a gente vem na volta seguinte */ this.geo(b); this.troca = 0; return; } if (cheia) { let w = null, q = max(40, m + 20); if (b) for (const c of this.vivas) if (!c.saindo && !c.ocupada && c.d > q && !g.traffic.visible(c.x, c.y + 0.8, c.z) && !c.o.some(o => o.e && o.e === this.G.conv.com)) { q = c.d; w = c; } if (w) { this.tira(w); this.abre(b); } /* a rua já tem a gente toda: a cena mais longe dá lugar à que está mais perto */ return; } if (b) { this.abre(b); this.cheio = 0; } else if (!this.gen && ++this.cheio > 3) this.quente = true;
  }
  update(dt) {
    const g = this.g, P = g.focus; if (this.gen) { this.lim = performance.now() + 2.5; if (this.gen.next().done) this.gen = null; } if (this.ult && hypot(P.x - this.ult.x, P.z - this.ult.z) > 60) { this.quente = false; this.cheio = 0; } this.ult = { x: P.x, z: P.z }; if (g.n.dentro) return; this.t -= dt; if (this.t < 0) { this.t = this.quente ? 0.3 : 0.06; this.gere(); }
    let L = null, dl = 34; const escuro = U.uNight.value; for (const c of this.vivas) { c.t += dt; if (c.m) c.m.visible = c.d < 90; if (c.saindo) continue; if (c.T.lume && c.m && c.d < dl && escuro > 0.05) { dl = c.d; L = c; } if (c.d < 60) { c.T.vive?.(c, dt, this); if (c.m && !c.T.rija) for (const v of g.peds.qv.em(c.x, c.z, 4, this.W)) { if (v.speed < 3) continue; const x = v.pos.x - c.x, z = v.pos.z - c.z, a = x * c.c - z * c.s, b = x * c.s + z * c.c; const Z = c.T.zona, m = v.S.W * 0.6; if ((Z ? a > Z[0] - m && a < Z[2] + m && b > Z[1] - m && b < Z[3] + m : abs(a) < c.T.tam[0] / 2 + m && b > -1 && b < c.T.tam[1] + v.S.W * 0.55) && abs(v.pos.y - c.y) < 2) { this.parteTudo(c, v); break; } } } }
    // Só a cena acesa mais perto ilumina mesmo quem lá está; as outras ficam-se pelas lâmpadas à vista
    if (L && !g.n.m.apagao?.em?.(L.x, L.z)) { const [a, y, b, r, k = 1] = L.T.lume, p = this.em(L, a, b), w = k * clamp((34 - dl) / 8, 0, 1); this.cl[0] = 1.5 * w; this.cl[1] = 1.02 * w; this.cl[2] = 0.58 * w; g.fx.lume(p.x, L.y + y, p.z, r, this.cl); }
  }
}
// O mesmo sorteio, mas sem dar a mesma cara a duas pessoas da mesma cena enquanto houver outras
function semRepetir(R) { const usa = new Set(), base = l => l.split('_')[0], f = Object.assign(() => R(), R); f.pick = L => { if (typeof L[0] !== 'string' || !/^(p\d|mama|zunga)/.test(L[0])) return R.pick(L); const o = L.filter(l => !usa.has(base(l))), l = R.pick(o.length ? o : L); usa.add(base(l)); return l; }; f.usa = l => { usa.add(base(l)); return l; }; return f; }
// Quantas horas têm em comum dois horários
function cruza(a, b) { let n = 0; for (let h = 0.25; h < 24; h += 0.5) { const q = H => H[0] < H[1] ? h > H[0] && h < H[1] : h > H[0] || h < H[1]; if (q(a) && q(b)) n += 0.5; } return n; }
// Qual das variantes do ofício calha a esta cena
const variante = c => c.id % (c.T.variantes || 1);
export { sitio };
