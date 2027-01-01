// Os sítios da fuga: a vala nas traseiras da Comarca da Terra Vermelha (uma boca de betão encostada ao muro, com a grade à
// parte, que é a que se arranca) e o parlatório, onde se fala por uma rede com quem está preso. Também as peças da festa dos
// pescadores (palco, colunas, fogueiras). O que lá acontece está em fuga.js. Tudo inventado.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { LISO } from '../pecas.js';
const { PI, sin, cos, hypot, abs } = Math, SUL = PI, LETRA = '"Lilita One","Arial Black",Impact,sans-serif', FINA = '"Arial Narrow",Arial,sans-serif';

// ---------- A vala ----------
// Meio da grade, à altura do chão. O nicho à frente dela tem paredes de metro e meio: quem lá está agachado, a luz não o apanha
export const VALA = { x: 1249, y: 14.16, z: -667.95, w: 0.82, alt: 1.2 }, NICHO = { x: 1249, y: 14.16, z: -668.85 };
export function vala(c) {
  const P = c.prisao; if (!P) return; const { x, y, z, w, alt } = VALA, g = c.dgb(x, z), be = shade('#a9a294', 0.86), es = shade('#6d685c', 0.6), mu = P.muro[1] - 0.24, fr = z - 1.75, B = (x0, y0, z0, x1, y1, z1, k, e = LISO) => g.box(x0, y + y0, z0, x1, y + y1, z1, typeof k === 'string' ? col(k) : k, e, true);
  for (const s of [-1, 1]) { const a = x + s * w, b = x + s * (w + 0.42); B(Math.min(a, b), -0.1, fr, Math.max(a, b), 1.5, mu, be); B(Math.min(a, b) - 0.04, 1.5, fr - 0.04, Math.max(a, b) + 0.04, 1.58, mu, shade('#8f8879', 0.86)); c.solid(Math.min(a, b), y - 0.2, fr, Math.max(a, b), y + 1.55, mu, 'pave'); }
  // Atrás da grade: tecto, fundo preto e chão molhado. À frente, a caleira que leva a água para a rua
  B(x - w, alt, z - 0.1, x + w, 1.5, mu, be); c.solid(x - w, y + alt, z - 0.1, x + w, y + 1.55, mu, 'pave'); B(x - w, 0, mu - 0.03, x + w, alt, mu, [0.004, 0.004, 0.005]); for (const s of [-1, 1]) B(x + s * w - 0.01, 0, z + 0.06, x + s * w + 0.01, alt, mu, [0.014, 0.014, 0.013]); B(x - w, 0.004, z - 0.05, x + w, 0.012, mu, [0.012, 0.014, 0.012]); B(x - w, 0.004, fr, x + w, 0.02, z - 0.05, es); B(x - 0.3, 0.02, fr - 0.6, x + 0.24, 0.026, z - 0.05, [0.03, 0.04, 0.025], [9, 1, 1, 0.8]); B(x - w, -0.05, fr - 1.0, x + w, 0.03, fr, es); for (const s of [-1, 1]) B(x + s * (w + 0.12) - 0.12, -0.05, fr - 1.0, x + s * (w + 0.12) + 0.12, 0.13, fr, be);
  // Caixilho de ferro chumbado no betão, já roído, e o aviso
  for (const s of [-1, 1]) B(x + s * (w - 0.035) - 0.035, 0, z - 0.05, x + s * (w - 0.035) + 0.035, alt, z + 0.03, '#5a3520'); B(x - w, alt - 0.06, z - 0.05, x + w, alt, z + 0.03, '#5a3520'); for (let i = 0; i < 7; i++) { const h = 0.12 + (i * 5 % 7) * 0.07; B(x - w + 0.112 + i * 0.24, alt - 0.05 - h * 0.6, z - 0.104, x - w + 0.126 + i * 0.24, alt - 0.02, z - 0.1, [0.11, 0.05, 0.024]); }
  c.letreiro('ESGOTO · NÃO PUXAR', x, y + 1.36, z - 0.12, 0, -1, 1.35, { h: 0.17, fundo: '#d8c9a4', cor: '#7a2a1c', caixa: false });
  // Holofotes das duas torres de trás
  for (const [tx, tz] of P.torres.slice(0, 2)) { const d = c.dgb(tx, tz), a = (px, py, pz, r, l) => d.box(px - r, y + py, pz - l, px + r, y + py + r * 2, pz + l, col('#23282c'), LISO, true); a(tx, 8.55, tz - 1.95, 0.24, 0.26); d.box(tx - 0.05, y + 7.55, tz - 1.95, tx + 0.05, y + 8.6, tz - 1.85, col('#3c4246'), LISO); }
  (c.livre ||= []).push([x, z - 2, 5]);
}
// A grade: varões ferrugentos num aro. O meio é o centro, para se poder arrastar atrás de um carro
export function formaGrade() { const g = new GB(), a = col('#6b3d22'), b = col('#7d4a2b'), c = col('#56311c'); for (const s of [-1, 1]) { g.box(s * 0.76 - 0.03, -0.56, -0.03, s * 0.76 + 0.03, 0.56, 0.03, a, null, true); g.box(-0.76, s * 0.53 - 0.03, -0.028, 0.76, s * 0.53 + 0.03, 0.028, a, null, true); } for (let i = 0; i < 9; i++) { const x = -0.6 + i * 0.15; g.box(x - 0.014, -0.52, -0.014, x + 0.014, 0.52, 0.014, i % 3 ? b : c, null, true); } g.box(-0.74, -0.03, -0.024, 0.74, 0.03, 0.024, c, null, true); g.box(-0.09, 0.0, -0.07, 0.09, 0.14, -0.02, col('#3c4246'), null, true); return g.build(); }
const NA = V3(VALA.x, VALA.y + 0.61, VALA.z); function V3(x, y, z) { return new THREE.Vector3(x, y, z); }
// Uma só grade no mundo inteiro: está sempre no sítio, e a missão pede-a emprestada
let ferro = null; export function gradeDaVala(g) { if (!ferro) { ferro = new THREE.Mesh(formaGrade(), g.M.prop); ferro.castShadow = true; ferro.position.copy(NA); ferro.visible = false; g.scene.add(ferro); } return ferro; }
export function poeGrade(g) { const m = gradeDaVala(g); m.position.copy(NA); m.quaternion.identity(); m.emprestada = false; return m; }
export function veGrade(g) { const m = gradeDaVala(g), p = g.focus; m.visible = m.emprestada || hypot(p.x - VALA.x, p.z - VALA.z) < 150; }

