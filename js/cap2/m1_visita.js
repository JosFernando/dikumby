// Capítulo 2, missão 1: «Hora da visita». Enche-se a marmita à mesa da Mamã Joaquina, leva-se ao colo no candongueiro, espera-se na fila
// da Comarca, passa-se na revista, fala-se com a Lueji pelo vidro e, no fim, contam-se as voltas do guarda na rua de trás. Nada se salta:
// a comida vê-se ir do tacho para a lata, e as horas passam no céu com quem joga sentado. Pontos do quintal como em js/mod/quintal.js.
import * as THREE from 'three';
import { GB } from '../geo.js';
import { mao, maoLivre } from '../gente/maos.js';
import { gesto } from '../gente/gestos.js';
import { cenario as cozinha } from '../cap1/cozinha.js';
import { Boleia, Fita, Muda, Planos, Sono, V, guiado, pede, sentaPessoa, sossego, vaiPara } from '../cap1/cenas.js';
import { assina, chave, folha } from '../cap1/m3_pecas.js';
import { ALCA, ARMACAO, BOMBO, COMIDA, CONCHA, Concha, Frasco, GINDUNGO, HL, LATA, PANO, PINTAS, PRATO, TACHO_CALULU, TACHO_FUNGE, TAMPA, andar, bocado, despendura, jaNaMao, marmita, noColo, pega, pousa } from './marmita.js';
import { BANCA, BANCO, BARRIL, CHAO, FONE, MARCA, MESA, PORTA, RAQUETE, comarca } from './comarca.js';
import { ardor, prova } from '../missoes/provador.js';
import { POSE } from '../gente/poses.js';
import { diz, quintal, rua } from '../trilhos/comum.js';
import { comprometido } from '../missoes/golpe.js';
import { P0 } from '../missoes/fuga_sitios.js';
import { passeia, paraSala, semFone } from '../missoes/luz_ajuda.js';
import { clamp, lerp, smooth } from '../util.js';
import { naCela, naRua, ronda, vidro } from './m1_vidro.js';
const { sin, cos, atan2, hypot, PI, min, max, abs } = Math, JOA = 'Mamã Joaquina', MOT = 'Motorista', TU = 'Tu', BON = 'Guarda Bonifácio', TOM = 'Guarda Tomás', FLO = 'Dona Florinda', CIMA = V(0, 1, 0);
const amor = m => m.escolheu('par') === 'amor' && !comprometido(m.n);

// ---------- A mesa posta ----------
// Tudo ao alcance de quem está sentado: a fila das latas à frente, os tachos logo atrás, o prato do bombô do lado da Mamã
const T = 0.7495, FR = [-1.83, 1.62], POS = { A: [-1.66, 1.62], B: [-1.49, 1.62], C: [-1.95, 1.3], funge: [-1.72, 1.355], calulu: [-1.46, 1.355], prato: [-1.83, 1.05], frasco: [-1.35, 1.6], tampa: [-2.0, 1.62] };
// A cozinha do quintal com a mesa posta: está lá desde que a Mamã está, e as peças são as mesmas que depois se usam
export function cenario(g) {
  const C = cozinha(g), q = g.n.m.quintal.meu, L = [], poe = (f, [x, z], y, w = 0, M = g.M.prop) => { const b = new GB(); f(b); const o = new THREE.Mesh(b.build(), M); o.position.copy(q.v(x, y, z)); o.rotation.y = q.yaw + w; o.castShadow = o.receiveShadow = true; g.scene.add(o); L.push(o); return o; }, P = {};
  P.pano = poe(PANO, [-1.7, 1.35], 0.7425); P.armacao = poe(ARMACAO, FR, T, PI / 2); P.tampa = poe(TAMPA, POS.tampa, T - andar(3) + 0.036); P.funge = poe(TACHO_FUNGE, POS.funge, T, PI / 2); P.calulu = poe(TACHO_CALULU, POS.calulu, T, PI / 2); P.prato = poe(PRATO, POS.prato, T); P.frasco = poe(GINDUNGO, POS.frasco, T + 0.05);
  P.latas = ['A', 'C', 'B'].map((k, i) => poe(LATA(i), POS[k], T)); P.comida = [COMIDA[0], null, COMIDA[2]].map((f, i) => { if (!f) return null; const o = poe(f, [0, 0], 0); g.scene.remove(o); P.latas[i].add(o); o.position.set(0, 0.011, 0); o.rotation.y = 0; o.visible = false; return o; }); P.pintas = poe(PINTAS, [0, 0], 0); g.scene.remove(P.pintas); P.latas[2].add(P.pintas); P.pintas.position.set(0, 0.011, 0); P.pintas.rotation.y = 0; P.pintas.visible = false; P.bombo = [0, 1, 2].map(k => poe(BOMBO(k), POS.prato, T + 0.004));
  // As conchas descansam dentro dos tachos, com o cabo para a mão direita
  P.concha = ['funge', 'calulu'].map((k, i) => { const o = poe(CONCHA(!i), POS[k], T + 0.088); const d = V(0.5, 0.72, 0.46).normalize().applyAxisAngle(V(0, 1, 0), q.yaw); o.quaternion.setFromUnitVectors(V(0, 1, 0), d); return o; });
  const tira = C.tira; C.P = P; C.tira = () => { tira(); for (const o of L) { o.removeFromParent(); o.geometry.dispose(); } }; return C;
}
export const cena = m => m.cap ||= (() => { const q = quintal(m); if (m.g.sky.weather !== 'limpo') m.tempo('limpo'); return { q, L: new Planos(m, q), S: new Sono(m), get C() { return m.q.monta ||= cenario(m.g); } }; })();
const joaquina = m => { const K = cena(m), q = K.q; if (K.e && !K.e.gone) return K.e; if (m.quem && !m.quem.gone) return K.e = m.quem; const a = q.em(-2.45, 0.42); return K.e = m.pessoa('mama5', a.x, a.z, q.yaw + 0.85, { nome: JOA, y: q.y }); };
const poeMe = (m, x, z, w) => { const q = cena(m).q, a = q.em(x, z); m.poeJogador(a.x, a.z, q.yaw + w, q.y); };

