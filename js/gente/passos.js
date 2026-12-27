// Gente com um destino: segue uma lista de pontos e, no fim, faz o que lhe mandaram. Serve aos agentes das operações
// stop e a quem sai do carro depois de uma pancada.
import * as THREE from 'three';
import { anima, senta_se } from '../carros/embarque.js';
const { hypot, min, abs, atan2 } = Math, V = () => new THREE.Vector3(), t1 = V(), t2 = V();
// e.vai: pontos { x, z, r raio de chegada, v velocidade }; e.chegou: o que fazer no último; e.olhar: para onde olha quando está parado; e.posto: rumo de descanso
export function guia(e) {
  e.vai = []; e.ia = () => { const q = e.vai[0]; if (q) { const dx = q.x - e.pos.x, dz = q.z - e.pos.z, d = hypot(dx, dz); if (d < (q.r || 0.35)) { e.vai.shift(); if (!e.vai.length) { const f = e.chegou; e.chegou = null; f?.(); } return { tx: 0, tz: 0, sp: 0 }; } return { tx: dx, tz: dz, sp: min(q.v || 1.7, 0.5 + d * 1.3), k: 8 }; } const o = e.olhar; return { tx: 0, tz: 0, sp: 0, yaw: o ? atan2(o.x - e.pos.x, o.z - e.pos.z) : e.posto ?? e.yaw, k: 5 }; }; return e;
}
// Ao pé de uma porta. s: 1 o lado de quem conduz, -1 o outro
export const porta = (v, s = 1, folga = 0.6, z = 0.2, o = V()) => v.world(t1.set(s * (v.S.W / 2 + folga), 0, z), o);
// Dá a volta ao carro, abre a porta, senta-se e fecha. Se não conseguir lá chegar em nove segundos, entra na mesma
export function entra(g, e, v, s, f) {
  const W = v.S.W / 2 + 0.6, H = v.S.L / 2 + 0.7, l = v.local(e.pos, t2), de = l.x < 0 ? -1 : 1, P = (x, z) => { const p = v.world(t1.set(x, 0, z), V()); return { x: p.x, z: p.z, v: 2.2, r: 0.45 }; }; e.olhar = null; e.larga(); if (!e.ia || !e.vai) guia(e); e.vai = de === s || abs(l.z) > H ? [P(s * W, 0.2)] : [P(de * (W + 0.1), H), P(s * (W + 0.1), H), P(s * W, 0.2)];
  let feito = false; const fecha = () => { if (feito || e.gone) return; feito = true; const p = porta(v, s, 0.6, 0.2, t2); if (anima(v) && !v.driver && e._b && !e._b.rag && hypot(p.x - e.pos.x, p.z - e.pos.z) < 1.4) { senta_se(g, e, v, s, ok => { if (!ok && !e.gone) { e.keep = false; g.peds.volta(e); } f?.(); }); return; } g.audio.porta?.('carro'); g.peds.remove(e); f?.(); }; e.chegou = fecha; g.n.daqui(9, fecha);
}
