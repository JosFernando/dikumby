// Vida da rua: zungueiras, kinguilas, cobradores, kupapatas, roda de kuduro, cães, falas e viagens de táxi.
import * as THREE from 'three';
import { Body, temMalha } from './people.js';
import * as F from './gente/falas.js';
import { col } from './geo.js';
import { Driver, adiante } from './traffic.js';
import { PLACES } from './city.js';
import { zona } from './bairros.js';
import { Caes } from './caes.js';
import { motoGB, CORES } from './moto.js';
import { SEA } from './materials.js';
import { clamp, damp, dampAngle, fmtKz, rng } from './util.js';
import { TEL } from './versao.js';
import { tempo } from './legendas.js';
import { tela } from './tela.js';
const rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[Math.floor(Math.random() * a.length)], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), t1 = V(), t2 = V(), Y = V(0, 1, 0), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ');

// O que as vendedoras trazem: [nome, preço, energia]. Os pregões estão em gente/falas.js
export const VENDA = { fruta: ['Fruta da época', 150, 25], banana: ['Banana', 100, 20], pao: ['Pão quente', 100, 20], agua: ['Água fresca', 50, 12], ginguba: ['Ginguba torrada', 100, 18], peixe: ['Carapau grelhado', 300, 35], roupa: ['Camisola de fardo', 500, 0] };
const LINHAS = ['MUTAMBA', 'SÃO PAULO', '1.º DE MAIO', 'CAZENGA', 'KILAMBA', 'BENFICA', 'VIANA', 'ILHA'], CHAMA = [l => `${l}, ${l}! Falta um!`, l => `${l}! Sobe, sobe!`, l => `É ${l}, mana! Tem lugar!`, l => `${l} directo! Encosta!`];
const OFICIO = { venda: 'venda', kinguila: 'kinguila', danca: 'musico' };
const LINHA = ['Mutamba', 'São Paulo', '1.º de Maio', 'Cazenga', 'Kilamba', 'Benfica', 'Viana', 'Ilha'];

