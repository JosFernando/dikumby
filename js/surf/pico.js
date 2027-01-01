// Quem mais está no pico: gente da banda sentada na prancha à espera da vez. Sobem e descem com cada onda, remam um bocado quando ela vem
// e dão o seu palpite sobre a tua. Ficam do lado de fora do rebentar, por isso nunca se atravessam à frente de ninguém.
import * as THREE from 'three';
import { MODELOS, acerta, escreve, faz, le } from '../perfil/aspecto.js';
import { lookDe, temMalha } from '../people.js';
import { waveHeight } from '../water.js';
import { clamp, damp } from '../util.js';
import { Colega } from './colega.js';
const { PI, abs, random, sin, cos } = Math, QUEM = [[3, 'branco sal', 'azul-marinho', '#efc23a', '#26221e', -812, 17], [0, 'mostarda', 'preto', '#2f7fa8', '#f4efe2', -816, -21], [5, 'azul-céu', 'telha', '#3d8a63', '#f0e6cf', -820, 31]];
const BOA = ['Xé! Viste essa?', 'Aiué, que onda!', 'Assim já dás aulas!', 'Essa foi de campeonato!'], MA = ['Acontece. A próxima é tua!', 'Rema mais cedo, avilo!', 'Levanta-te só na zona verde!', 'Calma, o mar não foge.'], VEM = ['Esta é tua! Rema!', 'Vai, vai, vai!', 'Olha ela aí!'];
const um = L => L[(random() * L.length) | 0];
export class Pico {
  constructor(S, n) { this.S = S; this.g = S.g; this.L = []; this.n = n; this.z = clamp(S.z ?? S.L.z, -385, -25); this.disse = 0; }
  junta(q, i) {
    const g = this.g, [mod, cc, bc, c1, c2, x, dz] = q, base = le(MODELOS[mod % MODELOS.length][2]), b = le(faz({ corpo: base.corpo === 1 ? 'f' : 'm', cima: 'regata', cimaC: cc, baixo: 'desporto', baixoC: bc, pes: 'descalco' })); for (const k in b) if (/^(cima|baixo|pes|chapeu)/.test(k)) base[k] = b[k]; base.mochila = 0; const look = lookDe(escreve(acerta(base))); temMalha(look, 20);
    const z = this.z + dz, y = waveHeight(x, z, g.time), e = g.peds.spawn({ pos: { x, y, z }, look, set: { yaw: -PI / 2, keep: true, friend: true, fica: true, fixo: true, intocavel: true, chao: y } }); if (!e) return; e.yaw = -PI / 2; const c = new Colega(g, c1, c2); c.alt = (x, z) => this.S.alt(x, z); c.tp = true;
    const p = { e, c, x, z, x0: x, z0: z, yaw: -PI / 2, v: 0, que: 2, f: i * 2.1, pos: e.pos }; e.ia = () => ({ tx: 0, tz: 0, sp: 0, yaw: p.yaw, livre: true }); p.rp = new THREE.Vector3(); p.rq = new THREE.Quaternion(); e.aposPose = b => { c.corpo(b); p.rp.copy(b.root.position).sub(e.pos); p.rq.copy(b.root.quaternion); p.ok = b; }; this.L.push(p);
  }
  passa(dt) {
    const g = this.g, o = this.S.onda, t = g.time; if (this.L.length < this.n && !this.erro) { this.junta(QUEM[this.L.length], this.L.length) ; if (this.L.length === (this.ja || 0)) this.erro = 1; this.ja = this.L.length; }
    for (const p of this.L) {
      if (p.e.gone) continue; /* com a onda a chegar remam contra ela; depois voltam devagar ao sítio */ const d = o ? p.x - o.x : 99, vem = o && d > -2 && d < 13; p.v = damp(p.v, vem ? 1.3 : p.x < p.x0 - 0.6 ? -0.35 : 0, 2, dt); p.x -= p.v * dt; p.que = vem ? 1 : 2; p.yaw = -PI / 2 + 0.32 * sin(t * 0.21 + p.f) * (vem ? 0.2 : 1);
      const e = p.e, c = p.c, y = this.S.alt(p.x, p.z); e.pos.set(p.x, y, p.z); e.chao = e.chaoY = y; e.yaw = p.yaw; const s = [p.que, 1, 0, 0]; c.pr.visible = true; c.sent = damp(c.sent, s[0] === 2 ? 1 : 0, 3, dt); c.pe = 0; c.b += dt * (vem ? 5.2 : 0); c.V = 0; c.inc = 0; c.assenta(p.x, p.z, p.yaw, 0.8, 0, dt); c.poePrancha(); c.st = 'rema'; c.desce = 1; /* ao longe a rua só desenha figuras de pé: aqui o corpo tem de ser verdadeiro, senão ficava alguém em pé na prancha */ const J = g.player.pos, l = Math.hypot(J.x - p.x, J.z - p.z); if (l < 110) { e.corpo(); e.usado = t; } e.visto = l < 110; c.pr.visible = e.visto;
    }
  }
  // Nem todos os fotogramas a rua volta a pôr a pose; nos outros, o corpo fica na mesma assente na prancha
  assenta() { for (const p of this.L) { const b = p.e._b; if (b && b === p.ok) { b.root.position.copy(p.e.pos).add(p.rp); b.root.quaternion.copy(p.rq); } } }
  diz(que) { const S = this.S, t = this.g.time; if (t - this.disse < 9 || !this.L.length) return; const q = this.L.filter(p => !p.e.gone).sort((a, b) => abs(a.z - S.z) - abs(b.z - S.z))[0]; if (!q) return; this.disse = t; this.g.vida?.fala?.diz?.(q.e, um(que === 'boa' ? BOA : que === 'ma' ? MA : VEM), 3); }
  tira() { for (const p of this.L) { p.c.tira(); p.e.aposPose = null; if (!p.e.gone) this.g.peds.remove(p.e); } this.L.length = 0; }
}
