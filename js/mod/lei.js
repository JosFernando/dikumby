// A lei na rua: a micha a quem te deita a mão, as operações stop, a carta, os papéis da viatura, o parque das viaturas
// apreendidas e a cela. As estrelas e as perseguições estão em policia.js; correr, agarrar e algemar, em agentes.js.
import * as THREE from 'three';
import { Vehicle } from '../vehicle.js';
import { Driver } from '../traffic.js';
import { SPECS } from '../carros/modelos.js';
import { nomeDe } from '../marcas.js';
import { POSE } from '../gente/poses.js';
import { GB, col } from '../geo.js';
import { G, R as RAP } from '../physics.js';
import { el } from '../nucleo.js';
import { clamp, fmtKz } from '../util.js';
const { sin, cos, hypot, abs, round, max, min } = Math, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), t1 = V(), t2 = V(), cem = v => Math.max(100, round(v / 100) * 100);
const baralha = L => { const o = [...L]; for (let i = o.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [o[i], o[j]] = [o[j], o[i]]; } return o; };

// Por estrelas: quanto pede quem te apanhou, quantos agentes não se vendem, caução e horas de cela
const MICHA = [0, 1500, 4000, 12000, 30000], RECTO = [0, 0.1, 0.14, 0.3, 0.6, 1], CAUCAO = [0, 1000, 3000, 8000, 18000, 35000], HORAS = [0, 3, 6, 10, 14, 20], EXAME = 4000, MAX_PARQUE = 8;
const ACUSA = ['', 'Desordem na via pública', 'Desobediência e fuga', 'Crime contra pessoas e bens', 'Perigo para a cidade', 'O nome mais procurado de Luanda'];
// Falta: [como o agente a diz, micha, multa com recibo]. Sem documentos não há multa que chegue: ou há micha, ou a viatura fica
const FALTAS = { carta: ['falta a carta de condução', 1000, 4000], docs: ['a viatura não tem documentos', 2500, 0], vel: ['vinhas depressa demais', 800, 2500], vermelho: ['passaste no vermelho', 800, 2500], luzes: ['vens de luzes apagadas', 400, 1200], pneu: ['trazes um pneu em baixo', 500, 1500], copo: ['o balão apitou', 2500, 8000] };
const F = {
  calmo: ['Assim está bem. O que é que se passou?', 'Fizeste bem em parar. Conta lá.', 'Boa. Agora explica-me isto.'],
  acredita: ['Está bem, acredito. Mas não quero ver-te mais hoje.', 'Hum… Vai lá. E juízo.'],
  duvida: ['Essa história não me convence.', 'Já ouvi essa três vezes hoje.'],
  detido: [null, 'Vamos à esquadra. Ou então conversamos aqui.', 'Isto já dá processo. A não ser que haja uma gasosa.', 'Com isto ficas lá uns dias. Eu também tenho família, não é?', 'O comandante quer-te lá hoje. Só se for coisa séria.'],
  nunca: ['Contigo não há conversa. Anda toda a gente à tua procura.', 'Nem pela Marginal toda. Vens connosco.'],
  aceita: ['Eu não te vi, tu não me viste. Some daqui.', 'Assim já nos entendemos. Vai, e devagar.', 'Está bem. Deve ter sido outra pessoa.'],
  recto: ['Guarda esse dinheiro. Nem toda a farda se vende.', 'Micha a mim? Isso também vai para o auto.', 'Dá esse kumbu a quem precisa. Vamos.'],
  desce: ['Também sabes chorar. {k}, e não se fala mais nisso.', 'Está mal… Dá cá {k} e desaparece.'],
  sobe: ['Regatear comigo? Agora são {k}.', 'Isto não é a praça! Por essa, {k}.'],
  resto: ['Só isso? Dá cá, o dia está fraco.', 'É o que há? Então é o que há.'],
  semresto: ['Isso nem para o saldo dá. Andor!'],
  manda: ['Encosta aí! À direita!', 'Pára, pára! Encosta!', 'Operação stop! Encosta à direita!'],
  carro: ['Encosta a viatura à direita!', 'Pára à direita! Polícia!'],
  perto: ['Chega mais à frente!', 'Aqui, ao pé de mim!'],
  tudo: ['Está tudo em ordem.', 'Papéis em dia. Assim é que é.', 'Tudo certo. Quem me dera que fossem todos assim.'],
  calor: ['Está em ordem… mas que calor! Não há uma gasosa?', 'Papéis em dia. E para uma água, não há nada?'],
  seca: ['Está bem. Segue viagem.', 'Era só uma pergunta. Boa viagem.'],
  aviso: ['Desta vez é só o aviso. Trata disso.', 'Hoje estou bem-disposto. Vai, mas compõe isso.'],
  siga: ['Segue. E trata dos papéis.', 'Segue, segue. Não me viste.', 'Vai lá. Amanhã não sei.'],
  recibo: ['O recibo. Com isto ninguém te aborrece.', 'Paga a multa e guarda o recibo.'],
  leva: ['Sem papéis, a viatura fica connosco.', 'Então a viatura fica apreendida.'],
  fura: ['Furou! Furou! Atrás dele!', 'Ei! Volta aqui!'],
  fora: ['Livre. E juízo!', 'A porta é ali. Juízo!', 'Podes ir. Cumprimentos à família.'],
};
// Perguntas do exame: a primeira resposta é a certa
const EXAME_P = [
  ['Em Angola conduz-se por que lado da estrada?', ['Pela direita', 'Pela esquerda', 'Pelo lado que estiver livre']],
  ['Qual é a velocidade máxima dentro das localidades?', ['60 km/h', '90 km/h', '120 km/h']],
  ['O semáforo passa a amarelo e ainda vens longe.', ['Paro antes da linha', 'Acelero para passar', 'Buzino e sigo']],
  ['Vem uma ambulância com sirene atrás de ti.', ['Encosto e deixo passar', 'Vou à frente, a abrir caminho', 'Sigo como vinha']],
  ['Cruzamento sem sinais. Quem passa primeiro?', ['Quem vem da direita', 'Quem tem o carro maior', 'Quem buzinar primeiro']],
  ['Há gente à espera junto à passadeira.', ['Paro e deixo atravessar', 'Buzino para se despacharem', 'Passo antes que atravessem']],
  ['Bebeste na festa. Como voltas para casa?', ['De táxi, ou com quem não bebeu', 'Devagar, pelas ruas de trás', 'A guiar, com o vidro aberto']],
  ['Numa motorizada, quem leva capacete?', ['Quem conduz e quem vai atrás', 'Só quem conduz', 'Só quando chove']],
  ['O telefone toca e vais a conduzir.', ['Encosto primeiro, atendo depois', 'Atendo depressa', 'Mando uma mensagem']],
  ['Chove e quase não se vê.', ['Luzes ligadas e mais devagar', 'Quatro piscas e a mesma velocidade', 'Colo-me ao carro da frente']],
  ['O carro avaria no meio da via.', ['Quatro piscas e triângulo atrás', 'Fico lá dentro à espera', 'Deixo-o e vou-me embora']],
  ['Quem tem de pôr o cinto?', ['Toda a gente, à frente e atrás', 'Só quem conduz', 'Só em viagens longas']],
];

