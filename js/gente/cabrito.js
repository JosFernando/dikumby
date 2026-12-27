// O Doutor: um cabrito de quintal com os mesmos 16 ossos dos cães, mas barrigudo, de cornos e barbicha.
// Pasta, põe-se alerta, foge de quem corre, vem comer à mão de quem fica quieto e deixa-se levar pela corda (quando quer).
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { Molde, Caes } from '../caes.js';
import { rng, vnoise, lerp } from '../util.js';
const { sin, cos, hypot, abs } = Math, LEG = [4, 7, 10, 13], FY = 0.93, rnd = (a, b) => a + (b - a) * Math.random();

// zonas: 0 pêlo, 1 focinho, 2 pata, 4 preto, 5 cauda, 6 dentro da orelha, 7 corno, 8 barba
function moldeCabra() {
  const m = new Molde();
  m.tubo([[0, 0.485, -0.352, 0.004, 0.004, 0], [0, 0.485, -0.336, 0.05, 0.056, 0], [0, 0.472, -0.285, 0.086, 0.1, 0], [0, 0.455, -0.2, 0.108, 0.128, 0], [0, 0.44, -0.08, 0.121, 0.146, 0], [0, 0.445, 0.04, 0.116, 0.138, 0], [0, 0.458, 0.14, 0.097, 0.124, 0], [0, 0.482, 0.21, 0.079, 0.108, 0, 1, 0.3], [0, 0.535, 0.268, 0.056, 0.082, 1], [0, 0.6, 0.312, 0.044, 0.062, 1], [0, 0.662, 0.345, 0.039, 0.05, 1, 2, 0.5], [0, 0.706, 0.362, 0.037, 0.04, 2], [0, 0.732, 0.36, 0.004, 0.004, 2]], 14);
  m.tubo([[0, 0.726, 0.33, 0.004, 0.004, 2], [0, 0.725, 0.342, 0.031, 0.032, 2], [0, 0.718, 0.384, 0.043, 0.047, 2], [0, 0.703, 0.43, 0.043, 0.046, 2], [0, 0.682, 0.476, 0.035, 0.038, 2], [0, 0.66, 0.52, 0.027, 0.031, 2, 2, 0, 1], [0, 0.641, 0.558, 0.025, 0.028, 2, 2, 0, 1], [0, 0.627, 0.587, 0.021, 0.023, 2, 2, 0, 1], [0, 0.62, 0.602, 0.004, 0.004, 2, 2, 0, 1]], 12);
  m.tubo([[0, 0.62, 0.548, 0.014, 0.014, 2, 2, 0, 8], [0, 0.592, 0.543, 0.012, 0.013, 2, 2, 0, 8], [0, 0.558, 0.536, 0.008, 0.009, 2, 2, 0, 8], [0, 0.53, 0.53, 0.002, 0.002, 2, 2, 0, 8]], 6);
  for (const s of [1, -1]) {
    m.tubo([[s * 0.018, 0.742, 0.372, 0.0135, 0.0135, 2, 2, 0, 7], [s * 0.022, 0.79, 0.362, 0.012, 0.012, 2, 2, 0, 7], [s * 0.028, 0.835, 0.335, 0.0095, 0.0095, 2, 2, 0, 7], [s * 0.035, 0.862, 0.296, 0.007, 0.007, 2, 2, 0, 7], [s * 0.041, 0.868, 0.256, 0.002, 0.002, 2, 2, 0, 7]], 6); m.bola(s * 0.0375, 0.712, 0.44, 0.0088, 2, 4); m.bola(s * 0.011, 0.632, 0.592, 0.0045, 2, 4, 4);
    // orelha: folha comprida para o lado, um pouco caída
    const P = [[0.036, 0.722, 0.362], [0.082, 0.738, 0.356], [0.142, 0.7, 0.35], [0.086, 0.696, 0.366]].map(v => new THREE.Vector3(v[0] * s, v[1], v[2])), N = new THREE.Vector3(), e = new THREE.Vector3(); for (const l of [1, -1]) for (const t of [[0, 1, 3], [1, 2, 3]]) { const q = s * l > 0 ? t : [t[0], t[2], t[1]], [a, b, c] = q.map(k => P[k]); N.copy(b).sub(a).cross(e.copy(c).sub(a)).normalize(); const o = m.w.length; for (const v of [a, b, c]) { m.p.push(v.x + N.x * 0.004, v.y + N.y * 0.004, v.z + N.z * 0.004); m.n.push(N.x, N.y, N.z); m.a.push(2); m.b.push(2); m.w.push(0); m.k.push(l > 0 ? 6 : 0); } m.i.push(o, o + 1, o + 2); }
  }
  for (const [i, s] of [[0, 1], [1, -1]]) { const o = LEG[i], X = s * 0.066; m.tubo([[X * 0.8, 0.5, 0.17, 0.012, 0.03, 0], [X * 0.95, 0.455, 0.185, 0.036, 0.058, 0, o, 0.4], [X, 0.38, 0.192, 0.03, 0.046, o], [X, 0.31, 0.178, 0.022, 0.029, o], [X, 0.265, 0.168, 0.0185, 0.022, o, o + 1, 0.5], [X, 0.2, 0.172, 0.0145, 0.017, o + 1], [X, 0.13, 0.18, 0.0125, 0.0145, o + 1], [X, 0.095, 0.184, 0.0145, 0.0165, o + 1, o + 2, 0.5], [X, 0.052, 0.192, 0.0135, 0.0155, o + 2, o + 2, 0, 2], [X, 0.036, 0.197, 0.018, 0.02, o + 2, o + 2, 0, 4], [X, 0.012, 0.208, 0.021, 0.026, o + 2, o + 2, 0, 4], [X, 0.009, 0.208, 0.003, 0.003, o + 2, o + 2, 0, 4]], 8); }
  for (const [i, s] of [[2, 1], [3, -1]]) { const o = LEG[i], X = s * 0.062; m.tubo([[X * 0.7, 0.53, -0.25, 0.012, 0.03, 0], [X * 0.95, 0.48, -0.25, 0.043, 0.074, 0, o, 0.4], [X * 1.05, 0.405, -0.235, 0.039, 0.066, o], [X * 1.1, 0.335, -0.21, 0.03, 0.045, o], [X * 1.1, 0.285, -0.192, 0.023, 0.03, o, o + 1, 0.5], [X * 1.1, 0.222, -0.236, 0.0165, 0.0195, o + 1], [X * 1.1, 0.145, -0.296, 0.0135, 0.0175, o + 1, o + 2, 0.5], [X * 1.1, 0.08, -0.29, 0.0125, 0.0145, o + 2, o + 2, 0, 2], [X * 1.1, 0.036, -0.28, 0.018, 0.02, o + 2, o + 2, 0, 4], [X * 1.1, 0.012, -0.27, 0.021, 0.026, o + 2, o + 2, 0, 4], [X * 1.1, 0.009, -0.27, 0.003, 0.003, o + 2, o + 2, 0, 4]], 8); }
  m.tubo([[0, 0.51, -0.325, 0.022, 0.02, 0, 3, 0.4, 5], [0, 0.552, -0.362, 0.022, 0.018, 3, 3, 0, 5], [0, 0.598, -0.372, 0.014, 0.013, 3, 3, 0, 5], [0, 0.628, -0.366, 0.003, 0.003, 3, 3, 0, 5]], 7);
  for (let i = 0; i < m.w.length; i++) m.p[i * 3 + 1] *= FY; return m;
}
let MOLDE = null;
const COR = [['#ece4d4', '#8a5a34', '#5b3a22'], ['#a5713f', '#ece0c8', '#4a2c18']], CORNO = col('#7d7160'), BARBA = col('#cfc3ab');

