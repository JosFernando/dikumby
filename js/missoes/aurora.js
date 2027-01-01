// «Formar família», capítulo 10: o nascer do sol. A Mamã Joaquina fica com os miúdos e os dois saem às quatro e tal da manhã, no carro do
// casamento, com duas cadeiras de plástico e um termo de café. Pelo caminho há uma lata que faz barulho e um candongueiro sem gasóleo. No
// farol da Ilha sentam-se a ver o sol e a lembrar-se de tudo, do assalto em diante. Depois voltam a casa, para o mata-bicho com toda a gente.
import { AZUL, BET, DED, DOM, JOA, nomePar, par, solta, texto, traje } from './casar_gente.js';
import { DOMINGAS } from './boda_roupa.js';
import { Sitio, la, ALTAR } from './boda_sitio.js';
import { AVARIA, FAROL, LUG, PARA, SOL, V3, cadeiras, em, lata, planos, porta, prontas, segue, termo, umaCadeira, vazio } from './aurora_sitio.js';
import { faixa, maosDadas } from './casar.js';
import { beira, brilho, naSala } from './luz_ajuda.js';
import { banda, diz, tira } from './golpe.js';
import { Cable } from '../vehicle.js';
import { POSE } from '../gente/poses.js';
import { gesto } from '../gente/gestos.js';
import { servicos } from '../vida/caminhos.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const { PI, atan2, hypot, max, min, random, sin, cos } = Math, COB = 'Cobrador', LUE = 'Lueji', MIUDOS = m => m.n.m.familia.s.F;
// Os miúdos, a Kiesse, o Nzinga…
const miudos = L => { const f = L[0]; if (!f) return 'a casa'; if (L.length > 1) return L.every(f => f.s === 'f') ? 'as miúdas' : 'os miúdos'; return f.s === 'f' ? (f.n ? `a ${f.n}` : 'a miúda') : f.n ? `o ${f.n}` : 'o miúdo'; };
const plural = L => L.length > 1;

// O relógio desta manhã anda ao passo de quem joga: o sol espera sempre por ti
function manha(m, h) { const R = m.d.R ||= { h: 0, on: false }; R.h = max(R.h, h); if (!R.on) { R.on = true; m.hora(R.h); m.junto(m.espera(() => { if (R.fim) return true; m.g.sky.hour = R.h; return false; })); m.noFim(() => { R.fim = true; }); } return R; }
// Quem vem contigo: a pessoa de sempre, com a roupa de todos os dias
function contigo(m, q, yaw = 0, o = {}) { const a = par(m).p, e = m.d.par = m.pessoa(a.look, q.x, q.z, yaw, { nome: nomePar(m), face: false, ...o, set: { variante: a.v, escala: a.escala, intocavel: true, ...o.set } }); return solta(e); }
const junta = m => { for (const k of m.comp.slice()) m.companheiro(k.e, false); m.companheiro(m.d.par); m.comp.at(-1).quem = e => { m.d.par = solta(e); }; };
const separa = m => { for (const k of m.comp.slice()) m.companheiro(k.e, false); };
// O carro do casamento, já sem flores mas ainda com uma lata
function carro(m, B, comLata) { const g = m.g; g.traffic.desocupa(B.x, B.z, 8); const v = m.d.carro = m.carroEm('domingo', B.x, B.z, '#f2efe6', { yaw: B.yaw, vida: 260, op: { capota: true, dirt: 0, gasto: [0, 0.04, 0, 0] } }); v.asp?.capota?.(true, true); if (comLata) m.d.lata = lata(m, v); return v; }
const noCarro = (m, v) => { const p = m.p; if (p.car === v) return; p.place(v.pos.x, v.pos.y + 0.4, v.pos.z, atan2(v.fwd.x, v.fwd.z)); p.enter(v, true); v.ctl.hand = 0; };
// As cadeiras e o termo no banco de trás
function carga(m, v) { if (!m.d.cad) m.d.cad = m.jaNoCarro(v, m.coisa(cadeiras, 0, 0, 0)); }

