// Quem trabalha a andar: o roboteiro com o seu carro de uma roda só e a varredora que abre a manhã. Dão a volta ao
// quarteirão pelo passeio; aqui trata-se do que levam, das paragens para descansar, do que gritam e do que lhes acontece
// (o carro fica no chão quando há susto ou conversa, e o dono volta a buscá-lo).
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { R as RA } from '../physics.js';
import { damp, dampAngle } from '../util.js';
import { carrinho } from './moveis.js';
import { POSE } from './poses.js';
import { tipoZona } from './quem.js';
import { traje } from './multidao.js';
import * as F from './falas.js';
const { sin, cos, hypot, atan2, abs, min } = Math, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0], V = (x, y, z) => new THREE.Vector3(x, y, z);
const LIM = { movel: 1, baixa: 2, media: 2, alta: 3, ultra: 4 }, CHAO = ((4 << 16) | 8) >>> 0, VARAL = 1.55; // dos varais ao eixo da roda
const T = {
  roboteiro: { h: [6.3, 18.6], z: { baixa: 1, bairro: 1.3, porto: 1, mar: 0.5, calmo: 0.4 }, look: () => pick(['p2', 'p4', 'p10', traje('p0', '#7a4a2a', '#2b2f36')]), base: [0.78, 0.95] },
  varredora: { h: [4.9, 9.3], z: { baixa: 1.5, mar: 1.3, calmo: 1, bairro: 0.6 }, look: () => pick([traje('mama2', '#d9671f', '#2b3a55'), traje('p3', '#d9671f', '#2b3a55'), traje('mama1', '#d9671f', '#2b3a55')]), base: [0.2, 0.28] },
};
const GRITA = ['Com licença, com licença!', 'Dá licença, que isto pesa!', 'Olha o carro! Não tem travões!', 'Arreda! Passa a mercadoria!'];

