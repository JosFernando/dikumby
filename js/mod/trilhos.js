// Os três caminhos de cada capítulo: honesto, esperto e fora da lei. As missões são dados (js/trilhos/): objetivo, caminhos, etapas e consequências.
// Aqui escolhe-se o caminho, com tempo, ganho e risco à vista; muda-se a meio, com o que isso custa; e guarda-se a etapa em que se vai, para continuar
// noutro dia. Quem corre as etapas é js/mod/missoes.js. Forma de uma missão com caminhos:
// { …missão, objetivo, volta: [falas de quem já começou], caminhos: { honesto | esperto | lei: { nome, txt, tempo, ganho, risco, ajuda?(g) → linha,
//   etapas: [{ nome, prepara?(m), faz(m) }], fim: { r, s, c, kz }, sai: { r, s, txt } } }, acaba?: [etapas comuns], leva?(d, de, para) → o que passa de um caminho para o outro }
import { el } from '../nucleo.js';
const S = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const TIPOS = {
  honesto: { nome: 'Honesto', cor: '#1d8a57', i: S('<path d="M4 20h16M6 20v-7M12 20V8M18 20v-9M3 9l9-5 9 5"/>') },
  esperto: { nome: 'Esperto', cor: '#2f6db0', i: S('<path d="M7.500 12.500 4 9l4-4 4 2 4-2 4 4-3.500 3.500M7.500 12.500l4 4 5-4M9.500 14.500 8 16M11.500 16.500 10 18"/>') },
  lei: { nome: 'Fora da lei', cor: '#c0392b', i: S('<path d="M3 9c5-2 13-2 18 0-1 6-4 8-6 8-1.500 0-2-2-3-2s-1.500 2-3 2c-2 0-5-2-6-8zM7.500 11.500l2 .5M16.500 11.500l-2 .5"/>') },
};
const CSS = `#nmenu .trilhos{width:min(1060px,100%)}#nmenu .trilhos .corpo{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;align-items:stretch}#nmenu .trilho{display:flex;flex-direction:column;gap:7px;padding:14px 14px 13px;border-radius:16px;text-align:left;background:rgba(247,241,227,.09);box-shadow:inset 0 0 0 2px var(--c);font:500 17px/1.28 var(--ui);color:inherit;white-space:normal;min-height:0;height:auto}#nmenu .trilho:hover,#nmenu .trilho:focus-visible{background:rgba(247,241,227,.18)}#nmenu .trilho header{display:flex;align-items:center;gap:9px;margin:0;padding:0}#nmenu .trilho header i{flex:none;width:36px;height:36px;padding:7px;border-radius:11px;background:var(--c);color:#fff}#nmenu .trilho svg{display:block;width:100%;height:100%}#nmenu .trilho header span{font:700 15px/1.1 var(--ui);opacity:.85}#nmenu .trilho>strong{font-size:21px;line-height:1.12}#nmenu .trilho p{margin:0}#nmenu .trilho dl{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;margin:auto 0 0;padding-top:5px;font:600 15.5px/1.25 var(--ui)}#nmenu .trilho dt{opacity:.66}#nmenu .trilho dd{margin:0}#nmenu .trilho small{font:600 14.5px/1.25 var(--ui);color:#ffd9bd}#nmenu .trilho em{align-self:flex-start;font:800 14px/1 var(--ui);font-style:normal;padding:5px 9px;border-radius:99px;background:var(--c);color:#fff}
@media(max-height:480px){#nmenu .trilhos .corpo{gap:8px}#nmenu .trilho{gap:4px;padding:9px 10px 8px;font-size:13.5px;line-height:1.22;border-radius:13px}#nmenu .trilho header i{width:26px;height:26px;padding:5px;border-radius:8px}#nmenu .trilho header span{font-size:12.5px}#nmenu .trilho>strong{font-size:16px}#nmenu .trilho dl{font-size:12.5px;gap:1px 8px}#nmenu .trilho small{font-size:12px}#nmenu .trilho em{font-size:12px;padding:3px 7px}}@media(max-width:620px){#nmenu .trilhos .corpo{grid-template-columns:1fr}}`;
const ORDEM = ['honesto', 'esperto', 'lei'], simples = d => Object.fromEntries(Object.entries(d || {}).filter(([k, v]) => /^[\w-]{1,24}$/.test(k) && (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'boolean' || typeof v === 'string' && v.length < 200)).slice(0, 40));
// O aviso que faz uma missão largar um caminho e entrar noutro
export class Muda extends Error { constructor(c, i = 0) { super('muda'); this.muda = { c, i }; } }

