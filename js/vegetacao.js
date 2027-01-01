// Palmeiras, árvores, imbondeiros e capim.
// Cada planta existe duas vezes: o modelo completo, só para as que estão perto da câmara (uma lista curta que se refaz
// três vezes por segundo), e um modelo simples em blocos parados, que se vê ao longe. O material apaga cada exemplar do
// lado errado da distância uPl, por isso nunca aparecem os dois ao mesmo tempo. O capim é um tapete que anda com a câmara.
import * as THREE from 'three';
import { GB, shade } from './geo.js';
import { rng, clamp, fbm, hash2 } from './util.js';
import { OX, OZ, FX, FZ, LADO, plano } from './mapa.js';
import { tapaLinha } from './linha/traco.js';
import { ocupado, pisado } from './beira.js';
import { FLOR } from './brio.js';

const UV = 0.055, FOLHA = [[UV, UV], [1 - UV, UV], [1 - UV, 1 - UV], [UV, 1 - UV]], BRANCO = [0.02, 0.98];
// Copa: cartões de folhas virados para todos os lados, mais escuros por dentro e por baixo
function copa(f, cx, cy, cz, rx, ry, n, s, r) {
  for (let k = 0; k < n; k++) { const u = r() * 2 - 1, a = r() * 6.28, q = Math.sqrt(1 - u * u), d = 0.62 + r() * 0.38, m = [Math.cos(a) * q, u, Math.sin(a) * q], x = cx + m[0] * rx * d, y = cy + m[1] * ry * d, z = cz + m[2] * rx * d, t = r() * 3.14, e = (r() - 0.5) * 1.4, ax = Math.cos(t) * s, az = Math.sin(t) * s, l = 0.55 + 0.5 * (m[1] * 0.5 + 0.5) * d, up = [-Math.sin(t) * Math.sin(e) * s, Math.cos(e) * s, Math.cos(t) * Math.sin(e) * s];
    f.quad([x - ax - up[0], y - up[1], z - az - up[2]], [x + ax - up[0], y - up[1], z + az - up[2]], [x + ax + up[0], y + up[1], z + az + up[2]], [x - ax + up[0], y + up[1], z - az + up[2]], [m[0], m[1] * 0.8 + 0.4, m[2]], FOLHA, [l, l, l]); }
}
// Tronco pintado sem textura dentro do material das folhas: aponta para o canto branco da imagem
const liso = (g, uv, f) => { const n = g.count; f(); for (let k = n; k < g.count; k++) { g.u[k * 2] = uv[0]; g.u[k * 2 + 1] = uv[1]; } };
const TOPO = [Math.sin(1.4) * 0.75, 8.2, 0];
function palma(f, n, S, L0, w) {
  for (let k = 0; k < n; k++) { const a = k * 2.39996, el = 0.95 - (k / n) * 1.5, L = L0 + (k % 3) * 0.3, cx = Math.cos(a), cz = Math.sin(a); let prev = null;
    for (let s = 0; s <= S; s++) { const q = s / S, r = L * q * (0.55 + 0.45 * Math.cos(el * 0.8)), y = TOPO[1] + Math.sin(el) * L * q * 0.7 - q * q * (1.5 + (1 - el) * 0.7), sx = -cz * w, sz = cx * w, l = 0.75 + q * 0.3, c = [l, l, l], i0 = f.vert(TOPO[0] + cx * r + sx, y - 0.16, cz * r + sz, cx * 0.25 + sx * 0.5, 0.85, cz * 0.25 + sz * 0.5, 0, q, c), i1 = f.vert(TOPO[0] + cx * r, y, cz * r, 0, 1, 0, 0.5, q, c), i2 = f.vert(TOPO[0] + cx * r - sx, y - 0.16, cz * r - sz, cx * 0.25 - sx * 0.5, 0.85, cz * 0.25 - sz * 0.5, 1, q, c); if (prev) f.i.push(prev[0], prev[1], i0, prev[1], i1, i0, prev[1], prev[2], i1, prev[2], i2, i1); prev = [i0, i1, i2]; } }
}
const corte = (g, x, y, r, n) => { const c = [0.62, 0.44, 0.25], m = g.vert(x, y, 0, 0, -1, 0, 0, 0, [0.42, 0.28, 0.15]), a = []; for (let k = 0; k <= n; k++) a.push(g.vert(x + Math.cos(k / n * 6.2832) * r, y, Math.sin(k / n * 6.2832) * r, 0, -1, 0, 0, 0, c)); for (let k = 0; k < n; k++) g.i.push(m, a[k], a[k + 1]); };
function modelos(Q) {
  const G = {};
  { const t = new GB(), pts = [], rad = []; for (let k = 0; k <= 9; k++) { const q = k / 9; pts.push([Math.sin(q * 1.4) * 0.75, q * 8.2, 0]); rad.push(0.25 - q * 0.11 + (k ? 0 : 0.1)); } t.tube(pts, rad, 7, k => shade('#8b7458', 0.7 + (k % 2) * 0.22)); corte(t, 0, 0, 0.35, 7); const f = new GB(); palma(f, Q.fronds, 5, 3.5, 0.62);
    const l = new GB(); liso(l, [0.5, 0.5], () => l.tube([pts[0], pts[4], pts[9]], [0.31, 0.2, 0.15], 4, [0.95, 0.75, 1.5])); palma(l, 7, 2, 3.7, 0.8); G.palms = { perto: [t, f], longe: l, raio: 5.2, alto: 5 }; }
  { const r = rng(4), t = new GB(), f = new GB(), b = shade('#5d4a38', 0.75); t.tube([[0, -0.3, 0], [0.05, 1.4, 0], [0, 2.6, 0.05], [0.1, 4, 0]], [0.26, 0.18, 0.16, 0.08], 7, b); corte(t, 0, -0.3, 0.26, 7); for (let k = 0; k < 5; k++) { const a = k * 1.26; t.tube([[0, 2.3 + k * 0.15, 0], [Math.cos(a), 3.5, Math.sin(a)], [Math.cos(a) * 1.9, 4.3, Math.sin(a) * 1.9]], [0.1, 0.07, 0.03], 5, b); } copa(f, 0, 4.6, 0, 2.6, 1.6, Q.leaves, 0.95, r);
    const l = new GB(), q = rng(5); liso(l, BRANCO, () => l.tube([[0, -0.3, 0], [0.04, 3.8, 0]], [0.25, 0.14], 3, b)); copa(l, 0, 4.6, 0, 2.1, 1.15, 9, 1.75, q); G.trees = { perto: [t, f], longe: l, raio: 3.8, alto: 3.4 }; }
  { const r = rng(8), t = new GB(), f = new GB(), l = new GB(), q0 = rng(9), b = shade('#8b7768', 1); const tr = (g, n) => g.tube([[0, -0.6, 0], [0, 0.6, 0], [0, 2.5, 0], [0.1, 5, 0], [0, 6.6, 0]], [2.2, 1.75, 1.6, 1.45, 0.9], n, k => shade('#8b7768', 0.72 + k * 0.05)); tr(t, 13); liso(l, BRANCO, () => tr(l, 7));
    for (let k = 0; k < 8; k++) { const a = k * 0.785 + r() * 0.4, L = 2.6 + r() * 1.6, y = 5.4 + r() * 1.2, e = [Math.cos(a) * L * 1.35, y + 3 + r(), Math.sin(a) * L * 1.35], ramo = [[Math.cos(a) * 0.6, y - 0.4, Math.sin(a) * 0.6], [Math.cos(a) * L * 0.7, y + 1.1, Math.sin(a) * L * 0.7], e]; t.tube(ramo, [0.5, 0.27, 0.09], 6, b); liso(l, BRANCO, () => l.tube(ramo, [0.5, 0.27, 0.07], 3, b)); for (let q = 0; q < 2; q++) { const a2 = a + (q - 0.5) * 1.3; t.tube([[Math.cos(a) * L * 0.8, y + 1.4, Math.sin(a) * L * 0.8], [Math.cos(a) * L * 0.8 + Math.cos(a2) * 1.7, y + 3.1 + r(), Math.sin(a) * L * 0.8 + Math.sin(a2) * 1.7]], [0.17, 0.04], 5, b); } copa(f, e[0], e[1] + 0.2, e[2], 1.5, 0.8, 7, 0.85, r); copa(l, e[0], e[1] + 0.2, e[2], 1.2, 0.5, 2, 1.6, q0); }
    G.baobabs = { perto: [t, f], longe: l, raio: 8, alto: 5.5 }; }
  { const f = new GB(); for (let k = 0; k < 3; k++) { const a = k * 1.05, x = Math.cos(a) * 0.6, z = Math.sin(a) * 0.6; f.quad([-x, 0, -z], [x, 0, z], [x, 1, z], [-x, 1, -z], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1]); } G.capim = f; }
  { const f = new GB(), r = rng(12); copa(f, 0, 0.5, 0, 0.62, 0.42, 6, 0.6, r); G.moita = f; }
  return G;
}

