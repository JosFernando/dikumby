// Capítulo 2, missão 2: «O cabo do Tio Beto». Há um rolo de cabo de aço esquecido num canto da oficina: tiram-se os pneus de cima, experimenta-se
// com um motor velho, tapam-se os farolins com fita preta e vai-se às escuras até à rua de trás da Comarca, para lá estar às dez.
// Tudo à vista e feito por quem joga. Aqui não há pressa nem ninguém se magoa. Sítios inventados.
import * as THREE from 'three';
import { Cable } from '../vehicle.js';
import { R, G as FG } from '../physics.js';
import { col, shade } from '../geo.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { POSE } from '../gente/poses.js';
import { Fita, Planos, Sono, V, guiado, levantaPessoa, pede, sentaPessoa, sossego, vaiPara } from '../cap1/cenas.js';
import { E, F, agacha, eixos, soUm } from '../cap1/m3_pecas.js';
import { brilho, passeia } from '../missoes/luz_ajuda.js';
import { DED, comprometido, diz } from '../missoes/golpe.js';
import { cil } from '../missoes/guiao.js';
import { VALA } from '../missoes/fuga_sitios.js';
import { Gerador, holofotes, ruaVazia, tubos } from '../missoes/rua_de_tras.js';
import { clamp, lerp, smooth, wrapAngle } from '../util.js';
const { sin, cos, atan2, hypot, PI, min, max, abs } = Math, NORTE = PI, LESTE = PI / 2, OESTE = -PI / 2, BET = 'Tio Beto', TOM = 'Guarda Tomás', TU = 'Tu', BEGE = '#e6e2d8', CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), A = V(), B = V(), C = V(), P = V(), D = V();

// ---------- As coisas ----------
const ACO = col('#8d949a'), ESCURO = col('#1b1e22'), PAU = '#8d6a43';
const volta = (r, y, n = 22) => Array.from({ length: n + 1 }, (_, i) => [cos(i / n * 2 * PI) * r, y, sin(i / n * 2 * PI) * r]);
// O rolo do cabo, deitado, atado em três sítios
export const CABO = g => { for (let k = 0; k < 5; k++) g.tube(volta(0.225 - (k % 2) * 0.03, 0.022 + k * 0.034), 0.019, 7, shade('#9aa1a6', 0.82 + (k % 2) * 0.22)); for (const a of [0.4, 2.5, 4.6]) { g.m = new THREE.Matrix4().makeRotationY(a); g.box(0.172, 0, -0.018, 0.252, 0.184, 0.018, col('#c8391f'), null, true); g.m = null; } };
const PNEU = g => { g.lathe(0, 0, [[0.19, 0.025], [0.2, 0], [0.29, 0], [0.335, 0.035], [0.335, 0.165], [0.29, 0.2], [0.2, 0.2], [0.19, 0.175]], 24, ESCURO); g.lathe(0, 0, [[0.19, 0.175], [0.185, 0.1], [0.19, 0.025]], 24, col('#101214')); for (let k = 0; k < 16; k++) { g.m = new THREE.Matrix4().makeRotationY(k / 16 * 2 * PI); g.box(-0.014, 0.05, 0.332, 0.014, 0.15, 0.343, col('#2b2f34'), null, true); g.m = null; } };
// Uma lona velha por cima do rolo; puxada, fica num monte
const LONA = g => { const c = '#3d6b6a', n = 14, aneis = [[0.001, 0.235], [0.16, 0.24], [0.25, 0.215], [0.3, 0.1], [0.36, 0.02], [0.47, 0.006]]; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, f = k => 1 + sin(k * 3) * 0.1 + sin(k * 5 + 1) * 0.07; for (let j = 0; j < aneis.length - 1; j++) { const [r0, y0] = aneis[j], [r1, y1] = aneis[j + 1], p = (r, y, k) => [cos(k) * r * (j < 1 ? 1 : f(k)), y + (r > 0.28 && y > 0.01 ? sin(k * 7) * 0.012 : 0), sin(k) * r * (j < 1 ? 1 : f(k))], N = [cos((a + b) / 2) * (y0 - y1 + 0.05), r1 - r0, sin((a + b) / 2) * (y0 - y1 + 0.05)], l = hypot(...N); g.quad(p(r1, y1, b), p(r1, y1, a), p(r0, y0, a), p(r0, y0, b), N.map(v => v / l), [[0, 0], [1, 0], [1, 1], [0, 1]], shade(c, 0.82 + ((i * 5 + j * 3) % 7) * 0.05)); } } };
export const GANCHO = g => { g.tube([[0, 0.12, 0], [0, 0.02, 0], [0.055, -0.045, 0], [0.01, -0.11, 0], [-0.055, -0.07, 0]], 0.015, 7, col('#8a9096')); cil(g, 0, 0.1, 0, 0.03, 0.05, col('#5b6066'), 10); };
// Manilha: um U de aço com um parafuso atravessado, que é o que se aperta
const MANILHA = g => g.tube([[-0.04, 0, 0], [-0.045, 0, -0.05], [-0.03, 0, -0.09], [0, 0, -0.105], [0.03, 0, -0.09], [0.045, 0, -0.05], [0.04, 0, 0]], 0.012, 8, col('#a9b0b5'));
const PARAFUSO = g => { g.tube([[-0.07, 0, 0], [0.07, 0, 0]], 0.011, 8, col('#c9a13a')); g.box(0.065, -0.03, -0.006, 0.078, 0.03, 0.006, col('#c9a13a'), null, true); };
// Um motor velho em cima de dois barrotes, com um olhal à frente
const MOTOR = g => { const f = '#5a5f63', fe = '#7a4a2c'; for (const x of [-0.3, 0.3]) g.box(x - 0.06, 0, -0.62, x + 0.06, 0.1, 0.62, col(PAU), null, true); for (const z of [-0.4, 0.4]) g.box(-0.4, 0.1, z - 0.05, 0.4, 0.15, z + 0.05, shade(PAU, 0.8), null, true); g.box(-0.24, 0.15, -0.42, 0.24, 0.5, 0.42, col(f), null, true); g.box(-0.18, 0.5, -0.4, 0.18, 0.66, 0.4, shade(f, 0.8), null, true); g.box(-0.14, 0.66, -0.36, 0.14, 0.72, 0.36, col(fe), null, true); for (let k = 0; k < 4; k++) { g.box(0.24, 0.34, -0.36 + k * 0.2, 0.34, 0.42, -0.26 + k * 0.2, col(fe), null, true); cil(g, -0.05, 0.72, -0.27 + k * 0.18, 0.025, 0.06, col('#d8d2c4'), 8); } g.m = new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, 0.3, 0.42); g.lathe(0, 0, [[0.001, 0.07], [0.17, 0.07], [0.19, 0.04], [0.19, 0]], 18, shade(f, 0.65)); g.m = null; g.tube([[-0.05, 0.28, -0.42], [-0.05, 0.28, -0.52], [0, 0.28, -0.56], [0.05, 0.28, -0.52], [0.05, 0.28, -0.42]], 0.018, 8, ACO); };
const ROLO = g => { g.lathe(0, 0, [[0.028, 0], [0.055, 0], [0.055, 0.045], [0.028, 0.045]], 18, col('#15171a')); g.lathe(0, 0, [[0.0285, 0.046], [0.024, 0.046], [0.024, -0.001], [0.0285, -0.001]], 16, col('#c9a565')); };
const CAIXOTE = g => { const c = '#a9824e'; g.box(-0.24, 0, -0.18, 0.24, 0.42, 0.18, shade(c, 0.7), null, true); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { g.box(-0.25, 0.02 + k * 0.135, s * 0.19 - 0.008, 0.25, 0.135 + k * 0.135, s * 0.19 + 0.008, shade(c, 0.95 + (k % 2) * 0.1), null, true); g.box(s * 0.25 - 0.008, 0.02 + k * 0.135, -0.18, s * 0.25 + 0.008, 0.135 + k * 0.135, 0.18, shade(c, 0.9 + (k % 2) * 0.1), null, true); } g.box(-0.26, 0.415, -0.2, 0.26, 0.44, 0.2, shade(c, 1.08), null, true); };
export const CONE = g => { g.box(-0.17, 0, -0.17, 0.17, 0.03, 0.17, col('#d9531e'), null, true); g.lathe(0, 0, [[0.13, 0.03], [0.1, 0.18]], 16, col('#e8631f')); g.lathe(0, 0, [[0.1, 0.18], [0.072, 0.32]], 16, col('#f1ead6')); g.lathe(0, 0, [[0.072, 0.32], [0.03, 0.52], [0.001, 0.525]], 16, col('#e8631f')); };

