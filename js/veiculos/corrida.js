// Uma viagem de táxi do princípio ao fim: procura → vem → espera → senta → (escolhe) → vai → chega → saiu → fim.
// Serve às aplicações do telemóvel, ao táxi azul e branco que se chama na rua e ao candongueiro da paragem. Quem conduz é um
// condutor do trânsito como os outros (rumo.js diz-lhe o caminho); a pessoa vai lá dentro (passageiro.js), vê a rua e conversa.
import * as THREE from 'three';
import { Vehicle, enche } from '../vehicle.js';
import { APPS, nomeDe } from '../marcas.js';
import { nomeCor } from '../stand/papeis.js';
import { NOMES_ELA as ELA, NOMES_ELE } from '../perfil/quem.js';
import { coresDe } from '../carros/modelos.js';
import { condutor } from '../carros/sentado.js';
import { zona } from '../bairros.js';
import { Rumo } from './rumo.js';
import { Passageiro, desce, lugarDe } from './passageiro.js';
import { clamp, fmtKz } from '../util.js';
const { hypot, max, min, round, random, atan2 } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = a => a[(random() * a.length) | 0], rnd = (a, b) => a + random() * (b - a);
export const ANDA = 6; // m/s, a média de uma viagem na cidade: dá os minutos que se mostram
const NOMES_ELA = ELA.filter(t => t !== 'Kiala'), HOMENS = ['func6', 'jov5', 'kotaj', 'func1', 'jov8'], MULHERES = ['func4', 'jov1', 'jov3', 'func5'], LETRAS = 'ABCDFGJLMNPQSTV';
export const saudacao = h => (h < 12 ? 'Bom dia' : h < 18.4 ? 'Boa tarde' : 'Boa noite');
export const minutos = m => { const k = max(1, round(m / ANDA / 60)); return `${k} min`; };

// ---------- O que diz quem conduz ----------
const FALA = {
  entra: ['Cinto, faz favor. Hoje há controlo.', 'Porta bem fechada? Então bora.', 'A música escolhes tu.', 'Ar condicionado? É o vidro aberto.'],
  estrada: ['Conheço um atalho. Tem é muitos buracos.', 'O mapa diz três minutos. O mapa não conhece Luanda.', 'Aquele tirou a carta na farmácia!', 'Já levei um noivo a fugir do casamento.', 'Dizem que Luanda dorme. Quem disse?', 'Buraco à esquerda, buraco à direita. Vou pelo meio.', 'Quem buzina primeiro tem razão.', 'Vejo a cidade toda e ainda me pagam.', 'Se paro para comer, a minha mãe liga.', 'Já levei três galinhas e um colchão.', 'No meu tempo, esta rua era só areia.', 'Aquela zungueira tem mais clientes do que uma loja.'],
  chuva: ['Olha a água. Isto ainda anda a remo.', 'Com chuva, cada buraco é uma piscina.', 'Quando chove, até o semáforo tem medo.'],
  noite: ['À noite anda-se melhor. Não se vêem é os buracos.', 'A esta hora, a cidade é de quem dança.', 'Carro com um farol só conta por mota.'],
  ponta: ['Hora de ponta. Não olhes para o relógio.', 'Isto não é trânsito, é estacionamento.', 'A pé já lá estávamos. Mas não havia rádio.'],
  parado: ['Tudo parado. Avariou alguém, de certeza.', 'Se tens pressa, diz, que eu corto por dentro.'],
  pancada: ['Epá! Foi só um beijinho. Tudo bem aí?', 'Viste? Ele é que veio! Estás bem?', 'Aiué, a minha pintura! E tu, estás bem?'],
  pressa: ['Depressa e inteiro? Vou tentar.', 'Segura aí, que agora vais ver.'],
  calma: ['Com calma, sim. O destino não foge.', 'Isso. Devagar também se chega.'],
  silencio: ['Boca fechada. Se vires um elefante, avisa.', 'Sem problema. Fala o rádio.'],
  volta_a_falar: ['Ainda bem! Já me doía a língua.', 'Então deixa-me contar-te…'],
  aqui: ['Aqui? Está bem, encosto já.', 'Pára aqui… Já vai.'],
  perto: ['É já ali à frente.', 'Mais um bocado e estamos lá.'],
  fim: ['Boa sorte! Vê se não esqueces nada.', 'Foi um gosto. Vai com calma.', 'Já sabes: precisando, é só chamar.'],
  fim_c: ['Desce com calma, família!', 'Chegámos! Mais um lugar, quem vem?', 'Chegou! Cuidado com o passeio.'],
  policia: ['A polícia é contigo? Desce, faz favor!', 'Com sirenes não levo ninguém. Sai aqui.'],
  espera: ['Espera, deixa-me encostar.', 'Calma, ainda estou a andar!'],
  demora: ['Então, vens?', 'Carro parado não ganha dinheiro. Vamos?'],
};
const VIDA = [
  ['De dia conduzo, à noite estudo contabilidade.', 'As contas do carro já fecham. As minhas, ainda não.'], ['Comprei este carro a meias com o meu cunhado.', 'Ele ficou com a metade que não gasta gasolina.'], ['A minha filha quer ser piloto de avião.', 'Começa pela Estrada de Catete, digo-lhe eu.'],
  ['Trabalhei doze anos no porto, a descarregar.', 'Aqui também carrego peso, mas vou ao volante.'], ['Toquei bateria numa banda de semba.', 'Se eu travar no refrão, é de propósito.'], ['Cheguei do Huambo com uma mala e um número errado.', 'Fiquei na mesma. Já lá vão quinze anos.'],
  ['A minha avó faz o melhor funge do Rangel.', 'Se cheirar a óleo de palma, foi ela que mandou marmita.'], ['Estou a juntar para abrir uma lavandaria.', 'Carros e roupa é igual: entra pó, sai gente contente.'],
];

