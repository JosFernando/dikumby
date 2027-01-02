// «Alguém especial», a tarde no quintal: passa-se a ferro uma camisa com a Mana Ntumba, aparece quem a vem buscar, uma lata de botões cai ao chão e
// apanham-se a dois, e lava-se o carro velho do Kota Makiesse para se poder ir à Ilha com ele.
import * as THREE from 'three';
import { soUm } from '../cap1/m3_pecas.js';
import { V, guiado, pede, serve, sossego, vaiPara } from '../cap1/cenas.js';
import { ritmo } from '../missoes/ritmo.js';
import { passeia } from '../missoes/luz_ajuda.js';
import { POSE } from '../gente/poses.js';
import { banco, diz, gente } from '../trilhos/comum.js';
import { clamp, smooth } from '../util.js';
import { mao } from '../gente/maos.js';
import { agarra, cena, faz, passaMao, pousa, som } from './m1_comum.js';
import { NTU, TU, aoSitio, berma, dosBracos, nosBracos } from './m2_comum.js';
import { Passa, comBalde } from './m2_pecas.js';
import { naMao } from './m2_mercado.js';
import { Duas } from './quarto_pecas.js';
import { ABANO, Abana, BOTAO, CAMISA, CAMISA_DOBRADA, Cata, ENGOMAR, ESPONJA, ESPUMA, Engoma, Entorna, Esfrega, FERRO, LATA_B, PASSAGENS, RUGAS, TAMPA_B, TAMPO, TIJOLO } from './m3_pecas.js';
import { G as PAR, aprende, dela, ela, falas, menor, nome, pergunta, poePar, quemE, tom, tx } from './m3_gente.js';
import { col, shade } from '../geo.js';
const { sin, cos, atan2, PI, max, min, random } = Math, NORTE = PI, LESTE = PI / 2, MAK = 'Kota Makiesse';
export const MESA = { x: 0.2, z: 2.35 }, EU = { x: 0.2, z: 1.82 };
const SITIO_N = [-0.86, 2.3];

// A Mana Ntumba: se foi ela quem deu a missão, é a mesma pessoa
export const ntumba = (m, x = SITIO_N[0], z = SITIO_N[1], yaw = LESTE) => { const K = cena(m); if (K.ntu && !K.ntu.gone) return K.ntu; const q = K.q; return K.ntu = m.quem && !m.quem.gone && m.quem.nomeM === NTU ? m.quem : gente(m, q, 'mama3', x, z, yaw, { nome: NTU }); };
// Um ponto da mesa de engomar, no mundo
const naMesa = m => { const { q } = cena(m), c = cos(q.yaw), s = sin(q.yaw), a = q.v(MESA.x, 0, MESA.z); return (x, y, z, o = V()) => o.set(a.x + x * c + z * s, a.y + y, a.z - x * s + z * c); };
// O cesto da roupa está em cima de uma cadeira, à esquerda de quem engoma
const CAD = [1.2, 1.86], CESTO = g => { const c = col('#b88f4c'); g.lathe(0, 0, [[0.001, 0.01], [0.15, 0], [0.21, 0.2], [0.215, 0.22], [0.2, 0.22], [0.14, 0.02], [0.001, 0.02]], 20, c); for (const y of [0.05, 0.11, 0.17]) { const r = 0.15 + y * 0.3 + 0.002; g.lathe(0, 0, [[r, y - 0.012], [r + 0.006, y], [r + 0.003, y + 0.012]], 20, shade('#a3482a', 0.9)); } for (const [i, k] of ['#d8cdb2', '#31566b', '#7c3b2a', '#c9a23c'].entries()) g.sphere(cos(i * 1.7) * 0.075, 0.17 + (i % 2) * 0.03, sin(i * 1.7) * 0.075, 0.1, 0.055, 0.085, shade(k, 0.9 + i * 0.05), null, 10, 7); };
// Uma camisa amarrotada na mão: um monte mole com as cores dela
const TROUXA_C = g => { for (let i = 0; i < 9; i++) { const a = i * 2.3; g.sphere(cos(a) * 0.075, 0.045 + (i % 3) * 0.022, sin(a) * 0.055, 0.075, 0.04, 0.06, i % 3 === 1 ? col('#b3261e') : i % 3 === 2 ? col('#1d1a1a') : shade('#ece2c9', 0.9 + (i % 2) * 0.1), null, 9, 6); } };
const cadeiraCesto = m => { const { q } = cena(m), a = q.v(CAD[0], 0, CAD[1]); m.coisa(banco('#2f6f9a'), a.x, a.y, a.z, { yaw: q.yaw + NORTE - 0.3 }); m.coisa(CESTO, a.x, a.y + 0.44, a.z, { yaw: 0.4 }); };
const fumo = (m, a, n = 2, k = 1) => { const f = m.g.fx?.smoke; if (!f) return; for (let i = 0; i < n; i++) f.add({ x: a.x + (random() - 0.5) * 0.14, y: a.y + 0.02, z: a.z + (random() - 0.5) * 0.14, vx: (random() - 0.5) * 0.12, vy: 0.32 + random() * 0.2, vz: (random() - 0.5) * 0.12, l: 0.9 + random() * 0.5, s0: 0.03, s1: 0.2 * k, r: 0.93, g: 0.95, b: 0.97, a: 0.2, grav: -0.02, drag: 1.2 }); };
const faisca = (m, a) => { const f = m.g.fx; f?.sparks?.(V(a.x, a.y + 0.06, a.z), 3); f?.lume?.(a.x, a.y + 0.1, a.z, 1.2, [1, 0.42, 0.1]); };

