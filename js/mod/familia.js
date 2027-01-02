// Formar família: pedir a mão à mesa dos mais velhos, juntar os trapos numa casa, ter filhos (ou adoptá-los) e ver crescer a casa toda.
// Quem se conhece e se namora está em amores.js; aqui começa o que vem depois. O caminho todo lê-se na aplicação «Família» do telemóvel.
// js/familia/: falas (o que se diz), pedido (a lista e a cerimónia), lar (a vida a dois em casa), filhos (bebé, miúdos, escola), chao (por onde se anda).
import * as T from '../familia/falas.js';
import { Pedido } from '../familia/pedido.js';
import { Lar } from '../familia/lar.js';
import { Filhos } from '../familia/filhos.js';
import { Pais } from '../familia/pais.js';
import { LISTA } from './casas.js';
import { trato } from '../portas/gente.js';
import { tira } from '../gente/falas.js';
import { em24, escala, fundo } from '../telefone/aspecto.js';
import { el } from '../nucleo.js';
import { clamp, fmtKz } from '../util.js';
const { hypot, round, max, min } = Math;
const CORACAO = em24((c, t) => { fundo(c, t, '#f2708a', '#b3203f'); escala(c, t); c.fillStyle = '#fff6ee'; c.beginPath(); c.moveTo(12, 19.4); c.bezierCurveTo(1.6, 12.6, 3.6, 5.2, 8.2, 5.2); c.bezierCurveTo(10.2, 5.2, 11.4, 6.3, 12, 7.7); c.bezierCurveTo(12.6, 6.3, 13.8, 5.2, 15.8, 5.2); c.bezierCurveTo(20.4, 5.2, 22.4, 12.6, 12, 19.4); c.fill(); });
const CSS = `.fone .fam-passo{margin:2px 0 12px;padding:12px 14px;border-radius:16px;background:rgba(242,112,138,.16)}.fone .fam-passo b{display:block;font-size:19px;line-height:1.15}.fone .fam-passo small{display:block;margin-top:3px;font-size:15px;line-height:1.3;opacity:.85}.fone .fam-barra{height:8px;margin:6px 0 12px;border-radius:5px;background:rgba(255,255,255,.18);overflow:hidden}.fone .fam-barra i{display:block;height:100%;border-radius:5px;background:#f2708a}.fam-nome{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center}.fam-nome input{width:100%;min-height:50px;font-size:22px;text-align:center}.fam-nome .erro{grid-column:1/-1;margin:0;min-height:1.3em;color:#ffb59a;font-weight:600}`;
const num = (x, a, b, d) => (Number.isFinite(x) ? clamp(x, a, b) : d);

export default class Familia {
  constructor(g) {
    const n = g.n; this.g = g; this.n = n; this.t = 0; this.zera(); this.pedido = new Pedido(this); this.lar = new Lar(this); this.filhos = new Filhos(this); this.pais = new Pais(this); n.estilo('familia', CSS);
    const D = (id, titulo, txt, quando) => n.dica({ id: 'familia:' + id, grupo: 'Família', titulo, txt, quando }); D('pedir', 'O passo seguinte', 'Para pedir a mão, fala disso num encontro ou liga na aplicação <b>Família</b>. A lista está lá.'); D('casa', 'Casa a dois', 'Comam à mesma mesa, dancem e conversem: é isso que mantém a casa feliz.'); D('filhos', 'Filhos', 'Só andam em casa e na escola. Brinca, ajuda nos trabalhos e conta-lhes uma história à noite.');
    n.app({ id: 'familia', nome: 'Família', cor: '#b3203f', letra: 'F', ordem: 9, icone: CORACAO, abre: (c, h) => this.app(c, h) });
    n.ouve('casa', id => this.temCasa(id)); n.ouve('semCasa', id => this.semCasa(id)); n.ouve('dormiu', (id, h) => { if (h > 4 && g.comum?.on && g.time - this.tl > 300) this.passaDia(); }); n.ouve('comeca', () => { this.s.dg = this.G.d; this.tl = g.time; this.acerta(); });
  }
  get G() { return this.g.n.m.gente; }
  // Quem mora na casa dos sogros, para js/portas/casa.js não lá pôr outra família
  deles(i) { return this.pedido.deles(i) || this.pais.deles(i); }
  get casas() { return this.g.n.m.casas; }
  // Quem namora, casou ou vive connosco (js/mod/amores.js); nada se ainda não há ninguém
  get a() { return this.g.n.m.amores?.namoro || null; }
  // Vivem mesmo na mesma casa, e está tudo bem entre os dois
  get juntos() { const a = this.a; return a?.fase === 5 && !this.s.malas && !!this.s.casa ? a : null; }
  // ped: já se falou do pedido; carta: [abertura, promessa]; visto: já nos conhecem; casa: onde se mora; vem: espera-se pela mala; dias: de vida em família;
  // cas: já casaram (js/missoes/casar.js); dg: último dia contado; humor 0–100; caixa: kumbu da casa; F: filhos; esp: { k 'bebe'|'papeis', d } quem vem a caminho; nao: até que dia não se fala de filhos; malas: foi para casa da mãe
  zera() { this.s = { ped: 0, carta: null, visto: 0, cas: 0, casa: null, vem: 0, dias: 0, dg: 5, humor: 60, caixa: 0, F: [], esp: null, nao: 0, malas: 0, longe: 0, hoje: {} }; this.tl = -999; }