export class Corrida {
  // o: { tipo: 'app' | 'taxi' | 'candongueiro', app?, classe?, dest?: { nome, x, z }, preco?, v?: táxi que já anda na rua }
  constructor(T, o) {
    this.T = T; this.g = T.g; Object.assign(this, o); this.st = 'procura'; this.t = 0; this.tt = 0; this.tv = 0; this.paga = false; this.gente = null; this.ditos = {}; this.zonas = new Set(); this.tz = 0; this.espT = rnd(1.8, 3.4); this.quer = { x: this.g.focus.x, z: this.g.focus.z }; if (o.v) this.pega(o.v);
  }
  get app0() { return APPS[this.app]; }
  get nome() { return this.app ? this.app0.nome : this.tipo === 'taxi' ? 'Táxi' : 'Candongueiro'; }
  get convite() { return this.st === 'espera' || this.st === 'vem' ? this.app ? `Entrar no ${this.nome}` : this.tipo === 'taxi' ? 'Entrar no táxi' : 'Entrar no candongueiro' : 'Entrar no carro'; }
  get dentro() { return this.st === 'senta' || this.st === 'escolhe' || this.st === 'vai' || this.st === 'chega'; }
  // O nome do destino dito em voz alta
  get voz() { const q = this.dest; return q ? q.voz || q.nome : ''; }
  get acabou() { return this.st === 'fim'; }
  get carro() { const v = this.v; return v ? `${nomeDe(v.kind)} ${nomeCor(v.color)}` : ''; }
  muda(st) { this.st = st; this.t = 0; this.T.mudou(this); }
  // O que se diz ao chegar, já lá dentro e no fim (buscam.js diz outras coisas)
  ola() { return this.tipo === 'app' ? `${saudacao(this.g.sky.hour)}! Destino ${this.voz}, certo?` : this.tipo === 'taxi' ? `${saudacao(this.g.sky.hour)}! Entra, entra.` : `${this.voz}! ${this.voz}! Ainda cabe!`; }
  onde() { return `${saudacao(this.g.sky.hour)}! Para onde é que vamos?`; }
  chegada(q) { return this.paga ? 'Paragem! Quem fica, fica já.' : this.meio ? `Ficas aqui, então. São ${fmtKz(q)}.` : `${this.voz}. Chegámos! São ${fmtKz(q)}.`; }

