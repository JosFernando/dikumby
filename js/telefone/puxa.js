// Quem gosta de nós não fica à espera: escreve primeiro, conta, pergunta, liga, e faz coisas por nós. Vem trazer comida, manda um
// mimo, trata do carro, vai buscar. Nunca a meio de uma missão, com a polícia atrás ou com outra pessoa ao lado, e sem insistir:
// uma mensagem sem resposta, um «Estás aí?», e depois espera. As respostas estão em escrita.js, o que se diz em escrita_falas.js.
import * as T from './escrita_falas.js';
import { Escrita } from './escrita.js';
import { troca } from '../gente/troca.js';
import { COISA } from '../lojas/lista.js';
import { tira } from '../gente/falas.js';
import { fmtKz } from '../util.js';
const { random, max, hypot, floor } = Math, pick = a => a[(random() * a.length) | 0], rnd = (a, b) => a + random() * (b - a);
// O que trazem na mão, por motivo
const TRAZ = { comida: ['bolo', 'pao', 'banana', 'fruta', 'gasosa', 'kissangua', 'mucua', 'ginguba', 'peixe'], prenda: ['flores', 'gelado', 'bolo', 'mucua'], saude: ['agua', 'mucua', 'pensos'] };
const HORAS = [['manha', 6.4, 10.4], ['almoco', 12, 14.2], ['tarde', 15, 18], ['noite', 20.4, 24]];

export class Puxa extends Escrita {
  constructor(g) {
    super(g); const n = g.n; this.prox = rnd(150, 220); this.ta = -400; this.te = -999; this.ev = null; this.sem = null; this.lev = null; const E = (k, f = () => true) => n.ouve(k, (...a) => { if (f(...a)) this.houve(k); });
    for (const k of ['morto', 'detido', 'casa', 'surf']) E(k); E('biscate', (id, ok) => ok !== false && random() < 0.5); n.ouve('ganhouCarro', () => this.houve('carro')); n.ouve('nivel', () => this.houve('nivel')); n.ouve('corridaDeRua', () => this.houve('corrida')); n.ouve('futebol', () => this.houve('futebol')); n.ouve('crime', (t, o) => { if (o?.serio && o.autor === g.player && random() < 0.3) this.houve('crime'); }); n.ouve('comeca', () => { this.C.clear(); this.lev = this.ev = this.sem = null; this.prox = rnd(150, 220); });
  }
  // Aconteceu-nos qualquer coisa: dali a um bocado alguém fala nisso
  houve(k) { const g = this.g, forte = k === 'morto' || k === 'detido'; if (this.ev && !forte || g.time - this.te < (forte ? 150 : 420)) return; this.ev = { k, t: rnd(18, 40) + (forte ? 6 : 14) }; }

  // ---------- Quem escreve ----------
  // Quem namora connosco; se não houver ninguém, de longe a longe um amigo
  alvo() { const M = this.M; if (!M) return null; const b = M.namoro; if (b) return b.num && b.z < M.abs ? b : null; const L = [...M.L.values()].filter(a => a.num && a.z < M.abs && a.af >= 20); return L.length ? pick(L) : null; }
  livre() { const g = this.g, n = g.n; return g.state === 'play' && !g.missions.run && !n.act && !g.police.level && !g.cut && !g.dying && !n.falando && !this.M.d && !this.lev && !this.fone.toca && !g.n.m.taxi?.c && !(g.n.m.boleias?.c); }
  update(dt) {
    if (this.lev) this.entrega(dt); this.prox -= dt; const ev = this.ev; if (ev) ev.t -= dt; const ja = ev && ev.t <= 0; if (this.prox > 0 && !ja) return; const g = this.g, a = this.alvo(); if (!a) { this.prox = 45; if (ja) this.ev = null; return; } if (!this.livre()) { this.prox = max(this.prox, 9); if (ja && ev.t < -240) this.ev = null; return; }
    const id = 'am:' + a.id, c = this.ctx(id), f = this.fone.fios.get(id), u = f?.L[f.L.length - 1], amor = a.fase >= 3 && !this.menor; if (g.time - c.t < 45 || f?.ler) { this.prox = 20; return; } if (c.cala0 > g.time || c.cala > g.time) { this.prox = 60; return; }
    // O que mandámos ainda está por responder? Pergunta-se uma vez, e depois dá-se tempo
    const s = this.sem; if (s && s.id === id && u?.m === 0 && !(ja && /morto|detido/.test(ev.k))) { const d = g.time - s.t; if (s.k === 1 && d > 330 && amor) { s.k = 2; s.t = g.time; this.manda(a, T.MANDA.espera); this.prox = 900; return; } if (d < (amor ? 1150 : 2100)) { this.prox = 40; if (ja) this.ev = null; return; } }
    const L = this.escreve(a, c, ja ? ev.k : ''); if (ja) { this.ev = null; this.te = g.time; } this.prox = amor ? rnd(300, 480) : rnd(640, 980); if (L) { this.sem = { id, k: 1, t: g.time }; } else this.prox = 70;
  }
  manda(a, o, x, mais) { const q = this.quem('am:' + a.id); if (!q) return false; this.fone.mensagem({ de: a.p.nome, id: q.id, cor: a.cor, letra: a.p.nome[0], txt: this.diz(o, q, x), ...mais }); return true; }

