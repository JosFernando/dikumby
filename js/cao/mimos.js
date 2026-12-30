// Fazer festas a um cão: quem joga põe um joelho no chão ao lado dele, o cão vira o flanco e encosta-se, e as duas mãos
// passam mesmo no pêlo. Quem já é amigo deita-se de barriga para o ar. Andar levanta logo quem está de joelhos.
import * as THREE from 'three';
import { POSE, noCorpo } from '../gente/poses.js';
import { mao, maoLivre } from '../gente/maos.js';
import { clamp, damp, wrapAngle, smooth } from '../util.js';
const V = () => new THREE.Vector3(), { sin, cos, hypot, abs, max, min, PI } = Math;
// Pontos do pêlo: osso e sítio no molde (js/caes.js)
const ALTO = [2, 0, 0.69, 0.385], NUCA = [1, 0, 0.568, 0.293], CERNELHA = [0, 0, 0.535, 0.2], LOMBO = [0, 0, 0.516, 0.02], GARUPA = [0, 0, 0.524, -0.21], PEITO = [0, 0, 0.292, 0.15], BARRIGA = [0, 0, 0.352, -0.05], BOCA = [2, 0, 0.545, 0.56];
const p0 = V(), p1 = V(), p2 = V(), a = V(), b2 = V(), pa = V(), pb = V(), da = V(), db = V();

