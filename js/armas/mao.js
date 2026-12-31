// A arma na mão de uma pessoa. Serve a quem joga, aos agentes, aos adversários e aos amigos em rede.
// antes(b, dt, s) decide onde fica a arma (a apontar, em baixo, a correr, a recarregar) e diz às mãos onde se agarrar;
// depois(b, dt) roda os pulsos e acerta a arma, para o cano apontar mesmo para onde se quer.
// Contas no espaço da raiz do corpo, sem escala: +X esquerda, +Y cima, +Z frente.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from '../util.js';
import { comX } from './lista.js';
import { monta } from './modelos.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), EX = V(1, 0, 0), EY = V(0, 1, 0), EZ = V(0, 0, 1), IDENT = Q();
// Centro do punho fechado no osso da mão, e os ossos por onde se passa para lá chegar
const PUNHO_D = V(0.025, -0.085, 0.01), PUNHO_V = V(0.009, -0.082, 0.012), /* na primeira pessoa vê-se por trás: o punho entra na palma */ PUNHO_E = V(-0.025, -0.085, 0.01), OMBRO = [0, 1, 2, 8], CAD_D = [0, 1, 2, 8, 9], CAD_E = [0, 1, 2, 5, 6], CINTO = V(0.17, 0.95, 0.12), QV = Q();
// Primeira pessoa, a contar dos olhos (+X esquerda, +Y cima, +Z frente): [à anca, a correr, a recarregar], para curtas e compridas; olho: a altura da linha de mira de cada arma
const ANCA = [[-0.1, -0.165, 0.37], [-0.118, -0.188, 0.235]], CORRE = [[-0.13, -0.235, 0.32], [-0.08, -0.25, 0.26]], CARREGA = [[-0.05, -0.17, 0.35], [-0.09, -0.19, 0.25]], OLHO = { bengo: 0.0855, cunene: 0.1035, marimbondo: 0.1125, pacaca: 0.0995, quissama: 0.135, namibe: 0.158, keve: 0.0925, lucala: 0.0945, catumbela: 0.1105, cuando: 0.1235, cubango: 0.1245, moxico: 0.16 };
// Movimentos em que as mãos têm mais que fazer do que segurar na arma
const LARGA = /^(ergue|rola|transpoe|trepa|puxado|projecta|solta|agarra|empurrao|lanca|aterra)/;
const p0 = V(), p1 = V(), p2 = V(), p3 = V(), p4 = V(), q0 = Q(), q1 = Q(), q2 = Q(), q3 = Q(), qi = Q();
const eixo = (o, ax, ay, az) => { o.setFromAxisAngle(EY, ay); if (ax) o.multiply(q3.setFromAxisAngle(EX, ax)); if (az) o.multiply(q3.setFromAxisAngle(EZ, az)); return o; };
// Posição e rotação no fim de uma cadeia de ossos, no espaço da raiz
const cadeia = (b, ids, P, R) => { P.set(0, 0, 0); R.identity(); for (const i of ids) { const o = b.bones[i]; P.add(p4.copy(o.position).applyQuaternion(R)); R.multiply(o.quaternion); } };
// Limita uma rotação a um ângulo: os pulsos não dobram mais do que podem
const limita = (q, max) => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const a = 2 * Math.acos(Math.min(1, q.w)); if (a > max) q.slerp(IDENT, 1 - max / a); return q; };

