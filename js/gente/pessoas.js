// Quem é quem: nome, feitio, ofício e memória de cada pessoa. Quem já te conhece volta a aparecer na mesma zona
// e lembra-se: do empurrão, do kumbu, da piada, da fotografia.
import { zona } from '../bairros.js';
import { tipoZona } from './quem.js';
import { clamp } from '../util.js';
const pick = a => a[(Math.random() * a.length) | 0];
export const NF = 'Nzinga Kiesse Bia Fefa Weza Ivone Teresa Domingas Esperança Marisa Luzia Jacira Edna Djamila Eunice Catarina Joana Mingota Santa Rosa Julieta Belita Suzana Cesaltina Madalena Tchissola Vanda Marlene Ludmila Paulina Violante Delfina Graça Nsimba Nzuzi Helena Palmira Conceição'.split(' ');
export const NM = 'Nelo Zeca Kiluanji Nando Mário Domingos Adão Paulino Euclides Toy Dadinho Mingo Tomás Venâncio Evaristo Filipe Wilson Edson Gerson Osvaldo Hélder Armindo Simão Quim Tino Chico Baltazar Fernando António Kito Lito Miro Janguito Makiesse Pedro Ezequiel Abel Nsimba'.split(' ');
//                      simpatia coragem humor vaidade paciência
export const FEITIO = { alegre: [0.6, 0.5, 0.95, 0.5, 0.7], desconfiado: [-0.3, 0.5, 0.35, 0.3, 0.4], vaidoso: [0.1, 0.5, 0.5, 1, 0.4], zongola: [0.4, 0.3, 0.7, 0.4, 0.8], apressado: [-0.1, 0.4, 0.4, 0.4, 0.1], timido: [0.2, 0.1, 0.5, 0.2, 0.6], resmungao: [-0.5, 0.85, 0.2, 0.3, 0.2], sabio: [0.5, 0.6, 0.6, 0.2, 1] };
const POR_IDADE = { jovem: ['alegre', 'alegre', 'vaidoso', 'apressado', 'timido', 'resmungao', 'zongola'], adulto: ['alegre', 'desconfiado', 'apressado', 'zongola', 'resmungao', 'sabio', 'vaidoso', 'timido'], kota: ['sabio', 'sabio', 'resmungao', 'zongola', 'alegre'] };
// Como se fala de quem ainda não disse o nome
export const OFICIOS = {
  venda: { f: 'a zungueira', m: 'o vendedor' }, kinguila: { f: 'a kínguila', m: 'o cambista' }, engraxador: { f: 'a engraxadora', m: 'o engraxador' }, lavador: { f: 'a lavadora', m: 'o lavador de carros' }, roboteiro: { f: 'a roboteira', m: 'o roboteiro' }, saldo: { f: 'a moça do saldo', m: 'o moço do saldo' }, trancista: { f: 'a trancista', m: 'o trancista' }, damas: { f: 'a jogadora', m: 'o jogador' },
  pescador: { f: 'a pescadora', m: 'o pescador' }, seguranca: { f: 'a segurança', m: 'o segurança' }, estudante: { f: 'a estudante', m: 'o estudante' }, varredora: { f: 'a varredora', m: 'o varredor' }, quintal: { f: 'a dona da casa', m: 'o dono da casa' }, musico: { f: 'a dançarina', m: 'o moço da coluna' }, corredor: { f: 'a desportista', m: 'o desportista' }, kupapata: { f: 'a piloto', m: 'o piloto' }, policia: { f: 'a agente', m: 'o agente' }, fe: { f: 'a senhora do coro', m: 'o senhor do coro' },
  lotador: { f: 'a lotadora', m: 'o lotador' }, barbeiro: { f: 'a barbeira', m: 'o barbeiro' }, grelha: { f: 'a dona da grelha', m: 'o homem da grelha' }, pneus: { f: 'a dos pneus', m: 'o recauchutador' }, ardina: { f: 'a ardina', m: 'o ardina' },
  modelo: { f: 'a modelo', m: 'o modelo' }, fotografo: { f: 'a fotógrafa', m: 'o fotógrafo' }, esplanada: { f: 'a cliente da esplanada', m: 'o cliente da esplanada' },
};
const LOOK_OF = { policia: 'policia', kupapata: 'kupapata' }, VAGO = { jovem: { f: 'a jovem', m: 'o jovem' }, adulto: { f: 'a senhora', m: 'o senhor' }, kota: { f: 'a kota', m: 'o kota' } }, ART = { kota: { f: 'a tia ', m: 'o kota ' }, adulto: { f: 'a dona ', m: 'o ' }, jovem: { f: 'a ', m: 'o ' } };