// ---------- 1. O ferro de brasas ----------
async function oFerro(m) {
  const K = cena(m), { q, L } = K, T = naMesa(m), em = (o, x, y, z, yaw = 0) => { const a = T(x, y, z); return m.coisa(o, a.x, a.y, a.z, { yaw: q.yaw + yaw }); }, ntu = ntumba(m), eu = (x = EU.x, z = EU.z) => q.em(x, z);
  let ferro, abano, camisa, rugas, larga, trouxa;
  await m.corta(null, () => {
    K.mesa = em(ENGOMAR, 0, 0, 0); K.tijolo = em(TIJOLO, -0.5, TAMPO, 0.02, LESTE); K.ferro = ferro = em(FERRO, -0.5, TAMPO + 0.06, 0.02, LESTE); abano = m.coisa(ABANO, 0, -40, 0); cadeiraCesto(m);
    const n = q.em(...SITIO_N); ntu.pos.x = n.x; ntu.pos.z = n.z; ntu.yaw = q.yaw + LESTE; larga = naMao(m, ntu, abano, { pe: 0.001, raio: 0.02 }); const e = eu(-0.1); m.poeJogador(e.x, e.z, q.yaw - 0.9, q.y); L.ve([1.95, 1.6, 3.2], [-0.2, 1.12, 2.0], 42, { dura: 0.01 });
  });
  await falas(m, [[NTU, 'Chegaste na boa hora. Não há luz, mas há brasas.'], [TU, 'E a camisa é de quem?'], [NTU, 'De um senhor que casa a filha no sábado.'], [NTU, 'Abana! Ferro com sono não estica nada.']]);
  // O abano passa da mão dela para a nossa, e volta
  larga(); await passaMao(m, ntu, abano, { pe: 0.001 }); m.obj('Abana as brasas do ferro'); L.ve([0.85, 1.62, 3.5], [-0.2, 1.14, 2.0], 42); await pede(m, 'abana', 'Abanar as brasas'); m.obj('');
  { const P0 = ferro.position, a = eu(-0.12); await guiado(m, async G => { await vaiPara(m, G, a, q.yaw, 1.4); G.cola(a.x, a.z, q.yaw, 0); for (let i = 0; i < 2; i++) { const o = new Abana(abano, P0, { seg: 2.7, cada: () => { faisca(m, P0); som(m, 'pano', 0.1); } }); G.apos = (b, dt) => o.passo(b, dt); await m.espera(() => o.feito); if (!i) diz(m, ntu, 'Isso! Já acordou.', 2); } }); }
  L.ve([1.95, 1.6, 3.2], [-0.2, 1.12, 2.0], 42); await passaMao(m, ntu, abano, { pe: 0.001, dou: true }); larga = naMao(m, ntu, abano, { pe: 0.001, raio: 0.02 });
  // A camisa sai do cesto amarrotada e estende-se na mesa
  m.obj('Estende a camisa na mesa'); await pede(m, 'estende', 'Estender a camisa'); m.obj(''); { const c = q.v(CAD[0], 0.66, CAD[1]); trouxa = m.coisa(TROUXA_C, c.x, c.y, c.z); } camisa = em(CAMISA, 0.02, TAMPO, 0); camisa.visible = false; rugas = PASSAGENS.map((_, k) => { const o = em(RUGAS(k), 0.02, TAMPO, 0); o.visible = false; return o; });
  await faz(m, eu(0.76, 1.78), q.yaw, () => new Duas(trouxa, T(0.14, TAMPO + 0.05, -0.06), { seg: 2.1, larg: 0.12, alto: 0.22, dobra: 0.24, aoLargar: () => { trouxa.visible = false; camisa.visible = true; for (const o of rugas) o.visible = true; som(m, 'pano', 0.25); } })); m.tiraCoisa(trouxa);
  // Engomar: cada vez que se acerta, o ferro faz uma passagem e as dobras dessa zona desaparecem
  L.ve([1.35, 1.78, 3.5], [0.02, 1.12, 2.0], 42); diz(m, ntu, 'Devagar. Na borda queima, no meio estica.', 3.2); let feito = 0, mal = 0; const A = eu(), E = new Engoma(ferro, { v: T }, { cada: (s, v, o) => { if (s.k === undefined) return; if (v > 0 && v < 1) { if (!s.som) { s.som = 1; som(m, 'pano', 0.16); } if (random() < 0.3) fumo(m, o.position, 1, s.torto ? 1.8 : 1); } if (!s.torto) rugas[s.k].scale.y = max(0.02, 1 - v); } });
  await guiado(m, async G => {
    await vaiPara(m, G, A, q.yaw, 1.5); let lado = 0; /* quem engoma acompanha o ferro: um palmo para cada lado */ G.apos = (b, dt) => { E.passo(b, dt); lado += (E.p.x * 0.55 * (E.sai ? 0 : 1) - lado) * min(1, dt * 2.6); const c = eu(EU.x + lado, EU.z + 0.06); G.cola(c.x, c.z, q.yaw, 0); };
    const r = await ritmo(m, { vezes: 5, texto: 'Passar o ferro', txt: 'Passa a camisa a ferro', vel: 2, largo: 0.24, fundo: 16, cada: async (ok, nota) => { const k = nota ? ok - 1 : ok; E.passa(min(4, k), !nota); await m.espera(() => E.livre); if (nota) { rugas[k].visible = false; feito = ok; if (ok === 3) diz(m, ntu, 'Olha só! Já parece de loja.', 2.4); } else if (!mal++) diz(m, ntu, 'Cheira a queimado! Levanta esse ferro!', 2.6); } });
    m.d.torto = r.tortos; E.volta(); await m.espera(() => E.livre); E.sai = true; await m.espera(() => E.feito);
  });
  // Dobrar
  m.obj('Dobra a camisa'); await pede(m, 'dobra', 'Dobrar a camisa'); m.obj(''); const pronta = K.camisa = em(CAMISA_DOBRADA, 0.06, TAMPO, 0); pronta.visible = false;
  await faz(m, A, q.yaw, () => new Duas(camisa, T(0.06, TAMPO, 0), { seg: 2, larg: 0.2, alto: 0.2, aoMeio: () => { camisa.visible = false; pronta.visible = true; for (const o of rugas) m.tiraCoisa(o); som(m, 'pano', 0.3); } })); m.tiraCoisa(camisa);
  await falas(m, [[NTU, m.d.torto > 2 ? 'Ficou… com carácter. Dobra-se e ninguém nota.' : 'Vinco direito! Quem te ensinou?'], [TU, m.d.torto > 2 ? 'Era o ferro. O ferro é que tremia.' : 'A necessidade, Mana.']]);
  // E o coração?
  L.ve([-0.35, 1.58, 3.6], [-0.45, 1.34, 2.1], 40); ntu.gesto?.(POSE.conversa, 9); await quemE(m, ntu); larga(); m.tiraCoisa(abano); m.d.fe = 1;
}
// Quem recomeça a meio encontra a mesa com a camisa já dobrada
function mesaPosta(m) { const K = cena(m); if (K.mesa) return; const q = K.q, T = naMesa(m), em = (o, x, y, z, yaw = 0) => { const a = T(x, y, z); return m.coisa(o, a.x, a.y, a.z, { yaw: q.yaw + yaw }); }; K.mesa = em(ENGOMAR, 0, 0, 0); K.tijolo = em(TIJOLO, -0.5, TAMPO, 0.02, LESTE); K.ferro = em(FERRO, -0.5, TAMPO + 0.06, 0.02, LESTE); K.camisa = em(CAMISA_DOBRADA, 0.06, TAMPO, 0); cadeiraCesto(m); }