export class NaMao {
  constructor(g) {
    this.g = g; this.id = null; this.a = this.I = this.m = this.b = null; this.mira = false; this.oculta = false; this.alvo = V(); this.temAlvo = false; this.k = this.kR = this.kr = this.kv = 0; this.pv = null; this.om = V(); this.omOk = false; this.on = this.duas = false;
    // P, QL: sítio e rotação da arma na raiz; molas do recuo: para trás (z), para cima (u) e para o lado (l)
    this.P = V(); this.QL = Q(); this.z = this.vz = this.u = this.vu = this.l = this.vl = 0; this.sl = 0; this.bo = -1; this.R = null; this.vD = V(); this.vE = V(); this.wE = 1; this.volta = this.vaiV = 0; this.solta = 0;
  }
  poe(id, x = 0) {
    if (id === this.id && x === this.x) return; const b = this.b; this.tira(); this.id = id; this.x = x; const a = comX(id, x); if (!a || a.tipo === 'mao') return; this.a = a; this.m = monta(this.g, id, x); if (!this.m) { this.a = null; return; } this.I = this.m.info;
    // Rotação da arma dentro da mão: o cano segue os dedos, o topo segue o polegar, e o punho da arma enche a palma
    this.qMao = Q().setFromAxisAngle(EX, this.I.deP ? Math.PI / 2 + 0.25 : Math.PI / 2 - (this.I.ang || 0)); this.qMaoI = this.qMao.clone().invert(); this.k = this.kR = 0; this.R = null; this.bo = -1; this.sl = 0; this.z = this.vz = this.u = this.vu = this.l = this.vl = 0; this.volta = this.vaiV = 0; if (b) this.prende(b);
  }
  tira() { this.larga(true); this.m?.removeFromParent(); this.m = this.a = this.I = null; this.id = null; this.x = 0; this.R = null; }
  prende(b) { this.larga(true); this.b = b; this.omOk = false; b.bones[10].add(this.m); this.m.position.copy(PUNHO_D); this.m.quaternion.copy(this.qMao); }
  // Mãos livres outra vez; de repente, quando o corpo muda ou a arma vai embora
  larga(ja) { const b = this.b; if (!b) return; if (this.on) { this.on = false; b.segura('E', null); b.segura('D', null); } if (ja) { b.bones[7].quaternion.identity(); b.bones[10].quaternion.identity(); } }
  descai() { this.larga(); if (this.m) { this.m.position.copy(PUNHO_D); this.m.quaternion.copy(this.qMao); } } // corpo solto no chão: a arma fica só presa à mão

  // Um tiro: coice, culatra ou bomba, e o tambor que roda
  dispara() {
    const a = this.a; if (!a) return; const f = a.forca || 1, l = a.longa ? 0.62 : 1; this.vz += (a.auto ? 0.75 : 1.5) * f * l; this.vu += (a.auto ? 1.5 : 4.6) * f * l; this.vl += (Math.random() - 0.5) * 2.4 * f * l; this.sl = 1; if (a.bomba) this.bo = 0; if (this.I.roda) this.vaiV += Math.PI / 3;
  }
  // Movimento de recarregar. modo: 'pente', 'cartucho' (um de cada vez), 'tambor'
  recarrega(seg, modo) { this.R = { t: 0, d: seg, modo: modo || (this.I?.roda ? 'tambor' : this.a?.umAUm ? 'cartucho' : 'pente') }; }
  para() { this.R = null; if (this.m?.pente) { this.m.pente.visible = true; this.m.pente.position.set(0, 0, 0); } }