const M4 = new THREE.Matrix4(), Qt = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), acaso = (x, z) => Math.abs(Math.sin(x * 12.9 + z * 78.2)) * 43758.5 % 1;
// Ponto e grossura do tronco de uma palmeira da lista (q = 0 no pé, 1 na copa), já com a volta e o tamanho de cada uma
export function noTronco(p, q) { const h = acaso(p[0], p[2]), a = h * 6.28, l = Math.sin(q * 1.4) * 0.75 * p[3]; return [p[0] + Math.cos(a) * l, p[1] + q * 8.2 * p[3] * (0.9 + h * 0.25), p[2] - Math.sin(a) * l, (0.25 - q * 0.11) * p[3]]; }
class Plantas {
  constructor(c) {
    this.c = c; const Q = c.Q, M = c.M, G = modelos(Q), R = this.R = Q.planta || 80, cena = c.scene; this.t = 9; this.tipos = []; M.uFim.value = Math.min(640, Q.far * 0.55);
    const max = { palms: 190, trees: Math.round(200 + R), baobabs: 26 }, matL = { palms: M.palmL, trees: M.leafL, baobabs: M.leafL }, matP = { palms: [M.tronco, M.palm], trees: [M.tronco, M.leaf], baobabs: [M.tronco, M.leaf] };
    for (const k of ['palms', 'trees', 'baobabs']) {
      const L = c[k], n = L.length; if (!n) continue; const T = { k, L, n, mov: null, vaga: new Int16Array(n).fill(-1), ult: [], bm: [], bj: new Uint16Array(n), mat: new Float32Array(n * 16), cor: new Float32Array(n * 3), cel: new Map(), max: Math.min(max[k], n) }; this.tipos.push(T);
      L.forEach((p, i) => { const h = acaso(p[0], p[2]); Qt.setFromAxisAngle(Y, h * 6.28); M4.compose(P.set(p[0], p[1], p[2]), Qt, S.set(p[3], p[3] * (0.9 + h * 0.25), p[3])).toArray(T.mat, i * 16); const fl = FLOR[p[4] || 0]; T.cor.set(fl ? [fl[0] * (0.85 + h * 0.3), fl[1] * (0.85 + h * 0.3), fl[2] * (0.85 + h * 0.3)] : [0.8 + h * 0.4, 0.85 + h * 0.25, 0.75 + h * 0.3], i * 3); const q = this.cela(p[0], p[2]); (T.cel.get(q) || T.cel.set(q, []).get(q)).push(i); });
      T.perto = G[k].perto.map((g, a) => { const m = new THREE.InstancedMesh(g.build(), matP[k][a], T.max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (a) { m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); } m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; cena.add(m); return m; });
      // Ao longe: blocos parados de 320 m
      const geo = G[k].longe.build(), B = new Map(); L.forEach((p, i) => { const q = Math.floor((p[0] - OX) / 320) * 32 + Math.floor((p[2] - OZ) / 320); (B.get(q) || B.set(q, []).get(q)).push(i); });
      for (const I of B.values()) { const m = new THREE.InstancedMesh(geo, matL[k], I.length); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(I.length * 3), 3); I.forEach((i, j) => { T.bm[i] = m; T.bj[i] = j; m.instanceMatrix.array.set(T.mat.subarray(i * 16, i * 16 + 16), j * 16); m.instanceColor.array.set(T.cor.subarray(i * 3, i * 3 + 3), j * 3); }); m.receiveShadow = false; m.castShadow = false; m.matrixAutoUpdate = false; m.computeBoundingSphere(); m.boundingSphere.radius += 9; m.userData.far = M.uFim.value; cena.add(m); c.longe.push(m); }
    }
    this.relva(G, Q, M);
  }
  cela(x, z) { return Math.floor((x - OX) / 64) * 64 + Math.floor((z - OZ) / 64); }
  // Muda uma planta de posição (js/estragos/arvores.js): na lista, na malha de perto e no bloco que se vê ao longe
  poe(T, i, m) { T.mat.set(m, i * 16); const n = T.vaga[i], B = T.bm[i], j = T.bj[i] * 16; if (n >= 0) for (const q of T.perto) { q.instanceMatrix.array.set(m, n * 16); q.instanceMatrix.needsUpdate = true; } B.instanceMatrix.array.set(m, j); if (B.instanceMatrix.updateRanges.length < 40) B.instanceMatrix.addUpdateRange(j, 16); else B.instanceMatrix.clearUpdateRanges(); B.instanceMatrix.needsUpdate = true; }
  // Tapete de capim: uma grelha de células que dá a volta sobre si mesma; ao andar só se semeia a fila nova
  relva(G, Q, M) {
    const N = this.N = Q.relva || 32, p = this.passo = 4.2, C = this.c.scene; M.uRelva.value = N * p / 2; this.gi = this.gj = 1e6; this.vazio = new Float32Array(16); const faz = (g, mat) => { const m = new THREE.InstancedMesh(g.build(), mat, N * N); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.array.fill(0); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * N * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.receiveShadow = true; m.frustumCulled = false; C.add(m); return m; };
    this.capim = faz(G.capim, M.grass); this.moita = faz(G.moita, M.leaf);
  }
  semeia(i, j) {
    const N = this.N, p = this.passo, k = ((j % N + N) % N) * N + (i % N + N) % N, c = this.c, a = hash2(i, j), b = hash2(i + 911, j + 77), x = (i + a) * p, z = (j + b) * p, A = this.capim, B = this.moita; let t = 0, y = 0;
    if (x > OX + 8 && z > OZ + 8 && x < FX - 4 && z < FZ - 4 && !plano(x, z) && (y = c.height(x, z)) > 0.55 && !c.rapado?.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < q[2]) && !tapaLinha(x, z, 0, -0.9)) { const o = ocupado(c, x, z), d = fbm(x * 0.021, z * 0.021, 3), h = hash2(i + 5, j + 3001), areia = c.areal[Math.round((z - OZ) / 6.4) * 401 + Math.round((x - OX) / 6.4)] > 110; if (o !== 1 && h < (o === 2 ? 0.1 : areia ? 0.1 : clamp((d - 0.3) * 3.4, 0.08, 0.95) * (1 - pisado(c, x, z) * 0.9)) && Math.abs(c.height(x + 2, z) - y) + Math.abs(c.height(x, z + 2) - y) < 2.6) { const q = c.nearPath(x, z); if (!q || q.d > q.hw + 2.6) t = !areia && hash2(i + 77, j + 9) < 0.09 ? 2 : 1; } }
    const s = 0.7 + hash2(i + 31, j + 17) * 1.05, h = hash2(i + 3, j + 41); if (t) { Qt.setFromAxisAngle(Y, h * 6.28); M4.compose(P.set(x, y - 0.06, z), Qt, S.set(s, s * (0.75 + h * 0.5), s)); } M4.toArray(this._m ||= new Float32Array(16)); A.instanceMatrix.array.set(t === 1 ? this._m : this.vazio, k * 16); B.instanceMatrix.array.set(t === 2 ? this._m : this.vazio, k * 16);
    const v = fbm(x * 0.0045 * 1.1, z * 0.0045 * 1.1, 2), cor = [0.92 - v * 0.42 + h * 0.2, 0.95 + h * 0.14, 0.72 + h * 0.3]; A.instanceColor.array.set(cor, k * 3); B.instanceColor.array.set([0.75 + h * 0.35, 0.8 + h * 0.3, 0.7 + h * 0.3], k * 3);
  }
  update(dt, cam) {
    const c = cam.position, N = this.N, gi = Math.floor(c.x / this.passo) - (N >> 1), gj = Math.floor(c.z / this.passo) - (N >> 1);
    if (gi !== this.gi || gj !== this.gj) { const di = gi - this.gi, dj = gj - this.gj; if (Math.abs(di) >= N || Math.abs(dj) >= N) { for (let j = gj; j < gj + N; j++) for (let i = gi; i < gi + N; i++) this.semeia(i, j); } else { for (let j = gj; j < gj + N; j++) for (let i = gi; i < gi + N; i++) if (i < this.gi || i >= this.gi + N || j < this.gj || j >= this.gj + N) this.semeia(i, j); } this.gi = gi; this.gj = gj; for (const m of [this.capim, this.moita]) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    this.t += dt; if (this.t < 0.3 && this.px !== undefined && Math.hypot(c.x - this.px, c.z - this.pz) < 7) return; this.t = 0; this.px = c.x; this.pz = c.z; const R = this.R + 8, R2 = R * R;
    for (const T of this.tipos) { let n = 0; const a0 = Math.floor((c.x - R - OX) / 64), a1 = Math.floor((c.x + R - OX) / 64), b0 = Math.floor((c.z - R - OZ) / 64), b1 = Math.floor((c.z + R - OZ) / 64), [A, B] = T.perto, V = T.vaga; for (const i of T.ult) V[i] = -1; T.ult.length = 0; const mete = i => { const m = T.mat.subarray(i * 16, i * 16 + 16); A.instanceMatrix.array.set(m, n * 16); B.instanceMatrix.array.set(m, n * 16); B.instanceColor.array.set(T.cor.subarray(i * 3, i * 3 + 3), n * 3); V[i] = n++; T.ult.push(i); }; /* as que caíram contam pelo sítio onde estão */ if (T.mov?.size) for (const [i, p] of T.mov) if ((p.x - c.x) ** 2 + (p.z - c.z) ** 2 <= R2 && n < T.max) mete(i); for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const I = T.cel.get(a * 64 + b); if (!I) continue; for (const i of I) { const p = T.L[i], dx = p[0] - c.x, dz = p[2] - c.z; if (dx * dx + dz * dz > R2 || n >= T.max || T.mov?.has(i)) continue; mete(i); } } A.count = B.count = n; A.visible = B.visible = n > 0; A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = B.instanceColor.needsUpdate = true; }
  }
}

