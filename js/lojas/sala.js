// Por dentro de uma cantina: balcão com caixa de gaveta e tablet, estante, frigorífico de porta de vidro, cesto do pão,
// ventoinha no tecto e as coisas que se tiram com a mão. A mesma planta serve todas; mudam as cores, as contas e quem lá está.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { ALTO } from '../interior.js';
import { COISA, ENCHE, malha } from './lista.js';
import { pintaAnuncio, logoMoco } from '../anuncios.js';
import { TEMAS } from './temas.js';
import { fmtKz } from '../util.js';
const { sin, cos, PI, round, min, max } = Math, E0 = [0, 0, 0, 0], MX = new THREE.Matrix4();

export const TAM = [7.2, 6.6, 2.9], SAIDA = -1.9, TAMPO = 1.005, VIDRO = 0.775;
// Tudo em metros, na sala: x para a direita de quem entra… do lado de quem está ao balcão; z para a porta
export const SITIO = { cliente: [0.95, -0.47], dono: [0.95, -1.54], saco: [0.6, -1], caixa: [1.5, -1.12], guarda: [-0.55, 2.35], fora: [-1.9, 1.9] };
const CLIENTES = ['p4', 'p7', 'jov3', 'jov5', 'mama4', 'func1', 'func3', 'kotaj', 'kotae', 'jov8', 'mama5', 'jov1'];

// Quadro de preços por baixo de cada fila de coisas
const etiquetas = (k, x, y, z, yaw, w, L) => k.quadro(x, y, z, yaw, w, 0.055, (c, W, H) => { c.fillStyle = '#f3eee0'; c.fillRect(0, 0, W, H); const n = L.length, q = W / n; c.textBaseline = 'middle'; c.textAlign = 'center'; L.forEach((id, i) => { const o = COISA[id]; c.fillStyle = '#fbf7ec'; c.fillRect(q * i + 3, 2, q - 6, H - 4); c.strokeStyle = '#c8391f'; c.lineWidth = 2; c.strokeRect(q * i + 3, 2, q - 6, H - 4); c.fillStyle = '#1c1410'; c.font = `700 ${H * 0.62}px "Arial Narrow",Arial,sans-serif`; c.fillText(`${o.n}  ${o.p} Kz`, q * (i + 0.5), H * 0.55, q - 14); }); }, { px: 512, brilho: 0.12 });

