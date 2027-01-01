// «A tua vida»: os caminhos da cidade (missões, casa, trabalho, amor e família, pais), cada um com os seus passos por ordem. Serve o telemóvel e a linha
// do que falta fazer (js/mod/caminho.js). A história principal, que passa por todos, está em capitulos.js. Só dados: cada caminho recebe o jogo e devolve
// { estado: uma linha, passos: [{ t, d o que se faz, ok, o frase curta para o ecrã, onde: { x, z }, v valor, fio: conversa, vai: outro caminho }], mais: [{ titulo } | { t, d, v, onde, feito }] }
import { PLACES } from '../city.js';
import { LISTA } from '../mod/casas.js';
import { LINHAS } from '../missoes/linhas.js';
import { zona } from '../mapa.js';
import { TIPOS, aberta } from '../gente/oficios.js';
import { com } from '../gente/vias.js';
import { fmtKz } from '../util.js';
const { hypot, min, round } = Math, S = g => g.stats;
export const horas = h => `${Math.floor(h)}h${h % 1 ? String(round(h % 1 * 60)).padStart(2, '0') : ''}`;
const bairro = q => zona(q.x, q.z)?.[0] || 'Luanda', dist = (g, q) => hypot(q.x - g.focus.x, q.z - g.focus.z), perto = (g, L) => L.reduce((a, b) => (!a || dist(g, b) < dist(g, a) ? b : a), null);

// ---------- Missões ----------
// Quem chama, o que se faz, quanto rende e aonde se vai em cada capítulo (js/missions.js)
const CAP = [
  ['Tio Beto', 'Entra no Múcua laranja e leva-o à oficina do tio.', 2500, 'Vai até à luz cor de laranja: é lá que está o carro'], ['Tio Beto', 'Vai de carro ao porto, antes do fecho, e traz uma peça sem a partir.', 4000, 'Vai ter com o Tio Beto à oficina'], ['Tio Beto', 'Reboca o candongueiro da Dona Zefa com o cabo da carrinha.', 5500, 'Vai ter com o Tio Beto à oficina'],
  ['Nádia Relâmpago', 'Corrida até ao farol contra três carros. Leva um carro teu.', 9000, 'Vai de carro ter com a Nádia à Marginal'], ['Tio Beto', 'Tira o jipe preto do porto, despista a polícia e leva os papéis à Fortaleza.', 12000, 'Vai ter com o Tio Beto à oficina'], ['Tio Beto', 'O Dom Falcato vai fugir. Bate-lhe no carro até ele parar.', 40000, 'Vai ter com o Tio Beto à Fortaleza'],
];
// Quem é «o» e quem é «a»
export const artigo = nome => (/^(Tio|Kota (?!Domingas|Filó)|Mestre|Dedé|Nelo|Beto|Sô )/.test(nome) ? 'o' : 'a');
const FAZ = {
  c1m1: 'O dinheiro da kixikila desapareceu. Dorme no quintal, toma banho, come e vai ver o banco por dentro.', c1m2: 'Levanta a encomenda no porto, escolhe o carro da fuga e combina o plano.', c1m3: 'Entra no banco, à bruta ou à calada, e sai com o que é das vizinhas.', c1m4: 'Foge pela Marginal acima, larga o carro e decide o que se faz ao dinheiro.',
  c2m1: 'Leva a marmita à Lueji, na Comarca, e olha bem para as grades.', c2m2: 'Vai buscar o cabo à oficina e deixa a grade preparada.', c2m3: 'Passa pelo holofote sem ninguém dar por ti e tira a Lueji de lá.', c2m4: 'Livra-te da grade, passa para o Mussulo e vê o sol nascer no mar.',
  c3m1: 'Arranja o quarto do Sô Adão: varre, monta a cama, pendura a roupa e conhece os vizinhos.', c3m2: 'Três propostas, um dia de trabalho: a obra, o mercado ou uma caixa misteriosa. No fim, guarda o kumbu no cofre.',
  golpe: 'O banco ficou com o dinheiro da kixikila. Entra, abre o cofre e sai com a caixa 17.', fuga: 'A Lueji foi presa por te ajudar. Leva-lhe calulu à visita e tira-a de lá à noite.',
  banda: 'Arranja um quarto no quintal do Sô Adão: a trabalhar, a trocar favores ou à socapa.', kumbu: 'Junta 10 000 Kz para entrar na kixikila. Escolhes tu como.', alguem: 'Há festa no quintal. Conhece alguém e ganha a sua confiança.',
  saida: 'O Falcato sai do tribunal. Não vai correr como pensas.', paredes: 'Recebe o dinheiro da renda, arranja casa e passa lá a primeira noite.', luzfoi: 'Falta a luz no posto do Rangel. Põe o gerador a trabalhar.', batida: 'Dança no Clube Maresia e faz três perguntas a quem trata das contas.',
  casamento: 'Escolhe a roupa, vai em cortejo até à Ilha e diz que sim antes de o sol se pôr.', aurora: 'A Mamã Joaquina fica com os miúdos. Vai ver o sol nascer a dois.',
  caderno: 'Descobre quanto deve cada freguês da Mana Zita. Nem todos dizem a verdade.', trabalho: 'Fotografa cinco sítios de Luanda e ouve o que diz o guia.',
};
// Uma missão das linhas, contada como passo: quem a dá, onde e a que horas
export function daMissao(g, id) {
  const H = g.n.m.missoes, q = LINHAS.flatMap(L => L.missoes).find(q => q.id === id); if (!q || !H) return null; const s = H.disp.some(d => d.q.id === id) && H.onde(q);
  return { t: q.t, nome: q.t, d: FAZ[id] || '', quem: q.quem, ok: !!H.feitas[id], o: `Vai falar com ${artigo(q.quem)} ${q.quem}${s ? `, ${com('em', bairro(s))}` : ''}`, onde: s ? { x: s.x, z: s.z } : null, hora: q.hora, kz: typeof q.premio === 'number' ? q.premio : 0 };
}
export function missoes(g) {
  const n = g.n, H = n.m.missoes, M = g.missions, P = [], mais = []; M.list.forEach((c, i) => { const [quem, d, kz, o] = CAP[i] || ['Tio Beto', '', 0, 'Vai ter com o Tio Beto']; P.push({ t: c.t, nome: c.t, d: M.fechado ? 'Abre quando tiveres um quarto na banda.' : d, quem, ok: M.done > i, o, onde: M.fechado ? null : { x: c.at[0], z: c.at[1] }, kz }); });
  const disp = new Set((H?.disp || []).map(d => d.q.id)), feitas = H?.feitas || {}; for (const L of LINHAS) for (const q of L.historia ? [] : L.missoes) {
    if (L.principal) { P.push(daMissao(g, q.id)); continue; }
    if (!disp.has(q.id)) continue; if (!mais.length) mais.push({ titulo: 'Quem também te chama' }); const s = H.onde(q); mais.push({ t: q.t, d: `${q.quem} · ${bairro(s)}. ${FAZ[q.id] || ''}`, onde: { x: s.x, z: s.z }, feito: !!feitas[q.id] });
  }
  for (const [id, q] of g.marcas) if (id.startsWith('favor:') && (!q.quando || q.quando(g))) { mais.push({ titulo: 'Gente a pedir ajuda' }, { t: 'Dar uma mão', d: 'Quem acena precisa de ajuda. No mapa é um ponto de interrogação.', onde: { x: q.x, z: q.z } }); break; }
  const f = P.filter(p => p.ok).length; return { estado: f === P.length ? 'Todas as que há, por agora' : `${f} de ${P.length} missões`, passos: P, mais, tapa: true };
}

