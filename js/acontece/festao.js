// A Maior Festa da Banda, na Marginal. Três partes, às mesmas horas para toda a gente: montar o som e as luzes (as caixas saem da carrinha e
// levam-se nos braços até ao sítio delas), encher aquilo de gente (quem passa e aceita o convite vem mesmo, e quanto melhor se dança mais
// chegam), e fugir: a polícia vem acabar com tudo e a festa inteira sai em caravana para a Chicala. A conta de cada pessoa é a gente que trouxe.
import * as THREE from 'three';
import { Base } from './base.js';
import { Ano, GENTE, PALCO, desimpede, feixes, publico } from './ano.js';
import { Comboio, antesDe, arranca, caminho, passaEm, trava } from './comboio.js';
import { Vehicle } from '../vehicle.js';
import { Montagem, Papelinhos, palco } from '../civica/palco.js';
import { Tribuna } from '../civica/campanha.js';
import { Carga } from '../gente/carga.js';
import { DANCAS, POSE } from '../gente/poses.js';
import { dancar } from '../noite/sessao.js';
import { Passageiro, desce } from '../veiculos/passageiro.js';
import { festa } from '../musica/faixas.js';
import { GB, col } from '../geo.js';
import { U } from '../materials.js';
import { conta, longe } from './macos.js';
import { clamp, fmtKz } from '../util.js';
import { TEL } from '../versao.js';

const { PI, abs, atan2, floor, hypot, max, min, random, round, sin, cos } = Math, SERIF = '"Lilita One","Arial Black",Impact,sans-serif';
// As caixas: onde se põem (em cima das bases pretas), as duas últimas são as luzes; e onde estão à espera, ao pé da carrinha
const BASES = [[-352.2, 67.5], [-352.2, 81.5], [-361, 66.4], [-361, 84.6], [-355.6, 64.6], [-355.6, 84.8]], MONTE = [[-354.2, 95.5], [-354.2, 96.9], [-354.2, 98.3], [-355.5, 95.5], [-355.5, 96.9], [-355.5, 98.3]], TODAS = 63, ALTO = 0.9, CARRO = { x: -347.4, z: 106 };
const DANCA = { x: -357.4, z: 74.5 }, DEST = { x: -484, z: 447 }, FUGA = 95, PARTE = 28, NIVEIS = [55, 110, 180], RAIO = 34;
const NAO = /^(alun|mama|corre|bola|praia|peixe|pesca|sobao|robot|medic|enferm|poli|segur|fiscal|transit|kupapata|cobrador|lotad|ardina|igreja|bisp|padre)/, SIM = ['Festa? Já lá vou!', 'Bora! Nem é preciso pedir.', 'Há kuduro? Então vou.', 'Vou chamar a malta toda!', 'Só se tocarem semba também!'], RECUSA = ['Hoje não, estou cansado de verdade.', 'Tenho de ir para casa, avilo.', 'Amanhã acordo cedo. Divirtam-se!'], RECUSA_ = ['Hoje não, estou cansada de verdade.', 'Tenho de ir para casa, avilo.', 'Amanhã acordo cedo. Divirtam-se!'];

