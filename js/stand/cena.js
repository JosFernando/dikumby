// A entrega do carro: laço à medida, papelinhos, conferir a viatura, a chave a passar de mão e as voltas da câmara.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { lerp, clamp, smooth } from '../util.js';
import { Guia } from '../gente/guia.js';
import { POSE } from '../gente/poses.js';
import { objecto } from '../gente/aderecos.js';
import { mao, maoLivre } from '../gente/maos.js';
const { sin, cos, max, min, PI, atan2 } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);

// ---------- Laço ----------
const linha = (L, z) => { for (let i = 1; i < L.length; i++) if (z <= L[i][0]) { const a = L[i - 1], b = L[i]; return lerp(a[1], b[1], clamp((z - a[0]) / (b[0] - a[0] || 1), 0, 1)); } return L[L.length - 1][1]; };
// Altura da chapa a meio do carro, no ponto z
export function topo(S, z) { const d = S.deck?.length ? linha(S.deck, z) : 0, R = S.roof; return max(d, R?.length && z >= R[0][0] && z <= R[R.length - 1][0] ? linha(R, z) : 0) || S.H; }
// Fita: pontos seguidos e a direcção da largura; vê-se dos dois lados
function fita(g, P, W, k) { const uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], A = a.map((v, j) => v - W[j]), B = a.map((v, j) => v + W[j]), C = b.map((v, j) => v + W[j]), D = b.map((v, j) => v - W[j]), e = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = V(...W).cross(e).normalize(), N = [n.x, n.y, n.z]; g.quad(A, B, C, D, N, uv, k); g.quad(D, C, B, A, N.map(v => -v), uv, k); } }
export function laco(g, v, cor = '#c81e24') {
  const S = v.S, b = new GB(), k = col(cor), esc = k.map(q => q * 0.72), zc = S.roof?.length ? ((S.rr ?? S.roof[0][0]) + (S.rf ?? S.roof[S.roof.length - 1][0])) / 2 : S.zf * 0.5, h = topo(S, zc) + 0.02, w = S.W / 2 + 0.018, cinta = min(h * 0.6, 1.05), L = 0.085;
  fita(b, [[w, 0.26, zc], [w, cinta, zc], [S.W * 0.4, h - 0.09, zc], [S.W * 0.3, h, zc], [-S.W * 0.3, h, zc], [-S.W * 0.4, h - 0.09, zc], [-w, cinta, zc], [-w, 0.26, zc]], [0, 0, L], k); if (S.deck?.length && S.roof?.length) { const f = S.L / 2 - 0.05, P = []; for (let i = 0; i <= 16; i++) { const z = lerp(f, zc, i / 16); P.push([0, topo(S, z) + 0.026 + 0.012 * sin(i / 16 * PI), z]); } fita(b, P, [L, 0, 0], k); }
  // Duas laçadas, o nó e as pontas
  for (const s of [-1, 1]) { const P = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI * 2; P.push([s * (0.03 + 0.4 * (1 - cos(a)) / 2), h + 0.04 + 0.15 * sin(a) * (0.5 + 0.5 * (1 - cos(a)) / 2) + 0.1 * (1 - cos(a)) / 2, zc]); } fita(b, P, [0, 0, 0.09], k); fita(b, [[0, h + 0.05, zc], [s * 0.16, h + 0.035, zc + 0.17], [s * 0.27, h + 0.03, zc + 0.36]], [0.07, 0, -0.03 * s], esc); } b.sphere(0, h + 0.06, zc, 0.075, 0.07, 0.085, k, null, 10, 8);
  const m = new THREE.Mesh(b.build(), g.M.prop); m.castShadow = true; m.name = 'laco'; m.tira = () => { m.removeFromParent(); m.geometry.dispose(); }; v.mesh.add(m); return m;
}
export function papelinhos(g, p, n = 70) { const C = [[1, 0.36, 0.13], [0.98, 0.84, 0.28], [0.21, 0.77, 0.85], [0.95, 0.94, 0.9], [0.85, 0.14, 0.2]]; for (let i = 0; i < n; i++) { const c = C[i % 5]; g.fx.smoke.add({ x: p.x + rnd(-1.9, 1.9), y: p.y + rnd(1.9, 3), z: p.z + rnd(-1.9, 1.9), vx: rnd(-1.6, 1.6), vy: rnd(0.8, 3.4), vz: rnd(-1.6, 1.6), l: rnd(2.4, 4), s0: 0.055, s1: 0.055, r: c[0], g: c[1], b: c[2], a: 1, grav: 2.3, drag: 1.7, floor: p.y + 0.02 }); } }

