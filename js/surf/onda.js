// A onda do surf: anda do mar para a praia (+x), levanta-se, e o lábio enrola e rebenta a correr para um dos lados. A mesma conta corre aqui
// (a prancha anda por cima dela) e na placa gráfica (o desenho).
// xi: metros à frente da crista, para o lado da praia. p: metros à frente de onde ela está a rebentar, ao longo da crista. A espuma fica para p < 0.
import * as THREE from 'three';
import { SEA, patch } from '../materials.js';
const { exp, max, min, sin, pow, PI } = Math;
export const VAI = 4.2 /* m/s para a praia */, CORRE = 5.2 /* m/s, o rebentar ao longo da crista */, NASCE = -838, MORRE = -726, VIDA = 27.5;
const sv = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Onda {
  // s: para que lado corre (1: sul, a direita de quem olha para a praia). z: onde começa a rebentar. alt: metros
  // r: aos quantos segundos começa a rebentar (a sessão acerta-o com quem se levanta)
  constructor(z, s, alt, t0, r) { this.z0 = z; this.s = s; this.alt = alt; this.t0 = t0; this.t = 0; this.r = r; this.f = Math.random() * 6.28; }
  passa(agora) { this.t = agora - this.t0; const t = this.t; this.x = NASCE + VAI * t; const k = max(0, t - this.r); /* nunca rebenta sempre à mesma velocidade: há troços que fogem e troços que esperam */ this.zb = this.z0 + this.s * (CORRE * k + 1.05 * (Math.cos(this.f) - Math.cos(k * 0.85 + this.f))); this.b = sv(this.r - 1.2, this.r + 1.6, t); this.env = sv(-3, 6, t) * (1 - sv(MORRE - 9, MORRE + 7, this.x)); return this; }
  get fim() { return this.t > VIDA + 2; }
  // Altura da crista ali
  crista(p) { return this.alt * this.env * (p >= 0 ? 0.42 + 0.58 * sv(50, 7, p) : this.b * (0.6 + 0.4 * exp(p / 3.4)) + (1 - this.b)) * sv(-78, -56, p) * sv(74, 56, p); }
  frente(p) { return (4.7 + 4.4 * sv(5, 42, p)) * Math.sqrt(this.alt / 2.3); }
  // Quanto o lábio já enrolou: 0 por rebentar, 1 a cair à frente de quem lá vai
  labio(p) { return this.b * sv(3.8, -0.7, p) * sv(-9, -4.5, p); }
  espuma(p) { return this.b * sv(-0.6, -6, p); }
  // Por cima do lábio que já enrolou (quem salta cai em cima dele, não o atravessa): metros acima do mar, ou -1 se ali não há lábio
  tampa(xi, p) { const K = this.labio(p) * (1 - this.espuma(p)), T = K * min(4.1, this.frente(p) * 0.8); if (K < 0.08 || xi < -0.6 || xi > T) return -1; const u = max(0, xi / T), H = this.crista(p); return H * (1 + 0.36 * K * sin(PI * min(1, u * 1.25))) - K * K * K * u * u * H * 0.93; }
  // Altura da água acima do mar parado
  alto(xi, p) {
    const H = this.crista(p); if (H < 0.01) return 0; const L = this.frente(p), f = this.espuma(p); let h; if (xi < 0) h = H * exp(-((xi / (5.6 + 2.4 * sv(8, 40, p))) ** 2)); else { const K = this.labio(p) * (1 - f); if (K < 0.03) { const u = xi / L; h = u < 1 ? H * pow(1 - u, 2.1) : 0; } else h = this.cava(xi, H, L, K); }
    if (f > 0) h += (H * 0.86 * exp(-(((xi - 0.6) / 2.5) ** 2)) - h) * f; return h;
  }
  // Por baixo do lábio a face fica cavada para trás, como no desenho: procura-se de baixo para cima
  cava(xi, H, L, K) { const X = u => L * u - 0.22 * K * (1 - u) - K * 1.15 * sin(PI * min(1, u * 1.75 + 0.08)) * (1 - u), Y = u => (H - 0.34 * K) * pow(1 - u, 2.1); if (xi >= L) return 0; let b = 1, xb = L; for (let i = 13; i >= 0; i--) { const a = i / 14, xa = X(a); if (xa <= xi) { const k = (xi - xa) / (xb - xa || 1); return Y(a + (b - a) * k); } b = a; xb = xa; } return Y(b); }
  local(x, z) { return [x - this.x, this.s * (z - this.zb)]; }
  em(x, z) { return SEA + this.alto(x - this.x, this.s * (z - this.zb)); }
}

// ---------- O desenho ----------
const GL = /* glsl */`uniform vec4 uOn; uniform vec4 uOp; /* uOn: x da crista, z onde rebenta, lado, altura · uOp: envolvente, rebentar, relógio */
  float sv(float a,float b,float v){ float t=clamp((v-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
  float cri(float p){ float k=p>=0.?.42+.58*sv(50.,7.,p):uOp.y*(.6+.4*exp(p/3.4))+(1.-uOp.y); return uOn.w*uOp.x*k*sv(-78.,-56.,p)*sv(74.,56.,p); }
  float esp(float p){ return uOp.y*sv(-.6,-6.,p); } float lab(float p){ return uOp.y*sv(3.8,-.7,p)*sv(-9.,-4.5,p); }`;
