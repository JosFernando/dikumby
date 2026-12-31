// «A kixikila», a primeira história do jogo. Missão 1: o assalto ao banco. A poupança das vizinhas sumiu-se no Banco da Baía e
// está na caixa 17, em nome do Dom Falcato. Entra-se de dia, com senha na mão, e espera-se que a luz vá. Ninguém dispara e
// ninguém se magoa. Sala: golpe_sala.js; guardas: vigias.js; disco: segredo.js; a missão 2 está em fuga.js. Tudo inventado.
import { fmtKz } from '../util.js';
import { POSE } from '../gente/poses.js';
import { mao, maoLivre } from '../gente/maos.js';
import { gesto, gestoDe } from '../gente/gestos.js';
import { Guia } from '../gente/guia.js';
import { carGeo } from '../carbody.js';
import { aBordo } from '../veiculos/passageiro.js';
import { comVista, naSala, paraRua, paraSala, passeia, ponho, semFicarDentro, todos, V } from './luz_ajuda.js';
import { PORTA, S0 } from './golpe_sala.js';
import { Vigias } from './vigias.js';
import { segredo } from './segredo.js';
import { atira } from './notas.js';
import { zona as bairroDe } from '../mapa.js';
const { PI, sin, cos, hypot, atan2, min, max, abs, round, random } = Math, SUL = PI, LESTE = PI / 2, OESTE = -PI / 2, AZUL = '#2b78bd';
export const DED = 'Dedé', LUE = 'Lueji', JOA = 'Mamã Joaquina', ZE = 'Sô Zé', NEV = 'Sô Neves', LTEL = 'Lueji (telefone)', FEC = 'Kota Fechadura (telefone)';
export const tira = L => L[(random() * L.length) | 0]; const PRACA = { x: -152.4, z: 316.6 }, FILA = [-178, -171.6, -165.2, -158.8], RUA = { x: -327.4, z: 177.7, yaw: OESTE };

// ---------- Onde tudo começa: ao pé da banda de quem joga ----------
export const banda = n => { const B = n.m.perfil?.partida?.(); return B?.missao ? { x: B.missao[0], z: B.missao[1], nome: B.nome, chata: !!B.chata } : { x: -351, z: 18, nome: 'Marginal' }; };
// Um lugar à volta do ponto de partida, a d metros, virado para ele
export const aoLado = (m, a, d) => { const B = banda(m.n), q = m.livre({ x: B.x + sin(a) * d, z: B.z + cos(a) * d }, 0.7, 14); return { x: q.x, z: q.z, yaw: atan2(B.x - q.x, B.z - q.z) }; };
// Quem já tem namoro fica amigo da Lueji; os outros escolhem na caixa 3
export const comprometido = n => !!(n.m.amores?.namoro || n.m.familia?.juntos);

// ---------- O táxi do Dedé ----------
const dono = v => { v.semCobrador = true; v.cond = { pele: 0, roupa: 0, P: { look: 'dede', v: 0, escala: 1 } }; return v; };
/* a forma fina faz-se já, com o ecrã preto: sem ela ninguém se vê sentado */ const taxi = (m, x, z, yaw, meu) => carGeo('candongo', 0) && dono(m.carroEm('candongo', x, z, AZUL, { yaw, meu }));
// O Dedé passa para o banco do lado
export function aoLadoDoDede(m, v) { const G = v.asp?.gente; if (!G) return; const i = m.g.companhia?.livre?.(v)?.i ?? 1, o = [i, 0, 0]; o.P = { look: 'dede', v: 0, escala: 1 }; G.push(o); m.noFim(() => { const k = v.asp?.gente?.indexOf(o) ?? -1; if (k >= 0) v.asp.gente.splice(k, 1); }); }

async function viagem(m) {
  const { g, n, p } = m; m.d.alertas = 0; m.d.sacos = 0; g.fade(1); await m.dorme(0.7); n.m.telemovel?.fecha?.(); m.semPolicia(); m.hora(9.55); const v = taxi(m, -333.7, 432, PI, false); v.fwd && g.focus.copy(v.pos); m.condutor(v, { x: -340, z: 60 }, { limite: 12.5, jeito: 0.9 }); aBordo(p, v, { sentou() {}, saiu() {}, para() {} }, 1); g.sky.envT = 99;
  const C = m.cena([
    { de: [3.6, 1.75, 7.6], ate: [0.5, 1.6, 3.9], olha: [0.05, 1.25, 0.8], fov: 42, fala: [DED, 'Entras, tiras senha e vais à caixa 3. É lá que está a Lueji.'] },
    { de: [-2.7, 1.5, 1.75], ate: [-2.3, 1.45, 1.35], olha: [-0.4, 1.26, 0.95], fov: 40, fala: [LTEL, 'A luz vai às dez. Aqui vai sempre às dez, ninguém estranha.'] },
    { de: [0.7, 3.1, -9.5], ate: [0.7, 2.7, -8.4], olha: [0, 1.5, 14], fov: 56, fala: [FEC, 'O cofre é comigo. Eu falo, tu rodas o disco.'] },
    { de: [2.7, 1.5, 1.6], ate: [2.3, 1.45, 1.25], olha: [0.4, 1.28, 0.95], fov: 40, fala: [DED, 'E eu fico à porta, com o motor a trabalhar. Se ele pegar.'] },
  ], { base: v }); g.fade(0); await C; await m.corta(['Banco da Baía', '9h45, na Marginal'], () => chegada(m, v));
}
// A carrinha encostada à porta do banco e o jogador no passeio
function chegada(m, v) {
  const { p } = m; if (p.car) p.exit(); m.hora(9.75); m.semPolicia(); if (!v || v.removed) v = taxi(m, -332.75, 168.5, PI, false); else { v.driver?.larga?.(); v.driver = v.ai = null; v.teleport(-332.75, m.chao(-332.75, 168.5) + 0.12, 168.5, PI); v.ctl.throttle = v.ctl.steer = 0; v.ctl.hand = 1; }
  const R = m.n.m.musica?.mostra; if (R) R.t = R.ab = 0; m.d.v = v; aoLadoDoDede(m, v); m.poeJogador(-327.2, 174.4, 0.95); m.g.focus.copy(m.p.pos); m.g.sky.envT = 99;
}

