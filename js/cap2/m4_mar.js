// Capítulo 2, missão 4: «O nascer do sol», segunda metade. Empurra-se a chata com as ondas, passa-se pela luz da patrulha de motor calado,
// vê-se o dia nascer no mar com a folha da caixa 17 na mão, e acaba-se à mesa do quintal com toda a gente. Tudo à vista e feito por quem joga.
// A luz da patrulha só faz perguntas: ninguém dispara nem se magoa. Sítios e gente inventados.
import * as THREE from 'three';
import { Boat } from '../barco.js';
import { Body } from '../people.js';
import { R } from '../physics.js';
import { col } from '../geo.js';
import { waveHeight } from '../water.js';
import { SEA } from '../mapa.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { POSE } from '../gente/poses.js';
import { cenario as cozinha } from '../cap1/cozinha.js';
import { Boca, Fita, Planos, V, guiado, pede, sentaPessoa, vaiPara } from '../cap1/cenas.js';
import { E, F, eixos, folha } from '../cap1/m3_pecas.js';
import { PANO, TACHO_CALULU, TACHO_FUNGE } from './marmita.js';
import { Vigias } from '../missoes/vigias.js';
import { brilho, passeia } from '../missoes/luz_ajuda.js';
import { DED, JOA, LUE, diz, tira } from '../missoes/golpe.js';
import { quintal } from '../trilhos/comum.js';
import { clamp, lerp, smooth } from '../util.js';
import { CAP2 } from './linha.js';
import { amor, cena } from './m2_cabo.js';
import { CAC, CHATA, comLue, festaPronta, naAreia, naBorda, passos as naPraia, poeChata } from './m4_praia.js';
const { sin, cos, atan2, hypot, PI, min, max, abs, random } = Math, NORTE = PI, SUL = 0, LESTE = PI / 2, OESTE = -PI / 2, TU = 'Tu', BET = 'Tio Beto', ROS = 'Dona Rosalina', PAT = 'Patrulha', CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), A = V(), B = V(), C = V(), P = V(), D = V(), QY = new THREE.Quaternion(), QX = new THREE.Quaternion(), EX = V(1, 0, 0);
const som = (m, n, v = 0.3) => m.g.audio.ruido?.(n, v), FUNDO = CHATA.z - 10.4; /* daqui para lá a chata já flutua */
const LUGAR = { lue: [-0.3, -0.33, -0.72], ded: [0, -0.33, 0.9] };

// ---------- Gente a bordo ----------
// Corpos sentados na chata. Quem entra à vista passa por cima da borda até ao banco
class Bordo {
  constructor(m, b) {
    this.m = m; this.b = b; this.L = new Map(); this.baixa = 0; b.render = (a, dt) => { Boat.prototype.render.call(b, a, dt); this.desenha(dt || 0); }; m.noFim(() => this.fim());
  }
  entra(k, look, lugar, { yaw = 0, de = null, variante = 0 } = {}) { const q = { c: new Body(this.m.g, look, 1, variante), lugar, yaw, de, t: de ? 0 : 9, fita: new Fita(), alvo: null, fala: 0, apos: null }; this.L.set(k, q); return q; }
  desenha(dt) {
    const { b } = this, on = b.dCam < 170, pe = b.pendura; for (const q of this.L.values()) {
      q.c.root.visible = on; if (!on) continue; q.t += dt; b.pendura = q.lugar; b.senta(q.c, dt, true); const r = q.c.root, o = q.c.bones; if (q.yaw) r.quaternion.multiply(QY.setFromAxisAngle(CIMA, q.yaw)); if (q.de && q.t < 1.3) { const u = smooth(0, 1.25, q.t); A.copy(r.position); r.position.lerpVectors(q.de, A, u); r.position.y += 0.5 * sin(PI * u); }
      for (const [i, s] of [[5, 1], [8, -1]]) { /* mãos nos joelhos */ o[i].rotation.set(-0.5, 0, s * 0.07); o[i + 1].rotation.set(-0.78, 0, -s * 0.12); o[i + 2].rotation.set(0.25, 0, 0); } if (this.baixa > 0.01) { o[1].rotation.x += 0.55 * this.baixa; o[2].rotation.x += 0.4 * this.baixa; o[4].rotation.x += 0.25 * this.baixa; } q.fita.passo(q.c, dt, q.alvo, q.fala); q.apos?.(q.c, dt);
    } b.pendura = pe;
  }
  fim() { if (!this.L) return; delete this.b.render; for (const q of this.L.values()) { q.c.root.parent?.remove(q.c.root); q.c.dispose?.(); } this.L = null; }
}
const aBordo = (m, K) => { if (K.bordo?.L) return K.bordo; const T = K.bordo = new Bordo(m, K.ch); return T; };
const todosSentados = (m, K) => { const T = aBordo(m, K); if (!T.L.size) { for (const e of [K.lu, K.dd]) if (e && !e.gone) m.some(e); K.lu = K.dd = null; T.entra('lue', 'luejic', LUGAR.lue, { yaw: PI }); T.entra('ded', 'dede', LUGAR.ded); } return T; };

