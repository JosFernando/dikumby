// Stand Mô Kota, ao lado da Mutamba: ver os carros, regatear, assinar o contrato, esperar pela lavagem (ou pelo navio),
// conferir, receber a chave, pagar as prestações. Também compra os carros do jogador e guarda os documentos no telemóvel.
// Para os outros módulos: abre(tipo?, cor?) mostra o catálogo; devo(m) diz quanto falta pagar pela matrícula m.
import * as THREE from 'three';
import { clamp, fmtKz, smooth } from '../util.js';
import { R, G as FG } from '../physics.js';
import { SPECS, coresDe } from '../carros/modelos.js';
import { nomeDe, modeloDe, emblemaURL, desenhaEmblema } from '../marcas.js';
import { Vehicle } from '../vehicle.js';
import { GB, col } from '../geo.js';
import { el } from '../nucleo.js';
import { POSE } from '../gente/poses.js';
import { Olho } from '../gente/guia.js';
import { ergue, porta417, CT, COR } from '../stand/lugar.js';
import { CSS, contrato, valida, mural, ecraMoco, carteira, icone, tela, nomeCor } from '../stand/papeis.js';
import { Cena, laco, papelinhos } from '../stand/cena.js';

export function constroi(c) { ergue(c); }

const { hypot, atan2, sin, cos, tan, min, max, ceil, round, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), EY = V(0, 1, 0), t1 = V(), pick = L => L[(Math.random() * L.length) | 0], cem = v => round(v / 100) * 100, existe = t => typeof t === 'string' && Object.hasOwn(SPECS, t);
const QUEM = 'Kota Firmino', DESP = 'Valdemar Despachante', LAR = '#e2571e';
// Horas do jogo até o carro estar lavado, até o navio chegar e entre prestações; atraso que se aceita; quantas prestações, entrada e juro
const LAVA = 0.7, NAVIO = 8, PRAZO = 48, ATRASO = 36, NP = 5, ENTRADA = 0.4, JURO = 1.15, BARCO = 0.85, DIREITOS = 0.05, GASOSA = 1000, MAX = 12, FILA = 45, VOLTA = 120;
const FILTROS = [['todos', 'Todos'], ['pequenos', 'Pequenos', ['citadino', 'praia']], ['familia', 'Família', ['berlina']], ['altos', 'Jipes e luxo', ['jipe', 'todo-o-terreno', 'luxo']], ['velozes', 'Desportivos', ['desportivo']], ['trabalho', 'Trabalho', ['serviço', 'transporte', 'trabalho', 'carrinha', 'pesado']]];
// O que está à vista muda com o dia
const VISTA = { prato: ['trovoada', 'kalandula', 'negra', 'restinga', 'sport', 'batuque', 'super', 'fortaleza', 'raio'], p0: ['mini', 'hatch', 'electrico', 'hatchv'], p1: ['sedan', 'break', 'kota', 'sedan', 'taxi'], p2: ['pickup', 'bravo', 'jipe', 'pickups', 'buggy'], dentro: ['fortaleza', 'raio', 'suvluxo', 'kalandula', 'executivo', 'rua', 'negra'] };
const T = {
  ola: ['Kota Firmino, às ordens. Aqui ninguém empurra carro.', 'Primeiro olha-se, depois conversa-se. O kumbu vem no fim.'], volta: ['Olha quem voltou! Os carros já perguntavam por ti.', 'Outra vez por cá? Isso é bom sinal.', 'Entra, entra. A chapa está quente, a conversa é à sombra.'], adeus: ['Com calma. Carro escolhido à pressa sai caro.', 'A porta está aberta. Aliás, nem temos porta.'],
  lista: ['Escolhe um e mando pô-lo no prato.', 'Qual é que te fez virar a cabeça?', 'Tenho para bolso cheio e para bolso por encher.'], ficha: ['Esse tem bom coração. Ouve só o motor.', 'Boa escolha. Há quem venha cá só para o ver.', 'Esse quase anda sozinho.', 'Pára a rua. Já parou a minha.'],
  desce: ['Está bem. Hoje acordei generoso.', 'Vá lá. Mas não contes aos outros.', 'Tu tens jeito para isto. Fica assim.'], nao: ['Por esse preço dou-te os tapetes.', 'Assim até eu comprava! Sobe lá isso.', 'Kamba, isto é carro, não é bolinho.'], chega: 'Mais baixo, só sem rodas. O preço é este.',
  fecho: ['Negócio fechado! Vão já lavá-lo e pôr-lhe a matrícula.', 'Dá uma volta. Quando estiver pronto, mando mensagem.'], nada: ['Sem pressa. O papel não foge.', 'Tudo bem. Contrato assina-se de barriga cheia.'],
  confere: m => [`Matrícula ${m}. É a que está no papel.`, 'Pneus novos e pressão certa.', 'Na mala: suplente, macaco e triângulo. Certo.'], falha: ['Espera. Este risco na porta não estava aqui ontem.', 'Falta o triângulo. Alguém o levou para casa.', 'O pneu suplente está em baixo. Assim não sais daqui.'], chave: ['Cinco litros no depósito. A chave é tua.', 'Trata-o bem, que ele trata de ti.'],
  risco: ['Ó! O carro! Isso paga-se!', 'Aiué, a pintura! Quem é que paga isso?', 'Eu vi! Eu vi! Essa mossa tem dono!'], corre: ['Devagar, que a minha tensão é antiga!', 'Isto é ensaio, não é corrida da Nádia!', 'Olha o quiosque! Olha o quiosque!'], bate: ['Essa já entrou na conta.', 'Ai, a minha chapa…', 'Respira fundo. E trava mais cedo.'], salta: ['Os pneus são para andar no chão!', 'Vi a minha avó lá em cima.'], conversa: ['Sentes a caixa? Manteiga.', 'A minha senhora diz que gosto mais disto do que dela. Eu calo-me.', 'O ar condicionado gela garrafas. Já experimentei.', 'Um dia, a Marginal vai ter o meu nome.', 'Ouve bem: não se ouve nada. É qualidade.'],
  porto: ['Contentores é comigo. Papel sem carimbo não anda.', 'Encomendaste no Stand Mô Kota? Chega aqui.', 'Este porto acorda antes do sol. Eu não.'],
};

export default class Stand {
  constructor(g) {
    const n = g.n, C = g.city.stand; this.g = g; this.C = C; this.K = g.city.porto417 && { ...g.city.porto417, a: 0, q: 0 }; this.L = {}; this.fora = []; this.F = this.W = this.h = this.cena = this.X = null; this.t = this.tm = 0; this.limpa(); if (!C) return; n.estilo('stand', CSS); this.S = { prato: { ...C.prato, gira: 0.22 }, p0: { ...C.patio[0] }, p1: { ...C.patio[1] }, p2: { ...C.patio[2] }, dentro: { ...C.dentro } };
    n.marca('stand', { x: C.x - 10, z: C.z, letra: 'T', cor: LAR, nome: 'Stand Mô Kota · carros', longe: 170, quando: () => this.e?.s !== 1 || !!this.e.x }); n.marca('stand:enc', { letra: 'T', cor: '#1f9a62', nome: 'O teu carro novo', longe: 1e9, quando: () => !!this.e?.s, get x() { return this.st.sitioEnc()?.x ?? C.x; }, get z() { return this.st.sitioEnc()?.z ?? C.z; }, st: this });
    n.dica({ id: 'stand', x: C.x - 12, z: C.z, r: 34, grupo: 'Carros', titulo: 'Stand Mô Kota', txt: 'Chega-te a um carro e carrega em <b>E</b> para veres o preço, ou fala com o Kota Firmino.', toque: 'Chega-te a um carro e toca no aviso para veres o preço, ou fala com o Kota Firmino.' });
    n.lugar({ id: 'stand:pega', x: C.entrega.x, z: C.entrega.z, r: 3.7, texto: () => `Receber · ${nomeDe(this.e.t)}`, quando: () => this.e?.s === 1 && !this.e.x && !!this.ev && !this.ocup, semPolicia: true, faz: () => this.recebe() });
    n.app({ id: 'documentos', nome: 'Documentos', ordem: 6, icone, abre: (c, h) => carteira(this, c, h) }); n.m.telemovel?.contacto({ id: 'stand', nome: QUEM, cor: LAR, letra: 'F', sub: 'Stand Mô Kota · Mutamba', rapidas: () => this.rapidas() }); n.ouve('comeca', () => { this.h0 = g.sky.hour; });
  }
  get olho() { return this.g.n.m.gente?.olho || (this.ol ||= new Olho(this.g)); }
  // e: a encomenda { t tipo, c cor, m matrícula, x 1 se vem de navio, h horas que faltam, s 0 a caminho 1 pronta 2 na fila 3 carimbada, f segundos de fila, v preço, pv e pn prestação e quantas }
  // p: prestações [{ m, t, v, n quantas faltam, h horas até à próxima, a horas de atraso }]; a: assinatura; d: contas por acertar
  limpa() { this.e = null; this.p = []; this.a = null; this.d = 0; this.num = 4170; this.neg = {}; this.h0 = null; this.ocup = false; }
  mens(txt, o) { this.g.n.m.telemovel?.mensagem({ de: QUEM, id: 'stand', cor: LAR, letra: 'F', txt, ...o }); }
  diz(e, t, s = 3) { if (e && !e.gone) this.g.vida?.fala?.diz(e, t, s); }
  longe(p) { const P = this.g.focus; return hypot(P.x - p.x, P.z - p.z); }
  ola() { const h = this.g.sky.hour; return h < 5 || h >= 19 ? 'Boa noite.' : h < 12 ? 'Bom dia.' : 'Boa tarde.'; }
  devo(m) { const q = this.p.find(q => q.m === m); return q ? q.v * q.n : 0; }

