// «A casa e o casamento», o que a família pediu: à noite, à mesa de casa, escreve-se a carta e enche-se o envelope; de manhã tira-se o carro da garagem,
// escolhe-se o pano e a grade no mercado, arruma-se tudo na mala e vai-se ter com a família. A visita está em m4_pedido.js. Toda a gente é adulta.
import * as THREE from 'three';
import { LATA, MACO } from '../cap1/m4_pecas.js';
import { Muda, Planos, V, guiado, pede, sentaPessoa, sossego, traz, vaiPara } from '../cap1/cenas.js';
import * as T from '../familia/falas.js';
import { pedeGeo } from '../carbody.js';
import { POSE } from '../gente/poses.js';
import { beira, passeia } from '../missoes/luz_ajuda.js';
import { diz } from '../trilhos/comum.js';
import { hash2 } from '../util.js';
import { agarra, casas, cena, passaMao, som } from './m1_comum.js';
import { TU, estaciona, parado, qualDeles, viagem } from './m2_comum.js';
import { MONTE, SITIO, SOMBRA, ZUL, lugarM } from './m2_banca.js';
import { CHEIA, NOTA } from './m2_mercado.js';
import { amor, dela, ela, falas, nome, tx } from './m3_gente.js';
import { kota } from './m3_quintal.js';
import { veste } from './m3_mesa.js';
import { ALTO_M, BANCA_PANO, BASE, CAD_M, CANETA, Dobra, ENV_ABA, ENV_B, Escreve, FOLHA_B, FOLHA_H, FOLHA_T, LINHA_T, MD, MESA_P, MONTE_PANO, MW, Mete, PANO, PANOS, SELO, TOALHA_M, Toca, VARAL_PANO } from './m4_pecas.js';
import { ALTO, chega, comQuem, doisA, garante, gestoDe, lugar, naCasa, parEm, porta } from './m4_comum.js';
import { MESA_EM, duro } from './m4_lar.js';
import { chaoDe, entram, limpa, rumo } from './m4_mudanca.js';
const { PI, sin, cos, atan2, abs, hypot, max, min } = Math, LESTE = PI / 2, OESTE = -PI / 2, GUI = 'Tia Guilhermina', BAIXO = V(0, -1, 0);

// ---------- A mesa de casa ----------
// Medidas da mesa: u ao comprido, w para o outro lado, a partir do meio. pu: ponto do chão; vu: ponto no ar; pq: para quem anda
export function eixo(q, c, yaw) { const U = [cos(yaw), -sin(yaw)], W = [sin(yaw), cos(yaw)], X = (u, w) => [c[0] + U[0] * u + W[0] * w, c[1] + U[1] * u + W[1] * w]; return { yaw, pu: (u, w) => ({ ...q.em(...X(u, w)), y: q.y }), vu: (u, y, w) => { const [x, z] = X(u, w); return q.v(x, y, z); }, pq: (u, w) => q.p(...X(u, w)) }; }
export const TOPO = ALTO_M + 0.0075, CAD = 0.45, CAB = [0.324, 0.58];
// A mesa que se montou, com a toalha e as quatro cadeiras, e um corpo duro para ninguém a atravessar
export function mesaPosta(m, q, c, yaw, toalha = TOALHA_M) {
  const E = eixo(q, c, yaw), a = E.pu(0, 0), L = [m.coisa(MESA_P, a.x, ALTO, a.z, { yaw }), m.coisa(toalha, a.x, ALTO + ALTO_M, a.z, { yaw })], D = duro(m, V(a.x, ALTO, a.z), yaw, MW, ALTO_M, MD); for (const s of [-1, 1]) for (const l of [-1, 1]) { const b = E.pu(s * CAB[0], l * CAB[1]); L.push(m.coisa(CAD_M, b.x, ALTO, b.z, { yaw: l < 0 ? yaw : yaw + PI })); }
  E.tira = () => { for (const o of L) m.tiraCoisa(o); D.tira(); }; return E;
}
// Uma coisa pousada na mesa. x: para onde fica virada
export const naMesa = (m, E, f, u, w, { y = TOPO, yaw = E.yaw } = {}) => { const a = E.vu(u, y, w); return m.coisa(f, a.x, a.y, a.z, { yaw }); };
// Quem joga, sentado, faz um gesto até ao fim
export async function faco(m, o, seg = 24) { const K = cena(m); let t = 0; K.mao = (b, dt) => o.passo(b, dt); await m.espera(dt => o.feito || (t += dt || 0) > seg); K.mao = null; return o; }
// Senta quem joga à mesa, com o botão ou logo (ja)
export async function sentoMe(m, E, u, { texto = 'Sentar', txt = 'Senta-te à mesa' } = {}) {
  const K = cena(m), s = E.pu(u, -CAB[1]), x = u > 0 ? 1 : -1, pe = E.pu(u + x * 0.54, -CAB[1] - 0.04); await m.usa(pe, texto, 0, { r: 1.3, txt }); m.obj(''); K.sentada = await K.S.senta({ x: s.x, z: s.z, y: ALTO, h: CAD, yaw: E.yaw, px: pe.x, pz: pe.z }, (b, dt) => K.mao?.(b, dt));
}
export const levantoMe = async m => { const K = cena(m); K.mao = null; if (K.sentada) { await K.S.levanta(); K.sentada = false; } };
// O gosto da mãe: cada família tem o seu, e é sempre o mesmo
export const gosto = m => (m.d.gosto ||= ['sol', 'mar', 'samakaka'][Math.floor(hash2([...String(m.d.par)].reduce((a, c) => a + c.charCodeAt(0), 0), 7) * 3) % 3]);
const PISTA_PANO = { sol: 'A minha mãe só veste cores quentes.', mar: 'A minha mãe sonha com o mar todos os dias.', samakaka: 'Para a minha mãe, pano bom é samakaka.' };

