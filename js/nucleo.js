// Núcleo: o que todos os módulos partilham. Avisos com tecla, lugares, dicas, menus, conversas, dinheiro,
// biscates, salas interiores, marcas no mapa, rede e gravação. O contrato está em notas/contrato.md.
import { U } from './materials.js';
import { Sala } from './interior.js';
import { clamp, dampAngle, fmtKz } from './util.js';
import { sitio } from './city.js';
import { icone } from './icones.js';
import { troca } from './gente/troca.js';
const $ = s => document.querySelector(s), TECLAS = ['E', 'G', 'T', 'N', 'O'];
export const el = (t, c = '', x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
// Texto com teclas: só a marca <b>tecla</b> é aceite, o resto entra sempre como texto simples
export const rico = (e, t) => { e.textContent = ''; for (const p of String(t).split(/(<b>.*?<\/b>)/)) { const m = /^<b>(.*)<\/b>$/.exec(p); if (p) e.append(m ? el('b', '', m[1]) : p); } return e; };
const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const tipo = v => typeof v === 'function' ? v() : v;

export class Nucleo {
  constructor(g) {
    this.g = g; this.mods = []; this.m = {}; this.cand = {}; this.venc = {}; this.lugares = []; this.perto = []; this.dicas = new Map(); this.fila = []; this.ouvintes = {}; this.apps = new Map(); this.pilha = []; this.act = null; this.falando = null; this.timers = []; this.caixa = {}; this.recebem = {}; this.salas = new Map(); this.dentro = null; this.vista = null; this.t = 0; this.aneis = []; g.marcas = new Map();
    // Cartão das dicas, painel dos menus e escolhas das conversas
    this.cartao = el('aside', ''); this.cartao.id = 'dica'; this.cartao.hidden = true; this.cartao.setAttribute('role', 'status'); this.cartao.append(el('strong'), el('p'), el('i')); $('#hud').append(this.cartao); this.cartao.addEventListener('pointerdown', () => { this.dicaT = 0; });
    this.veu = el('section', 'veil'); this.veu.id = 'nmenu'; this.veu.hidden = true; document.body.append(this.veu); this.esc = el('div'); this.esc.id = 'escolhas'; this.esc.hidden = true; $('#low').append(this.esc);
    addEventListener('keydown', e => this.teclaMenu(e));
  }
  // ---------- Módulos ----------
  arranca(mods) { for (const { nome, C } of mods) { if (!C) continue; try { const m = new C(this.g); m.chave = nome; m.nome ||= nome; this.mods.push(m); this.m[nome] = m; } catch (e) { this.erro(nome, e); } }
    // Os comandos de um módulo que não está cá (ou ainda está vazio) não aparecem na folha de comandos
    for (const e of document.querySelectorAll('[data-mod]')) { const m = this.m[e.dataset.mod]; e.hidden = !m || Object.getOwnPropertyNames(Object.getPrototypeOf(m)).length < 2; } }
  erro(quem, e) { const k = (this.erros ||= {}); k[quem] = (k[quem] || 0) + 1; if (k[quem] < 4) console.error('módulo ' + quem, e); if (k[quem] < 2) this.g.pulso?.modulo?.(quem, e); /* para aparecer no painel de quem cuida do jogo */ }
  corre(gancho, dt) { let L = (this.com ||= {})[gancho]; if (!L || L.de !== this.mods.length) { L = this.com[gancho] = this.mods.filter(m => m[gancho]); L.de = this.mods.length; } for (const m of L) if (!m.parado) { try { m[gancho](dt); m.falhas = 0; } catch (e) { this.erro(m.chave || m.nome, e); if ((m.falhas = (m.falhas || 0) + 1) > 30) { m.parado = true; console.error(`módulo ${m.nome} desligado`); } } } }
  // gancho:perfil grava-se pela chave do módulo, porque o «nome» do perfil é o da personagem
  guarda() { const o = {}; for (const m of this.mods) if (m.guarda) try { const v = m.guarda(); if (v !== undefined) o[m.chave] = v; } catch (e) { this.erro(m.chave || m.nome, e); } return o; }
  carrega(o) { this.fila = []; for (const m of this.mods) try { m.carrega?.(o?.[m.chave]); } catch (e) { this.erro(m.chave || m.nome, e); } }
  // ---------- Acontecimentos dentro do jogo: entrar, sair, crime, detido, morto, missao, zona, comprar… ----------
  ouve(nome, f) { (this.ouvintes[nome] ||= []).push(f); }
  avisa(nome, ...a) { for (const f of this.ouvintes[nome] || []) try { f(...a); } catch (e) { this.erro('ouve ' + nome, e); } }
  // ---------- Pode agir? ----------
  livre({ carro = false, sala = true } = {}) { const g = this.g, p = g.player; return g.state === 'play' && !g.cut && !g.menuOpen && !g.paused && !g.dying && !this.falando && !p.preso && !p.emb && !p.colo?.quieto && (carro || (!p.car && p.st === 'foot' && !p.swim && !p.sentado)) && (sala || !this.dentro); }
  // Tempo do jogo: pára em pausa
  daqui(seg, f) { const t = { fim: this.g.time + seg, f }; this.timers.push(t); return () => { t.f = null; }; }
  espera(seg) { return new Promise(r => this.daqui(seg, r)); }
  // ---------- Aviso com tecla: chamar em todos os fotogramas; verdadeiro quando a pessoa carrega. Ganha o mais perto ----------
  accao(id, texto, { d = 1, tecla = 'E', sempre = false } = {}) {
    if (!sempre && (this.plano /* há uma cena à frente: só vale o que ela pede */ || !this.livre({ carro: true }))) return false; const c = this.cand[tecla]; if (!c || d < c.d) this.cand[tecla] = { id, texto, d };
    const I = this.g.input, k = 'Key' + tecla; if (this.venc[tecla] !== id || !I.hit[k]) return false; I.hit[k] = 0; this.g.audio.ui?.(0); return true;
  }
  avisos() {
    const g = this.g, H = g.hud, L = TECLAS.filter(t => this.cand[t]), V = this.aoLado(); this.venc = {}; if ((L.length || V) && !(H.pf && H.pn === g.time)) { for (const t of L) this.venc[t] = this.cand[t].id; H.prompt([...L.map(t => `<b>${t}</b> ${esc(this.cand[t].texto)}`), ...(V ? [`<b>F</b> ${V}`] : [])].join(' · ')); } this.cand = {};
  }
  // Carro, mota ou barco mesmo ao pé: diz a tecla de entrar. No telemóvel já há o botão
  aoLado() {
    const g = this.g, P = g.player; if (P.agarrado || g.input.emLuta || !this.livre({ sala: false })) return ''; if ((this.na = (this.na || 0) + 1) % 5 === 1 || this.nv?.removed) { const v = P.nearestCar(1.9) || (g.rede.on && P.nearestCar()); this.nv = v && (v.remoto ? v.speed < 9 : v.speed < 2.5 && P.nearestCar(1.9) === v) ? v : null; }
    const v = this.nv, S = v?.S; if (v?.remoto) return `Subir com ${esc(v.remoto.nome)}`; return !v || v.exposto || g.input.touch.on ? '' : v.chamado ? v.chamado.convite : v.boat ? 'Subir a bordo' : S.kind === 'heli' || S.kind === 'aviao' ? 'Entrar no aparelho' : S.W < 1 ? 'Montar' : 'Entrar no carro';
  }
  // ---------- Lugares: { id, x, z, r, y?, sala?, texto, faz(l), tecla?, modo: 'pe'|'carro'|'barco'|'ambos', quando?, anel?, marca?, dica?, semPolicia? } ----------
  lugar(o) { o = { r: 2.2, tecla: 'E', modo: 'pe', ...o }; this.lugares.push(o); if (o.marca) this.marca(o.id, { x: o.x, z: o.z, nome: o.nome, ...o.marca, quando: o.marca.quando || o.quando }); if (o.dica) this.dica({ id: 'l:' + o.id, x: o.x, z: o.z, sala: o.sala, quando: o.quando, ...o.dica }); this.t = 0; return o; }
  // Primeiro sítio com nome que exista no mapa: sitio('kilamba', 'mutamba') -> { x, z, nome }
  sitio(...L) { return sitio(...L); }
  tira(id) { this.lugares = this.lugares.filter(l => l.id !== id); this.perto = this.perto.filter(l => l.id !== id); this.g.marcas.delete(id); }
  marca(id, o) { if (o) this.g.marcas.set(id, o); else this.g.marcas.delete(id); }
  veLugares() {
    const g = this.g, p = g.player, P = p.car ? p.car.pos : p.pos, sala = this.dentro?.id; for (const l of this.perto) { if ((l.sala || undefined) !== sala || !this.serve(l, p)) continue; const q = l.pos || l, d = Math.hypot(q.x - P.x, q.z - P.z); if (d > tipo(l.r) || (l.y !== undefined && Math.abs(l.y - P.y) > 2.5)) continue; if (l.quando && !l.quando(g)) continue;
      if (l.semPolicia && g.police.level) { if (d < l.r * 0.8) g.hud.prompt('Despista a polícia primeiro', 1); continue; } const t = tipo(l.texto); if (t && this.accao(l.id, t, { d, tecla: l.tecla })) try { const r = l.faz(l); r?.catch?.(e => this.erro(l.id, e)); } catch (e) { this.erro(l.id, e); } }
  }
  serve(l, p) { const c = p.car; return l.modo === 'ambos' || (l.modo === 'carro' ? c && !p.alheio && !c.boat && p.speed < 4 : l.modo === 'barco' ? c?.boat && !c.remoto : !c && p.st === 'foot' && !p.sentado); }
  // Anéis de luz no chão dos lugares mais próximos
  poeAneis() { const g = this.g, P = g.focus, L = this.dentro ? [] : this.perto.filter(l => l.anel && !l.sala && !(l.quando && !l.quando(g))).map(l => [Math.hypot((l.pos || l).x - P.x, (l.pos || l).z - P.z), l]).sort((a, b) => a[0] - b[0]).slice(0, 5); for (let i = 0; i < 5; i++) { const q = L[i]; let m = this.aneis[i]; if (!q) { if (m) m.visible = false; continue; } const l = q[1], x = (l.pos || l).x, z = (l.pos || l).z; m ||= this.aneis[i] = g.missions.makeMarker('#36c5d8'); m.material.uniforms.c.value.set(l.anel); const s = l.modo === 'carro' ? 2.6 : 1.05; m.position.set(x, l.y ?? g.city.ground(x, z), z); m.scale.set(s, s * 1.1, s); m.visible = true; } }

  // ---------- Dicas: cartão que aparece da primeira vez que se chega perto, e que fica no guia ----------
  // { id, titulo, txt, toque?, grupo?, x?, z?, r = 14, quando?(g), seg?, sala?, primeiro? }
  dica(o) { this.dicas.set(o.id, { r: 14, grupo: 'Cidade', ...o }); }
  ensina(id) { const o = this.dicas.get(id), v = this.g.stats.tut ||= {}; if (!o || v[id] || this.fila.includes(o) || this.dicaA === o) return false; o.primeiro ? this.fila.unshift(o) : this.fila.push(o); return true; }
  veDicas() {
    const g = this.g, v = g.stats.tut ||= {}, P = g.player.pos, sala = this.dentro?.id; if (g.opt.dicas === false || this.fila.length > 2) return;
    for (const o of this.dicas.values()) { if (v[o.id] || o === this.dicaA || this.fila.includes(o)) continue; if (o.x !== undefined) { if ((o.sala || undefined) !== sala || Math.hypot(o.x - P.x, o.z - P.z) > o.r || (o.quando && !o.quando(g))) continue; } else if (!o.quando || !o.quando(g)) continue; this.ensina(o.id); }
  }
  mostraDica(dt) {
    const g = this.g, E = this.cartao, tapa = (this.faixa ||= $('#banner')).hidden === false || this.pilha.length > 0 || (g.input.touch.on && (this.feito ||= $('#feito'))?.hidden === false); if (this.dicaA) { E.style.visibility = tapa ? 'hidden' : ''; if (tapa && !g.cut) return; this.dicaT -= dt; if (g.input.pressed('KeyJ')) this.dicaT = 0; E.lastElementChild.style.width = clamp(this.dicaT / this.dicaD, 0, 1) * 100 + '%'; if (this.dicaT <= 0 || g.cut) { this.dicaA = null; E.hidden = true; this.dicaP = 1.2; } return; }
    this.dicaP = (this.dicaP || 0) - dt; if (!this.fila.length || this.dicaP > 0 || tapa || g.cut || this.falando || g.police.level > 2) return; const o = this.dicaA = this.fila.shift(); (g.stats.tut ||= {})[o.id] = 1; const t = g.input.touch.on && o.toque ? o.toque : g.input.cm.rotula(o.txt); E.children[0].textContent = o.titulo; rico(E.children[1], t); this.dicaT = this.dicaD = o.seg || clamp(4 + t.length * 0.055, 6, 14); E.hidden = false; E.style.animation = 'none'; void E.offsetWidth; E.style.animation = ''; g.audio.ui?.(0);
  }

  // ---------- Painéis e menus ----------
  // { titulo, sub?, classe?, vivo?, constroi(corpo, h), fim?(), voltar? }; devolve h = { corpo, folha, fecha(), refaz(), espera }
  painel(o) {
    const g = this.g, h = { o, folha: el('div', 'sheet ' + (o.classe || '')), corpo: el('div', 'corpo') }; h.espera = new Promise(r => { h.acabou = r; }); const t = el('h2'), s = el('p', 'sub2'); h.folha.setAttribute('role', 'dialog'); h.folha.append(t, s, h.corpo); const nav = el('nav'), b = el('button', 'go', o.voltar || (this.pilha.length ? 'Voltar' : 'Fechar')); b.onclick = () => h.fecha(); nav.append(b); h.nav = nav; h.folha.append(nav);
    // O X do canto fecha tudo de uma vez, esteja-se em que página se estiver; «Voltar» recua uma
    const x = h.xis = el('button', 'xis'); x.type = 'button'; x.setAttribute('aria-label', 'Fechar'); x.innerHTML = icone('fecha'); x.onclick = () => this.fechaPilha(); h.folha.append(x); h.t0 = performance.now();
    h.refaz = () => { t.textContent = tipo(o.titulo) || ''; s.textContent = tipo(o.sub) || ''; s.hidden = !s.textContent; const f = document.activeElement, i = h.folha.contains(f) ? this.focaveis(h.folha).indexOf(f) : -1, y = h.corpo.scrollTop; h.corpo.textContent = ''; o.constroi(h.corpo, h); h.corpo.scrollTop = y; if (i >= 0) this.focaveis(h.folha)[Math.min(i, this.focaveis(h.folha).length - 1)]?.focus({ preventScroll: true }); };
    h.fecha = v => { const i = this.pilha.indexOf(h); if (i < 0) return; while (this.pilha.length > i) this.tiraFolha(this.pilha.pop(), v); const u = this.pilha[this.pilha.length - 1]; if (u) { u.folha.hidden = false; u.refaz(); } else { this.veu.hidden = true; g.resume(); } };
    const ant = this.pilha[this.pilha.length - 1]; if (ant) ant.folha.hidden = true; this.pilha.push(h); this.veu.append(h.folha); this.veu.hidden = false; this.veu.classList.toggle('claro', !!o.claro); g.menuOpen = true; if (g.state === 'play') g.paused = !o.vivo && !g.rede.on; g.input.unlock(); try { h.refaz(); } catch (e) { this.erro('painel', e); } g.audio.ui?.(0); if (!g.input.touch.on) (h.folha.querySelector('button.activo:not(:disabled)') || this.focaveis(h.folha)[0])?.focus({ preventScroll: true }); return h;
  }
  // { titulo, sub?, itens: [] | () => [], vazio?, colunas?, vivo?, fim? }; item { nome, desc?, preco?, valor?, cor?, ok?, activo?, faz(h), fica? }
  menu(o) { return this.painel({ ...o, constroi: (c, h) => { const L = tipo(o.itens) || []; c.classList.toggle('grelha', !!o.colunas); if (o.colunas) c.style.setProperty('--n', o.colunas); if (!L.length) c.append(el('p', '', o.vazio || 'Nada por aqui.')); for (const i of L) c.append(this.linha(i, h)); } }); }
  linha(i, h) {
    if (i.titulo) return el('h3', '', i.titulo); const b = el('button', 'row' + (i.activo ? ' activo' : '')), s = el('span'), p = i.preco || 0; s.append(el('strong', '', i.nome)); if (i.desc) s.append(el('small', '', i.desc)); if (i.cor) { const q = el('i', 'amostra'); q.style.background = i.cor; b.append(q); } b.append(s, el('em', '', p ? fmtKz(p) : i.valor ?? '')); b.disabled = i.ok === false || (p > 0 && this.g.player.money < p);
    b.onclick = () => { if (p && !this.paga(p)) return; let r; try { r = i.faz?.(h); r?.catch?.(e => this.erro('menu', e)); } catch (e) { this.erro('menu', e); } if (!this.pilha.includes(h)) return; if (i.fica) h.refaz(); else if (this.pilha[this.pilha.length - 1] === h) h.fecha(i); }; return b;
  }
  tiraFolha(h, v) { h.folha.remove(); try { h.o.fim?.(v); } catch (e) { this.erro('painel', e); } h.acabou(v); }
  focaveis(r) { return [...r.querySelectorAll('button:not(:disabled),input:not(:disabled),select,textarea')].filter(e => e.offsetParent); }
  fechaPilha() { this.pilha[0]?.fecha(); }
  volta() { const h = this.pilha[this.pilha.length - 1]; if (!h) return false; h.fecha(); return true; }
  // Quem fecha tudo para começar outra coisa pode não voltar ao jogo: se logo a seguir não houver mais nada aberto, volta-se por ele (senão os comandos ficam mortos)
  fechaTudo() { const ha = this.pilha.length; while (this.pilha.length) this.tiraFolha(this.pilha.pop()); this.veu.hidden = true; if (ha) queueMicrotask(() => this.destranca()); }
  // Diz-se que há um menu aberto e não há nenhum à vista?
  destranca() { const g = this.g; if (!g.menuOpen || g.state !== 'play' || this.pilha.length || this.m.papo?.on || document.body.classList.contains('em-estudio')) return false; for (const e of document.querySelectorAll('section.veil,#map,#adeus,section.fim')) if (!e.hidden) return false; g.resume(); return true; }
  teclaMenu(e) {
    const h = this.pilha[this.pilha.length - 1]; if (!h || this.veu.hidden) return; const f = document.activeElement, campo = f?.matches?.('input[type=text],input[type=password],textarea'), d = e.code === 'ArrowDown' || (!campo && e.code === 'KeyS') ? 1 : e.code === 'ArrowUp' || (!campo && e.code === 'KeyW') ? -1 : 0, lado = !f?.matches?.('input') && (e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0); if (!d && !lado) return; e.preventDefault(); const L = this.focaveis(h.folha); if (!L.length) return; const n = h.corpo.classList.contains('grelha') && d ? +getComputedStyle(h.corpo).getPropertyValue('--n') || 1 : 1, i = L.indexOf(f); L[clamp(i < 0 ? 0 : i + (d || lado) * n, 0, L.length - 1)]?.focus();
  }

  // ---------- Conversas com legendas e escolhas ----------
  // falas: texto, [textos] ou [[quem, texto]…]; opcoes: ['Sim', 'Não'] ou [{ t, v, ok, preco }]; devolve o valor (ou o índice) escolhido, null se for interrompida
  async conversa(quem, falas, opcoes, { corpo, seg = 20, livre = false, campo } = {}) {
    const g = this.g; if (this.falando || g.cut || g.dying) return null; this.semFrases(); const c = this.falando = { quem, foco: corpo?.pos, vira: !livre, acto: this.act, sala: this.dentro }, B = corpo?.b || corpo, e = corpo?.ped && corpo; this.ouvinte = e || null; if (livre && e) c.perto = e.pos; const ant = e && [e.face, e.wt]; if (e) { if (e.st === 'walk') e.st = 'idle'; e.t = 0; e.wt = 99; e.face = true; } if (!livre) g.player.preso = true; let r = null;
    try { for (const f of [].concat(falas)) { const [w, t] = Array.isArray(f) ? f : [quem, f]; const l = g.hud.say(w, t); if (B?.a && w === quem) B.a.hold = 0.6; c.min = g.time + 0.3; c.fim = l ? l.fim : g.time; if (!await new Promise(ok => { c.ok = ok; })) return null; } if (opcoes) r = await this.escolhe(opcoes, seg, campo); else r = true; } finally { if (this.falando === c) this.falando = null; this.ouviu = g.time; if (!livre) g.player.preso = !!g.player.guia; /* a meio de uma cena continua levado por ela */ if (e) { [e.face, e.wt] = ant; e.t = 0; e.wt ??= 1.5; } g.hud.say(); this.esc.hidden = true; } return r;
  }
  // O painel das frases e dos gestos tapava as respostas, e a personagem ficava presa sem se ver porquê
  semFrases() { const F = this.fr_ ??= $('#frases'); if (F && !F.hidden) this.g.rede.frases(false); }
  // campo: também se pode escrever à mão (é o que aparece na caixa vazia); devolve { dito }
  escolhe(L, seg = 20, campo) {
    const g = this.g, E = this.esc, toque = g.input.touch.on; this.semFrases(); L = L.map((o, i) => typeof o === 'string' ? { t: o, v: i } : { v: i, ...o }); E.textContent = ''; let livre; const p = new Promise(r => { livre = r; }), c = this.falando || (this.falando = { so: true, acto: this.act, sala: this.dentro }); c.op = L; c.i = Math.max(0, L.findIndex(o => o.ok !== false)); c.livre = i => { const o = L[i]; if (!o || o.ok === false || (o.preco && !this.paga(o.preco))) { g.audio.ui?.(2); return; } c.op = null; E.hidden = true; if (c.so && this.falando === c) this.falando = null; g.audio.ui?.(1); if (c.foco || this.m.gente?.conv?.com) this.m.gente?.responde?.(o.t); livre(o.v); }; c.desiste = () => { c.op = null; E.hidden = true; if (c.so && this.falando === c) this.falando = null; livre(null); }; c.limite = g.time + seg * (toque ? 1.5 : 1); g.hud.pt = 0; $('#prompt').hidden = true;
    const bt = (o, i) => { const b = el('button', o.ok === false ? 'nao' : ''); b.i = i; b.append(el('kbd', '', i + 1), o.t + (o.preco ? ' · ' + fmtKz(o.preco) : '')); b.onclick = () => { /* o segundo toque de quem passou a fala depressa não escolhe nada */ if (!toque || performance.now() - t0 > 280) c.livre(i); }; E.append(b); }; let t0 = performance.now();
    // No telemóvel, oito de cada vez, em duas linhas: seis, «Mais…» e a de sair, que fica sempre à mão
    if (!toque || L.length < 9) L.forEach(bt); else { const u = L.length - 1, pag = k => { E.textContent = ''; t0 = performance.now(); for (let i = k; i < Math.min(k + 6, u); i++) bt(L[i], i); const m = el('button', 'mais', k + 6 < u ? 'Mais…' : 'As primeiras'); m.i = -1; m.onclick = () => { if (performance.now() - t0 < 280) return; g.audio.ui?.(0); c.limite = Math.max(c.limite, g.time + seg); pag(k + 6 < u ? k + 6 : 0); }; E.append(m); bt(L[u], u); }; pag(0); }
    if (campo) {
      const F = el('form'), i = el('input'), b = el('button', '', 'Dizer'); i.type = 'text'; i.maxLength = 120; i.autocomplete = 'off'; i.placeholder = campo; i.setAttribute('aria-label', campo); b.type = 'submit'; F.append(i, b); E.prepend(F); c.campo = F; i.oninput = () => { c.limite = Math.max(c.limite, g.time + 45); }; i.onkeydown = e => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); i.blur(); c.livre(L.length - 1); } };
      F.onsubmit = e => { e.preventDefault(); const t = i.value.trim(); if (!t) return; i.blur(); L.push({ t: 'Escrito', v: { dito: t } }); c.livre(L.length - 1); }; if (!toque) setTimeout(() => { if (c.op) i.focus({ preventScroll: true }); }, 30);
    }
    E.classList.toggle('escrita', !!campo); E.hidden = false; return p;
  }
  veConversa(dt = 1 / 60) {
    const g = this.g, I = g.input, c = this.falando; if (!c) return; const p = g.player; if (g.cut || g.dying || p.st === 'rag' || (g.menuOpen && !c.op) || (c.perto && Math.hypot(c.perto.x - p.pos.x, c.perto.z - p.pos.z) > 7) || c.acto && c.acto !== this.act || c.sala && c.sala !== this.dentro /* a cena acabou ou já se saiu da sala */) { c.ok?.(false); c.desiste?.(); return; }
    if (c.vira && c.foco && !p.car && p.st === 'foot' && !p.aposPose) { const x = c.foco.x - p.pos.x, z = c.foco.z - p.pos.z; if (x * x + z * z > 0.09) p.yaw = dampAngle(p.yaw, Math.atan2(x, z), 7, dt); }
    if (c.op) { const n = c.op.length; if (g.time > c.limite) { c.desiste(); return; } if (c.campo?.contains(document.activeElement)) return; if (c.campo) I.hit.M0 = 0; for (let i = 0; i < n; i++) if (I.pressed('Digit' + (i + 1))) { c.livre(i); return; } const d = (I.pressed('ArrowDown') ? 1 : 0) - (I.pressed('ArrowUp') ? 1 : 0) + Math.sign(I.wheel); if (d) { do { c.i = (c.i + d + n) % n; } while (c.op[c.i].ok === false && c.op.some(o => o.ok !== false)); } I.wheel = 0; for (const b of this.esc.children) b.classList.toggle('activo', b.i === c.i); if (I.pressed('KeyE', 'Enter', 'M0')) { I.hit.KeyE = I.hit.M0 = I.hit.Enter = 0; c.livre(c.i); } return; }
    if (!c.ok) return; const salta = I.pressed('KeyE', 'Enter', 'Space', 'M0'); I.hit.KeyE = I.hit.M0 = I.hit.Space = 0; if ((salta && g.time > c.min) || g.time > c.fim) { /* falas compridas vêm em partes: primeiro a parte seguinte */ if (salta && g.hud.leg.vira()) { c.min = g.time + 0.25; c.fim = g.hud.leg.L.fim; return; } const f = c.ok; c.ok = null; f(true); } else if (!g.input.touch.on || c.fim - g.time > 0.3) g.hud.prompt('<b>E</b> Continuar', 1);
  }

  // Como a personagem do jogador se chama (o perfil pode mudar)
  nome() { return this.m.perfil?.nome || 'Kiala'; }
  // Preço já com as medidas de quem governa a Câmara ('oficina', 'comida', 'catamara', 'mar', 'stop') e com os saldos que houver na cidade. A
  // multa da operação stop e o que se recebe pelo peixe não têm saldo
  preco(tipo, v) { v = this.m.fama?.preco(tipo, v) ?? v; const x = this.m.civica?.preco?.(tipo, v) ?? v, k = this.g.mundo.precos; return k === 1 || tipo === 'stop' || tipo === 'mar' || !(x > 0) ? x : Math.max(10, Math.round(x * k / 10) * 10); }
  // ---------- Dinheiro ----------
  tem(v) { return this.g.player.money >= v; }
  // calado: pagamento sem ninguém à frente (telefone, apostas entre jogadores)
  paga(v, motivo, calado) { const g = this.g; if (g.player.money < v) { g.hud.toast('Não tens kumbu que chegue', 'alerta'); g.audio.ui?.(2); return false; } g.player.money -= v; if (!calado && v > 0) this.maoNaMao(1); g.stats.gasto = (g.stats.gasto || 0) + v; if (motivo) g.hud.toast(`${motivo} · −${fmtKz(v)}`); g.audio.ui?.(1); return true; }
  recebe(v, motivo, calado) { const g = this.g; g.player.money += v; if (!calado && v > 0) this.maoNaMao(-1); if (motivo) g.hud.toast(`${motivo} · +${fmtKz(v)}`, 'bom'); g.audio.ui?.(1); }

  // O que se ganha a trabalhar, em missões, biscates e corridas: nas cidades da internet há horas em que rende a dobrar (js/comum.js).
  // Cada nível (js/mod/nivel.js) junta-lhe 1 %. Vendas, prendas, apostas e o que passa de um jogador para outro não contam
  get rende() { return Math.max(this.g.comum?.vezes || 1, this.m.ofensiva?.vezes || 1, this.m.hoje?.vezes || 1); } /* o evento da cidade, o prémio da roleta (js/mod/ofensiva.js) ou o bairro do dia (js/mod/hoje.js): conta o maior */
  ganho(v) { return Math.round(v * this.rende * (this.m.nivel?.rende || 1)); }
  ganha(v, motivo, calado) { const k = this.rende; this.recebe(this.ganho(v), motivo && k > 1 ? `${motivo} (${k === 2 ? 'a dobrar' : `×${String(k).replace('.', ',')}`})` : motivo, calado); }

  // As notas passam mesmo de mão em mão (js/gente/troca.js). dir: 1 paga quem joga, -1 recebe. Quem está do outro lado é a
  // pessoa com quem se fala, ou se acabou de falar; a pagar, serve também quem estiver ali à frente, calmo
  maoNaMao(dir) {
    const g = this.g, p = g.player, J = p.pos; if (p.car || p.emb || p.guia || p.st !== 'foot' || p.swim || g.troca?.passo?.[0] === 'notas' && g.troca.passo[1] === dir && g.troca.t < 0.3) return; let e = this.m.gente?.conv?.com || (this.falando || g.time - (this.ouviu ?? -9) < 3 ? this.ouvinte : null);
    if (!e && dir > 0 && !this.m.telemovel?.aberto) { let m = 2.1; /* quem está ali a vender ganha a quem só passa */ for (const o of g.peds?.emRedor?.(J.x, J.z, 2.1, []) || []) { const x = o.pos.x - J.x, z = o.pos.z - J.z, r = Math.hypot(x, z) || 1, d = r - (o.tipo === 'venda' || o.keep ? 1.2 : 0); if (o.st === 'idle' && !o.gone && !o.lu?.hostil && r < 2.1 && d < m && (x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) / r > 0.35) { m = d; e = o; } } } if (e) troca(g, e, [['notas', dir]]);
  }
  // Promessa: resolve quando as mãos ficam livres (antes de pegar num prato ou num copo)
  maosLivres() { return new Promise(r => { const t = this.g.troca; t ? t.junta([], r) : r(); }); }

  // ---------- Actividade que toma conta do jogador (pesca, bola, dança…): uma de cada vez ----------
  comeca(nome, fim) { const M = this.g.missions.run; if (this.act || M && !M.deixa?.includes?.(nome) || this.falando || this.g.dying) return false; this.act = { nome, fim }; return true; }
  acaba(motivo) { const a = this.act; if (!a) return; this.act = null; this.g.player.preso = false; this.g.player.guia = null; try { a.fim?.(motivo); } catch (e) { this.erro(a.nome, e); } }
  // ---------- Biscate: missão secundária com as mesmas ferramentas dos capítulos. f(M) devolve Kz ----------
  async biscate(id, titulo, f) {
    const g = this.g, M = g.missions; if (M.run || g.rede?.corrida || this.act || g.dying) { g.hud.toast('Acaba primeiro o que tens em mãos'); return false; } M.run = { bisc: id }; M.guards = []; M.start.visible = false; M.endTaxi(); g.setRoute(); g.hud.banner(titulo, 'Biscate'); g.audio.ui(1); let ok = false; const S = g.stats.bisc ||= {};
    try { const kz = this.ganho(Number(await f(M)) || 0); g.player.money += kz; ok = true; S[id] = (S[id] || 0) + 1; g.audio.success(); g.hud.banner('Feito', `${titulo}${kz ? ' · +' + fmtKz(kz) : ''}`, 'bom'); } catch (e) { const falha = M.falha(e); if (!falha) this.erro(id, e); g.audio.fail(); g.hud.banner('Não deu', falha ? e.message : 'Algo correu mal', 'mau'); } M.finish(); g.save(); this.avisa('biscate', id, ok); return ok;
  }

  // ---------- Salas interiores (ver js/interior.js) ----------
  interior(def) { const s = new Sala(this, def); this.salas.set(def.id, s); if (def.porta) this.lugar({ id: 'porta:' + def.id, r: 1.9, nome: def.nome, ...def.porta, texto: def.porta.texto || `Entrar · ${def.nome}`, faz: () => this.entra(def.id) }); return s; }
  entra(id, o) { return this.salas.get(id)?.entra(o); }
  sai(o) { return this.dentro?.sai(o); }
  // O mundo lá fora continua à volta da porta por onde se entrou
  foco(F, p) { const s = this.dentro; if (s) F.set(s.fora.x, s.fora.y, s.fora.z); else F.copy(p.pos); }

  // ---------- Aplicações do telemóvel ----------
  app(o) { this.apps.set(o.id, { ordem: 50, ...o }); }
  estilo(id, css) { if ($('#css-' + id)) return; const s = el('style', '', css); s.id = 'css-' + id; document.head.append(s); }

  // ---------- Rede: poucos dados, só números, textos curtos e listas pequenas. Quem recebe valida sempre ----------
  poe(chave, valor) { if (JSON.stringify(this.caixa[chave] ?? null) === JSON.stringify(valor ?? null)) return; if (valor === undefined || valor === null) delete this.caixa[chave]; else this.caixa[chave] = valor; this.g.rede.t = 0; }
  evento(chave, ...dados) { this.caixa[chave] = [((this.caixa[chave]?.[0] | 0) % 1e6) + 1, ...dados]; this.g.rede.t = 0; }
  recebeDe(chave, f, evento = false) { this.recebem[chave] = { f, evento }; }
  saida() { const k = Object.keys(this.caixa); if (!k.length) return undefined; const o = {}; let n = 0; for (const c of k) { const l = JSON.stringify(this.caixa[c]).length + c.length + 4; if (n + l > 620) { this.erro('rede cheia: ' + c, new Error('mais de 620 bytes')); continue; } n += l; o[c] = this.caixa[c]; } return o; }
  chegou(a, x) { const nova = !a.xj; a.xj ||= {}; for (const k in x) { const j = JSON.stringify(x[k]); if (a.xj[k] === j) continue; a.xj[k] = j; const r = this.recebem[k]; if (!r || (r.evento && nova)) continue; try { r.evento ? r.f(a, ...(Array.isArray(x[k]) ? x[k].slice(1) : [])) : r.f(a, x[k]); } catch (e) { this.erro('rede ' + k, e); } } for (const k in a.xj) if (!(k in (x || {}))) { delete a.xj[k]; const r = this.recebem[k]; if (r && !r.evento) try { r.f(a, undefined); } catch (e) { this.erro('rede ' + k, e); } } }

  // ---------- Ciclo ----------
  antes(dt) { if (this.g.state === 'play') this.corre('antes', dt); }
  update(dt) {
    const g = this.g; if (g.state !== 'play') return; for (const t of [...this.timers]) if (!t.f || g.time >= t.fim) { this.timers.splice(this.timers.indexOf(t), 1); try { t.f?.(); } catch (e) { this.erro('daqui', e); } }
    this.t -= dt; if (this.t <= 0) { this.t = 0.3; const P = g.player.pos, F = g.focus; this.perto = this.lugares.filter(l => { const q = l.pos || l; return l.sala ? l.sala === this.dentro?.id : Math.hypot(q.x - F.x, q.z - F.z) < 46 || Math.hypot(q.x - P.x, q.z - P.z) < 46; }); this.veDicas(); this.poeAneis(); }
    if (this.falando) this.veConversa(dt); this.dentro?.update(dt); this.corre('update', dt); this.veLugares(); this.avisos(); this.mostraDica(dt); this.solta(dt);
  }
  depois(dt) { if (this.g.state === 'play') this.corre('depois', dt); }
  // Rede de segurança: quem ficou preso sem conversa, cena, trabalho ou guia que o explique volta a mexer-se passados uns segundos
  solta(dt) { const g = this.g, p = g.player; if (!p.preso || this.falando || this.act || this.vista || p.guia || p.agarrado || p.alheio || p.sentado || p.aposPose || p.st !== 'foot' || g.cut || g.dying || g.menuOpen || g.missions.run || this.m.gente?.conv?.com) { this.tPreso = 0; return; } if ((this.tPreso = (this.tPreso || 0) + dt) < 4) return; this.tPreso = 0; p.preso = false; this.erro('preso', new Error('sem motivo há 4 s')); }
  luzes() { const s = this.dentro; if (s) s.luzes(); else if (U.uDentro.value) U.uDentro.value = 0; }
}
