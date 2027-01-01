// Empregos com turno e salário: dois hipermercados, uma obra e uma banca de entregas. Fala-se com a chefia, faz-se o turno e recebe-se no fim.
// Quem trabalha certo sobe de posto: três degraus em cada casa. Dois turnos por dia, no máximo. Os turnos estão em js/emprego/*.js.
// n.m.emprego: J (emprego actual), T { id: turnos feitos }, R (recibos), comeca(k), linhas(), meias (turnos com outros jogadores)
import { Montagem } from '../civica/palco.js';
import { CHEFE, turno as noHiper } from '../emprego/hiper.js';
import { MESTRE, noPosto, postos } from '../casas/obra_passos.js';
import { Obra, SITIO, depois as fimObra, turno as naObra } from '../emprego/obra.js';
import { BANCA, CELMA, LARANJA, em, ergue, precisa, turno as naMota } from '../emprego/estafeta.js';
import { PATENTE, media } from '../emprego/comum.js';
import { Meias } from '../emprego/ameias.js';
import { POSE } from '../gente/poses.js';
import { clamp, fmtKz } from '../util.js';
const { sin, cos, min, max, round, floor, hypot, random, PI } = Math, pick = L => L[floor(random() * L.length)], cem = v => round(v / 50) * 50, inteiro = (x, a, b) => (Number.isFinite(x) ? clamp(floor(x), a, b) : a);
const MULT = [1, 1.3, 1.7], MAX = 2, AVISA = 3, ACABA = 6, PREMIO = 5;
export const EMP = {
  hiperk: { nome: 'Hiper Kitanda', zona: 'Kilamba', chefe: CHEFE.hiperk, hor: [8, 20], base: 2200, cor: '#0f7a3d', precisa: 'GENTE', postos: ['Prateleiras', 'Caixa', 'Chefe de secção'], faz: (E, r) => noHiper(E, r, 'hiperk'), txt: 'Prateleiras, caixa e, com o tempo, chefe de secção.' },
  hiperv: { nome: 'Hiper Cacimbo', zona: 'Nova Vida', chefe: CHEFE.hiperv, hor: [8, 20], base: 2200, cor: '#0e6b7c', precisa: 'GENTE', postos: ['Prateleiras', 'Caixa', 'Chefe de secção'], faz: (E, r) => noHiper(E, r, 'hiperv'), txt: 'Prateleiras, caixa e, com o tempo, chefe de secção.' },
  obra: { nome: 'Obra do Calemba', zona: 'Calemba', chefe: [MESTRE, 'obra1'], hor: [7, 17], base: 2600, cor: '#d98a2a', precisa: 'BRAÇOS', postos: ['Servente', 'Oficial de obra', 'Chefe de obra'], faz: naObra, txt: 'Levantar uma casa com a malta. Paga melhor, cansa mais.' },
  mota: { nome: 'Vai-e-Vem Entregas', zona: 'Congolenses', chefe: [CELMA, 'celma'], hor: [9, 21], base: 1800, cor: LARANJA, precisa: 'PILOTOS', postos: ['Estafeta', 'Estafeta de confiança', 'Chefe de zona'], faz: naMota, txt: 'Entregas de mota, com gorjeta para quem chega depressa.' },
};
// A entrevista: a pergunta, as respostas e o que a chefia acha. Ninguém fica de fora
const ENTREVISTA = {
  hiperk: ['Porque é que queres trabalhar aqui?', [['Gosto de lidar com pessoas', 'Pessoas não faltam. Paciência é que se esgota.'], ['Preciso do kumbu', 'Ao menos não mentes. Começamos bem.'], ['O ar condicionado é fresquinho', 'É a melhor resposta de hoje. Eu também vim por isso.']]],
  hiperv: ['Um cliente quer devolver meia melancia. O que fazes?', [['Pergunto o que tinha de mal', 'Boa. Calma primeiro, melancia depois.'], ['Digo que a outra metade é que conta', 'Ha! Isso ainda não me tinham dito.'], ['Como a metade que sobrou', 'Trabalho com fome não dá. Toma o almoço antes!']]],
  obra: ['Sabes a diferença entre uma pá e uma colher?', [['A colher não é para a sopa', 'Já vi que tens escola. Estás dentro.'], ['Uma cava, a outra assenta', 'Resposta de quem já suou. Estás dentro.'], ['A pá é a que pesa mais', 'Amanhã, às seis da tarde, repete-me isso!']]],
  mota: ['Conduzes bem? Olha que a caixa vai cheia.', [['Devagar e a horas', 'As duas ao mesmo tempo? Quero ver isso!'], ['Conheço todos os atalhos', 'Atalhos sim. Escadas não.'], ['A mota é que me conduz a mim', 'Então vou entrevistar a mota.']]],
};
const PAGO = { hiperk: 'Paga-se no fim de cada turno, na mão.', hiperv: 'Paga-se no fim de cada turno, na mão.', obra: 'Paga-se ao fim do dia. Capacete é por conta da casa.', mota: 'Paga-se ao fim do turno. A gorjeta é toda tua.' };

