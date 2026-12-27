// Fogo de artifício e drones de luz, calculados todos na placa. Cada tiro é uma linha de uma tabela: de onde sai, onde abre, a que segundo, de
// que cor e de que feitio. As estrelas sabem sozinhas onde estão em cada instante (saem depressa, o ar trava-as, depois caem), por isso um
// tiro não custa nada ao processador, e o mesmo tiro é igual no ecrã de toda a gente.
import * as THREE from 'three';
import { SOMA } from '../materials.js';
import { rng } from '../util.js';
const { max, min, sin, cos, hypot } = Math, TAU = 6.28318530718;
// Soma-se à imagem, e o ponto fica marcado como coisa rápida (post.js mostra-o logo, sem o diluir nas imagens anteriores)
const FOGO = { ...SOMA, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };

// Os feitios. raio: até onde vão as estrelas (metros); vida: segundos; rasto: segundos de cauda; trava: quanto o ar as segura; cai: quanto pesam
export const FEITIO = { bola: 0, anel: 1, palma: 2, salgueiro: 3, coracao: 4, duas: 5, estala: 6, sol: 7 };
const CORPO = [
  { raio: 30, vida: 2.5, rasto: 0.42, trava: 1.6, cai: 0.62 }, { raio: 27, vida: 2.1, rasto: 0.24, trava: 1.8, cai: 0.5 }, { raio: 34, vida: 3.1, rasto: 0.95, trava: 1.35, cai: 0.9 }, { raio: 32, vida: 5, rasto: 1.9, trava: 1.25, cai: 0.72 },
  { raio: 22, vida: 2.6, rasto: 0.15, trava: 1.9, cai: 0.36 }, { raio: 31, vida: 2.5, rasto: 0.32, trava: 1.7, cai: 0.6 }, { raio: 27, vida: 2.8, rasto: 0.26, trava: 1.6, cai: 0.62 }, { raio: 26, vida: 2.9, rasto: 0.18, trava: 1.9, cai: 0.34 },
];
export const CORES = { vermelho: [3.1, 0.3, 0.17], ouro: [2.9, 1.5, 0.36], prata: [2, 2.1, 2.4], verde: [0.34, 2.5, 0.55], azul: [0.3, 0.75, 3.6], roxo: [1.7, 0.42, 3.1], laranja: [3.2, 0.95, 0.14], turquesa: [0.22, 2.1, 2.2], rosa: [3, 0.5, 1.5] };

