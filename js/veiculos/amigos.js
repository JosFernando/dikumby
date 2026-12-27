// Os amigos da rede em cima das coisas: quem conduz, quem vai à pendura, quem anda de kupapata, no catamarã ou de pára-quedas.
// Pela rede só passam o veículo e meia dúzia de números; os corpos sentam-se aqui, com as mesmas poses do jogador.
import * as THREE from 'three';
import { Body } from '../people.js';
import { clamp, damp, wrapAngle } from '../util.js';
import { V } from './base.js';
import { poeCapacete, tiraCapacete } from './duasrodas.js';
import { Montada } from './kupapata.js';
import { LUGAR } from './mar.js';
import { Vela } from './ar.js';

const BOLEIA = 128, hip = Math.hypot, nums = (v, k) => Array.isArray(v) && v.length >= k && v.every(x => typeof x === 'number' && isFinite(x)) ? v : null;
// Lugares do segundo passageiro em diante (o primeiro é v.pendura)
const MAIS = { heli: [[0.3, -1.29, -0.24], [-0.3, -1.29, -0.24]], chata: [[0.3, -0.33, -0.72], [0, -0.33, 0.55]], iate: [[0.55, 3.1, -2.88], [-0.55, 3.1, -2.88], [0.6, 0.93, -5.53], [-0.6, 0.93, -5.53]], catamara: [[-1.6, 1.36, -4.62], [1.95, 1.36, -5.72], [-1.9, 1.36, -6.82]] };

// A kupapata que leva um amigo não existe aqui: desenha-se uma igual por baixo dele
class Fantasma {
  constructor(g, K, a, cor) { const m = this.m = { cor, livre: true, para: 0, chama: false, sp: 0, lean: 0, yaw: a.yaw, pos: a.pos.clone(), fwd: V(), root: new THREE.Group(), b: null }; this.g = g; m.root.add(new THREE.Mesh(g.vida.geoMota[cor], g.M.prop)); g.scene.add(m.root); this.q = new Montada(K, m); this.b = new Body(g, 'p' + (cor * 5 + 2), 1); poeCapacete(g, this.b, '#1c1d1f'); }
  update(dt, a, B) { const m = this.m, y = a.yaw, w = wrapAngle(y - m.yaw) / Math.max(dt, 1e-3); m.fwd.set(Math.sin(y), 0, Math.cos(y)); m.pos.set(a.pos.x + m.fwd.x * 0.53, a.pos.y - 0.1, a.pos.z + m.fwd.z * 0.53); m.sp = damp(m.sp, Math.min(30, hip(a.vel.x, a.vel.z)), 5, dt); m.yaw = y; m.lean = damp(m.lean, clamp(-w * m.sp / 9.81, -0.5, 0.5), 5, dt); m.root.position.copy(m.pos); m.root.rotation.set(0, y, m.lean, 'YXZ'); this.q.update(dt); const vis = m.pos.distanceTo(this.g.camera.position) < 150; this.b.root.visible = B.root.visible = vis; if (vis) { this.q.f.senta(this.b, dt, false); this.q.f.senta(B, dt, true); } }
  tira() { tiraCapacete(this.b); this.b.dispose(); this.g.scene.remove(this.m.root); }
}

