// «O primeiro kumbu», o caminho honesto: um dia de servente na obra do Calemba. Conduz-se até lá, descarregam-se os blocos, faz-se a massa à mão,
// levanta-se o muro da frente e recebe-se ao fim do dia. Tudo à vista e feito por quem joga. O sítio é a obra dos empregos (js/emprego/obra.js),
// com outra cara enquanto a missão dura. Coordenadas do terreno: z para a rua, x para a esquerda de quem olha a rua.
import { Planos, V, guiado, pede, sentaPessoa, sossego, vaiPara } from '../cap1/cenas.js';
import { MESTRE, noPosto, postos } from '../casas/obra_passos.js';
import { BL } from '../casas/obra_fases.js';
import { farda, veste } from '../emprego/comum.js';
import { traz } from '../cap1/cenas.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { ritmo } from '../missoes/ritmo.js';
import { passeia } from '../missoes/luz_ajuda.js';
import { ADA, banco, diz } from '../trilhos/comum.js';
import { clamp, lerp, smooth, wrapAngle } from '../util.js';
import { agarra, cena, conta, faz, poeira, pousa, som } from './m1_comum.js';
import { TU, aoSitio, berma, carrinha, comAdao, dosBracos, estaciona, nosBracos, paga, viagem } from './m2_comum.js';
import { AREIA, Bate, CAPACETE, CORDEL, CarroMao, Colher, DOIS, Larga, MASSA, MURO, Massa, Mexe, Muro, NIVEL, PECAS, Passa, Pazada, SACO_CIM, SACO_VAZIO, TABUA, UM_BLOCO, bloco, cai, comBalde, comPa, crava, fio, naPa, pecaY, poeNoChao, tambor, tool } from './m2_pecas.js';
const { sin, cos, atan2, hypot, PI, min, max, abs } = Math, NEL = 'Nela Cordel', TCH = 'Mano Tchivinda', CIMA = V(0, 1, 0), A = V(), B = V(), C = V();

// ---------- O sítio ----------
const PARA = { x: -0.3, z: 11.7 }, PX = [-0.42, -0.42, 0.05, 0.48], MONTES = [[-1.15, 6.05], [-1.15, 6.3], [-0.68, 6.05], [-0.68, 6.3]], SACO0 = [-3.85, 5.5], MESA = [-2.6, 4.4], AMASSA = [-2.6, 3.32], PE_PA = [2.0, 4.6], CARRO0 = [1.0, 5.35, 2.2], TAMB = [-5.15, 3.6], ENCHE = [-4.45, 3.6], BALDE0 = [-4.55, 4.35], BALDE_M = [-1.56, 3.52], BALDE_MURO = [-3.95, 6.45], SENTA = [-5.95, 5.35, PI / 2];
const LANTES = 10, MEIO = 15; /* peças do muro que já lá estão, e as que lá ficam antes de o dia correr */
const pt = (K, x, z) => { const a = K.t.em(x, z); return { x: a.x, y: K.t.y, z: a.z }; }, vec = (K, x, z, h = 0) => { const a = K.t.em(x, z); return V(a.x, K.t.y + h, a.z); };
const lugar = m => { const t = m.n.m.emprego.obra.t, a = t.em(PARA.x, PARA.z); return { x: a.x, z: a.z, yaw: t.yaw - PI / 2 }; };
// i: a parte em que se começa; tudo o que se fez antes já lá está
export function sitio(m, i = 0) {
  if (m.ob) return m.ob; const { g, n } = m, E = n.m.emprego, O = E.obra, t = O.t, K = m.ob = { E, O, t, p: i > 3 ? 0.8 : 0.5, S: {} };
  K.q = { y: t.y, yaw: t.yaw, p: (x, z) => t.p(x, z), em: (x, z) => t.em(x, z), v: (x, h, z) => { const [X, Z] = t.p(x, z); return V(X, t.y + h, Z); } }; K.L = new Planos(m, K.q);
  /* a cara da obra é emprestada: o estado dos turnos de trabalho não muda */ E.no = 'obra'; E.tiraChefe?.('obra'); E.equipa?.(); O.cara = () => ({ f: 1, p: K.p, tel: 'zinco', cor: 4, luz: 'contrato', mat: 1, meu: 1, semCarro: 1 }); O.sujo(); m.noFim(() => { delete O.cara; E.no = null; O.sujo(); });
  const a = t.em(-1.5, 6.5); sossego(m, a, 7.5);
  // O que se usa
  K.pa = tool(m, 'pa'); K.pa2 = tool(m, 'pa'); espeta(K, K.pa, 0); K.lama = naPa(m, K.pa); K.lama2 = naPa(m, K.pa2, MASSA); K.colher = tool(m, 'colher'); K.maco = tool(m, 'martelo'); const P0 = (x, z, y = 0) => { const a = t.em(x, z); return [a.x, t.y + y, a.z]; };
  const ca = t.em(...CARRO0); K.carro = new CarroMao(m, ca.x, t.y, ca.z, t.yaw + CARRO0[2]); m.coisa(TABUA, ...P0(...MESA), { yaw: t.yaw }); K.massa = new Massa(m, ...P0(...MESA, 0.022)); tambor(m, ...P0(...TAMB)); K.balde = comBalde(m, '#c8391f', '#6f8f94', ...P0(...BALDE0), t.yaw + 0.4); K.bm = comBalde(m, '#23272a', MASSA, ...P0(...(i > 2 ? BALDE_MURO : BALDE_M)), t.yaw + 0.2);
  K.muro = new Muro(m, t); K.muro.poe(i > 3 ? PECAS.length : LANTES); K.cordel = m.coisa(CORDEL(MURO.x0 - 0.1, -1.4, pecaY({ f: i > 3 ? 4 : 1 }) + BL.h - 0.012), ...P0(0, MURO.z + 0.1), { yaw: t.yaw }); K.fio = fio(m);
  // Quem cá trabalha
  const gente = (look, nome, x, z, w) => { const a = t.em(x, z); return m.pessoa(look, a.x, a.z, t.yaw + w, { nome }); }; K.ton = gente('obra1', MESTRE, -0.1, 7.9, 0); K.nel = gente('obra2', NEL, 2.1, 9.2, 0); K.tch = gente('jov7', TCH, 0.6, 3, PI); noPosto(g, t, K.tch, postos(1, 0.5, 'zinco')[1]); K.tch.face = false; K.cad = m.coisa(banco('#e9e4d6'), ...P0(SENTA[0], SENTA[1]), { yaw: t.yaw + SENTA[2] });
  K.F = farda(n, 'obra'); K.solido = []; if (i > 1) { MONTES.forEach((q, k) => monte(m, K, k)); K.saco = m.coisa(SACO_CIM, ...P0(...SACO0), { yaw: t.yaw - PI / 2 }); }
  if (i > 2) { m.tiraCoisa(K.saco); K.massa.poe({ areia: 0.72, cim: 1, agua: 1, mexe: 1 }); K.bm.cheio(1); K.pa2.visible = true; crava(K.pa2, ...P0(MESA[0] + 0.1, MESA[1], 0.1), t.yaw, 0.2, 0.1); } else crava(K.pa2, ...P0(-3.35, 2.72), t.yaw, 0.2, 0);
  return K;
}
const espeta = (K, pa, k) => { const a = K.t.em(2.55, 5.72); crava(pa, a.x, K.t.y + 0.24, a.z, K.t.yaw + 0.5 + k, 0.2, 0.2); };
// Um par de blocos no monte ao pé do muro, já com corpo
function monte(m, K, k, o) { const a = vec(K, ...MONTES[k]); o ||= m.coisa(DOIS, a.x, a.y, a.z, { yaw: K.t.yaw }); (K.pilha ||= [])[k] = o; K.solido[k] = bloco(m, a.x, a.y + 0.2, a.z, 0.2, 0.2, 0.08, K.t.yaw); return o; }
// A carga da carrinha: três pares para quem joga, um para a Nela, e o saco de cimento
function carga(m, v) {
  const K = cena(m); if (K.carga) return K.carga; const b = v.S.bed, z = b[0] + 0.18, no = (o, x, y, z) => { m.jaNoCarro(v, o); o.position.set(x, y, z); o.rotation.set(0, 0, 0); return o; }, par = (x, y) => no(m.coisa(DOIS, 0, 0, 0), x, b[2] + 0.012 + y, z), A1 = par(PX[1], 0), A0 = par(PX[0], 0.392), B1 = par(PX[2], 0), B0 = par(PX[2], 0.392), s = no(m.coisa(SACO_CIM, 0, 0, 0), PX[3], b[2] + 0.012, z + 0.06); s.jeito = { lento: 0.66, pesado: 1 };
  return K.carga = { pares: [A0, A1, B0], dela: B1, saco: s };
}

