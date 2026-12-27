// Opiniões de quem joga: estrelas, o que melhorar, o que acrescentar, erros. Abre-se no menu inicial, na Pausa e no telemóvel.
// Na internet seguem para quem faz o jogo, que as lê no seu painel; na cópia que corre no computador ficam no ficheiro opinioes.txt da
// pasta do jogo. Sem rede guardam-se e seguem mais tarde. Há também as ideias da malta: as que foram a votos, para cada um dizer quais quer.
import { el } from '../nucleo.js';
import { em24, escala, fundo } from '../telefone/aspecto.js';
import { SITIO_VIVO, pede, versao } from '../pulso.js';
import { TEL } from '../versao.js';
const $ = s => document.querySelector(s), FILA = 'dikumby-opinioes', MAX = 500, LOCAL = !SITIO_VIVO && location.protocol === 'http:';
const TIPOS = [['melhorar', 'Melhorar', 'O que está mal, ou podia ser melhor?'], ['acrescentar', 'Acrescentar', 'O que falta nesta Luanda? Um bairro, um carro, uma missão…'], ['erro', 'Contar um erro', 'O que aconteceu? Onde estavas?'], ['elogio', 'Elogiar', 'Do que gostaste mais?']], NOTA = ['', 'Não gostei', 'Fraco', 'Está bom', 'Gosto muito', 'É o meu jogo'];
const CSS = `
#nmenu .sheet.opi{width:min(720px,100%)}.opi button.activo{background:var(--foam);color:var(--ink)}#nmenu .opi>nav .go{background:rgba(247,241,227,.18)}.opi .abas{display:flex;gap:6px;margin-bottom:12px}.opi .abas button{flex:1;min-height:42px;padding:4px 12px;font-size:18px;text-align:center}
.opi .estrelas{display:flex;align-items:center;gap:2px}.opi .estrelas button{min-height:0;width:52px;height:52px;padding:0;background:none;box-shadow:none;font-size:0;color:rgba(247,241,227,.34)}.opi .estrelas svg{width:42px;height:42px;fill:currentColor}.opi .estrelas button.cheia{color:#ffc93c}.opi .estrelas button:hover svg{transform:scale(1.08)}.opi .estrelas span{margin-left:12px;font-weight:700;font-size:19px}
.opi h3{margin:12px 0 6px;font:400 21px/1.1 var(--sign);color:#ffc9a6}.opi h3:first-child{margin-top:0}.opi .tipos{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.opi .tipos button{min-height:42px;padding:4px 8px;font-size:18px;text-align:center}
.opi textarea{display:block;box-sizing:border-box;width:100%;min-height:104px;margin-top:9px;padding:11px 14px;border:0;border-radius:8px;resize:none;background:#0a3040;color:inherit;font:600 19px/1.35 var(--ui);-webkit-user-select:text;user-select:text}.opi textarea::placeholder{color:rgba(247,241,227,.62)}
.opi .assina{min-height:0;margin:10px 0 0;font-size:18px}#nmenu .opi>nav{display:flex;align-items:center;flex-wrap:nowrap;gap:16px}#nmenu .opi>nav .manda{flex:none;min-width:150px;background:var(--lat);text-align:center}.opi .miudo{flex:1;margin:0;font-size:16px;line-height:1.25;opacity:.86}
.opi .ideia{display:flex;align-items:center;gap:14px;padding:11px 0;border-top:1px solid rgba(247,241,227,.16)}.opi .ideia:first-of-type{border-top:0}.opi .ideia p{flex:1;margin:0;font-weight:600;font-size:19px;line-height:1.25}.opi .ideia small{display:block;margin-top:2px;font-size:16px;opacity:.86}.opi .ideia button{flex:none;min-height:42px;min-width:132px;padding:4px 14px;font-size:18px;text-align:center}.opi .ideia em{flex:none;min-width:132px;font-style:normal;font-weight:700;font-size:17px;text-align:center;color:#ffc9a6}
.opi .obrigado{padding:20px 0 6px;text-align:center}.opi .obrigado strong{display:block;font:400 32px/1.1 var(--sign)}.opi .obrigado p{margin:10px auto 18px;max-width:46ch;font-size:19px;line-height:1.35}.opi .obrigado button{text-align:center}
.toque .opi .abas{position:absolute;top:9px;left:180px;right:74px;margin:0}.toque .opi .nota{display:flex;align-items:center;flex-wrap:wrap;column-gap:18px}.toque .opi .nota h3{margin:0}.toque .opi .nota+h3{display:none}.toque .opi .estrelas button{width:44px;height:42px}.toque .opi .estrelas svg{width:33px;height:33px}.toque .opi .estrelas span{font-size:17px}.toque .opi .tipos{margin-top:6px}.toque .opi textarea{min-height:88px;padding:8px 12px;font-size:16px}.toque .opi .tipos button,.toque .opi .abas button,.toque .opi .ideia button{min-height:40px;font-size:16px}.toque .opi h3{margin:8px 0 4px;font-size:18px}.toque .opi .assina,.toque .opi .ideia p{font-size:16px}.toque .opi .assina{margin-top:4px}.toque #nmenu .opi>nav{margin-top:8px}.toque .opi .miudo{font-size:13.500px}.toque .opi .ideia{padding:7px 0}`;
const ESTRELA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.600.9-4.800 4.600 1.200 6.500L12 17.500l-5.900 3.100 1.200-6.500L2.500 9.500l6.600-.9z"/></svg>';
const icone = em24((c, t) => { fundo(c, t, '#e0a128', '#b4621a'); escala(c, t); c.fillStyle = '#f7f1e3'; c.beginPath(); c.roundRect?.(3.5, 4, 17, 12.5, 3); c.fill(); c.beginPath(); c.moveTo(7, 15); c.lineTo(6.5, 20.5); c.lineTo(12.5, 16); c.fill(); c.fillStyle = '#b4621a'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 1.75 : 4.1; c.lineTo(12 + Math.cos(a) * r, 10.4 + Math.sin(a) * r); } c.fill(); });