  // ---------- Falar ----------
  // {os}, {dois}, {juntos} dizem-se do par; <mulher|homem> e <nome> falam de x (quem vive connosco, se não se disser outra pessoa)
  ele(t, x = this.a?.p) { const duas = !this.G.conv.eleM && this.a?.p.f === 'f', K = { os: 'as', dois: 'duas', juntos: 'juntas' }; return t.replace(/\{(os|dois|juntos)\}/g, (_, k) => (duas ? K[k] : k)).replace(/<([^<>|]*)\|([^<>]*)>/g, (_, f, m) => (x?.f === 'm' ? m : f)).replace(/<nome>/g, x?.nome || ''); }
  txt(t, p, x) { return this.G.conv.af(this.ele(t, x), p ? { pes: p } : null); }
  l(L, p = this.a?.p, x) { return this.txt(tira(L), p, x); }
  corpo(e) { return e && !e.gone ? { pos: e.pos, b: e._b } : undefined; }
  fala(p, e, t) { return this.n.conversa(trato(p), [].concat(t), null, { corpo: this.corpo(e), livre: true }); }
  // R: [[o que se diz, quanto vale, resposta]…]; devolve o índice escolhido
  pergunta(p, e, t, R, seg = 28) { return this.n.conversa(trato(p), [].concat(t), R.map((r, i) => ({ t: this.txt(r[0], null), v: i })), { corpo: this.corpo(e), livre: true, seg }); }
  diz(e, L, p, seg, x) { const t = this.l(L, p, x); if (e && !e.gone) this.g.vida.fala.diz(e, t, seg || clamp(1.6 + t.length * 0.05, 2, 4.4), 1.95); return t; }
  recado(L, o = {}) { const a = this.a; return a && this.n.m.amores.escreve(a, [this.ele(tira(L), o.x)], o); }
  humor(v) { this.s.humor = clamp(this.s.humor + v, 0, 100); }
  // Acaba o passeio que estivesse a meio, sem despedidas: a pessoa entrou connosco ou já está lá dentro
  larga() { const A = this.n.m.amores, a = this.a, d = A?.d; if (!a) return; if (d?.a === a) { const e = d.ao?.e || d.e; d.ao?.solta?.(); d.fecha(); if (e && !e.gone) this.g.peds.remove(e); } if (a.e && !a.e.gone) this.g.peds.remove(a.e); a.e = null; }