// ---------- 1. Sem acordar ninguém ----------
async function saida(m) {
  const { g, n, p } = m, F = porta(n), nome = nomePar(m), T = t => texto(m, t), L = MIUDOS(m), J = m.quem && !m.quem.gone ? m.quem : m.pessoa('mama5', em(F, 1.9, 1.3).x, em(F, 1.9, 1.3).z, F.yaw, { nome: JOA }); J.intocavel = true; m.semPolicia(); n.m.familia.larga(); n.m.telemovel?.fecha?.(); if (p.car) p.exit(); manha(m, min(4.6, max(4.35, g.sky.hour < 6 ? g.sky.hour : 4.35)));
  const B = beira(m, em(F, 0, 5), 1.35), v = carro(m, B, true); g.audio.porta?.('madeiraAbre', F.x, F.y + 1, F.z); const e = contigo(m, em(F, 0, 0.3), F.yaw), q = m.livre(em(F, -0.9, 1.9), 0.4, 5); m.junto(m.anda(e, q.x, q.z, { v: 1.2, r: 0.4, yaw: F.yaw }));
  await m.fala(nome, plural(L) ? 'Xiu! Adormeceram agora mesmo.' : 'Xiu! Adormeceu agora mesmo.'); m.junto(m.fala(JOA, `Vão descansados. Se ${plural(L) ? 'acordarem' : 'acordar'}, eu canto. ${plural(L) ? 'Adormecem' : 'Adormece'} logo, de medo.`));
  const c0 = m.livre(em(F, -1.9, 0.9), 0.35, 4), C = m.coisa(cadeiras, c0.x, m.chao(c0.x, c0.z), c0.z, { yaw: F.yaw }), t0 = em(c0, 0.42, 0.1), X = m.coisa(termo, t0.x || c0.x + 0.4, m.chao(c0.x, c0.z), t0.z || c0.z);
  await m.pega(C, { texto: 'Pegar nas cadeiras', r: 2, txt: 'Pega nas cadeiras à porta de casa' }); m.junto(m.fala(nome, 'As nossas primeiras cadeiras. Eu levo o café, que tu entornas.')); m.naMaoDe(e, X, 0, -0.2); junta(m);
  m.d.cad = await m.guarda(v, { texto: 'Pôr as cadeiras no carro', r: 1.7, txt: 'Põe as cadeiras no carro do casamento' }); await m.entra(v, 'Entra no carro'); v.ctl.hand = 0;
  // Ao arrancar, a lata faz-se ouvir e o prédio inteiro também
  m.obj('Arranca devagar, que a rua dorme'); let s = 0, bt = 0; await m.espera(dt => { if (p.car === v && v.speed > 1.2) { s += v.speed * dt; if ((bt -= dt * min(3, v.speed * 0.4)) < 0) { bt = 0.32 + random() * 0.2; g.audio.golpe?.('ferro', 0.3, v.pos.x, v.pos.y, v.pos.z); g.audio.burst?.(0.05, 3200, 1700, 0.16, 'bandpass', 2); } } return s > 9; }); m.obj('');
  g.vida.fala.diz({ x: v.pos.x + v.fwd.z * 7, y: v.pos.y + 3.4, z: v.pos.z - v.fwd.x * 7 }, 'Xé! São quatro da manhã!', 3, 0, 'vizinha'); await m.fala(nome, 'É a lata do casamento! Tira isso, antes que acorde a banda toda.');
  const A = () => { const q = v.world(V3(0.25, 0, -v.S.L / 2 - 0.75)); return { x: q.x, y: m.chao(q.x, q.z), z: q.z }; }; const pt = { pos: V3() }; let on = true; m.junto(m.espera(() => { const q = A(); pt.pos.set(q.x, q.y, q.z); return !on; }));
  await m.usa(pt, 'Tirar a lata', 0.9, { r: 1.9, alt: 1.2, gesto: 'mexe', txt: 'Pára, sai e tira a lata que vai presa atrás' }); on = false; if (m.d.lata) m.tiraCoisa(m.d.lata); m.d.lata = null; g.audio.golpe?.('ferro', 0.35, pt.pos.x, pt.pos.y, pt.pos.z); m.junto(m.fala(nome, 'Guarda-a. É a nossa única prata.')); await m.entra(v, 'Volta para o carro');
}

