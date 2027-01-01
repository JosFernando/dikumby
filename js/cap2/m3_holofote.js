// Capítulo 2, missão 3: «O holofote». Dez da noite, rua de trás da Comarca. Leva-se o cabo até à vala sem a luz das torres apanhar ninguém,
// dá-se o gancho à Lueji pela grade, puxa-se quando o gerador tosse, e ela sai. Tudo à vista e feito por quem joga.
// Quem a luz apanha volta atrás uns passos: ninguém dispara, ninguém se magoa, e os guardas desconfiam de uma gata. Sítios inventados.
import * as THREE from 'three';
import { Cable } from '../vehicle.js';
import { R, G as FG } from '../physics.js';
import { col } from '../geo.js';
import { mao } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { POSE, noCorpo } from '../gente/poses.js';
import { Fita, V, guiado, vaiPara } from '../cap1/cenas.js';
import { E, F, eixos } from '../cap1/m3_pecas.js';
import { brilho, passeia } from '../missoes/luz_ajuda.js';
import { DED, LUE, diz } from '../missoes/golpe.js';
import { VALA, gradeDaVala, poeGrade } from '../missoes/fuga_sitios.js';
import { Gerador, TUBOS, holofotes, ruaVazia, tubos } from '../missoes/rua_de_tras.js';
import { clamp, lerp, smooth } from '../util.js';
import { CABO, CONE, GANCHO, POSTO, TRASEIRA, amor, carrinha, cena, comDede, dede, noEngate, sitio, tapada } from './m2_cabo.js';
const { sin, cos, hypot, PI, min, max, abs } = Math, NORTE = PI, SUL = 0, LESTE = PI / 2, TU = 'Tu', TOR = 'Guarda da torre', Y = VALA.y, X = VALA.x, CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), A = V(), B = V(), C = V(), P = V(), D = V(), QT = new THREE.Quaternion();
const FAIXA = [-673.4, -669.5], RL = { x: 1250.25, z: -674.15 }, CON = { x: 1246.3, z: -681.4 }, LONGE = 6.3;
const noNicho = q => q.z > FAIXA[1] && abs(q.x - X) < VALA.w + 0.1, noMeio = q => abs(q.x - X) < TUBOS.folga && abs(q.z - TUBOS.z) < TUBOS.meio + 0.12, aSalvo = q => q.z < FAIXA[0] || noNicho(q) || noMeio(q);

// ---------- A rua, a noite e a luz ----------
function arma(m) {
  const K = cena(m, Y); if (K.armada) return K; K.armada = true; /* o Dedé que deu a missão é o mesmo que vem na carrinha */ if (m.quem && !m.quem.gone) { m.some(m.quem); m.quem = null; } const { g } = m, h = g.sky.hour; if (h < 21.95 || h > 23) m.hora(22.04); g.sky.envT = 99; m.semPolicia(); ruaVazia(m); tubos(m);
  const v = carrinha(m, { ...POSTO, yaw: NORTE }); v.lock = null; v.farois = false; v.ctl.hand = 1; m.noFim(() => { v.farois = undefined; }); noEngate(m, v); for (let i = 0; i < 3; i++) tapada(m, v, i); m.coisa(CONE, CON.x, m.chao(CON.x, CON.z), CON.z);
  const f = poeGrade(g); f.emprestada = f.visible = true; m.noFim(() => poeGrade(g)); noite(m, K); return K;
}
// As duas luzes andam sempre; quem elas apanham volta ao último sítio seguro, e o Dedé trata da torre
const GATA = [['Ó da rua! Quem anda aí?', 'Miau.', 'Ah. É a gata da cozinha.'], ['Essa gata traz um cabo atrás?', 'Miau… é o rabo.', 'Que rabo comprido.'], ['Ó gata, vai para casa!', 'Miau, chefe.', 'Assim é que é.']];
function noite(m, K) {
  const { g, p } = m, W = K.W = holofotes(m), N = K.N = { W, ger: new Gerador(m, W, 1e9), calma: false, mudo: false, apanhado: false, vezes: 0, tubos: false }; if (m.escolheu('marmita') === 'fogo') W.F[1].pontos = [[1276, -670.8, 1e9], [1278, -670.8, 1e9]];
  W.calmo = () => N.calma || N.apanhado || !!p.car || aSalvo(p.pos);
  const volta = async () => { const L = GATA[N.vezes++ % 3]; g.audio.fail?.(); g.fade(1); await m.dorme(0.45); const q = N.tubos ? { x: X, z: TUBOS.z } : { x: X + 0.5, z: -674.0 }; p.place(q.x, m.chao(q.x, q.z) + 0.05, q.z, SUL); p.cam.yaw = SUL; p.cam.t = null; g.fade(0); for (const F of W.F) F.vel *= 0.86; await m.falas([[TOR, L[0]], [DED, L[1]], [TOR, L[2]]]); W.k = 0; N.apanhado = false; };
  m.junto(m.espera(dt => { if (W.acabou) return true; if (!N.mudo) N.ger.passo(dt); const q = W.update(dt), s = p.pos; p.furtivo = !N.calma && !p.car && s.z > FAIXA[0] && s.z < -667 && abs(s.x - X) < 14; if (noMeio(s)) N.tubos = true; else if (s.z < FAIXA[0]) N.tubos = false; if (q && !N.apanhado) { N.apanhado = true; m.junto(volta()); } return false; })); m.noFim(() => { p.furtivo = false; });
}
// Dá para atravessar nos próximos segundos? Conta para onde cada luz vai
const limpo = (W, seg) => W.F.every(F => { if (!F.on) return true; const d = F.x - X, q = F.pontos[F.i % F.pontos.length], vem = (q[0] - F.x) * d < 0; return abs(d) > F.raio + 0.5 + (vem ? F.vel * seg : 0); });
// Atravessa-se até la(): a instrução diz quando esperar e quando correr
async function corre(m, a, la, seg, agora) {
  const { p } = m, W = cena(m).W; let tx = '', t = 1; await m.espera(dt => { t += dt || 0; m.marcaEm({ x: a.x, y: Y, z: a.z }, 0.8, 1.5); if (p.car) { if (tx !== 'c') { tx = 'c'; m.obj('Sai da carrinha'); } return false; } const fora = !aSalvo(p.pos), k = fora || limpo(W, seg) ? 'a' : 'e'; if (k !== tx && t > 0.45) { tx = k; t = 0; m.obj(k === 'a' ? agora : 'Espera que a luz passe'); } return la(p.pos) && p.grounded; }); m.semMarca(); m.obj('');
}

