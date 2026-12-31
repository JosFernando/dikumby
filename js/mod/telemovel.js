// Telemóvel (B): mensagens, o que há para fazer, mapa, contactos, banco e as aplicações dos outros módulos. A cidade
// continua viva lá atrás. Para os outros módulos:
//   mensagem({ de, txt, id?, cor?, letra?, opcoes?, faz?(v) → resposta })   aparece no aviso e fica na conversa
//   liga(quem, falas, opcoes?, o?) → Promise                                toca; devolve a escolha, ou null se ninguém atender
//   contacto({ id, nome, cor, letra, sub, quando?, rapidas() → [{ t, preco?, ok?, faz() → resposta }] })
//   abre(app?)                                                              app: id de uma aplicação, ou 'fio:<id>'
import * as THREE from 'three';
import { el } from '../nucleo.js';
import { GB, col } from '../geo.js';
import { nomeDe } from '../marcas.js';
import { COISAS, proximo } from '../telefone/coisas.js';
import { CSS, ICONES, quadrado } from '../telefone/aspecto.js';
import { CONTACTOS, NOVAS } from '../telefone/gente.js';
import { POSE, noCorpo } from '../gente/poses.js';
import { objecto } from '../gente/aderecos.js';
import { mao, maoLivre } from '../gente/maos.js';
import { damp, clamp, fmtKz } from '../util.js';
const $ = s => document.querySelector(s), V = () => new THREE.Vector3(), t1 = V(), t2 = V(), t3 = V(), OPERADORA = 'Cacimbo', MAXF = 14, MAXM = 24;
const longe = d => d < 950 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`, slug = s => s.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 16);
const CORES = ['#c2571f', '#2a7f8c', '#8a4a86', '#3d6fb0', '#4f8a3c', '#b8456a', '#a8791c'], corDe = s => CORES[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % CORES.length];
const bola = (o, t) => { const b = el('i', 'bola', o.letra || (o.nome || o.de || '?')[0]); b.style.background = o.cor || corDe(o.nome || o.de || '?'); if (t) { b.style.width = b.style.height = t + 'px'; b.style.fontSize = t * 0.5 + 'px'; } return b; };

export default class Telemovel {
  constructor(g) {
    this.g = g; const n = g.n; this.fios = new Map(); this.gente = new Map(); this.mov = []; this.saldo = undefined; this.h = null; this.vendo = null; this.toca = null; this.modo = null; this.w = 0; this.t = 0; this.dito = {}; n.estilo('fone', CSS);
    const A = (id, nome, ordem, o) => n.app({ id, nome, ordem, icone: ICONES[id], ...o });
    A('mensagens', 'Mensagens', 1, { abre: c => this.lista(c), conta: () => this.porLer() }); A('fazer', 'O que fazer', 2, { sub: 'Escolhe uma linha para ver os passos', abre: c => this.fazer(c) }); A('mapa', 'Mapa', 3, { directo: () => { this.fecha(); g.toggleMap(); } });
    A('contactos', 'Contactos', 4, { abre: c => this.agenda(c) }); A('banco', 'Banco da Baía', 5, { abre: c => this.banco(c) });
    for (const c of CONTACTOS(g, this)) this.contacto(c); this.botao = $('.cima [data-k=KeyB]'); this.selo = el('small'); this.selo.id = 'foneb'; this.selo.hidden = true; $('#right')?.append(this.selo);
    // O dinheiro que entra e sai fica no extracto; o que mexer no bolso sem passar por aqui apanha-se em update
    const paga = n.paga.bind(n), recebe = n.recebe.bind(n); n.paga = (v, m, c) => { const r = paga(v, m, c); if (r && v) this.anota(-v, m || 'Compra'); return r; }; n.recebe = (v, m, c) => { recebe(v, m, c); if (v) this.anota(v, m || 'Recebido'); };
    n.dica({ id: 'telemovel', grupo: 'Tu', titulo: 'O teu telemóvel', txt: '<b>B</b> abre-o: mensagens, contactos, mapa, banco e «O que fazer».', toque: 'O botão <b>Telemóvel</b> abre-o: mensagens, contactos, banco e «O que fazer».' });
    n.ouve('comeca', velho => { this.saldo = undefined; this.t0 = g.time; if (!velho) this.dito = {}; }); n.ouve('missao', (i, ok) => { if (ok) this.nova('m' + i, 9); }); for (const k of ['licenca', 'ganhouCarro', 'detido']) n.ouve(k, () => this.nova(k, k === 'detido' ? 45 : 7));
  }
  // Mensagens que a história e a cidade mandam, uma vez cada uma
  nova(k, seg) { const m = NOVAS[k]; if (!m || this.dito[k]) return; this.dito[k] = 1; this.g.n.daqui(seg, () => this.mensagem(typeof m === 'function' ? m(this.g) : m)); }
  // ---------- Folhas ----------
  barra() { const b = el('div', 'fb'); b.append(el('span', 'hora', this.g.sky.clock), el('span', 'op', OPERADORA), el('i'), el('b')); return b; }
  folha(o) { const n = this.g.n, casa = !n.pilha.length && !o.fora, h = n.painel({ vivo: true, claro: true, ...o, classe: `fone ${o.classe || ''}${casa ? ' casa' : ''}`, voltar: casa ? 'Fechar' : 'Voltar' }); h.folha.prepend(this.barra()); return h; }
  abre(app) {
    const g = this.g, n = g.n, p = g.player, c = p.car; if (!this.h) {
      if (g.menuOpen || g.cut || g.dying || n.falando) return null; if (c && !p.alheio && c.speed > 3) { g.hud.toast('Encosta primeiro: a conduzir não se mexe no telemóvel', 'alerta'); g.audio.ui?.(2); return null; } if (p.swim) { g.hud.toast('Sai primeiro da água', 'alerta'); return null; }
      n.ensina('telemovel'); this.h = this.folha({ titulo: '', constroi: k => this.inicio(k), fim: () => { this.h = null; this.vendo = null; this.pousa(); } }); this.pega('ecra');
    }
    const v = g.stats.tut ||= {}; if (!app && !v.oquefazer && n.m.caminho && !this.porLer()) app = 'fazer'; if (app === 'fazer') v.oquefazer = 1; /* a primeira vez abre logo no que há para fazer */ if (app) this.abreApp(app); return this.h;
  }
  abreApp(id) { if (id.startsWith('fio:')) return this.verFio(id.slice(4)); const a = this.g.n.apps.get(id); if (!a) return null; if (a.directo) return a.directo(); return this.folha({ titulo: a.nome, sub: a.sub, constroi: (c, h) => a.abre(c, h) }); }
  fecha() { (this.h || this.hf)?.fecha(); }
  // A mesma página a partir do menu de pausa, onde não se tira o telemóvel do bolso
  dePausa(id) { const a = this.g.n.apps.get(id); if (!a || this.h) return null; return this.hf = this.folha({ titulo: a.nome, sub: a.sub, fora: true, voltar: 'Voltar ao jogo', constroi: (c, h) => a.abre(c, h), fim: () => { this.hf = null; } }); }
  inicio(c) {
    const g = this.g, n = g.n, i = el('div', 'ini'), s = el('strong', 'hora', g.sky.clock); i.append(s, el('span', '', [n.m.perfil?.semana, { limpo: 'céu limpo', nublado: 'nuvens', chuva: 'chuva', cacimbo: 'cacimbo' }[g.sky.weather]].filter(Boolean).join(' · '))); const G = el('div', 'aps');
    for (const a of [...n.apps.values()].filter(a => !a.quando || a.quando()).sort((x, y) => x.ordem - y.ordem)) { const b = el('button'), k = a.conta?.() || 0; b.type = 'button'; b.dataset.app = a.id; b.append(quadrado(a), a.nome); if (k) b.append(el('em', '', k > 9 ? '9+' : k)); b.onclick = () => this.abreApp(a.id); G.append(b); } c.append(i); n.m.caminho?.cartao(c); c.append(G);
  }
  linha(o, faz) { const b = el('button', 'lin' + (o.classe ? ' ' + o.classe : '')), s = el('span'); b.type = 'button'; if (o.bola) b.append(bola(o.bola)); s.append(el('strong', '', o.t)); if (o.d) s.append(el('small', '', o.d)); b.append(s); if (o.n) b.append(el('em', 'por', o.n)); else if (o.v) b.append(el('em', o.vc || '', o.v)); b.disabled = !faz; if (faz) b.onclick = faz; return b; }
  // ---------- O que fazer ----------
  fazer(c) {
    const g = this.g, n = g.n, F = g.focus, poe = (c, o, extra = '') => { const s = o.onde?.(g, n), ok = o.ok?.(g, n), v = o.valor?.(g, n), d = s && Math.hypot(s.x - F.x, s.z - F.z); c.append(this.linha({ t: o.t, d: o.d, v: v || (d !== undefined && s ? longe(d) : ''), classe: (ok ? 'feito ' : '') + extra }, s ? () => this.leva(s, o.t) : null)); };
    if (n.m.caminho) n.m.caminho.quadro(c); else { const P = proximo(g); if (P.length) { c.append(el('h3', '', 'A seguir')); for (const o of P) poe(c, o); } }
    c.append(el('h3', '', 'Mais coisas para fazer')); for (const q of COISAS) { if (q.quando && !q.quando(g, n)) continue; const N = q.L.filter(o => o.ok), f = N.filter(o => o.ok(g, n)).length; c.append(this.linha({ t: q.g, d: q.d, v: N.length > 2 ? `${f} de ${N.length}` : '', classe: N.length > 2 && f === N.length ? 'feito' : '' }, () => this.folha({ titulo: q.g, sub: 'Toca numa linha para marcar o destino', constroi: k => { for (const o of q.L) poe(k, o); } }))); }
  }
  leva(s, t) { const g = this.g; this.fecha(); g.userGoal(s.x, s.z); g.hud.toast(`${t}: ${g.rumo?.frase() || 'segue as setas azuis'}, são ${longe(Math.hypot(s.x - g.focus.x, s.z - g.focus.z))}`, 'bom'); }
  // ---------- Mensagens ----------
  fio(id, o = {}) { let f = this.fios.get(id); if (!f) { const k = this.gente.get(id); this.fios.set(id, f = { id, de: o.de || k?.nome || id, cor: o.cor || k?.cor, letra: o.letra || k?.letra, L: [], n: 0, u: 0, op: null }); } if (o.de) f.de = o.de; if (o.cor) f.cor = o.cor; return f; }
  porLer() { let k = 0; for (const f of this.fios.values()) k += f.n; return k; }
  // e: escrito à mão, ou resposta a isso. Lê-se no ecrã e não se guarda
  poeLinha(f, m, t, q, e) { f.L.push({ m, t: String(t).slice(0, 400), h: this.g.sky.clock, ...(q && { q }), ...(e && { e: 1 }) }); if (f.L.length > MAXM) f.L.shift(); f.u = ++this.ordem; }
  ordem = 0;
  mensagem({ de, txt, id = slug(de), cor, letra, opcoes, faz, calado, sis, e }) {
    const g = this.g, f = this.fio(id, { de, cor, letra }), L = [].concat(txt).filter(Boolean); if (!L.length) return f; for (const t of L) this.poeLinha(f, sis ? 2 : 0, t, null, e); if (opcoes) f.op = { L: opcoes.map((o, i) => typeof o === 'string' ? { t: o, v: i } : { v: i, ...o }), faz };
    if (this.vendo?.id === id && this.h) { this.mostraFim(); g.audio.tone?.(620, 740, 0.07, 0.1, 'sine'); return f; } f.n += L.length; this.pinta(); if (calado) return f;
    g.audio.tone?.(880, 880, 0.09, 0.12, 'sine'); g.audio.tone?.(1175, 1175, 0.14, 0.12, 'sine', 0.11); if (g.avisos) { const u = L[L.length - 1]; g.avisos.poe({ k: 'fone', ja: !!(opcoes || g.missions.run), el: bola(f, 30), t: f.de, txt: u.length > 96 ? u.slice(0, 94) + '…' : u, toca: () => this.abre('fio:' + id) }); return f; } const T = $('#toasts'), d = el('div', 'toast fav'), s = el('span'); s.append(el('strong', '', f.de), L[L.length - 1].length > 96 ? L[L.length - 1].slice(0, 94) + '…' : L[L.length - 1]); d.append(bola(f, 36), s, el('kbd', '', g.input.cm?.diz?.('KeyB') || 'B')); d.onpointerdown = e => { e.preventDefault(); d.remove(); this.abre('fio:' + id); }; T.append(d); while (T.children.length > 4) T.firstChild.remove(); setTimeout(() => d.classList.add('out'), 6400); setTimeout(() => d.remove(), 6900); return f;
  }
  // Conversa com amigos (js/mod/papo.js): entra no fio certo. Só conta como por ler o que não se viu já no ecrã. m: 0 deles, 1 meu, 2 aviso
  amigo(a, t, m, quem) { const id = a ? 'a:' + a.id : 'malta', f = this.fio(id, a ? { de: a.nome, cor: a.cor } : { de: 'A malta', cor: '#0f6d60' }); this.poeLinha(f, m, t, !a && !m && quem?.nome); if (this.vendo?.id === id) this.mostraFim(); else if (m !== 1 && (a || this.g.menuOpen)) { f.n++; this.pinta(); } }
  lista(c) {
    const L = [...this.fios.values()].filter(f => f.L.length).sort((a, b) => b.u - a.u); if (!L.length) c.append(el('p', '', 'Ainda não há mensagens. Escreve a alguém nos Contactos.'));
    if (this.g.rede.on && !this.fios.has('malta')) c.append(this.linha({ t: 'A malta', d: 'Escreve a toda a gente da cidade', bola: { nome: 'M', cor: '#0f6d60' }, classe: 'curto' }, () => this.verFio('malta')));
    for (const f of L) { const u = f.L[f.L.length - 1]; c.append(this.linha({ t: f.de, d: (u.m === 1 ? 'Tu: ' : '') + (u.q ? u.q + ': ' : '') + u.t, bola: f, n: f.n || 0, v: u.h, classe: 'curto' }, () => this.verFio(f.id))); }
  }
  verFio(id) {
    const f = this.fio(id), amigo = id.startsWith('a:') || id === 'malta', a = amigo && this.g.rede.amigos.get(id.slice(2)); if (id === 'malta') { f.de = 'A malta'; f.cor = '#0f6d60'; } f.n = 0; this.pinta();
    const h = this.folha({ titulo: () => f.de, sub: () => id === 'malta' ? 'Toda a gente da cidade' : amigo ? (this.g.rede.amigos.has(id.slice(2)) ? 'Na cidade agora' : 'Já saiu da cidade') : this.gente.get(id)?.sub || '', classe: 'conv', constroi: c => this.conversa(c, f), fim: () => { if (this.vendo?.id === id) this.vendo = null; } }); this.vendo = { id, h };
    if (amigo ? a || id === 'malta' : this.le(id)) { if (!amigo) this.motor(); const F = el('form'), i = el('input'), b = el('button', '', 'Enviar'); i.type = 'text'; i.maxLength = 120; i.autocomplete = 'off'; i.placeholder = 'Escreve aqui'; i.setAttribute('aria-label', `Mensagem para ${f.de}`); F.append(i, b); F.onsubmit = e => { e.preventDefault(); const t = i.value.trim(); if (!t) return; if (!amigo) { i.value = ''; this.escrevi(id, t); } else if (this.g.n.m.papo?.diz(t, a ? a.id : undefined)) i.value = ''; i.focus(); }; h.nav.prepend(F); if (!this.g.input.touch.on) i.focus({ preventScroll: true }); }
    this.mostraFim(); return h;
  }
  mostraFim() { const v = this.vendo; if (!v) return; v.h.refaz(); v.h.corpo.scrollTop = 1e6; const f = this.fios.get(v.id); if (f?.n) { f.n = 0; this.pinta(); } }
  conversa(c, f) {
    for (const m of f.L) { const b = el('div', 'bal' + (m.m === 1 ? ' eu' : m.m === 2 ? ' sis' : '')); if (m.q) b.append(el('b', '', m.q)); b.append(m.t); if (m.m !== 2) b.append(el('small', '', m.h)); c.append(b); } if (f.escreve) c.append(el('div', 'bal escreve')); if (f.escreve) return;
    const R = el('div', 'rap' + (f.id.startsWith('a:') ? ' faixa' : '')), op = f.op, K = op ? op.L : this.gente.get(f.id)?.rapidas?.() || (f.id.startsWith('a:') ? this.g.n.m.papo?.rapidas?.(f.id.slice(2)) : null) || []; for (const o of K) { const b = el('button', '', o.t); b.type = 'button'; if (o.preco) b.append(el('em', '', fmtKz(o.preco))); b.disabled = o.ok === false || (o.preco > 0 && this.g.player.money < o.preco); b.onclick = () => this.responde(f, o, op); R.append(b); } if (K.length) c.append(R);
  }
  // Toquei numa resposta rápida: fica escrita e, passado um bocado, vem a resposta
  responde(f, o, op) {
    const n = this.g.n; if (o.preco && !n.paga(o.preco, f.de, true)) return; f.op = null; if (!o.mudo) this.poeLinha(f, 1, o.diz || o.t); let r; try { r = op ? op.faz?.(o.v) : o.faz?.(); } catch (e) { n.erro('telemovel', e); } if (!this.h) return; if (!r) { this.mostraFim(); return; }
    f.escreve = 1; this.mostraFim(); n.daqui(clamp(0.6 + String(r).length * 0.012, 0.8, 2.2), () => { f.escreve = 0; this.mensagem({ de: f.de, id: f.id, txt: r }); });
  }
  // ---------- Escrever à mão a quem é da cidade ----------
  // Quem lê o que se lhe escreve: gente com nome. As empresas só têm botões
  le(id) { return /^(am:|casa-)|^(beto|kupapata|nadia|zefa)$/.test(id) && this.gente.has(id); }
  // Quem lê, responde e puxa conversa (telefone/puxa.js) só se carrega quando faz falta
  motor() { return this.mot ||= import('../telefone/puxa.js').then(m => this.puxa = new m.Puxa(this.g)).catch(e => { this.mot = null; this.g.n.erro('escrita', e); }); }
  async escrevi(id, t) {
    const f = this.fio(id), op = f.op; this.poeLinha(f, 1, t, null, 1); this.mostraFim(); this.g.audio.ui?.(0); const E = this.puxa || await this.motor(); if (!E) return; if (E.sem?.id === id) E.sem = null; const o = !f.ler && (E.acha(t, op?.L) || E.acha(t, this.gente.get(id)?.rapidas?.().filter(x => !x.preco))); f.op = null; if (o) { E.ctx(id).esp = null; this.responde(f, { ...o, mudo: 1 }, op?.L.includes(o) ? op : null); return; } (f.lidas ||= []).push(t); if (!f.ler) this.le1(f);
  }
  // Lê tudo o que chegou, pensa um bocado e responde por partes, com os três pontinhos entre elas
  le1(f) {
    const n = this.g.n, E = this.puxa; f.ler = 1; n.daqui(0.5 + Math.random() * 0.7, () => {
      const t = f.lidas.join(' ').slice(0, 300); f.lidas.length = 0; let r; try { r = E.responde(f.id, t); } catch (e) { n.erro('escrita', e); r = { L: [] }; } const L = r.L.filter(Boolean), acaba = () => { f.escreve = 0; f.ler = 0; if (this.vendo?.id === f.id) this.mostraFim(); if (r.faz) try { r.faz(); } catch (e) { n.erro('escrita', e); } if (f.lidas.length) this.le1(f); }; if (!L.length) { if (!r.cala) this.poeLinha(f, 2, 'Lida', null, 1); acaba(); return; }
      const diz = i => { f.escreve = 1; if (this.vendo?.id === f.id) this.mostraFim(); n.daqui(clamp(0.6 + L[i].length * 0.022, 0.8, 2.6), () => { if (i === L.length - 1) f.escreve = 0; this.mensagem({ de: f.de, id: f.id, txt: L[i], e: 1, calado: i < L.length - 1 }); if (i < L.length - 1) n.daqui(0.35, () => diz(i + 1)); else acaba(); }); }; diz(0);
    });
  }
  // ---------- Contactos ----------
  contacto(o) { this.gente.set(o.id, o); }
  agenda(c) {
    const g = this.g, A = g.rede.on ? g.rede.malta() : []; if (g.rede.on) { c.append(el('h3', '', 'Na cidade agora')); if (!A.length) c.append(el('p', '', 'Ainda não chegou ninguém.')); for (const a of A) { const d = Math.hypot(a.pos.x - g.focus.x, a.pos.z - g.focus.z); c.append(this.linha({ t: a.nome, d: g.rede.lugar(a.pos.x, a.pos.z), bola: { nome: a.nome, cor: a.cor }, v: longe(d) }, () => { this.fio('a:' + a.id, { de: a.nome, cor: a.cor }); this.verFio('a:' + a.id); })); } }
    const G = [...this.gente.values()].filter(k => !k.quando || k.quando()); c.append(el('h3', '', 'A tua gente')); for (const k of G) c.append(this.linha({ t: k.nome, d: k.sub, bola: k, classe: 'curto' }, () => this.verFio(k.id)));
  }
  // ---------- Banco ----------
  anota(v, t) { this.mov.unshift({ v: Math.round(v), t: String(t).slice(0, 40), h: this.g.sky.clock }); this.mov.length = Math.min(this.mov.length, 24); if (this.saldo !== undefined) this.saldo += v; }
  banco(c) {
    const g = this.g, b = el('div', 'saldo'); b.append(el('span', '', `Conta de ${g.n.nome()}`), el('strong', '', fmtKz(g.player.money))); c.append(b); const K = g.n.m.portas?.S.kz; if (K > 0) c.append(this.linha({ t: 'Guardado no banco', d: 'Mexe-se ao balcão ou na caixa automática', v: fmtKz(K), vc: 'mais', classe: 'curto' })); const A = g.rede.on ? g.rede.malta() : [];
    if (A.length) { c.append(el('h3', '', 'Mandar kumbu')); for (const a of A) c.append(this.linha({ t: a.nome, d: 'Escolhe quanto na conversa', bola: { nome: a.nome, cor: a.cor }, classe: 'curto' }, () => { this.fio('a:' + a.id, { de: a.nome, cor: a.cor }); this.verFio('a:' + a.id); })); }
    c.append(el('h3', '', 'Movimentos')); if (!this.mov.length) c.append(el('p', '', 'Sem movimentos ainda.')); for (const m of this.mov) c.append(this.linha({ t: m.t, d: m.h, v: (m.v > 0 ? '+' : '−') + fmtKz(Math.abs(m.v)), vc: m.v > 0 ? 'mais' : '', classe: 'curto' }));
  }
  // ---------- Chamadas ----------
  liga(quem, falas, opcoes, { id = slug(quem), cor, letra, seg = 15 } = {}) { if (this.toca || this.modo === 'ouvido') return Promise.resolve(null); return new Promise(ok => { this.toca = { quem, falas, opcoes, id, cor, letra, ok, fim: this.g.time + seg, t: 0 }; }); }
  async atende() { const T = this.toca, g = this.g; this.toca = null; this.pega('ouvido'); g.audio.tone?.(520, 700, 0.08, 0.1, 'sine'); const r = await g.n.conversa(T.quem, T.falas, T.opcoes, { livre: true }); this.pousa(); T.ok(r); }
  tocar(dt) {
    const T = this.toca, g = this.g; if (!T) return; if (g.time > T.fim) { this.toca = null; this.mensagem({ de: T.quem, id: T.id, cor: T.cor, letra: T.letra, sis: 1, txt: 'Chamada não atendida' }); T.ok(null); return; } if (!g.n.livre({ carro: true }) && !this.h) { T.fim += dt; return; }
    if ((T.t -= dt) < 0) { T.t = 2; if (!g.n.m.portas?.S.toca()) for (const [f, s] of [[784, 0], [988, 0.13], [784, 0.26], [1175, 0.39]]) s || g.audio.toca?.('u_telefone', { v: 0.45 }); } g.hud.prompt(`<b>B</b> Atender · ${T.quem.replace(/[&<>]/g, '')}`);
  }
  // ---------- Na mão ----------
  malha() { if (this.mm) return this.mm; const g = this.g, b = new GB(), s = new GB(); b.cbox(0.031, -0.085, 0, 0.009, 0.076, 0.154, [0.012, 0.012, 0.014]); s.cbox(0.0362, -0.085, 0, 0.0012, 0.068, 0.142, col('#5d8fa8')); const m = this.mm = new THREE.Mesh(b.build(), g.M.prop); m.add(new THREE.Mesh(s.build(), g.M.neon)); return m; }
  pega(modo) {
    const g = this.g, J = g.player, A = g.n.m.armas; if (this.modo !== modo && this.modo) this.tiraMalha(); this.modo = modo; if (J.car || J.st !== 'foot' || J.swim || (J.aposPose && J.aposPose !== this.pose)) return; if (A && A.id !== 'maos' && !this.tinha) { this.tinha = A.id; A.escolhe('maos', 1); }
    this.pose ||= (b, dt) => this.corpo(b, dt); J.aposPose = this.pose;
  }
  tiraMalha() { this.mm?.removeFromParent(); this.mo?.removeFromParent(); }
  pousa() { this.modo = null; }
  corpo(b, dt) {
    const g = this.g, J = g.player, w = this.w = damp(this.w, this.modo && J.st === 'foot' && !J.car ? 1 : 0, this.modo ? 8 : 11, dt);
    if ((!this.modo && w < 0.04) || b.rag || J.car) { this.tiraMalha(); if (J.aposPose === this.pose) J.aposPose = null; this.w = 0; if (!b.rag) maoLivre(b, 'D'); const A = g.n.m.armas, k = this.tinha; this.tinha = null; if (k && A?.inv?.[k]) A.escolhe(k, 1); return; }
    const m = this.modo === 'ouvido' || (!this.modo && this.mo?.parent) ? this.mo ||= objecto(g, 'telefone') : this.malha(); if (m.parent !== b.bones[10]) { this.tiraMalha(); b.bones[10].add(m); } if (m === this.mo) { noCorpo(b, POSE.telefona, w, g.time, 0.3); return; }
    const y = b.root.rotation.y, s = Math.sin(y), c = Math.cos(y), k = b.root.scale.y, u = Math.sin(g.time * 1.7) * 0.006; b.bones[4].rotation.x += 0.4 * w; b.bones[3].rotation.x += 0.12 * w; b.bones[2].rotation.x += 0.05 * w;
    t1.set(b.root.position.x + s * 0.31 - c * 0.05, b.root.position.y + (1.17 + u) * k, b.root.position.z + c * 0.31 + s * 0.05); t2.set(-s * 0.62, 0.78, -c * 0.62); t3.set(c * 0.8 + s * 0.4, 0.12, -s * 0.8 + c * 0.4); mao(b, 'D', t1, w, t2, t3, 0.3);
  }
  // ---------- Ciclo ----------
  pinta() { const k = this.porLer(), g = this.g; if (this.botao) k ? this.botao.dataset.n = k > 9 ? '9+' : k : delete this.botao.dataset.n; this.selo.hidden = !k; if (k) { this.selo.textContent = k > 1 ? `${k} mensagens por ler` : '1 mensagem por ler'; this.selo.append(el('kbd', '', g.input.cm?.diz?.('KeyB') || 'B')); } }
  update(dt) {
    const g = this.g, n = g.n, I = g.input, p = g.player; if (I.hit.KeyB) { I.hit.KeyB = 0; if (this.h) this.fecha(); else if (this.toca && n.livre({ carro: true })) this.atende(); else if (n.livre({ carro: true })) this.abre(); } this.tocar(dt);
    if ((this.t -= dt) > 0) return; this.t = 0.5; if (!I.touch.on) { const R = this.dir ||= $('#right'), k = R ? R.offsetTop + R.offsetHeight + 12 : 126; if (k !== this.dt && k > 60) { this.dt = k; $('#hud').style.setProperty('--dt', k + 'px'); } }  for (const e of document.querySelectorAll('.fone .hora')) if (e.textContent !== g.sky.clock) e.textContent = g.sky.clock; if (this.h && (g.dying || g.cut || p.st === 'rag')) { this.fecha(); }
    if (!this.modo && this.tinha && p.aposPose !== this.pose) { const A = n.m.armas; if (A?.inv?.[this.tinha] && !p.car) A.escolhe(this.tinha, 1); this.tinha = null; this.tiraMalha(); this.w = 0; }
    if (g.state !== 'play') return; if (this.puxa) this.puxa.update(0.5); else if (!this.mot && g.time - (this.t0 ?? g.time) > 40 && n.m.amores && [...n.m.amores.L.values()].some(a => a.num)) this.motor(); if (this.saldo === undefined) this.saldo = p.money; const d = p.money - this.saldo; if (Math.abs(d) >= 1) { this.saldo = p.money; this.mov.unshift({ v: Math.round(d), t: d > 0 ? 'Trabalho feito' : 'Despesas', h: g.sky.clock }); this.mov.length = Math.min(this.mov.length, 24); }
    if (!this.dito.ola && g.time - (this.t0 ?? g.time) > 70 && !g.missions.run && n.livre({ carro: true }) && !g.police.level) { this.dito.ola = 1; this.mensagem(NOVAS.ola); n.ensina('telemovel'); }
  }
  // ---------- Gravação: sem as conversas com os amigos ----------
  guarda() { const F = [...this.fios.values()].filter(f => f.L.some(m => !m.e) && !f.id.startsWith('a:') && f.id !== 'malta').sort((a, b) => b.u - a.u).slice(0, MAXF).map(f => [f.id, f.de, f.cor || 0, f.letra || 0, f.n, f.L.filter(m => !m.e).slice(-MAXM).map(m => [m.m, m.t, m.h])]); return { f: F, m: this.mov.slice(0, 16).map(m => [m.v, m.t, m.h]), d: Object.keys(this.dito) }; }
  carrega(o) {
    this.fios.clear(); this.mov = []; this.dito = {}; this.saldo = undefined; this.ordem = 0; const tx = (v, k = 400) => typeof v === 'string' ? v.slice(0, k) : ''; if (Array.isArray(o?.f)) for (const q of o.f.slice(0, MAXF).reverse()) { if (!Array.isArray(q) || typeof q[0] !== 'string') continue; const f = this.fio(q[0].slice(0, 24), { de: tx(q[1], 40) || '?', cor: /^#[0-9a-f]{6}$/i.test(q[2]) ? q[2] : undefined, letra: tx(q[3], 1) || undefined }); f.n = clamp(q[4] | 0, 0, 99); f.u = ++this.ordem; if (Array.isArray(q[5])) f.L = q[5].slice(-MAXM).map(m => ({ m: [0, 1, 2].includes(m?.[0]) ? m[0] : 0, t: tx(m?.[1]), h: tx(m?.[2], 5) })); }
    if (Array.isArray(o?.m)) this.mov = o.m.slice(0, 16).filter(m => Number.isFinite(m?.[0])).map(m => ({ v: m[0], t: tx(m[1], 40), h: tx(m[2], 5) })); if (Array.isArray(o?.d)) for (const k of o.d) if (typeof k === 'string') this.dito[k] = 1; this.pinta();
  }
}
