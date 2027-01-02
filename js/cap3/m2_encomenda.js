// «O primeiro kumbu», o caminho fora da lei: o Mano Zau paga o dobro por uma caixa de que não se pode falar. Guarda-se na mala do carro dele, e na
// avenida do porto há um controlo. Espera-se na fila, abre-se a mala, e a caixa tem vinte e quatro chinelos, todos do pé esquerdo. Não há papéis: paga-se
// o que se deve, com recibo, e segue-se. A Mana Chinela tem os direitos à espera. Coordenadas do controlo e da loja: as do mundo, com a altura do passeio.
import { MACO } from '../cap1/m4_pecas.js';
import { Planos, V, guiado, pede, sentaPessoa, levantaPessoa, sossego, vaiPara } from '../cap1/cenas.js';
import { soUm } from '../cap1/m3_pecas.js';
import { CONE } from '../cap2/m2_cabo.js';
import { POSE } from '../gente/poses.js';
import { passeia } from '../missoes/luz_ajuda.js';
import { Driver } from '../traffic.js';
import { adao, gente } from '../trilhos/comum.js';
import { clamp, fmtKz, lerp, smooth } from '../util.js';
import { agarra, cena, pousa, som } from './m1_comum.js';
import { AbreCaixa, BANCO, CARIMBO, CARTA, CHINELO, CaixaAberta, Carimba, GUARDA_SOL, GUIA, LIVRO, LOJA, MOLHO, PRENDA, comoPessoa, ergue } from './m2_caixa.js';
import { NTU, TU, ZAU, berma, encosta, estaciona, noCarro, paga, viagem } from './m2_comum.js';
import { CAIXA_ZAU } from './m2_kumbu.js';
import { ALTURA, Mesa, Troca, naMao } from './m2_mercado.js';
import { bloco } from './m2_pecas.js';
import { Duas } from './quarto_pecas.js';
const { sin, cos, atan2, hypot, abs, PI, min, round } = Math, NORTE = PI, SUL = 0, LESTE = PI / 2, OESTE = -PI / 2, SAR = 'Sargento Firmeza', AJU = 'Agente Pontual', CHI = 'Mana Chinela';

// ---------- Quem anda connosco ----------
function comZau(m, on = true) { const K = cena(m); if (noCarro(m, K.zau)) { if (!on) m.companheiro(K.zau, false); return K.zau; } const e = K.zau && !K.zau.gone ? K.zau : K.zau = gente(m, K.q, 'elego3', 2.45, 3.5, NORTE + 0.3, { nome: ZAU }); e.chao = undefined; e.ty = 0; e.senta = 0; e.gesto?.(0, 0); m.companheiro(e, on); const k = on && m.comp.find(k => k.e === e); if (k) k.quem = e => { K.zau = e; }; return e; }
const semAdao = m => { const K = cena(m), e = K.ad && !K.ad.gone ? K.ad : m.quem; if (e && !e.gone) m.some(e); };
const ponho = (m, e, a, yaw) => { e.senta = 0; e.pos.set(a.x, m.chao(a.x, a.z), a.z); if (yaw !== undefined) e.yaw = yaw; };
// O carro dele: pequeno, velho e com mala atrás
function doZau(m) { const K = cena(m), d = K.onde || berma(m); if (K.v && !K.v.removed) return K.v; m.g.traffic.desocupa(d.x, d.z, 12); const v = K.v = m.carroEm('hatch', d.x, d.z, '#5c7a52', { yaw: d.yaw, op: { dirt: 0.5 } }); soUm(m, v); m.cuida(v, 'O carro do Mano Zau ficou em sucata'); v.ctl.hand = 1; return v; }
const naMala = (m, v) => { const K = cena(m); if (!K.caixa?.parent) { K.caixa = m.coisa(CAIXA_ZAU, 0, -50, 0); m.jaNoCarro(v, K.caixa); } return K.caixa; };
const passa = async (m, T) => { await m.espera(dt => T.passo(dt || 0)); T.solta(); };
// Um gesto de uma pessoa, e outro de quem joga, sem sair do sítio
const dela = async (m, e, o) => { e.aposPose = (b, dt) => o.passo(b, dt); await m.espera(() => o.feito || e.gone); e.aposPose = null; };
const meu = async (m, G, o) => { G.apos = (b, dt) => o.passo(b, dt); await m.espera(() => o.feito); G.apos = null; };
const plano = (m, y) => ({ y, yaw: 0, p: (x, z) => [x, z], em: (x, z) => ({ x, z }), v: (x, h, z) => V(x, y + h, z) });

// O que costuma estar estacionado deste lado da avenida fica sem lugar enquanto a missão lá estiver
const vagas = (m, x0, x1) => { const E = m.g.traffic.estac, L = E.lista.filter(p => p[0] > x0 && p[0] < x1 && p[2] > -487 && p[2] < -481); for (const p of L) E.reserva(p[0], p[2], true); m.noFim(() => { for (const p of L) E.reserva(p[0], p[2], false); }); };

