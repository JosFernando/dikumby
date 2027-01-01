// Pós-processamento: brilho, raios de sol, oclusão ambiente, curva de cor ACES, nitidez e grão.
// Há dois caminhos até ao ecrã:
//  - No computador a imagem junta-se ao longo do tempo. A cena desenha-se com menos pontos do que o ecrã tem, cada vez com a câmara
//    desviada uma fracção de ponto, e soma-se ao que já se viu nas imagens anteriores, levado para o sítio onde está agora. Ao fim de
//    um instante há o pormenor do ecrã inteiro e arestas lisas pelo preço de uma imagem pequena.
//    No telemóvel é o mesmo caminho, com contas mais curtas (Q.leve).
//  - Aparelhos que perdem a imagem, ou sem telas de vírgula: uma imagem só, arestas alisadas (FXAA) e ampliação cúbica.
// As telas reservam-se uma vez, no tamanho maior; mudar de resolução é só usar um canto delas, e por isso não custa nada (ver economia.js).
import * as THREE from 'three';
// Um ponto estragado (conta impossível numa placa qualquer) vale preto e mais nada: sem isto o brilho espalhava-o e apagava o ecrã inteiro
const SO = 'vec3 so(vec3 c){ float l=c.r+c.g+c.b; return l>=0.&&l<1e5?c:vec3(0.); }\n';
// Os passos que dão a cor lêem na placa quanto os olhos já se habituaram ao escuro (OLHO, mais abaixo)
const VO = 'uniform float ex0; uniform sampler2D olho; varying vec2 vUv; varying float ex; void main(){ float k=texelFetch(olho,ivec2(0),0).r; ex=ex0*(k>.5&&k<4.?k:1.); vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', CORPOS = 8, NH = 32;
// Pontos espalhados por igual (Halton): o desvio da câmara em cada imagem
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, DESVIO = Array.from({ length: 32 }, (_, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]);
// Só um canto da tela está em uso: K leva de 0..1 desse canto para a tela toda
const CANTO = 'uniform vec2 kk,lm; vec2 K(vec2 u){ return min(u*kk,lm); }\n';
const CURVA = `vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081; v=a/b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }
      vec3 tm(vec3 c){ return pow(aces(c*ex*1.05),vec3(1./2.2)); }
      vec3 halo(vec3 c,vec2 u){ vec3 g=(texture2D(bl,u).rgb*.075+texture2D(ry,u).rgb)*ex; return 1.-(1.-c)*(1.-min(pow(g/(1.+g*.6),vec3(.62))*.6,1.)); }
      vec3 tinta(vec3 c){ float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,mix(.74,1.16,smoothstep(.04,.34,l))*sat); /* as sombras fundas ficam mais neutras */ c=mix(c,c*c*(3.-2.*c),.32); return c*mix(vec3(.985,1.,1.025),vec3(1.03,1.,.955),smoothstep(.05,.5,l)); }
`;
const AGUA = 'c=mix(c,c*vec3(.35,.8,.85)+vec3(0.,.05,.06),under*.8);', ONDA = 'u+=vec2(sin(u.y*24.+time*2.),cos(u.x*20.+time*1.7))*.0035*under;', GRAO = '(fract(sin(dot(u*vec2(917.,653.)+fract(time)*7.,vec2(12.98,78.23)))*43758.5)-.5)*gr';
const v2 = () => ({ value: new THREE.Vector2() }), v3 = () => ({ value: new THREE.Vector3() }), t = () => ({ value: null }), n = v => ({ value: v });

