// As estações como programas que nunca param: quem sintoniza apanha a música a meio, e a que deixou continua sem ele.
// Entre as músicas há conversa, trânsito, tempo, notícias do que o jogador fez, publicidade e concursos em directo.
import { clamp } from '../util.js';
import { Tocador, partitura } from './tocador.js';
import { faixa, doGenero, CAMAS } from './faixas.js';
import { gravada } from './discos.js';
import { ESTACOES, GENTE } from './estacoes.js';
import * as F from './falas.js';
import { fmtKz } from '../util.js';
const rnd = (a, b) => a + Math.random() * (b - a), baralho = (L, s) => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { s = (s * 16807 + 11) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const segundos = f => f.f ? f.f.reduce((s, x) => s + x[1], 0) * 240 / f.bpm : f.dur;
let N = ESTACOES.length;

export class Radio {
  constructor(M) { this.M = M; this.g = M.g; this.i = 0; this.on = false; this.tk = null; this.v = []; this.usadas = new Map(); this.novas = []; this.t = 0; this.tcalma = 40; this.conversa = 1; this.conc = null; this.entrou = 0; ESTACOES.forEach((e, i) => { this.v[i] = { k: Math.floor(Math.random() * 40), fase: 'musica', t0: 0, novo: 1 }; }); }
  // As misturas da pasta «musicas» só aparecem depois de o jogo abrir: o desligado passa para o fim outra vez
  cresce() { const off = this.i >= N, a = N; N = ESTACOES.length; for (let i = a; i < N; i++) this.v[i] = { k: 0, fase: 'musica', t0: 0, novo: 1 }; if (off) this.i = N; }
  get est() { return this.i < N ? ESTACOES[this.i] : null; }
  get minha() { return this.est?.id === 'minha'; }
  // ---------- O relógio de cada estação ----------
  lista(i) { const e = ESTACOES[i]; return e.id === 'minha' ? this.M.minhasFaixas() : e.pasta ? e.faixas.map(id => this.M.acha(id)).filter(Boolean) : this.da(e); }
  // As gravadas do género da estação vêm primeiro; das outras ficam as que ainda existirem
  da(e) { if (e.L_) return e.L_; const R = e.faixas.map(faixa).filter(Boolean), D = doGenero(e.g).filter(f => f.disco && !R.includes(f)); return e.L_ = [...D, ...R]; }
  faixaDe(i, k) { const v = this.v[i], q = this.M.minhas.L; if (v.fx && v.fxk === k) return v.fx; if (v.fk === k && v.fq === q && (v.fn === q.length || !v.fm)) return v.f; const L = this.lista(i), c = Math.floor(k / (L.length || 1)); v.fk = k; v.fq = q; v.fn = q.length; v.fm = ESTACOES[i].id === 'minha'; return v.f = L.length ? baralho(L, 77 + i * 131 + c * 17)[((k % L.length) + L.length) % L.length] : null; }
  dura(i, v) { if (v.fase === 'bloco') return v.dur || 26; const f = this.faixaDe(i, v.k); return f ? segundos(f) + 0.3 : 30; }
  anda(i, agora) { const v = this.v[i], e = ESTACOES[i]; if (this.guiada && i === this.i) return v; if (v.novo) { v.novo = 0; v.t0 = agora - Math.random() * 0.55 * this.dura(i, v); } for (let n = 0; n < 400; n++) { const d = this.dura(i, v); if (agora < v.t0 + d) break; v.t0 += d; if (v.fase === 'musica') { v.k++; if (e.cama && v.k % 2 === 0) { v.fase = 'bloco'; v.dur = 26; } } else v.fase = 'musica'; } return v; }
  // ---------- Ligar, mudar, desligar ----------
  nome(i = this.i) { return i < N ? ESTACOES[i].nome : 'Rádio desligada'; }
  muda(d) { this.vai((this.i + d + N + 1) % (N + 1)); }
  vai(i, calado) { if (i === this.i && this.on) return; this.i = clamp(i, 0, N); this.larga(0.12); if (this.on && !calado) this.M.chiar(); this.entrou = this.M.agora(); this.tcalma = rnd(26, 48); this.semConcurso(); }
  semConcurso() { this.prox = null; if (this.conc) { this.conc = null; this.g.marcas.delete('concurso'); } this.M.concurso(null); }
  liga() { if (this.on) return; this.on = true; this.entrou = this.M.agora(); this.tcalma = rnd(24, 44); }
  desliga(seg = 0.35) { this.on = false; this.larga(seg); this.semConcurso(); }
  larga(seg = 0.25) { this.M.loc?.cala(); if (this.tk) { this.M.solta(this.tk, seg); this.tk = null; } this.item = null; this.anuncia = null; }
  // À boleia manda quem conduz: a mesma estação e a mesma música, ao mesmo segundo. Sem f, é a hora da conversa
  segue(i, f, u) {
    const v = this.v[i], agora = this.M.agora(); if (this.i !== i) { this.larga(0.15); this.i = i; this.semConcurso(); } this.guiada = true; v.novo = 0;
    if (f) { if (v.fx === f && v.fxk === v.k && v.fase === 'musica' && Math.abs(agora - u - v.t0) < 1) return; v.k++; v.fx = f; v.fxk = v.k; v.fase = 'musica'; v.t0 = agora - u; } else if (v.fase !== 'bloco') { v.fase = 'bloco'; v.k++; v.t0 = agora; v.dur = 75; }
  }
  solta() { this.guiada = false; }
  // Salta para a música seguinte (só na Minha, onde quem manda é o ouvinte)
  salta() { if (!this.on) return; const v = this.v[this.i]; v.k++; v.fase = 'musica'; v.t0 = this.M.agora() + 0.15; this.larga(0.15); }
  // As músicas do jogador podem não abrir, ou acabar antes do que diziam: segue para a próxima. Se nenhuma abrir, a estação cala-se
  veMinha(tk, v, agora) {
    if (tk.toca && tk.inicio === 0) { tk.inicio = undefined; v.t0 = tk.t0; } if (this.mas && tk.toca && agora - tk.t0 > 2) this.mas = 0; if (!tk.perdeu && !(tk.acabou && !tk.morto && agora < v.t0 + this.dura(this.i, v) - 1.5)) return; if (tk.perdeu || agora - tk.t0 < 2) this.mas = (this.mas || 0) + 1;
    if (tk.f.disco) { if (this.mas > Math.min(3, this.lista(this.i).length)) { /* sem rede: a estação fica a chiar e tenta mais tarde */ this.mas = 0; this.espT = agora + 15; } this.salta(); return; } if (this.mas > Math.min(6, this.M.minhas.L.length)) { this.mas = 0; this.M.para(); this.g.hud.toast('As tuas músicas não abrem. Vê em Música, Minhas', 'alerta'); return; } this.salta();
  }
  // ---------- A cada fotograma ----------
  update(dt, agora) {
    const M = this.M, A = M.A, e = this.est; if (!this.on || !e) return; const v = this.anda(this.i, agora), chave = v.fase + v.k; if (this.item !== chave && !(agora < this.espT)) this.entra(v, chave, agora); const tk = this.tk; if (tk) { const fala = M.loc.fala; tk.volume(M.cena?.forte ? 0 : v.fase === 'bloco' ? (fala ? 0.62 : 0.9) : fala ? 0.36 : 1, fala ? 0.09 : 0.3); if (gravada(tk.f) && !tk.f.cama) this.veMinha(tk, v, agora); }
    if (v.fase === 'bloco' && this.item === chave && !M.loc.fala && this.disse) { v.dur = Math.min(v.dur, agora - v.t0 + 0.25); }
    if (this.conc) this.veConcurso(dt); if (!e.dj || !this.conversa || this.guiada || M.cena?.forte) return;
    // interjeições a meio da música, com a música baixa
    if (v.fase === 'musica' && tk && !M.loc.fala && !this.conc && !this.g.n.falando) { this.tcalma -= dt; const resta = v.t0 + this.dura(this.i, v) - agora; if (this.tcalma < 0 && resta > 20) { this.tcalma = this.conversa > 1 ? rnd(30, 55) : rnd(55, 95); const x = Math.random(); this.fala(x < 0.16 ? [['dj', F.VINHETA[e.id]]] : x < 0.24 ? this.concursoAbre() || this.conversaDe(e) : this.conversaDe(e)); } else if (resta < 6.5 && resta > 4 && !this.saiu && Math.random() < 0.5) { this.saiu = 1; this.fala([['dj', this.troca(this.pesca('saiu', F.SAIU), M.fx)]]); } }
  }
  entra(v, chave, agora) {
    const M = this.M, A = M.A, i = this.i, e = this.est, bloco = v.fase === 'bloco', f = bloco ? CAMAS[e.cama] : this.faixaDe(i, v.k); if (!f) { this.item = chave; return; } if (this.espera === f.id) return; const ant = this.tk;
    const toca = () => { if (!this.on || this.i !== i || this.item === chave) return; if (!M.cabe()) return; const t0 = bloco ? A.ctx.currentTime + 0.05 : v.t0; this.item = chave; this.saiu = 0; if (this.tk) M.solta(this.tk, bloco ? 0.5 : 1.4); const tk = this.tk = M.cria(f, A.radioG, { t0, rev: A.rev, inicio: bloco ? 0 : gravada(f) && agora - v.t0 < 8 ? 0 : undefined }); tk.radio = 1; M.fx = bloco ? M.fx : f; if (!bloco) M.mudou(f, 'radio'); this.disse = 0; if (bloco) this.bloco(e, v); else if (e.dj && this.conversa && agora - v.t0 < 3 && Math.random() < (ant ? 0.75 : 0.3)) { this.fala([['dj', this.troca(this.pesca('an' + e.dj, F.ANUNCIA[e.dj]), f)]]); } };
    if (gravada(f)) { this.espera = f.id; toca(); this.espera = null; return; } const am = partitura(f).amostras(); if (A.banco.tem(am)) { this.espera = null; toca(); } else { this.espera = f.id; A.forja.quando(am).then(() => { if (this.espera === f.id) this.espera = null; }); }
  }
  // ---------- Escolher o que se diz ----------
  // Uma frase que ainda não tenha saído há pouco tempo
  pesca(chave, L) { const u = this.usadas.get(chave) || []; let c = L.map((_, i) => i).filter(i => !u.includes(i)); if (!c.length) { u.splice(0, Math.ceil(L.length / 2)); c = L.map((_, i) => i).filter(i => !u.includes(i)); } const i = c[Math.floor(Math.random() * c.length)]; u.push(i); this.usadas.set(chave, u); return L[i]; }
  troca(t, f, x = {}) { const g = this.g, d = { faixa: f?.nome || '', artista: f?.artista || '', hora: F.horas(g.sky.hour), ...F.onde(x.zona || g.vida?.zona || 'Luanda'), ...x }; const um = s => s.replace(/\{(\w+)\}/g, (_, k) => d[k] ?? ''); return typeof t === 'string' ? um(t) : t.map(q => Array.isArray(q) ? [q[0], um(q[1])] : q); }
  conversaDe(e) { const q = this.troca(this.pesca('c' + e.dj, F.CONVERSA[e.dj]), this.M.fx); return typeof q === 'string' ? [['dj', q]] : q; }
  fala(L) { const e = this.est; if (!L?.length || !e) return Promise.resolve(false); return this.M.loc.diz(L.map(([q, texto]) => { const p = GENTE[q === 'dj' ? e.dj : q] || GENTE[e.dj], voz = q === 'ouvinte' ? [this.ouv ||= rnd(110, 230), p.voz[1] * rnd(0.9, 1.1), 0.8, 0.3] : p.voz; return { nome: p.nome, voz, texto, cor: e.cor }; })).finally(() => { this.ouv = 0; }); }
  transito() { const g = this.g, h = g.sky.hour, t = g.time, k = g.police?.level >= 2 ? 'policia' : t - (this.bateu ?? -999) < 100 ? 'batida' : g.sky.rain > 0.35 ? 'chuva' : h > 6.3 && h < 9.5 || h > 16 && h < 19.6 ? 'ponta' : h > 21.5 || h < 5 ? 'noite' : 'livre'; return [['zeca', this.troca(this.pesca('t' + k, F.TRANSITO[k]))]]; }
  tempo() { const s = this.g.sky, h = s.hour, k = s.rain > 0.3 || s.weather === 'chuva' ? 'chuva' : s.weather === 'cacimbo' ? 'cacimbo' : s.weather === 'nublado' ? 'nublado' : h > 18.6 || h < 5.6 ? 'noite' : 'limpo'; return [['cacimba', this.troca(this.pesca('w' + k, F.TEMPO[k]))]]; }
  // O acontecimento que está a decorrer, se ainda não se falou dele
  aDecorrer() { const C = this.g.comum; return C?.on && C.vivos().find(e => F.ACONTECE[e.k] && !(this.contados ||= new Set()).has(e.i)) || null; }
  noticia() { const g = this.g, t = g.time, ev = this.aDecorrer(); if (ev) { this.contados.add(ev.i); return [['tina', this.troca(this.pesca('a' + ev.k, F.ACONTECE[ev.k]), null, ev.x === null ? {} : { zona: g.rede.lugar(ev.x, ev.z) })]]; } let x = this.novas.pop(); while (x && t - x.t > 1500) x = this.novas.pop(); if (!x) { const m = g.player.money, b = g.missions?.found?.size || 0; if (b && b % 5 === 0 && b !== this.ub) { this.ub = b; x = { k: 'buzios', n: b }; } else if (m > 60000 && !this.dr) { this.dr = 1; x = { k: 'rico', valor: Math.floor(m / 10000) * 10 + ' mil' }; } else if (m < 500 && !this.dt) { this.dt = 1; x = { k: 'teso', valor: '500' }; } else x = { k: 'calma' }; } return [['tina', x.texto || this.troca(this.pesca('n' + x.k, F.NOTICIA[x.k] || F.NOTICIA.calma), null, x)]]; }
  // O jogo conta o que se passou; a Tina escolhe a mais fresca
  aconteceu(k, x = {}) { if (!F.NOTICIA[k]) return; this.novas = this.novas.filter(n => n.k !== k); this.novas.push({ k, t: this.g.time, zona: this.g.vida?.zona || 'Luanda', ...x }); if (this.novas.length > 5) this.novas.shift(); if (k === 'bater') this.bateu = this.g.time; }
  // Uma notícia feita por outro módulo, já escrita
  conta(t) { if (typeof t !== 'string' || t.trim().length < 8) return; this.novas.push({ k: '', texto: t.trim().slice(0, 190), t: this.g.time }); if (this.novas.length > 5) this.novas.shift(); }
  bloco(e, v) {
    const L = []; if (Math.random() < 0.55) L.push(['dj', F.VINHETA[e.id]]); const temas = [() => this.transito(), () => this.tempo(), () => this.conversaDe(e)], n = this.novas.length; L.push(...(n || this.aDecorrer() || Math.random() < 0.35 ? this.noticia() : temas[Math.floor(Math.random() * 3)]())); if (Math.random() < 0.5) L.push(...temas[(this.rt = ((this.rt || 0) + 1) % 3)]()); if (Math.random() < 0.7) L.push(['anuncio', this.pesca('pub', F.ANUNCIO)]); const c = Math.random() < 0.4 ? this.concursoAbre() : null; if (c) L.push(...c); v.dur = 75; this.disse = 0; setTimeout(() => { if (this.on && this.est === e && this.v[this.i] === v) this.fala(L).then(() => { this.disse = 1; }); else this.disse = 1; }, 700);
  }
  // ---------- Concursos em directo ----------
  concursoAbre() {
    const g = this.g, n = g.n, pv = g.player.car; if (this.conc || this.guiada || !pv || pv.boat || g.tel?.calado || g.missions.run || g.police?.level > 0 || g.rede?.corrida || g.time - (this.uc ?? -999) < 240) return null; this.uc = g.time; const tipo = Math.random() < 0.55 ? 'buzina' : 'vai', valor = Math.round(rnd(4, 20)) * 250; let c = { tipo, valor, seg: 20, n: 4 + Math.floor(Math.random() * 4), c: 0 };
    if (tipo === 'vai') { const P = pv.pos, L = ['mutamba', 'ginga', 'marginal', 'mercado', 'ilha', 'porto', 'coqueiros', 'saopaulo', 'cidadela', 'independencia', 'congolenses', 'assembleia', 'samba'].map(k => [k, n.sitio(k)]).filter(q => q[1]).map(([k, s]) => ({ s, d: Math.hypot(s.x - P.x, s.z - P.z) })).filter(q => q.d > 160 && q.d < 620); if (!L.length) c.tipo = 'buzina'; else { const q = L[Math.floor(Math.random() * L.length)]; c.s = q.s; c.seg = Math.round((35 + q.d / 9) / 5) * 5; c.sitio = q.s.nome; } }
    this.prox = c; const t = this.troca(this.pesca('k' + c.tipo, F.CONCURSO.abre[c.tipo]), null, { n: c.n, seg: c.seg, valor: c.valor, sitio: c.sitio }); const i = this.i; const L = [['dj', t]]; setTimeout(() => this.esperaConc(c, i, t), 300); return L;
  }
  // O relógio só começa a contar quando o locutor acaba de explicar
  esperaConc(c, i, t) { const M = this.M, ve = () => { if (this.i !== i || !this.on || this.prox !== c) return; const l = M.loc.act; if (l?.texto === t) c.ouvido = 1; if (!c.ouvido || l?.texto === t) { if ((c.esp = (c.esp || 0) + 1) < 400) setTimeout(ve, 200); return; } this.prox = null; c.t = c.seg; this.conc = c; if (c.s) this.g.marcas.set('concurso', { x: c.s.x, z: c.s.z, nome: 'Concurso da rádio' }); }; ve(); }
  veConcurso(dt) {
    const c = this.conc, g = this.g, M = this.M; if (g.paused) return; c.t -= dt; const h = !!g.input.horn && !!g.player.car; if (c.tipo === 'buzina') { if (h && !this.hb) c.c++; } this.hb = h; const p = g.player.pos, ok = c.tipo === 'buzina' ? c.c >= c.n : Math.hypot(p.x - c.s.x, p.z - c.s.z) < 24; if (ok || c.t <= 0 || g.dying) { this.conc = null; g.marcas.delete('concurso'); M.concurso(null); if (ok) { g.n.recebe(c.valor, 'Concurso da rádio'); g.stats.concursos = (g.stats.concursos || 0) + 1; } this.fala([['dj', this.troca(this.pesca(ok ? 'kg' : 'kp', ok ? F.CONCURSO.ganhou : F.CONCURSO.perdeu), null, { valor: c.valor })]]); return; }
    M.concurso(c.tipo === 'buzina' ? `Buzina ${c.c} de ${c.n} · ${Math.ceil(c.t)} s · ${fmtKz(c.valor)}` : `${c.sitio} · ${Math.ceil(c.t)} s · ${fmtKz(c.valor)}`);
  }
}
