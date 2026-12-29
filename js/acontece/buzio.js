// Caça ao búzio dourado: há um búzio de ouro escondido num bairro e ninguém sabe em qual. As pistas vão ficando mais fáceis: uma adivinha, de
// que lado da Mutamba fica, o nome do bairro e por fim um círculo no mapa, primeiro grande e depois pequeno. Ao pé dele o telefone apita. Ganha
// o primeiro a encontrar. O esconderijo é uma conta igual para todos; aos outros manda-se quem o levou.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { SITIOS, acaso } from '../comum.js';
import { PLACES } from '../mapa.js';
import { com } from '../gente/vias.js';
import { gestoDe } from '../gente/gestos.js';
import { clamp, fmtKz } from '../util.js';
import { Base } from './base.js';
import { conta, longe, tilinta } from './macos.js';
import { Chao } from './sitio.js';

const { hypot, floor, round, min, max, sin, cos, sqrt, atan2, PI } = Math, PASSOS = [0, 0.18, 0.36, 0.54, 0.76], RAIO = [0, 0, 0, 110, 42], OUVE = 46;
// Uma adivinha por cada sítio onde pode calhar
export const ADIVINHAS = {
  marginal: 'Onde os prédios se penteiam no espelho da baía.', ilha: 'Terra comprida com mar dos dois lados.', mutamba: 'Todos os candongueiros passam por lá, ninguém lá mora.', ginga: 'Ao pé da rainha que nunca baixou a cabeça.', mercado: 'Cheira a peixe, a jindungo e a troco mal feito, mesmo na Baixa.', coqueiros: 'Tem nome de árvore, mas o que lá cresce é a bola.', chicala: 'Peixe na grelha e a Fortaleza a ver.', samba: 'Bairro com nome de dança, onde o peixe chega à terra.', catambor: 'Na subida, onde as casas se encostam umas às outras.', independencia: 'O largo onde um povo inteiro festejou à meia-noite.', cidadela: 'Bancadas altas para o cesto e para o golo.', congolenses: 'Mercado com nome de vizinhos do norte.', saopaulo: 'Mercado com nome de santo e pressa de pecador.', sambizanga: 'Terra de craques, onde o campo é de todos.', hoji: 'Mercado com nome de comandante e coração de leão.', cazenga: 'Quem lá mora diz que é o maior, e quase tem razão.', rangel: 'Quintais, música alta e a vizinha que sabe tudo.', viana: 'O comboio passa por lá a caminho do interior.', zango: 'Casinhas iguais, de telhado em telhado.', cacuaco: 'A norte, onde quem manda é o peixe seco.', talatona: 'Muros altos, vidros altos e preços altos.', camama: 'Entre o Kilamba e Talatona, a crescer todos os dias.', kilamba: 'Prédios de todas as cores, arrumados como numa caixa.', bita: 'Tão a sul que o candongueiro já vai vazio.', benfica: 'Máscaras, panos e pensadores de madeira à venda.' };
const LADO = ['a sul', 'a sudeste', 'a leste', 'a nordeste', 'a norte', 'a noroeste', 'a oeste', 'a sudoeste'];
let FORMA = null;
const buzio = () => FORMA ||= (() => {
  /* em pé: o bojo com bicos, as voltas até à ponta e a boca cor-de-rosa */ const g = new GB(), o = col('#ffc534'), e = col('#d8912c'), c = col('#ffe9a8'), P = [[0.02, 0], [0.075, 0.05], [0.14, 0.15], [0.205, 0.27], [0.215, 0.33], [0.15, 0.375]]; g.lathe(0, 0, P, 18, o); for (const [r, y] of [[0.155, 0.37], [0.112, 0.435], [0.076, 0.49], [0.048, 0.535]]) g.lathe(0, 0, [[r * 0.93, y], [r, y + 0.022], [r * 0.96, y + 0.042], [r * 0.7, y + 0.062]], 14, y > 0.4 && y < 0.5 ? c : o); g.lathe(0, 0, [[0.032, 0.59], [0.014, 0.63], [0.002, 0.645]], 10, e);
  for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI; g.sphere(cos(a) * 0.205, 0.335, sin(a) * 0.205, 0.034, 0.04, 0.034, e, null, 7, 6); g.sphere(cos(a + 0.35) * 0.15, 0.4, sin(a + 0.35) * 0.15, 0.018, 0.02, 0.018, e, null, 6, 5); } g.sphere(0.035, 0.19, 0.12, 0.085, 0.165, 0.085, c, null, 14, 10); g.sphere(0.04, 0.19, 0.15, 0.062, 0.135, 0.072, col('#ff9f86'), null, 12, 9); g.sphere(0.046, 0.185, 0.178, 0.036, 0.1, 0.054, col('#6d342c'), null, 10, 8); return g.build();
})();

