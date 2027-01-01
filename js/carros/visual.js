// Aspecto de cada carro: nível de pormenor, vidros, amolgadelas, portas e capô que abrem, peças que caem, faróis partidos.
// O desenho por fotograma (rodas, carros ao longe, gente nos bancos) está em WheelRenderer.update, chamado pelo ciclo principal.
import * as THREE from 'three';
import { SPECS, carGeo, temGeo, pedeGeo, trabalha, encomenda, troco } from '../carbody.js';
import { clamp, vnoise } from '../util.js';
import { G } from '../physics.js';
import { rodaPerto, rodaMedia, rodaGiro, rodasFinas } from './rodas.js';
import { placaUV, placaAoAcaso, uvc, FRASES, DESTINOS } from './atlas.js';
import { Longe } from './longe.js';
import { Ocupantes } from './gente.js';
import { AoVolante, condutor, pessoa, sentados, tinta } from './sentado.js';
import { abertaPor } from './capota.js';
import { PECAS, cara, sementeDe } from './banda.js';
const V = () => new THREE.Vector3(), t1 = V(), t2 = V(), t3 = V(), q1 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), VAZIO = new THREE.BufferGeometry(); /* com normais, como as formas a sério: sem elas o programa gráfico que se prepara no arranque é outro, e não serve */ for (const k of ['position', 'normal']) VAZIO.setAttribute(k, new THREE.BufferAttribute(new Float32Array(9), 3));
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

// ---------- Tintas: as que já não servem guardam-se, para não nascer um material por carro ----------
const cP = new THREE.Color();
const LIVRES = [];
const pedeTinta = (M, cor) => { const m = LIVRES.pop() || M.makeCar(cor), u = m.userData; u.uL.value.fill(0); u.uPaint.value.set(cor); u.uBand.value.setRGB(-1, 0, 0); u.uPart.value.set(0, 0, 0, 0); u.uGasto.value.set(0, 0.35, 0, 0); for (const L of [u.uPl, u.uPec, u.uMan]) for (const p of L.value) p.set(0, 0, 0, 0); return m; };
const cel = (nome, out) => { const a = uvc(nome, 0, 0), b = uvc(nome, 1, 1); return out.set(a[0], a[1], b[0] - a[0], b[1] - a[1]); };

// ---------- Chapa ----------
// Empurra a chapa à volta de um ponto: m = { x, y, z, nx, ny, nz, d, R }; o = posições de origem (limite de 42 cm)
function amolga(a, m, o, k) {
  const { x, y, z, nx: lx, ny: ly, nz: lz, d, R, w = 0 } = k; for (let i = 0; i < a.length; i += 3) { const dx = a[i] - x, dy = a[i + 1] - y, dz = a[i + 2] - z; if (dx > R || dx < -R || dy > R || dy < -R || dz > R || dz < -R) continue; const l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l > R) continue;
    const e = 1 - l / R, ns = 0.65 + 0.8 * vnoise(o[i] * 7 + o[i + 1] * 5 + 40, o[i + 2] * 7 + 40), h = d * (e * e * (1 - w) + e * (2 - e) * w) * ns, ox = a[i] + lx * h - o[i], oy = a[i + 1] + ly * h - o[i + 1], oz = a[i + 2] + lz * h - o[i + 2], ol = Math.hypot(ox, oy, oz), cl = ol > 0.42 ? 0.42 / ol : 1; a[i] = o[i] + ox * cl; a[i + 1] = o[i + 1] + oy * cl; a[i + 2] = o[i + 2] + oz * cl;
    const lm = Math.hypot(m[i], m[i + 1], m[i + 2]) || 1, ax = m[i] / lm, ay = m[i + 1] / lm, az = m[i + 2] / lm, gm = -2 * d * (e * (1 - w) + (1 - e) * w) / R / (l || 1) * ns, nd = ax * lx + ay * ly + az * lz, jit = (vnoise(o[i] * 19 + 9, o[i + 2] * 19 + o[i + 1] * 13) - 0.5) * e * 1.3 * Math.min(1, d * 7); let nx = ax - gm * dx * nd + jit, ny = ay - gm * dy * nd + jit * 0.6, nz = az - gm * dz * nd - jit; const ris = Math.max(1 - lm, 0.9 * Math.min(1, d * 6.5) * clamp((e - 0.22) * 1.7, 0, 1)), nl = (Math.hypot(nx, ny, nz) || 1) / (1 - ris); m[i] = nx / nl; m[i + 1] = ny / nl; m[i + 2] = nz / nl; }   // o tamanho da normal diz à tinta quanto está arranhada
}
// Índices sem as peças que já não estão no corpo
function indices(b, sem) { const u = b.userData, I = b.index.array, out = new I.constructor(I.length); let k = 0; const junta = O => { for (const n in O) if (!sem.has(n)) { const [a, q] = O[n]; out.set(I.subarray(a, a + q), k); k += q; } }; junta(u.pecas); const nOp = k; junta(u.vidros); return { attr: new THREE.BufferAttribute(out.slice(0, Math.max(3, k)), 1), nOp, total: k }; }
// Geometria pequena só com alguns troços de outra (posições nas coordenadas do carro)
function extrai(b, pos, nor, faixas) {
  const I = b.index.array, mp = new Map(), idx = []; for (const f of faixas) if (f) for (let i = f[0], e = f[0] + f[1]; i < e; i++) { let k = mp.get(I[i]); if (k === undefined) mp.set(I[i], k = mp.size); idx.push(k); }
  const o = new THREE.BufferGeometry(); for (const nome in b.attributes) { const at = nome === 'position' && pos ? pos : nome === 'normal' && nor ? nor : b.attributes[nome], s = at.itemSize, src = at.array, d = new src.constructor(mp.size * s); for (const [j, k] of mp) for (let c = 0; c < s; c++) d[k * s + c] = src[j * s + c]; o.setAttribute(nome, new THREE.BufferAttribute(d, s, at.normalized)); } o.setIndex(idx); o.computeBoundingSphere(); return o;
}
// Larga uma geometria sem estragar os dados que são de todos
const solta = (g, meus) => { if (!g || g === VAZIO) return; for (const k in g.attributes) if (!meus.includes(g.attributes[k])) g.deleteAttribute(k); if (g.index && !meus.includes(g.index)) g.setIndex(null); g.dispose(); };

