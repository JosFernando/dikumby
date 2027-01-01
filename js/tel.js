// A interface do telemóvel. O jogo é o mesmo; aqui decide-se o que está no ecrã, quando e por quanto tempo: botões redondos só com
// o desenho e só os que servem agora, as acções do sítio ao pé do polegar, e o que há para ler numa faixa estreita ao lado do mapa,
// um texto de cada vez, curto e só quando faz falta. Quem pega nisto pela primeira vez vê dois passos: andar e olhar.
// Troca métodos do Hud e do Núcleo nesta instância. A fila dos recados é a mesma do computador (js/avisos.js). O aspecto está em css/telemovel.css.
import { clamp, wrapAngle } from './util.js';
import { icone, veste, iconeDe } from './icones.js';
import { CADEADO } from './comandos.js';
import { el } from './nucleo.js';
import { Avisos, agora, classe } from './avisos.js';

const $ = s => document.querySelector(s);
const TECLA = { 'Espaço': 'Space', Shift: 'ShiftLeft', Ctrl: 'ControlLeft', Tab: 'Tab', Enter: 'Enter', Clique: 'M0', 'Botão direito': 'M2' };
// Os botões não têm nome escrito. Quando uma dica fala de um deles, o desenho vai ao lado do nome
const BOTAO = { Saltar: 'salta', Bater: 'bate', 'Pontapé': 'pontape', Esquivar: 'esquiva', Guarda: 'guarda', Apontar: 'mira', Disparar: 'dispara', Atirar: 'atira', Recarregar: 'recarrega', Cabo: 'cabo', Entrar: 'carro', Sair: 'sai', Mergulhar: 'mergulha', Mais: 'mais', 'Telemóvel': 'fone', 'Cão': 'cao', 'Rádio': 'radio', 'Música': 'musica', Lanterna: 'lanterna', Luzes: 'farol', Falar: 'fala', Buzina: 'buzina', Nitro: 'nitro', Gestos: 'gesto', Mapa: 'mapa', Vista: 'vista', Capota: 'capota', Mochila: 'mochila', Endireitar: 'vira' };
// O que está na gaveta «Mais»: [tecla, desenho, nome, está ligado?, só aparece se…]
const GAVETA = {
  pe: [['KeyC', 'vista', 'Vista'], ['KeyU', 'musica', 'Música'], ['KeyV', 'gesto', 'Gestos'], ['KeyL', 'lanterna', 'Lanterna', g => g.n.m.apagao?.tocha], ['KeyM', 'mapa', 'Mapa'], ['Ajuda', 'ajuda', 'Comandos']],
  roda: [['KeyR', 'radio', 'Rádio'], ['KeyL', 'farol', 'Luzes', g => g.player.car?.lightsOn], ['KeyO', 'capota', 'Capota', g => g.player.car?.asp?.capAlvo, g => !!g.n.m.capota?.meu()], ['KeyU', 'musica', 'Música'], ['KeyM', 'mapa', 'Mapa'], ['KeyH', 'buzina', 'Buzina'], ['Ajuda', 'ajuda', 'Comandos']],
  resto: [['KeyC', 'vista', 'Vista'], ['KeyU', 'musica', 'Música'], ['KeyM', 'mapa', 'Mapa'], ['Ajuda', 'ajuda', 'Comandos']],
};
// Uma dica que só fala de teclas não serve aqui
// Acções de todos os dias: depois de lidas umas vezes, basta o desenho. [como começa a frase, desenho]
const CORRENTES = [[/^Falar com /, 'fala'], [/^Cumprimentar/, 'gesto'], [/^Assaltar$/, 'mascara'], [/^Meter a mão no bolso$/, 'carteira'], [/^Chamar o táxi$/, 'carro'], [/^(Chamar o piloto|Subir na mota)/, 'mota'], [/^Apanhar um candongueiro$/, 'van'], [/^(Fazer festas|Brincar com|Chamar (?!o |a )) ?/, 'cao'], [/ a capota$/, 'capota'], [/^Pedir uma música$/, 'musica']];
// As únicas dicas que aparecem sem ninguém pedir todas: explicam o que se está a fazer naquele instante. As outras estão no guia
const PRECISAS = /^(t:(heli|aviao|queda|vela|pendura|travessia|servico)|preso|stop|micha|gatuno|apreendida|armaFogo|armaAtira|loja|mochila|boleia$|gente:(?!banga|favor|adoptar))/;
const TECLAS = /<b>(?:[A-Z](?: [A-Z])*|Espaço|Shift|Ctrl|Tab|Enter|Clique|Rato|[Rr]ato \w+|[Bb]otão \w+)<\/b>/;
const AJUDA = [
  ['toca', 'Andar', 'Arrasta o polegar no lado esquerdo. Até ao fim, corre.'], ['vista', 'Olhar', 'Arrasta o resto do ecrã. Dois dedos aproximam ou afastam.'],
  ['salta', 'Saltar', 'Em frente a um muro ou carro, trepa.'], ['bate', 'Bater', 'Segura para um murro mais forte. Com arma na mão, dispara.'],
  ['pontape', 'Pontapé, esquiva e guarda', 'Só aparecem durante uma luta.'], ['carro', 'Entrar e sair', 'Aparece ao pé de um carro, mota ou barco. Em andamento, segura o botão para te atirares.'],
  ['', 'Travar a câmara', 'O cadeado azul: a personagem olha para onde tu olhas.'], ['cabo', 'Cabo', 'Aparece quando há algo para puxar.'],
  ['acelera', 'Conduzir', 'A alavanca da esquerda vira. À direita tens acelerar e travar. Com o carro parado, o travar passa a marcha-atrás.'], ['nitro', 'Nitro e buzina', 'Aparece por cima do acelerador quando está cheio. A buzina está em Mais.'],
  ['mapa', 'Mapa', 'Toca no mapa do canto. Um toque marca o destino.'], ['fone', 'Telemóvel', 'Mensagens, contactos, banco e o que há para fazer.'],
  ['mochila', 'Mochila', 'O que levas: comida, prendas e ferramentas. O número diz quantas coisas lá vão.'], ['mais', 'Mais', 'Vista, música, gestos e lanterna. No carro: rádio, luzes e buzina.'], ['cao', 'Cão', 'Aparece quando tens um. Um toque chama-o, segurar dá ordens.'],
];
const IPHONE = 'No iPhone, para ecrã inteiro: Partilhar e «Adicionar ao ecrã principal».';

