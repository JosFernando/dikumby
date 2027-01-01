// Falar com toda a gente: uma pessoa de cada vez, com escolhas. Cada resposta depende do feitio, da disposição,
// da hora, do tempo, do bairro, do ofício e do que já se passou entre os dois.
import { POSE } from './poses.js';
import * as F from './falas.js';
import { tira, afina } from './falas.js';
import { ficha } from './cores.js';
import { explica, sitios } from './vias.js';
import { clamp, dampAngle, fmtKz } from '../util.js';
import { VENDA } from '../vida.js';
import { troca } from './troca.js';
const pick = a => a[(Math.random() * a.length) | 0], rnd = (a, b) => a + (b - a) * Math.random(), { sin, cos, atan2, hypot, abs } = Math;
export const parte = h => h > 4.5 && h < 12 ? 'manha' : h >= 12 && h < 18.4 ? 'tarde' : 'noite';
const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
// Perguntas de estudo para ajudar quem anda na faculdade: [pergunta, certa, errada, errada, remate]
const PROVA = [
  ['Que rio nasce e acaba em Angola?', 'O Kwanza', 'O Congo', 'O Zambeze', 'O Kwanza! Como o dinheiro.'], ['Em que ano Angola ficou independente?', '1975', '1961', '2002', 'Onze de Novembro de 1975!'], ['Que reinos governou a rainha Njinga?', 'Ndongo e Matamba', 'Kongo e Benim', 'Loango e Cokwe', 'Ndongo e Matamba. Que mulher!'],
  ['Que antílope só existe em Angola?', 'A palanca negra gigante', 'A gazela do deserto', 'O cudu branco', 'A palanca! Está no caderno.'], ['Que rio tem as quedas de Kalandula?', 'No Lucala', 'No Cunene', 'No Bengo', 'Lucala, Lucala, Lucala!'], ['Que planta do Namibe vive mil anos?', 'A welwitschia', 'O imbondeiro', 'A acácia', 'Welwitschia. Difícil é escrever!'],
  ['Quantos ossos tem um adulto?', '206', '306', '106', 'Duzentos e seis. Isso sai sempre!'], ['Qual é a raiz quadrada de 144?', '12', '14', '16', 'Doze. Eu dizia catorze!'],
];

