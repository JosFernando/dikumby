// O quintal do Sô Adão: três quartos de aluguer ao fundo, muro por acabar, mesa de dominó, tambor de água e papaieira. Há um perto de cada banda,
// sempre no mesmo sítio para toda a gente (js/trilhos/ conta o que lá se passa). Só se monta quando alguém se aproxima.
// n.m.quintal: de(banda), meu, q.p(x, z) → [x, z] no mundo, q.em(x, z) → { x, z, y }, q.porta(i), muro(on)
import * as THREE from 'three';
import { Montagem } from '../civica/palco.js';
import { col, shade } from '../geo.js';
import { cil } from '../missoes/guiao.js';
// Medidos com a cidade montada: terreno plano, nada por cima, e caminho a pé da banda até ao portão (dev/jan/x_quintais2.mjs)
const SITIOS = { Sambizanga: [494.3, -560, 2.749], Rangel: [867.3, -376.5, 5.89], Cazenga: [1053.3, -470.2, 4.712], Maianga: [270.7, 414.4, 5.105], Samba: [239.3, 944.3, 2.749], Prenda: [473.4, 615.4, 5.105], Ingombota: [-356.9, -269.8, 1.571], Miramar: [85.9, -412.9, 1.178], 'Bairro Operário': [354.5, -346.7, 3.142], Marçal: [724.8, -260, 4.712], 'São Paulo': [456.3, -304.4, 1.571], 'Hoji-ya-Henda': [731.1, -526.9, 5.105], Palanca: [1053, -123.1, 4.712], Cassequel: [795.3, 77.7, 1.571], 'Rocha Pinto': [711.3, 905.2, 4.712], 'Vila Alice': [619.3, -130.3, 5.89], Maculusso: [279.7, 163.5, 3.534], Kinaxixi: [137.8, -104.9, 2.749], Coqueiros: [-271.3, 383.2, 3.142], 'Praia do Bispo': [-232.3, 757.4, 1.571], Chicala: [-469.2, 440.8, 5.89], 'Ilha do Cabo': [-623, -195.5, 4.712], Mussulo: [215.7, 1299.8, 2.356], Corimba: [466.8, 1066.5, 2.356], Golfe: [1056.9, 121.4, 4.32], Talatona: [827.9, 1094.5, 0], Benfica: [854.5, 1398.8, 0.393], Kilamba: [1431.4, 735.3, 2.749], Viana: [1138, -497.4, 4.712], Zango: [1452.7, -117.4, 1.963], Cacuaco: [827.1, -836.1, 3.142], Mulenvos: [1094.8, -717.8, 3.534], Bita: [1354.4, 1050.7, 0] };
export const PORTAS = [-3.3, 0, 3.3], NOME_PORTA = ['a porta azul', 'a porta castanha', 'a porta verde'], CORES = ['#3f6f9c', '#7a4630', '#3d7a52'], FRENTE = -0.9, MURO = 3.7;
const hyp = (a, b) => Math.sqrt(a * a + b * b), CASA = ['#cf9a63', '#c9beae', '#9fb6c4'];

// Fiadas de blocos: de x0 a x1, a fiada f, no muro da frente
export const BLOCO = { w: 0.42, h: 0.21, d: 0.16 };
function fiada(k, x0, x1, f, s = 0) { let i = 0; for (let x = x0 + (f % 2 ? -BLOCO.w / 2 : 0); x < x1 - 0.02; x += BLOCO.w, i++) { const a = Math.max(x0, x), b = Math.min(x1, x + BLOCO.w); if (b - a > 0.05) k.a.box(a + 0.006, f * BLOCO.h, MURO - BLOCO.d / 2, b - 0.006, (f + 1) * BLOCO.h - 0.012, MURO + BLOCO.d / 2, shade('#9b968d', 0.9 + ((i * 7 + f * 3 + s) % 5) * 0.045), null, f === 0); } k.a.box(x0, 0, MURO - BLOCO.d / 2 + 0.015, x1, (f + 1) * BLOCO.h - 0.012, MURO + BLOCO.d / 2 - 0.015, col('#6f6a62'), null); }