// ---------- O controlo ----------
// Vai-se para oeste, do lado do porto. A fila acaba na linha; quem é chamado encosta uns metros à frente, e a mesa está no passeio
const FAIXA = -483.1, LINHA = 70, FILA = { x: 85, z: FAIXA, yaw: OESTE }, PARA = { x: 61.5, z: -484.75, yaw: OESTE }, MX = 67.2, MZ = -488.9, CX = 66.95, EU = { x: CX, z: -488.26 }, EU2 = { x: 67.52, z: -488.3 }, PAPEL = [67.41, -488.93];
function controlo(m, i = 1) {
  if (m.ct) return m.ct; const { g } = m, y = m.chao(MX, MZ), q = plano(m, y), K = m.ct = { q, L: new Planos(m, q), fila: [] }, R = g.traffic.roads, e = R.nearestEdge(60, -480).e; m.semPolicia?.(); sossego(m, { x: MX, z: -487 }, 9); K.rua = e;
  /* enquanto lá estão os cones ninguém mais entra nesta rua */ g.traffic.cortadas.set(e.id, g.time + 1e6); m.noFim(() => g.traffic.cortadas.delete(e.id)); for (const x of [24, 48, 72, 96]) g.traffic.desocupa(x, -480, 14); vagas(m, 44, 92);
  for (const x of [57, 62, 67, 72, 77]) m.coisa(CONE, x, undefined, -480.5); for (const z of [-486.9, -488.2]) m.coisa(CONE, 57.4, undefined, z);
  const u = K.pol = m.carroEm('policia', 53.4, -488.3, undefined, { yaw: OESTE + 0.12, meu: false }); u.hazard = true; u.lock = 'Esse é da polícia'; u.cenario = true; u.ctl.hand = 1;
  K.mesa = new Mesa(m, MX, y, MZ, 0); K.mesa.poe(1); K.duro = bloco(m, MX, y + 0.37, MZ, 0.6, 0.37, 0.12); K.livro = m.coisa(LIVRO, MX + 0.465, y + ALTURA + 0.001, MZ + 0.02, { yaw: 0.04 }); /* o carimbo mora em cima do livro */ K.car = m.coisa(CARIMBO, MX + 0.47, y + ALTURA + 0.0325, MZ + 0.06);
  const pol = (x, z, w, nome, v) => m.pessoa('policia', x, z, w, { nome, face: false, set: { intocavel: true, variante: v } }); K.sar = pol(...(i < 2 ? [LINHA - 0.2, -481.45, NORTE] : [CX, MZ - 0.64, SUL]), SAR, 0); K.aju = pol(MX + 0.55, MZ - 0.62, SUL, AJU, 3);
  if (i < 2) for (const [k, [t, c]] of [['sedan', '#8d8f92'], ['vizinho', '#a3482a']].entries()) { const v = m.carroEm(t, LINHA + 7 * k, FAIXA, c, { yaw: OESTE, meu: false, op: { dirt: 0.3 } }); v.driver = { npc: 1 }; v.cenario = true; v.lock = 'Esse não é teu'; v.ctl.hand = 1; K.fila.push(v); }
  return K;
}
// Longe da vista, o controlo arruma-se e a rua volta a ser de todos
const levanta = m => { const K = m.ct; if (!K) return; m.ct = null; m.g.traffic.cortadas.delete(K.rua.id); for (const e of [K.sar, K.aju]) m.some(e); if (K.pol && !K.pol.removed) K.pol.remove(); for (const o of [...m.malhas]) if ([CONE, LIVRO, CARIMBO].includes(o.tipo)) m.tiraCoisa(o); m.tiraCoisa(K.mesa.o); K.duro(); };
// Um carro da fila anda até x e pára, sempre na faixa
function anda(m, u, x) { let on = true; const f = m.espera(() => { if (!on || u.removed) return true; const s = u.pos.x - x, k = u.speed, dz = u.pos.z - FAIXA, w = atan2(u.fwd.x, u.fwd.z) - OESTE; u.ctl.hand = s < 0.35 ? 1 : 0; u.ctl.steer = clamp(-dz * 0.25 - w * 1.4, -0.5, 0.5); u.ctl.throttle = s > 1 && k < min(4.5, 0.8 + s * 0.7) ? 0.42 : 0; u.ctl.brake = s < 0.35 || k > 0.9 + s * 0.8 ? 0.6 : 0; return s < 0.35 && k < 0.2; }); m.junto(f); return f; }
// E quem é mandado seguir volta a ser trânsito como o outro
function segue(m, u) { const R = m.g.traffic.roads, e = R.nearestEdge(u.pos.x, u.pos.z).e, de = m.c.nodes[e.a].x > m.c.nodes[e.b].x ? e.a : e.b, P = R.lane(e, de, 0); let i = 0, k = 1e9; P.forEach((q, j) => { const d = hypot(q.x - u.pos.x, q.z - u.pos.z); if (d < k) { k = d; i = j; } }); u.cenario = false; u.lock = null; u.keep = false; u.ctl.hand = 0; u.ctl.steer = 0; const T = m.M.temp, j = T.indexOf(u); if (j >= 0) T.splice(j, 1); new Driver(m.g.traffic, u, e, de, 0, min(i + 1, P.length - 1)); }

