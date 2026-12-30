// Gestos de quem joga enquanto faz uma coisa: baixar-se para apanhar, entregar, acenar, agarrar, mexer num motor, colar e mudar cartazes.
// gesto(g, nome, { seg, alvo }) ocupa o corpo enquanto dura e devolve-o sozinho; a mão vai mesmo até ao alvo, um ponto do mundo.
import * as THREE from 'three';
import { noCorpo, POSE } from './poses.js';
import { mao, maoLivre } from './maos.js';
import { COISA, naMao } from '../lojas/lista.js';
import { OBRA, tiraFerramentas } from './ferramentas.js';
import { smooth, damp, clamp } from '../util.js';
const { sin, cos, max, hypot } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), F = V(), L = V(), A = V(), P = V(), D = V(), Q = V(), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
// Frente e esquerda do corpo, no mundo
export const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };
// Ponto à frente (f), à esquerda (e) e à altura (y) dos pés
const poe = (o, b, f, e, y) => { const r = b.root.position; return o.set(r.x + F.x * f + L.x * e, r.y + y, r.z + F.z * f + L.z * e); };
// Dobra o tronco para a frente, com a cabeça a olhar na mesma para diante. Chama-se antes de levar as mãos
const QI = new THREE.Quaternion(), EX = V(1, 0, 0);
export function inclina(b, a) { if (b.rag || a !== a) return; b.bones[1].quaternion.multiply(QI.setFromAxisAngle(EX, a)); b.bones[3]?.quaternion.multiply(QI.setFromAxisAngle(EX, -a * 0.35)); }
// O alvo, trazido para onde o braço chega
const perto = (o, b, q, y0, y1, r = 0.62) => { const R = b.root.position; if (!q) return poe(o, b, 0.42, -0.1, (y0 + y1) / 2); const dx = q.x - R.x, dz = q.z - R.z, d = hypot(dx, dz) || 1, k = clamp(d, 0.26, r) / d; return o.set(R.x + dx * k, clamp(q.y ?? R.y + y0, R.y + y0, R.y + y1), R.z + dz * k); };

// Comer e beber: a mão vai às costas buscar a coisa, leva-a à boca as vezes que for preciso e deita fora o que sobra.
// O eixo da coisa segue o polegar: deitada para a boca quando se bebe, de pé quando se descansa
const BOCA = V(), EIXO = V(), GOLES = [[0.8, 1.5], [1.8, 2.45]], sobeBoca = t => { let v = 0; for (const [a, z] of GOLES) v = max(v, smooth(a, a + 0.26, t) * (1 - smooth(z - 0.2, z, t))); return v; };
function aBoca(b, w, S, bebe) {
  const id = S.o.coisa, o = COISA[id], t = S.t, v = sobeBoca(t), R = b.root.position; eixos(b); if (o && t > 0.36 && !S.item && !S.fora && t < 2.6) { S.item = naMao(S.g, id, 'D'); b.bones[10].add(S.item); S.g.audio.burst?.(0.06, 1800, 800, 0.05, 'bandpass', 0.8); } if (S.item && t > 2.72) { S.item.removeFromParent(); S.item = null; }
  if (S.item) { b.fecha((b.fechada || 0) | 2); if (!bebe) { const n = (t > 1.2 ? 1 : 0) + (t > 2.1 ? 1 : 0); S.item.scale.setScalar(1); S.item.scale.y = 1 - n * 0.3; } } const h = o?.h || 0.1, l = o?.w || 0.07;
  if (v > 0.01) { b.bones[4].rotateX(bebe ? -0.26 * v : 0.1 * v + sin(t * 17) * 0.03 * v); } b.bones[4].localToWorld(BOCA.set(0, 0.055, 0.115)); EIXO.copy(F).multiplyScalar(bebe ? -0.88 : -0.55).addScaledVector(CIMA, bebe ? -0.42 : 0.6).normalize();
  if (t < 0.4) { poe(A, b, -0.13, -0.24, 1.02); P.copy(F); D.copy(BAIXO).addScaledVector(F, -0.3); } else { poe(Q, b, 0.3, -0.12, 1.17); EIXO.lerp(CIMA, 1 - v).normalize(); A.copy(BOCA).addScaledVector(EIXO, -(h * (bebe ? 0.52 : 0.62))).lerp(Q, 1 - v).addScaledVector(L, -(l / 2 + 0.004)); P.copy(L); D.crossVectors(P, EIXO); if (t > 2.6) { poe(Q, b, 0.05, -0.28, 0.86); A.lerp(Q, smooth(2.6, 2.95, t)); } }
  (S.p ||= A.clone()).sub(S.r0 ||= R.clone()).add(R); S.r0.copy(R); S.p.lerp(A, 1 - Math.exp(-15 * (S.dt || 0.02))); mao(b, 'D', S.p, w, P, D, 0.9); for (const [i, q] of [[0, 1.12], [1, 2.05]]) if (t > q && !(S.n > i)) { S.n = i + 1; const a = S.g.audio; if (bebe) { a.tone?.(210, 120, 0.09, 0.08, 'sine'); a.tone?.(180, 95, 0.09, 0.06, 'sine', 0.16); } else for (const e of [0, 0.13, 0.24]) a.burst?.(0.05, 1900 - e * 1500, 900, 0.07, 'bandpass', 0.8, e); if (!i) { const f = S.o.meio; S.o.meio = null; f?.(); } }
}