// Um balcão tem o seu próprio referencial: x, z onde assenta e r a volta dele. Nas cantinas é o da sala; num hipermercado há um por caixa
export const FR0 = { x: 0, z: 0, r: 0 };
export const noFr = (f, x, z) => [x * cos(f.r) + z * sin(f.r) + f.x, z * cos(f.r) - x * sin(f.r) + f.z];
export const doFr = (f, X, Z) => { const x = X - f.x, z = Z - f.z; return [x * cos(f.r) - z * sin(f.r), x * sin(f.r) + z * cos(f.r)]; };
// A máquina registadora: corpo, tablet virado a quem compra e gaveta que abre, com três montes de notas
export function registo(k, g, f) {
  const o = f.r ? { yaw: f.r } : {}, q = (x, y, z, w, h, d, c, p) => { const [X, Z] = noFr(f, x, z); k.caixa(X, y, Z, w, h, d, c, { solido: false, ...o, ...p }); }, R = {}, [cx, cz] = SITIO.caixa; q(cx, TAMPO, cz, 0.42, 0.045, 0.36, '#23272a'); for (const x of [-0.2, 0.2]) q(cx + x, TAMPO + 0.045, cz, 0.02, 0.1, 0.36, '#23272a'); q(cx, TAMPO + 0.045, cz + 0.17, 0.42, 0.1, 0.02, '#23272a'); q(cx, TAMPO + 0.14, cz, 0.42, 0.02, 0.36, '#2f3438', { brilho: 0.3 }); q(cx, TAMPO + 0.16, cz + 0.02, 0.05, 0.09, 0.05, '#1a1d1f'); q(cx, TAMPO + 0.235, cz + 0.035, 0.37, 0.25, 0.018, '#111315', { brilho: 0.4 });
  { const [X, Z] = noFr(f, cx, cz + 0.0455), [NX, NZ] = noFr(f, cx, cz + 0.022); R.visor = k.quadro(X, TAMPO + 0.36, Z, f.r, 0.35, 0.22, visor(0), { brilho: 0.95, px: 300 }); R.poeVisor = (t, txt) => R.visor.pinta(visor(t, txt)); k.neon(NX, TAMPO + 0.25, NZ, 0.33, 0.2, 0.004, '#bfd8ff', 0.7, f.r); }
  const d = new GB(), c = col('#3a4045'), n = [col('#5a7a56'), col('#8c5a3a'), col('#4f6f8f')]; d.box(-0.18, 0, -0.17, 0.18, 0.012, 0.15, c, null, true); d.box(-0.19, 0, -0.18, 0.19, 0.092, -0.168, col('#4a5157'), null, true); d.box(-0.04, 0.04, -0.187, 0.04, 0.055, -0.18, [0.7, 0.72, 0.75], null, true); for (const x of [-0.18, -0.06, 0.06, 0.172]) d.box(x, 0, -0.168, x + 0.008, 0.07, 0.15, c, null, true); d.box(-0.18, 0, 0.142, 0.18, 0.07, 0.15, c, null, true);
  R.abre = v => { const [X, Z] = noFr(f, cx, cz - 0.27 * v); R.gaveta.position.x = X; R.gaveta.position.z = Z; }; R.gaveta = k.malha(d.build(), g.M.prop, 0, TAMPO + 0.047, 0, f.r); R.abre(0); R.notas = []; for (let i = 0; i < 3; i++) { const m = new GB(); for (let j = 0; j < 5; j++) m.box(-0.045 + (j % 2) * 0.004, 0.012 + j * 0.008, -0.13, 0.045, 0.019 + j * 0.008, 0.06, n[(i + (j >> 1)) % 3].map(v => v * (j % 2 ? 1 : 0.85)), null, true); const p = new THREE.Mesh(m.build(), g.M.prop); p.position.set(-0.115 + i * 0.117, 0, 0); R.gaveta.add(p); R.notas.push(p); } return R;
}