export class Conversa {
  constructor(G) { this.G = G; this.g = G.g; this.com = null; this.t = 0; }
  get eleM() { const J = this.g.player, c = ficha(J.look || 'kiala', J.b?.variant || 0); return c ? c.sexo === 0 : false; }
  // Nome do jogador (sem o módulo do perfil, o esqueleto dele responde com o seu próprio nome)
  get nome() { const t = this.g.n.nome(); return typeof t === 'string' && t && t !== 'perfil' ? t : 'Kiala'; }
  // Acerta um texto por quem fala e por quem ouve
  af(t, e) { const p = e && this.G.pes.de(e); return afina(t, { eleM: this.eleM, euF: p ? p.f === 'f' : false, nome: this.nome, eu: p?.nome || '', zona: p?.zona || 'bairro', dia: DIAS[this.G.dia()] }); }
  linha(L, e) { return this.af(tira(L), e); }
  // ---------- Primeira frase ----------
  abre(e, p) {
    { const t = e.abre1?.(p) || p.fala?.(e); if (t) return t; } /* quem abre a porta de casa e quem tem conversa própria */
    const g = this.g; if (p.rel > -0.3 && p.vezes && p.fio && !p.fio.dito) { const t = this.P?.volta(p); if (t) return [this.af(t, e)]; }
    if (p.rel <= -0.6) { const k = ['bateu', 'encontrao', 'insulto', 'quase'].find(k => p.ultimo === k) || Object.keys(p.lembra).find(k => F.MAGOA[k]) || 'insulto'; return this.linha(F.MAGOA[k], e); } if (p.rel >= 0.7 && p.vezes) return this.linha(F.CONHECE[p.idade] || F.CONHECE.adulto, e); const O = F.OFICIO[p.oficio]; if (O) return this.linha(O.abre, e);
    const r = Math.random(), V = this.G.vejo().filter(k => k !== 'parado' && k !== 'corre' && k !== 'malta'), T = this.G.ceu(); if (V.length && r < 0.4) return this.linha(F.VEJO[pick(V)], e); if (T && r > 0.75) return this.linha(T, e); return this.linha(F.ABRE[p.idade] || F.ABRE.adulto, e);
  }
  // Escrever o que se diz: a caixa fica aberta enquanto a conversa andar (o motor é o do telemóvel, telefone/escrita.js)
  campo(S) { S.escrita = true; S.ops = [{ t: 'Outras coisas…', v: 'raiz' }, { t: 'Adeus', v: 'adeus' }]; }
  async dito(t, S) {
    const g = this.g, F1 = g.n.m.telemovel, { e, p } = S, P = this.G.pes; g.vida?.fala?.diz(g.player, t, 3, 2.05, 'jog'); this.G.responde(t); const E = F1.puxa || (await F1.motor(), F1.puxa); if (!E) { S.escrita = false; S.txt = this.linha(F.OCUPA, e); return; }
    const r = E.naRua(e, p, t); if (r.nome && p.nome) p.sabe = true; if (r.mal) P.muda(e, -0.3, 'insulto'); else if (r.bom && (p.escrito = (p.escrito || 0) + 1) < 6) { P.muda(e, 0.12); this.mexe(e, POSE.ri, 1.6); } else this.mexe(e, POSE.conversa, 2.2);
    S.txt = r.L.length ? r.L : this.linha(r.mal || r.adeus ? ['Chega. Não falo mais contigo.', 'Vai arrefecer a cabeça, vai.'] : ['Hum.'], e); if (r.adeus) { S.fim = true; return; } this.campo(S);
  }
  // ---------- Escolhas ----------
  raiz(e, p) {
    if (e.lar) return [...(e.serve?.(e, p) || []), { t: 'Até já', v: 'adeus' }]; /* gente de casa */
    const o = [], G = this.G, q = parte(this.g.sky.hour), C = F.CUMPRE[q], k = p.idade === 'kota' ? 0 : 1; if (e.favor) o.push({ t: this.af(e.favor.pede || 'Precisas de ajuda?', null), v: 'favor' }); { const x = G.favores.act?.opcao?.(e, p); if (x) o.push(x); }
    for (const s of G.servicos(e, p)) o.push(s); if (p.rel <= -0.6) return [...o.slice(0, 2), { t: 'Desculpa. Não foi por mal.', v: 'desculpa' }, { t: 'Que novidades há por aqui?', v: 'novas' }, { t: 'Provocar', v: 'provoca' }, { t: 'Vou andando', v: 'adeus' }];
    if (!p.saudou) o.length ? o.push({ t: 'Cumprimentar', v: 'saudar' }) : o.push({ t: this.af(C.formal[k], null), v: 'formal' }, { t: this.af(C.solto[k], null), v: 'solto' }); if (p.saudou && !p.amor && o.length < 3) o.push({ t: 'Meter conversa', v: 'papo' }); if (o.length < (p.amor ? 1 : 4)) o.push({ t: 'Que novidades há por aqui?', v: 'novas' }, { t: 'Sabes ir ter a um sítio?', v: 'vias' }); o.push({ t: 'Escrever…', v: 'escreve' }, { t: 'Mais coisas…', v: 'mais' }, { t: 'Adeus', v: 'adeus' }); return o;
  }
  mais(e, p) { const o = []; if (F.OFICIO[p.oficio]?.conta) o.push({ t: 'Como vai o trabalho?', v: 'conta' }); if (this.G.servicos(e, p).length > 1 || e.favor) o.push({ t: 'Novidades?', v: 'novas' }, { t: 'Pedir direcções', v: 'vias' }); for (const f of this.G.extras || []) { const x = f(e, p); if (x) o.push(x); } o.push({ t: 'Fazer um elogio', v: 'elogio' }, { t: 'Contar uma piada', v: 'piada' }, { t: 'Tirar uma fotografia', v: 'foto' }, { t: 'Convidar para dançar', v: 'danca' }, { t: 'Dar kumbu', v: 'kumbu' }, { t: 'Provocar', v: 'provoca' }); if (this.g.n.m.rua?.alveja(e)) o.push({ t: 'Assaltar', v: 'assalta' }); return [...o.slice(0, 10), { t: 'Voltar', v: 'raiz' }]; }

