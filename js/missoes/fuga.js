// «A kixikila», missão 2: a fuga da Comarca. A Lueji ficou a segurar a grade do banco e levaram-na. De dia leva-se-lhe a marmita
// da mãe, com gindungo até ao céu; à noite prende-se o cabo do Tio Beto à grade da vala e puxa-se quando o gerador tossir.
// Ninguém dispara e ninguém se magoa: os guardas são enganados pelo estômago, pelo gato e pela festa. Sítios: fuga_sitios.js;
// holofotes e lanternas: vigias.js. Tudo inventado.
import * as THREE from 'three';
import { Cable } from '../vehicle.js';
import { R, G } from '../physics.js';
import { Boat } from '../barco.js';
import { Body, lookDe } from '../people.js';
import { col } from '../geo.js';
import { clamp, smooth } from '../util.js';
import { POSE } from '../gente/poses.js';
import { gesto } from '../gente/gestos.js';
import { mao } from '../gente/maos.js';
import { lugarPara } from '../carros/sentado.js';
import { ALTO, brilho, comVista, naSala, paraRua, paraSala, passeia, semFicarDentro, V } from './luz_ajuda.js';
import { aoLado, aoLadoDoDede, banda, comprometido, diz, espalha, ponto, tira, DED, JOA, LUE } from './golpe.js';
import { fogueira, gradeDaVala, P0, palco, poeGrade, VALA } from './fuga_sitios.js';
import { Vigias } from './vigias.js';
import { cil } from './guiao.js';
import { zona as bairroDe } from '../mapa.js';
const { PI, sin, cos, hypot, atan2, min, max, abs, random } = Math, NORTE = PI, SUL = 0, LESTE = PI / 2, OESTE = -PI / 2;
const BON = 'Guarda Bonifácio', TOM = 'Guarda Tomás', BET = 'Tio Beto', TOR = 'Guarda da torre', CAC = 'Mestre Cacusso', AGE = 'Agente', RUA = { x: 1255, z: -598.5, yaw: 0 }, BEGE = '#e6e2d8';
// Quem tem outro namoro fica amigo da Lueji
const amor = m => m.escolheu('par') === 'amor' && !comprometido(m.n);

// ---------- Coisas ----------
const marmita = g => { for (let i = 0; i < 3; i++) { cil(g, 0, i * 0.115, 0, 0.115, 0.106, col(i % 2 ? '#8d9499' : '#b9bfc4'), 18); cil(g, 0, i * 0.115 + 0.1, 0, 0.121, 0.014, col('#d3d8dc'), 18); } for (const s of [-1, 1]) g.box(s * 0.126 - 0.008, 0.02, -0.012, s * 0.126 + 0.008, 0.42, 0.012, col('#6f767c'), null, true); g.box(-0.134, 0.41, -0.014, 0.134, 0.432, 0.014, col('#6f767c'), null, true); cil(g, 0, 0.345, 0, 0.032, 0.03, col('#c8391f'), 10); };
const mesa = g => { g.box(-0.56, 0.72, -0.32, 0.56, 0.78, 0.32, col('#6b4a2e'), null, true); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(a * 0.5 - 0.03, 0, b * 0.26 - 0.03, a * 0.5 + 0.03, 0.72, b * 0.26 + 0.03, col('#4a3220'), null, true); g.box(-0.5, 0.78, -0.2, -0.2, 0.8, 0.16, col('#f1ead6'), null, true); g.box(-0.36, 0.8, -0.18, -0.34, 0.805, 0.14, col('#1f4f8a')); };
const tambor = g => { cil(g, 0, 0, 0, 0.3, 0.88, col('#2a6bb0'), 20); for (const y of [0.02, 0.3, 0.58, 0.86]) cil(g, 0, y, 0, 0.312, 0.025, col('#1f5590'), 20); cil(g, 0, 0.885, 0, 0.275, 0.008, [0.03, 0.07, 0.09], 20, [9, 1, 1, 0.8]); };
const gancho = g => { g.tube([[0, 0.12, 0], [0, 0.02, 0], [0.055, -0.045, 0], [0.01, -0.11, 0], [-0.055, -0.07, 0]], 0.015, 7, col('#8a9096')); cil(g, 0, 0.1, 0, 0.03, 0.05, col('#5b6066'), 10); };
const tigela = g => { g.lathe(0, 0, [[0.001, 0.004], [0.07, 0.004], [0.115, 0.055], [0.11, 0.058], [0.066, 0.012], [0.001, 0.012]], 18, col('#b9bfc4')); cil(g, 0, 0.012, 0, 0.098, 0.03, col('#b8541c'), 18); for (const [x, z, r, c] of [[0.03, 0.02, 0.026, '#e9dcc0'], [-0.035, 0.03, 0.022, '#e9dcc0'], [-0.01, -0.04, 0.024, '#3f6b34'], [0.045, -0.03, 0.014, '#c8391f']]) g.sphere(x, 0.044, z, r, r * 0.7, r, col(c), null, 8, 5); };
// Uma coisa em que se bate, só enquanto a missão durar
function solido(m, x, y, z, hx, hy, hz) { const W = m.g.phys.world, b = W.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, y, z)); W.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setCollisionGroups(G.STATIC), b); m.noFim(() => W.removeRigidBody(b)); }
const nome = m => m.n.nome?.() || 'mano';