// ---------- O que todos os passos usam ----------
// Na oficina os pontos são os do mapa; a altura conta do chão da oficina
const CANTO = { x: 26.4, z: 170.5 }, CARRO = { x: 17.4, z: 170.4 }, MOT = { x: 17.4, z: 178.6 }, RISCA = 168.9, LARGO = V(0, 0.28, -0.55); export const TRASEIRA = v => V(0, 0.5, -v.S.L / 2 - 0.05);
export const cena = (m, y = 0.2) => m.cap ||= (() => { const g = m.g, q = { y, yaw: 0, p: (x, z) => [x, z], em: (x, z) => ({ x, z }), v: (x, h, z) => V(x, y + h, z) }; if (g.sky.weather !== 'limpo') m.tempo('limpo'); m.semPolicia(); return { q, y, L: new Planos(m, q), S: new Sono(m), fitas: [] }; })();
const bloco = (m, x, y, z, hx, hy, hz) => { const w = m.g.phys.world, k = w.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setCollisionGroups(FG.STATIC)); m.noFim(() => w.removeCollider(k, false)); return k; };
// Anda agarrado a um carro: p no espaço dele. Desenha-se entre dois passos da física, como o carro
const QT = new THREE.Quaternion(); export const cola = (m, v, o, p, q0) => { o.removeFromParent(); m.g.scene.add(o); return brilho(m, () => { if (v.removed) return; o.position.copy(p).applyQuaternion(v.rq).add(v.rp); o.quaternion.copy(v.rq); if (q0) o.quaternion.multiply(q0); }); };
export const sitio = (v, x, h, z) => o => o.set(x, h, z).applyQuaternion(v.rq).add(v.rp);
// Quem cá está: o Tio Beto, o Dedé e a carrinha dele
const beto = (m, x = 23.4, z = 167.6, yaw = 0.9) => { const K = cena(m); if (K.bt && !K.bt.gone) return K.bt; if (m.quem && !m.quem.gone) return K.bt = m.quem; for (const e of [...m.g.peds.list]) if (e.nomeM === BET && !e.gone && hypot(e.pos.x - 28, e.pos.z - 163) < 40) m.some(e); return K.bt = m.pessoa('beto', x, z, yaw, { nome: BET }); };
export const dede = (m, x = 20.9, z = 176.2, yaw = -2.6) => { const K = cena(m); if (K.dd && !K.dd.gone) return K.dd; return K.dd = m.pessoa('dede', x, z, yaw, { nome: DED }); };
export const comDede = (m, on = true) => { const K = cena(m), e = dede(m); m.companheiro(e, on); const k = on && m.comp.find(k => k.e === e); if (k) k.quem = e => { K.dd = e; }; };
export const carrinha = (m, a = { ...CARRO, yaw: NORTE }) => { const K = cena(m); if (K.v && !K.v.removed) return K.v; m.g.traffic.desocupa(a.x, a.z, 12); const v = K.v = m.d.v = m.carroEm('pickup', a.x, a.z, BEGE, { yaw: a.yaw, op: { dirt: 0.35 } }); v.lock = 'Primeiro o cabo'; v.semRadio = true; /* uma noite de silêncio não leva música */ v.ctl.hand = 1; soUm(m, v); m.cuida(v, 'A carrinha do Tio Beto ficou em sucata'); return v; };
// O canto do cabo e o motor da prova
function canto(m, { pneus = true, cabo = true } = {}) {
  const K = cena(m); if (K.ca) return K.ca; const y = K.y, c = K.ca = { pneus: [], chao: [{ x: 25.1, z: 171.3 }, { x: 27.9, z: 169.5 }] }, s = m.M.shop; if (s) { const v = s.visible; s.visible = false; m.noFim(() => { s.visible = v; }); } sossego(m, { x: 21, z: 170 }, 14);
  if (pneus) { c.cabo = m.coisa(CABO, CANTO.x, y, CANTO.z); c.lona = m.coisa(LONA, CANTO.x, y, CANTO.z); c.pneus = [0, 1].map(k => m.coisa(PNEU, CANTO.x + k * 0.03, y + 0.225 + k * 0.2, CANTO.z - k * 0.02)); } else { c.chao.forEach(q => m.coisa(PNEU, q.x, y, q.z)); c.lona = m.coisa(LONA, CANTO.x + 0.3, y, CANTO.z + 0.7); c.lona.scale.y = 0.3; if (cabo) c.cabo = m.coisa(CABO, CANTO.x, y, CANTO.z); } return c;
}
// O motor: pesa a sério e arrasta-se
function motor(m, z = MOT.z) {
  const K = cena(m); if (K.mo) return K.mo; const g = m.g, W = g.phys.world, x = MOT.x, y = m.chao(x, z), b = W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y + 0.36, z).setLinearDamping(0.4).setAngularDamping(3)), o = m.coisa(MOTOR, x, y, z); W.createCollider(R.ColliderDesc.cuboid(0.38, 0.34, 0.6).setMass(620).setFriction(0.62).setCollisionGroups(FG.PROP), b); m.noFim(() => { if (g.cable?.a?.motor || g.cable?.b?.motor) m.p.dropCable(); if (K.mo) K.mo.removed = true; W.removeRigidBody(b); K.mo = null; });
  brilho(m, () => { if (!K.mo) return; const t = b.translation(), q = b.rotation(), u = b.linvel(), a = 1 / 120 - (g.acc || 0); o.quaternion.set(q.x, q.y, q.z, q.w); o.position.set(t.x - u.x * a, t.y - u.y * a, t.z - u.z * a).add(A.set(0, -0.35, 0).applyQuaternion(o.quaternion)); }); return K.mo = { b, o, body: b, pos: o.position, S: { mass: 620 }, motor: true };
}
const noMotor = (M, o = V()) => { const t = M.b.translation(), q = M.b.rotation(); return o.copy(LARGO).setY(LARGO.y - 0.35).applyQuaternion(QT.set(q.x, q.y, q.z, q.w)).add(A.set(t.x, t.y, t.z)); };
// O cabo só para se ver, da carrinha a um ponto que alguém leva
function corda(m, v, onde, len = 9) { const H = V(), c = new Cable(m.g, v, TRASEIRA(v), { pos: H, body: null, isPlayer: true, S: { mass: 80 } }, V(), len); v.cable = null; const tira = brilho(m, () => { if (c.dead) return; onde(H); c.render(); }), fim = () => { tira(); if (!c.dead) c.release(); }; m.noFim(fim); return fim; }