// ---------- 2. A cidade a dormir ----------
// De onde se retoma: já no carro, à porta de casa
async function noCaminho(m, z) {
  const { g, p } = m; m.semPolicia(); m.tempo('limpo'); const F = porta(m.n), B = z === undefined ? beira(m, em(F, 0, 5), 1.35) : faixa(m, FAROL.x, z, PI, 3.4), v = carro(m, B); carga(m, v); g.focus.copy(v.pos); noCarro(m, v); p.cam.yaw = B.yaw; p.cam.t = null; contigo(m, { x: v.pos.x + 1.6, z: v.pos.z + 1.6 }); junta(m); await m.dorme(0.3);
}
// O candongueiro do costume, parado no meio da estrada da Ilha, com dois a empurrar para o lado errado
function avaria(m) {
  const g = m.g, s = faixa(m, AVARIA.x, AVARIA.z, PI, 3.2); vazio(m, s.x, s.z, 22); const c = m.d.van = m.carroEm('candongo', s.x, s.z, AZUL, { yaw: s.yaw, meu: false, vida: 400 }); c.lock = 'Não tem gasóleo'; c.hazard = true; c.ctl.hand = 1;
  const poe = (look, u, nm) => { const q = em({ x: c.pos.x, z: c.pos.z, yaw: s.yaw }, u, -c.S.L / 2 - 0.5), e = m.pessoa(look, q.x, q.z, s.yaw, { nome: nm, face: false, set: { intocavel: true } }); if (e) e.gesto(POSE.empurra, 1e9); return solta(e); }; m.d.ded = poe('dede', 0.45, DED); m.d.cob = poe('cobrador', -0.45, COB); return c;
}
async function viagem(m) {
  const { g, n, p } = m, v = m.d.carro, nome = nomePar(m), T = t => texto(m, t), L = MIUDOS(m), st = g.stats, k = servicos(g), c = avaria(m), D0 = max(200, hypot(v.pos.x - c.pos.x, v.pos.z - c.pos.z)), h0 = m.d.R?.h || 4.6; m.cuida(v, 'O carro do casamento ficou em sucata');
  const SIT = [[-322, 178, 110, 'Olha o banco. Ainda hoje mudo de passeio.'], [17, 163, 90, 'A oficina. O Tio Beto diz que lhe deves meia carrinha.'], [-126, 300, 100, 'Foi aqui que assinámos, em cima da nódoa de café.'], [-345, 60, 110, 'A Marginal sem ninguém. Parece que a alugámos.'], [FAROL.x, 246, 80, 'A nossa praia. Ainda deve haver bolo na areia.']];
  const LIV = [T('Há quanto tempo não saíamos {os} {dois}?'), 'Com a cidade a dormir até se ouvem os buracos.', k >= 5 && `Já fizeste ${k} serviços desde que saíste daquele banco. Eu contei.`, st.presa > 0 && (st.presa > 1 ? `Foste de cana ${st.presa} vezes. E eu à espera, com a janta fria.` : 'Só foste de cana uma vez. Na nossa rua, isso é cadastro limpo.'), L[0] && `Achas que ${miudos(L)} ${plural(L) ? 'vão' : 'vai'} gostar do mar?`, 'Não corras. O sol, sem nós, não começa.', L[0] && 'Quem ressona naquela casa não sou eu. Só para ficar dito.', 'Se um dia me perder, procura-me numa cadeira de plástico.'].filter(Boolean);
  let on = true, t = 5, i = 0, av = 0, tx = ''; m.noFim(() => { on = false; }); m.junto(m.espera(dt => { if (!on) return true; if (p.car !== v || (t -= dt) > 9 || g.hud.leg.aLer) return false; const q = SIT.find(q => !q.ja && hypot(q[0] - v.pos.x, q[1] - v.pos.z) < q[2]); if (q) { q.ja = 1; t = 11; m.junto(m.fala(nome, q[3])); } else if (t <= 0 && i < LIV.length) { t = 15; m.junto(m.fala(nome, LIV[i++])); } return false; }));
  await m.espera(() => {
    const D = hypot(v.pos.x - c.pos.x, v.pos.z - c.pos.z); manha(m, h0 + (5.18 - h0) * min(1, max(0, 1 - D / D0))); if (p.car !== v) { if (tx !== 'v') { tx = 'v'; m.obj('Volta para o carro do casamento'); } m.marcaEm(v, 2.4, 3); g.setRoute(v.pos.x, v.pos.z, true); return false; }
    const perto = D < 90; if (tx !== (perto ? 'c' : 'f')) { tx = perto ? 'c' : 'f'; m.obj(perto ? 'Há um candongueiro parado no meio da estrada. Encosta' : 'Vai até ao farol da Ilha, antes do sol'); if (perto) { on = false; m.junto(m.fala(nome, 'Que é aquilo ali no meio?')); } } if (perto) { m.marcaEm(c, 2.6, 4); g.setRoute(c.pos.x, c.pos.z, true); if (D < 17 && v.speed > 4 && g.time > av) { av = g.time + 6; g.hud.toast('Encosta devagar', 'dica'); } } else { m.semMarca(); g.setRoute(FAROL.x, FAROL.z); } return D < 15 && v.speed < 1.6;
  }); on = false; m.semMarca(); m.obj('');
}