// ---------- Casa ----------
// Quem prefere fazer a sua: o terreno e a fase em que a obra vai (js/mod/lote.js)
const obra = g => { const O = g.n.m.lote, l = O?.linhas()[0]; if (!l) return []; const p = O.S ? O.sitio : O.livre1(); return [{ titulo: 'Fazer a tua' }, { t: l.nome, d: l.desc, onde: { x: p.x, z: p.z } }]; };
export function casa(g) {
  const n = g.n, C = n.m.casas, F = C?.F || {}, ids = Object.keys(F).filter(id => !LISTA[id].solta).sort((a, b) => LISTA[a].renda - LISTA[b].renda), minhas = C?.proprias || [], tem = minhas.length > 0, kz = g.player.money, cem = v => round(v / 100) * 100, entrada = id => cem(LISTA[id].renda) * 3, barata = ids[0], alvo = tem ? null : ids.filter(id => entrada(id) <= kz).pop() || barata, pt = id => (F[id] ? { x: F[id].x, z: F[id].z } : null), eu = C?.morada && minhas.includes(C.morada) ? C.morada : minhas[0], c = eu && C.c[eu]; if (!barata) return { estado: '', passos: [], mais: [] };
  const L = LISTA[alvo || barata]; return {
    estado: tem ? `${LISTA[eu].nome} · ${(t => t[0].toLowerCase() + t.slice(1))(C.estado(eu))}` : 'Ainda não tens casa', passos: [
      { t: `Juntar ${fmtKz(entrada(barata))}`, d: 'É o que custa entrar na casa mais barata: duas semanas de renda e a comissão.', ok: tem || kz >= entrada(barata), v: `Tens ${fmtKz(kz)}`, o: `Junta ${fmtKz(entrada(barata))} para arrendar casa`, vai: 'trabalho' },
      { t: 'Falar com o micheiro', d: 'Está à porta da casa vazia: no mapa é uma chave verde. Mostra-te a casa por dentro.', ok: tem || Object.keys(S(g).mich || {}).length > 0, onde: pt(alvo || barata), o: `Fala com o micheiro: ${L.curto}` },
      { t: 'Arrendar ou comprar', d: 'Pergunta «Quanto custa?» e pede desconto antes de fechar negócio.', ok: tem, onde: pt(alvo || barata), o: `Arrenda ou compra: ${L.curto}` },
      { t: 'Comprar os móveis', d: 'Lá dentro, em Obras: cama, fogão, sofá, televisão e pintura.', ok: !!c && Object.values(c.niv || {}).filter(v => v > 0).length >= 3, onde: eu && pt(eu), o: 'Compra móveis para a tua casa' },
      { t: 'Ter casa própria', d: 'Quem compra deixa de pagar renda. A casa nunca se perde por ficares uns dias sem jogar.', ok: minhas.some(id => C.c[id].t === 'compra'), onde: eu && pt(eu), o: 'Junta kumbu e compra a tua casa' },
    ], mais: [{ titulo: 'As casas de Luanda' }, ...ids.map(id => ({ t: LISTA[id].nome, d: C.tem(id) ? C.estado(id) : `${fmtKz(cem(LISTA[id].renda))} por semana, ou ${fmtKz(LISTA[id].preco)} para comprar`, onde: pt(id), feito: C.tem(id) })), ...obra(g)],
  };
}

