// O armazém de «Marginal acima»: um portão de lâminas igual ao das garagens, só que mais largo, e lá dentro lugar para o carro, uma mesa
// debaixo do candeeiro, uma cortina ao fundo e uma porta pequena para a rua. E as coisas da mesa: maços, embrulhos e a lata.
// Medidas do armazém: a frente é z = 0 e olha para +z; o portão está em x = 0.
import * as THREE from 'three';
import { Garagem, PORTAO } from '../casas/garagem.js';
import { Montagem } from '../civica/palco.js';
import { GB, col, shade } from '../geo.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { CORTINA, E, F, eixos } from './m3_pecas.js';
import { V, guiado, vaiPara } from './cenas.js';
import { clamp, damp, lerp, smooth } from '../util.js';
import { R, G as FG } from '../physics.js';
const { sin, cos, PI, abs, min, max } = Math, A = V(), P = V(), D = V(), N1 = V(), CIMA = V(0, 1, 0);
export const X0 = -2.9, X1 = 5.7, FUNDO = 10, ALTURA = 3.5, MESA = { x: 4.0, z: -5.3, y: 0.76 }, PORTA = { x: 4.35, w: 0.92, h: 2.08 }, PANO = { x: 2.95, z: -8.35, w: 2.7 }, RISCO = -5.2;
const TIJOLO = '#b9a68c', ZINCO = '#9aa1a5';

