// «Alguém especial», à beira-mar: abre-se a porta do carro a quem vai connosco, atravessa-se a cidade até à Ilha, puxa-se a cadeira, pede-se, brinda-se,
// come-se, e no fim vem a conta. A mesa está na areia ao lado do bar, e o sol vai descendo no mar enquanto se conversa.
import * as THREE from 'three';
import { Boca, Muda, V, guiado, levantaPessoa, pede, sentaPessoa, vaiPara } from '../cap1/cenas.js';
import { passeia } from '../missoes/luz_ajuda.js';
import { POSE } from '../gente/poses.js';
import { mao, maoLivre } from '../gente/maos.js';
import { PRATOS } from '../noite/pratos.js';
import { cadeira, gambiarra, mesa as MOVEL } from '../gente/moveis.js';
import { diz } from '../trilhos/comum.js';
import { GB, col, shade } from '../geo.js';
import { fmtKz, smooth } from '../util.js';
import { cena, som } from './m1_comum.js';
import { TU, viagem } from './m2_comum.js';
import { NOTA } from './m2_mercado.js';
import { BANDEJA, Brinda, CONTA, COPO, DaMao, Porta, PuxaCadeira } from './m3_pecas.js';
import { G as PAR, aprende, dela, ela, falas, menor, nome, pergunta, poePar, tom, tx } from './m3_gente.js';
import { kota } from './m3_quintal.js';
const { sin, cos, atan2, PI, min, max, round, hypot } = Math, NORTE = PI, SUL = 0, LESTE = PI / 2, OESTE = -PI / 2, GAR = 'Mano Tchico', T1 = V();
const chao = (v, x, z) => { const a = v.world(T1.set(x, 0, z), T1); return { x: a.x, z: a.z }; }, rumo = v => atan2(v.fwd.x, v.fwd.z), noV = (v, x, y, z) => o => o.copy(v.world(T1.set(x, y, z), T1)), meia = v => v.S.W / 2;

// ---------- A porta do carro ----------
// Abre-se a porta do lado a alguém, com a mão no puxador, a recuar para ela poder passar; e fecha-se do mesmo modo
const PERTO = [0.56, -0.66], LONGE = [0.92, -0.42];
export async function daPorta(m, v, fecha) {
  const W = meia(v), a = chao(v, -W - (fecha ? LONGE : PERTO)[0], (fecha ? LONGE : PERTO)[1]), w = rumo(v) + PI / 2, o = new Porta(v, { s: -1, fecha }); await guiado(m, async G => {
    await vaiPara(m, G, a, w, 1.5); const P = V(); G.apos = (b, dt) => { o.passo(b, dt); const k = smooth(0.5, o.seg - 0.3, o.t), u = fecha ? 1 - k : k; v.world(P.set(-W - (PERTO[0] + (LONGE[0] - PERTO[0]) * u), 0, PERTO[1] + (LONGE[1] - PERTO[1]) * u), P); G.cola(P.x, P.z, w, 0); }; await m.espera(() => o.feito);
  });
}
// Quem vai connosco entra no carro à vista. Devolve o lugar (companhia.js)
export async function elaEntra(m, v, e) {
  const C = m.g.companhia, K = cena(m), W = meia(v), b = chao(v, -W - 1.05, -1.6), s = chao(v, -W - 2.0, -0.15); /* quem entra espera em frente à porta; quem abriu recua para trás e deixa o caminho livre */ e.face = false; const ja = passeia(m, e, [[s.x, s.z]], 1.5, rumo(v) + PI / 2); await daPorta(m, v, false); let k = null, ok = false, mal = false; await guiado(m, async G => {
    await vaiPara(m, G, b, rumo(v) - 0.25, 1.5); await ja; k = C.vem(e, v, q => { ok = !!q; mal = !q; }, { fica: true, max: 30, longe: 60 }); if (k) { let t = 0; await m.espera(dt => { t += dt || 0; if (k.st === 'entra') k.porta = null; const p = v.asp?.pecas?.get('pfd'); if (p && p.modo === 'abre' && !ok) p.t = max(p.t, 2); return ok || mal || t > 34; }); }
  }); if (ok) { K.par = null; K.lugar = k; await m.dorme(0.3); const p = v.asp?.pecas?.get('pfd'); if (p) p.t = 90; await daPorta(m, v, true); } else { /* não chegou à porta: entra sem se ver */ if (!e.gone) { m.some(e); K.par = null; } } return k;
}
// E desce: abre-se a porta, dá-se a mão, e é outra vez uma pessoa na rua
export async function elaDesce(m, v) {
  const C = m.g.companhia, K = cena(m), k = K.lugar; await m.usa(chao(v, -meia(v) - 0.6, -0.5), 'Abrir a porta', 0, { r: 1.3, txt: `Abre a porta ${ela(m, 'à', 'ao')} ${nome(m)}` }); m.obj(''); await daPorta(m, v, false); let e = null; const W = meia(v), b = chao(v, -W - 1.5, 0.95), yaw = rumo(v) + PI * 0.75;
  await guiado(m, async G => { await vaiPara(m, G, b, yaw, 1.5); if (k && C.L.includes(k)) { const d = menor(m) ? null : new DaMao(2.4); if (d) G.apos = (bo, dt) => d.passo(bo, dt); e = C.desce(k, { fim: q => { q.pronta = true; const p = v.asp?.pecas?.get('pfd'); if (p) p.t = 90; } }); let t = 0; await m.espera(dt => (t += dt || 0) > 5 || e?.pronta); } });
  if (!e || e.gone) { K.lugar = null; const a = chao(v, -W - 0.7, 0); e = poePar(m, null, a.x, a.z, rumo(v) - PI / 2); } K.par = e; K.lugar = null; veste(m, e); await daPorta(m, v, true); return e;
}
// Quem volta do carro é outra vez da missão: ninguém a leva, e some quando a missão acabar
export function veste(m, e) { const g = PAR(m); e.nomeM = g.nome; e.keep = e.intocavel = e.friend = true; e.st = 'idle'; e.wt = 1e9; e.ia = null; if (!m.M.temp.some(t => t.ped === e)) m.M.temp.push({ ped: e }); }

