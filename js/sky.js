// Atmosfera por dispersão simples (Rayleigh + Mie) numa tabela, nuvens, estrelas, chuva e relógio.
import * as THREE from 'three';
import { U, SKY_FN, CHISPA } from './materials.js';
import { clamp, lerp, smooth, damp } from './util.js';
import { NORTE } from './mapa.js';
import { duraHora } from './horas.js';
const CN = Math.cos(NORTE), SN = Math.sin(NORTE);

const QUAD_V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const BR = [5.8e-6, 13.5e-6, 33.1e-6], BM = 12e-6, RE = 6.36e6, RA = 6.42e6;

export class Sky {
  constructor(renderer, scene, Q) {
    this.r = renderer; this.scene = scene; this.Q = Q;
    this.hour = 6.4; this.speed = 1; this.calma = false; this.weather = 'limpo'; this.cloud = 0.32; this.wet = 0; this.rain = 0; this.fog = 0.00055; this.flash = 0; this.nextBolt = 8;
    this.sun = new THREE.Vector3(); this.lightDir = new THREE.Vector3();
    this.lut = new THREE.WebGLRenderTarget(192, 96, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false });
    this.lut.texture.generateMipmaps = false; U.uSkyLUT.value = this.lut.texture;
    this.lutMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: QUAD_V, uniforms: { sun: { value: this.sun }, haze: { value: 1 }, grey: { value: 0 } }, fragmentShader: /* glsl */`
      varying vec2 vUv; uniform vec3 sun; uniform float haze,grey; const float RE=6.36e6,RA=6.42e6; const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6);
      float hit(vec3 o,vec3 d,float r){ float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c; return h<0.?-1.:-b+sqrt(h); }
      void main(){ float el=vUv.y*2.-1.; el=sign(el)*el*el*1.5707963; float az=(vUv.x-.5)*6.2831853; vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el)); d.y=max(d.y,-.02); d=normalize(d);
        vec3 o=vec3(0.,RE+60.,0.); float L=hit(o,d,RA)/20.; vec3 od=vec3(0.),sr=vec3(0.),sm=vec3(0.); float oR=0.,oM=0.,BM=12e-6*haze; float mu=dot(d,sun),g=.77;
        for(int i=0;i<20;i++){ vec3 p=o+d*(float(i)+.5)*L; float h=max(length(p)-RE,0.),r=exp(-h/8000.)*L,m=exp(-h/1200.)*L; oR+=r; oM+=m; float SL=hit(p,sun,RA)/6.,a=0.,b=0.; vec3 pl=p; float sh=1.;
          for(int j=0;j<6;j++){ vec3 q=p+sun*(float(j)+.5)*SL; float hh=length(q)-RE; if(hh<0.) sh*=.25; hh=max(hh,0.); a+=exp(-hh/8000.)*SL; b+=exp(-hh/1200.)*SL; }
          vec3 oz=vec3(.65e-6,1.88e-6,.085e-6)*(a+oR)*1.0; vec3 t=exp(-(BR*(oR+a)+vec3(BM*1.1)*(oM+b)+oz))*sh; sr+=r*t; sm+=m*t; }
        float pr=.0596831*(1.+mu*mu), pm=.1193662*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
        vec3 c=(sr*BR*pr+sm*BM*pm)*20.; float l=dot(c,vec3(.25,.6,.15)); c=max(mix(vec3(l),c,1.+.34*smoothstep(.04,.5,d.y)),0.); c=mix(c,vec3(l)*vec3(.985,.99,1.)*.76,min(grey*1.12,1.));
        float up=max(d.y,0.); c+=vec3(.0045,.0075,.016)*(1.+2.*exp(-up*6.))+vec3(.022,.014,.008)*exp(-up*9.)*smoothstep(.05,-.12,sun.y); /* ao cair do dia, em cima fica azul-violeta e não verde */ c*=mix(vec3(1.),vec3(1.06,.8,1.16),smoothstep(.1,-.05,sun.y)*smoothstep(.02,.4,up)); gl_FragColor=vec4(c,1.); }` });
    this.fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.lutMat); this.fsq.frustumCulled = false; this.fscene = new THREE.Scene(); this.fscene.add(this.fsq); this.fcam = new THREE.Camera();

    const domeF = env => /* glsl */`
      varying vec3 vD; uniform vec3 sun,moon,sunC; uniform float cov,time,night,flash,over; uniform sampler2D noiseT; ${SKY_FN}
      float nz(vec2 p){ return texture2D(noiseT,p).r; }
      float bi(vec2 p){ return 1.-abs(nz(p)*2.-1.); }
      float cl(vec2 p){ return nz(p*.16+time*.0006)*.5+nz(p*.37-time*.0004)*.28+bi(p*.8)*.15+bi(p*2.1+.3)*.07; }
      void main(){ vec3 d=normalize(vD); float e_=max(d.y,0.); e_=.075+e_*1.9; /* o azul começa mais perto do chão */ vec3 c=skyLUT(normalize(vec3(d.x,e_,d.z))); float mu=dot(d,sun);
        ${env ? '' : `if(night>.05&&d.y>0.){ vec3 q=d*170.; vec3 ip=floor(q); float h=fract(sin(dot(ip,vec3(12.98,78.23,37.7)))*43758.54); vec3 f=fract(q)-.5; c+=vec3(.9,.95,1.)*smoothstep(.985,1.,h)*smoothstep(.38,.0,length(f))*night*.55*(.6+.4*sin(time*3.+h*900.))*smoothstep(0.,.25,d.y); }
        float md=dot(d,moon); c+=vec3(.75,.82,1.)*(smoothstep(.99955,.99972,md)*1.6*(.6+.5*nz(d.xy*9.))+pow(max(md,0.),900.)*.22)*night;
        c+=sunC*smoothstep(.99988,.99996,mu)*60.*step(-.02,d.y);`}
        c+=sunC*pow(max(mu,0.),700.)*1.4;
        if(d.y>.015){ vec2 p=d.xz/(d.y+.09); float n=cl(p); float t0=mix(.66,.3,cov); float a=smoothstep(t0,t0+mix(.13,.2,cov),n); if(a>.001){ float n2=cl(p+normalize(sun.xz+1e-3)*.32*(1.-abs(sun.y)*.6)); float sh=exp(-max(n2-t0,0.)*mix(5.,9.,cov)); vec3 amb=skyLUT(normalize(vec3(d.x,.5,d.z)))*1.25; vec3 cc=amb*(.6+.45*(1.-a))+sunC*sh*(.56+.5*pow(max(mu,0.),6.))*(1.-.75*max(cov-.6,0.)/.4); cc+=flash*vec3(.7,.8,1.)*1.6; c=mix(c,cc,a*smoothstep(.015,.16,d.y)*.94); } }
        c+=flash*vec3(.25,.3,.4)*.5;
        ${env ? `float sk=nz(vec2(floor(atan(d.z,d.x)*9.)*.137,.3)); float sl=.02+sk*.24; vec3 am=skyLUT(vec3(-d.x,.55,-d.z))*.55; float fc=max(-dot(normalize(d.xz+1e-4),normalize(sun.xz+1e-4)),0.)*sqrt(max(1.-sun.y*sun.y,0.)); if(d.y<sl) c=mix(vec3(.46,.38,.29)*(sunC*over*(1.25*fc+.25)+am)+vec3(.03,.02,.012)*night, c, smoothstep(sl-.02,sl,d.y)); if(d.y<0.) c=vec3(.3,.235,.175)*(sunC*over*1.3*max(sun.y,0.)*.62+am)+vec3(.03,.02,.012)*night; /* a luz da sombra: azulada, mas pouco */ c=mix(vec3(dot(c,vec3(.3,.58,.12))),c,.62);` : ''}
        gl_FragColor=vec4(c,1.); }`;
    const du = this.du = { sun: { value: this.sun }, moon: { value: new THREE.Vector3(0.3, 0.7, 0.4).normalize() }, sunC: { value: new THREE.Color() }, cov: { value: 0.3 }, time: U.uTime, night: U.uNight, noiseT: U.uNoise, uSkyLUT: U.uSkyLUT, flash: { value: 0 }, over: { value: 1 } };
    const V = 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }';
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth, uniforms: du, vertexShader: V, fragmentShader: domeF(false) }));
    this.dome.frustumCulled = false; this.dome.renderOrder = 50; scene.add(this.dome);
    const envDome = new THREE.Mesh(this.dome.geometry, new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: du, vertexShader: V, fragmentShader: domeF(true) })); envDome.frustumCulled = false;
    this.envScene = new THREE.Scene(); this.envScene.add(envDome);
    this.pmrem = new THREE.PMREMGenerator(renderer); this.envT = 99;

    const L = this.light = new THREE.DirectionalLight(0xffffff, 3); L.castShadow = true; const sz = Q.shadow; L.shadow.mapSize.set(sz, sz); const R = this.shadowR = Q.shadowR; Object.assign(L.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 520 });
    L.shadow.bias = -0.0004; L.shadow.normalBias = 0.06; L.shadow.radius = 2.2; scene.add(L, L.target);

    // Chuva: linhas instanciadas à volta da câmara, animadas no shader
    const n = Q.rain, pos = new Float32Array(n * 6), k = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); pos.set([x, y, z, x, y, z], i * 6); k.set([0, 1], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1));
    this.rainMesh = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...CHISPA, uniforms: { uTime: U.uTime, amt: { value: 0 }, vel: { value: new THREE.Vector3() }, br: { value: 1 } },
      vertexShader: 'attribute float k; uniform float uTime; uniform vec3 vel; varying float vA; void main(){ vec3 B=vec3(44.,26.,44.); vec3 p=position*B+vec3(1.5,-21.,.6)*uTime; p=mod(p-cameraPosition,B)-B*.5; p+=cameraPosition; p+=(vec3(1.5,-21.,.6)-vel)*.026*k; vA=1.-k*.7; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: 'uniform float amt,br; varying float vA; void main(){ gl_FragColor=vec4(vec3(.72,.8,.9)*br,vA*.3*amt); }' }));
    this.rainMesh.frustumCulled = false; this.rainMesh.visible = false; this.rainMesh.renderOrder = 60; scene.add(this.rainMesh);
    this._c = new THREE.Color();
    /* o céu é o primeiro a pintar-se e estes três programas prendiam o arranque: pedem-se já e a placa fá-los enquanto se misturam as tintas */
    if (!window.__leve) { const r = renderer, old = r.getRenderTarget(); try { r.setRenderTarget(this.lut); r.compile(this.fscene, this.fcam); r.compile(this.envScene, new THREE.PerspectiveCamera(90, 1, 0.1, 10)); } catch { /* fazem-se quando for preciso */ } r.setRenderTarget(old); }
  }
  transmittance(d, out) { const h = Math.max(d.y, -0.05), m = 1 / (h + 0.15 * Math.pow(Math.max(93.885 - Math.acos(clamp(h, -1, 1)) * 57.2958, 0.5), -1.253)); const t = i => Math.exp(-(BR[i] * 8000 + [0.65e-6, 1.88e-6, 0.085e-6][i] * 8000 + BM * 1.1 * 1200 * this.lutMat.uniforms.haze.value) * m); return out.setRGB(t(0), t(1), t(2)); }
  setWeather(w) { this.weather = w; }
  // Saltar horas: dormir, esperar, uma viagem que não se vê. Nas cidades da internet a hora é de toda a gente e não salta (devolve falso)
  avanca(h) { if (this.comum && !this.propria) return false; this.hour = (this.hour + h) % 24; this.envT = 99; return true; }
  // Uma missão pode ter a sua hora, só para quem a faz. No fim volta-se à da cidade
  so(h) { this.propria = true; if (h !== undefined) { this.hour = h; this.envT = 99; } }
  update(dt, cam, focus, vel) {
    const C = this.comum && !this.propria && !this.presa ? this.comum : null;
    if (!C) this.hour = (this.hour + dt * this.speed / Math.max(this.calma ? 84 : 0, duraHora(this.hour))) % 24; // calma: a meio de uma missão ou na discoteca a noite não foge
    else if (dt && this.speed) { const h = C.hora(), d = (h - this.hour + 36) % 24 - 12, a = Math.abs(d); if (a < 0.03) this.hour = h; else { this.hour = (this.hour + Math.sign(d) * Math.min(a, dt * Math.max(1.5, a * 0.9)) + 24) % 24; if (a > 0.3) this.envT += dt * 7; } } // acerta-se pela cidade; se a diferença for grande, vê-se o céu a correr
    const W = { limpo: [0.45, 0, 0.0004, 0, 0.7], nublado: [0.72, 0, 0.0009, 0.35, 1.8], chuva: [1, 1, 0.0021, 0.85, 3], cacimbo: [0.62, 0, 0.0052, 0.6, 4] }[this.weather];
    const k = 0.16; this.cloud = damp(this.cloud, W[0], k, dt); this.rain = damp(this.rain, W[1], k * 1.5, dt); this.fog = damp(this.fog, W[2], k, dt);
    this.wet = clamp(this.wet + dt * (this.rain > 0.3 ? 0.07 * this.rain : -0.016), 0, 1);
    this.lutMat.uniforms.grey.value = damp(this.lutMat.uniforms.grey.value, W[3], k, dt); this.lutMat.uniforms.haze.value = damp(this.lutMat.uniforms.haze.value, W[4], k, dt);
    // Trovoada
    this.flash = Math.max(0, this.flash - dt * 3.5); this.thunder = null;
    if (this.rain > 0.6) { this.nextBolt -= dt; const k = C ? C.raio() : null; if (C ? k !== null && k !== this.ultR && dt : this.nextBolt < 0) { this.ultR = k; this.nextBolt = 7 + Math.random() * 16; this.flash = 1; this.thunder = 0.4 + Math.random() * 2.5; } }
    // O sol anda de verdade de leste para oeste (−z é o rumo 56°): nasce por cima do porto e põe-se no mar, para lá da Fortaleza
    /* nasce às 5h42 e põe-se às 18h42: às 18 horas ainda é dia claro */ const H = (this.hour - 5.7 + 24) % 24, a = (H < 13 ? H / 13 : 1 + (H - 13) / 11) * Math.PI, l = 0.951 * Math.cos(a), n = 0.305 + 0.146 * Math.sin(a); this.sun.set(l * CN - n * SN, 0.94 * Math.sin(a), -l * SN - n * CN).normalize();
    const e = this.sun.y, night = smooth(0.10, -0.09, e); U.uNight.value = Math.max(night, this.rain * 0.35 * (1 - night)); this.night = night;
    U.uSunDir.value.copy(this.sun); U.uWet.value = this.wet; U.uRain.value = this.rain; U.uFogD.value = this.fog; U.uWind.value = 0.7 + this.rain * 1.6;
    this.transmittance(this.sun, this.du.sunC.value); const over = 1 - 0.93 * smooth(0.55, 1, this.cloud), vis = smooth(-0.045, 0.03, e);
    this.du.sunC.value.multiplyScalar(vis * 1.15); U.uSunCol.value.copy(this.du.sunC.value).multiplyScalar(over * 3); this.du.cov.value = this.cloud; this.du.over.value = over; this.du.flash.value = this.flash;
    const L = this.light, moon = e < -0.05; this.lightDir.copy(moon ? this.du.moon.value : this.sun); if (!moon && this.lightDir.y < 0.045) { this.lightDir.y = 0.045; this.lightDir.normalize(); }
    if (moon) { L.color.setRGB(0.5, 0.66, 1); L.intensity = 0.95 * smooth(-0.05, -0.2, e) * lerp(0.6, 1, over); } else { L.color.copy(this.du.sunC.value); L.intensity = 4.1 * over; }
    // Sombra segue o jogador, presa à grelha de texels para não tremer
    const R = this.shadowR, tx = 2 * R / this.Q.shadow; const rot = this._m || (this._m = new THREE.Matrix4()), v = this._v || (this._v = new THREE.Vector3()), o = this._o || (this._o = new THREE.Vector3());
    rot.lookAt(o.set(0, 0, 0), v.copy(this.lightDir).negate(), THREE.Object3D.DEFAULT_UP); const fwd = cam.getWorldDirection(new THREE.Vector3()); v.set(focus.x + fwd.x * R * 0.55, focus.y, focus.z + fwd.z * R * 0.55);
    const inv = rot.clone().transpose(); v.applyMatrix4(inv); v.x = Math.round(v.x / tx) * tx; v.y = Math.round(v.y / tx) * tx; v.applyMatrix4(rot); L.target.position.copy(v); L.position.copy(v).addScaledVector(this.lightDir, 260);
    this.rainMesh.visible = this.rain > 0.02; const ru = this.rainMesh.material.uniforms; ru.amt.value = this.rain; ru.vel.value.copy(vel || o.set(0, 0, 0)); ru.br.value = lerp(0.55, 0.09, night);
    // Exposição automática simples
    /* de noite vê-se sempre por onde se anda, mesmo onde não há um candeeiro */ this.scene.environmentIntensity = lerp(1.35, 5.2, night); this.exposure = lerp(lerp(1.95, 2.05, smooth(0.35, 0.0, e)), 3.25, night) * lerp(1, 1.45, smooth(0.4, 1, this.cloud) * (1 - night)); /* debaixo de telha os olhos habituam-se à sombra */ this.abrigo = damp(this.abrigo || 0, this.teto || 0, 1.5, dt); this.exposure *= 1 + 0.4 * this.abrigo * (1 - night);
    this.envT += dt; if (this.envT > (this.speed > 3 ? 1.5 : 5)) { this.envT = 0; this.refresh(); }
  }
  refresh() {
    const r = this.r, old = r.getRenderTarget(); r.setRenderTarget(this.lut); r.render(this.fscene, this.fcam); r.setRenderTarget(old);
    const rt = this.pmrem.fromScene(this.envScene, 0, 0.1, 10, { size: this.Q.env }); this.scene.environment = rt.texture; if (this.oldRT) this.oldRT.dispose(); this.oldRT = rt;
  }
  get clock() { const h = Math.floor(this.hour), m = Math.floor((this.hour % 1) * 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
}