  // ---------- O que se escreve ----------
  escreve(a, c, k) {
    const g = this.g, q = this.quem('am:' + a.id), t0 = g.time, h = g.sky.hour, H = a.hoje, amor = q.tom === 'a', M = this.M; if (!q || q.tom === 'z') return false; const esp = k => { c.esp = { k, t: t0 }; };
    if (k && T.EVENTO[k]) { this.manda(a, T.EVENTO[k]); if (k === 'morto') { esp('melhor'); if (amor) g.n.daqui(9, () => { if (this.livre()) this.oferece(a, 'saude'); }); } else if (k === 'detido') esp('dia'); else esp('segue'); return true; }
    if (c.mau && t0 - c.mau > 460) { c.mau = 0; esp('melhor'); return this.manda(a, T.DEPOIS.mau); } if (c.vou && t0 - c.vou > 420) { c.vou = 0; esp('dia'); return this.manda(a, T.DEPOIS.vou); }
    if (amor) {
      const p = HORAS.find(([, x, y]) => h >= x && h < y); if (p && !H['h' + p[0]] && !(p[0] === 'manha' && M.carta) && random() < 0.6) { H['h' + p[0]] = 1; esp(p[0] === 'almoco' ? 'comeu' : p[0] === 'manha' ? 'como' : 'segue'); return this.manda(a, T.MANDA[p[0]]); } if (g.sky.rain > 0.35 && !H.chuva) { H.chuva = 1; esp('segue'); return this.manda(a, T.MANDA.chuva); }
      // Eles aparecem mais; elas puxam mais conversa. Umas e outros fazem as duas coisas
      if (t0 - this.ta > 640 && random() < (a.p.f === 'f' ? 0.28 : 0.52) && this.age(a)) { this.ta = t0; return true; }
    }
    if (a.tm?.length && !H.lem && random() < 0.4) { H.lem = 1; const L = T.LEMBRA[pick(a.tm)]; if (L) { esp('segue'); return this.manda(a, L); } } const r = random();
    if (r < 0.3 && a.g) return this.questao(a, q); if (r < 0.74) { const L = this.assunto(q, c); if (L) { this.fone.mensagem({ de: a.p.nome, id: q.id, cor: a.cor, letra: a.p.nome[0], txt: L }); return true; } }
    esp('segue'); return this.manda(a, amor ? (a.fase === 5 && random() < 0.6 ? T.MANDA.casados : T.MANDA.saudade) : T.MANDA.amigo);
  }
  // As perguntas de cada pessoa, as mesmas de cara a cara: toca-se numa resposta ou escreve-se outra
  questao(a, q) {
    const M = this.M, [t, R] = M.questao(a), af = x => M.G.conv.af(x, { pes: a.p }); this.fone.mensagem({ de: a.p.nome, id: q.id, cor: a.cor, letra: a.p.nome[0], txt: af(t), opcoes: R.map((r, i) => [random(), { t: M.G.conv.af(r[0], null), v: i }]).sort((x, y) => x[0] - y[0]).map(x => x[1]), faz: i => { const r = R[i]; M.sobe(a, r[1] * 4); return af(r[2]); } }); return true;
  }