// ---------- 1. A caixa ----------
async function aCaixa(m) {
  const K = cena(m), { q } = K, s = berma(m), v = doZau(m), zau = comZau(m, false); if (!K.caixa?.parent) { K.caixa = m.coisa(CAIXA_ZAU, zau.pos.x, q.y + 1, zau.pos.z); m.comCoisa(zau, K.caixa); } zau.face = true; m.fama({ r: -2 });
  await m.recebe(zau, K.caixa, { texto: 'Receber a caixa', txt: 'Recebe a caixa do Mano Zau', r: 2.3, alt: 1.7 }); m.obj(''); m.junto(m.falas([[ZAU, 'Não abanes. Não cheires. Não perguntes.'], [TU, 'Cheirar porquê?'], [ZAU, 'Já estás a perguntar!']]));
  if (s.longe && m.dist(s) > 150) await m.corta(['Do lado de cá da baía', 'A chata das seis e meia'], () => { m.poeJogador(s.passeio.x, s.passeio.z, s.yaw); ponho(m, zau, { x: s.passeio.x + sin(s.yaw) * 1.3, z: s.passeio.z + cos(s.yaw) * 1.3 }); }); comZau(m);
  await m.guarda(v, { texto: 'Guardar a caixa na mala', txt: 'Leva a caixa ao carro verde do Mano Zau', r: 1.7 }); m.obj('');
  m.junto((async () => { await m.espera(() => m.dist({ x: LINHA, z: FAIXA }) < 320); controlo(m); })()); m.junto((async () => { await m.espera(() => m.dist(q.em(0, 0)) > 60); if (K.ad && !K.ad.gone) m.some(K.ad); })());
  await viagem(m, v, FILA, { txt: 'Vai pela avenida do porto', entra: 'Entra no carro do Mano Zau', aviso: 'Volta para o carro do Mano Zau', corte: ['Avenida do porto', 'Por ali nunca há ninguém'], r: 5, falas: [[ZAU, 'Vai pelo porto. Por ali ninguém pára ninguém.'], [TU, 'E tu, porque é que estás a suar?'], [ZAU, 'É do calor. Do calor e da caixa.'], [TU, 'Da quê?'], [ZAU, 'Do calor!']] }); controlo(m);
}

// ---------- 2. A fila ----------
async function aFila(m) {
  const C = controlo(m), v = doZau(m), { g, p } = m, [u1, u2] = C.fila, { sar } = C; comZau(m); naMala(m, v); let fase = 1, nervo = 0, barra = false; m.noFim(() => g.hud.race()); if (p.car !== v) await m.entra(v, 'Volta para o carro'); v.ctl.hand = 0;
  /* na fila anda-se devagar, e ninguém passa à frente */ m.M.guards.push(() => fase && p.car && p.pos.x < 50 && p.pos.x > 10 && abs(p.pos.z + 480) < 12 ? 'Passaste o controlo sem parar' : null);
  m.junto(m.espera(dt => { if (!fase) { if (barra) g.hud.race(); return true; } const k = v.speed * 3.6, liga = p.car === v && k > 2 && m.dist({ x: 76, z: FAIXA }) < 24; nervo = clamp(nervo + (k > 17 ? (dt || 0) * (k > 32 ? 1.5 : 0.7) : -(dt || 0) * 0.4), 0, 1); if (liga) { barra = true; g.hud.race(null, null, null, nervo, `${round(k)} km/h. Abaixo de 15`); } else if (barra) { barra = false; g.hud.race(); } if (nervo >= 1 && !m.d.pressa && liga) { m.d.pressa = 1; g.audio.voz?.('apito', sar.pos.x, sar.pos.y + 1.5, sar.pos.z); m.junto(m.fala(SAR, 'Ei! Isto é uma fila, não é uma corrida!')); } return false; }));
  // Um carro de cada vez
  const ve = async (u, seg) => { sar.gesto?.(POSE.conversa, seg); await m.dorme(seg); sar.gesto?.(POSE.siga, 1.8); g.audio.voz?.('apito', sar.pos.x, sar.pos.y + 1.5, sar.pos.z); await m.dorme(0.7); if (u && !u.removed) segue(m, u); };
  m.obj('Espera: estão a ver o carro da frente'); m.junto(m.falas([[ZAU, 'Ai. Ai, ai, ai.'], [ZAU, 'Nunca há controlo aqui! Nunca!'], [TU, 'Respira. E pára de olhar para trás.']])); await ve(u1, 6.5); await m.dorme(1.1); if (u2 && !u2.removed) { let t = 0; const f = anda(m, u2, LINHA); await m.espera(dt => (t += dt || 0) > 1.6); m.junto(f); }
  await m.vai(LINHA + 7.3, FAIXA, { txt: 'Avança devagar, atrás do carro da frente', r: 2.2, carro: v, parar: true, aviso: 'Volta para o carro do Mano Zau' }); m.obj('Espera pela tua vez'); m.junto(m.falas([[ZAU, 'Se perguntarem, tu não me conheces.'], [TU, 'Zau, tu estás sentado ao meu lado.']])); await ve(u2, 5.2); await m.dorme(1.6);
  await m.vai(LINHA, FAIXA, { txt: 'É a tua vez: avança até ao sargento', r: 1.9, carro: v, parar: true, aviso: 'Volta para o carro do Mano Zau' }); m.obj(''); v.ctl.hand = 1; sar.gesto?.(POSE.conversa, 3); await m.falas([[SAR, m.d.pressa ? 'Com tanta pressa, há de ser coisa boa.' : 'Boa tarde… bom dia. Já nem sei.'], [SAR, 'Encosta ali à direita, faz favor.']]); v.ctl.hand = 0; sar.gesto?.(POSE.siga, 2.5);
  await m.vai(PARA.x, PARA.z, { txt: 'Encosta à direita, a seguir à mesa', r: 2, carro: v, parar: true, aviso: 'Volta para o carro do Mano Zau' }); fase = 0; m.obj(''); v.ctl.hand = 1; m.junto(passeia(m, sar, [[68.6, -482.4], [68.9, -486.9], [68.3, -489.55], [CX, MZ - 0.64]], 1.5, SUL)); await encosta(m, v, PARA);
}

