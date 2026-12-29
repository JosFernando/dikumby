// Camião de dinheiro: o Dom Falcato desviou um carro blindado cheio de kumbu e ele anda às voltas ao bairro. A cidade inteira tem de o fazer parar,
// às pancadas e aos tiros: o estrago que cada um lhe faz soma-se ao dos outros. Parado, abre a porta e deixa cair os sacos, que se apanham a pé.
// Fica parado sempre os mesmos quarenta segundos e volta a arrancar: assim, sabendo quantas vezes já parou, todos sabem onde ele vai.
import { GB, col, shade } from '../geo.js';
import { clamp, fmtKz } from '../util.js';
import { acaso } from '../comum.js';
import { com } from '../gente/vias.js';
import { naFaixa } from '../veiculos/circuito.js';
import { Carrinha } from './carrinha.js';
import { Espalhados, longe, tilinta } from './macos.js';
import { gestoDe } from '../gente/gestos.js';

const { hypot, max, min, round, abs, random } = Math, PARADO = 40, SACOS = 10, PORTAS = ['cfe', 'cfd'], PERTO = 60;
export const VIDA = 170;
// Um saco do banco, atado em cima, com uma faixa à volta
let SACO = null; const saco = () => { const b = new GB(), p = col('#d9c49a'), c = col('#8a6a3c'), v = col('#2f7f6a'); b.lathe(0, 0, [[0.05, 0], [0.3, 0.02], [0.37, 0.16], [0.36, 0.34], [0.25, 0.52], [0.09, 0.62]], 14, p); b.lathe(0, 0, [[0.095, 0.6], [0.11, 0.63], [0.095, 0.66]], 10, c); b.lathe(0, 0, [[0.09, 0.65], [0.2, 0.78], [0.13, 0.8]], 10, shade(p, 0.92)); b.lathe(0, 0, [[0.374, 0.17], [0.374, 0.3]], 14, v); for (const s of [-1, 1]) for (const x of [-0.07, 0.07]) b.cbox(x, 0.235, s * 0.372, 0.03, 0.1, 0.02, col('#f6f1e2')); return b.build(); };

