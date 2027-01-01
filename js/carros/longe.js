// Carros ao longe: um só desenho para todos. A geometria de cada modelo (nível 2) fica guardada numa textura e cada carro é uma
// instância com o seu modelo, cor, matrícula e luzes. À noite, os faróis e farolins são pontos de luz, também num só desenho.
// A sombra ao sol de todos os carros (perto e longe) usa estas mesmas formas simples: um desenho, sem manchas na chapa.
import * as THREE from 'three';
import { carGeo, temGeo, pedeGeo, SPECS } from '../carbody.js';
import { SOMA } from '../materials.js';

const LARG = 1024, ALT = 92, VERT = 960, CAMADA = 5, SOMB = 72;
const r = Math.round, byte = v => Math.max(0, Math.min(255, r(v)));

export class Longe {
  constructor(game, cap) {
    this.g = game; this.cap = cap; this.n = 0; this.fim = 0; this.onde = new Map(); this.dados = new Float32Array(LARG * ALT * 4);
    const t = this.tex = new THREE.DataTexture(this.dados, LARG, ALT, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    const geo = new THREE.BufferGeometry(); const zeros = new THREE.BufferAttribute(new Float32Array(VERT * 3), 3); geo.setAttribute('position', zeros); geo.setAttribute('normal', zeros); const A = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
    this.aI = A(); this.aJ = A(); this.aK = A(); geo.setAttribute('aI', this.aI); geo.setAttribute('aJ', this.aJ); geo.setAttribute('aK', this.aK); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = this.m = new THREE.InstancedMesh(geo, game.M.carLonge(t, LARG), cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; game.scene.add(m);
    // Sombras: numa camada que só a luz do sol vê
    const gs = new THREE.BufferGeometry(); gs.setAttribute('position', zeros); gs.setAttribute('normal', zeros); this.sI = new THREE.InstancedBufferAttribute(new Float32Array(SOMB * 4), 4); this.sI.setUsage(THREE.DynamicDrawUsage); gs.setAttribute('aI', this.sI); gs.boundingSphere = geo.boundingSphere; const s = this.s = new THREE.InstancedMesh(gs, game.M.prop, SOMB); s.instanceMatrix.setUsage(THREE.DynamicDrawUsage); s.customDepthMaterial = game.M.carSombra(t, LARG); s.layers.set(CAMADA); s.castShadow = true; s.frustumCulled = false; s.count = 0; game.scene.add(s); this.ns = 0;
    // Mancha escura e macia no chão, por baixo de cada carro
    const gc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), c = this.c = new THREE.InstancedMesh(gc, game.M.carChao(), cap); c.instanceMatrix.setUsage(THREE.DynamicDrawUsage); c.frustumCulled = false; c.renderOrder = 1; c.count = 0; game.scene.add(c); this.nc = 0;
    // Halos de noite
    const hn = this.hn = cap * 2, hg = new THREE.BufferGeometry(); this.hp = new THREE.BufferAttribute(new Float32Array(hn * 3), 3); this.hc = new THREE.BufferAttribute(new Float32Array(hn * 4), 4); this.hp.setUsage(THREE.DynamicDrawUsage); this.hc.setUsage(THREE.DynamicDrawUsage); hg.setAttribute('position', this.hp); hg.setAttribute('c', this.hc); hg.setDrawRange(0, 0); hg.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.hu = { t: { value: game.T.glow }, h: { value: 700 } }; const hm = this.hm = new THREE.Points(hg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...SOMA, uniforms: this.hu, vertexShader: 'attribute vec4 c; uniform float h; varying vec3 vc; void main(){ vc=c.rgb; vec4 p=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=clamp(c.a*h/max(-p.z,.5),1.6,90.); vec4 k=projectionMatrix*vec4(p.xy,min(p.z+c.a*.8,-.3),1.); gl_Position.z=k.z/k.w*gl_Position.w; }', fragmentShader: 'uniform sampler2D t; varying vec3 vc; void main(){ gl_FragColor=vec4(vc*texture2D(t,gl_PointCoord).a,1.); }' })); hm.frustumCulled = false; hm.renderOrder = 58; hm.visible = false; game.scene.add(hm); this.h = 0;
  }
  // Sítio do modelo na textura; se ainda não houver, encomenda-o e devolve null
  tem(t) {
    let o = this.onde.get(t); if (o) return o; if (!SPECS[t]) return null; if (!temGeo(t, 2)) { pedeGeo(t, 2); return null; }
    const g = carGeo(t, 2), I = g.index.array, P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, U = g.attributes.uv.array, E = g.attributes.aMat.array, S = SPECS[t], D = this.dados, n = I.length; if (n > VERT || (this.fim + n) * 2 > LARG * ALT) { if (!this.cheio) { this.cheio = 1; console.warn('carros ao longe: sem espaço para', t, n); } return null; }
    let k = this.fim * 8; const put = (x, y, z, nx, ny, nz, c0, c1, c2, u, v, m, ru, tp, lz) => { D[k] = x; D[k + 1] = y; D[k + 2] = z; D[k + 3] = Math.floor(ru * 15 + 0.2) + 16 * r(m * 15) + 256 * r(tp * 2) + 8192 * r(lz); D[k + 4] = byte((nx + 1) * 127.5) + 256 * byte((ny + 1) * 127.5) + 65536 * byte((nz + 1) * 127.5); D[k + 5] = byte(c0 * 255) + 256 * byte(c1 * 255) + 65536 * byte(c2 * 255); D[k + 6] = u; D[k + 7] = v; k += 8; };
    for (const i of I) { const a = i * 3, b = i * 2, e = i * 4; put(P[a], P[a + 1], P[a + 2], N[a], N[a + 1], N[a + 2], C[a], C[a + 1], C[a + 2], U[b], U[b + 1], E[e], E[e + 1], E[e + 2], E[e + 3]); }
    o = [this.fim * 2, n, S.W + 0.75, S.L + 0.8]; this.fim += n; this.onde.set(t, o); this.tex.needsUpdate = true; return o;
  }
  comeca(cam, h) { this.n = 0; this.h = 0; this.ns = this.nc = 0; const sl = this.g.sky.light?.shadow.camera.layers; if (sl && !(sl.mask & (1 << CAMADA))) sl.enable(CAMADA); const e = cam.matrixWorld.elements; this.cx = e[12]; this.cy = e[13]; this.cz = e[14]; this.fx = -e[8]; this.fy = -e[9]; this.fz = -e[10]; this.hu.h.value = h; this.rs2 = (this.g.sky.shadowR * 1.7) ** 2; }
  // farois 0..1, tras 0..1 (travão), pisca 0..3, sirene 0/1. q: quaternião {x, y, z, w}
  poe(t, p, q, cor, pl, farois = 0, tras = 0, pisca = 0, sirene = 0) {
    const o = this.onde.get(t) || this.tem(t); if (!o) return false; const dx = p.x - this.cx, dy = p.y - this.cy, dz = p.z - this.cz; if (dx * this.fx + dy * this.fy + dz * this.fz < -9 || this.n >= this.cap) return true;
    const i = this.n++, a = i * 4; this.matriz(this.m.instanceMatrix.array, i * 16, p, q); const d2 = dx * dx + dz * dz; if (d2 < 21000) this.mancha(o, p, q); if (d2 < this.rs2) this.sombra(o, p, q);
    const I = this.aI.array, J = this.aJ.array, K = this.aK.array; I[a] = o[0]; I[a + 1] = o[1]; I[a + 2] = 0; I[a + 3] = Math.min(0.49, farois * 0.49) + (tras > 0.6 ? 4 : tras > 0.1 ? 1 : 0) + 8 * pisca + 32 * sirene; J[a] = cor.r; J[a + 1] = cor.g; J[a + 2] = cor.b; J[a + 3] = 1; if (pl) { K[a] = pl.x; K[a + 1] = pl.y; K[a + 2] = pl.z; K[a + 3] = pl.w; }
    if (farois > 0.3) this.luzes(t, p, q, tras); return true;
  }
  matriz(M, k, p, q) {
    const x2 = q.x + q.x, y2 = q.y + q.y, z2 = q.z + q.z, xx = q.x * x2, xy = q.x * y2, xz = q.x * z2, yy = q.y * y2, yz = q.y * z2, zz = q.z * z2, wx = q.w * x2, wy = q.w * y2, wz = q.w * z2;
    M[k] = 1 - yy - zz; M[k + 1] = xy + wz; M[k + 2] = xz - wy; M[k + 3] = 0; M[k + 4] = xy - wz; M[k + 5] = 1 - xx - zz; M[k + 6] = yz + wx; M[k + 7] = 0; M[k + 8] = xz + wy; M[k + 9] = yz - wx; M[k + 10] = 1 - xx - yy; M[k + 11] = 0; M[k + 12] = p.x; M[k + 13] = p.y; M[k + 14] = p.z; M[k + 15] = 1;
  }
  sombra(o, p, q) { if (this.ns >= SOMB) return; const i = this.ns++, a = i * 4, I = this.sI.array; this.matriz(this.s.instanceMatrix.array, i * 16, p, q); I[a] = o[0]; I[a + 1] = o[1]; }
  // Nos telemóveis mais fracos o sol não faz sombras (js/economia.js): para ninguém parecer a voar, cada pessoa e cada mota leva a sua mancha
  pe(x, y, z, a, b, yaw) { if (this.nc >= this.cap) return; const M = this.c.instanceMatrix.array, k = this.nc++ * 16, s = Math.sin(yaw), c = Math.cos(yaw); M.fill(0, k, k + 16); M[k] = c * a; M[k + 2] = -s * a; M[k + 5] = 1; M[k + 8] = s * b; M[k + 10] = c * b; M[k + 12] = x; M[k + 13] = y + 0.03; M[k + 14] = z; M[k + 15] = 1; }
  pes() {
    const g = this.g, p = g.player; if (p && !p.car && !g.n?.vista) { const s = p.pos.y; if (p.grounded || !(this.peY > s - 6)) this.peY = s; this.pe(p.pos.x, Math.min(s, this.peY), p.pos.z, 0.62, 0.62, p.yaw || 0); }
    for (const e of g.peds.list) if (e.dc < 34 && e.visto && !e.gone) { const c = e.st === 'rag' ? 1.3 : 0.62; this.pe(e.pos.x, e.pos.y, e.pos.z, c, c, e.yaw || 0); }
    for (const m of g.motos || []) if (m.root?.visible && (m.pos.x - this.cx) ** 2 + (m.pos.z - this.cz) ** 2 < 1600) this.pe(m.pos.x, m.pos.y, m.pos.z, 0.62, 2, m.yaw || 0);
  }
  mancha(o, p, q) { if (this.nc >= this.cap) return; const M = this.c.instanceMatrix.array, k = this.nc++ * 16; this.matriz(M, k, p, q); M[k + 12] += M[k + 4] * 0.06; M[k + 13] += M[k + 5] * 0.06; M[k + 14] += M[k + 6] * 0.06; for (let e = 0; e < 3; e++) { M[k + e] *= o[2]; M[k + 8 + e] *= o[3]; } }
  // Sombra ao sol e mancha no chão de um carro que se desenha de perto
  chao(t, p, q, noAr) { const o = this.onde.get(t) || this.tem(t); if (!o) return false; if (!noAr) this.mancha(o, p, q); this.sombra(o, p, q); return true; }
  // Halos dos faróis (para quem os vê de frente) e dos farolins (para quem vai atrás)
  luzes(t, p, q, tras, so = 0) {
    if (this.h + 2 > this.hn) return; const S = SPECS[t], x = q.x, y = q.y, z = q.z, w = q.w, fx = 2 * (x * z + w * y), fy = 2 * (y * z - w * x), fz = 1 - 2 * (x * x + y * y), lx = 1 - 2 * (y * y + z * z), lz = 2 * (x * z - w * y), dx = this.cx - p.x, dz = this.cz - p.z, d = Math.hypot(dx, dz) || 1, c = (dx * fx + dz * fz) / d, fr = c > 0; if (so && so !== (fr ? 1 : 2)) return; const F = fr ? S.front.h : S.back.t; if (!F) return; const u = (F[0] + F[1]) / 2, v = (F[2] + F[3]) / 2, L = (S.L / 2 + 0.1) * (fr ? 1 : -1), k = Math.abs(c); if (k < 0.12) return;
    const s = fr ? 0.55 + 1.5 * k : tras > 0.6 ? 1.1 : 0.62, A = fr ? 0.75 * k : (tras > 0.6 ? 0.9 : 0.4) * k; for (const e of [1, -1]) { const i = this.h++, a = i * 4, b = i * 3, P = this.hp.array, C = this.hc.array; P[b] = p.x + fx * L + lx * u * e; P[b + 1] = p.y + fy * L + v; P[b + 2] = p.z + fz * L + lz * u * e; C[a] = A; C[a + 1] = A * (fr ? 0.88 : 0.04); C[a + 2] = A * (fr ? 0.68 : 0.02); C[a + 3] = s; }
  }
  // Ponto de luz solto (rotativos das motas)
  halo(x, y, z, r, g, b, s) { if (this.h >= this.hn) return; const i = this.h++, a = i * 4, k = i * 3, P = this.hp.array, C = this.hc.array; P[k] = x; P[k + 1] = y; P[k + 2] = z; C[a] = r; C[a + 1] = g; C[a + 2] = b; C[a + 3] = s; }
  acaba() {
    const n = this.n, up = (a, s) => { a.clearUpdateRanges(); a.addUpdateRange(0, s); a.needsUpdate = true; }; this.m.count = n; this.m.visible = n > 0; if (n) { up(this.m.instanceMatrix, n * 16); up(this.aI, n * 4); up(this.aJ, n * 4); up(this.aK, n * 4); }
    this.s.count = this.ns; this.s.visible = this.ns > 0; if (this.ns) { up(this.s.instanceMatrix, this.ns * 16); up(this.sI, this.ns * 4); } this.c.count = this.nc; this.c.visible = this.nc > 0; if (this.nc) up(this.c.instanceMatrix, this.nc * 16);
    this.hm.visible = this.h > 0; if (this.h) { this.hm.geometry.setDrawRange(0, this.h); up(this.hp, this.h * 3); up(this.hc, this.h * 4); }
  }
}
