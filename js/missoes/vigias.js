// Guardas com lanterna e holofotes de torre. Fazem a ronda por pontos certos, param, varrem com a luz, ouvem quem corre e
// desconfiam de quem apanham no feixe: há uma barra, que enche com a luz em cima de ti e vaza quando sais dela. Serve numa
// sala às escuras e na rua à noite. Andar à socapa (p.furtivo) não faz barulho; armários e paredes tapam mesmo a luz.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { U } from '../materials.js';
import { clamp, damp, dampAngle, wrapAngle, lerp } from '../util.js';
import { mao, maoLivre } from '../gente/maos.js';
import { ALTO } from '../interior.js';
const { sin, cos, hypot, atan2, tan, min, max, abs, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), B = V(), D = V(), T = V(), EZ = V(0, 0, 1), CIMA = V(0, 1, 0);
export const MEIO = 0.42; // meia abertura do feixe
const OUVE = ['Quem está aí?', 'Que barulho foi esse?', 'Está aí alguém?', 'Hum… ouvi passos.'], VE = ['Quem é?', 'Hum? Está ali alguém…', 'Quem está aí à frente?'], NADA = ['Deve ser um rato.', 'Não é nada.', 'Era o vento.', 'Esta luz ainda me mata.'], escolhe = L => L[Math.floor(Math.random() * L.length)];

let P = null; // peças comuns, feitas uma vez
function pecas() {
  if (P) return P; const N = 26, t = tan(MEIO), malha = (pos, nor, cor, ix) => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); G.setIndex(ix); return G; }, tiras = (J, ix = []) => { for (let j = 0; j < J - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } return ix; };
  let pos = [], nor = [], cor = []; const Z = [0.015, 0.1, 0.25, 0.45, 0.7, 1]; for (const z of Z) for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, k = (1 - z) ** 1.7 * 0.9; pos.push(cos(a) * t * z, sin(a) * t * z, z); nor.push(cos(a) * cos(MEIO), sin(a) * cos(MEIO), -sin(MEIO)); cor.push(k, k * 0.92, k * 0.74); } const cone = malha(pos, nor, cor, tiras(Z.length));
  pos = []; nor = []; cor = []; const R = [0.001, 0.35, 0.62, 0.84, 1], K = [1, 0.86, 0.5, 0.16, 0]; R.forEach((r, j) => { for (let i = 0; i <= N; i++) { const a = i / N * PI * 2; pos.push(cos(a) * r, 0, sin(a) * r); nor.push(0, 1, 0); cor.push(K[j], K[j] * 0.93, K[j] * 0.78); } }); const disco = malha(pos, nor, cor, tiras(R.length));
  const g = new GB(); g.m = new THREE.Matrix4().makeRotationX(PI / 2); g.lathe(0, 0, [[0.001, -0.16], [0.018, -0.16], [0.018, 0], [0.03, 0.03], [0.032, 0.05], [0.026, 0.05]], 10, col('#23272b')); g.m = null; const l = new GB(); l.sphere(0, 0, 0.046, 0.025, 0.025, 0.006, [7, 6.2, 4.6], null, 10, 6);
  // O feixe: só soma luz, e desfaz-se nas beiras para não parecer um funil de plástico
  const feixe = (a, b, k) => { const luz = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }); luz.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFn,vFv;').replace('#include <project_vertex>', '#include <project_vertex>\nvFn=normalMatrix*normal; vFv=-mvPosition.xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFn,vFv;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat bei=abs(dot(normalize(vFn),normalize(vFv))); diffuseColor.rgb*=bei*bei*smoothstep(' + a + ',' + b + ',length(vFv))*' + k + ';'); }; luz.customProgramCacheKey = () => 'feixe' + a; return luz; };
  /* o holofote é muito maior do que uma lanterna: desfaz-se mais cedo ao pé da câmara, para não a cegar */ const luz = feixe('.3', '1.4', '1.'), longe = feixe('2.', '14.', '.62'), chao = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  return P = { cone, disco, tubo: g.build(), lente: l.build(), luz, longe, chao };
}