// ---------- 1. Debaixo dos pneus ----------
async function procura(m) {
  const K = cena(m), { L } = K, { g, p } = m, bt = beto(m), y = K.y; carrinha(m); dede(m); motor(m); const c = canto(m), som = (n, v = 0.3) => g.audio.ruido?.(n, v);
  m.junto(m.falas([[BET, 'Está naquele canto, debaixo dos pneus.'], [BET, 'Não lhe toco desde o Mundial de 2006.']])); m.junto(m.anda(bt, 24.2, 168.5, { v: 1.3, r: 0.3, yaw: 0.85, face: false }));
  for (const i of [1, 0]) { const o = c.pneus[i], d = c.chao[i]; await m.pega(o, { texto: 'Tirar o pneu', txt: i ? 'Tira os pneus de cima do cabo' : 'Falta um pneu', r: 1.6, alt: 1.2 }); await m.poe({ x: d.x, y, z: d.z, yaw: 0 }, { texto: 'Pousar o pneu', txt: 'Encosta o pneu para o lado', r: 1.5, alt: 0.7 }); g.fx.dust?.(V(d.x, y, d.z), 4, [0.3, 0.27, 0.23], 0.22, 0.3); if (i) m.junto(m.fala(BET, 'Malembe, que isso é borracha de estimação.')); }
  await m.usa({ x: CANTO.x, y, z: CANTO.z }, 'Puxar a lona', 0, { r: 1.5, alt: 0.9, txt: 'Puxa a lona' }); m.obj(''); const a = atan2(CANTO.x - p.pos.x, CANTO.z - p.pos.z), rumo = abs(wrapAngle(a - 2.6)) < 1.3 ? a : 2.6, pe = { x: CANTO.x - sin(rumo) * 0.78, z: CANTO.z - cos(rumo) * 0.78 }, q0 = V(CANTO.x, y, CANTO.z), o = c.lona;
  L.ve([24.2, 2.05, 167.5], [CANTO.x - 0.1, 0.72, CANTO.z], 48, { ate: [24.35, 1.95, 167.75], seg: 5 }); m.junto(m.anda(dede(m), 23.1, 170.3, { v: 2, r: 0.3, yaw: LESTE })); await guiado(m, async G => {
    await vaiPara(m, G, pe, rumo, 1.3, 2.5); let t = 0, caiu = false; G.apos = (b, dt) => {
      t += dt; eixos(rumo); const w = smooth(0, 0.45, t) * (1 - smooth(1.75, 2.1, t)), u = smooth(0.6, 1.5, t), d = smooth(1.5, 1.85, t); inclina(b, (0.62 - 0.42 * u) * w); B.copy(q0).addScaledVector(F, -0.42 * u).addScaledVector(E, 0.62 * u); B.y = y + 0.2 * sin(PI * u) + 0.34 * u * (1 - d); o.position.copy(B); o.scale.y = lerp(lerp(1, 1.5, u), 0.3, d);
      for (const s of [1, -1]) { C.copy(B).addScaledVector(F, -0.3).addScaledVector(E, s * 0.2); C.y += 0.12 * o.scale.y; mao(b, s > 0 ? 'E' : 'D', C, w, P.copy(BAIXO).addScaledVector(E, -s * 0.3), D.copy(F).addScaledVector(BAIXO, 0.3), 0.25, true); } if (u > 0.25 && !caiu) { caiu = true; som('o_pano', 0.5); g.fx.dust?.(V(CANTO.x, y + 0.1, CANTO.z), 9, [0.32, 0.29, 0.25], 0.34, 0.5); }
    }; await m.espera(() => t > 2.2);
  }); diz(m, dede(m), 'Atchim!', 1.6); L.ve([27.45, 1.66, 169.55], [24, 1.22, 169.75], 52, { ate: [27.3, 1.62, 169.6], seg: 9 }); await m.falas([[BET, 'Vinte metros de aço. Já tirou um autocarro da lama.'], [DED, 'E uma prisão, tira?'], [BET, 'Não ouvi nada.']]); L.solta(); m.d.cabo = 1;
}

// ---------- 2. Na caixa ----------
async function naCaixa(m) {
  const K = cena(m), { L } = K, { g, p } = m, v = carrinha(m), bt = beto(m), c = canto(m, { pneus: false }), T0 = TRASEIRA(v); dede(m); motor(m);
  await m.pega(c.cabo, { texto: 'Pegar no cabo', txt: 'Pega no rolo do cabo', r: 1.6, alt: 0.8 }); m.junto(m.fala(BET, 'Dobra os joelhos, que isso pesa.')); await m.guarda(v, { texto: 'Pôr o cabo na caixa', txt: 'Leva o cabo à caixa da carrinha', r: 1.7, alt: 1.3 }); K.naCaixa = true;
  const tr = v.world(T0, V()); await m.usa({ x: tr.x, y: m.chao(tr.x, tr.z), z: tr.z + 0.25 }, 'Prender a ponta ao engate', 0, { r: 1.3, alt: 1, txt: 'Prende a ponta do cabo ao engate' }); m.obj(''); await aperta(m, v); await m.fala(BET, 'Aperta bem. Cabo solto é chicote.');
}
// Toca-se na chapa do carro com um raio: de p para d, no espaço do carro; sem malha à mão fica o valor de reserva
function toca(v, p, d, longe, reserva) { const rc = new THREE.Raycaster(); v.mesh.updateWorldMatrix(true, true); rc.set(p.clone().applyMatrix4(v.mesh.matrixWorld), d.clone().transformDirection(v.mesh.matrixWorld)); rc.near = 0.02; rc.far = longe; try { const h = rc.intersectObject(v.mesh, true)[0]; if (h) return p.clone().addScaledVector(d, h.distance); } catch { /* ainda sem malha */ } return reserva; }
// A ponta do cabo que fica à vista: sai da caixa, passa por cima do taipal e desce até ao engate
function ponta(v) { const S = v.S, zt = -S.L / 2, piso = S.bed[2]; let topo = V(0.08, 1.12, zt + 0.06); for (const k of [0.03, 0.07, 0.11]) { const h = toca(v, V(0.08, 2, zt + k), BAIXO, 1.6, null); if (h && (h.y > topo.y || topo.x === 0.08 && !topo.ja)) { topo = h; topo.ja = 1; } } const fora = (x, y) => V(x, y, toca(v, V(x, y, zt - 0.7), V(0, 0, 1), 1.2, V(x, y, zt)).z - 0.018), q = [V(0.2, piso + 0.05, zt + 0.62), V(0.15, piso + 0.12, zt + 0.34), V(0.1, topo.y - 0.05, topo.z + 0.1), V(0.08, topo.y + 0.014, topo.z), fora(0.07, topo.y - 0.1), fora(0.05, lerp(topo.y, 0.5, 0.5)), fora(0.02, 0.62), V(0, 0.5, zt - 0.13)]; return new THREE.CatmullRomCurve3(q, false, 'centripetal').getPoints(34).map(o => o.toArray()); }
// A manilha no engate, com o parafuso apertado à mão
export const noEngate = (m, v) => { const K = cena(m); if (K.man) return K.man; const a = TRASEIRA(v).add(V(0, 0, 0.06)), o = m.coisa(MANILHA, 0, 0, 0), q = m.coisa(PARAFUSO, 0, 0, 0), gira = new THREE.Quaternion(); cola(m, v, o, a); cola(m, v, q, a, gira); const pts = ponta(v), pt = m.coisa(g => g.tube(pts, 0.011, 7, ACO), 0, 0, 0); cola(m, v, pt, V()); if (!K.naCaixa) { K.naCaixa = true; K.rolo = m.coisa(CABO, 0, 0, 0); K.solta = cola(m, v, K.rolo, V(0.25, v.S.bed[2] + 0.005, -2.05)); } return K.man = { o, q, gira, pt }; };
async function aperta(m, v) {
  const K = cena(m), { L } = K, { g } = m, T0 = TRASEIRA(v), rumo = atan2(v.fwd.x, v.fwd.z), pe = v.world(V(0, 0, -v.S.L / 2 - 0.62), V()), O = V(); L.ve(sitio(v, -1.35, 1.0, -v.S.L / 2 - 1.15), sitio(v, 0.05, 0.55, -v.S.L / 2), 40, { ate: sitio(v, -1.2, 0.92, -v.S.L / 2 - 1.05), seg: 6 });
  await guiado(m, async G => {
    await vaiPara(m, G, pe, rumo, 1.3, 3); const M = noEngate(m, v); let t = 0, n = -1; G.apos = (b, dt) => { t += dt; eixos(rumo); const w = smooth(0, 0.6, t) * (1 - smooth(4.0, 4.5, t)), f = (t - 0.9) / 0.9, k = f < 0 || f > 3 ? 0 : f % 1, r = (f < 0 ? 0 : min(3, f)) | 0; O.copy(T0).applyQuaternion(v.rq).add(v.rp); agacha(b, w, A.copy(O).addScaledVector(E, -0.09).addScaledVector(CIMA, 0.02 + 0.03 * sin(k * PI)), g.time); mao(b, 'E', A.copy(O).addScaledVector(E, 0.08).addScaledVector(BAIXO, 0.05), w, P.copy(CIMA).addScaledVector(E, -0.5), D.copy(F), 0.3, true); M.gira.setFromAxisAngle(A.set(1, 0, 0), (r + smooth(0.1, 0.7, k)) * 2.1); if (r !== n && f >= 0 && r < 3) { n = r; g.audio.ruido?.('o_metal', 0.3); } g.hud.race(null, null, null, clamp(f / 3, 0, 1), 'Manilha'); }; await m.espera(() => t > 4.5); g.hud.race(); g.audio.golpe?.('chapa', 0.25, O.x, O.y, O.z);
  }); L.solta();
}