// ---------- O sítio, na areia ----------
// Centro da mesa. Quem joga senta-se do lado sul, a olhar para norte; a outra pessoa em frente; o mar fica a poente
export const ILHA = { x: -676, z: 37 }, X0 = 0, TAMPO = 0.74, AF = 0.66, CADH = 0.435;
const CAD_A = { x: X0, z: AF, yaw: NORTE }, CAD_B = { x: X0, z: -AF, yaw: SUL };
const MX = 0.5; const TOALHA = g => { const c = col('#f3ead4'); g.box(-MX, 0.727, -0.43, MX, TAMPO, 0.43, c, null, true); for (const s of [-1, 1]) { g.box(-MX, 0.56, s * 0.43 - 0.004, MX, 0.735, s * 0.43 + 0.004, shade('#f3ead4', 0.9), null, true); g.box(s * MX - 0.004, 0.56, -0.43, s * MX + 0.004, 0.735, 0.43, shade('#f3ead4', 0.86), null, true); } for (const z of [-0.3, 0.3]) g.box(-MX, TAMPO, z - 0.02, MX, TAMPO + 0.0012, z + 0.02, col('#c8452f')); };
const PAUS = [[-2.5, -2.3], [2.3, -2.3], [2.3, 2.5], [-2.5, 2.5]];
export const yM = m => m.chao(ILHA.x, ILHA.z), P3 = (m, x, y, z) => V(ILHA.x + x, yM(m) + y, ILHA.z + z), pl = (m, x, y, z) => { const Y = yM(m); return o => o.set(ILHA.x + x, Y + y, ILHA.z + z); };
// Mesa, toalha, duas cadeiras, e quatro paus com uma gambiarra à volta
export function poeMesa(m) {
  const K = cena(m); if (K.mesaI) return K.mesaI; const y = yM(m), at = (f, x, z, yaw) => m.coisa(f, ILHA.x + x, m.chao(ILHA.x + x, ILHA.z + z), ILHA.z + z, { yaw }), I = K.mesaI = {}; I.mesa = m.coisa(g => { MOVEL(g, 0, 0, 0.98, 0.84, 0.727, '#8a5a30'); TOALHA(g); }, ILHA.x, y, ILHA.z); I.a = at(g => cadeira(g, 0, 0, 0, '#2f7f86'), CAD_A.x, CAD_A.z, CAD_A.yaw); I.b = at(g => cadeira(g, 0, 0, 0, '#2f7f86'), CAD_B.x, CAD_B.z + 0.2, CAD_B.yaw);
  const g = new GB(), l = new GB(), Y = PAUS.map(([x, z]) => m.chao(ILHA.x + x, ILHA.z + z) - y); for (const [i, [x, z]] of PAUS.entries()) g.tube([[x, Y[i] - 0.3, z], [x + (i % 2 ? 0.05 : -0.04), Y[i] + 2.5, z]], 0.035, 7, col('#6b4a2c')); gambiarra(g, l, [0, 1, 2, 3, 0].map(i => [PAUS[i][0], Y[i] + 2.45, PAUS[i][1]])); g.lathe(0.34, 0, [[0.001, TAMPO], [0.026, TAMPO], [0.03, TAMPO + 0.008], [0.03, TAMPO + 0.05], [0.023, TAMPO + 0.062]], 14, col('#b3261a')); g.lathe(0.34, 0, [[0.025, TAMPO + 0.06], [0.027, TAMPO + 0.064], [0.027, TAMPO + 0.078], [0.001, TAMPO + 0.08]], 14, col('#d9a522'));
  const M = new THREE.Mesh(g.build(), m.g.M.prop), B = new THREE.Mesh(l.build(), m.g.M.neon); for (const o of [M, B]) { o.position.set(ILHA.x, y, ILHA.z); m.g.scene.add(o); m.malhas.push(o); } M.castShadow = true; I.luz = B; const c = P3(m, 0, 2.1, 0); m.junto(m.espera(() => { const h = m.g.sky.hour; I.acesa = h > 17.9 || h < 5; B.visible = I.acesa; if (I.acesa && hypot(m.p.pos.x - c.x, m.p.pos.z - c.z) < 60) m.g.fx.lume(c.x, c.y, c.z, 7.5, [1.2, 0.84, 0.5]); return false; })); return I;
}
// O céu anda devagar até à hora h, só para a frente
export function ceu(m, h, seg) { const Y = m.g.sky, h0 = Y.hour; if (h0 >= h || h - h0 > 6) return; Y.so(); let t = 0; m.junto(m.espera(dt => { t += dt || 0; const a = h0 + (h - h0) * min(1, t / seg); if (Y.hour < a) Y.hour = a; Y.envT += (dt || 0) * 0.6; return t >= seg; })); }
// Onde se deixa o carro: à beira da estrada da Ilha, em frente ao bar
// (estrada() dá sempre o mesmo lado: o do bar é o outro, com o carro virado a sul e a porta de quem vai ao lado para o passeio)
export const LUGAR = m => cena(m).vagaI ||= (() => { const s = m.estrada(-646, 49); if (s.x < -640) return s; const k = (s.x + 640) * 1.114, p = s.passeio.x + 640; m.g.traffic.estac?.reserva?.(-640 - k, 49, true); m.noFim(() => m.g.traffic.estac?.reserva?.(-640 - k, 49, false)); return { x: -640 - k, z: 49, yaw: s.yaw + PI, passeio: { x: -640 - p, z: 49 }, y: m.chao(-640 - k, 49) }; })();

