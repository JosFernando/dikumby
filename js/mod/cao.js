// O cão de quem joga: ordens (um toque na tecla chama-o ou manda-o atacar quem te quer mal, segurar abre as outras), defesa,
// truques, entrar contigo nas casas, marca no mapa quando fica à espera, e ser visto pelos amigos da rede.
// O corpo e os hábitos de todos os cães estão em js/caes.js; as festas em js/cao/mimos.js; o lugar no carro em js/cao/boleia.js.
import * as THREE from 'three';
import { ALTO } from '../interior.js';
import { POSE, noCorpo } from '../gente/poses.js';
import { clamp, lerp, wrapAngle } from '../util.js';
const { sin, cos, hypot, abs, min, max, round, atan2, PI } = Math, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0], V = () => new THREE.Vector3(), t1 = V();
const FALA = {
  ataca: ['Ataca, <n>!', 'Agarra, <n>!', '<n>, apanha!', 'Pega, <n>, pega!'], solta: ['Larga, <n>! Já chega.', 'Junto, <n>!'], busca: ['Procura, <n>!', 'Cheira, <n>, cheira!'],
  senta: ['Senta, <n>!'], pata: ['Dá cá a pata!'], rebola: ['Rebola, <n>!'], morto: ['Pum! Estás morto!'], gira: ['Gira, gira!'], bravo: ['Lindo!', 'Muito bem, <n>!', 'Assim é que é!'],
  mordido: ['Tira! Tira daqui o cão!', 'Aiué! O cão!', 'Segura o cão! Segura!', 'Larga-me as calças!'], publico: ['Olha o cão, que esperto!', 'Epá, faz outra vez!', 'O meu nem se senta!', 'Esse cão sabe mais do que nós!'],
};
// Truques e a confiança que pedem (0 a 100: festas, comida e perigos passados juntos)
const TRUQUES = [['senta', 'Senta', 0], ['pata', 'Dá a pata', 10], ['rebola', 'Rebola', 22], ['gira', 'Gira', 36], ['morto', 'Finge de morto', 52]];

export default class Cao {
  constructor(g) {
    const n = g.n; this.g = g; this.K = g.vida?.caes; this.t0 = -1; this.defende = true; this.A = null; this.prox = this.tv = this.tr = this.tT = 0; this.W = []; this.longe = new Map(); this.novos = null;
    n.dica({ id: 'caoOrdens', grupo: 'Gente da rua', titulo: 'Ordens ao teu cão', txt: '<b>I</b> chama-o. Segura <b>I</b> para as outras ordens. Com o <b>botão direito</b> apontado, <b>I</b> manda atacar.', toque: '<b>Cão</b> chama-o. Segura o botão para as outras ordens: ficar, procurar, truques.', primeiro: true });
    n.ouve('cao', () => n.daqui(5, () => n.ensina('caoOrdens'))); n.ouve('entrou', (id, s) => this.entrou(id, s)); n.ouve('saiu', () => this.saiu()); for (const k of ['morto', 'detido']) n.ouve(k, () => this.larga()); n.recebeDe('ca', (a, v) => this.doAmigo(a, v));
  }
  get C() { return this.g.n.m.combate; }
  guarda() { return { d: this.defende ? 1 : 0 }; }
  carrega(o) { this.larga(); this.defende = o?.d !== 0; }
  diz(L, seg = 1.6) { const d = this.K.meu; this.g.vida.fala.diz(this.g.player, pick(L).replaceAll('<n>', d?.nome || 'cão'), seg, 1.9); }