  // ---------- A conversa ----------
  async fala(e) {
    const g = this.g, n = g.n, G = this.G, J = g.player; if (this.com || n.falando || n.act || g.cut || !e || e.gone || e.st === 'rag') return false; const p = G.pes.de(e), D = g.peds; this.com = e; this.t = 0; e.falou = g.time; const volta = { st: e.st, wt: e.wt, face: e.face, fita: e.fita, sent: !!e.senta, lider: e.lider }; if (e.roda) D.sai(e);
    if (e.st !== 'idle') { e.st = 'idle'; } e.lider = null; e.t = 0; e.wt = 1e9; if (!e.senta && !e.preso) { e.face = true; e.larga?.(); } const S = { e, p, txt: this.abre(e, p), menu: 'raiz', ops: null, fim: false, rondas: 0, depois: null, gesto: 0 }; p.vezes++; p.visto = g.time; if (p.rel >= 0.7) this.mexe(e, POSE.acena, 1.6); else this.mexe(e, POSE.conversa, 2.2);
    J.speed = 0; J.vel.set(0, 0, 0); let vazias = 0; if (!this.P) import('./papo.js').then(m => { this.P = m; }, () => {}); G.olho.usa((P, A) => this.plano(P, A), this);
    try {
      for (; ;) {
        const T = [].concat(S.txt), ult = T.pop(), nome = () => p.sabe ? G.pes.chama(p, false) : G.pes.chama(p, false); if (T.length && !await n.conversa(nome(), T, null)) break; g.hud.say(nome(), ult); if (S.fim) { await this.fecha(nome(), ult); break; } const ops = S.ops || (S.menu === 'mais' ? this.mais(e, p) : this.raiz(e, p)); S.ops = null;
        const r = await this.escolhe(nome(), ops, S.escrita && 'Escreve aqui o que dizes'); if (r === null) { if (g.cut || g.dying || J.st === 'rag' || e.gone || e.st !== 'idle' || ++vazias > 1) break; S.txt = e.espera1?.(p) || this.linha(F.ESPERA, e); S.fim = vazias > 0 && p.feitio === 'apressado'; continue; } vazias = 0; if (e.gone || e.st !== 'idle') break; await this.responde(r, S); if (S.sai) break;
      }
    } catch (x) { n.erro('conversa', x); } finally {
      this.com = null; G.olho.solta(this); g.hud.say(); if (!e.gone && e.st === 'idle') { e.face = volta.face; e.fita = volta.fita; e.t = 0; e.wt = volta.st === 'idle' ? (volta.wt ?? 2) : 0.6; if (volta.wt > 1e8 && volta.fita) { e.fita = null; e.wt = 1; } if (!e.preso && !e.senta) e.larga(); if (volta.lider && !volta.lider.gone) e.lider = volta.lider; }
    }
    G.pes.muda(e, 0); const f = S.depois; if (f && !g.dying) try { await f(); } catch (x) { n.erro('conversa', x); } return true;
  }
  // Última frase: fica no ecrã sem prender ninguém
  async fecha(nome, txt) { const g = this.g; await g.n.espera(0); g.hud.diz(nome, txt); }
  async escolhe(nome, ops, campo) { const n = this.g.n, t = n.conversa(nome, [], ops, { seg: campo ? 60 : 26, campo }); n.esc.classList.toggle('duas', ops.length > 5); return t; }
  mexe(e, k, s, mao) { if (e.senta || e.preso || (e.cesto && !e.semCesto && k !== POSE.acena && k !== POSE.ri)) return; e.gesto(k, s, mao || null); }
  // Quem tem pressa corta a conversa ao fim de umas rondas
  cansa(S) { const p = S.p; S.rondas++; const lim = 3 + this.G.pes.traco(p, 4) * 6 + p.rel * 2 + (p.fixo ? 6 : 0); if (S.rondas > lim) { S.txt = [].concat(S.txt, this.linha(F.OCUPA, S.e)); S.fim = true; } }