// O sítio da obra e o da banca ficam sem capim, sem árvores e sem vendedoras por cima
export function constroi(c) {
  (c.rapado ||= []).push([SITIO.x, SITIO.z, 108], [BANCA.x, BANCA.z, 14]); const C = cos(SITIO.yaw), S = sin(SITIO.yaw); for (const x of [-5.4, -1.8, 1.8, 5.4]) for (const z of [-6, -2, 2, 6]) c.livre.push([SITIO.x + C * x + S * z, SITIO.z - S * x + C * z, 3]); c.livre.push([BANCA.x, BANCA.z, 4], [...em(0, 2.6), 3]);
}

export default class Emprego {
  constructor(g) {
    this.g = g; const n = this.n = g.n; this.J = null; this.T = {}; this.R = []; this.hj = { d: -1, n: 0 }; this.ult = 0; this.avisou = 0; this.obra = new Obra(g); this.V = {}; this.M = {}; this.t = 0; this.meias = new Meias(this, EMP); const eu = this;
    for (const k in EMP) { const a = this.sitio(k); if (a) n.marca('emprego:' + k, { x: a.x, z: a.z, letra: 'Tr', cor: EMP[k].cor, get longe() { return eu.J === k ? undefined : 260; }, get nome() { return eu.J === k ? `O teu trabalho · ${EMP[k].nome}` : `Precisa-se · ${EMP[k].nome}`; } }); }
    n.dica({ id: 'emprego', grupo: 'Trabalho', titulo: 'Emprego com salário', txt: 'Fala com a chefia: fazes um turno, recebes no fim e sobes de posto ao terceiro e ao oitavo.', quando: () => !!this.ao && !this.J });
  }
  get dia() { return this.n.m.bens?.dia ?? 0; }
  feitos(k) { return this.T[k] || 0; }
  posto(k) { const t = this.feitos(k); return t >= PATENTE[2] ? 2 : t >= PATENTE[1] ? 1 : 0; }
  cargo(k = this.J) { return k ? EMP[k].postos[this.posto(k)] : ''; }
  paga(k, r, q, parte = 1) { return cem(EMP[k].base * MULT[r] * (0.7 + 0.5 * q) * parte); }
  get hoje() { return this.hj.d === this.dia ? this.hj.n : 0; }