// ---------- Dentro do banco ----------
const sede = n => n.salas.get('sede'), daqui = (s, q) => [q.x - s.O.x, q.z - s.O.z]; export const ponto = (s, x, z) => { const q = s.mundo(x, 0, z); return { x: q.x, y: q.y, z: q.z }; };
const bate = (m, txt) => { const A = m.g.audio; A.tone?.(240, 38, 1.1, 0.2, 'sawtooth'); A.burst?.(0.2, 900, 120, 0.25); if (txt) m.g.hud.toast(txt); };
// Uns recados da sala, em balões por cima das cabeças
export const diz = (m, e, t, seg = 2.6) => { if (e && !e.gone) m.g.vida.fala.diz(e, t, seg); };
export async function espalha(m, L) { for (const [e, t, d] of L) { diz(m, e, t); await m.dorme(d ?? 1.1); } }
// Volta a pôr a cena como estava para tentar outra vez a partir de uma parte
async function dentro(m, P, modo = 'escuro') { const { n } = m; chegada(m); sede(n)?.banco?.normal(); const s = await paraSala(m, 'sede', { ...RUA }, P); s.banco.normal(); s.banco.presa = true; if (modo !== 'dia') escurece(m, s); return s; }
function escurece(m, s) { const b = s.banco; b.poe('escuro'); b.portinhola(true); m.some(b.G.ze.e); }
export const semFicar = m => { semFicarDentro(m, ['sede'], () => ({ ...RUA })); m.noFim(() => { const b = sede(m.n)?.banco; if (b) b.normal(); m.p.furtivo = false; m.p.aposPose = null; m.p.b.larga?.(); }); };

async function senha(m) {
  const { g, n, p } = m; semFicar(m); if (n.dentro?.id !== 'sede') { sede(n)?.banco?.normal(); m.obj('Entra no Banco da Baía'); g.setRoute(PORTA.x, PORTA.z); await m.espera(() => { m.marcaEm({ x: PORTA.x - 0.9, y: PORTA.y, z: PORTA.z }, 1.1, 2.4); return n.dentro?.id === 'sede'; }); m.semMarca(); }
  const s = n.dentro, b = s.banco; b.normal(); b.presa = true; const G = b.G, fila = G.fila.map(o => o.e), sent = G.sentados.map(o => o.e); await m.dorme(0.5);
  await m.usa(ponto(s, 2.0, 9.3), 'Tirar senha', 0.6, { r: 1.7, gesto: 'mexe', alt: 1.7, txt: 'Tira uma senha na máquina' }); g.audio.tone?.(880, 1180, 0.09, 0.1, 'triangle'); g.hud.toast('Senha 88 · estão a chamar a 12'); diz(m, sent[2], 'A 88? Traz o almoço.', 3.2); m.junto((async () => { await m.dorme(3); diz(m, fila[0], 'Estou aqui desde as sete.'); await m.dorme(4); diz(m, fila[2], 'Hoje há sistema?'); await m.dorme(2.2); diz(m, G.caixa2.e, 'Há, mas está lento.'); })());
  const e = G.lueji.e && !G.lueji.e.gone ? G.lueji.e : naSala(m, s, 'lueji', S0.lueji[0], S0.lueji[1], 0, { nome: LUE }); m.d.lue = e; m.obj('Fala com a Lueji, na caixa 3'); await m.usa(e, 'Falar baixinho com a Lueji', 0, { r: 2.5, alt: 1.7 }); m.obj('');
  // De perto, com a Lueji do outro lado do vidro
  p.preso = true; ponho(m, s, { x: S0.guiche[0], z: S0.guiche[1], yaw: SUL }); await comVista(m, s.mundo(-1.86, 1.52, 3.86).toArray(), s.mundo(-2.44, 1.4, 2.15).toArray(), 33, async () => {
  const so = comprometido(n), r = await m.escolha('par', e, LUE, ['Cinco anos à tua espera.', 'E o nosso encontro é logo num banco.'], [...(so ? [] : [{ t: 'Tive saudades, amor.', v: 'amor' }]), { t: 'Somos amigos para a vida, Lueji.', v: 'amizade' }]);
  await m.fala(LUE, r === 'amor' ? 'Se sairmos desta, levas-me a jantar. Num sítio com sistema.' : 'Então ouve bem, que somos poucos.'); await m.falas([[LUE, 'Quando a luz for, passa pela portinhola, à direita.'], [LUE, 'Lá dentro andam dois seguranças com lanterna. Foge da luz.'], [LUE, 'Três… dois… um.']]);
  }, true); p.preso = false;
}

