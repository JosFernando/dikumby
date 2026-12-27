// Cortes de luz: à noite, num bairro de rede fraca, a luz vai-se embora. Ficam as velas nas janelas, os geradores, os
// telemóveis acesos e a tua lanterna (L). Depois volta, janela a janela, e a rua grita. A história também os usa:
// apaga(x, z, raio, { seg, calado, dono }) e volta(seg). Quem escurece a cidade é U.uCorte (materials.js, luzinhas.js).
import * as THREE from 'three';
import { U } from '../materials.js';
import { zona } from '../mapa.js';
import { GB, col } from '../geo.js';
import { REAGE, tira, afina } from '../gente/falas.js';
import { mao, maoLivre } from '../gente/maos.js';
import { clamp, damp, smooth, wrapAngle } from '../util.js';
import { constroi as sitios, gerador } from '../missoes/luz_sitios.js';
import { salas } from '../missoes/luz_salas.js';
const { sin, cos, random, hypot, min, max, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), P = V(), D = V(), M = V(), QUEM = [];
export const constroi = sitios;
// Onde a rede falha, e quanto. Na Marginal, em Talatona e no Kilamba a luz não vai
export const FRACA = { rangel: 1, sambizanga: 1, cazenga: 1, cazengapop: 1, catambor: 1, marcal: 1, hoji: 0.9, mabor: 0.9, kikolo: 1, boavista: 1, mulenvos: 1, talahady: 1, triangulo: 0.8, golf: 0.9, golf2: 1, rocha: 0.9, popular: 0.7, palanca: 0.7, cassequel: 0.8, prenda: 0.6, samba: 0.7, viana: 0.7, zango: 0.7, cacuaco: 0.7, bita: 0.6, operario: 0.7, patricio: 0.8, precol: 0.6, terranova: 0.6, morro: 0.8 };