// ---------- O cabo ----------
// Um cabo que só se vê, entre dois pontos que mudam; assenta no chão onde não está esticado
function fio(m, de, ate, folga = 0.35) { const a = V(), b = V(), S = { mass: 80 }, c = new Cable(m.g, { pos: a, body: null, S }, V(), { pos: b, body: null, S }, V(), 6); c.chao = Y; const pinta = () => { if (c.dead) return; de(a); ate(b); c.len = a.distanceTo(b) + folga; c.render(); }, tira = brilho(m, pinta), fim = () => { tira(); if (!c.dead) c.release(); }; pinta(); m.noFim(fim); return fim; }
const engate = v => sitio(v, 0, 0.5, -v.S.L / 2 - 0.05);
// O rolo no chão gasta-se à medida que o gancho se afasta
function rolo(m, K) { const o = K.rolo; if (K.gasta) return; K.solta?.(); K.solta = null; if (K.man?.pt) { m.tiraCoisa(K.man.pt); K.man.pt = null; } K.fio1 ||= fio(m, engate(K.v), q => { o.getWorldPosition(q); q.y += 0.03; q.x -= 0.2; }); }
function gasta(m, K) { const o = K.rolo, { p } = m; K.gasta = brilho(m, () => { if (!o.parent) return; const k = clamp(1 - hypot(p.pos.x - RL.x, p.pos.z - RL.z) / LONGE, 0.08, 1); K.resto = min(K.resto ?? 1, k); o.scale.set(0.86 + 0.14 * K.resto, K.resto, 0.86 + 0.14 * K.resto); }); K.fio2 = fio(m, q => q.set(RL.x + 0.1, Y + 0.02 + 0.15 * (K.resto ?? 1), RL.z + 0.18), q => p.b.bones[10].getWorldPosition(q), 1.5); }
// O rolo já no chão e o gancho já na mão: é assim que se recomeça
function comGancho(m) { const K = arma(m); rolo(m, K); m.g.scene.add(K.rolo); K.rolo.position.set(RL.x, Y, RL.z); K.rolo.rotation.set(0, 0, 0); K.gk = m.coisa(GANCHO, RL.x, Y + 0.2, RL.z); m.leva(K.gk, 'mao'); K.gk.position.set(0, -0.12, 0.03); gasta(m, K); return K; }

// ---------- As pessoas ----------
function aoCone(m) { const dd = cena(m).dd; if (!dd || dd.gone) return; m.companheiro(dd, false); m.junto(m.anda(dd, CON.x + 0.35, CON.z + 0.75, { v: 1.5, r: 0.3, yaw: NORTE - 0.4, face: false }).then(() => dd.gesto?.(POSE.trabalha, 1e9))); }
function poeDede(m) { const dd = dede(m, CON.x + 0.35, CON.z + 0.75, NORTE - 0.4); dd.face = false; dd.gesto?.(POSE.trabalha, 1e9); return dd; }
// De gatas: joelhos e mãos no chão. f é a passada; w, quanto do corpo já lá está
function gatas(b, w, f) {
  if (!(w > 0.004) || b.rag) return; const o = b.bones, r = i => o[i].rotation, s = sin(f), q = b.root.position; o[0].position.y = lerp(o[0].position.y, 0.5 + abs(s) * 0.012, w); r(0).x = lerp(r(0).x, 1.26, w);
  for (const [i, k] of [[11, s], [14, -s]]) { r(i).x = lerp(r(i).x, -1.26 + k * 0.26, w); r(i + 1).x = lerp(r(i + 1).x, 1.52 + k * 0.1, w); r(i + 2).x = lerp(r(i + 2).x, 0.85, w); } r(1).x = lerp(r(1).x, 0.08, w); r(2).x = lerp(r(2).x, 0.04, w); r(3).x = lerp(r(3).x, -0.4, w); r(4).x = lerp(r(4).x, -0.55, w);
  eixos(b.root.rotation.y); for (const l of ['E', 'D']) { const sd = l === 'E' ? 1 : -1; A.copy(q).addScaledVector(F, 0.55 - sd * s * 0.12).addScaledVector(E, sd * 0.19); A.y = q.y + 0.015 + max(0, sd * cos(f)) * 0.05; mao(b, l, A, w, BAIXO, D.copy(F), 0.3, true); }
}
// A Lueji: q diz como ela está. j, de joelhos; g, de gatas; f, a passada; alvo, para onde olha; maos, o que fazem as mãos
function lueji(m, z = -667.28, q = { j: 1, g: 0 }) {
  const K = cena(m); if (K.lu && !K.lu.gone) return K.lu; const e = K.lu = m.pessoa('luejip', X - 0.03, z, NORTE, { nome: LUE, face: false, y: Y - 0.19 * q.j }), fita = new Fita(); K.q = { f: 0, curva: 0, alvo: null, fala: 0, maos: null, ...q };
  e.aposPose = (b, dt) => { const k = K.q; if (k.j > 0.004) { noCorpo(b, POSE.ajoelha, k.j, m.g.time, 0.9); inclina(b, 0.22 * k.j); } if (k.curva) inclina(b, k.curva); gatas(b, k.g, k.f); if (k.g < 0.5) fita.passo(b, dt, k.alvo, k.fala); k.maos?.(b, dt); }; return e;
}
const cabeca = (b, o) => b ? b.bones[4].getWorldPosition(o) : null;

