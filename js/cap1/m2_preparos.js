// Capítulo 1, missão 2: «Os preparos». O Dedé dá a chave da carrinha e vai ao lado; o Kota Fardo, no porto, tem a encomenda em cima de um
// caixote; na oficina do Tio Beto escolhe-se o carro da fuga, trocam-se as rodas, enche-se o depósito, passa-se o saco e faz-se o plano à mesa.
// Nada se salta: cada coisa pega-se, leva-se e pousa-se à vista. Tudo inventado (armas, carros, banco), sem instruções a sério, e ninguém se magoa.
import * as THREE from 'three';
import { R, G as FG } from '../physics.js';
import { GB, col, shade } from '../geo.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { OSSOS as I } from '../people.js';
import { rodaPerto } from '../carros/rodas.js';
import { monta as arma } from '../armas/modelos.js';
import { Vehicle } from '../vehicle.js';
import { berma } from './linha.js';
import { Fita, Planos, Sono, V, guiado, pede, sossego, vaiPara } from './cenas.js';
import { lerp, smooth } from '../util.js';
const { sin, cos, atan2, hypot, PI, min, max, abs, floor } = Math, LESTE = PI / 2, OESTE = -PI / 2, SUL = 0;
const DED = 'Dedé', KOT = 'Kota Fardo', BET = 'Tio Beto', AZUL = '#2b78bd';
const A = V(), B = V(), C = V(), P = V(), D = V(), F = V(), E = V(), O = V(), W = V(), X = V(), Y = V(), Z = V(), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), M4 = new THREE.Matrix4(), EU = new THREE.Euler(0, 0, 0, 'YXZ');
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); E.set(cos(y), 0, -sin(y)); };