// ---------- Cena ----------
// Onde está a mão direita: H o pulso, D para onde apontam os dedos, N1 para onde olha a palma
const H = V(), D = V(), N1 = V(), X1 = V(), K1 = V(), Q1 = new THREE.Quaternion(), M1 = new THREE.Matrix4(), E1 = new THREE.Euler();
const naMao = b => { const o = b.bones[10]; o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; H.set(e[12], e[13], e[14]); D.set(-e[4], -e[5], -e[6]).normalize(); N1.set(e[0], e[1], e[2]).normalize(); };
// Uma sequência de planos com o carro. P(x, y, z): ponto do mundo nas medidas do carro (x+ é o lado do volante, z+ a frente).
// Quem usa: comeca(); escuro(f); poe(); confere(…); chave(…); e fecha() sempre, também quando corre mal
export class Cena {
  constructor(st, v, e) { this.st = st; this.g = st.g; this.v = v; this.e = e; this.mede(); }
  mede() { const v = this.v; this.y = this.g.city.ground(v.pos.x, v.pos.z); this.yaw = atan2(v.fwd.x, v.fwd.z); this.w = v.S.W / 2 + 0.92; }
  P(x, y, z) { const s = sin(this.yaw), c = cos(this.yaw), v = this.v; return V(v.pos.x + c * x + s * z, this.y + y, v.pos.z - s * x + c * z); }
  comeca() { const g = this.g; g.n.fechaTudo(); this.on = true; this.st.cena = this; g.cut = true; g.hud.say(); this.q = new Guia(g); return this; }
  // Escurece, faz a mudança e volta a abrir
  async escuro(f, seg = 0.42) { const g = this.g; g.fade(1); await this.dorme(seg); await f?.(); await this.dorme(0.1); g.fade(0); await this.dorme(0.3); }
  // Quem recebe e quem entrega, um virado para o outro, ao pé da porta do condutor
  poe() {
    const g = this.g, J = g.player, e = this.e; this.mede(); const a = this.P(this.w, 0, -0.42), b = this.P(this.w, 0, 0.9); if (J.car) J.exit(); J.place(a.x, this.y + 0.04, a.z, this.yaw); if (!this.q.on) this.q.liga(); this.q.yaw = this.yaw; if (e && !e.gone) { e.pos.set(b.x, this.y, b.z); e.st = 'idle'; e.t = 0; e.wt = 1e9; e.larga(); this.olhar = e.yaw = this.yaw + PI; }
    this.plano([this.w + 2.5, 1.62, 0.6], [this.w * 0.8, 1.16, 0.24], 40, 0.02);
  }
  // de, para: pontos nas medidas do carro; f(p, a, t) mexe a câmara com o tempo
  plano(de, para, fov = 45, dura = 0.9, f) { this.olha(this.P(...de), this.P(...para), fov, dura, f); }
  olha(B, A, fov, dura, f) { if (!this.on) return; let t = 0; this.st.olho.usa((p, a, dt) => { t += dt; p.copy(B); a.copy(A); f?.(p, a, t); return fov; }, this.st, dura); }
  // Segundos do jogo; com salta, E, Enter, Espaço ou um toque passam à frente
  dorme(seg, salta) { const g = this.g, t0 = g.time; return new Promise(ok => { if (!this.on) { ok(); return; } this.esp?.ok(); this.esp = { ok, f: () => g.time - t0 >= seg || (salta && g.time - t0 > 0.45 && g.input.pressed('KeyE', 'Enter', 'Space', 'M0')) }; }); }
  async diz(quem, txt, seg) { if (!this.on) return; const g = this.g, G = g.hud.leg, L = g.hud.say(quem, txt, seg); do await this.dorme(L.fim - g.time, true); while (this.on && g.time < L.fim && G.vira()); G.tira(L); }
  // Três paragens: matrícula, pneus, mala
  async confere(quem, falas) {
    const v = this.v, S = v.S, L = S.L / 2; this.plano([0.75, 1.05, -L - 2], [0, 0.72, -L], 38); await this.diz(quem, falas[0]); this.plano([S.W / 2 + 1.75, 0.72, S.zf + 0.95], [S.W / 2, 0.36, S.zf], 40); await this.diz(quem, falas[1]);
    v.porta('mala', 5.5, 1); this.plano([-1.15, 1.95, -L - 1.75], [0, 0.85, -L + 0.45], 46); await this.diz(quem, falas[2]); this.plano([this.w + 2.5, 1.62, 0.6], [this.w * 0.8, 1.16, 0.24], 40, 0.8);
  }
  // A chave: quem entrega estende o braço, quem recebe também, e ela muda de mão
  async chave(quem, fala, festa) {
    const g = this.g, S = this.v.S, w = this.w, J = g.player, e = this.e, M = this.P(w + 0.02, 1.09, 0.25), F = V(sin(this.yaw), 0, cos(this.yaw)), T = F.clone().negate(), baixo = V(0, -1, 0), cima = V(0, 1, 0), N = M.clone().addScaledVector(baixo, 0.045), k = this.k = objecto(g, 'chavecarro'), t0 = g.time, D0 = this.P(w + 0.95, 1.34, 0.62); let dono = 0, solta = false, eu = 0; k.scale.setScalar(1.45); k.visible = false; g.scene.add(k);
    this.plano([w + 2.35, 1.5, 0.95], [w * 0.92, 1.14, 0.22], 36, 0.8, (p, a, t) => { const q = smooth(0.7, 1.7, t) * (1 - smooth(2.75, 3.5, t)); p.addScaledVector(F, -min(t, 6) * 0.07).lerp(D0, q); a.lerp(M, q); });
    this.passo = () => {
      const t = g.time - t0, b = e && !e.gone ? e._b : null, W = smooth(0.5, 1.15, t) * (1 - smooth(2.5, 3, t)); eu = smooth(1.05, 1.75, t) * (1 - smooth(2.7, 3.2, t)); if (b) { if (W > 0.01) mao(b, 'D', M, W, baixo, T, 0.35); else if (t > 2.5 && !solta) { solta = true; maoLivre(b, 'D'); } }
      // Pendurada nos dedos de quem entrega, deitada na palma de quem recebe
      const m = b && t < 2.3 && W > 0.4, u = b ? smooth(2.02, 2.22, t) : smooth(1.2, 1.4, t); k.visible = m || u > 0; if (m) { naMao(b); k.position.copy(H).addScaledVector(D, 0.1).addScaledVector(N1, 0.03).addScaledVector(cima, -0.1); k.quaternion.setFromEuler(E1.set(0, this.yaw + PI / 2, 0.24 * sin(t * 6) * max(0, 1 - t / 2.4), 'YXZ')); K1.copy(k.position); Q1.copy(k.quaternion); }
      if (u > 0) { naMao(J.b); k.position.copy(H).addScaledVector(D, 0.075).addScaledVector(N1, 0.034); D.negate(); X1.crossVectors(D, N1).normalize(); k.quaternion.setFromRotationMatrix(M1.makeBasis(X1, D, N1)); if (m && u < 1) { k.position.lerp(K1, 1 - u); k.quaternion.slerp(Q1, 1 - u); } if (!dono) { dono = 1; g.audio.tone?.(2600, 3400, 0.05, 0.07, 'triangle'); g.audio.tone?.(3300, 2700, 0.07, 0.05, 'triangle', 0.06); } }
    };
    this.q.apos = b => { if (eu > 0.01) mao(b, 'D', N, eu, cima, F, 0.35); }; await this.diz(quem, fala, 3.3); if (!this.on) return; this.q.apos = null; maoLivre(J.b, 'D'); e?.gesto?.(POSE.aplaude, 4.4); this.q.pose = POSE.festeja; festa?.();
    const C = this.P(0, 0, 0), R = S.L * 0.5 + 3.7, a0 = this.yaw + 1.25; this.olha(C, C, 48, 1.1, (p, a, t) => { const h = a0 - smooth(0, 5, t) * 1.05; a.set(C.x, this.y + S.H * 0.42, C.z); p.set(C.x + sin(h) * R, this.y + 1.45 + t * 0.09, C.z + cos(h) * R); }); await this.dorme(4.6, true); this.passo = null; k.visible = false;
  }
  update() {
    const g = this.g, e = this.e; if (g.dying || this.v.removed) { this.fecha(); return; } this.passo?.(); if (e && !e.gone && this.olhar !== undefined && e.st === 'idle') e.yaw = this.olhar; const E = this.esp; if (E?.f()) { this.esp = null; E.ok(); }
  }
  // Devolve o jogador e a câmara, aconteça o que acontecer
  fecha() { if (!this.on) return; const g = this.g, E = this.esp, J = g.player; this.on = false; this.esp = this.passo = null; this.q.apos = null; this.q.larga(); this.k?.removeFromParent(); this.st.olho.solta(this.st); if (this.st.cena === this) this.st.cena = null; g.cut = false; g.fade(0); g.hud.say(); J.cam.yaw = this.yaw + 0.5; J.cam.t = null; E?.ok(); }
}
