// Qual é a vista de agora, escrita onde se vê: no computador ao pé do conta-quilómetros, no telemóvel por baixo do botão da câmara.
// Lê-se bem uns segundos depois de entrar no carro ou de mudar, e depois fica só um sinal apagado
const NOMES = ['Vista perto', 'Vista longe'], e = {}; let m = -1, t = 0, tq = '';
export function vistas(g, dt) {
  const p = g.player, v = p.car, on = !!v && !v.leva && !g.cut, k = on ? p.cam.mode : -1; e.c ??= document.querySelector('#vis') || 0; e.b ??= document.querySelector('#touch .so-vista') || 0;
  if (e.c && e.c.hidden === on) e.c.hidden = !on; if (k !== m) { const era = m; m = k; if (!on) { e.b?.classList?.remove('diz'); return; } const n = NOMES[k] || (v.boat || v.voa || v.assento ? 'Vista de dentro' : 'Ao volante'); t = era < 0 ? 7 : 3.2;
    if (e.c) { const q = g.input.cm.diz('KeyC'); if (q !== tq) { tq = q; e.c.firstChild.textContent = q; } e.c.lastChild.textContent = n; e.c.classList.remove('novo'); void e.c.offsetWidth; e.c.classList.add('novo'); } if (e.b) { e.b.setAttribute('aria-label', era < 0 ? 'Mudar a vista' : n); e.b.classList.add('diz'); t = era < 0 ? 4 : 1.8; } }
  if (t > 0 && (t -= dt) <= 0) { e.c && e.c.classList.remove('novo'); e.b && e.b.classList.remove('diz'); }
}