// ---------- As coisas ----------
const PRETO = col('#1b1e22'), FERRO = col('#8b9196'), PAU = '#8d7048';
// Saco de viagem: aberto em cima do caixote, e fechado, já com as pegas para cima
export const SACO_A = g => { const c = '#27405a', d = shade(c, 0.45); g.m = new THREE.Matrix4().makeScale(1, 1, 0.58); g.lathe(0, 0, [[0.001, 0], [0.235, 0], [0.268, 0.03], [0.285, 0.1], [0.278, 0.17], [0.262, 0.205]], 22, col(c)); g.lathe(0, 0, [[0.262, 0.205], [0.25, 0.19], [0.262, 0.1], [0.23, 0.02], [0.001, 0.016]], 22, d); g.m = null; for (const s of [-1, 1]) { g.tube([[-0.2, 0.2, s * 0.108], [-0.1, 0.222, s * 0.15], [0.1, 0.222, s * 0.15], [0.2, 0.2, s * 0.108]], 0.009, 6, col('#c9b37a')); g.tube([[-0.14, 0.12, s * 0.163], [-0.12, 0.05, s * 0.21], [0.12, 0.05, s * 0.21], [0.14, 0.12, s * 0.163]], 0.01, 6, PRETO); } };
export const SACO = g => { const v = col('#27405a'), n = shade('#27405a', 0.7); g.m = new THREE.Matrix4().makeRotationZ(PI / 2).setPosition(0, 0.15, 0); g.lathe(0, 0, [[0.001, -0.275], [0.1, -0.272], [0.138, -0.245], [0.15, -0.18], [0.155, 0], [0.15, 0.18], [0.138, 0.245], [0.1, 0.272], [0.001, 0.275]], 16, v); for (const y of [-0.17, 0.15]) g.lathe(0, 0, [[0.152, y], [0.158, y + 0.004], [0.158, y + 0.026], [0.152, y + 0.03]], 16, PRETO); g.m = null; g.box(-0.21, 0.296, -0.01, 0.21, 0.309, 0.01, col('#c9b37a')); g.box(-0.07, 0.1, 0.148, 0.07, 0.2, 0.158, n); for (const z of [-0.075, 0.075]) g.tube([[-0.15, 0.26, z * 1.2], [-0.12, 0.35, z * 0.6], [0, 0.385, z * 0.35], [0.12, 0.35, z * 0.6], [0.15, 0.26, z * 1.2]], 0.011, 6, PRETO); };
const CAIXOTE = g => { const c = PAU; g.box(-0.66, 0.03, -0.3, 0.66, 0.6, 0.3, shade(c, 0.55)); for (const y of [0.04, 0.23, 0.42]) { for (const s of [-1, 1]) { g.box(-0.67, y, s * 0.305 - 0.008, 0.67, y + 0.15, s * 0.305 + 0.008, shade(c, 0.94 + y * 0.2)); g.box(s * 0.665 - 0.008, y, -0.3, s * 0.665 + 0.008, y + 0.15, 0.3, shade(c, 0.86)); } } for (const x of [-0.6, 0.6]) for (const s of [-1, 1]) g.box(x - 0.04, 0, s * 0.317 - 0.006, x + 0.04, 0.6, s * 0.317 + 0.006, shade(c, 1.1)); for (let k = 0; k < 4; k++) g.box(-0.68, 0.6, -0.315 + k * 0.16, 0.68, 0.62, -0.165 + k * 0.16, shade(c, 1.02 + (k % 2) * 0.1)); };
// Máscara do Carnaval do ano passado, de barriga para o ar
const MASCARA = (c, c2) => g => { g.sphere(0, 0.012, 0, 0.074, 0.03, 0.1, col(c), null, 14, 8); for (const s of [-1, 1]) { g.sphere(s * 0.029, 0.036, -0.02, 0.018, 0.006, 0.011, PRETO, null, 9, 5); g.box(s * 0.029 - 0.02, 0.036, -0.043, s * 0.029 + 0.02, 0.041, -0.037, col(c2)); g.sphere(s * 0.045, 0.032, 0.022, 0.012, 0.006, 0.012, col(c2), null, 8, 5); } g.sphere(0, 0.041, 0.008, 0.01, 0.014, 0.022, shade(c, 0.86), null, 8, 6); g.sphere(0, 0.035, 0.052, 0.03, 0.006, 0.01, col(c2), null, 9, 5); g.box(-0.05, 0.03, -0.075, 0.05, 0.036, -0.066, col(c2)); };
const LUVAS = g => { for (const [x, z, w] of [[-0.03, 0, 0.12], [0.035, 0.02, -0.2]]) { g.m = new THREE.Matrix4().makeRotationY(w).setPosition(x, x > 0 ? 0.018 : 0, z); g.box(-0.042, 0, -0.03, 0.042, 0.018, 0.075, col('#23272c'), null, true); for (let k = 0; k < 4; k++) g.box(-0.041 + k * 0.021, 0.001, -0.095 + abs(k - 1.5) * 0.008, -0.023 + k * 0.021, 0.016, -0.03, col('#2b3036')); g.box(0.042, 0.001, -0.02, 0.066, 0.015, 0.012, col('#2b3036')); g.box(-0.044, 0, 0.07, 0.044, 0.02, 0.09, col('#d98a2b')); } g.m = null; };
const RADIOS = g => { for (const s of [-1, 1]) { const x = s * 0.042; g.box(x - 0.03, 0, -0.06, x + 0.03, 0.032, 0.075, col('#23272c'), null, true); g.tube([[x - 0.016, 0.016, -0.06], [x - 0.016, 0.016, -0.17]], 0.0055, 6, PRETO); g.box(x - 0.02, 0.032, -0.045, x + 0.02, 0.034, -0.022, col('#7fb4a0')); for (let k = 0; k < 4; k++) g.box(x - 0.02, 0.032, 0.02 + k * 0.012, x + 0.02, 0.034, 0.026 + k * 0.012, PRETO); g.box(x + 0.008, 0.016, -0.075, x + 0.022, 0.028, -0.06, col('#d9531e')); } };
// Macaco de carrinho: o corpo aponta para dentro do carro (−z) e a alavanca sai para quem dá à bomba (+z)
const MACACO = g => { const c = col('#c8391f'); for (const s of [-1, 1]) { g.box(s * 0.1 - 0.012, 0.035, -0.34, s * 0.1 + 0.012, 0.13, 0.16, c, null, true); for (const z of [-0.3, 0.12]) { g.m = new THREE.Matrix4().makeRotationZ(PI / 2).setPosition(s * 0.125, 0.04, z); g.lathe(0, 0, [[0.001, -0.014], [0.04, -0.014], [0.04, 0.014], [0.001, 0.014]], 12, PRETO); g.m = null; } } g.box(-0.09, 0.05, 0.02, 0.09, 0.14, 0.15, shade('#c8391f', 0.75)); g.box(-0.1, 0.05, -0.34, 0.1, 0.075, -0.3, c); };
const PRATO = g => { g.box(-0.03, -0.1, -0.03, 0.03, -0.01, 0.12, FERRO); g.lathe(0, 0, [[0.001, -0.02], [0.05, -0.02], [0.056, 0], [0.001, 0.003]], 14, FERRO); };
const CABO = g => { g.tube([[0, 0, 0], [0, 0, 0.72]], 0.013, 8, FERRO); g.tube([[0, 0, 0.6], [0, 0, 0.84]], 0.019, 8, PRETO); };
// Chave de cruz: os braços no plano xy, o pé para dentro
const CRUZ = g => { g.tube([[-0.2, 0, 0], [0.2, 0, 0]], 0.0095, 7, FERRO); g.tube([[0, -0.2, 0], [0, 0.2, 0]], 0.0095, 7, FERRO); for (const [x, y] of [[-0.2, 0], [0.2, 0], [0, -0.2], [0, 0.2]]) g.sphere(x, y, 0, 0.016, 0.016, 0.016, FERRO, null, 8, 6); g.tube([[0, 0, 0.004], [0, 0, -0.075]], 0.012, 7, FERRO); };
const DISCO = g => { g.m = new THREE.Matrix4().makeRotationZ(PI / 2); g.lathe(0, 0, [[0.001, -0.05], [0.125, -0.05], [0.125, 0.02], [0.05, 0.022], [0.05, 0.05], [0.001, 0.052]], 18, col('#6d7276')); g.m = null; };
// Suporte onde as rodas ficam de pé, e o bidão, com o bico para +x
const SUPORTE = g => { const c = col('#3d5a6b'); for (const z of [-0.1, 0.1]) g.tube([[-1.95, 0.1, z], [1.95, 0.1, z]], 0.02, 7, c); for (const x of [-1.9, 0, 1.9]) { g.box(x - 0.025, 0, -0.16, x + 0.025, 0.09, 0.3, c); g.box(x - 0.022, 0, 0.24, x + 0.022, 0.72, 0.285, c); } g.tube([[-1.95, 0.7, 0.22], [1.95, 0.7, 0.22]], 0.018, 7, c); };
const BIDAO = g => { const c = '#b3261a'; g.box(-0.17, 0, -0.075, 0.17, 0.42, 0.075, col(c), null, true); for (const s of [-1, 1]) { g.box(-0.13, 0.08, s * 0.076 - 0.004, 0.13, 0.095, s * 0.076 + 0.004, shade(c, 0.8)); g.box(-0.13, 0.3, s * 0.076 - 0.004, 0.13, 0.315, s * 0.076 + 0.004, shade(c, 0.8)); } g.tube([[-0.13, 0.42, 0], [-0.12, 0.485, 0], [0.06, 0.485, 0], [0.075, 0.42, 0]], 0.012, 7, shade(c, 0.7)); g.tube([[0.125, 0.41, 0], [0.15, 0.47, 0], [0.24, 0.54, 0]], 0.017, 8, col('#e0b52a')); };
const TX = 37, TZ = 167.3, TAMPO = 0.76, ESC = 0.036, noPlano = (x, z) => [TX + x * ESC, TZ + (z - 0.4) * ESC];
const MESA = g => { const c = PAU; for (let k = 0; k < 5; k++) g.box(-0.85, TAMPO - 0.035, -0.46 + k * 0.184, 0.85, TAMPO, -0.28 + k * 0.184, shade(c, 0.85 + (k * 3 % 5) * 0.05), null, true); for (const x of [-0.78, 0.78]) for (const z of [-0.38, 0.38]) g.box(x - 0.035, 0, z - 0.035, x + 0.035, TAMPO - 0.03, z + 0.035, shade(c, 0.6)); for (const z of [-0.38, 0.38]) g.box(-0.78, TAMPO - 0.12, z - 0.015, 0.78, TAMPO - 0.035, z + 0.015, shade(c, 0.66)); };
const BANCO = g => { g.lathe(0, 0, [[0.001, 0.4], [0.17, 0.4], [0.18, 0.42], [0.17, 0.44], [0.001, 0.442]], 16, shade(PAU, 0.9)); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; g.tube([[sin(a) * 0.17, 0, cos(a) * 0.17], [sin(a) * 0.11, 0.41, cos(a) * 0.11]], 0.016, 6, shade(PAU, 0.55)); } };
// O desenho do banco visto de cima, em papel azul: paredes, guichés, portinhola, corredor e casa-forte
function planta(m, y) {
  const c = document.createElement('canvas'), k = c.getContext('2d'), W = c.width = 736, H = c.height = 640, u = x => (x * ESC + 0.46) / 0.92 * W, v = z => ((z - 0.4) * ESC + 0.4) / 0.8 * H; if (k?.fillRect) {
    k.fillStyle = '#205a92'; k.fillRect(0, 0, W, H); k.strokeStyle = 'rgba(255,255,255,.1)'; k.lineWidth = 1; for (let i = 0; i < W; i += 32) { k.beginPath(); k.moveTo(i, 0); k.lineTo(i, H); k.stroke(); } for (let i = 0; i < H; i += 32) { k.beginPath(); k.moveTo(0, i); k.lineTo(W, i); k.stroke(); }
    const L = (a, b, d, e, l = 5) => { k.lineWidth = l; k.beginPath(); k.moveTo(u(a), v(b)); k.lineTo(u(d), v(e)); k.stroke(); }, t = (s, x, z, p = 22) => { k.font = `600 ${p}px "Saira Condensed", "Arial Narrow", sans-serif`; k.fillText(s, u(x), v(z)); }; k.strokeStyle = k.fillStyle = '#eef4f8'; k.textAlign = 'center'; k.lineCap = 'square';
    L(-11, 10.9, -1.2, 10.9); L(1.2, 10.9, 11.4, 10.9); L(-11, -10.4, -11, 10.9); L(11.4, -10.4, 11.4, 10.9); L(-11, -10.4, 11.4, -10.4); L(-7.4, 3.2, 4.9, 3.2, 9); L(6.9, 3.2, 11.4, 3.2); L(-11, 3.2, -8.8, 3.2); for (let i = 0; i < 4; i++) L(-6.4 + i * 3, 3.2, -6.4 + i * 3, 4.2, 3); L(-7.6, -1.9, 11.4, -1.9); L(-11, -4.3, 0.2, -4.3); L(2.8, -4.3, 11.4, -4.3); L(-4, -10.4, -4, -4.3); L(7, -10.4, 7, -4.3); for (const x of [-3.2, 6.2]) for (let i = 0; i < 6; i++) L(x - 0.3, -9.6 + i * 0.85, x + 0.3, -9.6 + i * 0.85, 3); for (const z of [6.6, 7.8, 9]) L(8.8, z, 10.6, z, 3);
    t('ENTRADA', 0, 10.4, 20); t('CLIENTES', -5.6, 7.6, 26); t('GUICHÉS', -2, 1.4, 24); t('CORREDOR', 7.2, -2.7, 20); t('CASA-FORTE', 1.5, -7.2, 26); t('CAIXAS', -1.2, -9.3, 17); t('BANCO DA BAÍA', -7.5, -8, 23); t('rés-do-chão', -7.5, -7, 18);
  }
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4; const M = m.g.M.quadro(T), o = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.8), M); o.rotation.x = -PI / 2; o.position.set(TX, y, TZ); o.receiveShadow = true; m.g.scene.add(o); m.noFim(() => { o.removeFromParent(); o.geometry.dispose(); T.dispose(); M.dispose(); }); return o;
}
const TAMPA = c => g => { g.lathe(0, 0, [[0.001, 0], [0.04, 0], [0.04, 0.012], [0.036, 0.018], [0.001, 0.018]], 20, col(c)); g.lathe(0, 0, [[0.02, 0.0186], [0.001, 0.0187]], 14, col('#f3efe4')); };
export const FARDA = g => { const c = '#2f6e8f'; for (let k = 0; k < 4; k++) g.box(-0.2 + k * 0.004, k * 0.035, -0.15, 0.2 - k * 0.006, 0.033 + k * 0.035, 0.15, shade(c, 0.86 + (k % 2) * 0.16), null, true); g.box(-0.13, 0.14, 0.02, -0.02, 0.143, 0.09, col('#f3efe4')); g.box(0.03, 0.14, -0.1, 0.17, 0.146, 0.12, col('#e0a63a')); for (const s of [-1, 1]) g.sphere(0.02 + s * 0.09, 0.185, -0.04, 0.085, 0.035, 0.1, s > 0 ? shade(c, 0.6) : shade(c, 0.66), null, 12, 7); };
export const BERBEQUIM = g => { g.box(-0.24, 0, -0.1, 0.24, 0.3, 0.1, col('#e0a63a'), null, true); g.box(-0.243, 0.14, -0.103, 0.243, 0.165, 0.103, PRETO); for (const x of [-0.13, 0.13]) g.box(x - 0.025, 0.11, 0.1, x + 0.025, 0.19, 0.112, FERRO); g.tube([[-0.07, 0.3, 0], [-0.065, 0.35, 0], [0.065, 0.35, 0], [0.07, 0.3, 0]], 0.012, 6, PRETO); g.box(-0.1, 0.05, 0.1, 0.1, 0.09, 0.104, PRETO); };
const ARMARIO = g => { const c = '#b3261a'; g.box(-0.4, 0.1, -0.24, 0.4, 0.95, 0.24, col(c), null, true); for (let k = 0; k < 5; k++) { g.box(-0.37, 0.14 + k * 0.155, 0.24, 0.37, 0.28 + k * 0.155, 0.25, shade(c, 1.2)); g.box(-0.2, 0.225 + k * 0.155, 0.25, 0.2, 0.24 + k * 0.155, 0.262, FERRO); } g.box(-0.41, 0.95, -0.25, 0.41, 0.97, 0.25, PRETO); for (const x of [-0.33, 0.33]) for (const z of [-0.18, 0.18]) g.lathe(x, z, [[0.001, 0], [0.045, 0.01], [0.045, 0.09], [0.001, 0.1]], 10, PRETO); g.lathe(-0.2, 0, [[0.001, 0.97], [0.05, 0.97], [0.05, 1.13], [0.001, 1.13]], 12, col('#2f7f86')); g.box(0.04, 0.97, -0.12, 0.3, 1.02, 0.1, FERRO); };