// ---------- As duas caixas que se carregam ----------
let formas = null;
function caixas() {
  if (formas) return formas; const pr = col('#17191d'), q = col('#0c0d10'), m = col('#8f959b'), a = new GB(), b = new GB(), w = 0.31, h = 0.78, d = 0.25;
  a.box(-w, 0, -d, w, h, d, pr, null, true); a.box(-w + 0.03, 0.03, d, w - 0.03, h - 0.03, d + 0.012, q, null, true); for (const [y, r] of [[0.27, 0.215], [0.61, 0.11]]) { const o = new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, y, d + 0.012); a.m = o; a.lathe(0, 0, [[0.001, 0.004], [r * 0.35, 0.03], [r * 0.4, 0.012], [r * 0.86, 0.03], [r, 0.02], [r, 0]], 20, col('#2b2e34')); a.m = null; } for (const s of [-1, 1]) { a.box(s * w - 0.012, 0.44, -0.09, s * w + 0.012, 0.52, 0.09, m, null, true); for (const y of [0, h - 0.05]) a.box(s * (w - 0.025) - 0.03, y, d - 0.03, s * (w - 0.025) + 0.03, y + 0.05, d + 0.018, m, null, true); }
  b.box(-w, 0, -0.2, w, 0.16, 0.2, pr, null, true); for (const s of [-1, 1]) { b.box(s * w - 0.02, 0.1, -0.05, s * w + 0.02, 0.5, 0.05, m, null, true); } b.box(-w + 0.03, 0.24, -0.17, w - 0.03, 0.72, 0.15, pr, null, true); b.box(-w + 0.06, 0.28, 0.15, w - 0.06, 0.68, 0.17, q, null, true); for (let i = 0; i < 6; i++) { const o = new THREE.Matrix4().makeRotationX(PI / 2).setPosition(-0.15 + (i % 3) * 0.15, 0.385 + floor(i / 3) * 0.19, 0.17); b.m = o; b.lathe(0, 0, [[0.001, 0.02], [0.05, 0.016], [0.066, 0]], 12, col(['#ffd9a0', '#ff8a4a', '#58d0e0'][i % 3])); b.m = null; }
  return formas = [a.build(), b.build()];
}
const letra = (c, t, x, y, k, w, cor) => { let s = k; do { c.font = `400 ${round(s)}px ${SERIF}`; s *= 0.95; } while (c.measureText(t).width > w && s > 8); c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); };
const noite = (c, w, h, a = '#1a0f3c', b = '#e0561b') => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); };
const fundo = (c, w, h) => { noite(c, w, h); for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(255,${120 + i * 14},40,.12)`; c.beginPath(); c.moveTo(w / 2, h * 1.05); const a = -PI + (i + 0.15) * PI / 9; c.lineTo(w / 2 + cos(a) * w, h * 1.05 + sin(a) * w); c.lineTo(w / 2 + cos(a + 0.2) * w, h * 1.05 + sin(a + 0.2) * w); c.fill(); } letra(c, 'A MAIOR FESTA', w / 2, h * 0.17, h * 0.27, w * 0.92, '#fff6df'); letra(c, 'DA BANDA', w / 2, h * 0.42, h * 0.22, w * 0.7, '#ffd75e'); };

export class Festao extends Base {
  constructor(M, e, o) {
    super(M, e, o); this.mask = o?.m | 0; this.pago = o?.p | 0; this.vaga = 0; this.lu = 0; this.nivel = 0; this.k = -1; this.bz = this.dn = this.minhas = 0; this.V = []; this.viu = new WeakSet(); this.ta = 0; this.d = 1e9; this.chega = { x: -352.6, z: 92 }; this.C = new Carga(this.g); this.pap = new Papelinhos(this.g); this.dito = {}; const g = this.g, T = (e.t1 - e.t0) / 1000; this.tf = max(T * 0.55, T - FUGA); this.tm = min(100, this.tf * 0.3);
    g.n.lugar({ id: 'festao:danca', x: DANCA.x, z: DANCA.z, r: 3.6, tecla: 'G', texto: 'Dançar no meio', quando: () => !g.n.act && !g.player.car && !!this.P && this.fase === 1 && this.tf - this.seg > 45 && !this.C.q, faz: () => this.danca() });
  }
  // 0 montar, 1 festa, 2 fuga
  get fase() { const s = this.seg; return s < 0 ? -1 : s >= this.tf ? 2 : s < this.tm && this.mask !== TODAS ? 0 : 1; }
  get tt() { return this.seg - this.tf; }
  get prontas() { let k = 0; for (let i = 0; i < 6; i++) k += this.mask >> i & 1; return k; }
  get pessoas() { let s = 16 + clamp(this.seg, 0, this.tf) * 0.13 + this.s; for (const a of this.outros()) s += a.ev[3]; return min(999, round(s)); }
  fora(x, z) { return (z > 60.5 && z < 88) || x > -350.2 || x < -364.6; }
  get olha() { return PALCO; }
  // Os lugares da roda são os da passagem de ano: a praça é a mesma
  sitio(j) { return Ano.prototype.sitio.call(this, j); }
  vago() { return Ano.prototype.vago.call(this); }
  ao(r) { return Ano.prototype.ao.call(this, r); }

  update(dt) {
    const g = this.g, P = this.onde, f = this.fase; if (f < 0) return; if (!this.F) return this.prepara(); const d = this.d = g.n.dentro ? 1e9 : hypot(P.x - PALCO.x, P.z - PALCO.z), tt = this.tt; if (!this.P && d < 205 && !g.missions.run) this.monta(); else if (this.P && d > 235) this.desmonta();
    { let m = this.mask; for (const a of this.outros()) m |= a.ev[2] & TODAS; if (this.seg >= this.tm) m = TODAS; if (m !== this.mask) { for (let i = 0; i < 6; i++) if ((m & ~this.mask) >> i & 1) this.assenta(i, true); this.mask = m; } }
    /* a rua fica por conta da festa */ if (d < 170 || this.foge) { if (g.traffic.calmo !== 0) { g.traffic.calmo = 0; this.calmo = true; } } else this.rua();
    if (f !== this.fa) this.muda(f, d); if (this.P) this.praca(dt, d, f); if (f === 0) this.montar(d, dt); else if (f === 1) this.chamar(); if (this.C.q && f) this.pousaJa(); this.convidados(dt, f); if (f === 2) this.fuga(dt, tt, d); else this.N?.tira(v => this.M.sobra(v)), this.N = null;
  }
  rua() { if (this.calmo) { this.calmo = false; this.g.traffic.calmo = 1; } }
  // O caminho da caravana faz-se aos poucos, antes de haver festa
  prepara() { this.it ||= caminho(this.g, [[-340, -170], [-340, 74], [-480, 440]], 15); const r = this.it.next(); if (r.done) this.F = r.value; }
  muda(f, d) {
    const g = this.g, era = this.fa; this.fa = f; if (d > 90 || g.missions.run) { if (f === 2) this.foge = false; return; }
    if (f === 0) this.diz('Leva as caixas da carrinha para as bases pretas.');
    if (f === 1) { if (era === 0) { this.pap.chove(DANCA.x, PALCO.y, DANCA.z, 8, 6); g.audio.toca?.('x_boom', { v: 0.7, r: 1.3 }); this.clamor(1.1); if (this.minhas >= 3) this.kz(0.15, 'Montaste o som'); } this.diz('Dança no meio da roda ou chama quem passa.'); }
    if (f === 2) { this.foge = true; g.hud.big?.('Vem aí a polícia!', 'alto'); this.diz('A caravana já vem. Salta para um carro ou foge no teu.'); g.audio.toca?.('w_susto', { v: 0.8 }); }
    this.M.manda();
  }
  kz(k, txt) { const g = this.g; if (!this.e.kz) return; const v = max(50, round(g.n.ganho(this.e.kz * k) / 50) * 50); g.n.recebe(v, txt); }
  clamor(v) { this.g.n.m.gente?.mult?.clamor?.(this.d, v); }

  // ---------- O sítio ----------
  monta() {
    const g = this.g, m = g.n.m; desimpede(g); this.P = palco(g, PALCO.x, PALCO.y, PALCO.z, PALCO.yaw, { w: 7, d: 3.4, h: 0.85, cor: '#1b1330', larg: 5.4, alt: 2.5, pulpitos: [], brilho: 0.75, cores: ['#ff7a3a', '#ffd75e', '#36c5d8'], fundo }); const X = this.X = new Montagem(g, PALCO.x, PALCO.y, PALCO.z, PALCO.yaw), h = 0.85;
    X.caixa(0, h, -0.3, 2.1, 0.9, 0.6, '#1b1d22', { solido: true }); X.caixa(0, h + 0.9, -0.3, 2.2, 0.04, 0.7, '#2c3038'); for (const a of [-0.6, 0.6]) X.a.lathe(a, -0.3, [[0.001, h + 0.985], [0.19, h + 0.98], [0.2, h + 0.94], [0.001, h + 0.94]], 20, [0.05, 0.05, 0.055]); X.a.cbox(0, h + 0.97, -0.3, 0.36, 0.06, 0.4, [0.09, 0.09, 0.1]); X.quadro(0, h + 0.45, 0.012, 0, 2.04, 0.84, (c, w, q) => { noite(c, w, q, '#3a0f3f', '#1a0f2c'); letra(c, 'DJ MARÉ CHEIA', w / 2, q * 0.54, q * 0.42, w * 0.9, '#fff6df'); }, { brilho: 0.6, px: 130 });
    for (const a of [-3.3, 3.3]) X.tubo([[a, h, -1.62], [a, 6.7, -1.62]], 0.06, '#8d9296', 6); X.caixa(0, 4.42, -1.56, 7.3, 2.36, 0.16, '#0d0f12'); this.led = X.quadro(0, 5.6, -1.46, 0, 7, 2.1, (c, w, q) => this.ecra(c, w, q), { brilho: 1.1, px: TEL ? 56 : 90 });
    /* as bases pretas, nos dois lados do público */ for (const [x, z] of BASES) { const u = -(z - PALCO.z), v = x - PALCO.x; X.caixa(u, 0, v, 0.86, ALTO - 0.04, 0.8, '#121317', { solido: true }); X.caixa(u, ALTO - 0.04, v, 0.9, 0.04, 0.84, '#2e3238'); X.caixa(u, 0.28, v + 0.4, 0.6, 0.34, 0.02, '#26292f'); }
    X.acaba(); this.P.mostra(true); X.mostra(true); this.van(); this.K = []; for (let i = 0; i < 6; i++) { const o = new THREE.Mesh(caixas()[i > 3 ? 1 : 0], g.M.prop); o.castShadow = true; g.scene.add(o); this.K.push(o); this.assenta(i); }
    const N = TEL ? 34 : { baixa: 46, media: 60 }[g.qname] || 80, L = publico().filter(p => BASES.every(b => hypot(p[0] - b[0], p[2] - b[1]) > 1.05)); this.G = m.gente?.grupo?.({ id: 'festao', x: -355.6, z: PALCO.z, y: PALCO.y, raio: 13, n: N, pose: 'olha', forca: 0.5, virado: { x: PALCO.x, z: PALCO.z }, lugares: L.slice(0, N + 6), folga: 1.1, looks: GENTE, quando: () => this.fase < 2 }) || null; if (this.G) { this.nv = this.quota(); this.G.g.forEach((e, i) => { e.fora = i >= this.nv; }); }
    const T = this.tr = new Tribuna({ g }, this.P, this.G, DANCA), sobe = (k, look, v, x, z, y, nome, pose) => { const e = T.sobe(k, look, v, x, z, y, nome); if (e) { e.parado = pose; e.gesto(pose, 1e9); } }; if (this.fase < 2) { sobe('dj', 'elego5', 2, 0, -0.98, 0, 'DJ Maré Cheia', this.fase ? POSE.dj : POSE.mexe); sobe('mila', 'elega3', 1, 2.35, 0.75, -0.15, 'Mila Cacimbo', POSE.canta); }
    this.som = m.musica?.coluna?.({ id: 'festao', x: PALCO.x + 2, y: 2.4, z: PALCO.z, genero: 'kuduro', lista: festa(), raio: 120, volume: 1.4, quando: () => !!this.P && this.fase === 1 }) || null; this.pausa = 3; this.brilho ||= b => this.brilha(b); (g.fx.extra ||= []).push(this.brilho);
  }
  // A carrinha que trouxe tudo, encostada ao passeio
  van() { const g = this.g; if (this.vn && !this.vn.removed) return; g.traffic.desocupa?.(CARRO.x, CARRO.z, 5); const v = this.vn = new Vehicle(g, 'furgao', '#e9e4d6', new THREE.Vector3(CARRO.x, g.city.ground(CARRO.x, CARRO.z) + 0.4, CARRO.z), 0, { dirt: 0.2 }); v.keep = true; v.lock = 'É a carrinha do som'; v.hazard = true; }
  assenta(i, novo) { const o = this.K?.[i]; if (!o) return; if (this.C.q && this.C.o === o) { if (!novo) return; this.C.larga(); this.k = -1; this.f = null; } if (o.parent !== this.g.scene) this.g.scene.attach(o); const no = novo || this.mask >> i & 1, [x, z] = no ? BASES[i] : MONTE[i]; o.position.set(x, PALCO.y + (no ? ALTO : 0), z); o.rotation.set(0, no ? this.rumo(i) : PI / 2, 0); o.visible = true; }
  // Viradas para o meio da roda
  rumo(i) { const [x, z] = BASES[i]; return x < -360 ? PI / 2 + (z < PALCO.z ? -0.35 : 0.35) : atan2(DANCA.x - x, DANCA.z - z); }
  desmonta() {
    if (!this.P) return; const g = this.g, X = g.fx.extra, i = X?.indexOf(this.brilho) ?? -1; if (i >= 0) X.splice(i, 1); this.C.larga(); this.f = null; this.k = -1; this.marcas(-1); this.tr?.desce(); if (this.tr?.disse) g.hud.leg.solta?.(); this.G?.tira?.(); this.P.tira(); this.X.tira(); for (const o of this.K) o.removeFromParent(); g.n.m.musica?.apaga?.('festao'); this.pap.para(); if (this.fx) { this.fx.removeFromParent(); this.fx.children[0].geometry.dispose(); for (const m of this.fx.children) m.material.dispose(); this.fx = null; } if (this.vn) { this.vn.lock = null; this.vn.keep = false; if (!this.vn.removed) this.M.sobra(this.vn); this.vn = null; } this.P = this.X = this.G = this.tr = this.led = this.som = this.K = null;
  }
  // No ecrã por cima do palco: quanta gente já há
  ecra(c, w, h) { const f = this.fase, n = this.pessoas; if (f === 2) { noite(c, w, h, floor(this.seg * 2) % 2 ? '#0a1f6b' : '#6b0a14', '#120a1a'); letra(c, 'TODOS PARA A CARAVANA!', w / 2, h * 0.52, h * 0.5, w * 0.94, '#fff'); return; } if (f < 1) { noite(c, w, h, '#120a2a', '#3a1546'); letra(c, `SOM E LUZES: ${this.prontas} DE 6`, w / 2, h * 0.52, h * 0.46, w * 0.9, '#ffd75e'); return; } noite(c, w, h, ['#1a0f3c', '#4a1546', '#7a1f3a', '#b03a10'][this.nivel], '#e0561b'); letra(c, String(n), w * 0.27, h * 0.46, h * 0.86, w * 0.44, '#fff'); letra(c, n === 1 ? 'PESSOA' : 'PESSOAS', w * 0.72, h * 0.34, h * 0.32, w * 0.46, '#ffe2a6'); letra(c, ['A FESTA COMEÇOU', 'ESTÁ A ENCHER', 'A MARGINAL É NOSSA', 'A MAIOR DA BANDA!'][this.nivel], w * 0.72, h * 0.64, h * 0.2, w * 0.48, '#fff6df'); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(w * 0.04, h * 0.88, w * 0.92, h * 0.05); c.fillStyle = '#ffd75e'; c.fillRect(w * 0.04, h * 0.88, w * 0.92 * clamp(n / 200, 0, 1), h * 0.05); }
  quota() { const f = this.fase, N = this.G?.g.length || 0; return f < 1 ? round(N * 0.16) : round(N * clamp(0.18 + 0.82 * this.pessoas / 190, 0.25, 1)); }
  // Os lugares enchem-se de dentro para fora: quem chega vem da estrada, a pé
  enche() { const q = this.quota(), G = this.G; if (!G || q <= this.nv) return; for (; this.nv < q; this.nv++) { const e = G.g[this.nv]; if (!e) break; e.fora = false; e.pos.x = -349.8 - random() * 0.6; e.pos.z = PALCO.z + (random() < 0.5 ? -1 : 1) * (15 + random() * 14); e.pos.y = PALCO.y; e.cy = undefined; e.vq = 1.7 + e.sem * 0.7; } }
  brilha(b) { if (this.fase !== 1 || !this.P) return; const t = this.g.time, B = this.B, f = B ? (0.4 + 0.9 * B.forca * (1 - B.fase % 1) ** 2) : 0.6; for (const i of [4, 5]) { const [x, z] = BASES[i], y = PALCO.y + ALTO + 0.48, c = [[2, 0.8, 0.35], [0.4, 1.5, 1.8], [1.9, 1.5, 0.5]][floor(t * 1.4 + i) % 3]; b.add({ x: x - 0.1, y, z: z + (i === 4 ? 0.24 : -0.24), l: 0.05, s0: 1.7 * f, s1: 1.7 * f, r: c[0], g: c[1], b: c[2], a: 0.75 }); } }
  praca(dt, d, f) {
    const g = this.g, T = this.tr, G = this.G; this.pap.update(dt); T.arruma(); T.update(dt); if ((this.ta -= dt) < 0) { this.ta = 1; if (f < 2) this.enche(); const k = f === 2 ? 'f' + floor(this.seg * 2) : f < 1 ? 'm' + this.mask : 'n' + this.pessoas; if (k !== this.tk) { this.tk = k; this.led.pinta((c, w, h) => this.ecra(c, w, h)); } }
    if (f === 1) {
      const n = this.pessoas, v = NIVEIS.filter(q => n >= q).length; if (v > this.nivel) { this.nivel = v; if (d < 90) { this.pap.chove(DANCA.x, PALCO.y, DANCA.z, 9, 7 + v * 2, ['#ff5a3c', '#ffd75e', '#f7f1e3', '#36c5d8']); this.clamor(0.7 + v * 0.3); G?.reage?.('onda', 4); } } if (G) { G.pose = 'danca'; if (this.lu === 0) G.forca = 0.4 + v * 0.2; } const e = T.e.dj; if (e && !e.gone && e.parado !== POSE.dj) { e.parado = POSE.dj; e.gesto(POSE.dj, 1e9); } if (v > 1 && !this.fx) this.fx = feixes(g); if (this.fx) this.fx.children.forEach((m, i) => { m.rotation.set(sin(g.time * 0.31 + i * 2.1) * 0.34, 0, 0.3 + cos(g.time * 0.23 + i * 1.7) * 0.3); });
      const B = this.B = g.n.m.musica?.batida?.(PALCO.x, PALCO.z) || null; if (B && d < 110) { const c = [[1.6, 0.55, 0.2], [0.25, 1, 1.15], [1.5, 1.05, 0.3], [1.35, 0.3, 0.75]][B.compasso >> 1 & 3], k = (0.5 + 0.2 * v + 0.75 * B.forca * (1 - B.fase % 1) ** 2) * max(0.12, U.uNight.value); g.fx.lume(PALCO.x + 4.4, 5, PALCO.z, 22 + v * 4, c.map(q => q * k)); }
      if (!T.fila.length && !T.quem && (this.pausa -= dt) < 0) { this.pausa = 2; const diz = (k, txt, r, seg = 26) => { if (this.dito[k]) return false; this.dito[k] = 1; T.junta(['mila', txt, r]); this.pausa = seg; return true; }; diz('a', 'Já há som! DJ, manda vir esse kuduro!', 'aplauso', 14) || (v > 0 && diz('v1', 'Já somos muitos! Chamem mais gente!', 'onda')) || (v > 1 && diz('v2', 'A Marginal está cheia. Quero ver mãos no ar!', 'onda')) || (v > 2 && diz('v3', 'É a maior festa da banda! Ninguém pára!', 'aplauso')) || diz('b', 'Quem sabe dançar, venha para o meio da roda!', 'aplauso', 60); }
    } else if (f === 0) { if (G) { G.pose = 'olha'; G.forca = 0.2; } if (!T.fila.length && !T.quem && (this.pausa -= dt) < 0) { this.pausa = 20; T.junta(['mila', this.prontas > 3 ? 'Falta pouco! Mais uma forcinha!' : 'Boa gente, falta montar o som! Quem ajuda?', 'nada']); } }
    else { if (this.fx) this.fx.visible = false; if (!this.saiuP) this.debanda(); }
  }
  // Acabou-se: quem estava no palco também foge
  debanda() { this.saiuP = true; const g = this.g, T = this.tr; T.corta?.(); T.quem = null; T.fila.length = 0; const m = T.e.mila; if (m && !m.gone) g.vida?.fala?.diz(m, 'É a polícia! Toca a bazar!', 2.4, 2.15); if (this.G) for (const e of this.G.g) e.vq = 3.4 + e.sem * 1.6; let k = 0; for (const n in T.e) { const e = T.e[n], i = k++; if (e.gone) continue; delete e.chao; e.fixo = false; e.parado = null; e.larga(); e.ia = q => ({ tx: -350 - i - q.pos.x, tz: 40, sp: 4.4 }); } }

  // ---------- Montar ----------
  marcas(i) { const g = this.g; if (i === this.mk) return; this.mk = i; this.lz = this.apaga(this.lz); g.n.marca('festao:alvo', null); if (i < 0) return; const leva = !!this.C.q, [x, z] = leva ? BASES[i] : [MONTE[1][0] - 0.6, MONTE[1][1]]; this.lz = this.luz(leva ? 0x36c5d8 : 0xffc93c, x, PALCO.y, z, 0.8, 7); g.n.marca('festao:alvo', { x, z, letra: '', simb: 'alvo', cor: leva ? '#36c5d8' : '#ffc93c', nome: leva ? 'Pôr a caixa aqui' : 'Caixas do som', longe: 120 }); }
  montar(d, dt) {
    const g = this.g, J = g.player, p = J.pos, C = this.C; if (!this.P) return; if (this.f) { if (this.f(dt)) { const h = this.fim; this.f = this.fim = null; h?.(); } return; }
    if (d > 45 || J.car || !this.solto || g.missions.run || g.n.act) { if (C.q) this.volta(); this.marcas(-1); return; } J.ocupado = max(J.ocupado || 0, g.time + 0.3);
    if (C.q) { const i = this.k, [x, z] = BASES[i]; this.marcas(i); if (hypot(p.x - x, p.z - z) < 1.75 && g.n.accao('festao:poe', 'Pôr a caixa no sítio', { d: 0.1 })) { this.f = C.poe({ x, y: PALCO.y + ALTO, z }, { yaw: this.rumo(i) }); this.fim = () => this.posta(i); } return; }
    this.marcas(6); let k = -1, m = 1.7; for (let i = 0; i < 6; i++) if (!(this.mask >> i & 1)) { const q = hypot(p.x - MONTE[i][0], p.z - MONTE[i][1]); if (q < m) { m = q; k = i; } } if (k >= 0 && J.st === 'foot' && g.n.accao('festao:pega', k > 3 ? 'Pegar nas luzes' : 'Pegar na coluna', { d: 0.1 })) { this.k = k; this.mk = -2; this.f = C.pega(this.K[k]); this.fim = () => { if (!C.levo) C.ja(this.K[k]); }; }
  }
  posta(i) { const g = this.g, n = this.prontas + (this.mask >> i & 1 ? 0 : 1); this.C.larga(); this.k = -1; this.mask |= 1 << i; this.assenta(i, true); this.minhas = (this.minhas | 0) + 1; this.s += 8; g.audio.ruido?.('m_estalo', 0.4); g.audio.tone?.(330 + n * 60, 330 + n * 60, 0.14, 0.1, 'triangle'); this.kz(1 / 20, 'Som e luzes'); if (n < 6) this.diz(`${i > 3 ? 'Luzes' : 'Coluna'} no sítio: ${n} de 6.`); this.M.manda(); }
  volta() { const i = this.k; this.C.larga(); this.f = null; this.k = -1; if (i >= 0) this.assenta(i); }
  // Acabou o tempo de montar com uma caixa nos braços: os técnicos tratam dela
  pousaJa() { const i = this.k; this.C.larga(); this.f = null; this.k = -1; this.marcas(-1); this.assenta(i, true); }

  // ---------- Encher ----------
  serve(e) { return this.g.n.m.boleias?.serve?.(e) && !NAO.test(e.look) && !this.viu.has(e); }
  chamar() {
    const g = this.g, J = g.player; this.marcas(-1); if (this.d > 150 || J.car || !this.solto || g.n.act || g.n.falando || g.missions.run || this.tf - this.seg < 12) return; let b = null, m = 3.4; for (const e of g.peds.emRedor(J.pos.x, J.pos.z, 3.4, this.W ||= [])) { const q = hypot(e.pos.x - J.pos.x, e.pos.z - J.pos.z); if (q < m && this.serve(e)) { m = q; b = e; } } if (!b || !g.n.accao('festao:chama', 'Chamar para a festa', { tecla: 'G', d: 0.6 })) return;
    this.viu.add(b); J.yaw = atan2(b.pos.x - J.pos.x, b.pos.z - J.pos.z); J.b.gesto?.(POSE.acena, 1.3); const sim = random() < 0.8; g.n.daqui(0.7, () => { if (b.gone || b.st === 'rag') return; g.vida?.fala?.diz(b, sim ? SIM[floor(random() * SIM.length)] : (b.mulher ? RECUSA_ : RECUSA)[floor(random() * 3)], 2.4); if (!sim) return; this.s += 6; this.M.manda(); g.audio.tone?.(520, 780, 0.12, 0.08, 'triangle'); this.traz(b); });
  }
  traz(e) { const k = this.V.length, a = (k % 9 - 4) * 0.28 + PI / 2; e.keep = true; e.fixo = false; const o = { e, x: DANCA.x + sin(a) * 6.6, z: DANCA.z + cos(a) * (8.6 + (k % 3) * 0.7), la: 0 }; if (k > 8) { const v = this.V.shift(); this.solta(v); } this.V.push(o); e.ia = q => { const D = hypot(q.pos.x - o.x, q.pos.z - o.z); if (this.fa === 2) return { tx: -351 - q.pos.x, tz: 40, sp: 4 }; if (D < 0.7) { if (!o.la) { o.la = 1; q.gesto(DANCAS[floor(random() * DANCAS.length)], 1e9); } return { tx: 0, tz: 0, sp: 0, yaw: atan2(PALCO.x - q.pos.x, PALCO.z - q.pos.z) }; } return { tx: o.x - q.pos.x, tz: o.z - q.pos.z, sp: 2.1 }; }; }
  solta({ e }) { if (e.gone) return; e.ia = null; e.keep = false; e.larga(); this.g.peds.volta?.(e, true); }
  convidados(dt, f) { if (f === 2 && !this.fugiu) { this.fugiu = true; for (const { e } of this.V) if (!e.gone) e.larga(); } }
  async danca() {
    const g = this.g, n = g.n; if (n.act || !this.P) return; const j = this.vago(), p = this.sitio(j); this.lu = j + 1; this.M.manda(); let res = null; try { res = await dancar(g, { x: p.x, z: p.z, y: PALCO.y, cam: PI / 2, arco: 0.2, D: 3.9, genero: 'kuduro', titulo: 'A Maior Festa da Banda', voltas: 8, nivel: n.m.noite?.nivel || 1, onde: [PALCO.x + 2, PALCO.z], publico: this.G || undefined }); } finally { this.lu = 0; this.M.manda(); }
    if (!res || res.saiu) return; n.m.noite?.fecho(res, '', 0); const v = round(res.nota * 45), nova = max(0, v - (this.dn | 0)); if (nova) { this.dn = v; this.s += nova; this.diz(`Dançaste e vieram mais ${nova} pessoas.`); this.M.manda(); } const kz = res.nota > 0.3 ? round(n.ganho(res.nota * this.e.kz * 0.25) / 50) * 50 : 0; if (kz > this.pago) { n.recebe(kz - this.pago, 'Dança na Marginal'); this.pago = kz; }
  }

  // ---------- Fugir ----------
  comboio() {
    const F = this.F, P0 = [88, 80, 72.3].map(z => passaEm(F, -346.6, z)), K = [0, 1, 2].map(i => antesDe(F, F.ida, 5 + i * 8.2)), lado = t => 3.9 * (1 - clamp((t - PARTE - 0.4) / 3.2, 0, 1)) * clamp((t + 9) / 5, 0, 1), carro = (i, tipo, cor, gente) => ({ tipo, cor, gente, lock: 'Esse é da caravana', de: i * 2.2 - 24, fim: PARTE + i * 1.3 + K[i] - P0[i] + 3.2, u: t => { const p = PARTE + i * 1.3; return t < p ? trava(max(0, t + 24 - i * 2.2), P0[i]) : trava(P0[i] + arranca(t - p), K[i]); }, lado });
    const q1 = passaEm(F, -346, 58), q2 = passaEm(F, -340, 66), f = F.ida - 19; return new Comboio(this.g, F, [carro(0, 'candongo', '#2878b8', 7), carro(1, 'pickup', '#c8412c', 2), carro(2, 'suv', '#2f6f8f', 3), { tipo: 'policia', lock: 'Esse é da polícia', sirene: true, de: 13, u: t => trava(max(0, t - 13), q1), lado: t => 3 * clamp((t - 24) / 5, 0, 1) }, { tipo: 'policiaSUV', lock: 'Esse é da polícia', sirene: true, de: 15.4, u: t => t < PARTE + 9 ? trava(max(0, t - 15.4), q2) : trava(q2 + arranca(t - PARTE - 9) * 0.97, f) }]);
  }
  fuga(dt, t, d) {
    const g = this.g, J = g.player; if (!this.foge) { if (d < 120 && !this.chegou && !g.missions.run) this.foge = true; else { this.N?.update(dt, t); return; } } const N = this.N ||= this.comboio(); N.update(dt, t); if (!this.movel) { this.movel = true; this.q = { x: DEST.x, z: DEST.z }; this.M.marcaJ(); }
    /* buzinas à chegada e à partida */ for (const [k, s] of [[0, -5], [1, -3.4], [2, PARTE - 3], [3, PARTE - 1.6], [4, PARTE + 1]]) if (t > s && !(this.bz >> k & 1)) { this.bz |= 1 << k; const v = N.L[k % 3].v; if (v) g.audio.toca?.('a_buzina', { v: 0.8, r: 0.9 + k * 0.07, x: v.pos.x, y: v.pos.y + 1, z: v.pos.z, raio: 90 }); }
    this.verSaida(); const P = this.onde, D = hypot(P.x - DEST.x, P.z - DEST.z), v = J.car, na = this.w && v === this.w.v; if (!this.chegou && !g.missions.run && !g.dying) {
      g.eventoGoal?.(na ? 0 : t < PARTE && !(v && v.driver === 'player') ? { x: -346.8, z: 80 } : DEST); if (D < RAIO && t > 6) this.salvo();
    }
    /* F ao pé de um dos carros parados: sobe-se */ N.L.slice(0, 3).forEach(({ v }) => { if (v) v.chamado = !this.chegou && t > -5 && t < PARTE - 2.5 && !v.leva && !J.emb ? (v.vem ||= { convite: 'Saltar para a caravana', sobe: () => this.sobe(v) }) : null; });
    if (na && t > PARTE && !this.partiu) { this.partiu = true; this.diz('Aguenta-te! Vamos para a Chicala.'); g.eventoGoal?.(0); } if (na && t > N.L[this.w.k].o.fim && v.speed < 1 && g.time > (this.td || 0)) { this.td = g.time + 2; desce(J); }
    if (!this.chegou && d < 60 && t > PARTE + 14 && !this.avisou && !v) { this.avisou = true; const p = N.L[3].v; if (p) g.vida?.fala?.diz(p, 'Acabou a festa! Toca a circular!', 3, 2.1); this.diz('Ainda vais a tempo: foge a pé ou de carro.'); }
    if (this.seg > this.tf + FUGA - 1.2 && !this.chegou && !this.meio && d < 90 && this.s > 0) { this.meio = true; this.kz(0.25, 'Ficaste até ao fim'); }
  }
  sobe(v) {
    const g = this.g, J = g.player, self = this, k = this.N.L.findIndex(c => c.v === v); J.dropCable?.(); J.largaCoisa?.(); J.danca = false; g.n.m.telemovel?.fecha?.();
    const W = this.w = { v, k, sentou() { J.cam.t = null; J.cam.yaw = atan2(v.fwd.x, v.fwd.z); g.n.comeca('caravana', () => { if (J.car === v) J.exit(); }); }, saiu() { if (v.leva === W) v.leva = null; self.w = null; if (g.n.act?.nome === 'caravana') g.n.acaba('fim'); }, para() { if (v.speed < 1.2) desce(J); else if (g.time > (self.tp || 0)) { self.tp = g.time + 4; g.hud.diz?.('Condutor', 'Agora não! Só paro na Chicala.', 2); } } }; J.emb = new Passageiro(J, v, W);
  }
  // Chegou à Chicala antes do fim: quanto maior foi a festa e quanta mais gente se safou, mais vale
  salvo() { const g = this.g, n = this.pessoas; this.chegou = 1; g.eventoGoal?.(null); const o = this.outros().filter(a => a.ev[4]).length, k = clamp(n / 140, 0.5, 1.5) * (1 + 0.1 * min(5, o)); if (!this.s) this.s = 1; this.kz(k, 'Safaste-te da polícia'); g.audio.success?.(); g.hud.big?.('Safaste-te!', 'bom'); this.confete({ x: this.onde.x, y: this.onde.y, z: this.onde.z }, 40); this.M.manda(); }
  verSaida() { const w = this.w; if (w && this.g.player.car !== w.v && !this.g.player.emb) w.saiu(); }

  // ---------- O que se diz ----------
  get estado() { return [this.lu, this.mask, this.s, this.chegou | 0]; }
  get resta() { const e = this.e, f = this.fase; return f === 0 ? e.t0 + this.tm * 1000 : f === 1 ? e.t0 + this.tf * 1000 : e.t1; }
  sub(d) { const f = this.fase; if (f < 0) return this.M.fica(d); if (f === 2) return this.chegou ? 'Safaste-te!' : `Chicala · ${longe(hypot(this.onde.x - DEST.x, this.onde.z - DEST.z))}`; if (d > 90) return this.M.fica(d); return f === 0 ? `Som e luzes: ${this.prontas} de 6` : `${this.pessoas} pessoas na festa`; }
  get txt() { const f = this.fase; return f === 2 ? `A polícia veio acabar com a festa. Foge para a Chicala, na caravana ou no teu carro. Quem lá chegar recebe até ${fmtKz(round(this.e.kz * 1.5))}.` : f === 0 ? `Falta montar o som e as luzes: ${this.prontas} de 6 caixas no sítio. Depois é encher a Marginal de gente. Quanto maior a festa, mais rende.` : `Dança no meio da roda e chama quem passa: quanta mais gente, maior a festa. Daqui a ${conta(max(0, this.resta - this.g.comum.agora))} foge-se em caravana.`; }
  nota(s) { return `${s} ${s === 1 ? 'pessoa trazida' : 'pessoas trazidas'}`; }
  get premio() { return this.e.kz; }
  tira() {
    const g = this.g, J = g.player; g.n.tira('festao:danca'); g.eventoGoal?.(null); if (this.w) { if (J.emb?.W === this.w) J.emb.larga(); if (J.car === this.w.v) J.exit(); this.w?.saiu(); } this.rua(); for (const o of this.V) this.solta(o); this.V = []; this.N?.tira(v => this.M.sobra(v)); this.N = null; this.marcas(-1); this.C.larga(); this.f = null;
    /* se ainda houver quem esteja a olhar, o palco só desaparece quando se forem embora */ if (!this.P) return; const fim = g.time + 150, vai = () => { const F = g.focus; if (g.n.dentro || g.time > fim || hypot(F.x - PALCO.x, F.z - PALCO.z) > 130) this.desmonta(); else g.n.daqui(2, vai); }; vai();
  }
}

