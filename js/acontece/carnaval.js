// Carnaval da Banda: três grupos descem a Marginal, cada um com o estandarte, os passistas, os bombos e o carro alegórico. Param diante da
// tribuna, um de cada vez, e no fim vota-se no melhor. Quem estiver na rua pode meter-se no meio de um grupo e dançar com ele até ao fim.
// Onde vai cada grupo sai do relógio comum: é o mesmo para toda a gente. De um jogador só passam o grupo com que dança, o voto e o brilho.
import * as THREE from 'three';
import { Base, chapa } from './base.js';
import { GENTE } from './ano.js';
import { Montagem, Papelinhos, palco } from '../civica/palco.js';
import { Tribuna } from '../civica/campanha.js';
import { traje } from '../gente/multidao.js';
import { POSE } from '../gente/poses.js';
import { Guia } from '../gente/guia.js';
import { Compasso, Passos } from '../noite/danca.js';
import { objecto } from '../gente/aderecos.js';
import { doGenero } from '../musica/faixas.js';
import { acaso } from '../comum.js';
import { GB, col, shade } from '../geo.js';
import { G as FG, R } from '../physics.js';
import { conta } from './macos.js';
import { clamp, damp } from '../util.js';
import { TEL } from '../versao.js';

const { PI, abs, atan2, floor, hypot, max, min, random, round, sin, cos } = Math, SERIF = '"Lilita One","Arial Black",Impact,sans-serif';
// A tribuna, o eixo da avenida, a distância entre grupos, de onde saem e quanto dura a votação
const TR = { x: -363.2, y: 0.16, z: 74.5, yaw: PI / 2 }, EIXO = -340, ENTRE = 26, SAIDA = -76, MEIO = 42, LONGE = 88, VOTA = 32, FESTA = 50, PASSO = 0.74;
export const GRUPOS = [
  { ganhou: 'Ganharam', nome: 'Marés da Samba', com: 'os Marés da Samba', o: 'dos Marés da Samba', cor: '#1f9fc4', c2: '#f4f7f5', c3: '#0d4f86', frase: 'Aí vem a onda azul: Marés da Samba!' },
  { ganhou: 'Ganhou', nome: 'Sol da Banda', com: 'o Sol da Banda', o: 'do Sol da Banda', cor: '#f5b81e', c2: '#e2531b', c3: '#fff0b8', frase: 'Chegou o calor! Sol da Banda na avenida!' },
  { ganhou: 'Ganharam', nome: 'Tambores do Rangel', com: 'os Tambores do Rangel', o: 'dos Tambores do Rangel', cor: '#c22a2f', c2: '#1f8a4c', c3: '#ffd34d', frase: 'Batam o pé: Tambores do Rangel!' },
];
const PASSISTAS = [['elega1', 'elego1', 'jov2', 'jov7', 'elega6', 'jov9', 'elego3', 'noite1'], ['jov1', 'elega3', 'elego4', 'jov8', 'elega8', 'jov6', 'noite2', 'jov10'], ['elega6', 'jov11', 'elego1', 'jov2', 'jov7', 'elega1', 'jov4', 'elego3']], TOCAM = ['jov4', 'jov10', 'jov6'], PORTA = ['elego3', 'jov1', 'elega8'], REI = ['elega3', 'elego4', 'elega6'];
const ANDAR = [POSE.desfila, POSE.saracoteia, POSE.ombreia], PARADO = [POSE.mola, POSE.afro, POSE.sacode, POSE.ginasio, POSE.ponta, POSE.troca];
// Onde se dança com o grupo: [para o lado, para a frente], contado do meio dele
const VAGAS = [[-1.7, 5.3], [1.7, 5.3], [-3.6, 5], [3.6, 5], [-2.6, 7], [2.6, 7]];
const letra = (c, t, x, y, k, w, cor, al = 'center') => { let s = k; do { c.font = `400 ${round(s)}px ${SERIF}`; s *= 0.95; } while (c.measureText(t).width > w && s > 8); c.fillStyle = cor; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y); };
const papel = (c, w, h, L, n = 60) => { for (let i = 0; i < n; i++) { const a = (i * 0.618) % 1, b = (i * 0.381 + 0.13) % 1, s = h * (0.012 + 0.02 * ((i * 0.77) % 1)); c.save(); c.translate(a * w, b * h); c.rotate(i * 1.7); c.fillStyle = L[i % L.length]; c.fillRect(-s, -s * 0.6, s * 2, s * 1.2); c.restore(); } };
const fundo = (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#0d4f86'); g.addColorStop(0.36, '#1f9fc4'); g.addColorStop(0.5, '#f5b81e'); g.addColorStop(0.66, '#e2531b'); g.addColorStop(1, '#a01c26'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalAlpha = 0.16; c.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; c.beginPath(); c.moveTo(w / 2, h * 0.5); c.lineTo(w / 2 + cos(a) * w, h * 0.5 + sin(a) * w); c.lineTo(w / 2 + cos(a + 0.26) * w, h * 0.5 + sin(a + 0.26) * w); c.fill(); } c.globalAlpha = 1; papel(c, w, h, ['#ffe08a', '#ffffff', '#ff8a5a', '#8fe3f2']); letra(c, 'CARNAVAL', w / 2, h * 0.22, h * 0.34, w * 0.94, '#fff6df'); letra(c, 'DA BANDA', w / 2, h * 0.47, h * 0.17, w * 0.6, '#ffe08a'); };

// ---------- Os três carros alegóricos: um estrado com saia às riscas e, em cima, o que dá nome ao grupo ----------
const feitos = [];
function carro(i) {
  if (feitos[i]) return feitos[i]; const Q = GRUPOS[i], a = new GB(), n = new GB(), c1 = col(Q.cor), c2 = col(Q.c2), c3 = col(Q.c3), W = 1.32, L = 2.6, H = 0.98, roda = (x, y, z, rx, ry = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0)).setPosition(x, y, z);
  a.box(-W + 0.06, 0.1, -L + 0.06, W - 0.06, H - 0.1, L - 0.06, shade(Q.c3, 0.5), null, true); a.box(-W, H - 0.12, -L, W, H, L, c2, null, true);
  /* a saia: panos às riscas a toda a volta, com bicos */ const riscas = (P, u, k, N) => { for (let j = 0; j < k; j++) { const s = j / k, t = (j + 1) / k, A = [P[0] + u[0] * s, 0, P[1] + u[1] * s], B = [P[0] + u[0] * t, 0, P[1] + u[1] * t], y0 = 0.2, y1 = H - 0.12, c = [c1, c2, c3][j % 3], m = [(A[0] + B[0]) / 2, 0.07, (A[2] + B[2]) / 2]; a.quad([A[0], y0, A[2]], [B[0], y0, B[2]], [B[0], y1, B[2]], [A[0], y1, A[2]], N, [[0, 0], [1, 0], [1, 1], [0, 1]], c); a.quad([A[0], y0, A[2]], m, [B[0], y0, B[2]], [B[0], y0, B[2]], N, [[0, 0], [1, 0], [1, 1], [0, 1]], c); } };
  riscas([-W, L], [2 * W, 0], 6, [0, 0, 1]); riscas([W, L], [0, -2 * L], 12, [1, 0, 0]); riscas([W, -L], [-2 * W, 0], 6, [0, 0, -1]); riscas([-W, -L], [0, 2 * L], 12, [-1, 0, 0]);
  for (let j = 0; j < 13; j++) for (const s of [-1, 1]) n.sphere(s * (W + 0.02), H - 0.05, -L + j * L / 6, 0.05, 0.05, 0.05, [2.2, 1.7, 0.7], null, 6, 4); for (const s of [-1, 1]) { a.tube([[s * (W - 0.1), H, L - 0.12], [s * (W - 0.1), H + 0.62, L - 0.12], [s * (W - 0.1), H + 0.62, 0.5]], 0.028, 6, c3); a.tube([[s * (W - 0.1), H, 0.5], [s * (W - 0.1), H + 0.62, 0.5]], 0.028, 6, c3); }
  if (i === 0) { // a onda que se enrola, com espuma, e o peixe a saltar por cima dela
    const P = []; for (let j = 0; j <= 20; j++) { const t = j / 20, an = -0.5 + t * 4.7, r = 1.36 - t * 0.86; P.push([H + 1.28 - cos(an) * r, -1.35 - sin(an) * r + (1 - t) * 0.1]); } P.unshift([H, -0.2], [H + 0.03, -0.75]);
    for (let j = 0; j + 1 < P.length; j++) { const [y, z] = P[j], [q, v] = P[j + 1], l = hypot(q - y, v - z), an = atan2(q - y, v - z), t = j / P.length; a.m = roda(0, (y + q) / 2, (z + v) / 2, -an); const w = W - 0.08 - t * 0.1, k = [c3, c1, shade(Q.cor, 1.25)][j % 3]; a.box(-w, -0.09, -l / 2 - 0.03, w, 0.09, l / 2 + 0.03, k, null, true); a.m = null; }
    const [y, z] = P[P.length - 1]; for (let j = 0; j < 9; j++) a.sphere(-1 + j * 0.25, y + sin(j * 2.3) * 0.06, z + cos(j * 1.7) * 0.08, 0.17, 0.15, 0.17, c2, null, 9, 6); for (let j = 0; j < 9; j++) a.sphere(-1.05 + j * 0.262, H + 0.05, -0.22 + sin(j * 1.9) * 0.1, 0.15, 0.1, 0.16, c2, null, 8, 5);
    const pr = [0.98, 0.52, 0.2]; a.m = roda(0, H + 2.95, -1.25, 0.35); a.sphere(0, 0, 0, 0.3, 0.42, 0.86, pr, null, 16, 10); for (const s of [-1, 1]) { a.sphere(s * 0.23, 0.12, 0.56, 0.08, 0.1, 0.08, [0.95, 0.95, 0.92], null, 8, 6); a.sphere(s * 0.29, 0.12, 0.59, 0.035, 0.05, 0.045, [0.03, 0.03, 0.03], null, 6, 5); a.quad([s * 0.28, -0.05, 0.1], [s * 0.75, -0.22, -0.3], [s * 0.6, -0.02, -0.42], [s * 0.26, 0.08, -0.15], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], c2); a.quad([s * 0.26, 0.08, -0.15], [s * 0.6, -0.02, -0.42], [s * 0.75, -0.22, -0.3], [s * 0.28, -0.05, 0.1], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], c2); } for (const s of [-1, 1]) { a.box(-0.035, s > 0 ? 0 : -0.5, -1.32, 0.035, s > 0 ? 0.5 : 0, -0.8, c2, null, true); } a.box(-0.03, 0.36, -0.35, 0.03, 0.66, 0.2, c2, null, true); a.m = null; a.tube([[0, H + 1.6, -1.3], [0, H + 2.6, -1.25]], 0.04, 6, c3);
  } else if (i === 1) { // o sol, com raios às duas cores
    const y = H + 1.95, z = -1.45; a.tube([[0, H, z - 0.1], [0, y, z - 0.1]], 0.09, 8, c2); for (let j = 0; j < 18; j++) { const an = j / 18 * PI * 2, r0 = 1.08, r1 = j % 2 ? 1.62 : 1.92, d = 0.15, c = j % 2 ? c2 : c1, A = [cos(an - d) * r0, y + sin(an - d) * r0, z], B = [cos(an + d) * r0, y + sin(an + d) * r0, z], T = [cos(an) * r1, y + sin(an) * r1, z]; for (const s of [1, -1]) { const v = [A, B, T, T].map(p => [p[0], p[1], p[2] + s * 0.03]); a.quad(...(s > 0 ? v : [v[1], v[0], v[2], v[2]]), [0, 0, s], [[0, 0], [1, 0], [1, 1], [0, 1]], c); } }
    a.m = new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, y, z - 0.12); a.lathe(0, 0, [[0.001, 0], [1.1, 0], [1.14, 0.12], [1.1, 0.24], [0.95, 0.27], [0.94, 0.24], [0.62, 0.33], [0.001, 0.4]], 36, c1); a.lathe(0, 0, [[0.6, 0.345], [0.52, 0.375], [0.44, 0.38]], 36, c2); a.m = null; for (let j = 0; j < 18; j++) { const an = (j + 0.5) / 18 * PI * 2; n.sphere(cos(an) * 1.02, y + sin(an) * 1.02, z + 0.16, 0.05, 0.05, 0.05, [2.4, 1.8, 0.7], null, 6, 4); } for (const s of [-1, 1]) for (let j = 0; j < 3; j++) a.sphere(s * (0.5 + j * 0.3), H + 0.12, -0.4 + j * 0.12, 0.2, 0.16, 0.2, j % 2 ? c2 : c3, null, 10, 6);
  } else { // o bombo gigante, com triângulos, cordas e as duas baquetas
    const y = H, z = -1.35, r = 0.98; a.lathe(0, z, [[0.001, y], [r * 0.82, y], [r * 0.86, y + 0.08], [r, y + 1.75], [r + 0.06, y + 1.76], [r + 0.06, y + 1.9], [r - 0.02, y + 1.93], [0.001, y + 1.95]], 28, c1); a.lathe(0, z, [[r - 0.04, y + 1.94], [0.4, y + 1.965], [0.001, y + 1.97]], 28, [0.86, 0.74, 0.55]); for (let j = 0; j < 14; j++) { const an = j / 14 * PI * 2, an2 = (j + 1) / 14 * PI * 2, m = (an + an2) / 2, p = (q, h, k) => { const R0 = r * (0.86 + 0.14 * (h - 0.08) / 1.67) + 0.012; return [sin(q) * R0 * k, y + h, z + cos(q) * R0 * k]; }, N = [sin(m), 0, cos(m)]; a.quad(p(an, 0.5, 1), p(an2, 0.5, 1), p(m, 1.05, 1.004), p(m, 1.05, 1.004), N, [[0, 0], [1, 0], [1, 1], [0, 1]], j % 2 ? c2 : c3); a.quad(p(m, 1.05, 1.004), p(an2, 1.6, 1), p(an, 1.6, 1), p(an, 1.6, 1), N, [[0, 0], [1, 0], [1, 1], [0, 1]], j % 2 ? c3 : c2); a.tube([p(an, 0.12, 1.03), p(m, 1.72, 1.03)], 0.014, 4, c3); }
    for (const s of [-1, 1]) { a.tube([[s * 1.15, y + 3.15, z - 0.35], [s * 0.2, y + 2.1, z + 0.12]], 0.05, 7, [0.55, 0.36, 0.18]); a.sphere(s * 0.2, y + 2.1, z + 0.12, 0.16, 0.16, 0.16, c3, null, 10, 7); }
    for (const s of [-1, 1]) for (let j = 0; j < 2; j++) a.lathe(s * (0.72 + j * 0.05), 0.0 + j * 0.62, [[0.001, H], [0.2, H], [0.25, H + 0.42], [0.001, H + 0.43]], 14, j ? c2 : c3);
  }
  return feitos[i] = [a.build(), n.build()];
}