// ---------- 4. A caminho ----------
async function aCaminho(m) {
  const K = cena(m), { L } = K, v = kota(m), g = PAR(m), W = meia(v), casa = tom(m) === 'casa'; v.cenario = true; v.lock = null; await m.horario(15.5, 17.4, ['Mais tarde', 'A camisa já foi entregue']); ceu(m, 17, 60); if (m.dist(v) > 40) await m.corta(null, () => { const a = chao(v, -W - 1.6, 2); m.poeJogador(a.x, a.z, rumo(v) + PI); });
  // Chega a pé pelo passeio, com outra roupa não: com a mesma, e a cheirar a sabão
  const r = chao(v, -W - 1.45, -12.5), r1 = m.livre(r, 0.5, 4) || r, e = poePar(m, null, r1.x, r1.z, rumo(v)); e.face = false; L.ve(noV(v, -W - 2.6, 1.65, 3.2), noV(v, -W - 1.1, 1.15, -1.6), 44, { livre: true }); await guiado(m, async G => { m.junto(vaiPara(m, G, chao(v, -W - 1.3, 0.9), rumo(v) + NORTE, 1.5)); const a = chao(v, -W - 1.35, -5.5), b = chao(v, -W - 1.35, -1.0); await passeia(m, e, [[a.x, a.z], [b.x, b.z]], 1.55, rumo(v)); });
  await falas(m, casa ? [['dela', 'Este é o carro do Kota? Não o conhecia dessa cor.'], [TU, 'Ninguém conhecia. Nem ele.']] : [['dela', 'Lavaste-o por minha causa?'], [TU, 'Por causa dele. Mas o efeito é o mesmo.']]);
  L.segue(noV(v, -W - 3.1, 1.9, 2.9), 48); await m.usa(chao(v, -W - 0.6, -0.55), 'Abrir a porta', 0, { r: 1.35, txt: `Abre a porta ${ela(m, 'à', 'ao')} ${nome(m)}` }); m.obj(''); await elaEntra(m, v, e); L.solta(); v.cenario = false; poeMesa(m);
  const V1 = g.vida[1]?.[0], V2 = g.vida[2]?.[0]; await viagem(m, v, LUGAR(m), { txt: 'Conduz até à Ilha, ao pé do Bar Mô Kamba', entra: 'Entra no carro, do lado do volante', aviso: 'Volta para o carro', r: 7, corte: ['A Ilha', 'Cinco da tarde, e o mar à espera'], falas: [['dela', casa ? 'Lembras-te da nossa primeira saída?' : 'Abrirem-me a porta… já me sinto um ministro.'], ...(V1 ? [['dela', V1]] : []), [TU, 'E depois?'], ...(V2 ? [['dela', V2]] : []), ['dela', 'Cheira a mar. Estamos perto!']].map(([q, t]) => [q === 'dela' ? nome(m) : q, tx(m, t)]) });
  aprende(m, 1); aprende(m, 2); ceu(m, 17.45, 25); v.ctl.hand = 1; m.d.chegou = 1;
}
// Quem recomeça já na Ilha encontra o carro arrumado e a pessoa ao pé
async function naIlha(m) { const K = cena(m), d = LUGAR(m); poeMesa(m); if (!K.kota || K.kota.removed) await m.corta(null, () => { const v = kota(m, d); v.lock = null; if (m.p.car) m.p.exit(); const a = chao(v, -meia(v) - 1.5, 1); m.poeJogador(a.x, a.z, rumo(v) - PI / 2); if (!K.par || K.par.gone) { const b = chao(v, -meia(v) - 1.5, 0); poePar(m, null, b.x, b.z, rumo(v) - PI / 2); } }); return K.kota; }

