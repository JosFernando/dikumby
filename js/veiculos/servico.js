// O serviço de candongueiro, de paragem em paragem: quem espera acena na berma, sobe pela porta de correr e senta-se; no fim do caminho pede
// para ficar, desce pela mesma porta, paga e segue a vida dele. Só se carrega quando alguém pega ao serviço (missions.js).
import * as THREE from 'three';
import { POSE } from '../gente/poses.js';
import { guia } from '../gente/passos.js';
const { hypot, round, min, max, random, sign } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), JUNTO = 5.5;
const VAMOS = ['Mais velho, é já ali! Vamos.', 'Kota, estou atrasado. Pisa!', 'Devagar nas lombas, faz favor.', 'Põe aí um som, mano.', 'Ainda há lugar? Então cabe.', 'Arranca, que o sol está bravo.'];
const FICO = ['Fico já aqui, cobrador!', 'Na próxima, faz favor!', 'É aqui! É aqui!', 'Cobrador, fico ali à frente!'];

export class Servico {
  constructor(M, T) { this.M = M; this.g = M.g; this.T = T; this.C = this.g.n.m.boleias.C; this.G = []; this.fase = 'novo'; this.n = (random() * 6) | 0; }
  passo(dt, v) { this.v = v; this[this.fase](dt, v); }
  // ---------- Sítios ----------
  // Do lado da estrada por onde se chega, encostado ao passeio, longe dos cruzamentos
  sitio(a, b) {
    const g = this.g, P = g.focus, N = g.city.nodes, E = g.city.edges; for (let k = 0; k < 90; k++) {
      const e = E[(random() * E.length) | 0]; if (e.pts.length !== 2 || (e.hw < 3.9 && k < 60)) continue; let p = N[e.a], q = N[e.b]; const x = (p.x + q.x) / 2, z = (p.z + q.z) / 2, d = hypot(x - P.x, z - P.z); if (d < a || d > b) continue;
      if (hypot(q.x - P.x, q.z - P.z) < hypot(p.x - P.x, p.z - P.z)) [p, q] = [q, p]; const l = hypot(q.x - p.x, q.z - p.z) || 1, dx = (q.x - p.x) / l, dz = (q.z - p.z) / l, rx = -dz, rz = dx, h = e.hw; if (l < 26 && k < 60) continue; return { x: x + rx * (h - 1.6), z: z + rz * (h - 1.6), px: x + rx * (h + 1.5), pz: z + rz * (h + 1.5), dx, dz };
    } const s = this.M.spotRoad(a, b); return { dx: 0, dz: 1, ...s };
  }
  marca(s) { const g = this.g, m = this.M.mark; g.traffic.estac?.reserva?.(s.x, s.z, true); m.position.set(s.x, g.city.ground(s.x, s.z) + 0.02, s.z); m.scale.set(3.6, 3, 3.6); m.visible = true; g.setRoute(s.x, s.z); }
  apaga() { const g = this.g; if (this.s) g.traffic.estac?.reserva?.(this.s.x, this.s.z, false); this.s = null; this.M.mark.visible = false; g.setRoute(); }
  ali(v, r = JUNTO) { return hypot(v.pos.x - this.s.x, v.pos.z - this.s.z) < r; }
  get vao() { return this.G.filter(p => p.k?.st === 'dentro' || p.sem); }
  // ---------- Apanhar ----------
  novo() {
    const g = this.g, s = this.s = this.sitio(70, 260), q = this.T.n ? 1 + ((random() * ((g.eco?.ap || 0) > 1 ? 2 : 3)) | 0) : 1; this.G = []; for (let i = 0; i < q; i++) { const u = (i - (q - 1) / 2) * 0.95 + (random() - 0.5) * 0.2, f = (i % 2) * 0.35, x = s.px + s.dx * u - s.dz * f, z = s.pz + s.dz * u + s.dx * f, e = g.peds.spawn({ pos: V(x, g.city.ground(x, z), z), set: { keep: true, st: 'idle', wt: 1e9, face: true, semCesto: true, yaw: Math.atan2(s.dz, -s.dx) } }); if (e) this.G.push({ e, t: i * 0.7 }); }
    if (!this.G.length) return; this.marca(s); this.fase = 'buscar'; this.M.obj(this.G.length > 1 ? 'Pára junto aos passageiros' : 'Pára junto ao passageiro');
  }
  buscar(dt, v) {
    const g = this.g; this.G = this.G.filter(p => !p.e.gone && p.e.st === 'idle'); if (!this.G.length) { this.apaga(); this.fase = 'novo'; return; }
    for (const p of this.G) { const d = hypot(v.pos.x - p.e.pos.x, v.pos.z - p.e.pos.z); if (d < 42) p.e.fita = v.pos; if (d < 34 && (p.t -= dt) < 0) { p.t = 3.4 + random(); p.e.gesto?.(POSE.acena, 1.9); } }
    if (this.ali(v) && v.speed < 1.2) { this.fase = 'sobe'; this.M.mark.visible = false; g.audio.ui(1); this.M.obj(this.G.length > 1 ? 'Espera que subam' : 'Espera que suba'); }
  }
  // Um de cada vez à porta
  sobe(dt, v) {
    const g = this.g, L = this.G; if (!L.some(p => p.k && (/^(vem|abre)$/.test(p.k.st) || (p.k.st === 'entra' && p.k.t < 0.6)))) {
      const p = L.find(p => !p.k && !p.sem && !p.fica); if (p && (p.e.gone || p.e.st !== 'idle' || !this.ali(v, 15))) { p.fica = 1; if (!p.e.gone) this.C.solta(p.e); } else if (p) {
        const e = p.e; p.k = this.C.vem(e, v, (k, porque) => { if (k) { g.audio.ui(1); return; } p.k = null; p.fica = 1; if (!e.gone) this.C.solta(e); }, { max: 13, longe: 15, atras: true, saiu: q => { p.k = null; p.fica = 1; if (q) this.C.solta(q); } }); if (!p.k && !p.fica) { /* sem lugares desenhados: entra sem se ver */ p.sem = { look: e.look, v: e.variante }; g.peds.remove(e); } }
    }
    if (!L.every(p => p.fica || p.sem || p.k?.st === 'dentro')) return; if (!this.vao.length) { g.hud.toast('Ficaram na paragem', 'alerta'); this.apaga(); this.fase = 'novo'; return; }
    const q = this.vao.length, s0 = this.s; this.apaga(); const s = this.s = this.sitio(180, 620), d = hypot(s.x - s0.x, s.z - s0.z); this.fim = g.time + 16 + d / 8.6; this.paga = round((180 + d * 1.5) * (0.8 + 0.2 * q)); this.pediu = this.tarde = false; this.marca(s); this.fase = 'levar'; g.hud.diz('Passageiro', VAMOS[this.n++ % VAMOS.length]); this.M.obj(q > 1 ? `Leva os ${q} passageiros ao destino` : 'Leva o passageiro ao destino');
  }
  // ---------- Levar e deixar ----------
  levar(dt, v) {
    const g = this.g, l = this.fim - g.time, q = this.vao.length; if (!q) { g.hud.toast('Ficaste sem passageiros', 'alerta'); g.hud.timer(); this.apaga(); this.fase = 'novo'; return; }
    if (this.tarde) { if (v.speed < 1.2) this.para(0); return; } g.hud.timer(l); if (l < 0) { this.tarde = true; g.hud.timer(); this.apaga(); g.hud.toast('Tarde demais: já não pagam', 'alerta'); g.hud.diz('Passageiro', 'Pára aí, cobrador. Vou a pé.'); this.M.obj(q > 1 ? 'Pára para descerem' : 'Pára para descer'); return; }
    if (!this.pediu && this.ali(v, 62)) { this.pediu = true; g.hud.diz('Passageiro', FICO[this.n % FICO.length]); } if (this.ali(v) && v.speed < 1.2) this.para(max(0, l));
  }
  para(l) { const g = this.g; this.l = l; this.t = 1.1; /* o cobrador salta primeiro */ this.fase = 'desce'; g.hud.timer(); if (this.s) this.M.mark.visible = false; this.M.obj(this.vao.length > 1 ? 'Espera que desçam' : 'Espera que desça'); }
  desce(dt, v) {
    const g = this.g; this.t -= dt; const L = this.vao.filter(p => !p.sai); if (L.length) { if (this.t > 0 || v.speed > 1.2) return; this.t = 1.9; this.sai(L[0]); return; } if (this.G.some(p => p.sai === 1)) return;
    const T = this.T, q = this.G.filter(p => p.sai).length; if (!this.tarde && q) { T.n++; const p = g.n.ganho(this.paga * (g.comum?.regra('viagens') || 1) * (1 + min(T.n, 10) * 0.08) + this.l * 7); T.sum += p; g.player.money += p; g.stats.taxi = (g.stats.taxi || 0) + 1; g.audio.ui(1); g.hud.toast(`Viagem paga · +${p} Kz`, 'bom'); g.save(); } this.apaga(); this.G = []; this.fase = 'novo'; if (this.acaba) this.M.endTaxi('Fim do turno');
  }
  // A pessoa p desce, afasta-se da porta (pode vir mais gente atrás), agradece e vai à vida dela
  sai(p, ja) {
    const g = this.g, bem = !this.tarde; p.sai = 1; const fim = e => { p.sai = 2; if (!e || e.gone) return; const v = this.v, adeus = () => { if (e.gone || e.solto) return; e.solto = true; if (bem) { e.fita = g.player.pos; e.gesto?.(POSE.acena, 1.3); } g.n.daqui(1.5, () => { e.fita = null; e.solto = false; this.C.solta(e); }); }; if (ja || !v || v.removed) { this.C.solta(e); return; } const i = this.G.indexOf(p), w = v.world(V(-v.S.W / 2 - 1.5 - (i % 2) * 0.5, 0, -1.1 - i * 0.75), V()); guia(e); e.vai = [{ x: w.x, z: w.z, v: 1.5, r: 0.35 }]; e.chegou = adeus; g.n.daqui(3.2, adeus); };
    if (p.k) this.C.desce(p.k, { fim, ja }); else { const v = this.v, w = v.world(V(-v.S.W / 2 - 0.62, 0, 0), V()); fim(g.peds.spawn({ pos: V(w.x, g.city.ground(w.x, w.z), w.z), look: p.sem.look, set: { keep: true, st: 'idle', variante: p.sem.v } })); }
  }
  // Largar o serviço com gente lá dentro: primeiro pára-se. Devolve false quando não há ninguém a bordo (ou já se pediu uma vez)
  larga() { if (this.acaba || !this.vao.length || !this.v) return false; this.acaba = true; if (this.fase !== 'desce') { this.tarde = true; this.fase = 'levar'; this.g.hud.timer(); this.apaga(); this.M.obj('Pára para descerem'); } return true; }
  // Acabou de repente (missão, carro largado): quem vai sai, quem espera segue
  acabou() { const g = this.g; if (this.s) g.traffic.estac?.reserva?.(this.s.x, this.s.z, false); this.s = null; this.tarde = true; for (const p of this.G) { if (p.fica || p.sai) continue; if (p.k?.st === 'dentro') this.sai(p, true); else if (p.k) { const e = p.k.e; p.fica = 1; if (e) this.C.desce(p.k, {}); else { p.k.fim = null; this.sai(p, true); } } else if (!p.sem && !p.e.gone) this.C.solta(p.e); } this.G = []; }
}