export default class Lei {
  constructor(g) {
    const n = g.n, L = g.city.lei || {}; this.g = g; this.carta = 0; this.chumbou = 0; this.parque = []; this.op = null; this.restos = []; this.guiou = 0; this.prox = rnd(150, 230); this.graca = 0; this.ex = 0; this.tv = 0; this.sinal = null; this.pena = null;
    if (L.escola) n.lugar({ id: 'escola-conducao', ...L.escola, r: 2.4, nome: 'Escola de condução', texto: () => this.carta ? 'Escola de condução' : `Tirar a carta · ${fmtKz(this.custoExame())}`, anel: '#1f9a62', marca: { letra: 'E', cor: '#1f8a58' }, faz: () => this.exame(), dica: { grupo: 'Lei', titulo: 'Escola de condução', txt: 'Cinco perguntas. Com quatro certas, a <b>carta</b> é tua.' } });
    if (L.parque) n.lugar({ id: 'parque-policia', ...L.parque, r: 2.4, nome: 'Viaturas apreendidas', texto: () => this.parque.length ? `Levantar viatura apreendida (${this.parque.length})` : 'Viaturas apreendidas', anel: '#2c5fa8', marca: { letra: 'A', cor: '#2c5fa8', quando: () => this.parque.length > 0 }, faz: () => this.levanta() }); this.onde = L.parque;
    n.dica({ id: 'stop', grupo: 'Lei', titulo: 'Operação stop', txt: 'Encosta à direita e pára. Pedem-te a <b>carta</b> e os <b>documentos</b>. Se arrancares, vêm atrás de ti.' });
    n.dica({ id: 'micha', grupo: 'Lei', titulo: 'A micha', txt: 'Quem te apanhar pode deixar-te ir por dinheiro. Com cinco estrelas, ninguém aceita.' });
    n.dica({ id: 'apreendida', grupo: 'Lei', titulo: 'Viatura apreendida', txt: 'Está no parque da polícia, a letra <b>A</b> do mapa. Paga a multa e é tua outra vez.' });
    this.cela();
  }
  guarda() { return this.carta || this.chumbou || this.parque.length ? { c: this.carta, x: this.chumbou, p: this.parque } : undefined; }
  carrega(o) { this.larga(); this.carta = o?.c ? 1 : 0; this.chumbou = o?.x ? 1 : 0; this.parque = Array.isArray(o?.p) ? o.p.filter(e => e && typeof e.f === 'object' && e.f && Object.hasOwn(SPECS, e.f.t) && Number.isFinite(e.k)).slice(0, MAX_PARQUE).map(e => ({ f: e.f, k: clamp(e.k, 0, 1e6), q: String(e.q || '').slice(0, 60) })) : []; }

  // ---------- Micha a quem te apanhou (chamado por agentes.js, já com as algemas postas) ----------
  // Devolve 'livre' ou 'esquadra'
  async micha(d, e, quantos = 1) {
    const n = this.g.n, S = this.g.stats, lv = clamp(round(d?.mare || 1), 1, 5), calmo = !!d?.calmo, fala = (t, op) => n.conversa('Agente', t, op, { corpo: e, seg: 18 }); n.ensina('micha'); if (lv > 4) { await fala(pick(F.nunca)); return 'esquadra'; }
    /* quem parou e esperou paga menos, pode explicar-se e às vezes sai só com um aviso */ if (calmo && lv === 1 && Math.random() < 0.3) { await fala([pick(F.calmo), pick(F.aviso)]); return 'livre'; }
    let k = cem(MICHA[lv] * (this.g.n.m.fama?.micha ?? 1) * (calmo ? 0.6 : 1) * (1 + 0.35 * (max(1, quantos) - 1)) * rnd(0.85, 1.2)), ja = false, disse = !calmo; const troca = t => t.replace('{k}', fmtKz(k)), op = () => { const m = Math.floor(this.g.player.money); return [{ t: `Dar uma micha · ${fmtKz(k)}`, v: 'micha', ok: n.tem(k) }, !n.tem(k) && m >= k * 0.25 && { t: `«Só tenho isto» · ${fmtKz(m)}`, v: 'resto' }, !ja && n.tem(k * 0.6) && { t: 'Regatear', v: 'regateia' }, !disse && { t: 'Explicar o que se passou', v: 'explica' }, { t: 'Ir para a esquadra', v: 'esquadra' }, calmo && { t: 'Fugir', v: 'foge' }].filter(Boolean); };
    let r = await fala(calmo ? pick(F.calmo) : F.detido[lv], op()); for (;;) {
      if (r === 'foge') return 'foge'; if (r === 'explica') { disse = true; if (Math.random() < (lv === 1 ? 0.5 : 0.3)) { await fala(pick(F.acredita)); return 'livre'; } r = await fala(pick(F.duvida), op()); continue; }
      if (r === 'regateia') { ja = true; const desce = Math.random() < 0.6; k = cem(k * (desce ? 0.65 : 1.25)); r = await fala(troca(pick(desce ? F.desce : F.sobe)), op()); continue; }
      if (r !== 'micha' && r !== 'resto') return 'esquadra'; if (Math.random() < RECTO[lv] * (calmo ? 0.5 : 1)) { S.recusadas = (S.recusadas || 0) + 1; e?.gesto?.(POSE.discute, 2); await fala(pick(F.recto)); return 'esquadra'; }
      if (r === 'resto') { if (Math.random() < 0.4) { await fala(pick(F.semresto)); return 'esquadra'; } k = Math.floor(this.g.player.money); } if (!n.paga(k, 'Micha')) return 'esquadra'; S.michas = (S.michas || 0) + 1; await fala(pick(r === 'resto' ? F.resto : F.aceita)); return 'livre';
    }
  }

  // ---------- Vigiar quem conduz ----------
  get frota() { return this.g.n.m.frota; }
  conduz() { const g = this.g, v = g.player.car; return v && v.driver === 'player' && v.asp && !v.remoto && !v.boat && !v.dead && !v.S.police && !v.S.emerg && !g.police.level && g.police.on && !g.missions.run && !g.n.act && !g.n.falando && !g.cut && !g.dying && !g.rede?.corrida && !g.cable && !v.lock ? v : null; }
  temDocs(v) { return !!(v.meu || v.owned); }
  // De quantas em quantas há operações stop (a regra «stops»): 1 é o costume
  get aperto() { return this.g.comum?.regra('stops') ?? 1; }
  update(dt) {
    const g = this.g; if (g.state !== 'play') return; if (this.passa && g.time - this.passa.t0 > 0.45 && g.input.pressed('KeyE', 'Enter', 'Space', 'M0')) { g.input.hit.KeyE = g.input.hit.M0 = 0; this.passa.f(); } this.limpaRestos(); if (this.op) { this.segue(dt); return; } if (g.n.dentro) return; const v = this.conduz(); if (!v) { this.ex = 0; this.sinal = null; return; } if (v.speed > 4) this.guiou += dt * this.aperto * (g.n.m.contrabando?.naMala(v) ? 1.6 : 1);
    // Só há castigo para o que alguém fardado viu
    this.ex = v.speed > 30 ? this.ex + dt : max(0, this.ex - dt * 2); if ((this.tv -= dt) < 0) { this.tv = 0.25; if (g.time > this.graca) { if (this.ex > 2 && g.police.perto(v.pos, 45)) { this.ex = 0; if (this.carro('vel', v)) return; } if (this.furou(v) && g.police.perto(v.pos, 42) && this.carro('vermelho', v)) return; } }
    if (this.guiou > this.prox && g.time > this.graca) { this.guiou = this.prox - 6; if (Math.random() < 0.3 ? this.carro('rotina', v) : this.posto(v)) { this.guiou = 0; this.prox = g.n.preco('stop', rnd(280, 470)); } }
  }
  // Entrou agora num cruzamento com o vermelho aceso?
  furou(v) { const g = this.g; let s = null; for (const q of g.city.signals) if (abs(q.x - v.pos.x) < q.hx + 1 && abs(q.z - v.pos.z) < q.hz + 1) { s = q; break; } if (s === this.sinal) return false; this.sinal = s; return !!s && v.speed > 5 && g.traffic.light(s.node, abs(v.fwd.x) > abs(v.fwd.z)) === 0; }

