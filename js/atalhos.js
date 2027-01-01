// O atalho dos comandos, no computador: uma etiqueta pequena ao pé do mapa e um quadro com as teclas do que se está a fazer agora (a pé, à luta,
// ao volante, de mota, no mar, no ar). Não pára o jogo: abre e fecha com a mesma tecla e muda sozinho quando se entra ou sai de um carro
import { el, rico } from './nucleo.js';
import { MANUAL, manual } from './mod/transportes.js';
const $ = s => document.querySelector(s);
const GERAL = [['B', 'telemóvel'], ['M', 'mapa'], ['C', 'mudar de vista'], ['Ctrl', 'prender a câmara'], ['U', 'música'], ['Esc', 'pausa']];
const PE = [['W A S D', 'andar'], ['Shift', 'correr'], ['Espaço', 'saltar e trepar'], ['F', 'entrar no carro'], ['E', 'usar, falar, comprar'], ['G', 'assaltar, pegar, pousar'], ['Clique', 'bater ou disparar'], ['Botão direito', 'guarda e pontaria'], ['H', 'mochila'], ['Tab', 'armas'], ['V', 'gestos e danças'], ['Ponto', 'setas do caminho'], ['Traço', 'passos da missão']];
const LUTA = [['Clique', 'murro; segura, mais forte'], ['X', 'pontapé'], ['Z', 'esquivar'], ['Botão direito', 'guarda'], ['E', 'agarrar'], ['W A S D', 'mexer à volta']];
const AGUA = [['W A S D', 'nadar'], ['Shift', 'nadar depressa'], ['Z', 'mergulhar'], ['Espaço', 'sair da água']];
const RODA = [['W', 'acelerar'], ['S', 'travar e marcha-atrás'], ['A D', 'virar'], ['Espaço', 'travão de mão'], ['Shift', 'nitro'], ['F', 'sair'], ['X', 'endireitar, se virar'], ['H', 'buzina'], ['L', 'luzes'], ['R', 'rádio'], ['Q', 'cabo de reboque'], ['E', 'usar, falar']];
const BOLA = [['W A S D', 'andar'], ['Shift', 'correr'], ['Espaço', 'rematar: segura e larga. Sem bola, desarme'], ['Espaço + E, Q ou F', 'remate rasteiro, colocado ou picado'], ['E', 'passar. Sem bola, marcar'], ['Q', 'passe para a frente. Sem bola, trocar de jogador'], ['F', 'cruzar. Sem bola, carrinho'], ['C', 'mudar a câmara'], ['T', 'desistir']];
const CSS = `#atalho{position:absolute;left:248px;bottom:18px;display:flex;align-items:center;gap:7px;font-size:15px;line-height:1;opacity:.8;text-shadow:0 1px 3px #000;pointer-events:auto;cursor:pointer;background:none;border:0;padding:4px;min-height:0;color:var(--salt);box-shadow:none}#atalho:hover{opacity:1;background:none}
#comandos{position:absolute;inset:auto auto 322px 18px;width:min(400px,calc(100vw - 36px));padding:11px 16px 13px;border-radius:12px;background:rgba(12,30,40,.86);animation:cmd .16s ease-out}@keyframes cmd{from{opacity:0;transform:translateY(8px)}}#comandos h4{margin:0 0 7px;font:800 18px/1.1 var(--ui)}#comandos p{margin:0 0 8px;font-size:15px;line-height:1.35}#comandos p b{display:inline-block;background:var(--salt);color:#12303c;border-radius:4px;padding:0 6px;font-weight:800}
#comandos div{columns:2;column-gap:12px}#comandos span{display:flex;align-items:center;gap:8px;break-inside:avoid;font-size:15px;line-height:1.15;padding:2.5px 0}#comandos kbd{flex:none;font-size:13.5px}#comandos small{display:block;margin-top:7px;font-size:13.5px;opacity:.75}
.cena #atalho,.plano #atalho,.plano #comandos,.conversa #atalho,.menu #atalho,.cine #atalho,.cena #comandos,.conversa #comandos,.menu #comandos,.cine #comandos{visibility:hidden}
@media (max-height:620px),(max-width:1000px){#atalho{left:174px;bottom:12px;font-size:13.5px}#comandos{inset:auto auto 212px 12px;padding:8px 12px;width:min(430px,calc(100vw - 24px))}#comandos span{font-size:13.5px;padding:1px 0}#comandos kbd{font-size:12px}#comandos h4{font-size:16px;margin-bottom:4px}}`;
export class Atalhos {
  constructor(g) {
    this.g = g; this.q = null; this.aberto = false; document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); const b = this.b = el('button'); b.id = 'atalho'; b.type = 'button'; b.onclick = () => { b.blur(); this.vira(); }; $('#hud').append(b); this.rotulo();
    addEventListener('keydown', e => { if (e.repeat || e.target?.closest?.('input,textarea') || (e.code !== 'Comma' && e.code !== 'F1')) return; if (e.code === 'F1') e.preventDefault(); if (g.state === 'play' && !g.menuOpen) this.vira(); });
  }
  rotulo() { const t = this.g.input.cm.diz('Comma') + (this.aberto ? '1' : '0'); if (t === this.rt) return; this.rt = t; this.b.textContent = ''; this.b.append(el('kbd', '', this.g.input.cm.diz('Comma')), this.aberto ? 'fechar' : 'comandos'); }
  vira(on = !this.aberto) { this.aberto = on; this.rotulo(); this.g.audio?.ui?.(0); if (!on) { this.e?.remove(); this.e = null; this.q = null; } else this.ve(); }
  // O que se está a fazer: [chave, título, linhas, frase do veículo]
  agora() {
    const g = this.g, p = g.player, v = p.car, c = g.n.m.combate; if (v) { const m = manual(v), M = m && MANUAL[m]; return ['v' + (m || 'carro'), M ? M[0] : 'Ao volante', M ? [['F', 'sair'], ...(v.boat || v.voa ? [] : [['X', 'endireitar, se cair'], ['H', 'buzina'], ['L', 'luzes'], ['R', 'rádio']])] : RODA, M?.[1]]; }
    if (g.n.m.futebol?.j) return ['bola', 'Futebol', BOLA]; if (p.swim) return ['agua', 'Na água', AGUA]; return c?.emLuta ? ['luta', 'À luta', LUTA] : ['pe', 'A pé', PE];
  }
  ve() {
    if (!this.aberto) return; const [k, t, L, fr] = this.agora(); if (k === this.q) return; this.q = k; const cm = this.g.input.cm; this.e?.remove(); const e = this.e = el('section'), d = el('div'); e.id = 'comandos'; e.append(el('h4', '', t)); if (fr) { const p = el('p'); rico(p, cm.rotula(fr)); e.append(p); }
    for (const [tc, n] of k === 'bola' ? L : [...L, ...GERAL]) { const s = el('span'), a = el('i'); rico(a, cm.rotula(`<b>${tc}</b>`)); s.append(el('kbd', '', a.textContent), n); d.append(s); } e.append(d, el('small', '', 'Para trocar teclas: Esc, Comandos.')); $('#hud').append(e);
  }
  corre(T, play) { if (T < (this.t || 0)) return; this.t = T + 200; if (this.b.hidden === play) this.b.hidden = !play; if (play) { this.rotulo(); this.ve(); } if (this.e) this.e.hidden = !play; }
}
