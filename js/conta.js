// A conta de quem joga, do lado do jogo: com um nome e uma senha tem-se o mesmo jogo em qualquer aparelho. O servidor está em
// online/api/_contas.js e os ecrãs em js/mod/conta.js. Sem conta nada muda: o jogo continua guardado só neste aparelho.
// O que vai e vem é { save, rede }: a gravação inteira, e com que nome, figura e sala se anda nas cidades. Na ficha da conta ficam também a hora
// (t) do jogo da conta de que o deste aparelho partiu e uma marca (h) de como ele estava. É por aí que se sabe qual dos dois mudou; se mudaram
// os dois, quem joga é que escolhe, e o que não ficar guarda-se à parte.
import { store } from './guardado.js';
import { aparelho, modeloDaqui } from './pulso.js';
import { OPT, SITIO, TEL } from './versao.js';

const D = document.documentElement.dataset, FICHA = 'dikumby-conta', PC = location.protocol === 'http:' && /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
// O servidor é o do próprio sítio; na cópia que corre no computador, o do sítio publicado. Os programas de teste só lá vão com licença (__contas)
const MORA = D.rede ? new URL(D.rede.replace(/rede$/, 'painel'), location.href).href : PC ? `${window.__contas || SITIO}/api/painel` : null, PODE = !!MORA && (!navigator.webdriver || !!window.__contas);
// segue: a página está a fechar-se, e o pedido tem de chegar ao fim sem ela
async function pede(f, o, chave, segue) {
  if (!PODE) return null; const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try { const r = await fetch(`${MORA}?f=conta_${f}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(chave && { Authorization: 'Bearer ' + chave }) }, body: JSON.stringify({ i: aparelho(), d: TEL ? 't' : 'p', M: modeloDaqui(), ...o }), cache: 'no-store', ...(segue ? { keepalive: true } : { signal: c.signal }) }); return { ...(await r.json().catch(() => ({}))), n: r.status }; } catch { return null; } finally { clearTimeout(t); }
}
const leFicha = () => { try { const c = JSON.parse(localStorage.getItem(FICHA)); return c && typeof c.u === 'string' ? c : null; } catch { return null; } }, poeFicha = c => { try { if (c) localStorage.setItem(FICHA, JSON.stringify(c)); else localStorage.removeItem(FICHA); } catch { /* fica só para esta visita */ } };
// O jogo que está neste aparelho, ou nada
const daqui = () => { const s = store.get(), r = (s[OPT] || s.opt || {}).rede; return s.save && s.save.done !== undefined ? { save: s.save, ...(r && { rede: r }) } : null; };
// Uma marca curta do texto: só serve para se saber se mudou
const cifra = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
const aperta = async t => { if (typeof CompressionStream !== 'function') return null; try { const b = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); } catch { return null; } };
// Em poucas palavras, para se reconhecer um jogo entre dois: quem é, de que banda, quanto tem, quantas missões fez e quantos minutos jogou
export const resumo = ({ save: s }) => { const p = s.mod?.perfil || {}, f = s.mod?.missoes?.f; return { n: p.a || p.n || '', b: p.b || '', kz: Math.round(s.money || 0), h: Math.min(60, (s.done || 0) + (f ? Object.keys(f).length : 0)), m: Math.round((s.stats?.seg || 0) / 60) }; };
const pacote = async L => { const x = JSON.stringify(L), z = await aperta(x); return { R: resumo(L), ...(z ? { z } : { j: x }) }; };

export class Conta {
  constructor(g) {
    this.g = g; this.c = PODE ? leFicha() : null; this.choque = null; this.visto = this.passou = false; this.tM = this.tT = this.tB = this.cedo = 0; if (!PODE) return;
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.despede(); }); addEventListener('pagehide', () => this.despede()); setInterval(() => this.passo(), 5000);
  }
  get pode() { return PODE; }
  get dentro() { return !!this.c?.chave; }
  // O ecrã (js/mod/conta.js) põe aqui o que quer que se faça quando alguma coisa muda
  diz() { this.mudou?.(); }

  // ---------- Ao abrir o jogo ----------
  // Pergunta-se logo se há na conta um jogo mais novo, enquanto a cidade se monta
  chega() { if (this.dentro) this.vem = this.traz().catch(() => {}); }
  // Chamado antes de se ler a gravação. Uma rede lenta não prende ninguém: passado o tempo joga-se com o que cá está
  async espera(ms = 3000) { if (this.vem) await Promise.race([this.vem, new Promise(r => setTimeout(r, ms))]); this.passou = true; }
  async traz() {
    const c = this.c, L = daqui(), h = L ? cifra(JSON.stringify(L)) : ''; this.tT = Date.now(); const r = await pede('traz', { t: c.t || 0, tem: L ? 1 : 0 }, c.chave); if (this.c !== c) return; this.semRede = !r; if (r?.n === 401) this.acabou(); if (r?.n !== 200) { this.diz(); return; }
    this.visto = true; if (r.prov) c.prov = 1; if (r.meu) { /* a página fechou-se antes de saber a hora do que mandou */ c.t = r.t; if (c.hf === h) c.h = h; } else if (r.atras || !r.t) c.h = ''; /* o servidor tem um mais velho, ou nenhum: segue o daqui */ else if (r.J) { if (!L || h === c.h) await this.aplica(r); else this.choque = { t: r.t, R: r.R, J: r.J }; } else { this.tB ||= r.t; this.hj = c.h; } poeFicha(c); this.diz();
  }
  // Põe neste aparelho um jogo que veio da conta
  async aplica({ J, t }) {
    const g = this.g, s = store.get(), c = this.c; s.save = J.save; if (J.rede) for (const k of new Set([OPT, ...['optPc', 'optTel'].filter(k => s[k])])) s[k] = { ...(s[k] || s.opt), rede: J.rede }; store.set(s); if (J.rede) g.opt.rede = J.rede; c.t = t; c.h = this.hj = cifra(JSON.stringify(daqui() || J)); this.tB = t; poeFicha(c); if (!this.passou) return;
    while (g.state === 'load') await new Promise(r => setTimeout(r, 200)); if (g.state !== 'menu' || g.meio || g.aEspera) { this.recomeca(); return; } /* a cidade do outro jogo está aberta: só recomeçando a página */
    g.saved = J.save; const R = g.rede; if (R) { R.nome = ''; /* o do perfil, ao entrar */ R.ponte?.assume?.(J.rede || {}); } g.n.m.perfil?.menu?.(); g.n.m.entrada?.menu(); this.diz();
  }
  // O que está guardado já não é o que se está a jogar: não se torna a gravar por cima
  recomeca() { const g = this.g; g.save = () => {}; this.parado = g.sair = true; location.reload(); }

  // ---------- Guardar ----------
  manda(o) { return this.vez = (this.vez || Promise.resolve()).then(() => this.envia(o)).catch(() => false); }
  // ja: quem fecha o jogo quer tê-lo na conta já. forca: fica este, e o que lá estava vai para o lado. novo: recomeçou-se do princípio
  async envia({ ja, forca, novo } = {}) {
    const c = this.c; if (!c?.chave || this.parado || (this.choque && !forca)) return false; const L = daqui(); if (!L) return false; const h = cifra(JSON.stringify(L)); if (h === c.h && !forca && !novo && (!ja || this.hj === h)) return true; this.tM = Date.now(); return this.respondeu(c, await pede('guarda', { t: c.t || 0, ...await pacote(L), ...(ja && { ja: 1 }), ...(forca && { forca: 1 }), ...(novo && { novo: 1 }) }, c.chave), h, ja);
  }
  respondeu(c, r, h, ja) {
    if (this.c !== c) return false; this.semRede = !r; if (r?.n === 200) { c.t = r.t; c.h = h; delete c.hf; if (ja) this.hj = h; this.tB = Date.now(); this.visto = true; this.choque = null; poeFicha(c); this.diz(); return true; }
    if (!r) this.tM = Date.now() - 180000; /* sem rede, tenta-se daqui a um minuto */ else if (r.n === 401) this.acabou(); else if (r.n === 409) { const novo = !this.choque; this.choque = { t: r.t, R: r.R }; if (novo) this.chocou?.(); } else if (r.n === 400) this.g.pulso?.modulo?.('conta', r.erro); this.diz(); return false;
  }
  // Quem fecha a página não espera: o jogo segue sozinho, por extenso, porque apertá-lo levava tempo
  despede() {
    const c = this.c, g = this.g; if (!c?.chave || this.parado || this.choque) return; if (g.state === 'play' && !g.dying) g.save(); const L = daqui(); if (!L) return; const x = JSON.stringify(L), h = cifra(x), T = Date.now(); if ((h === c.h && this.hj === h) || (h === this.hd && T - this.tD < 20000)) return; this.hd = h; this.tD = T; c.hf = h; poeFicha(c);
    const vai = o => pede('guarda', { t: c.t || 0, ja: 1, ...o }, c.chave, true).then(r => this.respondeu(c, r, h, true)).catch(() => {}); if (new Blob([x]).size < 60000) vai({ R: resumo(L), j: x }); else pacote(L).then(vai);
  }
  // De quatro em quatro minutos, ou pouco depois de alguma coisa que valha a pena (mexeu)
  passo() {
    const g = this.g, T = Date.now(); if (!this.dentro || this.parado || this.choque || document.hidden || g.state === 'load') return; if (!this.visto) { if (T - this.tT > 60000) this.vem = this.traz().catch(() => {}); return; } if (T - this.tM < (this.cedo && T > this.cedo ? 40000 : 240000)) return; if (g.state === 'play' && !g.paused && !g.dying) g.save(); this.cedo = 0; this.tM = T; this.manda();
  }
  mexeu(ms = 6000) { this.cedo ||= Date.now() + ms; }
  // A sessão deixou de valer: alguém saiu de todos os aparelhos, ou mudou-se a senha. O jogo fica, e o nome também, para se entrar outra vez
  acabou() { const c = this.c; if (!c) return; c.chave = ''; c.fora = 1; poeFicha(c); this.diz(); }

  // ---------- Entrar e sair ----------
  entrou(r) { const a = this.c?.u === r.u ? this.c : null; this.c = { u: r.u, chave: r.chave, t: r.t || 0, h: '', ...(r.prov && { prov: 1 }) }; this.visto = true; this.choque = null; this.hj = ''; this.tM = 0; poeFicha(this.c); return a; }
  async cria(quem, senha) { const g = this.g; if (g.state === 'play') g.save(); const L = daqui(), r = await pede('cria', { quem, senha, ...(L && await pacote(L)) }); if (r?.n === 200) { this.entrou(r); if (L && r.t) { this.c.h = cifra(JSON.stringify(L)); this.tB = Date.now(); poeFicha(this.c); } this.diz(); } return r; }
  async entra(quem, senha) { const r = await pede('entra', { quem, senha }); if (r?.n === 200) await this.aceita(r); return r; }
  async recupera(quem, codigo, nova) { const r = await pede('recupera', { quem, codigo, nova }); if (r?.n === 200) await this.aceita(r); return r; }
  // Já dentro da conta: que jogo fica? Só se pergunta se os dois mudaram
  async aceita(r) {
    const g = this.g, a = this.entrou(r), c = this.c; if (g.state === 'play') g.save(); const L = daqui(), h = L ? cifra(JSON.stringify(L)) : ''; if (!r.J) { this.diz(); if (L) await this.manda({ ja: 1 }); return; } if (L && cifra(JSON.stringify(r.J)) === h) { c.h = h; this.tB = r.t; poeFicha(c); this.diz(); return; }
    if (L && a?.t >= r.t) { /* a sessão tinha acabado, mas o jogo daqui é a continuação do de lá */ await this.manda({ ja: 1 }); return; } if (!L || (a?.h && a.h === h)) { await this.aplica(r); return; } this.choque = { t: r.t, R: r.R, J: r.J }; this.diz();
  }
  // Havia dois jogos: fica o da conta (daConta) ou o deste aparelho. O outro guarda-se à parte
  async fica(daConta) {
    const q = this.choque, c = this.c; if (!q || !c?.chave) return true; if (!daConta) return this.manda({ ja: 1, forca: 1 }); let { J, t } = q; if (!J) { const r = await pede('traz', { t: 0, tem: 0 }, c.chave); if (!r?.J) return false; ({ J, t } = r); }
    if (this.g.state === 'play') this.g.save(); const L = daqui(); if (L && (await pede('guarda', { lado: 1, ...await pacote(L) }, c.chave))?.n !== 200) return false; this.choque = null; await this.aplica({ J, t }); return true;
  }
  // Voltar ao que ficou à parte: trocam de lugar
  async troca() { if (this.g.state === 'play') this.g.save(); if (!await this.manda({ ja: 1 })) return false; const r = await pede('troca', {}, this.c?.chave); if (r?.n !== 200 || !r.J) return false; await this.aplica(r); return true; }
  resumoDaqui() { const L = daqui(); return L && resumo(L); }
  ve() { return pede('ve', {}, this.c?.chave); }
  async muda(senha, nova) { const r = await pede('senha', { senha, nova }, this.c?.chave); if (r?.n === 200) { delete this.c.prov; poeFicha(this.c); this.diz(); } return r; }
  codigo(senha) { return pede('codigo', { senha }, this.c?.chave); }
  saiTodos() { return pede('saiTodos', {}, this.c?.chave); }
  // tira: leva-se também o jogo deste aparelho, e só se já estiver na conta
  async sai(tira) {
    const g = this.g; if (g.state === 'play') g.save(); const c = this.c, ok = !daqui() || await this.manda({ ja: 1 }); if (tira && !ok) return false; await pede('sai', {}, c?.chave); this.c = this.choque = null; poeFicha(null); if (!tira) { this.diz(); return true; }
    const s = store.get(); delete s.save; for (const k of ['opt', 'optPc', 'optTel']) if (s[k]) delete s[k].rede; store.set(s); this.recomeca(); return true;
  }
  async apaga(senha) { const r = await pede('apaga', { senha }, this.c?.chave); if (r?.n === 200) { this.c = this.choque = null; poeFicha(null); this.diz(); } return r; }
}
