// O comboio de Luanda: Bungo, Textang, Filda e Viana. Dois comboios de três carruagens andam pelo relógio da cidade (js/linha/horario.js),
// por isso toda a gente os vê no mesmo sítio. Aqui estão as carruagens a andar, as portas, as cancelas, o som, quem espera na estação
// e a viagem lá dentro. O que se constrói na rua está em js/linha/obra.js.
// g.comboio.trava(p, hx, hz, meio, vt): a que velocidade pode ir quem se aproxima de uma cancela fechada (trânsito e motas)
import * as THREE from 'three';
import { R, G as FG } from '../physics.js';
import { POSE, noCorpo } from '../gente/poses.js';
import { temMalha } from '../people.js';
import { formas, vara, lampada, BANCOS, JANELA, PORTAS, CHAO, LADO, MEIA } from '../linha/automotora.js';
import { ESTACOES, PASSAGENS, naLinha, desvio, perto } from '../linha/traco.js';
import { CARRO, estado, fechada, proximo } from '../linha/horario.js';
import { clamp, damp, dampAngle, smooth, wrapAngle } from '../util.js';
import { vagar } from '../vagar.js';
export { constroi } from '../linha/obra.js';
const { hypot, abs, min, max, sqrt, sin, cos, atan2, sign, floor, PI } = Math, V = () => new THREE.Vector3(), t1 = V(), t2 = V(), t3 = V(), a = {}, b = {}, M0 = new THREE.Matrix4();
const LONGE = { movel: 280, baixa: 360, media: 480, alta: 620, ultra: 700 }, PRECO = 100, COR = '#1f4f8c', VISTAS = ['Dentro da carruagem', 'Da janela', 'Por fora'];
const DE = { bungo: ['do', 'no'], textang: ['da', 'na'], filda: ['da', 'na'], viana: ['de', 'em'] }, PARA = { bungo: 'o Bungo', textang: 'a Textang', filda: 'a Filda', viana: 'Viana' }, rel = s => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, '0')}`;
const CAIS = { bungo: 3.3, textang: 5.4, filda: 3.4, viana: 3.6 }, GENTE = ['func1', 'mama1', 'jov4', 'estiv1', 'elego1', 'kotaj', 'zunga3', 'func4', 'jov7', 'p5'];
const ladoDe = (e, dir) => e.id === 'textang' ? dir : e.lado;

export default class Comboio {
  constructor(g) {
    this.g = g; const n = this.n = g.n; g.comboio = this; vagar.poe(function* () { formas(); }); /* as carruagens fazem-se antes, e não de repente quando se passa ao pé da linha */ this.L = [0, 1].map(k => ({ k, e: estado(k, 0), d: 1e9, C: [0, 1, 2].map(i => ({ i, si: i === 2 ? -1 : 1, de: (1 - i) * CARRO, M: new THREE.Matrix4(), I: new THREE.Matrix4(), p: V(), q: new THREE.Quaternion(), yaw: 0, o: null, rb: null })) }));
    this.X = PASSAGENS.map(P => ({ P, f: 0, o: null })); this.fech = []; this.v = null; this.viagens = 0; this.modo = 0; this.passag = []; this.tp = 0; this.tl = 0; this.te = 0; this.W = []; 
    for (const e of ESTACOES) { const c = this.cais(e, 0, e.id === 'textang' ? 1 : e.lado); n.marca('est:' + e.id, { x: c.x, z: c.z, letra: 'Cb', cor: COR, longe: 420, nome: `Estação ${DE[e.id][0]} ${e.nome}` }); for (const s of e.id === 'textang' ? [1, -1] : [e.lado]) { const q = this.cais(e, 0, s); n.lugar({ id: `est:${e.id}:${s}`, x: q.x, y: q.y, z: q.z, r: 12, texto: () => this.aviso(e, s), quando: () => !n.act && this.on, faz: () => this.horario(e) }); } }
    n.dica({ id: 'comboio', grupo: 'Andar na cidade', titulo: 'O comboio', txt: 'Liga o Bungo a Viana, com paragem na Textang e na Filda. Quando as portas abrirem, entra e senta-te à janela.', quando: () => !this.v && ESTACOES.some(e => hypot(e.x - g.player.pos.x, e.z - g.player.pos.z) < 26) });
  }
  guarda() { return { v: this.viagens, m: this.modo }; }
  carrega(o) { this.viagens = Number.isFinite(o?.v) ? max(0, o.v | 0) : 0; this.modo = [0, 1, 2].includes(o?.m) ? o.m : 0; }
  // Um ponto do cais: u metros ao longo da linha, do lado s
  cais(e, u, s, d = CAIS[e.id]) { const q = naLinha(e.s + u), l = hypot(q.tx, q.tz) || 1; return { x: q.x - q.tz / l * d * s, y: q.y + 0.94, z: q.z + q.tx / l * d * s, yaw: atan2(q.tz * s, -q.tx * s) }; }
  botao(on) { globalThis.document?.querySelector?.('#touch')?.classList?.toggle('vagao', on); }
  perto() { const P = this.g.player.pos, e = ESTACOES.reduce((p, q) => hypot(q.x - P.x, q.z - P.z) < hypot(p.x - P.x, p.z - P.z) ? q : p), c = this.cais(e, 0, e.id === 'textang' ? 1 : e.lado); return { x: c.x, z: c.z }; }
  sentidos(e) { return e.id === 'bungo' ? [1] : e.id === 'viana' ? [-1] : [1, -1]; }
  aviso(e, s) { const D = e.id === 'textang' ? [s] : this.sentidos(e), L = D.map(d => [d, proximo(ESTACOES.indexOf(e), d, this.T)]).sort((p, q) => p[1] - q[1])[0], x = PARA[ESTACOES[L[0] > 0 ? 3 : 0].id]; return L[1] < 1 ? `Comboio para ${x}: está cá` : `Comboio para ${x}: ${rel(L[1])}`; }
  horario(e) { const n = this.n, i = ESTACOES.indexOf(e); n.menu({ titulo: `Estação ${DE[e.id][0]} ${e.nome}`, sub: 'Linha de Luanda · Bungo, Textang, Filda, Viana', vivo: true, itens: () => [...this.sentidos(e).map(d => { const t = proximo(i, d, this.T); return { nome: `Para ${PARA[ESTACOES[d > 0 ? 3 : 0].id]}`, desc: t < 1 ? 'Está na estação. Corre!' : 'Espera no cais. As portas abrem sozinhas', valor: t < 1 ? 'Agora' : rel(t), fica: true, faz: () => {} }; }), { titulo: `O bilhete custa ${PRECO} Kz e paga-se à entrada. Serve até onde quiseres` }] }); }

  // ---------- Onde estão agora ----------
  antes(dt) {
    const g = this.g, n = this.n, A = g.comum?.agora ?? performance.now(), P = g.player.pos; if (this.T === undefined || abs(A - this.T) > 1200) this.T = A; else { this.T += dt * 1000; this.T += (A - this.T) * min(1, dt * 1.5); }
    /* numa corrida a rua é dos corredores: a linha pára e as cancelas ficam abertas */ this.on = !!this.v || !(g.fechada || n.act?.nome === 'corrida'); const far = LONGE[g.qname] || 480;
    for (const t of this.L) { const e = estado(t.k, this.T, t.e), q = naLinha(e.s, a); t.d = hypot(q.x - P.x, q.z - P.z); t.vis = this.on && !n.dentro && t.d < far + 30; if (!t.vis && this.v?.t !== t) continue; for (const c of t.C) this.poe(t, c); }
    this.fech.length = 0; for (const x of this.X) { x.f = this.on ? fechada(x.P.i, this.T) : 0; if (x.f > 0) this.fech.push(x.P); }
  }
  // Cada carruagem assenta em dois bogies, que seguem a linha
  poe(t, c) {
    const e = t.e, s = e.s + c.de, pt = (u, o) => { naLinha(u, o); const d = desvio(u, e.dir), l = hypot(o.tx, o.tz) || 1; o.x -= o.tz / l * d; o.z += o.tx / l * d; return o; }; pt(s + 4.8, a); pt(s - 4.8, b); const dx = (a.x - b.x) * c.si, dy = (a.y - b.y) * c.si, dz = (a.z - b.z) * c.si, w = min(1, abs(e.v) / 12), T = this.T / 1000;
    c.yaw = atan2(dx, dz); c.p.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); EU.set(-atan2(dy, hypot(dx, dz)), c.yaw, (sin(T * 2.1 + c.i * 1.7) * 0.006 + sin(T * 5.3 + c.i) * 0.0022) * w, 'YXZ'); c.q.setFromEuler(EU); c.p.y += sin(T * 7.1 + c.i * 2) * 0.004 * w; c.M.compose(c.p, c.q, UM); c.I.copy(c.M).invert();
  }
  trava(p, hx, hz, meio, vt) { for (const P of this.fech) { const dx = P.x - p.x, dz = P.z - p.z; if (abs(dx) > 70 || abs(dz) > 70) continue; const k = hx * P.ex + hz * P.ez; if (abs(k) < 0.6) continue; const s = k > 0 ? 1 : -1, al = (dx * P.ex + dz * P.ez) * s; if (abs(dx * P.ez - dz * P.ex) > P.hw + 2) continue; const d = al - (P.postes[s > 0 ? 0 : 1].dl + 1.3) - meio; if (d < -2.6 || d > 45) continue; vt = min(vt, sqrt(max(0, 5 * d))); } return vt; }

  update(dt) {
    const g = this.g, n = this.n; for (const t of this.L) { if (t.vis) { this.monta(t); this.portas(t); this.corpos(t); } for (const c of t.C) { if (c.o) c.o.visible = t.vis; if (!t.vis && c.rb) this.semCorpo(c); } }
    for (const x of this.X) this.passagem(x, dt); if ((this.te -= dt) < 0) { this.te = 0.5; this.espera(); } this.som(dt); this.bate(dt); this.gentes(dt); if (this.v) this.viaja(dt); else this.convida();
  }

  // ---------- As carruagens ----------
  monta(t) {
    if (t.C[0].o) return; const g = this.g, F = formas(); for (const c of t.C) { const o = c.o = new THREE.Group(), G = c.i === 1 ? F.meio : F.ponta, m = c.m = new THREE.Mesh(G.fechada, g.M.prop); c.G = G; o.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; c.luz = new THREE.Mesh(F.luz.meio, g.M.neon); o.add(m, c.luz); c.F = []; for (const s of [-1, 1]) for (const d of [-1, 1]) { const f = new THREE.Mesh(F.folhas[`${s}${d}`], g.M.prop); f.visible = false; f.s = s; f.d = d; o.add(f); c.F.push(f); } g.scene.add(o); }
  }
  portas(t) {
    const e = t.e, F = formas(), L = e.est === null ? 0 : ladoDe(ESTACOES[e.est], e.dir); for (const c of t.C) { c.o.matrix.copy(c.M); c.o.matrixWorldNeedsUpdate = true; const ab = e.est !== null, s = -L * c.si; if (c.ab !== ab) { c.ab = ab; c.m.geometry = ab ? c.G.aberta : c.G.fechada; for (const f of c.F) f.visible = ab; } if (ab) for (const f of c.F) f.position.z = f.s === s ? f.d * e.porta * 0.6 : 0; if (c.i !== 1) { const G = (c.i === 0) === (e.dir > 0) ? F.luz.frente : F.luz.tras; if (c.luz.geometry !== G) c.luz.geometry = G; } }
    const g = this.g; if (e.est !== null && t.d < 60) { const ab = e.porta > 0.02 && e.falta > 3, q = t.C[1].p; if (ab !== !!t.ab) { t.ab = ab; g.audio.toca?.(ab ? 'd_abre' : 'd_fecha', { v: 0.7, r: 0.8, x: q.x, y: q.y + 1.5, z: q.z, raio: 40 }); } } else t.ab = false;
  }
  corpos(t) {
    const W = this.g.phys.world, P = this.g.player.pos; for (const c of t.C) { const d = hypot(c.p.x - P.x, c.p.z - P.z), on = d < (c.rb ? 95 : 80); if (!on) { if (c.rb) this.semCorpo(c); continue; } t1.set(0, 2.25, 0).applyMatrix4(c.M); if (!c.rb) { c.rb = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(t1.x, t1.y, t1.z).setRotation(c.q)); W.createCollider(R.ColliderDesc.cuboid(LADO, 1.34, MEIA + (c.i === 1 ? 0 : 0.15)).setCollisionGroups(FG.STATIC).setFriction(0.4), c.rb); W.createCollider(R.ColliderDesc.cuboid(1.1, 0.42, MEIA - 0.2).setTranslation(0, -1.6, 0).setCollisionGroups(FG.STATIC).setFriction(0.4), c.rb); } else { c.rb.setNextKinematicTranslation(t1); c.rb.setNextKinematicRotation(c.q); } }
  }
  semCorpo(c) { this.g.phys.world.removeRigidBody(c.rb); c.rb = null; }
  // Quem estiver na linha leva com ele: o jogador cai para o lado, e quem anda a pé também
  bate() {
    const g = this.g, J = g.player; for (const t of this.L) { const v = t.e.v; if (!t.vis || abs(v) < 2 || t.d > 70 || this.v?.t === t) continue; for (const c of t.C) { if (hypot(c.p.x - J.pos.x, c.p.z - J.pos.z) > 10) continue; const q = t1.copy(J.pos).applyMatrix4(c.I); if (abs(q.x) < LADO + 0.14 && abs(q.z) < MEIA + 0.75 && q.y > -1.2 && q.y < 3.3 && !J.car && J.st === 'foot' && !J.guia && !g.dying && !g.cut) { const l = q.x >= 0 ? 1 : -1, k = min(9, abs(v) * 0.55), s = sin(c.yaw), z = cos(c.yaw), d = sign(v) * c.si; J.pos.x += z * l * (LADO + 0.5 - abs(q.x)); J.pos.z -= s * l * (LADO + 0.5 - abs(q.x)); g.audio.golpe?.('corpo', 1, J.pos.x, J.pos.y, J.pos.z); J.cam.shake = 1.6; J.hurt(clamp(abs(v) * 3.4, 12, 58)); if (J.health > 0) J.ragdoll(new THREE.Vector3(s * d * k + z * l * 3.4, 2.6, z * d * k - s * l * 3.4), null, { zona: 'tronco' }); return; } } }
  }

  // ---------- As cancelas ----------
  passagem(x, dt) {
    const g = this.g, P = x.P, J = g.player.pos, d = hypot(P.x - J.x, P.z - J.z), on = d < 210; if (!on) { if (x.o) { x.o.forEach(o => o.removeFromParent()); x.o = null; } return; } const f = x.f, S = formas(), G = this.geo ||= { l: lampada(), v: {} };
    if (!x.o) { x.o = []; x.A = P.postes.map(p => { const k = p.comp.toFixed(1), o = new THREE.Group(), m = new THREE.Mesh(G.v[k] ||= vara(p.comp), g.M.prop), L = [-1, 1].map(s => { const q = new THREE.Mesh(G.l, g.M.neon); q.position.set(s * 0.25, 2.16, 0.1); q.visible = false; o.add(q); return q; }); m.castShadow = true; m.position.set(0, 0.98, 0.31); o.position.set(p.x, p.y, p.z); o.rotation.y = p.yaw; o.add(m); g.scene.add(o); x.o.push(o); return { m, L, p, a: f > 5 ? 0 : 1.32, q: 0 }; }); }
    const T = this.T / 1000, bl = T % 1.1 < 0.55 ? 0 : 1; for (const A of x.A) { A.q = max(0, A.q - dt); /* quem passa com a cancela em baixo leva-a à frente */ const K = g.player.car; if (K && f > 3 && A.a < 0.5 && !A.q && K.speed > 1.5 && d < 40) { const X = K.pos.x - A.p.x, Z = K.pos.z - A.p.z, s = sin(A.p.yaw), z = cos(A.p.yaw), lx = X * z - Z * s, lz = X * s + Z * z; if (lx < 0.4 && lx > -A.p.comp - 0.6 && abs(lz - 0.3) < K.S.L / 2 + 0.1) { A.q = 9; g.audio.toca?.('d_bate', { v: 0.8, x: K.pos.x, y: K.pos.y + 1, z: K.pos.z, raio: 40 }); g.fx.sparks?.(t1.set(A.p.x - z * 2, A.p.y + 1, A.p.z + s * 2), 5); } }
      const quer = A.q ? 1.12 + sin(A.q * 7) * 0.05 * max(0, A.q - 7) : f > 2.6 ? 0 : 1.32, v = A.q ? 5 : 0.62; A.a += clamp(quer - A.a, -v * dt, v * dt); A.m.rotation.z = -A.a; for (let i = 0; i < 2; i++) A.L[i].visible = f > 0 && i === bl; }
    if (f > 0 && d < 80 && bl !== x.bl) { x.bl = bl; g.audio.toca?.('o_toque', { v: f < 14 ? 0.42 : 0.2, r: bl ? 1.7 : 1.5, x: P.postes[0].x, y: P.postes[0].y + 2.4, z: P.postes[0].z, raio: 34 }); } if (f > 0 && d < 130) this.apeados(P, dt); if (f > 8 && x.li !== true) { x.li = true; if (d > 90) g.traffic.desocupa?.(P.x, P.z, P.hw); } else if (!f) x.li = false;
  }
  // Quem vai a pé pára antes dos carris enquanto o comboio não passa
  apeados(P) { const L = this.g.peds.emRedor(P.x, P.z, 17, this.W); for (const e of L) { if (e.st !== 'walk' || e.sala || e.keep) continue; const q = perto(e.pos.x, e.pos.z, 6); if (!q || q.d < 1.9 || q.d > 3.8) continue; const o = naLinha(q.s, a), l = hypot(o.tx, o.tz) || 1, rx = -o.tz / l * q.lado, rz = o.tx / l * q.lado; if (sin(e.yaw) * rx + cos(e.yaw) * rz < -0.2) { e.st = 'idle'; e.t = 0; e.wt = 3.5; } } }

  // ---------- O som ----------
  som(dt) {
    const g = this.g, A = g.audio; if (!A?.ok) return; let m = null; for (const t of this.L) if (t.vis && (!m || t.d < m.d)) m = t; const c = g.camera.position; let v = 0, r = 0.7, q = null; if (m && m.d < 190) { let d = 1e9; for (const k of m.C) { const h = k.p.distanceTo(c); if (h < d) { d = h; q = k.p; } } const sp = abs(m.e.v), dentro = this.v?.t === m && this.modo !== 2; v = (dentro ? 0.34 : 0.8 * (1 - smooth(6, 150, d))) * (0.16 + 0.84 * min(1, sp / 13)); r = 0.5 + sp * 0.028; this.laco ||= A.laco('l_maquina', 'lowpass', 900, 0.3, A.out); this.laco.corte(dentro ? 420 : 700 + 1400 * (1 - smooth(4, 70, d)));
      /* as juntas dos carris */ if (sp > 1.5 && d < 60 && (this.tc = (this.tc || 0) - dt * sp) < 0) { this.tc = this.jun ? 10.4 : 2.1; this.jun = !this.jun; A.toca?.('m_estalo', { v: dentro ? 0.16 : 0.34, r: 0.62 + (this.jun ? 0 : 0.06), x: q.x, y: q.y, z: q.z, raio: 38 }); } } this.laco?.vol(v, 0.2); this.laco?.vel(r, 0.3); this.laco?.poupa?.(dt);
    for (const t of this.L) { const e = t.e, s0 = t.s0 ?? e.s, f0 = t.f0 ?? 9; t.s0 = e.s; t.f0 = e.falta; if (!t.vis || t.d > 330) continue; const p = t.C[e.dir > 0 ? 0 : 2].p; if (e.est !== null) { if (f0 > 1.2 && e.falta <= 1.2) this.apita(p, 1); continue; } for (const P of PASSAGENS) { const d = (P.s - e.s) * e.dir - 24, d0 = (P.s - s0) * e.dir - 24; if (d <= 95 && d0 > 95) this.apita(p, 2); } }
  }
  apita(p, n) { for (let i = 0; i < n; i++) this.g.audio.toca?.('f_navio', { v: 0.42, r: i ? 2.5 : 2.3, x: p.x, y: p.y + 3, z: p.z, raio: 130, quando: i * 0.75 }); }

  // ---------- Quem anda de comboio ----------
  espera() { // nos cais, de dia
    const n = this.n, g = this.g, J = g.player.pos, h = g.sky.hour, dia = h > 5.4 && h < 20.5; for (const e of ESTACOES) { const d = hypot(e.x - J.x, e.z - J.z), k = 'ge' + e.id; if (d < 120 && dia && !n.dentro && !this[k]) { const L = [], S = e.id === 'textang' ? [1, -1] : [e.lado]; for (const s of S) for (const [u, o] of [[-12.3, 0.4], [-6.1, -0.5], [-5.2, 0.1], [0.4, 0.2], [6.6, -0.4], [12.6, 0.3], [13.4, -0.4]]) { const c = this.cais(e, u, s, CAIS[e.id] + o - 0.5); L.push([c.x, c.y, c.z, c.yaw + sin(u * 7) * 0.5]); } const o = this.cais(e, 0, S[0]); this[k] = n.m.gente?.grupo?.({ id: 'cais:' + e.id, x: o.x, z: o.z, y: o.y, raio: 16, lugares: L, pose: 'olha', forca: 0.35, folga: 0.6, looks: GENTE, quando: () => true }) || null; } else if (this[k] && (d > 160 || !dia || n.dentro)) { this[k].fecha?.(); this[k].tira?.(); this[k] = null; } }
  }
  gentes(dt) { // sentados na carruagem do meio do comboio que estiver ao pé
    const g = this.g, n = this.n, P = this.passag, t = this.L.find(q => q.vis && q.d < (P.length ? 75 : 48)); if (P.length && (!t || P[0].t !== t || P.some(q => q.e.gone))) { for (const q of P.splice(0)) if (!q.e.gone) g.peds.remove(q.e); } if (!t) return;
    if (!P.length && (this.tp -= dt) < 0) { this.tp = 0.7; const N = { movel: 3, baixa: 4 }[g.qname] ?? 6, Q = GENTE.slice(0, N); let ok = true; for (const l of Q) if (!temMalha(l)) ok = false; if (ok) { const c = t.C[1], S = [[1, -1, 0], [4, -1, 0], [0, 1, 0], [5, 1, 1], [1, 1, 1], [4, 1, 0]]; Q.forEach((look, i) => { const [r, s, meio] = S[i], [z, d] = BANCOS[r], x = s * (meio ? 0.68 : JANELA); t1.set(x, CHAO, z).applyMatrix4(c.M); const yaw = c.yaw + (d > 0 ? 0 : PI), e = g.peds.spawn({ pos: { x: t1.x, y: t1.y, z: t1.z }, look, set: { yaw, keep: true, fixo: true, chao: true, fica: true, senta: 0.4, intocavel: true, semCesto: true, semChapeu: true } }); if (e) { const q = { t, e, x, z, d, sem: i * 1.7 }; e.ia = () => ({ tx: 0, tz: 0, sp: 0, yaw: q.yaw ?? yaw, livre: true }); e.parado = POSE.senta; e.gesto?.(POSE.senta, 1e9); P.push(q); } }); } }
    for (const q of P) { const c = t.C[1], e = q.e; t1.set(q.x, CHAO, q.z).applyMatrix4(c.M); e.pos.x = t1.x; e.pos.y = t1.y; e.pos.z = t1.z; q.yaw = e.yaw = c.yaw + (q.d > 0 ? 0 : PI); const r = e._b?.root; if (r) { r.position.set(t1.x, t1.y - (e.senta || 0), t1.z); r.rotation.y = e.yaw; } }
  }

  // ---------- A viagem ----------
  // A porta mais perto do jogador, do lado do cais, num comboio parado
  convida() {
    const g = this.g, n = this.n, J = g.player; if (n.act || n.dentro || J.car || J.st !== 'foot' || g.cut || g.dying || g.missions.run) return; for (const t of this.L) { const e = t.e; if (!t.vis || t.d > 45 || e.est === null || e.porta < 0.7 || e.falta < 4.2) continue; const L = ladoDe(ESTACOES[e.est], e.dir); let m = null; for (const c of t.C) { const s = -L * c.si, q = t1.copy(J.pos).applyMatrix4(c.I); if (abs(q.y - 0.95) > 0.6) continue; for (const D of PORTAS) { const d = hypot(q.x - s * (LADO + 0.4), q.z - D); if (d < 4.4 && (!m || d < m.d)) m = { d, c, D, s }; } }
      if (m && n.accao('comboio:entra', `Entrar no comboio · ${PRECO} Kz`, { d: 0.05 })) { if (g.police.level > 0) return void g.hud.toast('Com a polícia atrás de ti, o revisor não te deixa entrar', 'alerta'); this.entra(t, m.c, m.D, m.s); return; } }
  }
  entra(t, c, D, s) {
    const g = this.g, n = this.n, J = g.player; if (this.v || !n.paga(PRECO, 'Bilhete de comboio')) return; if (!n.comeca('comboio', m => this.larga(m))) return; const q = t1.copy(J.pos).applyMatrix4(c.I), d = t.e.dir * c.si, r = d > 0 ? BANCOS[2] : BANCOS[3], sx = c.si; /* a janela do lado do mar */
    J.exit?.(); J.largaCoisa?.(); n.m.armas?.escolhe?.('maos', true); J.danca = false; J.vel.set(0, 0, 0); J.vy = 0; J.air = 0; J.capsula(true); const v = this.v = { t, c, d, r, sx, D, s, fase: 'anda', x: q.x, y: q.y, z: q.z, yaw: wrapAngle(J.yaw - c.yaw), sp: 0, w: 0, i: 0, vy: atan2(sx * 0.88, -d * 0.48), vp: 0.1, tt: 0 };
    v.L = [[s * (LADO + 0.5), D], [s * 0.7, D], [0, D - sign(D - r[0]) * 0.5], [0, r[0] + d * 0.46], [sx * JANELA, r[0] + d * 0.46]]; /* a câmara fica no cais a ver entrar e só depois passa para dentro */ v.fora = true; v.c0 = t2.copy(g.camera.position).applyMatrix4(c.I).toArray(); v.a0 = null;
    J.guia = k => this.corpo(k); n.vista = (cam, k) => this.olho(cam, k); g.hud.hint('<b>C</b> muda a vista. Em cada estação, <b>E</b> para sair', 7, 'O botão da câmara, em cima, muda a vista. Podes sair em qualquer estação'); this.botao(true); this.viagens++; g.stats.comboio = (g.stats.comboio || 0) + 1; n.avisa?.('comboio', t.e.est);
  }
  // O corpo de quem viaja, nas medidas da carruagem
  corpo(dt) {
    const g = this.g, J = g.player, v = this.v; if (!v) return; const c = v.c; let sp = 0; if (v.fase === 'anda' || v.fase === 'sai') { const q = v.L[v.i], dx = q[0] - v.x, dz = q[1] - v.z, l = hypot(dx, dz), u = v.i === v.L.length - 1; if (l < (u ? 0.05 : 0.16)) { v.i++; if (v.i >= v.L.length) { if (v.fase === 'anda') { v.fase = 'senta'; v.tt = 0; } else { v.fim = true; } } } else { sp = u ? min(1.9, l * 5 + 0.4) : 1.9; const m = min(l, sp * dt); v.x += dx / l * m; v.z += dz / l * m; if (l > 0.12) v.yaw = dampAngle(v.yaw, atan2(dx, dz), 9, dt); } }
    else if (v.fase === 'senta') { v.tt += dt; v.yaw = dampAngle(v.yaw, v.d > 0 ? 0 : PI, 9, dt); if (v.tt > 0.35) { v.w = min(1, v.w + dt / 0.75); v.z = damp(v.z, v.r[0], 5, dt); } if (v.w >= 1) { v.fase = 'viaja'; v.z = v.r[0]; } }
    else if (v.fase === 'levanta') { v.w = max(0, v.w - dt / 0.6); v.z = damp(v.z, v.r[0] + v.d * 0.46, 5, dt); if (v.w <= 0) { v.fase = 'sai'; v.i = 0; } }
    const fora = abs(v.x) > LADO + 0.02; v.y = damp(v.y, fora ? 0.93 : CHAO, 16, dt); t1.set(v.x, v.y, v.z).applyMatrix4(c.M); J.pos.copy(t1); J.yaw = c.yaw + v.yaw; J.speed = 0; v.sp = damp(v.sp, sp, 12, dt); if (v.sp > 0.4 && (v.pe = (v.pe || 0) + v.sp * dt) > 0.75) { v.pe = 0; g.audio.step?.(); } J.mostra(dt, { speed: v.sp, firme: v.w > 0, sit: v.w > 0.3 /* sentado, os pés não ficam presos ao chão da rua */ }); const B = J.b, w = smooth(0, 1, v.w); if (w > 0) noCorpo(B, POSE.senta, w, g.time, 0.3); B.root.position.y -= w * 0.4; B.root.visible = !(this.modo === 1 && v.fase === 'viaja');
    /* o corte, à porta: para dentro quando entra, para o cais quando sai */ if (v.fora && v.fase === 'anda' && abs(v.x) < 1.05) v.fora = false; else if (!v.fora && v.fase === 'sai' && abs(v.x) > LADO - 0.25) this.saiCam(v);
  }
  // De que ponto do cais se vê sair: ao comprido, do lado com mais espaço, onde a câmara de sempre pega sem salto
  saiCam(v) { const g = this.g, z = v.L[v.L.length - 1][1], x = v.L[v.L.length - 1][0]; let m = -1; for (const k of [1, -1]) { t1.set(x, 2.5, z).applyMatrix4(v.c.M); t2.set(x, 2.6, z - k * 3.4).applyMatrix4(v.c.M); t3.copy(t2).sub(t1); const l = t3.length(); t3.divideScalar(l); const h = g.phys.cast(t1.x, t1.y, t1.z, t3.x, t3.y, t3.z, l + 0.3, FG.RAY_CAM), d = h ? h.timeOfImpact - 0.3 : l; if (d > m + 0.2) { m = d; v.c0 = [x, 2.62, z - k * d]; } } v.fora = true; v.a0 = null; }
  viaja() {
    const g = this.g, n = this.n, v = this.v, e = v.t.e, J = g.player; if (v.fim || g.dying || J.guia === null || J.st !== 'foot' || J.car) return void n.acaba(v.fim ? 'saiu' : 'caiu'); const E = e.est === null ? null : ESTACOES[e.est];
    if (v.fase === 'viaja' && E && e.porta > 0.7 && e.falta > 3.6 && n.accao('comboio:sai', `Sair ${DE[E.id][1]} ${E.nome}`, { d: 0.05 })) { const s = -ladoDe(E, e.dir) * v.c.si, D = PORTAS.reduce((p, q) => abs(q - v.z) < abs(p - v.z) ? q : p); v.L = [[0, v.r[0] + v.d * 0.46], [0, D - sign(D - v.r[0]) * 0.5], [s * 0.6, D], [s * (LADO + 1.15), D]]; v.fase = 'levanta'; }
    const q = floor(this.T / 500); if (q !== this.tq) { this.tq = q; g.hud.objective(E ? `${E.nome} · parte daqui a ${rel(e.falta)}` : `Próxima estação: ${ESTACOES[e.prox].nome} · ${rel(e.chega)}`, 'Comboio'); } if (g.sky.lampOn > 0.3 || g.sky.hour < 6 || g.sky.hour > 18.2) for (const z of [-3.6, 3.4]) { t1.set(0, 2.7, z).applyMatrix4(v.c.M); g.fx.luz(t1.x, t1.y, t1.z, 5.5, [1, 0.94, 0.8], 0.1); }
  }
  larga(m) {
    const g = this.g, J = g.player, v = this.v; this.v = null; this.n.vista = null; this.botao(false); this.tq = null; g.hud.objective(''); J.guia = null; J.b.root.visible = true; J.b.root.rotation.set(0, J.yaw, 0); if (!v) return; const cam = t2.copy(g.camera.position); if (m !== 'saiu' && J.st === 'foot') { const e = ESTACOES.reduce((p, q) => abs(q.s - v.t.e.s) < abs(p.s - v.t.e.s) ? q : p), c = this.cais(e, 0, e.id === 'textang' ? 1 : e.lado); if (!g.dying) J.place(c.x, c.y + 0.03, c.z, c.yaw); else J.capsula(false); } else if (J.st === 'foot') { const y = J.yaw; J.place(J.pos.x, J.pos.y + 0.03, J.pos.z, y); J.cam.yaw = atan2(J.pos.x - cam.x, J.pos.z - cam.z); J.cam.pitch = 0.16; } J.cam.t = null; J.ocupado = g.time + 0.4;
  }
  // A câmara: atrás de quem entra e sai; sentado, dentro da carruagem, à janela ou por fora
  olho(c, dt) {
    const g = this.g, v = this.v, I = g.input, J = g.player; if (!v) return; const m4 = v.c.M; let [lx, ly] = I.look(); if (g.menuOpen || g.cut) lx = ly = 0; if (!g.menuOpen && I.pressed('KeyC')) { this.modo = (this.modo + 1) % 3; g.hud.hint(VISTAS[this.modo], 1.8, VISTAS[this.modo]); v.vp = this.modo === 2 ? 0.22 : this.modo ? 0 : 0.1; if (this.modo === 2) v.vy = v.d > 0 ? -2.5 * v.sx : -0.65 * v.sx; else v.vy = this.modo ? atan2(v.sx, v.d * 0.55) : atan2(v.sx * 0.88, -v.d * 0.48); } v.vy -= lx; v.vp = clamp(v.vp + ly, -0.7, 1.1); c.up.set(0, 1, 0);
    const w = smooth(0, 1, v.w), hx = v.x, hy = v.y + 1.5 - w * 0.4, hz = v.z; J.cam.idle = 0; let fov = 62; c.near = 0.1;
    if (this.modo === 2 && v.fase === 'viaja') { const cp = cos(v.vp), y = v.c.yaw + v.vy, d = 15 * clamp(I.zoom || 1, 0.6, 1.8); t1.set(0, 2.3, 0).applyMatrix4(m4); t3.set(-sin(y) * cp, sin(v.vp), -cos(y) * cp); const h = g.phys.cast(t1.x + t3.x * 3.4, t1.y + t3.y * 3.4 + 0.6, t1.z + t3.z * 3.4, t3.x, t3.y, t3.z, d - 3.4, FG.RAY_CAM), D = h ? max(5, 3.2 + h.timeOfImpact) : d; v.D = v.D ? D < v.D ? D : damp(v.D, D, 2, dt) : D; c.position.copy(t1).addScaledVector(t3, v.D); const gy = g.city.base(c.position.x, c.position.z) + 0.5; if (c.position.y < gy) c.position.y = gy; c.lookAt(t1); c.near = 0.22; J.cam.yaw = y; }
    else if (this.modo === 1 && v.fase === 'viaja') { const p = clamp(v.vp, -0.7, 0.8), cp = cos(p); const ex = hx + v.sx * 0.12; t1.set(ex, hy + 0.06, hz + v.d * 0.1).applyMatrix4(m4); t2.set(ex + sin(v.vy) * cp, hy + 0.06 - sin(p), hz + v.d * 0.1 + cos(v.vy) * cp).applyMatrix4(m4); c.position.copy(t1); c.lookAt(t2); c.near = 0.06; fov = g.tel ? 64 : 70; J.cam.yaw = v.c.yaw + v.vy; }
    else if (v.fora) { /* do cais: quieta, só roda para acompanhar quem entra ou sai */ t1.set(v.c0[0], v.c0[1], v.c0[2]).applyMatrix4(m4); t2.set(hx, hy - 0.1, hz).applyMatrix4(m4); c.position.copy(t1); const A = v.a0 ||= v.fase === 'anda' ? c.getWorldDirection(V()).multiplyScalar(t1.distanceTo(t2)).add(t1) : t2.clone(); A.x = damp(A.x, t2.x, 7, dt); A.y = damp(A.y, t2.y, 7, dt); A.z = damp(A.z, t2.z, 7, dt); c.lookAt(A); J.cam.yaw = atan2(A.x - t1.x, A.z - t1.z); }
    else { /* de dentro: à volta de quem vai na carruagem, sem sair da caixa */ const p = clamp(v.vp, -0.05, 0.55), cp = cos(p), dx = -sin(v.vy) * cp, dy = sin(p), dz = -cos(v.vy) * cp, B = [1.2, 2.86, v.c.i === 1 ? 7.1 : 5.3]; let D = 2.6; if (dx) D = min(D, ((dx > 0 ? B[0] : -B[0]) - hx) / dx); if (dy) D = min(D, dy > 0 ? (B[1] - hy) / dy : (1.95 - hy) / dy); if (dz) D = min(D, ((dz > 0 ? B[2] : -7.1) - hz) / dz); D = max(0.45, D); v.Dd = v.Dd ? damp(v.Dd, D, D < v.Dd ? 14 : 3, dt) : D; D = min(v.Dd, D + 0.25); t1.set(hx + dx * D, hy + dy * D + 0.05, hz + dz * D).applyMatrix4(m4); t2.set(hx + sin(v.vy), hy - 0.02, hz + cos(v.vy)).applyMatrix4(m4); c.position.copy(t1); c.lookAt(t2); fov = 68; J.cam.yaw = v.c.yaw + v.vy; }
    g.camYaw = J.cam.yaw; if (abs(c.fov - fov) > 0.05) c.fov = damp(c.fov, fov, 6, dt); c.updateProjectionMatrix();
  }
}
const EU = new THREE.Euler(), UM = new THREE.Vector3(1, 1, 1);
