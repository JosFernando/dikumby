// O cobrador do candongueiro. A andar vai de pé no degrau da porta de correr, aberta, agarrado à calha do tejadilho e um pouco debruçado para fora;
// parado, desce para o chão e chama gente ao pé da porta; quando quem joga vai lá dentro (ou o carro o vem buscar), senta-se à frente e fecha a porta.
import * as THREE from 'three';
import { Body, temMalha } from '../people.js';
import { carGeo, temGeo } from '../carbody.js';
import { mao, maoLivre } from '../gente/maos.js';
import { levanta, senta } from '../carros/sentado.js';
import { G as FG } from '../physics.js';
import { clamp, damp, smooth } from '../util.js';
const { sin, PI, max, min } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), EZ = V(0, 0, 1), EY = V(0, 1, 0), t = V(), a = V(), p = V(), d = V(), q = new THREE.Quaternion(), QZ = new THREE.Quaternion(), QY = new THREE.Quaternion();
const PORTA = 'ptd', LONGE = 48;

class Cobrador {
  constructor(g, i) { this.g = g; this.i = i; this.look = temMalha('lotad') ? 'lotad' : 'cobrador'; this.b = new Body(g, this.look, 0.96, i % 3); this.pos = this.b.root.position; this.larga(); }
  larga() { const v = this.v; if (v && !v.removed && this.abriu) v.asp?.fecha?.(PORTA); if (this.b.sent) levanta(this.b); for (const l of ['E', 'D']) maoLivre(this.b, l); this.v = null; this.abriu = false; this.b.root.visible = false; this.u = 1; this.vz = this.t = this.voz = this.bate = this.tr = this.dentro = this.ap = 0; this.parou = 0; this.andou = 1; }
  toma(v) { this.larga(); this.v = v; this.u = v.speed < 0.6 ? 0 : 1; this.andou = this.u; this.tipo = v.kind; const S = v.S, P = S.portas?.[1] || [0.6, -0.6], u = temGeo(v.kind, 0) ? carGeo(v.kind, 0).userData : {}; this.M = { x: S.W / 2, z: P[0] - 0.36, frente: P[0], chao: (u.y0 ?? 0.29) + 0.02, tecto: z => u.roof?.(z) ?? S.H, tum: S.tum || 0.9 }; }
  // Há sítio no chão, do lado de fora da porta?
  folga(x, m) { const v = this.v; v.world(t.set(-v.S.W / 2 - 0.02, 0, this.M.z), t); d.set(-1, 0, 0).applyQuaternion(v.rq); return !this.g.phys.cast(t.x, v.rp.y + 0.85, t.z, d.x, 0, d.z, m, FG.RAY_ALL, v.body); }
  // Vem aí um carro estacionado ou um poste, rente à porta?
  rente() { const v = this.v; if (v.speed < 2) return false; v.world(t.set(-v.S.W / 2 - 0.42, 0, v.S.L / 2), t); d.set(0, 0, 1).applyQuaternion(v.rq); return !!this.g.phys.cast(t.x, v.rp.y + 1.1, t.z, d.x, 0, d.z, 3 + v.speed * 0.5, FG.RAY_ALL, v.body); }
  update(dt) {
    const { g, v, b, M } = this, r = b.root, A = v.asp; this.t += dt; this.voz = max(0, this.voz - dt); const leva = v.chamado || v.leva, livre = !(A?.gente || []).some(o => o[0] === 1) && v.leva?.i !== 1;
    if (leva || this.senta > 0) { /* vai sentado à frente, ao lado de quem guia, e a porta fica por conta de quem entra */ this.senta = leva ? 1 : 0; if (leva) { if (this.abriu) { this.abriu = false; A?.fecha?.(PORTA); } this.ap = damp(this.ap, 0, 8, dt); r.visible = livre && this.ap < 0.4 && !!senta(b, v, 1, dt); return; } levanta(b); this.u = this.andou = v.speed < 0.6 ? 0 : 1; }
    /* parado mesmo, e com espaço ao lado, desce; mal o carro anda, sobe */ this.parou = v.speed < 0.5 ? this.parou + dt : 0; if ((this.tr -= dt) < 0) { this.tr = 0.3; this.chega = this.folga(0, 1.05); this.perto = this.rente(); } if (v.speed > 0.9 || !this.chega) this.andou = 1; else if (this.parou > 0.9) this.andou = 0;
    if (this.andou && this.u < 0.05) this.bate = 0.9; this.u = clamp(this.u + (this.andou ? 1 : -1) * dt / 0.62, 0, 1); this.dentro = damp(this.dentro, this.perto ? 1 : 0, 6, dt);
    const aberta = !!A?.abre?.(PORTA, 1.4, 1, false); this.abriu ||= aberta; this.ap = aberta ? A.pecas.get(PORTA)?.a ?? 0 : 0; const u = smooth(0, 1, this.u); r.visible = this.ap > 0.55 || u < 0.02 || !A; if (!r.visible) return;
    // Os pés: no degrau, com o corpo do lado de fora, ou no chão, meio passo ao lado
    const xs = -M.x + 0.03 + this.dentro * 0.16, xc = -M.x - 0.52, x = xc + (xs - xc) * u, z = M.z + (M.frente + 0.28 - M.z) * (1 - u); v.world(t.set(x, 0, z), t); const chao = clamp(g.city.ground(t.x, t.z), v.rp.y - 0.35, v.rp.y + 0.4); a.set(xs, M.chao, z).applyQuaternion(v.rq).add(v.rp); r.position.set(t.x, chao, t.z).lerp(a, u); r.position.y += sin(PI * u) * 0.1;
    const inc = (0.17 - 0.2 * this.dentro + sin(this.t * 1.7) * 0.012) * u, rumo = u > 0.5 ? -0.42 : -PI / 2 - 0.25; this.yaw = this.yaw === undefined ? rumo : damp(this.yaw, rumo, 9, dt); q.copy(v.rq); if (u < 1) q.slerp(QY.setFromAxisAngle(EY, Math.atan2(v.fwd.x, v.fwd.z)), 1 - u); r.quaternion.copy(q).multiply(QZ.setFromAxisAngle(EZ, inc)).multiply(QY.setFromAxisAngle(EY, this.yaw));
    this.dj = (this.dj || 0) + dt; if (g.eco?.ap > 1 && (this.im = !this.im)) return; const dj = this.dj; this.dj = 0; b.pose(dj, { speed: this.u > 0.02 && this.u < 0.98 ? 1.5 : 0, wave: u < 0.3 && this.voz > 0 }); r.updateMatrixWorld(true);
    /* a mão de dentro na calha do tejadilho */ const w = smooth(0.35, 0.8, u); if (w > 0.01) { const zg = min(z + 0.2, M.frente + 0.3); p.set(-M.x * M.tum + 0.05, M.tecto(zg) - 0.005, zg).applyQuaternion(v.rq).add(v.rp); b.fecha?.((b.fechada || 0) | 1); mao(b, 'E', p, w, a.set(0.25, -1, 0).applyQuaternion(v.rq), d.set(1, -0.12, 0.25).applyQuaternion(v.rq), 0.5, true); } else maoLivre(b, 'E');
    /* a de fora: duas palmadas na chapa a mandar andar, ou um sinal a quem está no passeio */ if (this.bate > 0) { this.bate -= dj; const k = max(0, sin(this.bate * 14)), o = smooth(0, 0.2, 0.9 - this.bate) * smooth(0, 0.2, this.bate); p.set(-M.x * M.tum - 0.02 - 0.09 * (1 - k), M.tecto(z) - 0.12, z - 0.28).applyQuaternion(v.rq).add(v.rp); mao(b, 'D', p, o * w, a.set(1, 0, 0).applyQuaternion(v.rq), d.set(0, 0.9, -0.3).applyQuaternion(v.rq), 0.7, true); if (k > 0.95 && !this.som) { this.som = 1; g.audio.golpe?.('chapa', 0.12, r.position.x, r.position.y + 1.4, r.position.z); } else if (k < 0.5) this.som = 0; }
    else if (u > 0.9 && this.voz > 0) { const o = min(1, this.voz * 3), k = sin(this.t * 9); p.set(-M.x - 0.62, M.chao + 1.28 + k * 0.05, z + 0.42).applyQuaternion(v.rq).add(v.rp); mao(b, 'D', p, o, a.set(0, -1, 0.1).applyQuaternion(v.rq), d.set(-0.7, 0.25, 0.7).applyQuaternion(v.rq), 0.6); } else maoLivre(b, 'D');
  }
}
export class Cobradores {
  constructor(vida) { this.vida = vida; this.g = vida.g; this.L = vida.cobs; this.t = 0; }
  serve(v) { return v.S.candongo && !v.dead && !v.removed && !v.remoto && !v.semCobrador && v.rb !== null && (v.driver === v.ai && v.ai && v.ai.mode !== 'park' || (v.driver === 'player' && this.g.missions?.taxi)); }
  escolhe() {
    const g = this.g, cam = g.camera.position, L = [...g.vehicles].filter(v => this.serve(v)).map(v => [v.pos.distanceTo(cam) - (this.L.some(c => c.v === v) ? 6 : 0), v]).filter(k => k[0] < LONGE).sort((a, b) => a[0] - b[0]).slice(0, 2).map(k => k[1]); for (const c of this.L) if (c.v && !L.includes(c.v)) c.larga();
    for (const v of L) { if (this.L.some(c => c.v === v)) continue; let c = this.L.find(c => !c.v); if (!c) { if (this.L.length > 1 || !temMalha('lotad') && !temMalha('cobrador')) continue; this.L.push(c = new Cobrador(g, this.L.length)); } c.toma(v); }
  }
  update(dt) { if ((this.t -= dt) < 0) { this.t = 0.25; this.escolhe(); } for (const c of this.L) { if (!c.v) continue; if (!this.serve(c.v)) { c.larga(); continue; } c.update(dt); } }
}