// ---------- O que todos os passos usam ----------
// Na oficina os pontos são os do mapa; a altura conta do chão da oficina
export const cena = m => m.cap ||= (() => { const g = m.g, y = 0.2, q = { y, yaw: 0, p: (x, z) => [x, z], em: (x, z) => ({ x, z }), v: (x, h, z) => V(x, y + h, z) }; if (g.sky.weather !== 'limpo') m.tempo('limpo'); return { q, L: new Planos(m, q), S: new Sono(m) }; })();
// Uma coisa com que se choca: caixote, mesa, suporte
export const bloco = (m, x, y, z, hx, hy, hz, yaw = 0) => { const w = m.g.phys.world, k = w.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: 0, y: sin(yaw / 2), z: 0, w: cos(yaw / 2) }).setCollisionGroups(FG.STATIC)); m.noFim(() => w.removeCollider(k, false)); return k; };
// A carrinha do Dedé: a que já lá estava, ou uma no sítio a
function carrinha(m, a) {
  const K = cena(m); if (K.van && !K.van.removed) return K.van; let v = m.q.monta?.v; if (v && !v.removed && !v.dead && !a) { m.q.monta.usada = true; m.M.temp.push(v); } else { a ||= berma(m.g, m.p.pos); v = m.carroEm('candongo', a.x, a.z, AZUL, { yaw: a.yaw, op: { dirt: 0.3 } }); v.semCobrador = true; if (v.asp?.gente) v.asp.gente = []; }
  v.lock = null; v.owned = true; v.ctl.hand = 1; m.cuida(v, 'A carrinha do Dedé ficou pelo caminho'); return K.van = v;
}
const dede = (m, a) => { const K = cena(m); if (K.dd && !K.dd.gone) return K.dd; if (!a && m.quem && !m.quem.gone) return K.dd = m.quem; a ||= { x: m.p.pos.x + 1.5, z: m.p.pos.z, yaw: 0 }; return K.dd = m.pessoa('dede', a.x, a.z, a.yaw || 0, { nome: DED, y: a.y }); };
const comDede = (m, on = true) => { const K = cena(m), e = dede(m); m.companheiro(e, on); const k = on && m.comp.find(k => k.e === e); if (k) k.quem = e => { K.dd = e; }; };
// O Kota Fardo é o que lá está sempre (js/mod/contrabando.js), no sítio dele
const kota = m => { const X = m.n.m.contrabando; if (!X.e || X.e.gone) X.poeKota(); return X.e; };
// O caixote ao lado dele, do lado que estiver livre. em(a, b): a para a esquerda dele, b para a rua
const banca = m => { const K = cena(m); return K.bc ||= (() => { const g = m.g, q = m.n.m.contrabando.P, livre = s => { let d = 3; for (const b of [-0.1, 0.4]) { const h = g.phys.cast(q.x + sin(q.yaw) * b, q.y + 0.4, q.z + cos(q.yaw) * b, cos(q.yaw) * s, 0, -sin(q.yaw) * s, 3, FG.RAY_STATIC); if (h) d = min(d, h.timeOfImpact); } return d; }, s = livre(1) + 0.2 >= livre(-1) ? 1 : -1, a0 = s * 1.3, b0 = 0.3, em = (a, b) => ({ x: q.x + cos(q.yaw) * a + sin(q.yaw) * b, z: q.z - sin(q.yaw) * a + cos(q.yaw) * b }), c = em(a0, b0), y = g.city.ground(c.x, c.z); return { s, a0, b0, y, yaw: q.yaw, em, v: (a, h, b) => { const p = em(a, b); return V(p.x, y + h, p.z); }, c }; })(); };

// A oficina por dentro: suporte com as rodas novas, macaco, bidão, armário, mesa com a planta e bancos
const RX = 30.4, RZ = 165.1, CARRO = { x: 31, z: 160.9 }, BANCOS = [[TX, TZ + 0.95], [TX + 1.3, TZ + 0.35], [TX - 1.3, TZ + 0.2]];
export function oficina(m) {
  const K = cena(m); if (K.of) return K.of; K.livre?.(); K.livre = sossego(m, { x: 27, z: 163 }, 15); const y = K.q.y, o = K.of = {}; o.suporte = m.coisa(SUPORTE, RX, y, RZ); bloco(m, RX, y + 0.36, RZ + 0.26, 1.95, 0.36, 0.06); o.mesa = m.coisa(MESA, TX, y, TZ); bloco(m, TX, y + 0.38, TZ, 0.85, 0.38, 0.46); o.planta = planta(m, y + TAMPO + 0.002); for (const [x, z] of BANCOS) m.coisa(BANCO, x, y, z); o.armario = m.coisa(ARMARIO, 36.2, y, 157.2, { yaw: 0 }); bloco(m, 36.2, y + 0.5, 157.2, 0.4, 0.5, 0.24);
  o.bidao = m.coisa(BIDAO, 27.4, y, 164.9, { yaw: 0 }); o.farda = m.coisa(FARDA, 41.68, 1.16, 165.6, { yaw: OESTE }); o.berb = m.coisa(BERBEQUIM, 41.68, 1.16, 163.9, { yaw: OESTE }); o.tampas = [['#c8391f', 0.57], ['#23272c', 0.67], ['#f0b429', 0.77]].map(([c, x], i) => m.coisa(TAMPA(c), TX + x, y + TAMPO, TZ + 0.12 + (i % 2) * 0.05)); const s = m.M.shop; if (s) { const v = s.visible; s.visible = false; m.noFim(() => { s.visible = v; }); } return o;
}
export const beto = (m, x = 22.4, z = 158.9, yaw = OESTE) => { const K = cena(m); if (K.bt && !K.bt.gone) return K.bt; for (const e of [...m.g.peds.list]) if (e.nomeM === BET && !e.gone && hypot(e.pos.x - 28, e.pos.z - 163) < 40) m.some(e); return K.bt = m.pessoa('beto', x, z, yaw, { nome: BET }); };

// Uma coisa que muda de sítio na mão de quem joga: a mão vai lá, agarra, leva e larga. passo(b, dt) depois da pose; feito quando acaba
export class Muda {
  constructor(o, a, { seg = 1.8, alto = 0.13, topo = 0.035, cai = 0, dobra = 0.3, lado = 'D', aoLargar } = {}) { Object.assign(this, { o, a, seg, alto, topo, cai, dobra, lado, aoLargar }); this.p0 = o.position.clone(); this.t = 0; }
  passo(b, dt) {
    if (this.feito) return; const { o, a, seg, p0 } = this, t = this.t += dt; eixos(b); const w = smooth(0, 0.42, t) * (1 - smooth(seg - 0.42, seg, t)), u = smooth(0.5, seg - 0.6, t), c = smooth(seg - 0.62, seg - 0.38, t) * this.cai, s = this.lado === 'D' ? 1 : -1; inclina(b, this.dobra * w); o.position.lerpVectors(p0, a, u); o.position.y += sin(PI * u) * this.alto; A.copy(o.position); A.y += this.topo; o.position.y -= c; b.fecha?.(this.lado === 'D' ? 2 : 1);
    mao(b, this.lado, A, w, P.copy(BAIXO).addScaledVector(E, 0.25 * s).addScaledVector(F, 0.15), D.copy(F).addScaledVector(BAIXO, 0.45), 0.4, true); if (u >= 1 && !this.ja) { this.ja = 1; this.aoLargar?.(); } if (t >= seg) { this.feito = true; maoLivre(b, this.lado); }
  }
}

// ---------- 1. A carrinha ----------
// O que está na rua enquanto o Dedé lá espera: a carrinha dele, fechada
export function cenario(g) {
  const s = g.n.m.missoes.sitios.get('c1m2') || g.player.pos, a = berma(g, s); g.traffic.desocupa(a.x, a.z); const v = new Vehicle(g, 'candongo', AZUL, V(a.x, g.city.ground(a.x, a.z) + 0.1, a.z), a.yaw, { rosto: 0, dirt: 0.3 }); v.keep = true; v.ctl.hand = 1; v.semCobrador = true; if (v.asp?.gente) v.asp.gente = []; v.lock = 'É a carrinha do Dedé. Fala com ele primeiro.';
  return { v, usada: false, tira() { if (!this.usada && !v.removed && g.player.car !== v) v.remove(); } };
}
async function porto(m) {
  const v = carrinha(m), e = dede(m), q = kotaRua(m); e.face = true; comDede(m); m.junto(m.falas([[DED, 'Toma a chave. Hoje conduzes tu, que eu estou nervoso.'], [DED, 'O Kota Fardo está no porto, ao pé dos contentores.']])); await m.entra(v, 'Entra na carrinha do Dedé');
  const L = [[340, 'Ele não vende a qualquer um. Deixa-me falar… não, fala tu.'], [150, 'É já ali. Encosta ao pé dele, com calma.']]; m.junto(m.espera(() => { if (!m.d.vai) return true; const d = m.dist(q); if (L.length && d < L[0][0]) { const t = L.shift()[1]; if (!(d < L[0]?.[0])) m.junto(m.fala(DED, t)); } return !L.length; })); m.d.vai = 1;
  await m.vai(q.x, q.z, { r: 5, carro: v, parar: true, txt: 'Vai ter com o Kota Fardo ao porto', aviso: 'Leva a carrinha do Dedé' }); m.d.vai = 0; await m.sai('Sai da carrinha');
}
const kotaRua = m => { const K = cena(m); return K.kr ||= berma(m.g, m.n.m.contrabando.P, 1.5, 3.2); };