  mexe(dt) {
    const a = this.a, I = this.I, m = this.m; for (let r = dt; r > 0; r -= 0.012) { const h = Math.min(r, 0.012); this.vz += (-420 * this.z - 27 * this.vz) * h; this.z += this.vz * h; this.vu += (-260 * this.u - 21 * this.vu) * h; this.u += this.vu * h; this.vl += (-260 * this.l - 21 * this.vl) * h; this.l += this.vl * h; } this.z = clamp(this.z, -0.02, 0.09);
    let c = 0; if (I.recua) { this.sl = Math.max(0, this.sl - dt * 14); c = I.recua * Math.sin(Math.min(1, this.sl) * Math.PI * 0.5); } if (this.bo >= 0) { this.bo += dt; const u = (this.bo - 0.2) / Math.min(0.55, a.cad * 0.55); if (u > 1) this.bo = -1; else if (u > 0) c = I.bomba * Math.sin(u * Math.PI); }
    this.vai = c; const R = this.R; if (R) { R.t += dt; if (R.t >= R.d) this.para(); } if (this.volta < this.vaiV) this.volta = Math.min(this.vaiV, this.volta + dt * 14); const u = R ? R.t / R.d : 0;
    if (R && R.modo === 'pente' && u > 0.76 && u < 0.9) c = Math.max(c, (I.recua || 0.05) * Math.sin((u - 0.76) / 0.14 * Math.PI));
    if (m.corre) { if (I.quebra) { /* os canos descaem para se meterem os cartuchos */ m.corre.rotation.x = R ? 0.64 * smooth(0.05, 0.18, u) * (1 - smooth(0.8, 0.9, u)) : 0; } else if (I.roda) { const ab = R?.modo === 'tambor' ? smooth(0.06, 0.16, u) * (1 - smooth(0.86, 0.95, u)) : 0; m.corre.position.set(I.roda[0] + ab * 0.036, I.roda[1] - ab * 0.012, I.roda[2]); m.corre.rotation.z = this.volta; } else { m.corre.position.z = -c; if (I.ferrolho) m.corre.rotation.z = c > 0.001 ? 0.5 * smooth(0, 0.02, c) : 0; } }
    if (m.pente && R?.modo === 'pente') { const an = a.longa ? 0.1 : I.ang, sai = smooth(0.12, 0.24, u), entra = smooth(0.5, 0.66, u), f = u < 0.38 ? sai : 1 - entra; m.pente.visible = u < 0.25 || u > 0.47; m.pente.position.set(0, -Math.cos(an) * 0.15 * f, -Math.sin(an) * 0.15 * f); }
  }
  // Onde está a mão esquerda enquanto se recarrega: pontos na arma ('a') ou no corpo ('c')
  caminho(u, out) {
    const I = this.I, T = I.tira, m = this.R.modo, K = m === 'pente' ? [[0, 'a', I.apoio], [0.12, 'a', T], [0.24, 'a', [T[0], T[1] - 0.14, T[2] - 0.03]], [0.4, 'c'], [0.48, 'c'], [0.6, 'a', [T[0], T[1] - 0.1, T[2] - 0.02]], [0.67, 'a', T], [0.76, 'a', I.janela], [0.83, 'a', [I.janela[0], I.janela[1], I.janela[2] - 0.05]], [0.9, 'a', I.janela], [1, 'a', I.apoio]] : m === 'cartucho' ? [[0, 'a', T], [0.34, 'c'], [0.44, 'c'], [0.76, 'a', [T[0], T[1] - 0.03, T[2] - 0.05]], [0.92, 'a', [T[0], T[1], T[2] + 0.02]], [1, 'a', T]] : [[0, 'a', I.apoio], [0.12, 'a', [0.05, 0.05, 0.03]], [0.3, 'a', [0.05, 0.02, -0.04]], [0.46, 'c'], [0.54, 'c'], [0.7, 'a', [0.03, 0.05, -0.05]], [0.84, 'a', [0.04, 0.05, 0.0]], [0.93, 'a', [0.04, 0.05, 0.03]], [1, 'a', I.apoio]];
    let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const e = smooth(0, 1, (u - K[i][0]) / (K[i + 1][0] - K[i][0])), P = (k, o) => k[1] === 'c' ? o.copy(CINTO) : o.set(...k[2]).applyQuaternion(this.QL).add(this.P); P(K[i], out); return out.lerp(P(K[i + 1], p3), e);
  }

