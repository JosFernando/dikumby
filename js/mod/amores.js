// Quem se vai conhecendo. Oito pessoas com vida própria andam pela cidade a horas certas (gente/amores_gente.js); a qualquer outra
// se pode pedir o número, numa conversa ou no fim de uma boleia. Daí vêm as mensagens, os encontros (gente/encontro.js), a amizade e
// o namoro. Toda a gente aqui é adulta, tem gostos seus e pode dizer que não. Quem é tratado com respeito fica; quem não é vai-se embora.
import * as T from '../gente/amores_gente.js';
import { Encontro, PROG, abertos, entre } from '../gente/encontro.js';
import { berma } from '../gente/aolado.js';
import { SITIOS, NUMERO } from '../gente/boleias_falas.js';
import { POSE } from '../gente/poses.js';
import { DOIS } from '../gente/bancas.js';
import { tira } from '../gente/falas.js';
import { troca } from '../gente/troca.js';
import { guia } from '../gente/passos.js';
import { retrato } from '../civica/boletim.js';
import { LOOKS } from '../people.js';
import { PLACES } from '../city.js';
import { el } from '../nucleo.js';
import { clamp, fmtKz } from '../util.js';
const { hypot, cos, sin, round, random, abs, min, max } = Math, SEMPRE = 1e9, pick = a => a[(random() * a.length) | 0], rnd = (a, b) => a + random() * (b - a), CAD = 0.395;
// Bata, farda ou bacia à cabeça: não é hora de trocar números
const NAO = /^(alun|uni|zunga|medic|enferm|poli|segur|fiscal|transit|corre|bola|sobao|igreja)/, CORES = ['#7a5a8c', '#3f7a6b', '#a8602c', '#4a6aa8', '#8c4a5a', '#6b7a2f', '#2f7f8c', '#9a7a2a'];
export const coracoes = a => { const k = clamp(round(a.af / 20), 0, 5); return '♥\uFE0E'.repeat(k) + '♡'.repeat(5 - k); };
const CSS = `.amor{display:flex;gap:12px;align-items:center;margin:4px 0 10px}.amor canvas{width:92px;height:92px;border-radius:50%;background:#33505c;flex:none}.amor strong{display:block;font-size:22px;line-height:1.1}.amor b{display:block;color:#ff8fa3;font-size:21px;letter-spacing:2px;line-height:1.25}.amor small{display:block;font-size:15px;opacity:.8}.fone .sabe{margin:0 0 10px;padding:0 0 0 18px;font:500 16px/1.3 var(--ui)}.fone .sabe li{margin:4px 0}`;

export default class Amores {
  constructor(g) {
    const n = g.n; this.g = g; this.anel = null; this.viu = new Set(); this.W = []; this.sitios = {}; this.t = 0.4; this.nx = 0; this.zera(); n.estilo('amores', CSS);
    n.dica({ id: 'gente:conhecer', grupo: 'Gente da rua', titulo: 'Conhecer alguém', txt: 'O coração no mapa é de quem gosta de conversar. Ouve, pede o número e convida.', quando: () => !!this.perto(9) });
    n.dica({ id: 'gente:amor', grupo: 'Gente da rua', titulo: 'Um encontro', txt: 'Chegar a horas, conduzir com calma e ouvir bem: é isso que conta.' });
    (this.G.extras ||= []).push((e, p) => this.extra(e, p)); n.ouve('comeca', () => this.recomeca()); for (const k of ['morto', 'detido']) n.ouve(k, () => this.d?.falha('sumiu')); n.ouve('crime', (tipo, o) => this.crime(o));
  }
  get G() { return this.g.n.m.gente; }
  get C() { return this.g.n.m.boleias.C; }
  // Horas de jogo contadas desde o primeiro dia
  get abs() { return this.G.d * 24 + this.g.sky.hour; }
  zera() { this.L = new Map(); this.saco = { flores: 0, livro: 0, pano: 0 }; this.d = null; this.dia = null; this.nx = 0; for (const id of T.IDS) this.nomeada(id); }
  // Uma das oito: a ficha existe desde o princípio, o nome só se sabe a conversar
  nomeada(id) { const q = T.GENTE[id]; return this.poe(id, q, { nome: q.nome, look: q.look, v: q.v, escala: q.f === 'f' ? 0.98 : 1.02, f: q.f, idade: 'jovem', feitio: q.feitio, oficio: null, zona: null, tz: 'baixa', rel: 0.4, lembra: {}, saudou: false, sabe: false, vezes: 0, dono: null, visto: -99, humor: 0.25 }, { cor: q.cor, mora: q.mora }); }
  poe(id, g, p, o = {}) { const a = { id, g, p, af: 0, fase: 0, num: false, enc: 0, sabe: [], usou: [], hoje: {}, ult: -99, uf: this.G?.d ?? 5, z: -99, bol: 0, so: false, e: null, cor: CORES[this.L.size % 8], mora: 'mutamba', ...o }; p.amor = id; p.fixo = true; a.rel0 = p.rel; p.fala = e => this.abre(a, e); this.L.set(id, a); return a; }
  // Quem vem da história já nos conhece: fica em amizade, ou em namoro se foi isso que se disse e se não há mais ninguém
  daHistoria(id, amor) {
    if (this.L.has(id)) return this.L.get(id); const g = this.g, a = this.nomeada(id), p = a.p, sim = amor && !this.namoro && !g.n.m.familia?.juntos; p.sabe = p.saudou = true; p.vezes = 1; a.sabe = [0, 1]; a.enc = sim ? 2 : 1; a.af = sim ? 60 : 36; a.fase = sim ? 3 : 1; a.uf = this.G.d; p.rel = a.rel0 = 0.4 + a.af / 40; a.num = true; this.contacto(a); if (sim) { g.n.avisa('namoro', id); g.stats.namoros = (g.stats.namoros || 0) + 1; g.n.daqui(9, () => g.n.ensina('familia:pedir')); } return a;
  }
  recomeca() { this.d = null; if (this.anel) this.anel.visible = false; this.g.n.marca('am:destino'); for (const a of this.L.values()) { a.e = null; a.leva = false; a.tn = 0; } this.frio = 1.5; this.t = 0.2; }