  // ---------- Arranjar carro ----------
  // Quem vai ao volante: nome, cara, estrelas e a história que conta
  pessoa(K) { const ela = K ? (/^p(\d+)$/.exec(K.look)?.[1] ?? 0) % 2 === 1 : random() < 0.3, nome = `${pick(ela ? NOMES_ELA : NOMES_ELE)} ${pick([...LETRAS])}.`; return this.gente = { nome, ela, look: K?.look || pick(ela ? MULHERES : HOMENS), v: K ? K.v | 0 : (random() * 3) | 0, nota: (4.4 + random() * 0.55).toFixed(1).replace('.', ','), vida: pick(VIDA) }; }
  // Sítio de onde vem: fora da vista e com pouco mais de um quarteirão de estrada até à pessoa
  sitio(alvo) {
    const T = this.g.traffic, R = T.roads, B = R.nearestEdge(alvo.x, alvo.z); if (!B || B.d > B.e.hw + 45) return null; const e = B.e, h = hypot(B.dx, B.dz) || 1, lado = (alvo.z - B.z) * B.dx / h - (alvo.x - B.x) * B.dz / h, D = [[e.a, 1], [e.b, -1]].map(([de, s]) => { const L = R.lane(e, de, (e.ln || 1) - 1); let k = 0, m = 1e9; L.forEach((p, i) => { const q = hypot(p.x - B.x, p.z - B.z); if (q < m) { m = q; k = i; } }); return { F: R.field(de), a: k * 6 + (lado * s > 0 ? 0 : 70) }; }); let b = null, nota = 1e9;
    for (let i = 0; i < 26; i++) { const s = T.spot(55, 210); if (!s || s.e.dead) continue; const para = R.other(s.e, s.from), resto = (R.lane(s.e, s.from, s.lane).length - s.i) * 6, c = resto + min(...D.map(q => q.F[para] * 1.15 + q.a)), k = Math.abs(c - 135) + (c < 70 ? 90 : 0) + (s.e.dirt ? 60 : 0); if (c < 900 && k < nota) { nota = k; b = s; } } return b;
  }
  nasce() {
    const g = this.g, T = g.traffic, s = this.sitio(this.quer); if (!s) return false; const van = this.tipo === 'candongueiro', tipo = van ? (random() < 0.25 ? 'candongonovo' : 'candongo') : pick(this.classe.carros), v = new Vehicle(g, tipo, pick(coresDe(tipo)), V(s.p.x, s.p.y + 0.12, s.p.z), atan2(s.p.dx, s.p.dz), { porta: this.app0?.porta, dirt: van ? 0.35 : rnd(0.06, 0.2), rosto: van ? undefined : 0, capota: false }), d = new T.Driver(T, v, s.e, s.from, s.lane, s.i);
    v.body.setLinvel({ x: s.p.dx * 8, y: 0, z: s.p.dz * 8 }, true); for (const k of v.wheels) k.omega = 8 / v.S.R; if (van) { enche(v, 4 + ((random() * 5) | 0)); const i = lugarDe(v); if (v.asp?.gente) v.asp.gente = v.asp.gente.filter(o => o[0] !== i); v.linha = (random() * 6) | 0; } else if (v.asp?.gente) v.asp.gente = []; this.meu = true; return this.pega(v);
  }
  // Este carro passa a trabalhar para nós
  pega(v) { const P = this.gente || this.pessoa(this.meu ? null : condutor(this.g, v)), E = { x: this.quer.x, z: this.quer.z }; this.v = v; this.vida0 = v.health; if (this.meu) v.cond = { pele: 0, roupa: 0, P: { look: P.look, v: P.v, escala: 1 } }; v.chamado = this; this.r = new Rumo(this.g, v); this.lim0 = this.r.d.limit; if (this.tipo === 'taxi') { /* mesmo ali à frente, ao pé de quem chamou; se já passou, encosta assim que puder */ const ok = this.r.vai(E.x, E.z, { so: 0 }); if (!ok || this.r.A.nos.length) { this.depois = 6; if (this.r.aqui(5)) this.depois = 0; else if (!ok) return false; } } else if (!this.r.vai(E.x, E.z, { so: 90 })) return false; this.muda('vem'); return true; }

