// A mala quente: uma mala que dá kumbu a cada segundo a quem a tiver na mão, e toda a cidade vê onde ela anda. Tira-se a quem a leva
// chegando-se ao pé dele, a pé ou de carro. No último minuto rende o triplo. Quem anda sozinho tem os gatunos à perna.
// Cada mudança de mão tem um número: vale sempre o maior, e assim todos sabem quem a tem sem ninguém mandar.
import * as THREE from 'three';
import { acaso } from '../comum.js';
import { clamp, fmtKz } from '../util.js';
import { gestoDe } from '../gente/gestos.js';
import { temMalha } from '../people.js';
import { Base, chapa } from './base.js';
import { longe, tilinta } from './macos.js';
import { mala } from './mala.js';
import { Chao } from './sitio.js';

const { hypot, round, floor, min, max, sin, cos, atan2, random, PI } = Math, SEGURO = 4, TIRA = 0.65, GATUNOS = ['jov5', 'jov7', 'jov9'], V = new THREE.Vector3(); let FORMA = null;

export class Quente extends Base {
  constructor(M, e, o) { super(M, e, o); this.movel = true; this.n = 0; this.dono = null; this.tm = this.tk = 0; this.t0 = -1e9; this.tira0 = 0; this.G = []; this.tg = 0; this.lad = null; this.cof = 0; }
  prepara() { const e = this.e, C = new Chao(this.g.city, e.x, e.z, 80), a = acaso(this.h, 1) * 2 * PI, p = C.ponto(e.x + sin(a) * 18, e.z + cos(a) * 18, 60) || { x: e.x, z: e.z, y: this.g.city.ground(e.x, e.z) }; this.q = { x: p.x, z: p.z, y: p.y }; this.M.marcaJ(); }
  get minha() { return this.dono === 'eu'; }
  // «Ir já para lá» nunca cai em cima de quem a leva
  fora(x, z) { const q = this.q; return !!q && !!(this.dono || this.lad) && hypot(x - q.x, z - q.z) < 45; }
  get final() { return this.e.t1 - this.g.comum.agora < 60000; }
  // Quanto rende agora por segundo: de carro só metade, no último minuto o triplo
  get rende() { return this.e.kz * (this.final ? 3 : 1) * (this.g.player.car ? 0.5 : 1); }
  muda(dono, n, x, z) { const antes = this.dono; this.dono = dono; this.n = n; this.t0 = this.g.time; this.tira0 = 0; if (x !== undefined) { this.q.x = x; this.q.z = z; this.q.y = this.g.city.ground(x, z); } if (antes === 'eu' || dono === 'eu') this.M.manda(); }
  // Cai no chão onde se está
  cai(P = this.onde) { this.muda(null, this.n + 1, round(P.x * 10) / 10, round(P.z * 10) / 10); this.M.manda(); }
  apanha(de) { const g = this.g, p = g.player; this.dentro = true; this.muda('eu', this.n + 1); this.tk = 0; tilinta(g); g.audio.success?.(); g.input.treme?.(0.2); g.hud.big?.(de ? 'Tiraste a mala!' : 'A mala é tua!', 'alto'); if (!p.car && !de) gestoDe(g, { x: this.q.x, y: this.q.y + 0.2, z: this.q.z }, 0.8); this.diz(this.disse ? '' : 'Rende a cada segundo. Foge: toda a gente sabe onde estás.'); this.disse = true; }
  ouve() {
    const O = this.outros(); for (const a of O) { const [, tem, n, , x, z] = a.ev; if (n > this.n || (n === this.n && tem && this.minha && chapa(a.id) < chapa(this.g.rede.eu)) || (n === this.n && tem && !this.dono)) { const era = this.minha; if (tem) { this.muda(a.id, n); if (era) this.perdi(a.nome); else if (this.dentro) this.diz(`${a.nome} tem a mala.`); } else if (Number.isFinite(x)) { this.muda(null, n, x, z); if (this.dentro) this.diz('A mala caiu no chão.'); } } }
    /* quem a tinha foi-se embora da cidade */ if (this.dono && !this.minha && !this.g.rede.amigos.has(this.dono)) this.cai(this.q);
  }
  perdi(quem) { const g = this.g; g.audio.fail?.(); g.hud.big?.('Tiraram-te a mala!', 'alto'); this.diz(quem ? `Foi ${quem}. Corre atrás.` : 'Corre atrás dele.'); this.foraGatunos(); }
  update(dt) {
    const g = this.g, n = g.n, J = g.player; if (!this.q) return this.prepara(); if (this.seg < 0) return; this.ouve(); const q = this.q, P = this.onde, D = this.dono && !this.minha ? g.rede.amigos.get(this.dono) : null; if (D) { q.x = D.pos.x; q.z = D.pos.z; q.y = D.pos.y; } else if (this.minha) { q.x = P.x; q.z = P.z; q.y = P.y; } else if (this.lad) this.foge(dt);
    if ((this.tm -= dt) < 0) { this.tm = 0.2; const m = g.marcas.get('evento'); if (m) { m.x = q.x; m.z = q.z; m.quando = this.minha ? () => false : null; } } this.desenha(dt); const d = this.d = hypot(q.x - P.x, q.z - P.z);
    if (this.minha) { if (n.dentro || g.dying || J.st === 'rag' || g.missions.run || g.player.algemado) return this.solta(); this.ganha(dt); return this.gatunos(dt); } if (!this.solto || g.missions.run || g.time - this.t0 < (D ? SEGURO : 0.9)) return;
    if (!D) { if (!this.lad && d < (J.car ? 3 : 1.9) && Math.abs(q.y - P.y) < 3) this.apanha(); return; }
    /* ao pé de quem a leva: um bocadinho e já está */ const carro = J.car || D.e?.c, R = carro ? 5 : 2.4; if (d < R && Math.abs(q.y - P.y) < 3.5) { this.tira0 += dt * (D.e?.a & 1 ? 2 : 1); g.hud.race?.(1, 1, 0, clamp(this.tira0 / TIRA, 0, 1), 'A tirar a mala'); this.barra = true; if (this.tira0 > TIRA) { this.semBarra(); if (!J.car) gestoDe(g, { x: q.x, y: q.y + 1, z: q.z }, 0.6); this.apanha(true); } } else { this.tira0 = max(0, this.tira0 - dt * 2); if (!this.tira0) this.semBarra(); }
  }
  semBarra() { if (this.barra) { this.barra = false; this.g.hud.race?.(); } }
  solta() { const g = this.g; this.cai(g.n.dentro ? { x: g.n.dentro.saidaP?.x ?? this.q.x, z: g.n.dentro.saidaP?.z ?? this.q.z } : this.onde); this.foraGatunos(); if (g.n.dentro) this.diz('A mala não entra em casa de ninguém. Ficou à porta.'); }
  ganha(dt) { this.cof += this.rende * dt; if ((this.tk += dt) < 2) return; this.tk = 0; const v = floor(this.cof); if (!v) return; this.cof -= v; this.s = min(9999, this.s + round(v / 10)); this.g.player.money += v; tilinta(this.g); this.M.manda(); }

