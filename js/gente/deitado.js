// O corpo deitado. De sentado no chão (POSE.chao) encosta-se para trás com as mãos atrás das ancas, estica as pernas e pousa a cabeça; a dormir,
// vira-se de lado com os joelhos dobrados e uma mão debaixo da cara. Serve a quem joga (js/mod/sentar.js), aos amigos da rede (js/rede.js) e à família.
// Conta-se tudo no «colchão»: origem no chão debaixo da anca, +X à esquerda, +Y para cima, +Z para os pés (a cabeça fica do lado de −Z).
import * as THREE from 'three';
import { membro } from '../corpo.js';
import { clamp, lerp, smooth } from '../util.js';
const { sin, cos, asin, hypot, abs, max, min, PI } = Math, PI2 = PI / 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), eu = new THREE.Euler(), mm = new THREE.Matrix4(), EX = V(1, 0, 0), EY = V(0, 1, 0), IDENT = Q();

// ---------- Quanto cada figura tem para trás e para os lados dos ossos ----------
// Mede-se uma vez, na malha de perto: nádegas, costas, nuca, cimo da cabeça, meia cara, meia anca, ombro, barriga e calcanhar. A roupa e o cabelo cedem um pouco
const MED = new WeakMap();
function costas(b) {
  const J = b.J; let m = MED.get(J); if (m) return m; const A = (b.geo || b.meshes[0].geometry).attributes, P = A.position.array, I = A.skinIndex.array, W = A.skinWeight.array, hy = J[0][1], q = { bum: 0, dor: 0, nuca: 0, topo: 0, cara: 0, anca: 0, ombro: 0, ventre: 0, calc: 0 }, mais = (k, v) => { if (v > q[k]) q[k] = v; };
  for (let i = 0, n = P.length / 3; i < n; i++) {
    let w = 0, o = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (W[k] > w) { w = W[k]; o = I[k]; } const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    if ((o === 0 || o === 11 || o === 14) && y > hy - 0.16 && y < hy + 0.1) { mais('bum', J[0][2] - z); mais('anca', abs(x)); mais('ventre', z - J[0][2]); } else if (o === 2 && abs(x) < 0.16) mais('dor', J[2][2] - z); else if (o === 4) { mais('nuca', J[4][2] - z); mais('cara', abs(x)); mais('topo', y - J[4][1]); } else if (o === 5) mais('ombro', x); else if (o === 13) mais('calc', J[13][2] - z);
  }
  m = { rb: clamp(q.bum - 0.012, 0.1, 0.17), rd: clamp(q.dor, 0.1, 0.15), rn: clamp(q.nuca * 0.94, 0.07, 0.19), cy: max(0.06, q.topo - q.nuca), rc: clamp(q.cara * 0.94, 0.07, 0.17), ra: clamp(q.anca - 0.012, 0.145, 0.2), ro: clamp(q.ombro - 0.035, 0.18, 0.26), rv: clamp(q.ventre, 0.09, 0.17), rp: clamp(q.calc, 0.055, 0.09) }; MED.set(J, m); return m;
}

