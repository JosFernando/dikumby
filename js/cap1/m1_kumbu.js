// Capítulo 1, missão 1: «O kumbu das vizinhas». Uma noite no luando, banho de balde, mata-bicho com a Mamã Joaquina, boleia do Dedé
// e uma visita ao Banco da Baía com olhos de ver. Nada se salta: cada coisa pega-se, leva-se e pousa-se à vista, e o tempo passa
// no céu com quem joga deitado. O banho é sempre de calções (ou calções e top). Pontos em coordenadas do quintal (js/mod/quintal.js).
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { fogareiro } from '../gente/moveis.js';
import { mao, maoLivre } from '../gente/maos.js';
import { gesto, inclina } from '../gente/gestos.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { Banho, malha as peca } from '../casas/banho.js';
import { quintal, rua, diz } from '../trilhos/comum.js';
import { comprometido } from '../missoes/golpe.js';
import { passeia, paraSala, semFicarDentro } from '../missoes/luz_ajuda.js';
import { PORTA, S0, senha as painel } from '../missoes/golpe_sala.js';
import { el } from '../nucleo.js';
import { clamp, lerp, smooth } from '../util.js';
import { Boca, Boleia, Esteira, LUANDO, Planos, Sono, V, desenrola, guiado, pede, sentaPessoa, serve, Fita, traz, vaiPara } from './cenas.js';
const { sin, cos, atan2, hypot, PI, min, max, abs } = Math, SUL = PI, OESTE = -PI / 2, LESTE = PI / 2;
const JOA = 'Mamã Joaquina', DED = 'Dedé', LUE = 'Lueji', ALT = 'Altifalante';
const A = V(), B = V(), P = V(), D = V(), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), FRENTE = V(0, 0, 1);

// ---------- As coisas do quintal ----------
const E0 = col('#7d8489'), LATA = col('#aab1b5');
const chaleira = (g, x, y, z) => { g.lathe(x, z, [[0.001, y], [0.095, y], [0.105, y + 0.03], [0.1, y + 0.1], [0.05, y + 0.14], [0.001, y + 0.145]], 14, LATA, [0, 0.5, 0, 0]); g.sphere(x, y + 0.155, z, 0.014, 0.014, 0.014, col('#23262b'), null, 7, 5); g.tube([[x + 0.09, y + 0.05, z], [x + 0.14, y + 0.08, z], [x + 0.17, y + 0.13, z]], 0.014, 6, LATA); g.tube([[x - 0.06, y + 0.12, z], [x - 0.05, y + 0.21, z], [x + 0.05, y + 0.21, z], [x + 0.06, y + 0.12, z]], 0.008, 5, col('#23262b')); };
// Balde aberto, com asa. A água é outra malha, que sobe e desce
const BALDE = g => { const c = col('#c8391f'), e = shade('#c8391f', 0.72); g.lathe(0, 0, [[0.001, 0], [0.108, 0], [0.152, 0.295], [0.157, 0.3], [0.143, 0.3], [0.1, 0.014]], 18, c); g.lathe(0, 0, [[0.1, 0.014], [0.001, 0.014]], 18, e); for (const s of [-1, 1]) g.box(s * 0.155 - 0.008, 0.262, -0.014, s * 0.155 + 0.008, 0.288, 0.014, e); g.tube([[-0.158, 0.275, 0], [-0.166, 0.215, 0.06], [-0.1, 0.19, 0.135], [0, 0.18, 0.158], [0.1, 0.19, 0.135], [0.166, 0.215, 0.06], [0.158, 0.275, 0]], 0.0045, 5, col('#c9ced1')); };
const AGUA = g => g.lathe(0, 0, [[1, 0], [0.7, 0.002], [0.001, 0]], 18, col('#7fb4c8'), [0, 0.6, 0, 0]);
// Tabuleiro com a garrafa de chá e o prato; o pão e as canecas são malhas soltas
const TAB = { w: 0.23, d: 0.17 }, TABULEIRO = g => { const c = col('#2f7f86'), e = shade('#2f7f86', 0.8); g.box(-TAB.w, 0, -TAB.d, TAB.w, 0.008, TAB.d, c, null, true); for (const s of [-1, 1]) { g.box(s * TAB.w - 0.007, 0.004, -TAB.d, s * TAB.w + 0.007, 0.026, TAB.d, e); g.box(-TAB.w, 0.004, s * TAB.d - 0.007, TAB.w, 0.026, s * TAB.d + 0.007, e); } g.lathe(-0.155, -0.075, [[0.001, 0.008], [0.046, 0.008], [0.048, 0.02], [0.048, 0.19], [0.03, 0.215], [0.03, 0.225], [0.001, 0.226]], 14, col('#c8391f'), [0, 0.4, 0, 0]); g.lathe(-0.155, -0.075, [[0.034, 0.215], [0.036, 0.262], [0.03, 0.27], [0.001, 0.271]], 14, col('#efe8d8')); g.lathe(-0.155, -0.075, [[0.0488, 0.07], [0.0488, 0.13]], 14, col('#efe8d8')); g.lathe(-0.02, 0.055, [[0.001, 0.011], [0.055, 0.011], [0.088, 0.024], [0.084, 0.027], [0.055, 0.016], [0.001, 0.016]], 16, col('#efece4'), [0, 0.4, 0, 0]); };
// Pão ao comprido em z e caneca de pé em y, com a asa para +z, ambos com o centro na origem (é assim que a boca lhes pega)
const PAO = g => { g.sphere(0, 0, 0, 0.036, 0.03, 0.1, col('#c98a43'), null, 14, 10); for (const z of [-0.05, 0, 0.05]) { g.m = new THREE.Matrix4().makeRotationY(0.5).setPosition(0, 0.0245 - abs(z) * 0.06, z); g.sphere(0, 0, 0, 0.026, 0.006, 0.008, col('#e6b877'), null, 8, 5); g.m = null; } };
const CANECA = cor => g => { const c = col(cor); g.lathe(0, 0, [[0.001, -0.044], [0.037, -0.044], [0.042, -0.036], [0.042, 0.042], [0.0435, 0.044], [0.038, 0.044], [0.037, -0.03]], 16, c, [0, 0.4, 0, 0]); g.lathe(0, 0, [[0.0375, 0.022], [0.001, 0.022]], 16, col('#8a4a1c')); g.tube([[0, 0.026, 0.04], [0, 0.022, 0.066], [0, -0.012, 0.066], [0, -0.022, 0.04]], 0.0055, 6, c); };
const PAPEL = g => { g.box(-0.035, 0, -0.002, 0.035, 0.1, 0.002, col('#f7f4ea'), null, true); g.box(-0.024, 0.06, 0.002, 0.024, 0.085, 0.0026, col('#2b3f8f')); g.box(-0.024, 0.04, 0.002, 0.024, 0.046, 0.0026, col('#9a968a')); g.box(-0.024, 0.024, 0.002, 0.012, 0.03, 0.0026, col('#9a968a')); };
const BILHETE = g => { g.box(-0.05, 0, -0.035, 0.05, 0.004, 0.035, col('#f7f4ea'), null, true); for (const z of [-0.018, 0, 0.018]) g.box(-0.036, 0.004, z - 0.002, z ? 0.03 : 0.014, 0.0046, z + 0.002, col('#2b3f8f')); };
const FOGO = [-2.55, -0.16], CAIXOTE = [-1.98, -0.42], ROLO = [-1.28, -0.79], BAL = [3.98, -0.11], LEITO = [0.09, 0.55];

