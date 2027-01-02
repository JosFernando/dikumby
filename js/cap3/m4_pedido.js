// «A casa e o casamento», o alambamento: bate-se à porta da família com a grade nos braços, pousa-se tudo na mesa, o tio lê a carta e conta o envelope,
// a mãe vê o pano, respondem-se às três perguntas e brinda-se com gasosa. Os textos da cerimónia são os de js/familia/falas.js. Toda a gente é adulta.
import { Muda, Planos, V, guiado, pede, sentaPessoa, serve, traz, vaiPara } from '../cap1/cenas.js';
import { PLANTAS } from '../casas/plantas.js';
import * as T from '../familia/falas.js';
import { POSE } from '../gente/poses.js';
import { naSala, paraRua, paraSala, passeia } from '../missoes/luz_ajuda.js';
import { trato } from '../portas/gente.js';
import { clamp, smooth } from '../util.js';
import { casas, cena, pousa, som } from './m1_comum.js';
import { TU, dosBracos, estaciona, nosBracos } from './m2_comum.js';
import { G as FG } from '../physics.js';
import { CHEIA } from './m2_mercado.js';
import { amor, dela, ela, falas, nome, poePar } from './m3_gente.js';
import { elaDesce } from './m3_mesa.js';
import { BANDEJA, Brinda, COPO } from './m3_pecas.js';
import { ENVELOPE, PANO, PANO_MESA } from './m4_pecas.js';
import { Duas } from './quarto_pecas.js';
import { ALTO, comQuem, garante, gestoDe, parEm } from './m4_comum.js';
import { CAB, CAD, TOPO, acha, bermaDela, casaDela, faco, gosto, levantoMe, mesaPosta, naMesa, sentoMe } from './m4_alambamento.js';
import { chaoDe, limpa, rumo } from './m4_mudanca.js';
const { PI, sin, cos, atan2, abs, min, max, round } = Math, LESTE = PI / 2, NORTE = PI, SALA = 'pedido:familia', TOALHA = PANO_MESA('#3f7d68', '#e6d9b4'), pick = L => L[Math.floor(Math.random() * L.length)], mistura = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };

// A sala da família, só para esta visita: a mesma casa e a mesma gente da rua dela, com a mesa do pedido no lugar da outra
function aSala(m, f, dq) {
  const n = m.n, g = m.g, V0 = n.m.portas.V, F = { ...f.F, planta: 't1' }, s = V0.sala(F, dq), D = s.def, P = PLANTAS.t1, luz = () => clamp(1 - abs(g.sky.hour - 12.4) / 6.4, 0, 1); s.id = D.id = SALA; D.semMissao = false; D.entra = D.update = null; D.lampada = () => 0.56 - 0.26 * min(1, luz() * 2.2); D.luz = () => { const d = luz(); return [(0.2 + d * 0.25) * 0.78, (0.185 + d * 0.255) * 0.78, (0.17 + d * 0.245) * 0.78]; };
  D.constroi = (k, s) => { k.sem = ['mesaJantar']; s.oc = P.faz(k, s, { niv: { ...F.niv, cozinha: max(1, F.niv.cozinha || 0) }, tinta: F.tinta, hora: () => g.sky.hour, chuva: () => g.sky.rain, meu: false }); }; n.salas.set(s.id, s); return s;
}
// À frente da porta da família: d metros para a rua, l para o lado
const naPorta = (m, q, d, l = 0) => { const x = q.x + q.nx * d - q.nz * l, z = q.z + q.nz * d + q.nx * l; return { x, z, y: m.chao(x, z) }; };