  async responde(r, S) {
    const g = this.g, n = g.n, G = this.G, { e, p } = S, P = G.pes, d = P.disposto(p), diz = L => this.linha(L, e), q = parte(g.sky.hour); S.txt = ''; if (typeof r === 'function') { await r(S); if (!S.txt) S.txt = diz(F.ADEUS.neutro); return; }
    if (r?.dito) return this.dito(r.dito, S); S.escrita = false; if (r === 'escreve') { this.g.n.m.telemovel?.motor(); S.txt = diz(['Diz, diz.', 'Então? Conta.', 'Estou a ouvir.', 'Força.']); this.campo(S); return; }
    if (r === 'raiz' || r === 'mais') { S.menu = r; S.txt = S.fala || diz(r === 'mais' ? ['Ya? Conta.', 'Sou todo ouvidos.', 'Força.', 'Diz, diz.', 'Então?'] : ['E mais?', 'Mais alguma coisa?', 'Diz.', 'Então?']); if (S.txt.includes('todo ouvidos') && p.f === 'f') S.txt = 'Sou toda ouvidos.'; return; }
    S.menu = 'raiz';
    switch (r) {
      case 'saudar': S.ops = [{ t: this.af(F.CUMPRE[q].formal[p.idade === 'kota' ? 0 : 1]), v: 'formal' }, { t: this.af(F.CUMPRE[q].solto[1]), v: 'solto' }, { t: 'Voltar', v: 'raiz' }]; S.txt = 'Hum?'; return;
      case 'formal': case 'solto': { p.saudou = true; const O = F.OI[q][p.idade] || F.OI[q].adulto; if (r === 'solto' && p.idade === 'kota') { P.muda(e, -0.15); S.txt = diz(F.TROCA.kotaInformal); p.saudou = Math.random() < 0.5; } else if (r === 'formal' && p.idade === 'jovem' && Math.random() < 0.45) { P.muda(e, 0.2); this.mexe(e, POSE.ri, 1.8); S.txt = diz(F.TROCA.jovemFormal); } else { P.muda(e, 0.35); const fm = this.g.n.m.fama?.fala(p.idade); S.txt = fm ? diz([fm]) : diz(O); } if (p.rel >= 0.3 && !p.sabe && Math.random() < 0.75) { p.sabe = true; S.txt = [].concat(S.txt, p.idade === 'kota' ? `Sou ${P.chama(p)}. Aqui todos me conhecem.` : pick([`Chamo-me ${p.nome}. E tu?`, `Eu sou ${p.f === 'f' ? 'a' : 'o'} ${p.nome}. E tu?`])); if (p.idade !== 'kota') { S.ops = [{ t: this.af('Sou {a|o} {nome}', null), v: () => { P.muda(e, 0.15); S.txt = diz(['{nome}! Não me vou esquecer.', 'Muito gosto, {nome}.', '{nome}? Que nome bonito!', 'Então estamos apresentados, {nome}.']); if (!e.favor && !p.amor) this.puxa(S, S.txt); } }, { t: 'Depois digo', v: () => { S.txt = diz(['Hum, que mistério!', 'Está bem. Eu espero.', 'Segredo? Vou descobrir na mesma.']); } }]; return; } } else if (p.saudou && !p.amor && !e.favor && p.rel > -0.2 && Math.random() < (p.oficio ? 0.35 : 0.62) && this.puxa(S, S.txt)) return; break; }
      case 'desculpa': { const c = clamp(0.35 + P.traco(p, 4) * 0.5 + (p.pediu || 0) * 0.2 - (p.lembra.bateu ? 0.25 : 0), 0.1, 0.95); p.pediu = (p.pediu || 0) + 1; if (Math.random() < c) { p.rel = Math.max(p.rel, 0.1); P.muda(e, 0.1, 'desculpa'); S.txt = diz(F.DESCULPA.sim); } else { P.muda(e, 0.2); S.txt = diz(F.DESCULPA.nao); S.fim = true; } return; }
      case 'papo': if (!this.puxa(S)) S.txt = this.novidade(e, p); return;
      case 'novas': S.txt = this.novidade(e, p); break;
      case 'conta': S.txt = diz(F.OFICIO[p.oficio].conta); P.muda(e, 0.1); break;
      case 'vias': { const J = g.player.pos, L = sitios(g, J.x, J.z, 6), m = g.goalM; S.txt = diz(['Para onde queres ir?', 'Diz só o sítio.', 'Onde é que queres chegar?']); S.ops = L.map(s => ({ t: s.nome, v: () => this.via(S, s) })); if (m) S.ops.unshift({ t: 'O sítio da missão', v: () => this.via(S, { x: m[0], z: m[1], nome: 'Sítio da missão', k: null }) }); S.ops = [...S.ops.slice(0, 6), { t: 'Deixa estar', v: 'raiz' }]; return; }
      case 'elogio': { const L = p.idade === 'kota' ? F.ELOGIO.dizKota : F.ELOGIO.diz; S.txt = diz(['Hum? O que foi?', 'Que olhar é esse?', 'Diz lá, então.']); const A = this.tres(L); S.ops = [...A.map(t => ({ t: this.af(t), v: () => { const rep = (p.lembra.elogio || 0) > 1, bom = !rep && (d > -0.35 || Math.random() < 0.4); P.muda(e, bom ? 0.35 + P.traco(p, 3) * 0.25 : -0.05, 'elogio'); if (bom) this.mexe(e, POSE.ri, 1.8); S.txt = diz(!bom ? F.ELOGIO.frio : p.idade === 'kota' ? F.ELOGIO.kota : F.ELOGIO.sim); this.cansa(S); } })), { t: 'Nada, deixa', v: 'raiz' }]; return; }
      case 'piada': { const usadas = p.piadas ||= [], i = this.piada(usadas); const [a, b] = F.PIADAS[i]; if (!await n.conversa(this.nome, [a], null)) return void (S.sai = true); await n.conversa(P.chama(p, false), [pick(['Não sei. Conta.', 'Diz lá.', 'Hã? Então?', 'Nem imagino.'])], null); g.hud.say(this.nome, b); await n.conversa(this.nome, [b], null); const rep = usadas.includes(i); usadas.push(i); const h = P.traco(p, 2) + d * 0.3 + (Math.random() - 0.5) * 0.7, L = rep ? F.RI.repete : h > 0.55 ? F.RI.sim : h > 0.2 ? F.RI.meio : F.RI.nao; if (L === F.RI.sim) { this.mexe(e, POSE.ri, 2.8); this.riso(e); this.contagia(e); } P.muda(e, rep ? -0.1 : h > 0.55 ? 0.5 : h > 0.2 ? 0.15 : -0.05, 'piada'); S.txt = diz(L); break; }
      case 'foto': { const mau = d < -0.25 || (p.oficio && ['seguranca', 'policia', 'kinguila'].includes(p.oficio)) || (P.traco(p, 3) < 0.25 && Math.random() < 0.4 && p.rel < 0.5); if (mau) { S.txt = diz(F.FOTO.nao); break; } S.txt = diz(p.idade === 'kota' ? F.FOTO.kota : F.FOTO.sim); S.fim = true; S.depois = () => G.foto(e); return; }
      case 'danca': { const h = g.sky.hour, som = G.musicaPerto(g.player.pos), noite = h > 18 || h < 3, quer = p.oficio === 'policia' || p.oficio === 'seguranca' || e.senta || (e.cesto && !e.semCesto) ? 0 : 0.18 + d * 0.5 + (som ? 0.45 : 0) + (noite ? 0.2 : 0) + p.rel * 0.12 + (p.feitio === 'alegre' ? 0.2 : 0); if (Math.random() > quer) { S.txt = diz(F.DANCA.nao); break; } S.txt = diz(p.idade === 'kota' ? F.DANCA.kota : F.DANCA.sim); S.fim = true; S.depois = () => G.dancaCom(e); return; }
      case 'kumbu': S.txt = diz(['Hum? Para quê?', 'Que é isso?', 'Estás a falar a sério?']); S.ops = [50, 200, 1000].map(v => ({ t: `Dar ${fmtKz(v)}`, ok: n.tem(v), v: () => this.kumbu(S, v) })).concat({ t: 'Afinal não', v: 'raiz' }); return;
      case 'provoca': return this.provoca(S);
      case 'assalta': S.sai = true; S.depois = () => this.g.n.m.rua?.assalta(e); return;
      case 'favor': { const f = e.favor; S.txt = [].concat(f.diz).map(t => this.af(t, e)); S.ops = [{ t: this.af(f.sim || 'Conta comigo', null), v: () => { S.txt = this.af(f.ok || 'Estamos juntos! Vamos lá.', e); S.fim = true; S.depois = () => G.favores.faz(f, e); } }, { t: 'Agora não posso', v: () => { S.txt = this.linha(f.nao || ['Pronto, fica para outra vez.', 'Tá bem. Eu espero por alguém.', 'Sem makas. Estou por aqui.'], e); S.fim = true; } }]; return; }
      case 'adeus': S.txt = e.adeus1?.(p) || diz(p.rel <= -0.6 ? F.ADEUS.mau : p.rel >= 0.5 ? F.ADEUS.bom : F.ADEUS.neutro); if (p.rel >= 0.5) this.mexe(e, POSE.acena, 1.8); S.fim = true; return;
      default: S.txt = diz(F.ADEUS.neutro); S.fim = true; return;
    }
    if (S.txt) { if (!e.pq) this.mexe(e, POSE.conversa, 2.4); this.cansa(S); }
  }
  // A pessoa puxa um assunto: pergunta uma coisa, ouve a resposta e guarda-a para a próxima vez (gente/papo.js)
  puxa(S, antes) {
    const { e, p } = S, A = this.P?.escolhe(p, this.g.sky.hour, this.ja ||= []); if (!A) return false; this.ja.push(A.id); if (this.ja.length > 14) this.ja.shift(); p.assuntos[A.id] = -1; S.txt = [].concat(antes || [], this.af(A.a, e)); this.tom(e, A.a); this.responder(S, A, A.o, 0); return true;
  }
  responder(S, A, o, fundo) {
    const { e, p } = S; S.ops = o.map(([t, k, r, mais], i) => ({ t: this.af(t, null), v: () => { if (!fundo) { p.assuntos[A.id] = i; p.fio = { id: A.id, i }; } this.G.pes.muda(e, k, k > 0 ? 'papo' : ''); S.txt = this.af(r, e); this.tom(e, r); if (mais) this.responder(S, A, mais, 1); else { p.saudou = true; this.cansa(S); } } }));
  }
  // O corpo acompanha o que se diz: ri-se, discute ou só conversa
  tom(e, t) { if (/^Ah, ah|Ah!|Génio|^Ufa/.test(t)) { this.mexe(e, POSE.ri, 1.9); if (/^Ah, ah/.test(t)) this.riso(e); } else if (/^(Xé|Aka|Aiué|Mentira)/.test(t)) this.mexe(e, POSE.discute, 1.5); else if (!e.pq) this.mexe(e, POSE.conversa, 2.2); }
  tres(L) { const a = []; for (let k = 0; k < 12 && a.length < 3; k++) { const t = tira(L); if (!a.includes(t)) a.push(t); } return a; }
  piada(usadas) { const L = F.PIADAS.map((_, i) => i).filter(i => !usadas.includes(i) && i !== this.ultP); return this.ultP = L.length ? pick(L) : (Math.random() * F.PIADAS.length) | 0; }
  riso(e) { const a = this.g.audio; if (a.voz) return a.voz('riso', e.pos.x, e.pos.y + 1.6, e.pos.z, e.mulher ? 1.25 : 0.95); const f = e.mulher ? 330 : 190; for (let k = 0; k < 4; k++) k || a.toca?.(e.mulher ? 'w_murm_f' : 'w_murm_m', { v: 0.35 }); }
  // Quem está ao pé também se ri
  contagia(e) { for (const q of this.g.peds.emRedor(e.pos.x, e.pos.z, 4)) if (q !== e && q.st === 'idle' && !q.senta && !q.fixo && (!q.cesto || q.semCesto) && Math.random() < 0.6) q.gesto(POSE.ri, 1.6); }