// ---------- 5. Uma mesa para dois ----------
export const garcom = m => { const K = cena(m); if (K.gar && !K.gar.gone) return K.gar; const b = m.g.city.bares?.[0], x = b ? b.x - 8.6 : -669.5, z = ILHA.z + 1.2; const e = K.gar = m.pessoa('func1', x, z, OESTE, { nome: GAR }); e.face = false; return e; };
async function aMesa(m) {
  const K = cena(m), { L } = K, v = await naIlha(m), I = poeMesa(m), gar = garcom(m); await m.horario(17, 18.3, ['A Ilha', 'Cinco da tarde']); ceu(m, 17.7, 120); if (m.p.car) await m.sai('Sai do carro'); v.ctl.hand = 1; let e = K.lugar ? await elaDesce(m, v) : K.par; if (!e || e.gone) { const a = chao(v, -meia(v) - 1.4, 0); e = poePar(m, null, a.x, a.z, OESTE); } v.cenario = true;
  // A pé, lado a lado, até à mesa
  e.face = false; m.companheiro(e, true); { const a = P3(m, 1.9, 0, 0.9); await m.vai(a.x, a.z, { txt: `Vai com ${ela(m, 'a', 'o')} ${nome(m)} até à mesa na areia`, r: 1.9, pe: true }); } m.companheiro(e, false); L.ve(pl(m, 4.4, 1.9, 3.0), pl(m, 0.6, 1.0, -0.2), 46, { livre: true });
  await guiado(m, async G => { const a = P3(m, 1.55, 0, 1.35), b = P3(m, 1.35, 0, -1.35); m.junto(passeia(m, e, [[ILHA.x + 1.9, ILHA.z - 0.5], [b.x, b.z]], 1.5, OESTE)); const c = P3(m, 2.9, 0, 0.1); m.junto(passeia(m, gar, [[c.x, c.z]], 1.3, OESTE)); await vaiPara(m, G, a, atan2(1.35, -1.25), 1.6); await falas(m, [[GAR, 'Boa tarde! Mesa para dois, com vista para o mar todo.'], [GAR, 'A cadeira coxa já foi para casa. Estas aguentam.']]); });
  // Puxa-se a cadeira a quem vem connosco
  L.segue(pl(m, 3.9, 1.95, -2.4), 48); const at = P3(m, CAD_B.x, 0, CAD_B.z - 0.55); await m.usa(at, 'Puxar a cadeira', 0, { r: 1.35, txt: `Puxa a cadeira ${ela(m, 'à', 'ao')} ${nome(m)}` }); m.obj(''); const p0 = I.b.position.clone(), p1 = P3(m, CAD_B.x, 0, CAD_B.z); p1.y = p0.y;
  await guiado(m, async G => { const a = P3(m, CAD_B.x, 0, CAD_B.z - 0.3); await vaiPara(m, G, a, SUL, 1.4); const o = new PuxaCadeira(m, I.b, p1, { seg: 1.9 }); G.apos = (b, dt) => { o.passo(b, dt); G.cola(I.b.position.x, I.b.position.z - 0.52, SUL, 0); }; som(m, 'o_pano', 0.15); await m.espera(() => o.feito); G.apos = null; const r = P3(m, -1.1, 0, 0.35); await vaiPara(m, G, P3(m, -1.15, 0, -0.9), SUL, 1.5); await vaiPara(m, G, r, atan2(1.1, -1.0), 1.4); });
  L.ve(pl(m, 2.7, 1.5, 0.9), pl(m, -0.2, 1.05, -0.5), 42, { livre: true }); { const a = P3(m, 0.72, 0, CAD_B.z + 0.12), s = P3(m, CAD_B.x, 0, CAD_B.z); await passeia(m, e, [[a.x, a.z]], 1.2, SUL); await sentaPessoa(m, e, { x: s.x, z: s.z }, SUL, CADH, 1.1, POSE.senta); } await dela(m, tom(m) === 'casa' ? 'Hoje estás com modos de domingo.' : menor(m) ? 'Que sítio! Devia vir mais vezes.' : 'Cadeira e tudo? Assim habituo-me.');
  // E senta-se quem joga
  L.segue(pl(m, 3.6, 1.95, 2.8), 48); m.junto(passeia(m, gar, [...VOLTA(), [ILHA.x - 1.12, ILHA.z]], 1.6, LESTE)); const pe = P3(m, 0.64, 0, CAD_A.z + 0.02); await m.usa(pe, 'Sentar', 0, { r: 1.35, txt: 'Senta-te à mesa' }); m.obj(''); await sentado(m);
  // O pedido
  vistas(m).dois(); { let w = 0; await m.espera(dt => (w += dt || 0) > 9 || Math.hypot(gar.pos.x - ILHA.x + 1.12, gar.pos.z - ILHA.z) < 0.2); } await pedeComida(m, gar);
}
// Sentar quem joga, com as mãos livres para o que vier: K.mao(b, dt) corre depois da pose
async function sentado(m) { const K = cena(m); if (K.sentada) return; const s = P3(m, CAD_A.x, 0, CAD_A.z), pe = P3(m, 0.64, 0, CAD_A.z + 0.02); K.sentada = await K.S.senta({ x: s.x, z: s.z, y: yM(m), h: CADH, yaw: NORTE, px: pe.x, pz: pe.z }, (b, dt) => K.mao?.(b, dt)); }
const vistas = m => { const { L } = cena(m), o = { livre: true }; return { dois: d => L.ve(pl(m, 3.0, 1.55, 0.55), pl(m, -0.3, 1.0, -0.02), 43, { ...o, ...d }), mar: d => L.ve(pl(m, 2.7, 1.35, 0.15), pl(m, -3.0, 0.98, 0.0), 44, { ...o, ...d }), dela: d => L.ve(pl(m, 0.74, 1.34, 1.05), pl(m, X0, 1.06, -0.7), 38, { ...o, ...d }), eu: d => L.ve(pl(m, 0.74, 1.34, -1.05), pl(m, X0, 1.06, 0.7), 38, { ...o, ...d }), tampo: d => L.ve(pl(m, 1.5, 1.75, 0.9), pl(m, -0.1, 0.78, 0.0), 40, { ...o, ...d }) }; };
const COMER = { calulu: 'Funge com calulu de peixe', muamba: 'Funge com muamba de galinha', pinchos: 'Três pinchos, com cebola' }, BEBER = { mucua: ['Sumo de múcua', '#d9b98c', 400], gasosa: ['Gasosa de laranja', '#f08a1c', 300], coco: ['Água de coco', '#dfe7df', 350] };
// O que vem em cima do prato, em relevo: visto de quem está sentado, um desenho chapado parece um prato vazio
const MONTE = (g, x, z, r, h, c) => g.sphere(x, 0.002, z, r, h, r, col(c), null, 14, 7), POCA = (g, x, z, r, c) => g.lathe(x, z, [[0.001, 0.003], [r, 0.003], [r * 0.96, 0.009], [0.001, 0.012]], 16, col(c)), NACO = (g, x, y, z, r, c) => g.sphere(x, y, z, r * 1.25, r * 0.8, r, col(c), null, 7, 5);
const COMIDA = {
  calulu(g) { MONTE(g, -0.045, 0, 0.046, 0.042, '#e2c98a'); POCA(g, 0.038, 0, 0.05, '#56602a'); for (const [x, z, c] of [[0.02, -0.02, '#e6d2b0'], [0.055, 0.012, '#dcc39a'], [0.03, 0.026, '#4c6a2a'], [0.06, -0.022, '#b5422a'], [0.008, 0.008, '#3e5a26']]) NACO(g, x, 0.014, z, 0.015, c); },
  muamba(g) { MONTE(g, -0.045, 0, 0.046, 0.042, '#cfc4b2'); POCA(g, 0.038, 0, 0.05, '#c05a18'); for (const [x, z, c] of [[0.022, -0.016, '#8f5526'], [0.056, 0.01, '#a4642c'], [0.03, 0.028, '#8f5526'], [0.06, -0.026, '#6f8f35'], [0.01, 0.012, '#6f8f35']]) NACO(g, x, 0.016, z, 0.018, c); },
  pinchos(g) { for (const [i, z] of [-0.032, 0, 0.032].entries()) { g.tube([[-0.085, 0.014, z], [0.1, 0.016, z]], 0.0022, 5, col('#c79a5c')); for (let k = 0; k < 5; k++) NACO(g, -0.064 + k * 0.026, 0.016, z + (k % 2 ? 0.002 : -0.002), k % 2 ? 0.011 : 0.014, k % 2 ? '#e9dcc6' : i % 2 ? '#6e3319' : '#7d3b1d'); } for (const [x, z] of [[0.07, 0.05], [0.05, -0.058], [-0.05, 0.058]]) NACO(g, x, 0.008, z, 0.013, '#c9a0b8'); },
};
// Diz-se «garfo» e o prato esvazia-se aos poucos: o que lá está encolhe no chão do prato, não em altura
function enche(m, G, id) { const g = new GB(); (COMIDA[id] || COMIDA.calulu)(g); const M = new THREE.Mesh(g.build(), m.g.M.prop), D = new THREE.Group(); M.rotation.x = PI / 2; M.castShadow = true; D.rotation.x = -PI / 2; D.position.y = 0.002; D.add(M); G.add(D); G.disco.visible = false; m.noFim(() => M.geometry.dispose()); return G.comida = D; }
const prato = id => PRATOS.find(p => p.id === id) || PRATOS.find(p => p.id === 'calulu');
async function pedeComida(m, gar) {
  const n = m.n; gar.gesto?.(POSE.conversa, 30); const c = await m.conversa(gar, GAR, ['O que é que vai ser?', 'O peixe chegou hoje. Ainda está de mau humor.'], Object.entries(COMER).map(([v, t]) => ({ t: `${t} · ${fmtKz(n.preco('comida', prato(v).preco))}`, v }))), b = await m.conversa(gar, GAR, ['E para beber?'], Object.entries(BEBER).map(([v, [t, , k]]) => ({ t: `${t} · ${fmtKz(n.preco('comida', k))}`, v })));
  m.d.come = COMER[c] ? c : 'calulu'; m.d.bebe = BEBER[b] ? b : 'mucua'; const L = Object.keys(COMER).filter(k => k !== m.d.come); m.d.come2 = L[Math.floor(Math.random() * L.length)]; m.d.conta = round((n.preco('comida', prato(m.d.come).preco) + n.preco('comida', prato(m.d.come2).preco) + 2 * n.preco('comida', BEBER[m.d.bebe][2])) / 50) * 50;
  await falas(m, [['dela', `Para mim, ${{ calulu: 'o calulu', muamba: 'a muamba', pinchos: 'os pinchos' }[m.d.come2]}. E o mesmo para beber.`], [GAR, 'Boa escolha. As duas.']]); gar.gesto?.(0, 0); m.d.pedido = 1;
}