// ---------- 4. Empurra a chata ----------
const POPA = 3.52;
// Onde está a chata a meio do caminho: pousada na areia ou já na água, conforme o que for mais alto
function casco(m, b, z, passo) { const c = m.g.city, t = m.g.time, h = Z => max(c.height(CHATA.x, Z) + 0.1, waveHeight(CHATA.x, Z, t) - 0.3), a = h(z + 2), d = h(z - 2), pitch = atan2(a - d, 4); QX.setFromAxisAngle(CIMA, NORTE).multiply(QY.setFromAxisAngle(EX, pitch)); const q = { x: QX.x, y: QX.y, z: QX.z, w: QX.w }, p = { x: CHATA.x, y: (a + d) / 2, z }; if (passo) { b.body.setNextKinematicTranslation(p); b.body.setNextKinematicRotation(q); } else { b.body.setTranslation(p, true); b.body.setRotation(q, true); } return p; }
async function empurra(m) {
  const K = festaPronta(m), { g, n, p } = m, b = poeChata(m), { L, pr: R0 } = K, lu = K.lu, dd = K.dd, me = R0.mestre, N = 4, D1 = (CHATA.z - FUNDO) / N; let z = CHATA.z, zs = z, feitos = 0, k = 1, zde = z; b.lock = 'Ainda está na areia'; for (const e of [lu, dd]) { e.face = false; e.ia = null; }
  m.junto(m.falas([[DED, 'Isto flutua?'], [CAC, 'Mais do que tu.']])); await m.usa({ x: CHATA.x, y: m.chao(CHATA.x, z + POPA), z: z + POPA + 0.1 }, 'Encostar as mãos à popa', 0, { r: 1.5, alt: 1.3, anel: 0.9, txt: 'Encosta as mãos à popa da chata' }); m.obj('');
  const lado = { l: CHATA.x - 0.62, d: CHATA.x + 0.62 }, atras = () => z + POPA - 0.02, CAM = V(), OL = V(); let pronta = 0; for (const [e, x] of [[lu, lado.l], [dd, lado.d]]) m.junto(passeia(m, e, [[x, z + POPA + 0.5], [x, atras()]], 1.9, NORTE).then(() => { pronta++; }));
  L.O.usa((q, o) => { q.copy(CAM.set(CHATA.x + 4.4, m.chao(CHATA.x, z + 5) + 2.5, z + 7.6)); o.copy(OL.set(CHATA.x - 0.3, m.chao(CHATA.x, z + 2) + 0.9, z + 1.2)); return 48; }, L, 1.0, true); m.n.cine = false;
  // Três pares de mãos na tábua da popa; quando a onda levanta a proa, empurra-se
  let forca = 0, t = 0; const maosPopa = (bo, x, dt, w = 1) => { inclina(bo, (0.34 + 0.16 * forca) * w); eixos(NORTE); for (const s of [1, -1]) { b.ponto((CHATA.x - x) * 1 - s * 0.16 * -1, 0.64, -3.08, A); mao(bo, s > 0 ? 'E' : 'D', A, w, P.copy(F), D.copy(CIMA).addScaledVector(F, 0.35), 0.45, true); } };
  for (const [e, x] of [[lu, lado.l], [dd, lado.d]]) e.aposPose = (bo, dt) => { if (pronta > 1) maosPopa(bo, x, dt); }; m.noFim(() => { lu.aposPose = dd.aposPose = null; });
  await guiado(m, async G => {
    await vaiPara(m, G, { x: CHATA.x, z: atras() }, NORTE, 1.5, 3); let wb = 0; G.apos = (bo, dt) => { wb = min(1, wb + dt * 2.5); maosPopa(bo, CHATA.x, dt, wb); }; const fase = () => (g.time % 3.6) / 3.6, janela = () => k >= 1 && fase() < 0.42; let acaba = false, avisou = -1;
    m.junto(m.espera(dt => {
      if (acaba) return true; dt ||= 0; t += dt; if (k < 1) { k = min(1, k + dt / 1.5); const u = smooth(0, 1, k); zs = z; z = lerp(zde, zde - D1, u); forca = sin(PI * clamp(k * 1.15, 0, 1)); } else { zs = z; forca = max(0, forca - dt * 2); } casco(m, b, z, true); const v = dt ? (zs - z) / dt : 0; G.cola(CHATA.x, atras(), NORTE, v); for (const [e, x] of [[lu, lado.l], [dd, lado.d]]) if (pronta > 1) { e.pos.x = x; e.pos.z = atras(); e.yaw = NORTE; e.sp = v; }
      /* a onda que aí vem vê-se e ouve-se; o Mestre, na areia, dá o sinal */ const c = Math.floor(g.time / 3.6); if (janela() && c !== avisou) { avisou = c; som(m, 'o_agua', 0.5); diz(m, me, tira(['Agora!', 'Força!', 'É esta!']), 1.3); me.gesto?.(POSE.acena, 1.2); } g.hud.race(null, null, null, (feitos + (k < 1 ? k - 1 : 0)) / N, 'Chata na água'); return false;
    })); m.obj('Empurra quando a onda chegar');
    while (feitos < N) { await pede(m, 'empurra', 'Empurrar', { quando: janela }); feitos++; zde = z; k = 0; const q = p.pos; g.audio.voz?.('esforco', q.x, q.y + 1, q.z); som(m, 'd_bate', 0.3); if (z > -984) g.fx.dust(V(CHATA.x, m.chao(CHATA.x, z + 2.4) + 0.05, z + 2.4), 8, [0.42, 0.37, 0.28], 0.3); else for (let i = 0; i < 10; i++) g.fx.smoke.add({ x: CHATA.x + random() * 1.8 - 0.9, y: SEA + 0.1, z: z + 2.6 * random(), vx: random() - 0.5, vy: 1.2 + random(), vz: -0.4, l: 0.5, s0: 0.08, s1: 0.4, r: 0.55, g: 0.6, b: 0.64, a: 0.4, grav: 7, drag: 0.6 }); if (feitos === 1) m.junto(m.falas([[DED, 'E o travão, onde é?'], [CAC, 'A chata não tem travão. A onda é que manda.']])); if (feitos === 3) m.junto(m.fala(LUE, 'Está a flutuar!')); await m.espera(() => k >= 1); }
    await m.dorme(0.4); acaba = true; G.apos = null;
  }); g.hud.race(); m.obj(''); for (const e of [lu, dd]) { e.aposPose = null; if (e._b) for (const l of ['E', 'D']) maoLivre(e._b, l); } b.body.setBodyType(R.RigidBodyType.Dynamic, true); b.amarra = { x: CHATA.x, z: FUNDO, folga: 0.3, yaw: NORTE };
  /* primeiro ela, depois ele: por cima da borda até ao banco */ const T = aBordo(m, K); for (const [k2, e, look, yaw] of [['lue', lu, 'luejic', PI], ['ded', dd, 'dede', 0]]) { const x = CHATA.x + (k2 === 'lue' ? -1.25 : 1.25); await passeia(m, e, [[x, b.pos.z + 2.2], [x, b.pos.z + (k2 === 'lue' ? 0.6 : -0.6)]], 1.7); const de = V(e.pos.x, e.pos.y + 0.1, e.pos.z); m.some(e); T.entra(k2, look, LUGAR[k2], { yaw, de }); som(m, 'o_agua', 0.35); await m.dorme(1.1); } K.lu = K.dd = null; L.solta();
  b.lock = null; b.cenario = false; m.junto(m.falas([[CAC, 'Vão pela sombra das bóias! E a grade fica comigo.'].map((x, i) => i && m.escolheu('grade') !== 'peixe' ? 'Vão pela sombra das bóias! E calem o motor à luz.' : x)])); await m.entra(b, 'Entra na chata');
}
// A chata na água com toda a gente lá dentro (recomeços)
function noMar(m, x, z, yaw, leve) {
  const K = leve ? cena(m, 0) : festaPronta(m), { g, p } = m; if (m.quem && !m.quem.gone) { m.some(m.quem); m.quem = null; } const b = K.ch && !K.ch.removed ? K.ch : leve ? (K.ch = m.veiculo('chata', x, z, yaw, { cor: '#2f7f46' })) : poeChata(m); b.body.setBodyType(R.RigidBodyType.Dynamic, true); b.teleport(x, SEA + 0.1, z, yaw); b.lock = null; b.semRadio = true; b.cenario = false; todosSentados(m, K); if (p.car !== b) { if (p.car) p.exit(); p.place(x, SEA + 1, z, yaw); p.enter(b, true); } p.cam.t = null; p.cam.yaw = yaw; g.focus.copy(b.pos); return K;
}