// De onde se vê a porta e quem lá está: o primeiro sítio, do lado vazio, que não tenha um toldo, um muro ou uma coluna pelo meio
const P0 = V(), P1 = V();
function vistaDaPorta(m, q, s) {
  const b = naPorta(m, q, 0.9), a = P0.set(b.x, q.y + 1.3, b.z); let pior = null, maior = 0;
  for (const [d, l, y] of [[3.2, 2.1, 1.7], [2.8, 2.5, 1.65], [3.5, 1.5, 1.8], [2.3, 2.6, 1.65], [3.2, -2.1, 1.7], [4.2, 0.5, 1.9], [2.4, 1.4, 1.75], [3.0, -2.2, 1.7], [2.2, -1.5, 1.75]]) { const c = naPorta(m, q, d, l * s), v = P1.set(c.x, q.y + y, c.z).sub(a), D = v.length(); v.divideScalar(D); const h = m.g.phys.cast(a.x, a.y, a.z, v.x, v.y, v.z, D + 0.35, FG.RAY_CAM), k = h ? h.timeOfImpact : 99; if (k > D + 0.3) return V(c.x, q.y + y, c.z); if (k > maior) { maior = k; pior = a.clone().addScaledVector(v, max(0.6, k - 0.3)); } }
  return pior;
}
// Para quem recomeça aqui: o carro à porta da família, a grade na mala e a outra pessoa com o pano
const prepara = async m => {
  const K = cena(m), id = await garante(m); await comQuem(m); if (m.d.junto || K.cr && !K.cr.removed && K.grade && m.dist(bermaDela(m)) < 30) return; limpa(m); m.hora(10.4); const b = bermaDela(m), R = acha(m, id), v = K.cr = R.v || casas(m).garagens.tira(R.q, R.i); estaciona(m, v, b); m.cuida(v, 'O carro do Kota Makiesse ficou em sucata'); K.lugar = null;
  const a = chaoDe(v, -v.S.W / 2 - 1.3, 0.3), c = chaoDe(v, -v.S.W / 2 - 1.2, -1.7); m.poeJogador(a.x, a.z, rumo(v) + PI); K.grade = m.coisa(CHEIA('gasosa', m.g.tel ? 7 : 15), 0, -60, 0); K.grade.rotation.order = 'YXZ'; m.jaNoCarro(v, K.grade); K.pano = m.coisa(PANO(m.d.pano || 'sol'), 0, -60, 0); poePar(m, null, c.x, c.z, rumo(v));
};

