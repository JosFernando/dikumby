// Figuras distantes: gente inteira em 115 a 310 triângulos, toda desenhada em duas chamadas. Cada uma leva a posição,
// as cores da pessoa verdadeira e os ângulos das juntas (poses.js); o shader só dobra os membros.
import * as THREE from 'three';
import { patch, baca } from '../materials.js';
const { min, max } = Math;
export const REG = 32; // números por figura
// 0-2 posição 3 rumo · 4 escala 5 sexo 6 manga 7 bainha · 8 pele 9 cima 10 baixo 11 cabelo · 12-28 canais da pose · 29 saia (altura da bainha; +2 se for pano estampado) 30 cesto 31 sombrinha

// ---------- Forma: cada anel traz a medida de homem e a de mulher ----------
function molde(fina) {
  const M = [], F = [], N = [], O = [], I = [];
  // anel: [peça, yH, xH, zH, rxH, rzH, yM, xM, zM, rxM, rzM]
  const tubo = (an, seg, ponta, lado = 1, dobra = false) => { const b0 = M.length / 3; an.forEach((a, k) => { const p = an[Math.max(0, k - 1)], q = an[Math.min(an.length - 1, k + 1)], dy = q[1] - p[1], dr = (q[4] + q[5] - p[4] - p[5]) / 2, l = Math.hypot(dy, dr) || 1; for (let j = 0; j < seg; j++) { const t = (j + (seg === 3 ? 0.25 : 0.5)) / seg * 6.28318, c = Math.cos(t), s = Math.sin(t); M.push(a[2] * lado + c * a[4], a[1], a[3] + s * a[5]); F.push(a[7] * lado + c * a[9], a[6], a[8] + s * a[10]); const nx = c * Math.abs(dy) / l, nz = s * Math.abs(dy) / l, ny = -dr / l * Math.sign(dy || 1), n = Math.hypot(nx, ny, nz) || 1; N.push(nx / n, ny / n, nz / n); O.push(a[0]); } });
    const cima = an[an.length - 1][1] > an[0][1], tri = (a, b, c) => { cima ? I.push(a, b, c) : I.push(a, c, b); if (dobra) cima ? I.push(a, c, b) : I.push(a, b, c); }; for (let k = 0; k < an.length - 1; k++) for (let j = 0; j < seg; j++) { const a = b0 + k * seg + j, b = b0 + k * seg + (j + 1) % seg, c = a + seg, d = b + seg; tri(a, c, b); tri(b, c, d); }
    if (ponta) { const a = ponta, i = M.length / 3; M.push(a[2] * lado, a[1], a[3]); F.push(a[5] * lado, a[4], a[6]); N.push(0, cima ? 1 : -1, 0); O.push(a[0]); const u = b0 + (an.length - 1) * seg; for (let j = 0; j < seg; j++) tri(u + j, i, u + (j + 1) % seg); } };
  const corpo = [[0, 0.82, 0, 0.02, 0.13, 0.1, 0.8, 0, -0.02, 0.15, 0.115], [0, 0.93, 0, 0.02, 0.172, 0.135, 0.92, 0, -0.02, 0.184, 0.15], [0, 1.08, 0, 0, 0.16, 0.122, 1.1, 0, -0.012, 0.122, 0.1], [1, 1.28, 0, 0, 0.182, 0.138, 1.29, 0, -0.02, 0.136, 0.122], [1, 1.435, 0, -0.01, 0.205, 0.108, 1.395, 0, -0.05, 0.166, 0.092], [1, 1.53, 0, -0.01, 0.06, 0.062, 1.475, 0, -0.068, 0.05, 0.052], [2, 1.605, 0, 0.018, 0.068, 0.086, 1.54, 0, -0.045, 0.062, 0.08], [2, 1.7, 0, 0.022, 0.09, 0.114, 1.635, 0, -0.042, 0.09, 0.11], [2, 1.795, 0, 0.012, 0.084, 0.106, 1.728, 0, -0.05, 0.09, 0.106], [2, 1.84, 0, 0.008, 0.052, 0.07, 1.775, 0, -0.05, 0.058, 0.07]], topo = [2, 1.858, 0, 0.006, 1.793, 0, -0.05];
  const braco = [[3, 1.445, 0.195, -0.022, 0.056, 0.058, 1.395, 0.16, -0.06, 0.044, 0.046], [3, 1.145, 0.247, -0.025, 0.044, 0.047, 1.129, 0.205, -0.06, 0.034, 0.037], [4, 0.875, 0.261, 0.002, 0.031, 0.035, 0.891, 0.217, -0.037, 0.024, 0.028], [4, 0.79, 0.255, 0.01, 0.036, 0.046, 0.795, 0.2, -0.02, 0.03, 0.039], [4, 0.722, 0.247, 0.018, 0.026, 0.038, 0.727, 0.188, -0.008, 0.022, 0.032]], mao = [4, 0.7, 0.244, 0.02, 0.705, 0.185, 0];
  const perna = [[7, 0.94, 0.082, 0.012, 0.08, 0.1, 0.94, 0.086, -0.01, 0.086, 0.11], [7, 0.498, 0.11, 0.016, 0.06, 0.066, 0.498, 0.104, -0.032, 0.054, 0.06], [8, 0.11, 0.117, -0.01, 0.042, 0.05, 0.11, 0.117, -0.06, 0.034, 0.042], [8, 0.02, 0.128, 0.055, 0.046, 0.128, 0.02, 0.124, 0.005, 0.038, 0.112]];
  const pe = perna.map(a => a.slice()), braD = braco.map(a => [a[0] + 2, ...a.slice(1)]), perD = pe.map(a => [a[0] + 2, ...a.slice(1)]);
  // cesto (y a contar da cabeça) e sombrinha
  const cab = [1.822, 0.038, 1.757, -0.026], ces = (r, y) => [12, cab[0] + y, 0, cab[1], r, r, cab[2] + y, 0, cab[3], r, r], som = (r, y) => [13, 2.12 + y, -0.1, 0.12, r, r, 2.06 + y, -0.08, 0.1, r, r], sai = (t, rx, rz) => [11, 1 - t, 0, 0, rx, rz, 1 - t, 0, -0.02, rx, rz];
  if (!fina) { tubo([...corpo.slice(0, 5), [1, 1.487, 0, -0.01, 0.112, 0.082, 1.44, 0, -0.058, 0.088, 0.07], ...corpo.slice(5)], 6, topo); tubo(braco, 4, mao); tubo(braD, 4, [6, ...mao.slice(1)], -1); tubo(pe, 5); tubo(perD, 5, null, -1); tubo([sai(0, 0.15, 0.124), sai(0.3, 0.2, 0.166), sai(1, 0.215, 0.18)], 8); tubo([ces(0.1, 0), ces(0.285, 0.11), ces(0.24, 0.115), ces(0.13, 0.19)], 6, [12, cab[0] + 0.21, 0, cab[1], cab[2] + 0.21, 0, cab[3]]); tubo([som(0.56, -0.17), som(0.3, -0.05)], 8, [13, 2.12, -0.1, 0.12, 2.06, -0.08, 0.1], 1, true); }
  else { tubo([corpo[0], corpo[1], corpo[2], corpo[4], corpo[5], corpo[6], corpo[7], [2, 1.81, 0, 0.012, 0.074, 0.094, 1.744, 0, -0.05, 0.078, 0.092]], 4, topo); const b = [braco[0], braco[1], braco[3]], p = [perna[0], perna[1], perna[3]]; tubo(b, 3, mao); tubo(b.map(a => [a[0] + 2, ...a.slice(1)]), 3, [6, ...mao.slice(1)], -1); tubo(p, 3); tubo(p.map(a => [a[0] + 2, ...a.slice(1)]), 3, null, -1); tubo([sai(0, 0.155, 0.13), sai(0.3, 0.205, 0.175), sai(1, 0.22, 0.185)], 5); tubo([ces(0.1, 0), ces(0.285, 0.11)], 5, [12, cab[0] + 0.2, 0, cab[1], cab[2] + 0.2, 0, cab[3]]); tubo([som(0.56, -0.17)], 6, [13, 2.12, -0.1, 0.12, 2.06, -0.08, 0.1], 1, true); }
  return { M, F, N, O, I };
}
const V_PARS = /* glsl */`attribute vec3 aF; attribute float aO; attribute vec4 i0,i1,i2,i3,i4,i5,i6,i7;
  vec3 rX(vec3 v,float a){ float c=cos(a),s=sin(a); return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z); } vec3 rY(vec3 v,float a){ float c=cos(a),s=sin(a); return vec3(c*v.x+s*v.z,v.y,c*v.z-s*v.x); } vec3 rZ(vec3 v,float a){ float c=cos(a),s=sin(a); return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z); }
  vec3 dc(float f){ vec3 c=vec3(floor(f/65536.),mod(floor(f/256.),256.),mod(f,256.))/255.; return c*c; }`;
