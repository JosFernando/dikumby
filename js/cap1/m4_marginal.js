// Capítulo 1, missão 4: «Marginal acima». Começa onde a terceira acaba: os dois no carro, o saco na mala e a polícia a chegar. A Lueji é levada à
// vista; foge-se pela Marginal; no armazém abre-se o portão à mão, arruma-se o carro, fecha-se, conta-se tudo em cima da mesa e fazem-se quatro
// embrulhos; vai-se para casa de candongueiro, bate-se a três portas e acaba-se sentado ao lado da Mamã Joaquina, até ser noite.
// Nada se salta, ninguém dispara e ninguém se magoa. Tudo inventado, sem instruções a sério.
import { col } from '../geo.js';
import { mao, maoLivre } from '../gente/maos.js';
import { gesto, inclina } from '../gente/gestos.js';
import { POSE } from '../gente/poses.js';
import { atira } from '../missoes/notas.js';
import { passeia } from '../missoes/luz_ajuda.js';
import { quintal, rua } from '../trilhos/comum.js';
import { berma } from './linha.js';
import { CARROS, Muda, SACO, SACO_A } from './m2_preparos.js';
import { E, F, ROUPA, despe, eixos, embrulho, encomendaFardas, fardaDele, soUm, veste } from './m3_pecas.js';
import { Armazem, LATA, MACO, MESA, PANO, PORTA, RISCO, TROUXA, puxa, saiPelaPorta } from './m4_pecas.js';
import { cenario as cozinhaDe } from './m1_kumbu.js';
import { Boleia, Fita, Planos, Sono, V, guiado, pede, sentaPessoa, sossego, vaiPara } from './cenas.js';
import { fmtKz, lerp, smooth } from '../util.js';
const { sin, cos, atan2, hypot, PI, min, max, abs, round } = Math, DED = 'Dedé', LUE = 'Lueji', AGE = 'Agente', JOA = 'Mamã Joaquina', MOT = 'Motorista', OESTE = -PI / 2;
const A = V(), B = V(), P0 = V(), D0 = V(), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
const RUA = { x: -332.75, z: 171.5, yaw: PI }, SITIO = [-216.4, -368, 0], PUNHADO = 150;
const bruta = m => m.mod.esc.assalto !== 'calada', tipoDe = esc => CARROS[esc.carro] ? esc.carro : 'kota', saque = m => max(600, (m.mod.esc.saque || 4700) - PUNHADO * (m.d.notas || 0)), diz = (m, e, t, seg = 2.6) => { if (e && !e.gone) m.g.vida.fala.diz(e, t, seg); };
const dia = (m, h) => { const a = m.g.sky.hour; m.hora(a > 8 && a < 15 ? max(a, h) : h); };

// ---------- O que todos os passos usam ----------
const cena = m => m.cap ||= (() => { if (m.g.sky.weather !== 'limpo') m.tempo('limpo'); const q = { y: 0, yaw: 0, p: (x, z) => [x, z] }; return { q, L: new Planos(m, q), S: new Sono(m) }; })();
// O armazém ergue-se com o ecrã escuro, no princípio de cada passo que o usa, e fica até ao fim da missão
function casa(m) { const K = cena(m); if (K.A) return K.A; const a = K.A = new Armazem(m.g, SITIO); m.g.traffic.desocupa(SITIO[0] + 1.4, SITIO[1] - 4, 11); a.mostra(true); let on = 1; m.junto(m.espera(dt => { if (on) a.update(dt || 0); return !on; })); m.noFim(() => { on = 0; a.tira(); K.A = null; }); return a; }
const noA = a => (x, y, z) => o => o.copy(a.em(x, z, y));
function carro(m, a) {
  const K = cena(m); let v = K.v; if (v && !v.removed) return v; const t = tipoDe(m.mod.esc); a ||= RUA; m.g.traffic.desocupa(a.x, a.z, 7); v = m.carroEm(t, a.x, a.z, CARROS[t].cor, { yaw: a.yaw, op: { dirt: 0.25 } }); if (a.y !== undefined) v.teleport(a.x, a.y + 0.14, a.z, a.yaw); if (v.asp?.gente) v.asp.gente = []; for (const k of v.wheels || []) k.aro = CARROS[t].aro;
  v.lock = null; v.owned = true; v.ctl.hand = 1; soUm(m, v); m.cuida(v, 'O carro da fuga ficou pelo caminho'); if (!K.saco) { K.saco = m.jaNoCarro(v, m.coisa(SACO, 0, 0, 0)); K.saco.scale.setScalar(0.86 + 0.3 * min(1, (m.mod.esc.saque || 4700) / 7000)); } return K.v = v;
}
const lookDele = m => m.d.farda ? fardaDele() : 'dede';
function dede(m, a) { const K = cena(m); if (K.dd && !K.dd.gone) return K.dd; if (!a && m.quem && !m.quem.gone && !m.d.farda) return K.dd = m.quem; a ||= { x: m.p.pos.x + 1.5, z: m.p.pos.z, yaw: 0 }; return K.dd = m.pessoa(lookDele(m), a.x, a.z, a.yaw || 0, { nome: DED, y: a.y }); }
const comDede = (m, on = true) => { const K = cena(m), e = dede(m); m.companheiro(e, on); const k = on && m.comp.find(k => k.e === e); if (k) k.quem = e => { K.dd = e; }; };
const aoVolante = (m, v) => { const p = m.p; if (p.car !== v) { if (p.car) p.exit(); p.place(v.pos.x + v.fwd.z * 1.8, v.pos.y + 0.2, v.pos.z - v.fwd.x * 1.8, 0); p.enter(v, true); } p.cam.t = null; m.g.focus.copy(v.pos); };
// Quem veio connosco no carro, já lá dentro
async function osDois(m, a) { const v = carro(m, a); if (m.quem && !m.quem.gone) { m.some(m.quem); m.quem = null; } const s = v.world(V(-1.9, 0, 0.3), V()); dede(m, { x: s.x, z: s.z, yaw: a.yaw }); comDede(m); aoVolante(m, v); m.n.m.frota?.semCartao?.(); return v; }
const fardados = async m => { if (bruta(m)) return; m.d.farda = 1; encomendaFardas(m); await veste(m); };
// A sirene ao longe, enquanto on.k > 0
const sirene = m => { const s = { k: 1 }; let t = 0; m.junto(m.espera(() => { if (!s.k) return true; if (m.g.time > t) { t = m.g.time + 1.15; m.g.audio.fundo?.('r_sirene', 0.13 * s.k, 1.3); } return false; })); return s; };