// ---------- 1. A marmita ----------
async function enche(m) {
  const K = cena(m), { q, L, S } = K, { g, p } = m, P = K.C.P, e = joaquina(m), em = (x, z) => { const a = q.em(x, z); return [a.x, a.z]; }, no = (x, y, z) => q.v(x, y, z), som = (a, v = 0.3) => g.audio.ruido?.(a, v), bate = (a, v = 0.16) => g.audio.golpe?.('chapa', v, a.x, a.y, a.z);
  const calma = sossego(m, q.em(-1.7, 1.35), 5); L.segue([0.45, 1.9, -0.55], 52); m.junto(m.fala(JOA, 'Senta-te. Eu mando e tu serves.')); let sentada = false; m.junto((async () => { e.gesto?.(0, 0); await passeia(m, e, [em(-2.12, 0.72), em(-1.74, 0.77)], 1.1, q.yaw); await sentaPessoa(m, e, q.em(-1.7, 0.55), q.yaw); sentada = true; })());
  const b = q.em(-1.7, 2.15); await m.usa({ x: b.x, y: q.y, z: b.z }, 'Sentar à mesa', 0, { r: 1.35, alt: 1, txt: 'Senta-te à mesa' }); m.obj(''); const [lx] = q.local(p.pos.x, p.pos.z), lado = lx > -1.7 ? 1 : -1, pp = q.em(-1.7 + lado * 0.46, 2.16);
  // As mãos de cada um: o que K.u (quem joga) ou K.v (a Mamã) estiver a fazer
  const fp = new Fita(), fe = new Fita(), PC = V(), EC = V(), OB = V(); let fl = 0, mira = null; m.noFim(() => { K.u = K.v = null; e.aposPose = null; if (e.gone) return; const a = q.em(-2.45, 0.42); e.senta = 0; e.gesto?.(0, 0); e.pos.x = a.x; e.pos.z = a.z; });
  L.ve([0.55, 1.35, 1.62], [-1.7, 0.86, 1.4], 42, { ate: [0.2, 1.3, 1.7], seg: 12 }); await S.senta({ x: b.x, z: b.z, y: q.y, h: 0.44, yaw: q.yaw + PI, px: pp.x, pz: pp.z }, (bo, dt) => { fp.passo(bo, dt, K.u ? mira : EC.y ? EC : null); K.u?.passo(bo, dt); }); await m.espera(() => sentada);
  e.aposPose = (bo, dt) => { bo.bones[4].getWorldPosition(EC); p.b.bones[4].getWorldPosition(PC); fe.passo(bo, dt, K.v || K.u ? mira || PC : PC, fl); K.v?.passo(bo, dt); };
  const falas = async X => { fl = 1; try { await m.falas(X); } finally { fl = 0; } }, acaba = async k => { let t = 0; await m.espera(dt => { t += dt || 0; if (k === 'v' && t > 0.3 && (!e._b || !e.visto)) K.v?.passo(e._b || e.b, dt || 0); return !K[k] || K[k].feito || t > 14; }); K[k] = null; }, olha = o => { mira = OB.copy(o.position || o).setY((o.position || o).y + 0.06); };
  const usa = async (id, txt, alvo, faz) => { await pede(m, id, txt); olha(alvo); K.u = faz(); await acaba('u'); }, outra = async faz => { K.v = faz(); await acaba('v'); };
  const face = () => L.ve([-1.02, 1.3, 2.62], [-1.68, 0.97, 0.55], 29, { ate: [-1.08, 1.27, 2.5], seg: 9 }), serve = (k = 0) => L.ve([-0.5 - k * 0.06, 1.42, 0.62], [-1.66, 0.94, 1.66], 41, { ate: [-0.6 - k * 0.06, 1.38, 0.7], seg: 9 }), perto = () => L.ve([-0.84, 1.44, 0.74], [-1.74, 0.96, 1.72], 41, { ate: [-0.92, 1.4, 0.8], seg: 8 });
  const conchada = (i, tacho, vezes) => { const c = P.concha[i ? 1 : 0], lata = P.latas[i], f = P.comida[i], t = P[tacho].position; return new Concha(c, bocado(m, i), V(t.x, t.y + 0.075, t.z), V(lata.position.x, lata.position.y + HL + 0.03, lata.position.z), { vezes, servir: k => { f.visible = k > 0.02; f.scale.y = max(0.02, k); }, som: () => som(i ? 'o_agua' : 'o_come', 0.22) }); };
  face(); await falas([[JOA, 'Três latas: funge em baixo, bombô no meio.'], [JOA, 'E o calulu em cima, que é quem manda.']]);
  serve(); m.junto(m.dorme(1.6).then(() => falas([[JOA, 'Devagar. O funge não gosta de pressa.']]))); await usa('funge', 'Pôr o funge', P.latas[0], () => conchada(0, 'funge', 3)); await m.dorme(0.3);
  serve(1); m.junto(m.dorme(1.6).then(() => falas([[JOA, 'Tira do fundo, que o peixe está em baixo.']]))); await usa('calulu', 'Pôr o calulu', P.latas[2], () => conchada(2, 'calulu', 3)); await m.dorme(0.2);
  // O bombô é ela que o põe, à mão, três mãos-cheias
  L.ve([-0.72, 1.3, 1.98], [-1.86, 0.84, 1.1], 36, { ate: [-0.8, 1.27, 1.92], seg: 8 }); m.junto(falas([[JOA, 'O bombô é comigo.']])); olha(P.latas[1]); for (let k = 0; k < 3; k++) { const o = P.bombo[k], l = P.latas[1].position; await outra(() => new Muda(o, V(l.x, l.y + 0.011, l.z), { seg: 1.35, alto: 0.15, topo: 0.055, dobra: 0.34, aoLargar: () => som('o_come', 0.18) })); P.latas[1].attach(o); }
  face(); const r = await m.escolha('marmita', e, JOA, ['E o gindungo? Quanto?'], [{ t: 'Na conta certa.', v: 'calma' }, { t: 'Até ao céu!', v: 'fogo' }]); await falas([[JOA, r === 'fogo' ? 'Aiué! Vais pôr aquela prisão a chorar.' : 'Isso. É para comer, não é para castigar.']]);
  serve(1); let n = 0; const tot = r === 'fogo' ? 22 : 7; await usa('gindungo', 'Deitar o gindungo', P.latas[2], () => new Frasco(P.frasco, V(P.latas[2].position.x, P.latas[2].position.y + HL, P.latas[2].position.z), { seg: r === 'fogo' ? 2.6 : 0.8, cai: () => { n++; P.pintas.visible = true; P.pintas.scale.set(min(1, 0.35 + n / tot), 1, min(1, 0.35 + n / tot)); som('o_tique', 0.18); } }));
  // Empilhar: a de baixo, a do meio com a mão esquerda, a de cima; e a tampa com a asa
  perto(); await pede(m, 'pilha', 'Empilhar as latas'); const f = P.armacao.position, sobe = (i, lado) => new Muda(P.latas[i], V(f.x, f.y + andar(i), f.z), { seg: 1.75, alto: 0.1 + i * 0.05, topo: HL + 0.02, dobra: lado === 'E' ? 0.42 : 0.24, lado, aoLargar: () => bate(f) }); for (const [i, l] of [[0, 'D'], [1, 'E'], [2, 'D']]) { olha(P.latas[i]); K.u = sobe(i, l); await acaba('u'); }
  await usa('tampa', 'Fechar a marmita', P.armacao, () => new Muda(P.tampa, V(f.x, f.y, f.z), { seg: 1.9, alto: 0.3, topo: ALCA + 0.02, dobra: 0.24, lado: 'E', aoLargar: () => { som('o_fecho', 0.5); bate(f, 0.1); } })); const M = K.M = marmita(m, f.x, f.y, f.z, q.yaw + PI / 2); for (const o of [...P.latas, P.armacao, P.tampa]) o.visible = false;
  face(); await falas([[JOA, 'Leva direitinha, que o calulu entorna.'], [JOA, 'E diz-lhe que a cama dela está feita.']]); L.segue([1.0, 1.75, 1.0], 48); await pede(m, 'levanta', 'Levantar da mesa'); await S.levanta(); await pega(m, M, { texto: 'Pegar na marmita', txt: 'Pega na marmita pela asa', r: 1.5 }); L.solta(); p.cam.t = null; calma(); leva(m, M);
}
// A marmita vai na mão; em qualquer carro ou barco passa para o colo, e volta à mão quando se sai
function leva(m, M) {
  const K = cena(m), { g, p } = m; K.M = M; if (K.segue) return; K.segue = 1; let t = 0;
  m.junto(m.espera(dt => {
    const M = K.M; if (!M || K.pousada) return false; const v = p.car, na = !!M.colo; if (!v && na) { if (p.emb && !p.emb.saiu && p.st !== 'foot') return false; M.colo = null; jaNaMao(m, M); return false; } if (!v || na) { t = 0; return false; } t += dt || 0; if (t < 0.5 || p.b.root.parent === null) return false;
    if (m.peso?.m === M) { despendura(m, M); m.peso = null; } noColo(M, p.b, v); M.colo = v; return false;
  }));
}

