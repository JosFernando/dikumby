// Mãos levadas a um ponto do mundo depois de a pose estar feita: festas a um cão, dar a pata, encostar a palma a uma porta.
// Resolve ombro, cotovelo e pulso no espaço da raiz do corpo (+X esquerda, +Y cima, +Z frente), sem mexer no tronco.
import * as THREE from 'three';
import { clamp } from '../util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), EX = V(1, 0, 0), S = V(), T = V(), U = V(), N = V(), E = V(), F = V(), X = V(), Y = V(), Z = V(), t = V(), P = V(), D = V(), T0 = V(), R = Q(), qi = Q(), qB = Q(), qC = Q(), qM = Q(), q = Q(), IDENT = Q(), M = new THREE.Matrix4();
const base = (o, x, y, z) => o.setFromRotationMatrix(M.makeBasis(x, y, z));

// Folga do braço na última chamada de mao(): quantos metros sobram até ficar hirto (negativo: não chega)
export const braco = { folga: 0 };
// lado: 'E' ou 'D'. alvo: onde assenta a palma. w: 0 a 1. palma: para onde a palma olha. dedos: para onde os dedos apontam (os três no mundo).
// certo: conta com os ossos do braço, que não são direitos, e a palma fica mesmo no alvo; sem isto fica uns cinco centímetros acima e para fora (os gestos
// antigos estão afinados à vista com essa folga). Devolve quanto falta para lá chegar, em metros
export function mao(b, lado, alvo, w, palma, dedos, abre = 0.55, certo = false) {
  if (!(w >= 0.004) || b.rag) return 0; const o = b.bones, i = lado === 'E' ? 5 : 8, s = i === 5 ? 1 : -1, r = b.root, sc = r.scale.x, A = o[i].position; qi.copy(r.quaternion).invert(); S.set(0, 0, 0); R.identity(); for (let k = 0; k < 3; k++) { S.add(t.copy(o[k].position).applyQuaternion(R)); R.multiply(o[k].quaternion); } S.add(t.copy(A).applyQuaternion(R));
  // Mão: os dedos seguem −Y do osso, a palma olha para o lado do corpo
  T.copy(alvo).sub(r.position).applyQuaternion(qi).divideScalar(sc); P.copy(palma).applyQuaternion(qi).normalize(); D.copy(dedos).applyQuaternion(qi); D.addScaledVector(P, -D.dot(P)); if (D.lengthSq() < 1e-5) D.set(0, 0, 1); D.normalize(); Y.copy(D).negate(); X.copy(P).multiplyScalar(-s); Z.crossVectors(X, Y); base(qM, X, Y, Z); T.addScaledVector(D, -0.082).addScaledVector(P, -0.02);
  const a = o[i + 1].position.length(), c = o[i + 2].position.length(), passa = T.distanceTo(S) - a - c + 0.003, falta = Math.max(0, passa); braco.folga = -passa * sc; if (certo) { if (falta) T.sub(S).setLength(a + c - 0.003).add(S); T0.copy(T); } for (let k = 0; ; k++) { U.copy(T).sub(S); const l0 = U.length(), L = clamp(l0, Math.abs(a - c) + 0.03, a + c - 0.003); U.divideScalar(l0 || 1); N.set(s * abre, -0.5, -0.42); N.addScaledVector(U, -N.dot(U)).normalize(); const co = clamp((a * a + L * L - c * c) / (2 * a * L), -1, 1), si = Math.sqrt(1 - co * co); E.copy(U).multiplyScalar(co).addScaledVector(N, si); F.copy(U).multiplyScalar(L).addScaledVector(E, -a).normalize();
  Y.copy(E).negate(); Z.copy(F).addScaledVector(Y, -F.dot(Y)); if (Z.lengthSq() < 1e-6) Z.copy(N).negate(); Z.normalize(); X.crossVectors(Y, Z); base(qB, X, Y, Z); qC.setFromAxisAngle(EX, -Math.acos(clamp(E.dot(F), -1, 1)));
    if (!certo || k > 2) break; t.copy(o[i + 2].position).applyQuaternion(qC).add(o[i + 1].position).applyQuaternion(qB).add(S); T.add(T0).sub(t); }
  // Pulso: nunca dobra mais do que um pulso
  q.copy(qB).multiply(qC).invert().multiply(qM); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const g = 2 * Math.acos(Math.min(1, q.w)); if (g > 1.25) q.slerp(IDENT, 1 - 1.25 / g); R.invert().multiply(qB); if (R.dot(o[i].quaternion) < 0) R.set(-R.x, -R.y, -R.z, -R.w);
  /* um alvo sem número (NaN) ficava para sempre no osso e o antebraço deixava de se ver: aqui não passa, e o que já lá estiver sai */ const x = R.x + R.w + qC.x + q.x + q.w; if (x !== x) return 0; for (let k = 0; k < 2; k++) if (o[i + k].quaternion.w !== o[i + k].quaternion.w) o[i + k].quaternion.identity();
  o[i].quaternion.slerp(R, w); o[i + 1].quaternion.slerp(qC, w); o[i + 2].quaternion.copy(IDENT).slerp(q, w); return falta * sc;
}
// Puxa um ponto do mundo para dentro do que a mão alcança (quem traz ferramenta desenha-a aí, e ela nunca fica solta no ar)
export function aoAlcance(b, lado, p, folga = 0.03) {
  const o = b.bones, i = lado === 'E' ? 5 : 8, r = b.root, sc = r.scale.x; S.set(0, 0, 0); R.identity(); for (let k = 0; k < 3; k++) { S.add(t.copy(o[k].position).applyQuaternion(R)); R.multiply(o[k].quaternion); } S.add(t.copy(o[i].position).applyQuaternion(R)).multiplyScalar(sc).applyQuaternion(r.quaternion).add(r.position);
  const m = (o[i + 1].position.length() + o[i + 2].position.length() + 0.05) * sc - folga, d = p.distanceTo(S); if (d > m) p.sub(S).multiplyScalar(m / d).add(S); return d - m;
}
// O mesmo, mas quem chega ao alvo é a ponta do indicador (medida na malha: 6,5 cm à frente da palma, a dobrar para dentro): molhar o dedo, tocar num botão
const p0 = V(), p1 = V(), p2 = V();
export function dedo(b, lado, alvo, w, palma, dedos, abre) { p1.copy(palma).normalize(); p2.copy(dedos).addScaledVector(p1, -dedos.dot(p1)).normalize(); p0.crossVectors(p2, p1).multiplyScalar(lado === 'E' ? -1 : 1); p0.multiplyScalar(0.032).addScaledVector(p2, 0.065).addScaledVector(p1, 0.036).multiplyScalar(-b.root.scale.x).add(alvo); return mao(b, lado, p0, w, p1, p2, abre); }
export const PONTA = V(0.056, -0.146, 0.032);
// Mãos que assentam no próprio corpo, com as medidas de cada um: 1 anca, 2 bolso da frente, 3 cabelo, 4 óculos, 5 por baixo da lente da máquina que a mão direita segura, 6 em cima da coxa de quem está sentado,
// 7 a 10 a outra borda do que a mão direita segura para ler (livro, folha pequena, jornal aberto, jornal dobrado), 11 nuca, 12 cimo da cabeça.
// o: osso de referência (c: caminho de ossos até ele, quando não é do tronco); p, palma e dedos no espaço dele, para o lado esquerdo (o direito é o espelho)
const SITIOS = [null, { o: 0, p: [0.177, 0.106, -0.042], palma: [-1, -0.2, 0.02], dedos: [-0.14, -0.42, 0.9], abre: 2.1 }, { o: 0, p: [0.126, 0.004, 0.056], palma: [-0.8, 0, -0.6], dedos: [-0.14, -0.98, 0.14], abre: 1.1 },
  { o: 4, p: [0.1, 0.128, -0.012], palma: [-0.92, -0.22, 0.1], dedos: [-0.22, 0.86, -0.46], abre: 1.5 }, { o: 4, p: [0.088, 0.086, 0.07], palma: [-0.8, 0, -0.6], dedos: [-0.42, 0.82, 0.38], abre: 0.8 }, { o: 10, c: [0, 1, 2, 8, 9, 10], p: [0.062, -0.0677, -0.035], palma: [0, -1, 0.05], dedos: [-0.35, -0.148, -0.92], abre: 0.35 },
  { o: 11, c: [0, 11], d: [0, 14], p: [-0.012, -0.27, 0.088], palma: [0.06, 0.05, -1], dedos: [-0.16, -1, 0.04], abre: 0.7 }, ...[0.36, 0.1, 0.42, 0.2].map(L => ({ o: 10, c: [0, 1, 2, 8, 9, 10], p: [L - 0.02, -0.082, 0], palma: [-1, 0, 0], dedos: [0, -1, 0], abre: 0.5 })),
  { o: 4, p: [0.062, 0.085, -0.115], palma: [-0.4, 0.05, 0.9], dedos: [-0.9, 0.35, -0.3], abre: 1.7 }, { o: 4, p: [0.055, 0.2, 0.0], palma: [-0.42, -0.9, 0.05], dedos: [-0.35, 0.1, -0.93], abre: 1 }], TRONCO = [0, 1, 2, 3, 4], H = V(), HQ = Q(), HP = V(), HN = V(), HD = V();