export default class {
  constructor(g) {
    this.g = g; const n = g.n; this.c = null; this.v = U.uCorte.value; this.v.w = 0; this.vezes = 0; this.dia = 0; this.h0 = null; this.hora = 99; this.t = 3; this.tt = 0; this.tocha = false; this.w = 0; this.pose = (b, dt) => this.corpo(b, dt); this.ger = []; this.mp = V(); this.perto = 1; this.pontos = []; this.fica = U.uFica.value; this.fica.w = 0; salas(g);
    n.dica({ id: 'apagao', grupo: 'Cidade', titulo: 'Foi-se a luz', primeiro: true, txt: 'Acontece à noite e volta sozinha. <b>L</b> acende a lanterna do telemóvel.', toque: 'Acontece à noite e volta sozinha. Toca em <b>Lanterna</b>, em cima.', quando: () => false });
    n.ouve('entrou', id => { if (this.c && String(id).startsWith('casa:')) this.lar(true); }); (g.fx.extra ||= []).push(b => this.brilha(b));
  }
  // Está às escuras neste ponto?
  em(x, z) { const v = this.v, f = this.fica; return v.w > 0.3 && hypot(x - v.x, z - v.y) < v.z && !(f.w > 0.5 && hypot(x - f.x, z - f.y) < f.z * 0.8); }
  // Um sítio com gerador próprio: { x, z, r, pontos: os brilhos dele, ger: onde está o gerador }. Vai-se abaixo com os outros e
  // acende-se sozinho daí a três segundos; se já está escuro, acende-se agora. null: deixa de haver
  abriga(o) { this.abrigo = o; this.t0 = this.c ? this.c.t + 0.15 : 3.4; if (!o) { this.fica.w = 0; if (this.ger[2]) this.ger[2].visible = false; } }
  ilha(c) {
    const a = this.abrigo, f = this.fica, t = c.t - this.t0; if (!a || t < 0 || hypot(a.x - c.x, a.z - c.z) > c.r) { f.w = 0; return; } f.set(a.x, a.z, a.r, t > 1.1 ? 0.96 + 0.04 * sin(t * 31) : t < 0.12 ? 0.8 : t < 0.3 ? 0.1 : t < 0.5 ? 0.9 : t < 0.66 ? 0.25 : 1);
    if (this.pontos !== a.pontos) this.pontos = a.pontos || []; const m = this.ger[2] ||= { position: V(), userData: {}, visible: false }; if (!m.visible && a.ger) { m.position.set(a.ger.x, a.ger.y ?? this.g.city.ground(a.ger.x, a.ger.z), a.ger.z); m.visible = true; this.som ||= this.g.audio.laco?.('a_gerador', 'lowpass', 1300, 0.5, this.g.audio.amb); }
  }
  // Tira a luz a um bocado da cidade. seg: quanto dura (Infinity: até alguém chamar volta). dono: a missão que a tirou
  apaga(x, z, r = 170, { seg = 60, calado = false, dono = null } = {}) {
    const g = this.g, n = g.n; if (this.c) this.fim(true); const Z = zona(x, z), c = this.c = { x, z, r, seg, dono, calado, nome: Z?.[0] || 'bairro', fase: 'cai', t: 0, ger: 0 }; this.v.set(x, z, r, 1); this.t0 = 3.4; this.fica.w = 0; this.vezes++; const A = g.audio; A.tone?.(120, 38, 0.55, 0.22, 'sine'); A.burst?.(0.09, 2600, 400, 0.18, 'bandpass'); A.burst?.(0.05, 1800, 500, 0.12, 'bandpass', 1, 0.24);
    if (!calado) { g.hud.toast(`Foi-se a luz: ${c.nome}`, 'alerta'); n.ensina('apagao'); } this.dizem('luzfoi', 3, 0.9); this.lar(true); n.avisa('apagao', true, c); return c;
  }
  // Devolve-a: primeiro as janelas, uma a uma, e só no fim os candeeiros da rua
  volta(seg = 4) { const c = this.c; if (!c || c.fase === 'volta') return Promise.resolve(); c.fase = 'volta'; c.k = 0; c.dur = max(0.3, seg); c.w0 = this.v.w || 1; return new Promise(r => { c.ok = r; }); }
  fim(calado) { const c = this.c; if (!c) return; this.c = null; this.v.w = 0; this.fica.w = 0; this.lar(false); this.cala(); c.ok?.(); if (!calado) this.g.n.avisa('apagao', false, c); }
  // Dentro de casa às escuras: apagam-se os candeeiros e a televisão
  lar(on) { const H = this.g.n.m.casas, s = this.g.n.dentro, id = s?.id?.startsWith?.('casa:') && s.id.slice(5), F = id && H?.F?.[id]; if (!F || !H.c?.[id]) return; if (on && !this.em(F.x, F.z)) return; if (!on && !H.semLuz) return; H.semLuz = on ? 1 : 0; H.luzT = this.g.time + (on ? 600 : 240); H.electrico(s); if (!on) this.g.hud.toast('A luz voltou!', 'bom'); }
  // Quem está perto diz o que toda a gente diz
  dizem(L, q, atraso = 0) { const g = this.g, n = g.n, F = g.focus; if (n.dentro) return; const E = g.peds.emRedor(F.x, F.z, 24, QUEM).filter(e => e._b && !e.crianca && !e.officer && e.st !== 'rag' && !e.friend).sort(() => random() - 0.5).slice(0, q); E.forEach((e, i) => n.daqui(atraso + i * 1.3 + random() * 0.7, () => { if (!e.gone && !n.falando) g.vida?.fala.diz(e, afina(tira(REAGE[L])), 2.8); })); }

  // ---------- Geradores que arrancam uns segundos depois ----------
  liga2(c) {
    const g = this.g, F = g.focus; for (let i = 0; i < 2; i++) { const a = random() * 6.28, q = g.city.acha(F.x + sin(a) * (14 + i * 14), F.z + cos(a) * (14 + i * 14), 1, 16); if (!q || hypot(q.x - c.x, q.z - c.z) > c.r) continue; let m = this.ger[i]; if (!m) { const b = new GB(); gerador(b, i ? '#c98a1f' : '#b3261a'); b.box(-0.05, 0.72, -0.05, 0.05, 0.84, 0.05, col('#f1ece0'), null, true); m = this.ger[i] = new THREE.Mesh(b.build(), g.M.prop); m.castShadow = true; g.scene.add(m); } m.position.set(q.x, q.y, q.z); m.rotation.y = random() * 6.28; m.visible = true; m.userData.on = 1; }
    if (this.ger.some(m => m?.visible)) { g.audio.burst?.(0.12, 300, 90, 0.2); this.som ||= g.audio.laco?.('a_gerador', 'lowpass', 1300, 0.5, g.audio.amb); }
  }
  cala() { for (const m of this.ger) if (m) m.visible = false; this.som?.vol(0, 0.6); }

