// Os ecrãs da conta: criar, entrar, recuperar a senha, escolher entre dois jogos e tratar do que lá está. Quem fala com o servidor é js/conta.js.
// Vê-se em três sítios: no menu inicial (o cartão de quem já joga, e «Já tenho conta» para quem abre o jogo num aparelho novo) e nas Definições.
// Só aparece onde houver contas: no sítio publicado e na cópia do computador que joga com ele.
import { el } from '../nucleo.js';
import { icone } from '../icones.js';
import { copiaTexto } from '../nuvem.js';
import { fmtKz } from '../util.js';

const $ = s => document.querySelector(s);
const hora = t => { const d = new Date(t), m = `${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}`; return d.toDateString() === new Date().toDateString() ? `às ${m}` : `a ${d.getDate()}/${d.getMonth() + 1} às ${m}`; }, jogou = m => m >= 90 ? `${Math.round(m / 60)} h de jogo` : m ? `${m} min de jogo` : '';
const ficha = R => R ? [[R.n || 'Sem nome', R.b].filter(Boolean).join(' · '), [fmtKz(R.kz || 0), R.h ? `${R.h} ${R.h === 1 ? 'missão feita' : 'missões feitas'}` : '', jogou(R.m)].filter(Boolean).join(' · ')] : ['', ''];
const ERROS = { quem: 'O nome leva de 3 a 24 letras ou algarismos, e uma letra pelo menos.', curta: 'A senha precisa de pelo menos 8 letras ou algarismos.', comprida: 'Essa senha é comprida demais.', facil: 'Essa senha é fácil de adivinhar. Escolhe outra.', mesma: 'Essa é a senha que já tens. Escolhe outra.', 'ja-ha': 'Já existe uma conta com esse nome. Se é tua, entra nela.', senha: 'O nome ou a senha não estão certos.', codigo: 'O código não está certo, ou já foi usado.', espera: 'Tentaste muitas vezes. Espera uns dez minutos.', sessao: 'A tua sessão acabou. Entra outra vez.' }, SEM = 'As contas não estão a responder. Tenta daqui a pouco: o teu jogo continua neste aparelho.';
const TITULO = { cria: 'A tua conta', entra: 'A tua conta', perdi: 'Esqueci-me da senha', codigo: 'Guarda este código', dois: 'Qual dos jogos fica?', conta: 'A tua conta', senha: 'Mudar a senha', novo: 'Outro código', aparelhos: 'Aparelhos', sair: 'Sair da conta', apaga: 'Apagar a conta', outro: 'O outro jogo' };
const VOLTA = { perdi: 'entra', senha: 'conta', novo: 'conta', aparelhos: 'conta', sair: 'conta', apaga: 'conta', outro: 'conta' };
const CSS = `
#t-conta{display:flex;align-items:center;gap:10px;width:100%;min-height:40px;margin-top:7px;padding:5px 12px;border-radius:10px;background:rgba(247,241,227,.1);font-size:17px;line-height:1.15;font-weight:600;text-align:left}#t-conta[hidden]{display:none}#t-conta .ic{flex:none;width:21px;height:21px}#t-conta.falta{background:#ffc93c;color:#1c1410;text-shadow:none}
.toque #t-conta{min-height:38px;margin-top:5px;padding:3px 10px;font-size:14.500px;gap:8px}.toque #t-conta .ic{width:18px;height:18px}
#nmenu .sheet.conta{width:min(660px,100%)}.conta .abas{display:flex;gap:6px;margin-bottom:14px}.conta .abas button{flex:1;min-height:44px;padding:4px 12px;font-size:19px;text-align:center}.conta button.activo{background:var(--foam);color:var(--ink)}
.conta form{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px 14px}.conta .campo{min-width:0}.conta .campo div{display:flex;align-items:flex-end;justify-content:space-between;min-height:28px;gap:10px}.conta .campo label{margin:0 0 4px;font-size:18px}.conta .campo div button{min-height:0;padding:2px 8px 4px;font-size:16px;background:none;box-shadow:none;text-decoration:underline;text-underline-offset:3px}
.conta .campo input{box-sizing:border-box;width:100%;min-height:48px;padding:8px 14px;border:0;border-radius:8px;background:#0a3040;color:inherit;font:600 20px/1.2 var(--ui);-webkit-user-select:text;user-select:text}
.conta .erro{grid-column:1/-1;margin:0;padding:8px 12px;border-radius:8px;background:#ffc93c;color:#1c1410;font-weight:700;font-size:18px;line-height:1.25;text-shadow:none}.conta .erro[hidden]{display:none}.conta .livres{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-weight:600;font-size:18px}.conta .livres button{min-height:40px;padding:4px 14px;font-size:18px}
.conta .nota{margin:13px 0 0;font-size:17px;line-height:1.3;opacity:.9}.conta .liga{min-height:40px;margin-top:9px;padding:4px 0;background:none;box-shadow:none;font-size:18px;font-weight:600;text-decoration:underline;text-underline-offset:3px}
#nmenu .conta>nav{display:flex;align-items:center;gap:12px}#nmenu .conta>nav .go{background:rgba(247,241,227,.18)}#nmenu .conta>nav .manda{min-width:170px;margin-left:auto;background:var(--lat);text-align:center}#nmenu .conta>nav .manda.mau{background:#a92a1f}
.conta .codigo{display:block;margin:4px 0 12px;padding:16px 10px;border-radius:10px;background:#0a3040;font:800 clamp(26px,5.200vw,40px)/1.1 ui-monospace,Consolas,monospace;letter-spacing:.04em;text-align:center;white-space:nowrap;-webkit-user-select:text;user-select:text}
.conta .dois{display:grid;grid-template-columns:1fr 1fr;gap:12px}.conta .dois button{display:flex;flex-direction:column;justify-content:flex-start;align-items:stretch;min-height:0;padding:14px 16px 16px;border-radius:12px;text-align:left}.conta .dois :is(em,strong,small){display:block;font-style:normal}.conta .dois em{font-weight:700;font-size:17px;color:#ffc9a6}.conta .dois strong{margin-top:5px;font:400 24px/1.1 var(--sign);overflow-wrap:anywhere}.conta .dois small{margin-top:6px;font-size:17px;line-height:1.3;font-weight:600}
.conta .corpo>h3{margin:14px 0 4px;font:400 21px/1.1 var(--sign);color:#ffc9a6}
@media(max-width:560px){.conta .dois{grid-template-columns:1fr}}
.toque .conta .abas{margin-bottom:8px}.toque .conta .abas button{min-height:40px;font-size:16.500px}.toque .conta form{gap:8px 12px}.toque .conta .campo div{min-height:24px}.toque .conta .campo label{font-size:15.500px;margin-bottom:2px}.toque .conta .campo div button{position:relative;font-size:14.500px}.toque .conta .campo div button::after{content:"";position:absolute;inset:-10px -8px}.toque .conta .campo input{min-height:44px;font-size:17px}.toque .conta :is(.nota,.livres){margin-top:8px;font-size:14.500px}.toque .conta .liga{min-height:36px;margin-top:4px;font-size:15.500px}.toque .conta .erro{padding:6px 10px;font-size:15.500px}.toque .conta .codigo{margin-bottom:8px;padding:11px 8px;font-size:30px}.toque .conta .dois button{padding:10px 13px 12px}.toque .conta .dois strong{font-size:20px}.toque .conta .dois :is(em,small){font-size:14.500px}.toque #nmenu .conta>nav{margin-top:9px}
.toque.teclado .conta :is(h2,.sub2,.abas,.nota,.liga,nav){display:none}.toque.teclado #nmenu .sheet.conta{padding:8px 64px 8px 14px}.toque.teclado #nmenu .conta .corpo{margin-top:0}`;