  // ---------- A tecla ----------
  antes() {
    const g = this.g, I = g.input, K = this.K; if (!K) return; const d = K.meu, tem = !!(d || K.fora), r = I.touch?.on && I.root; if (r) r.classList.toggle('comcao', tem); if (!tem) { this.t0 = -1; return; }
    const t = performance.now(); if (I.hit.KeyI) { I.hit.KeyI = 0; this.t0 = g.n.livre({ carro: true }) ? t : -1; } if (this.t0 < 0) return; if (!g.n.livre({ carro: true })) { this.t0 = -1; return; }
    if (I.k.KeyI || I.b?.KeyI) { if (t - this.t0 > 260) { this.t0 = -1; this.ordens().catch(e => g.n.erro('cao', e)); } } else { this.t0 = -1; this.toque(); }
  }
  // Um toque: ao ataque se há perigo, senão assobia por ele
  toque() {
    const g = this.g, K = this.K, d = K.meu; if (!d) { g.audio.assobio?.(0.8); if (K.fora) K.fora.t = min(K.fora.t, 1.2); return; } if (d.dentro) { K.latir(d, 1); return; }
    if (this.A) { this.diz(FALA.solta); this.larga(); return; } const e = this.alvo(); if (e) this.ataca(e, true); else K.chama();
  }
  // Quem ele deve apanhar: quem está na mira, quem te quer mal ou, com ordem expressa, quem está à tua frente
  alvo(ordem) {
    const g = this.g, C = this.C, J = g.player, A = g.n.m.armas, bom = e => e && !e.gone && e.st !== 'rag' && !e.sala, m = A?.mira && A.naMira?.e; if (bom(m)) return m; if (bom(C?.trancado) && !C.trancado.eAmigo) return C.trancado; let o = null, r = 26; for (const e of C?.lutam || []) if (bom(e) && e.lu.hostil && e.lu.alvo === J) { const l = e.pos.distanceTo(J.pos); if (l < r) { r = l; o = e; } } if (o || !ordem) return o;
    r = 1e9; for (const e of g.peds.emRedor(J.pos.x, J.pos.z, 16, this.W)) { if (!bom(e) || e.friend) continue; const x = e.pos.x - J.pos.x, z = e.pos.z - J.pos.z, l = hypot(x, z), a = abs(wrapAngle(atan2(x, z) - J.cam.yaw)); if (a < 0.5 && l + a * 14 < r) { r = l + a * 14; o = e; } } return o;
  }
  async ordens() {
    const g = this.g, n = g.n, K = this.K, d = K.meu; if (!d) { this.toque(); return; } if (d.dentro) { K.latir(d, 1); return; } const e = this.alvo(true), ops = []; if (this.A) ops.push({ t: 'Larga!', v: 'larga' }); else ops.push({ t: 'Ataca!', v: 'ataca', ok: !!e && !d.nada }); ops.push({ t: 'Vem cá', v: 'vem' }, { t: d.fica ? 'Anda comigo' : 'Fica aqui', v: 'fica' }, { t: 'Procura!', v: 'procura', ok: d.chao === undefined }, { t: 'Truques', v: 'truque' }, { t: this.defende ? 'Não te metas nas minhas lutas' : 'Defende-me sempre', v: 'defende' });
    g.audio.assobio?.(0.5); d.inclina = 0.36; const r = await n.conversa(d.nome, [], ops, { livre: true, seg: 9 }); d.inclina = 0; if (K.meu !== d) return;
    if (r === 'ataca') { const q = this.alvo(true) || e; if (q) this.ataca(q, true); } else if (r === 'larga') { this.diz(FALA.solta); this.larga(); } else if (r === 'vem') K.chama(); else if (r === 'fica') { this.larga(); K.fica(d, !d.fica); } else if (r === 'procura') { this.larga(); this.diz(FALA.busca); K.procura(d); } else if (r === 'truque') await this.truques(d); else if (r === 'defende') { this.defende = !this.defende; g.hud.toast(this.defende ? `${d.nome} salta a quem te fizer mal` : `${d.nome} só ataca quando mandares`); }
  }
  aponta(e) { const J = this.g.player, t0 = this.g.time; if (J.aposPose || J.car || J.arma) return; J.yaw += clamp(wrapAngle(atan2(e.pos.x - J.pos.x, e.pos.z - J.pos.z) - J.yaw), -1.2, 1.2); const f = J.aposPose = b => { const t = this.g.time - t0; if (t > 0.9) { if (J.aposPose === f) J.aposPose = null; return; } noCorpo(b, POSE.aponta, min(1, t / 0.15, (0.9 - t) / 0.25), this.g.time, 0.3); }; }

