// Um recado de cada vez, sempre no mesmo sítio e por ordem de importância. A fila é a mesma no computador e no telemóvel; cada
// versão só decide onde se vê, com que palavras, e quando há no ecrã coisa mais importante. Também cuida do objectivo (com a parte
// da missão em que se vai) e das dicas: poucas, curtas, e nenhuma enquanto a pessoa ainda está a chegar.
import { clamp } from './util.js';
import { icone } from './icones.js';
import { el, rico } from './nucleo.js';
import { Anuncio } from './anuncio.js';
import { tela } from './tela.js';
import { Indica } from './indica.js';
import { roteiro } from './roteiros.js';
const $ = s => document.querySelector(s);
export const agora = () => performance.now(), classe = (e, c, on) => { if (e && e.classList.contains(c) !== !!on) e.classList.toggle(c, !!on); };
// Que recado passa à frente de qual, e que desenho leva
const PRIO = { alerta: 3, mau: 3, fone: 2, feito: 2, radio: 0, dica: 0 }, DESENHO = { bom: 'certo', alerta: 'alerta', mau: 'alerta', radio: 'musica', feito: 'medalha', dica: 'dica', fone: 'fone' };
// Dicas que não fazem falta: os primeiros passos já as mostram
const CALADAS = new Set(['andar', 'camera', 'carro', 'volante', 'trava']);
// Ninguém pediu estes: esperam que passe o primeiro minuto
const SOLTOS = new Set(['dica', 'radio', 'fone']);

export class Avisos {
  constructor(g) {
    const n = g.n; this.g = g; this.H = g.hud; this.B = document.body; this.Q = []; this.A = null; this.pausaR = 0; this.tt = agora(); this.modelos = new Set(); this.faixa = $('#banner'); this.ob = $('#obj'); this.topo = $('#top'); /* a altura da faixa de cima vem do navegador quando muda: pedi-la em cada quadro obrigava-o a refazer a página */ if (window.ResizeObserver) new ResizeObserver(() => { this.hT = this.topo.offsetHeight; }).observe(this.topo); this.passo = 0; this.dT = 0; this.calmaAte = 0;
    const E = this.E = el('button'); E.id = 'recado'; E.type = 'button'; E.hidden = true; E.setAttribute('role', 'status'); E.dataset.semcheio = 1; E.onclick = () => { const o = this.A; this.tira(); o?.toca?.(); }; this.B.append(E); this.anuncio = new Anuncio(this);
    // Dicas: poucas, curtas e só com calma
    const en = n.ensina.bind(n), vd = n.veDicas.bind(n); n.ensina = id => { const r = en(id); if (r) { const o = n.dicas.get(id); o.so = !!this.auto; o.desde = g.time; if (id.startsWith('t:')) n.fila = n.fila.filter(q => q === o || !q.id.startsWith('t:')); } return r; }; n.veDicas = () => { if (this.calado || this.passo || n.fila.length || agora() < this.calmaAte) return; this.auto = true; try { vd(); } finally { this.auto = false; } }; n.mostraDica = dt => this.dicas(dt); n.cartao.hidden = true;
    n.ouve('comeca', () => { this.passo = (g.stats.tut ||= {}).passos ? 0 : 1; this.ps = null; this.modelos.clear(); this.Q.length = 0; this.dT = 0; this.calmaAte = agora() + (this.passo ? 75000 : 30000); if (this.A) this.tira(0); this.chega?.(); });
    setInterval(() => { try { this.passa(); } catch (e) { n.erro('avisos', e); } }, 120);
  }
  // Ecrã pequeno: tudo fala menos
  get pequeno() { return tela.h < 520 || tela.w < 900; }
  // No telemóvel, por omissão, só passa o essencial (js/tel.js)
  get calado() { return false; }
  cala() { return false; }
  // Segundos no ecrã
  dura(o) { return o.seg ?? clamp(1.8 + ((o.t || '') + (o.txt || '')).length * 0.07, 2.8, 8); }

