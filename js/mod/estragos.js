// Estragos: o que cede na cidade conforme a pancada, seja de carro, explosão, bala, lâmina ou punho. As árvores estão em
// js/estragos/arvores.js. Quem parte avisa os outros jogadores, para a árvore cair em todos os ecrãs.
//   choque(v, colisor, dv, P, N)  bala(r, P, d, arma, q, quem)  golpe(colisor, X, fx, fz, r, k)  explosao(P, força, quem)
// Acontecimento (es): lista de [1 = árvore, número, rumo, velocidade do carro]
import { Arvores } from '../estragos/arvores.js';
import { clamp } from '../util.js';
const { hypot, min, max, atan2, sin, cos, round, sqrt } = Math, MADEIRA = [0.62, 0.47, 0.3];

export default class Estragos {
  constructor(g) {
    const n = g.n; this.g = g; this.arv = new Arvores(g, this); this.env = []; this.te = 0; n.recebeDe('es', (a, ...L) => this.chega(a, L), true); n.ouve('petardo', (x, z) => this.explosao({ x, y: g.city.ground(x, z), z }, 4, g.player));
    n.dica({ id: 'arvores', grupo: 'Cidade', titulo: 'Árvores que caem', txt: 'Um carro depressa, uma explosão ou uma catana deitam árvores abaixo. Sai de baixo quando estalar!' });
  }
  // Um carro bateu no que está parado. Verdadeiro se a coisa cedeu: o carro segue, com menos força
  choque(v, h, dv, P, N) {
    const g = this.g, j = this.arv.de(h); if (j === undefined) return false; const m = v.S.mass, F = dv * m / 1200, pv = v.vel, sp = hypot(pv.x, pv.z); if (sp < 0.8) return false; const falta = this.arv.falta(j), k = sqrt(max(0.03, 1 - 1200 / m * falta * falta * 0.92 / (sp * sp))), u = k * sp, vb = u > 9.5 ? u : 0, dx = pv.x, dz = pv.z;
    /* devagar, a árvore vai para a frente; a meia velocidade é empurrada para o lado e o carro passa; depressa, o carro leva o pé do tronco e a copa cai para trás */
    const p = this.arv.acha(j).p, q = vb ? 0 : clamp((u - 2.5) / 3, 0, 1) * 1.35 * (dx * (p[2] - v.pos.z) - dz * (p[0] - v.pos.x) > 0 ? 1 : -1), rx = dx * cos(q) - dz * sin(q), rz = dz * cos(q) + dx * sin(q);
    if (!this.arv.leva(j, F, { dx: rx, dz: rz, vb, carro: v, cota: 0.55 })) return false; v.body.setLinvel({ x: dx * k, y: min(pv.y, 0.8), z: dz * k }, true); const w = v.body.angvel(); v.body.setAngvel({ x: w.x * 0.3, y: w.y * 0.35, z: w.z * 0.3 }, true);
    v.dent(P, N, 1.2 + min(F, 12) * 0.22); v.health -= (1 + min(F, 16) * 0.55) * (v.driver === 'player' ? 1 : 1.4); g.crashFx(v, P, clamp(1.5 + F * 0.25, 2, 6)); if (v.driver === 'player') { const c = g.player.cam; c.shake = max(c.shake, min(2.4, 0.7 + F * 0.07)); if (F > 17) g.player.hurt((F - 17) * 1.3); g.police.crime(0.03); g.n.ensina('arvores'); this.conta(j, rx, rz, vb); } return true;
  }
  // Tiro numa árvore: salta madeira. (As marcas de bala não se põem no tronco porque ele pode cair)
  bala(r, P, d, a, q, quem) {
    const g = this.g, j = this.arv.de(r.h.collider.handle); if (j === undefined) return false; const c = g.camera.position.distanceTo(P); if (c < 80) { g.fx.poeira(P, a.bagos ? 1 : 3, 0.45, MADEIRA); if (c < 45) g.audio.burst(0.05, 1500, 420, 0.13 / (1 + c * 0.1), 'bandpass'); }
    if (this.arv.leva(j, (a.bagos ? 0.22 : clamp(a.dano / 70, 0.15, 1.1)) * q, { dx: d.x, dz: d.z, w: 0.45 }) && quem === g.player) { this.conta(j, d.x, d.z, 0); g.n.ensina('arvores'); } return true;
  }
  // Murro, pontapé, pau ou catana no que está parado
  golpe(h, X, fx, fz, r, k) {
    const g = this.g, j = this.arv.de(h); if (j === undefined) return false; const t = r.o.tipo, corta = t === 'lamina', F = (corta ? 1.75 : t === 'bastao' ? 0.35 : r.ac.som === 'pontape' ? 0.14 : 0.06) * max(0.6, k), C = g.n.m.combate, eu = r.quem.isPlayer; C.som(corta || t === 'bastao' ? 'bastao' : 'soco', 0.4 + k * 0.3, X); g.fx.poeira(X, corta ? 4 : 2, 0.35, MADEIRA); if (corta) { g.audio.burst(0.05, 2200, 500, 0.3 / (1 + g.camera.position.distanceTo(X) * 0.1), 'bandpass', 1.2); if (eu) for (let i = 0; i < 2; i++) g.props.shard(X, { x: -fx * 3, y: 1, z: -fz * 3 }, i ? '#a9814e' : '#c9a26a', 0.24 + Math.random() * 0.2); }
    if (this.arv.leva(j, F, { dx: fx, dz: fz, w: 0.4 }) && eu) { this.conta(j, fx, fz, 0); g.police.crime(0.03); g.n.ensina('arvores'); } return true;
  }
  explosao(P, F, quem) { this.eu = quem === this.g.player || quem?.driver === 'player' || !quem?.remoto; this.arv.explosao(P, F); }
  // ---------- Entre jogadores ----------
  conta(j, dx, dz, vb) { this.g.n.m.gente?.reac.foi('arvore'); if (this.g.rede.on && this.env.length < 8) this.env.push([1, j, round(atan2(dx, dz) * 100) / 100, round(vb)]); }
  chega(a, L) {
    const g = this.g, T = g.time, B = a.esB ||= { v: 10, t: T }; B.v = min(10, B.v + (T - B.t) * 0.8); B.t = T; for (const q of L.slice(0, 8)) { if (!Array.isArray(q) || q[0] !== 1 || !q.every(Number.isFinite) || B.v < 1) continue; const j = q[1] | 0, t = this.arv.acha(j); if (j < 0 || j >= this.arv.total || !t || this.arv.limite(t) === Infinity || hypot(t.p[0] - a.pos.x, t.p[2] - a.pos.z) > 160) continue; B.v--; this.arv.cai(j, { dx: sin(q[2]), dz: cos(q[2]), w: 0.6, vb: clamp(q[3], 0, 40), rede: true }); }
  }
  update(dt) { this.arv.update(dt); if (this.env.length && (this.te -= dt) <= 0) { this.te = 0.12; this.g.n.evento('es', ...this.env.splice(0, 8)); } }
}