// ---------- 2. Os botões ----------
// Três montes no chão e um botão sozinho entre os dois. A outra pessoa apanha o monte 1
const ONDE = [[1.72, 2.26], [2.45, 2.5], [1.2, 2.86]], ULTIMO = [1.82, 2.74], PARA = [2.15, 3.3];
// Outra pessoa faz um gesto até ao fim. Longe da vista ninguém faz a pose: ao fim de algum tempo conta-se como feito
const dela_ = async (m, e, o, max = 9) => { let w = 0; e.aposPose = (b, dt) => o.passo(b, dt); await m.espera(dt => o.feito || e.gone || (w += dt || 0) > max); e.aposPose = null; };
async function osBotoes(m) {
  const K = cena(m), { q, L } = K, ntu = ntumba(m), g = PAR(m), casa = tom(m) === 'casa', namoro = tom(m) === 'namoro', T = naMesa(m); mesaPosta(m); const r0 = q.em(2.1, 6.9), e = poePar(m, null, r0.x, r0.z, q.yaw + NORTE), eu = q.em(1.75, 1.7), nela = [[1.6, 1.55, 0.95], [1.88, 1.3, 2.9], 40], nele = [3.0, 1.52, 1.3];
  // Entra pelo portão, a pé, e pára à frente de quem joga
  e.face = false; { const n = q.em(...SITIO_N); ntu.pos.x = n.x; ntu.pos.z = n.z; ntu.yaw = q.yaw + 1.2; ntu.face = false; } await guiado(m, async G => {
    await vaiPara(m, G, eu, q.yaw + 0.25, 1.6); L.ve([2.35, 1.6, 0.35], [1.75, 1.25, 3.2], 42); diz(m, ntu, casa ? 'Olha quem chegou cedo!' : 'Olha! Falava-se no diabo…', 2.6); await passeia(m, e, [q.p(2.1, 4.7), q.p(...PARA)], 1.4, q.yaw + NORTE + 0.6);
    await falas(m, casa ? [['dela', 'Cheguei mais cedo. E tu, a engomar? Estou a sonhar?'], [TU, 'Acorda devagar, para não queimares a camisa.']] : [['dela', 'Boa tarde! Vim buscar a camisa do meu tio.'], ['dela', namoro ? 'E afinal estás tu a engomar! Isto é amor?' : 'E afinal é aqui que se engoma!'], [TU, namoro ? 'É treino. Um dia hei-de ter ferro próprio.' : 'Hoje engomo. Amanhã volto a ser gente.']]);
  });
  // A camisa vai da mesa para a mão de quem a veio buscar
  L.segue([-1.0, 1.9, 0.75], 48); await agarra(m, K.camisa, q.em(0.25, 1.78), 'Pegar na camisa', 'Pega na camisa dobrada', q.yaw); await m.da(e, { texto: 'Entregar a camisa', txt: `Entrega a camisa ${ela(m, 'à', 'ao')} ${nome(m)}`, r: 1.9 }); m.comCoisa(e, K.camisa); L.ve(...nela); { const a = q.em(1.4, 2.5), b = q.em(...PARA); await guiado(m, async G => { await vaiPara(m, G, a, atan2(b.x - a.x, b.z - a.z), 1.2, 3); }); } await dela(m, m.d.torto > 2 ? 'Tem aqui um vinco a fazer curva. Gosto.' : 'Está um espelho! O meu tio vai chorar.');
  // A lata dos botões: a Mana Ntumba estende-a, a tampa salta e espalham-se pelo chão
  const lata = m.coisa(LATA_B, 0, -40, 0), tampa = m.coisa(TAMPA_B, 0, -40, 0), B = []; for (let i = 0; i < 13; i++) { const c = i === 12 ? ULTIMO : ONDE[i % 3], a = i * 2.4, r = i === 12 ? 0 : 0.055 + (i % 4) * 0.03; B.push({ o: m.coisa(BOTAO(i), 0, -40, 0), k: i === 12 ? 3 : i % 3, a: q.v(c[0] + cos(a) * r, 0.004, c[1] + sin(a) * r) }); }
  const monte = k => B.filter(b => b.k === k).map(b => b.o), solta = naMao(m, ntu, lata, { pe: 0.04, raio: 0.05 }); let caiu = false; m.junto(m.espera(() => { if (caiu) return true; tampa.position.copy(lata.position); tampa.position.y += 0.08; tampa.rotation.copy(lata.rotation); return false; }));
  L.ve([2.5, 1.62, 1.1], [-0.2, 1.05, 2.5], 42); await falas(m, [[NTU, 'Espera! Faltam os botões de reserva. Estão nesta la…']]);
  solta(); caiu = true; const ent = new Entorna(B, V(lata.position.x, lata.position.y + 0.06, lata.position.z), q.y + 0.004), l0 = lata.position.clone(), t0 = tampa.position.clone(), lF = q.v(0.98, 0.052, 2.5), tF = q.v(0.86, 0.014, 3.0); let t = 0, toc = 0; som(m, 'o_metal', 0.5); ntu.gesto?.(POSE.ri, 2.4); L.ve([2.9, 2.2, 0.35], [1.3, 0.72, 2.7], 50, { dura: 0.5 });
  await m.espera(dt => { t += dt || 0; const u = clamp(t / 0.6, 0, 1); lata.position.lerpVectors(l0, lF, u); lata.position.y = l0.y + (lF.y - l0.y) * u * u; lata.rotation.set(0, 0.4, u * PI / 2); tampa.position.lerpVectors(t0, tF, u); tampa.position.y = t0.y + (tF.y - t0.y) * u * u + sin(PI * u) * 0.22; tampa.rotation.set(u * PI * 2, 0, 0); if (u >= 1 && !toc) { toc = 1; som(m, 'o_metal', 0.6); som(m, 'o_tique', 0.6); } return ent.passo(dt || 0) && t > 1.5; });
  await falas(m, [[NTU, '…ta. Aiué, os meus botões!'], ['dela', casa ? 'Deixa, eu ajudo.' : 'Não te mexas, que os pisas. Eu ajudo.']]);
  // A camisa volta à mesa e apanham-se a dois: quem joga fica com dois montes, a outra pessoa com um
  let pronto = false; m.junto((async () => { const a = q.em(1.12, 3.0), s = q.em(0.86, 2.5), c = q.em(ONDE[1][0] + 0.06, ONDE[1][1] + 0.46), cam = K.camisa; await passeia(m, e, [[a.x, a.z]], 1.3, atan2(s.x - a.x, s.z - a.z)); await serve(m, e, cam, T(0.42, TAMPO, 0.02), q.yaw, { larg: 0.17 }); await passeia(m, e, [q.p(1.9, 3.2), [c.x, c.z]], 1.3, q.yaw + NORTE); await dela_(m, e, new Cata(monte(1), { cada: () => som(m, 'o_tique', 0.25) })); for (const b of monte(1)) b.visible = false; pronto = true; })());
  L.segue([2.95, 2.25, 0.7], 50); for (const k of [0, 2]) { const c = ONDE[k], a = q.em(c[0] - 0.06, c[1] - 0.42), alvo = q.v(c[0], 0, c[1]); await m.usa(alvo, 'Apanhar os botões', 0, { r: 1.15, txt: k ? 'Apanha o outro monte de botões' : 'Apanha os botões do chão' }); m.obj(''); await faz(m, a, q.yaw, () => new Cata(monte(k), { cada: () => som(m, 'o_tique', 0.35) })); for (const b of monte(k)) b.visible = false; } await m.espera(() => pronto);
  // O último: as duas mãos chegam ao mesmo tempo
  const u = B[12].o, c1 = q.em(ULTIMO[0] - 0.05, ULTIMO[1] - 0.44), c2 = q.em(ULTIMO[0] + 0.05, ULTIMO[1] + 0.46); await m.usa(u, 'Apanhar o último', 0, { r: 1.3, txt: 'Falta um botão' }); m.obj(''); L.ve([2.95, 1.5, 1.2], [1.78, 0.8, 2.78], 46);
  await guiado(m, async G => {
    m.junto(passeia(m, e, [[c2.x, c2.z]], 1.3, q.yaw + NORTE)); await vaiPara(m, G, c1, q.yaw, 1.3); G.cola(c1.x, c1.z, q.yaw, 0); let w = 0; await m.espera(dt => (w += dt || 0) > 4 || Math.hypot(e.pos.x - c2.x, e.pos.z - c2.z) < 0.12); w = 0;
    const o1 = new Cata([u], { guarda: false, seg: 0.9, cada: () => som(m, 'o_tique', 0.4) }), X = m.coisa(TAMPA_B, u.position.x + sin(q.yaw) * 0.035, u.position.y + 0.012, u.position.z + cos(q.yaw) * 0.035), o2 = new Cata([X], { seg: 0.9 }); X.visible = false; o2.guarda = false; G.apos = (b, dt) => o1.passo(b, dt); e.aposPose = (b, dt) => { o2.passo(b, dt); X.visible = false; };
    m.junto(dela(m, casa ? 'Ainda temos jeito para isto, nós os dois.' : 'Esse era meu!')); await m.espera(dt => (w += dt || 0) > 7 || o1.feito); e.aposPose = null; u.visible = false; m.tiraCoisa(X);
  });
  // Os botões voltam para a lata, e a lata para a dona
  L.segue([2.95, 2.1, 0.8], 50); await m.usa(lata, 'Apanhar a lata', 0, { r: 1.3, txt: 'Apanha a lata e guarda os botões' }); m.obj(''); lata.rotation.set(0, 0, 0); await faz(m, q.em(0.98, 2.08), q.yaw, () => new Cata([lata], { guarda: false, seg: 0.8, cada: () => { som(m, 'o_metal', 0.3); } })); for (const i of [0, 0.12, 0.2, 0.34]) m.g.audio.ruido?.('o_tique', 0.3, i); for (const b of B) m.tiraCoisa(b.o); m.tiraCoisa(tampa);
  await passaLata(m, ntu, lata); m.d.botao = 1;
  // E fica-se a conversar
  const onde = q.em(1.35, 2.55); await guiado(m, async G => { m.junto(passeia(m, e, [q.p(...PARA)], 1.2, q.yaw + NORTE + 0.8)); await vaiPara(m, G, onde, atan2(q.em(...PARA).x - onde.x, q.em(...PARA).z - onde.z), 1.5); }); e.face = true; L.ve(...nela);
  await falas(m, casa ? [['dela', 'Fiquei com o botão. Dá sorte.'], ['dela', g.vida[0][0]]] : [['dela', 'O último ficou comigo. É a minha comissão.'], [TU, 'Justo. Eu fico com a conversa.'], ['dela', g.vida[0][0]]]); aprende(m, 0);
  L.ve([3.0, 1.52, 2.0], [1.4, 1.3, 2.6], 40); await pergunta(m, e);
  // O convite
  L.ve(...nela); const v = await m.conversa(e, nome(m), [tx(m, { casa: 'E hoje, o que é que se janta?', namoro: 'Então e hoje, o que é que se faz?', amigo: 'E tu, ficas aqui a tarde toda?', novo: 'Bom, tenho de ir andando. Ou não tenho?' }[tom(m)])], [{ t: menor(m) ? 'Vamos lanchar à Ilha, à beira-mar?' : 'Vens à Ilha comigo? Mesa na areia, às cinco', v: 1 }, { t: 'Conheço um sítio com sombra, música e peixe', v: 2 }, { t: menor(m) ? 'Devo-te um lanche, por causa do vinco' : 'Devo-te um jantar, por causa do vinco', v: 3 }]);
  m.mod.esc.convite = ['ilha', 'sitio', 'vinco'][v - 1] || 'ilha'; await falas(m, [['dela', { 1: 'À Ilha? Sim. Mas eu escolho a música.', 2: 'Disseste peixe? Já lá estou.', 3: 'Por esse vinco, deves-me dois.' }[v] || 'À Ilha? Sim!'], ['dela', 'Levo a camisa ao meu tio e volto já.']]);
  // Leva a camisa e sai pelo portão
  L.ve([-0.9, 1.75, 1.0], [1.2, 1.1, 3.0], 46); { const a = q.em(1.12, 3.0), s = q.em(0.86, 2.5); await passeia(m, e, [[a.x, a.z]], 1.3, atan2(s.x - a.x, s.z - a.z)); m.comCoisa(e, K.camisa); await m.dorme(0.5); } m.junto(passeia(m, e, [q.p(2.0, 4.4), q.p(3.2, 7.5), q.p(9, 9.5)], 1.7).then(() => { if (K.par === e) { m.some(e); K.par = null; } m.tiraCoisa(K.camisa); }));
  await falas(m, [[NTU, 'E vão como? A pé?'], [TU, 'Nessa parte ainda não pensei.'], [NTU, 'O Kota Makiesse tem o carro parado há um mês!'], [NTU, 'Está sujo que nem se vê a cor. Mas anda.']]); L.solta();
}
// Uma coisa pequena na palma da mão esquerda, enquanto se anda
function naPalma(m, o) { const F = V(), L1 = V(), C = V(), P = V(), D = V(); let w = 0; return (b, dt) => { w = Math.min(1, w + dt * 4); const y = b.root.rotation.y, r = b.root.position; F.set(sin(y), 0, cos(y)); L1.set(cos(y), 0, -sin(y)); C.set(r.x, r.y + 0.98, r.z).addScaledVector(F, 0.3).addScaledVector(L1, 0.13); mao(b, 'E', C, w, P.set(0, 1, 0).addScaledVector(L1, -0.2), D.copy(F).addScaledVector(L1, -0.4), 0.3, true); o.position.copy(C).addScaledVector(F, 0.03); o.position.y += 0.026; o.rotation.set(0, y, 0); }; }
// A lata vai da mão de quem joga para a da Mana Ntumba
async function passaLata(m, ntu, lata) { const { q } = cena(m), a = q.em(-0.42, 2.98), y = atan2(ntu.pos.x - a.x, ntu.pos.z - a.z); await guiado(m, async G => { lata.visible = true; const fica = naPalma(m, lata); G.apos = fica; await vaiPara(m, G, a, y, 1.5); }); await passaMao(m, ntu, lata, { dou: true, pe: 0.04 }); m.tiraCoisa(lata); diz(m, ntu, 'Treze! Não falta nenhum. Ou falta?', 2.8); }