  // ---------- Carros à mostra ----------
  // Carro parado que não se rouba, não se empurra e, se tiver gira, roda devagar no prato
  exposto(v, S, lock) {
    const g = this.g; v.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true); v.keep = v.exposto = true; v.lock = lock; v.ctl.hand = 1; v.contacts = 4; for (const k of v.wheels) k.hit = true; if (S.gira) v.wheels[0].steer = v.wheels[1].steer = 0.3;
    v.step = dt => { v.pp.copy(v.pos); v.pq.copy(v.quat); if (S.anda) { S.anda(v, dt); return; } if (!S.gira || S.para) return; S.yaw = (S.yaw + S.gira * dt) % (PI * 2); v.quat.setFromAxisAngle(EY, S.yaw); v.body.setNextKinematicRotation(v.quat); v.fwd.set(sin(S.yaw), 0, cos(S.yaw)); }; return v;
  }
  larga(v) { delete v.step; v.exposto = false; v.lock = null; v.body.setBodyType(R.RigidBodyType.Dynamic, true); v.ctl.hand = 1; }
  poe(k, t, c) {
    const g = this.g, S = this.S[k], a = this.L[k]; if (a?.t === t && a.v && !a.v.removed) { if (c && a.v.color !== c) a.v.paint(c); return a.v; } this.tira(k); const q = modeloDe(t), v = this.exposto(new Vehicle(g, t, c || coresDe(t)[(q.preco / 1000 | 0) % coresDe(t).length], V(S.x, S.y, S.z), S.yaw, { capota: true, rosto: 0, dirt: q.velho ? 0.14 : 0, gasto: q.velho ? [0.25, 0.1, 0.06, 1] : [0, 0, 0, 0] }), S, 'É do stand. Fala com o Kota Firmino.'); this.L[k] = { t, v, d0: 0 };
    const L = v.S.L, W = v.S.W, fx = sin(S.yaw), fz = cos(S.yaw), P = k === 'prato' ? { x: S.x - 4.4, z: S.z + 2.5, yaw: -PI / 2 } : { x: S.x + fx * (L / 2 + 0.25) - fz * (W / 2 + 0.5), z: S.z + fz * (L / 2 + 0.25) + fx * (W / 2 + 0.5), yaw: S.yaw }; this.L[k].placa = this.placa(P, t);
    const p = k === 'prato' ? { x: S.x - 3.4, z: S.z } : { x: S.x + fx * 1.2, z: S.z + fz * 1.2 }; g.n.lugar({ id: 'stand:' + k, x: p.x, z: p.z, r: k === 'prato' ? 2.6 : 3, texto: () => `Ver · ${nomeDe(this.L[k]?.t || t)} · ${fmtKz(this.preco(this.L[k]?.t || t))}`, quando: () => !!this.L[k] && !this.ocup && !this.X && !this.h, faz: () => this.abre(this.L[k].t, this.L[k].v.color) }); return v;
  }
  tira(k) { const a = this.L[k]; if (!a) return; this.g.n.tira('stand:' + k); a.placa?.tira(); if (!a.v.removed) a.v.remove(); delete this.L[k]; }
  // Cavalete com a marca, o nome e o preço
  placa(P, t) {
    const g = this.g, m = this.g.city.ground(P.x, P.z), q = modeloDe(t), x = tela((c, l, a) => { c.fillStyle = '#f6efdc'; c.fillRect(0, 0, l, a); c.fillStyle = COR.noite; c.fillRect(0, 0, l, a * 0.17); c.fillStyle = COR.luz; c.font = `400 ${a * 0.11}px "Lilita One",Impact,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MÔ KOTA', l / 2, a * 0.092); desenhaEmblema(c, q.marca, l * 0.16, a * 0.42, a * 0.17); c.fillStyle = '#1c1410'; c.textAlign = 'left'; const n = nomeDe(t), f = min(a * 0.15, l * 1.18 / n.length); c.font = `800 ${f}px "Saira Condensed",Arial,sans-serif`; c.fillText(n, l * 0.3, a * 0.42); c.textAlign = 'center'; c.fillStyle = '#b3261a'; c.font = `400 ${a * 0.24}px "Lilita One",Impact,sans-serif`; c.fillText(fmtKz(q.preco), l / 2, a * 0.78); }, 256, 160);
    const G = new THREE.Group(), b = new GB(), pau = col('#2a2d31'), Q = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.45), g.M.quadro(x, 0.02)); for (const s of [-1, 1]) b.tube([[s * 0.3, 0, 0.1], [s * 0.28, 1.02, -0.05]], 0.014, 5, pau); b.tube([[0, 0, -0.34], [0, 0.98, -0.06]], 0.012, 5, pau); b.m = new THREE.Matrix4().makeRotationX(-0.145).setPosition(0, 0.78, 0.004); b.cbox(0, 0, 0, 0.75, 0.48, 0.014, pau); b.m = null; Q.position.set(0, 0.7815, 0.0135); Q.rotation.x = -0.145; const M = new THREE.Mesh(b.build(), g.M.prop); M.castShadow = true; G.add(M, Q); G.tira = () => { G.removeFromParent(); M.geometry.dispose(); Q.geometry.dispose(); x.dispose(); Q.material.dispose(); }; G.position.set(P.x, m, P.z); G.rotation.y = P.yaw; g.scene.add(G); return G;
  }

  // ---------- Quem lá trabalha ----------
  // O Kota Firmino está à porta do escritório; com um carro por entregar espera ao pé dele
  posto() { const C = this.C, v = this.ev; if (this.e?.s === 1 && !this.e.x && v && !v.removed) { const w = v.S.W / 2 + 0.95, s = sin(C.entrega.yaw), c = cos(C.entrega.yaw); return { x: C.entrega.x + c * w + s * 0.9, z: C.entrega.z - s * w + c * 0.9, yaw: C.entrega.yaw + PI / 2 }; } return C.vende; }
  // Caminho a direito, ou pela traseira do carro que estiver na baía das entregas
  volta(a, b) { const B = this.C.entrega, s = sin(B.yaw), c = cos(B.yaw), L = p => [(p.x - B.x) * c - (p.z - B.z) * s, (p.x - B.x) * s + (p.z - B.z) * c], [x0, z0] = L(a), [x1, z1] = L(b); for (let i = 1; i < 12; i++) { const x = x0 + (x1 - x0) * i / 12, z = z0 + (z1 - z0) * i / 12; if (Math.abs(x) < 1.3 && Math.abs(z) < 3) return { x: B.x + c * 1.95 - s * 3.7, z: B.z - s * 1.95 - c * 3.7 }; } return b; }
  poeF() {
    const g = this.g, n = g.n; if (this.F && !this.F.gone) return this.F; const q = this.posto(), e = this.F = g.peds.spawn({ pos: V(q.x, g.city.ground(q.x, q.z), q.z), look: 'kotal', set: { keep: true, friend: true, st: 'idle', yaw: q.yaw, wt: 1e9 } }); if (!e) return null; e.yaw = q.yaw;
    e.ia = () => { const J = g.player.pos; if (n.falando?.quem === QUEM || this.cena) return { tx: 0, tz: 0, sp: 0, yaw: this.cena ? e.yaw : atan2(J.x - e.pos.x, J.z - e.pos.z), k: 6 }; const p = this.posto(), q = this.volta(e.pos, p), dx = q.x - e.pos.x, dz = q.z - e.pos.z, d = hypot(dx, dz); return d > 0.45 ? { tx: dx, tz: dz, sp: min(1.6, 0.5 + d * 1.2), k: 7 } : { tx: 0, tz: 0, sp: 0, yaw: p.yaw, k: 5 }; };
    n.tira('stand:fala'); n.lugar({ id: 'stand:fala', pos: e.pos, x: q.x, z: q.z, r: 2.7, texto: 'Falar com o Kota Firmino', quando: () => !e.gone && e.st !== 'rag' && !this.X && !this.ocup && !this.h, semPolicia: true, faz: () => this.fala() }); return e;
  }
  tiraF() { const e = this.F; this.F = null; this.g.n.tira('stand:fala'); if (e && !e.gone) this.g.peds.remove(e); }
  poeW() { const g = this.g, n = g.n, K = this.K; if (this.W && !this.W.gone) return this.W; const q = K.homem, e = this.W = g.peds.spawn({ pos: V(q.x, g.city.ground(q.x, q.z), q.z), look: 'igreja2', set: { keep: true, friend: true, st: 'idle', yaw: q.yaw, wt: 1e9 } }); if (!e) return null; e.yaw = q.yaw; n.tira('stand:porto'); n.lugar({ id: 'stand:porto', pos: e.pos, x: q.x, z: q.z, r: 2.8, texto: () => this.e?.x && this.e.s ? `Falar com Valdemar · ${nomeDe(this.e.t)}` : 'Falar com Valdemar', quando: () => !e.gone && e.st !== 'rag' && !this.ocup, semPolicia: true, faz: () => this.porto() }); return e; }
  tiraW() { const e = this.W; this.W = null; this.g.n.tira('stand:porto'); if (e && !e.gone) this.g.peds.remove(e); }
  // Quem lava o carro antes da entrega
  lavagem(on) {
    const g = this.g, v = this.ev; if (!on) { const e = this.lv; this.lv = null; if (e && !e.gone) { if (this.longe(e.pos) < 60) { e.keep = e.friend = false; e.ia = null; e.larga(); if (e.st === 'idle') g.peds.volta(e); } else g.peds.remove(e); } return; } if ((this.lv && !this.lv.gone) || !v) return;
    const w = v.S.W / 2 + 0.55, s = sin(this.C.entrega.yaw), c = cos(this.C.entrega.yaw), x = v.pos.x - c * w + s * 0.4, z = v.pos.z + s * w + c * 0.4, e = this.lv = g.peds.spawn({ pos: V(x, g.city.ground(x, z), z), look: 'mecan1', set: { keep: true, friend: true, st: 'idle', wt: 1e9 } }); if (!e) return; e.yaw = atan2(c, -s); e.ia = () => { if (!e.pq) e.gesto(POSE.lava, 9); return { tx: 0, tz: 0, sp: 0, yaw: e.yaw, k: 5 }; };
  }

  // ---------- Conversa no stand ----------
  async fala() {
    const g = this.g, n = g.n, e = this.F, S = g.stats, E = this.e; if (this.ocup) return; if (this.d > 0) return this.acerta(); const op = []; if (E?.s === 1 && !E.x) op.push({ t: `Vim buscar o ${nomeDe(E.t)}`, v: 'busca' }); op.push({ t: 'Quero ver os carros', v: 'ver' }); if (n.m.frota?.minhas.length) op.push({ t: 'Quero vender um carro', v: 'vende' }); if (this.p.length) op.push({ t: 'Falar das prestações', v: 'prest' }); op.push({ t: 'Só estou a passear', v: 'nada' });
    const f = E?.s === 1 && !E.x ? [`${this.ola()} Está ali, a brilhar.`] : S.stand ? [pick(T.volta)] : [`${this.ola()} ${T.ola[0]}`, T.ola[1]]; e?.gesto?.(POSE.conversa, 3); const r = await n.conversa(QUEM, f, op, { corpo: e, seg: 30 }); S.stand = (S.stand || 0) + 1; if (r === 'busca') return this.recebe(); if (r === 'ver') n.daqui(0.08, () => this.abre()); else if (r === 'vende') n.daqui(0.08, () => this.vende()); else if (r === 'prest') n.daqui(0.08, () => this.contas()); else if (r === 'nada') await n.conversa(QUEM, pick(T.adeus), null, { corpo: e });
  }
  // Contas por acertar: riscos em carros do stand
  async acerta() { const n = this.g.n, e = this.F, d = this.d, r = await n.conversa(QUEM, `Primeiro, a conta da chapa: ${fmtKz(d)}. Depois voltamos a ser amigos.`, [{ t: `Pagar ${fmtKz(d)}`, v: 1, ok: n.tem(d) }, { t: 'Agora não', v: 0 }], { corpo: e }); if (r === 1 && n.paga(d, 'Chapa e pintura')) { this.d = 0; this.g.save(); await n.conversa(QUEM, 'Pronto. Já nem me lembro do que era.', null, { corpo: e }); } else if (r === 0) await n.conversa(QUEM, 'Então hoje não há negócio. Eu espero.', null, { corpo: e }); }

  // ---------- Contas ----------
  preco(t) { const f = this.neg[t]?.f ?? 1, k = this.g.mundo.precos; /* em saldo nunca desce tanto que dê para comprar e vender logo a seguir com lucro */ return cem((modeloDe(t)?.preco || 0) * (k < 1 ? max(min(f, 0.75), f * k) : f * k)); }
  modos(t) { const P = this.preco(t), k = this.troca && this.valor(this.troca), v = k ? k.v : 0, L = SPECS[t], navio = cem(P * BARCO); return { P, v, pronto: P - v, entrada: max(0, cem(P * ENTRADA) - v), prest: cem((P - cem(P * ENTRADA)) * JURO / NP), navio: navio - v, direitos: max(500, cem(navio * DIREITOS)), cabe: L.L <= 5.5 && L.W <= 2.25 && L.H <= 2.45 }; }
  // Quanto o stand dá por um carro do jogador. d: o que ainda se deve por ele
  valor(e) { const M = this.g.n.m.frota, v = e.v && !e.v.removed ? e.v : null, f = v ? M.ficha(v) : e.f, perto = v ? this.longe2(v.pos) < 62 : this.longe2(f) < 62, d = this.devo(f.m), b = M.valor(f) * (perto ? 1 : 0.9); return { f, d, perto, bruto: cem(b), v: max(0, cem(b) - d), ok: b > 0 && cem(b) - d > 0 && !(v && (v.driver || v.dead)) }; }
  longe2(p) { return hypot(p.x - this.C.x, p.z - this.C.z); }
  // O carro deixa de ser do jogador e fica do stand; some quando ninguém estiver a olhar
  entregaVelho(e) { const M = this.g.n.m.frota, v = e.v && !e.v.removed ? e.v : null, m = v ? v.matricula : e.f.m; this.p = this.p.filter(q => q.m !== m); M.tira(e); if (v) { v.lock = 'Este já é do Stand Mô Kota'; v.keep = true; this.fora.push({ v, t: 0 }); } }

  // ---------- Catálogo ----------
  abre(t, c) {
    const g = this.g, n = g.n; if (!this.C || this.h || this.ocup || this.X || g.menuOpen || g.cut || g.dying || n.falando) return null; if (this.d > 0) { this.acerta(); return null; } if (g.police.level) { g.hud.toast('Com a polícia atrás não há negócio', 'alerta'); return null; } this.cat = n.m.frota.catalogo().sort((a, b) => a.preco - b.preco); if (t && !this.cat.some(q => q.tipo === t)) t = null; this.troca = null; this.ui = { f: this.ui?.f || 'todos', m: t ? 'ficha' : 'lista', t: t || this.L.prato?.t || 'cupe', c: c || this.L.prato?.v.color, fala: pick(t ? T.ficha : T.lista) }; if (t) this.prato(t, c);
    const h = this.h = n.painel({ titulo: 'Stand Mô Kota', sub: () => `Tens ${fmtKz(g.player.money)}`, classe: 'lado stand', vivo: true, claro: true, voltar: 'Sair do catálogo', constroi: k => this.desenha(k), fim: () => { this.h = null; this.olho.solta(this); const f = this.segue; this.segue = null; if (f) n.daqui(0.08, f); } }); this.olho.usa((P, A) => this.camara(P, A), this, 0.9); return h;
  }
  fecha(f) { this.segue = f; this.h?.fecha(); }
  prato(t, c) { this.ui.t = t; this.ui.c = c || coresDe(t)[0]; this.poe('prato', t, this.ui.c); }
  // O carro do prato fica no lado livre do ecrã, com o painel à direita
  camara(P, A) { const g = this.g, S = this.S.prato, v = this.L.prato?.v, L = v?.S.L || 4.4, H = v?.S.H || 1.5, d = 5 + L * 0.84, a = -PI / 2 - 0.27 + sin(g.time * 0.13) * 0.1, w = this.h ? min(0.62, this.h.folha.offsetWidth / (innerWidth || 1)) : 0, q = d * tan(0.38) * g.camera.aspect * w; A.set(S.x + cos(a) * q, S.y + H * 0.44, S.z - sin(a) * q); P.set(A.x + sin(a) * d, S.y + 1.35 + L * 0.06, A.z + cos(a) * d); return 43.5; }
  desenha(k) { const U = this.ui, f = el('p', 'fala'); f.append(el('b', '', QUEM), `«${U.fala}»`); k.append(f); this['v_' + U.m](k, U); }
  linha(k, i, img) { const n = this.g.n, b = n.linha(i, null); if (i.faz) b.onclick = () => { this.g.audio.ui?.(0); try { i.faz(); } catch (e) { n.erro('stand', e); } }; if (img) { const m = el('img'); m.src = img; m.alt = ''; b.prepend(m); } k.append(b); return b; }
  // Muda de vista dentro do painel
  vai(m, fala) { const U = this.ui; U.m = m; if (fala) U.fala = fala; this.h?.refaz(); if (this.h) this.h.corpo.scrollTop = 0; }
  chip(k, t, faz, sim) { const b = el('button', sim ? 'sim' : '', t); b.type = 'button'; b.onclick = () => { this.g.audio.ui?.(0); faz(); }; k.append(b); return b; }
  v_lista(k, U) {
    const c = el('div', 'chips'), F = FILTROS.find(q => q[0] === U.f) || FILTROS[0]; for (const [id, t] of FILTROS) this.chip(c, t, () => { U.f = id; this.vai('lista'); }, id === F[0]); k.append(c);
    for (const q of this.cat) if (!F[2] || F[2].includes(q.classe)) this.linha(k, { nome: q.extenso, desc: `${q.classeNome} · ${q.lugares} lugares · ${q.vmax} km/h`, valor: fmtKz(this.preco(q.tipo)), faz: () => { this.prato(q.tipo); this.vai('ficha', pick(T.ficha)); } }, q.emblema);
  }
  v_ficha(k, U) {
    const g = this.g, n = g.n, q = this.cat.find(q => q.tipo === U.t), S = SPECS[U.t], D = this.modos(U.t), c = el('div', 'chips'), B = el('div', 'cab'), im = el('img'), d = el('div'), pr = el('em', '', fmtKz(D.P)), tx = el('p', 'txt', q.desc), bar = el('dl', 'bar'), co = el('div', 'cores'), acel = S.torque * S.gears[0] * S.final * 0.85 / S.R / S.mass, linha = (t, desc, valor, faz, ok = true) => this.linha(k, { nome: t, desc, valor, ok, faz });
    this.chip(c, '‹ Todos os carros', () => { this.troca = null; this.vai('lista', pick(T.lista)); }); k.append(c); im.src = q.emblema; im.alt = q.marcaNome; if (D.P < q.preco) pr.append(el('s', '', fmtKz(q.preco))); d.append(el('strong', '', q.extenso), pr); B.append(im, d); tx.append(el('small', '', q.origem)); k.append(B, tx);
    for (const [t, v, s] of [['Velocidade', q.vmax / 342, `${q.vmax} km/h`], ['Arranque', clamp(acel / 15, 0.08, 1), acel > 10.5 ? 'de tirar o boné' : acel > 7.5 ? 'vivo' : acel > 5 ? 'certinho' : 'calmo'], ['Curvas', clamp((S.mu - 0.78) / 0.66, 0.08, 1), S.mu > 1.2 ? 'colado' : S.mu > 1.02 ? 'seguro' : 'com respeito'], ['Lugares', clamp(q.lugares / 8, 0.1, 1), String(q.lugares)]]) { const e = el('dd'), i = el('i'); i.style.width = round(clamp(v, 0, 1) * 100) + '%'; e.append(i); bar.append(el('dt', '', t), e, el('dd', 'v', s)); } k.append(bar);
    if (q.cores.length > 1) { for (const x of q.cores) { const b = this.chip(co, '', () => { this.prato(U.t, x); this.vai('ficha'); }, x === U.c); b.style.background = x; b.setAttribute('aria-label', 'Cor ' + nomeCor(x)); } k.append(co); }
    const cheio = n.m.frota.minhas.length - (this.troca ? 1 : 0) >= MAX, razao = this.e ? `Já tens uma encomenda: o ${nomeDe(this.e.t)}` : cheio ? `Já tens ${MAX} carros. Vende um ou troca-o` : ''; if (this.troca) { const K = this.valor(this.troca); linha(`À troca: ${nomeDe(K.f.t)}`, `O stand dá ${fmtKz(K.bruto)}${K.d ? `, menos ${fmtKz(K.d)} que ainda deves` : ''}. Toca para tirar`, '−' + fmtKz(K.v), () => { this.troca = null; this.vai('ficha'); }); }
    linha('Comprar a pronto', razao || (D.pronto < 0 ? 'O teu vale mais: levas o carro e a diferença' : 'Assinas, pagas e vão lavá-lo'), D.pronto < 0 ? '+' + fmtKz(-D.pronto) : fmtKz(D.pronto), () => this.fecha(() => this.compra('pronto')), !razao && n.tem(D.pronto)); linha('Comprar a prestações', razao || `Depois, ${NP} vezes ${fmtKz(D.prest)}, de dois em dois dias`, fmtKz(D.entrada), () => this.fecha(() => this.compra('prest')), !razao && n.tem(D.entrada));
    linha('Mandar vir de navio', !D.cabe ? 'Não cabe no contentor' : razao || `Mais barato. Chega ao porto em ${NAVIO} horas do jogo; direitos à parte, ${fmtKz(D.direitos)}`, D.cabe ? fmtKz(max(0, D.navio)) : '', () => this.fecha(() => this.compra('navio')), D.cabe && !razao && n.tem(D.navio) && D.navio >= 0);
    const N = this.neg[U.t]; linha('Pedir um desconto', N?.calma === 0 ? 'O kota já não desce mais' : 'Conversa-se', '', () => this.vai('regateio', 'E quanto tinhas em mente?'), N?.calma !== 0 && !this.e); if (n.m.frota.minhas.length && !this.troca) linha('Dar um carro meu à troca', 'O valor desconta-se no preço', '', () => this.vai('troca', 'Vamos lá ver o que trazes.'), !this.e); linha('Volta de ensaio', 'Dois minutos na rua, comigo ao lado', '', () => this.fecha(() => this.ensaio(U.t, U.c)), !g.missions.run && !n.act);
  }
  // Três propostas, e quem pede de mais gasta a paciência do kota
  v_regateio(k, U) {
    const q = modeloDe(U.t), N = this.neg[U.t] ||= { f: 1, calma: 3, min: (q.velho ? 0.78 : 0.85) + Math.random() * 0.05 }; k.append(el('h3', '', `${nomeDe(U.t)} · ${fmtKz(this.preco(U.t))}`));
    for (const [t, d] of [['Só um bocadinho: menos 4%', 0.04], ['Um preço de vizinho: menos 9%', 0.09], ['Preço de primo: menos 18%', 0.18]]) this.linha(k, { nome: t, valor: fmtKz(cem(q.preco * N.f * (1 - d))), ok: N.calma > 0, faz: () => { const f = N.f * (1 - d); N.calma--; if (f >= N.min) { N.f = f; this.F?.gesto?.(POSE.ri, 2.4); this.g.audio.ui?.(1); this.vai('ficha', pick(T.desce)); } else { this.F?.gesto?.(POSE.discute, 2.4); this.g.audio.ui?.(2); this.vai(N.calma > 0 ? 'regateio' : 'ficha', N.calma > 0 ? pick(T.nao) : T.chega); } } }); const c = el('div', 'chips'); this.chip(c, '‹ Deixa estar assim', () => this.vai('ficha', 'Como quiseres. O preço é esse.')); k.append(c);
  }
  v_troca(k) { const M = this.g.n.m.frota; for (const e of M.minhas) { const q = this.valor(e); this.linha(k, { nome: nomeDe(q.f.t), desc: `${q.f.m} · estado ${q.f.h ?? 100}% · ${q.perto ? 'está aqui' : 'o rapaz vai buscá-lo: menos 10%'}${q.d ? ` · deves ${fmtKz(q.d)}` : ''}`, valor: fmtKz(q.v), ok: q.ok, faz: () => { this.troca = e; this.vai('ficha', `Pelo ${nomeDe(q.f.t)} dou ${fmtKz(q.v)}. Já está descontado.`); } }, emblemaURL(modeloDe(q.f.t).marca, 96)); } const c = el('div', 'chips'); this.chip(c, '‹ Afinal não', () => this.vai('ficha')); k.append(c); }

  // ---------- Comprar ----------
  async compra(modo) {
    const g = this.g, n = g.n, M = n.m.frota, { t, c } = this.ui, D = this.modos(t), x = modo === 'navio', pr = modo === 'prest', agora = x ? D.navio : pr ? D.entrada : D.pronto, V0 = this.troca, K = V0 && this.valor(V0), m = M.matricula(); if (this.e || this.ocup || (V0 && !M.minhas.includes(V0))) return; this.ocup = true; let S;
    try {
      this.F?.gesto?.(POSE.mostra, 5); const L = [['Preço', fmtKz(x ? D.navio + D.v : D.P)], ...(K ? [['Retoma', `${nomeDe(K.f.t)} · −${fmtKz(K.v)}`]] : []), ['Pagamento', pr ? `Entrada e ${NP} × ${fmtKz(D.prest)}` : 'A pronto'], ['Entrega', x ? 'Porto de Luanda, contentor 417' : 'Aqui no stand, hoje']];
      S = await contrato(n, { num: this.num, t, c, m, nome: n.nome(), linhas: L, total: agora < 0 ? ['A receber', fmtKz(-agora)] : ['A pagar agora', fmtKz(agora)], clausulas: ['A viatura sai com chave, livrete e cinco litros.', pr ? 'Paga-se de dois em dois dias. Com dia e meio de atraso, o carro volta.' : x ? `Direitos do porto à chegada: ${fmtKz(D.direitos)}.` : 'Quem compra pode conferir antes de receber.', 'Riscos depois da entrega são de quem os fez.'], carimbo: pr ? 'ENTRADA PAGA' : 'PAGO', botao: agora > 0 ? 'Assinar e pagar' : 'Assinar' }, this.a);
      if (!S) { g.hud.diz(QUEM, pick(T.nada)); return; } if (V0 && (!M.minhas.includes(V0) || this.valor(V0).v < K.v - 2000)) { g.hud.toast('O carro da troca já não está igual', 'alerta'); return; } if (agora > 0 && !n.paga(agora, `Stand Mô Kota · ${nomeDe(t)}`)) return; if (V0) this.entregaVelho(V0); if (agora < 0) n.recebe(-agora, 'Diferença da troca');
      this.troca = null; this.a = valida(S) || this.a; this.num++; delete this.neg[t]; this.e = { t, c, m, x: x ? 1 : 0, h: x ? NAVIO : LAVA, s: 0, f: FILA, v: x ? D.navio + D.v : D.P, ...(pr && { pv: D.prest, pn: NP }) }; g.stats.stands = (g.stats.stands || 0) + 1; g.audio.success(); g.save();
    } finally { this.ocup = false; }
    if (!S || !this.e) return; if (x) { this.mens(`O teu ${nomeDe(t)} já vem no navio. Chega daqui a umas ${NAVIO} horas.`, { calado: true }); await n.conversa(QUEM, ['Está encomendado! Vem de navio, num contentor cor de laranja.', `Atraca daqui a umas ${NAVIO} horas. Fala com o Valdemar e leva trocos.`], null, { corpo: this.F }); } else await n.conversa(QUEM, T.fecho, null, { corpo: this.F });
  }
  estado() { const E = this.e; return !E ? '' : E.x ? E.s === 0 ? `No navio. Chega daqui a ${E.h < 1 ? 'menos de uma hora' : ceil(E.h) + ' horas'}` : E.s === 1 ? 'No porto. Fala com o Valdemar' : 'Despacho a andar, no porto' : E.s ? 'Pronto. Levanta-se no stand' : 'A lavar e a pôr matrícula'; }
  sitioEnc() { const E = this.e; return !E ? null : E.x ? E.s && this.K ? { x: this.K.homem.x, z: this.K.homem.z } : null : { x: this.C.entrega.x, z: this.C.entrega.z }; }
  // O tempo da cidade: lavagem, navio, prestações
  conta(h) {
    const g = this.g, n = g.n, E = this.e; if (E && !E.s && E.h > 0 && (E.h -= h) <= 0) { E.h = 0; E.s = 1; this.lavagem(false); if (!E.x && this.ev) this.enfeita(); this.mens(E.x ? `Atracou! O teu ${nomeDe(E.t)} está no porto, contentor 417. Fala com o Valdemar.` : `Está pronto. O teu ${nomeDe(E.t)} espera-te com laço e tudo.`); g.save(); }
    for (const q of [...this.p]) {
      if (q.a > 0) { if (n.tem(q.v)) { this.cobra(q); continue; } q.a += h; if (q.a > ATRASO) this.reboca(q); continue; } if ((q.h -= h) > 0) { if (q.h < 6 && !q.av) { q.av = 1; if (!n.tem(q.v)) this.mens(`A prestação do ${nomeDe(q.t)} vence daqui a pouco: ${fmtKz(q.v)}.`); } continue; }
      if (n.tem(q.v)) this.cobra(q); else { q.a = 0.01; this.mens(`Falhou a prestação do ${nomeDe(q.t)}: ${fmtKz(q.v)}. Tens dia e meio, ou o carro volta.`); }
    }
  }
  cobra(q) { const g = this.g, n = g.n; if (!n.paga(q.v, `Prestação · ${nomeDe(q.t)}`)) return false; q.a = 0; q.av = 0; q.h = PRAZO; if (--q.n <= 0) { this.p = this.p.filter(x => x !== q); this.mens(`Última prestação do ${nomeDe(q.t)}. Agora é todo teu!`); g.audio.success(); } g.save(); return true; }
  // Quem não paga fica sem o carro; se já não o tem, fica a conta
  reboca(q) { const g = this.g, M = g.n.m.frota, e = M.minhas.find(e => (e.v && !e.v.removed ? e.v.matricula : e.f.m) === q.m); if (e?.v && !e.v.removed && (e.v.driver || g.traffic.visible(e.v.pos.x, e.v.pos.y + 0.6, e.v.pos.z))) return; this.p = this.p.filter(x => x !== q); if (e) { const v = e.v && !e.v.removed ? e.v : null; M.tira(e); v?.remove(); this.mens(`Fui buscar o ${nomeDe(q.t)}. Quando tiveres kumbu, falamos.`); } else { this.d += q.v * q.n; this.mens(`O ${nomeDe(q.t)} sumiu, mas a conta ficou: ${fmtKz(q.v * q.n)}.`); } g.hud.toast('O stand cobrou o que faltava', 'alerta'); g.save(); }
  contas() {
    const n = this.g.n; n.menu({ titulo: 'Prestações', sub: 'De dois em dois dias, até acabar', classe: 'lado', vivo: true, claro: true, vazio: 'Está tudo pago.', itens: () => this.p.flatMap(q => [{ titulo: nomeDe(q.t) }, { nome: 'Pagar a próxima', desc: `Faltam ${q.n}. ${q.a > 0 ? 'Está em atraso' : `Vence daqui a ${ceil(q.h)} horas`}`, valor: fmtKz(q.v), ok: n.tem(q.v), fica: true, faz: () => this.cobra(q) }, { nome: 'Pagar tudo de uma vez', desc: 'O kota tira 4% por ser já', valor: fmtKz(cem(q.v * q.n * 0.96)), ok: n.tem(cem(q.v * q.n * 0.96)), fica: true, faz: () => { if (n.paga(cem(q.v * q.n * 0.96), `Prestações · ${nomeDe(q.t)}`)) { this.p = this.p.filter(x => x !== q); this.g.audio.success(); this.g.save(); } } }]) });
  }

  // ---------- Vender ----------
  vende() { const n = this.g.n, M = n.m.frota; n.menu({ titulo: 'Vender ao stand', sub: 'O stand paga em mão', classe: 'lado', vivo: true, claro: true, vazio: 'Não tens carro em teu nome.', itens: () => M.minhas.map(e => { const q = this.valor(e); return { nome: nomeDe(q.f.t), desc: `${q.f.m} · estado ${q.f.h ?? 100}% · ${q.perto ? 'está aqui' : 'o rapaz vai buscá-lo: menos 10%'}${q.d ? ` · desconta-se ${fmtKz(q.d)} que deves` : ''}`, valor: fmtKz(q.v), ok: q.ok, faz: () => { n.daqui(0.1, () => this.fechaVenda(e)); } }; }) }); }
  async fechaVenda(e) {
    const g = this.g, n = g.n, M = n.m.frota, K = this.valor(e), nome = nomeDe(K.f.t), dg = t => ({ corpo: this.F, seg: 25, ...t }); let v = K.v, r = await n.conversa(QUEM, `Pelo ${nome} dou ${fmtKz(v)}, em mão.`, ['Negócio fechado', 'Mais um bocadinho, kota', 'Afinal fico com ele'], dg()); if (r === 1) { if (Math.random() < 0.5) { v = cem(v * 1.06); r = await n.conversa(QUEM, `${fmtKz(v)}, e não se fala mais nisso.`, ['Negócio fechado', 'Afinal fico com ele'], dg()); r = r === 0 ? 0 : 2; } else { r = await n.conversa(QUEM, `Não estica mais. ${fmtKz(v)}, ou levas o carro.`, ['Negócio fechado', 'Afinal fico com ele'], dg()); r = r === 0 ? 0 : 2; } }
    if (r !== 0 || !M.minhas.includes(e)) return; this.entregaVelho(e); n.recebe(v, `Venda · ${nome}`); g.stats.vendidos = (g.stats.vendidos || 0) + 1; g.save(); await n.conversa(QUEM, 'Já tem dono novo à espera.', null, { corpo: this.F });
  }

  // ---------- Receber o carro ----------
  // Põe a encomenda na baía das entregas (ou dentro do contentor)
  poeEnc(p) { const g = this.g, E = this.e; if (this.ev && !this.ev.removed) return this.ev; const S = this.es = { yaw: p.yaw }, v = this.ev = this.exposto(new Vehicle(g, E.t, E.c, V(p.x, p.y ?? g.city.ground(p.x, p.z), p.z), p.yaw, { matricula: E.m, rosto: 0, dirt: 0, gasto: [0, 0, 0, 0] }), S, E.s ? 'Fala com quem tem a chave' : 'Ainda está a ser lavado'); v.trancado = true; if (E.s && !E.x) this.enfeita(); return v; }
  enfeita() { if (this.fita || !this.ev) return; this.fita = laco(this.g, this.ev); this.ev.lock = 'Falta receberes a chave'; }
  tiraEnc() { this.fita?.tira(); this.fita = null; if (this.ev && !this.ev.removed && this.ev.exposto) this.ev.remove(); this.ev = null; }
  livre() { const g = this.g; if (g.missions.run || g.n.act) { g.hud.toast('Acaba primeiro o que tens em mãos'); return false; } if (g.n.m.frota.minhas.length >= MAX) { g.hud.toast(`Já tens ${MAX} carros. Vende um primeiro`, 'alerta'); return false; } return true; }
  async recebe() {
    const g = this.g, n = g.n, E = this.e, v = this.ev, e = this.F; if (!E || E.s !== 1 || E.x || !v || v.removed || this.ocup || !this.livre()) return; if (this.d > 0) return this.acerta(); const r = await n.conversa(QUEM, [`Aqui está: ${nomeDe(E.t)}, ${nomeCor(E.c)}, lavado e com matrícula.`, 'Queres conferir ou vais de confiança?'], [{ t: 'Conferir tudo', v: 1 }, { t: 'Confio. Venha a chave!', v: 2 }, { t: 'Volto já', v: 0 }], { corpo: e, seg: 40 }); if (!r) return; await this.cerimonia(v, e, QUEM, r === 1);
  }
  // Conferir, chave, papelinhos: igual no stand e no porto
  async cerimonia(v, e, quem, confere, antes) {
    const g = this.g, n = g.n, E = this.e, C = new Cena(this, v, e); this.ocup = true; let ok = false, volta = 0;
    try {
      C.comeca(); if (antes) await antes(C); if (!C.on) return; await C.escuro(() => C.poe()); if (confere) { const F = T.confere(E.m), mal = Math.random() < 0.34, j = (Math.random() * 3) | 0; if (mal) { volta = clamp(cem(E.v * 0.025), 500, 6000); F[2] = `${T.falha[j]} Desculpa: ${fmtKz(volta)} de volta.`; } await C.confere(quem, F); if (!C.on) return; if (volta) n.recebe(volta, 'Devolução do stand'); }
      await C.chave(quem, pick(T.chave), () => { this.fita?.tira(); this.fita = null; const p = v.pos; papelinhos(g, p); v.lightsOn = true; v.hazard = true; g.audio.toca?.('u_toque', { v: 0.4, r: 1.3 }); g.audio.toca?.('u_toque', { v: 0.4, r: 1.3, quando: 0.16 }); n.daqui(2.2, () => { v.hazard = false; }); g.audio.success(); g.hud.banner('É teu!', `${nomeDe(E.t)} · ${E.m}`, 'bom'); this.entregue(v); ok = true; });
    } finally { C.fecha(); this.ocup = false; } if (!ok) return; n.daqui(0.7, () => { if (this.g.player.car) return; g.hud.toast(g.input.touch.on ? 'Toca em «Entrar» para a primeira volta' : 'F para entrar e dar a primeira volta', 'bom'); });
  }
  // Passa mesmo para o nome do jogador
  entregue(v) { const g = this.g, n = g.n, E = this.e; if (!E) return; this.larga(v); v.asp.gente.length = 0; this.ev = null; this.e = null; n.m.frota.adopta(v); if (E.pn) this.p.push({ m: v.matricula, t: E.t, v: E.pv, n: E.pn, h: PRAZO, a: 0 }); n.avisa('stand', E.t); if (E.v > 200000) n.m.missoes?.publica?.('Carro novo pára a rua', `${n.nome()} saiu do Stand Mô Kota ao volante de um ${nomeDe(E.t)}. Que banga!`); g.save(); }

  // ---------- Porto ----------
  poePorto() { const g = this.g, K = this.K; if (K.D) return; K.D = [1, -1].map(s => { const m = new THREE.Mesh(porta417(s), g.M.prop); m.position.set(K.x + s * (CT.W / 2 - 0.02), K.y, K.z + CT.L / 2 - 0.02); m.castShadow = true; g.scene.add(m); m.s = s; return m; }); K.col = g.phys.world.createCollider(R.ColliderDesc.cuboid(CT.W / 2, CT.H / 2, 0.06).setTranslation(K.x, K.y + CT.H / 2, K.z + CT.L / 2).setCollisionGroups(FG.STATIC)); }
  tiraPorto() { const K = this.K; if (!K?.D) return; for (const m of K.D) { m.removeFromParent(); m.geometry.dispose(); } this.g.phys.world.removeCollider(K.col, false); K.D = K.col = null; K.a = K.q = 0; }
  taxa() { return max(500, cem(this.e.v * DIREITOS)); }
  async porto() {
    const g = this.g, n = g.n, E = this.e, e = this.W, dz = (f, o) => n.conversa(DESP, f, o, { corpo: e, seg: 35 }); if (this.ocup) return; if (!E?.x) { await dz(pick(T.porto)); return; } const nome = nomeDe(E.t); if (E.s === 0) { await dz(`O teu ${nome} vem no mar alto. Chega daqui a ${E.h < 1 ? 'menos de uma hora' : `umas ${ceil(E.h)} horas`}.`); return; }
    if (E.s === 1) { const tx = this.taxa(), r = await dz([`Encomenda do Stand Mô Kota: ${nome}, contentor 417.`, `Faltam os direitos: ${fmtKz(tx)}. Paga-se, carimba-se e abre-se.`], [{ t: `Pagar ${fmtKz(tx)}`, v: 1, ok: n.tem(tx) }, { t: 'Volto já', v: 0 }]); if (r !== 1 || !n.paga(tx, 'Porto · direitos')) return; E.s = 2; E.f = FILA; g.save(); }
    if (E.s === 2) { const r = await dz(['Falta o carimbo. Há três processos à tua frente.', 'Com calma, é menos de um minuto. Com uma gasosa… aparece já.'], [{ t: 'Esperar pela minha vez', v: 0 }, { t: `Deixar uma gasosa · ${fmtKz(GASOSA)}`, v: 1, ok: n.tem(GASOSA) }]); if (r !== 1) { if (r === 0) { g.hud.toast('Fica por perto. O Valdemar chama-te'); E.fila = true; } return; } if (!n.paga(GASOSA, 'Gasosa ao Valdemar')) return; g.stats.gasosas = (g.stats.gasosas || 0) + 1; e?.gesto?.(POSE.ri, 2); E.s = 3; await dz('Que sorte! Estava mesmo aqui na mesa.'); }
    if (E.s === 3) return this.abreContentor();
  }
  async abreContentor() {
    const g = this.g, K = this.K, E = this.e, W = this.W; if (!K || !E || this.ocup || !this.livre()) return; this.tiraEnc(); this.poePorto(); const z0 = K.z - 0.3, zb = K.z + CT.L / 2, v = this.poeEnc({ x: K.x, z: z0, y: K.y + 0.14, yaw: 0 }), S = this.es; let t = -1; v.asp.gente.push([0, 3, 9]); const D = K.sai.z - z0;
    S.anda = (v, dt) => { if (t < 0) return; t += dt; const u = clamp(t / 4.4, 0, 1), s = u * u * (3 - 2 * u), z = z0 + D * s, dz = z - v.pos.z, f = smooth(zb - 1.6, zb + 1.9, z); v.pos.set(K.x, K.y + 0.14 * (1 - f), z); v.quat.setFromAxisAngle(t1.set(1, 0, 0), sin(f * PI) * 0.032); v.fwd.set(0, 0, 1); v.body.setNextKinematicTranslation(v.pos); v.body.setNextKinematicRotation(v.quat); for (const k of v.wheels) k.rot += dz / v.S.R; if (u >= 1) { S.anda = null; v.quat.identity(); v.body.setNextKinematicRotation(v.quat); } };
    await this.cerimonia(v, W, DESP, true, async C => {
      await C.escuro(() => { g.player.place(K.x - 2.7, K.y + 0.05, zb + 3.4, PI * 0.86); C.q.liga(); C.q.yaw = PI * 0.86; if (W && !W.gone) { W.pos.set(K.x + 2.5, g.city.ground(K.x + 2.5, zb + 2.2), zb + 2.2); W.yaw = C.olhar = PI * 1.2; } C.olha(V(K.x - 3.4, K.y + 1.75, zb + 6.6), V(K.x + 0.2, K.y + 1.15, zb - 0.6), 50, 0.02, (p, a, t) => { p.x += min(t, 9) * 0.12; }); }); await C.diz(DESP, 'Contentor 417. Afasta-te da porta, que isto range.', 2.4); K.q = 1.95; g.audio.porta?.('portao'); await C.dorme(1.5); v.lightsOn = v.farois = true; g.audio.ligar?.(v); await C.dorme(0.7); t = 0; await C.dorme(4.7); v.asp.gente.length = 0; v.farois = undefined; g.audio.porta?.('carroFecha', v.pos.x, v.pos.y + 0.8, v.pos.z);
    }); if (this.ev === v && !v.removed) { this.tiraEnc(); K.q = 0; }
  }

  // ---------- Volta de ensaio ----------
  async ensaio(t, c) {
    const g = this.g, n = g.n, C = this.C, B = C.entrega; if (this.X || this.ocup || g.missions.run || n.act || g.dying) return; const S = SPECS[t], p = this.ev || !g.traffic.clear(B.x, B.z, 4) ? n.m.frota.lugarLivre(S, { x: C.x - 34, z: C.z + 4 }, 2, 80) : B, X = { t, c, seg: VOLTA, cf: 8, s0: -1, saiu: 0, ape: 0 }; if (!n.comeca('ensaio', m => this.fimEnsaio(X, m))) return;
    g.player.preso = true; g.fade(1); await n.espera(0.45); if (n.act?.nome !== 'ensaio' || g.dying) { g.fade(0); return; } const v = X.v = new Vehicle(g, t, c, V(p.x, g.city.ground(p.x, p.z) + 0.05, p.z), p.yaw, { dirt: 0, gasto: [0, 0, 0, 0], capota: true, rosto: 0 }); v.keep = v.owned = true; g.player.preso = false; g.player.enter(v, true); if (S.lugares > 1) v.asp.gente.push([1, 4, 3]); this.tiraF(); this.X = X; g.fade(0); g.userGoal(); n.daqui(0.8, () => { if (this.X === X) this.comenta('Cinto posto. Com calma, e volta em dois minutos.', 4.2); });
  }
  comenta(t) { const g = this.g; if (!g.n.falando) g.hud.diz(QUEM, t); }
  passeio(dt) {
    const g = this.g, n = g.n, X = this.X, v = X.v, P = g.player, d = v && this.longe2(v.pos), s = max(0, ceil(X.seg)); if (!v || v.removed || v.dead) { n.acaba('perdido'); return; } X.seg -= dt; if (s !== X.s0) { X.s0 = s; g.hud.objective(s > 0 ? `Volta de ensaio · ${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}` : 'Acabou o tempo. Leva-o de volta ao stand', 'Stand'); if (!s) { this.comenta('Está na hora. Vamos, com jeitinho.', 4); g.userGoal(this.C.x - 30, this.C.z); } } if (d > 45) X.saiu = 1;
    if (P.car !== v) { if ((X.ape += dt) > 5) { n.acaba('saiu'); return; } } else X.ape = 0; if (X.seg < -75) { n.acaba('tempo'); return; } if (P.car === v && X.saiu && d < 38 && v.speed < 4 && n.accao('ensaio:fim', 'Entregar o carro', { sempre: true, d: 0 })) { n.acaba('entregue'); return; }
    if (v.health < (X.h ?? 100) - 1.5) { X.h = v.health; X.cf = 9; this.comenta(pick(T.bate)); } X.h = min(X.h ?? 100, v.health); if ((X.cf -= dt) < 0) { const L = v.airT > 0.6 ? T.salta : v.speed > 33 ? T.corre : T.conversa; X.cf = L === T.conversa ? 17 : 8; this.comenta(pick(L), 3.6); }
  }
  fimEnsaio(X, m) {
    const g = this.g, n = g.n, v = X.v, P = g.player; this.X = null; g.hud.objective(''); g.userGoal(); g.hud.say(); if (!v) { P.preso = false; return; } const q = modeloDe(X.t), mal = v.dead ? 1 : (100 - v.health) / 100, custo = mal > 0.012 || v.dents ? clamp(cem(q.preco * mal * 0.42), 800, cem(q.preco * 0.6)) : 0, calmo = !g.dying && !g.police.level && P.st !== 'rag';
    const larga = () => { if (v.removed) return; v.owned = v.keep = false; v.abandoned = true; v.asp.gente.length = 0; if (P.car !== v) { v.lock = 'É do stand. Já o vêm buscar'; this.fora.push({ v, t: 0 }); } }, paga = () => { if (!custo) return; const k = min(custo, P.money); if (k > 0) n.paga(k, 'Chapa do ensaio'); if (custo > k) this.d += custo - k; g.save(); };
    if (!calmo || m === 'saiu' || m === 'perdido') { larga(); paga(); this.mens(m === 'perdido' ? `Esse já não volta. A chapa ficou em ${fmtKz(custo)}.` : `Largas-me a meio do caminho? Levo-o eu.${custo ? ` E a chapa são ${fmtKz(custo)}.` : ''}`); return; }
    this.ocup = true; P.preso = true; g.fade(1); n.daqui(0.45, () => { try { if (!v.removed) { if (P.car === v) P.exit(); v.remove(); } const C = this.C, x = C.vende.x - 2, z = C.vende.z + 0.3; P.place(x, g.city.ground(x, z) + 0.05, z, PI / 2); P.cam.yaw = PI / 2; P.cam.t = null; this.poeF(); paga(); } finally { P.preso = false; this.ocup = false; g.fade(0); } n.daqui(0.5, () => this.fimVolta(m, X, custo)); });
  }
  async fimVolta(m, X, custo) { const n = this.g.n, r = await n.conversa(QUEM, [m === 'tempo' ? 'Tive de o trazer eu. Dois minutos são dois minutos.' : 'E então? Não é uma maravilha?', ...(custo ? [`Só a chapa sofreu: ${fmtKz(custo)}.`] : [])], this.d > 0 ? null : ['Quero ficar com ele', 'Vou pensar'], { corpo: this.F }); if (r === 0) n.daqui(0.08, () => this.abre(X.t, X.c)); }

  // ---------- Telemóvel ----------
  rapidas() {
    const g = this.g, n = g.n, C = this.C, R0 = [], leva = s => g.userGoal(s.x, s.z); if (this.e) R0.push({ t: 'Como vai o meu carro?', faz: () => { const s = this.sitioEnc(); if (s && this.e.s) leva(s); return this.estado() + '.' + (s && this.e.s ? ' Marquei-te o sítio no mapa.' : ''); } }); for (const q of this.p.slice(0, 2)) R0.push({ t: `Pagar uma prestação do ${nomeDe(q.t)}`, ok: n.tem(q.v), faz: () => !this.cobra(q) ? 'O kumbu não chegou cá.' : q.n > 0 ? `Recebido. Faltam ${q.n}.` : 'Contas certas, amizades compridas.' }); if (this.d > 0) R0.push({ t: `Acertar a conta da chapa, ${fmtKz(this.d)}`, ok: n.tem(this.d), faz: () => { const d = this.d; if (!n.paga(d, 'Chapa e pintura')) return 'O kumbu não chegou cá.'; this.d = 0; g.save(); return 'Está esquecido. Aparece.'; } });
    R0.push({ t: 'Onde fica o stand?', faz: () => { leva({ x: C.x - 28, z: C.z }); return 'Ao lado da Mutamba, junto às bandeirinhas. Marquei no mapa.'; } }, { t: 'O que há hoje em destaque?', faz: () => { const t = this.vista('prato'); return `Um ${nomeDe(t)}, no prato. ${modeloDe(t).desc} São ${fmtKz(this.preco(t))}, e a conversa é de graça.`; } }); return R0;
  }

  // ---------- Ciclo ----------
  vista(k) { const L = VISTA[k], d = this.g.n.m.perfil?.dia || 0, t = L[d % L.length]; return k === 'dentro' && t === this.vista('prato') ? L[(d + 1) % L.length] : t; }
  // Perto monta, longe desmonta, uma coisa de cada vez
  vigia() {
    const g = this.g, n = g.n, C = this.C, d = this.longe2(g.focus), E = this.e; if (d < 175 && !this.par) { this.par = [[C.mural, -PI / 2, 6.6, 2.5, mural, 1024, 388, 0.1], [C.ecra, PI / 2, 0.6, 0.34, ecraMoco, 256, 144, 0.5]].map(([p, yaw, w, h, f, l, a, b]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), g.M.quadro(tela(f, l, a), b)); m.position.set(p.x, p.y, p.z); m.rotation.y = yaw; g.scene.add(m); return m; }); }
    if (d < 130) { const k = Object.keys(this.S).find(k => !this.L[k] || this.L[k].v.removed); if (k) this.poe(k, this.vista(k)); if (d < 95 && !this.X) this.poeF(); if (E && !E.x && !this.ev) this.poeEnc(C.entrega); if (E && !E.x && !E.s && this.ev && d < 70) this.lavagem(true); } else if (d > 175) { const k = Object.keys(this.L)[0]; if (k) this.tira(k); if (this.F) this.tiraF(); if (this.lv) this.lavagem(false); if (this.ev && E && !E.x) this.tiraEnc(); }
    if (this.K) { const q = this.longe(this.K); if (q < 120) { this.poePorto(); if (q < 80) this.poeW(); if (E?.x && E.s === 2 && E.fila && q < 90) { if ((E.f -= 0.35) <= 0) { E.s = 3; this.diz(this.W, 'Contentor 417! Quem é?', 5); g.hud.toast('Já há carimbo. Fala com o Valdemar', 'bom'); g.audio.ui?.(1); g.save(); } } } else if (q > 160) { this.tiraPorto(); if (this.W) this.tiraW(); } if (this.K.a > 1 && q > 45 && !this.ocup) this.K.q = 0; }
    this.fora = this.fora.filter(o => { const v = o.v; o.t += 0.35; if (v.removed) return false; if (o.t > 4 && (!g.traffic.visible(v.pos.x, v.pos.y + 0.6, v.pos.z) || o.t > 90) && this.longe(v.pos) > 9) { v.remove(); return false; } return true; }); if (d < 60) this.estragos();
    const P = g.player.pos, S = this.S.prato; S.para = !this.h && hypot(P.x - S.x, P.z - S.z) < 4.1 && !g.n.dentro;
  }
  // Quem risca paga, se foi quem joga
  estragos() { const g = this.g; for (const k in this.L) { const a = this.L[k], v = a.v, m = v.dents + (100 - v.health) * 0.25; if (v.removed || m <= a.d0 + 0.4) continue; const q = modeloDe(a.t), eu = v.pos.distanceTo(g.player.car?.pos || g.player.pos) < 9, c = clamp(cem(q.preco * 0.03 * (m - a.d0)), 600, cem(q.preco * 0.5)); a.d0 = m; if (!eu || g.time < (this.tr || 0)) continue; this.tr = g.time + 2.5; this.d += c; this.diz(this.F, pick(T.risco), 3.4); this.F?.gesto?.(POSE.discute, 3); g.hud.toast(`Riscaste o ${nomeDe(a.t)} · o stand aponta ${fmtKz(c)}`, 'alerta'); if (v.dead) { const w = v; delete this.L[k]; g.n.tira('stand:' + k); a.placa?.tira(); this.fora.push({ v: w, t: -20 }); } } }
  update(dt) {
    if (!this.C) return; const g = this.g; if (this.cena) this.cena.update(dt); if (this.X) this.passeio(dt); const h = g.sky.hour; if (this.h0 === null) this.h0 = h; let d = h - this.h0; if (d < -0.0001) d += 24; if (d > 0) { this.h0 = h; this.conta(d); } if ((this.t -= dt) < 0) { this.t = 0.35; this.vigia(); }
    const K = this.K; if (K?.D && K.a !== K.q) { K.a += clamp(K.q - K.a, -dt * 1.5, dt * 1.5); for (const m of K.D) m.rotation.y = m.s * K.a; K.col.setEnabled(K.a < 0.1); } if (this.lv && this.ev && (this.tm -= dt) < 0) { this.tm = 0.1; const v = this.ev, S = v.S, z = (Math.random() - 0.5) * S.L * 0.7, p = v.world(t1.set(-S.W / 2 - 0.05, 0.5 + Math.random() * 0.5, z), V()); g.fx.smoke.add({ x: p.x, y: p.y, z: p.z, vx: (Math.random() - 0.5) * 0.5, vy: 0.4, vz: (Math.random() - 0.5) * 0.5, l: 0.7, s0: 0.05, s1: 0.11, r: 0.92, g: 0.96, b: 1, a: 0.75, grav: 3.4, drag: 0.8, floor: v.pos.y + 0.02 }); }
  }
  guarda() { const { e, p, a, d } = this; if (!e && !p.length && !a && !d) return undefined; const o = { n: this.num }; if (e) { const { fila, ...x } = e; o.e = { ...x, h: round(x.h * 100) / 100, f: round(x.f) }; } if (p.length) o.p = p.map(q => ({ m: q.m, t: q.t, v: q.v, n: q.n, h: round(q.h * 10) / 10, a: round(q.a * 10) / 10 })); if (a) o.a = a; if (d) o.d = d; return o; }
  carrega(o) {
    this.cena?.fecha(); this.tiraEnc(); if (this.lv) this.lavagem(false); this.limpa(); this.X = null; if (!o || typeof o !== 'object') return; const num = (x, a, b, z) => Number.isFinite(x) ? clamp(x, a, b) : z, mat = m => typeof m === 'string' && /^[A-Z0-9 -]{4,14}$/.test(m); this.num = round(num(o.n, 4170, 99999, 4170)); this.a = valida(o.a); this.d = round(num(o.d, 0, 2e6, 0)); const E = o.e;
    if (E && existe(E.t) && modeloDe(E.t)?.venda && mat(E.m) && /^#[0-9a-f]{6}$/i.test(E.c)) this.e = { t: E.t, c: E.c, m: E.m, x: E.x && this.K ? 1 : 0, h: num(E.h, 0, NAVIO, 0), s: num(E.s | 0, 0, 3, 0), f: num(E.f, 0, FILA, FILA), v: num(E.v, 0, 3e6, 0), ...(E.pn > 0 && { pv: round(num(E.pv, 0, 1e6, 0)), pn: round(num(E.pn, 1, NP, NP)) }) }; if (this.e && !this.e.x && this.e.s > 1) this.e.s = 1;
    if (Array.isArray(o.p)) this.p = o.p.filter(q => q && existe(q.t) && mat(q.m) && q.v > 0 && q.n > 0).slice(0, MAX).map(q => ({ m: q.m, t: q.t, v: round(num(q.v, 1, 1e6, 1)), n: round(num(q.n, 1, NP, 1)), h: num(q.h, 0, PRAZO, PRAZO), a: num(q.a, 0, ATRASO, 0) }));
  }
}