// ---------- 2. O saco do Kota Fardo ----------
const COMPRAS = [
  { t: 'Pôr a pistola no saco', d: 'A Bengo é só para meter respeito. Ninguém dispara.', a: 0.07, faz: (m, p, yaw) => { const o = arma(m.g, 'bengo'); o.position.copy(p); o.position.y += 0.02; o.rotation.set(0, yaw + 0.35, PI / 2, 'YXZ'); m.g.scene.add(o); m.noFim(() => o.removeFromParent()); return o; } },
  { t: 'Pôr as máscaras no saco', d: 'São do Carnaval passado. Lavei-as… acho eu.', a: 0.24, faz: (m, p, yaw) => { const o = m.coisa(MASCARA('#e8e0cc', '#b3261a'), p.x, p.y, p.z, { yaw: yaw + PI + 0.2 }), b = m.coisa(MASCARA('#23272c', '#f0b429'), 0, 0, 0); o.add(b); b.position.set(0.02, 0.028, 0.03); b.rotation.y = -0.3; return o; } },
  { t: 'Pôr as luvas no saco', d: 'Luvas sempre. Os dedos falam mais do que a boca.', a: 0.4, faz: (m, p, yaw) => m.coisa(LUVAS, p.x, p.y, p.z, { yaw: yaw + PI }) },
  { t: 'Pôr os rádios no saco', d: 'Dois rádios, canal sete. E falem pouco.', a: 0.55, faz: (m, p, yaw) => m.coisa(RADIOS, p.x, p.y, p.z, { yaw: yaw + PI + 0.1 }) },
];
async function saco(m) {
  const K = cena(m), g = m.g, L = K.L, v = carrinha(m), k = kota(m), b = banca(m), Y = b.y; k.face = true; comDede(m, false); const dd = dede(m), dq = v.world(A.set(-v.S.W / 2 - 0.55, 0, 1.6), B); m.junto(m.anda(dd, dq.x, dq.z, { v: 1.2, yaw: atan2(v.fwd.x, v.fwd.z) + 0.6, face: false })); m.junto(m.fala(DED, 'Vai lá tu. Eu fico a vigiar a rua.'));
  K.livre?.(); K.livre = sossego(m, b.c, 5); m.coisa(CAIXOTE, b.c.x, Y, b.c.z, { yaw: b.yaw }); bloco(m, b.c.x, Y + 0.31, b.c.z, 0.66, 0.31, 0.31, b.yaw); const T = 0.62, ab = b.v(b.a0 - 0.35, T, b.b0), aberto = m.coisa(SACO_A, ab.x, ab.y, ab.z, { yaw: b.yaw }), coisas = COMPRAS.map((q, i) => q.faz(m, b.v(b.a0 + q.a, T, b.b0 + (i % 2 ? 0.06 : -0.03)), b.yaw));
  await m.usa(k, 'Falar com o Kota Fardo', 0, { r: 2.6, alt: 1.6, txt: 'Fala com o Kota Fardo' }); m.obj(''); const r = await m.conversa(k, KOT, ['Fala baixo. Trouxeste o kumbu?'], [{ t: 'A Mamã Joaquina manda isto, embrulhado.', v: 1 }, { t: 'Pago-te quando o serviço estiver feito.', v: 2 }]); await m.fala(KOT, r === 1 ? 'Da Mamã Joaquina? Então nem conto. Está certo.' : 'Fiado! Só porque é para o Falcato pagar.');
  const pe = b.v(b.a0 + 0.02, 0, b.b0 + 0.72); await m.usa({ x: pe.x, y: Y, z: pe.z }, 'Ver a encomenda', 0, { r: 1.4, alt: 1.1, txt: 'Vê o que ele tem em cima do caixote' }); m.obj('Mete tudo no saco'); k.face = false; k.yaw = b.yaw + b.s * 0.75;
  L.ve(o => o.copy(b.v(b.a0 + b.s * 1.7, 1.86, b.b0 + 1.5)), o => o.copy(b.v(b.a0 - 0.02, 0.96, b.b0 + 0.12)), 45, { ate: o => o.copy(b.v(b.a0 + b.s * 1.5, 1.76, b.b0 + 1.35)), seg: 14, dura: 0.01 });
  await guiado(m, async G => {
    await vaiPara(m, G, pe, b.yaw + PI, 1.4, 4); for (let i = 0; i < COMPRAS.length; i++) { const q = COMPRAS[i]; m.junto(m.fala(KOT, q.d)); await pede(m, 'cx' + i, q.t); const mv = new Muda(coisas[i], V(ab.x, ab.y + 0.2, ab.z).addScaledVector(A.set(cos(b.yaw), 0, -sin(b.yaw)), -0.14 + i * 0.09), { cai: 0.17, aoLargar: () => g.audio.burst?.(0.09, 900, 300, 0.09, 'lowpass', 0.8) }); G.apos = (bo, dt) => mv.passo(bo, dt); await m.espera(() => mv.feito); G.apos = null; }
    // O fecho corre de uma ponta à outra; o saco aberto dá lugar ao fechado
    await pede(m, 'fecho', 'Fechar o saco'); let t = 0; const fechado = K.saco = m.coisa(SACO, ab.x, ab.y, ab.z, { yaw: b.yaw }); fechado.visible = false; g.audio.burst?.(0.75, 2600, 5200, 0.05, 'bandpass', 2.4);
    G.apos = (bo, dt) => { t += dt; eixos(bo); const w = smooth(0, 0.35, t) * (1 - smooth(1.15, 1.5, t)), u = smooth(0.35, 1.1, t); inclina(bo, 0.32 * w); A.set(ab.x, ab.y + 0.27, ab.z).addScaledVector(E, lerp(0.22, -0.2, u)); mao(bo, 'D', A, w, P.copy(BAIXO), D.copy(F).addScaledVector(BAIXO, 0.3), 0.4, true); B.set(ab.x, ab.y + 0.2, ab.z).addScaledVector(E, 0.29); mao(bo, 'E', B, w, P.copy(E).negate().addScaledVector(BAIXO, 0.4), D.copy(F).addScaledVector(BAIXO, 0.2), 0.5, true); if (u > 0.5 && !fechado.visible) { fechado.visible = true; aberto.visible = false; for (const o of coisas) o.visible = false; } }; await m.espera(() => t > 1.5);
  }); L.solta(); k.face = true; m.junto(m.falas([[KOT, 'Pronto. Eu nunca te vi, e tu nunca me viste.']])); await m.pega(K.saco, { texto: 'Pegar no saco', txt: 'Pega no saco', r: 1.6, alt: 0.8, rumo: b.yaw + PI }); await m.guarda(v, { texto: 'Arrumar o saco', txt: 'Arruma o saco na carrinha' }); m.obj('');
}

// ---------- 3. Até à oficina ----------
const VAN = { x: 14.6, z: 171.4 };
async function volta(m) {
  const K = cena(m), v = carrinha(m); if (!K.saco) K.saco = m.jaNoCarro(v, m.coisa(SACO, v.pos.x, v.pos.y, v.pos.z)); comDede(m); m.junto(m.fala(DED, 'Agora a oficina. O Tio Beto prometeu três carros.')); await m.entra(v, 'Volta para a carrinha'); m.junto(m.dorme(9).then(() => m.falas([[DED, 'Nada de pressas. Com este saco, sinal vermelho é vermelho.']])));
  const poe = m.espera(() => m.dist(VAN) < 90).then(() => montra(m)); m.junto(poe); await m.vai(VAN.x, VAN.z, { r: 3.4, carro: v, parar: true, txt: 'Leva a carrinha à oficina do Tio Beto', aviso: 'Traz a carrinha do Dedé' }); montra(m); await m.sai('Sai da carrinha');
}