// ---------- 3. A prova ----------
async function prova(m) {
  const K = cena(m), { L } = K, { g, p } = m, v = carrinha(m), bt = beto(m), dd = dede(m), M = motor(m), H = V(); canto(m, { pneus: false, cabo: false }); noEngate(m, v); risca(m);
  m.junto(passeia(m, bt, [[21, 165.6], [15.2, 165.2], [13.4, 167.4]], 1.6, LESTE)); m.junto(passeia(m, dd, [[20.6, 174.9], [14.2, 176.8]], 1.6, LESTE)); m.junto(m.falas([[BET, 'Antes de puxar prisões, puxa-me aquele motor.'], [BET, 'Se ele vier inteiro, o cabo presta.']]));
  const tr = v.world(TRASEIRA(v), V()), k = m.coisa(GANCHO, tr.x, tr.y, tr.z + 0.08); await m.pega(k, { como: 'mao', texto: 'Pegar no gancho', r: 1.7, txt: 'Pega na outra ponta do cabo', alt: 1 }); const larga = corda(m, v, o => p.b.bones[10].getWorldPosition(o), 8.5); k.position.set(0, -0.12, 0.03);
  const q = noMotor(M, V()); await m.usa({ x: q.x, y: m.chao(q.x, q.z), z: q.z - 0.3 }, 'Engatar no motor', 0, { r: 1.35, alt: 1, txt: 'Leva o gancho até ao motor velho' }); m.obj(''); L.ve([15.3, 1.15, q.z - 1.35], [q.x, 0.35, q.z], 42, { ate: [15.5, 1.05, q.z - 1.2], seg: 5 });
  await guiado(m, async G => { await vaiPara(m, G, { x: q.x, z: q.z - 0.66 }, 0, 1.2, 2.5); let t = 0; G.apos = (b, dt) => { t += dt; agacha(b, smooth(0, 0.5, t) * (1 - smooth(1.7, 2.2, t)), A.copy(q).addScaledVector(CIMA, 0.06), g.time); }; await m.espera(() => t > 1.2); larga(); m.largaPeso(); K.gm = m.coisa(GANCHO, 0, 0, 0); brilho(m, () => { if (!K.gm) return; noMotor(M, K.gm.position); K.gm.quaternion.copy(M.o.quaternion).multiply(QT.setFromAxisAngle(A.set(1, 0, 0), PI / 2)); }); prende(m, v, M); g.audio.golpe?.('chapa', 0.5, q.x, q.y, q.z); await m.espera(() => t > 2.2); }); L.solta();
  v.lock = null; m.junto(m.fala(BET, 'Ao volante. E primeiro estica, só depois puxa.')); await m.entra(v, 'Entra na carrinha do Tio Beto'); v.ctl.hand = 0; await puxaMotor(m, v, M);
}
const LINHA = g => { for (let k = 0; k < 9; k++) g.box(-1.5 + k * 0.34, 0, -0.05, -1.24 + k * 0.34, 0.006, 0.05, col('#f3efe4')); };
const risca = m => { const K = cena(m); if (K.ri) return; K.ri = m.coisa(LINHA, MOT.x, m.chao(MOT.x, RISCA) + 0.012, RISCA); };
// O cabo a sério: o de reboque, que puxa dos dois lados
function prende(m, v, M) { const g = m.g; if (g.cable && !g.cable.dead && g.cable.b === M) return g.cable; if (g.cable) m.p.dropCable(); const a = v.world(TRASEIRA(v), V()), d = a.distanceTo(noMotor(M, V())); g.cable = new Cable(g, v, TRASEIRA(v), M, V(0, LARGO.y - 0.35, LARGO.z), max(d + 0.5, 5.6)); g.cable.atado = true; /* o nó é do Dedé: não se larga com uma tecla */ return g.cable; }
async function puxaMotor(m, v, M) {
  const { g, p } = m, L = cena(m).L, z0 = M.b.translation().z; let firme = false, tx = '', av = 0, t = 0, n = 0, zc = 0, fv = false; m.obj('Anda devagar até o cabo esticar');
  /* vê-se de lado, com a carrinha, o cabo e o motor no mesmo quadro; os botões e o objectivo ficam à vista */ const olha = on => { if (on === fv) return; fv = on; if (!on) return L.O.solta(L); m.n.cine = false; zc = 0; L.O.usa((P, o, dt) => { const z = (v.rp.z + M.o.position.z) / 2; zc = zc ? lerp(zc, z, min(1, (dt || 0) * 4)) : z; P.set(v.rp.x + 6.5, v.rp.y + 2.1, zc - 2.6); o.set(v.rp.x - 0.4, v.rp.y + 0.35, zc - 0.9); return 66; }, L, 1.1); };
  await m.espera(dt => {
    t += dt || 0; olha(p.car === v); if (p.car !== v) { if (tx !== 'v') { tx = 'v'; g.hud.race(); } m.obj('Volta para a carrinha'); m.marcaEm(v, 2.4, 3); return false; } if (tx) { tx = ''; m.semMarca(); m.obj(firme ? 'Puxa o motor até à risca branca' : 'Anda devagar até o cabo esticar'); } const c = prende(m, v, M), T = c.tension, z = M.b.translation().z;
    /* um esticão: salta a faísca e o motor dá um pulo */ if (T > 15000 && t > av) { av = t + 2.6; n++; const q = noMotor(M, V()); g.audio.golpe?.('chapa', 1, q.x, q.y, q.z); g.audio.tone?.(330, 120, 0.5, 0.12, 'triangle'); g.fx.sparks?.(q, 12); g.fx.dust?.(q, 8, [0.5, 0.45, 0.38], 0.5); m.junto(m.fala(BET, ['Devagar! Assim acordas a prisão toda!', 'Carinho, que isso é aço, não é elástico!', 'Outra vez? Estica, e só depois puxa.'][min(2, n - 1)])); }
    if (!firme && T > 1200) { firme = true; m.obj('Puxa o motor até à risca branca'); if (t > av) m.junto(m.fala(BET, 'Isso. Esticado. Agora puxa, sem parar.')); } const k = clamp((z0 - z) / (z0 - RISCA), 0, 1); if (firme) g.hud.race(null, null, null, k, 'O motor vem aí'); if (firme && k > 0.05) g.audio.ronca = 1; if (k > 0.1 && (M.po = (M.po || 0) - (dt || 0)) < 0) { M.po = 0.35; const q = M.b.translation(), u = M.b.linvel(); if (hypot(u.x, u.z) > 0.5) { g.fx.dust?.(V(q.x, q.y - 0.3, q.z + 0.5), 3, [0.5, 0.45, 0.38], 0.5); g.audio.ruido?.('o_metal', 0.12); } } return k >= 1;
  }); g.hud.race(); m.obj('Chega! Pára a carrinha'); await m.espera(() => p.car !== v || v.speed < 0.6); olha(false); m.obj(''); m.d.esticoes = n; v.ctl.hand = 1; g.audio.success?.(); await m.falas(n ? [[BET, 'Aguentou. Tu é que não tens mão leve.'], [TU, 'Logo à noite tenho.']] : [[BET, 'Liso. Nem gemeu.'], [BET, 'Quem te ensinou a puxar assim?'], [TU, 'O tio, agora mesmo.']]);
}

