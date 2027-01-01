// Escrever à mão no telemóvel, e ter resposta. Quem lê é entende.js, o que se diz está em escrita_falas.js; aqui decide-se.
// Tudo se passa dentro do jogo: o que se escreve não sai daqui nem fica guardado. De uma conversa para a outra só se lembram
// assuntos (uma palavra de TEMAS) e se a pessoa estava em baixo. Quem escreve coisas sérias tem resposta séria.
// Quem gosta de nós também puxa conversa e faz coisas por nós: isso está em puxa.js.
import * as T from './escrita_falas.js';
import * as A from '../gente/amores_gente.js';
import { entende, parecido } from './entende.js';
import { proximo } from './coisas.js';
import { tira } from '../gente/falas.js';
import { clamp, fmtKz } from '../util.js';
const { random, round, max, min } = Math, F = T.F, pick = a => a[(random() * a.length) | 0], maiu = t => t[0].toUpperCase() + t.slice(1);
const FRACO = new Set(['sim', 'nao', 'talvez', 'riso', 'ola']), CEU = { limpo: 'limpo', nublado: 'com nuvens', chuva: 'a chorar', cacimbo: 'de cacimbo' };
// O que, dito por nós, faz com que gostem um bocadinho mais
const VALE = { amo: 1.2, saudade: 1, elogio: 1, obrigado: 0.4, como: 0.5, comeste: 0.6, piada: 0.4, parabens: 0.6, anonovo: 0.8, desculpa: 0.6 };

export class Escrita {
  constructor(g) { this.g = g; this.C = new Map(); this.J = new Map(); }
  get M() { return this.g.n.m.amores; }
  get fone() { return this.g.n.m.telemovel; }
  get menor() { return !!this.fone.dito.menor; }
  // O que se sabe desta conversa. esp: o que se perguntou e ainda não teve resposta
  ctx(id) { let c = this.C.get(id); if (!c) this.C.set(id, c = { n: 0, of: 0, pi: 0, esp: null, ult: '', rep: 0, pu: [], vazias: 0, cala: 0, mau: 0, vou: 0, t: 0 }); return c; }
  // Quem está do outro lado: { id, a (ficha de amores.js), P (de quem já está na agenda), p, tom }
  quem(id) {
    if (id === this.cara?.id) return this.cara;
    if (id.startsWith('am:')) { const a = this.M?.L.get(id.slice(3)); if (!a) return null; const p = a.p, tom = a.z > this.M.abs ? 'z' : p.idade === 'kota' ? 'k' : this.menor ? 'g' : a.fase >= 3 ? 'a' : !a.so && (a.fase === 2 || a.af >= 34) && !(this.M.namoro && this.M.namoro !== a) ? 's' : 'g'; return { id, a, p, tom, faz: /^faz /.test(a.g?.faz || '') ? '' : a.g?.faz, anos: a.g?.anos }; }
    const k = this.fone.gente.get(id), P = T.PESSOAS[id.startsWith('casa-') ? 'agente' : id]; if (!k || !P) return null; const nome = k.nome, f = P.f || (/^(Dona|Tia|Mana|Yara)/.test(nome) ? 'f' : 'm'); return { id, a: null, P, p: { nome, f, idade: P.tom === 'k' ? 'kota' : 'adulto', zona: '' }, tom: P.tom, faz: P.faz };
  }
  // ---------- Escolher e acertar o texto ----------
  // De { a, af, am, s, g, k, z } tira-se a lista de quem fala; as que juntam duas ficam feitas
  lista(o, q) {
    if (Array.isArray(o)) return q.cara ? this.falado(o) : o; const f = q.p.f === 'f' ? 'f' : 'm', t = q.tom, R = q.cara ? 'r' : ''; let L = this.J.get(o)?.[t + f + R]; if (L) return L;
    L = t === 'a' ? [...(o.a || o.g || []), ...(o['a' + f] || [])] : t === 's' ? o.s || o.g || o.a : t === 'k' ? o.k || o.g : t === 'z' ? o.z || o.g : o.g; if (!L?.length) L = o.g || o.a || Object.values(o)[0]; if (R) L = this.falado(L); let j = this.J.get(o); if (!j) this.J.set(o, j = {}); return j[t + f + R] = L;
  }
  // Na rua ninguém diz «quando puderes, escreve»: tira-se o que só se diz por mensagem
  falado(L) { const k = this.J.get(L); if (k) return k; const M = L.filter(t => typeof t !== 'string' || !/escrev|mensag|telefone|\bli\b|\bdedo\b/i.test(t)), r = M.length ? M : L; this.J.set(L, r); return r; }
  // De uma lista (ou de um tom) para mensagens prontas. x: { chave: valor } para {chave}
  diz(o, q, x) { const t = tira(this.lista(o, q)); return this.acerta(t, q, x); }
  acerta(t, q, x = {}) { const s = String(t).replace(/\{(\w+)\}/g, (m, k) => x[k] !== undefined ? x[k] : m); return this.M.G.conv.af(s, { pes: q.p }).split('¶').map(p => maiu(p.trim())); }
  horas() { const [h, m] = this.g.sky.clock.split(':'); return `${+h}h${m}`; }