export class Carnaval extends Base {
  constructor(M, e, o) {
    super(M, e, o); const T = (e.t1 - e.t0) / 1000; this.nr = max(1, round(T / 500)); this.R = T / this.nr; this.pausa = this.nr > 1 ? 50 : 0; this.V = this.R - this.pausa - VOTA - FESTA; this.P = clamp(this.V * 0.1, 18, 38); const mov = this.V - 6 - 3 * this.P; this.zi = max(SAIDA, TR.z - max(12, mov * PASSO - 2 * ENTRE)); this.vel = (TR.z - this.zi + 2 * ENTRE) / mov;
    this.pago = o?.p | 0; this.voto = 0; this.br = [0, 0, 0]; this.com = 0; this.win = 0; this.r = -1; this.d = 1e9; this.dz = 0; this.vd = 0; this.zc = this.zi; this.te = this.tb = 0; this.dito = {}; this.chega = { x: -352.4, z: 80 }; this.pap = new Papelinhos(this.g); this.foco = { x: EIXO, y: 2.2, z: TR.z };
  }
  get olha() { return { x: EIXO, z: TR.z }; }
  fora(x, z) { return x < -360 && x > -366.5 && z > 69 && z < 80; }
  get ronda() { return clamp(floor(this.seg / this.R), 0, this.nr - 1); }
  // Segundos desta volta
  get u() { return this.seg - this.ronda * this.R; }
  // 0 desfile, 1 votação, 2 festa do vencedor, 3 intervalo
  get fase() { const u = this.u; return this.seg < 0 ? -1 : u < this.V ? 0 : u < this.V + VOTA ? 1 : u < this.R - this.pausa ? 2 : 3; }
  // Onde vai o grupo da frente ao segundo u, e quem está diante da tribuna (−1: ninguém)
  cabeca(u) { const v = this.vel, a = (TR.z - this.zi) / v, b = ENTRE / v, P = this.P; let t = u - 6; this.act = -1; if (t <= 0) return this.zi; if (t < a) return this.zi + v * t; t -= a; for (let i = 0; i < 3; i++) { if (t < P) { this.act = i; return TR.z + i * ENTRE; } t -= P; if (i < 2) { if (t < b) return TR.z + i * ENTRE + v * t; t -= b; } } return TR.z + 2 * ENTRE + max(0, u - this.R + this.pausa) * 1.15; }
  zDe(i) { return this.zc - i * ENTRE; }
  // O grupo mais perto de um ponto da avenida
  perto(z) { let k = 0; for (let i = 1; i < 3; i++) if (abs(this.zDe(i) - z) < abs(this.zDe(k) - z)) k = i; return k; }

