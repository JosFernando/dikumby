// «O quarto», última parte: ao fim da tarde chamam do quintal. Sai-se pela porta, cumprimentam-se os vizinhos com um aperto de mão, senta-se à mesa
// e joga-se uma mão curta de dominó: três pedras para cada um, pedras a sério em cima da mesa, postas pela mão de quem joga. Lá para o fim o sol já se pôs.
import * as THREE from 'three';
import { FRENTE, NOME_PORTA, PORTAS } from '../mod/quintal.js';
import { POSE } from '../gente/poses.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { baralha, jogadas, pensa, poe as encaixa } from '../gente/domino.js';
import { Fita, V, guiado, sossego, vaiPara } from '../cap1/cenas.js';
import { ADA, adao, diz, gente } from '../trilhos/comum.js';
import { todos } from '../missoes/luz_ajuda.js';
import { col, shade } from '../geo.js';
import { smooth, wrapAngle } from '../util.js';
import { casas, cena, faz, qual, som } from './m1_comum.js';
const { sin, cos, atan2, hypot, PI, min, max, abs } = Math, TU = 'Tu', NTU = 'Mana Ntumba', MAK = 'Kota Makiesse', CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), A = V(), F = V(), L1 = V(), P = V(), D = V(), M4 = new THREE.Matrix4();

// ---------- As pedras ----------
// Deitada, com a face para cima: ao longo de x, a metade do primeiro número do lado de -x
const COMP = 0.066, LARG = 0.033, ALT = 0.012, FOLGA = 0.002, MESA = [-1.7, 1.35], TAMPO = 0.742 + 0.012, LIM = 0.2;
const PINTAS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
const PEDRA = p => g => { const x = COMP / 2, z = LARG / 2, r = 0.0031; g.box(-x, 0, -z, x, ALT * 0.42, z, col('#241c18'), null, true); g.box(-x, ALT * 0.42, -z, x, ALT, z, col('#f3ead2'), null, true); g.box(-0.0009, ALT, -z * 0.78, 0.0009, ALT + 0.0006, z * 0.78, col('#7a5533')); for (const k of [0, 1]) for (const [a, b] of PINTAS[p[k]]) { const X = (k ? 1 : -1) * COMP / 4 + b * COMP * 0.135, Z = a * LARG * 0.27; g.box(X - r, ALT, Z - r, X + r, ALT + 0.0008, Z + r, col('#15110e')); } };
const TABULEIRO = g => { g.box(-0.42, 0, -0.42, 0.42, 0.012, 0.42, col('#7d4f2a'), null, true); for (let i = 0; i < 5; i++) g.box(-0.4, 0.012, -0.4 + i * 0.162, 0.4, 0.0124, -0.245 + i * 0.162, shade('#8f5d33', 0.95 + (i % 3) * 0.05)); for (const s of [-1, 1]) { g.box(-0.42, 0, s * 0.42 - 0.008, 0.42, 0.019, s * 0.42 + 0.008, col('#4c2f19'), null, true); g.box(s * 0.42 - 0.008, 0, -0.42, s * 0.42 + 0.008, 0.019, 0.42, col('#4c2f19'), null, true); } };
// Os quatro lugares, pela ordem em que se joga: eu, quem está à minha direita, o meu par em frente, quem está à minha esquerda
const LADO = [[0, 1], [1, 0], [0, -1], [-1, 0]], BANCO = LADO.map(([x, z]) => [MESA[0] + x * 0.8, MESA[1] + z * 0.8]);

// Uma gambiarra do beirado até um pau no meio do quintal: três lâmpadas, a do meio por cima da mesa
const PAU = [MESA[0], 3.35], FIO = u => [MESA[0], 2.5 - 0.1 * u - 0.3 * sin(PI * u), FRENTE + 0.1 + (PAU[1] - FRENTE - 0.1) * u], LAMPS = [0.3, 0.54, 0.78];
const GAMBIARRA = g => { g.cbox(PAU[0], 1.21, PAU[1], 0.07, 2.42, 0.07, col('#6b4a2c')); g.tube(Array.from({ length: 13 }, (_, i) => FIO(i / 12)), 0.007, 4, col('#1b1a18')); for (const u of LAMPS) { const [x, y, z] = FIO(u); g.cbox(x, y - 0.035, z, 0.034, 0.07, 0.034, col('#26221d')); } }, LAMPADAS = g => { for (const u of LAMPS) { const [x, y, z] = FIO(u); g.sphere(x, y - 0.11, z, 0.036, 0.046, 0.036, col('#ffd08a').map(v => v * 3.2), null, 8, 6); } };