  // Cara a cara com alguém na rua: o mesmo motor, sem mensagens, encomendas nem encontros. Devolve o mesmo que responde(), e adeus
  naRua(e, p, txt) {
    const M = this.M, a = p.amor && M?.L.get(p.amor), x = a && this.quem('am:' + a.id), W = this.W ||= new WeakMap(); if (!W.has(p)) W.set(p, 'rua:' + (this.nr = (this.nr || 0) + 1)); const id = W.get(p); if (this.C.size > 40) for (const k of this.C.keys()) if (k.startsWith('rua:') && k !== id) this.C.delete(k);
    this.cara = { id, a: null, P: null, p, cara: 1, tom: x ? x.tom : p.rel <= -0.6 ? 'z' : p.idade === 'kota' ? 'k' : 'g', faz: '' }; const E = entende(txt), r = this.responde(id, txt), c = this.ctx(id); this.cara = null; return { ...r, adeus: E.I.includes('adeus') || c.cala > this.g.time, mal: E.I.some(k => k === 'ofensa' || k === 'picante'), bom: E.I.some(k => VALE[k]), nome: E.I.includes('nome') };
  }

  // ---------- Responder ----------
  // Devolve { L: mensagens, faz: o que acontece a seguir, ops: respostas prontas }; L vazia: leu e não respondeu
  responde(id, txt) {
    const g = this.g, q = this.quem(id); if (!q) return { L: [] }; const c = this.ctx(id), E = entende(txt), tem = k => E.I.includes(k); c.n++; c.t = g.time; if (c.esp && g.time - c.esp.t > 420) c.esp = null; const R = this.serio(E, q, c); if (R) { c.ult = E.n; return R; }
    if (c.cala > g.time) { if (!tem('desculpa')) return { L: [] }; c.cala = 0; c.of = max(0, c.of - 2); } if (E.n && E.n === c.ult && !/^(ola|oi|kkk|\[)/.test(E.n)) { c.rep++; if (c.rep % 2) return { L: this.diz(q.cara ? T.CARA.repetes : F.repetes, q) }; } else c.rep = 0; c.ult = E.n;
    let r = c.esp && this.esperada(E, q, c); if (!r) { c.esp = null; r = this.normal(E, q, c); } this.gosta(E, q); return this.puxa(r, E, q, c);
  }
  // Primeiro o que não é brincadeira
  serio(E, q, c) {
    const g = this.g, tem = k => E.I.includes(k), so = L => ({ L: L.map(t => this.acerta(t, q)).flat(), fim: 1 }); if (tem('socorro')) { c.mau = g.time; c.esp = null; return so(F.socorro); } if (tem('perigo')) { c.esp = null; return so(F.perigo); }
    if (tem('menor')) { this.fone.dito.menor = 1; c.esp = null; q.tom = q.tom === 'a' || q.tom === 's' ? 'g' : q.tom; return { L: this.diz(F.menor, q), fim: 1 }; } if (tem('privado')) return { L: this.diz(F.privado, q), fim: 1 };
    if (tem('picante')) { c.esp = null; if (++c.pi >= 3) { c.pi = 0; c.cala = g.time + 150; this.sobe(q, -4); return { L: this.diz(F.picante.fim, q), fim: 1 }; } return { L: this.diz(F.picante.um, q), fim: 1 }; }
    if (tem('ofensa')) { c.esp = null; this.sobe(q, -5); if (++c.of >= 3) { c.of = 0; c.cala = g.time + 200; if (q.a) q.a.z = max(q.a.z, this.M.abs + 6); return { L: this.diz(F.ofensa.fim, q), fim: 1 }; } return { L: this.diz(F.ofensa, q), fim: 1 }; } if (tem('maquina')) return { L: this.diz(F.maquina, q), fim: 1 }; return null;
  }
  sobe(q, v) { if (q.a) this.M.sobe(q.a, v); }
  // Conversa boa conta pouco de cada vez, e tem um tecto por dia
  gosta(E, q) { const a = q.a; if (!a || q.tom === 'z') return; let v = 0.2; for (const k of E.I) v = max(v, VALE[k] || 0); const h = a.hoje.esc || 0; v = min(v, 5 - h); if (v > 0) { a.hoje.esc = h + v; this.sobe(q, v); if (a.fase === 5) this.g.n.m.familia?.humor(v * 0.6); } }

  // ---------- A resposta a uma pergunta que se fez ----------
  // Só vale como resposta o que parece uma: quem muda de assunto, ou diz outra coisa com peso, é ouvido pelo que disse
  esperada(E, q, c) {
    const S = c.esp, tem = k => E.I.includes(k), proprio = E.I.find(k => !FRACO.has(k)), outra = !!E.hora || E.conta !== null || !!E.sem, forte = E.I.find(k => !FRACO.has(k) && !['feliz', 'triste', 'cansado', 'como', 'elogio', 'obrigado', 'amo', 'saudade', 'comeste'].includes(k)), R = T.RESP, r = (o, esp, x) => { c.esp = esp ? { k: esp, t: this.g.time } : null; return { L: this.diz(o, q, x), e: 1 }; }; if (/^(adeus|ocupado|acabar|conta|piada|horas|vem|sair|buscar|ligar)$/.test(forte) && S.k !== 'mujimbo' && S.k !== 'plano') return null; if (outra && E.tom === null && S.k !== 'adiv') return null;
    switch (S.k) {
      case 'como': case 'melhor': if (proprio && !['como', 'feliz', 'triste', 'cansado', 'doente', 'obrigado', 'conta'].includes(proprio)) return null; if (E.tom === 1 && /\be (?:tu|contigo|ai)\b/.test(E.n)) { c.esp = null; return { L: this.semVolta(this.diz(q.P?.como || F.como, q)), e: 1 }; } return E.tom === 1 ? r(F.boaconversa.bom) : E.tom === -1 ? (c.mau = this.g.time, r(F.boaconversa.mau, 'triste')) : E.tom === 0 ? r(F.boaconversa.meio, 'segue') : null;
      case 'dia': if (proprio && !['como', 'feliz', 'triste', 'cansado', 'trabalho', 'obrigado'].includes(proprio)) return null; return E.tom === 1 ? r(R.diaBom, 'segue') : E.tom === -1 ? (c.mau = this.g.time, r(R.diaMau, 'triste')) : forte || E.q ? null : r(R.dia);
      case 'comeu': return tem('trazcomida') || tem('nao') || /\bainda nao\b|\bnada\b/.test(E.n) ? r(R.comeuNao, q.tom === 'a' ? 'levar' : '') : E.comida || tem('sim') || /\bcomi\b|\balmocei\b|\bjantei\b/.test(E.n) ? (E.comida && random() < 0.6 ? r(F.comida, '', { x: E.comida }) : r(R.comeuSim)) : null;
      case 'levar': return tem('nao') ? r(T.TROCO.sossego) : tem('sim') || tem('trazcomida') || tem('vem') ? this.comida(q, c) : null;
      case 'triste': return proprio && !['triste', 'cansado', 'doente', 'crime', 'trabalho'].includes(proprio) || E.q ? null : r(F.consola);
      case 'mujimbo': { if (tem('nao')) return r(R.mujimboNao); const m = T.MUJIMBOS[S.i]; c.esp = { k: 'verdade', t: this.g.time }; return { L: this.acerta(m[1], q), e: 1 }; }
      case 'verdade': return E.q || tem('riso') || /serio|verdade|mentira|xe|ja viste/.test(E.n) ? r(R.mujimbo) : null;
      case 'adivinha': return tem('nao') ? r(R.mujimboNao) : tem('sim') || !E.sabe || tem('adivinha') ? this.adivinha(q, c) : null;
      case 'adiv': { const A = T.ADIVINHAS[S.i], x = { r: A[2] }; if (A[1].test(E.n)) return r(T.ADIV.certo, 'adivinha'); if (/nao sei|desisto|diz|qual e|sei la/.test(E.n) || ++S.n > 2) return r(T.ADIV.errado, '', x); return { L: this.diz(T.ADIV.tenta, q), e: 1 }; }
      case 'plano': return tem('nao') || tem('ocupado') ? r(R.planoNao) : tem('vem') || tem('sair') || !proprio && !E.q && E.W.length < 7 && (tem('sim') || tem('talvez') || E.T.length) ? this.sair(q, c) : null;
      case 'ajuda': return tem('nao') ? r(R.ajudaNao) : null; case 'acabar': if (tem('sim')) { c.esp = null; const a = q.a; return { L: [], cala: 1, faz: () => { if (this.M.L.has(a.id) && a.fase >= 3) this.M.acaba(a); } }; } return r(R.acabarNao);
      case 'busca': return tem('nao') ? r(T.FAZ.busca.nao) : tem('sim') || tem('buscar') ? this.busca(q, c) : null; case 'segue': return proprio || E.q || E.T.length || E.comida ? null : r(F.segue);
      default: { const P = T.PUXA.find(p => p.k === S.k); const so = { livre: ['sair'], sonho: ['casar', 'filhos', 'trabalho', 'feliz'], comnos: ['amo', 'elogio', 'saudade'], opiniao: ['elogio'] }[S.k] || []; if (!P?.r || E.q || proprio && !so.includes(proprio)) return null; const mus = E.T.some(k => /^(?:musica|kizomba|semba|kuduro)$/.test(k)); if (S.k === 'musica' && (E.comida || E.T.length && !mus) || !['musica', 'livre', 'escolhe'].includes(S.k) && E.T.length || /\b(?:hoje|ontem|agora) (?:fui|comi|estive|vi|vou)\b|\b(?:fui|comi|almocei|jantei)\b/.test(E.n)) return null; return E.W.length > 14 ? null : (this.lembra(E, q), r(P.r)); }
    }
  }
  // «Estou bem. E tu?» dito a quem já disse como está: fica só a primeira parte
  semVolta(L) { const M = L.map(t => t.replace(/\s*(?:E|Mas)[^.!?…]*\b(?:tu|contigo|estás|vais|aí)\b[^.!?…]*\?\s*$/, '').trim()).filter(Boolean); return M.length ? M : L; }
  // O assunto de que gosta fica na ficha, só pelo nome
  lembra(E, q) { const a = q.a; if (!a || !T.LEMBRA[E.tema]) return; a.tm = [E.tema, ...(a.tm || []).filter(k => k !== E.tema)].slice(0, 6); }

  // ---------- Tudo o resto ----------
  normal(E, q, c) {
    const g = this.g, n = g.n, a = q.a, P = q.P, tem = k => E.I.includes(k), d = (o, x) => ({ L: this.diz(o, q, x) }), dp = (o, k, x) => { c.esp = { k, t: g.time }; return d(o, x); }, casal = q.tom === 'a', forte = E.I.find(k => !FRACO.has(k)); if (q.cara && T.CARA[forte]) return d(T.CARA[forte]); const pes = P?.[forte] || P?.[E.tema]; if (pes) return d(pes); const h = g.sky.hour;
    switch (forte) {
      case 'acabar': if (!a || a.fase < 3) return d(T.PEDIR.acabarNada); return dp(T.RESP.acabarCerteza, 'acabar');
      case 'desculpa': if (a && q.tom === 'z') { const r = d(F.desculpa); if (!a.hoje.desc) { a.hoje.desc = 1; a.z = this.M.abs + max(0, a.z - this.M.abs - 5) * 0.4; } return r; } return d(F.desculpa);
      case 'pedir': if (!a) return d(F.amo); if (a.fase >= 3) return d(T.PEDIR.ja); if (this.menor || a.so || q.tom === 'k') return d(T.PEDIR.amigo); if (q.tom === 'z') return d(F.amo); { const s = this.M.podePedir(a) || a.af < 50 || a.enc < 2 ? null : 1; if (this.M.podePedir(a) || s) return { L: [this.M.l(a, this.M.pede(a))] }; return d(T.PEDIR.cedo); }
      case 'casar': { const M = n.m.familia; if (a && a.fase === 3 && M?.a === a && !this.menor && q.tom === 'a') return { L: M.s.ped ? M.lista(a) : M.pedeMao(a) }; return a?.fase === 5 ? d(F.casar.casados) : d(F.casar); } case 'filhos': return d(F.filhos); case 'ciumes': return d(F.ciumes); case 'amo': return d(P?.amo || F.amo); case 'saudade': return d(F.saudade);
      case 'buscar': return casal ? this.busca(q, c) : P?.buscar ? d(P.buscar) : d(F.buscar.g); case 'trazcomida': return casal ? this.comida(q, c) : d(P?.trazcomida || F.trazcomida); case 'doente': if (casal) c.mau = g.time; return casal && a && random() < 0.7 ? this.comida(q, c, 'saude') : d(F.doente);
      case 'triste': c.mau = g.time; return dp(F.triste, 'triste'); case 'cansado': return d(F.cansado); case 'feliz': return dp(F.feliz, 'segue'); case 'dinheiro': return this.kumbu(q); case 'ajuda': return this.ajuda(q); case 'crime': return d(F.crime);
      case 'vem': return a ? (casal ? this.vem(q, c) : this.sair(q, c)) : d(F.vem); case 'sair': return a ? this.sair(q, c) : d(F.vem); case 'ligar': return casal || q.tom === 's' ? this.liga(q) : d(F.ligar); case 'foto': return d(F.foto); case 'anonovo': return d(F.anonovo); case 'parabens': return d(F.parabens);
      case 'idade': return q.anos ? d(F.idade.sim, { anos: `${q.anos} anos` }) : d(q.tom === 'k' ? F.idade.k : F.idade.nao); case 'nome': return d(F.nome); case 'chamome': return d(F.chamome); case 'onde': return this.onde(q);
      case 'fazes': { const o = a && this.M.onde(a), s = o && a.z < this.M.abs && this.M.em(o.k); if (s && random() < 0.6) return dp(F.fazes.ocupa, 'segue', { sitio: s, Sitio: maiu(s) }); return dp(h > 21.5 || h < 5 ? F.fazes.noite : F.fazes, 'segue'); }
      case 'trabalho': return d(q.faz ? F.trabalho.sim : q.tom === 'k' ? F.trabalho.k : F.trabalho.nao, { faz: q.faz }); case 'comeste': return dp(F.comeste, 'comeu'); case 'como': if (E.tom === -1) { c.mau = g.time; return dp(F.triste, 'triste'); } if (E.tom === 1 && /\be (?:tu|contigo|ai)\b/.test(E.n) && c.n > 1) return { L: this.semVolta(this.diz(P?.como || F.como, q)) }; return dp(P?.como || F.como, 'como'); case 'elogio': return d(F.elogio);
      case 'piada': return { L: this.acerta(tira(T.PIADAS), q) }; case 'adivinha': return this.adivinha(q, c); case 'conta': return this.novas(q, c); case 'horas': return d(F.horas, { horas: this.horas() }); case 'ocupado': c.cala0 = g.time + 1100; c.vou = g.time; return { ...d(F.ocupado), fim: 1 };
      case 'adeus': c.adeus = g.time; return { ...d(E.hora === 'boa noite' || h > 21.5 && random() < 0.5 ? F.adeus.noite : F.adeus), fim: 1 }; case 'obrigado': return { ...d(F.obrigado), fim: 1 };
    }
    if (E.conta !== null) return d(F.conta1, { r: String(E.conta).replace('.', ',') }); if (E.sem && !E.I.length) return d(q.cara ? T.CARA.naoPercebi : F.naoPercebi);
    if (/^(?:agora |ja |eu )*vou (?:ja |agora )?(?:trabalhar|bumbar|para (?:o|a) (?:trabalho|bumba|servico|servir))\b/.test(E.n)) { c.vou = g.time; return d(F.vouTrab); } if (E.comida && !E.q && !tem('nao')) { return { ...d(F.comida, { x: E.comida }), e: 1 }; } if (E.tema && T.TEMAS[E.tema]) { if (/\b(gosto|adoro|amo|prefiro|curto)\b/.test(E.n) && !tem('nao')) this.lembra(E, q); c.vazias = 0; return d(T.TEMAS[E.tema], { ceu: CEU[g.sky.weather] || 'bonito' }); }
    if (E.hora) { const certo = h < 12 ? 'bom dia' : h < 18.6 ? 'boa tarde' : 'boa noite', ok = E.hora === certo || h < 5; if (E.hora === 'boa noite' && c.n > 3) return { ...d(F.adeus.noite), fim: 1 }; return d(ok ? F.hora.certa : F.hora.errada, { cumprimento: E.hora, Cumprimento: maiu(E.hora), horas: this.horas() }); }
    if (tem('ola')) return d(P?.ola || F.ola); if (tem('riso')) return d(F.riso); if (tem('talvez')) return d(F.talvez); if (E.W.length < 5 && tem('sim')) return d(F.sim); if (E.W.length < 5 && tem('nao')) return d(F.nao);
    if (E.q) return this.pergunta(E, q); return this.frase(E, q, c);
  }
  pergunta(E, q) { const n = E.n, Q = F.pergunta, k = /^(?:e |mas )?porque|\bporque\?*$/.test(n) ? F.porque : /\bquem\b/.test(n) ? Q.quem : /\bquando\b/.test(n) ? Q.quando : /\bonde\b/.test(n) ? Q.onde : /\bcomo\b/.test(n) ? Q.como : /\bquant/.test(n) ? Q.quanto : /\bqua(?:l|is)\b/.test(n) ? Q.qual : /^(?:e |mas |amor )?(?:gostas|queres|sabes|tens|podes|vais|achas|conheces|es|estas|ja|foi|e)\b/.test(n) ? (random() < 0.62 ? Q.sim : Q.nao) : Q.outra; return { L: this.diz(k, q) }; }
  // Uma frase que não se conhece: agarra-se pelo verbo, ou por uma palavra, ou deixa-se a pessoa continuar
  frase(E, q, c) {
    const n = E.n, g = this.g, d = (o, x) => ({ L: this.diz(o, q, x), e: x ? 1 : 0 }); let o = null; if (/\btenho (?:que|de)\b/.test(n)) o = F.tenhoQue; else if (/\bvou\b|\bestou a ir\b/.test(n)) { o = F.vou; c.vou = g.time; } else if (/\bfui\b|\bestive\b|\bvim d/.test(n)) o = F.fui; else if (/\bquero\b|\bqueria\b|\bgostava\b/.test(n)) o = F.quero; else if (/\btenho\b/.test(n)) o = F.tenho; else if (/\bacho\b|\bpenso que\b/.test(n)) o = F.acho; if (o) { c.vazias = 0; return d(o); }
    c.vazias++; if (E.pal && !c.eco && random() < 0.55) { c.eco = 1; return d(F.eco, { x: E.pal }); } c.eco = 0; if (q.P?.segue && random() < 0.5) return d(q.P.segue); return d(F.segue);
  }
  // Depois de responder, às vezes pergunta-se alguma coisa: é o que faz a conversa andar
  puxa(r, E, q, c) {
    const L = r.L; if (!L.length || r.fim || r.faz || r.ops || q.tom === 'z' || c.esp || /\?\s*$/.test(L[L.length - 1]) || L.length > 2) { return r; } const k = c.vazias > 1 ? 1 : q.tom === 'a' ? 0.5 : q.tom === 's' ? 0.45 : 0.3; if (random() > k) return r; const p = this.assunto(q, c); if (p) { c.vazias = 0; L.push(...p); } return r;
  }
  // Uma pergunta das nossas. Devolve as mensagens e fica à espera da resposta
  assunto(q, c, so) {
    const O = T.PUXA.filter(p => !c.pu.includes(p.k) && (!p.so || p.so === q.tom) && (!so || so.includes(p.k)) && !(q.cara && /^(?:plano|ajuda|opiniao|comnos)$/.test(p.k)) && (p.k !== 'livre' || !this.menor)); if (!O.length) { c.pu.length = 0; return null; } const p = pick(O); c.pu.push(p.k); if (c.pu.length > 9) c.pu.shift(); c.esp = { k: p.k, t: this.g.time };
    if (p.k === 'mujimbo') { c.esp.i = (random() * T.MUJIMBOS.length) | 0; return this.acerta(T.MUJIMBOS[c.esp.i][0], q); } return this.diz(p.t, q);
  }

  // ---------- Coisas que se fazem ----------
  adivinha(q, c) { const i = (random() * T.ADIVINHAS.length) | 0; c.esp = { k: 'adiv', i, n: 0, t: this.g.time }; return { L: this.acerta(T.ADIVINHAS[i][0], q), e: 1 }; }
  novas(q, c) {
    if (q.P?.conta) return { L: this.diz(q.P.conta, q) }; const r = random(), a = q.a, i = a?.g && !a.hoje.vida ? a.g.vida.findIndex((_, k) => !a.sabe.includes(k)) : -1; if (i >= 0) { /* uma coisa da sua vida, como cara a cara: fica escrita na ficha */ a.hoje.vida = 1; a.sabe.push(i); return { L: this.acerta(a.g.vida[i][0], q) }; }
    if (r < 0.3) return { L: this.diz(T.DEMIM, q) }; if (r < 0.6) return { L: this.assunto(q, c, ['mujimbo']) || this.diz(T.DEMIM, q) }; return { L: this.diz(F.conta, q, { nova: this.M.G.conv.novidade({ pes: q.p }, q.p) }) }; }
  ajuda(q) { const o = proximo(this.g)[0], s = o?.onde?.(this.g, this.g.n); if (!s) return { L: this.acerta(F.ajuda[0], q) }; this.g.userGoal(s.x, s.z); return { L: this.acerta(pick(F.ajuda.slice(1)), q, { passo: `${o.t}` }) }; }
  onde(q) { const a = q.a, M = this.M; if (!a) return { L: this.diz(F.fazes, q) }; const o = M.onde(a), s = o && a.z < M.abs && M.sitio(a, o); if (!s) return { L: [M.l(a, A.ONDE.casa)] }; this.g.userGoal(s.x, s.z); const e = M.em(o.k); return { L: [M.l(a, A.ONDE.rua).replace('{sitio}', e).replace('{Sitio}', maiu(e))] }; }
  sair(q) { const M = this.M, a = q.a; if (!a) return { L: this.diz(F.vem, q) }; const r = M.recusa(a), o = M.ocupado(); if (r || o) return { L: [r ? M.l(a, r) : o] }; return { L: q.tom === 'a' || q.tom === 's' ? this.diz(T.RESP.planoSim, q) : ['Boa ideia!'], fim: 1, faz: () => M.propoe(a) }; }
  vem(q) { const M = this.M, a = q.a, C = A.CONVITE, r = M.recusa(a), o = M.ocupado(); if (r && r !== C.hoje || o) return { L: [r && r !== C.hoje ? M.l(a, r) : o] }; if (this.g.n.dentro) return { L: ['Desce à rua, que eu passo por aí.'] }; if (this.g.player.car) return { L: this.acerta('Encosta o carro e diz-me, que eu vou ter contigo.', q) }; return { L: [M.l(a, M.vem(a) ? A.NAMORO.vem : A.NAMORO.naoVem)], fim: 1 }; }
  comida(q, c, k = 'comida') { if (!q.a) return { L: this.diz(k === 'comida' ? T.CARA.trazcomida : F.doente, q) }; const a = q.a, p = this.fone.puxa; if (!p?.traz(a, k)) return { L: this.diz(F.trazcomida.naoVem, q) }; c.esp = null; return { L: this.diz(k === 'comida' ? F.trazcomida : F.doente, q), fim: 1 }; }
  busca(q, c) { c.esp = null; if (!q.a) return { L: this.diz(T.CARA.buscar, q) }; const r = this.M.busca(q.a); return { L: r.ok ? this.diz(F.buscar.sim, q) : r.t ? [r.t] : this.diz(F.buscar[r.k || 'nao'], q), fim: 1 }; }
  kumbu(q) { const a = q.a; if (q.tom !== 'a' || !a) return { L: this.diz(q.tom === 'k' ? F.dinheiro.k : F.dinheiro.nao, q) }; if (a.hoje.kz || this.g.player.money > 60000) return { L: this.diz(F.dinheiro.ja, q) }; a.hoje.kz = 1; const v = (4 + (random() * 7 | 0)) * 100; return { L: this.diz(F.dinheiro.sim, q, { kz: fmtKz(v) }), fim: 1, faz: () => this.g.n.recebe(v, `Mimo de ${q.p.nome}`, true) }; }
  liga(q) { const a = q.a; if (!a) return { L: this.diz(T.CARA.ligar, q) }; if (a.hoje.lig > 1) return { L: ['Estou quase sem saldo. Escreve, que eu leio tudo.'] }; a.hoje.lig = (a.hoje.lig || 0) + 1; return { L: this.diz(F.ligar, q), fim: 1, faz: () => this.g.n.daqui(3, () => this.fone.puxa?.telefona(a)) }; }

  // Entre respostas já prontas (botões), qual é a que se escreveu à mão?
  acha(txt, L) {
    if (!L?.length) return null; const E = entende(txt); if (E.I.some(k => /^(socorro|perigo|menor|privado|picante|ofensa)$/.test(k))) return null; let b = null, m = 0.59; for (const o of L) { if (o.ok === false) continue; const v = parecido(E, o.t); if (v > m) { m = v; b = o; } } if (b) return b; if (E.W.length > 6) return null; const s = o => o.t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (L.length < 4) { if (E.I.includes('sim')) return L.find(o => /^(sim|quero|bora|claro|aceito|esta bem|vamos)\b/.test(s(o))) || null; if (E.I.includes('nao')) return L.find(o => /\bnao\b|outro dia|deixa|obrigad/.test(s(o))) || null; } return null;
  }
}