// ---------- 2. O candongueiro ----------
const COMARCA = { x: 1262, z: -586 };
async function boleia(m) {
  const K = cena(m), { g, p } = m, L = K.L, s = rua(m, K.q), alvo = { x: s.passeio.x, z: s.passeio.z }; if (s.longe) await m.vai(alvo.x, alvo.z, { r: 12, txt: 'Atravessa de chata até Corimba' }); let Bo = null;
  const nova = () => { const B = new Boleia(m, { tipo: 'candongo', cor: '#2b78bd', look: 'lotad', nome: MOT, convite: 'Entrar no candongueiro' }), nv = (x, y, z) => o => { const v = B.v; v.world(o.set(x, 0, z), o); o.y = v.pos.y + y; return o; }; B.aoChegar = () => m.junto(m.fala(MOT, 'Viana! Catete! Há lugar!')); B.vista = q => { L.ve(nv(-3.5, 1.55, q === 'sobe' ? 3.5 : 3.9), nv(-0.85, 0.95, 0.35), 46, { ate: nv(-3.0, 1.5, q === 'sobe' ? 3.0 : 4.2), seg: 3, dura: 0.6 }); if (q === 'desce') m.junto(m.dorme(2.1).then(() => { L.solta(); p.cam.t = null; })); }; return B; };
  for (;;) { Bo = K.B = nova(); m.junto(Bo.espera(alvo)); let ja = null; await m.espera(() => { if (Bo.perdeu) return true; const ca = Bo.st === 'espera'; if (ca !== ja) { ja = ca; m.obj(ca ? 'Entra no candongueiro' : 'Apanha um candongueiro no passeio'); } const a = ca ? Bo.v.pos : alvo; m.marcaEm(ca ? Bo.v : { x: a.x, y: m.chao(a.x, a.z), z: a.z }, ca ? 2.4 : 1.2, ca ? 3 : 2); g.setRoute(a.x, a.z, true); return !!Bo.dentro; }); m.semMarca(); if (Bo.dentro) break; }
  m.obj(''); const v = Bo.v; await m.dorme(1.3); Bo.fechaPorta(); await m.dorme(0.9); L.solta(); if (!Bo.parte(COMARCA)) m.falha('O candongueiro não encontrou caminho'); await m.dorme(1.2); const H = V(); p.b.bones[0].getWorldPosition(H); v.local(H, H); /* de dentro: quem viaja, com a marmita ao colo */
  await m.cena([
    { de: [3.4, 1.7, 7.4], ate: [0.7, 1.6, 4.2], olha: [0.05, 1.25, 0.6], fov: 42, fala: [MOT, 'Xé! Quem é que traz calulu?'] },
    { de: [H.x * -1.15, 1.5, H.z + 0.5], ate: [H.x * -1.05, 1.47, H.z + 0.6], olha: [H.x, 1.1, H.z + 0.06], fov: 60, fala: [TU, amor(m) ? 'É para o meu amor, na Comarca.' : 'É para uma amiga, na Comarca.'] },
    { de: [2.5, 1.5, 1.7], ate: [2.2, 1.45, 1.35], olha: [0.4, 1.28, 0.95], fov: 38, fala: [MOT, 'Então abre a janela, que eu estou em jejum.'] },
  ], { base: v }); m.obj('Segura bem a marmita até à Comarca');
  const falas = [[760, [[MOT, 'Na Comarca, quem leva comida passa à frente.']]], [420, [[MOT, 'O meu cunhado esteve lá dois meses.'], [TU, 'E comia bem?'], [MOT, 'Saiu de lá com duas dietas.']]], [60, [[MOT, 'Comarca! Quem desce, desce.'], [MOT, 'Quem fica, fica.']]]];
  await m.espera(() => { if (Bo.st === 'chegou' || Bo.st === 'saiu' || Bo.st === 'fim') return true; if (falas.length && Bo.falta < falas[0][0] && !Bo.pulo) { const [, X] = falas.shift(); if (!(Bo.falta < falas[0]?.[0])) m.junto(m.falas(X)); } if (Bo.falta > 120 && m.n.accao('cap:salta', 'Adiantar caminho', { d: 0.5, tecla: 'G', sempre: true })) m.junto(Bo.salta()); return false; }); if (Bo.perdeu) m.falha('O candongueiro ficou pelo caminho');
  if (Bo.st === 'chegou') { m.obj('Sai do candongueiro'); await m.espera(() => Bo.st === 'saiu' || Bo.st === 'fim'); } m.obj('');
}

