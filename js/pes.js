// Pés que pousam a sério: de perto, o pé que apoia fica preso ao sítio onde pousou, e o que vai no ar procura o chão verdadeiro do
// sítio para onde vai. Ninguém escorrega nas curvas, a travar ou a arrancar, e um degrau sobe-se com a perna em vez de o corpo saltar.
// As curvas do passo vêm de passada.js; aqui só se acerta o que elas não podem saber: o caminho, a pressa e o chão.
import * as THREE from 'three';
import { G } from './physics.js';
import { clamp, lerp, damp, smooth, wrapAngle } from './util.js';
import { apoio, eixo } from './passada.js';
const { sin, cos, max, min, abs, hypot, sqrt, exp, PI } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q4 = () => new THREE.Quaternion();
const qa = Q4(), qb = Q4(), qc = Q4(), qr = Q4(), qi = Q4(), ph = V(), p3 = V(), h1 = V(), H = V(), BAIXO = V(0, -1, 0), eu = new THREE.Euler(), A2 = [V(), V()], O2 = [V(), V()], ex = [0, 0];
// Folga da sola no ar a andar devagar, em metros, e até onde a perna de apoio estica (a direito, um milímetro a mais dobra o joelho de repente)
const FOLGA = 0.032, ESTICA = 0.9965;
const novo = () => ({ on: false, w: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, oy: 0, q: 0, desv: 0, k: 0, f: [0, 1].map(() => ({ on: false, novo: true, x: 0, z: 0, g: 0, gy: 0, ga: 0, gb: 0, gc: 0, ox: 0, oz: 0, oh: 0, og: 0, fe: 0, fi: 0, gr: 0 })) });
// Altura do chão debaixo de um pé (dentro de um carro ou de um muro vale a do corpo)
const piso = (g, x, y, z) => { const h = g.phys.cast(x, y + 0.55, z, 0, -1, 0, 1.15, G.RAY_WHEEL); return h && h.timeOfImpact > 0.03 ? y + 0.55 - h.timeOfImpact : y; };

