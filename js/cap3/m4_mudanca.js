// «A casa e o casamento», a mudança: os vizinhos dão os móveis, o sofá vai a dois pelo portão fora e por cima do taipal da carrinha, entra em casa pela porta
// aberta e fica onde calhar. A mesa às peças, o quadro e a garagem estão em m4_lar.js.
import * as THREE from 'three';
import { chave } from '../cap1/m3_pecas.js';
import { V, guiado, pede, serve, sossego, traz, vaiPara } from '../cap1/cenas.js';
import { TINTAS } from '../casas/plantas.js';
import { aoAlcance, mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { POSE } from '../gente/poses.js';
import { passeia } from '../missoes/luz_ajuda.js';
import { ADA, adao, arruma, diz, gente } from '../trilhos/comum.js';
import { clamp, lerp, smooth, wrapAngle } from '../util.js';
import { agarra, casas, cena, passaMao, pousa, som } from './m1_comum.js';
import { NTU, TU, berma, carrinha, viagem } from './m2_comum.js';
import { dela, ela, falas, nome, poePar, tx } from './m3_gente.js';
import { elaDesce, elaEntra } from './m3_mesa.js';
import { ADois, MESA_K, PAR_CAD, QH, QUADRO, SOFA, SOFA_L, TOALHA_D } from './m4_pecas.js';
import { CASA, casa, chega, comQuem, doisA, elaAbre, garante, lugarV, naCasa, parEm, porta } from './m4_comum.js';
const { PI, sin, cos, atan2, abs, hypot, max, min } = Math, NORTE = PI, LESTE = PI / 2, OESTE = -PI / 2, BET = 'Tio Beto', MAK = 'Kota Makiesse', CIMA = V(0, 1, 0), T1 = V(), A = V(), P = V(), D = V(), F = V(), L1 = V(), QV = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -PI / 2);
export const chaoDe = (v, x, z) => { const a = v.world(T1.set(x, 0, z), T1); return { x: a.x, z: a.z }; };
export const rumo = v => atan2(v.fwd.x, v.fwd.z);
export const noV = (v, x, y, z) => o => o.copy(v.world(T1.set(x, y, z), T1));
export const ladoV = v => v.S.W / 2;
export const corSofa = (m, id) => TINTAS[casas(m).c[id].tinta]?.sofa || '#8c4a2f';