  // ---------- Onde está a chefia ----------
  // u: ao longo da montra; v: para fora
  sitio(k, u = 0, v = 0) {
    if (k === 'obra') { const a = this.obra.t.em(-4.3 + u, 5.3 + v); return { ...a, yaw: SITIO.yaw + 0.3 }; } if (k === 'mota') { const [x, z] = em(-0.35 + u, -0.25 + v); return { x, z, y: this.g.city.ground(BANCA.x, BANCA.z) + 0.06, yaw: BANCA.yaw }; }
    const p = this.g.city.hiper?.[k]?.porta; if (!p) return null; const C = cos(p.yaw), S = sin(p.yaw), U = 5.2 + u, W = 1.7 + v, x = p.x + C * U + S * W, z = p.z - S * U + C * W; return { x, z, y: this.g.city.ground(x, z), yaw: p.yaw };
  }
  // Onde se fala com ela, para o caminho no mapa
  porta(k) { const a = this.sitio(k, 0, k === 'mota' ? 2.2 : 1.2); return a && { x: a.x, z: a.z }; }
  update(dt) {
    this.meias.update(dt); if (this.mudo || (this.t -= dt) > 0) return; this.t = 0.5; const g = this.g, F = g.focus, h = g.sky.hour; this.ao = null;
    for (const k in EMP) {
      const a = this.sitio(k); if (!a) continue; const d = hypot(a.x - F.x, a.z - F.z), v = this.V[k], [h0, h1] = EMP[k].hor; if (d < 26) this.ao = k; this.vista(k, d);
      if (v?.e.gone) { this.n.tira('emprego:' + k); delete this.V[k]; continue; } const quer = d < 70 && !this.n.dentro && this.no !== k && h > h0 - 1 && h < h1 + 1; if (quer && !v) this.poeChefe(k, a); else if (v && !quer && (d > 90 || this.no === k || !(h > h0 - 1 && h < h1 + 1))) this.tiraChefe(k); else if (v && g.time > v.pt && !this.n.falando) { v.pt = g.time + 9 + random() * 9; v.e.gesto?.(pick([POSE.conversa, POSE.le, POSE.aponta]), 4); }
    }
    this.equipa(); this.faltas();
  }
  // Cartazes, banca e obra só existem quando se está perto
  vista(k, d) {
    const g = this.g, m = this.M[k]; if (k === 'obra') { const t = this.obra.t; if (d < 135 || t.M && d < 155) { t.mostra(this.obra.cara()); if (!m) { const a = t.em(-6.35, 8.15), M = new Montagem(g, a.x, a.y, a.z, SITIO.yaw); precisa(M, 0, 0, 0.2, EMP.obra.precisa, EMP.obra.cor); (this.M.obra = M.acaba()).mostra(true); } } else { if (t.M) t.mostra(null); if (m) { m.tira(); delete this.M.obra; } } return; }
    if (d < 120 && !m) { if (k === 'mota') this.M[k] = ergue(g); else { const a = this.sitio(k, 1.35, -0.2), M = new Montagem(g, a.x, a.y, a.z, a.yaw); precisa(M, 0, 0, -0.15, EMP[k].precisa, EMP[k].cor); this.M[k] = M.acaba(); } this.M[k].mostra(true); } else if (m && d > 145) { m.tira(); delete this.M[k]; }
  }
  poeChefe(k, a) {
    const g = this.g, n = this.n, [nome, look] = EMP[k].chefe, e = g.peds.spawn({ pos: g.player.pos.clone().set(a.x, a.y, a.z), look, set: { keep: true, friend: true, st: 'idle', yaw: a.yaw, wt: 1e9, chao: a.y, variante: 0, escala: 1, intocavel: true } }); if (!e) return; e.yaw = a.yaw; e.nomeM = nome; this.V[k] = { e, pt: g.time + 4 };
    n.lugar({ id: 'emprego:' + k, pos: e.pos, x: a.x, z: a.z, r: k === 'mota' ? 3.1 : 2.6, semPolicia: true, texto: () => (this.J === k ? `Falar com ${nome} · turno` : `Falar com ${nome} · emprego`), quando: () => !e.gone && e.st !== 'rag' && !g.missions.run, faz: () => this.fala(k, e) });
  }
  tiraChefe(k) { const v = this.V[k]; if (!v) return; delete this.V[k]; this.n.tira('emprego:' + k); if (!v.e.gone) this.g.peds.remove(v.e); }
  // Quem trabalha na obra, à hora de trabalhar
  equipa() {
    const g = this.g, K = this.obra, S = K.S, t = K.t, h = g.sky.hour, d = hypot(t.x - g.focus.x, t.z - g.focus.z), quer = d < (this.eq ? 85 : 62) && h > 7 && h < 17.5 && S.f < 5 && this.no !== 'obra' && !this.n.dentro; if (this.eq && (!quer || this.eq.some(q => q.e.gone))) { for (const { e, tira } of this.eq) { tira?.(); if (!e.gone) g.peds.remove(e); } this.eq = null; } if (!quer || this.eq) return;
    const Q = postos(S.f, S.p, S.tel); this.eq = []; for (const [i, look] of [[0, 'obra2'], [2, 'jov7']]) { const q = Q[i] || Q[1], a = t.em(q.x, q.z), y = t.y + q.h, e = g.peds.spawn({ pos: g.player.pos.clone().set(a.x, y, a.z), look, set: { keep: true, friend: true, st: 'idle', yaw: t.yaw + q.yaw, wt: 1e9, chao: y, variante: 0, escala: 1 } }); if (e) this.eq.push({ e, tira: noPosto(g, t, e, q) }); }
  }