  // ---------- Montar a operação ----------
  // Ponto da faixa da direita, sempre em frente, com passeio livre para a viatura e os agentes. null se não houver
  adiante(v, d0, d1) {
    const T = this.g.traffic, R = T.roads, c = this.g.city, E = R.nearestEdge(v.pos.x, v.pos.z); if (!E || E.d > E.e.hw + 3) return null; const l = hypot(E.dx, E.dz) || 1, s = (E.dx * v.fwd.x + E.dz * v.fwd.z) / l; if (abs(s) < 0.6) return null; let e = E.e, de = s > 0 ? e.a : e.b, L = R.lane(e, de, 9), i = 0, m = 1e9, d = 0; L.forEach((p, k) => { const q = hypot(p.x - v.pos.x, p.z - v.pos.z); if (q < m) { m = q; i = k; } });
    for (let k = 0; k < 9 && d < d1; k++) {
      for (; i < L.length; i++) { const p = L[i]; if (i) d += hypot(p.x - L[i - 1].x, p.z - L[i - 1].z); if (d > d1) return null; if (d < d0 || i < 2 || i > L.length - 5) continue; const off = R.offset(e, e.ln - 1), f = e.hw - off, x = p.x - p.dz * (f - 1.1), z = p.z + p.dx * (f - 1.1); if (f > 6 || T.encostado(x - p.dx * 16, z - p.dz * 16, p.dx, p.dz, 34, 1.1) || !T.clear(x, z, 7) || !T.clear(x + p.dx * 12, z + p.dz * 12, 7)) continue; return { x: p.x, y: p.y, z: p.z, dx: p.dx, dz: p.dz, f, e }; }
      const n = R.other(e, de), f = L[L.length - 1]; let b = null; for (const id of c.nodes[n].e) { const q = c.edges[id]; if (q === e) continue; const M = R.lane(q, n, 9); if (M.length < 2) continue; const w = f.dx * M[0].dx + f.dz * M[0].dz; if (w > 0.85 && (!b || w > b.w)) b = { q, M, w }; } if (!b) return null; e = b.q; de = n; L = b.M; i = 0; d += 14;
    } return null;
  }
  // Cabe aqui um carro, sem postes, muros nem outros carros?
  cabe(x, y, z, yaw, S) { return !this.g.phys.world.intersectionWithShape({ x, y: y + 0.95, z }, { x: 0, y: sin(yaw / 2), z: 0, w: cos(yaw / 2) }, this.cx ||= new RAP.Cuboid(S.W / 2 + 0.1, 0.5, S.L / 2 + 0.15), undefined, ((0xffff << 16) | 7) >>> 0); }
  // Ponto da mesma rua atrás de quem conduz, fora da vista, para a patrulha aparecer a sério e não do nada
  atras(v, d0, d1) {
    const T = this.g.traffic, R = T.roads, c = this.g.city, E = R.nearestEdge(v.pos.x, v.pos.z); if (!E || E.d > E.e.hw + 3) return null; const l = hypot(E.dx, E.dz) || 1, s = (E.dx * v.fwd.x + E.dz * v.fwd.z) / l; if (abs(s) < 0.6) return null; let e = E.e, de = s > 0 ? e.a : e.b, n = (e.ln || 1) - 1, L = R.lane(e, de, n), i = 0, m = 1e9, d = 0; L.forEach((p, k) => { const q = hypot(p.x - v.pos.x, p.z - v.pos.z); if (q < m) { m = q; i = k; } });
    for (let k = 0; k < 8; k++) {
      for (; i >= 0; i--) { const p = L[i]; if (i < L.length - 1) d += hypot(p.x - L[i + 1].x, p.z - L[i + 1].z); if (d > d1) return null; if (d < d0 || i > L.length - 4 || T.visible(p.x, p.y, p.z) || !T.clear(p.x, p.z, 7)) continue; return { p, e, from: de, lane: n, i }; }
      const f = L[0]; let b = null; for (const id of c.nodes[de].e) { const q = c.edges[id]; if (q === e) continue; const o = R.other(q, de), M = R.lane(q, o, 9); if (M.length < 4) continue; const u = M[M.length - 1], w = f.dx * u.dx + f.dz * u.dz; if (w > 0.85 && (!b || w > b.w)) b = { q, o, M, w }; } if (!b) return null; e = b.q; de = b.o; n = (e.ln || 1) - 1; L = b.M; i = L.length - 1; d += 14;
    } return null;
  }
  // Agente ou agente de trânsito. ia: vai para e.vai (lista de pontos) e depois fica virado para e.olhar
  agente(look, x, z, yaw) { const g = this.g, e = g.peds.spawn({ pos: V(x, g.city.ground(x, z), z), look, set: { keep: true, officer: true, st: 'idle', yaw, face: false, escala: 1.02 } }); if (!e) return null; e.vai = []; e.ia = () => { const q = e.vai[0]; if (q) { const dx = q.x - e.pos.x, dz = q.z - e.pos.z, d = hypot(dx, dz); if (d < (q.r || 0.35)) { e.vai.shift(); if (!e.vai.length) { const f = e.chegou; e.chegou = null; f?.(); } return { tx: 0, tz: 0, sp: 0 }; } return { tx: dx, tz: dz, sp: min(q.v || 1.7, 0.5 + d * 1.3), k: 8 }; } const o = e.olhar; return { tx: 0, tz: 0, sp: 0, yaw: o ? Math.atan2(o.x - e.pos.x, o.z - e.pos.z) : e.posto ?? e.yaw, k: 5 }; }; return e; }
  patrulha(x, y, z, yaw) { const g = this.g, v = new Vehicle(g, 'policia', '#eceae4', V(x, y + 0.12, z), yaw), d = new Driver(g.traffic, v); d.mode = 'park'; v.driver = d; v.ai = d; v.hazard = true; v.keep = true; return { v, d, bias: 1, veT: 0, lento: 0 }; }
  // Posto fixo: agente de trânsito na berma, colega ao pé da viatura, cones
  posto(v) {
    const g = this.g, q = this.adiante(v, 92, 175); if (!q) return false; const rx = -q.dz, rz = q.dx, yaw = Math.atan2(q.dx, q.dz), S = SPECS.policia, em = (a, s) => ({ x: q.x + q.dx * a + rx * s, z: q.z + q.dz * a + rz * s }), k = [0.75, 0.4, 0].map(p => q.f + p).find(p => { const o = em(13, p); return this.cabe(o.x, max(q.y, g.city.ground(o.x, o.z)), o.z, yaw, S); }) ?? q.f - S.W / 2 - 0.3, C = em(13, k); g.traffic.desocupa(C.x, C.z, 7); const u = this.patrulha(C.x, max(q.y, g.city.ground(C.x, C.z)), C.z, yaw), a = em(0, q.f + 0.5), b = em(13 - S.L / 2 - 1, k + 0.3), A = this.agente(Math.random() < 0.5 ? 'transito' : 'transita', a.x, a.z, yaw + Math.PI), B = this.agente('policia', b.x, b.z, yaw + Math.PI);
    if (!A || !B) { for (const e of [A, B]) if (e) g.peds.remove(e); u.v.remove(); return false; } A.posto = yaw + Math.PI; B.posto = yaw + Math.PI; B.gesto(POSE.olha, 1e9); const cones = []; for (const [w, s] of [[4, q.f - 0.5], [6.6, q.f - 1.6], [9.2, q.f - 2.5]]) { const p = em(w, s), m = new THREE.Mesh(this.geoCone(), g.M.prop); m.position.set(p.x, g.city.ground(p.x, p.z), p.z); m.castShadow = true; g.scene.add(m); cones.push(m); }
    this.op = { tipo: 'posto', motivo: 'rotina', fase: 'longe', t: 0, par: 0, corre: 0, v, u, q, A, B, cones }; g.n.marca('stop', { x: a.x, z: a.z, nome: 'Operação stop', letra: 'S', cor: '#2c5fa8' }); return true;
  }
  geoCone() { return this.gc ||= (() => { const k = new GB(), l = col('#d9531e'), b = col('#eeeae0'); k.box(-0.18, 0, -0.18, 0.18, 0.03, 0.18, l, null, true); k.lathe(0, 0, [[0.14, 0.03], [0.105, 0.24]], 12, l); k.lathe(0, 0, [[0.105, 0.24], [0.075, 0.42]], 12, b); k.lathe(0, 0, [[0.075, 0.42], [0.03, 0.66], [0.001, 0.67]], 12, l); return k.build(); })(); }
  // Carro-patrulha atrás de quem conduz: o que viu, se andar por perto, ou um que aparece lá atrás
  carro(motivo, v) {
    const g = this.g, T = g.traffic, P = g.police; let u = null, m = 60; for (const w of g.vehicles) { const a = w.ai; if (!w.S.police || w.dead || !a || w.driver !== a || a.mode !== 'traffic' || w.keep) continue; const d = w.pos.distanceTo(v.pos); if (d < m) { m = d; u = { v: w, d: a }; } } const C = P.campo(v.pos.x, v.pos.z);
    if (!u) { u = this.surge(v, 34, 85); if (!u) return false; } else { u.d.larga?.(); u.d.gates = []; } this.atica(u, C); this.op = { tipo: 'carro', motivo, fase: 'vem', t: 0, par: 0, corre: 0, v, u, C, ft: 1, veT: 0, los: false, preso: 0, saltos: 0 }; return true;
  }
  // Uma patrulha já embalada na mesma rua, atrás de quem conduz e fora da vista
  surge(v, d0, d1) { const s = this.atras(v, d0, d1), d = s && this.g.traffic.spawn('policia', s); if (!d?.v) return null; const w = max(8, v.speed + 4); d.v.body.setLinvel({ x: s.p.dx * w, y: 0, z: s.p.dz * w }, true); for (const q of d.v.wheels) q.omega = w / d.v.S.R; return { v: d.v, d }; }
  atica(u, C) { Object.assign(u, { bias: 1, veT: 0, lento: 0 }); u.v.siren = true; u.v.keep = true; u.v.tune = 1.12; u.d.mode = 'chase'; u.d.skill = 1.12; u.d.limit = 36; u.d.field = C?.f || null; if (C) this.g.police.segue(u, C); }
  // Ficou presa no trânsito, longe da vista: outra do mesmo turno apanha a rua mais à frente
  rende(o) { const g = this.g, w = o.u.v, p = w.pos; if (g.traffic.visible(p.x, p.y, p.z) && p.distanceTo(g.camera.position) < 150) return; const u = this.surge(o.v, 32, 78); if (!u) return; o.saltos++; o.u.d.larga?.(); w.remove(); o.u = u; o.los = false; o.veT = 0; this.atica(u, o.C); }