// ---------- 4. Fita preta ----------
// Onde estão os farolins: procura-se a chapa de trás do carro
const farolins = v => { const zt = -v.S.L / 2, em = (x, y) => toca(v, V(x, y, zt - 0.8), V(0, 0, 1), 1.6, V(x, y, zt)).clone(); return [{ p: em(0.835, 0.985), w: 0.21, h: 0.32, n: 'Tapar o farolim da esquerda' }, { p: em(-0.835, 0.985), w: 0.21, h: 0.32, n: 'Tapar o farolim da direita' }, { p: em(0, 0.775), w: 0.56, h: 0.15, n: 'Tapar a matrícula' }]; };
// As tiras seguem a curva da chapa: cada ponto assenta onde um raio toca no carro. As pontas ficam rasgadas à mão
const TIRAS = (v, f) => g => { const n = Math.ceil(f.h / 0.07), L = 7, zt = -v.S.L / 2, N = [0, 0, -1], uv = [[0, 0], [1, 0], [1, 1], [0, 1]], em = (x, y, k) => { const q = toca(v, V(x, y, zt - 0.8), V(0, 0, 1), 1.0, V(x, y, f.p.z)), u = (x - f.p.x) / f.w + 0.5; /* o vidro e a chapa de matrícula são malhas à parte, uns centímetros cá para fora */ return [x - f.p.x, y - f.p.y, q.z - f.p.z - 0.009 - (k % 2) * 0.003 - 0.05 * clamp(min(u, 1 - u) * 7, 0, 1)]; }; for (let k = 0; k < n; k++) { const cl = shade('#15171a', 0.9 + (k % 2) * 0.45), y = f.p.y - f.h / 2 + (k + 0.5) * f.h / n, x0 = f.p.x - f.w / 2 - 0.012 * (k % 3), x1 = f.p.x + f.w / 2 + 0.012 * ((k + 1) % 3), q = []; for (let i = 0; i <= L; i++) { const x = lerp(x0, x1, i / L), yy = y + (k % 2 ? 1 : -1) * (i / L - 0.5) * 0.02, r = i === 0 || i === L ? 0.006 * (k % 2 ? 1 : -1) : 0; q.push([em(x + r, yy - f.h / n * 0.58, k), em(x - r, yy + f.h / n * 0.58, k)]); } for (let i = 0; i < L; i++) { g.quad(q[i][0], q[i + 1][0], q[i + 1][1], q[i][1], N, uv, cl); g.quad(q[i][1], q[i + 1][1], q[i + 1][0], q[i][0], N, uv, cl); } } };
export const tapada = (m, v, i) => { const K = cena(m); if (K.fitas[i]) return K.fitas[i]; const f = (K.luz ||= farolins(v))[i], o = m.coisa(TIRAS(v, f), 0, 0, 0); cola(m, v, o, f.p); K.fitas[i] = o; v.tapa = !!(K.fitas[0] && K.fitas[1]); return o; };
async function fitaPreta(m) {
  const K = cena(m), { L } = K, { g, p } = m, v = carrinha(m), bt = beto(m), dd = dede(m), M = motor(m), rumo = atan2(v.fwd.x, v.fwd.z); noEngate(m, v); canto(m, { pneus: false, cabo: false }); if (p.car) await m.sai('Sai da carrinha'); v.lock = 'Primeiro a fita'; K.luz ||= farolins(v);
  /* o Dedé solta o motor e enrola o cabo para dentro da caixa */ m.junto((async () => { const q = noMotor(M, V()); await m.anda(dd, q.x - 0.75, q.z - 0.1, { v: 1.8, r: 0.25, yaw: LESTE, face: false }); dd.gesto?.(POSE.ajoelha, 2.2); await m.dorme(1.6); if (g.cable) p.dropCable(); if (K.gm) { m.tiraCoisa(K.gm); K.gm = null; } const tr = v.world(V(-1.9, 0, -1.2), V()), fim = corda(m, v, o => { if (dd._b) dd._b.bones[10].getWorldPosition(o); else o.set(dd.pos.x, dd.pos.y + 0.9, dd.pos.z); }, 5); dd.gesto?.(0, 0); await passeia(m, dd, [[20.2, 166.2], [tr.x, tr.z]], 1.6, OESTE); dd.gesto?.(POSE.trabalha, 2); await m.dorme(1.4); fim(); g.audio.ruido?.('o_metal', 0.3); await m.anda(dd, 20.9, 166.8, { v: 1.4, r: 0.3, yaw: OESTE }); })());
  const rolo = m.comCoisa(bt, m.coisa(ROLO, bt.pos.x, K.y + 1, bt.pos.z)); m.junto(m.falas([[BET, 'Falta uma coisa. Essa traseira brilha mais que discoteca.'], [BET, 'Toma: fita preta.']])); await m.recebe(bt, rolo, { texto: 'Receber a fita', txt: 'Recebe a fita preta do Tio Beto', r: 1.9 }); m.maos.larga(); m.peso = null; m.leva(rolo, 'mao'); rolo.position.set(0.02, -0.1, 0.05); rolo.rotation.set(0, 0, PI / 2);
  for (let i = 0; i < 3; i++) {
    const f = K.luz[i], a = v.world(V(f.p.x * (i < 2 ? 1.05 : 1), 0, f.p.z - 0.5), V()); await m.usa({ x: a.x, y: m.chao(a.x, a.z), z: a.z }, f.n, 0, { r: 1.1, alt: 1, anel: 0.7, txt: i ? i > 1 ? 'Falta a matrícula' : 'Falta o outro farolim' : 'Tapa os farolins com a fita' }); m.obj(''); const s = f.p.x > 0.1 ? 1 : -1;
    L.ve(sitio(v, s * 2.25, 1.5, f.p.z - 1.15), sitio(v, f.p.x * 0.9, f.p.y + 0.06, f.p.z - 0.12), 42, { ate: sitio(v, s * 2.1, 1.42, f.p.z - 1.1), seg: 4 });
    await guiado(m, async G => {
      await vaiPara(m, G, a, rumo, 1.2, 2.2); const o = tapada(m, v, i), baixo = f.p.y < 0.8 ? 0.95 : 0.3, T = 2.5; let t = 0, rr = 0; o.scale.set(0.02, 1, 1); G.apos = (b, dt) => {
        t += dt; eixos(rumo); const w = smooth(0, 0.45, t) * (1 - smooth(T - 0.45, T, t)), u = smooth(0.45, 1.15, t), al = smooth(1.25, 1.95, t); o.scale.x = max(0.02, u); inclina(b, baixo * w); O3.copy(f.p).applyQuaternion(v.rq).add(v.rp); const e = lerp(0, f.w / 2, u), desce = lerp(0.1, -0.1, al);
        /* da carrinha, x positivo é a esquerda dela, que é também a esquerda de quem lhe está de frente para as costas */ mao(b, 'E', A.copy(O3).addScaledVector(E, e + 0.02).addScaledVector(F, -0.035).addScaledVector(CIMA, u < 1 ? 0.02 : 0.06), w, P.copy(F), D.copy(CIMA).addScaledVector(E, -0.4), 0.5, true); mao(b, 'D', A.copy(O3).addScaledVector(E, lerp(-e - 0.02, 0.05, al)).addScaledVector(F, -0.035).addScaledVector(CIMA, al ? desce * f.h * 2 : 0.02), w, P.copy(F), D.copy(CIMA).addScaledVector(E, 0.4), 0.5, true); if (u > 0.1 && !rr) { rr = 1; g.audio.ruido?.('o_papel', 0.4); } if (al > 0.1 && rr < 2) { rr = 2; g.audio.ruido?.('o_pano', 0.25); }
      }; await m.espera(() => t > T);
    }); L.solta(); if (!i) m.junto(m.fala(DED, 'Parece que a carrinha tem conjuntivite.'));
  }
  m.largaPeso(); await m.falas([[TU, 'E os faróis da frente?'], [BET, 'Esses apagas tu, com o dedo. E anda ao luar.']]);
}
const O3 = V();

