// «O primeiro kumbu», o caminho esperto: compra-se no mercado o que vai faltar na banda. Levam-se as grades vazias, escolhe-se a mercadoria,
// regateia-se com a Dona Zulmira, carrega-se a carrinha, e ao portão abre-se a mesa, estende-se o pano, arruma-se e vende-se, um freguês de cada vez.
// O quintal tem as coordenadas de js/trilhos/comum.js; o mercado tem as dele: x para a rua, z para norte ou sul conforme a sombra.
import * as THREE from 'three';
import { MACO } from '../cap1/m4_pecas.js';
import { Muda, Planos, V, guiado, pede, serve, sossego, vaiPara } from '../cap1/cenas.js';
import { col, shade } from '../geo.js';
import { POSE } from '../gente/poses.js';
import { em } from '../gente/moveis.js';
import { FISCAL } from '../gente/lavar.js';
import { passeia } from '../missoes/luz_ajuda.js';
import { ADA, adao, gente } from '../trilhos/comum.js';
import { clamp, fmtKz, lerp, smooth } from '../util.js';
import { agarra, cena, passaMao, pousa, som } from './m1_comum.js';
import { GRADE, NTU, TU, atras, berma, carrinha, dosBracos, elaArruma, elaPega, estaciona, paga, qualDeles, viagem } from './m2_comum.js';
import { ALTURA, AbreMesa, CHEIA, COMP, FECHADA, LICENCA, MERC, Mesa, NOTA, PASSO, TOALHA, TRES, TROUXA, TZ, Troca, UM, letreiro, naMao, outraMao } from './m2_mercado.js';
import { Duas, Estende } from './quarto_pecas.js';
const { sin, cos, atan2, hypot, PI, min, max, round, floor } = Math, ZUL = 'Dona Zulmira', MAK = 'Kota Makiesse', TAV = 'Mano Tavares', FEL = 'Tia Felismina', FIS = 'Fiscal Fragata', A = V(), B = V();

// ---------- Quem anda connosco ----------
// A Mana Ntumba, a pé e no banco do lado
function comNtu(m, on = true) { const K = cena(m), e = K.ntu && !K.ntu.gone ? K.ntu : K.ntu = gente(m, K.q, 'mama3', 1.3, 4.9, PI, { nome: NTU }); e.chao = undefined; e.ty = 0; m.companheiro(e, on); const k = on && m.comp.find(k => k.e === e); if (k) k.quem = e => { K.ntu = e; }; return e; }
/* o Sô Adão saiu para o trabalho dele */ const semAdao = m => { const K = cena(m), e = K.ad && !K.ad.gone ? K.ad : m.quem; if (e && !e.gone) m.some(e); };
const ponho = (m, e, a, yaw) => { e.senta = 0; e.pos.set(a.x, m.chao(a.x, a.z), a.z); if (yaw !== undefined) e.yaw = yaw; };
const daIrma = m => carrinha(m, cena(m).onde || berma(m), { cor: '#a8473a', msg: 'A carrinha da irmã da Mana Ntumba ficou em sucata' });
const merc = m => MERC[m.d.merc] ? m.d.merc : 'gasosa';
// Um ponto do chão: { x, y, z } para m.usa e agarra
const pq = (q, x, z) => { const a = q.em(x, z); return { x: a.x, y: q.y, z: a.z }; }, no = (q, x, y, z) => { const a = q.v(x, y, z); return [a.x, a.y, a.z]; };

// ---------- O mercado ----------
const SITIO = { x: 107.6, z: 294 }, MONTES = [['manga', -2.3], ['gasosa', 0], ['bone', 2.3]], FALA_Z = 1.15;
const SOMBRA = g => { const R = ['#c4512f', '#efe4c8'], n = 12; g.tube([[0, 0, 0], [0, 2.2, 0]], 0.022, 7, [0.8, 0.8, 0.78]); g.lathe(0, 0, [[0.2, 0], [0.2, 0.05], [0.03, 0.09]], 12, col('#6b6a66')); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, c = col(R[i % 2]), p = (w, r, y) => [sin(w) * r, y, cos(w) * r], k = (a + b) / 2, N = [sin(k) * 0.35, 0.94, cos(k) * 0.35], W = N.map(v => -v), U = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const [r0, y0, r1, y1] of [[1.3, 1.88, 0.66, 2.1], [0.66, 2.1, 0.02, 2.2]]) { g.quad(p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1), N, U, c); g.quad(p(b, r0, y0 - 0.006), p(a, r0, y0 - 0.006), p(a, r1, y1 - 0.006), p(b, r1, y1 - 0.006), W, U, shade(R[i % 2], 0.62)); } g.quad(p(a, 1.3, 1.78), p(b, 1.3, 1.78), p(b, 1.3, 1.88), p(a, 1.3, 1.88), [sin(k), 0, cos(k)], U, shade(R[i % 2], 0.9)); g.quad(p(b, 1.295, 1.78), p(a, 1.295, 1.78), p(a, 1.295, 1.88), p(b, 1.295, 1.88), [-sin(k), 0, -cos(k)], U, shade(R[i % 2], 0.6)); } };
// Um monte: oito grades em dois andares. Só se vê o que está nas de trás; as da frente têm outra por cima
const MONTE = (t, n) => g => { for (const [x, z] of [[-0.19, -0.27], [-0.19, 0.27], [0.19, -0.27], [0.19, 0.27]]) { em(g, x, z, PI / 2, () => { GRADE(MERC[t].cor)(g); g.box(-0.245, 0.01, -0.165, 0.245, 0.2, 0.165, shade(MERC[t].cor, 0.3)); }); em(g, x, z, PI / 2, () => { if (x < 0) CHEIA(t, n)(g); else { GRADE(MERC[t].cor)(g); g.box(-0.245, 0.01, -0.165, 0.245, 0.2, 0.165, shade(MERC[t].cor, 0.3)); } }, 0.245); } };
// As três soltas de cada monte: duas por cima, à frente, e uma no chão
const SOLTAS = z => [[-1.71, 0.49, z - 0.27], [-1.71, 0.49, z + 0.27], [-1.36, 0, z]];
function mercado(m, i = 0) {
  if (m.mc) return m.mc; const { g } = m, { x, z } = SITIO, y = m.chao(x, z), q = { y, yaw: 0, p: (a, b) => [x + a, z + b], em: (a, b) => ({ x: x + a, z: z + b }), v: (a, h, b) => V(x + a, y + h, z + b) }, K = m.mc = { q, L: new Planos(m, q), S: {} }; sossego(m, q.em(0.5, 0), 6.5);
  const n = g.tel ? 7 : 15; for (const [t, b] of MONTES) { m.coisa(MONTE(t, n), ...no(q, -1.9, 0, b)); K.S[t] = SOLTAS(b).map(a => { const o = m.coisa(CHEIA(t, n), ...no(q, ...a), { yaw: PI / 2 }); o.rotation.order = 'YXZ'; return o; }); const l = letreiro(m, MERC[t].nome, 3000); l.position.set(...no(q, -2.02, 0.47, b)); l.rotation.y = PI / 2; l.scale.setScalar(1.25); }
  m.coisa(SOMBRA, ...no(q, -3.3, 0, -0.2)); K.zul = m.pessoa('mama1', x - 3.0, z + 1.1, PI / 2, { nome: ZUL }); K.zul.face = false; return K;
}
const lugarM = m => { const s = m.estrada(112, 294); return { x: s.x, z: s.z, yaw: s.yaw }; };