  // ---------- Conduzir a operação, fase a fase ----------
  segue(dt) {
    const g = this.g, o = this.op, p = g.player; o.t += dt; if (g.dying || g.missions.run || g.n.act || g.rede?.corrida || g.n.dentro || o.v.removed || o.v.dead || o.u.v.removed || (g.police.level > 0 && o.fase !== 'fala')) { this.larga(); return; } if (o.A?.gone || o.A?.st === 'rag' || o.B?.st === 'rag') { this.larga(); return; } this['f_' + o.fase](dt, o, p.car, o.v);
  }
  // Posto: a que distância está à frente (positivo) ou já ficou para trás, e quanto ao lado
  mede(o) { const P = this.g.focus, q = o.q, x = q.x - P.x, z = q.z - P.z; o.a = x * q.dx + z * q.dz; o.s = abs(x * q.dz - z * q.dx); o.D = hypot(x, z); }
  f_longe(dt, o, c) { this.mede(o); if (o.D > 250 || o.a < -30 || o.t > 100) return this.larga(); if (c === o.v && o.a > 16 && o.a < 58 + c.speed * 0.8 && o.s < 10 && c.fwd.x * o.q.dx + c.fwd.z * o.q.dz > 0.6) this.manda(o); }
  f_vem(dt, o, c, v) { const d = this.persegue(o, dt); if (o.t > 38 || d > 210 && o.saltos > 4 || d > 400 || c !== v) return this.larga(); if (d < 32 && o.los) return this.manda(o); o.preso = d > 60 && (!o.los || o.u.v.speed < v.speed + 1) ? o.preso + dt : max(0, o.preso - dt); if ((o.preso > 3.5 || d > 105) && o.saltos < 6 && (o.sT = (o.sT || 0) - dt) < 0) { o.sT = 0.9; o.preso = 2; this.rende(o); } }
  manda(o) {
    const g = this.g, posto = o.tipo === 'posto'; o.fase = 'manda'; o.t = 0; o.apT = 2.6; g.hud.objective(posto ? 'Operação stop: encosta à direita e pára' : 'A polícia manda parar: encosta à direita', 'Polícia'); g.n.ensina('stop'); if (posto) { o.A.gesto(POSE.manda, 1e9); g.police.ag.apito(o.A); } else g.audio.tone(620, 940, 0.5, 0.06, 'square'); this.diz(o, pick(posto ? F.manda : F.carro)); }
  diz(o, t) { const g = this.g; g.hud.diz('Agente', t); }
  f_manda(dt, o, c, v) {
    const g = this.g, posto = o.tipo === 'posto', d = posto ? (this.mede(o), o.D) : this.persegue(o, dt); if ((o.apT -= dt) < 0) { o.apT = 4; if (posto && d < 60) g.police.ag.apito(o.A); }
    if (c !== v) { if (g.player.pos.distanceTo(v.pos) > 26 || o.t > 60) this.abandona(o); else if ((o.par += dt) > 1 && d < 40) this.chega(o); return; }
    o.par = c.speed < 1 ? o.par + dt : 0; o.corre = c.speed > 7 ? o.corre + dt : max(0, o.corre - dt * 0.5); if (posto ? o.a < -24 && c.speed > 4 : o.corre > 12 || d > 105) return this.foge(o); if (posto && o.a > 75 && c.fwd.x * o.q.dx + c.fwd.z * o.q.dz < 0) return this.larga(); // deu meia-volta antes do posto: não chegou a furar nada
    if (o.par > 0.6 && (posto ? o.a > -26 && o.a < 24 : d < 26)) return this.chega(o); if (o.par > 5) { o.par = 1; this.diz(o, pick(F.perto)); } if (o.t > 70) this.larga();
  }
  // O carro atrás: mantém-se a uns dez metros e encosta quando o outro encosta
  persegue(o, dt) {
    const g = this.g, u = o.u, D = u.d, w = u.v, P = o.v.pos, d = w.pos.distanceTo(P), ps = o.v.speed; if ((o.ft -= dt) < 0) { o.ft = 0.8; o.C = g.police.campo(P.x, P.z, o.C); } D.field = o.C?.f || null; if ((o.veT -= dt) < 0) { o.veT = 0.2; const x = P.x - w.pos.x, y = P.y - w.pos.y, z = P.z - w.pos.z, l = hypot(x, y, z) || 1; o.los = d < 90 && !g.phys.cast(w.pos.x, w.pos.y + 1.2, w.pos.z, x / l, y / l, z / l, max(0.1, l - 1.5), G.RAY_STATIC); }
    if (o.fase !== 'vem' && o.fase !== 'manda') { D.mode = 'park'; return d; } if (o.los && d < 85) { D.mode = 'direct'; D.ram = false; const T = D.target ||= { x: 0, z: 0 }; T.x = P.x; T.z = P.z; D.dv = ps > 2 ? clamp(ps + (d - 12) * 0.4, 3, 36) : clamp((d - 9) * 0.8, 0, 13); } else if (D.mode === 'direct') { D.mode = 'chase'; if (o.C) g.police.segue(u, o.C); } return d;
  }
  // Janela por onde se fala: a do lado do passeio, se lá couber alguém
  janela(v) { const g = this.g; let s = -1; const w = t2.set(-1, 0, 0).applyQuaternion(v.quat); if (g.phys.cast(v.pos.x, v.pos.y + 0.8, v.pos.z, w.x, w.y, w.z, v.S.W / 2 + 0.95, G.RAY_STATIC)) s = 1; return v.world(t1.set(s * (v.S.W / 2 + 0.55), 0, 0.25), V()); }
  chega(o) {
    const g = this.g; o.fase = 'chega'; o.t = 0; g.hud.objective('Espera pelo agente', 'Polícia'); if (o.tipo === 'carro') { const w = o.u.v; o.u.d.mode = 'park'; w.siren = false; w.hazard = true; const p = w.world(t1.set(-(w.S.W / 2 + 0.55), 0, 0.2), V()); o.A = this.agente('policia', p.x, p.z, Math.atan2(w.fwd.x, w.fwd.z)); g.audio.porta?.('carro'); if (!o.A) return this.larga(); } else o.A.gesto(0, 0); }
  f_chega(dt, o, c, v) {
    const g = this.g, e = o.A, a = c === v ? this.janela(v) : g.player.pos, d = hypot(a.x - e.pos.x, a.z - e.pos.z); if (o.tipo === 'carro') o.u.d.mode = 'park'; if (c === v && c.speed > 5 && e.pos.distanceTo(v.pos) > 7) return this.foge(o); if (c !== v && d > 28) return this.abandona(o);
    if (d < (c === v ? 0.75 : 1.5) || (o.t > 12 && d < 7)) { e.vai = []; e.olhar = c === v ? v.pos : g.player.pos; o.fase = 'fala'; o.t = 0; g.hud.objective(''); this.papeis(o).catch(x => { g.n.erro('lei', x); this.larga(); }); return; } const q = e.vai[0] || (e.vai[0] = {}); q.x = a.x; q.z = a.z; q.v = 2.6; q.r = 0.3; if (o.t > 26) this.larga(); }
  f_fala(dt, o) { if (o.tipo === 'carro') o.u.d.mode = 'park'; if (o.t > 150) this.larga(); }
  // Acabou: cada um volta ao seu lugar. O posto fica montado até o jogador se afastar
  f_vai(dt, o) { this.g.hud.objective(''); if (o.tipo === 'posto') { this.mede(o); if (o.D > 120 || o.t > 160) this.larga(); return; } if (o.t > 14 || o.A.gone || o.dentro) this.larga(); }

