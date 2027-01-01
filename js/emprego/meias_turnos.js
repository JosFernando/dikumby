// Os turnos a meias: a mesma obra, as mesmas prateleiras ou a mesma volta de entregas, divididas em coisas que cada um vai buscar à lista.
// Quem está livre pega na próxima; ninguém espera por ninguém, a não ser no fim. A lista e quem faz o quê estão em js/emprego/ameias.js.
//   comeco(E, s)  o ponto de partida de quem chama       faz(E, s)  devolve [quem dá, missão] como os outros turnos
import { ritmo } from '../missoes/ritmo.js';
import { gesto } from '../gente/gestos.js';
import { ANDAIME, BETONEIRA, CASA, CORES_CASA, FASES, PILHA, PORTA_X } from '../casas/obra_fases.js';
import { BALDE, BARROTES, BOM, CHAPA, JANELA, LADOS, MESTRE, MUDA, PEDRA, PORTA, TORTO, desce, leva, sobe } from '../casas/obra_passos.js';
import { HIPERS } from '../hiper/lista.js';
import { DOIS_BLOCOS, diz, pick } from '../trilhos/comum.js';
import { baralhado, levaveis } from './ameias.js';
import { doRitmo, farda, media, nota, pergunta, veste } from './comum.js';
import { CAIXOTE, CHEFE, FREGUESES, LATAS, ONDE, atende, chefe, cliente, entra, naCaixa, noChao, presente, repor, vaziasDe } from './hiper.js';
import { EMB, LARANJA, PANELA, entrega, fecho, onde, pega, quem } from './estafeta.js';
import { HOJE } from './obra.js';
const { PI, min, max, floor, abs } = Math, FRENTE = CASA.z1 + 0.66, { base, x1, z1 } = CASA;
levaveis([BALDE, BARROTES, CHAPA, PORTA, JANELA, MUDA, PEDRA, DOIS_BLOCOS, CAIXOTE, ...EMB, PANELA]);

// ---------- O que é igual em todos ----------
// Um trabalho de jeito numa das coisas da lista. Se outra pessoa a acabar primeiro, a agulha pára
async function acerta(m, { a, w, alvo, n, texto, pede, txt, ge, seg = 1.5, larg = 0.22, vel = 2.1, aqui, mestre }) {
  const M = m.meias, s = M.s; if (!aqui) await m.usa(a, pede, 0, { txt, r: 1.3 }); m.p.yaw = w; s.mao = ge; let bons = 0; try {
    const r = await ritmo(m, { vezes: n, texto, txt: 'Carrega quando a agulha estiver no verde', vel, largo: larg, para: () => s.dobro, cada: async (ok, v) => { m.p.yaw = w; gesto(m.g, ge, { seg, alvo }); await m.dorme(seg * 0.8); if (v) { M.parte(ok / n * 0.94); if (v === 2 && ++bons === 2) diz(m, mestre, pick(BOM)); } else diz(m, mestre, pick(TORTO)); } }); if (r.certos || r.tortos) nota(m, doRitmo(r));
  } finally { s.mao = ''; }
}
// Carregar e montar também conta para a nota, mesmo sem régua de jeito
async function umaCoisa(m, T, i) { const a = m.d.nT; await T.faz(m, i); if (m.d.nT === a) nota(m, 1, 0.5); m.meias.feito(i); }
// As partes do turno, a partir da lista T: { chega, partes: [[nome, de, quantas, antes]], faz(m, i), fim }
function partes(T) {
  const P = T.partes.map(([nome, de, n, antes], k) => ({ nome, faz: async m => { if (!k) await T.chega(m); const M = m.meias; if (M.livres(de, n).length) await antes?.(m); for (let i; (i = M.toma(de, n)) >= 0;) await umaCoisa(m, T, i); } }));
  P.push({ nome: 'Acabar juntos', faz: async m => { await T.antesDoFim?.(m); await T.fim(m); } }); return P;
}
// À espera de quem ainda está a acabar. O que ficar livre, porque alguém saiu, faz-se aqui
async function espera(m, T) {
  const M = m.meias, g = m.g; for (let t = 0, fim = ''; !M.tudo();) {
    const i = T ? M.toma() : -1; if (i >= 0) { await umaCoisa(m, T, i); t = 0; continue; } if (!M.malta().length) break; fim = ''; let dito = '';
    await m.espera(dt => { t += dt || 0; const [f, N] = M.conta, q = M.nomes(), x = `Já acabaste a tua parte. Falta ${q || 'pouco'} (${f} de ${N})`; if (x !== dito) m.obj(dito = x); if (M.tudo() || !M.malta().length || T && M.livres().length) return true; if (t > 7 && m.n.accao('meias:fim', 'Fechar o turno sem esperar', { d: -4, sempre: true })) { fim = 'ja'; return true; } return false; }); if (fim) break;
  } m.obj('');
}

