// Todos os materiais do mundo passam por patch(): névoa atmosférica (mesma tabela do céu), luz dos
// candeeiros, sombras longínquas e oclusão do céu nas ruas (ver luz.js), reflexos nítidos em vidro e tinta.
import * as THREE from 'three';
import { comGemeos } from './gemeos.js';
import { atlas } from './carros/atlas.js';
import { BAIA_GLSL, SEA, uvMundo } from './mapa.js';
import { soNaPlaca } from './ficheiros.js';
export { SEA };

export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 },
  uLamp: { value: null }, uSkyLUT: { value: null }, uNoise: { value: null }, uOcc: { value: null }, uShH: { value: null }, uCity: { value: null }, uTex: { value: null }, uTexN: { value: null },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uFogD: { value: 0.0006 }, uFogH: { value: 0.012 }, uWind: { value: 1 }, uMar: { value: 0 }, /* quanto o mar da baía está acima ou abaixo do costume */
  uCalcada: { value: null }, uSand: { value: null }, uRipple: { value: null },
  // Corte de luz (ver mod/apagao.js): x, z, raio e força. A força desce de 1 a 0 e as janelas voltam uma a uma
  uCorte: { value: new THREE.Vector4(0, 0, 0, 0) },
  // Ilha com gerador no meio do escuro: x, z, raio e força
  uFica: { value: new THREE.Vector4(0, 0, 0, 0) },
  // Geradores acesos no meio do escuro, cada um com a rua à volta (acontece/geradores.js): x, z, altura do chão e força. uAcesoN 0: não há nenhum
  uAceso: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uAcesoN: { value: 0 },
  // Clarão: a luz de um tiro, de uma explosão ou de uma faísca (posição e alcance; cor). Ver fx.luz
  uRaioP: { value: new THREE.Vector4(0, 0, 0, 0) }, uRaioC: { value: new THREE.Vector3() },
  // Dentro das salas (ver interior.js): luz de base, até seis focos e acerto da exposição
  // Luz de cinema: nos planos com câmara própria, a cara de quem está à sombra não fica às escuras
  uCheio: { value: 0 },
  uDentro: { value: 0 }, uSala: { value: new THREE.Color(0, 0, 0) }, uEx: { value: 1 }, uFocoP: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uFocoC: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) },
};

// Luz que se soma ao que está por trás. Na soma normal o quarto canal da tela passa de 1 e marca o ponto como «chispa»: coisa pequena e
// rápida, que post.js mostra logo em vez de a diluir nas imagens anteriores. SOMA é para halos e poças de luz, que não precisam disso
export const SOMA = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, CHISPA = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };

export const SKY_FN = /* glsl */`
uniform sampler2D uSkyLUT;
vec3 skyLUT(vec3 d){ float el=asin(clamp(d.y,-1.,1.))/1.5707963; return texture2D(uSkyLUT, vec2(atan(d.z,d.x)*0.15915494+0.5, 0.5+0.5*sign(el)*sqrt(abs(el)))).rgb; }
`;
const F_PARS = /* glsl */`
varying vec3 vWP;
uniform float uTime,uNight,uWet,uRain,uFogD,uFogH,uMar; ${BAIA_GLSL} uniform sampler2D uLamp,uNoise,uOcc,uShH,uCity; uniform vec3 uSunDir,uSunCol; uniform highp sampler2DArray uTex,uTexN; uniform float uDentro,uEx; uniform vec3 uSala,uFocoC[6],uRaioC; uniform vec4 uFocoP[6],uCorte,uFica,uRaioP,uAceso[6]; uniform float uAcesoN;
${SKY_FN}
float gSun=1.;
float aceso(vec2 p,float y){ float s=0.; if(uAcesoN>0.) for(int i=0;i<6;i++){ vec4 a=uAceso[i]; if(a.w>0.){ float d=1.-min(distance(p,a.xy)/17.,1.); s+=a.w*d*d*exp(-max(y-a.z-4.,0.)*.16); } } return s; }
float corte(vec2 p){ return uCorte.w<=0.?1.:max(uAcesoN>0.?min(1.,aceso(p,-99.)*3.):0.,max(1.-(1.-smoothstep(uCorte.z-9.,uCorte.z+9.,distance(p,uCorte.xy)))*smoothstep(.04,.3,uCorte.w),uFica.w*(1.-smoothstep(uFica.z*.55,uFica.z,distance(p,uFica.xy))))); }
float corteJ(vec2 p,float h){ return uCorte.w>0.&&distance(p,uCorte.xy)<uCorte.z&&uFica.w*step(distance(p,uFica.xy),uFica.z*.8)<.5?mix(h<.45?.1+.03*sin(uTime*8.+h*150.)*sin(uTime*5.3+h*61.):0.,1.+1.6*smoothstep(.05,0.,h-uCorte.w),step(uCorte.w,h)):1.; }
vec3 lampLight(vec3 p){ if(uNight<.004) return vec3(0.); vec2 uv=${uvMundo('p.xz')}; vec3 l=texture2D(uLamp,uv).rgb; l*=l; l/=1.+max(max(l.r,l.b)-.3,0.)*1.5; /* onde se juntam vários candeeiros não queima */ return l*exp(-max(p.y-1.-texture2D(uOcc,uv).a*80.,0.)*.16)*uNight*8.5*corte(p.xz)+(uAcesoN>0.?vec3(1.,.72,.4)*2.6*aceso(p.xz,p.y):vec3(0.)); }
vec3 airFog(vec3 col, vec3 wp){ vec3 rd=wp-cameraPosition; float d=length(rd); rd/=max(d,1e-3); float k=rd.y*uFogH; k=abs(k)<1e-5?1e-5:k;
  float a=uFogD*exp(-max(cameraPosition.y,0.)*uFogH)*(1.-exp(-clamp(d*k,-20.,20.)))/k; float f=1.-exp(-max(a,0.));
  return mix(col, skyLUT(normalize(vec3(rd.x,max(rd.y,0.)+0.035,rd.z))), clamp(f,0.,1.)); }
float n1(vec2 p){ return texture2D(uNoise,p).r; }
vec2 cuv(vec2 p){ return ${uvMundo('p')}; }
bool outC(vec2 u){ return u.x<0.||u.x>1.||u.y<0.||u.y>1.; } float brd(vec2 u){ vec2 e=min(u,1.-u); return smoothstep(0.,.025,min(e.x,e.y)); }
float farLit(vec3 p,vec3 n){ vec2 u=cuv(p.xz+n.xz*1.2); if(outC(u)) return 1.; return mix(1.,smoothstep(-.8,.8,p.y+.3-texture2D(uShH,u).r),brd(u)); }
float skyVis(vec3 p,vec3 n){ vec2 u=cuv(p.xz+n.xz*1.4); if(outC(u)) return 1.; vec4 o=texture2D(uOcc,u); float y=max(p.y-o.a*80.,0.); return 1.-brd(u)+brd(u)*(y<6.?mix(o.r,o.g,y/6.):y<16.?mix(o.g,o.b,(y-6.)/10.):mix(o.b,1.,min((y-16.)/30.,1.))); }
// Reflexo nítido: céu com nuvens e um recorte de prédios iluminados pelo sol
float gFosco=0.;   // gancho:carros 1 = na tinta dos carros: prédios esbatidos, sem janelas
vec3 reflC(vec3 r){ vec3 s=skyLUT(normalize(vec3(r.x,max(r.y,.03),r.z))); float cl=smoothstep(.5,.72,n1(r.xz/(max(r.y,0.)+.25)*.1)); s=mix(s,uSunCol*.2+s*.6,cl*step(.02,r.y)*.6);
  float az=atan(r.z,r.x), id=floor(az*9.), sk=.04+.36*n1(vec2(id*.137,.3)); vec2 h=normalize(r.xz+1e-4); float f=max(-dot(h,normalize(uSunDir.xz+1e-4)),0.)*sqrt(max(1.-uSunDir.y*uSunDir.y,0.));
  vec3 amb=skyLUT(vec3(-h.x,.6,-h.y))*.5; vec3 b=mix(vec3(.5,.42,.33),vec3(.34,.33,.32),n1(vec2(id*.31,.7)))*(uSunCol*(.42*f+.05)+amb); float wn=step(.45,fract(az*70.))*step(.4,fract(r.y*32.)); { float fw_=max(fwidth(r.x)+fwidth(r.z),fwidth(r.y)*.5)*70.; wn=mix(wn,.33,max(gFosco,smoothstep(.3,1.1,fw_))); }   // gancho:carros janelas reflectidas sem cintilar em chapa curva
  b*=1.-.55*wn; b+=vec3(1.,.66,.33)*uNight*wn*step(.62,n1(vec2(floor(az*70.),floor(r.y*32.))*.171))*.9;
  vec3 g=vec3(.17,.15,.13)*(uSunCol*.42*max(uSunDir.y,0.)*.6+amb); b=mix(g,b,smoothstep(-.02,.03,r.y)); return mix(b,s,smoothstep(sk-.012-.05*gFosco,sk+.012+.05*gFosco,r.y)); }
`;
const LB = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', /* glsl */`getDirectionalLightInfo( directionalLight, directLight );
  { float w_=1.;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  if(receiveShadow){ vec2 e_=abs(vDirectionalShadowCoord[0].xy/vDirectionalShadowCoord[0].w-.5)*2.; w_=smoothstep(.8,.97,max(e_.x,e_.y)); }
  #endif
  if(w_>.001) w_=mix(1.,farLit(vWP,gNW),w_); else w_=1.;
  directLight.color*=w_*gSun; }`);
if (LB === THREE.ShaderChunk.lights_fragment_begin) console.warn('luz: o three mudou, sombras longínquas desligadas');

// Dentro de uma sala o sol e o céu não contam: só a luz de base e os focos
const DENTRO = /* glsl */`if(uDentro>.5){ vec3 d_=uSala*(.81+.19*gNW.y), s_=vec3(0.), V_=normalize(cameraPosition-vWP); float lz=1.-roughnessFactor; lz*=lz;
  for(int i=0;i<6;i++){ vec4 q=uFocoP[i]; if(q.w<=0.) continue; vec3 l=q.xyz-vWP; float d2=dot(l,l), a=max(1.-d2/(q.w*q.w),0.); a=a*a/(1.+.06*d2); l*=inversesqrt(max(d2,1e-4)); float nl=dot(gNW,l); vec3 c=uFocoC[i]*a; d_+=c*(max(nl,0.)*.8+.2); s_+=c*pow(max(dot(gNW,normalize(l+V_)),0.),mix(8.,150.,lz))*lz*step(0.,nl); }
  reflectedLight.directDiffuse=vec3(0.); reflectedLight.directSpecular=s_; reflectedLight.indirectDiffuse=diffuseColor.rgb*d_; reflectedLight.indirectSpecular*=.12; }`;
// A mesma conta sem brilho, para as superfícies baças do telemóvel
const DENTRO_S = /* glsl */`if(uDentro>.5){ vec3 d_=uSala*(.81+.19*gNW.y);
  for(int i=0;i<6;i++){ vec4 q=uFocoP[i]; if(q.w<=0.) continue; vec3 l=q.xyz-vWP; float d2=dot(l,l), a=max(1.-d2/(q.w*q.w),0.); a=a*a/(1.+.06*d2); d_+=uFocoC[i]*a*(max(dot(gNW,l)*inversesqrt(max(d2,1e-4)),0.)*.8+.2); }
  reflectedLight.directDiffuse=vec3(0.); reflectedLight.indirectDiffuse=diffuseColor.rgb*d_; }`;
// o.dentro: false nas coisas que só existem na rua (as salas não as mostram): poupa-se o pedaço de programa que as ilumina lá dentro
export function patch(mat, o = {}) {
  const extra = o.uniforms || {}, dentro = o.dentro === false ? '' : mat.isMeshLambertMaterial ? DENTRO_S : DENTRO;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, extra);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWP; uniform float uTime,uWind;\n${o.vPars || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vBegin || ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\nvec4 wp_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp_=instanceMatrix*wp_;\n#endif\nvWP=(modelMatrix*wp_).xyz;\n${o.vMain || ''}`);
    let f = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${F_PARS}\n${o.fPars || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.fColor || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.fRough || ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${o.fMetal || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.fNormal || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nvec3 gNW=normalize((vec4(normal,0.)*viewMatrix).xyz); float gVis=skyVis(vWP,gNW);\n${o.fEmis || ''}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${o.fPhys || ''}`)
      .replace('#include <lights_fragment_begin>', LB)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n{ float v_=mix(.3,1.,gVis); reflectedLight.indirectDiffuse*=v_; reflectedLight.indirectSpecular*=mix(.25,1.,gVis); float s_=max(uSunDir.y,0.); reflectedLight.indirectDiffuse+=diffuseColor.rgb*uSunCol*vec3(.36,.3,.225)*(.16*s_+.075*sqrt(max(1.-s_*s_,0.))*step(.001,s_))*(1.-.45*gVis)*(1.-.35*gNW.y); }\nreflectedLight.indirectDiffuse += lampLight(vWP)*diffuseColor.rgb*${(o.lamp ?? 0.32).toFixed(3)};\nif(uRaioP.w>0.){ vec3 l_=uRaioP.xyz-vWP; float r_=uRaioP.w*uRaioP.w, d_=dot(l_,l_), a_=max(1.-d_/r_,0.); if(a_>0.) reflectedLight.indirectDiffuse+=diffuseColor.rgb*uRaioC*(a_*a_/(1.+24.*d_/r_))*(.15+.85*max(dot(gNW,l_*inversesqrt(max(d_,1e-4))),0.)); }\n${o.fLight || ''}\n${dentro}`)
      .replace('#include <fog_fragment>', `${o.fEnd || ''}\ngl_FragColor.rgb = airFog(gl_FragColor.rgb, vWP);`);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => o.key || 'base';
  return mat;
}