  // ---------- Falar ----------
  // Cá fora é um balão por cima do carro; lá dentro são legendas, com tempo para as ler
  diz(t, seg = 3) { const g = this.g, v = this.v; if (!v) return; if (g.player.car === v) g.hud.diz(this.gente.nome, t, seg); else g.vida.fala.diz(v, t, seg, v.S.H + 0.35); this.tf = g.time; }
  uma(k) { const L = FALA[k].filter(t => !this.ditos[t]), t = pick(L.length ? L : FALA[k]); this.ditos[t] = 1; return t; }
  // O que lhe passa pela cabeça enquanto conduz: o sítio por onde se vai, o tempo, o trânsito ou uma história
  conversa(dt) {
    const g = this.g, v = this.v; if (this.calado || g.n.falando || g.hud.leg?.L || (this.prox -= dt) > 0) return; this.prox = rnd(15, 27); if (this.r.falta < 90) return; const S = g.sky, z = zona(v.pos.x, v.pos.z), novo = z && !this.zonas.has(z[0]); if (z) this.zonas.add(z[0]);
    if (this.hist) { const t = this.hist; this.hist = null; this.diz(t); return; } if (novo && z[1] && random() < 0.6) { this.diz(`${z[0]}. ${z[1]}.`); return; } if (!this.ditos.vida && random() < 0.35) { this.ditos.vida = 1; this.diz(this.gente.vida[0]); this.hist = this.gente.vida[1]; this.prox = 6; return; }
    this.diz(this.uma(S.rain > 0.35 ? 'chuva' : g.traffic.ponta && random() < 0.6 ? 'ponta' : S.night > 0.5 && random() < 0.6 ? 'noite' : 'estrada'));
  }

  // ---------- Entrar ----------
  // F ao pé do carro
  sobe() {
    const g = this.g, n = g.n, p = g.player; if (this.dentro || this.st === 'saiu') return; if (this.st !== 'espera' && this.v.speed > 0.8) { this.diz(this.uma('espera'), 2); return; } const q = this.T.impede(true); if (q) { this.diz(q, 3); return; } if (this.tipo !== 'taxi' && p.money < this.preco && !(this.tipo === 'app' && this.T.gratis)) { this.diz(`São ${fmtKz(this.preco)}. Sem kumbu não há boleia.`, 3); return; } if (p.emb || p.swim) return; if (this.st !== 'espera') { this.r.jaqui(); this.muda('espera'); }
    p.dropCable?.(); p.largaCoisa?.(); p.danca = false; n.m.telemovel?.fecha(); p.emb = new Passageiro(p, this.v, this);
  }
  // Já está sentado (chamado por passageiro.js)
  sentou() {
    const g = this.g, n = g.n, p = g.player; if (!n.comeca('corrida', m => this.largado(m))) { g.n.daqui(0.05, () => { if (p.car === this.v) desce(p); }); this.muda('espera'); return; } n.marca('tr:corrida'); this.prox = rnd(9, 14); p.cam.t = null; this.muda('senta');
  }
  // Diz-se para onde é, combina-se o preço e arranca-se
  async combina(q, preco) {
    const g = this.g, n = g.n; if (this.st !== 'escolhe') return; const menos = round(preco * 0.85 / 50) * 50, r = await n.conversa(this.gente.nome, `${q.voz || q.nome}? São ${fmtKz(preco)}.`, [{ t: `Está bem, ${fmtKz(preco)}`, v: 1, ok: g.player.money >= preco }, { t: `Faz por ${fmtKz(menos)}`, v: 2, ok: g.player.money >= menos }, { t: 'Outro sítio', v: 3 }], { livre: true, seg: 25 }); if (this.st !== 'escolhe') return; if (r === 3) return this.T.escolhe(this); if (!r) return;
    let fica = preco; if (r === 2) { const sim = random() < 0.65; if (sim) fica = menos; this.diz(sim ? `${fmtKz(menos)}… Hoje acordei bem. Bora.` : g.player.money >= preco ? `Menos do que ${fmtKz(preco)} nem dá para a gasolina. Mas bora.` : `Por ${fmtKz(menos)} vais a pé, que faz bem ao coração.`); if (!sim && g.player.money < preco) return; } else this.diz(this.uma('entra')); this.dest = q; this.preco = fica; this.parte();
  }
  parte() {
    const g = this.g, q = this.dest; if (!this.r.vai(q.x, q.z, { so: 70 })) { this.diz('Para aí não há estrada. Desculpa lá.'); g.n.daqui(2, () => desce(g.player)); return; } this.d0 = max(60, this.r.falta); this.muda('vai'); this.r.preso = 0; this.T.linha(this); g.n.marca('tr:destino', { x: q.x, z: q.z, letra: '●', cor: this.app0?.cor || '#1660e0', nome: q.nome, simb: 'alvo' }); (g.stats.tut ||= {}).taxi = 1;
  }
  // O cobrador pede o dinheiro com o carro já a andar
  cobra() { const g = this.g; if (this.paga) return; this.paga = true; if (!g.n.paga(this.preco, 'Candongueiro', true)) { this.preco = 0; g.hud.diz('Cobrador', 'Sem dinheiro? Vais em pé. Estou a brincar, senta.', 3); return; } g.hud.diz('Cobrador', `${fmtKz(this.preco)}, faz favor. Troco só à frente.`, 3); }