export default class ContaEcra {
  constructor(g) {
    this.g = g; this.K = g.conta; this.nid = 0; const n = g.n, K = this.K; n.estilo('conta', CSS); if (!K?.pode) return; K.mudou = () => this.poe(); K.chocou = () => { if (g.state === 'play') g.hud.toast('Este jogo também andou noutro aparelho. No menu inicial escolhes qual fica', 'alerta'); };
    for (const id of ['#t-conta', '#t-tenho', '#o-conta button']) { const b = $(id); if (b) b.onclick = () => this.abre(id === '#t-tenho' ? 'entra' : ''); }
    n.ouve('missao', (i, ok) => { if (ok) K.mexeu(); }); n.ouve('comprou', () => K.mexeu(15000)); /* quem recomeça do princípio com a conta aberta fica com o jogo antigo à parte */ n.ouve('comeca', s => { if (!s && K.dentro) setTimeout(() => K.manda({ ja: 1, novo: 1 }), 2500); });
    n.dica({ id: 'conta', grupo: 'Tu', titulo: 'O teu jogo em qualquer aparelho', txt: 'Com um nome e uma senha não perdes o jogo. Cria a conta na Pausa, em <b>Definições</b>.', toque: 'Com um nome e uma senha não perdes o jogo. Cria a conta na Pausa, em Definições.', quando: () => this.ha && !K.dentro && (g.stats.seg || 0) > 900 && !g.police.level && !g.missions.run && !n.act });
  }
  // Há contas onde se está a jogar?
  get ha() { return !!this.K?.pode && (!!this.K.c || !!this.g.rede?.ponte?.contas); }
  update(dt) { const s = this.g.stats; s.seg = (s.seg || 0) + dt; }

