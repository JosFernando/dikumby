// Ir no banco de trás. A pessoa vai até à porta do lado do passeio, abre-a, senta-se e fecha; quem conduz é outra pessoa.
// Enquanto lá vai, v.leva é a viagem (mod/taxi.js) e v.leva.i o lugar; o carro continua a ser do trânsito.
import { carGeo, temGeo } from '../carbody.js';
import { Embarque, Passagem, foto, nomePorta, naPorta, anima, puxador, ladoDaPorta } from '../carros/embarque.js';
import { senta, lugar } from '../carros/sentado.js';
import { clamp } from '../util.js';
const { abs, min, max, PI } = Math, LUG = new Map();

// Lugar para quem apanha o carro: atrás, do lado do passeio, ao pé da porta. Num carro só com bancos à frente, ao lado de quem guia
export function lugarDe(v, s = -1, frente = false) {
  const id = v.kind + s + (frente ? 'f' : ''); let r = LUG.get(id); if (r !== undefined) return r; if (!temGeo(v.kind, 0)) return 1; const L = carGeo(v.kind, 0).userData.lug || [], P = !frente && v.S.portas?.[1], z0 = L[0]?.[2] ?? 0; let m = 1e9; r = 1;
  for (let k = 1; k < L.length; k++) { const [x, , z] = L[k], tras = z < z0 - 0.3, c = (P ? (tras ? abs(z - (P[0] + P[1]) / 2) * 1.1 : 8) : tras ? 8 : 0) + (x * s > 0.12 ? 0 : x * s > -0.12 ? 0.5 : 1.2); if (c < m) { m = c; r = k; } } LUG.set(id, r); return r;
}
export const atras = (v, i) => { const P = v.S.portas; return !!P?.[1] && (lugar(v, i)?.z ?? 0) < P[0][1] - 0.1; };
// Onde se fica de pé: ao lado da porta. A de correr abre para trás, entra-se pela ponta da frente
export const beira = (v, tras) => { const P = v.S.portas?.[tras ? 1 : 0]; return !P ? 0 : tras && v.S.candongo ? P[0] - 0.48 : P[1] - 0.13; };

// Senta o jogador no lugar i do carro v, na viagem W
export function aBordo(p, v, W, i) {
  const g = p.game, A = v.asp, L = lugar(v, i); p.dropCable?.(); p.largaCoisa?.(); p.danca = false; p.emb = null; if (A?.gente) A.gente = A.gente.filter(o => o[0] !== i); W.i = i; W.olhos = L && [L.x * 0.9, L.y + min(0.67, L.alto - 0.14), L.z + 0.16]; v.leva = W; p.car = v; p.body = null; g.audio.porta?.('carroFecha'); p.cam.idle = max(p.cam.idle, 1.7); p.b.root.visible = senta(p.b, v, i, 1 / 60); W.sentou();
}

// F ao pé do carro que veio buscar-nos
export class Passageiro extends Embarque {
  constructor(p, v, W) {
    super(p, v, 'entrar'); /* não é um roubo: ninguém é arrancado do volante */ this.f = 'vai'; this.W = W; const g = p.game; const fr = !!W.frente; let s = -1, i = lugarDe(v, s, fr), t = atras(v, i); this.z = beira(v, t) || lugar(v, i)?.z || 0; if (!v.S.candongo) { s = ladoDaPorta(g, v, -1, this.z); if (s > 0 && !fr) { i = lugarDe(v, s); t = atras(v, i); this.z = beira(v, t); } }
    this.s = s; this.i = i; this.tras = t; const n = nomePorta(s || -1, t); this.porta = v.asp?.tem?.(n) ? n : null;
  }
  chega(dt) { const { p, v } = this; p.vel.set(0, 0, 0); if (!anima(v) || !lugar(v, this.i)) return this.ja(); if (!this.porta || (v.asp.pecas.get(this.porta)?.a ?? 0) > 0.6) { this.muda('espera'); this.pose(dt); return; } this.muda('abre'); this.abre(dt); }
  abre(dt) {
    const { p, v, s, porta } = this, m = puxador(v, this.tras ? 1 : 0), a = v.asp.pecas.get(porta)?.a ?? 0, lado = s > 0 ? 'E' : 'D'; if ((!this.abriu && this.desiste()) || v.speed > 2) return this.larga(); this.encosta(dt, v.S.W / 2 + 0.5 + a * 0.1, this.z - a * 0.06, -PI / 2 + 0.12); naPorta(v, porta, s * m[0], m[1], m[2], this.H); p.b.segura(lado, this.H, 0.05); this.pose(dt); if (this.ft < 0.17) return;
    if (!this.abriu) { this.abriu = true; v.porta(porta, 9, 1); return; } if (a > 0.7 || this.ft > 0.8) { p.b.segura(lado, null); this.entra(); }
  }
  entra() {
    const { p, v, s, i, W } = this, b = p.b; b.segura('E', null); b.segura('D', null); b.para(0); const de = foto(b, v), L = lugar(v, i), corre = !!v.S.candongo; new Passagem(b, v, { s, de, porta: corre ? null : this.porta, k: this.tras ? 1 : 0, dur: (L.x * s < 0 ? 0.98 : 0.78) + (corre ? 0.12 : 0), dobra: clamp(0.55 + (1.42 - L.y - L.alto) * 1.1, 0.4, 0.95) }); aBordo(p, v, W, i);
  }
  ja() { const { p, v, W, i } = this; if (!v.removed) aBordo(p, v, W, i); }
}

// Descer: a porta abre-se, a pessoa sai para o passeio e o carro fica com quem o conduz
export function desce(p) {
  const v = p.car, W = v?.leva; if (!W) return; const g = p.game, S = v.S, i = W.i, L = lugar(v, i), b = p.b; if (!anima(v) || !L || !b.sent || b.sent.v !== v) { p.exit(); return; }
  const t = atras(v, i), z = beira(v, t) || L.z, s = S.candongo ? -1 : ladoDaPorta(g, v, L.x > 0.12 ? 1 : -1, z); if (!s) { p.exit(); return; } if (b.pas) b.pas = null; const de = foto(b, v), eF = b.sent.e, E = new Embarque(p, v, 'sai'), n = nomePorta(s, t), porta = v.asp.tem(n) ? n : null; E.s = s; E.porta = porta; if (porta && !S.candongo) v.porta(porta, 1.1, 1);
  p.passa = v; p.exit({ s, x: S.W / 2 + 0.6, z, yaw: s * 1.15 }); p.passa = null; new Passagem(b, v, { s, de, eF, dentro: false, porta: S.candongo ? null : porta, k: t ? 1 : 0, dur: L.x * s < 0 ? 1.02 : 0.82, dobra: clamp(0.5 + (1.42 - L.y - L.alto) * 1.1, 0.35, 0.9) }); p.emb = E;
}
