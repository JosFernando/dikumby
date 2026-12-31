// O que ajuda a correr: a linha do piloto pintada no chão, que muda de cor conforme se vai depressa de mais, e o fantasma do melhor tempo.
import * as THREE from 'three';
import { U } from '../materials.js';
import { G } from '../physics.js';
import { carGeo } from '../carbody.js';
import { GB } from '../geo.js';
import { SPECS } from '../carros/modelos.js';
import { D, ponto } from './tracado.js';
import { S_MOTA, formaMota } from './motas.js';
const { min, max, round, floor, PI } = Math, N = 16, PASSO = 10, LARG = 1.4, ALTO = 4.6;

export class Linha {
  constructor(g, P, k) {
    this.g = g; this.P = P; this.k = k; const q = new THREE.BufferGeometry(), n = N * 4, uv = new Float32Array(n * 2), I = []; this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); this.cor = new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < N; i++) { uv.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8); const a = i * 4; I.push(a, a + 1, a + 2, a, a + 2, a + 3); } q.setAttribute('position', this.pos); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); q.setAttribute('q', this.cor); q.setIndex(I); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.m = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, uniforms: { n: U.uNight },
      vertexShader: 'attribute vec2 q; varying vec2 u,w; void main(){ u=uv; w=q; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u,w; uniform float n; void main(){ float l=abs(u.x), d=abs(u.y+l*.85-.42), b=smoothstep(.5,.42,d)*smoothstep(1.,.93,l), i=smoothstep(.38,.31,d)*smoothstep(.9,.84,l);
        vec3 a=vec3(.02,.62,.16), m=vec3(1.,.62,.08), r=vec3(.95,.1,.05), c=mix(mix(a,m,smoothstep(.0,.5,w.x)),r,smoothstep(.5,1.,w.x)); gl_FragColor=vec4(mix(vec3(.02),c*mix(.95,.65,n),i),b*mix(.7,1.,i)*w.y); }` }));
    this.m.frustumCulled = false; this.m.matrixAutoUpdate = false; this.m.renderOrder = 53; g.scene.add(this.m); this.o = {}; this.o2 = {};
  }
  // s: metros na pista; v: velocidade de quem joga
  passa(s, v, on) {
    this.m.visible = on; if (!on) return; const P = this.P, A = this.pos.array, C = this.cor.array, k = this.k * (1 - 0.16 * this.g.sky.wet), s0 = (floor(s / PASSO) + 1) * PASSO; let f = 0;
    for (let i = 0; i < N; i++) {
      const u = s0 + i * PASSO, d = u - s, p = ponto(P, u, 0, this.o), h = LARG, L = ALTO / 2, y0 = this.y(p.i) + 0.05, dy = (this.y(ponto(P, u + L, 0, this.o2).i) - this.y(ponto(P, u - L, 0, this.o2).i)) / 2, fora = !P.fecha && (u > P.L || u < 0); const rx = p.tz * h, rz = -p.tx * h, fx = p.tx * L, fz = p.tz * L; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], j) => { const o = (i * 4 + j) * 3; A[o] = p.x + rx * a + fx * b; A[o + 1] = y0 + dy * b; A[o + 2] = p.z + rz * a + fz * b; });
      f = max(0, min(1, (v / (P.v[p.i] * k) - 0.94) / 0.2)); const al = fora ? 0 : min(1, (d - 5) / 8) * min(1, (N * PASSO - d) / 40); for (let j = 0; j < 4; j++) { C[(i * 4 + j) * 2] = f; C[(i * 4 + j) * 2 + 1] = max(0, al); }
    } this.pos.needsUpdate = this.cor.needsUpdate = true;
  }
  // A altura da rua a sério (a calçada e o alcatrão ficam uns dedos acima do terreno): mede-se uma vez em cada ponto
  y(i) { const Y = this.P.yr ||= {}; if (Y[i] !== undefined) return Y[i]; const P = this.P, y = P.y[i], h = this.g.phys.cast(P.x[i], y + 1.6, P.z[i], 0, -1, 0, 2.6, G.RAY_STATIC); return Y[i] = h ? y + 1.6 - h.timeOfImpact : y; }
  tira() { this.g.scene.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
}

// ---------- O fantasma ----------
// Guarda-se um ponto de quarto em quarto de segundo: x, z em decímetros, rumo em centésimos de radiano. Fica neste aparelho, fora da conta
const CADA = 0.25, CHAVE = 'dikumby.fantasmas', MAXF = 24;
const tudo = () => { try { const o = JSON.parse(localStorage.getItem(CHAVE) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
export const leFantasma = id => { const f = tudo()[id]; return f && Number.isFinite(f.t) && (SPECS[f.k] || S_MOTA[f.k]) && Array.isArray(f.p) && f.p.length % 3 === 0 && f.p.length > 24 && f.p.length < 6000 && f.p.every(Number.isFinite) ? f : null; };
export function guardaFantasma(id, f) { const o = tudo(); o[id] = f; const K = Object.keys(o); while (K.length > MAXF) delete o[K.shift()]; try { localStorage.setItem(CHAVE, JSON.stringify(o)); } catch { /* sem espaço: corre-se sem fantasma */ } }
export class Grava { constructor() { this.p = []; this.t = 0; } passa(t, v) { while (t >= this.t) { this.t += CADA; if (this.p.length < 5700) this.p.push(round(v.pos.x * 10), round(v.pos.z * 10), round(Math.atan2(v.fwd.x, v.fwd.z) * 100)); } } }
export class Fantasma {
  constructor(g, f) {
    this.g = g; this.f = f; const S = SPECS[f.k], b = new GB(); if (S) for (const [x, z] of [[1, S.zf], [-1, S.zf], [1, S.zr], [-1, S.zr]]) b.sphere(x * (S.W / 2 - 0.12), S.R, z, 0.11, S.R, S.R, [1, 1, 1], null, 6, 12);
    const M = this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0.5 } }, vertexShader: 'varying vec3 n,e; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n,e; uniform float a; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(e))),1.6); gl_FragColor=vec4(mix(vec3(.1,.55,.75),vec3(.75,.97,1.),f),(.16+.7*f)*a); }' });
    this.m = new THREE.Group(); this.rodas = S ? b.build() : new THREE.BufferGeometry(); if (S) this.m.add(new THREE.Mesh(this.rodas, M)); try { this.m.add(new THREE.Mesh(S ? carGeo(f.k, 0) : formaMota(f.k), M)); } catch (e) { g.n.erro('fantasma', e); } this.m.traverse(o => { o.renderOrder = 40; o.castShadow = false; }); g.scene.add(this.m); this.passa(0);
  }
  passa(t) {
    const p = this.f.p, n = p.length / 3, u = min(n - 1.001, max(0, t / CADA)), i = floor(u), f = u - i, a = i * 3, b = min(n - 1, i + 1) * 3; let r = (p[b + 2] - p[a + 2]) / 100; r -= round(r / (2 * PI)) * 2 * PI; const x = (p[a] + (p[b] - p[a]) * f) / 10, z = (p[a + 1] + (p[b + 1] - p[a + 1]) * f) / 10, F = this.g.player.pos;
    this.m.position.set(x, this.g.city.ground(x, z), z); this.m.rotation.y = p[a + 2] / 100 + r * f; this.mat.uniforms.a.value = min(1, max(0, Math.hypot(x - F.x, z - F.z) - 2.5) / 6) * 0.75; this.m.visible = t < this.f.t + 2; this.x = x; this.z = z;
  }
  tira() { this.g.scene.remove(this.m); this.rodas.dispose(); this.mat.dispose(); }
}