export class Armazem extends Garagem {
  mv = 2.2;
  constructor(g, [x, z, yaw]) { super(g, 'armazem', [x, z, yaw, { parede: TIJOLO, portao: '#3f6f7a', nome: 'ARMAZÉM 12', tecto: 'zinco' }]); let y = -99; for (const a of [X0, 0, X1]) for (const b of [0, -5, -10]) { const [X, Z] = this.p(a, b); y = max(y, g.city.ground(X, Z)); } this.y = y + 0.03; this.f = 0; }
  ergue() {
    const g = this.g, k = this.k = new Montagem(g, this.x, this.y, this.z, this.yaw), c = (...q) => k.caixa(...q), s = { solido: true }, W = X1 - X0, CX = (X0 + X1) / 2, VAO = PORTAO.VAO, mv = this.mv, esc = shade(TIJOLO, 0.62), H = ALTURA;
    /* chão, e a rampa até à rua */ c(CX, -0.7, -FUNDO / 2 + 0.05, W + 0.32, 0.7, FUNDO + 0.3, '#a5a197', s); for (let i = 0; i < 4; i++) c(X0 + W * (i + 0.5) / 4, 0.001, -FUNDO / 2, 0.012, 0.002, FUNDO, '#7d7a72'); for (let i = 0; i < 4; i++) c(CX, 0.001, -FUNDO * (i + 0.5) / 4, W, 0.002, 0.012, '#7d7a72'); for (let i = 1; i < 8; i++) { const zr = 0.2 + i * 0.42, yr = min(...[-2, 0, 2].map(x => { const [X, Z] = this.p(x, zr); return g.city.ground(X, Z) - this.y; })), alto = -i * 0.045; if (alto < yr + 0.012) break; c(0, alto - 0.5, zr - 0.21, mv * 2 + 0.3, 0.5, 0.43, shade('#a9a59b', 0.96 - (i % 2) * 0.05), s); }
    /* paredes dos lados e do fundo, com o rodapé pintado por dentro e por fora */ for (const [x, l] of [[X0 - 0.08, -1], [X1 + 0.08, 1]]) { c(x, 0, -FUNDO / 2, 0.16, H, FUNDO, TIJOLO, s); c(x + l * 0.085, 0, -FUNDO / 2, 0.012, 0.6, FUNDO, esc); c(x - l * 0.085, 0, -FUNDO / 2, 0.012, 1.1, FUNDO, '#5f7f86'); for (let i = 0; i < 4; i++) c(x - l * 0.13, 0, -0.9 - i * 2.75, 0.1, H, 0.22, shade(TIJOLO, 0.86)); } c(CX, 0, -FUNDO + 0.08, W + 0.32, H, 0.16, TIJOLO, s); c(CX, 0, -FUNDO + 0.166, W, 1.1, 0.012, '#5f7f86');
    /* a frente: portão à esquerda, porta pequena à direita */ const pa = PORTA.x - PORTA.w / 2, pb = PORTA.x + PORTA.w / 2; for (const [a, b] of [[X0 - 0.16, -mv], [mv, pa], [pb, X1 + 0.16]]) { c((a + b) / 2, 0, 0.02, b - a, H, 0.2, TIJOLO, s); c((a + b) / 2, 0, 0.125, b - a, 0.6, 0.012, esc); c((a + b) / 2, 0, -0.086, b - a, 1.1, 0.012, '#5f7f86'); } c(0, VAO, 0.02, mv * 2, H - VAO, 0.2, TIJOLO, s); c(PORTA.x, PORTA.h, 0.02, PORTA.w, H - PORTA.h, 0.2, TIJOLO, s); for (const l of [-1, 1]) { c(l * (mv - 0.03), 0, -0.1, 0.06, VAO, 0.05, '#7b8084'); c(PORTA.x + l * (PORTA.w / 2 - 0.02), 0, 0.02, 0.04, PORTA.h, 0.22, '#5b4a38'); } c(PORTA.x, PORTA.h - 0.04, 0.02, PORTA.w, 0.04, 0.22, '#5b4a38');
    /* telhado de zinco, com duas telhas claras por onde entra o dia */ const n = 20, w = (W + 0.8) / n; for (let i = 0; i < n; i++) c(X0 - 0.4 + (i + 0.5) * w, H + 0.02 + (i % 2) * 0.025, -FUNDO / 2 + 0.1, w + 0.01, 0.03, FUNDO + 0.7, i === 7 || i === 15 ? '#e9efe6' : shade(i % 7 === 3 ? '#a8623a' : ZINCO, 0.84 + (i * 7 % 5) * 0.05)); k.solido(CX, H, -FUNDO / 2, W + 0.3, 0.08, FUNDO); for (const i of [7, 15]) c(X0 - 0.4 + (i + 0.5) * w, H - 0.004, -FUNDO / 2, w * 0.86, 0.02, FUNDO - 0.8, '#dfeaf0', { neon: 0.95 }); for (let i = 0; i < 4; i++) k.tubo([[X0, H - 0.1, -1.4 - i * 2.4], [X1, H - 0.1, -1.4 - i * 2.4]], 0.05, '#6b5a45', 6);
    /* carris do portão */ for (const l of [-1, 1]) k.tubo([[l * (mv + 0.05), 0, -0.13], [l * (mv + 0.05), VAO - 0.1, -0.13], [l * (mv + 0.05), VAO + 0.12, -0.32], [l * (mv + 0.05), VAO + 0.14, -2.75]], 0.022, '#8d9296', 5); for (const z of [-0.9, -2.6]) for (const l of [-1, 1]) k.tubo([[l * (mv + 0.05), VAO + 0.14, z], [l * (mv + 0.05), H - 0.05, z]], 0.012, '#6d7276', 5);
    /* onde se deixa o carro: dois riscos, a travessa do fundo e a mancha de óleo */ for (const l of [-1, 1]) c(l * 1.62, 0.002, RISCO, 0.07, 0.004, 6.4, '#e3b93a'); c(0, 0.002, RISCO - 3.2, 3.3, 0.004, 0.08, '#e3b93a'); for (const [x, z, a, b] of [[0.2, -4.4, 0.8, 0.55], [-0.15, -4.75, 0.45, 0.4]]) c(x, 0.001, z, a, 0.003, b, '#6d6a63');
    /* a mesa e o candeeiro por cima dela */ { const { x, z, y } = MESA, p = '#8d7048'; for (let i = 0; i < 5; i++) c(x, y - 0.035, z - 0.37 + i * 0.185, 1.8, 0.035, 0.18, shade(p, 0.85 + (i * 3 % 5) * 0.05)); for (const a of [-1, 1]) for (const b of [-1, 1]) c(x + a * 0.82, 0, z + b * 0.38, 0.07, y - 0.03, 0.07, shade(p, 0.6)); for (const b of [-1, 1]) c(x, y - 0.12, z + b * 0.38, 1.6, 0.085, 0.03, shade(p, 0.66)); k.solido(x, 0, z, 1.8, y, 0.92); k.tubo([[x, H - 0.05, z], [x, 2.42, z]], 0.008, '#23272c', 5); k.a.lathe(x, z, [[0.27, 2.2], [0.26, 2.21], [0.11, 2.36], [0.05, 2.44], [0.001, 2.45]], 18, col('#2f5a4a')); k.n.sphere(x, 2.235, z, 0.06, 0.07, 0.06, [2.1, 1.85, 1.35], null, 10, 8); }
    /* o que lá se guarda: redes, bóias, caixas de peixe, bidões e a prateleira */ for (const [x, y, z, q] of [[-2.35, 0, -9.3, '#2f6db0'], [-2.35, 0.32, -9.3, '#d8a52a'], [-2.35, 0.64, -9.3, '#2f6db0'], [-1.55, 0, -9.35, '#d8a52a'], [-1.55, 0.32, -9.35, '#c8391f'], [5.2, 0, -2.6, '#2f6db0'], [5.2, 0.32, -2.6, '#c8391f']]) { c(x, y, z, 0.72, 0.3, 0.46, q); c(x, y + 0.3, z, 0.76, 0.02, 0.5, shade(q, 0.72)); c(x, y + 0.12, z + 0.232, 0.5, 0.05, 0.01, shade(q, 0.55)); } k.solido(-1.95, 0, -9.33, 1.6, 0.95, 0.52); k.solido(5.2, 0, -2.6, 0.76, 0.64, 0.5);
    for (const [x, z, q] of [[0.1, -9.45, '#3d6b52'], [0.75, -9.5, '#8a3a2a']]) { k.a.lathe(x, z, [[0.001, 0.001], [0.28, 0.001], [0.29, 0.29], [0.3, 0.3], [0.29, 0.31], [0.29, 0.58], [0.3, 0.59], [0.29, 0.6], [0.28, 0.88], [0.001, 0.86]], 18, col(q)); k.solido(x, 0, z, 0.56, 0.88, 0.56); } for (const h of [0.55, 1.15, 1.75]) c(5.5, h, -7.2, 0.34, 0.035, 1.7, '#8a6238'); for (const z of [-6.38, -8.02]) c(5.5, 0, z, 0.3, 2.05, 0.05, '#6b4a2e'); k.solido(5.5, 0, -7.2, 0.36, 2, 1.7); for (const [z, h, a, q] of [[-6.7, 0.585, 0.24, '#b3261a'], [-7.15, 0.585, 0.17, '#5b6066'], [-7.65, 0.585, 0.28, '#b98a54'], [-6.8, 1.185, 0.2, '#e8d86a'], [-7.4, 1.185, 0.22, '#3d7a52'], [-7.75, 1.785, 0.16, '#2f6db0'], [-7, 1.785, 0.2, '#b98a54']]) c(5.5, h, z, 0.24, a, 0.32, q);
    for (let i = 0; i < 4; i++) k.a.sphere(-0.78 + (i % 2) * 0.24, 2.3 - i * 0.29, -FUNDO + 0.3, 0.13, 0.13, 0.13, col(i % 2 ? '#e8e2d2' : '#d9531e'), null, 12, 9); k.tubo([[-0.66, 2.75, -FUNDO + 0.18], [-0.62, 1.8, -FUNDO + 0.26], [-0.68, 1.2, -FUNDO + 0.22]], 0.012, '#c9b37a', 5); /* a rede pendurada */ for (let i = 0; i < 9; i++) k.tubo([[X0 + 0.05, 2.3, -3.0 - i * 0.3], [X0 + 0.12 + (i % 2) * 0.05, 1.3, -3.05 - i * 0.29], [X0 + 0.07, 0.55 + (i % 3) * 0.12, -3.1 - i * 0.28]], 0.006, '#5f8a7a', 4); for (let i = 0; i < 6; i++) k.tubo([[X0 + 0.06, 2.3 - i * 0.3, -2.9], [X0 + 0.13, 2.18 - i * 0.3, -4.2], [X0 + 0.06, 2.3 - i * 0.3, -5.5]], 0.006, '#5f8a7a', 4);
    k.quadro(0.2, VAO + 0.55, 0.126, 0, 3.4, 0.6, (x, a, h) => { x.fillStyle = '#e9dfc6'; x.fillRect(0, 0, a, h); x.strokeStyle = '#2f5a6b'; x.lineWidth = 5; x.strokeRect(5, 5, a - 10, h - 10); x.fillStyle = '#2f5a6b'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `400 ${h * 0.5}px "Lilita One","Arial Black",sans-serif`; x.fillText('ARMAZÉM 12 · REDES E GELO', a / 2, h * 0.54, a - 30); }, { px: 120, brilho: 0.2 });
    k.acaba(); this.portao(); /* a folha da porta pequena, com a dobradiça do lado do portão */ const b = new GB(), v = '#7a4630', L = PORTA.w - 0.09; b.box(0, 0.01, -0.02, L, PORTA.h - 0.05, 0.02, col(v), null, true); for (const h of [0.25, 1.15]) for (const l of [-1, 1]) b.box(0.1, h, l * 0.022 - 0.004, L - 0.1, h + 0.7, l * 0.022 + 0.004, shade(v, 0.78)); for (const l of [-1, 1]) { b.box(L - 0.09, 0.98, l * 0.025 - 0.005, L - 0.05, 1.14, l * 0.025 + 0.005, col('#8b9196')); b.tube([[L - 0.07, 1.05, l * 0.028], [L - 0.07, 1.05, l * 0.07], [L - 0.17, 1.05, l * 0.072]], 0.009, 7, col('#c9ccd0')); } this.folha = new THREE.Mesh(b.build(), g.M.prop); this.folha.castShadow = this.folha.receiveShadow = true; this.folha.position.set(PORTA.x - L / 2 - 0.005, 0, 0.02); k.grupo.add(this.folha); this.cortina(false);
  }
  // A cortina só lá está quando faz falta
  cortina(on) { if (on && !this.pano) { const b = new GB(); CORTINA(PANO.w)(b); this.pano = new THREE.Mesh(b.build(), this.g.M.prop); this.pano.castShadow = this.pano.receiveShadow = true; this.pano.position.set(PANO.x, 0, PANO.z); this.k.grupo.add(this.pano); } }
  // A porta pequena: 0 fechada, 1 aberta (para dentro)
  porta(v) { this.f = v; this.folha.rotation.y = v * 1.75; }
  // Fechada, não se passa
  bate(on) { const W = this.g.phys.world; if (on === !!this.kf) return; if (!on) { W.removeCollider(this.kf, false); this.kf = null; return; } const q = this.em(PORTA.x, 0.02, PORTA.h / 2); this.kf = W.createCollider(R.ColliderDesc.cuboid(PORTA.w / 2, PORTA.h / 2, 0.05).setTranslation(q.x, q.y, q.z).setRotation({ x: 0, y: sin(this.yaw / 2), z: 0, w: cos(this.yaw / 2) }).setCollisionGroups(FG.STATIC)); }
  mostra(on) { super.mostra(on); this.bate(!!on && this.f < 0.1); }
  get carro() { for (const v of this.g.vehicles) { if (v.removed || v.boat || v.voa || this.d(v.pos) > 12 || abs(v.pos.y - this.y) > 2.4) continue; const [x, z] = this.local(v.pos.x, v.pos.z), f = abs(v.fwd.x * this.S + v.fwd.z * this.C), l = v.S.L / 2 * f; if (abs(x) < 1.5 && f > 0.9 && z < -0.26 - l && z > -FUNDO) return v; } return null; }
  update(dt) { if (this.a !== this.quer && !this.mao) super.update(dt); else this.tranca(this.a < 0.55); this.espreita(); const q = this.em(MESA.x, MESA.z, 2.1); if (this.d(this.g.focus) < 40) this.g.fx.lume(q.x, q.y, q.z, 9, [0.95, 0.84, 0.6]); }
  tira() { this.tranca(false); this.bate(false); this.k?.tira(); this.mat?.dispose(); this.k = null; }
}