// ---------- Trabalho ----------
const marca = (g, k) => { const L = [...g.marcas].filter(([id, q]) => id.startsWith(k) && (!q.quando || q.quando(g))).map(([, q]) => q); return perto(g, L); };
const porta = g => { for (const r of [24, 80, 260]) { const q = g.city.portas?.perto(g.focus.x, g.focus.z, r, 1)[0]; if (q) return q; } return null; };
// Onde está quem faz este ofício: a cena de rua mais perto que esteja aberta a esta hora, ou então a mais perto de todas
const cena = tipo => g => { const T = TIPOS[tipo], G = g.n.m.gente, L = (G?.cenas?.L || []).filter(c => c.tipo === tipo); return T && aberta(T, g.sky.hour, G.dia()) && perto(g, L.filter(c => !c.partido)) || perto(g, L); };
export const OFICIOS = [
  { t: 'Recados aos vizinhos', paga: '500 a 800 Kz', d: 'Bate a uma porta e pergunta se precisam de ajuda.', k: ['recados'], onde: porta, o: 'Bate a uma porta e pergunta se precisam de ajuda' },
  { t: 'Candongueiro', paga: '450 a 1 500 Kz por viagem', d: 'Ao volante de um táxi azul e branco, aceita o serviço e leva gente.', k: ['taxi'], onde: g => perto(g, g.city.stops.map(s => ({ x: s[0], z: s[1] }))), o: 'Entra num táxi azul e branco e aceita o serviço' },
  { t: 'Piloto de mota', paga: '400 a 1 200 Kz por corrida', d: 'Fala com quem manda na praça de motas. Leva-se gente e encomendas.', k: ['kupapata', 'carretos'], onde: g => marca(g, 'tr:praca'), o: 'Fala com quem manda na praça de motas' },
  { t: 'Dar boleias', paga: '200 a 700 Kz', d: 'Quem estende o braço à beira da estrada quer boleia. Pára ao lado.', k: ['boleias'] },
  { t: 'Lavar carros', paga: '600 a 1 000 Kz', d: 'Fala com quem está a lavar carros na rua e pega na esponja.', k: ['lavou'], onde: cena('lavagem'), o: 'Fala com quem lava carros na rua' },
  { t: 'Encher o candongueiro', paga: '200 a 400 Kz', d: 'Nas paragens, de manhã cedo e ao fim da tarde. Chama pela rota certa.', k: ['lotou'], onde: cena('paragem') },
  { t: 'Engraxar sapatos', paga: 'Gorjeta', d: 'Fala com quem engraxa na rua: deixam-te experimentar.', k: ['engraxou'], onde: cena('engraxador') },
  { t: 'Bater o pilão', paga: '200 Kz e comida', d: 'Nos bairros, de manhã e ao fim da tarde. É preciso ritmo.', k: ['pilao'], onde: cena('pilar') },
  { t: 'Pescar na baía', paga: 'Conforme o peixe', d: 'Pede a cana a quem está a pescar. De manhã e ao fim da tarde picam melhor.', k: ['peixes'], onde: cena('pesca') },
  { t: 'Fotografia de moda', paga: '200 a 1 800 Kz', d: 'À beira-mar, pega na máquina de quem fotografa.', k: ['sessoes'], onde: cena('fotos') },
  { t: 'Dar uma mão', paga: 'Conforme o favor', d: 'Quem acena precisa de ajuda. No mapa é um ponto de interrogação.', k: ['favores'], onde: g => marca(g, 'favor:') },
  { t: 'Ajudar numa campanha', paga: 'Paga ao fim do serviço', d: 'Cartazes, panfletos ou carro de som, de segunda a sexta.', k: ['campanha'], onde: g => marca(g, 'banca:') },
];
export const feitos = (g, o) => o.k.reduce((a, k) => a + (S(g)[k] || 0), 0);
export const servicos = g => OFICIOS.reduce((a, o) => a + feitos(g, o), 0);
export function trabalho(g) {
  const E = g.n.m.emprego, T = OFICIOS.reduce((a, o) => a + feitos(g, o), 0) + (S(g).turnos || 0), D = OFICIOS.filter(o => feitos(g, o) > 0).length, kz = g.player.money, r = OFICIOS.filter(o => o.o && !feitos(g, o))[0] || OFICIOS[1], p = o => { const q = o.onde?.(g); return q ? { x: q.x, z: q.z } : null; };
  return { estado: T ? `${T} ${T === 1 ? 'serviço feito' : 'serviços feitos'}` : 'Ainda não ganhaste nada a trabalhar', passos: [
    { t: 'Ganhar o primeiro kumbu', d: `O mais fácil: ${OFICIOS[0].t.toLowerCase()}. ${OFICIOS[0].d}`, ok: T > 0, onde: p(OFICIOS[0]), o: OFICIOS[0].o },
    { t: 'Fazer cinco serviços', d: `Sugestão: ${r.t.toLowerCase()}. ${r.d}`, ok: T >= 5, v: `${min(T, 5)} de 5`, onde: p(r), o: r.o }, { t: 'Experimentar quatro trabalhos', d: `Ainda não fizeste: ${r.t.toLowerCase()}. ${r.d}`, ok: D >= 4, v: `${min(D, 4)} de 4`, onde: p(r), o: r.o },
    { t: 'Fazer trinta serviços', d: 'Quem trabalha seguido ganha mais por viagem.', ok: T >= 30, v: `${min(T, 30)} de 30`, onde: p(r), o: r.o }, ...(E ? [{ t: 'Ter emprego certo', d: 'Hipermercado, obra ou entregas de mota: faz um turno e recebe o salário.', ok: (S(g).turnos || 0) > 0, onde: E.porta(E.J || 'mota'), o: 'Fala com a chefia e pede emprego' }] : []), { t: 'Juntar 50 000 Kz', d: 'Dá para comprar o T1 do Prenda e ainda sobra.', ok: kz >= 5e4 || (g.n.m.perfil?.c?.rico || 0) >= 5e4, v: fmtKz(kz), o: 'Junta 50 000 Kz' },
  ], mais: [...(E ? [{ titulo: 'Emprego com salário' }, ...E.linhas()] : []), { titulo: 'Todos os trabalhos' }, ...OFICIOS.map(o => ({ t: o.t, d: `${o.paga}. ${o.d}`, v: feitos(g, o) ? `${feitos(g, o)}×` : '', onde: p(o), feito: feitos(g, o) > 0 })), ...(g.n.m.contrabando ? [{ titulo: 'Fora da lei' }, g.n.m.contrabando.ficha] : [])] };
}