  // ---------- A conversa à janela ----------
  faltas(o) { const g = this.g, v = o.v, L = []; if (o.motivo === 'vel' || o.motivo === 'vermelho') L.push(o.motivo); if (!this.carta) L.push('carta'); if (!this.temDocs(v)) L.push('docs'); if (g.sky.night > 0.45 && !v.lightsOn) L.push('luzes'); if (v.furos) L.push('pneu'); if (g.n.m.noite?.copos?.grau) L.push('copo'); return L; }
  async papeis(o) {
    const g = this.g, n = g.n, S = g.stats, e = o.A, v = o.v, h = g.sky.hour, L = this.faltas(o), fala = (t, op, seg = 20) => n.conversa('Agente', t, op, { corpo: e, seg }), meu = () => this.op === o; S.stops = (S.stops || 0) + 1; this.graca = g.time + 200 / max(1, this.aperto); const ola = h < 5 || h >= 19 ? 'Boa noite.' : h < 12 ? 'Bom dia.' : 'Boa tarde.', porque = o.motivo === 'vel' ? ' Isto não é o autódromo!' : o.motivo === 'vermelho' ? ' O vermelho é para toda a gente.' : '';
    let r = await fala(`${ola}${porque} Carta e documentos da viatura, se faz favor.`, [{ t: L.includes('carta') && L.includes('docs') ? 'Procurar no porta-luvas' : 'Mostrar os papéis', v: 1 }, { t: 'Arrancar!', v: 'foge' }]); if (!meu()) return; if (r === 'foge') return this.foge(o); if (r === null && (g.player.car !== v || v.speed > 4)) return this.foge(o); e.gesto(POSE.le, 2.6); await n.espera(1.1); if (!meu()) return; if (L.includes('copo')) { await fala('Que cheiro é este? Sopra aqui no balão.', [{ t: 'Soprar', v: 1 }]); if (!meu()) return; g.audio.burst?.(1.1, 700, 420, 0.08, 'bandpass', 0.6); await n.espera(1.2); if (!meu()) return; g.audio.tone?.(1180, 1180, 0.4, 0.12, 'square'); }
    if (n.m.contrabando?.naMala(v)) { const z = await n.m.contrabando.revista(o, fala, meu); if (!meu()) return; if (z === 'foge') return this.foge(o); if (z === 'apanhado') return this.acabou(o); }
    if (!L.length) { // tudo em ordem; de vez em quando pedem na mesma
      if (Math.random() < 0.25) { r = await fala(pick(F.calor), [{ t: 'Dar para a gasosa', v: 1, preco: 500 }, { t: '«Hoje não, chefe. Boa tarde.»', v: 2 }, { t: 'Pedir o número do agente', v: 3 }]); if (!meu()) return; if (r === 1) S.michas = (S.michas || 0) + 1; await fala(r === 1 ? 'Assim dá gosto. Boa viagem!' : r === 3 ? 'O número? Era brincadeira… Boa viagem!' : pick(F.seca)); } else await fala(`${pick(F.tudo)} Boa viagem!`); return meu() && this.acabou(o); }
    const grave = L.includes('carta') || L.includes('docs'), soma = k => L.reduce((s, q) => s + FALTAS[q][k], 0), dizer = L.map(q => FALTAS[q][0]), lista = dizer.length > 1 ? dizer.slice(0, -1).join(', ') + ' e ' + dizer[dizer.length - 1] : dizer[0], multa = L.includes('docs') ? 0 : soma(2); let k = cem(soma(1) * (n.m.fama?.micha ?? 1) * rnd(0.85, 1.2)), ja = false, recto = false;
    const op = () => [!recto && { t: `Dar uma micha · ${fmtKz(k)}`, v: 'micha', ok: n.tem(k) }, multa > 0 && { t: `Pagar a multa com recibo · ${fmtKz(multa)}`, v: 'multa', ok: n.tem(multa) }, !recto && !ja && n.tem(k * 0.6) && { t: 'Regatear', v: 'regateia' }, { t: grave ? 'Entregar a viatura' : '«Não tenho kumbu, chefe»', v: 'sem' }, { t: 'Arrancar!', v: 'foge' }].filter(Boolean);
    r = await fala(`É assim: ${lista}. ${multa ? 'Isto dá multa' : 'Assim a viatura não sai daqui'}… ou conversamos.`, op()); for (;;) {
      if (!meu()) return; if (r === 'foge') return this.foge(o); if (r === 'regateia') { ja = true; const desce = Math.random() < 0.6; k = cem(k * (desce ? 0.65 : 1.25)); r = await fala(pick(desce ? F.desce : F.sobe).replace('{k}', fmtKz(k)), op()); continue; }
      if (r === 'micha') { if (Math.random() < 0.12) { recto = true; S.recusadas = (S.recusadas || 0) + 1; r = await fala(pick(F.recto), op()); continue; } if (!n.paga(k, 'Micha')) { r = 'sem'; continue; } S.michas = (S.michas || 0) + 1; await fala(pick(F.siga)); break; }
      if (r === 'multa') { if (!n.paga(multa, 'Multa')) { r = 'sem'; continue; } S.multas = (S.multas || 0) + 1; this.graca = g.time + 420; await fala(pick(F.recibo)); break; }
      if (!grave && Math.random() < 0.6) { await fala(pick(F.aviso)); break; } return this.apreende(o, L);
    } if (meu()) { this.acabou(o); if (!this.carta) g.hud.toast('A carta tira-se na escola de condução: no mapa é um volante'); }
  }
  acabou(o) { const g = this.g, e = o.A; o.fase = 'vai'; o.t = 0; g.hud.objective(''); g.save(); e.olhar = null; if (o.tipo === 'posto') { const q = o.q; e.vai = [{ x: q.x - q.dz * (q.f + 0.5), z: q.z + q.dx * (q.f + 0.5), v: 1.8 }]; e.chegou = () => e.gesto(POSE.siga, 6); g.n.marca('stop'); } else this.entraNa(e, o.u.v, -1, () => { o.dentro = true; }); }
  // Manda alguém dar a volta ao carro e entrar por uma porta (s: 1 lado de quem conduz, -1 o outro)
  entraNa(e, v, s, f) {
    const g = this.g, W = v.S.W / 2 + 0.6, H = v.S.L / 2 + 0.7, l = v.local(e.pos, t2), de = l.x < 0 ? -1 : 1, P = (x, z) => { const p = v.world(t1.set(x, 0, z), V()); return { x: p.x, z: p.z, v: 2.2, r: 0.45 }; }; e.olhar = null; e.larga(); e.vai = de === s || abs(l.z) > H ? [P(s * W, 0.2)] : [P(de * (W + 0.1), H), P(s * (W + 0.1), H), P(s * W, 0.2)]; let feito = false; const entra = () => { if (feito || e.gone) return; feito = true; g.audio.porta?.('carro'); g.peds.remove(e); f?.(); }; e.chegou = entra; g.n.daqui(9, entra); }

