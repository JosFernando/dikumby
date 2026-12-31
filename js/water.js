// Mar: a mesma função de ondas corre na GPU (imagem) e no CPU (flutuação).
import * as THREE from 'three';
import { SEA, U, patch } from './materials.js';
import { BAIA_GLSL, baia, uvMundo } from './mapa.js';

// dir x, dir z, comprimento, amplitude, velocidade
const WAVES = [[0.94, 0.34, 34, 0.30, 5.6], [0.78, -0.62, 21, 0.19, 4.6], [0.99, -0.12, 11, 0.085, 3.7], [0.4, 0.92, 7.3, 0.05, 3.0]];
let heightFn = null, abrigo = () => 1; export const setHeightFn = (f, a) => { heightFn = f; if (a) abrigo = a; }; // abrigo: 1 no mar aberto, menos na baía, no porto e atrás do Mussulo
export let seaState = { amp: 1, nivel: 0, cheia: null /* uma cheia à volta de um ponto: { x, z, r, y } (js/acontece/telhados.js) */ }; // nivel: quanto o mar da baía está acima (ou abaixo) do costume, na Grande Kalema (js/acontece/kalema.js)

// Quanto a água desceu ou subiu aqui: só mexe na baía
const naCheia = (x, z) => { const c = seaState.cheia; if (!c) return 0; const t = Math.min(1, Math.max(0, (c.r - Math.hypot(x - c.x, z - c.z)) / (c.r * 0.28))); return c.y * t * t * (3 - 2 * t); };
export const recuo = (x, z) => (seaState.nivel && seaState.nivel * baia(x, z)) + naCheia(x, z);
export function waveHeight(x, z, t) {
  const mar = SEA + recuo(x, z), depth = mar - heightFn(x, z), k = Math.min(1, Math.max(0.12, depth / 7)) * seaState.amp * abrigo(x, z); let h = mar;
  for (const w of WAVES) { const f = 6.28318 / w[2]; h += w[3] * k * (Math.exp(Math.sin((x * w[0] + z * w[1]) * f + t * w[4] * f) - 1) * 2.2 - 1.0); }
  return h;
}
export function makeWater(scene, heightTex) {
  const R = 72, S = 112, pos = [], idx = [];
  for (let i = 0; i <= R; i++) { const r = i === 0 ? 0 : 1.2 * Math.pow(1.118, i) + i * 0.9; for (let j = 0; j < S; j++) { const a = j / S * 6.28318; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S, c = a + S, d = b + S; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx);
  const wv = WAVES.map(w => `{ float f=${(6.28318 / w[2]).toFixed(5)}; vec2 d=vec2(${w[0].toFixed(3)},${w[1].toFixed(3)}); float ph=dot(p,d)*f+uTime*${(w[4] * 6.28318 / w[2]).toFixed(5)}; float e=exp(sin(ph)-1.); h+=${w[3].toFixed(3)}*(e*2.2-1.); dd+=d*(${(w[3] * 2.2).toFixed(4)}*e*cos(ph)*f); }`).join('\n');
  const uni = { uHeight: { value: heightTex }, uAmp: { value: 1 }, uOff: { value: new THREE.Vector2() }, /* até quatro clarões no céu (fogo de artifício): sítio e cor, js/acontece/ano.js */ uFg: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uFgC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uFgN: { value: 0 }, uCheia: { value: new THREE.Vector4(0, 0, 1, 0) } };
  const F = `uniform sampler2D uHeight; uniform float uAmp; uniform vec4 uCheia; float cheia(vec2 p){ return uCheia.w*(1.-smoothstep(uCheia.z*.72,uCheia.z,distance(p,uCheia.xy))); } vec2 leito(vec2 p){ vec2 u=${uvMundo('p')}; return u.x<0.||u.y<0.||u.x>1.||u.y>1.?vec2(-14.,1.):texture2D(uHeight,u).rg; } float bed(vec2 p){ return leito(p).x; }
    float wave(vec2 p,out vec2 dd){ float h=0.; dd=vec2(0.); ${wv} vec2 q=leito(p); float k=clamp((${SEA.toFixed(2)}-q.r)/7.,.12,1.)*uAmp*q.g; dd*=k; return h*k; }`;
  const m = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, transparent: true }), {
    key: 'water', dentro: false, uniforms: uni, vPars: F + ' uniform vec2 uOff; uniform float uMar; ' + BAIA_GLSL, vBegin: 'vec2 dd; vec2 wpp=position.xz+uOff; float dist=length(position.xz); transformed.y+=wave(wpp,dd)*smoothstep(700.,200.,dist)+uMar*baia(wpp)+cheia(wpp);',
    fPars: 'uniform sampler2D uRipple; uniform vec3 uFg[4], uFgC[4]; uniform int uFgN;' + F,
    fColor: /* glsl */`vec2 P=vWP.xz, dd; wave(P,dd); float dist=length(cameraPosition-vWP), ft=length(fwidth(P)); dd/=1.+ft*ft*.14; float che_=cheia(P), dep=max(vWP.y-bed(P),0.);
      vec2 r1=texture2D(uRipple,P*.071+uTime*vec2(.018,.011)).gb*2.-1., r2=texture2D(uRipple,P*.19-uTime*vec2(.021,-.027)).gb*2.-1., r3=texture2D(uRipple,P*.011+uTime*.0021).gb*2.-1.;
      float ff=1./(1.+dist*.006); vec2 rp=(r1*.5+r2*.42*ff+r3*.5)*(.34+.3*uRain)*mix(.55,1.,ff)/(1.+ft*.55);
      vec3 deep=vec3(.004,.034,.056), sh=vec3(.022,.2,.205), sand=vec3(.33,.28,.19); vec3 wc=mix(sh,deep,smoothstep(.8,9.,dep)); wc=mix(sand,wc,smoothstep(0.,2.4,dep));
      float fn=n1(P*.045+uTime*.004)*.6+n1(P*.21-uTime*.01)*.5; float br=sin(dep*3.2-uTime*1.1+fn*4.)*.5+.5; float foam=smoothstep(1.5,.05,dep)*smoothstep(.42,.8,fn*.7+br*.42); foam=max(foam,smoothstep(.35,.0,dep)*.75*smoothstep(.3,.6,fn)); foam=max(foam,smoothstep(.62,.9,fn+(vWP.y-che_)*.25+.3)*.25*step(4.,dep)*uAmp);
      foam=clamp(foam,0.,1.); wc=mix(wc,vec3(.1,.085,.05),.55*smoothstep(.3,3.,che_)); foam*=1.-.6*smoothstep(.3,3.,che_); diffuseColor.rgb=mix(wc,vec3(.86,.9,.9),foam); diffuseColor.a=max(smoothstep(0.,.5,dep),foam*smoothstep(0.,.08,dep));`,
    fRough: 'roughnessFactor=mix(mix(.045,.16,smoothstep(80.,900.,dist))+min(ft*.012,.14),.8,foam);',
    fNormal: 'normal=normalize((viewMatrix*vec4(normalize(vec3(-dd.x+rp.x,1.,-dd.y+rp.y)),0.)).xyz);',
    fLight: 'reflectedLight.directDiffuse+=vec3(.02,.2,.17)*uSunCol*pow(max(dot(normalize(vWP-cameraPosition),normalize(uSunDir*vec3(1.,.3,1.))),0.),3.)*smoothstep(-.1,.5,vWP.y+1.8)*.35*(1.-foam);'
      + `{ vec3 V_=normalize(vWP-cameraPosition), N_=normalize((vec4(normal,0.)*viewMatrix).xyz), R_=reflect(V_,N_); R_.y=max(R_.y,0.)+.05+.1*smoothstep(60.,500.,dist); R_=normalize(R_); float F_=.02+.98*pow(1.-max(dot(N_,-V_),.15),5.);
        reflectedLight.indirectSpecular=mix(skyLUT(normalize(R_+vec3(0.,.13,0.)))*F_*(1.-foam*.8),reflectedLight.indirectSpecular,smoothstep(.2,.55,R_.y)*.85);
        if(uNight>.05&&foam<.9){ vec2 h_=normalize(V_.xz+rp*.5); float el=max(R_.y-.05,0.), j_=n1(P*vec2(.31,.27)+uTime*.05)-.5; vec3 s_=vec3(0.);
          for(int i=0;i<4;i++){ float t_=(14.+float(i*i)*17.)*(1.+j_*.7), w_=8./t_-el; vec2 q_=cuv(P+h_*t_); if(outC(q_)) continue; vec3 l_=textureLod(uLamp,q_,0.).rgb; s_+=l_*l_*exp(-w_*w_*26.)*exp(-t_*.004); }
          reflectedLight.indirectSpecular+=s_*uNight*F_*(1.6+2.4*smoothstep(.1,.6,abs(rp.x+rp.y)))*(1.-foam); }
        /* o fogo de artifício na água: uma estrada de luz por baixo de cada flor, partida em riscos pelas ondas */
        if(uFgN>0){ vec3 f_=vec3(0.); vec2 h2_=normalize(R_.xz+rp*.3); float r_=sqrt(max(-V_.y,0.)); for(int i=0;i<4;i++){ if(i>=uFgN) break; vec3 l_=normalize(uFg[i]-vWP); vec2 g_=normalize(l_.xz); float c_=h2_.x*g_.y-h2_.y*g_.x, e_=R_.y-l_.y, v_=V_.x*g_.y-V_.z*g_.x; f_+=uFgC[i]*step(0.,dot(h2_,g_))*exp(-c_*c_*140.)*exp(-e_*e_*2.6)*smoothstep(.42,.66,texture2D(uNoise,vec2(v_*.9+float(i)*.37,r_*3.4+uTime*.05)).a); } reflectedLight.indirectSpecular+=f_*F_*.7*(1.-foam); } }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.position.y = SEA; mesh.receiveShadow = true; mesh.renderOrder = 5; scene.add(mesh);
  mesh.fogo = uni; mesh.follow = cam => { const s = 4; mesh.position.x = Math.round(cam.x / s) * s; mesh.position.z = Math.round(cam.z / s) * s; uni.uOff.value.set(mesh.position.x, mesh.position.z); uni.uAmp.value = seaState.amp; U.uMar.value = seaState.nivel; const h = seaState.cheia; h ? uni.uCheia.value.set(h.x, h.z, h.r, h.y) : uni.uCheia.value.set(0, 0, 1, 0); };
  return mesh;
}