export function noSitio(b, lado, onde, w) {
  const S = SITIOS[onde]; if (!S || w < 0.004 || b.rag) return; const o = b.bones, r = b.root, s = lado === 'E' ? 1 : -1, larg = S.c ? 0 : max0((b.J?.[5]?.[0] ?? 0.172) - 0.172) * (S.o ? 0.1 : 0.6), c = (s < 0 && S.d) || S.c || TRONCO; H.set(0, 0, 0); HQ.identity(); for (const k of c) { H.add(HP.copy(o[k].position).applyQuaternion(HQ)); HQ.multiply(o[k].quaternion); if (k === S.o) break; }
  const roda = (v, a) => v.set(s * a[0], a[1], a[2]).applyQuaternion(HQ); roda(HP, S.p); HP.addScaledVector(HN.set(s, 0, 0).applyQuaternion(HQ), larg).add(H).multiplyScalar(r.scale.x).applyQuaternion(r.quaternion).add(r.position); roda(HN, S.palma).applyQuaternion(r.quaternion); roda(HD, S.dedos).applyQuaternion(r.quaternion); mao(b, lado, HP, w, HN, HD, S.abre);
}
const max0 = x => x > 0 ? x : 0;
export const maoLivre = (b, lado) => b.bones[lado === 'E' ? 7 : 10].quaternion.identity();