// ---------- 5. A hora de esperar ----------
const BANCOS = [[20.6, 167.4, OESTE - 0.5], [20.9, 169.3, OESTE], [20.3, 165.5, OESTE + 0.35]];
async function espera(m) {
  const K = cena(m), { L, S } = K, { g, p } = m, v = carrinha(m), bt = beto(m), dd = dede(m), y = K.y; noEngate(m, v); motor(m, RISCA); canto(m, { pneus: false, cabo: false }); v.lock = 'Ainda é cedo'; for (let i = 0; i < 3; i++) tapada(m, v, i); K.bc ||= BANCOS.map(([x, z, w]) => m.coisa(CAIXOTE, x, y, z, { yaw: w }));
  m.junto(m.falas([[BET, 'Ainda é cedo. Quem chega antes da hora dá nas vistas.']])); let prontos = 0; for (const [e, i] of [[bt, 2], [dd, 1]]) m.junto((async () => { const [x, z, w] = BANCOS[i]; await m.anda(e, x + sin(w) * 0.5, z + cos(w) * 0.5, { v: 1.4, r: 0.25, yaw: w, face: false }); await sentaPessoa(m, e, { x, z }, w, 0.44, 1, POSE.senta); prontos++; })());
  const [bx, bz, bw] = BANCOS[0]; await m.usa({ x: bx, y, z: bz }, 'Sentar no caixote', 0, { r: 1.4, alt: 0.9, txt: 'Senta-te com eles até ser hora' }); m.obj(''); const H = [V(), V(), V()], f = [new Fita(), new Fita(), new Fita()]; let quem = null; const olho = (i, b) => b.bones[4].getWorldPosition(H[i]), alvo = i => quem === TU ? i ? H[0] : H[2] : quem === BET ? i === 2 ? H[0] : H[2] : i === 1 ? H[0] : H[1];
  /* primeiro de costas, para se ver o céu a escurecer por cima da rua; depois de frente, para a conversa */ L.ve([23.5, 1.95, 170.9], [17.2, 1.75, 165.9], 54, { ate: [23.5, 2.05, 170.1], seg: 12 }); await S.senta({ x: bx, z: bz, y, h: 0.44, yaw: bw, px: bx - 0.55, pz: bz + 0.1 }, (b, dt) => { olho(0, b); f[0].passo(b, dt, alvo(0), quem === TU ? 1 : 0); }); await m.espera(() => prontos > 1 || bt.gone || dd.gone);
  dd.aposPose = (b, dt) => { olho(1, b); f[1].passo(b, dt, alvo(1), quem === DED ? 1 : 0); }; bt.aposPose = (b, dt) => { olho(2, b); f[2].passo(b, dt, alvo(2), quem === BET ? 1 : 0); }; m.noFim(() => { dd.aposPose = bt.aposPose = null; });
  const Y = g.sky, h0 = Y.hour, h1 = 21.35, tot = max(0.05, h1 - h0); let k = 0; if (h0 < h1) { Y.so(); m.junto(m.espera(dt => { k = min(1, k + (dt || 0) * (g.input.k.KeyJ ? 3 : 1) / 30); Y.hour = h0 + tot * (k * 0.65 + smooth(0, 1, k) * 0.35); Y.envT += (dt || 0) * 3; return k >= 1; })); } else k = 1;
  const falas = async X => { for (const [q, t] of X) { quem = q; await m.fala(q, t); } quem = null; };
  await falas([[BET, 'A moça do banco. A do sorriso.']]); await m.espera(() => k > 0.36); L.ve([15.4, 1.5, 165.9], [20.5, 0.93, 167.45], 43, { ate: [15.6, 1.42, 166.9], seg: 24, dura: 0.04 }); await falas([[TU, 'Como é que o tio sabe?'], [BET, 'Ninguém pede vinte metros de cabo por um carro.']]); const r = await m.escolha('beto', bt, BET, ['Ela vale isto tudo?'], [{ t: 'Ela segurou a grade por nós.', v: 'grade' }, { t: 'Vale. E ainda sobra.', v: 'vale' }]);
  await falas(r === 'grade' ? [[BET, 'Então está certo. Dívida dessas paga-se em pessoa.']] : [[BET, 'Aiué. Isso já não é cabo, é corda de casamento.']]); await falas([[DED, 'E se a grade não sair, tio?'], [BET, 'Sai. Tudo o que é do Estado sai com um puxão.'], [BET, 'Se vos apanharem, eu não vos conheço.'], [TU, 'E se correr bem?'], [BET, 'Se correr bem, quero a carrinha lavada.']]);
  await m.espera(() => k >= 1); if (h0 < h1) Y.hour = h1; await pede(m, 'levanta', 'Levantar: está na hora'); L.solta(); dd.aposPose = bt.aposPose = null; await S.levanta(); const de = i => ({ x: BANCOS[i][0] + sin(BANCOS[i][2]) * 0.5, z: BANCOS[i][1] + cos(BANCOS[i][2]) * 0.5 }); m.junto(levantaPessoa(m, dd, de(1))); await levantaPessoa(m, bt, de(2)); m.olha(bt, m.p); m.junto(m.fala(BET, 'Traz-ma inteira. A carrinha também.'));
}

