// Empurrar com as mãos: contentores, caixotes, barris, bancas, motas encostadas, carros, e endireitar um carro de rodas para o ar.
// Quem empurra fica preso ao que empurra: as palmas assentam em dois pontos da coisa e não saem de lá, o corpo inclina-se e vai
// atrás ao passo que o peso deixa. A direcção do manípulo vira a coisa aos poucos; largar o manípulo, saltar ou puxar para trás solta-a.
import * as THREE from 'three';
import { G } from '../physics.js';
import { clamp, damp, wrapAngle, smooth } from '../util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), MOVEL = ((0xffff << 16) | 6) >>> 0, { sin, cos, abs, hypot, atan2, min, max, PI } = Math;
const a1 = V(), a2 = V(), q1 = new THREE.Quaternion(), MAOS = [1.12, 0.98, 0.84, 0.7, 0.58, 0.48], LARGO = 0.17, DIST = 0.5;
export const PESADO = 14; // daqui para cima, em quilos, uma coisa não salta com o corpo: só se mexe com as mãos

export class Empurrao {
  // o: a coisa; yaw: para onde se empurra; E e D: onde assentam as palmas, em coordenadas da coisa
  constructor(p, o, yaw) { this.p = p; this.o = o; this.yaw = yaw; this.v = 0; this.real = 0; this.t = 0; this.fora = 0; this.para = 0; this.preso = 0; this.som = 0; this.E = V(); this.D = V(); this.lE = V(); this.lD = V(); this.solto = false; this.carro = !!o.wheels; this.d = DIST; this.dobra = 0; }
  // Onde está a coisa no desenho deste fotograma
  sitio() { const o = this.o; if (this.carro) { a2.copy(o.mesh.position); q1.copy(o.mesh.quaternion); } else { const r = o.body.rotation(); a2.copy(o.pos); q1.set(r.x, r.y, r.z, r.w); } }
  mundo(l, out) { return out.copy(l).applyQuaternion(q1).add(a2); }
  // Procura duas alturas boas para as mãos: a mais alta em que as duas palmas encontram a mesma face
  assenta() {
    const P = this.p.pos, ph = this.p.game.phys, dx = sin(this.yaw), dz = cos(this.yaw); this.sitio(); q1.invert(); for (const y of MAOS) { if (this.o.assento !== undefined && y > 0.9) continue; const h = [LARGO, -LARGO].map(s => ph.cast(P.x + dz * s, P.y + y, P.z - dx * s, dx, 0, dz, 0.95, MOVEL)); if (!h.every(x => x && ph.owner.get(x.collider.handle) === this.o && x.timeOfImpact > 0.02) || abs(h[0].timeOfImpact - h[1].timeOfImpact) > 0.3) continue; const m = (h[0].timeOfImpact + h[1].timeOfImpact) / 2;
      this.lE.set(P.x + dz * LARGO + dx * h[0].timeOfImpact, P.y + y, P.z - dx * LARGO + dz * h[0].timeOfImpact).sub(a2).applyQuaternion(q1); this.lD.set(P.x - dz * LARGO + dx * h[1].timeOfImpact, P.y + y, P.z + dx * LARGO + dz * h[1].timeOfImpact).sub(a2).applyQuaternion(q1); this.alt = y; this.d0 = m; return true; }
    return false;
  }
  // Começa a empurrar o que estiver mesmo à frente, se se puder
  static tenta(p, dx, dz) {
    const P = p.pos, ph = p.game.phys; let h = null, o = null; for (const y of [0.85, 0.5]) { h = ph.cast(P.x, P.y + y, P.z, dx, 0, dz, 0.62, MOVEL, null, true); if (h && h.timeOfImpact > 0.01) { o = ph.owner.get(h.collider.handle); break; } h = null; } if (!o || o.removed || !o.body) return null;
    if (o.wheels ? o.remoto || o.driver || o.lock || o.speed > 2.6 || o.boat || o.vira : !o.prop || o.fixed || o.presa || o.d.mass <= PESADO) return null; let nx = -h.normal.x, nz = -h.normal.z; const l = hypot(nx, nz); if (l < 0.35) { nx = dx; nz = dz; } else { nx /= l; nz /= l; } if (nx * dx + nz * dz < 0.62) return null;
    const E = new Empurrao(p, o, atan2(nx, nz)); if (E.carro) { const F = o.fwd, U = o.up, f = nx * F.x + nz * F.z; E.tombo = U.y < 0.45 && !o.dead; if (!E.tombo) { const k = hypot(F.x, F.z) || 1; if (abs(f) > 0.6) { E.sent = f > 0 ? 1 : -1; E.yaw = atan2(F.x / k * E.sent, F.z / k * E.sent); } else E.lado = true; } }
    return E.assenta() ? E : null;
  }
  // Antes de andar: manda na velocidade e na frente de quem empurra. Devolve false quando se larga
  guia(dt, a, ml, run) {
    const p = this.p, o = this.o, P = p.pos, g = p.game; if (o.removed || !o.body || o.presa || o.fixed || this.carro && (o.driver || o.remoto || o.lock)) return false; this.t += dt; this.sitio();
    const quer = ml > 0.35, er = quer ? wrapAngle(a - this.yaw) : 0; this.fora = quer && abs(er) > 1.15 ? this.fora + dt : 0; this.para = quer ? 0 : this.para + dt; this.atras = this.longe > 0.4 ? (this.atras || 0) + dt : 0; /* o corpo ficou preso noutra coisa */ if (this.fora > 0.12 || this.para > 0.3 || this.atras > 0.4) return false; const forte = 0.6 + 0.4 * smooth(0, 0.25, p.stam);
    if (this.tombo) return this.levanta(dt, quer); if (this.carro) this.puxaCarro(dt, quer, er, run, forte); else if (!this.leva(dt, quer, er, run, forte)) return false;
    // O corpo vai atrás das mãos, a meio braço da face
    this.mundo(this.lE, this.E); this.mundo(this.lD, this.D); const dx = sin(this.yaw), dz = cos(this.yaw), mx = (this.E.x + this.D.x) / 2 - dx * this.d - P.x, mz = (this.E.z + this.D.z) / 2 - dz * this.d - P.z, m = hypot(mx, mz), teto = max(1.1, this.real + 0.9); this.longe = m; if (m > 0.85 || abs(this.E.y - P.y - this.alt) > 0.5) return false; /* a velocidade da coisa mais o que falta para o sítio certo */ const r = this.anda ? this.real : 0; let vx = dx * r + mx * 8, vz = dz * r + mz * 8; const q = hypot(vx, vz), k = q > teto ? teto / q : 1; p.vel.x = vx * k; p.vel.z = vz * k; p.yaw += wrapAngle(this.yaw - p.yaw) * (1 - Math.exp(-14 * dt)); p.viraT = 0; return true;
  }
  // Uma coisa solta: vai na direcção das mãos, vira com elas, e pára contra o que não cede
  leva(dt, quer, er, run, forte) {
    const o = this.o, b = o.body, M = o.d.mass, l = b.linvel(), w = b.angvel(), dx = sin(this.yaw), dz = cos(this.yaw), r = b.rotation(), deita = abs(1 - 2 * (r.x * r.x + r.z * r.z)) < 0.75; /* pela rotação do corpo: um tronco caído e um carrinho de compras não têm matriz própria */ if (deita && !this.deita) { if (this.t > 0.2) return false; this.deita = true; } this.real = damp(this.real, clamp(l.x * dx + l.z * dz, 0, 5), 12, dt); this.anda = true; const vai = quer ? clamp(2.45 - M * 0.026, 0.8, 2.1) * forte * (run ? 1.35 : 1) * (1 - 0.35 * smooth(0.2, 1.1, abs(er))) * (this.longe > 0.3 ? 0.5 : 1) : 0;
    /* primeiro o corpo inclina-se e as mãos assentam, só depois a coisa cede */ if (this.t > 0.16) this.v += clamp(vai - this.v, -7 * dt, clamp(62 / M, 1.1, 3.4) * dt); this.v = min(this.v, this.real + 0.45); this.preso = quer && this.t > 0.6 && this.real < 0.12 ? this.preso + dt : 0; const gira = clamp(er * 2.2, -1, 1) * clamp(26 / M, 0.55, 1.15) * smooth(0.1, 0.45, this.t); this.yaw = wrapAngle(this.yaw + gira * dt);
    let y = l.y; /* o lancil: com força, a coisa sobe-o */ if (this.preso > 0.18 && !deita) { const c = o.d.mass > 34 ? 0.62 : 0.46, g = this.p.game, base = o.body.translation(), h = g.phys.cast(base.x + dx * c, base.y + 0.5, base.z + dz * c, 0, -1, 0, 0.6, G.RAY_WHEEL), s = h ? 0.5 - h.timeOfImpact : 0; if (s > 0.03 && s < 0.26) { y = max(y, 1.5); this.v = max(this.v, 0.7); this.sobe = 0.25; } } if ((this.sobe -= dt) > 0) this.v = max(this.v, 0.8);
    b.setLinvel({ x: dx * this.v, y: min(y, 1.5), z: dz * this.v }, true); /* as mãos seguram-na de pé: o atrito do chão, sozinho, tombava-a para a frente */ if (!deita) { const ux = 2 * (r.x * r.y - r.w * r.z), uz = 2 * (r.y * r.z + r.w * r.x), q = hypot(ux, uz), z = M > 34 || o.k === 'crate' ? 0.02 : 0.06, s = q > z ? 9 * (1 - z / q) : 0; b.setAngvel({ x: w.x * 0.3 - uz * s, y: gira, z: w.z * 0.3 + ux * s }, true); } if (this.deita) this.assenta(); this.p.stam = max(0, this.p.stam - dt * (run ? 0.05 : 1 / 6 + M * 0.0006)); this.barulho(dt, M / 40); return true;
  }
  // Um carro destravado: só anda para a frente e para trás, e as rodas viram para onde se quer ir
  puxaCarro(dt, quer, er, run, forte) {
    const o = this.o, b = o.body, g = this.p.game, l = b.linvel(), n = this.sent || 1, F = o.fwd, k = hypot(F.x, F.z) || 1; if (this.lado) { if (this.t > 0.9 && !this.disse) { this.disse = true; const s = g.stats.tut ||= {}; if ((s.lado = (s.lado || 0) + 1) < 4) g.hud.toast('De lado não anda. Empurra por trás ou pela frente'); } this.p.stam = max(0, this.p.stam - dt / 6); this.barulho(dt, 0.3); return; }
    this.yaw = atan2(F.x / k * n, F.z / k * n); const dx = sin(this.yaw), dz = cos(this.yaw); this.real = damp(this.real, clamp(l.x * dx + l.z * dz, 0, 5), 12, dt); this.anda = true; const m = o.S.mass, vai = quer ? clamp(1.9 - m / 3600, 0.35, 1.7) * forte * (run ? 1.3 : 1) : 0;
    if (this.t > 1.1 && quer) { /* um carro travado não se mexe com um encontrão: só cede a quem insiste */ if (!this.solto) { this.solto = o.towed = true; o.ctl.hand = 0; o.ctl.brake = 0; o.moved = true; g.traffic.parked?.forEach?.((q, i) => { if (q === o) g.traffic.parked.delete(i); }); } const f = clamp((vai - this.real) * 2.4, 0, 1) * min(1500, m * 1.15) * smooth(1, 2.2, this.t); b.applyImpulse({ x: dx * f * dt, y: 0, z: dz * f * dt }, true); }
    o.ctl.steer = clamp(-er * 1.5 * n * VOLTA, -1, 1); if (this.solto && !quer) o.ctl.brake = min(0.6, (o.ctl.brake || 0) + dt * 2); else o.ctl.brake = 0; this.p.stam = max(0, this.p.stam - dt * (1 / 6 + (run ? 0.05 : 0.012))); this.barulho(dt, 0.8);
  }
  // Carro de rodas para o ar ou deitado: com as duas mãos por baixo, vira-se para o outro lado
  levanta(dt, quer) {
    const o = this.o, p = this.p, P = p.pos, g = p.game; this.mundo(this.lE, this.E); this.mundo(this.lD, this.D); p.vel.x *= 0.8; p.vel.z *= 0.8; p.yaw += wrapAngle(this.yaw - p.yaw) * (1 - Math.exp(-14 * dt)); if (this.foi) return this.E.y - P.y < 1.75 && hypot(this.E.x - P.x, this.E.z - P.z) < 0.95 && o.vira; if (!quer) return false; const custa = clamp(o.S.mass / 1300, 0.6, 2.2); this.preso = min(1, this.t / custa);
    /* deitado de lado só cai para as rodas: tem de se empurrar do lado do tejadilho */ if (abs(o.up.y) < 0.8 && o.up.x * (P.x - o.pos.x) + o.up.z * (P.z - o.pos.z) < 0) { if (this.t > 0.6 && !this.disse) { this.disse = true; g.hud.toast('Do outro lado: empurra pelo tejadilho'); } this.t = min(this.t, custa * 0.9); return true; }
    if (this.t > custa) { /* tomba para longe de quem empurra */ const F = o.fwd, rx = P.x - o.pos.x, rz = P.z - o.pos.z, s = F.z * rx - F.x * rz > 0 ? 1 : -1; if (!o.endireita()) return false; if (o.vira) { o.vira.x = F.x * s; o.vira.z = F.z * s; o.vira.mao = custa; } this.foi = true; o.moved = true; g.audio.voz?.('esforco', P.x, P.y, P.z); g.audio.ruido?.('o_metal', 0.3); p.stam = max(0, p.stam - 0.25); g.stats.endireitou = (g.stats.endireitou || 0) + 1; } this.barulho(dt, 0.7); return true;
  }
  barulho(dt, k) { if ((this.som -= dt) > 0) return; const g = this.p.game, P = this.p.pos; if (this.preso > 0.4 || this.tombo || this.lado) { this.som = 1.5 + Math.random(); g.audio.voz?.('esforco', P.x, P.y, P.z); return; } this.som = clamp(0.62 / max(0.6, this.real), 0.28, 0.9); if (this.real > 0.15) { g.audio.burst(0.2, 260, 120, 0.05 + 0.04 * k); if (!this.carro && Math.random() < 0.5) g.fx.poeira?.(this.o.pos, 1, 0.35); } }
  // Depois de andar: as palmas na coisa, e o tronco tanto mais dobrado quanto mais baixo se agarra
  pousa(dt) { const b = this.p.b; if (this.larg) return; b.segura('E', this.E, 0.05); b.segura('D', this.D, 0.05); this.dobra = damp(this.dobra, clamp((1.02 - (this.alt || 1)) * 0.95, 0, 0.5) + 0.06 * clamp(this.preso * 2, 0, 1), 7, dt); }
  larga() { const o = this.o, b = this.p.b; this.larg = true; if (this.foi) this.p.empR = 1.2; /* endireitado o carro, não se agarra logo a ele outra vez */ if (this.solto && !o.removed && !o.driver) { o.towed = false; o.ctl.hand = 1; o.ctl.steer = 0; o.ctl.brake = 0; } b.segura('E', null); b.segura('D', null); }
}
const VOLTA = 1;