// ---------- 1. A marmita ----------
const MESA = { x: 1253.3, z: -600.7 }, BARRIL = { x: 1264.4, z: -597.6 };
// As poses do Bonifácio: prova com a mão, como se come o funge (tigela, boca, mastiga), e depois abana a boca com as duas
const F0 = V(), L0 = V(), A0 = V(), A1 = V(), P1 = V(), D1 = V(), BO = V(), rumoDe = b => { const y = b.root.rotation.y; F0.set(sin(y), 0, cos(y)); L0.set(cos(y), 0, -sin(y)); }, eixo = (o, f, l, u) => o.set(F0.x * f + L0.x * l, u, F0.z * f + L0.z * l).normalize();
const prova = (m, e, T) => { let t = 0; const bola = m.coisa(g => g.sphere(0, 0, 0, 0.021, 0.019, 0.021, col('#e9dcc0'), null, 8, 6), 0, 0, 0); bola.position.set(0.03, -0.152, 0.014); e.b?.bones[10].add(bola); e.aposPose = (b, dt) => { t += dt; rumoDe(b); const v = smooth(0.45, 0.95, t), d = smooth(1.45, 1.95, t); b.bones[1].rotateX(0.2 * (1 - v)); if (t > 1.25) { bola.visible = false; b.bones[4].rotateX(sin(t * 15) * 0.04 * (1 - smooth(2.7, 3.2, t))); } b.bones[4].localToWorld(BO.set(0, 0.05, 0.125)); eixo(D1, 0.8 - 1.3 * v, 0.1 + 0.62 * v, -0.6 + 1.0 * v); eixo(P1, -0.2 - 0.5 * v, 0.4 - 0.55 * v, -0.75 + 1.05 * v); A0.set(T.x, T.y, T.z).lerp(BO, v).addScaledVector(D1, -0.1); A0.y += sin(v * PI) * 0.06; const r = b.root.position; A1.set(r.x + F0.x * 0.3 - L0.x * 0.13, r.y + 1.1, r.z + F0.z * 0.3 - L0.z * 0.13); mao(b, 'D', A0.lerp(A1, d), smooth(0, 0.2, t), P1, D1, 0.8); }; };
const abana = e => { let t = 0; e.aposPose = (b, dt) => { t += dt; rumoDe(b); const w = smooth(0, 0.15, t); b.bones[4].rotateY(sin(t * 13) * 0.17 * w); b.bones[1].rotateX(-0.07 * w); b.bones[4].localToWorld(BO.set(0, 0.03, 0.115)); for (const [q, s] of [['D', -1], ['E', 1]]) { const k = sin(t * 23 + s); A0.copy(BO).addScaledVector(F0, 0.15 + 0.035 * k).addScaledVector(L0, s * 0.1); A0.y += -0.07 + 0.05 * k; mao(b, q, A0, w, eixo(P1, -0.85, -s * 0.3, -0.2), eixo(D1, 0.12, -s * 0.5, 0.85), 0.9); } }; };
// Cabeça no barril: dobra-se pela cintura e fica
const mergulha = (m, e) => { let k = 0; e.yaw = LESTE; e.aposPose = b => { k = min(1, k + 0.05); const s = sin(m.g.time * 7) * 0.05 * k; b.bones[1].rotation.x += 0.8 * k + s; b.bones[2].rotation.x += 0.55 * k; b.bones[4].rotation.x += 0.35 * k; }; };
async function levaMarmita(m) {
  const { g, p } = m, jo = m.quem; m.semPolicia(); const M0 = m.coisa(marmita, p.pos.x, p.pos.y, p.pos.z); if (jo && !jo.gone && m.dist(jo) < 9) { m.comCoisa(jo, M0); m.junto(m.fala(JOA, 'Leva direitinha, que o calulu entorna.')); await m.recebe(jo, M0, { texto: 'Receber a marmita', r: 2, alt: 1.6, txt: 'Recebe a marmita da Mamã Joaquina' }); } else m.leva(M0, 'maos'); m.obj(''); await m.fala(JOA, 'E não a abras no caminho. Queima os olhos.');
  let bon, tom, fila; const mx = MESA.x, mz = MESA.z, bx = BARRIL.x, bz = BARRIL.z, y = m.chao(mx, mz);
  await m.corta(['Comarca da Terra Vermelha', '15h · Hora da visita'], () => {
    m.hora(15.02); m.poeJogador(1254.7, -589.8, NORTE); g.focus.copy(p.pos); g.sky.envT = 99; m.coisa(mesa, mx, y, mz); solido(m, mx, y + 0.4, mz, 0.56, 0.4, 0.32); m.coisa(tambor, bx, m.chao(bx, bz), bz); solido(m, bx, y + 0.45, bz, 0.3, 0.45, 0.3);
    m.coisa(tigela, mx - 0.12, y + 0.79, mz - 0.1); bon = m.pessoa('policia', mx, mz - 0.74, SUL, { nome: BON, face: false }); tom = m.pessoa('policia', 1259.7, -601.9, -0.35, { nome: TOM, face: false, set: { variante: 1 } }); fila = [['mama2', 1251.2, -599.3], ['func2', 1250.1, -599.6], ['zunga2', 1249, -599.2]].map(([l, x, z]) => m.pessoa(l, x, z, LESTE, { face: false }));
  });
  m.junto(espalha(m, [[fila[1], 'Hoje a fila está curta. Só três horas.', 3.4], [fila[2], 'Que cheirinho…', 2.4]])); await m.usa(bon, 'Mostrar a marmita', 0, { r: 2.9, alt: 1.8, txt: 'Mostra a marmita ao guarda da mesa' }); m.obj(''); m.olha(bon, p); m.junto(espalha(m, [[fila[0], 'Com comida passa à frente. É a regra.', 1]]));
  if (await m.conversa(bon, BON, ['Alto aí. O que traz na marmita?'], [{ t: 'Funge com calulu.', v: 'f' }, { t: 'Sopa fria.', v: 's' }]) === 's') await m.fala(BON, 'Sopa fria? Cheira a calulu até ao portão!');
  if (await m.conversa(bon, BON, ['Tenho de provar. É o regulamento.'], [{ t: 'Prove à vontade, chefe.', v: 'p' }, { t: 'Eu não provava, chefe.', v: 'n' }]) === 'n') await m.fala(BON, 'Quem manda no regulamento sou eu.');
  // Prova, gosta, arrepende-se
  const C = await m.poe({ x: mx + 0.16, y: y + 0.78, z: mz + 0.02 }); bon.yaw = SUL; let fogo = 0; const corre = () => { if (fogo > 1) return; fogo = 2; bon.larga?.(); bon.aposPose = null; g.audio.voz?.('susto', bon.pos.x, y + 1.6, bon.pos.z, 0.4); m.junto(passeia(m, bon, [[1255.4, -601.3], [1257.8, -598.5], [bx - 0.55, bz + 0.03]], 5.2).then(() => { fogo = 3; mergulha(m, bon); })); };
  brilho(m, (_, dt) => { if (!fogo || bon.gone) return; if (fogo === 1) { /* vapor pelas orelhas */ for (const s of [-1, 1]) if (random() < (dt || 0.016) * 34) g.fx.smoke.add({ x: bon.pos.x + s * 0.12, y: bon.pos.y + 1.63, z: bon.pos.z, vx: s * (0.7 + random() * 0.4), vy: 0.5, vz: 0, l: 0.55, s0: 0.03, s1: 0.24, r: 0.96, g: 0.95, b: 0.93, a: 0.5, drag: 1.6 }); return; } if (fogo === 3) { if (random() < (dt || 0.016) * 1.6) { g.fx.splash({ x: bx, y: y + 0.92, z: bz }, 4, 0.22); g.audio.burst?.(0.2, 900, 300, 0.12); } } else if (random() < (dt || 0.016) * 22) g.fx.smoke.add({ x: bon.pos.x, y: bon.pos.y + 1.72, z: bon.pos.z, vx: 0, vy: 1.1, vz: 0, l: 0.7, s0: 0.1, s1: 0.55, r: 0.95, g: 0.94, b: 0.92, a: 0.4, drag: 1 }); });
  await m.cena([
    { de: [1254.6, y + 1.66, -599.2], ate: [1254.3, y + 1.62, -599.5], olha: [1253.2, y + 1.3, -601.3], fov: 38, faz: () => prova(m, bon, { x: mx - 0.12, y: y + 0.85, z: mz - 0.1 }), fala: [BON, 'Hum… Está bom. Está mesmo…'], seg: 3.2 },
    { de: [1253.4, y + 1.6, -599.72], ate: [1253.35, y + 1.6, -599.95], olha: [1253.3, y + 1.55, -601.44], fov: 34, faz: () => { fogo = 1; abana(bon); g.audio.voz?.('susto', bon.pos.x, y + 1.6, bon.pos.z, 0.2); }, fala: [BON, 'ÁGUA! ÁGUA!'], seg: 2 },
    { de: [1257.6, y + 2.0, -592.2], olha: bon, fov: 44, faz: corre, seg: 2.6 },
    { de: [1257.7, y + 1.64, -599.3], ate: [1257.95, y + 1.62, -599.6], olha: [1259.72, y + 1.45, -601.9], fov: 34, faz: () => m.olha(tom, { x: 1262, z: -598 }), fala: [TOM, 'Bonifácio? … Pronto, foi provar.'] },
    { de: [1257.4, y + 1.65, -600.2], olha: tom, fov: 36, faz: () => m.olha(tom, { x: 1255, z: -598 }), fala: [TOM, 'Entre. Dez minutos. E nada de limas.'] },
  ]); corre(); await m.pega(C, { texto: 'Levar a marmita', r: 1.9, txt: 'Leva o que sobrou da marmita', alt: 0.5 }); await m.vai(1255, -603.3, { txt: 'Entra pelo portão', r: 1.4, pe: true }); m.obj('');
}