// ---------- 6. Às escuras ----------
export const POSTO = { x: VALA.x, z: -677.35 }; const APAGA = { x: 1176, z: -570.6 }, LADO = { x: 1213.2, z: -632 };
async function caminho(m) {
  const K = cena(m), { L } = K, { g, p } = m, v = carrinha(m), dd = dede(m); noEngate(m, v); for (let i = 0; i < 3; i++) tapada(m, v, i); comDede(m); m.semPolicia(); v.lock = null; if (p.car !== v) await m.entra(v, 'Entra na carrinha do Tio Beto'); v.ctl.hand = 0;
  m.junto(m.falas([[DED, 'Estrada de Catete, sempre em frente.'], [DED, 'Se perguntarem, somos da companhia das águas.'], [TU, 'De noite?'], [DED, 'A água falta a qualquer hora.']])); await m.vai(APAGA.x, APAGA.z, { txt: 'Vai pela Estrada de Catete até perto da Comarca', r: 7, carro: v, parar: true, aviso: 'Volta para a carrinha do Tio Beto' }); m.d.perto = 1; await apaga(m, v); await escuro(m, v);
}
const apaga = async (m, v) => { m.obj('Apaga os faróis'); m.junto(m.fala(DED, 'Daqui para a frente, só a lua.')); await pede(m, 'farois', 'Apagar os faróis', { quando: () => m.p.car === v && v.speed < 2 }); v.farois = false; m.noFim(() => { v.farois = undefined; }); m.g.audio.ruido?.('o_tique', 0.5); m.obj(''); };
async function escuro(m, v) {
  const K = cena(m), { L } = K, { g, p } = m; let bar = 0, fim = false, mal = '', av = 0; m.M.guards.push(() => mal); ruaVazia(m); tubos(m); const W = K.W ||= holofotes(m); W.calmo = () => true; K.W2 ||= m.junto(m.espera(dt => { W.update(dt); return W.acabou; }));
  /* quem acelera às escuras ouve-se na torre */ m.junto(m.espera(dt => { if (fim) return true; const s = v.speed; bar = clamp(bar + (dt || 0) * (s > 9.5 ? (s - 9.5) * 0.09 + 0.12 : -0.3), 0, 1); if (bar > 0.03) g.hud.race(null, null, null, bar, 'Barulho do motor'); else if (g.hud.rc !== 0) g.hud.race(); if (bar > 0.55 && g.time > av) { av = g.time + 7; m.junto(m.fala(DED, 'Malembe! Ouve-se o motor na torre!')); } if (bar >= 1) mal = 'O guarda da torre ouviu o motor'; return false; }));
  await m.vai(LADO.x, LADO.z, { txt: 'Vira à esquerda na Comarca e vai devagar, sem luzes', r: 5, carro: v, aviso: 'Volta para a carrinha do Tio Beto' }); await patrulha(m, v, t => { mal ||= t; });
  await m.vai(1232, -677.5, { txt: 'Segue o muro até à rua de trás', r: 6, carro: v, aviso: 'Volta para a carrinha do Tio Beto' }); fim = true; g.hud.race(); m.d.chegou = 1;
}
// Passa uma patrulha: encosta-se, baixa-se a cabeça e espera-se que ela vá à vida dela
async function patrulha(m, v, apanha) {
  const K = cena(m), { L } = K, { g, p } = m, u = m.M.car('policia', 1207, -690, 0, undefined); u.keep = true; u.lock = 'É da polícia'; const d = m.condutor(u, { x: 1210, z: -560 }, { limite: 7.5, poe: true }); u.driver ||= { npc: 1 }; u.farois = true; let passou = false; const some = () => { if (!u.removed && p.car !== u) u.remove(); }; m.noFim(some);
  m.junto(m.fala(DED, 'Luzes! É a patrulha. Encosta e baixa-te!')); m.obj('Encosta, pára e baixa a cabeça'); const D = () => hypot(u.pos.x - v.pos.x, u.pos.z - v.pos.z); let t = 0; await m.espera(dt => { t += dt || 0; const q = D(); if (q < 11 && u.pos.z < v.pos.z) { apanha('A patrulha viu uma carrinha às escuras'); return false; } if (t > 30) return true; return p.car === v && v.speed < 1 && m.n.accao('cap:baixa', 'Baixar a cabeça', { d: -3, tecla: 'E', sempre: true }); });
  m.obj(''); v.ctl.hand = 1; v.baixa = 1; m.noFim(() => { v.baixa = 0; }); L.ve(sitio(v, -2.5, 1.62, 3.3), sitio(v, 0.7, 1.08, 0.1), 52, { ate: sitio(v, -2.3, 1.5, 3.1), seg: 9 }); t = 0; await m.espera(dt => { t += dt || 0; if (!passou && D() < 16) { passou = true; diz(m, { pos: u.pos }, 'Aquela carrinha é de quem?', 2.4); } return t > 22 || t > 3 && (u.pos.z > v.pos.z + 16 || D() > 90); }); v.baixa = 0; L.solta(); v.ctl.hand = 0;
  m.junto((async () => { await m.dorme(6); d.limit = 14; await m.espera(() => D() > 110); some(); })()); m.junto(m.falas([[DED, 'Já foi. Podes respirar.'], [TU, 'Tu é que estavas em cima do meu pé.']]));
}