// ---------- 3. A mala aberta ----------
const CUSTO = { recibo: 400, dono: 200, gasosa: 800 };
async function aMala(m) {
  const C = controlo(m, 2), K = cena(m), { q, L, sar, aju } = C, { g, p } = m; K.onde = PARA; const v = doZau(m), y = q.y, caixa = naMala(m, v), mesaY = y + ALTURA + 0.001; v.ctl.hand = 1; v.lock = 'O sargento ainda não acabou'; v.cenario = true; comZau(m);
  m.junto(m.fala(ZAU, 'Eu fico calado. Calado é que eu sou bom.')); if (p.car) await m.sai('Sai do carro com os documentos'); const zau = comZau(m, false); m.junto(passeia(m, zau, [[64.9, -486.7], [65.5, -487.9]], 1.35, LESTE - 0.35).then(() => zau.gesto?.(POSE.abana, 1e9)));
  await m.espera(() => hypot(sar.pos.x - CX, sar.pos.z - MZ) < 0.9 && !sar.ia); sar.yaw = SUL; await m.usa({ x: EU.x, y, z: EU.z }, 'Mostrar os documentos', 0, { r: 1.2, alt: 1.5, txt: 'Mostra os documentos ao Sargento Firmeza' }); m.obj('');
  L.ve([70.1, 1.62, -486.7], [67.05, 1.2, -488.85], 42, { livre: true, ate: [69.8, 1.6, -486.9], seg: 14 });
  await guiado(m, async G => {
    await vaiPara(m, G, EU, NORTE, 1.3); G.cola(EU.x, EU.z, NORTE, 0); G.yaw = NORTE; const o = m.coisa(CARTA, 0, -50, 0); await passa(m, new Troca(m, G, null, sar, o)); G.yaw = NORTE; const f = naMao(m, sar, o, { k: { l: -0.1, f: 0.3, h: 1.16 }, tomba: 0.5 }); await m.dorme(0.7); await m.falas([[SAR, 'Carta em dia. Fotografia… corajosa.'], [TU, 'Foi às oito da manhã, sargento.']]); f(); o.rotation.x = 0; await passa(m, new Troca(m, G, sar, null, o, { donde: 'peito', onde: 'bolso' })); m.tiraCoisa(o); G.yaw = NORTE;
    const r = await m.escolha('mala', sar, SAR, ['E na mala, o que é que levas?'], [{ t: 'Uma caixa. Não sei o que tem dentro.', v: 'verdade' }, { t: 'Pneu, macaco e esperança.', v: 'piada' }, { t: 'Isso é melhor perguntar ali ao Zau.', v: 'zau' }]);
    await m.falas(r === 'verdade' ? [[SAR, 'Não sabes? Então vamos saber todos juntos.']] : r === 'piada' ? [[SAR, 'A esperança não paga direitos. O resto talvez.'], [AJU, 'Essa é boa, chefe. Posso escrever?']] : [[ZAU, 'A mim? Eu só vim pela paisagem!'], [SAR, 'Então a paisagem que abra a mala.']]); if (r === 'verdade') m.fama({ r: 1 }); await m.fala(SAR, 'Traz a caixa para a mesa, faz favor.');
  }); L.solta();
  // Da mala para a mesa, com ele sempre parado no lugar dele
  await m.tira(v, caixa, { texto: 'Abrir a mala', txt: 'Abre a mala e tira a caixa', r: 1.7, alt: 1.5 }); m.obj(''); m.junto(m.falas([[ZAU, 'Devagar! Isso é… delicado.'], [TU, 'Delicado como?'], [ZAU, 'Delicado de explicar.']]));
  await pousa(m, V(CX, mesaY, MZ), { x: EU.x, y, z: EU.z }, 'Pousar a caixa', 'Põe a caixa em cima da mesa', { yaw: NORTE, rumo: NORTE, r: 1.1 }); som(m, 'chao', 0.3, caixa);
  // O que lá estava
  L.ve([69.35, 1.78, -487.35], [66.95, 1.17, -488.95], 41, { livre: true, ate: [69.1, 1.76, -487.5], seg: 16 });
  await guiado(m, async G => {
    await vaiPara(m, G, EU, NORTE, 1.2); G.cola(EU.x, EU.z, NORTE, 0); G.yaw = NORTE; m.tiraCoisa(caixa); K.caixa = null; const X = C.X = new CaixaAberta(m, CX, mesaY, MZ, NORTE); await dela(m, sar, new AbreCaixa(X, { som: () => som(m, 'o_papel', 0.45) })); await m.dorme(0.4); await m.fala(SAR, 'Chinelos?');
    /* um para cada um */ const E = comoPessoa(m, G), tira = (k, x) => { X.conta(X.n - 1); const a = X.lugar(x, 0.19, 0), o = m.coisa(CHINELO(k), a.x, a.y, a.z, { yaw: NORTE }); return o; }, o1 = tira(5, 0.17); const fs = await ergue(m, sar, o1); await m.fala(SAR, 'Este é do pé esquerdo.'); await pede(m, 'chin', 'Ver outro chinelo'); const o2 = tira(1, 0.0567), fe = await ergue(m, E, o2); await m.falas([[TU, 'Este também.'], [SAR, 'E o do fundo?'], [TU, 'Esquerdo. São todos do pé esquerdo.']]);
    /* a cara dele */ L.ve([67.75, 1.6, -487.1], [65.5, 1.42, -487.95], 32, { livre: true, dura: 0.02, ate: [67.55, 1.58, -487.15], seg: 12 }); fs(); fe(); m.tiraCoisa(o1); m.tiraCoisa(o2); X.conta(24); zau.gesto?.(POSE.conversa, 9); await m.falas([[ZAU, 'Vinte e quatro. Contados.'], [SAR, 'Pares?'], [ZAU, 'Esquerdos.'], [SAR, 'E os direitos?'], [ZAU, 'Vieram noutro barco. Esses têm papel.']]); zau.gesto?.(POSE.abana, 1e9);
    L.ve([70.1, 1.62, -486.7], [67.1, 1.2, -488.85], 42, { livre: true, dura: 0.02, ate: [69.8, 1.6, -486.9], seg: 16 }); await m.falas([[SAR, 'Mercadoria sem factura paga direitos, aqui e com recibo.']]);
    const r = await m.escolha('gasosa', sar, SAR, ['São 400 Kz. Como é que fazemos?'], [{ t: 'Pago já, e quero o recibo.', v: 'recibo' }, { t: 'Uma gasosa não resolvia isto?', v: 'gasosa' }, { t: 'Quem paga é o dono da caixa!', v: 'dono' }]);
    await m.falas(r === 'recibo' ? [[SAR, 'Ora aí está uma frase que se ouve pouco.']] : r === 'gasosa' ? [[SAR, 'Isso fica entre mim, ti e o livro de autos.'], [AJU, 'Já escrevi, chefe. Com letra bonita.'], [SAR, 'Passou a 800.']] : [[ZAU, 'Eu? Deixei a carteira no outro chinelo.'], [SAR, 'Qual outro?'], [ZAU, 'Está bem. Metade. Pago metade.']]); m.fama({ r: r === 'recibo' ? 2 : r === 'gasosa' ? -3 : 0 }); m.d.custo = CUSTO[r] + (m.d.pressa ? 100 : 0); if (m.d.pressa) await m.fala(SAR, 'E mais 100, pela corrida na fila.');
    // Paga-se, carimba-se e leva-se o papel
    await pede(m, 'paga', `Pagar ${fmtKz(m.d.custo)}`); await vaiPara(m, G, EU2, NORTE, 1); G.cola(EU2.x, EU2.z, NORTE, 0); G.yaw = NORTE; const n = m.coisa(MACO(0), 0, -50, 0); await passa(m, new Troca(m, G, null, aju, n, { onde: 'bolso' })); m.tiraCoisa(n); G.yaw = NORTE; aju.yaw = SUL;
    let g0 = m.coisa(GUIA(0), PAPEL[0], mesaY, PAPEL[1], { yaw: NORTE }); som(m, 'o_papel', 0.5); L.ve([68.62, 1.58, -488.02], [67.42, 0.96, -489.0], 42, { livre: true, ate: [68.5, 1.54, -488.1], seg: 10 }); const a = k => { g0.updateWorldMatrix(true, false); return g0.localToWorld(V(k ? -0.03 : 0.045, 0.002, k ? 0.085 : 0.098)); };
    await dela(m, aju, new Carimba(C.car, [a(0), a(1)], k => { const d = m.coisa(GUIA(k + 1), PAPEL[0], mesaY, PAPEL[1], { yaw: NORTE }); m.tiraCoisa(g0); g0 = d; som(m, 'chao', 0.45, d); })); m.junto(m.fala(AJU, 'Dois carimbos. Um é por gosto.')); await passa(m, new Troca(m, G, aju, null, g0, { origem: true, onde: 'bolso' })); m.tiraCoisa(g0); som(m, 'o_pano', 0.2); G.yaw = NORTE; aju.yaw = SUL;
    L.ve([70.1, 1.62, -486.7], [67.05, 1.15, -488.85], 42, { livre: true, ate: [69.8, 1.6, -486.9], seg: 10 }); m.junto(m.falas([[SAR, 'Agora sim: chinelos legais, e todos esquerdos.'], [ZAU, 'Viste? Tudo limpo!'], [TU, 'Agora é que está, Zau.']])); await vaiPara(m, G, EU, NORTE, 1); await dela(m, sar, new AbreCaixa(X, { fecha: true, som: () => som(m, 'o_papel', 0.35) })); X.fora(); C.X = null; K.caixa = m.coisa(CAIXA_ZAU, CX, mesaY, MZ, { yaw: NORTE });
  }); L.solta();
  await agarra(m, K.caixa, { x: EU.x, y, z: EU.z }, 'Pegar na caixa', 'Leva a caixa de volta para a mala', NORTE); zau.gesto?.(0, 0); comZau(m); await m.guarda(v, { texto: 'Guardar a caixa na mala', txt: 'Guarda a caixa na mala', r: 1.7 }); m.obj(''); v.lock = null; v.cenario = false; m.d.passou = 1;
}