const std = p => new THREE.MeshStandardMaterial(p); let LEVE = false;
// No telemóvel as superfícies baças levam a conta simples da luz: ao tamanho daquele ecrã quase não se nota, prepara-se mais depressa e pinta-se mais depressa
export const baca = p => { if (!LEVE) return std(p); const { roughness, metalness, envMapIntensity, ...q } = p; return new THREE.MeshLambertMaterial(q); };
const W2V = 'normalize((viewMatrix*vec4(NW,0.)).xyz)';
// Texturas fotográficas (camadas de uTex): 0 asfalto, 1 betão, 2 relva rala, 3 laterite, 4 terra batida, 5 areia,
// 6 reboco pintado, 7 reboco gasto, 8 bloco de cimento, 9 zinco ferrugento, 10 zinco usado, 11 capim seco, 12 reboco liso
const LAY = /* glsl */`
      vec3 lay(vec2 u,float k){ return texture(uTex,vec3(u,k)).rgb; } vec3 layN(vec2 u,float k){ vec3 n=texture(uTexN,vec3(u,k)).rgb; return vec3(n.xy*2.-1.,n.z); }
      float lum(vec3 c){ return dot(c,vec3(.3,.55,.15)); }
      float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float bx(float x,float a,float b,float w){ return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x)); }`;

const ESPELHO_S = /* glsl */`vec3 mirror(vec3 p,vec3 r,float pd){ vec2 d=normalize(r.xz+1e-5); float k=max(r.y,.015)/max(length(r.xz),1e-3), jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), t=4.4+2.6*jt, w=0.; vec3 a_=vec3(0.);
        for(int i=0;i<6;i++){ vec4 c=textureLod(uCity,cuv(p.xz+d*t),0.); float h=smoothstep(-.3,.6+.05*t,c.a-p.y-k*t)*(1.-w); a_+=max(c.rgb,vec3(.03))*h; w+=h; t*=1.62; }
        vec3 s=skyLUT(normalize(vec3(r.x,max(r.y,.04),r.z)))*(1.-w)+a_*(uSunCol*.16+skyLUT(vec3(-d.x,.6,-d.y))*.45)*.84; float q=7./(k*1.07); vec3 l=texture2D(uLamp,cuv(p.xz+d*q)).rgb; float a=max(l.r,l.b); return s+l*pow(a/.72,9.)*step(q,70.)*smoothstep(.45,1.,uNight)*6.; }`;