// O que está no quintal enquanto a Mamã Joaquina lá estiver: fogareiro com a chaleira, caixote, luando enrolado e balde
export function cenario(g) {
  const q = g.n.m.quintal.meu, L = [], poe = (f, x, z) => { const b = new GB(); f(b); const m = new THREE.Mesh(b.build(), g.M.prop), a = q.em(x, z); m.position.set(a.x, q.y, a.z); m.rotation.y = q.yaw; m.castShadow = m.receiveShadow = true; g.scene.add(m); L.push(m); return m; }; g.n.m.quintal.t = 0;
  poe(b => { fogareiro(b, 0, 0); chaleira(b, 0, 0.285, 0); }, ...FOGO); poe(b => { const c = '#a9814f'; b.box(-0.27, 0, -0.18, 0.27, 0.5, 0.18, shade(c, 0.6), null); for (const y of [0.02, 0.19, 0.36]) for (const s of [-1, 1]) { b.box(-0.275, y, s * 0.185 - 0.006, 0.275, y + 0.12, s * 0.185 + 0.006, col(c)); b.box(s * 0.275 - 0.006, y, -0.185, s * 0.275 + 0.006, y + 0.12, 0.185, shade(c, 0.9)); } b.box(-0.285, 0.49, -0.195, 0.285, 0.51, 0.195, shade(c, 1.12)); }, ...CAIXOTE);
  const C = { rolo: poe(LUANDO.rolo, ...ROLO), balde: poe(BALDE, ...BAL), tira() { const f = g.fx.extra, i = f ? f.indexOf(fumo) : -1; if (i >= 0) f.splice(i, 1); for (const m of L) { m.removeFromParent(); m.geometry.dispose(); } } }, f0 = q.v(FOGO[0] + 0.17, 0.43, FOGO[1]); let r = 0; const fumo = (n, dt) => { if ((r += dt * 5) < 1) return; r = 0; if (hypot(f0.x - g.focus.x, f0.z - g.focus.z) > 26) return; n.add({ x: f0.x, y: f0.y, z: f0.z, vx: 0.03, vy: 0.32, vz: 0.02, l: 1.4, s0: 0.03, s1: 0.16, r: 0.92, g: 0.94, b: 0.95, a: 0.2, grav: -0.05, drag: 0.4 }); }; (g.fx.extra ||= []).push(fumo); return C;
}

// ---------- O que todos os passos usam ----------
const cena = m => m.cap ||= (() => { const q = quintal(m); if (m.g.sky.weather !== 'limpo') m.tempo('limpo'); return { q, L: new Planos(m, q), S: new Sono(m), boca: new Boca(m.g), C: m.q.monta ||= cenario(m.g) }; })();
const joaquina = (m, x = -2.45, z = 0.42, w = 0.85) => { const K = cena(m), q = K.q; if (K.e && !K.e.gone) return K.e; if (m.quem && !m.quem.gone) return K.e = m.quem; const a = q.em(x, z); return K.e = m.pessoa('mama5', a.x, a.z, q.yaw + w, { nome: JOA, y: q.y }); };
const poeMe = (m, x, z, w) => { const q = cena(m).q, a = q.em(x, z); m.poeJogador(a.x, a.z, q.yaw + w, q.y); };
// A pôr a mesa ou a mexer na chaleira, de costas para quem toma banho
const cozinha = (m, e, on = true) => { const K = cena(m), q = K.q; if (!on) { e.gesto(0, 0); return; } const f = q.em(...FOGO); e.face = false; e.yaw = atan2(f.x - e.pos.x, f.z - e.pos.z); e.gesto(POSE.mexe, 1e9); };