// ---------- Obra ----------
const LUGAR = [[-4.05, 2.96, PI, [-3.2, 3.5]], [5.64, -0.5, -PI / 2, [6.2, 0.4]], [-5.64, 0.6, PI / 2, [-6.2, 1.5]], [5.64, 1.5, -PI / 2, [6.3, 2.2]]], NOALTO = [0.4, 2.2, 3.8, -1], PAREDE = [-4, -0.9, 0.3, 3.7];
// Cada fase é uma lista de coisas com o seu peso: a soma é 1 e diz até onde a casa já vai
const igual = (n, p) => Array.from({ length: n }, () => p / n), paredes = np => (np > 3 ? 8 : np > 2 ? 6 : 4);
export function pesos(f, tel, np) { return f === 0 ? [...igual(4, 0.33), ...igual(4, 0.33), ...igual(4, 0.34)] : f === 1 ? igual(paredes(np), 1) : f === 2 ? (tel === 'laje' ? [...igual(4, 0.3), ...igual(4, 0.4), 0.3] : [0.125, 0.125, 0.05, 0.05, ...igual(4, 0.5), 0.15]) : f === 3 ? [0.25, 0.125, 0.125, 0.25, 0.25] : [...igual(4, 0.5), ...igual(4, 0.4), 0.1]; }
export function comeco(E, s) {
  if (s.k !== 'obra') return; const O = E.obra; if (O.S.f >= 5) O.recomeca(); const S = O.S, W = pesos(S.f, S.tel, s.np); let p = 0, ja = 0, k = 0; for (const w of W) { if ((p += w) > S.p + 0.004) break; ja = (ja | 1 << k++) >>> 0; }
  /* quase acabada não chega para todos: refaz-se a fase */ if (W.length - k < s.np * 2) { S.p = 0; ja = 0; } s.antes = s.feitas = ja; s.ini = S.f + (S.tel === 'laje' ? 10 : 0) + 100 * max(0, min(CORES_CASA.length - 1, S.cor | 0));
}
function naObra(E, s) {
  const K = E.obra, t = K.t, S = K.S, j = s.lugar, f = min(4, s.ini % 10), np = s.np; S.f = f; S.tel = floor(s.ini / 10) % 10 ? 'laje' : 'zinco'; S.cor = min(CORES_CASA.length - 1, floor(s.ini / 100)); S.andaime = 0; S.p = 0; const W = pesos(f, S.tel, np), laje = S.tel === 'laje', M = E.meias; M.lista(W.length); s.barra = 'Obra';
  const em = (x, z) => t.em(x, z), alvo = (x, h, z = z1 + 0.09) => { const a = em(x, z); return { x: a.x, y: t.y + h, z: a.z, fiada: f === 1 }; }, mestre = m => m.obra?.mestre, lado = b => b - 0.8 * j, balde = [BETONEIRA[0] - 0.5 - 0.8 * j, BETONEIRA[1] + 0.95];
  // A casa de todos: soma do que está feito e do que vai a meio. Nunca anda para trás
  const pinta = () => {
    const q = W.map((_, i) => M.quanto(i)), p = W.reduce((a, w, i) => a + w * q[i], 0); S.p = min(1, max(S.p, p > 0.9985 ? 1 : p)); if (f === 0) S.de = [q.slice(0, 4).map(v => (v >= 1 ? 1 : 0)), q.slice(4, 8), q.slice(8, 12)]; if (f === 3) S.fe = [0, 1, 2, 3, 4].reduce((a, i) => a | (q[i] >= 1 ? 1 << i : 0), 0);
    if (f === 1 && !S.andaime && W.some((_, i) => i >= W.length / 2 && (q[i] > 0 || s.agora === i || M.malta().some(a => a.tj.agora === i)))) { S.andaime = 1; E.g.hud.toast('Andaime montado'); const P = E.g.player, [x, z] = t.local(P.pos.x, P.pos.z); if (x > -2 && x < 5 && abs(z - ANDAIME.z) < 1.1 && P.pos.y < t.y + 1) { const a = em(x, 4.5); P.place(a.x, a.y + 0.05, a.z, P.yaw); } } K.sujo();
  }; let tp = 0; s.aoVer = () => { const T = performance.now(); if (T - tp > 400) { tp = T; pinta(); } }; s.aoFeito = () => pinta(); pinta();
  const desceJa = async m => { if (m.alto) { m.alto = false; await desce(m, t); } }, sobeJa = async m => { if (!m.alto) { await sobe(m, t, NOALTO[j]); m.alto = true; } }, N = k => `${k + 1} de 4`;
  const coisa = [
    async (m, i) => {
      if (i < 4) { const [x, z] = [[CASA.x0, CASA.z0], [x1, CASA.z0], [x1, z1], [CASA.x0, z1]][i]; await m.usa(em(x, z), 'Espetar a estaca', 1.9, { gesto: 'martela', txt: `Marca os cantos da casa: estaca ${N(i)}`, barra: 'A espetar a estaca', r: 1.6 }); return; }
      if (i < 8) { const [x, z, w, lugar] = LADOS[i - 4]; await acerta(m, { a: em(x, z), w: t.yaw + w, n: 3, texto: 'Cavar', pede: 'Pegar na pá', txt: `Abre o cabouco ${lugar}`, ge: 'cava', seg: 1.7, larg: 0.26, mestre: mestre(m) }); return; }
      const [x, z, , lugar] = LADOS[i - 8]; await leva(m, t, BALDE, balde, [x, z], `Leva o betão para o lado ${lugar}`, { pega: 'Encher o balde', poe: 'Despejar o balde' }); m.g.audio.ruido?.('o_terra', 0.5);
    },
    async (m, i) => {
      const alto = i >= W.length / 2, de = [lado(PILHA[0] - 0.4), PILHA[1] + 0.5]; await desceJa(m); if (!alto) { const [x, z, w, para] = LUGAR[j]; await leva(m, t, DOIS_BLOCOS, de, para, 'Leva blocos do monte para a parede', { pega: 'Pegar em dois blocos', poe: 'Pousar os blocos', fica: true }); await acerta(m, { a: em(x, z), w: t.yaw + w, alvo: abs(w) === PI ? alvo(x, base + 0.5) : alvo(x + (x > 0 ? -0.56 : 0.56), base + 0.5, z), n: 4, texto: 'Assentar o bloco', pede: 'Pegar na colher', txt: 'Assenta os blocos ao longo do cordel', ge: 'reboca', seg: 1.4, mestre: mestre(m) }); return; }
      await leva(m, t, DOIS_BLOCOS, de, [min(4.3, NOALTO[j] + 0.5), 3.9], 'Leva blocos para o andaime', { pega: 'Pegar em dois blocos', poe: 'Passar os blocos para cima', fica: true }); await sobeJa(m); await acerta(m, { w: t.yaw + PI, alvo: alvo(NOALTO[j], base + 13 * 0.75 * 0.21 + 0.2), n: 4, texto: 'Assentar o bloco', ge: 'reboca', seg: 1.4, aqui: true, mestre: mestre(m) }); await desceJa(m);
    },
    async (m, i) => {
      if (i < 4) { await desceJa(m); if (laje) { await leva(m, t, BALDE, [2.9 - 0.8 * j, 5.35], [0.9 + 0.7 * j, 3.75], 'Leva betão para o andaime', { pega: 'Encher o balde', poe: 'Prender à corda' }); m.g.audio.ruido?.('o_metal', 0.3); return; } const pau = i < 2; await leva(m, t, pau ? BARROTES : CHAPA, [lado(PILHA[0] - 0.6), PILHA[1] + (pau ? 1.35 : 0.75)], [1 + i * 0.5, 3.8], pau ? 'Leva os barrotes para o andaime' : 'Leva as chapas de zinco para o andaime', { pega: pau ? 'Pegar nos barrotes' : 'Pegar na chapa', poe: 'Passar para cima' }); return; }
      if (i < 8) { await sobeJa(m); await acerta(m, { w: t.yaw + PI, alvo: alvo(NOALTO[j], ANDAIME.y + (laje ? 1.5 : 1.6)), n: 3, texto: laje ? 'Alisar' : 'Pregar', ge: laje ? 'reboca' : 'martela', seg: 1.7, larg: 0.2, vel: laje ? 2.1 : 2.4, aqui: true, mestre: mestre(m) }); return; }
      await desceJa(m); if (laje) { await m.usa(em(0.4, 4.4), 'Molhar a laje', 2.2, { txt: 'Molha a laje, para não abrir rachas', gesto: 'mexe', barra: 'A molhar a laje', r: 1.6 }); m.g.audio.ruido?.('o_agua', 0.5); } else { await leva(m, t, PEDRA, [-5.6, 1.5], [0.4, 3.9], 'Leva uma pedra para prender o zinco', { pega: 'Pegar na pedra', poe: 'Atirar para cima' }); m.g.audio.golpe?.('chave', 0.6, m.p.pos.x, m.p.pos.y + 3, m.p.pos.z); }
    },
    async (m, i) => {
      if (!i) { await leva(m, t, PORTA, [PILHA[0] - 0.4, PILHA[1] - 0.6], [PORTA_X, 3.3, PI], 'Leva a porta para o vão', { pega: 'Pegar na porta', poe: 'Encostar ao aro' }); await acerta(m, { a: em(PORTA_X, FRENTE + 0.05), w: t.yaw + PI, alvo: alvo(PORTA_X, 1.3), n: 3, texto: 'Prender a dobradiça', pede: 'Pegar no martelo', txt: 'Prende a porta ao aro', ge: 'martela', seg: 1.8, mestre: mestre(m) }); m.g.audio.porta?.('madeira'); return; }
      if (i < 3) { const q = i > 1; await leva(m, t, JANELA, [PILHA[0] + 0.5 - 0.9 * j, PILHA[1] + 0.3], q ? [x1 + 0.7, -2.4, PI / 2] : [2, FRENTE + 0.3, 0], `Leva a janela ${q ? 'do lado' : 'da frente'}`, { pega: 'Pegar na janela', poe: 'Encaixar no vão' }); m.g.audio.golpe?.('chave', 0.5, m.p.pos.x, m.p.pos.y + 1, m.p.pos.z); return; }
      if (i === 3) { await m.usa(em(PILHA[0] - 1.3, PILHA[1] + 0.9), 'Subir o tanque com a malta', 2, { txt: 'Sobe o tanque para cima dos pilares', gesto: 'agarra', barra: 'Um, dois, e força!', r: 1.8 }); M.parte(0.5); await m.usa(em(x1 + 0.9, -3.4), 'Ligar o cano', 2.2, { txt: 'Liga o cano do tanque', gesto: 'mexe', barra: 'A apertar o cano', r: 1.5 }); m.g.audio.ruido?.('o_chave', 0.4); return; }
      await m.usa(em(PORTA_X + 1.05, FRENTE + 0.1), 'Ligar o quadro', 2.4, { txt: 'Liga o quadro da luz, ao lado da porta', gesto: 'mexe', barra: 'A ligar os fios', r: 1.4 }); m.g.audio.trecho?.('e_electrico', 0.3, 0.5, 0.5, 0.5);
    },
    async (m, i) => {
      const q = i < 4; if (i < 8) { await acerta(m, { a: em(PAREDE[j], FRENTE), w: t.yaw + PI, alvo: alvo(PAREDE[j], 1.3, z1 + 0.1), n: 3, texto: q ? 'Rebocar' : 'Pintar', pede: q ? 'Pegar na talocha' : 'Pegar no rolo', txt: q ? 'Reboca a parede da frente' : `Pinta a parede: ${CORES_CASA[S.cor].nome.toLowerCase()}`, ge: q ? 'reboca' : 'pinta', seg: 1.7, mestre: mestre(m) }); return; }
      await leva(m, t, MUDA, [PILHA[0] - 0.9, PILHA[1] - 0.9], [4.4, 4.7], 'Planta a mangueira ao canto do quintal', { pega: 'Pegar na mangueira', poe: 'Pousar na cova', fica: true }); M.parte(0.5); await m.usa(em(4.4, 5.5), 'Tapar a cova', 1.7, { txt: 'Tapa a cova com terra', gesto: 'cava', barra: 'A tapar', r: 1.4 });
    },
  ][f], fala = txt => m => { m.junto(m.fala(MESTRE, txt)); }, n2 = W.length / 2;
  const T = {
    chega: async m => { m.farda ||= farda(m.n, 'obra'); const a = em(-1.6 + 0.95 * j, 6.3), b = em(-4.3, 5.3); await m.corta(['Farda vestida', `Hoje são ${np} na obra`], async () => { await veste(m, m.farda); m.poeJogador(a.x, a.z, t.yaw + PI, a.y); m.obra = { mestre: m.pessoa('obra1', b.x, b.z, t.yaw + 0.4, { nome: MESTRE, y: b.y }) }; }); m.junto(m.fala(MESTRE, HOJE[f])); if (f === 4) S.cor = (S.cor + 1 + s.sem % (CORES_CASA.length - 1)) % CORES_CASA.length; },
    partes: [[['Marcar a casa', 0, 4], ['Abrir os caboucos', 4, 4, fala('Agora os caboucos. Cada um no seu lado!')], ['Encher de betão', 8, 4, fala('Betão até cima, e sem poupar.')]], [['As primeiras fiadas', 0, n2], ['Em cima do andaime', n2, n2, fala('Andaime montado. Parede torta vê-se da estrada!')]], laje ? [['Betão para cima', 0, 4], ['Alisar a laje', 4, 4, fala('Alisem com calma. Há lugar para todos.')], ['Molhar a laje', 8, 1]] : [['Barrotes e chapas', 0, 4], ['Pregar o zinco', 4, 4, fala('Prego na onda de cima. Em baixo pinga.')], ['Pedra contra o vento', 8, 1]], [['Porta, janelas, água e luz', 0, 5]], [['Rebocar', 0, 4], ['Pintar', 4, 4, m => m.fala(MESTRE, `O dono quer ${CORES_CASA[S.cor].nome.toLowerCase()}. Ontem queria outra!`)], ['A mangueira do quintal', 8, 1]]][f],
    faz: coisa,
    fim: async m => { await desceJa(m); await espera(m, T); pinta(); if (f === 3 && M.tudo()) { m.g.audio.voz?.('claque', m.p.pos.x + 6, m.p.pos.y + 1, m.p.pos.z + 8); m.junto(m.fala('A rua toda', 'Luuuz!')); } const e = mestre(m); await m.falaCom(e, [M.tudo() ? pick(['Assim é que se levanta uma casa: a meias!', 'Mais mãos, menos conversa. Gosto disto.']) : 'Fica o resto para amanhã. O teu está feito.'], ['Até amanhã, mestre'], { quem: MESTRE, txt: 'Diz ao mestre que acabaram' }); },
  };
  return [{ nome: 'Obra do Calemba', cor: '#d98a2a', letra: 'O' }, { t: `Obra a meias: ${FASES[f].nome.toLowerCase()}`, passos: partes(T) }];
}
// Depois de receber: a fase só fecha se ficou tudo feito. A sorte do telhado é a mesma para todos
export function arruma(E, s, tudo) { if (s.k !== 'obra') return; const O = E.obra, S = O.S; delete S.de; delete S.fe; S.andaime = 0; if (tudo) O.avanca((s.sem % 100) / 100); else O.sujo(); }

