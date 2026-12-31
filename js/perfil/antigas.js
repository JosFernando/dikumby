// As vinte figuras digitalizadas tinham malha, folhas e um programa gráfico só delas, e os bonés e os lenços flutuavam-lhes na cabeça.
// Agora, em todo o lado, cada uma é gente do guarda-roupa: a mesma idade, o mesmo ofício e as cores que lhe pediam.
import { le, faz, CORES, CIMA, CABELO } from './aspecto.js';

const H = o => ({ corpo: 'm', ...o }), M = o => ({ corpo: 'f', ...o });
const NOVAS = {
  policia: H({ altura: 6, largura: 5, forca: 6, pele: 3, rosto: 1, cabelo: 'rapado', barba: 5, chapeu: 'bone', chapeuC: 'azul-marinho', cima: 'farda', cimaC: 'azul-marinho', cimaD: 'branco sal', baixo: 'cargo', baixoC: 'azul-marinho', pes: 'militar', pesC: 'preto', pulso: 1 }),
  beto: H({ altura: 5, largura: 6, forca: 6, pele: 3, rosto: 5, cabelo: 'rapado', cabeloC: 'grisalho', barba: 4, cima: 'macaco', cimaC: 'petróleo', cimaD: 'areia', baixoC: 'petróleo', pes: 'obra', pesC: 'areia', pesD: 'castanho' }),
  cobrador: H({ altura: 6, largura: 3, pele: 4, rosto: 3, cabelo: 'degrade', chapeu: 'bonet', cima: 'tee', baixo: 'ganga1', baixoC: 'ganga', pes: 'skate', pesC: 'preto', pesD: 'branco sal' }),
  kupapata: H({ altura: 5, largura: 4, pele: 3, rosto: 0, cabelo: 'rapado', barba: 1, chapeu: 'obras', cima: 'curta', baixo: 'ganga1', baixoC: 'ganga', pes: 'obra', pesC: 'preto' }),
  p0: H({ altura: 6, largura: 4, pele: 3, rosto: 0, cabelo: 'curta', barba: 5, cima: 'ganga', cimaC: 'verde', cimaD: 'branco sal', baixo: 'fato', baixoC: 'areia', pes: 'skate', pesC: 'branco sal', pesD: 'cinza' }),
  p1: M({ altura: 5, largura: 5, pele: 3, rosto: 4, cabelo: 'afro', cima: 'curta', cimaC: 'rosa-velho', baixo: 'saiap', baixoC: 'telha', pes: 'sapato', pesC: 'café', brincos: 2 }),
  p2: H({ altura: 7, largura: 4, forca: 5, pele: 2, rosto: 3, cabelo: 'degrade', cima: 'tee', cimaC: 'azul-céu', baixo: 'ganga1', baixoC: 'ganga', pes: 'lona', pesC: 'preto', pesD: 'branco sal' }),
  p3: M({ altura: 5, largura: 3, pele: 3, rosto: 1, cabelo: 'poupa', cima: 'tee', cimaC: 'branco sal', baixo: 'ganga1', baixoC: 'ganga escura', pes: 'sapato', pesC: 'castanho', brincos: 1 }),
  p4: H({ altura: 6, largura: 3, pele: 2, rosto: 2, cabelo: 'curta', chapeu: 'gorro', cima: 'tee', cimaC: 'branco sal', cimaP: 'riscas deitadas', cimaD: 'cinza', baixo: 'calcao', baixoC: 'areia', pes: 'skate', pesC: 'cinza', pesD: 'branco sal' }),
  p5: M({ altura: 5, largura: 3, pele: 4, rosto: 3, cabelo: 'twists', cima: 'curta', cimaC: 'cinza', cimaP: 'pintas', cimaD: 'café', baixo: 'saia', baixoC: 'preto', pes: 'salto', pesC: 'café' }),
  p6: H({ altura: 6, largura: 5, pele: 3, rosto: 5, cabelo: 'degrade', barba: 1, cima: 'camisa', cimaC: 'branco sal', baixo: 'fato', baixoC: 'preto', pes: 'sapato', pesC: 'preto', pulso: 1 }),
  p7: M({ altura: 6, largura: 4, pele: 4, rosto: 0, cabelo: 'afrao', cima: 'blazer', cimaC: 'preto', cimaD: 'azul-marinho', baixo: 'fato', baixoC: 'preto', pes: 'salto', pesC: 'castanho', brincos: 1, batom: 1 }),
  p8: H({ altura: 5, largura: 5, pele: 1, rosto: 0, cabelo: 'rapado', barba: 6, chapeu: 'gorro', cima: 'curta', cimaC: 'petróleo', baixo: 'ganga1', baixoC: 'ganga', pes: 'sapato', pesC: 'preto' }),
  p9: M({ altura: 6, largura: 3, pele: 2, rosto: 5, cabelo: 'curta', cima: 'tee', cimaC: 'capim', baixo: 'ganga2', baixoC: 'ganga clara', pes: 'sapato', pesC: 'preto', colar: 1 }),
  p10: H({ altura: 7, largura: 3, forca: 7, pele: 2, rosto: 1, cabelo: 'nago', cima: 'regata', cimaC: 'vermelho', baixo: 'desporto', baixoC: 'preto', pes: 'corrida', pesC: 'branco sal', pesD: 'cinza' }),
  p11: M({ altura: 5, largura: 5, pele: 3, rosto: 2, cabelo: 'coque', cima: 'malha', cimaC: 'petróleo', cimaD: 'branco sal', baixo: 'midi', baixoC: 'azul-marinho', pes: 'salto', pesC: 'castanho', colar: 1 }),
  p12: H({ altura: 6, largura: 4, pele: 5, rosto: 4, cabelo: 'caixa', chapeu: 'bone', chapeuC: 'preto', cima: 'capuz', cimaC: 'petróleo', cimaD: 'mar', baixo: 'ganga1', baixoC: 'ganga escura', pes: 'skate', pesC: 'branco sal', pesD: 'petróleo' }),
  p13: M({ altura: 5, largura: 4, pele: 4, rosto: 3, cabelo: 'afro', cima: 'vpano', cimaC: 'azul', pes: 'botim', pesC: 'castanho', brincos: 3 }),
  zunga1: M({ altura: 4, largura: 5, pele: 3, rosto: 0, cabelo: 'lenco1', cima: 'tee', cimaC: 'vermelho', baixo: 'saiap', pes: 'chinelos', pesC: 'preto', pesD: 'vermelho' }),
  zunga2: M({ altura: 5, largura: 3, pele: 4, rosto: 1, cabelo: 'lenco2', cima: 'tee', cimaC: 'mar', baixo: 'saiap', pes: 'chinelos', pesC: 'café', pesD: 'mar', brincos: 1 }),
  zunga3: M({ altura: 5, largura: 4, pele: 3, rosto: 3, cabelo: 'lenco1', cima: 'regata', cimaC: 'rosa-velho', baixo: 'saiap', pes: 'chinelos', pesC: 'azul', pesD: 'branco sal', pulso: 2 }),
  mama1: M({ altura: 3, largura: 7, pele: 3, rosto: 5, cabelo: 'lenco1', cima: 'curta', cimaC: 'petróleo', baixo: 'saiap', pes: 'chinelos', pesC: 'café', pesD: 'linho', colar: 2 }),
  mama2: M({ altura: 4, largura: 6, pele: 4, rosto: 2, cabelo: 'lenco2', cima: 'tee', cimaC: 'roxo', baixo: 'saiap', pes: 'chinelos', pesC: 'castanho', pesD: 'roxo' }),
}, FARDADOS = { policia: 1, beto: 1 }, PELE = [0, 2, -1, 1, 3, -2];