// ---------- 1. A noite no luando ----------
async function noite(m) {
  const K = cena(m), { q, L, S } = K, g = m.g, dia = g.sky.hour >= 4.5 && g.sky.hour < 12, e = joaquina(m), r0 = q.em(...ROLO); g.sky.so(); Banho.prepara(g);
  const rolo = m.coisa(LUANDO.rolo, r0.x, q.y, r0.z, { yaw: q.yaw }); if (K.C) K.C.rolo.visible = false; m.noFim(() => { if (m.q.monta) m.q.monta.rolo.visible = true; });
  m.obj('Pega no luando, ao pé da parede'); m.junto(m.falas([[JOA, dia ? 'O banco só abre às oito. Descansa um bocado.' : 'Lá dentro está um forno. Dorme cá fora, ao fresco.'], [JOA, 'Estende o luando. Eu trato do mata-bicho.']])); await m.pega(rolo, { texto: 'Pegar no luando', txt: 'Pega no luando, ao pé da parede', r: 1.6, alt: 0.7 });
  const o = q.em(...LEITO); await m.poe({ x: o.x, y: q.y, z: o.z, yaw: q.yaw + PI / 2 }, { texto: 'Pousar o luando', txt: 'Leva o luando para o meio do quintal', r: 1.5, alt: 0.7 }); m.tiraCoisa(rolo); m.obj('');
  const es = K.es = new Esteira(m, { x: o.x, y: q.y, z: o.z }, q.yaw + PI / 2); L.ve([2.75, 1.25, 2.5], [0.9, 0.35, 0.5], 46, { ate: [2.2, 1.1, 2.75], seg: 4, cine: true }); await desenrola(m, es); L.solta();
  const c = q.em(LEITO[0] + LUANDO.comp / 2, LEITO[1]); await m.usa({ x: c.x, y: q.y, z: c.z }, 'Deitar no luando', 0, { r: 1.7, alt: 0.6, txt: 'Deita-te no luando' }); m.obj(''); cozinha(m, e);
  L.ve([3.0, 1.5, 3.0], [0.9, 0.62, 0.45], 46, { dura: 0.01, cine: true }); if (!await S.deita(es)) { L.solta(); return; } /* deitado, com o céu por cima: é nele que se vê a noite a passar */ L.ve([0.55, 1.05, -0.74], [1.5, 0.34, 1.9], 62, { ate: [0.75, 0.95, -0.74], olhaAte: [1.75, 0.5, 1.9], seg: 11, dura: 0.01, cine: true, livre: true }); m.junto(m.fala(JOA, dia ? 'Fecha os olhos. Eu acordo-te.' : 'Dorme bem. Amanhã falamos do kumbu.'));
  await S.dorme(dia ? g.sky.hour + 0.7 : 6.75, dia ? 5 : 10, { galo: !dia }); m.obj(''); await m.fala(JOA, dia ? 'Pronto, já descansaste. Vai tomar banho.' : 'Acorda, que o sol já nasceu! Vai tomar banho.'); await S.levanta(); L.solta(); es.serve(false);
}

// ---------- 2. O banho de balde ----------
// Um balde com água: nivel(0 a 1)
function faz(m, K, a, cheio) { const g = m.g, b = m.coisa(BALDE, a.x, a.y, a.z, { yaw: K.q.yaw }), G = new GB(); AGUA(G); const w = new THREE.Mesh(G.build(), g.M.prop), c = peca(g, 'caneca'); b.add(w); b.add(c); c.position.set(0.03, 0.2, 0.02); c.rotation.set(0.5, 0.7, -0.35); b.nivel = k => { w.visible = k > 0.02; const y = 0.02 + 0.23 * k; w.position.y = y; w.scale.set(0.1 + y * 0.143, 1, 0.1 + y * 0.143); }; b.nivel(cheio); b.caneca = c; c.visible = cheio > 0.5; if (K.C) K.C.balde.visible = false; m.noFim(() => { if (m.q.monta) m.q.monta.balde.visible = true; }); return b; }
// Enche-se à caneca, do tambor para o balde
async function enche(m, K, b) {
  const { q, L } = K, g = m.g, som = (...a) => g.audio.burst?.(...a), tam = q.v(4.5, 0.84, -0.32), topo = V(b.position.x, q.y + 0.3, b.position.z), boia = peca(g, 'caneca'), T = new Banho(g, { chao: q.y, agua: topo, balde: true, fim: () => m.fim || g.dying }); boia.position.copy(q.v(4.5, 0.8, -0.34)); boia.rotation.set(0.35, 1, 0.2); g.scene.add(boia); m.noFim(() => boia.removeFromParent());
  // A mão vira a caneca por cima do balde
  const verte = (bo, w, t, T0) => { const k = smooth(0.1, 0.45, t / T0), y = bo.root.rotation.y; A.set(cos(y), 0, -sin(y)); P.copy(A).addScaledVector(CIMA, -0.75 * k); D.set(sin(y), 0, cos(y)).multiplyScalar(0.9).addScaledVector(A, 0.35).addScaledVector(CIMA, 0.1 - 0.45 * k); inclina(bo, 0.32 * w); noCorpo(bo, POSE.mexe, w * 0.35, 0, 0.3); B.copy(topo).addScaledVector(A, -0.1); B.y += 0.27; mao(bo, 'D', B, w, P, D, 0.7); };
  const jorro = () => { som(0.5, 1500, 380, 0.13, 'lowpass', 0.7); for (let i = 0; i < 26; i++) g.fx.smoke.add({ x: topo.x + (Math.random() - 0.5) * 0.06, y: topo.y + 0.2 - i * 0.004, z: topo.z + (Math.random() - 0.5) * 0.06, vx: 0, vy: -0.6 - i * 0.05, vz: 0, l: 0.3 + i * 0.012, s0: 0.035, s1: 0.05, r: 0.66, g: 0.83, b: 0.93, a: 0.8, grav: 9.8, drag: 0.1, floor: q.y + 0.1 }); };
  T.G.liga(); T.G.apos = (bo, dt) => T.passo(bo, dt); L.ve([2.35, 1.45, 1.5], [4.1, 0.75, -0.2], 44, { ate: [2.6, 1.3, 1.35], seg: 9, cine: true }); let n = 0; const s = q.em(4.38, 0.14);
  try {
    await T.anda(s.x, s.z, atan2(tam.x - s.x, tam.z - s.z), 1.5); const can = peca(g, 'caneca'); for (let i = 0; i < 3 && !m.fim; i++) { await T.faz('vai', i ? 0.8 : 1.05, { q: tam, em: 0.62, cola: true, meio: () => { boia.visible = false; T.mao(can, 0, -0.1, 0.03, -1.5); som(0.28, 900, 380, 0.12, 'lowpass', 0.7); g.fx.smoke.add({ x: tam.x, y: tam.y + 0.03, z: tam.z, vy: 0.5, l: 0.3, s0: 0.05, s1: 0.18, r: 0.85, g: 0.93, b: 0.98, a: 0.5, grav: 6 }); } }); let ja = 0; await T.faz(verte, 1.35, { cola: true, cada: k => { if (k > 0.36 && !ja) { ja = 1; jorro(); } b.nivel((n + smooth(0.4, 0.95, k)) / 3); } }); n++; }
    await T.faz('vai', 0.75, { q: V(topo.x, topo.y - 0.04, topo.z), em: 0.6, meio: () => { T.mao(null); b.caneca.visible = true; som(0.12, 700, 320, 0.08, 'lowpass', 0.7); } });
  } finally { T.mao(null); T.G.apos = null; T.G.larga(); for (const o of T.coisas) o.removeFromParent(); boia.removeFromParent(); } L.segue([1.7, 1.75, 2.9]); b.nivel(1); m.vivo();
}
async function banho(m) {
  const K = cena(m), { q, L } = K, g = m.g, e = joaquina(m), a = q.em(...BAL), tam = q.v(4.4, 0, -0.05); cozinha(m, e); Banho.prepara(g); const b = faz(m, K, { ...a, y: q.y }, 0);
  await m.usa({ x: tam.x, y: q.y, z: tam.z }, 'Encher o balde', 0, { r: 1.35, alt: 1.3, txt: 'Enche o balde no tambor da água' }); m.obj(''); await enche(m, K, b);
  await m.pega(b, { texto: 'Pegar no balde cheio', txt: 'Pega no balde', r: 1.6, alt: 0.8 }); const d = q.em(3.15, 0.55); await m.poe({ x: d.x, y: q.y, z: d.z, yaw: q.yaw }, { texto: 'Pousar o balde', txt: 'Leva o balde para o meio do quintal', r: 1.3, alt: 0.8 }); await m.usa(b, 'Tomar banho', 0, { r: 1.8, alt: 0.8, txt: 'Toma banho' }); m.obj(''); L.solta(); m.n.cine = true;
  const pe = q.em(3.56, 0.82), seco = q.em(4.12, 1.22), bx = q.em(4.62, 1.25), h0 = g.sky.hour, cam = q.v(1.5, 1.45, 1.9), alvo = q.v(3.75, 1, 0.9), meio = V(); let gasto = 0; const T = new Banho(g, { chao: q.y, agua: { x: d.x, y: q.y + 0.3, z: d.z }, balde: true, caneca: b.caneca, pe: [pe.x, pe.z, atan2(d.x - pe.x, d.z - pe.z)], banco: { x: bx.x, y: q.y + 0.462, z: bx.z, yaw: q.yaw + PI / 2 }, seco: [seco.x, seco.z, atan2(bx.x - seco.x, bx.z - seco.z)], mira: atan2(cam.x - pe.x, cam.z - pe.z) + 0.35, olho: L.O, sabao: true, vista: (p, o) => { p.copy(cam); meio.set(m.p.pos.x, q.y + 0.98, m.p.pos.z); o.copy(alvo).lerp(meio, 0.6); return 50; }, fim: () => m.fim || g.dying, hora: k => { gasto += k; g.sky.hour = h0 + gasto * 0.45; g.sky.envT = 99; b.nivel(max(0.12, 1 - gasto * 0.85)); } });
  try { await T.corre(); } finally { m.n.cine = false; } m.vivo();
}