// Subir ou descer o portão à mão, por fora (l = 1) ou por dentro (l = -1). Como nas garagens (js/casas/garagem.js), mas dentro de uma missão
export async function puxa(m, q, abre, l = 1) {
  const g = m.g, T = abre ? 2.1 : 1.9; let t = 0, w = 0, solta = 0, hy, hz = 0, hc = 0, som = 0;
  await guiado(m, async G => {
    const a = q.em(0, l > 0 ? 0.44 : -0.74), y = q.yaw + (l > 0 ? PI : 0); await vaiPara(m, G, a, y, 1.6, 5); q.mao = 1; q.quer = abre; const a0 = q.a; G.apos = (b, dt) => {
      if (w > 0.7 || t > 0) { t += dt; q.a = lerp(a0, abre, smooth(0, 1, clamp(t / T, 0, 1))); q.poe(); } const c = q.agarra(A), z = l > 0 ? A.z : c ? A.z - 0.04 : -0.17; hy = hy === undefined ? A.y : damp(hy, A.y, 16, dt); hz = damp(hz, z, 16, dt); hc = damp(hc, c ? 1 : 0, 14, dt); w = damp(w, solta ? 0 : 1, 9, dt); if (w < 0.01) return;
      const chao = b.root.position.y - q.y, baixo = smooth(1.25, 0.85, hy - chao); if (baixo > 0) inclina(b, 0.42 * w * baixo); for (const s of [1, -1]) { q.k.grupo.localToWorld(P.set(-0.23 * s * l, min(hy, chao + 2.0), hz)); D.set(-q.S * l * (0.25 + hc * 0.75), 1 - hc * 0.8, -q.C * l * (0.25 + hc * 0.75)); N1.set(-q.S * l * (1 - hc), hc, -q.C * l * (1 - hc)); mao(b, s > 0 ? 'E' : 'D', P, w, N1, D, 0.35, true); } b.fecha?.(hc < 0.5 && w > 0.6 ? 3 : 0);
    };
    let d = 0; await m.espera(dt => { d += dt || 0; if (t > 0 && (som -= dt || 0) < 0) { som = 0.16; g.audio.fundo?.('d_portao', 0.4, 0.3); } return t >= T || d > T + 3; }); solta = 1; q.a = abre; q.poe(); g.audio.porta?.('ferro', q.x, q.y + 1, q.z); await m.dorme(0.3);
  }); q.mao = 0; m.p.b.fecha?.(0); q.tranca(q.a < 0.55);
}