// ---------- 1. Sirenes ----------
// Duas argolas e três elos, entre os pulsos de quem vai algemado
const ALGEMAS = g => { const c = col('#c9ccd0'); for (const s of [-1, 1]) { const L = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * 2 * PI; L.push([s * 0.062 + cos(t) * 0.034, sin(t) * 0.034, 0]); } g.tube(L, 0.0055, 6, c); } g.tube([[-0.028, 0, 0], [0, -0.008, 0], [0.028, 0, 0]], 0.004, 5, c); };
function algemada(m, e) { const o = m.coisa(ALGEMAS, e.pos.x, -50, e.pos.z), C = V(); e.aposPose = b => { eixos(b.root.rotation.y); const y = b.root.position.y + 0.97 * (e.escala || 1); C.set(b.root.position.x, y, b.root.position.z).addScaledVector(F, 0.27); for (const s of [1, -1]) { P0.copy(C).addScaledVector(E, 0.052 * s); mao(b, s > 0 ? 'E' : 'D', P0, 1, D0.copy(E).multiplyScalar(-s).addScaledVector(BAIXO, 0.35), B.copy(F).addScaledVector(BAIXO, 0.5), 0.55, true); } o.position.copy(C).addScaledVector(F, -0.075); o.position.y += 0.03; o.rotation.set(-0.5, b.root.rotation.y, 0, 'YXZ'); }; return o; }
async function sirenes(m) {
  const { g, p } = m, K = cena(m), y = m.chao(-329, 178), S = sirene(m); let v, u, on = 1; await m.corta(null, async () => {
    K.L.ve([-337.3, y + 1.3, 163.2], [-333.4, y + 0.85, 182], 40, { cine: true, dura: 0 }); dia(m, 10.2); casa(m); await fardados(m); v = await osDois(m, RUA); v.ctl.hand = 1; m.semPolicia(); g.traffic.desocupa(-335.5, 190, 32); u = m.carroEm('policia', -335.2, 211, undefined, { yaw: PI, meu: false }); u.siren = true; u.driver = { npc: 1 }; u.ctl.hand = 1;
  }); p.preso = true; m.noFim(() => { p.preso = false; }); sossego(m, { x: -328, z: 178 }, 9);
  m.junto(m.espera(() => { if (!on || u.removed) return true; const s = u.pos.z - 181.6; u.ctl.hand = s < 0.5 ? 1 : 0; u.ctl.steer = 0; u.ctl.throttle = s > 12 && u.speed < 11 ? 0.7 : 0; u.ctl.brake = s < 12 && u.speed > max(1.5, s) ? 0.7 : 0; return false; }));
  let lue, a1, a2; const agente = (x, z, w) => m.pessoa('policia', x, z, w, { nome: AGE, face: false, set: { intocavel: true } }), chama = () => {
    lue = m.pessoa('lueji', -323.3, 177.7, OESTE, { nome: LUE, face: false }); algemada(m, lue); u.driver = null; a1 = agente(-322.6, 178.75, OESTE); a2 = agente(-331.0, 183.4, PI); m.junto(passeia(m, lue, [[-326.2, 177.75], [-328.3, 178.3]], 1.05, atan2(RUA.x + 328.3, RUA.z - 178.3))); m.junto(passeia(m, a1, [[-325.6, 178.9], [-327.5, 179.5]], 1.05, OESTE));
  };
  await m.cena([
    { de: [-337.3, y + 1.3, 163.2], ate: [-336.6, y + 1.2, 164.6], olha: [-333.4, y + 0.85, 182], fov: 40, fala: [DED, 'Baixa a cabeça! Já chegaram.'] },
    { de: [-331.2, y + 1.62, 172.4], ate: [-330.9, y + 1.6, 173.0], olha: [-325.4, y + 1.2, 178.0], fov: 46, faz: chama, fala: [AGE, 'A senhora trabalhava na caixa 3. Vem connosco.'] },
  ]);
  await m.cena([{ de: [-330.7, y + 1.5, 176.0], ate: [-330.5, y + 1.5, 176.35], olha: lue, fov: 27, fala: [LUE, 'Eu só conto dinheiro, senhor agente.'] }]); const h = v.S.H || 1.5, l = v.S.L / 2;
  await m.cena([{ de: [-1.0, h * 0.88, l + 0.45], ate: [-0.9, h * 0.88, l + 0.35], olha: [-0.3, h * 0.72, 0], fov: 36, fala: [DED, 'Ela ficou para nós podermos sair.'] }, { de: [1.0, h * 0.88, l + 0.4], olha: [0.3, h * 0.72, 0], fov: 36, fala: ['Tu', 'E nós voltamos por ela.'] }], { base: v });
  a2.yaw = atan2(RUA.x - a2.pos.x, RUA.z - a2.pos.z); a2.gesto?.(POSE.aponta, 5); await m.cena([{ de: [-330.0, y + 1.78, 185.2], ate: [-330.15, y + 1.74, 184.8], olha: [-332.7, y + 0.95, 171.5], fov: 44, fala: [AGE, 'Ali! São aqueles dois!'] }]);
  K.L.solta(); p.preso = false; on = 0; u.ctl.hand = 1; u.driver = null; S.k = 0; K.fica = [lue, a1, a2, u]; m.junto(m.espera(() => v.removed || hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) > 130).then(() => largaBanco(m)));
}
const largaBanco = m => { const K = cena(m); for (const o of K.fica || []) if (o.wheels) { if (!o.removed) o.remove(); } else m.some(o); K.fica = null; };