export function ergue(k, s, L, M) {
  const g = s.g, pau = '#7a5232', pau2 = '#4a3020', q = (x, y, z, w, h, d, c, o) => k.caixa(x, y, z, w, h, d, c, { solido: false, ...o }), b = k.gb, faixa = L.faixa, claro = '#eef0ea', T = TEMAS[L.tema] || {}, EN = T.enche || ENCHE.map((d, i) => [d, [0.17, 0.095, 0.11, 0.085, 0.115, 0.17, 0.125, 0.09][i]]);
  // Uma coisa encostada à prateleira, na malha fixa da sala
  const poe = (f, x, y, z, yaw = 0, e = 1) => { b.m = MX.makeRotationY(yaw).scale(new THREE.Vector3(e, e, e)).setPosition(x, y, z); f(b, E0); b.m = null; };
  const falta = (i, j) => ((i * 7 + j * 13 + L.nome.length) % 11) === 0; // um buraco aqui e ali: ninguém tem a prateleira sempre cheia
  // ---- Paredes: barra de cor até ao peito, rodapé ----
  for (const x of [-3.59, 3.59]) { q(x, 0, 0, 0.02, 1.05, 6.6, faixa); q(x, 1.05, 0, 0.03, 0.05, 6.6, claro); } q(0, 0, -3.29, 7.2, 1.05, 0.02, faixa); q(0, 1.05, -3.285, 7.2, 0.05, 0.03, claro); q(-3.05, 0, 3.29, 1, 1.05, 0.02, faixa); q(1.2, 0, 3.29, 4.8, 1.05, 0.02, faixa); q(SAIDA, 0.004, 2.5, 1.1, 0.012, 0.7, '#3a3d40', { tipo: 'alcatifa' });

  // ---- Balcão, portinhola e arca ----
  k.caixa(0.75, 0, -1.05, 3.9, 0.96, 0.5, pau, { tipo: 'madeira' }); q(0.75, 0.96, -1.05, 4.02, 0.045, 0.6, pau2, { tipo: 'madeira', brilho: 0.35 }); q(0.75, 0.1, -0.79, 3.7, 0.72, 0.02, faixa); q(0.75, 0.78, -0.785, 3.7, 0.04, 0.03, claro); for (let i = 0; i < 7; i++) { const x = -0.87 + i * 0.54; b.m = MX.makeRotationZ(PI / 4).setPosition(x, 0.45, -0.778); b.cbox(0, 0, 0, 0.17, 0.17, 0.01, col(i % 2 ? '#f0b429' : '#f7f1e3'), E0); b.cbox(0, 0, 0.004, 0.08, 0.08, 0.01, col('#17110d'), E0); b.m = null; }
  k.caixa(-1.64, 0.14, -1.05, 0.82, 0.72, 0.045, pau2, { tipo: 'madeira' }); q(-1.64, 0.2, -1.02, 0.7, 0.05, 0.03, claro); k.caixa(-2.84, 0, -1.2, 1.5, 0.84, 0.78, '#e4e8ea', { brilho: 0.25 }); q(-2.84, 0.84, -1.2, 1.46, 0.035, 0.74, '#a9c4cf', { brilho: 0.8 }); q(-2.84, 0.5, -0.805, 1.1, 0.2, 0.01, '#2a6fb0'); k.texto('GELADO', -2.84, 0.6, -0.79, 0, 0.13, '#ffffff'); q(-3.2, 0.06, -0.805, 0.4, 0.14, 0.012, '#5a6064');

  // ---- Caixa: corpo, tablet virado a quem compra; a gaveta é à parte, porque abre ----
  Object.assign(s, registo(k, g, FR0)); s.gav = 0; s.gavQ = 0;
  // Coisas miúdas no balcão: frasco de rebuçados, campainha, caneca de canetas, conta-corrente
  k.cilindro(2.35, TAMPO, -1.02, 0.075, 0.17, '#cfdfe2', { solido: false, brilho: 0.7 }); k.cilindro(2.35, TAMPO + 0.012, -1.02, 0.068, 0.1, '#c8391f', { solido: false }); k.cilindro(2.35, TAMPO + 0.17, -1.02, 0.08, 0.02, '#c8391f', { solido: false }); k.cilindro(2.02, TAMPO, -1.0, 0.032, 0.09, '#2a6fb0', { solido: false }); for (let i = 0; i < 3; i++) q(2.01 + i * 0.012, TAMPO + 0.08, -1 + (i % 2) * 0.012, 0.007, 0.08, 0.007, ['#17110d', '#c8391f', '#1c62b8'][i]); q(1.98, TAMPO, -1.2, 0.2, 0.018, 0.27, '#5b3a22', { yaw: 0.15 }); q(1.98, TAMPO + 0.018, -1.2, 0.18, 0.004, 0.25, '#efe9d8', { yaw: 0.15 });

  // ---- Prateleiras de trás, com o que se pede ao balcão ----
  for (const x of [-1, 0.95, 2.9]) q(x, 0, -3.1, 0.05, 2.15, 0.36, pau2, { tipo: 'madeira' }); for (let j = 0; j < 5; j++) { const y = 0.08 + j * 0.46; q(0.95, y, -3.1, 3.95, 0.035, 0.36, pau, { tipo: 'madeira' }); if (j > 3) continue; for (let i = 0, x = -0.88; x < 2.82; i++) { const [f, w] = EN[(i * 3 + j * 2 + L.nome.length) % EN.length], n = 2 + ((i + j) % 3); for (let u = 0; u < n && x < 2.8; u++, x += w) { if (Math.abs(x - 0.95) < 0.06) continue; if (!falta(i + u, j)) poe(f, x + w * 0.4, y + 0.035, -3.02, 0, j === 3 ? 1.05 : 1.15); } x += 0.03; } } k.solido(0.95, 0, -3.1, 3.95, 2.1, 0.36);
  k.quadro(0.95, 2.52, -3.28, 0, 2.5, 0.46, (c, W, H) => { c.fillStyle = '#5b3a22'; c.fillRect(0, 0, W, H); c.strokeStyle = '#f0b429'; c.lineWidth = H * 0.05; c.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H * 0.86); c.textAlign = 'center'; c.fillStyle = '#fff3dc'; c.font = `400 ${H * 0.36}px "Lilita One","Arial Black",sans-serif`; c.fillText('HOJE NÃO SE FIA', W / 2, H * 0.46, W * 0.9); c.fillStyle = '#ffc46b'; c.font = `italic 700 ${H * 0.25}px Georgia,serif`; c.fillText('Amanhã, talvez', W / 2, H * 0.8, W * 0.8); }, { px: 260, brilho: 0.1 });
  k.quadro(-2.35, 2.02, -3.28, 0, 1.7, 0.85, (c, W, H) => c.drawImage(pintaAnuncio('moco3'), 0, 0, W, H), { px: 512, brilho: 0.1 }); q(-2.35, 1.57, -3.285, 1.78, 0.03, 0.03, claro); q(-2.35, 2.45, -3.285, 1.78, 0.03, 0.03, claro);

  // ---- Estante de quem se serve, à esquerda de quem entra ----
  s.prod = []; const EZ0 = -0.35, EZ1 = 2.25, EM = (EZ0 + EZ1) / 2, servir = T.servir || ['bolachas', 'ginguba', 'sardinha', 'pensos']; for (const z of [EZ0, EM, EZ1]) q(-3.4, 0, z, 0.38, 1.98, 0.045, pau2, { tipo: 'madeira' }); for (let j = 0; j < 5; j++) { const y = 0.1 + j * 0.45; q(-3.4, y, EM, 0.38, 0.035, EZ1 - EZ0, pau, { tipo: 'madeira' }); if (j === 4 || j === 2) continue; for (let i = 0, z = EZ0 + 0.13; z < EZ1 - 0.06; i++) { const [f, w] = EN[(i * 5 + j * 3 + 1) % EN.length], n = 3 + (i % 2); for (let u = 0; u < n && z < EZ1 - 0.08; u++, z += w) { if (Math.abs(z - EM) < 0.07) continue; if (!falta(i + u, j + 3)) poe(f, -3.33, y + 0.035, z, PI / 2, 1.1); } z += 0.04; } } k.solido(-3.4, 0, EM, 0.38, 2, EZ1 - EZ0);
  servir.forEach((id, i) => { const o = COISA[id], z0 = EZ0 + 0.33 + i * 0.645, y = 1.035, tras = o.w > 0.205, e = tras ? 0.19 : o.w > 0.18 ? o.w * 1.06 : o.w * 1.16; /* o que é comprido fica de topo, uma fila só */ if (!tras) for (let u = -1; u <= 1; u++) for (const v of [0, 1]) poe(o.d, -3.47 - v * 0.001, y, z0 + u * e + v * 0.01, PI / 2); s.prod.push(tras ? { ...lugar(k, s, id, [-3.36, y, z0], [0, 0, 1], PI, [-2.86, z0], -PI / 2, e), w: 0.15 } : lugar(k, s, id, [-3.3, y, z0], [0, 0, 1], PI / 2, [-2.86, z0], -PI / 2, e)); }); etiquetas(k, -3.206, 1.016, EM, PI / 2, EZ1 - EZ0 - 0.06, [...servir].reverse());
  q(-3.4, 2.06, EM, 0.34, 0.24, 2.3, faixa); k.texto('SIRVA-SE', -3.22, 2.18, EM, PI / 2, 0.2, '#fff3dc');

  // ---- Frigorífico, à direita, com a porta à parte ----
  const FX = 3.27, FZ0 = 0.2, FZ1 = 1.72, FM = (FZ0 + FZ1) / 2, bebe = T.bebe || ['agua', 'gasosa', 'mucua', 'kissangua']; q(3.57, 0, FM, 0.05, 2, FZ1 - FZ0, '#dfe5e8'); for (const z of [FZ0, FZ1]) q(FX, 0, z, 0.62, 2, 0.05, '#c9391f'); q(FX, 0, FM, 0.62, 0.24, FZ1 - FZ0, '#c9391f'); q(FX, 1.88, FM, 0.62, 0.3, FZ1 - FZ0 + 0.05, '#c9391f'); k.texto('BEM FRESCO', 2.955, 2.03, FM, -PI / 2, 0.2, '#ffffff'); k.neon(3.0, 1.84, FM, 0.03, 0.03, 1.4, '#dff2ff', 1.7); k.neon(3.53, 0.3, FM, 0.01, 1.5, 1.4, '#cfe6ef', 0.16); for (const z of [FZ0 + 0.3, FZ0 + 0.9]) q(2.965, 0.05, z, 0.01, 0.13, 0.4, '#3a3d40'); k.solido(FX, 0, FM, 0.62, 2.1, FZ1 - FZ0 + 0.05);
  for (let j = 0; j < 4; j++) { const y = 0.26 + j * 0.4; q(FX + 0.02, y, FM, 0.52, 0.018, FZ1 - FZ0 - 0.06, '#aeb9be', { brilho: 0.4 }); bebe.forEach((id, i) => { const o = COISA[id], z0 = FZ0 + 0.21 + i * 0.37; for (let u = -1; u <= 1; u++) for (let v = j === 2 ? 1 : 0; v < 3; v++) if (!falta(i + u + 2, j + v)) poe(o.d, 3.1 + v * 0.13, y + 0.018, z0 + u * 0.093); if (j === 2) s.prod.push({ ...lugar(k, s, id, [3.09, y + 0.018, z0], [0, 0, 1], 0, [2.56, z0], PI / 2), frigo: true }); }); } etiquetas(k, 2.955, 1.07, FM, -PI / 2, FZ1 - FZ0 - 0.1, bebe);
  // Dois vidros de correr, cada um na sua calha: correm um para trás do outro
  s.vidros = [[2.98, FZ0 + 0.02, 1], [2.952, FM - 0.015, -1]].map(([x, z, d], i) => { const w = VIDRO, m = new GB(), al = col('#b9c2c6'), B = (z0, y0, z1, y1, c = al, e = 0.009) => m.box(-e, y0, z0, e, y1, z1, c, null, true); B(0, 0, w, 0.05); B(0, 1.55, w, 1.6); B(0, 0, 0.035, 1.6); B(w - 0.035, 0, w, 1.6); B(0, 0.74, w, 0.785, col('#e6eaec'), 0.012); for (const [q, a] of [[0.3, 0.3], [0.38, 0.22]]) { m.m = MX.makeRotationX(0.45).setPosition(0, 1.16, q); m.box(-0.0015, -a, -0.007, 0.0015, a, 0.007, [0.62, 0.72, 0.76], null, true); m.m = null; } return { m: k.malha(m.build(), g.M.prop, x, 0.25, z), x, z0: z, d, a: 0, q: 0, i }; });

  // ---- Pão no canto do balcão, à mão de quem compra ----
  if (T.pao !== false && !T.chao) { const x = -0.72, z = -1.04; q(x, TAMPO, z, 0.56, 0.03, 0.36, '#a9814f'); for (const [a, c, w, d] of [[0, -0.18, 0.58, 0.025], [0, 0.18, 0.58, 0.025], [-0.28, 0, 0.025, 0.36], [0.28, 0, 0.025, 0.36]]) for (let j = 0; j < 3; j++) q(x + a, TAMPO + 0.012 + j * 0.03, z + c, w, 0.024, d, j % 2 ? '#c49a62' : '#a9814f'); q(x, TAMPO + 0.03, z, 0.52, 0.012, 0.32, '#f3eee0'); for (const u of [-0.125, 0.125]) for (let i = 0; i < 4; i++) poe(COISA.pao.d, x + u, TAMPO + 0.04, z - 0.115 + i * 0.077, PI / 2 + (i % 2) * 0.12 - 0.06, 0.95); s.prod.push(lugar(k, s, 'pao', [x + 0.02, TAMPO + 0.092, z], [0, 0, -0.78], PI / 2, [x, -0.47], PI)); etiquetas(k, x, TAMPO + 0.05, z + 0.196, 0, 0.42, ['pao']); }

  // ---- Chão: grades de garrafas, sacos de arroz, vassoura, cadeira ----
  for (const [x, z, n, c] of [[2.95, 2.75, 3, '#c8391f'], [2.45, 2.85, 2, '#1c62b8']]) { for (let j = 0; j < n; j++) { const y = j * 0.27; q(x, y, z, 0.42, 0.25, 0.3, c); q(x, y + 0.09, z, 0.425, 0.05, 0.305, shade(c, 0.6)); if (j === n - 1) for (let u = 0; u < 12; u++) k.cilindro(x - 0.15 + (u % 4) * 0.1, y + 0.2, z - 0.09 + ((u / 4) | 0) * 0.09, 0.02, 0.09, u % 3 ? '#d9641e' : '#e9e2d2', { solido: false, lados: 7 }); } k.solido(x, 0, z, 0.42, n * 0.27, 0.3); }
  if (T.chao) T.chao({ k, q, poe }); else { q(0.95, 0, 2.86, 1.5, 0.1, 0.72, '#8a6238', { tipo: 'madeira' }); for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - (j > 1 ? 1 : 0); i++) { const x = 0.47 + i * 0.48 + (j > 1 ? 0.24 : 0), y = 0.2 + j * 0.17; b.sphere(x, y, 2.86, 0.235, 0.1, 0.31, col(j % 2 ? '#e2d6ba' : '#efe7d2'), E0, 10, 7); q(x, y + 0.075, 2.86, 0.2, 0.03, 0.24, '#c8391f'); } k.solido(0.95, 0, 2.86, 1.5, 0.62, 0.72); } k.texto(T.titulo || 'ARROZ', 0.95, T.titulo ? 1.62 : 1.32, 3.27, PI, 0.24, faixa);
  b.tube([[-3.42, 0.3, 3.1], [-3.5, 1.35, 3.2]], 0.013, 6, col('#8a6238'), E0); b.m = MX.makeRotationZ(-0.08).setPosition(-3.41, 0.2, 3.09); b.box(-0.13, -0.18, -0.03, 0.13, 0.1, 0.03, col('#c9a24a'), E0, true); b.m = null; k.quadro(1.9, 1.95, 3.28, PI, 1.5, 0.75, (c, W, H) => c.drawImage(pintaAnuncio('manha'), 0, 0, W, H), { px: 512, brilho: 0.08 });

  // ---- Luz: lâmpadas frias no tecto, luz do frigorífico, ventoinha ----
  for (const [x, z] of [[-1.3, 1.2], [1.4, 1.2], [0.95, -2.1]]) { q(x, 2.84, z, 1.25, 0.05, 0.12, '#e8e8e2'); k.neon(x, 2.815, z, 1.15, 0.025, 0.05, '#f4f8ff', 3.4); } s.fo = [k.foco(-1.3, 2.6, 1.2, 6.2, [0.97, 0.98, 1], 0.9), k.foco(1.4, 2.6, 1.2, 6.2, [0.97, 0.98, 1], 0.84), k.foco(0.95, 2.6, -1.9, 5.2, [1, 0.96, 0.88], 0.92), k.foco(2.75, 1.7, FM, 1.7, [0.82, 0.95, 1], 0.14)];
  k.cilindro(0.05, 2.62, 0.2, 0.02, 0.28, '#d8d4c8', { solido: false }); { const d = new GB(), a = col('#e6e1d2'); d.lathe(0, 0, [[0.001, -0.05], [0.09, -0.04], [0.1, 0.02], [0.05, 0.05], [0.001, 0.05]], 14, a); for (let i = 0; i < 3; i++) { d.m = MX.makeRotationY(i * PI * 2 / 3); d.box(0.09, -0.012, -0.06, 0.62, 0, 0.06, shade('#8a6238', 1), null, true); d.m = null; } s.fan = k.malha(d.build(), g.M.prop, 0.05, 2.6, 0.2); }

  // ---- Gente ----
  s.oDono = k.pessoa({ x: SITIO.dono[0], z: SITIO.dono[1], yaw: 0, look: L.look, variante: L.v, nome: L.quem, olha: true }); const quer = p => () => !M.manda.vazia && Math.random() < p, cl = i => CLIENTES[(L.nome.length * 3 + i * 5) % CLIENTES.length];
  s.fregues = [k.pessoa({ x: 0.35, z: 1.35, yaw: PI * 0.95, look: cl(0), modo: 'telefona', quando: quer(0.6) }), k.pessoa({ x: 2.3, z: 2.2, yaw: PI * 0.85, look: cl(1), modo: 'olha', quando: quer(0.45) })]; s.oGuarda = k.pessoa({ x: SITIO.guarda[0], z: SITIO.guarda[1], yaw: PI, look: 'segur1', variante: 1, nome: 'Segurança', olha: true, amigo: false, quando: () => M.avisada(L.id) });
}