// ---------- 1. A caminho do mercado ----------
// As duas grades vazias, uma em cima da outra, como uma só
function vazias(m) { const K = cena(m), q = K.q; if (!K.grades?.[0]?.parent) K.grades = [m.coisa(GRADE('#c8452f'), ...no(q, -1.05, 0, 3.15), { yaw: q.yaw + 0.1 }), m.coisa(GRADE('#2f7f86'), ...no(q, -1.04, 0.245, 3.16), { yaw: q.yaw + 0.02 })]; if (K.grades[1].parent !== K.grades[0]) K.grades[0].attach(K.grades[1]); return K.grades[0]; }
async function aCaminho(m) {
  const { q } = cena(m), K = cena(m), s = berma(m), v = daIrma(m), o = vazias(m), fam = m.escolheu('plano') === 'familia'; comNtu(m);
  m.junto(m.fala(NTU, 'Traz as duas grades vazias. Vazias lá, cheias cá!')); await agarra(m, o, pq(q, -0.52, 3.12), 'Pegar nas grades', 'Pega nas duas grades vazias', q.yaw - PI / 2);
  if (s.longe && m.dist(s) > 150) await m.corta(['Do lado de cá da baía', 'A chata das seis e meia'], () => m.poeJogador(s.passeio.x, s.passeio.z, s.yaw));
  await m.guarda(v, { texto: 'Pôr as grades na caixa', txt: 'Leva as grades à carrinha', r: 1.7, dentro: { lado: 0 } }); m.obj('');
  m.junto((async () => { await m.espera(() => m.p.car === v); await m.fala(NTU, 'É da minha irmã. Conduz tu, que eu só coso.'); })());
  const d = lugarM(m); m.junto((async () => { await m.espera(() => m.dist(d) < 300); mercado(m); })()); /* o Sô Adão fica em casa, longe da vista */ m.junto((async () => { await m.espera(() => m.dist(q.em(0, 0)) > 60); if (K.ad && !K.ad.gone) m.some(K.ad); })());
  await viagem(m, v, d, { txt: 'Vai até ao mercado', entra: 'Entra na carrinha', corte: ['No mercado', 'Cedo é que se escolhe'], falas: [[TU, 'E o que é que se vende melhor?'], [NTU, 'Hoje dão 34 graus. Pensa com a garganta.'], [NTU, 'Fruta aguenta pouco. Chapéu, só quem não tem.'], fam ? [TU, 'Quero começar uma casa. Serve para isso?'] : [TU, 'Quero pagar a renda sem correr.'], [NTU, fam ? 'A minha começou com uma mesa e duas grades.' : 'Quem vende sentado não corre atrás de ninguém.']] });
  mercado(m); v.ctl.hand = 1; await m.sai('Sai da carrinha');
}