export class Tel extends Avisos {
  constructor(g) {
    super(g); const H = this.H, n = g.n, R = this.R = $('#touch'), I = g.input, hud = $('#hud'); this.est = {}; this.bolhas = []; this.bolhaT = 0; this.dz = new Map(); this.ruaN = 0; this.ruaP = 0;
    for (const b of document.querySelectorAll('[data-i]')) if (!b.querySelector('.ic')) b.insertAdjacentHTML('afterbegin', icone(b.dataset.i));
    const bt = (k, i, nome, cl = '') => { const b = el('button', cl); b.type = 'button'; b.dataset.k = k; if (i) veste(b, i, nome); return b; };
    this.entra = bt('KeyF', 'carro', 'Entrar no carro', 'entra'); R.querySelector('.mao.pe').append(this.entra); this.lant = bt('KeyL', 'lanterna', 'Lanterna', 'so-escuro'); R.querySelector('.cima').prepend(this.lant);
    // As acções do sítio, em pastilhas com o desenho e o nome
    const P = this.pr = $('#prompt'), L = this.ac = el('div'), pas = (k, i, t, cl) => { const b = bt(k, '', '', cl); b.innerHTML = icone(i); b.append(el('span', '', t)); b.hidden = true; return b; }; L.id = 'accoes'; this.vira = pas('KeyX', 'vira', 'Endireitar o carro', 'vira'); this.salta = pas('KeyJ', 'sai', 'Saltar a cena', 'salta'); L.append(P, this.vira, this.salta); hud.append(L);
    const mw = $('#mapwrap'), a = el('i', 'abre'); mw.dataset.k = 'KeyM'; mw.setAttribute('role', 'button'); mw.setAttribute('aria-label', 'Abrir o mapa'); a.innerHTML = icone('mapa'); mw.append(a);
    // Mapa e conta-quilómetros mais pequenos no ecrã: desenham-se com letras e sinais maiores em proporção
    H.mm.dataset.s = 150; H.sp.dataset.s = 120; for (const c of [H.mm, H.sp]) c.width = c.height = c.dataset.s * H.dpr; H.ik = 1.15; H.zk = 0.85; H.kr = 0.13; H.mq = true; $('#hp span').innerHTML = icone('vida');
    H.nomeBarra = (e, t, v) => { if (e.dataset.t === t && e.childElementCount) return; e.dataset.t = t; e.innerHTML = icone(v ? 'carro' : 'folego'); e.setAttribute('aria-label', t); };
    H.toast = (txt, k = '') => this.poe({ txt, k });
    H.hint = (h, s = 6, toque) => { const t = toque || (h && !/<b>/.test(h) ? h : ''); if (t) this.poe({ txt: t, k: 'dica', p: 1, ja: true, seg: Math.min(s, 6), gr: 'dica' }); };
    H.vehicle = t => { if (t && !this.modelos.has(t)) { this.modelos.add(t); const c = g.player.car; this.poe({ txt: t, i: c && (c.boat || c.voa) ? 'entra' : 'carro', p: 0, seg: 2.2, gr: 'carro' }); } };
    H.drift = (p, pay) => { if (pay >= 100) this.poe({ txt: `Derrapagem +${pay} Kz`, k: 'bom', p: 0, seg: 1.8, gr: 'salto' }); };
    H.zona = (b, s) => this.placa(b, s); H.rua = dt => this.rua(dt); H.objective = (t, s) => this.objectivo(t, s); H.prompt = (h, low) => this.aviso(h, low);
    // Ao lado do objectivo, enquanto está aberto e há um sítio para onde ir: ligar e desligar as setas
    const X = this.st = el('button', 'st'); X.type = 'button'; X.innerHTML = icone('setas'); X.append(el('span', '', 'Setas')); X.onclick = e => { e.stopPropagation(); g.rumo.liga(); this.obT = agora() + 4000; };
    /* recolhido, um toque volta a abri-lo; aberto, mostra os passos todos do que se está a fazer */ this.ob.onclick = () => { if (this.ob.classList.contains('curto')) { this.ob.classList.remove('curto'); this.obT = agora() + 6000; } else this.verPassos(); };
    /* o que aparece logo a seguir a um toque num destes é resposta, e a resposta vê-se sempre */ const RESPOSTA = '#hud [data-k],#hud button,#gaveta,#nmenu,.sheet,.entra,#touch [data-k=KeyF],#touch [data-k=KeyQ],#touch [data-k=KeyI]'; I.aoAjuda = () => { if (g.menuOpen || g.state !== 'play') return; this.gaveta(false); g.pause(true); const K = $('#keys'), f = K.querySelector('[data-close]'), o = f.onclick; $('#pause').hidden = true; K.hidden = false; /* aberta daqui, fechar volta logo ao jogo */ f.onclick = () => { f.onclick = o; if ($('#pause').hidden) g.resume(); else o(); }; }; I.aoMais = () => this.gaveta(!this.gav); I.aoTocar = (x, y) => this.toque(x, y); addEventListener('pointerdown', e => { const X = e.target; if (X?.closest?.(RESPOSTA)) this.tocou = agora(); if (this.gav && !X?.closest?.('#gaveta,[data-k=Mais]')) this.gaveta(false); const F = this.fr ??= $('#frases'); if (F && !F.hidden && !X?.closest?.('#frases,#falar')) g.rede.frases(false); }, true); addEventListener('resize', () => { this.rt = -1; });
    this.ajuda(); this.definicoes(); this.medidas(); this.saidas();
  }
  // A altura que se vê mesmo, sem as barras do navegador nem o teclado: os painéis e o telefone do jogo regem-se por ela (--alt, --topo)
  medidas() {
    /* o teclado só encolhe a página de fora: com o jogo deitado a sério é por ela que se mede; com ele rodado, quem escreve é a caixa de fora (telemovel.html) */ const D = (() => { try { return window.parent !== window && window.parent.__deitado; } catch { return null; } })(), F = D ? window.parent.visualViewport : null, V = window.visualViewport, d = document.documentElement.style, mede = () => { const v = F && !D.ao() ? F : V, h = Math.round(v ? Math.min(innerHeight, v.height * v.scale) : innerHeight), y = Math.max(0, Math.round(v?.offsetTop || 0)); if (h < 60 || (h === this.altura && y === this.desvio)) return; this.altura = h; this.desvio = y; d.setProperty('--alt', h + 'px'); d.setProperty('--topo', y + 'px'); document.body.classList.toggle('teclado', h < innerHeight - 90); const c = document.activeElement?.closest?.('.fone')?.querySelector('.corpo'); if (c) c.scrollTop = 1e6; };
    // O iPhone sobe a página para mostrar a caixa de texto e às vezes deixa-a subida: os botões viam-se num sítio e respondiam noutro
    const direita = () => { if (document.activeElement?.matches?.('input,textarea')) return; for (const w of [window, window.parent]) try { if (w.scrollX || w.scrollY || w.visualViewport?.offsetTop) w.scrollTo(0, 0); } catch { /* página de outro sítio */ } mede(); }; addEventListener('focusout', () => { for (const s of [60, 350, 900]) setTimeout(direita, s); });
    mede(); addEventListener('resize', mede); addEventListener('orientationchange', () => setTimeout(mede, 300)); for (const v of [V, F]) for (const k of ['resize', 'scroll']) v?.addEventListener(k, mede);
  }
  // Sair de um painel com naturalidade: um toque fora do telefone do jogo fecha-o, e o «voltar» do aparelho recua uma página de cada vez.
  // O jogo guarda uma entrada no histórico; só a partir da pausa ou do título é que «voltar» sai da página
  saidas() {
    const g = this.g, n = g.n, V = n.veu; let posto = false; const poe = () => { if (!posto) try { history.pushState({ dikumby: 1 }, ''); posto = true; } catch { /* página sem histórico */ } };
    V.addEventListener('click', e => { const h = n.pilha[0]; if (e.target === V && h?.folha.classList.contains('fone') && agora() - h.t0 > 350) n.fechaPilha(); });
    addEventListener('pointerup', () => { if (g.state === 'play' && $('#pause').hidden) poe(); }, { passive: true }); addEventListener('popstate', () => { if (!posto) return; posto = false; if (this.recua()) poe(); });
    // Com o ecrã inteiro, o «voltar» do Android só o desliga: quem o carregou com um painel aberto queria fechá-lo
    const D = window.__cheio?.doc || document; D.addEventListener('fullscreenchange', () => { if (!D.fullscreenElement && g.state === 'play' && n.pilha.length && !document.hidden) n.volta(); });
  }
  recua() {
    const g = this.g; if (g.state !== 'play') return false; if (this.gav) { this.gaveta(false); return true; } if (!$('#pause').hidden && $('#opts').hidden && $('#keys').hidden && !g.n.pilha.length) return false;
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); return true;
  }
  // Depois de os módulos porem as coisas deles no ecrã
  monta() {
    const a = $('#arma'), c = $('#co span'), f = $('#falar'); if (a) { a.dataset.k = 'Tab'; a.setAttribute('role', 'button'); a.setAttribute('aria-label', 'O que levo na mão'); } if (c) c.innerHTML = icone('guarda'); if (f) veste(f, 'fala', 'Falar'); const p = $('#pmapa'); if (p) p.onclick = () => { this.g.resume(); this.g.toggleMap(); };
  }

  // O botão «Falar» fecha o painel que abriu: com ele aberto passa a cruz, mesmo a jogar só
  fala(on) { const f = $('#falar'); if (!f) return; f.hidden = !on && !this.g.rede.on; f.setAttribute('aria-expanded', !!on); veste(f, on ? 'fecha' : 'fala', on ? 'Fechar' : 'Falar'); }
  // Começou um jogo
  // Um só pedal para travar e recuar: em andamento trava; com o carro parado passa a dizer «Marcha-atrás». Um toque no telefone avisa da troca
  pedalRe(v) {
    const f = v.fwdSpeed ?? v.speed ?? 0, S = this.est, T = agora(); if (Math.abs(f) > 0.5 && v.gear !== -1) S.reT = T; const re = f < -0.3 || v.gear === -1 || (f < 0.6 && T - (S.reT || 0) > 220 && !this.g.input.throttle);
    if (re === S.re) return; const b = this.pTrava ||= this.R.querySelector('.mao.roda .trava'); S.re = re; b.classList.toggle('recua', re); veste(b, re ? 're' : 'trava', re ? 'Marcha-atrás' : 'Travar'); if (re && b.classList.contains('on')) this.g.input.treme(0.2);
  }
  chega() { this.bolhas.length = 0; this.ditos = new Map(); }

  // ---------- Só o essencial ----------
  // Por omissão o ecrã está calado: fica o que é urgente, o que responde a um toque e o que a história precisa. O resto não aparece, nada se
  // repete, e as mensagens do telefone contam-se no botão dele. Em Definições, «Todas» volta a mostrar tudo
  get calado() { return this.g.opt.msg !== 'todas'; }
  cala(o, T) {
    if (!this.calado || this.g.menuOpen || o.p >= 3) return false; if (o.k === 'fone') { if (!o.ja) return true; const t = o.txt || ''; o.txt = t.length > 48 ? t.slice(0, 46).replace(/[\s,.;:]+\S*$/, '') + '…' : t; return false; }
    if (o.k === 'radio' || o.k === 'dica' ? !o.ja : o.p < 1) return true; if (o.k === 'dica' || o.k === 'feito' || T - (this.tocou ?? -1e9) < 2500) return false;
    const D = this.ditos ??= new Map(); if (T - (D.get(o.ch) ?? -1e9) < 120000 || T - (this.solto ?? -1e9) < 15000) return true; D.set(o.ch, T); this.solto = T; return false;
  }
  dura(o) { if (!this.calado || this.g.menuOpen) return super.dura(o); const n = ((o.t || '') + (o.txt || '')).replace(/<\/?b>/g, '').length; return o.k === 'dica' ? clamp(2 + n * 0.055, 3.5, 6.5) : clamp(1.4 + n * 0.055, 2, o.p >= 3 ? 5 : 4.2); }
  // Enquanto há uma fala no ecrã, os recados esperam
  tapa(o) { return super.tapa(o) || (this.calado && o.p < 3 && !this.g.menuOpen && !!this.g.hud.leg.L); }
  // Corre em tempo real, também em pausa e nos menus
  corre(T, dt, play, me) {
    const g = this.g, n = g.n, F = play && n.falando; classe(this.B, 'todas', !this.calado); if (this.calado) this.bolhas.length = 0; classe(this.B, 'conversa', F?.vira); classe(this.B, 'cena', play && (g.cut || n.cine) && n.vista && !F); classe(this.B, 'espera', F && !F.op && T - (this.esp || 0) < 400);
    for (const [b, t] of this.dz) if (T > t) { b.classList.remove('diz'); this.dz.delete(b); } if (!play) return;
    /* o objectivo só começa a contar quando já não há fala para ler */ if (this.obT && g.hud.leg.aLer) this.obT += dt; if (this.obT && T > this.obT) { this.obT = 0; this.ob.classList.add('curto'); } if (this.ruaT && T > this.ruaT) { this.ruaT = 0; classe(this.H.re, 'some', true); } if (this.saltaT && (T > this.saltaT || !g.cut)) { this.saltaT = 0; this.salta.hidden = true; } if (this.gav && (me || g.cut || F)) this.gaveta(false);
    { const X = this.st, ob = this.ob, q = !ob.hidden && !ob.classList.contains('curto') && !!g.rumo && !!(g.goal || g.missions.mark.visible); if (q && X.parentNode !== ob) ob.append(X); if (X.hidden === q) X.hidden = !q; if (q) { const on = g.rumo.on; classe(X, 'off', !on); if (X.on !== on) { X.on = on; X.setAttribute('aria-pressed', on); X.setAttribute('aria-label', on ? 'Esconder as setas' : 'Mostrar as setas'); } } }
    if (this.bolhas.length && T > this.bolhaT && !me && !g.cut && !F) { this.diz(this.bolhas.shift(), 2.1); this.bolhaT = T + 2250; }
  }

  // ---------- Dicas ----------
  // As que só falam de teclas não servem aqui; ao lado do nome de um botão vai o desenho dele
  dizDica(o) { return o.toque || (TECLAS.test(o.txt) ? '' : o.txt); }
  dicas(dt) { const n = this.g.n; if (this.calado && n.fila.length) { n.fila = n.fila.filter(o => PRECISAS.test(o.id)); if (!n.fila.length) { n.dicaA = null; return; } } super.dicas(dt); }
  enfeita(s) { for (const b of s.querySelectorAll('b')) if (BOTAO[b.textContent]) b.insertAdjacentHTML('afterbegin', icone(BOTAO[b.textContent])); }

  // ---------- Acções do sítio ----------
  // As de todos os dias escrevem-se por extenso das primeiras três vezes; depois fica o desenho, que ocupa um quarto do espaço
  jaLeu(d, t) { const V = this.g.opt.vistos ||= {}, k = 'a:' + d, T = agora(); if ((V[k] || 0) > 3) return true; if (t !== this.leuT || T - this.leuQ > 20000) { V[k] = (V[k] || 0) + 1; this.leuT = t; } this.leuQ = T; return V[k] > 3; }
  aviso(h, low) {
    const H = this.H, g = this.g, P = this.pr, F = g.n.falando; if (low && H.pf) return; H.pf = !low; H.pn = g.time; H.pt = 0.15; if (F && !F.op && /Continuar$/.test(h)) { this.esp = agora(); P.hidden = true; H.ph = null; return; }
    // No meio de uma luta ninguém quer conversa
    if (g.input.emLuta && !F && /^<b>E<\/b> (?:Falar|Ajudar|Cumprimentar)[^·]*$/.test(h)) { P.hidden = true; H.ph = null; return; }
    if (H.ph !== h) {
      H.ph = h; const L = h.split(' · <b>').map((s, i) => /^<b>(.*?)<\/b>\s*(.*)/.exec(i ? '<b>' + s : s) || [0, '', s]), C = [...P.children]; L.forEach(([, k, t], i) => {
        const q = k ? TECLA[k] || (/^\d$/.test(k) ? 'Digit' : 'Key') + k : ''; let b = C[i]; if (!b || (b.dataset.k || '') !== q) { const novo = el(q ? 'button' : 'span', q ? '' : 'aviso'); if (q) { novo.type = 'button'; novo.dataset.k = q; novo.append(el('span')); } b ? b.replaceWith(novo) : P.append(novo); b = novo; }
        if (!q) { b.innerHTML = t; return; } const s = b.lastElementChild; s.innerHTML = t; const x = s.textContent, r = CORRENTES.find(c => c[0].test(x)), d = r ? r[1] : iconeDe(x), [a, ...m] = x.split(' · '); /* «Ver a ementa · Roulotte Kuya»: o letreiro está à vista. Preços e distâncias ficam */ if (this.calado && m.length && x.length > 24 && !/\d/.test(m.join(''))) s.textContent = a; b.setAttribute('aria-label', x); classe(b, 'ico', !!r && this.calado && !this.g.opt.nomes && this.jaLeu(d, x)); if (b.dataset.d !== d) { b.dataset.d = d; b.querySelector('.ic')?.remove(); b.insertAdjacentHTML('afterbegin', icone(d)); }
      }); while (P.children.length > L.length) P.lastElementChild.remove(); classe(P, 'linha', [...P.children].every(b => b.classList.contains('ico')));
    } P.hidden = false;
  }

  // ---------- Objectivo e placa da rua ----------
  // O objectivo lê-se inteiro uns segundos e recolhe-se num alvo pequeno; um toque volta a abri-lo. Quando muda só a conta («2 de 5»), espreita
  tecla() {}
  lembra() { if (this.ob.hidden) return; super.lembra(); this.ob.classList.remove('curto'); this.obT = agora() + 4500; }
  objectivo(t, s) {
    const era = this.obA, novo = super.objectivo(t, s), T = agora(); t = this.obA; if (this.obA === era && this.ob.querySelector('.ic')) return novo; if (novo && this.obG) { /* o guia lê-se uma vez; quando volta depois de um serviço, vem já recolhido */ const V = this.obV ||= {}, ja = V[t]; V[t] = 1; if (ja) { this.ob.classList.add('curto'); this.obN = T; return true; } } if (novo) { this.ob.classList.remove('curto'); this.obT = T + clamp(2600 + t.length * 60, 4000, 8500); return true; }
    if (t && T - (this.obN ?? -1e9) > 4000 && this.ob.classList.contains('curto')) { this.ob.classList.remove('curto'); this.obT = T + 2400; } this.obN = T; return false;
  }
  placa(a, b, seg = 4.5) { if (this.calado) { const T = agora(); if (T < (this.plT || 0) || this.g.hud.leg.L) return; this.plT = T + 40000; b = ''; seg = 2.6; } /* o nome já está escrito em grande, ou estão a ser dados os primeiros passos */ const B = $('#banner'); if (this.passo || (B && !B.hidden && B.firstChild?.textContent === a)) return; const T = agora(), e = this.H.re || this.fazRua(); e.firstChild.textContent = a || ''; e.lastChild.textContent = b || ''; e.hidden = !a && !b; classe(e, 'some', false); this.ruaT = T + seg * 1000; this.ruaP = T + 25000; }
  fazRua() { const e = this.H.re = el('p', 'some'); e.id = 'rua'; e.append(el('b'), el('span')); $('#left').append(e); return e; }
  rua(dt) { if (this.calado) return; const H = this.H, g = this.g; H.rt = (H.rt || 0) - dt; if (H.rt > 0) return; H.rt = 0.5; if (!H.re) this.fazRua(); if (g.n.dentro || this.passo) return; const F = g.focus, q = g.traffic.roads.nearestEdge(F.x, F.z), r = q && q.d < q.e.hw + 16 ? q.e.nome || '' : ''; if (r !== this.ruaA) { this.ruaA = r; this.ruaN = 0; return; } if (r && r !== this.ruaV && ++this.ruaN > 5 && agora() > this.ruaP) { this.ruaV = r; this.placa(r, '', 3.5); } }

  // ---------- Toques e gaveta ----------
  // Um toque curto fora dos botões: passa à fala seguinte, ou oferece saltar a cena
  toque(x, y) {
    const g = this.g, n = g.n, F = n.falando, I = g.input; if (F) { if (!F.op) I.hit.KeyE = 1; return; } if (g.cut) { if (n.vista) { this.salta.hidden = false; this.saltaT = agora() + 3000; } return; } const s = $('#say'); if (s.hidden) return; const r = s.getBoundingClientRect(); if (x > r.left - 24 && x < r.right + 24 && y > r.top - 24 && y < r.bottom + 24) I.hit.KeyJ = 1;
  }
  gaveta(on) {
    const g = this.g, R = this.R, m = R.querySelector('[data-k=Mais]'); if (!!this.gav === !!on) return; this.gav?.remove(); this.gav = null; m?.setAttribute('aria-expanded', !!on); if (!on) return; const G = this.gav = el('div'), md = R.dataset.modo; G.id = 'gaveta';
    for (const [k, i, nome, liga, so] of GAVETA[R.dataset.voo ? 'resto' : md === 'pe' ? 'pe' : md === 'carro' ? 'roda' : 'resto']) { if (so && !so(g)) continue; const b = el('button', liga?.(g) ? 'on' : ''); b.type = 'button'; b.dataset.k = k; b.innerHTML = icone(i); b.append(el('span', '', nome)); G.append(b); } /* a buzina toca-se as vezes que se quiser */ G.addEventListener('pointerup', e => { if (!e.target.closest?.('[data-k=KeyH]')) setTimeout(() => this.gaveta(false), 90); }); R.append(G); g.audio.ui?.(0);
  }
  // O nome de um botão em balão, ao lado dele. Com id, só das primeiras duas vezes que o botão aparece
  diz(b, seg = 3.5, id) { if (id && this.passo) return; if (typeof b === 'string') b = this.R.querySelector(b); if (!b) return; if (id) { const V = this.g.opt.vistos ||= {}; if ((V[id] || 0) > 1) return; V[id] = (V[id] || 0) + 1; } b.classList.add('diz'); this.dz.set(b, agora() + seg * 1000); }

  // ---------- Que botões servem agora (cinco vezes por segundo, a partir de Input.modo) ----------
  ve() {
    const g = this.g, p = g.player, R = this.R, v = p.car, T = g.time, S = this.est, V = (c, on) => { on = !!on; if (!!S[c] === on) return false; S[c] = on; R.classList.toggle(c, on); return on; };
    const q = !v && p.st === 'foot' && !p.agarrado ? p.nearestCar() : null, c = q && !q.exposto && q.speed < 9 && (!q.chamado || q.chamado.convite) ? q : null; if (c) { const k = c.S.kind, mar = c.boat && !c.voa; veste(this.entra, mar ? 'entra' : 'carro', c.chamado ? c.chamado.convite : c.remoto ? 'Apanhar boleia' : k === 'heli' || k === 'aviao' ? 'Entrar no aparelho' : mar ? 'Subir a bordo' : c.S.W < 1 ? 'Montar' : 'Entrar no carro'); } if (V('perto', c)) this.diz(this.entra, 3.5, 'entra');
    const nada = !v && p.swim; if (V('nada', nada)) this.diz('.mao.pe [data-k=KeyZ]', 3.5, 'mergulha'); V('preso', !!g.cable && !g.cable.atado); V('acto', !v && p.guia && g.n.act && !g.n.m.futebol?.j); if (S.lant !== !!g.n.m.apagao?.tocha) { S.lant = !!g.n.m.apagao?.tocha; this.lant.setAttribute('aria-pressed', S.lant); } this.vira.hidden = !(v && !p.alheio && v.podeEndireitar);
    classe(this.B, 'volante', v); if (v && !v.voa) this.pedalRe(v); V('devagar', v && (v.speed < (S.devagar ? 7 : 3) || (v.health ?? 100) < 30));
    // Cabo: só com um alvo certo e parado à frente (ou atrás do carro), e não pisca quando se passa por ele
    const al = g.cable || g.n.dentro ? null : v ? v.boat || p.alheio || v.speed > 3 ? null : p.atras?.() : nada || p.st !== 'foot' || p.speed > 2.6 ? null : p.alvoCabo?.(9); if (al) { this.cb0 ??= T; this.cb1 = T; } else if (T - (this.cb1 ?? -9) > 1.2) this.cb0 = undefined; if (V('podecabo', this.cb0 !== undefined && this.cb1 - this.cb0 > 0.5)) this.diz(v ? '.mao.roda .so-cabo' : '.mao.pe .so-cabo', 3.5, 'cabo');
    const nt = v && !p.alheio && !v.voa ? v.nitro || 0 : 0; if (V('temnitro', S.temnitro ? (nt > 0.02 && v.speed > 2) || !!R.querySelector('.so-nitro.on') : nt > 0.3 && v.speed > 7)) this.diz('.so-nitro', 3, 'nitro'); if (g.input.emLuta && !S.lutou) { for (const [k, i] of [['KeyX', 'pontape'], ['KeyZ', 'esquiva']]) this.diz(`.mao.pe [data-k=${k}]`, 3.5, i); } S.lutou = g.input.emLuta;
    // Barras só quando falta alguma coisa
    const cheio = v ? (v.health ?? 100) >= 95 : p.stam >= 0.99; if (!cheio) this.ct = T; classe($('#hp'), 'cheia', p.health >= 99); classe($('#st'), 'cheia', cheio && T - (this.ct ?? -9) > 1.5); this.passos(T);
  }

  // ---------- Primeiros passos: andar e olhar, uma vez por aparelho. Com «Todas», também o nome dos botões ----------
  passos(T) {
    const g = this.g, p = g.player, I = g.input, t = g.stats.tut ||= {}, v = p.car; if (v && !v.boat && !p.alheio && !v.voa && !t.passosR && !this.R.dataset.voo) { t.passosR = 1; this.bolhas = ['.anda', '.trava', '[data-k=KeyF]'].map(s => '.mao.roda ' + s); this.bolhaT = agora() + 500; }
    if (!this.passo) return; const pode = !g.cut && !g.menuOpen && !g.n.falando && !g.n.act && !v && !p.emb && !g.n.m.roubos?.activo && p.st === 'foot'; let S = this.ps; if (!S) { if (!pode) return; S = this.ps = { i: 0, e: null }; } const vai = (i, cl, txt) => { S.e?.remove(); S.e = null; S.i = i; S.t = T; S.x = p.pos.x; S.z = p.pos.z; S.y = p.cam.yaw; S.s = 0; if (!cl) return; const e = S.e = el('p', 'passo ' + cl); e.innerHTML = icone(cl === 'setas' ? 'sobe' : 'toca'); e.append(el('span', '', txt)); $('#hud').append(e); };
    const fim = () => { S.e?.remove(); this.passo = 0; this.ps = null; t.passos = 1; g.opt.passosT = 1; g.guardaOpt?.(); }; if (v || g.opt.passosT) { fim(); return; } if (S.e) S.e.hidden = !pode; if (S.i > 2 && g.n.m.telemovel?.h) { fim(); return; } if (!pode) return;
    if (!S.i) vai(1, 'anda', 'Arrasta para andar'); else if (S.i === 1) { if (Math.hypot(p.pos.x - S.x, p.pos.z - S.z) > 2.5 || T - S.t > 12) vai(2, 'olha', 'Arrasta para olhar em volta'); } else if (S.i === 4) { if (!g.rumo.n || S.d - g.rumo.d > 7 || T - S.t > 11) vai(3, 'fone', 'Aqui vês o que há para fazer'); } else if (S.i === 3) { if (T - S.t > 11) fim(); } else if (S.i === 2) { if (I.dedos?.size) S.s += Math.abs(wrapAngle(p.cam.yaw - S.y)); S.y = p.cam.yaw; if (S.s > 0.6 || T - S.t > 9) { S.d = g.rumo?.n ? g.rumo.d : 0; if (S.d) vai(4, 'setas', 'Segue as setas cor de laranja'); else if (g.n.m.caminho) vai(3, 'fone', 'Aqui vês o que há para fazer'); else fim(); this.bolhas = ['.mao.pe [data-k=Space]', '.mao.pe [data-k=M0]', '.mao.pe .cadeado', '[data-k=Mais]']; this.bolhaT = agora() + 700; } }
  }

  // ---------- Ajuda e definições ----------
  ajuda() { const A = $('#toque-ajuda'); if (!A) return; for (const [i, t, x] of AJUDA) { const p = el('p'), d = el('i'), s = el('span'); d.innerHTML = i ? icone(i) : CADEADO; if (!i) d.className = 'azul'; s.append(el('b', '', t), x); p.append(d, s); A.append(p); } }
  definicoes() {
    const g = this.g, O = g.opt, C = window.__cheio, N = $('#o-nomes'), X = $('#o-cheiot'), J = $('#instala'); if (N) { N.checked = !!O.nomes; classe(this.B, 'nomes', O.nomes); N.oninput = () => { O.nomes = N.checked; classe(this.B, 'nomes', O.nomes); g.guardaOpt(); }; } if (!C) { $('#ecrat')?.remove(); return; }
    if (X) { X.checked = O.cheioT !== false; X.oninput = () => { O.cheioT = C.quer = X.checked; g.guardaOpt(); X.checked ? C.abre() : C.fecha(); }; } if (J) J.onclick = async () => { const p = C.pedido; if (!p) return; C.pedido = null; try { await p.prompt(); } catch { /* o navegador já não deixa */ } ve(); };
    const ve = () => { const so = C.sozinho(), sem = !C.pode && !so; $('#iphone').hidden = !sem; if (X) X.closest('label').hidden = !C.pode || so; if (J) J.hidden = !C.pedido || so; $('#ecrat').hidden = so && !C.pedido; }; if (!C.pode && !C.sozinho()) $('#noecra')?.before(el('p', 'fine iphone', IPHONE)); C.mudou = ve; ve();
  }
}
