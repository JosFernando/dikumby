// Lutas: combinações, pontapés, guarda, esquiva, agarrar e projectar (bassula), adversários com cabeça própria,
// roda de gente a assistir, e fere(): a única porta de entrada do dano em pessoas. Ninguém sangra: quem perde
// fica sem sentidos, levanta-se tonto e vai-se embora. As poses estão em golpes.js; quem anda é player.js.
import * as THREE from 'three';
import { ACOES } from '../golpes.js';
import { G } from '../physics.js';
import { GB } from '../geo.js';
import { LOOKS, OSSOS } from '../people.js';
import { el } from '../nucleo.js';
import { clamp, damp, lerp, wrapAngle, smooth } from '../util.js';
import { tela } from '../tela.js';
const rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NADA = Object.freeze({ efeito: 'nada', dano: 0 }), t1 = V(), t2 = V(), t3 = V();
// Dano que se dá de perto: pode-se bloquear e esquivar
const PERTO = { soco: 1, pontape: 1, bastao: 1, agarrar: 1, empurrao: 1, cao: 1 }, FORCA = { cao: 0.45, soco: 0.5, pontape: 0.8, bastao: 0.8, agarrar: 1, empurrao: 0.9, bala: 0.9, chumbo: 1.5, explosao: 2 };
const NOMES = Object.keys(ACOES); // índice para a rede

// ---------- Maneiras de lutar ----------
// series: combinações e o peso de cada uma; dist: a que distância rodeia; defesa e esquiva: probabilidade ao ver vir um golpe;
// ritmo: segundos entre investidas
export const LUTADORES = {
  rua: { guarda: 'rua', series: [[['jab', 'directo'], 3], [['directo'], 2], [['ganchoD'], 2], [['frontal'], 1.4], [['empurrao', 'ganchoD'], 1], [['baixo'], 1]], dist: 2.2, defesa: 0.22, esquiva: 0.05, ritmo: [0.7, 1.7], coragem: 0.55, vida: 62 },
  boxe: { guarda: 'boxe', series: [[['jab', 'jab', 'directo'], 3], [['jab', 'directo', 'gancho'], 3], [['gancho', 'upper'], 1.6], [['jab', 'upper'], 1]], dist: 2.0, defesa: 0.46, esquiva: 0.22, ritmo: [0.6, 1.5], coragem: 0.85, vida: 72 },
  bassula: { guarda: 'bassula', series: [[['agarra'], 3.2], [['rasteira'], 2], [['empurrao', 'rasteira'], 1.4], [['baixo'], 1]], dist: 2.0, defesa: 0.28, esquiva: 0.16, ritmo: [0.9, 1.9], coragem: 0.85, vida: 70 },
  ginga: { guarda: 'ginga', series: [[['rodado'], 2.4], [['rasteira'], 2], [['baixo', 'rodado'], 1.4], [['frontal'], 1]], dist: 2.4, defesa: 0.12, esquiva: 0.36, ritmo: [0.9, 1.8], coragem: 0.85, vida: 66 },
  seguranca: { guarda: 'seguranca', series: [[['empurrao'], 3], [['empurrao', 'directo'], 2], [['directo'], 1.4], [['agarra'], 0.8]], dist: 1.9, defesa: 0.4, esquiva: 0.03, ritmo: [1.0, 2.0], coragem: 0.95, vida: 88 },
  medroso: { guarda: 'medroso', series: [[['empurrao'], 3], [['jab'], 2]], dist: 3.0, defesa: 0.45, esquiva: 0.14, ritmo: [2.2, 4.4], coragem: 0.15, vida: 42 },
  policia: { guarda: 'bastao', series: [[['bastonada'], 3], [['empurrao', 'bastonada'], 1]], dist: 1.8, defesa: 0.34, esquiva: 0.02, ritmo: [1.1, 2.2], coragem: 1, vida: 95 },
};
// Segurar o botão de bater depois de cada um destes carrega o murro
const CADEIA = ['jab', 'directo', 'gancho', 'upper'];

const FALA = {
  provoca: ['Xé! Tás maluco?', 'Queres maka? Vais ter maka!', 'Vem só, vem!', 'Comigo não brincas, wi.', 'Ché, me tocaste mesmo?'],
  dor: ['Aiué!', 'Aka!', 'Epá!', 'Ai, ai!'], tonto: ['Aiué, a minha cabeça…', 'Tá tudo a andar à roda…'],
  desiste: ['Chega, chega! Já não quero maka.', 'Tá bom! Ganhaste, mô kota.', 'Sem makas, wi. Chega.', 'Perdoa só. Já percebi.'],
  foge: ['Vou bazar daqui!', 'Aiué, socorro!', 'Esse aí tá maluco!'], chama: ['Malta, venham já!', 'Avilo, ajuda! Tão-me a bater!'],
  vitima: ['Aiué! Porquê isso?', 'Ché! Que mal é que te fiz?', 'Socorro!', 'Que falta de respeito!'], venda: ['Aiué! Olha a minha bacia!', 'Respeita! Estou a trabalhar!', 'Socorro, vizinhos!'], bebe: ['Cuidado com o bebé!'],
  encontrao: ['Ei! Vê lá por onde andas!', 'Xé, dá um toque!', 'Calma, wi! A rua é de todos.', 'Epá, com licença, né?'], caido: ['Já chega? Então baza.', 'Levanta, vá!', 'Fica aí quietinho.'],
  carro: ['Sai daí! Sai do carro!', 'Abre a porta, vá!'], ganhou: ['Para a próxima respeita.', 'Pronto. Acabou a maka.'], acorda: ['Aiué… o que é que se passou?', 'Quem apagou a luz?', 'Nunca mais.'],
  queixa: ['Vou chamar os agentes!', 'Alô? Há porrada aqui na rua!'], paz: ['Tá bom, mô kota. Desculpa só.', 'Tens razão. Não vale a pena.'],
  torce: ['Chééé!', 'Aiué, esse doeu!', 'Abre a roda, abre a roda!', 'Olha os pés dele, wi!', 'Bate e sai, bate e sai!'], filma: ['Vai já para todos os grupos.', 'Deixa só gravar!'], acalma: ['Deixem-se disso, meus filhos!', 'Larguem-se, pá!', 'Dois adultos, que vergonha!'], ko: ['Comeu o chão!', 'Aiué, esse já dorme!', 'Alguém traz água!'],
};

export default class Combate {
  constructor(g) {
    this.g = g; const n = g.n; this.lutam = []; this.golpes = []; this.pub = []; this.paz = []; this.estilo = 'rua'; this.pips = []; this.q = { tx: 0, tz: 0, sp: 0, yaw: undefined, k: 9 }; this.q2 = { tx: 0, tz: 0, sp: 0, yaw: undefined, k: 6 };
    this.cerebro = (e, dt) => this.cabeca(e, dt); this.plateia = (e, dt) => this.assiste(e, dt); this.arena = { on: false, x: 0, z: 0, t: 0, fim: 0 };
    // O que se diz ao jogador em cada fotograma (ver player.js)
    this.L = { mira: undefined, kMira: 15, lim: 1, v: null, folgo: 1, foco: null, perto: 0, pose: {} }; this.foco = V(); this.vL = V(); this.kn = V(); this.olho = V(); this.zera();
    this.makaT = rnd(150, 260); this.pubT = 0; this.falaT = 0; this.lentoT = 0; this.ecra();
    for (const ev of ['morto', 'detido']) n.ouve(ev, () => { this.lento(); this.fimDuelo(false, 'interrompido'); for (const e of [...this.lutam]) if (e.lu.hostil) this.calma(e); });
    n.ouve('disparo', (x, z) => this.espalha(x, z)); n.ouve('comeca', () => { this.zera(); this.lento(); });
    n.recebeDe('lt', (a, i, esp, vel, mult, der) => { const b = a.b, nome = NOMES[i | 0], v = clamp(+vel / 10 || 1, 0.4, 1.8); if (!b || b.rag || !ACOES[nome]) return; b.toca(nome, { espelho: !!esp, vel: v }); a.golpe = nome; if (/^esquiva/.test(nome)) a.esqT = g.time + 0.3; else if (ACOES[nome].dano) this.ameaca(a); n.avisa('golpeAmigo', a, nome, v, clamp(+mult / 10 || 1, 0.5, 3), clamp(+der / 100 || 0, 0, 1)); }, true);
    n.recebeDe('lp', (a, k) => { a.extra = k ? { guarda: ['rua', 'boxe', 'bassula', 'ginga', 'bastao'][(k | 0) >> 3] || 'rua', bloqueio: k & 1, carga: k >> 1 & 1, agarrado: k >> 2 & 1 } : null; if (a.b) a.b.extra = a.extra; });
    n.recebeDe('gj', (a, quem) => this.agarraram(a, quem), true);
    this.dicas(n);
  }
  zera() { this.soltaPresa(); this.desfaz(); this.presa = this.pr = null; this.r = null; this.i = 0; this.comboT = -9; this.buf = null; this.sol = true; this.cg = 0; this.cheio = false; this.guardaOn = false; this.guardaT0 = this.guardaF = -9; this.stunT = this.invJ = this.contraT = this.trocaT = this.ultG = -9; this.esq = null; this.trancado = null; this.perto = 0; this.segJ = 0; this.segT = -9; this.miraG = 0; this.kn.set(0, 0, 0); }
  guarda() { return this.estilo === 'rua' ? undefined : { estilo: this.estilo }; }
  carrega(o) { this.estilo = LUTADORES[o?.estilo] ? o.estilo : 'rua'; }

  // ---------- Dicas ----------
  dicas(n) {
    const D = (id, titulo, txt, toque, quando, grupo = 'Lutar') => n.dica({ id, titulo, txt, toque, quando, grupo, primeiro: true });
    D('luta', 'Lutar', '<b>Rato esquerdo</b> bate; segura para carregar. <b>X</b> é pontapé.', '<b>Bater</b> encadeia; segura para carregar. <b>Pontapé</b> muda com a direcção.', () => this.perto > 0);
    D('guarda', 'Guarda e esquiva', '<b>Rato direito</b> protege. Mesmo a tempo, abre a guarda do outro. <b>Z</b> esquiva.', 'Segura <b>Guarda</b>. Mesmo a tempo, abre a guarda do outro.', () => this.vemGolpe > this.g.time - 1);
    D('agarrar', 'Adversário tonto', 'Encosta-te: <b>E</b> agarra e deita abaixo. É bassula!', 'Encosta-te e toca em Agarrar. É bassula!', () => !!this.agarravel(3));
    D('preso', 'Agente a pé', 'Só te detêm se te agarrarem. Corre! Se te apanharem, <b>E</b> depressa.', 'Só te detêm se te agarrarem. Corre! Se te apanharem, toca no aro.', g => g.police.level > 2 && !g.player.car && g.peds.list.some(e => e.officer && e.pos.distanceTo(g.player.pos) < 16), 'Polícia');
    D('avisam', 'A polícia manda parar', 'Pára e fala com o agente, ou foge já: nos primeiros segundos não te agarra.', 'Pára e fala com o agente, ou foge já: nos primeiros segundos não te agarra.', g => g.police.level > 0 && g.police.level < 3 && g.police.sees && g.police.ag.L.some(e => e.pos.distanceTo(g.player.pos) < 24), 'Polícia');
    D('sumir', 'Perderam-te de vista', 'Sai do círculo vermelho do mapa e não te deixes ver. Quando o aro esvazia, desistem.', 'Sai do círculo vermelho do mapa e não te deixes ver. Quando o aro esvazia, desistem.', g => g.police.viu && !!g.police.zona, 'Polícia');
    D('trepar', 'Subir e transpor', '<b>Espaço</b> em frente a um muro baixo ou a um capô: passas por cima.', '<b>Saltar</b> em frente a um muro baixo ou a um capô: passas por cima.', null, 'Primeiros passos');
  }

  // ---------- API ----------
  get emLuta() { return this.perto > 0 || !!this.du || this.g.time - this.trocaT < 3; }
  get alvo() { return this.trancado; }
  vida(e) { if (!e || e.isPlayer) return this.g.player.health; return e.lu ? Math.max(0, e.lu.hp) : 100; }
  // Lugares onde não se levanta a mão: { x, z, r, motivo }; devolve a função que o tira
  semLutas(o) { this.paz.push(o); return () => { const i = this.paz.indexOf(o); if (i >= 0) this.paz.splice(i, 1); }; }
  respeito(p) { if (this.paz0 === undefined) { this.paz0 = 1; const m = this.g.n.sitio('mausoleu'); if (m?.nome && /maus/i.test(m.nome)) this.paz.push({ x: m.x, z: m.z, r: 34, motivo: 'Aqui guarda-se respeito.' }); } for (const o of this.paz) if (Math.hypot(o.x - p.x, o.z - p.z) < (o.r || 14) && (!o.quando || o.quando(this.g))) return o; return null; }
  podeFerir(e) { return !e.gone && !e.friend && !e.crianca && !e.intocavel && !LOOKS[e.b.look]?.baby; }
  // Põe um peão a lutar. alvo: g.player (por omissão) ou outro peão; comecou: falso quando só está a defender-se
  hostil(e, { alvo = this.g.player, estilo, forca, coragem, grupo, arma, vida, comecou = true, fala, espera = 0, foge, aoFim } = {}) {
    if (!e || e.gone || !this.podeFerir(e) || e.st === 'rag') return false; const lu = this.toma(e); if (estilo && LUTADORES[estilo]) { lu.estilo = estilo; if (!lu.ferido) { lu.max = LUTADORES[estilo].vida * rnd(0.92, 1.08); lu.hp = lu.max; } } if (vida) lu.hp = lu.max = vida;
    lu.guarda = LUTADORES[lu.estilo].guarda; if (forca) lu.forca = forca; if (coragem !== undefined) lu.coragem = coragem; if (grupo) lu.grupo = grupo; lu.arma = arma || null; lu.foge = foge !== false; lu.aoFim = aoFim; if (!lu.hostil) { lu.comecou = comecou; lu.prox = rnd(0.2, 0.9); lu.modo = 'encara'; lu.espera = espera; lu.t = 0; } lu.hostil = true; lu.ko = false; lu.alvo = alvo; lu.vistoT = this.g.time; if (fala !== '') this.diz(e, fala ? [fala] : FALA.provoca, fala ? 1 : 0.7); return true;
  }
  // Agente de bastão na mão: conta como adversário (mira, câmara, sinais), mas quem manda nele é js/agentes.js
  oponente(e, on) { if (!on && !e.lu?.hostil) return; const lu = this.ficha(e); if (on) { if (!lu.hostil) { lu.hostil = true; lu.alvo = this.g.player; lu.guarda = 'bastao'; lu.modo = 'agente'; } if (!this.lutam.includes(e)) this.lutam.push(e); } else { lu.hostil = false; lu.modo = ''; } }
  calma(e, st) { const lu = e?.lu; if (!lu) return; const f = lu.aoFim, era = lu.hostil; lu.aoFim = null; lu.hostil = false; lu.comecou = false; if (lu.meu && e.st !== 'rag') this.larga(e, st); else if (e.officer) this.esquece(e); if (era) f?.('calma'); }