// Onde está uma estrela t segundos depois de o tiro abrir. A mesma conta serve para a cabeça e para cada ponto do rasto
const VOO = /* glsl */`
attribute vec4 a, b, c, d, r; attribute vec3 q; uniform float T, h; varying vec4 vC;
vec3 rumo(float f, float k, vec3 olho, out float vel){
  vel = 1.; float g = b.w * 91.7; vec3 s;
  if (k < .5 || (k > 4.5 && k < 6.5) || (k > 2.5 && k < 3.5)) { float z = 2. * q.x - 1., n = 6.2831853 * q.y + g; s = vec3(sqrt(1. - z * z) * vec2(cos(n), sin(n)), z).xzy; vel = .86 + .16 * q.z; if (k > 4.5 && k < 5.5 && f > .6) vel *= .5; if (k > 2.5 && k < 3.5) { vel = .55 + .5 * q.z; s.y = s.y * .8 + .25; } return s; }
  if (k < 1.5) { float n = 6.2831853 * f; vec3 u = normalize(vec3(cos(g), .55 * sin(g * 1.7), sin(g))), w = normalize(cross(u, vec3(.2, 1., .1))); vel = .96 + .06 * q.z; return u * cos(n) + w * sin(n); }
  if (k < 2.5) { float r = floor(f * 13.), n = 6.2831853 * (r / 13.) + g, e = fract(f * 13.); vel = .42 + .62 * e; return normalize(vec3(cos(n), .42 + .5 * fract(r * .618 + g), sin(n)) + (q - .5) * .1); }
  vec3 F = normalize(vec3(olho.x, olho.y * .25, olho.z)), R = normalize(cross(vec3(0., 1., 0.), F)), U_ = cross(F, R); vec2 p;
  if (k < 4.5) { float n = 6.2831853 * f; p = vec2(16. * pow(sin(n), 3.), 13. * cos(n) - 5. * cos(2. * n) - 2. * cos(3. * n) - cos(4. * n)) / 16.; }
  else { if (f < .42) { float n = 6.2831853 * f / .42; p = vec2(cos(n), sin(n)) * .5; } else { float m = (f - .42) / .58 * 12., r = floor(m); float n = 6.2831853 * r / 12.; p = vec2(cos(n), sin(n)) * (.64 + .4 * fract(m)); } }
  p += (q.xy - .5) * .035; return R * p.x + U_ * p.y;
}
vec3 voa(vec3 s, float v, float t){ float k = abs(d.w), e = (1. - exp(-k * t)) / k; return a.xyz + s * (v * k * e) + vec3(1.1 * t, -9.8 * c.w * (t - e) / k, .5 * t); }
/* a subir: at segundos atrás do foguete */
vec3 sobe(float t, float at){ float u = max(1. + (t - at) / b.z, 0.), s = 1. - (1. - u) * (1. - u); return vec3(mix(b.x, a.x, u), mix(-1.2, a.y, s), mix(b.y, a.z, u)); }
`;
// A cauda de cada estrela é uma fita virada para quem vê, larga à cabeça e fina na ponta. position.x: de que lado da fita; w: 0 na cabeça, 1 na ponta
const RASTO = VOO + /* glsl */`
attribute float w; varying float vS;
void main(){
  gl_Position = vec4(2., 2., 2., 1.); vC = vec4(0.); vS = position.x; float t = T - a.w, k = r.x, vida = r.y, L; if (t > vida * 1.08 || t < -b.z) return; vec3 P, D;
  if (t < 0.) {
    if (position.y > .17) return; float at = q.x * q.x * .5 + w * .1; if (1. + (t - at) / b.z < 0.) return; vec3 x = (q - .5) * at * 3.2 - vec3(0., 3. * at * at, 0.);
    P = sobe(t, at) + x; D = sobe(t, at + .03) + x - P; L = .32 * (1. - w * .7); vC = vec4(2.2, 1.2, .42, .62 * (1. - q.x) * (1. - w * .6));
  } else {
    float v; vec3 s = rumo(position.y, k, cameraPosition - a.xyz, v); v *= r.w; float te = max(t - w * r.z, 0.); if (t < .02) return; P = voa(s, v, te); D = voa(s, v, max(te - .05, 0.)) - P;
    float f = t / vida, luz = smoothstep(1., .5, f + (q.z - .5) * .2); L = mix(.62, .16, w); if (k > 1.5 && k < 3.5) { luz *= .62 + .38 * sin(t * 31. + q.z * 40. + w * 17.); L = mix(.56, .2, w); }
    vec3 cor = c.rgb; if (k > 4.5 && k < 5.5 && position.y > .6) cor = d.rgb; else if (d.w < 0.) cor = mix(c.rgb, d.rgb, smoothstep(.34, .5, f));
    cor = mix(vec3(3.2, 2.9, 2.3), cor, smoothstep(0., .16, t)); vC = vec4(cor * (.95 - .4 * f) * (1. - .35 * w), luz * (1. - w) * (1. - .3 * w));
  }
  if (vC.a < .012) return; vec3 V = (viewMatrix * vec4(P, 1.)).xyz, n = cross(mat3(viewMatrix) * D, V); float l = length(n), z = max(-V.z, 1.), g = L * h / z, m = max(g, 1.6); n = l > 1e-5 ? n / l : vec3(1., 0., 0.);
  vC.a *= min(1., .3 + .7 * g / m); V += n * (position.x * .5 * m * z / h); gl_Position = projectionMatrix * vec4(V, 1.);
}`;
// A cabeça: um grão claro com um halo à volta. O primeiro ponto de cada tiro é o clarão de quando abre (a força dele vem no resto de r.x)
const PONTO = VOO + /* glsl */`
varying float vM;
void main(){
  gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; vC = vec4(0.); vM = 0.; float t = T - a.w, k = r.x, vida = r.y; if (t > vida * 1.08 || t < -b.z) return; vec3 P; float tam;
  if (t < 0.) { if (position.y > .003) return; P = sobe(t, 0.); tam = 1.7; vC = vec4(3.2, 2.1, 1., .9); }
  else if (position.y < .003) { if (t > .42) return; float e = 1. - t / .42; P = a.xyz; tam = r.w * 1.35; vM = 1.; vC = vec4(mix(c.rgb, vec3(2.4), .35), e * e * .85 * min(fract(k) * 2.5, 1.)); }
  else {
    float v; vec3 s = rumo(position.y, k, cameraPosition - a.xyz, v); P = voa(s, v * r.w, t); float f = t / vida, luz = smoothstep(1., .55, f + (q.z - .5) * .2); tam = 1.75;
    vec3 cor = c.rgb; if (k > 4.5 && k < 5.5 && position.y > .6) cor = d.rgb; else if (d.w < 0.) cor = mix(c.rgb, d.rgb, smoothstep(.34, .5, f)); cor = mix(vec3(3.6, 3.3, 2.7), cor, smoothstep(0., .2, t));
    if (k > 1.5 && k < 3.5) { luz *= .55 + .45 * sin(t * 41. + q.y * 50.); tam = 1.25; }
    if (k > 5.5 && k < 6.5) { float x = (t - vida * (.42 + .55 * q.x)) / .07; if (x > 0. && x < 1.) { cor = vec3(4.6, 4.4, 3.9); luz = 1.; tam = 3.4 * (1. - x * .5); } else luz *= x > 0. ? 0. : .8; }
    vC = vec4(cor * 1.1, luz);
  }
  if (vC.a < .012) return; vec4 o = viewMatrix * vec4(P, 1.); gl_Position = projectionMatrix * o; float g = tam * h / max(-o.z, 1.), m = max(g, vM > .5 ? 1. : 3.); vC.a *= min(1., .3 + .7 * g / m); gl_PointSize = min(m, 480.);
}`;
const FR = 'varying vec4 vC; varying float vS; void main(){ float a=vC.a*(1.-vS*vS); if(a<.012) discard; gl_FragColor=vec4(vC.rgb,a); }', FP = 'varying vec4 vC; varying float vM; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float n=1.-d,m=vM>.5?(exp(-d*d*9.)-.0001)*.8:n*n*.55+smoothstep(.62,.18,d)*.75; gl_FragColor=vec4(vC.rgb,vC.a*m); }';