// ---------- Peças que se mexem ----------
const vidroDe = (t, nome) => nome[0] === 'p' && nome[1] !== 'c' ? 'v_' + (nome[1] === 'f' ? 'f' : 't') + nome[2] : nome === 'capota' || nome === 'mala' && SPECS[t].mala !== false && !SPECS[t].capota && portaAlta(t) ? 'v_vt' : null;
const caixas = new Map();
function caixa(t, nome) { const k = t + nome; let c = caixas.get(k); if (c !== undefined) return c; const b = temGeo(t, 0) ? carGeo(t, 0) : carGeo(t, 1), r = b.userData.pecas[nome] || b.userData.vidros[nome]; if (!r) { caixas.set(k, null); return null; } const I = b.index.array, P = b.attributes.position.array; c = { a: [9, 9, 9], b: [-9, -9, -9], ft: 0, yz: 0, zy: 0 }; for (let i = r[0]; i < r[0] + r[1]; i++) { const j = I[i] * 3; for (let e = 0; e < 3; e++) { c.a[e] = Math.min(c.a[e], P[j + e]); c.b[e] = Math.max(c.b[e], P[j + e]); } } let n0 = 0, n1 = 0, n2 = 0; for (let i = r[0]; i < r[0] + r[1]; i++) { const j = I[i] * 3; if (P[j + 2] > c.b[2] - 0.06) { c.ft += P[j]; n0++; } if (P[j + 2] < c.a[2] + 0.08) { c.yz += P[j + 1]; n1++; } if (P[j + 1] > c.b[1] - 0.06) { c.zy += P[j + 2]; n2++; } } c.ft /= n0 || 1; c.yz /= n1 || 1; c.zy /= n2 || 1; caixas.set(k, c); return c; }
const portaAlta = t => { const c = caixa(t, 'mala'); return !!c && c.b[1] - c.a[1] > 0.5 && !SPECS[t].bed; };
const DE_CORRER = new Set(['candongo', 'candongonovo', 'furgao', 'ambulancia', 'cubico']);
// Dobradiça: ponto, eixo, sentido e ângulo máximo
function dobra(t, nome) {
  if (nome === 'volante') { const [x, y, z, , i] = carGeo(t, 0).userData.vol; return { h: [x, y, z], e: new THREE.Vector3(0, -Math.sin(i), Math.cos(i)), k: 1, max: 9 }; }
  const c = caixa(t, nome); if (!c) return null; const s = nome.endsWith('e') ? 1 : -1, S = SPECS[t]; if (nome === 'capota') return { pano: 1, h: [0, c.a[1] + 0.02, c.a[2] + 0.05], max: 1 }; if (nome[0] === 'p' && nome[1] !== 'c') { if (DE_CORRER.has(t) && nome[1] === 't') return { correr: 1, s, L: c.b[2] - c.a[2] - 0.12, max: 1 }; return { h: [s * Math.abs(c.ft), 0, c.b[2] - 0.03], e: Y, k: -s, max: 1.12 }; }
  if (nome === 'cfe' || nome === 'cfd') return { h: [s * Math.max(Math.abs(c.a[0]), Math.abs(c.b[0])), 0, c.a[2] + 0.03], e: Y, k: -s, max: 2.2 }; /* as portas de trás da carrinha dos valores */
  if (nome === 'capo') return { h: [0, c.yz, c.a[2] + 0.02], e: X, k: -1, max: 1.05 }; if (nome === 'mala') return S.bed ? { h: [0, c.a[1], (c.a[2] + c.b[2]) / 2], e: X, k: -1, max: 1.5 } : portaAlta(t) ? { h: [0, c.b[1], c.zy], e: X, k: 1, max: 1.25 } : { h: [0, c.b[1], c.b[2] - 0.02], e: X, k: 1, max: 1.1 };
  return { h: [0, (c.a[1] + c.b[1]) / 2, (c.a[2] + c.b[2]) / 2], e: Z, k: 1, max: 0.5, w: c.b[0] };
}
class Peca {
  constructor(A, nome, modo, lado = 1) { this.A = A; this.nome = nome; this.modo = modo; this.a = 0; this.w = 0; this.t = 0; this.idade = 0; this.D = dobra(A.v.kind, nome); if (this.D.w) { this.D = { ...this.D, h: [lado * this.D.w * 0.92, this.D.h[1], this.D.h[2]], k: lado }; } this.alto = this.D.max; const M = A.v.game.M; this.m = new THREE.Mesh(VAZIO, A.mat); this.m.castShadow = this.m.receiveShadow = true; this.m.matrixAutoUpdate = false; this.g = new THREE.Mesh(VAZIO, M.carGlass); this.g.matrixAutoUpdate = false; this.g.visible = false; this.g.renderOrder = 4; this.m.add(this.g); A.mesh.add(this.m); }
  monta(n) { const A = this.A, b = carGeo(A.v.kind, n), u = b.userData, P = A.prop[n], vd = vidroDe(A.v.kind, this.nome), tv = vd && !A.fora.has(vd) && !(this.nome[0] === 'p' && A.semVidros); this.limpa(); this.m.geometry = extrai(b, P?.pos, P?.nor, [u.pecas[this.nome], tv ? u.pecas[vd] : null]); this.g.visible = n === 0 && !!tv && !!u.vidros[vd]; if (this.g.visible) this.g.geometry = extrai(b, P?.pos, P?.nor, [u.vidros[vd]]); this.posa(); }
  posa() { const D = this.D, M = this.m.matrix; if (D.pano) { /* o pano recolhe-se em harmónio: a frente levanta, recua e assenta atrás dos bancos */ const a = this.a, k = a * a * (3 - 2 * a), y = 1 - 0.84 * clamp((k - 0.25) / 0.75, 0, 1), z = 1 - 0.82 * k, r = -0.5 * Math.sin(Math.PI * Math.min(1, k * 1.08)), c = Math.cos(r), s = Math.sin(r), [, hy, hz] = D.h; M.set(1 - 0.03 * k, 0, 0, 0, 0, c * y, -s * z, hy - c * y * hy + s * z * hz, 0, s * y, c * z, hz - s * y * hy - c * z * hz, 0, 0, 0, 1); } else if (D.correr) M.makeTranslation(D.s * 0.075 * Math.min(1, this.a * 5), 0, -D.L * Math.max(0, this.a - 0.08) / 0.92); else { q1.setFromAxisAngle(D.e, D.k * this.a); M.makeRotationFromQuaternion(q1); t1.set(D.h[0], D.h[1], D.h[2]); t2.copy(t1).negate().applyQuaternion(q1).add(t1); M.setPosition(t2); } this.m.matrixWorldNeedsUpdate = true; }
  limpa() { if (this.m.geometry !== VAZIO) this.m.geometry.dispose(); if (this.g.geometry !== VAZIO) this.g.geometry.dispose(); this.m.geometry = this.g.geometry = VAZIO; }
  fim() { this.limpa(); this.A.mesh.remove(this.m); }
  // Devolve 'fecha' quando encaixa no sítio, 'cai' quando se solta de vez
  anda(dt) {
    if (this.modo === 'volante') return; const v = this.A.v, sp = v.speed; this.idade += dt; if (this.modo === 'capota') { this.a = clamp(this.a + (this.alvo ? 1 : -1) * dt / 2.6, 0, 1); this.posa(); return this.a === this.alvo ? 'pronta' : undefined; } if (this.modo === 'abre') { this.t -= dt; if (this.mao !== undefined) { this.w = 0; this.a += (Math.max(0.02, this.mao * this.D.max) - this.a) * (1 - Math.exp(-24 * dt)); this.posa(); return; } const alvo = this.t > 0 ? this.alto : 0; this.w += ((alvo - this.a) * (alvo ? 62 : 74) - this.w * 13) * dt; this.a += this.w * dt; if (this.a > this.D.max) { this.a = this.D.max; this.w = 0; } if (!alvo && this.a < 0.015) { this.a = 0; return 'fecha'; } this.posa(); return; }
    const gz = clamp(v.g.dot(v.fwd), -3, 3), gx = clamp(t1.set(1, 0, 0).applyQuaternion(v.quat).dot(v.g), -3, 3), bal = Math.sin(this.idade * (7 + sp * 0.5)) * Math.min(1, sp / 14); let eq = 0.2, ex = 0, K = 26; const n = this.nome;
    if (this.D.correr) { eq = 0.5; ex = -gz * 3; K = 8; } else if (n[0] === 'p' && n[1] !== 'c') { eq = 0.24; ex = -gz * 9 - gx * this.D.k * -7 + bal * 2; if (sp > 23 && this.idade > 3 && Math.random() < dt * 0.35) return 'cai'; } else if (n === 'capo') { eq = 0.07 + clamp((sp - 11) / 14, 0, 1) * 1.1; ex = bal * 1.6; if (sp > 27 && this.a > 0.8 && Math.random() < dt * 1.3) return 'cai'; } else if (n === 'mala') { eq = 0.16 + clamp(-gz, 0, 1) * 0.3; ex = bal * 3; } else { eq = 0.13; ex = bal * 1.6; K = 60; if (sp > 6) { if (Math.random() < dt * 9) { const D = this.D; v.world(t1.set(-D.h[0], 0.12, D.h[2]), t3); v.game.fx.sparks(t3, 1, v.vel); } if (this.idade > 7 && Math.random() < dt * 0.3) return 'cai'; } }
    this.w += (K * (eq - this.a) - 3.4 * this.w + ex) * dt; this.a += this.w * dt; if (this.a < 0.02) { this.a = 0.02; this.w = Math.abs(this.w) * 0.35; } if (this.a > this.D.max) { this.a = this.D.max; this.w = -Math.abs(this.w) * 0.35; } this.posa();
  }
}
// Peça que já saiu do carro: voa, salta no chão e desaparece ao fim de uns segundos
class Voa {
  constructor(g, A, nome, geo, mat, vel) { this.g = g; this.A = A; this.m = new THREE.Mesh(geo, A.mat); this.m.castShadow = true; this.m.matrixAutoUpdate = false; g.scene.add(this.m); this.c = geo.boundingSphere.center.clone(); mat.decompose(t1, this.q = new THREE.Quaternion(), t2); this.p = this.c.clone().applyMatrix4(mat); this.v = vel.clone(); this.w = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(4 + vel.length() * 0.35); this.t = 15 + Math.random() * 5; this.porta = nome[0] === 'p' && nome[1] !== 'c' ? (nome.endsWith('e') ? 1 : -1) : 0; this.chao = -99; this.k = 0; this.f = 0; this.posa(1); }
  posa(s) { m1.compose(this.p, this.q, t1.set(s, s, s)); this.m.matrix.multiplyMatrices(m1, m2.makeTranslation(-this.c.x, -this.c.y, -this.c.z)); this.m.matrixWorldNeedsUpdate = true; }
  anda(dt) {
    this.t -= dt; if (this.t < 0) return false; if (this.par) { if (this.t < 0.5) this.posa(this.t * 2); return true; }
    if (this.f++ % 5 === 0) { const h = this.g.phys.cast(this.p.x, this.p.y + 0.5, this.p.z, 0, -1, 0, 12, G.RAY_STATIC); this.chao = h ? this.p.y + 0.5 - h.timeOfImpact : -99; }
    this.v.y -= 9.81 * dt; this.v.multiplyScalar(1 - 0.25 * dt); this.p.addScaledVector(this.v, dt); const a = this.w.length(); if (a > 0.01) this.q.premultiply(q1.setFromAxisAngle(t1.copy(this.w).multiplyScalar(1 / a), a * dt)); const alt = 0.08; if (this.p.y < this.chao + alt) { this.p.y = this.chao + alt; if (this.v.y < -1.2) { const d = this.g.camera.position.distanceTo(this.p); if (d < 40) this.g.audio.burst(0.09, 900, 260, 0.2 / (1 + d * 0.08)); if (this.g.fx) this.g.fx.sparks(this.p, 3, this.v); } this.v.y = Math.abs(this.v.y) * 0.28; this.v.x *= 0.62; this.v.z *= 0.62; this.w.multiplyScalar(0.55); this.k = Math.min(1, this.k + 0.34); const y = Math.atan2(2 * (this.q.x * this.q.z + this.q.w * this.q.y), 1 - 2 * (this.q.x * this.q.x + this.q.y * this.q.y)); const alvo = new THREE.Quaternion().setFromAxisAngle(Y, y); if (this.porta) alvo.multiply(q1.setFromAxisAngle(Z, this.porta * 1.5)); this.q.slerp(alvo, this.k); if (this.k > 0.95 && this.v.length() < 0.7) this.par = true; } this.posa(1); return true;
  }
  fim() { this.g.scene.remove(this.m); this.m.geometry.dispose(); }
}