  // ---------- O que se faz ----------
  aPe() { const g = this.g, p = g.player; return !p.car && !p.swim && p.st === 'foot' && !g.n.dentro && !p.emb && !p.guia; }
  age(a) {
    const g = this.g, n = g.n, H = a.hoje, O = []; if (this.aPe()) { if ((H.traz || 0) < 2) O.push('comida', a.p.f === 'f' ? 'comida' : 'prenda'); if (!H.car && g.stats.tut?.taxi !== undefined || !H.car && random() < 0.5) O.push('busca'); } if (!H.kz && g.player.money < 40000) O.push('kumbu'); if (this.carro()) O.push('carro', 'carro'); if (!H.lig) O.push('liga');
    for (let k = pick(O); O.length; O.splice(O.indexOf(k), 1), k = pick(O)) { if (k === 'comida' || k === 'prenda') { this.manda(a, T.FAZ[k].diz); n.daqui(7, () => { if (this.M.L.has(a.id) && this.livre()) this.traz(a, k); }); return true; }
      if (k === 'kumbu') { H.kz = 1; const v = (5 + floor(random() * 8)) * 100; this.manda(a, T.FAZ.kumbu.diz, { kz: fmtKz(v) }); n.recebe(v, `Mimo de ${a.p.nome}`, true); return true; } if (k === 'carro') { const e = this.carro(); if (e) { e.v.repair(); this.manda(a, T.FAZ.carro.diz); return true; } }
      if (k === 'busca') { H.car = H.car || 0; const c = this.ctx('am:' + a.id); c.esp = { k: 'busca', t: g.time }; const q = this.quem('am:' + a.id); this.manda(a, T.FAZ.busca.diz, null, { opcoes: T.FAZ.busca.op.map((t, v) => ({ t: this.acerta(t, q)[0], v })), faz: v => { c.esp = null; if (v) return this.diz(T.FAZ.busca.nao, q)[0]; const r = this.busca(q, c); return r.L[0]; } }); return true; } if (k === 'liga') { H.lig = 1; this.telefona(a); return true; } } return false;
  }
  // Um carro nosso, encostado por aí, que esteja amolgado
  carro() { const F = this.g.player.pos; return (this.g.n.m.frota?.minhas || []).find(e => e.v && !e.v.removed && !e.v.dead && !e.v.driver && e.v.health < 78 && hypot(e.v.pos.x - F.x, e.v.pos.z - F.z) > 18); }
  async telefona(a) {
    const g = this.g, n = g.n, q = this.quem('am:' + a.id); if (!q || !this.livre()) return; const [oi, R] = tira(T.LIGA), r = await this.fone.liga(a.p.nome, this.acerta(oi[0], q), R.map((o, i) => ({ t: this.M.G.conv.af(o[0], null), v: i })), { id: q.id, cor: a.cor, letra: a.p.nome[0] }); if (!Number.isInteger(r)) return; this.sem = null; this.M.sobe(a, 1.5); await n.conversa(a.p.nome, this.acerta(R[r][1], q), null, { livre: true });
  }

  // ---------- Vir trazer uma coisa ----------
  oferece(a, k) { this.manda(a, T.FAZ[k].diz); this.g.n.daqui(6, () => { if (this.M.L.has(a.id) && this.livre()) this.traz(a, k); }); }
  // Vem a pé, entrega em mão, e pergunta se fica. Devolve false se agora não dá
  traz(a, k) { const M = this.M, H = a?.hoje; if (!a || (H.traz || 0) >= 3 || this.lev || M.ocupado() || !this.aPe() || !M.vem(a)) return false; H.traz = (H.traz || 0) + 1; const d = M.d; this.lev = { a, d, k, coisa: k === 'saude' && this.g.player.health > 80 ? 'agua' : pick(TRAZ[k]), t: 0, n: 0 }; return true; }
  entrega(dt) {
    const g = this.g, n = g.n, L = this.lev, { d, a } = L, p = g.player; L.t += dt; if (d.fechou || this.M.d !== d || L.t > 200) { this.lev = null; return; } if (L.feito) return; const e = d.ao?.e; if (!e || e.gone || n.falando || g.cut || g.dying) return;
    if (hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) > 2.15 || !this.aPe() || p.speed > 1.2) return; if (L.n++ > 14) { L.feito = 1; this.guarda(L); return this.fica(L); } const q = this.quem('am:' + a.id); troca(g, e, [[L.coisa, -1]], () => { const T0 = this.tr; if (L.feito || !T0 || !(T0.k > 0)) return; L.feito = 1; this.guarda(L); n.daqui(1.1, () => this.fica(L)); }); this.tr = g.troca; if (this.tr && this.tr.e === e && !L.disse) { L.disse = 1; const t = this.diz(T.FAZ[L.k].da, q)[0]; g.vida.fala.diz(e, t, 3); d.ate = g.time + 3.4; }
  }
  guarda(L) { const g = this.g, M = g.n.m.lojas?.mochila, o = COISA[L.coisa]; if (!M || !o) return; M[L.coisa] = Math.min(99, (M[L.coisa] || 0) + 1); g.hud.toast(`${o.n}: na mochila`, 'bom'); this.M.sobe(L.a, 1); g.save(); }
  async fica(L) {
    const g = this.g, n = g.n, { d, a } = L, e = d.ao?.e, q = this.quem('am:' + a.id); if (d.fechou || !e || e.gone || n.falando || !q) { this.lev = null; return; } const r = await n.conversa(a.p.nome, this.acerta(pick(['E agora, ficas aqui comigo um bocado?', 'Tenho uns minutos. Queres companhia?', 'Pronto. Vou-me embora ou fico?']), q), T.TROCO.fica.map((t, v) => ({ t: this.acerta(t, q)[0], v })), { corpo: e, livre: true, seg: 14 });
    this.lev = null; if (d.fechou) return; if (r === 0) { d.diz(T.TROCO.fico, 3); this.M.sobe(a, 1.5); } else { d.diz(T.TROCO.vaiSe, 3); d.despacha(); }
  }
}