export class Andantes {
  constructor(G) { this.G = G; this.g = G.g; this.L = []; this.t = 5; this.geos = {}; this.W = []; this.max = LIM[G.g.qname] || 2; this.ult = null; }
  // ---------- Aparecer e desaparecer ----------
  update(dt) {
    this.t -= dt; if (this.t < 0) { this.t = 1.7; if (!this.g.n.dentro) this.gere(); } for (const o of [...this.L]) { try { if (o.k === 'roboteiro') this.empurra(o, dt); else this.varre(o, dt); } catch (x) { this.g.n.erro('andantes', x); this.fim(o, false); } }
  }
  gere() {
    const g = this.g, P = g.focus, h = g.sky.hour, V0 = this.G.favores; for (const o of [...this.L]) { const e = o.e, p = o.m?.position || e.pos, d = hypot(p.x - P.x, p.z - P.z), H = T[o.k].h; if (e.gone || d > 118 || ((h < H[0] || h > H[1] || g.sky.rain > 0.6) && d > 14 && V0.escondido(e.pos.x, e.pos.y, e.pos.z) && V0.escondido(p.x, p.y, p.z))) this.fim(o, true); }
    if (this.L.length >= this.max || g.sky.rain > 0.3) return; const z = tipoZona(P.x, P.z), op = Object.keys(T).filter(k => h > T[k].h[0] && h < T[k].h[1] && T[k].z[z] && this.L.filter(o => o.k === k).length < (this.max > 2 && k === 'roboteiro' ? 2 : 1) && Math.random() < T[k].z[z] * 0.5); if (op.length) this.nasce(pick(op));
  }
  nasce(k) {
    const g = this.g, D = g.peds, q = this.G.favores.passeio(g.focus, 24, 86); if (!q) return null; const dir = Math.random() < 0.5 ? 1 : -1, s = q.u - (k === 'roboteiro' ? dir * VARAL : 0), p = D.z.ponto(q.L, s, {}), e = D.spawn({ pos: V(p.x, g.city.ground(p.x, p.z), p.z), look: T[k].look(), set: { st: 'walk', idade: 'adulto' } }); if (!e) return null;
    const o = { k, e, L: q.L, est: 'anda', carga: (Math.random() * 3) | 0, y: atan2(p.dx * dir, p.dz * dir), sp: 0, x: 0.2, td: rnd(14, 40), tv: rnd(3, 9), tr: 0, dist: 0 }; e.yaw = o.y; e.dir = dir; e.s = s; if (k === 'roboteiro') { const m = o.m = this.carro(o.carga); m.position.set(q.x, q.y, q.z); m.rotation.set(0.2, o.y, 0); } this.poe(o); return o;
  }
  // Põe alguém a trabalhar nisto
  poe(o) { const e = o.e, k = o.k; Object.assign(e, { keep: true, meu: true, reto: true, fixo: false, medroso: true, semCesto: true, semChapeu: true, posto: null, cena: null, mudo: false, senta: 0, oficio: k, L: o.L, base: rnd(...T[k].base), alcance: k === 'roboteiro' ? 4.6 : 2.4, off: k === 'varredora' ? 0.5 * e.dir : 0 }); e.o = e.od = e.off; this.G.pes.de(e); if (e.pes) e.pes.oficio = k; if (o.m) { o.f = { eu: true, pos: o.m.position, sp: 0, yaw: o.y, grupo: o, st: 'walk' }; e.grupo = o; this.g.peds.fantasmas.push(o.f); e.serve = () => this.serve(o); } this.L.push(o); }
  carro(c) { const g = this.g, m = new THREE.Mesh(this.geos[c] ||= (() => { const b = new GB(); carrinho(b, c); return b.build(); })(), g.M.prop); m.userData.emprestada = true; m.rotation.order = 'YXZ'; m.castShadow = m.receiveShadow = true; g.scene.add(m); return m; }
  // Deixa de tratar desta pessoa. tudo: desaparece também; senão vai à sua vida e o carro fica até ninguém ver
  fim(o, tudo) {
    const g = this.g, i = this.L.indexOf(o); if (i < 0) return; this.L.splice(i, 1); this.semCorpo(o); if (o.f) { const F0 = g.peds.fantasmas, k = F0.indexOf(o.f); if (k >= 0) F0.splice(k, 1); } const e = o.e; if (e.grupo === o) e.grupo = null; if (o.m) { if (tudo) o.m.removeFromParent(); else this.G.favores.restos.push(o.m); o.m = null; } if (e.gone) return; e.reto = false; e.alcance = undefined; if (tudo) g.peds.remove(e); else this.G.cenas.solta(e);
  }
  // Uma caixa que só trava quem anda a pé, e só ao pé do jogador
  corpo(o) {
    const g = this.g, m = o.m, p = m.position, d = hypot(p.x - g.player.pos.x, p.z - g.player.pos.z), W = g.phys.world; if (!o.b) { if (d > 12 || g.player.car) return; o.b = W.createRigidBody(RA.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y, p.z)); W.createCollider(RA.ColliderDesc.cuboid(0.35, 0.36, 0.52).setTranslation(0, 0.52, -0.1).setCollisionGroups(CHAO), o.b); } else if (d > 18 || g.player.car) return this.semCorpo(o);
    o.b.setNextKinematicTranslation({ x: p.x, y: p.y, z: p.z }); o.b.setNextKinematicRotation({ x: 0, y: sin(o.y / 2), z: 0, w: cos(o.y / 2) });
  }
  semCorpo(o) { if (o.b) { this.g.phys.world.removeRigidBody(o.b); o.b = null; } }

  // ---------- O roboteiro ----------
  empurra(o, dt) {
    const g = this.g, D = g.peds, e = o.e, m = o.m, J = g.player, p = m.position, dj = hypot(J.pos.x - p.x, J.pos.z - p.z); if (e.gone) return this.fim(o, false); const livre = e.st === 'walk' && !e.lider; o.v = 0;
    if (o.est === 'anda') {
      if (!livre || e.ia) { o.est = 'pousa'; o.espera = 0; if (dj < 14) g.audio.burst(0.07, 300, 120, 0.09 / (1 + dj * 0.2)); if (e.pq === POSE.empurra) e.larga(); }
      else {
        if (e.pq !== POSE.empurra) e.gesto(POSE.empurra, 1e9); o.y = dampAngle(o.y, e.yaw, 3.4, dt); o.x = damp(o.x, 0.2, 7, dt); o.v = e.sp; o.dist += e.sp * dt; p.x = e.pos.x + sin(o.y) * VARAL; p.z = e.pos.z + cos(o.y) * VARAL; p.y = damp(p.y, g.city.ground(p.x, p.z), 14, dt); m.rotation.set(o.x + sin(o.dist * 9) * 0.007 * min(1, e.sp), o.y, sin(o.dist * 3.1) * 0.022 * min(1, e.sp));
        if (dj < 13 && (o.tr += e.sp * dt) > 0.55) { o.tr = 0; const k = 1 / (1 + dj * 0.3); g.audio.burst(0.05, 380, 180, 0.05 * k); if (Math.random() < 0.3) g.audio.tone(rnd(900, 1200), rnd(1100, 1500), 0.09, 0.012 * k, 'triangle'); }
        // Alguém à frente do carro: pára e pede licença
        const x = J.pos.x - p.x, z = J.pos.z - p.z, f = x * sin(o.y) + z * cos(o.y), l = abs(x * cos(o.y) - z * sin(o.y)); if (!J.car && f > 0 && f < 1.35 && l < 0.75) { e.pressa = 0; e.sp = damp(e.sp, 0, 10, dt); if (g.time > (o.lic || 0) && !g.n.falando) { o.lic = g.time + rnd(3.5, 6); g.vida.fala.diz(e, pick(GRITA), 2.2); } } else if (!e.pressa) e.pressa = 1;
        o.tv -= dt; if (o.tv < 0) { o.tv = rnd(10, 22); if (dj < 15 && !g.n.falando && !g.n.act) g.vida.fala.solta(e, this.G.conv.linha(F.PREGAO.roboteiro, e), 2.4); }
        o.td -= dt; if (o.td < 0 && !e.tapado) { o.td = rnd(30, 70); e.st = 'idle'; e.t = 0; e.wt = rnd(6, 11); const [k, q] = pick([[POSE.come, 'garrafa'], [POSE.olha, null], [POSE.telefona, 'telefone'], [POSE.nada, null]]); e.gesto(k || POSE.olha, e.wt, q); }
      }
    } else {
      o.x = damp(o.x, 0, 7, dt); m.rotation.set(o.x, o.y, damp(m.rotation.z, 0, 8, dt)); const d = hypot(e.pos.x - p.x, e.pos.z - p.z); if (d > 48) return this.fim(o, false); const hx = p.x - sin(o.y) * VARAL, hz = p.z - cos(o.y) * VARAL;
      if (o.est === 'pousa') { if (livre && !e.ia && g.time > (o.espera || 0)) { o.est = 'pega'; o.tp = 0; const lado = (e.pos.x - p.x) * cos(o.y) - (e.pos.z - p.z) * sin(o.y) >= 0 ? 1 : -1; e.ia = () => { const x = hx - e.pos.x, z = hz - e.pos.z, l = hypot(x, z), f = (e.pos.x - p.x) * sin(o.y) + (e.pos.z - p.z) * cos(o.y); /* passa ao lado do carro, não por cima */ if (f > -1.2 && l > 1.1) { const tx = hx + cos(o.y) * lado * 0.95 - e.pos.x, tz = hz - sin(o.y) * lado * 0.95 - e.pos.z; if (hypot(tx, tz) > 0.3) return { tx, tz, sp: 1.35, k: 8 }; } return l > 0.12 ? { tx: x, tz: z, sp: min(1.35, 0.35 + l * 1.4), k: 8 } : { yaw: o.y, k: 9 }; }; } }
      else { o.tp += dt; const l = hypot(hx - e.pos.x, hz - e.pos.z); if (e.st !== 'walk' && e.st !== 'idle') { e.ia = null; o.est = 'pousa'; } else if ((l < 0.2 && abs(sin((e.yaw - o.y) / 2)) < 0.12) || o.tp > 12) { e.ia = null; e.pos.x = hx; e.pos.z = hz; e.yaw = o.y; e.st = 'walk'; e.L = o.L; e.s = D.z.junto(o.L, hx, hz); const c = D.z.ponto(o.L, e.s, {}); e.dir = c.dx * sin(o.y) + c.dz * cos(o.y) >= 0 ? 1 : -1; e.o = (hx - c.x) * c.dz * e.dir - (hz - c.z) * c.dx * e.dir; e.od = e.off = 0; e.tapado = 0; o.est = 'anda'; if (dj < 14) g.audio.burst(0.06, 420, 200, 0.07 / (1 + dj * 0.2)); } }
    }
    if (o.f) { o.f.sp = o.v; o.f.yaw = o.y; } this.corpo(o); if (g.nf & 1) return; for (const v of D.qv.em(p.x, p.z, 4.5, this.W)) { if (v.speed < 2.2 || v.boat) continue; const x = p.x - v.pos.x, z = p.z - v.pos.z, a = x * v.fwd.x + z * v.fwd.z, s = x * v.fwd.z - z * v.fwd.x; if (abs(a) < v.S.L / 2 + 0.45 && abs(s) < v.S.W / 2 + 0.36 && abs(p.y - v.pos.y) < 1.5) { this.parte(o, v); return; } }
  }
  // Um carro por cima do carrinho
  parte(o, v) {
    const g = this.g, e = o.e, p = { x: o.m.position.x, y: o.m.position.y + 0.5, z: o.m.position.z }; for (const k of [['#a9814f', '#8a6238', '#b98f5c'], ['#e3dcc8', '#8a6238', '#d6ccb2'], ['#e0b52a', '#8a6238', '#2a68b0']][o.carga] || ['#8a6238']) for (let i = 0; i < 4; i++) g.props.shard(p, v.vel, new THREE.Color(...col(k))); g.fx.dust(p, 7); g.audio.crash(0.45); o.m.removeFromParent(); o.m = null; this.semCorpo(o); if (v.driver === 'player' && !e.gone) this.G.pes.muda(e, -0.7, 'bateu'); this.fim(o, false); if (!e.gone && e.st !== 'rag') { g.peds.assusta(e, v.pos, 1); g.n.daqui(1.2, () => { if (!e.gone) g.vida.fala.diz(e, pick(['O meu carro! Fui eu que o fiz!', 'A mercadoria não é minha! E agora?', 'Viste isto?! Passou por cima de tudo!']), 3); }); }
  }
  // Pedir-lhe o carro emprestado: é o mesmo desafio do favor
  serve(o) {
    const g = this.g, V0 = this.G.favores; if (V0.act || g.missions.run || g.police.level || !o.m || o.est === 'pega') return null; return [{ t: 'Deixa-me empurrar um bocado', v: S => { S.txt = this.G.conv.linha(['Tu? Está bem. Mas se cair, pagas!', 'Finalmente! Pega nos varais.', 'Anda! As minhas costas agradecem.'], S.e); S.fim = true; S.depois = () => this.empresta(o); } }];
  }
  empresta(o) {
    const g = this.g, V0 = this.G.favores, Z = g.peds.z, R = V0.TODOS.find(t => t.id === 'roboteiro'), e = o.e, m = o.m; if (!R || !m || e.gone || V0.act || g.missions.run) return; const p = m.position, u = Z.junto(o.L, p.x, p.z), q = Z.ponto(o.L, u, {}), yaw = atan2(q.dz, -q.dx), dir = q.dx * sin(o.y) + q.dz * cos(o.y) >= 0 ? 1 : -1; const f = { x: p.x, z: p.z, y: p.y, L: o.L, u, dx: q.dx, dz: q.dz, yaw, s: sin(yaw), c: cos(yaw), dir, carga: o.carga, carro: m, T: R, n: ++V0.n, m: [m], t: 1e9, p: { x: p.x, z: p.z, yaw, senta: 0, e, mira: { x: p.x + sin(yaw) * 6, z: p.z + cos(yaw) * 6 } } };
    o.m = null; this.fim(o, false); e.keep = e.meu = e.fixo = e.medroso = true; e.L = null; e.st = 'idle'; e.wt = 1e9; e.posto = { papel: 'favor' }; V0.vivos.push(f); return V0.faz({ o: f, T: R, diz: '' }, e);
  }
  // O favor acabou (ou ninguém ajudou): o dono pega outra vez no carro e segue caminho
  recebe(k, f) {
    const e = f.p.e, m = f.carro; if (k !== 'roboteiro' || !e || e.gone || e.st === 'rag' || !m?.parent) return false; const i = f.m.indexOf(m); if (i >= 0) f.m.splice(i, 1); const o = { k, e, m, L: f.L, est: 'pousa', carga: f.carga, y: m.rotation.y, sp: 0, x: m.rotation.x, td: rnd(25, 60), tv: rnd(8, 16), tr: 0, dist: 0, espera: this.g.time + 3.2 }; e.dir = f.dir; e.ia = null; this.poe(o); if (e.st === 'idle') { e.t = 0; e.wt = 3.4; } e.fita = null; e.face = false; return true;
  }

  // ---------- A varredora ----------
  varre(o, dt) {
    const g = this.g, e = o.e, J = g.player, dj = hypot(J.pos.x - e.pos.x, J.pos.z - e.pos.z); if (e.gone) return this.fim(o, false); if (e.st !== 'walk' || e.ia || e.lider) return; if (e.pq !== POSE.varre) e.gesto(POSE.varre, 1e9, 'vassoura'); o.td -= dt; if (o.td < 0) { o.td = rnd(22, 50); e.st = 'idle'; e.t = 0; e.wt = rnd(5, 10); const [k, m] = pick([[POSE.olha, null], [POSE.come, 'garrafa'], [POSE.estica, null]]); e.gesto(k, e.wt, m); return; }
    if (dj > 30) return; o.tr -= dt; if (o.tr < 0) { o.tr = 0.92; if (dj < 9) g.audio.burst(0.26, 2600, 1300, 0.03 / (1 + dj * 0.35), 'bandpass', 0.7); const s = sin(e.yaw), c = cos(e.yaw); for (let i = 0; i < 3; i++) g.fx.smoke.add({ x: e.pos.x + s * rnd(0.5, 0.9) + c * rnd(-0.2, 0.3), y: e.pos.y + 0.05, z: e.pos.z + c * rnd(0.5, 0.9) - s * rnd(-0.2, 0.3), vx: s * 0.35 + rnd(-0.15, 0.15), vy: rnd(0.1, 0.22), vz: c * 0.35 + rnd(-0.15, 0.15), l: rnd(0.7, 1.2), s0: 0.05, s1: rnd(0.25, 0.42), r: 0.62, g: 0.54, b: 0.43, a: 0.15 }); }
  }
}
