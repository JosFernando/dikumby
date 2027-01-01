// A Comarca da Terra Vermelha em dia de visita: a mesa do Guarda Bonifácio, o barril, a banca da revista com o tabuleiro e o livro, e a
// porta do parlatório. Só existe enquanto a missão precisa dela. Pontos do mundo, com a altura contada a partir do chão. Tudo inventado.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { Montagem } from '../civica/palco.js';
const { PI } = Math, O = { x: 1255, z: -600 };
export const CHAO = 14.16, MESA = { x: 1253.3, z: -600.7, h: 0.785 }, BARRIL = { x: 1264.4, y: CHAO, z: -597.6 }, BANCA = { x: 1258.3, z: -600.9, h: 0.805 }, MARCA = { x: 1256.1, z: -598.7 }, PORTA = { x: 1242.02, z: -613, yaw: PI / 2 }, BANCO = { x: 1269, z: -601, h: 0.48 };
const LETRA = '"Lilita One","Arial Black",Impact,sans-serif', FINA = '"Saira Condensed","Arial Narrow",Arial,sans-serif';
const placa = (T, { fundo = '#d9d2bd', cor = '#23272b', forte = '#8c2018' } = {}) => (c, W, H) => { c.fillStyle = fundo; c.fillRect(0, 0, W, H); c.strokeStyle = forte; c.lineWidth = H * 0.03; c.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1); c.textAlign = 'center'; c.textBaseline = 'middle'; T.forEach((t, i) => { c.fillStyle = i ? cor : forte; c.font = i ? `700 ${H * 0.52 / T.length}px ${FINA}` : `400 ${H * 0.62 / T.length}px ${LETRA}`; c.fillText(t, W / 2, H * (0.1 + 0.8 * (i + 0.53) / T.length), W * 0.88); }); };

// A raquete que apita. O cabo agarra-se na origem e a pá fica para +y
export const RAQUETE = g => { const p = col('#23282c'); g.tube([[0, -0.07, 0], [0, 0.11, 0]], [0.016, 0.014], 8, p); g.box(-0.033, 0.1, -0.014, 0.033, 0.4, 0.014, p, null, true); g.box(-0.024, 0.12, 0.014, 0.024, 0.38, 0.0165, col('#e2b13c')); g.sphere(0, 0.045, 0.017, 0.007, 0.007, 0.005, [0.1, 0.9, 0.2], null, 6, 5); };
// O telemóvel de quem joga, pousado no tabuleiro
export const FONE = g => { g.box(-0.036, 0, -0.076, 0.036, 0.009, 0.076, col('#15181b'), null, true); g.box(-0.032, 0.009, -0.071, 0.032, 0.0096, 0.071, col('#2b4a63')); };