// ---------- 2. As compras ----------
async function asCompras(m) {
  const C0 = cena(m), K = mercado(m), { q, L, zul } = K, { p } = m; C0.onde = lugarM(m); const v = daIrma(m); if (!C0.grades?.[0]?.parent) { const o = vazias(m); m.jaNoCarro(v, o); } v.ctl.hand = 1; v.lock = 'Agora é hora de comprar'; v.cenario = true; if (p.car) await m.sai('Sai da carrinha'); const ntu = comNtu(m);
  // As vazias primeiro
  await m.tira(v, C0.grades[0], { texto: 'Pegar nas grades', txt: 'Tira as grades vazias da carrinha', r: 1.7, alt: 1.5, dentro: { lado: 0 } }); m.obj(''); m.junto(passeia(m, zul, [q.p(-2.1, FALA_Z)], 1.1, PI / 2)); m.companheiro(ntu, false); m.junto(passeia(m, ntu, [q.p(3.2, -1.9), q.p(-0.35, -0.7)], 1.5, -PI / 2 + 0.45));
  await m.da(zul, { texto: 'Entregar as grades vazias', txt: 'Leva-as à Dona Zulmira', r: 2.2, alt: 1.7 }); m.obj(''); const vz = C0.grades[0], onde = q.v(-2.95, 0, 0.62); m.junto((async () => { m.comCoisa(zul, vz); await passeia(m, zul, [q.p(-2.7, 1.0)], 1.1); await serve(m, zul, vz, onde, PI / 2, { larg: 0.27 }); await passeia(m, zul, [q.p(-2.1, FALA_Z)], 1.1, PI / 2); })());
  L.ve([2.6, 1.75, 3.4], [-2.2, 0.85, -0.2], 48, { livre: true, ate: [2.2, 1.7, 3.0], seg: 9 }); await guiado(m, async G => { await vaiPara(m, G, q.em(-0.7, 0.35), -PI / 2, 1.3); ntu.gesto?.(POSE.conversa, 5); await m.falas([[ZUL, 'Ntumba! Trouxeste braços novos?'], [NTU, 'Novos e com vontade. Mostra o que tens.'], [ZUL, 'Manga, gasosa e boné. Três mil a grade.'], [NTU, 'Escolhe tu. Lembra-te do calor.']]); }); L.solta();
  // A escolha
  const r = await qualDeles(m, [['gasosa', 0], ['manga', -2.3], ['bone', 2.3]].map(([t, z]) => ({ a: { pos: V(...no(q, -0.95, 0, z)) }, t: t === 'gasosa' ? 'Levar gasosas' : t === 'manga' ? 'Levar mangas' : 'Levar bonés', via: t })), 'Escolhe o que vamos vender'), t = m.d.merc = r.via;
  m.junto(m.fala(NTU, t === 'gasosa' ? 'Com este calor? Voa da mesa!' : t === 'manga' ? 'Doce é. Mas é para vender hoje!' : 'Cabeças não faltam. Vamos ver.'));
  // O regateio, cara a cara
  await m.usa({ x: q.em(-1.1, FALA_Z).x, y: q.y, z: q.em(0, FALA_Z).z }, 'Falar do preço', 0, { r: 1.3, alt: 1.5, txt: 'Combina o preço com a Dona Zulmira' }); m.obj(''); zul.face = false; zul.yaw = PI / 2; L.ve([-0.9, 1.55, 3.0], [-1.6, 1.25, 1.1], 42, { livre: true, ate: [-1.1, 1.52, 2.85], seg: 12 }); await guiado(m, G => vaiPara(m, G, q.em(-1.1, FALA_Z), -PI / 2, 1.2));
  const k = await m.escolha('regateio', zul, ZUL, [`Três grades, nove mil. ${t === 'manga' ? 'Foram colhidas ontem.' : t === 'gasosa' ? 'Ainda vêm frias.' : 'Cosidos à mão.'}`], [{ t: 'Nove mil é para turista. Seis!', v: 'duro' }, { t: 'Sete e quinhentos, e volto amanhã.', v: 'bom' }, { t: 'Está bem, nove mil.', v: 'mole' }]), paguei = k === 'duro' ? 8000 : k === 'bom' ? 7500 : 9000; m.d.regateio = k === 'duro' ? -100 : k === 'bom' ? 0 : -250;
  await m.falas(k === 'duro' ? [[ZUL, 'Seis? Por seis levas as grades vazias!'], [NTU, 'Oito, Zulmira. Pela tua mãe.'], [ZUL, 'Oito. Mas é pela minha mãe.']] : k === 'bom' ? [[ZUL, 'Amanhã, amanhã… Está bem. Mas volta!'], [NTU, 'Aprendes depressa, sim senhora.']] : [[ZUL, 'Gente fina! Volta sempre.'], [NTU, 'Aiué, a minha rica carteira…']]);
  m.junto(m.fala(NTU, 'Paga tu, que tens cara séria.')); await paga(m, ntu, 2); { const o = m.coisa(MACO(1), 0, -50, 0); o.visible = false; await passaMao(m, zul, o, { dou: true }); m.tiraCoisa(o); som(m, 'o_papel', 0.4); } m.junto(m.fala(ZUL, `${fmtKz(paguei)}. Certinho!`)); L.solta();
  await carrega(m, K, v, ntu, t, -1.2);
  // De volta a casa
  v.lock = null; v.cenario = false; comNtu(m); C0.onde = null; await viagem(m, v, berma(m), { txt: 'Leva a mercadoria para casa', entra: 'Entra na carrinha', corte: ['De volta à banda', 'Devagar, que isto é o nosso pão'], falas: [[NTU, 'Devagar nos buracos. Aquilo é o nosso lucro.'], [TU, 'E licença para vender, temos?'], [NTU, 'Temos. Está na caixa dos botões.'], [TU, 'E porquê na dos botões?'], [NTU, 'Porque lá ninguém procura dinheiro.']] }); v.ctl.hand = 1; await m.sai('Sai da carrinha');
}
// As três grades para a carrinha: duas de quem joga, e a terceira vai com a Ntumba, por cima da última
async function carrega(m, K, v, ntu, t, x) {
  const { q } = K, z = MONTES.find(a => a[0] === t)[1], [o0, o1, o2] = K.S[t], cheia = (o, n = 15) => { const g = m.coisa(CHEIA(t, n), 0, -50, 0); o.geometry.dispose(); o.geometry = g.geometry; g.geometry = null; m.tiraCoisa(g); }; for (const o of [o0, o1, o2]) { cheia(o); o.jeito = { lento: 0.72, pesado: 1 }; }
  m.junto(passeia(m, ntu, [q.p(0.35, z + 1.25)], 1.3, -PI / 2));
  await agarra(m, o2, pq(q, -0.86, z), 'Pegar na grade', 'Carrega a primeira grade', -PI / 2); m.junto((async () => { await elaPega(m, ntu, o1, q.em(-1.2, z + 0.27), [q.p(-0.4, z + 0.6)], -PI / 2); await elaArruma(m, ntu, o1, v, [q.p(3.5, -1.6), q.p(6.4, -3.2)], -0.34, 0.245, () => o2.parent === v.mesh); await passeia(m, ntu, [(({ x, z }) => [x, z])(atras(v, -2.1, 1))], 1.2); })());
  await m.guarda(v, { texto: 'Arrumar a grade', txt: 'Leva a grade à carrinha', r: 1.7, dentro: { lado: -0.34 } }); m.obj('');
  await agarra(m, o0, pq(q, -1.2, z - 0.27), 'Pegar na grade', 'Falta esta. A outra leva-a a Mana Ntumba', -PI / 2);
  await m.guarda(v, { texto: 'Arrumar a grade', txt: 'Leva a grade à carrinha', r: 1.7, dentro: { lado: 0.34 } }); m.obj('Espera pela Mana Ntumba'); let s = 0; await m.espera(dt => (s += dt || 0) > 24 || o1.parent === v.mesh); if (o1.parent !== v.mesh) { m.jaNoCarro(v, o1); const b = v.S.bed; o1.position.set(-0.34, b[2] + 0.265, b[0] + 0.5); o1.rotation.set(0, 0, 0); } m.obj(''); cena(m).cheias = [o0, o2, o1];
}
// A carga já na caixa, para quem começa daqui
function naCaixa(m, v) { const K = cena(m), t = merc(m), b = v.S.bed; if (K.cheias) return K.cheias; return K.cheias = [[0.34, 0], [-0.34, 0], [-0.34, 0.245]].map(([x, y]) => { const o = m.coisa(CHEIA(t), 0, 0, 0); o.jeito = { lento: 0.72, pesado: 1 }; m.jaNoCarro(v, o); o.position.set(x, b[2] + 0.02 + y, b[0] + 0.5); o.rotation.set(0, 0, 0); return o; }); }

