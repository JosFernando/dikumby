// Capota de pano dos descapotáveis. O abre e fecha (no telemóvel, um botão ao entrar e outro em «Mais»), só devagar: a andar
// depressa o vento não deixa. Quem anda na rua num destes fecha-a quando começa a chover e volta a abrir quando o céu limpa.
import { abertaPor } from '../carros/capota.js';
const MAX = 14; // m/s
const VENTO = ['Com este vento não dá. Abrando primeiro.', 'A esta velocidade a capota voa. Mais devagar.'], CHEIO = ['Com isto lá dentro a capota não fecha.', 'Ou a carga, ou a capota.'], CHUVA = ['Com esta chuva? Chego lá de banho tomado.', 'Está a chover e eu abro a capota. Muito bem.'], BANHO = ['Ai, o banco já está todo molhado!', 'Fecha, fecha, que isto não é piscina!'];

export default class Capota {
  constructor(g) { this.g = g; this.t = 0; this.v = null; this.convite = 0; this.calado = 0; }
  // O carro que se vai a guiar, se tiver capota que ainda mexa
  meu() { const v = this.g.player.car; return v?.S?.capota && v.asp && !v.remoto && !v.leva && !v.dead && !v.asp.fora.has('capota') ? v : null; }
  diz(L) { const g = this.g; if (g.time < this.calado) return; this.calado = g.time + 4; g.vida.fala.diz(g.player, L[(Math.random() * L.length) | 0], 2.2, 1.7); }
  troca(v) {
    const g = this.g, A = v.asp, abre = !A.capAlvo; if (!abre && v.cheio) { this.diz(CHEIO); this.convite = 0; return false; } if (v.speed > MAX) { this.diz(VENTO); return false; } if (!A.capota(abre)) return false; this.convite = 0;
    if (g.sky.rain > 0.3) this.diz(abre ? CHUVA : BANHO); const T = g.stats.tut ||= {}; T.capota = (T.capota | 0) + 1; g.n.avisa('capota', v, abre); return true;
  }
  update(dt) {
    const g = this.g, n = g.n, I = g.input, v = this.meu(); if (v !== this.v) { this.v = v; this.convite = v && !v.cheio ? 7 : 0; }
    if (v && n.livre({ carro: true })) {
      // O convite aparece uns segundos ao entrar, com o carro parado; depois fica só a tecla
      const quieto = this.convite > 0 && v.speed < 2.5 && !v.asp.pecas.has('capota') && (I.touch.on || (g.stats.tut?.capota | 0) < 4); if (quieto) this.convite -= dt;
      if (quieto ? n.accao('capota', v.asp.capAlvo ? 'Fechar a capota' : 'Abrir a capota', { d: 5, tecla: 'O' }) : I.hit.KeyO) { I.hit.KeyO = 0; this.troca(v); }
    }
    if ((this.t -= dt) > 0) return; this.t = 0.7;
    for (const c of g.vehicles) { const A = c.asp; if (!A || !c.S.capota || c.cheio || !c.ai || c.driver !== c.ai || c.remoto || c.dead) continue; const sim = abertaPor(c.S, c.matricula, g.sky); if (sim !== A.capAlvo && (c.speed < MAX || !sim)) A.capota(sim); }
  }
}
