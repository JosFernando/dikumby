// Chuva de kumbu: cai dinheiro do céu na cidade inteira, preso a paraquedas pequenos. De vinte em vinte segundos vem outra leva: cada quadrado do
// chão tem a sua sorte, a mesma para toda a gente, por isso quem está ao pé vê cair no mesmo sítio e ao mesmo tempo. Só se faz o que cai à
// volta de quem joga, e aqui cada um apanha os seus.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { acaso, cifra } from '../comum.js';
import { fmtKz } from '../util.js';
import { colunas, maco, macos, tilinta } from './macos.js';

const { hypot, floor, sin, cos, abs } = Math, LEVA = 20000, LADO = 42, CAI = 3400, DURA = 44000, MAX = 26, ALTO = 38, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), UM = new THREE.Vector3(1, 1, 1);
let GM = null, GV = null;
// O paraquedas: calote às riscas e quatro fios
const vela = () => { const g = new GB(), a = col('#f7f1e3'), b = col('#f0652f'); g.lathe(0, 0, [[0.78, 1.3], [0.7, 1.52], [0.5, 1.7]], 14, b); g.lathe(0, 0, [[0.5, 1.7], [0.27, 1.8], [0.001, 1.83]], 14, a); g.lathe(0, 0, [[0.001, 1.77], [0.48, 1.65], [0.76, 1.3]], 14, col('#b9471d')); for (let k = 0; k < 4; k++) { const t = k * 1.5708 + 0.4; g.tube([[sin(t) * 0.74, 1.32, cos(t) * 0.74], [sin(t) * 0.12, 0.34, cos(t) * 0.12]], 0.008, 4, [0.85, 0.83, 0.78]); } return g.build(); };

