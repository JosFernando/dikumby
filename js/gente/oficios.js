// O que há em cada cena de rua: quem lá está, a que horas, com que coisas e o que se pode fazer com essa gente.
// Medidas em metros a partir do pé da parede: +z para a rua, +x para a esquerda de quem está de costas para a parede.
// r: para onde a pessoa está virada (0 a rua, PI a parede, PI/2 para +x, -PI/2 para -x). Quem lê isto é cenas.js.
import { POSE } from './poses.js';
import * as F from './falas.js';
import * as M from './moveis.js';
import { traje } from './multidao.js';
import { ESCOLA } from './escola.js';
import { col } from '../geo.js';
import { sitio } from '../city.js';
import { SEA } from '../materials.js';
import { VENDA } from '../vida.js';
import { fmtKz } from '../util.js';
import { Vehicle } from '../vehicle.js';
import { kindColor } from '../traffic.js';
import { poeBalde, tiraBalde, aLado } from './lavar.js';
import { elenco, pode, beira, clique, noite, LUGARES } from './moda.js';
import { rng } from '../util.js';
import { tipoZona } from './quem.js';
import { MAIS } from './bancas.js';
const { PI, sin, cos, hypot, atan2, abs, pow, max } = Math, rnd = (a, b) => a + (b - a) * Math.random();
// Quanto baixa o corpo em cada assento: cadeira de plástico, grade de garrafas, banco, cadeirão do engraxador
const CAD = 0.395, GRADE = 0.43, BANCO = 0.41, ALTO = 0.105;
const UTEIS = [1, 2, 3, 4, 5], entre = (h, a, b) => a < b ? h >= a && h < b : h >= a || h < b;
export const aberta = (T, h, dia) => (!T.dias || T.dias.includes(dia)) && (T.horas ? T.horas(h, dia) : entre(h, T.h[0], T.h[1]));
// Opção de conversa que acaba a conversa e começa uma actividade de jogos.js
const faz = (C, nome, txt, ...a) => S => { S.txt = C.G.conv.linha([].concat(txt), S.e); S.fim = true; S.depois = () => C.G.jogos[nome](...a, S.e); };
const longe = (C, c) => 1 / (1 + max(0, c.d - 2) * 0.22);
const fumo = (C, c, dt, x, z, y, cada, a = 0.2, s = 1) => { if (c.d > 55) return; c.tf = (c.tf || 0) - dt; if (c.tf > 0) return; c.tf = cada; const p = C.em(c, x + rnd(-0.2, 0.2) * s, z + rnd(-0.08, 0.08)); C.g.fx.smoke.add({ x: p.x, y: c.y + y, z: p.z, vx: rnd(-0.1, 0.25), vy: rnd(0.5, 0.9), vz: rnd(-0.12, 0.12), l: rnd(1.5, 2.6), s0: 0.18 * s, s1: 1.5 * s, r: 0.62, g: 0.62, b: 0.63, a, drag: 0.4, grav: -0.12 }); };
const COMER = [[POSE.le, 'comida'], [POSE.le, 'comida'], [POSE.come, 'copo'], [POSE.conversa]], ESPERA = [[POSE.olha], [POSE.filma, 'camara'], [POSE.telefona, 'telefone'], [POSE.conversa], [POSE.olha]];
const BATA = ['p2', 'p3', 'p2', 'p9'].map(l => traje(l, '#f1f1ec', '#26314a')), GUARDA = traje('p6', '#22335a', '#15161a'), MACACAO = traje('p0', '#2f4f7a', '#2b3a55'), SALDO = [traje('p2', '#e0a530'), traje('p3', '#e0a530')], CORO = [traje('p6', '#f2efe6', '#3a2a5a'), traje('p11', '#f2efe6', '#3a2a5a')], LOTA = traje('p4', '#d9531e'), BARBA = traje('p2', '#f0efe8', '#2b2f36'), PRAIA = ['p4', 'p0', 'p8'];
const FRUTAS = ['fruta', 'banana', 'pao', 'agua'];

