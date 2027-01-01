// Entrada no jogo. O botão grande do menu é «Jogar online»: um toque e está-se na cidade com as outras pessoas, já com o link para os amigos
// feito. Ao lado ficam as salas (a cidade de toda a gente, as partilhadas que a malta abriu e a privada) e o jogo a solo.
// Quem chega por um link vai ter com quem o mandou: ficam amigos sem terem de se procurar um ao outro.
import { el, rico } from '../nucleo.js';
import { titulo } from '../comum.js';
import { com } from '../gente/vias.js';
import { le } from '../perfil/aspecto.js';
import { regra } from '../perfil/quem.js';
import { PLACES } from '../city.js';
import { codigoBom, eAberta, limpaCodigo, nomeCidade, novaPartilhada, prova } from '../nuvem.js';
import { icone } from '../icones.js';
import { TEL } from '../versao.js';
import { CSS as CSS_AMIGOS } from '../convida.js';
import { CONVITE, ACEITA } from './papo.js';

const $ = s => document.querySelector(s), { hypot } = Math, gente = n => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`;
// Onde a malta se costuma juntar. Fora ficam os sítios que não são para isso (memorial, palácio, hospitais, aeroporto)
const PONTOS = ['marginal', 'ilha', 'mutamba', 'ginga', 'mercado', 'coqueiros', 'chicala', 'samba', 'catambor', 'independencia', 'cidadela', 'congolenses', 'saopaulo', 'sambizanga', 'hoji', 'cazenga', 'rangel', 'viana', 'zango', 'cacuaco', 'sequele', 'talatona', 'camama', 'kilamba', 'bita', 'benfica', 'miradouro', 'estadio', 'mussulo'];
const CSS = `
#linkja{position:absolute;left:50%;top:74px;transform:translateX(-50%);display:flex;align-items:center;gap:12px;max-width:min(560px,70vw);padding:8px 8px 9px 16px;border-radius:14px;background:rgba(14,40,52,.9);pointer-events:auto;text-shadow:none;animation:linkja .3s ease-out}#linkja[hidden]{display:none}@keyframes linkja{from{opacity:0;transform:translate(-50%,-14px)}}
#linkja strong{display:block;font-size:19px;line-height:1.1;font-weight:800}#linkja small{display:block;font-size:15.5px;line-height:1.15;font-weight:600;opacity:.9}#linkja button{flex:none;min-height:42px;padding:4px 16px;border-radius:10px;font-size:18px;text-align:center}#linkja .x{width:42px;padding:0;display:grid;place-items:center;background:rgba(247,241,227,.12)}#linkja .x .ic{width:20px;height:20px}
.toque #linkja{left:var(--lx);transform:none;animation-name:linkjat;top:calc(8px + var(--st));gap:9px;padding:5px 5px 6px 13px;max-width:min(440px,calc(100vw - 366px - var(--sl) - var(--sr)))}@keyframes linkjat{from{opacity:0;transform:translateY(-14px)}}.toque #linkja strong{font-size:16px}.toque #linkja small{font-size:13.5px}.toque #linkja button{min-height:38px;padding:3px 12px;font-size:16px}.toque #linkja .x{width:38px}#linkja .go{display:flex;align-items:center;justify-content:center;gap:8px}#linkja .go .ic{width:19px;height:19px;flex:none}
@media(max-width:700px){.toque #linkja small,.toque #linkja .go span{display:none}.toque #linkja .go,.toque #linkja .x{width:38px;padding:0}.toque #linkja strong{font-size:14.5px}}
#linkja small b{display:inline-block;background:var(--salt);color:#12303c;border-radius:4px;padding:0 6px;margin-right:2px;font-weight:800}body:is(.cena,.conversa) #linkja{display:none}
@media (prefers-reduced-motion:reduce){#linkja{animation:none}}
#t-rua{display:flex;align-items:center;gap:11px;margin-top:13px;font-size:17px;line-height:1.15;font-weight:600}#t-rua[hidden]{display:none}#t-rua b{font-weight:600}.caras{display:flex;flex:none;padding-left:9px}.caras i{position:relative;display:grid;place-items:center;width:36px;height:36px;margin-left:-9px;border-radius:50%;background:#12384a;box-shadow:0 0 0 2px var(--salt);overflow:hidden;font:800 16px var(--ui);color:var(--salt)}.caras canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0}.caras canvas.feita{opacity:1;background:#12384a}
.row.comcaras{align-items:center}.row.comcaras>span:not(.caras){min-width:0;flex:1}.row.comcaras small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.row.comcaras .caras{flex:none;margin-right:12px}.toque .row.comcaras .caras{margin-right:9px;padding-left:7px}
.toque #t-rua{margin-top:8px;font-size:14px;gap:8px}.toque .caras i{width:24px;height:24px;margin-left:-7px;font-size:12px;box-shadow:0 0 0 1.5px var(--salt)}
.salas .corpo>div>.row em{white-space:nowrap}.salas .nota.aviso{margin-top:14px;padding-top:12px;border-top:1px solid rgba(247,241,227,.18)}
.toque .salas .nota.aviso{margin-top:9px;padding-top:8px}`;

export default class Entrada {
  constructor(g) { this.g = g; this.conv = undefined; this.dei = false; this.viu = new Set(); this.tp = 0; this.achei = null; this.ir = null; this.car = 0; this.malta = 0; g.n.estilo('amigos', CSS_AMIGOS); g.n.estilo('entrada', CSS); }
  // A ponte da internet. Na rede de casa e na página do claude.ai entra-se pela sala antiga (main.js, lobby)
  get P() { const P = this.g.rede.ponte; return P?.nuvem ? P : null; }

  // ---------- Menu inicial ----------
  // Chamado uma vez, quando os botões do menu ficam prontos
  liga() {
    const g = this.g, on = $('#online'); if (!on) return; on.onclick = () => this.joga(); const s = $('#amigos'); if (!this.era) { const era = s.onclick; this.era = () => era?.call(s); s.onclick = () => (this.P ? this.salas() : this.era()); } $('#t-eu').onclick = () => g.n.m.perfil?.mudaNoMenu?.(() => this.menu()); $('#t-parte').onclick = () => { this.dei = true; this.P?.parte(); }; $('#t-copia').onclick = async () => { this.dei = true; const ok = await this.P?.copia(), b = $('#t-copia'); b.textContent = ok ? 'Copiado. Cola numa mensagem' : 'Copia a morada à mão'; clearTimeout(this.ct); this.ct = setTimeout(() => { b.textContent = 'Copiar o link'; }, 5000); };
    const l = $('#plink'); if (l) l.onclick = () => this.manda(l); g.rede.onestado = () => { if (g.state === 'menu') this.menu(); }; this.menu();
  }
  // Cada vez que o menu aparece: quanta gente anda na rua, quem se é, e o link que já serve
  menu() {
    const g = this.g, P = this.P, R = g.rede, on = $('#online'); if (!on) return; const lan = !P && !!R.ponte, so = !P && !R.ponte && R.estadoT !== 'procura', tem = !!g.saved || !!g.meio, c = $('#cont'), n = $('#new');
    if (P && this.conv === undefined) this.conv = P.convite ? P.sala : null; on.hidden = so; $('#amigos').hidden = !P; c.hidden = !tem; n.hidden = tem; /* quem já tem jogo guardado só continua: recomeçar está nas Definições */ if (!c.firstChild) c.textContent = 'Jogar só'; for (const b of [c, n]) b.classList.toggle('go', so && b === (tem ? c : n)); c.childNodes[0].textContent = g.meio && so ? 'Continuar' : 'Jogar só'; on.firstElementChild.textContent = lan ? 'Jogar com amigos' : 'Jogar online';
    this.eu(); this.diz(); g.n.m.conta?.menu(); clearInterval(this.i); if (!P) return; if (g.meio) { this.dantes = P.sala; this.dantesT = performance.now(); } const ve = () => P.cidades().then(() => { if (g.state === 'menu') { this.diz(); g.n.m.conta?.poe(); this.h?.refaz(); } }); ve(); let k = 0; this.i = setInterval(() => { if (g.state !== 'menu') { clearInterval(this.i); return; } if (!document.hidden && !g.sair && (++k < 16 || k % 3 === 0)) ve(); }, 9000); /* um menu esquecido pergunta menos vezes */
  }
  diz() {
    const g = this.g, P = this.P, s = $('#t-gente'), b = $('#online'); if (!s) return; if (!P) { s.textContent = g.rede.ponte ? 'Com quem estiver na mesma rede' : 'A procurar a cidade…'; $('#t-link').hidden = true; return; } if (!g.rede.on && !this.conv && !this.dei) P.sala = P.melhor(); else if (this.conv && !g.rede.on) P.sala = this.conv; const n = P.naRua, man = !!P.man, nb = !this.conv || eAberta(this.conv) ? g.n.m.bots?.naRua(P.sala).length || 0 : 0;
    s.textContent = man ? (typeof P.man === 'string' ? P.man : 'As cidades online estão em obras') : P.semRede ? 'Sem ligação à internet' : this.conv ? (P.quem ? 'Tens um convite: vais ter com quem te chamou' : `Tens um convite para a sala ${this.conv}`) : n === null ? 'A ver quem anda na rua…' : (nb ? `${n + nb} na cidade agora` : n ? `${gente(n)} a jogar agora` : 'Entra e chama a malta') + this.acontece(); b.disabled = man;
    this.rua(man || P.semRede || (this.conv && !eAberta(this.conv)) ? null : P.sala); const L = $('#t-link'); L.hidden = !g.saved || man || !!P.semRede; if (!L.hidden) { $('#t-mor').textContent = P.morada.replace(/^https?:\/\//, ''); $('#t-parte').hidden = !navigator.share; $('#t-copia').className = navigator.share ? '' : 'mar'; }
  }
  // Quem anda pela cidade a esta hora, com a cara e o nome
  rua(sala) {
    const g = this.g, e = $('#t-rua'), B = g.n.m.bots, q = sala && eAberta(sala) ? B?.naRua(sala) || [] : []; if (!e) return; e.hidden = !q.length; const k = sala + q.map(b => b.nome).join(); if (!q.length || e.k === k) return; e.k = k; e.textContent = ''; e.append(this.caras(q, TEL ? 3 : 5), el('b', '', this.nomes(q, 3) + ' na rua'));
  }
  // As caras, umas por cima das outras, e os nomes de quem lá anda
  caras(q, n) { const g = this.g, F = g.n.m.perfil, s = el('span', 'caras'); for (const b of q.slice(0, n)) { const r = el('i'); r.append(b.nome[0].toUpperCase()); if (!TEL && b.av && F?.fotos && g.saved) { const c = el('canvas'), a = le(b.av); c.width = c.height = 72; if (a) { F.fotos.pede(a, 'retrato', c, { lado: 72 }); F.revela(); r.append(c); } } s.append(r); } return s; }
  nomes(q, n, mais = 0) { const t = q.slice(0, n).map(b => b.nome), m = q.length + mais - t.length; return m > 0 ? `${t.join(', ')} e mais ${m}` : t.length > 1 ? `${t.slice(0, -1).join(', ')} e ${t[t.length - 1]}` : t.join(''); }
  // O que está a dar na cidade, ou o que começa daqui a pouco
  acontece() { const C = this.g.comum, T = C.agora, v = this.P?.nuvem && C.vesperas; if (v) return ` · Passagem de ano ${v.dia}, às 23h30`; const e = C.programa.find(e => e.t0 <= T) || C.programa.find(e => e.t0 - T < 6e5); if (!e || !this.P?.nuvem) return ''; const m = Math.max(1, Math.round((e.t0 - T) / 6e4)); return ` · ${titulo(e)}${e.t0 > T ? ` daqui a ${m} min` : e.x === null ? '' : ' ' + com('em', this.g.rede.lugar(e.x, e.z))}`; }
  eu() { const F = this.g.n.m.perfil, b = $('#t-eu'); if (!b || !this.g.saved || !F) return; const [c, s] = b.children, a = le(F.av); s.children[0].textContent = F.chama; s.children[1].textContent = F.bairro ? `${F.bairro} · mudar` : 'Mudar o nome e a figura'; if (a) { F.fotos.pede(a, 'retrato', c, { lado: 144 }); F.revela(); } c.hidden = !a; this.g.n.m.ofensiva?.noMenu(b); }

  // ---------- Entrar ----------
  // sala: um código; sem nada, o convite que se trouxe ou a cidade onde há mais gente
  joga(sala) {
    const g = this.g, P = this.P, F = g.n.m.perfil; if (!P) { this.era?.(); return; } if (P.man || g.state !== 'menu' || F.est?.on || g.aEspera) return; const k = sala || (this.conv || this.dei ? P.sala : P.melhor()); if (P.semRede && !g.meio) { P.cidades().then(() => { this.diz(); if (!P.semRede) this.joga(sala); }); $('#t-gente').textContent = 'A procurar a ligação…'; return; }
    if (g.meio) { g.toque(); g.continua(); this.entra(k, () => g.rede.abre(k)); return; } if (!g.saved) { F.inscreve(r => { g.toque(); g.quando(() => { g.fadeV = 1; g.fade(0); this.entra(k, () => g.rede.entraNet(k, r)); }); }); return; } g.toque(); g.quando(() => this.entra(k, () => g.rede.entraNet(k)));
  }
  entra(k, f) { const P = this.P, nova = eAberta(k) && !P.salas.some(a => a[0] === k) && !(P.lista || []).some(a => a[0] === k), T = performance.now(); clearInterval(this.i); /* a conta ainda pode ser a de mim, se acabei de sair de lá */ this.havia = k === this.dantes && T - this.dantesT < 20000 ? 0 : [...(P.lista || []), ...P.salas].find(a => a[0] === k)?.[1] || 0; this.conv = null; this.dei = false; this.viu.clear(); this.achei = null; this.ir = null; this.malta = 0; this.minha = k === P.minha || nova; f(); this.car = 3.4; this.tm = 0; this.fim = this.g.time + 45; }

  // ---------- As salas ----------
  salas() {
    const g = this.g, n = g.n; if (this.h || !this.P) return; const vai = k => { n.fechaTudo(); this.joga(k); };
    this.h = n.painel({ titulo: 'Salas', classe: 'amigos salas', constroi: (c, h) => this.pinta(c, h, vai), fim: () => { this.h = null; } });
  }
  pinta(c, h, vai) {
    const P = this.P, A = el('div'), B = el('div'); c.append(A, B); A.append(el('h3', '', 'Criar a tua'), ...this.criar(h, vai)); const E = this.codigo(vai); A.append(E); B.append(el('h3', '', 'Abertas agora')); const L = this.lista(h, vai); if (L.length) B.append(...L); else B.append(el('p', 'nota', P.naRua === null ? 'A ver quem anda na rua…' : 'Agora não há ninguém na rua. Cria a tua sala e manda o link.')); B.append(el('p', 'nota aviso', 'Nas salas abertas há gente que não conheces. Fala-se com frases e gestos; escrever é só entre amigos.'));
  }
  criar(h, vai) { const n = this.g.n, P = this.P; return [{ nome: 'Sala privada', desc: 'Só entra quem tiver o link. Até 8 pessoas', fica: true, faz: () => vai(P.minha) }, { nome: 'Sala partilhada', desc: `Aparece na lista e entra quem quiser. Até ${P.cabe} pessoas`, fica: true, faz: () => vai(novaPartilhada()) }].map(i => n.linha(i, h)); }
  // As três cidades principais, sempre à vista e com as caras de quem lá anda, as outras que tiverem gente, e as salas que a malta abriu
  lista(h, vai, menos) {
    const n = this.g.n, P = this.P, B = n.m.bots, L = [...(P.lista || []).filter((a, i) => i < 3 || a[1]).map(a => [a[0], a[1], nomeCidade(a[0]), B?.naRua(a[0]) || []]), ...P.salas.map(a => [a[0], a[1], `Sala de ${a[2] && !regra(a[2]) ? a[2] : 'alguém'}`, B?.naRua(a[0]) || []])].filter(a => a[0] !== menos).sort((a, b) => b[1] + (b[3]?.length || 0) - a[1] - (a[3]?.length || 0)).slice(0, 12);
    return L.map(([k, q, nome, R = []]) => { const b = n.linha({ nome, desc: R.length ? this.nomes(R, TEL ? 2 : 3, q) : q ? gente(q) : 'Ainda vazia', valor: q >= P.cabe ? 'Cheia' : R.length ? `${q + R.length} na rua` : `${q}/${P.cabe}`, ok: q < P.cabe, fica: true, faz: () => vai(k) }, h); if (R.length) { b.classList.add('comcaras'); b.prepend(this.caras(R, 3)); } return b; });
  }
  codigo(vai) { const E = el('label', '', 'Tens um código? '), s = el('span', 'entrar'), i = el('input', 'cod'), b = el('button', '', 'Entrar'); i.type = 'text'; i.maxLength = 12; i.autocomplete = 'off'; i.spellcheck = false; i.size = 8; i.value = this.cod || ''; i.setAttribute('aria-label', 'Código da sala'); b.type = 'button'; b.disabled = !codigoBom(i.value); i.oninput = () => { const v = this.cod = limpaCodigo(i.value); if (v !== i.value) i.value = v; b.disabled = !codigoBom(v); }; const vou = () => { const k = i.value; if (!codigoBom(k)) return; this.cod = ''; i.blur(); vai(k); }; b.onclick = vou; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); vou(); } }; s.append(i, b); E.append(s); return E; }

  // ---------- O link, já dentro da cidade ----------
  // Da Pausa: quem joga a solo abre primeiro a sua sala privada, para o link servir
  async manda(b) { const g = this.g, R = g.rede, P = this.P; if (!P) { $('#pause').hidden = true; g.convida.abre({ convida: true }); return; } if (!R.on) { R.abre(); this.entra(P.minha, () => {}); this.car = 0; } if (navigator.share && g.input.touch.on) { P.parte(); return; } const ok = await P.copia(), s = b?.querySelector('span') || b, t = s?.dataset.t || (s ? s.dataset.t = s.textContent : ''); if (!s) return; s.textContent = ok ? 'Link copiado' : 'Abre «Amigos» para o copiar'; clearTimeout(this.lt); this.lt = setTimeout(() => { s.textContent = t; }, 3500); }
  cartao() {
    const g = this.g, P = this.P, n = g.rede.malta().length; if (!P || !g.rede.on) return; let C = this.C; if (!C) { C = this.C = el('aside'); C.id = 'linkja'; C.setAttribute('role', 'status'); const t = el('div'), b = el('button', 'go'), x = el('button', 'x'); b.type = x.type = 'button'; x.innerHTML = icone('fecha'); b.innerHTML = icone('partilha'); b.append(el('span')); x.setAttribute('aria-label', 'Fechar'); t.append(el('strong'), el('small')); x.onclick = () => this.some(); b.onclick = async () => { if (navigator.share) { this.some(); this.P?.parte(); return; } const ok = await this.P?.copia(); b.lastChild.textContent = ok ? 'Copiado' : 'Sem licença para copiar'; if (ok) t.children[0].textContent = 'Link copiado'; this.vis = Math.min(this.vis, 2.5); }; C.append(t, b, x); $('#hud').append(C); }
    const [t, b, x] = C.children, tq = g.input.touch.on; t.children[0].textContent = this.minha && !P.aberta ? 'A tua sala está aberta' : this.minha ? 'A tua sala já está na lista' : n ? `Estás com ${n === 1 ? 'mais alguém' : `mais ${n} jogadores`}` : this.havia ? 'Já há gente nesta cidade' : 'És a primeira pessoa aqui'; rico(t.children[1], tq ? 'Manda o link aos teus amigos' : g.input.cm.rotula('<b>Y</b> copia o link para os amigos')); b.hidden = x.hidden = !tq; b.lastChild.textContent = navigator.share ? 'Partilhar' : 'Copiar o link'; b.setAttribute('aria-label', navigator.share ? 'Partilhar o link' : 'Copiar o link'); C.hidden = false; this.vis = tq ? 11 : 6.5;
  }
  // Y, a jogar no computador: o link fica copiado sem se sair do jogo
  async copiaJa() { const P = this.P; if (!P) return; const ok = await P.copia(); this.g.audio.ui?.(ok ? 1 : 0); if (this.C && !this.C.hidden) { this.C.children[0].children[0].textContent = ok ? 'Link copiado' : 'O navegador não deixou copiar'; this.C.children[0].children[1].textContent = ok ? 'Cola numa mensagem aos amigos' : 'O link está na Pausa, em «Amigos»'; this.vis = 4; } else this.g.hud.toast(ok ? 'Link copiado. Cola numa mensagem' : 'O navegador não deixou copiar. O link está na Pausa, em «Amigos»', ok ? 'bom' : 'alerta'); }
  some() { this.vis = 0; if (this.C) this.C.hidden = true; }

  // ---------- Quem veio pelo link de quem ----------
  // Quem abriu um link mostra à cidade a prova de que tem a senha; só quem mandou o link a reconhece, e responde com a sua. Nenhuma das
  // provas serve a outra pessoa, por isso quem estiver a ouvir não ganha nada com isso
  async provou(a, x) { const P = this.P, R = this.g.rede; if (!P || a.veio || typeof x !== 'string' || await prova(P.com, a.id) !== x || a.veio || !R.amigos.has(a.id)) return; a.veio = true; R.lacos.add(a.id); this.g.n.m.papo?.manda(ACEITA, await prova(P.com, 'sim:' + a.id), a.id); R.conta(); this.g.audio.success?.(); this.g.hud.toast(`${a.nome} veio pelo teu link`, 'bom'); }
  async confirmou(a, x) { const P = this.P, R = this.g.rede; if (!P?.quem || this.achei || x !== await prova(P.quem, 'sim:' + R.eu) || this.achei || !R.amigos.has(a.id)) return; this.achei = a.id; R.lacos.add(a.id); R.conta(); this.encontra(a); }
  // Logo à chegada vai-se ter com a pessoa; se já se anda a fazer outra coisa, fica o convite
  encontra(a) { const g = this.g, R = g.rede, p = g.player, F = g.focus, c = R.porta; this.some(); this.car = 0; const perto = hypot(a.pos.x - F.x, a.pos.z - F.z) < 30; if (perto) return; if (c && g.time - R.chegou < 40 && hypot(F.x - c[0], F.z - c[1]) < 45 && !p.car && p.st === 'foot' && !g.missions.run && !g.police.level && !g.n.dentro && !g.cut) R.junta(a); else this.ir = { a, fim: g.time + 45 }; }
  // O sítio público com mais malta por perto. Se andarem espalhadas, a Marginal
  encontro() { const L = this.g.rede.malta(); let b = null; for (const k of PONTOS) { const p = PLACES[k]; if (!p) continue; const n = L.filter(a => hypot(a.pos.x - p.x, a.pos.z - p.z) < 170).length; if (n && (!b || n > b.n)) b = { n, p }; } return b || { n: 0, p: PLACES.marginal }; }

  // ---------- Ciclo ----------
  update(dt) {
    const g = this.g, R = g.rede, P = this.P, n = g.n; if (this.vis > 0 && ((this.vis -= dt) <= 0 || !R.on)) this.some(); if (!R.on || !P) { this.ir = null; this.malta = 0; return; } const L = R.malta();
    if (g.input.hit.KeyY && !g.input.touch.on && !g.menuOpen) this.copiaJa();
    if (this.car > 0 && !g.cut && !g.menuOpen && (this.car -= dt) <= 0) this.cartao();
    // A prova segue um instante depois de aparecer alguém novo, e só até se encontrar quem mandou o link
    if (P.quem && !this.achei) { for (const a of L) if (!this.viu.has(a.id)) { this.viu.add(a.id); this.tp ||= 0.9; } if (this.tp && (this.tp -= dt) <= 0) { this.tp = 0; if (R.eu) prova(P.quem, R.eu).then(x => { if (R.on && !this.achei) n.m.papo?.manda(CONVITE, x); }); } } else if (this.achei && !R.amigos.has(this.achei)) { this.achei = null; this.viu.clear(); }
    if (this.ir) { const { a, fim } = this.ir; if (g.time > fim || !R.amigos.has(a.id) || hypot(a.pos.x - g.focus.x, a.pos.z - g.focus.z) < 40) this.ir = null; else if (n.accao('irter', `Ir ter com ${a.nome}`, { d: 2.6, tecla: 'N' })) { this.ir = null; R.junta(a); } return; }
    // À chegada a uma cidade com gente longe: um toque e está-se ao pé dela
    if (!P.aberta || P.quem || g.time > (this.fim || 0) || !L.length || g.missions.run || g.police.level) return; if ((this.tm -= dt) < 0) { this.tm = 0.6; const m = L.reduce((d, a) => Math.min(d, hypot(a.pos.x - g.focus.x, a.pos.z - g.focus.z)), 1e9), q = m > 220 && this.encontro(); this.alvo = q && hypot(q.p.x - g.focus.x, q.p.z - g.focus.z) > 120 ? q : null; }
    if (this.alvo && n.accao('malta', `Ir ter com a malta · ${this.alvo.p.nome}`, { d: 2.7, tecla: 'N' })) { const p = this.alvo.p; this.alvo = null; this.fim = 0; R.salta(p.x, p.z, p.nome); }
  }
}