  antes(b, dt, s) {
    const a = this.a; if (!a) return; if (this.b !== b || this.m.parent !== b.bones[10]) this.prende(b); const nome = b.acao?.nome, some = this.oculta || !!s.swim, so = some || b.aErguer || (nome && LARGA.test(nome)); this.m.visible = !some && !this.vazia; this.mexe(dt); if (some) { this.larga(); this.k = this.kR = 0; return; } if (!this.vazia) s.fecha = (s.fecha | 0) | 2; const pv = this.pv; if (!a.mun) { /* faca, pau ou garrafa: na primeira pessoa a mão vem para dentro da vista */ if (pv && !so && !b.acao && !this.vazia) { QV.setFromAxisAngle(EX, -pv.pit); const an = b.a.amp; p2.set(-0.2 + Math.sin(b.ph) * 0.014 * an, -0.27 + Math.cos(b.ph * 2) * 0.01 * an, 0.4).applyQuaternion(QV).add(pv.o); b.segura('D', p2.multiplyScalar(b.root.scale.x).applyQuaternion(b.root.quaternion).add(b.root.position), 0); this.on = true; } else if (this.on) this.larga(); return; }
    const I = this.I, L = !!a.longa, R = this.R, mira = this.mira && !so ? 1 : 0; this.k = damp(this.k, mira, 14, dt); this.kR = damp(this.kR, R && !so ? 1 : 0, 11, dt); if (this.k < 0.004) this.k = 0; if (this.kR < 0.004) this.kR = 0; const sp = s.speed || 0; this.kr = damp(this.kr, sp > 4.4 ? 1 : 0, 6, dt);
    if (so || !(L || mira || R || pv)) { this.larga(); this.kv = 0; return; }
    const r = b.root, sc = r.scale.x, k = smooth(0, 1, this.k), kR = smooth(0, 1, this.kR), P = this.P; qi.copy(r.quaternion).invert(); cadeia(b, OMBRO, p0, q0); if (this.omOk) this.om.lerp(p0, 1 - Math.exp(-18 * dt)); else { this.om.copy(p0); this.omOk = true; } const O = this.om;
    // Para onde aponta, a partir do ombro (coronha) ou da linha dos olhos (pistola)
    const B = L ? p1.set(O.x + 0.035, O.y + 0.005, O.z + 0.085) : p1.set(-0.015, O.y + 0.135, 0.04); let ya = 0, pa = 0; if (this.temAlvo) { p2.copy(this.alvo).sub(r.position).applyQuaternion(qi).divideScalar(sc).sub(B); const h = Math.hypot(p2.x, p2.z); if (h > 0.05) { ya = clamp(Math.atan2(p2.x, p2.z), -1.15, 1.25); pa = clamp(Math.atan2(p2.y, h), -1.1, 1.15); } }
    let co = 0; const an = b.a.amp * (1 - b.a.air), bal = Math.sin(b.ph * 2) * 0.012 * an, lado = Math.sin(b.ph) * 0.016 * an, resp = Math.sin((b.fol || 0)) * (0.004 + (b.can || 0) * 0.012); let yaw, pit, rol;
    if (pv) {
      // Na primeira pessoa a arma mede-se a partir dos olhos: à anca do lado direito, atravessada a correr, e com a mira mesmo à frente do olho a apontar
      const l = L ? 1 : 0, e = smooth(0, 1, this.kv = damp(this.kv, pv.mira && !R ? 1 : 0, L ? 11 : 14, dt)), A = ANCA[l], c = CORRE[l], f = 1 - e * 0.85; co = smooth(0, 1, this.kr) * (1 - k) * (1 - e); QV.setFromAxisAngle(EX, -pv.pit); yaw = lerp(0.045, L ? 0.85 : 0.35, co) * (1 - e) - pv.sy * 0.016 * f; pit = lerp(0, L ? 0.3 : 0.55, co) + pv.sx * 0.014 * f; rol = lerp(-0.05, L ? -0.35 : 0.1, co) * (1 - e); eixo(q1, -pit - this.u * (1 - e * 0.45), yaw + this.l * (1 - e * 0.6), rol); this.QL.copy(QV).multiply(q1);
      p0.set(lerp(A[0], c[0], co) * (1 - e) + Math.sin(b.ph) * lerp(0.009, 0.02, co) * an * f, lerp(lerp(A[1], c[1], co), -(a.ponto && I.trilho ? I.trilho[0] + 0.0225 : OLHO[a.id] ?? I.cano[1] + 0.03), e) - Math.cos(b.ph * 2) * lerp(0.006, 0.014, co) * an * f + Math.sin(b.fol || 0) * 0.0022 * f, lerp(lerp(A[2], c[2], co), L ? 0.3 : 0.41, e)); P.copy(p0).applyQuaternion(QV).add(pv.o);
    } else if (L) {
      // Em baixo e atravessada; a correr, erguida ao peito
      const kr = this.kr; yaw = lerp(lerp(0.8, 1.0, kr), ya, k); pit = lerp(lerp(-0.52, 0.5, kr), pa, k); rol = lerp(lerp(-0.12, -0.3, kr), 0, k); eixo(this.QL, -pit - this.u, yaw + this.l * 0.6, rol); q1.copy(this.QL); p2.set(...I.coronha).applyQuaternion(q1); p2.multiplyScalar(-1).add(B); /* coronha no ombro */ p0.set(lerp(-0.17, -0.14, kr) + lado, O.y - lerp(0.37, 0.31, kr) + bal, O.z + lerp(0.16, 0.22, kr)); P.lerpVectors(p0, p2, k);
    } else { yaw = ya; pit = pa; rol = 0; eixo(this.QL, -pit - this.u, yaw + this.l, rol); p2.set(0, 0, 1).applyQuaternion(eixo(q1, -pit, yaw, 0)); P.copy(B).addScaledVector(p2, 0.44 * b.md.esc); }
    if (kR > 0 && pv) { const c = CARREGA[L ? 1 : 0]; eixo(q1, -(L ? 0.28 : 0.4) - this.u, L ? 0.3 : 0.4, L ? -0.35 : -0.45); this.QL.slerp(q1.premultiply(QV), kR); P.lerp(p0.set(c[0], c[1], c[2]).applyQuaternion(QV).add(pv.o), kR); } else if (kR > 0) { const y = L ? lerp(yaw, 0.35, 0.8) : 0.42, x = L ? 0.3 : 0.45, z = L ? -0.32 : -0.42; eixo(q1, -x - this.u, y, z); this.QL.slerp(q1, kR); p0.set(L ? -0.12 : -0.05, O.y - (L ? 0.2 : 0.1), O.z * 0.5 + (L ? 0.24 : 0.34)); P.lerp(p0, kR); }
    p2.set(0, 0, 1).applyQuaternion(this.QL); P.addScaledVector(p2, -this.z); if (!pv) { P.y += resp + bal * k * 0.5; P.x += lado * k * 0.35; }
    // Mão direita no punho (ou no ferrolho, enquanto a arma fica no ombro)
    const mundo = (l, o) => o.copy(l).multiplyScalar(sc).applyQuaternion(r.quaternion).add(r.position); q1.copy(this.QL).multiply(this.qMaoI); const PD = pv ? PUNHO_V : PUNHO_D; p2.copy(PD).applyQuaternion(q1).multiplyScalar(-1).add(P); this.solta = 0;
    if (I.ferrolho && this.bo >= 0.04) { const u = clamp((this.bo - 0.04) / (0.36 + a.cad * 0.4), 0, 1), w = smooth(0, 0.26, u) * (1 - smooth(0.76, 1, u)); this.solta = w; p0.set(-0.075, 0.03, -this.vai - 0.01).applyQuaternion(this.QL).add(P); p0.addScaledVector(p3.copy(PD).applyQuaternion(q1), -1); p2.lerp(p0, w); } mundo(p2, this.vD); b.segura('D', this.vD, 0);
    // Mão esquerda: apoio, bomba, ou o caminho do carregador
    const duas = this.duas = L || (pv ? co < 0.45 : k > 0.25) || kR > 0.1; this.wE = 1; if (duas) { if (R) { const u = clamp(R.t / R.d, 0, 1); this.caminho(u, p2); this.wE = R.modo === 'cartucho' ? 0.35 : 1 - smooth(0.02, 0.1, u) * (1 - smooth(0.93, 1, u)) * 0.75; } else p2.set(I.apoio[0], I.apoio[1], I.apoio[2] * (L ? lerp(0.85, 1, k) : 1) - (I.bomba && !I.ferrolho ? this.vai : 0)).applyQuaternion(this.QL).add(P); eixo(q2, 0, L ? 0.62 : -0.62, 0); if (L) q2.multiply(q3.setFromAxisAngle(EZ, -Math.PI / 2 + 0.25)); else q2.multiply(q3.setFromAxisAngle(EX, 0.3 - Math.PI / 2)); this.qE ||= Q(); this.qE.copy(this.QL).multiply(q2); p2.sub(p3.copy(PUNHO_E).applyQuaternion(this.qE).multiplyScalar(lerp(0.75, 1, this.wE))); mundo(p2, this.vE); b.segura('E', this.vE, 0); s.fecha |= 1; } else b.segura('E', null);
    this.on = true; if (L) { s.fuzil = pv ? 1 : Math.max(k, kR * 0.6); s.porta = 1 - s.fuzil; } else s.pistola = pv ? 1 : Math.max(mira ? 1 : k, kR * 0.7); if (this.temAlvo && k > 0.2 && !s.olha && !pv) s.olha = this.alvo;
  }