  // ---------- Recados ----------
  // { txt, t: título, k: ''|bom|alerta|mau|radio|fone|feito|dica, i: desenho, el: um elemento em vez do desenho, p: importância, gr: assunto, seg, toca(), som() }
  poe(o) {
    const T = agora(), A = this.A; if (this.g.state !== 'play' || !(o.txt || o.t)) return; o.k ??= ''; o.p ??= PRIO[o.k] ?? 1; o.n = T; o.ch = `${o.t || ''}|${o.txt || ''}`; if (this.cala(o, T)) return; if (T < this.calmaAte && SOLTOS.has(o.k) && !o.ja && o.p < 3) return; if (o.k === 'fone') { if (T - (this.foneT ?? -1e9) < 25000 && !o.ja) return; this.foneT = T; }
    o.me = !!this.g.menuOpen; if (A && A.ch === o.ch) { A.fim = Math.max(A.fim, T + 1800); A.me ||= o.me; return; } if (o.gr) { this.Q = this.Q.filter(q => q.gr !== o.gr); if (A?.gr === o.gr) { this.mostra(o); return; } }
    const J = this.Q.find(q => q.ch === o.ch); if (J) { J.n = T; return; } this.Q.push(o); while (this.Q.length > (this.pequeno ? 2 : 3)) { let i = 0; this.Q.forEach((q, j) => { if (q.p < this.Q[i].p) i = j; }); this.Q.splice(i, 1); }
    // Um alerta não espera pela vez: tira o que lá está, que volta depois se ninguém teve tempo de o ler
    if (o.p >= 3 && A && A.p < 3) { if (T - A.ini < 1000 && A.p > 0) this.Q.push(A); this.tira(0); }
  }
  mostra(o) {
    const E = this.E, T = agora(), i = o.i ?? DESENHO[o.k], s = el('span'); this.A = o; if (o.som) { o.som(); o.som = null; } o.ini = T; o.fim = T + this.dura(o) * 1000; E.textContent = ''; E.className = (o.k === 'mau' ? 'alerta' : o.k) + (o.mini ? ' mini' : ''); classe(E, 'menu', this.g.menuOpen); if (o.el) E.append(o.el); else if (i) E.insertAdjacentHTML('beforeend', icone(i));
    if (o.k === 'dica') { rico(s, o.txt); this.enfeita?.(s); } else s.textContent = o.txt || ''; if (o.t) s.prepend(el('strong', '', o.t)); E.append(s); E.style.visibility = ''; E.hidden = false; E.style.animation = 'none'; void E.offsetWidth; E.style.animation = '';
  }
  tira(ms = 350) { this.A = null; this.E.hidden = true; this.pausaR = agora() + ms; }
  // Há agora coisa mais importante no ecrã? (silencio: até que instante ninguém fala, por exemplo na contagem da passagem de ano)
  tapa(o) { const g = this.g; return !!(g.cut || g.dying) || (o.k === 'feito' && g.n.act?.nome === 'corrida') || (o.p < 3 && (this.g.n.plano || document.body.classList.contains('cena'))) || (o.p < 3 && agora() < (this.silencio || 0)) || (o.p < 3 && !!this.anuncio.a && this.anuncio.vis) || (o.p < 3 && (this.fr ??= $('#frases'))?.hidden === false) || (!!g.menuOpen && !o.me) || (o.p < 1 && !o.fala && g.hud.leg.aLer) || (o.p < 3 && (!this.faixa.hidden || !!g.n.falando?.vira || (!!this.passo && !g.menuOpen) || !!this.gav || ((this.mo ??= $('#mostrador')) && this.mo.classList.contains('on')))); }
  // Corre em tempo real, também em pausa e nos menus
  passa() {
    const g = this.g, T = agora(), dt = T - this.tt, play = g.state === 'play', me = play && !!g.menuOpen; this.tt = T; classe(this.B, 'menu', me); classe(this.E, 'menu', me); this.corre?.(T, dt, play, me); this.anuncio.corre(dt / 1000); g.n.m.lembretes?.passa(this, dt); if (!play) { this.Q.length = 0; if (this.A) this.tira(0); return; }
    const h = this.hT ?? this.topo.offsetHeight, rt = h > 4 ? h + 6 : 0; if (rt !== this.rt) { this.rt = rt; this.B.style.setProperty('--rt', rt + 'px'); } if (this.obF && T > this.obF) { this.obF = 0; classe(this.ob, 'novo', false); }
    const A = this.A; if (A) { const tapa = this.tapa(A); if (tapa) A.fim += dt; this.E.style.visibility = tapa ? 'hidden' : ''; if (T > A.fim) this.tira(); return; } if (T < this.pausaR || !this.Q.length) return;
    this.Q = this.Q.filter(q => T - q.n < (q.p >= 2 ? 25000 : 9000) && (q.gr !== 'carro' || g.player.car)); let o = null; for (const q of this.Q) if ((!o || q.p > o.p) && !this.tapa(q)) o = q; if (!o) return; this.Q.splice(this.Q.indexOf(o), 1); this.mostra(o);
  }