// ---------- Levar a dois ----------
// Quem joga e a outra pessoa pegam no móvel e andam com ele; a cada fotograma ele fica no meio dos dois
async function pegam(m, e, o, w, { gira, jaNoAr } = {}) { const X = new ADois(m, e, o, gira === undefined ? {} : { gira }); if (jaNoAr) X.k = X.pega1 = 1; X.poe(w); X.move(X.k); X.liga(); m.junto(m.espera(dt => { X.passo(dt || 0); return !X.on; })); if (!jaNoAr) { m.p.preso = true; await m.espera(() => X.noAr); m.p.preso = false; } return X; }
// Acertam os dois pelo sítio e pelo rumo, com o móvel no ar
async function acertam(m, X, a, w, vel = 1.05) { const p = m.p, x0 = p.pos.x, z0 = p.pos.z, w0 = X.w, dw = wrapAngle(w - w0), l = hypot(a.x - x0, a.z - z0), T = max(0.5, l / vel, abs(dw) / 1.3); let t = 0; p.veda = null; await guiado(m, async G => { G.apos = (b, dt) => X.maos(b, dt, 1); await m.espera(dt => { t += dt || 0; const k = smooth(0, 1, min(1, t / T)); X.w = w0 + dw * k; X.x = lerp(x0, a.x, k); X.z = lerp(z0, a.z, k); G.cola(X.x, X.z, X.w, l / T); return t >= T; }); }); X.w = w; }
async function pousam(m, X) { X.quer = 0; await guiado(m, async G => { G.apos = (b, dt) => X.maos(b, dt, 1); const { x, z } = m.p.pos; await m.espera(() => { G.cola(x, z, X.w, 0); return X.noChao; }); }); X.larga(); }
// Por cima do taipal, para dentro da caixa (ou para fora, com sai). Quem está do lado da carrinha desvia-se e guia o móvel com as mãos; quem está do lado
// da rua empurra ou puxa. Ao carregar, do lado da rua está quem joga; ao descarregar é ao contrário
export const ONDE = { sofa: [0.33, -1.32], kit: -2.29, cad: [[-0.42, -1.75], [-0.42, -1.16]] };
const vePelaCauda = (L, v, o) => L.ve(noV(v, -3.5, 2.4, v.S.bed[0] - 3.9), noV(v, -0.1, 0.95, v.S.bed[0] - 0.95), 46, { livre: true, ...o });
async function peloTaipal(m, v, e, o, sai, seg = 6.4) {
  const p = m.p, bz = v.S.bed[0], by = v.S.bed[2] + 0.03, R = rumo(v), W = ladoV(v), C = SOFA_L / 2, X = { x: 0, y: 0, z: 0, l: 0, pg: 0.13 }, est = u => { X.z = lerp(bz - 0.76 - C, ONDE.sofa[1], smooth(0.38, 0.82, u)); X.l = smooth(0.24, 0.45, u); X.p = lerp(bz - 0.42, clamp(X.z + C - 0.02, bz - 0.8, bz - 0.3), X.l); X.y = lerp(lerp(0.42, 1.14, smooth(0.02, 0.22, u)), by, smooth(0.84, 0.98, u)); X.x = ONDE.sofa[0] * smooth(0.45, 0.82, u); X.pg = lerp(0.13, 0.5, smooth(0.74, 0.86, u)); };
  const fora = o => { const a = chaoDe(v, X.x, min(bz - 0.46, X.z - C - 0.34)); o.x = a.x; o.z = a.z; o.w = R; }, dentro = o => { const a = chaoDe(v, -(W + 0.06) * X.l, X.p); o.x = a.x; o.z = a.z; o.w = R + PI - PI / 2 * X.l; }, eu = {}, el = {}, lugarDe = () => { (sai ? dentro : fora)(eu); (sai ? fora : dentro)(el); };
  let t = 0, peso = sai ? 0 : 1; est(sai ? 1 : 0); lugarDe();
  const maos = (b, den) => {
    const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L1.set(cos(y), 0, -sin(y)); inclina(b, (den ? 0.06 : 0.1 + 0.2 * smooth(0.95, 0.72, X.y)) * peso); for (const s of [1, -1]) { /* as duas pontas do móvel, em medidas da carrinha */ const q = den ? -s : s, l = s > 0 ? 'E' : 'D';
      if (den) { const u = X.l; A.set(lerp(X.x + q * 0.27, X.x - 0.39, u), X.y + lerp(0.13, 0.34, u), lerp(X.z + C - 0.03, clamp(X.p - q * 0.17, X.z - C + 0.1, X.z + C - 0.06), u)); } else A.set(X.x + q * 0.27, X.y + X.pg, X.z - C + 0.03);
      v.world(A, A); aoAlcance(b, l, A, 0); mao(b, l, A, peso, den && X.l > 0.5 ? P.copy(F) : P.copy(CIMA).addScaledVector(L1, -s * 0.25), D.copy(F).addScaledVector(CIMA, den ? 0.5 * X.l : X.pg), 0.4, true); }
  };
  m.g.scene.attach(o); e.ia = null; e.face = false; e.st = 'idle'; e.wt = 1e9; e.senta = 0; e.chao = undefined; e.aposPose = b => maos(b, !sai);
  await guiado(m, async G => {
    G.apos = b => maos(b, sai); let ex = el.x, ez = el.z, px = eu.x, pz = eu.z; await m.espera(dt => {
      dt ||= 0; t += dt; peso = sai ? smooth(0, 0.5, t) : 1 - smooth(seg, seg + 0.4, t); const u = sai ? 1 - clamp((t - 0.55) / seg, 0, 1) : clamp(t / seg, 0, 1); est(u); lugarDe(); const d = max(dt, 0.008), ve = hypot(el.x - ex, el.z - ez) / d, vp = hypot(eu.x - px, eu.z - pz) / d; ex = el.x; ez = el.z; px = eu.x; pz = eu.z; G.cola(eu.x, eu.z, eu.w, min(1.5, vp)); e.pos.x = el.x; e.pos.z = el.z; e.pos.y = m.chao(el.x, el.z); e.yaw = el.w; e.sp = (sai ? -1 : 1) * min(1.3, ve);
      v.world(T1.set(X.x, X.y, X.z), o.position); o.quaternion.copy(v.quat).multiply(QV); if (!sai && u >= 0.98 && !X.bateu) { X.bateu = 1; som(m, 'd_bate', 0.3, o); } return sai ? u <= 0 : t >= seg + 0.4;
    });
  });
  e.sp = 0; if (!sai) { v.mesh.attach(o); e.aposPose = null; if (e._b) for (const l of ['E', 'D']) maoLivre(e._b, l); }
}
// Uma pessoa traz uma coisa ao peito e arruma-a na caixa pelo lado do passeio. ida e volta: por onde passa, em pontos do mundo
async function arrumaLado(m, e, o, v, ida, volta, [x, z]) { e.face = false; await passeia(m, e, ida, 1.6); m.g.scene.attach(o); traz(m, e, o, 1); await m.dorme(0.8); await passeia(m, e, volta, 1.35); const a = chaoDe(v, -ladoV(v) - 0.44, z); await passeia(m, e, [[a.x, a.z]], 1.3, rumo(v) + PI / 2); await serve(m, e, o, v.world({ x, y: v.S.bed[2] + 0.025, z }, V()), rumo(v), { larg: 0.22, seg: 1.5 }); v.mesh.attach(o); som(m, 'd_bate', 0.18, e.pos); }

