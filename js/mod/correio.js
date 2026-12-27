// Recados e prendas de quem gere o jogo, e as respostas às opiniões. Chegam pela ligação da cidade ou ficam guardados no sítio até se abrir
// o jogo outra vez. Mostram-se um de cada vez, em letra grande no cimo do ecrã (js/anuncio.js), quando não se está a meio de nada, e ficam no
// telemóvel, na conversa «Dikumby».
import { SITIO_VIVO, pede } from '../pulso.js';
import { clamp, fmtKz } from '../util.js';
const GUARDA = 'dikumby-recados', texto = (t, n) => typeof t === 'string' ? t.replace(/[\p{C}\u2028\u2029]/gu, ' ').trim().slice(0, n) : '';

export default class {
  constructor(g) { this.g = g; this.fila = []; this.t = 4; this.vistos = []; try { const L = JSON.parse(localStorage.getItem(GUARDA)); if (Array.isArray(L)) this.vistos = L.filter(i => typeof i === 'string').slice(-60); } catch { /* sem armazenamento: vale só para esta visita */ } }
  // o: { i, t ou k: 'recado' | 'prenda', txt, kz, sobre }. O mesmo recado pode chegar pelos dois lados: conta uma vez
  chega(o) { const i = texto(o?.i, 24); if (!i || this.vistos.includes(i) || this.fila.some(q => q.i === i) || this.fila.length > 12) return; this.fila.push({ i, txt: texto(o.txt, 200), kz: (o.k || o.t) === 'prenda' ? clamp(Math.round(+o.kz) || 0, 0, 100000) : 0, sobre: texto(o.sobre, 90) }); }
  caixa(L) { if (Array.isArray(L)) for (const o of L.slice(0, 6)) this.chega(o); }
  update(dt) {
    if (!this.fila.length || (this.t -= dt) > 0) return; const g = this.g, n = g.n, N = g.avisos?.anuncio; if (g.state !== 'play' || g.cut || g.dying || n.falando || g.menuOpen || (N && !N.livre)) { this.t = 0.5; return; } const o = this.fila.shift(); this.t = 1;
    this.vistos = [...this.vistos, o.i].slice(-60); try { localStorage.setItem(GUARDA, JSON.stringify(this.vistos)); } catch { /* idem */ } if (o.kz) { n.recebe(o.kz, '', true); g.save?.(); }
    const t = o.txt || (o.kz ? 'Uma prenda para ti. Bom jogo!' : ''), L = [o.sobre && `Sobre «${o.sobre}»`, o.kz ? `${t}${/[.!?…]$/.test(t) ? '' : '.'} Recebeste ${fmtKz(o.kz)}.` : t].filter(Boolean); n.m.telemovel?.mensagem({ de: 'Dikumby', id: 'dikumby', letra: 'D', cor: '#d9531e', txt: L, calado: !!N }); N?.poe({ t: o.kz ? 'Uma prenda para ti' : o.sobre ? 'Resposta do Dikumby' : 'Aviso do Dikumby', txt: L.join(' ').replace(/([^.!?…])$/, '$1.'), i: o.kz ? 'saco' : 'aviso', som: () => g.audio.success?.() }); if (SITIO_VIVO) pede('recebi', { I: [o.i] });
  }
}
