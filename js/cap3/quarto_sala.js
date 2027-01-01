// O quarto do Sô Adão enquanto se arranja: vazio, às escuras e cheio de pó. A sala é a mesma onde depois se mora (js/mod/casas.js, 'casa:banda'),
// só que sem móveis (c.obra); o que lá está dentro é posto aqui, peça a peça, e vai-se embora quando a missão acaba. Coordenadas da sala: x para
// leste, z para a porta, origem no meio do chão.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { ALTO } from '../interior.js';
import { luzJanela } from '../casas/vistas.js';
import { CORES } from '../mod/quintal.js';
import { Planos, Sono } from '../cap1/cenas.js';
import { damp, smooth } from '../util.js';
import { ALMOFADA, CABECEIRA, CABIDE, CAIXA, COLCHA, COLCHAO, COLCHAO_ROLO, COMP, DOBRA, DOBRADA, DUAS_ALMOFADAS, LARG, LENCOL, LENCOL_CAMA, MALA_FUNDO, MALA_TAMPA, MALA, MESINHA, PARAFUSO, PECAS, PES, PORTADA, Po, RIPAS_CHAO, RIPAS_ROLO, SACO, TEIA, TRAVESSA, VASSOURA } from './quarto_pecas.js';
const { sin, cos, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const CASA = 'casa:banda';
// A cama, no mesmo sítio e com as mesmas medidas da que a casa tem depois
export const CAMA = { x: -2.42, z: -1.8, topo: 0.56, cab: -2.86, pes: -0.795, oeste: -3.15, leste: -1.69 };
export const CANTO = { cabeceira: [-3.05, 1.72, PI / 2], pes: [-2.93, 1.72, PI / 2], t1: [-2.74, 1.66, 0], t2: [-2.62, 1.66, 0], ripas: [-2.28, 1.66, PI / 2], colchao: [-1.78, 1.66, PI / 2], caixa: [-1.02, 2.62, 0], mesinha: [-0.28, 2.66, PI], mala: [0.42, 2.66, PI] };
export const JANELA = [-2.42, 1.58, -2.98], VARAO = { x: -0.22, z: -2.66, y: 1.7 }, MONTE = [0.45, 1.3];
// As almofadas no sítio, e os parafusos: lado 0 é o da parede (aperta-se por dentro), lado 1 o de fora
export const ALM = [[CAMA.x + LARG * 0.245, 0.495, CAMA.z - 0.76], [CAMA.x - LARG * 0.245, 0.495, CAMA.z - 0.76]], PARAF = [[[-3.126, 0.19, -2.62], [-3.126, 0.19, -1.02]], [[-1.666, 0.19, -2.55], [-1.666, 0.19, -1.05]]], MALA_FIM = [0.72, -2.62, 0];
export const SUJO = [[-2.3, -1.75], [-0.55, -1.35], [0.95, -0.55], [-1.35, 0.35]];
export const ganchos = [-0.52, -0.22, 0.08];

const MAIS = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
// Um volume de luz: quatro lados entre duas bocas, claro em cima e a apagar-se em baixo
function feixe(a, b, c0, c1) { const P = [], C = []; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; for (const [q, c] of [[a[i], c0], [b[i], c1], [a[j], c0], [a[j], c0], [b[i], c1], [b[j], c1]]) { P.push(...q); C.push(...c); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }

// O mesmo, com a borda a desfazer-se: uns dentro dos outros
const suave = (a, b, c0, c1, n = 5) => { const m = L => L.reduce((s, p) => s.map((v, i) => v + p[i] / L.length), [0, 0, 0]), ca = m(a), cb = m(b), P = [], C = []; for (let k = 0; k < n; k++) { const e = 1 - k * 0.11, f = feixe(a.map(p => p.map((v, i) => ca[i] + (v - ca[i]) * e)), b.map(p => p.map((v, i) => cb[i] + (v - cb[i]) * e)), c0.map(v => v / n), c1.map(v => v / n)); P.push(...f.attributes.position.array); C.push(...f.attributes.color.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
// A mancha de sol no chão, que se apaga para os lados
function nodoa(q, c, k = 0.72) { const m = [0, 1, 2].map(i => q.reduce((s, p) => s + p[i] / 4, 0)), d = q.map(p => p.map((v, i) => m[i] + (v - m[i]) * k)), P = [], C = [], z = [0, 0, 0], t = (...L) => { for (const [p, x] of L) { P.push(...p); C.push(...x); } }; t([d[0], c], [d[1], c], [d[2], c]); t([d[0], c], [d[2], c], [d[3], c]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; t([d[i], c], [q[i], z], [d[j], c]); t([d[j], c], [q[i], z], [q[j], z]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }

// O que já está feito quando se começa na parte i
export const feitoEm = i => ({ jan: i > 1, po: i > 1 ? 4 : 0, teia: i > 1, lixo: i > 1, cama: i > 2 ? 99 : 0, roupa: i > 3 ? 3 : 0, mala: i > 3 });

export class Quarto {
  constructor(m, s, k0) {
    const g = m.g, O = s.O; this.m = m; this.s = s; this.casas = m.n.m.casas; this.pl = this.casas.o.banda; this.q = { s, y: ALTO, yaw: 0, p: (x, z) => [O.x + x, O.z + z], em: (x, z) => ({ x: O.x + x, y: ALTO, z: O.z + z }), v: (x, y, z) => V(O.x + x, ALTO + y, O.z + z), local: (X, Z) => [X - O.x, Z - O.z] };
    this.L = new Planos(m, this.q); this.S = new Sono(m); this.o = {}; this.solidos = new Map(); this.escuro = this.esc = k0.jan ? 0 : 1; this.raio = this.r = k0.jan ? 1 : 0; this.porta = 0; this.soltos = []; this.t = 0; s.fechada = true; this.grupo = new THREE.Group(); this.grupo.position.set(O.x, ALTO, O.z); g.scene.add(this.grupo);
    this.lampada(false); this.monta(k0); this.luz(); let vivo = true; m.noFim(() => { vivo = false; this.fecha(); }); m.junto(m.espera(dt => { if (vivo && !this.morto) this.passo(dt || 0); return !vivo || this.morto; }));
  }
  // Uma coisa no mundo, em coordenadas da sala. sol: meias medidas de um corpo sólido, que se vai embora quando se lhe pega
  poe(nome, f, x, y, z, yaw = 0, sol) { const a = this.q.v(x, y, z), o = this.m.coisa(f, a.x, a.y, a.z, { yaw }); this.o[nome] = o; if (sol) this.solido(nome, x, y + sol[1], z, ...sol, yaw); return o; }
  solido(nome, x, y, z, hx, hy, hz, yaw = 0) { this.mole(nome); this.solidos.set(nome, this.s.colisor(x, y, z, hx, hy, hz, yaw)); }
  mole(nome) { const c = this.solidos.get(nome); if (!c) return; this.solidos.delete(nome); this.m.g.city.tags?.delete?.(c.handle); this.m.g.phys.world.removeCollider(c, false); }
  tira(nome) { const o = this.o[nome]; if (o) { this.m.tiraCoisa(o); delete this.o[nome]; } this.mole(nome); }
  // Malha presa à sala, com o material que se quiser
  solta(geo, mat, x = 0, y = 0, z = 0, pai = this.grupo) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); pai.add(o); this.soltos.push(o); return o; }
  geo(f) { const g = new GB(); f(g); return g.build(); }

  // ---------- O que está lá dentro ----------
  monta(k) {
    const g = this.m.g, M = g.M.prop, [jx, jy, jz] = JANELA, C = this.pl.T.colcha;
    this.porta0 = new THREE.Group(); this.porta0.position.set(0.905, 0, 3.035); this.grupo.add(this.porta0); const cor = CORES[this.casas.c.banda.p ?? 2]; this.solta(this.geo(b => { b.box(0, 0.01, -0.022, 1.19, 2.34, 0.022, col(cor), null, true); for (const y of [0.3, 1.3]) b.box(0.14, y, -0.034, 1.05, y + 0.8, 0.034, shade(cor, 0.84), null, true); b.sphere(1.09, 1.04, -0.05, 0.03, 0.03, 0.03, col('#d8b24a')); }), M, 0, 0, 0, this.porta0);
    this.rua = this.solta(new THREE.PlaneGeometry(1.2, 2.36), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.42, 1.22), fog: false }), 1.5, 1.18, 3.13); this.rua.rotation.y = PI; this.rua.visible = false;
    this.claro = this.solta(feixe([[0.92, 0.012, 2.98], [2.08, 0.012, 2.98], [2.08, 0.013, 2.98], [0.92, 0.013, 2.98]], [[0.35, 0.012, -1.6], [2.5, 0.012, -1.6], [2.5, 0.013, -1.6], [0.35, 0.013, -1.6]], [0.2, 0.18, 0.13], [0, 0, 0]), MAIS); this.claro.visible = false;
    // As portadas, abertas para dentro; o sol que entra por elas e os grãos de pó lá no meio
    this.folhas = [-1, 1].map(s => { const o = this.solta(this.geo(PORTADA(-s, 0.53, 0.88)), M, jx + s * 0.53, jy, jz + 0.085); o.s = s; return o; }); this.portadas(k.jan ? 1 : 0);
    const a = [[-0.48, 0.38], [0.48, 0.38], [0.48, -0.38], [-0.48, -0.38]].map(([x, y]) => [jx + x, jy + y, jz + 0.1]), b = a.map(([x, y, z]) => [x + 0.75 * (y + 0) / 1.58, 0.012, z + 1.28 * (y + 0) / 1.1]); this.sol = this.solta(suave(a, b, [0.085, 0.076, 0.056], [0.004, 0.0036, 0.0026]), MAIS); const q = b; this.mancha = this.solta(nodoa(q, [0.14, 0.124, 0.086]), MAIS, 0, 0.003, 0); if (!this.pl.lampC) { /* a lâmpada do tecto, apagada */ this.solta(this.geo(b => { b.cbox(-0.6, 2.302, 0, 0.066, 0.096, 0.066, col('#cfc6b2')); }), M); }
    const n = 70, P = new Float32Array(n * 3), G = this.graos0 = []; for (let i = 0; i < n; i++) { const u = (i * 0.618) % 1, v = (i * 0.381) % 1, w = ((i * 0.737) % 1) ** 0.8, l = (A, B) => A.map((c, j) => c + (B[j] - c) * w), e = l(a[0], b[0]), f = l(a[1], b[1]), h = l(a[3], b[3]); G.push([0, 1, 2].map(j => e[j] + (f[j] - e[j]) * u + (h[j] - e[j]) * v)); } this.pgeo = new THREE.BufferGeometry(); this.pgeo.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.graos = new THREE.Points(this.pgeo, new THREE.PointsMaterial({ color: '#fff0cf', size: 0.013, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.graos.frustumCulled = false; this.grupo.add(this.graos); this.soltos.push(this.graos);
    // O pó, a teia, a vassoura encostada e o saco do lixo
    if (!k.lixo) { this.po = new Po(this.m, SUJO.map(([x, z]) => this.q.p(x, z)), this.q.p(...MONTE), ALTO + 0.004, 0.55, 26, this.q.p(0, 0)); for (let i = 0; i < k.po; i++) this.po.poe(i, 1); }
    if (!k.teia) { const o = this.poe('teia', TEIA(0.62), -3.18, 2.73, -2.97, 0); o.rotation.y = -PI / 2; o.castShadow = false; }
    { const o = this.poe('vassoura', VASSOURA, 2.5, 0, 0.2); o.rotation.set(0.1, -PI / 2, 0, 'YXZ'); o.position.copy(this.q.v(3.03, 0, -0.55)); o.rotation.set(-0.12, -PI / 2, 0, 'YXZ'); } this.poe('saco', SACO, 2.2, 0, -0.55);
    // A cama às peças, encostada à parede onde há-de ficar o sofá
    const c = k.cama, no = (n, f, sol, y = 0) => { const [x, z, w] = CANTO[n]; return this.poe(n, f, x, y, z, w, sol); };
    if (c < 1) { const o = no('cabeceira', CABECEIRA, [0.77, 0.48, 0.05]); o.rotation.set(-0.09, PI / 2, 0, 'YXZ'); o.jeito = { p: [0, 1.24, 0.25], m: [0.42, -0.475, 0] }; const p = no('pes', PES); p.rotation.set(-0.1, PI / 2, 0, 'YXZ'); p.jeito = { m: [0.44, -0.05, 0] }; for (const t of ['t1', 't2']) no(t, TRAVESSA).jeito = { m: [0.44, -0.09, 0] }; const r = no('ripas', RIPAS_ROLO, [0.7, 0.13, 0.13]); r.jeito = { m: [0.44, -0.1, -0.09] }; const e = no('colchao', COLCHAO_ROLO, [0.7, 0.2, 0.2]); e.jeito = { m: [0.42, -0.17, -0.12] }; }
    else this.feita(C);
    if (!k.mala) this.malaEm(...CANTO.mala); if (c < 1) { no('caixa', CAIXA, [0.27, 0.15, 0.2]); this.poe('dColcha', DOBRADA(C), CANTO.caixa[0], 0.022, CANTO.caixa[1]); this.poe('dLencol', DOBRADA(LENCOL), CANTO.caixa[0], 0.155, CANTO.caixa[1]); this.poe('alms', DUAS_ALMOFADAS, CANTO.mala[0], MALA.h + 0.02, CANTO.mala[1]).jeito = { m: [0.3, -0.1, 0] }; this.mesinha(...CANTO.mesinha); this.solido('mesinha', CANTO.mesinha[0], 0.24, CANTO.mesinha[1], 0.23, 0.24, 0.2); }
    for (let i = 0; i < k.roupa; i++) this.pendura(i); if (k.mala) { this.malaEm(...MALA_FIM); }
  }
  parafusa(l, j) { const [x, y, z] = PARAF[l][j]; return this.poe(`pf${l}${j}`, PARAFUSO, x, y, z, PI / 2); }
  // A cama já feita, toda de uma vez
  feita(C) {
    const { x, z } = CAMA; this.poe('cabeceira', CABECEIRA, x, 0, CAMA.cab); this.poe('pes', PES, x, 0, CAMA.pes); this.poe('t1', TRAVESSA, CAMA.oeste, 0.1, z); this.poe('t2', TRAVESSA, CAMA.leste, 0.1, z); this.poe('ripas', RIPAS_CHAO, x, 0.247, z - COMP / 2 + 0.03); this.poe('colchao', COLCHAO, x, 0.27, z - COMP / 2); this.poe('lencol', LENCOL_CAMA, x, 0.27, z - COMP / 2); for (const [i, a] of ALM.entries()) this.poe('alm' + i, ALMOFADA, ...a); for (const l of [0, 1]) for (const j of [0, 1]) this.parafusa(l, j); this.poe('colcha', COLCHA(C), x, 0.27, z - COMP / 2); this.mesinha(-1.34, -2.6, 0); this.acende(true); this.solida(); this.solido('mesinha', -1.34, 0.24, -2.6, 0.23, 0.24, 0.2);
  }
  // Com o colchão em cima já ninguém a atravessa; e passa a servir para sentar e deitar, como as outras (js/mod/sentar.js)
  solida() { const { x, z, topo } = CAMA, k = this.s.k; this.solido('cama', x, 0.27, z, LARG / 2 + 0.05, 0.27, 1.06); if (this.leito) return; this.leito = { x, z, yaw: 0, topo, meia: 0.92, larg: LARG, P: (a, b) => [x + a, z + b] }; k.camas.push(this.leito); k.assentos.push([x + LARG / 2 - 0.14, z + 0.35, PI / 2, 0.52, 0]); }
  mesinha(x, z, yaw) { const o = this.poe('mesinha', MESINHA, x, 0, z, yaw); o.jeito = { p: [0, 0.98, 0.37], m: [0.235, -0.16, 0] }; this.abajur = this.solta(this.geo(b => b.box(-0.085, 0, -0.085, 0.085, 0.15, 0.085, col('#ffd9a0').map(v => v * 1.7), null, true)), this.m.g.M.neon, 0, 0.66, -0.02, o); this.abajur.visible = false; return o; }
  acende(on) { if (this.abajur) this.abajur.visible = on; if (this.fC) this.fC.k = on ? 0.55 : 0; else if (on) { this.fC = this.s.k.foco(-1.34, 0.95, -2.3, 3.2, '#ffcf8a', 0.55); } }
  malaEm(x, z, yaw, y = 0) { const o = this.poe('mala', MALA_FUNDO, x, y, z, yaw), { w, d, h } = MALA; this.tampa = this.solta(this.geo(MALA_TAMPA), this.m.g.M.prop, 0, h * 0.72, -d / 2, o); this.dobras = PECAS.map((p, i) => { const c = this.solta(this.geo(DOBRA(p)), this.m.g.M.prop, [-0.145, 0.0, 0.145][i], i === 1 ? 0.074 : 0.021, 0, o); c.scale.set(i === 1 ? 1 : 0.98, 1, 1); c.visible = !this.o['r' + i]; return c; }); void w; return o; }
  pendura(i) { const o = this.poe('r' + i, CABIDE(PECAS[i]), ganchos[i], VARAO.y, VARAO.z, PI / 2 * 0.9); if (this.dobras) this.dobras[i].visible = false; return o; }

  // ---------- A luz ----------
  // u: 0 fechadas, 1 abertas e encostadas à parede
  portadas(u) { this.jan = u; for (const o of this.folhas) o.rotation.y = -o.s * -1 * u * 2.75; }
  puxador(s, o) { const f = this.folhas[s < 0 ? 0 : 1]; f.updateWorldMatrix(true, false); return f.localToWorld(o.set(-s * 0.48, 0, 0.05)); }
  lampada(on) { const f = this.pl.lamp; if (f) f.k = on ? f.k0 ?? 0.9 : 0; if (this.s.neon) for (const o of this.s.neon) o.visible = on; this.acesa = on; }
  luz() {
    const h = this.m.g.sky.hour, [, f] = luzJanela(h), dia = smooth(5.8, 7.2, h) * (1 - smooth(17.6, 18.7, h)), j = this.pl.janelas[0]?.l, p = this.pl.fPorta; this.pl.escuro = this.esc; if (j) j.k = f * (1 - this.esc * 0.94); if (this.pl.lamp && !this.acesa) this.pl.lamp.k = 0; if (p) p.k = (0.3 + 0.4 * (1 - this.esc)) * this.porta; const r = this.r * dia; this.sol.visible = this.graos.visible = this.mancha.visible = r > 0.01; if (this.corR !== r) { this.corR = r; this.sol.material = r > 0.985 ? MAIS : this.mr ||= MAIS.clone(); this.mancha.material = this.sol.material; if (this.mr) this.mr.color.setScalar(r); this.graos.material.opacity = 0.5 * r; }
  }
  passo(dt) {
    this.t += dt; this.esc = damp(this.esc, this.escuro, 2.6, dt); this.r = damp(this.r, this.raio, 2.2, dt); this.luz(); const a = this.porta; this.porta0.rotation.y = a * 1.75; this.rua.visible = this.claro.visible = a > 0.01; if (this.claro.visible) this.claro.scale.set(1, 1, 1);
    if (this.graos.visible) { const p = this.pgeo.attributes.position, A = p.array, t = this.t; for (let i = 0; i < this.graos0.length; i++) { const q = this.graos0[i], f = i * 1.7; A[i * 3] = q[0] + sin(t * 0.21 + f) * 0.09; A[i * 3 + 1] = q[1] + sin(t * 0.17 + f * 2.1) * 0.1; A[i * 3 + 2] = q[2] + cos(t * 0.19 + f) * 0.08; } p.needsUpdate = true; }
  }
  // Ninguém leva nada daqui: a sala volta a ser a de sempre
  fecha() { if (this.morto) return; this.morto = true; this.L.solta(); this.s.fechada = false; for (const k of [...this.solidos.keys()]) this.mole(k); for (const k of Object.keys(this.o)) this.tira(k); this.po?.tira(); for (const o of this.soltos) { o.removeFromParent(); o.geometry?.dispose(); } this.grupo.removeFromParent(); this.mr?.dispose(); const k = this.s.k; if (k && this.leito) { k.camas.splice(k.camas.indexOf(this.leito), 1); } if (this.fC) this.fC.k = 0; }
}