// ---------- As coisas da mudança ----------
// Ficam em K.mob: o sofá (com o quadro em cima), a mesa às peças e dois pares de cadeiras
export function moveis(m, id) {
  const K = cena(m), M = K.mob = {}; M.sofa = m.coisa(SOFA(corSofa(m, id)), 0, -60, 0); M.quadro = m.coisa(QUADRO, 0, 0, 0); M.sofa.add(M.quadro); M.toalha = m.coisa(TOALHA_D, 0, 0, 0); M.sofa.add(M.toalha); M.toalha.position.set(0.12, 0.416, 0.12); M.toalha.rotation.y = 0.12; M.quadro.position.set(-0.3, 0.44 + QH / 2, -0.1); M.quadro.rotation.x = -0.24; M.kit = m.coisa(MESA_K, 0, -60, 0); M.cad = [m.coisa(PAR_CAD, 0, -60, 0), m.coisa(PAR_CAD, 0, -60, 0)]; return M;
}
// A carrinha já carregada, para quem recomeça a meio da mudança
export function carregada(m, v, id) { const K = cena(m), M = K.mob || moveis(m, id), by = v.S.bed[2] + 0.03, no = (o, x, y, z, w) => { v.mesh.updateMatrixWorld(true); v.mesh.add(o); o.position.copy(v.mesh.worldToLocal(v.world(V(x, y, z), V()))); o.rotation.set(0, w, 0); }; no(M.sofa, ONDE.sofa[0], by, ONDE.sofa[1], -PI / 2); no(M.kit, 0, by, ONDE.kit + 0.05, 0); M.cad.forEach((o, i) => no(o, ONDE.cad[i][0], by, ONDE.cad[i][1], 0)); return M; }
// Com o ecrã escuro, sai de cena a etapa anterior, e o carro do Kota Makiesse volta para casa
export function limpa(m) { const K = cena(m); arruma(m); K.par = null; K.porta = null; if (K.kota && !K.kota.removed) K.kota.remove(); K.kota = null; }