  // ---------- Os gatunos de quem anda sozinho ----------
  // Dois de cada vez, sempre a correr. De carro não apanham ninguém. Um murro e já não querem nada
  so() { const q = this.q; return !this.outros().some(a => hypot(a.pos.x - q.x, a.pos.z - q.z) < 220); }
  gatunos(dt) {
    const g = this.g, J = g.player; this.G = this.G.filter(e => { if (e.gone) return false; if (e.st === 'rag') { e.ia = null; e.keep = false; return false; } if (hypot(e.pos.x - J.pos.x, e.pos.z - J.pos.z) > 75) { g.peds.remove(e); return false; } return true; });
    if ((this.tg -= dt) < 0 && !J.car && !g.police.level && g.time - this.t0 > 7 && this.G.length < 2 && this.so()) { this.tg = 9; this.chama(); } for (const e of this.G) { const d = hypot(e.pos.x - J.pos.x, e.pos.z - J.pos.z); e.agarra = d < 1.25 && !J.car ? (e.agarra || 0) + dt : 0; if (e.agarra > 0.45) return this.levou(e); }
  }
  chama() {
    const g = this.g, J = g.player, look = GATUNOS[floor(random() * 3)]; if (!temMalha(look)) return; for (let k = 0; k < 10; k++) { const a = random() * 2 * PI, r = 24 + random() * 12, p = g.city.acha(J.pos.x + sin(a) * r, J.pos.z + cos(a) * r, 0.7, 6, 0.4); if (!p || g.traffic.visible(p.x, p.y + 1, p.z)) continue; const e = g.peds.spawn({ pos: V.set(p.x, g.city.ground(p.x, p.z), p.z).clone(), look, set: { keep: true, st: 'idle', face: false, yaw: 0 } }); if (!e) return; e.nomeM = 'Gatuno'; e.vg = 4.7 + random() * 0.5; e.ia = () => { const P = this.minha ? J.pos : this.q; return { tx: P.x - e.pos.x, tz: P.z - e.pos.z, sp: this.minha ? e.vg : 0, k: 8 }; }; this.G.push(e); if (!this.gt) { this.gt = true; this.diz('Vem aí um gatuno atrás da mala!'); } return; }
  }
  levou(e) { this.lad = e; this.tl = 0; this.G = this.G.filter(o => o !== e); e.agarra = 0; this.cai(e.pos); this.perdi(''); const g = this.g, J = g.player; let gira = 0; e.ia = () => { const dx = e.pos.x - J.pos.x, dz = e.pos.z - J.pos.z; if (hypot(e.vx || 0, e.vz || 0) < 0.4) gira += 0.05; const a = atan2(dx, dz) + sin(g.time * 0.5) * 0.5 + gira; return { tx: sin(a), tz: cos(a), sp: 4.3 - min(1.6, this.tl * 0.07), k: 6 }; }; }
  foge(dt) { const e = this.lad, g = this.g, q = this.q; this.tl += dt; if (e.gone || e.st === 'rag' || this.tl > 34 || this.d > 90) { this.lad = null; e.ia = null; if (!e.gone) { e.keep = false; if (e.st !== 'rag') g.peds.volta?.(e); } this.t0 = g.time; this.muda(null, this.n + 1, round(q.x * 10) / 10, round(q.z * 10) / 10); this.M.manda(); this.diz('Ele largou a mala.'); return; } q.x = e.pos.x; q.z = e.pos.z; q.y = e.pos.y; }
  foraGatunos() { for (const e of this.G) if (!e.gone) { e.ia = null; e.keep = false; this.g.peds.volta?.(e); } this.G = []; this.tg = 12; }