// Onde cabe a pedra seguinte de cada ponta. A cadeia vai ao comprido da mesa e, quando chega à beira, dobra para trás
class Cadeia {
  constructor() { this.P = null; }
  // dupla: fica atravessada. Devolve { x, z, dx, dz } em coordenadas da mesa: o meio da pedra e para onde olha a ponta de fora
  poe(lado, dupla) {
    if (!this.P) { const h = (dupla ? LARG : COMP) / 2 + FOLGA; this.P = { [-1]: { x: -h, z: 0, dx: -1, dz: 0, m: dupla ? COMP / 2 : LARG / 2 }, [1]: { x: h, z: 0, dx: 1, dz: 0, m: dupla ? COMP / 2 : LARG / 2 } }; return { x: 0, z: 0, dx: 1, dz: 0 }; }
    const e = this.P[lado], l = dupla ? LARG : COMP; if (e.dz && e.n) { /* depois de uma pedra virada, segue para trás */ const s = -lado; e.x = e.x - s * LARG / 2; e.z += e.dz * (LARG / 2); e.dx = s; e.dz = 0; e.n = 0; e.volta = !e.volta; }
    else if (e.dx && abs(e.x + e.dx * l) > LIM && !dupla && e.dx === lado) { const v = -lado; e.x -= e.dx * (LARG / 2 + FOLGA); e.z += v * (e.m + FOLGA); e.dx = 0; e.dz = v; e.n = 1; }
    const r = { x: e.x + e.dx * l / 2, z: e.z + e.dz * l / 2, dx: e.dx, dz: e.dz }; e.x += e.dx * (l + FOLGA); e.z += e.dz * (l + FOLGA); e.m = dupla ? COMP / 2 : LARG / 2; return r;
  }
}
// Baralha até sair uma mão animada: quase sem passar, e com jogo para quem acaba de chegar
function reparte() { let M; for (let k = 0; k < 300; k++) { M = baralha().map(x => x.slice(0, 3)); const S = M.map(x => x.map(p => [...p])), c = []; let pas = 0, tu = 0, seg = 0; for (let v = 0; v < 24 && seg < 4; v++) { const q = v % 4, o = jogadas(S[q], c); if (!o.length) { pas++; seg++; continue; } seg = 0; if (!q) tu++; encaixa(S[q], c, pensa(S[q], o, c)); if (!S[q].length) break; } if (pas <= 1 && tu >= 2 && seg < 4) break; } return M; }

// Tirar a pedra da frente e batê-la na mesa. Longe de mais para o braço, bate-se onde se chega e ela escorrega o resto
class Joga {
  constructor(o, a, Q, banco, aoBater, eu) { this.eu = eu; const al = eu ? 0.66 : 0.8; this.o = o; this.a = a; this.Q = Q; this.p0 = o.position.clone(); this.q0 = o.quaternion.clone(); this.aoBater = aoBater; this.t = 0; const d = hypot(a.x - banco.x, a.z - banco.z), k = min(1, al / d); this.d = min(d, al); this.m = V(banco.x + (a.x - banco.x) * k, a.y, banco.z + (a.z - banco.z) * k); }
  passo(b, dt) {
    if (this.feito) return; const { o, a, m } = this, t = this.t += dt, y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L1.set(cos(y), 0, -sin(y)); const w = smooth(0, 0.4, t) * (1 - smooth(1.2, 1.62, t)), u = smooth(0.44, 0.9, t), e = smooth(0.94, 1.16, t);
    inclina(b, (this.eu ? 0.17 : 0.1 + 0.42 * smooth(0.45, 0.8, this.d)) * w); o.position.lerpVectors(this.p0, m, u); o.position.y += sin(PI * u) * 0.12; if (e > 0) o.position.lerpVectors(m, a, e); o.quaternion.slerpQuaternions(this.q0, this.Q, smooth(0.15, 0.85, u)); A.copy(e > 0 ? m : o.position).addScaledVector(F, e > 0 ? 0.04 * e : 0); A.y += 0.036; b.fecha?.(2);
    mao(b, 'D', A, w, P.copy(BAIXO).addScaledVector(L1, 0.2), D.copy(F).addScaledVector(BAIXO, 0.5), 0.35, true); if (u >= 1 && !this.ja) { this.ja = 1; this.aoBater?.(); } if (t >= 1.62) { this.feito = true; o.position.copy(a); o.quaternion.copy(this.Q); maoLivre(b, 'D'); }
  }
}

