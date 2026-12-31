// A pintura das pessoas feitas de peças: um só programa para toda a gente, com a paleta de cada um em uniformes.
// aF = [cor (0 pele … 15 rosto), camada, luz (128 neutro), grupo]; aT = coordenadas do tecido em metros/4.
import * as THREE from 'three';
import { patch, baca } from '../materials.js';
import { TX, dados } from './pecas.js';
import { CORES, PELES, ALBINO, CABELOS_COR, OLHOS, CIMA, BAIXO, CABELO } from './aspecto.js';

const cor = h => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
const N = 16;
const PARS = /* glsl */`
flat varying vec4 vS; varying vec2 vU,vT; varying vec3 vBP,vBN; varying float vEx;
uniform highp sampler2DArray uPano,uCab,uRoupa,uRelevo; uniform vec3 uPal[${N}]; uniform vec4 uPad[3],uCara,uBel,uCai,uCar; uniform vec2 uEst; uniform vec3 uIris;
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ris(float x,float l,float w){ float f=fract(x), d=min(max(f-l,0.),1.-f); return 1.-smoothstep(-w,w,(f<l?-min(f,l-f):d)); }
// Samakaka: faixas de triângulos e losangos do sul de Angola, a preto, vermelho, amarelo e branco
vec3 sama(vec2 t){ vec2 g=t*vec2(10.5,14.5); float li=mod(floor(g.y),4.); vec2 f=vec2(abs(fract(g.x+.5*step(1.5,li))-.5)*2.,fract(g.y)); float w=max(fwidth(g.x)*2.,fwidth(g.y))*.8+.004, m=smoothstep(1.5,.45,w), d; vec3 P=vec3(.011,.010,.010),V=vec3(.40,.016,.014),A=vec3(.72,.38,.022),B=vec3(.74,.70,.60),c=P;
  if(li<.5){ d=.96-f.x-f.y; c=mix(c,V,smoothstep(-w,w,d)); c=mix(c,A,smoothstep(-w,w,d-.42)); }
  else if(li<1.5){ d=f.y-f.x-.04; c=mix(c,B,smoothstep(-w,w,d)); c=mix(c,V,smoothstep(-w,w,d-.26)); c=mix(c,P,smoothstep(-w,w,d-.6)); }
  else if(li<2.5){ d=.9-f.x-abs(f.y-.5)*2.; c=mix(A,P,smoothstep(-w,w,d)); c=mix(c,B,smoothstep(-w,w,d-.24)); c=mix(c,V,smoothstep(-w,w,d-.52)); }
  else { c=mix(V,P,smoothstep(.34-w,.34+w,abs(f.y-.5))); d=abs(f.y-.32-f.x*.36); c=mix(c,A,1.-smoothstep(.1-w,.1+w,d)); }
  return mix(vec3(.20,.085,.04),c,m); }
vec3 padrao(vec3 a,vec3 b,vec4 k,vec2 t,vec3 q){ float e=k.x; if(e<.5) return a; vec2 w=max(fwidth(t),vec2(1e-5));
  if(e<1.5) return mix(a,b,ris(t.y*18.,.5,w.y*18.)); if(e<2.5) return mix(a,b,ris(t.x*18.+.25,.5,w.x*18.)); if(e<3.5) return mix(a,b,(ris(t.x*16.,.42,w.x*16.)+ris(t.y*16.,.42,w.y*16.))*.5);
  if(e<4.5){ vec2 g=t*22.; g.x+=.5*step(1.,mod(g.y,2.)); vec2 f=fract(g)-.5; float d=length(f); return mix(a,b,1.-smoothstep(.2-w.x*22.,.2+w.x*22.,d)); }
  if(e<5.5) return mix(a,b,ris(q.y*7.5+.1,.5,w.y*7.5)); if(e<6.5) return mix(a,b,smoothstep(-.002,.002,q.x)); if(e<7.5){ float d=(q.y-1.2)-q.x*.9; return mix(a,b,smoothstep(.052,.049,abs(d))); }
  if(e<15.5) return texture(uPano,vec3(t*2.6,e-8.)).rgb*.94; if(e<16.5) return mix(a,b,ris(t.x*44.,.1,w.x*44.)*.55);
  if(e>17.5) return e<18.5?sama(t):a;
  vec2 g=t*9.; float s=step(.5,fract(g.x))*1., u=step(.5,fract(g.y)); return mix(a,b,abs(s-u)); }
mat3 tgn(vec3 N_,vec3 p,vec2 uv){ vec3 a=dFdx(p),b=dFdy(p); vec2 c=dFdx(uv),d=dFdy(uv); vec3 x=cross(b,N_),y=cross(N_,a); vec3 T=x*c.x+y*d.x,B=x*c.y+y*d.y; float m=max(dot(T,T),dot(B,B)); return m<1e-24?mat3(vec3(0.),vec3(0.),N_):mat3(T*inversesqrt(m),B*inversesqrt(m),N_); }
vec3 bossa(vec3 N_,vec3 p,float h){ vec3 a=dFdx(p),b=dFdy(p); float x=dFdx(h),y=dFdy(h); vec3 r=cross(b,N_),s=cross(N_,a); float d=dot(a,r); vec3 g=sign(d)*(x*r+y*s); return normalize(abs(d)*N_-g); }`;
const COR = /* glsl */`float rg=.88, mt=0., bs=0., cl_=0.; vec2 rl=vec2(0.), ru=vU; float rk=0., ry=vS.y; int sl=int(vS.x+.5); float olho=0., bri=0.; vec3 al=vec3(.5); float luz=1.+min(vEx-128.,0.)/128.*1.05, pal=max(vEx-128.,0.)/110.; vec3 pele=uPal[0];
  float viti=0.; if(uCara.x>.5&&uCara.x<1.5&&(sl==0||sl==15||sl==12)){ vec2 a=vec2(abs(vBP.x)*1.25+vBP.z*.8+uCara.y*.13,vBP.y*.95+uCara.y*.29); float n; if(sl==15){ vec2 e=(vec2(abs(vU.x-.5),vU.y)-vec2(.078,.735))*vec2(17.,24.), o=(vU-vec2(.5,.60))*vec2(9.5,17.); n=n1(a*2.3+.17)*.55+n1(a*6.1+.31)*.33+n1(a*19.)*.12-.035+.085*exp(-dot(o,o))+.105*exp(-dot(e,e)); } else { a+=vBP.x*vec2(.36,.24); n=n1(a)*.6+n1(a*2.7+.31)*.31+n1(a*9.)*.09-.02+.07*smoothstep(.62,.8,abs(vBP.x)); } viti=smoothstep(.545,.566,n); pele=mix(pele,vec3(.60,.38,.27)*(.5+.5*smoothstep(0.,.3,uPal[0].r))+.05,viti*.94); }
  if(sl==15){ vec4 t=texture(uCab,vec3(vU,vS.y)); rk=.8;
    if(vS.w>.5){ al=pow(t.rgb,vec3(2.2)); rg=.4; if(vU.x>.18&&vU.y<.16){ rg=.16; float d=length(vU-vec2(.265,.07)), k=1.-smoothstep(.0195,.0245,d), L=dot(al,vec3(.3,.6,.1)); vec3 ir=uIris*clamp(L*16.,.25,2.4)*smoothstep(.0065,.0095,d); al=mix(min(al*.86,vec3(.5,.465,.43)*mix(.2,1.,smoothstep(.02,.13,uPal[0].g))),ir,k); /* o branco do olho nunca é papel */ } else al*=.8; rk=0.; olho=vU.x>.18&&vU.y<.16?1.:0.; }
    else { vec3 r=pow(2.*t.rgb,vec3(2.2)); al=pele*r; rg=mix(.82,.72,smoothstep(.02,.2,pele.g)); bri=1.; { vec2 z_=(vU-vec2(.5,.66))*vec2(9.,5.); rg-=.05*exp(-dot(z_,z_)); } vec3 m=texture(uCab,vec3(vU,uCara.w)).rgb;
      ru=(vU-uCai.xy)/uCai.zw; float dn=step(0.,ru.x)*step(ru.x,1.)*step(0.,ru.y)*step(ru.y,1.); ru=uCar.xy+clamp(ru,0.,1.)*vec2(${(334 / 1024).toFixed(6)},${(350 / 512).toFixed(6)}); ry=uCar.z; rk=.75*dn;
      float gr=h21(floor(vU*1100.))*.5+n1(vU*7.)*.5, ch=0.; if(uCara.y>.5){ float s=smoothstep(.09,.0,length(vec2(max(abs(abs(vU.x-.5)-.06)-.03,0.),vU.y-.665))); float f=h21(floor(vU*vec2(190.,190.))+7.); if(uCara.x>1.5&&uCara.x<2.5) al*=1.-.42*s*step(.80,f)*smoothstep(.55,.2,length(fract(vU*190.)-.5)); }
      if(uCara.x>2.5) al*=1.-.78*smoothstep(.0052,.0036,length(vU-vec2(.553,.633)));
      float lo=uBel.x>.85&&uBel.y<=0.?.43:.485, co=smoothstep(lo,lo+.05,m.r+(gr-.5)*.05); if(uBel.x>.01){ float fd=uBel.y>0.?smoothstep(uBel.y-.055,uBel.y+.05,vU.y+(m.r-.5)*.05+(gr-.5)*.03):1.; ch=co*mix(uBel.y>0.?.16:uBel.x,uBel.x,fd); }
      float ba=0., g2=m.g*(.72+.56*gr); if(uBel.z>.5){ float bi=smoothstep(.32,.62,m.b), pe=smoothstep(.35,.6,m.g)*smoothstep(.082,.062,abs(vU.x-.5))*smoothstep(.592,.575,vU.y); float b=uBel.z; ba=b<1.5?bi:b<2.5?pe:b<3.5?max(bi,pe):b<4.5?.42*smoothstep(.2,.75,g2):b<5.5?.8*smoothstep(.25,.7,g2):.95*smoothstep(.22,.6,g2); ba*=mix(.8,1.,gr); }
      ch=max(ch,ba); bri=1.-ch*.8; vec3 cc=uPal[1]*(.55+.9*gr); al=mix(al,mix(al*.35,cc,.8),ch); rg=mix(rg,.82,ch);
      { float d=length(vec2((vU.x-.5)/.064,(vU.y-.5955)/(.0155-.004*abs(vU.x-.5)/.064))); float lb=smoothstep(1.1,.7,d)*(1.-ch); al=mix(al,al*vec3(1.22,.86,.84)+vec3(.012,.0,.002),lb*.75); rg=mix(rg,.36,lb*.7); } /* lábios ao natural */
      if(uBel.w>.5){ float d=length(vec2((vU.x-.5)/.058,(vU.y-.5955)/(.0158-.0045*abs(vU.x-.5)/.058))); float lb=smoothstep(1.15,.8,d); vec3 bt=uBel.w<1.5?vec3(.12,.018,.04):uBel.w<2.5?vec3(.21,.014,.018):uBel.w<3.5?vec3(.31,.07,.10):vec3(.24,.06,.032); al=mix(al,bt*(.35+.8*dot(r,vec3(.33))),lb*.74); rg=mix(rg,.42,lb); } } }
  else if(sl==0||sl==12){ vec2 q=texture(uRoupa,vec3(vU,vS.y)).rg; float r=pow(2.*q.r,2.2); al=pele*r; al=mix(al,min(pele*1.7+vec3(.055,.03,.02),vec3(.62,.42,.33))*(.4+.6*r),pal*.8*(1.-smoothstep(.25,.6,pele.r))); rg=mix(.66,.57,smoothstep(.02,.2,pele.g)); rk=.9; bri=1.; }
  else if(sl==1){ float t=vS.y; vec3 c=uPal[1]; float n=n1(vT*2.3)*.5+n1(vT*7.9+.37)*.5, h=0.;
    if(t<.5){ vec2 g=vT*150.; float w=max(fwidth(g.x),fwidth(g.y)); float k=h21(floor(g)); h=(n1(vT*3.1)*.6+n1(vT*9.7)*.4)*.012+k*.0015*smoothstep(1.2,.3,w); al=c*(.45+.9*n+.35*(k-.5)*smoothstep(1.5,.4,w)); rg=.93; }
    else if(t<1.5){ float y=vT.y*58.+abs(fract(vT.x)*2.-1.)*.9, f=abs(fract(y)*2.-1.); float w=smoothstep(1.1,.35,fwidth(y)); h=f*.0035*w; al=c*mix(.8,.42+.85*f,w)*(.8+.4*n); rg=.72; }
    else if(t<2.5){ h=(n1(vec2(vT.x*.6,vT.y*5.))*.7+n1(vec2(vT.x*2.,vT.y*17.))*.3)*.008; al=c*(.5+.95*n); rg=.92; }
    else if(t<3.5){ float x=vT.x*26., f=abs(fract(x)*2.-1.), w=smoothstep(1.,.3,fwidth(x)), y=vT.y*70.+f*.8, v=abs(fract(y)*2.-1.)*smoothstep(1.,.35,fwidth(y)); h=(smoothstep(.02,.75,f)*.006+v*f*.0018)*w; al=mix(uPal[0]*.75,c*(.55+.7*v*f+.3*n),mix(.85,smoothstep(.05,.26,f),w)); rg=.8; }
    else { float x=vT.x*230.; h=n1(vec2(vT.x*9.,vT.y*.5))*.003; al=c*(.7+.6*n1(vec2(vT.x*13.,vT.y*.8))); rg=.55; } bs=h; }
  else if(sl==9){ vec3 c=padrao(uPal[9],uPal[14],uPad[2],vT,vBP); if(vS.y>3.5) c=uPal[14]; if(vS.y>.5&&vS.y<1.5){ vec2 g=vT*vec2(120.,120.); vec2 f=abs(fract(g)*2.-1.); float w=smoothstep(1.3,.4,max(fwidth(g.x),fwidth(g.y))); float a=mod(floor(g.x)+floor(g.y),2.); c*=mix(.9,.62+.5*(a>.5?f.x:f.y),w); bs=(a>.5?f.x:f.y)*.0016*w; } else { bs=(n1(vT*3.)*.7+n1(vT*11.)*.3)*.0035; c*=.86+.28*n1(vT*3.+.2); if(vS.y>1.5&&vS.y<2.5){ float x=vT.x*180.; bs+=abs(fract(x)*2.-1.)*.0014*smoothstep(1.2,.4,fwidth(x)); } } al=c; rg=.9; if(vS.y>2.5&&vS.y<3.5) rg=.42; }
  else if(sl==10||sl==14){ al=uPal[10]; rg=.38; if(vS.y>.5&&vS.y<1.5){ al=vec3(.012,.013,.016); rg=.08; } else if(vS.y>1.5&&vS.y<2.5){ float k=h21(vec2(floor(vT.x*4096.*.25+.5),3.)); al=k<.34?uPal[2]:k<.67?vec3(.72,.42,.08):vec3(.62,.6,.52); if(k>.9) al=vec3(.02,.12,.16); rg=.35; } else if(vS.y>2.5){ al=vec3(.03,.02,.016); rg=.55; } }
  else if(sl==11){ al=uPal[11]; rg=.24; }
  else { vec2 q=texture(uRoupa,vec3(vU,vS.y)).rg; float r=pow(2.*q.r,2.2); vec3 a,b,c; if(sl<5){ a=sl==2?padrao(uPal[2],uPal[3],uPad[0],vT,vBP):uPal[sl]; b=uPal[3]; c=uPal[4]; } else if(sl<7){ a=sl==5?padrao(uPal[5],uPal[6],uPad[1],vT,vBP):uPal[6]; b=uPal[6]; c=uPal[6]; } else if(sl<9){ a=uPal[sl]; b=uPal[8]; c=pele; rg=.7; } else { a=uPal[13]; b=uPal[13]*.35; c=b; rg=.8; }
    if(uPad[0].z>.5&&sl==2&&vBN.z>.25){ vec2 p=(vBP.xy-vec2(.074,1.295*uPad[0].w))/uPad[0].w/.027; float d=max(abs(p.x)*1.05,max(p.y,-p.y*.72+abs(p.x)*.62)); float w=fwidth(d); vec3 em=mix(uPal[3],uPal[4],smoothstep(-.02,.02,p.x*.6+p.y)); em=mix(em,vec3(.86),smoothstep(.34+w,.34,length(p-vec2(0.,.1)))); a=mix(a,mix(em,uPal[4]*.5,smoothstep(.8-w,.8+w,d)),smoothstep(1.+w,1.-w,d)); }
    al=q.g<.5?mix(a,c,q.g*2.):mix(c,b,q.g*2.-1.); al*=r; rk=1.; if(sl==12) rg=.6;
    float e=sl==2?uPad[0].x:sl==5?uPad[1].x:0.; if(e>18.5){ if(e<19.5){ vec2 g=vT*135.; g.x+=.5*step(1.,mod(g.y,2.)); float w=max(fwidth(g.x),fwidth(g.y)), m=smoothstep(1.3,.35,w), k=h21(floor(g)); vec2 z=fract(g)-.5; al=mix(al*1.2,mix(al,uPal[3],step(.9,k)*.5)*(.3+1.7*k)*(1.-.55*smoothstep(.26,.5,length(z))),m); al+=al*(1.-m)*.5*h21(floor(vT*46.)); rg=mix(.36,.2,m); mt=.6; bs=(z.x*(k-.5)+z.y*(fract(k*7.3)-.5))*.006*m; } else { float d=n1(vT*vec2(2.1,.9))*.7+n1(vT*vec2(5.3,2.2)+.4)*.3; al*=.78+.5*d; rg=.33; bs=d*.012; } } }
  luz=clamp(luz,sl==0||sl==15||sl==12?.42:.05,1.); al*=luz; float mo=uEst.x, su=uEst.y; if(mo>.001){ bool pl=sl==0||sl==15||sl==12; al*=mix(1.,pl?.86:.5,mo); rg=mix(rg,pl?.3:.34,mo); }
  if(su>.001){ mat2 R=mat2(.8,-.6,.6,.8); vec2 d=R*(vBP.xy+vBP.z*vec2(.7,-.45)); float n=n1(d*1.15+.3)*.5+n1(R*d*4.1)*.3+n1(d*15.)*.2, j=(vBP.y-.5)/.075, z=.13*(1.-smoothstep(.08,.6,vBP.y))+.15*exp(-j*j)+.1*smoothstep(.2,.34,abs(vBP.x)); vec3 po=vec3(.27,.145,.072)*(.55+.9*n1(d*7.)); al=mix(al,po,su*.13); al=mix(al,po,smoothstep(0.,.2,n+z-(.98-su*.44))*.82); rg=mix(rg,.95,su*.6); }
  diffuseColor.rgb=al;`;