const VP = GL + /* glsl */`
  varying vec4 vOn; varying vec3 vNo; varying float vLa;
  float bu(vec3 q){ return sin(q.x*1.9+q.z*1.3+uOp.z*5.1)*.5+sin(q.x*-2.7+q.z*3.1-uOp.z*6.3)*.3+sin(q.z*5.3+q.x*4.1+uOp.z*8.7)*.2; }
  /* r: que parte da folha (0 costas, 1 lábio por cima, 2 lábio por baixo, 3 face, 4 água à frente); u: 0 a 1 nessa parte */
  vec3 ond(float r,float u,float p){
    float H=cri(p), L=(4.7+4.4*sv(5.,42.,p))*sqrt(uOn.w/2.3), F=esp(p), K=lab(p)*(1.-F), T=K*min(4.1,L*.8), x, y;
    if(r<.5){ x=-13.*pow(max(1.-u,0.),1.5); float q_=x/(5.6+2.4*sv(8.,40.,p)); y=H*exp(-q_*q_); }
    else if(r<1.5){ x=T*u; y=H*(1.+.36*K*sin(3.1416*min(1.,u*1.25)))-K*K*K*u*u*H*.93; }
    else if(r<2.5){ float w=1.-u; x=T*w-.22*K*u; y=H*(1.+.36*K*sin(3.1416*min(1.,w*1.25)))-K*K*K*w*w*H*.93-K*(.07+.2*u*(2.-u)); }
    else if(r<3.5){ x=L*u-.22*K*(1.-u)-K*1.15*sin(3.1416*min(1.,u*1.75+.08))*(1.-u); y=(H-.34*K)*pow(max(1.-u,0.),2.1); }
    else { x=L+10.*u; y=0.; }
    /* a espuma a rolar */ float X=r<2.5&&r>.5?mix(.0,2.2,r<1.5?u:1.-u):x; float mo=H*.86*exp(-(X-.6)*(X-.6)/6.25); y=mix(y,mo,F); x=mix(x,X,F);
    y-=.42*(r<.5?1.-u:0.)+.42*(r>3.5?u:0.);
    float am=F*.34*smoothstep(.1,.8,mo)+K*.05*(r>.5&&r<2.5?1.:0.); vec3 q=vec3(uOn.x+x,y,uOn.y+uOn.z*p); y+=bu(q)*am; q.x+=bu(q.zxy)*am*.8; q.y=y+${SEA.toFixed(2)}; return q; }`;
const VB = /* glsl */`{ float r=position.x,u=position.y,p=position.z; vec3 a=ond(r,u,p); float du=u>.5?-.03:.03; vec3 b=ond(r,u+du,p)-a, c=ond(r,u,p+.35)-a; vec3 n=cross(c,b)*sign(du)*uOn.z; float l_=length(n); vNo=l_>1e-6?n/l_:vec3(0.,1.,0.); transformed=a-vec3(uOb.x,0.,uOb.y); vOn=vec4(r,u,p,(a.y-(${SEA.toFixed(2)}))/max(.2,cri(p))); vLa=lab(p); }`;
const FP = GL + ' varying vec4 vOn; varying vec3 vNo; varying float vLa; float gF; float gA; float nn(vec2 q){ return n1(q*.075); }';
const FC = /* glsl */`{ float r=vOn.x,u=vOn.y,p=vOn.z,h=clamp(vOn.w,0.,1.2),F=esp(p); vec2 P=vWP.xz;
    float ri=nn(vec2(p*1.7,h*2.2-uOp.z*1.5))*.6+nn(vec2(p*5.1,h*5.-uOp.z*3.))*.4, n2=nn(P*.9+uOp.z*.3)*.55+nn(P*2.7-uOp.z*.5)*.45;
    vec3 fundo=vec3(.003,.03,.055), verde=vec3(.008,.105,.125), claro=vec3(.04,.27,.25); vec3 c=mix(fundo,verde,smoothstep(.05,.75,h)); c=mix(c,claro,smoothstep(.62,1.05,h)*(r>.5&&r<3.5?.85:.3)); c*=.82+.36*ri;
    float f=F*smoothstep(.12,.5,n2+F*.45);
    /* o rasto branco por cima e na face, atrás de onde já rebentou, e a ponta do lábio */
    float ponta=r>.5&&r<1.5?smoothstep(.5,1.,u):r>1.5&&r<2.5?smoothstep(.35,0.,u):0.; float fio=nn(vec2(p*9.,(r<1.5?u:1.-u)*2.4-uOp.z*2.2))*.6+nn(vec2(p*23.,(r<1.5?u:1.-u)*3.-uOp.z*3.4))*.4; f=max(f,ponta*vLa*smoothstep(.3,.62,fio+ponta*.22)); gA=1.; if(r>.5&&r<2.5) gA=1.-smoothstep(.12,.42,ponta*1.2-fio)*smoothstep(.1,.5,vLa); if(r>1.02&&r<1.98) gA=0.; if(r>2.5&&r<3.5) gA=mix(min(1.-smoothstep(.62,1.,u),smoothstep(.03,.27,h)),1.,F); if(r>3.5) gA=F*(1.-smoothstep(.1,.8,u)); if(r<.5) gA=smoothstep(0.,.3,u); f=max(f,smoothstep(5.,-3.,p)*uOp.y*smoothstep(.52,.72,ri+.12*h)*(r>2.5?.75:.35)); f=max(f,smoothstep(.9,1.,h)*smoothstep(.55,.72,n2)*.55*(1.-smoothstep(9.,22.,p)));
    if(r>2.5) f=max(f,vLa*smoothstep(.62,1.,u)*smoothstep(.3,.62,n2)*(r>3.5?1.-u*2.5:1.)); f=clamp(f,0.,1.);
    /* a espuma não é papel: tem bolhas, covas à sombra e buracos por onde se vê a água */ float b1=nn(P*5.3+uOp.z*.45), b2=nn(P*17.-uOp.z*.8), b3=nn(P*49.+uOp.z*1.1), bo=b1*.45+b2*.33+b3*.22; vec3 es=mix(vec3(.34,.52,.58),vec3(.88,.92,.92),smoothstep(.26,.68,bo+h*.1)); f*=mix(1.,smoothstep(.2,.42,bo),.55*(1.-F*.6));
    gF=f; diffuseColor.rgb=mix(c,es,f); }`;