// Savana à volta dos bairros: acácias em manchas, coqueiros junto ao mar, imbondeiros de longe a longe
function savana(c) {
  const r = c.r, L = LADO, longeDe = (A, x, z, d) => A.every(p => Math.hypot(p[0] - x, p[2] - z) > d);
  for (let k = 0; k < 5200; k++) {
    const x = r.range(OX + 20, FX - 12), z = r.range(OZ + 20, FZ - 12), q = r(), s = r(), t = r() /* cinco sorteios por tentativa, sempre: um largo novo só mexe nas plantas dele */; if (plano(x, z)) continue; const y = c.height(x, z); if (y < 0.9) continue;
    const o = ocupado(c, x, z); if (o === 1 || (o === 2 && q > 0.3)) continue; const sl = Math.abs(c.height(x + 3, z) - y) + Math.abs(c.height(x, z + 3) - y); if (sl > 2.4) continue;
    const n = c.nearPath(x, z); if (n && n.d < n.hw + 5 || tapaLinha(x, z, 2)) continue; if (c.livre?.some(l => Math.hypot(l[0] - x, l[1] - z) < l[2])) continue; const mata = fbm(x * 0.009 + 30, z * 0.009 + 7, 3);
    if (y < 4.6 && q < 0.45 && longeDe(c.palms.slice(-60), x, z, 4)) c.palms.push([x, y - 0.12, z, 0.75 + 0.45 * t]);
    else if (o !== 2 && s < 0.075 && y > 4 && longeDe(c.baobabs, x, z, 46) && c.baobabs.length < 86) c.baobabs.push([x, y - 0.2, z, 0.7 + 0.65 * t]);
    else if (q < clamp((mata - 0.38) * 3, 0.06, 0.8)) c.trees.push([x, y - 0.1, z, 0.6 + 0.55 * t]);
  }
}
export function vegetacao(c) {
  savana(c); for (const L of [c.palms, c.trees, c.baobabs]) for (let k = L.length - 1; k >= 0; k--) if (c.naVia(L[k][0], L[k][2])) L.splice(k, 1); /* nenhuma árvore no meio da estrada */ c.plantaI = c.cyls.length; for (const p of c.palms) c.cyls.push([p[0], p[1] + 3, p[2], 0.24, 3.2]); for (const p of c.trees) c.cyls.push([p[0], p[1] + 1.5, p[2], 0.22 * p[3], 1.7]); for (const p of c.baobabs) c.cyls.push([p[0], p[1] + 3, p[2], 1.65 * p[3], 3.6]);
  c.plantas = new Plantas(c);
}
