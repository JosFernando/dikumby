// Capítulo 2, missão 1: «Hora da visita». Enche-se a marmita à mesa da Mamã Joaquina, leva-se ao colo no candongueiro, espera-se na fila
// da Comarca, passa-se na revista, fala-se com a Lueji pelo vidro e, no fim, contam-se as voltas do guarda na rua de trás. Nada se salta:
// a comida vê-se ir do tacho para a lata, e as horas passam no céu com quem joga sentado. Pontos do quintal como em js/mod/quintal.js.
import * as THREE from 'three';
import { GB } from '../geo.js';
import { cenario as cozinha } from '../cap1/cozinha.js';
import { Boleia, Fita, Muda, Planos, Sono, V, pede, sentaPessoa, sossego } from '../cap1/cenas.js';
import { ALCA, ARMACAO, BOMBO, COMIDA, CONCHA, Concha, Frasco, GINDUNGO, HL, LATA, PANO, PINTAS, PRATO, TACHO_CALULU, TACHO_FUNGE, TAMPA, andar, bocado, despendura, jaNaMao, marmita, pega } from './marmita.js';
import { POSE } from '../gente/poses.js';
import { quintal, rua } from '../trilhos/comum.js';
import { comprometido } from '../missoes/golpe.js';
import { passeia } from '../missoes/luz_ajuda.js';
const { sin, cos, atan2, hypot, PI, min, max, abs } = Math, JOA = 'Mamã Joaquina', MOT = 'Motorista', TU = 'Tu';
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
const cena = m => m.cap ||= (() => { const q = quintal(m); if (m.g.sky.weather !== 'limpo') m.tempo('limpo'); return { q, L: new Planos(m, q), S: new Sono(m), get C() { return m.q.monta ||= cenario(m.g); } }; })();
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
  const face = () => L.ve([-1.02, 1.3, 2.62], [-1.68, 0.97, 0.55], 29, { ate: [-1.08, 1.27, 2.5], seg: 9 }), serve = (k = 0) => L.ve([-0.78 - k * 0.1, 1.38, 0.86], [-1.66, 0.8, 1.48], 38, { ate: [-0.9 - k * 0.1, 1.34, 0.94], seg: 9 }), perto = () => L.ve([-1.18, 1.42, 1.02], [-1.72, 0.84, 1.56], 40, { ate: [-1.24, 1.38, 1.06], seg: 8 });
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
  const K = cena(m), { g, p } = m; K.M = M; if (K.segue) return; K.segue = 1; let t = 0; const H = V(), D = V();
  m.junto(m.espera(dt => {
    const M = K.M; if (!M || K.pousada) return false; const v = p.car, na = !!M.colo; if (!v && na) { if (p.emb && !p.emb.saiu && p.st !== 'foot') return false; M.colo = null; g.scene.attach(M); jaNaMao(m, M); return false; } if (!v || na) { t = 0; return false; } t += dt || 0; if (t < 0.5 || p.b.root.parent === null) return false;
    if (m.peso?.m === M) { despendura(m, M); m.peso = null; } p.b.root.updateMatrixWorld(true); p.b.bones[0].getWorldPosition(H); const w = atan2(v.fwd.x, v.fwd.z); D.set(sin(w), 0, cos(w)); M.position.copy(H).addScaledVector(D, 0.3); M.position.y += 0.1; M.rotation.set(0, w, 0); M.updateMatrixWorld(true); v.mesh.attach(M); M.colo = v; return false;
  }));
}