// ---------- 3. O cabo do Tio Beto ----------
async function reboque(m) {
  const { g, n, p } = m, v = m.d.carro, c = m.d.van && !m.d.van.removed ? m.d.van : avaria(m), nome = nomePar(m), T = t => texto(m, t); v.ctl.hand = 1; const { ded, cob } = m.d; m.cuida(v, 'O carro do casamento ficou em sucata');
  for (const e of [ded, cob]) if (e && !e.gone) { e.larga(); m.olha(e, v); } ded?.gesto(POSE.acena, 3); await m.falas([[DED, 'Wi! Que coincidência! Também viemos ver o sol.'], [nome, 'Às cinco da manhã? De candongueiro?'], [COB, 'Acabou o gasóleo. A luz vermelha não era enfeite.']]);
  const r = await m.escolha('cabo', ded, DED, ['Não tens aí o cabo do Tio Beto?'], [{ t: 'Tenho. Nunca lho devolvi.', v: 'tenho' }, { t: 'Tenho, mas vocês vêem de longe.', v: 'longe' }]); m.junto(m.fala(DED, r === 'longe' ? 'Longe quanto? É que eu vejo mal.' : 'Eu também não lhe devolvi a bateria. Estamos juntos!'));
  let C = null; const TR = () => V3(0, 0.5, -v.S.L / 2 - 0.05), FR = () => V3(0, 0.5, c.S.L / 2 + 0.03), folga = () => v.world(TR()).distanceTo(c.world(FR())), prende = d => { if (g.cable) p.dropCable(); C = g.cable = new Cable(g, v, TR(), c, FR(), max(4.2, d + 0.3)); c.towed = true; c.ctl.hand = 0; c.ctl.brake = 0; v.towing = c; c.body.wakeUp(); }, larga = () => { if (C && g.cable === C) p.dropCable(); C = null; };
  await m.corta(null, async () => {
    for (const k of m.comp) if (!k.dentro && !k.e.gone) k.e.pos.set(v.pos.x + 1.6, v.pos.y, v.pos.z); const yaw = atan2(c.fwd.x, c.fwd.z), d = c.S.L / 2 + v.S.L / 2 + 4.1, x = c.pos.x + c.fwd.x * d, z = c.pos.z + c.fwd.z * d; vazio(m, x, z, 14); v.teleport(x, m.chao(x, z) + 0.12, z, yaw); v.body.setLinvel({ x: 0, y: 0, z: 0 }, true); noCarro(m, v); v.ctl.hand = 0; p.cam.yaw = yaw; p.cam.t = null; m.some(ded); m.some(cob); for (const l of ['dede', 'cobrador']) m.noBanco({ e: { look: l, v: 0, escala: 1 } }, c); await m.dorme(0.4); prende(folga()); g.audio.golpe?.('ferro', 0.5, c.pos.x, c.pos.y, c.pos.z);
  }); m.noFim(larga);
  const B = [[c, 'Malembe-malembe, que a porta está presa com arame!'], [c, 'Farol! Farol! Há lugar atrás!'], [nome, 'Ele está a chamar passageiros?'], [c, 'Ó mana, avisa quando houver buraco!'], [nome, 'Olha para trás. Vai toda a gente a rir.']]; let t = 3, i = 0, tx = '', solto = 0; const z0 = v.pos.z;
  await m.espera(dt => {
    const D = hypot(v.pos.x - FAROL.x, v.pos.z - FAROL.z - 9), k = min(1, max(0, (z0 - v.pos.z) / max(60, z0 - FAROL.z))); manha(m, 5.18 + k * 0.27); if (c.removed || c.dead) return true;
    if (p.car !== v) { if (tx !== 'v') { tx = 'v'; m.obj('Volta para o carro do casamento'); } m.marcaEm(v, 2.4, 3); return false; }
    if (!C || C.dead || g.cable !== C) { C = null; solto += dt; c.ctl.hand = c.speed < 1 ? 1 : 0; const f = folga(); if (tx !== 's') { tx = 's'; m.obj('O cabo soltou-se. Encosta a traseira ao candongueiro'); } m.marcaEm(c, 2.6, 4); if (solto > 1.2 && f < 6.5 && v.speed < 2) { solto = 0; prende(f); g.hud.toast('Cabo preso outra vez', 'bom'); } return false; } solto = 0;
    if (tx !== 'r') { tx = 'r'; m.obj('Reboca o candongueiro até ao farol'); } m.marcaEm({ x: FAROL.x, y: m.chao(FAROL.x, FAROL.z), z: FAROL.z + 9 }, 7, 4); g.setRoute(FAROL.x, FAROL.z); segue(c, C.pa.x, C.pa.z); c.ctl.brake = C.tension < 40 && c.fwdSpeed > v.fwdSpeed + 0.6 ? 0.25 : 0;
    if (v.speed > 2 && (t -= dt) < 0 && i < B.length) { t = 7.5; const b = B[i++]; if (b[0] === c) g.vida.fala.diz(c, b[1], 3, 2.6); else m.junto(m.fala(nome, b[1])); } return D < 13.5 && v.speed < 4;
  }); larga(); c.ctl.hand = 1; c.ctl.steer = 0; m.semMarca(); m.obj(''); m.d.van = c; c.lock = 'Não tem gasóleo';
}