  // ---------- Quanto se gosta ----------
  sobe(a, v) { const f0 = a.fase; a.af = clamp(a.af + v, 0, 100); if (v > 0) { a.uf = this.G.d; a.chamou = 0; } if (a.fase < 3) a.fase = a.enc && a.af >= 40 && !a.so ? 2 : a.af >= 22 ? 1 : 0; a.p.rel = a.rel0 = clamp(a.z > this.abs ? -0.4 : 0.4 + a.af / 40, -1, 3); if (a.fase > f0 && a.fase < 3) this.g.hud.toast(a.fase === 1 ? `Amizade com ${this.G.pes.chama(a.p)}` : `${a.p.nome}: ${T.FASES[2].toLowerCase()}`, 'bom'); return a.af; }
  get namoro() { for (const a of this.L.values()) if (a.fase >= 3) return a; return null; }
  podePedir(a) { return a.fase < 3 && !a.so && a.enc >= 2 && a.af >= 50 && !this.namoro; }
  // Pergunta-se, e ouve-se a resposta. Só é que sim quando já há caminho andado
  pede(a) { if (this.namoro && this.namoro !== a) return T.PEDIDO.ja; if (a.af >= 50 && a.enc >= 2) { a.fase = 3; this.sobe(a, 6); const g = this.g; g.hud.banner('♥', `Namoro com ${this.G.pes.chama(a.p)}`); g.n.avisa('namoro', a.id); g.stats.namoros = (g.stats.namoros || 0) + 1; this.contacto(a); g.n.daqui(9, () => g.n.ensina('familia:pedir')); g.save(); return T.PEDIDO.sim; } return T.PEDIDO.nao; }
  acaba(a) { this.g.n.m.familia?.acabou(a); a.fase = 1; a.af = min(a.af, 34); a.z = this.abs + 20; a.p.rel = a.rel0 = 0.2; if (this.d?.a === a) this.d.falha('outra'); this.escreve(a, T.NAMORO.acaba); this.g.save(); }
  // Um crime à frente de quem gosta de nós
  crime(o) { const g = this.g; if (!o?.serio || o.autor !== g.player || !Number.isFinite(o.x)) return; const d = this.d; if (d && !d.fechou) { const P = d.ao?.pos || d.e?.pos; if (P && hypot(P.x - o.x, P.z - o.z) < 32) d.falha('crime'); } for (const a of this.L.values()) { const e = a.e; if (!e || e.gone || d?.a === a || hypot(e.pos.x - o.x, e.pos.z - o.z) > 26) continue; if (a.af || a.num) this.sobe(a, -9); a.z = this.abs + 7; e.serve = null; e.intocavel = false; g.vida.fala.diz(e, this.G.conv.linha(T.ZANGA.crime, e), 3); this.C.solta(e); a.tn = g.time + 200; } }