// C: o corpo; o1, o2: o que as curvas dão a cada perna; A1: quanto a passada abre (0 a 1); W: quanto deste corpo está a andar;
// junto: a que distância do meio pousa cada pé; membro: a perna de dois ossos (corpo.js)
export function prende(C, dt, s, sp, A1, W, junto, o1, o2, membro) {
  const a = C.a, quer = W > 0.04 && !s.cower && !s.air && !s.sit && a.dance < 0.05 && C.d2 < C.alcance; let P = C.pe; if (!quer && !P?.on) return; P ||= C.pe = novo();
  const g = C.game, r = C.root, sc = r.scale.x, X = r.position.x, Y = r.position.y, Z = r.position.z, y = r.rotation.y, K = C.md, b = C.bones, h = b[0], tr = a.tras, gd = y + a.dir + (tr ? PI : 0); let mx = X - P.x, mz = Z - P.z, my = Y - P.y;
  // Por onde o corpo vai de verdade. Um salto de altura (um lancil, um degrau) não se passa à anca: gasta-se aos poucos em oy
  if (!P.on || mx * mx + mz * mz > 1.5 || abs(my) > 1.1) { P.on = true; P.w = C.wb > 0.3 && C.f?.on ? 1 : 0; /* de pés plantados, a passada pega neles logo onde estão */ P.oy = P.q = P.vy = P.desv = P.gv = 0; P.vx = sin(gd) * sp; P.vz = cos(gd) * sp; for (const f of P.f) { f.on = false; f.novo = true; f.fe = 0; } }
  else if (dt > 1e-4) { P.vx = damp(P.vx, mx / dt, 14, dt); P.vz = damp(P.vz, mz / dt, 14, dt); const e = my - P.vy * dt; if (abs(e) > 0.022 && !a.air) P.oy = clamp(P.oy - e / sc, -0.32, 0.32); else P.vy = damp(P.vy, my / dt, 12, dt); }
  P.x = X; P.y = Y; P.z = Z; P.oy = damp(P.oy, 0, 7 + sp, dt); P.w = damp(P.w, quer ? 1 : 0, quer ? 16 : 13, dt); if (!quer && P.w < 0.02) { P.on = false; P.desv = 0; return; }
  const v = hypot(P.vx, P.vz); P.desv = damp(P.desv, v > 0.8 ? clamp(wrapAngle(Math.atan2(P.vx, P.vz) - gd), -0.6, 0.6) * smooth(0.8, 2, v) : 0, 9, dt);
  const D = apoio(K.andar, a.run), T = C.passoM / max(sp, 0.25), gp = y + a.dir + P.desv, sn = sin(gp), cs = cos(gp), n = sin(y), c0 = cos(y), w = P.w, vira = clamp((C.vira || 0) * D * T * 0.45, -0.42, 0.42), q0 = h.rotation.x, hy = h.position.y; h.position.y += P.oy * w; P.k++; let desce = 0;
  for (let i = 0; i < 2; i++) {
    const F = P.f[i], q = K.perna[i], sd = i ? -1 : 1, c = C.ph / TAU + i * 0.5, cc = c - Math.floor(c), tw = q0 + b[11 + i * 3].rotation.x, kw = tw + b[12 + i * 3].rotation.x, f0 = (i ? o2 : o1)[2] * A1, hT = K.pe[i][1], chao = cc < D && (F.on || F.novo || tr || cc < 0.25), /* quem já largou só volta a pousar na passada seguinte, mesmo que o apoio cresça a travar */ u = clamp((cc - D) / (1 - D), 0, 1), ar = tr ? u : 1 - u;
    const j = O2[i].copy(q.o).applyQuaternion(h.quaternion).add(h.position); /* a bacia roda e tomba: a articulação vai com ela */
    // Onde as curvas põem o pé: avanço contado da anca e altura da sola acima do chão
    eixo(f0, hT, ex); const zf = j.z + q.u.y * sin(tw) + q.u.z * cos(tw) + q.f.y * sin(kw) + q.f.z * cos(kw) - ex[0], fx = X + (sd * junto * cs + zf * sn) * sc, fz = Z + (zf * cs - sd * junto * sn) * sc, gf = gp - a.dir * 0.2 + sd * 0.1 + (chao && F.on ? 0 : vira * smooth(0.3, 1, chao ? 1 : 1 - ar)); /* no ar vai-se virando para onde a curva o vai pedir */
    const alto = hy + j.y - h.position.y + q.u.y * cos(tw) - q.u.z * sin(tw) + q.f.y * cos(kw) - q.f.z * sin(kw) - ex[1]; let sobe = 0;
    if (F.novo) { /* vem de parado: começa onde os pés estavam */ F.novo = false; F.gy = F.ga = F.gb = F.gc = Y; F.ox = F.oz = F.og = 0; F.oh = -alto; const p = C.wb > 0.3 && C.f?.on && C.f.pes[i]; if (p) { F.ox = p.x - fx; F.oz = p.z - fz; F.og = wrapAngle(p.g - gf); } if (F.ox * F.ox + F.oz * F.oz > 0.25) F.ox = F.oz = 0; }
    if (F.on && !chao) { /* larga: leva consigo a diferença que tinha no último apoio, e gasta-a no ar */ F.on = false; F.ga = F.gy; F.og = wrapAngle(F.g - gf); }
    if (chao && !F.on) { F.on = true; F.x = fx + F.ox; F.z = fz + F.oz; F.g = gf + F.og; F.gy = F.gb = F.gc = piso(g, F.x, Y, F.z); }
    if (F.on) { F.oh = -alto; F.ox = F.x - fx; F.oz = F.z - fz; F.og = wrapAngle(F.g - gf); if (abs(F.og) > 0.5) { F.og = clamp(F.og, -0.5, 0.5); F.g = gf + F.og; } const l = hypot(F.ox, F.oz), m = 0.3 * sc; if (l > m) { /* ficou para trás de mais: arrasta-se */ F.ox *= m / l; F.oz *= m / l; F.x = fx + F.ox; F.z = fz + F.oz; } }
    else {
      const k = exp(-dt * clamp(3 / max(ar * (1 - D) * T, 0.05), 4, 40)); F.ox *= k; F.oz *= k; F.og *= k; F.oh *= k; F.fe *= k; sobe = max(FOLGA * (1 - a.run) * 4 * u * (1 - u), (alto + F.oh) * (1 - smooth(0.8, 1, 1 - ar)));
      if ((P.k + i) % 2 === 0 && ar < 0.8) { const t = ar * (1 - D) * T, z = (tr ? -0.53 : 0.26) * A1 * K.E; F.gc = piso(g, X + P.vx * t + (sd * junto * cs + z * sn) * sc, Y, Z + P.vz * t + (z * cs - sd * junto * sn) * sc); }
      F.gb = damp(F.gb, F.gc, 22, dt); const e = F.gb - F.ga; F.gy = F.ga + e * (e > 0 ? smooth(0, 0.5, 1 - ar) : smooth(0.35, 1, 1 - ar)); sobe += 0.06 * sin(u * PI) * smooth(0.02, 0.09, abs(e));
    }
    // Do chão para o tornozelo. Se a perna que apoia não chega, o calcanhar levanta mais cedo; só depois é que a anca desce
    const G0 = gf + F.og, sg = sin(G0), cg = cos(G0), t = A2[i], ux = (fx + F.ox - X) / sc, uz = (fz + F.oz - Z) / sc, uy = (F.gy - Y) / sc + sobe, perna = f => { eixo(f, hT, ex); const dx = ux + ex[0] * sg, dz = uz + ex[0] * cg; t.set(dx * c0 - dz * n, uy + ex[1], dx * n + dz * c0); return hypot(t.x - j.x, j.y - t.y, t.z - j.z); }, lm = q.max * ESTICA; F.gr = wrapAngle(G0 - y);
    if (F.on) {
      const teto = 1.05 * smooth(0.2, 0.5, tr ? 1 - cc / D : cc / D); let fe = 0; if (perna(f0) > lm && teto > 0.01) { let lo = 0, hi = max(0, min(teto, 1.15 - f0)); if (perna(f0 + hi) > lm) fe = hi; else { for (let j = 0; j < 8; j++) { const m = (lo + hi) / 2; perna(f0 + m) > lm ? lo = m : hi = m; } fe = hi; } }
      F.fe = damp(F.fe, fe, fe > F.fe ? 45 : 18, dt);
    }
    F.fi = f0 + F.fe; const l = perna(F.fi); if (F.on && l > lm) desce = max(desce, j.y - t.y - sqrt(max(0.05, lm * lm - (t.x - j.x) ** 2 - (t.z - j.z) ** 2)));
  }
  P.q = damp(P.q, clamp(desce, 0, 0.24), desce > P.q ? 30 : 9, dt); h.position.y -= P.q * w; qa.copy(h.quaternion); qi.copy(qa).invert(); ph.copy(h.position);
  for (let i = 0; i < 2; i++) {
    const F = P.f[i], q = K.perna[i], U = b[11 + i * 3], J = b[12 + i * 3], O = b[13 + i * 3]; p3.copy(A2[i]).sub(ph).applyQuaternion(qi).sub(q.o); const j = clamp(wrapAngle(F.gr - h.rotation.y) * 0.5, -0.6, 0.6); h1.copy(p3).normalize(); qr.setFromUnitVectors(BAIXO, h1); H.set(1, 0, 0).applyQuaternion(qr).applyAxisAngle(h1, -j);
    const e = membro(q, p3, H, qb); U.quaternion.slerp(qb, w); J.rotation.x = lerp(J.rotation.x, e, w); qc.copy(qa).multiply(U.quaternion).multiply(J.quaternion).invert(); qr.setFromEuler(eu.set(F.fi, F.gr, 0, 'YXZ')); O.quaternion.slerp(qc.multiply(qr), w);
  }
}