// ---------- 1. A caminho da obra ----------
async function aCaminho(m) {
  const { q } = cena(m), s = berma(m), v = carrinha(m), d = lugar(m); comAdao(m); carga(m, v); const fam = m.escolheu('plano') === 'familia';
  m.junto(m.fala(ADA, 'Conduz tu. As minhas costas já fizeram a parte delas.')); if (s.longe && m.dist(s) > 150) await m.corta(['Do lado de cá da baía', 'A chata das seis e meia'], () => m.poeJogador(s.passeio.x, s.passeio.z, s.yaw));
  m.junto((async () => { await m.espera(() => m.dist(d) < 300); sitio(m, 0); })());
  await viagem(m, v, d, { txt: 'Vai até à obra do Calemba', corte: ['Estrada de Catete', 'Sempre em frente'], falas: [[TU, 'Nunca trabalhei numa obra.'], [ADA, 'Ninguém nasce pedreiro. Nasce-se é com fome.'], fam ? [ADA, 'Queres família? Aprende a fazer parede.'] : [ADA, 'Queres sossego? Primeiro cansa-te.'], [ADA, 'Hoje é o muro da frente. Os blocos andam a fugir de noite.'], [TU, 'Fogem como? Têm pernas?'], [ADA, 'Pernas, braços e às vezes uma carrinha.']] });
  sitio(m, 0); v.ctl.hand = 1; await m.sai('Sai da carrinha');
}