  // ---------- Fins da operação ----------
  foge(o) {
    const g = this.g; if (this.op !== o) return; if (o.tipo === 'posto') { o.A.gesto(POSE.aponta, 3); g.police.ag.apito(o.A); if (o.B && !o.B.gone) { g.peds.remove(o.B); o.B = null; } } else if (o.A && !o.A.gone) { g.peds.remove(o.A); o.A = null; } this.diz(o, pick(F.fura)); g.audio.porta?.('carro'); const u = o.u; u.v.hazard = false; u.v.siren = true; u.v.keep = false; u.d.skill = 1.08; u.d.limit = 29; o.u = null; this.larga(); g.police.crime(0.7, 'Furaste a operação stop', true); g.police.units.push(u); this.graca = g.time + 300; g.stats.furou = (g.stats.furou || 0) + 1; }
  // Deixou o carro e foi-se embora a pé: a viatura fica com eles
  abandona(o) { const g = this.g; if (o.fase === 'manda' && o.tipo === 'carro') { const w = o.u.v, p = w.world(t1.set(-(w.S.W / 2 + 0.55), 0, 0.2), V()); o.A = this.agente('policia', p.x, p.z, 0); } if (!o.A) return this.larga(); g.hud.toast('Deixaste a viatura com a polícia', 'alerta'); this.reboca(o, ['abandono']); }
  async apreende(o, L) { const g = this.g, n = g.n, v = o.v; await n.conversa('Agente', [pick(F.leva), this.temDocs(v) ? 'Está no parque da polícia. Paga a multa e levanta-a.' : 'E eu nem perguntei de quem ela é.'], null, { corpo: o.A }); if (this.op !== o) return; if (g.player.car === v) g.player.exit(); this.reboca(o, L); }
  // A viatura sai dali com um agente ao volante. As do jogador ficam no parque, à espera da multa
  reboca(o, L) {
    const g = this.g, n = g.n, v = o.v, M = this.frota; g.hud.objective(''); if (v.meu || v.owned) { const f = v.meu ? M?.tira(v) : M?.ficha(v); if (f) { this.parque.push({ f, k: cem(3000 + (M?.valor(f) || 0) * 0.012), q: L.includes('carta') ? 'Condução sem carta' : L.includes('abandono') ? 'Abandonada na operação stop' : 'Multa por pagar' }); if (this.parque.length > MAX_PARQUE) this.parque.shift(); n.ensina('apreendida'); } }
    g.stats.apreendidas = (g.stats.apreendidas || 0) + 1; g.hud.toast('A viatura foi apreendida', 'alerta'); g.audio.fail?.(); v.lock = 'Viatura apreendida'; v.keep = true; const quem = o.B && !o.B.gone ? o.B : o.A; if (quem === o.B) o.B = null; else o.A = null; const u = o.u; o.u = null; g.save();
    this.entraNa(quem, v, 1, () => { if (v.removed) return; const d = new Driver(g.traffic, v); v.driver = d; v.ai = d; v.abandoned = false; v.hazard = false; g.police.transito({ v, d }); d.limit = 12; this.restos.push({ v }); }); this.op = null; n.marca('stop'); this.graca = g.time + 260; this.deixa(o, u); }
  // Os agentes que sobram voltam ao carro ou seguem a pé; a viatura deles volta ao trânsito; os cones saem quando ninguém vê
  deixa(o, u) {
    const g = this.g; for (const m of o.cones || []) this.restos.push({ m }); const parte = () => { if (!u || u.v.removed || u.v.driver !== u.d) return; u.v.hazard = u.v.siren = u.v.keep = false; g.police.transito(u); }, L = [o.A, o.B].filter(e => e && !e.gone); if (!u) { for (const e of L) this.dispensa(e); return; } let falta = L.length; if (!falta) { g.n.daqui(2, parte); return; }
    for (const e of L) { if (e.st === 'rag' || e.st === 'ergue') { this.dispensa(e); if (!--falta) parte(); continue; } if (e.pos.distanceTo(u.v.pos) > 60) { g.peds.remove(e); if (!--falta) parte(); continue; } this.entraNa(e, u.v, e === o.A ? -1 : 1, () => { if (!--falta) parte(); }); } }
  dispensa(e) { e.keep = false; e.officer = false; e.ia = null; e.olhar = null; e.larga?.(); if (e.st === 'idle') this.g.peds.volta(e); }
  larga() { const o = this.op; if (!o) return; this.op = null; const g = this.g; g.n.marca('stop'); if (!g.missions.run) g.hud.objective(''); this.deixa(o, o.u); }
  limpaRestos() { const g = this.g, P = g.focus; for (let i = this.restos.length - 1; i >= 0; i--) { const r = this.restos[i]; if (r.m) { if (hypot(r.m.position.x - P.x, r.m.position.z - P.z) > 85) { g.scene.remove(r.m); this.restos.splice(i, 1); } } else if (r.v.removed || r.v.pos.distanceTo(P) > 110) { if (!r.v.removed) { r.v.ai?.larga?.(); r.v.remove(); } this.restos.splice(i, 1); } } }

  // ---------- Escola de condução e parque das viaturas apreendidas ----------
  custoExame() { return this.chumbou ? EXAME / 2 : EXAME; }
  regras() { return this.g.n.painel({ titulo: 'Código para levar na cabeça', sub: 'O que sai no exame', constroi: c => { for (const [q, o] of EXAME_P) { const p = el('p'); p.append(el('strong', '', q), el('br'), o[0] + '.'); c.append(p); } } }); }
  async exame() {
    const g = this.g, n = g.n, Q = 'Instrutor Zeca', C = this.custoExame(); if (this.carta) { const [q, o] = pick(EXAME_P); await n.conversa(Q, ['Já tens a carta. Mas recordar é viver.', `${q} ${o[0]}.`]); return; }
    const r = await n.conversa(Q, ['Cinco perguntas. Com quatro certas, tens a carta.', this.chumbou ? 'A segunda tentativa é a metade.' : 'Se não souberes, estuda primeiro. É de graça.'], [{ t: 'Fazer o exame', v: 1, preco: C }, { t: 'Estudar o código', v: 2 }, { t: 'Agora não', v: 0 }], { seg: 40 }); if (r === 2) { this.regras(); return; } if (r !== 1) return;
    let certas = 0; const L = baralha(EXAME_P).slice(0, 5); for (const [i, [q, o]] of L.entries()) { const a = await n.conversa(Q, `${i + 1}. ${q}`, baralha(o.map((t, v) => ({ t, v }))), { seg: 45 }); if (a === null) { g.hud.toast('O exame ficou a meio', 'alerta'); return; } if (a === 0) { certas++; g.audio.ui(1); g.hud.toast('Certo', 'bom'); } else { g.audio.ui(2); g.hud.toast(`Errado. ${o[0]}.`, 'alerta'); } }
    if (certas < 4) { this.chumbou = 1; await n.conversa(Q, `Acertaste ${certas}. Estuda e volta, que fica por metade.`); g.save(); return; } this.carta = 1; g.stats.carta = 1; g.audio.success(); g.hud.banner('Carta na mão', certas === 5 ? 'Cinco em cinco!' : 'Já podes conduzir sem medo', 'bom'); n.avisa('carta'); g.save();
  }
  levanta() {
    const g = this.g, n = g.n; if (!this.parque.length) return n.conversa('Agente de serviço', 'Não há aqui nenhuma viatura tua. Que continue assim.');
    return n.menu({ titulo: 'Viaturas apreendidas', sub: 'Pagas a multa e o reboque, e é tua outra vez', itens: () => this.parque.map(e => ({ nome: nomeDe(e.f.t), desc: [e.f.m, e.q].filter(Boolean).join(' · '), preco: e.k, faz: () => this.devolve(e) })) }); }
  devolve(e) { const g = this.g, M = this.frota, i = this.parque.indexOf(e), P = i >= 0 && M && M.minhas.length < 12 && M.lugarLivre(SPECS[e.f.t], this.onde || g.focus, 4, 80), v = P && M.deFicha(e.f, P); if (!v) { g.player.money += e.k; g.hud.toast(M?.minhas.length >= 12 ? 'Já não tens onde guardar mais viaturas' : 'Não há sítio livre na rua. Tenta daqui a pouco', 'alerta'); return; } M.minhas.push(M.regista(v)); this.parque.splice(i, 1); g.n.avisa('ganhouCarro', v); g.hud.banner('Viatura devolvida', `${nomeDe(e.f.t)} · está ali na rua`, 'bom'); g.audio.success(); g.save(); }

