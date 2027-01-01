// O corpo de quem joga, quando mais ninguém manda nele. A andar e parado, a cabeça vai para onde a câmara olha, para quem está a falar ali ao pé
// ou para um carro que vem depressa. Ao fim de uns segundos sem fazer nada, mexe-se: mãos nos bolsos, braços cruzados, espreguiçar, relógio, a nuca,
// e com música ao pé marca o compasso com a cabeça e com o pé. Carregar em qualquer coisa acaba logo com isso.
import * as THREE from 'three';
import { POSE, noCorpo } from './poses.js';
import { mao, maoLivre } from './maos.js';
import { clamp, damp, smooth, wrapAngle } from '../util.js';
const { sin, cos, abs, hypot, atan2, tan, PI, random } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), F = V(), L = V(), A = V(), P = V(), D = V(), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
let K = 1; const poe = (b, f, e, y) => { const r = b.root.position; return A.set(r.x + F.x * f + L.x * e, r.y + y * K, r.z + F.z * f + L.z * e); };

// dur: quanto dura, em segundos; f(b, w, t, S): w é o peso (0 a 1), t o tempo desde o começo
const MEXE = {
  bolsos: { dur: () => 9 + random() * 9, peso: 3, f(b, w, t, S) { const um = S.s < 0.35; D.copy(BAIXO).addScaledVector(F, 0.3); mao(b, 'E', poe(b, 0.04, 0.142, 0.825), w, P.copy(L).negate().addScaledVector(F, -0.5), D, 0.28); if (!um) mao(b, 'D', poe(b, 0.04, -0.142, 0.825), w, P.copy(L).addScaledVector(F, -0.5), D, 0.28); b.bones[2].rotation.x += 0.015 * w; } },
  cintura: { dur: () => 6 + random() * 6, peso: 1.4, f(b, w, t, S) { noCorpo(b, POSE.bolsos, w, S.g.time, S.s); } },
  cruza: { dur: () => 7 + random() * 7, peso: 2, f(b, w, t) { const r = 0.006 * sin(t * 1.7), h = b.md.mulher ? 0 : 0.045; mao(b, 'E', poe(b, 0.135 + h, -0.145, 1.13 + r), w, P.copy(F).negate(), D.copy(L).negate().addScaledVector(CIMA, 0.1).addScaledVector(F, -0.35), 0.3); mao(b, 'D', poe(b, 0.165 + h, 0.165, 1.2 + r), w, P.copy(F).negate(), D.copy(L).addScaledVector(CIMA, 0.22).addScaledVector(F, -0.3), 0.3); b.bones[2].rotation.x -= 0.03 * w; } },
  relogio: { dur: () => 2.7, peso: 2, f(b, w, t) { mao(b, 'E', poe(b, 0.29, 0.03, 1.19), w, BAIXO, D.copy(L).negate().addScaledVector(F, 0.15), 0.3); b.bones[4].rotation.x += 0.36 * w; b.bones[4].rotation.y += 0.1 * w; } },
  nuca: { dur: () => 3, peso: 1.4, f(b, w, t) { const q = smooth(0.5, 0.8, t); mao(b, 'D', poe(b, -0.015 + 0.01 * cos(t * 10) * q, -0.095, 1.63 + 0.016 * sin(t * 10) * q), w, P.copy(L), D.copy(CIMA).addScaledVector(F, -0.25).addScaledVector(L, 0.3), 1.9); b.bones[4].rotation.x += 0.12 * w; b.bones[4].rotation.z += 0.12 * w; } },
  estica: { dur: () => 3.3, peso: 1, f(b, w, t) { const q = sin(Math.min(t / 3.3, 1) * PI); mao(b, 'D', poe(b, 0.03, -0.1, 1.84 + 0.12 * q), w, CIMA, D.copy(L), 0.25); mao(b, 'E', poe(b, 0.045, 0.1, 1.85 + 0.12 * q), w, CIMA, D.copy(L).negate(), 0.25); b.bones[1].rotation.x -= 0.05 * w * q; b.bones[2].rotation.x -= 0.11 * w * q; b.bones[4].rotation.x -= 0.14 * w * q; } },
  pescoco: { dur: () => 2.8, peso: 1.2, f(b, w, t) { const a = t / 2.8 * PI * 2; b.bones[4].rotation.z += 0.27 * sin(a) * w; b.bones[3].rotation.z += 0.09 * sin(a) * w; b.bones[4].rotation.x += 0.12 * (1 - cos(a)) * 0.5 * w; b.bones[2].rotation.y += 0.05 * sin(a) * w; } },
  compasso: { dur: () => 10 + random() * 8, peso: 0, f(b, w, t, S) { const q = S.g.n.m.musica?.batida?.(b.root.position.x, b.root.position.z); if (!q) return; const u = q.fase * 2 * PI, c = 0.5 + 0.5 * cos(u), l = (q.passo >> 2 & 1) * 2 - 1, k = S.k = damp(S.k || 0, q.forca > 0.12 ? 1 : 0, 4, S.dt) * w; S.l = damp(S.l || 0, l, 7, S.dt); const o = b.bones; o[4].rotation.x += (0.15 * c - 0.03) * k; o[4].rotation.z += 0.05 * S.l * k; o[2].rotation.z += 0.045 * S.l * k; o[2].rotation.x += 0.02 * c * k; o[1].rotation.y += 0.05 * S.l * k; o[5].rotation.x -= (0.1 + 0.05 * c) * k; o[8].rotation.x -= (0.1 + 0.05 * c) * k; o[6].rotation.x -= (0.5 + 0.1 * c) * k; o[9].rotation.x -= (0.5 + 0.1 * c) * k; o[16].rotation.x -= 0.24 * (1 - c) * k; } },
};
const NOMES = Object.keys(MEXE);

