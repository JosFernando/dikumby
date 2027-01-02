// «A casa e o casamento», a casa: abre-se o jornal à mesa do quintal, vai-se de carro ver uma casa (ou as duas), experimenta-se tudo à mão, regateia-se a
// renda com o micheiro, assina-se o contrato e roda-se a chave na porta nova.
import { chave } from '../cap1/m3_pecas.js';
import { V, guiado, pede, sentaPessoa, levantaPessoa, sossego, vaiPara } from '../cap1/cenas.js';
import { mao } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { POSE } from '../gente/poses.js';
import { col } from '../geo.js';
import { luzDaSala, passeia, paraRua, todos } from '../missoes/luz_ajuda.js';
import { ADA, adao, diz } from '../trilhos/comum.js';
import { clamp, fmtKz, lerp, smooth } from '../util.js';
import { casas, cena, faz, passaMao, som } from './m1_comum.js';
import { TU, berma, viagem } from './m2_comum.js';
import { A1, amor, dela, ela, falas, nome, poePar, tx } from './m3_gente.js';
import { elaDesce, elaEntra } from './m3_mesa.js';
import { CHAVE, kota } from './m3_quintal.js';
import { Assina, CANETA, JORNAL, PRANCHETA, Toca } from './m4_pecas.js';
import { Roda } from './quarto_pecas.js';
import { CASA, LISTA, NOMES, agenteEm, agenteRua, chega, comQuem, dentro, doisA, gestoDe, lugar, micheiro, minha, naCasa, outra, parEm, porta, segueCasa } from './m4_comum.js';
const { PI, sin, cos, atan2, abs, hypot, max, min, round } = Math, NORTE = PI, LESTE = PI / 2, OESTE = -PI / 2, CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), T1 = V(), F = V(), A = V(), P = V(), D = V();
const chaoDe = (v, x, z) => { const a = v.world(T1.set(x, 0, z), T1); return { x: a.x, z: a.z }; }, rumo = v => atan2(v.fwd.x, v.fwd.z), noV = (v, x, y, z) => o => o.copy(v.world(T1.set(x, y, z), T1));