export class Cabrito extends Caes {
  constructor(g, x, z, nome = 'Doutor') { super(g, 1, MOLDE ||= moldeCabra()); const d = this.d = this.spawn(x, z, 7 + ((Math.random() * 900) | 0) * 8); d.nome = nome; d.esc = 1.28; d.st = 'cheira'; d.p.cheira = 1; d.preso = true; this.t0 = rnd(1, 3); this.fio = null; }
  // Branco com malhas, ou castanho de barriga clara e risca escura no lombo
  pintar(slot, tipo, seed) {
    const [a, b, c] = COR[seed % 3 ? 0 : 1], A = col(a), Bc = col(b), D = col(c), r = rng(seed), s1 = r() * 40, s2 = r() * 40, malhado = !!(seed % 3), { p, k: zona } = this.m; for (let i = 0; i < this.v; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], q = zona[i], n = vnoise(x * 7 + s1 + z * 6, y * 7 + s2), f = vnoise(z * 55 + s2, y * 55 + x * 40 + s1), risca = abs(x) < 0.022 && y > 0.5 && z < 0.36 ? 1 : 0; let m2 = 0, m3 = 0; if (malhado) { m2 = n > 0.55 ? 1 : 0; if (z > 0.3 && y > 0.6 && q !== 1) m2 = 1; if (z > 0.38 && abs(x) < 0.013) m2 = 0; } else { m2 = y < 0.36 && q === 0 && z < 0.2 ? 0.75 : q === 1 ? 0.5 : 0; m3 = risca; if (q === 2) m3 = 0.7; } const e = 0.85 + f * 0.25; for (let j = 0; j < 3; j++) { let v = lerp(lerp(A[j], Bc[j], m2), D[j], m3) * e; if (q === 4) v = 0.014; else if (q === 6) v = [0.42, 0.24, 0.2][j]; else if (q === 7) v = CORNO[j] * (0.8 + 0.3 * sin(z * 190)); else if (q === 8) v = BARBA[j] * e; this.C[(slot * this.v + i) * 3 + j] = v; }
    } this.aC.needsUpdate = true;
  }
  balir(v = 1) { const a = this.game.audio, d = this.d, l = hypot(d.pos.x - this.game.camera.position.x, d.pos.z - this.game.camera.position.z), k = v / (1 + l * l * 0.004), f = rnd(400, 470); d.late = 0.4; d.p.abre = 1; if (k < 0.02) return; for (let i = 0; i < 7; i++) { const g = k * 0.09 * (i < 2 ? 0.6 + i * 0.3 : 1 - (i - 2) * 0.13); a.tone(f * (1 + (i % 2) * 0.05), f * 0.94, 0.085, g, 'sawtooth', i * 0.07); a.tone(f * 2.02, f * 1.9, 0.07, g * 0.4, 'square', i * 0.07); } }
  // Um passo do bicho: vai (velocidade) para (x, z); st escolhe a cabeça e a cauda
  passo(dt, st, vai = 0, x = 0, z = 0) { const d = this.d, P = this.game.focus; d.st = st; this.mexe(d, dt, vai, x, z); this.pose(d, dt, hypot(d.pos.x - P.x, d.pos.z - P.z)); this.envia(); }
  // Corda da mão ao pescoço (quatro bocados com uma barriga no meio)
  corda(de, estica) {
    const g = this.game, d = this.d; if (!de) { if (this.fio) { this.fio.removeFromParent(); this.fio = null; } return; } if (!this.fio) { if (!Cabrito.geo) { const b = new GB(); b.tube([[0, 0, 0], [0, 0, 1]], 0.011, 5, col('#c9b07a')); Cabrito.geo = b.build(); } this.fio = new THREE.Group(); for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(Cabrito.geo, g.M.prop); m.frustumCulled = false; this.fio.add(m); } g.scene.add(this.fio); }
    const s = sin(d.yaw), c = cos(d.yaw), E = d.esc, ax = d.pos.x + s * 0.3 * E, ay = d.pos.y + 0.55 * E, az = d.pos.z + c * 0.3 * E, cai = (1 - estica) * 0.32, L = this.fio.children, n = L.length; let px = de.x, py = de.y, pz = de.z; for (let k = 1; k <= n; k++) { const t = k / n, x = lerp(de.x, ax, t), y = lerp(de.y, ay, t) - sin(t * Math.PI) * cai, z = lerp(de.z, az, t), m = L[k - 1], l = hypot(x - px, y - py, z - pz) || 0.01; m.position.set(px, py, pz); m.scale.set(1, 1, l); m.lookAt(x, y, z); px = x; py = y; pz = z; }
  }
  fim() { this.corda(null); this.mesh.removeFromParent(); this.geo.dispose(); }
}