// ---------- 4. Duas cadeiras de plástico ----------
// Quem veio a reboque fica a ver de longe. Mais ou menos.
function plateia(m) { const g = m.g; for (const k of ['ded', 'cob']) if (m.d[k] && !m.d[k].gone) m.some(m.d[k]); const c = m.d.van; if (c && !c.removed) { const G = c.asp?.gente; if (G) for (let i = G.length - 1; i >= 0; i--) if (/^(dede|cobrador)$/.test(G[i].P?.look)) G.splice(i, 1); } [['ded', 'dede', -7.5, DED], ['cob', 'cobrador', -8.9, COB]].forEach(([k, l, u, nm]) => { const q = m.livre(em(LUG, -u, -3.2), 0.4, 4), e = m.d[k] = m.pessoa(l, q.x, q.z, SOL, { nome: nm, face: false, set: { intocavel: true } }); if (e) { solta(e); e.gesto(k === 'ded' ? POSE.acena : POSE.olha, k === 'ded' ? 4 : 1e9); } }); void g; }
const vazia = m => m.d.CAD?.forEach(k => m.tiraCoisa(k));
// Tudo posto na areia: as cadeiras, o termo no meio e quem está contigo já sentado
function poeCadeiras(m) { vazia(m); const L = m.d.L = [em(LUG, 0.36, 0), em(LUG, -0.36, 0)], y = L.map(q => m.chao(q.x, q.z)), t = em(LUG, 0, 0.28); m.d.CAD = [m.coisa(umaCadeira('#f2efe6'), L[0].x, y[0], L[0].z, { yaw: SOL }), m.coisa(umaCadeira('#2f7f9e'), L[1].x, y[1], L[1].z, { yaw: SOL }), m.coisa(termo, t.x, m.chao(t.x, t.z), t.z)]; }
function sentaPar(m) { separa(m); if (m.d.par && !m.d.par.gone) m.some(m.d.par); const q = m.d.L[1], b = em(q, 0, -0.03), e = contigo(m, b, SOL, { set: { senta: 0.44 } }); e.gesto(POSE.mesa, 1e9); return e; }
async function sentaEu(m, ja) { const S = m.n.m.sentar, q = m.d.L[0], b = em(q, 0, -0.03), pe = em(q, 0, 0.62); if (!S) return; S.tecla = () => false; m.noFim(() => { delete S.tecla; if (S.q) S.levanta(); }); S.senta({ x: b.x, y: m.chao(q.x, q.z), z: b.z, h: 0.44, yaw: SOL, px: pe.x, pz: pe.z }); let t = 0; await m.espera(dt => (t += dt || 0) > (ja ? 3 : 5) || S.k >= 1); }
async function noFarol(m) { const { g } = m; m.semPolicia(); m.tempo('limpo'); const v = carro(m, { ...PARA, yaw: PI }); carga(m, v); const c = m.d.van = m.carroEm('candongo', -648, -541, AZUL, { yaw: 2.4, meu: false }); c.lock = 'Não tem gasóleo'; m.poeJogador(-628.6, -549, SOL); g.focus.copy(m.p.pos); contigo(m, { x: -627.5, z: -547 }); junta(m); }
async function areia(m) {
  const { g, n, p } = m, v = m.d.carro, nome = nomePar(m), T0 = g.traffic.max; manha(m, 5.52); vazio(m, LUG.x, LUG.z, 24); vazio(m, FAROL.x, FAROL.z, 40); g.traffic.max = 0; m.noFim(() => { g.traffic.max = T0; }); let on = true; m.junto(m.espera(dt => { manha(m, min(5.62, m.d.R.h + (dt || 0) * 0.002)); return !on; })); v.ctl.hand = 1; plateia(m); m.junto(m.falas([[COB, 'Isto dá direito a dez viagens de graça!'], [DED, 'Nove. O café também conta.']]));
  if (p.car) await m.sai('Sai do carro'); carga(m, v); await m.tira(v, m.d.cad, { texto: 'Tirar as cadeiras', r: 1.7, txt: 'Tira as cadeiras do carro' });
  const L = { x: LUG.x, z: LUG.z, y: m.chao(LUG.x, LUG.z) }; m.junto(m.fala(nome, 'Ali, ao pé da água. Virado para onde o céu está cor de laranja.')); m.tiraCoisa(await m.poe({ ...L, yaw: SOL }, { texto: 'Pôr as cadeiras na areia', r: 1.8, anel: 1.2, txt: 'Põe as cadeiras na areia, viradas para o mar' })); m.d.cad = null; poeCadeiras(m); const e = m.d.par;
  separa(m); const s = em(m.d.L[1], 0, 0.6); await m.anda(e, s.x, s.z, { v: 1.5, r: 0.45, yaw: SOL, face: false }); const f = sentaPar(m); m.junto(m.fala(nome, 'Aah. Nem num hotel de cinco estrelas.')); await m.usa(m.d.CAD[0], 'Sentar', 0, { r: 1.7, alt: 1.3, txt: 'Senta-te', gesto: null }); m.obj(''); await sentaEu(m); f.gesto(POSE.bebe, 9, 'copo'); on = false; await m.fala(nome, 'O café está frio. Finge que não.');
}