  // ---------- Ciclo ----------
  update(dt) {
    const g = this.g, n = g.n, p = g.player, I = g.input, c = this.c, v = this.v; if (I.hit.KeyL && !p.car && n.livre()) { I.hit.KeyL = 0; this.liga(); } if ((this.tt -= dt) <= 0) { this.tt = 0.3; this.botao(); if (this.som) { let d = 99; for (const m of this.ger) if (m?.visible) d = min(d, m.position.distanceTo(g.focus)); this.som.vol(d < 46 && !n.dentro ? g.audio.longe(d, 46) * 0.5 : 0, 0.25); this.som.poupa?.(0.3); } }
    if (!c) { if ((this.t -= dt) <= 0) { this.t = 1; this.sorte(); } return; } c.t += dt; if (this.abrigo) this.ilha(c);
    if (c.fase === 'cai') { const t = c.t; v.w = t < 0.08 ? 1 : t < 0.18 ? 0 : t < 0.27 ? 1 : t < 0.46 ? 0 : 1; if (t > 0.46) c.fase = 'escuro'; }
    else if (c.fase === 'escuro') { v.w = 1 - 0.07 * smooth(5, 11, c.t); if (!c.ger && c.t > 4.6) { c.ger = 1; if (!c.calado) this.liga2(c); } if (c.t > c.seg) this.volta(); }
    else { c.k += dt / c.dur; v.w = max(0.0001, c.w0 * (1 - c.k)); if (c.k > 0.3 && !c.grito) { c.grito = 1; const F = g.focus; if (hypot(F.x - c.x, F.z - c.z) < c.r + 40) { this.dizem('luzveio', 4, 0.1); g.audio.voz?.('claque', F.x + 9, F.y + 1.6, F.z - 7); g.audio.voz?.('claque', F.x - 14, F.y + 1.6, F.z + 5); if (!c.calado) g.hud.toast('A luz veio!', 'bom'); } } if (c.k >= 1) this.fim(); }
  }
  // De vez em quando, uma vez por noite no máximo e só com quem anda a passear
  sorte() {
    const g = this.g, n = g.n, h = g.sky.hour, F = g.focus, C = g.comum;
    if (C?.on) { const q = C.corte(F.x, F.z, FRACA); if (!q || q.i === this.ult || n.dentro || n.act || g.missions.run || g.cut || g.dying) return; this.ult = q.i; this.apaga(q.x, q.z, q.r, { seg: q.falta }); return; } /* online falta a luz ao mesmo tempo a todos os que estão no bairro */ if (this.h0 !== null && h < this.h0 - 12) this.dia++; if (this.h0 === null || (this.h0 < 19 && h >= 19)) this.hora = random() < 0.45 ? 19.5 + random() * 3.4 : 99; this.h0 = h; if (h < this.hora || h > 23.7) return; const k = FRACA[zona(F.x, F.z)?.id]; if (!k || n.dentro || n.act || g.missions.run || g.police.level || g.cut || g.dying || g.rede?.corrida || n.falando) return;
    this.hora = 99; if (random() < k) this.apaga(F.x, F.z, 150 + random() * 60, { seg: 40 + random() * 35 });
  }