  // ---------- Na rua ----------
  // «ao Kinaxixi», e daí «no Kinaxixi»
  para(k) { return SITIOS[k]?.[0] || PLACES[k]?.nome || ''; }
  em(k) { if (k === 'clube') return 'à porta do Clube Maresia'; return this.para(k).replace(/^(à|às|ao|aos|a) /, (_, x) => ({ à: 'na ', às: 'nas ', ao: 'no ', aos: 'nos ', a: 'em ' })[x]); }
  // Onde anda a esta hora: { i, k (sítio), pose, mao }, ou nada se estiver em casa
  onde(a, h = this.g.sky.hour) { const F = a.fase === 5 && this.g.n.m.familia; if (F?.juntos && !F.lar.fora(h)) return null; /* quem vive connosco só anda na rua às horas da bumba */ const L = a.g?.onde || [], i = L.findIndex(o => entre(h, o[0], o[1])); return i < 0 ? null : { i, k: L[i][2], pose: L[i][3], mao: L[i][4] }; }
  // O ponto certo desse sítio, escolhido uma vez: chão livre, cada pessoa para seu lado
  sitio(a, o) {
    const id = a.id + o.i, c = this.g.city; if (id in this.sitios) return this.sitios[id]; const s = o.k === 'clube' ? { x: -632, z: 128 } : PLACES[o.k], w = T.IDS.indexOf(a.id) * 2.4 + o.i; let r = null; for (const m of [14, 26]) { r = s && c.acha(s.x + cos(w) * m, s.z + sin(w) * m, 1.35, 42, 0.6); if (r) break; }
    if (r) { r.k = o.k; r.yaw = this.G.mom.espaco(r.x, r.y, r.z, w, 6).yaw; } return this.sitios[id] = r;
  }
  nasce(a, w) { const p = a.p, e = this.g.peds.spawn({ pos: { x: w.x, y: w.y, z: w.z }, look: p.look, set: { variante: p.v, escala: p.escala, idade: p.idade, st: 'idle', wt: SEMPRE, yaw: w.yaw } }); this.G.pes.liga(e, p); a.e = e; return this.veste(e, a); }
  veste(e, a) { e.keep = e.meu = e.intocavel = true; e.pes = a.p; if (a.num) a.p.saudou = true; e.serve = () => this.opcoes(a); return e; }
  // Quem está por perto e gosta de conversar
  perto(r) { const P = this.g.focus; for (const a of this.L.values()) if (a.g && a.e && !a.e.gone && hypot(a.e.pos.x - P.x, a.e.pos.z - P.z) < r) return a; return null; }
  // O sítio de quem ainda não se conhece (ou se conhece pior), o mais perto daqui: para «O que fazer»
  proximo() { const P = this.g.focus; let b = null, m = 1e9; for (const a of this.L.values()) { const o = a.g && !this.d && this.onde(a), s = o && this.sitio(a, o); if (!s || a.z > this.abs) continue; const d = hypot(s.x - P.x, s.z - P.z) + a.af * 12; if (d < m) { m = d; b = s; } } return b && { x: b.x, z: b.z }; }
  ronda() {
    const g = this.g, D = g.peds, P = g.focus, n = g.n, T0 = g.time, dentro = !!n.dentro; for (const a of this.L.values()) {
      const p = a.p; if (abs(p.rel - a.rel0) > 0.01) { /* elogios, piadas e insultos da conversa de todos os dias também contam */ const v = clamp((p.rel - a.rel0) * 6, -10, 5), k = a.hoje.rua || 0; if (v < 0 || k < 12) { a.hoje.rua = k + max(0, v); if (a.g || a.num) this.sobe(a, v); } a.rel0 = p.rel; }
      if (!a.g || this.d?.a === a || a.leva) continue; if (a.e?.gone) { a.e = null; a.tn = max(a.tn || 0, T0 + 20); } const o = this.onde(a), s = o && a.z < this.abs ? this.sitio(a, o) : null, e = a.e, id = 'am:' + a.id; if (s && !(g.marcas.get(id)?.x === s.x && g.marcas.get(id)?.nome === (p.sabe ? p.nome : 'Alguém para conhecer'))) n.marca(id, { x: s.x, z: s.z, simb: 'coracao', letra: '♥', cor: '#e8486a', nome: p.sabe ? p.nome : 'Alguém para conhecer', longe: a.num ? 420 : p.sabe ? 260 : 150 }); else if (!s) n.marca(id);
      if (dentro) continue; if (e) { this.cuida(a, e, s, o); continue; } if (!s || T0 < (a.tn || 0)) continue; const d = hypot(s.x - P.x, s.z - P.z); if (d < 74 && (d > 34 || this.frio > 0 || !g.traffic.visible(s.x, s.y + 1, s.z))) { const q = this.nasce(a, s); q.gesto(o.pose, SEMPRE, o.mao || null); }
    }
  }
  // Já cá está: fica no seu sítio, volta a ele se a empurrarem, e vai-se embora quando chega a hora
  cuida(a, e, s, o) {
    const g = this.g, P = g.focus, d = hypot(e.pos.x - P.x, e.pos.z - P.z); if (d > 116) { g.peds.remove(e); a.e = null; return; } if (!e.keep || this.G.conv.com === e) return; if (!s) { e.serve = null; e.intocavel = false; this.C.solta(e); a.tn = g.time + 60; return; } if (e.st !== 'idle' || e.pq === POSE.acena) return; if (e.ia) return;
    if (hypot(e.pos.x - s.x, e.pos.z - s.z) > 1.3) { e.larga(); e.fita = null; guia(e); e.posto = s.yaw; e.vai = [{ x: s.x, z: s.z, r: 0.3, v: 1.5 }]; e.chegou = () => { e.ia = null; }; return; } if (e.wt < 1e8 && e.pq == null) e.wt = SEMPRE; if (!e.pq) e.gesto(o.pose, SEMPRE, o.mao || null);
  }

