// «A criança», o quarto à espera: o berço do pai do Sô Adão sai de baixo do pano, vai de carrinha para casa, pinta-se a ponta dos pés e monta-se a dois,
// com o móbil de latas que o Dedé cortou. Medidas da sala da casa; o berço fica com a cabeça para norte e trabalha-se do lado de cá (oeste).
import * as THREE from 'three';
import { V, pede, sossego, traz } from '../cap1/cenas.js';
import { passeia } from '../missoes/luz_ajuda.js';
import { ADA, adao, diz, gente } from '../trilhos/comum.js';
import { agarra, cena, faz, passaMao, poeira, som } from './m1_comum.js';
import { NTU, TU, atras, berma, carrinha, dosBracos, elaArruma, elaPega, nosBracos, viagem } from './m2_comum.js';
import { dela, falas, nome, poePar, tx } from './m3_gente.js';
import { elaDesce } from './m3_mesa.js';
import { CHAVE_FENDAS, Aperta } from './quarto_pecas.js';
import { JORNAL } from './m4_pecas.js';
import { ALTO, chega, doisA, elaAbre, gestoDe, lugarV, naCasa, parEm, porta } from './m4_comum.js';
import { duro } from './m4_lar.js';
import { chaoDe, entram, ladoV, rumo } from './m4_mudanca.js';
import { CANTO_B, comeca, limpa, misto } from './m5_comum.js';
import { ARCO, Ampara, Berco, CAMA_B, DESENHO, Destapa, Embala, GANCHO, LADOS, LATA_T, MANTA_D, MOBIL, PANO_VELHO, PINCEL, PONTAS, Pinta, Poisa, UMA, UM_LADO } from './m5_pecas.js';
import { BERCO } from '../familia/bebe.js';
const { PI, sin, cos, hypot } = Math, NORTE = PI, SUL = 0, LESTE = PI / 2, OESTE = -PI / 2, CIMA = V(0, 1, 0), DEITADA = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -PI / 2);
const TINTAS_B = { sol: '#f2c230', peixe: '#2f8f9a', imbondeiro: '#4f8f3e' };
export const desenho = m => (DESENHO[m.mod.esc.berco] ? m.mod.esc.berco : 'sol');