  // ---------- Nos ecrãs do jogo ----------
  linhaDe() { const K = this.K, c = K.c; return K.choque ? ['Há dois jogos. Escolhe qual fica', 1] : c?.fora && !c.chave ? ['A tua sessão acabou. Entra outra vez', 1] : c?.prov ? ['Escolhe uma senha tua', 1] : c ? [`${c.u}${K.semRede ? ' · sem ligação' : K.tB ? ` · guardado ${hora(K.tB)}` : ''}`, 0] : ['Guarda o jogo numa conta', 0]; }
  // No menu inicial, nas Definições e na saída: onde está guardado o jogo
  poe() {
    const g = this.g, K = this.K, ha = this.ha, [t, falta] = this.linhaDe(), b = $('#t-conta'), n = $('#t-tenho'), o = $('#o-conta'), c = K.dentro && K.c; if (b) { b.hidden = !ha || !g.saved; b.classList.toggle('falta', !!falta); b.innerHTML = icone(falta ? 'alerta' : c ? 'certo' : 'perfil'); b.append(el('span', '', t)); } if (n) { n.hidden = !ha || !!g.saved; n.textContent = c ? `Conta ${c.u}` : 'Já tenho conta'; }
    if (o) { o.hidden = !ha; o.children[1].textContent = falta ? t + '.' : c ? `Entraste como ${c.u}. O jogo guarda-se sozinho${K.tB ? `; a última vez foi ${hora(K.tB)}` : ''}.` : 'O teu jogo está só neste aparelho. Com um nome e uma senha abre em qualquer outro.'; o.children[2].textContent = falta ? 'Resolver' : c ? 'Ver a conta' : 'Criar conta ou entrar'; }
    const s = $('#sair p'); if (s) s.textContent = c ? `O teu progresso fica guardado na conta ${c.u}.` : 'O teu progresso fica guardado neste aparelho.'; const z = $('#o-zero p'), q = $('#o-zero nav button'); if (z) { z.textContent = c ? 'O jogo de agora fica à parte na tua conta, e podes voltar a ele.' : 'Isto apaga o que está guardado neste aparelho: kumbu, casas, carros e missões. Não há volta a dar.'; q.textContent = c ? 'Começar outro' : 'Apagar e começar'; q.classList.toggle('mau', !c); }
  }
  // Chamado cada vez que o menu inicial se refaz. A escolha entre dois jogos abre-se sozinha, uma vez
  menu() { this.poe(); const g = this.g; if (this.K?.choque && !this.adiou && !this.h && g.state === 'menu' && !g.n.pilha.length && !g.n.m.perfil?.est.on) { this.adiou = true; this.abre(); } }