// ---------- 2. Hora de visita ----------
async function visita(m) {
  const { g, n, p } = m, S = n.m.sentar; semFicarDentro(m, ['parla'], () => RUA); m.noFim(() => { if (S) delete S.tecla; }); const s = await paraSala(m, 'parla', RUA, { x: P0.entrada[0], z: P0.entrada[1], yaw: NORTE }); m.semPolicia(); m.hora(15.12); if (!m.peso) m.leva(m.coisa(marmita, 0, 0, 0), 'maos');
  const lue = naSala(m, s, 'luejip', P0.lueji[0], P0.lueji[1], SUL, { nome: LUE, senta: 0.46 }), q = s.mundo(...[P0.banco[0], 0, P0.banco[1]]), w = (x, h, z) => s.mundo(x, h, z).toArray(); await m.dorme(0.4); g.fade(0); m.junto(espalha(m, [[lue, 'Aqui! Cadeira dois!', 2.5]]));
  await m.usa(ponto(s, P0.banco[0], P0.banco[1] + 0.15), 'Sentar à frente da Lueji', 0, { r: 1.35, alt: 1.6, txt: 'Senta-te na cadeira 2, à frente da Lueji' }); m.obj(''); await m.poe({ x: q.x + 0.47, y: ALTO + 0.98, z: q.z - 0.84 });
  if (S) { S.tecla = () => false; const pe = s.mundo(P0.banco[0] - 0.55, 0, P0.banco[1] + 0.1); S.senta({ x: q.x, y: q.y, z: q.z, h: 0.46, yaw: NORTE, px: pe.x, pz: pe.z, s }); let t = 0; await m.espera(dt => (t += dt) > 4 || S.k >= 1); }
  const DELA = [w(-1.98, 1.3, 0.6), w(-1.52, 1.12, -0.98), 38], MINHA = [w(-2.0, 1.38, -0.62), w(-1.55, 1.12, 1.05), 40], ve = ([a, b, f], h) => comVista(m, a, b, f, h, true);
  await ve(DELA, async () => {
    await m.falas([[LUE, 'Outra vez uma grade entre nós.'], [LUE, 'Já parece combinado.']]); const r = await m.conversa(lue, LUE, ['Trouxeste-me o quê?'], [amor(m) ? { t: 'Hoje jantamos juntos, amor.', v: 'j' } : { t: 'Viemos buscar-te.', v: 'b' }, { t: 'O almoço da tua mãe.', v: 'm' }]);
    await m.fala(LUE, r === 'j' ? 'Num sítio com sistema. Foi o combinado.' : r === 'b' ? 'Eu sabia. A kixikila não deixa ninguém para trás.' : 'Da minha mãe? Então o Bonifácio já está a chorar.');
  });
  await ve(MINHA, () => m.falas([[LUE, 'Ouve bem. Nas traseiras há uma vala com uma grade.'], [LUE, 'Está podre de ferrugem. Um puxão de carro e sai inteira.']]));
  await ve(DELA, () => m.falas([[LUE, 'Às dez da noite o gerador começa a tossir. É aí que puxas.'], [LUE, 'E foge dos holofotes, que a vala vê-se da torre.'], [LUE, 'Hoje estou na limpeza da lavandaria. A vala começa lá.']]));
  await m.falas([['Guarda', 'Acabou a visita!'], [LUE, amor(m) ? 'Às dez. Não te atrases, amor.' : 'Às dez. Não te atrases.'], [`${BON} (ao longe)`, 'Isto é fogo! … Ainda há mais?']]); if (S?.q) S.levanta(); await m.dorme(0.6); if (S) delete S.tecla;
}

// ---------- 3. O cabo do Tio Beto ----------
// A carrinha: a mesma toda a noite, com o Dedé ao lado
function carrinha(m, x, z, yaw) { let v = m.d.v; if (!v || v.removed) { v = m.d.v = m.carroEm('pickup', x, z, BEGE, { yaw }); v.lock = null; } v.teleport(x, m.chao(x, z) + 0.12, z, yaw); v.ctl.throttle = v.ctl.steer = v.ctl.brake = 0; v.ctl.hand = 1; if (!v.comDede) { v.comDede = true; aoLadoDoDede(m, v); } m.g.traffic.desocupa(x, z, 12); return v; }
const aoVolante = (m, v) => { const p = m.p; if (p.car !== v) { if (p.car) p.exit(); p.place(v.pos.x + 1.8, v.pos.y + 0.2, v.pos.z, 0); p.enter(v, true); } p.cam.t = null; m.g.focus.copy(v.pos); };
const calado = m => { m.largaPeso(); m.semPolicia(); if (m.n.dentro) paraRua(m, RUA, 0); m.g.sky.envT = 99; };
async function cabo(m) {
  const { g, p } = m, H = m.M.done > 0; let beto, v; await m.corta(['Oficina do Tio Beto', '21h40'], () => { calado(m); m.hora(21.66); m.poeJogador(18.6, 190.4, -2.4); g.focus.copy(p.pos); v = carrinha(m, 14.6, 186, NORTE); beto = m.pessoa('beto', 16.4, 188.7, 0.6, { nome: BET }); });
  if (await m.falaCom(beto, [H ? 'Um cabo de reboque? A esta hora?' : 'Cinco anos fora, e a primeira coisa que me pedes é um cabo?'], [{ t: 'É para puxar uma coisa.', v: 'p' }, { t: 'Amanhã explico.', v: 'a' }], { quem: BET, txt: 'Fala com o Tio Beto', texto: 'Falar com o Tio Beto' }) === 'p') await m.fala(BET, 'Puxar o quê? … Não. Não me digas.'); else await m.fala(BET, 'Amanhã nunca explicas nada.');
  m.junto(m.falas([[BET, 'Está preso atrás. Traz-ma inteira, ouviste? Inteira!'], [BET, 'E o cabo também!']])); await m.entra(v, 'Entra na carrinha do Tio Beto');
  await m.corta(['Estrada de Catete', '21h55'], () => { m.some(beto); m.hora(21.92); carrinha(m, 1010, -570.4, LESTE); aoVolante(m, v); }); m.cuida(v, 'A carrinha do Tio Beto ficou em sucata'); v.ctl.hand = 0;
  m.junto(m.falas([[DED, 'Damos a volta à prisão e entramos pela rua de trás.'], [DED, 'Se perguntarem, somos da companhia das águas.'], [DED, 'De noite. Com um cabo. Normalíssimo.']])); await m.vai(1262, -675.4, { txt: 'Leva a carrinha para trás da prisão', r: 5, carro: v, parar: true, aviso: 'Volta para a carrinha do Tio Beto' });
  m.obj(''); await m.fala(DED, 'Deixa, que eu manobro.'); g.fade(1); await m.dorme(0.6); atras(m); await m.dorme(0.3); g.fade(0);
}