// ---------- 5. Águas escuras ----------
const BOIAS = [[815, -1004], [770, -1006], [720, -1004], [668, -1008]], BOIA = g => { g.lathe(0, 0, [[0.001, -0.3], [0.3, -0.25], [0.42, 0], [0.38, 0.22], [0.12, 0.34], [0.07, 1.05], [0.001, 1.06]], 16, col('#c8391f')); g.lathe(0, 0, [[0.43, -0.03], [0.44, 0.04], [0.41, 0.14]], 16, col('#f1ead6')); g.sphere(0, 1.14, 0, 0.085, 0.1, 0.085, col('#e6c463'), null, 10, 8); };
function boias(m, K) { if (K.bo) return K.bo; const g = m.g; K.bo = BOIAS.map(([x, z]) => m.coisa(BOIA, x, SEA, z)); brilho(m, b => { const t = g.time; for (const [i, o] of K.bo.entries()) { const q = o.position; q.y = waveHeight(q.x, q.z, t); o.rotation.set(sin(t * 1.1 + i) * 0.08, 0, cos(t * 0.9 + i * 2) * 0.08); if (g.sky.night < 0.2) continue; const on = (t * 0.6 + i * 0.37) % 1 < 0.55; if (on) b.add({ x: q.x, y: q.y + 1.16, z: q.z, l: 0.05, s0: 1.3, s1: 1.3, r: 2.6, g: 1.7, b: 0.5, a: 0.7 }); } }); return K.bo; }
function patrulha(m, K) { if (K.pa && !K.pa.removed) return K.pa; const b = K.pa = m.veiculo('patrulha', 742, -1021, OESTE, {}); b.lock = 'É da Patrulha Marítima'; b.driver = 'ia'; b.mestre = { i: 1, v: 4, pts: [[806, -1022], [690, -1022]] }; b.siren = false; return b; }
const gas = b => b.ctl.throttle > 0.05 || b.ctl.brake > 0.3;
async function aguas(m) {
  const K = cena(m, 0), { g, p } = m, b = K.ch, T = todosSentados(m, K), pa = patrulha(m, K); boias(m, K); m.semPolicia(); b.lock = null; K.pr && (K.pr.foco = null); const W = new Vigias(m, { enche: 1.5, vaza: 0.5, texto: 'Luz em cima da chata' }), w = W.farol([742, 2, -1021], [[742, -1006]], { raio: 3.6, vel: 7 }); w.agua = SEA; w.livre = true; let f = 0, apanhado = false, i = BOIAS.findIndex(([x]) => b.pos.x > x + 4), tx = '', vezes = 0, perdeu = 0; if (i < 0) i = BOIAS.length - 1;
  /* a luz varre a água ao lado da patrulha, do pé dela até às bóias */ w.guia = (w, dt) => { f += dt; pa.ponto(0, 2.7, 2.1, w.torre); w.x = pa.pos.x + 9 * sin(f * 0.53); w.z = pa.pos.z + 16 + 9.5 * sin(f * 0.37 + 1); }; W.calmo = () => apanhado || p.car !== b || !gas(b) && b.speed < 2.6;
  const volta = async () => { await m.falas([[PAT, tira(['Ó da chata! O que é que levam aí?', 'Ó da chata! Quem vai aí?'])], [DED, 'É pesca, chefe!'], [PAT, 'A esta hora?'], [LUE, 'O peixe não dorme, chefe!']].slice(0, vezes++ ? 2 : 4)); g.fade(1); await m.dorme(0.5); const a = i > 0 ? BOIAS[i - 1] : [838, -1000]; b.teleport(a[0] - 2, SEA + 0.1, a[1] + 3, OESTE); p.cam.t = null; p.cam.yaw = OESTE; pa.teleport(690, SEA + 0.1, -1022, LESTE); pa.mestre.i = 0; f = 0; await m.dorme(0.3); g.fade(0); W.k = 0; apanhado = false; };
  m.junto(m.falas([[DED, 'Segue as bóias. Sem pressa.'], [LUE, 'Quando a luz vier, larga o acelerador.']])); m.junto(m.espera(dt => { if (W.acabou) return true; const on = hypot(w.x - b.pos.x, w.z - b.pos.z) < 9; T.baixa += ((on ? 1 : 0) - T.baixa) * min(1, (dt || 0) * 5); return false; }));
  await m.espera(dt => {
    if (pa.removed) return true; const q = W.update(dt); if (q && !apanhado) { apanhado = true; m.junto(volta()); } if (p.car !== b) { if (tx !== 'v') { tx = 'v'; m.obj('Volta para a chata'); } m.marcaEm({ x: b.pos.x, y: SEA, z: b.pos.z }, 2, 3); perdeu += dt || 0; if (perdeu > 25 && hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z) > 14) { perdeu = 0; p.place(b.pos.x, SEA + 1, b.pos.z, OESTE); p.enter(b, true); } return false; }
    const luz = hypot(w.x - b.pos.x, w.z - b.pos.z), k = luz < 11 || W.k > 0.1 ? 'l' : String(i); if (k !== tx) { tx = k; m.obj(k === 'l' ? 'Luz! Larga o acelerador' : i === BOIAS.length - 1 ? 'Vai até à última bóia e pára' : 'Segue as bóias com luz'); } const a = BOIAS[i]; m.marcaEm({ x: a[0], y: SEA, z: a[1] + 3.5 }, 2.4, 3); g.setRoute?.(a[0], a[1] + 3.5, true); const d = hypot(b.pos.x - a[0], b.pos.z - a[1] - 3.5);
    if (apanhado) return false; if (i < BOIAS.length - 1) { if (d < 9 || b.pos.x < a[0] - 2) { i++; som(m, 'o_agua', 0.3); if (i === 2) m.junto(m.fala(DED, 'Eu sou pescador. Nunca pesquei, mas sou.')); } return false; } return d < 12 && b.speed < 2.2;
  }); W.fim(); m.semMarca(); m.obj(''); g.setRoute?.(); T.baixa = 0; await m.fala(LUE, 'Apaga tudo. Aqui ninguém nos vê.');
}