  // ---------- Na conversa de rua ----------
  opcoes(a) {
    const S0 = this.s, P = this.pedido; if (a !== this.a || a.so) return null;
    if (a.fase === 3 && !S0.ped) return [{ t: this.dizMao(), v: S => { S.txt = this.pedeMao(a); } }];
    if (a.fase === 3) return [{ t: 'Como está a nossa lista?', v: S => { S.txt = this.lista(a); } }]; void P;
    if (a.fase === 4) return [{ t: T.JUNTOS.diz, v: S => { const id = this.livre1(); S.txt = this.l(id ? T.JUNTOS.malas : T.JUNTOS.sem); S.fim = true; S.depois = () => this.combina(id); } }];
    return this.juntos ? [{ t: 'Vamos para casa', v: S => { S.txt = this.l(['Bora. Estou a sonhar com o sofá.', 'Vamos. Hoje há sobras!']); S.fim = true; S.depois = () => { if (this.n.m.amores.sai(a, null, 'ja', S.e)) this.leva(this.s.casa); }; } }] : null;
  }
  // ---------- Falar do pedido: cara a cara, no fim de um encontro, por chamada ou por mensagem ----------
  // Quem já namora pode falar disso. Só não dá se a relação esfriou, e aí diz-se quanto falta
  pronto(a = this.a) { return !!a && a.af >= 50; }
  dizMao() { return this.l(T.PEDE.diz); }
  pedeMao(a) { const S = this.s; if (!this.pronto(a)) return [this.l(T.PEDE.cedo)]; S.ped = 1; this.pedido.casa(a); this.mapa(); this.g.save(); this.n.daqui(1.5, () => this.g.hud.toast('A lista do pedido está no telemóvel, em Família', 'bom')); return [this.l(T.PEDE.sim), this.l(T.PEDE.lista), this.l(T.PEDE.onde)]; }
  lista(a = this.a) { const f = this.pedido.falta(); return [this.l(f ? T.PEDE.falta : T.PEDE.tudo, a.p).replace(/falta \{falta\}/i, x => { const v = this.pedido.verbo(f); return `${x[0] === 'f' ? v.toLowerCase() : v} ${f}`; })]; }
  // A chamada: pede-se logo ali, sem ter de encontrar a pessoa na rua
  async liga() {
    const { n, g } = this, a = this.a; if (!a || a.fase !== 3 || this.s.ped || n.falando) return; if (this.lig) return; this.lig = true;
    try { const q = trato(a.p), v = await n.conversa(q, [this.l(T.PEDE.estou, a.p)], [{ t: this.dizMao(), v: 1 }, { t: 'Era só para ouvir a tua voz', v: 2 }], { livre: true, seg: 40 }); if (!v || this.a !== a) return; await n.conversa(q, v === 1 ? this.pedeMao(a) : [this.l(T.PEDE.voz, a.p)], null, { livre: true }); void g; } finally { this.lig = false; }
  }
  // Onde a Kota Domingas espera quem já tem o sim da família
  get papeis() { const H = this.n.m.missoes, d = H?.disp?.find(d => d.q.id === 'casamento'), q = d && H.onde(d.q); return q ? { x: q.x, z: q.z } : null; }
  // Uma casa nossa onde se possa entrar
  livre1() { const C = this.casas; if (!C) return null; const L = C.proprias.filter(id => !C.c[id].fora); return L.includes(C.morada) ? C.morada : L[0] || null; }
  leva(id) { const F = this.casas?.F[id]; if (F) { this.g.userGoal(F.x, F.z); this.g.hud.toast(`Caminho marcado: ${LISTA[id].curto}`); } }
  // Com casa, vai-se lá à espera da mala; sem casa, mostra-se a mais barata que esteja livre
  combina(id) { if (id) { this.s.vem = 1; this.leva(id); } else { const v = Object.keys(this.casas?.F || {}).filter(i => !LISTA[i].solta && !LISTA[i].propria).sort((a, b) => LISTA[a].renda - LISTA[b].renda)[0]; if (v) this.leva(v); } this.g.save(); }
  async depoisDoPedido(a, e, vivo) { const id = this.livre1(); if (vivo()) await this.fala(a.p, e, this.l(id ? T.JUNTOS.malas : T.JUNTOS.sem)); this.combina(id); }
  temCasa(id) { const a = this.a, S = this.s; if (!a || a.fase < 4 || S.vem || S.casa || S.malas) return; S.vem = 1; const F = this.casas.F[id]; if (this.g.missions?.run) return; /* a meio de uma missão não se manda recado nem se muda o caminho no mapa */ this.n.daqui(3, () => { if (this.s.vem) this.recado(a.fase === 5 ? T.JUNTOS.volta : T.JUNTOS.chaves); }); if (F && !this.n.dentro) this.leva(id); }
  semCasa(id) { const S = this.s, a = this.a; if (S.casa !== id) return; S.casa = null; this.filhos.larga(); const o = this.livre1(); if (o) { this.mora(o); return; } if (a?.fase === 5) this.n.daqui(4, () => this.recado(T.JUNTOS.semCasa)); }
  // A família passa a morar em id: a sala monta-se outra vez na próxima entrada
  mora(id) { const S = this.s, C = this.casas; S.casa = id; S.vem = 0; for (const k in C.F) { const s = C.sala(k); if (s?.montada && this.n.dentro !== s) s.desmonta(); } this.g.save(); }
  // Acabou tudo entre os dois (amores.acaba). Os miúdos ficam contigo e a avó ajuda
  acabou(a) { const S = this.s; if (a !== this.a) return; if (S.casa && a.fase === 5) { const s = this.casas.sala(S.casa); if (s?.montada && this.n.dentro !== s) s.desmonta(); } Object.assign(S, { ped: 0, carta: null, visto: 0, cas: 0, vem: 0, malas: 0, esp: null, humor: 60, longe: 0 }); if (!S.F.length) S.casa = null; this.pedido.q = null; this.n.marca('fam:sogros'); this.lar.saiu(); }
  voltaram(v) { this.s.malas = 0; this.s.longe = 0; this.s.humor = max(this.s.humor, 48 + round(v * 10)); this.n.m.amores.sobe(this.a, 4); this.g.hud.banner('De volta a casa', this.a.p.nome, 'bom'); this.n.daqui(2, () => this.leva(this.s.casa)); this.g.save(); }