// ---------- 4. O holofote ----------
const POSTO = { x: VALA.x, z: -677.35 }, Y = VALA.y, FAIXA = [-673.4, -669.5], noNicho = P => P.z > FAIXA[1] && abs(P.x - VALA.x) < VALA.w + 0.1, TRASEIRA = v => V(0, 0.5, -v.S.L / 2 - 0.05);
// Os lugares de estacionar da rua de trás ficam guardados: senão nascia um furgão em cima do cabo
function lugares(m, on) { m.vagas = on; const E = m.g.traffic.estac; if (E?.reserva) for (let x = 1219; x <= 1292; x += 3) for (const z of [-674.8, -685.2]) E.reserva(x, z, on); }
// Enquanto se anda à volta da vala, a Rua do Polo Industrial fica vazia: nem carros, nem quem lá esteja parado a conversar
function ruaVazia(m, on = true) { const g = m.g, T = g.traffic; if (m.vazia === undefined) { m.vazia = T.max; m.gente = g.density ?? 1; m.noFim(() => { T.max = m.vazia; lugares(m, false); }); } T.max = on ? 0 : m.vazia; if (on !== !!m.vagas) lugares(m, on); g.density = on ? 0 : m.gente; if (!on) return; T.desocupa(1255, -680, 70); const perto = p => hypot(p.x - 1255, p.z + 676) < 62; for (const u of [...g.vehicles]) if (u !== m.d.v && u.ai && !u.keep && !u.owned && !u.remoto && u.driver !== 'player' && perto(u.pos)) { u.ai.larga?.(); u.remove(); } for (const e of [...g.peds.list]) if (!e.keep && !e.meu && !e.sala && !e.gone && perto(e.pos)) g.peds.remove(e); }
function atras(m) { const g = m.g; calado(m); if (m.g.sky.hour < 21.95 || m.g.sky.hour > 23) m.hora(22); ruaVazia(m); const v = carrinha(m, POSTO.x, POSTO.z, NORTE); aoVolante(m, v); const f = poeGrade(g); f.emprestada = f.visible = true; m.noFim(() => poeGrade(g)); m.M.guards.length = 0; m.cuida(v, 'A carrinha do Tio Beto ficou em sucata'); return v; }
// O gerador da Comarca trabalha, tosse, e enquanto tosse os holofotes apagam-se e ninguém ouve nada
class Gerador {
  constructor(m, W, bom = 5.6, mau = 3) { Object.assign(this, { m, g: m.g, W, bom, mau, t: bom, mal: false, s: 0 }); }
  passo(dt) {
    const g = this.g, A = g.audio, P = g.focus, v = clamp(1.15 - hypot(P.x - 1255, P.z + 650) / 90, 0.1, 1); this.t -= dt; this.s -= dt; if (this.t <= 0) { this.mal = !this.mal; this.t = this.mal ? this.mau : this.bom; this.s = 0; if (this.mal) g.vida.fala.diz({ x: 1251.5, y: Y + 3.2, z: -666.4 }, 'Cof! Cof! Cof!', 2.4, 0, 'gerador'); }
    if (this.s <= 0) { if (this.mal) { this.s = 0.34 + random() * 0.25; A.burst?.(0.16, 210, 60, 0.42 * v); A.tone?.(74, 38, 0.2, 0.2 * v, 'sawtooth'); } else { this.s = 0.24; A.tone?.(58, 56, 0.27, 0.075 * v, 'sawtooth'); } } const on = !this.mal || this.t < 0.45 && ((this.t * 14) | 0) % 2 === 0; for (const F of this.W.F) F.on = on;
  }
}
const holofotes = m => { const W = new Vigias(m, { enche: 0.85, vaza: 0.6, texto: 'Holofote em cima de ti' }), T = m.c.prisao.torres, h = Y + 9.1; W.farol([T[0][0], h, T[0][1] - 1.95], [[1233, -671.2, 0.3], [1258, -670.9, 0.3]], { raio: 2.5, vel: 4.6 }); W.farol([T[1][0], h, T[1][1] - 1.95], [[1278, -670.8, 0.2], [1243, -671.3, 0.3]], { raio: 2.5, vel: 4.2 }); return W; };
const GATO = [['Ó da vala! Quem está aí?', 'Miau.', 'Ah. É só o gato.'], ['Outra vez esse gato?', 'Miau… miau.', 'Está gordo, o gato.'], ['Esse gato tem botas!', 'Béééé.', 'E agora trouxe uma cabra!']];
async function holofote(m) {
  const { g, p } = m, v = m.d.v, W = holofotes(m), ger = new Gerador(m, W, 1e9), H = V(); let vezes = 0, apanhado = false, fim = false, onde = null;
  W.calmo = () => apanhado || !!p.car || p.pos.z < FAIXA[0] || noNicho(p.pos);
  // Apanhado: volta para junto da carrinha com o que tinha na mão, e o Dedé trata da torre
  const volta = async () => { const L = GATO[vezes++ % 3]; g.audio.fail?.(); g.fade(1); await m.dorme(0.45); p.place(1251.7, m.chao(1251.7, -676) + 0.05, -676, SUL); p.cam.yaw = SUL; p.cam.t = null; g.fade(0); for (const F of W.F) F.vel *= 0.86; await m.falas([[TOR, L[0]], [DED, L[1]], [TOR, L[2]]]); W.k = 0; apanhado = false; };
  m.junto(m.espera(dt => { if (fim) return true; ger.passo(dt); const q = W.update(dt); p.furtivo = !p.car && p.pos.z > FAIXA[0] && p.pos.z < FAIXA[1]; if (q && !apanhado) { apanhado = true; m.junto(volta()); } return false; })); m.noFim(() => { p.furtivo = false; });
  m.junto(m.falas([[DED, 'Chegámos. Eu fico aqui a parecer que trabalho.'], [DED, 'Espera que a luz passe e corre para a vala.']])); const cauda = v.world(TRASEIRA(v)), k = m.coisa(gancho, cauda.x, cauda.y, cauda.z + 0.06); await m.pega(k, { como: 'mao', texto: 'Pegar no gancho', r: 1.8, txt: 'Sai e pega no gancho, na traseira da carrinha', alt: 1.2 });
  // O cabo, da carrinha à mão: aqui só se vê, não puxa
  const C = new Cable(g, v, TRASEIRA(v), { pos: H, body: null, isPlayer: true, S: { mass: 80 } }, V(), 8.2); v.cable = null; onde = () => p.b.bones[10].getWorldPosition(H); const corda = brilho(m, () => { if (!C.dead) { onde(); C.render(); } }), larga = () => { corda(); if (!C.dead) C.release(); }; m.noFim(larga); k.position.set(0, -0.12, 0.03); g.audio.golpe?.('chapa', 0.3, p.pos.x, p.pos.y, p.pos.z);
  await m.usa({ x: VALA.x, y: Y + 0.6, z: VALA.z - 0.5 }, 'Prender o gancho à grade', 1.1, { r: 1.05, txt: 'Leva o gancho até à vala sem a luz te apanhar', gesto: 'mexe', alt: 1.3 }); m.obj(''); m.largaPeso(); m.d.preso = 1; const gr = m.coisa(gancho, VALA.x, Y + 0.72, VALA.z - 0.07); onde = () => H.set(VALA.x, Y + 0.7, VALA.z - 0.1); g.audio.golpe?.('chapa', 0.5, VALA.x, Y, VALA.z);
  // A Lueji do lado de dentro
  g.fade(1); await m.dorme(0.4); fim = true; p.furtivo = false; aoVolante(m, v); const lue = m.pessoa('luejip', VALA.x - 0.06, VALA.z + 0.62, NORTE, { nome: LUE, face: false, y: Y - 0.66 }), luz = brilho(m, () => g.fx.lume(VALA.x - 0.35, Y + 1.35, VALA.z - 1.15, 4.4, [4.2, 3.5, 2.6])); await m.dorme(0.3); g.fade(0);
  await m.cena([{ de: [VALA.x + 0.44, Y + 0.86, VALA.z - 1.1], ate: [VALA.x + 0.36, Y + 0.86, VALA.z - 0.95], olha: [VALA.x - 0.04, Y + 0.95, VALA.z + 0.62], fov: 36, fala: [LUE, 'Chegaste! Cheiras a gindungo.'] }, { de: [VALA.x - 0.5, Y + 0.86, VALA.z - 1.05], olha: [VALA.x - 0.08, Y + 0.96, VALA.z + 0.62], fov: 34, fala: [LUE, 'Puxa só quando ele tossir. Senão acordas a prisão toda.'] }]);
  m.some(lue); luz(); larga(); W.fim(); m.tiraCoisa(gr);
}