  // ---------- A cela: ser levado, cumprir ou pagar, e sair pelo portão ----------
  recebe(d) { if (!this.g.city.prisao || this.pena) return false; this.prende(d || {}).catch(e => { this.g.n.erro('cela', e); this.solta(); }); return true; }
  // Um plano de câmara: f(camara, 0..1, segundos). Carregar em E passa à frente
  plano(seg, f) { const g = this.g, n = g.n; let t = 0; n.vista = (c, dt) => { t += dt; f(c, clamp(t / seg, 0, 1), t); }; return new Promise(r => { const fim = () => { if (!r) return; const q = r; r = null; pára(); this.passa = null; q(); }, pára = n.daqui(seg, fim); this.passa = { t0: g.time, f: fim }; }); }
  // Câmara à volta de um ponto, sem atravessar paredes
  roda(c, P, a, r, h, alvo = 1.15) { const g = this.g, x = sin(a) * r, z = cos(a) * r, y = h - alvo, l = hypot(x, y, z), k = g.phys.cast(P.x, P.y + alvo, P.z, x / l, y / l, z / l, l, G.RAY_STATIC), s = k ? max(0.25, (k.timeOfImpact - 0.25) / l) : 1; c.position.set(P.x + x * s, P.y + alvo + y * s, P.z + z * s); c.lookAt(P.x, P.y + alvo, P.z); }
  async prende(d) {
    const g = this.g, n = g.n, p = g.player, lv = clamp(round(d.mare || 1), 1, 5), dorme = s => new Promise(r => setTimeout(r, s * 1000)); this.larga(); this.pena = { lv, k: CAUCAO[lv], h: HORAS[lv], vez: 0 }; g.dying = true; n.fechaTudo(); n.acaba('fim'); g.missions.fail('Foste dentro'); g.audio.fail(); g.hud.banner('Foste dentro', ACUSA[lv], 'mau'); g.stats.presa = (g.stats.presa || 0) + 1;
    // As algemas, vistas de perto; depois o carro que te leva
    const a0 = p.yaw + (Math.random() < 0.5 ? 0.6 : -0.6), P = p.pos.clone(); await this.plano(3.2, (c, k) => this.roda(c, p.pos, a0 + k * 0.6, 4.2 - k * 0.9, 1.9 - k * 0.2)); g.fade(1); await dorme(0.5); this.semCarro(p); if (p.b.rag) p.b.endRagdoll(); p.st = 'foot'; p.body = null; g.police.clearAll(); p.health = 100; p.dmg = 0; await this.partida(P, p); g.fade(1); await dorme(0.5); n.vista = null; g.cut = false; g.dying = false; p.b.root.visible = true; p.preso = false;
    if (!await n.entra('cela', { calado: true })) return this.solta(); g.hud.zona('Comarca da Terra Vermelha', 'Cela 4'); await n.espera(1.2); if (this.pena) this.carcereiro();
  }
  semCarro(p) { const c = p.car; if (!c) return; if (c.leva) c.leva = null; else if (!c.remoto) { c.driver = null; c.abandoned = true; c.ctl.throttle = 0; c.ctl.hand = 1; } p.car = null; }
  // O carro-patrulha arranca com a sirene, visto da berma. Longe das estradas salta-se esta parte
  async partida(P, p) {
    const g = this.g, T = g.traffic, R = T.roads, E = R.nearestEdge(P.x, P.z); if (!E || E.d > 45) return; const L = R.lane(E.e, E.e.a, 0); let i = 0, m = 1e9; L.forEach((q, k) => { const d = hypot(q.x - P.x, q.z - P.z); if (d < m) { m = d; i = k; } }); i = clamp(i, 0, max(0, L.length - 6)); const q = L[i]; if (!q) return; T.desocupa(q.x, q.z, 9); if (!T.clear(q.x, q.z, 5)) return;
    const d = T.spawn('policia', { p: q, e: E.e, from: E.e.a, lane: 0, i }), v = d.v; v.siren = true; v.keep = true; v.body.setLinvel({ x: q.dx * 2, y: 0, z: q.dz * 2 }, true); p.b.root.visible = false; const f = E.e.hw - R.offset(E.e, 0) + 1.2, C = V(q.x + q.dx * 9 - q.dz * f, q.y + 1.5, q.z + q.dz * 9 + q.dx * f); g.fade(0); await this.plano(3, c => { c.position.copy(C); c.lookAt(v.rp.x, v.rp.y + 0.8, v.rp.z); }); v.keep = false; v.siren = false; v.remove(); }
  cela() {
    this.g.n.interior({ id: 'cela', nome: 'Comarca da Terra Vermelha', legenda: 'Cela 4', tam: [6.4, 7, 3], cores: { chao: '#6e6a62', parede: '#9aa08f', tecto: '#8b8b84' }, pisos: { chao: 'liso', parede: 'bloco' }, luz: [0.2, 0.2, 0.21], entra: s => { const p = this.g.player, q = s.mundo(-1.2, 0.06, -0.9); this.g.n.tira('sair:cela'); p.place(q.x, q.y, q.z, 0); p.cam.t = null; }, constroi: k => {
      const fe = '#3c4246', be = '#8f8b82'; for (let x = -3.1; x <= 3.11; x += 0.155) k.cilindro(x, 0, 1.2, 0.016, 2.7, fe, { solido: false, lados: 6 }); for (const y of [0.05, 1.1, 2.1, 2.7]) k.caixa(0, y, 1.2, 6.4, 0.05, 0.05, fe, { solido: false }); k.solido(0, 0, 1.2, 6.4, 3, 0.12); k.caixa(1.6, 0.02, 1.2, 0.09, 2.7, 0.09, fe, { solido: false }); k.caixa(0.5, 0.02, 1.2, 0.09, 2.7, 0.09, fe, { solido: false }); k.caixa(0.62, 0.95, 1.26, 0.16, 0.24, 0.06, '#6f6a58', { solido: false });
      // Tarimbas de cimento, balde, janela alta com grades e o que os outros escreveram na parede
      for (const y of [0, 1.35]) { k.caixa(-2.65, y ? y : 0, -2.3, 1.05, y ? 0.12 : 0.45, 2.1, be, { solido: !y }); k.caixa(-2.65, y ? 1.47 : 0.45, -2.3, 0.95, 0.09, 2, y ? '#58707a' : '#6b5a44', { solido: false }); } k.solido(-2.65, 1.35, -2.3, 1.05, 0.2, 2.1); k.caixa(2.55, 0, -1.6, 0.6, 0.46, 2.6, be); for (const z of [-2.4, -1.6, -0.8]) k.assento(2.42, z, -Math.PI / 2, 0.46); for (const z of [-2.8, -1.9]) k.assento(-2.3, z, Math.PI / 2, 0.53); k.cilindro(2.75, 0, -3.1, 0.17, 0.32, '#4d6f88', { lados: 12 });
      k.neon(0.6, 2.05, -3.49, 0.9, 0.5, 0.02, '#9db8c9', 1.1); for (let x = 0.24; x < 1; x += 0.18) k.caixa(x, 2.05, -3.46, 0.03, 0.5, 0.03, fe, { solido: false }); k.neon(-0.6, 2.9, 2.4, 0.9, 0.05, 0.14, '#e8f2f0', 2.4); k.foco(-0.6, 2.7, 2.3, 7, '#dfe9e6', 1.1); k.foco(0.6, 2.2, -2.9, 4, '#8fb2cf', 0.55);
      k.quadro(-0.7, 1.5, -3.485, 0, 1.5, 0.9, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(40,38,32,.75)'; c.lineWidth = h * 0.02; for (let l = 0; l < 2; l++) for (let q = 0; q < 4; q++) { const x = w * (0.08 + q * 0.22), y = h * (0.12 + l * 0.3); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x + i * w * 0.03, y); c.lineTo(x + i * w * 0.03 + 2, y + h * 0.2); c.stroke(); } c.beginPath(); c.moveTo(x - w * 0.01, y + h * 0.17); c.lineTo(x + w * 0.11, y + h * 0.03); c.stroke(); } c.fillStyle = 'rgba(40,38,32,.8)'; c.font = `${h * 0.13}px "Patrick Hand",cursive`; c.fillText('mãe, amanhã saio', w * 0.08, h * 0.88); });
      k.pessoa({ x: 2.3, z: -1.4, yaw: -Math.PI / 2, look: 'kotaj', variante: 1, senta: 0.46, nome: 'Kota Firmino', quando: () => !!this.pena, texto: 'Falar com o Kota Firmino', faz: e => this.g.n.conversa('Kota Firmino', pick([['Estou aqui por causa de um cabrito. O cabrito está solto.'], ['As estrelas apagam-se. Com uma ou duas, espera num beco.'], ['Com cinco estrelas, nem o dinheiro te salva.'], ['Lá fora pedem carta, documentos e paciência.']]), null, { corpo: e }) });
      k.pessoa({ x: -1.5, z: -2.6, yaw: 0.5, look: 'uni2', nome: 'Dji Ligeiro', quando: () => !!this.pena, texto: 'Falar com o Dji Ligeiro', faz: e => this.g.n.conversa('Dji Ligeiro', pick([['Furei uma operação stop. Fui longe: até à esquina.'], ['Antes de apanhar um carro, vê se há agentes. Foi aí que falhei.'], ['Quando sair, vou tirar a carta. Juro. Outra vez.']]), null, { corpo: e }) });
      k.pessoa({ x: 0.2, z: 2.1, yaw: Math.PI, look: 'policia', nome: 'Carcereiro', olha: true, r: 0.1 }); k.lugar({ id: 'grades', x: 0.4, z: 0.75, r: 1.5, texto: 'Falar com o carcereiro', quando: () => !!this.pena, faz: () => this.carcereiro() }); k.caixa(2.3, 0, 2.6, 1.2, 0.76, 0.6, '#5b4a35', { tipo: 'madeira' }); k.caixa(2.3, 0.76, 2.6, 0.32, 0.02, 0.24, '#e9e4d8', { solido: false });
    } });
  }
  async carcereiro() {
    const g = this.g, n = g.n, C = this.pena, s = n.dentro; if (!C || n.falando || s?.id !== 'cela') return; const e = s.gente.find(q => q.dono?.nome === 'Carcereiro'), fala = (t, op) => n.conversa('Carcereiro', t, op, { corpo: e, seg: 60 }), k2 = cem(C.k * 0.6), ate = (Math.floor(g.sky.hour) + C.h) % 24;
    const r = await fala(C.vez++ ? 'Então? Já pensaste?' : [`${n.nome()}. ${ACUSA[C.lv]}.`, `A caução é ${fmtKz(C.k)}. Ou ficas ${C.h} horas e sais às ${ate}h.`], [{ t: `Pagar a caução · ${fmtKz(C.k)}`, v: 'paga', ok: n.tem(C.k) }, { t: `Cumprir ${C.h} horas`, v: 'espera' }, !C.beto && { t: 'Telefonar ao Tio Beto', v: 'beto' }, C.lv < 4 && !C.nega && { t: `Micha ao carcereiro · ${fmtKz(k2)}`, v: 'micha', ok: n.tem(k2) }].filter(Boolean)); if (this.pena !== C) return;
    if (r === 'beto') { C.beto = 1; const paga = Math.random() < 0.6; if (paga) C.k = cem(C.k / 2); await n.conversa('Tio Beto', paga ? ['Outra vez?! Eu não sou banco.', 'Mando metade. E hoje jantas cá em casa.'] : ['Outra vez?! Fica aí a pensar na vida.', 'Amanhã falamos. E come.']); if (this.pena === C) this.carcereiro(); return; }
    if (r === 'micha') { if (Math.random() < RECTO[C.lv] + 0.1) { C.nega = 1; await fala(pick(F.recto)); if (this.pena === C) this.carcereiro(); return; } if (!n.paga(k2, 'Micha')) return; g.stats.michas = (g.stats.michas || 0) + 1; await fala('A porta ficou mal fechada, que chatice. Anda!'); return this.solta(1); }
    if (r === 'paga') { if (!n.paga(C.k, 'Caução')) return; await fala(pick(F.fora)); return this.solta(1); } if (r === 'espera') { await fala('Então deita-te. O tempo passa na mesma.'); return this.solta(C.h); } // sem resposta: fica a falar com quem quiser e volta às grades quando se decidir
  }
  // Sempre pelo portão, à vista
  async solta(h = 0) {
    const g = this.g, n = g.n, p = g.player, pr = g.city.prisao; if (!this.pena) return; this.pena = null; const dorme = s => new Promise(r => setTimeout(r, s * 1000)); try {
      g.fade(1); g.audio.porta?.('ferro'); await dorme(0.5); if (h) g.sky.avanca(h); p.health = 100; p.dmg = 0; const [x, z] = pr.dentro, y = g.city.ground(x, z) + 0.05, C = V(pr.portao[0] + 4.6, y + 1.7, pr.portao[1] + 6.5), olha = c => { c.position.copy(C); c.lookAt(p.pos.x, p.pos.y + 1.1, p.pos.z); }; n.vista = olha;
      if (n.dentro) await n.sai({ x, y, z, yaw: 0 }); else { p.place(x, y, z, 0); g.fade(0); } g.focus.copy(p.pos); g.dying = false; g.hud.banner('Cá fora outra vez', h > 1 ? `Passaram ${h} horas` : 'Respira fundo', 'bom'); const I = g.input;
      p.guia = dt => { const a = [I.moveX, I.moveY, I.run, I.jump, I.aim]; I.moveX = 0; I.moveY = 0.55; I.run = I.jump = I.aim = false; p.cam.yaw = 0; p.anda(dt, false); [I.moveX, I.moveY, I.run, I.jump, I.aim] = a; }; await this.plano(5.6, olha);
    } finally { p.guia = null; n.vista = null; g.dying = false; g.cut = false; p.preso = false; p.b.root.visible = true; p.cam.t = null; this.guiou = 0; g.fade(0); g.save(); n.avisa('solto', h); }
  }
}

export function constroi(c) {
  c.lei = {}; const a = c.fachada({ perto: 'mutamba', larg: 7, alt: 3 }), b = c.fachada({ perto: 'saopaulo|mercado', larg: 7, alt: 3 });
  if (a) { c.portaria(a, { letreiro: 'ESCOLA DE CONDUÇÃO BOA VIA', fundo: '#1f6f4a', cor: '#ffffff', montra: true, toldo: '#1f6f4a' }); c.lei.escola = a.frente; } if (b) { c.portaria(b, { letreiro: 'TRÂNSITO · VIATURAS APREENDIDAS', fundo: '#24406b', cor: '#ffffff', porta: '#24406b' }); c.lei.parque = b.frente; }
}