// ---------- 3. O mata-bicho ----------
const TAMPO = 0.746;
function tabuleiro(m, K, naMesa) {
  const q = K.q, a = naMesa ? q.v(-1.7, TAMPO, 1.42) : q.v(CAIXOTE[0], 0.51, CAIXOTE[1]), t = m.coisa(TABULEIRO, a.x, a.y, a.z, { yaw: q.yaw }); const solto = (f, x, y, z, w = 0) => { const o = m.coisa(f, 0, 0, 0); t.add(o); o.position.set(x, y, z); o.rotation.set(0, w, 0); return o; }; t.jeito = { baixa: 0 };
  /* quem come está do lado de +z e vira-se para −z: o pão fica à frente e a caneca à direita */ K.pao = solto(PAO, -0.02, 0.046, 0.06, 1.25); K.can = solto(CANECA('#e6b32a'), 0.16, 0.053, 0.09, PI); K.dela = solto(CANECA('#efece4'), 0.06, 0.053, -0.1, 0); return K.tab = t;
}
// Tudo o que está no tabuleiro passa a ficar no mundo, para se lhe pegar
const solta = (m, K) => { for (const o of [K.pao, K.can, K.dela]) m.g.scene.attach(o); };
async function mesaPosta(m, K, e) {
  const q = K.q, em = (x, z) => { const a = q.em(x, z); return [a.x, a.z]; }, dir = w => q.yaw + w; cozinha(m, e, false); const t = K.tab; await passeia(m, e, [em(CAIXOTE[0] - 0.05, 0.16)], 1.2, dir(PI)); await m.dorme(0.35); traz(m, e, t, true); await m.dorme(0.85);
  await passeia(m, e, [em(-1.2, 0.35), em(-1.02, 0.78)], 1.05); await passeia(m, e, [em(-1.62, 0.76)], 0.8, dir(0)); await m.dorme(0.3); await serve(m, e, t, q.v(-1.7, TAMPO, 1.42), q.yaw, { larg: TAB.w }); solta(m, K); const s = q.em(-1.7, 0.55); await sentaPessoa(m, e, s, q.yaw); K.posta = true;
}
async function matabicho(m) {
  const K = cena(m), { q, L, S, boca } = K, g = m.g, e = joaquina(m); if (!K.tab) tabuleiro(m, K); /* do lado das portas: o portão aberto não se mete à frente */ L.segue([0.45, 1.9, -0.55], 52); m.junto(m.fala(JOA, 'Agora sim! Senta-te, que o chá está quente.')); const posta = K.posta ? null : mesaPosta(m, K, e); posta?.catch(() => {});
  const b = q.em(-1.7, 2.15); await m.usa({ x: b.x, y: q.y, z: b.z }, 'Sentar à mesa', 0, { r: 1.35, alt: 1, txt: 'Senta-te à mesa' }); m.obj(''); const [lx] = q.local(m.p.pos.x, m.p.pos.z), lado = lx > -1.7 ? 1 : -1, pp = q.em(-1.7 + lado * 0.46, 2.16);
  L.ve([0.55, 1.35, 1.62], [-1.7, 0.86, 1.4], 42, { ate: [0.2, 1.3, 1.7], seg: 12 }); await S.senta({ x: b.x, z: b.z, y: q.y, h: 0.44, yaw: q.yaw + PI, px: pp.x, pz: pp.z }, (bo, dt) => { (K.fp ||= new Fita()).passo(bo, dt, K.olha?.() || null); boca.passo(bo, dt); }); await m.espera(() => K.posta); const dela = new Boca(g), fe = new Fita(), fp = K.fp ||= new Fita(), PC = V(), EC = V(); let fl = 0; m.noFim(() => { /* fica outra vez de pé, no sítio dela */ e.aposPose = null; if (e.gone) return; const a = q.em(-2.45, 0.42); e.senta = 0; e.gesto?.(0, 0); e.pos.x = a.x; e.pos.z = a.z; }); e.aposPose = (bo, dt) => { bo.bones[4].getWorldPosition(EC); m.p.b.bones[4].getWorldPosition(PC); fe.passo(bo, dt, dela.livre ? PC : null, fl); dela.passo(bo, dt); }; K.olha = () => boca.livre && EC.y ? EC : null; const falas = async L2 => { fl = 1; try { await m.falas(L2); } finally { fl = 0; } };
  const face = () => L.ve([-1.02, 1.3, 2.62], [-1.68, 0.97, 0.55], 29, { ate: [-1.08, 1.27, 2.5], seg: 9 }), perfil = () => L.ve([0.35, 1.3, 1.7], [-1.7, 0.86, 1.4], 40), minha = () => L.ve([-2.45, 1.28, 0.72], [-1.66, 0.98, 2.1], 38, { ate: [-2.4, 1.24, 0.82], seg: 8 });
  const come = async (id, txt, o, tipo, fim) => { minha(); await pede(m, id, txt, { quando: () => boca.livre }); boca.leva(o, tipo, { meio: fim }); await m.espera(() => boca.livre); }, trinca = k => () => { K.pao.scale.z = k; };
  await falas([[JOA, 'Come. Com fome ninguém ouve bem.']]); await come('come1', 'Comer o pão', K.pao, 'pao', trinca(0.76)); face(); await falas([[JOA, 'Três anos a guardar kumbu, eu e as vizinhas.'], [JOA, 'Fomos ao Banco da Baía e a conta já não existe.']]);
  if (!alvoCasa(m, K).longe && !K.B) { K.B = new Boleia(m); avisa(m, K.B); m.junto(K.B.espera(alvoCasa(m, K).p)); } await come('bebe1', 'Beber o chá de caxinde', K.can, 'caneca'); face(); const r = await m.conversa(e, JOA, 'Sabes quem é que assinou o papel?', [{ t: 'Quem foi?', v: 1 }, { t: 'E a polícia, o que diz?', v: 2 }]); if (r === 2) await falas([[JOA, 'Que falta um papel. Falta sempre um papel.']]); dela.leva(K.dela, 'caneca'); await m.dorme(0.4); await m.espera(() => dela.livre);
  await falas([[JOA, 'Foi o Dom Falcato. Pôs tudo na caixa 17.'], [JOA, 'A Lueji trabalha lá, na caixa 3. Ela sabe mais.']]); await come('come2', 'Comer o resto do pão', K.pao, 'pao', () => { K.pao.visible = false; }); perfil(); await falas([[JOA, 'Vai só ver: portas, guardas e câmaras.'], [JOA, 'Não mexas em nada. Hoje é só olhar.']]);
  g.sky.hour = min(max(g.sky.hour, 7.2), 13.5); await m.fala(JOA, alvoCasa(m, K).longe ? 'O Dedé espera-te em Corimba. Vai de chata.' : 'O Dedé leva-te. Espera por ele no passeio.');
  L.solta(); await pede(m, 'levanta', 'Levantar da mesa'); await S.levanta();
}

