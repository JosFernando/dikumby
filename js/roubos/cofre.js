// Abrir o cofre do Banco da Baía, em jogo: o berbequim (devagar e calado, encrava uma vez) ou a carga (num instante, e a polícia ouve).
// Tudo inventado e sem pormenor nenhum: segundos a contar, uma broca a rodar e uma luz a piscar.
import * as THREE from 'three';
import { berbequim, carga } from './pecas.js';
import { monta } from './cenas.js';
const { max, ceil, hypot, sin } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const FURO = 26, PAVIO = 5.5, OUVE = 45, PERTO = 2.7;
const SITIO = { fura: [2.12, 1.12, -4.98], cola: [2.1, 1.2, -4.98] };
export class Cofre {
  // R: o assalto (js/bancos/assalto.js), com b (o banco), w() e t (segundos até a polícia chegar)
  constructor(m, R) { this.m = m; this.R = R; this.g = m.g; this.n = m.n; this.M = m.n.m.roubos; this.e = ''; this.t = 0; this.encravou = 0; m.noFim(() => this.limpa()); }
  limpa() { this.o?.removeFromParent(); this.o = null; }
  tem(id) { return !!this.M?.tem(id); }
  get fechado() { return !this.R.b.vA; }
  // Ainda se pode começar? E há com quê?
  get livre() { return this.fechado && !this.e; } get da() { return this.tem('berbequim') || this.tem('carga'); }
  // Quem larga a meio fica com a ferramenta na mão: volta tudo ao princípio
  poe(tipo, o, onde, fim) { const q = this.R.w(...onde), de = this.de; if (!de) o.visible = false; this.g.scene.add(this.o = o); this.e = 'poe'; monta(this.M, { tipo, peca: o, de, alvo: q, pe: { x: q.x, z: q.z + 0.64 }, yaw: Math.PI, encosta: () => { if (tipo === 'berbequim') this.morde = 1; else o.luz.visible = true; } }, ok => { this.morde = 0; if (this.o !== o) return; if (ok) fim(); else { this.limpa(); this.e = ''; } }); }
  fura() { this.poe('berbequim', this.peca || berbequim(this.g), SITIO.fura, () => { this.e = 'fura'; this.t = FURO; }); }
  cola() { this.poe('carga', carga(this.g), SITIO.cola, () => { this.M.gasta('carga'); this.e = 'pavio'; this.t = PAVIO; this.bip = 0; }); }
  solta() { const o = this.o, q = this.R.w(...SITIO.fura); this.e = 'poe'; monta(this.M, { tipo: 'berbequim', solta: true, peca: o, alvo: q, pe: { x: q.x, z: q.z + 0.64 }, yaw: Math.PI }, ok => { if (this.o === o) { o.position.copy(q); o.rotation.z = 0; this.e = ok ? 'fura' : 'presa'; } }); }
  abre(ja) { const b = this.R.b, q = this.R.w(1.5, 1.2, -5.2); this.e = 'feito'; b.cofre(true); if (ja) b.vk = 0.45; this.g.audio.porta?.('ferro', q.x, q.y, q.z); }
  anda(dt) {
    const g = this.g, o = this.o, q = o?.position; if (this.e === 'fura' || this.morde && o) {
      if (this.e === 'fura') this.t -= dt; o.broca.rotation.z += dt * 38; o.position.x += sin(g.time * 90) * 0.0006; g.audio.fundo?.('a_rebarba', 0.16, 0.25, 1.5); if ((this.fa = (this.fa || 0) - dt) < 0) { this.fa = 0.16; g.fx.sparks({ x: q.x, y: q.y, z: q.z + 0.05 }, 1, { x: 0, z: 1 }); }
      if (this.e !== 'fura') return; if (!this.encravou && this.t < FURO * 0.45) { this.encravou = 1; this.e = 'presa'; g.audio.golpe?.('chapa', 0.5, q.x, q.y, q.z); g.fx.sparks({ x: q.x, y: q.y, z: q.z + 0.06 }, 8, { x: 0, z: 2 }); this.m.junto(this.m.fala(this.n.nome(), 'Xé, a broca encravou!')); } else if (this.t <= 0) { this.limpa(); this.abre(); this.m.junto(this.m.fala(this.n.nome(), this.cedeu || 'Já cedeu! O berbequim vem comigo.')); }
    } else if (this.e === 'pavio') {
      this.t -= dt; if ((this.bip -= dt) < 0) { this.bip = max(0.09, this.t * 0.11); this.pisca = !this.pisca; g.audio.tone?.(1500, 1500, 0.05, 0.07, 'square'); } o.luz.visible = !!this.pisca; if (this.t <= 0) this.rebenta();
    }
  }
  rebenta() {
    const g = this.g, p = g.player, q = this.o.position.clone(), d = hypot(p.pos.x - q.x, p.pos.z - q.z); this.limpa(); g.fx.explosion({ x: q.x, y: q.y - 0.9, z: q.z + 0.4 }); g.fx.dust({ x: q.x, y: q.y - 0.9, z: q.z + 0.8 }, 18, [0.42, 0.4, 0.37], 1.6, 1.4); g.audio.boom?.(q.x, q.y, q.z); p.cam.shake = max(p.cam.shake || 0, d < 8 ? 0.7 : 0.35); this.abre(true); if (d < PERTO) p.hurt(46 * (1 - d / PERTO) + 14); const R = this.R; if (!R.fora) R.t = max(12, R.t - OUVE); this.m.junto(this.m.fala('Lá fora', 'Ouviram isto? Chamem a polícia!'));
  }
  // O que o objectivo diz enquanto se espera
  get texto() { return this.e === 'poe' ? 'Com as duas mãos, sem pressa' : this.e === 'pavio' ? 'Afasta-te do cofre!' : this.e === 'presa' ? 'A broca encravou. Volta ao cofre' : this.e === 'fura' ? 'O berbequim está a furar o cofre' : ''; }
  get segundos() { return this.e === 'fura' || this.e === 'pavio' ? ceil(this.t) : 0; }
}