  // ---------- Conversar cara a cara ----------
  // A primeira frase: quem ainda não se conhece mete-se connosco à sua maneira
  abre(a, e) { const p = a.p, c = this.G.conv; if (this.d?.a === a) return c.linha(['Diz.', 'Então, que fazemos?', 'Hum?'], e); if (a.z > this.abs) return c.linha(T.CONVITE.zanga, e); if (a.g && !p.sabe) return c.af(a.g.oi[p.vezes ? 1 : 0], e); return c.linha(T.OLA[min(3, a.fase)], e); }
  opcoes(a) {
    const d = this.d, O = []; if (d?.a === a) { if (d.fase === 'conversa' || d.fase === 'la') return O; O.push({ t: d.prog ? 'Mudar de planos' : 'Vamos a um sítio?', v: S => this.sitioPara(S, a, k => d.muda(k)) }); if (this.podePedir(a)) O.push(this.passo(a)); /* o pedido de casamento também se fala a meio de um passeio: é quando a pessoa está mesmo ali */ const f = a.fase < 5 && this.g.n.m.familia?.opcoes(a); if (f) O.push(...f); O.push({ t: 'Até logo', v: S => { S.txt = this.l(a, T.NAMORO.adeus); S.fim = true; S.depois = async () => d.despacha(); } }); return O; }
    if (a.z > this.abs) return O; O.push({ t: T.CONVERSA[0], v: S => this.conversa(S, a) }); if (this.tenho().length && !a.hoje.dar) O.push({ t: 'Oferecer uma prenda', v: S => this.oferece(S, a) }); const f = this.g.n.m.familia?.opcoes(a); if (f) O.push(...f); const x = this.passo(a); if (x) O.push(x); return O;
  }
  // O passo seguinte, um só de cada vez: o número, o convite, o namoro
  passo(a) {
    if (!a.num) return a.af < 8 ? null : { t: this.l(a, [T.NUMERO.pede[0]]), v: S => { if (a.af < 16) { S.txt = this.l(a, T.NUMERO.nao); return; } S.txt = this.l(a, T.NUMERO.sim); S.e.gesto(POSE.telefona, 2.4, 'telefone'); this.num(a, T.NUMERO.msg); } };
    if (this.podePedir(a)) return { t: this.l(a, T.PEDIDO.diz), v: S => { S.txt = this.l(a, this.pede(a)); S.e.gesto(POSE.ri, 2.4); } };
    return { t: a.fase >= 3 ? 'Anda comigo' : 'Vamos sair?', v: S => { const r = this.recusa(a); if (r) { S.txt = this.l(a, r); return; } this.sitioPara(S, a, k => this.sai(a, k, 'ja', S.e)); } };
  }
  l(a, L) { return this.G.conv.af(tira(L), { pes: a.p }); }
  sitioPara(S, a, f) {
    const L = abertos(this.g.sky.hour), c = this.d?.a === a; S.txt = this.l(a, c ? ['Diz lá. Onde?', 'Então, para onde?'] : a.fase >= 3 ? T.CONVITE.casal : a.so || (this.namoro && this.namoro !== a) ? T.CONVITE.amigo : T.CONVITE.sim); const vai = k => S => { S.txt = this.l(a, T.CONVITE.ja); S.fim = true; S.depois = async () => { if (f(k) === false) this.g.hud.toast('Agora não dá para ir para aí'); }; };
    S.ops = L.map(k => ({ t: PROG[k].nome, v: vai(k) })); if (!c) S.ops.push({ t: 'Só dar uma volta', v: vai(null) }); S.ops.push({ t: 'Afinal deixa estar', v: 'raiz' });
  }
  // Conta uma coisa sua, depois pergunta. O que conta fica escrito na ficha
  conversa(S, a) {
    const p = a.p, c = this.G.conv, q = a.g; if ((a.hoje.conv || 0) >= 2) { S.txt = this.l(a, T.CANSA); return; } a.hoje.conv = (a.hoje.conv || 0) + 1; const F = []; if (!p.sabe) { p.sabe = true; F.push(this.l(a, ['Chamo-me {eu}, já agora.', 'Eu sou [a|o] {eu}.'])); this.g.n.marca('am:' + a.id); } p.saudou = true;
    const i = q ? q.vida.findIndex((_, k) => !a.sabe.includes(k)) : -1; if (i >= 0) { a.sabe.push(i); F.push(c.af(q.vida[i][0], S.e)); } else F.push(q ? c.novidade(S.e, p) : this.l(a, T.VIDA)); const [t, R] = this.questao(a, i); F.push(c.af(t, S.e)); S.txt = F; this.sobe(a, 4);
    S.ops = R.map((r, k) => [random(), r, k]).sort((x, y) => x[0] - y[0]).map(([, r]) => ({ t: c.af(r[0], null), v: S => { this.sobe(a, r[1] * 6); if (r[1] > 0.35) c.mexe(S.e, POSE.ri, 2); S.txt = c.af(r[2], S.e); } }));
  }
  // Uma pergunta: das suas, se já nos contou o que é preciso saber, ou das que qualquer pessoa faz. novo: o que acabou de contar não se pergunta já
  questao(a, novo = -1) {
    const Q = a.g?.Q || [], L = Q.map((x, i) => i).filter(i => !a.usou.includes(i) && (Q[i][2] === undefined || (a.sabe.includes(Q[i][2]) && Q[i][2] !== novo))); if (L.length && random() < 0.7) { const i = pick(L); a.usou.push(i); if (a.usou.length >= Q.length) a.usou.length = 0; return Q[i]; }
    this.per ||= []; let L2 = T.PERGUNTAS.filter(x => !this.per.includes(x)); if (!L2.length) { this.per.length = 0; L2 = T.PERGUNTAS; } const x = pick(L2); this.per.push(x); return x;
  }

  // ---------- Prendas ----------
  tenho() { const M = this.g.n.m.lojas?.mochila || {}; return Object.keys(T.PRENDAS).filter(k => (T.BANCA.includes(k) ? this.saco[k] || M[k] : M[k]) > 0); }
  oferece(S, a) {
    S.txt = this.l(a, ['Para mim? O que é?', 'Hum? Que é que trazes aí?']); S.ops = this.tenho().slice(0, 6).map(k => ({ t: T.PRENDAS[k][0], v: S => { S.txt = ''; S.sai = true; S.depois = () => this.da(a, S.e, k); } })).concat({ t: 'Nada, era só para ver a tua cara', v: 'raiz' });
  }
  async da(a, e, k) {
    const g = this.g, n = g.n, M = n.m.lojas?.mochila, amor = a.g?.prenda === k; if (a.hoje.dar) return; const ok = await new Promise(r => { let q = null; q = troca(g, e, [[T.PRENDAS[k][2], 1]], () => r(!!q && q.k > 0)); g.n.daqui(4, () => r(false)); }); /* só conta se a prenda chegou a mudar de mão */ if (!ok) { g.hud.toast('Chega mais perto'); return; } a.hoje.dar = 1; if (T.BANCA.includes(k) && this.saco[k] > 0) this.saco[k]--; else if (M && --M[k] < 1) delete M[k];
    this.sobe(a, amor ? 12 : T.BANCA.includes(k) ? 6 : 3); e.gesto(amor ? POSE.festeja : POSE.ri, 2.4); g.vida.fala.diz(e, this.l(a, amor ? T.DADO.amor : T.BANCA.includes(k) ? T.DADO.bom : T.DADO.assim), 3.6); if (amor) this.G.jogos.brilha({ x: e.pos.x, y: e.pos.y + 1.7, z: e.pos.z }, 8, 0.2); g.stats.prendas = (g.stats.prendas || 0) + 1; g.save();
  }
  // Na banca das flores (gente/bancas.js)
  compra(S, k) { const g = this.g, [nome, kz] = T.PRENDAS[k]; if (this.saco[k] >= 3) { S.txt = 'Já leva três! Deixe alguma coisa para os outros.'; return; } if (!g.n.paga(kz, null, true)) { S.txt = 'Hoje não chega? Eu guardo, volte logo.'; return; } this.saco[k]++; troca(g, S.e, [['notas', 1], [T.PRENDAS[k][2], -1]]); g.n.avisa('comprou', k, S.e); S.txt = k === 'flores' ? pick(['Vão frescas, que as apanhei às cinco. É para quem?', 'Diga que foi escolha sua. Vale mais.']) : k === 'livro' ? 'Este já o li duas vezes. Quem o receber vai telefonar-lhe à noite.' : 'Bom pano, bom pano. Daqui sai vestido e ainda sobra lenço.'; g.hud.toast(`${nome}: vai contigo. Dá-se na conversa`, 'bom'); g.save(); }