export const TIPOS = {
  // ---------- Baixa ----------
  engraxador: {
    peso: { baixa: 3, calmo: 0.8, mar: 0.5, bairro: 0.4 }, h: [6.5, 18.5], tam: [1.7, 1.95], sol: [[-0.38, 0.1, 0.38, 1.1, 1.3]], cacos: ['#5b3a1e', '#8a2a1c', '#ece8dd'], sombra: true,
    malha(g) { M.cadeirao(g); M.banco(g, 0, 1.68, 0.2, '#8a6238', 0.3); M.caixaGraxa(g, 0.56, 1.35, 0.3); },
    gente(R) { const cli = R.chance(0.68); return [{ x: cli ? 0 : 0.92, z: cli ? 1.6 : 0.85, r: cli ? PI : 0.25, look: R.pick(['p4', 'p2', 'p0']), idade: R.pick(['jovem', 'adulto']), oficio: 'engraxador', pose: cli ? POSE.engraxa : [[POSE.olha], [POSE.acena], [POSE.conversa], [POSE.come, 'garrafa']], muda: !cli, mao: cli ? 'escova' : null, preso: cli }, cli && { x: 0, z: 0.47, r: 0, look: R.pick(['p6', 'p12', 'p0', 'p6']), idade: R.pick(['adulto', 'adulto', 'kota']), senta: ALTO, preso: true, pose: [[POSE.le, 'aberto'], [POSE.le, 'aberto'], [POSE.telefona, 'telefone']], muda: true }]; },
    serve(c, o, e, p, C) { return o.oficio !== 'engraxador' ? null : [{ t: 'Um brilho · 500 Kz', ok: C.g.n.tem(500), v: faz(C, 'brilho', ['Senta, {patroa|patrão}. São dois minutos!', 'Sobe, sobe! Pé no ferro.'], c) }, { t: 'Deixa-me engraxar a mim', v: faz(C, 'engraxar', ['Tu? Está bem, pega na escova. Metade é minha!', 'Quero ver. Se estragas o sapato, pagas.'], c) }]; },
    vive(c, dt, C) { const o = c.o[0], e = o?.e; if (!e || e.pk !== POSE.engraxa || c.d > 9) return; const a = sin((C.g.time + e.pi) * 11) > 0; if (a !== c.esc) { c.esc = a; C.g.audio.burst(0.08, a ? 2500 : 1900, 1500, 0.016 * longe(C, c), 'bandpass', 1.1); } },
  },
  kinguila: {
    peso: { baixa: 2.4, calmo: 0.6, bairro: 0.6, mar: 0.5 }, h: [7, 18.5], tam: [2.4, 1.6], sol: [[-1, 0.2, 1, 1, 0.8]], sombra: true, variantes: 3, cacos: ['#c8391f', '#f0e8d6', '#ece8dd'],
    malha(g, R, v) { M.cadeira(g, -0.62, 0.62, 0.12, '#ece8dd'); M.cadeira(g, 0.62, 0.62, -0.12, v ? '#2a68b0' : '#ece8dd'); M.sombrinha(g, 0, 0.72, 2.1, 1.25, [['#c8391f', '#f0e8d6'], ['#1c4a86', '#e0a530'], ['#3d7a4b', '#f0e8d6']][v]); M.caixa(g, 0.02, 1.12, 0.34, 0.26, 0.26, '#7a5130', 0.1); },
    gente: R => [-1, 1].map(s => ({ x: s * 0.62, z: 0.62, r: -s * 0.12, look: R.pick(['mama1', 'mama2', 'p13', 'mama2']), idade: R.pick(['kota', 'adulto', 'adulto']), oficio: 'kinguila', senta: CAD, pose: [[POSE.le, 'notas'], [POSE.le, 'notas'], [POSE.abana, 'leque'], [POSE.conversa], [POSE.telefona, 'telefone']], muda: true })), falas: F.VIZINHAS,
  },
  saldo: {
    peso: { baixa: 1.6, calmo: 1.2, bairro: 1.4, mar: 0.8, porto: 0.6 }, h: [7, 20], tam: [1.4, 1.35], sol: [[-0.5, 0.5, 0.5, 1, 1.1]], sombra: true, variantes: 3, cacos: ['#e0a530', '#c8391f', '#2f7f86'],
    malha(g, R, v) { M.bancaSaldo(g, ['#c8391f', '#1c4a86', '#3d7a4b'][v]); M.banco(g, 0.32, 0.2, 0.42); },
    gente: R => [{ x: -0.05, z: 0.27, r: 0, look: R.pick(SALDO), idade: 'jovem', oficio: 'saldo', pose: [[POSE.olha], [POSE.telefona, 'telefone'], [POSE.acena], [POSE.le, 'cartoes'], [POSE.conversa]], muda: true }],
    serve(c, o, e, p, C) { return [{ t: 'Raspadinha de saldo · 200 Kz', ok: C.g.n.tem(200), v: S => C.G.jogos.raspa(S) }]; },
  },
  ardina: {
    peso: { baixa: 0.5, calmo: 0.25, bairro: 0.12 }, longe: 170, h: [5.8, 11.5], tam: [1.2, 1.2], sol: [[0.2, 0.3, 0.7, 0.75, 0.5]], cacos: ['#ece8dd', '#c9c2b0'],
    malha(g, R) { M.caixa(g, 0.45, 0.5, 0.42, 0.36, 0.34, '#a9814f', 0.08); for (let k = 0; k < 7; k++) M.em(g, 0.45 + R.range(-0.02, 0.02), 0.5, R.range(-0.12, 0.12), () => { g.cbox(0, 0.375 + k * 0.022, 0, 0.34, 0.018, 0.25, M.PAPEL); g.cbox(0.02, 0.385 + k * 0.022, 0, 0.26, 0.0015, 0.05, k % 2 ? [0.2, 0.2, 0.2] : [0.5, 0.1, 0.06]); }); },
    gente: R => [{ x: -0.2, z: 0.65, r: R.range(-0.4, 0.4), look: R.pick(['p2', 'p4', 'p0']), idade: 'jovem', oficio: 'ardina', pose: [[POSE.acena, 'jornal'], [POSE.acena, 'jornal'], [POSE.le, 'aberto'], [POSE.guarda]], muda: true }],
    serve(c, o, e, p, C) { return [{ t: 'Folha do Cacimbo · 200 Kz', ok: C.g.n.tem(200), v: faz(C, 'jornal', ['Fresquinho! Página três, {patroa|patrão}.', 'Toma. As boas vêm no fim.']) }]; },
  },
  seguranca: {
    kinds: ['banco', 'front', 'baixa', 'palacio', 'porto', 'assembleia', 'ginga', 'media'], pk: 1.1, h: [0, 24], tam: [1.3, 1], sol: [[0.5, 0.1, 0.98, 0.6, 0.8]], chuva: true,
    malha(g) { M.cadeira(g, 0.74, 0.36, -0.2, '#2b2d30'); },
    gente: R => [{ x: -0.1, z: 0.5, r: 0, look: GUARDA, variante: R.int(0, 5), idade: R.pick(['adulto', 'adulto', 'kota']), oficio: 'seguranca', pose: [[POSE.guarda], [POSE.guarda], [POSE.olha], [POSE.telefona, 'telefone']], muda: true }],
  },
  estudantes: {
    peso: { baixa: 0.9, calmo: 1, bairro: 0.8 }, dias: UTEIS, h: [7, 18.2], horas: h => entre(h, 6.9, 8.1) || entre(h, 12, 13.6) || entre(h, 17, 18.2), tam: [2.2, 1.9], semObs: true, falas: F.ALUNOS,
    onde(C) { const p = ESCOLA.feita && ESCOLA.rua; if (p) C.poe('estudantes', p.x - 0.7, 0.16, p.z - 2.9, p.yaw); },
    gente: R => { const n = R.int(3, 4), a0 = R.range(0, 6); return Array.from({ length: n }, (_, k) => { const a = a0 + k / n * 2 * PI; return { x: sin(a) * 0.68, z: 1.05 + cos(a) * 0.68, r: a + PI, look: BATA[(R.int(0, 3))], idade: 'jovem', oficio: 'estudante', intocavel: true, costas: R.chance(0.7) ? 'mochila' : undefined, pose: [[POSE.conversa], [POSE.olha], [POSE.ri], [POSE.le, 'livro'], [POSE.filma, 'camara']], muda: true }; }); },
  },
  // ---------- Bairro ----------
  trancas: {
    peso: { bairro: 2, calmo: 1.2, baixa: 0.4, porto: 0.3 }, h: [8, 18.4], tam: [2.6, 1.5], sol: [[-0.22, 0.85, 0.22, 1.15, 0.5], [0.5, 0.35, 1.4, 0.55, 1.4]], falas: F.TRANCAS, variantes: 2,
    malha(g, R, v) { M.banco(g, 0, 1.02, 0.42); M.estendal(g, 0.95, 0.45); M.cadeira(g, -0.92, 0.72, 0.5, v ? '#c8391f' : '#ece8dd'); M.caixa(g, 0.42, 0.9, 0.3, 0.2, 0.24, '#7a1f4a', 0.3); },
    gente: R => [{ x: 0, z: 1.02, r: 0, look: R.pick(['p5', 'p9', 'p13', 'p3']), idade: 'jovem', senta: BANCO, preso: true, pose: [[POSE.filma, 'camara'], [0], [POSE.le, 'livro']], muda: true }, { x: 0, z: 0.52, r: 0, look: R.pick(['p13', 'p1', 'p9']), idade: 'adulto', oficio: 'trancista', preso: true, pose: POSE.trabalha }, R.chance(0.7) && { x: -0.92, z: 0.72, r: 0.5, look: R.pick(['mama2', 'p3', 'p1']), idade: 'adulto', senta: CAD, pose: [[POSE.conversa], [POSE.abana, 'leque'], [POSE.ri]], muda: true }],
    serve(c, o, e, p, C) { return o.oficio !== 'trancista' ? null : [{ t: 'Arranja-me o cabelo · 1.500 Kz', ok: C.g.n.tem(1500), v: faz(C, 'arranja', ['Senta e conta-me a tua vida.', 'Boa escolha. Cabeça quieta!'], c, 1500, 'Penteado novo') }]; },
  },
  barbeiro: {
    peso: { bairro: 1.4, calmo: 1, porto: 0.8, baixa: 0.5 }, h: [8, 20], tam: [2.4, 1.6], lume: [0.42, 2.05, 0.8, 6], sol: [[-0.24, 0.55, 0.24, 1, 0.9]], variantes: 2, falas: F.BARBA,
    malha(g, R, v, luz) { M.espelho(g, 0, 1.42, 0.03, 0.5, 0.66); M.cadeira(g, 0, 0.78, PI, '#2b2d30'); g.box(-0.42, 0.86, 0, 0.42, 0.9, 0.2, [0.25, 0.16, 0.09], null, true); for (let k = 0; k < 4; k++) M.garrafa(g, -0.3 + k * 0.16, 0.1, 0.9, ['#2f7f86', '#e0a530', '#ece8dd', '#b3261a'][k]); M.banco(g, 0.98, 0.4, 0.42, '#5b3a1e', 0.42); M.candeeiro(g, luz, 0.42, 2.35, 0.7); g.box(-0.95, 1.1, 0.01, -0.6, 1.9, 0.03, M.PAPEL, null, true); for (let k = 0; k < 6; k++) g.sphere(-0.86 + (k % 2) * 0.17, 1.24 + ((k / 2) | 0) * 0.24, 0.035, 0.055, 0.07, 0.012, [0.05 + k * 0.01, 0.035, 0.03], null, 8, 5); },
    gente: R => [{ x: 0, z: 0.8, r: PI, look: R.pick(['p0', 'p12', 'p6']), idade: R.pick(['jovem', 'adulto']), senta: CAD, preso: true, mudo: true }, { x: 0.08, z: 1.3, r: PI, look: BARBA, idade: 'adulto', oficio: 'barbeiro', preso: true, pose: POSE.trabalha, mao: 'maquina' }, R.chance(0.6) && { x: 0.98, z: 0.4, r: 0, look: R.pick(['p4', 'p12', 'p10']), idade: 'jovem', senta: BANCO, pose: [[POSE.filma, 'camara'], [POSE.conversa], [POSE.le, 'aberto']], muda: true }],
    serve(c, o, e, p, C) { return o.oficio !== 'barbeiro' ? null : [{ t: 'Cortar o cabelo · 800 Kz', ok: C.g.n.tem(800), v: faz(C, 'arranja', ['É já a seguir. Degradê ou clássico?', 'Senta. Sais daqui outra pessoa.'], c, 800, 'Corte fino') }]; },
    vive(c, dt, C) { if (c.d > 6 || !c.o[1]?.e) return; c.tz = (c.tz || 0) - dt; if (c.tz < 0) { c.tz = 0.5; C.g.audio.tone(118, 116, 0.52, 0.006 * longe(C, c), 'sawtooth'); } },
  },
  damas: {
    peso: { bairro: 1.6, calmo: 1.4, porto: 1, baixa: 0.7 }, h: [10, 22], tam: [2.4, 1.9], lume: [0, 2.1, 0.95, 6], sol: [[-0.75, 0.75, 0.75, 1.25, 0.62]], falas: F.MESA, variantes: 2, sombra: true,
    malha(g, R, v, luz) { M.grade(g, 0, 1, 0, '#2a68b0', 0.58); M.damas(g, 0, 1, 0.58); M.grade(g, -0.62, 1, 0.1, '#b3261a'); M.grade(g, 0.62, 1, -0.15, v ? '#b3261a' : '#e0a530'); M.candeeiro(g, luz, 0, 2.45, 0.95); M.garrafa(g, 0.98, 0.72, 0, '#7a3a1a'); },
    gente(R) { const L = [{ x: -0.62, z: 1, r: PI / 2, look: R.pick(['p0', 'p8']), idade: 'kota', oficio: 'damas', senta: GRADE, preso: true, pose: POSE.mesa }, { x: 0.62, z: 1, r: -PI / 2, look: R.pick(['p8', 'p2', 'p0']), idade: R.pick(['kota', 'adulto']), oficio: 'damas', senta: GRADE, preso: true, pose: POSE.mesa }]; if (R.chance(0.8)) L.push({ x: 0.15, z: 0.36, r: 0, look: R.pick(['p4', 'p12', 'p2']), idade: 'jovem', pose: [[POSE.olha], [POSE.ri], [POSE.conversa], [POSE.come, 'garrafa']], muda: true }); if (R.chance(0.5)) L.push({ x: -0.95, z: 0.42, r: 0.7, look: R.pick(['p0', 'p8', 'p12']), idade: 'adulto', pose: [[POSE.olha], [POSE.discute], [POSE.telefona, 'telefone']], muda: true }); return L; },
    serve(c, o, e, p, C) { return o.oficio !== 'damas' ? null : [{ t: 'Dar um palpite na jogada', v: S => C.G.jogos.palpite(S) }]; },
    vive(c, dt, C) { c.tp = (c.tp ?? 3) - dt; if (c.tp < 0) { c.tp = rnd(4, 9); if (c.d < 12) C.g.audio.burst(0.03, 2300, 900, 0.09 * longe(C, c), 'bandpass', 1.4); } },
  },
  domino: {
    peso: { bairro: 1.8, porto: 1.4, calmo: 1.2, baixa: 0.4, mar: 0.4 }, h: [15, 23], tam: [2.6, 2.3], lume: [0, 2.15, 1.1, 6.5], sol: [[-0.45, 0.8, 0.45, 1.5, 0.74]], falas: F.MESA, variantes: 2, sombra: true,
    malha(g, R, v, luz) { M.mesa(g, 0, 1.15, 0.82, 0.76, 0.72, v ? '#ece8dd' : '#9a7440'); M.domino(g, 0, 1.15, 0.72); for (const [x, z, a] of [[-0.8, 1.15, PI / 2], [0.8, 1.15, -PI / 2], [0, 0.4, 0], [0, 1.92, PI]]) M.cadeira(g, x, z, a, v ? '#ece8dd' : ['#c8391f', '#ece8dd'][(x > 0) + 0]); M.candeeiro(g, luz, 0, 2.5, 1.1); M.gambiarra(g, luz, [[-1.3, 2.55, 0.05], [0, 2.6, 0.05], [1.3, 2.55, 0.05]]); },
    gente: R => [[-0.8, 1.15, PI / 2], [0.8, 1.15, -PI / 2], [0, 0.4, 0], [0, 1.92, PI]].map(([x, z, r], k) => ({ x, z, r, look: R.pick(['p0', 'p8', 'p2', 'p4', 'p12']), idade: k < 2 ? 'adulto' : R.pick(['jovem', 'kota']), oficio: 'damas', senta: CAD, preso: true, pose: POSE.mesa })),
    serve(c, o, e, p, C) { return [{ t: 'Jogar uma mão de dominó', v: faz(C, 'domino', ['Senta! Quem perde paga a gasosa.', 'Entra. Mas olha que eu não perdoo!'], c) }]; },
    vive(c, dt, C) { c.tp = (c.tp ?? 2) - dt; if (c.tp < 0) { c.tp = rnd(2.5, 6.5); if (c.d < 20) { C.g.audio.burst(0.05, 1500, 380, 0.2 * longe(C, c), 'bandpass', 0.8); C.g.audio.tone(210, 120, 0.05, 0.05 * longe(C, c), 'triangle'); } } },
  },
  vizinhas: {
    peso: { bairro: 2, calmo: 1.6, porto: 0.5 }, h: [16.5, 21.5], tam: [2.7, 1.5], lume: [0.4, 2.05, 0.75, 6], sol: [[-1.15, 0.3, 1.15, 0.95, 0.75]], falas: F.VIZINHAS, variantes: 2,
    malha(g, R, v, luz) { M.cadeira(g, -0.88, 0.78, 0.55, '#ece8dd'); M.cadeira(g, 0, 0.5, 0, v ? '#2a68b0' : '#c8391f'); M.cadeira(g, 0.88, 0.78, -0.55, '#ece8dd'); M.vaso(g, 1.32, 0.24); M.vaso(g, -1.32, 0.22, 0.28); M.candeeiro(g, luz, 0.4, 2.35, 0.5); if (v) M.bacia(g, 0.02, 1.12, 0.26, '#3d7a4b', 0, (y, r) => M.monte(g, 0.02, 1.12, y, r, 'ginguba', 9)); },
    gente: R => [[-0.88, 0.78, 0.55], [0, 0.5, 0], [0.88, 0.78, -0.55]].map(([x, z, r]) => ({ x, z, r, look: R.pick(['mama1', 'mama2', 'p13', 'p1', 'mama2']), idade: R.pick(['kota', 'adulto', 'kota']), semCesto: true, senta: CAD, pose: [[POSE.conversa], [POSE.abana, 'leque'], [POSE.ri], [POSE.conversa]], muda: true })),
  },
  quintal: {
    peso: { bairro: 2, calmo: 0.5, porto: 0.4 }, h: [17, 21.6], tam: [3, 1.8], lume: [0, 2.2, 0.7, 6.5], sol: [[-0.85, 0.8, -0.3, 1.3, 0.55]], falas: F.QUINTAL, variantes: 2, cacos: ['#6e3a22', '#c8391f', '#e8c65a'],
    malha(g, R, v, luz) { M.fogareiro(g, -0.56, 1.06); M.bacia(g, -1.12, 0.92, 0.24, '#2a68b0', 0, (y, r) => M.monte(g, -1.12, 0.92, y, r, v ? 'peixe' : 'fruta', 8)); M.grade(g, 0.5, 0.62, -0.25, '#e0a530'); M.grade(g, 1.2, 1, -1, '#b3261a'); M.bidao(g, -1.3, 0.35, 0.4); M.radio(g, 0.02, 0.26, 0.58); M.caixa(g, 0.02, 0.26, 0.4, 0.58, 0.3, '#8a6238'); M.gambiarra(g, luz, [[-1.45, 2.5, 0.05], [0, 2.55, 0.05], [1.45, 2.5, 0.05]]); M.candeeiro(g, luz, -0.5, 2.3, 0.7); },
    gente: R => [{ x: -0.56, z: 0.52, r: 0, look: R.pick(['mama2', 'mama1', 'p13']), idade: 'kota', oficio: 'quintal', semCesto: true, preso: true, pose: POSE.mexe, mao: 'colher' }, { x: 0.5, z: 0.62, r: -0.25, look: R.pick(['p2', 'p8', 'p9', 'p0']), idade: 'adulto', senta: GRADE, pose: COMER, muda: true }, { x: 1.2, z: 1, r: -1, look: R.pick(['p4', 'p5', 'p12', 'p13']), idade: 'jovem', senta: GRADE, pose: COMER, muda: true }],
    serve(c, o, e, p, C) { return o.oficio !== 'quintal' ? null : [{ t: 'Um prato de funge com calulu · 400 Kz', ok: C.g.n.tem(400), v: faz(C, 'prato', ['Toma, {filha|filho}. Come tudo.', 'Senta-te e come. Falamos depois.'], 400, 45, 'Funge com calulu') }]; },
    vive(c, dt, C) { fumo(C, c, dt, -0.56, 1.06, 0.62, 0.34, 0.13, 0.7); },
  },
  pilar: {
    peso: { bairro: 1.5, calmo: 0.2 }, h: [7, 18], horas: h => entre(h, 7, 11) || entre(h, 15, 18.2), tam: [1.9, 1.75], sol: [[-0.22, 0.95, 0.22, 1.4, 0.6]], falas: F.QUINTAL,
    malha(g) { M.pilao(g, 0, 1.18); M.bacia(g, 0.62, 1, 0.27, '#c8391f', 0, (y, r) => g.lathe(0.62, 1, [[0.23, y + 0.02], [0.12, y + 0.08], [0.001, y + 0.11]], 11, M.FUBA)); M.bacia(g, -0.66, 0.9, 0.25, '#2a68b0', 0, (y, r) => M.monte(g, -0.66, 0.9, y, r, 'ginguba', 10)); M.banco(g, -0.7, 0.42, 0.34); },
    gente: R => [{ x: 0, z: 0.76, r: 0, look: R.pick(['mama2', 'p13', 'p1']), idade: 'adulto', oficio: 'quintal', semCesto: true, preso: true, pose: POSE.pila, mao: 'pau', eixo: [0, 1.18] }, R.chance(0.7) && { x: 0.7, z: 0.48, r: 0.1, look: R.pick(['mama1', 'p9', 'p3']), idade: R.pick(['jovem', 'kota']), semCesto: true, pose: POSE.mexe }],
    serve(c, o, e, p, C) { return o.i ? null : [{ t: 'Dar uma ajuda ao pilão', v: faz(C, 'pilao', ['Pega aqui. Não é força, é compasso!', 'Então vai: ouve o som do pilão.'], c) }]; },
    vive(c, dt, C) { const e = c.o[0]?.e; if (!e || e.pk !== POSE.pila) return; const f = (C.g.time + e.pi) * 4.4 + e.sem * 6, k = Math.floor((f - PI * 1.5) / (2 * PI)); if (k !== c.kp) { c.kp = k; if (c.d < 22) { const v = longe(C, c); C.g.audio.tone(118, 62, 0.13, 0.22 * v, 'sine'); C.g.audio.burst(0.06, 700, 200, 0.08 * v); } } },
  },
  descanso: {
    peso: { baixa: 1.6, bairro: 1.6, mar: 1.6, calmo: 1.2, porto: 1 }, h: [9, 18.5], tam: [2.3, 1.6], falas: F.VIZINHAS, variantes: 4, semObs: true, cacos: ['#c8391f', '#e08a1e', '#7d9a2c'],
    malha(g, R, v) { const a = FRUTAS[v], b = ['peixe', 'ginguba', 'fruta', 'banana'][v]; M.bacia(g, -0.55, 1.22, 0.31, '#c8391f', 0, (y, r) => M.monte(g, -0.55, 1.22, y, r, a, 13)); M.bacia(g, 0.6, 1.26, 0.29, '#2f7f86', 0, (y, r) => M.monte(g, 0.6, 1.26, y, r, b, 12)); g.box(-1, 0, 0.1, 1.02, 0.012, 1, col('#7a5a3a'), null, true); },
    gente: (R, c, v) => [{ x: -0.55, z: 0.42, r: 0.05, look: R.pick(['zunga1', 'zunga2', 'zunga3']), oficio: 'venda', papel: 'venda', item: FRUTAS[v], semCesto: true, preso: true, pose: POSE.chao }, { x: 0.58, z: 0.44, r: -0.1, look: R.pick(['zunga3', 'zunga2', 'mama2']), oficio: 'venda', papel: 'venda', item: ['peixe', 'ginguba', 'fruta', 'banana'][v], semCesto: true, preso: true, pose: POSE.chao }],
  },
  bancada: {
    peso: { bairro: 1.5, calmo: 1, porto: 1, baixa: 0.6, mar: 0.8 }, h: [6.5, 19.5], tam: [2.4, 1.7], sol: [[-0.85, 0.65, 0.85, 1.3, 0.9]], sombra: true, variantes: 4, chuva: true, cacos: ['#8a6238', '#e08a1e', '#c8391f', '#7d9a2c'],
    malha(g, R, v) { M.mesa(g, 0, 0.98, 1.6, 0.62, 0.72, '#9a7440'); const C = [['fruta', 'banana', 'fruta', 'ginguba'], ['banana', 'fruta', 'banana', 'pao'], ['pao', 'pao', 'ginguba', 'banana'], ['agua', 'agua', 'fruta', 'agua']][v]; for (let k = 0; k < 4; k++) M.monte(g, -0.58 + k * 0.39, 0.98, 0.72, 0.19, C[k], 14); M.sombrinha(g, 0.86, 0.62, 2.1, 1.35, [['#3d7a4b', '#f0e8d6'], ['#e0a530', '#c8391f'], ['#c8391f', '#f0e8d6'], ['#1c4a86', '#f0e8d6']][v]); M.cadeira(g, -0.1, 0.36, 0, '#ece8dd'); M.caixa(g, -1.02, 0.7, 0.36, 0.3, 0.42, '#a9814f', 0.1); M.caixa(g, -1.02, 0.72, 0.34, 0.24, 0.38, '#b98f5c', -0.1, 0.3); },
    gente: (R, c, v) => [{ x: -0.1, z: 0.36, r: 0, look: R.pick(['mama2', 'mama1', 'p1']), idade: R.pick(['adulto', 'kota']), oficio: 'venda', papel: 'venda', item: FRUTAS[v], semCesto: true, senta: CAD, pose: [[POSE.abana, 'leque'], [POSE.conversa], [0], [POSE.le, 'notas'], [POSE.abana, 'leque']], muda: true }, R.chance(0.4) && { x: 0.25, z: 1.68, r: PI, look: R.pick(['p1', 'p9', 'p3', 'p11']), idade: 'adulto', pose: [[POSE.aponta], [POSE.olha], [POSE.conversa]], muda: true }],
  },
  grelha: {
    peso: { mar: 1.8, bairro: 1.4, baixa: 0.8, calmo: 0.8, porto: 0.8 }, h: [17, 23.4], tam: [3.5, 1.95], lume: [-0.5, 2.1, 0.95, 6.5], sol: [[-1.35, 0.65, -0.35, 1.2, 0.95], [0.5, 0.7, 1.3, 1.35, 0.74]], falas: F.QUINTAL, variantes: 2, sombra: true, cacos: ['#3a3836', '#b98a4a', '#ece8dd'],
    malha(g, R, v, luz) { M.grelhador(g, -0.85, 0.95, luz); M.mesa(g, 0.9, 1.02, 0.8, 0.62, 0.72, v ? '#c8391f' : '#2a68b0'); M.cadeira(g, 0.9, 0.42, 0, '#ece8dd'); M.cadeira(g, 1.55, 1.02, -PI / 2, '#ece8dd'); M.garrafa(g, 1.1, 1.1, 0.72); M.garrafa(g, 0.72, 0.9, 0.72, '#7a3a1a'); M.caixa(g, -1.52, 0.5, 0.44, 0.38, 0.34, '#2a68b0'); M.candeeiro(g, luz, -0.85, 2.4, 0.8); M.gambiarra(g, luz, [[-0.2, 2.5, 0.05], [0.8, 2.55, 0.05], [1.7, 2.5, 0.05]]); },
    gente: R => [{ x: -0.85, z: 0.4, r: 0, look: R.pick(['mama2', 'p0', 'p13']), idade: 'adulto', oficio: 'grelha', semCesto: true, pose: [[POSE.abana, 'leque'], [POSE.trabalha, 'colher'], [POSE.trabalha, 'colher']], muda: true }, { x: 0.9, z: 0.42, r: 0, look: R.pick(['p5', 'p2', 'p13', 'p8']), idade: 'adulto', senta: CAD, pose: COMER, muda: true }, R.chance(0.75) && { x: 1.55, z: 1.02, r: -PI / 2, look: R.pick(['p4', 'p12', 'p9', 'p0']), idade: 'adulto', senta: CAD, pose: COMER, muda: true }],
    serve(c, o, e, p, C) { return o.oficio !== 'grelha' ? null : [{ t: 'Carapau grelhado com banana-pão · 600 Kz', ok: C.g.n.tem(600), v: faz(C, 'prato', ['Sai já um carapau!', 'Cuidado, que está a ferver.'], 600, 60, 'Carapau grelhado') }]; },
    vive(c, dt, C) { fumo(C, c, dt, -0.85, 0.95, 0.95, 0.15, 0.2, 1); if (c.d > 10) return; c.ts = (c.ts || 0) - dt; if (c.ts < 0) { c.ts = rnd(0.25, 0.7); C.g.audio.burst(0.4, 5400, 4300, 0.012 * longe(C, c), 'bandpass', 0.8); } },
  },
  pneus: {
    peso: { porto: 1.4, bairro: 0.9, calmo: 0.4 }, h: [7, 19], tam: [3, 1.7], sol: [[-1.4, 0.15, -0.6, 0.85, 0.7], [0.75, 0.1, 1.2, 0.9, 0.7]], falas: F.BARBA, cacos: ['#1a1a1c', '#b3261a'], sombra: true,
    malha(g) { for (let k = 0; k < 3; k++) M.pneu(g, -1.05, 0.45, k * 0.2, 0.33); M.pneu(g, -0.5, 0.16, 0, 0.32, false, 0.15); M.pneu(g, -0.24, 0.2, 0, 0.3, false, -0.1); M.pneu(g, 0.02, 1.1, 0, 0.32); M.compressor(g, 1, 0.45); g.tube([[0.35, 0.02, 0.75], [0.5, 0.03, 0.95]], 0.014, 5, M.FERRO); g.cbox(0, 1.75, 0.03, 1.5, 0.5, 0.03, col('#e0b52a')); M.em(g, 0, 0, 0, () => { for (const a of [-0.55, 0.55]) M.pneu(g, a, 0.06, 1.75 - 0.2, 0.2, false); }); for (let k = 0; k < 4; k++) g.cbox(-0.18 + k * 0.12, 1.75, 0.05, 0.07, 0.2 - (k % 2) * 0.06, 0.012, col('#b3261a')); },
    gente: R => [{ x: 0.5, z: 1.12, r: -PI / 2, look: MACACAO, idade: 'adulto', oficio: 'pneus', preso: true, pose: POSE.engraxa }, { x: -1.05, z: 0.45, r: 0.25, look: R.pick(['p2', 'p4', 'p0']), idade: 'jovem', senta: 0.23, pose: [[POSE.conversa], [POSE.come, 'garrafa'], [POSE.filma, 'camara']], muda: true }],
    serve(c, o, e, p, C) { if (o.oficio !== 'pneus') return null; const v = C.G.jogos.meuCarro(c.x, c.z, 24); return [{ t: v ? 'Dar um jeito ao meu carro · 1.000 Kz' : 'Dar um jeito ao carro (não está aqui)', ok: !!v && C.g.n.tem(1000), v: faz(C, 'remenda', ['Encosta aí. Encho, aperto e remendo.', 'Isso não é furo, é janela! Espera.'], c) }]; },
    vive(c, dt, C) { if (c.d > 16) return; c.tq = (c.tq ?? 4) - dt; if (c.tq < 0) { c.tq = rnd(5, 12); for (let k = 0; k < 3; k++) C.g.audio.tone(900 + k * 60, 700, 0.06, 0.05 * longe(C, c), 'triangle', k * 0.24); } },
  },
  danca: {
    peso: { bairro: 0.4, mar: 0.4, calmo: 0.2, baixa: 0.16 }, longe: 230, h: [17.5, 22.5], horas: (h, d) => d === 5 || d === 6 ? h > 16.5 : h > 17.5 && h < 22.5, tam: [3.4, 3], lume: [0, 2.45, 1.1, 8], semObs: true, som: true, variantes: 2, cacos: ['#16171a', '#8d9296'], sol: [[-1.35, 0.1, -0.7, 0.7, 1.1], [0.7, 0.1, 1.35, 0.7, 1.1]],
    malha(g, R, v, luz) { M.coluna(g, -1.02, 0.38, 0.12); M.coluna(g, 1.02, 0.38, -0.12); M.coluna(g, -1.02, 0.38, 0.12, 0.6, 1.05); M.caixa(g, 0, 0.4, 0.5, 0.62, 0.34, '#2a68b0'); M.radio(g, 0, 0.4, 0.62); M.gambiarra(g, luz, [[-1.6, 2.6, 0.05], [-0.4, 2.7, 0.05], [0.6, 2.7, 0.05], [1.6, 2.6, 0.05]]); },
    gente(R) { const L = [{ x: 0.42, z: 0.8, r: 0, look: R.pick(['p4', 'p12', 'p2']), idade: 'jovem', oficio: 'musico', pose: [[POSE.batuca], [POSE.festeja], [POSE.batuca], [POSE.acena]], muda: true, fora: true }]; const n = R.int(4, 5); L.push({ x: 0, z: 1.95, r: 0.2, look: R.pick(['p10', 'p4', 'p5', 'p12']), idade: 'jovem', oficio: 'musico', pose: POSE.danca, meio: true, fora: true }); for (let k = 0; k < n; k++) { const a = -1.9 + k / (n - 1) * 3.8; L.push({ x: sin(a) * 1.35, z: 1.95 + cos(a) * 1.1, r: a + PI, look: R.pick(['p5', 'p9', 'p2', 'p13', 'p3', 'p12', 'p8']), idade: 'jovem', pose: [[POSE.danca], [POSE.danca], [POSE.aplaude], [POSE.danca], [POSE.festeja], [POSE.filma, 'camara']], muda: true, fora: true }); } return L; },
    abre(c, C) { const g = C.g; c.som = g.n.m.musica?.coluna?.({ id: 'cena' + c.id, x: c.x, y: c.y + 1, z: c.z, genero: ['kuduro', 'afrohouse'][c.v], raio: 36, volume: 0.9 }) || null; }, fecha(c) { c.som?.para?.(); c.som = null; },
    // De tempos a tempos sai um do meio da roda e entra outro
    vive(c, dt, C) { c.tr = (c.tr ?? 9) - dt; if (c.tr > 0 || c.ocupada) return; c.tr = rnd(9, 16); const m = c.o.find(o => o.meio), L = c.o.filter(o => !o.meio && o.i > 1 && o.e && o.e.st === 'idle' && o.e !== C.G.conv.com); if (!m?.e || !L.length || m.e === C.G.conv.com) return; const q = L[(Math.random() * L.length) | 0], t = { x: m.x, z: m.z, yaw: m.yaw, mira: m.mira, pose: m.pose, muda: m.muda }; Object.assign(m, { x: q.x, z: q.z, yaw: q.yaw, mira: q.mira, pose: q.pose, muda: q.muda, meio: false }); Object.assign(q, t, { meio: true }); for (const o of [m, q]) C.casa(c, o); },
  },
  // ---------- Sítios certos ----------
  paragem: {
    h: [6, 20.5], horas: h => entre(h, 5.8, 9.4) || entre(h, 16.2, 20.6), tam: [7, 1.2], semObs: true, rija: true, falas: F.ESPERAM, chuva: true,
    onde(C) { for (const [x, z, nx, nz] of C.g.city.stops) { const X = x - nx * 0.9, Z = z - nz * 0.9; C.poe('paragem', X, C.g.city.ground(X, Z), Z, atan2(nx, nz), { R: 1 }); } },
    gente(R, c) { const L = [{ x: 2.3, z: 0.95, r: -0.4, look: LOTA, idade: 'jovem', oficio: 'lotador', pose: [[POSE.acena], [POSE.aponta], [POSE.acena], [POSE.telefona, 'telefone']], muda: true, fora: true }], n = R.int(3, 5); for (let k = 0; k < n; k++) L.push({ x: 3.3 + k * 0.78 + R.range(-0.08, 0.08), z: 0.35 + R.range(-0.12, 0.12), r: -PI / 2 + R.range(-0.3, 0.5), look: R.pick(['p1', 'p2', 'p6', 'p8', 'p9', 'p11', 'p0', 'p13', 'mama1']), idade: R.pick(['adulto', 'jovem', 'adulto', 'kota']), semCesto: true, pose: ESPERA, muda: true }); return L; },
    serve(c, o, e, p, C) { return o.oficio !== 'lotador' ? null : [{ t: 'Ajudar a encher o táxi', v: faz(C, 'lota', ['Tens boa voz? Então chama!', 'Grita bonito!'], c) }]; },
  },
  // Um carro estacionado e quem o lave: se a vaga estiver vazia, chega um carro cheio de poeira
  lavagem: {
    h: [6.5, 18.2], tam: [4.4, 1.9], semObs: true, rija: true, balde: [1.5, 1.2], variantes: 1,
    malha(g) { M.caixa(g, 1.9, 0.75, 0.44, 0.34, 0.36, '#2a68b0', 0.2); g.cbox(1.9, 0.62, 0.95, 0.5, 0.34, 0.012, M.PAPEL); const L = (x, P) => { for (const [a, b, c, d] of P) g.tube([[1.69 + x + a, 0.51 + b, 0.96], [1.69 + x + c, 0.51 + d, 0.96]], 0.011, 4, col('#1c4a86')); }; L(0, [[0, 0.2, 0, 0], [0, 0, 0.08, 0]]); L(0.115, [[0, 0, 0.045, 0.2], [0.045, 0.2, 0.09, 0], [0.02, 0.07, 0.07, 0.07]]); L(0.225, [[0, 0.2, 0.045, 0], [0.045, 0, 0.09, 0.2]]); L(0.335, [[0, 0, 0, 0.2], [0, 0.2, 0.08, 0.2], [0.08, 0.2, 0.08, 0], [0.08, 0, 0, 0]]); g.cbox(1.9, 0.62, 0.942, 0.42, 0.022, 0.003, col('#1c4a86')); g.cbox(1.9, 0.54, 0.942, 0.3, 0.016, 0.003, col('#1c4a86')); g.cbox(1.9, 0.7, 0.942, 0.36, 0.022, 0.003, col('#1c4a86')); M.garrafa(g, 1.72, 0.62, 0.36, '#e0a530'); },
    onde(C, R) { const g = C.g, c = g.city, L = c.parking, usa = []; for (let k = 0; k < L.length * 2 && usa.length < 26; k++) { const i = R.int(0, L.length - 1), [x, , z, y] = L[i]; if (usa.some(u => hypot(u[0] - x, u[1] - z) < 120)) continue; for (const s of [1, -1]) { const dx = cos(y) * s, dz = -sin(y) * s, X = x + dx * 2.7, Z = z + dz * 2.7; if (c.ground(x + dx * 1.9, z + dz * 1.9) < 0.1 || c.ground(x - dx * 1.6, z - dz * 1.6) > 0.1) continue; if (g.peds.ocupado(X, Z, 1.2) || !C.cabe(X, c.ground(X, Z), Z, atan2(-dx, -dz), 4.2, 0.9)) continue; usa.push([x, z]); C.poe('lavagem', X, c.ground(X, Z), Z, atan2(-dx, -dz), { vaga: i, dc: 2.7 }); break; } } },
    pode(c, C) { const g = C.g, T = g.traffic, p = g.city.parking[c.vaga], v = T.parked.get(c.vaga); if (v) return !v.removed && !v.driver && hypot(v.pos.x - p[0], v.pos.z - p[2]) < 1; return T.clear(p[0], p[2], 5.4); },
    abre(c, C) { const g = C.g, T = g.traffic, p = g.city.parking[c.vaga]; let v = T.parked.get(c.vaga); if (!v) { const k = ['hatch', 'sedan', 'suv', 'pickup'][c.id % 4]; v = new Vehicle(g, k, kindColor(k), { x: p[0], y: g.city.ground(p[0], p[2]) + 0.03, z: p[2] }, p[3], { dirt: 0.8 }); v.ctl.hand = 1; T.parked.set(c.vaga, v); } c.v = v; poeBalde(c, C); }, fecha(c) { tiraBalde(c); c.v = null; },
    gente: R => [{ x: -0.9, z: 1.32, r: 0, look: R.pick(['p4', 'p2', 'p0']), idade: 'jovem', oficio: 'lavador', pose: [[POSE.lava, 'pano'], [POSE.lava, 'pano'], [POSE.lava, 'pano'], [POSE.olha]], muda: true, fora: true }],
    serve(c, o, e, p, C) { const v = C.G.jogos.meuCarro(c.x, c.z, 26); return [{ t: v ? 'Lavar o meu carro · 1.000 Kz' : 'Lavar o meu carro (não está aqui)', ok: !!v && v !== c.v && C.g.n.tem(1000), v: faz(C, 'lavarMeu', ['É para já. Espera ali à sombra.', 'Mil, e fica a brilhar.'], c) }, { t: 'Deixa-me lavar este', v: faz(C, 'lavar', ['Toma o pano. Mas olha o fiscal!', 'Boa! Se eu gritar, esconde o balde.'], c) }]; },
    vive(c, dt, C) { const v = c.v; if (c.ocupada) return; if (c.apreendido) { c.apreendido = 0; C.parte(c); c.fechou = C.g.time + 235; return; } if (!v || v.removed || v.driver || hypot(v.pos.x - C.g.city.parking[c.vaga][0], v.pos.z - C.g.city.parking[c.vaga][2]) > 1.5) { C.parte(c); return; } const o = c.o[0], e = o.e; if (!e || e.ia || e === C.G.conv.com) return; c.tl = (c.tl ?? 9) - dt; if (c.tl < 0) { c.tl = rnd(9, 16); o.lx = o.lx === undefined ? 0 : (o.lx + 1) % 3; const Q = aLado(v, c.x, c.z), a = Q.L * [-0.5, 0.05, 0.55][o.lx], q = Q.em(a, 0.44); o.x = q.x; o.z = q.z; o.yaw = Q.yaw; o.mira = Q.em(a, -4); C.casa(c, o); } if (c.d < 14 && e.pk === POSE.lava && (c.te = (c.te || 0) - dt) < 0) { c.te = 0.55; C.G.jogos.espuma(e.pos, v); } },
  },
  pesca: {
    h: [5, 20], horas: h => entre(h, 5, 10.5) || entre(h, 15.6, 20.2), tam: [1.6, 0.8], semObs: true, chuva: true, malha(g) { M.balde(g, 0.5, -0.1, '#2a68b0'); M.banco(g, -0.55, -0.35, 0.34); M.cestoPeixe(g, 0.62, -0.62); },
    // Dos sítios à beira-mar anda-se até à água e fica-se na borda, virado para ela
    onde(C, R) {
      const g = C.g, c = g.city, L = [], agua = (x, z) => c.ground(x, z) < SEA - 0.1; for (const k of ['marginal', 'ilha', 'porto', 'fortaleza', 'bungo', 'mussulo', 'farol', 'chicala']) {
        const s = sitio(k); if (!s) continue; let n = 0; for (let i = 0; i < 70 && n < 4; i++) {
          const x0 = s.x + R.range(-60, 60), z0 = s.z + R.range(-170, 170), a = R.range(0, 2 * PI), X = sin(a), Z = cos(a); if (agua(x0, z0)) continue; let t = 0; while (t < 240 && !agua(x0 + X * t, z0 + Z * t)) t += 2.5; if (t >= 240) continue; let u = t - 2.5; for (let j = 0; j < 6; j++) { const m = (u + t) / 2; if (agua(x0 + X * m, z0 + Z * m)) t = m; else u = m; }
          const bx = x0 + X * u, bz = z0 + Z * u; let nx = 0, nz = 0; for (let j = 0; j < 16; j++) { const b = j * PI / 8; if (agua(bx + sin(b) * 1.6, bz + cos(b) * 1.6)) { nx += sin(b); nz += cos(b); } } const l = hypot(nx, nz); if (l < 0.5) continue; nx /= l; nz /= l; const x = bx - nx * 0.75, z = bz - nz * 0.75, y = c.ground(x, z);
          if (y < SEA + 0.35 || y > 4 || ![2.4, 4.5, 7].every(d => agua(x + nx * d, z + nz * d)) || ![-1.2, -0.5, 0.35].every(d => abs(c.ground(x + nx * d, z + nz * d) - y) < 0.25) || L.some(q => hypot(q[0] - x, q[1] - z) < 24) || g.peds.ocupado(x, z, 0.8)) continue; L.push([x, z]); C.poe('pesca', x, y, z, atan2(nx, nz)); n++;
        }
      }
    },
    gente: R => [{ x: 0, z: 0, r: 0, look: R.pick(PRAIA), idade: R.pick(['kota', 'adulto', 'adulto']), oficio: 'pescador', pose: POSE.pesca, mao: 'cana' }, R.chance(0.45) && { x: -0.62, z: -0.2, r: 0.35, look: R.pick(PRAIA), idade: 'adulto', pose: [[POSE.conversa], [POSE.olha], [POSE.come, 'garrafa']], muda: true }],
    serve(c, o, e, p, C) { return o.oficio !== 'pescador' ? null : [{ t: 'Deixas-me experimentar a cana?', v: faz(C, 'pesca', ['Toma. Quando a bóia afundar, puxa.', 'Segura. E fala baixo.'], c) }]; },
  },
  estica: {
    h: [5, 19], horas: h => entre(h, 5, 8.7) || entre(h, 17, 19), tam: [3.4, 3.4], semObs: true,
    onde(C, R) { const g = C.g; for (let i = 0, n = 0; i < 60 && n < 3; i++) { const z = R.range(-330, 330), v = g.peds.z.volta(-357, z, 30); if (!v) continue; const x = -357 + R.range(-1.5, 1.5), y = g.city.ground(x, z); if (g.peds.ocupado(x, z, 2.4) || C.q.em(x, z, 90).some(c => hypot(c.x - x, c.z - z) < 90)) continue; C.poe('estica', x, y, z - 1.7, 0); n++; } },
    gente: R => { const s0 = R.range(0.1, 0.9), L = [{ x: 0, z: 0.4, r: 0, look: traje('p10', '#d9531e', '#15161a'), idade: 'adulto', oficio: 'corredor', pose: POSE.estica, sem: s0, pi: 0 }]; for (const [x, z] of [[-1, 2], [0.1, 2.3], [1.15, 1.95]]) L.push({ x, z, r: PI, look: R.pick(['p10', traje('p10', '#2a68b0', '#1d2024'), traje('p9', '#c25a8a', '#1d2024')]), idade: 'jovem', oficio: 'corredor', pose: POSE.estica, sem: s0 + R.range(-0.012, 0.012), pi: R.range(0, 0.12) }); return L; },
  },
  igreja: {
    h: [8, 12.2], dias: [0], tam: [6, 5], semObs: true, rija: true, chuva: true,
    onde(C) { const g = C.g; C.poe('igreja', -283.5, g.city.ground(-283.5, 170), 170, 0); },
    gente: R => { const L = [{ x: 2.6, z: 0.4, r: -0.6, look: 'p11', idade: 'kota', oficio: 'fe', pose: [[POSE.acena], [POSE.conversa], [POSE.olha]], muda: true, fora: true }]; for (let k = 0; k < 7; k++) { const t = k < 4; L.push({ x: (k - (t ? 1.5 : 5)) * 0.82, z: t ? 1.1 : 1.95, r: 0, look: CORO[k % 2], idade: R.pick(['adulto', 'jovem', 'kota']), oficio: 'fe', pose: POSE.canta, fora: true, pi: R.range(0, 0.1) }); } return L; },
    // Um coro inventado: quatro acordes devagar, em vozes
    vive(c, dt, C) { if (c.d > 45) return; c.tc = (c.tc || 0) - dt; if (c.tc > 0) return; c.tc = 2.35; const k = c.kc = ((c.kc || 0) + 1) % 8, A = [[0, 4, 7], [0, 5, 9], [2, 7, 11], [0, 4, 7], [-3, 0, 4], [0, 5, 9], [2, 7, 11], [0, 4, 12]][k], v = 0.03 * longe(C, c); for (const n of A) { const f = 220 * pow(2, n / 12); C.g.audio.tone(f, f * 1.002, 2.5, v, 'triangle'); C.g.audio.tone(f * 2.003, f * 2, 2.2, v * 0.3, 'sine', 0.05); } },
  },
  // ---------- Gente arranjada (quem calha, os sítios e as actividades estão em moda.js) ----------
  // Sessão de fotografias: 0 alguém que vive disso, com máquina e flash; 1 três amigos num telemóvel só; 2 um telemóvel e quem o segura
  fotos: {
    h: [9, 2], horas: h => entre(h, 9, 12.4) || entre(h, 15.2, 1.6), tam: [3.2, 4.2], semObs: true, falas: F.MODA, variantes: 3, pode,
    onde(C) {
      const g = C.g, c = g.city, R = rng(4417), poe = (x, y, z, yaw) => { if (C.q.em(x, z, 64).some(o => o.tipo === 'fotos' && hypot(o.x - x, o.z - z) < 64) || !C.cabe(x, y, z, yaw, 3.2, 4.2)) return false; return !!C.poe('fotos', x, y, z, yaw); };
      for (let z = -318; z < 330; z += 72) for (let i = 0; i < 6; i++) { const X = -363 + R.range(0, 1.1), Z = z + R.range(-18, 18); if (poe(X, c.ground(X, Z), Z, PI / 2)) break; }
      const agua = (x, z) => c.ground(x, z) < SEA - 0.1; beira(C, R, ['ilha', 'fortaleza', 'chicala', 'mussulo', 'farol'].map(k => sitio(k)), 3, agua, poe);
      const m = sitio('miradouro'); for (let i = 0, n = 0; m && i < 40 && n < 2; i++) { const x = m.x + R.range(-22, 14), z = m.z + R.range(-34, 34); if (poe(x, c.ground(x, z), z, PI / 2)) n++; }
    },
    gente(R, c, v, C) {
      const L = elenco(c, C), q = (x, z, r, look, o) => ({ x, z, r, look, idade: R.chance(0.6) ? 'jovem' : 'adulto', oficio: 'modelo', semCesto: true, pose: [[POSE.posa], [POSE.posa], [POSE.posa], [POSE.ri], [POSE.conversa]], muda: true, ...o });
      if (v === 1) return [q(0, 0.95, 0, L[0], { pose: POSE.selfie, mao: 'camara', muda: false }), q(-0.56, 0.6, 0.12, L[1], { pose: [[POSE.posa], [POSE.ri], [POSE.acena], [POSE.festeja]] }), q(0.54, 0.62, -0.12, L[2], { pose: [[POSE.posa], [POSE.bolsos], [POSE.ri]] })];
      return [q(-0.38, 0.5, 0.06, L[0]), q(0.4, 0.44, -0.06, L[1]), q(0.1, v ? 2.75 : 3.1, PI, L[2], { idade: 'adulto', oficio: v ? 'modelo' : 'fotografo', foto: true, pose: v ? POSE.filma : POSE.fotografa, mao: v ? 'camara' : 'fotog', muda: false })];
    },
    serve(c, o, e, p, C) {
      if (c.v) return [{ t: 'Querem que eu tire a fotografia?', v: faz(C, 'fotografa', ['Boa! O meu braço já não estica.', 'Queremos! Toma. Apanha o mar.'], c) }];
      return [{ t: 'Posar para três fotografias · 1.000 Kz', ok: C.g.n.tem(1000), v: faz(C, 'sessao', ['Chega-te à luz. Três poses!', 'Faltava uma cara nova. Anda!'], c) }, { t: 'Deixam-me fotografar?', v: faz(C, 'fotografa', ['Toma. Mas segura bem na correia!', 'Pega. Primeiro a pose, depois o foco.'], c) }];
    },
    vive(c, dt, C) { if (c.ocupada || c.d > 40) return; c.tf = (c.tf ?? 2) - dt; if (c.tf > 0) return; c.tf = rnd(2.4, 5.6); const q = c.v === 1 ? c.o[0] : c.o[2], e = q?.e, com = C.G.conv.com; if (!e || e.gone || e === com || e.pk !== q.pose) return; clique(C.g, e.pos, longe(C, c), noite(C.g)); for (const o of c.o) if (o !== q && o.e && o.e.st === 'idle' && o.e !== com && Math.random() < 0.6) C.posa(c, o); },
  },
  // Mesa de esplanada: há sempre uma cadeira livre, a que está de costas para a rua
  esplanada: {
    h: [11, 2], horas: h => entre(h, 11, 14.8) || entre(h, 16.6, 1.8), tam: [3.1, 2.75], lume: [0.1, 1.86, 1.5, 6.5], sol: [[-0.42, 0.98, 0.42, 1.82, 0.72]], sombra: true, falas: F.ESPLANADA, variantes: 3, pode, cacos: ['#efe8d8', '#23262b', '#d9a522'],
    malha(g, R, v, luz) {
      const [ferro, almofada, pano, tampo] = [['#23262b', '#d9a522', ['#f4ead2', '#d9531e'], '#efe8d8'], ['#f1efe8', '#2f7f86', ['#f3f1e8', '#2f7f86'], '#f6f3ea'], ['#3a2a1e', '#b3261a', ['#1f5b4a', '#f0e8d6'], '#c99a5b']][v]; M.mesaR(g, 0, 1.4, 0.42, 0.72, tampo, ferro); for (const [x, z, r] of LUGARES) M.cadeiraF(g, x, z, r, ferro, almofada); M.sombrinha(g, 0, 1.4, 2.42, 1.45, pano, false);
      for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI; luz.sphere(sin(a) * 1.28, 1.99, 1.4 + cos(a) * 1.28, 0.03, 0.04, 0.03, [1, 1, 1], null, 6, 5); } luz.sphere(0.13, 0.775, 1.33, 0.022, 0.034, 0.022, [1, 1, 1], null, 6, 5); g.lathe(0.13, 1.33, [[0.001, 0.72], [0.036, 0.72], [0.04, 0.74], [0.028, 0.745], [0.001, 0.745]], 9, col('#8a6238'));
      M.garrafa(g, -0.12, 1.5, 0.72, ['#3f6b34', '#c8dfe0', '#7a3a1a'][v]); for (const [x, z] of [[-0.27, 1.32], [0.27, 1.46], [0.05, 1.17]]) g.lathe(x, z, [[0.001, 0.722], [0.031, 0.722], [0.03, 0.727], [0.005, 0.732], [0.0045, 0.79], [0.022, 0.81], [0.035, 0.838], [0.033, 0.872], [0.028, 0.872], [0.03, 0.845], [0.001, 0.843]], 9, [0.8, 0.85, 0.86]); g.lathe(-0.02, 1.4, [[0.001, 0.722], [0.09, 0.722], [0.115, 0.737], [0.001, 0.734]], 12, col('#f1eee4')); for (let k = 0; k < 17; k++) { const a = k * 2.4, d = 0.018 * Math.sqrt(k); g.sphere(-0.02 + cos(a) * d, 0.742 + (17 - k) * 0.0009, 1.4 + sin(a) * d, 0.013, 0.009, 0.01, col(k % 3 ? '#b07a42' : '#c9965a'), null, 5, 4); } M.floreira(g, -1.0, 0.18, 0.95); M.ardosia(g, 1.28, 0.5, 0.3);
    },
    onde(C) {
      const g = C.g, c = g.city, R = rng(7331), W = 3.1, D = 2.75, poe = (x, y, z, yaw, o, r = 60) => { if (C.q.em(x, z, r).some(q => q.tipo === 'esplanada' && hypot(q.x - x, q.z - z) < r) || !C.cabe(x, y, z, yaw, W, D)) return false; return !!C.poe('esplanada', x, y, z, yaw, o); };
      for (let z = -282; z < 330; z += 88) for (let i = 0; i < 22; i++) { const X = -363.2 + R.range(0, 6), Z = z + R.range(-44, 44); if (poe(X, c.ground(X, Z), Z, PI / 2)) break; }
      beira(C, R, ['ilha', 'chicala', 'mussulo', 'farol'].map(k => sitio(k)), 3, (x, z) => c.ground(x, z) < SEA - 0.1, poe);
      const L = c.fachadas.filter(f => !f.usada && f.larg > 6.5 && f.kind !== 'mausoleu' && ['mar', 'baixa', 'calmo'].includes(tipoZona(f.x, f.z))); let n = 0; for (let i = L.length - 1; i > 0; i--) { const j = R.int(0, i); [L[i], L[j]] = [L[j], L[i]]; } for (const f of L) { if (n > 21) break; if (c.sagrado?.(f.x, f.z, 12)) continue; const u = R.range(-1, 1) * Math.min(f.larg / 2 - W / 2 - 0.4, 7); if (poe(f.x + f.nz * u, f.y, f.z - f.nx * u, atan2(f.nx, f.nz), { f }, 118)) n++; }
    },
    gente(R, c, v, C) { const L = elenco(c, C), n = R.chance(0.65) ? 3 : 2; return L.slice(0, n).map((look, k) => { const [x, z, r] = LUGARES[k]; return { x, z, r, look, idade: R.chance(0.45) ? 'jovem' : 'adulto', oficio: 'esplanada', semCesto: true, senta: CAD, pose: [[POSE.conversa], [POSE.conversa], [POSE.ri], [POSE.bebe, 'taca'], [POSE.bebe, 'taca'], [POSE.filma, 'camara'], [POSE.telefona, 'telefone']], muda: true }; }); },
    serve(c, o, e, p, C) { return [{ t: 'Pagar uma rodada · 1.500 Kz', ok: C.g.n.tem(1500), v: faz(C, 'rodada', ['Assim é que é! Senta, senta.', 'Oh! Essa cadeira já tem {dona|dono}.'], c) }]; },
    vive(c, dt, C) { if (c.ocupada || c.d > 14) return; c.tc = (c.tc ?? 5) - dt; if (c.tc < 0) { c.tc = rnd(6, 15); const k = longe(C, c); C.g.audio.tone(2380, 2330, 0.3, 0.018 * k, 'sine'); C.g.audio.tone(4790, 4700, 0.16, 0.007 * k, 'sine', 0.02); } },
  },
  // Festa de rua marcada para toda a cidade (js/mod/eventos.js): é ela que a abre e fecha. Precisa de um largo com uns quatro metros à volta.
  // O DJ fica ao fundo, a roda à frente dele, aberta do lado de quem chega. Uns tantos dançam; nos telemóveis são menos
  festarua: {
    horas: () => false, chuva: true, tam: [6, 7.4], semObs: true, som: true, sombra: true, longe: 230, lume: [0, 2.7, 3.4, 11, 1.4], variantes: 2, sons: ['kuduro', 'afrohouse'], cacos: ['#16171a', '#8d9296', '#2a68b0'], sol: [[-2.35, 0.15, -1.45, 0.8, 1.7], [1.45, 0.15, 2.35, 0.8, 1.7], [-0.75, 0.55, 0.75, 1.05, 0.85]],
    malha(g, R, v, luz) {
      for (const a of [-1, 1]) { M.coluna(g, a * 1.9, 0.46, -a * 0.2, 0.95); M.coluna(g, a * 1.9, 0.46, -a * 0.2, 0.95, 0.96); M.caixa(g, a * 1.28, 0.34, 0.34, 0.34, 0.34, a > 0 ? '#c8391f' : '#2a68b0'); g.tube([[a * 2.9, 0, 0.3], [a * 2.9, 3.05, 0.3]], 0.035, 6, col('#3a3f44')); g.tube([[a * 2.7, 0, 6.6], [a * 2.7, 2.95, 6.6]], 0.03, 6, col('#3a3f44')); }
      M.mesa(g, 0, 0.8, 1.45, 0.52, 0.82, '#23262b'); g.box(-0.72, 0.06, 1.05, 0.72, 0.8, 1.065, col(v ? '#d9531e' : '#0f6d60'), null, true); g.box(-0.72, 0.36, 1.064, 0.72, 0.5, 1.07, col('#ffc93c'), null, true); for (const a of [-0.42, 0.42]) g.lathe(a, 0.78, [[0.001, 0.868], [0.17, 0.866], [0.172, 0.84], [0.001, 0.84]], 18, [0.05, 0.05, 0.055]); g.cbox(0, 0.86, 0.78, 0.3, 0.05, 0.34, [0.09, 0.09, 0.1]); for (let k = 0; k < 6; k++) g.cbox(-0.1 + (k % 3) * 0.1, 0.89, 0.7 + ((k / 3) | 0) * 0.14, 0.03, 0.02, 0.03, col(['#c8391f', '#36c5d8', '#ffc93c'][k % 3]));
      M.gambiarra(g, luz, [[-2.9, 3.0, 0.3], [0, 3.1, 0.2], [2.9, 3.0, 0.3], [2.7, 2.9, 6.6]]); M.gambiarra(g, luz, [[-2.9, 3.0, 0.3], [-2.7, 2.9, 6.6]]); M.gambiarra(g, luz, [[-2.7, 2.9, 6.6], [0, 3.0, 4.2], [2.7, 2.9, 6.6]]);
    },
    gente(R, c, v, C) {
      const L = [{ x: 0, z: 0.16, r: 0, look: R.pick(['elego5', 'jov5', 'elego2']), idade: 'adulto', oficio: 'musico', pose: [[POSE.batuca], [POSE.batuca], [POSE.festeja], [POSE.batuca], [POSE.acena]], muda: true, fora: true }, { x: 0, z: 4.2, r: 0.2, look: R.pick(['jov2', 'elega2', 'jov9', 'elego3']), idade: 'jovem', pose: POSE.danca, meio: true, fora: true }], n = 9;
      for (let k = 0; k < n; k++) { const a = 0.95 + ((k * 4) % n) / (n - 1) * (PI * 2 - 1.9), q = R.range(-0.12, 0.16); L.push({ x: sin(a) * (2.35 + q), z: 4.2 + cos(a) * (2.2 + q), r: a + PI, look: R.pick(['jov1', 'jov4', 'jov6', 'jov7', 'jov8', 'jov10', 'jov11', 'p5', 'p9', 'p12', 'elega3', 'elega8', 'elego4', 'noite1', 'noite2']), idade: 'jovem', pose: [[POSE.danca], [POSE.danca], [POSE.aplaude], [POSE.danca], [POSE.festeja], [POSE.filma, 'camara']], muda: true, fora: true }); }
      return L.slice(0, C.max < 12 ? 7 : C.max < 20 ? 9 : 11);
    },
    abre(c, C) { c.som = C.g.n.m.musica?.coluna?.({ id: 'cena' + c.id, x: c.x + c.s * 0.5, y: c.y + 1.4, z: c.z + c.c * 0.5, genero: TIPOS.festarua.sons[c.v], raio: 55, volume: 1 }) || null; }, fecha(c) { c.som?.para?.(); c.som = null; },
    vive(c, dt, C) { if (C.g.n.act) return; c.ocupada = false; TIPOS.danca.vive(c, dt, C); c.ocupada = true; }, /* de tempos a tempos sai um do meio e entra outro, como na roda pequena */
  },
  // Uma baliza de ferro com rede, a marca no chão, o guarda-redes e quem está a ver (js/acontece/penaltis.js). Podem ser três, lado a lado: a
  // variante diz para que lado há rua (0 os dois, 1 só o de −x, 2 só o de +x, 3 nenhum), e é aí que ficam as pessoas
  penaltis: {
    horas: () => false, chuva: true, tam: [5.2, 8.6], zona: [-1.9, -4.3, 1.9, -2.9], semObs: true, sombra: true, longe: 200, variantes: 4, cacos: ['#e9e6dc', '#8d9296'], sol: [[-1.72, -3.4, -1.56, -3.2, 2.1], [1.56, -3.4, 1.72, -3.2, 2.1]],
    malha(g, R, v) {
      const b = col('#ece9e0'), r = [0.72, 0.72, 0.7], X = 1.64, Y = 2.04, Z = -3.3, F = -4.15, f = (a, c) => g.tube([a, c], 0.007, 4, r); for (const s of [-1, 1]) { g.tube([[s * X, 0, Z], [s * X, Y, Z]], 0.05, 9, b); g.tube([[s * X, Y, Z], [s * X, 0, F]], 0.02, 6, b); } g.tube([[-X, Y, Z], [X, Y, Z]], 0.05, 9, b); g.tube([[-X, 0.02, F], [X, 0.02, F]], 0.02, 6, b);
      for (let k = 1; k < 12; k++) { const x = -X + k / 12 * 2 * X; f([x, Y, Z], [x, 0.02, F]); } for (let k = 1; k < 8; k++) { const t = k / 8; f([-X, Y * (1 - t), Z + (F - Z) * t], [X, Y * (1 - t), Z + (F - Z) * t]); for (const s of [-1, 1]) f([s * X, Y * (1 - t), Z + (F - Z) * t], [s * X, Y * (1 - t), Z]); }
      const c = [0.86, 0.85, 0.8], fita = (x0, z0, x1, z1) => g.top(x0, z0, x1, z1, 0.014, c); fita(-2.6, -3.34, 2.6, -3.27); fita(-2.6, -3.3, -2.53, -0.4); fita(2.53, -3.3, 2.6, -0.4); fita(-2.6, -0.47, 2.6, -0.4); g.lathe(0, 3.1, [[0.001, 0.016], [0.12, 0.014]], 14, c);
      if (v < 2) M.grade(g, -3.2, 2.7, 0.3, '#b3261a'); if (!(v & 1)) M.caixa(g, 3.2, 2.6, 0.5, 0.34, 0.36, '#3f6b34');
    },
    gente(R, c, v, C) {
      const L = [{ x: 0, z: -3.12, r: 0, look: 'bola1', variante: (c.id >> 2) % 3, idade: 'jovem', oficio: 'guarda-redes', pose: POSE.baliza, fora: true, intocavel: true }], q = C.max < 12 ? 2 : C.max < 20 ? 3 : 4, P = [[3.12, 0.9], [3.3, -1.1], [3.05, 2.1], [3.35, -2.4]].slice(0, q).flatMap(([x, z]) => [[-x, z], [x, z - 0.6]]).filter(([x]) => x < 0 ? v < 2 : !(v & 1));
      for (const [x, z] of P) L.push({ x: x + R.range(-0.12, 0.12), z: z + R.range(-0.2, 0.2), r: x < 0 ? PI / 2 : -PI / 2, look: R.pick(['jov1', 'jov2', 'jov4', 'jov6', 'jov8', 'jov10', 'p2', 'p5', 'p9', 'p12', 'elego4', 'elega3', 'mecan2']), idade: 'jovem', pose: [[POSE.aplaude], [POSE.conversa], [POSE.olha], [POSE.festeja], [POSE.filma, 'camara'], [POSE.ri]], muda: true, fora: true });
      return L;
    },
  },
};
Object.assign(TIPOS, MAIS); // a banca das flores e a mesa para dois
// Preço à vista de quem vende na rua, para as dicas
export const preco = k => VENDA[k] ? `${VENDA[k][0]} · ${fmtKz(VENDA[k][1])}` : '';