// ---------- 1. Sem barulho ----------
async function semBarulho(m) {
  const { g, p } = m; await m.corta(['Rua de trás da Comarca', '22h03'], () => { const K = arma(m), v = K.v; p.place(POSTO.x + 1.8, m.chao(POSTO.x + 1.8, POSTO.z) + 0.1, POSTO.z, NORTE); p.enter(v, true); p.cam.t = null; g.focus.copy(v.pos); dede(m, POSTO.x - 2, POSTO.z); comDede(m); });
  const K = arma(m), v = K.v; m.junto(m.falas([[DED, 'Eu fico no cone, a parecer que trabalho.'], [TU, 'Isso é que é representar.'], [DED, 'Tu levas o cabo. Sem barulho.']])); await m.sai('Sai da carrinha'); v.lock = 'Ainda não'; await m.espera(() => !K.dd.gone); aoCone(m);
  const ro = K.rolo; m.obj('Tira o rolo da caixa da carrinha'); await m.tira(v, ro, { texto: 'Tirar o rolo', r: 1.7, alt: 1.3, txt: 'Tira o rolo da caixa da carrinha' }); rolo(m, K); g.audio.ruido?.('o_metal', 0.2);
  await m.poe({ x: RL.x, y: Y, z: RL.z, yaw: 0 }, { texto: 'Pousar o rolo', r: 1.5, alt: 0.7, txt: 'Pousa o rolo no chão, devagarinho' }); g.audio.ruido?.('o_toque', 0.25); m.junto(m.fala(DED, 'Nem a gata da cozinha te ouviu.'));
  K.gk = m.coisa(GANCHO, RL.x + 0.14, Y + 0.24, RL.z + 0.16); K.gk.rotation.set(1.2, 0.5, 0); await m.pega(K.gk, { como: 'mao', texto: 'Pegar no gancho', r: 1.5, alt: 0.7, txt: 'Pega no gancho, na ponta do cabo' }); K.gk.position.set(0, -0.12, 0.03); K.gk.rotation.set(0, 0, 0); gasta(m, K);
}

// ---------- 2. A faixa de luz ----------
async function faixa(m) {
  const K = arma(m), { p } = m; m.junto(m.falas([...(m.escolheu('marmita') === 'fogo' ? [[DED, 'Uma das luzes nem se mexe.'], [DED, 'O Bonifácio ainda está no barril.']] : [[DED, 'Duas luzes. Nenhuma pára quieta.']]), [DED, 'Esconde-te entre os tubos.']]));
  await corre(m, { x: X, z: TUBOS.z }, q => noMeio(q) || noNicho(q), 0.95, 'Agora! Corre para entre os tubos'); if (!noNicho(p.pos)) { m.junto(m.fala(TU, 'Mais um bocado…')); await corre(m, { x: X, z: -669.1 }, noNicho, 0.85, 'Agora! Corre para a vala'); } m.g.audio.ui?.(1);
}

