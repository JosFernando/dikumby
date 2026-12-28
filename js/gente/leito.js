// Onde cabe um corpo deitado: no chão (com espaço à volta, fora da estrada e sem grande ladeira), num banco, num sofá, num muro baixo ou numa cama.
// Um leito diz onde fica a anca (x, z), a que altura fica por cima do chão onde assentam os pés (H) e para onde apontam os pés (yaw); a cabeça fica do outro lado.
//   lado: para onde se vira a dormir (1 esquerda, −1 direita)   estreito: banco ou sofá   pes: da anca ao tornozelo   alm: almofada   pl, dy: a ladeira do chão
import * as THREE from 'three';
import { R, G as FG } from '../physics.js';
import { clamp } from '../util.js';
const { sin, cos, abs, atan, min, max, hypot, PI } = Math;
export const CAB = 0.88; // da anca ao cimo da cabeça
const PES = 0.87, TUDO = ((0xffff << 16) | 7) >>> 0, PONTOS = [[0, 0], [0, -0.45], [0, -0.8], [0, 0.45], [0, 0.88], [0.24, -0.4], [-0.24, -0.4], [0.2, 0.2], [-0.2, 0.2], [0.2, 0.75], [-0.2, 0.75]], Y = [];
const eu = new THREE.Euler(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), C = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0); let caixa = null;

// A ladeira debaixo de quem se deita: [para os pés, para o lado] e quanto o corpo sobe para nenhum alto lhe entrar nas costas. null: chão aos altos e baixos
export function ladeira(g, x, y, z, yaw) {
  const s = sin(yaw), c = cos(yaw), n = PONTOS.length; let m = 0, ma = 0, mb = 0, sa = 0, sb = 0, saa = 0, sbb = 0, r = -9, f = 9;
  for (let i = 0; i < n; i++) { const [a, b] = PONTOS[i], h = g.phys.cast(x + a * c + b * s, y + 0.75, z - a * s + b * c, 0, -1, 0, 1.4, FG.RAY_STATIC); if (!h || h.timeOfImpact < 0.01) return null; m += Y[i] = 0.75 - h.timeOfImpact; ma += a; mb += b; }
  m /= n; ma /= n; mb /= n; for (let i = 0; i < n; i++) { const a = PONTOS[i][0] - ma, b = PONTOS[i][1] - mb; sa += a * (Y[i] - m); sb += b * (Y[i] - m); saa += a * a; sbb += b * b; } sa /= saa; sb /= sbb; if (abs(sb) > 0.27 || abs(sa) > 0.24) return null;
  const h0 = m - sa * ma - sb * mb; for (let i = 0; i < n; i++) { const e = Y[i] - h0 - sa * PONTOS[i][0] - sb * PONTOS[i][1]; r = max(r, e); f = min(f, e); } return r - f > 0.13 ? null : { pl: [-atan(sb), atan(sa)], dy: h0 + max(0, r) };
}
// Alguma coisa no sítio do corpo? Uma caixa do tamanho dele, um palmo acima do chão, contra paredes, carros e objectos
function tapado(g, x, y, z, yaw, l) { caixa ||= new R.Cuboid(0.27, 0.13, 0.9); qa.setFromAxisAngle(UP, yaw).multiply(qb.setFromEuler(eu.set(l.pl[0], 0, l.pl[1]))); C.set(0, 0.24, 0.02).applyQuaternion(qa); return !!g.phys.world.intersectionWithShape({ x: x + C.x, y: y + l.dy + C.y, z: z + C.z }, { x: qa.x, y: qa.y, z: qa.z, w: qa.w }, caixa, undefined, TUDO); }
export const naVia = (g, x, z) => { const E = !g.n.dentro && g.traffic.roads.nearestEdge(x, z); return !!E && E.d < E.e.hw + 0.25; };
// Gente por perto da cabeça, da anca ou dos pés
const gente = (livre, x, z, y, yaw) => !livre(x, z, y) || !livre(x - sin(yaw) * 0.6, z - cos(yaw) * 0.6, y) || !livre(x + sin(yaw) * 0.6, z + cos(yaw) * 0.6, y);