// ---------- O aspecto de um carro ----------
export class Aspecto {
  constructor(v, o = {}) {
    const g = v.game, S = v.S, r = Math.random; this.v = v; this.g = g; this.n = -1; const mat = this.mat = pedeTinta(g.M, v.color), u = mat.userData; this.mesh = new THREE.Mesh(VAZIO, mat); this.mesh.receiveShadow = true; this.mesh.visible = false; this.vid = new THREE.Mesh(VAZIO, g.M.carGlass); this.vid.visible = false; this.vid.matrixAutoUpdate = false; this.vid.renderOrder = 4; this.mesh.add(this.vid); g.scene.add(this.mesh);
    this.mossas = []; this.fora = new Set(); this.pecas = new Map(); this.esf = {}; this.prop = [null, null]; this.vers = 0; this.gente = []; this.aberta = !!S.capota && (o.capota ?? abertaPor(S, o.matricula, g.sky)); this.capAlvo = this.aberta;
    u.uDirt.value = o.dirt ?? (S.pista ? 0 : S.brio ? r() * 0.07 : (S.velho ? 0.3 : 0.12) + r() * 0.4); this.novoG = o.gasto || (S.pista ? [0, 0.1, 0, r() * 40] : S.velho ? [0.05 + r() * r() * 0.5, 0.2, 0.08 + r() * 0.3, r() * 40] : [r() < 0.07 ? 0.12 : 0, 0.25 + r() * 0.4, r() * 0.07, r() * 40]); u.uGasto.value.set(...this.novoG);
    this.matricula(o.matricula || placaAoAcaso()); this.frase(o.frase ?? (r() * FRASES.length) | 0); this.destino(o.destino ?? (r() * DESTINOS.length) | 0);
    this.rosto = o.rosto ?? sementeDe(v.kind, v.matricula, v.color); this.feito = o.feito | 0; this.cara = cara(v.kind, S, this.rosto); this.veCara(o.porta);
  }
  // A cara deste carro (carros/banda.js). feito: 1 já foi pintado de novo, 2 já foi arranjado
  veCara(porta) {
    const v = this.v, c = this.cara, u = this.mat.userData; if (v.S.autoc) { cel(c?.frase >= 0 ? 'frase' + c.frase : 'nada', u.uPl.value[1]); cel(porta || c?.porta || 'nada', u.uPl.value[2]); } if (!c) return;
    if (!(this.feito & 1)) { for (const [n, cor] of c.pec) { cP.set(cor); u.uPec.value[PECAS[n]].set(cP.r, cP.g, cP.b, 1); } c.man.forEach((m, i) => u.uMan.value[i].set(...m)); }
    if (!(this.feito & 2)) { if (c.cego) u.uPart.value[c.cego === 1 ? 'x' : 'y'] = 1; if (c.sem) this.fora.add('pcf'); }
    v.wheels.forEach((k, i) => { k.ay += c.baixa; if (c.jante) { k.aro = c.jante[0]; k.corJ = c.jante[1]; } else if (c.rodas?.[i]) { k.aro = 'aco'; k.corJ = c.rodas[i]; } });
  }
  // Pintura nova: a chapa fica toda da mesma cor
  pinta() { const u = this.mat.userData; for (const L of [u.uPec, u.uMan]) for (const p of L.value) p.set(0, 0, 0, 0); this.feito |= 1; }
  matricula(t) { this.v.matricula = t; placaUV(t, this.mat.userData.uPl.value[0]); }
  frase(i) { this.v.frase = i; if (!this.v.S.autoc) cel('frase' + i % FRASES.length, this.mat.userData.uPl.value[1]); }
  destino(i) { this.v.destino = this.v.linha = i % DESTINOS.length; if (!this.v.S.autoc) cel('destino' + i % DESTINOS.length, this.mat.userData.uPl.value[2]); }
  // d = distância à câmara. Se a geometria pedida ainda não está feita, serve outra; mesmo ao pé, faz-se já a de nível médio
  mostra(n, d) {
    const t = this.v.kind; if (n < 2 && !temGeo(t, n)) { pedeGeo(t, n, d); n = temGeo(t, 1 - n) ? 1 - n : d < 24 ? (carGeo(t, 1), 1) : 2; } if (n === 2 && !this.g.desenho.longe.tem(t)) n = temGeo(t, 1) ? 1 : temGeo(t, 0) ? 0 : d < 60 ? (carGeo(t, 2), 2) : 2; if (n === this.n) return; this.n = n; this.mesh.visible = n < 2; if (n < 2) this.veste();
  }
  veste() {
    const n = this.n; if (n > 1 || n < 0) return; const b = carGeo(this.v.kind, n), u = b.userData; let q; if (this.mossas.length || this.fora.size || this.pecas.size || this.v.S.capota) q = this.propria(n, b); else q = u.par || (u.par = [troco(b, 0, n ? u.total : u.nOp), !n && u.total > u.nOp ? troco(b, u.nOp, u.total - u.nOp) : null]);
    this.mesh.geometry = q[0]; this.vid.visible = !!q[1]; if (q[1]) this.vid.geometry = q[1]; for (const p of this.pecas.values()) p.monta(n); this.bl?.acerta();
  }
  // Nomes que saem do corpo neste nível. No nível médio o vidro é chapa: só sai com a porta dele
  sem(n) { const t = this.v.kind, s = new Set(); if (this.v.S.capota) { if (this.semVidros) { s.add('v_fe').add('v_fd'); if (this.aberta) s.add('capota').add('v_vt'); } if (!this.aberta) s.add('capotaA'); } for (const L of [this.fora, this.pecas.keys()]) for (const k of L) { if (k[0] === 'v') { if (!n) s.add(k); } else { s.add(k); const v = vidroDe(t, k); if (v) s.add(v); } } return s; }
  propria(n, b) {
    const P = this.prop[n] || (this.prop[n] = { mos: 0, pos: null, nor: null, vers: -1, novo: true }), A = b.attributes; if (this.mossas.length > P.mos) { if (!P.pos) { P.pos = A.position.clone(); P.nor = A.normal.clone(); P.novo = true; } for (; P.mos < this.mossas.length; P.mos++) amolga(P.pos.array, P.nor.array, A.position.array, this.mossas[P.mos]); P.pos.needsUpdate = P.nor.needsUpdate = true; }
    if (P.vers !== this.vers) { P.vers = this.vers; P.ix = this.fora.size || this.pecas.size || this.v.S.capota ? indices(b, this.sem(n)) : { attr: b.index, nOp: b.userData.nOp, total: b.userData.total }; P.novo = true; }
    if (P.novo) { const ant = P.par; P.novo = false; const f = (a, q) => { const o = troco(b, a, q, P.ix.attr); if (P.pos) { o.setAttribute('position', P.pos); o.setAttribute('normal', P.nor); } return o; }; P.par = [f(0, n ? P.ix.total : P.ix.nOp), !n && P.ix.total > P.ix.nOp ? f(P.ix.nOp, P.ix.total - P.ix.nOp) : null]; if (ant) for (const g of ant) if (g) solta(g, g.index === b.index ? [] : [g.index]); } return P.par;
  }
  liberta() { this.prop.forEach((P, n) => { if (!P?.par) return; const b = carGeo(this.v.kind, n); for (const g of P.par) if (g) solta(g, [P.pos, P.nor, g.index === b.index ? null : g.index].filter(Boolean)); }); this.prop = [null, null]; }

