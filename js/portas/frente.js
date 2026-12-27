// As portas e as bocas das lojas ao pé de ti. O que se vê lá para dentro não existe: é uma só face por abertura, e o programa segue o
// olhar de cada ponto até bater na parede, na prateleira ou no balcão que lá estaria. Assim vê-se fundo verdadeiro, com o sol a entrar
// pela porta, e uma rua inteira de lojas custa menos do que um carro. Longe daqui a cidade fica com a boca escura que já tinha.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { patch } from '../materials.js';

export const TIPO = { casa: 0, prateleiras: 1, comida: 2, salao: 3, roupa: 4, oficina: 5, balcao: 6 };
const MURO = 0.13, FOLGA = [1.3, 0.9]; // grossura da parede; quanto a sala é mais larga do que a abertura, para cada lado (casa, loja)

const PARS = /* glsl */`
varying vec4 vV; varying vec2 vUvV; varying vec3 vNV; uniform float uFolha,uLonge;
float vh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 tinta(float h){ return clamp(abs(fract(h+vec3(0.,.67,.33))*6.-3.)-1.,0.,1.); }
// Cores de embalagem: vermelho, amarelo, creme, azul, verde, castanho, branco
vec3 prod(float h){ return h<.2?vec3(.62,.07,.04):h<.36?vec3(.75,.44,.06):h<.5?vec3(.72,.66,.5):h<.65?vec3(.06,.18,.42):h<.77?vec3(.07,.27,.1):h<.88?vec3(.33,.16,.07):vec3(.74,.74,.7); }
// Caixa: distância a que o olhar lhe bate e a face em que bate
float cx(vec3 p,vec3 i,vec3 a,vec3 b,out vec3 n){ vec3 x=(a-p)*i, y=(b-p)*i, l=min(x,y), h=max(x,y); float u=max(l.x,max(l.y,l.z)), v=min(h.x,min(h.y,h.z)); n=step(vec3(u),l); return u<v&&u>.001?u:1e4; }
// Prateleiras com mercadoria: g = tamanho de cada lugar
vec3 prat(vec2 a,vec2 g,float s,float f_){ vec2 u=a/g, c=floor(u), f=fract(u); float h=vh(c+s), k=vh(c*1.7+s+9.); vec3 m=prod(k); m=mix(m,vec3(.88,.86,.8),step(abs(f.y-.34),.075)*step(.35,h)*.75);
  float y=step(f.y,.2+.24+.42*h)*step(abs(f.x-.5),.43)*step(.1,h); vec3 o=mix(vec3(.13,.115,.1),m*(.62+.38*smoothstep(.5,.18,abs(f.x-.5))),y); o=mix(o,vec3(.45,.33,.2),step(f.y,.085)); return mix(o,vec3(.33,.28,.22),f_); }
vec3 daRua(vec3 c,vec3 n){ return c*(uSunCol*.32*max(dot(n,uSunDir),0.)*farLit(vWP,n)+skyLUT(normalize(vec3(n.x,.55,n.z)))*.6*(.35+.65*skyVis(vWP,n))+lampLight(vWP)*.32); }
`;
const CORPO = /* glsl */`{
  float b_=floor(vV.x+.5), k=floor(b_/4.), on=mod(b_,2.), viva=step(1.5,mod(b_,4.)), ic=floor(vV.y*.1), W=vV.y-ic*10., H=vV.z, D=vV.w, sd=fract(D*37.13+W*11.7+ic*.37), casa=step(k,.5), w=W-mix(${FOLGA[1].toFixed(1)},${FOLGA[0].toFixed(1)},casa), h=H-.3, d0=distance(vWP,cameraPosition);
  vec3 N=normalize(vec3(vNV.x,0.,vNV.z)), T=vec3(N.z,0.,-N.x), v_=(vWP-cameraPosition)/d0, r=vec3(dot(v_,T),v_.y,max(-dot(v_,N),.015)); r.x=abs(r.x)<1e-4?1e-4:r.x; r.y=abs(r.y)<1e-4?1e-4:r.y;
  vec3 p=vec3(vUvV,0.), i=1./r, n=vec3(0.,0.,-1.), n2, q, fx=clamp((fract(diffuseColor.rgb)-.02)/.96,0.,1.), m=floor(diffuseColor.rgb)/255., c=m, em=vec3(0.); float fora=0., lx=sign(r.x);
  // A grossura da parede: ombreiras, soleira e verga
  float jx=(lx*w-p.x)*i.x, jy=((r.y>0.?h:0.)-p.y)*i.y, t=min(jx,jy);
  if(t<${MURO}*i.z){ q=p+r*t; n=jx<jy?vec3(-lx,0.,0.):vec3(0.,-sign(r.y),0.); c=mix(vec3(.5,.47,.41),vec3(.33,.33,.33),1.-casa)*(jx<jy?1.:r.y>0.?.45:.8); fora=1.; }
  else {
    float a=lx*W, tx=(a-p.x)*i.x, ty=((r.y>0.?H:0.)-p.y)*i.y, tz=D*i.z, f_=smoothstep(8.,24.,d0); t=min(tx,min(ty,tz)); q=p+r*t; bool fundo=t==tz; float u=fundo?q.x:q.z;
    if(t==ty){ n=vec3(0.,-sign(r.y),0.); if(r.y>0.){ c=vec3(.62,.6,.55); float l=length(q.xz-vec2(0.,D*.46)); em=on*vec3(1.,.84,.6)*2.6*smoothstep(.17,.12,l); } else { vec2 g=q.xz/.42, e=abs(fract(g)-.5); c=mix(sd<.35?vec3(.42,.2,.12):sd<.7?vec3(.45,.42,.36):vec3(.3,.32,.32),vec3(.62,.58,.5),step(.5,fract((floor(g.x)+floor(g.y))*.5))*step(.55,fract(sd*7.))*.8); c*=1.-.35*step(.47,max(e.x,e.y))*(1.-f_); } }
    else {
      n=fundo?vec3(0.,0.,-1.):vec3(-lx,0.,0.); c=q.y<.98?fx:m; c*=1.-.45*step(abs(q.y-.98),.014)*(1.-f_); float y=q.y;
      if(k<.5){ float x0=(sd>.5?1.:-1.)*W*.46;
        if(fundo){ if(abs(q.x-x0)<.44&&y<2.04){ float o=abs(q.x-x0); c=o>.4||y>2.?vec3(.32,.2,.12):mix(tinta(sd*3.)*.5+.12,vec3(.75,.68,.5),step(.6,sin(y*21.+sin(q.x*14.))))*(.62+.38*sin(q.x*52.)); } else { vec2 e=abs(vec2(q.x+x0*.7,y-1.62)); if(e.x<.36&&e.y<.27) c=e.x>.32||e.y>.23?vec3(.2,.12,.07):mix(vec3(.75,.42,.14),vec3(.1,.24,.22),step(y,1.56+.05*sin(q.x*17.))); } }
        else { vec2 e=abs(vec2(q.z-D*.42,y-1.6)); if(e.x<.2&&e.y<.28) c=y>1.7?tinta(sd*5.+.1)*.6+.1:mix(vec3(.85),vec3(.35),step(.5,fract(q.z*22.))*step(.4,fract(y*16.))*(1.-f_)); } }
      else if(k<1.5){ if(y>.12&&y<2.17) c=prat(vec2(u+9.,y-.12),vec2(.15,.41),floor(sd*90.)+(fundo?0.:lx*7.),f_); else if(y>2.17) c=m*.9; }
      else if(k<2.5){ if(fundo){ if(y>1.22&&y<2.04) c=mix(prat(vec2(u+9.,y-1.22),vec2(.105,.41),floor(sd*90.),f_),vec3(.12,.3,.14),.35); vec2 e=abs(vec2(q.x+W*.45,y-2.36)); if(e.x<.75&&e.y<.24) c=mix(vec3(.05,.09,.07),vec3(.85,.83,.72),step(.55,fract(y*11.))*step(vh(vec2(floor(u*12.),floor(y*11.))),.7)*step(e.x,.65)*(1.-f_)*.8); } else { vec2 e=abs(vec2(mod(q.z,1.5)-.75,y-1.6)); if(e.x<.32&&e.y<.24) c=e.x>.285||e.y>.205?vec3(.15,.1,.06):tinta(vh(vec2(floor(q.z/1.5),sd*9.)))*.45+vec3(.2,.13,.06); } }
      else if(k<3.5){ if(!fundo){ float z=mod(q.z-.45,1.15)-.575; if(q.z>.45&&abs(z)<.4&&y>.98&&y<2.){ c=abs(z)>.36||y<1.02||y>1.96?vec3(.7,.68,.62):vec3(0.); em=abs(z)>.36||y<1.02||y>1.96?vec3(0.):mix(m*.3,m*.8,smoothstep(.98,2.,y))*(.12+.3*on*corte(vWP.xz)*uNight)+skyLUT(vec3(N.x,.4,N.z))*.09*exp(-q.z*.4); } else if(y>.8&&y<.9) c=vec3(.25,.15,.09); } else { float z=mod(u+9.,.8)-.4; if(abs(z)<.31&&y>1.25&&y<2.05){ vec2 e=vec2(z,y-1.62); c=length(e*vec2(1.,.85))<.15?vec3(.1,.05,.03):length(e-vec2(0.,.1))<.2?vec3(.02):tinta(vh(vec2(floor((u+9.)/.8),sd*7.)))*.55+.25; if(y<1.42&&abs(z)<.2) c=vec3(.7,.2,.2); } } }
      else if(k<4.5){ if(!fundo){ if(y>.62&&y<1.72){ float g=u/.1, e=fract(g); vec3 o=tinta(vh(vec2(floor(g),sd*40.)))*.62+.08; float z=vh(vec2(floor(g),3.)); c=y<.72+.5*z*step(.5,z)?m*.55:mix(o*(.45+.55*sin(e*3.1416)),o*.7,f_); if(z>.62) c=mix(c,vec3(.85,.62,.2),step(.62,fract(y*7.+floor(g)*.3))*(1.-f_)); } else if(abs(y-1.76)<.02) c=vec3(.6); } else if(y>.4&&y<2.) c=prat(vec2(u+9.,y-.4),vec2(.36,.32),floor(sd*90.)+3.,f_); }
      else if(k<5.5){ if(fundo){ vec2 g=vec2(u+9.,y)/vec2(.64,.66), e=(fract(g)-.5)*vec2(.64,.66); float l=length(e); if(y<1.98) c=l<.31?(l<.15?vec3(.09,.08,.07):vec3(.028)*(1.+.6*step(.5,fract(l*24.)))):m*.45; } else if(y>1.1&&y<1.95){ float g=u/.13; float z=vh(vec2(floor(g),sd*11.)); c=abs(fract(g)-.5)<.17&&y>1.85-.55*z&&y<1.88?mix(vec3(.45,.46,.47),vec3(.6,.1,.05),step(.7,z)*step(1.7,y)):vec3(.3,.23,.15); } }
      else { if(fundo){ vec2 e=abs(vec2(q.x,y-1.85)); if(e.x<min(W*.62,1.5)&&e.y<.3){ c=tinta(sd*4.)*.45+.05; if(e.y<.07&&e.x<min(W*.62,1.5)-.25) c=vec3(.9,.86,.74); } } else { vec2 e=abs(vec2(mod(q.z,1.6)-.8,y-1.65)); if(e.x<.4&&e.y<.3) c=e.x>.36||e.y>.26?vec3(.75):mix(tinta(vh(vec2(floor(q.z/1.6),sd*13.)))*.5+.2,vec3(.15,.3,.4),step(y,1.6)); } }
    }
    // Móveis
    float z;
    if(k>.5&&k<2.5||k>4.5){ float zb=min(D*.56,D-1.3); z=cx(p,i,vec3(-W*.62*step(.5,sd)-W*step(sd,.5),0.,zb),vec3(W*.62*step(sd,.5)+W*step(.5,sd),1.,zb+.55),n2); if(z<t){ t=z; q=p+r*t; em*=0.; n=-n2*sign(r); c=n2.y>.5?vec3(.56,.5,.42):q.y>.93?vec3(.3,.19,.11):q.y<.1||q.y>.82?vec3(.28,.17,.1):mix(fx,vec3(.72,.67,.56),step(.93,fract(q.x*1.6))*.6); } 
      z=cx(p,i,vec3(-.16,1.,zb+.08),vec3(.22,1.3,zb+.42),n2); if(z<t){ t=z; q=p+r*t; em*=0.; n=-n2*sign(r); c=vec3(.09,.09,.1); if(n2.z>.5&&q.y>1.12) em=vec3(.06,.2,.12)*on; } }
    if(k<.5){ float x0=-(sd>.5?1.:-1.)*W*.3; vec3 ps=tinta(sd*9.+.05)*.4+.1; z=cx(p,i,vec3(x0-.92,.06,D-.95),vec3(x0+.92,.44,D-.06),n2); if(z<t){ t=z; q=p+r*t; em*=0.; n=-n2*sign(r); c=ps*(1.-.3*step(.47,abs(fract((q.x-x0)/.92)-.5))); } z=cx(p,i,vec3(x0-.92,.44,D-.3),vec3(x0+.92,.86,D-.06),n2); if(z<t){ t=z; q=p+r*t; em*=0.; n=-n2*sign(r); c=ps*.9; } z=cx(p,i,vec3(x0-.42,.0,D-1.85),vec3(x0+.42,.4,D-1.35),n2); if(z<t){ t=z; q=p+r*t; em*=0.; n=-n2*sign(r); c=vec3(.33,.19,.1); } }
    if(k>2.5&&k<3.5) for(float j=-1.;j<2.;j+=2.){ z=cx(p,i,vec3(j*(W-.98)-.27,.3,.78),vec3(j*(W-.98)+.27,.5,1.32),n2); if(z<t){ t=z; q=p+r*t; em*=0.; n=-n2*sign(r); c=vec3(.42,.05,.04); } z=cx(p,i,vec3(j*(W-.98)-.27-.05*j,.5,.78),vec3(j*(W-.98)-.17*j-.02,1.12,1.32),n2); if(z<t){ t=z; q=p+r*t; em*=0.; n=-n2*sign(r); c=vec3(.38,.05,.04); } z=cx(p,i,vec3(j*(W-.98)-.06,0.,.99),vec3(j*(W-.98)+.06,.3,1.11),n2); if(z<t){ t=z; q=p+r*t; em*=0.; n=-n2*sign(r); c=vec3(.6); } }
    if(k>3.5&&k<4.5){ z=cx(p,i,vec3(-.62,0.,D*.42),vec3(.62,.8,D*.42+.8),n2); if(z<t){ t=z; q=p+r*t; em*=0.; n=-n2*sign(r); c=n2.y>.5?tinta(vh(floor(vec2(q.x/.31,q.z/.4))+sd*30.))*.6+.12:vec3(.5,.42,.32); } }
    // A folha da porta, a abrir para dentro
    if(casa>.5){ float s0=sd>.5?1.:-1., A=1.76*mix(1.,uFolha,viva), dx=-s0*cos(A), dz=sin(A), e=r.x*dz-dx*r.z, g=(s0*w-p.x-r.x*${MURO}*i.z), tl=g*dz/e, s=g*r.z/e; tl+=${MURO}*i.z; float yl=p.y+r.y*tl; if(s>0.&&s<w*2.&&tl<t&&tl>0.&&yl<h){ t=tl; q=p+r*t; em*=0.; float a1=s/(w*2.), a2=yl/h, pn=step(.14,a1)*step(a1,.86)*(step(.08,a2)*step(a2,.46)+step(.54,a2)*step(a2,.92)); c=(ic<.5?vec3(.28,.14,.07):ic<1.5?vec3(.07,.2,.3):ic<2.5?vec3(.3,.3,.29):vec3(.06,.22,.14))*(.78+.3*pn); if(length(vec2(s-w*1.84,yl-1.02))<.035) c=vec3(.6,.5,.3); n=vec3(-dz*s0,0.,-abs(dx)); n=normalize(dot(n,r)>0.?-n:n); fora=(1.-smoothstep(.05,.45,uFolha))*viva; } }
  }
  // Luz: o que entra pela abertura (rua e céu), a mancha de sol e a lâmpada do tecto
  vec3 L=vec3(clamp(q.x,-w,w)*.7,h*.52,0.)-q; float d2=dot(L,L)+.55; L*=inversesqrt(d2); vec3 ce=(skyLUT(normalize(vec3(N.x,.42,N.z)))*.5+uSunCol*.05*step(0.,uSunDir.y))*(.4+.6*skyVis(vWP,N)), E=ce*(min(w,1.6)*2.*h*max(dot(n,L),0.)*max(-L.z,.05)*.62/d2+mix(.095,.15,casa)*exp(-q.z*.16));
  vec3 S=vec3(dot(uSunDir,T),uSunDir.y,dot(uSunDir,N)); if(S.z>.02&&uSunDir.y>0.){ vec2 o=q.xy+S.xy*(q.z/S.z); float sl=smoothstep(w+.03,w-.03,abs(o.x))*smoothstep(-.02,.03,o.y)*smoothstep(h+.03,h-.03,o.y); vec3 Sr=vec3(S.x,S.y,-S.z); E+=uSunCol*.32*max(dot(n,Sr),0.)*sl*farLit(vWP,N); }
  vec3 l2=vec3(0.,H-.12,D*.46)-q; float e2=dot(l2,l2)+.35; E+=on*corte(vWP.xz)*vec3(1.,.8,.56)*(.3+.7*uNight)*(max(dot(n,l2*inversesqrt(e2)),0.)*.62/e2+.035);
  vec3 dentro=c*E+em*mix(1.,.35,step(uNight,.3)); float lg=smoothstep(uLonge*.66,uLonge*.96,d0); dentro=mix(dentro,vec3(.012,.012,.014)*(ce*1.6+.1),lg*(1.-casa));
  diffuseColor.rgb=mix(dentro,daRua(c,normalize(T*n.x+vec3(0.,n.y,0.)-N*n.z)),fora);
}`;