// ---------- 4. O carro da fuga ----------
export const CARROS = {
  kota: { cor: '#6f7d86', z: 156.6, aro: 'profunda', d: 'Essa passa por táxi de família. Ninguém olha para ela.', sim: 'A berlina velha! Discreta e com boa mala.' },
  cupe: { cor: '#8c2f22', z: 160.9, aro: 'desporto', d: 'Esse corre como quem deve dinheiro. Mas dá nas vistas.', sim: 'O cupé! Então vais ter de ter mão leve.' },
  jipe: { cor: '#4c5a3c', z: 165.2, aro: 'multi', d: 'O jipe sobe passeios e aguenta pancada. Bebe é muito.', sim: 'O jipe! Com esse, até o passeio é estrada.' },
};
// Os três carros no terreiro, virados para dentro. so: só o que já foi escolhido, no sítio dele
function montra(m) { const K = cena(m); if (K.carros) return K.carros; oficina(m); K.carros = {}; for (const [t, q] of Object.entries(CARROS)) { const v = m.carroEm(t, 17.2, q.z, q.cor, { yaw: LESTE, op: { dirt: 0.45 } }); m.cuida(v, 'Um dos carros do Tio Beto ficou desfeito'); v.ctl.hand = 1; K.carros[t] = v; } beto(m); return K.carros; }
async function escolhe(m) {
  const K = cena(m), g = m.g, p = m.p, L = K.L, X = montra(m), e = beto(m), dd = dede(m); comDede(m, false); m.junto(m.anda(dede(m), 25.4, 168.6, { v: 1.4, yaw: OESTE }));
  await m.usa(e, 'Falar com o Tio Beto', 0, { r: 2.7, alt: 1.6, txt: 'Fala com o Tio Beto' }); m.obj(''); await m.falas([[BET, 'Não quero saber para que é. Já sei, mas não quero saber.'], [BET, 'Escolhe um destes três e mete-o aqui dentro.']]); m.junto(m.anda(e, 24.9, 157.2, { v: 1.4, yaw: -0.9 }));
  const visto = new Set(); let na = null, v = null, parado = 0, avisou = false; m.obj('Escolhe um dos três carros e entra nele'); await m.espera(dt => {
    const c = p.car, t = c && Object.keys(X).find(t => X[t] === c); if (t) { if (na !== t) { na = t; visto.add(t); m.junto(m.fala(BET, CARROS[t].sim)); m.obj('Estaciona-o na oficina, em cima da marca'); g.setRoute(); } m.marcaEm({ x: CARRO.x, y: K.q.y, z: CARRO.z }, 1.9, 2.6); /* tem de ficar direito e a par do suporte das rodas, de frente ou de marcha-atrás */ const dx = abs(c.pos.x - CARRO.x), dz = abs(c.pos.z - CARRO.z), torto = abs(c.fwd.x) < 0.86; if (dx < 2.2 && dz < 2.6 && c.speed < 0.5) { if (dz < 1.15 && !torto) { v = c; return true; } if (!avisou && (parado += dt || 0) > 1.2) { avisou = true; m.obj(torto ? 'Endireita o carro' : 'Chega-o mais para o meio da marca'); } } else { parado = 0; if (avisou && (dx > 4 || dz > 4)) { avisou = false; m.obj('Estaciona-o na oficina, em cima da marca'); } } return false; }
    if (na && !c) { na = null; m.obj('Escolhe um dos três carros e entra nele'); } let b = null, bd = 1e9; for (const t in X) { const d = hypot(X[t].pos.x - p.pos.x, X[t].pos.z - p.pos.z); if (d < bd) { bd = d; b = t; } } m.marcaEm(X[b], 2.3, 2.6); if (bd < 3.4 && !visto.has(b) && !p.emb && !g.hud.leg.aLer) { visto.add(b); m.junto(m.fala(BET, CARROS[b].d)); } return false;
  }); m.semMarca(); K.v = v; K.tipo = na; v.ctl.hand = 1; m.mod.esc.carro = m.d.carro = na; await m.sai('Sai do carro'); g.audio.success?.();
}