  // ---------- Danos ----------
  bate(p, nl, dv) {
    // w: numa pancada forte a chapa recua toda junta (esmaga); numa leve fica só a mossa
    const d = clamp(dv * 0.031, 0, 0.36); if (d < 0.013) return false; const n = this.mossas.length; if (n < 24 || (n < 60 && d > 0.05)) this.mossas.push({ x: p.x, y: p.y, z: p.z, nx: nl.x, ny: nl.y, nz: nl.z, d, R: 0.45 + clamp(dv * 0.07, 0, 0.95), w: clamp((dv - 3.5) * 0.11, 0, 0.75) }); if (this.n === 0 || this.n === 1) { this.dano(p, dv); this.veste(); } return true;
  }
  soma(k, q) { return this.esf[k] = (this.esf[k] || 0) + q; }
  tem(nome) { return !this.fora.has(nome) && !!caixa(this.v.kind, nome); }
  dano(p, dv) {
    const v = this.v, S = v.S, L2 = S.L / 2, W2 = S.W / 2, e = p.x > 0 ? 'e' : 'd', U = this.mat.userData.uPart.value, meio = Math.abs(p.x) < W2 * 0.4;
    if (p.z > L2 * 0.6) { if (dv > 2) { if (meio ? dv > 5 : true) { if (e === 'e' || meio) U.x = 1; if (e === 'd' || meio) U.y = 1; } } const a = this.soma('pcf', dv); if (a > 15 || dv > 11) this.larga('pcf'); else if (a > 6.5) this.pende('pcf', p.x > 0 ? -1 : 1); const c = this.soma('capo', dv * 0.85); if (c > 20 && dv > 7) this.larga('capo'); else if (c > 6) this.pende('capo'); if (this.soma('v_pb', dv > 5 ? dv : 0) > 9) this.parte('v_pb'); }
    else if (p.z < -L2 * 0.6) { if (dv > 2 && (!meio || dv > 5)) { if (e === 'e' || meio) U.z = 1; if (e === 'd' || meio) U.w = 1; } const a = this.soma('pct', dv); if (a > 15 || dv > 11) this.larga('pct'); else if (a > 6.5) this.pende('pct', p.x > 0 ? -1 : 1); const c = this.soma('mala', dv * 0.85); if (c > 22 && dv > 8 && !S.bed) this.larga('mala'); else if (c > 6) this.pende('mala'); if (this.soma('v_vt', dv > 3 ? dv : 0) > 6) this.parte('v_vt'); }
    if (Math.abs(p.x) > W2 * 0.72 && p.z < L2 * 0.8) { const Pt = S.portas || []; Pt.forEach(([a, b], k) => { if (p.z > a + 0.35 || p.z < b - 0.35) return; const nm = (k ? 'pt' : 'pf') + e, c = this.soma(nm, dv); if (dv > 2.4) this.parte('v_' + (k ? 't' : 'f') + e); if (c > 17 || dv > 13) this.larga(nm); else if (c > 7.5) this.pende(nm); }); if (dv > 1.8 && Pt[0] && Math.abs(p.z - Pt[0][0]) < 0.7) this.larga('esp' + e); }
  }
  // Porta, capô ou mala abertos de propósito: seg = quanto tempo ficam abertos
  abre(nome, seg = 0.55, quanto = 1, mudo = false) { if (this.n > 1 || this.n < 0 || !this.tem(nome)) return false; let p = this.pecas.get(nome); if (p && p.modo !== 'abre') return true; if (!p && !mudo) this.somPorta('carroAbre'); if (!p) { this.pecas.set(nome, p = new Peca(this, nome, 'abre')); this.vers++; this.veste(); } p.alto = p.D.max * quanto; p.t = seg; p.mudo = mudo; return true; }
  // Capota de pano: verdadeiro se começou a mexer. ja: sem se ver (carros que aparecem assim, ou que estão longe)
  capota(abre, ja = false) {
    if (!this.v.S.capota || this.capAlvo === abre || this.fora.has('capota')) return false; this.capAlvo = abre; const p = this.pecas.get('capota'); if (ja || this.n > 1 || this.n < 0) { if (p) { p.fim(); this.pecas.delete('capota'); } this.aberta = abre; this.vers++; if (this.n === 0 || this.n === 1) this.sujo = true; return true; }
    if (p) p.alvo = +abre; else { const q = new Peca(this, 'capota', 'capota'); q.a = abre ? 0 : 1; q.alvo = +abre; this.aberta = false; this.pecas.set('capota', q); this.vers++; this.sujo = true; } this.somCapota(); return true;
  }
  get semVidros() { return this.aberta || this.pecas.has('capota'); }
  somCapota(fim) { const a = this.g.audio, d = this.g.camera.position.distanceTo(this.v.pos), k = 1 / (1 + d * 0.12); if (d > 40 || !a.burst) return; if (fim) { a.burst(0.07, 900, 180, 0.24 * k); a.burst(0.12, 260, 90, 0.3 * k); } else if (this.v.S.velho) a.burst(1.6, 700, 300, 0.05 * k, 'bandpass', 0.8); else { a.tone(92, 118, 2.5, 0.05 * k, 'sawtooth'); a.burst(2.4, 1500, 900, 0.022 * k, 'bandpass', 1.4); } }
  somPorta(t) { const a = this.g.audio, P = this.v.pos, d = this.g.camera.position.distanceTo(P); if (d > 45) return; if (a.porta) a.porta(t, P.x, P.y + 0.8, P.z); else if (t === 'carroFecha') a.burst(0.1, 320, 70, 0.4 / (1 + d * 0.12)); }
  fecha(nome) { const p = this.pecas.get(nome); if (p?.modo === 'abre') { p.t = 0; p.mao = undefined; } }
  // O volante a rodar, só no carro em que se vai com a vista de quem conduz. null: volta a ser parte do habitáculo
  volante(a) { let p = this.pecas.get('volante'); if (a === null || this.n !== 0) { if (p) { p.fim(); this.pecas.delete('volante'); this.vers++; this.sujo = true; } return; } if (!p) { if (!carGeo(this.v.kind, 0).userData.pecas.volante) return; this.pecas.set('volante', p = new Peca(this, 'volante', 'volante')); this.vers++; this.sujo = true; } if (Math.abs(p.a - a) > 0.002) { p.a = a; p.posa(); } }
  // A mala levada pela mão de alguém (js/gente/carga.js): quanto está aberta, por onde se lhe pega e onde se arrumam coisas, tudo no espaço do carro
  poeTampa(k) { const p = this.pecas.get('mala'); if (p?.modo === 'abre') p.mao = k; }
  pegaTampa(out) { const c = this.tem('mala') && caixa(this.v.kind, 'mala'), p = this.pecas.get('mala'); if (!c) return null; out.set(0, c.a[1] + 0.05, c.a[2] + 0.03); return p ? out.applyMatrix4(p.m.matrix) : out; }
  boca() { if (!this.tem('mala')) return null; const c = caixa(this.v.kind, 'mala'), alta = portaAlta(this.v.kind); return { beira: c.a[2], meio: alta ? c.a[2] + 0.5 : (c.a[2] + c.b[2]) / 2, alta, chao: alta ? c.a[1] + 0.04 : 0, teto: (c.a[1] + c.b[1]) / 2 - 0.02 }; }
  pende(nome, lado) { if (this.n > 1 || this.n < 0 || !this.tem(nome)) return; const p = this.pecas.get(nome); if (p) { p.modo = 'solta'; p.w += 2 + Math.random() * 3; return; } const q = new Peca(this, nome, 'solta', lado); q.w = 2 + Math.random() * 2; this.pecas.set(nome, q); this.vers++; this.sujo = true; }
  parte(nome) { if (!this.tem(nome) || this.semVidros && this.v.S.capota && nome !== 'v_pb') return; this.fora.add(nome); this.vers++; const v = this.v, g = this.g, c = caixa(v.kind, nome), d = g.camera.position.distanceTo(v.pos); if (d > 70) return; for (let i = 0; i < 16; i++) { v.world(t1.set(c.a[0] + (c.b[0] - c.a[0]) * Math.random(), c.a[1] + (c.b[1] - c.a[1]) * Math.random(), c.a[2] + (c.b[2] - c.a[2]) * Math.random()), t2); g.fx.smoke.add({ x: t2.x, y: t2.y, z: t2.z, vx: v.vel.x * 0.4 + (Math.random() - 0.5) * 3, vy: Math.random() * 2, vz: v.vel.z * 0.4 + (Math.random() - 0.5) * 3, l: 0.9 + Math.random() * 0.7, s0: 0.035, s1: 0.035, r: 0.75, g: 0.86, b: 0.86, a: 0.95, grav: 9.8, drag: 0.3, floor: v.pos.y + 0.03 }); } g.audio.ruido?.('v_vidro', 0.7 / (1 + d * 0.05)); }
  larga(nome, forca = 1) {
    if (!this.tem(nome)) return; const v = this.v, g = this.g, p = this.pecas.get(nome); if (this.n === 0 || this.n === 1) { const b = carGeo(v.kind, this.n), P = this.prop[this.n], geo = extrai(b, P?.pos, P?.nor, [b.userData.pecas[nome]]); this.mesh.updateMatrix(); m1.copy(this.mesh.matrix); if (p) m1.multiply(p.m.matrix); const c = geo.boundingSphere.center; t3.copy(c).setY(c.y - 0.3).applyQuaternion(v.quat).normalize().multiplyScalar((1.2 + Math.random() * 2) * forca); if (nome === 'capo') t3.addScaledVector(v.fwd, -v.speed * 0.35); t3.y = Math.abs(t3.y) + (1.4 + Math.random() * 2) * forca; t3.addScaledVector(v.vel, 0.82); if (geo.index.count) g.desenho.soltas.push(new Voa(g, this, nome, geo, m1.clone(), t3)); else geo.dispose(); }
    if (p) { p.fim(); this.pecas.delete(nome); } this.fora.add(nome); this.vers++; this.sujo = true;
  }
  // Tudo pelos ares (explosão)
  rebenta() { if (this.v.S.capota && !this.aberta) { this.pecas.get('capota')?.fim(); this.pecas.delete('capota'); this.fora.add('capota').add('v_vt'); this.vers++; this.sujo = true; } for (const n of ['capo', 'mala', 'pfe', 'pfd', 'pte', 'ptd', 'pcf', 'pct']) if (Math.random() < 0.75) this.larga(n, 2.6); for (const n of ['v_pb', 'v_vt', 'v_fe', 'v_fd', 'v_te', 'v_td']) this.parte(n); this.mat.userData.uPart.value.set(1, 1, 1, 1); this.mat.userData.uGasto.value.set(0.9, 0, 0, 3); }
  // A blindagem que se vê (carros/blindado.js), só nos carros que a têm. calada: vinha de fábrica, por dentro da chapa
  blindagem() { const v = this.v, k = v.calada || v.S.police || !v.S.roof ? 0 : v.blinda | 0; if (this.nBl === k || (k && (this.n > 1 || this.n < 0 || !temGeo(v.kind, 0)))) return; this.nBl = k; this.bl?.fim(); this.bl = null; if (k) import('./blindado.js').then(m => { if (this.morto || this.nBl !== k) return; this.bl?.fim(); this.bl = new m.Blindado(this, k); }, () => { this.nBl = undefined; }); }
  anda(dt) { if (this.v.blinda || this.bl) this.blindagem(); if (this.pecas.size) for (const [k, p] of this.pecas) { const r = p.anda(dt); if (r === 'fecha') { p.fim(); this.pecas.delete(k); this.vers++; this.sujo = true; if (!p.mudo) this.somPorta('carroFecha'); } else if (r === 'pronta') { p.fim(); this.pecas.delete(k); this.aberta = !!p.alvo; this.vers++; this.sujo = true; this.somCapota(true); } else if (r === 'cai') this.larga(k); } if (this.sujo) { this.sujo = false; this.veste(); } }
  arranja() { for (const p of this.pecas.values()) p.fim(); this.pecas.clear(); this.aberta = this.capAlvo; this.fora.clear(); this.mossas.length = 0; this.esf = {}; this.liberta(); this.vers++; const u = this.mat.userData; u.uPart.value.set(0, 0, 0, 0); u.uGasto.value.set(...this.novoG); u.uDirt.value = 0; this.feito |= 2; this.veste(); }
  fim() { const D = this.g.desenho; if (D) for (let i = D.soltas.length - 1; i >= 0; i--) if (D.soltas[i].A === this) { D.soltas[i].fim(); D.soltas.splice(i, 1); } for (const p of this.pecas.values()) p.fim(); this.bl?.fim(); this.bl = null; this.g.scene.remove(this.mesh); this.liberta(); if (LIVRES.length < 48) LIVRES.push(this.mat); else this.mat.dispose(); this.morto = true; }
}