// ---------- 2. Marginal acima ----------
const CONSELHO = { kota: ['Um kota destes ninguém repara nele.', 'Vira a esquina e eles já nem sabem quem és.'], cupe: ['Este anda! Deixa-os comer poeira.', 'Na recta ninguém te apanha.'], jipe: ['Este sobe passeios e tudo!', 'Eles pela estrada, tu por onde quiseres.'] }, FOLGA = { kota: 0.9, cupe: 0.35, jipe: 0.35 };
async function sobe(m) {
  const { g, n, p } = m, K = cena(m), P = g.police, v = carro(m), T = g.traffic, tp = tipoDe(m.mod.esc), a = casa(m), meta = a.em(0, 5.2), [px, pz] = [meta.x, meta.z]; comDede(m); if (p.car !== v) await m.entra(v, 'Entra no carro da fuga'); v.ctl.hand = 0; T.calmo = 0.6; m.noFim(() => { T.calmo = 1; });
  const teto = bruta(m) ? 3 : 2; P.on = true; P.heat = teto; P.seen = 0; P.quando = g.time; P.t = 7; P.blockT = 999; m.d.notas ||= 0; let t = 0, tx = '', chegam = 2, prox = 1.6, notas = 3 - m.d.notas, passou = false, bloq = 0, av = 0, disse = 0, folga = 0; const rasto = [], longe = (u, q) => hypot(u.v.pos.x - q.x, u.v.pos.z - q.z);
  m.junto(m.falas([[DED, 'Viram-nos! Arranca! Marginal acima!'], [DED, CONSELHO[tp][0]], [DED, 'Se colarem, atira notas pela janela!']]));
  await m.espera(dt => {
    t += dt || 0; P.quando = g.time; /* o carro da fuga foi bem arranjado: aguenta as pancadas todas até ao armazém */ if (v.health < 24) v.health = 24; /* bater neles não chama mais polícia do que a que a história pede */ if (P.heat > teto) P.heat = teto; if (P.level && !passou) P.seen = min(P.seen, 6); if (p.car !== v) { if (tx !== 'v') { tx = 'v'; m.obj('Volta para o carro'); } m.marcaEm(v, 2.4, 3); g.setRoute(v.pos.x, v.pos.z, true); return false; }
    /* as duas primeiras patrulhas saem logo de ali de trás */ if (chegam && t > prox) { prox = t + 1; const s = P.origem(34, 80, P.C = P.campo(v.pos.x, v.pos.z)), d = s && T.spawn('policia', s); if (d?.v) { chegam--; prox = t + 4; d.v.siren = true; d.mode = 'chase'; d.v.o.full = false; d.v.tune = 1.12; P.units.push({ v: d.v, d, bias: chegam ? 2 : -2, veT: 0, lento: 0 }); } }
    /* quem ficou muito para trás volta a aparecer no rasto, onde não se está a olhar */ const ur = rasto[rasto.length - 1]; if (!ur || hypot(ur.x - v.pos.x, ur.z - v.pos.z) > 9) { rasto.push({ x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: atan2(v.fwd.x, v.fwd.z), v: v.speed }); if (rasto.length > 14) rasto.shift(); }
    if (!passou && t > folga && v.speed > 8) for (const u of P.units) { if (u.para > g.time || longe(u, v.pos) < 100 || u.block || T.visible(u.v.pos.x, u.v.pos.y, u.v.pos.z)) continue; const s = rasto.find(s => { const d = hypot(s.x - v.pos.x, s.z - v.pos.z); return d > 42 && d < 85 && s.v > 6 && T.clear(s.x, s.z, 6) && !T.visible(s.x, s.y, s.z); }); if (!s) continue; folga = t + 6; u.v.teleport(s.x, s.y + 0.1, s.z, s.yaw); const V0 = min(22, v.speed + 2); u.v.body.setLinvel({ x: sin(s.yaw) * V0, y: 0, z: cos(s.yaw) * V0 }, true); u.lento = u.veT = 0; break; }
    /* a meio da avenida há um bloqueio, com um buraco por onde se passa */ const naAv = v.pos.x < -322; if (!bloq && naAv && v.pos.z < -20 && v.pos.z > -230 && v.fwd.z < -0.7 && v.speed > 9) { const k = P.units.length; P.roadblock(v, 3); if (P.units.length > k) { bloq = 1; m.junto(m.fala(DED, 'Bloqueio! Procura o buraco!')); } }
    if (!passou && (v.pos.z < -205 || t > 25 && !naAv && v.pos.z < 130 || t > 95)) { passou = true; P.blockT = 999; m.junto(m.falas([[DED, bloq && naAv ? 'Passámos! Agora some-te da vista.' : 'Isso! Agora some-te da vista.'], [DED, CONSELHO[tp][1]]])); } if (passou && P.level && !P.sees) P.seen += (dt || 0) * (FOLGA[tp] + (t > 150 ? 1.5 : 0)); if (passou) P.blockT = 999;
    const lv = P.level, d = hypot(v.pos.x - px, v.pos.z - pz), k = !passou ? 'a' : lv ? 'd' : 'g'; if (k !== tx) { tx = k; m.obj(k === 'a' ? 'Foge pela Marginal acima' : k === 'd' ? 'Despista a polícia' : 'Leva o carro para o armazém do Bungo'); if (k === 'g') m.junto(m.fala(DED, disse++ ? 'Outra vez livres. Vamos ao armazém.' : 'Perderam-nos! O meu tio tem um armazém no Bungo.')); }
    K.kr = k === 'a' ? { x: -336, z: -230, yaw: PI } : { x: px, z: pz, yaw: a.yaw + PI / 2 }; if (k === 'a') { m.marcaEm({ x: -336, y: 0, z: -230 }, 4, 5); g.setRoute(-336, -230, true); } else if (k === 'g') { m.marcaEm(meta, 2.8, 3.4); g.setRoute(px, pz, true); } else m.semMarca();
    const perto = P.units.filter(u => longe(u, v.pos) < 48 && !(u.para > g.time) && !u.block); if (notas > 0 && lv && v.speed > 3 && perto.length && n.accao('m:notas', `Atirar notas pela janela · ${notas}`, { d: 0 })) { notas--; m.d.notas++; atira(g, v.world(V(-v.S.W / 2 - 0.3, 1.3, -0.2)), v.vel); ['Chefe, é kumbu!', 'Pára, pára! É dinheiro!', 'Só uma nota, chefe!'].forEach((t, i) => { if (perto[i]) diz(m, perto[i].v, t); }); for (const u of perto) u.para = g.time + 7; }
    if (k !== 'g') { if (d < 9 && g.time > av) { av = g.time + 7; g.hud.toast('Ainda te estão a ver. Dá mais uma volta', 'alerta'); } return false; } return d < 5.4 && v.speed < 1.4;
  }); m.semMarca(); m.obj(''); m.semPolicia(); T.calmo = 1;
}

// ---------- 3. O armazém ----------
async function arruma(m) {
  const K = cena(m), { g, p } = m, a = casa(m), v = carro(m), L = K.L, no = noA(a); m.semPolicia(); sossego(m, a.em(0, 4), 9); sossego(m, a.em(1.4, -5), 6); m.junto(m.fala(DED, 'Portão à mão, que a luz aqui vai e vem.')); await m.usa(a.em(0, 0.95), 'Abrir o portão', 0, { r: 1.7, alt: 1.8, txt: 'Sai do carro e abre o portão' }); m.obj(''); v.ctl.hand = 1;
  comDede(m, false); let dd = dede(m); const [ax, az] = a.p(-3.0, 1.2); m.junto(m.anda(dd, ax, az, { v: 1.9, r: 0.3, yaw: a.yaw + 1.9 })); L.ve(no(3.7, 1.72, 2.6), no(-0.1, 1.25, 0.55), 50, { ate: no(3.4, 1.8, 2.9), seg: 4, dura: 0 }); await puxa(m, a, 1, 1); L.solta(); p.cam.yaw = p.yaw; p.cam.t = null;
  m.junto(m.fala(DED, 'Mete-o devagar, até ao risco amarelo.')); const alvo = a.em(0, RISCO), h = v.S.L / 2; K.kr = { x: alvo.x, z: alvo.z, yaw: a.yaw + PI }; let tx = '', av = 0, q0 = 0; await m.espera(dt => {
    if (p.car !== v) { if (tx !== 'v') { tx = 'v'; m.obj('Volta para o carro'); } m.marcaEm(v, 2.4, 3); return false; } if (tx !== 'g') { tx = 'g'; m.obj('Mete o carro no armazém, até ao risco'); v.ctl.hand = 0; } m.marcaEm(alvo, 1.7, 2.2); g.setRoute(alvo.x, alvo.z, true); if (v.speed > 0.4) { q0 = 0; return false; }
    const [x, z] = a.local(v.pos.x, v.pos.z), f = v.fwd.x * a.S + v.fwd.z * a.C, bem = a.carro === v && z < -(h + (f < 0 ? 1.45 : 0.5)) && z > -10 + h + (f > 0 ? 1.4 : 0.35); if (bem) return (q0 += dt || 0) > 0.35; if (g.time > av && abs(x) < 3 && z < 1.5) { av = g.time + 6; g.hud.toast(z > -4 ? 'Mais um bocado para dentro' : 'Endireita o carro entre os riscos'); } return false;
  }); m.semMarca(); m.obj(''); v.ctl.hand = 1; await m.sai('Sai do carro'); const e = dd; m.junto(passeia(m, e, [a.p(-1.75, 1.1), a.p(-1.75, -0.75), a.p(2.7, -1.1), a.p(2.9, -3.4)], 1.7, a.yaw - PI / 2));
  await m.usa(a.em(0, -1.0), 'Fechar o portão', 0, { r: 1.6, alt: 1.8, txt: 'Fecha o portão por dentro', quando: () => a.local(e.pos.x, e.pos.z)[1] < -0.7 }); m.obj(''); L.ve(no(3.9, 1.8, -3.5), no(-0.2, 1.2, -0.65), 52, { ate: no(3.6, 1.75, -3.2), seg: 4, dura: 0 }); await puxa(m, a, 0, -1); m.M.guards = []; m.olha(e, p); L.ve(no(1.35, 1.6, -1.55), e, 36, { ate: no(1.5, 1.58, -1.75), seg: 4, dura: 0 }); await m.fala(DED, 'Pronto. Aqui não há sirene que nos ache.'); L.solta(); p.cam.yaw = a.yaw + PI + 0.5; p.cam.t = null;
}