// ---------- 5. O nascer do sol ----------
// Uma lembrança: apaga-se a luz, monta-se o sítio com quem lá esteve, e vê-se enquanto se ouve a voz de quem está contigo
async function lembra(m, h, sitio) {
  const { g, p } = m; g.fade(1); await m.dorme(0.5); for (const e of m.d.lem || []) m.some(e); m.d.lem = []; if (m.d.R) m.d.R.fim = true; const poe = (look, x, z, yaw, o = {}) => { const e = m.pessoa(look, x, z, yaw, { face: false, ...o, set: { variante: o.v || 0, intocavel: true, ...(o.escala && { escala: o.escala }) } }); if (e) { solta(e); m.d.lem.push(e); } return e; };
  const S = await sitio(poe); if (!S) return; p.preso = true; g.focus.copy(p.pos); vazio(m, p.pos.x, p.pos.z, 15); m.hora(h); g.sky.hour = h; g.sky.envT = 99; await prontas(m, [p.look, ...m.d.lem.map(e => e.look)]); g.fade(0); await planos(m, S);
}
async function lembrancas(m) {
  separa(m); if (m.d.par && !m.d.par.gone) m.some(m.d.par); m.d.par = null; m.g.hud.semTitulo?.();
  const { g, n, p } = m, nome = nomePar(m), a = par(m).p, lue = par(m).id === 'lueji' || a.nome === LUE, T = t => texto(m, t), k = servicos(g), Y = (x, z, h) => [x, m.chao(x, z) + h, z], T0 = g.traffic.max, d0 = g.densa ?? 1, esc = m.mod.esc; let on = true; const fim = () => { if (!on) return; on = false; g.traffic.max = T0; g.density = d0; p.preso = false; for (const e of m.d.lem || []) m.some(e); m.d.lem = []; }; m.noFim(fim); g.traffic.max = 0; g.density = 0; n.m.sentar?.levanta?.();
  if (m.mod.feitas.golpe) await lembra(m, 10.2, poe => { m.poeJogador(-327.6, 178.5, -PI / 2); const e = poe('dede', -327.4, 176.7, -PI / 2, { nome: DED }); e?.gesto(POSE.festeja, 1e9); gesto(g, 'acena', { seg: 2 }); return [{ de: Y(-334.2, 180.8, 1.35), ate: Y(-332.6, 179.4, 1.5), olha: Y(-326.6, 177.4, 1.35), fov: 44, seg: 4.6, fala: [nome, 'Tu começaste num banco. Com o Dedé a dizer que ia correr bem.'], faz: () => diz(m, e, 'Vai correr bem!', 2.6) }]; });
  if (m.mod.feitas.fuga) await lembra(m, 22.2, poe => { m.poeJogador(1254.1, -674.6, 0.9); const e = poe('luejip', 1255.7, -673.9, -2.2, { nome: LUE }); e?.gesto(POSE.ri, 1e9); return [{ de: Y(1259.4, -678.4, 1.3), ate: Y(1258.1, -677.2, 1.45), olha: Y(1254.9, -673.9, 1.25), fov: 44, seg: 4.4, fala: [nome, lue ? 'Depois foste buscar-me à prisão. Pelo esgoto!' : 'Depois foste buscar a Lueji à prisão. Pelo esgoto!'], faz: () => diz(m, e, 'Cheira a esgoto.', 2.4) }]; });
  await lembra(m, 9.1, poe => { m.poeJogador(18.6, 188.2, 0.4); const e = poe('beto', 20.2, 189.4, -1.9, { nome: BET }); e?.gesto(POSE.conversa, 1e9); return [{ de: Y(22.6, 193.6, 1.35), ate: Y(21.4, 192.4, 1.5), olha: Y(19.2, 188.6, 1.3), fov: 44, seg: 4.4, fala: [nome, k >= 5 ? `Arranjaste trabalho. ${k} serviços, sem uma queixa. Quase.` : 'Arranjaste trabalho. Eu nem acreditei.'], faz: () => diz(m, e, 'Trabalho não falta!', 2.4) }]; });
  await lembra(m, 17.1, poe => { const F = porta(n), A = em(F, 0.55, 0.9), B = em(F, -0.55, 0.9), Q = (u, d, h) => { const q = em(F, u, d); return [q.x, F.y + h, q.z]; }; m.poeJogador(A.x, A.z, F.yaw - 0.35); const e = poe(a.look, B.x, B.z, F.yaw + 0.35, { v: a.v, escala: a.escala, nome }); e?.gesto(POSE.ri, 1e9); return [{ de: Q(1.6, 5, 1.35), ate: Q(0.7, 4, 1.5), olha: Q(0, 0.6, 1.25), fov: 44, seg: 4.4, fala: [nome, 'E uma porta só nossa. A chave ainda encrava, mas é nossa.'] }]; });
  if (esc.traje && n.m.familia.s.cas) await lembra(m, 17.75, async poe => { await traje.veste(m); const S = m.d.S = new Sitio(m), y = S.y, q = la(-0.44, ALTAR[1]), r = la(0.44, ALTAR[1]), L = traje.par(m), M = (x, h, z) => { const w = la(x, z); return [w.x, y + h, w.z]; }; m.poeJogador(q.x, q.z, PI / 2, y + 0.075); const e = poe(L.look, r.x, r.z, PI / 2, { v: L.v, escala: a.escala, nome, y: y + 0.075 }); poe(DOMINGAS, la(0, -6.35).x, la(0, -6.35).z, PI / 2, { nome: DOM, y: y + 0.075 })?.gesto(POSE.aplaude, 1e9); const H = e && maosDadas(m, e); H?.sobe(1); m.d.maos = H; return [{ de: M(1.5, 1.2, 1.2), ate: M(0.6, 1.5, -0.6), olha: M(0, 1.45, -5.4), fov: 46, seg: 5, fala: [nome, T('E depois isto. {Os} {dois} a tremer, e o Dedé a acabar com o bolo.').replace('{Os}', 'Nós')] }]; });
  g.fade(1); await m.dorme(0.5); m.d.maos?.fecha(); traje.despe(m); fim();
}
async function sol(m) {
  const { g, n, p } = m, nome = nomePar(m), T = t => texto(m, t), L = MIUDOS(m); let mus = null; if (!m.d.L) { await noFarol(m); poeCadeiras(m); plateia(m); } await lembrancas(m);
  // De volta às cadeiras, com o céu já claro
  m.poeJogador(em(LUG, 0.36, 0.7).x, em(LUG, 0.36, 0.7).z, SOL); g.focus.copy(p.pos); p.preso = false; vazio(m, LUG.x, LUG.z, 24); poeCadeiras(m); const e = sentaPar(m); plateia(m); m.d.ded?.gesto(POSE.filma, 1e9, 'fone'); let h = 5.6, passo = 0.0062, on = true; m.hora(h); g.sky.hour = h; g.sky.envT = 99; m.noFim(() => { on = false; }); m.junto(m.espera(dt => { if (!on) return true; h = min(6.08, h + (dt || 0) * passo); g.sky.hour = h; return false; })); await sentaEu(m, true); mus = n.m.musica?.coluna?.({ id: 'aurora', x: LUG.x, y: m.chao(LUG.x, LUG.z) + 1, z: LUG.z, genero: 'semba', raio: 40, volume: 0.24, corte: 4200 }); m.noFim(() => n.m.musica?.apaga?.('aurora')); void mus; await prontas(m, [p.look, e.look]);
  const y = m.chao(LUG.x, LUG.z), W = (u, d, a) => { const q = em(LUG, u, d); return [q.x, y + a, q.z]; }, luz = W(0.1, 2.2, 1.5); g.fade(0); const semLuz = brilho(m, () => g.fx.lume(...luz, 6, [1.3, 0.92, 0.62]));
  await planos(m, [
    { de: W(0.5, -4.6, 1.55), ate: W(0.1, -3.5, 1.3), olha: W(0, 6, 1.0), fov: 46, seg: 5.5, todo: true, fala: [nome, 'Olha. Está a nascer.'] },
    { de: W(-1.9, 2.1, 1.15), ate: W(-1.5, 1.9, 1.15), olha: W(0, 0, 0.92), fov: 40, seg: 4.4, fala: [nome, 'A primeira vez que o vimos juntos, tu nem sabias o meu nome todo.'], faz: () => e.gesto(POSE.conversa, 4) },
    { de: W(1.75, 1.7, 1.1), ate: W(1.45, 1.5, 1.1), olha: W(0.1, 0, 0.95), fov: 38, seg: 4.4, fala: [nome, L[0] ? `Agora somos ${['três', 'quatro', 'cinco'][min(2, L.length - 1)]}, e alguém tem de ir comprar pão.` : 'Agora somos nós, e alguém tem de ir comprar pão.'] },
  ]);
  const r = await m.escolha('amanha', e, nome, ['E agora? O que é que tu queres?'], [{ t: 'Uma casa maior.', v: 'casa' }, { t: 'Nada. Só isto.', v: 'isto' }, { t: 'Que ninguém me peça mais cabos.', v: 'cabo' }]); passo = 0.011;
  await planos(m, [
    { de: W(-1.5, 1.7, 1.1), ate: W(-1.25, 1.5, 1.1), olha: W(-0.2, 0, 0.95), fov: 38, seg: 4, fala: [nome, r === 'casa' ? 'Maior? E quem é que a varre?' : r === 'cabo' ? 'Então muda de número. E de amigos.' : 'Era isso que eu queria ouvir.'], faz: () => e.gesto(POSE.ri, 3) },
    { de: W(5.2, -5.5, 1.5), ate: W(4.6, -4.9, 1.6), olha: W(7.6, -2.6, 1.25), fov: 42, seg: 3.6, fala: [DED, 'Eu também estou aqui, mas não faz mal.'] },
    { de: W(0, -3.2, 1.35), ate: W(0, -13, 4.6), olha: W(0, 8, 1.1), olhaAte: W(0, 14, 2.4), fov: 48, fovAte: 56, seg: 11, todo: true, faz: () => { semLuz(); g.hud.banner('DIKUMBY', 'O nascer do sol'); g.audio.success?.(); } },
  ]); on = false; if (m.d.R) m.d.R.fim = true;
}