export class Camiao extends Carrinha {
  constructor(M, e, o) { super(M, e, o); this.pinta = '#2b3036'; this.r = 0; this.dano = 0; this.tp = 0; this.mask = 0; this.hp = 100; this.dentro = this.s > 0; this.tt = 0; }
  entra() { this.dentro = true; }
  outros() { const L = [], c = this.M.cod; for (const a of this.g.rede.amigos.values()) if (a.ev?.[0] === c) L.push(a); return L; }
  get rel() { return (this.g.comum.agora - this.e.t0) / 1000; }
  get pausa() { return this.tp > 0; }
  get anda() { return max(0, (this.tp ? this.tp / 10 : this.rel) - this.r * PARADO); }
  // O estrago todo desta volta, somado o de cada um
  get total() { let t = this.dano; for (const a of this.outros()) if (a.ev[1] === this.r) t += clamp(a.ev[2] | 0, 0, VIDA); return t; }
  update(dt) { this.ouve(); super.update(dt); }
  ouve() {
    let muda = false; for (const a of this.outros()) { const [, r, , , tp, m] = a.ev; if (!(r >= 0) || r > 99) continue; if (r > this.r) { this.nova(r); muda = true; } if (r === this.r) { if (tp > 0 && (!this.tp || tp < this.tp) && tp / 10 <= this.rel + 2) { this.para(tp); muda = true; } if (m && (m | this.mask) !== this.mask) { this.mask |= m; muda = true; this.some(); } } } if (muda) this.M.manda();
    if (this.tp) { if (this.rel > this.tp / 10 + PARADO) { this.nova(this.r + 1); this.M.manda(); this.arranca(); } } else if (this.P && this.rel > 0 && this.total >= VIDA) { this.para(round(this.rel * 10)); this.M.manda(); }
  }
  nova(r) { this.r = r; this.dano = 0; this.tp = 0; this.mask = 0; this.sacos?.limpa(); this.sacos = null; }
  arranca() { if (this.d < 260 && this.dentro) this.diz('O camião arrancou outra vez. Atrás dele!'); if (this.v) for (const k of PORTAS) this.v.asp.fecha?.(k); }
  diz(txt) { const g = this.g; if (g.state === 'play' && !g.cut) g.avisos?.poe?.({ txt, gr: 'ev:camiao' }); }
  // Parou: a porta abre-se e os sacos ficam no chão atrás dele, no mesmo sítio para todos
  para(tp) {
    const g = this.g, era = this.tp; this.tp = tp; this.sacos?.limpa(); this.sacos = null; if (!this.P) return; const u = this.anda, L = []; for (let j = 0; j < SACOS; j++) { const o = naFaixa(this.P, max(0, u - 0.5 - j * 0.085), {}), l = (acaso(this.h, this.r * 40 + j) - 0.5) * 4.4, x = o.x - o.dz * l, z = o.z + o.dx * l; L.push({ k: j, x, z, y: g.city.ground(x, z) }); } this.L2 = L.filter(p => !(this.mask >> p.k & 1)); if (this.L2.length) this.sacos = new Espalhados(g, this.L2, '#ffc93c', SACO ||= saco(), [0.4, 0.9]); if (era) return;
    const o = this.onde(), d = hypot(o.x - g.focus.x, o.z - g.focus.z); if (d < 220) { g.audio.golpe?.('chapa', 1.2, o.x, o.y, o.z); g.fx.sparks?.({ x: o.x, y: o.y + 1.2, z: o.z }, 24); for (let i = 0; i < 26; i++) g.fx.spark.add({ x: o.x - o.dx * 3, y: o.y + 1.4, z: o.z - o.dz * 3, vx: -o.dx * 4 + (random() - 0.5) * 5, vy: 2 + random() * 3, vz: -o.dz * 4 + (random() - 0.5) * 5, l: 2 + random(), s0: 0.15, s1: 0.1, r: 0.4, g: 0.75, b: 0.5, a: 0.95, grav: 2, drag: 1.4 }); if (this.dentro || d < 90) { this.dentro = true; g.hud.big?.('O camião parou!', 'alto'); this.diz('Sai do carro e apanha os sacos. Ele arranca daqui a nada.'); } }
  }
  some() { if (!this.sacos) return; for (const p of this.L2) if (this.mask >> p.k & 1) this.sacos.tira(p.k); this.L2 = this.L2.filter(p => !(this.mask >> p.k & 1)); }
  caidos() {
    const g = this.g, J = g.player; if (!this.tp || J.car || !this.L2 || g.n.dentro || J.st === 'rag' || g.dying || g.cut) return; const P = J.pos;
    for (const p of this.L2) if (abs(p.x - P.x) < 1.7 && abs(p.z - P.z) < 1.7 && abs(p.y - P.y) < 2.5) { this.mask |= 1 << p.k; this.s++; this.dentro = true; g.n.recebe(this.e.kz, '', true); tilinta(g); gestoDe(g, { x: p.x, y: p.y + 0.2, z: p.z }, 0.5); this.some(); this.M.manda(); return; }
  }
  // Só conta o estrago que eu lhe faço: o dos outros vem de cada um deles
  viva(v, o, d, dt) {
    const g = this.g, J = g.player; this.uv = this.u; this.d = d; v.contacts = 4; v.sub = 0; v.dents = 0; v.rpm = 900 + o.v * 160; v.load = 0.8; const q = max(0, this.hp - v.health), meu = v.moved || (J.car && hypot(J.car.pos.x - v.pos.x, J.car.pos.z - v.pos.z) < 9); v.moved = false; if (q > 0.05 && meu && !this.tp && this.rel > 0) { this.dano = min(VIDA, this.dano + min(26, q)); this.dentro = true; this.sujo = true; } if (this.sujo && (this.tt -= dt) < 0) { this.tt = 0.5; this.sujo = false; this.M.manda(); }
    const k = clamp(this.total / VIDA, 0, 1); v.health = this.hp = this.tp ? 34 : 100 - 58 * k; for (const n of PORTAS) { const D = v.asp.pecas?.get(n); if (this.tp) { if (D) { D.t = 1; D.alto = D.D.max; } else if (v.asp.n >= 0 && v.asp.n < 2) v.asp.abre(n, 1, 0.8, true); } }
    /* a barra da blindagem, só ao pé dele */ const barra = d < PERTO && !this.tp && this.rel > 0 && !g.missions.run; if (barra) g.hud.race?.(1, 1, 0, 1 - k, 'Blindagem do camião'); else if (this.barra) g.hud.race?.(); this.barra = barra;
  }
  get estado() { return [this.r, round(this.dano), this.s, this.tp, this.mask]; }
  get chega() { return this.P ? naFaixa(this.P, this.anda + (this.tp ? 0 : 9), {}) : null; }
  get curto() { return this.P ? this.tp ? 'Parou!' : longe(this.d ?? 0) : ''; }
  sub(d) { if (this.mau) return 'Hoje ele não sai'; if (!this.P) return 'A sair da garagem'; if (this.tp) return `Parou! ${this.L2?.length || 0} sacos no chão · ${longe(d)}`; const o = this.o; return d > 60 ? `${longe(d)} · ${com('em', this.g.rede.lugar(o.x, o.z))}` : `Blindagem a ${round((1 - clamp(this.total / VIDA, 0, 1)) * 100)}%`; }
  get txt() { return `O Dom Falcato desviou um camião cheio de kumbu. Batam-lhe até ele parar: caem ${SACOS} sacos de ${fmtKz(this.e.kz)}, que se apanham a pé. Quem apanhar mais leva outros ${fmtKz(this.premio)}.`; }
  nota(s) { return `${s} ${s === 1 ? 'saco' : 'sacos'}`; }
  get premio() { return this.e.kz * 5; }
  tira() { if (this.barra) this.g.hud.race?.(); this.barra = false; this.sacos?.limpa(); this.sacos = null; super.tira(); }
}