  // ---------- Pelo caminho ----------
  // F durante a viagem: com o carro parado sai-se logo; a andar, pede-se para encostar
  para() { const p = this.g.player; if (this.st === 'escolhe' || this.st === 'chega') { if (p.car === this.v) { if (this.st === 'chega') this.cobraJa(); desce(p); } return; } if (this.st !== 'vai') return; if (this.v.speed < 0.7 && this.r.d.inside === undefined && this.t > 1.5) { this.meio = true; this.chega(); this.t = 9; return; } if (!this.pede) { this.pede = 1; this.diz(this.uma('aqui')); } }
  // Muda de ideias a meio: acerta-se a diferença no fim
  destino(q, preco) {
    const ja = this.paga ? 0 : this.dm ?? this.divida0, a = this.dest; this.dest = q; if (!this.r.vai(q.x, q.z, { so: 70 })) { this.dest = a; this.diz('Para aí não consigo. Escolhe outro sítio.'); return false; } this.ja = ja; this.pede = 0; this.meio = false; this.dm = undefined; this.preco = round((ja + preco * (ja ? 0.85 : 1)) / 50) * 50; this.d0 = max(this.r.falta, 60); this.T.linha(this); this.g.n.marca('tr:destino', { x: q.x, z: q.z, letra: '●', cor: this.app0?.cor || '#1660e0', nome: q.nome, simb: 'alvo' }); this.diz(`${this.voz}? Sem problema, viro já.`); this.T.mudou(this); return true;
  }
  ritmo(k) { this.anda = k; this.r.d.limit = k > 0 ? min(17, this.lim0 * 1.32) : k < 0 ? this.lim0 * 0.78 : this.lim0; this.diz(this.uma(k > 0 ? 'pressa' : 'calma')); }
  silencio() { this.calado = !this.calado; this.diz(this.uma(this.calado ? 'silencio' : 'volta_a_falar')); this.prox = 3; }
  // Salta o caminho: escurece, o relógio anda e aparece-se já perto do fim, a rolar
  salta() {
    const g = this.g, n = g.n; if (this.st !== 'vai' || this.salto || this.r.falta < 95 || !this.r.dest) return false; this.salto = true; g.audio.ui?.(1); g.cut = true; g.fade(1); g.hud.leg?.solta?.(); n.daqui(0.75, () => { try { if (this.st !== 'vai' || g.player.car !== this.v) return; const m = this.r.falta; g.sky.avanca(m / 2600); this.r.salta(46); g.player.pos.copy(this.v.pos); g.focus.copy(this.v.pos); g.player.cam.t = null; g.player.cam.yaw = atan2(this.v.fwd.x, this.v.fwd.z); this.r.d.limit = this.lim0; } finally { g.cut = false; n.daqui(0.35, () => { g.fade(0); this.salto = false; }); } }); return true;
  }

