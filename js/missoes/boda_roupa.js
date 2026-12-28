// A roupa do casamento: o mesmo corpo e a mesma cara de cada pessoa, vestidos para o dia. Uma figura nova leva uns
// segundos a coser (noutro fio), por isso encomendam-se logo que se escolhe o corte, muito antes de aparecerem de perto.
import { LOOKS, lookDe, temMalha } from '../people.js';
import { MODELOS, acerta, escreve, faz, le } from '../perfil/aspecto.js';
const BR = 'branco sal', AZ = 'azul-marinho', PR = 'preto';
const CORTES = {
  vestido: { f: { cima: 'bubu', cimaC: BR, cimaP: 'cetim', baixo: 'saiap', baixoC: BR, baixoP: 'cetim', pes: 'salto', pesC: BR } },
  fato: { f: { cima: 'blazer', cimaC: BR, cimaD: BR, baixo: 'fato', baixoC: BR, pes: 'salto', pesC: BR }, m: { cima: 'blazer', cimaC: AZ, cimaD: BR, baixo: 'fato', baixoC: AZ, pes: 'sapato', pesC: PR } },
  samakaka: { f: { cima: 'vpano', cimaC: 'vermelho', cimaP: 'samakaka', cimaD: BR, pes: 'salto', pesC: PR }, m: { cima: 'panos', cimaC: 'vermelho', cimaP: 'samakaka', cimaD: BR, baixo: 'fato', baixoC: PR, pes: 'sapato', pesC: PR } },
};
const FEM = a => a.corpo === 1;
// Um aspecto com outra roupa: fica o corpo, a cara, o cabelo e os brincos; saem o chapéu, a mochila e os óculos escuros
function veste(a0, corte) {
  const sx = FEM(a0) ? 'f' : 'm', o = CORTES[corte]?.[sx] || CORTES.fato[sx], b = le(faz({ corpo: sx, ...o })), a = { ...a0 }; for (const k in b) if (/^(cima|baixo|pes)/.test(k)) a[k] = b[k]; a.mochila = 0; a.chapeu = 0; a.oculos = 0; return acerta(a);
}
const base = (look, v = 0) => { const L = LOOKS[look]; return L?.a ? acerta({ ...L.a, ...(L.v?.[v % L.v.length] || {}) }) : null; };
// Quem joga: devolve { look, av }. av vai para a rede, para os outros verem a mesma roupa
export function deQuemJoga(n, corte) { const t = n.m.perfil?.av, a0 = t ? le(t) : { ...le(MODELOS[0][2]), cabelo: le(faz({ corpo: 'f', cabelo: 'afro' })).cabelo }; /* quem não escolheu figura joga com a Kiala da capa, de cabelo afro */ const av = escreve(veste(a0, corte)); return { look: lookDe(av), av }; }
export const cortesDe = n => { const t = n.m.perfil?.av; return FEM(le(t || MODELOS[0][2])) ? ['vestido', 'fato', 'samakaka'] : ['fato', 'samakaka']; };
// A pessoa com quem se casa: de vestido comprido ou de fato, e de samakaka se quem joga for de samakaka
export function dePar(p, corte, chapeu) { const a0 = base(p.look, p.v); if (!a0) return { look: p.look, v: p.v || 0 }; const k = corte === 'samakaka' ? corte : FEM(a0) ? 'vestido' : 'fato', a = veste(a0, k); if (chapeu) a.chapeu = a0.chapeu; const look = 'boda' + escreve(a); LOOKS[look] ||= { a, t: [[null, null]], perto: 1 }; return { look, v: 0 }; }
export const encomenda = L => { for (const l of L) if (l && LOOKS[l]) temMalha(l, 12); };
// A Kota Domingas, da conservatória: blazer cinza, óculos de ver ao perto e carimbo na mala
export const DOMINGAS = 'domingas'; { const a = le(faz({ corpo: 'f', altura: 3, largura: 6, pele: 3, rosto: 5, cabelo: 'coque', cabeloC: 'grisalho', cima: 'blazer', cimaC: 'cinza', cimaD: BR, baixo: 'midi', baixoC: 'cinza', pes: 'sapato', pesC: PR, colar: 1, brincos: 1, oculos: 1, oculosC: PR })); LOOKS[DOMINGAS] ||= { a, t: [[null, null]], perto: 1 }; }