// ---------- 2. O candongueiro ----------
const COMARCA = { x: 1262, z: -586 };
async function boleia(m) {
  const K = cena(m), { g, p } = m, L = K.L, s = rua(m, K.q), alvo = { x: s.passeio.x, z: s.passeio.z }; if (s.longe) await m.vai(alvo.x, alvo.z, { r: 12, txt: 'Atravessa de chata até Corimba' }); let Bo = null;
  const nova = () => { const B = new Boleia(m, { tipo: 'candongo', cor: '#2b78bd', look: 'lotad', nome: MOT, convite: 'Entrar no candongueiro' }), nv = (x, y, z) => o => { const v = B.v; v.world(o.set(x, 0, z), o); o.y = v.pos.y + y; return o; }; B.aoChegar = () => m.junto(m.fala(MOT, 'Viana! Catete! Há lugar!')); B.vista = q => { L.ve(nv(-3.5, 1.55, q === 'sobe' ? 3.5 : 3.9), nv(-0.85, 0.95, 0.35), 46, { ate: nv(-3.0, 1.5, q === 'sobe' ? 3.0 : 4.2), seg: 3, dura: 0.6 }); if (q === 'desce') m.junto(m.dorme(2.1).then(() => { L.solta(); p.cam.t = null; })); }; return B; };
  for (;;) { Bo = K.B = nova(); m.junto(Bo.espera(alvo)); let ja = null; await m.espera(() => { if (Bo.perdeu) return true; const ca = Bo.st === 'espera'; if (ca !== ja) { ja = ca; m.obj(ca ? 'Entra no candongueiro' : 'Apanha um candongueiro no passeio'); } const a = ca ? Bo.v.pos : alvo; m.marcaEm(ca ? Bo.v : { x: a.x, y: m.chao(a.x, a.z), z: a.z }, ca ? 2.4 : 1.2, ca ? 3 : 2); g.setRoute(a.x, a.z, true); return !!Bo.dentro; }); m.semMarca(); if (Bo.dentro) break; }
  m.obj(''); const v = Bo.v; await m.dorme(1.3); Bo.fechaPorta(); await m.dorme(0.9); L.solta(); if (!Bo.parte(COMARCA)) m.falha('O candongueiro não encontrou caminho'); await m.dorme(1.2);
  await m.cena([
    { de: [3.4, 1.7, 7.4], ate: [0.7, 1.6, 4.2], olha: [0.05, 1.25, 0.6], fov: 42, fala: [MOT, 'Xé! Quem é que traz calulu?'] },
    { de: [-2.9, 1.6, -0.2], ate: [-2.5, 1.5, -0.5], olha: [-0.3, 1.1, -1.1], fov: 40, fala: [TU, amor(m) ? 'É para o meu amor, na Comarca.' : 'É para uma amiga, na Comarca.'] },
    { de: [2.5, 1.5, 1.7], ate: [2.2, 1.45, 1.35], olha: [0.4, 1.28, 0.95], fov: 38, fala: [MOT, 'Então abre a janela, que eu estou em jejum.'] },
  ], { base: v }); m.obj('Segura bem a marmita até à Comarca');
  const falas = [[760, [[MOT, 'Na Comarca, quem leva comida passa à frente.']]], [420, [[MOT, 'O meu cunhado esteve lá dois meses.'], [TU, 'E comia bem?'], [MOT, 'Saiu de lá com duas dietas.']]], [60, [[MOT, 'Comarca! Quem desce, desce.'], [MOT, 'Quem fica, fica.']]]];
  await m.espera(() => { if (Bo.st === 'chegou' || Bo.st === 'saiu' || Bo.st === 'fim') return true; if (falas.length && Bo.falta < falas[0][0] && !Bo.pulo) { const [, X] = falas.shift(); if (!(Bo.falta < falas[0]?.[0])) m.junto(m.falas(X)); } if (Bo.falta > 120 && m.n.accao('cap:salta', 'Adiantar caminho', { d: 0.5, tecla: 'G', sempre: true })) m.junto(Bo.salta()); return false; }); if (Bo.perdeu) m.falha('O candongueiro ficou pelo caminho');
  if (Bo.st === 'chegou') { m.obj('Sai do candongueiro'); await m.espera(() => Bo.st === 'saiu' || Bo.st === 'fim'); } m.obj('');
}

// Recomeços: a marmita já feita na mão
const comMarmita = m => { const K = cena(m); K.M = marmita(m, 0, -50, 0); jaNaMao(m, K.M); leva(m, K.M); };
export const passos = [
  { nome: 'A marmita', prepara: m => { m.q.monta?.tira(); m.q.monta = cenario(m.g); if (m.g.sky.hour < 6 || m.g.sky.hour > 12.5) m.hora(8); joaquina(m); poeMe(m, -0.5, 2.0, -2.2); }, faz: enche },
  { nome: 'O candongueiro', prepara: m => { if (m.g.sky.hour < 6 || m.g.sky.hour > 13) m.hora(9); poeMe(m, 1.9, 3.0, 0); comMarmita(m); }, faz: boleia },
];