// ---------- 1. O jornal das casas ----------
// A mesa do dominó: eu de costas para a rua, o Sô Adão em frente, a pessoa do coração do lado do portão
const MESA = [-1.7, 1.35], TAMPO = 0.744, BANCOS = [[-1.7, 2.15, NORTE], [-0.9, 1.35, OESTE], [-1.7, 0.55, 0]];
// Abre o jornal: a folha da direita passa por cima, na ponta dos dedos. o: a folha, com a dobra na origem
class Folheia {
  constructor(o, { seg = 1.9, ao } = {}) { this.o = o; this.seg = seg; this.ao = ao; this.t = 0; o.rotation.order = 'YXZ'; }
  passo(b, dt) { if (this.feito) return; const t = this.t += dt, S = this.seg, w = smooth(0, 0.4, t) * (1 - smooth(S - 0.35, S, t)), u = smooth(0.45, S - 0.45, t), { o } = this, y = o.rotation.y; o.rotation.z = PI * (1 - u); const a = PI * (1 - u); A.set(cos(y) * cos(a) * 0.27, sin(a) * 0.27 + 0.02, -sin(y) * cos(a) * 0.27).add(o.position); F.set(sin(b.root.rotation.y), 0, cos(b.root.rotation.y)); inclina(b, 0.12 * w); mao(b, 'D', A, w, P.copy(BAIXO), D.copy(F), 0.3, true); if (u > 0.5 && !this.ja) { this.ja = 1; this.ao?.(); } if (t >= S) this.feito = true; }
}
const folha = s => g => JORNAL(g, s);
async function oJornal(m) {
  const K = cena(m), { q, L, S } = K, { g, p } = m, no = (x, y, z) => q.v(x, y, z), pt = (x, z) => ({ ...q.em(x, z), y: q.y }), C = casas(m); await comQuem(m); await m.horario(7.2, 10.5, ['De manhã', 'O jornal já chegou']); const ad = adao(m, q), sos = sossego(m, pt(...MESA), 5);
  // Duas folhas: a de baixo fica, a de cima vira
  const j0 = no(MESA[0] + 0.02, TAMPO, MESA[1] + 0.06), baixo = m.coisa(folha(-1), j0.x, j0.y, j0.z, { yaw: q.yaw }), cima = m.coisa(folha(1), j0.x, j0.y + 0.004, j0.z, { yaw: q.yaw }); cima.rotation.order = 'YXZ'; cima.rotation.z = PI - 0.01;
  m.junto((async () => { const a = q.p(-0.75, 0.35), b = q.p(-1.2, 0.45); await passeia(m, ad, [q.p(0.9, 0.35), a, b], 1.25); const s = pt(BANCOS[2][0], BANCOS[2][1]); await sentaPessoa(m, ad, s, q.yaw + BANCOS[2][2], 0.44, 1, POSE.senta); })()); m.junto(m.fala(ADA, 'Casa procura-se com calma. Senta-te.'));
  const b = pt(BANCOS[0][0], BANCOS[0][1]), pp = pt(BANCOS[0][0] + 0.46, BANCOS[0][1] + 0.01); let gesto = null; await m.usa(b, 'Sentar à mesa', 0, { r: 1.5, alt: 1, txt: 'Senta-te à mesa, do lado da rua' }); m.obj(''); L.ve([-0.5, 1.72, 3.5], [-1.45, 0.92, 1.25], 46, { livre: true }); await S.senta({ x: b.x, z: b.z, y: q.y, h: 0.44, yaw: q.yaw + NORTE, px: pp.x, pz: pp.z }, (bo, dt) => { if (gesto && !gesto.feito) gesto.passo(bo, dt); });
  // Chega pelo portão, e a cadeira do meio já tem dono
  const a0 = q.em(2, 5.4), e = poePar(m, null, a0.x, a0.z, q.yaw + NORTE); e.face = false; const s1 = pt(BANCOS[1][0], BANCOS[1][1]); m.junto(dela(m, m.d.junto ? 'Começaram sem mim? Que lindo.' : 'Bom dia! Começaram sem mim?')); await passeia(m, e, [q.p(2, 3.0), q.p(0.5, 2.0), q.p(-0.42, 1.5)], 1.5, q.yaw + OESTE); e.chao = q.y; await sentaPessoa(m, e, s1, q.yaw + OESTE, 0.44, 1, POSE.senta);
  await falas(m, m.d.junto ? [[ADA, 'Casam-se no quintal e dormem num quarto de solteiro?'], ['dela', 'Foi o que eu disse. Há três meses que o digo.']] : [[ADA, 'Três meses, e já fazem sombra juntos no muro.'], ['dela', 'O quarto é bom. Mas eu respiro e ele fica cheio.']]);
  m.obj('Abre o jornal na página das casas'); await pede(m, 'jornal', 'Abrir o jornal'); m.obj(''); gesto = new Folheia(cima, { ao: () => som(m, 'o_papel', 0.5) }); await m.espera(() => gesto.feito); L.ve([-1.12, 1.62, 2.1], [-1.6, 0.74, 1.4], 36, { dura: 0.7, livre: true });
  await falas(m, [['dela', 'Este aqui: um T1 no Prenda. Tem lugar para o carro.'], [ADA, 'E um T3 no Kilamba. Três quartos. Para encher.']]); L.ve([-0.5, 1.72, 3.5], [-1.45, 0.92, 1.25], 46, { dura: 0.8, livre: true });
  const ops = ['prenda', 'kilamba'].map(id => ({ t: minha(m, id) ? `A nossa, ${NOMES[id].replace('do', 'no')}, já serve` : `${LISTA[id].nome}, ${fmtKz(LISTA[id].renda)} por semana`, v: id })), r = await m.conversa(ad, ADA, ['Qual é que vão ver primeiro?'], ops); m.d.vai = r;
  { const c = r === 'prenda' ? [0.09, -0.06] : [0.215, 0.07], k = no(MESA[0] + 0.02 + c[0], TAMPO + 0.03, MESA[1] + 0.06 + c[1]); gesto = new Toca(k, { seg: 1.5, palma: BAIXO, dedos: V(-sin(q.yaw) * 1, -0.5, -cos(q.yaw)), abre: 0.1, dobra: 0.08 }); await m.espera(() => gesto.feito); gesto = null; }
  if (minha(m, r)) { m.d.casa = r; m.d.minha = 1; await falas(m, [['dela', 'A tua? Nunca lá passei da porta.'], [TU, 'Hoje passas. E levas uma chave.']]); }
  else await falas(m, [[ADA, 'Já lá telefonei. Estão os dois à vossa espera.'], [ADA, 'E a entrada paga-a a kixikila do quintal.'], [TU, 'A kixikila toda?'], [ADA, 'Toda. Mas a festa é aqui. Assim ficamos quites.']]);
  await Promise.all([S.levanta(), (async () => { await levantaPessoa(m, e, pt(-0.42, 1.5)); })(), (async () => { await m.dorme(0.5); await levantaPessoa(m, ad, pt(-1.15, 0.45)); })()]); L.solta(); e.chao = undefined;
  // A chave do carro
  m.junto(passeia(m, e, [q.p(0.5, 2.0), q.p(1.5, 2.9)], 1.4, q.yaw)); await passeia(m, ad, [q.p(-0.6, 0.45), q.p(0.35, 1.0)], 1.25); ad.face = true; await m.usa(ad, `Falar com o ${ADA}`, 0, { r: 2.4, alt: 1.6, txt: 'Vai buscar a chave do carro' }); m.obj(''); await chega(m, ad); const k = m.coisa(CHAVE, 0, -40, 0); L.ve([1.75, 1.6, 2.9], [0.4, 1.15, 1.2], 42, { livre: true }); await passaMao(m, ad, k); m.tiraCoisa(k); som(m, 'o_chave', 0.5); await falas(m, [[ADA, 'O Makiesse empresta o carro. A segunda entra a mal.'], [TU, 'E a terceira a bem. Já nos conhecemos.']]); L.solta(); sos();
}

