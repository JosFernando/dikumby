// Gestos de quem joga enquanto faz uma coisa: baixar-se para apanhar, entregar, acenar, agarrar, mexer num motor, colar e mudar cartazes.
// gesto(g, nome, { seg, alvo }) ocupa o corpo enquanto dura e devolve-o sozinho; a mão vai mesmo até ao alvo, um ponto do mundo.
import * as THREE from 'three';
import { noCorpo, POSE } from './poses.js';
import { mao, maoLivre } from './maos.js';
import { naMao } from '../lojas/lista.js';
import { aBoca, dura, largaComida } from './comer.js';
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

// a: quanto demora a entrar, b: a sair, min: o mínimo que se percebe
const FAZ = {
  apanha: { a: 0.3, b: 0.34, min: 0.95, f(b, w, S) { noCorpo(b, POSE.mexe, w, S.g.time, 0.3); const q = S.o.alvo; eixos(b); perto(A, b, q, 0.05, 0.62, 0.66); if (S.seg > 1.4) { A.x += sin(S.t * 5.2) * 0.05; A.z += cos(S.t * 4.3) * 0.05; } mao(b, 'D', A, w * smooth(0.1, 0.4, S.t), P.copy(BAIXO).addScaledVector(L, 0.35), D.copy(F).addScaledVector(BAIXO, 0.5)); if (S.seg > 1.4) mao(b, 'E', A.addScaledVector(L, 0.24), w * smooth(0.2, 0.6, S.t), P.copy(BAIXO).addScaledVector(L, -0.35), D.copy(F).addScaledVector(BAIXO, 0.5)); } },
  mexe: { a: 0.3, b: 0.3, min: 0.9, f(b, w, S) { noCorpo(b, POSE.trabalha, w * 0.8, S.g.time, 0.3); eixos(b); perto(A, b, S.o.alvo, 0.75, 1.5, 0.6); const q = S.t * 6; A.x += L.x * -0.1 + F.x * sin(q) * 0.03; A.z += L.z * -0.1 + F.z * sin(q) * 0.03; A.y += sin(q * 0.7) * 0.05; mao(b, 'D', A, w, P.copy(F).addScaledVector(BAIXO, 0.6), D.copy(F).addScaledVector(CIMA, 0.35)); A.addScaledVector(L, 0.24); A.y += cos(q) * 0.05; mao(b, 'E', A, w, P.copy(F).addScaledVector(BAIXO, 0.6), D.copy(F).addScaledVector(CIMA, 0.35)); } },
  da: { a: 0.26, b: 0.3, min: 1, f(b, w, S) { eixos(b); poe(A, b, 0.5 + 0.07 * smooth(0.2, 0.6, S.t), -0.1, 1.14); mao(b, 'D', A, w, P.copy(CIMA).addScaledVector(L, 0.3), D.copy(F).addScaledVector(L, 0.12)); } },
  bebe: { a: 0.22, b: 0.3, min: 3.1, seg: o => dura(o.coisa, true), anda: 1, f: (b, w, S) => aBoca(b, w, S, true) },
  come: { a: 0.22, b: 0.3, min: 3.1, seg: o => dura(o.coisa, false), anda: 1, f: (b, w, S) => aBoca(b, w, S, false) },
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
export const corpoDe = nome => FAZ[nome]?.f;
export function gesto(g, nome, o = {}) {
  const J = g.player, f = FAZ[nome]; if (!f || J.car || J.guia || J.st !== 'foot' || J.swim || J.aposPose || J.b.rag) return false; const q = o.alvo, S = { g, t: o.de ? 0.42 : 0, w: 0, p: o.de?.clone(), seg: max(o.seg || f.seg?.(o) || 0, f.min), o: { coisa: o.coisa, meio: o.meio, cada: o.cada, alvo: q && (q.pos ? { x: q.pos.x, y: q.pos.y + 1.2, z: q.pos.z } : q) } };
  const passo = (b, dt) => { S.t += dt; S.dt = dt; if (J.speed > (f.anda ? 4 : 1.1) || J.emb || J.car || J.st !== 'foot' || b.rag) S.fora = true; S.w = S.fora ? damp(S.w, 0, 14, dt) : smooth(0, f.a, S.t) * (1 - smooth(S.seg - f.b, S.seg, S.t)); if (S.t >= S.seg || (S.fora && S.w < 0.04) || b.rag) { largaComida(S); tiraFerramentas(S); maoLivre(b, 'E'); maoLivre(b, 'D'); if (J.aposPose === passo) J.aposPose = null; o.fim?.(!S.fora); return; } f.f(b, S.w, S); };
  J.aposPose = passo; J.faz = { nome, passo }; return true;
}
// ---------- Responder com o corpo ----------
// Quem joga também fala com as mãos e com a cabeça: acena que sim, abana que não, abre a mão ao perguntar. É uma camada leve em cima da pose (J.gesticula): quem ocupar o corpo (aposPose, guião) passa à frente
const MODOS = [[/^(adeus|até|bom dia|boa tarde|boa noite|boas|olá|cumprimentar|vou andando|tchau|como está)/i, 'ola', 1.3], [/^(não|nada|nem|agora não|deixa|esquece|outro dia|desisto)/i, 'nao', 1.1], [/^(sim|claro|bora|vamos|está bem|combinado|aceit|quero|obrigad|certo|pode ser|fixe|dá cá|levo|fico|conta comigo|já vou)/i, 'sim', 1], [/^(provocar|insultar|cala|sai da|vou fazer queixa)/i, 'briga', 1.4], [/\?$/, 'pergunta', 1.4]];
export const modoDe = t => { for (const [re, m, s] of MODOS) if (re.test(t)) return [m, s]; return ['fala', 1.5]; };
export function gesticula(g, m, seg = 1.3) {
  const J = g.player; if (J.car || J.st !== 'foot' || J.swim || J.guia || J.colo || J.b.rag) return false; let t = 0; const s = Math.random(), sai = J.gesticula ? 0.12 : 0;
  J.gesticula = (b, dt) => {
    t += dt; if (t >= seg || J.speed > 1.2) { J.gesticula = null; maoLivre(b, 'D'); return; } const w = smooth(sai && 0, 0.22, t) * (1 - smooth(seg - 0.32, seg, t)), c = b.bones[4];
    if (m === 'sim') c.rotation.x += (0.06 + 0.13 * sin(t * 11)) * w; else if (m === 'nao') { c.rotation.y += 0.3 * sin(t * 9.5) * w; noCorpo(b, POSE.conversa, w * 0.35, g.time, s); } else if (m === 'ola') { /* de perto, um aceno curto à altura do ombro */ eixos(b); const q = sin(t * 13); c.rotation.x += 0.07 * w; poe(A, b, 0.3, -0.3 + 0.035 * q, 1.4); mao(b, 'D', A, w, F, D.copy(CIMA).addScaledVector(L, 0.3 * q), 0.4); }
    else if (m === 'briga') noCorpo(b, POSE.discute, w, g.time, s); else if (m === 'pergunta') { eixos(b); c.rotation.z += 0.09 * w; c.rotation.x -= 0.05 * w; poe(A, b, 0.36 + 0.03 * sin(t * 6), -0.25, 1.1 + 0.03 * sin(t * 5)); mao(b, 'D', A, w, P.copy(CIMA).addScaledVector(L, 0.25), D.copy(F).addScaledVector(L, -0.35), 0.35); }
    else { noCorpo(b, POSE.conversa, w * 0.95, g.time, s); c.rotation.x += 0.05 * sin(t * 6.5) * w; }
  }; return true;
}
// Se ninguém disser que gesto é: baixar-se quando a coisa está no chão, mexer-lhe quando está à altura das mãos
export const gestoDe = (g, q, seg) => gesto(g, q.y !== undefined && q.y > g.player.pos.y + 0.55 ? 'mexe' : 'apanha', { seg, alvo: q });

// ---------- Papel numa parede ----------
// Mão esquerda a segurar o canto de cima, direita a desenrolar e a alisar de cima para baixo. c: centro da folha; h: meia altura; u: 0 a 1, quanto já está colado
export function maosCola(b, w, c, h, u, t) { eixos(b); A.copy(c).addScaledVector(L, 0.2); A.y = c.y + h - 0.07; mao(b, 'E', A, w, F, D.copy(CIMA).addScaledVector(L, -0.25), 0.8); A.copy(c).addScaledVector(L, -0.06 + sin(t * 7) * 0.11); A.y = c.y + h - 0.06 - 2 * h * u; A.addScaledVector(F, -0.012); mao(b, 'D', A, w, F, D.copy(CIMA).addScaledVector(L, 0.7), 0.7); }
// As duas mãos nas beiras de uma folha que muda de sítio
export function maosFolha(b, w, c, l) { eixos(b); A.copy(c).addScaledVector(L, l); mao(b, 'E', A, w, P.copy(L).negate(), D.copy(F).addScaledVector(CIMA, 0.4), 0.7); A.copy(c).addScaledVector(L, -l); mao(b, 'D', A, w, P.copy(L), D.copy(F).addScaledVector(CIMA, 0.4), 0.7); }