// ---------- 4. A boleia do Dedé ----------
// Onde ele encosta: na rua mais perto do portão. Nas ilhas espera do lado de cá, em Corimba
const alvoCasa = (m, K) => K.alvo ||= (() => { const s = rua(m, K.q); return { p: { x: s.passeio.x, z: s.passeio.z }, longe: s.longe }; })(), BANCO = { x: PORTA.x - 3.6, z: PORTA.z - 1.5 };
// Do passeio, à frente da porta de correr: vê-se a mão na porta, o pé no degrau e o corpo a sentar-se (ou a descer)
const avisa = (m, Bo) => { Bo.aoChegar = () => m.junto(m.fala(DED, 'Ó de casa! O táxi chegou!')); };
const daPorta = (m, L, Bo) => { const no = (x, y, z) => o => { const v = Bo.v; o.set(x, 0, z); v.world(o.setY(0), o); o.y = v.pos.y + y; return o; }; Bo.vista = q => { L.ve(no(-3.5, 1.55, q === 'sobe' ? 3.5 : 3.9), no(-0.85, 0.95, 0.35), 46, { ate: no(-3.0, 1.5, q === 'sobe' ? 3.0 : 4.2), seg: 3, dura: 0.6 }); if (q === 'desce') m.junto(m.dorme(2.1).then(() => { L.solta(); m.p.cam.t = null; })); }; };
async function boleia(m) {
  const K = cena(m), g = m.g, L = K.L, { p, longe } = alvoCasa(m, K); let Bo = K.B ||= new Boleia(m); if (longe) await m.vai(p.x, p.z, { r: 12, txt: 'Atravessa de chata e vai ter com o Dedé a Corimba' });
  for (;;) { daPorta(m, L, Bo); avisa(m, Bo); if (Bo.st === 'nada') m.junto(Bo.espera(p)); let ja = null; await m.espera(() => { const v = Bo.v, ca = Bo.st === 'espera'; if (Bo.perdeu) return true; if (ca !== ja) { ja = ca; m.obj(ca ? 'Entra na carrinha do Dedé' : 'Espera o Dedé no passeio'); } if (ca) m.marcaEm(v, 2.4, 3); else m.marcaEm(p, 1.2, 2); const a = ca ? v.pos : p; g.setRoute(a.x, a.z, true); return !!Bo.dentro; }); m.semMarca(); if (Bo.dentro) break; Bo = K.B = new Boleia(m); }
  m.obj(''); const v = Bo.v; await m.dorme(1.3); Bo.fechaPorta(); await m.dorme(0.9); L.solta(); if (!Bo.parte(BANCO)) m.falha('O Dedé não encontrou caminho'); await m.dorme(1.2);
  await m.cena([
    { de: [3.4, 1.7, 7.4], ate: [0.7, 1.6, 4.2], olha: [0.05, 1.25, 0.6], fov: 42, fala: [DED, 'Bom dia! Bate a porta com força, que ela é teimosa.'] },
    { de: [2.5, 1.5, 1.7], ate: [2.2, 1.45, 1.35], olha: [0.4, 1.28, 0.95], fov: 38, fala: [DED, 'A Lueji conta o dinheiro dos outros há cinco anos.'] },
    { de: [-2.9, 1.6, -0.2], ate: [-2.5, 1.5, -0.5], olha: [-0.3, 1.2, -1.1], fov: 40, fala: [DED, 'Lá dentro, abre os olhos: câmaras, guarda e portas.'] },
    { de: [0.7, 3.1, -9.5], ate: [0.7, 2.7, -8.4], olha: [0, 1.5, 14], fov: 56, fala: [DED, 'Eu fico à porta, com o motor a trabalhar. Se ele pegar.'] },
  ], { base: v }); m.obj('Aprecia a viagem até ao banco');
  const diz = [[430, 'Olha a baía. De manhã até parece de graça.'], [300, 'Passo aqui todos os dias. Nunca parei para a ver.'], [150, 'O banco é já ali. Respira fundo.']]; await m.espera(() => { if (Bo.st === 'chegou' || Bo.st === 'saiu' || Bo.st === 'fim') return true; if (diz.length && Bo.falta < diz[0][0] && !Bo.pulo) { const t = diz.shift()[1]; if (!(Bo.falta < diz[0]?.[0])) m.junto(m.fala(DED, t)); } if (Bo.falta > 120 && m.n.accao('cap:salta', 'Adiantar caminho', { d: 0.5, tecla: 'G', sempre: true })) m.junto(Bo.salta()); return false; }); if (Bo.perdeu) m.falha('A carrinha do Dedé ficou pelo caminho');
  if (g.sky.hour < 8.05) g.sky.hour = 8.05; g.sky.envT = 99; if (Bo.st === 'chegou') { m.junto(m.fala(DED, 'Chegámos. Vai lá, que eu espero aqui.')); m.obj('Sai da carrinha'); await m.espera(() => Bo.st === 'saiu' || Bo.st === 'fim'); } m.obj('');
}