// ---------- 6. O nascer do sol ----------
const LARGO = { x: 664, z: -1006 };
// A festa, a patrulha e as lanternas ficam para trás com a noite
function limpaNoite(m, K) { const { n } = m, R0 = K.pr; if (K.pa && !K.pa.removed) K.pa.remove(); n.m.musica?.apaga?.('fuga'); if (!R0) return; for (const G of R0.gr) G?.tira?.(); R0.gr = []; R0.fo.length = 0; R0.acesa = false; if (R0.lamp) R0.lamp.visible = false; for (const e of [R0.dj, R0.mestre]) if (e && !e.gone) m.some(e); }
async function nascer(m) {
  const K = cena(m, 0), { g, p } = m, b = K.ch, T = todosSentados(m, K), { L } = K, Y = g.sky, lu = T.L.get('lue'), em = (x, y, z) => o => b.ponto(x, y, z, o), par = amor(m); let som0 = 0; p.preso = true; m.noFim(() => { p.preso = false; b.fundeada = false; delete b.aposPose; }); b.amarra = { x: b.pos.x, z: b.pos.z, folga: 0.3, yaw: OESTE }; b.fundeada = true;
  // Quem joga olha para ela e larga o leme; ela olha para quem joga
  const OL = V(), OP = V(), fp = new Fita(), cabeca = (c, o) => c.bones[4].getWorldPosition(o); let meu = null, olhaSol = false; const OS = V(); b.aposPose = (bo, dt) => { for (const [i, s] of [[5, 1], [8, -1]]) { bo.bones[i].rotation.set(-0.5, 0, s * 0.07); bo.bones[i + 1].rotation.set(-0.78, 0, -s * 0.12); bo.bones[i + 2].rotation.set(0.25, 0, 0); } cabeca(bo, OP); fp.passo(bo, dt, olhaSol ? OS.copy(b.rp).add(P.set(16, 5, -58)) : OL.y ? OL : null, 0); meu?.(bo, dt); }; m.junto(m.espera(() => { if (b.removed || !T.L) return true; cabeca(lu.c, OL); return false; })); lu.alvo = OP;
  const ve = (de, olha, fov, o = {}) => L.ve(em(...de), em(...olha), fov, { livre: true, ...o, ...(o.ate && { ate: em(...o.ate) }), ...(o.olhaAte && { olhaAte: em(...o.olhaAte) }) }), fala = async (q, t) => { if (q === LUE) lu.fala = 1; try { await m.fala(q, t); } finally { lu.fala = 0; } };
  // A noite passa no céu, sentados a balançar
  ve([-5.6, 1.9, 5.6], [0.2, 0.8, -1.0], 46, { ate: [-4.2, 1.7, 5.0], seg: 11, dura: 1 }); m.junto(m.fala(DED, 'Ó Lueji, e a primeira coisa que vais comer?').then(() => m.fala(LUE, 'Tudo. Menos sopa de água.'))); Y.so(); const h0 = Y.hour, total = ((5.64 - h0) % 24 + 24) % 24; let f = 0; await m.espera(dt => { dt ||= 0; const ant = f; f = min(1, f + dt * (g.input.k.KeyJ ? 3 : 1) / 9); Y.hour = (h0 + total * smooth(0, 1, f)) % 24; Y.envT += dt * 3; if (ant < 0.5 && f >= 0.5) limpaNoite(m, K); if ((som0 -= dt) < 0) { som0 = 2.4; som(m, 'o_agua', 0.16); } return f >= 1; }); Y.hour = 5.64; Y.envT = 99; let dia = true; m.noFim(() => { dia = false; }); m.junto(m.espera(dt => { if (!dia) return true; Y.hour = min(6.14, Y.hour + (dt || 0) * (Y.hour < 5.84 ? 0.02 : 0.009)); Y.envT += (dt || 0) * 1.5; return false; }));
  /* o sol nasce do lado do mar alto (−x da chata): primeiro as caras a olhar, depois o que elas vêem */ const OLHO = V(), sol = o => o.copy(b.rp).add(OLHO.set(16, 5, -58)); lu.alvo = sol(C).clone(); ve([-1.9, 1.55, 3.7], [0.15, 1.0, -2.2], 44, { ate: [-1.5, 1.45, 3.1], seg: 8, dura: 1.2 }); olhaSol = true; await fala(LUE, 'Olha. O nascer do sol.'); ve([4.9, 1.0, 0.1], [0.1, 1.28, -1.28], 30, { ate: [4.3, 1.05, -0.05], seg: 10, dura: 0.04 }); await m.dorme(1.4); await fala(LUE, 'A minha avó chamava-lhe dikumby.'); await m.dorme(2.2); olhaSol = false;
  // A folha sai do sapato, passa de mão em mão e fica com quem joga
  const fl = folha(m, 0, 0, 0, 0, '', { t: 'BANCO DA BAÍA · CAIXA 17', L: [['D. Falcato', '9 120 000'], ['Gen. Sombra', '4 300 000'], ['Dr. Comissão', '2 750 000'], ['T. Comissão', '880 000']] }), o = fl.o; o.visible = false; lu.alvo = OP; let t = 0, fase = 0, tg = 0; const S0 = V(), S1 = V(), S2 = V(), S3 = V(), S4 = V(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), M = new THREE.Matrix4();
  // Virada para quem a lê: de costas para o sentido z do barco, e um bocado deitada
  const posta = () => { b.ponto(-0.2, 0.2, -1.12, S0); b.ponto(-0.16, 0.84, -1.14, S1); b.ponto(0.1, 0.9, -1.36, S2); b.ponto(0.34, 0.86, -1.56, S3); b.ponto(0.2, 0.6, -1.84, S4); M.makeBasis(A.set(-1, 0, 0), B.set(0, 0.62, 0.78), C.set(0, 0.78, -0.62)); Q0.setFromRotationMatrix(M).premultiply(b.rq); }, pos = q => { const a = smooth(0.5, 1.3, t), c = smooth(0, 1, (fase > 0 ? t - 2.0 : 0) / 0.7), d = smooth(0, 1, (fase > 1 ? t - 2.9 : 0) / 0.7); q.lerpVectors(S0, S1, a); if (c) q.lerp(S2, c); if (d) q.lerp(S3, d); if (fase > 8) q.lerp(S4, smooth(0.1, 0.8, t - tg)); return q; }, abre = () => smooth(1.1, 1.6, t);
  const tiraFolha = brilho(m, () => { if (!o.visible) return; const u = fase > 8 ? smooth(0.1, 0.8, t - tg) : 0; if (u >= 1) { o.visible = false; return; } /* dobrada, vai para o bolso */ posta(); pos(o.position); o.quaternion.copy(Q0); const k = lerp(0.35, 1, abre()) * lerp(1, 0.3, u); o.scale.set(k, k, k); });
  lu.apos = (bo, dt) => { if (!fase && !t) return; t += dt; posta(); pos(C); const w = smooth(0, 0.35, t) * (1 - smooth(3.0, 3.4, t)), sap = 1 - smooth(0.5, 1.1, t); inclina(bo, 0.75 * sap * smooth(0, 0.4, t)); Q1.copy(Q0); A.set(1, 0, 0).applyQuaternion(b.rq); /* as mãos dela agarram a beira de cima */ for (const s of [1, -1]) { B.copy(C).addScaledVector(A, s * 0.1 * lerp(0.4, 1, abre())); b.ponto(0, 0, 0, P); D.set(0, 0.09, 0.1).applyQuaternion(b.rq); B.add(D.multiplyScalar(abre())); mao(bo, s > 0 ? 'D' : 'E', B, w, P.copy(A).multiplyScalar(-s), D.set(0, -0.3, -1).applyQuaternion(b.rq), 0.35, true); } if (t > 0.35 && fase < 9) o.visible = true; };
  meu = (bo, dt) => { if (fase < 2) return; posta(); pos(C); const v = fase > 8 ? t - tg : 0, w0 = smooth(2.5, 2.9, t); let w = w0; A.set(1, 0, 0).applyQuaternion(b.rq); for (const s of [1, -1]) { w = w0 * (fase > 8 ? 1 - (s > 0 ? smooth(0, 0.25, v) : smooth(0.85, 1.2, v)) : 1); B.copy(C).addScaledVector(A, s * 0.128 * (fase > 8 ? 1 - smooth(0.1, 0.8, v) * 0.8 : 1)).addScaledVector(D.set(0, -0.62, -0.78).applyQuaternion(b.rq), 0.05); mao(bo, s > 0 ? 'E' : 'D', B, w, P.copy(A).multiplyScalar(-s), D.set(0, 0.3, 1).applyQuaternion(b.rq), 0.35, true); } bo.bones[4].rotateX(0.22 * w0 * (1 - smooth(0.6, 1.1, v))); };
  ve([-1.55, 1.35, -2.0], [-0.1, 0.62, -0.95], 38, { ate: [-1.45, 1.4, -2.1], olhaAte: [0, 0.8, -1.15], seg: 5, dura: 0.04 }); som(m, 'o_papel', 0.3); t = 0.001; await fala(LUE, 'Escondi isto no sapato: a folha da caixa 17.'); await m.espera(() => t > 1.8); t = max(t, 1.95); t = min(t, 2.0); fase = 1; await m.espera(() => t > 2.6); t = min(t, 2.85); fase = 2; await m.espera(() => t > 3.7); som(m, 'o_papel', 0.3);
  ve([-0.2, 1.46, -1.98], [0.33, 0.85, -1.58], 32, { ate: [-0.13, 1.4, -1.94], seg: 6, dura: 0.7 }); await fala(LUE, 'Tem nomes. Muitos. E o número do Dom Falcato.'); const r = await m.escolha('folha', null, LUE, ['O que é que fazemos com isto?'], [{ t: 'Guarda-a bem. Ainda vai servir.', v: 'guarda' }, { t: 'Ao jornal. Que toda a gente leia.', v: 'jornal' }]); tg = t; fase = 9; som(m, 'o_papel', 0.35); await m.espera(() => t - tg > 1.25); tiraFolha(); maoLivre(p.b, 'E'); maoLivre(p.b, 'D'); ve([-1.55, 1.3, -2.3], [-0.26, 1.0, -0.8], 34, { ate: [-1.5, 1.28, -2.28], seg: 4, dura: 0.6 }); await fala(LUE, r === 'jornal' ? 'Então amanhã acordam todos com o café amargo.' : 'Fica contigo. No sapato já cheira mal.');
  ve([-1.5, 1.25, -2.3], [-0.28, 0.96, -0.78], 34, { ate: [-1.35, 1.2, -2.2], seg: 6, dura: 0.7 }); await fala(LUE, par ? 'Tu cumpriste. Agora falta o jantar.' : 'Obrigada por não me deixares lá.'); await fala(TU, par ? 'O jantar é em casa da tua mãe. Coragem.' : 'Ninguém fica para trás.'); ve([7.6, 1.7, 4.0], [0, 1.25, -0.6], 42, { ate: [11.5, 3.4, 6.2], olhaAte: [0, 1.5, -0.6], seg: 9, dura: 0.9 }); await m.fala(DED, 'Eu também estou aqui, mas não faz mal.'); await m.dorme(0.8);
  await m.corta(['De volta à banda', 'Mata-bicho para todos'], () => { dia = false; L.solta(); emCasa(m, K); });
}