// ---------- 6. O mata-bicho ----------
async function mesa(m) {
  const { g, n, p } = m, M = n.m.familia, id = M.s.casa, F = porta(n), L = MIUDOS(m), nome = nomePar(m); g.fade(1); await m.dorme(0.6); n.m.musica?.apaga?.('aurora'); if (n.m.sentar?.q) n.m.sentar.levanta(); separa(m); for (const k of ['par', 'ded', 'cob']) if (m.d[k] && !m.d[k].gone) m.some(m.d[k]); vazia(m); if (p.car) p.exit(); m.hora(7.4); g.sky.envT = 99; m.poeJogador(F.x, F.z, F.yaw + PI, F.y); g.focus.copy(p.pos); await m.dorme(0.4); M.s.hoje.mm = 0;
  if (await n.entra('casa:' + id)) {
    const s = n.dentro, q = s.livreEm(s.saidaP[0] + 1.05, s.saidaP[1] - 1.1), J = naSala(m, s, 'mama5', q[0], q[1], atan2(s.saidaP[0] - q[0], s.saidaP[1] - 0.5 - q[1]), { nome: JOA, set: { intocavel: true } }); solta(J); const bebe = L.length === 1 && M.filhos.bebe(L[0]); await m.fala(JOA, bebe ? 'Acordou três vezes. Cantei três vezes. Fiquei sem voz.' : plural(L) ? 'Dormiram como anjos. Um dos anjos ressona.' : 'Dormiu que nem anjo. Um anjo que ressona.'); await m.fala(JOA, 'Há pão quente na mesa. Eu agora vou dormir, que avó também é gente.');
    await m.dorme(0.3); if (n.dentro === s) await M.lar.come(); if (J && !J.gone) m.some(J);
  } else { g.fade(0); await m.fala(nome, `Vamos entrar. ${plural(L) ? 'Já acordaram' : 'Já acordou'}!`); }
  // As contas de uma vida
  const N = [['Formar família', '9 de 9'], ['Serviços feitos', servicos(g)], ['Missões', Object.keys(m.mod.feitas).length + (m.mod.feitas.aurora ? 0 : 1)], ['Dias em família', M.s.dias], [plural(L) ? 'Filhos' : 'Filho', L.length > 1 ? L.length : L[0]?.n || 1], ['Vezes de cana', g.stats.presa || 'nenhuma'], ['Nível', n.m.nivel?.n]].filter(q => q[1] !== undefined && q[1] !== null);
  n.estilo('aurora', '.fim-vida .corpo{display:grid;gap:2px}.fim-vida .corpo div{display:flex;justify-content:space-between;gap:16px;padding:9px 2px;border-bottom:1px solid rgba(255,255,255,.12)}.fim-vida .corpo b{font-variant-numeric:tabular-nums}.fim-vida .corpo p{margin:12px 0 0}');
  const H = n.painel({ titulo: 'Dikumby', sub: m.mod.feitas.golpe ? 'Do assalto ao banco até ao nascer do sol' : 'De um quarto no quintal até ao nascer do sol', classe: 'fim-vida', voltar: 'A vida continua', vivo: true, constroi: c => { for (const [t, v] of N) { const d = el('div'); d.append(el('span', '', t), el('b', '', String(v))); c.append(d); } c.append(el('p', '', `Obrigado por jogares, ${n.nome()}. A cidade continua aberta: há mais missões, casas e festas.`)); } }); let fecha = false; H.espera.then(() => { fecha = true; }); m.noFim(() => H.fecha()); await m.espera(() => fecha || !n.pilha.includes(H));
}