  // ---------- O número ----------
  // Quem se trata bem na rua também pode ficar na agenda. Os mais velhos ficam só amigos
  extra(e, p) { return p.amor || !(p.rel >= 0.9) || !p.nome || NAO.test(p.look) || e.intocavel || e.officer || e.crianca || (p.oficio && !['modelo', 'esplanada', 'corredor', 'fotografo'].includes(p.oficio)) ? null : { t: 'Trocar números', v: S => { if (p.idade !== 'kota' && random() > 0.45 + p.rel * 0.25) { S.txt = this.l({ p }, T.NUMERO.nao); return; } const a = this.junta(p); S.txt = this.l(a, T.TROCAM); S.e.gesto(POSE.telefona, 2.2, 'telefone'); this.num(a, T.NUMERO.msg); } }; }
  junta(p) { if (p.amor && this.L.has(p.amor)) return this.L.get(p.amor); const L = [...this.L.values()].filter(a => !a.g); if (L.length >= 8) { const x = L.filter(a => a.fase < 3).sort((a, b) => a.af - b.af)[0]; if (x) this.tira(x); } p.sabe = true; const K = Object.keys(SITIOS).filter(k => PLACES[k] && !/aeroporto|estadio|miradouro|mausoleu|assembleia|palacio|farol|fortaleza|mussulo/.test(k)); const a = this.poe('x' + ++this.nx, null, p, { mora: pick(K), so: p.idade === 'kota', af: clamp(10 + p.rel * 8, 10, 30) }); this.sobe(a, 0); return a; }
  tira(a) { this.L.delete(a.id); a.p.amor = null; a.p.fixo = false; a.p.fala = null; this.g.n.m.telemovel?.gente.delete('am:' + a.id); this.g.n.marca('am:' + a.id); }
  num(a, L, seg = 5) { if (a.num) return; a.num = true; a.p.sabe = true; this.contacto(a); this.g.n.daqui(seg, () => this.escreve(a, L)); this.g.save(); }
  // No fim de uma boleia que correu bem (mod/boleias.js)
  boleia(p) { const a = p.amor && this.L.get(p.amor); if (a) { a.bol++; this.sobe(a, 5); return; } if (NAO.test(p.look) || random() > 0.5 || !p.nome) return; const b = this.junta(p); b.bol = 1; this.num(b, NUMERO, 7); }

