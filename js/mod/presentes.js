// Quem está na cidade contigo. No computador há um quadro pequeno por baixo do dinheiro, com quem anda por perto, e a tecla K abre a lista
// inteira; no telemóvel, o número de pessoas ao pé do dinheiro é um botão que abre a mesma lista. Daí fala-se, desafia-se ou vai-se ter com alguém.
// Cada jogo manda aos outros uma ficha curta (campo m do estado): a banda, o título, as estrelas de crime, o que está a fazer, o nível e o kumbu.
import { el } from '../nucleo.js';
import { icone } from '../icones.js';
import { le } from '../perfil/aspecto.js';
import { fazendo } from '../rede.js';
import { nomeCidade } from '../nuvem.js';
import { TEL } from '../versao.js';
import { tela } from '../tela.js';
import { fmtKz } from '../util.js';
import { chama } from './ofensiva.js';

const $ = s => document.querySelector(s), { hypot, round, max, min } = Math, gente = n => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`;
const longe = d => d < 9 ? 'aqui ao pé' : d < 950 ? `${max(10, round(d / 10) * 10)} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`;
const CSS = `
#presentes{justify-self:end;width:238px;margin-top:9px;padding:7px 8px 7px 10px;border-radius:12px;background:rgba(13,34,44,.93);text-align:left;text-shadow:none}#presentes[hidden]{display:none}
#presentes header{display:flex;align-items:center;gap:7px;padding:0 2px 5px;font-size:16px;font-weight:700;color:#bdeef4}#presentes header .ic{width:19px;height:19px;flex:none}#presentes header b{flex:1;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#presentes header i{font-style:normal;font-variant-numeric:tabular-nums}
#presentes ol{list-style:none;margin:0;padding:0;display:grid;gap:3px}#presentes li{display:grid;grid-template-columns:28px 1fr auto;align-items:center;gap:8px;min-height:31px;font-size:17px;line-height:1.05;animation:presente .5s ease-out}@keyframes presente{from{background:rgba(255,201,60,.42)}}#presentes li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}#presentes li em{font-style:normal;font-size:15px;opacity:.86;font-variant-numeric:tabular-nums;white-space:nowrap}#presentes li em b{color:#ffc93c;font-weight:800;margin-right:4px}#presentes li.eu span{color:#ffe0c2}
.rosto{position:relative;display:grid;place-items:center;border-radius:50%;background:#12384a;box-shadow:0 0 0 2px var(--c,#f7f1e3);overflow:hidden;font-weight:800;color:var(--salt)}.rosto canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;opacity:0}.rosto canvas.feita{opacity:1;background:#12384a}#presentes .rosto{width:26px;height:26px;margin-left:2px;font-size:14px}
#presentes footer{display:flex;justify-content:space-between;gap:8px;margin-top:6px;padding:5px 2px 0;border-top:1px solid rgba(247,241,227,.16);font-size:15px;opacity:.92}#presentes kbd{font:800 13px var(--ui);background:var(--salt);color:var(--ink);border-radius:3px;padding:1px 6px;margin-right:5px}
@media (max-height:620px),(max-width:1000px){#presentes{width:200px;margin-top:6px}#presentes li{font-size:15.5px;min-height:28px}}
#hud:has(#presentes:not([hidden])) #malta{display:none}body:not(.toque) #hud:has(#presentes:not([hidden])) #falar{display:none}body:not(.toque) #hud:has(#presentes:not([hidden])):has(#falar:not([hidden])) #toasts{top:var(--dt,126px)}#hud:has(#frases:not([hidden])) #presentes,body:has(.gentes) #presentes{visibility:hidden}body:not(.toque) #hud:has(#presentes:not([hidden])) #frases{top:var(--dq,126px)}
.toque #malta:not([hidden]){display:flex;align-items:center;gap:5px;order:4;position:relative;pointer-events:auto;padding:3px 11px 4px 8px;border-radius:99px;background:rgba(14,20,24,.62);box-shadow:inset 0 0 0 1.5px rgba(189,238,244,.5);font-size:15.5px;line-height:1.2;color:var(--salt);text-shadow:none}.toque #malta::after{content:"";position:absolute;inset:-10px -9px}.toque #malta .ic{width:18px;height:18px}
#nmenu .sheet.gentes{width:min(930px,100%)}.gentes .corpo{display:grid;grid-template-columns:repeat(auto-fill,minmax(262px,1fr));gap:9px;align-content:start}.gentes .corpo>p,.gentes .corpo>h3{grid-column:1/-1}.gentes .corpo>h3{margin:8px 0 0;font-size:17px;opacity:.86}
.gentes .pessoa{display:grid;grid-template-columns:62px 1fr;align-items:center;gap:14px;min-height:82px;padding:9px 12px 9px 11px;border-radius:12px;background:rgba(247,241,227,.09);text-align:left;font-weight:500}.gentes button.pessoa:hover{background:rgba(247,241,227,.2)}.gentes .pessoa .rosto{width:58px;height:58px;font-size:26px;box-shadow:0 0 0 3px var(--c,#f7f1e3)}.gentes .pessoa.eu{background:rgba(217,83,30,.3)}
.gentes .pessoa div{min-width:0}.gentes .pessoa strong{display:flex;align-items:center;gap:7px;font-size:20px;line-height:1.1;font-weight:800}.gentes .pessoa strong span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gentes .pessoa strong i{flex:none;font:800 13px/1.35 var(--ui);padding:0 7px;border-radius:99px;background:var(--foam);color:var(--ink)}.gentes .pessoa strong i.crime{background:none;color:#ffc93c;padding:0;font-size:16px;letter-spacing:.02em}
.gentes .pessoa small{display:block;margin-top:2px;font-size:16px;line-height:1.18;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gentes .pessoa small:last-child{display:flex;gap:8px;color:#bdeef4}.gentes .pessoa small b{overflow:hidden;text-overflow:ellipsis;font-weight:500}.gentes .pessoa small u{flex:none;margin-left:auto;text-decoration:none;font-weight:700;font-variant-numeric:tabular-nums}.gentes nav{display:flex;flex-wrap:wrap;gap:8px}
.toque .gentes .corpo{grid-template-columns:repeat(auto-fill,minmax(212px,1fr));gap:7px}.toque .gentes .pessoa{grid-template-columns:46px 1fr;gap:10px;min-height:60px;padding:6px 9px 6px 8px}.toque .gentes .pessoa .rosto{width:43px;height:43px;font-size:20px}.toque .gentes .pessoa strong{font-size:17px}.toque .gentes .pessoa small{font-size:13.5px;margin-top:1px}
#o-zero{margin-top:18px;padding-top:12px;border-top:1px solid rgba(247,241,227,.18)}#o-zero nav{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}#o-zero .mau{background:#a3261a;color:#fff}#o-zero [hidden]{display:none}
@media (prefers-reduced-motion:reduce){#presentes li{animation:none}}`;

export default class {
  constructor(g) {
    this.g = g; this.t = this.to = 0; this.R = new Map(); this.ordem = []; const n = g.n, m = $('#malta'); n.estilo('presentes', CSS);
    if (TEL) { m.setAttribute('role', 'button'); m.onclick = () => this.abre(); }
    else { const q = this.q = el('aside'), h = el('header'), o = this.ol = el('ol'), f = el('footer'); q.id = 'presentes'; q.hidden = true; q.setAttribute('aria-label', 'Quem está na cidade'); h.innerHTML = icone('amigos'); h.append(this.nome = el('b'), this.num = el('i')); for (const [k, t] of [['KeyV', 'Falar'], ['KeyK', 'Ver todos']]) { const s = el('span'), b = el('kbd'); b.dataset.t = k; s.append(b, t); f.append(s); } q.append(h, o, f); this.pe = f; m.after(q); }
    n.dica({ id: 'presentes', grupo: 'Amigos', titulo: 'Quem está na cidade', txt: '<b>K</b> mostra quem está na cidade e onde. Escolhe alguém para falar, desafiar ou ir ter.', toque: 'Toca no número ao pé do dinheiro para ver quem está na cidade.', quando: () => g.rede.on && g.rede.amigos.size > 0 && g.time - (g.rede.chegou || 0) > 40 });
  }
  // ---------- O que os outros ficam a saber de mim ----------
  // 0 nada de especial, 1 missão, 2 desafio, 3 em casa, 4 loja, 5 outro sítio com porta, 6 a jogar, trabalhar ou dançar na rua, 7 corrida
  faz() { const g = this.g, n = g.n, d = n.dentro?.id || ''; return g.rede.corrida || n.act?.nome === 'corrida' ? 7 : n.m.desafio?.D ? 2 : g.missions.run || g.missions.taxi ? 1 : d.startsWith('casa:') ? 3 : d.startsWith('loja:') ? 4 : d ? 5 : n.act ? 6 : 0; }
  ficha() { const F = this.g.n.m.perfil; return [F?.bairro || '', F?.tituloNome || '', this.g.police.level | 0, this.faz(), (this.g.n.dentro?.id || '').slice(0, 24), this.g.n.m.sentar?.cod || 0, this.g.n.m.nivel?.n || 0, this.g.opt.bolso === false ? -1 : round(max(0, this.g.player.money)), this.g.n.m.ofensiva?.n || 0]; }
  // ---------- Quem é que cá está ----------
  sitio() { const P = this.g.rede.ponte; return P?.cidade ? nomeCidade(P.sala) : P?.aberta ? 'Sala partilhada' : P?.nuvem ? `Sala ${P.sala}` : 'A tua rede'; }
  lista() { const R = this.g.rede, F = this.g.focus; return R.malta().filter(a => a.e).map(a => ({ a, d: hypot(a.pos.x - F.x, a.pos.z - F.z), k: +R.laco(a) })).sort((p, q) => q.k - p.k || p.d - q.d); }
  // O contador ao pé do dinheiro. Devolve true quando já ficou escrito
  conta(e, n) { if (!TEL) return false; e.innerHTML = icone('amigos'); e.append(String(n)); e.setAttribute('aria-label', `${n} na cidade. Ver quem são`); return true; }
  // O rosto: a fotografia tira-se uma de cada vez, para não prender o jogo. Quem não traz figura fica com a letra
  rosto(av, nome, cor) { const r = el('div', 'rosto'), c = el('canvas'); r.style.setProperty('--c', cor); r.append((nome || '?')[0].toUpperCase(), c); c.width = c.height = 144; r.av = av; return r; }
  foto(r) { const F = this.g.n.m.perfil, a = r.av && le(r.av); if (!a || !F?.fotos) return false; F.fotos.pede(a, 'retrato', r.lastChild, { lado: 144 }); F.revela(); r.foi = true; return true; }
  revela(raiz, k = 1) { if (this.g.n.m.perfil?.fotos?.fila.length) return; for (const r of raiz.querySelectorAll('.rosto')) if (!r.foi && r.av && this.foto(r) && --k < 1) return; }

  // ---------- O quadro do canto (computador) ----------
  pinta() {
    const g = this.g, R = g.rede, q = this.q; if (!q) return; const L = R.on && g.opt.quadro !== false && !(g.player.guia && g.n.act) ? this.lista() : [] /* a dançar, a chutar ou a trabalhar, o ecrã é para isso */, on = L.length > 0; if (q.hidden === on) q.hidden = !on; if (!on) { if (this.R.size) { this.R.clear(); this.ol.textContent = ''; } return; }
    const Q = tela.h > 900 ? 8 : tela.h > 700 ? 6 : 4, F = g.n.m.perfil; /* a ordem só se revê de vez em quando: linhas a saltar não se lêem */ if (g.time > this.to || this.ordem.length !== min(Q, L.length) || this.ordem.some(i => !R.amigos.has(i))) { this.to = g.time + 4; this.ordem = L.slice(0, Q).map(p => p.a.id); }
    const por = new Map(L.map(p => [p.a.id, p])), quer = ['eu', ...this.ordem]; for (const [i, l] of this.R) if (!quer.includes(i)) { l.remove(); this.R.delete(i); }
    quer.forEach((i, k) => {
      const eu = i === 'eu', p = por.get(i), a = p?.a; if (!eu && !a) return; const nome = eu ? R.nome || F?.chama || 'Tu' : a.nome, av = eu ? F?.av : a.e.av; let l = this.R.get(i); if (l && (l.nome !== nome || l.av !== av)) { l.remove(); l = null; }
      if (!l) { l = el('li', eu ? 'eu' : ''); l.nome = nome; l.av = av; l.append(this.rosto(av, nome, eu ? '#f0652f' : a.cor), el('i', 'niv'), el('span', '', nome), el('em')); this.R.set(i, l); } if (this.ol.children[k] !== l) this.ol.insertBefore(l, this.ol.children[k] || null);
      const est = eu ? g.police.level | 0 : a.e.m?.est || 0, t = eu ? 'tu' : g.mundo.nomes ? longe(p.d) : 'escondido', nv = (eu ? g.n.m.nivel?.n : a.e.m?.niv) || '', s = est + t + nv; if (l.s !== s) { l.s = s; l.children[1].textContent = nv; const m = l.lastChild; m.textContent = ''; if (est) m.append(el('b', '', `★${est}`)); m.append(t); }
    });
    const a = this.sitio(), b = String(L.length + 1); if (this.nome.textContent !== a) this.nome.textContent = a; if (this.num.textContent !== b) this.num.textContent = b; for (const k of this.pe.querySelectorAll('kbd')) { const t = g.input.cm.diz(k.dataset.t); if (k.textContent !== t) k.textContent = t; }
    const y = q.offsetTop + q.offsetParent?.offsetTop + 6; if (y && y !== this.y) { this.y = y; $('#hud').style.setProperty('--dq', y + 'px'); } this.revela(this.ol);
  }

  // ---------- A lista inteira ----------
  abre() {
    const g = this.g, n = g.n, R = g.rede; if (this.h || g.state !== 'play' || g.cut || g.dying) return; if (!R.on) { g.convida.abre(); return; }
    const h = this.h = n.painel({ titulo: 'Quem está na cidade', sub: () => { const P = R.ponte, k = R.amigos.size + 1; return P?.cidade ? `${this.sitio()} · ${k} na cidade` : `${this.sitio()} · ${k} de ${P?.max || P?.cabe || 8} pessoas`; }, classe: 'gentes', vivo: true, constroi: (c, h) => this.cartoes(c, h), fim: () => { this.h = null; } });
    const bt = (t, f, c = '') => { const b = el('button', c, t); b.type = 'button'; b.onclick = () => f(b); h.nav.append(b); return b; }; if (R.ponte?.nuvem) bt('Convidar amigos', b => n.m.entrada?.manda(b)); if (R.blq.length) bt(`Bloqueados (${R.blq.length})`, () => n.m.papo.bloqueados()); bt('Salas', () => { n.fechaTudo(); g.resume(); g.convida.abre(); }); if (this.q) bt(g.opt.quadro === false ? 'Mostrar o quadro no canto' : 'Esconder o quadro do canto', b => { g.opt.quadro = g.opt.quadro === false; g.guardaOpt(); b.textContent = g.opt.quadro ? 'Esconder o quadro do canto' : 'Mostrar o quadro no canto'; this.pinta(); });
  }
  cartoes(c, h) {
    const g = this.g, R = g.rede, F = g.n.m.perfil, L = this.lista(), ev = g.n.m.eventos?.cartao(h); this.C = new Map(); if (ev) c.append(ev); const eu = this.cartao(null, R.nome || F?.chama || 'Tu', F?.av, '#f0652f'); c.append(eu);
    for (const { a } of L) { const b = this.cartao(a, a.nome, a.e.av, a.cor); b.onclick = () => { if (R.amigos.has(a.id)) g.n.m.papo?.menu(a, true); }; this.C.set(a.id, b); c.append(b); }
    if (!L.length) c.append(el('p', '', R.estadoT === 'ligado' || R.ponte?.escuta ? 'Ainda não chegou mais ninguém. Manda o link aos teus amigos.' : R.porque(R.estadoT) || 'A ligar à cidade…')); const S = R.ponte?.nuvem ? R.sairam() : []; if (S.length) c.append(el('h3', '', 'Saíram há pouco')); for (const q of S) { const b = this.cartao(q, q.nome, q.av, q.cor), [, x, y] = b.lastChild.children; x.hidden = true; y.firstChild.textContent = 'Bloquear ou denunciar'; b.onclick = () => g.n.m.papo.portaFora(q); c.append(b); } this.chave = this.chaves(L); this.eu = eu; this.actualiza(); this.revela(c, 4);
  }
  chaves(L) { return L.map(p => p.a.id).sort().join() + '|' + this.g.rede.sairam().map(q => q.id).join(); }
  cartao(a, nome, av, cor) { const b = el(a ? 'button' : 'div', 'pessoa' + (a ? '' : ' eu')), t = el('div'), s = el('strong'); if (a) b.type = 'button'; s.append(el('span', '', nome)); const l = el('small'), q = el('small', 'kz'); for (const x of [q, l]) x.append(el('b'), el('u')); t.append(s, q, l); b.append(this.rosto(av, nome, cor), t); return b; }
  // Só mudam os textos: a lista não pisca enquanto se lê
  actualiza() {
    const g = this.g, R = g.rede, F = g.n.m.perfil, poe = (b, sel, laco, est, l1, l2, l3, niv, kz, seg) => { const k = [sel, laco, est, l1, l2, l3, niv, kz, seg].join(); if (b.k === k) return; b.k = k; const [s, x, y] = b.lastChild.children; while (s.children.length > 1) s.lastChild.remove(); if (niv) { const e = el('i', 'niv', String(niv)); e.title = `Nível ${niv}`; s.append(e); } if (seg > 1) { const e = el('i', 'dias'); e.append(chama(seg), String(seg)); e.title = `Entra há ${seg} dias seguidos`; s.append(e); } if (sel) s.append(el('i', '', sel)); if (est) { const e = el('i', 'crime', '★'.repeat(est)); e.title = 'Procura a polícia'; s.append(e); } x.firstChild.textContent = l1; x.lastChild.textContent = kz >= 0 ? fmtKz(kz) : ''; x.hidden = !l1 && !(kz >= 0); y.firstChild.textContent = l2; y.lastChild.textContent = l3; };
    const m = this.ficha(); poe(this.eu, 'Tu', '', m[2], [m[0], m[1]].filter(Boolean).join(' · '), R.lugar(g.focus.x, g.focus.z), '', m[6], round(max(0, g.player.money)), m[8]); for (const { a, d, k } of this.lista()) { const b = this.C.get(a.id), q = a.e.m; if (b) poe(b, k && R.ponte?.aberta ? 'Amigo' : '', k, q?.est || 0, [q?.banda, q?.tit].filter(Boolean).join(' · '), [fazendo(a), a.pos.y > 200 || !g.mundo.nomes ? '' : R.lugar(a.pos.x, a.pos.z)].filter(Boolean).join(' · '), a.pos.y > 200 ? '' : g.mundo.nomes ? longe(d) : 'escondido', q?.niv, q?.kz ?? -1, q?.seg); }
  }
  update(dt) {
    const g = this.g, I = g.input; if (I.hit.KeyK && (this.h || (!g.menuOpen && !g.cut && g.state === 'play'))) { I.hit.KeyK = 0; if (this.h) this.h.fecha(); else this.abre(); }
    if ((this.t -= dt) > 0) return; this.t = 0.5; this.pinta(); const h = this.h; if (!h || h.folha.hidden) return; const k = this.chaves(this.lista()); if (k !== this.chave) h.refaz(); else { this.actualiza(); g.n.m.eventos?.actualiza(); this.revela(h.corpo, 4); }
  }
}