// ---------- Membros no colchão ----------
const h1 = V(), t1 = V(), t2 = V(), t3 = V(), Hx = V(), qb = Q(), qc = Q(), qd = Q(), Xb = V(), Yb = V(), Zb = V();
// Perna: anca em P com a orientação R, tornozelo em a, joelho virado para k, pé com a orientação F. w: quanto manda sobre a pose que lá está
function perna(b, i, P, R, a, k, F, w) {
  const o = b.bones, j = 11 + i * 3, m = b.md.perna[i]; qc.copy(R).invert(); t1.copy(a).sub(t2.copy(m.o).applyQuaternion(R).add(P)).applyQuaternion(qc); h1.copy(t1).normalize(); Hx.copy(k).applyQuaternion(qc).cross(h1); const e = membro(m, t1, Hx, qb);
  o[j].quaternion.slerp(qb, w); o[j + 1].rotation.x = lerp(o[j + 1].rotation.x, e, w); qd.copy(R).multiply(o[j].quaternion).multiply(qb.setFromAxisAngle(EX, o[j + 1].rotation.x)).invert().multiply(F); o[j + 2].quaternion.slerp(qd, w);
}
// Braço: peito em P com a orientação R, pulso em a, cotovelo virado para k, mão com a orientação F. O cotovelo nunca entra pelo chão
const kk = V(), DOBRA = 1.45, PONTA = V(0, -0.17, 0);
function braco(b, i, P, R, a, k, F, w, de = 0) {
  const o = b.bones, j = 5 + i * 3, m = b.md.braco[i]; qc.copy(R).invert(); t3.copy(m.o).applyQuaternion(R).add(P); t1.copy(a).sub(t3).applyQuaternion(qc); h1.copy(t1).normalize(); kk.copy(k); let e = 0;
  for (let n = 0; n < 4; n++) { t2.copy(kk).applyQuaternion(qc); Hx.crossVectors(h1, t2); e = membro(m, t1, Hx, qb); if (t2.copy(m.u).applyQuaternion(qb).applyQuaternion(R).add(t3).y > 0.045) break; kk.y += 0.55; }
  o[j].quaternion.slerp(qb, w); o[j + 1].rotation.x = lerp(o[j + 1].rotation.x, e, w); qc.copy(R).multiply(o[j].quaternion).multiply(qb.setFromAxisAngle(EX, o[j + 1].rotation.x)); qd.copy(qc).invert().multiply(F); if (qd.w < 0) qd.set(-qd.x, -qd.y, -qd.z, -qd.w); const g = 2 * Math.acos(min(1, qd.w)); if (g > DOBRA) qd.slerp(IDENT, 1 - DOBRA / g); o[j + 2].quaternion.copy(IDENT).slerp(qd, w);
  // O pulso não dobra mais do que um pulso: se os dedos ainda entrarem no chão, sobe a mão
  if (!de && w > 0.5) { const y = a.y + t1.copy(PONTA).applyQuaternion(qc.multiply(o[j + 2].quaternion)).y; if (y < -0.006) { a.y -= y; braco(b, i, P, R, a, k, F, w, 1); } }
}
// Onde fica o pulso (W) e como fica a mão (F) para a palma assentar em a, virada para p, com os dedos para d. e: 1 esquerda, −1 direita
const pousa = (W, F, e, a, p, d) => { Yb.copy(d).addScaledVector(p, -d.dot(p)).normalize(); W.copy(a).addScaledVector(Yb, -0.082).addScaledVector(p, -0.02); Yb.negate(); Xb.copy(p).multiplyScalar(-e); Zb.crossVectors(Xb, Yb); F.setFromRotationMatrix(mm.makeBasis(Xb, Yb, Zb)); };
const curva = (o, a, c, b, k) => { const q = 1 - k; return o.set(q * q * a.x + 2 * q * k * c.x + k * k * b.x, q * q * a.y + 2 * q * k * c.y + k * k * b.y, q * q * a.z + 2 * q * k * c.z + k * k * b.z); };