// ---------- Balões de fala ----------
class Baloes {
  constructor(game) { this.g = game; this.ja = new Map(); const r = document.querySelector('#baloes'); this.e = Array.from({ length: TEL ? 2 : 5 }, () => { const d = document.createElement('p'); d.hidden = true; r.append(d); return { d, t: 0 }; }); }
  diz(alvo, texto, seg = 2.8, alt = 1.95, tipo = '', vago = false) {
    // No telemóvel fala um de cada vez e a mesma frase não volta logo a seguir. O que os outros jogadores escrevem e as actividades passam sempre
    const g = this.g, T = g.time; let b = this.e.find(b => b.t > 0 && b.alvo === alvo); if (!tipo && !g.n?.act && g.tel?.calado) { const o = this.e.find(q => q.t > 0 && q !== b); if ((o && (vago || !o.vago)) || T - (this.ja.get(texto) ?? -99) < 45) return false; if (o) o.t = 0; if (this.ja.size > 80) this.ja.clear(); this.ja.set(texto, T); }
    b ||= this.e.find(b => b.t <= 0); if (!b) return false; b.vago = vago; b.alvo = alvo; b.t = Math.max(seg, tempo(this.g, texto, 1, 2) * 0.85); b.alt = alt; b.d.textContent = texto; b.d.className = tipo; return true;
  }
  // Quem está a falar já tem o balão por cima da cabeça
  ocupa(a) { return this.e.some(b => b.t > 0 && b.alvo === a); }
  cala(a) { for (const b of this.e) if (b.t > 0 && b.alvo === a) b.t = 0; }
  // O que se diz na rua sem ser para o jogador. No telemóvel é raro: uma de cada vez, só a pé, de quem está mesmo perto, e nunca por cima de outra coisa para ler
  solta(alvo, texto, seg, alt) {
    const g = this.g; if (g.tel?.calado) { const p = alvo.pos || alvo, J = g.player; if (J.car || g.missions.run || g.hud.leg.L || g.avisos.A || this.e.some(b => b.t > 0) || g.time < (this.ts || 0) || texto.length > 52 || Math.hypot(p.x - J.pos.x, p.z - J.pos.z) > 9) return false; this.ts = g.time + rnd(16, 28); }
    return this.diz(alvo, texto, seg, alt, '', true);
  }
  update(dt) { const g = this.g, c = g.camera, { w, h } = tela; for (const b of this.e) { if (b.t <= 0) { if (!b.d.hidden) b.d.hidden = true; continue; } b.t -= dt; const p = b.alvo.pos || b.alvo; t1.set(p.x, p.y + b.alt, p.z); const d = t1.distanceTo(c.position); t1.project(c); let on = t1.z < 1 && d < 30 && Math.abs(t1.x) < 1.05 && Math.abs(t1.y) < 1.05 && !b.alvo.gone && !g.cut; const x = clamp((t1.x * 0.5 + 0.5) * w, 90, w - 90), y = (0.5 - t1.y * 0.5) * h; /* por cima do mapa ou da faixa de leitura não se lê nada */ if (TEL && on && (x < 215 && y < 172 || y < 96 && x < w * 0.72)) on = false; if (b.d.hidden === on) b.d.hidden = !on; if (on) { b.d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${clamp(1.12 - d * 0.014, 0.72, 1.05).toFixed(3)})`; b.d.style.opacity = clamp(b.t * 4, 0, 1); } } }
}

// ---------- Kupapatas: motas-táxi que furam o trânsito ----------
export class Mota {
  constructor(vida, s, cor = (Math.random() * 3) | 0) { const g = this.g = vida.g; this.vida = vida; this.cor = cor; this.d = s.e ? new Driver(g.traffic, { kind: 'mota' }, s.e, s.from, s.lane, s.i) : null; this.c = V(s.p.x, s.p.y, s.p.z); this.pos = this.c.clone(); this.yaw = Math.atan2(s.p.dx, s.p.dz); this.fwd = V(s.p.dx, 0, s.p.dz); this.sp = 7; this.lim = rnd(9.5, 13); this.off = 1.1; this.lean = 0; this.para = 0; this.root = new THREE.Group(); const m = new THREE.Mesh(vida.geoMota[this.cor], g.M.prop); m.castShadow = m.receiveShadow = true; this.root.add(m); g.scene.add(this.root); this.b = new Body(g, 'kupapata', 0.97); this.lod = this.dj = 0; }
  remove() { this.d?.larga(); this.g.scene.remove(this.root); this.b?.dispose(); this.removed = true; const L = this.vida.motas, i = L.indexOf(this); if (i >= 0) L.splice(i, 1); }
  // Carro que se atravessa no meu caminho nos próximos dois segundos. Um condutor que ainda não entrou no cruzamento espera ele por mim
  cruza(fx, fz) {
    const g = this.g, P = this.pos, d = this.d; let I = null; const ve = (p, hx, hz, s, vx, vz, S, a) => { const dx = p.x - P.x, dz = p.z - P.z; if (s < 1.4 || dx * dx + dz * dz > 420 || hx * fx + hz * fz > 0.8) return false; if (a && (a.inside === undefined || (a.inside === d.inside && (d.tin < a.tin || (d.tin === a.tin && d.id < a.id))))) return false; I ||= adiante(d.pts, this.c.x, this.c.z, Math.max(this.sp, 2.4)); const r = hx * fx + hz * fz < -0.8 && !d.vi && !a?.vi ? 0.7 + S.W / 2 : 1 + S.L / 4 + S.W / 4; for (let k = 0; k < 4; k++) { const t = (k + 1) / 2; if ((I[2 * k] - fz * this.off - p.x - vx * t) ** 2 + (I[2 * k + 1] + fx * this.off - p.z - vz * t) ** 2 < r * r) return true; } return false; };
    for (const v of g.vehicles) if (v.driver && !v.boat && !v.fant && ve(v.pos, v.fwd.x, v.fwd.z, v.speed, v.vel.x, v.vel.z, v.S, v.driver === v.ai && v.ai.mode === 'traffic' ? v.ai : null)) return v; for (const c of g.traffic.fluxo.L) if (ve(c.p, c.hx, c.hz, c.sp, c.hx * c.sp, c.hz * c.sp, c.S, c)) return c; return null;
  }
  // A pancada separa a mota do condutor: ela cai como objecto físico, ele levanta-se e queixa-se
  cai(vx, vz, culpa) {
    const g = this.g, o = g.props.queda('mota' + this.cor, this.pos.x, this.pos.y + 0.15, this.pos.z, this.yaw), f = this.sp * 0.6; g.juntos?.tombou(this, vx * 0.8 + this.fwd.x * f, vz * 0.8 + this.fwd.z * f); o.body.setLinvel({ x: vx * 0.8 + this.fwd.x * f, y: 2.2, z: vz * 0.8 + this.fwd.z * f }, true); o.body.setAngvel({ x: rnd(-3, 3), y: rnd(-4, 4), z: rnd(-3, 3) }, true); const b = this.b; this.b = null; b.root.quaternion.identity(); b.root.rotation.set(0, this.yaw, 0); b.root.updateMatrixWorld(true); const e = g.peds.recebe(b, this.pos.clone(), this.yaw, { oficio: 'kupapata' }); g.peds.hit(e, { x: vx * 0.7 + this.fwd.x * f, y: 2.6, z: vz * 0.7 + this.fwd.z * f }, { x: vx * 0.2, y: 1, z: vz * 0.2 }); if (e.st !== 'rag') e.st = 'flee', e.fx = vx, e.fz = vz; g.audio.crash(0.35 / (1 + this.pos.distanceTo(g.camera.position) * 0.05)); g.fx.sparks({ x: this.pos.x, y: this.pos.y + 0.5, z: this.pos.z }, 10); if (culpa) { g.police.crime(0.22, 'Derrubaste um piloto de mota'); g.n.daqui(4.2, () => { if (!e.gone) this.vida.fala.diz(e, pick(['Aiué, a minha mota!', 'Não vês, chefe?!', 'Vais pagar isso, mano!', 'Esta mota ainda nem está paga!']), 3); }); } this.remove();
  }
  update(dt) {
    const g = this.g, P = this.c, d = this.d, pts = d.pts; while (pts.length > 1) { const p = pts[0], q = pts[1], dx = q.x - p.x, dz = q.z - p.z; if ((P.x - p.x) * dx + (P.z - p.z) * dz > (dx * dx + dz * dz) * 0.35 || Math.hypot(P.x - p.x, P.z - p.z) < 1.7) pts.shift(); else break; } if (pts.length < 14) d.extend(); if (!pts.length) { this.remove(); return; }
    const fx = this.fwd.x, fz = this.fwd.z; let vt = this.lim * (g.sky.wet > 0.4 ? 0.8 : 1), D = 0, px = P.x, pz = P.z, tx = pts[0].x, tz = pts[0].z; const Ld = 2.6 + this.sp * 0.4; for (let i = 0; i < Math.min(9, pts.length); i++) { const p = pts[i]; D += Math.hypot(p.x - px, p.z - pz); px = p.x; pz = p.z; if (D <= Ld) { tx = p.x; tz = p.z; } if (p.v < 90) vt = Math.min(vt, Math.sqrt((p.v * 1.15) ** 2 + 7 * Math.max(0, D - 2))); }
    // Semáforo vermelho: pára à frente dos carros. À esquerda espera por quem vem de frente; sem semáforo entra na vez, como os outros
    const G0 = d.gates?.[0] || d.gate, st = G0.p, dg = (st.x - P.x) * st.dx + (st.z - P.z) * st.dz, trava = m => { vt = Math.min(vt, Math.sqrt(Math.max(0, 6 * m))); }; this.verm = false; if (dg < -3) { if (d.gates?.length) { d.gates.shift(); d.inside = G0.n; d.vi = G0.vira || 0; d.tin = g.time; } }
    else if (dg < 30) { const N = g.city.nodes[G0.n]; if (N.signal) { const s = g.traffic.light(G0.n, Math.abs(st.dx) > Math.abs(st.dz)); if (s === 0) { this.verm = true; trava(dg + 1.6); } else if (G0.vira === 1 && dg < 12 && d.esquerda(N, G0, s === 1)) { this.verm = true; trava(dg + 2.4); } } else if (!N.dead && N.e.length > 2 && dg < 13 && dg > -1 && d.vez(N, G0, dg, this.sp < 1.2 && dg > 3 ? 0 : 1e9)) { this.verm = true; trava(dg + 0.4); } }
    if (d.inside !== undefined) { const N = g.city.nodes[d.inside], ix = P.x - N.x, iz = P.z - N.z; if (ix * ix + iz * iz > (N.r + 5) ** 2 && ix * fx + iz * fz > 0) { if (N.res === d) N.res = null; d.inside = undefined; } else if (N.res === d) N.resT = g.time; }
    // Alguém já se atravessa à minha frente: trava, a não ser que eu tenha entrado primeiro
    if (d.inside !== undefined || dg < 2 + this.sp) { const o = this.cruza(fx, fz); if (o) vt = 0; }
    // Chamada por telemóvel: vem pela faixa e trava ao pé de quem a pediu
    if (this.vem) { const q = g.focus, ox = q.x - P.x, oz = q.z - P.z, al = ox * fx + oz * fz, D2 = Math.hypot(ox, oz); this.vem -= dt; if (D2 < 17 && al < 1.6) { this.vem = 0; this.para = 40; this.chama = true; g.audio.burst?.(0.12, 900, 500, 0.12); this.vida.fala.diz(this, 'Pediste mota? Sobe!', 3, 2.1); } else if (this.vem <= 0) this.vem = 0; else if (al > 0 && D2 < 45) vt = Math.min(vt, Math.sqrt(5 * Math.max(0.3, al - 0.6))); }
    // Procura a brecha entre os carros
    const L = 5 + this.sp * 1.5, livre = { 1.1: 99, 1.9: 99, 0: 99, '-1.75': 99 }, chk = (ox, oz, w, l, os) => { const rx = ox - P.x, rz = oz - P.z, a = rx * fx + rz * fz; if (a < 0.4 || a > L + l) return; const s = -rx * fz + rz * fx, gap = a - l - 0.95; for (const k in livre) if (Math.abs(s - k) < w + 0.42) livre[k] = Math.min(livre[k], Math.max(0, os + gap * 0.9)); };
    for (const v of g.vehicles) { if (v.boat) continue; const al = Math.abs(v.fwd.x * fx + v.fwd.z * fz); chk(v.pos.x, v.pos.z, (al * v.S.W + (1 - al) * v.S.L) / 2, (al * v.S.L + (1 - al) * v.S.W) / 2, v.vel.x * fx + v.vel.z * fz); } for (const o of g.traffic.estorvos) { const al = Math.abs(o.fwd.x * fx + o.fwd.z * fz); chk(o.pos.x, o.pos.z, (al * o.S.W + (1 - al) * o.S.L) / 2, (al * o.S.L + (1 - al) * o.S.W) / 2, 0); } for (const p of g.peds.list) if (Math.abs(p.pos.y - P.y) < 2.6) chk(p.pos.x, p.pos.z, p.st === 'rag' ? 0.7 : 0.35, p.st === 'rag' ? 0.8 : 0.3, 0); for (const m of this.vida.motas) if (m !== this) chk(m.pos.x, m.pos.z, 0.35, 0.9, m.sp * (m.fwd.x * fx + m.fwd.z * fz)); const pl = g.player; if (pl && !pl.car) chk(pl.pos.x, pl.pos.z, 0.4, 0.4, 0); let best = 1.1, bs = -1; for (const k of [1.1, 1.9, 0, -1.75]) { const s = Math.min(livre[k], vt) - Math.abs(k - this.off) * 0.35 - (k < 0 ? 1.5 : 0); if (s > bs) { bs = s; best = k; } } this.off = damp(this.off, best, 2.6, dt); vt = Math.min(vt, livre[best]);
    if (g.comboio?.fech.length) vt = g.comboio.trava(P, fx, fz, 1.1, vt); if (this.para > 0) { this.para -= dt; vt = 0; } this.sp = vt < this.sp ? Math.max(vt, this.sp - dt * 7) : Math.min(vt, this.sp + dt * 3.2);
    const a = Math.atan2(tx - P.x, tz - P.z), y0 = this.yaw; if (this.sp > 0.3) this.yaw = dampAngle(this.yaw, a, 2 + this.sp * 0.32, dt); const w = Math.atan2(Math.sin(this.yaw - y0), Math.cos(this.yaw - y0)) / dt; this.lean = damp(this.lean, clamp(-w * this.sp / 9.81, -0.55, 0.55), 6, dt); this.fwd.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); P.x += this.fwd.x * this.sp * dt; P.z += this.fwd.z * this.sp * dt; P.y = damp(P.y, pts[0].y, 8, dt); this.pos.set(P.x - this.fwd.z * this.off, P.y, P.z + this.fwd.x * this.off); this.mostra(dt); if (this.bate()) return;
    if (this.pos.y < SEA - 1 || this.pos.distanceToSquared(g.focus) > 44000) this.remove();
  }
  // Imagem do meio (economia.js, de2): só segue em frente
  desliza(dt) { const s = this.sp * dt, x = this.fwd.x * s, z = this.fwd.z * s; this.dj += dt; for (const p of [this.pos, this.root.position, this.b?.root.position]) if (p) { p.x += x; p.z += z; } }
  mostra(dt) {
    const g = this.g; this.root.position.copy(this.pos); this.root.rotation.set(0, this.yaw, this.lean + (this.sp < 0.4 ? 0.06 : 0), 'YXZ'); const cd = this.pos.distanceToSquared(g.camera.position), vis = cd < 32400; this.root.visible = this.b.root.visible = vis;
    if (vis) { this.lod += dt; if (cd < 1600 || this.lod > 0.06) { const b = this.b; b.root.position.copy(t1.set(0, -0.07, -0.16).applyEuler(this.root.rotation).add(this.pos)); b.root.rotation.copy(this.root.rotation); b.pose(this.lod, { sit: true, guia: true, speed: 0, wave: this.para > 0 && this.chama }); this.lod = 0; } }
  }
  // Um carro deu-me uma pancada? Verdadeiro se caí
  bate() {
    const g = this.g; for (const v of g.vehicles) { const ox = this.pos.x - v.pos.x, oz = this.pos.z - v.pos.z; if (ox * ox + oz * oz > 16 || v.boat) continue; const al = ox * v.fwd.x + oz * v.fwd.z, s = ox * v.fwd.z - oz * v.fwd.x; if (Math.abs(al) < v.S.L / 2 + 0.55 && Math.abs(s) < v.S.W / 2 + 0.22 && Math.abs(this.pos.y - v.pos.y) < 1.6) { const rx = v.vel.x - this.fwd.x * this.sp, rz = v.vel.z - this.fwd.z * this.sp; if (Math.hypot(rx, rz) > 3.4) { const pl = v.driver === 'player'; if (v.ai && v.driver === v.ai) v.ai.susta?.(); (this.sombra ? this.minha() : this)?.cai(v.vel.x, v.vel.z, pl); return true; } this.sp *= 0.5; } } return false;
  }
}

export class Vida {
  constructor(game) {
    const g = this.g = game, Q = g.Q, c = g.city; this.fala = new Baloes(g); this.motas = g.motos = []; this.geoMota = CORES.map(k => motoGB(k).build()); this.cobs = []; this.placas = {}; this.t = 0; this.chama = 3; this.conversa = 6; this.pregao = 2; this.festa = 0; g.dogs = this.caes = new Caes(g, Q.caes || 5); this.postos = []; /* quem está nos lugares fixos é igual em todos os jogos */ const rs = rng(41077), pick = a => a[(rs() * a.length) | 0];
    // Lugares fixos: bancas do mercado, paragens, kinguilas e a roda de kuduro
    for (const [x, z, yaw] of c.vendors) this.postos.push({ x, z, yaw, look: pick(['mama1', 'mama2', 'zunga1', 'zunga2', 'zunga3']), papel: 'venda', item: pick(['fruta', 'banana', 'fruta', 'peixe']) });
    for (const [x, z, nx, nz] of c.stops) { const yaw = Math.atan2(nx, nz), tx = nz, tz = -nx; this.postos.push({ x: x - nx * 1.62 + tx * 0.6, z: z - nz * 1.62 + tz * 0.6, yaw, papel: 'espera', senta: 0.36 }, { x: x - nx * 0.75 + tx * 2.3, z: z - nz * 0.75 + tz * 2.3, yaw: yaw + 0.6, papel: 'espera' }); }
    for (const [x, z, yaw] of [[-13.4, -100, 1.57], [-107, -20, 0], [13.2, -214, -1.57], [-347, -112, 1.57]]) this.postos.push({ x, z, yaw, papel: 'kinguila', look: pick(['mama1', 'mama2']) });
    (c.comidas || []).forEach(([x, z, fx, fz, nome], i) => { if (i % 2) return; for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4, cx = x + fx * 4.4, cz = z + fz * 4.4; this.postos.push({ x: cx + Math.cos(a) * 1.7, z: cz + Math.sin(a) * 1.7, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), papel: 'danca', festa: [cx, cz] }); } });
    for (const p of this.postos) { p.look ||= pick(['p0', 'p3', 'p5', 'p8', 'p10', 'p12', 'p13', 'jov1', 'jov5', 'jov8']); p.v ??= (rs() * 4) | 0; p.esc ??= 0.95 + rs() * 0.08; } this.max = Q.postos || 6;
  }
  get hora() { return this.g.sky.hour; }
  // ---- Lugares fixos ----
  aberto(p) { const h = this.hora; return p.papel === 'danca' ? h < 3 || h > 15.5 : p.papel === 'espera' ? h > 5 && h < 22.5 : p.papel === 'kinguila' ? h > 7 && h < 19 : h > 5.6 && h < 19.6; }
  gerir() {
    const g = this.g, P = g.focus; let n = 0; for (const p of this.postos) if (p.e) { if (p.e.gone || !g.peds.list.includes(p.e)) p.e = null; else if (Math.hypot(p.x - P.x, p.z - P.z) > 78 || (!this.aberto(p) && (!p.e.visto || p.e.dc > 45))) { g.peds.remove(p.e); p.e = null; } else n++; }
    // No mercado há sempre uma figura em cada banca: as vendedeiras de carne e osso são as que estão ao pé do jogador
    if (n >= this.max) { let a = null, b = null, m = 9, w = 18; for (const p of this.postos) if (p.fig) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (!p.e && d < m && this.aberto(p)) { m = d; a = p; } else if (p.e && d > w && p.e.st === 'idle' && p.e !== g.n?.m?.gente?.conv.com) { w = d; b = p; } } if (a && b) { g.peds.remove(b.e); b.e = null; b.fig.fora = false; n--; } }
    if (n < this.max) { let m = 58, o = null; for (const p of this.postos) { if (p.e || !this.aberto(p)) continue; const d = Math.hypot(p.x - P.x, p.z - P.z) - (p.papel === 'danca' ? 14 : 0); if (p.fig && !p.fig.fora && d < m && d < 26) { m = d; o = p; continue; } if (d < m && (d > 14 || !g.traffic.visible(p.x, 0.5, p.z)) && (!this.quente || d > 26 || !g.traffic.visible(p.x, 0.5, p.z))) { m = d; o = p; } } if (o) { const y = g.city.ground(o.x, o.z); o.e = g.peds.spawn({ pos: V(o.x, y, o.z), look: o.look, set: { keep: true, meu: true, st: 'idle', posto: o, oficio: OFICIO[o.papel], idade: /^mama1/.test(o.look) ? 'kota' : undefined, fixo: o.papel !== 'danca', variante: o.v, escala: o.esc, ...(o.fig ? { sem: o.fig.sem } : null) } }); if (o.e) { o.e.yaw = o.yaw; o.e.senta = o.senta; o.e.danca = o.papel === 'danca'; } } else this.quente = true; }
    for (const p of this.postos) { const e = p.e; if (!e || e.st === 'rag' || e === g.n?.m?.gente?.conv.com) continue; const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z); if (e.st === 'idle' && d > 0.9) { e.st = 'goto'; e.goal = p; e.arrived = false; } else if (e.st === 'goto' && e.arrived) { e.st = 'idle'; e.pos.x = p.x; e.pos.z = p.z; e.yaw = p.yaw; } }
  }
  // ---- Candongueiros: tabuleta, frase no vidro e cobrador pendurado ----
  placa(v) {
    const i = v.linha = (Math.random() * 8) | 0, j = (Math.random() * 8) | 0, id = i * 8 + j; let geo = this.placas[id]; if (!geo) { const p = [], u = [], q = (x0, x1, y0, z0, y1, z1, c, l, nz) => { const a = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y0, z0], [x1, y1, z1], [x0, y1, z1]], U = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]; a.forEach((k, n) => { p.push(...k); u.push((c + U[n][0]) / 2, 1 - (l + 1 - U[n][1]) / 8); }); for (let n = 0; n < 6; n++) N.push(0, 0.2, nz); }, N = []; const zr = y => -(2.31 - (y - 1.1) * 0.145) - 0.016, zf = y => 1.98 - (y - 1.03) * 0.963 + 0.03; q(0.6, -0.6, 1.17, zr(1.17), 1.32, zr(1.32), 0, j, -1); q(-0.42, 0.42, 1.12, zf(1.12), 1.23, zf(1.23), 1, i, 1); geo = this.placas[id] = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); }
    v.placa = new THREE.Mesh(geo, this.g.M.taxi); v.mesh.add(v.placa);
  }
  cobradores(dt) {
    const g = this.g, cam = g.camera.position; if (this.novo) { for (const v of g.vehicles) if (v.kind === 'candongo' && !v.placa) this.placa(v); const L = [...g.vehicles].filter(v => (v.kind === 'candongo' || v.S.candongo /* gancho:carros */) && !v.dead && !v.remoto && !v.semCobrador && (v.driver === v.ai && v.ai && v.ai.mode !== 'park' || (v.driver === 'player' && g.missions?.taxi))).map(v => [v.pos.distanceTo(cam) - (this.cobs.some(c => c.v === v) ? 6 : 0), v]).filter(q => q[0] < 48).sort((a, b) => a[0] - b[0]).slice(0, 2).map(q => q[1]); for (const c of this.cobs) if (c.v && !L.includes(c.v)) { c.v = null; c.b.root.visible = false; } for (const v of L) { if (this.cobs.some(c => c.v === v)) continue; let c = this.cobs.find(c => !c.v); if (!c) { if (this.cobs.length > 1 || !temMalha('cobrador')) continue; c = { b: new Body(g, 'cobrador', 0.96, this.cobs.length) }; this.cobs.push(c); } c.v = v; } }
    for (const c of this.cobs) { const v = c.v; if (!v) continue; if (v.removed || v.dead) { c.v = null; c.b.root.visible = false; continue; } const parado = v.speed < 1.4, lx = -v.S.W / 2 - (parado ? 0.42 : 0.1), ly = parado ? 0.02 : 0.36; c.k = damp(c.k ?? ly, ly, 6, dt); c.x = damp(c.x ?? lx, lx, 6, dt); const r = c.b.root; r.visible = true; c.z = damp(c.z ?? 0.32, v.chamado || v.leva ? (parado ? 1.5 : 1.02) : 0.32, 5, dt); r.position.copy(t1.set(c.x, c.k, c.z).applyQuaternion(v.rq).add(v.rp)); e1.set(parado ? 0 : -0.2, -Math.PI / 2 + (parado ? 0.5 : 0.75), 0); r.quaternion.copy(v.rq).multiply(q1.setFromEuler(e1)); c.dj = (c.dj || 0) + dt; if (!(g.eco?.ap > 1) || (c.im = !c.im)) { c.b.pose(c.dj, { speed: 0, grip: !parado, wave: parado || c.voz > 0 }); c.dj = 0; } c.voz = Math.max(0, (c.voz || 0) - dt); c.pos = r.position; }
    this.chama -= dt; if (this.chama < 0) { this.chama = rnd(4.5, 9); const c = this.cobs.find(c => c.v && c.pos.distanceTo(cam) < 24); if (c && (this.fala.solta(c, pick(CHAMA)(LINHA[c.v.linha || 0]), 2.8, 2) || g.tel)) { c.voz = 2.2; g.audio.assobio?.(1 / (1 + c.pos.distanceTo(cam) * 0.12)); } }
  }
  // ---- Falas soltas ----
  falas(dt) {
    const g = this.g, P = g.focus, pl = g.player, C = g.n.m.gente?.conv; if (!C || g.n.falando || g.n.act) return; this.pregao -= dt; if (this.pregao < 0) { this.pregao = rnd(4, 8) * (g.avisos?.pequeno ? 2.4 : 1.2); const L = g.peds.emRedor(P.x, P.z, 17, this.W ||= []).filter(e => (e.st === 'walk' || e.st === 'idle') && !e.ia && g.time > (e.tpr || 0) && (this.produto(e) || F.PREGAO[e.oficio])); if (L.length) { const e = pick(L); e.tpr = g.time + rnd(9, 16); this.fala.solta(e, C.linha(F.PREGAO[this.produto(e) || e.oficio], e), 2.8, 2.15); } }
    this.conversa -= dt; if (this.conversa < 0) { this.conversa = rnd(9, 18) * (g.avisos?.pequeno ? 2.4 : 1.2); if (!pl.car || pl.speed < 2) { const L = g.peds.emRedor(P.x, P.z, 11, this.W ||= []).filter(e => (e.st === 'walk' || e.st === 'idle') && !e.officer && !e.friend && !e.roda && !this.produto(e)); if (L.length) { const e = pick(L); this.fala.solta(e, g.n.m.gente.solta(e), 2.8); } } }
  }
  produto(e) { return e.posto ? (e.posto.papel === 'venda' ? e.posto.item : null) : e.item || (e.semCesto ? null : e.cesto); }
  // ---- Interacções a pé: comprar, comer, perguntar, fazer festas, apanhar táxi ----
  accoes() {
    const g = this.g, n = g.n, pl = g.player, P = pl.pos, H = g.hud; if (pl.car || pl.st !== 'foot' || pl.swim || pl.preso || pl.sentado || g.n.vista || g.cut || g.menuOpen || g.time < (pl.ocupado || 0)) return; if (g.dentro) { if (this.caes.meu?.chao !== undefined) this.caes.accoes(P, (x, z) => Math.hypot(x - P.x, z - P.z)); return; } if (g.missions.start.visible && Math.hypot(g.missions.start.position.x - P.x, g.missions.start.position.z - P.z) < 3) return; const longe = (x, z) => Math.hypot(x - P.x, z - P.z), melhor = (L, r, f) => { let m = r, o = null; for (const e of L) { const d = f(e); if (d < m) { m = d; o = e; } } return o && [o, m]; };
    const paga = (v, f) => { if (n.paga(v)) f(); };
    const cm = melhor(g.city.comidas || [], 2.6, c => longe(c[0], c[1])); if (cm && n.accao('magoga', n.m.noite ? `Ver a ementa · ${cm[0][4]}` : `Comer uma magoga na ${cm[0][4]} · ${fmtKz(n.preco('rua', 500))}`, { d: cm[1] })) if (n.m.noite) n.m.noite.mesa.abre(cm[0]); else paga(n.preco('rua', 500), () => { this.come(100); H.toast('Magoga e gasosa fresca. Kuia bué!', 'bom'); n.avisa('comprou', 'magoga'); });
    this.caes.accoes(P, longe);
    const boleia = n.m.taxi?.c, st = boleia ? null : melhor(g.city.stops, 3.2, s => longe(s[0], s[1])); if (st && n.accao('paragem', 'Apanhar um candongueiro', { d: st[1] + 0.6 })) this.viagem('candongueiro');
    let m = null, md = 15; for (const k of this.motas) { const d = k.pos.distanceTo(P); if (d < md) { md = d; m = k; } } if (m) { if (m.para > 0 && md < 4.7) { if (n.accao('sobe', m.dest ? `Subir na mota · ${m.dest.nome}` : 'Subir na mota', { d: md }) && (m = m.sombra ? m.minha() : m)) this.viagem('kupapata', m); } else if (m.para <= 0 && !boleia && !g.n.guiado && !g.missions.run?.salas) { if (n.accao('chama', 'Chamar o piloto', { d: md + 6 }) && (m = m.sombra ? m.minha() : m)) { m.para = 14; m.chama = true; g.audio.assobio?.(0.8); this.fala.diz({ pos: P }, 'Psst! Ó piloto!', 1.6, 1.9); n.daqui(1.4, () => { if (!m.removed) this.fala.diz(m, 'Bora, sobe. Onde é que ficas?', 3, 1.9); }); } } }
  }
  come(en, seg = 25) { const p = this.g.player; p.health = Math.min(100, p.health + en); p.stam = 1; p.energia = Math.max(p.energia || 0, seg); }
  // ---- Viagem de táxi ----
  // Uma kupapata pedida por telemóvel: a mais próxima que venha a caminho, ou uma nova que nasce mais acima na rua. 1 já vinha, 2 nova, 0 sem estrada
  pede() {
    const g = this.g, P = g.focus, R = g.traffic.roads; for (const m of this.motas) if (m.vem) return 1; const E = R.nearestEdge(P.x, P.z); if (!E || E.d > 45) return 0; let b = null, nota = -1e9;
    for (const from of [E.e.a, E.e.b]) { const n = (E.e.ln || 1) - 1, L = R.lane(E.e, from, n); if (L.length < 5) continue; let k = 0, m = 1e9; L.forEach((q, i) => { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < m) { m = d; k = i; } }); let i = k, s = 0; while (i > 0 && s < 58) { s += Math.hypot(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z); i--; } i = Math.min(i, L.length - 4); const q = L[i], v = Math.min(s, 50) - m * 1.5 - (g.traffic.visible(q.x, q.y + 0.8, q.z) ? 22 : 0) - (g.traffic.clear(q.x, q.z, 3) ? 0 : 40); if (s > 12 && v > nota) { nota = v; b = { e: E.e, from, lane: n, i, p: q }; } }
    if (!b) return 0; const m = new Mota(this, b); m.vem = 70; this.motas.push(m); return 2;
  }
  viagem(modo, m) { const g = this.g; if (g.missions.run) { g.hud.toast('Agora não: tens uma missão a meio'); return; } if (g.police.level) { this.fala.diz(m || { pos: V(g.focus.x, g.focus.y, g.focus.z) }, 'Com a polícia atrás de ti? Nem pensar!', 3); return; } g.hud.viagem(modo, Object.entries(PLACES).filter(([k]) => k !== 'savana' && (modo === 'kupapata' || k !== 'miradouro')).map(([k, p]) => { const d = Math.hypot(p.x - g.focus.x, p.z - g.focus.z); return { k, nome: p.nome, d, preco: Math.round((modo === 'kupapata' ? 200 + d * 0.55 : 100 + d * 0.3) / 50) * 50 }; }).filter(o => o.d > 70).sort((a, b) => a.d - b.d), o => this.vai(o, modo)); if (m) m.para = 3; }
  async vai(o, modo) { const g = this.g, p = g.player, s = ms => new Promise(r => setTimeout(r, ms)); p.money -= o.preco; g.audio.ui(1); g.resume(); g.cut = true; g.fade(1); await s(900); const T = o.p || PLACES[o.k], n = g.traffic.roads.nearestEdge(T.x, T.z), l = Math.hypot(n.dx, n.dz) || 1, rx = -n.dz / l, rz = n.dx / l, k = Math.sign((T.x - n.x) * rx + (T.z - n.z) * rz) || 1, x = n.x + rx * k * (n.e.hw + 1.3), z = n.z + rz * k * (n.e.hw + 1.3); p.place(x, g.city.ground(x, z) + 0.06, z, Math.atan2(T.x - x, T.z - z)); p.cam.t = null; g.focus.copy(p.pos); g.sky.avanca(o.d / 2600); g.stats.viagens = (g.stats.viagens || 0) + 1; await s(500); g.cut = false; g.fade(0); g.hud.toast(modo === 'kupapata' ? 'O piloto deixou-te mesmo à porta' : 'Cobrador, fica já aqui!'); g.save(); }
  // ---- Ciclo ----
  update(dt) {
    const g = this.g, P = g.focus; this.t -= dt; this.novo = this.t < 0; if (this.novo) { this.t = 0.4; this.gerir(); const z = zona(P.x, P.z); if (g.state === 'play' && z && z[0] !== this.zona) { if (this.zona !== undefined || g.time > 4) g.hud.zona(z[0], z[1]); this.zona = z[0]; } const want = Math.round((g.Q.motas ?? 3) * (g.sky.rain > 0.5 ? 0.4 : 1) * (g.density ?? 1) * (g.comum?.regra('transito') ?? 1) * (g.fechada ? 0 : 1)); if (this.motas.length < want) { const s = temMalha('kupapata') && g.traffic.spot(this.quenteM ? 70 : 25, 160); if (s && !g.juntos?.aVista(s.p.x, s.p.z)) this.motas.push(new Mota(this, s)); } else this.quenteM = true; let f = 0; for (const p of this.postos) if (p.festa && p.e?.st === 'idle') f = Math.max(f, clamp(1.15 - Math.hypot(p.festa[0] - P.x, p.festa[1] - P.z) / 42, 0, 1)); this.festaT = Math.max(f, g.n.m.gente?.cenas?.festa(P) || 0); }
    this.festa = damp(this.festa, this.festaT || 0, 1.5, dt); for (const m of [...this.motas]) { const k = m.vem || m.para > 0 || m.sombra ? 1 : g.eco?.de2(Math.hypot(m.pos.x - P.x, m.pos.z - P.z)) || 1; if (k > 1 && (m.im = (m.im | 0) + 1) % k) { m.desliza(dt); continue; } m.update(dt + m.dj); m.dj = 0; } this.cobradores(dt); g.cuida('cães', this.caes, dt); if (g.state === 'play') { this.falas(dt); this.accoes(); } this.fala.update(dt);
  }
}