// ---------- 1. O berço do Sô Adão ----------
// Onde vão as peças na caixa da carrinha, em metros dela
const NA_V = { pontas: [0.34, -0.95], lados: [-0.36, -1.9], cama: [0.08, -1.75] };
function carregada(m, v) { const M = cena(m).mob = { pontas: m.coisa(PONTAS, 0, 0, 0), lados: m.coisa(LADOS, 0, 0, 0), cama: m.coisa(CAMA_B, 0, 0, 0) }; v.mesh.updateMatrixWorld(true); for (const k in NA_V) { const o = M[k]; v.mesh.add(o); o.position.copy(v.mesh.worldToLocal(v.world(V(NA_V[k][0], v.S.bed[2] + 0.03, NA_V[k][1]), V()))); o.rotation.set(0, 0, 0); } return M; }
async function oBerco(m) {
  const K = cena(m), { q, L } = K, { g, p } = m, no = (x, y, z) => q.v(x, y, z), pt = (x, z) => ({ ...q.em(x, z), y: q.y }), w0 = q.yaw, id = await comeca(m), d0 = berma(m), d = { ...d0, x: d0.x + sin(d0.yaw) * 2.5, z: d0.z + cos(d0.yaw) * 2.5 }; let ad, nt, e, v, pano, M;
  await m.corta(['Uns meses depois da boda', 'O berço do Sô Adão'], () => {
    limpa(m); m.hora(8.4); const a = pt(1.05, 1.95); m.poeJogador(a.x, a.z, w0 + 2.5, q.y); v = carrinha(m, d); v.cenario = true; ad = adao(m, q, 2.85, 0.55, OESTE); ad.face = true; nt = gente(m, q, 'mama3', 3.45, 1.75, OESTE - 0.3, { nome: NTU }); nt.face = true; e = poePar(m, q, 0.3, 1.45, 2.2);
    const x = 1.65, z = -0.5; M = K.mob = {}; const poe = (f, x, y, z, w) => { const a = no(x, y, z); return m.coisa(f, a.x, a.y, a.z, { yaw: w0 + w }); }; M.cama = poe(CAMA_B, x, 0, z, LESTE); M.lados = poe(LADOS, x, 0.14, z - 0.15, LESTE); M.pontas = poe(PONTAS, x - 0.2, 0.113, z + 0.1, 0); pano = poe(PANO_VELHO, x, 0, z, 0); pano.material = pano.material.clone(); pano.material.side = THREE.DoubleSide;
  });
  const sos = sossego(m, pt(1.5, 1.2), 6); L.ve([-0.75, 1.75, 3.3], [1.9, 0.98, 0.55], 48, { livre: true, dura: 0.04 });
  await falas(m, [[ADA, 'Os dois juntos, e a esta hora? Ou é festa ou é dívida.'], ['dela', 'É festa. Conta tu.']]);
  await m.escolha('vem', ad, ADA, ['Conta lá, então.'], misto(m) ? [{ t: 'Vem aí um bebé!', v: 'barriga' }, { t: 'Vamos adoptar uma criança!', v: 'papeis' }] : [{ t: 'Vamos adoptar uma criança!', v: 'papeis' }, { t: 'Metemos os papéis. Vem aí gente pequena!', v: 'papeis' }]); delete m.d.modo;
  await falas(m, [[NTU, 'Aiué! Eu já sabia. Há dois meses que coso às escondidas.'], [ADA, 'Então chegou a vez dele.'], [TU, 'A vez de quem?'], [ADA, 'De quem está ali, debaixo do pano.']]); L.solta();
  await m.usa(pt(1.65, 0.28), 'Puxar o pano', 0, { r: 1.1, txt: 'Puxa o pano velho, entre as duas portas' }); m.obj(''); L.ve([-0.35, 1.5, 1.95], [1.65, 0.5, -0.4], 46, { livre: true, dura: 0.5 });
  await faz(m, pt(1.65, 0.28), w0 + NORTE, () => new Destapa(pano, { ao: () => { const a = no(1.65, 0.5, -0.3); poeira(m, a.x, a.y, a.z, 9, 0.5); som(m, 'o_pano', 0.5); } })); m.tiraCoisa(pano);
  await falas(m, [[ADA, 'Foi o meu pai que o fez. Já embalou três gerações.'], [TU, 'E nenhuma se queixou?'], [ADA, 'Queixaram-se todas. Mas dormiram.'], [NTU, 'Falta a manta. É samakaka, para aquecer com respeito.']]); L.solta();
  // A manta passa da mão de quem a coseu
  await m.usa(nt, 'Receber a manta', 0, { r: 2.2, alt: 1.5, txt: 'Recebe a manta das mãos da Mana Ntumba' }); m.obj(''); const mt = m.coisa(MANTA_D, 0, -50, 0); mt.visible = false; await chega(m, nt); doisA(m, nt); await passaMao(m, nt, mt, { pe: 0.02 }); m.tiraCoisa(mt); som(m, 'o_pano', 0.4); await m.fala(TU, 'Mana Ntumba, assim quem chora sou eu.'); L.solta(); nt.face = true;
  // As três cargas para a carrinha
  diz(m, e, 'Eu levo os lados. Tu levas as pontas.', 3); await agarra(m, M.pontas, pt(1.45, 0.3), 'Pegar nas pontas', 'Pega nas duas pontas do berço, que vão atadas', w0 + NORTE); sos(); const sai = q.p(2, 5.1), ent = q.p(2, 2.9), ao = (x, z) => chaoDe(v, x, z), g0 = q.em(2, 5.4), P0 = ao(0, v.S.bed[0] - 1.4), longe = d0.longe || hypot(g0.x - P0.x, g0.z - P0.z) > 16;
  if (longe) {
    await m.vai(q.em(2, 2.7), { txt: 'Leva as pontas do berço até ao portão', r: 1.1, pe: true, y: q.y }); m.obj('');
    await m.corta(d0.longe ? ['Do outro lado da baía', 'A chata trouxe tudo'] : ['Ao fundo da rua', 'A carrinha não cabia no beco'], () => { const o = dosBracos(m), a = ao(0.2, v.S.bed[0] - 1.9), b = ao(-ladoV(v) - 1.5, 0.3); m.poeJogador(a.x, a.z, rumo(v)); for (const k of ['lados', 'cama']) m.tiraCoisa(M[k]); const N = carregada(m, v); m.tiraCoisa(N.pontas); N.pontas = o; nosBracos(m, o); e.chao = undefined; e.pos.set(b.x, m.chao(b.x, b.z), b.z); e.yaw = rumo(v) + PI / 2; e.face = true; M = N; });
  } else m.junto((async () => { await elaPega(m, e, M.lados, pt(1.95, 0.32), [q.p(1.1, 1.0)], w0 + NORTE); e.chao = undefined; const a = ao(-ladoV(v) - 1.7, v.S.bed[0] - 1.6), b = ao(-ladoV(v) - 1.5, 0.3); await elaArruma(m, e, M.lados, v, [ent, sai, [a.x, a.z]], NA_V.lados[0]); await passeia(m, e, [[a.x, a.z], [b.x, b.z]], 1.5); e.face = true; M.foi = 1; })());
  await m.guarda(v, { texto: 'Pôr as pontas na carrinha', txt: 'Põe as pontas na caixa da carrinha', r: 1.5, dentro: { lado: NA_V.pontas[0], z: NA_V.pontas[1] } }); m.obj(''); som(m, 'd_bate', 0.2);
  if (!longe) { await agarra(m, M.cama, pt(1.65, 0.3), 'Pegar no fundo do berço', 'Falta o fundo, com o colchão: vai buscá-lo', w0 + NORTE); await m.guarda(v, { texto: 'Pôr o fundo na carrinha', txt: 'Põe o fundo na carrinha', r: 1.5, dentro: { lado: NA_V.cama[0], z: NA_V.cama[1] } }); m.obj(''); if (!M.foi) { m.obj(`Espera por ${nome(m)}`); let t = 0; await m.espera(dt => M.foi || (t += dt || 0) > 30); m.obj(''); } }
  ad.face = nt.face = true; await entram(m, v, e);
  const J = { barriga: [[nome(m), 'Já pensaste no nome?'], [TU, 'Já. Em sete.'], [nome(m), 'É uma criança, não é uma equipa.'], [TU, 'Então em cinco, e dois suplentes.']], papeis: [[nome(m), 'E se no papel a letra não se percebe?'], [TU, 'Passei a limpo três vezes.'], [nome(m), 'Ouviste o que disseram? Pode ser a qualquer hora.'], [TU, 'Eu já durmo de sapatos.']] }[m.mod.esc.vem === 'barriga' ? 'barriga' : 'papeis'];
  await viagem(m, v, lugarV(m, id), { txt: 'Leva o berço para casa, devagar nos buracos', corte: ['Daí a pouco', 'À porta de casa'], falas: J }); m.d.carga = 1;
}