// a: quanto demora a entrar, b: a sair, min: o mínimo que se percebe
const FAZ = {
  apanha: { a: 0.3, b: 0.34, min: 0.95, f(b, w, S) { noCorpo(b, POSE.mexe, w, S.g.time, 0.3); const q = S.o.alvo; eixos(b); perto(A, b, q, 0.05, 0.62, 0.66); if (S.seg > 1.4) { A.x += sin(S.t * 5.2) * 0.05; A.z += cos(S.t * 4.3) * 0.05; } mao(b, 'D', A, w * smooth(0.1, 0.4, S.t), P.copy(BAIXO).addScaledVector(L, 0.35), D.copy(F).addScaledVector(BAIXO, 0.5)); if (S.seg > 1.4) mao(b, 'E', A.addScaledVector(L, 0.24), w * smooth(0.2, 0.6, S.t), P.copy(BAIXO).addScaledVector(L, -0.35), D.copy(F).addScaledVector(BAIXO, 0.5)); } },
  mexe: { a: 0.3, b: 0.3, min: 0.9, f(b, w, S) { noCorpo(b, POSE.trabalha, w * 0.8, S.g.time, 0.3); eixos(b); perto(A, b, S.o.alvo, 0.75, 1.5, 0.6); const q = S.t * 6; A.x += L.x * -0.1 + F.x * sin(q) * 0.03; A.z += L.z * -0.1 + F.z * sin(q) * 0.03; A.y += sin(q * 0.7) * 0.05; mao(b, 'D', A, w, P.copy(F).addScaledVector(BAIXO, 0.6), D.copy(F).addScaledVector(CIMA, 0.35)); A.addScaledVector(L, 0.24); A.y += cos(q) * 0.05; mao(b, 'E', A, w, P.copy(F).addScaledVector(BAIXO, 0.6), D.copy(F).addScaledVector(CIMA, 0.35)); } },
  da: { a: 0.26, b: 0.3, min: 1, f(b, w, S) { eixos(b); poe(A, b, 0.5 + 0.07 * smooth(0.2, 0.6, S.t), -0.1, 1.14); mao(b, 'D', A, w, P.copy(CIMA).addScaledVector(L, 0.3), D.copy(F).addScaledVector(L, 0.12)); } },
  bebe: { a: 0.22, b: 0.3, min: 3.1, anda: 1, f: (b, w, S) => aBoca(b, w, S, true) },
  come: { a: 0.22, b: 0.3, min: 3.1, anda: 1, f: (b, w, S) => aBoca(b, w, S, false) },
  // Um penso no antebraço: abre-se, cola-se e alisa-se
  cura: { a: 0.25, b: 0.3, min: 2.6, f(b, w, S) { const t = S.t; eixos(b); b.bones[4].rotateX(0.3 * w); poe(A, b, 0.34, 0.06, 1.16); mao(b, 'E', A, w, P.copy(BAIXO), D.copy(L).negate().addScaledVector(F, 0.35), 0.9); if (S.item === undefined) { S.item = naMao(S.g, S.o.coisa || 'pensos', 'D'); b.bones[10].add(S.item); } if (S.item && t > 0.7) { S.item.removeFromParent(); S.item = null; } if (t < 0.65) poe(A, b, 0.3, -0.12, 1.2); else poe(A, b, 0.31, 0.13 - 0.05 * sin(t * 6.5), 1.19); mao(b, 'D', A, w, P.copy(BAIXO).addScaledVector(L, t < 0.65 ? 0.8 : 0.1), D.copy(F).addScaledVector(L, 0.7)); if (t > 1.5) { const f = S.o.meio; S.o.meio = null; f?.(); } } },
  acena: { a: 0.25, b: 0.35, min: 1.8, f(b, w, S) { noCorpo(b, POSE.acena, w, S.g.time, 0.3); } },
  // Arranque de corda: dobra-se, a mão vai ao puxador e sai num puxão para trás; a outra segura a máquina
  puxa: { a: 0.28, b: 0.3, min: 1.2, f(b, w, S) { const s = S.t - 0.45, k = smooth(0, 0.15, s) * (1 - smooth(0.32, 0.66, s)); eixos(b); inclina(b, w * (0.66 - 0.4 * k)); perto(A, b, S.o.alvo, 0.38, 0.8, 0.6); poe(Q, b, 0.06, -0.46, 1.16); const x = A.x + L.x * 0.24, y = A.y + 0.24, z = A.z + L.z * 0.24; A.lerp(Q, k); mao(b, 'D', A, w, P.copy(L).addScaledVector(BAIXO, 0.3), D.copy(F).addScaledVector(BAIXO, 0.4 * (1 - k)), 0.1); mao(b, 'E', A.set(x, y, z), w, P.copy(BAIXO), D.copy(F).addScaledVector(L, -0.3)); } },
  // Mão num puxador que se mexe: o alvo pode mudar de sítio a meio (alavancas, manivelas)
  pega: { a: 0.26, b: 0.3, min: 0.9, f(b, w, S) { eixos(b); perto(A, b, S.o.alvo, 0.5, 1.95, 0.68); mao(b, 'D', A, w, P.copy(F).addScaledVector(BAIXO, 0.2), D.copy(L).addScaledVector(CIMA, 0.5), 0.15); } },
  agarra: { a: 0.18, b: 0.3, min: 0.9, f(b, w, S) { eixos(b); perto(A, b, S.o.alvo, 1.05, 1.4, 0.56); A.y = b.root.position.y + 1.28; A.addScaledVector(L, -0.16); mao(b, 'D', A, w, P.copy(L).addScaledVector(F, 0.3), D.copy(F).addScaledVector(CIMA, 0.2)); A.addScaledVector(L, 0.34); mao(b, 'E', A, w, P.copy(L).negate().addScaledVector(F, 0.3), D.copy(F).addScaledVector(CIMA, 0.2)); } },
  // Com ferramenta: cava, martela, reboca, pinta (ferramentas.js)
  ...Object.fromEntries(Object.entries(OBRA).map(([k, f]) => [k, { a: 0.3, b: 0.3, min: 1, f }])),
};
// alvo: { x, y, z } ou uma pessoa. Se quem joga se mexer a meio, o gesto larga-se com jeito
export function gesto(g, nome, o = {}) {
  const J = g.player, f = FAZ[nome]; if (!f || J.car || J.guia || J.st !== 'foot' || J.swim || J.aposPose || J.b.rag) return false; const q = o.alvo, S = { g, t: o.de ? 0.42 : 0, w: 0, p: o.de?.clone(), seg: max(o.seg || 0, f.min), o: { coisa: o.coisa, meio: o.meio, alvo: q && (q.pos ? { x: q.pos.x, y: q.pos.y + 1.2, z: q.pos.z } : q) } };
  const passo = (b, dt) => { S.t += dt; S.dt = dt; if (J.speed > (f.anda ? 4 : 1.1) || J.emb || J.car || J.st !== 'foot' || b.rag) S.fora = true; S.w = S.fora ? damp(S.w, 0, 14, dt) : smooth(0, f.a, S.t) * (1 - smooth(S.seg - f.b, S.seg, S.t)); if (S.t >= S.seg || (S.fora && S.w < 0.04) || b.rag) { tiraFerramentas(S); maoLivre(b, 'E'); maoLivre(b, 'D'); if (J.aposPose === passo) J.aposPose = null; return; } f.f(b, S.w, S); };
  J.aposPose = passo; return true;
}
// Se ninguém disser que gesto é: baixar-se quando a coisa está no chão, mexer-lhe quando está à altura das mãos
export const gestoDe = (g, q, seg) => gesto(g, q.y !== undefined && q.y > g.player.pos.y + 0.55 ? 'mexe' : 'apanha', { seg, alvo: q });

// ---------- Papel numa parede ----------
// Mão esquerda a segurar o canto de cima, direita a desenrolar e a alisar de cima para baixo. c: centro da folha; h: meia altura; u: 0 a 1, quanto já está colado
export function maosCola(b, w, c, h, u, t) { eixos(b); A.copy(c).addScaledVector(L, 0.2); A.y = c.y + h - 0.07; mao(b, 'E', A, w, F, D.copy(CIMA).addScaledVector(L, -0.25), 0.8); A.copy(c).addScaledVector(L, -0.06 + sin(t * 7) * 0.11); A.y = c.y + h - 0.06 - 2 * h * u; A.addScaledVector(F, -0.012); mao(b, 'D', A, w, F, D.copy(CIMA).addScaledVector(L, 0.7), 0.7); }
// As duas mãos nas beiras de uma folha que muda de sítio
export function maosFolha(b, w, c, l) { eixos(b); A.copy(c).addScaledVector(L, l); mao(b, 'E', A, w, P.copy(L).negate(), D.copy(F).addScaledVector(CIMA, 0.4), 0.7); A.copy(c).addScaledVector(L, -l); mao(b, 'D', A, w, P.copy(L), D.copy(F).addScaledVector(CIMA, 0.4), 0.7); }