  // ---------- No telemóvel ----------
  escreve(a, L, o = {}) { const p = a.p; return this.g.n.m.telemovel?.mensagem({ de: p.nome, id: 'am:' + a.id, cor: a.cor, letra: p.nome[0], txt: this.l(a, L), ...o }); }
  contacto(a) { const M = this, p = a.p; this.g.n.m.telemovel?.contacto({ id: 'am:' + a.id, nome: p.nome, cor: a.cor, letra: p.nome[0], get sub() { return `${coracoes(a)} · ${T.FASES[a.fase]}`; }, rapidas: () => M.rapidas(a) }); }
  recusa(a) { const h = this.g.sky.hour, C = T.CONVITE; if (a.z > this.abs) return C.zanga; if (a.fase < 3 && (h < 6.3 || h > 23.4)) return C.tarde; if (a.enc && a.ult > this.abs - 3) return C.hoje; if (a.af < 22) return C.cedo; return null; }
  // O jogo não deixa: outra pessoa connosco, uma missão, a polícia
  ocupado() { const g = this.g, n = g.n; return this.d ? 'Já tens alguém à tua espera. Trata disso primeiro.' : g.missions.run ? 'Estás a meio de uma coisa, não estás? Acaba e depois falamos.' : g.police.level ? 'Isso atrás de ti são sirenes? Liga-me quando passar.' : n.m.boleias?.c || (n.m.taxi?.c && !n.m.taxi.c.acabou) ? 'Chega primeiro aonde vais, e depois combinamos.' : null; }
  rapidas(a) {
    const g = this.g, n = g.n, d = this.d, l = L => this.l(a, L), O = []; if (d?.a === a) { if (d.fase === 'busca') O.push({ t: 'Já vou a caminho', faz: () => { if (d.foi.mais) return l(['Isso já tu disseste!']); d.foi.mais = 1; d.lim += 45; return l(T.JA_VOU); } }, { t: 'Hoje já não posso', faz: () => { this.sobe(a, -4); d.foi.avisa = 1; n.daqui(0.2, () => { if (!d.fechou) { d.a.z = -99; d.falha('outra'); } }); return ''; } }); return O; }
    O.push({ t: 'Onde andas?', faz: () => { const o = this.onde(a), s = o && a.z < this.abs && this.sitio(a, o); if (!s) return l(T.ONDE.casa); g.userGoal(s.x, s.z); const e = this.em(o.k); return l(T.ONDE.rua).replace('{sitio}', e).replace('{Sitio}', e[0].toUpperCase() + e.slice(1)); } });
    O.push({ t: 'Vamos sair?', faz: () => { const r = this.recusa(a), o = this.ocupado(); if (r || o) return r ? l(r) : o; n.daqui(0.8, () => this.propoe(a)); return ''; } });
    if (a.fase >= 3) O.push({ t: 'Anda ter comigo', faz: () => { const r = this.recusa(a), o = this.ocupado(); if ((r && r !== T.CONVITE.hoje) || o) return r && r !== T.CONVITE.hoje ? l(r) : o; if (n.dentro) return 'Desce à rua, que eu passo por aí.'; return this.vem(a) ? l(T.NAMORO.vem) : l(T.NAMORO.naoVem); } }, { t: 'Podes vir buscar-me?', faz: () => { const r = this.busca(a); return r.t || l(r.ok ? T.BUSCA.sim : T.BUSCA[r.k]); } });
    if (!a.g || a.bol) O.push({ t: T.BOLEIA.pede[0], faz: () => { const o = this.ocupado(); if (o) return o; if ((a.hoje.bol || 0) > 1 || a.z > this.abs || random() > 0.72) { a.hoje.bol = 9; return l(T.BOLEIA.nao); } return this.espera(a) || l(T.BOLEIA.nao); } });
    if (!a.hoje.msg) O.push({ t: T.AMIGO.msg[0], faz: () => { a.hoje.msg = 1; this.sobe(a, a.z > this.abs ? 0 : a.af > 14 ? 1.5 : 0.5); return l(a.af > 14 ? T.AMIGO.rep : T.AMIGO.frio); } }); return O;
  }
  // Escolhe-se o programa, depois se se vai buscar ou se cada um vai por si
  propoe(a) {
    const L = abertos((this.g.sky.hour + 0.4) % 24), c = this.namoro && this.namoro !== a; if (!L.length) return void this.escreve(a, T.CONVITE.tarde);
    this.escreve(a, a.fase >= 3 ? T.CONVITE.casal : a.so || c ? T.CONVITE.amigo : T.CONVITE.sim, { calado: true, opcoes: [...L.map(k => ({ t: PROG[k].nome, v: k })), { t: 'Fica para outro dia', v: '' }], faz: k => { if (!k) return this.l(a, ['Está bem. Eu não fujo.', 'Quando quiseres.']); this.g.n.daqui(0.8, () => this.escreve(a, ['Vens-me buscar ou encontramo-nos lá?'], { calado: true, opcoes: [{ t: 'Vou-te buscar', v: 'busca' }, { t: 'Encontramo-nos lá', v: 'la' }], faz: m => this.combina(a, k, m) })); return ''; } });
  }
  combina(a, k, m) { const o = this.ocupado(); if (o) return o; const d = this.sai(a, k, m); if (!d) return 'Hoje não vai dar, afinal. Fica para outro dia?'; return d.modo === 'la' || d.modo === 'ja' ? this.l(a, d.modo === 'ja' ? T.CONVITE.ja : T.CONVITE.la) : this.l(a, T.CONVITE.busca).replace('{sitio}', this.em(a.mora)); }
  sai(a, prog, modo, e = null) {
    const g = this.g; if (this.d || g.missions.run) return false; if (modo !== 'ja' && a.e && !a.e.gone) { const x = a.e; if (hypot(x.pos.x - g.focus.x, x.pos.z - g.focus.z) < 45 && x.st === 'idle') { modo = 'ja'; e = x; } else { g.peds.remove(x); a.e = null; } } const d = new Encontro(this, a, prog, modo, e); if (d.falhou) return false; this.d = d; g.n.marca('am:' + a.id); if (!g.stats.encontros) g.n.ensina('gente:amor'); return d;
  }
  acabou(d) { if (this.d === d) this.d = null; d.a.tn = this.g.time + 40; }
  // Vem a pé ter connosco: aparece fora da vista, a um quarteirão
  vem(a) { const g = this.g, P = g.focus; if (a.e && !a.e.gone && hypot(a.e.pos.x - P.x, a.e.pos.z - P.z) < 60) return !!this.sai(a, null, 'ja', a.e); for (let k = 0; k < 24; k++) { const w = k * 2.4, m = 26 + (k % 5) * 5, L = g.city.acha(P.x + cos(w) * m, P.z + sin(w) * m, 0.9, 9); if (!L || hypot(L.x - P.x, L.z - P.z) < 14 || g.traffic.visible(L.x, L.y + 1, L.z) || abs(L.y - g.player.pos.y) > 5) continue; if (a.e && !a.e.gone) g.peds.remove(a.e); const e = this.nasce(a, { x: L.x, y: L.y, z: L.z, yaw: w }); return !!this.sai(a, null, 'ja', e); } return false; }
  // Vem-nos buscar de carro (veiculos/buscam.js). Devolve { ok }, ou { t: porque não } ou { k: 'ja' }
  busca(a) {
    const g = this.g, X = g.n.m.taxi, o = this.ocupado() || (X ? X.impede() : ''); if (o) return { t: o }; if (!X || a.leva) return { k: 'nao' }; if ((a.hoje.car || 0) > 1) return { k: 'ja' }; a.hoje.car = (a.hoje.car || 0) + 1; if (a.e && !a.e.gone) { g.peds.remove(a.e); a.e = null; }
    import('../veiculos/buscam.js').then(m => { if (X.impede() || this.d || !this.L.has(a.id)) return; X.c = new m.Busca(X, a); X.fita(true); }).catch(() => this.escreve(a, ['Afinal o carro não pega. Desculpa!'])); return { ok: 1 };
  }
  // Pede boleia pelo telemóvel e espera na berma (mod/boleias.js trata do resto)
  espera(a) {
    const g = this.g, B = g.n.m.boleias, P = g.focus, L = Object.keys(SITIOS).filter(k => PLACES[k]).map(k => [k, hypot(PLACES[k].x - P.x, PLACES[k].z - P.z)]).filter(x => x[1] > 170 && x[1] < 800).sort(() => random() - 0.5); for (const [k] of L.slice(0, 6)) { const K = berma(g, PLACES[k].x, PLACES[k].z), q = K && B.destino(K); if (!q) continue; a.hoje.bol = (a.hoje.bol || 0) + 1; if (a.e && !a.e.gone) { g.peds.remove(a.e); a.e = null; } B.chamada(a.p, K, q); return this.l(a, T.BOLEIA.sim).replace('{sitio}', this.em(k)).replace('{para}', q.para); } return null;
  }

