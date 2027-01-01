// «Passos»: a missão, o turno ou o serviço que se tem em mãos, ponto por ponto. O que já se fez leva um visto, o que se faz agora diz o que é preciso e
// aonde ir, e o que falta aparece pelo nome. Abre-se com um toque no cartão do objectivo ou, no computador, com a tecla que lá está escrita.
import { el } from './nucleo.js';
import { roteiro } from './roteiros.js';
import { diz } from './missoes/etapas.js';
import { longe } from './rumo.js';
const { hypot } = Math, CSS = `.passos{width:min(600px,calc(100vw - 28px))}.passos .corpo{display:flex;flex-direction:column;gap:2px}.passos .pt{display:flex;gap:13px;align-items:flex-start;flex:none;padding:8px 12px;border-radius:13px;position:relative}.passos .pt>i{flex:none;width:28px;height:28px;border-radius:50%;border:2px solid rgba(247,241,227,.42);font:800 15px/24px var(--ui);text-align:center;font-style:normal;background:#123443;z-index:1}
.passos .pt:not(:last-child)::before{content:"";position:absolute;left:25px;top:34px;bottom:-12px;width:2px;background:rgba(247,241,227,.28)}.passos .pt.ok>i{background:#1d8a57;border-color:#1d8a57;color:#fff}.passos .pt.ok:not(:last-child)::before{background:#1d8a57}.passos .pt.ja{background:rgba(247,241,227,.13);box-shadow:inset 0 0 0 2px var(--lat2);margin:3px 0;padding:11px 12px 12px}.passos .pt.ja>i{background:var(--lat);border-color:var(--lat);color:#fff}.passos .pt.ja:not(:last-child)::before{top:39px}.passos .pt.fut{opacity:.78}
.passos .pt div{flex:1;min-width:0;padding-top:3px}.passos .pt b{display:block;font:700 18px/1.2 var(--ui)}.passos .pt.ja b{font-size:21px;font-weight:800}.passos .pt p{margin:3px 0 0;font:500 16px/1.32 var(--ui)}.passos .pt.ok p{opacity:.72}.passos .pt .ag{margin-top:8px;padding:8px 11px 9px;border-radius:10px;background:rgba(10,24,34,.5);font-weight:700}.passos .pt .ag small{display:block;font:700 13px/1.1 var(--ui);color:#ffd08a;margin-bottom:3px}
.passos .vai{display:flex;gap:9px;flex-wrap:wrap;margin-top:10px}.passos .vai button{flex:1 1 150px;min-height:46px;padding:5px 12px 7px;border-radius:12px;background:var(--lat);color:#fff;font:800 17px/1.1 var(--ui);text-align:center}.passos .vai button.fraco{background:transparent;box-shadow:inset 0 0 0 2px rgba(247,241,227,.42)}@media (max-height:520px){.passos .pt{padding:5px 10px}.passos .pt b{font-size:16.5px}.passos .pt p{font-size:15px}.passos .pt.ja b{font-size:18.5px}}`;

// O que se tem em mãos: { t, sub, i, L: [[nome, o que se faz]…], m }, ou null
export function emMaos(g) {
  const A = g.avisos, M = g.missions, m = M.run && g.n.m.missoes?.m, P = m?.L && m.q?.passos; if (P?.length > 1) { const i = m.passo || 0; return { t: m.q.t, sub: `Parte ${i + 1} de ${P.length}`, i, L: P.map((s, k) => [s.nome || `Parte ${k + 1}`, diz(m.q, s.nome)]), m }; }
  const v = M.run?.velha, r = A.obQ ? roteiro(A.obR, A.obQ, v) : null; return r && { t: v >= 0 ? M.list[v].t : A.obR || r.nome, sub: `Ponto ${r.i + 1} de ${r.L.length}`, i: r.i, L: r.L };
}
// Devolve o painel, ou null se não há nada a meio (nesse caso abre-se o guia do telemóvel, que diz o que há para fazer)
export function abre(g) {
  const n = g.n, A = g.avisos; if (g.state !== 'play' || g.cut || g.dying || n.falando) return null; if (A.passosH) { A.passosH.fecha(); return null; } if (g.menuOpen) return null;
  if (!emMaos(g)) { const K = n.m.caminho; if (A.obG && K?.id) K.abre(K.id); else n.m.telemovel?.abre?.('fazer'); return null; } n.estilo('passos', CSS);
  const h = A.passosH = n.painel({ titulo: () => emMaos(g)?.t || 'Passos', sub: () => emMaos(g)?.sub || '', classe: 'passos', vivo: true, voltar: 'Continuar', fim: () => { A.passosH = null; }, constroi: c => {
    const q = emMaos(g); if (!q) { c.append(el('p', '', 'Já acabou. Fecha e segue.')); return; }
    q.L.forEach(([nome, d], i) => {
      const k = i < q.i ? 'ok' : i === q.i ? 'ja' : 'fut', e = el('div', 'pt ' + k), D = el('div'); e.append(el('i', '', k === 'ok' ? '✓' : i + 1), D); D.append(el('b', '', nome)); if (d && i <= q.i + 1) D.append(el('p', '', d)); c.append(e); if (k !== 'ja') return; e.setAttribute('aria-current', 'step');
      if (A.obQ) { const a = el('p', 'ag'), G = alvo(g); a.append(el('small', '', G ? `Agora · a ${longe(G.d)}` : 'Agora'), A.obQ); D.append(a); if (G && g.rumo && !g.rumo.on) { const V = el('div', 'vai'), b = el('button', '', 'Mostrar as setas até lá'); b.type = 'button'; b.onclick = () => { g.rumo.liga(); h.fecha(); }; V.append(b); D.append(V); } }
    }); queueMicrotask(() => { const e = c.querySelector('.ja'); if (e && c.scrollHeight > c.clientHeight + 4) c.scrollTop = Math.max(0, e.offsetTop - c.offsetTop - 70); });
  } }); return h;
}
// Onde é o que se faz agora, se houver sítio marcado
function alvo(g) { const k = g.missions.mark, F = g.focus, q = k.visible ? k.position : g.goal && { x: g.goal[0], z: g.goal[1] }; if (!q) return null; const d = hypot(q.x - F.x, q.z - F.z); return d > 12 && { d }; }