export class Buzio extends Base {
  constructor(M, e, o) { super(M, e, o); this.n = clamp(e.q, 1, 8); this.k = -1; this.k0 = 0; this.mask = o?.m | 0; this.ini = 0; this.passo = -1; this.tb = 0; this.segredo = true; this.quem = ''; if (o?.v) this.k0 = min(this.n - 1, o.v | 0); }
  get D() { return max(70, ((this.e.t1 - this.e.t0) / 1000 - this.ini) / (this.n - this.k)); }
  // Onde está o búzio k: o primeiro no bairro marcado, os outros em bairros à sorte, na rua ou num quintal aberto
  esconde(k) {
    const g = this.g, e = this.e, perto = s => hypot(PLACES[s].x - e.sx, PLACES[s].z - e.sz), S0 = SITIOS.reduce((a, b) => perto(b) < perto(a) ? b : a); let s = S0; if (k) { const L = SITIOS.filter(x => x !== S0); for (let i = L.length; i > 1;) { const j = floor(acaso(this.h, 900 + i) * i--); [L[i], L[j]] = [L[j], L[i]]; } s = L[(k - 1) % L.length]; } this.sitio = s; const o = PLACES[s], C = this.C = new Chao(g.city, o.x, o.z, 124); let p = null;
    for (let t = 0; t < 24 && !p; t++) { const a = acaso(this.h, k * 64 + t * 2) * 2 * PI, r = 26 + sqrt(acaso(this.h, k * 64 + t * 2 + 1)) * 84, q = C.ponto(o.x + sin(a) * r, o.z + cos(a) * r, 14); if (q && hypot(q.x - o.x, q.z - o.z) < 118) p = q; } p ||= C.ponto(o.x, o.z, 60) || { x: o.x, z: o.z, y: g.city.ground(o.x, o.z) }; this.C = null;
    /* o círculo das pistas não fica com o búzio ao meio */ const a = acaso(this.h, 4000 + k) * 2 * PI; this.off = [sin(a), cos(a)]; return p;
  }
  comeca(k, ini) { this.some(); this.k = k; this.ini = ini; this.passo = -1; this.quem = ''; this.p = this.esconde(k); this.d = 1e9; }
  // O que se diz quando começa: logo a primeira pista
  get anuncio() { if (this.k < 0) this.comeca(this.k0, 0); return `Está escondido na cidade. Primeira pista: ${this.pista(0)}`; }
  get vaga() { return max(0, this.k); }
  get achado() { return !!(this.mask >> this.k & 1); }
  get fim() { return this.achado && this.k + 1 >= this.n; }
  // As pistas, por ordem. A primeira pode ter sido escrita por quem marcou
  pista(i) {
    const p = this.p, M = PLACES.mutamba, dx = p.x - M.x, dz = p.z - M.z, d = hypot(dx, dz), g = this.g; if (i <= 0) return (!this.k && this.e.d) || ADIVINHAS[this.sitio] || 'Anda pela cidade de olhos abertos.';
    if (i === 1) return d < 150 ? 'Está mesmo ao pé da Mutamba.' : `Fica ${LADO[round(atan2(dx, dz) / (PI / 4) + 8) % 8]} da Mutamba, a uns ${longe(d)}.`; if (i === 2) return `Está ${com('em', g.rede.lugar(PLACES[this.sitio].x, PLACES[this.sitio].z))}.`; return i === 3 ? 'Já há um círculo no mapa. Procura lá dentro.' : 'O círculo ficou pequeno. Está mesmo aí.';
  }
  get lugarPista() { const r = RAIO[this.passo] || 0, p = this.p; return r ? { x: p.x + this.off[0] * r * 0.55, z: p.z + this.off[1] * r * 0.55, raio: r } : null; }
  marca() { const o = this.achado ? null : this.lugarPista; this.g.n.marca('buzio', o && { ...o, nome: 'O búzio está por aqui', cor: '#ffc93c', letra: '?', longe: 4000 }); }
  update(dt) {
    const g = this.g, n = g.n; if (this.seg < 0) return; if (this.k < 0) return this.comeca(this.k0, 0); this.ouve(); if (this.achado) { if (this.k + 1 < this.n && this.e.t1 - g.comum.agora > 75000 && (this.te = (this.te || 0) + dt) > 11) { this.te = 0; this.comeca(this.k + 1, round(this.seg)); this.M.manda(); } this.roda(dt); return; }
    const f = clamp((this.seg - this.ini) / this.D, 0, 1), i = PASSOS.findLastIndex(x => f >= x); if (i !== this.passo) { this.passo = i; this.marca(); if (this.dentro || this.k || i) this.diz(`${i ? 'Pista' : 'Búzio dourado'}: ${this.pista(i)}`); }
    const p = this.p, F = this.onde, d = this.d = hypot(p.x - F.x, p.z - F.z); if (d < 120) this.poe(p); this.roda(dt); if (!this.solto) return; if (d < OUVE) this.apita(d, dt); const J = g.player; if (d < 2.3 && !J.car && J.st === 'foot' && !g.missions.run && n.livre({ sala: false }) && n.accao('buzio', 'Apanhar o búzio dourado', { tecla: 'G', d: 0.3 })) { gestoDe(g, { x: p.x, y: p.y + 0.2, z: p.z }, 1); this.meu(); }
  }
  // O que os outros já levaram, e se já vão mais à frente
  ouve() { let muda = false; for (const a of this.outros()) { const v = a.ev; if (v[4] !== 2) continue; if (v[1] > this.k && v[1] < this.n) { this.mask |= v[2]; this.te = 0; this.comeca(v[1], v[5] || 0); muda = true; } const novo = v[2] & ~this.mask; if (novo) { this.mask |= novo; muda = true; if (novo >> this.k & 1) { this.quem = a.nome; this.te = 0; this.some(); this.marca(); if (this.dentro || this.k) this.diz(`${a.nome} encontrou o búzio dourado.`); } } } if (muda) this.M.manda(); }
  apita(d, dt) { const g = this.g; if (g.n.falando || g.missions.run || (g.player.car?.speed || 0) > 9 || (this.tb -= dt) > 0) return; const k = clamp(1 - d / OUVE, 0, 1); this.tb = 1.5 - 1.34 * k ** 0.7; g.audio.tone?.(760 + 760 * k * k, 790 + 800 * k * k, 0.06, 0.03 + 0.05 * k, 'triangle'); if (d < 14) g.input.treme?.(0.05); }
  poe(p) { if (this.m) return; const g = this.g, m = this.m = new THREE.Mesh(buzio(), g.M.prop); m.position.set(p.x, p.y + 0.12, p.z); m.castShadow = true; m.scale.setScalar(1.15); g.scene.add(m); }
  roda(dt) { const m = this.m, g = this.g; if (!m) return; m.rotation.y += dt * 1.4; m.position.y = this.p.y + 0.16 + sin(g.time * 2.2) * 0.05; if (this.d < 34 && (this.tl = (this.tl || 0) - dt) < 0) { this.tl = 0.5; g.fx.spark.add({ x: m.position.x + (Math.random() - 0.5) * 0.5, y: m.position.y + 0.35, z: m.position.z + (Math.random() - 0.5) * 0.5, vx: 0, vy: 0.35, vz: 0, l: 0.8, s0: 0.2, s1: 0.02, r: 1.8, g: 1.35, b: 0.4, a: 0.95 }); } }
  meu() { const g = this.g; this.mask |= 1 << this.k; this.s++; this.te = 0; this.quem = 'tu'; const P = { ...this.p }; this.some(); this.marca(); this.confete(P, 50); g.n.recebe(this.e.kz, 'Búzio dourado'); tilinta(g); g.audio.success?.(); this.M.manda(); g.hud.banner('Encontraste o búzio dourado', this.k + 1 < this.n ? 'Já vem outro. Ouve bem a pista.' : 'A cidade inteira andava à procura dele.', 'bom'); }
  some() { if (this.m) { this.m.removeFromParent(); this.m = null; } }
  get estado() { return [max(0, this.k), this.mask, this.s, 2, this.ini]; }
  get resta() { const i = this.passo; return this.k < 0 || this.achado || i < 0 || i + 1 >= PASSOS.length ? this.e.t1 : this.e.t0 + (this.ini + this.D * PASSOS[i + 1]) * 1000; }
  get grau() { return this.d < 12 ? 'A ferver!' : this.d < 26 ? 'Quente' : this.d < OUVE ? 'Morno' : ''; }
  get curto() { return this.k >= 0 && !this.achado ? this.grau : ''; }
  sub() { if (this.k < 0) return 'A esconder o búzio'; if (this.achado) return this.fim ? `${this.quem === 'tu' ? 'Foste tu que o encontraste' : 'Já o encontraram'}` : 'Já vem outro'; return this.grau || this.pista(this.passo); }
  get txt() { const e = this.e; return `Há ${this.n > 1 ? `${this.n} búzios de ouro escondidos, um de cada vez` : 'um búzio de ouro escondido na cidade'}. ${this.k < 0 || this.achado ? '' : `Pista: «${this.pista(this.passo)}» A próxima chega em ${conta(this.resta - this.g.comum.agora)}. `}Quem encontrar leva ${fmtKz(e.kz)}. Ao pé dele, o telefone apita.`; }
  nota(s) { return `${s} ${s === 1 ? 'búzio' : 'búzios'}`; }
  tira() { this.some(); this.g.n.marca('buzio'); }
}
