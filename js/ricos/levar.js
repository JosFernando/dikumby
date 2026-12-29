// Tirar os bens a quem se rendeu: a mesma cena do assalto de rua (js/gente/assalto.js), mas peça a peça. A pessoa vai ao bolso,
// estende o dinheiro, depois o relógio, depois o fio… e quem joga pode parar quando quiser: só fica com o que já guardou.
import { Assalto } from '../gente/assalto.js';

export class LevarBens extends Assalto {
  // itens: [{ mao: o que se vê na mão, fica(): guarda-o }]. rua: { F: { pede }, da: falas de quem entrega, diz, fim(quantos, inteiro) }
  constructor(p, e, rua, itens, fim) { super(p, e, rua, fim); this.itens = itens; this.i = 0; this.fone = false; this.kz = 0; this.coisa = itens[0].mao; }
  decide() { return 'da'; }
  resolve() { this.rua.diz(this.e, this.rua.da, 2); this.muda('tira'); }
  // Da segunda peça em diante já ninguém hesita
  passo(dt, locked) { if (this.i && /^(tira|guarda)$/.test(this.f)) this.ft += dt * 0.5; super.passo(dt, locked); }
  paga() { if (!this.tem) return; this.tem = false; this.guardaNota(); this.g.audio.burst(0.05, 900, 420, 0.07, 'bandpass', 0.9); this.itens[this.i].fica(); this.levou = this.i + 1; }
  guarda(dt) {
    const e = this.i + 1 < this.itens.length; super.guarda(dt); if (this.f !== 'manda' || !e) return;
    this.i++; this.coisa = this.itens[this.i].mao; this.pago = false; if (this.i === 1) this.rua.diz(this.e, this.rua.mais, 1.8); this.muda('tira');
  }
  foge() { if (this.devolve()) this.rua.fim(this.levou || 0, (this.levou || 0) >= this.itens.length); }
  acabaBem() { if (this.acaba()) this.foge(); }
  larga() { if (this.acabou) return; if (this.tem) this.paga(); if (!this.acaba()) return; if (this.g.dying || this.e.gone) { this.devolve(); this.rua.fim(this.levou || 0, false); return; } this.foge(); if (!this.levou) this.rua.fim(0, false); }
}
