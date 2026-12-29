// Corrida relâmpago: aparece uma meta algures na cidade e corre toda a gente para lá, da maneira que puder: a pé, de mota, de candongueiro,
// por atalhos. Passado o tempo de uma manga aparece outra meta, a partir da anterior. Onde fica cada uma é uma conta igual para todos; aos
// outros manda-se só a que segundo se chegou.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { acaso } from '../comum.js';
import { SEA } from '../mapa.js';
import { clamp, fmtKz } from '../util.js';
import { Base, chapa, meioDaRua } from './base.js';
import { conta, longe } from './macos.js';

const { hypot, floor, round, max, min, atan2 } = Math, PONTOS = [5, 3, 2], PARTE = [1, 0.6, 0.4], CHEGAR = 3;

export class Meta extends Base {
  constructor(M, e, o) { super(M, e, o); this.n = clamp(e.q, 1, 12); this.D = (e.t1 - e.t0) / this.n / 1000; this.k = -1; this.t = 0; this.pos = 0; this.movel = true; this.it = this.prepara(); }
  // A primeira meta sai do sítio marcado; cada uma das outras, da anterior: entre 260 e 640 metros, numa rua a sério, e nunca duas seguidas no mesmo lado
  *prepara() {
    const g = this.g, c = g.city, E = c.edges, A = g.traffic.roads.nearestEdge(this.e.x, this.e.z), P = this.P = [{ x: A.x, z: A.z, y: c.ground(A.x, A.z), dx: 0, dz: 1, hw: A.e.hw }]; for (let k = 0; k < this.n; k++) {
      let b = null, m = 1e9; const u = P[k]; for (let j = 0; j < 260 && m > 0; j++) { const q = E[floor(acaso(this.h, k * 300 + j) * E.length)], p = q.dirt && j < 120 ? null : meioDaRua(c, q); if (!p || q.len < 26 || p.y < SEA + 1.4) continue; const d = hypot(p.x - u.x, p.z - u.z), f = max(0, 260 - d, d - 640) + max(0, hypot(p.x - this.e.x, p.z - this.e.z) - 1150) + (P.some(o => hypot(o.x - p.x, o.z - p.z) < 150) ? 200 : 0) + (c.sagrado?.(p.x, p.z, 26) ? 400 : 0); if (f < m) { m = f; b = p; } if (j % 60 === 59) yield; } P.push(b || u); yield;
    } this.q = { ...P[0] }; this.M.marcaJ();
  }
  get alvo() { return this.P[this.k + 1]; }
  // Aonde levar quem quer entrar: à meta de antes, que é de onde partem os outros
  get chega() { return this.P && this.k >= 0 ? this.P[this.k] : null; }
  entra() { this.dentro = true; this.rota(); }
  rota() { const g = this.g, A = this.k >= 0 && this.alvo; if (!A || g.missions.run || g.n.act) return; g.setRoute(A.x, A.z); this.pus = true; }
  larga() { if (this.pus && !this.g.missions.run) this.g.setRoute(); this.pus = false; }
  troca(k) {
    const g = this.g; this.larga(); this.k = k; this.t = 0; this.pos = 0; this.longe = false; const A = this.alvo; Object.assign(this.q, A); this.arco(A); const m = g.marcas.get('evento'); if (m) { m.x = A.x; m.z = A.z; } if (this.dentro) { this.rota(); if (this.solto) { g.hud.big?.(k ? 'Nova meta!' : 'Corre!', 'alto'); g.audio.tone?.(880, 880, 0.35, 0.2, 'square'); } } this.M.manda();
  }
  // Dois postes aos quadrados, uma fita por cima e uma luz que se vê de longe
  arco(A) {
    this.some(); const g = this.g, b = new GB(), o = col('#f0652f'), w = col('#f7f1e3'), p = col('#17130f'), W = A.hw + 1; for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) b.cbox(s * W, 0.3 + i * 0.6, 0, 0.34, 0.6, 0.34, i % 2 ? w : o); b.cbox(s * W, 0.08, 0, 0.8, 0.24, 0.8, p); }
    const n = max(8, round(2 * W / 0.7)), t = 2 * W / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = -W + (i + 0.5) * t, c = (i + j) % 2 ? w : p; b.cbox(x, 5.1 + j * 0.5, 0, t, 0.5, 0.12, c); if (Math.abs(x) < A.hw) b.top(x - t / 2, -0.6 + j * 0.6, x + t / 2, j * 0.6, 0.045, c); }
    const m = this.m = new THREE.Mesh(b.build(), g.M.prop); m.position.set(A.x, A.y, A.z); m.rotation.y = atan2(A.dx, A.dz); m.castShadow = true; g.scene.add(m); this.l = this.luz('#ffb52e', A.x, A.y + 0.05, A.z, 3.4, 34);
  }
  some() { if (this.m) { this.m.removeFromParent(); this.m.geometry.dispose(); this.m = null; } this.l = this.apaga(this.l); }
  update() {
    const g = this.g, n = g.n; if (this.it) { const t = performance.now(); let r; do r = this.it.next(); while (!r.done && performance.now() - t < 2.5); if (r.done) this.it = null; return; } const s = this.seg; if (s < 0) return; const k = min(this.n - 1, floor(s / this.D)); if (k !== this.k) this.troca(k);
    const f = s - k * this.D, A = this.alvo, P = this.onde, d = this.d = hypot(A.x - P.x, A.z - P.z); if (d > 55) this.longe = true; if (this.l) this.l.visible = d > 9; if (this.t || !this.solto) return;
    if (d < A.hw + 3.2 && Math.abs(P.y - A.y) < 7 && this.longe && f > CHEGAR) return this.chegou(f); if (!this.dentro && f < 16 && d < 800 && !g.missions.run && !n.act && n.livre({ carro: true, sala: false }) && n.accao('meta', 'Entrar na corrida relâmpago', { tecla: 'G', d: 0.7 })) this.entra();
  }
  // A que horas cheguei; o lugar conta-se passado um segundo, para dar tempo a que cheguem as horas dos outros
  chegou(f) {
    const g = this.g, k = this.k; this.t = max(1, round(f * 10)); this.dentro = true; this.larga(); this.M.manda(); this.confete(this.onde); g.audio.success?.(); g.n.daqui(1.1, () => {
      if (this.fora) return; const eu = chapa(g.rede.eu), O = this.outros().filter(a => a.ev[1] === k + 1 && a.ev[2] > 0), p = O.filter(a => a.ev[2] < this.t || (a.ev[2] === this.t && chapa(a.id) < eu)).length, u = this.P[k], A = this.P[k + 1], justo = hypot(A.x - u.x, A.z - u.z), so = !this.outros().length;
      /* sem mais ninguém conta o relógio: a quinze metros por segundo é a paga toda */ const r = so ? (f < justo / 13 + 6 ? 1 : f < justo / 8 + 10 ? 0.6 : 0.35) : PARTE[p] ?? 0.25, kz = round(g.n.ganho(this.e.kz * r) / 50) * 50; if (this.k === k) this.pos = p + 1; this.s += PONTOS[p] || 1; g.n.recebe(kz, so ? `Chegaste em ${round(f)} s` : `${p + 1}.º a chegar`); this.M.manda();
    });
  }
  get estado() { return [this.k + 1, this.t, this.s]; }
  get resta() { return this.k < 0 ? this.e.t1 : this.e.t0 + (this.k + 1) * this.D * 1000; }
  get curto() { return this.dentro && !this.t && this.k >= 0 ? longe(this.d || 0) : ''; }
  sub(d) { if (!this.P || this.k < 0) return 'A marcar a meta'; const v = `${this.k + 1} de ${this.n}`; if (this.t) return `${this.pos ? this.pos + '.º a chegar' : 'Chegaste'} · ${this.k + 1 < this.n ? 'já vem outra' : 'era a última'}`; return `Meta ${v} · ${longe(this.d ?? d)}`; }
  get txt() { return `Aparece uma meta na cidade e ganha quem lá chegar primeiro, a pé, de mota ou de carro. ${this.n > 1 ? `São ${this.n} metas, uma a cada ${conta(this.D * 1000)} min. ` : ''}O primeiro leva ${fmtKz(this.e.kz)}, os outros um bocado.`; }
  nota(s) { return `${s} ${s === 1 ? 'ponto' : 'pontos'}`; }
  tira() { this.fora = true; this.larga(); this.some(); }
}