// ---------- 3. Pela grade ----------
// O caminho do gancho, no espaço da grade: entra por um vão, dá a volta por trás dos varões e sai por outro
const H = 0.25, ENTRA = -0.225, sai = k => k === 'um' ? -0.075 : 0.225;
function laco(k) { const a = ENTRA, o = sai(k), c = (a + o) / 2; return new THREE.CatmullRomCurve3([[a, H, -0.2], [a, H, -0.05], [a + 0.012, H, 0.045], [c, H - 0.006, 0.066], [o - 0.012, H, 0.045], [o, H, -0.05], [o - 0.015, H - 0.01, -0.13], [c, H - 0.03, -0.16], [a + 0.035, H - 0.025, -0.16]].map(q => V(...q)), false, 'centripetal'); }
const CORDA = c => g => g.tube(c.getSpacedPoints(44).map(q => q.toArray()), 0.012, 7, col('#a5935f'));
// Põe o laço e o gancho na grade e mostra-os até u (0 a 1)
function naGrade(m, K, k) { const c = laco(k), f = gradeDaVala(m.g), o = m.coisa(CORDA(c), 0, 0, 0), gk = K.gg = m.coisa(GANCHO, 0, 0, 0); for (const q of [o, gk]) { q.removeFromParent(); f.add(q); } const n = o.geometry.index.count, t = V(); return K.laco = { c, o, gk, ve: u => { o.geometry.setDrawRange(0, max(0, Math.floor(n * u / 3) * 3)); c.getPointAt(clamp(u, 0, 1), gk.position); c.getTangentAt(clamp(u, 0.001, 0.999), t); gk.quaternion.setFromUnitVectors(CIMA, t.negate()); gk.position.addScaledVector(t, -0.1); } }; }
const ponto = (f, q, o) => o.copy(q).applyQuaternion(f.quaternion).add(f.position);
async function pelaGrade(m) {
  const K = arma(m), { L } = K, { g, p } = m, f = gradeDaVala(g), lu = lueji(m), he = V(), hl = V(), fe = new Fita(), par = amor(m), fogo = m.escolheu('marmita') === 'fogo'; await m.usa({ x: X, y: Y + 0.3, z: VALA.z - 0.75 }, 'Ajoelhar à grade', 0, { r: 1.35, alt: 1.1, anel: 0.7, txt: 'Ajoelha-te à grade' }); m.obj(''); K.N.calma = true;
  const luz = brilho(m, () => g.fx.lume(X - 0.3, Y + 1.5, VALA.z - 1.3, 4.6, [2.3, 2.0, 1.6])); let quem = null, fase = 0, t = 0, u = 0, w = 0, LA = null, cai = 0; const falas = async Z => { for (const [q, x] of Z) { quem = q; plano(q === LUE ? rosto : dentro); await m.fala(q, x); } quem = null; }, plano = q => { if (agora === q) return; agora = q; L.ve(q.de, q.olha, q.fov, { ate: q.ate, seg: 9, dura: 0.04, livre: true }); }; let agora = null;
  /* cada rosto vê-se por um vão da grade: a câmara está alinhada com ele */ const ombro = { de: [X + 0.62, 1.16, VALA.z - 1.62], olha: [X - 0.1, 0.84, VALA.z + 0.5] }, rosto = { de: [X + 0.46, 1.1, VALA.z - 0.64], ate: [X + 0.45, 1.08, VALA.z - 0.58], olha: [X - 0.03, 0.93, VALA.z + 0.66], fov: 40 }, dentro = { de: [X - 0.645, 1.02, VALA.z + 1.12], ate: [X - 0.63, 1.02, VALA.z + 1.05], olha: [X + 0.02, 0.98, VALA.z - 0.6], fov: 44 }, maosP = { de: [X - 0.66, 1.2, VALA.z - 0.78], olha: [X - 0.02, 0.82, VALA.z] };
  L.ve(ombro.de, ombro.olha, 44, { ate: [X + 0.54, 1.12, VALA.z - 1.5], seg: 9, livre: true });
  await guiado(m, async G => {
    await vaiPara(m, G, { x: X, z: VALA.z - 0.6 }, SUL, 1.2, 2.5); const alto = (z, x, h, o) => o.set(X + x, Y + h, VALA.z + z);
    K.q.maos = (b, dt) => { cabeca(b, hl); K.q.alvo = he.y ? he : null; K.q.fala = quem === LUE ? 1 : 0; eixos(b.root.rotation.y); if (fase < 1) mao(b, 'E', alto(0.045, -0.3, 0.9, A), 1, P.copy(F), D.copy(CIMA), 0.4, true); else { const k = smooth(0.7, 1.5, t) * (1 - smooth(LA.t3, LA.t3 + 0.5, t)); mao(b, 'E', alto(0.045, -0.3, 0.9, A), 1 - k, P.copy(F), D.copy(CIMA), 0.4, true); if (k > 0) { LA.c.getPointAt(clamp(u - 0.02, 0.2, 0.68), B); ponto(f, B, B); B.z = max(B.z, VALA.z + 0.03); mao(b, 'E', B, k, P.copy(E).negate(), D.copy(F), 0.4, true); } } };
    G.apos = (b, dt) => {
      w = min(1, w + dt * 1.6 * (cai ? -1 : 1)); if (w < 0) w = 0; noCorpo(b, POSE.ajoelha, smooth(0, 1, w), g.time, 0.9); cabeca(b, he); fe.passo(b, dt, hl.y ? hl : null, quem === TU ? 1 : 0); eixos(b.root.rotation.y); if (fase) t += dt;
      /* a esquerda segura-se a um varão; a direita tem o gancho, mete-o pelo vão e fica a segurar o cabo; depois a esquerda recebe-o do outro lado */
      const barra = alto(-0.045, 0.3, 0.92, A); if (fase < 1) { mao(b, 'E', barra, w, P.copy(F), D.copy(CIMA), 0.4, true); if (quem !== TU) mao(b, 'D', alto(-0.42, -0.24, 0.66, B), w, P.copy(E), D.copy(F).addScaledVector(BAIXO, 0.4), 0.4, true); return; }
      const k = smooth(LA.t2 - 0.5, LA.t2, t) * (1 - smooth(LA.t4 + 0.3, LA.t4 + 0.8, t)); mao(b, 'E', barra, w * (1 - k), P.copy(F), D.copy(CIMA), 0.4, true); if (k > 0) { LA.c.getPointAt(clamp(u - 0.02, 0.7, 1), B); ponto(f, B, B); B.z = min(B.z, VALA.z - 0.05); mao(b, 'E', B, k * w, P.copy(E).negate(), D.copy(F), 0.4, true); }
      LA.c.getPointAt(clamp(u - 0.03, 0, 0.07), C); ponto(f, C, C); mao(b, 'D', C, w * smooth(0, 0.5, t), P.copy(E), D.copy(F), 0.4, true);
    };
    await m.dorme(1); const jura = m.escolheu('jura') === 'plano';
    await falas(fogo ? [[LUE, 'Cheiras a gindungo.'], [TU, 'Culpa da tua mãe.']] : [[LUE, 'Dez e quatro. Atrasaste-te.'], [TU, 'Havia trânsito de gatas.']]);
    await falas(par ? [[TU, 'Estás bem?'], [LUE, 'Agora estou.']] : [[LUE, 'Vieste mesmo.'], [TU, jura ? 'Era o plano.' : 'Prometi, não foi?']]); plano(rosto); quem = LUE; const r = await m.escolha('gancho', lu, LUE, ['Passa-me o gancho. Onde é que o prendo?'], [{ t: 'Num varão. É mais rápido.', v: 'um' }, { t: 'Em três varões. Aguenta melhor.', v: 'tres' }]); quem = null;
    /* a mão dela recebe-o do lado de dentro, passa-o por trás dos varões e devolve-o */ const T1 = 1.5, T2 = r === 'um' ? 2.9 : 3.7; LA = { ...naGrade(m, K, r), t2: T2 + 0.5, t3: T2 + 0.3, t4: T2 + 1.9 }; LA.ve(0); LA.o.visible = false; LA.gk.visible = false; agora = null; L.ve(maosP.de, maosP.olha, 40, { ate: [X - 0.56, 1.14, VALA.z - 0.72], seg: 7, dura: 0.04, livre: true }); K.rolo.visible = false; K.fio1?.(); K.fio2?.(); K.fio1 = K.fio2 = null; K.fio = fio(m, engate(K.v), q => { LA.c.getPointAt(0, q); ponto(f, q, q); }, 0.6);
    fase = 1; t = 0; m.largaPeso(); LA.gk.visible = LA.o.visible = true; let som = 0; await m.espera(() => { u = t < T1 ? lerp(0.02, 0.24, smooth(0.5, T1, t)) : t < T2 ? lerp(0.24, 0.62, smooth(T1 + 0.1, T2, t)) : t < T2 + 0.6 ? lerp(0.62, 0.74, smooth(T2, T2 + 0.6, t)) : lerp(0.74, 1, smooth(T2 + 0.8, LA.t4, t)); LA.ve(u); if (t > T1 && som < 1) { som = 1; g.audio.ruido?.('o_metal', 0.25); } if (t > LA.t4 && som < 2) { som = 2; g.audio.golpe?.('chapa', 0.3, X, Y + 0.8, VALA.z); } return t > LA.t4 + 0.9; });
    await falas([[LUE, r === 'um' ? 'Um só. Que seja dos bons.' : 'Três. Daqui só sai com a parede.'], [LUE, 'Puxa só quando o gerador tossir.'], [LUE, 'Senão acordas a prisão toda.'], [TU, par ? 'Encosta-te ao fundo. Já venho.' : 'Encosta-te ao fundo.']]); cai = 1; p.cam.yaw = NORTE; p.cam.pitch = 0.16; p.cam.t = null; L.solta(); await m.dorme(0.7);
  }); K.q.maos = null; K.q.alvo = null; luz(); L.solta(); K.N.calma = false;
}

