// Menus escritos no index.html (início, sala, pausa, oficina, viagens, definições, comandos, fim): andam-se com as setas,
// o Tab, o Enter e o comando de consola. Os painéis do núcleo e o estúdio têm a sua própria navegação.
import { clamp } from '../util.js';
const $ = s => document.querySelector(s), ORDEM = ['#lost', '#adeus', '#end', '#sair', '#keys', '#opts', '#viagem', '#shop', '#pause', '#sala', '#title'], SAIDA = { adeus: '#voltar', sair: '#sair [data-close]', lost: '#lostok', end: '#endok', keys: '#keys [data-close]', opts: '#opts [data-close]', viagem: '#closeviagem', shop: '#closeshop', pause: '#resume', sala: '#s-volta' };
const vis = e => !!e && !e.hidden && e.getClientRects().length > 0, SETA = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const foca = e => { e?.focus({ preventScroll: true, focusVisible: true }); e?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };

export class Menus {
  constructor(g) { this.g = g; this.pb = {}; this.t = 0; addEventListener('keydown', e => this.tecla(e), true); const I = g.input, pad = I.menuPad.bind(I);
    // No estúdio só se toma nota do que está carregado: o botão que o fecha não pode contar outra vez cá fora
    I.menuPad = n => { if (!this.g.n?.m?.perfil?.est.on) { pad(n); this.comando(); return; } const gp = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.mapping === 'standard'); gp?.buttons.forEach((b, i) => { I.pb[i] = I.pb['m' + i] = this.pb[i] = b.pressed; }); };
  }
  // O que está por cima agora; nada quando se joga, no estúdio, numa conversa ou num painel do núcleo
  aberto() { const g = this.g; if (g.state === 'load' || g.n?.pilha.length || g.n?.m?.perfil?.est.on) return null; for (const s of ORDEM) { const e = $(s); if (vis(e)) return e; } return null; }
  lista(m) { return [...m.querySelectorAll('button:not(:disabled),select,input')].filter(vis); }
  principal(m) { return [...m.querySelectorAll('.go')].find(vis) || this.lista(m)[0]; }
  tecla(e) {
    const m = this.aberto(); if (!m || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, f = document.activeElement, dentro = m.contains(f), para = () => { e.preventDefault(); e.stopPropagation(); };
    if (c === 'Tab') { e.stopPropagation(); if (!dentro) { e.preventDefault(); foca(this.principal(m)); } return; } if (c === 'Escape' && this.g.state === 'menu') { if (this.fecha(m)) para(); return; }
    if ((c === 'Space' || c === 'Enter' || c === 'NumpadEnter') && dentro && f.matches('button')) { para(); if (!e.repeat) this.carrega(f); return; } const s = SETA[c]; if (!s || (s[0] && f?.matches?.('input[type=text],input[type=password]') && dentro)) return; para(); this.anda(m, ...s);
  }
  fecha(m) { const b = $(SAIDA[m.id] || '#nada'); if (!vis(b)) return false; const antes = this.antes?.[m.id]; b.click(); if (antes && vis(antes)) foca(antes); return true; }
  carrega(f) { const A = this.aberto(); f.click(); const B = this.aberto(); if (B && B !== A) { (this.antes ||= {})[B.id] = f; foca(this.principal(B)); } }
  anda(m, dx, dy) {
    const L = this.lista(m), f = document.activeElement; if (!L.includes(f)) { foca(this.principal(m)); return; }
    if (dx && f.matches('input[type=range]')) { f.value = +f.value + dx * Math.max(+f.step || 1, (f.max - f.min) / 20); f.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (dx && f.matches('select')) { const i = clamp(f.selectedIndex + dx, 0, f.options.length - 1); if (i !== f.selectedIndex) { f.selectedIndex = i; for (const t of ['input', 'change']) f.dispatchEvent(new Event(t, { bubbles: true })); } return; }
    const q = f.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2; let n = 1e9, b = null; for (const e of L) { if (e === f) continue; const r = e.getBoundingClientRect(), x = r.left + r.width / 2 - cx, y = r.top + r.height / 2 - cy, a = x * dx + y * dy, l = Math.abs(x * dy) + Math.abs(y * dx), d = a + l * (dy ? 0.6 : 2.4); if (a > 5 && d < n) { n = d; b = e; } }
    if (b) { foca(b); return; } if (!dy) return;
    // Sem vizinho desse lado: rola a folha, ou segue a ordem dos botões quando estão todos numa fila
    const r = [...m.querySelectorAll('.folha,.rola,.sheet,#toque-ajuda')].find(e => e.scrollHeight > e.clientHeight + 4 && getComputedStyle(e).overflowY !== 'visible'); if (r) r.scrollBy({ top: dy * 110, behavior: 'smooth' }); else foca(L[clamp(L.indexOf(f) + dy, 0, L.length - 1)]);
  }
  comando() {
    const gp = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.mapping === 'standard'); if (!gp) return; const B = i => { const d = !!gp.buttons[i]?.pressed, r = d && !this.pb[i]; this.pb[i] = d; return r; }, a = B(0), b = B(1), st = B(9), m = this.aberto(), T = performance.now();
    if (!m) { this.pd = ''; return; } const X = gp.axes[0] || 0, Y = gp.axes[1] || 0, P = i => gp.buttons[i]?.pressed, dir = P(12) || Y < -0.6 ? 'ArrowUp' : P(13) || Y > 0.6 ? 'ArrowDown' : P(14) || X < -0.6 ? 'ArrowLeft' : P(15) || X > 0.6 ? 'ArrowRight' : '';
    if (dir && (dir !== this.pd || T > this.t)) { this.t = T + (dir !== this.pd ? 360 : 110); this.anda(m, ...SETA[dir]); } this.pd = dir; const f = document.activeElement, I = this.g.input.pb;
    if (a || (st && m.id === 'title')) { I[0] = true; this.carrega(m.contains(f) && !st ? f : this.principal(m)); } else if (b) { I[1] = true; this.fecha(m); }
  }
}