// ---------- 3. O carro do Kota Makiesse ----------
const T1 = V(), T2 = V(), T3 = V(), RAIO = new THREE.Raycaster();
// Um carro com mais anos do que quem o conduz, à beira da rua
export function kota(m, d = berma(m), sujo = 0.06) { const K = cena(m); if (K.kota && !K.kota.removed) return K.kota; m.g.traffic.desocupa(d.x, d.z, 12); const v = K.kota = m.carroEm('kota', d.x, d.z, '#e7d6a2', { yaw: d.yaw, op: { dirt: sujo } }); soUm(m, v); m.cuida(v, 'O carro do Kota Makiesse ficou em sucata'); v.ctl.hand = 1; return v; }
const noCarro = (v, x, y, z) => o => o.copy(v.world(T1.set(x, y, z), T1)), chao = (v, x, z) => { const a = v.world(T1.set(x, 0, z), T1); return { x: a.x, z: a.z }; }, rumo = v => atan2(v.fwd.x, v.fwd.z);
// Onde está a chapa: um raio do lado de fora para dentro. Devolve o ponto e o que sai dela, no mundo
function chapa(v, de, para) { const a = v.world(T1.set(...de), T1).clone(), b = v.world(T2.set(...para), T2).clone(), d = b.clone().sub(a).normalize(); v.mesh.updateWorldMatrix(true, true); RAIO.set(a, d); RAIO.near = 0; RAIO.far = 3; let h = null; try { h = RAIO.intersectObject(v.mesh, true).find(k => k.object.isMesh && k.object.visible && k.face); } catch { /* fica o ponto dado */ } const n = h ? T3.copy(h.face.normal).transformDirection(h.object.matrixWorld).clone() : d.clone().negate(); if (n.dot(d) > 0) n.negate(); return { c: h ? h.point.clone() : b, n }; }
// Cada zona: onde se põem os pés, para onde se olha (em relação ao carro), e de onde parte o raio até à chapa
const ZONAS = [
  { t: 'Ensaboar o capô', pe: [-0.3, 2.56], yaw: PI, de: [-0.3, 2, 1.72], a: [-0.3, 0, 1.72], u: [1, 0, 0], ru: 0.3, rv: 0.16, dobra: 0.42, cam: [[-2.6, 1.75, 3.6], [-0.2, 0.95, 1.95]] },
  { t: 'Ensaboar a porta', pe: [-1.42, 0.1], yaw: PI / 2, de: [-2, 0.66, 0.14], a: [0, 0.66, 0.14], u: [0, 0, 1], ru: 0.28, rv: 0.13, dobra: 0.34, cam: [[-3.1, 1.6, 2.3], [-1.05, 0.9, 0.1]] },
  { t: 'Esfregar a roda', pe: [-1.4, 1.3], yaw: PI / 2, de: [-2, 0.34, 1.3], a: [0, 0.34, 1.3], u: [0, 0, 1], ru: 0.12, rv: 0.12, dobra: 0.24, baixo: 1, cam: [[-3.0, 1.15, 2.9], [-1.1, 0.6, 1.3]] },
  { t: 'Ensaboar a mala', pe: [-0.3, -2.58], yaw: 0, de: [-0.3, 2, -1.82], a: [-0.3, 0, -1.82], u: [1, 0, 0], ru: 0.3, rv: 0.14, dobra: 0.42, cam: [[-2.7, 1.75, -3.6], [-0.2, 0.95, -2.0]] },
];
async function oCarro(m) {
  const K = cena(m), { L } = K; PAR(m); const d = berma(m); if (d.longe && m.dist(d) > 150) await m.corta(['Do lado de cá da baía', 'O Kota Makiesse deixa sempre o carro na Samba'], () => m.poeJogador(d.passeio.x, d.passeio.z, d.yaw));
  const v = kota(m, d, 0.9), W = v.S.W / 2; v.cenario = true; v.lock = 'A chave está com o Kota Makiesse'; const uD = v.asp?.mat?.userData, limpa = new THREE.Color('#e7d6a2'), po = new THREE.Color('#7f6239'), suja = k => { if (!uD?.uDirt) return; uD.uDirt.value = k * 3; uD.uPaint?.value.copy(limpa).lerp(po, clamp(k, 0, 1)); }; /* um mês de pó: a cor do carro só aparece à medida que se lava */ suja(0.95);
  const a0 = chao(v, -W - 2.1, -0.6), mak = K.mak = m.pessoa('avo2', a0.x, a0.z, rumo(v) + 0.5, { nome: MAK }); mak.face = true; const paz = sossego(m, chao(v, -W - 1.6, 0.4), 4.5);
  // O balde com sabão, o balde de água limpa e a esponja, no passeio
  const b1 = chao(v, -W - 0.95, 0.75), b2 = chao(v, -W - 1.3, 1.02), y1 = m.chao(b1.x, b1.z), y2 = m.chao(b2.x, b2.z), sabao = comBalde(m, '#c8452f', '#dfeaf0', b1.x, y1, b1.z), agua = comBalde(m, '#2b78bd', '#6aa9c4', b2.x, y2, b2.z), esp = m.coisa(ESPONJA, b1.x, y1 + 0.27, b1.z, { yaw: 0.6 }); sabao.cheio(0.85); agua.cheio(0.92);
  const r = await m.falaCom(mak, ['A Ntumba já me gritou lá de dentro. Queres o carro.', 'Vinte e oito anos comigo. Nunca me deixou a pé. Quase nunca.', 'Lavas, levas. Riscas, adoptas.'], [{ t: 'Volta a brilhar, Kota', v: 1 }, { t: 'E se eu lhe tirar só o pó?', v: 2 }], { txt: 'Vai falar com o Kota Makiesse, ao pé do carro' }); await falas(m, [[MAK, r === 2 ? 'O pó é que o segura. Mas a água é mais bonita.' : 'Brilhar já ele brilhou. Foi no casamento do meu primo.']]);
  const espumas = []; L.solta(); mak.face = false;
  for (const [i, z] of ZONAS.entries()) {
    const a = chao(v, ...z.pe); L.solta(); await m.usa(a, z.t, 0, { r: 1.15, txt: i ? `${z.t} (${i + 1} de 4)` : 'Pega na esponja e ensaboa o carro' }); m.obj(''); L.ve(noCarro(v, ...z.cam[0]), noCarro(v, ...z.cam[1]), 44);
    const { c, n } = chapa(v, z.de, z.a), U = V(...z.u).applyQuaternion(v.quat), R = V().crossVectors(n, U).normalize(), E = m.coisa(ESPUMA(i, z.ru + 0.05, z.rv + 0.05), c.x, c.y, c.z); E.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(n, R).normalize(), n, R)); E.position.copy(c).addScaledVector(n, 0.004); E.scale.setScalar(0.01); v.mesh.attach(E); espumas.push(E); const s0 = 0.9 - i * 0.13; let som_ = 0;
    await faz(m, a, rumo(v) + z.yaw, () => new Esfrega(esp, c, U, R, n, { seg: 3.3, ru: z.ru, rv: z.rv, dobra: z.dobra, baixo: z.baixo || 0, cada: k => { E.scale.setScalar(max(0.01, smooth(0, 0.8, k))); suja(s0 - 0.13 * k); if (!(som_++ % 2)) som(m, 'cerdas', 0.1); } }), { vel: 1.6 });
    if (i === 0) diz(m, mak, 'Em círculos! Como quem faz festas.', 2.8); if (i === 2) diz(m, mak, 'Essa roda já foi a Benguela e voltou.', 2.8);
  }
  // Duas baldadas de água limpa, do lado do passeio
  L.segue(noCarro(v, -3.6, 2.1, 3.4), 50); await agarra(m, agua, chao(v, -W - 1.62, 1.02), 'Pegar no balde de água', 'Pega no balde de água limpa', rumo(v) + PI / 2);
  for (const k of [0, 1]) {
    const a = chao(v, -W - 0.98, k ? -1.05 : 1.0), w = rumo(v) + PI / 2; L.segue(noCarro(v, -3.6, 2.1, k ? -3.4 : 3.4), 50); await m.usa(a, 'Atirar água', 0, { r: 1.1, txt: k ? 'Falta a parte de trás' : 'Atira água para tirar o sabão' }); m.obj(''); L.ve(noCarro(v, -3.4, 1.7, k ? -3.3 : 3.5), noCarro(v, -0.7, 0.9, k ? -0.9 : 0.9), 46); await aoSitio(m, a, w); dosBracos(m); let ja = 0; const E = espumas.filter((_, i) => (k ? i === 3 || i === 1 : i === 0 || i === 2));
    await faz(m, a, w, () => new Passa(agua, [[0, 0.33, 0, 1.0, 0, 0.04], [0.55, 0.24, 0, 0.98, -0.15, -0.06], [0.95, 0.56, 0, 1.2, 0.95, 0.1], [1.3, 0.66, 0, 1.24, 1.55, 0.16], [1.75, 0.5, 0, 1.1, 0.5, 0.08], [2.3, 0.33, 0, 1.0, 0, 0.04]], { c: [0, 0.135, 0], hw: 0.128, hy: 0.15, boca: [0, 0.265, 0.1], cada: (t, _, M) => { const u = clamp((t - 0.82) / 0.5, 0, 1); agua.cheio((k ? 0.46 : 0.92) - 0.46 * u); if (u > 0 && u < 1) { jacto(m, M, w); if (!ja) { ja = 1; som(m, 'o_agua', 0.8, agua); } } const s = smooth(0.95, 1.9, t); for (const o of E) { o.scale.setScalar(max(0.001, 1 - s)); } suja((k ? 0.2 : 0.38) - 0.18 * s); } })); for (const o of E) o.visible = false; nosBracos(m, agua);
  }
  suja(0.02); L.segue(noCarro(v, -3.6, 2.1, 3.4), 50); await pousa(m, { x: b2.x, y: y2, z: b2.z }, chao(v, -W - 1.5, 0.95), 'Pousar o balde', 'Pousa o balde no passeio', { yaw: 0, rumo: rumo(v) + PI / 2 }); L.ve(noCarro(v, -4.35, 1.62, 1.5), noCarro(v, -2.0, 1.1, -0.1), 46); await falas(m, [[MAK, 'Olha! Afinal é creme. Eu jurava que era castanho.']]);
  // A chave
  { const a = chao(v, -W - 1.55, 0.3), y = atan2(mak.pos.x - a.x, mak.pos.z - a.z); await guiado(m, async G => { await vaiPara(m, G, a, y, 1.6); }); } const ch = m.coisa(CHAVE, 0, -40, 0); await passaMao(m, mak, ch); m.tiraCoisa(ch); som(m, 'o_chave', 0.5); await falas(m, [[MAK, 'A segunda entra a mal, a terceira a bem.'], [MAK, 'E quem leva companhia abre a porta. No meu carro é lei.']]);
  paz(); v.cenario = false; v.lock = null; m.tiraCoisa(esp); m.d.lavado = 1; L.solta();
}
// Água atirada: gotas que saem da boca do balde para a frente
function jacto(m, M, w) { const s = m.g.fx?.smoke; if (!s) return; for (let i = 0; i < 5; i++) { const a = w + (random() - 0.5) * 0.7, k = 1.7 + random() * 1.5; s.add({ x: M.x, y: M.y, z: M.z, vx: sin(a) * k, vy: 0.5 + random() * 0.7, vz: cos(a) * k, l: 0.75, s0: 0.05, s1: 0.15, r: 0.78, g: 0.88, b: 0.94, a: 0.5, grav: 7, drag: 0.5 }); } }
export const CHAVE = g => { g.tube([[-0.02, 0, 0], [0, 0.018, 0], [0.02, 0, 0], [0, -0.018, 0], [-0.02, 0, 0]], 0.0028, 6, col('#b9bec2')); g.box(0.018, -0.004, -0.0015, 0.07, 0.004, 0.0015, col('#c9ced1'), null, true); g.box(0.05, -0.011, -0.0015, 0.054, -0.004, 0.0015, col('#c9ced1')); g.box(0.061, -0.009, -0.0015, 0.065, -0.004, 0.0015, col('#c9ced1')); g.box(-0.075, -0.014, -0.004, -0.02, 0.014, 0.004, col('#b3261e'), null, true); };
export const QUINTAL = [{ nome: 'O ferro de brasas', faz: oFerro }, { nome: 'Os botões', faz: osBotoes }, { nome: 'O carro do Kota', faz: oCarro }];