// ---------- 2. A visita ----------
const FIO = (h, r = 0.0055) => g => { g.lathe(0, 0, [[r * 0.8, -h], [r, 0]], 7, col('#bcd8e2')); };
// O que se ouve em cada sítio: o micheiro primeiro, quem vem connosco a seguir
const DIZ = {
  prenda: { torneira: ['cozinha', 'Isto é uma torneira ou um apito?'], janela: ['janela', 'Vejo um prédio. Deve ser mar de cimento.'], cama: ['cama', 'A cama é boa. O resto é criatividade.'], banho: ['banho', 'Tossiu! Esta casa devia ir ao posto.'], fim: 'É pequena. Mas uma gargalhada enche-a toda.' },
  kilamba: { torneira: ['cozinha', 'Água! E nem foi preciso pedir licença.'], janela: ['janela', 'Vemos a rua toda. E a rua vê-nos a nós.'], cama: ['cama', 'Acordas tu com o sol. Eu viro-me para o outro lado.'], banho: ['banho', 'Banho sem balde? Vou ficar mal [habituada|habituado].'], fim: 'É grande. Até o nosso eco tem quarto.' },
};
const oM = M => 'o ' + M.curto.replace(/^O /, '');
const DELA = { cozinha: 'Então é aqui que queimas o feijão?', janela: 'E nunca me contaste desta janela?', cama: 'Dois cabem. Os teus sapatos é que não.', banho: 'Está limpo demais. Limpaste hoje, não foi?' };
async function visita(m, id) {
  const K = cena(m), F0 = casas(m).F[id], M = micheiro(id), nossa = minha(m, id), { g } = m; let e = K.par, ag = null;
  if (!dentro(m, id)) {
    if (!nossa) { ag = agenteRua(m, id); if (e && !e.gone) { const a = porta(m, id, -1.1, 1.9); m.junto(passeia(m, e, [[a.x, a.z]], 1.6).then(() => { e.face = true; })); } await m.usa(ag, `Falar com ${oM(M)}`, 0, { r: 2.6, alt: 1.7, rota: true, txt: `Vai ter com ${oM(M)}, à porta` }); m.obj(''); await m.falas(M.ola.map(t => [M.nome, t])); }
    else if (e && !e.gone) { const a = porta(m, id, -1.1, 1.9); m.junto(passeia(m, e, [[a.x, a.z]], 1.6)); }
    const a = porta(m, id, 0, 0.1); await m.usa(a, nossa ? 'Abrir a porta' : 'Entrar', 0, { r: 1.5, rota: true, txt: nossa ? 'Abre a porta de casa' : 'Entra para ver a casa' }); m.obj('');
    await m.corta(null, async () => { if (ag) m.some(ag); const H = await naCasa(m, id), { D } = H; e = parEm(m, H, D.entra[0] + 0.9, D.entra[1] - 0.5, NORTE); ag = nossa ? null : agenteEm(m, H, ...D.ag0); });
  } else ag = null; void F0;
  const H = K.H, { q, D, L, s } = H, pt = ([x, z]) => q.em(x, z), v = ([x, y, z]) => q.v(x, y, z), X = DIZ[id], S = K.S, W = segueCasa(m, e, H); L.ve(...D.cam0, 46, { livre: true }); await m.falas(nossa ? [[TU, 'É esta. Entra, e não repares na loiça.']] : [[M.nome, id === 'prenda' ? 'Entrem, entrem! Aqui cabe um casamento.' : 'Façam favor. Com calma, que a casa não foge.']]); if (!nossa) await falas(m, [['dela', 'Posso mexer em tudo? Então vamos.']]); L.solta(); W.para(null);
  const comenta = async k => { const [qual, dl] = X[k], O = { torneira: 'cozinha' }[k] || k; if (nossa) { await falas(m, [['dela', DELA[O]]]); return; } await m.fala(M.nome, M.ve[qual]); await falas(m, [['dela', dl]]); };
  const agua = m.coisa(FIO(0.2), ...v(D.agua).toArray()); agua.visible = false; const toca = async (t, o) => { L.ve(...t.cam, 46, { dura: 0.6, livre: true }); W.para(t); await faz(m, pt(t.pe), t.yaw, () => new Toca(v(t.c), o)); };
  const testes = {
    async torneira(t) {
      const gira = { palma: BAIXO, gira: 1.1, dobra: 0.2, abre: 0.3 }; if (id === 'prenda' && !nossa) { await toca(t, { ...gira, seg: 1.8, ao: () => som(m, 'o_metal', 0.3) }); let u = 0, n = 0; await m.espera(dt => { u += dt || 0; const k = Math.floor(u / 0.42); if (k > n && k < 5) { n = k; som(m, 'd_bate', 0.12); } agua.visible = u > 0.5 && u % 0.42 < 0.09; agua.scale.y = 0.7; return u > 2.3; }); agua.scale.set(0.6, 1, 0.6); } else { agua.scale.set(1.35, 1, 1.35); await toca(t, { ...gira, seg: 1.8, ao: () => { agua.visible = true; som(m, 'o_agua', 0.5); } }); }
      agua.visible = true; await comenta('torneira'); await toca(t, { ...gira, gira: -1.1, seg: 1.6, ao: () => { agua.visible = false; som(m, 'o_metal', 0.25); } });
    },
    async janela(t) { await toca(t, { seg: 2.4, dobra: 0.14, abre: 0.5, ao: () => som(m, 'o_tique', 0.3) }); await comenta('janela'); },
    async cama(t) { L.ve(...t.cam, 48, { dura: 0.6, livre: true }); W.para(t); const a = pt(t.b), b = pt(t.a); await S.senta({ x: a.x, z: a.z, y: q.y, h: t.h, yaw: t.yaw, px: b.x, pz: b.z }); som(m, 'pano', 0.25); await comenta('cama'); await S.levanta(); },
    async banho(t) { await toca(t, { seg: 1.9, palma: BAIXO, abre: 0.15, dobra: 0.34, ao: () => som(m, id === 'prenda' ? 'd_bate' : 'o_agua', id === 'prenda' ? 0.3 : 0.6) }); if (id === 'prenda') { await m.dorme(0.7); som(m, 'o_agua', 0.8); } await comenta('banho'); },
  };
  let n = 0; const T = { torneira: 'Abrir a torneira', janela: 'Espreitar à janela', cama: 'Experimentar a cama', banho: 'Puxar o autoclismo' };
  await todos(m, Object.keys(testes).map(k => ({ a: { ...pt(D[k].pe || D[k].a), y: q.y }, t: T[k], r: 1.15, f: async () => { await testes[k](D[k]); L.solta(); n++; /* no Prenda a luz falta a meio da visita */ if (id === 'prenda' && !nossa && n === 2) { const luz = luzDaSala(m, s, (typeof s.def.luz === 'function' ? s.def.luz(s) : s.def.luz).map((v, i) => v * [0.34, 0.37, 0.45][i]), (i, k) => k * 0.4); luz(false); g.audio.burst?.(0.12, 900, 90, 0.3); await m.dorme(0.9); await m.falas([[TU, 'Também faz parte da visita?'], [M.nome, 'É a luz a descansar. Poupa-se nas contas!']]); luz(true); } } })), k => (k < 3 ? `Experimenta a casa: faltam ${4 - k} coisas` : 'Experimenta a casa: falta uma coisa'));
  m.tiraCoisa(agua); W.para(null); if (ag) m.junto(passeia(m, ag, [q.p(...D.ag)], 1.3).then(() => { if (!ag.gone) ag.face = true; })); const fica = pt(D.eu); await m.usa(fica, 'Conversar', 0, { r: 1.5, txt: 'Volta ao meio da sala' }); m.obj(''); L.ve(...D.cam, 46, { livre: true }); await guiado(m, async G => { await vaiPara(m, G, fica, atan2(D.par[0] - D.eu[0], D.par[1] - D.eu[1]), 1.5); await W.chegou(9); }); e.face = true;
  m.d.viu = [...new Set([...String(m.d.viu || '').split(',').filter(Boolean), id])].join(','); W.fim();
  if (nossa) { await falas(m, [['dela', 'Gosto. Mas onde é que as visitas se sentam?'], [TU, 'O sofá velho já foi. O novo vem amanhã.']]); L.solta(); return id; }
  const dois = m.d.viu.split(',').length > 1, o = outra(id); await falas(m, [['dela', X.fim]]); const r = await m.conversa(e, nome(m), [dois ? 'Vimos as duas. Qual é que tem a nossa cara?' : 'E tu? Ficamos ou vemos a outra?'], [{ t: 'Ficamos com esta', v: id }, { t: dois ? `A ${NOMES[o]} é que era` : `Vamos ver a ${NOMES[o]}`, v: o }]); L.solta();
  if (r !== id) { await m.falas([[M.nome, id === 'prenda' ? 'Sem pressão. Mas às cinco vem um casal!' : M.adeus]]); if (dois) m.d.casa = r; else m.d.vai = r; } else m.d.casa = id; return r;
}
// Sai-se para a rua, os dois
async function paraFora(m, id) { const K = cena(m), { D, q } = K.H; await m.usa({ ...q.em(D.entra[0], D.entra[1] + 0.55), y: q.y }, 'Sair', 0, { r: 1.35, txt: 'Sai para a rua' }); m.obj(''); await m.corta(null, () => { K.H.s.fechada = false; const a = porta(m, id, 0, 1.5); paraRua(m, a, a.yaw); const b = porta(m, id, -1.15, 1.6); parEm(m, null, b.x, b.z, b.yaw); }); }
// De carro até à casa id, com quem nos acompanha sentado ao lado
async function ate(m, id, conversa) {
  const K = cena(m), { L } = K, v = kota(m), W = v.S.W / 2, d = lugar(m, id); v.lock = null; v.cenario = true; let e = K.par; if (!e || e.gone) { const a = chaoDe(v, -W - 1.5, -0.4); e = poePar(m, null, a.x, a.z, rumo(v) + PI / 2); } m.companheiro(e, true); const a = chaoDe(v, -W - 1.3, -0.9); await m.vai(a.x, a.z, { txt: 'Vão até ao carro do Kota Makiesse', r: 2, pe: true }); m.companheiro(e, false); L.segue(noV(v, -W - 3.1, 1.9, 2.9), 48); { const b = chaoDe(v, -W - 1.4, -2.3); m.junto(passeia(m, e, [[b.x, b.z]], 1.4, rumo(v))); }
  await m.usa(chaoDe(v, -W - 0.6, -0.55), 'Abrir a porta', 0, { r: 1.35, txt: `Abre a porta ${ela(m, 'à', 'ao')} ${nome(m)}` }); m.obj(''); await elaEntra(m, v, e); L.solta(); v.cenario = false; m.g.traffic.desocupa?.(d.x, d.z, 9); await viagem(m, v, d, { txt: id === 'prenda' ? 'Conduz até ao bloco do Prenda: a porta dá para o largo' : `Conduz até à casa ${NOMES[id]}`, entra: 'Entra no carro, do lado do volante', aviso: 'Volta para o carro', r: 7, corte: [LISTA[id].nome, 'Chegaram'], falas: conversa.map(([q, t]) => [q === 'dela' ? nome(m) : q, tx(m, t)]) });
  await m.sai('Sai do carro'); v.cenario = true; v.ctl.hand = 1; await elaDesce(m, v); L.solta();
}
async function aVisita(m) {
  const K = cena(m); await comQuem(m); await m.horario(7.5, 12.5, ['De manhã', 'Há casas para ver']); const pr = [[['dela', 'Casa com três quartos ou renda com três zeros?'], [TU, 'Casa com porta. O resto logo se vê.'], ['dela', 'E com janela, se não for pedir muito.']], [['dela', 'E se as duas forem boas?'], [TU, 'Então moramos no carro, no meio.']]]; let i = 0;
  for (;;) { const id = m.d.casa || m.d.vai; if (!dentro(m, id)) { const a = porta(m, id); if (hypot(m.p.pos.x - a.x, m.p.pos.z - a.z) > 30) await ate(m, id, pr[min(1, i)]); } const ja = m.d.casa && !m.d.minha; if (ja) return; const r = await visita(m, id); i++; if (r === id) return; await paraFora(m, id); if (m.d.casa) { await ate(m, m.d.casa, [[TU, 'Afinal era a primeira.'], ['dela', 'Eu já sabia. Mas gosto de te ver a pensar.']]); return; } } void K;
}