  // ---------- Ataque ----------
  // Só a quem se pode bater. Agentes, amigos, estudantes e gente que não se toca: olha para ti e não vai
  pode(e) { return !!(e && e.b && !e.gone && !e.officer && !e.isPlayer && e.st !== 'rag' && this.C?.podeFerir(e)); }
  ataca(e, ordem) {
    const g = this.g, K = this.K, d = K.meu; if (!d || d.dentro || d.nada || !this.C) return false; if (!this.pode(e)) { if (ordem && e && !e.gone) { d.olha = e.pos; K.latir(d, 0.9); g.n.daqui(1.5, () => { d.olha = null; }); g.hud.toast(e.officer ? `${d.nome} rosna, mas não salta a um agente` : `${d.nome} olha para ti: a essa pessoa não`); } return false; }
    if (this.C.du) { if (ordem) g.hud.toast('Isto é um duelo: sem cão'); return false; } if (K.mimos.A || d.st === 'mimo') return false; d.fica = false; d.truque = null; d.vai = null; d.inclina = 0; this.A = { e, d, ordem, t: 0, f: 'corre', ft: 0 }; d.st = 'ataca'; d.guia = (q, dt, dp) => this.vai(q, dt, dp); if (ordem) { this.diz(FALA.ataca, 1.3); this.aponta(e); } K.latir(d, 1.15); return true;
  }
  // Acaba o ataque, e quem estava preso fica solto
  larga() { const A = this.A, d = this.K?.meu; if (d) { d.guia = d.truque = null; d.olha = null; d.voa = d.presa = false; d.alto = 0; if (d.st === 'ataca' || d.st === 'truque') { d.st = d.fica ? 'senta' : 'segue'; d.t = 1; } } if (!A) return; this.A = null; this.solta(A); this.prox = this.g.time + lerp(6.5, 3, (d?.laco || 0) / 100); }
  solta(A) { const lu = A.e?.lu; if (!A.preso || !lu) return; A.preso = false; lu.preso = false; if (lu.pose) lu.pose.agarrado = 0; }
  // Um passo do ataque: corre, salta, ferra a roupa e puxa até a pessoa cair; depois ladra-lhe e volta
  vai(d, dt, dp) {
    const g = this.g, K = this.K, C = this.C, J = g.player, A = this.A; if (!A || A.d !== d) { d.guia = null; return null; } const e = A.e, q = this.q ||= {}; A.t += dt; A.ft += dt; const x = e.pos.x - d.pos.x, z = e.pos.z - d.pos.z, D = hypot(x, z) || 0.01, ux = x / D, uz = z / D; d.olha = e.pos; q.x = e.pos.x; q.z = e.pos.z; q.v = 0; if (d.st !== 'foge') d.st = 'ataca';
    if (e.gone || dp > 46 || A.t > 14 || d.nada || !C) { this.larga(); return null; } const vira = r => { d.yaw += wrapAngle(atan2(ux, uz) - d.yaw) * (1 - Math.exp(-r * dt)); };
    if (A.f === 'corre') {
      if (e.st === 'rag') { A.f = 'ladra'; A.ft = 0; return q; } q.x += (e.lu?.vx || 0) * 0.25; q.z += (e.lu?.vz || 0) * 0.25; q.v = D < 3 ? 6.4 : 8.6; if (d.late <= 0 && Math.random() < dt * 1.6) K.latir(d, 1); if (D < 2.5 && abs(e.pos.y - d.pos.y) < 1.1 && abs(wrapAngle(atan2(ux, uz) - d.yaw)) < 0.6) { if (!this.pode(e)) { this.larga(); return null; } A.f = 'salta'; A.ft = 0; A.D0 = D; d.voa = true; g.audio.burst(0.12, 420, 160, 0.1); } return q;
    }
    if (A.f === 'salta') {
      const T = max(0.16, (A.D0 - 0.62) / 7.2), k = min(1, A.ft / T), falta = max(0, D - 0.62); vira(16); const s = min(falta, 7.6 * dt); d.pos.x += ux * s; d.pos.z += uz * s; d.alto = sin(k * PI) * 0.34; d.p.abre = 1; if (k >= 1 && falta < 0.3) this.ferra(A); else if (A.ft > T + 0.5) { d.voa = false; d.alto = 0; A.f = 'corre'; A.ft = 0; } return q;
    }
    if (A.f === 'presa') {
      // Agarrado à roupa: o cão puxa para trás, a pessoa vai atrás aos tropeções
      const px = -ux, pz = -uz, r = 0.6; if (e.st === 'rag' || e.lu?.ko) { this.solta(A); d.presa = false; A.f = 'ladra'; A.ft = 0; return q; } const lu = e.lu; lu.preso = true; lu.pose.agarrado = 1; lu.pose.luta = 0.9; lu.stunT = max(lu.stunT, g.time + 0.2); const puxa = max(0, sin(A.ft * 13)) * 0.9 * dt; C.desliza(e, px * puxa, pz * puxa); const k = 1 - Math.exp(-14 * dt), tx = e.pos.x + px * r, tz = e.pos.z + pz * r; d.pos.x += (tx - d.pos.x) * k; d.pos.z += (tz - d.pos.z) * k; vira(14); e.yaw += wrapAngle(atan2(px, pz) - e.yaw) * (1 - Math.exp(-5 * dt)); d.p.abre = 0;
      if ((A.rt = (A.rt || 0) - dt) < 0) { A.rt = rnd(0.28, 0.42); this.rosna(d); g.audio.burst(0.12, 3200, 1100, 0.05, 'bandpass'); } if (A.ft > A.dura) this.cai(A, px, pz); return q;
    }
    // No chão: ladra-lhe à volta e só depois volta para ao pé de ti
    if (A.f === 'ladra') { d.presa = d.voa = false; d.alto = 0; const f = 1.15; if (D < f - 0.15) { const s = min(3.4 * dt, f - D); d.pos.x -= ux * s; d.pos.z -= uz * s; d.passa = 1.2; } else if (D > f + 0.6) q.v = 2.6; vira(8); if (d.late <= 0 && Math.random() < dt * 3.2) K.latir(d, 1.1); if (A.ft > 1.7 || e.st !== 'rag' && A.ft > 0.8) { d.laco = min(100, (d.laco || 0) + (A.ordem ? 2 : 4)); this.larga(); return null; } return q; } return q;
  }
  ferra(A) {
    const g = this.g, C = this.C, d = A.d, e = A.e; d.voa = false; d.alto = 0; d.presa = true; A.f = 'presa'; A.ft = 0; A.dura = rnd(1.1, 1.8) * (e.fogo ? 1.15 : 1); const r = C.fere(e, { dano: 5, tipo: 'cao', zona: 'pernas', de: d.pos, forca: 0.35, autor: g.player }); if (r.efeito === 'nada') { this.larga(); return; } if (e.st === 'rag') return; C.toma(e); A.preso = true; e.lu.preso = true; g.vida.fala.diz(e, pick(FALA.mordido), 2); C.voz('dor', e); g.audio.burst(0.16, 4200, 900, 0.16, 'bandpass');
  }
  cai(A, px, pz) {
    const g = this.g, C = this.C, d = A.d, e = A.e; this.solta(A); d.presa = false; A.f = 'ladra'; A.ft = 0; const lu = e.lu, de = { x: e.pos.x - px, y: e.pos.y, z: e.pos.z - pz }; lu.stunT = 0; g.n.m.armas?.H?.cai(e); const r = C.fere(e, { dano: 8, tipo: 'cao', zona: 'pernas', de, forca: 0.5, derruba: 1, autor: g.player }); if (r.efeito !== 'caiu' && r.efeito !== 'ko' && e.st !== 'rag' && !e.gone) C.derruba(e, px, pz, 0.5, 'pernas'); if (e.st === 'rag' && !lu.ko) e.fica = max(e.fica || 0, 2.2); g.audio.burst(0.22, 5200, 700, 0.14, 'bandpass');
    // Muitos já não querem mais
    if (lu.hostil && !lu.ko) { lu.coragem *= 0.6; if (Math.random() > lu.coragem) C.foge(e, 0.5); }
  }
  rosna(d) { const g = this.g, l = d.pos.distanceTo(g.camera.position), v = 0.09 / (1 + l * l * 0.01); if (v < 0.004) return; for (let i = 0; i < 4; i++) g.audio.tone(rnd(84, 102), rnd(70, 84), 0.07, v * (0.7 + (i % 2) * 0.5), 'sawtooth', i * 0.055); }