// ---------- 4. Puxa com a tosse ----------
const gancho = m => m.escolheu('gancho') === 'um' ? 'um' : 'tres';
function preso(m) { const K = arma(m); if (!K.laco) { naGrade(m, K, gancho(m)).ve(1); rolo(m, K); K.rolo.visible = false; K.fio1?.(); K.fio1 = null; } return K; }
const agua = m => m.escolheu('agua') === 'conduta' ? 'É a conduta, chefe!' : 'É a fuga de água, chefe!';
async function puxa(m) {
  const K = preso(m), { L, N, W } = K, { g, p } = m, v = K.v, f = gradeDaVala(g), um = gancho(m) === 'um', QUANTOS = um ? 2 : 3, BARULHO = [['Que barulho é esse?', agua(m)], ['Isso não é água, é um camião!', 'É água com muita força, chefe!'], ['Se rebentar, não fui eu!', 'Nem eu, chefe!']]; lueji(m); Object.assign(K.q, { j: 1, g: 0 });
  K.fio ||= fio(m, engate(v), q => { K.laco.c.getPointAt(0, q); ponto(f, q, q); }, 0.6); Object.assign(N.ger, { bom: 5.4, mau: 3.2, t: 3 }); v.lock = null; m.junto(m.falas([[DED, 'Quando ele tosse, a luz vai abaixo.'], [DED, 'Volta para a carrinha. Com jeito.']])); await m.entra(v, 'Volta para a carrinha quando a luz passar'); N.calma = true; v.ctl.hand = 0;
  let c = null, k = 0, n = 0, bar = 0, graca = 0, av = 0, vezes = 0, tx = '', vista = false; const anc = { pos: f.position, body: null, S: { mass: 2600 } }, solta = () => { if (c && g.cable === c) p.dropCable(); else if (c && !c.dead) c.release(); c = null; }; m.noFim(solta);
  const prende = () => { if (c && !c.dead && g.cable === c) return; if (g.cable) p.dropCable(); K.fio?.(); K.fio = null; const a = v.world(TRASEIRA(v), A), la = V(ENTRA, H, -0.2); g.cable = c = new Cable(g, anc, la, v, TRASEIRA(v), max(hypot(a.x - f.position.x - la.x, a.y - f.position.y - la.y, a.z - f.position.z - la.z), 5.5) + 0.35); c.chao = Y; c.atado = true; };
  const olha = on => { if (on === vista) return; vista = on; if (!on) return L.O.solta(L); m.n.cine = false; L.O.usa((q, o) => { q.set(X + 6.4, Y + 2.8, -684.4); o.set(X + 0.3, Y + 0.9, -671.9); return 54; }, L, 1.1); };
  m.junto(m.falas([[DED, 'Ouve o gerador.'], [DED, 'Tosse, acelera. Cala-se, pára.']])); await m.espera(dt => {
    dt ||= 0; olha(p.car === v); if (p.car !== v) { if (tx !== 'v') { tx = 'v'; m.obj('Volta para a carrinha'); g.hud.race(); } m.marcaEm(v, 2.4, 3); return false; } if (tx === 'v') m.semMarca(); prende(); const ger = N.ger; graca = ger.mal ? 0.35 : graca - dt; const tosse = graca > 0, gas = v.ctl.throttle > 0.25, x = tosse ? 'p' : 'e'; if (x !== tx) { tx = x; m.obj(tosse ? 'Agora! Acelera!' : 'Espera que o gerador tussa'); }
    if (tosse && gas && c.tension > 4000) k += dt / (um ? 1.5 : 1.25); else if (gas && !tosse) bar += dt / (um ? 1.1 : 1.5); bar = max(0, bar - dt * 0.22); g.hud.race(null, null, null, bar > 0.02 && !tosse ? min(1, bar) : min(1, (n + k) / QUANTOS), bar > 0.02 && !tosse ? 'Barulho' : 'A grade está a ceder');
    if (bar >= 1) { bar = 0; if (g.time > av) { av = g.time + 6; const Z = BARULHO[vezes++ % 3]; m.junto(m.falas([[TOR, Z[0]], [DED, Z[1]]])); } }
    if (k >= 1) { k = 0; n++; f.position.z -= 0.18; f.rotation.x = -0.05 * n; const q = f.position; g.audio.golpe?.('chapa', 1, q.x, q.y, q.z); g.audio.burst?.(0.35, 1500, 160, 0.4); g.audio.tone?.(190, 60, 0.45, 0.16, 'square'); g.fx.sparks(q, 14); g.fx.dust(q, 7, [0.4, 0.36, 0.3], 0.35); if (n < QUANTOS) { g.vida.fala.diz({ x: q.x, y: q.y + 0.6, z: q.z }, 'Crac!', 1.4, 0, 'crac'); solta(); } } return n >= QUANTOS;
  }); g.hud.race(); m.obj(''); solta(); /* a grade soltou-se: o pé vai ao travão, para a carrinha não fugir rua fora */ trava(m); await voa(m, K); await m.falas([[DED, 'Xé. O gerador calou-se de vez.'], [TU, 'E a luz também.']]); olha(false);
}
export const FORA = { x: 1227, z: -682.6 }; /* na faixa que vai para o mar */
export const trava = m => { if (m.p.car) m.p.preso = true; m.noFim(() => { m.p.preso = false; }); };
// A grade salta do muro, cai de chapa no chão entre os tubos e a carrinha, e o gerador não aguenta
const CAIDA = { x: X - 0.5, y: Y + 0.05, z: -673.12 }, DEITA = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2, 0, 0.14, 'YXZ'));
async function voa(m, K) { const { g } = m, f = gradeDaVala(g), a = f.position.clone(), q = f.quaternion.clone(); let t = 0; await m.espera(dt => { t += dt || 0; const u = min(1, t / 0.62); f.position.set(lerp(a.x, CAIDA.x, u), lerp(a.y, CAIDA.y, u) + 0.55 * sin(PI * u) * (1 - u * 0.4), lerp(a.z, CAIDA.z, u)); f.quaternion.copy(q).slerp(DEITA, smooth(0.15, 1, u)); return u >= 1; }); g.audio.golpe?.('chapa', 1, CAIDA.x, Y, CAIDA.z); g.fx.sparks(f.position, 12); g.fx.dust(f.position, 10, [0.4, 0.36, 0.3], 0.35); apaga(K); g.audio.burst?.(0.7, 300, 40, 0.35); K.fora = true; }
const apaga = K => { K.N.mudo = true; K.N.calma = true; for (const F of K.W.F) F.on = false; };
function caida(m) { const K = preso(m), f = gradeDaVala(m.g); f.position.set(CAIDA.x, CAIDA.y, CAIDA.z); f.quaternion.copy(DEITA); apaga(K); K.fora = true; return K; }