// ---------- 3. A fila ----------
const QC = { y: CHAO, yaw: 0, p: (x, z) => [x, z] }, Y = CHAO; export const praca = m => cena(m).LC ||= new Planos(m, QC);
const ESPERA = [['func2', 1251.5, -597.0, 2.2], ['zunga5', 1250.5, -598.5, 1.6], ['kotae', 1249.5, -597.1, 1.9]], FILA = [[1253.3, -599.75], [1253.25, -598.45], [1253.35, -597.25]];
// A mesa, a banca e os dois guardas. Cada um fica no seu posto até ao fim da missão
export function guardas(m) { const K = cena(m); K.X ||= comarca(m); if (!K.bon || K.bon.gone) K.bon = m.pessoa('policia', MESA.x, MESA.z - 0.6, 0, { nome: BON, face: false }); if (!K.tom || K.tom.gone) K.tom = m.pessoa('policia', BANCA.x, BANCA.z - 0.72, 0, { nome: TOM, face: false, set: { variante: 1 } }); m.semPolicia(); return K; }
function povo(m) { const K = cena(m); if (!K.fila) K.fila = ESPERA.map(([l, x, z, w]) => m.pessoa(l, x, z, w, { face: false, set: { semCesto: true } })); if (!K.flo) { K.flo = m.pessoa('mama3', BANCO.x + 0.58, BANCO.z - 0.06, 0, { nome: FLO, face: false, set: { senta: 0.83 - BANCO.h } }); K.flo.gesto?.(POSE.senta, 1e9); } return K; }
// O corpo de alguém faz um gesto com princípio e fim. Longe da vista ninguém faz a pose: a coisa aparece logo no sítio
async function faz(m, e, u) { let t = 0; e.aposPose = (b, dt) => u.passo(b, dt); await m.espera(dt => { t += dt || 0; if (!u.feito && t > 0.8 && (!e._b || !e.visto)) { u.o?.position.copy(u.a); u.aoLargar?.(); u.feito = true; } return u.feito || e.gone || t > 9; }); e.aposPose = null; if (e._b) for (const l of ['E', 'D']) maoLivre(e._b, l); }
// Quem joga chega ao sítio, vira-se e faz os gestos uns a seguir aos outros
const faco = (m, a, yaw, L) => guiado(m, async G => { if (a) await vaiPara(m, G, a, yaw, 1.5, 3); for (const f of L) { const u = f(); let t = 0; G.apos = (b, dt) => u.passo(b, dt); await m.espera(dt => u.feito || (t += dt || 0) > 9); } });
export const larga = async (m, a, q) => { const K = cena(m); K.pousada = 1; await pousa(m, a, q); }, agarra = async (m, { ja, texto = 'Pegar na marmita', ...q } = {}) => { const K = cena(m); /* ja: já lá está ao pé, com a câmara parada num plano */ if (ja) await pede(m, 'asa', texto); await pega(m, K.M, ja ? q : { texto, txt: 'Pega na marmita', r: 1.7, ...q }); K.pousada = 0; };
async function fila(m) {
  const K = povo(guardas(m) && m), { g, p } = m, { S, bon, tom, flo } = K, L = praca(m), M = K.M, sky = g.sky, calma = sossego(m, { x: 1260, z: -600 }, 11); await m.usa(bon, 'Falar com o guarda', 0, { r: 2.6, alt: 1.8, txt: 'Fala com o guarda da mesa' }); m.obj(''); m.olha(bon, p);
  L.ve([1255.2, 1.6, -598.6], [1253.3, 1.28, -601.1], 42, { ate: [1254.95, 1.58, -598.85], seg: 7 }); await m.falas([[BON, 'A visita é às três. Nem um minuto antes.'], [TU, 'E onde é que eu espero?'], [BON, 'No banco. Como toda a gente.']]); L.solta(); p.cam.t = null; bon.yaw = 0;
  await m.usa({ x: 1268.8, y: Y, z: -600.3 }, 'Sentar no banco', 0, { r: 1.7, alt: 1, txt: 'Senta-te no banco até às três' }); m.obj(''); L.ve([1266.7, 1.34, -598.0], [1269.1, 0.86, -601], 42, { ate: [1267.1, 1.3, -598.4], seg: 30 }); await guiado(m, G => vaiPara(m, G, { x: 1268.62, z: -600.42 }, PI, 1.5, 3)); await larga(m, { x: 1268.3, y: Y + BANCO.h + 0.006, z: -601.04, yaw: PI / 2 }, { dobra: 0.55 });
  const f1 = new Fita(), f2 = new Fita(), HA = V(), HB = V(); let fl = ''; await S.senta({ x: 1268.92, z: BANCO.z - 0.06, y: Y, h: BANCO.h, yaw: 0, px: 1268.92, pz: -600.5 }, (b, dt) => { if (flo._b) flo._b.bones[4].getWorldPosition(HA); f1.passo(b, dt, fl && flo._b ? HA : null, fl === TU ? 1 : 0); }); flo.aposPose = (b, dt) => { p.b.bones[4].getWorldPosition(HB); f2.passo(b, dt, HB, fl === FLO ? 1 : 0); }; m.noFim(() => { if (!flo.gone) flo.aposPose = null; });
  // As horas passam no céu, devagar, enquanto se conversa
  const h0 = sky.hour, h1 = 14.9, tot = h0 > h1 && h0 < 18 ? 0 : ((h1 - h0) % 24 + 24) % 24; sky.so(); let u = 0, vai = 1, on = true; m.junto(m.espera(dt => { if (!on) return true; if (u < 1) { u = min(1, u + (dt || 0) * vai / 27); sky.hour = (h0 + tot * smooth(0, 1, u)) % 24; sky.envT += (dt || 0) * 3; } return false; }));
  const falas = async X => { for (const [quem, t] of X) { fl = quem; await m.fala(quem, t); } fl = ''; }, cara = () => L.ve([1267.75, 1.22, -599.35], [1269.5, 1.0, -601.05], 30, { ate: [1267.9, 1.2, -599.45], seg: 12 }), dois = () => L.ve([1269.4, 1.3, -598.5], [1269.2, 0.9, -601], 40, { ate: [1269.9, 1.28, -598.6], seg: 14 });
  await falas([[FLO, 'Primeira vez aqui? Vê-se logo. Vens a horas.']]); cara(); await falas([[FLO, 'Quem é que vais ver?'], [TU, amor(m) ? 'O meu amor. Está cá há três semanas.' : 'Uma amiga. Está cá por ter devolvido.'], [FLO, amor(m) ? 'Então ajeita essa gola, que lá dentro há luz.' : 'Devolveu? Então deve ser a única.']]); dois(); await falas([[TU, 'E a mamã?'], [FLO, 'O meu marido. Está cá por causa de um cabrito.'], [TU, 'Roubou-o?'], [FLO, 'Não. Vendeu-o três vezes.']]); cara(); await falas([[FLO, 'O Bonifácio prova tudo. O Tomás apita em tudo.'], [FLO, 'Diz que sim aos dois e entras.']]);
  L.ve([1266.2, 1.9, -595.2], [1268.8, 1.9, -602], 48, { ate: [1265.4, 2.1, -594.9], seg: 9 }); vai = 3; await m.espera(() => u >= 1); on = false; sky.hour = tot ? 14.95 : sky.hour; g.audio.voz?.('apito', tom.pos.x, Y + 1.6, tom.pos.z, 0.5); await m.dorme(0.5); m.junto(Promise.all(K.fila.map((e, i) => passeia(m, e, [[FILA[i][0] - 1.4 + i * 0.2, FILA[i][1] + 0.9], FILA[i]], 1.35, PI)))); L.ve([1262.5, 2.2, -593.4], [1254.5, 1.0, -599.8], 42, { ate: [1261.6, 2.1, -593.6], seg: 7 }); await m.fala(TOM, 'Três horas! Fila, e uma só!'); await m.dorme(1.2);
  L.solta(); p.cam.t = null; m.junto(falas([[FLO, 'Vai, vai! Com comida passa-se à frente.']])); await pede(m, 'levanta', 'Levantar do banco'); await S.levanta(); await agarra(m, { dobra: 0.5 }); const pri = K.fila[0]; m.junto((async () => { await m.espera(() => m.dist({ x: 1253.3, z: -599.5 }) < 4.5); diz(m, pri, 'Com comida passa à frente. É a regra.', 3.2); await passeia(m, pri, [[1252.1, -599.35]], 1.2, 2.2); })());
  await m.usa({ x: MESA.x, y: Y, z: -599.95 }, 'Pousar a marmita na mesa', 0, { r: 1.25, alt: 1.1, txt: 'Leva a marmita à mesa do guarda' }); m.obj(''); L.ve([1255.5, 1.52, -599.3], [1253.3, 1.04, -600.85], 40, { ate: [1255.2, 1.5, -599.45], seg: 14 }); await guiado(m, G => vaiPara(m, G, { x: MESA.x - 0.08, z: -600.1 }, PI, 1.4, 3)); const a = { x: MESA.x + 0.06, y: Y + MESA.h, z: -600.68, yaw: 0 }; await larga(m, a, { dobra: 0.5 });
  await m.conversa(bon, BON, ['Alto aí. O que traz na marmita?'], [{ t: 'Funge, bombô e calulu.', v: 1 }, { t: 'O almoço, com regulamento e tudo.', v: 2 }]); m.junto(m.fala(BON, 'Tenho de provar. É o regulamento.')); g.scene.attach(M.tampa); await m.dorme(0.5); await faz(m, bon, new Muda(M.tampa, V(MESA.x + 0.36, a.y - andar(3) + 0.036, -600.78), { seg: 1.9, alto: 0.16, topo: ALCA + 0.02, dobra: 0.3, aoLargar: () => g.audio.golpe?.('chapa', 0.14, a.x, a.y, a.z) }));
  L.ve([1254.5, 1.6, -599.5], [1253.25, 1.3, -601.25], 36, { ate: [1254.3, 1.58, -599.65], seg: 5 }); prova(m, bon, { x: a.x, y: a.y + andar(2) + 0.09, z: a.z - 0.01 }); const fogo = m.escolheu('marmita') === 'fogo'; await m.dorme(1.6);
  if (fogo) {
    await m.fala(BON, 'Hum… Está bom. Está mesmo…'); const A = ardor(m, bon, BARRIL, [[MESA.x + 1.4, -601.25], [1256.6, -599.0], [BARRIL.x - 0.55, BARRIL.z + 0.03]]); L.ve([1253.95, 1.58, -599.85], [1253.3, 1.5, -601.3], 34, { ate: [1253.85, 1.58, -600.0], seg: 3 }); await m.fala(BON, 'ÁGUA! ÁGUA!'); L.ve([1257.6, 2.1, -592.0], bon, 46, { seg: 1 }); const c = A.corre(); await m.dorme(2.2); L.ve([1259.9, 1.62, -598.9], [1258.3, 1.42, -601.6], 34, { ate: [1260.1, 1.6, -599.1], seg: 6 }); m.olha(tom, BARRIL); await m.fala(TOM, 'Bonifácio? … Pronto, foi provar.'); m.junto(c.catch(() => {})); K.ardeu = A; tom.yaw = 0;
  } else { await m.fala(BON, 'Hum… Sim senhor. Isto tem mão de mãe.'); bon.aposPose = null; if (bon._b) maoLivre(bon._b, 'D'); await m.falas([[BON, 'Já valeu a pena acordar.'], [BON, 'E olhe que às dez o gerador tosse e ninguém dorme.']]); }
  L.ve([1255.5, 1.52, -599.3], [1253.3, 1.04, -600.75], 40); await pede(m, 'tampa', 'Fechar a marmita'); await faco(m, null, PI, [() => new Muda(M.tampa, M.position.clone(), { seg: 1.8, alto: 0.2, topo: ALCA + 0.02, dobra: 0.4, aoLargar: () => { g.audio.ruido?.('o_fecho', 0.5); } })]); M.add(M.tampa); M.tampa.position.set(0, 0, 0); M.tampa.rotation.set(0, 0, 0); await agarra(m, { ja: 1, dobra: 0.4 }); L.solta(); p.cam.t = null; calma();
}