const REL = /* glsl */`{ vec3 pv=-vViewPosition; if(bs!=0.) normal=bossa(normal,pv,bs); if(rk>0.){ vec2 r=texture(uRelevo,vec3(ru,ry)).rg*2.-1.; r*=rk; mat3 M=tgn(normal,pv,vU); normal=normalize(M*vec3(r,sqrt(max(1.-dot(r,r),.05)))); } }`;
// Pele viva: a luz entra e volta mais quente na passagem para a sombra, o céu escorre pelos contornos; e o olho tem um ponto de luz
const PELE = /* glsl */`if(bri>.05||olho>.5){ vec3 V_=normalize(cameraPosition-vWP); float nv_=clamp(dot(gNW,V_),0.,1.), ns_=dot(gNW,uSunDir), lz_=luz*gVis;
  if(olho<.5){ float fr_=1.-nv_; fr_*=fr_*fr_; vec3 R_=reflect(-V_,gNW), ceu_=skyLUT(normalize(vec3(R_.x,abs(R_.y)+.12,R_.z)));
    reflectedLight.indirectDiffuse+=(diffuseColor.rgb*uSunCol*vec3(.05,.018,.01)*smoothstep(-.3,.05,ns_)*(1.-smoothstep(.05,.55,ns_))+mix(vec3(dot(ceu_,vec3(.3,.5,.2))),ceu_,.35)*(uPal[0]*.8+.12)*fr_*.3+diffuseColor.rgb*ceu_*(.2+.3*(1.-smoothstep(-.1,.45,ns_))))*lz_*bri; }
  else { vec3 L_=normalize(V_+vec3(0.,.62,0.)+cross(V_,vec3(0.,1.,0.))*.4); float c_=smoothstep(.972,.992,dot(reflect(-V_,normalize(vNormal*mat3(viewMatrix))),L_)); reflectedLight.indirectDiffuse+=(skyLUT(vec3(0.,1.,0.))*1.5+vec3(.05))*c_*(.35+.65*luz); } }`;