  // O que há de novo: mistura o que o jogador fez, a hora, o dia, o tempo, o bairro e os mujimbos
  novidade(e, p) {
    const g = this.g, G = this.G, L = [], f = G.feitos.find(q => g.time - q.t < 420 && !(p.contou ||= []).includes(q)); if (f && F.FEITOS[f.tipo] && Math.random() < 0.7) { p.contou.push(f); return this.linha(F.FEITOS[f.tipo], e); }
    const d = p.disse ||= [], A = G.agora(); /* primeiro o que está a acontecer */ if (A.length && Math.random() < 0.5) { const a = pick(A), t = G.onde(this.linha(F.AGORA[a.k], e), a.e); if (!d.includes(t)) { d.push(t); return t; } }
    L.push(F.NOVAS.geral, F.NOVAS.geral, F.NOVAS[p.tz] || F.NOVAS.bairro); if (F.ZONAS[p.zona]) L.push(F.ZONAS[p.zona], F.ZONAS[p.zona]); L.push(F.HORA[G.horas()]); if (F.DIAS[G.dia()]) L.push(F.DIAS[G.dia()]); const T = G.ceu(); if (T) L.push(T, T);
    let t = ''; for (let k = 0; k < 8; k++) { t = this.linha(pick(L), e); if (!d.includes(t)) break; } d.push(t); if (d.length > 12) d.shift(); return t;
  }
  via(S, s) {
    const g = this.g, { e, p } = S, J = g.player.pos, R = explica(g, J.x, J.z, s); if (this.G.pes.disposto(p) < -0.45) { S.txt = this.linha(F.VIA.nao, e); this.cansa(S); return; } if (!e.senta) { e.face = false; e.fita = { x: e.pos.x + sin(R.yaw) * 9, z: e.pos.z + cos(R.yaw) * 9 }; if (!e.cesto || e.semCesto) e.gesto(POSE.aponta, 7); g.n.daqui(7, () => { if (this.com === e) { e.fita = null; e.face = true; } }); }
    g.userGoal(s.x, s.z); this.G.pes.muda(e, 0.1); S.txt = R.perto ? [this.linha(F.VIA.perto, e), ...R.falas] : [...(R.falas.length < 3 || Math.random() < 0.3 ? [this.linha(R.dist > 700 ? F.VIA.longe : F.VIA.abre, e)] : []), ...R.falas]; this.cansa(S);
  }
  kumbu(S, v) {
    const g = this.g, { e, p } = S, P = this.G.pes, precisa = ['formal'].includes(e.tipo) || p.oficio === 'kinguila' || p.oficio === 'policia' ? 0.15 : p.idade === 'kota' || p.oficio ? 0.85 : 0.6; if (p.oficio === 'policia') { S.txt = 'Guarde isso. Aqui ninguém paga para andar.'; return; } if ((p.lembra.deu || 0) > 2) { S.txt = this.linha(F.KUMBU.nao, e); return; }
    if (Math.random() > precisa && v < 1000) { S.txt = this.linha(F.KUMBU.nao, e); P.muda(e, 0.15); return; } if (!g.n.paga(v)) { S.txt = 'Deixa estar. Fica a intenção.'; return; } P.muda(e, v >= 1000 ? 1.2 : v >= 200 ? 0.7 : 0.4, 'deu'); g.stats.deu = (g.stats.deu || 0) + v; S.txt = this.linha(v >= 1000 ? F.KUMBU.muito : F.KUMBU.sim, e); if (!p.sabe) p.sabe = true; this.cansa(S);
  }
  // ---------- Provocar: pode dar riso, sermão, fuga, discussão ou luta ----------
  async provoca(S) {
    const g = this.g, n = g.n, { e, p } = S, P = this.G.pes, dito = this.linha(F.PROVOCA.diz, null); if (!await n.conversa(this.nome, [dito], null)) { S.sai = true; return; } const cor = P.traco(p, 1), hum = P.traco(p, 2), nz = (p.lembra.insulto || 0); P.muda(e, -0.7, 'insulto'); if (p.idade === 'kota') { S.txt = this.linha(F.PROVOCA.kota, e); this.mexe(e, POSE.discute, 2.4); this.G.olham(e, 'plateia'); if (nz) S.fim = true; return; }
    if (hum > 0.6 && nz < 1 && Math.random() < 0.7) { S.txt = this.linha(F.PROVOCA.ri, e); this.mexe(e, POSE.ri, 2); return; } if (cor < 0.25) { S.txt = this.linha(F.PROVOCA.medo, e); S.fim = true; S.depois = async () => { if (!e.gone && e.st !== 'rag') { const J = g.player.pos; g.peds.assusta(e, J, 1); } }; return; } if (cor < 0.55 && nz < 2 && Math.random() < 0.65) { S.txt = this.linha(F.PROVOCA.calmo, e); if (nz) S.fim = true; return; }
    this.mexe(e, POSE.discute, 9); this.G.olham(e, 'plateia'); S.txt = this.linha(F.PROVOCA.zanga, e); g.audio.voz?.('esforco', e.pos.x, e.pos.y + 1.6, e.pos.z, e.mulher ? 1.2 : 0.9);
    S.ops = [{ t: this.linha(F.ACALMA.diz, null), v: () => { if (Math.random() < 0.45 + P.traco(p, 4) * 0.5) { P.muda(e, 0.4, 'desculpa'); S.txt = this.linha(F.ACALMA.sim, e); } else S.txt = this.linha(F.ACALMA.nao, e); S.fim = true; } }, { t: 'E o que é que vais fazer?', v: () => { S.txt = this.linha(F.PROVOCA.zanga2, e); S.fim = true; S.depois = () => this.G.briga(e); } }, { t: 'Virar costas e ir embora', v: () => { S.txt = this.linha(F.PROVOCA.gozo, e); S.fim = true; } }];
  }