// ---------- 4. A revista ----------
// Os braços abertos de quem é revistado, e a raquete que o Tomás passa a um palmo do corpo, sem lhe tocar
const A1 = V(), B1 = V(), P1 = V(), D1 = V(), S1 = V(), F1 = V(), E1 = V(), eixos = b => { const y = b.root.rotation.y; F1.set(sin(y), 0, cos(y)); E1.set(cos(y), 0, -sin(y)); };
class Abertos { constructor() { this.t = 0; this.w = 0; this.on = true; } passo(b, dt) { this.w = clamp(this.w + (this.on ? dt : -dt) / 0.7, 0, 1); const w = smooth(0, 1, this.w); eixos(b); for (const s of [1, -1]) { A1.copy(b.root.position).addScaledVector(E1, s * lerp(0.28, 0.7, w)).addScaledVector(F1, 0.06); A1.y += lerp(0.8, 1.36, w); mao(b, s > 0 ? 'E' : 'D', A1, w, P1.copy(CIMA).negate(), D1.copy(E1).multiplyScalar(s), 0.9, true); } if (!this.on && this.w <= 0) { this.feito = true; for (const l of ['E', 'D']) maoLivre(b, l); } } }
const VOLTA = [[0, 0.36, 1.12], [0.9, 0.62, 1.42], [1.7, 0.05, 1.5], [2.5, -0.6, 1.42], [3.3, -0.26, 1.02], [4.1, 0.1, 0.98], [4.9, 0.24, 0.62], [5.7, -0.24, 0.58], [6.4, -0.2, 1.0]], APITA = 4.1;
class Raquete {
  constructor(m, o, quem) { Object.assign(this, { m, o, quem }); this.t = 0; this.w = 0; }
  passo(b, dt) {
    const p = this.quem; if (!(this.espera && this.t >= APITA)) this.t += dt; const t = this.t, T = 6.6; eixos(b); const w = smooth(0, 0.5, t) * (1 - smooth(T - 0.5, T, t)); let i = 0; while (i < VOLTA.length - 2 && t > VOLTA[i + 1][0]) i++; const [t0, x0, y0] = VOLTA[i], [t1, x1, y1] = VOLTA[i + 1], k = smooth(0, 1, clamp((t - t0) / (t1 - t0), 0, 1));
    A1.copy(p.pos).addScaledVector(E1, lerp(x0, x1, k)).addScaledVector(F1, -0.27); A1.y += lerp(y0, y1, k); S1.copy(b.root.position).addScaledVector(E1, -0.19); S1.y += 1.38; D1.subVectors(A1, S1); const d = D1.length(); D1.divideScalar(d); B1.copy(S1).addScaledVector(D1, min(0.55, d - 0.3)); D1.subVectors(A1, B1).normalize(); this.o.position.copy(B1).addScaledVector(D1, 0.02); this.o.quaternion.setFromUnitVectors(CIMA, D1); b.fecha?.((b.fechada || 0) | 2); mao(b, 'D', B1, w, P1.copy(E1).addScaledVector(CIMA, -0.3), D1, 0.3, true); this.o.visible = w > 0.05; if (t >= T) { this.feito = true; this.o.visible = false; maoLivre(b, 'D'); }
  }
}
// Do bolso para o tabuleiro: a mão vai à anca, e a coisa só se vê quando sai
const doBolso = (m, o, a, lado = 'D') => { const p = m.p; let u = null; return { passo(b, dt) { if (!u) { eixos(b); const s = lado === 'D' ? -1 : 1; o.position.copy(b.root.position).addScaledVector(E1, 0.19 * s).addScaledVector(F1, 0.04); o.position.y += 0.9; u = new Muda(o, a, { seg: 1.55, alto: 0.1, topo: 0.03, dobra: 0.2, lado, aoLargar: () => m.g.audio.ruido?.('o_chave', 0.3) }); o.visible = false; } u.passo(b, dt); if (u.t > 0.45) o.visible = true; this.feito = u.feito; void p; } }; };
async function revista(m) {
  const K = guardas(m), { g, p } = m, { tom } = K, L = praca(m), calma = sossego(m, { x: 1257, z: -600 }, 8), b = BANCA; await m.usa({ x: 1257.8, y: Y, z: -600.1 }, 'Pousar a marmita na banca', 0, { r: 1.3, alt: 1.1, txt: 'Passa à banca da revista' }); m.obj(''); L.ve([1260.6, 1.55, -599.1], [1258.2, 1.0, -601], 42, { ate: [1260.3, 1.5, -599.25], seg: 16 });
  await guiado(m, G => vaiPara(m, G, { x: 1257.72, z: -600.24 }, PI, 1.4, 3)); await larga(m, { x: 1257.74, y: Y + b.h, z: -600.86, yaw: 0 }, { dobra: 0.5 }); m.olha(tom, p); tom.face = false; await m.fala(TOM, 'Bolsos. Tudo no tabuleiro.'); await pede(m, 'bolsos', 'Esvaziar os bolsos'); const k = K.chaves = chave(g); g.scene.add(k); k.rotation.set(-PI / 2, 0, 0.6); m.noFim(() => k.removeFromParent()); const fo = K.fone = m.coisa(FONE, 0, -50, 0); fo.rotation.y = PI - 0.2;
  await faco(m, { x: 1258.2, z: -600.24 }, PI, [() => doBolso(m, k, V(1258.37, Y + b.h + 0.014, -600.84)), () => doBolso(m, fo, V(1258.19, Y + b.h + 0.008, -600.84), 'E')]); K.semFone ||= semFone(m, 'O telemóvel ficou na banca do portão');
  L.solta(); p.cam.t = null; m.junto(m.fala(TOM, 'Agora para a marca. Braços abertos.')); m.junto(passeia(m, tom, [[1256.95, -601.55], [1256.75, -600.4], [MARCA.x, MARCA.z - 1.08]], 1.3, 0)); await m.usa({ x: MARCA.x, y: Y, z: MARCA.z }, 'Abrir os braços', 0, { r: 1, alt: 0.5, txt: 'Põe-te na marca amarela' }); m.obj('');
  L.ve([1258.7, 1.5, -597.5], [1256.15, 1.1, -599.15], 42, { ate: [1258.4, 1.45, -597.75], seg: 12 }); const o = m.coisa(RAQUETE, 0, -50, 0); o.visible = false; let r; await guiado(m, async G => {
    await vaiPara(m, G, MARCA, PI, 1.4, 3); const ab = new Abertos(); G.apos = (c, dt) => ab.passo(c, dt); let t = 0; await m.espera(dt => (t += dt || 0) > 5 || hypot(tom.pos.x - MARCA.x, tom.pos.z - MARCA.z + 1.08) < 0.35 && t > 0.9); tom.yaw = 0; const R = new Raquete(m, o, p); R.espera = true; tom.aposPose = (c, dt) => R.passo(c, dt); t = 0; await m.espera(dt => (t += dt || 0) > 6 || R.t >= APITA); for (const s of [0, 0.16, 0.32]) g.audio.tone?.(1850, 1850, 0.09, 0.16, 'square', s); L.ve([1257.55, 1.45, -598.35], [1256.1, 1.3, -599.5], 38, { ate: [1257.45, 1.45, -598.45], seg: 7 });
    r = await m.conversa(tom, TOM, ['Apitou. O que é que traz aí?'], [{ t: 'É a fivela do cinto.', v: 1 }, { t: 'É o coração, chefe.', v: 2 }]); R.espera = false; await m.fala(TOM, r === 2 ? 'Então cuide dele. Passe.' : 'Até a fivela tem medo de mim. Passe.'); t = 0; await m.espera(dt => R.feito || (t += dt || 0) > 4); tom.aposPose = null; ab.on = false; t = 0; await m.espera(dt => ab.feito || (t += dt || 0) > 2);
  }); m.tiraCoisa(o); L.solta(); p.cam.t = null; m.junto(passeia(m, tom, [[1256.75, -600.4], [1256.95, -601.55], [b.x, b.z - 0.72]], 1.3, 0));
  const fl = K.fl ||= folha(m, 1258.82, Y + b.h + 0.022, -600.86, PI, m.n.nome?.() || 'Visita', { t: 'COMARCA · VISITAS', L: [['Visita ao 12', '14h51'], ['Visita ao 7', '14h55'], ['Visita ao 31', '14h58'], ['', '15h02']] }); await m.usa({ x: 1258.82, y: Y, z: -600.05 }, 'Assinar o livro das visitas', 0, { r: 1.2, alt: 1.1, txt: 'Assina o livro das visitas' }); m.obj(''); await assina(m, L, fl, { x: 1258.8, z: -600.24 }, PI, [[1259.75, 1.62, -599.85], [1258.78, 0.9, -600.85], [1259.55, 1.55, -599.95]]);
  await agarra(m, { texto: 'Levar a marmita', txt: 'Leva a marmita', dobra: 0.4 }); m.olha(tom, p); tom.face = false; m.junto(m.falas([[TOM, 'Parlatório. Porta da esquerda.'], [TOM, 'Dez minutos. Nem mais um.']])); calma(); await m.vai(1255, -605.6, { txt: 'Entra pelo portão', r: 1.5, pe: true }); tom.yaw = 0;
  await m.usa({ x: 1243.6, y: Y, z: -612.7 }, 'Entrar no parlatório', 0, { r: 1.5, alt: 1.6, txt: 'Vai à porta do parlatório' }); m.obj(''); await porDentro(m);
}
// A porta abre para fora, entra-se e a sala aparece do outro lado
async function porDentro(m) { const K = cena(m), { g } = m, L = praca(m); L.ve([1247.2, 1.72, -609.6], [1242.7, 1.15, -612.9], 42, { ate: [1246.9, 1.7, -610.0], seg: 5, dura: 0.6 }); await guiado(m, async G => { await vaiPara(m, G, { x: 1243.45, z: -612.45 }, -PI / 2, 1.5, 3); gesto(g, 'mexe', { seg: 0.9, alvo: V(PORTA.x + 0.1, Y + 1.05, -612.6) }); await m.dorme(0.4); g.audio.porta?.('ferroAbre', PORTA.x, Y + 1, PORTA.z); let t = 0; await m.espera(dt => { t += dt || 0; K.X.folha(smooth(0, 0.9, t)); return t > 0.9; }); G.vai(1242.5, -613, -PI / 2, 1.3); await m.dorme(0.75); }); L.solta(); await dentro(m); }
export const RUA = { x: 1244.1, z: -612.5, yaw: PI / 2 }, dentro = async m => { const K = cena(m); K.X?.folha(0); const s = await paraSala(m, 'parla', RUA, { x: P0.entrada[0], z: P0.entrada[1], yaw: PI }); m.semPolicia(); m.g.fade(0); return s; };