// ---------- Às escuras ----------
const APANHA = [['Ó cliente! A casa de banho é do outro lado.', 'Aqui é só pessoal. Volte para a fila.'], ['Outra vez? O balcão é ali à frente!', 'Enganou-se na porta. Venha comigo.'], ['Já lhe disse: aqui não! Sente-se, por favor.', 'Outra vez o cliente da 88? Que senha mais teimosa!', 'Ainda me perco eu atrás de si!']];
function vigia(m, s, { b = true } = {}) {
  const W = new Vigias(m, { s, alcance: 6.3, enche: 1.35 }), a = naSala(m, s, 'segur1', -2.5, 1.55, OESTE, { nome: ZE }), c = naSala(m, s, 'segur2', b ? -2 : 8.9, b ? -3.6 : -6.6, b ? LESTE : SUL, { nome: NEV }); W.a = W.junta(a, S0.roda, { vel: 1.15, foco: 1 }); W.b = W.junta(c, b ? [[8.6, -3.6, 2.2], [-9.3, -3.6, 2.4]] : null, { vel: 1.05, foco: 2 }); if (!b) W.b.fica = SUL; return W;
}
async function escuras(m) {
  const { g, n, p } = m; semFicar(m); const s = n.dentro || await dentro(m, { x: -2.4, z: 4.4, yaw: SUL }), b = s.banco, G = b.G; if (b.modo === 'dia') { b.poe('escuro'); g.audio.tone?.(240, 36, 1.2, 0.2, 'sawtooth'); await m.dorme(0.09); b.poe('dia'); await m.dorme(0.16); escurece(m, s); bate(m); }
  const W = vigia(m, s), gente = [...G.fila, ...G.sentados].map(o => o.e); m.junto(espalha(m, [[gente[0], 'Aiué, a luz!', 0.7], [gente[4], 'Outra vez!', 0.9], [G.caixa2.e, 'Ficámos sem sistema.', 1.5], [gente[2], 'Sem sistema e sem luz!', 1.6], [G.gerente.e, 'Calma, senhores! O gerador já liga!', 3], [gente[5], 'Esse gerador está avariado.', 1]])); m.junto((async () => { await m.dorme(1.6); await m.fala(LUE, 'Agora! Devagarinho. Se correres, eles ouvem.'); })());
  W.calmo = () => p.pos.z - s.O.z > 2.9; /* no salão é só mais um cliente à espera da luz */ p.furtivo = true; let onde = '', chamou = 0, apanhou = null; const cofre = ponto(s, S0.cofre[0], S0.cofre[1]), ALVO = { salao: ['Passa pela portinhola, à direita do balcão', ponto(s, 5.9, 2.3)], mesas: ['Dá a volta aos armários até à passagem. Foge das lanternas', ponto(s, -8.9, -2.3)], corredor: ['Chega à porta redonda do cofre', cofre] };
  for (;;) {
    const r = await m.espera(dt => {
      const w = W.update(dt); if (w) { apanhou = w; return 'mal'; } const [x, z] = daqui(s, p.pos), k = z > 2.9 ? 'salao' : z > -1.9 ? 'mesas' : 'corredor'; if (k !== onde) { onde = k; m.obj(ALVO[k][0]); } m.marcaEm(ALVO[k][1], 0.9, 1.7);
      if (k === 'corredor' && !chamou && x > -4.4) { chamou = 1; const [bx] = daqui(s, W.b.e.pos); m.junto(m.fala(LUE, bx > x ? 'Sô Neves! Venha cá ver o gerador!' : 'Sô Neves! A torneira da casa de banho rebentou!')); W.chama(W.b, bx > x ? [[8.6, -3.6], [8.9, -6.6, 0, SUL]] : [[-9.9, -3.6, 0, OESTE]], { vel: 2.5 }); }
      return hypot(p.pos.x - cofre.x, p.pos.z - cofre.z) < 1.35 && n.accao('m:cofre', 'Encostar o ouvido ao cofre', { d: -3 }) ? 'bem' : false;
    }); m.semMarca(); if (r === 'bem') break;
    // Apanhado: ninguém desconfia de nada, um cliente perde-se no escuro. Volta-se à portinhola, com menos tempo depois
    m.d.alertas = (m.d.alertas || 0) + 1; p.preso = true; p.furtivo = false; const e = apanhou.e, w = apanhou; w.ouviu = 9; w.vira = atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z); await m.fala(e.nomeM, tira(APANHA[min(2, m.d.alertas - 1)])); g.fade(1); await m.dorme(0.6); ponho(m, s, { x: 5.9, z: 4.9, yaw: SUL }); w.ouviu = 0; onde = ''; chamou = 0;
    const poe = (w, x, z) => { const q = s.mundo(x, 0, z); w.e.pos.set(q.x, w.e.pos.y, q.z); w.i = 0; w.t = 0; w.ouviu = 0; }; poe(W.a, -2.5, 1.55); W.b.rota = [[8.6, -3.6, 2.2], [-9.3, -3.6, 2.4]]; W.b.uma = null; poe(W.b, -2, -3.6); if (m.d.alertas >= 2) { W.alcance = 5.3; W.enche = 1.9; W.a.vel = 1; } p.preso = false; p.furtivo = true; g.fade(0); if (m.d.alertas === 1) m.junto(m.fala(LUE, 'Espera que ele vire as costas. Só depois passas.'));
  }
  W.fim(); p.furtivo = false;
}

// ---------- O disco ----------
async function disco(m) {
  const { g, n, p } = m; semFicar(m); const s = n.dentro || await dentro(m, { x: 1.4, z: -4.36, yaw: SUL }), b = s.banco, W = vigia(m, s, { b: false }), A = V(), B = V(), PA = V(0, 0, -1), CI = V(0, 1, 0.15).normalize(); m.obj(''); ponho(m, s, { x: 1.36, z: -4.4, yaw: SUL, cam: SUL }); p.preso = true; p.vel.set(0, 0, 0); Object.assign(s.focos[3], { x: 2.3, y: 1.9, z: -3.9, raio: 3.6, cor: s.k.cor('#a9c8f0'), k: 0.85 });
  // Mão direita no volante, a esquerda aberta na porta, e a cabeça encostada a ouvir
  p.aposPose = c => { const a = 0.25 + 0.55 * sin(b.roda * 1.6); mao(c, 'D', A.set(s.O.x + 1.5 + cos(a) * 0.4, p.pos.y + 1.15 + sin(a) * 0.4, s.O.z - 4.93), 1, PA, CI, 0.35); mao(c, 'E', B.set(s.O.x + 1.0, p.pos.y + 1.36, s.O.z - 5.0), 1, PA, CI, 0.9); }; m.noFim(() => { p.aposPose = null; });
  const C = [s.mundo(3.35, 1.75, -2.6), s.mundo(1.75, 1.25, -5.1)].map(q => q.toArray()); m.junto(m.fala(FEC, 'Encosta o ouvido. São três voltas e três estalos.')); let v0 = 0; const vigias = m.junto(m.espera(dt => { if (W.acabou) return true; W.aponta(W.a, dt || 0.016); W.aponta(W.b, dt || 0.016); return false; }));
  const erros = await comVista(m, C[0], C[1], 46, () => segredo(m, { aoRodar: v => { let d = v - v0; if (d > 50) d -= 100; else if (d < -50) d += 100; v0 = v; b.roda -= d * 0.0628; }, aoCerto: i => m.junto(m.fala(FEC, ['Um! Já se ouve a mola.', 'Dois! Agora devagarinho.', 'Três! Ainda tenho mão.'][i])), aoErro: k => m.junto(m.fala(FEC, k % 2 ? 'Malembe-malembe! Volta atrás.' : 'Ouve primeiro, roda depois.')) })); m.d.erros = min(4, erros);
  // O volante corre, os ferrolhos saem e a porta abre-se
  p.aposPose = null; maoLivre(p.b, 'D'); maoLivre(p.b, 'E'); const D = [s.mundo(-1.35, 1.7, -2.75), s.mundo(1.9, 1.2, -5.4)].map(q => q.toArray()); await comVista(m, D[0], D[1], 54, async () => { let t = 0; g.audio.golpe?.('chapa', 0.5); await m.espera(dt => { t += dt; b.roda += dt * 7 * max(0, 1 - t / 1.1); return t > 0.95; }); g.audio.porta?.('ferro', ...s.mundo(1.5, 1.2, -5.2).toArray()); g.audio.tone?.(70, 44, 1.1, 0.25, 'sawtooth'); b.cofre(true); p.vel.set(0, 0, 0); const q = s.mundo(0.1, 0.06, -3.75); p.place(q.x, q.y, q.z, 2.4); await m.dorme(1.9); }); Object.assign(s.focos[3], { k: 0.25 }); p.preso = false; p.cam.yaw = SUL; p.cam.t = null; W.fim(); void vigias;
}