// ---------- 7. Dez em ponto ----------
async function dezEmPonto(m) {
  const K = cena(m), { L } = K, { g, p } = m, v = carrinha(m); v.farois = false; ruaVazia(m); tubos(m); m.semPolicia(); const W = K.W ||= holofotes(m); W.calmo = () => true; K.W2 ||= m.junto(m.espera(dt => { W.update(dt); return W.acabou; })); const ger = new Gerador(m, W, 1e9); let fim = false; m.junto(m.espera(dt => { ger.passo(dt); return fim; }));
  /* o Dedé apeia-se para mandar na manobra */ await m.espera(() => v.speed < 1.2 || p.car !== v); comDede(m); m.companheiro(K.dd, false); const dd = K.dd, VEM = [1252.4, -674.2]; m.junto(m.anda(dd, VEM[0], VEM[1], { v: 2.2, r: 0.3, yaw: NORTE, face: false }).then(() => dd.gesto?.(POSE.manda, 1e9))); m.junto(m.fala(DED, 'Eu mando, tu recuas. De traseira para a vala.')); let t = 0, prox = 2, tx = '', quieto = 0;
  await m.espera(dt => {
    t += dt || 0; if (p.car !== v) { if (tx !== 'v') { tx = 'v'; m.obj('Volta para a carrinha'); } m.marcaEm(v, 2.4, 3); return false; } if (tx !== 'r') { tx = 'r'; m.obj('Recua até à vala, com a traseira virada para o muro'); } m.marcaEm({ x: POSTO.x, y: m.chao(POSTO.x, POSTO.z), z: POSTO.z }, 2.5, 0.5);
    const d = hypot(v.pos.x - POSTO.x, v.pos.z - POSTO.z), a = abs(wrapAngle(atan2(v.fwd.x, v.fwd.z) - NORTE)), bem = d < 1.5 && a < 0.3; if ((prox -= dt || 0) < 0 && d < 16) { prox = 2.3; diz(m, dd, bem ? 'Aí! Aí! Pára!' : a > 1.1 ? 'Vira a traseira para cá!' : a > 0.3 ? 'Endireita!' : d < 3.4 ? 'Mais um bocadinho…' : 'Vem, vem, vem…', 2); } quieto = bem && v.speed < 0.5 ? quieto + (dt || 0) : 0; return quieto > 0.6;
  }); m.semMarca(); m.obj(''); v.ctl.hand = 1; dd.gesto?.(0, 0); await pede(m, 'motor', 'Desligar o motor'); g.audio.ruido?.('o_tique', 0.5); m.hora(max(21.72, g.sky.hour > 21.95 ? 21.8 : g.sky.hour));
  // O cone e a conversa das águas
  const cone = m.comCoisa(dd, m.coisa(CONE, dd.pos.x, dd.pos.y + 1, dd.pos.z)); m.junto((async () => { await m.anda(dd, 1246.4, -680.9, { v: 1.7, r: 0.3, yaw: NORTE, face: false }); cone.dono = null; if (dd.leva === cone) dd.leva = null; cone.position.set(1246.3, m.chao(1246.3, -681.4), -681.4); cone.rotation.set(0, 0, 0); g.audio.ruido?.('o_toque', 0.3); m.companheiro(dd); const k = m.comp.find(q => q.e === dd); if (k) k.quem = e => { K.dd = e; }; })());
  const frente = (k = 0) => L.ve(sitio(v, 0.55, 1.78, 2.75), sitio(v, 0.02, 1.2, 0.1), 46, { ate: sitio(v, 0.35, 1.74, 2.65), seg: 14, dura: k ? 0.04 : 0.9 }); frente(); await m.falas([[DED, 'Um cone, e ninguém pergunta nada.'], [TU, amor(m) ? 'Ela está ali. A trinta metros.' : 'Ela está ali, atrás daquele muro.'], [DED, 'E nós aqui, com um cone.']]);
  // O Guarda Tomás vem à janela de quem conduz
  const tom = m.pessoa('policia', 1262, -672.2, OESTE, { nome: TOM, face: false, set: { variante: 1 } }), jan = v.world(V(v.S.W / 2 + 0.6, 0, 0.62), V()); let chegou = false; m.junto(passeia(m, tom, [[1252.6, -673.3], [jan.x - 0.1, -673.8], [jan.x, jan.z]], 1.5, LESTE).then(() => { chegou = true; })); m.junto(m.fala(DED, 'Vem aí um. Cara de água!')); let te = 0; await m.espera(dt => (te += dt || 0) > 26 || chegou); tom.yaw = LESTE;
  L.ve(sitio(v, 1.5, 1.68, 3.05), sitio(v, 1.0, 1.36, 0.3), 42, { ate: sitio(v, 1.35, 1.64, 2.9), seg: 14, dura: 0.04 }); await m.fala(TOM, 'Boa noite. A esta hora, aqui?'); const r = await m.escolha('agua', tom, TOM, ['O que é que se passa com a rua?'], [{ t: 'É uma fuga, chefe.', v: 'fuga' }, { t: 'É a conduta. Ordens de cima.', v: 'conduta' }]);
  await m.falas(r === 'fuga' ? [[TOM, 'Uma fuga?!'], [DED, 'De água, chefe. De água.'], [TOM, 'Ah. Em minha casa também há três semanas que foge.']] : [[TOM, 'De cima, de onde?'], [DED, 'De muito em cima, chefe. Do depósito.'], [TOM, 'Então vejam se me arranjam água em casa.']]); m.junto(m.fala(TOM, m.escolheu('marmita') === 'fogo' ? 'Hoje estou sozinho. O Bonifácio não sai do barril.' : 'Vou à minha volta. Até às dez isto é calmo.'));
  m.junto(passeia(m, tom, [[jan.x - 0.2, -673.4], [1240, -672.4], [1222, -672.4]], 1.35, OESTE).then(() => m.some(tom))); await m.dorme(4.5); frente(1); const Y = g.sky; Y.so(); await m.falas([[DED, r === 'fuga' ? '«Uma fuga, chefe.» Tu não és normal.' : '«Ordens de cima.» Até eu acreditei.'], [TU, 'Quanto falta?'], [DED, 'Um minuto. Ouve.']]); m.hora(21.99);
  // O gerador tosse
  await m.dorme(1.2); m.hora(22); ger.mal = true; ger.t = 7; ger.s = 0; g.vida.fala.diz({ x: 1251.5, y: VALA.y + 3.2, z: -666.4 }, 'Cof! Cof! Cof!', 2.6, 0, 'gerador'); L.ve([1258.8, VALA.y + 2.2 - K.y, -687.2], [1250, VALA.y + 3.2 - K.y, -667], 54, { ate: [1257.6, VALA.y + 2.1 - K.y, -686.2], seg: 8 }); await m.dorme(2.6); await m.falas([[TU, 'Dez em ponto.'], [DED, 'É ela. Agora é connosco.']]); L.solta(); m.d.v = null; m.mod.esc.cabo = 1;
}
export const amor = m => m.escolheu('par') === 'amor' && !comprometido(m.n);

// ---------- Os recomeços ----------
const tarde = (m, h = 19.4) => { const a = m.g.sky.hour; if (a < h - 1.5 || a > 21.3) m.hora(h); };
const naOficina = (m, x, z, yaw, h) => { tarde(m, h); m.poeJogador(x, z, yaw); beto(m); dede(m); carrinha(m); };
const naRua = (m, a, h) => { m.hora(h); const K = cena(m); if (m.p.car) m.p.exit(); K.v = null; const v = carrinha(m, a), p = m.p; v.lock = null; noEngate(m, v); for (let i = 0; i < 3; i++) tapada(m, v, i); p.place(a.x + 1.8, m.chao(a.x, a.z) + 0.2, a.z, a.yaw); p.enter(v, true); p.cam.t = null; m.g.focus.copy(v.pos); dede(m, a.x - 2, a.z); comDede(m); v.ctl.hand = 0; return v; };
export const passos = [
  { nome: 'Debaixo dos pneus', prepara: m => { tarde(m, 19.1); if (m.dist({ x: 24, z: 168 }) > 12) m.poeJogador(22.8, 169.2, LESTE); }, faz: procura },
  { nome: 'Na caixa', prepara: m => naOficina(m, 24.9, 169.4, 0.9, 19.2), faz: naCaixa },
  { nome: 'A prova', prepara: m => naOficina(m, 19.6, 173.6, -2.4, 19.3), faz: prova },
  { nome: 'Fita preta', prepara: m => { naOficina(m, 19.4, 166.6, -0.6, 19.5); const v = cena(m).v; v.teleport(CARRO.x, m.chao(CARRO.x, 160.5) + 0.1, 160.5, NORTE); v.ctl.hand = 1; motor(m, RISCA); beto(m).pos.set(21.2, beto(m).pos.y, 166.6); }, faz: fitaPreta },
  { nome: 'Ainda é cedo', prepara: m => { naOficina(m, 19.0, 167.2, LESTE, 19.7); const v = cena(m).v; v.teleport(CARRO.x, m.chao(CARRO.x, 160.5) + 0.1, 160.5, NORTE); v.ctl.hand = 1; }, faz: espera },
  { nome: 'Às escuras', prepara: m => { if (m.d.perto) naRua(m, { ...APAGA, yaw: LESTE }, 21.55); else { m.hora(21.35); m.poeJogador(19.4, 163, -0.9); const v = carrinha(m, { x: CARRO.x, z: 160.5, yaw: NORTE }); dede(m, 20.4, 161.6); m.g.focus.copy(m.p.pos); v.ctl.hand = 1; } }, faz: m => m.d.perto ? (async () => { const v = cena(m).v; await apaga(m, v); await escuro(m, v); })() : caminho(m) },
  { nome: 'Dez em ponto', prepara: m => { naRua(m, { x: 1236, z: -677.5, yaw: LESTE }, 21.7); }, faz: dezEmPonto },
];