const DOBRA = /* glsl */`float sx=i1.y, o=aO, cab=floor(i1.z/16.); vec3 p=mix(position,aF,sx), n=normal; if(o>1.5&&o<2.5&&cab>.5){ float h=smoothstep(mix(1.63,1.565,sx),mix(1.7,1.635,sx),p.y)*cab; p.xz*=1.+h*.2; p.z-=h*.012; p.y+=smoothstep(mix(1.74,1.675,sx),mix(1.86,1.79,sx),p.y)*cab*.028; } vec3 q=p;
  if(o>12.5){ if(i7.w<.5) q=vec3(0.,1.,0.); }
  else if(o>10.5&&o<11.5){ float t=1.-p.y, hem=mod(i7.y,2.); if(hem<.01) q=vec3(0.,1.,0.); else { q.y=mix(1.05,hem,t); float a=mix(max(i3.x,i3.z),min(i3.x,i3.z),smoothstep(-.07,.07,p.z))*smoothstep(.1,.45,t); vec3 h=vec3(0.,.92,0.); q=rX(q-h,a)+h; n=rX(n,a); } }
  else if(o>6.5&&o<10.5){ float L=o<8.5?1.:-1.; vec2 w=L>0.?i3.xy:i3.zw; vec3 K=vec3(mix(.110,.104,sx)*L,.498,mix(.016,-.032,sx)), H=vec3(.088*L,mix(.895,.923,sx),0.); if(mod(o+.5,2.)<1.){ q=rX(q-K,w.y)+K; n=rX(n,w.y); } q=rX(q-H,w.x)+H; n=rX(n,w.x); }
  else { if(o>2.5&&o<6.5){ float L=o<4.5?1.:-1.; vec3 w=L>0.?i4.xyz:vec3(i4.w,i5.xy), E=vec3(mix(.247,.205,sx)*L,mix(1.145,1.129,sx),mix(-.025,-.06,sx)), S=vec3(mix(.21,.172,sx)*L,mix(1.428,1.38,sx),mix(-.025,-.06,sx)); if(mod(o+.5,2.)<1.){ q=rX(q-E,w.z)+E; n=rX(n,w.z); } q=rX(rZ(q-S,w.y),w.x)+S; n=rX(rZ(n,w.y),w.x); }
    else if(o>1.5&&i7.z<.5){ if(o>11.5) q=vec3(0.,1.,0.); else { vec3 B=vec3(0.,mix(1.55,1.49,sx),mix(0.,-.06,sx)); q=rX(rY(q-B,i6.y),i6.x)+B; n=rX(rY(n,i6.y),i6.x); } }
    if(o>.5){ vec3 W=vec3(0.,1.03,0.); float cv=i7.z<.5||o<11.5?i5.z:0.; q=rX(rY(q-W,i5.w),cv)+W; n=rX(rY(n,i5.w),cv); } }
  if(o<12.5){ vec3 H=vec3(0.,.92,0.); q=rZ(q-H,i7.x)+H; q.x+=i6.w; q.y+=i6.z; } q=rY(q*i1.x,i0.w)+i0.xyz; transformed=q;`;