// ---------- 2. Os blocos ----------
// O Sô Adão escolhe a sombra
function instala(m, K, ja) { const e = comAdao(m, true), C0 = cena(m); m.companheiro(e, false); const a = K.t.em(SENTA[0], SENTA[1]), w = K.t.yaw + SENTA[2], f = { x: a.x + sin(w) * 0.5, z: a.z + cos(w) * 0.5 }; if (ja) { e.pos.set(f.x, K.t.y, f.z); e.yaw = w; } m.junto((async () => { if (!ja) { const r = K.t.em(-2.2, 8.5), x = K.t.em(-1.0, 6.9), y = K.t.em(-3.4, 5.6); await passeia(m, e, [[r.x, r.z], [x.x, x.z], [y.x, y.z], [f.x, f.z]], 1.3, w); } await sentaPessoa(m, e, a, w, 0.45, 1); C0.sentado = e; })()); return e; }
async function osBlocos(m) {
  const K = sitio(m, 1), { t, L, nel } = K, { g, p } = m, v = carrinha(m, lugar(m)), G0 = carga(m, v), w = t.yaw; v.ctl.hand = 1; v.lock = 'Agora trabalha-se', v.cenario = true; if (p.car) await m.sai('Sai da carrinha'); instala(m, K);
  // O capacete
  if (!m.fardado) {
    const c = m.coisa(CAPACETE, nel.pos.x, t.y + 1, nel.pos.z); m.comCoisa(nel, c); m.junto(m.falas([[NEL, 'Capacete primeiro. Cabeça há só uma.']])); nel.face = true; await m.recebe(nel, c, { texto: 'Receber o capacete', txt: 'Recebe o capacete da Nela', r: 2.5, alt: 1.6 }); m.obj('');
    const o = dosBracos(m); L.ve(o => o.copy(p.pos).addScaledVector(A.set(sin(p.yaw), 0, cos(p.yaw)), 1.75).addScaledVector(B.set(cos(p.yaw), 0, -sin(p.yaw)), 0.8).setY(p.pos.y + 1.6), o => o.copy(p.pos).setY(p.pos.y + 1.4), 42, { dura: 0.5 });
    await faz(m, { x: p.pos.x, z: p.pos.z }, p.yaw, () => new Passa(o, [[0, 0.32, 0, 1.12, 0, 0], [0.9, 0.2, 0, 1.86, 0, -0.04], [1.3, 0.02, 0, 1.72, 0, 0], [1.6, 0.02, 0, 1.69, 0, 0]], { hw: 0.13, hy: 0.02, solta: true })); m.junto(m.fala(NEL, 'Colete e botas: ali, atrás da parede.')); await m.dorme(1); await m.corta(null, async () => { m.tiraCoisa(o); await veste(m, K.F); L.solta(); });
  }
  // Três viagens de dois blocos, e a Nela leva um par também
  const D = k => vec(K, ...MONTES[k]), perto = k => pt(K, MONTES[k][0], MONTES[k][1] + 0.5); let i = m.d.par = m.d.par || 0;
  for (; i < 3; i = ++m.d.par) {
    await m.tira(v, G0.pares[i], { texto: 'Pegar em dois blocos', txt: i ? `Volta à carrinha: ${i === 1 ? 'faltam quatro blocos' : 'faltam dois blocos'} e o saco` : 'Tira dois blocos da carrinha', r: 1.7, alt: 1.5, dentro: { lado: PX[i] } }); m.obj('');
    if (!i) m.junto(m.fala(NEL, 'Força nas pernas, não nas costas!')); if (i === 1) m.junto(m.fala(TU, 'Isto pesa mais do que parece.').then(() => m.fala(NEL, 'À tarde pesa o dobro.'))); if (i === 2) dela(m, K, G0.dela, v);
    await pousa(m, D(i), perto(i), 'Pousar os blocos', 'Leva-os para junto do muro', { yaw: w, rumo: w + PI, r: 0.9 }); monte(m, K, i, G0.pares[i]); poeira(m, D(i).x, t.y, D(i).z);
  }
  await m.tira(v, G0.saco, { texto: 'Pegar no saco de cimento', txt: 'Falta o saco de cimento', r: 1.7, alt: 1.5, dentro: { lado: PX[3] } }); m.junto(m.falas([[TU, 'Cinquenta quilos?'], [ADA, 'Cinquenta. Eu conto-os daqui.']]));
  K.saco = await pousa(m, vec(K, ...SACO0), pt(K, SACO0[0] + 0.5, SACO0[1]), 'Pousar o saco', 'Leva-o para o pé da tábua', { yaw: w - PI / 2, rumo: w - PI / 2, r: 0.9 }); poeira(m, K.saco.position.x, t.y, K.saco.position.z, 5, 0.3); m.d.par = 0; await m.dorme(0.4);
}
// A Nela vai buscar o par dela e leva-o ao monte
function dela(m, K, o, v) { const e = K.nel; m.junto((async () => { const r = V(), a = v.world(r.set(PX[2], 0, v.S.bed[0] - 0.62), V()), w = atan2(v.fwd.x, v.fwd.z), c = K.t.em(-0.1, 8.6), d = K.t.em(-0.62, 6.95); await m.espera(() => hypot(m.p.pos.x - a.x, m.p.pos.z - a.z) > 2.2); const b = K.t.em(2.9, 10.6); await passeia(m, e, [[b.x, b.z], [a.x, a.z]], 1.5, w); m.g.scene.attach(o); traz(m, e, o, 1); await m.dorme(0.8); await passeia(m, e, [[b.x, b.z], [c.x, c.z]], 1.25); await m.espera(() => hypot(m.p.pos.x - d.x, m.p.pos.z - d.z) > 1.7); await passeia(m, e, [[d.x, d.z]], 1.2, K.t.yaw + PI); await poeNoChao(m, e, o, vec(K, ...MONTES[3]), K.t.yaw); monte(m, K, 3, o); const f = K.t.em(0.7, 7.6); await passeia(m, e, [[f.x, f.z]], 1.2, K.t.yaw + PI); e.face = true; })()); }