class Lugar {
  constructor(g, nome, [x, z, yaw]) { this.g = g; this.nome = nome; this.x = x; this.z = z; this.yaw = yaw; this.C = Math.cos(yaw); this.S = Math.sin(yaw); this.k = null; }
  // y do chão batido: o ponto mais alto do terreno que tapa
  get y() { if (this._y === undefined) { let y = -99; for (const a of [-5, -2.5, 0, 2.5, 5]) for (const b of [-3.7, 0, 3.7]) { const [x, z] = this.p(a, b); y = Math.max(y, this.g.city.ground(x, z)); } this._y = y + 0.03; } return this._y; }
  p(x, z) { return [this.x + this.C * x + this.S * z, this.z - this.S * x + this.C * z]; }
  em(x, z) { const [X, Z] = this.p(x, z), fora = z > 3.95 || Math.abs(x) > 5.2; return { x: X, z: Z, y: fora ? this.g.city.ground(X, Z) : this.y }; }
  v(x, y, z) { const [X, Z] = this.p(x, z); return new THREE.Vector3(X, this.y + y, Z); }
  // De um ponto do mundo para as coordenadas do quintal
  local(X, Z) { const a = X - this.x, b = Z - this.z; return [this.C * a - this.S * b, this.S * a + this.C * b]; }
  dentro(X, Z) { const [x, z] = this.local(X, Z); return Math.abs(x) < 5 && z > FRENTE - 0.1 && z < MURO; }
  porta(i) { const a = this.em(PORTAS[i], FRENTE + 0.55), b = this.em(PORTAS[i], FRENTE); return { ...a, yaw: this.yaw, nx: this.S, nz: this.C, px: b.x, pz: b.z }; }
  ergue() {
    const g = this.g, k = this.k = new Montagem(g, this.x, this.y, this.z, this.yaw), a = k.a, C = (...q) => k.caixa(...q); let r = 7; const ran = () => (r = (r * 16807) % 2147483647) / 2147483647;
    C(0, -0.62, 0, 10.5, 0.62, 7.8, '#b1905f', { solido: true }); for (let i = 0; i < 9; i++) C(-4 + ran() * 8, 0, -0.2 + ran() * 3.4, 0.5 + ran() * 0.9, 0.006, 0.4 + ran() * 0.6, shade('#b1905f', 0.9 + ran() * 0.16), { yaw: ran() * 3 });
    // Os três quartos
    k.solido(0, 0, -2.3, 10.1, 2.62, 2.8); for (let i = 0; i < 3; i++) { const x = PORTAS[i], xa = x - (i ? 1.65 : 1.75), xb = x + (i < 2 ? 1.65 : 1.75); /* cada quarto acaba onde o outro começa */ a.box(xa, 0, -3.7, xb, 2.7, FRENTE, col(CASA[i]), null); a.box(xa, 0, FRENTE, xb, 0.38, FRENTE + 0.015, shade(CASA[i], 0.62), null); C(x, 0, FRENTE + 0.02, 1.04, 2.1, 0.07, '#e4d9c2'); C(x, 0.03, FRENTE + 0.045, 0.84, 1.98, 0.05, CORES[i]); for (const h of [0.35, 1.15]) C(x, h, FRENTE + 0.075, 0.6, 0.62, 0.02, shade(CORES[i], 0.82)); cil(a, x + 0.33, 1.02, FRENTE + 0.09, 0.028, 0.05, col('#d8b24a'), 8); C(x, 0, FRENTE + 0.28, 1.1, 0.07, 0.42, '#8f887c'); const w = x + 0.98; C(w, 1.08, FRENTE + 0.01, 0.68, 0.74, 0.05, '#e4d9c2'); C(w, 1.13, FRENTE + 0.03, 0.56, 0.62, 0.04, '#23303a'); for (let j = 0; j < 4; j++) C(w - 0.21 + j * 0.14, 1.13, FRENTE + 0.06, 0.018, 0.62, 0.018, '#5b534a'); a.sphere(x, 2.3, FRENTE + 0.16, 0.05, 0.06, 0.05, col('#f3e7c4'), null, 8, 6); }
    // Zinco com pedras em cima, para o vento não o levar
    a.m = new THREE.Matrix4().makeRotationX(0.085).setPosition(0, 2.74, -2.3); for (let i = 0; i < 26; i++) a.box(-5.25 + i * 0.404, 0, -1.6, -5.25 + i * 0.404 + 0.4, 0.03 + (i % 2) * 0.025, 1.78, shade(i % 7 === 3 ? '#a8623a' : '#9aa1a5', 0.86 + ran() * 0.2), null, true); for (const [x, z] of [[-4.2, -1.1], [-1.4, 0.6], [0.9, -0.9], [2.8, 0.9], [4.6, -0.3]]) a.sphere(x, 0.11, z, 0.17, 0.11, 0.14, shade('#8b8478', 0.8 + ran() * 0.3), null, 7, 5); a.m = null;
    // Muros dos lados e o bocado da frente que já está feito
    for (const s of [-1, 1]) { C(s * 5.08, 0, 1.4, 0.16, 1.9, 4.6, '#b9a98c', { solido: true }); C(s * 5.08, 1.9, 1.4, 0.22, 0.06, 4.6, '#8f887c'); } C(-4.15, 0, MURO, 1.9, 1.9, 0.16, '#b9a98c', { solido: true }); C(-4.15, 1.9, MURO, 1.9, 0.06, 0.22, '#8f887c'); C(4.1, 0, MURO, 2.1, 1.9, 0.16, '#b9a98c', { solido: true }); C(4.1, 1.9, MURO, 2.1, 0.06, 0.22, '#8f887c'); for (const x of [1.02, 2.98]) C(x, 0, MURO, 0.24, 2.12, 0.24, '#a4947a', { solido: true });
    C(3.0, 0.06, 2.72, 0.05, 1.86, 1.72, '#3f6b63', { solido: true }); for (const h of [0.35, 1.05, 1.7]) C(2.965, h, 2.72, 0.03, 0.06, 1.7, '#2f514b');
    k.quadro(4.05, 1.2, MURO + 0.086, 0, 1.5, 0.72, (c, w, h) => { c.fillStyle = '#efe4c8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a3341f'; c.lineWidth = 7; c.strokeRect(5, 5, w - 10, h - 10); c.textAlign = 'center'; c.fillStyle = '#a3341f'; c.font = '400 40px "Lilita One","Arial Black",sans-serif'; c.fillText('QUARTOS', w / 2, h * 0.46, w - 26); c.fillStyle = '#2a211a'; c.font = '700 19px Arial'; c.fillText('Trata: Sô Adão', w / 2, h * 0.78, w - 26); });
    // Tambor da água, estendal, papaieira, banco e mesa de dominó
    cil(a, 4.55, 0, -0.42, 0.29, 0.86, col('#2f6db0'), 14); for (const h of [0.27, 0.56]) cil(a, 4.55, h, -0.42, 0.3, 0.03, col('#28598f'), 14); cil(a, 4.55, 0.86, -0.42, 0.25, 0.006, col('#8fc0cf'), 14); k.solido(4.55, 0, -0.42, 0.5, 0.86, 0.5); cil(a, 4.05, 0, -0.5, 0.17, 0.22, col('#c8391f'), 12);
    k.tubo([[-4.45, 0, -0.5], [-4.45, 2.05, -0.5]], 0.03, '#6b4a2e'); k.tubo([[-4.45, 0, 3.4], [-4.45, 2.05, 3.4]], 0.03, '#6b4a2e'); k.tubo([[-4.45, 2, -0.5], [-4.45, 1.93, 1.4], [-4.45, 2, 3.4]], 0.008, '#e6e2d6', 4); for (const [z, w, h, q] of [[0.05, 0.44, 0.58, '#d7492a'], [0.68, 0.5, 0.62, '#f0e8d6'], [1.32, 0.42, 0.74, '#2f6db0'], [1.95, 0.56, 0.5, '#e9b44c'], [2.62, 0.46, 0.66, '#5b8f4a']]) { C(-4.45, 1.95 - h, z, 0.018, h, w, q); for (const u of [-1, 1]) C(-4.45, 1.9, z + u * w * 0.4, 0.03, 0.08, 0.014, '#c9a565'); }
    k.tubo([[4.2, 0, 2.9], [4.16, 1.2, 2.88], [4.22, 2.5, 2.92], [4.2, 3.35, 2.9]], 0.085, '#8a7c62', 8); k.solido(4.2, 0, 2.9, 0.2, 2.6, 0.2); for (let i = 0; i < 9; i++) { const t = i * 0.698 + 0.2, l = 0.72 + ran() * 0.25, cx = Math.cos(t), sz = Math.sin(t); k.tubo([[4.2, 3.3, 2.9], [4.2 + cx * l * 0.6, 3.52, 2.9 + sz * l * 0.6], [4.2 + cx * l, 3.42, 2.9 + sz * l]], 0.014, '#7a9a4a', 4); a.sphere(4.2 + cx * l, 3.42, 2.9 + sz * l, 0.34, 0.05, 0.3, shade('#4f8a3a', 0.8 + ran() * 0.35), null, 8, 5); } for (let i = 0; i < 5; i++) a.sphere(4.2 + Math.cos(i * 1.3) * 0.13, 3.08 - (i % 2) * 0.13, 2.9 + Math.sin(i * 1.3) * 0.13, 0.075, 0.12, 0.075, col(i % 3 ? '#7f9a3a' : '#e0a030'), null, 7, 6);
    C(4.62, 0.4, 1.25, 0.36, 0.06, 1.5, '#8a5a34'); for (const z of [0.65, 1.85]) C(4.62, 0, z, 0.3, 0.4, 0.12, '#6b4a2e'); k.solido(4.62, 0, 1.25, 0.36, 0.46, 1.5);
    C(-1.7, 0.68, 1.35, 0.8, 0.05, 0.8, '#a5713f'); C(-1.7, 0, 1.35, 0.12, 0.68, 0.12, '#6b4a2e'); C(-1.7, 0, 1.35, 0.5, 0.05, 0.5, '#6b4a2e'); k.solido(-1.7, 0, 1.35, 0.7, 0.73, 0.7); for (let i = 0; i < 14; i++) C(-1.95 + (i % 7) * 0.082, 0.73, 1.25 + (i > 6 ? 0.15 : 0) + ran() * 0.05, 0.034, 0.012, 0.07, '#f4efe2', { yaw: (ran() - 0.5) * 1.2 }); for (const [x, z, q] of [[-2.5, 1.35, '#c8391f'], [-0.9, 1.35, '#2f6db0'], [-1.7, 0.55, '#e9b44c'], [-1.7, 2.15, '#3d7a52']]) { cil(a, x, 0.4, z, 0.17, 0.04, col(q), 12); for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.tubo([[x + u * 0.09, 0.41, z + w * 0.09], [x + u * 0.14, 0, z + w * 0.14]], 0.014, q, 5); }
    // Os blocos à espera, do lado de fora
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4 - i; j++) for (let l = 0; l < 2; l++) C(-4.6 + l * 0.46, i * 0.21 - 0.02, 4.75 + j * 0.2 + i * 0.1, 0.42, 0.2, 0.17, shade('#9b968d', 0.86 + ran() * 0.2)); a.lathe(-2.5, 5.15, [[0.95, -0.2], [0.9, 0], [0.55, 0.26], [0.2, 0.44], [0.001, 0.48]], 14, col('#d2b27c')); k.acaba();
    // O muro que falta: como o encontraste e como fica depois de acabado
    const M = this.m0 = new Montagem(g, this.x, this.y, this.z, this.yaw); for (let f = 0; f < 3; f++) fiada(M, -3.2, 0.9, f); fiada(M, -3.2, -1.95, 3); fiada(M, -3.2, -2.37, 4); M.solido(-1.15, 0, MURO, 4.1, 0.63, 0.16); M.solido(-2.6, 0.6, MURO, 1.2, 0.4, 0.16); M.acaba(); const N = this.m1 = new Montagem(g, this.x, this.y, this.z, this.yaw); for (let f = 0; f < 9; f++) fiada(N, -3.2, 0.9, f); N.caixa(-1.15, 1.89, MURO, 4.1, 0.06, 0.22, '#8f887c'); N.solido(-1.15, 0, MURO, 4.1, 1.95, 0.16); N.acaba();
  }
  mostra(on, feito) { if (on && !this.k) this.ergue(); this.k?.mostra(on); this.m0?.mostra(on && !feito); this.m1?.mostra(on && !!feito); }
}

