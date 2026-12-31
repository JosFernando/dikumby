// A prancha de outro jogador. Pela rede só chega o que ele está a fazer (com a prancha debaixo do braço, a remar, sentado à espera, de pé
// ou caído à água); as ondas são de cada um, por isso aqui a prancha assenta no mar que se vê deste lado.
import * as THREE from 'three';
import { waveHeight } from '../water.js';
import { clamp, damp } from '../util.js';
import { Sessao } from './sessao.js';
import { prancha } from './prancha.js';

const P = Sessao.prototype;
export class Colega {
  constructor(g, cor, risca) { this.g = g; this.pr = prancha(g, cor, risca); g.scene.add(this.pr); this.up = new THREE.Vector3(0, 1, 0); this.st = 'leva'; this.t = 0; this.V = this.b = this.sent = this.pe = this.inc = this.desce = 0; this.lado = this.k = 1; this.onda = null; this.tp = true; }
  alt(x, z) { return waveHeight(x, z, this.g.time); }
  // a: o amigo, B: o corpo dele já na posição e com o passo do costume, s: [que faz, lado, cor, inclinação]
  passo(a, B, dt, s) {
    const que = s[0]; this.pr.visible = B.root.visible; if (que === 0) { this.st = 'leva'; this.tp = true; return this.debaixoDoBraco(B); }
    this.inc = damp(this.inc, clamp(+s[3] || 0, -4, 4) * 0.18, 7, dt); this.lado = s[1] ? 1 : -1; this.pe = damp(this.pe, que === 3 ? 1 : 0, 9, dt); this.sent = damp(this.sent, que === 2 ? 1 : 0, 4, dt); this.V = que === 3 ? 5 : 0; if (a.sp > 0.4) this.b += dt * (1.2 + Math.min(a.sp, 4) * 1.35);
    const x = a.pos.x + (que === 4 ? 0.9 : 0), z = a.pos.z; this.assenta(x, z, a.yaw, 0.7, this.inc, dt); this.poePrancha(); if (que === 4) { this.st = 'nada'; return; } this.st = this.pe > 0.01 ? 'abranda' : 'rema'; this.desce = 1 - this.pe; this.corpo(B);
  }
  tira() { this.pr.removeFromParent(); this.pr.geometry.dispose(); }
}
for (const k of ['assenta', 'poePrancha', 'corpo', 'debaixoDoBraco']) Colega.prototype[k] = P[k];