// ---------- O parlatório ----------
export const TP = [9, 7.4, 3], P0 = { entrada: [2.9, 2.75, SUL], banco: [-1.55, 1.05, SUL], lueji: [-1.55, -0.98, 0], porta: [2.9, 3.4] };
export function parlatorio(n) {
  return n.interior({ id: 'parla', nome: 'Comarca da Terra Vermelha', legenda: 'Parlatório', tam: TP, vao: 1.3, semMissao: true, cores: { chao: '#6f6b62', parede: '#a3a897', tecto: '#8b8b84' }, pisos: { chao: 'liso', parede: 'bloco' }, luz: [0.25, 0.25, 0.25], corPorta: '#4f5a52', entra: () => n.tira('sair:parla'), constroi: (k, s) => constroi(n, k, s) });
}
const cartaz = (k, x, y, z, yaw, w, h, T, { fundo = '#d9d2bd', cor = '#23272b', forte = '#8c2018' } = {}) => k.quadro(x, y, z, yaw, w, h, (c, W, H) => { c.fillStyle = fundo; c.fillRect(0, 0, W, H); c.strokeStyle = forte; c.lineWidth = H * 0.025; c.strokeRect(H * 0.045, H * 0.045, W - H * 0.09, H - H * 0.09); c.textAlign = 'center'; c.textBaseline = 'middle'; T.forEach((t, i) => { c.fillStyle = i ? cor : forte; c.font = i ? `700 ${H * 0.5 / T.length}px ${FINA}` : `400 ${H * 0.62 / T.length}px ${LETRA}`; c.fillText(t, W / 2, H * (0.1 + 0.8 * (i + 0.52) / T.length), W * 0.88); }); }, { brilho: 0.06, px: 260 });
// O vidro da cadeira 2: uma folha com riscos e dedadas. s.vidro.pinta(f) desenha por cima; f(c, px, L, A): c a tela, px os pontos por metro
function vidro(s, x0, x1, y0, y1) {
  const L = x1 - x0, A = y1 - y0, px = 380, tela = document.createElement('canvas'); tela.width = Math.round(L * px); tela.height = Math.round(A * px); const c = tela.getContext('2d'), t = new THREE.CanvasTexture(tela); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const base = () => { if (!c.arc) return; const w = tela.width, h = tela.height; c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(190,214,206,.07)'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(235,245,240,.07)'; for (const [a, b] of [[0.1, 0.2], [0.24, 0.27], [0.78, 0.86]]) { c.beginPath(); c.moveTo(w * a, h); c.lineTo(w * b, h); c.lineTo(w * (b + 0.32), 0); c.lineTo(w * (a + 0.32), 0); c.fill(); } c.strokeStyle = 'rgba(240,246,242,.2)'; c.lineWidth = 1; for (const [a, b, d, e] of [[0.06, 0.8, 0.13, 0.7], [0.88, 0.3, 0.93, 0.42], [0.3, 0.93, 0.46, 0.96], [0.7, 0.07, 0.83, 0.1]]) { c.beginPath(); c.moveTo(a * w, b * h); c.lineTo(d * w, e * h); c.stroke(); } /* os furos por onde passa a voz */ c.fillStyle = 'rgba(24,30,32,.62)'; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) if (abs(i) + abs(j) < 4) { c.beginPath(); c.arc(w * 0.5 + i * 11, h * 0.965 + j * 6 - 8, 2.4, 0, 7); c.fill(); } };
  const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }), o = new THREE.Mesh(new THREE.PlaneGeometry(L, A), mat); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); o.renderOrder = 3; s.grupo.add(o); s.descarta.push(t, mat, o.geometry); base(); s.vidro = { o, x0, x1, y0, y1, pinta: f => { base(); if (c.arc) f?.(c, px, L, A); t.needsUpdate = true; } };
}
// A chapa do postigo, presa em cima: s.postigo(0) fechado, s.postigo(1) aberto para o lado de lá
function postigo(g, k, s, x, y) {
  const b = new GB(), c = col('#6d767c'); b.box(-0.178, -0.37, -0.008, 0.178, 0, 0.008, c, null, true); for (const z of [-0.012, 0.012]) { b.box(-0.05, -0.345, z - 0.006, 0.05, -0.325, z + 0.006, shade('#6d767c', 0.6), null, true); for (const a of [-0.15, 0.15]) b.sphere(a, -0.03, z, 0.009, 0.009, 0.006, shade('#6d767c', 1.3), null, 6, 4); } b.tube([[-0.18, 0.004, 0], [0.18, 0.004, 0]], 0.011, 7, shade('#6d767c', 0.7));
  const o = k.malha(b.build(), g.M.prop, x, y - 0.004, 0); s.postigo = v => { o.rotation.x = v * 1.52; };
}
function constroi(n, k, s) {
  const g = n.g, [W, F, H] = TP, fe = '#4a5156', q = (x, y, z, w, h, d, c, o) => k.caixa(x, y, z, w, h, d, c, { solido: false, ...o });
  // Barra verde até meia altura, balcão de cimento e, por cima dele, a rede
  for (const a of [-1, 1]) { q(a * (W / 2 - 0.012), 0, 0, 0.02, 1.15, F, '#5d7466'); q(a * (W / 2 - 0.016), 1.15, 0, 0.03, 0.05, F, '#3f5248'); q(0, 0, a * (F / 2 - 0.012), W, 1.15, 0.02, '#5d7466'); q(0, 1.15, a * (F / 2 - 0.016), W, 0.05, 0.03, '#3f5248'); }
  k.caixa(0, 0, 0, W, 0.92, 0.42, '#8f8b82'); q(0, 0.92, 0, W, 0.06, 0.78, '#6b665c'); k.solido(0, 0.9, 0, W, 2.1, 0.14); q(0, 2.3, 0, W, H - 2.3, 0.2, '#a3a897'); q(0, 2.24, 0, W, 0.07, 0.26, fe); q(0, 0.98, 0, W, 0.05, 0.1, fe); for (let x = -W / 2; x <= W / 2 + 0.01; x += 1.8) q(Math.min(W / 2 - 0.03, Math.max(0.03 - W / 2, x)), 0.98, 0, 0.07, 1.3, 0.1, fe);
  // A rede; na cadeira 2 há um vidro e, ao lado, o postigo por onde passa a comida
  const fio = (a, b, y) => q((a + b) / 2, y, 0.01, b - a, 0.0075, 0.0075, '#79828a'), [V0, V1, Q1, QH] = [-2.68, -1.34, -0.92, 1.38];
  for (let i = 1; i < 11; i++) { const y = 0.98 + i * 0.118; fio(-W / 2, V0, y); fio(y > QH + 0.02 ? V1 + 0.04 : Q1, W / 2, y); } for (let x = -W / 2 + 0.118; x < W / 2; x += 0.118) { if (x > V0 && x < V1 + 0.04) continue; const y = x < Q1 && x > V1 ? QH : 0.98; q(x, y, -0.002, 0.0075, 2.26 - y, 0.0075, '#79828a'); }
  q(V1 + 0.02, 0.98, 0, 0.045, 1.28, 0.08, fe); q((V1 + Q1) / 2 + 0.02, QH, 0, Q1 - V1 - 0.03, 0.035, 0.07, fe); q((V0 + V1) / 2, 1.03, 0, V1 - V0, 0.02, 0.05, fe); vidro(s, V0, V1, 1.05, 2.24); postigo(g, k, s, (V1 + Q1) / 2 + 0.02, QH);
  for (const x of [-2.7, -0.9, 0.9, 2.7]) q(x, 0.98, 0.33, 0.035, 0.72, 0.62, '#6b7a70'); for (const [i, x] of [-3.6, -1.8, 0, 1.8, 3.6].entries()) { k.texto(String(i + 1), x, 2.52, 0.105, 0, 0.24, '#f2eee2', '#3f5248'); for (const z of [1.0, -0.95]) { const X = x + (i === 1 ? 0.25 : 0); k.cilindro(X, 0, z, 0.045, 0.42, fe, { lados: 8 }); k.cilindro(X, 0.4, z, 0.19, 0.06, '#6b4a2e', { lados: 14, solido: false }); if (z > 0 && i !== 1) k.assento(X, z, SUL, 0.46); } }
  // Porta das visitas (sul) e porta das celas (norte), relógio parado, avisos
  q(P0.porta[0], 0, F / 2 - 0.05, 1.05, 2.1, 0.07, '#4f5a52'); q(P0.porta[0] + 0.36, 1, F / 2 - 0.1, 0.06, 0.16, 0.05, '#b9a24a'); q(P0.porta[0], 1.5, F / 2 - 0.09, 0.4, 0.26, 0.02, '#20262a'); q(3.1, 0, -F / 2 + 0.05, 1.05, 2.1, 0.07, '#3f4a44'); for (let i = 0; i < 5; i++) q(2.78 + i * 0.16, 1.35, -F / 2 + 0.1, 0.03, 0.42, 0.03, fe); k.texto('CELAS', 3.1, 2.3, -F / 2 + 0.03, 0, 0.2, '#f2eee2', '#7a2a22');
  cartaz(k, -2.2, 1.95, -F / 2 + 0.03, 0, 1.7, 0.92, ['VISITAS', '10 minutos, nem mais um']); cartaz(k, 0.6, 1.95, -F / 2 + 0.03, 0, 1.8, 0.92, ['É PROIBIDO TRAZER', 'serras, limas, cordas', 'e gargalhadas']); cartaz(k, -W / 2 + 0.03, 1.95, 1.9, PI / 2, 1.5, 0.8, ['SILÊNCIO', 'o gerador está a dormir'], { fundo: '#3f5248', cor: '#f2eee2', forte: '#e6c463' }); cartaz(k, W / 2 - 0.03, 1.9, -1.9, -PI / 2, 1.2, 0.8, ['HOJE HÁ', 'feijão. Outra vez.'], { fundo: '#e9e4d8' });
  k.quadro(-4.0 + 0.2, 2.45, -F / 2 + 0.03, 0, 0.5, 0.5, (c, w, h) => { if (!c.arc) return; c.fillStyle = '#23272b'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.48, 0, 7); c.fill(); c.fillStyle = '#efe9dc'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.41, 0, 7); c.fill(); c.strokeStyle = '#23272b'; c.lineCap = 'round'; for (const [a, l, e] of [[3.1 / 12 * 2 * PI, 0.2, 0.05], [0.1 * PI, 0.31, 0.03]]) { c.lineWidth = w * e; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + sin(a) * w * l, h / 2 - cos(a) * w * l); c.stroke(); } }, { px: 150 });
  k.caixa(-3.9, 0, 3.2, 0.8, 0.44, 0.42, '#6b4a2e', { tipo: 'madeira' }); k.assento(-3.9, 3.15, SUL, 0.46); k.cilindro(4.2, 0, 3.35, 0.16, 0.42, '#4d6f88', { lados: 12 }); q(4.2, 0.42, 3.35, 0.3, 0.02, 0.3, '#39576d');
  // Uma lâmpada boa e outra a falhar
  k.neon(-1.6, H - 0.07, 1.7, 1.1, 0.05, 0.13, '#eef4ea', 2.4); k.neon(-1.6, H - 0.07, -1.9, 1.1, 0.05, 0.13, '#eef4ea', 2.2); k.neon(2.2, H - 0.07, 0.9, 1.1, 0.05, 0.13, '#eef4ea', 0.6); k.foco(-1.6, 2.7, 1.6, 6.5, '#eef3e6', 0.95); k.foco(-1.6, 2.7, -1.7, 6.2, '#eef3e6', 1.05); k.foco(2.4, 2.6, 0.4, 5, '#dfe6dc', 0.5);
  // Outra visita na caixa 4 e o guarda do lado de lá
  const na = () => g.missions.run?.salas?.includes('parla'); k.pessoa({ quando: na, amigo: true, x: 1.8, z: 1.0, yaw: SUL, look: 'mama4', senta: 0.46, pose: 'conversa', nome: 'Visita' }); k.pessoa({ quando: na, amigo: true, x: 1.8, z: -0.95, yaw: 0, look: 'kotaj', variante: 1, senta: 0.46, nome: 'Kota Firmino' }); s.guarda = k.pessoa({ quando: na, amigo: true, x: 3.9, z: -2.4, yaw: -0.5, look: 'policia', variante: 2, pose: 'guarda', nome: 'Guarda' });
}