// ---------- 5 e 6. No Banco da Baía ----------
const FORA = { x: -327.4, z: 177.7, yaw: OESTE }, sede = m => m.n.salas.get('sede'), ponto = (s, x, z) => { const a = s.mundo(x, 0, z); return { x: a.x, y: a.y, z: a.z }; };
const naSala = s => (x, y, z) => { const v = s.mundo(x, y, z); return o => o.copy(v); };
const chama = (m, s, n, x) => { s.banco.led.pinta((c, w, h) => painel(c, w, h, String(n), String(x))); m.g.audio.tone?.(880, 878, 0.16, 0.07, 'sine'); m.g.audio.tone?.(660, 658, 0.26, 0.07, 'sine', 0.17); };
const semFicar = m => { if (m.semBanco) return; m.semBanco = 1; semFicarDentro(m, ['sede'], () => ({ ...FORA })); m.noFim(() => { const s = sede(m), b = s?.banco; if (b) { b.normal(); b.led.pinta((c, w, h) => painel(c, w, h, '12', '2')); } }); };
async function bilhete(m) {
  const { g, n } = m; semFicar(m); if (n.dentro?.id !== 'sede') { sede(m)?.banco?.normal(); m.obj('Entra no Banco da Baía'); await m.espera(() => { m.marcaEm({ x: PORTA.x - 0.9, y: PORTA.y, z: PORTA.z }, 1.1, 2.4); g.setRoute(PORTA.x, PORTA.z, true); return n.dentro?.id === 'sede'; }); m.semMarca(); }
  const s = n.dentro, b = s.banco, G = b.G, sent = G.sentados.map(o => o.e); b.normal(); b.presa = true; chama(m, s, 84, 2); await m.dorme(0.5); m.junto(m.fala('Sô Zé', 'Bom dia. Tira a senha e aguarda, faz favor.'));
  await m.usa(ponto(s, 2.0, 9.3), 'Tirar senha', 0, { r: 1.5, alt: 1.7, txt: 'Tira uma senha na máquina' }); m.obj(''); const L = cena(m).L, mu = naSala(s); L.ve(mu(0.35, 1.62, 7.7), mu(1.92, 1.12, 9.25), 42, { ate: mu(0.55, 1.55, 7.85), seg: 4, dura: 0.5, livre: true });
  await guiado(m, G => vaiPara(m, G, ponto(s, 1.55, 9.32), LESTE, 1.4, 3)); const bt = s.mundo(2.12, 1.02, 9.3); await gesto(g, 'mexe', { seg: 0.9, alvo: bt }); g.audio.tone?.(880, 1180, 0.09, 0.1, 'triangle'); g.audio.burst?.(0.3, 2600, 1700, 0.05, 'bandpass', 0.7); const u = s.mundo(2.1, 0.66, 9.3), papel = m.coisa(PAPEL, u.x, u.y, u.z, { yaw: OESTE }); papel.rotation.x = 0; let t = 0; await m.espera(dt => { t += dt || 0; papel.scale.y = 0.05 + 0.95 * smooth(0, 0.5, t); return t > 0.7; });
  await m.pega(papel, { como: 'bolso' }); L.solta(); g.hud.toast('Senha 88 · vão na 84'); diz(m, sent[2], 'A 88? Traz o almoço.', 3);
}
// Três coisas em que reparar. Um aro no ecrã, por cima de cada uma; enche-se enquanto se olha para lá
async function repara(m, s, X) {
  const g = m.g, C = g.camera, w = V(), cx = el('div', 'cap-olhar'); document.querySelector('#hud').append(cx); m.noFim(() => cx.remove()); m.__X = X; for (const x of X) { x.k = 0; x.v = s.mundo(...x.p); x.el = el('i'); x.el.append(el('b', '', x.nome)); cx.append(x.el); }
  let feitos = 0; const txt = () => m.obj(`Sem dares nas vistas, repara em três coisas (${feitos}/${X.length})`); txt(); await m.espera(dt => {
    let mel = null, md = 1e9; for (const x of X) { w.copy(x.v).project(C); const d = hypot(w.x * (C.aspect || 1.8), w.y), ve = w.z < 1 && abs(w.x) < 0.98 && abs(w.y) < 0.94; x.el.hidden = !ve || x.ja > 1; if (ve) { x.el.style.transform = `translate(${((w.x + 1) * 50).toFixed(2)}vw,${((1 - w.y) * 50).toFixed(2)}vh)`; if (!x.ja && d < md) { md = d; mel = x; } } if (x.ja) x.ja += (dt || 0) * 0.8; }
    for (const x of X) { if (x.ja) continue; x.k = clamp(x.k + (dt || 0) * (x === mel && md < 0.3 ? 1.25 : -0.8), 0, 1); x.el.style.setProperty('--k', x.k.toFixed(3)); if (x.k >= 1) { x.ja = 0.01; x.el.className = 'ja'; feitos++; g.audio.ui?.(1); x.fim?.(); m.junto(m.fala('Tu', x.diz)); txt(); } } return feitos >= X.length;
  }); m.obj(''); await m.dorme(1.2); cx.remove();
}
async function olhos(m) {
  const { g, n, p } = m, K = cena(m), S = K.S, s = n.dentro, b = s.banco, G = b.G, fila = G.fila.map(o => o.e); await m.usa(ponto(s, 9.95, 7.78), 'Sentar à espera', 0, { r: 1.5, alt: 1, txt: 'Senta-te numa cadeira vaga' }); m.obj('');
  const c = s.mundo(10.42, 0, 7.78), pe = s.mundo(9.86, 0, 7.78), q = { x: c.x, z: c.z, y: c.y, h: 0.44, yaw: OESTE, px: pe.x, pz: pe.z }; await S.senta(q); const modo = p.cam.mode; p.cam.mode = 2; p.cam.yaw = OESTE - 0.1; p.cam.pitch = 0.02; m.noFim(() => { p.cam.mode = modo; });
  m.junto((async () => { diz(m, fila[0], 'Estou aqui desde as sete.'); await m.dorme(3.4); chama(m, s, 85, 2); await m.dorme(2.4); diz(m, fila[2], 'Hoje há sistema?'); await m.dorme(2.2); diz(m, G.caixa2.e, 'Há, mas está lento.'); await m.dorme(3); chama(m, s, 86, 2); })());
  await repara(m, s, [{ nome: 'Câmara', p: [2.9, 4.24, 3.8], diz: 'Uma câmara por cima dos guichés.' }, { nome: 'Guarda', p: [1.9, 1.35, 10.1], diz: 'Um só guarda, sempre à porta.' }, { nome: 'Portinhola', p: [5.9, 1.05, 3.05], diz: 'Passa-se para dentro por aquela portinhola.' }]);
  chama(m, s, 88, 3); await m.fala(ALT, 'Senha oitenta e oito, caixa três.'); p.cam.mode = modo; p.cam.t = null; await pede(m, 'levanta', 'Levantar'); await S.levanta();
}
async function guiche(m) {
  const { g, n, p } = m, L = cena(m).L, s = n.dentro, b = s.banco, e = b.G.lueji.e, mu = naSala(s); m.obj('Vai à caixa 3'); await m.usa(ponto(s, S0.guiche[0], S0.guiche[1] - 0.1), 'Falar com a Lueji', 0, { r: 1.3, alt: 1.8 }); m.obj('');
  // Dois planos que se respondem: ela por cima do nosso ombro, e nós por cima do dela
  const dela = (seg = 12) => L.ve(mu(-1.5, 1.56, 4.42), mu(-2.52, 1.36, 2.1), 31, { ate: mu(-1.56, 1.54, 4.3), seg, dura: 0.01, livre: true }), nosso = (seg = 12) => L.ve(mu(-2.86, 1.72, 1.3), mu(-2.5, 1.4, 3.72), 32, { ate: mu(-2.8, 1.7, 1.42), seg, dura: 0.01, livre: true });
  // A Lueji larga o teclado, olha para quem tem à frente e mexe a mão quando fala; no fim empurra o papel pelo balcão
  const f = new Fita(), PC = V(), W = V(), larga = () => { if (e.aposPose !== corpo) return; e.aposPose = null; if (e._b) for (const l of ['E', 'D']) maoLivre(e._b, l); e.gesto?.(POSE.trabalha, 1e9); }; let fl = 0, papel = null, emp = 0;
  const corpo = (bo, dt) => { p.b.bones[4].getWorldPosition(PC); if (emp > 0.01) inclina(bo, 0.34 * emp); f.passo(bo, dt, PC, fl); if (emp > 0.01 && papel) { bo.root.updateMatrixWorld(true); W.copy(papel.position); W.y += 0.012; mao(bo, 'D', W, emp, BAIXO, FRENTE, 0.4, true); } else maoLivre(bo, 'D'); };
  e.gesto?.(POSE.olha, 1e9); e.aposPose = corpo; m.noFim(larga); const falas = async (q, L2) => { for (const t of L2) { fl = q === LUE ? 1 : 0; try { await m.fala(q, t); } finally { fl = 0; } } };
  L.ve(mu(-0.9, 1.7, 5.2), mu(-2.5, 1.3, 2.6), 40, { livre: true }); await guiado(m, G => vaiPara(m, G, s.mundo(S0.guiche[0], 0, 3.72), SUL, 1.4, 4)); p.preso = true; m.noFim(() => { p.preso = false; }); dela();
  if (m.escolheu('par')) await falas(LUE, ['Bom dia! Há quanto tempo, hein?', 'Fala baixo, que o gerente ouve tudo.']);
  else { await falas(LUE, ['Cinco anos sem te ver…']); nosso(20); const r = await m.escolha('par', e, LUE, ['E apareces-me logo ao guiché.'], [...(comprometido(n) ? [] : [{ t: 'Tive saudades tuas, amor.', v: 'amor' }]), { t: 'Os amigos aparecem sempre, Lueji.', v: 'amizade' }]); dela(); await falas(LUE, [r === 'amor' ? 'Depois falamos disso. Num sítio sem câmaras.' : 'Então ouve bem, que o gerente anda por aí.']); }
  await falas(LUE, ['A caixa 17 existe. Só o Falcato lhe mexe.']);
  const u = s.mundo(-2.2, 1.105, 2.82), v = s.mundo(-2.3, 1.105, 3.14); papel = m.coisa(BILHETE, u.x, u.y, u.z, { yaw: SUL }); L.ve(mu(-0.32, 1.66, 3.42), mu(-2.4, 1.2, 2.95), 42, { ate: mu(-0.45, 1.62, 3.4), seg: 8, dura: 0.01, livre: true }); let t = 0; await m.espera(dt => { t += dt || 0; emp = smooth(0, 0.45, t) * (1 - smooth(1.7, 2.2, t)); papel.position.lerpVectors(u, v, smooth(0.5, 1.5, t)); return t > 2.2; }); emp = 0;
  await falas(LUE, ['Tens aqui as horas dos guardas. Não abras já.']); await pede(m, 'papel', 'Guardar o papel'); p.preso = false; await m.pega(papel, { como: 'bolso' }); papel = null; p.preso = true; g.hud.toast('Guardaste as horas dos guardas'); m.d.horas = 1; L.ve(mu(-1.75, 1.95, 6.6), mu(-2.4, 1.25, 3.0), 46, { ate: mu(-2.1, 2.0, 6.9), seg: 5, dura: 0.01, livre: true }); await falas(LUE, ['Bom dia e volte sempre… de preferência com calma.']); larga(); p.preso = false; p.cam.yaw = p.yaw; p.cam.pitch = 0.1; p.cam.t = null; L.solta();
}