export default class Opiniao {
  constructor(g) {
    this.g = g; this.zera(); const n = g.n; n.estilo('opi', CSS); n.app({ id: 'opinioes', nome: 'Opiniões', ordem: 61, icone, directo: () => { n.m.telemovel?.fecha(); this.abre(); } });
    for (const [id, antes] of [['#topin', null], ['#popin', '#pause']]) { const b = $(id); if (b) b.onclick = () => { if (antes) $(antes).hidden = true; this.abre(); }; } setTimeout(() => this.segue(), 6000); setInterval(() => { if (!document.hidden) this.segue(); }, 90000);
  }
  zera() { this.d = { e: 0, k: 'melhorar', x: '', nome: false }; this.foi = null; }
  abre(aba = 'dar') { const g = this.g; if (this.h || g.cut || g.dying) return null; this.aba = aba; this.foi = null; if (SITIO_VIVO) this.traz(); return this.h = g.n.painel({ titulo: 'Opiniões', classe: 'opi', constroi: (c, h) => this.pinta(c, h), fim: () => { this.h = null; } }); }
  pinta(c, h) {
    for (const e of h.nav.querySelectorAll('.manda,.miudo')) e.remove();
    if (SITIO_VIVO) { const A = el('div', 'abas'); for (const [k, t] of [['dar', 'A minha opinião'], ['ideias', 'Ideias da malta']]) { const b = el('button', this.aba === k ? 'activo' : '', t); b.type = 'button'; b.setAttribute('aria-pressed', this.aba === k); b.onclick = () => { this.aba = k; if (k === 'ideias') this.traz(); h.refaz(); }; A.append(b); } c.append(A); }
    if (this.aba === 'ideias') this.ideias(c, h); else if (this.foi) this.obrigado(c, h); else this.formulario(c, h);
  }
  formulario(c, h) {
    const g = this.g, d = this.d, E = el('div', 'estrelas'), diz = el('span'), pinta = () => { [...E.querySelectorAll('button')].forEach((b, i) => { b.classList.toggle('cheia', i < d.e); b.setAttribute('aria-pressed', i + 1 === d.e); }); diz.textContent = NOTA[d.e]; manda.disabled = !d.e && !d.x.trim(); }, manda = el('button', 'go manda', 'Enviar'), N = el('div', 'nota'); manda.type = 'button';
    for (let i = 1; i < 6; i++) { const b = el('button'); b.type = 'button'; b.innerHTML = ESTRELA; b.setAttribute('aria-label', i === 1 ? '1 estrela' : i + ' estrelas'); b.onclick = () => { d.e = d.e === i ? 0 : i; pinta(); g.audio.ui?.(0); }; E.append(b); } E.append(diz);
    const T = el('div', 'tipos'), X = el('textarea'); X.maxLength = MAX; X.rows = 4; X.value = d.x; X.setAttribute('aria-label', 'O que queres dizer'); X.oninput = () => { d.x = X.value; pinta(); }; for (const [k, t, p] of TIPOS) { const b = el('button', d.k === k ? 'activo' : '', t); b.type = 'button'; b.setAttribute('aria-pressed', d.k === k); if (d.k === k) X.placeholder = p; b.onclick = () => { d.k = k; [...T.children].forEach(q => { q.classList.toggle('activo', q === b); q.setAttribute('aria-pressed', q === b); }); X.placeholder = p; }; T.append(b); }
    const nome = g.n.nome?.(), L = el('label', 'assina', `Assinar como ${nome}`), i = el('input'); i.type = 'checkbox'; i.checked = d.nome; i.onchange = () => { d.nome = i.checked; }; L.append(i); manda.onclick = async () => { manda.disabled = true; manda.textContent = 'A enviar…'; this.foi = await this.envia(); if (this.h === h) h.refaz(); };
    N.append(el('h3', '', 'Quantas estrelas dás ao jogo?'), E); c.append(N, el('h3', '', 'O que queres dizer a quem o faz?'), T, X); if (nome) c.append(L); h.nav.append(el('p', 'miudo', 'Vai também a versão do jogo, o sítio da cidade e o tipo de aparelho. Não escrevas números de telefone nem outros dados teus.'), manda); pinta();
  }
  obrigado(c, h) {
    const o = el('div', 'obrigado'), b = el('button', 'go', SITIO_VIVO ? 'Ver as ideias da malta' : 'Escrever outra'); b.type = 'button'; b.onclick = () => { if (SITIO_VIVO) { this.aba = 'ideias'; this.traz(); } this.foi = null; h.refaz(); }; o.append(el('strong', '', this.foi === 'devagar' ? 'Calma aí' : 'Obrigado'), el('p', '', { foi: 'A tua opinião chegou a quem faz o jogo.', local: 'Ficou no ficheiro opinioes.txt, na pasta do jogo.', fila: 'Sem ligação. Fica guardada e segue assim que houver.', devagar: 'Já mandaste várias. O que escreveste fica aqui: tenta daqui a uma hora.' }[this.foi]), b); c.append(o);
  }
  // ---------- Enviar ----------
  async envia() {
    const g = this.g, d = this.d, P = g.pulso, o = { e: d.e, k: d.k, x: d.x.trim().slice(0, MAX), q: g.qname, ...(d.nome && { n: g.n.nome?.() }), ...(P?.qt > 4 && { f: Math.round(P.q / P.qt) }), ...(g.state === 'play' && { l: g.rede.lugar(g.focus.x, g.focus.z) }) }, r = await this.manda(o); if (r === 'devagar') return r; if (r !== 'foi' && r !== 'local') this.guardaFila([...this.fila(), o].slice(-5)); this.zera(); return r === 'nao' ? 'fila' : r;
  }
  async manda(o) { if (SITIO_VIVO) { const r = await pede('opiniao', o); return r?.ok ? 'foi' : r?.n === 429 ? 'devagar' : r?.n === 400 ? 'foi' : 'nao'; } if (!LOCAL) return 'nao'; try { const r = await fetch('/opiniao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...o, d: TEL ? 't' : 'p', v: versao }) }); return r.ok ? 'local' : 'nao'; } catch { return 'nao'; } }
  fila() { try { const L = JSON.parse(localStorage.getItem(FILA) || '[]'); return Array.isArray(L) ? L.slice(0, 5) : []; } catch { return []; } }
  guardaFila(L) { try { if (L.length) localStorage.setItem(FILA, JSON.stringify(L)); else localStorage.removeItem(FILA); } catch { /* sem armazenamento */ } }
  // As que ficaram à espera de rede seguem uma de cada vez
  async segue() { const L = this.fila(); if (!L.length || (!SITIO_VIVO && !LOCAL) || navigator.onLine === false) return; const r = await this.manda(L[0]); if (r === 'foi' || r === 'local') this.guardaFila(this.fila().slice(1)); }
  // ---------- Ideias da malta ----------
  async traz() { const r = await pede('ideias', {}); if (Array.isArray(r?.L)) { this.L = r.L.filter(y => typeof y?.x === 'string'); this.falhou = false; } else this.falhou = true; if (this.h && this.aba === 'ideias') this.h.refaz(); }
  ideias(c, h) {
    const L = this.L; if (!L) { c.append(el('p', '', this.falhou ? 'Não consegui trazer as ideias. Vê a ligação e volta a abrir.' : 'A trazer as ideias…')); return; } if (!L.length) { c.append(el('p', '', 'Ainda não há ideias em votação. As melhores aparecem aqui.')); return; }
    for (const y of L) { const D = el('div', 'ideia'), p = el('p', '', y.x); p.append(el('small', '', `${y.n | 0} ${y.n === 1 ? 'pessoa quer' : 'pessoas querem'}${y.s === 1 ? ' · já está a ser feito' : ''}`)); D.append(p); if (y.s === 2) D.append(el('em', '', 'Já está no jogo')); else if (y.eu) D.append(el('em', '', 'Também queres')); else { const b = el('button', 'go', 'Também quero'); b.type = 'button'; b.onclick = async () => { b.disabled = true; const r = await pede('voto', { v: y.i }); if (r?.ok) { y.eu = true; y.n = Math.max(r.q | 0, y.n | 0); this.g.audio.success?.(); } if (this.h === h) h.refaz(); }; D.append(b); } c.append(D); }
  }
}