// ---------- 8. A carta e o envelope ----------
async function aCarta(m) {
  const K = cena(m), { g, n } = m, id = await garante(m), M = MESA_EM[id], fam = n.m.familia; await comQuem(m); if (m.d.junto) return; let E, H, e;
  await m.corta(['Nessa noite', 'À mesa, com a lista da família'], async () => {
    limpa(m); m.hora(19.6); const [cx, cz] = M.c, Y = eixo({ em: (x, z) => ({ x, z }), v: V, p: (x, z) => [x, z], y: 0 }, M.c, M.yaw), a = Y.pu(-0.5, -1.6); H = await naCasa(m, id, { x: a.x, z: a.z, yaw: atan2(cx - a.x, cz - a.z) }); E = K.mp = mesaPosta(m, H.q, M.c, M.yaw); const b = E.pu(0.86, 0.62), s = H.q.local(b.x, b.z); e = parEm(m, H, s[0], s[1], M.yaw + PI); await sentaPessoa(m, e, E.pu(CAB[0], CAB[1]), M.yaw + PI, CAD, 0.2, POSE.senta); e.gesto(POSE.le, 1e9, 'panfleto');
  });
  const { L } = H, ve = (de, a, fov, o = {}) => L.ve(x => x.copy(E.vu(...de)), x => x.copy(E.vu(...a)), fov, { livre: true, dura: 0.01, ...o }), dois = o => ve([-1.62, 1.5, -0.2], [0.12, 0.98, 0], 44, o), tampo = o => ve([0.74, 1.5, 0.06], [0.22, 0.76, -0.16], 40, o), del = o => ve([-0.75, 1.32, -0.85], [0.28, 1.06, 0.5], 38, o);
  // Em cima da mesa: a folha, a caneta, o envelope aberto e a lata com o kumbu do casamento
  naMesa(m, E, BASE, 0.17, -0.195, { y: TOPO - 0.0005 }); const yf = M.yaw + PI, tb = TOPO + 0.0035, f = naMesa(m, E, FOLHA_B, 0.305, -0.2, { yaw: yf, y: tb }), aba = m.coisa(FOLHA_T, 0, 0, 0), linhas = [], cima = [[0.132, -0.088], [0.136, -0.062], [0.108, -0.036]], baixo = [[0.134, 0.022], [0.128, 0.048], [0.07, 0.08]]; aba.position.set(0, 0.0023, 0); f.add(aba); f.updateMatrixWorld(true);
  for (const [i, [w, z]] of [...cima, ...baixo].entries()) { const o = m.coisa(LINHA_T(w), 0, 0, 0), de = i < 3 ? aba : f; o.position.set(-0.068, 0.0012, z); o.visible = false; de.add(o); de.updateMatrixWorld(true); linhas.push({ tinta: o, a: de.localToWorld(V(-0.068, 0.002, z)), b: de.localToWorld(V(-0.068 + w, 0.002, z)) }); }
  const env = naMesa(m, E, ENV_B, 0.1, -0.235, { yaw: M.yaw + PI / 2, y: tb }), fecho = m.coisa(ENV_ABA, 0, 0, 0), selo = m.coisa(SELO, 0, 0, 0), noEnv = (x, y, z) => env.localToWorld(V(x, y, z)); fecho.position.set(0, 0.0165, -0.05); env.add(fecho); selo.position.set(0, 0.0175, 0.012); selo.visible = false; env.add(selo); env.updateMatrixWorld(true);
  const cn = naMesa(m, E, CANETA, 0.19, -0.05, { y: tb + 0.006 }); cn.rotation.set(0, M.yaw + 0.25, PI / 2, 'YXZ'); naMesa(m, E, LATA, -0.22, -0.1); const notas = [0, 1, 2, 3, 4].map(i => { const o = naMesa(m, E, NOTA(i), -0.22 + 0.02 * (i - 2), -0.1 + 0.014 * ((i * 2) % 5 - 2), { y: TOPO + 0.1 }); o.rotation.set(0.25 * (i - 2), M.yaw + 0.5 * i, 1.15, 'YXZ'); return o; });
  L.segue(x => x.copy(E.vu(-1.55, 1.75, -1.5)), 48); m.junto(dela(m, 'A minha mãe mandou a lista.')); await sentoMe(m, E, CAB[0]); dois();
  await falas(m, [['dela', 'Carta, pano, uma grade de gasosa e o envelope.'], [TU, 'Uma grade inteira?'], ['dela', 'O meu tio tem muitos irmãos.'], [TU, 'E quantos sabem ler a carta?'], ['dela', 'Ele. Em voz alta. Duas vezes.']]); e.gesto(POSE.senta, 1e9); e.leva = null; del();
  // A carta, à mão: o princípio e a promessa
  const pick = async (k, t, X) => { const v = await m.conversa(e, nome(m), [t], X.map((r, i) => ({ t: r[0], v: i }))); m.d[k] = v ?? 0; return X[m.d[k]]; }, seg = { segura: f.localToWorld(V(-0.085, 0.006, -0.01)), cada: i => i % 2 || som(m, 'o_papel', 0.1, f) };
  const a1 = await pick('ca', 'Como é que começa? A primeira linha é que conta.', T.ABRE); tampo(); await m.dorme(0.5); m.junto(m.fala(TU, `«${fam.txt(a1[1])}»`)); await faco(m, new Escreve(cn, linhas.slice(0, 3), { seg: 1.45, ...seg }));
  await dela(m, m.d.ca === 2 ? 'Vão rir. E depois vão pôr-te à prova.' : m.d.ca === 1 ? 'A minha mãe vai precisar de um lenço.' : 'O meu tio já gosta de ti. Sem saber.'); del();
  const b1 = await pick('cb', 'Agora uma promessa. Só uma, mas das que se cumprem.', T.PROMETE); tampo(); await m.dorme(0.4); m.junto(m.fala(TU, `«${fam.txt(b1[1])}»`)); await faco(m, new Escreve(cn, linhas.slice(3), { seg: 1.45, ...seg }));
  // Dobra-se, e vai para dentro do envelope; depois as notas, uma a uma
  await pede(m, 'dobra', 'Dobrar a carta'); await faco(m, new Dobra(aba, FOLHA_H, { ao: () => som(m, 'o_papel', 0.5, f) })); for (const l of linhas) l.tinta.visible = false;
  await faco(m, new Mete([f], noEnv(0, 0.006, -0.185), noEnv(0, 0.0032, -0.0525), M.yaw + PI / 2, { seg: 1.9, cada: () => { som(m, 'o_papel', 0.45, env); f.visible = false; } }));
  await falas(m, [['dela', 'Agora o kumbu. Cinco notas de mil.'], [TU, 'O tio conta?'], ['dela', 'O tio conta. E torna a contar.']]); await pede(m, 'notas', 'Contar as notas'); const CONTA = ['Mil…', 'Dois mil…', 'Três mil…', 'Quatro mil…', 'E cinco!']; await faco(m, new Mete(notas, noEnv(0, 0.01, -0.125), noEnv(0, 0.0068, 0.004), M.yaw + PI / 2, { seg: 1.3, cada: i => { som(m, 'o_papel', 0.4, env); /* já está debaixo do papel: deixa de se desenhar */ notas[i].visible = false; m.junto(m.fala(TU, CONTA[i], 1)); } }));
  await pede(m, 'fecha', 'Fechar o envelope'); await faco(m, new Dobra(fecho, 0.062, { seg: 1.7, ao: () => som(m, 'o_papel', 0.4, env) })); await faco(m, new Toca(noEnv(0, 0.02, 0.014), { seg: 1.5, palma: BAIXO, dobra: 0.28, abre: 0.15, ao: () => { selo.visible = true; som(m, 'o_toque', 0.4, env); } }));
  dois(); await falas(m, [['dela', 'Está. Agora já não se volta atrás.'], [TU, 'E se o teu tio disser que não?'], ['dela', 'Não diz. Ele gosta de gasosa.'], [TU, 'Então levo outra grade.']]); await m.dorme(0.5); L.solta(); await levantoMe(m); m.d.carta = 1;
}

