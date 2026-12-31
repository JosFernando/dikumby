// Um prédio por dentro. É uma sala só (js/interior.js) com duas zonas: o átrio, no meio, e 60 m para o lado um corredor que serve a todos os
// andares: mudam os números das portas e quem lá mora. O elevador fecha as portas, conta os andares e abre no corredor; nas escadas sobe-se
// a pé e a troca faz-se no patamar do meio, que é igual em cima e em baixo. Assim não há saltos nem ecrãs pretos entre andares.
import * as THREE from 'three';
import { Sala, ALTO } from '../interior.js';
import { GB, col, shade } from '../geo.js';
import { R, G as FG } from '../physics.js';
import { peca, planta } from '../casas/mobilia.js';
import { cadeira, mesa } from '../gente/moveis.js';
import { vista, luzJanela } from '../casas/vistas.js';
import { acaso, trato } from '../portas/gente.js';
import { Guia } from '../gente/guia.js';
import { gesto } from '../gente/gestos.js';
import { clamp, smooth } from '../util.js';
const { sin, cos, abs, min, max, floor, round, hypot, atan2, asin, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pausa = ms => new Promise(r => setTimeout(r, ms));
const LX = 60, W = 7, F = 13.4, H = 5.7, TA = 2.9, TC = 2.7, ZP = -1.6; // onde está o corredor, tamanho do átrio, tectos, parede das escadas e do elevador
const EX = 1.6, EZ = -2.62, PV = 1.1, AP = 2.1, ANDA = 0.62, PORTA = 0.8; // elevador: meio da cabina, vão e altura das portas; segundos por andar e para abrir
const LETRAS = 'ABCDEF', APS = [[-6, 1.2, -1], [-2, 1.2, -1], [2, 1.2, -1], [6, 1.2, -1], [-5.6, ZP, 1], [5.4, ZP, 1]]; // portas dos apartamentos: x, z da parede, para que lado olham
const PAR = [['#2f6a5c', '#dfe3d2'], ['#7a4a32', '#eadfc6'], ['#2d5672', '#dde4e6'], ['#8a6a2a', '#efe6cc'], ['#5b5f64', '#e2e0d8'], ['#7a2f2a', '#ecdccb']], FERRO = '#2b2f33', INOX = '#a9b0b5', PAU = ['#5b3a22', '#6e4526', '#3e2a1c'], MARMORE = '#b9b2a2';
const NOMES = ['Muxima', 'Welwitschia', 'Cassule', 'Alvorada', 'Mufuma', 'Quimbele', 'Bela Vista', 'Lubango', 'Zambeze', 'Kwanza', 'Benguela', 'Acácias', 'Namibe', 'Ngola', 'Miramar', 'Primavera'];
const PORTEIROS = [['Kota Abílio', 'kotaj', 0], ['Sô Jacinto', 'segur2', 0], ['Mano Quintas', 'func6', 0], ['Tia Salomé', 'mama3', 1], ['Kota Eurico', 'pesca3', 0], ['Mana Delfina', 'func4', 1]];
const AVISOS = [['ÁGUA', 'Das 6h às 8h.', 'Encham já os bidões.'], ['REUNIÃO', 'Sábado, 15h, no terraço.', 'Tragam a vossa cadeira.'], ['LIXO', 'Desce-se à noite.', 'Não cai do céu.'], ['VENDE-SE', 'Arca, quase nova.', 'Falar no 3.º B.'], ['BARULHO', 'Depois das 22h', 'só se for casamento.'], ['QUOTAS', 'Quem deve, sabe.', 'Quem sabe, paga.'], ['EXPLICAÇÕES', 'Matemática e Português.', '2.º D.'], ['BOLOS', 'Por encomenda.', 'A Dona do 1.º A.']];
const N7 = n => (n ? `${n}` : 'R');

export class Predio {
  constructor(M, q) {
    this.M = M; this.g = M.g; this.n = M.n; this.q = q; this.sd = q.sd; const a = k => acaso(q.sd * 97 + k, k * 3.7); this.a = a; this.andar = 0; this.lift = 0; /* em que andar está a cabina */ this.f = [0, 0]; /* portas do elevador, no átrio e no corredor: 0 fechadas, 1 abertas */ this.alvo = [0, 0];
    this.par = PAR[floor(a(1) * PAR.length)]; this.avaria = q.andares <= 6 && a(2) < 0.42; this.nome = q.hall ? `Bloco ${'KLMNPR'[floor(a(3) * 6)]}${q.num % 40 + 1}` : `Prédio ${NOMES[floor(a(3) * NOMES.length)]}`; this.porteiro = PORTEIROS[floor(a(4) * PORTEIROS.length)]; this.pinta = [];
    const b = q.b; this.temTerraco = !!b && b[2] - b[0] > 8.5 && b[3] - b[1] > 8.5; this.s = this.sala();
  }
  // ---------- A sala ----------
  sala() {
    const q = this.q, [c, p] = this.par, s = new Sala(this.n, { id: 'predio:' + q.i, nome: this.nome, legenda: `N.º ${q.num} · ${q.andares} ${q.andares > 1 ? 'andares' : 'andar'}`, semMissao: true, sairTexto: 'Sair para a rua', tam: [W, F, H], saida: [0, F / 2 - 0.9], vao: 1.9, corPorta: '#39444a', porta: { x: q.x, z: q.z, y: q.y, yaw: atan2(q.nx, q.nz) }, cores: { chao: MARMORE, parede: p, tecto: '#e9e6dc' }, pisos: { chao: 'mosaico' }, luz: () => this.ambiente(), constroi: (k, s) => this.ergue(k, s), entra: () => this.chegou(), update: (s, dt) => this.dentro(dt) }); s.predio = this; return s;
  }
  ambiente() { const h = this.g.sky.hour, d = clamp(1 - abs(h - 12.4) / 6.4, 0, 1), k = this.escuro ? 0.22 : 1; return [(0.2 + d * 0.1) * k + d * 0.04, (0.19 + d * 0.1) * k + d * 0.045, (0.175 + d * 0.1) * k + d * 0.05]; }
  // Parede ao longo de x, à frente de z, com vãos [meio, largura, altura]; em baixo leva a barra de cor
  muro(k, x0, x1, z, t, y0, y1, vaos = [], barra = 1.15) {
    const [cb, cp] = this.par, B = (a, b, v0, v1) => { if (b - a < 0.01 || v1 - v0 < 0.01) return; const m = (a + b) / 2, l = b - a; if (barra && v0 < barra + y0) k.caixa(m, v0, z, l, min(v1, y0 + barra) - v0, t, cb, { solido: false, tipo: 'azulejo' }); if (v1 > y0 + barra) k.caixa(m, max(v0, y0 + barra), z, l, v1 - max(v0, y0 + barra), t, cp, { solido: false }); k.solido(m, v0, z, l, v1 - v0, t); };
    let a = x0; for (const [m, w, h] of [...vaos].sort((p, q) => p[0] - q[0])) { B(a, m - w / 2, y0, y1); B(m - w / 2, m + w / 2, y0 + h, y1); a = m + w / 2; } B(a, x1, y0, y1);
  }
  ergue(k, s) {
    const g = this.g, q = this.q, [cb, cp] = this.par, livre = (x, y, z, w, h, d, c, o) => k.caixa(x, y, z, w, h, d, c, { solido: false, ...o }), M = this.malhas = { folhas: [[], []], portas: [] }, a = this.a; this.sinais = [];
    // Átrio: tecto falso, barra de azulejo, porta de vidro para a rua
    k.caixa(0, TA, (ZP + F / 2) / 2, W, 0.16, F / 2 - ZP, '#e9e6dc', { solido: false }); for (const e of [-1, 1]) { livre(e * (W / 2 - 0.012), 0, (ZP + F / 2) / 2, 0.024, 1.15, F / 2 - ZP, cb, { tipo: 'azulejo' }); livre(e * (W / 2 - 0.02), 1.15, (ZP + F / 2) / 2, 0.04, 0.05, F / 2 - ZP, shade(cb, 0.7)); } for (const e of [-1, 1]) livre(e * (W / 4 + 0.48), 0, F / 2 - 0.012, W / 2 - 0.96, 1.15, 0.024, cb, { tipo: 'azulejo' });
    this.rua = k.quadro(0, 1.16, F / 2 - 0.02, PI, 1.86, 2.3, () => {}, { brilho: 0.55, px: 200 }); livre(0, 0, F / 2 - 0.05, 0.07, 2.32, 0.05, INOX, { brilho: 0.5 }); for (const e of [-1, 1]) { livre(e * 0.95, 0, F / 2 - 0.05, 0.08, 2.36, 0.07, INOX, { brilho: 0.5 }); livre(e * 0.14, 0.85, F / 2 - 0.1, 0.035, 0.6, 0.05, '#d8dde0', { brilho: 0.8 }); } livre(0, 2.32, F / 2 - 0.05, 1.98, 0.08, 0.07, INOX, { brilho: 0.5 }); livre(0, 0.004, F / 2 - 0.85, 1.6, 0.014, 0.9, '#3a3330', { tipo: 'alcatifa' });
    // Caixas do correio, quadro dos avisos, mesa do porteiro, banco e plantas
    { const n = min(5, q.andares), x = -W / 2 + 0.1; livre(x, 0.98, 1.2, 0.2, n * 0.21 + 0.06, 6 * 0.29 + 0.08, shade(INOX, 0.7)); for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { livre(x + 0.105, 1.02 + i * 0.21, 1.2 + (j - 2.5) * 0.29, 0.012, 0.18, 0.26, j * 7 + i * 3 & 1 ? '#8f979c' : '#9aa2a7', { brilho: 0.4 }); livre(x + 0.113, 1.14 + i * 0.21, 1.2 + (j - 2.5) * 0.29, 0.006, 0.02, 0.15, '#16181a'); } }
    { const L = []; for (let i = 0; L.length < 4; i++) { const v = AVISOS[floor(a(20 + i) * AVISOS.length)]; if (!L.includes(v) || i > 30) L.push(v); } k.quadro(-W / 2 + 0.05, 1.72, 3.6, PI / 2, 1.5, 1.0, (c, w, h) => { c.fillStyle = '#7a5a36'; c.fillRect(0, 0, w, h); c.fillStyle = '#b58a56'; c.fillRect(w * 0.03, h * 0.045, w * 0.94, h * 0.91); L.forEach((v, i) => { c.save(); c.translate(w * (i & 1 ? 0.735 : 0.265), h * (i > 1 ? 0.74 : 0.275)); c.rotate((a(40 + i) - 0.5) * 0.09); const X = w * 0.42, Y = h * 0.4; c.fillStyle = ['#fbf8ee', '#f6e9a8', '#fbf8ee', '#dcebf5'][i]; c.fillRect(-X / 2, -Y / 2, X, Y); c.fillStyle = '#b32a1c'; c.beginPath(); c.arc(0, -Y * 0.42, h * 0.018, 0, 7); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1c1410'; c.font = `800 ${h * 0.085}px Arial, sans-serif`; c.fillText(v[0], 0, -Y * 0.2, X * 0.9); c.font = `600 ${h * 0.058}px Arial, sans-serif`; c.fillText(v[1], 0, Y * 0.08, X * 0.9); c.fillText(v[2], 0, Y * 0.29, X * 0.9); c.restore(); }); }, { px: 360 }); }
    { const p = peca(k, 2.45, 2.6, -PI / 2); p.cx(0, 0, 0, 1.5, 0.98, 0.5, '#6e4526', { tipo: 'madeira' }).cx(0, 0.98, 0, 1.62, 0.05, 0.62, '#3b2617', { tipo: 'madeira', brilho: 0.3 }).cx(-0.45, 1.03, 0.02, 0.34, 0.03, 0.24, '#f1ece0').cx(0.4, 1.03, 0, 0.3, 0.17, 0.13, '#22262a').cx(0.4, 1.07, 0.068, 0.12, 0.08, 0.005, '#8f979c', { brilho: 0.4 }).cx(0.52, 1.2, 0, 0.008, 0.26, 0.008, INOX).so(0, 0, 0, 1.5, 1.05, 0.55); const w = this.porteiro; k.pessoa({ x: 3.02, z: 2.55, yaw: -PI / 2, look: w[1], variante: floor(a(5) * 6), nome: w[0], texto: `Falar com ${w[2] ? 'a' : 'o'} ${w[0]}`, r: 2.3, olha: true, faz: e => this.conversa(e).catch(x => this.n.erro('predios', x)), quando: g => g.sky.hour > 5.8 && g.sky.hour < 22.6 }); }
    { const p = peca(k, -3.05, 5.2, PI / 2); p.cx(0, 0.4, 0, 1.6, 0.06, 0.42, '#7a5232', { tipo: 'madeira' }); for (const e of [-0.65, 0.65]) p.cx(e, 0, 0, 0.08, 0.4, 0.36, FERRO); p.so(0, 0, 0, 1.6, 0.45, 0.42); p.as(-0.38, 0.02, 0.46).as(0.38, 0.02, 0.46); } planta(k, 2.95, 5.9, 1.25); planta(k, -3.0, -1.05, 1.05, '#8a8276'); k.solido(2.95, 0, 5.9, 0.4, 0.8, 0.4); k.solido(-3.0, 0, -1.05, 0.4, 0.8, 0.4);
    k.texto(this.nome.toUpperCase(), 0.1, 2.56, ZP + 0.115, 0, 0.34, '#2a2620');
    for (const z of [0.6, 4.2]) { livre(0, TA - 0.07, z, 1.5, 0.06, 0.2, '#e8e8e2'); k.neon(0, TA - 0.09, z, 1.4, 0.025, 0.12, '#fff0d4', 3); }
    // Corredor: chão, tecto, paredes, janelas nas pontas, portas dos vizinhos
    k.caixa(LX, -0.2, (ZP + 1.1) / 2, 16.4, 0.2, 1.1 - ZP + 0.2, '#a79f8e', { tipo: 'mosaico' }); livre(LX, TC, (ZP + 1.1) / 2, 16.4, 0.14, 1.1 - ZP + 0.2, '#e6e2d6'); this.muro(k, LX - 8.1, LX - 3.1, ZP, 0.2, 0, TC, [[LX - 5.6, 0.94, 2.12]]); this.muro(k, LX - 0.5, LX + 8.1, ZP, 0.2, 0, TC, [[LX + EX, PV, AP], [LX + 5.4, 0.94, 2.12]]); this.muro(k, LX - 8.1, LX + 8.1, 1.2, 0.2, 0, TC, APS.slice(0, 4).map(p => [LX + p[0], 0.94, 2.12]));
    this.jan = []; for (const e of [-1, 1]) { const x = LX + e * 8.05; k.caixa(x, 0, -0.2, 0.1, TC, 3, cp); livre(x - e * 0.06, 0, -0.2, 0.02, 1.0, 2.7, cb, { tipo: 'azulejo' }); this.jan.push(k.quadro(x - e * 0.06, 1.66, -0.2, -e * PI / 2, 1.3, 1.1, () => {}, { brilho: 0.7, px: 220 })); for (const d of [-0.68, 0, 0.68]) livre(x - e * 0.075, 1.08, -0.2 + d, 0.05, 1.16, 0.045, '#e4dfd2'); for (const y of [1.08, 2.2]) livre(x - e * 0.075, y, -0.2, 0.06, 0.05, 1.4, '#e4dfd2'); }
    for (const x of [-5, 0, 5]) { livre(LX + x, TC - 0.05, -0.2, 0.36, 0.05, 0.36, '#e8e8e2'); k.neon(LX + x, TC - 0.075, -0.2, 0.28, 0.025, 0.28, '#ffe9c4', 3); }
    APS.forEach((p, j) => this.apart(k, s, p, j)); planta(k, LX - 7.5, 0.7, 1.1); k.solido(LX - 7.5, 0, 0.7, 0.4, 0.8, 0.4); { const p = peca(k, LX - 0.25, ZP + 0.18, 0); p.cx(0, 0.9, 0, 0.24, 0.62, 0.16, '#a5231c').cx(0, 1.0, 0.085, 0.16, 0.42, 0.01, '#e9e4d8'); }
    this.placa = k.quadro(LX + 0.1, 1.98, ZP + 0.115, 0, 0.62, 0.62, () => {}, { px: 128 });
    for (const X of [0, LX]) { this.escada(k, s, X); this.elevador(k, s, X, M); }
    // Luz: a do sítio onde se está
    const fo = (x, y, z, r, c, f) => k.foco(x, y, z, r, c, f), C = '#ffe6c0'; this.fo = [[fo(0, 2.6, 4.2, 7.5, C, 0.9), fo(0, 2.6, 0.6, 7, C, 0.9), fo(-1.8, 4.6, -4.6, 6, C, 0.7), fo(EX, 2.05, EZ, 3, '#eef4ff', 0.7)], [fo(LX - 5, 2.4, -0.2, 6.5, C, 0.85), fo(LX, 2.4, -0.2, 6.5, C, 0.85), fo(LX + 5, 2.4, -0.2, 6.5, C, 0.85), fo(LX - 1.8, 2.2, -4.6, 6, C, 0.7), fo(LX + EX, 2.05, EZ, 3, '#eef4ff', 0.7)]]; this.k0 = new Map(this.fo.flat().map(f => [f, f.k]));
  }
  malha(k, f, x, y, z, yaw = 0) { const b = new GB('aS', 4); f((x0, y0, z0, x1, y1, z1, c, t = 0, br = 0) => b.box(x0, y0, z0, x1, y1, z1, col(c), [t, br, 0, 0], true)); return k.malha(b.build(), this.g.M.sala, x, y, z, yaw); }
  // ---------- A porta de um apartamento: aro, folha que abre para dentro, nicho com a cor da casa, tapete e letra ----------
  apart(k, s, [x, z, lado], j) {
    const X = LX + x, livre = (dx, y, dz, w, h, d, c, o) => k.caixa(X + dx, y, z + dz * lado, w, h, d, c, { solido: false, ...o }), cor = PAU[(j + floor(this.sd * 9)) % 3]; for (const e of [-1, 1]) livre(e * 0.5, 0, 0.02, 0.08, 2.2, 0.26, '#d8d0c0'); livre(0, 2.12, 0.02, 1.08, 0.08, 0.26, '#d8d0c0'); k.solido(X, 0, z, 0.94, 2.12, 0.1);
    const fu = -1.25; livre(0, 0, fu, 1.7, 2.5, 0.08, '#c9b48e'); livre(0, 0, fu / 2, 1.7, 0.02, 1.25, '#8a7f70', { tipo: 'mosaico' }); for (const e of [-1, 1]) livre(e * 0.85, 0, fu / 2, 0.06, 2.5, 1.25, '#d9c8a4'); livre(0, 2.4, fu / 2, 1.7, 0.08, 1.25, '#e6dfcc'); livre(0.3, 1.2, fu + 0.05, 0.5, 0.4, 0.02, ['#2f7d84', '#c8391f', '#d9a441'][j % 3]);
    if (this.a(60 + j) < 0.75) livre(0, 0.004, 0.42, 0.72, 0.016, 0.42, ['#6b3a2a', '#3a4a3a', '#4a4038'][j % 3], { tipo: 'alcatifa' }); const m = this.malha(k, B => { B(0, 0.01, -0.025, 0.92, 2.11, 0.025, cor, 2); for (const f of [-1, 1]) { B(0.12, 1.15, f > 0 ? 0.025 : -0.034, 0.8, 1.95, f > 0 ? 0.034 : -0.025, shade(cor, 0.78), 2); B(0.12, 0.2, f > 0 ? 0.025 : -0.034, 0.8, 0.98, f > 0 ? 0.034 : -0.025, shade(cor, 0.78), 2); B(0.82, 1.02, f > 0 ? 0.025 : -0.075, 0.87, 1.09, f > 0 ? 0.075 : -0.025, '#c9b06a', 0, 0.7); } B(0.44, 1.52, -0.03, 0.48, 1.56, 0.03, '#1c1c1e', 0, 0.6); }, X - 0.46, 0, z); m.userData.sinal = lado < 0 ? -1 : 1; this.malhas.portas.push(m);
    this.sinais.push(k.quadro(X, 1.72, z + lado * 0.036, lado > 0 ? 0 : PI, 0.2, 0.13, () => {}, { px: 48 }));
  }
  // ---------- Escadas em U: um lanço à esquerda, patamar, outro à direita ----------
  lanco(k, s, x, z0, y0, z1, y1, w = 1.2) {
    const n = 9, dz = (z1 - z0) / n, dy = (y1 - y0) / n; for (let i = 0; i < n; i++) { const t = y0 + (i + 0.62) * dy, zc = z0 + (i + 0.5) * dz; k.caixa(x, t - 0.2, zc, w, 0.2, abs(dz) + 0.02, MARMORE, { solido: false, tipo: 'mosaico' }); k.caixa(x, t - 0.03, zc - Math.sign(dy) * Math.sign(dz) * abs(dz) * 0.46 * Math.sign(dz), w, 0.032, 0.035, '#5a554c', { solido: false }); }
    const L = hypot(z1 - z0, y1 - y0), th = -asin((y1 - y0) * Math.sign(z1 - z0) / L), my = (y0 + y1) / 2, mz = (z0 + z1) / 2, b = k.gb, m0 = b.m; b.m = new THREE.Matrix4().makeRotationX(th).setPosition(x, my, mz); b.box(-w / 2, -0.3, -L / 2, w / 2, -0.17, L / 2, col('#d3cdbf'), [0, 0, 0, 0], true); for (const e of [-1, 1]) { b.box(e * (w / 2 - 0.03) - 0.025, 0.86, -L / 2, e * (w / 2 - 0.03) + 0.025, 0.91, L / 2, col(e * (x > LX - 1.8 && x > 1 || abs(x) < 1.4 ? 1 : -1) > 0 ? PAU[0] : FERRO), [2, 0.3, 0, 0], true); } b.m = m0;
    const lado = x < (x > 20 ? LX : 0) - 1.8 ? 1 : -1; for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6; k.caixa(x + lado * (w / 2 - 0.03), y0 + (y1 - y0) * u, z0 + (z1 - z0) * u, 0.025, 0.88, 0.025, FERRO, { solido: false }); }
    const c = this.g.phys.world.createCollider(R.ColliderDesc.cuboid(w / 2 + 0.08, 0.1, L / 2 + 0.03).setTranslation(x, my - 0.1 * cos(th), mz - 0.1 * sin(th)).setRotation({ x: sin(th / 2), y: 0, z: 0, w: cos(th / 2) }).setCollisionGroups(FG.STATIC).setFriction(0.9), s.corpo); this.g.city.tags?.set(c.handle, 'pave');
  }
  escada(k, s, X) {
    const [cb, cp] = this.par, L = X - 2.5, D = X - 1.1, m = X - 1.8, baixo = X > 0, y0 = baixo ? -3.2 : 0, livre = (x, y, z, w, h, d, c, o) => k.caixa(x, y, z, w, h, d, c, { solido: false, ...o }), laje = (y, z0, z1, w = 2.6) => k.caixa(m, y - 0.2, (z0 + z1) / 2, w, 0.2, abs(z1 - z0), MARMORE, { tipo: 'mosaico' });
    this.lanco(k, s, L, -2.4, 0, -5.4, 1.5); laje(1.5, -5.4, -6.6); this.lanco(k, s, D, -5.4, 1.5, -2.4, 3); laje(3, -2.4, ZP + 0.1); if (baixo) { laje(0, -2.4, ZP); this.lanco(k, s, D, -5.4, -1.5, -2.4, 0); laje(-1.5, -5.4, -6.6); this.lanco(k, s, L, -5.4, -1.5, -2.4, -3); laje(-3, -2.4, ZP + 0.1); } else { k.caixa(D, 0, -2.5, 1.2, 2.55, 0.1, cp); livre(D, 0, -2.445, 0.86, 1.98, 0.03, '#6b6f72'); livre(D + 0.32, 0.95, -2.42, 0.04, 0.12, 0.04, '#c9b06a'); }
    // As paredes da caixa e, por cima e por baixo do vão, as dos outros andares
    for (const [x, w] of [[X - 3.2, 0.2], [X - 0.4, 0.2]]) { k.caixa(x, y0, -4.1, w, 5.6 - y0, 5.0, cp); } k.caixa(m, y0, -6.65, 3, 5.6 - y0, 0.1, cp); livre(m, 5.5, -4.1, 3, 0.1, 5, '#e6e2d6'); if (baixo) livre(m, -3.4, -4.1, 3, 0.2, 5, MARMORE);
    this.muro(k, X - 3.3, X - 0.3, ZP, 0.2, 0, 3, [[m, 2.4, 2.3]]); this.muro(k, X - 3.3, X - 0.3, ZP, 0.2, 3, 5.6, []); livre(m, 3, ZP - 0.105, 2.4, 2.3, 0.02, shade(cp, 0.8)); if (baixo) { this.muro(k, X - 3.3, X - 0.3, ZP, 0.2, -3.2, 0, []); livre(m, -3, ZP - 0.105, 2.4, 2.3, 0.02, shade(cp, 0.8)); }
    for (const y of baixo ? [-1.5, 1.5] : [1.5]) { livre(m, y + 2.1, -6.58, 0.34, 0.14, 0.06, '#e8e8e2'); k.neon(m, y + 2.12, -6.545, 0.28, 0.09, 0.02, '#ffe9c4', 2.6); }
    if (baixo) { /* porta de ferro que dá para o terraço: só existe no último andar */ const p = this.malha(k, B => { B(-0.62, 0, -0.03, 0.62, 2.3, 0.03, '#5c666b', 0, 0.35); for (const y of [0.35, 1.15, 1.95]) B(-0.6, y, 0.03, 0.6, y + 0.05, 0.05, '#454d52'); B(-0.5, 1.0, 0.03, -0.42, 1.12, 0.1, '#c9b06a', 0, 0.7); }, D, 1.5, -5.32); p.visible = false; this.ferro = p; this.ferroC = s.colisor(D, 1.5 + 1.15, -5.3, 0.62, 1.15, 0.06); this.ferroC.setEnabled(false); }
  }
  // ---------- Elevador ----------
  elevador(k, s, X, M) {
    const [, cp] = this.par, i = X ? 1 : 0, livre = (x, y, z, w, h, d, c, o) => k.caixa(X + x, y, z, w, h, d, c, { solido: false, ...o }); if (!i) this.muro(k, -0.5, W / 2, ZP, 0.2, 0, H, [[EX, PV, AP]]);
    k.caixa(X + EX, -0.1, EZ, 1.8, 0.1, 1.9, '#4a4f53', { tipo: 'mosaico' }); k.caixa(X + EX, 2.28, EZ, 1.8, 0.08, 1.9, '#dfe3e5', { solido: false }); for (const e of [-1, 1]) { k.caixa(X + EX + e * 0.9, 0, EZ, 0.08, 2.3, 1.9, INOX, { brilho: 0.45 }); livre(EX + e * 0.84, 0.92, EZ, 0.04, 0.05, 1.5, '#d8dde0', { brilho: 0.8 }); } k.caixa(X + EX, 0, EZ - 0.93, 1.8, 2.3, 0.08, INOX, { brilho: 0.45 }); livre(EX, 1.05, EZ - 0.885, 1.5, 1.0, 0.01, '#7f9299', { brilho: 1 }); livre(EX, 2.24, EZ, 1.0, 0.04, 1.0, '#e8e8e2'); k.neon(X + EX, 2.225, EZ, 0.9, 0.02, 0.9, '#eef4ff', 2.4);
    for (const e of [-1, 1]) livre(EX + e * (PV / 2 + 0.05), 0, ZP + 0.02, 0.1, AP + 0.1, 0.26, '#8f979c', { brilho: 0.4 }); livre(EX, AP, ZP + 0.02, PV + 0.2, 0.1, 0.26, '#8f979c', { brilho: 0.4 }); livre(EX + 0.86, 1.02, ZP + 0.11, 0.13, 0.26, 0.03, '#c9ced2', { brilho: 0.5 }); k.neon(X + EX + 0.86, 1.13, ZP + 0.128, 0.045, 0.045, 0.01, '#ffb54a', 2.4); livre(EX + 0.83, 0.95, EZ + 0.62, 0.02, 0.62, 0.22, '#d8dde0', { brilho: 0.5 });
    for (let j = 0; j < 8; j++) k.neon(X + EX + 0.815, 1.02 + (j >> 1) * 0.13, EZ + 0.57 + (j & 1) * 0.1, 0.008, 0.05, 0.05, '#ffd9a0', 1.3);
    (this.conta ||= [])[i] = [k.quadro(X + EX, AP + 0.27, ZP + 0.112, 0, 0.34, 0.2, () => {}, { brilho: 1, px: 64 }), k.quadro(X + EX, 2.13, EZ + 0.86, PI, 0.28, 0.16, () => {}, { brilho: 1, px: 64 })];
    for (const e of [-1, 1]) { const m = this.malha(k, B => { B(-PV / 4, 0.01, -0.02, PV / 4, AP, 0.02, '#b7bec3', 0, 0.55); B(-PV / 4 + 0.04, 0.05, 0.02, PV / 4 - 0.04, AP - 0.06, 0.026, '#a3abb0', 0, 0.55); B(-e * PV / 4 - 0.012, 0.01, -0.026, -e * PV / 4 + 0.012, AP, 0.026, '#5a6166'); }, X + EX + e * PV / 4, 0, ZP - 0.02); m.userData.e = e; M.folhas[i].push(m); } (this.tranca ||= [])[i] = s.colisor(X + EX, AP / 2, ZP, PV / 2, AP / 2, 0.06);
    if (this.avaria) k.quadro(X + EX - 0.05, 1.45, ZP + 0.03, 0, 0.42, 0.3, (c, w, h) => { c.fillStyle = '#fbf8ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#b32a1c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${h * 0.27}px Arial, sans-serif`; c.fillText('AVARIADO', w / 2, h * 0.36, w * 0.9); c.fillStyle = '#1c1410'; c.font = `600 ${h * 0.17}px Arial, sans-serif`; c.fillText('Usem as escadas', w / 2, h * 0.7, w * 0.9); }, { px: 160 });
  }
  numero(t) { if (t === this.mostra_) return; this.mostra_ = t; for (const P of this.conta) for (const q of P) q.pinta((c, w, h) => { c.fillStyle = '#0c0d0e'; c.fillRect(0, 0, w, h); c.fillStyle = this.escuro || this.avaria ? '#2a1a12' : '#ff8a2a'; c.font = `800 ${h * 0.8}px "Saira Condensed", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(this.avaria ? '–' : t, w / 2, h * 0.54); }); }
  // Os números do andar onde se está
  letras() {
    const A = this.andar; this.sinais.forEach((q, j) => q.pinta((c, w, h) => { c.fillStyle = '#23272a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9b06a'; c.lineWidth = 2; c.strokeRect(2, 2, w - 4, h - 4); c.fillStyle = '#f0dca0'; c.font = `800 ${h * 0.66}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${A}${LETRAS[j]}`, w / 2, h * 0.55); }));
    this.placa.pinta((c, w, h) => { c.fillStyle = this.par[0]; c.beginPath(); c.arc(w / 2, h / 2, w * 0.47, 0, 7); c.fill(); c.fillStyle = '#f7f1e3'; c.font = `800 ${h * 0.5}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${A}.º`, w / 2, h * 0.53); }); const t = this.temTerraco && A === this.q.andares; this.ferro.visible = A === this.q.andares; this.ferroC.setEnabled(A === this.q.andares); this.topo = t; this.ferias = null;
  }
  claro() { const h = this.g.sky.hour, r = this.g.sky.rain; this.hp = h; const t = this.q.hall ? 'kilamba' : 'bairro'; this.jan.forEach((j, i) => j.pinta((c, w, H2) => vista(c, w, H2, { tipo: t, hora: h, chuva: r, sem: 11 + i * 7 + this.q.i }))); this.rua.pinta((c, w, H2) => { vista(c, w, H2, { tipo: t, hora: h, chuva: r, sem: 5 + this.q.i }); c.fillStyle = 'rgba(20,34,40,.35)'; c.fillRect(0, 0, w, H2); }); }
  luz() { const e = !!this.n.m.apagao?.em?.(this.q.x, this.q.z), z = this.zona; if (e === this.escuro && z === this.luzZ) return; this.escuro = e; this.luzZ = z; const s = this.s; for (const [f, k] of this.k0) f.k = e ? k * 0.06 : k; s.focos = [...this.fo[z], ...this.fo[1 - z]]; if (s.neon) s.neon.visible = !e; this.mostra_ = null; this.numero(N7(this.lift)); s.luzes(); }
  get zona() { return this.g.player.pos.x - this.s.O.x > LX / 2 ? 1 : 0; }

  // ---------- Entrar, sair, ir e voltar ----------
  async entra() { const g = this.g; this.n.salas.set(this.s.id, this.s); g.audio.porta?.('chapa', this.q.x, this.q.y + 1, this.q.z); if (!await this.s.entra()) return false; this.rua0 = { ...this.s.fora }; return true; }
  chegou() { this.lift = this.lift ?? 0; this.letras(); this.claro(); this.escuro = undefined; this.luz(); this.numero(N7(this.lift)); }
  // Deixa a sala às escuras, sem a deitar abaixo: vai-se para dentro de um apartamento ou para o terraço
  async deixa() { const g = this.g, n = this.n; if (g.cut || n.dentro !== this.s) return false; this.vai = true; g.cut = true; g.fade(1); await pausa(200); await g.escuro(); if (g.dying) { g.cut = false; this.vai = false; return false; } await this.s.sai({ ja: true }); g.cut = false; return true; }
  async regressa(em) { const s = this.s; const ok = await s.entra({ calado: true, em }); if (ok) Object.assign(s.fora, this.rua0); this.vai = false; return ok; }
  // Do apartamento para o corredor, em frente à porta
  async volta(q) { this.g.cut = false; return this.regressa([q.x - this.s.O.x + q.nx * 0.95, q.z - this.s.O.z + q.nz * 0.95, atan2(q.nx, q.nz)]); }
  fecha() { this.fim = true; this.tiraTecto(); const s = this.s, n = this.n; if (n.dentro === s) s.sai({ ja: true }); s.desmonta(); n.salas.delete(s.id); for (const i of this.ap || []) if (this.casaAberta !== i) this.C.ap.delete(i); }
  // Chamado pelo módulo em cada passo, dentro ou fora
  anda(dt) {
    const g = this.g, n = this.n, d = n.dentro; if (this.tecto) this.noTerraco(dt); if (d === this.s || g.cut || this.tecto || d && d.def.volta) { this.orfa = 0; return; } /* já não está em lado nenhum daqui: foi-se embora, desmaiou ou foi preso */ if ((this.orfa = (this.orfa || 0) + dt) > (this.vai ? 3 : 0.3)) this.fecha();
  }
  dentro(dt) {
    const g = this.g, n = this.n, J = g.player, s = this.s, P = J.pos; this.t = (this.t || 0) - dt; if (this.t <= 0) { this.t = 1.5; if (abs(g.sky.hour - this.hp) > 0.4) this.claro(); } this.luz();
    for (const i of [0, 1]) if (this.f[i] !== this.alvo[i]) { this.f[i] = clamp(this.f[i] + Math.sign(this.alvo[i] - this.f[i]) * dt / PORTA, 0, 1); if (abs(this.f[i] - this.alvo[i]) < 1e-3) this.f[i] = this.alvo[i]; const k = smooth(0, 1, this.f[i]); for (const m of this.malhas.folhas[i]) m.position.x = (i ? LX : 0) + EX + m.userData.e * (PV / 4 + k * PV / 2 * 0.98); this.tranca[i].setEnabled(this.f[i] < 0.75); }
    const x = P.x - s.O.x, y = P.y - ALTO, z = P.z - s.O.z, Z = this.zona; this.patamar(x, y, z, Z); if (g.cut || n.act || n.falando) { this.sumo = 0; return; } this.aoElevador(x, y, z, Z, dt); if (Z && !g.police.level) this.asPortas(x - LX, y, z);
    if (this.topo && Z && y > 0.95 && y < 2 && z < -4.7 && n.accao('predio:terraco', 'Abrir a porta do terraço', { d: 0.5 })) this.sobeTerraco().catch(e => n.erro('predios', e));
  }
  // ---------- As escadas: no patamar do meio passa-se para o andar de cima (ou de baixo), que é igual ----------
  patamar(x, y, z, Z) {
    if (z > -5.5 || this.g.cut) return; const D = (Z ? LX : 0) - 1.8, J = this.g.player; if (y > 1.2) { /* vem-se de baixo: só conta quando já se passou para o lado do segundo lanço */ if (x < D + 0.12 || this.andar >= this.q.andares) return; this.muda(this.andar + 1); this.salta(Z ? 0 : LX, -3); } else if (y < -1.2) { if (x > D - 0.12) return; const a = this.andar - 1; this.muda(a); this.salta(a ? 0 : -LX, 3); }
  }
  muda(a) { this.andar = a; if (a) this.letras(); }
  salta(dx, dy) { const J = this.g.player, C = J.cam, v = J.vel.clone(), p = J.pos, vy = J.vy, t = C.t; p.x += dx; p.y += dy; J.capsula?.(); J.vel.copy(v); J.vy = vy; if (t) { t.x += dx; t.y += dy; } if (this.V) this.V.X += dx; this.luz(); }

  // ---------- O elevador ----------
  aoElevador(x, y, z, Z, dt) {
    const n = this.n, g = this.g, X = Z ? LX : 0, dx = abs(x - X - EX); if (abs(y) > 0.6 || dx > 1.1) { this.sumo = 0; return this.fechaSo(dt, Z); } const naCab = z < ZP - 0.25 && dx < 0.8; if (naCab) { this.sumo = 0; if (!this.quer) { this.quer = true; this.escolhe().catch(e => n.erro('predios', e)); } else if (n.accao('predio:andar', 'Escolher o andar', { d: 0.3 })) this.escolhe().catch(e => n.erro('predios', e)); return; } this.quer = false;
    if (z > ZP + 1.7) return this.fechaSo(dt, Z); if (this.avaria) { if (n.accao('predio:lift', 'Elevador avariado', { d: 0.5 })) { gesto(g, 'mexe', { seg: 0.8, alvo: V(this.s.O.x + X + EX + 0.86, ALTO + 1.15, this.s.O.z + ZP + 0.1) }); g.hud.toast('Avariado desde o ano passado. As escadas são ao lado'); } return; }
    if (this.escuro) { if (n.accao('predio:lift', 'Elevador sem luz', { d: 0.5 })) g.hud.toast('Não há luz. Vai pelas escadas'); return; } if (!this.chama && !this.alvo[Z] && n.accao('predio:lift', 'Chamar o elevador', { d: 0.5 })) this.chamaElevador(Z).catch(e => n.erro('predios', e));
  }
  fechaSo(dt, Z) { if (!this.alvo[Z] || this.chama) return; if ((this.sumo = (this.sumo || 0) + dt) > 2.2) { this.sumo = 0; this.alvo[Z] = 0; this.som('fecha', Z); } }
  som(k, Z) { const g = this.g, s = this.s, X = s.O.x + (Z ? LX : 0) + EX, Y = ALTO + 1.2, z = s.O.z + ZP; if (k === 'toque') g.audio.toca?.('o_toque', { v: 0.32, r: 1.5, x: X, y: Y + 1, z, raio: 12 }); else if (k === 'anda') g.audio.toca?.('l_maquina', { v: 0.16, r: 0.62, x: X, y: Y, z, raio: 14, f: 500 }); else g.audio.toca?.('o_metal', { v: 0.16, r: k === 'abre' ? 0.7 : 0.6, x: X, y: Y, z, raio: 12, f: 900 }); }
  async chamaElevador(Z) {
    const g = this.g, n = this.n, s = this.s, aqui = this.andar; this.chama = true; gesto(g, 'mexe', { seg: 0.8, alvo: V(s.O.x + (Z ? LX : 0) + EX + 0.86, ALTO + 1.15, s.O.z + ZP + 0.1) }); g.audio.ui?.(0); try { await n.espera(0.35); await this.conduz(aqui, 0.42); if (n.dentro !== s) return; this.som('toque', Z); await n.espera(0.25); this.som('abre', Z); this.alvo[Z] = 1; } finally { this.chama = false; }
  }
  // Conta os andares no mostrador até lá chegar
  async conduz(para, seg = ANDA) { const n = this.n; while (this.lift !== para && n.dentro === this.s) { await n.espera(seg); this.lift += Math.sign(para - this.lift); this.numero(N7(this.lift)); } }
  async escolhe() {
    const n = this.n, q = this.q; let para = null; const V2 = n.m.portas?.V, L = []; for (let a = 0; a <= q.andares; a++) L.push({ nome: a ? `${a}.º andar` : 'Rés-do-chão', desc: a ? (a === q.andares && this.temTerraco ? 'Daqui sobe-se ao terraço' : '') : 'Saída para a rua', valor: a === this.andar ? 'Estás aqui' : '', ok: a !== this.andar, faz: () => { para = a; } }); const h = n.menu({ titulo: 'Elevador', sub: this.nome, classe: 'lado', itens: L }); await h.espera; if (para === null || n.dentro !== this.s) return; await this.viaja(para);
  }
  // A viagem: carrega-se no botão, as portas fecham, o mostrador conta, e abrem noutro andar
  async viaja(para) {
    const g = this.g, n = this.n, J = g.player, s = this.s; let Z = this.zona, fim = false; if (!n.comeca('elevador', () => { fim = true; })) return; const G = new Guia(g).liga(), O = this.V = { X: s.O.x + (Z ? LX : 0) + EX, t: 0 }, ate = async (f, m) => { const t = g.time + m; while (!f() && !fim && n.dentro === s && g.time < t) await n.espera(0.03); };
    const cam = (c, dt) => { if (g.paused) return; g.input.look?.(); O.t += dt; const k = smooth(0, 0.6, O.t), zz = s.O.z + EZ; c.position.set(O.X - 0.66, ALTO + 2.05 + sin(g.time * 23) * 0.0016 * (O.anda || 0), zz + 0.72); c.lookAt(O.X + 0.22, ALTO + 1.12, zz - 0.28); c.fov = 74 - k * 4; c.updateProjectionMatrix(); };
    try {
      G.vai(O.X + 0.12, s.O.z + EZ - 0.05, 0.9, 1.5); await ate(() => G.la, 2); if (fim) return; if (!n.vista) n.vista = cam; O.cam = true; await n.espera(0.15); gesto(g, 'mexe', { seg: 0.9, alvo: V(O.X + 0.8, ALTO + 1.2, s.O.z + EZ + 0.6) }); await n.espera(0.5); g.audio.ui?.(0); this.alvo[Z] = 0; this.som('fecha', Z); await ate(() => this.f[Z] === 0, 2); if (fim || n.dentro !== s) return; O.anda = 1; this.som('anda', Z); G.yaw = 0;
      const de = this.andar, N = abs(para - de), nz = para ? 1 : 0; await n.espera(0.35); if (nz !== Z) { const d = (nz ? LX : -LX); G.x = undefined; this.muda(para); this.salta(d, 0); G.y0 = J.pos.y; Z = nz; } else { this.muda(para); } let t = 0; while (this.lift !== para && !fim && n.dentro === s) { await n.espera(N > 6 ? 0.45 : ANDA); this.lift += Math.sign(para - this.lift); this.numero(N7(this.lift)); if (++t % 5 === 0) this.som('anda', Z); } if (fim || n.dentro !== s) return;
      O.anda = 0; await n.espera(0.25); this.som('toque', Z); await n.espera(0.2); this.alvo[Z] = 1; this.som('abre', Z); await ate(() => this.f[Z] > 0.85, 2); if (fim) return; if (n.vista === cam) n.vista = null; J.cam.yaw = 0; J.cam.pitch = 0.12; J.cam.t = null; G.vai(O.X, s.O.z + ZP + 1.0, 0, 1.9); await ate(() => G.la, 2.6); this.quer = false; this.sumo = 0;
    } finally { if (n.vista === cam) n.vista = null; this.V = null; G.larga(); if (this.lift !== this.andar) { this.lift = this.andar; this.numero(N7(this.lift)); } if (n.act?.nome === 'elevador') n.acaba('fim'); }
  }

  // ---------- Os vizinhos de cada andar ----------
  get C() { return this.n.m.portas.C; }
  casa(a, j) {
    const q = this.q, i = 1e5 + q.i * 128 + a * 6 + j, C = this.C; if (!C.ap.has(i)) { const sd = acaso(q.sd * 811 + a * 6.13, j * 3.31 + a); C.ap.set(i, { sd, x: q.x - q.nx * 3 + (j - 2.5) * 1.02, z: q.z - q.nz * 3 + a * 2.04, y: q.y, a: 7, b: 7.4, pisos: 1, st: 1, cor: [0.8, 0.75, 0.6], kind: q.kind === 'kilamba' || q.kind === 'front' ? 'vianavila' : q.kind, bairro: q.bairro, n: 0, de: 0, ent: { x: q.x, y: q.y, z: q.z, nx: q.nx, nz: q.nz, k: -1, d: 0, casa: i, cor: 0 }, onde: `${a}.º ${LETRAS[j]}` }); (this.ap ||= []).push(i); } return i;
  }
  porta(j) { const [x, z, lado] = APS[j], s = this.s, m = this.malhas.portas[j], sg = m.userData.sinal, i = this.casa(this.andar, j), o = this.pt ||= {}, c = o[i]; return c && c.m === m ? c : (o[i] = { k: `ap${i}`, m, d: 0, x: s.O.x + LX + x, y: ALTO, z: s.O.z + z + lado * 0.1, nx: 0, nz: lado, casa: i, cor: (j + floor(this.sd * 9)) % 3 ? 0 : 0, sala: s, predio: this, folha1: v => { m.rotation.y = sg * v * 1.45; } }); }
  asPortas(x, y, z) {
    const n = this.n, J = this.g.player, M = n.m.portas; if (abs(y) > 0.5 || J.speed > 5.2 || !n.livre()) return; for (let j = 0; j < 6; j++) { const [px, pz, l] = APS[j], d = (z - pz) * l; if (d < 0 || d > 1.75 || abs(x - px) > 0.85 || cos(J.yaw) * -l < 0.2) continue; const q = this.porta(j); q.d = d; M.V.aviso(q); return; }
  }
  // ---------- O porteiro ----------
  async conversa(e) {
    const n = this.n, q = this.q, quem = this.porteiro[0], V2 = n.m.portas?.V; if (n.falando) return; const a = 1 + floor(Math.random() * q.andares), j = floor(Math.random() * 6), F = V2?.familia(this.casa(a, j)), p = F?.P[0], h = this.g.sky.hour;
    const r = await n.conversa(quem, h < 12 ? 'Bom dia! Aqui entra quem vem por bem.' : h < 18.5 ? 'Boa tarde. Procuras alguém?' : 'Boa noite. Fala baixo, que há quem durma.', [{ t: 'Quem mora aqui?', v: 1 }, { t: this.avaria ? 'E o elevador?' : 'O elevador anda bem?', v: 2 }, { t: 'Posso ir ao terraço?', v: 3 }, { t: 'Até já', v: 0 }], { corpo: e }); if (!r) return;
    const T = r === 1 ? (p ? [`No ${a}.º ${LETRAS[j]} mora ${trato(p)}. ${F.P.length > 1 ? 'É família grande.' : 'Vive só.'}`, 'Toca, que abrem. Aqui toda a gente se conhece.'] : ['São muitos. Toca, que abrem.']) : r === 2 ? (this.avaria ? ['A peça vem de fora. Está quase.', 'Diziam isso já no ano passado.'] : ['Hoje anda. Amanhã, logo se vê.', 'Se faltar a luz, são as escadas.']) : this.temTerraco ? [`Sobe até ao ${q.andares}.º e segue pelas escadas.`, 'Cuidado com a roupa estendida!'] : ['Este prédio não tem. Só telhado.', 'Vê a rua da janela do corredor.']; await n.conversa(quem, T, null, { corpo: e });
  }

  // ---------- O terraço ----------
  // Onde cabe a casinha das escadas: longe dos depósitos e da casa das máquinas, com espaço à frente
  casinha() {
    const q = this.q, [x0, z0, x1, z1] = q.b, w = x1 - x0, d = z1 - z0, h = q.topo - q.y, cx = [x0 + w * 0.35, z0 + d * 0.35, x0 + w * 0.65, z0 + d * 0.65], cheia = h > 14; let b = null, m = -1; for (let x = x0 + 1.8; x <= x1 - 1.8; x += 0.7) for (let z = z0 + 1.8; z <= z1 - 1.8; z += 0.7) { let f = min(x - x0, x1 - x, z - z0, z1 - z) > 1.75 ? 3 : 0; if (cheia) f = min(f, max(cx[0] - x, x - cx[2], cz(z)) - 1.3); for (const t of q.tralha) f = min(f, hypot(t[0] - x, t[1] - z) - 2.3); const D = hypot(x - q.x, z - q.z); f += D > 3 && D < 9 ? 0.5 : 0; if (f > m) { m = f; b = [x, z]; } } function cz(z) { return max(cx[1] - z, z - cx[3]); }
    if (!b) return null; let dir = null, M = -1; for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let l = 6; for (let t = 1.3; t < 6; t += 0.3) { const x = b[0] + nx * t, z = b[1] + nz * t; if (x < x0 + 0.7 || x > x1 - 0.7 || z < z0 + 0.7 || z > z1 - 0.7 || (cheia && x > cx[0] - 0.4 && x < cx[2] + 0.4 && z > cx[1] - 0.4 && z < cx[3] + 0.4) || q.tralha.some(p => hypot(p[0] - x, p[1] - z) < 1.4)) { l = t; break; } } if (nx * q.nx + nz * q.nz > 0.5) l += 0.6; if (l > M) { M = l; dir = [nx, nz]; } } return { x: b[0], z: b[1], nx: dir[0], nz: dir[1], cx: cheia ? cx : null };
  }
  async sobeTerraco() {
    const g = this.g, n = this.n, J = g.player, K = this.casinha(), y = this.q.topo; if (!K) return; gesto(g, 'mexe', { seg: 0.7, alvo: J.pos.clone().add(V(0.3, 1.1, 0.5)) }); g.audio.porta?.('chapa', J.pos.x, J.pos.y + 1, J.pos.z); if (!await this.deixa()) return; this.poeTecto(K, y); await pausa(60); const yaw = atan2(K.nx, K.nz); J.place(K.x + K.nx * 1.85, y + 0.06, K.z + K.nz * 1.85, yaw); J.cam.pitch = 0.12; J.cam.t = null; g.focus.copy(J.pos); g.sky.envT = 9; this.vai = false; g.fade(0); g.hud.zona(this.nome, 'Terraço'); g.stats.terracos = (g.stats.terracos || 0) + 1;
  }
  poeTecto(K, y) {
    const g = this.g, q = this.q, [x0, z0, x1, z1] = q.b, b = new GB(), yaw = atan2(K.nx, K.nz), W0 = g.phys.world, corpo = W0.createRigidBody(R.RigidBodyDesc.fixed()), solido = (x, yy, z, hx, hy, hz, a = 0) => { const c = W0.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, yy, z).setRotation({ x: 0, y: sin(a / 2), z: 0, w: cos(a / 2) }).setCollisionGroups(FG.STATIC), corpo); g.city.tags?.set(c.handle, 'pave'); };
    const B = (a0, y0, b0, a1, y1, b1, c) => b.box(a0, y0, b0, a1, y1, b1, col(c), null, true), cp = this.par[1], M4 = new THREE.Matrix4().makeRotationY(yaw).setPosition(K.x, y, K.z); b.m = M4; B(-1.15, 0, -1.15, 1.15, 2.5, 1.15, cp); B(-1.3, 2.5, -1.3, 1.3, 2.62, 1.5, '#b9b2a2'); B(-0.56, 0, 1.15, 0.56, 2.16, 1.19, '#d8d0c0'); B(-0.48, 0.03, 1.19, 0.48, 2.08, 1.22, '#5c666b'); for (const v of [0.35, 1.05, 1.75]) B(-0.46, v, 1.22, 0.46, v + 0.05, 1.235, '#454d52'); B(0.34, 1.0, 1.22, 0.42, 1.1, 1.29, '#c9b06a'); b.m = null; solido(K.x, y + 1.25, K.z, 1.15, 1.25, 1.15, yaw);
    // Uma mesa com duas cadeiras de plástico, roupa a secar e, ao canto, bidões e uma parabólica: onde houver espaço
    const cabe = (x, z, r) => x > x0 + 0.6 + r && x < x1 - 0.6 - r && z > z0 + 0.6 + r && z < z1 - 0.6 - r && hypot(x - K.x, z - K.z) > r + 1.5 && hypot(x - K.x - K.nx * 2, z - K.z - K.nz * 2) > r + 1.1 && !(K.cx && x > K.cx[0] - r && x < K.cx[2] + r && z > K.cx[1] - r && z < K.cx[3] + r) && !q.tralha.some(p => hypot(p[0] - x, p[1] - z) < r + 1.05), acha = (r, s0) => { for (let i = 0; i < 40; i++) { const x = x0 + (x1 - x0) * acaso(s0 + i, q.sd * 31), z = z0 + (z1 - z0) * acaso(s0 + i * 2.3, q.sd * 57); if (cabe(x, z, r) && !L.some(p => hypot(p[0] - x, p[1] - z) < r + p[2])) { L.push([x, z, r]); return [x, z]; } } return null; }, L = [];
    let p = acha(1.2, 3); if (p) { b.m = new THREE.Matrix4().makeTranslation(0, y, 0); mesa(b, p[0], p[1], 0.8, 0.8, 0.7); cadeira(b, p[0] - 0.75, p[1], PI / 2); cadeira(b, p[0] + 0.75, p[1] + 0.1, -PI / 2, '#b32a1c'); b.m = null; solido(p[0], y + 0.35, p[1], 0.4, 0.35, 0.4); }
    p = acha(1.7, 11); if (p) { const c = ['#e9e4d8', '#2f7d84', '#c8391f', '#d9a441', '#f1ece0', '#31456b']; for (const e of [-1, 1]) B(p[0] + e * 1.6 - 0.03, y, p[1] - 0.03, p[0] + e * 1.6 + 0.03, y + 1.9, p[1] + 0.03, '#6b6f72'); B(p[0] - 1.6, y + 1.8, p[1] - 0.006, p[0] + 1.6, y + 1.812, p[1] + 0.006, '#e9e4d8'); for (let i = 0; i < 5; i++) { const x = p[0] - 1.3 + i * 0.6, h = 0.5 + acaso(i, q.sd * 9) * 0.45; B(x - 0.21, y + 1.8 - h, p[1] - 0.012, x + 0.21, y + 1.8, p[1] + 0.012, c[floor(acaso(i * 2, q.sd * 77) * 6)]); } }
    p = acha(0.7, 23); if (p) { for (const [a, c, k] of [[-0.3, '#1b4f9c', '#163f7c'], [0.3, '#b32a1c', '#8f2016']]) { b.lathe(p[0] + a, p[1], [[0.001, y], [0.27, y], [0.28, y + 0.42], [0.27, y + 0.86], [0.24, y + 0.88], [0.001, y + 0.88]], 14, col(c)); } solido(p[0], y + 0.44, p[1], 0.55, 0.44, 0.27); }
    // O muro à volta e o que já lá está passam a contar
    for (const [a, c, e, f] of [[(x0 + x1) / 2, z0 + 0.1, (x1 - x0) / 2, 0.14], [(x0 + x1) / 2, z1 - 0.1, (x1 - x0) / 2, 0.14], [x0 + 0.1, (z0 + z1) / 2, 0.14, (z1 - z0) / 2], [x1 - 0.1, (z0 + z1) / 2, 0.14, (z1 - z0) / 2]]) solido(a, y + 0.5, c, e, 0.5, f); if (K.cx) solido((K.cx[0] + K.cx[2]) / 2, y + 1.5, (K.cx[1] + K.cx[3]) / 2, (K.cx[2] - K.cx[0]) / 2, 1.5, (K.cx[3] - K.cx[1]) / 2); for (const t of q.tralha) solido(t[0], y + 0.9, t[1], 0.85, 0.9, 0.85);
    const m = new THREE.Mesh(b.build(), g.M.prop); m.castShadow = m.receiveShadow = true; g.scene.add(m); this.tecto = { K, y, m, corpo, t: 0 };
  }
  tiraTecto() { const T = this.tecto; if (!T) return; this.tecto = null; this.g.scene.remove(T.m); T.m.geometry.dispose(); this.g.phys.world.removeRigidBody(T.corpo); }
  noTerraco(dt) {
    const g = this.g, n = this.n, T = this.tecto, J = g.player, K = T.K; if (g.cut || this.vai) return; const dx = J.pos.x - K.x, dz = J.pos.z - K.z, d = hypot(dx, dz), [x0, z0, x1, z1] = this.q.b; if (J.car || J.pos.y < T.y - 2.5 || J.pos.x < x0 - 3 || J.pos.x > x1 + 3 || J.pos.z < z0 - 3 || J.pos.z > z1 + 3) { if ((T.t += dt) > 0.5) this.fecha(); return; } T.t = 0;
    const f = dx * K.nx + dz * K.nz, u = abs(dx * K.nz - dz * K.nx); if (f > 1 && f < 2.6 && u < 0.9 && abs(J.pos.y - T.y) < 1 && n.livre({ sala: false }) && n.accao('predio:desce', 'Voltar para o prédio', { d: 0.4 })) this.desceTerraco().catch(e => n.erro('predios', e));
  }
  async desceTerraco() { const g = this.g, J = g.player; g.audio.porta?.('chapa', J.pos.x, J.pos.y + 1, J.pos.z); this.vai = true; this.andar = this.q.andares; const ok = await this.regressa([LX - 1.6, -6.0, -PI / 2]); if (ok) { J.place(J.pos.x, ALTO + 1.56, J.pos.z, -PI / 2); J.cam.t = null; this.tiraTecto(); } else if (this.n.dentro !== this.s) this.vai = false; }
}