  // ---------- Chegar ----------
  // O que já se andou, em Kz: vale para quem fica a meio e para quem muda de destino
  get divida0() { const j = this.ja || 0; return j + (this.preco - j) * clamp(1 - this.r.falta / this.d0, 0, 1); }
  get divida() { return this.meio ? max(min(300, this.preco), round((this.dm ?? this.divida0) / 50) * 50) : this.preco; }
  chega() { this.muda('chega'); const q = this.divida; this.dv = q; if (this.expulso) { this.dv = 0; this.paga = true; return; } if (this.tipo === 'app' && !this.paga && q > 0) { const b = this.g.n.m.ofensiva?.boleia() ?? -1; if (b >= 0) { this.dv = 0; this.paga = this.oferta = true; this.diz('Chegámos! Esta viagem já está paga.'); this.g.hud.toast(`Viagem paga pela roleta. ${b ? `Ainda tens ${b}` : 'Era a última'}`, 'bom'); return; } } this.diz(this.chegada(q)); }
  cobraJa() { const g = this.g, p = g.player, q = this.dv; if (this.paga || q === undefined) return; this.paga = true; if (p.money >= q) g.n.paga(q, this.nome, true); else { const tem = p.money; if (tem > 0) g.n.paga(tem, this.nome, true); this.fiado = true; } }
  // O jogador acabou de sair do carro (chamado por player.exit)
  saiu() {
    const g = this.g, n = g.n; if (this.st === 'saiu' || this.st === 'fim') return; const bem = this.st === 'chega'; if (bem) this.cobraJa(); this.bem = bem && !this.expulso; this.fechaViagem(); this.muda('saiu'); if (n.act?.nome === 'corrida') { const f = this.fora; this.fora = true; n.acaba('fim'); this.fora = f; } if (this.bem) { g.stats.viagens = (g.stats.viagens || 0) + 1; this.T.feita(this); g.save(); }
    if (this.v && !this.v.dead && !this.v.removed && this.bem) this.diz(this.fiado ? 'Ficas a dever. Eu não esqueço uma cara.' : this.uma(this.tipo === 'candongueiro' ? 'fim_c' : 'fim'), 2.6);
  }
  fechaViagem() { const g = this.g; g.linha = null; g.route = null; g.rt = 0; g.n.marca('tr:destino'); g.n.marca('tr:corrida'); if (g.cut && this.salto) { g.cut = false; g.fade(0); } this.salto = false; }
  // Outra coisa acabou com a viagem (uma prisão, um desmaio): sai-se do carro onde ele estiver
  largado() { if (this.fora || !this.dentro) return; const p = this.g.player; this.st = 'vai'; if (p.car === this.v && this.v.leva === this) p.exit(); else { this.v.leva = null; this.saiu(); } }
  // Desistir antes de entrar
  cancela(txt) { const g = this.g; if (this.dentro || this.acabou) return; if (g.player.emb?.W === this) g.player.emb.larga(); this.fechaViagem(); if (txt) this.aviso = txt; this.solta(); this.muda('fim'); }
  solta() { const v = this.v; if (!v) return; if (v.chamado === this) v.chamado = null; if (!v.removed && !v.dead && v.driver === this.r?.d) { this.r.d.limit = this.lim0; this.r.larga(); } else if (!v.removed) v.keep = false; }