  // ---------- Ficha de luta de cada pessoa ----------
  ficha(e) {
    if (e.lu) return e.lu; const look = e.b.look, venda = /^(zunga|mama)/.test(look), n = /^p(\d+)$/.exec(look), homem = n ? n[1] % 2 === 0 : /^(kupapata|cobrador|beto|policia)$/.test(look), vida = e.officer ? 95 : venda ? 40 : homem ? rnd(46, 66) : rnd(38, 54);
    return e.lu = { hp: vida, max: vida, estilo: e.officer ? 'policia' : 'rua', guarda: 'rua', forca: rnd(0.85, 1.1), coragem: venda ? 0 : homem ? rnd(0.15, 0.95) : rnd(0.05, 0.62), venda, homem, canhoto: Math.random() < 0.14, grupo: null, alvo: null, hostil: false, meu: false, comecou: false, foge: true, modo: '', t: 0, prox: 1, serie: null, si: 0, gira: 1, giraT: 0, passo: rnd(0.7, 1.15), folgo: 1, stunT: 0, tontoT: 0, invT: 0, guardaAte: 0, seg: 0, batT: -99, vistoT: 0, kx: 0, kz: 0, vx: 0, vz: 0, olho: V(), pose: { speed: 0 } };
  }
  toma(e) { const lu = this.ficha(e); if (!this.lutam.includes(e)) this.lutam.push(e); if (lu.meu || e.officer) return lu; if (e.pub) this.soltaPub(e); lu.meu = true; lu.ant = { ia: e.ia, pose: e.poseExtra, senta: e.senta, danca: e.danca }; e.ia = this.cerebro; e.poseExtra = lu.pose; e.senta = 0; e.danca = false; if (e.st !== 'rag' && e.st !== 'ergue') { e.st = 'idle'; e.t = 0; } return lu; }
  esquece(e) { const i = this.lutam.indexOf(e); if (i >= 0) this.lutam.splice(i, 1); if (this.trancado === e) this.trancado = null; }
  // Devolve a pessoa à sua vida
  larga(e, st) {
    const lu = e.lu; this.esquece(e); if (!lu.meu) return; lu.meu = false; const a = lu.ant || {}; e.ia = a.ia; e.poseExtra = a.pose; e.senta = a.senta; e.danca = a.danca; for (const k in lu.pose) lu.pose[k] = 0; lu.pose.olha = undefined; lu.modo = ''; lu.hp = Math.max(lu.hp, lu.max * 0.6); lu.ko = false; if (e.gone || e.st === 'rag') return;
    e.st = st || (e.L ? 'walk' : 'idle'); e.t = 0; if (e.st === 'walk' && e.L) this.g.peds.volta(e, true);
  }
  diz(e, L, p = 1, seg = 2.2) { const t = this.g.time; if (Math.random() > p || t < this.falaT || t < (e.lu?.falaT || 0)) return false; const f = this.g.vida?.fala; if (!f?.diz(e, pick(L), seg)) return false; this.falaT = t + 0.7; if (e.lu) e.lu.falaT = t + 4; return true; }

  // ---------- Som ----------
  som(tipo, k, p) {
    if (tipo === 'cao') return; const A = this.g.audio, c = this.g.camera.position, x = p.x, y = p.y ?? 1, z = p.z; if (A.golpe) { A.golpe(tipo, k, x, y, z); return; } const v = 1 / (1 + Math.hypot(c.x - x, c.z - z) * 0.09), B = (d, a, b, g, ...r) => A.burst(d, a, b, g * v, ...r), T = (a, b, d, g, ...r) => A.tone(a, b, d, g * v, ...r);
    if (tipo === 'vento') B(0.09 + k * 0.05, 700 + k * 500, 260, 0.05 + k * 0.05, 'bandpass'); else if (tipo === 'bloqueio') { B(0.06, 1500, 420, 0.2 + k * 0.1, 'bandpass'); T(170, 90, 0.07, 0.14); } else if (tipo === 'queda') { B(0.17, 320, 70, 0.5); T(82, 40, 0.16, 0.34); } else if (tipo === 'chapa') { B(0.12, 1900, 240, 0.34); T(210 + Math.random() * 80, 120, 0.16, 0.2, 'triangle'); } else if (tipo === 'vidro') { B(0.28, 7200, 2600, 0.36, 'highpass'); for (let i = 0; i < 5; i++) T(2300 + Math.random() * 2600, 1900, 0.09, 0.05, 'sine', 0.03 + Math.random() * 0.22); } else if (tipo === 'bastao') { B(0.07, 1300, 260, 0.36); T(240, 120, 0.08, 0.2, 'triangle'); } else { const pe = tipo === 'pontape'; B(0.07 + k * 0.05, pe ? 620 : 980, pe ? 90 : 150, 0.26 + k * 0.24); T(pe ? 118 : 150, 48, 0.08 + k * 0.06, 0.2 + k * 0.22); }
  }
  voz(tipo, e) { const A = this.g.audio, b = e.b, p = e.pos, ag = e.lu ? !e.lu.homem : /^(kiala|p\d*[13579]|zunga|mama)/.test(b.look); A.voz?.(tipo, p.x, p.y + 1.5, p.z, ag); }

  // ---------- Golpes em curso, de quem quer que seja ----------
  bate(quem, nome, alvo, o = {}) {
    const ac = ACOES[nome], p = V(), a = quem.b.toca(nome, { espelho: !!o.espelho, vel: o.vel || 1, alvo: ac.osso && alvo ? p : null, cola: o.cola }); if (!a) return null; const r = { quem, a, ac, nome, alvo, p, c: V(), o, feito: false }; this.golpes.push(r); this.aponta(r); this.som('vento', ac.forca, quem.pos); if (ac.dano > 11) this.voz('esforco', quem);
    if (quem.isPlayer) { this.g.n.evento('lt', NOMES.indexOf(nome), o.espelho ? 1 : 0, Math.round((o.vel || 1) * 10), Math.round((o.mult || 1) * 10), Math.round((o.derruba ?? ac.derruba ?? 0) * 100)); if (alvo?.eAmigo) this.g.n.m.fogo.prot = 0; /* quem bate deixa de estar protegido */ } if (alvo && !alvo.isPlayer && !alvo.eAmigo) this.pressente(alvo, r); return r;
  }
  // Onde a mão ou o pé vai bater: segue o alvo até ao contacto
  aponta(r) { const T = r.alvo; if (!T) return; const z = r.ac.zona, b = T.b; if (T.st === 'rag' || !b || b.rag) { r.p.copy(T.pos); r.p.y += 0.3; } else if (z === 'cabeca') { b.head(r.p); r.p.y += 0.09; } else { r.p.copy(T.pos); r.p.y += (z === 'pernas' ? 0.56 : 1.12) * b.root.scale.x; } }
  contactos() {
    for (let i = this.golpes.length - 1; i >= 0; i--) { const r = this.golpes[i], a = r.a; if (r.quem.b.acao !== a || r.quem.gone || a.t > r.ac.bate + 0.2) { this.golpes.splice(i, 1); continue; } if (r.feito) continue; this.aponta(r); if (a.t >= r.ac.bate) { r.feito = true; this.contacto(r); } }
  }
  // Onde está mesmo a mão ou o pé que bate: é daí que saltam a poeira e o som
  ponto(r) { const n = r.ac.osso; if (!n) return r.c.copy(r.p); const o = r.a.esp ? n.replace(/[LR]$/, x => x === 'L' ? 'R' : 'L') : n; r.quem.b.bones[OSSOS[o]].getWorldPosition(r.c); const T = r.alvo; if (T) { t2.subVectors(r.p, r.c); r.c.addScaledVector(t2, Math.min(1, 0.07 / (t2.length() || 1))); } return r.c; }
  contacto(r) {
    this.ponto(r); const q = r.quem, P = q.pos, fx = Math.sin(q.yaw), fz = Math.cos(q.yaw), ac = r.ac, alc = ac.alcance + (r.o.alcance || 0) + 0.24, largo = r.nome === 'rodado' || r.nome === 'rasteira', eu = q.isPlayer; let n = 0;
    const toca = (T, cmin) => { const dx = T.pos.x - P.x, dz = T.pos.z - P.z, d = Math.hypot(dx, dz); return d < alc && Math.abs(T.pos.y - P.y) < 1.25 && (dx * fx + dz * fz) / (d || 1) > cmin; };
    const acerta = T => { const m = r.o.mult || 1, res = T.eAmigo ? this.golpeNoAmigo(T, r) : this.fere(T, { dano: ac.dano * m, tipo: r.o.tipo || (ac.som === 'pontape' ? 'pontape' : ac.som === 'bastao' ? 'bastao' : ac.som === 'empurra' ? 'empurrao' : 'soco'), zona: ac.zona, de: P, forca: ac.forca * (r.o.kf || 1), derruba: r.o.derruba ?? ac.derruba ?? 0, autor: q, golpe: r }); if (res.efeito !== 'nada') n++; return res; };
    if (!eu) { const T = r.alvo; if (T && toca(T, 0.35)) acerta(T); return; }
    if (r.alvo && toca(r.alvo, 0.2)) acerta(r.alvo); if (largo || !n) for (const e of this.g.peds.list) { if (e === r.alvo || e.st === 'rag' || e.st === 'ergue' || !toca(e, largo ? 0.15 : 0.62)) continue; if (!this.podeFerir(e)) { this.fere(e, { autor: q, de: P }); continue; } const h = e.lu?.hostil; if (largo && !h) continue; acerta(e); if (!largo) break; }
    if (largo || !n) n += this.amigos(r, toca, largo); if (!n && !this.coisas(r, fx, fz) && ac.forca > 0.8) this.r && (this.r.falhou = true);
  }
  // ---------- Lutar com outros jogadores ----------
  // Cada jogo manda na vida do seu jogador (js/mod/fogo.js): quem bate vê logo o golpe entrar, e a resposta de quem levou diz o resto
  vale(a) { const T = this.treino; return T ? T.a === a && T.foi && T.fase === 3 : !!this.g.n.m.fogo?.entre(a); }
  // Já trocaram golpes há pouco (ou combinaram lutar): conta como adversário, com mira, câmara e botões de luta
  rival(a) { const T = this.treino; return !!a.b && !a.v && (T ? T.a === a : this.g.time < (a.lutaT ?? -9) && this.vale(a)); }
  ameaca(a) { const p = this.g.player.pos, x = p.x - a.pos.x, z = p.z - a.pos.z, d = Math.hypot(x, z); if (d < 2.6 && this.vale(a) && (x * Math.sin(a.yaw) + z * Math.cos(a.yaw)) / (d || 1) > 0.3) a.lutaT = Math.max(a.lutaT || 0, this.g.time + 4); }
  golpeNoAmigo(a, r) {
    const g = this.g, t = g.time, pl = g.player, ac = r.ac, b = a.b, forca = Math.min(1.4, ac.forca * (r.o.kf || 1)); if (!b || b.rag || a.v || !this.vale(a)) return NADA; let x = a.pos.x - pl.pos.x, z = a.pos.z - pl.pos.z; const l = Math.hypot(x, z) || 1; x /= l; z /= l; a.lutaT = t + 8; this.trocaT = t;
    if ((!this.treino && a.fa?.prot) || t < (a.esqT || 0)) { this.som('vento', 0.7, a.pos); return { efeito: 'esquivado', dano: 0 }; } const zona = ac.zona, p = ac.osso ? t1.copy(r.c) : t1.set(a.pos.x, a.pos.y + (zona === 'cabeca' ? 1.6 : zona === 'pernas' ? 0.55 : 1.15), a.pos.z);
    if (b.extra?.bloqueio && zona !== 'pernas' && -(x * Math.sin(a.yaw) + z * Math.cos(a.yaw)) > 0.1) { this.som('bloqueio', forca, p); b.reage({ zona: 'tronco', x, z, forca: 0.35 + forca * 0.3 }); b.pausa = 0.04; pl.b.pausa = 0.05; return { efeito: 'bloqueado', dano: 0 }; }
    this.som(r.o.tipo || (ac.som === 'pontape' ? 'pontape' : ac.som === 'bastao' ? 'bastao' : ac.som === 'empurra' ? 'empurrao' : 'soco'), forca, p); g.fx.pancada?.(p, clamp(forca, 0.2, 1.4), x, z); b.pausa = pl.b.pausa = 0.035 + forca * 0.05; pl.cam.shake = Math.max(pl.cam.shake, 0.25 + forca * 0.75); this.reaccao(b, a.yaw, zona, x, z, forca, r); if (forca > 0.7) this.vibra(forca); if (a.bot) g.n.m.bots?.dano(a, ac.dano * (r.o.mult || 1), ac.derruba || 0); return { efeito: 'bateu', dano: 0 };
  }
  amigos(r, toca, largo) { const R = this.g.rede; let n = 0; if (!R?.on) return 0; for (const a of R.amigos.values()) { if (a === r.alvo || !a.b?.root.visible || a.v || !toca(a, largo ? 0.15 : 0.55)) continue; if (this.golpeNoAmigo(a, r).efeito !== 'nada') { n++; if (!largo) break; } } return n; }
  // A guarda do outro abriu a minha: fico uns instantes sem reacção
  aberto(seg = 0.8) { const t = this.g.time, pl = this.g.player; if (pl.st !== 'foot' || pl.car) return; this.r = null; this.cg = 0; this.guardaOn = false; this.i = 0; pl.b.toca('quebra', { cola: 0.06 }); this.stunT = t + seg; this.tontoJ = t + seg + 0.2; pl.cam.shake = Math.max(pl.cam.shake, 0.6); this.g.input.treme?.(0.5); }