// ---------- Amor e família ----------
export function amor(g) {
  const n = g.n, A = n.m.amores, M = n.m.familia; if (!A || !M) return { estado: '', passos: [], mais: [] }; const a = A.namoro, L = [...A.L.values()].filter(x => !x.so), T = f => L.some(f), F = M.s.F.length, N = a?.p.nome, q = M.passo();
  const P = [
    { t: 'Conhecer alguém', d: 'Os corações no mapa são de quem gosta de conversar. Ouve e pede o número.', ok: !!a || T(x => x.num), o: 'Conhece alguém: procura os corações no mapa' }, { t: 'Sair juntos', d: 'Combina pelo telemóvel: Marginal, jantar, praia, miradouro ou dança. Leva uma prenda.', ok: !!a || T(x => x.num && x.enc >= 2 && x.af >= 50), o: 'Combina um encontro pelo telemóvel' },
    { t: 'Namorar', d: 'Depois de dois encontros, pergunta na conversa.', ok: !!a, o: 'Pergunta se querem namorar' }, { t: 'Pedir a mão', d: 'Fala disso num encontro ou por chamada. Depois junta-se a carta, o pano, três gasosas e o envelope.', ok: a?.fase >= 4, o: 'Prepara o pedido à família' }, { t: 'Casar', d: 'A Kota Domingas trata dos papéis e da festa, à beira-mar.', ok: !!M.s.cas, o: 'Vai falar com a Kota Domingas' },
    { t: 'Viver juntos', d: 'É preciso uma casa. A mala chega no mesmo dia.', ok: a?.fase === 5 && !!M.s.casa, o: 'Arranja casa para os dois' }, { t: 'Ter filhos', d: 'Falem disso em casa. Nascem no posto do Rangel ou vêm por adopção.', ok: F > 0, o: 'Falem de filhos, em casa' },
  ], c = P.find(p => !p.ok); if (c?.t === 'Casar') { const { d, quem, o, onde, hora } = daMissao(g, 'casamento') || c; Object.assign(c, { d, quem, o, onde, hora }); } else if (c) { Object.assign(c, { d: q.d, onde: q.onde, fio: q.fio }); if (!q.t.startsWith(c.t)) { c.d = `${q.t}. ${q.d}`; if (c.t === 'Pedir a mão') c.o = q.t; } else if (q.mao) c.o = 'Liga na aplicação Família e pede a mão'; } const O = A.proximo(); if (!P[0].ok) P[0].onde = O;
  return { estado: a ? `${M.s.cas ? 'Casamento' : M.ele(['', '', '', 'Namoro', 'Noivado', 'A viver {juntos}'][a.fase])} com ${N}${F ? ` · ${F} ${F === 1 ? 'filho' : 'filhos'}` : ''}` : T(x => x.num) ? 'A conhecer gente' : 'Ainda sem ninguém', passos: P, mais: [], app: 'familia' };
}

