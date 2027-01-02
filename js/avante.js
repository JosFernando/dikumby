// Saltar uma encenação. Enquanto corre uma cena em que o boneco não obedece, aparece um botão pequeno (Enter no computador).
// A cena não é cortada a meio: corre toda, às escuras e muito depressa. Assim nada fica por fazer: o dinheiro muda de mãos,
// a porta abre, quem tinha de chegar chega. Pára assim que houver alguma coisa para escolher, para carregar, ou o boneco voltar a andar.
import { el } from './nucleo.js';
const PASSO = 0.08, ESPERA = 0.9, LARGA = 0.4, FATIA = 70, CENAS = /^(nascer|pedido|mesa|banho|comer)$/;
const CSS = `#avante{position:fixed;right:calc(18px + env(safe-area-inset-right,0px));bottom:calc(2.4vh + env(safe-area-inset-bottom,0px));z-index:5;display:flex;align-items:center;gap:9px;min-height:40px;padding:6px 15px 7px;border:0;border-radius:12px;background:rgba(14,20,24,.78);color:var(--salt,#fff);font:700 17px/1.1 var(--ui,sans-serif);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;animation:avante .25s ease-out}
#avante kbd{font:inherit;color:inherit;font-size:14px;padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.16)}#avante i{width:0;height:0;border:6px solid transparent;border-left:9px solid currentColor;border-right:0;margin-right:-7px}#avante i+i{margin-right:0}#avante[hidden],.menu #avante{display:none}#avante:focus-visible{outline:3px solid var(--sun,#ffd24a)}
.toque #avante{min-height:46px;padding:8px 18px 9px;bottom:calc(14px + env(safe-area-inset-bottom,0px));font-size:16px}.toque #avante kbd{display:none}.encena #touch :is(.polegar,.stick,.mao),.encena :is(#accoes,#saco,#arma){visibility:hidden}
#breu{position:fixed;inset:0;z-index:9;display:grid;place-items:center;background:#000;color:var(--salt,#fff);font:700 20px/1.2 var(--ui,sans-serif);opacity:0;pointer-events:none;transition:opacity .16s}#breu.on{opacity:1;pointer-events:auto}#breu span::after{content:'';display:inline-block;width:1.2em;text-align:left;animation:breu 1.1s steps(1) infinite}
@keyframes breu{0%{content:'.'}33%{content:'..'}66%{content:'...'}}@keyframes avante{from{opacity:0;transform:translateY(8px)}}@media(prefers-reduced-motion:reduce){#avante,#breu span::after{animation:none}}`;
export class Avante {
  constructor(g) { this.g = g; this.on = false; this.t = 0; this.solto = 0; this.corre = false; this.visto = false; }
  // O que está à espera de quem joga: uma escolha, uma tecla, um disco para rodar
  get pede() { const g = this.g, n = g.n; return !!(n.falando?.op || n.jogada || g.agulha || n.pilha.length || Object.keys(n.venc).length); }
  // Há uma cena a correr e o boneco não obedece?
  get cena() {
    const g = this.g, n = g.n, p = g.player, M = g.missions; if (g.state !== 'play' || g.paused || g.menuOpen || g.dying || !p || !n) return false; const a = n.act?.nome; if (a ? !CENAS.test(a) : !M.run) return false;
    return !!(p.preso || n.cine || g.cut || g.fadeT >= 1);
  }
  // De cada vez que o jogo anda: mostra o botão quando a cena já dura um bocado
  passo(dt) {
    if (this.on) return; this.t = this.cena && !this.pede ? this.t + dt : 0; const v = this.t > ESPERA && this.g.fadeT < 1; if (v !== this.visto) this.mostra(v); if (v && this.g.input.hit.Enter) { this.g.input.hit.Enter = 0; this.comeca(); }
  }
  mostra(v) {
    this.visto = v; if (v && !this.b) { this.g.n.estilo('avante', CSS); const b = this.b = el('button'); b.id = 'avante'; b.type = 'button'; b.append(el('kbd', '', 'Enter'), 'Saltar cena', el('i'), el('i')); b.onclick = e => { e.stopPropagation(); b.blur(); this.comeca(); }; b.onpointerdown = e => e.stopPropagation(); document.body.append(b); }
    if (this.b) this.b.hidden = !v; document.body.classList.toggle('encena', v);
  }
  comeca() {
    const g = this.g; if (this.on || !this.cena || this.pede) return false; this.on = true; this.mostra(false); this.t = 0; this.solto = 0; this.run = g.missions.run; this.act = g.n.act; this.g0 = g.time; this.T0 = performance.now(); if (!this.pano) { const d = this.pano = el('div'); d.id = 'breu'; d.append(el('span', '', 'A saltar')); document.body.append(d); }
    this.pano.classList.add('on'); const A = g.audio; this.mudo = A.ok; if (A.ok && A.geral) { const q = A.geral.gain; this.vol = A.vol; try { q.setTargetAtTime(0, A.ctx.currentTime, 0.04); } catch { /* sem som */ } } return true;
  }
  acaba() {
    const g = this.g, A = g.audio; this.gela(false); this.on = false; this.solto = 0; this.t = 0; g.fadeV = 1; if (!g.cut) g.fadeT = 0; g.sky.envT = 99; g.input.hit = {}; g.player.cam.t = null; if (this.mudo && A.geral) try { A.geral.gain.setTargetAtTime(A.vol, A.ctx.currentTime + 0.1, 0.15); } catch { /* sem som */ }
    setTimeout(() => this.pano?.classList.remove('on'), 90); this.g.hud.leg?.tira?.(this.g.hud.leg.L);
  }
  // Numa cena a pé os carros da rua ficam parados no tempo: não fazem falta às escuras, e são metade das contas
  gela(on) {
    const g = this.g, M = g.missions, meu = v => v === g.player.car || v.keep || v.owned || M.temp?.includes(v); if (on) on = !g.player.car && !g.cable; if (on) for (const v of g.vehicles) if (v.ai && meu(v)) { on = false; break; } if (on === !!this.frio) return; this.frio = on;
    for (const v of g.vehicles) if (on ? !meu(v) && !v.remoto && !v.boat : v.gelo) { v.gelo = on; try { v.body.setEnabled(!on); } catch { /* já saiu da rua */ } }
  }
  // Um passo do jogo, sem desenhar. As missões são conversas de promessas: entre passos é preciso dar-lhes a vez
  async anda() {
    const g = this.g, n = g.n, I = g.input, c = g.camera; I.hit = { KeyJ: 1 }; if (n.falando && !n.falando.op) I.hit.KeyE = 1; g.sim(PASSO, PASSO); g.fadeV = 1; if (n.vista) n.vista(c, PASSO); else { g.player.camera(PASSO); n.depois(PASSO); } c.updateMatrixWorld(); I.end(false); for (let i = 0; i < 14; i++) await null;
  }
  get feito() {
    const g = this.g; if (g.missions.run !== this.run || g.state !== 'play' || g.dying || g.paused) return true; if (this.pede) return true; this.solto = this.cena ? 0 : this.solto + PASSO; return this.solto > LARGA || g.time - this.g0 > 150 || performance.now() - this.T0 > 25e3;
  }
  // Em vez de um quadro normal: tantos passos quantos couberem numa fatia de tempo
  async quadro() {
    if (this.corre) return; this.corre = true; const g = this.g, t0 = performance.now(); try { this.gela(true); let fim = false; do { await this.anda(); fim = this.feito; } while (!fim && performance.now() - t0 < FATIA); if (this.on) g.hud.update(PASSO); if (fim) this.acaba(); } catch (e) { g.n.erro('saltar cena', e); this.acaba(); } finally { this.corre = false; }
  }
}