let T0 = null;
// Uma missão com caminhos passa a ter as etapas do caminho escolhido
export const comCaminhos = q => Object.defineProperty(q, 'passos', { get: () => (T0 ? T0.passos(q) : []) });

export default class Trilhos {
  constructor(g) { const n = g.n; T0 = this; this.g = g; this.n = n; this.E = {}; this.vaiPara = null; n.estilo('trilhos', CSS); }
  // { c: caminho, i: etapa, d: dados, p: o que já se pagou, v: caminhos por onde já se passou, f: 1 quando acabou }
  estado(id) { return this.E[id]; }
  caminho(id) { return this.E[id]?.c; }
  aMeio(id) { const e = this.E[id]; return !!e && !e.f; }
  // As etapas do caminho em que se vai
  passos(q) { const c = this.E[q.id]?.c || ORDEM.find(k => q.caminhos[k]); return (q._p ||= {})[c] ||= [...q.caminhos[c].etapas, ...(q.acaba || [])]; }
  // Chamado por quem corre a missão, à entrada de cada etapa
  etapa(q, m, i) { const e = this.E[q.id]; if (!e) return; e.i = i; e.d = simples(m.d); this.g.save(); }
  // Dinheiro que se recebe a meio: uma vez por etapa, mesmo que se recomece
  paga(q, chave, kz, motivo) { const e = this.E[q.id], P = e ? e.p ||= {} : {}; if (P[chave]) return 0; const v = this.n.ganho(kz); P[chave] = v || 1; this.n.recebe(v, motivo); return v; }
  // Quanto já se juntou nesta missão, por qualquer dos caminhos
  junto(id) { return Object.values(this.E[id]?.p || {}).reduce((s, v) => s + (+v || 0), 0); }
  virou(erro) { const v = erro?.muda || this.vaiPara; this.vaiPara = null; return v || null; }
  // Acabou: contam-se as consequências do caminho por onde se acabou
  acabou(q) { const e = this.E[q.id] ||= { c: 'honesto' }, f = q.caminhos[e.c].fim || {}; e.f = 1; e.i = 0; e.d = {}; delete e.p; this.n.m.missoes.esc['c-' + q.id] = e.c; this.n.m.fama?.muda(typeof f === 'function' ? f(this.g) : f); }
  // Largar um caminho a meio custa qualquer coisa
  larga(q) { const e = this.E[q.id], s = e && e.i > 0 && q.caminhos[e.c]?.sai; if (!s) return; this.n.m.fama?.muda({ r: s.r || 0, s: s.s || 0 }); if (s.txt) this.g.hud.toast(s.txt, 'alerta'); }
  async comeca(L, q, c, i = 0, d) {
    const e = this.E[q.id], M = this.n.m.missoes; if (e && !e.f && e.c === c && d === undefined) { if (e.i >= this.passos(q).length) { e.i = 0; e.d = {}; } return M.corre(L, q, e.i, e.d); } const v = e && !e.f ? [...new Set([...(e.v || [e.c]), c])] : [c], antes = e && !e.f ? { ...e.d } : {}; if (e && !e.f && e.c !== c) this.larga(q);
    const dados = simples({ ...(q.leva ? q.leva({ ...antes, ...d }, e?.c, c) : {}), ...(i > 0 ? d : {}) }); this.E[q.id] = { c, i, d: dados, p: e && !e.f ? e.p : undefined, v }; this.g.save(); return M.corre(L, q, i, dados);
  }
  // A missão mandou mudar, ou quem joga quis
  async troca(L, q, v, d) { await this.n.espera(0.3); for (let i = 0; i < 60 && (this.g.dying || this.g.missions.run); i++) await this.n.espera(0.3); return this.comeca(L, q, v.c, v.i || 0, d || {}); }

