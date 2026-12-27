// O guarda-roupa: que peças são de todos, quais se compram, por quanto e em que género de loja. Uma peça comprada
// é tua em todas as cores e padrões. As peças de cada identificador («cima.blazer») vêm do catálogo em aspecto.js.
import { CIMA, BAIXO, PES, CHAPEU, MOCHILA, CORES, PADROES, OCULOS, BRINCOS, COLAR, PULSO, peca, acerta } from './aspecto.js';

const LISTA = { cima: CIMA, baixo: BAIXO, pes: PES, chapeu: CHAPEU, mochila: MOCHILA, oculos: OCULOS, brincos: BRINCOS, colar: COLAR, pulso: PULSO };
export const PARTES = Object.keys(LISTA);
const cI = n => Math.max(0, CORES.findIndex(c => c[1] === n)), pI = n => Math.max(0, PADROES.indexOf(n));
// O que toda a gente tem em casa
const LIVRES = new Set(['cima.tee', 'cima.regata', 'cima.clube', 'cima.camisa', 'cima.curta', 'cima.polo', 'cima.nu', 'cima.topo', 'baixo.ganga1', 'baixo.ganga2', 'baixo.calcao', 'baixo.desporto', 'baixo.cueca', 'baixo.saia', 'pes.descalco', 'pes.chinelos', 'pes.lona', 'pes.sandalia', 'chapeu.', 'mochila.', 'oculos.0', 'brincos.0', 'brincos.1', 'colar.0', 'pulso.0', 'pulso.2']);
// [peça, preço em Kz, loja, cor, segunda cor ou padrão]
const VENDE = [
  ['cima.panos', 4500, 'mercado', 'mostarda', 'pano sol'], ['cima.bubu', 9500, 'mercado', 'petróleo', 'pano maré'], ['cima.vpano', 9000, 'mercado', 'telha', 'pano roda'], ['cima.vestido', 6500, 'boutique', 'vinho'], ['cima.malha', 7000, 'boutique', 'areia', 'branco sal'], ['cima.blazer', 16000, 'boutique', 'azul-marinho', 'branco sal'],
  ['cima.ganga', 8000, 'mercado', 'ganga'], ['cima.blusao', 11000, 'desporto', 'verde-garrafa', 'linho'], ['cima.capuz', 6000, 'desporto', 'grafite'], ['cima.banho', 3500, 'praia', 'mar', 'branco sal'], ['cima.macaco', 7500, 'trabalho', 'azul', 'laranja'], ['cima.farda', 5000, 'trabalho', 'azul-céu'], ['cima.bata', 5500, 'trabalho', 'branco sal'], ['cima.colete', 2500, 'trabalho', 'laranja', 'amarelo-banana'],
  ['baixo.fato', 9500, 'boutique', 'grafite'], ['baixo.cargo', 5500, 'mercado', 'azeitona'], ['baixo.largas', 5000, 'boutique', 'linho'], ['baixo.treinob', 4500, 'desporto', 'preto', 'branco sal'], ['baixo.midi', 6000, 'boutique', 'mostarda'], ['baixo.saiap', 4500, 'mercado', 'telha', 'pano dunas'], ['baixo.macacob', 5000, 'trabalho', 'caqui'],
  ['pes.corrida', 8500, 'desporto', 'branco sal', 'vermelho'], ['pes.skate', 7000, 'desporto', 'preto', 'branco sal'], ['pes.altas', 9500, 'desporto', 'vermelho', 'branco sal'], ['pes.sapato', 10000, 'boutique', 'castanho'], ['pes.salto', 11000, 'boutique', 'preto'], ['pes.botim', 12000, 'boutique', 'caramelo'], ['pes.bota', 14000, 'boutique', 'café'], ['pes.obra', 8000, 'trabalho', 'caramelo', 'café'], ['pes.militar', 9000, 'trabalho', 'preto'],
  ['chapeu.bone', 1500, 'mercado', 'vermelho'], ['chapeu.bonet', 1500, 'mercado', 'azul-marinho'], ['chapeu.palha', 1200, 'praia', 'areia'], ['chapeu.boina', 2500, 'boutique', 'café'], ['chapeu.gorro', 1800, 'desporto', 'telha'], ['chapeu.balde', 2200, 'praia', 'linho'], ['chapeu.obras', 3000, 'trabalho', 'amarelo-banana'],
  ['mochila.mochila', 5500, 'desporto', 'azul'], ['mochila.tiracolo', 6500, 'boutique', 'caramelo'],
  ['oculos.1', 3500, 'boutique', 'preto'], ['oculos.2', 3500, 'mercado', 'castanho'], ['oculos.3', 2500, 'praia', 'preto'], ['oculos.4', 6000, 'boutique', 'mostarda'], ['brincos.2', 1200, 'mercado', 'mostarda'], ['brincos.3', 1800, 'mercado', 'mostarda'], ['brincos.4', 3000, 'boutique', 'mostarda'],
  ['colar.1', 2500, 'boutique', 'mostarda'], ['colar.2', 1200, 'mercado', 'vermelho'], ['colar.3', 4800, 'boutique', 'mostarda'], ['colar.4', 2200, 'mercado', 'laranja'], ['pulso.1', 7000, 'boutique', 'grafite'],
];
// Conjuntos: várias peças de uma vez, com desconto. f/m = o que cada corpo leva
const JUNTOS = [
  ['conj.domingo', 'Fato de domingo', 'boutique', { cima: 'blazer', cimaC: 'azul-marinho', cimaD: 'branco sal', baixo: 'fato', baixoC: 'azul-marinho', pesC: 'preto' }, { pes: 'salto' }, { pes: 'sapato' }], ['conj.pano', 'Pano novo', 'mercado', { cimaP: 'pano roda', cimaC: 'telha', colar: 4 }, { cima: 'vpano', brincos: 3, pes: 'sandalia', pesC: 'café' }, { cima: 'panos', baixo: 'largas', baixoC: 'linho', pes: 'chinelos', pesC: 'café' }],
  ['conj.praia', 'Dia de Ilha', 'praia', { chapeu: 'balde', chapeuC: 'linho', oculos: 3, oculosC: 'preto', pes: 'chinelos', pesC: 'mar' }, { cima: 'banho', cimaC: 'mar', cimaD: 'branco sal' }, { cima: 'nu', baixo: 'desporto', baixoC: 'mar', baixoP: 'pano maré' }], ['conj.obra', 'Turno da obra', 'trabalho', { cima: 'colete', cimaC: 'laranja', cimaD: 'amarelo-banana', baixo: 'cargo', baixoC: 'caqui', pes: 'obra', pesC: 'caramelo', pesD: 'café', chapeu: 'obras', chapeuC: 'amarelo-banana' }, {}, {}],
  ['conj.treino', 'Treino na Marginal', 'desporto', { cima: 'capuz', cimaC: 'vermelho', baixo: 'treinob', baixoC: 'preto', baixoD: 'branco sal', pes: 'corrida', pesC: 'branco sal', pesD: 'vermelho' }, {}, {}], ['conj.noite', 'Noite na Ilha', 'boutique', { cima: 'blusao', cimaC: 'preto', cimaD: 'mostarda', baixo: 'ganga2', baixoC: 'preto', colar: 1 }, { pes: 'botim', pesC: 'preto', brincos: 3 }, { pes: 'altas', pesC: 'preto', pesD: 'mostarda' }],
];
export const LOJAS = { mercado: 'Mercado e roupa de fardo', boutique: 'Boutique', desporto: 'Desporto', praia: 'Praia', trabalho: 'Roupa de trabalho' };
const indice = (p, id) => (typeof LISTA[p][0] === 'string' ? +id : LISTA[p].findIndex(x => x.id === id)), NOMES = { oculos: ['', 'Óculos redondos', 'Óculos quadrados', 'Óculos escuros', 'Óculos de aro fino'], brincos: ['', 'Brincos de bolinha', 'Argolas pequenas', 'Argolas grandes', 'Brincos de pingente'], colar: ['', 'Fio dourado', 'Colar de missangas', 'Fio com medalha', 'Colar largo de missangas'] }, nome = (p, i) => { const x = LISTA[p][i]; return NOMES[p]?.[i] || (typeof x === 'string' ? x : x.nome); };
export const idDe = (parte, i) => { const x = LISTA[parte]?.[i]; return x === undefined ? '' : parte + '.' + (typeof x === 'string' ? i : x.id); };
const campos = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v !== 'string' ? v : LISTA[k] ? indice(k, v) : /P$/.test(k) ? pI(v) : cI(v)]));
// Existe para este corpo?
const serve = (p, i, corpo) => { const x = LISTA[p][i]; return typeof x === 'string' || p === 'chapeu' || p === 'mochila' || x[corpo ? 'f' : 'm'] !== undefined; };
export const PECAS = VENDE.map(([id, preco, loja, c, d]) => { const [p, k] = id.split('.'), i = indice(p, k), C = { cima: 'cimaC', baixo: 'baixoC', pes: 'pesC', chapeu: 'chapeuC', mochila: 'mochilaC', oculos: 'oculosC' }[p], a = { [p]: i, ...(p === 'cima' || p === 'baixo' ? { [p + 'P']: 0 } : {}) }; if (C) a[C] = cI(c); if (d) { if (d.startsWith('pano')) a[p + 'P'] = pI(d); else a[p === 'cima' ? 'cimaD' : p + 'D'] = cI(d); } if (k === 'macaco') a.baixoC = a.cimaC; return { id, nome: nome(p, i), parte: p, i, preco, loja, cor: CORES[cI(c)][0], aspecto: a }; });
export const pecasDe = a => PARTES.filter(p => a[p] !== undefined).map(p => idDe(p, a[p]));
const POR = new Map(PECAS.map(p => [p.id, p])), conta = a => Math.round(pecasDe(a).reduce((t, id) => t + (POR.get(id)?.preco || 0), 0) * 0.82 / 500) * 500;
// O mesmo conjunto tem peças e preço diferentes para cada corpo
export const CONJUNTOS = [1, 0].map(corpo => JUNTOS.map(([id, nome, loja, o, f, m]) => { const aspecto = campos({ cimaP: 0, baixoP: 0, ...o, ...(corpo ? f : m) }); return { id, nome, parte: 'conjunto', preco: conta(aspecto), loja, cor: CORES[aspecto.cimaC ?? 0][0], aspecto }; }));
export const daRoupa = (id, corpo = 1) => POR.get(id) || CONJUNTOS[corpo ? 0 : 1].find(c => c.id === id) || null;
export const loja = (corpo, qual) => [...PECAS.filter(p => serve(p.parte, p.i, corpo)), ...CONJUNTOS[corpo ? 0 : 1]].filter(p => !qual || p.loja === qual);
// É de todos, ou está no conjunto de peças que se tem? Relógio com pulseiras = as duas; o que um corpo não tem conta pela peça que a substitui
export function temPeca(minhas, id) {
  if (LIVRES.has(id) || minhas.has(id)) return true; if (id === 'pulso.3') return minhas.has('pulso.1'); if (id === 'chapeu.bonet' || id === 'chapeu.bone') return minhas.has('chapeu.bone') || minhas.has('chapeu.bonet'); if (id === 'baixo.macacob') return minhas.has('cima.macaco');
  const [p, k] = id.split('.'); if (typeof LISTA[p]?.[0] !== 'object') return false; for (const m of minhas) { if (!m.startsWith(p + '.')) continue; let x = peca(LISTA[p], m.slice(p.length + 1)); for (let n = 0; x?.alt && n < 3; n++) { if (x.alt === k) return true; x = peca(LISTA[p], x.alt); } } return false;
}
// Veste a peça sobre um aspecto
export function poePeca(a, p) { const d = p.aspecto, r = { ...a, ...d }; if (d.cima === undefined && d.baixo !== undefined && (CIMA[a.cima].inteiro || CIMA[a.cima].com)) { r.cima = 0; r.cimaP = 0; } return acerta(r); }