// ---------- 3. A massa ----------
async function aMassa(m) {
  const K = sitio(m, 2), { t, L, ton, carro, pa, pa2, massa } = K, { p } = m, w = t.yaw, W = (x, z) => pt(K, x, z), ha = h => t.y + h; if (!K.pilha?.[3]) { const o = cena(m).carga?.dela; if (o && o.dono !== K.nel) { m.g.scene.attach(o); const d = vec(K, ...MONTES[3]); o.position.copy(d); o.rotation.set(0, w, 0); monte(m, K, 3, o); } }
  { const a = t.em(0.55, 6.5), b = t.em(-0.2, 4.1); m.junto(passeia(m, ton, [[a.x, a.z], [b.x, b.z]], 1.4, w + 0.5).then(() => { ton.face = true; })); } m.junto(m.falas([[MESTRE, 'A betoneira gripou. Hoje é à mão.'], [MESTRE, 'Três de areia, uma de cimento. Água, só a que pede.']]));
  // A areia
  const a = W(...PE_PA), yS = w + 0.48, yT = w - 0.93, MO = K.S; await m.usa(a, 'Pegar na pá', 0, { r: 1.2, txt: 'Pega na pá, no monte de areia', alt: 1.5 }); m.obj('');
  L.ve([3.9, 1.5, 2.9], [1.75, 0.72, 5.1], 50, { ate: [3.5, 1.45, 2.5], seg: 16 }); await guiado(m, async G => {
    await vaiPara(m, G, a, yS, 1.4); let s = 0; G.apos = (b, dt) => { s += dt; comPa(pa, b, MO, smooth(0, 0.7, s)); }; som(m, 'o_terra', 0.3); await m.dorme(0.8);
    for (let i = 0; i < 3; i++) {
      await pede(m, 'areia', i ? 'Outra pazada' : 'Encher a pá', { quando: () => { m.obj(`Enche o carrinho de areia: ${i} de 3`); return true; } }); m.obj(''); const z = new Pazada(pa, G, a, { yS, yT, hS: 0.16, hT: 0.6, dS: 1.2, dT: 1.2, carga: K.lama, mola: MO, cada: (k, M) => { if (k === 1) som(m, 'o_terra', 0.55, M); else { carro.cheia((i + 1) / 3); som(m, 'o_terra', 0.4, M); poeira(m, M.x, ha(0.55), M.z, 4, 0.3); } } });
      G.apos = (b, dt) => { z.passo(b, dt); if (z.n === 2 && z.t / z.seg < 0.72) cai(m, B.set(0, -1.28, 0).applyQuaternion(pa.quaternion).add(pa.position), ha(0.45), dt, undefined, MO); if (z.feito) comPa(pa, b, MO); }; await m.espera(() => z.feito);
      if (!i) m.junto(m.fala(MESTRE, 'Isso. Costas direitas.'));
    }
    G.yaw = yS; G.x = a.x; G.z = a.z; G.la = true; await m.dorme(0.35); const f = new Larga(pa, MO, o => espeta(K, o, 0)); G.apos = (b, dt) => f.passo(b, dt); await m.espera(() => f.feito); som(m, 'o_terra', 0.4);
  }); L.solta();
  // O carrinho até à tábua, e vira-se
  const pe = carro.atras(V()); await m.usa({ x: pe.x, y: t.y, z: pe.z }, 'Pegar no carrinho', 0, { r: 1.25, txt: 'Pega no carrinho de mão', alt: 1.4 }); m.obj(''); { const o = carro.atras(V()); await aoSitio(m, o, carro.yaw, 1.3); } carro.pega(); som(m, 'chapa', 0.15, carro.m.position);
  m.junto(m.fala(MESTRE, 'Malembe-malembe. Areia no chão não faz parede.')); await m.vai(W(-0.62, 4.42), { txt: 'Empurra-o até à tábua', r: 0.85, alt: 1.4 }); m.obj(''); carro.larga(true); await vira(m, K); await cimento(m, K); await agua(m, K); await amassa(m, K);
}
// Alinha-se com a tábua, levanta-se pelas pegas e a areia escorrega
async function vira(m, K) {
  const { carro: c, t, massa, L } = K, w1 = t.yaw - PI / 2, f = t.em(MESA[0] + 1.0, MESA[1]), x0 = c.x, z0 = c.z, y0 = c.yaw, dw = wrapAngle(w1 - y0), B1 = V(), M = V(), S = {}; let u = 0, inc = 0.08; L.ve([-1.2, 1.5, 7.3], [-1.9, 0.55, 4.4], 48, { ate: [-1.5, 1.45, 7.0], seg: 7 });
  await guiado(m, async G => {
    G.apos = b => { inclina(b, inc); c.nasMaos(b, 1); }; const anda = (D, v) => { c.poe(); c.atras(B1, D); G.cola(B1.x, B1.z, c.yaw, v); }; c.th = 0.13; await m.espera(dt => { u = min(1, u + (dt || 0) / 1.1); const k = smooth(0, 1, u); c.x = lerp(x0, f.x, k); c.z = lerp(z0, f.z, k); c.yaw = y0 + dw * k; anda(0.98, 0.7); return u >= 1; }); anda(0.98, 0);
    await pede(m, 'vira', 'Virar o carrinho', { quando: () => { m.obj('Vira a areia para cima da tábua'); return true; } }); m.obj(''); u = 0; som(m, 'o_terra', 0.6, c.m.position);
    await m.espera(dt => { u = min(1, u + (dt || 0) / 2.5); const k = smooth(0, 0.5, u) * (1 - smooth(0.72, 1, u)), q = smooth(0.24, 0.62, u); c.th = lerp(0.13, 0.95, k); inc = 0.08 + 0.34 * k; c.cheia(1 - q); massa.poe({ areia: 0.72 * q }); anda(lerp(0.98, 0.5, k), u < 0.5 ? 0.4 : 0.3); if (q > 0.02 && q < 0.98) { M.set(0, 0.6, 0.5); c.m.localToWorld(M); cai(m, M, t.y + 0.1, dt || 0, undefined, S); if (Math.random() < 0.1) poeira(m, M.x, t.y + 0.1, M.z, 3, 0.35); } return u >= 1; });
    u = 0; const x1 = c.x; await m.espera(dt => { u = min(1, u + (dt || 0) / 1.5); const k = smooth(0, 1, u); c.x = x1 - sin(w1) * 0.95 * k; c.z = f.z - cos(w1) * 0.95 * k; anda(0.98, 0.5); return u >= 1; }); c.solto(); som(m, 'chapa', 0.15, c.m.position); let k = 1; G.apos = (b, dt) => { k = max(0, k - dt / 0.35); inclina(b, 0.08 * k); c.nasMaos(b, k); }; await m.dorme(0.4);
  }); L.solta();
}
async function cimento(m, K) {
  const { t, massa, L } = K, w = t.yaw, a = pt(K, ...AMASSA), S = {}; await agarra(m, K.saco, pt(K, SACO0[0] + 0.5, SACO0[1]), 'Pegar no saco', 'Agora o saco de cimento', w - PI / 2); m.junto(m.fala(MESTRE, 'Cimento por cima, como açúcar no bolo.')); await m.usa(a, 'Despejar o cimento', 0, { r: 0.95, txt: 'Despeja-o em cima da areia' }); m.obj('');
  L.ve([-0.75, 1.5, 6.9], [-2.6, 0.78, 4.0], 46, { ate: [-1.0, 1.45, 6.6], seg: 8 }); await aoSitio(m, a, w); const o = dosBracos(m); await faz(m, a, w, () => new Passa(o, [[0, 0.34, 0, 1.06, 0, 0.05], [1.0, 0.7, 0, 0.98, 0.25, 0.2], [1.7, 0.8, 0, 0.86, 0.98, 0.4], [3.4, 0.82, 0, 0.9, 1.25, 0.42], [4.1, 0.5, 0, 0.94, 0.3, 0.12], [4.9, 0.36, 0.42, 0.34, 0.1, 0.5]], { c: [0, 0.065, 0], hw: 0.235, hy: 0.06, boca: [0, 0.05, 0.19], solta: true, joelho: 0, cada: (s, q, M, dt) => { if (s > 1.6 && s < 3.45) { const k = clamp((s - 1.6) / 1.8, 0, 1); massa.poe({ cim: k, areia: 0.72 + 0.1 * k }); cai(m, M, t.y + 0.2, dt, [0.62, 0.61, 0.6], S); if (Math.random() < 0.12) poeira(m, M.x, t.y + 0.25, M.z, 3, 0.4); if (!S.ja) { S.ja = 1; som(m, 'o_terra', 0.5, M); } o.scale.y = lerp(1, 0.35, k); } } }));
  const q = o.position.clone(); m.tiraCoisa(o); K.saco = null; m.coisa(SACO_VAZIO, q.x, t.y, q.z, { yaw: w + 0.4 }); som(m, 'o_pano', 0.3); L.solta();
}
async function agua(m, K) {
  const { t, massa, L, balde, fio: F } = K, w = t.yaw, e = pt(K, ...ENCHE), a = pt(K, ...AMASSA), R = {}; await agarra(m, balde, pt(K, BALDE0[0] + 0.45, BALDE0[1]), 'Pegar no balde', 'Falta a água: pega no balde', w - PI / 2); await m.usa(e, 'Encher o balde', 0, { r: 0.95, txt: 'Enche-o no tambor' }); m.obj('');
  L.ve([-3.6, 1.62, 5.9], [-4.85, 0.92, 3.6], 44, { dura: 0.7 }); await aoSitio(m, e, w - PI / 2); dosBracos(m); await faz(m, e, w - PI / 2, () => new Passa(balde, [[0, 0.33, 0, 1.0, 0, 0.04], [0.8, 0.6, 0, 1.12, 0.5, 0.14], [1.4, 0.66, 0, 0.86, 1.15, 0.34], [2.1, 0.66, 0, 0.84, 0.55, 0.34], [2.9, 0.62, 0, 1.14, 0, 0.12], [3.5, 0.33, 0, 1.0, 0, 0.04]], { c: [0, 0.135, 0], hw: 0.128, hy: 0.15, cada: s => { balde.cheio(smooth(1.35, 2.1, s) * 0.92); if (s > 1.3 && !R.a) { R.a = 1; som(m, 'o_agua', 0.6, balde); } } })); nosBracos(m, balde); L.solta();
  m.junto(m.fala(MESTRE, 'Faz-lhe um vulcão ao contrário.')); await m.usa(a, 'Deitar a água', 0, { r: 0.95, txt: 'Deita-a no meio do monte' }); m.obj(''); L.ve([-0.75, 1.5, 6.9], [-2.6, 0.78, 4.0], 46, { ate: [-1.0, 1.45, 6.6], seg: 7 }); await aoSitio(m, a, w); dosBracos(m);
  await faz(m, a, w, () => new Passa(balde, [[0, 0.33, 0, 1.0, 0, 0.04], [0.9, 0.68, 0, 0.96, 0.6, 0.2], [1.5, 0.76, 0, 0.9, 1.35, 0.3], [3.2, 0.78, 0, 0.92, 1.85, 0.32], [3.9, 0.45, 0, 0.95, 0.3, 0.1], [4.8, 0.34, 0.46, 0.4, 0, 0.5]], { c: [0, 0.135, 0], hw: 0.128, hy: 0.15, boca: [0, 0.265, 0.14], solta: true, cada: (s, q, M) => { const k = clamp((s - 1.35) / 1.9, 0, 1); balde.cheio(0.92 * (1 - k)); const on = s > 1.35 && s < 3.25; F.poe(M, t.y + 0.16, on); if (on && !R.b) { R.b = 1; som(m, 'o_agua', 0.7, M); } massa.poe({ cova: smooth(0, 0.35, k), agua: k }); } })); F.o.visible = false; balde.position.y = t.y; balde.rotation.set(0, w + 0.3, 0); som(m, 'chapa', 0.12, balde); L.solta();
}
async function amassa(m, K) {
  const { t, massa, L, pa2: pa, ton, bm } = K, w = t.yaw, a = pt(K, ...AMASSA), MO = K.S2 = {}; await m.usa(pt(K, -3.3, 3.05), 'Pegar na outra pá', 0, { r: 1.05, txt: 'Pega na pá encostada à parede', alt: 1.5 }); m.obj(''); L.ve([-0.75, 1.5, 6.9], [-2.6, 0.78, 4.0], 46, { ate: [-1.1, 1.4, 6.5], seg: 14 });
  await guiado(m, async G => {
    let s = 0; G.apos = (b, dt) => { s += dt; comPa(pa, b, MO, smooth(0, 0.6, s)); }; await m.dorme(0.5); await vaiPara(m, G, a, w, 1.3); const e0 = massa.e, M = new Mexe(pa, { d: 1.06, h: 0.14, mola: MO, cada: f => som(m, f ? 'cerdas' : 'o_terra', f ? 0.25 : 0.4, pa) }); let alvo = 0; G.apos = (b, dt) => { M.passo(b, dt, 1); if (e0.mexe < alvo) massa.poe({ mexe: min(alvo, e0.mexe + dt * 0.24), cova: max(0, e0.cova - dt * 0.35) }); };
    const r = await ritmo(m, { vezes: 4, texto: 'Mexer a massa', txt: 'Mexe a massa até ficar toda igual', vel: 2, largo: 0.24, cada: async k => { alvo = k / 4; M.volta(); await m.espera(() => !M.ocupado); } }); m.obj(''); m.d.torto = (m.d.torto || 0) + r.tortos; await m.espera(() => e0.mexe >= alvo - 0.01); m.junto(m.falas([[MESTRE, r.tortos > 2 ? 'Um bocado sopa, mas pega.' : 'Nem sopa nem pedra. Está no ponto.']]));
    // Para o balde, às pazadas
    const bx = t.em(...BALDE_M), yT = atan2(bx.x - a.x, bx.z - a.z), dT = hypot(bx.x - a.x, bx.z - a.z); await pede(m, 'balde', 'Encher o balde de massa', { quando: () => { m.obj('Enche o balde de massa'); return true; } }); m.obj('');
    for (let i = 0; i < 2; i++) { const z = new Pazada(pa, G, a, { yS: w, yT, hS: 0.12, hT: 0.34, dS: 0.98, dT, seg: 2.9, carga: K.lama2, mola: MO, cada: (k, P) => { if (k === 1) som(m, 'o_terra', 0.45, P); else { bm.cheio((i + 1) / 2); som(m, 'o_agua', 0.25, P); massa.poe({ areia: 0.72 - 0.1 * i }); } } }); G.apos = (b, dt) => { z.passo(b, dt); if (z.feito) comPa(pa, b, MO); }; await m.espera(() => z.feito); }
    G.yaw = w; G.x = a.x; G.z = a.z; G.la = true; await m.dorme(0.3); const c = t.em(MESA[0] + 0.1, MESA[1]), f = new Larga(pa, MO, o => crava(o, c.x, t.y + 0.1, c.z, w, 0.2, 0.1)); G.apos = (b, dt) => f.passo(b, dt); await m.espera(() => f.feito);
  }); L.solta();
  // Numa mão, até ao muro
  await m.usa(bm, 'Pegar no balde de massa', 0, { r: 1.5, txt: 'Leva a massa para o muro', alt: 1.2 }); m.obj(''); m.largaPeso(); await m.faz(m.maos.pega(bm, { uma: true })); m.peso = { m: bm, como: 'maos', b: m.p.b, c: m.maos }; { const q = t.em(-2.9, 5.5); m.junto(passeia(m, ton, [[q.x, q.z]], 1.2, w).then(() => { ton.face = true; })); }
  const d = vec(K, ...BALDE_MURO); await m.usa(pt(K, BALDE_MURO[0] + 0.1, BALDE_MURO[1] - 0.45), 'Pousar o balde', 0, { r: 0.9, txt: 'Pousa-o ao pé do muro' }); m.obj(''); await m.faz(m.maos.poe(d, { yaw: w })); m.peso = null; if (m.maos.o === bm) m.maos.larga(); bm.position.copy(d); bm.rotation.set(0, w, 0); bm.visible = true;
}