// ---------- 4. A entrega ----------
const LOJAX = -55, LX = -55, LZ = -491.2, CAX = -55.4, DEST = { x: -49.5, z: -484.75, yaw: OESTE }, EU3 = { x: -55.05, z: -490.56 }, ELA = { x: -54.55, z: -491.86 }, PILHAS = [-54.97, -54.72, -54.47], BX = -59.3, BZ = -491.3, NELA = [-54.02, 0.49, -491.8];
function loja(m, i = 3) {
  if (m.lj) return m.lj; const y = m.chao(LX, LZ), q = plano(m, y), K = m.lj = { q, L: new Planos(m, q), pares: [] }; sossego(m, { x: -56, z: -489 }, 9); vagas(m, -66, -38); m.g.traffic.desocupa(DEST.x, DEST.z, 12); m.coisa(LOJA, LOJAX, y, -495.1); for (const [x, z, a, b] of [[0, -1.17, 3, 0.05], [-2.97, 0, 0.05, 1.2], [2.97, 0, 0.05, 1.2]]) bloco(m, LOJAX + x, y + 1.28, -495.1 + z, a, 1.28, b); bloco(m, LOJAX, y + 0.06, -495.1, 3, 0.06, 1.2);
  K.mesa = new Mesa(m, LX, y, LZ, 0); K.mesa.poe(1); bloco(m, LX, y + 0.37, LZ, 0.6, 0.37, 0.12); m.coisa(BANCO('#c8452f'), NELA[0], y, NELA[2], { yaw: 0.1 }); K.dir = new CaixaAberta(m, NELA[0], y + NELA[1], NELA[2], PI / 2, 24); K.dir.poe(1, 1, 1); for (const k of [0, 1]) m.coisa(BANCO(k ? '#d9a522' : '#2f6db0'), BX - k * 1.05, y, BZ, { yaw: k ? 0.06 : -0.04 }); m.coisa(GUARDA_SOL, BX - 0.52, y, BZ - 0.72); bloco(m, BX - 0.52, y + 1, BZ - 0.72, 0.05, 1, 0.05); K.chi = m.pessoa('jov3', ELA.x, ELA.z, SUL, { nome: CHI, face: false }); return K;
}
async function aEntrega(m) {
  const K = cena(m), { g, p } = m; K.onde = K.onde || PARA; const v = doZau(m), caixa = naMala(m, v); comZau(m); v.lock = null; v.cenario = false; v.ctl.hand = 0;
  m.junto((async () => { await m.espera(() => m.dist({ x: LX, z: LZ }) < 150); loja(m); })()); m.junto((async () => { await m.espera(() => m.dist({ x: MX, z: MZ }) > 95); levanta(m); })());
  await viagem(m, v, DEST, { txt: 'Segue em frente, até à loja do contentor', entra: 'Entra no carro do Mano Zau', aviso: 'Volta para o carro do Mano Zau', corte: ['Mais à frente', 'Uma loja feita num contentor'], r: 4.5, falas: [[ZAU, 'Com papel! A minha mãe não vai acreditar.'], [TU, 'Porque é que não o pediste logo?'], [ZAU, 'Porque ninguém me perguntou com carimbo.']] });
  const C = loja(m), { q, L, chi } = C, y = q.y, mesaY = y + ALTURA + 0.001; K.onde = DEST; v.ctl.hand = 1; v.lock = 'Primeiro entrega-se a caixa'; v.cenario = true; await m.sai('Sai do carro'); const zau = comZau(m, false); m.junto(passeia(m, zau, [[-54.2, -488.6], [-56.9, -490.2]], 1.3, LESTE + 0.5).then(() => { zau.face = true; }));
  await m.tira(v, caixa, { texto: 'Tirar a caixa', txt: 'Tira a caixa da mala', r: 1.7, alt: 1.5 }); m.obj(''); m.junto(m.fala(CHI, 'Até que enfim! Há uma semana que vendo ao pé-coxinho!'));
  await pousa(m, V(CAX, mesaY, LZ), { x: CAX, y, z: EU3.z }, 'Pousar a caixa', 'Leva a caixa à Mana Chinela', { yaw: NORTE, rumo: NORTE, r: 1.15 }); som(m, 'chao', 0.3, caixa);
  // Um esquerdo com um direito
  L.ve([-52.3, 1.62, -488.6], [-54.8, 1.12, -491.3], 42, { livre: true, ate: [-52.55, 1.6, -488.75], seg: 18 });
  await guiado(m, async G => {
    const c0 = { x: CAX + 0.08, z: EU3.z }; await vaiPara(m, G, c0, NORTE, 1.2); G.cola(c0.x, c0.z, NORTE, 0); G.yaw = NORTE; await m.falas([[CHI, 'Os direitos já cá estão. Abre, abre!']]); await pede(m, 'abre', 'Abrir a caixa', { quando: () => { m.obj('Abre a caixa'); return true; } }); m.obj(''); m.tiraCoisa(caixa); K.caixa = null; const X = C.X = new CaixaAberta(m, CAX, mesaY, LZ, NORTE); await meu(m, G, new AbreCaixa(X, { som: () => som(m, 'o_papel', 0.45) })); await vaiPara(m, G, EU3, NORTE, 1); G.cola(EU3.x, EU3.z, NORTE, 0); G.yaw = NORTE;
    for (let i = 0; i < 3; i++) {
      await pede(m, 'pares', 'Juntar oito pares', { quando: () => { m.obj(`Um esquerdo com um direito: ${i * 8} de 24 pares`); return true; } }); m.obj(''); X.conta(16 - 8 * i); C.dir.conta(16 - 8 * i); const a = X.lugar(-0.06, 0.1, 0), b = C.dir.lugar(0, 0.1, 0.05), e = m.coisa(MOLHO(i, 1), a.x, a.y, a.z, { yaw: NORTE }), d = m.coisa(MOLHO(i, -1), b.x, b.y, b.z, { yaw: NORTE }), x = PILHAS[i];
      const dd = dela(m, chi, new Duas(d, V(x - 0.056, mesaY, LZ + 0.02), { seg: 1.75, yaw: NORTE, larg: 0.075, topo: 0.09, alto: 0.2, dobra: 0.2 })); await meu(m, G, new Duas(e, V(x + 0.056, mesaY, LZ + 0.02), { seg: 1.6, yaw: NORTE, larg: 0.075, topo: 0.09, alto: 0.2, dobra: 0.2, aoLargar: () => som(m, 'chao', 0.25, e) })); await dd; chi.yaw = SUL; C.pares.push(e, d); if (!i) m.junto(m.fala(CHI, 'Olha para isto. Agora já dá para andar!')); if (i === 1) m.junto(m.fala(TU, 'E se alguém só quiser o esquerdo?').then(() => m.fala(CHI, 'Esse que fale com o Zau.')));
    }
    await m.dorme(0.6); await m.falas([[CHI, 'Vinte e quatro pares! O kumbu vem às quatro.'], [CHI, 'Sentem-se ali. A sombra é de graça.']]);
  }); L.solta();
  await espera4(m, C, zau);
  // O que se combinou, e o que aí vem
  chi.face = false; await m.usa({ x: EU3.x + 0.45, y, z: EU3.z }, 'Receber o kumbu', 0, { r: 1.2, alt: 1.5, txt: 'Recebe o kumbu da Mana Chinela' }); m.obj(''); L.ve([-52.3, 1.62, -488.6], [-54.7, 1.18, -491.2], 42, { livre: true, ate: [-52.55, 1.6, -488.75], seg: 14 }); await guiado(m, G => vaiPara(m, G, { x: EU3.x + 0.45, z: EU3.z }, NORTE, 1.2)); await paga(m, chi, 2); chi.yaw = SUL; await m.falas([[CHI, '3 600, como o Zau prometeu.'], [CHI, 'E o papel fica comigo. Gosto de coisas com carimbo.']]);
  m.junto(passeia(m, zau, [[-56.2, -490.3]], 1.2, LESTE)); await m.dorme(0.5); const r = await m.escolha('zau', zau, ZAU, ['Amanhã chegam quarenta bonés. Sem pala.', 'Levas-mos?'], [{ t: 'Levo. Mas só com factura.', v: 'papel' }, { t: 'Uma vez chegou-me, Zau.', v: 'nao' }, { t: 'Levo, e pela rua de trás.', v: 'atras' }]);
  await m.falas(r === 'papel' ? [[ZAU, 'Factura… Vou ter de comprar uma caneta.']] : r === 'nao' ? [[ZAU, 'O meu pai ia gostar de ti.']] : [[ZAU, 'Assim é que se fala!'], [CHI, 'Eu não ouvi. E tu também não, Zau.']]); m.fama({ r: r === 'papel' ? 1 : r === 'nao' ? 2 : -4 }); L.solta(); v.lock = null; v.cenario = false;
}
// Sentados à sombra, a ver o porto, até às quatro. O Mano Zau conta de onde vem
async function espera4(m, C, zau) {
  const { q, L, chi } = C, y = q.y, S = cena(m).S, { g } = m; m.junto((async () => { await passeia(m, zau, [[-58.4, -489.9], [BX - 1.05, BZ + 0.55]], 1.3, SUL); await sentaPessoa(m, zau, { x: BX - 1.05, z: BZ }, SUL, 0.485, 1, POSE.senta); C.sentado = 1; })()); await m.usa({ x: BX, y, z: BZ + 0.5 }, 'Sentar e esperar', 0, { r: 1.1, alt: 1.2, txt: 'Senta-te à sombra com o Mano Zau' }); m.obj('');
  L.ve([-57.9, 1.42, -487.7], [-59.75, 0.98, -491.3], 42, { livre: true, ate: [-58.3, 1.38, -487.9], seg: 20 }); await S.senta({ x: BX, z: BZ, y, h: 0.485, yaw: SUL, px: BX, pz: BZ + 0.55 }); let s = 0; await m.espera(dt => (s += dt || 0) > 9 || C.sentado);
  const h0 = g.sky.hour, h1 = 15.9; let h = h0, t = 0, fim = 0; m.junto(m.falas([[ZAU, 'O meu pai vendia sapatos no São Paulo.'], [ZAU, 'Pagava tudo. Banca, licença, taxa, tudo.'], [TU, 'E então?'], [ZAU, 'Então hoje dorme a sesta todos os dias.'], [TU, 'E tu?'], [ZAU, 'Eu acordo quando passa uma sirene.']]).then(() => { fim = 1; }));
  const T = 19; await m.espera(dt => { dt = dt || 0; t += dt; const k = min(1, t / T), alvo = lerp(h0, h1, smooth(0, 1, k)); if (alvo > h) { g.sky.avanca(alvo - h); h = alvo; g.sky.envT += dt * 3; } return k >= 1 && fim || t > 45; }); m.junto(m.fala(CHI, 'Ó gente! Já chegou o kumbu!')); m.junto(levantaPessoa(m, zau, { x: BX - 1.05, z: BZ + 0.55 })); await S.levanta(); L.solta();
}

