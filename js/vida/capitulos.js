// Em cima, os capítulos recontados (js/cap1, js/cap2), missão a missão. Depois, «Formar família», da chegada à banda até ao nascer do sol com a casa
// cheia: são nove passos; o prólogo (o assalto e a fuga)
// só aparece a quem já o tinha começado. Uns são missões (js/missoes/ e, com três caminhos à escolha, js/trilhos/), outros são a própria vida: namorar, arranjar casa,
// casar, ter filhos. Cada capítulo diz quando está feito (ok), de onde vem o passo seguinte (os caminhos de js/vida/caminhos.js), o que rende e o
// recado da Mamã Joaquina que abre o seguinte. Só dados: quem os regista é js/mod/historia.js.
import { trabalho, casa, amor, daMissao } from './caminhos.js';
import { LINHAS } from '../missoes/linhas.js';
const H = g => g.n.m.missoes, F = g => g.n.m.familia?.s, A = g => g.n.m.amores?.namoro, fez = (g, id) => !!H(g)?.feitas[id];
// O passo por fazer de um caminho
const falta = v => v.passos.find(p => !p.ok);
// Quem ainda não tem kumbu para a casa precisa de saber onde o ganhar
const comTrabalho = (g, p) => { if (!p || p.onde || p.vai !== 'trabalho') return p; const w = falta(trabalho(g)); return w?.onde ? { ...p, onde: w.onde, d: `${p.d} ${w.d}` } : p; };

// Os capítulos que já se podem jogar, pela ordem, e as missões de cada um. Acabados todos, fica o último, com o que vem a seguir
const CAP = () => LINHAS.filter(L => L.guarda), titulo = L => `Capítulo ${L.num || 1}`, VEM = { cap1: ['Capítulo 2: A Fuga', 'Está quase pronto. Até lá, a vida na banda continua.'], cap2: ['Capítulo 3: Formar Família', 'Está quase pronto. Até lá, trabalho, casa e sossego.'], get cap3() { const q = LINHAS.find(L => L.id === 'cap3'); return [['O quarto', 'O primeiro kumbu', 'Alguém especial', 'A casa e o casamento', 'A criança'][q?.missoes.length || 0] || 'Mais histórias', 'É a missão que vem a seguir. Está quase pronta.']; } };
export const feitasDe = (L, f = {}) => L.missoes.filter(q => f[q.id]).length;
export function capitulo(g) {
  const M = H(g), D = M ? CAP().filter(L => !L.quando || L.quando(g, M)) : [], f = M?.feitas, L = D.find(L => feitasDe(L, f) < L.missoes.length) || D[D.length - 1]; if (!L) return { nome: 'A história', estado: '', passos: [], mais: [] };
  const P = L.missoes.map(q => ({ ...daMissao(g, q.id), cap: titulo(L), rot: `${titulo(L)} · ${L.nome}` })), k = feitasDe(L, f), v = k === P.length && VEM[L.id]; return { nome: L.nome, estado: k === P.length && !L.faltam ? `${titulo(L)} completo` : `${k} de ${P.length + (L.faltam || 0)} missões`, passos: P, mais: v ? [{ titulo: 'A seguir' }, { t: v[0], d: v[1] }] : [], tapa: true };
}
// Para o menu e para a pausa: até onde se foi. Quem já ia adiantado na família vê o que é seu, e não um zero
export const assalto = (f = {}) => { const L = CAP()[0]; return [L.nome, feitasDe(L, f), L.missoes.length]; };
export const resumo = mod => { const [, k, t] = assalto(mod?.missoes?.f), d = quantos(migra(mod?.historia)); return d >= TOTAL && k >= t ? 'história completa' : d ? `família, ${d} de ${TOTAL} passos` : k >= t ? 'capítulo 1 completo' : `capítulo 1, ${k} de ${t}`; };