// ---------- 7. Cá fora ----------
async function contas(m) {
  const { g, n } = m, K = cena(m); b0(m); let Bo = K.B; if (!Bo?.v || Bo.v.removed || Bo.v.dead || hypot(Bo.v.pos.x - PORTA.x, Bo.v.pos.z - PORTA.z) > 90) { Bo = K.B = new Boleia(m); Bo.estaciona(-332.75, 168.5, PI); } const v = Bo.v, J = { get x() { return v.world(A.set(-v.S.W / 2 - 0.55, 0, 1.15), B).x; }, get y() { return v.pos.y; }, get z() { return v.world(A.set(-v.S.W / 2 - 0.55, 0, 1.15), B).z; } };
  m.obj('Conta ao Dedé o que viste'); await m.espera(() => { if (n.dentro) { const a = n.dentro.id === 'sede' ? n.dentro.mundo(0, 0, 10.4) : null; if (a) m.marcaEm({ x: a.x, y: a.y, z: a.z }, 0.9, 2); return false; } return true; }); await m.usa(J, 'Falar com o Dedé', 0, { r: 1.6, alt: 1.6, txt: 'Conta ao Dedé o que viste' }); m.obj('');
  // Do passeio, à frente: quem ouve ao volante, de cabeça virada, e quem conta à janela
  const p = m.p, L = K.L, no = (x, y, z) => o => { v.world(o.set(x, 0, z), o); o.y = v.pos.y + y; return o; }; v.atento = { olha: -1.05 }; m.noFim(() => { v.atento = null; }); L.ve(no(-1.5, 1.66, 4.7), no(-0.62, 1.32, 0.95), 36, { ate: no(-1.2, 1.62, 4.35), seg: 9, dura: 0.6 });
  await guiado(m, async G => { await vaiPara(m, G, { x: J.x, z: J.z }, atan2(v.fwd.z * 1, -v.fwd.x * 1), 1.3, 3); const f = m.conversa(null, DED, ['Então? Dá ou não dá?'], [{ t: 'Um guarda, uma câmara e uma portinhola.', v: 1 }, { t: 'Dá, mas tem de ser com calma.', v: 2 }]); await f; }); p.cam.t = null;
  await m.falas([[DED, 'Então falta-nos ferramenta. E coragem.'], [DED, 'O Kota Fardo, no porto, vende das duas.']]); L.solta(); p.cam.t = null;
}
const b0 = m => { const s = sede(m)?.banco; if (s) s.presa = false; };

