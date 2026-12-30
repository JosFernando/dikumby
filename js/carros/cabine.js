// Vista de quem conduz: a câmara senta-se nos olhos de quem vai ao volante, dentro do carro a sério (painel, volante a rodar, mãos, pilares, retrovisor).
// Funciona em todos os carros com habitáculo feito; os outros ficam com a vista de cima do capô (js/player.js).
import * as THREE from 'three';
import { clamp, damp, smooth, wrapAngle } from '../util.js';
import { lugar } from './sentado.js';
import { carGeo } from '../carbody.js';
const V = () => new THREE.Vector3(), t1 = V(), t2 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qi = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), Y180 = new THREE.Quaternion(0, 1, 0, 0);

// A cabeça de quem joga não pode tapar a vista: encolhe só enquanto a câmara lá está dentro
export function comCabeca(p) { const b = p.semCab; if (!b) return; b.bones[4].scale.setScalar(1); p.semCab = null; }
export function saiCabine(p) { comCabeca(p); const o = p.cabV; if (o) { p.cabV = null; if (p.cam.ol?.oculto) p.b.root.visible = true; p.cam.ol = null; if (!o.removed) o.asp?.volante?.(null); } }

// Põe a câmara c no lugar de quem conduz v. Falso se este carro não tem habitáculo para mostrar
export function cabine(p, v, C, c, dt) {
  const b = p.b, L = v.boat || v.assento || v.leva || v.remoto || !v.asp || v.asp.n !== 0 || !b.sent || b.sent.v !== v || !b.root.visible && !C.ol?.oculto ? null : lugar(v, 0); if (!L?.vol) { saiCabine(p); return false; }
  if (p.cabV && p.cabV !== v) saiCabine(p); p.cabV = v; p.semCab = b; const cab = b.bones[4], tel = p.game.tel; cab.scale.setScalar(0.001);
  // Onde estão os olhos, no espaço do carro; o corpo balança nas curvas, a vista só um pouco
  b.root.updateMatrixWorld(true); cab.getWorldPosition(t1); qi.copy(v.rq).invert(); t1.sub(v.rp).applyQuaternion(qi); t1.y += 0.085; t1.z += 0.07 + clamp((v.S.rf ?? 9) - 0.3 - t1.z, 0, 0.13) /* um pouco para a frente do encosto: o tecto tapa menos */; if (v.S.capota) t1.y = Math.min(t1.y, (carGeo(v.kind, 0).userData.roof?.(v.S.rf) ?? 9) - 0.12); const O = C.ol; if (!O || O.v !== v) C.ol = { v, p: t1.clone(), y: 0, x: 0, st: 0 }; else { O.p.x = damp(O.p.x, t1.x, 6, dt); O.p.y = damp(O.p.y, t1.y, 6, dt); O.p.z = damp(O.p.z, t1.z, 6, dt); } const M = C.ol;
  // Para onde olha: para dentro da curva quando ninguém mexe na câmara; com o rato ou o dedo, para onde se quiser
  const st = v.wheels ? (v.wheels[0].steer + v.wheels[1].steer) / 2 : 0, livre = C.idle < 1.6 || C.trava, sp = v.speed, ly = livre ? clamp(wrapAngle(C.yaw - Math.atan2(v.fwd.x, v.fwd.z)), -2.5, 2.5) : clamp(st * lerpV(sp), -0.42, 0.42), lx = livre ? clamp(C.pitch - 0.14, -0.7, 0.9) : 0.035; M.y = damp(M.y, ly, livre ? 16 : 3.6, dt); M.x = damp(M.x, lx, livre ? 16 : 4, dt);
  /* a cabeça segura parte da inclinação do carro: o horizonte balança menos do que o tablier */ e1.setFromQuaternion(v.rq); e1.x *= 0.9; e1.z *= 0.65; q1.setFromEuler(e1); c.near = 0.09; /* ao olhar para o lado ou para trás, os olhos andam um pouco para a frente e o encosto não tapa */ t2.copy(M.p); const vira = smooth(0.9, 2.2, Math.abs(M.y)); t2.z += 0.14 * vira; t2.x -= Math.sign(M.y) * 0.05 * vira * Math.sign(L.x || 1); c.position.copy(t2).applyQuaternion(v.rq).add(v.rp);
  q2.setFromEuler(e1.set(-M.x, M.y, 0)); c.quaternion.copy(q1).multiply(Y180).multiply(q2); c.fov = damp(c.fov, (tel ? 60 : 66) + clamp(sp * 0.24, 0, 13) + (v.nitroOn ? 4 : 0), 5, dt);
  /* a olhar para trás, o tronco sem cabeça não pode aparecer */ M.oculto = Math.abs(M.y) > 1.35; b.root.visible = !M.oculto;
  v.asp.volante(-(b.sent.dl || 0) * 0.62); return true;
}
const lerpV = sp => 0.75 - 0.2 * smooth(8, 30, sp);