// Malha que muda conforme se anda: as peças já vêm feitas e só se copiam para o sítio
class Malha {
  constructor(g, mat, extra) { this.extra = extra; this.cv = this.ci = 0; this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.receiveShadow = !extra; this.abre(1200, 1800); g.scene.add(this.mesh); }
  abre(v, i) { const G = this.mesh.geometry, A = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(v * k), k); a.setUsage(THREE.DynamicDrawUsage); G2.setAttribute(n, a); return a; }, G2 = new THREE.BufferGeometry(); this.cv = v; this.ci = i; this.A = { p: A('position', 3), n: A('normal', 3), u: A('uv', 2), c: A('color', 3), ...(this.extra && { e: A(this.extra, 4) }) }; this.I = new THREE.BufferAttribute(new Uint16Array(i), 1); this.I.setUsage(THREE.DynamicDrawUsage); G2.setIndex(this.I); G2.setDrawRange(0, 0); G.dispose(); this.mesh.geometry = G2; }
  enche(L) {
    let v = 0, i = 0; for (const a of L) { v += a.p.length / 3; i += a.i.length; } if (v > this.cv || i > this.ci) this.abre(Math.min(65535, Math.ceil(v * 1.4)), Math.ceil(i * 1.4)); let q = 0, o = 0; const I = this.I.array;
    for (const a of L) { const n = a.p.length / 3; if (q + n > this.cv) break; for (const k in this.A) this.A[k].array.set(a[k], q * this.A[k].itemSize); for (let j = 0; j < a.i.length; j++) I[o + j] = a.i[j] + q; q += n; o += a.i.length; }
    for (const k in this.A) { const a = this.A[k]; a.clearUpdateRanges(); a.addUpdateRange(0, q * a.itemSize); a.needsUpdate = true; } this.I.clearUpdateRanges(); this.I.addUpdateRange(0, o); this.I.needsUpdate = true; this.mesh.geometry.setDrawRange(0, o); this.mesh.visible = o > 0;
  }
}
// Duas cores numa: a parte inteira leva a parede, a parte decimal leva a faixa
const duas = (a, b) => { const A = col(a), B = col(b); return A.map((v, i) => Math.round(v * 255) + 0.02 + 0.96 * Math.min(1, B[i])); };
const M4 = new THREE.Matrix4(), junta = b => ({ p: new Float32Array(b.p), n: new Float32Array(b.n), u: new Float32Array(b.u), c: new Float32Array(b.c), e: new Float32Array(b.e), i: b.i });