export function comarca(m) {
  const g = m.g, k = new Montagem(g, O.x, CHAO, O.z, 0), X = x => x - O.x, Z = z => z - O.z, pau = '#6b4a2e', esc = '#4a3220';
  // A mesa do Bonifácio: tampo, pernas, prato e colher da prova, e o aviso à frente
  { const a = X(MESA.x), b = Z(MESA.z); k.caixa(a, 0.725, b, 1.2, 0.055, 0.66, pau); for (const s of [-1, 1]) for (const d of [-1, 1]) k.caixa(a + s * 0.54, 0, b + d * 0.27, 0.055, 0.725, 0.055, esc); k.caixa(a, 0.3, b + 0.3, 1.02, 0.32, 0.02, '#3f5248'); k.solido(a, 0, b, 1.16, 0.78, 0.62); k.a.lathe(a - 0.42, b + 0.08, [[0.001, 0.781], [0.05, 0.781], [0.09, 0.794], [0.087, 0.797], [0.001, 0.787]], 16, col('#efece4')); k.a.lathe(a - 0.42, b - 0.16, [[0.001, 0.781], [0.03, 0.781], [0.034, 0.87], [0.03, 0.87], [0.001, 0.786]], 12, col('#7fb4c8')); k.quadro(a, 0.46, b + 0.312, 0, 0.98, 0.3, placa(['TODA A COMIDA SE PROVA', 'É o regulamento'], { fundo: '#e9e2cf' }), { px: 300 }); }
  // O barril da água
  { const a = X(BARRIL.x), b = Z(BARRIL.z); k.a.lathe(a, b, [[0.001, 0], [0.3, 0], [0.3, 0.88], [0.285, 0.88], [0.285, 0.8]], 20, col('#2a6bb0')); for (const y of [0.02, 0.3, 0.58, 0.855]) k.a.lathe(a, b, [[0.3, y], [0.314, y + 0.005], [0.314, y + 0.02], [0.3, y + 0.025]], 20, col('#1f5590')); k.a.lathe(a, b, [[0.285, 0.8], [0.001, 0.802]], 20, [0.03, 0.07, 0.09], [9, 1, 1, 0.8]); k.solido(a, 0, b, 0.58, 0.88, 0.58); }
  // A banca da revista: tampo com resguardo, tabuleiro azul para os bolsos e o aviso
  { const a = X(BANCA.x), b = Z(BANCA.z); k.caixa(a, 0.76, b, 1.7, 0.045, 0.66, '#8f979d'); k.caixa(a, 0.1, b - 0.02, 1.6, 0.66, 0.56, '#5d7466'); k.caixa(a, 0, b - 0.02, 1.64, 0.1, 0.6, '#39463f'); k.solido(a, 0, b, 1.66, 0.8, 0.64); const t = a - 0.02; k.caixa(t, 0.805, b + 0.06, 0.34, 0.006, 0.26, '#2a6bb0'); for (const s of [-1, 1]) { k.caixa(t + s * 0.17, 0.805, b + 0.06, 0.012, 0.045, 0.27, '#1f5590'); k.caixa(t, 0.805, b + 0.06 + s * 0.13, 0.34, 0.045, 0.012, '#1f5590'); } k.quadro(a, 0.44, b + 0.265, 0, 1.2, 0.42, placa(['REVISTA', 'bolsos no tabuleiro, braços abertos'], { fundo: '#d9d2bd' }), { px: 260 }); k.caixa(a + 0.52, 0.805, b + 0.05, 0.34, 0.02, 0.42, '#3b2a1c'); }
  // A marca amarela no chão, onde se fica para a raquete
  { const a = X(MARCA.x), b = Z(MARCA.z); for (const s of [-1, 1]) { k.caixa(a + s * 0.3, 0.004, b, 0.05, 0.006, 0.65, '#e2b13c'); k.caixa(a, 0.004, b + s * 0.3, 0.65, 0.006, 0.05, '#e2b13c'); } for (const s of [-1, 1]) k.caixa(a + s * 0.12, 0.004, b, 0.1, 0.006, 0.27, '#e2b13c'); }
  // A porta do parlatório, na parede do lado de dentro: caixilho, escuro por trás, folha com postigo, tabuleta e candeeiro
  { const a = X(PORTA.x), b = Z(PORTA.z); k.caixa(a + 0.012, 0, b, 0.02, 2.14, 1.06, [0.008, 0.009, 0.01]); for (const s of [-1, 1]) k.caixa(a + 0.04, 0, b + s * 0.575, 0.09, 2.2, 0.09, '#39463f'); k.caixa(a + 0.04, 2.14, b, 0.09, 0.1, 1.24, '#39463f'); k.caixa(a + 0.2, 0, b, 0.42, 0.05, 1.3, '#8f8b82'); k.quadro(a + 0.06, 2.56, b, PI / 2, 1.9, 0.46, placa(['PARLATÓRIO'], { fundo: '#3f5248', forte: '#f2eee2' }), { px: 200 }); k.caixa(a + 0.03, 2.3, b, 0.03, 0.52, 1.98, '#23282c'); }
  k.acaba(); k.mostra(true); const b = new GB(), v = '#4f5a52'; b.box(0, 0.06, -0.02, 1.04, 2.12, 0.02, col(v), null, true); for (const y of [0.22, 1.02]) b.box(0.14, y, -0.028, 0.9, y + 0.6, -0.02, shade(v, 0.86)); b.box(0.34, 1.68, -0.03, 0.7, 1.9, -0.02, [0.02, 0.022, 0.024]); b.sphere(0.94, 1.02, -0.045, 0.026, 0.026, 0.026, col('#b9a24a'), null, 8, 6); b.box(0.9, 0.96, -0.026, 0.98, 1.1, -0.02, col('#b9a24a'));
  // A folha anda à volta do lado norte: fechada fica encostada à parede, aberta vem para fora
  const f = new THREE.Mesh(b.build(), g.M.prop); f.castShadow = true; f.position.set(PORTA.x + 0.05, CHAO, PORTA.z - 0.52); g.scene.add(f); k.folha = q => { f.rotation.y = -PI / 2 + q * 1.75; }; k.folha(0); m.noFim(() => { k.tira(); f.removeFromParent(); f.geometry.dispose(); }); return k;
}
