// O que a banda sabe de ti: Respeito (0 a 100), Suspeita (0 a 100) e Contactos. O respeito sobe com trabalho, palavra cumprida e ajuda; a suspeita
// sobe com crimes e desce com o tempo e a boa conduta. Mexem nos preços, nas conversas, nas missões e na polícia, e nunca fecham a história.
// Para os outros módulos (n.m.fama): respeito, suspeita, muda({ r, s, c }), conhece(id), deve(id), usa(id), preco(tipo, v), policia(serio), micha, fala(q).
import { el } from '../nucleo.js';
import { CONTACTOS } from '../vida/contactos.js';
import { OFICIOS, feitos } from '../vida/caminhos.js';
const { min, max, round, abs } = Math, lim = v => min(100, max(0, v)), pick = L => L[Math.floor(Math.random() * L.length)];
const BOAS = ['favores', 'ajudas', 'devolveu', 'deu', 'paz', 'recados'], soma = (S, L) => L.reduce((a, k) => a + (+S[k] || 0), 0);
// Como se diz cada valor, para quem não quer números
const NOME = { r: [[75, 'A banda toda confia em ti'], [50, 'És gente de palavra'], [28, 'Já te cumprimentam na rua'], [0, 'Ainda ninguém sabe quem és']], s: [[70, 'A polícia tem a tua cara na parede'], [40, 'Há agentes a perguntar por ti'], [15, 'Alguém falou de ti na esquadra'], [0, 'Ninguém desconfia de ti']] };
const diz = (k, v) => NOME[k].find(([a]) => v >= a)[1];
const CSS = `#fama{position:absolute;right:calc(100% + 12px);top:50%;transform:translateY(-50%);display:grid;gap:3px;justify-items:end;pointer-events:none}#fama span{font:800 16px/1.15 var(--ui);white-space:nowrap;padding:3px 9px 4px;border-radius:99px;color:#fff;background:#1d7a4d;animation:fama 3.4s ease-out both}#fama span.mau{background:#a83a17}#fama span.con{background:#2f5f9f}@keyframes fama{0%{opacity:0;transform:translateY(8px)}9%,82%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-8px)}}#kumbu{position:relative}.toque #fama span{font-size:12.5px;padding:2px 7px 3px}
.fone .fama{display:grid;grid-template-columns:1fr 1fr;gap:9px 14px;margin:2px 0 14px;padding:12px 14px;border-radius:18px;background:rgba(247,241,227,.1)}.fone .fama div{display:grid;grid-template-columns:1fr auto;gap:3px 8px;align-items:baseline;font:700 16px/1.1 var(--ui)}.fone .fama b{font-variant-numeric:tabular-nums}.fone .fama i{grid-column:1/-1;height:7px;border-radius:9px;background:rgba(247,241,227,.18);overflow:hidden}.fone .fama i u{display:block;height:100%;border-radius:9px;background:var(--b)}.fone .fama small{grid-column:1/-1;font:500 13.5px/1.2 var(--ui);opacity:.85}.fone .fama p{grid-column:1/-1;margin:2px 0 0;font:600 14.5px/1.25 var(--ui)}
@media (prefers-reduced-motion:reduce){#fama span{animation-name:famaq}@keyframes famaq{0%,90%{opacity:1}100%{opacity:0}}}`;