// ---------- 7. A mesa do quintal ----------
const TAMPO = 0.7495, PAO = g => { g.sphere(0, 0, 0, 0.036, 0.03, 0.1, col('#c98a43'), null, 14, 10); for (const z of [-0.05, 0, 0.05]) { g.m = new THREE.Matrix4().makeRotationY(0.5).setPosition(0, 0.0245 - abs(z) * 0.06, z); g.sphere(0, 0, 0, 0.026, 0.006, 0.008, col('#e6b877'), null, 8, 5); g.m = null; } }, CANECA = cor => g => { const c = col(cor); g.lathe(0, 0, [[0.001, -0.044], [0.037, -0.044], [0.042, -0.036], [0.042, 0.042], [0.0435, 0.044], [0.038, 0.044], [0.037, -0.03]], 16, c, [0, 0.4, 0, 0]); g.lathe(0, 0, [[0.0375, 0.022], [0.001, 0.022]], 16, col('#8a4a1c')); g.tube([[0, 0.026, 0.04], [0, 0.022, 0.066], [0, -0.012, 0.066], [0, -0.022, 0.04]], 0.0055, 6, c); };
const senta0 = (e, alto = 0.44) => { e.gesto(POSE.mesa, 1e9); e.senta = max(0.01, 0.83 * (e.escala || 1) - alto); };
// O quintal de manhã, com a mesa posta e toda a gente à espera. Quem joga e a Lueji estão do lado de fora do portão
function emCasa(m, K) {
  const { g, p } = m; if (m.casa) return m.casa; K.bordo?.fim(); delete K.ch?.aposPose; p.preso = false; if (p.car) p.exit(); if (K.ch && !K.ch.removed) K.ch.remove(); limpaNoite(m, K); if (m.quem && !m.quem.gone) { m.some(m.quem); m.quem = null; } const h = g.sky.hour; if (h < 7 || h > 9) m.hora(7.6); g.sky.envT = 99; const q = quintal(m), H = m.casa = { q, L: new Planos(m, q), S: K.S, boca: new Boca(g) };
  /* a mesa da missão da visita, se lá estiver, cede o lugar */ const M0 = CAP2.missoes[0].monta; if (M0) { const X = Object.values(M0.P).flat().filter(o => o?.visible); for (const o of X) o.visible = false; m.noFim(() => { for (const o of X) o.visible = true; }); } else { const C0 = cozinha(g); m.noFim(() => C0.tira()); }
  const no = (f, x, z, y = TAMPO, w = 0) => { const a = q.v(x, y, z); return m.coisa(f, a.x, a.y, a.z, { yaw: q.yaw + w }); }; no(PANO, -1.7, 1.35, 0.7425); no(TACHO_FUNGE, -1.84, 1.2, TAMPO, PI / 2); no(TACHO_CALULU, -1.55, 1.19, TAMPO, PI / 2); H.pao = no(PAO, -1.8, 1.6, TAMPO + 0.031, 1.25); H.can = no(CANECA('#e6b32a'), -1.58, 1.62, TAMPO + 0.046, PI); no(CANECA('#efece4'), -2.0, 1.44, TAMPO + 0.046, 0); no(CANECA('#7fa8b5'), -1.4, 1.42, TAMPO + 0.046, 0.6);
  const poe = (look, x, z, w, nome, alto) => { const a = q.em(x, z), e = m.pessoa(look, a.x, a.z, q.yaw + w, { nome, y: q.y, face: false }); if (alto) senta0(e, alto); return e; }; for (const e of [...g.peds.list]) if ((e.nomeM === JOA || e.nomeM === BET) && !e.gone) m.some(e); H.joa = poe('mama5', -2.45, 0.42, 0.85, JOA); H.bet = poe('beto', -2.5, 1.35, PI / 2, BET, 0.44); H.ros = poe('zunga6', -3.15, 2.25, 1.9, ROS); H.ded = poe('dede', -3.35, 1.25, PI / 2, DED);
  const a = q.em(2, 5.9), l = q.em(1.0, 6.1); m.poeJogador(a.x, a.z, q.yaw + PI); g.focus.copy(p.pos); g.traffic.desocupa?.(a.x, a.z, 6); K.lu = null; H.lu = m.pessoa('luejic', l.x, l.z, q.yaw + PI, { nome: LUE, face: false }); K.lu = H.lu; comLue(m); return H;
}
// Um abraço: os braços de cada uma vão mesmo às costas da outra
async function abraca(m, a, b, seg = 3) {
  let t = 0; const faz = (e, x, alto, s0) => (bo, dt) => { if (e === a) t += dt; eixos(bo.root.rotation.y); const w = smooth(0, 0.6, t) * (1 - smooth(seg - 0.6, seg, t)); inclina(bo, 0.1 * w); for (const s of [1, -1]) { A.copy(x.pos).addScaledVector(F, 0.115).addScaledVector(E, s * 0.1); A.y = x.pos.y + alto + s * s0 * 0.09; mao(bo, s > 0 ? 'E' : 'D', A, w, P.copy(F).negate(), D.copy(E).multiplyScalar(-s).addScaledVector(CIMA, 0.35), 0.4, true); } bo.bones[4].rotateZ(s0 * 0.16 * w); bo.bones[4].rotateX(0.12 * w); };
  a.aposPose = faz(a, b, 1.24, 1); b.aposPose = faz(b, a, 1.16, -1); await m.espera(dt => { if (!a._b || !a.visto) t += dt || 0; return t > seg; }); for (const e of [a, b]) { e.aposPose = null; if (e._b) for (const l of ['E', 'D']) maoLivre(e._b, l); }
}
async function aMesa(m) {
  const K = cena(m, 0), H = emCasa(m, K), { p } = m, { q, L, S, boca, joa, bet, ros } = H, lu = () => K.lu, em = (x, z) => { const a = q.em(x, z); return [a.x, a.z]; }, rumo = (a, b) => atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z), par = amor(m);
  const t0 = q.em(0.6, 2.6); m.obj('Entra no quintal com a Lueji'); await m.espera(() => { const [x, z] = q.local(p.pos.x, p.pos.z); m.marcaEm({ x: t0.x, y: q.y, z: t0.z }, 1.2, 2); return z < 3.7 && abs(x) < 5; }); m.semMarca(); m.obj(''); p.preso = true; m.noFim(() => { p.preso = false; }); const e = lu(); m.companheiro(e, false); e.ia = null; e.chao = q.y; e.face = false;
  // Mãe e filha
  L.ve([2.1, 1.55, 0.75], [0.15, 1.15, 2.35], 40, { ate: [1.75, 1.5, 1.05], seg: 8, dura: 0.7, livre: true }); m.junto(m.fala(JOA, 'Minha filha!')); const [jx, jz] = em(0.02, 2.24), [lx, lz] = em(0.3, 2.56); await Promise.all([passeia(m, joa, [em(-1.15, 0.2), em(-0.35, 1.3), [jx, jz]], 2.1), passeia(m, e, [em(1.2, 3.1), [lx, lz]], 1.9)]); joa.pos.x = jx; joa.pos.z = jz; e.pos.x = lx; e.pos.z = lz; joa.yaw = rumo(joa, e); e.yaw = rumo(e, joa); const ab = abraca(m, joa, e, 4.6); await m.dorme(1); await m.fala(LUE, 'Mamã, cheiro a esgoto e a fumo.'); await m.fala(JOA, 'Cheiras a casa. Anda, senta-te.'); await ab; p.preso = false; L.solta();
  /* cada uma vai para o seu banco, e quem joga para o dele */ m.junto((async () => { await passeia(m, joa, [em(-0.35, 1.3), em(-1.15, 0.2), em(-1.45, 0.5), em(-1.66, 0.78)], 1.5); await sentaPessoa(m, joa, q.em(-1.7, 0.55), q.yaw); })()); m.junto((async () => { await passeia(m, e, [em(-0.1, 1.5), em(-0.62, 1.38)], 1.3); await sentaPessoa(m, e, q.em(-0.9, 1.35), q.yaw - PI / 2); H.sentada = true; })());
  const b = q.em(-1.7, 2.15); await m.usa({ x: b.x, y: q.y, z: b.z }, 'Sentar à mesa', 0, { r: 1.35, alt: 1, txt: 'Senta-te à mesa com eles' }); m.obj(''); const [px] = q.local(p.pos.x, p.pos.z), lado = px > -1.7 ? 1 : -1, pp = q.em(-1.7 + lado * 0.46, 2.16); let olho = null; const fp = new Fita(), OL = V(); L.ve([0.55, 1.35, 1.75], [-1.7, 0.86, 1.4], 44, { ate: [0.25, 1.3, 1.8], seg: 10 }); await S.senta({ x: b.x, z: b.z, y: q.y, h: 0.44, yaw: q.yaw + PI, px: pp.x, pz: pp.z }, (bo, dt) => { if (olho?._b) olho._b.bones[4].getWorldPosition(OL); fp.passo(bo, dt, boca.livre && olho ? OL : null); boca.passo(bo, dt); }); await m.espera(() => H.sentada);
  // Quem fala mexe a mão, e os outros olham
  const PC = V(), F0 = new Map(); let quem = null; for (const x of [joa, e, bet]) { const fi = new Fita(); F0.set(x, fi); const de = V(); x.aposPose = (bo, dt) => { const alvo = quem && quem !== x && quem._b ? quem._b.bones[4].getWorldPosition(de) : p.b.bones[4].getWorldPosition(PC); fi.passo(bo, dt, alvo, quem === x); }; } m.noFim(() => { for (const x of [joa, e, bet]) x.aposPose = null; }); const fala = async (x, k, t) => { quem = olho = x; try { await m.fala(k, t); } finally { quem = null; } };
  const perfil = (k = 0) => L.ve([0.35 - k, 1.3, 1.75], [-1.75, 0.86, 1.4], 40, { ate: [0.2 - k, 1.28, 1.8], seg: 8 }), face = () => L.ve([-1.02, 1.3, 2.62], [-1.68, 0.97, 0.55], 29, { ate: [-1.08, 1.27, 2.5], seg: 9 }), minha = () => L.ve([-2.45, 1.28, 0.72], [-1.66, 0.98, 2.1], 38, { ate: [-2.4, 1.24, 0.82], seg: 8, dura: 0.04 }), dele = () => L.ve([-1.0, 1.22, 0.72], [-2.55, 1.2, 1.56], 45, { ate: [-1.06, 1.22, 0.78], seg: 8, dura: 0.04 }), dela = () => L.ve([-2.35, 1.3, 1.95], [-0.95, 0.98, 1.3], 34, { ate: [-2.3, 1.27, 1.9], seg: 8, dura: 0.04 });
  face(); await fala(joa, JOA, 'Come. Desta vez sem gindungo.'); minha(); await pede(m, 'pao', 'Comer o pão', { quando: () => boca.livre }); boca.leva(H.pao, 'pao', { meio: () => { H.pao.scale.z = 0.7; } }); await m.espera(() => boca.livre);
  L.ve([-1.3, 1.5, 3.35], [-3.0, 1.35, 1.95], 42, { ate: [-1.45, 1.48, 3.2], seg: 7, livre: true }); ros.gesto?.(POSE.festeja, 2.6); await m.fala(ROS, 'Deu no rádio! O banco retirou a queixa!'); await m.fala(ROS, 'Disseram que foi erro do sistema.'); dele(); await fala(bet, BET, 'E a minha carrinha, chegou inteira?'); await m.fala(DED, 'Está num palco, tio. A tocar kuduro.'); await fala(bet, BET, 'Então que me paguem o bilhete.');
  minha(); await pede(m, 'bebe', 'Beber o chá', { quando: () => boca.livre }); boca.leva(H.can, 'caneca', {}); await m.espera(() => boca.livre); dela(); await fala(e, LUE, 'Agora quero uma vida normal.'); await fala(e, LUE, par ? 'Trabalho, casa, sossego. Contigo.' : 'Trabalho, casa, sossego. E os amigos à mesa.'); perfil(); await fala(joa, JOA, 'Isso começa com comer tudo.');
  L.solta(); await pede(m, 'levanta', 'Levantar da mesa'); await S.levanta();
}

export const passos = [...naPraia,
  { nome: 'Empurra a chata', prepara: m => { const K = festaPronta(m); naBorda(m, K); const a = K.lu; if (a) a.pos.set(843.6, m.chao(843.6, -975.2), -975.2); m.poeJogador(841.6, -974.6, NORTE); m.g.focus.copy(m.p.pos); }, faz: empurra },
  { nome: 'Águas escuras', prepara: m => { noMar(m, CHATA.x, FUNDO - 4, NORTE); }, faz: aguas },
  { nome: 'O nascer do sol', prepara: m => { m.hora(23.2); noMar(m, LARGO.x, LARGO.z, OESTE, true); }, faz: nascer },
  { nome: 'A mesa do quintal', prepara: m => { emCasa(m, cena(m, 0)); }, faz: aMesa },
];
