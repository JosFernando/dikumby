// No parque: o carrinho encosta atrás do carro, abre-se a mala, e os sacos passam do cesto para lá, um em cada mão.
// Num carro sem mala vão para o banco de trás, por cima da porta; numa carrinha, para a caixa aberta.
import * as THREE from 'three';
import { Cena } from '../gente/assalto.js';
import { sitioDe } from '../gente/carga.js';
import { inclina } from '../gente/gestos.js';
import { damp, smooth, wrapAngle, dampAngle } from '../util.js';
import { Carrinho, chegaA, ASAS } from './carrinho.js';
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), A = V(), P = V(), D = V(), F = V(), L = V(), C = V(), CAM = { d: 3.3, a: 1.5, f: 56, s: 1 };
const eixos = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };

// Os carros onde se podem pôr as compras: os que quem joga já usou, parados e sem ninguém ao volante
export const serve = v => v.asp && !v.remoto && !v.dead && !v.S.police && !v.S.emerg && !v.lock && !v.boat && v.kind !== 'heli' && !(v.wheels?.length < 4) && abs(v.speed) < 0.5 && !v.driver && (v.moved || v.keep);
// Onde ficam o carrinho e os pés: { s, x, z, yaw, cx, cz, lado }, ou null se não couber
export function encaixe(c, v) {
  const p = c.g.player, s = sitioDe(v, p.pos); v.world(s.pe, A); const x = A.x, z = A.z, yaw = atan2(v.fwd.x, v.fwd.z) + s.yaw; eixos(yaw); const f = (c.x - x) * F.x + (c.z - z) * F.z, l = (c.x - x) * L.x + (c.z - z) * L.z; if (f > 0.35 || hypot(f, l) > 3.2 || abs(c.y - v.pos.y) > 1.6) return null;
  for (const k of [l < 0 ? -1 : 1, l < 0 ? 1 : -1]) { const cx = x + L.x * k - F.x * 0.22, cz = z + L.z * k - F.z * 0.22; if (c.livre(cx, c.y, cz, yaw)) return { s, x, z, yaw, cx, cz, lado: k }; } return null;
}