// No chão: para onde se está virado, ou para onde houver espaço mais à mão. Devolve um leito, ou a razão por que não dá
export function noTerreno(g, x0, y, z0, yaw, livre, so) {
  if (naVia(g, x0, z0)) return 'Na estrada não: passam carros'; const s = g.n.dentro;
  for (const d of so ? [0] : [0, 0.35, -0.35, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5, PI]) for (const m of so ? [0] : [0, -0.35, 0.35]) {
    const q = yaw + d, S = sin(q), K = cos(q), x = x0 + S * m, z = z0 + K * m; if (s && [-CAB, 1].some(e => abs(x + S * e - s.O.x) > s.W / 2 - 0.06 || abs(z + K * e - s.O.z) > s.F / 2 - 0.06)) continue; if (naVia(g, x - S * 0.7, z - K * 0.7) || naVia(g, x + S * 0.8, z + K * 0.8)) continue;
    const l = ladeira(g, x, y, z, q); if (!l || tapado(g, x, y, z, q, l) || gente(livre, x, z, y, q)) continue; return { x, z, H: 0, yaw: q, lado: d > 0 ? 1 : -1, pes: PES, ...l };
  } return 'Aqui não há espaço para te deitares';
}
// Em cima de um assento onde caiba uma pessoa ao comprido. q: o assento de js/mod/sentar.js. sorte: 1 ou −1, para que lado fica a cabeça quando tanto faz
export function noAssento(g, q, livre, sorte = 1) {
  if (q.chao) return null; const s = q.s, S = sin(q.yaw), K = cos(q.yaw), em = (u, w) => [q.x + u * K + w * S, q.z - u * S + w * K];
  // Cama: a sala já disse onde está. Fica-se do lado por onde se entrou, com a cabeça na almofada
  if (s) for (const B of s.k.camas || []) {
    const a = q.x - s.O.x - B.x, b = q.z - s.O.z - B.z, c = cos(B.yaw), d = sin(B.yaw), u = a * c - b * d, w = a * d + b * c; if (abs(u) > B.larg / 2 + 0.15 || abs(w) > 1.15) continue;
    for (const l of u < 0 ? [-1, 1] : [1, -1]) { const [x, z] = B.P(B.larg > 1.2 ? l * B.larg * 0.245 : 0, -0.03); if (gente(livre, x + s.O.x, z + s.O.z, q.y, B.yaw)) { if (B.larg > 1.2) continue; return null; } return { x: x + s.O.x, z: z + s.O.z, H: B.topo, yaw: B.yaw, lado: l, pes: PES, alm: 0.085, cama: B }; } return null;
  }
  // Sofá: cabeça no canto da almofada, que vai para debaixo dela
  if (s) for (const B of s.k.sofas || []) {
    const a = q.x - s.O.x - B.x, b = q.z - s.O.z - B.z, c = cos(B.yaw), d = sin(B.yaw), u = a * c - b * d, w = a * d + b * c; if (abs(u) > B.larg / 2 || abs(w) > 0.45) continue;
    const h = CAB + 0.2 - B.larg / 2, pes = min(PES, B.larg / 2 - 0.26 - h), [x, z] = B.P(h, 0.12), yaw = B.yaw + PI / 2; if (gente(livre, x + s.O.x, z + s.O.z, q.y, yaw)) return null; return { x: x + s.O.x, z: z + s.O.z, H: 0.42, yaw, lado: -1, estreito: true, pes, alm: 0.07, sofa: B };
  }
  let u0, u1, w0; if (q.banco) { u0 = -0.9 - q.banco; u1 = 0.9 - q.banco; w0 = 0.09; } else {
    // Mede-se a tábua com raios: até onde vai para a frente e para trás, e depois ao comprido. Num sofá descontam-se os braços
    const T = q.y + q.h, ok = (u, w) => { const [x, z] = em(u, w), h = g.phys.cast(x, T + 0.6, z, 0, -1, 0, 0.75, FG.RAY_STATIC); return !!h && h.timeOfImpact > 0.01 && abs(0.6 - h.timeOfImpact) < 0.075; }; if (!ok(0, 0)) return null; let f = 0, t = 0; while (f < 0.6 && ok(0, f + 0.05)) f += 0.05; while (t > -0.75 && ok(0, t - 0.05)) t -= 0.05; if (f - t < 0.36) return null;
    w0 = max((f + t) / 2, f - 0.36); const lisa = u => ok(u, w0 + 0.12) && ok(u, w0 - 0.12); u0 = u1 = 0; while (u1 < 1.7 && lisa(u1 + 0.08)) u1 += 0.08; while (u0 > -1.7 && lisa(u0 - 0.08)) u0 -= 0.08; if (s) { u0 += 0.18; u1 -= 0.18; } if (q.h > 0.5 && !s) { /* de um muro alto não se escorrega: fica-se mais para dentro */ w0 = min(w0, f - 0.3); }
  }
  const L = u1 - u0; if (L < 1.44) return null; const pes = min(PES, L - CAB - 0.06); let mel = null;
  for (const D of [sorte, -sorte]) { const [a, b] = D > 0 ? [u0 + CAB, u1 - pes - 0.06] : [u0 + pes + 0.06, u1 - CAB], u = a > b ? (a + b) / 2 : clamp(0, a, b); if (mel && abs(mel.u) <= abs(u) + 0.1) continue; const [x, z] = em(u, w0), yaw = q.yaw + D * PI / 2, cx = x - sin(yaw) * 0.7, cz = z - cos(yaw) * 0.7; if (gente(livre, x, z, q.y, yaw) || g.phys.cast(cx, q.y + q.h + 0.12, cz, 0, 1, 0, 0.42, FG.RAY_STATIC)) continue; mel = { u, x, z, H: q.h, yaw, lado: -D, estreito: true, pes }; }
  return mel;
}