// ---------- 3. A banca ----------
const MX = 1.75, MZ = 3.62, GX = 2.13, PILHA = [[0.62, 2.9], [0.62, 2.34]], FILAS = { gasosa: [3.74, 3.62, 3.5], manga: [3.76, 3.63, 3.5], bone: [3.78, 3.6, 3.43] }, FX = 1.42;
// O que fica na mesa: a grade a esvaziar-se, as unidades à vista e o letreiro. n: quantas já se arrumaram em filas de três
function banca(m, i = 0) {
  const K = cena(m); if (K.b) return K.b; const { q } = K, t = merc(m), b = K.b = { t, un: [] }; if (i > 2) { const a = pq(q, MX, MZ); b.mesa = new Mesa(m, a.x, q.y, a.z, q.yaw); b.mesa.poe(1); pano(m, b); b.g = m.coisa(CHEIA(t, 6), ...no(q, GX, ALTURA + 0.006, MZ), { yaw: q.yaw }); unidades(m, b); placa(m, b); for (const [k, [x, z]] of PILHA.entries()) if (!k) m.coisa(CHEIA(t), ...no(q, x, 0, z), { yaw: q.yaw + PI / 2 }); } return b;
}
const pano = (m, b) => b.pano = m.coisa(TOALHA, ...no(cena(m).q, MX, ALTURA + 0.001, MZ - TZ - 0.004), { yaw: cena(m).q.yaw });
function unidades(m, b) { const { q } = cena(m), t = b.t; for (const o of b.filas || []) m.tiraCoisa(o); b.filas = null; for (let f = 0; f < 3; f++) for (let k = 0; k < 3; k++) { const o = m.coisa(UM(t, f + k), ...no(q, FX + (k - 1) * PASSO[t], ALTURA + 0.006, FILAS[t][f]), { yaw: q.yaw }); o.casa = o.position.clone(); b.un.push(o); } }
const PRECOS = ['barato', 'justo', 'caro'], preco = m => MERC[merc(m)].P[max(0, PRECOS.indexOf(m.d.preco ?? 'justo'))], LUGAR_PLACA = [GX, ALTURA + 0.25, MZ + 0.05];
function placa(m, b) { const { q } = cena(m), l = b.placa = letreiro(m, MERC[b.t].nome, preco(m)); l.position.set(...no(q, ...LUGAR_PLACA)); l.rotation.y = q.yaw; return l; }
// Um gesto feito sem sair do sítio
const gesto = async (m, G, o) => { G.apos = (b, dt) => o.passo(b, dt); await m.espera(() => o.feito); G.apos = null; };
async function aBanca(m) {
  const K = cena(m), { q, L } = K, { p } = m, v = daIrma(m), t = merc(m), G0 = naCaixa(m, v), ntu = comNtu(m), b = banca(m), M = MERC[t]; v.ctl.hand = 1; v.lock = 'Agora é hora de vender'; v.cenario = true; if (p.car) await m.sai('Sai da carrinha'); const longe = berma(m).longe;
  // As grades para dentro. Quem mora na ilha atravessa com elas
  if (longe) await m.corta(['Do outro lado', 'A chata leva tudo, até às grades'], () => { const a = q.em(3.4, 6.6); m.poeJogador(a.x, a.z, q.yaw + PI); ponho(m, ntu, q.em(4.6, 6.2), q.yaw + PI); for (const [i, o] of G0.entries()) { o.removeFromParent(); m.g.scene.add(o); const [x, z] = q.p(i ? 2.9 : 2.2, 5.6); o.position.set(x, m.chao(x, z) + (i === 2 ? 0.245 : 0), z); o.rotation.set(0, q.yaw, 0); } }); m.companheiro(ntu, false);
  const pega = (o, lado, txt) => longe ? agarra(m, o, (([x, z]) => ({ x, y: m.chao(x, z), z }))(q.p(lado > 0 ? 2.2 : 2.9, 6.15)), 'Pegar na grade', txt, q.yaw + PI) : m.tira(v, o, { texto: 'Pegar na grade', txt, r: 1.7, alt: 1.5, dentro: { lado } });
  await pega(G0[0], 0.34, longe ? 'Pega numa grade' : 'Tira uma grade da carrinha'); m.obj(''); m.junto(m.fala(NTU, 'Ao pé do portão. Aí é que passa gente!'));
  const dela = (async () => { const a = longe ? q.em(2.9, 6.15) : atras(v, -0.34); await elaPega(m, ntu, G0[2], a, longe ? [] : [(({ x, z }) => [x, z])(atras(v, -1.6, 1.2))], longe ? q.yaw + PI : atan2(v.fwd.x, v.fwd.z)); ntu.chao = undefined; await m.espera(() => G0[0].pousada); await passeia(m, ntu, [q.p(2.0, 5.3), q.p(1.75, 3.2), q.p(1.25, 2.62)], 1.35, q.yaw - PI / 2); await serve(m, ntu, G0[2], q.v(PILHA[0][0], 0.245, PILHA[0][1]), q.yaw + PI / 2, { larg: 0.27 }); await passeia(m, ntu, [q.p(1.7, 1.7), q.p(0.55, 1.05)], 1.3, q.yaw); ntu.face = true; })(); m.junto(dela);
  const poe = (k, o) => pousa(m, q.v(PILHA[k][0], 0, PILHA[k][1]), pq(q, PILHA[k][0] + 0.53, PILHA[k][1]), 'Pousar a grade', 'Leva-a para dentro do quintal', { yaw: q.yaw + PI / 2, rumo: q.yaw - PI / 2, r: 0.95 });
  await poe(0, G0[0]); G0[0].pousada = 1; await pega(G0[1], -0.34, longe ? 'Falta uma grade' : 'Falta uma grade na carrinha'); m.obj(''); await poe(1, G0[1]); m.obj('');
  // A mesa
  const f = m.coisa(FECHADA, ...no(q, 1.65, 0, -0.72), { yaw: q.yaw + PI }); m.junto(m.fala(NTU, 'A mesa está encostada à parede. Abre-a ao portão.')); await agarra(m, f, pq(q, 1.65, -0.12), 'Pegar na mesa', 'Vai buscar a mesa, encostada à parede', q.yaw + PI);
  const a = pq(q, MX, 3.0); await pousa(m, q.v(MX, 0, MZ), a, 'Pousar a mesa', 'Leva a mesa para o portão', { yaw: q.yaw, rumo: q.yaw, r: 0.9 }); m.tiraCoisa(f); const me = pq(q, MX, MZ); b.mesa = new Mesa(m, me.x, q.y, me.z, q.yaw);
  L.ve([-0.5, 1.6, 2.15], [1.7, 0.72, 3.55], 48, { livre: true, ate: [-0.25, 1.52, 2.3], seg: 14 }); await guiado(m, async G => { await vaiPara(m, G, a, q.yaw, 1.2); G.cola(a.x, a.z, q.yaw, 0); G.yaw = q.yaw; await pede(m, 'mesa', 'Abrir a mesa', { quando: () => { m.obj('Abre a mesa'); return true; } }); m.obj(''); await gesto(m, G, new AbreMesa(b.mesa, { som: i => som(m, i === 2 ? 'chao' : 'chapa', 0.3, b.mesa.o) })); }); L.solta();
  // O pano
  const tr = m.coisa(TROUXA, ntu.pos.x, q.y + 1, ntu.pos.z); m.comCoisa(ntu, tr); m.junto(m.fala(NTU, 'Banca sem pano é banca sem dono.')); await m.recebe(ntu, tr, { texto: 'Receber o pano', txt: 'Recebe o pano da Mana Ntumba', r: 2.3, alt: 1.7 }); m.obj('');
  await m.usa(a, 'Estender o pano', 0, { r: 1.0, txt: 'Estende o pano na mesa' }); m.obj(''); { const o = dosBracos(m); m.tiraCoisa(o); } L.ve([-0.35, 1.62, 2.3], [1.75, 0.92, 3.6], 48, { livre: true, ate: [-0.1, 1.55, 2.45], seg: 10 });
  await guiado(m, async G => { await vaiPara(m, G, a, q.yaw, 1); G.cola(a.x, a.z, q.yaw, 0); G.yaw = q.yaw; const o = pano(m, b); await gesto(m, G, new Estende(o, { comp: COMP, som: () => som(m, 'pano', 0.25) })); }); L.solta();
  // Uma grade em cima, e a mercadoria à vista
  await agarra(m, G0[1], pq(q, PILHA[1][0] + 0.53, PILHA[1][1]), 'Pegar na grade', 'Pega numa grade para pôr em cima da mesa', q.yaw - PI / 2); b.g = await pousa(m, q.v(GX, ALTURA + 0.006, MZ), pq(q, GX, 3.0), 'Pôr na mesa', 'Põe a grade em cima da mesa', { yaw: q.yaw, rumo: q.yaw, r: 0.85 }); som(m, 'chao', 0.25, b.g); b.filas = [];
  L.ve([0.1, 1.64, 2.35], [1.72, 1.08, 3.56], 48, { livre: true, ate: [0.4, 1.58, 2.25], seg: 18 });
  await guiado(m, async G => {
    const c = pq(q, 1.8, 3.06); await vaiPara(m, G, c, q.yaw, 1); G.cola(c.x, c.z, q.yaw, 0); G.yaw = q.yaw;
    for (let i = 0; i < 3; i++) {
      await pede(m, 'fila', `Arrumar ${t === 'gasosa' ? 'três gasosas' : t === 'manga' ? 'três mangas' : 'três bonés'}`, { quando: () => { m.obj(`Arruma a mercadoria: ${i} de 3 filas`); return true; } }); m.obj(''); const o = m.coisa(TRES(t, i), ...no(q, GX - 0.06, ALTURA + 0.12, MZ), { yaw: q.yaw }); const g = m.coisa(CHEIA(t, 15 - 3 * (i + 1)), ...b.g.position.toArray(), { yaw: q.yaw }); m.tiraCoisa(b.g); b.g = g; b.filas.push(o);
      await gesto(m, G, new Duas(o, q.v(FX, ALTURA + 0.006, FILAS[t][i]), { seg: 1.45, larg: PASSO[t] * 1.3, topo: M.pe, alto: 0.16, dobra: 0.2, aoLargar: () => som(m, t === 'gasosa' ? 'o_toque' : 'o_pano', 0.3) })); if (!i) m.junto(m.fala(NTU, 'Direitinho. Os olhos compram primeiro.'));
    }
    unidades(m, b); m.d.preco = await m.escolha('preco', ntu, NTU, [`E a quanto é que sai cada ${t === 'gasosa' ? 'gasosa' : t === 'manga' ? 'manga' : 'boné'}?`], PRECOS.map((v, i) => ({ t: `${M.P[i]} Kz. ${['Barato, e acaba cedo.', 'Nem oferecido, nem roubado.', 'Hoje está calor, paga-se o calor.'][i]}`, v })));
    m.junto(m.fala(NTU, { barato: 'Barato chama gente. Também chama cansaço.', justo: 'Preço de vizinho. Gosto!', caro: 'Ui! Então sorri muito, sorri.' }[m.d.preco])); const l = placa(m, b), at = l.position.clone(), r = p.b.root, y = r.rotation.y; l.position.set(r.position.x + sin(y) * 0.3, q.y + 1.0, r.position.z + cos(y) * 0.3); l.rotation.x = -0.5;
    await pede(m, 'placa', 'Pôr o letreiro', { quando: () => { m.obj('Põe o preço à vista de quem passa'); return true; } }); m.obj(''); await gesto(m, G, new Duas(l, at, { seg: 1.6, yaw: q.yaw, larg: 0.17, topo: 0.1, alto: 0.1, dobra: 0.22, aoLargar: () => som(m, 'chao', 0.15, l) })); await m.dorme(0.4);
  }); L.solta();
}