// ---------- 5. As rodas ----------
// O lado do carro onde se trabalha é o que dá para o suporte das rodas
const lado = v => v.world(A.set(1, 0, 0), B).z > v.pos.z ? 1 : -1;
const ponto = (v, x, h, z) => o => { v.world(o.set(x, 0, z), o); o.y = 0.2 + h; return o; };
const pes = (v, s, z, d) => { const p = v.world(A.set(s * (v.S.W / 2 + d), 0, z), B); return { x: p.x, y: 0.2, z: p.z }; }, rumoAo = (v, s) => atan2(-s * v.fwd.z, s * v.fwd.x);
// Onde está o cubo da roda k, com o carro à altura a que estiver
const cubo = (v, k, o, q) => { const S = v.S; v.mesh.updateWorldMatrix(true, false); o.set(k.x, k.ay - S.travel + k.comp, k.z).applyMatrix4(v.mesh.matrixWorld); if (q) { v.mesh.matrixWorld.decompose(W, q, Z); q.multiply(QB.setFromEuler(EU.set(0, k.side < 0 ? PI : 0, 0))); } return o; };
const rodaSolta = (m, aro, S) => { const G = rodaPerto(aro).clone().scale(S.tw, S.R, S.R), o = new THREE.Mesh(G, m.g.M.wheel); o.castShadow = o.receiveShadow = true; m.g.scene.add(o); m.malhas.push(o); o.pos = o.position; o.jeito = { m: [S.R * 0.93, S.R * 0.22, 0], p: [0, 0.95, 0.19 + S.tw / 2], pe: 0.36 + S.tw / 2, y: S.R * 1.2, baixa: 0.92, dobra: 0.16 }; return o; };
const yawFora = (x, z) => atan2(-z, x);   // para o lado de fora da roda (+x da malha) ficar virado para (x, z)
// De joelhos, com um pé à frente; as mãos põem-se depois
function ajoelha(b, w) { const H = b.bones, L = (j, x, y = 0, z = 0) => { const r = H[j].rotation; r.x = lerp(r.x, x, w); r.y = lerp(r.y, y, w); r.z = lerp(r.z, z, w); }; H[0].position.y -= w * (b.hy - 0.5); L(I.hips, 0.12); L(I.legL, -1.5, 0, 0.12); L(I.shinL, 1.44); L(I.footL, 0); L(I.legR, 0.05, 0, -0.1); L(I.shinR, 1.5); L(I.footR, 0.6); L(I.spine, 0.3); L(I.chest, 0.14); L(I.neck, 0.02); L(I.head, 0.1); }
// As duas mãos na chave de cruz, que dá sent voltas (−1 desaperta, 1 aperta). c: centro, com E e CIMA no plano da roda
function chave(b, w, o, c, fora, t, sent, som) {
  const T = 0.78, n = floor(t / T), f = t / T - n, u = smooth(0, 0.72, f), r = smooth(0.74, 1, f), a = sent * lerp(-0.7, 0.87, u), al = lerp(a, sent * -0.7, r); if (o.n !== n) { o.n = n; som(); } const i = n + smooth(0.8, 1, f), cx = cos(i * 1.6) * 0.045, cy = sin(i * 1.6) * 0.045; C.copy(c).addScaledVector(E, cx).addScaledVector(CIMA, cy).addScaledVector(fora, 0.075);
  X.copy(E).multiplyScalar(cos(a)).addScaledVector(CIMA, sin(a)); Y.copy(E).multiplyScalar(-sin(a)).addScaledVector(CIMA, cos(a)); Z.crossVectors(X, Y); if (Z.dot(fora) < 0) { X.negate(); Z.negate(); } o.position.copy(C); o.quaternion.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); o.visible = w > 0.4;
  B.copy(E).multiplyScalar(cos(al)).addScaledVector(CIMA, sin(al)); b.fecha?.(3); mao(b, 'E', A.copy(C).addScaledVector(B, 0.17), w, P.copy(F).addScaledVector(BAIXO, 0.35), D.copy(CIMA).addScaledVector(E, -0.35), 0.6, true); mao(b, 'D', A.copy(C).addScaledVector(B, -0.17), w, P.copy(F).addScaledVector(BAIXO, 0.35), D.copy(CIMA).addScaledVector(E, 0.35), 0.6, true);
}
const somChave = g => () => g.audio.ruido?.('o_chave', 0.4);
// O Tio Beto faz as duas rodas do lado de lá ao mesmo tempo, sem pressa
async function doOutroLado(m, v, s, aro) {
  const K = cena(m), g = m.g, e = K.bt, S = v.S, L = v.wheels.filter(k => k.side === s).sort((a, b) => b.z - a.z), fora = V(), c = V(), novas = L.map((k, i) => { const o = rodaSolta(m, aro, S), p = pes(v, s, k.z + (i ? -0.8 : 0.8), 0.34); v.world(X.set(s, 0, 0), fora).sub(v.pos); o.position.set(p.x, p.y + S.R, p.z); o.rotation.y = yawFora(fora.x, fora.z); return o; }), cz = m.coisa(CRUZ, 0, -5, 0); cz.visible = false;
  let w = 0, alvo = 0, k = L[0], t = 0, sent = -1, mexe = false; const corpo = (b, dt) => { w += (alvo - w) * (1 - Math.exp(-6 * dt)); if (w < 0.01) { cz.visible = false; return; } ajoelha(b, w); eixos(b); if (mexe) { t += dt; cubo(v, k, c); v.world(X.set(s, 0, 0), fora).sub(v.pos).normalize(); c.addScaledVector(fora, S.tw / 2); chave(b, w, cz, c, fora, t, sent, somChave(g)); } else { cz.visible = false; cubo(v, k, c); for (const q of [1, -1]) mao(b, q > 0 ? 'E' : 'D', A.copy(c).addScaledVector(E, q * S.R * 0.9).addScaledVector(F, -S.tw * 0.4), w * 0.9, P.copy(E).multiplyScalar(-q), D.copy(F).addScaledVector(CIMA, 0.3), 0.5, true); } };
  m.noFim(() => { if (e.aposPose === corpo) e.aposPose = null; }); for (let i = 0; i < 2; i++) { k = L[i]; const p = pes(v, s, k.z, 0.52); await m.anda(e, p.x, p.z, { v: 1.3, r: 0.25, yaw: rumoAo(v, s), face: false }); e.pos.x = p.x; e.pos.z = p.z; e.yaw = rumoAo(v, s); e.aposPose = corpo; alvo = 1; await m.espera(() => K.alto); t = 0; sent = -1; mexe = true; await m.dorme(4); mexe = false; await m.dorme(0.5); const velha = rodaSolta(m, k.aro || S.aro, S), q = pes(v, s, k.z + (i ? 0.72 : -0.72), 0.3); k.fora = true; velha.position.set(q.x, q.y + S.R, q.z); velha.rotation.y = novas[i].rotation.y; g.audio.ruido?.('o_pneu', 0.25); await m.dorme(1.6); novas[i].visible = false; k.aro = aro; k.fora = false; g.audio.ruido?.('o_pneu', 0.25); t = 0; sent = 1; mexe = true; await m.dorme(3.6); mexe = false; alvo = 0; await m.dorme(0.8); e.aposPose = null; maoLivre(e._b || m.p.b, 'E'); }
  K.pronto = true; const f = pes(v, s, 0.2, 1.1); await m.anda(e, f.x, f.z, { v: 1.2, r: 0.3 });
}
async function rodas(m) {
  const K = cena(m), g = m.g, p = m.p, L = K.L, v = K.v, S = v.S, o = oficina(m), s = lado(v), e = beto(m), aro = CARROS[K.tipo].aro, G0 = K.q.y, rumo = rumoAo(v, s), fora = v.world(A.set(s, 0, 0), V()).sub(v.pos).normalize(), minhas = v.wheels.filter(k => k.side === s).sort((a, b) => a.z - b.z); v.lock = 'Está a levar rodas novas'; m.noFim(() => { v.lock = null; v.macaco = null; for (const k of v.wheels) k.fora = false; });
  for (const k of v.wheels) { const d = m.coisa(DISCO, 0, 0, 0); v.mesh.add(d); d.position.set(k.x - k.side * 0.02, k.ay - S.travel + k.comp, k.z); d.rotation.y = k.side < 0 ? PI : 0; }
  const novas = [0, 1].map(i => { const r = rodaSolta(m, aro, S); r.position.set(RX - 1.45 + i * 0.85, G0 + S.R + 0.075, RZ); r.rotation.y = yawFora(0, -1); return r; }), vago = i => ({ x: RX + 0.6 + i * 0.85, y: G0 + S.R + 0.075, z: RZ, yaw: yawFora(0, -1), rumo: 0 });
  // Dois macacos: o nosso já encostado ao meio do carro, e o do Tio Beto do lado de lá
  const mac = q => { const u = pes(v, q, 0, -0.06), y = atan2(q * v.fwd.z, -q * v.fwd.x), c = m.coisa(MACACO, u.x, G0, u.z, { yaw: y }), pr = m.coisa(PRATO, 0, 0, 0), cb = m.coisa(CABO, 0, 0, 0); c.add(pr); c.add(cb); pr.position.set(0, 0.16, -0.26); cb.position.set(0, 0.12, 0.14); cb.rotation.x = -0.6; c.pr = pr; c.cb = cb; return c; }, M1 = mac(s), M2 = mac(-s), poeAlto = h => { v.macaco = h > 0.001 ? { i: 0, h, alto: 0.085 } : null; for (const c of [M1, M2]) c.pr.position.y = 0.15 + h * 0.085 + max(0, (S.sill || 0.2) - 0.17) * smooth(0, 0.12, h); };
  m.junto(m.falas([[BET, 'Pneus carecas numa fuga, não. Vamos trocar as quatro.'], [BET, 'Eu trato deste lado, tu ficas com o de lá.']])); m.junto(doOutroLado(m, v, -s, aro));
  // Dar à bomba: a alavanca desce e sobe, e o carro sobe um bocado de cada vez
  const bomba = async (sobe, N = 5) => guiado(m, async G => {
    const a = pes(v, s, 0, 1.0); L.ve(ponto(v, s * 2.7, 1.35, -2.5), ponto(v, s * 0.75, 0.5, 0.1), 42, { ate: ponto(v, s * 2.5, 1.2, -2.2), seg: 5 }); await vaiPara(m, G, a, rumo, 1.4, 4); let t = 0, n = -1; const T = sobe ? N * 0.62 : 1.9;
    G.apos = (b, dt) => { t += dt; eixos(b); const w = smooth(0, 0.4, t) * (1 - smooth(T + 0.35, T + 0.75, t)), q = max(0, t - 0.35), f = sobe ? 0.5 - 0.5 * cos(min(q, T - 0.35) / 0.62 * PI * 2) : 0.4 * smooth(0, 0.5, q), an = lerp(1.12, 0.62, f), h = sobe ? smooth(0, T - 0.35, q) : 1 - smooth(0.3, 1.5, q); M1.cb.rotation.x = -an; poeAlto(h); const i = floor(q / 0.62); if (sobe && i !== n && q < T - 0.35) { n = i; g.audio.ruido?.('o_chave', 0.3); g.audio.burst?.(0.08, 500, 260, 0.08, 'lowpass', 0.8); } noCorpo(b, POSE.mexe, w * 0.25, 0, 0.3); inclina(b, w * (0.42 + 0.2 * f)); M1.cb.updateWorldMatrix(true, false); for (const l of [1, -1]) { A.set(-l * 0.022, 0.012, 0.76 - (l > 0 ? 0.1 : 0)).applyMatrix4(M1.cb.matrixWorld); mao(b, l > 0 ? 'E' : 'D', A, w, P.copy(BAIXO).addScaledVector(F, 0.3), D.copy(F).addScaledVector(E, -l * 0.55), 0.55, true); } }; await m.espera(() => t > T + 0.75);
  });
  /* a câmara fica num canto da oficina enquanto se leva e traz: atrás das costas batia no carro */ const mp = pes(v, s, 0, 0.75), canto = () => L.segue([34.6, 2.25, 167.2], 46); await m.usa(mp, 'Levantar o carro', 0, { r: 1.5, alt: 1.1, txt: 'Levanta o carro com o macaco' }); m.obj(''); await bomba(true); canto(); poeAlto(1); K.alto = true; const cz = m.coisa(CRUZ, 0, -5, 0); cz.visible = false;
  for (let i = 0; i < 2; i++) {
    const k = minhas[i], qual = i ? 'da frente' : 'de trás', c = cubo(v, k, V()), plano = (h = 1.15) => L.ve(ponto(v, s * 2.25, h, k.z - 1.8), ponto(v, s * (S.W / 2 + 0.15), 0.6, k.z), 45, { ate: ponto(v, s * 2.1, h - 0.1, k.z - 1.55), seg: 7 }), ao = pes(v, s, k.z, 0.52);
    const aperta = (sent, N = 3.2) => guiado(m, async G => { plano(); await vaiPara(m, G, ao, rumo, 1.3, 3.5); let t = 0; const face = V().copy(c).addScaledVector(fora, S.tw / 2); G.apos = (b, dt) => { t += dt; const w = smooth(0, 0.45, t) * (1 - smooth(N, N + 0.4, t)); ajoelha(b, smooth(0, 0.4, t) * (1 - smooth(N + 0.1, N + 0.5, t))); eixos(b); chave(b, w, cz, face, fora, max(0, t - 0.35), sent, somChave(g)); }; await m.espera(() => t > N + 0.5); cz.visible = false; });
    await m.usa(ao, 'Desapertar as porcas', 0, { r: 1.25, alt: 0.9, txt: `Desaperta as porcas da roda ${qual}` }); m.obj(''); await aperta(-1);
    // Puxa a roda para fora com as duas mãos e assenta-a no chão, à frente do cubo
    const velha = rodaSolta(m, k.aro || S.aro, S), alvo = V().copy(c).addScaledVector(fora, 0.36); alvo.y = G0 + S.R; const naRoda = (b, r, w) => { for (const l of [1, -1]) mao(b, l > 0 ? 'E' : 'D', A.copy(r.position).addScaledVector(E, l * S.R * 0.95).addScaledVector(CIMA, S.R * 0.2), w, P.copy(E).multiplyScalar(-l).addScaledVector(F, 0.2), D.copy(F).addScaledVector(CIMA, 0.25), 0.5, true); };
    await pede(m, 'tira' + i, 'Tirar a roda'); cubo(v, k, velha.position, velha.quaternion); k.fora = true; await guiado(m, async G => { let t = 0, som = 0; const de = velha.position.clone(), x0 = p.pos.x, z0 = p.pos.z; G.vai(ao.x, ao.z, rumo, 0.6); G.apos = (b, dt) => { t += dt; const u = smooth(0.55, 1.35, t), w = smooth(0, 0.42, t) * (1 - smooth(1.5, 1.85, t)); velha.position.lerpVectors(de, alvo, u); velha.position.y = lerp(de.y, alvo.y, smooth(0.6, 1, u)); if (u > 0.05) G.cola(lerp(x0, x0 + fora.x * 0.34, u), lerp(z0, z0 + fora.z * 0.34, u), rumo, u < 1 ? 0.25 : 0); if (u > 0.98 && !som) { som = 1; g.audio.ruido?.('o_pneu', 0.5); } ajoelha(b, smooth(0, 0.4, t) * (1 - smooth(1.55, 1.95, t))); eixos(b); naRoda(b, velha, w); }; await m.espera(() => t > 1.95); }); canto();
    await m.pega(velha, { rumo }); const lg = vago(i); await m.poe(lg, { texto: 'Pousar a roda velha', txt: 'Põe a roda velha no suporte', r: 1.5, alt: 0.8 }); g.audio.ruido?.('o_pneu', 0.35); const nova = novas[i]; await m.pega(nova, { texto: 'Pegar na roda nova', txt: 'Pega numa roda nova', r: 1.5, alt: 0.8, rumo: 0 });
    const ch = V().copy(c).addScaledVector(fora, 0.36); await m.poe({ x: ch.x, y: G0 + S.R, z: ch.z, yaw: yawFora(fora.x, fora.z), rumo }, { texto: 'Encaixar a roda', txt: `Leva a roda nova ao cubo ${qual}`, r: 1.5, alt: 0.9 }); m.obj(''); plano();
    await guiado(m, async G => { let t = 0, som = 0; const de = nova.position.clone(), a = pes(v, s, k.z, 0.86); await vaiPara(m, G, a, rumo, 1, 2); G.apos = (b, dt) => { t += dt; const u = smooth(0.5, 1.4, t); nova.position.lerpVectors(de, c, u); nova.position.y = lerp(de.y, c.y, smooth(0, 0.45, u)); G.cola(a.x - fora.x * 0.3 * u, a.z - fora.z * 0.3 * u, rumo, u > 0.02 && u < 1 ? 0.25 : 0); if (u >= 1 && !som) { som = 1; g.audio.ruido?.('o_pneu', 0.5); } ajoelha(b, smooth(0, 0.4, t) * (1 - smooth(1.6, 2, t))); eixos(b); naRoda(b, nova, smooth(0, 0.42, t) * (1 - smooth(1.5, 1.85, t))); }; await m.espera(() => t > 1.75); }); k.aro = aro; k.fora = false; nova.visible = false;
    await pede(m, 'aperta' + i, 'Apertar as porcas'); await aperta(1, 2.6); canto(); if (!i) m.junto(m.fala(BET, 'Boa mão! Se o assalto falhar, tens aqui emprego.'));
  }
  if (!K.pronto) { m.obj('Espera que o Tio Beto acabe do lado dele'); await m.espera(() => K.pronto); } await m.usa(mp, 'Baixar o carro', 0, { r: 1.5, alt: 1.1, txt: 'Baixa o carro' }); m.obj(''); await bomba(false); poeAlto(0); L.solta(); for (const c of [M1, M2]) c.visible = false; for (const r of novas) r.visible = false; v.lock = null; m.d.rodas = 1;
}