let pano = null; export const usaPano = t => { pano = t; };
const metal = cor('#c9973a');
// Uniformes de um aspecto (a = campos lidos; o = acertos: cores forçadas por variante)
export function uniformes(a) {
  const C = i => cor(CORES[i][0]), P = Array.from({ length: N }, () => new THREE.Vector3(0.5, 0.5, 0.5)), alb = a.pele === ALBINO, c = CIMA[a.cima], cb = CABELO[a.cabelo], esc = (v, k) => v.clone().multiplyScalar(k);
  P[0] = cor(PELES[a.pele]); { /* a pele mais escura, à sombra, ficava um borrão preto: sobe-se-lhe a luz sem mudar o tom */ const p = P[0], L = p.x * 0.3 + p.y * 0.59 + p.z * 0.11; if (L > 0) p.multiplyScalar(1 + 0.046 * Math.exp(-L / 0.026) / L); if (L > 0.42) { const t = Math.min(1, (L - 0.42) / 0.29), m = 1 - 0.47 * t; p.set(p.x * m, p.y * m * (1 - 0.05 * t), p.z * m * (1 - 0.09 * t)); } } P[1] = cor(CABELOS_COR[a.cabeloC][0]); P[2] = C(a.cimaC); P[3] = C(a.cimaD); P[4] = c.id === 'capuz' ? esc(P[2], 0.35) : c.id === 'blazer' ? cor('#5b1f2a') : c.id === 'blusao' ? cor('#c9c4b6') : c.id === 'tee' || c.id === 'clube' || c.id === 'macaco' ? P[3] : P[2].clone().lerp(P[3], 0.5); P[5] = C(a.baixoC); P[6] = a.baixoP ? C(a.baixoD) : esc(P[5], 0.25); P[7] = C(a.pesC); P[8] = C(a.pesD); P[9] = C(cb.lenco && !a.chapeu ? a.cimaC : a.chapeuC); P[14] = C(a.cimaD); P[10] = C(a.oculosC); P[11] = metal.clone(); P[12] = P[0]; P[13] = C(a.mochilaC);
  const D = dados(), s = a.corpo ? 'f' : 'm', r = D.rosto[s][a.rosto], cx = D.caixa, id = cb.id, h = 0.93 + a.altura / 9 * 0.14, pd = (p, n = 0) => new THREE.Vector4(p, 0, n, h);
  const bel = id === 'careca' ? 0 : id === 'rapado' ? 0.8 : id === 'degrade' ? 0.92 : id === 'nago' || id === 'nagorabo' ? 0.42 : cb.lenco ? 0.6 : 0.9;
  return { uPano: { value: pano }, uCab: { value: TX.rosto }, uRoupa: { value: TX.roupa }, uRelevo: { value: TX.relevo }, uPal: { value: P }, uPad: { value: [pd(a.cimaP, c.clube || 0), pd(a.baixoP), pd(cb.lenco && !a.chapeu ? a.lencoP : 0)] }, uCara: { value: new THREE.Vector4(alb && !a.marca ? 2 : a.marca, 1 + a.rosto + a.pele, 0, 12 + a.corpo) }, uBel: { value: new THREE.Vector4(bel, id === 'degrade' ? 0.735 : 0, a.barba, a.batom) }, uCai: { value: new THREE.Vector4(cx[0], cx[1], cx[2] - cx[0], cx[3] - cx[1]) }, uCar: { value: new THREE.Vector4(r[1], r[2], r[0], 0) }, uEst: { value: new THREE.Vector2(0, 0) }, uIris: { value: cor(OLHOS[alb ? 4 : a.olhos][0]).multiplyScalar(1.5) } };
}
// A sombra é filtrada num raio de um palmo: numa superfície de esguelha para o sol, esse palmo já apanha o próprio corpo e a roupa
// ficava com um grão às pintas. Afasta-se o ponto na direcção do sol conforme a inclinação; as sombras dos outros mantêm-se.
export const SEM_GRAO = /* glsl */`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
{ mat4 M_=directionalShadowMatrix[0]; vec3 r_=vec3(M_[0][2],M_[1][2],M_[2][2]), x_=vec3(M_[0][0],M_[1][0],M_[2][0]); float q_=length(r_), n_=-dot(normalize(shadowWorldNormal),r_)/q_, k_=directionalLightShadows[0].shadowRadius/directionalLightShadows[0].shadowMapSize.x/length(x_); vDirectionalShadowCoord[0].z-=q_*min(.5,k_*sqrt(max(0.,1.-n_*n_))/max(n_,.2)); }
#endif
`;
export function tinta(a) { const u = uniformes(a), m = patch(baca({ roughness: 0.85 }), { key: 'gente3', lamp: 0.36, uniforms: u, vPars: 'attribute vec4 aF; attribute vec2 aT; flat varying vec4 vS; varying vec2 vU,vT; varying vec3 vBP,vBN; varying float vEx;', vMain: 'vS=aF; vU=uv; vT=aT*3.99988; vBP=position; vBN=normal; vEx=aF.z;' + SEM_GRAO, fPars: PARS, fColor: COR, fRough: 'roughnessFactor=clamp(rg,.06,1.);', fMetal: 'metalnessFactor=sl==11?.9:mt;', fNormal: REL, fLight: PELE }); m.userData.u = u; return m; }
