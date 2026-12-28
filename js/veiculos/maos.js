// Levar mãos e pés ao sítio certo: punhos, pousa-pés, pedais, remos, alavancas.
// Chamar depois de b.pose(), no mesmo fotograma. Os alvos são pontos do mundo.
import * as THREE from 'three';
import { mao, braco as dobra } from '../gente/maos.js';
import { clamp } from '../util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), a = V(), u = V(), f = V(), w = V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();

// Dois ossos (i, j) com a ponta em k, dobrados à volta de x. e0 é a dobra máxima e e1 a mínima
function doisOssos(B, pai, i, j, k, alvo, e0, e1, giro) {
  B[pai].worldToLocal(a.copy(alvo)).sub(B[i].position); u.copy(B[j].position); f.copy(B[k].position); const d = a.length(); if (!(d > 0.01)) return; let e = 0;
  for (let n = 0; n < 11; n++) { e = (e0 + e1) / 2; if (w.copy(f).applyAxisAngle(X, e).add(u).length() < d) e0 = e; else e1 = e; }
  w.normalize(); a.normalize(); q.setFromUnitVectors(w, a); q2.setFromAxisAngle(a, giro); B[i].quaternion.copy(q2.multiply(q)); B[j].rotation.set(e, 0, 0); B[i].updateWorldMatrix(false, true);
}
// A raiz tem de estar já no sítio: actualiza as matrizes uma vez e depois chamar braco/perna quantas vezes for preciso
export const prepara = b => { b.root.updateMatrixWorld(true); };
// lado: 1 = esquerdo, -1 = direito; cotovelo em radianos (+ abre para fora)
export function braco(b, lado, alvo, cotovelo = 0.25) { const B = b.bones; lado > 0 ? doisOssos(B, 2, 5, 6, 7, alvo, -2.7, -0.02, lado * cotovelo) : doisOssos(B, 2, 8, 9, 10, alvo, -2.7, -0.02, lado * cotovelo); }
// Agarra um punho: o pulso fica atrás e um pouco acima do ponto, para a palma assentar nele
const om = V(), alv = V();
export function agarra(b, lado, ponto, cotovelo = 0.25, recuo = 0.075, alto = 0.03) { b.bones[lado > 0 ? 5 : 8].getWorldPosition(om); alv.copy(om).sub(ponto).normalize().multiplyScalar(recuo).add(ponto); alv.y += alto; braco(b, lado, alv, cotovelo); }
// De punho fechado à volta de um tubo atravessado (guiador, volante, cana): a palma assenta nele e o pulso segue o antebraço.
// q é a rotação do que se agarra; cai = quanto os dedos descem para a frente, em radianos; vira = quanto apontam para dentro
const eP = V(), eD = V(), eA = V();
export function empunha(b, lado, ponto, q, cai = 0.35, vira = 0.12, abre = 0.7, w = 1) { const c = Math.cos(cai), s = Math.sin(cai); eP.set(0, -c, -s).applyQuaternion(q); eD.set(-lado * vira, -s, c).normalize().applyQuaternion(q); mao(b, lado > 0 ? 'E' : 'D', eA.copy(ponto).addScaledVector(eP, -0.012).addScaledVector(eD, 0.012), w, eP, eD, abre, true); }
// O mesmo para qualquer tubo: palma e dedos dizem-se no referencial q, [x, y, z]. O tubo fica atravessado na palma
export function aperta(b, lado, ponto, q, px, py, pz, dx, dy, dz, abre = 0.6, w = 1) { eP.set(px, py, pz).normalize().applyQuaternion(q); eD.set(dx, dy, dz).applyQuaternion(q); eD.addScaledVector(eP, -eD.dot(eP)).normalize(); return mao(b, lado > 0 ? 'E' : 'D', eA.copy(ponto).addScaledVector(eP, -0.012).addScaledVector(eD, 0.012), w, eP, eD, abre, true); }
// Punho em pé (manche, cabo do remo): palma para dentro, polegar para cima
export const aoAlto = (b, lado, ponto, q, abre = 0.5) => aperta(b, lado, ponto, q, -lado, 0, 0.12, lado * 0.12, -0.12, 1, abre);
// Aro de um volante no ângulo a (0 = lado esquerdo, a subir), inclinado inc: a mão vem de fora e os dedos dão a volta por trás
export function noAro(b, lado, ponto, q, a, inc, k = 0, abre = 0.5) { const ca = Math.cos(a), sa = Math.sin(a), ci = Math.cos(inc), si = Math.sin(inc), m = 1 - k; return aperta(b, lado, ponto, q, -0.94 * ca * m, (-0.94 * sa * ci - 0.34 * si) * m - k, (-0.94 * sa * si + 0.34 * ci) * m, 0.34 * ca * m, (0.34 * sa * ci - 0.94 * si) * m - 0.3 * k, (0.34 * sa * si + 0.94 * ci) * m + k, abre); }
// Quanto o tronco se tem de inclinar (radianos) para os dois braços chegarem sem ficarem hirtos: pôr al na pose, levar as mãos ao sítio, juntar as folgas (junta) e guardar o que
// inclina() devolve para o fotograma seguinte
let pior = 9; export const junta = () => { pior = Math.min(pior, dobra.folga); };
export function inclina(al, max = 0.5) { const f = pior; pior = 9; return f > 8 ? al : clamp(al - clamp(f - 0.022, -0.25, 0.08) * 1.2, 0, max); }
// De mãos na cintura de quem vai à frente: palmas para dentro, dedos para a frente
export function cintura(b, lado, ponto, q, w = 1) { eP.set(-lado, 0, -0.12).applyQuaternion(q); eD.set(-lado * 0.3, -0.16, 0.94).normalize().applyQuaternion(q); mao(b, lado > 0 ? 'E' : 'D', ponto, w, eP, eD, 0.5, true); }
// joelho em radianos (+ abre para fora); pe = inclinação do pé em relação ao corpo (+ = biqueira para baixo)
export function perna(b, lado, alvo, joelho = 0.1, pe = 0) {
  const B = b.bones, i = lado > 0 ? 11 : 14; doisOssos(B, 0, i, i + 1, i + 2, alvo, 2.6, 0.02, -lado * joelho);
  // O pé fica paralelo ao veículo, qualquer que seja a dobra da perna
  B[i + 1].getWorldQuaternion(q2).invert(); b.root.getWorldQuaternion(q3); q.setFromAxisAngle(X, pe); B[i + 2].quaternion.copy(q2.multiply(q3).multiply(q));
}
// Roda a mão para os dedos fecharem à volta de um punho: x, y, z em radianos no referencial do antebraço
export function pega(b, lado, x = 0, y = 0, z = 0) { b.bones[lado > 0 ? 7 : 10].rotation.set(x, y * lado, z * lado); }