// Uma frente: f = { x, y, z, nx, nz (soleira e normal da parede), w (meia largura), h, k (TIPO), D (fundo da sala), cor e faixa (paredes), luz, viva (a folha
// segue uFolha), folha (tinta da porta, 0 a 3), aberta, grade (cor da porta de enrolar), aro, rolo (a frente já tem caixa de enrolar) }
export function ergue(f) {
  const v = new GB('aV', 4), s = new GB(), { w, h } = f, casa = f.k === 0; M4.set(f.nz, 0, f.nx, f.x, 0, 1, 0, f.y, -f.nx, 0, f.nz, f.z, 0, 0, 0, 1); v.m = s.m = M4; const B = (u0, u1, v0, v1, d0, d1, c) => s.box(u0, v0, d0, u1, v1, d1, col(c), null, true);
  if (f.aberta) { const d = f.rolo ? 0.062 : casa ? 0.012 : 0.03; v.quad([-w, 0, d], [w, 0, d], [w, h, d], [-w, h, d], [0, 0, 1], [[-w, 0], [w, 0], [w, h], [-w, h]], duas(f.cor, f.faixa || f.cor), [f.k * 4 + (f.viva ? 2 : 0) + (f.luz ? 1 : 0), w + FOLGA[casa ? 0 : 1] + 10 * (f.folha | 0), h + 0.3, f.D]); }
  else if (!casa) { const d = f.rolo ? 0.05 : 0.02; B(-w, w, 0, h, d, d + 0.03, f.grade); for (let a = 0.12; a < h - 0.05; a += 0.2) B(-w, w, a, a + 0.035, d + 0.03, d + 0.05, shade(f.grade, 0.65)); B(-0.09, 0.09, 0.03, 0.09, d + 0.03, d + 0.07, '#8f9297'); }
  if (!casa && !f.rolo) { const e = 0.07; B(-w - e, -w, 0, h + e, 0, 0.07, f.aro); B(w, w + e, 0, h + e, 0, 0.07, f.aro); B(-w, w, h, h + e, 0, 0.07, f.aro); if (f.aberta) B(-w, w, h - 0.13, h, 0.034, 0.085, f.grade); }
  if (!casa) B(-w - 0.08, w + 0.08, -0.02, 0.035, 0, 0.24, '#8d877c'); if (f.degrau > 0.1) { const n = Math.min(4, Math.ceil(f.degrau / 0.18)); for (let j = 0; j < n; j++) B(-Math.min(w, 1.2) - 0.1, Math.min(w, 1.2) + 0.1, -f.degrau - 0.1, -f.degrau * (j + 1) / (n + 1), 0, 0.3 + (j + 1) * 0.28, '#9a948a'); }
  v.m = s.m = null; return { v: v.count ? junta(v) : null, s: s.count ? junta(s) : null };
}

export class Frentes {
  constructor(g, longe) {
    this.uFolha = { value: 0 }; this.uLonge = { value: longe }; const mat = patch(new THREE.MeshBasicMaterial({ vertexColors: true }), { key: 'vao', dentro: false, uniforms: { uFolha: this.uFolha, uLonge: this.uLonge }, vPars: 'attribute vec4 aV; varying vec4 vV; varying vec2 vUvV; varying vec3 vNV;', vMain: 'vV=aV; vUvV=uv; vNV=normal;', fPars: PARS, fColor: CORPO });
    this.vao = new Malha(g, mat, 'aV'); this.sol = new Malha(g, g.M.prop, null); this.n = 0;
  }
  // L: frentes já erguidas (ver ergue)
  poe(L) { this.n = L.length; this.vao.enche(L.filter(f => f.v).map(f => f.v)); this.sol.enche(L.filter(f => f.s).map(f => f.s)); }
}