// ---------- 4. A freguesia ----------
const CHEGA = [1.8, 4.22], EU = [1.8, 3.08];
// Vem da direita, compra e vai-se embora com o que levou
async function vem(m, look, nome, x0 = 9.5, v = 1.35) { const { q } = cena(m), [x, z] = q.p(x0, 5.6), e = m.pessoa(look, x, z, q.yaw - PI / 2, { nome, face: false }); await passeia(m, e, [q.p(5, 4.95), q.p(...CHEGA)], v, q.yaw + PI); return e; }
const vaiSe = (m, e, x1 = 9.5) => { const { q } = cena(m); m.junto(passeia(m, e, [q.p(3.6, 5.1), q.p(x1, 5.9)], 1.35).then(() => m.some(e))); };
async function aFreguesia(m) {
  const K = cena(m), { q, L } = K, { p, g } = m, b = banca(m, 3), t = b.t, M = MERC[t], P = preco(m), ntu = comNtu(m); m.companheiro(ntu, false); const jeito = { pe: M.pe, raio: M.raio }; { const a = q.em(2.62, 2.86); ponho(m, ntu, a, q.yaw); ntu.pos.y = q.y; } ntu.face = false; sossego(m, q.em(1.8, 5.2), 4.5); let nv = 0; const maos = []; m.noFim(() => maos.forEach(f => f()));
  const camA = () => L.ve([0.0, 1.6, 6.2], [2.1, 1.05, 3.7], 44, { livre: true, ate: [0.25, 1.58, 6.0], seg: 14 }), /* de lado, para se ver a cara de quem vende, a de quem compra e as mãos por cima da mesa */ camB = () => L.ve([0.66, 1.52, 5.5], [1.78, 1.2, 3.78], 44, { livre: true, ate: [0.8, 1.5, 5.35], seg: 20 }), obj = i => m.obj(`Atende a freguesia: ${i} de 4`);
  await guiado(m, async G => {
    const c = pq(q, ...EU); await vaiPara(m, G, c, q.yaw, 1.3); G.cola(c.x, c.z, q.yaw, 0); G.yaw = q.yaw; const passa = async T => { await m.espera(dt => T.passo(dt || 0)); T.solta(); };
    // Da mesa para a mão de quem compra, e o dinheiro para o bolso
    const entrega = async (e, n = 1) => { for (let i = 0; i < n; i++) { const o = b.un[nv++ % 9]; if (!o) return; o.visible = true; o.fora = true; await passa(new Troca(m, G, null, e, o, { origem: true, ...jeito })); G.yaw = q.yaw; const f = naMao(m, e, o, jeito); e.segura = f; e.nalgo = o; maos.push(f); } }, muda = e => { const n = (e.leva ||= []).length; larga2(e); const f = outraMao(m, e, e.nalgo, { ...jeito, ao: !n ? [0, 0] : t === 'bone' ? [0, 0.03] : [0.08, 0] }); e.leva.push([e.nalgo, f]); maos.push(f); }, recebe = async (e, i = 0) => { const o = m.coisa(NOTA(i), 0, -50, 0); await passa(new Troca(m, G, e, null, o, { onde: 'bolso' })); m.tiraCoisa(o); G.yaw = q.yaw; som(m, 'o_pano', 0.2); }, troco = async e => { const o = m.coisa(NOTA(2), 0, -50, 0); await passa(new Troca(m, G, null, e, o, { onde: 'bolso' })); m.tiraCoisa(o); G.yaw = q.yaw; };
    // 1. Quem paga certo
    camA(); obj(0); { const ja = vem(m, 'avo2', MAK, 7); await m.falas([[NTU, 'Peito para a frente. Olha o primeiro!']]); const e = await ja; camB(); await m.falas([[MAK, `Bom dia, vizinhança! ${M.uma} para este velho.`], [TU, `Bom dia, Kota! São ${P}.`]]); await pede(m, 'da', `Entregar ${M.um}`); await entrega(e); await pede(m, 'cobra', 'Receber o kumbu'); muda(e); await recebe(e); await m.fala(MAK, 'Conta certa, amizade longa.'); leva(m, e); vaiSe(m, e, 7.5); }
    // 2. Quem paga com uma nota grande
    obj(1); camA(); { const e = await vem(m, 'jov9', TAV, 8); camB(); const certo = 1000 - P; await m.falas([[TAV, `${M.uma}, chefia! Só tenho uma de mil.`]]); await pede(m, 'da', `Entregar ${M.um}`); await entrega(e); muda(e); await recebe(e, 1); const X = [certo, certo + 100, max(50, certo - 50)], ord = [[1, 0, 2], [0, 2, 1], [2, 1, 0]][P / 50 % 3 | 0]; const r = await m.conversa(null, TU, [`Mil, menos ${P}. O troco é…`], ord.map(i => ({ t: `${X[i]} Kz`, v: i }))); m.d.trocoMal = r ? 1 : 0; await troco(e); await m.falas(r === 0 ? [[TAV, 'Certinho! Até amanhã.']] : r === 1 ? [[NTU, 'Xé! Deste cem a mais!'], [TAV, 'Obrigado, obrigado… Já cá não estou.']] : [[TAV, 'Falta aqui uma nota de cinquenta, wi.'], [NTU, 'Toma lá, e desculpa. É a primeira banca.']]); if (!r) m.g.audio.ui?.(1); leva(m, e); vaiSe(m, e, 8.5); }
    // O dia corre
    await pede(m, 'dia', 'Vender até à tarde', { quando: () => { m.obj('Continua: o sol ainda vai alto'); return true; } }); m.obj(''); await correODia(m, K, b, G, ntu);
    // 3. Quem regateia
    obj(2); camA(); { const e = await vem(m, 'mama2', FEL, 8.5); camB(); const meio = round(P / 2 / 50) * 50; await m.falas([[FEL, `${P}? Aka! No mercado é metade!`]]); const r = await m.escolha('freguesa', e, FEL, ['Faz-me um jeitinho, vá.'], [{ t: 'O preço é o que está no letreiro.', v: 'firme' }, { t: 'Leve duas, e a segunda sai mais barata.', v: 'duas' }, { t: `Pronto, leve por ${meio}.`, v: 'cede' }]); await m.falas(r === 'firme' ? [[FEL, 'Hum. Teimosia também se vende?'], [FEL, 'Dá cá uma, que a sede é maior.']] : r === 'duas' ? [[FEL, 'Duas? Olha que esperteza!'], [FEL, 'Está bem. Uma é para a minha irmã.']] : [[FEL, 'Assim sim! Vou dizer às vizinhas todas.'], [NTU, 'Ai não diga, não diga…']]); await pede(m, 'da', r === 'duas' ? 'Entregar as duas' : `Entregar ${M.um}`); await entrega(e); if (r === 'duas') { muda(e); await m.dorme(0.5); await entrega(e); } muda(e); await recebe(e, 2); leva(m, e); vaiSe(m, e, 8.5); }
    // 4. O fiscal
    obj(3); camA(); { const ja = vem(m, FISCAL, FIS, 8.5); await m.dorme(1.2); await m.fala(NTU, 'Ai. Fiscal. Fala tu, que eu rio-me.'); const e = await ja; camB(); const r = await m.escolha('fiscal', e, FIS, ['Boa tarde. Licença de venda, por favor.'], [{ t: 'Boa tarde! Está aqui, e em dia.', v: 'licenca' }, { t: 'Uma gasosa para o chefe?', v: 'gasosa' }, { t: 'Venda? Isto é decoração.', v: 'decoracao' }]); if (r === 'gasosa') { await m.falas([[FIS, 'Da garrafa ou da outra?'], [FIS, 'De nenhuma. Isso fica escrito, e paga-se.']]); m.fama({ r: -1 }); } else if (r === 'decoracao') await m.falas([[FIS, 'Decoração com preço? Nunca vi.'], [NTU, 'É arte moderna, senhor fiscal.'], [FIS, 'A multa também é. Cem kwanzas.']]); m.junto(m.fala(NTU, 'Está aqui! Estava na caixa dos botões.')); const o = m.coisa(LICENCA, 0, -50, 0), e0 = G.yaw; G.yaw = atan2(ntu.pos.x - c.x, ntu.pos.z - c.z); await passa(new Troca(m, G, ntu, null, o)); G.yaw = e0; ntu.yaw = q.yaw; await pede(m, 'licenca', 'Mostrar a licença'); m.obj(''); await passa(new Troca(m, G, null, e, o, { donde: 'peito' })); const f = naMao(m, e, o, { k: { l: -0.1, f: 0.3, h: 1.14 }, tomba: 0.5 }); maos.push(f); await m.dorme(0.9); await m.falas(r === 'licenca' ? [[FIS, 'Carimbo, data, assinatura… Tudo certo.'], [FIS, 'Quem dera que fossem todos assim.']] : [[FIS, 'Afinal têm licença! Porquê o teatro?'], [TU, 'Nervos, chefe. É o primeiro dia.']]); f(); o.rotation.x = 0; await passa(new Troca(m, G, e, null, o, { donde: 'peito' })); m.tiraCoisa(o); G.yaw = q.yaw; if (r === 'licenca') { await m.falas([[FIS, `E agora, ${M.um}. Essa pago eu.`]]); await entrega(e); muda(e); await recebe(e); leva(m, e); } vaiSe(m, e, 9); }
  }); m.obj(''); L.solta();
}
const larga2 = e => { const f = e.segura; e.segura = null; f?.(); };
// Vai-se embora com o que comprou. Longe da vista, a coisa volta ao sítio dela na mesa, escondida
function leva(m, e) { m.junto(m.espera(() => e.gone || hypot(e.pos.x - m.p.pos.x, e.pos.z - m.p.pos.z) > 7).then(() => { for (const [o, f] of e.leva || []) { f(); o.fora = o.visible = false; if (o.casa) { o.position.copy(o.casa); o.rotation.set(0, cena(m).q.yaw, 0); } } })); }
// O sol anda, a mesa esvazia-se e enche-se outra vez, e quem passa pára
async function correODia(m, K, b, G, ntu) {
  const { q, L } = K, { g } = m, h0 = g.sky.hour, h1 = 15.3; m.n.cine = true; L.ve([-0.5, 2.0, 6.45], [1.9, 0.95, 3.5], 46, { ate: [0.1, 1.85, 6.2], seg: 14, cine: true, dura: 1.2, livre: true }); m.junto(m.falas([[NTU, `${MERC[b.t].nome[0]}${MERC[b.t].nome.slice(1).toLowerCase()} fresquinha da casa! Quem quer?`.replace('Boné fresquinha', 'Boné fresquinho')], [NTU, 'Vizinha, leve para os netos!'], [TU, 'Já só faltam duas filas.']]));
  const X = []; m.junto((async () => { for (const [i, k] of ['mama4', 'jov7', 'elego1'].entries()) { const [x, z] = q.p(8 + i, 5.5), e = m.pessoa(k, x, z, q.yaw - PI / 2, { face: false }); X.push(e); m.junto((async () => { await passeia(m, e, [q.p(4.6, 5), q.p(...CHEGA)], 1.9, q.yaw + PI); e.gesto?.(POSE.conversa, 1.4); await m.dorme(1.3); await passeia(m, e, [q.p(0.2, 5.3), q.p(-7.5, 5.8)], 1.8); m.some(e); })()); await m.dorme(3.7); } })());
  let h = h0, s = 0; const T = 13; await m.espera(dt => { dt = dt || 0; s += dt; const k = min(1, s / T), alvo = lerp(h0, h1, smooth(0, 1, k)); if (alvo > h) { g.sky.avanca(alvo - h); h = alvo; g.sky.envT += dt * 3; } const n = k > 0.56 ? 9 - floor((k - 0.56) * 10) : 7 - floor(k * 12); for (let i = 0; i < 9; i++) if (!b.un[i].fora) b.un[i].visible = i >= 9 - clamp(n, 1, 9); return k >= 1; });
  for (const o of b.un) if (!o.fora) o.visible = true; m.n.cine = false; L.solta(); for (const e of X) if (!e.gone && hypot(e.pos.x - q.em(...CHEGA).x, e.pos.z - q.em(...CHEGA).z) < 1.2) m.some(e); ntu.yaw = q.yaw;
}