// ---------- 2. O canto da criança ----------
const preparaCanto = async m => { const K = cena(m), id = await comeca(m), d = lugarV(m, id); limpa(m); m.hora(9.6); const v = carrinha(m, d); v.cenario = true; carregada(m, v); const W = ladoV(v), a = chaoDe(v, W + 1.0, 0.2), b = chaoDe(v, -W - 1.5, 0.9); m.poeJogador(a.x, a.z, rumo(v) + PI); poePar(m, null, b.x, b.z, rumo(v) + 2.4); };
// O berço acabado, com o desenho, o móbil e um corpo duro à volta
export function bercoPronto(m, H) { const K = cena(m), c = CANTO_B[H.id].c, a = H.q.v(c[0], 0, c[1]); if (K.b) return K.b; const B = K.b = new Berco(m, a, 0); B.poe(BERCO); for (const f of DESENHO[desenho(m)]) B.poe(f, 0, 0.42, 0.471); B.poe(ARCO); B.mobil = B.poe(MOBIL, ...GANCHO); K.dB = duro(m, a, 0, 0.5, 0.9, 0.92); return B; }
async function oCanto(m) {
  const K = cena(m), { L: LR } = K, { g, p } = m, id = await comeca(m), C = CANTO_B[id], [cx, cz] = C.c, v = K.v, M = K.mob, ao = (x, z) => chaoDe(v, x, z), W = ladoV(v), bz = v.S.bed[0]; if (p.car === v) await m.sai('Sai da carrinha'); v.cenario = true; v.ctl.hand = 1; let e = K.par && !K.par.gone && !K.lugar ? K.par : await elaDesce(m, v); LR.solta(); m.hora(10);
  // Lá fora: a porta abre-se, e cada um leva uma carga
  const t0 = atras(v, NA_V.lados[0]), volta = ao(-W - 0.9, bz - 0.9), esp = porta(m, id, 1.1, 2.0); m.junto(dela(m, 'Eu abro a porta e levo os lados.')); const J1 = { on: true }; m.junto((async () => { await elaAbre(m, id, e, [volta.x, volta.z]); const x = e; if (!J1.on || x.gone) return; await elaPega(m, x, M.lados, t0, [], rumo(v)); if (J1.on && !x.gone) await passeia(m, x, [[volta.x, volta.z], [esp.x, esp.z]], 1.35, esp.yaw + PI); })());
  await m.tira(v, M.pontas, { texto: 'Tirar as pontas', txt: 'Tira as pontas do berço da carrinha, por trás', r: 1.5, dentro: { lado: NA_V.pontas[0] } }); await m.usa(porta(m, id, 0, 1.3), 'Entrar', 0, { r: 1.05, txt: 'Leva as pontas do berço para dentro' }); m.obj('');
  const X = { p: [cx - 0.85, cz + 0.97], tras: cz + 0.97 + 0.36 }; let H, A, B, lat, pin;
  await m.corta(null, async () => { J1.on = false; const o = dosBracos(m); K.porta?.tira(); H = await naCasa(m, id); nosBracos(m, o); const c = C.entra; e = parEm(m, H, c[0] + (id === 'prenda' ? 0.9 : -0.9), c[1] - 0.6, NORTE); e.face = false; g.scene.attach(M.lados); traz(m, e, M.lados, 1); const a = H.q.em(X.p[0], X.p[1] - 0.42), b = H.q.em(X.p[0] + 0.52, X.p[1] - 0.05); m.coisa(JORNAL, a.x, ALTO + 0.002, a.z, { yaw: 0.06 }); lat = m.coisa(LATA_T(TINTAS_B.sol), b.x, ALTO, b.z); pin = m.coisa(PINCEL, b.x, ALTO + 0.06, b.z); pin.rotation.z = 0.35; });
  const { q, L } = H, vu = (x, y, z) => q.v(cx + x, y, cz + z), pu = (x, z) => ({ ...q.em(cx + x, cz + z), y: q.y }), via = L => L.map(a => q.p(...a)), E = {}, oz = X.p[1] - cz, ox = X.p[0] - cx, ve = (o = {}) => L.ve(o => o.copy(vu(-1.55, 1.72, 1.95)), o => o.copy(vu(0, 0.5, 0.1)), 46, { dura: 0.7, livre: true, ...o }), veP = () => L.ve(o => o.copy(vu(ox - 1.15, 1.45, oz - 1.25)), o => o.copy(vu(ox, 0.22, oz - 0.2)), 46, { dura: 0.7, livre: true });
  // A outra pessoa pousa os lados, pergunta pelo desenho, vai buscar o fundo e volta
  m.junto((async () => { await passeia(m, e, via([...C.lados.via, C.lados.pe]), 1.4, OESTE); const o = M.lados; o.dono = null; if (e.leva === o) e.leva = null; const a = q.v(C.lados.c[0], 0.002, C.lados.c[1]); await gestoDe(m, e, new Poisa(o, a, { larg: 0.24, pega: V(0, 0.35, 0), baixo: 0.9, aoLargar: () => som(m, 'd_bate', 0.16, a) })); E.lados0 = 1; e.face = true; })());
  await m.usa(pu(ox, oz + 0.36), 'Pousar as pontas', 0, { r: 1.0, txt: 'Pousa as pontas em cima do jornal' }); m.obj(''); veP(); await faz(m, pu(ox, oz + 0.36), NORTE, () => new Poisa(dosBracos(m), vu(ox, 0.04, oz), { q: DEITADA, pega: V(0, 0.3, 0), larg: 0.22, seg: 2.8, baixo: 0.9, dobra: 0.4, aoLargar: () => som(m, 'd_bate', 0.22) }));
  // Desatadas, são duas: a de cima passa para o lado
  await pede(m, 'atilho', 'Desatar as pontas'); { const a = vu(ox, 0.022, oz), b = vu(ox, 0.092, oz); m.tiraCoisa(M.pontas); A = m.coisa(UMA, a.x, a.y, a.z); B = m.coisa(UMA, b.x, b.y, b.z); A.quaternion.copy(DEITADA); B.quaternion.copy(DEITADA); som(m, 'o_pano', 0.4); await faz(m, pu(ox - 0.28, oz + 0.4), NORTE, () => new Poisa(B, vu(ox - 0.62, 0.022, oz), { q: DEITADA, pega: V(0, 0.2, 0), larg: 0.2, alto: 0.16, baixo: 0.95, dobra: 0.42, aoLargar: () => som(m, 'd_bate', 0.16) })); }
  if (!E.lados0) await m.espera(() => E.lados0); await m.escolha('berco', e, nome(m), ['Ao pé dos pés vai um desenho. Qual?'], [{ t: 'Um sol, para acordar bem', v: 'sol' }, { t: 'Um peixe, para sonhar com o mar', v: 'peixe' }, { t: 'Um imbondeiro, para crescer forte', v: 'imbondeiro' }]); const qual = desenho(m);
  m.junto((async () => {
    diz(m, e, 'Pinta tu. Eu vou buscar o fundo.', 2.4); await passeia(m, e, via([...[...C.lados.via].reverse(), C.entra]), 1.7); g.audio.porta?.('madeiraAbre', e.pos.x, ALTO + 1, e.pos.z); m.some(e); K.par = null; await m.dorme(6); g.scene.attach(M.cama); e = parEm(m, H, C.entra[0], C.entra[1], NORTE); e.face = false; traz(m, e, M.cama, 1); await passeia(m, e, via([...C.cama.via, C.cama.pe]), 1.35, C.cama.rumo); const o = M.cama, a = q.v(C.cama.c[0], 0.002, C.cama.c[1]); o.dono = null; if (e.leva === o) e.leva = null; await gestoDe(m, e, new Poisa(o, a, { larg: 0.24, pega: V(C.cama.rumo > 0 ? -0.2 : 0.2, 0.05, 0), baixo: 0.95, dobra: 0.4, aoLargar: () => som(m, 'd_bate', 0.2, a) })); E.cama = 1; e.face = true;
  })());
  // O pincel: quatro demãos, e o desenho aparece
  lat.geometry.dispose(); lat.geometry = m.coisa(LATA_T(TINTAS_B[qual]), 0, -50, 0).geometry; const T = DESENHO[qual].map(f => { const o = m.coisa(f, 0, 0, 0); A.add(o); o.position.set(0, 0.42, 0.02); o.rotation.set(0, 0, 0); o.visible = false; return o; }); veP(); await pede(m, 'pinta', 'Pintar o desenho'); pin.rotation.set(0, 0, 0);
  await faz(m, pu(ox, oz + 0.3), NORTE, () => new Pinta(pin, vu(ox, 0.042, oz - 0.42), V(1, 0, 0), V(0, 0, -1), CIMA, { seg: 7, cada: i => { T[i].visible = true; som(m, 'cerdas', 0.2); } })); { const b = vu(ox + 0.52, 0.06, oz - 0.05); pin.position.copy(b); pin.rotation.set(0, 0, 0.35); pin.visible = true; } g.audio.success?.(); await m.fala(TU, { sol: 'Ficou com cara de quem já dormiu.', peixe: 'É um carapau. Um carapau com sono.', imbondeiro: 'Até múcuas tem. Já há fruta em casa.' }[qual]); L.solta();
  // A cabeceira: quem joga. A ponta dos pés: a outra pessoa, que a segura até haver lados
  await agarra(m, B, pu(ox - 0.62, oz + 0.38), 'Pegar na cabeceira', 'Pega na outra ponta: é a da cabeça', NORTE);
  m.junto((async () => {
    await m.espera(() => E.cama); e.face = false; await passeia(m, e, via(C.sul.slice(id === 'prenda' ? 0 : -2, -1)), 1.5); await elaPega(m, e, A, pu(ox + 0.1, oz + 0.38), [], NORTE); const s = pu(0, 0.98); await passeia(m, e, [[s.x, s.z]], 1.1, NORTE); A.dono = null; if (e.leva === A) e.leva = null; await gestoDe(m, e, new Poisa(A, vu(0, 0, 0.45), { pega: V(0, 0.6, 0), baixo: 0.55, aoLargar: () => som(m, 'd_bate', 0.16, A) }));
    const am = new Ampara(vu(0, 0.605, 0.45)); E.segura = 1; const w = gestoDe(m, e, am, 900); await m.espera(() => E.lados); am.fim = true; await w; const fe = m.coisa(CHAVE_FENDAS, 0, -50, 0); for (const s of [1, -1]) { const a = pu(s * 0.2, 0.97); await passeia(m, e, [[a.x, a.z]], 1.1, NORTE); await gestoDe(m, e, new Aperta(fe, vu(s * 0.22, 0.5, 0.475), V(0, 0, -1), { seg: 2.3, cada: () => som(m, 'o_tique', 0.2, A) })); } m.tiraCoisa(fe); E.paraf = 1;
    // Falta o que veio do Dedé: está à porta
    diz(m, e, 'Falta uma coisa. Não saias daí!', 2.4); await passeia(m, e, via([...C.sai, C.entra]), 1.8); m.some(e); K.par = null; await m.dorme(4); const o = K.arco = m.coisa(g => { ARCO(g); g.m = new THREE.Matrix4().makeTranslation(...GANCHO); MOBIL(g); g.m = null; }, 0, 0, 0); o.geometry.translate(0, -0.85, 0.486); e = parEm(m, H, C.entra[0], C.entra[1], NORTE); e.face = false; traz(m, e, o, 1); await passeia(m, e, via(C.sul.slice(0, -1)), 1.5); E.movel = 1;
  })());
  await m.usa(pu(-0.1, 0.05), 'Pôr a cabeceira', 0, { r: 1.0, txt: 'Põe a cabeceira do lado da parede, a norte' }); m.obj(''); ve(); await faz(m, pu(0, 0.1), NORTE, () => new Poisa(dosBracos(m), vu(0, 0, -0.45), { pega: V(0, 0.6, 0), aoLargar: () => som(m, 'd_bate', 0.18) })); L.solta();
  // Os dois lados: primeiro o de lá, depois o de cá
  let lados; { const a = q.v(C.lados.c[0], 0.187, C.lados.c[1]); m.tiraCoisa(M.lados); lados = [0.03, -0.03].map(x => m.coisa(UM_LADO, a.x + x, a.y, a.z)); } const pe = { ...q.em(...C.lados.pe), y: q.y };
  for (const [i, lado] of [[0, 1], [1, -1]]) {
    await agarra(m, lados[i], pe, 'Pegar num lado', i ? 'Agora o lado de cá' : 'Pega num dos lados do berço', OESTE); if (!E.segura) { m.obj(`Espera que ${nome(m)} segure a outra ponta`); await m.espera(() => E.segura); }
    const a = pu(i ? -0.72 : -0.25, 0); await m.usa(a, 'Encaixar o lado', 0, { r: 0.95, txt: i ? 'Encaixa o lado de cá' : 'Encaixa o lado de lá entre as duas pontas' }); m.obj(''); ve(); await faz(m, a, LESTE, () => new Poisa(dosBracos(m), vu(lado * 0.25, 0.435, 0), { pega: V(0, 0.165, 0), larg: 0.2, aoLargar: () => som(m, 'd_bate', 0.2) })); if (!i) { await m.fala(nome(m), 'Encaixou à primeira. O pai dele sabia.'); await faz(m, pu(-0.75, 0), LESTE, () => ({ passo() { this.feito = true; } })); } L.solta();
  } E.lados = 1;
  ve(); const fm = m.coisa(CHAVE_FENDAS, 0, -50, 0); for (const s of [-1, 1]) { await pede(m, 'paraf' + s, s < 0 ? 'Apertar um parafuso' : 'Apertar o outro'); await faz(m, pu(-0.76, s * 0.4), LESTE, () => new Aperta(fm, vu(-0.275, 0.5, s * 0.44), V(1, 0, 0), { seg: 2.3, cada: () => som(m, 'o_tique', 0.25) })); } m.tiraCoisa(fm); L.solta();
  // O fundo entra por cima
  await agarra(m, M.cama, { ...q.em(...C.cama.pe), y: q.y }, 'Pegar no fundo', 'Vai buscar o fundo com o colchão', C.cama.rumo); await m.usa(pu(-0.74, 0), 'Pôr o fundo', 0, { r: 0.95, txt: 'Mete o fundo no berço, por cima' }); m.obj(''); ve(); await faz(m, pu(-0.7, 0), LESTE, () => new Poisa(dosBracos(m), vu(0, 0.245, 0), { pega: V(-0.2, 0.06, 0), larg: 0.24, seg: 3.2, porcima: 0.5, baixo: 0.55, dobra: 0.5, aoLargar: () => som(m, 'd_bate', 0.24) }));
  for (const o of [A, B, ...lados, M.cama]) m.tiraCoisa(o); for (const o of T) m.tiraCoisa(o); const R = K.b = new Berco(m, vu(0, 0, 0), 0); R.poe(BERCO); for (const f of DESENHO[qual]) R.poe(f, 0, 0.42, 0.471); K.dB = duro(m, vu(0, 0, 0), 0, 0.5, 0.9, 0.92);
  if (!E.movel) { m.obj(`Espera por ${nome(m)}`); await m.espera(() => E.movel); m.obj(''); }
  // O móbil de latas
  m.junto(dela(m, 'O Dedé mandou isto. Cortou-o de latas.')); await passeia(m, e, via(C.norte), 1.5, SUL); e.face = false; { const o = K.arco; o.dono = null; if (e.leva === o) e.leva = null; await gestoDe(m, e, new Poisa(o, vu(0, 0.85, -0.486), { larg: 0.1, seg: 2.8, baixo: 0.25, alto: 0.12, aoLargar: () => som(m, 'd_bate', 0.14, o) })); m.tiraCoisa(o); } R.poe(ARCO); R.mobil = R.poe(MOBIL, ...GANCHO); R.toca(0.16); e.face = true;
  await falas(m, [[TU, 'Um candongueiro?'], ['dela', 'É a primeira palavra que vai aprender.']]); await pede(m, 'embala', 'Dar um toque no berço');
  await faz(m, pu(-0.72, 0.05), LESTE, () => { const o = new Embala(R, { baixo: 0.35 }); let t = 0, n = 0; const f = o.passo.bind(o); o.passo = (b, dt) => { t += dt; if (t > 0.9 + n * 2.1 && n < 2) { n++; R.toca(0.42); som(m, 'o_tique', 0.12); } if (t > 4.6) o.fim = true; f(b, dt); }; return o; });
  await falas(m, [['dela', 'Não range.'], [TU, 'Range. Mas range afinado.'], ['dela', 'Agora só falta quem durma.'], [TU, 'E quem nos deixe dormir.']]); m.n.m.gente.mom.dispara(tx(m, 'O berço à espera'), 2.6); await m.dorme(2.2); L.solta(); m.d.quarto = 1;
}
export const QUARTO_B = [{ nome: 'O berço do Sô Adão', faz: oBerco }, { nome: 'O canto da criança', prepara: preparaCanto, faz: oCanto }];