// ---------- Festa dos pescadores ----------
// O palco: o oleado por cima da carrinha, duas colunas grandes e uma fiada de lâmpadas. A frente é +z
export function palco(b) {
  const T = ['#1f7a8c', '#c8391f', '#e2b13c', '#1f7a8c', '#2f6b3a', '#e2b13c', '#c8391f'], n = T.length, L = 5.9, W = 2.5, H = 2.15; for (let i = 0; i < n; i++) { const x0 = -L / 2 + i * L / n, x1 = x0 + L / n, k = col(T[i]), d = k.map(v => v * 0.8), o = (i % 2) * 0.05; b.box(x0, 0.34 - o, W / 2 - 0.03, x1, H, W / 2 + 0.02 + o * 0.6, d, null, true); b.box(x0, 0.4 + o, -W / 2 - 0.02, x1, H, -W / 2 + 0.03, d, null, true); b.box(x0, H - 0.02, -W / 2, x1, H + 0.05 + o * 0.6, W / 2, k, null, true); } for (const s of [-1, 1]) b.box(s * (L / 2) - 0.03, 0.42, -W / 2, s * (L / 2) + 0.03, H, W / 2, col('#195f6d'), null, true);
  for (const s of [-1, 1]) { const x = s * 1.75; for (const y of [H + 0.05, H + 0.97]) { b.box(x - 0.52, y, -0.42, x + 0.52, y + 0.9, 0.42, [0.022, 0.023, 0.026], null, true); b.m = new THREE.Matrix4().makeRotationX(PI / 2).setPosition(x, y + 0.45, 0.42); b.lathe(0, 0, [[0.001, -0.05], [0.12, -0.02], [0.33, 0.03], [0.37, 0.03], [0.37, 0]], 18, [0.07, 0.07, 0.075]); b.lathe(0, 0, [[0.001, 0.02], [0.09, 0.015], [0.1, -0.02]], 12, col('#c9b06a')); b.m = null; } }
  b.box(-0.8, H + 0.05, -0.3, 0.8, H + 0.72, 0.3, col('#8a5a3c'), null, true); b.box(-0.86, H + 0.72, -0.36, 0.86, H + 0.77, 0.36, col('#6b4a2e'), null, true); for (const x of [-0.45, 0.45]) { b.m = new THREE.Matrix4().makeTranslation(x, H + 0.77, 0); b.lathe(0, 0, [[0.001, 0.035], [0.17, 0.035], [0.18, 0]], 16, [0.03, 0.03, 0.034]); b.m = null; } b.box(-0.14, H + 0.77, -0.16, 0.14, H + 0.86, 0.16, col('#8a9096'), null, true);
}
// Uma fogueira: pedras, paus em pirâmide e brasas (a chama faz-se com fagulhas, em fuga.js)
export function fogueira(b) { for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, r = 0.62 + (i % 3) * 0.03; b.sphere(cos(a) * r, 0.06, sin(a) * r, 0.13, 0.11, 0.12, shade('#7d776c', 0.6 + (i % 4) * 0.08), null, 7, 5); } for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + 0.3; b.tube([[cos(a) * 0.46, 0.04, sin(a) * 0.46], [cos(a) * 0.05, 0.62 + (i % 2) * 0.08, sin(a) * 0.05]], 0.05, 6, col(i % 2 ? '#4a2f1c' : '#33200f')); } b.sphere(0, 0.05, 0, 0.36, 0.09, 0.36, [0.5, 0.1, 0.02], null, 10, 6); }