  // ---------- Os dias em família ----------
  passaDia() {
    const S = this.s, a = this.juntos, g = this.g; this.tl = g.time; const h = S.hoje; S.hoje = {}; if (a || S.F.length) S.dias++; if (!a) { this.filhos.dia(); return; }
    const perto = h.dia || h.comeu || h.danca || h.passeio || h.brincou; S.longe = perto ? 0 : S.longe + 1; this.humor(perto ? 3 : S.longe > 1 ? -13 : -6); const come = this.casas?.daDespensa?.(S.casa, 3 + S.F.length) ? 0 : 260 + S.F.length * 90; /* com a despensa cheia não se gasta da caixa */ this.fraldas(); S.caixa += round(700 + (a.g ? 200 : 0) - come - (S.caixa > 60000 ? 300 : 0)); if (S.caixa < 0) { S.caixa = 0; this.humor(-4); }
    if (S.humor <= 8 && S.longe > 1) { S.malas = 1; this.lar.saiu(); this.n.daqui(3, () => this.recado(T.RECADO.malas)); } this.filhos.dia(); g.save();
  }
  // Chegaram compras a casa: quem lá está repara
  compras(id, d) { const S = this.s; if (S.casa !== id || !this.juntos || d <= 0) return; if (!S.hoje.compras) { S.hoje.compras = 1; this.humor(clamp(round(d / 8), 1, 6)); } const e = this.lar.e; if (e && !e.gone && this.n.dentro?.id === 'casa:' + id) this.n.daqui(0.5, () => this.diz(e, T.COMPRAS, this.a?.p, 3)); }
  // Um pacote dá para uns três dias, enquanto houver bebé
  fraldas() { const c = this.casas?.c[this.s.casa]; if (c?.desp.fraldas > 0 && this.s.F.some(f => this.filhos.bebe(f))) { this.humor(1); if (Math.random() < 0.34 && --c.desp.fraldas < 1) delete c.desp.fraldas; } }
  // A mensagem do dia (amores.novoDia); null deixa seguir a do namoro
  carta(b) {
    const S = this.s, E = L => L.map(t => this.ele(t)), x = S.F.length && S.F[(S.dias + 1) % S.F.length]; if (b.fase === 4 && !S.vem) return E(T.JUNTOS.sem); if (b.fase !== 5 || S.malas) return null; if (S.longe > 0) return E(T.RECADO.longe); if (this.G.dia() === 0 && S.dias >= 1) return E(T.RECADO.visita); if (S.caixa < 300 && S.dias > 2 && S.dias % 2) return E(T.RECADO.caixa); if (S.esp) return E(T.RECADO[S.esp.k]); if (x && S.dias % 2) return T.RECADO.filhos.map(t => this.ele(t, x)); return E(T.RECADO.bom);
  }
  // A renda sai primeiro da caixa da casa (js/mod/casas.js, conta)
  renda(id, kz) { const S = this.s; if (S.casa !== id || S.caixa < kz) return false; S.caixa -= kz; this.g.hud.toast(`Renda de ${LISTA[id].curto} paga da caixa · −${fmtKz(kz)}`); return true; }