// ---------- Encher os sacos ----------
async function sacos(m) {
  const { g, n, p } = m; semFicar(m); let s = n.dentro; if (!s) { s = await dentro(m, { x: 1.5, z: -4.2, yaw: SUL }); s.banco.cofre(true, true); } const b = s.banco, W = vigia(m, s, { b: false }); b.cofre(true); m.d.sacos = 0; for (const o of b.macos) o.visible = true; let t = max(34, 58 - 7 * (m.d.alertas || 0) - 2 * (m.d.erros || 0)), c17 = 0, act = null, bip = 0, tx = '';
  m.junto(m.falas([[FEC, 'Agora despacha-te. A luz volta já.'], [LTEL, 'Leva a caixa 17. O resto do dinheiro é do banco, não é das vizinhas.']])); const faz = (q, seg, txt, f, ges = 'apanha') => { act = { t: 0, seg, txt, f }; p.preso = true; p.yaw = atan2(q.x - p.pos.x, q.z - p.pos.z); gesto(g, ges, { seg, alvo: q }); };
  const C17 = { ...ponto(s, S0.c17[0], S0.c17[1] - 0.6) }; C17.y += 1.95; const fala = x => { if (x !== tx) { tx = x; m.obj(x); } };
  await m.espera(dt => {
    W.aponta(W.a, dt); t -= dt; g.hud.timer(max(0, t)); if (t < 10 && g.time > bip) { bip = g.time + 1; g.audio.tone?.(620, 620, 0.05, 0.06, 'square'); } if (t <= 0) return true;
    if (act) { act.t += dt; g.hud.race(null, null, null, min(1, act.t / act.seg), act.txt); if (act.t < act.seg) return false; g.hud.race(); p.preso = false; const f = act.f; act = null; return f() === true; }
    const [x, z] = daqui(s, p.pos), noCofre = z < -5.2; fala(c17 ? 'Leva a kixikila das vizinhas' : m.d.sacos ? `Abre a caixa 17, ao fundo · ${m.d.sacos} de 6 maços extra` : 'Abre a caixa 17, na parede do fundo'); m.marcaEm({ ...ponto(s, S0.c17[0], S0.c17[1]) }, 0.8, 1.9);
    if (noCofre && hypot(x - S0.c17[0], z - S0.c17[1]) < 1.15) { if (!c17 && n.accao('m:c17', 'Abrir a caixa 17', { d: -4 })) faz(C17, 1.1, 'A abrir', () => { c17 = 1; b.porta17(true); g.audio.porta?.('ferro', C17.x, C17.y, C17.z); }, 'mexe'); else if (c17 && n.accao('m:kix', 'Levar o kumbu das vizinhas', { d: -4 })) faz(C17, 0.8, 'No saco', () => { m.leva(m.coisa('saco', p.pos.x, p.pos.y, p.pos.z, { k: 1.15 }), 'costas'); g.audio.success?.(); return true; }, 'mexe'); return false; }
    let k = -1, md = 1.2; b.macos.forEach((o, i) => { if (!o.visible) return; const d = hypot(x - o.onde[0], z - o.onde[1]); if (d < md) { md = d; k = i; } }); if (k >= 0 && n.accao('m:maco', 'Meter no saco', { d: md - 2 })) { const o = b.macos[k], q = s.mundo(o.position.x, o.position.y, o.position.z); faz(q, 0.62, 'No saco', () => { o.visible = false; m.d.sacos++; g.audio.toca?.('u_kumbu', { v: 0.4 }); }, q.y > p.pos.y + 0.5 ? 'mexe' : 'apanha'); } return false;
  }).finally(() => { p.preso = false; g.hud.race(); g.hud.timer(); }); m.semMarca(); m.d.kix = c17 && m.peso ? 1 : 0; m.d.ficou = m.d.kix ? 0 : 1; W.fim();
}