let malha = null;
function geometria(leve) {
  const R = leve ? [[0, 7], [1, 5], [2, 5], [3, 9], [4, 3]] : [[0, 11], [1, 8], [2, 8], [3, 15], [4, 4]], P = []; for (let p = -78, d; p < 74; p += d) { P.push(p); const a = Math.abs(p - 2); d = (a < 14 ? 0.62 : a < 28 ? 1.5 : 3.6) * (leve ? 1.6 : 1); } P.push(74);
  const pos = [], idx = []; for (const p of P) for (const [r, n] of R) for (let i = 0; i <= n; i++) { let u = i / n; if (r === 3) u = pow(u, 1.25); pos.push(r, u, p); } const W = R.reduce((a, [, n]) => a + n + 1, 0);
  for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); return g;
}
export class Desenho {
  constructor(g) {
    this.g = g; const uni = this.u = { uOn: { value: new THREE.Vector4(0, 0, 1, 0) }, uOp: { value: new THREE.Vector4() }, uOb: { value: new THREE.Vector2() } };
    malha ||= geometria(g.tel || /movel|baixa/.test(g.qname)); const m = this.m = new THREE.Mesh(malha, patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, side: THREE.DoubleSide, transparent: true, forceSinglePass: true }), {
      key: 'onda', dentro: false, uniforms: uni, vPars: VP + ' uniform vec2 uOb;', vBegin: VB, fPars: FP, fColor: FC, fEnd: 'if(vOn.x>.5&&vOn.x<2.5){ if(gA<.5) discard; gA=1.; } if(gA<.02) discard; gl_FragColor.a=gA*smoothstep(0.,.12,uOp.x);', fRough: 'roughnessFactor=mix(.09,.85,gF);',
      fNormal: `{ vec3 N=normalize(vNo); vec2 q=vWP.xz*1.3; float t=uOp.z; N=normalize(N+(vec3(nn(q+t*.7),nn(q.yx*1.1-t*.6),nn(q*1.7+t*.4))-.5)*mix(.16,.5,gF)); if(dot(N,cameraPosition-vWP)<0.) N=-N; normal=normalize((viewMatrix*vec4(N,0.)).xyz); }`,
      fLight: `{ vec3 V_=normalize(vWP-cameraPosition),N_=normalize((vec4(normal,0.)*viewMatrix).xyz),R_=reflect(V_,N_); R_.y=max(R_.y,0.)+.06; R_=normalize(R_); float F_=.02+.98*pow(1.-max(dot(N_,-V_),.12),5.); reflectedLight.indirectSpecular=skyLUT(R_)*F_*(1.-gF*.85); float con=pow(max(dot(V_,normalize(uSunDir*vec3(1.,.4,1.))),0.),2.); reflectedLight.directDiffuse+=vec3(.03,.3,.24)*uSunCol*(.05+con*.6)*smoothstep(.4,1.05,vOn.w)*(1.-gF)*.34; }`,
    }));
    m.frustumCulled = false; m.renderOrder = 6; m.visible = false; g.scene.add(m);
  }
  mostra(o, t) { const m = this.m; if (!o || o.env < 0.02) { m.visible = false; return; } m.visible = true; m.position.set(o.x, 0, o.zb); this.u.uOb.value.set(o.x, o.zb); this.u.uOn.value.set(o.x, o.zb, o.s, o.alt); this.u.uOp.value.set(o.env, o.b, t % 1000, 0); }
  tira() { this.m.removeFromParent(); this.m.material.dispose(); }
}