// ---------- 4. Contar o kumbu ----------
// Pela calada: a farda sai atrás da cortina, uma peça de cada vez por cima do varão
async function outraVezNos(m) {
  const K = cena(m), { g } = m, a = casa(m), L = K.L, no = noA(a); a.cortina(true); m.junto(m.fala(DED, 'Primeiro as fardas. Tu ali atrás, eu aqui.')); await m.usa(a.em(PANO.x - 0.55, PANO.z + 0.45), 'Tirar a farda', 0, { r: 1.4, alt: 1.6, txt: 'Tira a farda atrás da cortina' }); m.obj('');
  await guiado(m, async G => {
    L.ve(no(3.4, 1.75, PANO.z + 3.3), no(4.2, 1.15, PANO.z), 46, { ate: no(3.6, 1.7, PANO.z + 3.0), seg: 9 }); await vaiPara(m, G, a.em(PANO.x - 0.5, PANO.z + 0.2), a.yaw + PI, 1.6, 3); await vaiPara(m, G, a.em(PANO.x - 0.42, PANO.z - 0.72), a.yaw + PI / 2, 1.6, 3); await vaiPara(m, G, a.em(PANO.x + 1.35, PANO.z - 0.72), a.yaw, 1.6, 3); m.some(K.dd); K.dd = null; m.d.farda = 0; const c = a.em(1.9, -9.0); dede(m, { ...c, yaw: a.yaw });
    for (const [q, x] of [['#2f6e8f', 0.95], ['#27617e', 1.75]]) { g.audio.ruido?.('o_pano', 0.6); const w = a.em(PANO.x + x, PANO.z + 0.02, 2.0), o = m.coisa(ROUPA(q), w.x, w.y, w.z, { yaw: a.yaw }); let u = 0; await m.espera(dt => { u += dt || 0; o.position.y = w.y + 0.22 * (1 - smooth(0, 0.28, u)); o.rotation.z = 0.1 * sin(u * 9) * max(0, 1 - u * 1.6); return u > 0.7; }); if (q === '#2f6e8f') { despe(m); G.vai(...a.p(PANO.x + 1.35, PANO.z - 0.72), a.yaw, 1); } }
    g.audio.ruido?.('o_fecho', 0.4); await m.dorme(0.5); await vaiPara(m, G, a.em(PANO.x - 0.42, PANO.z - 0.72), a.yaw - PI / 2, 1.6, 3); await vaiPara(m, G, a.em(PANO.x - 0.6, PANO.z + 0.9), a.yaw, 1.7, 3);
  }); L.solta(); m.p.cam.t = null; await m.fala(DED, 'Agora sim. Já me chamavam engenheiro.');
}
async function conta(m) {
  const K = cena(m), { g, p } = m, a = casa(m), v = carro(m, noLugar(m)), L = K.L, no = noA(a), Y = MESA.y; if (m.d.farda) await outraVezNos(m); let dd = dede(m); comDede(m, false);
  const mesa = (x, y, z) => a.em(MESA.x + x, MESA.z + z, Y + y), poe = (f, x, y, z, yaw = 0) => { const q = mesa(x, y, z); return m.coisa(f, q.x, q.y, q.z, { yaw: a.yaw + yaw }); }; m.junto(passeia(m, dd, [a.p(2.6, -4.6), a.p(2.6, -6.15), a.p(MESA.x + 0.1, MESA.z - 0.8)], 1.8, a.yaw)); const lata = poe(LATA, -0.72, 0, -0.26);
  m.junto(m.fala(DED, 'Traz o saco para a mesa. Vamos ver o que há.')); await m.tira(v, K.saco, { texto: 'Tirar o saco', txt: 'Tira o saco da mala', r: 1.6, alt: 1.2 }); const s = mesa(0.52, 0, 0.02), ao = a.em(MESA.x + 0.45, MESA.z + 0.85); await m.poe({ x: s.x, y: s.y, z: s.z, yaw: a.yaw + 0.12 }, { texto: 'Pousar o saco', txt: 'Põe o saco em cima da mesa', r: 1.5, alt: 1.3, quando: () => hypot(p.pos.x - ao.x, p.pos.z - ao.z) < 0.95 }); m.obj('');
  const meu = a.em(MESA.x - 0.02, MESA.z + 0.76), geral = seg => L.ve(no(1.75, 1.95, -3.35), no(4.0, 0.98, -5.3), 41, { ate: no(1.95, 1.85, -3.5), seg, dura: 0.7 }), saco = K.saco; geral(16); let ab = null; const total = saque(m), resto = total;
  await guiado(m, async G => {
    let mu = [], md = [], w = 1; const usa = (b, dt, L2) => { for (const q of L2) if (!q.feito) q.passo(b, dt); }; await vaiPara(m, G, meu, a.yaw + PI, 1.4, 4); G.apos = (b, dt) => { inclina(b, 0.1 * w); usa(b, dt, mu); }; dd.face = false; dd.yaw = a.yaw; dd.aposPose = (b, dt) => { inclina(b, 0.1); usa(b, dt, md); }; m.noFim(() => { if (!dd.gone) dd.aposPose = null; });
    const acabou = () => { let t = 0; return m.espera(dt => (t += dt || 0) > 4 || [...mu, ...(dd._b && dd.visto !== false ? md : [])].every(q => q.feito)); };
    await pede(m, 'abre', 'Abrir o saco'); g.audio.ruido?.('o_fecho', 0.6); { const u = saco.position.clone(); u.y += 0.2; const f = { position: u.clone() }; mu = [new Muda(f, u.clone().addScaledVector(A.set(-a.C, 0, a.S), 0.3), { seg: 1.2, alto: 0, topo: 0, dobra: 0.12 })]; } await m.dorme(0.7); ab = m.coisa(SACO_A, saco.position.x, saco.position.y, saco.position.z, { yaw: a.yaw }); ab.scale.setScalar(0.92); saco.visible = false; await acabou();
    /* os maços: um de cada um, até o saco ficar leve */ const N = 4, pilha = [[], []], de = () => mesa(0.52, 0.17, 0.02); let k = 0; const barra = () => g.hud.race(null, null, null, k / N, `${fmtKz(round(total * k / N))} contados`); m.noFim(() => g.hud.race()); m.obj('Conta o kumbu');
    for (; k < N;) { await pede(m, 'maco', k ? 'Tirar mais um maço' : 'Tirar um maço'); const i = k, x = m.coisa(MACO(i), ...de().toArray(), { yaw: a.yaw + 0.1 }), z = m.coisa(MACO(i + 1), ...de().toArray(), { yaw: a.yaw - 0.1 }); pilha[0].push(x); pilha[1].push(z); g.audio.ruido?.('o_papel', 0.4); mu = [new Muda(x, mesa(-0.1, i * 0.027, 0.17), { seg: 1.25, dobra: 0.1, aoLargar: () => g.audio.ruido?.('o_papel', 0.5) })]; md = [new Muda(z, mesa(0.02, i * 0.027, -0.19), { seg: 1.35, dobra: 0.1, lado: 'E' })]; m.junto(m.dorme(0.9).then(() => { k = i + 1; barra(); })); m.junto(m.fala(DED, ['Um para aqui, outro para ali.', 'Cheira a banco. Cheira bem.', 'Nunca contei tanto. Já perdi a conta uma vez.', `Está certo: ${fmtKz(total)}!`][i])); await acabou(); await m.espera(() => k > i); }
    /* e lá no fundo, o pano da kixikila */ m.obj(''); await pede(m, 'pano', 'Tirar o embrulho da kixikila'); const kx = embrulho(g); kx.position.copy(mesa(0.52, 0.12, 0.02)); kx.rotation.y = a.yaw; kx.scale.setScalar(0.92); g.scene.add(kx); m.noFim(() => kx.removeFromParent()); mu = [new Muda(kx, mesa(-0.42, 0, 0.1), { seg: 1.7, topo: 0.19, alto: 0.2 })]; await m.dorme(0.5); m.junto(m.fala(DED, 'O pano da kixikila! Ninguém lhe mexeu.')); await acabou();
    L.ve(no(2.7, 1.62, -4.05), no(3.72, 0.84, -5.28), 40, { ate: no(2.75, 1.55, -4.15), seg: 8, dura: 0.7 }); await pede(m, 'quatro', 'Dividir pelas quatro'); g.audio.ruido?.('o_pano', 0.6); K.tr = [0, 1, 2, 3].map(i => { const o = poe(TROUXA(i), -0.62 + i * 0.17, 0, 0.27 - (i % 2) * 0.06, i); o.scale.setScalar(0.001); return o; }); let t = 0; const T = 3.6, ant = G.apos;
    G.apos = (b, dt) => { t += dt; const u = smooth(0, 0.35, t) * (1 - smooth(T - 0.4, T, t)); inclina(b, 0.1 + 0.16 * u); eixos(b.root.rotation.y); for (const s of [1, -1]) { const q = mesa(-0.4 + sin(t * 2.1) * 0.13 - s * 0.1, 0.09 + 0.03 * sin(t * 6.4 + s), 0.18); mao(b, s > 0 ? 'E' : 'D', q, u, P0.copy(BAIXO).addScaledVector(E, -0.4 * s), D0.copy(F).addScaledVector(BAIXO, 0.4), 0.55, true); } }; await m.espera(() => { kx.scale.setScalar(max(0.001, 0.92 * (1 - smooth(0.7, 2.9, t)))); K.tr.forEach((o, i) => { const s = smooth(0.7 + i * 0.6, 1.2 + i * 0.6, t); if (s > 0 && !o.som) { o.som = 1; g.audio.ruido?.('o_pano', 0.35); } o.scale.setScalar(max(0.001, s)); }); return t >= T; }); kx.visible = false; G.apos = ant; for (const l of ['E', 'D']) maoLivre(p.b, l);
    await m.fala(DED, 'Quatro famílias, quatro embrulhos.'); geral(20); w = 0.4; const r = await m.escolha('resto', dd, DED, ['O delas está separado. Isto aqui é a mais.', `São ${fmtKz(resto)}. O que fazemos?`], [{ t: 'Guardamos para tirar a Lueji de lá.', v: 'lueji' }, { t: 'Dividimos com as vizinhas.', v: 'vizinhas' }, { t: 'Metade para mim, metade para ti.', v: 'meu' }]); w = 1; m.d.paga = r === 'meu' ? round(resto / 2) : r === 'vizinhas' ? 400 : 700;
    const junta = P => { const q = P[0]; for (const o of P.slice(1)) q.attach(o); return q; }, some = o => () => { o.visible = false; g.audio.ruido?.('o_papel', 0.5); }, x = junta(pilha[0]), z = junta(pilha[1]), peito = (b, s) => { eixos(b.root.rotation.y); return b.root.position.clone().addScaledVector(F, 0.16).addScaledVector(E, 0.13 * s).setY(b.root.position.y + 1.02); }, para = r === 'meu' ? [peito(p.b, -1), dd._b ? peito(dd._b, 1) : mesa(0, 0.2, -0.6)] : r === 'vizinhas' ? [mesa(-0.5, 0.06, 0.24), mesa(-0.2, 0.06, 0.24)] : [mesa(-0.72, 0.05, -0.26), mesa(-0.72, 0.07, -0.26)];
    mu = [new Muda(x, para[0], { seg: 1.5, aoLargar: some(x) })]; md = [new Muda(z, para[1], { seg: 1.6, lado: 'E', aoLargar: some(z) })]; m.junto(m.fala(DED, r === 'meu' ? 'Justo. Suámos os dois por ele.' : r === 'vizinhas' ? 'Elas vão chorar. E eu também, mas escondido.' : 'Então esta lata é da Lueji. Ninguém lhe toca.')); await acabou(); x.visible = z.visible = false; if (r === 'lueji') m.mod.esc.fundo = resto;
    await pede(m, 'mochila', 'Guardar os embrulhos na mochila'); for (const [i, j] of [[0, 1], [2, 3]]) { mu = [[i, 'E', 1], [j, 'D', -1]].map(([k, lado, s]) => { eixos(p.b.root.rotation.y); const q = p.b.root.position.clone().addScaledVector(F, -0.12).addScaledVector(E, 0.3 * s).setY(p.b.root.position.y + 1.2); return new Muda(K.tr[k], q, { seg: 1.5, lado, alto: 0.1, topo: 0.09, dobra: 0.08, aoLargar: () => { K.tr[k].visible = false; g.audio.ruido?.('o_fecho', 0.3); } }); }); await acabou(); K.tr[i].visible = K.tr[j].visible = false; }
  }); dd.aposPose = null; g.hud.race(); m.d.contado = 1; if (ab) m.tiraCoisa(ab); void lata; L.solta(); p.cam.t = null;
}
const noLugar = m => { const a = casa(m), q = a.em(0, RISCO); return { x: q.x, y: q.y, z: q.z, yaw: a.yaw + PI }; };