// O tablet da caixa: a soma do que se leva
export const visor = (total, txt) => (c, W, H) => { const f = c.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#2f8de0'); f.addColorStop(1, '#003fb7'); c.fillStyle = f; c.fillRect(0, 0, W, H); logoMoco(c, W * 0.06, H * 0.08, W * 0.4); c.fillStyle = '#ffffff'; c.fillRect(W * 0.06, H * 0.4, W * 0.88, H * 0.5); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#5a6f8f'; c.font = `600 ${H * 0.13}px Arial,sans-serif`; c.fillText(txt || (total ? 'Total' : 'Pronto a vender'), W * 0.11, H * 0.56, W * 0.78); c.fillStyle = '#0a1420'; c.font = `800 ${H * 0.23}px Arial,sans-serif`; c.fillText(total ? fmtKz(total) : '—', W * 0.11, H * 0.82, W * 0.78); };

// Uma fila de três que se podem tirar: p é o meio da fila, n a direcção em que ela corre, yaw a volta da coisa; pe e py são onde e como se põe quem tira
export function lugar(k, s, id, p, n, yaw, pe, py, e = COISA[id].w * 1.16) { const g = s.g, M = []; for (let u = -1; u <= 1; u++) { const m = malha(g, id); m.position.set(p[0] + n[0] * u * e, p[1], p[2] + n[2] * u * e); m.rotation.y = yaw; s.grupo.add(m); M.push(m); } return { id, p, pe, py, M, k: 1 }; }

// O que mexe sozinho na sala: ventoinha, gaveta e porta do frigorífico
export function mexe(s, dt) {
  if (s.fan) s.fan.rotation.y += dt * 5.2; const da = (v, q, k) => v + (q - v) * (1 - Math.exp(-k * dt)); s.gav = da(s.gav, s.gavQ, 13); s.abre(s.gav); for (const v of s.vidros) { v.a = da(v.a, v.q, v.q ? 11 : 3.2); v.m.position.z = v.z0 + v.d * v.a; }
}
// Ponto da sala no mundo
export const mundo = (o, s, x, y, z) => o.set(s.O.x + x, ALTO + y, s.O.z + z);