export class Fogos {
  // N tiros ao mesmo tempo no ar, S estrelas em cada um, SEG troços em cada cauda
  constructor(g) {
    const TEL = g.input?.touch || g.Q?.movel, N = this.N = TEL ? 16 : 36, S = TEL ? 104 : 236, SEG = TEL ? 2 : 4, R = rng(2027); this.g = g; this.i = 0; this.T = { value: 0 }; this.h = { value: 700 }; this.fim = -1e9; this.grupo = new THREE.Group(); this.grupo.name = 'fogos';
    const q = [], f = []; for (let i = 0; i < S; i++) { f.push(i / S); q.push([(i * 0.61803 + R() * 0.06) % 1, (i + R() * 0.7) / S * 34 % 1, R()]); }
    // a: onde abre e a que segundo · b: de onde sai (x, z), quanto demora a subir, a sorte do tiro · c: cor e peso · d: segunda cor e travão (menos: a cor muda a meio) · r: feitio (e a força do clarão, a seguir à vírgula), vida, rasto, raio
    this.L = ['a', 'b', 'c', 'd', 'r'].map(k => [k, new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage)]); this.t = this.L.map(l => l[1]);
    const geo = (P, Q, W, I) => { const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('q', new THREE.Float32BufferAttribute(Q, 3)); if (W) G.setAttribute('w', new THREE.Float32BufferAttribute(W, 1)); if (I) G.setIndex(I); for (const [k, A] of this.L) G.setAttribute(k, A); G.instanceCount = 0; return G; };
    const P = [], Q = [], W = [], I = [], P2 = [], Q2 = []; for (let i = 0; i < S; i++) { P2.push(0, f[i], 0); Q2.push(...q[i]); for (let k = 0; k <= SEG; k++) { const n = P.length / 3; for (const s of [-1, 1]) { P.push(s, f[i], 0); Q.push(...q[i]); W.push(k / SEG); } if (k < SEG) I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } }
    this.G = [geo(P, Q, W, I), geo(P2, Q2)]; const u = { T: this.T, h: this.h }, mat = (v, fr) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...FOGO, uniforms: u, vertexShader: v, fragmentShader: fr });
    this.m = [new THREE.Mesh(this.G[0], mat(RASTO, FR)), new THREE.Points(this.G[1], mat(PONTO, FP))]; for (const m of this.m) { m.frustumCulled = false; m.renderOrder = 61; this.grupo.add(m); } g.scene.add(this.grupo); this.abertos = [];
  }
  // Um tiro. t: a que segundo abre (o mesmo relógio de T) · x, y, z: onde abre · de: [x, z] de onde sai · k: feitio · cor, cor2 · v: tamanho · cauda: comprimento do rasto (1 é o normal) · muda: passa de uma cor à outra · clarao: 0 a 1
  tiro({ t, x, y, z, de, k = 'bola', cor = CORES.ouro, cor2 = cor, v = 1, cauda = 1, sobe = 1.5, sorte = 0, muda = false, clarao = 1 }) {
    const i = this.i = (this.i + 1) % this.N, n = FEITIO[k] ?? 0, C = CORPO[n], [a, b, c, d, r] = this.t.map(l => l.array), j = i * 4;
    a.set([x, y, z, t], j); b.set([de ? de[0] : x, de ? de[1] : z, sobe, sorte], j); c.set([...cor, C.cai], j); d.set([...cor2, muda ? -C.trava : C.trava], j); r.set([n + 0.4 * clarao, C.vida * (0.9 + 0.1 * v), C.rasto * cauda, C.raio * v], j); for (const A of this.t) A.needsUpdate = true;
    this.fim = max(this.fim, t + C.vida * 1.2); for (const G of this.G) G.instanceCount = this.N; this.abertos.push({ t, x, y, z, k, cor, v, i }); if (this.abertos.length > 60) this.abertos.shift();
  }
  // T: que segundo é. ve: há céu para os mostrar (não dentro de casa). Devolve os que abriram desde a última vez
  update(T, ve) {
    const era = this.T.value, L = []; this.T.value = T; const c = this.g.camera; this.h.value = (this.g.ph || 700) / (2 * Math.tan(c.fov * Math.PI / 360)); const vivo = T < this.fim; this.grupo.visible = ve; if (!vivo) for (const G of this.G) G.instanceCount = 0;
    if (this.abertos.length) this.abertos = this.abertos.filter(o => { if (o.t > T) return true; if (o.t > era - 0.5) L.push(o); return false; }); return L;
  }
  tira() { this.g.scene.remove(this.grupo); for (const m of this.m) { m.geometry.dispose(); m.material.dispose(); } }
}