// ---------- 5. Puxa! ----------
const BARULHO = [['Que barulho é esse?', 'É só o meu estômago, chefe!'], ['Outra vez esse estômago?', 'Comi calulu, chefe!'], ['Esse estômago devia ver um médico.', 'Amanhã sem falta, chefe!']];
async function puxa(m) {
  const { g, p } = m, v = m.d.v, f = gradeDaVala(g), W = holofotes(m), ger = new Gerador(m, W), gr = m.coisa(gancho, VALA.x, Y + 0.72, VALA.z - 0.07); W.calmo = () => true; f.emprestada = true; let C = null, k = 0, puxoes = 0, bar = 0, graca = 0, av = 0, vezes = 0, tx = ''; const ancora = { pos: f.position, body: null, S: { mass: 2600 } }; f.visible = true;
  const prende = () => { if (C && !C.dead && g.cable === C) return; if (g.cable) p.dropCable(); const t = v.world(TRASEIRA(v)), d = hypot(t.x - f.position.x, t.y - f.position.y, t.z - f.position.z); g.cable = C = new Cable(g, ancora, V(0, 0.05, -0.09), v, TRASEIRA(v), max(d, 5.5) + 0.35); }; prende(); m.noFim(() => { if (g.cable === C && C) p.dropCable(); else if (C && !C.dead) C.release(); }); v.ctl.hand = 0;
  m.junto(m.fala(DED, 'Ouve o gerador. Quando tossir, acelera!'));
  await comVista(m, [VALA.x + 6.2, Y + 2.7, -684.2], [VALA.x + 0.3, Y + 0.9, -671.6], 52, () => m.espera(dt => {
    ger.passo(dt); W.update(dt); if (p.car !== v) { if (tx !== 'v') { tx = 'v'; m.obj('Volta para a carrinha'); g.hud.race(); } m.marcaEm(v, 2.4, 3); return false; } if (tx === 'v') m.semMarca(); prende(); graca = ger.mal ? 0.35 : graca - dt; const tosse = graca > 0, gas = v.ctl.throttle > 0.25, t = tosse ? 'p' : 'e'; if (t !== tx) { tx = t; m.obj(tosse ? 'Agora! Acelera!' : 'Espera que o gerador tussa'); }
    if (tosse && gas && C.tension > 4000) k += dt / 1.3; else if (gas && !tosse) bar += dt / 1.5; bar = max(0, bar - dt * 0.22); if (bar > 0.02 && !tosse) g.hud.race(null, null, null, min(1, bar), 'Barulho'); else g.hud.race(null, null, null, min(1, (puxoes + k) / 3), 'A grade está a ceder');
    if (bar >= 1) { bar = 0; if (g.time > av) { av = g.time + 6; const L = BARULHO[vezes++ % 3]; m.junto(m.falas([[TOR, L[0]], [DED, L[1]]])); } }
    if (k >= 1) { k = 0; puxoes++; f.position.z -= 0.2; f.rotation.x = -0.05 * puxoes; gr.position.z -= 0.2; const q = f.position; g.audio.golpe?.('chapa', 1, q.x, q.y, q.z); g.audio.burst?.(0.35, 1500, 160, 0.4); g.audio.tone?.(190, 60, 0.45, 0.16, 'square'); g.fx.sparks(q, 14); g.fx.dust(q, 7, [0.5, 0.45, 0.38], 0.5); if (puxoes < 3) g.vida.fala.diz({ x: q.x, y: q.y + 0.6, z: q.z }, 'Crac!', 1.4, 0, 'crac'); C.release(); g.cable = null; } return puxoes >= 3;
  })); g.hud.race(); m.obj(''); if (g.cable) p.dropCable(); m.tiraCoisa(gr); v.ctl.throttle = 0; v.ctl.hand = 1; await sai(m, W); g.fade(1); await m.dorme(0.6); W.fim(); naEstrada(m); await m.dorme(0.3); g.fade(0);
}
// A grade no passeio e a Lueji cá fora
async function sai(m, W) {
  const { g } = m, v = m.d.v, f = gradeDaVala(g); f.position.set(VALA.x - 0.35, Y + 0.13, -672.4); f.rotation.set(PI / 2, 0, 0.25); g.audio.golpe?.('chapa', 1, f.position.x, Y, f.position.z); g.fx.dust(f.position, 12, [0.5, 0.45, 0.38], 0.8); for (const F of W.F) F.on = true;
  const lue = m.pessoa('luejip', VALA.x, -669.35, NORTE, { nome: LUE, face: false }); let foge = false; const corre = () => { if (foge) return; foge = true; m.junto(passeia(m, lue, [[1250.6, -672.4], [1250.75, -676.6]], 3.6)); }; m.junto(m.espera(dt => { W.update(dt); return W.acabou; })); const luz = brilho(m, () => g.fx.lume(lue.pos.x + 0.9, Y + 1.9, lue.pos.z - 1.5, 5.5, [2.6, 2.1, 1.5]));
  await m.cena([
    { de: [VALA.x + 2.5, Y + 1.25, -672.7], ate: [VALA.x + 2.1, Y + 1.35, -672.1], olha: [VALA.x, Y + 1.1, -669.3], fov: 42, fala: [LUE, 'Cheira a esgoto.'] },
    { de: [VALA.x - 1.5, Y + 1.6, -670.9], olha: lue, fov: 38, fala: [LUE, 'Não. Cheira a liberdade.'] },
    { de: [VALA.x + 4.6, Y + 1.7, -676.6], ate: [VALA.x + 4.2, Y + 1.6, -676.9], olha: [VALA.x + 0.7, Y + 0.95, -671.4], fov: 52, faz: corre, fala: [DED, 'Entra, entra! Já nos ouviram!'] },
  ]); luz(); m.some(lue);
}
const comLueji = (m, v) => { if (v.comLueji) return; const L = v.asp?.gente, q = m.g.companhia?.livre?.(v); if (!L || !q) return; v.comLueji = true; L.push(lugarPara({ look: 'luejip', v: 0, escala: 1 }, q.i)); };

// ---------- 6. Três estrelas ----------
const FUGA = { x: 1262, z: -677.2 }; export const META = { x: 795, z: -941 };
// Na rua de trás, já virados para Cacuaco, com a grade deitada na ponta do cabo
function naEstrada(m) {
  const g = m.g; calado(m); if (g.sky.hour < 21.95 || g.sky.hour > 23) m.hora(22.1); ruaVazia(m); const v = carrinha(m, FUGA.x, FUGA.z, LESTE); aoVolante(m, v); comLueji(m, v); m.M.guards.length = 0; if (g.cable) m.p.dropCable();
  if (!m.ferro) { const W = g.phys.world, b = m.ferro = W.createRigidBody(R.RigidBodyDesc.dynamic().setAngularDamping(2).setLinearDamping(0.15)), f = gradeDaVala(g); W.createCollider(R.ColliderDesc.cuboid(0.76, 0.56, 0.05).setMass(110).setFriction(0.5).setCollisionGroups(G.PROP), b); f.emprestada = f.visible = true; m.noFim(() => { if (g.cable?.a?.ferro || g.cable?.b?.ferro) m.p.dropCable(); m.ferro = null; W.removeRigidBody(b); poeGrade(g); }); brilho(m, () => { if (!m.ferro) return; /* entre dois passos da física, como os carros */ const t = b.translation(), q = b.rotation(), u = b.linvel(), a = 1 / 120 - (g.acc || 0); f.position.set(t.x - u.x * a, t.y - u.y * a, t.z - u.z * a); f.quaternion.set(q.x, q.y, q.z, q.w); }); }
  const b = m.ferro, L = v.S.L / 2 + 0.05 + 4 + 0.53, x = v.pos.x - sin(LESTE) * L, z = v.pos.z, q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), LESTE).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), PI / 2)), o = { x: 0, y: 0, z: 0 }; b.setTranslation({ x, y: m.chao(x, z) + 0.12, z }, true); b.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true); b.setLinvel(o, true); b.setAngvel(o, true);
  g.cable = new Cable(g, v, TRASEIRA(v), { body: b, S: { mass: 110 }, pos: gradeDaVala(g).position, ferro: true }, V(0, 0.53, 0), 4.2); return v;
}
async function tresEstrelas(m) {
  const { g, n, p } = m, v = m.d.v, P = g.police, b = m.ferro, meta = { x: META.x, y: m.chao(META.x, META.z), z: META.z }; ruaVazia(m, false); P.on = true; P.heat = 3; P.seen = 0; P.quando = g.time; P.t = 9; m.cuida(v, 'A carrinha do Tio Beto ficou em sucata'); v.ctl.hand = 0; let chegam = 2, prox = 1.2, t = 0, tx = '', quieto = 0, av = 0, ras = 0, presa = !!g.cable, disse = 0, folga = 0; const rasto = []; const longe = (u, q) => hypot(u.v.pos.x - q.x, u.v.pos.z - q.z);
  m.junto(m.falas([[AGE, 'Chefe, roubaram a grade!'], ['Chefe', 'E a presa?'], [AGE, 'Foi atrás da grade.'], [LUE, 'Estamos a arrastar a prisão atrás de nós!'], [DED, 'Se eles colarem, larga-lhes a grade!'], [DED, 'Vai para a praia do Cacuaco. Hoje há festa.']]));
  g.setRoute(meta.x, meta.z); await m.espera(dt => {
    t += dt; /* As duas primeiras patrulhas saem logo ali da Comarca: colam-se e apanham com a grade */ if (chegam && t > prox) { prox = t + 1; const s = P.origem(32, 78, P.C = P.campo(v.pos.x, v.pos.z)), d = s && g.traffic.spawn('policia', s); if (d?.v) { chegam--; prox = t + 3.5; d.v.siren = true; d.mode = 'chase'; d.v.o.full = false; d.v.tune = 1.16; P.units.push({ v: d.v, d, bias: chegam ? 2 : -2, veT: 0, lento: 0 }); } } if (t < 150) { P.quando = g.time; if (P.level) P.seen = min(P.seen, 7); } if (p.car !== v) { if (tx !== 'v') { tx = 'v'; m.obj('Volta para a carrinha'); } m.marcaEm(v, 2.4, 3); g.setRoute(v.pos.x, v.pos.z, true); return false; }
    const T = b.translation(), q = { x: T.x, y: T.y, z: T.z }, U = b.linvel(), vel = hypot(U.x, U.z); if (presa && g.cable?.b?.ferro !== true) { presa = false; soltou(); }
    // Quem ficou muito para trás volta a aparecer no rasto da carrinha, onde não se está a olhar: a perseguição não morre a meio
    const ur = rasto[rasto.length - 1]; if (!ur || hypot(ur.x - v.pos.x, ur.z - v.pos.z) > 9) { rasto.push({ x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: atan2(v.fwd.x, v.fwd.z), v: v.speed }); if (rasto.length > 14) rasto.shift(); }
    if (P.level && t > folga && v.speed > 8 && hypot(v.pos.x - meta.x, v.pos.z - meta.z) > 170) for (const u of P.units) { if (u.para > g.time || longe(u, v.pos) < 100 || u.block || g.traffic.visible(u.v.pos.x, u.v.pos.y, u.v.pos.z)) continue; const s = rasto.find(s => { const d = hypot(s.x - v.pos.x, s.z - v.pos.z); return d > 42 && d < 85 && s.v > 6 && g.traffic.clear(s.x, s.z, 6) && !g.traffic.visible(s.x, s.y, s.z); }); if (!s) continue; folga = t + 6; u.v.teleport(s.x, s.y + 0.1, s.z, s.yaw); const V0 = min(24, v.speed + 3); u.v.body.setLinvel({ x: sin(s.yaw) * V0, y: 0, z: cos(s.yaw) * V0 }, true); u.lento = 0; u.veT = 0; break; }
    // A raspar no alcatrão: faíscas e chiadeira
    if (vel > 4 && (ras -= dt) < 0) { ras = 0.07; g.fx.sparks({ x: q.x, y: q.y - 0.03, z: q.z }, vel > 12 ? 3 : 2, { x: U.x * 0.6, z: U.z * 0.6 }); const d = hypot(q.x - g.focus.x, q.z - g.focus.z); g.audio.burst?.(0.1, 2400 + random() * 900, 900, 0.07 * clamp(vel / 16, 0.2, 1) * clamp(1.2 - d / 40, 0, 1), 'bandpass', 2); }
    // Quem se chega de mais à grade fica com ela no pára-choques
    if (presa) for (const u of P.units) if (!(u.para > g.time) && longe(u, q) < 3.4) { u.para = g.time + 9; g.audio.golpe?.('chapa', 1, q.x, q.y, q.z); g.fx.sparks(q, 12); diz(m, u.v, tira(['A grade! A grade!', 'Estou preso, chefe!', 'Isto é meu ou teu?']), 2.8); }
    const atrasD = P.units.filter(u => longe(u, v.pos) < 48 && !(u.para > g.time)), d = hypot(v.pos.x - meta.x, v.pos.z - meta.z), k = d < 70 ? 'p' : 'c'; if (k !== tx) { tx = k; m.obj(k === 'p' ? 'Pára na areia, junto às colunas' : 'Foge para a praia do Cacuaco'); } m.marcaEm(meta, 4, 3.4); g.setRoute(meta.x, meta.z, true); if (presa && atrasD.length && n.accao('m:grade', 'Largar a grade', { d: 0 })) { p.dropCable(); presa = false; soltou(); }
    if (d < 4.6 && v.speed < 1.5) { quieto += dt; if (P.level && atrasD.some(u => longe(u, v.pos) < 40)) { quieto = 0; if (g.time > av) { av = g.time + 6; g.hud.toast(presa ? 'Ainda te estão a ver. Larga a grade!' : 'Ainda te estão a ver. Dá mais uma volta', 'alerta'); } } return quieto > 0.8; } quieto = 0; if (d < 60 && !disse) { disse = 1; m.junto(m.fala(DED, 'Ali, onde estão as colunas! Encosta e cala o motor.')); } return false;
  }); m.semMarca(); m.obj('');
  function soltou() { m.d.largou = 1; folga = t + 16; const T = b.translation(); g.audio.golpe?.('chapa', 1, T.x, T.y, T.z); for (const u of P.units) if (longe(u, T) < 60) { u.para = g.time + 10; diz(m, u.v, tira(['Trava! Trava! A grade!', 'Quem deixou aqui uma prisão?', 'Chefe, encontrei a grade!']), 2.8); } m.junto(m.fala(DED, 'Paguem a portagem!')); }
}

