// Jogar com os outros sem sair do jogo: onde se joga (só, numa sala privada, numa partilhada ou na cidade de toda a gente), o link para
// mandar e a lista de quem lá anda. Abre-se na Pausa e nas Definições. A entrada pelo menu inicial está em js/mod/entrada.js.
import { el } from './nucleo.js';
import { limpaNome } from './rede.js';
import { codigoBom, copiaTexto, limpaCodigo } from './nuvem.js';
import { SITIO } from './versao.js';

export const CSS = `
#nmenu .sheet.amigos{width:min(900px,100%)}.amigos .corpo{display:grid;grid-template-columns:1fr 1fr;gap:0 28px;align-content:start}.amigos .corpo>.so{grid-column:1/-1}
.amigos h3{margin:14px 0 0;font:400 23px/1 var(--sign);color:#ffc9a6}.amigos .corpo>div>h3:first-child{margin-top:2px}.amigos .row{margin-top:7px;min-height:46px;padding:7px 14px}.amigos .row small{font-size:15px;line-height:1.15}
.amigos .convite{display:flex;gap:14px;align-items:center;margin-top:9px;padding:12px;border-radius:8px;background:#0a3040}.amigos .convite canvas{width:124px;height:124px;flex:none;border-radius:4px;image-rendering:pixelated}.amigos .convite strong{display:block;font:400 34px/1 var(--sign);letter-spacing:.06em}.amigos .convite small{display:block;margin-top:5px;font-size:16px;line-height:1.2;overflow-wrap:anywhere;-webkit-user-select:text;user-select:text}
.amigos .botoes{display:flex;flex-wrap:wrap;gap:8px;margin-top:9px}.amigos .botoes button{flex:1 1 auto;min-height:44px;padding:5px 14px;font-size:18px;text-align:center}.amigos label input[type=text]{width:168px}.amigos label input.cod{text-transform:uppercase;letter-spacing:.1em}.amigos .nota{margin-top:9px;font-weight:600;font-size:17px;line-height:1.25}
.amigos .entrar{display:flex;gap:8px;align-items:center}.amigos .entrar button{min-height:44px;padding:4px 16px;font-size:18px}
@media(max-width:700px) and (orientation:portrait){.amigos .corpo{display:block}}
.toque .amigos h3{font-size:19px;margin-top:9px}.toque .amigos .row{min-height:40px;padding:5px 11px;margin-top:5px}.toque .amigos .row small{font-size:13px}.toque .amigos .convite{padding:9px}.toque .amigos .convite canvas{width:88px;height:88px}.toque .amigos .convite strong{font-size:25px}.toque .amigos .convite small{font-size:13px}.toque .amigos .nota{font-size:15px}.toque .amigos .botoes button{min-height:40px;font-size:16px;padding:4px 11px}`;
const longe = d => d < 950 ? `${Math.max(5, Math.round(d / 10) * 10)} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`, gente = n => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`;

export class Convida {
  constructor(g) { this.g = g; this.qr = el('canvas'); this.qr.setAttribute('aria-label', 'Código para abrir o jogo no telemóvel'); }
  // Uma linha para a Pausa e para as Definições: como se está a jogar agora
  resumo() { const R = this.g.rede, P = R.ponte, n = R.amigos.size; return !R.on ? 'Estás a jogar só.' : P?.aberta ? `Estás ${P.cidade ? 'na Luanda aberta' : 'numa sala partilhada'}, com ${n ? `mais ${n} ${n === 1 ? 'jogador' : 'jogadores'}` : 'a rua ainda vazia'}.` : n ? `Estás com ${n === 1 ? R.malta()[0].nome : n + ' amigos'}.` : 'A tua sala está aberta. Falta mandar o link.'; }
  // convida: abre logo a minha sala, para o convite já servir
  abre({ convida = false } = {}) {
    const g = this.g, n = g.n, R = g.rede, P = R.ponte; if (g.state !== 'play' || g.cut || g.dying) return; n.estilo('amigos', CSS); if (convida && P?.nuvem && !R.on) R.abre();
    this.h = n.painel({ titulo: 'Amigos', sub: () => this.resumo(), classe: 'amigos', constroi: (c, h) => { this.h = h; this.pinta(c); }, fim: () => { clearInterval(i); R.onestado = R.onconta = null; this.h = null; } });
    const de = () => { if (this.h && n.pilha[n.pilha.length - 1] === this.h && !this.h.corpo.querySelector('input:focus')) this.h.refaz(); }; R.onestado = R.onconta = de; let k = 0; const i = setInterval(() => { if (++k % 5 === 0 && P?.nuvem && !document.hidden) P.cidades(); de(); }, 3000); if (P?.nuvem) P.cidades().then(de);
  }
  // Muda de cidade e fica no sítio
  async vai(sala) { const R = this.g.rede; if (sala === null) R.fecha(); else { this.vou = sala || 'minha'; this.h?.refaz(); await R.abre(sala); this.vou = null; } this.h?.refaz(); }
  pinta(c) {
    const g = this.g, n = g.n, R = g.rede, P = R.ponte, A = el('div'), B = el('div'); if (!P) { this.semPonte(c); return; } c.append(A, B); const net = P.nuvem, aberta = R.on && P.aberta;
    // Onde se joga
    A.append(el('h3', '', 'Com quem jogas')); const vou = this.vou, L = [{ nome: net ? 'Sala privada' : 'Só com amigos', desc: net ? 'Só entra quem tiver o teu link' : 'Quem estiver na mesma rede', activo: vou ? vou === 'minha' : R.on && !aberta, faz: () => { this.vai(net ? P.minha : undefined); }, fica: true }];
    if (net) L.unshift({ nome: 'Luanda aberta', desc: 'Toda a gente na mesma cidade', valor: vou === 'aberta' ? 'A entrar…' : P.naRua ? gente(P.naRua) : '', activo: vou ? vou === 'aberta' : aberta && P.cidade, faz: () => { this.vai('aberta'); }, fica: true }, { nome: 'Sala partilhada', desc: 'Fica na lista e entra quem quiser', valor: vou === 'partilhada' ? 'A abrir…' : '', activo: vou ? vou === 'partilhada' : aberta && !P.cidade, faz: () => { if (!aberta || P.cidade) this.vai('partilhada'); }, fica: true }); L.push({ nome: 'Só eu', desc: 'A cidade fica só para ti', activo: !R.on && !vou, faz: () => { this.vai(null); }, fica: true }); for (const i of L) A.append(n.linha(i, this.h || { refaz() {} }));
    const no = el('label', '', 'O teu nome '), ni = el('input'); ni.type = 'text'; ni.maxLength = 14; ni.spellcheck = false; ni.value = R.nome || limpaNome(n.m.perfil?.chama) || ''; ni.oninput = () => { R.nome = limpaNome(ni.value) || R.nome; R.t = 0; }; ni.onchange = () => { R.lembra(n.m.perfil?.av); g.guardaOpt(); }; no.append(ni); A.append(no);
    // O convite
    B.append(el('h3', '', 'O teu link')); const mora = net ? P.morada : P.info?.moradas?.[0];
    if (R.on && mora) {
      const K = el('div', 'convite'), t = el('div'); if (this.qrDe !== mora) { this.qrDe = mora; g.poeQr(mora, this.qr); } t.append(el('strong', '', net && !P.aberta ? P.sala : 'Dikumby'), el('small', '', mora.replace(/^https?:\/\//, ''))); K.append(this.qr, t); const F = el('div', 'botoes'), cop = el('button', 'go', 'Copiar o link'); cop.type = 'button'; cop.onclick = async () => { cop.textContent = await copiaTexto(mora) ? 'Copiado. Cola numa mensagem' : 'Copia a morada à mão'; };
      if (navigator.share && net) { const en = el('button', 'go', 'Partilhar'); en.type = 'button'; en.onclick = () => P.parte(); cop.className = ''; cop.textContent = 'Copiar'; F.append(en); } F.append(cop); B.append(K, F, el('p', 'nota', net ? 'Quem o abrir vem ter contigo e fica na tua lista de amigos.' : 'Quem o abrir aparece logo na tua cidade.'));
    } else B.append(el('p', 'nota', net ? 'Escolhe uma sala e o link aparece aqui.' : 'Fecha a janela preta do jogo e abre «Jogar com amigos.bat».'));
    if (net) { const E = el('label', '', 'Tens um código? '), s = el('span', 'entrar'), i = el('input', 'cod'), b = el('button', '', 'Entrar'); i.type = 'text'; i.maxLength = 12; i.autocomplete = 'off'; i.spellcheck = false; i.size = 8; i.setAttribute('aria-label', 'Código da sala'); b.type = 'button'; b.disabled = true; i.oninput = () => { const v = limpaCodigo(i.value); if (v !== i.value) i.value = v; b.disabled = !codigoBom(v); }; b.onclick = () => { this.vai(i.value); i.blur(); }; s.append(i, b); E.append(s); B.append(E); const O = n.m.entrada?.lista(this.h || { refaz() {} }, k => { this.vai(k); }, R.on ? P.sala : '') || []; if (O.length) B.append(el('h3', '', 'Outras cidades abertas'), ...O.slice(0, 6)); }
    // Quem lá anda
    if (!R.on) return; const M = R.malta(), F = g.focus, d = a => Math.hypot(a.pos.x - F.x, a.pos.z - F.z); A.append(el('h3', '', 'Na cidade contigo')); if (!M.length) A.append(el('p', 'nota', R.estadoT === 'ligado' ? 'Ainda não chegou ninguém. O jogo continua.' : R.estadoT === 'cheia' ? 'Essa sala já está cheia.' : R.porque(R.estadoT) || 'A ligar…'));
    for (const a of M.sort((a, b) => R.laco(b) - R.laco(a) || d(a) - d(b))) A.append(n.linha({ nome: a.nome, desc: `${R.lugar(a.pos.x, a.pos.z)}${aberta && R.laco(a) ? ' · amigo' : ''}`, cor: a.cor, valor: longe(d(a)), fica: true, faz: () => { n.m.papo?.menu(a, true); } }, this.h || {}));
  }
  // A cópia que corre só neste computador não tem ponte: aponta para a da internet
  semPonte(c) {
    const D = el('div', 'so'), F = el('div', 'botoes'), a = el('button', 'go', 'Abrir a versão da internet'), b = el('button', '', 'Copiar a morada'), m = SITIO; D.append(el('p', 'nota', 'Este jogo corre só neste computador. Para jogar com amigos longe, usa a versão da internet.'), el('p', 'nota', m.replace('https://', ''))); a.type = b.type = 'button'; a.onclick = () => window.open(m, '_blank', 'noopener'); b.onclick = async () => { b.textContent = await copiaTexto(m) ? 'Copiado. Cola numa mensagem' : 'Copia a morada à mão'; }; F.append(a, b); D.append(F, el('p', 'nota', 'Na mesma rede Wi-Fi também dá: fecha o jogo e abre «Jogar com amigos.bat».')); c.append(D);
  }
}