// ---------- 4. O muro ----------
const PE_Z = 6.47;
async function oMuro(m) {
  const K = sitio(m, 3), { t, L, muro, ton, nel, colher, maco } = K, { g, p } = m, w = t.yaw, S0 = cena(m).S; m.d.assenta = m.d.assenta || 0;
  { const a = t.em(-1.35, 5.2), b = t.em(-4.6, 5.5); m.junto(passeia(m, ton, [[b.x, b.z]], 1.2, w + 0.5)); nel.face = false; const c = t.em(-0.3, 5.35); m.junto(passeia(m, nel, [[c.x, c.z]], 1.2, w - 0.9)); } m.junto(m.falas([[MESTRE, 'Massa na fiada, bloco em cima, e o cordel é que manda.']]));
  const cam = (x, h = 0.8) => L.ve([x + 2.25, 1.5, 8.1], [x + 0.05, h, 6.55], 46, { ate: [x + 2.05, 1.42, 8.0], seg: 9, livre: true }), blocos = []; K.pilha?.forEach(o => o && (o.visible = true));
  // Do monte tiram-se um a um: cada par passa a dois blocos soltos
  const solta = k => { if (blocos[k]) return; const o = K.pilha[k], a = vec(K, ...MONTES[k]); m.tiraCoisa(o); K.pilha[k] = null; K.solido[k]?.(); blocos[k] = [0, 0.196].map(y => m.coisa(UM_BLOCO, a.x, a.y + y, a.z, { yaw: w })); }, ordem = [[1, 1], [1, 0], [3, 1], [3, 0]];
  const m0 = m.d.assenta; for (let j = m0; j < 4; j++) {
    const i = LANTES + j, c = PECAS[i], alto = pecaY(c), P0 = vec(K, c.x, MURO.z, alto), pe = pt(K, c.x, PE_Z); muro.poe(i);
    if (j % 2 === 0) { // massa para dois
      const x0 = c.x - BL.w / 2 + 0.03, x1 = c.x + BL.w * 1.5 - 0.03, xm = (x0 + x1) / 2, a = pt(K, xm, PE_Z); if (j > m0) await pede(m, 'massa', 'Pôr mais massa', { quando: () => { m.obj('Mais massa para os dois que faltam'); return true; } }); else await m.usa(a, 'Pôr massa na fiada', 0, { r: 1.1, txt: 'Põe massa na fiada, por baixo do cordel' }); m.obj(''); cam(xm); const cama = K.cama = m.coisa(b => { for (let k = 0; k < 9; k++) b.box(-0.42 + k * 0.0933, 0, -0.062 + (k % 3) * 0.004, -0.42 + (k + 1) * 0.0933 + 0.004, 0.02 + (k % 2) * 0.007, 0.062 - (k % 4) * 0.004, [0.27, 0.255, 0.225], null, true); }, 0, 0, 0), C0 = vec(K, x0, MURO.z, alto - 0.018), C1 = vec(K, x1, MURO.z, alto - 0.018); cama.rotation.y = w; cama.scale.x = 0.001;
      await faz(m, a, w, () => new Colher(colher, C1.clone(), C0.clone(), { seg: 3.4, cada: k => { som(m, 'cerdas', 0.2, C0); } }), { vel: 1.3, cada: (b, dt, o) => { const k = o.k || 0; cama.scale.x = max(0.001, k); cama.position.lerpVectors(C1, C0, k * 0.5); cama.position.y = C0.y; } }); K.bm.cheio(1 - 0.3 * (j / 2 + 1));
    }
    solta(ordem[j][0]); const o = blocos[ordem[j][0]][ordem[j][1]]; await pede(m, 'bloco', 'Assentar o bloco', { quando: () => { m.obj(`Assenta os blocos: ${j} de 4`); return p.st === 'foot' && !p.car; } }); m.obj(''); cam(c.x); const torto = (j % 2 ? -1 : 1) * 0.085; await m.faz(m.maos.pega(o, { yaw: w + PI / 2 })); m.peso = { m: o, como: 'maos', b: p.b, c: m.maos };
    await m.faz(m.maos.poe({ x: P0.x, y: P0.y + 0.02, z: P0.z }, { yaw: w + torto, rumo: w })); m.peso = null; if (m.maos.o === o) m.maos.larga(); o.position.set(P0.x, P0.y + 0.02, P0.z); o.rotation.set(0, w + torto, 0); som(m, 'chao', 0.3, o);
    // Duas pancadas e fica à medida do cordel
    await guiado(m, async G => { await vaiPara(m, G, pe, w, 1); const H = new Bate(maco, V(P0.x, P0.y + 0.2, P0.z), { cada: () => { som(m, 'chao', 0.35, o); poeira(m, P0.x, P0.y + 0.1, P0.z, 2, 0.12); } }); let q = 0; G.apos = (b, dt) => H.passo(b, dt); const r = await ritmo(m, { vezes: 2, texto: 'Bater no bloco', txt: 'Acerta-o pelo cordel', vel: 2.3, largo: 0.22, cada: async k => { H.bate(); await m.espera(() => H.deu); q = k / 2; o.rotation.y = w + torto * (1 - q); o.position.y = P0.y + 0.02 * (1 - q); await m.espera(() => !H.ocupado); } }); m.d.torto = (m.d.torto || 0) + r.tortos; m.obj(''); H.fim = true; await m.espera(() => H.feito); });
    m.tiraCoisa(o); muro.poe(i + 1); if (j % 2) { m.tiraCoisa(K.cama); K.cama = null; } m.d.assenta = j + 1; if (!j) m.junto(m.fala(MESTRE, 'O primeiro já fala. Diz que és de confiança.')); if (j === 2) m.junto(m.fala(NEL, 'Olha só! Já tens mão para isto.'));
  }
  await correODia(m, K, ordem, blocos); m.d.assenta = 0;
}
// O dia corre: a câmara fica quieta, o sol anda e o muro sobe
async function correODia(m, K, ordem, blocos) {
  const { t, L, muro, ton, nel, colher, maco, cordel } = K, { g, p } = m, w = t.yaw, N = PECAS.length - 1; await pede(m, 'dia', 'Trabalhar até às quatro', { quando: () => { m.obj('Continua: o muro é para acabar hoje'); return true; } }); m.obj(''); m.n.cine = true; L.ve([1.9, 1.9, 9.3], [-2.7, 0.85, 6.4], 46, { ate: [1.35, 1.75, 9.15], seg: 13, cine: true, dura: 1.2, livre: true });
  const h0 = g.sky.hour, h1 = 16.2; let h = h0, lado = 0; for (const o of blocos.flat()) if (o?.parent) o.visible = o.parent && true;
  m.junto(m.falas([[NEL, 'Passa mais um!'], [MESTRE, 'Direito, direito… Assim.'], [ADA, 'Está a ficar bonito. Visto da sombra.']]));
  await guiado(m, async G => {
    let k = 0, C0 = null; const ponto = f => { const n0 = clamp(MEIO + Math.floor(f * (N - MEIO)), 0, N - 1); return PECAS[n0]; }; await m.dorme(0.9);
    const T = 13; let s = 0; await m.espera(dt => {
      dt = dt || 0; s += dt; k = min(1, s / T); const alvo = lerp(h0, h1, smooth(0, 1, k)); if (alvo > h) { g.sky.avanca(alvo - h); h = alvo; g.sky.envT += dt * 3; } const n0 = k >= 1 ? N : MEIO + Math.floor(k * (N - MEIO)); if (n0 > muro.n) { if ((n0 - muro.n) && (n0 % 3 === 0)) som(m, 'chao', 0.2, V(...t.p(-3, 7), 0)); muro.poe(n0); const f = PECAS[min(N, n0)].f; cordel.scale.y = (pecaY({ f }) + BL.h + 0.1) / (pecaY({ f: 1 }) + BL.h + 0.1); } const pp = k > 0.66 ? 0.8 : k > 0.33 ? 0.65 : 0.5; if (pp !== K.p) { K.p = pp; K.O.sujo(); }
      if (!C0 || C0.feito) { const c = ponto(k), pe = t.em(clamp(c.x, -4.2, -1.9), PE_Z), y = pecaY(c), a = vec(K, c.x + 0.16, MURO.z, y), b = vec(K, c.x - 0.16, MURO.z, y); G.vai(pe.x, pe.z, w, 1.5); const H = C0 = new Colher(colher, a, b, { seg: 2.1, baixo: clamp(1.25 - y * 1.15, 0, 1) }); G.apos = (b, dt) => { if (G.la) H.passo(b, dt); }; } return k >= 1 && (C0.feito || s > T + 2.4);
    });
  }); for (const k of [0, 2]) { const o = K.pilha[k]; if (o && k === 0) { m.tiraCoisa(o); K.pilha[k] = null; K.solido[k]?.(); } } blocos.flat().forEach(o => o?.parent && m.tiraCoisa(o)); m.n.cine = false; L.solta();
  // O último é de quem joga
  const c = PECAS[N], P0 = vec(K, c.x, MURO.z, pecaY(c)), pe = pt(K, c.x - 0.06, PE_Z), a = vec(K, ...MONTES[1]), u = m.coisa(g => g.box(-0.098, 0, -0.08, 0.098, 0.192, 0.08, [0.3, 0.285, 0.26], null, true), a.x, a.y, a.z, { yaw: w }); m.junto(m.fala(MESTRE, 'O último é teu. Meio bloco, trabalho inteiro.')); await m.usa(u, 'Pegar no último bloco', 0, { r: 1.6, txt: 'Pega no meio bloco que falta' }); m.obj(''); await m.faz(m.maos.pega(u, {})); m.peso = { m: u, como: 'maos', b: p.b, c: m.maos };
  await m.usa(pe, 'Assentar o último bloco', 0, { r: 1.1, txt: 'Fecha o muro' }); m.obj(''); L.ve([c.x + 2.3, 1.6, 8.2], [c.x, 1.0, 6.55], 46, { ate: [c.x + 2.1, 1.52, 8.05], seg: 8, livre: true }); await m.faz(m.maos.poe({ x: P0.x, y: P0.y, z: P0.z }, { yaw: w, rumo: w })); m.peso = null; if (m.maos.o === u) m.maos.larga(); u.position.copy(P0); u.rotation.set(0, w, 0); som(m, 'chao', 0.35, u);
  await guiado(m, async G => { await vaiPara(m, G, pe, w, 1); const H = new Bate(maco, V(P0.x, P0.y + 0.2, P0.z), { baixo: 0, cada: () => som(m, 'chao', 0.35, u) }); G.apos = (b, dt) => H.passo(b, dt); for (let i = 0; i < 2; i++) { H.bate(); await m.espera(() => !H.ocupado); } H.fim = true; await m.espera(() => H.feito); }); m.tiraCoisa(u); muro.poe(PECAS.length); await m.dorme(0.5); L.solta();
}