// ---------- Os recomeços: tudo no sítio, sem repetir o que já se viu ----------
const pelas = (m, h) => { const S = m.g.sky, a = S.hour; m.hora(a > h && a < 13 ? a : h); };
const noBanco = async m => { const K = cena(m); if (!K.B) { K.B = new Boleia(m); K.B.estaciona(-332.75, 168.5, PI); } semFicar(m); pelas(m, 8.4); };
export const passos = [
  { nome: 'A noite no luando', faz: noite },
  { nome: 'O banho', prepara: m => { pelas(m, 6.75); joaquina(m); poeMe(m, 1.9, 1.9, 1.9); }, faz: banho },
  { nome: 'O mata-bicho', prepara: m => { pelas(m, 7.2); joaquina(m); poeMe(m, 1.2, 1.9, -1.6); }, faz: matabicho },
  { nome: 'A boleia do Dedé', prepara: m => { pelas(m, 7.5); joaquina(m); poeMe(m, 1.9, 2.4, 0); }, faz: boleia },
  { nome: 'A senha 88', prepara: async m => { await noBanco(m); m.poeJogador(-327.2, 174.4, 0.95); }, faz: bilhete },
  { nome: 'De olho aberto', prepara: async m => { await noBanco(m); const s = await paraSala(m, 'sede', { ...FORA }, { x: 3.4, z: 8.2, yaw: 1.4 }); s.banco.normal(); s.banco.presa = true; }, faz: olhos },
  { nome: 'A Lueji', prepara: async m => { await noBanco(m); const s = await paraSala(m, 'sede', { ...FORA }, { x: 2.4, z: 6.4, yaw: -2.2 }); s.banco.normal(); s.banco.presa = true; chama(m, s, 88, 3); }, faz: guiche },
  { nome: 'Cá fora', prepara: async m => { await noBanco(m); m.poeJogador(-327.2, 174.4, -0.95); }, faz: contas },
];