// ---------- 6. O depósito ----------
// O bocal fica na chapa, atrás da roda de trás. Procura-se na malha, para a tampa não ficar no ar
function bocal(m, v, s) { const S = v.S, z = S.zr - min(0.52, (S.L / 2 + S.zr) * 0.62), y = (S.deck?.[1]?.[1] || 0.9) * 0.84; v.mesh.updateWorldMatrix(true, true); const de = V(s * (S.W / 2 + 0.6), y, z).applyMatrix4(v.mesh.matrixWorld), n = V(-s, 0, 0).transformDirection(v.mesh.matrixWorld), rc = new THREE.Raycaster(de, n, 0.1, 1.2); let x = S.W / 2 - 0.03; try { const h = rc.intersectObject(v.mesh, true)[0]; if (h) x = S.W / 2 + 0.6 - h.distance; } catch { /* sem malha à mão: fica à largura do carro */ } return V(s * x, y, z); }
async function deposito(m) {
  const K = cena(m), g = m.g, L = K.L, v = K.v, S = v.S, o = oficina(m), s = lado(v), fora = v.world(A.set(s, 0, 0), V()).sub(v.pos).normalize(), rumo = rumoAo(v, s), b0 = bocal(m, v, s), bid = o.bidao, boca = m.coisa(g2 => { g2.m = new THREE.Matrix4().makeRotationZ(-PI / 2); g2.lathe(0, 0, [[0.052, -0.004], [0.052, 0.008], [0.04, 0.01], [0.036, 0.002], [0.001, 0.001]], 16, FERRO); g2.lathe(0, 0, [[0.035, 0.0025], [0.001, 0.0025]], 14, PRETO); g2.m = null; }, 0, 0, 0);
  v.mesh.add(boca); boca.position.copy(b0); boca.rotation.y = s < 0 ? PI : 0; m.junto(m.fala(BET, 'Falta-lhe de beber. O bidão está ali ao lado das rodas.')); await m.pega(bid, { texto: 'Pegar no bidão', txt: 'Pega no bidão da gasolina', r: 1.6, alt: 0.8 }); const pe = pes(v, s, b0.z, 0.92); await m.usa(pe, 'Encher o depósito', 0, { r: 1.3, alt: 1.2, txt: 'Leva o bidão ao depósito do carro' }); m.obj('');
  m.maos.larga(); m.peso = null; const T = 6.2, p0 = bid.position.clone(), q0 = bid.quaternion.clone(), tip = V(0.235, 0.535, 0), f0 = V(); L.ve(ponto(v, s * 2.7, 1.5, b0.z - 1.5), ponto(v, s * (S.W / 2 + 0.4), 1.1, b0.z + 0.05), 46, { ate: ponto(v, s * 2.3, 1.42, b0.z - 1.55), seg: 6 });
  await guiado(m, async G => {
    let t = 0, som = 0; G.vai(pe.x, pe.z, rumo, 1); f0.copy(b0).applyMatrix4(v.mesh.matrixWorld).addScaledVector(fora, 0.02); G.apos = (b, dt) => {
      t += dt; eixos(b); const e = smooth(0.35, 1.1, t) * (1 - smooth(T - 1, T - 0.3, t)), n0 = smooth(0, 0.4, t), a = (lerp(0.2, 0.95, smooth(0.6, 1.5, t)) + 0.32 * smooth(1.5, T - 1.2, t)) * e; X.copy(F).multiplyScalar(cos(a)).addScaledVector(CIMA, -sin(a)); Y.copy(CIMA).multiplyScalar(cos(a)).addScaledVector(F, sin(a)); Z.crossVectors(X, Y); QA.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); B.copy(f0).sub(C.copy(tip).applyQuaternion(QA)); C.set(pe.x, b.root.position.y + 0.78, pe.z).addScaledVector(F, 0.36); if (n0 < 1) { C.lerpVectors(p0, C, n0); QA.slerpQuaternions(q0, QA, n0); } bid.position.lerpVectors(C, B, e); bid.quaternion.copy(QA); bid.updateMatrixWorld(true); inclina(b, 0.24 * e);
      mao(b, 'D', A.set(-0.05, 0.49, 0).applyMatrix4(bid.matrixWorld), 1, P.copy(BAIXO).addScaledVector(F, 0.15), D.copy(F).addScaledVector(E, 0.5), 0.5, true); mao(b, 'E', A.set(-0.15, 0.03, 0).applyMatrix4(bid.matrixWorld), 1, P.copy(CIMA).addScaledVector(F, 0.4), D.copy(F).addScaledVector(E, -0.4), 0.5, true);
      const k = smooth(1.2, T - 1.1, t); g.hud.race(null, null, null, k, 'Depósito'); if (k > 0 && k < 1 && (som -= dt) < 0) { som = 0.34; g.audio.burst?.(0.2, 420 + k * 380, 240 + k * 260, 0.11, 'lowpass', 1.1); }
    }; await m.espera(() => t > T); g.hud.race();
  }); L.segue([33.6, 2.3, 167.4], 46); m.leva(bid, 'maos'); await m.poe({ x: 27.4, y: K.q.y, z: 164.9, yaw: 0 }, { texto: 'Pousar o bidão', txt: 'Põe o bidão no sítio', r: 1.6, alt: 0.8 }); L.solta(); m.d.cheio = 1;
}

// ---------- 7. O saco muda de carro ----------
async function bagageira(m) {
  const K = cena(m), van = K.van, v = K.v; m.junto(m.fala(DED, 'O saco! Ficou na minha carrinha. Traz isso para aqui.')); await m.tira(van, K.saco, { texto: 'Tirar o saco', txt: 'Vai buscar o saco à carrinha do Dedé', r: 1.7, alt: 1.2 }); await m.guarda(v, { texto: 'Guardar o saco na mala', txt: 'Guarda o saco na mala do carro da fuga', r: 1.6, alt: 1.2 }); m.obj('');
}

