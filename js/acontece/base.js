// O que é igual em vários acontecimentos: quem mais lá está, se se pode mexer nas coisas agora, um ponto na rua que dá o mesmo em todos os
// aparelhos, e as frases que se dizem a quem está a jogar. Cada acontecimento guarda os seus pontos em s.
import { cifra } from '../comum.js';

const { hypot, floor } = Math;
export class Base {
  constructor(M, e, o) { this.M = M; this.g = M.g; this.e = e; this.h = cifra(e.i); this.s = o?.s | 0; this.cedo = true; this.dentro = this.s > 0; }
  // Segundos desde que começou
  get seg() { return (this.g.comum.agora - this.e.t0) / 1000; }
  // Os outros que estão nisto
  outros() { const L = [], c = this.M.cod; for (const a of this.g.rede.amigos.values()) if (a.ev?.[0] === c) L.push(a); return L; }
  // Está-se na rua, acordado e sem nada a meio?
  get solto() { const g = this.g; return !g.n.dentro && !g.dying && !g.cut && g.player.st !== 'rag' && g.state === 'play'; }
  get onde() { const p = this.g.player; return p.car ? p.car.pos : p.pos; }
  // Carregou em «Ir já para lá», marcou no mapa ou disse que sim: está a jogar
  entra() { this.dentro = true; }
  diz(txt, k) { const g = this.g; if (!txt || g.state !== 'play' || g.cut) return; if (g.avisos?.poe && !k) g.avisos.poe({ txt, gr: 'ev:' + this.e.k }); else g.hud.toast(txt, k); }
  // Um clarão de papelinhos à volta de um ponto
  confete(P, n = 40) { const g = this.g, C = [[1, 0.45, 0.1], [1, 0.85, 0.3], [0.2, 0.8, 0.75], [0.95, 0.95, 0.9]]; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = 2 + Math.random() * 4, c = C[i % 4]; g.fx.spark.add({ x: P.x, y: P.y + 1.8, z: P.z, vx: Math.sin(a) * s, vy: 4 + Math.random() * 4, vz: Math.cos(a) * s, l: 1.3 + Math.random(), s0: 0.22, s1: 0.1, r: c[0], g: c[1], b: c[2], a: 0.95, grav: 5, drag: 1.1 }); } }
  // Uma luz em pé, para se ver de longe
  luz(cor, x, y, z, r = 1, h = 9) { const m = this.g.missions.makeMarker(cor); m.position.set(x, y, z); m.scale.set(r, h, r); m.visible = true; return m; }
  apaga(m) { if (!m) return null; m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); return null; }
  get resta() { return this.e.t1; }
  get premio() { return this.e.kz; }
  tira() {}
}
// O meio de uma rua, com o rumo e a largura dela; nada se o troço for curto
export const meioDaRua = (c, q) => { const P = q.pts, n = P.length; if (n < 2) return null; const i = floor((n - 1) / 2), a = P[i], b = P[i + 1], l = hypot(b[0] - a[0], b[2] - a[2]); if (l < 0.5) return null; const x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2; return { x, z, y: c.ground(x, z), dx: (b[0] - a[0]) / l, dz: (b[2] - a[2]) / l, hw: q.hw }; };
// Quem ganha um empate entre dois aparelhos: o mesmo para todos
export const chapa = id => cifra(String(id ?? 'eu')) % 999983;