// ---------- A ficha ----------
export const aurora = {
  id: 'aurora', t: 'O nascer do sol', quem: JOA, look: 'mama5', v: 0, salas: ['casa:'], deixa: ['mesa'], fim: 'A vida continua', premio: 20000, hora: [3.5, 5.1], cedo: 'Isto só tem graça antes de o sol nascer. Volta lá para as três e meia da manhã.', sim: 'Vamos ver o sol nascer', nao: 'Hoje não',
  at: (c, n) => { const F = porta(n) || banda(n), q = F.yaw === undefined ? F : em(F, 1.9, 1.4); return { x: q.x, z: q.z, yaw: F.yaw }; },
  quando: g => { const F = g.n.m.familia, a = F?.a; return !!a && a.fase === 5 && !!F.s.casa && !F.s.malas && F.s.F.length > 0 && !!porta(g.n); },
  antes: g => { const F = g.n.m.familia, L = F.s.F, a = F.a; return ['Isto são horas? São, são. São as melhores.', `Eu fico com ${miudos(L)}. ${plural(L) ? 'São uns anjos, quando dormem' : 'É um anjo, quando dorme'}.`, F.txt(`Tu e ${a.p.nome} vão ver o sol nascer. {Os} {dois}, sem ninguém a pedir água.`.replace('{Os}', 'Só {os}'))]; },
  noticia: H => ['Vistos dois namorados e um candongueiro no farol', `${H.g.n.nome()} e ${H.g.n.m.familia?.a?.p.nome || 'companhia'} viram nascer o sol em duas cadeiras de plástico. Mais atrás, um candongueiro sem gasóleo garantia que também tinha bilhete.`],
  depois: g => { const F = g.n.m.familia, a = F?.a; if (a) { F.humor(20); g.n.m.amores.sobe(a, 10); } g.save(); },
  passos: [{ nome: 'Sem acordar ninguém', faz: saida }, { nome: 'A cidade a dormir', prepara: m => noCaminho(m), faz: viagem }, { nome: 'O cabo do Tio Beto', prepara: m => noCaminho(m, AVARIA.z + 14), faz: reboque }, { nome: 'Duas cadeiras de plástico', prepara: m => noFarol(m), faz: areia }, { nome: 'O nascer do sol', prepara: m => noFarol(m), faz: sol }, { nome: 'O mata-bicho', faz: mesa }],
};
// Quem dá esta missão espera à porta da casa da família: se a casa muda, muda também
export const muda = (g, H) => { const k = g.n.m.familia?.s.casa || ''; if (H.casaK === k || H.m) return; H.casaK = k; if (!H.sitios.delete('aurora')) return; g.n.tira('mis:aurora'); H.largaGente('aurora'); H.disp = H.disp.filter(d => d.q.id !== 'aurora'); };
void cos; void tira;