// ---------- 5. A jorna ----------
async function aJorna(m) {
  const K = sitio(m, 4), { t, L, ton, nel } = K, { p } = m, w = t.yaw, C0 = cena(m), v = carrinha(m, lugar(m)); if (!C0.sentado && !C0.ad) instala(m, K, true);
  // O nível em cima do muro: a bolha é que fala
  const a = t.em(-3.0, 6.35), N0 = vec(K, -2.9, MURO.z, MURO.base + MURO.fiadas * BL.h + 0.006), nv = m.coisa(NIVEL, N0.x, N0.y, N0.z, { yaw: w }); nv.visible = false; await passeia(m, ton, [[a.x, a.z]], 1.3, w); ton.face = false; nv.visible = true; let s = 0; L.ve([-0.8, 1.6, 8.0], [-2.95, 1.1, 6.5], 42, { ate: [-1.0, 1.55, 7.85], seg: 7, livre: true });
  ton.aposPose = (b, dt) => { s += dt; const k = smooth(0, 0.5, s) * (1 - smooth(3.4, 3.9, s)), y = b.root.rotation.y; inclina(b, 0.34 * k); b.bones[4].rotateX(0.3 * k); A.copy(N0).addScaledVector(B.set(cos(y), 0, -sin(y)), -0.2); A.y += 0.06; mao(b, 'D', A, k, C.set(0, -1, 0), B.set(sin(y), 0, cos(y)), 0.35, true); A.copy(N0).addScaledVector(B.set(cos(y), 0, -sin(y)), 0.2); A.y += 0.06; mao(b, 'E', A, k, C.set(0, -1, 0), B.set(sin(y), 0, cos(y)), 0.35, true); };
  const bom = (m.d.torto || 0) < 5; m.d.bom = bom ? 1 : 0; await m.dorme(1.2); await m.falas([[MESTRE, bom ? 'A bolha nem se mexe. Quem te ensinou?' : 'Hum. Torto, mas com personalidade.'], [TU, bom ? 'O cordel.' : 'É arte moderna, Mestre.']]); ton.aposPose = null; for (const l of ['E', 'D']) if (ton._b) maoLivre(ton._b, l); m.tiraCoisa(nv);
  { const b = t.em(-1.2, 5.3); let ja = 0, s = 0; m.junto(passeia(m, ton, [[b.x, b.z]], 1.3, w + 0.9).then(() => { ton.face = true; ja = 1; })); L.solta(); await m.espera(dt => (s += dt || 0) > 5 || ja && s > 0.6); } await m.usa(ton, 'Receber a jorna', 0, { r: 2.3, alt: 1.7, txt: 'Recebe a jorna do Mestre Tonecas' }); m.obj('');
  const q = { x: 0, z: 0 }; { const dx = p.pos.x - ton.pos.x, dz = p.pos.z - ton.pos.z, l = hypot(dx, dz) || 1; q.x = ton.pos.x + dx / l * 0.95; q.z = ton.pos.z + dz / l * 0.95; } const yaw = atan2(ton.pos.x - q.x, ton.pos.z - q.z); ton.face = false; ton.yaw = yaw + PI; L.ve(o => { const X = (q.x + ton.pos.x) / 2, Z = (q.z + ton.pos.z) / 2; o.set(X + cos(yaw) * 1.9 + sin(yaw) * 0.1, t.y + 1.5, Z - sin(yaw) * 1.9); }, o => o.set((q.x + ton.pos.x) / 2, t.y + 1.22, (q.z + ton.pos.z) / 2), 46, { dura: 0.6, livre: true }); await guiado(m, G => vaiPara(m, G, q, yaw, 1.2)); await paga(m, ton, 2);
  const KZ = 2400, mais = 500; const r = await m.escolha('troco', ton, MESTRE, ['Dois mil e quatrocentos. Conta sempre à minha frente.', '(Há uma nota de 500 a mais no maço.)'], [{ t: 'Mestre, deu-me uma nota a mais.', v: 'devolve' }, { t: 'Está certo. Até à próxima, Mestre!', v: 'guarda' }]);
  if (r === 'devolve') { m.d.jorna = KZ + 300; await m.falas([[MESTRE, 'Eu sei. Queria ver se contavas.'], [MESTRE, 'Toma 300 de prémio, e a porta aberta.']]); m.fama({ r: 3 }); m.g.audio.ui?.(1); } else { m.d.jorna = KZ + mais; await m.falas([[MESTRE, 'Certo? Hum. Então está certo.'], [NEL, 'Ui… Ele conta sempre duas vezes.']]); m.fama({ r: -2 }); } L.solta();
  // Farda fora e para casa
  m.junto(m.fala(NEL, 'O capacete fica, o kumbu vai!')); await m.corta(['Fim do dia', 'Lavam-se as mãos e a colher'], () => { if (p.traje) { p.traje = null; m.n.m.perfil?.poeCorpo?.(); } m.fardado = false; const b = t.em(0.9, 8.9); m.poeJogador(b.x, b.z, w - 0.6); const e = comAdao(m), c = t.em(-0.2, 8.7); e.senta = 0; e.gesto?.(0, 0); e.pos.set(c.x, m.chao(c.x, c.z), c.z); });
  v.lock = null; v.cenario = false; const d = berma(m), fam = m.escolheu('plano') === 'familia'; await viagem(m, v, d, { txt: 'Leva o Sô Adão para casa', corte: ['De volta à banda', 'O sol já vai baixo'], falas: [[ADA, 'Então? Ainda queres ser pedreiro?'], [TU, 'Pergunta-me amanhã, quando sentir os braços.'], r === 'devolve' ? [ADA, 'Vi-te devolver a nota. Isso vale mais que 500.'] : [ADA, 'O Tonecas nunca se engana nas contas. Só para saberes.'], fam ? [ADA, 'Quem levanta um muro levanta uma casa.'] : [ADA, 'Hoje dormes sem ninguém te embalar.']] }); await m.sai('Sai da carrinha'); if (berma(m).longe) await m.corta(['De volta à ilha', 'A última chata do dia'], () => { const a = C0.q.em(2, 6); m.poeJogador(a.x, a.z, C0.q.yaw + PI); });
}
// Recomeçar numa parte: quem joga aparece já no sítio dela, com a hora certa
const prepara = (i, h, x, z, yaw) => async m => { m.hora(h); const K = sitio(m, i), a = K.t.em(x, z), v = carrinha(m, lugar(m)); m.poeJogador(a.x, a.z, K.t.yaw + yaw); if (i === 1) { carga(m, v); comAdao(m).pos.set(...(([X, Z]) => [X, m.chao(X, Z), Z])(K.t.p(-0.6, 8.8))); } else { v.lock = 'Agora trabalha-se', v.cenario = true; instala(m, K, true); await veste(m, K.F); } K.O.sujo(); await m.dorme(0.3); };
export const passos = [
  { nome: 'A caminho da obra', prepara: m => { const s = berma(m); m.hora(7.2); m.poeJogador(s.passeio.x, s.passeio.z, s.yaw); }, faz: aCaminho },
  { nome: 'Os blocos', prepara: prepara(1, 7.9, 1.4, 9.4, 0.6), faz: osBlocos },
  { nome: 'A massa', prepara: prepara(2, 8.5, -0.4, 6.9, PI), faz: aMassa },
  { nome: 'O muro', prepara: prepara(3, 9.3, -2.2, 5.7, 0), faz: oMuro },
  { nome: 'A jorna', prepara: prepara(4, 16.3, -1.9, 5.6, 0), faz: aJorna },
];
