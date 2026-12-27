// Água livre para um barco: com fundo que chegue, sem ficar em cima de nada (cais, chatas presas ao fundo, outros barcos) e com saída à frente.
// Serve os barcos de alugar, os que são do jogador, o que espera na praia do Mussulo e o socorro a quem fica preso.
import { R, G } from '../physics.js';
import { SEA } from '../materials.js';
const { hypot, sin, cos, abs, atan2, PI } = Math, FUNDO = { chata: 0.62, canoa: 0.42, motadagua: 0.5, lancha: 0.85, patrulha: 1.1, iate: 1.4, catamara: 1.2 };

// Dois rectângulos deitados tocam-se? { x, z, yaw, w, l } e f metros de folga
export function toca(a, b, f = 0) {
  const dx = b.x - a.x, dz = b.z - a.z, r = (hypot(a.w, a.l) + hypot(b.w, b.l)) / 2 + f; if (dx * dx + dz * dz > r * r) return false;
  const A = [cos(a.yaw), -sin(a.yaw), sin(a.yaw), cos(a.yaw)], B = [cos(b.yaw), -sin(b.yaw), sin(b.yaw), cos(b.yaw)];
  for (const [u, v] of [[A[0], A[1]], [A[2], A[3]], [B[0], B[1]], [B[2], B[3]]]) { const ra = a.w / 2 * abs(A[0] * u + A[1] * v) + a.l / 2 * abs(A[2] * u + A[3] * v), rb = b.w / 2 * abs(B[0] * u + B[1] * v) + b.l / 2 * abs(B[2] * u + B[3] * v); if (abs(dx * u + dz * v) > ra + rb + f) return false; }
  return true;
}
export const rect = v => ({ x: v.pos.x, z: v.pos.z, yaw: atan2(v.fwd.x, v.fwd.z), w: v.S.W || 1, l: v.S.L || 3 });

let forma = null; const chave = new Map(), caixa = (a, b) => { const k = Math.round(a * 20) * 1000 + Math.round(b * 20); let c = chave.get(k); if (!c) chave.set(k, c = new R.Cuboid(a, 0.5, b)); return c; };
// Alguma coisa presa ao fundo neste rectângulo, à flor da água?
export function presa(g, x, z, yaw, w, l) { forma = caixa(w / 2, l / 2); return !!g.phys.world.intersectionWithShape({ x, y: SEA + 0.35, z }, { x: 0, y: sin(yaw / 2), z: 0, w: cos(yaw / 2) }, forma, undefined, G.RAY_STATIC); }
const funda = (g, x, z, yaw, w, l, p) => { const c = g.city, S = sin(yaw), C = cos(yaw); for (const b of [-0.5, -0.25, 0, 0.25, 0.5]) for (const a of [-0.5, 0, 0.5]) if (c.height(x + a * w * C + b * l * S, z - a * w * S + b * l * C) > SEA - p) return false; return true; };

// O barco do tipo t, com as medidas S, cabe aqui? sai = metros de água livre que tem de ter à frente da proa; fora = barcos que não contam
export function cabe(g, t, S, x, z, yaw, { folga = 0.3, sai = 0, fora, mais } = {}) {
  const w = S.W + 2 * folga, l = S.L + 2 * folga, p = FUNDO[t] || 0.8; if (!funda(g, x, z, yaw, w, l, p) || presa(g, x, z, yaw, w, l)) return false;
  const eu = { x, z, yaw, w: S.W, l: S.L }, frente = sai ? { x: x + sin(yaw) * (S.L + sai) / 2, z: z + cos(yaw) * (S.L + sai) / 2, yaw, w: S.W + 0.8, l: sai } : null;
  if (frente && (!funda(g, frente.x, frente.z, yaw, frente.w, sai, p) || presa(g, frente.x, frente.z, yaw, frente.w, sai))) return false;
  const bate = r => toca(eu, r, folga) || (frente && toca(frente, r)); for (const v of g.vehicles) if (!(fora === v || fora?.has?.(v)) && abs(v.pos.y - SEA) < 4 && bate(rect(v))) return false;
  /* onde o catamarã atraca e por onde sai (js/veiculos/mar.js) */ if (g.docas && t !== 'catamara') for (const r of g.docas) if (toca(eu, r)) return false; if (mais) for (const r of mais) if (bate(r)) return false; return true;
}
const ANEIS = [1.6, 3.2, 5, 7, 9.5, 12.5, 16, 20, 25, 31, 38, 46, 56];
// O sítio livre mais perto deste: primeiro com saída à frente, e só se não houver nenhum é que serve um sem ela. Devolve { x, z, yaw } ou null
export function perto(g, t, S, x, z, yaw = 0, { raio = 40, sai = 9, folga = 0.3, fora, longeDe } = {}) {
  const V = [0, 0.8, -0.8, PI / 2, -PI / 2, PI].map(a => yaw + a), bem = (X, Z) => !longeDe || hypot(X - longeDe.x, Z - longeDe.z) >= longeDe.r;
  for (const s of [sai, 0]) { if (bem(x, z)) for (const y of V) if (cabe(g, t, S, x, z, y, { folga, sai: s, fora })) return { x, z, yaw: y };
    for (const r of ANEIS) { if (r > raio) break; const n = Math.max(8, Math.round(r * 1.6)); for (let k = 0; k < n; k++) { const a = yaw + k / n * 2 * PI, X = x + sin(a) * r, Z = z + cos(a) * r; if (!bem(X, Z) || g.city.height(X, Z) > SEA - 0.4) continue; for (const y of V) if (cabe(g, t, S, X, Z, y, { folga, sai: s, fora })) return { x: X, z: Z, yaw: y }; } } }
  return null;
}