  update(dt) {
    const g = this.g, P = this.onde, s = this.seg; if (s < -50) return; const f = this.fase, d = this.d = g.n.dentro ? 1e9 : hypot(P.x - EIXO, max(0, abs(P.z - MEIO) - LONGE)); /* a rua fica por conta do desfile */ if (d < 170) { if (g.traffic.calmo !== 0) { g.traffic.calmo = 0; this.calmo = true; } } else this.rua(); if (s < 0) return;
    const r = this.ronda, u = this.u; if (r !== this.r) this.novaVolta(r); const z0 = this.zc, za = this.cabeca(u); this.zc = abs(za - this.zc) > 5 || !dt ? za : damp(this.zc, za, 4, dt); this.vd = damp(this.vd, dt ? clamp((this.zc - z0) / dt, 0, 2) : 0, 5, dt); if (!this.X && d < 205 && !g.missions.run) this.monta(); else if (this.X && d > 240) this.desmonta(); if (f !== this.fa) this.muda(f, d);
    if (d < 170) this.limpa(dt, s); if (this.X) { this.anda(dt, u, f); this.praca(dt, d, f, u); } if (f === 0 || f === 2) this.convite(d); if (f === 1) this.votacao(d); if (f >= 2 && !this.win) this.conta(u);
  }
  // Nenhum carro no meio do desfile: os que ninguém vê saem logo da avenida, e o que se chegar a um grupo sai também
  limpa(dt, s) { if ((this.tl = (this.tl || 0) - dt) > 0) return; this.tl = 0.5; const T = this.g.traffic; for (let z = -92; z < 136; z += 14) if (!T.visible(EIXO, 1, z)) T.desocupa(EIXO, z, 11); for (let i = 0; i < 3; i++) T.desocupa(EIXO, this.zDe(i) - 1, 15); }
  rua() { if (this.calmo) { this.calmo = false; this.g.traffic.calmo = 1; } }
  novaVolta(r) { const era = this.r; this.r = r; this.voto = this.win = 0; this.br = [0, 0, 0]; this.dito = {}; this.jaKz = 0; this.zc = this.cabeca(this.u); if (era >= 0) this.M.manda(); }
  muda(f, d) {
    const g = this.g, era = this.fa; this.fa = f; this.tk = ''; if (d > 60 || g.missions.run || era === undefined) return; if (f === 1) { g.audio.toca?.('w_apito', { v: 0.6 }); if (this.solto) g.n.daqui(1.4, () => this.boletim()); } if (f === 3) this.diz('O próximo desfile sai daqui a pouco.');
  }