export function makeMaterials(T, Q) {
  const M = {}; LEVE = Q.px < 0.9e6;

  // ---------- FACHADAS: janelas recuadas com sombra, cortinas, persianas, grades e reflexos, tudo no shader ----------
  M.facade = patch(baca({ vertexColors: true, roughness: 0.9, metalness: 0 }), {
    key: 'facade' + Q.interiors, lamp: 0.34, dentro: false,
    vPars: 'attribute vec4 aF; varying vec4 vF; varying vec2 vUvM; varying vec3 vNW;',
    vMain: 'vF=aF; vUvM=uv; vNW=normalize(mat3(modelMatrix)*normal);',
    /* fino: um risco v que se repete; com c riscos por ponto do ecrã passa à média m, senão cintila ao longe */ fPars: `varying vec4 vF; varying vec2 vUvM; varying vec3 vNW;${LAY}
      float fino(float v,float m,float c){ return mix(v,m,smoothstep(.2,.5,c)); }`,
    fColor: /* glsl */`
      float st=vF.x, fh=max(vF.y,1.), bw=max(vF.z,1.), sd=vF.w, rg=.92, gl=0.; vec3 emi=vec3(0.), nT=vec3(0.), base=diffuseColor.rgb, N=vNW, V=normalize(vWP-cameraPosition);
      vec2 fw=max(fwidth(vUvM),vec2(1e-4)); float g2=n1(vUvM*.021+sd);
      if(abs(N.y)<.5&&st<9.5){
        vec3 Tn=normalize(vec3(N.z,0.,-N.x)); float hs=h1(vec2(sd,5.)); float ly=st>5.5&&st<6.5?8.:st>3.5&&st<4.5?10.:st>8.5?12.:hs<.42?6.:hs<.9?12.:7.; if(st>1.5&&st<2.5) ly=12.;
        bool cor=ly>9.5&&ly<10.5; vec2 wu=cor?vUvM.yx*vec2(.4,.45):vec2(vUvM.x,-vUvM.y)*(ly>7.5&&ly<8.5?.47:.27); vec3 t=lay(wu,ly); vec3 tn=layN(wu,ly); if(cor) tn.xy=tn.yx;
        float ml=ly<6.5?.375:ly<7.5?.238:ly<8.5?.0505:ly<10.5?.188:.256, L=lum(t)/ml; vec3 wall=ly>7.5&&ly<8.5?mix(t*3.6,base*L*.9,.18):ly>6.5&&ly<7.5?mix(base*mix(1.,L,.55),t*1.1,.2):base*mix(1.,L,.85);
        // sujidade: escorridos, pó vermelho junto ao chão, manchas
        float drip=n1(vec2(vUvM.x*.23+sd*7.,vUvM.y*.011+sd)), dr2=n1(vec2(vUvM.x*.7+sd,vUvM.y*.02)); wall*=1.-(st>8.5?.2:.42)*smoothstep(.5,.78,drip*.6+dr2*.45); wall*=mix(.86,1.1,g2);
        if(st<8.5) wall=mix(wall,vec3(.3,.17,.095)*(.6+.5*L),smoothstep(1.3,0.,vUvM.y+g2*.7-.35)*.62);
        float far=1.; vec2 lo=vec2(.24,.3),hi=vec2(.76,.8); float D=.17;
        if(st>.5&&st<8.5){
          vec2 c=vec2(vUvM.x/bw,vUvM.y/fh), id=floor(c), f=c-id, aw=fw/vec2(bw,fh), mt=vec2(bw,fh); far=clamp(max(aw.x,aw.y)*2.4-.3,0.,1.); float h=h1(id+sd*17.), hb=h1(id*2.7+sd*3.), hw=h1(vec2(sd,3.));
          bool shop=id.y<.5&&st<3.5, door=false, small=st>4.5;
          if(shop){ lo=vec2(.06,.04); hi=vec2(.94,.74); D=.28; } else if(st<1.5){ lo=vec2(.22,.3); hi=vec2(.78,.82); } else if(st<2.5){ lo=vec2(.02,.05); hi=vec2(.98,.97); D=.05; } else if(st<3.5){ lo=vec2(.05,.32); hi=vec2(.95,.86); D=.22; } else if(st<4.5){ lo=vec2(.1,.68); hi=vec2(.9,.82); D=.08; }
          else { lo=vec2(.28,.34); hi=vec2(.72,.76); D=.13; if(id.y<.5&&h<(st>5.5?.42:.34)){ door=true; lo=vec2(.5-.5/bw,.0); hi=vec2(.5+.5/bw,2.15/fh); } else if(st>5.5&&h>.74){ lo=hi=vec2(.5); } }
          vec3 r=vec3(dot(V,Tn),V.y,max(-dot(V,N),.08)); vec2 off=r.xy/r.z*D/mt*(1.-far), q=f+off;
          float hole=bx(f.x,lo.x,hi.x,aw.x)*bx(f.y,lo.y,hi.y,aw.y), inn=bx(q.x,lo.x,hi.x,aw.x)*bx(q.y,lo.y,hi.y,aw.y); vec2 w=(q-lo)/max(hi-lo,vec2(1e-3));
          // peitoril e escorrido por baixo da janela
          float col_=bx(f.x,lo.x-.03,hi.x+.03,.03), sill=col_*bx(f.y,lo.y-.045,lo.y,aw.y)*(1.-far); if(!door&&!shop) { wall*=1.-.5*col_*smoothstep(lo.y,lo.y-.03,f.y)*smoothstep(lo.y-.34,lo.y,f.y)*(.45+dr2)*(1.-far*.6); wall=mix(wall,vec3(.62,.6,.55)*(.7+.3*L),sill*step(st,5.5)*(st>1.5&&st<3.5?0.:1.)); }
          if(st>2.5&&st<3.5) wall*=1.-.4*smoothstep(.72,1.,f.y);
          if(small&&!door){ float sh=max(bx(f.x,lo.x-.15,lo.x-.01,aw.x),bx(f.x,hi.x+.01,hi.x+.15,aw.x))*bx(f.y,lo.y,hi.y,aw.y)*step(hw,.55)*step(st,5.5); vec3 sc=hs<.28?vec3(.05,.2,.17):hs<.5?vec3(.05,.17,.3):hs<.75?vec3(.3,.15,.07):vec3(.6,.57,.5); wall=mix(wall,sc*fino(.7+.3*step(.4,fract(f.y*26.)),.88,aw.y*26.)*(.8+.3*g2),sh*(1.-far*.5)); }
          // sol dentro do vão
          vec3 s=vec3(dot(uSunDir,Tn),uSunDir.y,dot(uSunDir,N)); float sl=1.; if(s.z>.03){ vec2 qs=q+s.xy/s.z*D/mt; vec2 pw=max(aw*1.5,vec2(.03,.025)); sl=bx(qs.x,lo.x,hi.x,pw.x)*bx(qs.y,lo.y,hi.y,pw.y); } sl=mix(sl,.55,far);
          vec3 jamb=wall*.82, cn=vec3(.05); float glass=1., lite=0., night=smoothstep(.15,.6,uNight); vec3 frame=hw<.4?vec3(.62,.62,.6):hw<.65?vec3(.12,.1,.09):hw<.85?vec3(.3,.17,.09):vec3(.35,.36,.37);
          if(door){ glass=0.; vec3 dc=hb<.3?vec3(.28,.14,.07):hb<.55?vec3(.07,.2,.3):hb<.75?vec3(.3,.3,.29):vec3(.06,.22,.14); float pn=bx(w.x,.14,.86,.02)*bx(w.y,.08,.46,.012)+bx(w.x,.14,.86,.02)*bx(w.y,.54,.92,.012); cn=dc*(.72+.35*pn)*(.8+.3*g2); if(hb>.55) cn*=.85+.2*step(.5,fract(w.x*9.)); }
          else { float bl=h1(id*3.3+sd*5.); bool roll=shop?bl<.34:bl>.93&&st<2.5&&st<1.5;
            vec3 rm=vec3(.045,.04,.036)*(1.1-w.y*.5);
            #if ${Q.interiors ? 1 : 0}
            if(far<.9){ vec3 rr=vec3(r.x/bw,r.y/fh,r.z/3.6); vec3 p=vec3(q,0.), tt=(step(0.,rr)-p)/(sign(rr)*max(abs(rr),vec3(1e-4))); float tm=min(tt.x,min(tt.y,tt.z)); vec3 k=p+rr*tm; vec3 wc=mix(vec3(.62,.5,.38),vec3(.42,.5,.55),hb); rm=wc*(tt.y<=tm?(r.y>0.?1.1:.42):tt.z<=tm?.8:.6)*(1.-k.z*.5); if(tt.z<=tm) rm*=mix(1.,.3,bx(k.x,.18+hb*.2,.5+hb*.2,.02)*bx(k.y,0.,.42,.02)); rm*=.16; }
            #endif
            cn=rm; lite=1.;
            if(roll){ glass=0.; float rb=fract(q.y*fh*11.); vec3 rc=hb<.35?vec3(.42,.43,.43):hb<.6?vec3(.1,.22,.34):hb<.8?vec3(.38,.12,.07):vec3(.44,.38,.2); cn=rc*fino(.62+.42*smoothstep(0.,.5,rb)*smoothstep(1.,.6,rb),.85,fw.y*11.)*(.75+.4*g2); lite=0.; }
            else if(shop){ float sf=step(.5,fract(w.y*3.2))*step(.25,h1(floor(vec2(w.x*9.,w.y*3.2))+id+sd)); vec3 pr=mix(vec3(.62,.55,.45),.5+.5*cos(6.28*(h1(floor(vec2(w.x*9.,w.y*3.2))+sd)+vec3(0.,.33,.67))),.22); float it=fract(w.x*9.); cn=mix(rm*1.6,pr*.1*(.45+.55*smoothstep(0.,.3,it)*smoothstep(1.,.7,it))+.02,sf*.55*bx(w.y,.06,.8,.02)*(1.-smoothstep(.02,.09,fw.x))); }
            else if(st<2.5&&st>1.5){ cn=mix(rm,vec3(.3,.29,.26)*fino(.7+.3*step(.35,fract(q.y*fh*9.)),.9,fw.y*9.),step(1.-w.y,bl*.7-.1)*step(.35,hb)); }
            else if(bl<.34){ float op=.1+.3*hb, e=abs(w.x-.5); vec3 fb=h<.6?vec3(.62,.58,.5):h<.7?vec3(.5,.2,.12):h<.8?vec3(.2,.3,.4):h<.9?vec3(.52,.4,.18):vec3(.26,.36,.24); cn=mix(cn,fb*fino(.62+.38*sin(w.x*46.+sin(w.y*5.)),.62,fw.x*7.3/max((hi.x-lo.x)*bw,.2))*.55,step(op,e)); }
            else if(bl<.55) cn=vec3(.5,.48,.43)*fino(.72+.2*sin(w.x*58.),.72,fw.x*9.2/max((hi.x-lo.x)*bw,.2))*.5; else if(bl<.72){ float dn=step(1.-w.y,.35+hb*.5); cn=mix(cn,vec3(.42,.4,.36)*fino(.55+.45*step(.4,fract(q.y*fh*15.)),.82,fw.y*15.),dn); }
            // caixilhos
            float bt=.055; vec2 e=min(w,1.-w)*(hi-lo)*mt; float fr=1.-smoothstep(bt-fw.x,bt+fw.x,min(e.x,e.y)); float nm=st>2.5&&st<3.5?4.:shop?3.:st>1.5&&st<2.5?2.:2.; float mu=abs(fract(w.x*nm+.5)-.5)/nm*(hi.x-lo.x)*bw; fr=max(fr,(1.-smoothstep(.028-fw.x,.028+fw.x,mu))*(1.-far)); if(!roll){ cn=mix(cn,frame,fr); glass*=1.-fr; lite*=1.-fr*.9; }
            // grades de ferro nas casas térreas
            if(small&&!roll&&hw>.2){ float gx=abs(fract(f.x*bw/.13)-.5)*.13, gy=abs(fract(w.y*3.)-.5)/3.*(hi.y-lo.y)*fh, gb=max(1.-smoothstep(.009,.011+fw.x,gx),1.-smoothstep(.011,.013+fw.y,gy))*hole*(1.-smoothstep(.03,.07,fw.x)); cn=mix(cn,hw>.6?vec3(.55,.54,.5):vec3(.05),gb*.9); glass*=1.-gb; }
          }
          // reflexo do vidro
          vec3 Nr=normalize(N+Tn*(h-.5)*.035+vec3(0.,(hb-.5)*.03,0.)+(vec3(n1(vUvM*.05+sd),n1(vUvM*.05+.4),0.)-.5)*.03); float cs=clamp(-dot(V,Nr),0.,1.); float F=st>1.5&&st<2.5?mix(.3,1.,pow(1.-cs,4.)):mix(.075,1.,pow(1.-cs,5.)); vec3 R=reflect(V,Nr); vec3 rc=reflC(R)*F; if(st>1.5&&st<2.5) rc*=mix(base*2.2+.25,vec3(1.),.35);
          float lt=step(1.-(shop?.6:st<2.5&&st>1.5?.22:.34),h)*(.35+.9*hb)*night*lite*corteJ(vWP.xz,fract(h*7.31+hb)); vec3 lc=mix(vec3(1.,.6,.28),vec3(.78,.88,1.),step(.7,h1(vec2(sd,id.y*3.1))));
          vec3 cn2=cn, em=rc*glass+lt*lc*(cn*2.6+.1)*(.75+.5*w.y)*glass; float av=(hi.x-lo.x)*(hi.y-lo.y);
          float a_=mix(hole*inn,av,far), j_=mix(hole*(1.-inn),0.,far); gSun=mix(1.,sl,a_); gl=a_*glass;
          if(shop&&f.y>.74&&far<.9){ float a2=bx(f.y,.75,.83,aw.y); wall=mix(wall,h<.3?vec3(.5,.13,.045):h<.52?vec3(.035,.22,.27):h<.76?vec3(.56,.37,.08):vec3(.58,.55,.48),a2); }
          wall=mix(wall,jamb,j_); diffuseColor.rgb=mix(wall,cn2*(1.-.35*a_*smoothstep(.75,1.,w.y)),a_); emi=em*a_; rg=mix(rg,.35,gl); nT=(Tn*tn.x+vec3(0.,tn.y,0.))*(1.-a_)*.75*(1.-far*.7);
        } else { diffuseColor.rgb=wall; nT=(Tn*tn.x+vec3(0.,tn.y,0.))*.6; }
      } else if(st>9.5){ // zinco: chapas onduladas com ferrugem
        float ly=sd<.55?10.:9.; vec2 wu=vUvM.yx*vec2(.42,.5)+sd; vec3 t=lay(wu,ly), tn=layN(wu,ly); float ml=ly>9.5?.188:.046; float ru=smoothstep(.42,.72,n1(vUvM*.07+sd)*.7+n1(vUvM*.31)*.35); vec3 zn=ly>9.5?t*1.15:t*2.4; zn=mix(zn,base*lum(t)/ml,.3); zn=mix(zn,vec3(.27,.105,.045)*(.5+lum(t)/ml*.5),ru*.6); float sheet=abs(fract(vUvM.x/.86)-.5); zn*=1.-.35*smoothstep(.47,.5,sheet); diffuseColor.rgb=zn*mix(.8,1.12,h1(vec2(floor(vUvM.x/.86),sd*9.))); rg=mix(.5,.85,ru); vec3 Tn=normalize(cross(vec3(0.,1.,0.),N)+1e-4); nT=Tn*tn.y*.7;
      } else { vec2 P=vWP.xz; vec3 t=lay(P*.23,1.); vec3 tn=layN(P*.23,1.); float s1=smoothstep(.45,.75,n1(P*.021+sd)*.7+n1(P*.13)*.35); diffuseColor.rgb=base*lum(t)/.094*mix(1.,.55,s1); nT=vec3(tn.x,0.,-tn.y)*.4; }`,
    fRough: 'roughnessFactor=mix(rg,rg*.55,uWet*.6);',
    fNormal: `{ vec3 NW=vNW+nT; normal=${W2V}; }`,
    fEmis: 'totalEmissiveRadiance+=emi*mix(.45,1.,gVis);',
  });

  // ---------- CHÃO: asfalto com marcas, calçada portuguesa, betão, relva, terra vermelha; espelho de água quando chove ----------
  M.ground = patch(baca({ vertexColors: true, roughness: 0.9 }), {
    key: 'ground', lamp: 0.36, dentro: false,
    vPars: 'attribute vec4 aG; varying vec4 vG; varying vec2 vUvM; varying vec3 vNW;', vMain: 'vG=aG; vUvM=uv; vNW=normalize(mat3(modelMatrix)*normal);',
    fPars: `varying vec4 vG; varying vec2 vUvM; varying vec3 vNW; uniform sampler2D uCalcada;${LAY}
      // Reflexo da rua molhada: percorre o mapa de alturas da cidade (no telemóvel espreita só em seis pontos)
      ${LEVE ? ESPELHO_S : `vec3 mirror(vec3 p,vec3 r,float pd){ vec2 d=normalize(r.xz+1e-5); float k=max(r.y,.015)/max(length(r.xz),1e-3), jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+fract(uTime*7.31)), t=.9+1.4*jt, pt=0.; vec4 c=vec4(0.); float hit=0.; for(int i=0;i<13;i++){ c=textureLod(uCity,cuv(p.xz+d*t),0.); if(c.a>p.y+k*t){ hit=1.; break; } pt=t; t=t*(1.24+.13*jt)+1.2; }
        vec3 s=skyLUT(normalize(vec3(r.x,max(r.y,.04),r.z))); if(hit>.5){ for(int i=0;i<5;i++){ float m=(pt+t)*.5; vec4 c2=textureLod(uCity,cuv(p.xz+d*m),0.); if(c2.a>p.y+k*m){ t=m; c=c2; } else pt=m; } float y=p.y+k*t; vec2 hp=p.xz+d*t; float al=floor((abs(d.x)>abs(d.y)?hp.y:hp.x)/3.2), fl=floor(y/3.3), fa=fract((abs(d.x)>abs(d.y)?hp.y:hp.x)/3.2), fb=fract(y/3.3), wn=mix(.35,smoothstep(.25,.4,fb)*smoothstep(1.,.85,fb)*smoothstep(.2,.35,fa)*smoothstep(1.,.85,fa),pd*smoothstep(60.,18.,t+length(p-cameraPosition))); s=max(c.rgb,vec3(.03))*(uSunCol*.16+skyLUT(vec3(-d.x,.6,-d.y))*.45)*(1.-.45*wn)+vec3(1.,.62,.3)*wn*mix(.3,step(.66,h1(vec2(al,fl))),pd)*smoothstep(.4,1.,uNight)*.8; }
        float hl=7.; vec3 lp=vec3(0.); for(int i=0;i<4;i++){ float q=hl/(k*(.62+.3*float(i))); vec3 l=texture2D(uLamp,cuv(p.xz+d*q)).rgb; float a=max(l.r,l.b); lp+=l*pow(a/.72,9.)*step(q,70.); } return s+lp*smoothstep(.45,1.,uNight)*2.2; }`}`,
    fColor: /* glsl */`
      float kd=vG.x; vec2 P=vWP.xz; vec3 dn=vec3(0.); float rough=.93, mark=0., puddle=0.; vec2 fw=fwidth(vUvM)+1e-4;
      float big=n1(P*.006), mid=n1(P*.031+.3), fin=n1(P*.13+.7);
      if(kd<.5){ // asfalto
        vec2 au_=P/3.4; vec3 t=lay(au_,0.), n=layN(au_,0.); vec3 t2=lay(P.yx/11.+.3,0.); float g=lum(t)/.105; vec3 c=vec3(.125,.12,.112)*mix(.55,1.35,clamp(g*.5+lum(t2)/.105*.22,0.,1.)); c*=mix(.8,1.15,big);
        float u=vUvM.x, v=vUvM.y, hw=vG.y, len=vG.z, ln=vG.w, pis=step(.55,ln)*step(ln,.65); /* pista de corridas: liso, com a linha da borracha (len = desvio dela) e um risco de cada lado */ dn=vec3(n.x,-n.y,0.)*(.8-.5*pis); rough=.93; if(pis>.5) c=vec3(.082,.081,.079)*(.9+.1*clamp(g,.4,1.4))*mix(.92,1.1,big)*(.95+.1*fin);
        // remendos de alcatrão e tampas de esgoto
        vec2 pc=floor(P/9.), pf=fract(P/9.); float ph=mix(h1(pc),.5,pis); if(ph<.3){ vec2 a=vec2(.12+.3*h1(pc+3.),.15+.3*h1(pc+7.)), b=a+vec2(.2+.3*h1(pc+11.),.12+.35*h1(pc+13.)); float pa=bx(pf.x,a.x,b.x,.012+.02*fin)*bx(pf.y,a.y,b.y,.012+.02*fin); c=mix(c,vec3(.062,.06,.058)*(.7+.5*g),pa*.85); dn*=1.-pa*.5; }
        else if(ph>.9){ vec2 q=(pf-.5)*9.; float d=length(q); float mh=1.-smoothstep(.33,.345,d), rgm=bx(d,.3,.36,.012), gr=step(.5,fract(q.x*9.))*step(.5,fract(q.y*9.)); c=mix(c,vec3(.075,.07,.065)*(.6+.8*gr),mh); c=mix(c,vec3(.03),rgm); rough=mix(rough,.5,mh); }
        if(pis>.5){ float au=abs(u); c*=1.-.46*smoothstep(2.9,.5,abs(u-len))*(.7+.3*fin); c=mix(c,vec3(.26,.17,.11)*(.6+.4*g),.4*smoothstep(hw-1.3,hw,au+fin*.9-.5)); mark=max(bx(au,hw-.34,hw-.14,fw.x),0.); c=mix(c,vec3(.62,.61,.57)*(.8+.2*g),mark*.92); rough=mix(rough,.65,mark); }
        else if(ln>.5){ float au=abs(u); float lw=ln>1.5?3.5:3.7; float lc=abs(mod(au-(ln>1.5?.85:.35),lw)/lw-.5); c*=1.-.18*smoothstep(.34,.16,abs(lc-.24))*step(au,hw-1.); c*=1.-.32*smoothstep(.12,0.,lc)*mid;
          // pó e areia vermelha junto ao lancil
          float dst=smoothstep(hw-1.9,hw-.05,au+fin*1.3-.6); c=mix(c,vec3(.3,.175,.1)*(.55+.45*g),dst*.62);
          float inr=step(7.,v)*step(v,len-7.), dash=step(.45,fract(v/7.));
          if(ln>1.5){ mark=max(bx(au,.22,.36,fw.x),max(bx(au,.85+lw-.07,.85+lw+.07,fw.x),step(2.5,ln)*bx(au,.85+2.*lw-.07,.85+2.*lw+.07,fw.x))*dash)*inr; mark=max(mark,bx(au,hw-.95,hw-.82,fw.x)*inr); }
          else if(ln>.8){ mark=max(bx(au,-.07,.07,fw.x)*dash*inr, bx(au,hw-2.35,hw-2.25,fw.x)*inr*.7*step(5.5,hw)); mark=max(mark,bx(au,hw-.35,hw-.23,fw.x)*step(hw,5.4)); }
          if(len>30.){ float ve=min(v,len-v); mark=max(mark,bx(ve,1.2,4.2,fw.y)*step(.5,fract(u/1.1+.25))*step(au,hw-.5)); float side=v<len*.5?1.:-1.; mark=max(mark,bx(ve,5.2,5.6,fw.y)*step(0.,u*side)*step(au,hw-.6)); }
          mark*=smoothstep(.18,.5,g*.33+mid*.55+fin*.2-.08)*.88; c=mix(c,vec3(.6,.58,.53)*(.75+.25*g),mark); rough=mix(rough,.7,mark); }
        float oil=smoothstep(.68,.8,n1(P*.055+.13)); c*=1.-.4*oil; rough-=.25*oil; diffuseColor.rgb=c*vColor.rgb;
      } else if(kd<1.5||(kd>3.5&&kd<4.5)){ // calçada; tipo 4 = ondas da Marginal
        vec4 s=texture2D(uCalcada,P/1.7); float w=0.;
        if(kd>3.5){ float q=vUvM.x+sin(vUvM.y*1.05)*.62; w=smoothstep(.46,.5,abs(fract(q/2.2)-.5)*2.); } else { vec2 g=abs(fract(P/6.)-.5); w=step(.455,max(g.x,g.y))*.8; vec2 g2=abs(fract(P/6.+.5)-.5); w=max(w,step(g2.x+g2.y,.13)*.8); }
        vec3 t=lay(P/2.6,1.); vec3 c=mix(vec3(.6,.555,.48),vec3(.105,.1,.1),w)*(.3+s.r*.85)*(.7+.3*lum(t)/.094); c*=mix(.66,1.1,mid); c=mix(c,vec3(.36,.215,.13)*s.r,smoothstep(.42,.85,big*.6+fin*.45)*.5); diffuseColor.rgb=c*vColor.rgb; dn=vec3(s.gb*2.-1.,0.)*.9; rough=.8;
      } else if(kd<2.5){ vec2 q=P/2.9; vec3 t=lay(q,1.), n=layN(q,1.); vec2 g=abs(fract(P/4.)-.5); float j=smoothstep(.492,.498,max(g.x,g.y)); diffuseColor.rgb=vColor.rgb*lum(t)/.094*mix(.68,1.1,mid)*(1.-.5*j)*(1.-.35*smoothstep(.55,.75,fin)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.2,.12),smoothstep(.5,.8,big)*.35); dn=vec3(n.x,-n.y,0.)*.7; }
      else if(kd<3.5){ vec2 q=P/2.4; vec3 t=lay(q,2.), t2=lay(q*.8+.4,11.), n=layN(q,2.); float g=n1(P*.045)*.55+n1(P*.21)*.45, tr_=step(.5,vG.w); /* relvado tratado: mais verde, só um ou outro sítio pisado */ diffuseColor.rgb=mix(t*mix(vec3(1.2,1.95,1.35),vec3(1.5,3.1,1.35),tr_),t2*mix(vec3(.66,.68,.44),vec3(.62,.86,.4),tr_),smoothstep(mix(.42,.56,tr_),mix(.66,.86,tr_),g+big*.2-.1)*mix(1.,.7,tr_))*vColor.rgb*mix(.8,1.15,fin); dn=vec3(n.x,-n.y,0.); }
      else { vec2 q=P/2.7; vec3 t=lay(q,4.), t2=lay(q*.71+.2,3.), n=layN(q,4.); float m=smoothstep(.35,.65,mid*.6+fin*.45); vec3 c=mix(t*vec3(1.35,1.45,1.5),t2*vec3(2.3,2.6,2.5),m); c*=mix(.78,1.14,big); float tr=smoothstep(.55,.7,n1(P*.019+.2)); c=mix(c,c*vec3(1.18,1.2,1.2)+.025,tr*.5); diffuseColor.rgb=c*vColor.rgb; dn=vec3(n.x,-n.y,0.)*.9; }
      float up=step(.5,vNW.y); puddle=smoothstep(.55,.63,n1(P*.017+.61)*.72+mid*.3)*uWet*up*(kd<.5?1.:.55); float wet=uWet*up;
      diffuseColor.rgb*=mix(1.,.52,wet*.8); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5,puddle); if(up<.5) dn=vec3(0.); vec3 wEm=vec3(0.);`,
    fRough: 'roughnessFactor=mix(mix(rough,.42,wet),.12,puddle);',
    fNormal: `if(up>.5){ vec3 r=vec3(0.); if(uRain>.01){ vec2 q=P*3.4; vec2 ip=floor(q); float hh=fract(sin(dot(ip,vec2(12.9,78.2)))*43758.5); vec2 fp=fract(q)-.5; float tt=fract(uTime*1.3+hh), dd=length(fp); float rg=sin((dd-tt*.5)*48.)*smoothstep(.07,0.,abs(dd-tt*.5))*(1.-tt); r=vec3(fp/max(dd,.01)*rg,0.)*uRain*.45*smoothstep(15.,4.,length(cameraPosition-vWP)); }
      vec3 NW=vec3(dn.x*.7*(1.-puddle)+r.x*.3,1.,dn.y*.7*(1.-puddle)+r.y*.3); NW=normalize(NW+vec3(vNW.x,0.,vNW.z)); normal=${W2V};
      if(wet>.03){ vec3 V=normalize(vWP-cameraPosition); vec3 Nr=normalize(vec3(dn.x*.05*(1.-puddle)+r.x*.12,1.,dn.y*.05*(1.-puddle)+r.y*.12)); float cs=clamp(-dot(V,Nr),0.,1.), F=mix(.035,1.,pow(1.-cs,5.)); F*=mix(kd<.5?.42:.16,1.,puddle)*wet; if(F>.004) wEm=mirror(vWP,reflect(V,Nr),puddle)*F; } }`,
    fEmis: 'totalEmissiveRadiance+=wEm;',
  });

  // ---------- TERRENO: praia, terra laterítica, capim e falésias em camadas (Miradouro da Lua) ----------
  const semBairro = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); semBairro.needsUpdate = true; M.uBat = { value: semBairro };
  M.terrain = patch(baca({ roughness: 0.95 }), {
    key: 'terrain', dentro: false, uniforms: { uBat: M.uBat }, vPars: 'attribute float aSand; varying float vSand; varying vec3 vNW;', vMain: 'vSand=aSand; vNW=normalize(normal);',
    fPars: `varying float vSand; varying vec3 vNW; uniform sampler2D uSand,uBat;${LAY}`,
    fColor: /* glsl */`
      vec2 P=vWP.xz; vec4 s=texture2D(uSand,P/3.5); float a=n1(P*.0045), b=n1(P*.027), c2=n1(P*.16); float dist=length(vWP-cameraPosition), nr=smoothstep(140.,40.,dist);
      vec3 ts=lay(P/2.8,5.), tr=lay(P/3.1,4.), tl=lay(P/2.6,3.), tg=lay(P/2.9,11.); vec3 tn=vSand>.5?layN(P/2.8,5.):layN(P/3.1,4.);
      vec3 beach=ts*vec3(2.42,2.32,2.12)*mix(.82,1.1,b)*(.8+s.r*.28)*(.94+.12*c2);
      vec3 red=mix(tr*vec3(1.35,1.45,1.5),tl*vec3(2.5,2.9,2.8),smoothstep(.3,.7,b));
      float bat=texture2D(uBat,${uvMundo('P')}).r; bat=smoothstep(.1,.62,bat+(b-.5)*.34+(c2-.5)*.22)*(1.-vSand);
      vec3 dry=mix(tg*vec3(1.12,1.,.6),tg*vec3(.6,.7,.33),smoothstep(.55,.9,a+(b-.5)*.3))*(.65+c2*.7);
      vec3 col=mix(red,dry,smoothstep(.44,.66,a*.6+b*.5+c2*.16)*.88*(1.-bat));
      vec3 pis=mix(ts*vec3(2.05,1.72,1.34),tr*vec3(1.75,1.72,1.62),.3+.4*b); pis*=.86+.24*c2; col=mix(col,pis,bat*.86);
      float sl=1.-vNW.y; float y=vWP.y+(b-.5)*5.+(c2-.5)*1.2; float k=fract(y/15.);
      vec3 strat=k<.22?vec3(.72,.6,.48):k<.4?vec3(.62,.3,.16):k<.55?vec3(.78,.52,.36):k<.78?vec3(.47,.17,.09):vec3(.8,.7,.58); strat*=.72+.4*n1(vec2(y*.09,a));
      col=mix(col,strat*(.75+lum(tl)*4.),smoothstep(.12,.3,sl)*(1.-vSand)); col=mix(col,beach,vSand);
      float wetS=smoothstep(1.5,.1,vWP.y-(${SEA.toFixed(1)}))*vSand; col*=mix(1.,.5,max(wetS,uWet*.6)); if(vWP.y<${SEA.toFixed(1)}){ float mar_=${SEA.toFixed(1)}+uMar*baia(vWP.xz); col*=mix(vec3(1.),vec3(.45,.8,.85),smoothstep(0.,4.,mar_-vWP.y)); /* o fundo à mostra: molhado, com lodo e limos */ float a_=smoothstep(0.,1.2,vWP.y-mar_)*smoothstep(0.,1.4,${SEA.toFixed(1)}-vWP.y); if(a_>0.) col=mix(col,col*mix(vec3(.5,.52,.46),vec3(.26,.34,.2),smoothstep(.5,.72,n1(vWP.xz*.09)*.6+n1(vWP.xz*.6)*.5)),a_); }
      diffuseColor.rgb=col;`,
    fRough: 'roughnessFactor=mix(.96,.32,max(wetS*.85,uWet*.35));',
    fNormal: `{ vec3 NW=normalize(vNW+vec3(tn.x,0.,-tn.y)*.8*nr+vec3(s.g*2.-1.,0.,s.b*2.-1.)*.3*vSand/(1.+length(fwidth(vWP.xz))*1.6)); normal=${W2V}; }`,
  });

  // ---------- CARROS ----------
  // aMat = metal, rugosidade, tipo, luz. Tipos: 0 cor do vértice, .5 envernizada, 1 tinta, 2 desenho sobre a tinta, 3 desenho opaco,
  // 4 desenho recortado, 5 segunda cor, 6 matrícula, 7 frase, 8 destino. Luzes: 1 a 7 lisas, 8 farol, 9 farolim, 10 lateral, 11 néon.
  // Coordenadas de textura negativas são a distância às juntas dos painéis (-1 - metros). Mesma tinta para os carros longe (LONGE).
  const DES = atlas(Q.px > 0.8e6, cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }), carF = longe => ({ key: 'car' + Q.clearcoat + (longe ? 'l' : ''), lamp: 0.3, dentro: false,
    fPars: `varying vec4 vM; varying vec3 vLP; varying vec2 vUvC; uniform sampler2D uAtl;${longe ? 'varying vec3 vPt; varying vec4 vLz; flat varying vec4 vPq;\n#define uPaint vPt\n#define UB vec3(-1.,0.,0.)\n#define uDirt .3\n#define L0 0.\n#define L1 vLz.x\n#define L2 vLz.y\n#define L3 0.\n#define L4 vLz.w\n#define L5 vLz.w\n#define L6 vLz.z\n#define L7 vLz.x\n' : 'uniform float uL[8]; uniform vec3 uPaint,uBand; uniform float uDirt; uniform vec4 uPl[3],uGasto,uPart,uPec[9],uMan[3]; varying float vMo;\n#define UB uBand\n#define L0 uL[0]\n#define L1 uL[1]\n#define L2 uL[2]\n#define L3 uL[3]\n#define L4 uL[4]\n#define L5 uL[5]\n#define L6 uL[6]\n#define L7 uL[7]\n'}${LAY}`,
    fColor: /* glsl */`float pf=floor(vM.z*2.+.5)*.5, lz=floor(vM.w+.5), gls=step(.5,vM.x)*step(vM.x,.6)*step(vM.y,.06)*step(pf,.2), tin=step(.3,pf)*(1.-step(1.6,pf))+step(4.6,pf)*step(pf,5.4), junta=0., fer=0.; vec2 uA=vUvC; vec3 Vv=vWP-cameraPosition; float dv=length(Vv); Vv/=max(dv,1e-3); vec4 tx=vec4(0.);${longe ? '' : ' int pz=0; if(lz>15.5){ pz=int(lz-15.5); lz=0.; }'}
      if(pf>5.7) uA=${longe ? 'vPq.xy+uA*vPq.zw' : 'uPl[int(pf-5.5)].xy+uA*uPl[int(pf-5.5)].zw'};
      ${longe ? '' : `// fundo dos faróis e das grelhas: o desenho fica uns centímetros para dentro
      if(pf>2.7&&pf<3.3&&dv<24.){ vec3 px=dFdx(vWP), py=dFdy(vWP); vec2 ux=dFdx(vUvC), uy=dFdy(vUvC); vec3 n_=normalize(cross(px,py)); float cn=max(abs(dot(Vv,n_)),.25); vec3 t_=(Vv-n_*dot(Vv,n_))/cn*(lz>7.5?.03:.022); float E=dot(px,px),F=dot(px,py),G=dot(py,py),D=max(E*G-F*F,1e-16),a=dot(t_,px),b=dot(t_,py); vec2 q=uA+(ux*(a*G-b*F)+uy*(b*E-a*F))/D, g_=vec2(8.,16.), c0=floor(uA*g_+vec2(0.,1e-3))/g_; uA=clamp(q,c0+vec2(.0016),c0+1./g_-vec2(.0016)); }`}
      tx=textureGrad(uAtl,uA,dFdx(vUvC)*${longe ? '(pf>5.7?vPq.zw:vec2(1.))' : '(pf>5.7?uPl[int(max(pf-5.5,0.))].zw:vec2(1.))'},dFdy(vUvC)*${longe ? '(pf>5.7?vPq.zw:vec2(1.))' : '(pf>5.7?uPl[int(max(pf-5.5,0.))].zw:vec2(1.))'});
      vec3 pt=min(uPaint,vec3(.69)); if(UB.x>=0.) pt=pf>4.6&&pf<5.4?UB:pf<1.4?mix(uPaint,UB,step(vLP.y,1.0)*step(-.5,vUvC.x)):pt;${longe ? '' : ' if(pz>0&&uPec[pz].a>.5) pt=min(uPec[pz].rgb,vec3(.69));'} vec3 pc=pf>.75&&pf<2.2||pf>4.6&&pf<5.4?pt:diffuseColor.rgb;
      if(pf>1.6&&pf<4.6||pf>5.6){ vec3 tc=tx.rgb/max(tx.a,.02); if(pf<2.2) pc=mix(pc,tc,tx.a); else if(pf<3.3) pc=tx.rgb*mix(vec3(1.),pc,.2); else if(pf<4.6||pf>6.7){ float a_=clamp((tx.a-.5)/max(fwidth(tx.a),.02)+.5,0.,1.); if(a_<.5) discard; pc=tc; } else pc=tx.rgb; }
      float dn_=n1(vLP.zy*.35+.2); float dt=clamp(smoothstep(.85,.1,vLP.y)*dn_*uDirt*1.4+smoothstep(.62,.8,n1(vLP.xz*.21+vLP.y*.1))*uDirt*.35*step(.3,pf),0.,1.);
      ${longe ? '' : `if(tin>.5){ vec3 gN=normalize((vec4(vNormal,0.)*viewMatrix).xyz); float cs=clamp(-dot(Vv,gN),0.,1.); pc*=mix(1.,.52+.62*cs,uGasto.y); pc=mix(pc,vec3(dot(pc,vec3(.33)))*.6+.16,uGasto.z*(.25+.55*max(gN.y,0.))*(.6+.6*n1(vLP.xz*.4)));
        if(vUvC.x<-.5){ vec2 d_=-1.-vUvC, fw=max(fwidth(vUvC),vec2(1e-5)), l_=clamp((.0042-d_)/fw+.5,0.,1.)*min(vec2(1.),.0105/fw), s_=smoothstep(.03,.004,d_)*min(vec2(1.),.02/fw); junta=max(l_.x,l_.y); pc*=1.-.22*max(s_.x,s_.y); }
        if(uGasto.x>.01){ float r_=n1(vLP.zy*vec2(.55,.8)+uGasto.w)*.62+n1(vLP.zy*2.7+vLP.x)*.38+smoothstep(.75,.25,vLP.y)*.16+junta*.12; fer=smoothstep(.86-.3*uGasto.x,.9-.26*uGasto.x,r_)*step(.75,pf); pc=mix(pc,mix(vec3(.15,.05,.02),vec3(.34,.14,.055),n1(vLP.zy*5.)),fer*.92); }
        // betume e primário à espera de tinta: manchas baças, cinzentas ou cor de zarcão
        if(uMan[0].z!=0.) for(int i=0;i<3;i++){ vec4 m_=uMan[i]; if(m_.z*vLP.x<=0.) continue; vec2 e_=(vLP.zy-m_.xy)/abs(m_.z); float r_=length(e_*vec2(.7,1.))+(n1(vLP.zy*6.+m_.w)-.5)*.6, k_=smoothstep(1.,.95,r_); pc=mix(pc,(m_.w>22.?vec3(.27,.095,.06):vec3(.31,.31,.305))*(.84+.3*n1(vLP.zy*19.)),k_); fer=max(fer,k_*.8); }
        // chapa batida: riscos ao comprido, tinta saltada e vincos escuros
        if(vMo>.03){ float a_=min(vMo*1.15,1.), h_=vLP.y*44.+n1(vec2(vLP.z+vLP.x,vLP.y)*1.7)*3.2, r_=n1(vec2((vLP.z+vLP.x)*1.4,h_))*.58+n1(vec2((vLP.z-vLP.x)*6.,h_*.27))*.42, k_=smoothstep(1.02-.58*a_,1.1-.44*a_,r_+.1*a_); pc*=1.-.5*a_*smoothstep(.35,.75,n1(vLP.zy*4.3+vLP.xx*3.1)); pc=mix(pc,mix(vec3(.05),vec3(.36,.35,.34),n1(vec2(vLP.z*9.,h_*.7))),k_*.78); fer=max(fer,k_*.7); }
        pc*=1.-.94*junta; }`}
      if(tin>.5) pc*=mix(.58,1.,smoothstep(.12,.72,vLP.y)); else if(pf<.2&&vM.x>.6){ /* cromados: escuros onde espelham o chão, frios onde espelham o céu */ vec3 gC=normalize((vec4(vNormal,0.)*viewMatrix).xyz); pc*=mix(vec3(.3,.31,.34),vec3(.94,1.,1.07),smoothstep(-.2,.35,reflect(Vv,gC).y)); } diffuseColor.rgb=mix(pc,vec3(.33,.19,.11),dt*.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.015,.016),gls);
      ${longe ? 'float pq=0.;' : `float pq=lz>7.5&&lz<9.5?(vLP.x>0.?(lz<8.5?uPart.x:uPart.z):(lz<8.5?uPart.y:uPart.w)):0.; if(pq>.5) diffuseColor.rgb=mix(vec3(.02),vec3(.2),step(.63,n1(vUvC*17.)));`}`,
    fRough: 'roughnessFactor=mix(mix(vM.y,.9,max(dt,fer)),.6,pq); roughnessFactor=mix(roughnessFactor,.12,uWet*.4*step(.3,pf));', fMetal: 'metalnessFactor=vM.x*(1.-dt)*(1.-gls)*(1.-.5*step(.3,pf))*(1.-fer);',
    fEmis: /* glsl */`{ vec3 e=vec3(0.); if(lz>.5){ float esq=step(0.,vLP.x), pk=L6; if(lz<1.5) e=vec3(1.,.93,.8)*(.02+L1*9.); else if(lz<2.5) e=vec3(1.,.03,.015)*(.03+L2*5.); else if(lz<3.5) e=vec3(1.)*L3*4.; else if(lz<4.5) e=vec3(.03,.12,1.)*L4*14.; else if(lz<5.5) e=vec3(1.,.04,.03)*L5*14.; else if(lz<6.5) e=vec3(1.,.4,.02)*step(.5,pk)*5.; else if(lz<7.5) e=vec3(1.,.75,.3)*L7*2.5;
        else if(lz<9.5&&pq<.5){ float br=smoothstep(.7,.93,min(tx.r,min(tx.g,tx.b))), la=smoothstep(.45,.75,tx.r)*(1.-smoothstep(.03,.16,tx.b))*smoothstep(.1,.2,tx.g), vm=smoothstep(.16,.5,tx.r)*(1.-smoothstep(.06,.13,tx.g)), pi=esq>.5?mod(pk,2.):step(1.5,pk); if(lz<8.5) e=vec3(1.,.95,.86)*br*(.03+L0*.9+L1*11.)+vec3(1.,.95,.88)*tx.rgb*L1*.7; else e=vec3(1.,.03,.015)*vm*(.05+L2*5.)+vec3(1.)*smoothstep(.45,.65,tx.b)*L3*4.; e+=vec3(1.,.38,.02)*la*pi*6.; }
        else if(lz>10.5) e=diffuseColor.rgb*uNight*5.; totalEmissiveRadiance+=e; }
      float co=max(max(gls,step(7.5,lz)*step(lz,9.5)*(1.-pq)*.8),step(.3,pf)*step(pf,1.6)*(1.-max(dt,fer))*(1.-junta)*${longe ? '1.' : '(1.-.6*uGasto.z)'}+step(4.6,pf)*step(pf,5.4)*(1.-dt)); if(co>.01){ float cs=clamp(-dot(Vv,gNW),0.,1.); float F=mix(mix(.085,.12,gls),1.,pow(1.-cs,5.)); gFosco=step(.3,pf)*step(lz,7.5); totalEmissiveRadiance+=reflC(reflect(Vv,gNW))*F*co*mix(.4,1.,gVis); } }`,
    fPhys: '#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=step(.3,pf)*(1.-max(dt,fer))*(1.-junta);\n#endif' });
  const carPerto = { ...carF(false), vPars: 'attribute vec4 aMat; varying vec4 vM; varying vec3 vLP; varying vec2 vUvC; varying float vMo;', vMain: 'vM=aMat; vLP=position; vUvC=uv; vMo=max(0.,1.-length(normal)-.02); if(aMat.z>1.6||aMat.w>7.5&&aMat.w<10.5){ vec4 c_=projectionMatrix*vec4(mvPosition.xy,mvPosition.z+.03,1.); gl_Position.z=c_.z/c_.w*gl_Position.w; }' };   // os desenhos assentes ganham à chapa por 3 cm de profundidade
  const v4s = n => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 0)), v3 = () => v4s(3);
  // A orla das sombras do Three é granulada; na chapa lisa via-se como uma rede de pontos. Nos carros fica macia
  const SOMB = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/interleavedGradientNoise\(\s*gl_FragCoord\.xy\s*\)/g, '0.35'), SOMV = THREE.ShaderChunk.shadowmap_vertex.replace(/directionalLightShadows\[ i \]\.shadowNormalBias/g, `( directionalLightShadows[ i ].shadowNormalBias + ${(3 * Q.shadowR / Q.shadow).toFixed(4)} )`);   // com o sol baixo o tejadilho ficava aos quadradinhos
  const liso = m => { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', SOMB); s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', SOMV); }; return m; };
  M.makeCar = (color, band) => { const u = { uL: { value: new Float32Array(8) }, uPaint: { value: new THREE.Color(color) }, uBand: { value: band ? new THREE.Color(band) : new THREE.Color(-1, 0, 0) }, uDirt: { value: 0.25 }, uAtl: { value: DES }, uPl: { value: v3() }, uGasto: { value: new THREE.Vector4(0, 0.55, 0, 0) }, uPart: { value: new THREE.Vector4(0, 0, 0, 0) }, uPec: { value: v4s(9) }, uMan: { value: v3() } };
    const m = Q.clearcoat ? new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.04 }) : std({ vertexColors: true });
    m.envMapIntensity = 1.15; liso(patch(m, { ...carPerto, uniforms: u })); m.userData = u; return m; };
  // Vidro dos carros de perto: reflexo por cima, interior à vista
  M.carGlass = patch(std({ vertexColors: true, roughness: 0.05, metalness: 0, transparent: true, depthWrite: false }), { key: 'carvidro', lamp: 0.02, dentro: false, fColor: 'float ta=vColor.r<.015?.8:.52; diffuseColor.rgb=vec3(.012,.016,.017)*ta;', fEmis: 'vec3 Vv=normalize(vWP-cameraPosition); float Fv=mix(.11,1.,pow(1.-clamp(-dot(Vv,gNW),0.,1.),5.)); totalEmissiveRadiance+=reflC(reflect(Vv,gNW))*Fv*mix(.4,1.,gVis);', fEnd: '{ float a_=1.-(1.-ta)*(1.-Fv); gl_FragColor=vec4(gl_FragColor.rgb/max(a_,.05),a_); }' });
  // Carros ao longe: um só desenho para todos. A geometria vem de uma textura (uGeo), a cor e as luzes de cada um em aI e aJ
  M.carLonge = (geo, larg) => { const m = baca({ vertexColors: true }); m.envMapIntensity = 1.15; return liso(patch(m, { ...carF(true), uniforms: { uAtl: { value: DES }, uGeo: { value: geo } },
    vPars: `attribute vec4 aI,aJ,aK; varying vec4 vM; varying vec3 vLP; varying vec2 vUvC; varying vec3 vPt; varying vec4 vLz; flat varying vec4 vPq; uniform highp sampler2D uGeo;`,
    vBegin: `int ig=int(aI.x)+gl_VertexID*2; vec4 q0=texelFetch(uGeo,ivec2(ig%${larg},ig/${larg}),0), q1=texelFetch(uGeo,ivec2((ig+1)%${larg},(ig+1)/${larg}),0); bool fora=gl_VertexID>=int(aI.y); transformed=fora?vec3(0.):q0.xyz; float w0=q0.w, w1=q1.x, w2=q1.y; vec3 nn=vec3(mod(w1,256.),mod(floor(w1/256.),256.),floor(w1/65536.))/127.5-1.; vM=vec4(mod(floor(w0/16.),16.)/15.,mod(w0,16.)/15.,mod(floor(w0/256.),32.)*.5,floor(w0/8192.)); vLP=transformed; vUvC=q1.zw; vPt=aJ.rgb; vLz=vec4(fract(aI.w)*2.,mod(floor(aI.w),8.)/4.,mod(floor(aI.w/8.),4.),floor(aI.w/32.)); vPq=aK; vColor.rgb=vec3(mod(w2,256.),mod(floor(w2/256.),256.),floor(w2/65536.))/255.; vNormal=normalize(normalMatrix*(mat3(instanceMatrix)*nn));` })); };

  // Sombra dos carros (mesma textura de formas) e mancha macia no chão
  M.carSombra = (geo, larg) => { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = s => { s.uniforms.uGeo = { value: geo }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aI; uniform highp sampler2D uGeo;').replace('#include <begin_vertex>', `int ig=int(aI.x)+gl_VertexID*2; vec3 transformed=gl_VertexID>=int(aI.y)?vec3(0.):texelFetch(uGeo,ivec2(ig%${larg},ig/${larg}),0).xyz;`); }; m.customProgramCacheKey = () => 'carsombra'; return m; };
  M.carChao = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, vertexShader: 'varying vec2 v; varying float d; void main(){ v=uv*2.-1.; vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); d=-p.z; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 v; varying float d; void main(){ vec2 a=abs(v); float k=(1.-smoothstep(.45,1.,a.x))*(1.-smoothstep(.66,1.,a.y)); gl_FragColor=vec4(0.,0.,0.,k*.72*(1.-smoothstep(90.,140.,d))); }' });

  // ---------- Genéricos ----------
  M.prop = comGemeos(() => patch(baca({ vertexColors: true, roughness: 0.7 }), { key: 'prop' }));
  M.metal = comGemeos(() => patch(baca({ vertexColors: true, roughness: 0.42, metalness: 0.55, ...(LEVE && { color: new THREE.Color(0.74, 0.74, 0.74) }) }), { key: 'prop' }));
  M.wheel = patch(baca({ vertexColors: true, roughness: 0.55, metalness: 0.0 }), { key: 'wheel', dentro: false, vPars: 'varying float vR;', vMain: 'vR=length(position.yz);', fPars: 'varying float vR;', fColor: 'if(diffuseColor.r>.085){ vec3 gC=normalize((vec4(vNormal,0.)*viewMatrix).xyz); diffuseColor.rgb*=mix(vec3(.42,.43,.47),vec3(.98,1.02,1.08),smoothstep(-.25,.4,reflect(normalize(vWP-cameraPosition),gC).y)); }', fRough: 'float bor=step(diffuseColor.r,.04); roughnessFactor=mix(.3,.88,bor);', fMetal: 'metalnessFactor=.75*(1.-step(diffuseColor.r,.04));' });
  // ---------- PESSOAS: textura digitalizada, tinta da roupa, panos em camadas ----------
  M.person = o => { const v4 = (h, k) => { const c = new THREE.Color(h || '#ffffff'); return new THREE.Vector4(c.r, c.g, c.b, h ? 1 / Math.max(k, 0.012) : 0); }; const u = { uPano: { value: o.pano }, uTop: { value: v4(o.top, o.lum[0]) }, uBot: { value: v4(o.bot, o.lum[1]) }, uW: { value: new THREE.Vector3(o.waist, o.k, o.dress) }, uAcc: { value: new THREE.Color(o.acc) } };
    return patch(baca({ map: o.map, normalMap: o.nor || null, roughness: 0.8 }), { key: 'pessoa', lamp: 0.36, uniforms: u,
      vPars: 'attribute float aCloth; varying float vC; varying vec3 vBP;', vMain: 'vC=aCloth; vBP=position;',
      fPars: 'varying float vC; varying vec3 vBP; uniform highp sampler2DArray uPano; uniform vec4 uTop,uBot; uniform vec3 uW,uAcc; uniform float uCheio;',
      fColor: /* glsl */`float al=diffuseColor.a, rg=.86; diffuseColor.a=1.;
        if(vC<.5){ float cl=clamp((1.-al)*1.55,0.,1.); vec4 tn=vBP.y>uW.x?uTop:uBot; float L=dot(diffuseColor.rgb,vec3(.3,.6,.1)); vec3 tc=tn.rgb*clamp(L*tn.w,.12+.66*smoothstep(1.16,1.26,vBP.y)*step(vBP.z,.0)*(1.-smoothstep(.1,.17,abs(vBP.x))),1.75);
          if(uW.z>.5&&vBP.y>.48) { tc=texture(uPano,vec3(atan(vBP.x,vBP.z)*.64,vBP.y*2.2,uW.y)).rgb*clamp(L*48.,.35,1.5); cl*=1.; diffuseColor.rgb=mix(diffuseColor.rgb,tc,cl); } else diffuseColor.rgb=mix(diffuseColor.rgb,tc,cl*step(.001,tn.w)*smoothstep(.1,.14,vBP.y)); rg=mix(.5,.9,cl); }
        else if(vC<1.5) rg=mix(.9,.52,smoothstep(.012,.05,dot(diffuseColor.rgb,vec3(.4,.5,.1)))); else if(vC<2.5){ if(al<.42) discard; rg=.62; } else if(vC<3.5) rg=.6;
        else if(vC<4.5){ diffuseColor.rgb=texture(uPano,vec3(vMapUv,uW.y)).rgb*.86; rg=.92; } else if(vC<5.5) diffuseColor.rgb=vec3(.075,.034,.02); else if(vC<6.5) diffuseColor.rgb=vec3(.012,.009,.008); else { diffuseColor.rgb=uAcc; rg=.7; }`,
      fRough: 'roughnessFactor=uDentro>.5?max(rg,.74):rg;', fLight: 'if(uCheio>.001){ /* só a pele muito escura; o resto fica como está */ vec3 c_=cameraPosition+vec3(0.,.35,0.)-vWP; float d_=dot(c_,c_), k_=max(dot(gNW,c_*inversesqrt(d_)),0.); float l_=dot(diffuseColor.rgb,vec3(.3,.6,.1))/.022; reflectedLight.indirectDiffuse+=diffuseColor.rgb*step(vC,.5)*clamp(1.-(1.-al)*1.55,0.,1.)*uCheio*(.2+.8*k_)/((1.+l_*l_)*(1.+.09*d_)); }', fNormal: o.nor ? 'if(vC>1.5) normal=normalize(vNormal);' : '' }); };
  M.pano = patch(baca({ side: THREE.DoubleSide, roughness: 0.95, vertexColors: true }), { key: 'pano', dentro: false, lamp: 0.36, uniforms: { uPano: M.uPano = { value: null } }, vPars: 'attribute vec4 aK; varying vec4 vK; varying vec2 vPu;', vBegin: '{ float s_=aK.y*(.5+.5*uWind); transformed.xz+=vec2(sin(uTime*2.1+position.x*1.7+position.z*1.1),cos(uTime*1.7+position.z*1.9+position.x))*s_*.1; }', vMain: 'vK=aK; vPu=uv;',
    fPars: 'varying vec4 vK; varying vec2 vPu; uniform highp sampler2DArray uPano;', fColor: 'if(vK.x>-.5) diffuseColor.rgb*=texture(uPano,vec3(vPu,vK.x)).rgb*.95; diffuseColor.rgb*=mix(1.,.55+.75*n1(vWP.xz*.13+vWP.y*.17),vK.z);', fLight: 'reflectedLight.directDiffuse+=diffuseColor.rgb*uSunCol*.06*vK.y;' });
  M.flag = t => patch(baca({ map: t, side: THREE.DoubleSide, roughness: 0.85 }), { key: 'flag', dentro: false, vBegin: '{ float k=position.x*.21; transformed.z+=sin(position.x*1.5-uTime*5.)*k*.34+sin(position.x*.7-uTime*2.3+position.y)*k*.25; transformed.y-=k*k*.35; }' });
  const wind = s => `{ vec3 ip=vec3(0.);\n#ifdef USE_INSTANCING\nip=instanceMatrix[3].xyz;\n#endif\nfloat k=max(position.y-${s[0].toFixed(3)},0.)*${s[1].toFixed(4)}*uWind; transformed.x+=sin(uTime*1.3+ip.x*.13+position.z*.8)*k; transformed.z+=cos(uTime*1.7+ip.z*.17+position.x*.9)*k*.8; }`;
  const leafLight = 'reflectedLight.directDiffuse+=diffuseColor.rgb*uSunCol*pow(max(dot(normalize(vWP-cameraPosition),uSunDir),0.),4.)*.35;';
  // Plantas: perto o modelo completo, ao longe um mais simples; cada exemplar apaga-se pela sua distância à câmara (ver vegetacao.js)
  const uP = { uPl: M.uPlanta = { value: Q.planta || 80 }, uFim: M.uFim = { value: 640 }, uRe: M.uRelva = { value: 60 } }, dP = '\n#ifdef USE_INSTANCING\nfloat dP_=distance(instanceMatrix[3].xz,cameraPosition.xz);', flor = '\n#if defined(USE_INSTANCING_COLOR) && defined(USE_COLOR)\n/* copa em flor (js/brio.js): uns cartões ficam verdes */ if(instanceColor.r>2.&&fract(color.r*57.3)<.24) vColor.rgb=color.rgb*vec3(.95,.95,.8);\n#endif\n', perto = `${dP} if(dP_>uPl) transformed=vec3(0.);\n#endif\n`, longe = `${dP} if(dP_<=uPl) transformed=vec3(0.); else transformed*=1.-smoothstep(uFim*.84,uFim,dP_);\n#endif\n`, pP = 'uniform float uPl,uFim,uRe;';
  M.tronco = patch(baca({ vertexColors: true, roughness: 0.88 }), { key: 'tronco', dentro: false, uniforms: uP, vPars: pP, vBegin: perto });
  M.palm = patch(baca({ map: T.frond, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.62, vertexColors: true }), { key: 'palm', dentro: false, uniforms: uP, vPars: pP, vBegin: wind([4, 0.018]) + perto, fLight: leafLight });
  M.leaf = patch(baca({ map: T.leaf, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75, vertexColors: true }), { key: 'leaf', dentro: false, uniforms: uP, vPars: pP, vBegin: wind([1.5, 0.02]) + perto + flor, fNormal: 'normal=normalize(vNormal);', fLight: leafLight });
  for (const [k, t, a] of [['palmL', T.frond, 0.3], ['leafL', T.leaf, 0.3]]) M[k] = patch(baca({ map: t, alphaTest: a, side: THREE.DoubleSide, roughness: 0.8, vertexColors: true }), { key: 'plantaL', dentro: false, uniforms: uP, vPars: pP, vBegin: longe + flor, fNormal: 'normal=normalize(vNormal);', fLight: leafLight });
  M.grass = patch(baca({ map: T.grass, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 }), { key: 'grass', dentro: false, uniforms: uP, vPars: pP, vBegin: `{ float k0_=1.;${dP} k0_=1.-smoothstep(uRe*.7,uRe,dP_);\n#endif\ntransformed*=k0_; }` + wind([0, 0.12]), fNormal: 'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);' });
  M.sign = patch(baca({ map: T.signs, roughness: 0.5 }), { key: 'sign', fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*1.5*corte(vWP.xz);' });
  M.taxi = patch(baca({ map: T.taxi, roughness: 0.4 }), { key: 'taxi', dentro: false, fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*1.5;' });
  M.letreiro = cv => { const t = soNaPlaca(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return patch(baca({ map: t, roughness: 0.5 }), { key: 'letreiro', dentro: false, fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*corte(vWP.xz)*mix(1.5,.34,smoothstep(.12,.8,dot(diffuseColor.rgb,vec3(.3,.6,.1))));' }); };
  // Cartazes: com menos de uns 185 pontos de largura no ecrã passam ao desenho de longe, só com o nome (ver anuncios.js). Nos grandes, aC traz o meio e a largura de cada um e o
  // cartaz muda todo ao mesmo tempo; nos pequenos conta-se ponto a ponto. folha: a que se põe por cima dos que estão perto (cartazes.js), que não muda
  const uFc = M.uFc = { value: 800 }; M.cartaz = (t, folha) => patch(baca({ map: t, roughness: 0.55 }), { key: 'cartaz', uniforms: { uLg: { value: T.boardsL }, uFl: { value: folha ? 1 : 0 }, uFc }, vPars: 'attribute vec4 aC; varying float vPx; uniform float uFc;', vMain: 'vPx=-1.; if(aC.w>1.){ vec3 c_=aC.xyz-cameraPosition; vPx=aC.w*abs(dot(normal,c_))/max(dot(c_,c_),1.)*uFc; }', fPars: 'uniform sampler2D uLg; uniform float uFl; varying float vPx;', fColor: 'if(uFl<.5){ float p_=vPx>=0.?vPx:.25/max(length(vec2(dFdx(vMapUv.x),dFdy(vMapUv.x))),1e-6); diffuseColor.rgb=mix(diffuse*texture2D(uLg,vMapUv).rgb,diffuseColor.rgb,smoothstep(172.,198.,p_)); }', fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*uNight*1.5*corte(vWP.xz);' }); M.board = M.cartaz(T.boards);
  // ---------- Interiores: aS = pavimento (0 liso, 1 mosaico, 2 madeira, 3 azulejo, 4 alcatifa, 5 bloco, 6 calçada, 7 tecido), brilho próprio ----------
  M.sala = patch(baca({ vertexColors: true, roughness: 0.8 }), { key: 'sala', vPars: 'attribute vec4 aS; varying vec4 vS; varying vec3 vLP, vLN;', vMain: 'vS=aS; vLP=position; vLN=normal;', fPars: `varying vec4 vS; varying vec3 vLP, vLN;${LAY}`,
    fColor: /* glsl */`float k_=floor(vS.x+.5), rg=.82; vec3 an=abs(vLN), cs=diffuseColor.rgb; vec2 q=an.y>.6?vLP.xz:an.x>.6?vLP.zy:vLP.xy; float w=max(max(fwidth(q.x),fwidth(q.y)),1e-4), gr=n1(q*.31), g2=n1(q*.07+.4); cs*=mix(.93,1.05,g2);
      if(k_<.5){ cs*=mix(.95,1.03,gr); rg=.78; }
      else if(k_<1.5||(k_>2.5&&k_<3.5)){ float t=k_<1.5?.45:.22; vec2 id=floor(q/t), f=abs(fract(q/t)-.5)*t; float l=smoothstep(t*.5-.004-w,t*.5-.004+w,max(f.x,f.y))*(1.-smoothstep(.02,.09,w)); cs*=mix(.9,1.07,h1(id)); cs=mix(cs,cs*.5,l*.8); rg=mix(k_<1.5?.34:.2,.85,l); }
      else if(k_<2.5){ float b=floor(q.x/.14), o=h1(vec2(b,3.)); vec2 id=vec2(b,floor((q.y+o*1.7)/1.7)); float fx=abs(fract(q.x/.14)-.5)*.14, fy=abs(fract((q.y+o*1.7)/1.7)-.5)*1.7, l=max(smoothstep(.066-w,.068+w,fx),smoothstep(.845-w,.848+w,fy))*(1.-smoothstep(.02,.07,w)); cs*=mix(.72,1.12,h1(id))*(.88+.24*n1(vec2(q.x*2.1,q.y*.11)+id*.17)); cs*=1.-.55*l; rg=.5; }
      else if(k_<4.5){ cs*=.82+.36*n1(q*3.1); rg=.96; }
      else if(k_<5.5){ float r=floor(q.y/.2); vec2 u=vec2(q.x/.4+mod(r,2.)*.5,q.y/.2), f=abs(fract(u)-.5)*vec2(.4,.2); float l=max(smoothstep(.19-w,.192+w,f.x),smoothstep(.09-w,.092+w,f.y))*(1.-smoothstep(.03,.1,w)); cs*=mix(.86,1.08,h1(floor(u)))*(.86+.28*gr); cs=mix(cs,cs*.62,l); rg=.93; }
      else if(k_>6.5){ float t=n1(q*46.)*.6+n1(q*vec2(11.,97.))*.4; cs*=mix(1.,.86+.28*t,1.-smoothstep(.006,.03,w))*mix(.94,1.04,gr); rg=.97; }
      else { vec2 u=q/.11, f=abs(fract(u+.12*(n1(q*.9)-.5))-.5); float l=smoothstep(.4,.47,max(f.x,f.y))*(1.-smoothstep(.02,.06,w)); cs*=mix(.74,1.1,h1(floor(u))); cs*=1.-.45*l; rg=.82; }
      diffuseColor.rgb=cs;`, fRough: 'roughnessFactor=rg;', fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*vS.y*uEx;' });
  // Superfícies com luz própria: na rua acendem ao cair da noite, dentro das salas brilham sempre igual
  M.neon = patch(baca({ vertexColors: true, roughness: 1 }), { key: 'neon', fEmis: 'totalEmissiveRadiance+=vColor.rgb*(uDentro>.5?uEx:(.22+.78*uNight)*corte(vWP.xz)); diffuseColor.rgb*=.15;' });
  M.quadro = (t, brilho = 0) => patch(baca({ map: t, roughness: 0.6, alphaTest: 0.3 }), { key: 'quadro', uniforms: { uBr: { value: brilho } }, fPars: 'uniform float uBr;', fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*uBr*uEx;' });
  M.bulb = patch(baca({ color: 0xc9c1ab, roughness: 0.3 }), { key: 'bulb', dentro: false, fEmis: 'totalEmissiveRadiance+=vec3(1.,.72,.4)*uNight*7.*corte(vWP.xz);' });
  return M;
}