// ---------- 9. A lista da família ----------
// O carro que o Kota Makiesse deu: na garagem, onde ficou parado, ou, se já não o temos, o dele outra vez por um dia
export function acha(m, id) {
  const C = casas(m), fr = m.n.m.frota, f = m.mod.esc.carroKota, q = C.garagens.de(id), i = f ? (C.c[id].gar || []).findIndex(y => y.m === f) : -1; if (i >= 0 && !q.carro) return { q, i };
  const x = f && fr.minhas.find(x => (x.v && !x.v.removed ? fr.ficha(x.v) : x.f)?.m === f), d = lugar(m, id); let v = x?.v && !x.v.removed && !x.v.dead ? x.v : null; if (v) { estaciona(m, v, d); return { v }; }
  if (x?.f) { m.g.traffic.desocupa(d.x, d.z, 8); v = fr.deFicha(x.f, { x: d.x, z: d.z, yaw: d.yaw }); if (v) { fr.regista(v, x); return { v }; } } v = kota(m, { x: d.x, z: d.z, yaw: d.yaw }); cena(m).kota = null; return { v };
}
// Com quem joga ao volante, a outra pessoa vem da rua, abre a porta e senta-se ao lado. O carro espera por ela
async function sobe(m, v, e) { const K = cena(m), C = m.g.companhia; let ok = false, mal = false, t = 0, k = null; m.obj(`Espera que ${ela(m, 'a', 'o')} ${nome(m)} entre`); /* o interior de um carro acabado de chegar demora um instante a montar-se */ await m.espera(dt => { t += dt || 0; if (abs(v.speed) > 0.25) parado(v); v.ctl.hand = 1; if (!k && !mal) { if (!C.cabem(v)) pedeGeo(v.kind, 0); k = C.vem(e, v, q => { ok = !!q; mal = !q; }, { fica: true, max: 30, longe: 60 }); } return ok || mal || t > (k ? 32 : 9); }); m.obj(''); if (ok) { K.par = null; K.lugar = k; } else { if (!e.gone) m.some(e); K.par = null; } v.ctl.hand = 0; return k; }
// E sai sozinha, pela porta dela. Devolve a pessoa na rua
export async function desce1(m, v) { const K = cena(m), C = m.g.companhia, k = K.lugar; let e = null, t = 0; if (k && C.L.includes(k)) { e = C.desce(k, { fim: q => { q.pronta = true; } }); await m.espera(dt => (t += dt || 0) > 5 || !e || e.pronta || e.gone); } K.lugar = null; if (!e || e.gone) { const a = chaoDe(v, -v.S.W / 2 - 0.7, 0); K.par = null; e = parEm(m, null, a.x, a.z, rumo(v) - PI / 2); } K.par = e; veste(m, e); return e; }