  // ---------- Truques ----------
  async truques(d) {
    const g = this.g, n = g.n, K = this.K, laco = d.laco || 0, r = await n.conversa(d.nome, [], TRUQUES.map(([v, t, q]) => ({ t: laco >= q ? t : `${t} · ainda não aprendeu`, v, ok: laco >= q })), { livre: true, seg: 12 }); if (!r || K.meu !== d || d.dentro) return; this.truque(d, r);
  }
  truque(d, k) {
    const g = this.g, K = this.K, J = g.player; this.larga(); this.diz(FALA[k], 1.4); d.fica = false; d.vai = null; if (k === 'pata' && hypot(d.pos.x - J.pos.x, d.pos.z - J.pos.z) < 2.4 && K.mimos.comeca(d, { pata: true, seg: 2.2, depois: () => { d.festa = 1; this.palmas(d); } })) return; const T = { k, t: 0, yaw: d.yaw, dura: { senta: 2.4, pata: 3, rebola: 3.2, gira: 1.9, morto: 4 }[k] }; d.truque = null; d.st = 'truque';
    d.guia = (q, dt, dp) => {
      const r = this.q ||= {}; r.x = J.pos.x; r.z = J.pos.z; r.v = 0; d.olha = J.pos; if (J.car || dp > 9 || d.st === 'foge') { this.larga(); return null; } if (!T.la) { d.st = 'truque'; if (dp > 1.7 && (T.vem = (T.vem || 0) + dt) < 5) { r.v = dp > 4 ? 5 : 2.4; return r; } if (dp < 1.05) { d.pos.x -= (J.pos.x - d.pos.x) * dt * 1.4; d.pos.z -= (J.pos.z - d.pos.z) * dt * 1.4; } const a = wrapAngle(atan2(J.pos.x - d.pos.x, J.pos.z - d.pos.z) - d.yaw); d.yaw += a * (1 - Math.exp(-7 * dt)); if (abs(a) > 0.3) return r; T.la = true; T.yaw = d.yaw; if (k === 'senta') d.st = 'senta'; else if (k !== 'gira') d.truque = k; if (k === 'morto') { d.lado = 1; g.audio.burst(0.05, 900, 200, 0.12); } }
      T.t += dt; if (k === 'gira') { d.yaw = T.yaw + T.t / T.dura * PI * 4; d.passa = 1.4; } if (T.t > T.dura) { this.larga(); d.sacode = k === 'rebola' || k === 'morto' ? 0.8 : 0; d.st = 'senta'; d.t = 2; d.festa = 1.4; K.latir(d, 0.8); this.palmas(d); return null; } return r;
    };
  }
  palmas(d) { const g = this.g; this.diz(FALA.bravo, 1.4); if (g.time < this.tT) return; this.tT = g.time + 25; d.laco = min(100, (d.laco || 0) + 2); let k = 0; for (const e of g.peds.emRedor(d.pos.x, d.pos.z, 11, this.W)) { if (k > 2) break; if (e.officer || e.sala || e.lu?.hostil || e.st !== 'idle' && e.st !== 'walk' || e.keep) continue; g.n.daqui(rnd(0.1, 0.6), () => { if (e.gone || e.st === 'rag') return; e.gesto?.(POSE.aplaude, 2.4); if (!k) g.vida.fala.diz(e, pick(FALA.publico), 2.4); }); k++; } }

