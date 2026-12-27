// Alguém que anda connosco: a pé ao nosso lado (de mão dada, quando se namora), no banco do lado quando entramos num carro, à
// porta à nossa espera quando entramos numa casa. Serve aos encontros, à família e a quem se chama para vir dar uma volta.
import * as THREE from 'three';
import { G as FG } from '../physics.js';
const { hypot, sin, cos, abs, min, max, atan2, PI } = Math, SEMPRE = 1e9, V = () => new THREE.Vector3();

// Nada encostado num raio r: postes, bancos, bancas, cenas da rua (obs), paredes e troncos (raios à volta)
export function vago(g, x, z, r = 0.8, y = g.city.ground(x, z)) {
  for (const o of g.peds.z?.obs?.em(x, z, r + 1.4, []) || []) if (abs(o.x - x) < o.hx + r && abs(o.z - z) < o.hz + r) return false; for (let k = 0; k < 8; k++) if (g.phys.cast(x, y + 0.9, z, sin(k * PI / 4), 0, cos(k * PI / 4), r, FG.RAY_STATIC)) return false; return true;
}
// Um sítio no passeio, à beira de uma rua, perto de (x, z): { x, z, y, yaw (para a rua), ux, uz (sentido da faixa deste lado) }
const VOLTAS = [[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16], [30, 30], [-30, -30], [30, -30], [-30, 30], [55, 0], [-55, 0], [0, 55], [0, -55]];
export function berma(g, x, z) {
  const T = g.traffic, R = T.roads, N = g.city.nodes; for (const [dx, dz] of VOLTAS) {
    const E = R.nearestEdge(x + dx, z + dz); if (!E || E.d > 70 || E.e.dead || E.e.ln > 2) continue; const l = hypot(E.dx, E.dz) || 1, vx = E.dx / l, vz = E.dz / l; for (const s of [1, -1]) for (const k of [0, 5, -5, 11, -11]) {
      const ux = vx * s, uz = vz * s, rx = -uz, rz = ux, X = E.x + rx * (E.e.hw + 0.95) + ux * k, Z = E.z + rz * (E.e.hw + 0.95) + uz * k; if ([E.e.a, E.e.b].some(i => hypot(N[i].x - X, N[i].z - Z) < N[i].r + 9)) continue; const y = g.city.ground(X, Z); if (abs(y - g.city.ground(X - rx * 2.4, Z - rz * 2.4)) > 0.5 || !vago(g, X, Z, 0.55, y) || T.encostado?.(X - ux * 3, Z - uz * 3, ux, uz, 6, 1.4)) continue;
      return { x: X, z: Z, y, yaw: atan2(-rx, -rz), ux, uz, e: E.e };
    }
  } return null;
}

export class AoLado {
  // C: Companhia (veiculos/companhia.js). e: a pessoa, já na rua. o: { maos(): de mão dada?, diz(chave, quem), sentou(k), desceu(e), perdeu(porque) }
  constructor(g, C, e, o = {}) { this.g = g; this.C = C; this.o = o; this.k = null; this.t = 0; this.so = 0; this.para = 0; this.lado = 1; this.w = 0; this.P = V(); this.lid = { pos: g.player.pos, yaw: g.player.yaw, sp: 0, st: 'walk', fita: false }; this.prende(e); }
  // Onde está: na rua, a caminho do carro ou já lá dentro
  get pos() { const k = this.k; return k ? (k.e ? k.e.pos : k.v.pos) : this.e?.pos || this.g.player.pos; }
  // A quem se põe um balão por cima
  get quem() { const k = this.k; return k ? k.e || { pos: k.v.pos } : this.e; }
  get noCarro() { return this.k?.st === 'dentro' ? this.k.v : null; }
  prende(e) { const D = this.g.peds; if (e.roda) D.sai(e); e.ia = e.vai = e.olhar = e.cruz = e.fita = e.aposPose = null; e.keep = e.meu = e.intocavel = true; e.friend = e.face = false; e.larga(); e.st = 'idle'; e.t = 0; e.wt = SEMPRE; e.lider = this.lid; this.e = e; this.so = 0; return e; }
  // Fica onde está, virada para p (ou para nós), até se dizer o contrário
  fica(p = null) { this.quieta = p || this.g.player.pos; const e = this.e; if (e) { e.lider = null; e.fita = this.quieta; } }
  segue() { this.quieta = null; const e = this.e; if (e && !e.gone) { e.fita = null; e.lider = this.lid; } }
  solta() { this.maos(false); const e = this.e; this.e = null; this.fim = true; if (e && !e.gone) { e.intocavel = e.meu = false; this.C.solta(e); } return e; }
  // Sai já do carro, se lá estiver, e devolve a pessoa a quem a quiser
  tira(f) { this.fim = true; this.maos(false); const k = this.k; this.k = null; if (k) this.C.desce(k, { fim: f }); else { const e = this.e; this.e = null; f?.(e); } }
  perde(porque) { if (this.fim) return; this.maos(false); this.fim = true; const e = this.e; this.o.perdeu?.(porque, e); }