  // Depois da pose: pulsos e arma no sítio exacto
  depois(b, dt) {
    const a = this.a; if (!a || this.b !== b) return; const D = b.bones[10], E = b.bones[7], m = this.m; if (!a.mun) { if (a.tipo === 'atira') D.quaternion.identity(); return; } const wD = this.on ? b.maos[1].w : 0; this.wD = wD;
    if (wD < 0.02) { if (this.eraD) { D.quaternion.identity(); m.position.copy(PUNHO_D); m.quaternion.copy(this.qMao); this.eraD = false; } } else {
      this.eraD = true; cadeia(b, CAD_D, p0, q0); p0.add(p1.copy(D.position).applyQuaternion(q0)); qi.copy(q0).invert(); q1.copy(this.QL).multiply(this.qMaoI); q2.copy(qi).multiply(q1); limita(q2, 1.05); if (q2.w < 0) q2.set(-q2.x, -q2.y, -q2.z, -q2.w); D.quaternion.copy(IDENT).slerp(q2, wD);
      // A arma: presa ao punho, mas com o cano exactamente na linha
      q1.copy(q0).multiply(D.quaternion).invert(); q2.copy(q1).multiply(this.QL); m.quaternion.copy(this.qMao).slerp(q2, wD); m.position.copy(this.pv ? PUNHO_V : PUNHO_D); if (this.solta > 0.01) { p1.copy(this.P).sub(p0).applyQuaternion(q1); m.position.lerp(p1, clamp(this.solta * 3, 0, 1)); }
    }
    const wE = this.on && this.duas ? b.maos[0].w * this.wE : 0; if (wE < 0.02) { if (this.eraE) { E.quaternion.identity(); this.eraE = false; } } else { this.eraE = true; cadeia(b, CAD_E, p0, q0); q2.copy(q0).invert().multiply(this.qE); limita(q2, 1.2); E.quaternion.copy(IDENT).slerp(q2, wE); }
  }
  // Ponta do cano no mundo, e para onde ele aponta
  ponta(out, dir) {
    const b = this.b, r = b?.root; if (!r || !this.I) return null; const D = b.bones[10]; cadeia(b, CAD_D, p0, q0); p0.add(p1.copy(D.position).applyQuaternion(q0)); q0.multiply(D.quaternion); p0.add(p1.copy(this.m.position).applyQuaternion(q0)); q0.multiply(this.m.quaternion); out.set(...this.I.cano).applyQuaternion(q0).add(p0).multiplyScalar(r.scale.x).applyQuaternion(r.quaternion).add(r.position); dir?.set(0, 0, 1).applyQuaternion(q0).applyQuaternion(r.quaternion); return out;
  }
}