// ---------- A pose ----------
const T = Q(), Ti = Q(), O = V(), A0 = [V(), V()], N0 = [V(), V()], F0 = [Q(), Q()], P0 = V(), R0 = Q(), P1 = V(), R1 = Q(), P2 = V(), R2 = Q(), P3 = V(), R3 = Q(), P4 = V(), R4 = Q(), CB = V(), qa = Q(), q0 = Q(), a1 = V(), a2 = V(), ka = V(), kb = V(), fa = Q(), fb = Q(), wa = V(), wb = V(), wc = V(), w3 = V(), ha = Q(), hb = Q(), hc = Q(), pa = V(), pd = V(), c1 = V(), c2 = V(), PE = Q().setFromAxisAngle(EX, -PI2);
const peDe = (F, giro, ponta) => F.copy(PE).multiply(qa.setFromAxisAngle(EY, giro)).multiply(qa.setFromAxisAngle(EX, ponta));
// u: de sentado (0) a deitado (1). r: virado de lado (1), para a esquerda (lado 1) ou para a direita (lado −1) de quem está deitado de costas.
// H: altura do colchão por cima da raiz do corpo. pl: [inclinação para a frente, para o lado] do terreno. alm: altura da almofada. s: jeito da pessoa. estreito: banco ou sofá.
// pes: o que há da anca aos tornozelos; onde não se cabe esticado, dobram-se os joelhos
export function deitado(b, { u = 1, r = 0, lado = -1, t = 0, s = 0.3, H = 0, pl = null, alm = 0, estreito = false, pes = 0.87 }) {
  if (u < 0.002 || b.rag) return; const o = b.bones, K = b.md, M = costas(b), sc = b.root.scale.x, curto = clamp((0.8 - pes) / 0.3, 0, 1); o[3].rotation.set(o[3].rotation.x, 0, 0); let ea = smooth(0.08, 0.84, u), h0 = o[0]; alm /= sc; O.set(0, H / sc, 0); if (pl) T.setFromEuler(eu.set(pl[0] * ea, 0, pl[1] * ea)); else T.identity(); Ti.copy(T).invert();
  // De onde se vem: pés e joelhos de quem está sentado
  for (let i = 0; i < 2; i++) { const j = 11 + i * 3, m = K.perna[i]; t1.copy(m.o).applyQuaternion(h0.quaternion).add(h0.position); qb.copy(h0.quaternion).multiply(o[j].quaternion); t2.copy(m.u).applyQuaternion(qb).add(t1); qb.multiply(o[j + 1].quaternion); A0[i].copy(m.f).applyQuaternion(qb).add(t2); F0[i].copy(qb).multiply(o[j + 2].quaternion).premultiply(Ti); N0[i].copy(t2).addScaledVector(t1, -0.5).addScaledVector(A0[i], -0.5); if (N0[i].lengthSq() < 4e-4) N0[i].set(0, 1, 0); N0[i].normalize().applyQuaternion(Ti); A0[i].sub(O).applyQuaternion(Ti); }
  // Tronco: a anca roda para trás, as costas enrolam-se um pouco e desenrolam-se até ao chão; de lado, vira primeiro a anca e o peito vem atrás dela
  const er = smooth(0, 0.82, r), ec = smooth(0.14, 1, r), fi = lado * PI2, fp = fi * er, ft = fi * ec - fp, cc = cos(fp) ** 2, nuca = s < 0.45 && !estreito, solta = s >= 0.45 && s < 0.72 && !estreito, br = sin(t * lerp(1.5, 1.15, r) + s * 9) * 0.013, cu = sin(PI * smooth(0.03, 0.95, u)), dl = (M.rd + 0.018 - M.rb) / 0.37, zt = asin(clamp((M.ro - M.ra) / 0.42, 0, 0.4)) * lado * ec;
  P0.copy(h0.position).sub(O).lerp(t1.set(0, hypot(M.rb * cos(fp), M.ra * sin(fp)), 0), ea); R0.setFromAxisAngle(EX, -PI2 * ea).multiply(qa.setFromAxisAngle(EY, fp)).multiply(q0.copy(h0.quaternion).slerp(IDENT, ea));
  o[1].quaternion.slerp(qa.setFromEuler(eu.set(dl * 0.6 * cc + br * 0.5, ft * 0.5, zt * 0.6)), ea); o[1].rotation.x += cu * 0.2; o[2].quaternion.slerp(qa.setFromEuler(eu.set(dl * 0.4 * cc + br, ft * 0.5, zt * 0.4)), ea); o[2].rotation.x += cu * 0.16;
  P1.copy(o[1].position).applyQuaternion(R0).add(P0); R1.copy(R0).multiply(o[1].quaternion); P2.copy(o[2].position).applyQuaternion(R1).add(P1); R2.copy(R1).multiply(o[2].quaternion); P3.copy(o[3].position).applyQuaternion(R2).add(P2);
  // Cabeça: de costas, a nuca pousa no chão (ou nas mãos); de lado, a cara pousa na mão
  const al = clamp((M.rn + alm + (nuca ? 0.045 : 0) - P3.y - 0.012) / (0.035 + M.cy), -0.12, 0.8), be = asin(clamp((M.rc + alm + 0.034 - P3.y) / (0.07 + M.cy), -0.62, 0.5)), rel = (lado * be - zt) * ec, eh = smooth(0.12, 0.98, u), ergue = 0.3 * sin(PI * smooth(0.06, 1, u)), olha = sin(t * 0.31 + s * 11) * 0.3 * (1 - ec) * smooth(0.8, 1, u);
  o[3].quaternion.slerp(qa.setFromEuler(eu.set(lerp(al * 0.5, 0.1, ec), 0, rel * 0.5)), eh); o[3].rotation.x += ergue; o[4].quaternion.slerp(qa.setFromEuler(eu.set(lerp(al * 0.5, 0.12, ec), olha, rel * 0.5)), eh); o[4].rotation.x += ergue;
  R3.copy(R2).multiply(o[3].quaternion); P4.copy(o[4].position).applyQuaternion(R3).add(P3); R4.copy(R3).multiply(o[4].quaternion); CB.set(0, M.cy, 0).applyQuaternion(R4).add(P4);
  // Pernas
  const um = (s * 7.3) % 1, dob = um > 0.5 ? (um > 0.75 ? 0 : 1) : -1, el = smooth(0.24, 0.93, u), wp = smooth(0, 0.14, u), arco = sin(PI * r) * 0.05;
  for (let i = 0; i < 2; i++) {
    const e = i ? -1 : 1, m = K.perna[i], U = m.u.length(), S = m.f.length(), dobra = i === dob || curto > 0, baixo = (i === 1) === (lado < 0), [f, k] = curto ? (baixo ? [lerp(0.3, 0.95, curto), lerp(0.7, 1.95, curto)] : [lerp(0.5, 1.1, curto), lerp(0.92, 2.1, curto)]) : estreito ? (baixo ? [0.3, 0.7] : [0.5, 0.92]) : baixo ? [0.5, 0.95] : [0.95, 1.22];
    if (dobra) { a1.set(e * 0.12, K.pe[i][1], curto ? min(pes, (U + S) * 0.66) : (U + S) * 0.6); ka.set(e * 0.12, 1, 0.15); fa.setFromAxisAngle(EY, e * 0.2); } else { a1.set(e * 0.13, M.rp, m.max * 0.984); ka.set(e * 0.45, 1, 0); peDe(fa, e * (0.42 + sin(t * 0.7 + i * 2 + s * 5) * 0.05), 0.34); }
    a2.set(lado * (U * sin(f) - S * sin(k - f)), baixo ? 0.06 : 0.075, U * cos(f) + S * cos(k - f)); kb.set(lado, baixo ? 0 : -0.22, 0); peDe(fb, fi, 0.36);
    a1.lerp(a2, er); a1.y += arco; ka.normalize().lerp(kb, er).normalize(); fa.slerp(fb, er); a1.lerp(A0[i], 1 - el); ka.lerp(N0[i], 1 - el).normalize(); fa.slerp(F0[i], 1 - el); perna(b, i, P0, R0, a1, ka, fa, wp);
  }
  // Braços: as mãos amparam atrás das ancas enquanto o corpo desce, e depois vão descansar
  const wm = smooth(0, 0.2, u), va = smooth(0.58, 1, u), vr = smooth(0.04, 0.96, r);
  for (let i = 0; i < 2; i++) {
    const e = i ? -1 : 1, baixo = (i === 1) === (lado < 0), sob = nuca || solta && i === (um > 0.5 ? 0 : 1); pousa(wa, ha, e, t1.set(e * 0.3, 0.005, -0.29), pa.set(0, -1, 0), pd.set(e * 0.85, 0, -0.3)); ka.set(e * 0.35, 0.1, -1);
    if (sob) { pousa(wb, hb, e, t1.set(e * 0.05, max(0.03, CB.y - M.rn - 0.012), CB.z + 0.03), pa.set(0, 1, 0), pd.set(-e * 0.9, 0, -0.4)); kb.set(e, 0.12, -0.22); c1.set(e * 0.56, 0.16, -0.46); }
    else if (s < 0.9 || estreito) { pousa(wb, hb, e, t1.set(e * 0.035, P0.y + M.rv * 0.97 + (i ? 0.024 : 0), -0.14), pa.set(0, -1, 0), pd.set(-e, 0, 0.1)); kb.set(e, -0.45, 0.05); c1.set(e * 0.48, 0.34, -0.2); }
    else { pousa(wb, hb, e, t1.set(e * 0.36, 0.005, 0.03), pa.set(0, -1, 0), pd.set(e * 0.12, 0, 1)); kb.set(e, -0.1, -0.35); c1.set(e * 0.44, 0.1, -0.12); }
    curva(wc, wa, c1, wb, va); hc.copy(ha).slerp(hb, va); ka.lerp(kb, va).normalize();
    if (vr > 0) {
      if (baixo) { pousa(wb, hb, e, t1.set(CB.x + lado * 0.012, 0.016 + alm, CB.z + 0.02), pa.set(0, 1, 0), pd.set(-lado * 0.95, 0, -0.3)); kb.set(lado, 0.05, 0.5); c2.set(lado * 0.42, 0.14, -0.4); }
      else { pousa(wb, hb, e, t1.set(lado * 0.34, 0.005, P2.z - 0.02), pa.set(0, -1, 0), pd.set(lado * 0.55, 0, -0.8)); kb.set(lado * 0.15, 0.55, 1); c2.set(lado * 0.2, 0.52, -0.3); }
      curva(w3, wc, c2, wb, vr); wc.copy(w3); hc.slerp(hb, vr); ka.lerp(kb.normalize(), vr).normalize();
    }
    braco(b, i, P2, R2, wc, ka, hc, wm);
  }
  h0.position.copy(P0).applyQuaternion(T).add(O); h0.quaternion.copy(T).multiply(R0); b.zAnca = 1;
}
// Sentado no chão, com a medida de cada um: a anca à altura das nádegas, os calcanhares ou as plantas dos pés no chão. Chama-se depois de noCorpo(b, POSE.chao, w, t, s)
export function noChao(b, w, s) {
  if (w < 0.01 || b.rag) return; const o = b.bones, K = b.md, h = o[0]; h.position.y += (costas(b).rb + 0.008 - (b.hy - 0.78)) * w; for (let i = 0; i < 2; i++) { const e = i ? -1 : 1, m = K.perna[i]; if (s < 0.5) { a1.set(h.position.x + e * 0.12, costas(b).rp + 0.012, m.max * 0.975); ka.set(e * 0.4, 1, 0); peDe(fa, e * 0.36, 0.3); } else { a1.set(h.position.x + e * 0.115, K.pe[i][1], m.max * 0.64); ka.set(e * 0.12, 1, 0.3); fa.setFromAxisAngle(EY, e * 0.16); } perna(b, i, h.position, h.quaternion, a1, ka, fa, w); }
}
// O corpo volta a ficar por conta do passo: o pescoço e as mãos não são repostos por ele
export const levantado = b => { b.jaz = null; b.bones[3].rotation.set(0, 0, 0); for (const i of [7, 10]) b.bones[i].quaternion.identity(); };