export class Vigias {
  // s: a sala (sem ela, é na rua). alcance em metros; enche/vaza: segundos para desconfiar e por segundo a esquecer
  constructor(m, { s = null, alcance = 6.5, enche = 1.5, vaza = 0.42, ouve = 7, texto = 'Luz em cima de ti' } = {}) {
    this.m = m; this.g = m.g; this.s = s; this.alcance = alcance; this.enche = enche; this.vaza = vaza; this.ouve = ouve; this.texto = texto; this.L = []; this.F = []; this.k = 0; this.barra = false; this.acabou = false; m.vigias = this; m.noFim(() => this.fim());
    this.passo = () => this.vestido(); (this.g.fx.extra ||= []).push(this.passo);
  }
  malhas(n) { const p = pecas(), g = this.g, L = []; for (const [G, M] of n) { const o = new THREE.Mesh(p[G], M || p[G === 'disco' ? 'chao' : 'luz']); o.frustumCulled = false; o.visible = false; if (!M) o.renderOrder = 6; g.scene.add(o); L.push(o); } return L; }
  // e: pessoa; rota: [[x, z, pausa?, para onde olha?]…] (na sala, coordenadas dela); foco: qual dos seis focos da sala é a lanterna
  junta(e, rota, { vel = 1.15, foco = -1, varre = 1 } = {}) {
    const g = this.g, [cone, poca, tubo, lente] = this.malhas([['cone'], ['disco'], ['tubo', g.M.prop], ['lente', g.M.neon]]), w = { e, rota, vel, foco, varre, i: 0, t: 0, ouviu: 0, vira: 0, calma: 0, falou: 0, uma: null, luz: 1, on: true, yaw: e.yaw, o: V(), d: V(0, 0, 1), l: 4, cone, poca, tubo, lente, f: Math.random() * 6 };
    e.face = false; e.st = 'idle'; e.wt = 1e9; e.ia = (_, dt) => this.anda(w, dt); e.aposPose = b => this.braco(w, b); this.L.push(w); return w;
  }
  // Holofote numa torre: alumia um ponto que passeia por uma lista. torre: [x, y, z]; pontos: [[x, z, pausa?]…]
  farol(torre, pontos, { raio = 2.6, vel = 4.2 } = {}) { const [cone, poca] = this.malhas([['cone'], ['disco']]), q = pontos[0]; cone.material = pecas().longe; const w = { torre: V(...torre), pontos, raio, vel, i: 1, t: 0, x: q[0], z: q[1], on: true, cone, poca }; this.F.push(w); return w; }
  mundo(q) { return this.s ? [this.s.O.x + q[0], this.s.O.z + q[1]] : q; }
  get piso() { return this.s ? ALTO : null; }
  // Manda um guarda a outro lado: larga a ronda, segue os pontos e fica (ou volta). Devolve uma promessa que não prende a missão
  chama(w, pontos, { vel = 2.1, fica = true } = {}) { const antes = { rota: w.rota, vel: w.vel, i: w.i }; w.rota = pontos; w.i = 0; w.t = 0; w.vel = vel; w.ouviu = 0; return new Promise(ok => { w.uma = () => { w.uma = null; if (fica) { const q = pontos[pontos.length - 1]; w.rota = null; w.fica = q[3]; } else { w.rota = antes.rota; w.vel = antes.vel; w.i = antes.i; } ok(w); }; }); }
  diz(w, L, seg = 2.2) { const g = this.g; if (g.time < w.falou) return; w.falou = g.time + 5; g.vida?.fala?.diz(w.e, typeof L === 'string' ? L : escolhe(L), seg); }
  // ---------- A cabeça do guarda ----------
  anda(w, dt) {
    const e = w.e; e.tr = 9; e.rodeio = 0; e.bate = false; e.face = false; if (w.ouviu > 0) { w.ouviu -= dt; if (w.ouviu <= 0) { w.calma = this.g.time + 2.5; if (this.k < 0.3) this.diz(w, NADA, 1.8); } return { sp: 0, yaw: w.vira, k: 5 }; }
    const L = w.rota, q = L?.[w.i % L.length]; if (!q) return { sp: 0, yaw: w.fica ?? e.yaw, k: 5 }; const [X, Z] = this.mundo(q), dx = X - e.pos.x, dz = Z - e.pos.z, segue = () => { w.i++; if (w.uma && w.i >= L.length) w.uma(); };
    if (w.t > 0) { w.t -= dt; if (w.t <= 0) segue(); return { sp: 0, yaw: q[3] ?? e.yaw, k: 4 }; } if (hypot(dx, dz) < 0.24) { if (q[2]) w.t = q[2]; else segue(); return { tx: dx, tz: dz, sp: w.vel * 0.6, k: 7 }; } return { tx: dx, tz: dz, sp: w.vel, k: 6 };
  }
  // Braço dobrado, com a lanterna à altura da cintura
  braco(w, b) { if (!w.on || w.e.st === 'rag') return; const s = sin(w.e.yaw), c = cos(w.e.yaw); mao(b, 'D', T.copy(w.o).addScaledVector(w.d, -0.05), 1, A.set(c, 0, -s), B.set(s * 0.7, -0.7, c * 0.7), 0.5); w.vi = this.g.time; }
  // ---------- Luz ----------
  aponta(w, dt) {
    const g = this.g, e = w.e, y = this.piso ?? e.pos.y, parado = w.t > 0 || !w.rota; w.f += dt; const v = (parado ? sin(w.f * 1.25) * 0.62 : sin(w.f * 1.6) * 0.13) * w.varre * (w.ouviu > 0 ? 0.3 : 1); w.yaw = dampAngle(w.yaw, e.yaw + v, 5, dt); const s = sin(e.yaw), c = cos(e.yaw), p = 0.19; w.o.set(e.pos.x + s * 0.36 - c * 0.17, y + 1.1, e.pos.z + c * 0.36 + s * 0.17); w.d.set(sin(w.yaw) * cos(p), -sin(p), cos(w.yaw) * cos(p)); const h = g.phys.cast(w.o.x, w.o.y, w.o.z, sin(w.yaw), 0, cos(w.yaw), this.alcance + 1); w.l = h ? max(0.4, h.timeOfImpact) : this.alcance + 1;
  }
  desenha(w) {
    const g = this.g, e = w.e, on = w.on && !e.gone && e.st !== 'rag', ex = this.s ? U.uEx.value : 1; for (const o of [w.cone, w.poca, w.lente]) o.visible = on; w.tubo.visible = !e.gone && e.st !== 'rag'; const f = this.s && w.foco >= 0 ? this.s.focos[w.foco] : null; if (!on) { if (f) f.k = 0; return; }
    const L = min(this.alcance, w.l + 0.25), q = w.cone.quaternion.setFromUnitVectors(EZ, w.d); w.cone.position.copy(w.o); w.cone.scale.setScalar(L); w.tubo.position.copy(w.o); w.tubo.quaternion.copy(q); w.lente.position.copy(w.o); w.lente.quaternion.copy(q); const u = min(3.5, max(0.5, w.l - 0.35)), x = w.o.x + sin(w.yaw) * u, z = w.o.z + cos(w.yaw) * u; w.poca.position.set(x, (this.piso ?? g.city.ground(x, z)) + 0.03, z); w.poca.rotation.y = w.yaw; w.poca.scale.set(0.45 + u * 0.33, 1, 0.35 + u * 0.5); const p = pecas(); p.luz.color.setScalar(0.34 * ex); p.chao.color.setScalar(0.3 * ex);
    if (f) { const r = min(2.7, max(0.35, w.l * 0.62)); f.x = w.o.x + sin(w.yaw) * r - this.s.O.x; f.z = w.o.z + cos(w.yaw) * r - this.s.O.z; f.y = 1.0; f.raio = 3.7; f.k = 1.25 * w.luz; }
  }
  // w.guia: quem manda no ponto de luz (uma patrulha que anda); w.agua: a altura da água, onde não se alumia o fundo; w.livre: nada lhe tapa a vista
  passeia(w, dt) {
    if (w.guia) w.guia(w, dt); const q = w.guia ? [w.x, w.z] : w.pontos[w.i % w.pontos.length], dx = q[0] - w.x, dz = q[1] - w.z, d = hypot(dx, dz); if (w.t > 0) w.t -= dt; else if (d < 0.2) { w.i++; w.t = q[2] || 0; } else { const v = min(d, w.vel * dt); w.x += dx / d * v; w.z += dz / d * v; } const y = w.agua ?? this.g.city.ground(w.x, w.z), t = w.torre; w.y = y; D.set(w.x - t.x, y - t.y, w.z - t.z); const l = D.length(), r = w.raio; D.divideScalar(l); w.cone.visible = w.poca.visible = w.on; w.cone.position.copy(t); w.cone.quaternion.setFromUnitVectors(EZ, D); const k = r / l / tan(MEIO); w.cone.scale.set(k * l, k * l, l); w.poca.position.set(w.x, y + 0.05, w.z); w.poca.rotation.y = atan2(D.x, D.z); w.poca.scale.set(r, 1, r * 1.25);
  }
  // ---------- Quem é que a luz apanha ----------
  tapado(o, P, h) { const dx = P.x - o.x, dy = P.y + h - o.y, dz = P.z - o.z, l = hypot(dx, dy, dz); return l > 0.5 && !!this.g.phys.cast(o.x, o.y, o.z, dx / l, dy / l, dz / l, l - 0.32); }
  // Quanto enche por segundo por causa deste guarda (0 = não te vê)
  ve(w) {
    const g = this.g, p = g.player, Q = p.car?.pos || p.pos, e = w.e; if (this.calmo?.()) return 0; /* sítio onde é natural estar */ if (!w.on || e.gone || e.st === 'rag' || abs(Q.y - e.pos.y) > 2.6) return 0; const dx = Q.x - w.o.x, dz = Q.z - w.o.z, d = hypot(dx, dz), a = abs(wrapAngle(atan2(dx, dz) - w.yaw)), H = p.furtivo && p.speed < 4 ? [0.4, 0.95] : [0.6, 1.3], livre = () => H.some(h => !this.tapado(w.o, Q, h)); if (d < 0.8 && livre()) return 2.2;
    if (d < this.ouve && p.grounded && p.speed > 4.4 && !p.car && w.ouviu <= 0 && g.time > w.calma) { w.ouviu = 2.3; w.vira = atan2(dx, dz); this.diz(w, OUVE); } if (g.n.m.apagao?.tocha && d < 13 && a < 1.25 && livre()) return 0.9;
    if (d > this.alcance || a > MEIO + 0.05 || !livre()) return 0; return (a > MEIO * 0.72 ? 0.5 : 1) / (this.enche * lerp(0.55, 1, clamp((d - 1.4) / (this.alcance - 1.4), 0, 1)));
  }
  veF(w) { if (this.calmo?.()) return 0; const p = this.g.player, Q = p.car?.pos || p.pos, d = hypot(Q.x - w.x, Q.z - w.z), r = w.raio * (p.car ? 1.15 : 0.95); return !w.on || d > r || abs(Q.y - w.y) > 4 || !w.livre && this.tapado(w.torre, Q, 0.9) ? 0 : (d < r * 0.6 ? 1 : 0.6) / this.enche; }
  // Um passo. Devolve o guarda que te apanhou, quando a barra enche
  update(dt = 1 / 60) {
    if (this.acabou) return null; const g = this.g; let r = 0, quem = null; for (const w of this.L) { if (!w.e.gone) this.aponta(w, dt); const v = this.ve(w); if (v > r) { r = v; quem = w; } } for (const w of this.F) { this.passeia(w, dt); const v = this.veF(w); if (v > r) { r = v; quem = w; } }
    this.k = clamp(this.k + (r > 0 ? r : -this.vaza) * dt, 0, 1); if (r > 0 && quem.e && this.k > 0.45 && quem.ouviu < 0.4) { const p = g.player.pos; quem.ouviu = 0.7; quem.vira = atan2(p.x - quem.e.pos.x, p.z - quem.e.pos.z); this.diz(quem, VE); } if (this.k > 0.02) { g.hud.race(null, null, null, this.k, this.texto); this.barra = true; } else if (this.barra) { this.barra = false; g.hud.race(); } if (this.k >= 1) { this.k = 0; this.barra = false; g.hud.race(); return quem; } return null;
  }
  vestido() { if (!this.acabou) for (const w of this.L) this.desenha(w); }
  // Tira um guarda da ronda (vai fazer outra coisa) sem apagar a pessoa
  larga(w) { const i = this.L.indexOf(w); if (i < 0) return w?.e; this.L.splice(i, 1); w.e.ia = null; w.e.aposPose = null; if (w.e._b) maoLivre(w.e._b, 'D'); for (const o of [w.cone, w.poca, w.tubo, w.lente]) o.removeFromParent(); if (this.s && w.foco >= 0) this.s.focos[w.foco].k = 0; return w.e; }
  fim() { if (this.acabou) return; for (const w of [...this.L]) this.larga(w); for (const w of this.F) for (const o of [w.cone, w.poca]) o.removeFromParent(); this.F = []; this.acabou = true; const X = this.g.fx.extra, i = X?.indexOf(this.passo) ?? -1; if (i >= 0) X.splice(i, 1); if (this.barra) this.g.hud.race(); }
}
