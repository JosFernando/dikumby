// Contas de uso da versão da internet: quem abre o jogo (o nome que escolheu, nunca o verdadeiro), quanto tempo joga, em que aparelho, se
// corre bem e que erros dá. Só existem no sítio publicado (data-rede na página). Não levam conversas, e desligam-se nas Definições.
import { TEL } from './versao.js';
const D = document.documentElement.dataset, MORA = D.rede ? new URL(D.rede.replace(/rede$/, 'painel'), location.href).href : null, VER = D.v || 'local', GUARDA = 'dikumby-aparelho';
export const SITIO_VIVO = !!MORA;

// Um número ao acaso para este aparelho: serve para contar pessoas diferentes, para cada uma votar uma só vez e para barrar quem estraga o jogo
let meu = null, novo = false;
export function aparelho() {
  if (meu) return meu; try { meu = localStorage.getItem(GUARDA); } catch { /* sem armazenamento */ } if (/^[a-z0-9]{20}$/.test(meu || '')) return meu;
  meu = ''; while (meu.length < 20) for (const v of crypto.getRandomValues(new Uint8Array(40))) if (meu.length < 20 && v < 252) meu += 'abcdefghijklmnopqrstuvwxyz0123456789'[v % 36]; novo = true; try { localStorage.setItem(GUARDA, meu); } catch { /* fica só para esta visita */ } return meu;
}
// Pedido ao sítio: devolve { n: código, ...resposta }, ou nulo sem rede
export async function pede(f, o) { if (!MORA) return null; try { const r = await fetch(`${MORA}?f=${f}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ i: aparelho(), d: TEL ? 't' : 'p', v: VER, ...o }), cache: 'no-store' }); return { ...(r.status === 204 ? {} : await r.json().catch(() => ({}))), n: r.status }; } catch { return null; } }
export const versao = VER;
// Por onde se chegou: vê-se logo ao princípio, porque o convite sai da morada assim que é lido
const ORIGEM = (() => { try { if (/[?&](com|sala)=/.test(location.search)) return 'convite'; const h = document.referrer && new URL(document.referrer).hostname; return !h || h === location.hostname ? 'directo' : /google|bing|duckduckgo|yahoo/.test(h) ? 'pesquisa' : /facebook|instagram|whatsapp|twitter|tiktok|youtube|linkedin|telegram|snapchat|messenger|^(t\.co|t\.me|x\.com|wa\.me)$/.test(h) ? 'rede' : 'sitio'; } catch { return 'directo'; } })();
// Que placa gráfica e que aparelho: é o que permite saber em quais a imagem se perde ou anda aos soluços
export const placa = s => (/ANGLE \([^,]+, (?:ANGLE Metal Renderer: )?(.+)\)$/.exec(s || '')?.[1] || s || '').replace(/ ?\(0x[\da-f]+\).*$/i, '').replace(/ (Direct3D|OpenGL|Vulkan).*$/, '').replace(/,.*$/, '').replace(/\((TM|R)\)/gi, '').replace(/\s+/g, ' ').trim().slice(0, 44);
const modeloDe = u => { const m = /iPhone|iPad/.exec(u)?.[0] || /Android [\d.]+; ([^;)]+?)(?: Build|\)|;)/.exec(u)?.[1] || ''; return m && m !== 'K' ? m : /Android/.test(u) ? 'Android' : /Windows|Macintosh|CrOS|Linux/.exec(u)?.[0] || ''; };
let modelo = modeloDe(navigator.userAgent || ''); export const modeloDaqui = () => modelo; const pergunta = MORA && navigator.userAgentData?.getHighEntropyValues?.(['model']).then(r => { if (r?.model) modelo = r.model; }).catch(() => {});

// Quanto se descarregou do sítio até aqui, em KB, e em quantos pedidos: é o que gasta o plano. O que já estava guardado no aparelho não conta
const descarga = () => { let kb = 0, nq = 0; try { for (const e of [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]) if (e.transferSize > 0 && e.name.startsWith(location.origin)) { kb += e.transferSize / 1024; nq++; } } catch { /* sem essas contas */ } return { kb: Math.round(kb), nq }; };

export class Pulso {
  constructor(g) {
    this.g = g; this.erros = new Map(); this.zera(); const erra = (m, onde) => { const k = `${String(m).slice(0, 110)}${onde ? ' · ' + onde : ''}`; if (this.erros.has(k)) this.erros.set(k, this.erros.get(k) + 1); else if (this.erros.size < 5) this.erros.set(k, 1); }, nosso = s => !MORA || /\/z\/j-[\da-f]{6,}\//.test(s || ''), /* só os erros dos ficheiros do jogo: há extensões e navegadores que metem código seu na página */ sitio = s => (/([\w-]+\.m?js:\d+:\d+)/.exec(s || '') || [])[1] || ''; this.modulo = (quem, e) => erra(`${quem}: ${e?.message || e}`, sitio(e?.stack)); /* os que o núcleo apanha para o jogo continuar */
    addEventListener('error', e => { if (e.message && e.filename && nosso(e.filename)) erra(e.message, `${(e.filename || '').split('/').pop()}:${e.lineno}:${e.colno}`); }); addEventListener('unhandledrejection', e => { const r = e.reason; if (r?.name === 'AbortError' || r?.name === 'NotAllowedError' || !nosso(r?.stack)) return; erra(r?.message || r, sitio(r?.stack)); });
    this.S = 0; if (!this.conta) return; const fim = () => { if (document.hidden) this.manda(); }; document.addEventListener('visibilitychange', fim); addEventListener('pagehide', () => this.manda()); setInterval(() => this.passo(), 1000);
    // Uma página que ficou aberta de um dia para o outro: se saiu uma versão nova, recarrega-se sozinha ao voltar a ser vista, mas só no menu e sem ficha aberta
    let t = Date.now(); document.addEventListener('visibilitychange', async () => { const g = this.g, livre = () => g.state === 'menu' && g.pronta && !g.n?.m?.perfil?.est?.on && !document.hidden; if (document.hidden) { t = Date.now(); return; } if (Date.now() - t < 6e5 || !livre()) return; try { const r = await (await fetch(new URL('/versao.json', MORA), { cache: 'no-store' })).json(); if (typeof r.v === 'string' && r.v !== VER && livre()) { g.sair = true; location.reload(); } } catch { /* sem rede */ } });
  }
  // Os programas de teste não contam
  get conta() { return SITIO_VIVO && (!navigator.webdriver || !!window.__pulso); }
  get quer() { return this.conta && this.g.opt.contas !== false; }
  zera() { this.s = 0; this.q = 0; this.qt = 0; this.quedas = 0; this.graf = 0; this.comecou = false; }
  // A imagem perdeu-se. onde: 0 a carregar a cidade, 1 com o menu à vista e a imagem por acabar, 2 no menu, 3 no primeiro minuto de jogo, 4 mais tarde
  perdeu() { const g = this.g; this.graf++; this.onde = g.state === 'load' ? 0 : !g.pronta ? 1 : g.state !== 'play' ? 2 : this.S < 60 ? 3 : 4; this.foi = true; this.manda(); }
  // Ficou tudo pronto para desenhar a cidade. Vai no recado seguinte
  pronto() { this.pr = Math.round(performance.now() / 100) / 10; this.porDizer = true; }
  // O menu apareceu
  async abriu() {
    const g = this.g, c = Math.round(performance.now() / 100) / 10; window.__chegou = 1; this.menu = true; if (!this.quer) return; const i = aparelho(); await pergunta; const r = await pede('conta', { i, q: g.qname, c, ...(window.__trouxe && { t: Math.round(window.__trouxe / 100) / 10 }), ...(g.poupada && { af: 1 }), ...descarga(), og: ORIGEM, ...(g.saved && this.quem()), u: placa(g.gpu), M: modelo, ...(novo && { novo: 1 }) }); if (r?.cx) g.n?.m?.correio?.caixa(r.cx); if (r?.aviso || r?.man) this.aviso?.(r);
  }
  quem() { const p = this.g.n?.m?.perfil, b = p?.bairro || ''; return { n: p?.alcunha || p?.nome || '', ...(b && { b }) }; }
  comeca() { this.comecou = true; this.quadros = this.g.quadros; }
  passo() { const g = this.g, joga = g.state === 'play' && !g.paused && !document.hidden, n = g.quadros | 0; if (joga) { this.s++; this.S++; if (this.antes && n > this.quadros) { this.q += n - this.quadros; this.qt++; } } this.quadros = n; this.antes = joga; if (this.s >= 900) this.manda(); }
  // Quem fecha a página não espera por respostas: o recado segue sozinho
  manda() {
    /* y: fechou-se (ou escondeu-se) a página antes de a imagem estar pronta; se afinal voltou, o recado seguinte desconta-o */ let y = 0; if (this.menu && !this.pr && !this.foi && !this.saiu) { this.saiu = true; y = 1; } else if (this.porDizer && this.saiu) y = -1;
    if (!this.quer || (this.s < 5 && !this.erros.size && !this.graf && !this.porDizer && !y)) return; const g = this.g, e = [...this.erros].map(([m, n]) => [m, n]), F = g.focus;
    const o = { i: aparelho(), d: TEL ? 't' : 'p', v: VER, s: this.s, S: this.S, u: placa(g.gpu), M: modelo, ...(this.qt > 4 && { f: Math.round(this.q / this.qt), ...(g.eco && { a: [g.eco.ap | 0, Math.round(g.eco.cpu || 0), Math.round(g.eco.gpu || 0), Math.round((g.scale || 0) * 100)] }) }), ...(this.comecou && { j: 1, /* vinte e tantos: missões dos capítulos já feitas (os números abaixo são da conta antiga) */ h: 20 + Object.keys(g.n?.m?.missoes?.feitas || {}).filter(k => /^c\dm\d$/.test(k)).length }), ...(g.state === 'play' && { ...this.quem(), l: g.rede?.lugar(F.x, F.z) || '', nv: g.n?.m?.nivel?.n, kz: Math.round(g.player?.money || 0) }), ...(this.quedas && { r: this.quedas }), ...(this.graf && { g: this.graf, k: this.onde }), ...(this.porDizer && { p: this.pr }), ...(y && { y }), ...(e.length && { e }) };
    try { navigator.sendBeacon(`${MORA}?f=fim`, new Blob([JSON.stringify(o)], { type: 'application/json' })); } catch { /* paciência */ } this.erros.clear(); this.porDizer = false; this.zera();
  }
}
