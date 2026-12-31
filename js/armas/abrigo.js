// Cobertura: com alguém armado a apontar-te, quem está junto de um carro, de um muro ou de um balcão baixa-se sozinho atrás dele.
// Apontar ou disparar levanta-o; largar a mira volta a baixá-lo, e é aí que se recarrega. Não há tecla nem botão a mais.
const TUDO = ((0xffff << 16) | 7) >>> 0, VOLTA = [0, 0.55, -0.55, 1.1, -1.1];
export class Abrigo {
  constructor(A) { this.A = A; this.g = A.g; this.t = 0; this.ult = -99; this.on = false; }
  // Quem está a apontar-nos e mais perto
  ameaca() { const g = this.g, P = g.player.pos; let b = null, m = 45 * 45; for (const e of this.A.H.L) { if (e.gone || e.st === 'rag' || !e.fw?.on) continue; const d = e.pos.distanceToSquared(P); if (d < m) { m = d; b = e; } } return b; }
  // Há aqui qualquer coisa que tape até ao peito e deixe ver por cima?
  tapa(e) {
    const g = this.g, P = g.player.pos, a0 = Math.atan2(e.x - P.x, e.z - P.z), R = this.on ? 1.35 : 1.05; for (const d of VOLTA) { const x = Math.sin(a0 + d), z = Math.cos(a0 + d), b = g.phys.cast(P.x, P.y + 0.45, P.z, x, 0, z, R, TUDO, null, false); if (!b) continue; const o = g.phys.owner.get(b.collider.handle); if (o?.prop && o.d?.mass < 30) continue; if (!g.phys.cast(P.x, P.y + 1.57, P.z, x, 0, z, R + 0.5, TUDO, null, false)) return true; } return false;
  }
  // Quem se levanta de trás de um carro estica os braços: a bala sai por cima do tejadilho
  get alto() { return this.g.player.porCima ? 1.6 : 1.47; }
  antes(dt) {
    const A = this.A, g = this.g, pl = g.player, t = g.time; if ((this.t -= dt) <= 0) { this.t = 0.14; const e = this.ameaca(); if (e) { this.ult = t; (this.P ||= { x: 0, z: 0 }).x = e.pos.x; this.P.z = e.pos.z; } this.ha = t - this.ult < 5 && !!A.a.mun && !pl.car && this.tapa(this.P); }
    pl.porCima = this.ha && !pl.abriga && (A.mira || A.querT > t || t < A.prontoT) ? 1 : 0; /* e a vista sobe com quem espreita por cima */ const on = this.ha && A.visivel && A.pronto && pl.st === 'foot' && pl.grounded && !pl.swim && !g.input.run && !g.input.aim && !(A.querT > t) && t > A.ultTiro + 0.45; if (on !== this.on) { this.on = on; pl.abriga = on ? 1 : 0; if (on) g.n.ensina('armaAbrigo'); }
  }
}