// ---------- 5. Para casa ----------
const alvoCasa = (m, q) => { const s = rua(m, q); return { p: { x: s.passeio.x, z: s.passeio.z }, longe: s.longe }; };
async function boleia(m) {
  const K = cena(m), { g, p } = m, a = casa(m), L = K.L, no = noA(a), dd = dede(m), { p: fim } = alvoCasa(m, quintal(m)); m.junto(m.falas([[DED, 'Eu durmo aqui, com o carro. De noite pinto-o.'], [DED, 'Vai entregar isso. Elas não dormem há três semanas.']])); const f = a.em(PORTA.x + 0.12, -0.8); await m.usa(f, 'Abrir a porta', 0, { r: 1.4, alt: 1.6, txt: 'Sai pela porta pequena' }); m.obj(''); m.olha(dd, p); dd.gesto?.(POSE.acena, 3);
  sossego(m, a.em(PORTA.x, 1.5), 4); await saiPelaPorta(m, a, () => L.ve(no(PORTA.x - 1.7, 1.7, 3.4), no(PORTA.x, 1.2, 0), 46, { ate: no(PORTA.x - 1.9, 1.65, 3.7), seg: 5, dura: 0.5 })); L.solta(); p.cam.yaw = a.yaw + 1.2; p.cam.t = null;
  const pe = a.em(8.6, 1.2); let Bo = K.B = null; const nova = () => { const B2 = new Boleia(m, { tipo: 'candongo', cor: '#2b78bd', look: 'lotad', nome: MOT, convite: 'Entrar no candongueiro' }); B2.aoChegar = () => m.junto(m.fala(MOT, 'Há lugar! Há lugar! Para onde é?')); const nv = (x, y, z) => o => { const v = B2.v; v.world(o.set(x, 0, z), o); o.y = v.pos.y + y; return o; }; B2.vista = q => { L.ve(nv(-3.5, 1.55, q === 'sobe' ? 3.5 : 3.9), nv(-0.85, 0.95, 0.35), 46, { ate: nv(-3.0, 1.5, q === 'sobe' ? 3.0 : 4.2), seg: 3, dura: 0.6 }); if (q === 'desce') m.junto(m.dorme(2.1).then(() => { L.solta(); p.cam.t = null; })); }; return B2; };
  for (;;) { Bo = K.B = nova(); const alvo = { x: pe.x, z: pe.z }; m.junto(Bo.espera(alvo)); let ja = null; await m.espera(() => { if (Bo.perdeu) return true; const ca = Bo.st === 'espera'; if (ca !== ja) { ja = ca; m.obj(ca ? 'Entra no candongueiro' : 'Apanha um candongueiro no passeio'); } const q = ca ? Bo.v.pos : alvo; m.marcaEm(ca ? Bo.v : { x: q.x, y: m.chao(q.x, q.z), z: q.z }, ca ? 2.4 : 1.2, ca ? 3 : 2); g.setRoute(q.x, q.z, true); return !!Bo.dentro; }); m.semMarca(); if (Bo.dentro) break; }
  m.obj(''); const v = Bo.v; await m.dorme(1.3); Bo.fechaPorta(); await m.dorme(0.9); L.solta(); if (!Bo.parte(fim)) m.falha('O candongueiro não encontrou caminho'); await m.dorme(1.2);
  await m.cena([
    { de: [3.4, 1.7, 7.4], ate: [0.7, 1.6, 4.2], olha: [0.05, 1.25, 0.6], fov: 42, fala: [MOT, 'Já ouviste? Assaltaram o Banco da Baía!'] },
    { de: [-2.9, 1.6, -0.2], ate: [-2.5, 1.5, -0.5], olha: [-0.3, 1.2, -1.1], fov: 40, fala: ['Tu', 'Ai sim? E quantos eram?'] },
    { de: [2.5, 1.5, 1.7], ate: [2.2, 1.45, 1.35], olha: [0.4, 1.28, 0.95], fov: 38, fala: [MOT, 'Uns doze! Com helicóptero e tudo.'] },
    { de: [0.7, 3.1, -9.5], ate: [0.7, 2.7, -8.4], olha: [0, 1.5, 14], fov: 56, fala: [MOT, 'O meu primo viu. Estava em Viana, mas viu.'] },
  ], { base: v }); m.obj('Aprecia a viagem até casa');
  const falas = [[430, [[MOT, 'Dizem que só levaram o que era do povo.'], ['Tu', 'Então devem ser boa gente.']]], [230, [[MOT, 'Mas prenderam uma moça da caixa. Coitada.']]], [45, [[MOT, 'É aqui, não é? Guarda bem essa mochila.']]]]; await m.espera(() => { if (Bo.st === 'chegou' || Bo.st === 'saiu' || Bo.st === 'fim') return true; if (falas.length && Bo.falta < falas[0][0] && !Bo.pulo) { const [, X] = falas.shift(); if (!(Bo.falta < falas[0]?.[0])) m.junto(m.falas(X)); } if (Bo.falta > 120 && m.n.accao('cap:salta', 'Adiantar caminho', { d: 0.5, tecla: 'G', sempre: true })) m.junto(Bo.salta()); return false; }); if (Bo.perdeu) m.falha('O candongueiro ficou pelo caminho');
  if (Bo.st === 'chegou') { m.obj('Sai do candongueiro'); await m.espera(() => Bo.st === 'saiu' || Bo.st === 'fim'); } m.obj('');
}

