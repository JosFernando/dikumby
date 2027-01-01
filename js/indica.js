// O que se vai fazer ali, dito num relance: o mesmo desenho no cartão do objectivo e no sinal do ecrã, a palavra quando já se está perto, quanto já
// se andou do caminho e um aviso curto a quem se está a afastar. Vale para as missões e para todos os serviços: o gesto sai do texto do objectivo.
import { icone } from './icones.js';
import { clamp, damp } from './util.js';
const { max, min, abs, hypot } = Math, el = (t, c) => { const e = document.createElement(t); if (c) e.className = c; return e; };
// [padrão, desenho, palavra]: vale o primeiro que servir
const GESTOS = [
  [/despista|\bfoge\b|à berma até|estrelas!/i, 'corre', 'Fugir'],
  [/^(corre atrás|persegue|não o deixes|apanha o candongueiro|segue|.{0,22}fugiu)/i, 'corre', 'Seguir'],
  [/fotograf/i, 'vista', 'Fotografar'],
  [/\bfala\b|\bfalar\b|^(conta ao|conta à|pede|pergunta|diz|responde|recebe|vai ter com|conhece|procura o|procura a|combina|bate a)|^é a tua vez/i, 'fala', 'Falar'],
  [/^(volta para o (carro|táxi|veículo)|volta para a (carrinha|mota)|entra (no|num) (carro|táxi|candongueiro)|entra na (carrinha|mota))/i, 'carro', 'Entrar'],
  [/^(conduz|reboca|arranca|leva (a carrinha|o carro))|^corrida/i, 'carro', ''],
  [/^leva (o cliente|o passageiro|quem)|^leva .{2,40}(a casa|ao destino)/i, 'carro', 'Deixar'], [/^(vai buscar|apanha (o|a) (cliente|passageiro))|passageiro$/i, 'carro', 'Apanhar'],
  [/^(pára|encosta|trava|estaciona)/i, 'trava', 'Parar'],
  [/^atira /i, 'toca', 'Atirar'], [/^empurra/i, 'toca', 'Empurrar'], [/^(carrega n|aperta)/i, 'toca', 'Carregar'], [/^pousa/i, 'caixa', 'Pousar'],
  [/^(pega|tira|apanha|recolhe|agarra|enche)|\be pega\b/i, 'toca', 'Pegar'],
  [/^(guarda|arruma) .*(mala|carrinha|carro)/i, 'caixa', 'Guardar'],
  [/^(leva|entrega|põe|mete|arruma|encaixa|liga|passa a carga)/i, 'caixa', 'Entregar'],
  [/^senta/i, 'senta', 'Sentar'], [/^(deita|dorme)/i, 'deita', 'Deitar'], [/^(come|bebe)/i, 'mochila', 'Comer'],
  [/^(bate no|bate-lhe|vence|defende|luta)/i, 'bate', 'Lutar'],
  [/^(entra|volta a casa|vai ver a casa|passa em casa|visita|arrenda|compra)/i, 'entra', 'Entrar'],
  [/^(sai|desce)/i, 'sai', 'Sair'], [/^(vê|repara|espera|aprecia|encontra|procura|sem dares)/i, 'olho', 'Ver'],
];
export const gesto = t => { const q = t && GESTOS.find(q => q[0].test(t)); return q ? { i: q[1], v: q[2] } : { i: '', v: '' }; };

export class Indica {
  constructor(A) { this.A = A; this.g = A.g; this.zera(); }
  zera() { this.c0 = 0; this.p = -1; this.melhor = 1e9; this.pior = 0; this.mal = 0; this.volta = false; this.quieto = 0; this.vezes = 0; this.ant = 1e9; }
  get tx() { return this.A.obA || ''; } // o texto que está no ecrã

  // ---------- O cartão ----------
  // Chamado quando o objectivo muda (js/avisos.js): o desenho do gesto e, por baixo, uma barra com um pedaço por cada parte da missão
  veste(e, t, i, N) {
    this.q = gesto(t); e.insertAdjacentHTML('afterbegin', icone(this.q.i || 'alvo')); const b = this.b = el('i', 'an'); this.s = []; b.hidden = N < 2; for (let k = 0; k < max(1, N); k++) { const u = el('u'), s = el('s'); if (k < i) s.style.transform = 'none'; u.append(s); b.append(u); this.s.push(s); } this.at = this.s[min(i, this.s.length - 1)]; this.p = -1; e.append(b);
    if (this.ch !== t) { this.ch = t; this.zera(); } this.pinta(); e.classList.toggle('volta', this.volta);
  }
  pinta(p = 0) { p = clamp(p, 0, 1); if (!this.at || abs(p - this.p) < 0.012) return; this.p = p; if (this.s.length < 2) this.b.hidden = !this.c0; this.at.style.transform = `scaleX(${p.toFixed(3)})`; }

  // ---------- Pelo caminho ----------
  // q: o alvo do sinal (js/rumo.js); c: quanto falta, pela rua ou a direito
  passa(q, c, dt) {
    if ((this.t = (this.t || 0) + dt) < 0.25) return; dt = this.t; this.t = 0; const g = this.g, seu = q && (q.tipo === 'missao' || q.tipo === 'guia'); if (!q || g.n.dentro) { this.larga(); return; }
    // Outro sítio, ou alguém que anda: a conta começa outra vez, sem voltar atrás no que já se fez
    const D = hypot(q.x - (this.x ?? 1e9), q.z - (this.z ?? 1e9)); if (D > 1) { this.x = q.x; this.z = q.z; this.melhor = this.ant = c; this.mal = 0; this.volta && this.larga(); if (D > 14) { this.c0 = 0; this.quieto = 0; } }
    if (c > this.c0 && c > 45) { if (!this.c0 && this.b) this.b.hidden = false; this.c0 = c; } if (this.c0 && seu) this.pinta(1 - c / this.c0);
    // Longe de mais do ponto mais perto a que já se chegou, e ainda a afastar-se. Com a polícia atrás ninguém está a errar o caminho
    const lim = g.player.car ? 170 : 55; if (c < this.melhor) this.melhor = c; if (c > this.pior) this.pior = c;
    if (this.volta) { if (c < this.pior - 12 || g.police.level) { this.larga(); this.melhor = c; } } else { if (q.tipo !== 'guia' && !g.police.level && c > this.melhor + lim && c > this.ant + 1.2) this.mal += dt; else this.mal = max(0, this.mal - dt); if (this.mal > 3) { this.volta = true; this.pior = c; this.vira(true); } } this.ant = this.ant > 1e8 ? c : damp(this.ant, c, 0.5, dt); /* a distância de há pouco: diz se está a crescer */
    // Parado há muito com uma missão a meio: mostra-se outra vez o que é preciso fazer, duas vezes no máximo
    if (q.tipo === 'missao' && this.tx && this.vezes < 2 && !g.player.guia && (g.player.car ? g.player.car.speed < 0.6 : g.player.speed < 0.4)) { if ((this.quieto += dt) > 40) { this.quieto = 0; this.vezes++; this.A.lembra?.(); } } else this.quieto = 0;
  }
  larga() { this.mal = 0; if (this.volta) { this.volta = false; this.pior = 0; this.vira(false); } }
  vira(on) { this.A.ob.classList.toggle('volta', on); this.A.g.rumo?.e.classList.toggle('volta', on); }
}