  // ---------- Lanterna do telemóvel ----------
  liga(on = !this.tocha) { this.tocha = on; this.g.audio.tone?.(on ? 1900 : 1300, on ? 2300 : 1000, 0.025, 0.05, 'square'); this.tt = 0; }
  botao() { const I = this.g.input, r = I.touch?.on && I.root, p = this.g.player.pos, on = this.tocha || !!this.pede || this.em(p.x, p.z) || !!(this.c && this.g.n.dentro); if (r && on !== this.bt) { this.bt = on; r.classList.toggle('escuro', on); } const J = this.g.player; if (this.tocha && !J.segunda) J.segunda = this.pose; }
  // O telemóvel na mão esquerda, ao alto, com a luz virada para a frente. Fica em segundo plano: qualquer outro gesto passa à frente
  corpo(b, dt) {
    const g = this.g, J = g.player, quer = this.tocha && J.st === 'foot' && !J.car && !J.swim && (g.n.m.armas?.id ?? 'maos') === 'maos', w = this.w = damp(this.w, quer ? 1 : 0, quer ? 9 : 12, dt); if ((!quer && w < 0.04) || b.rag) { this.mm?.removeFromParent(); if (!b.rag) maoLivre(b, 'E'); if (J.segunda === this.pose) J.segunda = null; this.w = 0; return; }
    if (!this.mm) { const q = new GB(); q.cbox(-0.031, -0.085, 0.01, 0.009, 0.154, 0.076, [0.012, 0.012, 0.014]); this.mm = new THREE.Mesh(q.build(), g.M.prop); } if (this.mm.parent !== b.bones[7]) b.bones[7].add(this.mm); const y = b.root.rotation.y, s = sin(y), c = cos(y), k = b.root.scale.y, r = b.root.position, u = sin(g.time * 1.9) * 0.008;
    A.set(r.x + s * 0.42 + c * 0.17, r.y + (1.2 + u) * k, r.z + c * 0.42 - s * 0.17); P.set(-s * 0.95 - c * 0.2, 0.1, -c * 0.95 + s * 0.2); D.set(-c * 0.45, 0.88, s * 0.45); mao(b, 'E', A, w, P, D, 0.3); this.mp.copy(A).y += 0.08 * k; this.mt = g.time;
  }
  // Chamado por main.js antes de desenhar: põe o foco (o mesmo dos faróis) na mão. Devolve se o está a usar
  foco(h, dt) {
    const g = this.g, p = g.player; if (this.mm) this.mm.visible = this.mt === g.time && this.w > 0.3; if (!this.tocha || p.car || p.st !== 'foot' || p.swim || g.dying || g.n.vista && !g.cut) { if (this.cor) { this.cor = 0; h.color.set(0xfff0d8); h.angle = 0.5; h.intensity = 0; } return false; } if (!this.cor) { this.cor = 1; h.color.set(0xe4eeff); h.angle = 0.44; h.intensity = 0; }
    const a = p.yaw + clamp(wrapAngle(p.cam.yaw - p.yaw), -1.2, 1.2), i = clamp(-0.05 - (p.cam.pitch - 0.1) * 0.75, -0.75, 0.6); if (this.mt === g.time) M.copy(this.mp); else M.set(p.pos.x + cos(p.yaw) * 0.12, p.pos.y + 1.28, p.pos.z - sin(p.yaw) * 0.12); h.position.set(M.x + sin(a) * 0.12, M.y, M.z + cos(a) * 0.12); h.target.position.set(M.x + sin(a) * 9, M.y + sin(i) * 9, M.z + cos(a) * 9); h.intensity = damp(h.intensity, 62, 14, dt); return true;
  }
  // Pontos de luz no escuro: a tua lanterna, as dos vizinhos e a lâmpada de cada gerador
  brilha(b) {
    const g = this.g, C = g.camera.position, ponto = (x, y, z, s, r, gg, bb, a) => b.add({ x, y, z, l: 0.05, s0: s, s1: s, r, g: gg, b: bb, a }); if (this.cor && this.mt === g.time) ponto(this.mp.x + sin(g.player.yaw) * 0.05, this.mp.y + 0.03, this.mp.z + cos(g.player.yaw) * 0.05, 0.16, 0.9, 1, 1.2, 0.7); if (!this.c || g.n.dentro || this.v.w < 0.3) return;
    for (const m of this.ger) if (m?.visible) { const f = 0.85 + 0.15 * sin(g.time * 23 + m.position.x); ponto(m.position.x, m.position.y + 0.8, m.position.z, 1.5 * f, 1.3, 0.85, 0.4, 0.55); ponto(m.position.x, m.position.y + 0.8, m.position.z, 0.24, 2.4, 2, 1.4, 0.9); }
    if (this.fica.w > 0.02) for (const q of this.pontos) ponto(q.x, q.y, q.z, q.s || 1.2, q.r ?? 1.5, q.g ?? 1.15, q.b ?? 0.7, (q.a ?? 0.7) * this.fica.w);
    let n = 0; for (const e of g.peds.list) { if (n > 14) break; if (!e._b || e.crianca || e.gone || !e._b.root.visible || e.st === 'rag' || (e.lanterna ??= random() < 0.4) === false || !this.em(e.pos.x, e.pos.z)) continue; const dx = C.x - e.pos.x, dz = C.z - e.pos.z, d = hypot(dx, dz); if (d > 60) continue; const s = sin(e.yaw), c = cos(e.yaw), q = max(0, (dx * s + dz * c) / (d || 1)); n++; ponto(e.pos.x + s * 0.34 + c * 0.15, e.pos.y + 1.12, e.pos.z + c * 0.34 - s * 0.15, 0.22 + q * 0.7, 0.85, 0.95, 1.15, 0.35 + q * 0.5); }
  }
  guarda() { return { v: this.vezes }; }
  carrega(o) { this.fim(true); this.vezes = Math.max(0, Math.min(9999, o?.v | 0)); this.tocha = false; this.h0 = null; this.pede = false; }
}
