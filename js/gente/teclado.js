// Computadores a sério: ecrã com pé e janela acesa, teclado com teclas, rato no tapete. E quem escreve neles escreve mesmo: as duas mãos
// pousadas nas teclas, em rajadas com pausas, a direita vai ao rato e a cabeça vai do ecrã às teclas.
// Tudo numa tela só (ecrã aceso, ecrã apagado e teclado), partilhada por todos os computadores do jogo: uma chamada por sala.
import * as THREE from 'three';
import { col } from '../geo.js';
import { mao } from './maos.js';
import { clamp, damp, smooth } from '../util.js';
const { sin, cos, floor, PI } = Math, FINA = '"Arial Narrow",Arial,sans-serif', K0 = [0, 0, 0, 0], LW = 0.5, LH = 0.3, TW = 0.42, TH = 0.145;
const acaso = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };

// ---------- Tela: 1024×896. Em cima o ecrã aceso (640 px de alto), em baixo o teclado (256 px de alto, 742 de largo) e um canto de ecrã apagado ----------
let MAT = null;
function tela(M) {
  if (MAT) return MAT; const c = document.createElement('canvas'); c.width = 1024; c.height = 896; const x = c.getContext('2d'), R = (a, b, w, h, cor) => { x.fillStyle = cor; x.fillRect(a, b, w, h); }, T = (t, a, b, h, cor, forte = 700) => { x.fillStyle = cor; x.font = `${forte} ${h}px ${FINA}`; x.fillText(t, a, b); }; x.textBaseline = 'middle';
  R(0, 0, 1024, 640, '#eef2f4'); R(0, 0, 1024, 74, '#0e4256'); T('BANCO DA BAÍA', 28, 40, 40, '#ffd27a'); T('Balcão', 760, 40, 34, '#cfe2ea', 400); R(956, 22, 34, 34, '#d9b64a'); R(0, 74, 210, 566, '#dbe4e8'); ['Contas', 'Depósitos', 'Levantar', 'Cartões', 'Câmbio', 'Fecho'].forEach((t, i) => { if (i === 1) R(0, 98 + i * 78, 210, 62, '#0f6f8f'); T(t, 26, 130 + i * 78, 33, i === 1 ? '#fff' : '#33505c', i === 1 ? 700 : 400); });
  T('Conta 0042 117 3', 240, 116, 38, '#1d3038'); R(240, 146, 470, 56, '#fff'); x.strokeStyle = '#9fb3bb'; x.lineWidth = 3; x.strokeRect(240, 146, 470, 56); T('25 000,00', 258, 176, 38, '#12222a'); R(424, 154, 4, 40, '#12222a'); T('Kz', 660, 176, 34, '#5a737d', 400); R(740, 146, 244, 56, '#e08a1e'); T('CONFIRMAR', 772, 176, 34, '#fff');
  R(240, 226, 744, 44, '#33505c'); for (const [t, a] of [['Data', 256], ['Descrição', 392], ['Valor', 800]]) T(t, a, 249, 28, '#fff'); const L = [['29/12', 'Depósito ao balcão', '+ 25 000'], ['28/12', 'Levantamento', '− 10 000'], ['27/12', 'Salário', '+ 84 000'], ['24/12', 'Pagamento de luz', '− 6 500'], ['22/12', 'Transferência', '− 12 000'], ['20/12', 'Depósito ao balcão', '+ 40 000'], ['19/12', 'Kixikila', '+ 30 000']]; L.forEach(([a, b, d], i) => { R(240, 270 + i * 50, 744, 50, i % 2 ? '#e2eaed' : '#f8fafb'); T(a, 256, 296 + i * 50, 28, '#33505c', 400); T(b, 392, 296 + i * 50, 28, '#22363e', 400); T(d, 800, 296 + i * 50, 30, d[0] === '+' ? '#1f7a44' : '#a8321f'); });
  // Teclado: seis filas de teclas claras sobre o fundo escuro, com a barra de espaços
  const y0 = 640; R(0, y0, 1024, 256, '#16191b'); const filas = ['F', '1234567890-=', 'QWERTYUIOP', 'ASDFGHJKLÇ', 'ZXCVBNM,.-', ' ']; const U = 46, tecla = (a, b, w, h, t) => { R(a + 2, b + 2, w - 4, h - 4, '#454d52'); R(a + 3, b + 3, w - 6, h - 9, '#60696e'); if (t) { x.textAlign = 'center'; T(t, a + w / 2, b + h / 2 - 2, 22, '#eef2f3'); x.textAlign = 'left'; } };
  for (let i = 0; i < 16; i++) tecla(4 + i * U, y0 + 6, U, 28, ''); filas.slice(1, 5).forEach((f, j) => { const b = y0 + 40 + j * 42, d = [0, 1.45, 1.75, 2.2][j] * U; if (j) tecla(4, b, d, 42, ''); [...f].forEach((t, i) => tecla(4 + d + i * U, b, U, 42, t)); const a = 4 + d + f.length * U; if (a < 640) tecla(a, b, 640 - a, 42, ''); for (let i = 0; i < 2; i++) tecla(650 + i * U, b, U, 42, String((3 - j) * 2 + i + 1)); }); { const b = y0 + 208; for (const [a, w] of [[0, 1.5], [1.5, 1.3], [2.8, 6.4], [9.2, 1.3], [10.5, 1.6], [12.1, 1.72]]) tecla(4 + a * U, b, w * U, 42, ''); for (let i = 0; i < 2; i++) tecla(650 + i * U, b, U, 42, ''); }
  R(760, y0 + 8, 256, 240, '#0b0e10'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return MAT = M.quadro(t, 0.5);
}
const UV = { ecra: [0, 256 / 896, 1, 1], apagado: [0.76, 0.03, 0.98, 0.25], teclas: [0, 0, 742 / 1024, 256 / 896] };

// L: [{ x, z, y (tampo), yaw (para onde olha quem escreve), lado (1: ecrã à esquerda dele, -1: à direita), f (metros até às teclas), apagado }]
// x e z: onde está a pessoa. Devolve uma ficha por computador; dada a k.pessoa({ pc }), quem lá está escreve a sério
export function computadores(k, L) {
  const P = [], N = [], T = [], I = [], b = k.gb, fichas = [], quad = (m, w, h, uv) => { const n = P.length / 3, v = new THREE.Vector3(), d = new THREE.Vector3(0, 0, 1).transformDirection(m); for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { v.set((i - 0.5) * w, (j - 0.5) * h, 0).applyMatrix4(m); P.push(v.x, v.y, v.z); N.push(d.x, d.y, d.z); T.push(uv[0] + (uv[2] - uv[0]) * i, uv[1] + (uv[3] - uv[1]) * j); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const preto = col('#1b1f22'), cinza = col('#3a4247'), claro = col('#c9d0d3');
  for (const o of L) {
    const yaw = o.yaw || 0, lado = o.lado || -1, f = o.f || 0.4, c = cos(yaw), s = sin(yaw), y = o.y, em = (e, d) => [o.x + e * c + d * s, o.z - e * s + d * c], M4 = (e, u, d, r = 0, incl = 0) => { const [X, Z] = em(e, d); return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(incl, yaw + r, 0, 'YXZ')).setPosition(X, y + u, Z); };
    // Ecrã: pé redondo, coluna e caixa fina, virado para quem escreve
    const e = lado * (o.e ?? 0.41), d = f + (o.g ?? 0.17), r = PI + Math.atan2(e, d) * 0.8; b.m = M4(e, 0, d, r); b.lathe(0, 0, [[0.001, 0.02], [0.092, 0.017], [0.108, 0.001]], 18, cinza, K0); b.box(-0.022, 0.01, -0.035, 0.022, 0.2, -0.012, cinza, K0, true); b.m = M4(e, 0.095 + LH / 2, d, r, -0.06); b.box(-LW / 2 - 0.012, -LH / 2 - 0.02, -0.022, LW / 2 + 0.012, LH / 2 + 0.012, 0.004, preto, K0, true); b.box(-0.13, -0.09, -0.042, 0.13, 0.09, -0.02, preto, K0, true); b.box(-0.05, 0.02, -0.0445, 0.05, 0.045, -0.04, claro, K0, true); b.m = null;
    quad(M4(e, 0.095 + LH / 2, d, r, -0.06).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.0055)), LW, LH, o.apagado ? UV.apagado : UV.ecra);
    // Teclado, um nada inclinado, e as teclas em cima
    const K = M4(0, 0.012, f, PI, 0); b.m = M4(0, 0, f, PI, 0.075); b.box(-TW / 2 - 0.006, 0.002, -TH / 2 - 0.006, TW / 2 + 0.006, 0.02, TH / 2 + 0.006, preto, K0, true); b.m = null; quad(M4(0, 0, f, PI, 0.075).multiply(new THREE.Matrix4().makeRotationX(-PI / 2).setPosition(0, 0.0212, 0)), TW, TH, UV.teclas);
    // Rato e tapete, à direita das teclas
    const m = em(-TW / 2 - 0.1, f - 0.005); b.m = M4(-TW / 2 - 0.1, 0, f - 0.005); b.box(-0.075, 0.0005, -0.085, 0.075, 0.004, 0.085, col('#0f5a74'), K0, true); b.m = null; b.sphere(m[0], y + 0.014, m[1], 0.03, 0.019, 0.045, cinza, K0, 10, 6);
    fichas.push(ficha(o, yaw, lado, f, y, em));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); const m = new THREE.Mesh(g, tela(k.g.M)); k.s.grupo.add(m); k.s.descarta.push(g); for (const F of fichas) F.malha = m; return fichas;
}