  // ---------- Estudante, câmbio, compra ----------
  prova(S) { const { e, p } = S, q = pick(PROVA.filter(x => x !== this.ultQ)) || PROVA[0]; this.ultQ = q; const o = [q[1], q[2], q[3]].sort(() => Math.random() - 0.5); S.txt = q[0]; S.ops = o.map(t => ({ t, v: () => { if (t === q[1]) { this.G.pes.muda(e, 0.7, 'ajudou'); this.mexe(e, POSE.festeja, 1.4); S.txt = q[4]; this.g.stats.aulas = (this.g.stats.aulas || 0) + 1; } else S.txt = pick([`Hum… no livro diz ${q[1]}.`, `Tens a certeza? Acho que é ${q[1]}.`]); this.cansa(S); } })); }
  compra(S, k, preco) {
    const g = this.g, { e, p } = S, [nome, , en] = VENDA[k]; if (!g.n.paga(preco)) { S.txt = pick(['Sem kumbu não há fruta. Eu espero.', 'Volta quando tiveres. Não fujo.']); return; } this.G.pes.muda(e, 0.3, 'comprou'); g.stats.compras = (g.stats.compras || 0) + 1; const M = g.n.m.lojas; if (k === 'roupa') troca(g, e, [['pano', -1]], () => { g.player.vestir(((g.player.b.variant || 0) + 1) % 6); g.hud.toast('Camisola nova. Que banga!', 'bom'); g.save(); }); else if (M?.mochila) { M.mochila[k] = (M.mochila[k] || 0) + 1; troca(g, e, [[k, -1]], de => { if (!M.consome(k, de)) g.hud.toast(`${nome}: come-se pelo caminho`, 'bom'); }); } else { g.vida.come(en); g.hud.toast(`${nome}: corres sem te cansar`, 'bom'); } g.n.avisa('comprou', k, e); S.txt = this.linha(F.OFICIO.venda.obrigado, e); p.saudou = true; p.regateio = 0; p.preco = 0;
  }
  // Regatear: oferece-se menos, ela desce ou fecha-se. À terceira acaba a conversa do preço
  regateia(S, k) {
    const { e, p } = S, cheio = VENDA[k][1], atual = p.preco || cheio, min = Math.round(cheio * (0.62 - p.rel * 0.05) / 10) * 10; p.regateio = p.regateio || 0; S.txt = this.af(p.regateio ? 'Outra vez? Quanto dás, afinal?' : pick(['Já fiz bom preço! Quanto dás?', 'Hum. Diz lá um número.', 'Quanto é que tens aí?']), e); const O = [0.85, 0.7, 0.5].map(q => Math.round(atual * q / 10) * 10);
    S.ops = O.map((v, i) => ({ t: `Dou ${fmtKz(v)}`, v: () => { p.regateio++; const quer = v >= min ? 0.85 - i * 0.2 + p.rel * 0.1 + (p.f === 'f' ? 0.05 : 0) : 0.06; if (p.regateio > 3) { S.txt = this.linha(F.OFICIO.venda.fecha, e); p.preco = cheio; this.G.pes.muda(e, -0.25); return; } if (Math.random() < quer) { p.preco = v; S.txt = this.af(pick([`Tá bem, ${fmtKz(v)}. Não digas a ninguém!`, `Leva por ${fmtKz(v)}, vá.`, `Arreou! ${fmtKz(v)} e está fechado.`]), e); } else { const meio = Math.round((atual + v) / 20) * 10; if (meio < atual && Math.random() < 0.6) { p.preco = Math.max(min, meio); S.txt = `Nem tu, nem eu: ${fmtKz(p.preco)}.`; } else S.txt = this.linha(F.OFICIO.venda.fecha, e); } } })).concat({ t: 'Deixa estar', v: 'raiz' });
  }
  // Câmbio de rua: o preço muda todos os dias; quem não conta as notas pode levar uma a menos
  cambio(S) {
    const g = this.g, n = g.n, { e, p } = S, T = g.stats, tx = this.G.cambio(), c = Math.round(tx * 10 * 1.03 / 50) * 50, v = Math.round(tx * 10 * 0.97 / 50) * 50, tem = T.notas || 0; S.txt = `Dez notas custam ${fmtKz(c)}. Se vendes, dou ${fmtKz(v)}.`;
    S.ops = [{ t: `Comprar dez notas · ${fmtKz(c)}`, ok: n.tem(c), v: () => { if (!n.paga(c)) return; const falta = Math.random() < 0.3; troca(g, e, [['notas', -1]]); S.txt = this.linha(F.OFICIO.kinguila.conto, e); S.ops = [{ t: 'Contar as notas à frente dela', v: () => { T.notas = tem + 10; S.txt = falta ? 'Ai, faltava uma! Desculpa, {mana|mano}. Toma.' : 'Dez certinhas. Assim é que é.'; S.txt = this.af(S.txt, e); this.G.pes.muda(e, 0.2); } }, { t: 'Guardar logo', v: () => { T.notas = tem + (falta ? 9 : 10); S.txt = falta ? 'Vai com cuidado, {mana|mano}.' : 'Confias em mim. Gosto disso.'; if (falta) n.daqui(6, () => g.hud.toast('Contaste mais tarde: falta uma nota', 'alerta')); } }]; } }, { t: `Vender dez notas · recebes ${fmtKz(v)}`, ok: tem >= 10, v: () => { T.notas = tem - 10; n.recebe(v, 'Câmbio'); this.G.pes.muda(e, 0.2); S.txt = pick(['Fechado. Conta aí, conta aí.', 'Negócio feito. Amanhã o preço mexe.']); } }, { t: tem ? `Tens ${tem} notas guardadas. Agora não` : 'Agora não', v: 'raiz' }];
  }

