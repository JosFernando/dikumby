// Primeira pessoa a pé. A câmara fica nos olhos do corpo verdadeiro: vêem-se os braços, a arma, as pernas e a sombra, e a arma acompanha a vista.
// ePrimeira(p) diz se o corpo se pode mostrar agora; nos olhos(p) guarda onde eles estão (js/player.js, depois da pose) e olha(p) põe lá a câmara.
import * as THREE from 'three';
import { clamp, damp, smooth, wrapAngle } from '../util.js';
const V = () => new THREE.Vector3(), t1 = V(), p0 = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), EX = new THREE.Vector3(1, 0, 0), CAD = [0, 1, 2, 3];
// Movimentos em que a cabeça anda às voltas: a vista fica direita e o corpo não se mostra
const VOLTAS = /^(ergue|rola|transpoe|trepa|puxado|projecta|solta|agarra|lanca)/;
export const ePrimeira = p => p.cam.mode === 2 && !p.car && p.st === 'foot' && !p.swim && !p.man && !p.emb && !p.guia && !p.colo?.anda && !p.sentado && !p.oculo && !p.agarrado && !p.danca && !(p.rolaT > 0) && !VOLTAS.test(p.b.acao?.nome || '');
// O que a arma precisa de saber: os olhos no espaço do corpo, a inclinação da vista, se está a apontar, e o atraso com que ela segue a vista
const novo = () => ({ o: new THREE.Vector3(0, 1.58, 0.14), pit: 0, mira: false, sy: 0, sx: 0, y: 0, x: 0, ok: false });
export function vista(p, dt) {
  const C = p.cam, o = C.olho ||= novo(); if (!ePrimeira(p)) { o.ok = false; return null; } if (!o.ok) { o.ok = true; o.y = C.yaw; o.x = C.pitch; o.sy = o.sx = 0; } const d = Math.max(dt, 1e-3);
  o.sy = damp(o.sy, clamp(wrapAngle(C.yaw - o.y) / d, -5, 5), 9, dt); o.sx = damp(o.sx, clamp((C.pitch - o.x) / d, -4, 4), 9, dt); o.y = C.yaw; o.x = C.pitch; o.pit = -C.pitch; o.mira = !!p.game.input.aim; return o;
}
// Depois da pose: a cabeça olha para onde a câmara olha (a sombra também) e tomam-se os olhos, amaciados
export function olhos(p, o, dt) {
  const b = p.b.bones; p0.set(0, 0, 0); q0.identity(); for (const i of CAD) { p0.add(t1.copy(b[i].position).applyQuaternion(q0)); q0.multiply(b[i].quaternion); } p0.add(t1.copy(b[4].position).applyQuaternion(q0)); q1.setFromAxisAngle(EX, clamp(-o.pit, -0.7, 0.85)); b[4].quaternion.copy(q0.invert().multiply(q1)); const s = Math.sin(clamp(-o.pit, -0.8, 1.1));
  const x = clamp(p0.x * 0.6, -0.05, 0.05), y = Math.max(0.6, p0.y + 0.085 - Math.max(0, s) * 0.03), z = clamp(p0.z + 0.135, 0.1, 0.25) + Math.max(0, s) * 0.05; if (!o.ja) { o.ja = true; o.o.set(x, y, z); } else { o.o.x = damp(o.o.x, x, 7, dt); o.o.y = damp(o.o.y, y, 13, dt); o.o.z = damp(o.o.z, z, 8, dt); }
}
// A câmara nos olhos. Sem corpo para mostrar (a nadar, a rolar, a trepar), fica à altura de sempre
export function olha(p, C, c, dt) {
  const g = p.game, on = ePrimeira(p), o = C.olho ||= novo(), L = p.luta, r = p.b.root, sc = r.scale.x || 1, F = !C.trava && !g.menuOpen && C.idle > 0.4 ? L?.foco || g.n?.falando?.foco : null; if (F) { const d = wrapAngle(Math.atan2(F.x - p.pos.x, F.z - p.pos.z) - C.yaw); if (Math.abs(d) > 0.06) C.yaw += d * (1 - Math.exp(-4 * dt)); }
  C.pitch = clamp(C.pitch, -1.15, 1.12); if (!on) { o.ja = true; r.visible = false; o.o.x = damp(o.o.x, 0, 8, dt); o.o.y = damp(o.o.y, C.h, 12, dt); o.o.z = damp(o.o.z, 0.04, 8, dt); } else if (L?.mira === undefined) { p.yaw = C.yaw; r.rotation.y = C.yaw; }
  const s = Math.sin(C.yaw), k = Math.cos(C.yaw), cp = Math.cos(C.pitch), O = o.o; c.near = 0.075; c.position.set(p.pos.x + (O.x * k + O.z * s) * sc, p.pos.y + O.y * sc, p.pos.z + (-O.x * s + O.z * k) * sc); c.lookAt(t1.set(c.position.x + s * cp, c.position.y - Math.sin(C.pitch), c.position.z + k * cp));
  const an = on ? p.b.a.amp * (p.b.a.air > 0.3 ? 0 : 1) * (g.input.aim ? 0.35 : 1) : 0; /* o balanço de quem anda: um nada para os lados */ if (an > 0.02) c.rotateZ(Math.sin(p.b.ph) * 0.0045 * an); c.fov = damp(c.fov, p.zoomA || (g.tel ? 62 : 68) + 5 * smooth(4.6, 7.2, p.speed), p.zoomA || C.oc ? 13 : 7, dt); C.oc = false;
  /* quem voltar para trás do ombro sai devagar de dentro da cabeça */ (C.t ||= new THREE.Vector3()).copy(c.position); C.d = 0.3; C.sh = 0; C.real = 9; C.vx = C.vz = C.vai = C.st = 0; C.enc = 1; C.tv = null; C.kw = 0;
}
