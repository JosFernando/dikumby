// Levar mãos e pés ao sítio certo: punhos, pousa-pés, pedais, remos, alavancas.
// Chamar depois de b.pose(), no mesmo fotograma. Os alvos são pontos do mundo.
import * as THREE from 'three';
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
// joelho em radianos (+ abre para fora); pe = inclinação do pé em relação ao corpo (+ = biqueira para baixo)
export function perna(b, lado, alvo, joelho = 0.1, pe = 0) {
  const B = b.bones, i = lado > 0 ? 11 : 14; doisOssos(B, 0, i, i + 1, i + 2, alvo, 2.6, 0.02, -lado * joelho);
  // O pé fica paralelo ao veículo, qualquer que seja a dobra da perna
  B[i + 1].getWorldQuaternion(q2).invert(); b.root.getWorldQuaternion(q3); q.setFromAxisAngle(X, pe); B[i + 2].quaternion.copy(q2.multiply(q3).multiply(q));
}
// Roda a mão para os dedos fecharem à volta de um punho: x, y, z em radianos no referencial do antebraço
export function pega(b, lado, x = 0, y = 0, z = 0) { b.bones[lado > 0 ? 7 : 10].rotation.set(x, y * lado, z * lado); }
