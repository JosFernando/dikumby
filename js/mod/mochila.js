// A mochila: tudo o que se leva, à vista e à mão. H a pé; no telemóvel, o botão da fila de cima. No ecrã vê-se sempre quantas coisas lá vão. O desenho e a cena só se carregam na primeira vez que se abre (js/mochila/aberta.js).
import { el } from '../nucleo.js';
import { icone, veste } from '../icones.js';
const CSS = `#saco{position:absolute;right:22px;bottom:22px;display:flex;align-items:center;gap:7px;padding:5px 11px 5px 8px;border-radius:12px;background:rgba(14,20,24,.62);font-variant-numeric:tabular-nums;transition:transform .18s,background .18s}#saco .ic{width:34px;height:34px;display:block}#saco b{font-size:25px;line-height:1;font-weight:800;min-width:14px;text-align:center}#saco kbd{font:800 14px var(--ui);background:var(--salt);color:var(--ink);text-shadow:none;border-radius:3px;padding:1px 7px}
#saco.nada b{display:none}#saco.mais,#touch .cima .saco.mais{transform:scale(1.16);background:var(--lat)}#hud:has(#saco:not([hidden])) #arma{bottom:82px}.menu #saco,.plano #saco,.cena #saco{visibility:hidden}.cine #saco{opacity:0}
#touch .cima .saco[data-n]::after{background:var(--salt);color:var(--ink)}`;
export default class Mochila {
  constructor(g) { this.g = g; this.A = null; this.a = null; this.n0 = -1; this.t = 0; const n = g.n; n.estilo('saco', CSS); if (g.tel) { const b = this.e = el('button', 'saco so-saco'); b.type = 'button'; b.dataset.k = 'KeyH'; veste(b, 'mochila', 'Mochila'); document.querySelector('#touch .cima')?.prepend(b); } else { const e = this.e = el('div'); e.id = 'saco'; e.hidden = true; e.innerHTML = icone('mochila'); this.q = el('b'); e.append(this.q, el('kbd', '', 'H')); document.querySelector('#hud')?.append(e); } }
  // O que se vê no ecrã. Quando entra uma coisa nova, a mochila dá um salto
  mostra(dt) {
    const g = this.g, e = this.e, p = g.player; if (!e) return; this.t -= dt; if (this.mT > 0 && (this.mT -= dt) <= 0) e.classList.remove('mais'); if (this.t > 0) return; this.t = 0.25; if (!g.tel) e.hidden = !!p.car || p.st !== 'foot' || p.swim || !!this.a?.h; const k = this.conta(); if (k === this.n0) return; if (k > this.n0 && this.n0 >= 0) { e.classList.add('mais'); this.mT = 0.7; } this.n0 = k; if (g.tel) { if (k) e.dataset.n = k > 99 ? '99' : k; else delete e.dataset.n; } else { this.q.textContent = k; e.classList.toggle('nada', !k); }
  }
  // Quantas coisas lá vão, sem contar as armas
  conta() { const M = this.g.n.m.lojas?.mochila || {}; let k = 0; for (const id in M) k += M[id]; for (const q of this.g.n.m.roubos?.leva?.() || []) k += q.n; return k; }
  async abre(id) {
    const g = this.g, n = g.n; if (this.a?.h) { this.a.fecha(); return; } if (this.vem || g.menuOpen || g.cut || g.dying || n.falando?.vira || !n.livre()) return; const p = g.player; if (p.car || p.st !== 'foot' || p.swim) return;
    if (!this.A) { this.vem = true; try { this.A = (await import('../mochila/aberta.js')).Aberta; } catch { g.hud.toast('Sem rede. Tenta outra vez.', 'alerta'); return; } finally { this.vem = false; } if (g.menuOpen || p.car) return; }
    if (this.a) this.a.larga(); this.a = new this.A(g, () => { this.a = null; }, id);
  }
  antes(dt) { const I = this.g.input; if (I.hit.KeyH && !this.g.player.car) { I.hit.KeyH = 0; this.abre(); } this.a?.antes(dt); }
  update(dt) { this.a?.passo(dt); this.mostra(dt); }
}