// Recomeços: a marmita já feita na mão
const comMarmita = m => { const K = cena(m); K.M = marmita(m, 0, -50, 0); jaNaMao(m, K.M); leva(m, K.M); };
export const passos = [
  { nome: 'A marmita', prepara: m => { m.q.monta?.tira(); m.q.monta = cenario(m.g); if (m.g.sky.hour < 6 || m.g.sky.hour > 12.5) m.hora(8); joaquina(m); poeMe(m, -0.5, 2.0, -2.2); }, faz: enche },
  { nome: 'O candongueiro', prepara: m => { if (m.g.sky.hour < 6 || m.g.sky.hour > 13) m.hora(9); poeMe(m, 1.9, 3.0, 0); comMarmita(m); }, faz: boleia },
  { nome: 'A fila', prepara: m => { m.hora(11); guardas(m); povo(m); m.poeJogador(1257.5, -590.5, PI); comMarmita(m); }, faz: fila },
  { nome: 'A revista', prepara: m => { m.hora(15); guardas(m); m.poeJogador(1256.5, -597, PI); comMarmita(m); }, faz: revista },
  { nome: 'O vidro', prepara: async m => { await naCela(m); comMarmita(m); }, faz: vidro },
  { nome: 'A ronda', prepara: naRua, faz: ronda },
];