export class Arruma extends Cena {
  constructor(p, c, v, q, fim) {
    super(p, { pos: v.pos, st: 'idle', escala: 1 }, null, fim); this.c = c; this.v = v; this.q = q; this.mE = c.mE; this.mD = c.mD; c.volta = 1; this.inc = c.inc || 0; this.c0 = [c.x, c.z, c.yaw]; this.T = 0.45 + hypot(c.x - q.cx, c.z - q.cz) / 1.7 + abs(wrapAngle(q.yaw - c.yaw)) * 0.3; this.f = 'encosta'; this.n = 0; this.nas = null; this.caem = []; this.vis = V(); this.cF = V(q.x, c.y + 1, q.z); this.lid = q.s.tipo === 'mala'; (v.compras ||= []);
  }
  get foco() { return this.cF; } get plano() { return CAM; }
  passo(dt, locked) { const v = this.v; if (v.dead || v.driver || abs(v.speed) > 0.8) { this.larga(); return; } if (this.t > 0.35 && this.g.input.hit.KeyE) { this.g.input.hit.KeyE = 0; this.rapido = 2; } super.passo(dt * (this.rapido || 1), locked); }
  corpo(dt, inc = 0, fecha = 0) { this.pose(dt, { olha: this.vis, dir: this.f === 'encosta' ? 0 : this.dir, fecha }); const b = this.p.b; this.inc = damp(this.inc, inc, 9, dt); if (this.inc > 0.004) inclina(b, this.inc); this.fE = this.mE.faz(b, dt); this.fD = this.mD.faz(b, dt); this.pendura(); this.cai(dt); }
  aqui(dt, yaw) { return chegaA(this, dt, this.q.x, this.q.z, yaw); }
  encosta(dt) {
    const { c, p, q } = this, u = smooth(0, 1, this.ft / this.T), [x0, z0, y0] = this.c0, R0 = p.pos; c.x = x0 + (q.cx - x0) * u; c.z = z0 + (q.cz - z0) * u; c.yaw = y0 + wrapAngle(q.yaw - y0) * u; c.chao(dt); c.poe(); c.punho(A); const dx = A.x - R0.x, dz = A.z - R0.z, k = min(1, dt * 14), m = p.desloca(dx * k, -2 * dt, dz * k); p.speed = dt > 0 ? min(3, hypot(m.x, m.z) / dt) : 0; p.vel.set(0, 0, 0); p.yaw = dampAngle(p.yaw, c.yaw, 14, dt); this.vis.set(q.x, c.y + 0.9, q.z); c.barra(16); this.corpo(dt, 0.05, 3); c.rodas(dt, p.speed); if (this.ft > this.T + 0.08) this.muda(this.lid ? 'abre' : 'pega');
  }
  // A tampa sobe com a mão direita
  tampa(k, w) { const v = this.v, a = v.asp; a.poeTampa?.(k); const o = a.pegaTampa?.(A); if (!o || !w) { this.mD.solta(8); return; } v.world(o, C); C.y = min(C.y, this.p.pos.y + 1.98); this.vis.copy(C); eixos(this.p.yaw); this.mD.vai(C, P.copy(CIMA), D.copy(F).addScaledVector(CIMA, 0.3 * k), 16); }
  abre(dt) { const d = this.aqui(dt, this.q.yaw); if (d > 0.14 && this.ft < 1.8 && !this.ab) { this.tA = this.ft; this.mE.solta(8); this.mD.solta(8); this.corpo(dt); return; } if (!this.ab) { this.ab = true; this.v.asp.abre?.('mala', 60, 1); } const u = min(1, (this.ft - (this.tA || 0)) / 0.7); this.tampa(smooth(0.25, 0.95, u), u < 0.9); this.corpo(dt, 0.1); if (u >= 1) this.muda('pega'); }
  // Meia volta para o cesto: um saco em cada mão, pelas asas
  pega(dt) {
    const { c, q, p } = this, t = this.ft, y = q.yaw + q.lado * PI * 0.5, d = this.aqui(dt, y), S = c.sacos.slice(-2); eixos(p.yaw); const alvo = (m, h) => { m.getWorldPosition(C); C.y += ASAS + 0.02; A.set(C.x - p.pos.x, 0, C.z - p.pos.z); const l = A.length(); if (l > 0.66) { C.x = p.pos.x + A.x * 0.66 / l; C.z = p.pos.z + A.z * 0.66 / l; } this.vis.copy(C); h.vai(C, P.copy(L).multiplyScalar(h === this.mE ? -1 : 1).addScaledVector(BAIXO, 0.3), D.copy(BAIXO).addScaledVector(F, 0.5), 13); };
    /* o da esquerda para a mão esquerda */ if (S.length > 1) { const l = m => { m.getWorldPosition(C); return (C.x - p.pos.x) * L.x + (C.z - p.pos.z) * L.z; }; if (l(S[0]) < l(S[1])) S.reverse(); } if (S[0]) alvo(S[0], this.mE); if (S[1]) alvo(S[1], this.mD); else this.mD.solta(8); this.corpo(dt, 0.42); if (d < 0.2 && ((t > 0.36 && this.fE < 0.2 && (!S[1] || this.fD < 0.2)) || t > 0.95)) { this.nas = S.map((m, i) => { this.g.scene.attach(m); return [m, i ? 10 : 7]; }); c.sacos = c.sacos.filter(m => !S.includes(m)); this.g.audio.burst?.(0.12, 3000, 1300, 0.06, 'highpass', 0.6); this.muda('poe'); }
  }
  // Onde fica cada saco dentro do carro, no espaço dele
  lugar(k, o) { const { s } = this.q, v = this.v, W = v.S.W / 2, i = k % 2 ? 1 : -1, j = k >> 1; if (s.tipo === 'banco') return o.set(-Math.sign(s.yaw || 1) * (W - 0.42), s.p.y, s.p.z + i * 0.17); return o.set(i * 0.2, s.teto ? max(0.34, s.teto - 0.5) : s.p.y, s.p.z + (s.tipo === 'caixa' ? 0.05 : 0.08) - 0.1 + j * 0.26); }
  poe(dt) {
    const { q, v, p } = this, t = this.ft; this.aqui(dt, q.yaw); eixos(p.yaw); const h = t < 0.42 ? 0.3 : 0.04; for (const [i, [, o]] of this.nas.entries()) { v.world(this.lugar(this.n + i, C), A); A.y += ASAS + h; const x = A.x - p.pos.x, z = A.z - p.pos.z, l = hypot(x, z); if (l > 0.7) { A.x = p.pos.x + x * 0.7 / l; A.z = p.pos.z + z * 0.7 / l; } /* por cima da beira, com o braço que calhar daquele lado */ const m = o === 7 ? this.mE : this.mD; if (i === 0) this.vis.copy(A); m.vai(A, P.copy(L).multiplyScalar(o === 7 ? -1 : 1).addScaledVector(BAIXO, 0.3), D.copy(BAIXO).addScaledVector(F, 0.5), 12); }
    this.corpo(dt, t > 0.3 ? 0.46 : 0.12, 3); if (t > 0.72) { for (const [m] of this.nas) this.larguei(m); this.nas = null; this.g.audio.golpe?.('corpo', 0.14, v.pos.x, v.pos.y + 0.6, v.pos.z); this.muda(this.c.sacos.length ? 'pega' : 'remata'); }
  }
  larguei(m) { const v = this.v; v.mesh.updateWorldMatrix(true, false); v.mesh.attach(m); const p1 = v.mesh.worldToLocal(v.world(this.lugar(this.n++, C), V())); m.rotation.set(0, PI / 2 + sin(this.n * 5) * 0.2, 0); this.caem.push({ m, p0: m.position.clone(), p1, t: 0 }); v.compras.push(m); }
  cai(dt) { for (const q of this.caem) { q.t += dt / 0.22; const u = min(1, q.t); q.m.position.lerpVectors(q.p0, q.p1, u); } this.caem = this.caem.filter(q => q.t < 1); }
  remata(dt) { if (this.ft < 0.16 || !this.lid) { this.mE.solta(8); this.mD.solta(8); this.aqui(dt, this.q.yaw); this.corpo(dt); if (!this.lid && this.ft > 0.25) this.sai(); return; } const u = min(1, (this.ft - 0.16) / 0.66); this.aqui(dt, this.q.yaw); this.mE.solta(8); this.tampa(1 - smooth(0.3, 0.9, u), u < 0.93); this.corpo(dt, 0.16 * smooth(0.4, 0.9, u)); if (u >= 1) this.sai(); }
  // Fechou-se tudo: o carrinho fica ali, que alguém da casa o vem buscar
  sai() { this.feitoTudo = true; this.c.larga(); this.acaba(); }
  pendura() { if (this.nas) for (const [m, o] of this.nas) { this.p.b.bones[o].localToWorld(A.set(0, -0.09, 0)); m.position.set(A.x, A.y - ASAS, A.z); m.rotation.set(0, this.p.yaw + PI / 2, 0); } }
  soltaMaos() { this.c.inc = this.inc; if (this.p.b.rag) this.c.larga(true); }
  larga() { if (this.acabou) return; /* os que iam nas mãos voltam ao cesto */ if (this.nas) { for (const [m] of this.nas) { m.removeFromParent(); this.c.ensaca(this.c.sacos.length); } this.nas = null; } this.c.aoPunho(0); this.acaba(); }
  acaba() { if (this.acabou) return false; const v = this.v; for (const q of this.caem) q.m.position.copy(q.p1); this.caem = []; if (this.ab) { v.asp?.poeTampa?.(0); v.asp?.fecha?.('mala'); } if (this.lid) for (const m of v.compras) m.visible = false; return super.acaba(); }
}
Carrinho.prototype.arruma = function (v, q, fim) { return new Arruma(this.g.player, this, v, q, fim); };