// Por baixo da grade, que lhe cai nas costas, e a despedida: a Lueji fica do lado de lá. atras: guardas que chegam tarde, [[pessoa, x]…].
// Acaba com o jogador escondido e a imagem na grade: quem chama escurece e passa para a rua
export async function porBaixo(m, s, lue, atras = [], falas) {
  const { g, p } = m, b = s.banco, A = g.audio, PB = V(0, 0, 1), CI = V(0, 1, 0);
  m.fl++; g.hud.say(); /* o que ainda se estava a dizer fica por ali: as despedidas não esperam */ const E = new Guia(g).liga(), [x0] = daqui(s, p.pos), q = s.mundo(min(0.8, max(-0.8, x0)), 0, 10.95); m.noFim(() => E.larga()); g.cut = true; await comVista(m, s.mundo(-2.5, 0.85, 8.35).toArray(), s.mundo(0.35, 0.75, 10.5).toArray(), 54, async () => { p.b.toca?.('rola'); A.voz?.('esforco', p.pos.x, p.pos.y, p.pos.z); E.vai(q.x, q.z, 0, 3.4); await m.dorme(0.66); b.gv = 4; b.grade(1); await m.dorme(0.2); A.golpe?.('chapa', 1); A.porta?.('ferro', ...s.mundo(0, 1, 10.4).toArray()); await m.dorme(0.45); }); E.larga(); p.preso = true; p.b.root.visible = false;
  // A Lueji ficou do lado de lá
  const poe = (e, x, z, yaw) => { const k = s.mundo(x, 0, z); e.pos.set(k.x, e.pos.y, k.z); e.yaw = yaw; e.face = false; e.st = 'idle'; e.wt = 1e9; e.sp = 0; }; lue.ia = null; poe(lue, 0.14, 9.92, 0); const K = V(), Y = s.mundo(0, 0, 0).y; lue.aposPose = c => { mao(c, 'E', K.set(s.O.x + 0.33, Y + 1.49, s.O.z + 10.36), 1, PB, CI, 0.35); mao(c, 'D', K.set(s.O.x - 0.05, Y + 1.47, s.O.z + 10.36), 1, PB, CI, 0.35); }; for (const [w, x] of atras) if (w.st !== 'rag') { poe(w, x, 7.2, 0); w.ia = e => { const [ex, ez] = daqui(s, e.pos); return ez > 9 ? { sp: 0, yaw: 0, k: 5 } : { tx: x * 0.8 - ex, tz: 9.2 - ez, sp: 1.7, k: 6 }; }; }
  const amor = m.escolheu('par') === 'amor', de = s.mundo(0.16, 1.612, 10.675).toArray(), ol = s.mundo(0.14, 1.62, 9.92).toArray(); /* a câmara espreita por uma abertura da grade (25 x 8 cm, com o centro em x 0.14 e y 1.61): a cara fica inteira lá dentro */ await m.cena([{ de, ate: s.mundo(0.13, 1.612, 10.665).toArray(), olha: ol, fov: 46, fala: [LUE, falas?.[0] || 'Vai! Eu fico bem.'] }, { de: s.mundo(0.56, 1.612, 10.67).toArray(), ate: s.mundo(0.54, 1.612, 10.665).toArray(), olha: ol, fov: 40, fala: [LUE, falas?.[1] || (amor ? 'Mas não me deixes lá muito tempo, amor.' : 'Mas vai-me buscar. Não me deixes lá.')] }]);
}