// ---------- 5. Corre, Lueji ----------
// A grade deixa de ser um desenho: pesa, e vai de rasto atrás da carrinha
// rot: como está deitada; fixo: altura do chão, ou null para seguir a estrada; curto: já vem colada à traseira
export function ferro(m, K, { rot = DEITA, fixo = Y, curto = false } = {}) {
  let comp = curto ? 2.7 : max(4.2, K.v.world(TRASEIRA(K.v), V()).distanceTo(gradeDaVala(m.g).position) + 0.4), livre = false;
  const { g } = m, W = g.phys.world, f = gradeDaVala(g), v = K.v, b = W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(f.position.x, (fixo ?? m.chao(f.position.x, f.position.z)) + 0.1, f.position.z).setRotation(rot).setAngularDamping(2).setLinearDamping(0.15)); W.createCollider(R.ColliderDesc.cuboid(0.76, 0.56, 0.05).setMass(110).setFriction(0.5).setCollisionGroups(FG.PROP), b); let ras = 0, esticado = 0;
  const larga = () => { livre = true; if (g.cable?.b?.ferro) m.p.dropCable(); }, tira = () => { if (fim.removed) return; larga(); if (K.fe === b) K.fe = null; fim.removed = true; W.removeRigidBody(b); }; m.noFim(tira); K.fe = b; brilho(m, () => { if (fim.removed) return; const t = b.translation(), q = b.rotation(), u = b.linvel(), a = 1 / 120 - (g.acc || 0); f.position.set(t.x - u.x * a, t.y - u.y * a, t.z - u.z * a); f.quaternion.set(q.x, q.y, q.z, q.w); });
  const fim = { body: b, S: { mass: 280 }, pos: f.position, ferro: true }, CURTO = 2.7, ata = () => { if (livre || g.cable?.b === fim || !K.fe) return; if (g.cable) m.p.dropCable(); g.cable = new Cable(g, v, TRASEIRA(v), fim, V(0, 0.53, 0), max(CURTO, comp)); g.cable.chao = fixo ?? m.chao(f.position.x, f.position.z); g.cable.atado = true; }; /* entrar num carro larga o cabo: este está mesmo atado, e volta a prender-se */
  m.junto(m.espera(dt => { if (fim.removed) return true; ata(); if (fixo === null && g.cable?.b === fim) g.cable.chao = m.chao(f.position.x, f.position.z); /* a folga do cabo embrulha-se no gancho: a grade vem colada à traseira e vê-se */ if (v.speed > 1.5) { comp = max(CURTO, comp - (dt || 0) * 1.8); if (g.cable?.b === fim) g.cable.len = comp; } const u = b.linvel(), s = hypot(u.x, u.z), t = b.translation(); /* presa numa esquina ou num poste: o puxão solta-a, e ela volta para trás da carrinha */ if (fixo === null && !livre) { const a = v.world(TRASEIRA(v), V()), dx = t.x - a.x, dz = t.z - a.z, d = hypot(dx, dz); esticado = d > comp + 2.4 ? esticado + (dt || 0) : 0; if (esticado > 0.12 || d > comp + 6) { esticado = 0; const k = (comp + 0.5) / d, x = a.x + dx * k, z = a.z + dz * k, w = v.vel; b.setTranslation({ x, y: m.chao(x, z) + 0.16, z }, true); b.setLinvel({ x: w.x, y: 0.6, z: w.z }, true); g.fx.sparks({ x: t.x, y: t.y, z: t.z }, 10); g.audio.golpe?.('chapa', 0.7, t.x, t.y, t.z); } } if (s > 2.5 && (ras -= dt || 0) < 0) { ras = 0.08; g.fx.sparks({ x: t.x, y: t.y - 0.03, z: t.z }, 2, { x: u.x * 0.6, z: u.z * 0.6 }); g.audio.ruido?.('o_metal', 0.4 * clamp(s / 12, 0.2, 1)); } return false; })); return K.ferro = { b, fim, larga, tira };
}
async function correLueji(m) {
  const K = caida(m), { L, N, W } = K, { g, p } = m, v = K.v, lu = lueji(m), q = K.q, par = amor(m), T = { x: X + 0.42, z: -672.95 }; Object.assign(q, { j: 1, g: 0 }); v.ctl.hand = 1; trava(m); let seg = null; const luz = brilho(m, () => g.fx.lume(lu.pos.x + 0.7, Y + 1.9, lu.pos.z - 1.4, 5.5, [2.7, 2.2, 1.6]));
  /* sai de gatas, do escuro para a rua */ L.ve([X + 0.62, 0.72, -672.3], [X - 0.02, 0.5, -668.2], 46, { ate: [X + 0.5, 0.95, -672.9], olhaAte: [X, 0.72, -669.9], seg: 6, livre: true }); await m.espera(dt => { q.g = min(1, q.g + (dt || 0) * 2); q.j = 1 - q.g; lu.chao = Y - 0.19 * q.j; lu.pos.y = lu.chao; return q.g >= 1; }); let anda = 0; const V0 = 0.72;
  await m.espera(dt => { dt ||= 0; anda = min(V0, anda + dt * 1.6); lu.pos.z -= anda * dt; lu.yaw = NORTE; q.f += anda * dt * 7.5; if ((seg = (seg || 0) + dt) > 0.42) { seg = 0; g.audio.ruido?.('o_pano', 0.16); } return lu.pos.z < -670.1; }); await m.espera(dt => { q.g = max(0, q.g - (dt || 0) * 1.1); return q.g <= 0; });
  L.ve([X + 0.66, 1.5, -672.35], [X, 1.34, -670.1], 40, { ate: [X + 0.5, 1.5, -672.15], seg: 6, dura: 0.5, livre: true }); await m.fala(LUE, 'Cheira a esgoto.'); q.fala = 0; await m.fala(LUE, 'Não. Cheira a liberdade.'); m.junto(m.fala(DED, 'Lindo. Agora corre!'));
  /* corre, e o pé apanha o canto da grade */ L.ve([X + 3.7, 1.55, -676.3], lu, 46, { seg: 1, dura: 0.04 }); await passeia(m, lu, [[X + 0.3, -671.4], [T.x, T.z + 0.25]], 3.2, NORTE); g.audio.golpe?.('chapa', 0.35, T.x, Y, T.z); g.audio.voz?.('esforco', T.x, Y + 1, T.z); await m.espera(dt => { q.g = min(1, q.g + (dt || 0) * 3.4); lu.pos.z -= (1 - q.g) * (dt || 0) * 1.7; return q.g >= 1; }); g.audio.ruido?.('d_bate', 0.5); g.fx.dust(V(lu.pos.x, Y, lu.pos.z - 0.4), 8, [0.34, 0.31, 0.26], 0.3); await m.dorme(0.5); m.junto(m.fala(LUE, 'Ai! Tropecei na grade!')); await m.espera(dt => { q.g = max(0, q.g - (dt || 0) * 1.4); q.j = 1 - q.g; return q.g <= 0; }); await m.dorme(0.5); p.preso = false; L.solta();
  /* quem conduz sai, dá-lhe a mão e ela levanta-se */ const he = V(), hl = V(), fe = new Fita(); q.alvo = he; q.maos = b => cabeca(b, hl); m.junto(m.espera(() => { if (p.car) he.set(v.pos.x, v.pos.y + 1, v.pos.z); return K.pe; })); await m.usa(lu, 'Dar a mão à Lueji', 0, { r: 1.6, alt: 1.3, anel: 0.8, txt: 'Sai e dá a mão à Lueji' }); m.obj('');
  L.ve([X - 1.75, 1.35, lu.pos.z - 1.5], [lu.pos.x, 0.92, lu.pos.z - 0.35], 44, { ate: [X - 1.6, 1.45, lu.pos.z - 1.4], seg: 5, livre: true });
  await guiado(m, async G => {
    const z = lu.pos.z - 0.78; await vaiPara(m, G, { x: lu.pos.x - 0.06, z }, SUL, 1.5, 2.5); let t = 0; const M = V(), w = () => smooth(0.15, 0.7, t) * (1 - smooth(2.5, 3, t)), sobe = () => smooth(0.95, 2.1, t), junta = () => M.set(lu.pos.x - 0.03, Y + lerp(0.68, 1.06, sobe()), lu.pos.z - 0.4);
    G.apos = (b, dt) => { t += dt; q.j = 1 - sobe(); q.curva = 0.3 * sin(PI * sobe()); inclina(b, 0.5 * w() * (1 - 0.6 * sobe())); cabeca(b, he); fe.passo(b, dt, hl.y ? hl : null, 0); eixos(b.root.rotation.y); junta(); mao(b, 'D', A.copy(M).addScaledVector(E, -0.02), w(), P.copy(E).addScaledVector(CIMA, 0.2), D.copy(F), 0.4, true); };
    q.maos = b => { cabeca(b, hl); eixos(b.root.rotation.y); junta(); mao(b, 'D', A.copy(M).addScaledVector(E, -0.02), w(), P.copy(E).addScaledVector(CIMA, 0.2), D.copy(F), 0.4, true); }; await m.espera(() => t > 1.2); m.junto(m.falas(par ? [[TU, 'Apanhei-te.'], [LUE, 'Não me largues.']] : [[LUE, 'Até deitada me queria prender.'], [TU, 'Já não prende ninguém.']])); await m.espera(() => t > 3.1);
  }); K.pe = true; q.maos = null; q.alvo = null; q.j = 0; q.curva = 0; L.solta(); luz(); lu.chao = undefined;
  /* volta a luz, e com ela a confusão */ N.mudo = false; Object.assign(N.ger, { bom: 1e9, t: 1e9, mal: false }); for (const F of W.F) F.on = true; g.audio.burst?.(0.4, 200, 60, 0.4); m.junto(m.falas([[TOR, 'Voltou a luz! Tudo em ordem.'], [TOR, 'Tudo, menos… a grade?!'], [DED, 'Para dentro! Para dentro!']])); ferro(m, K); m.companheiro(lu); const dd = poeDede(m); dd.larga?.(); m.companheiro(dd); v.lock = null; await m.entra(v, 'Corre com ela para a carrinha'); v.ctl.hand = 0; v.farois = undefined;
  let tx = ''; const daqui = v.pos.clone(); await m.espera(() => { if (p.car !== v) { if (tx !== 'v') { tx = 'v'; m.obj('Volta para a carrinha'); } m.marcaEm(v, 2.4, 3); return false; } if (tx !== 'a') { tx = 'a'; m.obj('Arranca! Vira à esquerda'); } m.marcaEm({ x: FORA.x, y: m.chao(FORA.x, FORA.z), z: FORA.z }, 2.6, 2.4); g.setRoute(FORA.x, FORA.z, true); return hypot(v.pos.x - FORA.x, v.pos.z - FORA.z) < 6.5 || hypot(v.pos.x - daqui.x, v.pos.z - daqui.z) > 15; }); m.semMarca(); g.setRoute(); m.obj(''); await m.falas([[LUE, 'Porque é que isto faz tanto barulho?'], [DED, 'Trazemos a grade atrás.']]); W.fim(); m.d.v = null; m.mod.esc.livre = 1;
}

// ---------- Os recomeços ----------
const noSitio = (m, x, z, yaw) => { arma(m); m.poeJogador(x, z, yaw); m.g.focus.copy(m.p.pos); poeDede(m); };
const aoVolante = m => { const { g, p } = m, v = arma(m).v; if (p.car !== v) { p.place(POSTO.x + 1.8, m.chao(POSTO.x + 1.8, POSTO.z) + 0.1, POSTO.z, NORTE); p.enter(v, true); } p.cam.t = null; g.focus.copy(v.pos); poeDede(m); };
export const passos = [
  { nome: 'Sem barulho', faz: semBarulho },
  { nome: 'A faixa de luz', prepara: m => { noSitio(m, X + 0.5, -674.0, SUL); comGancho(m); }, faz: faixa },
  { nome: 'Pela grade', prepara: m => { noSitio(m, X, -669.2, SUL); comGancho(m); }, faz: pelaGrade },
  { nome: 'Puxa com a tosse', prepara: m => { noSitio(m, X, -669.2, NORTE); preso(m); }, faz: puxa },
  { nome: 'Corre, Lueji', prepara: m => { aoVolante(m); caida(m); }, faz: correLueji },
];