  // ---------- Dentro de casa ----------
  entrou(id, s) {
    const g = this.g, K = this.K, d = K?.meu, J = g.player; if (!d || d.fica || d.dentro || !s?.livreEm || /cela|esquadra|prisao|escola/.test(id) || hypot(d.pos.x - g.focus.x, d.pos.z - g.focus.z) > 16) return; this.larga(); const [a, b] = s.livreEm(J.pos.x - s.O.x + 0.8, J.pos.z - s.O.z - 0.7); d.chao = ALTO; d.pos.set(s.O.x + a, ALTO, s.O.z + b); d.gy = ALTO; d.yaw = J.yaw; d.sp = 0; d.nada = false; d.desvio = 0; d.st = 'cheira'; d.t = 3; d.casa = [d.pos.x, d.pos.z];
  }
  saiu() { const g = this.g, d = this.K?.meu, J = g.player; if (!d || d.chao === undefined) return; this.larga(); d.chao = undefined; const a = J.yaw + 2, x = J.pos.x + sin(a) * 0.9, z = J.pos.z + cos(a) * 0.9; d.pos.set(x, g.city.ground(x, z), z); d.gy = d.pos.y; d.yd = 0; d.st = d.fica ? 'senta' : 'segue'; d.t = 1; }

  // ---------- Cada fotograma ----------
  update(dt) {
    const g = this.g, K = this.K, n = g.n, C = this.C, J = g.player; if (!K) return; const d = K.meu; if (d && d.chao !== undefined && !n.dentro) this.saiu(); if (this.A && (!d || this.A.d !== d || !d.guia)) this.larga(); this.amigos(dt);
    if ((this.tv -= dt) < 0) {
      this.tv = 0.3; n.marca('cao', d && d.fica && d.chao === undefined ? { x: d.pos.x, z: d.pos.z, letra: '♥', cor: '#c8321f', nome: d.nome, longe: 260 } : null);
      // Defende quem lhe faz festas
      if (d && this.defende && C && !this.A && !d.truque && !d.dentro && !d.nada && !J.car && !g.cut && g.time > this.prox && !C.du && !g.police.level) { let o = null, r = 13; for (const e of C.lutam) { if (!e.lu.hostil || e.lu.alvo !== J || e.st === 'rag' || e.officer) continue; const l = e.pos.distanceTo(J.pos); if (l < r && e.pos.distanceTo(d.pos) < 20) { r = l; o = e; } } if (o && this.pode(o)) this.ataca(o, false); }
    }
  }