// ---------- A grade ----------
// Por onde se anda dentro do banco, para os seguranças não esbarrarem nas paredes
const sitio = (x, z) => z > 3.1 ? 'salao' : z > -1.9 ? 'mesas' : z > -5.3 ? 'corredor' : x < -4 ? 'arquivo' : x < 7 ? 'cofre' : 'gerador', VAOS = { arquivo: -7.9, cofre: 1.5, gerador: 8.85 };
export function rumo(x, z, X, Z) {
  const a = sitio(x, z), d = sitio(X, Z), faixa = z > 0.3 ? 1.65 : -0.95; if (a === d && a !== 'mesas') return [X, Z]; if (a in VAOS) return abs(x - VAOS[a]) > 0.42 ? [VAOS[a], -6.1] : [VAOS[a], -4.4]; if (a === 'corredor') { const q = VAOS[d] ?? -8.9, fora = d in VAOS; return abs(x - q) > 0.45 ? [q, fora ? -4 : -3.1] : [q, fora ? -6.3 : -0.9]; }
  if (a === 'salao') return abs(x - 5.9) > 0.4 ? [5.9, 4.2] : [5.9, 1.9]; if (d === 'salao') return abs(x - 5.9) < 0.42 ? [5.9, 4.3] : x > 3.3 ? [5.9, 1.9] : [4.3, faixa]; if (d !== 'mesas') return abs(x + 8.9) < 0.42 ? [-8.9, -3] : x < -6.3 ? [-8.9, -0.95] : [-7.1, faixa]; const lado = q => q > 0.3; if (lado(z) === lado(Z) || x < -6.4 || x > 3.4) return [X, Z]; return [abs(x + 6.9) + abs(X + 6.9) < abs(x - 3.9) + abs(X - 3.9) ? -7.1 : 4.1, faixa];
}
async function grade(m) {
  const { g, n, p } = m; semFicar(m); let s = n.dentro; const volta = !s; if (volta) { s = await dentro(m, { x: 1.5, z: -7.2, yaw: 0 }); s.banco.cofre(true, true); s.banco.porta17(true, true); m.leva(m.coisa('saco', 0, 0, 0, { k: 1.15 }), 'costas'); m.d.kix = 1; }
  const b = s.banco, G = b.G, A = g.audio, clientes = [...G.fila, ...G.sentados, G.caixa2].map(o => o.e).filter(e => e && !e.gone); b.poe('alarme'); bate(m); for (const e of clientes) { e.senta = 0; e.gesto?.(POSE.encolhe, 1e9); } m.junto(espalha(m, [[clientes[0], 'Não quero confusão!', 1.4], [clientes[3], 'Levem tudo menos a minha senha!', 2.4], [G.gerente.e, 'A grade! Fechem a grade!', 2], [clientes[1], 'E o meu saldo?', 1]]));
  const ze = naSala(m, s, 'segur1', -2.5, 1.55, OESTE, { nome: ZE }), nev = naSala(m, s, 'segur2', 8.9, -7.2, 0, { nome: NEV }), lue = G.lueji.e && !G.lueji.e.gone ? G.lueji.e : naSala(m, s, 'lueji', S0.lueji[0], S0.lueji[1], 0, { nome: LUE }); m.d.lue = lue; lue.gesto?.(0, 0); const mundo = L => L.map(([x, z]) => { const q = s.mundo(x, 0, z); return [q.x, q.z]; }), H = V(), PB = V(0, 0, 1), CI = V(0, 1, 0);
  let segura = false; m.junto((async () => { await passeia(m, lue, mundo([[-1.2, 1.7], [4.6, 1.7], [5.9, 2.1], [5.9, 4.3], [1.95, 9.2], S0.botao]), 5.2, 0); segura = true; lue.aposPose = c => mao(c, 'E', H.set(s.O.x + 1.86, p.pos.y > 300 ? s.mundo(0, 1.27, 0).y : 0, s.O.z + 10.85), 1, PB, CI, 0.7); await m.fala(LUE, 'Eu seguro a grade! Vai, passa por baixo!'); })()); m.noFim(() => { if (lue && !lue.gone) lue.aposPose = null; });
  // Os seguranças largam as lanternas e correm: um fica entre as mesas e a portinhola, o outro vem do gerador
  const S = [{ e: ze, v: 4.3, casa: [-1.8, 1.65] }, { e: nev, v: 4.7 }], corre = w => (e, dt) => { e.tr = 9; e.rodeio = 0; e.bate = false; e.face = false; const [x, z] = daqui(s, e.pos); let [X, Z] = daqui(s, p.pos); if (preso) return { sp: 0, yaw: atan2(X - x, Z - z), k: 6 }; if (w.casa && Z < -1.9) { [X, Z] = w.casa; if (hypot(X - x, Z - z) < 0.5) return { sp: 0, yaw: OESTE, k: 5 }; } const [a, c] = rumo(x, z, X, Z); return { tx: a - x, tz: c - z, sp: w.v, k: 9 }; };
  let preso = null, vezes = 0, t = 34, sirene = 0, alto = 0, tx = '', solto = 0, gritou = 0; for (const w of S) { w.e.st = 'idle'; w.e.wt = 1e9; w.e.ia = corre(w); } b.gv = 0.6 / 11; b.grade(0.6); const c17 = ponto(s, S0.c17[0], S0.c17[1]), saida = ponto(s, 0, 9.9); if (!m.d.kix) m.junto(m.fala(LTEL, 'E a caixa 17? Sem ela não valeu a pena!')); else m.junto(m.fala(FEC, 'Corre! Deixa o resto!'));
  await m.espera(dt => {
    t -= dt; g.hud.timer(max(0, t)); if (g.time > sirene) { sirene = g.time + 0.5; alto ^= 1; A.fundo?.('r_alarme', 0.3, 0.7); } if (t <= 2.4) { b.gv = 0.4; b.grade(1); } else if (b.gk > 0.59) b.gA = b.gk = 0.6 + sin(g.time * 11) * 0.007; if (t <= 0) m.falha('A grade fechou contigo lá dentro');
    const [x, z] = daqui(s, p.pos), alvo = m.d.kix ? saida : c17, y = m.d.kix ? 'Corre para a saída antes que a grade feche' : 'Volta à caixa 17 e leva a kixikila'; if (y !== tx) { tx = y; m.obj(y); } m.marcaEm(alvo, 1, 2);
    if (!m.d.kix && hypot(x - S0.c17[0], z - S0.c17[1]) < 1.15 && n.accao('m:kix', 'Levar o kumbu das vizinhas', { d: -4 })) { b.porta17(true); m.leva(m.coisa('saco', 0, 0, 0, { k: 1.15 }), 'costas'); m.d.kix = 1; A.success?.(); }
    if (preso) { const e = preso.e; preso.t += dt; p.vel.set(0, 0, 0); g.hud.race(null, null, null, preso.n / 4, 'Solta-te'); if (n.accao('m:solta', 'Soltar-te', { d: -5, sempre: true })) { preso.n++; A.golpe?.('corpo', 0.3); } if (preso.n >= 4 || preso.t > 6) { const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, l = hypot(dx, dz) || 1; g.hud.race(); p.preso = false; preso = null; solto = g.time + 3.4; const D = V(dx / l, 0.3, dz / l); if (!g.peds.hit(e, D.clone().multiplyScalar(3.4), D)) e.tonto = g.time + 3; diz(m, e, tira(['Ai as minhas costas!', 'Isto não é para o meu salário!', 'Volta cá!']), 2.4); } return false; }
    if (g.time > solto) for (const { e } of S) if (e.st !== 'rag' && e.st !== 'ergue' && !(e.tonto > g.time) && abs(e.pos.x - p.pos.x) < 0.95 && abs(e.pos.z - p.pos.z) < 0.95 && hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 0.92 && p.st === 'foot' && z < 9) { preso = { e, n: 0, t: 0 }; p.preso = true; vezes++; p.yaw = atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z); gesto(g, 'agarra', { seg: 0.9, alvo: e }); diz(m, e, tira(['Apanhei!', 'Alto aí!', 'Onde é que vai com esse saco?']), 2); break; }
    if (!gritou && z > 3.2) { gritou = 1; m.junto(m.fala(LUE, 'Por baixo da grade! Atira-te!')); } return m.d.kix && z > 9.15 && abs(x) < 1.5;
  }).finally(() => { p.preso = false; g.hud.timer(); g.hud.race(); }); m.semMarca(); m.obj(''); void vezes; void segura;
  // Atira-se por baixo, e a grade cai-lhe nas costas
  for (const w of S) { w.e.ia = null; w.e.st = 'idle'; w.e.wt = 1e9; } segura = false; await porBaixo(m, s, lue, [[ze, -0.95], [nev, 1.3]]);
  g.fade(1); await m.dorme(0.6); lue.aposPose = null; p.b.root.visible = true; p.preso = false; b.normal(); naRua(m); g.fade(0); await m.dorme(0.4);
}