  sobe(v) {
    const e = this.e; this.maos(false); e.lider = null; const k = this.C.vem(e, v, (q, porque) => { if (this.fim) return; if (q) { this.e = null; this.so = 0; this.o.sentou?.(q); } else { this.k = null; if (e.gone) this.perde('sumiu'); else if (e.st === 'idle' || e.st === 'walk') this.prende(e); if (porque === 'longe') this.o.diz?.('espera', this.quem); } }, { max: 30, longe: 60, saiu: (q, porque) => { if (this.fim) return; this.k = null; if (!q || q.gone) return this.perde('sumiu'); this.prende(q); if (porque === 'rebentou') this.perde('susto'); } });
    if (k) this.k = k; return !!k;
  }
  desce() { const k = this.k; if (!k || this.desc) return; this.desc = true; const e = this.C.desce(k, { fim: q => { this.desc = false; if (this.fim) return; this.k = null; if (!q || q.gone) return this.perde('sumiu'); this.prende(q); this.o.desceu?.(q); } }); this.k = null; if (e) { this.e = e; e.intocavel = true; } }

  update(dt) {
    if (this.fim) return; const g = this.g, J = g.player, n = g.n, v = J.car, k = this.k; this.t += dt; if (this.desc) return;
    if (k) { if (k.st === 'dentro' || k.st === 'entra') { if (v !== k.v && J.st === 'foot' && !J.emb && k.v.speed < 1.2) this.desce(); return; } if (v !== k.v) { k.max = 0; k.t = 1; } return; }
    const e = this.e; if (!e || e.gone) return this.perde('sumiu'); if (e.st === 'rag' || e.st === 'ergue') { this.maos(false); return; } if (e.st === 'flee' || e.st === 'cower') { if ((this.susto = (this.susto || 0) + dt) > 4) this.prende(e); return; } this.susto = 0; const d = hypot(e.pos.x - J.pos.x, e.pos.z - J.pos.z); this.d = d; if (n.m.gente.conv.com === e || e.ia) { this.maos(false); return; }
    // Num carro onde cabe, vem sentar-se; numa mota, num barco ou no carro de outra pessoa, fica a ver
    if (v) { this.maos(false); if (!v.remoto && !v.leva && v.driver === 'player' && d < 60 && this.C.livre(v) && this.sobe(v)) { if (d > 6 && !this.quieta) this.o.diz?.('espera', this.quem); return; } e.lider = null; e.fita = v.pos; if (!this.sem) { this.sem = 1; if (d < 30) this.o.diz?.('sem', e); } this.so += d > 45 ? dt : 0; if (this.so > 20) this.perde('deixou'); return; } this.sem = 0;
    if (n.dentro || J.swim) { this.maos(false); e.lider = null; e.fita = n.dentro ? null : J.pos; return; } if (this.quieta) { e.lider = null; e.fita = this.quieta; if (d > 55 && (this.so += dt) > 25) this.perde('deixou'); return; }
    // A pé: ao lado; quando paramos, vira-se para nós
    const sp = J.speed || 0; this.para = sp < 0.25 ? this.para + dt : 0; const L = this.lid; L.yaw = J.yaw; L.sp = sp; L.fita = this.para > 1.1; const dado = !!this.o.maos?.(); e.lado = this.lado * (dado ? 0.6 : 0.92); e.face = false; e.fita = null; e.lider = L; if (e.st !== 'idle') { e.st = 'idle'; } e.wt = SEMPRE;
    if (d > 26) { this.so += dt; if (d > 90 || this.so > 6 && !g.traffic.visible(e.pos.x, e.pos.y + 0.9, e.pos.z)) { const a = J.yaw + Math.PI, x = J.pos.x + sin(a) * 3.2, z = J.pos.z + cos(a) * 3.2; e.pos.set(x, g.city.ground(x, z), z); this.so = 0; } } else this.so = 0;
    this.maos(dado && d < 1.15 && sp < 4 && !e.pq && J.st === 'foot' && !J.guia && !J.emb && !n.falando && !n.act && !J.arma, dt);
  }
  // As duas mãos no mesmo ponto, entre os dois, à altura da anca
  maos(on, dt = 0.03) {
    const J = this.g.player, b = J.b, q = this.e?._b, l = this.lado > 0; this.w = min(1, max(0, this.w + (on ? dt * 3 : -1))); if (!on || !q || q.rag || b.rag) { if (this.dada) { this.dada = false; b.segura(l ? 'E' : 'D', null); this.db?.segura?.(l ? 'D' : 'E', null); this.db = null; } return; }
    const e = this.e, s = sin(J.yaw), c = cos(J.yaw), P = this.P, sp = J.speed || 0; P.set((J.pos.x + e.pos.x) / 2 + s * (0.05 + sp * dt), (J.pos.y + e.pos.y) / 2 + 0.8 + sin(this.t * (2 + sp * 2)) * 0.012 * sp, (J.pos.z + e.pos.z) / 2 + c * (0.05 + sp * dt)); this.dada = true; this.db = q; b.segura(l ? 'E' : 'D', P, 0.04); q.segura(l ? 'D' : 'E', P, 0.04);
  }
}