  // ---------- Os cães dos amigos ----------
  // Na rede vai [x × 10, z × 10, rumo × 20, estado, pelagem, semente, escala × 100]
  envia(d) { const n = this.g.n; if (!this.g.rede?.on || !d || d.dentro || d.chao !== undefined) { n.poe('ca', undefined); return; } const e = d.presa ? 5 : d.st === 'mimo' ? (d.barriga ? 4 : 3) : d.truque === 'rebola' || d.truque === 'morto' ? 4 : d.st === 'dorme' ? 2 : d.st === 'senta' ? 1 : d.nada ? 6 : 0; n.poe('ca', [round(d.pos.x * 10), round(d.pos.z * 10), round(wrapAngle(d.yaw) * 20), e, d.tipo, d.seed % 1e6, round(d.esc * 100)]); }
  doAmigo(a, v) { if (!Array.isArray(v) || v.length < 7 || !v.every(Number.isFinite)) { a.ca = null; return; } a.ca = { x: v[0] / 10, z: v[1] / 10, yaw: v[2] / 20, e: v[3] | 0, tipo: clamp(v[4] | 0, 0, 7), seed: abs(v[5] | 0), esc: clamp(v[6] / 100, 0.8, 1.2) }; }
  amigos(dt) {
    const g = this.g, K = this.K; if ((this.tr -= dt) < 0) { this.tr = 0.2; this.envia(K.meu); } if (!g.rede?.on && !this.longe.size) return; const vivos = new Set(); for (const a of g.rede?.malta?.() || []) { const c = a.ca; if (!c || hypot(c.x - g.focus.x, c.z - g.focus.z) > 85) continue; vivos.add(a); if (!this.longe.has(a)) this.poe(a, c); } for (const [a, d] of this.longe) if (!vivos.has(a) || !K.list.includes(d)) { if (K.list.includes(d)) K.remove(d); this.longe.delete(a); }
  }
  // Um lugar para o cão do amigo: se a matilha está cheia, sai o vira-lata mais longe
  poe(a, c) {
    const K = this.K, P = this.g.focus; if (K.list.length >= K.n) { const o = K.list.filter(d => !d.meu && !d.preso).sort((p, q) => q.pos.distanceToSquared(P) - p.pos.distanceToSquared(P))[0]; if (!o) return; K.remove(o); } const d = K.spawn(c.x, c.z, c.seed); if (!d) return; d.tipo = c.tipo; d.esc = c.esc; d.preso = true; d.am = a; d.p.deita = d.p.senta = 0; K.pintar(d.slot, d.tipo, c.seed, true); this.longe.set(a, d);
    d.guia = (q, dt) => { const s = a.ca, r = d.r ||= {}; if (!s) return null; const l = hypot(s.x - d.pos.x, s.z - d.pos.z); if (l > 9) { d.pos.x = s.x; d.pos.z = s.z; d.yd = 0; } d.presa = s.e === 5; d.nada = s.e === 6; d.barriga = s.e === 4 ? 1 : 0; d.truque = s.e === 4 ? 'rebola' : null; d.st = ['segue', 'senta', 'dorme', 'cheira', 'truque', 'ataca', 'segue'][s.e] || 'segue'; r.x = s.x; r.z = s.z; r.v = l > 0.35 ? min(9, l * 2.6) : 0; if (!r.v) d.yaw += wrapAngle(s.yaw - d.yaw) * (1 - Math.exp(-8 * dt)); return r; };
  }
}