  // Uma linha de quem espera boleia e se cansou (mod/boleias.js)
  recado(p, L) { const a = p.amor && this.L.get(p.amor); if (a) this.escreve(a, L); }

  // ---------- No telemóvel, a lista de quem se conhece (na aplicação «Família») ----------
  app(c, h) {
    const F = this.g.n.m.telemovel, L = [...this.L.values()].filter(a => a.p.sabe || a.num).sort((a, b) => b.fase - a.fase || b.af - a.af); if (!L.length) c.append(el('p', '', 'Ainda ninguém. Procura os corações no mapa, ou dá uma boleia.')); for (const a of L) c.append(F.linha({ t: a.p.nome, d: `${coracoes(a)} · ${T.FASES[a.fase]}`, bola: { nome: a.p.nome, cor: a.cor }, classe: 'curto' }, () => this.ficha(a)));
    const M = this.g.n.m.lojas?.mochila || {}, q = k => (this.saco[k] || 0) + (M[k] || 0), s = T.BANCA.filter(q); if (s.length) { c.append(el('h3', '', 'Para oferecer')); c.append(el('p', '', s.map(k => `${T.PRENDAS[k][0]} × ${q(k)}`).join(' · '))); }
  }
  ficha(a) {
    const g = this.g, F = g.n.m.telemovel, p = a.p; let certo = false; return F.folha({ titulo: p.nome, sub: a.g ? a.g.faz[0].toUpperCase() + a.g.faz.slice(1) + `, ${a.g.anos} anos` : a.bol ? 'Da boleia' : 'Da rua', constroi: (c, h) => {
      const K = el('div', 'amor'), cv = el('canvas'), t = el('div'); cv.width = cv.height = 176; if (LOOKS[p.look]?.a) { retrato(g.n, p.look, p.v, cv, 176); K.append(cv); } t.append(el('b', '', coracoes(a)), el('strong', '', T.FASES[a.fase]), el('small', '', a.enc ? `${a.enc} ${a.enc > 1 ? 'encontros' : 'encontro'}` : 'Ainda não saíram')); K.append(t); c.append(K); if (a.sabe.length && a.g) { const u = el('ul', 'sabe'); for (const i of a.sabe) u.append(el('li', '', a.g.vida[i][1])); c.append(el('h3', '', 'O que já sabes'), u); }
      const o = this.onde(a), s = o && a.z < this.abs && !this.d && this.sitio(a, o); if (a.num) c.append(F.linha({ t: 'Escrever', classe: 'curto' }, () => F.verFio('am:' + a.id))); if (s && a.num) c.append(F.linha({ t: 'Marcar no mapa', d: `Agora está ${this.em(o.k)}`, classe: 'curto' }, () => F.leva(s, p.nome)));
      if (a.fase >= 3) c.append(F.linha({ t: certo ? 'Tens a certeza? Toca outra vez' : a.fase === 5 ? 'Separar-nos' : a.fase === 4 ? 'Acabar o noivado' : 'Acabar o namoro', classe: 'curto' }, () => { if (!certo) { certo = true; h.refaz(); return; } this.acaba(a); h.refaz(); })); else if (!a.g) c.append(F.linha({ t: certo ? 'Tens a certeza? Toca outra vez' : 'Apagar o número', classe: 'curto' }, () => { if (!certo) { certo = true; h.refaz(); return; } this.tira(a); F.fecha(); }));
    } });
  }

  // ---------- Sentar a uma mesa da rua, só ou com quem vem connosco ----------
  senta(c) {
    const g = this.g, n = g.n, d = this.d; if (d && d.ao?.e && (d.fase === 'passeio' || d.fase === 'vai') && (d.ao.d || 0) < 9) { c.ocupada = true; const { x, z } = this.G.cenas.em(c, 0, 3.2); d.solta0(); Object.assign(d, { prog: 'mesa', P: PROG.mesa, q: { x, z, y: c.y, yaw: c.yaw + Math.PI, c } }); d.aponta(); d.fase = 'vai'; return d.faz(); }
    return this.G.jogos.faz('mesa', c, async (S, guiao) => {
      if (!n.paga(900, 'Uma refeição')) return; const C = this.G.cenas, [A] = DOIS, yaw = c.yaw + A[2], lado = C.em(c, -1.25, 2.35), O = C.em(c, 0, 1.3), I = g.input, e = c.o?.find(o => o.oficio === 'mesa')?.e; let gira = 0; S.foco((P, B, dt) => { gira += dt * 0.09; const w = c.yaw + 0.5 + sin(gira) * 0.4; P.set(O.x + sin(w) * 2.6, c.y + 1.6, O.z + cos(w) * 2.6); B.set(O.x, c.y + 0.98, O.z); return 45; }, 1.1);
      await S.anda(lado, yaw, 1.8); guiao.senta = CAD; guiao.pose = POSE.senta; await S.anda(C.em(c, A[0], A[1]), yaw, 1.5); if (e) { e.gesto(POSE.tabuleiro, 5, 'tabuleiro'); S.diz(e, T.MESA.so, 3.4); } await S.seg(2.4); const mesa = n.m.noite.mesa.servida(guiao, { ...C.em(c, -0.21, 1.27), y: c.y + 0.72 }, { n: 5 }); S.limpa.push(mesa.fora); guiao.pose = POSE.mesa; mesa.come(); await S.ate((dt, t) => { g.hud.prompt('<b>E</b> Levantar'); return t > 1 && I.pressed('KeyE') || mesa.fim || t > mesa.dura; }); I.hit.KeyE = 0; mesa.fora(); g.vida.come(45); guiao.pose = 0; guiao.senta = 0; await S.anda(lado, yaw, 1.6);
    });
  }