// ---------- 3. A chave ----------
const cem = v => max(50, round(v / 50) * 50);
async function aChave(m) {
  const K = cena(m), { g, p } = m, C = casas(m), id = m.d.casa, M = micheiro(id), nossa = !!m.d.minha; await comQuem(m); let ag = null, e = K.par; await m.horario(8, 17, ['Mais tarde', 'A casa continua lá']);
  if (!dentro(m, id)) { const a = porta(m, id, 0, 0.1); if (!p.car && hypot(p.pos.x - a.x, p.pos.z - a.z) < 30) { await m.usa(a, 'Entrar', 0, { r: 1.5, rota: true, txt: 'Entra, para fechar o negócio' }); m.obj(''); } await m.corta(null, async () => { if (p.car) p.exit(); const H = await naCasa(m, id, { x: CASA[id].eu[0], z: CASA[id].eu[1], yaw: 2.6 }), { D } = H; e = parEm(m, H, ...D.par, -2.2); }); }
  const H = K.H, { q, D, L } = H, pt = ([x, z]) => q.em(x, z), v = ([x, y, z]) => q.v(x, y, z), B = D.banca; if (!nossa) { ag = [...g.peds.list].find(x => x.nomeM === M.nome && !x.gone && x.sala === H.s.id) || agenteEm(m, H, ...D.ag, 0.9); ag.face = true; }
  const ch = chave(g); g.scene.add(ch); ch.visible = false; m.noFim(() => { ch.removeFromParent(); ch.geometry?.dispose(); });
  if (!nossa) {
    L.ve(...D.cam, 46, { livre: true }); let f = M.incha, calma = M.calma, ela1 = false, t = M.preco; const base = LISTA[id].renda;
    for (;;) {
      const r = await m.conversa(ag, M.nome, [`${t} ${fmtKz(cem(base * f))} por semana.`], [{ t: 'Fechado', v: 'sim' }, ...(calma > 0 ? [{ t: 'Um bocadinho menos: 10%', v: 0.1 }, { t: 'Preço de vizinho: menos 20%', v: 0.2 }] : []), ...(calma > 0 && !ela1 ? [{ t: `Fala tu, ${nome(m)}`, v: 'ela' }] : [])]); if (r === 'sim' || calma <= 0) break;
      const d = r === 'ela' ? 0.18 : r; if (r === 'ela') { ela1 = true; e.gesto?.(POSE.discute, 2.6); await falas(m, [['dela', id === 'prenda' ? 'A torneira tosse, a luz desmaia. E o preço está de saúde?' : 'O senhor é avô? Então pense em nós como netos.']]); } const nf = max(M.teima, f * (1 - d)), ok = r === 'ela' || f * (1 - d) >= M.teima; calma--; if (ok && nf < f) { f = nf; ag.gesto?.(POSE.conversa, 2); t = M.desce[calma % 2] + ' Fica'; } else { ag.gesto?.(POSE.discute, 2); t = `${calma > 0 ? M.nao[calma % 2] : M.chega} São`; }
    }
    const renda = m.d.renda = cem(base * f); await m.falas([[M.nome, `${fmtKz(renda)} por semana. Falta o papel.`]]); L.solta();
    // O contrato, em cima da bancada: assina quem joga e assina quem vai morar com quem joga
    const c = v(B.c), sul = B.yaw === 0, pr = m.coisa(PRANCHETA, c.x, c.y + 0.006, c.z, { yaw: sul ? 0 : PI }), cn = m.coisa(CANETA, 0, -50, 0), dir = V(sul ? -1 : 1, 0, 0), z = sul ? -1 : 1, linha = k => V(c.x - dir.x * 0.015, c.y + 0.0095, c.z + z * (0.092 + k * 0.026)), seg = V(c.x - dir.x * 0.1, c.y + 0.02, c.z + z * 0.02), pe = pt(B.pe); cn.visible = false; void pr;
    const via = id === 'kilamba' ? [[-1.9, 0.9], [-1.35, 1.0], [-1.35, 3.05], [-2.6, 3.05], [-3.9, 3.45]] : [[-2.9, -1.2], [-3.3, -2.2]]; m.junto(passeia(m, e, via.map(a => q.p(...a)), 1.5, sul ? 0.4 : PI)); await m.usa({ ...pe, y: q.y }, 'Assinar o contrato', 0, { r: 1.2, txt: 'Assina o contrato, na bancada da cozinha' }); m.obj(''); L.ve(...B.cam, 42, { livre: true });
    await faz(m, pe, B.yaw, () => new Assina(cn, linha(0), dir, { segura: seg, cada: () => som(m, 'o_papel', 0.1) }), { vel: 1.5 }); await falas(m, [['dela', 'Agora eu. A minha letra é mais bonita.']]);
    const lado = [B.pe[0] + (sul ? 0.95 : -0.85), B.pe[1] + (sul ? -0.2 : 0.2)]; m.junto(guiado(m, async G => { await vaiPara(m, G, pt([lado[0], lado[1]]), atan2(B.pe[0] - lado[0], B.pe[1] - lado[1]), 1.4); await m.dorme(4.2); })); await m.dorme(1.0); await passeia(m, e, [q.p(...B.pe)], 1.3, B.yaw); await gestoDe(m, e, new Assina(cn, linha(1), dir, { segura: seg, seg: 2.8, cada: () => som(m, 'o_papel', 0.1) })); m.tiraCoisa(cn);
    L.solta(); await m.usa(ag, `Receber a chave`, 0, { r: 2.5, alt: 1.6, txt: `Recebe a chave d${oM(M)}` }); m.obj(''); await chega(m, ag); doisA(m, ag); await passaMao(m, ag, ch); ch.visible = false; som(m, 'o_chave', 0.5); await m.falas([[M.nome, M.fecho]]); L.solta();
  } else { await falas(m, [[TU, 'Mandei fazer outra chave. É a tua.']]); L.ve(...D.cam, 46, { livre: true }); { const a = pt(D.eu); await guiado(m, async G => { await vaiPara(m, G, a, atan2(e.pos.x - a.x, e.pos.z - a.z), 1.5); }); } await chega(m, e); doisA(m, e); await passaMao(m, e, ch, { dou: true }); ch.visible = false; som(m, 'o_chave', 0.5); await falas(m, [['dela', 'Uma chave! Agora já não me esqueço do caminho.']]); L.solta(); }
  // Lá fora: duas voltas na fechadura nova
  await paraFora(m, id); e = K.par; const Fp = C.F[id], n = V(Fp.nx, 0, Fp.nz), t = V(Fp.nz, 0, -Fp.nx), cf = V(Fp.px, Fp.y + 0.98, Fp.pz).addScaledVector(n, 0.1).addScaledVector(t, 0.54), pe = { x: Fp.px + n.x * 0.66 + t.x * 0.28, z: Fp.pz + n.z * 0.66 + t.z * 0.28 }, cam = o => o.set(Fp.px, Fp.y, Fp.pz).addScaledVector(n, 1.75).addScaledVector(t, 1.5).addScaledVector(CIMA, 1.55), olha = o => o.copy(cf).addScaledVector(n, 0.1).addScaledVector(CIMA, 0.1); await m.usa(porta(m, id, 0, 0.1), 'Fechar à chave', 0, { r: 1.5, txt: 'Fecha a porta de casa à chave' }); m.obj(''); K.L.ve(cam, olha, 42, { livre: true }); ch.visible = true;
  await faz(m, pe, atan2(-n.x, -n.z), () => new Roda(ch, cf, n.clone().negate(), { cada: k => som(m, k < 3 ? 'o_fecho' : 'o_metal', 0.5) })); ch.visible = false; await chega(m, e, 1.15); doisA(m, e, { d: 2.5 }); await falas(m, [['dela', 'Temos uma chave, uma porta e nenhuma cadeira.'], [TU, 'Amanhã tratamos das cadeiras.']]); K.L.solta(); g.audio.success?.();
  if (!nossa) await C.assina(id, 'renda', m.d.renda, true); m.d.chave = 1; m.mod.esc.casa = id; g.save?.();
}
export const CASAS = [{ nome: 'O jornal das casas', faz: oJornal }, { nome: 'A visita', faz: aVisita }, { nome: 'A chave', faz: aChave }];