// ---------- 6. Porta a porta ----------
const VIZ = [['Dona Rosalina', 'zunga6', 1, 'Olha quem é! Que cara é essa?', 'Aiué! É mesmo o meu pano!', 'Com isto já compro a arca dos sumos.', 'E ainda vem mais? Deus te pague!'], ['Tia Fina', 'costur', 2, 'Quem é? Ah, és tu! O que trazes aí?', 'Não acredito… está aqui tudo!', 'É a matrícula do meu neto. Vai ser engenheiro!', 'Está mais do que eu lá pus!'], ['Dona Madó', 'igreja1', 3, 'Já por aqui? Aconteceu alguma coisa?', 'Três semanas a rezar por isto.', 'E eu que já tinha dito adeus ao telhado.', 'Isto é demais. Come cá no domingo!']];
// Três portas da rua, perto do quintal de quem joga; onde não houver portas, três sítios do passeio
function portas(m) {
  const K = cena(m); if (K.D) return K.D; const q = quintal(m), a = q.em(2, 7), C = m.n.m.portas?.C, L = []; for (const d of C?.perto(a.x, a.z, 85, 120) || []) { if (L.length > 2) break; const f = { x: d.x + d.nx * 1.0, z: d.z + d.nz * 1.0 }, [lx, lz] = q.local(d.x, d.z); if (abs(lx) < 6 && lz < 4.4 && lz > -5 || abs(d.y - m.chao(f.x, f.z)) > 0.5 || L.some(o => o.casa === d.casa || hypot(o.x - d.x, o.z - d.z) < 5) || !m.c.acha(f.x, f.z, 0.35, 0.9)) continue; L.push(d); }
  for (let i = 0; L.length < 3 && i < 14; i++) { /* onde as casas não têm porta para a rua, elas esperam no passeio */ const l = (i % 2 ? -1 : 1) * (7 + (i >> 1) * 4.5), b = berma(m.g, a, -1.5, l), longe = hypot(b.x - a.x, b.z - a.z) > 45, w = q.yaw + (i - 1) * 0.7, s = longe ? m.livre({ x: a.x + sin(w) * (7 + i * 2), z: a.z + cos(w) * (7 + i * 2) }, 0.5, 10) : m.c.acha(b.x, b.z, 0.4, 1.2); if (!s || L.some(o => hypot(o.x - s.x, o.z - s.z) < 5)) continue; const y = m.chao(s.x, s.z), v = longe ? w + PI : b.yaw + (hypot(a.x - s.x - cos(b.yaw), a.z - s.z + sin(b.yaw)) < hypot(a.x - s.x + cos(b.yaw), a.z - s.z - sin(b.yaw)) ? PI / 2 : -PI / 2); L.push({ x: s.x, z: s.z, y, nx: sin(v), nz: cos(v), rua: 1 }); } return K.D = L;
}
// O embrulho sai da mochila, passa por cima do ombro e vem ao peito
async function daMochila(m, i) {
  const o = m.coisa(TROUXA(i), 0, -50, 0), p = m.p; o.scale.setScalar(1.25); m.g.audio.ruido?.('o_fecho', 0.35); await guiado(m, async G => { let u = null; G.apos = (b, dt) => { if (!u) { eixos(b.root.rotation.y); const r = b.root.position; o.position.copy(r).addScaledVector(F, -0.12).addScaledVector(E, -0.27).setY(r.y + 1.12); u = new Muda(o, r.clone().addScaledVector(F, 0.34).addScaledVector(E, -0.04).setY(r.y + 1.02), { seg: 1.5, alto: 0.08, topo: 0.09, dobra: 0.04 }); } u.passo(b, dt); }; let t = 0; await m.espera(dt => (t += dt || 0) > 1.15 || u?.feito); G.apos = null; }); m.maos.ja(o); m.peso = { m: o, como: 'maos', b: p.b, c: m.maos }; return o;
}
async function entrega(m, e, o) { await pede(m, 'da', 'Entregar o embrulho'); m.peso = null; await m.faz(m.maos.da(e)); if (m.maos.o === o) m.maos.larga(); }
async function vizinha(m, k, d) {
  const K = cena(m), { g, n, p } = m, L = K.L, X = n.m.portas, [nome, look, cor, f0, f1, f2, f3] = VIZ[k], w = atan2(-d.nx, -d.nz), tx = d.nz, tz = -d.nx, pt = (t, y, b) => o => o.set(d.x + d.nx * b + tx * t, d.y + y, d.z + d.nz * b + tz * t), frente = { x: d.x + d.nx * 1.0, y: d.y, z: d.z + d.nz * 1.0 }; const calma = sossego(m, frente, 3.4); let e;
  const lado = [1, -1].map(s => { const c = pt(1.7 * s, 1.5, 2.7)(V()), l = hypot(c.x - frente.x, c.z - frente.z), h = g.phys.cast(frente.x, d.y + 1.5, frente.z, (c.x - frente.x) / l, 0, (c.z - frente.z) / l, l + 0.3); return [h ? h.timeOfImpact ?? 0 : 9, s]; }).sort((a, b) => b[0] - a[0])[0], filma = seg => { if (lado[0] > 1.7) L.ve(pt(1.7 * lado[1], 1.62, 2.7), pt(0, 1.25, 0.35), 42, { ate: pt(1.55 * lado[1], 1.6, 2.45), seg, dura: 0.7 }); };
  if (d.rua) { e = m.pessoa(look, d.x, d.z, atan2(d.nx, d.nz), { nome, set: { semCesto: true } }); m.obj(`Leva o embrulho à ${nome}`); await m.usa(e, `Falar com a ${nome}`, 0, { r: 2.2, alt: 1.6 }); m.obj(''); filma(16); await guiado(m, G => vaiPara(m, G, frente, w, 1.5, 3)); p.preso = true; m.noFim(() => { p.preso = false; }); }
  else {
    await m.usa(frente, `Bater à porta da ${nome}`, 0, { r: 1.5, alt: 1.8, txt: `Bate à porta da ${nome}` }); m.obj(''); filma(20); await guiado(m, G => vaiPara(m, G, frente, w, 1.5, 3)); p.preso = true; m.noFim(() => { p.preso = false; }); gesto(g, 'mexe', { seg: 1, alvo: V(d.x, d.y + 1.35, d.z) }); await m.dorme(0.16); g.audio.ruido?.('d_bate', 0.6); await m.dorme(1.3); m.junto(m.fala(nome, 'Já vai!', 1.2)); await m.dorme(1.1); X.abre(d, 0); g.audio.porta?.('madeiraAbre', d.x, d.y + 1, d.z); m.noFim(() => { if (X.viva === d) X.larga(); });
    e = m.pessoa(look, d.x - d.nx * 0.55, d.z - d.nz * 0.55, atan2(d.nx, d.nz), { nome, y: d.y, face: false, set: { semCesto: true } }); let t = 0; await m.espera(dt => { t += dt || 0; const s = smooth(0, 0.85, t); X.folha(min(1, t / 0.55)); e.pos.x = d.x + d.nx * lerp(-0.55, 0.3, s); e.pos.z = d.z + d.nz * lerp(-0.55, 0.3, s); return t > 0.9; });
  }
  await m.fala(nome, f0); const o = await daMochila(m, cor); await entrega(m, e, o); await m.falas([[nome, f1], [nome, m.escolheu('resto') === 'vizinhas' ? f3 : f2]]); e.gesto?.(POSE.acena, 1.4); await m.dorme(0.8); p.preso = false;
  if (d.rua) { m.junto(m.dorme(1).then(() => { if (!e.gone) { e.leva = null; o.dono = null; m.tiraCoisa(o); } })); } else { let t = 0; const x0 = e.pos.x, z0 = e.pos.z; await m.espera(dt => { t += dt || 0; const s = smooth(0, 0.8, t); e.pos.x = lerp(x0, d.x - d.nx * 0.6, s); e.pos.z = lerp(z0, d.z - d.nz * 0.6, s); return t > 0.85; }); o.dono = null; e.leva = null; m.tiraCoisa(o); m.some(e); X.fechaEm(0); } L.solta(); p.cam.t = null; calma();
}
async function entregas(m) { const D = portas(m), n0 = m.d.dadas || 0; if (!cena(m).C) { const C = cena(m).C = cozinhaDe(m.g); m.noFim(() => C.tira()); } m.junto(m.fala('Tu', 'Primeiro as vizinhas. A Mamã fica para o fim.')); for (let k = n0; k < 3; k++) { await vizinha(m, k, D[k]); m.d.dadas = k + 1; } }