export class Amigos {
  constructor(g, M) {
    this.g = g; this.M = M; this.velas = new Map(); this.fant = new Map(); this.caps = new Map(); const n = g.n; (g.fx.extra ||= []).push(() => { for (const F of this.fant.values()) F.q.sombra(); });
    n.recebeDe('pq', (a, v) => { v = nums(v, 3); a.pq = v && [clamp(v[0] | 0, 0, 3), v[1], clamp(v[2], -1, 1)]; }); // pára-quedas: [estado, rumo, volta]
    n.recebeDe('kp', (a, v) => { v = nums(v, 1); a.kp = v && [clamp(v[0] | 0, 0, 2)]; }); // à pendura de uma kupapata: [cor]
    n.recebeDe('ct', (a, v) => { v = nums(v, 2); a.ct = v && [clamp(v[0] | 0, 0, 1), v[1] ? 1 : 0]; }); // a bordo do catamarã: [de que cais, já largou]
  }
  // O que os outros precisam de saber de mim (o pára-quedas diz-se a si próprio)
  update() { const n = this.g.n, K = this.M.kup.via, W = this.M.mar.via, C = this.M.mar.cat; n.poe('kp', K && K.st !== 'corta' && K.st !== 'sobe' ? [K.m.cor | 0] : null); n.poe('ct', W ? [C.k, C.st === 'vai' ? 1 : 0] : null); for (const a of this.g.rede.amigos?.values() || []) if (a.ct && a.e && !a.v) this.M.mar.segue(a.ct, a.pos, a.id < (this.g.rede.eu || '')); }
  depois(dt) {
    const g = this.g, A = g.rede.amigos; if (!A?.size && !this.velas.size && !this.fant.size && !this.caps.size) return; const eu = g.player.car; for (const v of g.meusV) v.nTras = 0; if (eu?.remoto && g.meusV.has(eu) && eu.senta) { eu.nTras = 1; const p = g.player; if (p.b.root.visible && p.cam.mode !== 2) eu.senta(p.b, dt, true); }
    for (const a of A.values()) {
      const e = a.e; if (!e) continue; let V = this.velas.get(a); if (a.pq?.[0] > 1 && !a.v && a.b) { if (!V) this.velas.set(a, V = new Vela(g)); V.ab = Math.min(1, (V.ab || 0) + dt); V.poe(a.pos.x, a.pos.y + 1.4, a.pos.z, a.pq[1], V.ab, a.pq[2]); } else if (V && V.murcha(dt, a.pos.y)) { V.tira(); this.velas.delete(a); }
      let F = this.fant.get(a); if (a.kp && !a.v && !(e.a & BOLEIA)) { if (!F) this.fant.set(a, F = new Fantasma(g, this.M.kup, a, a.kp[0])); const b = a.corpo(e); if (!b) continue; /* quem acabou de chegar ainda não tem corpo feito */ this.cap(a, b, '#e9e4d8'); F.update(dt, a, b); continue; } else if (F) { F.tira(); this.fant.delete(a); }
      if (a.ct && !a.v) { const B = this.M.mar.cat?.boat; if (B && hip(B.rp.x - a.pos.x, B.rp.z - a.pos.z) < 13) { this.poe(B, a, dt, LUGAR); continue; } }
      let v = a.v, tras = false; if (!v && e.a & BOLEIA) { tras = true; for (const u of g.meusV) if (u.nid === e.b && (u.remoto || u === eu)) { v = u; break; } } if (!v || v.removed || !v.senta || !g.meusV.has(v)) { this.cap(a, null); continue; }
      const i = tras ? v.nTras++ : -1; if (i > (MAIS[v.kind]?.length || 0) || v.dCam > 140) continue; this.poe(v, a, dt, i > 0 ? MAIS[v.kind][i - 1] : null, !tras);
    }
    for (const [a, V] of this.velas) if (!A.has(a.id)) { V.tira(); this.velas.delete(a); } for (const [a, F] of this.fant) if (!A.has(a.id)) { F.tira(); this.fant.delete(a); } for (const a of this.caps.keys()) if (!A.has(a.id)) this.cap(a, null);
  }
  poe(v, a, dt, lugar, guia = false) { const b = a.corpo(a.e); if (!b || b.rag) return; this.cap(a, v.S.capacete ? b : null, v.color); if (!lugar) { v.senta(b, dt, !guia); return; } const S = v.pendura; v.pendura = lugar; v.senta(b, dt, true); v.pendura = S; }
  // Capacete na cabeça de quem anda de mota; sai quando se apeia ou muda de figura
  cap(a, b, cor) { const o = this.caps.get(a); if (o === b || (!o && !b)) return; if (o) tiraCapacete(o); if (b) { poeCapacete(this.g, b, cor); this.caps.set(a, b); } else this.caps.delete(a); }
}
