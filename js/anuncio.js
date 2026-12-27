// Avisos para toda a gente ler: o que escreve quem gere o jogo, os acontecimentos que começam e as regras que mudam. Um cartão escuro
// com letra grande no cimo do ecrã, uma ou duas frases de cada vez e tempo para as ler com calma, mesmo a conduzir. Não pára o jogo, espera
// que acabem as cenas e as conversas, e nunca fica por cima de outro aviso. O último fica na lista de quem está na cidade (K).
import { clamp } from './util.js';
import { icone } from './icones.js';
import { el } from './nucleo.js';
const classe = (e, c, on) => { if (e.classList.contains(c) !== !!on) e.classList.toggle(c, !!on); };
// Letras por segundo de quem lê e joga ao mesmo tempo
const LE = 11;

// Parte um texto em páginas que acabam no fim de uma frase (ou, se não der, numa vírgula ou num espaço), todas mais ou menos do mesmo tamanho
const parte = (t, max) => {
  const P = []; let c = ''; const junta = s => { if (c && c.length + 1 + s.length > max) { P.push(c); c = ''; } c = c ? c + ' ' + s : s; };
  for (let f of t.match(/.+?(?:[.!?…]+["»)]*(?=\s|$)|$)/gsu) || []) { f = f.trim(); /* uma frase um nadinha maior não se parte */ while (f.length > max * 1.22) { const m = f.length < max * 1.8 ? f.length * 0.62 : max; let i = f.lastIndexOf(', ', m); if (i < max * 0.3) i = f.lastIndexOf(' ', m); if (i < 1) i = max - 1; junta(f.slice(0, i + 1).trim()); f = f.slice(i + 1).trim(); } if (f) junta(f); }
  if (c) P.push(c); return P;
};
export const paginas = (t, max) => { t = String(t || '').replace(/\s+/g, ' ').trim(); let P = parte(t, max); if (P.length > 1) for (let m = Math.max(24, Math.ceil(t.length / P.length)); m < max; m += 3) { const Q = parte(t, m); if (Q.length === P.length && Q.every(q => /[.!?…»)]$/.test(q)) === P.every(q => /[.!?…»)]$/.test(q))) { P = Q; break; } } return P; };

export class Anuncio {
  constructor(avisos) {
    this.V = avisos; this.g = avisos.g; this.Q = []; this.a = null; this.ultimo = null; this.pausa = 0;
    const E = this.E = el('div'), d = el('div'), x = this.xis = el('button', '', '✕'); E.id = 'anuncio'; E.hidden = true; E.setAttribute('role', 'status'); this.ic = el('i'); d.append(this.t = el('strong'), this.x = el('p')); x.type = 'button'; x.setAttribute('aria-label', 'Fechar o aviso'); x.onclick = () => this.passa(); E.append(this.ic, d, x, this.fio = el('s')); document.body.append(E);
  }
  get letras() { return this.g.input?.touch?.on ? 84 : 128; }
  // { t: título, txt, i: desenho, cor, gr: assunto (um novo tira o que estava à espera), som(), p: 1 passa à frente }
  poe(o) { if (!(o?.txt || o?.t)) return; const q = { cor: '#ffb52e', i: 'aviso', ...o, P: paginas(o.txt || '', this.letras) }; if (!q.P.length) q.P = ['']; if (q.gr) this.Q = this.Q.filter(w => w.gr !== q.gr); if (q.p) this.Q.unshift(q); else this.Q.push(q); if (this.Q.length > 5) this.Q.splice(1, 1); this.ultimo = { t: q.t, txt: String(o.txt || ''), em: Date.now() }; }
  get livre() { return !this.a && !this.Q.length; }
  // Pode ver-se agora? Nem a meio de cenas, conversas ou painéis, nem por cima de uma faixa grande
  pode() { const g = this.g; return g.state === 'play' && !g.cut && !g.dying && !g.menuOpen && !g.n.falando && !document.hidden && this.V.faixa.hidden && !(g.input?.touch?.on && g.hud.leg.L); }
  mostra(o, k = 0) {
    const E = this.E; this.a = o; this.k = k; const P = o.P[k]; if (!k) { o.som?.(); this.ic.innerHTML = icone(o.i); E.style.setProperty('--c', o.cor); } const mais = o.P.length > 1 ? ` ${k + 1}/${o.P.length}` : ''; this.t.textContent = o.t || ''; this.t.hidden = !o.t; if (mais) this.t.append(el('small', '', mais)); this.x.textContent = P; this.x.hidden = !P;
    this.dur = o.seg ?? clamp(1.9 + (P.length + (k ? 0 : (o.t || '').length * 0.7)) / LE, 4, 13); this.vai = 0; E.hidden = false; E.style.visibility = ''; E.style.animation = 'none'; void E.offsetWidth; E.style.animation = ''; this.mede(true);
  }
  // Quem já leu passa à frente
  passa() { const o = this.a; if (!o) return; if (this.k + 1 < o.P.length) this.mostra(o, this.k + 1); else this.tira(); }
  tira() { this.a = null; this.E.hidden = true; this.pausa = 0.6; this.mede(false); }
  mede(on) { const h = on ? Math.round(this.E.offsetHeight) + 8 : 0; if (h !== this.h) { this.h = h; document.body.style.setProperty('--an', h + 'px'); } classe(document.body, 'anuncio', on); }
  // Corre em tempo real (js/avisos.js); dt em segundos. Escondido, o tempo não conta
  corre(dt) {
    if (this.g.state !== 'play') { if (this.a) this.tira(); return; } const o = this.a, pode = this.pode(); if (o) { this.E.style.visibility = pode ? '' : 'hidden'; if (pode !== this.vis) { this.vis = pode; this.mede(pode); } if (!pode) return; this.vai += Math.min(dt, 0.4); this.fio.style.transform = `scaleX(${clamp(1 - this.vai / this.dur, 0, 1).toFixed(3)})`; if (this.vai >= this.dur) this.passa(); return; }
    if ((this.pausa -= dt) > 0 || !this.Q.length || !pode) return; this.vis = true; this.mostra(this.Q.shift());
  }
}