// ---------- 7. Aqui só há festa ----------
export const FOGOS = [[792, -951.5], [806, -955], [820, -957.5], [833, -960]]; const PALCO = { x: 781, z: -945.5 }, CHATA = { x: 842, z: -989.2, yaw: 2.6 }, PULO = { x: 842, z: -985.4 }, DANCAM = ['praia1', 'praia3', 'jov2', 'jov5', 'uni1', 'mama3', 'elega2', 'elego3', 'praia2', 'jov9', 'zunga5', 'pesca2'];
function praia(m) {
  const { g, n, p } = m; calado(m); m.hora(22.4); m.M.guards.length = 0; if (g.cable) p.dropCable(); const v = carrinha(m, PALCO.x, PALCO.z, LESTE), y = m.chao(PALCO.x, PALCO.z); if (p.car) p.exit(); v.lock = 'Agora é um palco'; v.ctl.hand = 1; if (v.asp?.gente) v.asp.gente.length = 0; if (m.ferro) m.ferro.setTranslation({ x: PALCO.x, y: y - 6, z: PALCO.z + 30 }, false);
  gradeDaVala(g).emprestada = true; m.coisa(palco, PALCO.x, y, PALCO.z, { yaw: PI }); const dj = m.pessoa('elego5', PALCO.x, PALCO.z + 0.78, PI, { nome: 'DJ Maré Cheia', face: false, y: y + 2.2, set: { variante: 2 } }); dj?.gesto?.(POSE.dj, 1e9); n.m.musica?.coluna?.({ id: 'fuga', x: PALCO.x, y: y + 2.8, z: PALCO.z, genero: 'kuduro', raio: 75, volume: 0.95 }); m.noFim(() => n.m.musica?.apaga?.('fuga'));
  const fo = FOGOS.map(([x, z]) => { const h = m.chao(x, z); m.coisa(fogueira, x, h, z); solido(m, x, h + 0.25, z, 0.5, 0.35, 0.5); return { x, y: h, z }; }); fo.forEach((q, i) => m.multidao({ x: q.x, z: q.z, n: 8, raio: 4.3, dentro: 2.4, pose: 'danca', looks: DANCAM.slice(i * 2, i * 2 + 5), virado: { x: q.x, z: q.z } })); m.multidao({ x: PALCO.x + 1, z: PALCO.z - 6.5, n: 9, raio: 3.4, pose: 'danca', looks: DANCAM.slice(3, 9), virado: { x: PALCO.x, z: PALCO.z } });
  brilho(m, (b, dt) => { let mel = null, md = 1e9; const P = g.focus, T = g.time; for (const [i, q] of fo.entries()) { const d = hypot(q.x - P.x, q.z - P.z); if (d < md) { md = d; mel = q; } if (d > 120) continue; for (let j = 0; j < 3; j++) { const a = T * (5 + j) + i * 2 + j * 2.1, h = 0.32 + j * 0.26 + sin(a) * 0.05; b.add({ x: q.x + sin(a * 0.7) * 0.09, y: q.y + h, z: q.z + cos(a * 0.6) * 0.09, l: 0.05, s0: 0.95 - j * 0.24, s1: 0.95 - j * 0.24, r: 2.6 - j * 0.4, g: 1.05 - j * 0.32, b: 0.22, a: 0.6 }); } if (random() < (dt || 0.016) * 5) g.fx.spark.add({ x: q.x, y: q.y + 0.5, z: q.z, vx: random() - 0.5, vy: 1.6 + random(), vz: random() - 0.5, l: 1.1, s0: 0.035, s1: 0.01, r: 4, g: 1.7, b: 0.4, a: 1, grav: -0.4, drag: 0.7 }); } if (mel && md < 90) { const f = 1 + 0.14 * sin(T * 9) * sin(T * 5.3); g.fx.lume(mel.x, mel.y + 1.1, mel.z, 15, [2.6 * f, 1.25 * f, 0.42 * f]); } });
  m.poeJogador(785.5, -947.5, LESTE); g.focus.copy(p.pos); m.d.mestre = m.pessoa('pesca1', 786.6, -941.6, 0.35, { nome: CAC, face: false }); const b = m.d.chata = m.veiculo('chata', CHATA.x, CHATA.z, CHATA.yaw, { cor: '#2f7f46' }); if (b) { b.lock = 'Salta quando chegares ao pé dela'; b.amarra = { x: CHATA.x, z: CHATA.z, folga: 0.4, yaw: CHATA.yaw }; tripula(m, b, [['dede', 0, null]]); }
  return fo;
}
// Gente sentada num barco: [look, variante, lugar (ou nada, para quem vai ao leme)]
function tripula(m, b, L) { const g = m.g, B = L.map(([look, v, pos]) => ({ c: new Body(g, look, 1, v), pos })); b.render = (a, dt) => { Boat.prototype.render.call(b, a, dt); const on = b.dCam < 170, pe = b.pendura; for (const q of B) { q.c.root.visible = on; if (!on) continue; if (q.pos) b.pendura = q.pos; b.senta(q.c, dt, !!q.pos); if (q.pos) for (const [i, s] of [[5, 1], [8, -1]]) { /* mãos nos joelhos */ q.c.bones[i].rotation.set(-0.5, 0, s * 0.07); q.c.bones[i + 1].rotation.set(-0.78, 0, -s * 0.12); q.c.bones[i + 2].rotation.set(0.25, 0, 0); } } b.pendura = pe; }; const tiraTudo = () => { delete b.render; for (const q of B) { q.c.root.parent?.remove(q.c.root); q.c.dispose?.(); } B.length = 0; }; m.noFim(tiraTudo); return tiraTudo; }
async function festa(m) {
  const { g, p, n } = m; let fo; await m.corta(['Praia do Cacuaco', 'Cinco minutos depois'], () => { fo = praia(m); }); const y = m.chao(PALCO.x, PALCO.z), mes = m.d.mestre; let lue = m.pessoa('luejic', 787.4, -948.4, OESTE, { nome: LUE, face: false }); const ag = m.pessoa('policia', 788.4, -939.9, 3.6, { nome: AGE, face: false }), luz = brilho(m, () => g.fx.lume(786.5, y + 2.3, -939.5, 8, [2.3, 1.85, 1.25]));
  await m.cena([
    { de: [793.5, y + 1.9, -936.6], ate: [792.6, y + 1.8, -937.4], olha: [784, y + 1.5, -944], fov: 46, fala: [AGE, 'Viram passar uma carrinha com uma grade?'] },
    { de: [787.9, y + 1.62, -939.2], olha: mes, fov: 34, fala: [CAC, 'Carrinha? Aqui só há festa, chefe!'] },
    { de: [785.6, y + 0.75, -950.6], ate: [784.4, y + 0.8, -950.9], olha: [780.6, y + 0.9, -945.4], fov: 40, fala: [AGE, 'E esse palco tem rodas porquê?'] },
    { de: [787.9, y + 1.62, -939.2], olha: mes, fov: 34, fala: [CAC, 'É para ir às festas, chefe. Sozinho não anda.'] },
    { de: [784.6, y + 1.6, -940.7], olha: ag, fov: 36, fala: [AGE, 'Hum. Vamos ver a praia. Quem não dançar é suspeito.'] },
  ]); luz(); m.junto(m.anda(ag, 799, -944, { v: 1.4 }).then(() => m.some(ag)));
  await m.falas([[LUE, 'A minha farda ficou na fogueira. Que tal?'], [DED + ' (na chata)', 'Estou na chata, ao fundo da praia. Venham!']]);
  // Ela anda ao teu lado, e dança quando tu danças
  lue.ia = e => { const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = hypot(dx, dz); e.tr = 9; e.rodeio = 0; e.st = 'idle'; e.wt = 1e9; e.danca = p.danca && d < 4; if (d < 1.5 || p.danca && d < 2.4) return { sp: 0, yaw: p.danca ? atan2(dx, dz) : e.yaw, k: 5 }; return { tx: dx, tz: dz, sp: min(6.4, p.speed > 0.6 ? max(1.7, p.speed * 1.07) : 1.5 + (d - 1.5) * 0.9), k: 6 }; };
  const W = new Vigias(m, { alcance: 7.5, enche: 1.25, ouve: 8, texto: 'Lanterna em cima de ti' }), perto = () => { let r = null, md = 5.2; for (const q of fo) { const d = hypot(q.x - p.pos.x, q.z - p.pos.z); if (d < md) { md = d; r = q; } } return r; }; let ult = null, apanhado = false, fim = false, vezes = 0; W.calmo = () => apanhado || p.danca && !!perto();
  for (const R0 of [[[799, -948, 1.2], [799, -960, 1.4]], [[813, -962, 1], [813, -949, 1.6]], [[826.5, -952, 1.4], [826.5, -965, 1]]]) { const e = m.pessoa('policia', R0[0][0], R0[0][1], PI, { nome: AGE, face: false }); if (e) W.junta(e, R0, { vel: 1.05 }); }
  const volta = async w => { m.olha(w.e, p); await m.fala(AGE, tira(['Ó jovem! Parado com esta música?', 'Quem não dança foge de alguma coisa!'])); await m.fala(vezes++ % 2 ? LUE : nome(m), 'Estávamos mesmo a ir dançar, chefe!'); g.fade(1); await m.dorme(0.45); const q = ult || { x: 787, z: -949.5 }, r = m.livre({ x: q.x - 2.6, z: q.z - 1.2 }, 0.5, 6); p.place(r.x, m.chao(r.x, r.z) + 0.05, r.z, LESTE); p.cam.yaw = LESTE; p.cam.t = null; if (!lue.gone) lue.pos.set(r.x - 1.3, m.chao(r.x - 1.3, r.z), r.z); g.fade(0); await m.fala(AGE, 'Então dancem melhor!'); W.k = 0; apanhado = false; };
  m.junto(m.espera(dt => { if (fim) return true; const f = perto(), w = W.update(dt); if (f) { ult = f; if (!p.danca && !p.car && !apanhado && n.accao('m:danca', 'Dançar', { d: 0.5 })) p.danca = true; } if (w && !apanhado) { apanhado = true; m.junto(volta(w)); } return false; }));
  await m.usa({ x: PULO.x, z: PULO.z }, 'Saltar para a chata', 0, { r: 3.4, alt: 2.4, anel: 1.6, txt: 'Chega à chata. Se vier uma lanterna, dança à fogueira' }); fim = true; m.obj(''); p.danca = false; W.fim(); if (!lue.gone) { lue.ia = null; lue.danca = false; } await m.fala(DED, 'Saltem! E baixem-se, que a lua também é chibo.');
}

