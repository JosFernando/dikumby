// A mochila: tudo o que se leva, à vista e à mão. H a pé; no telemóvel, «Mais». O desenho e a cena só se carregam na primeira vez que se abre (js/mochila/aberta.js).
export default class Mochila {
  constructor(g) { this.g = g; this.A = null; this.a = null; }
  // Quantas coisas lá vão, sem contar as armas
  conta() { const M = this.g.n.m.lojas?.mochila || {}; let k = 0; for (const id in M) k += M[id]; for (const q of this.g.n.m.roubos?.leva?.() || []) k += q.n; return k; }
  async abre(id) {
    const g = this.g, n = g.n; if (this.a?.h) { this.a.fecha(); return; } if (this.vem || g.menuOpen || g.cut || g.dying || n.falando?.vira || !n.livre()) return; const p = g.player; if (p.car || p.st !== 'foot' || p.swim) return;
    if (!this.A) { this.vem = true; try { this.A = (await import('../mochila/aberta.js')).Aberta; } catch { g.hud.toast('Sem rede. Tenta outra vez.', 'alerta'); return; } finally { this.vem = false; } if (g.menuOpen || p.car) return; }
    if (this.a) this.a.larga(); this.a = new this.A(g, () => { this.a = null; }, id);
  }
  antes(dt) { const I = this.g.input; if (I.hit.KeyH && !this.g.player.car) { I.hit.KeyH = 0; this.abre(); } this.a?.antes(dt); }
  update(dt) { this.a?.passo(dt); }
}