// ---------- Desenho por fotograma ----------
const LIM = { movel: [13, 40, 3], baixa: [17, 50, 4], media: [22, 62, 6], alta: [28, 78, 9], ultra: [38, 100, 14] }, CAPA = {}, BRANCO = new THREE.Color(1, 1, 1), ARDIDA = new THREE.Color(0.13, 0.11, 0.1);
export class WheelRenderer {
  constructor(game) {
    this.game = game; game.desenho = this; const q = game.qname || 'media'; [this.r0, this.r1, this.nPerto] = LIM[q] || LIM.media; this.k0 = 1; this.soltas = []; this.longe = new Longe(game, { movel: 90, baixa: 180, media: 260, alta: 360, ultra: 480 }[q] || 260); this.gente = new Ocupantes(game); this.vol = new AoVolante(game); this.jantes = new Map(); this.cJ = new Map(); this.M4 = new THREE.Matrix4(); this.A = new THREE.Matrix4(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.q = new THREE.Quaternion(); this.s = V(); this.p = V(); this.tt = game.time;
    rodasFinas(/movel|baixa|poupa/.test(game.qname) ? 1 : 1.6); this.jante('raios5'); this.media = this.im(rodaMedia(), 180, false); this.giro = this.im(rodaGiro(), 48, false); const d = new THREE.Mesh(VAZIO, game.M.carGlass); d.visible = false; game.scene.add(d);   // para o vidro ser compilado no arranque
  }
  im(geo, n, sombra) { const m = new THREE.InstancedMesh(geo, this.game.M.wheel, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, BRANCO); m.castShadow = sombra; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.cap = n; this.game.scene.add(m); return m; }
  jante(t) { let m = this.jantes.get(t); if (!m) this.jantes.set(t, m = this.im(rodaPerto(t), 40, false)); return m; }
  cor(S) { if (!S.corJ) return BRANCO; const k = S.tipo || S.nome; let c = this.cJ.get(k); if (!c) this.cJ.set(k, c = new THREE.Color(S.corJ[0] / 0.72, S.corJ[1] / 0.72, S.corJ[2] / 0.72)); return c; }
  roda(m, v, k, S, dz = 0) { const i = m.count; if (i >= m.cap) return; const F = k.furo || 0, cam = clamp((k.comp - 0.08) * 0.25, -0.03, 0.05) * k.side; this.p.set(k.x, k.ay - S.travel + k.comp, k.z + dz); this.e.set(k.side < 0 ? -k.rot : k.rot, k.steer + (k.side < 0 ? Math.PI : 0), cam); this.q.setFromEuler(this.e); const tw = k.rear ? S.tw : S.twf || S.tw; this.s.set(tw * (1 + F * 0.22), S.R * (1 - F * 0.05), S.R * (1 - F * 0.05)); this.A.compose(this.p, this.q, this.s); this.M4.multiplyMatrices(v.mesh.matrix, this.A); m.setMatrixAt(i, this.M4); m.setColorAt(i, v.dead ? ARDIDA : k.corJ || this.cor(S)); m.count++; }
  update(cam) {
    const g = this.game, C = cam.position, Lg = this.longe, eu = g.player?.car, noite = g.sky.night > 0.25; if (!this.pronto) { this.pronto = true; encomenda(); for (const v of g.vehicles) if (v.asp) { const d = v.rp.distanceTo(C); pedeGeo(v.kind, 2, d); if (d < this.r1) pedeGeo(v.kind, 1, d + 40); } trabalha(120, 300); } else trabalha(2.5);
    const dt = clamp(g.time - this.tt, 0, 0.1); this.tt = g.time; for (let i = this.soltas.length - 1; i >= 0; i--) if (!this.soltas[i].anda(dt) || this.soltas.length > 12) { this.soltas[i].fim(); this.soltas.splice(i, 1); }
    Lg.comeca(cam, (g.ph || 700) / (2 * Math.tan(cam.fov * Math.PI / 360))); this.gente.comeca(); this.vol.update(dt); for (const m of this.jantes.values()) m.count = 0; this.media.count = this.giro.count = 0; const r0 = this.r0 * this.k0, r1 = this.r1; let perto = 0;
    for (const v of g.vehicles) {
      const A = v.asp, d2 = v.rp.distanceToSquared(C); if (A) { const d = Math.sqrt(d2); A.mostra(v === eu || v.montra ? 0 : d2 < r0 * r0 * (A.n === 0 ? 1.21 : 1) * (A.aberta ? 2.6 : 1) ? 0 : d2 < r1 * r1 * (A.n < 2 && A.n >= 0 ? 1.15 : 1) ? 1 : 2, d); if (d < r0 * 2.4) pedeGeo(v.kind, 0, d + 30); else if (d < r1 * 1.6) pedeGeo(v.kind, 1, d + 20); if (A.n < 2) Lg.chao(v.kind, v.rp, v.rq, v.airT > 0.12); const uL = v.uL; if (A.n === 2) { const u = A.mat.userData; Lg.poe(A.aberta ? v.kind + 'A' : v.kind, v.rp, v.rq, u.uPaint.value, u.uPl.value[0], uL[1], uL[2], uL[6], uL[4] + uL[5] > 0.5 ? 1 : 0); continue; } if (noite && uL[2] > 0.1) Lg.luzes(v.kind, v.rp, v.rq, uL[2], 2); }
      if (!v.wheels || !v.wheels.length || d2 > 62500) continue; v.mesh.updateMatrix(); const S = v.S, n0 = A ? A.n === 0 : d2 < 900; if (n0) perto++; for (const k of v.wheels) { if (k.sai || k.fora) continue; const m = !n0 ? this.media : Math.abs(k.omega) > 44 ? this.giro : this.jante(k.aro || S.aro || 'raios5'); this.roda(m, v, k, S); if (S.duploE && k.rear) this.roda(m, v, k, S, -S.duploE); }
      if (A && (n0 || (A.aberta || S.aberto) && temGeo(v.kind, 0))) this.ocupa(v, A);
    }
    if (this.deitada) { const D = this.deitada, m = this.jante(D.S.aro || 'raios5'); if (m.count < m.cap) { m.setMatrixAt(m.count, D.m); m.setColorAt(m.count++, this.cor(D.S)); } }
    this.k0 = perto > this.nPerto ? Math.max(0.55, this.k0 - 0.03) : Math.min(1, this.k0 + 0.01); g.traffic?.desenha?.(Lg, cam); if (g.eco?.sem) Lg.pes(); Lg.acaba(); this.gente.acaba(); for (const m of [...this.jantes.values(), this.media, this.giro]) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
  // Condutor e passageiros, com as medidas do tecto de cada carro
  ocupa(v, A) {
    const u = carGeo(v.kind, 0).userData, L = u.lug; if (!L?.length || (!v.driver && !A.gente.length)) return; const k = l => { if (A.aberta) return 1; const h = u.roof ? u.roof(clamp(l[2] - 0.1, v.S.rr, v.S.rf)) - l[1] - 0.05 : 0.9; return clamp(h / 0.86, 0.72, 1); }; const g = this.game; /* no autódromo toda a gente leva fato e capacete */ if (v.S.capacete) { if (v.driver && v.driver !== 'player' && (!v.remoto || v.chofer)) this.gente.poe(v.mesh.matrix, L[0], v.S.figK || 1, 2, v.corCap ? CAPA[v.corCap] ||= new THREE.Color(v.corCap) : BRANCO, A.mat.userData.uPaint.value); return; } /* quem já lá vai de corpo inteiro (sentado.js) não se desenha duas vezes */ if (v.driver && v.driver !== 'player' && (!v.remoto || v.chofer) && !v.semCondutor && !sentados(v, 0)) { const P = tinta(g, condutor(g, v)), c = v.cond; this.gente.poe(v.mesh.matrix, L[0], k(L[0]), 0, P?.pele || c.pele, P?.roupa || (v.S.police ? this.farda() : c.roupa)); } for (const e of A.gente) if (L[e[0]] && !sentados(v, e[0])) { const P = tinta(g, pessoa(g, v, e)); this.gente.poe(v.mesh.matrix, L[e[0]], k(L[e[0]]), 1, P?.pele || e[1], P?.roupa || e[2]); }
  }
  farda() { return this.cF || (this.cF = new THREE.Color('#22406b').multiplyScalar(0.6)); }
}
// Lugares ocupados ao acaso: n passageiros nos bancos que não são o do condutor
export function enche(v, n) { const L = v.S.tipo && temGeo(v.kind, 0) ? carGeo(v.kind, 0).userData.lug.length : 0, G0 = v.asp?.gente; if (!G0) return; G0.length = 0; const N = L || v.S.lugares; for (let i = 1; i < N && G0.length < n; i++) if (Math.random() < (n - G0.length) / (N - i)) G0.push([i, (Math.random() * 6) | 0, (Math.random() * 10) | 0]); }
// Um carro para montra ou menu: grupo com corpo, vidro e rodas, sem física
export function montra(game, tipo, cor, o = {}) {
  const S = SPECS[tipo], b = carGeo(tipo, 0), u = b.userData, mat = game.M.makeCar(cor), grupo = new THREE.Group(), uu = mat.userData; uu.uDirt.value = o.sujo || 0; uu.uGasto.value.set(...(o.gasto || (S.velho ? [0.3, 0.08, 0.3, 4] : [0, 0.4, 0, 0]))); placaUV(o.matricula || 'MA-00-00-AA', uu.uPl.value[0]); cel(S.autoc ? 'nada' : 'frase0', uu.uPl.value[1]); cel(S.autoc ? 'nada' : 'destino0', uu.uPl.value[2]); const ix = S.capota ? indices(b, new Set(['capota', 'v_vt', 'v_fe', 'v_fd'])) : { nOp: u.nOp, total: u.total }; const a = new THREE.Mesh(troco(b, 0, ix.nOp, ix.attr), mat); a.castShadow = a.receiveShadow = true; grupo.add(a); if (ix.total > ix.nOp) grupo.add(new THREE.Mesh(troco(b, ix.nOp, ix.total - ix.nOp, ix.attr), game.M.carGlass));
  for (const z of [S.zf, S.zr, ...(S.duploE ? [S.zr - S.duploE] : [])]) for (const s of [1, -1]) { const w = new THREE.Mesh(rodaPerto(S.aro), game.M.wheel); w.position.set(s * (S.W / 2 - S.tw / 2 - 0.02), S.R, z); w.scale.set(S.tw, S.R, S.R); if (s < 0) w.rotation.y = Math.PI; w.castShadow = true; grupo.add(w); } grupo.userData = { mat, S, cor: c => uu.uPaint.value.set(c), fim: () => { mat.dispose(); grupo.parent?.remove(grupo); } }; return grupo;
}