// ---------- Um táxi igual aos outros ----------
function naRua(m) { const { g, p } = m; paraRua(m, RUA, OESTE); let v = m.d.v; if (!v || v.removed) { v = m.d.v = taxi(m, -332.75, 171.5, PI, true); aoLadoDoDede(m, v); } v.teleport(-333.7, m.chao(-333.7, 171.5) + 0.12, 171.5, PI); v.ctl.throttle = v.ctl.steer = 0; v.ctl.hand = 1; /* do lado certo da rua: a fuga é em frente e à direita */ g.traffic.desocupa(-333.7, 160, 26); v.owned = true; if (!m.peso) m.leva(m.coisa('saco', p.pos.x, p.pos.y, p.pos.z, { k: 1.15 }), 'costas'); m.hora(10.15); }
async function fuga(m) {
  const { g, n, p } = m, P = g.police, v = m.d.v, vagas = g.traffic.estac; P.on = true; m.cuida(v, 'O táxi do Dedé ficou em sucata'); for (const x of FILA) { vagas.reserva(x, PRACA.z, true); dono(m.carroEm('candongo', x, PRACA.z, AZUL, { yaw: LESTE, meu: false })); } vagas.reserva(PRACA.x, PRACA.z, true); g.traffic.desocupa(PRACA.x, PRACA.z, 4); m.noFim(() => { for (const x of [...FILA, PRACA.x]) vagas.reserva(x, PRACA.z, false); });
  m.junto(m.fala(DED, 'Pisei mal o passeio, torci o pé. Conduz tu!')); await m.entra(v, 'Entra no táxi do Dedé'); m.largaPeso(); const forte = (m.d.sacos || 0) >= 5 ? 3 : 2; P.heat = forte; P.seen = 0; P.quando = g.time; P.t = 4.5; /* uns segundos de avanço */ let notas = 3, av = 0, t = 0, tx = '', disse = 0; const longe = u => hypot(u.v.pos.x - v.pos.x, u.v.pos.z - v.pos.z); m.d.notas = 0; let quieto = 0; const praca = { x: PRACA.x, y: m.chao(PRACA.x, PRACA.z), z: PRACA.z };
  m.junto(m.falas([[DED, 'Vai para a praça da Mutamba. Tenho lá uma ideia.'], [DED, 'Se colarem a ti, atira notas pela janela!'], [DED, 'Encosta no fim da fila dos táxis. Azul e branco no meio de azul e branco!']]));
  g.setRoute(praca.x, praca.z); await m.espera(dt => {
    t += dt; if (t < 130) { P.quando = g.time; if (P.level) P.seen = min(P.seen, 7); } /* durante a fuga é na praça que eles se perdem */ if (p.car !== v) { if (tx !== 'v') { tx = 'v'; m.obj('Volta para o táxi do Dedé'); } m.marcaEm(v, 2.4, 3); g.setRoute(v.pos.x, v.pos.z, true); return false; }
    const d = hypot(v.pos.x - praca.x, v.pos.z - praca.z), k = d < 60 ? 'p' : 'c'; if (k !== tx) { tx = k; m.obj(k === 'p' ? 'Encosta na ponta da fila dos táxis azuis e brancos' : 'Leva o táxi para a praça da Mutamba'); } m.marcaEm(praca, 2.7, 3.2); g.setRoute(praca.x, praca.z, true);
    const perto = P.units.filter(u => longe(u) < 48 && !(u.para > g.time)); if (notas > 0 && P.level && (v.speed > 3 || d < 40) && perto.length && n.accao('m:notas', `Atirar notas pela janela · ${notas}`, { d: 0 })) { notas--; m.d.notas++; const q = v.world(V(-v.S.W / 2 - 0.3, 1.35, -0.2)); atira(g, q, v.vel); for (const u of perto) { u.para = g.time + 6; diz(m, u.v, tira(['Chefe, é kumbu!', 'Pára, pára! É dinheiro!', 'Só uma nota, chefe!']), 2.6); } }
    /* na praça só conta quem está perto e não anda a apanhar notas */ if (d < 2.6 && v.speed < 1) { quieto += dt; if (P.level && P.sees && perto.length) { quieto = 0; if (g.time > av) { av = g.time + 6; g.hud.toast(notas ? 'Ainda te estão a ver. Atira notas!' : 'Ainda te estão a ver. Dá mais uma volta', 'alerta'); } } return quieto > 0.8; } quieto = 0; if (d < 14 && !disse) { disse = 1; m.junto(m.fala(DED, 'Ali, na ponta! Devagar, como quem espera passageiros.')); } return false;
  }); m.semMarca(); m.obj(''); await disfarce(m, v);
}
// A patrulha passa pela fila e não distingue um táxi do outro
async function disfarce(m, v) {
  const { g, p } = m, P = g.police; v.ctl.throttle = 0; v.ctl.hand = 1; p.preso = true; P.clearAll(); P.on = false; g.fade(1); await m.dorme(0.5); g.traffic.desocupa(-160, 322, 30); v.teleport(PRACA.x, m.chao(PRACA.x, PRACA.z) + 0.1, PRACA.z, LESTE); v.ctl.hand = 1; const G = v.asp.gente.slice(), vis = p.b.root.visible; v.asp.gente.length = 0; p.b.root.visible = false; /* baixaram-se os dois */ const y = m.chao(-190, 322.5), u = m.carroEm('policia', -193, 322.4, undefined, { yaw: LESTE, meu: false }); u.siren = true; u.ctl.hand = 0;
  const anda = m.junto(m.espera(() => { if (u.removed) return true; u.ctl.hand = 0; u.ctl.steer = 0; u.ctl.throttle = u.speed < 6 ? 0.55 : 0; u.ctl.brake = u.speed > 7 ? 0.4 : 0; return u.pos.x > -131; })), C = m.cena([
    { de: [-146.4, y + 1.5, 321.6], ate: [-145.6, y + 1.7, 322.6], olha: [-165, y + 1, 317.4], fov: 48, fala: ['Rádio da polícia', 'Procurem um táxi azul e branco!'] },
    { de: [-170, y + 3.4, 329], ate: [-163, y + 3, 328.4], olha: [-163, y + 0.8, 317], fov: 56, fala: ['Agente', 'Qual deles, chefe? São todos azuis e brancos!'] },
    { de: [-147.6, y + 1.35, 313.9], ate: [-148.2, y + 1.3, 314.3], olha: [-153, y + 1.2, 316.6], fov: 44, faz: () => { v.asp.gente.push(...G); p.b.root.visible = vis; }, fala: [DED, 'Hoje é o meu dia de sorte. Nunca gostei tanto desta cor.'] },
  ]); g.fade(0); await C; void anda; p.preso = false; if (!u.removed) u.remove(); }