export class Chuva {
  constructor(M, e, o) { this.M = M; this.g = M.g; this.e = e; this.h = cifra(e.i); this.s = o?.s | 0; this.L = []; this.viu = new Set(); this.fila = []; this.tv = 0; this.k = 0; this.sujo = false; this.marcas = 0; }
  // Os quadrados à volta: o que cada um dá nesta leva e na anterior
  procura(w) { const F = this.g.focus, I = floor(F.x / LADO), J = floor(F.z / LADO); for (const q of [w, w - 1]) if (q >= 0) for (let i = I - 2; i <= I + 2; i++) for (let j = J - 2; j <= J + 2; j++) { const c = `${q}:${i}:${j}`; if (this.viu.has(c)) continue; this.viu.add(c); const s = (this.h + q * 977 + (i + 64) * 131 + (j + 64) * 17389) | 0; if (acaso(s, 1) < 0.4) this.fila.push({ q, i, j, s }); } if (this.viu.size > 900) this.viu = new Set([...this.viu].filter(c => +c.split(':')[0] >= w - 1)); }
  nasce({ q, i, j, s }) { const c = this.g.city, x = (i + 0.12 + 0.76 * acaso(s, 2)) * LADO, z = (j + 0.12 + 0.76 * acaso(s, 3)) * LADO, t = this.e.t0 + q * LEVA + acaso(s, 4) * 15000; if (this.g.comum.agora > t + DURA - 6000 || this.L.length >= MAX || c.surface(x, z) === 'sea') return; const p = c.acha(x, z, 0.8, 12, 0.5); if (p) this.L.push({ x: p.x, y: p.y, z: p.z, t, a: acaso(s, 5) * 6.28, no: false }); }
  prepara() { const g = this.g; GM ||= (() => { const b = new GB(); maco(b); return b.build(); })(); GV ||= vela(); const faz = geo => { const m = new THREE.InstancedMesh(geo, g.M.prop, MAX); m.count = 0; m.frustumCulled = false; m.castShadow = true; g.scene.add(m); return m; }; this.m = faz(GM); this.v = faz(GV); }
  update(dt) {
    const g = this.g, e = this.e, T = g.comum.agora, w = floor((T - e.t0) / LEVA), J = g.player; if (w < 0 || T > e.t1) return; if (!this.m) this.prepara(); if (g.n.dentro) return;
    if ((this.tv -= dt) < 0) { this.tv = 0.5; if (T < e.t1 - 12000) this.procura(w); } const f = this.fila.shift(); if (f) this.nasce(f);
    const F = g.focus, c = J.car, P = c ? c.pos : J.pos, R = c ? 3.1 : 1.8, pode = J.st !== 'rag' && !g.dying && !g.cut; let ar = 0, n = this.L.length, mexe = false;
    for (let k = n - 1; k >= 0; k--) {
      const p = this.L[k], u = (T - p.t) / CAI; if (T > p.t + DURA || hypot(p.x - F.x, p.z - F.z) > 125) { this.L.splice(k, 1); this.sujo = true; continue; }
      if (u >= 1 && !p.no) { p.no = this.sujo = true; if (hypot(p.x - F.x, p.z - F.z) < 40) { g.fx.dust?.({ x: p.x, y: p.y + 0.1, z: p.z }, 2); } }
      if (u > 0.9 && pode && abs(p.x - P.x) < R && abs(p.z - P.z) < R && hypot(p.x - P.x, p.z - P.z) < R && abs(p.y - P.y) < 2.8) { this.L.splice(k, 1); this.sujo = true; this.s++; g.n.recebe(e.kz, '', true); tilinta(g); this.deve = true; continue; }
      if (u < 1) mexe = true;
    }
    if (this.deve && g.time > (this.mT || 0)) { this.deve = false; this.mT = g.time + 1; this.M.manda(); }
    if (!mexe && !this.sujo && !this.mexia) return; this.mexia = mexe; n = 0; for (const p of this.L) { const u = (T - p.t) / CAI; if (u < 0) continue; const s = u < 1 ? 1 - u : 0, b = sin(T * 0.0022 + p.a) * s; E.set(b * 0.3, p.a, b * 0.24); Q.setFromEuler(E); P3.set(p.x + b * 1.3, p.y + s * ALTO, p.z + sin(T * 0.0017 + p.a * 2) * s); M4.compose(P3, Q, UM); this.m.setMatrixAt(n++, M4); if (u < 1) this.v.setMatrixAt(ar++, M4); }
    this.m.count = n; this.v.count = ar; this.m.instanceMatrix.needsUpdate = this.v.instanceMatrix.needsUpdate = true; if (this.sujo) { this.sujo = false; this.luzes(); }
  }
  // As colunas de luz e os pontos no mapa, só dos que já estão no chão
  luzes() {
    const g = this.g, L = this.L.filter(p => p.no), x = this.e.x ?? 0, z = this.e.z ?? 0, b = this.b ||= g.missions.makeMarker('#ffc93c'); b.geometry.dispose(); b.visible = L.length > 0; if (L.length) { const o = L[0]; b.geometry = colunas(L.map(p => [p.x - o.x, p.y - o.y, p.z - o.z])); b.position.set(o.x, o.y, o.z); }
    L.forEach((p, k) => g.n.marca('chuva:' + k, { x: p.x, z: p.z, nome: 'Maço de kumbu', cor: '#ffc93c', letra: '•', longe: 90 })); for (let k = L.length; k < this.marcas; k++) g.n.marca('chuva:' + k); this.marcas = L.length;
  }
  get estado() { return [0, 0, this.s]; }
  get resta() { return this.e.t1; }
  sub() { return this.s ? `${macos(this.s)} · cai mais à tua volta` : 'Cai à tua volta, na rua'; }
  get txt() { return `Cai dinheiro do céu, de paraquedas, onde quer que andes. Cada maço vale ${fmtKz(this.e.kz)}; quem apanhar mais leva outros ${fmtKz(this.premio)}.`; }
  nota(s) { return macos(s); }
  get premio() { return this.e.kz * 8; }
  tira() { const g = this.g; for (const m of [this.m, this.v]) if (m) { g.scene.remove(m); m.dispose(); } if (this.b) { g.scene.remove(this.b); this.b.geometry.dispose(); this.b.material.dispose(); } for (let k = 0; k < this.marcas; k++) g.n.marca('chuva:' + k); this.m = this.v = this.b = null; this.marcas = 0; this.L = []; }
}