// ---------- Um aperto de mão ----------
// As duas mãos direitas encontram-se a meio caminho e sobem e descem juntas. Quem está no banco vira-se e fica sentado
async function aperta(m, e, a, falas) {
  const { p } = m, w0 = e.yaw; let t = 0; await guiado(m, async G => {
    const yaw = atan2(e.pos.x - a.x, e.pos.z - a.z), dy = wrapAngle(yaw + PI - w0), M = V((a.x + e.pos.x) / 2, p.pos.y + 0.98, (a.z + e.pos.z) / 2), T = 2.1, D1 = V(), D2 = V(), P1 = V(), P2 = V(); await vaiPara(m, G, a, yaw, 1.5); G.cola(a.x, a.z, yaw, 0); G.yaw = yaw; M.x = (p.pos.x + e.pos.x) / 2; M.z = (p.pos.z + e.pos.z) / 2;
    const cada = (b, y, s) => { const w = smooth(0.12, 0.6, t) * (1 - smooth(T - 0.5, T, t)), u = smooth(0.62, 0.8, t) * (1 - smooth(1.45, 1.6, t)); F.set(sin(y), 0, cos(y)); L1.set(cos(y), 0, -sin(y)); A.copy(M).addScaledVector(F, 0.006).addScaledVector(L1, -0.004); A.y += sin((t - 0.62) * 13) * 0.032 * u; inclina(b, (s ? 0.06 : 0.24) * w); b.fecha?.((b.fechada || 0) | 2); mao(b, 'D', A, w, (s ? P2 : P1).copy(L1), (s ? D2 : D1).copy(F).addScaledVector(CIMA, -0.12), 0.5, true); };
    const ant = e.aposPose; e.face = false; e.gesto?.(POSE.senta, 1e9); e.aposPose = (b, dt) => { ant?.(b, dt); cada(b, e.yaw, 1); }; G.apos = (b, dt) => { t += dt; e.yaw = w0 + dy * smooth(0, 0.55, t); cada(b, yaw, 0); }; let bateu = 0; const [f0, ...resto] = falas; const f = m.falas([f0]); await m.espera(() => { if (t > 0.66 && !bateu) { bateu = 1; som(m, 'pano', 0.12); } return t >= T; }); e.aposPose = ant || null; if (e._b) maoLivre(e._b, 'D'); G.apos = null; await f; await m.falas(resto); let z = 0; const w1 = e.yaw; await m.espera(dt => { z += dt || 0; e.yaw = w1 - dy * smooth(0, 0.5, z); return z >= 0.5; }); e.yaw = w0; e.gesto?.(POSE.mesa, 1e9);
  });
}

// ---------- Fica com o quarto ----------
// O quarto deixa de estar em obras e passa a ser de quem o arranjou, tal como ficou
async function ficaCom(m) {
  const C = casas(m), c = C.c.banda, E = m.n.m.missoes.esc, mora = C.morada, outra = C.proprias.length > 0, s = C.sala('banda'); m.Q?.fecha(); m.Q = null; m.p.aposPose = null; delete c.obra; if (s?.montada && m.n.dentro !== s) s.desmonta(); c.niv.cama = max(1, c.niv.cama || 0); c.jeito = 1; E.quintal = cena(m).q.nome; E.porta = qual(m); m.d.pronto = 1;
  if (!C.tem('banda')) { await C.assina('banda', 'renda', m.d.renda || c.renda, true); if (outra && mora) C.morada = mora; }
}

