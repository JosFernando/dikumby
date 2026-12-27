// Uma pessoa da rua: quem é, onde está e o que faz. Só tem esqueleto enquanto está perto; ao longe é uma figura.
// e.b continua a servir para tudo: se alguém lhe mexer (e.b.a, e.b.bones, e.b.ragdoll…) o corpo verdadeiro aparece na hora.
// Não guardem e.b numa variável de um fotograma para o outro: usem sempre e.b.
import * as THREE from 'three';
import { REG } from './figuras.js';
import { ficha } from './cores.js';
export const CESTO = { fruta: 1, banana: 2, pao: 3, agua: 4, ginguba: 5, peixe: 6, roupa: 7 };

// O que os outros vêem de quem está longe. Perguntar se está visível ou caído não custa nada
class Raiz { constructor(e) { this.e = e; } get visible() { return this.e.visto; } set visible(v) { this.e.visto = v; } get position() { return this.e.pos; } }
for (const k of ['rotation', 'scale', 'quaternion', 'matrixWorld', 'children', 'parent', 'matrix']) Object.defineProperty(Raiz.prototype, k, { get() { return this.e.corpo().root[k]; } });
for (const k of ['add', 'remove', 'getWorldPosition', 'getWorldDirection', 'getWorldQuaternion', 'localToWorld', 'worldToLocal', 'updateMatrixWorld', 'updateWorldMatrix', 'traverse']) Raiz.prototype[k] = function (...a) { return this.e.corpo().root[k](...a); };
class Leve { constructor(e) { this.e = e; this.root = new Raiz(e); } get rag() { return null; } get acao() { return null; } get aErguer() { return false; } get look() { return this.e.look; } get variant() { return this.e.v; } get basin() { return !!this.e.cesto; } set basin(v) { this.e.corpo().basin = v; } get ph() { return this.e.ph; } set ph(v) { this.e.ph = v; } }
for (const k of ['a', 'bones', 'mesh', 'meshes', 'skel', 'J', 'hy', 'load', 'kind', 'game', 'lodk', 'ragStill', 'ragT', 'maos', 'punho', 'extra', 'pausa', 'f']) Object.defineProperty(Leve.prototype, k, { get() { return this.e.corpo()[k]; }, set(v) { this.e.corpo()[k] = v; } });
for (const k of ['pose', 'carry', 'rest', 'detail', 'ragdoll', 'syncRagdoll', 'endRagdoll', 'head', 'hand', 'toca', 'golpe', 'para', 'reage', 'amortece', 'segura', 'avanca', 'levanta', 'limpa', 'fecha']) Leve.prototype[k] = function (...a) { return this.e.corpo()[k](...a); };
Leve.prototype.dispose = function () { };

export class Peao {
  constructor(m, look, v, escala, pos) { this.pos = pos; this.inicia(m, look, v, escala); }
  // Serve também para dar juízo a um peão feito à mão por outro ficheiro (um motoqueiro que caiu, por exemplo)
  inicia(m, look, v, escala) {
    this.m = m; this.look = look; this.v = v; this.escala = escala; this.leve = new Leve(this); this._b ??= null; this.usado = -9; this.visto = true; this.sem = Math.random(); this.f = new Float32Array(REG);
    this.yaw ??= 0; this.L ??= null; this.s ??= 0; this.dir ??= 1; this.sp ??= 0; this.base ??= 1.3; this.st ??= 'idle'; this.t ??= 0; this.off ??= 0; this.body ??= null; this.ped = true; this.lod = 0;
    this.o = this.od = this.off; this.ac = Math.random() * 0.1; this.tp = Math.random() * 0.3; this.ty = 0; this.chaoY = this.pos.y; this.tr = 0; this.bate = false; this.vira = 0; this.rodeio = 0; this.ry = 0; this.tapado = 0; this.pressa = 1; this.dc = 50; this.lf = Math.random() * 0.05; this.gira = 0;
    this.ph = Math.random() * 6; this.amp = 0; this.run = 0; this.pk = 0; this.pq = 0; this.pw = 0; this.pt = 0; this.pi = Math.random() * 50; this.mao = null; this.chapeu = 0; this.cruz = null; this.lider = null; this.roda = null; this.fita = null; this.ult = null; this.medo = 0;
    const c = this.c = ficha(look, v); this.mulher = c ? c.sexo === 1 : /^(zunga|mama)/.test(look); this.cesto = c?.cesto || null; const f = this.f; f[4] = escala; if (c) { f[5] = c.sexo; f[6] = c.manga; f[7] = c.bainha; f[8] = c.k[0]; f[9] = c.k[1]; f[10] = c.k[2]; f[11] = c.k[3]; f[29] = c.saia; f[30] = CESTO[c.cesto] || 0; } return this;
  }
  get b() { return this._b || this.leve; }
  set b(c) { this._b = c; }
  corpo() { return this._b || this.m.encarna(this, true); }
  // Pose por uns segundos (POSE em poses.js); mao: o que segura entretanto
  gesto(k, seg = 3, mao = null) { this.pq = k; this.pt = seg; this.mao = mao; }
  larga() { this.pq = 0; this.pt = 0; this.mao = null; }
}
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