// ---------- Pais ----------
export function pais(g) {
  const M = g.n.m.familia, Q = M?.pais, s = Q?.s, q = Q?.onde; if (!q) return { estado: '', passos: [], mais: [] }; const D = Q.dia - s.d, a = M.a, sg = a && M.pedido.q;
  return { estado: !s.v ? `Moram ${com('em', Q.zona)}. Estão à tua espera` : `Última visita: ${D <= 0 ? 'hoje' : D === 1 ? 'ontem' : `há ${D} dias`}`, passos: [
    { t: 'Visitar os teus pais', d: `Moram ${com('em', Q.zona)}: no mapa é a casa azul. Bate à porta: abrem a qualquer hora.`, ok: s.v > 0, onde: q, o: 'Visita os teus pais' }, { t: 'Comer à mesa com eles', d: 'Às horas da refeição: 6h às 8h30, 11h30 às 14h30 e 18h30 às 21h30.', ok: !!(s.c & 1), onde: q, o: 'Come com os teus pais, à hora da refeição' },
    { t: 'Levar uma prenda', d: 'Pão, fruta ou peixe da cantina. Dá-se na conversa.', ok: !!(s.c & 2), onde: q, o: 'Compra pão ou fruta e leva aos teus pais' }, { t: 'Conhecer a família de quem namoras', d: 'Quando houver namoro sério, bate-se à porta da outra família.', ok: !!M.s.visto || a?.fase >= 4, onde: sg ? { x: sg.x, z: sg.z } : null, vai: sg ? null : 'amor', o: 'Conhece a família de quem namoras' },
    { t: 'Visitá-los em sete dias diferentes', d: 'Dão conselhos, contam histórias e ajudam quando falta kumbu.', ok: s.v >= 7, v: `${min(s.v, 7)} de 7`, onde: q, o: 'Passa em casa dos teus pais' },
  ], mais: [{ titulo: 'O que se faz lá' }, { t: 'Pedir conselho', d: 'Casa, trabalho, amor: a mãe sabe, e marca-te o caminho.' }, { t: 'Pedir uma ajuda', d: 'Quando tens menos de 1 500 Kz, dão-te 600 Kz. Uma vez por dia.' }, { t: 'Ouvir uma de antigamente', d: 'O baile, o machimbombo, a noite da independência.' }] };
}