async function oAlambamento(m) {
  const K = cena(m), { g, p, n } = m, fam = n.m.familia; await comQuem(m); if (m.d.junto) return; const a = amor(m), f = casaDela(m), M = n.m.portas, dq = M.C.entrada(f.i), [Pm, Pt, Pj] = f.F.P, mae$ = trato(Pm), tio$ = trato(Pt), jov$ = trato(Pj), v = K.cr, pano = K.pano, L = K.L, rua = atan2(dq.nx, dq.nz); let e = K.par; if (g.sky.hour > 16 || g.sky.hour < 9) m.hora(10.4);
  // ---- À porta ----
  if (p.car) await m.sai('Sai do carro'); if (K.lugar) e = await elaDesce(m, v); e ||= K.par; pano.visible = true; m.comCoisa(e, pano); e.face = true; m.junto(dela(m, 'Respira. Eles não mordem. Só perguntam.'));
  const lado = [-1, 1].map(l => naPorta(m, dq, 1.5, l * 1.05)).sort((x, y) => m.dist(y) - m.dist(x))[0], ao = naPorta(m, dq, 1.4); m.junto((async () => { await m.espera(() => m.peso); e.face = false; await passeia(m, e, [[naPorta(m, dq, 3).x, naPorta(m, dq, 3).z], [lado.x, lado.z]], 1.5, rua + PI); K.pe = 1; })());
  await m.tira(v, K.grade, { texto: 'Tirar a grade', txt: 'Tira a grade da mala', r: 1.7, dentro: { lado: 0 } }); await m.usa(ao, 'Chamar à porta', 0, { r: 1.2, alt: 1.5, txt: 'Leva a grade até à porta e chama' }); m.obj(''); K.pe || await m.espera(() => K.pe);
  const s0 = (lado.x - dq.x) * -dq.nz + (lado.z - dq.z) * dq.nx > 0 ? -1 : 1; { const c = vistaDaPorta(m, dq, s0), b = naPorta(m, dq, 0.75); L.ve(o => o.copy(c), o => o.set(b.x, dq.y + 1.16, b.z), 44, { dura: 0.01, livre: true }); }
  let mae; await guiado(m, async G => {
    await vaiPara(m, G, ao, rua + PI, 1.2); for (let i = 0; i < 3; i++) { som(m, 'd_bate', 0.5); await m.dorme(0.24); } await m.fala(TU, 'Com licença! É de casa?', 1.6); M.abre(dq, 0); g.audio.porta?.('madeiraAbre', dq.x, dq.y + 1, dq.z); mae = m.pessoa(Pm.look, dq.x - dq.nx * 0.55, dq.z - dq.nz * 0.55, rua, { nome: mae$, y: dq.y, set: { variante: Pm.v || 0, escala: Pm.escala || 1 } }); mae.face = false; let t = 0; await m.espera(dt => { t += dt || 0; M.folha(min(1, t / 0.6)); return t >= 0.6; });
    t = 0; await m.espera(dt => { t += dt || 0; const k = smooth(0, 1, min(1, t / 1)); mae.pos.x = dq.x - dq.nx * (0.55 - 0.89 * k); mae.pos.z = dq.z - dq.nz * (0.55 - 0.89 * k); mae.sp = t < 0.9 ? 0.7 : 0; return t >= 1; }); mae.sp = 0; mae.gesto(POSE.acena, 1.8); await falas(m, [[mae$, fam.txt(pick(T.PORTA.primeira), Pm)], ['dela', 'Mãe, trouxemos a lista. Toda.'], [mae$, fam.txt(pick(T.PORTA.entra), Pm)]]);
  });
  // ---- Lá dentro ----
  let s, E, H, tio, jov = null; const fecha = () => { if (!s) return; const q = s; s = null; if (n.dentro === q) { n.vista = null; const b = naPorta(m, dq, 1.3); paraRua(m, b, rua); } E?.tira(); if (q.montada) q.desmonta(); n.salas.delete(q.id); K.fechaPedido = null; }; m.noFim(fecha);
  await m.corta(null, async () => {
    const o = dosBracos(m); L.solta(); M.fechaEm(0); m.some(mae); s = aSala(m, f, dq); K.fechaPedido = fecha; await paraSala(m, SALA, { ...naPorta(m, dq, 1.3), yaw: rua }, { x: -2.1, z: 2.55, yaw: PI - 0.5 }); s.fechada = true; const O = s.O, q = { s, y: ALTO, yaw: 0, p: (x, z) => [O.x + x, O.z + z], em: (x, z) => ({ x: O.x + x, y: ALTO, z: O.z + z }), v: (x, y, z) => V(O.x + x, ALTO + y, O.z + z), local: (X, Z) => [X - O.x, Z - O.z] }; H = { s, q, L: new Planos(m, q) }; E = mesaPosta(m, q, [-0.75, -2.6], LESTE, TOALHA);
    nosBracos(m, o); e = parEm(m, H, -1.35, 2.75, NORTE); e.face = false; m.comCoisa(e, pano); const de = (P, x, z, yaw) => naSala(m, s, P.look, x, z, yaw, { nome: trato(P), set: { variante: P.v || 0, escala: P.escala || 1 } }); mae = de(Pm, -0.55, 1.55, 0.4); const c = q.local(...E.pq(-0.86, 0.62)); tio = de(Pt, c[0], c[1], -LESTE); await sentaPessoa(m, tio, E.pu(-CAB[0], CAB[1]), E.yaw + PI, CAD, 0.2, POSE.senta);
  });
  const Hv = H.L, W = (...x) => o => o.copy(E.vu(...x)), cam = (de, para, fov, o) => Hv.ve(W(...de), W(...para), fov, { livre: true, dura: 0.01, ...o }), todos = o => cam([-1.9, 1.72, -1.5], [0.05, 0.92, 0.05], 47, o), eles = o => cam([-1.5, 1.5, -1.2], [0.05, 1.0, 0.5], 40, o), nos = o => cam([-1.5, 1.5, 1.2], [0.05, 1.0, -0.5], 40, o), perto = o => cam([-1.25, 1.52, -0.35], [-0.1, 0.8, 0.08], 42, o);
  const fica = (x, w) => { x.face = false; x.yaw = w; }, P2 = (x, z) => H.q.p(x, z), S = { mae: 0, par: 0 };
  m.junto((async () => { await passeia(m, mae, [P2(-0.5, -0.5), P2(0.4, -1.3), P2(0.4, -3.3), E.pq(0.86, 0.62)], 1.35, E.yaw + PI); await sentaPessoa(m, mae, E.pu(CAB[0], CAB[1]), E.yaw + PI, CAD, 1, POSE.senta); S.mae = 1; })());
  m.junto((async () => { await passeia(m, e, [P2(-0.7, 2.3), P2(-0.75, -0.45), P2(-1.95, -1.25), P2(-1.95, -3.25), E.pq(0.9, -0.16)], 1.45, E.yaw); await serve(m, e, pano, E.vu(0.44, TOPO, -0.2), E.yaw + PI / 2, { larg: 0.17, seg: 1.3 }); som(m, 'o_pano', 0.3, e.pos); await passeia(m, e, [E.pq(0.86, -0.62)], 1.1, E.yaw); await sentaPessoa(m, e, E.pu(CAB[0], -CAB[1]), E.yaw, CAD, 1, POSE.senta); S.par = 1; })());
  m.junto(falas(m, [[tio$, 'Pousa aí, que isso pesa. Já contei quantas são.']])); const gr = E.pu(-1.02, 0.6), pg = E.pu(-1.02, -0.02); await pousa(m, { x: gr.x, y: ALTO, z: gr.z }, pg, 'Pousar a grade', 'Pousa a grade ao pé do tio', { yaw: E.yaw, rumo: E.yaw, r: 1 }); som(m, 'd_bate', 0.3, gr);
  await sentoMe(m, E, -CAB[0], { txt: 'Senta-te à mesa, em frente ao tio' }); if (!S.mae || !S.par) { todos(); m.obj('Espera que toda a gente se sente'); await m.espera(() => S.mae && S.par); m.obj(''); } todos({ ate: null });
  // ---- A conversa ----
  let pts = 0; const diz = (P, t) => m.fala(trato(P), fam.txt(t, P)), de = k => (k === 'tio' ? [Pt, tio] : [Pm, mae]), sent = (...L) => { for (const x of L) if (!x.gone) { x.aposPose = null; x.gesto(POSE.senta, 1e9); } };
  const perg = async ([quem, t, R]) => { const [P, x] = de(quem); eles(); const k = await m.conversa(x, trato(P), [fam.txt(t, P)], R.map((r, i) => ({ t: fam.txt(r[0], null), v: i }))), r = R[k ?? 0]; pts += r[1]; x.gesto(r[1] > 0.5 ? POSE.ri : r[1] < 0 ? POSE.discute : POSE.conversa, 3); await diz(P, r[2]); sent(x); };
  await perg(T.CERIMONIA.ola); await diz(Pt, T.CERIMONIA.carta);
  // O envelope sai do bolso e vai parar à frente do tio
  const env = naMesa(m, E, ENVELOPE, -0.5, -0.52, { y: 0.8, yaw: E.yaw + PI }); env.visible = false; await pede(m, 'carta', 'Entregar o envelope'); perto(); env.visible = true; await faco(m, new Muda(env, E.vu(-0.34, TOPO, -0.2), { seg: 1.5, alto: 0.08, dobra: 0.12, aoLargar: () => som(m, 'o_papel', 0.4, env) })); await faco(m, new Muda(env, E.vu(-0.31, TOPO, 0.1), { seg: 1.6, alto: 0.012, dobra: 0.36 }));
  await gestoDe(m, tio, new Muda(env, E.vu(-0.3, TOPO, 0.3), { seg: 1.5, alto: 0.01, dobra: 0.3 })); eles(); tio.gesto(POSE.le, 1e9, 'panfleto'); som(m, 'o_papel', 0.45, env); await m.dorme(0.8); const [ca, cb] = [clamp(m.d.ca || 0, 0, 2), clamp(m.d.cb || 0, 0, 2)];
  await diz(Pt, `«${fam.txt(T.ABRE[ca][1], Pt)}»`); mae.gesto(POSE.ri, 2.6); await diz(Pm, pick(T.ABRE[ca][2])); nos(); e.gesto(POSE.ri, 2.4); await diz(Pt, `«${fam.txt(T.PROMETE[cb][1], Pt)}»`); eles(); await diz(Pt, T.PROMETE[cb][2]); sent(tio, mae);
  // O pano: quem veio connosco chega-o a quem joga, e quem joga põe-no à frente da mãe
  await diz(Pm, 'E isso aí, tão bem dobrado? É para quem?'); nos(); await gestoDe(m, e, new Muda(pano, E.vu(0.02, TOPO, -0.24), { seg: 1.7, alto: 0.01, topo: 0.1, dobra: 0.22 })); sent(e); await pede(m, 'pano', `Dar o pano à ${mae$.startsWith('Mam') ? 'mãe' : mae$}`); perto(); await faco(m, new Duas(pano, E.vu(0.06, TOPO, 0.05), { seg: 1.8, larg: 0.17, topo: 0.04, alto: 0.03, dobra: 0.42, aoLargar: () => som(m, 'o_pano', 0.3, pano) })); eles();
  await gestoDe(m, mae, new Duas(pano, E.vu(0.33, TOPO, 0.26), { seg: 1.7, larg: 0.17, topo: 0.04, alto: 0.02, dobra: 0.3 })); const certo = m.d.pano === gosto(m); mae.gesto(POSE.mostra, 1e9, 'pano'); pano.visible = false; if (certo) pts += 1; await diz(Pm, certo ? 'É mesmo a minha cor! Quem é que te contou?' : pick(T.CERIMONIA.pano)); if (certo) { nos(); await dela(m, 'Ninguém. Teve bom olho.'); } sent(mae); pano.visible = true; pano.position.copy(E.vu(0.34, 0.585, 0.47)); eles();
  // A grade e o envelope, contados
  await diz(Pt, 'Agora a grade. Uma para mim, uma para mim… e o resto para a família.'); tio.gesto(POSE.troco, 1e9, 'notas'); env.visible = false; for (let i = 0; i < 2; i++) { som(m, 'o_papel', 0.35); await m.dorme(0.45); } await perg(T.CERIMONIA.conta); env.visible = true;
  for (const q of mistura(T.QUESTOES).slice(0, 3)) await perg([q.quem, q.t, mistura(q.R.map(r => (r[0] === '{casa}' ? fam.pedido.morar() : r)))]);
  // A pergunta que falta não é para quem veio pedir
  await diz(Pt, pick(T.CERIMONIA.pergunta)); nos({ dura: 1.1 }); e.gesto(POSE.ri, 2.6); await m.dorme(0.9); await dela(m, fam.txt(pick(pts > 1.2 ? T.CERIMONIA.quero : T.CERIMONIA.custou), a.p)); sent(e);
  // ---- O brinde ----
  todos({ dura: 0.9 }); const cor = ['#d9711f', '#b3261a', '#d9a522', '#2f8f4a'], Cp = []; jov = naSala(m, s, Pj.look, 1.35, -0.95, -LESTE, { nome: jov$, set: { variante: Pj.v || 0, escala: Pj.escala || 1 } }); jov.face = false; const tb = m.coisa(BANDEJA, 0, -60, 0); for (const [i, [x, z]] of [[-0.075, -0.075], [0.075, -0.075], [-0.075, 0.075], [0.075, 0.075]].entries()) { const o = m.coisa(COPO(cor[i]), x, 0.063, z); tb.add(o); Cp.push(o); }
  traz(m, jov, tb, 1); m.junto(diz(Pt, `${Pj.nome}! Abre aí quatro, que a garganta secou.`)); await passeia(m, jov, [P2(0.35, -1.15), E.pq(-0.92, 0.04)], 1.35, E.yaw + PI / 2); await serve(m, jov, tb, E.vu(-0.4, TOPO, 0), E.yaw, { larg: 0.2, seg: 1.3 }); som(m, 'o_toque', 0.3, tb); m.junto(passeia(m, jov, [E.pq(-1.25, 0.85), E.pq(-0.95, 1.32), E.pq(-0.03, 1.34)], 1.1).then(() => { jov.yaw = E.yaw + PI; }));
  for (const o of Cp) { g.scene.attach(o); o.rotation.set(0, 0, 0); } const qual = (u, w) => Cp.reduce((b, o) => (o.position.distanceToSquared(E.vu(u, 0.8, w)) < b.position.distanceToSquared(E.vu(u, 0.8, w)) ? o : b)), cEu = qual(-0.47, -0.08), cPar = qual(-0.33, -0.08), cTio = qual(-0.47, 0.08), cMae = qual(-0.33, 0.08), yc = TOPO + 0.055;
  await pede(m, 'serve', `Servir uma gasosa ${ela(m, 'à', 'ao')} ${nome(m)}`); perto(); m.junto(gestoDe(m, tio, new Muda(cMae, E.vu(0.3, yc, 0.24), { seg: 1.7, topo: 0.02, alto: 0.06, dobra: 0.26 }))); await faco(m, new Muda(cPar, E.vu(0.2, yc, -0.22), { seg: 1.8, topo: 0.02, alto: 0.06, dobra: 0.28, lado: 'E' })); await m.dorme(0.3); sent(tio); todos(); await diz(Pt, 'Levantem lá isso. À casa nova, e a quem a vai encher!');
  await pede(m, 'brinda', 'Brindar'); { const t = { seg: 2.8 }, B = (o, u) => new Brinda(o, E.vu(u, 1.1, 0), { ...t, aoTocar: u < 0 ? () => som(m, 'o_toque', 0.5, o) : undefined }); m.junto(gestoDe(m, tio, B(cTio, -0.36))); m.junto(gestoDe(m, mae, B(cMae, 0.34))); m.junto(gestoDe(m, e, B(cPar, 0.34))); await faco(m, B(cEu, -0.36)); } sent(tio, mae, e);
  // Dito e aceite: fica escrito na vida de quem joga
  const Sf = fam.s; Sf.carta = null; Sf.ped = 0; Sf.humor = 62 + round(pts * 4); a.fase = max(4, a.fase); n.m.amores.sobe(a, 6); g.stats.pedidos = (g.stats.pedidos || 0) + 1; m.d.aceite = 1; g.save?.(); const c = E.vu(0, 1.2, 0); g.audio.voz?.('claque', c.x, c.y, c.z); g.audio.success?.(); for (const x of [mae, tio, jov, e]) x.gesto(x === jov ? POSE.festeja : POSE.aplaude, 1e9); const sm = n.m.musica?.coluna?.({ id: 'pedido', sala: SALA, x: c.x, y: c.y, z: c.z, genero: 'semba', raio: 18, volume: 0.42, corte: 6000 }); m.noFim(() => sm?.para?.()); K.sembaPedido = sm;
  g.hud.banner('Pedido aceite', `${n.nome()} e ${a.p.nome}`, 'bom'); await diz(Pt, pick(T.CERIMONIA.fim)); await diz(Pm, pick(T.CERIMONIA.mae)); nos(); await m.dorme(0.5); n.m.gente.mom.dispara(`${n.nome()} e ${a.p.nome} · O pedido`, 5); await m.dorme(1.4); eles(); sent(mae, tio);
  await falas(m, [[mae$, 'E a festa? Uma casa dessas não leva a família toda.'], [TU, 'No quintal do Sô Adão. Ele já sabe.'], [tio$, 'Então daqui a uma semana. E eu levo a minha grade.'], ['dela', 'Tio, essa grade já era nossa.']]); await m.dorme(0.4); Hv.solta(); await levantoMe(m); m.d.pedido = 1;
}
export const PEDIDO = [{ nome: 'O alambamento', prepara, faz: oAlambamento }];