export async function osVizinhos(m) {
  const K = cena(m), { q, L, S } = K, { g, n, p } = m, Y = g.sky, i = qual(m), [pn, pk] = [0, 1, 2].filter(k => k !== i), pt = (x, z) => { const a = q.em(x, z); return { x: a.x, y: q.y, z: a.z }; }, no = (x, y, z) => q.v(MESA[0] + x, y, MESA[1] + z), dir = (x, z, o = V()) => o.set(cos(q.yaw) * x + sin(q.yaw) * z, 0, -sin(q.yaw) * x + cos(q.yaw) * z);
  if (Y.hour < 16.5 || Y.hour > 18.1) { Y.so(17.2); Y.envT = 99; }
  // Já lá estão todos sentados, à espera do quarto
  const B = [null, gente(m, q, 'mama3', ...BANCO[1], -PI / 2, { nome: NTU }), gente(m, q, 'avo2', ...BANCO[2], 0, { nome: MAK }), adao(m, q)], senta = (e, k) => { const a = pt(...BANCO[k]); e.ia = null; e.face = false; e.st = 'idle'; e.wt = 1e9; e.sp = 0; e.pos.set(a.x, q.y, a.z); e.yaw = atan2(-LADO[k][0], -LADO[k][1]) + q.yaw; e.gesto?.(POSE.mesa, 1e9); e.senta = max(0.01, 0.83 * (e.escala || 1) - 0.44); };
  for (const k of [1, 2, 3]) senta(B[k], k); m.noFim(() => { for (const e of B) if (e && !e.gone) { e.senta = 0; e.gesto?.(0, 0); e.aposPose = null; } }); const calma = sossego(m, pt(...MESA), 5), tab = m.coisa(TABULEIRO, 0, 0, 0, { yaw: q.yaw }); tab.position.copy(no(0, 0.742, 0)); const o0 = q.v(0, 0, 0), fio = m.coisa(GAMBIARRA, o0.x, o0.y, o0.z, { yaw: q.yaw }), lus = m.coisa(LAMPADAS, o0.x, o0.y, o0.z, { yaw: q.yaw }), lm = no(0.1, 2.0, 0.15); lus.material = g.M.neon; lus.castShadow = fio.castShadow = false; let aceso = true; m.noFim(() => { aceso = false; }); m.junto(m.espera(() => { if (aceso && !n.dentro) { const w = Y.night || 0, k = (1.35 - 0.55 * w) / (0.1 + 0.9 * w); g.fx.lume(lm.x, lm.y, lm.z, 7.5, [1.25 * k, 1.0 * k, 0.7 * k]); } return !aceso; }));
  // Sair pela porta
  const s = n.dentro; if (s) { if (!m.chamou) m.junto(m.fala('Voz do quintal', 'Vizinhança! O dominó está na mesa!')); s.fechada = false; m.obj('Sai para o quintal, que os vizinhos chamaram'); const S0 = s.mundo(s.saidaP[0], 0, s.saidaP[1] + 0.2); await m.espera(() => { if (!n.dentro) return true; m.marcaEm({ x: S0.x, y: S0.y, z: S0.z }, 0.7); return false; }); m.semMarca(); m.obj(''); await m.espera(() => !g.cut); } await ficaCom(m);
  // Apresentações
  L.ve([0.1, 1.7, 3.3], [-1.6, 0.96, 1.15], 44, { ate: [-0.25, 1.64, 3.3], seg: 7, dura: 0.01 }); p.preso = true; await m.falas([[ADA, 'Saiu da toca! Vizinhos, é esta a gente nova.'], [TU, 'Boa tarde, vizinhança.']]); p.preso = false; L.solta();
  const perto = (a, f) => async () => { const o = B[a], [x, z] = BANCO[a]; L.ve([x + f.c[0] * 1.12, 1.56, z + f.c[1] * 1.12], [x + f.o[0], 1.16, z + f.o[1]], 45, { dura: 0.7 }); await aperta(m, o, pt(x + f.p[0], z + f.p[1]), f.f); L.solta(); };
  await todos(m, [
    { a: B[1], t: 'Cumprimentar a vizinha', r: 2.2, alt: 1.35, f: perto(1, { p: [0.68, -0.16], c: [0.75, 1.5], o: [0.3, -0.1], f: [[NTU, `Ntumba, d${NOME_PORTA[pn]}. Coso, corto e ouço tudo.`], [TU, 'Então vou ressonar baixinho.']] }) },
    { a: B[2], t: 'Cumprimentar o vizinho', r: 2.2, alt: 1.35, f: perto(2, { p: [0.66, -0.22], c: [1.55, 1.0], o: [0.3, -0.1], f: [[MAK, `Makiesse, d${NOME_PORTA[pk]}. Trinta anos de comboio.`], [TU, 'E chegava a horas, kota?'], [MAK, 'Ao dominó, sempre.']] }) },
  ], k => (k ? 'Falta cumprimentar uma pessoa' : 'Cumprimenta os dois vizinhos'));
  // À mesa
  const b = pt(...BANCO[0]); await m.usa(b, 'Sentar à mesa', 0, { r: 1.5, alt: 1, txt: 'Senta-te no banco verde' }); m.obj(''); const [lx] = q.local(p.pos.x, p.pos.z), ld = lx > MESA[0] ? 1 : -1, pp = pt(MESA[0] + ld * 0.46, BANCO[0][1] + 0.01), fit = [0, 1, 2, 3].map(() => new Fita()), olho = [V(), V(), V(), V()], J = [null, null, null, null], centro = no(0, TAMPO + 0.02, 0); let quem = -1, mira = null;
  const olha = k => (quem >= 0 && quem !== k ? olho[quem] : mira || centro), cabeca = (b2, k) => b2.bones[4].getWorldPosition(olho[k]);
  for (const k of [1, 2, 3]) B[k].aposPose = (b2, dt) => { cabeca(b2, k); fit[k].passo(b2, dt, olha(k), quem === k); J[k]?.passo(b2, dt); };
  L.ve([0.25, 1.74, 3.15], [-1.68, 0.9, 1.33], 42, { ate: [0.05, 1.72, 3.2], seg: 7 }); await S.senta({ x: b.x, z: b.z, y: q.y, h: 0.44, yaw: q.yaw + PI, px: pp.x, pz: pp.z }, (b2, dt) => { cabeca(b2, 0); fit[0].passo(b2, dt, olha(0), 0); J[0]?.passo(b2, dt); });
  const fala = async X => { for (const [k, t] of X) { quem = k; await m.fala([TU, NTU, MAK, ADA][k], t); } quem = -1; }, acaba = async k => { let t = 0; await m.espera(dt => { t += dt || 0; const e = B[k]; if (e && t > 0.3 && (!e._b || !e.visto) && e._b) J[k]?.passo(e._b, dt || 0); return !J[k] || J[k].feito || t > 6; }); const j = J[k]; J[k] = null; if (j && !j.feito) { j.o.position.copy(j.a); j.o.quaternion.copy(j.Q); } };
  await fala([[3, 'Tu e o Makiesse contra nós os dois.'], [3, 'Quem chega joga primeiro. É a regra da casa.']]);

  // As pedras na mesa, viradas para quem as tem. As de quem joga ficam mais deitadas, para se lerem
  const eixo = (X, N, o) => o.setFromRotationMatrix(M4.makeBasis(X, N, A.crossVectors(X, N))), mesa = reparte(), M = mesa.map((L0, k) => L0.map(x => ({ p: x, o: m.coisa(PEDRA(x), 0, -50, 0) }))), C = new Cadeia(), cad = []; for (const L0 of M) for (const x of L0) x.o.castShadow = false;
  const arruma = k => { const [dx, dz] = LADO[k], t = k ? 0.22 : 0.95, N = dir(dx, dz).multiplyScalar(cos(t)).addScaledVector(CIMA, sin(t)), X = dir(dz, -dx), c = (M[k].length - 1) / 2; M[k].forEach((x, j) => { const u = (j - c) * (COMP + 0.012); x.o.position.copy(no(dx * 0.315 + dz * u, TAMPO + LARG / 2 * cos(t) + 0.001, dz * 0.315 - dx * u)); eixo(X, N, x.o.quaternion); x.y0 = x.o.position.y; }); };
  for (const k of [0, 1, 2, 3]) { arruma(k); for (let j = 0; j < 3; j++) som(m, 'o_tique', 0.12); await m.dorme(0.16); }
  const plano = () => L.ve([-1.56, 1.98, 2.06], [-1.7, 0.76, 1.37], 40, { dura: 0.8 }), largo = () => L.ve([0.12, 1.74, 3.2], [-1.66, 0.92, 1.28], 42, { ate: [-0.04, 1.72, 3.22], seg: 8, dura: 0.8 }); plano(); let rumo = 0.0105;
  let foi = true; m.noFim(() => { foi = false; }); m.junto(m.espera(dt => { if (!foi) return true; if (Y.hour < 18.3) { Y.hour = min(18.3, Y.hour + (dt || 0) * rumo); Y.envT += (dt || 0) * (rumo > 0.02 ? 9 : 2); } return false; }));
  const bate = (x, dupla) => { g.audio.golpe?.('chapa', dupla ? 0.16 : 0.1, x.o.position.x, x.o.position.y, x.o.position.z); g.audio.burst?.(0.06, 1700, 380, dupla ? 0.26 : 0.18, 'bandpass', 0.8); p.cam.shake = dupla ? 0.05 : 0.025; };
  // Uma jogada: a conta do jogo é a de sempre (js/gente/domino.js); aqui põe-se a pedra no sítio
  const joga = async (k, op) => { const x = M[k][op.i], mao0 = M[k].map(y => y.p), [a, c] = x.p, dupla = a === c, prim = !cad.length; encaixa(mao0, cad, op); M[k].splice(op.i, 1); const r = C.poe(op.lado, dupla), fora = prim ? c : op.lado < 0 ? cad[0][0] : cad[cad.length - 1][1], s1 = fora === c ? 1 : -1, X = dupla ? dir(-r.dz, r.dx) : dir(r.dx * s1, r.dz * s1), Q = eixo(X, CIMA, new THREE.Quaternion()); mira = x.o.position; J[k] = new Joga(x.o, no(r.x, TAMPO + 0.0005, r.z), Q, pt(...BANCO[k]), () => bate(x, dupla), !k); await acaba(k); mira = null; };
  const conversa = { 1: [[1, 'Makiesse, no comboio também eras assim lento?'], [2, 'Devagar chega-se. Depressa descarrila-se.']], 2: [[3, 'Sábado é dia de renda. Estou só a lembrar.'], [1, 'E domingo é dia de calulu. Isso é que interessa.']] }; let vez = 0, pas = 0, volta = 0, ganhou = -1;
  for (let c = 0; c < 20; c++, vez = (vez + 1) % 4) {
    if (!vez && c) { volta++; if (conversa[volta]) { const X = conversa[volta]; delete conversa[volta]; largo(); await fala(X); plano(); } } const ops = jogadas(M[vez].map(x => x.p), cad);
    if (!ops.length) { pas++; if (vez) { diz(m, B[vez], 'Passo!', 1.4); som(m, 'o_tique', 0.3, B[vez].pos); await m.dorme(1.1); } else await fala([[0, 'Não tenho. Passo.']]); if (pas > 3) break; continue; } pas = 0;
    if (!vez) {
      let j = 0; const ergue = () => { for (const [u, x] of M[0].entries()) x.o.position.y = x.y0 + (ops[j].i === u ? 0.022 : 0); }, nome = o => `Jogar ${M[0][o.i].p.join('-')}${cad.length && ops.filter(z => z.i === o.i).length > 1 ? (o.lado < 0 ? ' à esquerda' : ' à direita') : ''}`; ergue(); m.obj(c ? 'Joga uma pedra que sirva numa das pontas' : 'Abre o jogo com a pedra que quiseres'); await m.espera(() => { if (ops.length > 1 && n.accao('dom:outra', 'Outra pedra', { tecla: 'T', sempre: true, d: -2 })) { j = (j + 1) % ops.length; som(m, 'o_tique', 0.2); ergue(); } return n.accao('dom:joga', nome(ops[j]), { tecla: 'E', sempre: true, d: -3 }); }); m.obj(''); await joga(0, ops[j]);
    } else { await m.dorme(0.35 + Math.random() * 0.5); await joga(vez, pensa(M[vez].map(x => x.p), ops, cad)); }
    if (!M[vez].length) { ganhou = vez; break; }
  }
  const soma = k => M[k].reduce((a, x) => a + x.p[0] + x.p[1], 0), fechou = ganhou < 0; if (fechou) { ganhou = [0, 1, 2, 3].sort((a, c) => soma(a) - soma(c))[0]; await fala([[3, 'Fechou! Contam-se as pintas.']]); } const nosso = ganhou % 2 === 0; m.n.m.missoes.esc.domino = nosso ? 'ganho' : 'perdido'; largo();
  await fala(nosso ? [[2, ganhou || fechou ? 'Batemos! Este quarto já dá sorte.' : 'Bateu! Chegou hoje e já manda na mesa!'], [1, 'Sorte de quem chega. Amanhã falamos.']] : [[1, 'Batemos! Quem perde enche o tambor.'], [2, 'Calma, parceria. O jogo é comprido.']]);
  quem = 1; const r = await m.escolha('plano', B[1], NTU, ['E agora que tens porta, qual é o plano?'], [{ t: 'Trabalho e sossego.', v: 'sossego' }, { t: 'Uma família, um dia.', v: 'familia' }]); quem = -1;
  await fala([...(r === 'familia' ? [[1, 'Da roupa do casamento trato eu!']] : [[2, 'Sossego, aqui? Só depois das dez.']]), [3, 'Amanhã às sete há trabalho na obra.'], [0, 'Às sete lá estarei.']]);
  // De volta à porta, já com a luz acesa na janela
  const jan = m.coisa(k => k.box(-0.28, 0, 0, 0.28, 0.62, 0.006, col('#ffc873').map(v => v * 1.5), null, true), 0, 0, 0, { yaw: q.yaw }); jan.material = g.M.neon; jan.castShadow = false; jan.position.copy(q.v(PORTAS[i] + 0.98, 1.13, FRENTE + 0.051)); rumo = 0.05; await S.levanta(); L.solta(); const px = PORTAS[i], pe = pt(px - 0.28, FRENTE + 0.85); await m.vai(pe, { txt: 'Volta para a tua porta', r: 0.9 }); m.obj(''); m.junto(m.fala(ADA, 'E apaga a luz, que o contador é meu!'));
  lm.copy(q.v(px + (i < 2 ? 0.7 : -0.9), 2.15, FRENTE + 1.9)); L.ve([px + (i < 2 ? 2.3 : -2.5), 1.45, 2.9], [px + 0.25, 1.15, FRENTE], 44, { ate: [px + (i < 2 ? 2.0 : -2.2), 1.5, 2.5], seg: 8, cine: true, dura: 1.1 }); let t = 0; await faz(m, pe, atan2(MESA[0] - px, MESA[1] - FRENTE - 0.95) + q.yaw, () => ({ get feito() { return t > 3.1; }, passo(b2, dt) { t += dt; const w = smooth(0.2, 0.7, t) * (1 - smooth(2.3, 2.9, t)), y = b2.root.rotation.y; F.set(sin(y), 0, cos(y)); L1.set(cos(y), 0, -sin(y)); A.copy(p.pos).addScaledVector(F, 0.22).addScaledVector(L1, -0.36 + sin(t * 8.5) * 0.09 * w); A.y = p.pos.y + 1.62; mao(b2, 'D', A, w, P.copy(F), D.copy(CIMA).addScaledVector(L1, -sin(t * 8.5) * 0.3 * w), 0.95, true); } })); await m.falas([[TU, 'Uma porta, uma cama, três vizinhos. Já é muito.']]); foi = false; calma(); L.solta();
}