  // ---------- O painel ----------
  abre(p) {
    const g = this.g, K = this.K; if (this.h || !this.ha || g.cut || g.dying) return null; this.p = K.dentro ? (K.choque ? 'dois' : K.c.prov ? 'senha' : 'conta') : p || (K.c || (!g.saved && g.state === 'menu') ? 'entra' : 'cria'); this.v = { quem: K.c?.u || '' }; this.V = null; if (this.p === 'conta') this.traz();
    /* as Definições ficam por cima dos painéis: escondem-se, e no menu voltam quando este se fechar */ const O = $('#opts'), volta = g.state === 'menu' && !O.hidden; O.hidden = true; if (g.state === 'play') $('#pause').hidden = true; const h = this.h = g.n.painel({ titulo: () => TITULO[this.p], sub: () => this.sub(), classe: 'conta', constroi: (c, h) => this.pinta(c, h), fim: () => { this.h = null; this.v = null; this.poe(); if (volta && g.state === 'menu') O.hidden = false; } }); this.foca(); return h;
  }
  sub() { const c = this.K.c; return { cria: 'O mesmo jogo em qualquer telemóvel ou computador.', entra: 'O mesmo jogo em qualquer telemóvel ou computador.', dois: 'O outro não se perde: fica à parte na tua conta.', conta: c && `${c.u} · ${this.K.semRede ? 'sem ligação' : this.K.tB ? 'guardado ' + hora(this.K.tB) : 'por guardar'}`, senha: c?.prov ? 'A que te deram serve só para entrares uma vez.' : '' }[this.p] || ''; }
  vai(p) { this.p = p; const h = this.h; if (!h) return; if (p === 'conta') this.traz(); h.refaz(); h.corpo.scrollTop = 0; this.foca(); }
  foca() { if (this.g.input.touch.on || !this.h) return; const L = [...this.h.corpo.querySelectorAll('input')]; (L.find(i => !i.value) || L[0])?.focus({ preventScroll: true }); }
  pinta(c, h) { for (const e of [...h.nav.children].slice(1)) e.remove(); const b = h.nav.firstChild, v = VOLTA[this.p]; b.textContent = v ? 'Voltar' : this.p === 'codigo' ? 'Já guardei' : this.p === 'dois' ? 'Decido depois' : 'Fechar'; b.onclick = () => v ? this.vai(v) : h.fecha(); this['p_' + this.p](c, h); }
  campo(nome, chave, o = {}) {
    const D = el('div', 'campo'), T = el('div'), L = el('label', '', nome), i = el('input'), senha = o.type === 'password'; L.htmlFor = i.id = 'conta-' + ++this.nid; Object.assign(i, { type: 'text', maxLength: 60, spellcheck: false, autocapitalize: 'none', ...o }); i.setAttribute('autocorrect', 'off'); i.setAttribute('aria-label', nome); i.value = this.v[chave] || ''; i.oninput = () => { this.v[chave] = i.value; }; T.append(L);
    if (senha) { const b = el('button', '', 'Mostrar'); b.type = 'button'; b.onclick = () => { const on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Esconder' : 'Mostrar'; }; T.append(b); } D.append(T, i); return D;
  }
  // Um formulário: campos, o botão que o manda e o que se faz com ele. faz devolve o erro a mostrar, ou nada
  formulario(c, h, L, botao, faz, mau) {
    const F = el('form'), A = el('p', 'erro'), S = el('div', 'livres'), b = el('button', 'go manda' + (mau ? ' mau' : ''), botao); F.noValidate = true; F.id = 'conta-f' + ++this.nid; A.setAttribute('role', 'alert'); A.hidden = S.hidden = true; b.type = 'submit'; b.setAttribute('form', F.id); F.append(...L, A, S); c.append(F); h.nav.append(b);
    F.onsubmit = async e => {
      e.preventDefault(); if (b.disabled) return; const I = [...F.querySelectorAll('input')], falta = I.find(i => !i.value.trim()); if (falta) { falta.focus(); return; } b.disabled = true; b.textContent = 'Um momento…'; A.hidden = S.hidden = true; const p = this.p; let r; try { r = await faz(); } catch (x) { this.g.n.erro?.('conta', x); r = SEM; } if (this.h !== h || this.p !== p || !F.isConnected) return;
      b.disabled = false; b.textContent = botao; if (!r) return; A.textContent = r.txt || r; A.hidden = false; if (r.livres?.length) { S.textContent = ''; S.append(el('span', '', 'Estão livres:')); for (const u of r.livres) { const q = el('button', '', u); q.type = 'button'; q.onclick = () => { this.v.quem = I[0].value = u; A.hidden = S.hidden = true; }; S.append(q); } S.hidden = false; } A.scrollIntoView?.({ block: 'nearest' });
    }; return F;
  }
  // O que dizer de uma resposta: nada se correu bem
  mal(r, outros) { return !r ? SEM : r.n === 200 ? '' : outros?.[r.erro] || ERROS[r.erro] || SEM; }
  abas(c) { const A = el('div', 'abas'); for (const [k, t] of [['cria', 'Criar conta'], ['entra', 'Já tenho conta']]) { const b = el('button', this.p === k ? 'activo' : '', t); b.type = 'button'; b.setAttribute('aria-pressed', this.p === k); b.onclick = () => this.vai(k); A.append(b); } c.append(A); }
  pronto(t) { this.g.audio.success?.(); if (this.g.state === 'play') this.g.hud.toast(t, 'bom'); this.poe(); }

  p_cria(c, h) {
    this.abas(c); if (this.v.quem === '' && (this.g.saved || this.g.state === 'play')) { /* propõe-se o nome do jogo, uma vez */ const q = (this.g.n.m.perfil?.chama || '').normalize('NFD').replace(/[^\w.-]/g, '').toLowerCase(); this.v.quem = /^(?=.*[a-z]).{3,24}$/.test(q) ? q : undefined; }
    this.formulario(c, h, [this.campo('Nome de utilizador', 'quem', { autocomplete: 'username', maxLength: 24 }), this.campo('Senha', 'senha', { type: 'password', autocomplete: 'new-password' })], 'Criar conta', async () => { const r = await this.K.cria(this.v.quem, this.v.senha), e = this.mal(r); if (e) return { txt: e, livres: r?.livres }; this.pronto('Conta criada'); this.v = { codigo: r.codigo }; this.vai('codigo'); });
    c.append(el('p', 'nota', 'Não precisas de e-mail nem de telefone. Usa um nome que não seja o teu verdadeiro, e uma senha que não tenhas noutro sítio.'));
  }
  p_entra(c, h) {
    this.abas(c); this.formulario(c, h, [this.campo('Nome de utilizador', 'quem', { autocomplete: 'username', maxLength: 24 }), this.campo('Senha', 'senha', { type: 'password', autocomplete: 'current-password' })], 'Entrar', async () => { const e = this.mal(await this.K.entra(this.v.quem, this.v.senha)); if (e) return e; this.entrou(); });
    const b = el('button', 'liga', 'Esqueci-me da senha'); b.type = 'button'; b.onclick = () => this.vai('perdi'); c.append(b);
  }
  // Já dentro: escolher o jogo, ou a senha se a que serviu era provisória; se não há nada para decidir, fecha-se
  entrou() { const K = this.K, h = this.h; this.pronto('Entraste na tua conta'); if (!h || K.parado) return; if (K.choque) { this.v = { senha: this.v?.senha }; this.vai('dois'); } else if (K.c?.prov) this.vai('senha'); else h.fecha(); }
  p_perdi(c, h) {
    this.formulario(c, h, [this.campo('Nome de utilizador', 'quem', { autocomplete: 'username', maxLength: 24 }), this.campo('Código de recuperação', 'cod', { autocomplete: 'off', autocapitalize: 'characters', maxLength: 20 }), this.campo('Senha nova', 'nova', { type: 'password', autocomplete: 'new-password' })], 'Entrar', async () => { const r = await this.K.recupera(this.v.quem, this.v.cod, this.v.nova), e = this.mal(r); if (e) return e; this.v = { codigo: r.codigo }; this.pronto('Senha mudada'); if (!this.K.parado) this.vai('codigo'); });
    c.append(el('p', 'nota', 'O código apareceu quando criaste a conta. Se também o perdeste, escreve em «Opiniões» com o nome da conta, e dão-te uma senha para entrares.'));
  }
  p_codigo(c, h) {
    const k = this.v.codigo || '', b = el('button', 'go manda', 'Copiar'); b.type = 'button'; b.onclick = async () => { b.textContent = await copiaTexto(k) ? 'Copiado' : 'Copia à mão'; }; c.append(el('strong', 'codigo', k), el('p', 'nota', 'Se te esqueceres da senha, é com este código que voltas a entrar. Escreve-o num papel ou tira-lhe uma fotografia: só aparece agora.')); h.nav.append(b); if (this.K.choque || this.K.c?.prov) { const v = h.nav.firstChild; v.onclick = () => this.vai(this.K.choque ? 'dois' : 'senha'); }
  }
  p_dois(c, h) {
    const K = this.K, D = el('div', 'dois'), A = el('p', 'erro'); A.hidden = true; for (const [t, R, quando, daConta] of [['O da conta', K.choque?.R, K.choque?.t && `guardado ${hora(K.choque.t)}`, true], ['O deste aparelho', K.resumoDaqui(), '', false]]) { const b = el('button'), [x, y] = ficha(R); b.type = 'button'; b.append(el('em', '', t), el('strong', '', x), el('small', '', y), el('small', '', quando || '')); b.onclick = async () => { for (const q of D.children) q.disabled = true; A.hidden = true; const ok = await K.fica(daConta); if (this.h !== h || K.parado) return; if (!ok) { for (const q of D.children) q.disabled = false; A.textContent = SEM; A.hidden = false; return; } this.pronto('Ficou esse'); if (K.c?.prov) this.vai('senha'); else h.fecha(); }; D.append(b); } c.append(D, A);
  }
  async traz() { const h = this.h, V = await this.K.ve(); if (!V) { this.K.semRede = true; } else if (V.n === 401) this.K.acabou(); else if (V.n === 200) { this.V = V; this.K.semRede = false; } if (!this.h || (h && this.h !== h)) return; if (V?.n === 401) this.vai('entra'); else if (this.p === 'conta' || this.p === 'aparelhos') this.h.refaz(); }
  p_conta(c, h) {
    const n = this.g.n, V = this.V, o = V?.outro, ap = V?.S?.length || 0, L = [o?.R && { nome: 'Voltar ao outro jogo', desc: ficha(o.R).filter(Boolean).join(' · '), p: 'outro' }, { nome: 'Mudar a senha', p: 'senha' }, { nome: 'Pedir outro código de recuperação', desc: 'O antigo deixa de servir', p: 'novo' }, { nome: 'Aparelhos com a conta aberta', valor: ap ? String(ap) : '', p: 'aparelhos' }, { nome: 'Sair da conta', p: 'sair' }, { nome: 'Apagar a conta', p: 'apaga' }].filter(Boolean); for (const i of L) { const b = n.linha({ ...i, fica: true }, h); b.onclick = () => this.vai(i.p); c.append(b); }
  }
  p_senha(c, h) {
    const K = this.K, prov = !!K.c?.prov, sei = prov && this.v.senha; this.formulario(c, h, [!sei && this.campo(prov ? 'Senha que te deram' : 'Senha de agora', 'senha', { type: 'password', autocomplete: 'current-password' }), this.campo('Senha nova', 'nova', { type: 'password', autocomplete: 'new-password' })].filter(Boolean), 'Mudar', async () => { const e = this.mal(await K.muda(this.v.senha, this.v.nova), { senha: 'A senha de agora não está certa.' }); if (e) return e; this.v = {}; this.pronto('Senha mudada'); this.vai('conta'); });
    c.append(el('p', 'nota', 'Os outros aparelhos com a conta aberta têm de entrar outra vez.')); if (prov) { const b = h.nav.firstChild; b.textContent = 'Fechar'; b.onclick = () => h.fecha(); }
  }
  p_novo(c, h) { this.formulario(c, h, [this.campo('Senha', 'senha', { type: 'password', autocomplete: 'current-password' })], 'Pedir', async () => { const r = await this.K.codigo(this.v.senha), e = this.mal(r, { senha: 'A senha não está certa.' }); if (e) return e; this.v = { codigo: r.codigo }; this.vai('codigo'); }); }
  p_aparelhos(c, h) {
    const S = this.V?.S; if (!S) { c.append(el('p', '', this.K.semRede ? SEM : 'A ver…')); return; } for (const s of S) { const R = el('p', 'nota', `${s.d === 't' ? 'Telemóvel' : 'Computador'}${s.M && !/^(Android|Windows|Macintosh|Linux)$/.test(s.M) ? ' ' + s.M : ''}${s.eu ? ' (este)' : ''}, desde ${hora(s.t0).replace(/^(a|às) /, '')}`); c.append(R); }
    if (S.length > 1) { const b = el('button', 'go manda', 'Sair dos outros'); b.type = 'button'; b.onclick = async () => { b.disabled = true; const r = await this.K.saiTodos(); if (this.h !== h) return; if (r?.n === 200) this.V.S = S.filter(s => s.eu); h.refaz(); }; h.nav.append(b); } else c.append(el('p', 'nota', 'A conta só está aberta neste aparelho.'));
  }
  p_sair(c, h) {
    const n = this.g.n, A = el('p', 'erro'); A.hidden = true; const sai = tira => async () => { const r = await this.K.sai(tira); if (this.h !== h || this.K.parado) return; if (!r) { A.textContent = 'Sem ligação, o que jogaste agora ainda não foi para a conta. Tenta daqui a pouco.'; A.hidden = false; return; } h.fecha(); }; for (const [nome, desc, t] of [['Sair e tirar o jogo deste aparelho', 'Se o aparelho não é teu. Na conta fica tudo', true], ['Sair e deixar o jogo aqui', 'Fica também uma cópia neste aparelho', false]]) { const b = n.linha({ nome, desc, fica: true }, h); b.onclick = () => { b.disabled = true; sai(t)().finally(() => { b.disabled = false; }); }; c.append(b); } c.append(A);
  }
  p_apaga(c, h) { c.append(el('p', 'nota', 'Apaga-se a conta e o jogo que está nela, de vez. O jogo deste aparelho continua cá.')); const F = this.formulario(c, h, [this.campo('Senha', 'senha', { type: 'password', autocomplete: 'current-password' })], 'Apagar de vez', async () => { const e = this.mal(await this.K.apaga(this.v.senha), { senha: 'A senha não está certa.' }); if (e) return e; this.pronto('Conta apagada'); h.fecha(); }, true); F.style.marginTop = '12px'; }
  p_outro(c, h) {
    const o = this.V?.outro, D = el('div', 'dois'), A = el('p', 'erro'), b = el('button', 'go manda', 'Trocar'); A.hidden = true; b.type = 'button'; for (const [t, R] of [['Estás a jogar', this.K.resumoDaqui()], ['Está à parte', o?.R]]) { const q = el('div'), [x, y] = ficha(R); q.append(el('em', '', t), el('strong', '', x), el('small', '', y)); D.append(q); }
    b.onclick = async () => { b.disabled = true; b.textContent = 'Um momento…'; const ok = await this.K.troca(); if (this.h !== h || this.K.parado) return; if (ok) { this.pronto('Trocado'); h.fecha(); return; } b.disabled = false; b.textContent = 'Trocar'; A.textContent = SEM; A.hidden = false; }; c.append(D, A, el('p', 'nota', 'Passas a jogar o que está à parte, e o de agora fica no lugar dele.')); h.nav.append(b);
  }
}