  // ---------- No telemóvel e no mapa ----------
  mapa() { const q = this.a && this.a.fase >= 3 && (this.s.ped || this.s.visto || this.a.fase > 3) ? this.pedido.casa() : null; if (q) this.n.marca('fam:sogros', { x: q.x, z: q.z, simb: 'casa', letra: 'F', cor: '#b3203f', nome: `Família ${this.a.p.f === 'f' ? 'da' : 'do'} ${this.a.p.nome}`, longe: 300 }); else this.n.marca('fam:sogros'); }
  // O que falta fazer a seguir: { t, d, onde: { x, z } }
  passo() {
    const A = this.n.m.amores, S = this.s, a = this.a, C = this.casas, casa = id => { const F = C?.F[id]; return F && { x: F.x, z: F.z }; };
    if (!a) { const b = [...A.L.values()].filter(x => !x.so && (x.num || x.af > 0)).sort((x, y) => y.af - x.af)[0], n = b?.p.sabe ? b.p.nome : 'alguém'; if (!b?.num) return { t: b ? 'Trocar números' : 'Conhecer alguém', d: 'O coração no mapa é de quem gosta de conversar. Ouve, e pede o número.', onde: A.proximo() }; if (b.enc < 2 || b.af < 50) return { t: `Sair com ${n}`, d: `Combina pelo telemóvel. ${b.enc ? 'Mais um encontro ou dois' : 'Dois encontros'} e já se conhecem bem.`, fio: b }; return { t: `Namorar com ${n}`, d: 'Pergunta na conversa, no fim de um encontro.', fio: b }; }
    const n = a.p.nome, q = this.pedido; if (a.fase === 3) { if (!S.ped) return this.pronto(a) ? { t: 'Pedir a mão', d: `Liga a ${n}, ou fala disso num encontro.`, fio: a, mao: 1 } : { t: 'Sair mais vezes', d: `As coisas esfriaram. Carinho: ${round(a.af)} de 50. Uma prenda ou um encontro resolvem.`, fio: a }; const f = q.lista().find(i => !i.ok); return f ? { t: `Falta: ${f.t.toLowerCase()}`, d: f.d, onde: q.onde(f.k) } : { t: 'Ir fazer o pedido', d: 'Está tudo pronto. Bate à porta da família, das 8h às 21h30.', onde: q.casa() }; }
    if (!S.cas && a.fase >= 4 && !S.malas) return { t: 'Casar', d: 'A família já disse que sim. A Kota Domingas trata dos papéis na Mutamba, das 8h às 17h.', onde: this.papeis };
    return this.passoCasa(n); }
  // Depois do sim: a casa, a mala e os filhos
  passoCasa(n = this.a?.p.nome) {
    const S = this.s, C = this.casas, q = this.pedido, casa = id => { const F = C?.F[id]; return F && { x: F.x, z: F.z }; };
    if (S.malas) return { t: `Buscar ${n}`, d: 'Está em casa da mãe. Vai lá e fala com o coração.', onde: q.casa() }; if (!S.casa) { const id = this.livre1(); return id ? { t: 'Receber a mala', d: `${n} vai ter contigo a casa.`, onde: casa(id) } : { t: 'Arranjar casa', d: 'Há quatro casas com uma chave verde no mapa. O quarto no Rangel é o mais barato.', onde: casa(Object.keys(C?.F || {}).sort((x, y) => LISTA[x].renda - LISTA[y].renda)[0]) }; }
    return { ...this.filhos.passo(), onde: casa(S.casa) };
  }
  app(c, h) {
    const F = this.n.m.telemovel, A = this.n.m.amores, S = this.s, a = this.a, p = this.passo(); const d = el('div', 'fam-passo'); d.append(el('b', '', p.t), el('small', '', p.d)); c.append(d); if (p.mao) c.append(F.linha({ t: 'Falar do pedido agora', d: `Ligar a ${a.p.nome}`, classe: 'curto' }, () => { F.fecha(); this.n.daqui(0.5, () => this.liga().catch(e => this.n.erro('familia', e))); })); if (p.onde) c.append(F.linha({ t: 'Levar-me lá', classe: 'curto' }, () => F.leva(p.onde, p.t))); else if (p.fio) c.append(F.linha({ t: 'Escrever', d: p.fio.p.nome, classe: 'curto' }, () => F.verFio('am:' + p.fio.id)));
    if (a?.fase === 3 && S.ped) { c.append(el('h3', '', 'A lista do pedido')); for (const i of this.pedido.lista()) c.append(F.linha({ t: i.t, d: i.d, v: i.ok ? '✓' : '', classe: 'curto' + (i.ok ? ' feito' : '') }, !i.ok && this.pedido.onde(i.k) ? () => F.leva(this.pedido.onde(i.k), i.t) : null)); }
    if (a?.fase >= 4 && !S.cas && !S.casa) { const k = this.passoCasa(); c.append(el('h3', '', 'E também'), F.linha({ t: k.t, d: k.d, classe: 'curto' }, k.onde ? () => F.leva(k.onde, k.t) : null)); }
    if (S.casa) { const [, nome] = T.HUMOR.find(x => S.humor >= x[0]); c.append(el('h3', '', this.juntos ? nome : 'A tua casa')); if (this.juntos) { const b = el('div', 'fam-barra'), i = el('i'); i.style.width = round(S.humor) + '%'; b.append(i); c.append(b); } c.append(F.linha({ t: LISTA[S.casa].nome, d: `Na caixa da casa: ${fmtKz(S.caixa)}`, classe: 'curto' }, () => F.leva(this.casas.F[S.casa], LISTA[S.casa].curto))); const o = this.casas.proprias.filter(id => id !== S.casa && !this.casas.c[id].fora); for (const id of o) c.append(F.linha({ t: `Mudar a família para ${LISTA[id].curto}`, classe: 'curto' }, () => { if (this.n.dentro?.id === 'casa:' + S.casa) { this.g.hud.toast('Sai primeiro de casa'); return; } this.mora(id); h.refaz(); })); this.filhos.app(c, F); }
    c.append(el('h3', '', 'Quem conheces')); A.app(c, h);
  }