// À noite, uma luz fraca por quintal (vai com as luzes da rua, não custa nada)
export function constroi(c) { for (const [x, z, w] of Object.values(SITIOS)) c.lamps.push([x + Math.sin(w) * 0.4, z + Math.cos(w) * 0.4, 7.5, 0.6, 0.45, 0.26, [w, 5.3, 4.1, 0.42]]); /* os muros tapam a luz da rua */ }

export default class Quintal {
  constructor(g) { this.g = g; this.n = g.n; this.t = 0; this.Q = {}; for (const k in SITIOS) { this.Q[k] = new Lugar(g, k, SITIOS[k]); (g.city.livre ||= []).push([SITIOS[k][0], SITIOS[k][1], 6.6]); (g.city.quintais ||= []).push([SITIOS[k][0], SITIOS[k][1], 6.6]); } }
  // O quintal de uma banda, ou o mais perto dela
  de(nome) { if (this.Q[nome]) return this.Q[nome]; const p = this.n.m.perfil?.partida?.(), x = p?.x ?? -351, z = p?.z ?? 18; let m = 1e9, r = null; for (const k in this.Q) { const q = this.Q[k], d = hyp(q.x - x, q.z - z); if (d < m) { m = d; r = q; } } return r; }
  // O meu: onde arranjei o quarto ou, antes disso, o da minha banda
  get meu() { return this.Q[this.n.m.missoes?.esc.quintal] || this.de(this.n.m.perfil?.partida?.()?.nome); }
  // Em que quintal se está
  aqui(P = this.g.player.pos) { for (const k in this.Q) { const q = this.Q[k]; if (Math.abs(q.x - P.x) < 9 && Math.abs(q.z - P.z) < 9 && q.dentro(P.x, P.z)) return q; } return null; }
  // O muro ficou acabado? Só no quintal de quem o levantou
  get muro() { return !!this.n.m.missoes?.esc.muro; }
  update(dt) { if ((this.t -= dt) > 0) return; this.t = 0.5; const F = this.g.focus, eu = this.meu; for (const k in this.Q) { const q = this.Q[k], d = hyp(q.x - F.x, q.z - F.z); if (d < 135) q.mostra(true, q === eu && this.muro); else if (q.k?.on && d > 155) q.mostra(false); } }
}