export class Vivo {
  constructor(J) { this.J = J; this.g = J.game; this.o = V(); this.a = 0; this.y = 0; this.t = 0; this.fora = false; this.par = 0; this.q = null; this.S = { g: J.game, s: 0 }; this.alvo = null; this.ate = 0; }
  // Quem chama a atenção: quem fala ali ao pé e, à falta dele, um carro que vem depressa para este lado
  repara() {
    const g = this.g, J = this.J, p = J.pos; let b = null, m = 7; for (const q of g.vida?.fala?.e || []) { const e = q.alvo, c = q.t > 0 && e && e !== J && !e.gone && e.pos; if (!c) continue; const d = hypot(c.x - p.x, c.z - p.z); if (d < m && d > 0.4 && abs(c.y - p.y) < 2.5) { m = d; b = e; } } if (b) return b;
    m = 15; for (const v of g.vehicles) { if (!v.wheels || v.speed < 8 || v === J.car) continue; const x = p.x - v.pos.x, z = p.z - v.pos.z, d = hypot(x, z); if (d < m && x * v.vel.x + z * v.vel.z > d * v.speed * 0.55) { m = d; b = v; } } return b;
  }
  // Ponto do mundo para onde a cabeça vai, ou null
  olha(dt) {
    const J = this.J, g = this.g, C = J.cam, b = J.b; if (C.mode === 2 || J.swim || J.danca || b.rag || J.arma || J.rolaT > 0 || g.cut) { this.a = damp(this.a, 0, 6, dt); this.q0 = false; return null; }
    if ((this.t -= dt) < 0) { this.t = 0.22; const e = this.repara(); if (e) { this.alvo = e; this.ate = g.time + 0.9; } else if (g.time > this.ate) this.alvo = null; }
    const v = J.speed, lim = v < 0.3 ? 1.15 : v < 4.4 ? 0.85 : 0.45; let r = wrapAngle(C.yaw - J.yaw), y = -(C.pitch - 0.16) * 0.7; if (this.fora ? abs(r) > 1.75 : abs(r) > 2.15) { this.fora = true; r = 0; y = 0; } else this.fora = false; r *= 0.82;
    const e = this.alvo, c = e?.pos; if (c) { const a = wrapAngle(atan2(c.x - J.pos.x, c.z - J.pos.z) - J.yaw); if (abs(a) < 1.9) { r = a; const d = hypot(c.x - J.pos.x, c.z - J.pos.z); y = atan2(c.y + (e.wheels ? 0.7 : 1.58) - J.pos.y - 1.6, Math.max(d, 0.6)); } }
    this.a = damp(this.a, clamp(r, -lim, lim), 5.5, dt); this.y = damp(this.y, clamp(y, -0.5, 0.45), 5, dt); const h = J.yaw + this.a; return this.o.set(J.pos.x + sin(h) * 4, J.pos.y + b.hy * b.root.scale.x * 1.7 + tan(this.y) * 4, J.pos.z + cos(h) * 4);
  }
  // Parado: escolhe o que fazer com o corpo. ok: ninguém mais manda nele
  depois(b, dt, ok) {
    const S = this.S, g = this.g; if (!ok || b.rag) { this.par = 0; if (this.q) { this.q.sai = true; if (ok === null) { this.larga(b); return; } } } else this.par += dt; const q = this.q;
    if (!q) { if (this.par > (this.esp ??= 6 + random() * 4)) this.comeca(); return; }
    q.t += dt; S.dt = dt; if (q.t > q.dur - 0.45) q.sai = true; q.w = damp(q.w, q.sai ? 0 : 1, q.sai ? (ok ? 7 : 13) : 5, dt); if (q.sai && q.w < 0.02) { this.larga(b); return; }
    const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); K = b.hy * b.root.scale.x / 0.93; q.m.f(b, q.w * q.w * (3 - 2 * q.w), q.t, S);
  }
  comeca(nome) {
    const p = this.J.pos, s = this.g.n?.m.musica?.batida?.(p.x, p.z); let id = nome; if (!id && s?.forca > 0.22 && random() < 0.7) id = 'compasso'; if (!id) { const X = NOMES.filter(k => MEXE[k].peso && k !== this.ult); let t = random() * X.reduce((a, k) => a + MEXE[k].peso, 0); id = X.find(k => (t -= MEXE[k].peso) < 0) || X[0]; }
    const m = MEXE[id]; if (!m) return; this.ult = id; this.S.s = random(); this.S.k = this.S.l = 0; this.q = { id, m, t: 0, w: 0, dur: m.dur(), sai: false };
  }
  larga(b) { this.q = null; this.par = 0; this.esp = 3 + random() * 5; maoLivre(b, 'E'); maoLivre(b, 'D'); }
}