// ---------- 7. A Mamã Joaquina ----------
const joaquina = m => { const K = cena(m), q = quintal(m); if (K.e && !K.e.gone) return K.e; const a = q.em(-2.45, 0.42); return K.e = m.pessoa('mama5', a.x, a.z, q.yaw + 0.85, { nome: JOA, y: q.y }); };
async function mama(m) {
  const K = cena(m), { g, n, p } = m, q = quintal(m), S = K.S, sky = g.sky, L = new Planos(m, q); if (!K.C) { const C = K.C = cozinhaDe(g); m.noFim(() => C.tira()); } const e = joaquina(m); await m.usa(e, 'Falar com a Mamã Joaquina', 0, { r: 2.2, alt: 1.6, txt: 'Leva o último embrulho à Mamã Joaquina' }); m.obj('');
  L.ve([0.3, 1.6, 2.5], [-2.0, 1.2, 0.6], 44, { ate: [0.1, 1.55, 2.3], seg: 9 }); await m.fala(JOA, 'Voltaste! Então? Diz-me que sim.'); p.preso = true; m.noFim(() => { p.preso = false; }); const o = await daMochila(m, 0); await entrega(m, e, o); await m.falas([[JOA, 'Três anos de peixe seco… está aqui tudo.'], [JOA, 'E a minha filha? Porque é que não veio contigo?']]); p.preso = false;
  L.segue([1.2, 1.95, -0.6], 56); const b = q.em(4.0, 1.62); m.junto((async () => { await passeia(m, e, [q.p(-0.6, 2.75), q.p(3.7, 2.55), q.p(4.02, 0.92)], 1.3); const w = q.yaw - PI / 2; const c = q.em(4.55, 0.92); await sentaPessoa(m, e, { x: c.x, z: c.z }, w, 0.46); K.sentada = 1; })()); await m.usa({ x: b.x, y: q.y, z: b.z }, 'Sentar ao lado dela', 0, { r: 1.5, alt: 1.2, txt: 'Senta-te no banco com a Mamã' }); m.obj('');
  L.ve([1.35, 1.38, 0.05], [4.45, 0.98, 1.24], 40, { ate: [1.6, 1.32, 0.2], seg: 26 }); const c = q.em(4.55, 1.62), pe = q.em(4.02, 1.62), f = new Fita(), f2 = new Fita(), HA = V(), HB = V(); let fl = ''; await S.senta({ x: c.x, z: c.z, y: q.y, h: 0.46, yaw: q.yaw - PI / 2, px: pe.x, pz: pe.z }, (bo, dt) => { if (e._b && K.sentada) e._b.bones[4].getWorldPosition(HA); f2.passo(bo, dt, K.sentada && e._b ? HA : null, fl === 'Tu' ? 1 : 0); });
  { let t = 0; await m.espera(dt => K.sentada || (t += dt || 0) > 9); } const ant = e.aposPose; e.aposPose = (bo, dt, x) => { ant?.(bo, dt, x); p.b.bones[4].getWorldPosition(HB); f.passo(bo, dt, HB, fl === JOA && !e.leva ? 1 : 0); }; m.noFim(() => { if (!e.gone) e.aposPose = null; });
  /* o sol põe-se enquanto se conversa */ const h0 = sky.hour, h1 = 18.45, tot = ((h1 - h0) % 24 + 24) % 24; sky.so(); let u = 0, vai = 1; m.junto(m.espera(dt => { if (u < 1) { u = min(1, u + (dt || 0) * vai / 24); sky.hour = (h0 + tot * smooth(0, 1, u)) % 24; sky.envT += (dt || 0) * 3; } return false; }));
  const falas = async X => { for (const [quem, t] of X) { fl = quem; await m.fala(quem, t); } fl = ''; }; await falas([['Tu', 'Levaram-na, mamã. Ficou para nós sairmos.'], [JOA, 'A Lueji não roubou. Ela devolveu.'], ['Tu', 'Eu sei. E vou buscá-la.']]); const r = await m.escolha('jura', e, JOA, ['Isso é promessa ou é conversa?'], [{ t: 'É promessa, mamã.', v: 'promessa' }, { t: 'É plano. O Dedé já está a pensar.', v: 'plano' }]);
  vai = 3; await falas([[JOA, r === 'plano' ? 'O Dedé a pensar? Então reza-se também.' : 'Então amanhã levas-lhe comida.'], [JOA, 'Naquela casa a sopa é água. E ela gosta de funge.']]); L.ve([1.6, 1.32, 0.2], [4.45, 0.98, 1.24], 40, { ate: [-1.4, 4.5, 2.6], olhaAte: [6.4, 2.6, -1.2], seg: 8, dura: 0.6, cine: true }); { let t = 0; await m.espera(dt => { t += dt || 0; return t > 7.5 && u >= 1 || t > 12; }); }
  await m.corta(['Fim do capítulo 1', 'O Assalto'], async () => { L.solta(); if (S.S.q) S.S.fecha(true); const k = q.em(1.9, 2.2); m.poeJogador(k.x, k.z, q.yaw + PI, q.y); sky.hour = 18.6; sky.envT = 99; void n; void o; }, 2.6);
}