export class Mimos {
  constructor(K) { this.K = K; this.g = K.game; this.A = null; }
  // o: { seg: tempo de mãos no pêlo, barriga: já tem confiança para se deitar, come: dá-lhe de comer da mão, pata: aperta-lhe a pata, depois: função }
  comeca(d, o = {}) {
    const g = this.g, K = this.K, J = g.player; if (this.A || J.car || J.aposPose || J.preso || J.swim || J.st !== 'foot') return false;
    const x = d.pos.x - J.pos.x, z = d.pos.z - J.pos.z, l = hypot(x, z) || 1, yaw = Math.atan2(x, z), s = wrapAngle(d.yaw - yaw) >= 0 ? 1 : -1, frente = o.come || o.pata, r = frente ? 0.86 : 0.02 + 0.53 * d.esc; J.yaw = yaw; J.preso = true; J.vel.set(0, 0, 0); K.ossos(d);
    d.st = o.come ? 'come' : o.pata ? 'truque' : 'mimo'; d.truque = o.pata ? 'pata' : null; d.t = 60; d.enc = [J.pos.x + x / l * r, J.pos.z + z / l * r]; d.vira = frente ? yaw + PI : yaw + s * PI / 2; d.rosto = J.pos; d.ladoP = s; d.barriga = 0; d.vai = null; d.guia = null; d.dentro = null;
    this.A = { d, o, s, yaw, t0: g.time, seg: o.seg ?? (o.barriga ? 5.4 : 3.2), w: 0, m: 0, inc: 0, falta: 0, toque: 0 }; J.aposPose = (b, dt) => this.corpo(b, dt);
    // A câmara vai para o lado da cabeça dele
    const D = 2.35, q = yaw + s * 1.25; if (g.n && !g.n.vista) g.n.m.gente?.olho?.usa((P, A) => { P.set(J.pos.x + sin(q) * D, J.pos.y + 1.25, J.pos.z + cos(q) * D); A.set(J.pos.x + sin(yaw) * 0.42, J.pos.y + 0.52, J.pos.z + cos(yaw) * 0.42); return 46; }, this, 0.8); return true;
  }
  update(dt) {
    const A = this.A; if (!A) return; const g = this.g, J = g.player, d = A.d, t = g.time - A.t0, I = g.input; if (!this.K.list.includes(d) || J.car || J.st !== 'foot' || J.aposPose === null || g.dying || g.cut || !d.enc || d.st === 'foge') { this.acaba(true); return; } /* assustou-se e fugiu: as mãos largam-no */
    A.perto = hypot(d.enc[0] - d.pos.x, d.enc[1] - d.pos.z) < 0.17 && (d.vira === undefined || abs(wrapAngle(d.yaw - d.vira)) < 0.4) && d.st !== 'foge'; if (A.perto && !A.tp) A.tp = g.time; const c = A.tp ? g.time - A.tp : 0;
    if (A.o.barriga && !A.fim && c > 1.9 && c < A.seg - 0.55) { if (!d.barriga) { d.barriga = 1; d.lado = A.s; g.audio.burst(0.12, 260, 120, 0.1); } } else d.barriga = 0;
    if (!A.fim && (hypot(I.moveX, I.moveY) > 0.4 && t > 0.7 || c > A.seg || !A.tp && t > 3.4)) { A.fim = g.time; g.n?.m.gente?.olho?.solta(this); } if (A.fim) d.barriga = 0;
    A.w = clamp(A.w + dt / (A.fim ? -0.42 : 0.45), 0, 1); if (A.fim && A.w <= 0) this.acaba();
  }
  acaba(corta) {
    const A = this.A, J = this.g.player, d = A.d; this.A = null; J.aposPose = null; J.preso = false; maoLivre(J.b, 'E'); maoLivre(J.b, 'D'); this.g.n?.m.gente?.olho?.solta(this); d.enc = null; d.vira = undefined; d.ladoP = 0; d.barriga = 0; d.truque = null; if (d.st === 'mimo' || d.st === 'come' || d.st === 'truque') { d.st = 'senta'; d.t = 2.5; } d.afasta = 0.9; /* ao voltar-se para nós, recua um passo: senão o focinho entrava pela perna */ if (corta) return; d.festa = 1.6; if (A.o.barriga) d.sacode = 0.75; this.K.latir(d, 0.7); A.o.depois?.(d);
  }
  // Depois da pose do corpo: ajoelha, inclina o que for preciso e leva as mãos ao pêlo
  corpo(b, dt) {
    const A = this.A; if (!A) return; const g = this.g, K = this.K, d = A.d, s = A.s, w = A.w * A.w * (3 - 2 * A.w), fx = sin(A.yaw), fz = cos(A.yaw), dx = sin(d.yaw), dz = cos(d.yaw), B = b.bones; noCorpo(b, POSE.festas, w, g.time, 0.3); if (b.rag || !d.vis || !d.osso) return;
    A.m = damp(A.m, A.perto && !A.fim ? 1 : 0, A.fim ? 10 : 6, dt); A.inc = clamp(A.inc + (A.falta > 0.012 && !A.fim ? 1.5 : A.falta < 0.002 || A.fim ? -0.5 : 0) * dt, 0, 1.12); const i = A.inc * w, bar = smooth(0.25, 0.95, d.p.reb * d.p.deita); B[1].rotation.x += i * 0.55; B[2].rotation.x += i * 0.45; B[4].rotation.x -= i * 0.3; B[1].rotation.y += s * 0.12 * w; B[2].rotation.y += s * 0.1 * w; B[4].rotation.y += s * 0.32 * w * (1 - bar * 0.6);
    const m = w * A.m, t = g.time; if (m < 0.01) { A.falta = 0; return; }
    if (A.o.come) { // a palma para cima com o peixe, a outra na cabeça
      K.ponto(d, ...BOCA, a); a.x -= fx * 0.03; a.z -= fz * 0.03; a.y -= 0.012 + sin(t * 9) * 0.006; pa.set(0, 1, 0); da.set(fx, -0.1, fz); K.ponto(d, ...ALTO, p0); K.ponto(d, ...NUCA, p1); b2.lerpVectors(p0, p1, 0.5 + 0.5 * sin(t * 3)); pb.set(fx * 0.2, -1, fz * 0.2); db.set(fx, 0, fz); A.falta = max(mao(b, 'D', a, m, pa, da), mao(b, 'E', b2, m, pb, db)); return;
    }
    if (A.o.pata) { K.ponto(d, 6, 0.07, 0.03, 0.235, a); a.y -= 0.02; pa.set(-fx * 0.2, 1, -fz * 0.2); da.set(fx, 0.05, fz); A.falta = mao(b, 'D', a, m, pa, da); return; }
    // Mão do lado da cabeça: coça atrás das orelhas, desce à nuca e à cernelha, e volta pelo ar
    K.ponto(d, ...ALTO, p0); K.ponto(d, ...NUCA, p1); K.ponto(d, ...CERNELHA, p2); const c = (t * 0.6) % 1, volta = c < 0.76 ? 0 : (c - 0.76) / 0.24, u = volta ? 1 - volta : clamp((c - 0.16) / 0.6, 0, 1); if (u < 0.5) a.lerpVectors(p0, p1, u * 2); else a.lerpVectors(p1, p2, u * 2 - 1); a.y += sin(volta * PI) * 0.06; if (c < 0.16) { a.x += dx * sin(t * 26) * 0.008; a.z += dz * sin(t * 26) * 0.008; } pa.set(fx * 0.32, -1, fz * 0.32); da.set(fx * 0.85 + dx * 0.45, -0.12, fz * 0.85 + dz * 0.45);
    // A outra corre o lombo até à garupa
    K.ponto(d, ...LOMBO, p0); K.ponto(d, ...GARUPA, p1); const c2 = (t * 0.47 + 0.4) % 1, v2 = c2 < 0.72 ? 0 : (c2 - 0.72) / 0.28; b2.lerpVectors(p0, p1, v2 ? 1 - v2 : c2 / 0.72); b2.y += sin(v2 * PI) * 0.05; pb.set(fx * 0.3, -1, fz * 0.3); db.set(fx * 0.9 - dx * 0.35, -0.12, fz * 0.9 - dz * 0.35);
    // De barriga para o ar, as duas esfregam em roda
    if (bar > 0.01) { K.ponto(d, ...PEITO, p0); K.ponto(d, ...BARRIGA, p1); const q = t * 13; p0.x += dx * sin(q) * 0.035 + fx * cos(q) * 0.02; p0.z += dz * sin(q) * 0.035 + fz * cos(q) * 0.02; p1.x += dx * cos(q) * 0.04 + fx * sin(q) * 0.02; p1.z += dz * cos(q) * 0.04 + fz * sin(q) * 0.02; a.lerp(p0, bar); b2.lerp(p1, bar); }
    A.f1 = mao(b, s > 0 ? 'E' : 'D', a, m, pa, da); A.f2 = mao(b, s > 0 ? 'D' : 'E', b2, m, pb, db); A.falta = max(A.f1, A.f2); const f = Math.floor(t * 1.2); if (f !== A.toque) { A.toque = f; g.audio.burst(0.13, 1500, 700, 0.016 + bar * 0.012, 'bandpass'); }
  }
}