// ---------- 6. O jantar ----------
const CP_A = [-0.25, 0.15], CP_B = [-0.25, -0.15], PR_A = [X0, 0.245], PR_B = [X0, -0.245];
// O caminho de quem serve: do bar, por trás de quem está sentado a norte, até ao lado do mar. Assim trabalha virado para nós e nunca nos tapa a mesa
const VOLTA = () => [[ILHA.x + 2.0, ILHA.z - 1.7], [ILHA.x - 1.5, ILHA.z - 1.65]], bal = (m, gar) => passeia(m, gar, [...VOLTA().reverse(), [ILHA.x + 6.2, ILHA.z - 0.6]], 1.9, LESTE);
// A bandeja anda na palma da mão esquerda, à altura do peito. Devolve { o, pousa }: pousa() larga-a
function naBandeja(m, gar) {
  const t = m.coisa(BANDEJA, gar.pos.x, gar.pos.y + 1.05, gar.pos.z), C = V(), F = V(), E = V(), P = V(), D = V(); let visto = 0, fim = false; const sitio = y => { F.set(sin(y), 0, cos(y)); E.set(cos(y), 0, -sin(y)); return C.copy(gar.pos).addScaledVector(F, 0.3).addScaledVector(E, 0.25).setY(gar.pos.y + 1.07); };
  const H = { o: t, outra: null, pousa: () => { fim = true; if (!gar.gone) gar.aposPose = null; m.tiraCoisa(t); } }; gar.aposPose = (b, dt) => { visto = m.g.time; H.outra?.passo(b, dt); const y = b.root.rotation.y; sitio(y); t.position.copy(C); t.rotation.set(0, y, 0); C.y -= 0.022; mao(b, 'E', C, 1, P.set(0, 1, 0), D.copy(F).addScaledVector(E, -0.5), 0.3, true); };
  m.junto(m.espera(() => { if (!fim && m.g.time - visto > 0.3 && !gar.gone) { t.position.copy(sitio(gar.yaw)); t.rotation.set(0, gar.yaw, 0); } return fim; })); return H;
}
// Um gesto da mão direita com a bandeja na esquerda. Longe da vista ninguém faz a pose: ao fim de um bocado conta-se como feito
async function comMao(m, gar, H, o) { H.outra = o; let w = 0; await m.espera(dt => o.feito || gar.gone || (w += dt || 0) > 4); H.outra = null; }
// Traz coisas do bar na bandeja e põe cada uma no seu lugar, do lado de quem a pediu. de: a que altura da mesa pára para a pousar
async function bandeja(m, gar, L0) {
  await cena(m).volta; const H = naBandeja(m, gar); for (const q of L0) { q.o.removeFromParent(); H.o.add(q.o); q.o.position.set(q.em[0], q.alto + 0.008, q.em[1]); q.o.rotation.set(0, 0, 0); q.o.visible = true; }
  await passeia(m, gar, [...VOLTA(), [ILHA.x - 0.92, ILHA.z + L0[0].de]], 1.6, LESTE); for (const q of L0) { await passeia(m, gar, [[ILHA.x - 0.8, ILHA.z + q.de]], 0.9, LESTE); m.g.scene.attach(q.o); const a = P3(m, q.para[0], TAMPO + q.alto + 0.002, q.para[1]); await comMao(m, gar, H, new Muda(q.o, a, { seg: 1.5, alto: 0.1, topo: q.topo, dobra: 0.48, aoLargar: () => som(m, 'o_tique', 0.25) })); q.o.position.copy(a); q.o.rotation.set(0, 0, 0); } return H;
}
const sai = (m, gar, H) => { cena(m).volta = (async () => { await passeia(m, gar, [[ILHA.x - 1.12, ILHA.z]], 1.3, LESTE); await bal(m, gar); H?.pousa(); })(); m.junto(cena(m).volta); };
async function oJantar(m) {
  const K = cena(m), { L } = K; await naIlha(m); const n = m.n, I = poeMesa(m), g = PAR(m), casa = tom(m) === 'casa', gar = garcom(m), cam = vistas(m), M = n.m.noite.mesa; if (!K.sentada) { await m.corta(null, async () => { I.b.position.z = P3(m, 0, 0, CAD_B.z).z; const s = P3(m, CAD_B.x, 0, CAD_B.z + 0.3), e = K.par && !K.par.gone ? K.par : poePar(m, null, s.x, s.z, SUL); e.pos.set(s.x, yM(m), s.z); const a = P3(m, 0.64, 0, CAD_A.z + 0.02); m.poeJogador(a.x, a.z, NORTE); await sentaPessoa(m, e, P3(m, CAD_B.x, 0, CAD_B.z), SUL, CADH, 0.3, POSE.senta); gar.pos.set(ILHA.x - 1.12, yM(m), ILHA.z); gar.yaw = LESTE; }); await sentado(m); } const e = K.par; if (!m.d.pedido) await pedeComida(m, gar); await m.horario(17, 18.55, ['A Ilha', 'O sol a descer']); ceu(m, 18.42, 190);
  // As bebidas
  const cor = BEBER[m.d.bebe][1], A = m.coisa(COPO(cor), 0, -40, 0), B = m.coisa(COPO(cor), 0, -40, 0); A.visible = B.visible = false; let w = 0; cam.mar(); sai(m, gar); await dela(m, 'Aqui o barulho fica todo do lado de lá da estrada.'); const s1 = bandeja(m, gar, [{ o: A, em: [-0.06, 0.05], para: CP_A, alto: 0.055, topo: 0.05, de: 0.4 }, { o: B, em: [0.06, -0.06], para: CP_B, alto: 0.055, topo: 0.05, de: -0.4 }]); await pergunta(m, e);
  cam.dois(); sai(m, gar, await s1);
  // O brinde: os copos tocam-se no meio da mesa, e bebe-se
  m.obj('Levanta o copo'); await pede(m, 'brinda', 'Brindar'); m.obj(''); const q = await m.conversa(e, nome(m), ['A que é que brindamos?'], [{ t: 'Ao vinco da camisa', v: 1 }, { t: 'A quem chega a horas', v: 2 }, { t: casa ? 'A nós, e à conta da luz' : 'A quem apanha botões do chão', v: 3 }]); m.d.pts = (m.d.pts || 0) + (q === 3 ? 0.6 : 0.4);
  const X = P3(m, X0, TAMPO + 0.36, 0), b1 = new Brinda(A, X, { aoTocar: () => { const a = m.g.audio; for (let k = 0; k < 2; k++) { a.tone?.(2350 + k * 330, 2310 + k * 320, 0.34, 0.05, 'sine', k * 0.06); a.tone?.(4700 + k * 600, 4640, 0.17, 0.018, 'sine', k * 0.06); } } }), b2 = new Brinda(B, X); K.mao = (b, dt) => b1.passo(b, dt); e.aposPose = (b, dt) => b2.passo(b, dt); w = 0; await m.espera(dt => (w += dt || 0) > 5 || b1.feito); await m.espera(dt => (w += dt || 0) > 6 || b2.feito);
  const bo1 = new Boca(m.g), bo2 = new Boca(m.g); bo1.leva(A, 'caneca'); K.mao = (b, dt) => bo1.passo(b, dt); await m.dorme(0.35); bo2.leva(B, 'caneca'); e.aposPose = (b, dt) => bo2.passo(b, dt); w = 0; await m.espera(dt => (w += dt || 0) > 5 || bo1.livre && bo2.livre); K.mao = null; e.aposPose = null; await dela(m, { mucua: 'Múcua fresquinha. Sabe a férias na tia.', gasosa: 'Gasosa! Fiquei com bigode?', coco: 'Coco a sério. Nem parece da Ilha.' }[m.d.bebe]);
  // Os pratos
  const pr = (id, x, z) => { const G = M.prato(prato(id)); G.visible = false; enche(m, G, id); m.g.scene.add(G); m.noFim(() => { G.removeFromParent(); M.larga_(G); }); return { o: G, em: [x, z], alto: 0.014, topo: 0.03 }; }; const pa = pr(m.d.come, -0.02, 0.1), pb = pr(m.d.come2, 0.02, -0.1); pa.para = PR_A; pb.para = PR_B; pa.de = 0.4; pb.de = -0.4; cam.dela(); const s2 = bandeja(m, gar, [pa, pb]); await pergunta(m, e); cam.dois(); const H2 = await s2; diz(m, gar, 'Bom proveito! O gindungo é por vossa conta.', 2.8); sai(m, gar, H2);
  m.obj('Come enquanto está quente'); await pede(m, 'come', 'Comer'); m.obj(''); const f1 = M.garfo(pa.o, { disco: pa.o.comida, n: 5, cabeca: 0.02, ini: 0.5 }), f2 = M.garfo(pb.o, { disco: pb.o.comida, n: 5, cabeca: 0.02, ini: 1.0 }); K.mao = (b, dt) => f1.faz(b, dt); e.aposPose = (b, dt) => { if (!f2.fim) f2.faz(b, dt); }; cam.mar({ ate: pl(m, 2.3, 1.3, 0.3), seg: 12 }); m.junto((async () => { await m.dorme(2.2); diz(m, e, casa ? 'Está melhor do que o meu. Não repitas isto.' : 'Hum! Isto cura desgostos.', 3); })()); w = 0; await m.espera(dt => (w += dt || 0) > (f1.dura || 8) + 2 || f1.fim); f1.larga(); f2.larga(); K.mao = null; e.aposPose = null; if (e._b) maoLivre(e._b, 'D'); maoLivre(m.p.b, 'D'); m.g.vida?.come?.(40);
  if (g.vida[3]) { cam.dela(); await dela(m, g.vida[3][0]); aprende(m, 3); } cam.eu(); await pergunta(m, e);
  // A conta
  const pc = m.coisa(CONTA, 0, -40, 0); pc.visible = false; cam.dois(); diz(m, e, 'Olha o sol! Parece que também vai jantar.', 3); const H3 = await bandeja(m, gar, [{ o: pc, em: [0, 0], para: [X0, 0], alto: 0, topo: 0.03, de: 0 }]), kz = m.d.conta || 3200, v = await m.conversa(gar, GAR, [`São ${fmtKz(kz)}. O pôr-do-sol é oferta da casa.`], [{ t: `Hoje pago eu · ${fmtKz(kz)}`, v: 1, ok: n.tem(kz) }, { t: `A meias, como bons amigos · ${fmtKz(round(kz / 2))}`, v: 2, ok: n.tem(round(kz / 2)) }, { t: 'Hoje convidas tu?', v: 3 }]), eu = v === 1 ? kz : v === 2 ? round(kz / 2) : 0;
  cam.tampo(); const deA = P3(m, X0 + 0.2, 0.55, 0.52), deB = P3(m, X0 - 0.2, 0.55, -0.52), notas = []; for (const [i, s] of (v === 1 ? [1, 1] : v === 2 ? [1, -1] : [-1, -1]).entries()) { const de = s > 0 ? deA : deB, o = m.coisa(NOTA(i), de.x, de.y, de.z, { yaw: 0.3 * s + i * 0.4 }), a = P3(m, X0 + (i - 0.5) * 0.03, TAMPO + 0.018 + i * 0.004, 0), h = new Muda(o, a, { seg: 1.5, alto: 0.07, topo: 0.02, dobra: 0.16, aoLargar: () => som(m, 'o_papel', 0.35) }); notas.push(o); if (s > 0) K.mao = (b, dt) => h.passo(b, dt); else e.aposPose = (b, dt) => h.passo(b, dt); w = 0; await m.espera(dt => (w += dt || 0) > 3 || h.feito); K.mao = null; e.aposPose = null; o.position.copy(a); }
  if (eu) n.paga(eu, 'Jantar na Ilha', true); m.d.pagou = v; m.d.pts += v === 1 ? 0.5 : v === 2 ? 0.4 : -0.1; await dela(m, v === 1 ? 'Então a próxima é minha. E vai haver próxima.' : v === 2 ? 'A meias é que é. Assim ninguém faz contas depois.' : 'Está bem… mas o carro lava-se outra vez!'); for (const o of notas) pc.attach(o); cam.dois(); { const o = new Muda(pc, H3.o.position.clone().setY(H3.o.position.y + 0.012), { seg: 1.5, alto: 0.06, topo: 0.03, dobra: 0.4 }); await comMao(m, gar, H3, o); H3.o.attach(pc); pc.position.set(0, 0.01, 0); } sai(m, gar, H3);
  // O sol toca na água, e levantam-se
  ceu(m, 18.66, 9); cam.mar({ dura: 1.6, ate: pl(m, 1.7, 1.35, 0.1), seg: 9 }); await falas(m, [['dela', menor(m) ? 'Que fim de tarde! Valeu pelo convite.' : 'Olha. Agora é a parte em que ninguém fala.']]); await m.dorme(2.6); m.d.jantou = 1;
}
export async function levantam(m) { const K = cena(m), e = K.par; if (!K.sentada) return; K.mao = null; await K.S.levanta(); K.sentada = false; if (e && !e.gone && e.senta) { const a = P3(m, 0.72, 0, CAD_B.z + 0.1); e.face = false; await levantaPessoa(m, e, { x: a.x, z: a.z }, 0.9); } }
export { naIlha };
export const MESA3 = [{ nome: 'A caminho da Ilha', faz: aCaminho }, { nome: 'Uma mesa para dois', faz: aMesa }, { nome: 'O jantar', faz: oJantar }];