// ---------- Drones ----------
// Letras de traços: cada uma cabe num quadro de 4 por 6 e é uma lista de linhas quebradas. o e O são arcos: [x, y, raio x, raio y, de, até]
const TR = {
  0: [['o', 2, 3, 1.9, 2.9, 0, 1]], 1: [[0.7, 4.7, 2.2, 6, 2.2, 0]], 2: [['o', 2, 4.2, 1.8, 1.8, 0.47, -0.1], [3.45, 3.1, 0.2, 0, 3.9, 0]], 3: [['o', 1.9, 4.45, 1.6, 1.5, 0.42, -0.25], ['o', 1.9, 1.55, 1.8, 1.55, 0.25, -0.42]],
  4: [[2.9, 0, 2.9, 6, 0.1, 1.8, 4, 1.8]], 5: [[3.6, 6, 0.6, 6, 0.4, 3.4], ['o', 1.9, 1.95, 1.9, 1.9, 0.36, -0.4]], 6: [['o', 2, 1.9, 1.85, 1.85, 0, 1], [0.2, 2.2, 0.9, 4.4, 2.9, 6]], 7: [[0.2, 6, 3.8, 6, 1.5, 0]], 8: [['o', 2, 4.5, 1.5, 1.45, 0, 1], ['o', 2, 1.5, 1.85, 1.5, 0, 1]], 9: [['o', 2, 4.1, 1.85, 1.85, 0, 1], [3.8, 3.8, 3.1, 1.6, 1.1, 0]],
  A: [[0, 0, 2, 6, 4, 0], [0.8, 2.1, 3.2, 2.1]], D: [[0.3, 0, 0.3, 6, 1.7, 6], ['o', 1.7, 3, 2.1, 3, 0.25, -0.25], [1.7, 0, 0.3, 0]], E: [[3.6, 6, 0.4, 6, 0.4, 0, 3.7, 0], [0.4, 3.1, 3, 3.1]], F: [[3.7, 6, 0.4, 6, 0.4, 0], [0.4, 3.1, 3, 3.1]], I: [[2, 0, 2, 6]], L: [[0.5, 6, 0.5, 0, 3.7, 0]], M: [[0, 0, 0.3, 6, 2, 2.2, 3.7, 6, 4, 0]], N: [[0.3, 0, 0.3, 6, 3.7, 0, 3.7, 6]], O: [['o', 2, 3, 2, 3, 0, 1]], U: [[0.3, 6, 0.3, 1.9], ['o', 2, 1.9, 1.7, 1.9, 0.5, 1], [3.7, 1.9, 3.7, 6]], V: [[0, 6, 2, 0, 4, 6]], Z: [[0.2, 6, 3.8, 6, 0.2, 0, 3.8, 0]],
};
// Os traços de uma palavra (ou de uma figura) em troços direitos: [x0, y0, x1, y1]
const arco = ([, x, y, a, b, de, ate]) => { const n = max(6, Math.ceil(Math.abs(ate - de) * 22)), L = []; for (let i = 0; i < n; i++) { const p = (de + (ate - de) * i / n) * TAU, q = (de + (ate - de) * (i + 1) / n) * TAU; L.push([x + cos(p) * a, y + sin(p) * b, x + cos(q) * a, y + sin(q) * b]); } return L; };
const palavra = (s, y0 = 0) => { const L = [], T = [...s]; let x = 0; for (const l of T) { if (l === ' ') { x += 3; continue; } for (const t of TR[l] || []) { if (t[0] === 'o') for (const q of arco(t)) L.push([q[0] + x, q[1] + y0, q[2] + x, q[3] + y0]); else for (let i = 0; i + 3 < t.length; i += 2) L.push([t[i] + x, t[i + 1] + y0, t[i + 2] + x, t[i + 3] + y0]); } x += l === 'I' || l === '1' ? 4.2 : 5.4; } const w = x - 1.4; return L.map(q => [q[0] - w / 2, q[1], q[2] - w / 2, q[3]]); };
const FIGURA = {
  sol: () => { const L = arco(['o', 0, 3, 1.9, 1.9, 0, 1]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; L.push([cos(a) * 2.7, 3 + sin(a) * 2.7, cos(a) * 4.1, 3 + sin(a) * 4.1]); } return L; },
  coracao: () => { const p = n => [16 * sin(n) ** 3 / 5, 3.2 + (13 * cos(n) - 5 * cos(2 * n) - 2 * cos(3 * n) - cos(4 * n)) / 5], L = []; for (let i = 0; i < 30; i++) L.push([...p(i / 30 * TAU), ...p((i + 1) / 30 * TAU)]); return L; },
};
// n pontos por igual ao longo dos traços
const pontos = (L, n) => { const C = L.map(q => hypot(q[2] - q[0], q[3] - q[1])), T = C.reduce((a, b) => a + b, 0), o = []; let k = 0, s = 0; for (let i = 0; i < n; i++) { const d = (i + 0.5) / n * T; while (k < L.length - 1 && s + C[k] < d) s += C[k++]; const u = C[k] ? (d - s) / C[k] : 0, q = L[k]; o.push(q[0] + (q[2] - q[0]) * u, q[1] + (q[3] - q[1]) * u); } return o; };
const DV = /* glsl */`attribute vec2 de, para; attribute float s; uniform float k, T, h, m, acende; uniform vec3 c0, c1, O; varying vec3 vC; varying float vA;
void main(){ float e = clamp(k * 1.5 - s * .5, 0., 1.); e = e * e * (3. - 2. * e); vec2 p = mix(de, para, e) * m + vec2(sin(T * .9 + s * 40.), cos(T * .7 + s * 31.)) * .16; vec3 F = cameraPosition - O; F = normalize(vec3(F.x, 0., F.z)); vec3 R = vec3(F.z, 0., -F.x); float b = sin(e * 3.14159);
  vec3 P = O + R * p.x + vec3(0., p.y, 0.) + F * b * (s - .5) * 14.; vC = mix(c0, c1, e) * (1. - .45 * b); vA = clamp(acende * 1.6 - s * .6, 0., 1.); vec4 o = viewMatrix * vec4(P, 1.); gl_Position = projectionMatrix * o; float g = 1.25 * h / max(-o.z, 1.), M = max(g, 2.2); vA *= min(1., .4 + .6 * g / M); gl_PointSize = min(M, 40.); if (vA < .01) gl_Position = vec4(2., 2., 2., 1.); }`;