  // ---------- À vista ----------
  // No chão, na mão de quem a leva ou, se for de carro, só a luz por cima
  mao() { const D = this.minha ? this.g.player : this.lad || this.g.rede.amigos.get(this.dono); if (!D || D.car || D.e?.c) return null; const b = D.b || D._b; if (!b?.bones || !b.root.visible) return null; b.bones[10].getWorldPosition(V); return { b, x: V.x, y: V.y, z: V.z, yaw: b.root.rotation.y }; }
  desenha() {
    const g = this.g, q = this.q, F = g.focus, d = hypot(q.x - F.x, q.z - F.z); if (d > 190) { if (this.m) this.m.visible = this.l.visible = false; return; } if (!this.m) { FORMA ||= mala(0); this.m = new THREE.Mesh(FORMA, g.M.prop); this.m.castShadow = true; this.m.rotation.order = 'YXZ'; g.scene.add(this.m); this.l = this.luz('#ff7a3c', q.x, q.y, q.z, 0.6, 14); }
    const leva = this.dono || this.lad, h = leva ? this.mao() : null, m = this.m; m.visible = !leva || !!h; if (h) { m.rotation.set(-PI / 2, h.yaw + PI / 2, 0); m.position.set(h.x, h.y - 0.36, h.z); m.scale.setScalar(0.78); } else if (!leva) { m.rotation.set(0, 0.6, 0); m.scale.setScalar(1.1); m.position.set(q.x, q.y, q.z); } this.l.visible = !this.minha && d > 4; this.l.position.set(q.x, q.y + (leva ? 2.3 : 0.2), q.z); if (!leva && d < 40 && (this.tf = (this.tf || 0) - 0.016) < 0) { this.tf = 0.35; g.fx.spark.add({ x: q.x, y: q.y + 0.35, z: q.z, vx: 0, vy: 0.7, vz: 0, l: 0.8, s0: 0.2, s1: 0.03, r: 1.8, g: 0.8, b: 0.3, a: 0.9 }); }
  }
  get estado() { const q = this.q; return [this.minha ? 1 : 0, this.minha || !this.dono ? this.n : 0, this.s, ...(this.minha || this.dono || !q ? [] : [round(q.x * 10) / 10, round(q.z * 10) / 10])]; }
  get curto() { return this.q ? this.minha ? `+${round(this.rende)}/s` : longe(this.d || 0) : ''; }
  sub(d) { if (!this.q) return 'A pousar a mala'; if (this.minha) return `É tua · +${round(this.rende)} Kz por segundo`; const D = this.dono && this.g.rede.amigos.get(this.dono); return `${D ? D.nome : this.lad ? 'Um gatuno' : 'No chão'} · ${longe(this.d ?? d)}`; }
  get txt() { return `Uma mala que dá ${fmtKz(this.e.kz)} por segundo a quem a tiver. Tira-a chegando-te ao pé de quem a leva. De carro rende metade; no último minuto, o triplo.`; }
  nota(s) { return fmtKz(s * 10); }
  get premio() { return this.e.kz * 50; }
  tira() { this.foraGatunos(); if (this.lad && !this.lad.gone) { this.lad.ia = null; this.lad.keep = false; this.g.peds.volta?.(this.lad); } this.lad = null; this.semBarra(); if (this.m) { this.m.removeFromParent(); this.m = null; } this.l = this.apaga(this.l); }
}