  // ---------- Ciclo ----------
  update(dt) {
    const g = this.g, n = g.n, p = g.player, v = this.v, r = this.r, F = g.focus; this.t += dt; if (this.st === 'fim') return; if (v && (v.removed || v.dead || v.driver !== r.d)) { if (this.dentro) { if (p.car === v) p.exit(); else this.saiu(); } this.fechaViagem(); this.solta(); if (this.st !== 'saiu') this.aviso = 'O carro ficou pelo caminho. Pede outro.'; this.muda('fim'); return; }
    if (this.dentro && (p.car !== v || v.leva !== this)) { if (v.leva === this) v.leva = null; this.saiu(); return; } if (this.st !== 'saiu' && !this.dentro && this.vigia(dt)) return;
    this['f_' + this.st](dt); if (this.st === 'vai' && v.health < this.vida0 - 4) { this.diz(this.uma('pancada')); this.prox = 12; } if (v) this.vida0 = v.health;
  }
  // Enquanto o carro não chega: missões, polícia, distância e o mar podem estragar o combinado
  vigia(dt) {
    const g = this.g, p = g.player, F = g.focus, v = this.v; if (p.emb?.W === this) return false; if (g.missions.run || g.n.act) { this.cancela('Cancelada: tinhas outra coisa a meio'); return true; } if (g.police.level) { if (v && v.pos.distanceTo(F) < 40) this.diz('Com a polícia atrás de ti? Nem pensar!', 3); this.cancela('O motorista viu sirenes e cancelou.'); return true; } if (p.car && !p.alheio && p.car !== v && this.t > 1) { this.cancela('Cancelada: já vais noutro carro.'); return true; }
    if (g.dying || g.n.dentro?.id === 'cela') { this.cancela(); return true; } const m = v ? hypot(this.quer.x - F.x, this.quer.z - F.z) : 0; if (m > 130) { this.cancela('Onde é que te meteste? Tive de cancelar.'); return true; }
    /* andou um bocado: o carro vem ter ao sítio novo, desde que ainda venha longe */ if (this.st === 'vem' && this.tipo === 'app' && m > 24 && (this.tm = (this.tm || 0) - dt) < 0 && this.r.falta > 55) { this.tm = 3; this.quer.x = F.x; this.quer.z = F.z; this.r.vai(F.x, F.z, { so: 90 }); } return false;
  }
  f_procura(dt) { if (this.t < this.espT || (this.tt -= dt) > 0) return; this.tt = 0.4; if (this.nasce()) return; if (this.t > this.espT + 6) { if (this.falhou) { this.muda('fim'); this.falhou(); return; } this.aviso = 'Nenhum motorista por perto. Tenta numa rua maior'; this.muda('fim'); } }
  f_vem(dt) {
    const g = this.g, v = this.v, r = this.r; r.passo(dt); if (this.depois > 0 && !r.d.serv && ((this.depois -= dt) <= 0 || r.aqui(5))) this.depois = 0; if (r.parou) { this.muda('espera'); if (this.tipo !== 'candongueiro') g.aiHorn = max(g.aiHorn || 0, 0.16); const F = g.focus; if (v.pos.distanceTo(F) < 45) this.diz(this.ola(), 3.4); return; }
    /* preso no trânsito ou perdido: aparece mais perto, se ninguém estiver a ver */ if ((r.preso > 22 || this.t > 80) && !g.traffic.visible(v.pos.x, v.pos.y + 0.8, v.pos.z) && r.dest && r.falta > 60) { r.preso = 0; this.t = 45; r.salta(50); } else if (this.t > 150) { this.cancela('O motorista perdeu-se e cancelou.'); }
  }
  f_espera(dt) { const g = this.g, v = this.v; this.r.passo(dt); if (g.player.emb?.W === this) { this.t = min(this.t, 30); return; } const d = v.pos.distanceTo(g.focus), M = g.n.dentro ? 100 : this.tipo === 'candongueiro' ? 26 : 45; if (this.t > M * 0.55 && !this.jaDisse && d < 40) { this.jaDisse = 1; this.diz(this.uma('demora'), 2.6); } if (this.t > M && (d > 12 || this.t > M * 1.6)) this.cancela(this.tipo === 'app' ? 'Esperei e tive de seguir.' : ''); }
  // Já lá dentro: a porta fecha-se e só então se arranca
  f_senta(dt) {
    const g = this.g, n = g.n; this.r.passo(dt); if (this.t < 1.05) return; if (!this.dest) { this.muda('escolhe'); this.diz(this.onde()); n.daqui(1.4, () => { if (this.st === 'escolhe') this.T.escolhe(this); }); return; }
    if (this.tipo === 'candongueiro') n.daqui(1.4, () => { if (this.dentro) this.cobra(); }); else this.diz(this.uma('entra')); this.parte();
  }
  f_escolhe(dt) { this.r.passo(dt); if (this.t > 26 && !this.g.menuOpen && !this.g.n.falando) { this.t = 6; this.diz('Então, vamos ou ficamos a conversar?'); } }
  f_vai(dt) {
    const g = this.g, r = this.r, v = this.v; r.passo(dt); this.conversa(dt); if (g.police.level && !this.expulso) { this.expulso = true; this.pede = 1; this.diz(this.uma('policia')); }
    if (this.pede) { if (this.pede === 1) { const dm = this.divida0; if (r.aqui(6)) { this.pede = 2; this.meio = true; this.dm = dm; } } } else if (!this.jaPerto && r.falta < 75 && this.d0 > 200) { this.jaPerto = 1; if (!this.calado) this.diz(this.uma('perto')); }
    if (r.parou) return this.chega(); if (r.preso > 30 && !this.queixa) { this.queixa = 1; this.diz(this.uma('parado')); } if (r.preso < 1) this.queixa = 0; if (r.preso > 62 && this.pede !== 2) { r.preso = 20; this.salta(); }
  }
  f_chega(dt) { const p = this.g.player; if (this.t > 1.1) this.cobraJa(); if (this.t > (this.expulso ? 1.4 : 2.6) && !this.g.n.falando && p.car === this.v) desce(p); }
  f_saiu(dt) { if (this.t > 2.6) { this.solta(); this.muda('fim'); } }
}