// Sair pela porta pequena: a mão no puxador, a folha a abrir, dois passos e a porta a bater nas costas
export async function saiPelaPorta(m, q, ver) {
  const g = m.g, W = V(), pega = (o, s) => o.set(PORTA.w - 0.2, 1.05, s * 0.07).applyMatrix4(q.folha.matrixWorld);
  await guiado(m, async G => {
    let w = 0, on = 1, lado = 'D'; await vaiPara(m, G, q.em(PORTA.x + 0.12, -0.72), q.yaw, 1.6, 5); ver?.(); G.apos = (b, dt) => { w = damp(w, on, 9, dt); eixos(b.root.rotation.y); if (w > 0.01) { q.folha.updateWorldMatrix(true, false); pega(W, -1); mao(b, lado, W, w, P.copy(F), D.copy(E).multiplyScalar(0.8).addScaledVector(CIMA, -0.2), 0.7, true); } else maoLivre(b, lado); };
    await m.dorme(0.45); q.bate(false); g.audio.porta?.('madeiraAbre', q.x, q.y + 1, q.z); let t = 0; const c = q.em(PORTA.x + 0.3, -1.25); G.vai(c.x, c.z, q.yaw, 0.9); await m.espera(dt => { t += dt || 0; q.porta(smooth(0, 1.0, t)); if (t > 0.75) on = 0; return t > 1.1; });
    await vaiPara(m, G, q.em(PORTA.x + 0.06, -0.6), q.yaw, 1.4, 3); await vaiPara(m, G, q.em(PORTA.x, 1.25), q.yaw, 1.6, 4); t = 0; await m.espera(dt => { t += dt || 0; q.porta(1 - smooth(0, 0.55, t)); return t > 0.6; }); q.bate(true); g.audio.porta?.('madeiraFecha', q.x, q.y + 1, q.z);
  });
}

