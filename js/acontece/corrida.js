// Corrida de rua: uma volta fechada às ruas à volta de um sítio, a mesma para toda a gente (js/veiculos/circuito.js). Ao pé do arco aos
// quadrados entra-se na grelha com o carro que se tiver, ou com um emprestado. Quem lá estiver na mesma altura parte ao mesmo tempo, com as
// mesmas luzes; sem mais ninguém, corre-se contra o relógio. Conta o melhor tempo de cada um.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { R, G } from '../physics.js';
import { Vehicle } from '../vehicle.js';
import { coresDe } from '../carros/modelos.js';
import { PLACES } from '../mapa.js';
import { SITIOS, cifra } from '../comum.js';
import { em } from '../gente/moveis.js';
import { clamp, fmtKz } from '../util.js';
import { volta } from '../veiculos/circuito.js';

const { hypot, round, floor, ceil, min, max, abs, sin, cos, atan2 } = Math, F = 6, COMPRIDA = 1500, PASSO = 140, ESPERA = 11, EMPRESTA = ['rua', 'sport', 'brisa', 'cupe'], RITMO = [20, 15.5, 10.5], PAGA = [1, 0.65, 0.35], MEDALHA = ['ouro', 'prata', 'bronze'];
export const tempo = s => `${floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
const LARANJA = '#f0652f', BRANCO = '#f7f1e3', PRETO = '#17130f';
// Uma seta «›» numa chapa virada para +z; m = 1 aponta para a direita de quem a vê, −1 para a esquerda
const seta = (g, x, m, cor) => { const h = 0.36, r = 0.34, t = 0.3, f = L => { const Q = L.map(([a, b]) => [(x + a) * m, b, 0.05]); if (m < 0) Q.reverse(); g.quad(...Q, [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], cor); }; f([[r, 0], [r + t, 0], [t, h], [0, h]]); f([[0, -h], [t, -h], [r + t, 0], [r, 0]]); };

export class Corrida {
  constructor(M, e, o) { this.M = M; this.g = M.g; this.e = e; this.h = cifra(e.i); this.s = o?.s | 0; this.pago = o?.p | 0; this.cedo = true; this.it = this.prepara(); this.st = ''; this.S = 0; this.k = 0; this.gr = 0; this.luzN = -1; }

  // ---------- O percurso ----------
  // No sítio marcado; se à volta não houver ruas para uma volta normal, mais pequena ou maior; se nem isso, no sítio público mais perto
  *prepara() {
    const g = this.g, e = this.e, s = this.h % 100 / 15, C = [[e.x, e.z, COMPRIDA], [e.x, e.z, 950], [e.x, e.z, 2300], ...SITIOS.map(k => PLACES[k]).sort((a, b) => hypot(a.x - e.x, a.z - e.z) - hypot(b.x - e.x, b.z - e.z)).slice(0, 3).map(p => [p.x, p.z, COMPRIDA])]; let L = null;
    for (const [x, z, t] of C) if ((L = yield* volta(g, x, z, t, s))) break; if (!L) { this.mau = true; return; }
    /* a partida fica uns 36 metros à frente do começo da linha, para a grelha caber toda na rua, e longe dos cruzamentos */
    const recto = i => { const a = L[i - 3], b = L[i], c = L[i + 3], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; return u[0] * v[0] + u[1] * v[1] > 0.97 * hypot(...u) * hypot(...v); }, so = Array.from({ length: 40 }, (_, i) => i + 6).find(i => i < L.length - 6 && recto(i) && recto(i - 3) && !g.city.nodes.some(n => abs(n.x - L[i][0]) < 17 && abs(n.z - L[i][1]) < 17)) ?? 6, P = this.P = [...L.slice(so), ...L.slice(0, so)], rd = g.traffic.roads, larg = (x, z) => { const E = rd.nearestEdge(x, z); return E && E.d < 8 ? E.e.hw : 6; }, [x, z] = P[0], [dx, dz] = this.rumo(0); this.tam = P.length * F;
    this.q = { x, z, y: g.city.ground(x, z), yaw: atan2(dx, dz), s: dx, c: dz, W: larg(x, z) + 1.1 }; yield;
    const n = max(6, round(this.tam / PASSO)); this.C = []; for (let i = 1; i <= n; i++) { const [a, b] = P[round(i / n * P.length) % P.length]; this.C.push({ x: a, z: b, y: g.city.ground(a, b), r: max(9.5, larg(a, b) + 2.5) }); } this.n = n * this.e.q;
    this.lim = RITMO.map(v => 5 + this.tam * this.e.q / v); this.corta = (this.lim[1] + ESPERA + 6) * 1000; yield;
    /* chapas com setas nas curvas apertadas, do lado de fora */
    this.setas = []; const N = P.length; for (let i = 3; i < N; i++) { const [ax, az] = this.rumo(i - 3), [bx, bz] = this.rumo(i + 1), k = ax * bx + az * bz; if (k > 0.72) continue; let j = i, m = k; for (let u = i + 1; u < min(N, i + 5); u++) { const A = this.rumo(u - 3), B = this.rumo(u + 1), v = A[0] * B[0] + A[1] * B[1]; if (v < m) { m = v; j = u; } } const A = this.rumo(j - 3), B = this.rumo(j + 1), [px, pz] = P[j], ox = A[0] - B[0], oz = A[1] - B[1], l = hypot(ox, oz) || 1, D = (larg(px, pz) + 1.6) * 1.25, p = g.city.acha(px + ox / l * D, pz + oz / l * D, 1, 5, 0.2); if (p) this.setas.push({ x: p.x, z: p.z, y: p.y, yaw: atan2(-A[0], -A[1]), m: A[0] * B[1] - A[1] * B[0] > 0 ? 1 : -1 }); i = j + 4; yield; }
    this.M.marcaJ();
  }
  rumo(i) { const P = this.P, N = P.length, a = P[(i + N) % N], b = P[(i + 2 + N) % N], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  // O ponto da linha a d metros antes da partida
  tras(d) { const P = this.P, N = P.length, u = d / F, i = floor(u), f = u - i, a = P[(N * 2 - i) % N], b = P[(N * 2 - i - 1) % N], r = this.rumo(N - i - 1); return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, r }; }
  // Lugar na grelha: um de cada lado, desencontrados
  lugar(k) { const p = this.tras(5.5 + k * 3.9), o = (k % 2 ? 1 : -1) * min(2.3, this.q.W * 0.32); return { x: p.x - p.r[1] * o, z: p.z + p.r[0] * o, yaw: atan2(p.r[0], p.r[1]) }; }

  // ---------- O arco e as setas ----------
  monta() {
    const g = this.g, q = this.q, b = new GB(), o = col(LARANJA), w = col(BRANCO), p = col(PRETO), W = q.W, cw = 2 * W / max(16, round(2 * W / 0.62)), T = min(3.6, W * 0.45);
    em(b, 0, 0, q.yaw, () => {
      for (const s of [-1, 1]) { b.cbox(s * W, 2.7, 0, 0.42, 6.6, 0.42, o); for (const y of [0.55, 1.75, 2.95, 4.15]) b.cbox(s * W, y, 0, 0.44, 0.5, 0.44, w); b.cbox(s * W, 0.1, 0, 0.95, 0.3, 0.95, p); }
      for (let i = 0; i * cw < 2 * W - 0.01; i++) for (let j = 0; j < 2; j++) { const x = -W + (i + 0.5) * cw, c = (i + j) % 2 ? w : p; if (abs(x) + cw / 2 > T + 0.05) b.cbox(x, 5.42 + j * 0.55, 0, cw, 0.55, 0.2, c); if (abs(x) < W - 1.1) b.top(x - cw / 2, -0.55 + j * 0.55, x + cw / 2, j * 0.55, 0.05, c); }
      b.cbox(0, 5.695, 0, T * 2, 1.24, 0.26, o); b.cbox(0, 4.78, 0, 2.1, 0.52, 0.3, p);
    });
    for (const s of this.setas) em(b, s.x - q.x, s.z - q.z, s.yaw, () => { b.cbox(0, 1.55, 0, 3.1, 1.12, 0.07, w); b.cbox(0, 1.55, -0.02, 3.24, 1.26, 0.05, p); for (const x of [-1.15, 1.15]) b.cbox(x, 0.5, -0.05, 0.09, 1.1, 0.09, p); em(b, 0, 0, 0, () => { for (const x of [-1.17, -0.32, 0.53]) seta(b, x, s.m, o); }, 1.55); }, s.y - q.y);
    const m = this.arco = new THREE.Mesh(b.build(), g.M.prop); m.position.set(q.x, q.y, q.z); m.castShadow = true; g.scene.add(m);
    /* letreiro, dos dois lados */
    const c = document.createElement('canvas'); c.width = 512; c.height = 80; const x = c.getContext?.('2d'); if (x) { x.fillStyle = LARANJA; x.fillRect(0, 0, 512, 80); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 58px "Lilita One",sans-serif'; x.fillText('CORRIDA DE RUA', 256, 44, 480); const t = this.tex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const mt = this.mt = new THREE.MeshLambertMaterial({ map: t }), pl = new THREE.PlaneGeometry(T * 2 - 0.1, 1.1); this.letra = [0, 1].map(k => { const l = new THREE.Mesh(pl, mt); l.position.set(0, 5.695, k ? 0.14 : -0.14).applyAxisAngle(new THREE.Vector3(0, 1, 0), q.yaw); l.rotation.y = q.yaw + (k ? 0 : Math.PI); m.add(l); return l; }); }
    /* as três luzes da partida */
    const s = new GB(); for (const k of [1, 0, -1]) for (const z of [-0.17, 0.17]) s.sphere(k * 0.62, 4.78, z, 0.2, 0.2, 0.09, [1, 1, 1], null, 12, 8); const l = this.luzes = new THREE.Mesh(s.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); l.rotation.y = q.yaw; m.add(l); this.luz(0);
    const B = this.corpo = g.phys.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(q.x, q.y, q.z).setRotation({ x: 0, y: sin(q.yaw / 2), z: 0, w: cos(q.yaw / 2) })); for (const s of [-1, 1]) g.phys.world.createCollider(R.ColliderDesc.cuboid(0.24, 3.2, 0.24).setTranslation(s * W, 3, 0).setCollisionGroups(G.STATIC), B);
  }
  // n luzes vermelhas acesas; 4 = todas verdes
  luz(n) { if (n === this.luzN && this.pintou) return; this.luzN = n; this.pintou = true; const a = this.luzes?.geometry.attributes.color; if (!a) return; const v = a.count / 6; for (let i = 0; i < a.count; i++) { const k = floor(i / v / 2), c = n === 4 ? [0.12, 1, 0.25] : k < n ? [1, 0.09, 0.04] : [0.09, 0.03, 0.03]; a.setXYZ(i, ...c); } a.needsUpdate = true; }

  // ---------- Entrar, esperar pela partida, correr ----------
  get aberta() { const T = this.g.comum.agora; return !!this.q && T >= this.e.t0 && T < this.e.t1 - this.corta; }
  // Os que estão na mesma partida: S é o segundo em que partem, contado do começo do acontecimento
  pares(S) { return [...this.g.rede.amigos.values()].filter(a => a.ev?.[0] === this.M.cod && a.ev[1] > 0 && (S === undefined ? !a.ev[2] : a.ev[1] === S)); }
  update(dt) {
    const g = this.g, n = g.n; if (this.it) { const t = performance.now(); let r; do r = this.it.next(); while (!r.done && performance.now() - t < 2.5); if (r.done) this.it = null; return; } if (!this.q) return; const q = this.q, D = hypot(q.x - g.focus.x, q.z - g.focus.z); if (!this.arco && D < 420) this.monta();
    if (this.verde && g.time > this.verde) { this.verde = 0; this.luz(0); }
    if (this.st) return this.corre(dt); if (D > 34 || !this.aberta || n.act || g.missions.run || !n.livre({ carro: true, sala: false })) return; const c = g.player.car; if (c && (c.boat || c.remoto || c.driver !== 'player' || c.dead)) return;
    const u = this.vivo(); if (n.accao('corrida', c || u ? 'Entrar na corrida' : 'Entrar na corrida, com carro emprestado', { tecla: 'G', d: 0.6 })) this.entra(c || u);
  }
  // O carro que já lhe emprestaram, se ainda andar
  vivo() { const v = this.emp; return v && !v.removed && !v.dead && v.health > 25 && !(v.driver && v.driver !== 'player') ? v : null; }
  entra(v) { const g = this.g; if (!g.n.comeca('corrida', m => this.fim(m))) return; g.missions.endTaxi?.(); g.player.preso = true; g.player.grelha = true; /* até à partida, os carros dos outros não chocam com o meu */ g.fade(1); this.st = 'poe'; this.t = 0; this.v = v; this.semCarro = 0; }
  poe() {
    const g = this.g, p = g.player, c = g.city; for (let d = 4; d < 40; d += 9) { const o = this.tras(d); g.traffic.desocupa(o.x, o.z, 8); } let v = this.v; const l = this.lugar(this.gr = this.vaga(v));
    const h = g.phys.cast(l.x, c.ground(l.x, l.z) + 3, l.z, 0, -1, 0, 6), y = (h ? c.ground(l.x, l.z) + 3 - h.timeOfImpact : c.ground(l.x, l.z)) + 0.06; if (v?.cable) p.dropCable(); if (!v) { const t = EMPRESTA[floor(Math.random() * EMPRESTA.length)], C = coresDe(t); v = this.v = this.emp = new Vehicle(g, t, C[floor(Math.random() * C.length)], new THREE.Vector3(l.x, y, l.z), l.yaw, { dirt: 0 }); v.keep = true; }
    if (v === this.emp) v.repair?.(); v.teleport(l.x, y, l.z, l.yaw); if (p.car !== v) { p.place(l.x + 1.2, y + 0.3, l.z, 0); p.enter(v, true); } p.preso = false; p.cam.yaw = l.yaw; p.cam.pitch = 0.18; g.fade(0); this.st = 'conta'; this.k = 0; this.nn = -1; this.S = this.partida(); this.M.manda(); this.mostra();
  }
  // O primeiro lugar da grelha que ninguém tomou: nem quem lá está, nem quem diz que lá vai ficar
  vaga(eu) { const T = new Set([...this.g.rede.amigos.values()].filter(a => a.ev?.[0] === this.M.cod && a.ev[1] > 0 && !a.ev[2]).map(a => a.ev[4])); for (let k = 0; k < 24; k++) { const l = this.lugar(k); if (!T.has(k + 1) && ![...this.g.vehicles].some(v => v !== eu && !v.removed && hypot(v.pos.x - l.x, v.pos.z - l.z) < 3.1)) return k; } return 23; }
  // Dois escolheram o mesmo ao mesmo tempo: muda-se quem tiver o número maior
  acerta(v) { const R = this.g.rede; if (![...R.amigos.values()].some(a => a.ev?.[0] === this.M.cod && a.ev[1] > 0 && !a.ev[2] && a.ev[4] === this.gr + 1 && String(a.id) < String(R.eu))) return; const l = this.lugar(this.gr = this.vaga(v)), c = this.g.city; v.teleport(l.x, c.ground(l.x, l.z) + 0.12, l.z, l.yaw); this.M.manda(); }
  // Dali a onze segundos, ou à hora de quem já lá está à espera
  partida() { const a = (this.g.comum.agora - this.e.t0) / 1000, L = this.pares().map(p => p.ev[1]).filter(s => s - a > 3.2 && s - a < 30); return L.length ? min(...L) : ceil(a + ESPERA); }
  corre(dt) {
    const g = this.g, n = g.n, v = this.v, H = g.hud, tel = g.input.touch.on; this.t += dt; if (this.st === 'poe') { g.player.preso = true; if (this.t > 0.55) this.poe(); return; }
    if (v.removed || v.dead) return n.acaba('carro'); if (g.player.car !== v) { if ((this.semCarro += dt) > 0.8 && !this.avisou) { this.avisou = true; H.objective('Volta para o carro'); } if (this.semCarro > 12) return n.acaba('largou'); } else { if (this.avisou) { this.avisou = false; H.objective(''); } this.semCarro = 0; }
    if (n.accao('tr:des', 'Desistir', { tecla: 'T', d: 30 })) return n.acaba('desistiu');
    if (this.st === 'conta') {
      const a = (g.comum.agora - this.e.t0) / 1000, m = min(this.S, ...this.pares().map(p => p.ev[1]).filter(s => s - a > 2.6)); if (m < this.S && this.S - a > 2.6) { this.S = m; this.M.manda(); } const f = this.S - a, k = ceil(f), c = v.ctl; if (f > 1.5 && (this.ta = (this.ta || 0) - dt) < 0) { this.ta = 0.4; this.acerta(v); } c.throttle = c.brake = c.steer = 0; c.hand = 1; if (k === this.nn) return; this.nn = k;
      if (k > 0) { const o = this.pares(this.S).length; H.race(1, 1, 0, clamp(1 - f / ESPERA, 0, 1), `Partida daqui a ${k} s${o ? ` · ${o + 1} na grelha` : ''}`); if (k < 4) { this.luz(4 - k); H.big(String(k), 'alto'); g.audio.tone?.(440, 440, 0.16, 0.2, 'square'); } return; }
      H.big('Vai!', 'alto'); g.player.grelha = false; this.luz(4); this.verde = g.time + 4; g.audio.tone?.(880, 880, 0.42, 0.22, 'square'); this.st = 'corre'; this.t0 = g.time; this.hT = 0; if (!this.M.jaCorreu) { this.M.jaCorreu = true; H.objective('Segue as luzes cor de laranja'); n.daqui(12, () => { if (this.st === 'corre' && !this.avisou) H.objective(''); }); } return;
    }
    const A = this.C[this.k % this.C.length], P = v.pos; const q = this.q, meta = !((this.k + 1) % this.C.length); if (hypot(P.x - A.x, P.z - A.z) < (meta ? A.r + 6 : A.r) && (!meta || (P.x - q.x) * q.s + (P.z - q.z) * q.c > -0.6)) { this.passou(A); if (this.st !== 'corre') return; }
    if ((this.hT -= dt) > 0) return; this.hT = 0.1; const T = g.time - this.t0, i = this.lim.findIndex(l => T <= l), B = this.C[this.k % this.C.length], eu = this.k * 1e4 - hypot(B.x - P.x, B.z - P.z), O = this.pares(this.S).filter(a => a.ev[2] < 1e4), pos = 1 + O.filter(a => { const D = this.C[a.ev[2] % this.C.length]; return a.ev[2] > this.k || (a.ev[2] === this.k && a.ev[2] * 1e4 - hypot(D.x - a.pos.x, D.z - a.pos.z) > eu); }).length;
    H.race(1, 1, 0, this.k / this.n, [O.length ? `${pos}.º de ${O.length + 1}` : '', this.e.q > 1 ? `Volta ${1 + floor(this.k / this.C.length)} de ${this.e.q}` : `${this.k} de ${this.n}`, tempo(T).slice(0, -2), tel || O.length ? '' : i < 0 ? 'só para acabar' : `${MEDALHA[i]} até ${tempo(this.lim[i])}`].filter(Boolean).join(' · '));
  }
  passou(A) { const g = this.g, k = ++this.k / this.n; g.audio.tone?.(520 + k * 420, 540 + k * 440, 0.22, 0.2, 'triangle'); g.audio.tone?.((520 + k * 420) * 1.5, (540 + k * 440) * 1.5, 0.3, 0.13, 'triangle', 0.07); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28319; g.fx.spark.add({ x: A.x + cos(a) * 2.4, y: A.y + 0.4, z: A.z + sin(a) * 2.4, vx: cos(a) * 1.2, vy: 3.6, vz: sin(a) * 1.2, l: 0.9, s0: 0.5, s1: 0.06, r: 1, g: 0.62, b: 0.18, a: 0.9, grav: 5, drag: 1 }); } if (this.k >= this.n) this.chegou(); else { this.mostra(); this.M.manda(); } }
  chegou() {
    const g = this.g, n = g.n, T = g.time - this.t0, i = this.lim.findIndex(l => T <= l), s = clamp(round((900 - T) * 10), 1, 9000), melhor = s > this.s, antes = this.s, O = this.pares(this.S).length, pos = 1 + this.pares(this.S).filter(a => a.ev[2] >= this.n).length, kz = round(n.ganho(this.e.kz * (PAGA[i] ?? 0.2)) / 50) * 50; if (melhor) this.s = s;
    g.hud.banner(O ? `${pos}.º lugar` : i >= 0 ? `Medalha de ${MEDALHA[i]}` : 'Corrida de rua', `Tempo: ${tempo(T)}${!antes ? '' : melhor ? ' · o teu melhor até agora' : ` · o teu melhor é ${this.nota(antes)}`}`, 'bom'); g.audio.success?.(); this.confete(); if (kz > this.pago) { n.recebe(kz - this.pago, 'Corrida de rua'); this.pago = kz; } g.stats.corridas = (g.stats.corridas || 0) + 1; this.k = this.n; this.M.manda(); n.avisa('corridaDeRua', T, i, pos); this.acabou = true; n.acaba('fim');
  }
  confete() { const g = this.g, P = g.player.car?.rp || g.player.pos, C = [[1, 0.45, 0.1], [1, 0.85, 0.3], [0.2, 0.8, 0.75], [0.95, 0.95, 0.9]]; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, s = 2 + Math.random() * 5, c = C[i % 4]; g.fx.spark.add({ x: P.x, y: P.y + 2.2, z: P.z, vx: sin(a) * s, vy: 4 + Math.random() * 5, vz: cos(a) * s, l: 1.4 + Math.random(), s0: 0.24, s1: 0.1, r: c[0], g: c[1], b: c[2], a: 0.95, grav: 5, drag: 1.1 }); } }
  fim(m) {
    const g = this.g, H = g.hud, p = g.player; if (this.st === 'poe') g.fade(0); p.preso = p.grelha = false; this.st = ''; g.linha = null; g.setRoute(); H.race(); H.objective(''); for (const b of this.pilar || []) b.visible = false; g.n.tira('corrida:marco'); if (this.luzN !== 4) this.luz(0); this.avisou = false; if (this.acabou) { this.acabou = false; return; } this.S = this.k = 0; this.M.manda();
    if (m === 'carro') H.toast('O carro não aguentou. Na grelha há outro', 'mau'); else if (m === 'tempo') H.toast('Acabou o tempo a meio da tua volta', 'alerta'); else if (m === 'desistiu' || m === 'largou') H.toast('Saíste da corrida. Podes voltar a entrar');
  }
  // Os dois marcos que vêm a seguir, e no mapa a linha da pista
  mostra() {
    const g = this.g, C = this.C, P = this.P; this.pilar ||= [g.missions.makeMarker('#ffb52e'), g.missions.makeMarker('#36c5d8')]; this.pilar.forEach((m, k) => { const i = this.k + k, B = i < this.n ? C[i % C.length] : null; m.visible = !!B; if (B) { m.position.set(B.x, B.y + 0.05, B.z); m.scale.set(k ? 2.4 : 3.6, k ? 7 : 15, k ? 2.4 : 3.6); } });
    const B = C[this.k % C.length]; g.n.marca('corrida:marco', { x: B.x, z: B.z, letra: '●', cor: '#ffb52e', nome: 'Próximo marco' }); const n = P.length, i0 = round(this.k % C.length / C.length * n), L = []; for (let i = 0; i <= min(n, round(n / C.length * 3)); i++) L.push(P[(i0 + i) % n]); this.L = L; g.linha = () => this.L;
  }

  // ---------- O que se lê ----------
  get estado() { return [this.st || this.k ? this.S : 0, this.st === 'corre' || this.k ? this.k : 0, this.s, this.st === 'conta' ? this.gr + 1 : 0]; }
  get resta() { return this.e.t1; }
  sub(d) { if (this.mau) return 'Hoje não há rua para isto'; if (!this.q) return 'A marcar as ruas'; if (this.st) return this.s ? `O teu melhor: ${this.nota(this.s)}` : 'Estás em prova'; const L = this.pares(), a = (this.g.comum.agora - this.e.t0) / 1000, f = L.length ? min(...L.map(p => p.ev[1])) - a : 0; if (f > 0 && f < 40) return `${L.length} na grelha · parte daqui a ${ceil(f)} s`; if (d > 40) return this.M.fica(d); return !this.aberta && this.g.comum.agora >= this.e.t0 ? 'Já não há mais partidas' : this.s ? `${this.M.lugarDe(this.s)}${this.nota(this.s)}` : 'Entra na grelha, ao pé do arco'; }
  get txt() { const e = this.e, k = this.tam ? `, ${(this.tam / 1000).toFixed(1).replace('.', ',')} km` : ''; return `${e.q === 1 ? 'Uma volta' : `${e.q} voltas`} às ruas à roda${k}. Vai até ao arco aos quadrados; sem carro, emprestam-te um. ${this.lim ? `Para o ouro, menos de ${tempo(this.lim[0])}. ` : ''}Paga até ${fmtKz(e.kz)}, e o melhor tempo leva mais ${fmtKz(this.premio)}.`; }
  nota(s) { return tempo(900 - s / 10); }
  get premio() { return max(500, round(this.e.kz / 100) * 50); }
  tira() {
    const g = this.g, m = this.arco; this.it = null; if (this.st) g.n.acaba('tempo'); if (this.corpo) { g.phys.world.removeRigidBody(this.corpo); this.corpo = null; } if (m) { g.scene.remove(m); m.geometry.dispose(); this.luzes.geometry.dispose(); this.luzes.material.dispose(); this.letra?.[0].geometry.dispose(); this.tex?.dispose(); this.mt?.dispose(); this.arco = null; } for (const b of this.pilar || []) { g.scene.remove(b); b.geometry.dispose(); b.material.dispose(); } this.pilar = null; if (this.emp && !this.emp.removed) this.M.sobra(this.emp);
  }
}
