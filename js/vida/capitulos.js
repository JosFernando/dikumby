// A história principal: formar família, do assalto que abre o jogo até ao nascer do sol com a casa cheia. São dez capítulos. Uns são missões
// (js/missoes/), outros são a própria vida: trabalhar, arranjar casa, namorar, casar, ter filhos. Cada capítulo diz quando está feito (ok), de onde
// vem o passo seguinte (os caminhos de js/vida/caminhos.js), o que rende e o recado da Mamã Joaquina que abre o seguinte. Só dados: quem os
// regista é js/mod/historia.js.
import { trabalho, casa, amor, daMissao, OFICIOS, feitos } from './caminhos.js';
const H = g => g.n.m.missoes, F = g => g.n.m.familia?.s, A = g => g.n.m.amores?.namoro, fez = (g, id) => !!H(g)?.feitas[id];
export const servicos = g => OFICIOS.reduce((a, o) => a + feitos(g, o), 0);
// O passo por fazer de um caminho
const falta = v => v.passos.find(p => !p.ok);
// Quem ainda não tem kumbu para a casa precisa de saber onde o ganhar
const comTrabalho = (g, p) => { if (!p || p.onde || p.vai !== 'trabalho') return p; const w = falta(trabalho(g)); return w?.onde ? { ...p, onde: w.onde, d: `${p.d} ${w.d}` } : p; };

export const CAPS = [
  { id: 'golpe', t: 'O assalto ao banco', ok: g => fez(g, 'golpe'), passo: g => daMissao(g, 'golpe') },
  { id: 'fuga', t: 'A fuga da Comarca', ok: g => fez(g, 'fuga'), passo: g => daMissao(g, 'fuga'), txt: 'Agora é vida limpa. Faz cinco serviços e chega a tua vez na kixikila.' },
  { id: 'obra', t: 'Mãos à obra', kz: 12000, ok: g => servicos(g) >= 5, passo: g => trabalho(g).passos[servicos(g) ? 1 : 0], txt: 'Chegou a tua vez na kixikila: 12 000 Kz! Arranja um tecto teu. O micheiro tem a chave.' },
  { id: 'tecto', t: 'Um tecto', kz: 3000, ok: g => (g.n.m.casas?.minhas.length || 0) > 0 || !!F(g)?.casa, passo: g => comTrabalho(g, falta(casa(g))), txt: 'Casa sem ninguém faz eco. Abre o coração: há gente boa nesta cidade.' },
  { id: 'dois', t: 'Dois corações', kz: 2000, ok: g => A(g)?.fase >= 3, passo: g => falta(amor(g)), txt: 'Se é a sério, faz-se o pedido. Prepara a carta, o pano e as gasosas.' },
  { id: 'pedido', t: 'O pedido', kz: 5000, ok: g => A(g)?.fase >= 4, passo: g => falta(amor(g)), txt: 'A família disse que sim! Falta o casamento. Vai ter com a Kota Domingas.' },
  { id: 'casamento', t: 'O casamento', ok: g => !!F(g)?.cas, passo: g => falta(amor(g)), txt: 'Que festa! Agora juntem as malas na mesma casa.' },
  { id: 'casa', t: 'A mesma casa', kz: 4000, ok: g => A(g)?.fase === 5 && !!F(g)?.casa, passo: g => falta(amor(g)), txt: 'A casa já cheira a dois. Falem de mais um prato na mesa.' },
  { id: 'filho', t: 'Mais um à mesa', kz: 8000, ok: g => (F(g)?.F.length || 0) > 0, passo: g => falta(amor(g)), txt: 'Já sou avó de coração! Antes do sol, espero-te à porta de casa.' },
  { id: 'aurora', t: 'O nascer do sol', ok: g => fez(g, 'aurora'), passo: g => (!A(g) || !F(g)?.casa || A(g).fase < 5 ? falta(amor(g)) : daMissao(g, 'aurora')), txt: 'Viste o sol nascer contigo? Era isto, desde o princípio.' },
];

// O caminho «Formar família» do guia: { estado, passos, mais }
export function historia(g) {
  const M = g.n.m.historia; if (!M) return { estado: '', passos: [], mais: [] }; const i = M.actual, P = CAPS.map((c, k) => ({ t: c.t, nome: c.t, d: '', ok: M.feito(k), rot: `Capítulo ${k + 1} · ${c.t}`, cap: k + 1 }));
  if (i >= 0) { const p = CAPS[i].passo(g), q = P[i]; if (p) Object.assign(q, { d: p.d, ja: p.nome || p.t === q.t ? '' : p.t, o: p.o || p.t, onde: p.onde, fio: p.fio, vai: p.vai, v: p.v, quem: p.quem, hora: p.hora, kz: p.kz || CAPS[i].kz || 0 }); else q.d = 'Já está quase.'; }
  const f = P.filter(p => p.ok).length; return { estado: f === P.length ? 'História completa' : `${f} de ${P.length} capítulos`, passos: P, mais: [], tapa: true, agora: i };
}