// ---------- 4. A mudança ----------
async function aMudanca(m) {
  const K = cena(m), { q, L } = K, { g, p, n } = m, C = casas(m), no = (x, y, z) => q.v(x, y, z), pt = (x, z) => ({ ...q.em(x, z), y: q.y }), w0 = q.yaw; await comQuem(m); const id = await garante(m), d0 = berma(m), d = { ...d0, x: d0.x + sin(d0.yaw) * 2.5, z: d0.z + cos(d0.yaw) * 2.5 };
  let ad, be, nt, mk, e, v, M; const poe = (e, x, z, w) => { const a = q.em(x, z); e.pos.set(a.x, q.y, a.z); e.chao = q.y; e.yaw = w0 + w; e.ia = null; e.senta = 0; e.sp = 0; e.st = 'idle'; e.face = true; return e; };
  await m.corta(['No dia seguinte', 'Dia de mudança'], () => {
    limpa(m); K.v = null; m.hora(8.6); const a = pt(-0.6, 1.0); m.poeJogador(a.x, a.z, w0 + 1.7, q.y); v = carrinha(m, d, { msg: 'A carrinha da mudança ficou em sucata' }); v.cenario = true; M = moveis(m, id); const s = no(2, 0, 0.54), k = no(-0.95, 0, -0.72); M.sofa.position.copy(s); M.sofa.rotation.y = w0 - PI / 2; M.kit.position.copy(k); M.kit.rotation.y = w0; M.cad.forEach((o, i) => { o.position.copy(no(-1.9 - i * 0.58, 0, -0.5)); o.rotation.y = w0; });
    ad = poe(adao(m, q), 3.5, 0.1, OESTE); be = gente(m, q, 'beto', 2, 1.66, NORTE, { nome: BET }); nt = gente(m, q, 'mama3', 1.0, 0.3, LESTE, { nome: NTU }); mk = gente(m, q, 'avo2', 0.35, 0.1, LESTE, { nome: MAK }); e = poePar(m, q, 0.6, 3.0, 2.5);
  });
  const sos = sossego(m, pt(1, 1.5), 6); L.ve([-1.3, 1.85, 3.35], [2.05, 0.88, 0.5], 50, { livre: true, dura: 0.04 });
  await falas(m, [[BET, 'A carrinha é do Adão. As costas são minhas.'], [NTU, 'O sofá aguentou três filhos e uma novela inteira. É vosso.'], [MAK, 'A mesa fi-la eu. Desmonta-se, mas não foge.'], [MAK, 'E quatro cadeiras. Duas ficam à espera de gente.'], [ADA, 'O quadro é o imbondeiro do meu pai. Ele quer ver a sala.'], [TU, 'Estão com pressa de nos ver pelas costas?'], [NTU, 'Com pressa de vos ver bem sentados.']]); L.solta();
  // A chave do quarto volta para a mão de quem a deu
  if (C.tem('banda')) {
    await m.usa(ad, 'Devolver a chave do quarto', 0, { r: 2.4, alt: 1.6, txt: `Devolve a chave do quarto ao ${ADA}` }); m.obj(''); const ch = chave(g); g.scene.add(ch); ch.visible = false; const fora = () => { ch.removeFromParent(); ch.geometry?.dispose(); }; m.noFim(fora); await chega(m, ad); doisA(m, ad); await passaMao(m, ad, ch, { dou: true }); ch.visible = false; som(m, 'o_chave', 0.5); await m.falas([[ADA, 'O quarto fica. A mesa do dominó também.'], [TU, 'E ao domingo venho perder outra vez.']]); L.solta(); largaQuarto(m, id);
  }
  // O sofá, do lado da parede: quem joga atrás, o Tio Beto à frente e às arrecuas
  await m.usa(pt(2, -0.5), 'Pegar no sofá', 0, { r: 1.15, txt: 'Pega no sofá, do lado da parede' }); m.obj(''); poe(be, 2, 1.66, NORTE).face = false; await guiado(m, G => vaiPara(m, G, pt(2, -0.52), w0, 1.4)); diz(m, be, 'Um, dois… e já!', 2); sos();
  let X = await pegam(m, be, M.sofa, w0); m.junto(m.espera(() => { const [x, z] = q.local(be.pos.x, be.pos.z); be.chao = z < 3.9 && abs(x) < 5.4 ? q.y : undefined; return !X.on; }));
  m.junto((async () => { await m.dorme(2.2); await m.fala(BET, 'Malembe-malembe. Essa esquina é a minha canela.'); })()); const g0 = q.em(2, 5.4), R = rumo(v), P0 = chaoDe(v, 0, v.S.bed[0] - 2.6), longe = d0.longe || hypot(g0.x - P0.x, g0.z - P0.z) > 20;
  await m.vai(longe ? q.em(2, 2.6) : g0, { txt: 'Levem o sofá pelo portão, com calma', r: 1, pe: true, y: q.y }); const ao = (x, z) => chaoDe(v, x, z);
  if (longe) await m.corta(d0.longe ? ['Do outro lado da baía', 'A chata trouxe tudo'] : ['Ao fundo da rua', 'A carrinha não cabia no beco'], () => {
    const a = ao(0, v.S.bed[0] - 3.9); m.poeJogador(a.x, a.z, R); be.chao = undefined; X.poe(R); X.x = p.pos.x; X.z = p.pos.z; const lado = (o, x, z, w) => { const a = ao(x, z); o.position.set(a.x, m.chao(a.x, a.z), a.z); o.rotation.y = R + w; }, W = -ladoV(v) - 1.5; lado(M.kit, W - 0.5, -3.6, PI / 2); lado(M.cad[0], W, -4.9, PI / 2); lado(M.cad[1], W - 0.6, -4.9, PI / 2); for (const [k, x, z] of [[mk, W - 0.4, -2.6], [nt, W - 0.9, 0.2], [ad, W - 0.3, 1.4], [e, W, 0.6]]) { const a = ao(x, z); k.chao = undefined; k.pos.set(a.x, m.chao(a.x, a.z), a.z); k.yaw = R + PI / 2; }
  });
  await m.usa(P0, 'Pôr o sofá na carrinha', 0, { r: 1.2, txt: 'Levem o sofá para trás da carrinha' }); m.obj(''); await acertam(m, X, P0, R); X.larga(); vePelaCauda(L, v); await peloTaipal(m, v, be, M.sofa, false); diz(m, be, 'Ufa. A novela pesa.', 2.4); L.solta();
  // As cadeiras vão pela mão dos mais velhos e a mesa pela de quem joga
  const sai = q.p(2, 5.1), ent = q.p(2, 2.9), lad = ao(-ladoV(v) - 0.9, v.S.bed[0] - 0.5), jt = i => q.p(-1.9 - i * 0.58, 0.14), perto = o => { const a = ao(-ladoV(v) - 0.85, -4.9); return [[a.x, a.z]]; }; let prontas = 0; const vao = (k, i, atraso) => (async () => { await m.dorme(atraso); await arrumaLado(m, k, M.cad[i], v, longe ? perto() : [sai, ent, q.p(0.2, 1.2), jt(i)], longe ? [[lad.x, lad.z]] : [q.p(0.2, 1.2), ent, sai, [lad.x, lad.z]], ONDE.cad[i]); prontas++; const a = ao(-ladoV(v) - 1.9 - i * 0.7, -1.2 + i * 1.3); await passeia(m, k, [[a.x, a.z]], 1.4); k.face = true; })();
  m.junto(vao(mk, 1, 0.2)); m.junto(vao(be, 0, longe ? 5 : 2.5)); { const a = ao(-ladoV(v) - 2.1, 0.9); m.junto(passeia(m, e, longe ? [[a.x, a.z]] : [ent, sai, [a.x, a.z]], 1.5).then(() => { e.chao = undefined; e.face = true; })); }
  const kp = longe ? ao(-ladoV(v) - 1.3, -3.6) : pt(-0.95, -0.05); await agarra(m, M.kit, { ...kp, y: kp.y ?? m.chao(kp.x, kp.z) }, 'Pegar na mesa', 'Vai buscar a mesa desmontada', longe ? undefined : w0 + NORTE); if (prontas < 2) { m.obj('Leva a mesa para a carrinha, atrás das cadeiras'); const a = ao(0, v.S.bed[0] - 1.6); await m.espera(() => prontas > 1 || hypot(p.pos.x - a.x, p.pos.z - a.z) < 1.5); m.obj('Espera que arrumem as cadeiras'); let t = 0; await m.espera(dt => prontas > 1 || (t += dt || 0) > 30); }
  await m.guarda(v, { texto: 'Pôr a mesa na carrinha', txt: 'Põe a mesa na carrinha, atrás do sofá', r: 1.5, dentro: { lado: 0, z: ONDE.kit } }); m.obj(''); be.face = mk.face = true; await falas(m, [[BET, 'Vão indo. Logo vou lá buscar a carrinha.'], [MAK, 'E eu passo à tarde. Levo-vos uma surpresa com rodas.']]);
  await entram(m, v, e); await viagem(m, v, lugarV(m, id), { txt: 'Leva a mudança até à casa nova, sem pressa', corte: ['A casa nova', 'Chegaram'], falas: [[nome(m), 'Ouves? É a mesa a bater palmas.'], [TU, 'É a mesa a pedir que eu veja os buracos.'], [nome(m), tx(m, 'E se a vizinha de cima sapateia?')], [TU, 'Compramos um bombo. Empata-se.']] }); m.d.carga = 1;
}
// Abre-se a porta do lado a quem vem connosco, e arranca-se
export async function entram(m, v, e) { const { L } = cena(m), W = ladoV(v), b = chaoDe(v, -W - 1.4, -2.3); m.companheiro(e, false); L.segue(noV(v, -W - 3.1, 1.9, 2.9), 48); m.junto(passeia(m, e, [[b.x, b.z]], 1.4, rumo(v))); await m.usa(chaoDe(v, -W - 0.6, -0.55), 'Abrir a porta', 0, { r: 1.35, txt: `Abre a porta ${ela(m, 'à', 'ao')} ${nome(m)}` }); m.obj(''); await elaEntra(m, v, e); L.solta(); v.cenario = false; }
// O quarto do quintal fica livre: devolve-se a chave, e o que estava no cofre volta para o bolso. Sem letreiros: a cena já disse tudo
function largaQuarto(m, id) { const C = casas(m), c = C.c.banda, { n, g } = m, s = C.sala('banda'); if (!c?.t) return; if (c.cofre) n.recebe(c.cofre, 'O que estava no cofre do quarto'); if (s?.montada && n.dentro !== s) s.desmonta(); C.c.banda = Object.assign(C.nova('banda'), { q: c.q, p: c.p }); if (C.morada === 'banda') C.morada = id; C.volta(); if (n.m.familia?.s.casa === 'banda') n.m.familia.mora(id); else n.avisa('semCasa', 'banda'); g.save?.(); }

