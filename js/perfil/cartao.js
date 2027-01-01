// O cartão do perfil (painel com três separadores), a versão curta do telemóvel e o retrato na sala dos amigos
import { chapa } from '../mapa2d.js';
import { el } from '../nucleo.js';
import { fmtKz } from '../util.js';
import { FEITOS, metaDe, nomeDoFeito, titulos } from './feitos.js';
import { loja, temPeca, pecasDe, LOJAS } from './roupas.js';
import { acerta, le } from './aspecto.js';
import { icone } from './estudio.js';
import { TOTAL, assalto } from '../vida/capitulos.js';

const $ = s => document.querySelector(s), km = v => (v < 1000 ? `${Math.round(v)} m` : `${(v / 1000).toFixed(1).replace('.', ',')} km`), botao = (cls, t, f, ic) => { const b = el('button', cls); b.type = 'button'; if (ic) b.append(icone(ic)); b.append(el('span', '', t)); b.onclick = f; return b; };
const tela = n => { const c = el('canvas'); c.width = c.height = n; return c; };
// Cartão em papel, com o retrato, os dados e a frase na faixa do vidro
function papel(P, h) {
  const g = P.g, c = el('div', 'pf-cartao'), f = el('div', 'pf-foto'), i = tela(8), d = el('dl'), li = (a, b) => { const q = el('div'); q.append(el('dt', '', a), el('dd', '', b)); d.append(q); return q; }; f.append(i); P.foto(i, null, null, 288); if (P.frase) f.append(el('p', 'pf-faixa', P.frase));
  li('Nome', P.nome); if (P.alcunha) li('Alcunha', P.alcunha); li('De onde', P.bairro || 'Luanda'); const t = li('Título', P.tituloNome); li('Hoje', `${P.semana}, dia ${P.dia + 1}`); li('Kumbu', fmtKz(g.player.money)); if (g.n.m.nivel) li('Nível', String(g.n.m.nivel.n)); const L = titulos(P.feitos, P.ele); if (L.length > 1 && h) { const b = botao('pf-mudar', 'Mudar', () => g.n.menu({ titulo: 'Título', sub: 'O que se diz de ti na rua.', itens: L.map(([k, n]) => ({ nome: n, activo: P.titulo === k, faz: () => { P.titulo = k; g.save(); } })) })); b.setAttribute('aria-label', 'Mudar de título'); t.lastChild.append(b); }
  c.append(f, d); return c;
}
function numeros(P) {
  const g = P.g, S = g.stats, c = P.c, M = g.missions, soma = o => Object.values(o || {}).reduce((a, b) => a + b, 0), G = el('dl', 'pf-num'); for (const [a, b] of [['A pé', km(c.pe)], ['Ao volante', km(c.roda)], ['No mar', km(c.barco)], ['A nado', km(c.nado)], (a => [a[0], `${a[1]} de ${a[2]}`])(assalto(g.n.m.missoes?.feitas)), ['Família', `${g.n.m.historia?.feitos || 0} de ${TOTAL}`], ['Respeito', `${g.n.m.fama?.respeito ?? 0} de 100`], ['Suspeita', `${g.n.m.fama?.suspeita ?? 0} de 100`], ['Contactos', g.n.m.fama?.contactos.length || 0], ['Biscates', soma(S.bisc)], ['Búzios', `${M.found.size} de ${M.shells.length}`], ['Passageiros', S.taxi || 0], ['Fugas à polícia', S.escapes || 0], ['Bairros vistos', c.bairros.length], ['Trambolhões', c.queda], ['Kumbu gasto', fmtKz(S.gasto || 0)]]) { const d = el('div'); d.append(el('dd', '', String(b)), el('dt', '', a)); G.append(d); } return G;
}
function conjuntos(P, h) {
  const G = el('div', 'pf-conj'); P.conj.forEach((av, i) => { const cx = el('div'), b = el('button', 'am'), a = av && le(av); b.type = 'button'; if (a) { const c = tela(8), v = acerta({ ...P.aspecto(), ...a, corpo: P.aspecto().corpo }); b.append(c, el('span', '', `Conjunto ${i + 1}`)); P.fotos.pede(v, 'corpo', c, { lado: 208 }); b.setAttribute('aria-pressed', av === P.av); b.onclick = () => { P.vesteConj(i); P.g.audio.ui?.(1); h.refaz(); }; } else { b.classList.add('vazio'); b.append(icone('mais'), el('span', '', 'Guardar o que visto')); b.onclick = () => { P.guardaConj(i); P.g.audio.ui?.(1); h.refaz(); }; }
    cx.append(b); if (a) { const t = botao('pf-mini', 'Trocar pelo de agora', () => { P.guardaConj(i); P.g.audio.ui?.(0); h.refaz(); }); cx.append(t); } G.append(cx); }); P.revela(); return G;
}
function pecas(P, c, h) {
  const a = P.aspecto(), L = loja(a.corpo).filter(p => p.parte !== 'conjunto'), minhas = L.filter(p => temPeca(P.minhas, p.id)), veste = new Set(pecasDe(a)); c.append(el('p', '', `Tens ${minhas.length} de ${L.length} peças. Cada uma é tua em todas as cores.`));
  const G = el('div', 'amostras pf-pecas'), V = el('div', 'amostras pf-pecas'), faz = (p, tem) => { const b = el('button', 'am' + (tem ? '' : ' fechada')), k = tela(8); b.type = 'button'; b.append(k, el('span', '', p.nome)); P.foto(k, p.id, null, 144); if (tem) { b.setAttribute('aria-pressed', veste.has(p.id)); b.onclick = () => { P.veste(p.id); P.g.audio.ui?.(1); h.refaz(); }; } else { b.append(icone('cadeado')); b.disabled = true; b.title = `${LOJAS[p.loja]} · ${fmtKz(p.preco)}`; b.append(el('em', '', fmtKz(p.preco))); } (tem ? G : V).append(b); };
  for (const p of minhas) faz(p, true); if (minhas.length) c.append(el('h3', '', 'Compradas e ganhas'), G); else c.append(el('p', '', 'Ainda não compraste nada. Vai às lojas de roupa ou ao fardo da zungueira.')); if (minhas.length < L.length) { for (const p of L) if (!temPeca(P.minhas, p.id)) faz(p, false); c.append(el('h3', '', 'Por arranjar'), V); }
}
function conquistas(P, c) {
  const g = P.g, n = Object.keys(P.feitos).length; c.append(el('p', '', `${n} de ${FEITOS.length} conquistas.`)); const G = el('ul', 'pf-feitos'), linha = f => { const tem = !!P.feitos[f[0]], l = el('li', tem ? 'tem' : ''), m = metaDe(f, g); let v = 0; try { v = Math.min(m, f[3](P.c, g)); } catch { /* contagem que ainda não existe */ } const d = el('div'); d.append(el('strong', '', nomeDoFeito(f, P.ele)), el('small', '', f[2])); l.append(icone(tem ? 'medalha' : 'cadeado'), d); if (!tem && m > 1) { const b = el('i'), q = el('b'); q.style.width = Math.max(0, v / m) * 100 + '%'; b.append(q); d.append(b); } l.append(el('em', '', tem ? 'Feita' : f[5] ? '+' + fmtKz(f[5]) : '')); G.append(l); };
  for (const f of FEITOS) if (P.feitos[f[0]]) linha(f); for (const f of FEITOS) if (!P.feitos[f[0]]) linha(f); c.append(G);
}
export function cartao(P, aba = 'cartao') {
  const g = P.g; if (P.h) return P.h; let A = ['cartao', 'pecas', 'conquistas'].includes(aba) ? aba : 'cartao';
  const h = g.n.painel({ titulo: 'Perfil', classe: 'largo pf', voltar: 'Voltar ao jogo', fim: () => { P.h = null; P.revela(); }, constroi: (c, h) => {
    P.fotos.esquece(); const r = el('div', 'pf-abas'); r.setAttribute('role', 'tablist'); for (const [k, t] of [['cartao', 'Cartão'], ['pecas', 'Guarda-roupa'], ['conquistas', 'Conquistas']]) { const b = el('button', '', t); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === A); b.onclick = () => { if (A === k) return; A = k; c.scrollTop = 0; h.refaz(); }; r.append(b); } c.append(r);
    if (A === 'cartao') { const t = el('div', 'pf-topo'), n = el('div', 'pf-acoes'); n.append(botao('go', 'Espelho', () => P.espelho(), 'corpo'), botao('', 'Só a roupa', () => P.espelho(true, 'cima'), 'cima'), botao('', 'Nome e bairro', () => P.espelho(false, 'quem'), 'quem')); t.append(papel(P, h), n); c.append(t); const N = g.n.m.nivel?.quadro(); if (N) c.append(N); c.append(el('h3', '', 'Conjuntos'), conjuntos(P, h), el('h3', '', 'O que já fizeste'), numeros(P)); } else if (A === 'pecas') pecas(P, c, h); else conquistas(P, c);
  } }); P.h = h; return h;
}
// Aplicação do telemóvel: retrato, título, conjuntos e atalhos
export function noTelemovel(P, c, h) {
  const g = P.g; c.classList.add('pf-tel'); c.append(papel(P, null)); const N = g.n.m.nivel?.quadro(); if (N) c.append(N); const n = Object.keys(P.feitos).length, L = P.conj.map((av, i) => [av, i]).filter(x => x[0]); c.append(el('p', '', `${n} de ${FEITOS.length} conquistas`)); if (L.length) { const G = el('div', 'fichas'); for (const [, i] of L) { const b = el('button', 'ficha', `Vestir conjunto ${i + 1}`); b.type = 'button'; b.onclick = () => { P.vesteConj(i); g.audio.ui?.(1); h?.refaz?.(); }; G.append(b); } c.append(G); }
  c.append(botao('go', 'Abrir o perfil', () => P.abre(), 'quem'), botao('', 'Mudar de roupa', () => P.espelho(true, 'cima'), 'cima'));
}
// Sala dos amigos: o avatar em vez das figuras fixas
export function naSala(P) { const q = $('#s-banda'); if (q) { const B = P.bandaRede, [i, t] = q.children; q.onclick = () => P.mudaBanda(); t.children[0].textContent = B ? 'Começas em' : 'O jogo começa lá'; t.children[1].textContent = B || 'De que banda és?'; const x = i.getContext('2d'); x.clearRect(0, 0, 52, 52); chapa(x, 26, 26, { s: 2.1, simb: 'casa', cor: '#d9531e' }); } const b = $('#s-avatar'); if (!b) return; b.onclick = () => P.mudaSala(); const c = b.querySelector('canvas'); P.fotos.pede(le(P.sala.av), 'retrato', c, { lado: 144 }); P.revela(); }