// ---------- Hipermercado ----------
function noHiper(E, s) {
  const H = HIPERS.find(h => h.id === s.k) || HIPERS[0], M = E.meias, j = s.lugar; if (s.r && s.np === 2) return naCaixaDois(E, s, H, M, j); const n = s.np * 2; M.lista(n + 3); s.barra = 'Turno'; let Q = null, lata = null;
  const cheia = (q, v) => { const k = floor(v * q.M.length + 0.01); q.M.forEach((o, i) => { if (i < k) o.visible = true; }); }, ve = () => { if (!Q) return; for (const [i, q] of Q.entries()) cheia(q, M.quanto(i)); if (lata && M.esta(n + 1)) { lata.visible = false; } };
  s.aoVer = ve; s.aoFeito = ve; const T = {
    chega: async m => { const S = await entra(m, H, 7.7, -5.4 + 0.8 * j, PI / 2, ['Farda vestida', `Hoje são ${s.np} nas prateleiras`]); presente(m, H); chefe(m, S, H, 9.1, -4.0, -PI * 0.75); Q = m.vaz = vaziasDe(m, baralhado(S.prod, s.sem), n); ve(); m.junto(m.fala(CHEFE[H.id][0], `${n} prateleiras vazias e a loja cheia. Dividam-se!`)); },
    partes: [['As prateleiras', 0, n], ['O resto da loja', n, 3]],
    faz: async (m, i) => {
      const S = m.sala; if (i < n) { const q = Q[i]; if (!q) return; await repor(m, S, q, i, n, { j, cada: v => M.parte(v * 0.94), para: () => s.dobro }); return; }
      if (i === n) { const f = { ...noChao(S, -6.4, -10.55) }; await m.usa(f, 'Ver as datas do leite', 1.4, { txt: 'Vai ao frio, ao fundo da loja, e vê as datas do leite', gesto: 'mexe', barra: 'A ler as etiquetas', r: 1.8 }); await pergunta(m, null, 'Três pacotes de leite', ['Um acabou ontem, um acaba amanhã, outro para o mês que vem.', 'O que fazes?'], ['Tiro o de ontem e ponho o de amanhã à frente', 'Ponho o do mês que vem à frente', 'Baralho tudo. Ninguém lê isso']); return; }
      if (i === n + 1) { const l = noChao(S, 1.0, 1.7); lata ||= m.coisa(LATAS, l.x, l.y, l.z); m.g.audio.golpe?.('chave', 0.7, l.x, l.y + 0.4, l.z); await m.usa(l, 'Apanhar as latas', 2.4, { txt: 'Caiu uma pilha de latas. Vai apanhá-las', gesto: 'apanha', barra: 'A apanhar latas', r: 1.6 }); lata.visible = false; nota(m, 1); return; }
      const [que, c] = ONDE[s.sem % ONDE.length], O = baralhado([1, 2, 3, 4, 5].filter(k => k !== c), s.sem).slice(0, 2); m.obj('Alguém precisa de ajuda. As placas dizem o que há em cada corredor'); await cliente(m, S, async e => { await pergunta(m, e, 'Cliente', [`Desculpe, onde é que está ${que}?`], [`No corredor ${c}`, ...O.map(k => `No corredor ${k}`)], { bem: 'Valeu! Aqui toda a gente sabe tudo.', mal: 'Já lá fui, e não há. Eu procuro, deixe estar.' }); });
    },
    fim: async m => { await espera(m, T); await adeus(m, H, M); },
  };
  return [{ nome: H.nome, cor: H.cor, letra: 'Hi' }, { t: 'Prateleiras a meias', salas: ['loja:' + H.id], passos: partes(T) }];
}
async function adeus(m, H, M) { const S = m.sala, e = chefe(m, S, H, 9.1, -4.0, -PI * 0.75); await m.falaCom(e, [M.tudo() ? (media(m) > 0.75 ? 'Loja cheia, filas curtas. Podem vir juntos mais vezes!' : 'Está feito. Conversaram mais do que arrumaram, mas está feito.') : 'Falta um bocadinho, mas a tua parte está feita.'], ['Amanhã há mais'], { quem: CHEFE[H.id][0], txt: 'Diz à chefia que acabaram' }); }
// Duas caixas abertas ao mesmo tempo, cada pessoa na sua, e uma fila só
function naCaixaDois(E, s, H, M, j) {
  const n = 6, qual = j ? 3 : 0; M.lista(n); s.barra = 'Fila'; const F = baralhado(FREGUESES, s.sem), T = {
    chega: async m => { await naCaixa(m, H, ['Caixa ' + (qual + 1), 'Duas caixas, uma fila'], qual, [0, 3]); m.junto(m.fala(CHEFE[H.id][0], 'Uma fila para as duas caixas. Quem despachar mais, ganha o meu respeito!')); },
    partes: [['Uma fila, duas caixas', 0, n]],
    faz: async (m, i) => { const S = await naCaixa(m, H, null, qual, [0, 3]); await atende(m, S, H, F[i % F.length], i, n); },
    fim: async m => { await espera(m, null); await m.fala(CHEFE[H.id][0], media(m) > 0.75 ? 'As duas caixas bateram certo até à última moeda.' : 'Faltam trocos. Amanhã contam os dois outra vez.'); },
  }; return [{ nome: H.nome, cor: H.cor, letra: 'Hi' }, { t: 'Duas caixas abertas', salas: ['loja:' + H.id], passos: partes(T) }];
}