// ---------- 5. As contas ----------
async function asContas(m) {
  const K = cena(m), { q, L } = K, { p } = m, b = banca(m, 4), M = MERC[b.t], ntu = comNtu(m); m.companheiro(ntu, false); const e = m.mod.esc; for (const [i, o] of b.un.entries()) o.visible = i > 6;
  { const a = q.em(2.62, 2.86); if (hypot(ntu.pos.x - a.x, ntu.pos.z - a.z) > 1.5) { ponho(m, ntu, a, q.yaw); ntu.pos.y = q.y; } } m.junto(m.fala(NTU, 'Vendeu-se quase tudo! Anda, que se conta.'));
  const c = pq(q, 1.72, 2.55); m.junto(passeia(m, ntu, [q.p(2.7, 2.2)], 1.2, q.yaw - PI / 2)); await m.usa(c, 'Fazer as contas', 0, { r: 1.3, txt: 'Faz as contas com a Mana Ntumba' }); m.obj('');
  const j0 = M.base + (m.d.regateio || 0) + ({ barato: -250, justo: 0, caro: -150 }[m.d.preco] ?? 0) - (m.d.trocoMal ? 50 : 0) + ({ firme: 0, duas: 100, cede: -100 }[e.freguesa] ?? 0) + ({ licenca: 0, decoracao: -100, gasosa: -150 }[e.fiscal] ?? 0);
  L.ve([2.05, 1.5, -0.1], [2.22, 1.14, 2.5], 44, { livre: true, ate: [1.8, 1.47, 0.1], seg: 16 }); let r = 'metade'; const w = pq(q, 1.72, 2.2); await guiado(m, G => vaiPara(m, G, w, q.yaw + PI / 2, 1.2)); ntu.face = false; ntu.yaw = q.yaw - PI / 2; await m.falas([[NTU, `Tirando a mercadoria, sobram ${fmtKz(j0 * 2)}.`], [NTU, 'Mesa minha, costas tuas. Como é que fica?']]);
  r = await m.escolha('partilha', ntu, NTU, ['Diz tu. Eu quero ver quem és.'], [{ t: 'Metade para cada, como combinado.', v: 'metade' }, { t: 'A mercadoria era tua. Fica com mais 300.', v: 'dela' }, { t: 'Eu é que carreguei. Quero mais 300.', v: 'minha' }]);
  await m.falas(r === 'metade' ? [[NTU, 'Contas direitas, vizinhança para sempre.']] : r === 'dela' ? [[NTU, 'Ai, que me fazes chorar na banca.'], [NTU, 'Aqui tens sempre mesa posta.']] : [[NTU, 'Carregaste, sim. E eu cosi a toalha.'], [NTU, 'Toma lá. Mas olha que eu não esqueço.']]); m.fama({ r: r === 'dela' ? 3 : r === 'minha' ? -2 : 1 });
  await paga(m, ntu, 2); m.d.jorna = clamp(round((j0 + (r === 'minha' ? 300 : r === 'dela' ? -300 : 0)) / 50) * 50, 500, 3000); m.junto(m.fala(NTU, 'Agora arruma isso, antes que voe.')); await m.dorme(0.8); L.solta();
  // Arruma-se tudo, e o Sô Adão volta do trabalho dele
  await m.corta(['Fim da tarde', 'Dobra-se o pano e fecha-se a mesa'], () => { limpa(m); const v = K.v; if (v && !v.removed) { v.lock = null; v.cenario = false; } const a = q.em(2, 5.2); m.poeJogador(a.x, a.z, q.yaw + PI); ponho(m, ntu, q.em(-3.5, 0.3), q.yaw); ntu.pos.y = q.y; ntu.face = true; if (K.ad && !K.ad.gone) m.some(K.ad); K.ad = adao(m, q); K.ad.chao = undefined; ponho(m, K.ad, q.em(5, 5.5), q.yaw + PI); });
}
function limpa(m) { const K = cena(m), b = K.b; for (const o of [b?.mesa?.o, b?.pano, b?.g, b?.placa, ...(b?.un || []), ...(K.cheias || [])]) if (o?.parent) m.tiraCoisa(o); for (const o of [...m.malhas]) if (o.tipo && o.parent === m.g.scene && /CHEIA|GRADE/.test(o.tipo.name || '')) m.tiraCoisa(o); K.b = null; }