// ---------- 8. O plano à mesa ----------
async function plano(m) {
  const K = cena(m), { L, S, q } = K, g = m.g, o = oficina(m), v = K.v, e = beto(m), dd = dede(m), y = q.y; m.junto(m.fala(BET, 'Agora a cabeça. Anda cá à mesa.')); const vem = Promise.all([m.anda(e, TX - 0.25, TZ - 0.74, { v: 1.9, r: 0.18, yaw: SUL, face: false }), m.anda(dede(m), TX + 1.02, TZ - 0.72, { v: 1.9, r: 0.3, yaw: -0.75, face: false })]); m.junto(vem);
  const [bx, bz] = BANCOS[0]; await m.usa({ x: bx, y, z: bz }, 'Sentar à mesa', 0, { r: 1.4, alt: 1, txt: 'Senta-te à mesa' }); m.obj(''); const ld = m.p.pos.x > bx ? 1 : -1; let mv = null, quem = null, fala = 0; const fp = new Fita(), fb = new Fita(), fd = new Fita(), PC = V(), HB = V(), HD = V();
  L.ve([TX - 2.1, 1.85, TZ + 1.7], [TX + 0.05, 0.86, TZ - 0.05], 42, { ate: [TX - 1.9, 1.78, TZ + 1.75], seg: 12 }); await S.senta({ x: bx, z: bz, y, h: 0.44, yaw: PI, px: bx + ld * 0.46, pz: bz + 0.1 }, (b, dt) => { if (mv) mv.passo(b, dt); fp.passo(b, dt, mv && !mv.feito ? A.copy(mv.o.position) : quem === DED ? HD : HB.y ? HB : null); });
  await m.espera(() => hypot(e.pos.x - TX + 0.25, e.pos.z - TZ + 0.74) < 0.4 || e.gone); e.yaw = SUL; dd.yaw = -0.75; // O Tio Beto apoia-se na mesa com as duas mãos
  const apoia = (b, dt) => { inclina(b, 0.34); eixos(b); b.root.updateMatrixWorld(true); b.bones[4].getWorldPosition(HB); m.p.b.bones[4].getWorldPosition(PC); fb.passo(b, dt, quem && quem !== BET ? PC : mv && !mv.feito ? mv.o.position : PC, 0); for (const l of [1, -1]) mao(b, l > 0 ? 'E' : 'D', A.set(e.pos.x + l * 0.27, y + TAMPO + 0.012, TZ - 0.4), 1, P.copy(BAIXO), D.copy(F).addScaledVector(E, l * 0.3), 0.4, true); }, olhaD = (b, dt) => { b.bones[4].getWorldPosition(HD); m.p.b.bones[4].getWorldPosition(PC); fd.passo(b, dt, quem === BET ? HB : PC, quem === DED ? 1 : 0); }; e.aposPose = apoia; dd.aposPose = olhaD; m.noFim(() => { for (const [k, f] of [[e, apoia], [dd, olhaD]]) if (k.aposPose === f) k.aposPose = null; });
  const falas = async T => { for (const [a, t] of T) { quem = a; try { await m.fala(a, t); } finally { quem = null; } } }, mesa = () => L.ve([TX + 0.95, 1.95, TZ + 1.45], [TX + 0.12, 0.78, TZ + 0.1], 33, { ate: [TX + 0.85, 1.9, TZ + 1.4], seg: 8, dura: 0.01 }), eles = () => L.ve([TX - 0.75, 1.42, TZ + 1.5], [TX + 0.3, 1.18, TZ - 0.8], 40, { ate: [TX - 0.65, 1.4, TZ + 1.4], seg: 9, dura: 0.01 });
  eles(); await falas([[BET, 'Isto é a planta do Banco da Baía. Não perguntes.'], [BET, 'Tu estiveste lá. Mostra-me o que viste.']]);
  const marca = async (i, txt, bx2, bz2, d) => { mesa(); await pede(m, 'tampa' + i, txt); const [x, z] = noPlano(bx2, bz2); mv = new Muda(o.tampas[i], V(x, y + TAMPO + 0.004, z), { seg: 1.9, alto: 0.07, topo: 0.014, dobra: 0.12, aoLargar: () => g.audio.burst?.(0.04, 1900, 900, 0.09, 'bandpass', 1) }); await m.espera(() => mv.feito); await falas(d); };
  await marca(0, 'Marcar o guarda', 1.9, 10.1, [['Tu', 'Um guarda, sempre à porta.'], [BET, 'Só um? Andam confiados.']]); await marca(1, 'Marcar a câmara', 2.9, 3.9, [['Tu', 'Uma câmara, por cima dos guichés.'], [DED, 'Essa vê tudo. Menos quem lhe dá as costas.']]); await marca(2, 'Marcar a portinhola', 5.9, 3.0, [['Tu', 'A portinhola, ao fundo.'], [DED, 'A Lueji abre-a por dentro. E a caixa 17 é ao fundo.']]);
  eles(); await falas([[BET, 'Agora diz-me: como é que entramos?']]); const r = await m.escolha('assalto', null, BET, ['Pensa bem, que isto já não se muda.'], [{ t: 'À bruta: máscaras, armas à vista e tudo rápido.', v: 'bruta' }, { t: 'Pela calada: farda da manutenção, sem alarido.', v: 'calada' }]); m.d.modo = r;
  await falas(r === 'bruta' ? [[DED, 'Dois minutos lá dentro. Nem mais um.'], [BET, 'Então leva o berbequim. O cofre não abre com conversa.']] : [[DED, 'Farda? Eu fico bem de farda.'], [BET, 'Estão no balcão. E anda como quem vai trabalhar à segunda.']]); await pede(m, 'levanta', 'Levantar da mesa'); L.solta(); await S.levanta(); e.aposPose = null; dd.aposPose = null; if (e._b) for (const l of ['E', 'D']) maoLivre(e._b, l);
  /* os dois vão ter à traseira do carro, para a despedida */ m.junto(m.anda(e, 26.5, 163.3, { v: 1.4, r: 0.3, yaw: 2.6 })); m.junto(m.anda(dede(m), 27.7, 164.1, { v: 1.4, r: 0.3, yaw: 2.9 })); const x = r === 'bruta' ? o.berb : o.farda; await m.pega(x, { texto: r === 'bruta' ? 'Pegar no berbequim' : 'Pegar nas fardas', txt: r === 'bruta' ? 'Pega no berbequim, no balcão' : 'Pega nas fardas, no balcão', r: 1.7, alt: 1.3, rumo: LESTE }); await m.guarda(v, { texto: 'Guardar na mala', txt: 'Guarda isso na mala do carro da fuga', r: 1.6, alt: 1.2 }); m.obj('');
  m.olha(e, m.p); m.olha(dd, m.p); if (hypot(m.p.pos.x - 28, m.p.pos.z - 161) < 2.5) L.ve([25.6, 1.72, 158.9], [27.3, 1.22, 162.9], 44, { ate: [25.7, 1.66, 159.3], seg: 8 }); await m.falas([[BET, 'O carro dorme cá. Amanhã às dez, banco.'], [DED, 'Dorme bem. Eu não prego olho.']]); L.solta();
}

// ---------- Os recomeços: tudo no sítio, sem repetir o que já se viu ----------
const dia = m => { const h = m.g.sky.hour; m.hora(h > 7 && h < 17 ? h : 9.5); };
const noPorto = m => { dia(m); const a = kotaRua(m), v = carrinha(m, a), p = v.world(V(-v.S.W / 2 - 1.1, 0, 0.6), V()); return { a, v, p }; };
const naOficina = (m, { saco = true, dentro = true, rodas = false, mala = false } = {}) => {
  dia(m); const K = cena(m), X = montra(m); carrinha(m, { ...VAN, yaw: LESTE }); dede(m, { x: 25.4, z: 168.6, yaw: OESTE }); if (dentro) { const t = K.tipo = CARROS[m.d.carro] ? m.d.carro : 'kota', v = K.v = X[t]; m.mod.esc.carro = t; v.teleport(CARRO.x, m.chao(CARRO.x, CARRO.z) + 0.1, CARRO.z, LESTE); v.ctl.hand = 1; if (rodas) for (const k of v.wheels) k.aro = CARROS[t].aro; } if (saco) K.saco = m.jaNoCarro(mala ? K.v : K.van, m.coisa(SACO, 0, 0, 0)); return K;
};
export const passos = [
  { nome: 'A carrinha do Dedé', faz: porto },
  { nome: 'A encomenda', prepara: m => { const { a, p } = noPorto(m); m.poeJogador(p.x, p.z, a.yaw - PI / 2); dede(m, { x: p.x + 1, z: p.z + 1 }); kota(m); }, faz: saco },
  { nome: 'A caminho da oficina', prepara: m => { const { a, p } = noPorto(m); m.poeJogador(p.x, p.z, a.yaw); dede(m, { x: p.x + 1, z: p.z + 1 }); }, faz: volta },
  { nome: 'O carro da fuga', prepara: m => { m.poeJogador(17.5, 171.6, 2.6); naOficina(m, { dentro: false }); }, faz: escolhe },
  { nome: 'As rodas', prepara: m => { m.poeJogador(33.5, 163.6, -2.4); naOficina(m); }, faz: rodas },
  { nome: 'O depósito', prepara: m => { m.poeJogador(31, 163.4, OESTE); naOficina(m, { rodas: true }); }, faz: deposito },
  { nome: 'O saco', prepara: m => { m.poeJogador(27.5, 163.5, OESTE); naOficina(m, { rodas: true }); }, faz: bagageira },
  { nome: 'O plano', prepara: m => { m.poeJogador(27.2, 162.5, LESTE); naOficina(m, { rodas: true, mala: true }); }, faz: plano },
];