  // ---------- Câmara e corpo do jogador durante a conversa ----------
  // Por cima do ombro, com a cara da outra pessoa no meio
  plano(P, A) { const e = this.com || this.ult, J = this.g.player; if (!e) return 42; this.ult = e; const x = e.pos.x - J.pos.x, z = e.pos.z - J.pos.z, d = hypot(x, z) || 1, s = x / d, c = z / d, h = e.senta || e.pk === POSE.chao ? 0.92 : 1.37 * (e.escala || 1); P.set(J.pos.x - c * 0.84 - s * 0.78, J.pos.y + 1.6, J.pos.z + s * 0.84 - c * 0.78); A.set(e.pos.x - c * 0.06, e.pos.y + h, e.pos.z + s * 0.06); return 38; }
  update(dt) {
    const e = this.com, g = this.g, J = g.player; if (!e) return; if (e.gone || J.car || e.st !== 'idle') { const c = g.n.falando; c?.ok?.(false); c?.desiste?.(); return; } const x = e.pos.x - J.pos.x, z = e.pos.z - J.pos.z, d = hypot(x, z), a = atan2(x, z); J.yaw = dampAngle(J.yaw, a, 7, dt); J.cam.yaw = dampAngle(J.cam.yaw, a, 4, dt); if (d < 0.86 && !e.senta && !e.preso) { const k = (0.86 - d) * Math.min(1, dt * 4) / (d || 1); J.pos.x -= x * k; J.pos.z -= z * k; }
  }
}