export class Post {
  constructor(r, Q) {
    this.r = r; this.Q = Q; this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.scene.add(this.q); this.junto = Q.junta !== false && !!r.getContext().getExtension('EXT_color_buffer_float'); this.corpos = Q.leve ? 5 : CORPOS; this.f = 0; this.novo = true; this.mats = [];
    const M = (u, f, v = V) => { const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: 'varying vec2 vUv;\n' + f, depthTest: false, depthWrite: false }); this.mats.push(m); return m; }, canto = { kk: this.kk = { value: new THREE.Vector2(1, 1) }, lm: this.lm = { value: new THREE.Vector2(1, 1) } }, todo = () => ({ kk: { value: new THREE.Vector2(1, 1) }, lm: { value: new THREE.Vector2(1, 1) } });
    this.down = M({ t: t(), px: v2(), first: n(0), ...todo() }, CANTO + SO + 'uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c=min(so(texture2D(t,K(vUv+o*px)).rgb),vec3(60.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.7,2.2,l)/(1.+l*.06); } return c; } void main(){ gl_FragColor=vec4((s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.)))*.25,1.); }');
    this.up = M({ t: t(), b: t(), px: v2(), k: n(0.7) }, 'uniform sampler2D t,b; uniform vec2 px; uniform float k; void main(){ vec3 c=texture2D(t,vUv).rgb*.25; c+=(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb)*.125; c+=(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb)*.0625; gl_FragColor=vec4(texture2D(b,vUv).rgb+c*k,1.); }');
    this.rays = M({ t: t(), sun: v2(), k: n(0) }, 'uniform sampler2D t; uniform vec2 sun; uniform float k; void main(){ vec2 d=(sun-vUv)/18.*.85; vec2 p=vUv; vec3 c=vec3(0.); float w=1.; for(int i=0;i<18;i++){ p+=d; c+=min(texture2D(t,p).rgb,vec3(5.))*w; w*=.92; } gl_FragColor=vec4(c*k/18.,1.); }');
    this.ao = M({ d: t(), px: v2(), nf: v2(), pj: v2(), fr: n(0), ...canto }, CANTO + `uniform sampler2D d; uniform vec2 px,nf,pj; uniform float fr; float lz(vec2 u){ float z=textureLod(d,K(u),0.).r*2.-1.; return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)); } vec3 vp(vec2 u){ float z=lz(u); return vec3((u*2.-1.)*pj*z,-z); }
      void main(){ vec3 p=vp(vUv); if(-p.z>160.){ gl_FragColor=vec4(1.); return; } vec3 dx=vp(vUv+vec2(px.x,0.))-p, dx2=p-vp(vUv-vec2(px.x,0.)), dy=vp(vUv+vec2(0.,px.y))-p, dy2=p-vp(vUv-vec2(0.,px.y)); if(abs(dx2.z)<abs(dx.z)) dx=dx2; if(abs(dy2.z)<abs(dy.z)) dy=dy2; vec3 n=normalize(cross(dx,dy)); float R=1.1, a=0., rt=6.2831*fract(52.9829*fract(dot(gl_FragCoord.xy+fr*5.588,vec2(.06711,.00584)))); vec2 rs=R/(pj*-p.z)*.5; rs=min(rs,vec2(.12));
        for(int i=0;i<10;i++){ float q=(float(i)+.5)/10., an=rt+float(i)*2.4; vec3 s=vp(vUv+vec2(cos(an),sin(an))*rs*q)-p; float l=length(s); a+=max(dot(n,s)/(l+.001)-.08,0.)*smoothstep(R*1.8,0.,l); } gl_FragColor=vec4(vec3(clamp(1.-a*.2,0.,1.)),1.); }`);
    // Olhos que se habituam: mede a luz da imagem em 48 pontos espalhados e, se estiver escura, clareia-a devagar. Uma imagem clara fica como estava
    this.olha = M({ t: t(), h: t(), ex: n(1), k: n(1), fr: n(0), ...canto }, CANTO + SO + `uniform sampler2D t,h; uniform float ex,k,fr;
      void main(){ float s=0., w=0.; for(int i=0;i<48;i++){ vec2 g=vec2(float(i%8),float(i/8)), u=(g+.5+.42*vec2(cos(fr*2.4+g.y),sin(fr*2.4+g.x)))/vec2(8.,6.), d=u-.5; float l=dot(so(texture2D(t,K(u)).rgb),vec3(.3,.59,.11))*ex, p=1.-dot(d,d)*1.1; s+=log2(clamp(l,.004,1.5))*p; w+=p; }
        float m=exp2(s/w), q=clamp(pow(.2/m,.62),1.,1.75), a=texelFetch(h,ivec2(0),0).r; if(!(a>.5&&a<4.)) a=q; gl_FragColor=vec4(mix(a,q,k),m,0.,1.); }`); this.olhos = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false })); this.ol = 0;
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true; this.sun = new THREE.Vector3(); this.mips = []; this.ups = [];
    if (this.junto) this.temporal(M, canto); else this.simples(M, canto);
  }
  // ---------- Caminho simples: uma imagem de cada vez ----------
  simples(M, canto) {
    this.fin = M({ t: t(), bl: t(), ry: t(), ao: t(), px: v2(), ex0: n(1), olho: t(), sp: n(0), time: n(0), useAO: n(0), dmg: n(0), under: n(0), sat: n(1), fade: n(0), gr: n(0.02), ...canto }, CANTO + SO + /* glsl */`
      uniform sampler2D t,bl,ry,ao; uniform vec2 px; uniform float sp,time,useAO,dmg,under,sat,fade,gr; varying float ex;
      ${CURVA}
      vec3 col(vec2 u){ vec3 c=so(texture2D(t,K(u)).rgb); if(useAO>.5){ float a=(texture2D(ao,K(u+px*vec2(1.5,.5))).r+texture2D(ao,K(u-px*vec2(1.5,.5))).r+texture2D(ao,K(u+px*vec2(-.5,1.5))).r+texture2D(ao,K(u+px*vec2(.5,-1.5))).r)*.25; c*=a; } return c; }
      float lc(vec3 c){ float l=dot(c,vec3(.299,.587,.114))*ex; return sqrt(l/(l+.62)); }
      void main(){ vec2 u=vUv; if(under>.01) ${ONDA}
        vec2 d=u-.5; float r2=dot(d,d); vec3 c;
        if(sp>.02){ c=vec3(0.); for(int i=0;i<6;i++){ float k=float(i)/5.; vec2 q=u-d*k*sp*r2*.34; c+=tm(col(q)); } c/=6.; }
        else { vec3 c0=col(u); c=tm(c0); float m=lc(c0),a=lc(texture2D(t,K(u-px)).rgb),b=lc(texture2D(t,K(u+px*vec2(1.,-1.))).rgb),e=lc(texture2D(t,K(u+px*vec2(-1.,1.))).rgb),f=lc(texture2D(t,K(u+px)).rgb);
          float mn=min(m,min(min(a,b),min(e,f))),mx=max(m,max(max(a,b),max(e,f)));
          if(mx-mn>max(.045,mx*.11)){ vec2 dr=vec2(-((a+b)-(e+f)),(a+e)-(b+f)); float rc=1./(min(abs(dr.x),abs(dr.y))+max((a+b+e+f)*.03125,.0078)); dr=clamp(dr*rc,-6.,6.)*px; vec3 c1=col(u-dr*.166),c2=col(u+dr*.166),c3=col(u-dr*.5),c4=col(u+dr*.5); float lb=(lc(c1)+lc(c2)+lc(c3)+lc(c4))*.25; c=(lb<mn||lb>mx)?.5*(tm(c1)+tm(c2)):.25*(tm(c1)+tm(c2)+tm(c3)+tm(c4)); }
          else c*=1.+clamp((m-(a+b+e+f)*.25)*1.7,-.09,.09); }
        c=halo(c,u); if(under>.01) ${AGUA} c=tinta(c);
        c*=1.-r2*.55; c=mix(c,vec3(.45,.03,.01),dmg*r2*1.7); c+=${GRAO}; gl_FragColor=vec4(c*(1.-fade),1.); }`, VO);
    // Ampliação bicúbica nítida da resolução interna para a do ecrã
    this.sharp = M({ t: t(), sz: v2(), mz: v2(), time: n(0), lm: canto.lm }, `uniform sampler2D t; uniform vec2 sz,mz,lm; uniform float time; vec3 T(vec2 u){ return texture2D(t,min(u,lm)).rgb; } void main(){ vec2 p=vUv*sz-.5, i=floor(p), f=p-i; const float a=-.85; vec2 f2=f*f, f3=f2*f, w0=a*f-2.*a*f2+a*f3, w1=1.-(a+3.)*f2+(a+2.)*f3, w2=-a*f+(2.*a+3.)*f2-(a+2.)*f3, w3=a*f2-a*f3, w=w1+w2, c=(i+.5+w2/w)/mz, l=(i-.5)/mz, r=(i+2.5)/mz;
      vec3 m=T(c), x0=T(vec2(l.x,c.y)), x1=T(vec2(r.x,c.y)), y0=T(vec2(c.x,l.y)), y1=T(vec2(c.x,r.y)); float k=w.x*w.y+w0.x*w.y+w3.x*w.y+w.x*w0.y+w.x*w3.y; vec3 o=(m*w.x*w.y+x0*w0.x*w.y+x1*w3.x*w.y+y0*w.x*w0.y+y1*w.x*w3.y)/k; vec3 mn=min(m,min(min(x0,x1),min(y0,y1))), mx=max(m,max(max(x0,x1),max(y0,y1))); o=clamp(o,mn-.03,mx+.03); o+=(fract(sin(dot(gl_FragCoord.xy+fract(time)*61.,vec2(12.98,78.23)))*43758.5)-.5)*.02; gl_FragColor=vec4(o,1.); }`);
  }
  // ---------- Caminho do tempo: juntar as imagens anteriores ----------
  temporal(M) {
    // 1) Cor final da imagem pequena (em luminância e duas diferenças de cor), com a distância de cada ponto no quarto canal. Sinal menos: chispa ou chuva, que não se junta ao que lá estava
    this.cor = M({ t: t(), bl: t(), ry: t(), ao: t(), d: t(), px: v2(), nf: v2(), ex0: n(1), olho: t(), useAO: n(0), sat: n(1), kk: this.kk, lm: this.lm }, CANTO + SO + /* glsl */`
      uniform sampler2D t,bl,ry,ao,d; uniform vec2 px,nf; uniform float useAO,sat; varying float ex;
      ${CURVA}
      void main(){ ivec2 i=ivec2(gl_FragCoord.xy); vec4 q=texelFetch(t,i,0); vec3 c=min(so(q.rgb),vec3(200.)); if(useAO>.5) c*=(texture2D(ao,K(vUv+px*vec2(1.5,.5))).r+texture2D(ao,K(vUv-px*vec2(1.5,.5))).r+texture2D(ao,K(vUv+px*vec2(-.5,1.5))).r+texture2D(ao,K(vUv+px*vec2(.5,-1.5))).r)*.25;
        float z=texelFetch(d,i,0).r*2.-1.; z=2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)); c=tinta(halo(tm(c),vUv)); gl_FragColor=vec4(dot(c,vec3(.25,.5,.25)),.5*(c.r-c.b),dot(c,vec3(-.25,.5,-.25)),q.a>1.05?-z:z); }`, VO);
    // 2) Junta: c = imagem pequena de agora, h = o que já se juntou (no quarto canal, quanta confiança merece)
    const CP = this.corpos, o4 = () => ({ value: Array.from({ length: CP }, () => new THREE.Vector4()) });
    this.junta = M({ c: t(), h: t(), sz: v2(), rz: v2(), jt: v2(), pm: { value: new THREE.Matrix4() }, rd: v3(), rx: v3(), ry: v3(), longe: n(1000), fr: n(0), nova: n(1), no: n(0), zona: { value: new THREE.Vector4() }, oa: o4(), ob: o4(), oc: o4() }, (this.Q.leve ? '#define LEVE\n' : '') + /* glsl */`
      uniform sampler2D c,h; uniform vec2 sz,rz,jt; uniform mat4 pm; uniform vec3 rd,rx,ry; uniform float longe,fr,nova; uniform int no; uniform vec4 zona; uniform vec4 oa[${CP}],ob[${CP}],oc[${CP}];
      vec3 yc(vec3 v){ return vec3(dot(v,vec3(.25,.5,.25)),.5*(v.x-v.z),dot(v,vec3(-.25,.5,-.25))); }
      #define TX(x,y) texelFetchOffset(c,i,0,ivec2(x,y))
      vec3 rgb(vec3 v){ float g=v.x-v.z; return vec3(g+v.y,v.x+v.z,g-v.y); }
      vec4 bic(vec2 u){ vec2 p=u*rz-.5, i=floor(p), f=p-i, f2=f*f, f3=f2*f, w0=-.5*f+f2-.5*f3, w3=.5*(f3-f2), w1=1.-2.5*f2+1.5*f3, w2=.5*f+2.*f2-1.5*f3, w=w1+w2, m=(i+.5+w2/w)/rz, l=(i-.5)/rz, r=(i+2.5)/rz;
        vec4 q=texture2D(h,m); vec3 s=q.rgb*w.x*w.y+texture2D(h,vec2(l.x,m.y)).rgb*w0.x*w.y+texture2D(h,vec2(r.x,m.y)).rgb*w3.x*w.y+texture2D(h,vec2(m.x,l.y)).rgb*w.x*w0.y+texture2D(h,vec2(m.x,r.y)).rgb*w.x*w3.y; return vec4(max(s/(w.x*w.y+(w0.x+w3.x)*w.y+w.x*(w0.y+w3.y)),0.),q.a); }
      void main(){ vec2 q=vUv*sz+jt; ivec2 i=clamp(ivec2(q),ivec2(1),ivec2(sz)-2); vec2 f=q-vec2(i)-.5;
        // O ponto mais perto, os quatro à volta e o do canto para onde este se inclina
        #ifdef LEVE
        vec4 A=texelFetch(c,i,0), B=TX(-1,0), C=TX(1,0), D=TX(0,-1), E=TX(0,1), kk=1.-min((dot(f,f)+1.+2.*vec4(f.x,-f.x,f.y,-f.y))*.62,1.); float k0=1.-dot(f,f)*.62; k0*=k0; k0*=k0; kk*=kk; kk*=kk; float w=k0+dot(kk,vec4(1.));
        vec3 s=(A.rgb*k0+B.rgb*kk.x+C.rgb*kk.y+D.rgb*kk.z+E.rgb*kk.w)/w, m=(A.rgb+B.rgb+C.rgb+D.rgb+E.rgb)*.2, sd=sqrt(max((A.rgb*A.rgb+B.rgb*B.rgb+C.rgb*C.rgb+D.rgb*D.rgb+E.rgb*E.rgb)*.2-m*m,0.)); vec4 za=vec4(B.a,C.a,D.a,E.a), zb=abs(za); float z=min(abs(A.a),min(min(zb.x,zb.y),min(zb.z,zb.w))), viva=dot(kk,1.-step(0.,za))+(A.a<0.?k0:0.);
        #else
        vec4 A=texelFetch(c,i,0), B=TX(-1,0), C=TX(1,0), D=TX(0,-1), E=TX(0,1), F=texelFetch(c,i+ivec2(f.x<0.?-1:1,f.y<0.?-1:1),0); float l2=dot(f,f), k0=exp(-2.5*l2), k5=exp(-2.5*(l2+2.-2.*(abs(f.x)+abs(f.y)))), w; vec4 kk=exp(-2.5*(l2+1.+2.*vec4(f.x,-f.x,f.y,-f.y))); w=k0+k5+dot(kk,vec4(1.));
        vec3 s=(A.rgb*k0+B.rgb*kk.x+C.rgb*kk.y+D.rgb*kk.z+E.rgb*kk.w+F.rgb*k5)/w, m=(A.rgb+B.rgb+C.rgb+D.rgb+E.rgb+F.rgb)/6., sd=sqrt(max((A.rgb*A.rgb+B.rgb*B.rgb+C.rgb*C.rgb+D.rgb*D.rgb+E.rgb*E.rgb+F.rgb*F.rgb)/6.-m*m,0.)); vec4 za=vec4(B.a,C.a,D.a,E.a), zb=abs(za); float z=min(min(abs(A.a),abs(F.a)),min(min(zb.x,zb.y),min(zb.z,zb.w))), viva=dot(kk,1.-step(0.,za))+(A.a<0.?k0:0.);
        #endif
        // Onde estava este ponto na imagem anterior: a câmara andou, e alguns corpos também
        vec2 e=vUv*2.-1.; vec3 p=(rd+rx*e.x+ry*e.y)*z; float perto=z<longe*.97?1.:0.;
        if(no>0&&all(greaterThan(e,zona.xy))&&all(lessThan(e,zona.zw))) for(int j=0;j<no;j++){ vec3 d=p-oa[j].xyz; vec2 l=vec2(d.x*oc[j].z-d.z*oc[j].w,d.x*oc[j].w+d.z*oc[j].z); if(d.y>0.&&d.y<oa[j].w&&abs(l.x)<oc[j].x&&abs(l.y)<oc[j].y){ float a=ob[j].w, si=sin(a), co=cos(a); p=oa[j].xyz+ob[j].xyz+vec3(co*d.x+si*d.z,d.y,co*d.z-si*d.x); break; } }
        vec4 k=pm*vec4(p,perto); vec2 u=k.xy/k.w*.5+.5; float anda=length((u-vUv)*rz); bool fora=nova>.5||k.w<=0.||u.x<0.||u.y<0.||u.x>1.||u.y>1.;
        vec4 H=anda<.03?texelFetch(h,ivec2(gl_FragCoord.xy),0):bic(u); float conta=fora?0.:H.a*${NH}., a=clamp(anda*.3,0.,1.);
        // O que já não condiz com a vizinhança de agora foi tapado ou destapado: puxa-se para dentro dela e perde confiança
        vec3 g=max(sd*mix(1.9,1.1,a),vec3(.008,.005,.005)), y=yc(H.rgb), d=y-m; float x=max(max(abs(d.x)/g.x,abs(d.y)/g.y),abs(d.z)/g.z); if(x>1.){ y=m+d/x; float q_=min(1.4/x,1.); conta*=q_*q_; }
        // Cada imagem pesa conforme o ponto dela caiu perto do centro deste; enquanto há pouca história pesam todas, senão ficava uma rede de pontos
        float r=rz.x/sz.x, b=max(exp(-dot(f,f)*r*r*1.1),max(.06,1.-conta*.16)); if(viva>w*.12) b=max(b,conta*1.5+.5); float tt=conta+b; vec3 o=conta<.05?s:(y*conta+s*b)/tt;
        // Meio degrau de ruído, senão a média encrava nos 256 degraus da tela
        float ru=fract(52.9829189*fract(dot(gl_FragCoord.xy+fr*5.588238,vec2(.06711056,.00583715))))-.5; gl_FragColor=vec4(rgb(o)+ru/255.,min(tt,mix(26.,11.,a))/${NH}.+ru/255.); }`);
    // 3) Do que se juntou para o ecrã: nitidez, velocidade, água, dano e grão
    this.nitida = M({ t: t(), px: v2(), sp: n(0), time: n(0), dmg: n(0), under: n(0), fade: n(0), gr: n(0.02), kn: n(0.85) }, /* glsl */`
      uniform sampler2D t; uniform vec2 px; uniform float sp,time,dmg,under,fade,gr,kn;
      void main(){ vec2 u=vUv; if(under>.01) ${ONDA} vec2 d=u-.5; float r2=dot(d,d); vec3 c;
        if(sp>.02){ c=vec3(0.); for(int i=0;i<6;i++) c+=texture2D(t,u-d*float(i)*.2*sp*r2*.34).rgb; c/=6.; }
        else { vec3 e=texture2D(t,u).rgb, a=texture2D(t,u-vec2(px.x,0.)).rgb, b=texture2D(t,u+vec2(px.x,0.)).rgb, f=texture2D(t,u-vec2(0.,px.y)).rgb, h=texture2D(t,u+vec2(0.,px.y)).rgb, mn=min(min(a,b),min(f,h)), mx=max(max(a,b),max(f,h)), l=max(-min(mn,e)/(4.*mx+1e-3),(1.-max(mx,e))/(4.*mn-4.001)); float k=max(-.1875,min(max(l.r,max(l.g,l.b)),0.))*kn; c=(k*(a+b+f+h)+e)/(4.*k+1.); }
        if(under>.01) ${AGUA} c*=1.-r2*.55; c=mix(c,vec3(.45,.03,.01),dmg*r2*1.7); c+=${GRAO}; gl_FragColor=vec4(c*(1.-fade),1.); }`);
    this.pV = new THREE.Matrix4(); this.pP = new THREE.Matrix4(); this.pp = new THREE.Vector3(1e6, 0, 0); this.salto = 0; this.lista = []; this.hist = [];
  }
  // ---------- Telas ----------
  // mw, mh: a maior resolução interna que se pode vir a usar; W, H: a do ecrã
  size(mw, mh, W = mw, H = mh) {
    if (mw === this.mw && mh === this.mh && W === this.W && H === this.H) return; this.mw = mw; this.mh = mh; this.W = W; this.H = H; const L = THREE.LinearFilter, gl = this.r.getContext(), virg = !!gl.getExtension('EXT_color_buffer_float'), meia = virg || !!gl.getExtension('EXT_color_buffer_half_float'), o = { ...(virg ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } : { type: meia ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat }), minFilter: L, magFilter: L, depthBuffer: false }, RT = (w, h, x) => new THREE.WebGLRenderTarget(w, h, x), J = this.junto, N = THREE.NearestFilter;
    for (const x of [this.main, this.ldr, this.rayRT, this.aoRT, ...this.mips, ...this.ups, ...(this.hist || [])]) { x?.depthTexture?.dispose(); x?.dispose(); }
    this.main = RT(mw, mh, { ...o, ...(J ? { type: THREE.HalfFloatType, format: THREE.RGBAFormat } : {}), depthBuffer: true, samples: this.Q.msaa }); if (this.Q.ao || J) this.main.depthTexture = new THREE.DepthTexture(mw, mh); this.aoRT = this.Q.ao ? RT(mw >> 1, mh >> 1, { ...o, format: THREE.RGBAFormat, type: THREE.UnsignedByteType }) : null;
    this.ldr = J ? RT(mw, mh, { type: THREE.HalfFloatType, minFilter: N, magFilter: N, depthBuffer: false }) : RT(mw, mh, { minFilter: L, magFilter: L, depthBuffer: false }); this.hist = J ? [0, 1].map(() => RT(W, H, { minFilter: L, magFilter: L, depthBuffer: false })) : []; this.novo = true;
    // O brilho tem sempre o mesmo tamanho, seja qual for a resolução: assim não muda de largura quando ela muda
    this.mips = []; let a = this.Q.ao ? mw : mw >> 1, b = this.Q.ao ? mh : mh >> 1; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(RT(a, b, o)); } this.rayRT = RT(Math.max(2, mw >> 2), Math.max(2, mh >> 2), o); this.ups = this.mips.slice(0, 5).map(m => RT(m.width, m.height, o)); this.w = 0; this.janela(mw, mh);
  }
  // Resolução interna de agora: só muda o canto da tela que se usa
  janela(w, h) {
    w = Math.min(this.mw, Math.max(2, w)); h = Math.min(this.mh, Math.max(2, h)); if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.big = this.W > w * 1.02; this.kk.value.set(w / this.mw, h / this.mh); this.lm.value.set((w - 0.5) / this.mw, (h - 0.5) / this.mh);
    for (const [x, d] of [[this.main, 0], [this.ldr, 0], [this.aoRT, 1]]) if (x) { x.viewport.set(0, 0, w >> d, h >> d); x.scissor.set(0, 0, w >> d, h >> d); x.scissorTest = true; }
  }
  // Os programas deste ficheiro, para a fila do arranque (main.js, compila)
  programas() { return this.mats.filter(m => m !== this.ao || this.Q.ao).map(m => () => { this.q.material = m; this.r.compile(this.scene, this.cam); }); }
  pass(m, rt) { this.q.material = m; this.r.setRenderTarget(rt); this.r.render(this.scene, this.cam); }
  // ---------- Corpos em movimento ----------
  // Carros e pessoas mais à vista: caixa, posição e quanto andaram desde a imagem anterior, para não deixarem rasto nem ficarem tremidos
  segue(g, cam) {
    if (!this.junto) return; const L = this.lista; L.length = 0; const C = cam.position, F = cam.matrixWorld.elements, f = this.f;
    const poe = (o, p, yaw, hw, hl, h, y0) => { const a = o._ant ||= { x: 0, y: 0, z: 0, w: 0, f: -9, c: {} }, seguido = a.f === f - 1, dx = a.x - p.x, dy = a.y - p.y, dz = a.z - p.z; let dw = a.w - yaw; dw -= Math.round(dw / 6.283185307) * 6.283185307; a.x = p.x; a.y = p.y; a.z = p.z; a.w = yaw; a.f = f; const m = Math.abs(dx) + Math.abs(dy) + Math.abs(dz) + Math.abs(dw) * hl; if (!seguido || m < 0.002 || m > 12) return;
      const x = p.x - C.x, y = p.y - C.y, z = p.z - C.z, d = Math.sqrt(x * x + y * y + z * z); if (d > 120 || -(x * F[8] + y * F[9] + z * F[10]) < -hl - 1) return; const c = a.c; c.v = (hl + h * 0.5) / (d + 0.5); c.x = x; c.y = y + y0; c.z = z; c.dx = dx; c.dy = dy; c.dz = dz; c.dw = dw; c.hw = hw; c.hl = hl; c.h = h - y0; c.yaw = yaw; L.push(c); };
    for (const v of g.vehicles) { const S = v.S, q = v.rq, b = v.boat || v.voa, leve = S.W < 1.2; if (v.mesh?.visible === false) continue; poe(v, v.rp, Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)), (S.W || 2.4) / 2 + 0.2, (S.L || 6) / 2 + 0.2, b ? (S.H || 3) + 1.4 : leve ? 2 : (S.H || 1.6) + 0.25, b ? -0.5 : 0.09); }
    const corpo = (o, b) => { const r = b?.root; if (r?.visible) poe(o, r.position, r.rotation.y, 0.6, 0.6, 1.98, 0.07); }; const p = g.player; if (p && !p.car) corpo(p, p.b); for (const e of g.peds?.list || []) corpo(e, e._b); if (g.rede?.on) for (const a of g.rede.malta()) if (!a.v) corpo(a, a.b);
    L.sort((a, b) => b.v - a.v); if (L.length > this.corpos) L.length = this.corpos;
    // Rectângulo do ecrã que os apanha a todos: fora dele a placa nem os procura
    const Z = this.junta.uniforms.zona.value.set(2, 2, -2, -2), P = cam.projectionMatrix.elements; for (const c of L) { const r = Math.hypot(c.hw, c.hl), y = c.y + c.h / 2, fz = -(c.x * F[8] + y * F[9] + c.z * F[10]), R = r + c.h / 2; if (fz < R * 1.3) { Z.set(-2, -2, 2, 2); break; } const x_ = (c.x * F[0] + y * F[1] + c.z * F[2]) * P[0] / fz, y_ = (c.x * F[4] + y * F[5] + c.z * F[6]) * P[5] / fz, k = R / (fz - R) * 1.15 + 0.02; Z.x = Math.min(Z.x, x_ - k * P[0]); Z.z = Math.max(Z.z, x_ + k * P[0]); Z.y = Math.min(Z.y, y_ - k * P[5]); Z.w = Math.max(Z.w, y_ + k * P[5]); }
  }
  // ---------- Desenho ----------
  render(scene, cam, sky, fx) {
    const r = this.r, J = this.junto, P = cam.projectionMatrix.elements, p8 = P[8], p9 = P[9]; let jx = 0, jy = 0; this.f++;
    if (J) { const k = this.W / this.w, D = DESVIO[this.f % Math.min(32, Math.max(8, Math.round(8 * k * k)))]; jx = D[0]; jy = D[1]; P[8] -= 2 * jx / this.w; P[9] -= 2 * jy / this.h; }
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); P[8] = p8; P[9] = p9; const D = this.down.uniforms, U = this.up.uniforms;
    /* o brilho à volta das luzes é largo e mole: nos telemóveis refaz-se de duas em duas imagens (de três em três nos mais fracos), e são onze passagens a menos */ const refaz = !(this.f % (this.meia || 1)) || this.brilhoW !== this.w; if (refaz) { this.brilhoW = this.w;
    let src = this.main; this.mips.forEach((m, i) => { D.t.value = src.texture; if (i) { D.px.value.set(1 / src.width, 1 / src.height); D.kk.value.set(1, 1); D.lm.value.set(1, 1); } else { D.px.value.set(1 / this.w, 1 / this.h); D.kk.value.copy(this.kk.value); D.lm.value.copy(this.lm.value); } D.first.value = i ? 0 : 1; this.pass(this.down, m); src = m; });
    for (let i = 4; i >= 0; i--) { U.t.value = i === 4 ? this.mips[5].texture : this.ups[i + 1].texture; U.b.value = this.mips[i].texture; U.px.value.set(1 / this.mips[i + 1].width, 1 / this.mips[i + 1].height); U.k.value = 0.85; this.pass(this.up, this.ups[i]); } }
    const s = this.sun.copy(sky.sun).multiplyScalar(1000).add(cam.position).project(cam), on = s.z < 1 && Math.abs(s.x) < 1.35 && Math.abs(s.y) < 1.35 && sky.sun.y > -0.03; const k = on ? (1 - Math.max(Math.abs(s.x), Math.abs(s.y)) / 1.35) * 0.55 * (1 - sky.cloud * 0.7) : 0;
    if (k > 0.01) { const R = this.rays.uniforms; R.t.value = this.mips[1].texture; R.sun.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5); R.k.value = k; if (refaz) this.pass(this.rays, this.rayRT); }
    if (this.Q.ao) { const A = this.ao.uniforms; A.d.value = this.main.depthTexture; A.px.value.set(1 / this.w, 1 / this.h); A.nf.value.set(cam.near, cam.far); const t = Math.tan(cam.fov * Math.PI / 360); A.pj.value.set(t * cam.aspect, t); A.fr.value = J ? this.f % 64 : 0; this.pass(this.ao, this.aoRT); }
    { const O = this.olha.uniforms, T = performance.now(), dt = Math.min(0.25, (T - (this.olT || 0)) / 1000), C = cam.matrixWorld.elements, x = this._o ||= [1e6, 0, 0], salta = Math.hypot(C[12] - x[0], C[13] - x[1], C[14] - x[2]) > 6 || (fx.fade ?? 0) > 0.97; x[0] = C[12]; x[1] = C[13]; x[2] = C[14];
      if (salta || refaz || !this.olT) { this.olT = T; O.t.value = this.main.texture; O.h.value = this.olhos[this.ol].texture; O.ex.value = sky.exposure; O.k.value = salta || this.novo ? 1 : 1 - Math.exp(-dt / 0.55); O.fr.value = this.f % 8; this.ol ^= 1; this.pass(this.olha, this.olhos[this.ol]); } }
    const F = (J ? this.cor : this.fin).uniforms, hora = performance.now() / 1000 % 100; F.olho.value = this.olhos[this.ol].texture; F.t.value = this.main.texture; F.bl.value = this.ups[0].texture; F.ry.value = k > 0.01 ? this.rayRT.texture : this.black; F.ao.value = this.aoRT?.texture || this.black; F.useAO.value = this.Q.ao ? 1 : 0; F.px.value.set(1 / this.w, 1 / this.h); F.ex0.value = sky.exposure; F.sat.value = fx.sat ?? 1;
    const fim = X => { X.sp.value = fx.speed; X.dmg.value = fx.damage; X.under.value = fx.under; X.fade.value = fx.fade ?? 0; X.time.value = hora; };
    if (!J) { fim(F); F.gr.value = this.big ? 0 : 0.02; this.pass(this.fin, this.big ? this.ldr : null); if (this.big) { const S = this.sharp.uniforms; S.t.value = this.ldr.texture; S.sz.value.set(this.w, this.h); S.mz.value.set(this.mw, this.mh); S.time.value = hora; this.pass(this.sharp, null); } return; }
    F.d.value = this.main.depthTexture; F.nf.value.set(cam.near, cam.far); this.pass(this.cor, this.ldr);
    // Raios da câmara de agora e matriz da anterior, tudo contado a partir da câmara: longe da origem os números de 32 bits não chegavam
    const Z = this.junta.uniforms, W = cam.matrixWorld.elements, C = this._c ||= new THREE.Vector3(), M = this._m ||= new THREE.Matrix4(); C.set(W[12], W[13], W[14]); const anda = C.distanceTo(this.pp), vira = W[8] * this.pV.elements[8] + W[9] * this.pV.elements[9] + W[10] * this.pV.elements[10], corte = anda > 4 + this.salto * 2 || vira < 0.88; this.salto = corte ? 0 : anda;
    Z.rx.value.set(W[0], W[1], W[2]).multiplyScalar(1 / P[0]); Z.ry.value.set(W[4], W[5], W[6]).multiplyScalar(1 / P[5]); Z.rd.value.set(-W[8], -W[9], -W[10]).addScaledVector(Z.rx.value, P[8]).addScaledVector(Z.ry.value, P[9]);
    Z.pm.value.copy(M.copy(this.pV).setPosition(this.pp.x - C.x, this.pp.y - C.y, this.pp.z - C.z).invert().premultiply(this.pP)); this.pV.copy(cam.matrixWorld); this.pP.copy(cam.projectionMatrix); this.pp.copy(C);
    const L = this.lista; Z.no.value = L.length; L.forEach((c, i) => { Z.oa.value[i].set(c.x, c.y, c.z, c.h); Z.ob.value[i].set(c.dx, c.dy, c.dz, c.dw); Z.oc.value[i].set(c.hw, c.hl, Math.cos(c.yaw), Math.sin(c.yaw)); });
    const de = this.hist[this.f & 1], para = this.hist[this.f + 1 & 1]; Z.c.value = this.ldr.texture; Z.h.value = de.texture; Z.sz.value.set(this.w, this.h); Z.rz.value.set(this.W, this.H); Z.jt.value.set(jx, jy); Z.longe.value = cam.far; Z.fr.value = this.f % 64; Z.nova.value = this.novo || corte ? 1 : 0; this.novo = false; this.pass(this.junta, para);
    const N = this.nitida.uniforms; N.t.value = para.texture; N.px.value.set(1 / this.W, 1 / this.H); fim(N); this.pass(this.nitida, null);
  }
}