// Recomeçar numa parte
const emCasa = (i, h, x, z, yaw) => async m => { m.hora(h); const q = cena(m).q, a = q.em(x, z), v = daIrma(m); m.poeJogador(a.x, a.z, q.yaw + yaw); const e = comNtu(m), c = q.em(x + 1, z + 0.4); ponho(m, e, c, q.yaw); semAdao(m); if (i === 3) naCaixa(m, v); else { banca(m, i - 1); v.lock = 'Agora é hora de vender'; v.cenario = true; } await m.dorme(0.3); };
export const passos = [
  { nome: 'A caminho do mercado', prepara: m => { const q = cena(m).q, a = q.em(0.2, 2.2); m.hora(7.2); m.poeJogador(a.x, a.z, q.yaw); vazias(m); }, faz: aCaminho },
  { nome: 'As compras', prepara: async m => { m.hora(8); const d = cena(m).onde = lugarM(m), K = mercado(m), v = daIrma(m), a = K.q.em(5.6, -2.2); vazias(m); m.jaNoCarro(v, cena(m).grades[0]); m.poeJogador(a.x, a.z, PI / 2); estaciona(m, v, d); ponho(m, comNtu(m), K.q.em(4.6, -1.4)); semAdao(m); await m.dorme(0.3); }, faz: asCompras },
  { nome: 'A banca', prepara: m => { const s = berma(m); return emCasa(3, 9.6, 0, 0, 0)(m).then(() => { m.poeJogador(s.passeio.x, s.passeio.z, s.yaw); ponho(m, cena(m).ntu, { x: s.passeio.x + sin(s.yaw) * 1.2, z: s.passeio.z + cos(s.yaw) * 1.2 }); }); }, faz: aBanca },
  { nome: 'A freguesia', prepara: emCasa(4, 11, 1.8, 2.4, 0), faz: aFreguesia },
  { nome: 'As contas', prepara: emCasa(5, 16.2, 1.7, 1.9, 0), faz: asContas },
];
export { MONTE, SITIO, SOLTAS, SOMBRA, ZUL, lugarM };