  // ---------- Falar com a chefia ----------
  async fala(k, e) {
    const n = this.n, g = this.g, L = EMP[k], q = L.chefe[0], diz = (t, O) => n.conversa(q, t, O, { corpo: e }), r = this.posto(k), t = this.feitos(k);
    if (this.J !== k) {
      const outro = this.J && EMP[this.J], volta = t > 0, v = await diz(volta ? [`Olha quem voltou! Ficaste em «${L.postos[r]}», e assim continuas.`, outro ? `Mas para vires para cá, deixas ${outro.nome}.` : 'Queres pegar outra vez?'] : [`${n.m.casas?.ola() || 'Boas.'} Aqui precisa-se de gente. ${L.txt}`, `Um turno dá uns ${fmtKz(this.paga(k, 0, 0.6))}.${outro ? ` Mas deixas ${outro.nome}.` : ''}`], [{ t: volta ? 'Volto ao trabalho' : 'Quero o emprego', v: 1 }, { t: 'Vou pensar', v: 0 }]); if (v !== 1) return;
      if (!volta) { const [p, R] = ENTREVISTA[k], i = await diz(p, R.map(([t], v) => ({ t, v }))); if (i === null) return; e.gesto?.(POSE.ri, 2); await diz([R[i][1], PAGO[k]]); } this.contrata(k);
    }
    const [h0, h1] = L.hor, h = g.sky.hour, fora = h < h0 || h >= h1, falta = PATENTE[r + 1] ? PATENTE[r + 1] - t : 0;
    if (this.hoje >= MAX) { const v = await diz('Dois turnos num dia já é muito. O corpo também descansa!', ['Até amanhã, chefia', 'Quanto é que ganho?']); if (v === 1) this.recibos(k); return; }
    const v = await diz(fora ? `A esta hora está fechado. Os turnos são das ${h0}h às ${h1}h.` : t && this.J === k && falta > 0 && falta < 3 ? `Mais ${falta === 1 ? 'um turno' : falta + ' turnos'} e passas a «${L.postos[r + 1]}». Vamos?` : pick(['Pegas agora?', 'Há trabalho à tua espera.', 'Chegas em boa hora. Vamos a isso?']), [{ t: fora ? `Esperar até às ${h0}h` : `Começar o turno: ${L.postos[r].toLowerCase()}`, v: 1 }, ...(fora ? [] : [{ t: g.rede.on ? 'Fazer o turno a meias' : 'Turno a meias: só a jogar online', v: 4, ok: g.rede.on }]), { t: 'Quanto é que ganho?', v: 2 }, { t: 'Quero sair do emprego', v: 3 }, { t: 'Até logo', v: 0 }]);
    if (v === 4) await this.meias.monta(k); else if (v === 2) this.recibos(k); else if (v === 3) { if (await diz('A sério? O teu posto fica guardado, se quiseres voltar.', [{ t: 'Sim, quero sair', v: 1 }, { t: 'Afinal fico', v: 0 }]) === 1) { this.J = null; g.hud.toast(`Saíste de ${L.nome}`); g.save(); } } else if (v === 1) { if (fora) await n.m.missoes.passaTempo(h0 + 0.05); await this.comeca(k); }
  }
  contrata(k) { const g = this.g; this.J = k; this.ult = this.dia; this.avisou = 0; g.audio.success?.(); g.hud.banner('Tens emprego', `${this.cargo(k)} · ${EMP[k].nome}`, 'bom'); this.n.avisa('emprego', k); g.save(); }
  recibos(k) {
    const L = EMP[k], r = this.posto(k), t = this.feitos(k), D = PATENTE[r + 1]; this.n.menu({ titulo: L.nome, sub: `${L.postos[r]} · ${t} ${t === 1 ? 'turno' : 'turnos'}`, itens: [{ titulo: 'Salário por turno' }, ...L.postos.map((p, i) => ({ nome: p, desc: i === r ? 'O teu posto' : i < r ? 'Já por lá passaste' : `Ao fim de ${PATENTE[i]} turnos`, valor: `${fmtKz(this.paga(k, i, 0))} a ${fmtKz(this.paga(k, i, 1))}`, ok: i <= r })), { titulo: 'Últimos recibos' }, ...(this.R.length ? this.R.map(q => ({ nome: fmtKz(q.v + q.g), desc: `${EMP[q.k].nome}${q.g ? ` · com ${fmtKz(q.g)} de extras` : ''}`, valor: `Nota ${q.n} %` })) : [{ nome: 'Ainda não há recibos', desc: D ? 'O salário sobe com a nota do turno' : '', ok: false }])] });
  }

