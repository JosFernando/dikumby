// Carros estacionados. Cada lugar tem sempre o mesmo carro (modelo, cor, matrícula) enquanto se anda por ali. Os mais próximos
// são carros completos, a dormir, em que se pode entrar; os outros só se desenham.
import * as THREE from 'three';
import { SPECS, coresDe } from './modelos.js';
import { PLACAS, N_PROPRIAS, placaUV } from './atlas.js';
import { Vehicle } from '../vehicle.js';
import { escolhe, bairro } from './mistura.js';
import { abertaPor, formaDe } from './capota.js';
import { Perto, hash2 } from '../util.js';
import { G } from '../physics.js';
const PERTO = { movel: 5, baixa: 8, media: 13, alta: 19, ultra: 27 }, LONGE = { movel: 14, baixa: 34, media: 60, alta: 90, ultra: 140 }, RAIO = { movel: 110, baixa: 150, media: 180, alta: 210, ultra: 240 };
const OCUP = { centro: 0.78, popular: 0.6, rico: 0.72, novo: 0.8, porto: 0.6, campo: 0.35, praia: 0.7 };

export class Vagas {
  constructor(T) {
    this.T = T; const g = this.g = T.game; this.lista = g.city.parking; this.idx = new Perto(60); this.lista.forEach((p, i) => this.idx.poe(i, p[0], p[2])); const q = g.qname; this.np = PERTO[q] || 13; this.nl = LONGE[q] || 60; this.r = RAIO[q] || 180; this.t = 0; this.perto = []; this.longe = []; this.info = new Map(); this.vaga = new Map();
  }
  // Um lugar com uma parede lá dentro nunca leva carro: a física atirava-o ao ar
  parede(p, y) { const f = this.g.phys, s = Math.sin(p[3]), c = Math.cos(p[3]); for (const b of [-1.7, 0, 1.7]) for (const l of [-0.7, 0.7]) { const h = f?.cast(p[0] + s * b + c * l, y + 0.9, p[2] + c * b - s * l, 0, 1, 0, 0.04, G.RAY_STATIC); if (h && (h.timeOfImpact ?? h.toi) < 1e-4) return true; } return false; }
  // O que está neste lugar: sai sempre o mesmo, até se ir embora do bairro
  dados(i) {
    let o = this.info.get(i); if (o !== undefined) return o; const g = this.g, p = this.lista[i], h = k => hash2(i * 13 + k, 977 + k * 31), b = bairro(p[0], p[2]), x = p[0], z = p[2]; o = null;
    if (h(1) < (OCUP[b] ?? 0.65)) { let t = escolhe(x, z, g.sky.hour, true, h(2)); if (SPECS[t].L > 6.2) t = 'furgao'; const S = SPECS[t], cs = coresDe(t), chao = g.city.ground(x, z), laje = p[1] > chao + 0.3, y = laje ? p[1] : chao; if (this.parede(p, y)) { this.info.set(i, null); this.vaga.set(i, Infinity); return null; } const s = Math.sin(p[3]), c = Math.cos(p[3]), pit = laje ? 0 : -Math.atan2(g.city.ground(x + s * 1.4, z + c * 1.4) - g.city.ground(x - s * 1.4, z - c * 1.4), 2.8) / 2, a = p[3] / 2 + (h(7) - 0.5) * 0.03, dl = (h(8) - 0.5) * 0.22, df = (h(9) - 0.5) * Math.max(0, 6.4 - S.L) * 0.5; o = { i, tipo: t, S, cor: cs[(h(3) * cs.length) | 0], placa: PLACAS[N_PROPRIAS + ((h(4) * (PLACAS.length - N_PROPRIAS)) | 0)], frase: (h(5) * 16) | 0, sujo: 0.15 + h(6) * 0.6, p: { x: x + c * dl + s * df, y, z: z - s * dl + c * df }, yaw: a * 2, q: { x: Math.sin(pit) * Math.cos(a), y: Math.sin(a) * Math.cos(pit), z: -Math.sin(pit) * Math.sin(a), w: Math.cos(a) * Math.cos(pit) } }; o.c = new THREE.Color(o.cor); o.pl = placaUV(o.placa, new THREE.Vector4()); }
    this.info.set(i, o); return o;
  }
  // Lugar vazio? E lugar guardado para um carro do jogador que ficou lá, mesmo quando ele anda longe
  livre(i) { const f = this.vaga.get(i); return f ? f !== Infinity : !this.dados(i); }
  reserva(x, z, sim) { for (const i of this.idx.em(x, z, 4)) { const p = this.lista[i]; if (Math.hypot(p[0] - x, p[2] - z) > 3) continue; if (!sim) { if (this.vaga.get(i) === Infinity) this.vaga.set(i, this.g.time + 90); continue; } const o = this.info.get(i); if (o?.v && !o.v.driver) { o.v.remove(); o.v = null; } this.T.parked.delete(i); this.info.delete(i); this.vaga.set(i, Infinity); } }
  // Quem levou o carro deixa o lugar vazio uns minutos
  levou(i) { this.vaga.set(i, this.g.time + 600); this.T.parked.delete(i); }
  update(dt) {
    this.t -= dt; if (this.t > 0) return; this.t = 0.3; const g = this.g, T = this.T, P = g.focus, dens = g.density ?? 1, D = this.D || (this.D = []); D.length = 0; let k = 0;
    // Os que já são carros a sério: saem se alguém os levou ou mexeu, voltam a desenho se ficaram para trás
    for (const [i, v] of T.parked) { const o = this.info.get(i); if (v.removed) this.levou(i); else if (o?.v === v && !v.driver && Math.hypot(v.pos.x - P.x, v.pos.z - P.z) > this.r) { v.remove(); T.parked.delete(i); o.v = null; } else if (v.driver || v.moved || v.dents || v.cable || v.towed || !o || Math.hypot(v.pos.x - o.p.x, v.pos.z - o.p.z) > 0.8) { this.levou(i); if (!v.driver) v.abandoned = true; } }
    for (const o of this.perto) if (o.v && T.parked.get(o.i) !== o.v) { if (!this.vaga.has(o.i)) this.levou(o.i); o.v = null; }
    const nl = Math.round((this.nl + this.np) * Math.min(1, 0.25 + dens)); for (const i of this.idx.em(P.x, P.z, this.r)) { const p = this.lista[i], d = Math.hypot(p[0] - P.x, p[2] - P.z); if (d > this.r) continue; const f = this.vaga.get(i); if (f) { if (g.time < f || d < 90) continue; this.vaga.delete(i); this.info.delete(i); } const o = this.dados(i); if (!o) continue; o.d = d - (o.v ? 5 : 0); D.push(o); }
    D.sort((a, b) => a.d - b.d); this.perto.length = this.longe.length = 0; let novos = 0; for (const o of D) {
      if (k >= nl) { if (o.v) { o.v.remove(); T.parked.delete(o.i); o.v = null; } continue; } if (o.v) { if (k < this.np + 2 && o.d < 74) { k++; this.perto.push(o); continue; } o.v.remove(); T.parked.delete(o.i); o.v = null; } else if (!T.clear(o.p.x, o.p.z, 3.6)) continue; k++;
      if (k <= this.np && o.d < 60 && novos < (this.quente ? 2 : 4)) { novos++; const v = o.v = new Vehicle(g, o.tipo, o.cor, new THREE.Vector3(o.p.x, o.p.y + 0.02, o.p.z), o.yaw, { matricula: o.placa, frase: o.frase, dirt: o.sujo, capota: abertaPor(o.S, o.placa, g.sky, true) }); v.body.setRotation(o.q, true); v.quat.set(o.q.x, o.q.y, o.q.z, o.q.w); v.pq.copy(v.quat); v.rq.copy(v.quat); v.mesh.quaternion.copy(v.quat); v.ctl.hand = 1; v.temAlarme = !o.S.velho && hash2(o.i, 4021) < 0.4; T.parked.set(o.i, v); this.perto.push(o); } else this.longe.push(o);
    }
    this.quente = true; if (this.info.size > 900) for (const [i, o] of this.info) if (!o || (!o.v && o.d > this.r)) { const p = this.lista[i]; if (Math.hypot(p[0] - P.x, p[2] - P.z) > this.r + 60) this.info.delete(i); }
  }
  // Há carro estacionado neste corredor? (x, z) início, (fx, fz) direcção, L comprimento, m meia largura
  ocupa(x, z, fx, fz, L, m) { for (const o of this.longe) { const dx = o.p.x - x, dz = o.p.z - z, a = dx * fx + dz * fz; if (a > -2.6 && a < L + 2.6 && Math.abs(dx * fz - dz * fx) < m + o.S.W / 2) return true; } return false; }
  desenha(longe) { for (const o of this.longe) longe.poe(formaDe(o.tipo, o.S, o.placa, this.g.sky, true), o.p, o.q, o.c, o.pl); }
}