// ---------- Quem escreve ----------
const A = new THREE.Vector3(), B = new THREE.Vector3(), PALMA = new THREE.Vector3(), DEDOS = new THREE.Vector3();
function ficha(o, yaw, lado, f, y, em) {
  const c = cos(yaw), s = sin(yaw), fase = acaso(o.x * 3.1 + o.z) * 40; let vista = 0, rato = 0;
  // Uma volta de nove segundos e meio: rajada, pausa a ler, rajada, rato, pausa. Cada pessoa vai na sua
  const VOLTA = 9.5, escreve = t => { const u = t % VOLTA; return smooth(0.1, 0.3, u) * (1 - smooth(3.2, 3.4, u)) + smooth(4.2, 4.4, u) * (1 - smooth(6.3, 6.5, u)); }, noRato = t => { const u = t % VOLTA; return smooth(6.6, 7, u) * (1 - smooth(8.9, 9.3, u)); };
  return { x: o.x, z: o.z, yaw, y, f, lado,
    // chamado por js/peoes.js depois da pose: leva as mãos às teclas. O: o canto da sala no mundo (posto por js/interior.js)
    anima(p, b, dt, t) {
      const O = this.O; if (!O || p.st !== 'idle') return; const w = p.pw, T = t + fase, q = escreve(T), n = noRato(T); rato = damp(rato, n, 9, dt);
      const poe = (V, e, d, u) => { const [X, Z] = em(e, d); return V.set(O.x + X, O.y + u, O.z + Z); };
      // Cada mão carrega à vez: 5 toques por segundo, nunca duas vezes na mesma tecla
      const toque = (v, i) => { const n = floor(v), u = v - n, a = acaso(n + i * 57), h = acaso(n + i * 57 + 0.5); return [(a - 0.5) * 0.075, (h - 0.5) * 0.05, sin(u * PI) ** 3 * q]; }, L = toque(T * 5.1, 0), R = toque(T * 4.7 + 0.4, 1);
      PALMA.set(c * 0.12, -1, -s * 0.12); DEDOS.set(s - c * 0.22, -0.2 - L[2] * 0.3, c + s * 0.22); poe(A, 0.095 + L[0] * q, f - 0.055 + L[1] * q, y + 0.07 - L[2] * 0.012); mao(b, 'E', A, w, PALMA, DEDOS, 0.75, true);
      const cl = n > 0.9 ? Math.max(0, sin(T * 3.3)) ** 12 : 0; poe(A, -0.095 + R[0] * q, f - 0.055 + R[1] * q, y + 0.07 - R[2] * 0.012); poe(B, -TW / 2 - 0.1 + sin(T * 1.7) * 0.012 * n, f - 0.035 + sin(T * 2.3) * 0.014 * n, y + 0.058 - cl * 0.004); A.lerp(B, rato); A.y += sin(clamp(rato, 0, 1) * PI) * 0.03; const k = 1 - rato; PALMA.set(-c * 0.12 * k, -1, s * 0.12 * k); DEDOS.set(s + c * 0.22 * k, -0.2 - R[2] * 0.3 * k - cl * 0.12, c - s * 0.22 * k); mao(b, 'D', A, w, PALMA, DEDOS, 0.75, true);
      // Olhos: nas teclas ao começar a rajada, no ecrã o resto do tempo
      const u = T % VOLTA, teclas = u < 1.1 || u > 4.1 && u < 4.9 ? 1 : 0; vista = damp(vista, teclas, 6, dt); b.bones[3].rotation.y += lado * 0.2 * (1 - vista) * w; b.bones[4].rotation.y += lado * 0.36 * (1 - vista) * w; b.bones[4].rotation.x += (0.06 + 0.2 * vista) * w;
    } };
}