export default class Fama {
  constructor(g) {
    const n = g.n; this.g = g; this.n = n; this.r = 12; this.s = 0; this.K = new Map(); this.novo = 1; this.t = 0; this.ult = -99; this.ja0 = null; this.soma = { r: 0, s: 0 }; n.estilo('fama', CSS);
    n.ouve('comeca', () => { this.ja0 = null; this.t = 0.5; this.liga(); }); n.ouve('crime', (tipo, d = {}) => this.crime(tipo, d)); n.ouve('historia', () => { this.t = 0; }); n.ouve('dormiu', (_, h) => { if (h > 4) this.muda({ s: -6 }, true); });
    n.ouve('detido', () => this.muda({ r: -3, s: -20 }, true)); // quem paga na esquadra sai de lá com a conta mais limpa
  }
  get respeito() { return round(this.r); }
  get suspeita() { return round(this.s); }
  // ---------- Contactos ----------
  tem(id) { return this.K.has(id); }
  get contactos() { return [...this.K.keys()].filter(id => CONTACTOS[id]); }
  // Quantos favores te deve
  deve(id) { return this.K.get(id) || 0; }
  conhece(id, favores = 1) { if (!CONTACTOS[id]) return false; const novo = !this.K.has(id); this.K.set(id, min(3, (this.K.get(id) || 0) + favores)); return novo; }
  // Cobrar um favor: gasta-se
  usa(id) { const k = this.deve(id); if (k < 1) return false; this.K.set(id, k - 1); this.n.avisa('favor', id); return true; }
  // ---------- Mudar ----------
  // { r: ±respeito, s: ±suspeita, c: ['id'…] ou { id: favores } }. calado: não se mostra no canto
  muda({ r = 0, s = 0, c } = {}, calado) {
    const a = this.r, b = this.s, N = []; this.r = lim(a + r); this.s = lim(b + s); for (const [id, k] of Array.isArray(c) ? c.map(id => [id, 1]) : Object.entries(c || {})) if (this.conhece(id, k)) N.push(CONTACTOS[id].nome); if (!calado) { const dr = round(this.r) - round(a), ds = round(this.s) - round(b); if (dr) this.sobe(`${dr > 0 ? '+' : '−'}${abs(dr)} respeito`, dr > 0 ? '' : 'mau'); if (ds) this.sobe(`${ds > 0 ? '+' : '−'}${abs(ds)} suspeita`, ds > 0 ? 'mau' : ''); for (const q of N) this.sobe(`Contacto: ${q}`, 'con'); } return this;
  }
  // Uma linha pequena ao lado do kumbu, que se vai embora sozinha: nada de avisos
  sobe(t, k = '') { const g = this.g, w = document.getElementById('kumbu'); if (!w || g.state !== 'play') return; if (!this.B) { this.B = el('div'); this.B.id = 'fama'; this.B.setAttribute('role', 'status'); w.append(this.B); } while (this.B.childElementCount > 2) this.B.firstChild.remove(); const s = el('span', k, t); this.B.append(s); this.n.daqui(3.4, () => s.remove()); }
  crime(tipo, d) {
    const g = this.g; if (d.testemunha || d.autor && d.autor !== g.player || g.time - this.ult < 5) return; this.ult = g.time; const h = min(3, d.grau ?? 0.3), serio = d.serio ?? h >= 0.5; this.muda(serio ? { s: 4 + 3 * h, r: -1.5 } : { s: 1.5, r: -0.4 }, !serio);
  }
  // ---------- O que muda na cidade ----------
  // Quem tem nome na banda paga menos; de quem se desconfia cobra-se mais
  get desconto() { return (this.r >= 75 ? 0.9 : this.r >= 50 ? 0.95 : 1) * (this.s >= 60 ? 1.08 : 1); }
  preco(tipo, v) { if (/^(stop|multa|renda|casa)$/.test(tipo) || !(v > 0)) return v; const k = this.desconto; return k === 1 ? v : max(10, round(v * k / 10) * 10); }
  // Quanto pesa um crime aos olhos da polícia
  policia(serio) { return this.s >= 70 ? 1.3 : this.s >= 40 ? 1.12 : !serio && this.r >= 50 && this.s < 15 ? 0.7 : 1; }
  // E quanto custa calar um agente
  get micha() { return this.s >= 70 ? 1.35 : this.s >= 40 ? 1.15 : this.r >= 60 && this.s < 15 ? 0.85 : 1; }
  // De vez em quando, quem passa mostra que sabe quem és. q: 'jovem' | 'adulto' | 'kota'
  fala(q) {
    if (this.s >= 55 && Math.random() < 0.5) return pick(q === 'kota' ? ['Ouvi falar de ti. E não foi bem.', 'Na minha porta não quero makas.', 'Ainda vais a tempo de ganhar juízo.'] : ['A polícia andou aqui a perguntar por ti.', 'Tu és quem eu penso? Fala baixo.', 'Dizem coisas de ti na banda…', 'Xé, contigo não me vêem na rua.']);
    if (this.r >= 50 && Math.random() < 0.4) return pick(q === 'kota' ? ['Olha quem é! Gente que trabalha.', 'A tua mãe deve estar contente contigo.', 'Assim é que se é gente.'] : ['{nome}! Obrigad[a|o] por aquilo do outro dia.', 'Falam bem de ti lá em casa.', '{nome}, contigo a banda está em boas mãos.', 'Se precisares, é só bater à porta.']);
    return '';
  }
  // ---------- O tempo passa ----------
  conta() { const S = this.g.stats || {}; return { t: OFICIOS.reduce((a, o) => a + feitos(this.g, o), 0), b: soma(S, BOAS) }; }
  // Quem já jogava antes: faz-se a conta pelo que já fez
  estreia() { const S = this.g.stats || {}, C = this.conta(), p = this.n.m.perfil?.c || {}; this.novo = 0; this.r = min(60, 12 + C.t * 0.6 + C.b * 1.2 + (S.casamentos ? 8 : 0) + min(6, S.votos || 0)); this.s = min(35, (S.assaltos || 0) * 1.5 + (p.detido || 0)); }
  // Contactos que vêm das histórias já contadas
  liga() { const f = this.n.m.missoes?.feitas || {}; for (const id in CONTACTOS) if (!this.K.has(id) && [CONTACTOS[id].veio].flat().some(k => k && f[k])) this.K.set(id, 1); }
  update(dt) {
    const g = this.g; if (g.state !== 'play') return; if (this.s > 0 && !g.police.level && g.time - this.ult > 30) this.s = max(0, this.s - dt / 34); if ((this.t -= dt) > 0) return; this.t = 2; if (this.novo) this.estreia(); this.liga();
    const C = this.conta(), A = this.ja0; this.ja0 = C; if (!A) return; const a = max(0, min(4, C.t - A.t)), b = max(0, min(4, C.b - A.b)); if (a || b) this.muda({ r: (a + b * 1.5) * (this.r > 70 ? 0.4 : this.r > 45 ? 0.7 : 1), s: -2 * (a + b) });
  }
  // ---------- No telemóvel ----------
  quadro(c) {
    const x = el('div', 'fama'), L = (nome, v, cor, txt) => { const d = el('div'), i = el('i'), u = el('u'); u.style.width = v + '%'; i.style.setProperty('--b', cor); i.append(u); d.append(el('span', '', nome), el('b', '', String(v)), i, el('small', '', txt)); x.append(d); }; L('Respeito', this.respeito, '#39b377', diz('r', this.r)); L('Suspeita', this.suspeita, '#e2662d', diz('s', this.s)); c.append(x);
  }
  // Uma linha com quem te deve favores
  get devem() { const d = this.contactos.filter(id => this.deve(id)); return d.length ? `${d.length === 1 ? 'Deve-te um favor' : 'Devem-te favores'}: ${d.slice(0, 3).map(id => CONTACTOS[id].nome).join(', ')}${d.length > 3 ? '…' : ''}` : ''; }
  // A lista de quem te conhece
  lista(c) { const n = this.n, K = this.contactos; if (!K.length) { c.append(el('p', '', 'Quem ajudas nas missões e na rua fica teu contacto.')); return; } for (const id of K) { const q = CONTACTOS[id], k = this.deve(id); c.append(n.linha({ nome: q.nome, desc: q.faz, cor: q.cor, valor: k ? `${k} ${k === 1 ? 'favor' : 'favores'}` : 'Contacto' })); } }

  guarda() { return this.novo ? undefined : { r: round(this.r * 10) / 10, s: round(this.s * 10) / 10, k: Object.fromEntries(this.K) }; }
  carrega(o) { const ok = o && typeof o === 'object', v = (x, d) => (Number.isFinite(x) ? lim(x) : d); this.novo = ok ? 0 : 1; this.r = v(o?.r, 12); this.s = v(o?.s, 0); this.K = new Map(); if (ok && o.k && typeof o.k === 'object') for (const id in o.k) if (CONTACTOS[id]) this.K.set(id, min(3, max(0, o.k[id] | 0))); this.ja0 = null; this.ult = -99; }
}