// ---------- 5. O sofá no lugar ----------
// Onde fica o sofá em cada casa (os do apartamento montado, com a frente para a televisão) e onde param os dois. Entra-se sempre a andar para dentro
export const SOFA_EM = { prenda: [-1.6, 0.9], kilamba: [-2.55, -2.4] };
const preparaSofa = async m => { const K = cena(m), id = await garante(m), d = lugarV(m, id); if (K.v && !K.v.removed && K.mob) return; await comQuem(m); limpa(m); m.hora(10); const v = carrinha(m, d, { msg: 'A carrinha da mudança ficou em sucata' }); v.cenario = true; carregada(m, v, id); const W = ladoV(v), a = chaoDe(v, W + 1.0, 0.2), b = chaoDe(v, -W - 1.5, 0.9); m.poeJogador(a.x, a.z, rumo(v) + PI); K.par = null; poePar(m, null, b.x, b.z, rumo(v) + 2.4); };
async function oSofa(m) {
  const K = cena(m), { L } = K, { g, p } = m, id = casa(m), F0 = casas(m).F[id], v = K.v, M = K.mob, R = rumo(v), W = ladoV(v), bz = v.S.bed[0], ao = (x, z) => chaoDe(v, x, z); if (p.car === v) await m.sai('Sai da carrinha'); v.cenario = true; v.ctl.hand = 1; let e = K.par && !K.par.gone && !K.lugar ? K.par : await elaDesce(m, v); L.solta();
  // A mesa vem primeiro, para deixar sair o sofá; entretanto abre-se a porta de casa
  const fora = ao(ONDE.sofa[0], bz - 0.46), volta = ao(-W - 0.9, bz - 0.9); let aberta = false; m.junto(dela(m, 'Eu abro a porta. Tu tiras a mesa.')); m.junto((async () => { await elaAbre(m, id, e, [volta.x, volta.z]); e.face = true; aberta = true; })());
  await m.tira(v, M.kit, { texto: 'Tirar a mesa', txt: 'Tira a mesa da carrinha, por trás', r: 1.5, dentro: { lado: 0 } }); const pa = porta(m, id, -1.8, -0.94), pb = porta(m, id, -1.8, -0.2); await pousa(m, { x: pa.x, y: m.chao(pa.x, pa.z), z: pa.z }, pb, 'Encostar a mesa', 'Encosta a mesa à parede, ao lado da porta', { yaw: F0.yaw, rumo: F0.yaw + PI, r: 1.3 }); som(m, 'd_bate', 0.15);
  m.obj(''); if (!aberta) { let t = 0; await m.espera(dt => aberta || (t += dt || 0) > 20); }
  const eu = ao(-(W + 0.06), bz - 0.3); await m.usa(eu, 'Pegar no sofá', 0, { r: 1.25, txt: 'Tirem o sofá da carrinha: um de cada lado' }); m.obj(''); const j = ao(-W - 0.5, bz - 0.95); await Promise.all([passeia(m, e, [[j.x, j.z], [fora.x, fora.z]], 1.5, R), guiado(m, G => vaiPara(m, G, eu, R + PI / 2, 1.4))]); vePelaCauda(L, v); await peloTaipal(m, v, e, M.sofa, true); let X = await pegam(m, e, M.sofa, R + PI, { gira: PI / 2, jaNoAr: true }); L.solta();
  m.junto((async () => { await m.dorme(1.4); await dela(m, 'Diz-me se vem aí um degrau!'); await m.dorme(0.5); await m.fala(TU, 'Vem. Levanta o pé, não a voz.'); })());
  await m.usa(porta(m, id, 0, 1.4), 'Entrar', 0, { r: 1.05, txt: 'Levem o sofá para dentro de casa' }); m.obj(''); let H; const c = CASA[id].entra;
  await m.corta(null, async () => { X.larga(); H = await naCasa(m, id); e = parEm(m, H, c[0], c[1] - X.d, 0); e.face = false; X = await pegam(m, e, M.sofa, NORTE, { gira: PI / 2, jaNoAr: true }); });
  const [sx, sz] = SOFA_EM[id], pt = (x, z) => ({ ...H.q.em(x, z), y: H.q.y }), fica = pt(sx, sz + X.d / 2 + 0.3); await m.usa(fica, 'Pousar o sofá', 0, { r: 0.85, txt: 'Levem o sofá para o meio da sala' }); m.obj(''); await acertam(m, X, fica, NORTE); await pousam(m, X); som(m, 'd_bate', 0.25);
  // Fica sempre um bocadinho ao lado
  await dela(m, 'Mais para a janela. Só um bocadinho.'); await pede(m, 'sofa', 'Empurrar o sofá'); await empurram(m, e, M.sofa, 0.3); await dela(m, 'Hum… Estava melhor antes.'); const r = await m.escolha('sofa', e, nome(m), ['E agora?'], [{ t: 'Fica aqui. O sofá também se cansa.', v: 'fica' }, { t: 'Volta tudo para trás.', v: 'volta' }]);
  if (r === 'volta') { await empurram(m, e, M.sofa, -0.22); await falas(m, [['dela', 'Perfeito. Viste? Era só isso.'], [TU, 'Era só isso. Três vezes.']]); } else await falas(m, [['dela', 'Está torto. Mas é um torto com carácter.'], [TU, 'Como quem o trouxe.']]); m.d.sofa = 1;
}
// Empurram (ou puxam, com d negativo) o sofá pelo chão, um em cada ponta
async function empurram(m, e, o, d, seg = 1.7) {
  const p = m.p, y0 = p.yaw, w = atan2(o.position.x - p.pos.x, o.position.z - p.pos.z), dx = sin(w), dz = cos(w), C = SOFA_L / 2, O = o.position.clone(), x0 = p.pos.x, z0 = p.pos.z, ex = e.pos.x, ez = e.pos.z; let t = 0, k = 0, on = 1; void y0; const T = seg + 0.9, peso = () => smooth(0, 0.4, t) * (1 - smooth(T - 0.35, T, t)), maos = (b, s) => { const h = peso(), y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L1.set(cos(y), 0, -sin(y)); inclina(b, 0.42 * h); for (const l of [1, -1]) { A.copy(o.position).addScaledVector(F, -(C - 0.02)).addScaledVector(L1, l * 0.2); A.y += 0.5; aoAlcance(b, l > 0 ? 'E' : 'D', A, 0); mao(b, l > 0 ? 'E' : 'D', A, h, P.copy(F).addScaledVector(CIMA, -0.3 * s), D.copy(CIMA).addScaledVector(F, 0.3), 0.35, true); } };
  e.face = false; e.yaw = w + PI; e.aposPose = b => on && maos(b, 0); await guiado(m, async G => { G.apos = b => maos(b, 1); let s0 = 0; await m.espera(dt => { t += dt || 0; k = smooth(0.45, seg + 0.45, t); const q = d * k, sp = abs(q - s0) / max(dt || 0, 0.008); s0 = q; if (sp > 0.05 && !(Math.floor(t * 5) % 2) && !maos.s) { maos.s = 1; m.g.audio.burst?.(0.16, 240, 120, 0.12, 'bandpass', 0.8); } else if (Math.floor(t * 5) % 2) maos.s = 0; o.position.set(O.x + dx * q, O.y, O.z + dz * q); G.cola(x0 + dx * q, z0 + dz * q, w, min(1, sp)); e.pos.x = ex + dx * q; e.pos.z = ez + dz * q; e.sp = -Math.sign(d) * min(0.8, sp); return t >= T; }); }); on = 0; e.aposPose = null; e.sp = 0; e.face = true; if (e._b) for (const l of ['E', 'D']) maoLivre(e._b, l);
}
export const MUDANCA = [{ nome: 'A mudança', faz: aMudanca }, { nome: 'O sofá no lugar', prepara: preparaSofa, faz: oSofa }];
