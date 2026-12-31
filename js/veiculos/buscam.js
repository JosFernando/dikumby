// Quem gosta de nós vai-nos buscar de carro: é uma corrida (corrida.js) sem preço, com quem se conhece ao volante e o lugar da
// frente à espera. Diz-se para onde é já lá dentro. No fim despede-se e segue viagem.
import { Corrida } from './corrida.js';
import * as T from '../telefone/escrita_falas.js';
import { tira } from '../gente/falas.js';
const CARROS = { f: [['salto'], ['malinha'], ['hatch']], m: [['sedan'], ['hatch'], ['break']] }, V = T.VOLANTE;

export class Busca extends Corrida {
  constructor(TX, a) { const p = a.p, L = CARROS[p.f === 'f' ? 'f' : 'm'], k = [...a.id].reduce((s, c) => s + c.charCodeAt(0), 0) % L.length; super(TX, { tipo: 'app', app: 'busca', classe: { carros: L[k], k: 0 }, preco: 0, a, gratis: true, frente: true }); this.paga = true; a.leva = true; }
  get app0() { return { nome: this.a.p.nome, cor: this.a.cor, tinta: '#fff' }; }
  get nome() { return this.a.p.nome; }
  get convite() { return `Ir com ${this.g.n.m.gente.pes.chama(this.a.p)}`; }
  pessoa() { const p = this.a.p; return this.gente = { nome: p.nome, ela: p.f === 'f', look: p.look, v: p.v, nota: '5,0', vida: ['', ''] }; }
  af(t) { return this.g.n.m.gente.conv.af(t, { pes: this.a.p }); }
  uma(k) { return this.af(tira(V[k] || V.estrada)); }
  ola() { return this.uma('ola'); }
  onde() { return this.uma('pergunta'); }
  chegada() { return this.uma(this.meio ? 'meio' : 'chega'); }
  async combina(q) { if (this.st !== 'escolhe') return; this.dest = q; this.preco = 0; this.diz(this.uma('entra')); this.parte(); }
  destino(q) { return super.destino(q, 0); }
  // O que se conversa pelo caminho: o que as pessoas dizem no carro, com o céu e o trânsito à mistura
  conversa(dt) { this.ditos.vida = 1; super.conversa(dt); }
  recado(t) { const g = this.g; if (t && g.n.m.amores.L.has(this.a.id)) g.n.m.amores.escreve(this.a, [/desist|cancel/i.test(t) ? 'Não te encontrei. Fica para outro dia?' : 'Afinal não consegui lá chegar. Desculpa!']); }
  feita() { const g = this.g; g.n.m.amores.sobe(this.a, 2); g.stats.buscas = (g.stats.buscas || 0) + 1; }
  muda(st) { if (st === 'fim') this.a.leva = false; super.muda(st); }
}