// ---------- Os recomeços: tudo no sítio, sem repetir o que já se viu ----------
const aoPortao = async m => { dia(m, 10.4); const a = casa(m), q = a.em(0, 5.2); await fardados(m); const v = await osDois(m, { x: q.x, z: q.z, yaw: a.yaw + PI / 2 }); v.ctl.hand = 1; m.semPolicia(); };
const laDentro = async (m, farda) => { dia(m, 10.6); const a = casa(m); if (farda) await fardados(m); carro(m, noLugar(m)); m.M.guards = []; m.semPolicia(); if (m.quem && !m.quem.gone) { m.some(m.quem); m.quem = null; } const d = a.em(3.6, -3.7); dede(m, { ...d, yaw: a.yaw - 1.2 }); const q = a.em(2.2, -3.1); m.poeJogador(q.x, q.z, a.yaw + PI, q.y); };
export const passos = [
  { nome: 'Sirenes', faz: sirenes },
  { nome: 'Marginal acima', prepara: async m => { dia(m, 10.2); casa(m); await fardados(m); const v = await osDois(m, RUA); v.ctl.hand = 1; m.d.notas = 0; }, faz: sobe },
  { nome: 'O armazém', prepara: aoPortao, faz: arruma },
  { nome: 'Contar o kumbu', prepara: m => laDentro(m, true), faz: conta },
  { nome: 'Para casa', prepara: m => laDentro(m, false), faz: boleia },
  { nome: 'Porta a porta', prepara: m => { dia(m, 11.5); m.semPolicia(); const q = quintal(m), a = q.em(2, 6); m.poeJogador(a.x, a.z, q.yaw); }, faz: entregas },
  { nome: 'A Mamã Joaquina', prepara: m => { dia(m, 12); m.semPolicia(); const q = quintal(m), a = q.em(1.9, 5.2); m.d.dadas = 3; m.poeJogador(a.x, a.z, q.yaw + PI); }, faz: mama },
];