  update(dt) {
    this.t -= dt; this.filhos.update(dt); this.pais.update(dt); if (this.t > 0) return; this.t = 0.7; const S = this.s, D = this.G.d; if (S.dg !== D) { S.dg = D; if (this.g.time - this.tl > 45) this.passaDia(); } if (this.a) this.mapa();
  }
  // ---------- Guardar ----------
  guarda() { const S = this.s, a = this.a, z = this.pais.guarda(); if (!a && !S.F.length && !S.casa) return z ? { z } : undefined; const H = S.hoje, o = { d: S.dias, h: round(S.humor), k: round(S.caixa) }; if (z) o.z = z; if (S.ped) o.p = 1; if (S.carta) o.c = S.carta; if (S.visto) o.v = 1; if (S.cas) o.s = 1; if (S.casa) o.m = S.casa; if (S.vem) o.e = 1; if (S.malas) o.x = 1; if (S.longe) o.l = S.longe; if (S.nao) o.n = S.nao; if (S.esp) o.b = [S.esp.k, S.esp.d]; if (S.F.length) o.f = this.filhos.guarda(); const j = Object.keys(H).filter(k => H[k] && k.length < 9); if (j.length) o.j = j.slice(0, 12); return o; }
  carrega(o) {
    this.lar?.saiu(); this.filhos?.larga(); this.zera(); this.pedido.q = null; this.pais.carrega(o?.z); this.n.marca('fam:sogros'); const S = this.s, C = this.casas; if (!o || typeof o !== 'object') return; Object.assign(S, { dias: num(o.d, 0, 1e5, 0) | 0, humor: num(o.h, 0, 100, 60), caixa: round(num(o.k, 0, 1e8, 0)), ped: o.p ? 1 : 0, visto: o.v ? 1 : 0, cas: o.s ? 1 : 0, vem: o.e ? 1 : 0, malas: o.x ? 1 : 0, longe: num(o.l, 0, 99, 0) | 0, nao: num(o.n, 0, 1e5, 0) | 0 });
    if (Array.isArray(o.c) && T.ABRE[o.c[0]] && T.PROMETE[o.c[1]]) S.carta = [o.c[0], o.c[1]]; if (C?.F[o.m]) S.casa = o.m; if (Array.isArray(o.b) && /^(bebe|papeis)$/.test(o.b[0])) S.esp = { k: o.b[0], d: num(o.b[1], 0, 1e5, S.dias) | 0 }; for (const k of Array.isArray(o.j) ? o.j.slice(0, 12) : []) if (typeof k === 'string' && /^[a-z]{2,8}$/.test(k)) S.hoje[k] = 1; S.F = this.filhos.carrega(o.f);
  }
  // Depois de tudo carregado: a casa tem de ser mesmo nossa
  acerta() { const S = this.s, C = this.casas; if (S.casa && !C?.tem(S.casa)) S.casa = this.livre1(); }
}
