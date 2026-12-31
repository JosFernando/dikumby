// As motas nas provas do autódromo: quem corre de mota senta-se nela a sério, deita-a nas curvas e usa capacete.
import { DuasRodas, S_MOTAS, poeCapacete, tiraCapacete } from '../veiculos/duasrodas.js';
import { modeloMota } from '../veiculos/modmotas.js';
import { Body, LOOKS, lookDe } from '../people.js';
import { escreve, faz } from '../perfil/aspecto.js';
import { corPerto } from '../perfil/antigas.js';
import { clamp, lerp, smooth } from '../util.js';
import { Piloto } from './piloto.js';
const { atan, sin, sqrt, tan, min, sign, abs } = Math;

export const eMota = k => k === 'mota' || k === 'rapida', formaMota = k => modeloMota(k).longe, S_MOTA = S_MOTAS;
// Até que ponto uma mota se agarra de lado, em raiz (como pegaDe dos carros)
export const pegaMota = S => sqrt(min(tan(S.inc), 1.02 * S.mu) * 0.9);

export class PilotoMota extends Piloto {
  agarra(S) { return pegaMota(S); }
  // Devagar vira-se o guiador; depressa deita-se a mota tanto quanto a curva pede
  vira(al, L, sp) {
    const v = this.v, S = v.S, wb = S.eixo[0] - S.eixo[1], k = 2 * sin(clamp(al, -1.4, 1.4)) / L, r = smooth(1.6, 6.5, sp), im = min(S.inc, atan(S.mu * 1.02)), a = atan(k * wb) / 0.62, b = atan(k * sp * sp / 9.81) / im; if (abs(al) > 1.7) return sign(al);
    return clamp(lerp(a, b, r) - clamp((v.body.angvel().y - k * sp) * 0.1, -0.35, 0.35), -1, 1);
  }
}
const CORES = ['#c8321f', '#1c5fae', '#e6b325', '#0f8f7a', '#7a2ea0', '#e07a1a', '#2b2b2f'];
// A mesma pessoa vestida para a mota: fato inteiro da cor dela, botas e o cabelo apertado, para o capacete servir
const fato = (r, L = LOOKS[r.look[0]]) => { if (!L?.a) return r.look; const c = corPerto(r.cor); return [lookDe(escreve({ ...L.a, ...L.v?.[r.look[1]], ...faz({ cima: 'macaco', baixo: 'macacob', pes: 'botim', cabelo: 'rapado' }), cimaC: c, baixoC: c, cimaP: 0, baixoP: 0, chapeu: 0, mochila: 0, brincos: 0, colar: 0, oculos: 0 })), 0]; };
// A mota de um rival, com ele em cima. Devolve o veículo; ao tirá-lo desaparecem os dois
export function mota(g, tipo, r, i, p, yaw) {
  const v = new DuasRodas(g, tipo, p, yaw, r.cor || CORES[i % CORES.length]), [look, vr] = fato(r), b = new Body(g, look, 1, vr), desenha = v.render, sem = v.larga; poeCapacete(g, b, r.cor || '#e9e4d8'); let lod = 0;
  v.render = function (a, dt) { desenha.call(this, a, dt); if (!b.root) return; const longe = this.dCam; b.root.visible = longe < 170; if (!b.root.visible) return; lod += dt; if (longe < 45 || lod > 0.07) { this.senta(b, lod, false); lod = 0; } else { b.root.position.set(...this.assento).applyQuaternion(this.rq).add(this.rp); b.root.quaternion.copy(this.rq); } };
  v.larga = function () { sem?.call(this); tiraCapacete(b); b.dispose(); }; v.quem = b; return v;
}