// ---------- As coisas da mesa ----------
const NOTAS = ['#6fa37a', '#c08a55', '#a86f8c'];
export const MACO = (i = 0) => g => { const c = NOTAS[i % 3]; g.box(-0.08, 0, -0.037, 0.08, 0.026, 0.037, shade(c, 0.94), null, true); for (const s of [-1, 1]) g.box(-0.079, 0.004, s * 0.0372 - 0.0006, 0.079, 0.022, s * 0.0372 + 0.0006, col('#efe6cf')); g.box(-0.016, -0.0005, -0.038, 0.016, 0.0268, 0.038, col('#f3efe4'), null, true); g.box(-0.066, 0.0262, -0.024, -0.03, 0.0266, 0.024, shade(c, 0.7)); };
// A parte de cada vizinha: um pano atado, do tamanho de uma mão
const PANOS = [['#a3202a', '#e6b422'], ['#2f6db0', '#f3efe4'], ['#3d7a52', '#e6b422'], ['#d9771e', '#1b1e22']];
export const TROUXA = (i = 0) => g => { const [v, a] = PANOS[i % 4]; g.sphere(0, 0.06, 0, 0.088, 0.06, 0.076, col(v), null, 16, 10); for (let k = 0; k < 8; k++) { const t = k / 8 * 2 * PI; g.sphere(sin(t) * 0.083, 0.06, cos(t) * 0.071, 0.01, 0.013, 0.01, col(a), null, 6, 5); } g.sphere(0, 0.124, 0, 0.021, 0.016, 0.021, col(v), null, 9, 6); for (const s of [-1, 1]) g.tube([[0, 0.124, 0], [s * 0.03, 0.15, 0.008], [s * 0.062, 0.142, 0.015]], [0.012, 0.016, 0.004], 6, s > 0 ? col(v) : col(a)); };
// A lata das bolachas onde fica o fundo da Lueji
export const LATA = g => { g.lathe(0, 0, [[0.001, 0.001], [0.12, 0.001], [0.12, 0.13], [0.112, 0.13], [0.112, 0.012], [0.001, 0.012]], 22, col('#b3261a')); for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * PI; g.sphere(sin(t) * 0.12, 0.066, cos(t) * 0.12, 0.013, 0.02, 0.013, col('#e6b422'), null, 6, 5); } };