export const CAPS = [
  { id: 'golpe', pro: 1, t: 'O assalto ao banco', ok: g => fez(g, 'golpe'), passo: g => daMissao(g, 'golpe') },
  { id: 'fuga', pro: 1, t: 'A fuga da Comarca', ok: g => fez(g, 'fuga'), passo: g => daMissao(g, 'fuga'), txt: 'Agora é vida nova. O Sô Adão tem um quarto no quintal, ao pé da tua banda.' },
  { id: 'banda', t: 'Chegar à banda', ok: g => fez(g, 'banda'), passo: g => daMissao(g, 'banda'), txt: 'Já tens porta e chave. Agora falta o kumbu: passa cá pelo quintal.' },
  { id: 'kumbu', t: 'Primeiro dinheiro', ok: g => fez(g, 'kumbu'), passo: g => daMissao(g, 'kumbu'), txt: 'Sábado há festa no quintal. Vem: ninguém casa com um cobertor.' },
  { id: 'alguem', t: 'Alguém especial', ok: g => fez(g, 'alguem') || !!A(g), passo: g => daMissao(g, 'alguem'), txt: 'Já tens um número no telemóvel. Convida, passeia e, na altura certa, pergunta.' },
  { id: 'dois', t: 'Namorar', kz: 12000, ok: g => A(g)?.fase >= 3, passo: g => falta(amor(g)), txt: 'Chegou a tua vez na kixikila: 12 000 Kz! Dois não cabem num quarto. Procura casa.' },
  { id: 'tecto', t: 'Casa própria', kz: 3000, ok: g => (g.n.m.casas?.proprias.length || 0) > 0 || !!F(g)?.casa, passo: g => comTrabalho(g, falta(casa(g))), txt: 'Se é a sério, faz-se o pedido. Prepara a carta, o pano e as gasosas.' },
  { id: 'pedido', t: 'O alambamento', kz: 5000, ok: g => A(g)?.fase >= 4, passo: g => falta(amor(g)), txt: 'A família disse que sim! Falta o casamento. Vai ter com a Kota Domingas.' },
  { id: 'casamento', t: 'O casamento', ok: g => !!F(g)?.cas, passo: g => falta(amor(g)), txt: 'Que festa! Agora juntem as malas na mesma casa, e falem de mais um prato na mesa.' },
  { id: 'filho', t: 'Os filhos', kz: 12000, ok: g => (F(g)?.F.length || 0) > 0, passo: g => falta(amor(g)), txt: 'Já sou avó de coração! Antes do sol, espero-te à porta de casa.' },
  { id: 'aurora', t: 'Família completa', ok: g => fez(g, 'aurora'), passo: g => (!A(g) || !F(g)?.casa || A(g).fase < 5 ? falta(amor(g)) : daMissao(g, 'aurora')), txt: 'Viste o sol nascer contigo? Era isto, desde o princípio.' },
];
// Os passos contam-se de 1 a 9; o prólogo não leva número
const NUM = CAPS.map((c, i) => (c.pro ? 0 : CAPS.slice(0, i + 1).filter(q => !q.pro).length));
export const TOTAL = Math.max(...NUM), numero = i => NUM[i] || 0, rotulo = i => (NUM[i] ? `Passo ${NUM[i]}` : 'Prólogo'), quantos = ids => CAPS.filter(c => !c.pro && ids.includes(c.id)).length;
// Jogos guardados antes de haver estes capítulos: quem já ia mais à frente não volta atrás. O que ficou por jogar continua à espera, sem obrigar
const DEPOIS = { banda: ['tecto', 'dois', 'pedido', 'casamento', 'casa', 'filho', 'aurora'], alguem: ['dois', 'pedido', 'casamento', 'casa', 'filho', 'aurora'] }; DEPOIS.kumbu = DEPOIS.banda;
export function migra(ids) { const L = Array.isArray(ids) ? ids : [], S = new Set(L.filter(k => CAPS.some(c => c.id === k))); for (const k in DEPOIS) if (DEPOIS[k].some(x => L.includes(x))) S.add(k); return [...S]; }

// O caminho «Formar família» do guia: { estado, passos, mais }
export function historia(g) {
  const M = g.n.m.historia; if (!M) return { estado: '', passos: [], mais: [] }; const i = M.actual, K = CAPS.map((c, k) => k).filter(k => M.pro || !CAPS[k].pro), j = K.indexOf(i), P = K.map(k => [CAPS[k], k]).map(([c, k]) => ({ t: c.t, nome: c.t, d: '', ok: M.feito(k), rot: `Formar família · ${rotulo(k).toLowerCase()}`, cap: rotulo(k), num: NUM[k] || '·' }));
  if (i >= 0) { const p = CAPS[i].passo(g), q = P[j]; if (p) Object.assign(q, { d: p.d, ja: p.nome || p.t === q.t ? '' : p.t, o: p.o || p.t, onde: p.onde, fio: p.fio, vai: p.vai, v: p.v, quem: p.quem, hora: p.hora, kz: p.kz || CAPS[i].kz || 0 }); else q.d = 'Já está quase.'; }
  const f = M.feitos; return { estado: i < 0 ? 'História completa' : CAPS[i].pro ? 'O prólogo' : `${f} de ${TOTAL} passos`, passos: P, mais: [], tapa: true, agora: j, pro: M.pro, conta: [f, TOTAL] };
}