const DF = 'varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(vC*mix(1.,1.9,smoothstep(.5,0.,d)),vA*smoothstep(1.,.35,d)); }';

export class Drones {
  // O: o meio do desenho, em baixo. Cada unidade das letras são m metros; o desenho está sempre virado para quem o vê
  constructor(g, x, y, z, m = 4.1) {
    const TEL = g.input?.touch || g.Q?.movel, n = this.n = TEL ? 190 : 320, R = rng(77); this.g = g; this.m = m; this.que = ''; this.k = 1; const G = this.G = new THREE.BufferGeometry(), s = new Float32Array(n).map(() => R()), A = k => { const a = new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage); G.setAttribute(k, a); return a; };
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); G.setAttribute('s', new THREE.BufferAttribute(s, 1)); this.de = A('de'); this.para = A('para'); for (let i = 0; i < n; i++) { this.para.array[i * 2] = (R() - 0.5) * 16; this.para.array[i * 2 + 1] = -8 - R() * 3; }
    this.u = { k: { value: 1 }, T: { value: 0 }, h: { value: 700 }, m: { value: m }, acende: { value: 0 }, c0: { value: new THREE.Vector3(1, 1, 1) }, c1: { value: new THREE.Vector3(1, 1, 1) }, O: { value: new THREE.Vector3(x, y, z) } };
    this.p = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...FOGO, uniforms: this.u, vertexShader: DV, fragmentShader: DF })); this.p.frustumCulled = false; this.p.renderOrder = 60; g.scene.add(this.p);
  }
  // Ir para outro desenho: texto (com | muda de linha), 'sol' ou 'coracao'; nada apaga-os. seg: quanto demoram a lá chegar
  mostra(que, cor = CORES.prata, seg = 1.6) {
    if (que === this.que) return; const era = this.que, U = this.u; this.que = que; if (!que) return; let L = FIGURA[que]?.(); if (!L) { const P = que.split('|'); L = P.flatMap((s, i) => palavra(s, (P.length - 1 - i) * 8.2)); } const w = L.reduce((a, q) => max(a, Math.abs(q[0]), Math.abs(q[2])), 1), e = min(1, 15 / w), N = pontos(L.map(q => [q[0] * e, 3 + (q[1] - 3) * e, q[2] * e, 3 + (q[3] - 3) * e]), this.n);
    const a = this.de.array, b = this.para.array, k = this.k; for (let i = 0; i < b.length; i += 2) { const q = min(1, max(0, k * 1.5 - this.G.attributes.s.array[i / 2] * 0.5)), v = era ? q * q * (3 - 2 * q) : 1; a[i] += (b[i] - a[i]) * v; a[i + 1] += (b[i + 1] - a[i + 1]) * v; } b.set(N); this.de.needsUpdate = this.para.needsUpdate = true; U.c0.value.lerp(U.c1.value, era ? k : 1); U.c1.value.set(...cor); this.k = 0; this.seg = seg;
  }
  update(dt, T, ve) { const U = this.u, c = this.g.camera; this.k = min(1, this.k + dt / (this.seg || 1)); U.k.value = this.k; U.T.value = T; U.acende.value = max(0, min(1, U.acende.value + dt * (this.que ? 0.6 : -0.5))); U.h.value = (this.g.ph || 700) / (2 * Math.tan(c.fov * Math.PI / 360)); this.p.visible = ve && U.acende.value > 0; }
  tira() { this.g.scene.remove(this.p); this.G.dispose(); this.p.material.dispose(); }
}