// ---------- 8. O nascer do sol ----------
async function nascer(m) {
  const { g, n, p } = m, eu = n.m.perfil?.av ? lookDe(n.m.perfil.av) : 'kiala'; let b, hora = 5.735, on = true; await m.corta(['Ao largo do Cacuaco', 'Quase dia'], () => {
    calado(m); if (p.car) p.exit(); n.m.musica?.apaga?.('fuga'); m.poeJogador(812, -950, NORTE); p.preso = true; g.focus.copy(p.pos); m.hora(hora); m.tempo?.('limpo'); b = m.veiculo('chata', 782, -1012, LESTE, { cor: '#2f7f46' }); if (!b) m.falha('A chata meteu água'); b.driver = 'ia'; b.lock = 'Esta chata vai cheia'; b.mestre = { i: 0, v: 3.2, pts: [[870, -1016], [905, -1019, 1]] }; tripula(m, b, [['dede', 0, null], ['luejic', 0, [0.3, -0.33, -0.72]], [eu, 0, [0, -0.33, 0.55]]]);
  });
  m.junto(m.espera(dt => { if (!on) return true; p.preso = true; hora = min(6.0, hora + dt * 0.0075); g.sky.hour = hora; return false; })); m.noFim(() => { on = false; p.preso = false; });
  await m.cena([
    { de: [-6.5, 1.5, -3.5], ate: [-5.4, 1.45, 1.2], olha: [0.6, 0.8, 0.2], fov: 44, fala: [LUE, 'Olha. O nascer do sol.'] },
    { de: [-3.4, 1.15, 1.0], ate: [-3.1, 1.15, 0.2], olha: [0.4, 0.85, -0.1], fov: 40, fala: [LUE, 'A minha avó chamava-lhe dikumby.'] },
    { de: [-2.1, 1.3, -1.9], olha: [0.3, 0.8, -0.5], fov: 38, fala: [LUE, 'Escondi isto no sapato: a folha da caixa 17.'] },
    { de: [-2.1, 1.3, -1.9], ate: [-1.9, 1.3, -1.7], olha: [0.3, 0.8, -0.5], fov: 38, fala: [LUE, 'Tem nomes. Muitos. E o número do Dom Falcato.'] },
    { de: [-3.0, 1.25, 1.9], olha: [0.2, 0.8, 0], fov: 40, fala: [LUE, amor(m) ? 'Tu cumpriste. Agora falta o jantar.' : 'Obrigada por não me deixares lá.'] },
    { de: [-8, 2.6, -7], ate: [-11, 4.2, -10], olha: [2, 0.8, 3], fov: 50, fala: [DED, 'Eu também estou aqui, mas não faz mal.'] },
  ], { base: b }); on = false;
  // Em casa: a família toda à espera, em meia-lua; a mãe e a filha ao meio
  const B = banda(n), E = {}; await m.corta(['De volta à banda', bairroDe(B.x, B.z)?.[0] || B.nome], () => {
    p.preso = false; m.hora(8.3); m.poeJogador(B.x, B.z, 0); g.focus.copy(p.pos); g.sky.envT = 99; g.traffic.desocupa(B.x, B.z, 6); const M0 = aoLado(m, 0.1, 3.4), dx = M0.x - B.x, dz = M0.z - B.z, l = hypot(dx, dz) || 1, fx = dx / l, fz = dz / l;
    const perto = q => Math.min(9, ...Object.values(E).filter(Boolean).map(e => hypot(e.pos.x - q.x, e.pos.z - q.z))), poe = (k, look, a, b, nm, v = 0) => { let q = null; /* vários sítios: fica o primeiro que não encoste a ninguém */ for (const [a1, b1] of Array.isArray(a) ? a : [[a, b]]) { const r = m.livre({ x: M0.x + fz * a1 + fx * b1, z: M0.z - fx * a1 + fz * b1 }, 0.42, 6); if (!q || perto(r) > perto(q)) q = r; if (perto(q) > 1.4) break; } E[k] = m.pessoa(look, q.x, q.z, atan2(B.x - q.x, B.z - q.z), { nome: nm, face: false, set: { variante: v } }); }; poe('lue', 'luejic', -0.55, 0, LUE); poe('joa', 'mama5', 0.6, 0.1, JOA); poe('bet', 'beto', -2.1, 0.4, BET); poe('ded', 'dede', -3.3, -0.3, DED); poe('ros', 'zunga6', [[2.3, 0.5], [2.6, 1], [3.2, 0.2], [0, 1.7], [-1.2, 1.7], [-4.4, 0.4], [0.2, -2.2]], 0, 'Dona Rosalina'); p.cam.yaw = atan2(fx, fz);
  });
  // De frente para quem fala, à distância que houver sem parede pelo meio
  const cara = (e, d, lado = 0.35, alt = 1.5) => { const a = e.yaw + lado, x = e.pos.x, y = e.pos.y + alt, z = e.pos.z, h = g.phys.cast(x, y, z, sin(a), 0, cos(a), d + 0.3), k = max(0.9, h ? h.timeOfImpact - 0.3 : d); return [x + sin(a) * min(d, k), y, z + cos(a) * min(d, k)]; };
  const fora = (e, k) => { const d = l => hypot(e.pos.x + sin(e.yaw + l) * 2 - E.lue.pos.x, e.pos.z + cos(e.yaw + l) * 2 - E.lue.pos.z); return d(k) > d(-k) ? k : -k; };
  const { lue, joa, ros, bet } = E; if (lue && joa && ros && bet) {
    const meio = { x: (lue.pos.x + joa.pos.x) / 2, z: (lue.pos.z + joa.pos.z) / 2, y: joa.pos.y, yaw: joa.yaw }, V1 = cara({ pos: meio, yaw: joa.yaw }, 3.1, 0.12, 1.55), V2 = cara({ pos: meio, yaw: joa.yaw }, 2.3, -0.3, 1.5), alvo = [meio.x, meio.y + 1.28, meio.z]; lue.yaw = atan2(joa.pos.x - lue.pos.x, joa.pos.z - lue.pos.z); joa.yaw = lue.yaw + PI; m.olha(joa, lue); m.olha(lue, joa); const v = m.d.v, boa = !v || v.removed || v.health > 60; if (boa) m.premio(500);
    await m.cena([
      { de: V1, ate: V2, olha: alvo, fov: 40, faz: () => joa.gesto?.(POSE.aplaude, 2.5), fala: [JOA, 'Minha filha!'] },
      { de: V2, olha: alvo, fov: 40, fala: [LUE, 'Mamã, cheiro a esgoto e a fumo.'] },
      { de: V2, ate: V1, olha: alvo, fov: 40, faz: () => joa.gesto?.(POSE.conversa, 5), fala: [JOA, 'Cheiras a casa. Come. Desta vez sem gindungo.'] },
      { de: cara(ros, 2.1, fora(ros, 0.5)), olha: ros, fov: 38, faz: () => ros.gesto?.(POSE.festeja, 3), fala: ['Dona Rosalina', 'Deu no rádio! O banco retirou a queixa!'] },
      { de: cara(ros, 1.7, fora(ros, 0.4)), olha: ros, fov: 36, faz: () => ros.gesto?.(POSE.ri, 3), fala: ['Dona Rosalina', 'Disseram que foi erro do sistema.'] },
      { de: cara(bet, 2.1, -0.3), olha: bet, fov: 38, faz: () => bet.gesto?.(POSE.conversa, 6), fala: [BET, boa ? 'E a minha carrinha chegou inteira. Nem acredito.' : 'Eu disse inteira. Isto é meia carrinha.'] },
      { de: cara(bet, 1.9, -0.15), olha: bet, fov: 36, fala: [BET, 'Aparece na oficina. Trabalho não falta.'] },
      { de: cara({ pos: lue.pos, yaw: meio.yaw }, 1.9, 0.1), ate: cara({ pos: lue.pos, yaw: meio.yaw }, 1.6, 0.1), olha: lue, fov: 34, faz: () => { m.olha(lue, p); m.olha(joa, p); }, fala: [LUE, amor(m) ? `${nome(m)}, agora quero uma vida normal. Contigo.` : 'Agora quero uma vida normal. Trabalho, casa, sossego.'] },
    ]);
  } p.cam.t = null;
}