  // ---------- Os dias passam ----------
  novoDia() {
    const D = this.G.d; for (const a of this.L.values()) { a.hoje = {}; const k = D - a.uf; if (k > 3 && a.af > 0 && a.num) { a.af = max(a.fase >= 3 ? 25 : 0, a.af - (a.fase >= 3 ? 2 : 1)); a.p.rel = a.rel0 = clamp(0.4 + a.af / 40, -1, 3); } }
    const b = this.namoro, s = [...this.L.values()].filter(a => a.num && a !== b && a.af >= 30 && D - a.uf >= 3 && !a.chamou)[0]; this.carta = b && b.z < this.abs ? { a: b, h: rnd(7.5, 11), L: this.g.n.m.familia?.carta(b) || (D - b.uf >= 3 ? T.NAMORO.falta : T.NAMORO.dia) } : s ? { a: s, h: rnd(9, 18), L: T.NAMORO.falta } : null; if (s && this.carta?.a === s) s.chamou = 1;
  }
  update(dt) {
    const g = this.g, D = this.G.d; if (this.frio > 0) this.frio -= dt; if (D !== this.dia) { const primeiro = this.dia === null; this.dia = D; if (!primeiro) this.novoDia(); } /* À tarde volta a haver conversa e prenda: o dia é comprido */ const tarde = g.sky.hour >= 14 ? 1 : 0; if (tarde !== this.tarde) { if (this.tarde === 0) for (const a of this.L.values()) a.hoje.conv = a.hoje.dar = 0; this.tarde = tarde; } const c = this.carta; if (c && g.sky.hour > c.h && !g.missions.run && !g.n.falando && !g.n.act && !this.d) { this.carta = null; if (this.L.has(c.a.id)) { c.a.hoje.hmanha = 1; this.escreve(c.a, c.L); } }
    this.d?.update(dt); this.t -= dt; if (this.t < 0) { this.t = 0.6; this.ronda(); }
  }

  // ---------- Guardar ----------
  guarda() {
    const L = [...this.L.values()].filter(a => a.p.sabe || a.num || a.af > 0).map(a => { const p = a.p, o = { i: a.id, a: round(a.af), f: a.fase, n: a.num ? 1 : 0, e: a.enc, s: a.sabe, q: a.usou, u: round(a.ult), d: a.uf, z: round(a.z), b: a.bol, m: a.mora, k: p.sabe ? 1 : 0, v: p.vezes ? 1 : 0, h: (a.hoje.dar ? 1 : 0) + (a.hoje.conv || 0) * 2 }; if (a.tm?.length) o.t = a.tm.slice(0, 6); if (!a.g) Object.assign(o, { p: [p.nome, p.look, p.v, +(p.escala || 1).toFixed(2), p.f, p.idade, p.feitio], o: a.so ? 1 : 0, c: a.cor }); return o; });
    const s = T.BANCA.map(k => this.saco[k]); return L.length || s.some(Boolean) ? { L, s, x: this.nx } : undefined;
  }
  carrega(o) {
    this.d?.fecha?.(); const F = this.g.n.m.telemovel; for (const a of this.L.values()) F?.gente.delete('am:' + a.id); this.zera(); this.carta = null; T.BANCA.forEach((k, i) => { this.saco[k] = clamp(o?.s?.[i] | 0, 0, 3); }); this.nx = clamp(o?.x | 0, 0, 9999); const num = (x, a, b, d) => (Number.isFinite(x) ? clamp(x, a, b) : d), ids = (L, m) => (Array.isArray(L) ? [...new Set(L.filter(i => Number.isInteger(i) && i >= 0 && i < m))] : []);
    for (const x of Array.isArray(o?.L) ? o.L.slice(0, 20) : []) {
      let a = this.L.get(x?.i); if (!a && T.GENTE[x?.i]?.historia) a = this.nomeada(x.i); if (!a) { const p = x?.p; if (!/^x\d{1,4}$/.test(x?.i) || !Array.isArray(p) || typeof p[0] !== 'string' || !LOOKS[p[1]] || NAO.test(p[1])) continue; a = this.poe(x.i, null, { nome: p[0].slice(0, 20), look: p[1], v: p[2] | 0, escala: num(p[3], 0.85, 1.1, 1), f: p[4] === 'f' ? 'f' : 'm', idade: ['jovem', 'adulto', 'kota'].includes(p[5]) ? p[5] : 'adulto', feitio: typeof p[6] === 'string' ? p[6] : 'alegre', oficio: null, zona: null, tz: 'bairro', rel: 0.4, lembra: {}, saudou: true, sabe: true, vezes: 1, dono: null, visto: -99, humor: 0.1 }, { so: !!x.o, cor: /^#[0-9a-f]{6}$/i.test(x.c) ? x.c : '#4a6aa8' }); }
      const n = a.g ? 4 : 0; Object.assign(a, { af: num(x.a, 0, 100, 0), fase: num(x.f, 0, a.so ? 1 : 5, 0) | 0, num: !!x.n, enc: num(x.e, 0, 999, 0) | 0, sabe: ids(x.s, n), usou: ids(x.q, n), ult: num(x.u, -99, 1e6, -99), uf: num(x.d, 0, 1e5, 5), z: num(x.z, -99, 1e6, -99), bol: num(x.b, 0, 999, 0) | 0, mora: PLACES[x.m] && SITIOS[x.m] ? x.m : a.mora }); a.tm = Array.isArray(x.t) ? x.t.filter(k => typeof k === 'string' && /^[a-z]{2,10}$/.test(k)).slice(0, 6) : []; a.p.sabe = !!x.k || !!x.n; a.p.vezes = x.v ? 1 : 0; a.p.saudou = !!x.v; a.hoje = { dar: x.h & 1, conv: (x.h | 0) >> 1 }; a.p.rel = a.rel0 = clamp(0.4 + a.af / 40, -1, 3); if (a.num) this.contacto(a);
    }
  }
}