  // ---------- Dicas ----------
  // As que o jogo ensina de propósito vêm logo; as que são do sítio onde se está esperam por um momento calmo, e com muito tempo entre elas
  dicas(dt) {
    const g = this.g, n = g.n, v = g.stats.tut ||= {}, L = n.fila; n.dicaA = null; this.dT -= dt; if (!L.length) return; const voo = L.find(o => o.id.startsWith('t:')), o = voo || L[0], sai = marca => { L.splice(L.indexOf(o), 1); if (marca) v[o.id] = 1; }; if (CALADAS.has(o.id)) { sai(true); return; } if (g.time - o.desde > 40 || (voo && !g.player.car && !/queda|vela|pendura|travessia|servico/.test(o.id)) || (!o.so && o.quando && !o.quando(g))) { sai(false); return; }
    const fala = o.id === 'saltar-fala'; if (this.A || this.Q.length || this.tapa({ p: 0, fala }) || g.menuOpen || n.falando || ((this.dT > 0 || agora() < this.calmaAte) && !voo)) return; const p = g.player; if (o.so) { if (g.police.level || g.input.emLuta || n.act || g.missions.run || (p.car?.speed || 0) > 14) return; const P = p.pos; if (o.x !== undefined ? Math.hypot(o.x - P.x, o.z - P.z) > o.r || (o.quando && !o.quando(g)) : o.quando && !o.quando(g)) { sai(false); return; } }
    sai(true); this.dT = o.so ? (this.pequeno ? 120 : 80) : 9; let t = this.dizDica(o); if (!t) return; const lim = this.pequeno ? 80 : 105; if (t.replace(/<\/?b>/g, '').length > lim + 5) { let c = ''; for (const f of t.match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) || [t]) { if (c && (c + f).replace(/<\/?b>/g, '').length > lim) break; c += f; } t = c.trim(); } this.poe({ t: o.titulo, txt: t, k: 'dica', p: 0, fala, ja: true, seg: o.seg || clamp(3.5 + t.length * 0.075, 5, 12), gr: 'dica' }); g.audio.ui?.(0);
  }

  // ---------- Objectivo ----------
  // Uma linha com o que falta fazer agora e, por cima, em que parte da missão se vai. Ao cumprir um passo aparece um visto e entra o seguinte;
  // se só mudou um número, fica como está. Quando ninguém pede nada, entra o passo do guia (js/mod/caminho.js), se houver
  // s: em que serviço se está, para quem não é missão («Boleia», «Candongueiro · viagem 2»). Por cima vai a parte em que se vai («3 de 8 · O carro
  // da fuga»); o nome da missão viu-se na faixa do começo e está no painel dos passos
  objectivo(t, s) {
    const e = this.ob, G = t ? null : this.fundo?.(); if (t !== undefined && (s !== undefined || !t || t !== this.obQ)) this.obR = t && s || ''; this.obQ = t || ''; t = G ? G.t : t || ''; const m = this.g.n.m.missoes?.m, N = m?.L ? m.q?.passos?.length || 0 : 0, V = this.g.missions?.run?.velha, r = !G && t && !(N > 1) ? roteiro(this.obR, t, V) : null, k = r ? r.i : m?.passo || 0, K = r ? r.L.length : G || this.obR ? 1 : N, p = G ? G.p : !t ? '' : this.obR ? r && K > 1 && !this.obR.includes(' · ') ? `${this.obR} · ${k + 1} de ${K}` : this.obR : r ? `${k + 1} de ${K} · ${r.L[k][0]}` : N > 1 ? `${k + 1} de ${N} · ${m.q.passos[k]?.nome || m.q.t}` : '', mesmo = !!G === !!this.obG && (!G || p === this.obP); if (t === this.obA && p === this.obP && e.hidden === !t) return false; const so = t.replace(/\d+/g, '#'), igual = so === this.obS && !e.hidden, tinha = !!this.obA && !e.hidden && mesmo; /* o visto só aparece dentro da mesma coisa */ this.obG = G; this.obA = t; this.obS = so; this.obP = p; e.hidden = !t; e.textContent = ''; if (p) e.append(el('small', '', p)); e.append(el('span', '', t)); this.K = G ? 0 : K; if (t) (this.ind ||= new Indica(this)).veste(e, t, G ? 0 : k, G ? 1 : K); classe(e, 'tem', t && !G && K > 1); this.tecla?.(); if (!t || igual) return false;
    e.classList.remove('novo'); if (tinha) { void e.offsetWidth; e.classList.add('novo'); this.obF = agora() + 1100; } return true;
  }
  // No computador, a tecla que abre os passos fica escrita ao lado da parte em que se vai
  tecla() { const s = this.K > 1 && this.ob.querySelector('small'); if (s) s.append(el('kbd', '', this.g.input.cm.diz('Slash'))); }
  // A lista do que se tem em mãos, ponto por ponto. Só se carrega quando alguém a abre
  verPassos() { this.g.n.m.lembretes?.viu('Slash'); return import('./passos.js').then(m => m.abre(this.g)).catch(e => this.g.n.erro('passos', e)); }
  // Quem está parado há muito a meio de uma missão volta a ver o que falta fazer
  lembra() { const e = this.ob; if (e.hidden) return; e.classList.remove('lembra'); void e.offsetWidth; e.classList.add('lembra'); }
}