export const fuga = {
  id: 'fuga', t: 'A fuga da Comarca', quem: JOA, look: 'mama5', v: 0, at: (c, n) => { const B = banda(n); return { x: B.x, z: B.z }; }, salas: ['parla'], fim: 'Missão cumprida',
  antes: ['Dormiste? Eu também não. A minha filha está na Comarca da Terra Vermelha.', 'Hoje há visita às três. Fiz funge com calulu.', 'O Guarda Bonifácio prova sempre a comida das visitas. Pus-lhe gindungo até ao céu.', 'Levas-lhe a marmita?'],
  outra: ['Queres contar outra vez como a foste buscar?', 'Eu faço o calulu. Desta vez com o dobro do gindungo.'], sim: 'Levo a marmita', nao: 'Agora não', premio: 6500,
  noticia: ['Fugiu a grade da Comarca', 'A Comarca da Terra Vermelha acordou sem a grade da vala. A direcção garante que não falta mais nada. O Banco da Baía retirou a queixa contra a funcionária da caixa 3 e diz que foi erro do sistema.'],
  depois: (g, H) => g.n.m.amores?.daHistoria('lueji', H.esc.par === 'amor'),
  passos: [
    { nome: 'A marmita', faz: levaMarmita }, { nome: 'Hora de visita', faz: visita }, { nome: 'O cabo do Tio Beto', faz: cabo }, { nome: 'O holofote', prepara: m => atras(m), faz: holofote }, { nome: 'Puxa!', prepara: m => atras(m), faz: puxa }, { nome: 'Três estrelas', prepara: m => naEstrada(m), faz: tresEstrelas }, { nome: 'Aqui só há festa', faz: festa }, { nome: 'O nascer do sol', faz: nascer },
  ],
};
