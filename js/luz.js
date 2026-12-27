// Luz da cidade à distância: mapa de cor+altura visto de cima, céu visível em três alturas
// e altura da sombra do sol. Uma leitura por píxel dá oclusão nas ruas e sombras até ao horizonte.
import * as THREE from 'three';
import { U } from './materials.js';
import { imagem, soNaPlaca } from './ficheiros.js';
import { clamp } from './util.js';
import { OX, OZ, LADO, N, PLANOS } from './mapa.js';
export { OX, OZ }; export const SPAN = LADO;
const QV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

// Lê um atlas vertical de texturas para uma DataArrayTexture
export async function stripArray(url, srgb, aniso = 6) {
  const im = await imagem(url), w = im.width, n = Math.round(im.height / w), c = document.createElement('canvas'); c.width = w; c.height = w; const x = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(w * w * 4 * n);
  for (let k = 0; k < n; k++) { x.clearRect(0, 0, w, w); x.drawImage(im, 0, k * w, w, w, 0, 0, w, w); d.set(x.getImageData(0, 0, w, w).data, k * w * w * 4); }
  const t = new THREE.DataArrayTexture(d, w, w, n); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return soNaPlaca(t);
}

export class Luz {
  constructor(renderer, city, Q) {
    this.r = renderer; const S = this.S = Q.luz, k = S / SPAN, d = new Uint16Array(S * S * 4), F = THREE.DataUtils.toHalfFloat, h = new Float32Array(S * S), base = new Uint8Array(S * S);
    // chão: terreno e zonas planas, linha a linha
    const H = city.H, V = N + 1, c0 = [F(0.3), F(0.24), F(0.18)]; for (let q = 0; q < d.length; q += 4) { d[q] = c0[0]; d[q + 1] = c0[1]; d[q + 2] = c0[2]; }
    for (let j = 0; j < S; j++) { const fz = Math.min((j + 0.5) * N / S, N - 0.001), a = Math.floor(fz), v = fz - a; for (let i = 0; i < S; i++) { const fx = Math.min((i + 0.5) * N / S, N - 0.001), b = Math.floor(fx), u = fx - b, o = a * V + b, y = (H[o] * (1 - u) + H[o + 1] * u) * (1 - v) + (H[o + V] * (1 - u) + H[o + V + 1] * u) * v; h[j * S + i] = y > 0 ? y : 0; } }
    for (const p of [...PLANOS].reverse()) for (let j = Math.max(0, Math.round((p.z0 - OZ) * k)); j < Math.min(S, Math.round((p.z1 - OZ) * k)); j++) h.fill(Math.max(0, p.y), j * S + Math.max(0, Math.round((p.x0 - OX) * k)), j * S + Math.min(S, Math.round((p.x1 - OX) * k)));
    for (let q = 0; q < base.length; q++) base[q] = Math.min(255, h[q] / 80 * 255 + 0.5); const chao = (x, z) => base[clamp(Math.floor((z - OZ) * k), 0, S - 1) * S + clamp(Math.floor((x - OX) * k), 0, S - 1)] / 255 * 80;
    const put = (x0, z0, x1, z1, y, c, disc) => { const a = Math.max(0, Math.round((x0 - OX) * k)), b = Math.min(S, Math.round((x1 - OX) * k)), e = Math.max(0, Math.round((z0 - OZ) * k)), f = Math.min(S, Math.round((z1 - OZ) * k)), cc = c && c.map(v => F(v)); for (let j = e; j < f; j++) for (let i = a; i < b; i++) { if (disc && ((i + 0.5 - (a + b) / 2) / ((b - a) / 2)) ** 2 + ((j + 0.5 - (e + f) / 2) / ((f - e) / 2)) ** 2 > 1) continue; const q = j * S + i; if (y <= h[q]) continue; h[q] = y; if (cc) { d[q * 4] = cc[0]; d[q * 4 + 1] = cc[1]; d[q * 4 + 2] = cc[2]; } } };
    for (const t of city.tops) put(t[0], t[1], t[2], t[3], t[4], t[5]); for (const b of city.boxes) if (b[1] < b[4] - 1.6 && b[3] - b[0] > 1.2 && b[5] - b[2] > 1.2 && b[4] - chao((b[0] + b[3]) / 2, (b[2] + b[5]) / 2) > 2.2) put(b[0], b[2], b[3], b[5], b[4], null);
    for (const [x, z, w, e, y0, y1, yaw] of city.obbs) { if (y1 - y0 < 1.6 || w < 0.7 || e < 0.7) continue; const c = Math.cos(yaw), s = Math.sin(yaw), R = Math.abs(w * c) + Math.abs(e * s), R2 = Math.abs(w * s) + Math.abs(e * c); for (let j = Math.max(0, Math.round((z - R2 - OZ) * k)); j < Math.min(S, Math.round((z + R2 - OZ) * k)); j++) for (let i = Math.max(0, Math.round((x - R - OX) * k)); i < Math.min(S, Math.round((x + R - OX) * k)); i++) { const dx = OX + (i + 0.5) / k - x, dz = OZ + (j + 0.5) / k - z, q = j * S + i; if (y1 > h[q] && Math.abs(dx * c - dz * s) <= w && Math.abs(dx * s + dz * c) <= e) h[q] = y1; } }
    for (const t of city.trees) { const r = 2.3 * t[3]; put(t[0] - r, t[2] - r, t[0] + r, t[2] + r, t[1] + 5.2 * t[3], [0.05, 0.09, 0.03], true); }
    for (let q = 0; q < S * S; q++) d[q * 4 + 3] = F(h[q]);
    const T = this.tex = new THREE.DataTexture(d, S, S, THREE.RGBAFormat, THREE.HalfFloatType); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; U.uCity.value = T;
    // terreno sem prédios, para medir alturas a partir do chão local
    const B = new THREE.DataTexture(base, S, S, THREE.RedFormat); B.minFilter = B.magFilter = THREE.LinearFilter; B.needsUpdate = true;
    const RT = (type, fmt) => { const t = new THREE.WebGLRenderTarget(S, S, { type, format: fmt, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); t.texture.generateMipmaps = false; return t; };
    this.occ = RT(THREE.UnsignedByteType, THREE.RGBAFormat); this.sh = [RT(THREE.HalfFloatType, THREE.RedFormat), RT(THREE.HalfFloatType, THREE.RedFormat)]; this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.scene.add(this.q);
    const M = (u, f) => new THREE.ShaderMaterial({ uniforms: { c: { value: T }, ...u }, vertexShader: QV, fragmentShader: `varying vec2 vUv; uniform sampler2D c;\n#define H(u) textureLod(c,u,0.).a\n${f}`, depthTest: false, depthWrite: false });
    const occ = M({ b: { value: B } }, `uniform sampler2D b; void main(){ float g=texture2D(b,vUv).r; vec3 y=g*80.+vec3(.4,6.,16.),v=vec3(0.); for(int a=0;a<10;a++){ float t=(float(a)+.5)*.6283185; vec2 d=vec2(cos(t),sin(t)); vec3 m=vec3(0.); float l=1.2; for(int i=0;i<9;i++){ float h=H(vUv+d*l/${SPAN}.); m=max(m,(vec3(h)-y)/l); l=l*1.62+.8; } v+=1./(1.+m*m); } gl_FragColor=vec4(v/10.,g); }`);
    this.faixas(occ, this.occ, 8); U.uOcc.value = this.occ.texture;
    this.shm = M({ s: { value: new THREE.Vector3() } }, `uniform vec3 s; void main(){ vec2 d=normalize(s.xz+1e-5); float k=max(s.y,.03)/max(length(s.xz),1e-3),L=min(130./k,560.),m=-50.; for(int i=0;i<44;i++){ float q=(float(i)+1.)/44.,t=1.+L*q*q; vec2 u=vUv+d*t/${SPAN}.; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) break; m=max(m,H(u)-t*k); } gl_FragColor=vec4(m,0.,0.,1.); }`);
    this.tile = 0; this.dir = new THREE.Vector3(); this.cur = 0; this.N = Math.max(8, Math.round(S * S / 98000));
  }
  // Uma faixa de cada vez, para nenhum desenho demorar de mais numa placa fraca
  faixa(m, rt, k, n) { const S = this.S, a = Math.floor(k * S / n), b = Math.floor((k + 1) * S / n); rt.scissorTest = true; rt.scissor.set(0, a, S, b - a); this.pass(m, rt); rt.scissorTest = false; }
  faixas(m, rt, n) { for (let k = 0; k < n; k++) this.faixa(m, rt, k, n); }
  pass(m, rt) { const r = this.r, o = r.getRenderTarget(); this.q.material = m; r.setRenderTarget(rt); r.render(this.scene, this.cam); r.setRenderTarget(o); }
  // Refaz o mapa de sombras aos bocados e só troca quando está completo
  update(dir, all) { const N = this.N, rt = this.sh[1 - this.cur]; if (this.tile === 0) { if (!all && this.done && this.dir.dot(dir) > 0.99997) return; this.dir.copy(dir); } this.shm.uniforms.s.value.copy(this.dir); const go = () => { this.faixa(this.shm, rt, this.tile, N); if (++this.tile === N) { this.tile = 0; this.cur = 1 - this.cur; this.done = true; U.uShH.value = this.sh[this.cur].texture; return true; } }; if (all) { while (!go()); } else go(); }
}