// ---------- 5. De volta ----------
async function deVolta(m) {
  const K = cena(m), { q, L } = K, { p } = m; K.onde = K.onde || DEST; const v = doZau(m), d = berma(m), e = m.mod.esc, custo = m.d.custo ?? 400, fica = clamp(round((3600 - custo) / 50) * 50, 2000, 3600); v.lock = null; v.cenario = false; comZau(m); if (!K.ntu || K.ntu.gone) { K.ntu = gente(m, q, 'mama3', -3.5, 0.3, 0, { nome: NTU }); }
  m.junto((async () => { await m.espera(() => m.dist({ x: LX, z: LZ }) > 120); const C = m.lj; if (!C) return; m.lj = null; m.some(C.chi); })()); K.onde = null;
  await viagem(m, v, d, { txt: 'Volta para a banda com o Mano Zau', entra: 'Entra no carro do Mano Zau', aviso: 'Volta para o carro do Mano Zau', corte: ['De volta à banda', 'Com a mala vazia'], falas: [[ZAU, 'Sabes qual é o pior de suar assim?'], [TU, 'É a camisa?'], [ZAU, 'É que paguei à mesma.'], [TU, e.gasosa === 'gasosa' ? 'Eu é que paguei. E a dobrar.' : 'Com papel, Zau. Ficou barato.']] }); v.ctl.hand = 1; await m.sai('Sai do carro');
  const a = q.em(1.55, 5.55), b = q.em(2.65, 5.45), zau = comZau(m, false); zau.chao = undefined;
  if (d.longe) await m.corta(['De volta à ilha', 'A última chata do dia'], () => { const k = q.em(0.4, 6.6); m.poeJogador(k.x, k.z, q.yaw + PI); ponho(m, zau, b, q.yaw - PI / 2); }); else m.junto(passeia(m, zau, [q.p(3.2, 7.2), [b.x, b.z]], 1.45, q.yaw - PI / 2)); await m.usa({ x: a.x, y: m.chao(a.x, a.z), z: a.z }, 'Falar com o Mano Zau', 0, { r: 1.5, alt: 1.5, txt: 'Vai até ao portão com o Mano Zau', quando: () => m.dist(zau) < 3.2 }); m.obj('');
  L.ve([0.2, 1.6, 7.9], [2.05, 1.16, 5.45], 42, { livre: true, ate: [0.5, 1.56, 7.75], seg: 16 });
  await guiado(m, async G => {
    const w = atan2(b.x - a.x, b.z - a.z); zau.face = false; await vaiPara(m, G, a, w, 1.3); G.cola(a.x, a.z, w, 0); G.yaw = w; zau.yaw = w + PI; await m.falas([[ZAU, `3 600, menos ${custo} do sargento: ${fmtKz(fica)}.`], [TU, 'O dobro, disseste tu.'], [ZAU, 'O dobro das emoções. E toma, um par para ti.']]);
    const o = m.coisa(PRENDA, 0, -50, 0); await passa(m, new Troca(m, G, zau, null, o, { alto: 1.12 })); G.yaw = w; const f = naMao(m, comoPessoa(m, G), o, { k: { l: -0.1, f: 0.32, h: 1.14 }, tomba: 0.5 }); await m.dorme(0.6); await m.falas([[TU, 'Zau… são os dois do pé esquerdo.'], [ZAU, 'Assim nunca te perdes: viras sempre à esquerda!'], [NTU, 'O Zau é que nasceu com dois pés esquerdos!']]); f(); m.tiraCoisa(o);
  }); L.solta(); m.d.jorna = fica; m.junto(m.fala(ZAU, 'Até amanhã! Ou até ao próximo controlo.'));
  /* ele vai à vida dele, e o Sô Adão vem da dele */ m.junto(passeia(m, zau, [q.p(4.6, 6.6), q.p(10.5, 7.2)], 1.4).then(() => m.some(zau))); if (!K.ad || K.ad.gone) { K.ad = adao(m, q); K.ad.chao = undefined; ponho(m, K.ad, q.em(-4.5, 6.4), q.yaw + PI); } await m.dorme(0.4);
}

// Recomeçar numa parte
const aoVolante = (i, h, d) => async m => { m.hora(h); const K = cena(m); K.onde = d; semAdao(m); const v = doZau(m); estaciona(m, v, d); if (i < 4) naMala(m, v); m.poeJogador(d.x + 1, d.z - 2.4, d.yaw); const z = comZau(m); ponho(m, z, { x: d.x + 2.4, z: d.z - 2.4 }, d.yaw); if (i < 3) controlo(m, i); else loja(m, i); m.p.enter(v, true); K.onde = null; await m.dorme(0.3); };
export const passos = [
  { nome: 'A caixa', prepara: m => { const K = cena(m), a = K.q.em(1.5, 1.9); m.hora(7.3); m.poeJogador(a.x, a.z, K.q.yaw); }, faz: aCaixa },
  { nome: 'A fila', prepara: aoVolante(1, 8, FILA), faz: aFila },
  { nome: 'A mala aberta', prepara: aoVolante(2, 8.3, PARA), faz: aMala },
  { nome: 'A entrega', prepara: aoVolante(3, 9, PARA), faz: aEntrega },
  { nome: 'De volta', prepara: aoVolante(4, 16, DEST), faz: deVolta },
];