// ---------- A kixikila volta para casa ----------
const VIZ = [[JOA, 'mama5', 0, 'Três semanas sem dormir! Obrigada, meu bem.'], ['Dona Rosalina', 'zunga6', 0, 'Com isto já compro a arca para os sumos!'], ['Tia Fina', 'costur', 0, 'É a matrícula do meu neto. Vai ser engenheiro!'], ['Dona Madó', 'igreja1', 0, 'E eu que já tinha dito adeus ao meu telhado!']];
async function vizinhas(m) {
  const { g, n, p } = m, B = banda(n), gente = []; let ded = null; await m.corta(['Meia hora depois', bairroDe(B.x, B.z)?.[0] || B.nome], () => {
    if (n.dentro) paraRua(m, RUA, 0); if (p.car) p.exit(); p.b.root.visible = true; m.semPolicia(); m.hora(10.9); const v = m.d.v; if (v && !v.removed) { const i = m.M.temp.indexOf(v); if (i >= 0) m.M.temp.splice(i, 1); v.keep = v.owned = false; m.M.guards.length = 0; v.remove(); } m.d.v = null; m.poeJogador(B.x, B.z, 0); g.focus.copy(p.pos); g.sky.envT = 99;
    VIZ.forEach(([nome, look, variante], i) => { const q = aoLado(m, -0.9 + i * 0.6, 3.3 + (i % 2) * 0.5), e = m.pessoa(look, q.x, q.z, q.yaw, { nome, set: { variante } }); if (e) { e.fala1 = VIZ[i][3]; gente.push(e); } }); const q = aoLado(m, 2.5, 3); ded = m.pessoa('dede', q.x, q.z, q.yaw, { nome: DED }); if (!m.peso) m.leva(m.coisa('saco', p.pos.x, p.pos.y, p.pos.z, { k: 1.15 }), 'costas');
  }); m.junto(m.falas([[JOA, 'Chegaram! E a minha filha?'], [DED, 'Já falamos, mamã. Primeiro o kumbu.']])); await todos(m, gente.map(e => ({ a: e, t: `Entregar o envelope a ${e.nomeM}`, r: 2.3, alt: 1.6, f: async () => { gesto(g, 'da', { seg: 0.9, alvo: e, coisa: 'notas' }); await m.dorme(0.9); g.audio.toca?.('u_kumbu', { v: 0.4 }); await m.fala(e.nomeM, e.fala1); } })), k => `Devolve o kumbu às vizinhas · ${k} de ${gente.length}`); m.largaPeso();
  const extra = (m.d.sacos || 0) * 400, r = await m.escolha('parte', gente[0], JOA, ['Contámos tudo. Não falta um kwanza.', extra ? `E vieram mais ${fmtKz(extra)}. Que fazemos com isso?` : 'Tira daqui a tua parte. Mereceste.'], [{ t: 'Fico com a minha parte.', v: 'fica' }, { t: 'Dividam por vocês as quatro.', v: 'da' }]); if (r === 'da') { await m.fala('Dona Rosalina', 'Então ao menos levas comida!'); const L = n.m.lojas; if (L?.mochila) { L.mochila.pao = (L.mochila.pao || 0) + 2; L.mochila.mucua = (L.mochila.mucua || 0) + 2; } }
  if (ded) { m.olha(ded, p); ded.face = true; } await m.falas([[DED, 'A Lueji ficou a segurar a grade. Levaram-na.'], [DED, 'Está na Comarca da Terra Vermelha.'], [JOA, 'A minha filha! Ela não roubou, ela devolveu!'], [DED, 'Hoje escondemo-nos. Amanhã vamos buscá-la.']]);
}

const paga = m => { const S = m.d.sacos || 0; return round((m.escolheu('parte') === 'da' ? 3500 : 5000 + S * 400) * (1 - 0.05 * (m.d.notas || 0))); };
export const golpe = {
  id: 'golpe', t: 'O assalto ao banco', quem: DED, look: 'dede', v: 0, at: (c, n) => { const B = banda(n); return { x: B.x, z: B.z }; }, salas: ['sede'], fim: 'Missão cumprida',
  antes: (g, H) => { const B = banda(g.n); return ['Até que enfim! O banco já abriu e tu apareces agora?', 'A kixikila das vizinhas sumiu no banco. Três semanas sem sistema!', 'A Lueji trabalha lá e viu tudo: está na caixa 17, em nome do Dom Falcato.', B.chata ? 'Vim de chata. O táxi ficou na Corimba. Vamos buscar o que é nosso?' : 'Hoje vamos buscar o que é nosso. Entras no táxi?']; },
  outra: ['Queres contar outra vez como foi no banco?', 'Eu conduzo. Desta vez trouxe sapatos.'], sim: 'Vamos buscar o kumbu', nao: 'Agora não', premio: paga,
  noticia: ['Assalto no Banco da Baía', 'Levaram a caixa 17. O banco diz que não falta nada. A funcionária da caixa 3 foi detida. A polícia procura o cliente da senha 88, mas ninguém se lembra da cara: estava escuro.'],
  passos: [
    { nome: 'O táxi do Dedé', faz: viagem }, { nome: 'Tirar senha', prepara: m => chegada(m), faz: senha }, { nome: 'Às escuras', prepara: m => dentro(m, { x: -2.4, z: 4.4, yaw: SUL }), faz: escuras }, { nome: 'O disco do cofre', prepara: m => dentro(m, { x: 1.4, z: -4.36, yaw: SUL }), faz: disco },
    { nome: 'A caixa 17', prepara: async m => { const s = await dentro(m, { x: 1.5, z: -4.2, yaw: SUL }); s.banco.cofre(true, true); }, faz: sacos }, { nome: 'A grade', prepara: async m => { const s = await dentro(m, { x: 1.5, z: -7.2, yaw: 0 }); s.banco.cofre(true, true); s.banco.porta17(true, true); m.leva(m.coisa('saco', 0, 0, 0, { k: 1.15 }), 'costas'); m.d.kix = 1; }, faz: grade },
    { nome: 'Um táxi igual aos outros', prepara: m => naRua(m), faz: fuga }, { nome: 'O kumbu das vizinhas', faz: vizinhas },
  ],
};