// ---------- Entregas ----------
function naMota(E, s) {
  const M = E.meias, n = s.np * 2 + 1; M.lista(n); let primeira = null, minhas = 0; s.aoFeito = (b, a) => { if (!a) return; const [f, N] = M.conta; E.g.hud.toast(`${a.nome} entregou: ${f} de ${N}`, 'bom'); };
  const T = {
    chega: async m => { primeira = await pega(m, [`${n} entregas para ${s.np} motas. Cada um leva a sua, e ninguém se perde!`], EMB[s.lugar % 3], s.lugar); },
    partes: [['A volta a meias', 0, n]],
    faz: async (m, i) => { const k = minhas++, o = primeira; primeira = null; await entrega(m, m.v, onde(m, k), quem(m)[(k * s.np + s.lugar) % 8], i, n, { o: o || undefined, tipo: k % 2 ? 'comida' : 'encomenda', coisa: k % 2 ? PANELA : undefined }); },
    fim: m => fecho(m, () => M.tudo() ? 'Todas entregues! Duas motas, metade do tempo.' : 'A tua parte está feita. O resto vai a caminho.', () => espera(m, null)),
  }; return [{ nome: 'Vai-e-Vem Entregas', cor: LARANJA, letra: 'V' }, { t: 'Entregas a meias', passos: partes(T) }];
}
export const faz = (E, s) => (s.k === 'obra' ? naObra : s.k === 'mota' ? naMota : noHiper)(E, s);