// A cor da paleta mais parecida com esta
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), T = CORES.map(c => rgb(c[0])), sabe = new Map();
export const corPerto = h => { let b = sabe.get(h); if (b !== undefined) return b; const c = rgb(h); let d = 1e9; T.forEach((q, i) => { const e = 2 * (q[0] - c[0]) ** 2 + 4 * (q[1] - c[1]) ** 2 + 3 * (q[2] - c[2]) ** 2; if (e < d) { d = e; b = i; } }); sabe.set(h, b); return b; };
// A mesma pessoa com uma cor em cima e outra em baixo (null fica como está)
export const veste = (a, cima, baixo) => ({ ...a, ...(cima && { cimaC: corPerto(cima), cimaP: 0 }), ...(baixo && { baixoC: corPerto(baixo), baixoP: 0 }) });
// Uma aparência nova vestida de outra maneira, com os tons de pele que já tinha
export const traja = (o, base, cima, baixo) => ({ a: veste(o.a, cima, baixo), v: o.v?.map(q => q.pele === undefined ? {} : { pele: q.pele }), t: (o.v || [0]).map(() => [null, null]), perto: 1, base: o.base || base, ...(o.bag && { bag: o.bag }) });
// Troca-as todas na lista das aparências; daí para a frente são pessoas como as outras
export function trocaAntigas(LOOKS) {
  for (const id in LOOKS) {
    const o = LOOKS[id], q = o.base || id; if (o.a || !(NOVAS[q] || q === 'kiala')) continue; const a = NOVAS[q] ? le(faz(NOVAS[q])) : { ...LOOKS.base.a }, n = Math.max(o.t.length, o.panos?.length || 1), v = [], lenco = !!CABELO[a.cabelo].lenco; if (o.cap) a.chapeuC = corPerto(o.cap);
    for (let k = 0; k < n; k++) { const r = FARDADOS[q] ? { ...a } : veste(a, ...o.t[k % o.t.length]); if (o.panos) { const p = 8 + o.panos[k % o.panos.length]; if (CIMA[a.cima].inteiro) r.cimaP = p; else r.baixoP = p; if (lenco) r.lencoP = p; } if (!FARDADOS[q] && q !== 'kiala') r.pele = Math.max(0, Math.min(9, a.pele + PELE[k % 6])); const d = {}; for (const c in r) if (r[c] !== a[c]) d[c] = r[c]; v.push(d); }
    LOOKS[id] = { a, v, t: v.map(() => [null, null]), perto: 1, base: q, ...(o.bag && { bag: o.bag }), ...(o.baby && { baby: true }) };
  }
}