  // ---------- Escolher ----------
  // Devolve o caminho escolhido, ou nada
  escolhe(q, meio) {
    const g = this.g, n = this.n, e = this.aMeio(q.id) ? this.E[q.id] : null; let r = null; const h = n.painel({
      titulo: q.objetivo || q.t, sub: e ? 'Podes mudar de caminho. O que deixas a meio tem um custo.' : 'Três caminhos. Todos lá chegam, e nenhum é o certo.', classe: 'trilhos', voltar: meio ? 'Continuar como ia' : 'Agora não',
      constroi: c => { for (const k of ORDEM) { const p = q.caminhos[k]; if (!p) continue; const T = TIPOS[k], b = el('button', 'trilho'), H = el('header'), I = el('i'), D = el('dl'), meu = e?.c === k; b.type = 'button'; b.dataset.trilho = k; b.style.setProperty('--c', T.cor); I.innerHTML = T.i; H.append(I, el('span', '', T.nome)); b.append(H, el('strong', '', p.nome), el('p', '', p.txt)); for (const [a, v] of [['Tempo', p.tempo], ['Ganho', p.ganho], ['Risco', p.risco]]) D.append(el('dt', '', a), el('dd', '', v)); b.append(D); const aj = p.ajuda?.(g); if (aj) b.append(el('small', '', aj)); if (meu) { const L = this.passos(q); b.append(el('em', '', `Etapa ${Math.min(e.i + 1, L.length)} de ${L.length}`)); } else if (e?.i > 0) { const s = q.caminhos[e.c].sai || {}; b.append(el('small', '', `Mudar agora: ${s.r ? `${s.r > 0 ? '+' : '−'}${Math.abs(s.r)} respeito` : 'sem custo'}`)); } b.onclick = () => { r = k; h.fecha(); }; c.append(b); } },
    }); return h.espera.then(() => r);
  }
  // Quem dá a missão já falou: mostra os caminhos e começa
  async abre(L, q) { const c = await this.escolhe(q); if (c) return this.comeca(L, q, c); }
  // A meio da missão, pelo telemóvel
  async mudaAMeio() { const M = this.n.m.missoes, m = M.m, q = m?.q; if (!q?.caminhos) return; const c = await this.escolhe(q, true); if (!c || c === this.E[q.id]?.c || M.m !== m) return; this.vaiPara = { c, i: 0 }; /* a meio de um corte ou de uma fala não há espera para interromper: insiste até a missão largar */ for (let k = 0; k < 300 && M.m === m && this.vaiPara; k++) { this.g.missions.fail(''); await this.n.espera(0.1); } if (this.vaiPara) this.vaiPara = null; }
  // Para o guia: em que caminho e etapa se vai
  resumo(q) { const e = this.E[q.id]; if (!e || e.f) return null; const L = this.passos(q), T = TIPOS[e.c]; return { nome: T.nome, cor: T.cor, i: e.i, n: L.length, t: L[e.i]?.nome || '', etapas: L.map((s, k) => ({ t: s.nome, ok: k < e.i, ja: k === e.i })) }; }

  guarda() { const o = {}; for (const id in this.E) { const e = this.E[id]; o[id] = { c: e.c, i: e.i | 0, d: simples(e.d), ...(e.p && { p: simples(e.p) }), ...(e.v && { v: e.v }), ...(e.f && { f: 1 }) }; } return Object.keys(o).length ? o : undefined; }
  carrega(o) { this.E = {}; this.vaiPara = null; for (const id in o && typeof o === 'object' ? o : {}) { const e = o[id]; if (!/^[\w-]{1,24}$/.test(id) || !e || !ORDEM.includes(e.c)) continue; this.E[id] = { c: e.c, i: Math.max(0, Math.min(20, e.i | 0)), d: simples(e.d), p: e.p ? simples(e.p) : undefined, v: Array.isArray(e.v) ? e.v.filter(k => ORDEM.includes(k)) : undefined, ...(e.f && { f: 1 }) }; } }
}