// A banca dos panos da Tia Guilhermina e, ao lado, as gasosas da Dona Zulmira. As medidas são as do mercado de m2_banca.js
function feira(m) {
  const K = cena(m); if (K.fe) return K.fe; const { g } = m, { x, z } = SITIO, y = m.chao(x, z), q = { y, yaw: 0, p: (a, b) => [x + a, z + b], em: (a, b) => ({ x: x + a, z: z + b }), v: (a, h, b) => V(x + a, y + h, z + b) }, F = K.fe = { q, L: new Planos(m, q), P: {} }, no = (a, h, b) => { const v = q.v(a, h, b); return [v.x, v.y, v.z]; }, n = g.tel ? 7 : 15; sossego(m, q.em(0.5, 0), 6.5);
  m.coisa(BANCA_PANO, ...no(-1.75, 0, -1.9)); m.coisa(VARAL_PANO, ...no(-3.2, 0, -1.9)); for (const [k, b] of [['sol', -2.55], ['mar', -1.9], ['samakaka', -1.25]]) { m.coisa(MONTE_PANO(k, 3), ...no(-1.75, 0.74, b), { yaw: PI / 2 }); F.P[k] = m.coisa(PANO(k), ...no(-1.74, 0.74 + 0.291, b), { yaw: PI / 2 }); F.P[k].rotation.order = 'YXZ'; }
  m.coisa(MONTE('gasosa', n), ...no(-1.9, 0, 1.75)); F.gr = m.coisa(CHEIA('gasosa', n), ...no(-1.36, 0, 1.75), { yaw: PI / 2 }); F.gr.rotation.order = 'YXZ'; m.coisa(SOMBRA, ...no(-3.1, 0, 1.5)); F.gui = m.pessoa('mama2', x - 2.6, z - 1.9, LESTE, { nome: GUI }); F.gui.face = false; F.zul = m.pessoa('mama1', x - 2.05, z + 0.6, LESTE, { nome: ZUL }); F.zul.face = false; return F;
}
export const casaDela = m => m.n.m.familia.pedido.casa(amor(m));
export function bermaDela(m) { const K = cena(m); if (K.bD) return K.bD; const f = casaDela(m), q = m.n.m.portas.C.entrada(f.i), b = beira(m, { x: q.x + q.nx * 2, z: q.z + q.nz * 2 }, 1.1), E = m.g.traffic.estac; E?.reserva?.(b.x, b.z, true); m.noFim(() => E?.reserva?.(b.x, b.z, false)); return K.bD = b; }
async function aLista(m) {
  const K = cena(m), { g, p } = m, id = await garante(m); await comQuem(m); if (m.d.junto) return; let R, e; const Gs = casas(m).garagens, q = Gs.de(id), pg = (x, z) => { const a = q.em(x, z); return { x: a.x, z: a.z, y: m.chao(a.x, a.z) }; };
  await m.corta(['No dia seguinte', 'O mercado abre cedo'], () => {
    K.S.S.q && K.S.S.fecha(true); K.sentada = false; K.mao = null; K.mp?.tira(); K.mp = null; limpa(m); if (K.v && !K.v.removed) K.v.remove(); K.v = null; m.hora(8.4); R = acha(m, id); if (R.v) { const a = porta(m, id, 0, 1.5), b = chaoDe(R.v, -2.4, -0.6); m.poeJogador(a.x, a.z, a.yaw, a.y); e = parEm(m, null, b.x, b.z, rumo(R.v)); } else { const a = pg(0.9, 2.7), b = pg(-2.7, 4.6); m.poeJogador(a.x, a.z, q.yaw + PI + 0.4, a.y); e = parEm(m, null, b.x, b.z, q.yaw + 2.2); } e.face = true;
  });
  let v = R.v; m.junto(falas(m, [['dela', 'A carta está feita. Falta o pano e a grade.'], [TU, 'O Kota disse para eu o tratar por você.'], ['dela', 'Então diz-lhe bom dia.']])); if (!v) { await m.usa(pg(0, 1), 'Abrir a garagem', 0, { r: 1.7, tecla: 'T', txt: 'Abre a garagem e tira o carro' }); m.obj(''); v = Gs.tira(q, R.i); if (v) await Gs.puxa(q, 1); else v = acha(m, id).v; }
  K.cr = v; m.cuida(v, 'O carro do Kota Makiesse ficou em sucata'); await m.entra(v, 'Entra no carro'); if (q.sai === v || abs(q.local(v.pos.x, v.pos.z)[0]) < 2 && q.local(v.pos.x, v.pos.z)[1] < 2) { const d = q.em(0, 7.2); await m.vai(d.x, d.z, { txt: 'Tira o carro da garagem, devagar', r: 2.4, carro: v, parar: true }); } await sobe(m, v, e);
  // A caminho do mercado: o que a mãe gosta fica dito pelo caminho
  const d = lugarM(m); m.junto((async () => { await m.espera(() => m.dist(d) < 300); feira(m); })()); await viagem(m, v, d, { txt: 'Vai até ao mercado', entra: 'Entra no carro', aviso: 'Volta para o carro', corte: ['No mercado', 'Pano bom acorda cedo'], falas: [[TU, 'O pano é para a tua mãe ou para a família toda?'], [nome(m), 'Para ela. Mas a família toda vai dar opinião.'], [TU, 'E ela gosta de quê?'], [nome(m), PISTA_PANO[gosto(m)]], [TU, 'E o teu tio?'], [nome(m), 'O meu tio gosta que lhe perguntem.']] });
  const F = feira(m), { L, gui, zul } = F, fq = F.q, Pt = (x, z) => ({ ...fq.em(x, z), y: fq.y }); v.ctl.hand = 1; await m.sai('Sai do carro'); v.lock = 'Ainda falta a lista da família'; v.cenario = true; m.junto(desce1(m, v).then(async x => { e = x; x.face = false; await passeia(m, x, [fq.p(1.1, -3.6), fq.p(-0.55, -3.25)], 1.5, OESTE + 0.5); F.la = 1; }));
  // O pano
  await m.usa(Pt(-0.95, -1.9), 'Ver os panos', 0, { r: 1.5, txt: 'Vai à banca dos panos' }); m.obj(''); gui.yaw = LESTE; L.ve([0.95, 1.72, -0.2], [-1.85, 0.98, -1.95], 46, { livre: true, ate: [0.75, 1.68, -0.45], seg: 12 }); await guiado(m, async G => { await vaiPara(m, G, fq.em(-0.98, -1.9), OESTE, 1.3); gui.gesto?.(POSE.conversa, 5); await falas(m, [[GUI, 'Bom dia! É pano para festa ou para a lida?'], [TU, 'É para a mãe <da|do> <nome>. Para o alambamento.'.replace('<da|do>', ela(m, 'da', 'do')).replace('<nome>', nome(m))], [GUI, 'Então mexe com a mão. Os olhos enganam-se.']]); }); L.solta();
  const r = await qualDeles(m, [['sol', -2.55], ['mar', -1.9], ['samakaka', -1.25]].map(([k, b]) => ({ a: { pos: fq.v(-1.0, 0, b) }, t: `Levar «${PANOS[k][3]}»`, via: k })), `Escolhe o pano para a mãe ${ela(m, 'da', 'do')} ${nome(m)}`), k = m.d.pano = r.via, pano = F.P[k];
  m.junto(falas(m, [[GUI, k === 'sol' ? 'Esse aquece até em Agosto.' : k === 'mar' ? 'Esse cheira a Ilha. Cheira, cheira!' : 'Samakaka! Esse já vem com respeito.']])); await passeia(m, gui, [fq.p(-2.62, -0.62), fq.p(-1.55, -0.5)], 1.35, LESTE); await m.usa(gui, 'Pagar o pano', 0, { r: 1.9, alt: 1.5, txt: 'Paga à Tia Guilhermina' }); m.obj(''); await chega(m, gui); doisA(m, gui, { d: 2.1 });
  { const o = m.coisa(MACO(1), 0, -50, 0); o.visible = false; await passaMao(m, gui, o, { dou: true }); m.tiraCoisa(o); som(m, 'o_papel', 0.4); } await falas(m, [[GUI, 'Certinho. Leva, e que a mãe o vista na festa.']]); L.solta(); m.junto(passeia(m, gui, [fq.p(-2.62, -0.62), fq.p(-2.6, -1.9)], 1.2, LESTE));
  const zp = { sol: -2.55, mar: -1.9, samakaka: -1.25 }[k]; await agarra(m, pano, Pt(-1.1, zp), 'Pegar no pano', 'Pega no pano que escolheste', OESTE); await m.espera(() => F.la); e.face = true; await m.da(e, { texto: 'Entregar o pano', txt: `Dá o pano ${ela(m, 'à', 'ao')} ${nome(m)}`, r: 2, alt: 1.6 }); m.obj(''); m.comCoisa(e, pano); K.pano = pano; m.junto(dela(m, 'No meu colo não apanha pó.'));
  // A grade
  await m.usa(zul, 'Falar com a Dona Zulmira', 0, { r: 2, alt: 1.5, txt: 'Falta a grade de gasosa: fala com a Dona Zulmira' }); m.obj(''); await chega(m, zul); doisA(m, zul, { d: 2.2 }); await falas(m, [[ZUL, 'Uma grade só? É festa ou é pedido?'], [TU, 'É pedido, Dona Zulmira.'], [ZUL, 'Então leva da fresca. Tio com sede diz que não.']]); { const o = m.coisa(MACO(0), 0, -50, 0); o.visible = false; await passaMao(m, zul, o, { dou: true }); m.tiraCoisa(o); som(m, 'o_papel', 0.4); } L.solta(); m.junto(m.fala(ZUL, 'E fala pouco! Quem fala muito paga duas.'));
  await agarra(m, F.gr, Pt(-0.72, 1.75), 'Pegar na grade', 'Pega na grade de gasosa', OESTE); v.lock = null; m.junto((async () => { const a = chaoDe(v, -v.S.W / 2 - 1.5, -2.4); e.face = false; await passeia(m, e, [fq.p(1.1, -3.6), [a.x, a.z]], 1.45, rumo(v)); e.face = true; })()); await m.guarda(v, { texto: 'Pôr a grade na mala', txt: 'Arruma a grade na mala do carro', r: 1.7, dentro: { lado: 0 } }); m.obj(''); K.grade = F.gr;
  // Para casa da família. Quem leva o pano entra com ele ao colo
  m.junto(m.espera(() => { if (!e.gone) return false; pano.visible = false; return true; })); await entram(m, v, e); const b = bermaDela(m); await viagem(m, v, b, { txt: `Vai à casa da família ${ela(m, 'da', 'do')} ${nome(m)}`, entra: 'Entra no carro', aviso: 'Volta para o carro', corte: ['À porta da família', 'Camisa direita, voz baixa'], falas: [[nome(m), 'O meu tio faz três perguntas. Sempre três.'], [TU, 'E quais são as respostas certas?'], [nome(m), 'As verdadeiras. Ele apanha as outras.'], [TU, 'E a tua mãe?'], [nome(m), 'Olha para as mãos. Lavaste as tuas?'], [TU, 'Duas vezes.']] }); v.ctl.hand = 1; m.d.lista = 1;
}
export const ALAMBAMENTO = [{ nome: 'A carta e o envelope', faz: aCarta }, { nome: 'A lista da família', faz: aLista }];