  // ---------- O turno ----------
  // S: a sessão de um turno a meias (js/emprego/ameias.js), em que cada um recebe pela sua parte
  async comeca(k, S) {
    const g = this.g, n = this.n, r = this.posto(k), M = this.meias; if (this.no || g.missions.run) return false; let T = null; if (S) { try { T = await import('../emprego/meias_turnos.js'); } catch { g.hud.toast('Sem rede para começar o turno. Tenta outra vez', 'alerta'); return false; } if (this.no || g.missions.run || M.s !== S) return false; S.com = M.nomes() || g.rede.amigos.get(S.dono)?.nome || ''; }
    const [L, q] = S ? T.faz(this, S) : EMP[k].faz(this, r), eu = this; this.no = k; this.tiraChefe(k); this.t = 0; this.equipa();
    // O salário sai da nota do turno; de cinco em cinco há um prémio
    Object.assign(q, { id: 'emprego', quem: EMP[k].chefe[0], avulsa: true, semVolta: !!S, fim: 'Turno feito', premio: m => { const c = S ? S.cota = M.cota() : 1, nt = media(m), v = c ? eu.paga(k, r, nt, S ? (0.35 + 0.65 * c) * (c >= 0.8 ? 1.1 : 1) : 1) : 0, x = !c || (eu.feitos(k) + 1) % PREMIO ? 0 : 500 * (r + 1), gor = max(0, round(m.d.gor || 0)); eu.pago = { k, v, g: gor + x, n: round(nt * 100), x }; return v + gor + x; }, depois: () => eu.fechaTurno(k, r, S) });
    for (const s of S ? q.passos : []) { const f = s.faz; s.faz = m => { m.meias = M; return f(m); }; } let ok = false; try { return ok = await n.m.missoes.corre(L, q); } finally { this.no = null; this.t = 0; if (S) { T.arruma(this, S, !!ok && M.tudo()); if (M.s === S) M.larga(); } }
  }
  fechaTurno(k, r, S) {
    const g = this.g, n = this.n, p = this.pago; if (S && !S.cota) { g.hud.toast('Desta vez não chegaste a pegar em nada. O turno não conta'); return; } if (k === 'obra' && !S) fimObra(this); this.T[k] = this.feitos(k) + 1; this.hj = { d: this.dia, n: this.hoje + 1 }; if (!S) this.J = k; if (this.J === k) { this.ult = this.dia; this.avisou = 0; } if (p) { this.R.unshift({ k: p.k, v: p.v, g: p.g, n: p.n }); this.R.length = min(this.R.length, 8); } g.stats.turnos = (g.stats.turnos || 0) + 1; const s = this.posto(k), t = this.feitos(k), D = PATENTE[s + 1]; n.m.fama?.muda({ r: s > r ? 3 : 1 }, true); n.avisa('turno', k, s);
    n.daqui(4.6, () => { if (s > r) { g.audio.success?.(); g.hud.banner('Subiste de posto', `${EMP[k].postos[s]} · ${EMP[k].nome}`, 'bom'); } else g.hud.toast(`${S ? `A meias${S.com ? ` com ${S.com}` : ''}: a tua parte foi ${round(S.cota * 100)} %. Nota` : 'Nota do turno:'} ${p?.n ?? 0} %.${p?.x ? ` Prémio de ${fmtKz(p.x)}.` : ''}${D ? ` Faltam ${D - t} para ${EMP[k].postos[s + 1].toLowerCase()}` : ''}`, 'bom'); });
  }
  // Quem falta muitos dias recebe um recado; quem falta mais ainda perde o contrato, mas não o posto
  faltas() {
    const k = this.J; if (!k || this.no || this.n.falando) return; const d = this.dia - this.ult, T = this.n.m.telemovel, de = EMP[k].chefe[0]; if (d >= ACABA) { this.J = null; T?.mensagem?.({ de, txt: `Pus outra pessoa no teu lugar. Se quiseres voltar, o posto de «${this.cargo(k)}» fica guardado.` }); this.g.save(); } else if (d >= AVISA && !this.avisou) { this.avisou = 1; T?.mensagem?.({ de, txt: 'Então? Há dias que não apareces. Ainda contas com o emprego?' }); }
  }

