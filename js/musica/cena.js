// Banda sonora: o que se ouve no menu, a fugir da polícia, numa corrida, num assalto, ao nascer do sol e de noite.
// Só existe para os momentos que tenham música gravada. Nos momentos fortes a rádio do carro cala-se; nos outros é ela quem manda.
import { cena } from './discos.js';
const FORTE = { corrida: 1, assalto: 1 }, VOL = { menu: 0.55, fuga: 0.75, corrida: 0.8, assalto: 0.7, nascer: 0.5, noite: 0.4 };
export class Cena {
  constructor(M) { this.M = M; this.g = M.g; this.uso = null; this.quer = null; this.tq = 0; this.t = 0; this.v = 0; this.tk = null; this.i = {}; this.nada = !['menu', 'fuga', 'corrida', 'assalto', 'nascer', 'noite'].some(u => cena(u).length); this.pausa = {}; }
  get forte() { return !!this.tk && !!FORTE[this.uso] && !this.larguei; }
  // Quem mexe na rádio a meio de um momento forte quer ouvi-la: a banda sonora dá-lhe lugar até esse momento acabar
  larga() { if (this.forte) this.larguei = this.uso; }
  escolhe() {
    const g = this.g, M = this.M, n = g.n, h = g.sky?.hour ?? 12; if (g.state === 'menu') return 'menu'; if (g.state !== 'play' || g.paused || M.A.som?.cena === false) return null; if (n.m.corridas?.prova || n.m.autodromo?.maq?.prova) return 'corrida'; const q = n.m.missoes?.m?.q; if (q && /^assalto/.test(q.id || '')) return 'assalto'; if (M.modo) return null; const l = g.police?.level || 0;
    if (l >= 2 && !g.police.zona || l >= 2 && this.uso === 'fuga') return 'fuga'; if (n.dentro || (M.ligadas || []).some(c => c.v > 0.12)) return null; if (h > 5.4 && h < 6.9) return 'nascer'; if (h > 20.5 || h < 3.5) return 'noite'; return null;
  }
  // Uma faixa calma toca uma vez e depois deixa ouvir a cidade
  pode(u) { if (!u || !cena(u).length || this.larguei === u) return false; return !(this.g.time < (this.pausa[u] || 0)); }
  anda(dt) {
    if (this.nada) return; const M = this.M, A = M.A, tk = this.tk; if ((this.t -= dt) < 0) { this.t = 0.4; const u = this.escolhe(); if (this.larguei && u !== this.larguei) this.larguei = null; const q = this.pode(u) ? u : null; if (q !== this.quer) { this.quer = q; this.tq = q && !FORTE[q] && q !== 'fuga' ? 2.5 : 0.4; } }
    if (this.quer !== this.uso && (this.tq -= dt) < 0) { if (tk) { M.solta(tk, this.uso === 'menu' ? 1.2 : 2); this.tk = null; } this.uso = this.quer; }
    if (this.uso && !this.tk && A.ok && !(M.agora() < this.mau)) { const L = cena(this.uso), k = this.i[this.uso] = (this.i[this.uso] ?? Math.floor(Math.random() * L.length) - 1) + 1; if (M.cabe()) { this.tk = M.cria(L[k % L.length], A.fones, { inicio: 0 }); this.tk.cena = 1; this.uv = -1; } }
    const c = this.tk; if (!c) return; if (c.perdeu) { M.solta(c, 0); this.tk = null; this.mau = M.agora() + 30; return; } if (c.acabou && !c.morto) { c.morto = true; this.tk = null; if (!FORTE[this.uso] && this.uso !== 'fuga' && this.uso !== 'menu') this.pausa[this.uso] = this.g.time + 420; return; }
    const v = this.uso === this.quer ? (VOL[this.uso] || 0.6) * (this.g.n.falando || this.g.cut ? 0.45 : 1) : 0; if (v !== this.uv) { this.uv = v; c.volume(v, 0.5); }
  }
}