  // ---------- A única porta de entrada do dano ----------
  // alvo: peão ou g.player. o: { dano, tipo, zona: 'cabeca|tronco|pernas', de: { x, z }, forca, derruba: 0..1, autor }
  // devolve { efeito: 'nada|esquivado|bloqueado|bateu|tonto|caiu|ko', dano }
  fere(alvo, o = {}) {
    const g = this.g; if (!alvo || alvo.gone || alvo.eAmigo) return NADA; if (alvo === g.player) return this.fereJogador(o); const e = alvo, tipo = o.tipo || 'soco', autor = o.autor, eu = autor === g.player; if (!e.b) return NADA;
    if (!this.podeFerir(e)) { if (eu && !e.friend) { this.diz(e, LOOKS[e.b.look]?.baby ? FALA.bebe : FALA.vitima, 1); e.st = 'flee'; e.t = 0; e.long = true; e.fx = e.pos.x - g.player.pos.x; e.fz = e.pos.z - g.player.pos.z; } return NADA; }
    if (e.st === 'rag' && PERTO[tipo]) return NADA; const lu = this.ficha(e), t = g.time, perto = PERTO[tipo], forca = o.forca ?? FORCA[tipo] ?? 0.5, zona = o.zona || 'tronco', de = o.de || autor?.pos || e.pos; let dano = o.dano ?? 10, dx = e.pos.x - de.x, dz = e.pos.z - de.z, l = Math.hypot(dx, dz); if (l < 0.02) { dx = Math.sin(autor?.yaw || 0); dz = Math.cos(autor?.yaw || 0); l = 1; } dx /= l; dz /= l;
    const frente = -(dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)), quieto = !lu.hostil && !lu.ko, r = o.golpe;
    if (perto && t < lu.invT) { this.som('vento', 0.6, e.pos); return { efeito: 'esquivado', dano: 0 }; }
    if (perto && tipo !== 'agarrar' && t < lu.guardaAte && frente > 0.15 && zona !== 'pernas') {
      lu.folgo -= dano * 0.017 * (forca > 1 ? 2 : 1); const p = r?.ac.osso ? r.c : e.pos; this.som('bloqueio', forca, p); e.b.reage({ zona: 'tronco', x: dx, z: dz, forca: 0.4 + forca * 0.3 }); e.b.pausa = 0.04; if (autor?.b) autor.b.pausa = 0.05; lu.kx += dx * forca * 1.6; lu.kz += dz * forca * 1.6; if (eu) this.trocaT = t;
      if (lu.folgo < 0.12 || forca > 1.15) { lu.folgo = 0.5; lu.guardaAte = 0; this.quebra(e, 1.5); g.fx.pancada?.(t1.set(p.x, p.y ?? 1.2, p.z), 0.6, dx, dz); return { efeito: 'tonto', dano: 0 }; } return { efeito: 'bloqueado', dano: dano * 0.1 };
    }
    // Entrou em cheio
    if (t < lu.tontoT) dano *= 1.35; lu.ferido = true; lu.hp -= dano; lu.seg = t - lu.batT < 1.6 ? lu.seg + 1 : 1; lu.batT = t; lu.folgo -= 0.05; if (eu) { this.trocaT = t; this.mostra = t; } const p = r?.ac.osso ? t1.copy(r.c) : t1.set(e.pos.x, e.pos.y + (zona === 'cabeca' ? 1.6 : zona === 'pernas' ? 0.55 : 1.15), e.pos.z);
    if (perto) { this.som(tipo, forca, p); g.fx.pancada?.(p, clamp(forca, 0.2, 1.4), dx, dz); const h = 0.035 + clamp(forca, 0, 1.4) * 0.05; e.b.pausa = h; if (tipo !== 'cao') { if (autor?.b) autor.b.pausa = h; if (eu) g.player.cam.shake = Math.max(g.player.cam.shake, 0.25 + forca * 0.75); } } this.voz('dor', e); this.diz(e, FALA.dor, 0.14, 1.1);
    const k = forca * (perto ? 2.4 : 1.6); lu.kx += dx * k * (zona === 'pernas' ? 0.4 : 1); lu.kz += dz * k * (zona === 'pernas' ? 0.4 : 1); if (lu.kx * lu.kx + lu.kz * lu.kz > 30) { lu.kx *= 0.6; lu.kz *= 0.6; } g.n.avisa('bateu', e, dano, tipo, autor); if (forca > 0.7) this.vibra(forca); let efeito = 'bateu';
    const du = this.du?.e === e && this.du; if (du && du.R.tipo === 'bassula' && lu.hp <= 0) { lu.hp = lu.max; this.quebra(e, 2.4); efeito = 'tonto'; }
    else if (lu.hp <= 0) { this.ko(e, autor, dx, dz, forca, zona, o); efeito = 'ko'; }
    else { const cai = Math.random() < (o.derruba || 0) * (lu.hp < lu.max * 0.5 ? 1.25 : 0.85); if (cai && this.derruba(e, dx, dz, forca, zona, r?.ac.tropeca)) efeito = 'caiu'; else { this.reaccao(e.b, e.yaw, zona, dx, dz, forca, r); lu.stunT = Math.max(lu.stunT, t + 0.26 + forca * 0.26); if (r?.ac.empurra || tipo === 'empurrao') { lu.kx += dx * 2.4; lu.kz += dz * 2.4; }
      // Um golpe forte na cabeça, ou já com pouca vida, deixa tonto
      if (!lu.jaTonto && zona === 'cabeca' && (forca > 1 || (forca > 0.7 && lu.hp < lu.max * 0.42))) { lu.jaTonto = true; this.quebra(e, 2.3); efeito = 'tonto'; } } }
    if (e.st !== 'rag' || efeito === 'caiu') this.provoca(e, autor, quieto, efeito, dx, dz); if (eu && !lu.comecou && !this.du) this.delito(e, efeito, tipo, quieto); if (!perto) this.espalha(e.pos.x, e.pos.z, 24); return { efeito, dano };
  }
  // Guarda aberta ou pancada na cabeça: fica tonto e à mercê de quem o agarrar
  quebra(e, seg) { const lu = e.lu, t = this.g.time; e.b.toca('quebra', { cola: 0.06 }); lu.tontoT = t + seg; lu.stunT = t + 0.5; lu.guardaAte = 0; this.diz(e, FALA.tonto, 0.5); }
  reaccao(b, yaw, zona, dx, dz, forca, r) {
    const s = Math.sin(yaw), c = Math.cos(yaw), lz = dx * s + dz * c, lx = dx * c - dz * s, esq = r ? /L$/.test(r.ac.osso || '') !== !!r.a.esp : Math.random() < 0.5, esp = Math.abs(lx) > 0.62 ? lx < 0 : !esq; b.reage({ zona, x: dx, z: dz, forca: clamp(forca * 0.8, 0.25, 1.1) }); if (forca < 0.3) return;
    const nome = lz > 0.45 ? 'cambaleia' : zona === 'cabeca' ? (r?.ac.sobe || (forca > 0.9 && Math.random() < 0.5) ? 'rQueixo' : 'rCabeca') : zona === 'pernas' ? 'rPerna' : forca > 0.95 && r?.ac.empurra ? 'cambaleia' : 'rBarriga'; b.toca(nome, { espelho: esp, cola: 0.05, vel: 1.05 });
  }
  derruba(e, dx, dz, forca, zona, tropeca) {
    const k = 1.1 + forca * 1.7, v = tropeca ? { x: dx * 0.7, y: 0.5, z: dz * 0.7 } : { x: dx * k, y: 0.7 + forca * 0.6, z: dz * k }, h = tropeca ? { x: -dx * 0.5, y: 0.5, z: -dz * 0.5 } : { x: dx * forca * 0.9, y: 0.25, z: dz * forca * 0.9 }; if (!this.g.peds.hit(e, v, h, { zona: tropeca ? 'pernas' : zona, tensao: 0.8 })) { e.b.toca('cambaleia'); return false; }
    this.som('vento', 1, e.pos); const p = e.pos.clone(); this.g.n.daqui(0.38, () => { this.som('queda', 1, p); this.g.fx.poeira?.(e.pos, 4, 0.8); }); e.fica = rnd(1.2, 1.9); return true;
  }
  // Sem sentidos: cai mole, fica no chão uns segundos, levanta-se tonto e vai-se embora
  ko(e, autor, dx, dz, forca, zona) {
    const g = this.g, lu = e.lu, eu = autor === g.player, f = lu.aoFim; lu.hp = 0; lu.ko = true; lu.hostil = false; lu.aoFim = null; lu.modo = 'ko'; lu.tontoT = lu.stunT = 0; const k = 1.2 + forca * 1.2; this.toma(e); lu.hostil = false;
    if (!g.peds.hit(e, { x: dx * k, y: 0.6 + forca * 0.4, z: dz * k }, { x: dx * forca, y: 0.2, z: dz * forca }, { zona, tensao: 0.14 })) { lu.modo = 'desiste'; lu.t = 0; } else { e.fica = rnd(7, 11); const p = e.pos.clone(); g.n.daqui(0.45, () => { this.som('queda', 1.2, p); g.fx.poeira?.(e.pos, 5, 1); }); }
    this.vibra(2); if (eu) { const S = g.stats.luta ||= { ko: 0 }; S.ko++; if (!this.lutam.some(o => o !== e && o.lu.hostil && o.lu.alvo === g.player)) this.lento(0.3, 0.55); } g.n.avisa('ko', e, autor); f?.('ko'); if (this.du?.e === e) this.fimDuelo(true, 'ko');
  }
  // O que faz quem levou sem estar à espera, e quem anda com ele
  provoca(e, autor, quieto, efeito) {
    const lu = e.lu, g = this.g; if (!autor || e.officer || lu.ko) return; if (lu.hostil) { if (lu.hp < lu.max * 0.36 && efeito !== 'caiu' && Math.random() > lu.coragem + 0.12 && !(this.du?.e === e && lu.hp > 12)) this.desiste(e); return; }
    if (!quieto) { if (lu.modo === 'desiste') this.foge(e); return; } this.toma(e); lu.alvo = autor; if (lu.grupo) for (const o of g.peds.list) if (o !== e && o.lu?.grupo === lu.grupo && !o.lu.hostil && !o.lu.ko && o.pos.distanceTo(e.pos) < 18) this.hostil(o, { alvo: autor, comecou: false, espera: rnd(0.2, 0.8) });
    if (lu.venda) { this.diz(e, FALA.venda, 1); this.foge(e, 0.5); this.revolta(e, autor); return; } const c = lu.coragem;
    if (c > 0.52) { this.hostil(e, { alvo: autor, comecou: false, estilo: pick(['rua', 'rua', 'rua', 'rua', 'boxe', 'bassula', 'ginga']) }); lu.modo = 'recua'; lu.t = 0; lu.recD = 0.7; if (c > 0.8 && !this.du && Math.random() < 0.55) g.n.daqui(rnd(1.5, 3), () => lu.hostil && this.chama(e, autor)); }
    else if (c > 0.3) { this.diz(e, FALA.vitima, 0.8); lu.modo = 'queixa'; lu.t = 0; } else { this.diz(e, FALA.vitima, 0.8); this.foge(e, 0.6); }
  }
  chama(e, autor) { let n = 0; for (const o of this.g.peds.list) { if (n > 1 || this.lutam.length > 4) break; if (o === e || o.ia || o.keep || o.officer || o.sala || o.st === 'rag' || !this.podeFerir(o) || o.pos.distanceTo(e.pos) > 16) continue; const lu = this.ficha(o); if (!lu.homem || lu.coragem < 0.5) continue; this.hostil(o, { alvo: autor, estilo: 'rua', comecou: true, fala: n ? '' : 'Já vou, avilo!' }); n++; } if (n) this.diz(e, FALA.chama, 1); }
  // Bater em quem vende na rua indigna quem está ao pé
  revolta(e, autor) { for (const o of this.g.peds.list) { if (o === e || o.ia || o.keep || o.officer || o.sala || o.st === 'rag' || o.pos.distanceTo(e.pos) > 11) continue; const lu = this.ficha(o); if (!lu.homem || lu.coragem < 0.62) continue; this.hostil(o, { alvo: autor, estilo: 'rua', comecou: false, fala: 'Não se bate em quem trabalha!' }); return; } }
  desiste(e) { const lu = e.lu, f = lu.aoFim; lu.aoFim = null; lu.hostil = false; lu.modo = 'desiste'; lu.t = 0; lu.guardaAte = 0; this.diz(e, FALA.desiste, 1, 2.6); f?.('desistiu'); if (this.du?.e === e) this.fimDuelo(true, 'desistiu'); }
  foge(e, espera = 0) { const lu = e.lu, f = lu.aoFim; lu.aoFim = null; lu.hostil = false; lu.modo = 'foge'; lu.t = -espera; this.diz(e, FALA.foge, 0.5); f?.('fugiu'); }

  // ---------- Testemunhas ----------
  testemunha(P, vit, m = 22) { const g = this.g; for (const u of g.police.units) if (u.v.pos.distanceTo(P) < 45) return 'policia'; let o = null; for (const e of g.peds.list) { if (e === vit || e.st === 'rag' || e.sala || e.lu?.ko) continue; const d = e.pos.distanceTo(P); if (e.officer && d < 40) return 'policia'; if (d < m && !e.lu?.hostil) { m = d; o = e; } } return o; }
  // Bater em quem está quieto é crime se alguém vir; quem vê leva uns segundos a chamar
  delito(e, efeito, tipo, quieto) {
    /* arma: a primeira ferida pesa logo, e deixar a mesma pessoa no chão só acrescenta o que falta */ const g = this.g, P = e.pos, ag = e.officer, bala = tipo === 'bala' || tipo === 'chumbo' || tipo === 'explosao', arma = bala || tipo === 'lamina', ko = efeito === 'ko', pesa = arma ? (bala ? (ko ? 2.1 : 1.5) : ko ? 1.6 : 1.1) + (ag ? 0.3 : 0) : 0, ja = e.lu?.pesou || 0, grau = arma ? Math.max(0.05, pesa - ja) : ag ? (ko || efeito === 'caiu' ? 1 : tipo === 'empurrao' ? 0.3 : 0.55) : ko ? 0.4 : quieto ? 0.1 : 0.04; if (this.g.police.on === false) return; const w = this.testemunha(P, e, bala ? 48 : 22); if (!w && !ag) return; if (arma && e.lu) e.lu.pesou = Math.max(ja, pesa); const d = { x: P.x, z: P.z, grau: w === 'policia' && efeito === 'ko' ? Math.max(grau, 0.7) : grau, serio: ag ? grau >= 0.5 : arma || (w === 'policia' && efeito === 'ko'), autor: g.player, porque: ag ? (bala ? 'Disparaste contra um agente' : 'Bateste num agente') : bala ? 'Disparaste contra alguém' : 'Alguém viu a surra' }, nome = ag ? 'agente' : 'agressao';
    if (ag || w === 'policia' || g.police.level > 0) { g.n.avisa('crime', nome, d); return; } if (this.queixa) { this.queixa.grau = Math.min(arma ? 4 : 1.5, this.queixa.grau + grau); this.queixa.serio ||= d.serio; return; } this.queixa = d; this.diz(w, FALA.queixa, 1, 2.6); g.n.daqui(rnd(2.4, 4.2), () => { this.queixa = null; if (!w.gone && w.st !== 'rag') g.n.avisa('crime', nome, d); });
  }

  // ---------- Dano no jogador ----------
  fereJogador(o) {
    const g = this.g, pl = g.player, t = g.time, tipo = o.tipo || 'soco', perto = PERTO[tipo], forca = o.forca ?? FORCA[tipo] ?? 0.5, zona = o.zona || 'tronco', autor = o.autor, r = o.golpe; let dano = (o.dano ?? 8) * (perto && !o.exacto ? 0.8 * (autor?.lu?.forca || 1) : 1); if (g.dying || g.cut) return NADA;
    if (pl.car) { if (perto) return NADA; dano = g.n.m.armas?.absorve?.(dano, tipo, zona) ?? dano; this.tira(dano * 0.5); return { efeito: 'bateu', dano: dano * 0.5 }; } if (perto && (pl.st === 'rag' || pl.st === 'ergue')) return NADA; const de = o.de || autor?.pos || pl.pos; let dx = pl.pos.x - de.x, dz = pl.pos.z - de.z, l = Math.hypot(dx, dz); if (l < 0.02) { dx = -Math.sin(pl.yaw); dz = -Math.cos(pl.yaw); l = 1; } dx /= l; dz /= l; const frente = -(dx * Math.sin(pl.yaw) + dz * Math.cos(pl.yaw)), b = pl.b; this.trocaT = t;
    if (perto && t < this.invJ) { this.som('vento', 0.8, pl.pos); this.contraT = t + 0.9; return { efeito: 'esquivado', dano: 0 }; }
    if (perto && tipo !== 'agarrar' && this.guardaOn && frente > 0.1 && zona !== 'pernas') {
      const p = r?.ac.osso ? r.c : pl.pos; this.som('bloqueio', forca, p); b.reage({ zona: 'tronco', x: dx, z: dz, forca: 0.35 + forca * 0.3 }); b.pausa = 0.04; pl.cam.shake = Math.max(pl.cam.shake, 0.2 + forca * 0.2);
      // Guarda mesmo a tempo: a do outro abre-se e o próximo golpe entra com mais força
      if (t - this.guardaT0 < 0.2 && (autor?.lu || (autor?.eAmigo && autor.b))) { this.contraT = t + 1.4; pl.stam = Math.min(1, pl.stam + 0.1); if (autor.lu) this.quebra(autor, 1.25); else { autor.b.toca('quebra', { cola: 0.06 }); autor.tontoT = t + 1.2; } autor.b.pausa = 0.1; g.fx.sparks?.(t1.set(p.x, p.y ?? 1.4, p.z), 3); g.audio.tone(980, 1460, 0.09, 0.09, 'triangle'); this.lento(0.4, 0.22); return { efeito: 'contra', dano: 0 }; }
      pl.stam = Math.max(0, pl.stam - dano * 0.013 * (forca > 1 ? 1.7 : 1)); this.kn.set(dx * forca * 1.5, 0, dz * forca * 1.5); g.input.treme?.(0.15); this.stunT = t + 0.12; if (autor?.b) autor.b.pausa = 0.05; if (pl.stam > 0.03) { if (dano > 5) this.tira(dano * 0.1); return { efeito: 'bloqueado', dano: dano * 0.1 }; } b.toca('quebra', { cola: 0.06 }); this.guardaOn = false; this.stunT = t + 0.75; this.tontoJ = t + 0.9; dano *= 0.5;
    }
    this.interrompe('agredido'); this.segJ = t - this.segT < 1.5 ? this.segJ + 1 : 1; this.segT = t; if (perto && this.segJ > 4) { this.invJ = t + 0.6; this.segJ = 0; } this.cg = 0; const p = r?.ac.osso ? t1.copy(r.c) : t1.set(pl.pos.x, pl.pos.y + 1.2, pl.pos.z); if (perto) { this.som(tipo, forca, p); g.fx.pancada?.(p, clamp(forca, 0.2, 1.4), dx, dz); const h = 0.03 + forca * 0.045; b.pausa = h; if (autor?.b) autor.b.pausa = h; } this.voz('dor', pl); g.input.treme?.(0.3 + forca * 0.5); pl.cam.shake = Math.max(pl.cam.shake, 0.4 + forca * 0.9); g.n.avisa('bateu', pl, dano, tipo, autor); dano = g.n.m.armas?.absorve?.(dano, tipo, zona) ?? dano; const morre = this.tira(dano); if (pl.st !== 'foot') return { efeito: 'bateu', dano };
    const cai = morre || Math.random() < (o.derruba || 0) * (pl.health < 40 ? 1.1 : 0.8); if (cai) { const k = 1.2 + forca * 1.6, tr = r?.ac.tropeca; pl.ragdoll(V(dx * (tr ? 0.8 : k), 0.8 + forca * 0.5, dz * (tr ? 0.8 : k)), V(dx * forca * (tr ? -0.5 : 1), 0.3, dz * forca * (tr ? -0.5 : 1)), { zona: tr ? 'pernas' : zona, tensao: morre ? 0.15 : 0.9, min: morre ? 3 : 0.7 }); g.n.daqui(0.38, () => this.som('queda', 1, pl.pos)); this.vibra(1.4); if (this.du) this.quedaDuelo(false, morre); return { efeito: 'caiu', dano }; }
    if (pl.st === 'foot') { this.kn.set(dx * forca * 2.6, 0, dz * forca * 2.6); if (!(pl.b.acao?.ac.volta) && !pl.man) { this.reaccao(b, pl.yaw, zona, dx, dz, forca, r); this.stunT = Math.max(this.stunT, t + 0.16 + forca * 0.24); } } return { efeito: 'bateu', dano };
  }
  // Quem leva pancada ou é agarrado larga o que o prendia: pesca, dança, conversa. Actividades que deixam o corpo livre continuam
  interrompe(motivo) { const n = this.g.n, pl = this.g.player, c = n.falando; if (this.du || this.treino) return; if (n.act && (pl.guia || pl.preso)) n.acaba(motivo); if (c) { c.ok?.(false); c.desiste?.(); } }
  // Tira vida ao jogador; num duelo nunca o manda para a clínica. Verdadeiro se ficou sem forças
  tira(h) { const g = this.g, pl = g.player; if (this.du || this.treino) { if (g.god) return false; pl.regen = 4; pl.dmg = Math.min(1, (pl.dmg || 0) + h / 60); pl.health = Math.max(1, pl.health - h); return pl.health <= 1; } pl.hurt(h); return !g.god && pl.health <= 1 && g.dying; }
  lento(k = 1, s = 0) { const g = this.g; if (g.rede?.on) k = 1; g.ritmo = k; this.lentoT = k === 1 ? 0 : s; }

  // ---------- Jogador: antes de ele se mexer ----------
  antes(dt) {
    const g = this.g, pl = g.player, I = g.input, L = this.L, P = L.pose, t = g.time, b = pl.b; if (this.lentoT > 0 && (this.lentoT -= dt / (g.ritmo || 1)) <= 0) this.lento();
    this.conta(); const arma = pl.arma && !pl.arma.corpo, al = arma ? null : this.trancado; L.v = null; L.mira = undefined; L.puxa = 0; L.kMira = 15; L.lim = 1; L.folgo = 1; L.perto = this.perto; L.foco = al ? this.foco.copy(al.pos) : null; P.guarda = P.bloqueio = P.carga = P.tonto = 0; P.olha = undefined;
    if (g.n.act?.nome === 'futebol' || g.n.act?.nome === 'surf') { this.cg = 0; this.buf = null; this.r = null; pl.luta = null; return; } /* no campo, os botões são da bola */
    if (!g.n.livre() || pl.guia || pl.man || pl.colo || pl.agarrado || pl.rolaT > 0 || pl.swim) { this.cg = 0; this.buf = null; this.esq = null; this.guardaOn = false; this.r = null; pl.luta = al && !g.cut ? L : null; return; }
    // A câmara olha a luta de lado: perto do adversário, «em frente» é para ele e não para o fundo do ecrã
    const mx = I.moveX, my = I.moveY, ml = Math.hypot(mx, my), cy = pl.cam.yaw; if (al && ml > 0.3 && !I.run) { const x = al.pos.x - pl.pos.x, z = al.pos.z - pl.pos.z, d = wrapAngle(Math.atan2(x, z) - cy); L.puxa = d * (1 - smooth(0.95, 1.5, Math.abs(d))) * (1 - smooth(3.4, 6.5, Math.hypot(x, z))); }
    const dir = ml > 0.3 ? Math.atan2(-mx, my) + cy + L.puxa : pl.yaw, segura = I.aim && !arma && !g.cable;
    if (I.hit.M0 && !arma) { this.buf = { k: 'M0', t }; this.sol = false; } if (!I.fogo) this.sol = true; if (I.hit.KeyX) this.buf = { k: 'X', t }; if (I.hit.KeyZ || (segura && I.hit.Space)) { this.buf = { k: 'Z', t }; I.hit.Space = 0; I.jump = false; } if (this.buf && t - this.buf.t > 0.32) this.buf = null;
    const a = b.acao, meu = this.r?.a === a ? this.r : (this.r = null), preso = t < this.stunT;
    if (preso) { L.v = this.vL.copy(this.kn); this.kn.multiplyScalar(Math.exp(-7 * dt)); if (al) L.mira = Math.atan2(al.pos.x - pl.pos.x, al.pos.z - pl.pos.z); else L.mira = pl.yaw; L.kMira = 5; L.folgo = 0.4; P.guarda = this.guardaDe(pl); P.tonto = t < (this.tontoJ || 0) ? 1 : 0; if (this.guardaOn) P.bloqueio = 1; pl.luta = L; return; }
    const livre = !a || a.ac.reac || a.t >= a.ac.livre || a.nome === 'aterra', B = this.buf;
    if (segura && (livre || !meu)) { if (!this.guardaOn) { this.guardaOn = true; if (t - this.guardaF > 0.35) this.guardaT0 = t; } } else if (this.guardaOn) { this.guardaOn = false; this.guardaF = t; }
    if (B?.k === 'Z' && !this.esq && (livre || (meu && !meu.feito && a.t < a.ac.bate * 0.6))) { this.buf = null; this.esquiva(ml > 0.3 ? dir : null, al); } else if (livre && !this.esq && B && B.k !== 'Z') { this.buf = null; this.ataca(B.k, dir, ml, al, my); }
    // Botão seguro depois de o golpe sair: arma o murro
    if (!this.cg && this.r && this.r.o.toque && I.fogo && !this.sol && this.r.a.t >= this.r.ac.livre && pl.stam > 0.1) { this.cg = 1e-3; this.cheio = false; }
    if (this.cg) { L.lim = 0.5; L.folgo = 0; if (I.fogo && !segura && this.cg < 2.4 && pl.stam > 0.05 && !this.esq) { this.cg += dt; P.carga = 1; pl.stam = Math.max(0, pl.stam - dt * 0.035); if (!this.cheio && this.cg > 0.85) { this.cheio = true; g.audio.tone(190, 240, 0.09, 0.07, 'triangle'); } } else { const k = clamp((this.cg - 0.1) / 0.75, 0, 1); this.cg = 0; if (k > 0.04 && !segura) this.lanca('bomba', dir, ml, al, { mult: lerp(0.65, 1.55, k), kf: lerp(0.7, 1.25, k), derruba: lerp(0.15, 0.95, k) }); } }
    const R = this.r, E = this.esq; if (E) { E.t += dt; const u = E.t / 0.42; if (u >= 1) this.esq = null; else { const v = E.v * (1 - smooth(0.35, 1, u)); L.v = this.vL.set(E.x * v, 0, E.z * v); L.mira = al ? Math.atan2(al.pos.x - pl.pos.x, al.pos.z - pl.pos.z) : E.yaw; L.folgo = 0; } }
    else if (R) { this.avanco(R, dt); L.folgo = 0; } else if (this.pr?.quem === pl) { L.v = this.vL.set(0, 0, 0); L.mira = this.pr.yaw; }
    if (L.mira === undefined) { if (al && (segura || this.cg || (!I.run && Math.hypot(al.pos.x - pl.pos.x, al.pos.z - pl.pos.z) < 4.4))) L.mira = Math.atan2(al.pos.x - pl.pos.x, al.pos.z - pl.pos.z); else if (segura) L.mira = cy; else if (this.cg) L.mira = dir; }
    if (L.mira !== undefined || (t - this.ultG < 1.1 && !I.run)) { P.guarda = this.guardaDe(pl); if (al) { const Q = al.pos; P.olha = this.olho.set(Q.x, Q.y + 1.55, Q.z); } if (this.guardaOn && !this.r) { P.bloqueio = al || t - this.trocaT < 4 ? 1 : 0.4; L.lim = 0.8; L.folgo = 0.35; } }
    pl.luta = L.mira !== undefined || L.v || L.foco || P.guarda ? L : null;
  }
  guardaDe(pl) { return pl.arma?.corpo?.guarda || LUTADORES[this.estilo]?.guarda || 'rua'; }
  // Adversário a quem o corpo se vira sozinho: o mais perto, ou aquele para onde a pessoa empurra o manípulo
  conta() {
    const g = this.g, pl = g.player, I = g.input, P = pl.pos; let n = 0, m = 1e9, o = null; const ml = Math.hypot(I.moveX || 0, I.moveY || 0), d0 = ml > 0.4 ? Math.atan2(-I.moveX, I.moveY) + pl.cam.yaw : null; for (const e of this.lutam) { const lu = e.lu; if (!lu.hostil || lu.alvo !== pl || e.gone) continue; const dx = e.pos.x - P.x, dz = e.pos.z - P.z, d = Math.hypot(dx, dz); if (d > 13) continue; n++; if (e.st === 'rag' || e.st === 'ergue' || d > 8) continue; let s = d - (e === this.trancado ? 0.9 : 0) - (this.g.time < lu.tontoT ? 0.4 : 0); if (d0 !== null) s -= Math.cos(wrapAngle(Math.atan2(dx, dz) - d0)) * 1.3; if (s < m) { m = s; o = e; } }
    if (g.rede?.on && !pl.car) for (const a of g.rede.amigos.values()) { if (!this.rival(a)) continue; const dx = a.pos.x - P.x, dz = a.pos.z - P.z, d = Math.hypot(dx, dz); if (d > 13 || Math.abs(a.pos.y - P.y) > 2) continue; n++; if (a.b.rag || d > 8) continue; let s = d - (a === this.trancado ? 0.9 : 0); if (d0 !== null) s -= Math.cos(wrapAngle(Math.atan2(dx, dz) - d0)) * 1.3; if (s < m) { m = s; o = a; } }
    this.perto = n; this.trancado = pl.car ? null : o;
  }
  // Quem leva este golpe: quem está mais à frente; num inimigo perdoa-se o ângulo, em quem está quieto não
  escolhe(yaw, max = 3.3) {
    const g = this.g, P = g.player.pos, fx = Math.sin(yaw), fz = Math.cos(yaw); let m = 0, o = null; for (const e of g.peds.list) { if (e.st === 'rag' || e.st === 'ergue' || !this.podeFerir(e)) continue; const dx = e.pos.x - P.x, dz = e.pos.z - P.z, d = Math.hypot(dx, dz); if (d > max || Math.abs(e.pos.y - P.y) > 1.3) continue; const h = e.lu?.hostil && e.lu.alvo === g.player, c = (dx * fx + dz * fz) / (d || 1); if (h ? c < -0.35 && d > 1.5 : d > 1.75 || c < 0.72) continue; const s = 1.4 + (h ? 1.2 : 0) + c * 1.1 - d * 0.3 + (e === this.trancado ? 0.45 : 0); if (s > m) { m = s; o = e; } }
    if (g.rede?.on) for (const a of g.rede.amigos.values()) { if (!a.b?.root.visible || a.v || a.b.rag || !this.vale(a)) continue; const dx = a.pos.x - P.x, dz = a.pos.z - P.z, d = Math.hypot(dx, dz), h = this.rival(a), c = (dx * fx + dz * fz) / (d || 1); if (d > max || Math.abs(a.pos.y - P.y) > 1.3 || (h ? c < -0.35 && d > 1.5 : d > 2.2 || c < -0.2)) continue; const s = 1.3 + (h ? 1.3 : 0) + c * 1.1 - d * 0.3 + (a === this.trancado ? 0.45 : 0); if (s > m) { m = s; o = a; } }
    return o;
  }
  ataca(k, dir, ml, al, my) {
    const g = this.g, pl = g.player, t = g.time, at = pl.arma?.corpo, s = this.respeito(pl.pos); if (s && !al) { if (t > (this.respT || 0)) { this.respT = t + 4; g.hud.toast(s.motivo || 'Aqui guarda-se respeito.'); } return; }
    const corre = g.input.run && pl.speed > 4.6, yA = al ? Math.atan2(al.pos.x - pl.pos.x, al.pos.z - pl.pos.z) : pl.yaw, rel = ml > 0.3 ? wrapAngle(dir - yA) : 0, frente = ml > 0.3 && Math.abs(rel) < 0.8, tras = ml > 0.3 && Math.abs(rel) > 2.2, lado = ml > 0.3 && !frente && !tras, dA = al ? Math.hypot(al.pos.x - pl.pos.x, al.pos.z - pl.pos.z) : 9; let nome, o = {}; if (t - this.comboT > 0.55) this.i = 0;
    if (k === 'X') {
      if (corre) { nome = 'frontal'; o = { avanco: 1.7, derruba: 0.85, mult: 1.25, kf: 1.2 }; } else if (tras) nome = 'rasteira'; else if (lado) { nome = 'rodado'; o.espelho = rel < 0; } else if (dA < 0.98) nome = 'joelhada'; else if (this.i > 0 && !frente) nome = 'baixo'; else nome = frente || !al ? 'frontal' : 'baixo';
    } else if (at) { const S = at.golpes || ['bastonada']; nome = S[this.i % S.length]; o = { mult: at.dano || 1, alcance: at.alcance || 0, tipo: at.tipo, toque: false }; }
    else if (corre) { nome = 'empurrao'; o = { avanco: 1.5, derruba: 0.8, kf: 1.25, mult: 3 }; } else { nome = CADEIA[this.i % CADEIA.length]; if (this.i === 0 && frente && dA > 1.5) nome = 'directo'; if (nome === 'gancho' && lado && rel < 0) nome = 'ganchoD'; o.toque = true; }
    this.lanca(nome, dir, ml, al, o); this.i = this.i + 1 >= 4 ? 0 : this.i + 1;
  }
  lanca(nome, dir, ml, al, o) {
    const g = this.g, pl = g.player, t = g.time, ac = ACOES[nome], cansado = pl.stam < ac.custo, alvo = (al && ml < 0.3 ? al : null) || this.escolhe(ml > 0.3 || !al ? dir : Math.atan2(al.pos.x - pl.pos.x, al.pos.z - pl.pos.z)) || al, d = alvo ? Math.hypot(alvo.pos.x - pl.pos.x, alvo.pos.z - pl.pos.z) : 9, util = d < 3.4 ? alvo : null; pl.stam = Math.max(0, pl.stam - ac.custo); pl.danca = false;
    if (t < this.contraT) { o.mult = (o.mult || 1) * 1.5; o.kf = (o.kf || 1) * 1.25; this.contraT = -9; } if (cansado) { o.mult = (o.mult || 1) * 0.6; o.vel = 0.78; } const tr = util || o.avanco ? null : g.n.m.estragos?.arv.frente(pl.pos, dir); this.miraG = util ? Math.atan2(util.pos.x - pl.pos.x, util.pos.z - pl.pos.z) : tr ? Math.atan2(tr.x - pl.pos.x, tr.z - pl.pos.z) : dir; const r = this.bate(pl, nome, util, o); if (!r) return; r.andou = 0; r.max = o.avanco || (util ? ac.avanco + 1.05 : tr ? Math.max(0, tr.d - 1) : ac.avanco); r.ideal = (ac.alcance + (o.alcance || 0)) * 0.84; this.r = r; this.cg = 0; this.ultG = t; this.comboT = t + (ac.livre || 0.4);
  }
  // Durante o golpe o corpo aproxima-se do alvo até à distância certa, e fica
  avanco(r, dt) {
    const pl = this.g.player, L = this.L, a = r.a, T = r.alvo; this.ultG = this.g.time; if (!r.feito) { let fx = Math.sin(this.miraG), fz = Math.cos(this.miraG), falta = r.max; if (T) { const dx = T.pos.x - pl.pos.x, dz = T.pos.z - pl.pos.z, d = Math.hypot(dx, dz) || 1; this.miraG = Math.atan2(dx, dz); fx = dx / d; fz = dz / d; falta = clamp(d - r.ideal, -0.25, r.max - r.andou); } else falta = Math.max(0, r.max - r.andou); const v = clamp(falta / Math.max(0.035, (r.ac.bate - a.t) / a.vel), -1.2, 5.6); r.andou += v * dt; L.v = this.vL.set(fx * v, 0, fz * v); L.kMira = 20; L.mira = this.miraG; }
    else if (a.t < a.ac.livre) { L.v = this.vL.multiplyScalar(Math.exp(-14 * dt)); L.mira = this.miraG; } else if (T && (T.eAmigo || T.lu?.hostil)) L.mira = undefined;
  }
  esquiva(dir, al) {
    const g = this.g, pl = g.player, t = g.time, yaw = al ? Math.atan2(al.pos.x - pl.pos.x, al.pos.z - pl.pos.z) : pl.yaw, d = dir === null ? yaw + Math.PI : dir, r = wrapAngle(d - yaw), n = Math.abs(r) < 0.7 ? 'F' : Math.abs(r) > 2.3 ? 'T' : r > 0 ? 'E' : 'D', cansado = pl.stam < 0.07; pl.stam = Math.max(0, pl.stam - 0.07); pl.b.toca('esquiva' + n, { cola: 0.05 }); this.r = null; this.cg = 0; this.invJ = t + (cansado ? 0.14 : 0.3); this.esq = { t: 0, x: Math.sin(d), z: Math.cos(d), v: (n === 'F' ? 3.4 : 4.3) * (cansado ? 0.6 : 1), yaw }; this.i = 0; this.ultG = t; this.som('vento', 0.4, pl.pos); g.audio.step?.('sand'); g.n.evento('lt', NOMES.indexOf('esquiva' + n), 0, 10);
  }

  // ---------- Agarrar e projectar ----------
  agarravel(r = 2.1) { const g = this.g, pl = g.player; if (pl.st !== 'foot' || pl.car) return null; let m = r, o = null; for (const e of this.lutam) { const lu = e.lu; if (e.st === 'rag' || e.st === 'ergue' || !(g.time < lu.tontoT) || lu.preso || lu.ko || !this.podeFerir(e)) continue; const d = e.pos.distanceTo(pl.pos); if (d < m) { m = d; o = e; } } if (g.rede?.on && !this.treino) for (const a of g.rede.amigos.values()) { if (!(g.time < (a.tontoT || 0)) || !a.b || a.b.rag || !this.rival(a) || a.fa?.prot || Math.abs(a.pos.y - pl.pos.y) > 1) continue; const d = a.pos.distanceTo(pl.pos); if (d < m) { m = d; o = a; } } return o; }
  // quem: jogador ou peão; alvo: peão ou jogador
  projecta(quem, alvo) {
    if (this.pr || alvo.st === 'rag') return false; const eu = quem.isPlayer, yaw = Math.atan2(alvo.pos.x - quem.pos.x, alvo.pos.z - quem.pos.z), a = quem.b.toca('projecta', { cola: 0.12 }); if (!a) return false; alvo.b.toca('projectado', { cola: 0.12 }); this.pr = { quem, alvo, a, yaw, d0: Math.hypot(alvo.pos.x - quem.pos.x, alvo.pos.z - quem.pos.z) }; if (alvo.lu) { alvo.lu.preso = true; alvo.lu.tontoT = 0; } if (eu) { const pl = quem; pl.stam = Math.max(0, pl.stam - 0.14); this.r = null; this.cg = 0; this.trocaT = this.g.time; this.g.n.evento('lt', NOMES.indexOf('projecta'), 0, 10); if (alvo.eAmigo) { alvo.tontoT = 0; alvo.lutaT = this.g.time + 8; this.g.n.m.fogo.prot = 0; this.g.n.evento('gj', alvo.id); } } this.voz('esforco', quem); this.som('empurra', 0.4, quem.pos); return true;
  }
  // Outro jogador agarrou alguém: se fui eu, e estou mesmo tonto e ao alcance dele, vou ao chão; se foi outra pessoa, vê-se nela
  agarraram(a, quem) {
    const g = this.g, pl = g.player, F = g.n.m.fogo; if (quem !== g.rede.eu) { const q = g.rede.amigos.get(quem); if (q?.b && !q.b.rag && !q.v) q.b.toca('projectado', { cola: 0.12 }); return; } a.lutaT = g.time + 8;
    if (this.treino || this.pr || this.presa || !a.b || !F?.atinge(a) || !g.n.livre({ sala: false }) || pl.st !== 'foot' || pl.agarrado || g.time > (this.tontoJ || 0) + 0.6 || g.time < this.invJ || a.pos.distanceTo(pl.pos) > 2.8) { g.n.evento('gr', a.id, 1, 0, 0, 0, 50); return; }
    this.interrompe('agarrado'); pl.agarrado = { vx: 0, vz: 0, luta: 0.2 }; F.quem = { a, t: g.time }; this.r = null; this.cg = 0; if (!this.projecta(a, pl)) pl.agarrado = null;
  }
  // Acaba a projecção a meio, seja qual for a razão (um saiu do jogo, um carro derrubou o outro, recomeçou o jogo): ninguém fica preso
  desfaz() { const p = this.pr; if (!p) return; this.pr = null; if (p.solto) return; const { quem, alvo } = p; if (!quem.gone) this.mao(quem, alvo, true); if (alvo.lu) alvo.lu.preso = false; if (alvo.isPlayer) alvo.agarrado = null; if (alvo.eAmigo && alvo.b?.acao?.nome === 'projectado') alvo.b.toca('cambaleia', { cola: 0.1 }); }
  projeccao(dt) {
    const p = this.pr; if (!p) return; const { quem, alvo } = p, g = this.g, q = quem.pos; if (quem.eAmigo && quem.b?.acao?.nome === 'projecta') p.a = quem.b.acao; const a = p.a; if (quem.gone || quem.b?.acao !== a) { this.desfaz(); return; } if (p.solto) return; if (alvo.gone || alvo.st === 'rag' || q.distanceToSquared(alvo.pos) > 12 || (alvo.eAmigo && (!alvo.b || alvo.v))) { this.desfaz(); return; }
    const d = lerp(p.d0, 0.6, smooth(0, 0.13 + p.d0 * 0.07, a.t)), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), k = 1 - Math.exp(-18 * dt); if (quem.eAmigo) { /* quem agarrou joga noutro sítio: sou eu que me chego a ele */ const l = Math.hypot(alvo.pos.x - q.x, alvo.pos.z - q.z) || 1; alvo.yaw += wrapAngle(Math.atan2(q.x - alvo.pos.x, q.z - alvo.pos.z) - alvo.yaw) * k; if (alvo.agarrado) { const f = clamp((d - l) * 9, -4, 4) / l; alvo.agarrado.vx = (alvo.pos.x - q.x) * f; alvo.agarrado.vz = (alvo.pos.z - q.z) * f; } } else {
      quem.yaw = p.yaw; alvo.yaw += wrapAngle(p.yaw + Math.PI - alvo.yaw) * k; const M = alvo.isPlayer ? quem : alvo, s = alvo.isPlayer ? -1 : 1, B = alvo.isPlayer ? alvo.pos : q; M.pos.x += (B.x + fx * d * s - M.pos.x) * k; M.pos.z += (B.z + fz * d * s - M.pos.z) * k; if (M.eAmigo) { /* o lugar que a rede lhe dá vem atrasado: durante a projecção vale o abraço */ const r = M.b.root; p.x = damp(p.x ?? r.position.x, q.x + fx * d, 16, dt); p.z = damp(p.z ?? r.position.z, q.z + fz * d, 16, dt); r.position.set(p.x, M.pos.y, p.z); r.rotation.set(0, p.yaw + Math.PI, 0); } }
    if (a.t > 0.1 && a.t < 0.52) this.mao(quem, alvo); else this.mao(quem, alvo, true); if (a.t < 0.62) return; p.solto = true; const lx = fz, lz = -fx, v = { x: fx * 1.3 + lx * 1.0, y: -0.6, z: fz * 1.3 + lz * 1.0 }, h = { x: fx * 0.7, y: -0.2, z: fz * 0.7 }; this.vibra(1.8); g.player.cam.shake = Math.max(g.player.cam.shake, 1.1); g.n.daqui(0.22, () => { this.som('queda', 1.3, alvo.pos); g.fx.poeira?.(alvo.pos, 7, 1.1); });
    if (alvo.eAmigo) { const b = alvo.b; if (b && !b.rag) { b.ragdoll(V(v.x, v.y, v.z), h, { tensao: 0.7 }); alvo.quedaT = g.time + 1.1; } (g.stats.luta ||= { ko: 0 }).bassula = (g.stats.luta.bassula || 0) + 1; return; }
    if (alvo.isPlayer) { alvo.agarrado = null; const m = this.tira(quem.eAmigo ? g.n.m.fogo.aguenta(quem, 16) : 13); if (quem.eAmigo) g.n.evento('gr', quem.id, 5, 0, Math.round(fx * 100), Math.round(fz * 100), 60); alvo.ragdoll(V(v.x, v.y, v.z), h, { tensao: 0.7, min: 0.9 }); g.n.avisa('bateu', alvo, 13, 'agarrar', quem); if (this.du) this.quedaDuelo(false, m); return; } const lu = alvo.lu; lu.preso = false; const du = this.du?.e === alvo && this.du; lu.hp -= du && du.R.tipo === 'bassula' ? 0 : ACOES.projecta.dano * 1.5; lu.batT = g.time; lu.jaTonto = false; g.n.avisa('bateu', alvo, 24, 'agarrar', quem); if (quem.isPlayer) { (g.stats.luta ||= { ko: 0 }).bassula = (g.stats.luta.bassula || 0) + 1; if (!lu.comecou && !du) this.delito(alvo, 'caiu', 'agarrar', false); }
    if (lu.hp <= 0) { this.ko(alvo, quem, fx, fz, 0.8, 'tronco'); return; } if (g.peds.hit(alvo, v, h, { tensao: 0.6 })) alvo.fica = rnd(1.4, 2.2); if (du) this.quedaDuelo(true, false);
  }
  // Um adversário agarrou o jogador: três toques em E a tempo e solta-se
  apanha(e) { const g = this.g, pl = g.player; if (this.presa || this.pr || pl.agarrado || pl.st !== 'foot' || g.time < this.invJ) return false; this.interrompe('agarrado'); this.presa = { e, t: 0, n: 0 }; pl.agarrado = { vx: 0, vz: 0, luta: 0.5 }; e.lu.modo = 'segura'; e.lu.t = 0; this.som('empurra', 0.5, pl.pos); pl.cam.shake = Math.max(pl.cam.shake, 0.6); return true; }
  soltaPresa() { const p = this.presa, pl = this.g.player; if (!p) return; this.presa = null; pl.agarrado = null; if (!p.e.gone) this.mao(p.e, pl, true); }
  verPresa(dt) {
    const p = this.presa; if (!p) return; const g = this.g, pl = g.player, e = p.e, lu = e.lu; p.t += dt; pl.agarrado && (pl.agarrado.luta = clamp(0.35 + p.n * 0.25, 0, 1));
    if (e.gone || e.st === 'rag' || pl.st !== 'foot' || g.time < lu.stunT || e.pos.distanceToSquared(pl.pos) > 9) { this.soltaPresa(); return; } this.mao(e, pl); { const dx = e.pos.x - pl.pos.x, dz = e.pos.z - pl.pos.z, l = Math.hypot(dx, dz) || 1, k = (1 - Math.exp(-12 * dt)) * (0.82 - l) / l; this.desliza(e, dx * k, dz * k); pl.yaw += wrapAngle(Math.atan2(dx, dz) - pl.yaw) * (1 - Math.exp(-9 * dt)); } if (g.n.accao('soltar', 'Solta-te!', { d: -1, sempre: true })) { p.n++; g.audio.burst(0.05, 900, 300, 0.12); if (p.n >= 3) { this.soltaPresa(); pl.b.toca('solta', { cola: 0.06 }); this.invJ = g.time + 0.5; this.quebra(e, 1.3); lu.kx += (e.pos.x - pl.pos.x) * 3; lu.kz += (e.pos.z - pl.pos.z) * 3; this.voz('esforco', pl); return; } } if (p.t > 0.95) { this.soltaPresa(); pl.agarrado = { vx: 0, vz: 0, luta: 0.2 }; if (!this.projecta(e, pl)) pl.agarrado = null; }
  }
  // Mãos de quem agarra: uma no braço, junto ao ombro, a outra na cintura. solta: larga as duas
  mao(a, b, solta) {
    if (solta) { a.b.segura('E', null); a.b.segura('D', null); return; } const H = a.maosV ||= { E: V(), D: V() }, B = b.b.bones; B[OSSOS.armR].getWorldPosition(H.E); B[OSSOS.spine].getWorldPosition(H.D); const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, l = Math.hypot(dx, dz) || 1, nx = dx / l, nz = dz / l;
    H.E.x += nx * 0.07; H.E.z += nz * 0.07; H.E.y -= 0.07; H.D.x += nx * 0.12 - nz * 0.1; H.D.z += nz * 0.12 + nx * 0.1; a.b.segura('E', H.E); a.b.segura('D', H.D);
  }

  // ---------- Cabeça dos adversários ----------
  // Pancada, tontura e estar preso, para quem quer que seja: devolve o que a pessoa faz agora, ou nada se está livre
  sofre(e, dt) {
    const lu = e.lu, q = this.q, t = this.g.time; if (!lu) return null; q.tx = q.tz = q.sp = 0; q.yaw = undefined; q.k = 9; const pose = lu.pose; if (lu.preso) { pose.speed = 0; pose.tonto = 0; return q; } const kn = Math.hypot(lu.kx, lu.kz); if (kn > 0.04) { this.desliza(e, lu.kx * dt, lu.kz * dt); const k = Math.exp(-6 * dt); lu.kx *= k; lu.kz *= k; } const tonto = t < lu.tontoT; if (!lu.ko) pose.tonto = tonto && t > lu.stunT - 0.15 ? 1 : 0; if (t >= lu.stunT && !tonto) return null;
    pose.speed = Math.min(2.2, kn); pose.carga = pose.agarra = 0; pose.bloqueio = 0; pose.guarda = tonto ? 0 : lu.hostil ? lu.guarda : 0; if (lu.modo === 'golpe' || lu.modo === 'prepara' || lu.modo === 'entra' || lu.modo === 'segura') { lu.modo = 'recua'; lu.t = 0; lu.recD = 0.35; } if (tonto && kn < 0.4) { const s = Math.sin(t * 1.7 + lu.passo * 9) * 0.32; this.desliza(e, Math.cos(e.yaw) * s * dt, -Math.sin(e.yaw) * s * dt); pose.speed = Math.abs(s); } if (lu.alvo && !tonto && lu.hostil) q.yaw = Math.atan2(lu.alvo.pos.x - e.pos.x, lu.alvo.pos.z - e.pos.z), q.k = 5; return q;
  }
  // Anda sem entrar em paredes nem carros
  desliza(e, dx, dz) { const l = Math.hypot(dx, dz); if (l < 1e-5) return; const h = this.g.phys.cast(e.pos.x, e.pos.y + 0.75, e.pos.z, dx / l, 0, dz / l, l + 0.32, G.RAY_WHEEL, null, true); if (h) { const nx = h.normal.x, nz = h.normal.z, d = dx * nx + dz * nz; if (d < 0) { dx -= nx * d; dz -= nz * d; } if (h.timeOfImpact < 0.2) { dx += nx * 0.01; dz += nz * 0.01; } } e.pos.x += dx; e.pos.z += dz; }
  anda(e, vx, vz, dt, k = 8) { const lu = e.lu; lu.vx = damp(lu.vx, vx, k, dt); lu.vz = damp(lu.vz, vz, k, dt); let dx = lu.vx * dt, dz = lu.vz * dt; for (const o of this.lutam) { if (o === e || o.st === 'rag') continue; const x = e.pos.x - o.pos.x, z = e.pos.z - o.pos.z, d2 = x * x + z * z; if (d2 < 1 && d2 > 1e-4) { const d = Math.sqrt(d2), f = Math.min((1 - d) * 5, 2.6) * dt; dx += x / d * f; dz += z / d * f; } } this.desliza(e, dx, dz); lu.pose.speed = Math.hypot(lu.vx, lu.vz); }
  // Cada um procura o seu lado: afasta-se do companheiro que estiver no mesmo ângulo. Devolve para onde rodar e se há espaço para entrar
  lado(e, T) { const a = Math.atan2(e.pos.x - T.pos.x, e.pos.z - T.pos.z); let m = 9, s = 0; for (const o of this.lutam) { if (o === e || !o.lu.hostil || o.lu.alvo !== T || o.st === 'rag') continue; const d = wrapAngle(a - Math.atan2(o.pos.x - T.pos.x, o.pos.z - T.pos.z)); if (Math.abs(d) < m) { m = Math.abs(d); s = d >= 0 ? 1 : -1; } } this.folga = m; if (m < 1.15) return s;
    // Ninguém fica plantado entre a câmara e o jogador
    if (T.isPlayer) { const c = this.g.camera.position, d = wrapAngle(a - Math.atan2(c.x - T.pos.x, c.z - T.pos.z)); if (Math.abs(d) < 0.85) return d >= 0 ? 1 : -1; } return 0; }
  atacam(T, menos) { let n = 0; for (const o of this.lutam) if (o !== menos && o.lu.hostil && o.lu.alvo === T && /^(entra|prepara|golpe|segura)$/.test(o.lu.modo)) n++; return n; }
  cabeca(e, dt) {
    const g = this.g, lu = e.lu, pose = lu.pose, t = g.time, s = this.sofre(e, dt); if (s) return s; const q = this.q; lu.t += dt; lu.prox -= dt; lu.folgo = Math.min(1, lu.folgo + dt * 0.12); if (!lu.hostil) return this.resto(e, dt);
    const T = lu.alvo, S = LUTADORES[lu.estilo], du = this.du?.e === e ? this.du : null; if (!T || T.gone || T.lu?.ko || (T.lu && !T.lu.hostil && T.lu.modo)) { this.venceu(e); return q; } const car = T.isPlayer ? T.car : null, TP = car ? car.pos : T.pos, dx = TP.x - e.pos.x, dz = TP.z - e.pos.z, D = Math.hypot(dx, dz) || 1e-3, ux = dx / D, uz = dz / D;
    if (D < 11) lu.vistoT = t; if (!du && (D > 34 || t - lu.vistoT > 7 || (T.isPlayer && (g.dying || g.cut)))) { this.venceu(e, true); return q; } lu.olho.set(TP.x, TP.y + 1.55, TP.z); pose.olha = lu.olho; pose.guarda = D < 7.5 ? lu.guarda : 0; pose.canhoto = lu.canhoto; pose.cansaco = clamp(0.8 - lu.hp / lu.max, 0, 0.7); pose.bloqueio = t < lu.guardaAte ? 1 : 0; pose.carga = pose.agarra = 0; q.yaw = Math.atan2(dx, dz); q.k = 10; if (lu.arma) { const r = g.n.m.armas?.adversario?.(e, dt, lu, car, D, ux, uz); if (r) return r; } if (car) return this.noCarro(e, car, D, ux, uz, dt);
    const m = lu.modo, vai = x => { lu.modo = x; lu.t = 0; }; if (du && du.fase !== 'luta') { this.anda(e, 0, 0, dt); vai('roda'); return q; }
    if (T.st === 'rag' || T.st === 'ergue') { const v = D < 2.4 ? -1.3 : 0; this.anda(e, ux * v, uz * v, dt); lu.prox = Math.max(lu.prox, 0.7); if (m !== 'roda') { vai('roda'); this.diz(e, FALA.caido, 0.3); } return q; }
    if (m === 'encara') { const v = D > 1.9 ? 1.3 : 0; this.anda(e, ux * v, uz * v, dt); if (lu.t > lu.espera || D < 1.5) vai('roda'); return q; }
    if (D > S.dist + 2.2 && m !== 'golpe' && m !== 'segura') { if (m !== 'vem') vai('vem'); q.tx = dx; q.tz = dz; q.sp = D > 6 ? 5.3 : 3.7; q.yaw = undefined; pose.speed = e.sp; lu.vx = ux * e.sp; lu.vz = uz * e.sp; return q; } if (m === 'vem') { vai('roda'); lu.prox = Math.min(lu.prox, rnd(0.1, 0.7)); e.sp = 0; }
    if (lu.modo === 'roda') { lu.giraT -= dt; if (lu.giraT < 0) { lu.giraT = rnd(0.8, 2.3); lu.gira = pick([1, -1, 1, -1, 0]); } const n = this.atacam(T, e), sai = this.lado(e, T), R = S.dist + (n > 1 ? 0.6 : 0) + (lu.hp < lu.max * 0.4 ? 0.5 : 0), r = clamp((D - R) * 1.7, -1.7, 2), w = sai ? sai * 1.6 : lu.gira * lu.passo; this.anda(e, ux * r - uz * w, uz * r + ux * w, dt); if (lu.prox <= 0) { if (n < (this.folga < 0.6 ? 1 : 2) && !(T.isPlayer && (this.presa || this.pr))) { lu.serie = this.serie(S); lu.si = 0; vai('entra'); } else lu.prox = rnd(0.25, 0.7); } return q; }
    if (m === 'entra') { const nome = lu.serie[lu.si], al = nome === 'agarra' ? 0.95 : ACOES[nome].alcance * 0.95; if (D <= al + 0.14) { vai('prepara'); lu.prepD = (nome === 'agarra' ? 0.42 : ACOES[nome].dano > 11 ? 0.4 : 0.24) * rnd(0.85, 1.2) * (lu.estilo === 'boxe' ? 0.75 : 1); if (T.isPlayer) this.vemGolpe = t; } else if (lu.t > 1.5) { lu.prox = rnd(0.3, 0.9); vai('roda'); } this.anda(e, ux * 2.9, uz * 2.9, dt, 10); return q; }
    if (m === 'prepara') { const nome = lu.serie[lu.si], pes = nome === 'agarra'; if (pes) pose.agarra = 1; else pose.carga = /directo|ganchoD|bomba|bastonada/.test(nome) ? 0.5 : 0.18; const v = D > 0.95 ? 0.7 : 0; this.anda(e, ux * v, uz * v, dt, 9); if (lu.t < lu.prepD) return q; if (pes) { if (D < 1.25 && (T.isPlayer ? this.apanha(e) : this.projecta(e, T))) { if (!T.isPlayer) { lu.modo = 'golpe'; lu.r = null; } } else { lu.recD = 0.7; vai('recua'); } } else this.golpeia(e, nome); return q; }
    if (m === 'segura') { this.anda(e, 0, 0, dt, 14); pose.agarra = 1; if (!this.presa && !this.pr) { lu.recD = 0.6; vai('recua'); } return q; }
    if (m === 'golpe') {
      const r = lu.r, a = r?.a; if (this.pr?.quem === e) { pose.speed = 0; q.yaw = undefined; return q; } if (!a || e.b.acao !== a) { lu.recD = rnd(0.45, 0.8); vai('recua'); return q; } if (!r.feito) { const v = clamp((D - r.ac.alcance * 0.84) / Math.max(0.05, (r.ac.bate - a.t) / a.vel), -0.6, 3.3); this.anda(e, ux * v, uz * v, dt, 24); return q; }
      this.anda(e, 0, 0, dt, 12); if (a.t >= a.ac.livre) { const x = lu.serie[++lu.si]; if (x && x !== 'agarra' && D < ACOES[x].alcance + 0.7) this.golpeia(e, x); else { lu.recD = rnd(0.45, 0.9); vai('recua'); } } return q;
    }
    if (m === 'recua') { const v = lu.t < 0.5 ? 1.9 : 0.5; this.anda(e, -ux * v, -uz * v, dt); if (lu.t > (lu.recD || 0.6)) { const x = clamp(lu.hp / lu.max, 0.4, 1); lu.prox = rnd(...S.ritmo) * (1.35 - x * 0.35); vai('roda'); } return q; } vai('roda'); return q;
  }
  serie(S) { let w = 0; for (const [, p] of S.series) w += p; let r = Math.random() * w; for (const [s, p] of S.series) if ((r -= p) <= 0) return s; return S.series[0][0]; }
  golpeia(e, nome) { const lu = e.lu; lu.r = this.bate(e, nome, lu.alvo, { espelho: lu.canhoto, vel: lu.estilo === 'boxe' ? 0.95 : 0.85, mult: 1 }); lu.modo = lu.r ? 'golpe' : 'recua'; lu.t = 0; }
  // Ao ver vir um golpe: protege-se ou sai da frente. Quem já levou alguns seguidos protege-se mais
  pressente(e, r) {
    const lu = e.lu, t = this.g.time; if (!lu?.hostil || t < lu.stunT || t < lu.tontoT || lu.preso || e.st === 'rag') return; if (lu.modo === 'golpe' && lu.r && !lu.r.feito) return; const S = LUTADORES[lu.estilo] || LUTADORES.rua, x = Math.random(), dT = r.ac.bate / r.a.vel;
    if (x < S.esquiva && lu.folgo > 0.3) { const f = pick(['T', 'T', 'E', 'D']), yaw = e.yaw, s = f === 'T' ? Math.PI : f === 'E' ? Math.PI / 2 : -Math.PI / 2; e.b.toca('esquiva' + f, { cola: 0.05 }); lu.invT = t + dT + 0.12; lu.kx += Math.sin(yaw + s) * 4.2; lu.kz += Math.cos(yaw + s) * 4.2; lu.folgo -= 0.14; } else if (x < S.esquiva + Math.min(0.8, S.defesa + lu.seg * 0.1)) lu.guardaAte = t + dT + rnd(0.25, 0.6);
  }
  // Depois da luta: levanta-se tonto, rende-se, queixa-se ou foge
  resto(e, dt) {
    const lu = e.lu, q = this.q, pose = lu.pose, A = lu.alvo?.pos || this.g.player.pos, dx = e.pos.x - A.x, dz = e.pos.z - A.z, D = Math.hypot(dx, dz) || 1e-3; pose.guarda = pose.bloqueio = pose.carga = pose.agarra = 0; pose.cansaco = 0; pose.olha = undefined; const sai = (v, seg) => { if (e.sala) { const w = lu.t < 1.8 ? Math.min(v, 1.3) : 0; this.anda(e, dx / D * w, dz / D * w, dt); q.yaw = Math.atan2(-dx, -dz); if (lu.t > Math.min(seg, 4.5)) this.larga(e, 'idle'); return; } q.tx = dx / D + Math.sin(lu.passo * 20) * 0.5; q.tz = dz / D + Math.cos(lu.passo * 20) * 0.5; q.sp = v; pose.speed = e.sp; if (lu.t > seg) this.larga(e); };
    if (lu.modo === 'ko') { if (lu.t0 !== e.t0) lu.t0 = e.t0; pose.tonto = clamp(1.1 - lu.t / 5, 0, 1); if (lu.t < 0.4) this.diz(e, FALA.acorda, 0.4); if (lu.t < 1.2) { pose.speed = 0; return q; } sai(lu.t < 5 ? 0.9 : 1.4, 8); return q; }
    if (lu.modo === 'desiste') { pose.maosAoAr = lu.t < 2.4 ? 1 : 0; if (lu.t < 2.4) { q.yaw = Math.atan2(-dx, -dz); const v = D < 3 ? 1.1 : 0.2; this.anda(e, dx / D * v, dz / D * v, dt); pose.guarda = 'neutro'; } else sai(1.6, 8); return q; }
    if (lu.modo === 'queixa') { q.yaw = Math.atan2(-dx, -dz); pose.guarda = lu.t < 2.2 ? 'medroso' : 0; const v = D < 3.2 ? 1.5 : 0; this.anda(e, dx / D * v, dz / D * v, dt); if (lu.t > 2.6) { lu.modo = 'sai'; lu.t = 0; } return q; }
    if (lu.modo === 'foge') { if (lu.t < 0) { pose.speed = 0; return q; } sai(5, 6.5); return q; } if (lu.modo === 'sai') { sai(1.5, 5); return q; } this.larga(e); return null;
  }
  venceu(e, longe) { const lu = e.lu, f = lu.aoFim; lu.aoFim = null; lu.hostil = false; lu.modo = 'sai'; lu.t = 0; if (!longe) this.diz(e, FALA.ganhou, 0.6); f?.(longe ? 'longe' : 'ganhou'); }
  // O jogador meteu-se no carro: umas pancadas na chapa e desiste
  noCarro(e, v, D, ux, uz, dt) { const lu = e.lu, q = this.q, l = v.local(e.pos, t2), fora = Math.max(Math.abs(l.x) - v.S.W / 2, Math.abs(l.z) - v.S.L / 2); if (v.speed > 3 || v.boat || (lu.carro || 0) > 3) { this.venceu(e, true); return q; } if (fora > 0.85) { q.tx = ux; q.tz = uz; q.sp = D > 7 ? 5 : 2.6; q.yaw = undefined; lu.pose.speed = e.sp; return q; } this.anda(e, 0, 0, dt); lu.vistoT = this.g.time; if (lu.prox <= 0) { lu.prox = rnd(1.4, 2.2); lu.carro = (lu.carro || 0) + 1; this.diz(e, FALA.carro, 0.8); const r = this.bate(e, 'frontal', null, { vel: 0.9 }); if (r) { r.feito = true; this.g.n.daqui(0.34, () => { if (!v.removed && e.b.acao === r.a) this.coisas(r, ux, uz); }); } } return q; }

  // ---------- Objectos, chapa e vidros ----------
  coisas(r, fx, fz) {
    const g = this.g, q = r.quem, P = q.pos, z = r.ac.zona, alt = z === 'cabeca' ? 1.22 : z === 'tronco' ? 0.86 : 0.46, h = g.phys.cast(P.x, P.y + alt, P.z, fx, -0.04, fz, r.ac.alcance + 0.3, G.RAY_ALL, null, true); if (!h) return false; const o = g.phys.owner.get(h.collider.handle), X = V(P.x + fx * h.timeOfImpact, P.y + alt - 0.04 * h.timeOfImpact, P.z + fz * h.timeOfImpact), k = r.ac.forca * (r.o.kf || 1), pe = r.ac.som === 'pontape', b = q.b;
    b.pausa = 0.04; if (q.isPlayer) g.player.cam.shake = Math.max(g.player.cam.shake, 0.2 + k * 0.4); if (o?.wheels) { this.chapa(o, X, h.normal, r, k); return true; } if (o?.rag) return false;
    if (o?.prop) { const M = o.d.mass; if (o.fixed) { if (o.d.brk < 1200 && k > 0.9) g.props.break(o, { x: fx * 60, y: 30, z: fz * 60 }, X); else b.reage({ zona: 'tronco', x: -fx, z: -fz, forca: 0.3 }); } else { const J = Math.min(M * 5.5, (pe ? 150 : 90) * k); o.body.applyImpulseAtPoint({ x: fx * J, y: J * (pe ? 0.34 : 0.2), z: fz * J }, X, true); } this.som(o.d.metal ? 'chapa' : 'soco', 0.4 + k * 0.4, X); return true; }
    if (g.n.m.estragos?.golpe(h.collider.handle, X, fx, fz, r, k)) { b.reage({ zona: 'tronco', x: -fx, z: -fz, forca: 0.2 }); return true; } this.som('soco', 0.3, X); g.fx.poeira?.(X, 2, 0.35); b.reage({ zona: 'tronco', x: -fx, z: -fz, forca: 0.35 }); return true;
  }
  chapa(v, X, N, r, k) {
    const g = this.g, pe = r.ac.som === 'pontape', eu = r.quem.isPlayer, forte = pe || r.nome === 'bomba' || r.o.tipo === 'bastao' || r.ac.som === 'bastao'; if (!v.remoto) { const dv = forte ? 0.75 + k * 0.55 : 0.46; v.dent(X, N, dv); v.health -= forte ? 1.6 * k : 0.3; v.body.wakeUp?.(); v.body.applyImpulseAtPoint({ x: -N.x * 260 * k, y: 0, z: -N.z * 260 * k }, X, true); } this.som('chapa', k, X); const vidro = forte && !v.remoto && this.parteVidro(v, X); if (vidro) { this.som('vidro', 1, X); g.fx.vidro?.(X, 24); } if (!eu) return;
    if (!v.owned && v.driver !== 'player' && g.time > (v.alarmeT || 0)) { v.alarmeT = g.time + 12; const w = this.testemunha(X), ai = v.ai && v.driver === v.ai; if (ai) { g.aiHorn = 0.7; if (v.ai.mode === 'traffic') g.vida?.fala.diz({ pos: v.pos }, 'Epá, o meu carro!', 2, 1.9); } else { v.hazard = true; for (let i = 0; i < 6; i++) g.n.daqui(i * 0.9, () => { if (!v.removed && v.driver !== 'player') g.audio.toca?.('a_buzina', { v: 0.7, x: v.pos.x, y: v.pos.y + 0.8, z: v.pos.z, raio: 60 }); }); g.n.daqui(6, () => { if (!v.removed && !v.driver) v.hazard = false; }); } if (w && g.police.on !== false) g.n.avisa('crime', 'estrago', { x: X.x, z: X.z, grau: vidro ? 0.3 : 0.12, autor: g.player, porque: vidro ? 'Partiste o vidro de um carro' : 'Estragaste um carro' }); }
  }
  // O vidro lateral mais perto da pancada fica partido: escuro, baço e metido para dentro
  parteVidro(v, X) {
    if (v.boat || !v.S?.roof || !v.mesh.geometry?.attributes?.aMat) return false; const S = v.S, l = v.local(X, t2); if (l.y < S.H * 0.42 || Math.abs(l.x) < S.W * 0.3 || l.z < S.rr - 0.3 || l.z > S.rf + 0.7) return false; const lim = [S.roof[0][0], S.rr, ...(S.pillars || []), S.rf, S.roof[S.roof.length - 1][0]].sort((a, b) => a - b); let a = lim[0], b = lim[lim.length - 1]; for (const p of lim) { if (p <= l.z) a = p; else { b = p; break; } }
    if (!v.ownGeo) { v.mesh.geometry = v.mesh.geometry.clone(); v.ownGeo = true; v.orig = v.mesh.geometry.attributes.position.array.slice(); } const g = v.mesh.geometry.attributes, M = g.aMat.array, p = g.position.array, c = g.color.array, sx = Math.sign(l.x); let n = 0; for (let i = 0, k = p.length / 3; i < k; i++) { const m = i * 4, q = i * 3; if (Math.abs(M[m] - 0.55) > 0.01 || Math.abs(M[m + 1] - 0.05) > 0.01 || M[m + 3] > 0 || p[q] * sx < 0.3 || p[q + 2] < a - 0.02 || p[q + 2] > b + 0.02) continue; n++; M[m] = 0; M[m + 1] = 0.95; c[q] = c[q + 1] = c[q + 2] = 0.006; p[q] *= 0.955; } if (!n) return false; g.aMat.needsUpdate = g.position.needsUpdate = g.color.needsUpdate = true; v.dents++; v.vidros = (v.vidros || 0) + 1; return true;
  }
  // Encontrão a correr (chamado por player.js). Verdadeiro: já foi tratado
  encontrao(e, v0) { const lu = this.ficha(e), P = this.g.player.pos, dx = e.pos.x - P.x, dz = e.pos.z - P.z, l = Math.hypot(dx, dz) || 1; if (!this.podeFerir(e) || lu.preso) return false; const t = this.g.time, outra = t - (lu.encT || -99) < 12; lu.encT = t; if (lu.hostil) { lu.kx += dx / l * v0 * 0.5; lu.kz += dz / l * v0 * 0.5; lu.stunT = t + 0.35; e.b.toca('cambaleia', { cola: 0.06 }); return true; } e.b.toca('cambaleia', { cola: 0.08, espelho: Math.random() < 0.5 }); if (outra && lu.coragem > 0.6 && !e.officer && !e.keep) this.hostil(e, { estilo: 'rua', fala: 'Outra vez? Agora vais ver!', comecou: true }); else this.diz(e, FALA.encontrao, 0.8, 2); return true; }

  // ---------- Roda de gente ----------
  vibra(k) { const A = this.arena; if (!A.on) return; for (const e of this.pub) { const p = e.pub; if (p && Math.random() < 0.7) { p.modo = Math.random() < 0.75 ? 'torce' : 'aplaude'; p.t = rnd(0.8, 1.8); } } if (this.pub.length > 1) { const e = pick(this.pub), a = this.g.audio, v = 1 / (1 + e.pos.distanceTo(this.g.camera.position) * 0.12); if (a.voz) a.voz('claque', e.pos.x, e.pos.y + 1.5, e.pos.z); else { a.burst(0.45, 760, 420, 0.05 * k * v, 'bandpass', 1.4); a.burst(0.5, 1250, 700, 0.03 * k * v, 'bandpass', 2, 0.04); } if (k > 1.9) this.diz(e, FALA.ko, 0.7); else this.diz(e, FALA.torce, 0.35); } }
  gerePublico(dt) {
    const g = this.g, A = this.arena, pl = g.player, T = this.trancado, B = this.briga; let x, z, on = false; if (T && g.time - this.trocaT < 7) { x = (pl.pos.x + T.pos.x) / 2; z = (pl.pos.z + T.pos.z) / 2; on = true; } else if (this.du) { x = this.du.x; z = this.du.z; on = true; } else if (B) { x = (B.a.pos.x + B.b.pos.x) / 2; z = (B.a.pos.z + B.b.pos.z) / 2; on = true; }
    if (on) { if (!A.on) { A.on = true; A.x = x; A.z = z; A.t = 0; } A.x = damp(A.x, x, 1.6, dt); A.z = damp(A.z, z, 1.6, dt); A.t += dt; A.fim = 0; } else if (A.on && (A.fim += dt) > 3) A.on = false; for (let i = this.pub.length - 1; i >= 0; i--) { const e = this.pub[i]; if (e.gone || !e.pub) this.pub.splice(i, 1); } if (!A.on) return;
    this.pubT -= dt; if (this.pubT > 0 || A.t < 1.4) return; this.pubT = 0.45; const max = this.du?.R.publico ?? Math.min(8, 3 + Math.round(A.t / 3)); if (this.pub.length >= max || g.police.level > 1 || g.n.dentro) return; let m = 22, o = null; for (const e of g.peds.list) { if (e.ia || e.keep || e.officer || e.sala || e.pub || e.lu?.meu || (e.st !== 'walk' && e.st !== 'idle')) continue; const d = Math.hypot(e.pos.x - A.x, e.pos.z - A.z); if (d < m) { m = d; o = e; } } if (o) this.chamaPub(o);
  }
  chamaPub(e) {
    const A = this.arena, a0 = Math.atan2(e.pos.x - A.x, e.pos.z - A.z); let m = -9, a = a0; for (let i = 0; i < 12; i++) { const c = a0 + i * 0.5236; let s = 9; for (const o of this.pub) s = Math.min(s, Math.abs(wrapAngle(o.pub.a - c))); s = Math.min(s, 0.75) - Math.abs(wrapAngle(c - a0)) * 0.12; if (s > m) { m = s; a = c; } } const y = this.g.city.ground(A.x, A.z) + 0.9; let r = rnd(3.7, 4.9); const h = this.g.phys.cast(A.x, y, A.z, Math.sin(a), 0, Math.cos(a), r + 0.4, G.RAY_WHEEL); if (h) r = h.timeOfImpact - 0.55; if (r < 2.7) return;
    const vend = /^(zunga|mama)/.test(e.b.look); e.pub = { a, r: r + (vend ? 0.7 : 0), t: 0, modo: '', vend, la: false, ia: e.ia, pose: e.poseExtra, olho: V(), p: { speed: 0, torce: 0, aplaude: 0, filma: 0 }, fim: rnd(0.3, 2.4) }; e.ia = this.plateia; e.poseExtra = e.pub.p; if (e.st === 'walk') e.st = 'idle'; e.wt = 1e9; this.pub.push(e);
  }
  soltaPub(e) { const p = e.pub; if (!p) return; e.pub = null; e.ia = p.ia; e.poseExtra = p.pose; e.wt = 1; p.tel?.removeFromParent(); const i = this.pub.indexOf(e); if (i >= 0) this.pub.splice(i, 1); if (e.st === 'idle' && e.L) { const lu = this.ficha(e); lu.ant = null; const m = lu.meu; lu.meu = true; lu.ant = { ia: p.ia, pose: p.pose, senta: e.senta, danca: e.danca }; this.larga(e, 'walk'); lu.meu = m && false; } }
  telefone(e, on) { const p = e.pub; if (on && !p.tel) { this.geoTel ||= (() => { const k = new GB(); k.box(-0.038, -0.078, -0.006, 0.038, 0.078, 0.004, [0.02, 0.02, 0.025], null, true); k.box(-0.034, -0.07, 0.004, 0.034, 0.07, 0.0055, [0.35, 0.55, 0.62], null, true); return k.build(); })(); p.tel = new THREE.Mesh(this.geoTel, this.g.M.prop); p.tel.position.set(0, -0.09, 0.035); p.tel.rotation.set(-1.45, 0, 0); } if (p.tel) { if (on && !p.tel.parent) e.b.bones[10].add(p.tel); else if (!on && p.tel.parent) p.tel.removeFromParent(); } }
  assiste(e, dt) {
    const p = e.pub, A = this.arena, q = this.q2, g = this.g; if (!p) { e.ia = undefined; return null; } if (e.lu?.meu) return null; if (e.st === 'flee') { this.soltaPub(e); return null; } q.tx = q.tz = q.sp = 0; q.yaw = undefined; if (!A.on && (p.fim -= dt) < 0) { this.soltaPub(e); return null; } let r = p.r; const S = p.p, x = A.x + Math.sin(p.a) * r, z = A.z + Math.cos(p.a) * r; let dx = x - e.pos.x, dz = z - e.pos.z, d = Math.hypot(dx, dz);
    // Quem luta chegou perto demais: recua
    for (const o of [g.player, this.trancado]) { if (!o || o.car) continue; const ox = e.pos.x - o.pos.x, oz = e.pos.z - o.pos.z, D = Math.hypot(ox, oz); if (D < 1.7 && D > 0.01) { dx = ox; dz = oz; d = 1; p.la = false; } }
    if (d > (p.la ? 1.3 : 0.4)) { p.la = false; q.tx = dx; q.tz = dz; q.sp = d > 5 ? 3 : 1.4; S.speed = e.sp; S.torce = S.aplaude = S.filma = 0; S.olha = undefined; if (p.tel) this.telefone(e, false); return q; } p.la = true; S.speed = e.sp; q.yaw = Math.atan2(A.x - e.pos.x, A.z - e.pos.z); S.olha = p.olho.set(A.x, e.pos.y + 1.35, A.z); p.t -= dt;
    if (p.t < 0) { p.t = rnd(1.8, 4.5); const u = Math.random(); p.modo = p.vend ? (u < 0.25 ? 'aplaude' : '') : u < 0.3 ? 'filma' : u < 0.52 ? 'torce' : u < 0.66 ? 'aplaude' : ''; if (A.on) this.diz(e, p.vend ? FALA.acalma : p.modo === 'filma' ? FALA.filma : p.modo ? FALA.torce : FALA.acalma, 0.22, 2); } for (const k of ['torce', 'aplaude', 'filma']) S[k] = p.modo === k && A.on ? 1 : 0; this.telefone(e, S.filma > 0); return q;
  }
  espalha(x, z, r = 34) { for (const e of [...this.pub]) if (Math.hypot(e.pos.x - x, e.pos.z - z) < r) this.soltaPub(e); this.g.peds.scare({ x, z }, r); this.arena.on = false; }

  // ---------- Maka na rua: duas pessoas que se pegam; pode-se separar ----------
  maka(a, b) {
    const g = this.g; if (this.briga || !a || !b) return false; if (!this.hostil(a, { alvo: b, estilo: pick(['rua', 'rua', 'boxe', 'bassula']), coragem: rnd(0.3, 0.6), forca: 0.8, espera: rnd(1.4, 2.4), fala: pick(['O meu troco, wi! Dá o meu troco!', 'Me pisaste e nem falas nada?', 'Esse lugar na fila era meu!']) }) || !this.hostil(b, { alvo: a, estilo: pick(['rua', 'medroso', 'rua']), coragem: rnd(0.2, 0.5), forca: 0.75, espera: 2.2, fala: '' })) return false; this.briga = { a, b, t: 0, viu: false }; g.n.daqui(1.4, () => { b.lu.falaT = 0; this.falaT = 0; this.diz(b, ['Xé, não arranjes maka!', 'Dá um toque, wi!', 'Eu? Tás a falar comigo?'], 1); }); return true;
  }
  verBriga(dt) {
    const g = this.g, B = this.briga; if (!B) { this.makaT -= dt; if (this.makaT > 0) return; this.makaT = 20; const h = g.sky.hour; if (!g.n.livre({ carro: true }) || g.missions.run || g.n.act || this.du || g.police.level || this.perto || g.n.dentro || h < 7 || g.density === 0) return; const P = g.focus; let a = null; for (const e of g.peds.list) { if (e.ia || e.keep || e.officer || e.sala || e.st !== 'walk' || this.respeito(e.pos)) continue; const d = e.pos.distanceTo(P); if (d < 12 || d > 36 || !this.ficha(e).homem) continue; if (a && a.pos.distanceTo(e.pos) < 9) { if (this.maka(a, e)) this.makaT = rnd(260, 480); return; } a ||= e; } return; }
    B.t += dt; const { a, b } = B, fim = !a.lu?.hostil && !b.lu?.hostil || a.gone || b.gone; if (fim || B.t > 40) { for (const e of [a, b]) if (!e.gone && e.lu?.hostil) this.venceu(e); this.briga = null; return; } if (B.t > 7 && !B.viu) { B.viu = true; if (this.testemunha(a.pos, b)) g.n.avisa('crime', 'rixa', { x: a.pos.x, z: a.pos.z, grau: 0.2, autor: a }); }
    const P = g.player.pos, d = Math.hypot((a.pos.x + b.pos.x) / 2 - P.x, (a.pos.z + b.pos.z) / 2 - P.z); if (d < 2.7 && g.n.livre() && a.lu.hostil && b.lu.hostil && g.n.accao('separa', 'Separar os dois', { d })) { g.player.b.toca('empurrao', { cola: 0.1 }); g.stats.paz = (g.stats.paz || 0) + 1; for (const e of [a, b]) { const lu = e.lu; e.b.toca('cambaleia', { cola: 0.1 }); lu.kx += (e.pos.x - P.x) * 1.6; lu.kz += (e.pos.z - P.z) * 1.6; lu.stunT = g.time + 0.5; lu.falaT = this.falaT = 0; this.diz(e, FALA.paz, 1, 2.6); lu.hostil = false; lu.modo = 'desiste'; lu.t = 1.4; } this.briga = null; g.hud.toast('Separaste a maka. Boa!', 'bom'); g.n.avisa('paz', a, b); this.vibra(1); }
  }

  // ---------- Duelos: treinos, desafios e torneios ----------
  // { nome, look, variante, corpo, estilo, vida, forca, x, z, yaw, regras: { tipo: 'livre'|'bassula', tempo, quedas, raio, publico, titulo } }
  // resolve com { ganhou, motivo: 'ko|desistiu|queda|tempo|fugiu|interrompido|impossivel', tempo, quedas: [minhas, dele], corpo }
  duelo(o = {}) {
    const g = this.g, pl = g.player, R = { tipo: 'livre', tempo: 120, quedas: 2, raio: 8, publico: 8, ...o.regras }; if (this.du || g.dying || pl.car) return Promise.resolve({ ganhou: false, motivo: 'impossivel', tempo: 0, quedas: [0, 0], corpo: null }); const x = o.x ?? pl.pos.x + Math.sin(pl.yaw) * 3, z = o.z ?? pl.pos.z + Math.cos(pl.yaw) * 3; let e = o.corpo; if (!e) { e = g.peds.spawn({ pos: V(x, o.y ?? (pl.pos.y > 100 || g.n.dentro ? pl.pos.y : g.city.ground(x, z)), z), look: o.look || pick(['p0', 'p2', 'p6', 'p8', 'p10', 'p12']), set: { keep: true, st: 'idle', L: null, ...(o.variante !== undefined ? { variante: o.variante } : null), ...(g.n.dentro ? { chao: pl.pos.y, sala: g.n.dentro.id } : null) } }); if (!e) return Promise.resolve({ ganhou: false, motivo: 'impossivel', tempo: 0, quedas: [0, 0], corpo: null }); e.yaw = o.yaw ?? Math.atan2(pl.pos.x - x, pl.pos.z - z); }
    const bas = R.tipo === 'bassula', amigo = e.friend; e.friend = false; this.hostil(e, { estilo: o.estilo || (bas ? 'bassula' : 'rua'), forca: o.forca || 1, vida: bas ? o.vida || 34 : o.vida, coragem: o.coragem ?? 0.9, comecou: true, fala: '', foge: false }); return new Promise(ok => { this.du = { e, R, ok, nome: o.nome || 'Adversário', t: 0, ct: 2.4, fase: 'conta', q: [0, 0], x: (x + pl.pos.x) / 2, z: (z + pl.pos.z) / 2, vida0: pl.health, fora: 0, amigo }; pl.health = 100; pl.stam = 1; this.trocaT = g.time; g.hud.banner(R.titulo || o.nome || 'Desafio', bas ? `Ganha quem fizer ${R.quedas} derrubes` : 'Prepara-te'); });
  }
  verDuelo(dt) {
    const D = this.du; if (!D) return; const g = this.g, pl = g.player; if (D.e.gone) { this.fimDuelo(false, 'interrompido'); return; } if (D.fase === 'conta') { D.ct -= dt; if (D.ct <= 0) { D.fase = 'luta'; D.e.lu.prox = rnd(0.5, 1); g.audio.voz?.('apito', pl.pos.x, pl.pos.y, pl.pos.z); g.audio.tone(1400, 1500, 0.22, 0.08, 'square'); g.hud.banner('Vai!', '', 'bom'); } return; } D.t += dt; this.trocaT = g.time; if (D.fase === 'pausa') { D.ct -= dt; if (D.ct <= 0 && pl.st === 'foot' && D.e.st !== 'rag' && D.e.st !== 'ergue') { D.fase = 'luta'; D.e.lu.prox = rnd(0.6, 1.2); } return; }
    const d = Math.hypot(pl.pos.x - D.x, pl.pos.z - D.z); if (d > D.R.raio + 2 || pl.car) { if (!D.fora) g.hud.toast('Volta para a roda!', 'alerta'); D.fora += dt; if (D.fora > 5) this.fimDuelo(false, 'fugiu'); } else D.fora = 0; if (D.t > D.R.tempo) { const a = pl.health / 100, b = D.e.lu.hp / D.e.lu.max; this.fimDuelo(D.R.tipo === 'bassula' ? D.q[0] > D.q[1] : a > b, 'tempo'); }
  }
  // Uma queda num duelo: na bassula conta para o resultado
  quedaDuelo(minha, semForcas) { const D = this.du; if (!D) return; if (D.R.tipo !== 'bassula') { if (semForcas) this.fimDuelo(false, 'ko'); return; } if (D.fase !== 'luta') return; D.q[minha ? 0 : 1]++; const g = this.g; D.e.lu.hp = D.e.lu.max; g.player.health = Math.max(g.player.health, 60); if (D.q[0] >= D.R.quedas || D.q[1] >= D.R.quedas) { const ganhou = D.q[0] >= D.R.quedas; g.n.daqui(0.9, () => this.fimDuelo(ganhou, 'queda')); D.fase = 'fim'; return; } D.fase = 'pausa'; D.ct = 1.6; g.hud.banner(`${D.q[0]} a ${D.q[1]}`, minha ? 'Boa! Ele foi ao chão' : 'Levanta, a areia não morde', minha ? 'bom' : ''); }
  fimDuelo(ganhou, motivo) { const D = this.du; if (!D) return; this.du = null; const g = this.g, pl = g.player, e = D.e; pl.health = Math.max(pl.health, Math.min(D.vida0, 100), 35); this.soltaPresa(); if (!e.gone) { e.friend = D.amigo; const lu = e.lu; lu.aoFim = null; lu.hostil = false; if (e.st !== 'rag' && lu.modo !== 'desiste') { lu.modo = 'sai'; if (e.keep) this.larga(e, 'idle'); } } (g.stats.luta ||= { ko: 0 }).duelos = (g.stats.luta.duelos || 0) + (ganhou ? 1 : 0); g.n.avisa('duelo', { ganhou, motivo, nome: D.nome }); D.ok({ ganhou, motivo, tempo: D.t, quedas: D.q, corpo: e.gone ? null : e }); }

  // ---------- Ciclo ----------
  update(dt) {
    const g = this.g, pl = g.player; for (let i = this.lutam.length - 1; i >= 0; i--) { const e = this.lutam[i]; if (e.gone) { const f = e.lu.aoFim; e.lu.aoFim = null; this.lutam.splice(i, 1); f?.('longe'); } else if (e.officer && !e.lu.hostil && g.time > e.lu.tontoT + 1 && !e.lu.ko) this.lutam.splice(i, 1); } this.contactos(); this.projeccao(dt); this.verPresa(dt); this.verDuelo(dt); this.gerePublico(dt); this.verBriga(dt);
    const e = this.agarravel(); if (e && !this.pr && !this.presa && g.n.livre() && pl.stam > 0.05 && g.n.accao('agarrar', 'Agarrar e deitar abaixo', { d: 0.3 })) this.projecta(pl, e);
    // Pose que os amigos vêem
    const L = pl.luta, P = L?.pose, k = P?.guarda ? 1 + (['rua', 'boxe', 'bassula', 'ginga', 'bastao'].indexOf(P.guarda) << 3) : 0; g.n.poe('lp', pl.agarrado ? 4 : k && k > 0 ? (k & ~1) | (P.bloqueio > 0.5 ? 1 : 0) | (P.carga ? 2 : 0) | (P.bloqueio > 0.5 || P.carga ? 0 : 64) : undefined);
    const f = !!(this.perto || this.du) && !pl.car; if (f !== this.fl) { this.fl = f; document.querySelector('#hud').classList.toggle('emluta', f); }
  }
  // ---------- Sinais discretos de vida, só durante a luta ----------
  ecra() {
    const n = this.g.n, r = this.caixa = el('div'); r.id = 'vidas'; r.setAttribute('aria-hidden', 'true'); document.querySelector('#hud').prepend(r); for (let i = 0; i < 6; i++) { const d = el('i'), b = el('b'); d.append(b); d.hidden = true; r.append(d); this.pips.push({ d, b, e: null, w: -1, c: '' }); }
    n.estilo('combate', '#vidas{position:absolute;inset:0;overflow:hidden}#vidas i{position:absolute;left:0;top:0;width:46px;height:4px;border-radius:2px;background:rgba(14,20,24,.6);overflow:hidden;transition:opacity .25s}#vidas b{display:block;height:100%;background:var(--salt);transition:width .18s}#vidas .vai{box-shadow:0 0 0 2px var(--lat2)}#vidas .tonto b{background:var(--foam)}#hud.emluta #cross{display:none}');
  }
  depois() {
    const g = this.g, c = g.camera, { w, h } = tela, t = g.time; let i = 0; if (!g.cut) for (const e of this.lutam) { if (i >= this.pips.length) break; const lu = e.lu; if (e.gone || lu.ko || e.st === 'rag' || !((lu.hostil && lu.alvo === g.player) || t - lu.batT < 3)) continue; if (e.pos.distanceToSquared(g.player.pos) > 170) continue; e.b.head(t3); t3.y += 0.36; t3.project(c); if (t3.z > 1 || Math.abs(t3.x) > 1.02 || Math.abs(t3.y) > 1.02) continue; const p = this.pips[i++]; p.d.style.transform = `translate(${((t3.x * 0.5 + 0.5) * w - 23).toFixed(1)}px,${((0.5 - t3.y * 0.5) * h).toFixed(1)}px)`; const f = Math.round(clamp(lu.hp / lu.max, 0, 1) * 50) * 2, k = t < lu.tontoT ? 'tonto' : lu.modo === 'prepara' && lu.alvo === g.player ? 'vai' : ''; if (f !== p.w) { p.w = f; p.b.style.width = f + '%'; } if (k !== p.c) { p.c = k; p.d.className = k; } if (p.d.hidden) p.d.hidden = false; }
    for (; i < this.pips.length; i++) if (!this.pips[i].d.hidden) this.pips[i].d.hidden = true;
  }
}