  // ---------- O sítio ----------
  monta() {
    const g = this.g, m = g.n.m, J = g.player, N = TEL ? 0 : { movel: 0, baixa: 1, media: 2 }[g.qname] ?? 2; this.despacha();
    const T = this.T = palco(g, TR.x, TR.y, TR.z, TR.yaw, { w: 7, d: 3.4, h: 0.85, cor: '#123a52', larg: 5.4, alt: 2.5, pulpitos: [], brilho: 0.7, cores: ['#36c5d8', '#ffd75e', '#ff6a4a'], fundo }); const X = this.X = new Montagem(g, TR.x, TR.y, TR.z, TR.yaw), h = 0.85;
    /* a mesa do júri, com a toalha às três cores, e a taça */ X.caixa(-1.5, h, 0.55, 2.7, 0.76, 0.6, '#f3ead6', { solido: true }); for (let i = 0; i < 3; i++) X.caixa(-2.4 + i * 0.9, h + 0.1, 0.862, 0.88, 0.56, 0.015, GRUPOS[i].cor); X.caixa(2.75, h, 0.9, 0.5, 0.9, 0.5, '#7a1f2a', { solido: true }); X.a.lathe(2.75, 0.9, [[0.001, h + 0.9], [0.12, h + 0.9], [0.13, h + 0.95], [0.035, h + 1.02], [0.03, h + 1.14], [0.14, h + 1.24], [0.19, h + 1.5], [0.2, h + 1.52], [0.17, h + 1.5], [0.02, h + 1.28]], 20, [0.95, 0.68, 0.16]); for (const s of [-1, 1]) X.a.tube([[2.75 + s * 0.17, h + 1.46, 0.9], [2.75 + s * 0.3, h + 1.42, 0.9], [2.75 + s * 0.27, h + 1.26, 0.9], [2.75 + s * 0.14, h + 1.24, 0.9]], 0.015, 6, [0.95, 0.68, 0.16]);
    for (const a of [-3.3, 3.3]) X.tubo([[a, h, -1.62], [a, 6.7, -1.62]], 0.06, '#8d9296', 6); X.caixa(0, 4.42, -1.56, 7.3, 2.36, 0.16, '#0d0f12'); this.led = X.quadro(0, 5.6, -1.46, 0, 7, 2.1, (c, w, q) => this.ecra(c, w, q), { brilho: 1.05, px: TEL ? 56 : 90 }); X.acaba(); T.mostra(true); X.mostra(true);
    /* bandeirinhas de um lado ao outro da avenida */ const B = this.B = new Montagem(g, EIXO, 0, 0, 0), CORES = GRUPOS.flatMap(q => [q.cor, q.c2]).map(c => col(c)); for (const z of N ? [0, 36, 65, 91, 127] : [36, 65, 91]) { for (const x of [-10.7, 11.6]) { B.tubo([[x, 0.1, z], [x, 6.3, z]], 0.05, '#e9e2d0', 6); B.a.sphere(x, 6.34, z, 0.1, 0.1, 0.1, col('#f5b81e'), null, 8, 6); B.solido(x, 0, z, 0.14, 6.2, 0.14); } const n = 26, y = t => 6.2 - 1.05 * 4 * t * (1 - t), L = []; for (let j = 0; j <= n; j++) L.push([-10.7 + 22.3 * j / n, y(j / n), z]); B.a.tube(L, 0.008, 3, [0.8, 0.78, 0.7]); for (let j = 0; j < n; j++) { const [a, p] = L[j], [b, q] = L[j + 1], c = CORES[(j + (z & 3)) % 6], v = [[a + 0.06, p, z], [b - 0.06, q, z], [(a + b) / 2, (p + q) / 2 - 0.58, z], [(a + b) / 2, (p + q) / 2 - 0.58, z]]; B.a.quad(v[1], v[0], v[2], v[2], [0, 0, -1], [[0, 0], [1, 0], [1, 1], [0, 1]], c); B.a.quad(v[0], v[1], v[2], v[2], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], c); } } B.acaba().mostra(true);
    /* os grupos */ const W = g.phys.world; this.D = GRUPOS.map((Q, i) => {
      const L = [], z = this.zDe(i), y = 0, poe = (x, k, look, v, papel, h = 0) => { L.push({ x, k, papel, h, q: [EIXO + x, y + h, z + k, 0, traje(look, papel === 'porta' ? Q.c2 : papel === 'toca' ? Q.c3 : Q.cor, papel === 'toca' ? Q.cor : Q.c2), v, 1] }); }; poe(0, 6.3, PORTA[i], 1, 'porta'); const S = PASSISTAS[i]; let n = 0; for (const k of N > 0 ? [4, 2.2] : [3.6]) for (const x of [-2.7, -0.9, 0.9, 2.7]) poe(x + (k < 3 ? 0.5 : 0), k - abs(x) * 0.12, S[n % 8], n++ % 6, 'passista'); for (const x of N > 0 ? [-1.9, 0, 1.9] : [-1, 1]) poe(x, 0.35, TOCAM[(n + i) % 3], n++ % 6, 'toca'); poe(0, -3.35, REI[i], 2, 'rei', 0.98);
      const G = m.gente?.grupo?.({ id: 'carnaval:' + i, x: EIXO, z, y, raio: 9, n: L.length, pose: 'desfile', desfile: true, forca: 0.8, lugares: L.map(o => o.q), folga: 0.7, quando: () => this.fase < 3 }) || null; G?.g.forEach((e, k) => { const o = e.o_ = L[k]; e.kk = this.pose(i, o, 0); e.km = o.papel === 'porta' ? 'est' + i : null; e.costas = o.papel === 'toca' ? 'bombo' + i : o.papel === 'rei' || (o.papel === 'passista' && k < 5) ? 'penas' + i : null; });
      const [a, b] = carro(i), o = new THREE.Group(), q = new THREE.Mesh(a, g.M.prop); q.castShadow = q.receiveShadow = true; o.add(q, new THREE.Mesh(b, g.M.neon)); o.position.set(EIXO, 0, z - 4.2); g.scene.add(o); const e = objecto(g, 'est' + i); e.rotation.set(0, 0, 0); g.scene.add(e); const rb = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(EIXO, 0.55, z - 4.2)); W.createCollider(R.ColliderDesc.cuboid(1.32, 0.5, 2.6).setCollisionGroups(FG.STATIC).setFriction(0.8), rb); return { G, L, o, e, rb };
    });
    /* quem vem ver, nos dois passeios */ const pub = [], PALMAS = [11, 24, 63, 76, 89, 102, 115, 128]; for (const [x, q] of [[-351.5, 1.25], [-352.7, 1.7], [-327.3, 1.9]]) for (let z = 14; z < 136; z += q) { const X0 = x + sin(z * 3.7 + x) * 0.22, Z0 = z + cos(z * 5.1) * 0.2; if (x < -350 && (PALMAS.some(p => abs(p - Z0) < 0.95 && x < -350.9) || (Z0 > 21.5 && Z0 < 35.5 && x < -352) || abs(Z0 - this.chega.z) < 1.4)) continue; pub.push([X0, 0.16, Z0, x < EIXO ? PI / 2 : -PI / 2]); } const cheio = pub.map(p => [abs(p[2] - TR.z - 8) + 26 * abs(sin(p[2] * 12.9 + p[0] * 7.7)), p]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
    this.pub = m.gente?.grupo?.({ id: 'carnaval:pub', x: EIXO, z: 76, y: 0.16, raio: 62, n: [16, 26, 40][N], pose: 'olha', forca: 0.6, lugares: cheio.slice(0, [16, 26, 40][N]), folga: 1, looks: GENTE, quando: () => this.fase < 3 || this.nr > 1 }) || null;
    const C = this.tr = new Tribuna({ g }, T, this.pub, { x: -356, z: TR.z }), sobe = (k, look, v, x, z, y, nome, pose) => { const e = C.sobe(k, look, v, x, z, y, nome); if (e) { e.parado = pose; e.gesto(pose, 1e9); } }; sobe('mila', 'elega3', 1, 1.2, 0.85, 0.1, 'Mila Cacimbo', POSE.canta); sobe('ju1', 'elego5', 1, -2.2, 0.0, 0, 'Júri', POSE.aplaude); if (N) sobe('ju2', 'avo1', 2, -0.9, 0.0, 0, 'Júri', POSE.aplaude); this.pz = 4;
    this.som = m.musica?.coluna?.({ id: 'carnaval', pos: this.foco, x: EIXO, y: 2.2, z: TR.z, genero: 'kazukuta', lista: [...doGenero('kazukuta'), ...doGenero('rebita'), ...doGenero('semba')], raio: 105, volume: 1.35, quando: () => !!this.X && this.fase < 3 }) || null;
  }
  // A avenida livre: quem estiver no sítio da tribuna sai, os carros parados na faixa vão para outro lado
  despacha() {
    const g = this.g, J = g.player, F = g.n.m.frota, p = this.onde; if (p.x < -360 && p.x > -366.5 && abs(p.z - TR.z) < 6 && p.y < 9) { J.exit?.(); J.place(-354.5, 0.2, TR.z, PI / 2); } for (let z = SAIDA - 10; z < 146; z += 11) g.traffic.desocupa?.(EIXO, z, 9.5);
    for (const v of [...g.vehicles]) { if (v.remoto || v === J.car || v.driver || v.pos.y > 9 || v.pos.z < SAIDA - 22 || v.pos.z > 146 || v.pos.x > -332 || v.pos.x < -366 || (v.pos.x < -348 && abs(v.pos.z - TR.z) > 8)) continue; if (F?.minhas?.some(e => e.v === v) || v.owned) { const q = F.lugarLivre(v.S, { x: -330, z: 190 }, 3, 160); if (q) v.teleport(q.x, g.city.ground(q.x, q.z) + 0.7, q.z, q.yaw); } else if (!v.keep) v.remove(); }
  }
  desmonta() { if (!this.X) return; const g = this.g, W = g.phys.world; if (this.tr?.disse) g.hud.leg.solta?.(); this.tr?.desce(); this.pub?.tira?.(); for (const q of this.D) { q.G?.tira?.(); q.o.removeFromParent(); q.e.removeFromParent(); W.removeRigidBody(q.rb); } this.T.tira(); this.X.tira(); this.B.tira(); g.n.m.musica?.apaga?.('carnaval'); this.pap.para(); this.X = this.T = this.B = this.D = this.tr = this.pub = this.led = this.som = null; }

  // ---------- O desfile ----------
  // O que faz cada um: o grupo dança todo o mesmo passo e muda de tempos a tempos
  pose(i, o, f) {
    const u = this.u, w = this.win - 1, anda = this.vd > 0.12; if (o.papel === 'porta') return POSE.estandarte; if (o.papel === 'toca') return f === 1 ? POSE.ombros : POSE.batuca; if (f === 2 && w >= 0 && w !== i) return o.papel === 'rei' ? POSE.aplaude : (o.x + o.k) % 2 > 0.6 ? POSE.aplaude : POSE.ombros; if (f === 2 && w === i) return floor(u / 5) % 3 === 0 ? POSE.festeja : PARADO[floor(u / 6) % 6]; if (o.papel === 'rei') return ANDAR[floor(u / 8 + i) % 2]; if (anda) return ANDAR[floor(u / 7 + i) % 3]; return this.act === i ? PARADO[floor(u / 7 + i * 2) % 6] : f === 1 ? POSE.ombros : ANDAR[floor(u / 8 + i) % 3];
  }
  anda(dt, u, f) {
    const g = this.g, P = this.onde, perto = this.perto(P.z), muda = (this.tp = (this.tp || 0) - dt) < 0; if (muda) this.tp = 0.25; this.foco.z = this.zDe(perto);
    this.D.forEach(({ G, L, o, e, rb }, i) => {
      const z = this.zDe(i), t = g.time, B = this.bt || 0; o.position.set(EIXO, 0.025 * abs(sin(B * PI)), z - 4.2); o.rotation.z = this.vd > 0.1 ? sin(t * 1.3 + i) * 0.008 : 0; rb.setNextKinematicTranslation({ x: EIXO, y: 0.55, z: z - 4.2 }); if (!G) return; G.z = z; G.v = this.vd; for (const p of G.g) { const q = p.o_; p.hx = EIXO + q.x; p.hz = z + q.k; p.hy = q.h; p.hyaw = this.vd < 0.12 && (this.act === i || f > 0) && q.papel !== 'rei' ? -PI / 2 * 0.86 : 0; if (muda) p.kk = this.pose(i, q, f); }
      /* ao longe ninguém leva nada nas mãos: o estandarte vê-se à mesma */ const b = G.g[0], tem = b._b?.maoM && b._b.root.visible; e.visible = !tem && !b.fora && f < 3; if (e.visible) { e.position.set(b.pos.x + sin(b.yaw) * 0.36, 1.32, b.pos.z + cos(b.yaw) * 0.36); e.rotation.y = b.yaw; }
    });
  }
  praca(dt, d, f, u) {
    const g = this.g, T = this.tr, G = this.pub; this.pap.update(dt); T.arruma(); T.update(dt); const B = g.n.m.musica?.batida?.(this.foco.x, this.foco.z); this.bt = B && B.forca > 0 ? (B.compasso || 0) * 4 + (B.passo || 0) / 4 + (B.fase || 0) / 4 : g.time * 1.9;
    /* os bombos do grupo que vai mais perto batem ao tempo da música */ const q = floor(this.bt); if (q !== this.bq) { this.bq = q; if (f < 3 && d < 60) g.audio.toca?.('b_bombo', { v: q % 2 ? 0.28 : 0.42, r: q % 2 ? 1.25 : 0.95, x: EIXO, y: 1.1, z: this.foco.z, raio: 46 }); }
    if ((this.te -= dt) < 0) { this.te = 0.8; const k = `${f}:${this.act}:${this.voto}:${this.win}:${f === 1 ? floor(u) : ''}:${this.som_()}`; if (k !== this.tk) { this.tk = k; this.led.pinta((c, w, h) => this.ecra(c, w, h)); } if (G) for (const e of G.g) { const i = this.perto(e.pos.z), D = this.zDe(i) - e.pos.z, ha = abs(D) < 17; e.hyaw = ha ? atan2(EIXO - e.pos.x, D * 0.8) : e.hx < EIXO ? atan2(EIXO - e.pos.x, this.zDe(this.perto(e.pos.z)) > e.pos.z ? 7 : -7) : -PI / 2; e.kk = ha ? [POSE.aplaude, POSE.acena, POSE.filma, POSE.ombros, POSE.festeja, POSE.aplaude, POSE.ponta][floor(e.sem * 6.99)] : e.sem < 0.4 ? POSE.ombros : POSE.olha; } }
    if (this.act !== this.va) { this.va = this.act; if (this.act >= 0 && f === 0) { this.junta('g' + this.act, GRUPOS[this.act].frase, 'onda'); if (d < 60) g.n.m.gente?.mult?.clamor?.(d, 0.8); } }
    if (!T.fila.length && !T.quem && (this.pz -= dt) < 0) { this.pz = 24; if (f === 0) this.junta('a', 'Boa banda! Começou o Carnaval da Marginal!', 'onda') || (u > 40 && this.junta('b', 'Quem quiser, entre no grupo e dance!', 'aplauso')) || (this.act < 0 && u > 90 && this.junta('c', 'Escolham bem: no fim há votação!', 'nada')); }
  }
  som_() { return this.br.join() + this.outros().map(a => a.ev[4]).join(); }
  junta(k, txt, r) { if (this.dito[k]) return false; this.dito[k] = 1; this.tr?.junta(['mila', txt, r]); return true; }
  // Brilho de cada grupo, 0 a 9: o melhor que lá se dançou
  brilho(i) { let b = this.br[i]; for (const a of this.outros()) if (a.ev[2] >> 2 === this.ronda) b = max(b, floor((a.ev[4] | 0) / 10 ** i) % 10); return b; }
  votos(i) { let n = this.voto === i + 1 ? 1 : 0; for (const a of this.outros()) if (a.ev[2] >> 2 === this.ronda && (a.ev[2] & 3) === i + 1) n++; return n; }
  // A nota: o júri (igual para todos), o brilho e os votos de quem lá está
  nota10(i) { return 5 + acaso(this.h, 60 + this.ronda * 5 + i) * 3 + this.brilho(i) * 0.17 + min(5, this.votos(i)) * 1.1; }
  ecra(c, w, h) {
    const f = this.fase, k = f === 2 && this.win ? this.win - 1 : this.act; c.fillStyle = '#0c2436'; c.fillRect(0, 0, w, h); if (f === 1) { letra(c, 'VOTA NO MELHOR', w / 2, h * 0.16, h * 0.2, w * 0.8, '#fff6df'); GRUPOS.forEach((q, i) => { const y = h * (0.42 + i * 0.21), v = this.votos(i); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(w * 0.5, y - h * 0.06, w * 0.38, h * 0.12); c.fillStyle = q.cor; c.fillRect(w * 0.5, y - h * 0.06, w * 0.38 * clamp(this.nota10(i) / 14, 0.1, 1), h * 0.12); letra(c, q.nome.toUpperCase(), w * 0.47, y, h * 0.13, w * 0.43, '#fff', 'right'); letra(c, String(v), w * 0.94, y, h * 0.15, w * 0.08, '#ffe08a'); }); return; }
    if (k < 0) { fundo(c, w, h); c.fillStyle = 'rgba(12,36,54,.55)'; c.fillRect(0, h * 0.64, w, h * 0.36); letra(c, f === 3 ? 'O PRÓXIMO DESFILE JÁ SAI' : 'O DESFILE VEM A DESCER', w / 2, h * 0.82, h * 0.18, w * 0.9, '#fff6df'); return; }
    const q = GRUPOS[k], g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, q.c3); g.addColorStop(0.5, q.cor); g.addColorStop(1, q.c2); c.fillStyle = g; c.fillRect(0, 0, w, h); papel(c, w, h, ['#fff', q.c3, q.c2], 40); c.fillStyle = 'rgba(10,20,30,.45)'; c.fillRect(0, h * 0.2, w, h * 0.6); letra(c, f === 2 ? 'A TAÇA É' : 'NA AVENIDA', w / 2, h * 0.32, h * 0.15, w * 0.8, '#ffe9b0'); letra(c, (f === 2 ? q.o : q.nome).toUpperCase(), w / 2, h * 0.58, h * 0.32, w * 0.92, '#fff');
  }

  // ---------- Dançar com um grupo ----------
  convite(d) {
    const g = this.g, J = g.player, f = this.fase; if (d > 40 || !this.X || J.car || !this.solto || g.n.act || g.n.falando || g.missions.run || (f === 0 && this.V - this.u < 8) || (f === 2 && this.R - this.pausa - this.u < 16)) return; const i = this.perto(J.pos.z), dx = J.pos.x - EIXO, dz = J.pos.z - this.zDe(i); if (abs(dx) > 7.5 || dz < -7 || dz > 11 || (f === 2 && i !== this.win - 1)) return; if (g.n.accao('carnaval:danca', `Dançar com ${GRUPOS[i].com}`, { tecla: 'G', d: 0.6 })) this.danca(i);
  }
  async danca(i) {
    const g = this.g, n = g.n, G = n.m.gente, J = g.player, I = g.input, guia = new Guia(g), S = new Passos(g); let fim = false, saiu = false, C = null, t = 0; if (!n.comeca('danca', () => { fim = true; C?.fecha(); G.olho.solta(guia); guia.apos = null; guia.larga(); })) return;
    const nl = this.outros().filter(a => a.ev[1] === i + 1).length, [vx, vk] = VAGAS[nl % VAGAS.length], X = EIXO + vx, Z = () => this.zDe(i) + vk; this.com = i + 1; this.M.manda(); J.dropCable?.(); J.largaCoisa?.(); guia.liga(); let k = 1;
    /* a câmara vai à frente, a andar para trás com o grupo */ G.olho.usa((P, A, dt) => { t += dt; const a = sin(t * 0.21) * 0.5 - (vx > 0 ? -0.24 : 0.24), D = 4.3 - (C ? C.carga * 0.5 : 0); P.set(J.pos.x + sin(a) * D, J.pos.y + 1.55, J.pos.z + cos(a) * D); A.set(J.pos.x - sin(a) * 0.4, J.pos.y + 1.02, J.pos.z - 0.6); return 48; }, guia, 1);
    let e0 = 0; await G.cada(dt => { e0 += dt; const D = hypot(J.pos.x - X, J.pos.z - Z()); if (D > 0.12 && e0 < 6) { guia.vai(X, Z(), 0, 2.2 + this.vd); return fim; } return true; }); if (fim) { this.com = 0; this.M.manda(); return; }
    C = new Compasso(g, { nivel: n.m.noite?.nivel || 1, genero: 'kazukuta', voltas: 7, titulo: GRUPOS[i].nome, onde: [this.foco.x, this.foco.z] }); S.vai(POSE.ombros, C.b); S.w = 1; guia.apos = (b, dt) => { S.aplica(b, dt, C.b); };
    if (!g.stats.dancas) g.hud.hint('Quando a seta chega ao aro, carrega na mesma direcção (setas ou <b>W A S D</b>). A estrela vale o dobro.', 8, 'Quando a seta chega ao aro, toca no botão da mesma cor. A estrela vale o dobro.');
    await G.cada(dt => {
      if (fim || J.st === 'rag' || g.dying || !this.X) return true; if (I.pressed('KeyE')) { I.hit.KeyE = 0; saiu = true; return true; } g.hud.prompt('<b>E</b> Parar de dançar'); k = damp(k, 0, 3, dt); C.o.onde = [this.foco.x, this.foco.z]; guia.cola(damp(J.pos.x, X, 6, dt), damp(J.pos.z, Z(), 14, dt), 0, this.vd > 0.12 ? this.vd : 0);
      for (const q of C.update(dt)) { if (q.t === 'passo') S.passo(q.f.T[1], q.f.b0); else if (q.t === 'nota') { if (q.e && q.r) { S.congela(C.b); this.pub?.reage?.('aplauso', 1.6); g.audio.tone?.(660, 990, 0.12, 0.07, 'triangle'); } else S.bate(q.k, q.r); if (!q.r) g.audio.tone?.(180, 120, 0.09, 0.06, 'sine'); } } return C.fim;
    });
    const nota = C.nota, res = { nota, carga: C.carga, maior: C.maior, certas: C.certas, total: C.total, saiu: saiu || fim }; if (!fim) n.acaba('fim'); this.com = 0; if (!res.saiu) { g.stats.dancas = (g.stats.dancas || 0) + 1; g.stats.melhorDanca = max(g.stats.melhorDanca || 0, round(nota * 100)); n.m.noite?.fecho?.(res, '', 0); const b = round(nota * 9), v = max(0, b - this.br[i]); if (v && this.fase < 2) { this.br[i] = b; this.s += v * 5; this.diz(`Deste brilho ${GRUPOS[i].o.replace(/^d/, 'a')}!`); } else if (this.fase === 2) this.s += 5; const kz = nota > 0.3 ? round(n.ganho(nota * this.e.kz * 0.3) / 50) * 50 : 0; if (kz > (this.jaKz || 0)) { n.recebe(kz - (this.jaKz || 0), 'Dança no Carnaval'); this.jaKz = kz; } } this.M.manda();
  }

  // ---------- A votação ----------
  votacao(d) { if (d < 60 && !this.fb && !this.voto) this.junta('v', 'Acabou o desfile. Quem leva a taça?', 'onda'); }
  boletim() {
    const g = this.g, n = g.n; if (this.fase !== 1 || this.fb || !this.solto || g.missions.run || n.act) return; if (n.pilha.length) n.fechaTudo(); this.fb = n.menu({ titulo: 'Quem leva a taça?', sub: 'Um voto por pessoa. Podes mudar até ao fim.', classe: 'lado', vivo: true, itens: () => GRUPOS.map((q, i) => ({ nome: q.nome, desc: this.voto === i + 1 ? 'O teu voto' : ['Ondas, penas azuis e um peixe a saltar', 'O sol inteiro em cima de um carro', 'O maior bombo da banda'][i], valor: this.brilho(i) ? '★'.repeat(max(1, round(this.brilho(i) / 3))) : '', faz: () => this.votaEm(i) })), fim: () => { this.fb = null; } });
  }
  votaEm(i) { if (this.fase !== 1) return; if (!this.voto) this.s += 5; this.voto = i + 1; this.tk = ''; this.M.manda(); this.diz(`Votaste ${GRUPOS[i].o.replace(/^d/, 'n')}.`); this.g.audio.tone?.(520, 700, 0.1, 0.07, 'triangle'); }
  get botoes() { return this.fase === 1 ? [{ t: this.voto ? 'Mudar o voto' : 'Votar', f: () => this.boletim() }] : []; }
  // Quem conta é o aparelho de número mais baixo; os outros esperam uns segundos pela conta dele
  conta(u) {
    const O = this.outros(), eu = chapa(this.g.rede.eu?.id), k = this.ronda * 4; let w = 0; for (const a of O) if ((a.ev[5] | 0) >> 2 === this.ronda && (a.ev[5] & 3)) w = a.ev[5] & 3; if (!w && (u > this.V + VOTA + 4 || !O.some(a => chapa(a.id) < eu))) { let m = -1; for (let i = 0; i < 3; i++) { const v = this.nota10(i); if (v > m) { m = v; w = i + 1; } } } if (!w) return; this.win = w; this.tk = ''; this.fb?.fecha(); this.M.manda(); const g = this.g, q = GRUPOS[w - 1]; if (this.d > 75 || g.missions.run) return;
    this.tr?.corta?.(['mila', `E a taça vai para ${q.com}!`, 'onda']); g.audio.success?.(); this.pap.chove(EIXO, 0, this.zDe(w - 1), 8, 34, [q.cor, q.c2, q.c3, '#ffffff']); g.n.m.gente?.mult?.clamor?.(this.d, 1.4); g.hud.big?.(`${q.ganhou} ${q.com}!`, 'bom'); const dancei = this.br[w - 1] > 0, votei = this.voto === w; if (dancei || votei) { this.s += (dancei ? 20 : 0) + (votei ? 10 : 0); const v = round(g.n.ganho(this.e.kz * ((dancei ? 0.4 : 0) + (votei ? 0.2 : 0))) / 50) * 50; if (v) g.n.recebe(v, dancei ? 'O teu grupo ganhou' : 'Votaste no vencedor'); this.M.manda(); }
  }

  // ---------- O que se diz ----------
  get estado() { return [this.com, this.ronda * 4 + this.voto, this.s, this.br[0] + this.br[1] * 10 + this.br[2] * 100, this.ronda * 4 + this.win]; }
  get resta() { const f = this.fase, b = this.e.t0 + this.ronda * this.R * 1000; return f < 0 ? this.e.t1 : b + 1000 * [this.V, this.V + VOTA, this.R - this.pausa, this.R][f]; }
  sub(d) { const f = this.fase; if (f < 0 || d > 90) return this.M.fica(d); return f === 0 ? this.act >= 0 ? GRUPOS[this.act].nome : 'O desfile vem a descer' : f === 1 ? this.voto ? 'Voto entregue' : 'Vota no melhor grupo' : f === 2 ? this.win ? `Taça: ${GRUPOS[this.win - 1].nome}` : 'A contar os votos' : 'Já sai outro desfile'; }
  get txt() { const f = this.fase; return f === 1 ? 'Os três grupos já passaram. Escolhe o melhor: tens meio minuto.' : f === 2 ? 'Já há vencedor. Vai festejar com o grupo que ganhou!' : f === 3 ? `O próximo desfile sai daqui a ${conta(max(0, this.resta - this.g.comum.agora))}.` : 'Três grupos descem a Marginal. Entra num e dança com ele: quanto melhor danças, mais brilho lhe dás. No fim há votação.'; }
  nota(s) { return `${s} pontos de brilho`; }
  get premio() { return this.e.kz; }
  tira() {
    const g = this.g; this.rua(); this.fb?.fecha(); if (this.com && g.n.act?.nome === 'danca') g.n.acaba('fim'); if (!this.X) return; /* com gente a ver, o desfile só se desfaz quando se afastarem */ const fim = g.time + 60, D = this.D; for (const q of D) if (q.G) q.G.quando = () => false; const vai = () => { const F = g.focus; if (!this.X) return; if (g.n.dentro || g.time > fim || hypot(F.x - EIXO, max(0, abs(F.z - MEIO) - LONGE)) > 130) this.desmonta(); else { this.pap.update(0); g.n.daqui(2, vai); } }; vai();
  }
}