export const materialFigura = () => {
  const mat = patch(baca({ roughness: 0.84 }), { key: 'figura', dentro: false, lamp: 0.36, vPars: V_PARS + 'varying vec3 vP,vA1,vA2,vA3,vA4; varying vec4 vQ; varying vec2 vR;',
    vBegin: `{ ${DOBRA} transformedNormal=normalize(normalMatrix*rY(n,i0.w)); vNormal=transformedNormal; vP=p; vA1=dc(i2.x); vA2=dc(i2.y); vA3=dc(i2.z); vA4=dc(i2.w); vQ=vec4(aO,sx,i1.z,i1.w); vR=vec2(i7.y,i7.z);
      if(o>12.5) vA3=dc(i7.w); else if(o>11.5){ vA3=dc(i7.z); vA2=vA3.zxy*.5+.02; if(i7.z<8.){ vec3 T[8]; T[0]=vec3(0.); T[1]=vec3(.72,.3,.03); T[2]=vec3(.76,.5,.03); T[3]=vec3(.55,.27,.07); T[4]=vec3(.2,.42,.62); T[5]=vec3(.24,.1,.035); T[6]=vec3(.22,.27,.3); T[7]=vec3(.32,.05,.3); vec3 B[8]; B[0]=vec3(0.); B[1]=vec3(.02,.16,.43); B[2]=vec3(.54,.04,.015); B[3]=vec3(.7,.65,.54); B[4]=vec3(.04,.27,.1); B[5]=vec3(.48,.45,.4); B[6]=vec3(.27,.31,.33); B[7]=vec3(.68,.35,.02); int k=int(i7.z+.5); vA3=B[k]; vA2=T[k]; } } }`,
    fPars: 'varying vec3 vP,vA1,vA2,vA3,vA4; varying vec4 vQ; varying vec2 vR;',
    fColor: /* glsl */`{ float o=vQ.x, s=vQ.y; vec3 c;
      if(o<2.5){ if(vP.y<mix(.94,.968,s)) c=vA3; else if(vP.y<mix(1.5,1.44,s)) c=vA2; else { vec2 h=vec2(vP.y-mix(1.7,1.635,s),vP.z-mix(.02,-.045,s)); c=h.x>.052-h.y*.25||(h.y<-.03&&h.x>-.07)?vA4:vA1; } }
      else if(o<6.5){ float m=mod(vQ.z,4.); c=(mix(1.44,1.395,s)-vP.y)/.285<m?vA2:vA1; }
      else if(o<10.5) c=vP.y<.075?mix(vec3(.016),vec3(.6),mod(floor(vQ.z*.25),4.)*.33):vP.y<vQ.w||vR.x>.01?vA1:vA3;
      else if(o<11.5){ c=vA3; if(vR.x>1.9){ vec2 u=vec2(atan(vP.x,vP.z)*1.9,(vP.y+vP.x*.0)*9.); vec2 f=fract(u+vec2(step(1.,mod(u.y,2.))*.5,0.))-.5; float d=length(f*vec2(1.,1.1)); c*=d<.17?2.3:d<.3?.35:d<.4?1.75:.62; } } else if(o<12.5) c=vP.y>mix(1.925,1.86,s)?vA2:vA3; else c=vA3; diffuseColor.rgb=c; }` });
  const sombra = new THREE.MeshDepthMaterial(); sombra.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${V_PARS}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 normal=vec3(0.,1.,0.); ${DOBRA} }`); }; sombra.customProgramCacheKey = () => 'figuraS'; return { mat, sombra };
};

export class Figuras {
  constructor(g) {
    this.g = g; const lado = { movel: 260, baixa: 320, media: 460, alta: 700, ultra: 1000 }[g.qname] || 460; this.max = [Math.round(lado * 0.45), lado]; const m = materialFigura(); this.m = [0, 1].map(k => { const f = molde(k), n = this.max[k], G = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * REG), b = new THREE.InstancedInterleavedBuffer(a, REG, 1); b.setUsage(THREE.DynamicDrawUsage); G.setAttribute('position', new THREE.Float32BufferAttribute(f.M, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(f.N, 3)); G.setAttribute('aF', new THREE.Float32BufferAttribute(f.F, 3)); G.setAttribute('aO', new THREE.Float32BufferAttribute(f.O, 1)); G.setIndex(f.I); for (let i = 0; i < 8; i++) G.setAttribute('i' + i, new THREE.InterleavedBufferAttribute(b, 4, i * 4)); G.instanceCount = 0; const q = new THREE.Mesh(G, m.mat); q.customDepthMaterial = m.sombra; q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.visible = false; g.scene.add(q); const o = { q, G, a, b, n: 0, max: n, tri: f.I.length / 3, longe: new Float32Array(n * REG), nl: 0, s: 0, k: 0 };
      // Na passagem das sombras só entram as figuras que cabem no mapa de sombras
      q.onBeforeShadow = () => { G.instanceCount = o.s; }; q.onAfterShadow = () => { G.instanceCount = o.k; }; return o; });
    this.raio = g.sky.shadowR; this.dir = new THREE.Vector3(); this.c = new THREE.Vector3(); this.k = 1; this.total = 0; this.lim = 42;
  }
  // Limites deste fotograma: onde está a câmara, para onde olha, quanto aproxima
  comeca() { const c = this.g.camera; this.aberta = true; this.c.copy(c.position); c.getWorldDirection(this.dir); this.k = Math.tan(c.fov * 0.00872665) / 0.57735; for (const m of this.m) m.n = m.nl = 0; const h = Math.atan(Math.tan(c.fov * 0.00872665) * Math.hypot(1, c.aspect)); this.cone = Math.cos(Math.min(1.5, h + 0.16)); this.total = 0; }
  // Distância já contando com a luneta; negativa se está fora do campo de visão
  ve(x, y, z) { const dx = x - this.c.x, dy = y + 0.9 - this.c.y, dz = z - this.c.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); return dx * this.dir.x + dy * this.dir.y + dz * this.dir.z < d * this.cone - 2.2 ? -d : d; }
  // Com muita gente junta, as figuras completas ficam só para as mais próximas; as outras passam para as finas
  poe(v, d, perto = 42) { if (!this.aberta) return; let m = this.m[d * this.k > min(perto, this.lim) ? 1 : 0]; if (m.n + m.nl >= m.max) { m.cheia = true; m = this.m[1]; if (m.n + m.nl >= m.max) return; } if (d < this.raio * 1.25) m.a.set(v, m.n++ * REG); else m.longe.set(v, m.nl++ * REG); this.total++; }
  acaba() { this.aberta = false; const p = this.m[0]; this.lim = p.cheia ? max(8, this.lim * 0.9) : p.n + p.nl < p.max * 0.85 ? min(42, this.lim * 1.02) : this.lim; p.cheia = false; for (const m of this.m) { m.s = m.n; if (m.nl) { m.a.set(m.nl * REG === m.longe.length ? m.longe : m.longe.subarray(0, m.nl * REG), m.n * REG); m.n += m.nl; } m.k = m.G.instanceCount = m.n; m.q.visible = m.n > 0; if (m.n) { m.b.clearUpdateRanges(); m.b.addUpdateRange(0, m.n * REG); m.b.needsUpdate = true; } } }
}