const MAUS = ['bateu', 'insulto', 'quase', 'encontrao'];
export class Pessoas {
  constructor(g) { this.g = g; this.L = []; this.usados = new Set(); }
  // A pessoa por trás do peão e (cria-se na primeira vez que faz falta)
  de(e) {
    if (e.pes) return e.pes; const f = e.mulher ? 'f' : 'm', N = e.mulher ? NF : NM; let nome = pick(N); for (let k = 0; k < 12 && this.usados.has(nome + f); k++) nome = pick(N); this.usados.add(nome + f); if (this.usados.size > 60) this.usados.clear();
    const idade = e.idade || (/^mama/.test(e.look) ? 'kota' : 'adulto'), P = e.pos; return e.pes = { nome, look: e.look, v: e.v, escala: e.escala, f, idade, feitio: e.feitio || pick(POR_IDADE[idade] || POR_IDADE.adulto), oficio: e.oficio || LOOK_OF[e.look] || (e.cesto && !e.semCesto ? 'venda' : e.corre ? 'corredor' : null), zona: zona(P.x, P.z)?.[0], tz: tipoZona(P.x, P.z), rel: 0, tipo: e.tipo, lembra: {}, saudou: false, sabe: false, vezes: 0, dono: e, visto: this.g.time, humor: Math.random() * 0.6 - 0.2 };
  }
  // «a zungueira», «o kota Belito», «a Bia»
  chama(p, artigo = true) { let t; if (p.chamado) return p.chamado[artigo ? 1 : 0]; if (p.sabe) t = (p.oficio === 'venda' && p.f === 'f' && p.idade !== 'jovem' ? 'a dona ' : (ART[p.idade] || ART.adulto)[p.f]) + p.nome; else t = (OFICIOS[p.oficio] || VAGO[p.idade] || VAGO.adulto)[p.f]; if (artigo) return t; t = t.slice(2); return t[0].toUpperCase() + t.slice(1); }
  traco(p, i) { return (FEITIO[p.feitio] || FEITIO.alegre)[i]; }
  // Disposição: feitio, tempo que faz, hora e o que se passou entre os dois
  disposto(p) { const S = this.g.sky; return clamp(this.traco(p, 0) * 0.6 + p.humor + (this.g.n.m.gente?.banga > this.g.time ? 0.22 : 0) + p.rel * 0.35 - (S.rain > 0.4 ? 0.2 : 0) - (S.hour > 12 && S.hour < 14.5 && S.rain < 0.1 ? 0.1 : 0), -1, 1); }
  // Muda a relação e guarda a razão; só entram na memória pessoas a quem aconteceu alguma coisa
  muda(e, v, que) { const p = this.de(e); p.rel = clamp(p.rel + v, -3, 3); if (v < 0) p.mal = this.g.time; if (que) { p.lembra[que] = (p.lembra[que] || 0) + 1; p.ultimo = que; } if (!this.L.includes(p)) { this.L.push(p); if (this.L.length > 30) { let k = 0, m = 1e9; this.L.forEach((q, i) => { const s = Math.abs(q.rel) * 200 + q.visto - (q.dono && !q.dono.gone ? -1e6 : 0); if (s < m) { m = s; k = i; } }); this.L.splice(k, 1); } } return p; }
  // Ao nascer alguém: às vezes é um conhecido desta zona que volta a passar. q: { look, v, escala, idade }
  traz(q, x, z) {
    if (!this.L.length || q.n > 1 || q.corre || Math.random() > 0.3) return; const t = tipoZona(x, z), T = this.g.time; for (const p of this.L) { if ((p.dono && !p.dono.gone) || p.fixo || p.tz !== t || T - p.visto < 45 || !p.look) continue; q.look = p.look; q.v = p.v; q.escala = p.escala; q.idade = p.idade; q.pes = p; p.visto = T; return p; }
  }
  // A mesma pessoa volta com outro peão
  liga(e, p) { e.pes = p; p.dono = e; p.visto = this.g.time; if (p.oficio === 'venda' && !e.cesto) p.oficio = null; }
  /* Rancor não é para sempre: um encontrão esquece-se num minuto, uma tareia em poucos. O bem que se fez fica */
  update() { const T = this.g.time; if (T > (this.te || 0)) { this.te = T + 5; for (const p of this.L) if (p.rel < 0 && T - (p.mal ?? -99) > 40) { p.rel = Math.min(0, p.rel + (p.rel < -1.5 ? 0.06 : 0.09)); if (p.rel > -0.35) for (const k of MAUS) delete p.lembra[k]; } } for (const p of this.L) if (p.dono) { if (p.dono.gone) p.dono = null; else p.visto = T; } }
  guarda() { return this.L.filter(p => Math.abs(p.rel) > 0.6 && !p.fixo).slice(-14).map(p => [p.nome, p.look, p.v, +p.escala.toFixed(2), p.f, p.idade, p.feitio, p.oficio, p.zona, p.tz, +p.rel.toFixed(1), Object.keys(p.lembra).slice(0, 6), p.sabe ? 1 : 0]); }
  carrega(L) { this.L = []; if (!Array.isArray(L)) return; for (const a of L.slice(0, 14)) { if (!Array.isArray(a) || typeof a[0] !== 'string' || !FEITIO[a[6]]) continue; this.L.push({ nome: a[0].slice(0, 20), look: a[1], v: a[2] | 0, escala: clamp(+a[3] || 1, 0.85, 1.1), f: a[4] === 'f' ? 'f' : 'm', idade: a[5], feitio: a[6], oficio: a[7], zona: a[8], tz: a[9], rel: clamp(+a[10] || 0, -3, 3), lembra: Object.fromEntries((a[11] || []).map(k => [k, 1])), saudou: true, sabe: !!a[12], vezes: 1, dono: null, visto: -99, humor: 0 }); } }
}