  // ---------- Telemóvel e gravação ----------
  linhas() { return Object.keys(EMP).map(k => { const L = EMP[k], t = this.feitos(k), meu = this.J === k; return { k, t: meu ? `O teu trabalho: ${L.nome}` : L.nome, d: meu ? `${this.cargo(k)}. ${this.hoje >= MAX ? 'Por hoje chega: volta amanhã' : `Turnos das ${L.hor[0]}h às ${L.hor[1]}h, ${fmtKz(this.paga(k, this.posto(k), 0.6))} cada`}.` : `${L.zona}. ${L.txt} Uns ${fmtKz(this.paga(k, this.posto(k), 0.6))} por turno.`, v: t ? `${t}×` : '', onde: this.porta(k), feito: t > 0 }; }).sort((a, b) => (b.k === this.J) - (a.k === this.J)); }
  guarda() { const S = this.obra.S, o = {}; if (this.J) o.j = this.J; const T = Object.entries(this.T).filter(([, v]) => v); if (T.length) o.t = Object.fromEntries(T); if (this.R.length) o.r = this.R.map(q => [q.k, q.v, q.g, q.n]); if (this.hj.n) o.h = [this.hj.d, this.hj.n]; if (this.ult) o.u = this.ult; if (T.length || S.p) o.o = [S.f, round(S.p * 100) / 100, S.tel === 'laje' ? 1 : 0, S.cor]; return Object.keys(o).length ? o : undefined; }
  carrega(o) {
    o = o && typeof o === 'object' ? o : {}; const tem = k => typeof k === 'string' && Object.hasOwn(EMP, k), S = this.obra.S; for (const k in this.V) this.tiraChefe(k); this.J = tem(o.j) ? o.j : null; this.T = {}; for (const k in EMP) { const v = inteiro(o.t?.[k], 0, 9999); if (v) this.T[k] = v; } this.R = (Array.isArray(o.r) ? o.r : []).filter(q => Array.isArray(q) && tem(q[0])).slice(0, 8).map(q => ({ k: q[0], v: inteiro(q[1], 0, 1e5), g: inteiro(q[2], 0, 1e5), n: inteiro(q[3], 0, 100) })); this.hj = Array.isArray(o.h) ? { d: inteiro(o.h[0], -1, 1e6), n: inteiro(o.h[1], 0, 9) } : { d: -1, n: 0 }; this.ult = inteiro(o.u, 0, 1e6); this.avisou = 0; this.t = 0;
    const q = Array.isArray(o.o) ? o.o : [1, 0, 0, 4]; Object.assign(S, { f: inteiro(q[0], 0, 5), p: Number.isFinite(q[1]) ? clamp(q[1], 0, 1) : 0, tel: q[2] ? 'laje' : 'zinco', cor: inteiro(q[3], 0, 5) }); this.obra.sujo();
  }
}
