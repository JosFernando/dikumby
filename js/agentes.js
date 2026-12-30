// Agentes a pé: saem do carro, correm atrás e cansam-se, avisam, cercam e agarram. Só é detido quem um agente
// apanha com as mãos e não se solta a tempo: estar perto, parado ou cercado nunca detém ninguém.
import * as THREE from 'three';
import { Passagem, anima, foto, nomePorta } from './carros/embarque.js';
import { GB } from './geo.js';
import { G } from './physics.js';
import { SEA } from './materials.js';
import { OSSOS } from './people.js';
import { POSE } from './gente/poses.js';
import { clamp, damp, dampAngle, lerp, wrapAngle, smooth } from './util.js';
const rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), t1 = V(), t2 = V();
const BRACO = 0.9, PORTA = 1.2; // metros a que se agarra; segundos para tirar alguém do carro
// Por estrelas (1 a 5): velocidade com fôlego e já sem ele, segundos a correr até se cansarem, segundos em que só avisam, ritmo a que as algemas fecham, avanço de quem se solta e metros até onde vêem
const PE = { corre: [0, 4.9, 5.2, 5.6, 5.9, 6.1], cansa: [0, 3.4, 3.8, 4.2, 4.5, 4.7], folgo: [1, 8, 10, 14, 17, 20], aviso: [0, 4.5, 3.5, 1.2, 0, 0], anel: [0.3, 0.24, 0.28, 0.33, 0.38, 0.43], solto: [1, 2.6, 2.1, 1.5, 1.1, 1], ve: [0, 26, 32, 42, 52, 55] };

const FALA = {
  avisa: ['Pára aí! Polícia!', 'Polícia! Mãos onde eu veja!', 'Pára já! Não corras!', 'Alto aí!'],
  corre: ['Não corras, que é pior!', 'Não vais longe!', 'Pára! É só conversar!'],
  cerca: ['Fecha desse lado, colega!', 'Vai pela direita!', 'Está sem saída!'],
  cansa: ['Aiué… corre bué…', 'Espera aí… pá…'],
  agarra: ['Apanhei-te!', 'Já está. Sossega.', 'Colega, ajuda aqui!'],
  solto: ['Escapou-se!', 'Agarra, agarra!', 'Volta aqui!'],
  detido: ['Acabou. Mãos atrás das costas.', 'Acabou a corrida. Vens connosco.', 'Calma. Na esquadra falas.'],
  alto: ['Desce daí!', 'Daí não foges!'],
  agua: ['Sai da água!', 'Olha que eu espero!'],
  carro: ['Sai do carro!', 'Desliga o motor!', 'Abre a porta, já!'],
  caido: ['Devagar. Levanta-te.', 'Já não corres mais.'],
  perdeu: ['Perdi-o de vista.', 'Volta para o carro, vamos.', 'Fugiu hoje, amanhã apanhamos.'],
  casa: ['Tem de sair um dia.', 'Eu espero cá fora.'],
  ronda: ['Que maka é essa? Acabou!', 'Circula, circula! Não há nada para ver.', 'Dois adultos nisto? Cada um para sua casa!'],
  bate: ['Quieto!', 'Eu avisei!'],
  calmo: ['Assim está bem. Vamos falar.', 'Boa. Ninguém se magoa.', 'Calma. É só uma conversa.'],
};

const g_t = o => o.g.time;
export class Agentes {
  constructor(pol) {
    this.pol = pol; this.g = pol.game; this.L = []; this.quem = []; this.K = 0; this.porta = 0; this.fim = null; this.tem = false; this.algemas = false; this.deCarro = false;
    this.livreT = this.agrT = this.falaT = this.empT = -99; this.luta = this.pulso = this.parado = this.quietoT = this.avisoAte = 0; this.q = { tx: 0, tz: 0, sp: 0, yaw: undefined, k: 9 }; this.cerebro = (e, dt) => this.rumo(e, this.pensa(e, dt), dt);
  }
  get combate() { return this.g.n?.m?.combate; }
  // O que o anel do ecrã mostra, 0..1
  get nivel() { return this.fim ? (this.fim.calmo ? 0 : 1) : this.quem.length ? clamp(this.K, 0.03, 1) : this.porta; }
  // Quantos agentes deste carro andam cá fora
  de(u) { let n = 0; for (const e of this.L) if (e.ag.u === u) n++; return n; }
  diz(e, L, p = 1) { const t = this.g.time; if (Math.random() > p || t < this.falaT) return; if (this.g.vida?.fala.diz(e, pick(L), 2.2, 2.05)) this.falaT = t + (this.g.tel?.calado ? 4.5 : 1.6); }
  som(tipo, k, p) { const C = this.combate; if (C) C.som(tipo, k, p); else this.g.audio.burst(0.08, 700, 200, 0.15 * k); }
  apito(e) { const A = this.g.audio, p = e.pos; if (A.voz) A.voz('apito', p.x, p.y + 1.6, p.z); else { const v = 0.09 / (1 + p.distanceTo(this.g.camera.position) * 0.06); A.tone(2300, 2350, 0.12, v, 'square'); A.tone(2300, 2380, 0.3, v, 'square', 0.17); } }
  muda(a, m) { a.modo = m; a.t = 0; }

  // ---------- Entrar e sair do carro-patrulha ----------
  // Sai um de cada vez: primeiro o do lugar do lado, depois quem conduz
  sai(u, max) {
    const g = this.g, v = u.v, n = this.de(u); if (n >= 2 || this.L.length >= max || g.time < (u.sT || 0) || v.dead || v.speed > 2.2 || g.dying) return; u.sT = g.time + 0.9;
    let s = n ? 1 : -1; for (const k of [s, -s]) { const w = t2.set(k, 0, 0).applyQuaternion(v.quat); if (!g.phys.cast(v.pos.x, v.pos.y + 0.8, v.pos.z, w.x, w.y, w.z, v.S.W / 2 + 0.95, G.RAY_STATIC)) { s = k; break; } }
    const p = v.world(t1.set(s * (v.S.W / 2 + 0.5), 0, 0.15), V()), e = this.cria(p, u, u.ronda ? 'ronda' : 'sai', Math.atan2(p.x - v.pos.x, p.z - v.pos.z)); if (!e) return; if (!this.pol.sees) e.ag.vai = Math.min(16, p.distanceTo(this.pol.ult) / 3.6); /* o tempo de lá chegar a pé */ e.b.toca('aterra', { cola: 0, vel: 0.9 }); g.audio.porta?.('carro'); this.som('chapa', 0.25, p);
  }
  cria(p, u = null, modo = 'corre', yaw = 0) {
    const g = this.g, e = g.peds.spawn({ pos: V(p.x, p.y > 50 ? p.y : g.city.ground(p.x, p.z), p.z), look: 'policia', set: { st: 'chase', officer: true, keep: true, escala: 1.02, yaw } }); if (!e) return null; const C = this.combate, pose = C ? C.ficha(e).pose : { speed: 0 };
    e.ag = { u, modo, t: 0, folgo: 1, forte: rnd(0.94, 1.05), ang: 0, segura: false, agT: 0, portaT: 0, espT: 0, lentoT: 0, altoT: 0, prepT: 0, batT: g.time + rnd(0.5, 2), veT: 0, ve: false, viuT: g.time, rumoT: 0, desv: 0, salto: null, pose, mao: { E: V(), D: V() }, bastao: null };
    e.ia = this.cerebro; e.poseExtra = pose; e.aposPose = (b, dt, q) => { const s = q.ag.salto; if (s) b.root.position.y += Math.sin(Math.min(1, s.t / s.d) * Math.PI) * s.h; }; e.b.root.position.copy(e.pos); e.b.root.rotation.y = e.yaw; this.L.push(e); if (this.pol.level >= 2) this.bastao(e); return e;
  }
  bastao(e) { const a = e.ag; if (a.bastao) return; this.geoB ||= (() => { const k = new GB(), c = [0.02, 0.02, 0.022]; k.tube([[0, 0, -0.13], [0, 0, 0.44]], 0.017, 7, c); k.tube([[0, 0, -0.02], [0, 0, 0.02]], 0.024, 7, c); return k.build(); })(); const m = a.bastao = new THREE.Mesh(this.geoB, this.g.M.prop); m.position.set(0.025, -0.085, 0.01); m.rotation.set(0.25, 0, 0); e.b.bones[OSSOS.handR].add(m); }
  // Tira o agente do jogo: entrou no carro, ou ficou longe da vista
  tira(e) { const i = this.L.indexOf(e); if (i >= 0) this.L.splice(i, 1); this.larga(e); e.ag.bastao?.removeFromParent(); this.combate?.esquece(e); if (!e.gone) this.g.peds.remove(e); }
  limpa() { this.fim = null; this.desprende(); this.porta = 0; for (const e of [...this.L]) this.tira(e); }

  // ---------- Agarrar ----------
  agarra(e, K = 0.34) {
    const g = this.g, pl = g.player, a = e.ag, C = this.combate; if (a.segura || this.quem.length > 2 || g.dying || g.cut || C?.presa || C?.pr) return false;
    if (!this.quem.length) { const c = g.n?.falando; g.n?.acaba('agarrado'); if (c) { c.ok?.(false); c.desiste?.(); } this.K = K; this.tem = true; pl.preso = true; pl.agarrado = { vx: 0, vz: 0, luta: 0 }; pl.danca = false; pl.largaCoisa?.(); if (g.cable) pl.dropCable(); this.luta = 0; this.falaT = 0; this.diz(e, FALA.agarra); g.n?.ensina('preso'); const S = g.stats.luta ||= { ko: 0 }; S.agarrado = (S.agarrado || 0) + 1; } else this.K = Math.min(0.92, this.K + 0.05);
    C?.oponente(e, false); this.quem.push(e); a.segura = true; this.muda(a, 'segura'); a.salto = null; a.ang = Math.atan2(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z); this.som('empurra', 0.7, pl.pos); g.input.treme?.(0.6); pl.cam.shake = Math.max(pl.cam.shake, 0.8); pl.b.reage({ zona: 'tronco', x: pl.pos.x - e.pos.x, z: pl.pos.z - e.pos.z, forca: 0.7 }); return true;
  }
  larga(e) { const a = e.ag, i = this.quem.indexOf(e); if (i >= 0) this.quem.splice(i, 1); if (!a.segura && a.modo !== 'porta') return; a.segura = false; a.pose.agarra = 0; if (e.b && !e.gone) { e.b.segura('E', null); e.b.segura('D', null); } if (a.modo === 'segura' || a.modo === 'porta') { this.muda(a, 'corre'); a.agT = 0; } }
  // O jogador volta a ser dono de si
  desprende() { const pl = this.g.player; for (const e of [...this.quem]) this.larga(e); if (this.algemas) { this.algemas = false; pl.poseExtra = this.pose0; } if (this.tem) { this.tem = false; pl.agarrado = null; pl.preso = false; } this.K = this.luta = 0; this.deCarro = false; }
  // Soltou-se à força: os agentes ficam para trás um bocado
  solta() {
    const g = this.g, pl = g.player, L = [...this.quem], C = this.combate, lv = this.pol.level, av = PE.solto[lv]; this.desprende(); this.livreT = g.time + av; pl.b.toca('solta', { cola: 0.06 }); this.som('empurra', 0.9, pl.pos); g.audio.voz?.('esforco', pl.pos.x, pl.pos.y + 1.5, pl.pos.z); pl.cam.shake = Math.max(pl.cam.shake, 0.9); let bx = 0, bz = 0;
    for (const e of L) { const dx = e.pos.x - pl.pos.x, dz = e.pos.z - pl.pos.z, l = Math.hypot(dx, dz) || 1; bx -= dx / l; bz -= dz / l; this.tonto(e, dx / l, dz / l, 3.6, 0.7 + av * 0.6); } this.falaT = 0; if (L[0]) this.diz(L[0], FALA.solto, 0.8); const l = Math.hypot(bx, bz) || 1; pl.empurrao(bx / l * 2, bz / l * 2); this.pol.crime(lv < 2 ? 0.05 : 0.12, 'Resististe à polícia', true); g.stats.solto = (g.stats.solto || 0) + 1;
  }
  // Desequilibra um agente e deixa-o uns instantes fora de jogo
  tonto(e, x, z, k, seg) { const C = this.combate, t = this.g.time; e.ag.espT = t + seg; if (C && !e.lu?.ko) { const lu = C.ficha(e); lu.kx += x * k; lu.kz += z * k; C.quebra(e, seg); if (!C.lutam.includes(e)) C.lutam.push(e); } else { e.b.toca('cambaleia'); e.ag.lentoT = t + seg; } }
  // Ninguém o soltou a tempo: algemas, uma frase, e só depois a esquadra
  detem(lv) {
    const g = this.g, pl = g.player, e = this.quem[0]; this.fim = { t: 0, ja: false, d: { mare: lv, onde: { x: pl.pos.x, z: pl.pos.z }, de: this.deCarro ? 'carro' : 'pe' } }; this.algemas = true; this.pose0 = pl.poseExtra; pl.poseExtra = { ...pl.poseExtra, algemado: 1 }; pl.agarrado.vx = pl.agarrado.vz = pl.agarrado.luta = 0;
    g.hud.say('Agente', pick(FALA.detido)); for (const [s, a] of [[0, 1900], [0.09, 2300], [0.34, 1800], [0.42, 2200]]) g.audio.tone(a, a * 0.8, 0.05, 0.12, 'square', s); if (e) this.apito(e);
  }

  // Quem pára e espera não leva com as mãos em cima: o agente chega-se e fala. Só com uma ou duas estrelas, e se ninguém bateu nele
  calmo(lv) { return lv > 0 && lv < 3 && this.g.time - this.agrT > 20 && !this.quem.length && !this.fim; }
  aborda(e, lv) {
    const g = this.g, pl = g.player; if (this.fim || g.dying || g.cut || g.n?.falando) return false; g.n?.acaba('agarrado'); this.tem = true; pl.preso = true; pl.danca = false; if (g.cable) pl.dropCable(); this.fim = { t: 0.7, ja: false, calmo: true, e, d: { mare: lv, calmo: true, onde: { x: pl.pos.x, z: pl.pos.z }, de: pl.car ? 'carro' : 'pe' } }; this.falaT = 0; this.diz(e, FALA.calmo); g.n?.ensina('micha'); return true;
  }
  // Já com as algemas: ainda se pode falar com quem prendeu. Ou há acordo, ou é esquadra
  async resolve(f) {
    const g = this.g, n = g.n; g.hud.say(); let r; const c = n.falando; if (c) { c.ok?.(false); c.desiste?.(); await n.espera(0.05); } try { r = await n.m.lei?.micha(f.d, f.e || this.quem[0], this.quem.length); } catch (e) { n.erro('micha', e); } if (this.fim !== f || g.dying) return;
    if (r === 'livre') { this.pol.clearAll('Deixaram-te ir'); this.livreT = g.time + 5; g.save(); return; } if (r === 'foge') { this.fim = null; this.desprende(); this.livreT = g.time + 2.2; this.avisoAte = 1; this.pol.crime(0.2, 'Fugiste a meio da conversa', true); return; } if (f.calmo && !g.player.car) { this.algemas = true; this.pose0 = g.player.poseExtra; g.player.poseExtra = { ...g.player.poseExtra, algemado: 1 }; } f.foi = f.t; n.acaba('detido'); n.avisa('detido', f.d); g.busted(f.d);
  }

  // ---------- Cada fotograma (chamado por policia.js). Devolve se algum agente vê o jogador ----------
  update(dt, lv) {
    const g = this.g, pl = g.player, pc = pl.car, t = g.time, I = g.input; let ve = false; this.parado = pc && pc.speed < 1.6 ? this.parado + dt : 0; this.quietoT = !this.quem.length && (pc ? pc.speed < 0.8 : pl.st === 'foot' && pl.speed < 0.6 && !this.combate?.r) && !g.n?.m?.armas?.visivel ? this.quietoT + dt : 0; this.porta = 0; this.pulso = damp(this.pulso, 0, 9, dt);
    if (this.fim) { const f = this.fim; f.t += dt; pl.preso = true; if (!f.ja && f.t > 1.4) { f.ja = true; this.resolve(f); } else if (f.foi && !g.dying && f.t - f.foi > 3.3) this.pol.clearAll(); return true; }
    for (let i = this.L.length - 1; i >= 0; i--) {
      const e = this.L[i], a = e.ag; if (e.gone) { this.larga(e); a.bastao?.removeFromParent(); this.L.splice(i, 1); continue; } const cai = e.st === 'rag' || e.lu?.ko || (e.lu && t < e.lu.stunT); if (cai && (a.segura || a.modo === 'porta')) { this.larga(e); a.espT = Math.max(a.espT, t + 1.1); } if (a.segura && e.pos.distanceToSquared(pl.pos) > 9) this.larga(e); // mãos que já não chegam não seguram ninguém
      if ((a.veT -= dt) < 0) { a.veT = 0.3; const T = g.focus, d = e.pos.distanceTo(T), dx = T.x - e.pos.x, dy = T.y + 1 - e.pos.y - 1.55, dz = T.z - e.pos.z, l = Math.hypot(dx, dy, dz) || 1; a.ve = d < PE.ve[lv] * (this.pol.vista ?? 1) && e.st !== 'rag' && !e.lu?.ko && (d < 3 || !g.phys.cast(e.pos.x, e.pos.y + 1.55, e.pos.z, dx / l, dy / l, dz / l, l - 0.6, G.RAY_STATIC)) && !(d > 3 && g.n?.m?.armas?.T?.tapa(e.pos, T)); if (a.ve) a.viuT = t; }
      if (a.ve && a.modo !== 'ronda' && a.modo !== 'volta') ve = true; if (a.modo === 'porta') this.porta = Math.max(this.porta, a.portaT / PORTA);
    }
    const n = this.quem.length; if (!n) { if (this.tem) { this.desprende(); this.livreT = Math.max(this.livreT, t + 0.5); } return ve; } if (pl.car || g.dying || pl.st === 'rag' || pl.st === 'sobe') { this.desprende(); return ve; }
    // Agarrado: o anel enche sozinho, cada toque em E esvazia-o. Mais mãos e menos fôlego pesam mais
    pl.preso = true; this.K += dt * (PE.anel[lv] + 0.12 * (n - 1)) * lerp(1.2, 1, pl.stam); this.luta = damp(this.luta, 0, 2.2, dt); const Q = this.quem[0];
    if (g.n ? g.n.accao('solta-policia', 'Solta-te!', { d: -1, sempre: true }) : I.pressed('KeyE')) { this.K -= 0.1 * lerp(0.6, 1, pl.stam) / (1 + 0.36 * (n - 1)); pl.stam = Math.max(0, pl.stam - 0.012); this.luta = Math.min(1, this.luta + 0.4); this.pulso = 1; pl.cam.shake = Math.max(pl.cam.shake, 0.3); this.som('vento', 0.5, pl.pos); }
    // Um empurrão a sério larga um deles, mas gasta fôlego e é resistir à autoridade
    if (I.hit.M0 && t > this.empT && pl.stam > 0.2 && pl.st === 'foot' && this.combate) { this.empT = t + 0.9; pl.stam -= 0.16; I.hit.M0 = 0; this.combate.bate(pl, 'empurrao', Q, { derruba: 0.1, cola: 0.05 }); } if (this.empT - t > 0.4) pl.yaw = dampAngle(pl.yaw, Math.atan2(Q.pos.x - pl.pos.x, Q.pos.z - pl.pos.z), 16, dt);
    const A = pl.agarrado, mx = I.moveX || 0, my = I.moveY || 0, s = Math.sin(pl.cam.yaw), c = Math.cos(pl.cam.yaw), k = 0.35 + this.luta * 0.5; A.luta = this.luta; A.vx = damp(A.vx, (my * s - mx * c) * k + Math.sin(t * 5.1) * this.luta * 0.5, 7, dt); A.vz = damp(A.vz, (mx * s + my * c) * k + Math.cos(t * 4.3) * this.luta * 0.5, 7, dt); if (this.K <= 0) this.solta(); else if (this.K >= 1) this.detem(lv); return ve;
  }

  // ---------- Cabeça de cada agente ----------
  pensa(e, dt) {
    const g = this.g, pl = g.player, a = e.ag, q = this.q, C = this.combate, t = g.time, lv = this.pol.level, S = a.pose; q.tx = q.tz = q.sp = 0; q.yaw = undefined; q.k = 9; a.t += dt; a.fora = null;
    if (e.lu && C) { const s = C.sofre(e, dt); if (s) { this.larga(e); a.salto = null; if (a.modo === 'bate') this.muda(a, 'corre'); a.agT = a.prepT = 0; if (e.lu.ko && a.modo !== 'volta') this.muda(a, 'volta'); return s; } if (e.lu.ko && a.modo !== 'volta') { this.larga(e); this.muda(a, 'volta'); } }
    S.speed = e.sp; S.agarra = S.guarda = S.carga = 0; S.bloqueio = e.lu && t < e.lu.guardaAte ? 1 : 0; S.olha = undefined; if (a.salto) return this.noAr(e, dt); if (a.modo === 'segura') return this.segura(e, dt); /* sem o ver, só sabe onde o viram pela última vez */ const vem = a.ve || this.pol.sees, T = g.n?.dentro ? g.focus : vem || a.modo === 'volta' || a.modo === 'ronda' || this.fim ? pl.pos : this.pol.ult, dx = T.x - e.pos.x, dz = T.z - e.pos.z, D = Math.hypot(dx, dz) || 1e-3, yT = Math.atan2(dx, dz); if (this.fim || g.cut) { q.yaw = yT; return q; }
    if (a.modo === 'ronda') return this.ronda(e, dt); if (a.modo === 'volta') return this.volta(e, dt); if (lv <= 0) { this.muda(a, 'volta'); return q; } if (a.modo === 'sai') { if (a.t < 0.45) return q; this.muda(a, 'corre'); a.olhaT = 0; this.avisoAte ||= t + PE.aviso[lv]; this.apito(e); this.falaT = 0; this.diz(e, pl.car ? FALA.carro : FALA.avisa); }
    const arm = !this.quem.length && g.n?.m?.armas?.agente?.(e, dt, lv); if (arm) return arm; // gancho para as armas de fogo: devolve { tx, tz, sp, yaw } enquanto quiser mandar neste agente
    const alto = T.y - e.pos.y, ux = dx / D, uz = dz / D, corre = e.sp > 4.5; a.folgo = clamp(a.folgo + (corre ? -dt / PE.folgo[lv] : dt / 7), 0, 1); S.cansaco = clamp(0.7 - a.folgo, 0, 0.6); if (corre && a.folgo < 0.12 && !a.arfa) { a.arfa = true; this.diz(e, FALA.cansa, 0.6); } else if (a.folgo > 0.5) a.arfa = false;
    // Perdeu-o de vista, ou ele arrancou de carro: volta ao seu
    if (!vem && !g.n?.dentro && D < 2.4) { /* chegou ao sítio e não há ninguém: olha para os lados e desiste */ a.olhaT = (a.olhaT || 0) + dt; if (a.olhaT < 2.6) { q.yaw = e.yaw + Math.sin(a.olhaT * 3.2) * 0.9; q.k = 4; return q; } } else if (vem) a.olhaT = 0; if ((!vem && (t - a.viuT > (lv < 3 ? 7 : 10) + (a.vai || 0) || a.olhaT >= 2.6)) || D > 70 || (pl.car && pl.car.speed > 5 && D > 16)) { this.muda(a, 'volta'); this.diz(e, FALA.perdeu, 0.4); return q; }
    if (g.n?.dentro) { if (!(this.pol.casaT > 0)) { this.muda(a, 'volta'); this.falaT = 0; this.diz(e, FALA.casa, 0.7); return q; } if (D > 2.6) { q.tx = dx; q.tz = dz; q.sp = 3; } else { q.yaw = yT; this.diz(e, FALA.casa, dt * 0.12); } return q; } if (pl.car) return this.noCarro(e, pl.car, D, dt); if (a.modo === 'porta') this.larga(e); a.portaT = 0;
    const vel = lerp(PE.cansa[lv], PE.corre[lv], smooth(0, 0.45, a.folgo)) * a.forte * (t < a.lentoT ? 0.35 : 1), vai = (x, z, v) => { q.tx = x; q.tz = z; q.sp = v; return q; }, espera = () => { q.yaw = yT; return q; };
    if ((pl.swim && D < 14) || this.agua(e, ux, uz)) { this.diz(e, FALA.agua, dt * 0.4); return espera(); }
    // Em cima de alguma coisa: manda descer e, se não obedece, puxa-lhe o pé
    if (alto > 1.25 && D < 2.2) { S.olha = t1.copy(T).setY(T.y + 1); this.diz(e, FALA.alto, dt * 0.6); if (D < 1.75 && alto < 2.6 && pl.st === 'foot') a.altoT += dt; if (a.altoT > 2.8 && !g.dying) { a.altoT = 0; e.b.toca('empurrao', { cola: 0.08 }); pl.ragdoll(V(-ux * 2.6, 0.9, -uz * 2.6), V(-ux * 0.7, 0.2, -uz * 0.7), { zona: 'pernas', tensao: 0.95, min: 0.8 }); this.som('empurra', 0.8, T); } return D > 1.2 && !this.tapado(e, ux, uz) ? vai(dx, dz, 2) : espera(); } a.altoT = 0;
    // Caído no chão: chega-se, ajuda a levantar e segura
    if (pl.st === 'rag') { if (D < 1.35 && Math.abs(alto) < 1.4) { S.agarra = 0.5; if ((pl.b.ragStill || 0) > 0.3 && pl.ragT > 0.8 && !g.dying && t > this.livreT) { this.falaT = 0; this.diz(e, FALA.caido); pl.levanta(1.05); this.agarra(e, 0.45); } return espera(); } return vai(dx, dz, D < 3 ? 2.4 : vel); } if (pl.st !== 'foot' && pl.st !== 'ergue') return D < 1.6 ? espera() : vai(dx, dz, vel);
    if (a.modo === 'bate') { const r = a.r; if (r && e.b.acao === r.a) { q.k = 12; S.guarda = 'bastao'; if (!r.feito && D > 1.05) C.desliza(e, ux * 1.6 * dt, uz * 1.6 * dt); return espera(); } this.muda(a, 'corre'); }
    // Primeiro avisa: vem devagar, de braço no ar, e não agarra ninguém. Quem pára e espera, fala; quem foge ganha avanço. Bater num agente acaba com a paciência
    if (this.calmo(lv) && vem) {
      if (this.quietoT > 0.9 && t > this.livreT && Math.abs(alto) < 1.3) { if (D < 1.9) { this.aborda(e, lv); return espera(); } if (!this.L.some(o => o !== e && o.ag.modo === 'corre' && o.pos.distanceToSquared(T) < D * D)) return vai(dx, dz, D < 4 ? 1.7 : 2.6); return D > 4 ? vai(dx, dz, 2.2) : espera(); }
      if (t < this.avisoAte) { if (D < 5.5) { if (t > (a.manT || 0)) { a.manT = t + 2.4; e.gesto?.(POSE.manda, 1.5); } return D < 3.4 ? espera() : vai(dx, dz, 1.7); } return vai(dx, dz, D > 12 ? Math.min(vel, 4) : 2.8); }
    }
    // Bastão: só com duas estrelas ou mais, contra quem está a bater nos agentes, ou já a três
    const zanga = C && lv >= 2 && (t - this.agrT < 14 || lv >= 3), so = !this.quem.length; if (C) C.oponente(e, !!zanga && so && D < 7); if (zanga && so && D < 4) { this.bastao(e); S.guarda = 'bastao'; }
    if (zanga && so && D < 1.85 && D > 0.6 && t > a.batT && t > this.livreT - 0.6 && pl.st === 'foot' && Math.abs(alto) < 1.2 && !this.L.some(o => o !== e && (o.ag.modo === 'bate' || o.ag.prepT > 0))) { a.prepT += dt; S.carga = 0.6; q.k = 12; C.vemGolpe = t; if (a.prepT > 0.34) { a.prepT = 0; a.batT = t + rnd(2, 3.8); a.r = C.bate(e, 'bastonada', pl, { vel: 0.92 }); this.muda(a, 'bate'); this.diz(e, FALA.bate, 0.4); } return espera(); } a.prepT = 0;
    // Agarrar: estica os braços, dá um último passo e fecha as mãos
    if (t > this.livreT && t > a.espT && this.quem.length < 3) { if (D < 1.5 && Math.abs(alto) < 1.25) { a.agT += dt; S.agarra = 1; S.guarda = 0; if (D < BRACO && a.agT > 0.16) return this.tenta(e, ux, uz, dt) || espera(); return D > 0.75 ? vai(dx, dz, Math.max(3.1, Math.min(vel, pl.speed + 1.6))) : espera(); } a.agT = 0; }
    else if (D < 2.4) { if (D < 1.4) { if (C) C.desliza(e, -ux * 1.2 * dt, -uz * 1.2 * dt); S.speed = 1.2; } return espera(); }
    // Cercar: o mais perto vai direito, os outros vão pelos lados e cortam caminho
    let meu = 0, ang = 0, m = 1e9; for (const o of this.L) { if (o.ag.modo !== 'corre') continue; const d = o.pos.distanceToSquared(T); if (d < m) { m = d; ang = Math.atan2(o.pos.x - T.x, o.pos.z - T.z); } if (o !== e && d < D * D) meu++; }
    const lead = clamp(D / 7, 0, 1.1); let x = T.x + pl.vel.x * lead, z = T.z + pl.vel.z * lead; if (meu > 0) { const b = ang + (meu & 1 ? 2.1 : -2.1), r = clamp(D * 0.32, 0.55, 3.2); x += Math.sin(b) * r; z += Math.cos(b) * r; if (D < 9) this.diz(e, FALA.cerca, dt * 0.16); } else if (D > 5) this.diz(e, FALA.corre, dt * 0.18); return vai(x - e.pos.x, z - e.pos.z, D < 2.6 && pl.speed < 1 ? 3 : vel);
  }
  // As mãos fecham-se: quem esquivou ou levantou a guarda mesmo a tempo sacode o agente
  tenta(e, ux, uz, dt) {
    const g = this.g, a = e.ag, C = this.combate, t = g.time; a.agT = 0; if (C && t < C.invJ) { this.tonto(e, ux, uz, 2.4, 0.9); this.som('vento', 0.8, e.pos); return null; }
    if (C?.guardaOn && t - C.guardaT0 < 0.22 && !this.quem.length) { C.contraT = t + 1.4; this.tonto(e, -ux, -uz, 2.2, 1.1); this.som('bloqueio', 0.8, g.player.pos); return null; } return this.agarra(e) ? this.segura(e, dt) : null;
  }
  agua(e, ux, uz) { const c = this.g.city, x = e.pos.x + ux * 1.5, z = e.pos.z + uz * 1.5; return !c.inCity(x, z) && c.height(x, z) < SEA - 0.45; }
  tapado(e, x, z, l = 0.7, y = 0.6, fora = null) { return this.g.phys.cast(e.pos.x, e.pos.y + y, e.pos.z, x, 0, z, l, G.RAY_WHEEL, fora); }
  // Contorna paredes e carros: apalpa o caminho em frente e segue pelo lado mais livre. Muros baixos, passa-os por cima
  rumo(e, q, dt) {
    const a = e.ag; if (!(q.sp > 0) || !a || e.gone) { if (a) a.desv = 0; return q; } /* já tem um caminho à volta (gente/rodeios.js), ou está à espera dele: os palpites paravam-no nos cantos */ if (e.nav && (e.nav.v || e.nav.ped)) { a.desv = 0; return q; } const l = Math.hypot(q.tx, q.tz) || 1, x = q.tx / l, z = q.tz / l; if ((a.rumoT -= dt) < 0) {
      a.rumoT = 0.13 + Math.random() * 0.05; const alc = Math.min(l, 1.2 + e.sp * 0.3), F = a.fora, h = this.tapado(e, x, z, alc, 0.55, F); if (!h) { if (a.desv && (a.livre = (a.livre || 0) + 1) > 1) a.desv = 0; } else { a.livre = 0; if (e.sp > 2.4 && this.salta(e, x, z)) return q; const s = a.desv ? Math.sign(a.desv) : Math.random() < 0.5 ? 1 : -1; let m = null; for (const d of [0.55, 1.1, 1.65, 2.3]) { for (const k of [s, -s]) { const w = d * k, c = Math.cos(w), n = Math.sin(w); if (!this.tapado(e, x * c + z * n, z * c - x * n, alc * 0.85, 0.55, F)) { m = w; break; } } if (m !== null) break; } a.desv = m ?? 0; /* a apalpar há tempo de mais sem sair dali: que se procure o caminho a sério */ if (a.desv && g_t(this) - (a.desvT ||= g_t(this)) > 1.1) { a.desv = 0; a.desvT = 0; this.g.peds.pedeVolta?.(e, e.pos.x + q.tx, e.pos.z + q.tz); } if (!a.desv) a.desvT = 0; }
    } if (a.desv) { const c = Math.cos(a.desv), n = Math.sin(a.desv); q.tx = (x * c + z * n) * l; q.tz = (z * c - x * n) * l; } return q;
  }
  // Muro baixo entre ele e quem foge: passa-o com uma mão em cima
  salta(e, x, z) {
    const g = this.g, P = e.pos, h = g.phys.cast(P.x, P.y + 0.55, P.z, x, 0, z, 1.05, G.RAY_STATIC); if (!h) return false; const d = h.timeOfImpact, L = d + 1.25; if (g.phys.cast(P.x, P.y + 1.25, P.z, x, 0, z, L + 0.3, G.RAY_STATIC)) return false; const ex = P.x + x * L, ez = P.z + z * L, y = g.city.ground(ex, ez); if (Math.abs(y - P.y) > 0.9 || this.agua(e, x, z)) return false; const s = g.phys.cast(P.x + x * (d + 0.15), P.y + 1.25, P.z + z * (d + 0.15), 0, -1, 0, 1.2, G.RAY_STATIC); if (!s) return false; const b = g.phys.cast(ex, P.y + 1.25, ez, 0, -1, 0, 1, G.RAY_STATIC); if (b && 1.25 - b.timeOfImpact > 0.35) return false;
    e.ag.salto = { t: 0, d: 0.3 + L * 0.13, h: clamp(1.25 - s.timeOfImpact - 0.25, 0.15, 0.9), x: x * L, z: z * L, yaw: Math.atan2(x, z) }; e.b.toca('transpoe', { cola: 0.08, vel: 0.95 }); this.som('vento', 0.4, P); return true;
  }
  noAr(e, dt) { const s = e.ag.salto, q = this.q, u0 = Math.min(1, s.t / s.d); s.t += dt; const k = Math.min(1, s.t / s.d) - u0; e.pos.x += s.x * k; e.pos.z += s.z * k; q.yaw = s.yaw; q.k = 14; q.sp = 0; if (s.t >= s.d) { e.ag.salto = null; e.sp = 3.4; this.g.audio.step?.('sand'); } return q; }

  // A segurar: cada um do seu lado, com as mãos nos braços de quem apanhou
  segura(e, dt) {
    const g = this.g, pl = g.player, a = e.ag, q = this.q, P = pl.pos, S = a.pose, C = this.combate; for (const o of this.quem) { if (o === e) continue; const d = wrapAngle(a.ang - o.ag.ang); if (Math.abs(d) < 1.75) a.ang += (d >= 0 ? 1 : -1) * dt * 2.2; } const f = this.fim, r = f ? 0.6 : 0.7, k = 1 - Math.exp(-11 * dt), mx = (P.x + Math.sin(a.ang) * r - e.pos.x) * k, mz = (P.z + Math.cos(a.ang) * r - e.pos.z) * k; if (C) C.desliza(e, mx, mz); else { e.pos.x += mx; e.pos.z += mz; }
    S.agarra = f ? 0.6 : 1; S.speed = clamp(Math.hypot(mx, mz) / Math.max(dt, 1e-3), 0, 2); q.yaw = Math.atan2(P.x - e.pos.x, P.z - e.pos.z); q.k = 14; if (pl.st !== 'foot' && pl.st !== 'ergue') return q;
    // De que lado do corpo ficou: um agarra o braço direito, o outro o esquerdo
    const B = pl.b.bones, esq = Math.sin(a.ang - pl.yaw) > 0, H = a.mao, nx = Math.sin(a.ang), nz = Math.cos(a.ang); B[esq ? OSSOS.armL : OSSOS.armR].getWorldPosition(H.E); B[esq ? OSSOS.foreL : OSSOS.foreR].getWorldPosition(H.D); H.E.x += nx * 0.06; H.E.z += nz * 0.06; H.E.y -= 0.05; H.D.x += nx * 0.05; H.D.z += nz * 0.05; e.b.segura('E', H.E); e.b.segura('D', H.D); return q;
  }

  // Só com o carro parado: encosta-se à porta, abre-a e puxa quem conduz. Se arrancar a tempo, escapa
  noCarro(e, v, D, dt) {
    const g = this.g, a = e.ag, q = this.q, S = a.pose, t = g.time, cx = v.pos.x - e.pos.x, cz = v.pos.z - e.pos.z, yC = Math.atan2(cx, cz), vai = (x, z, s) => { q.tx = x; q.tz = z; q.sp = s; return q; };
    if (v.boat) { this.diz(e, FALA.agua, dt * 0.3); if (D > 6 && !this.agua(e, cx / D, cz / D)) return vai(cx, cz, 4); q.yaw = yC; return q; } if (v.speed > 1.4 || v.remoto) { if (a.modo === 'porta') { const u = a.portaT; this.larga(e); if (u > 0.25) { e.b.toca('cambaleia', { cola: 0.08 }); a.lentoT = t + 1; this.falaT = 0; this.diz(e, FALA.solto); g.hud.toast('Arrancaste a tempo.', 'bom'); } } a.portaT = 0; return D > 3 ? vai(cx, cz, v.speed < 7 ? 5.4 : 3) : (q.yaw = yC, q); }
    if (this.ladoV !== v || t > this.ladoT) { this.ladoV = v; this.ladoT = t + 1.5; this.ladoS = this.ladoPorta(v); } const outro = this.L.some(o => o !== e && o.ag.modo === 'porta'), s = this.ladoS, l = v.local(e.pos, t2), W = v.S.W / 2, F = v.S.L / 2, zp = 0.15, dono = !outro || a.modo === 'porta'; a.fora = v.body;
    // Dá a volta ao carro sem o atravessar: primeiro a ponta, depois a porta
    let lx = s * (W + (dono ? 0.42 : 1.5)), lz = dono ? zp : -F * 0.6; if (l.x * s < W * 0.6) { if (Math.abs(l.z) < F + 0.45) { lx = Math.sign(l.x || 1) * (W + 0.7); lz = (l.z > zp ? 1 : -1) * (F + 0.8); } else { lx = s * (W + 0.8); lz = Math.sign(l.z) * (F + 0.8); } } const p = v.world(t1.set(lx, 0, lz), t1), dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = Math.hypot(dx, dz);
    if (a.modo !== 'porta') { if (d > 0.42 || !dono || Math.abs(l.z - zp) > 0.7 || t < this.livreT || t < a.espT || this.parado < 0.3) { if (D < 9) this.diz(e, FALA.carro, dt * 0.5); if (d < 0.35) { q.yaw = yC; return q; } return vai(dx, dz, d > 4 ? 5.4 : d > 1 ? 3 : 1.8); } if (this.calmo(this.pol.level)) { if (this.quietoT > 1.2) this.aborda(e, this.pol.level); q.yaw = yC; return q; } this.muda(a, 'porta'); a.portaT = 0; this.falaT = 0; this.diz(e, FALA.carro); this.som('chapa', 0.3, e.pos); g.n?.ensina('preso'); }
    // Encostado à porta
    const u0 = a.portaT, pl = g.player; a.portaT += dt; q.yaw = yC; q.k = 12; S.agarra = 1; if (u0 < 0.45 && a.portaT >= 0.45) { if (anima(v) && v.asp.tem(nomePorta(s))) v.porta(nomePorta(s), PORTA + 0.4); else g.audio.porta?.('carro'); this.som('chapa', 0.45, e.pos); pl.cam.shake = Math.max(pl.cam.shake, 0.5); } const H = a.mao, f = smooth(0.4, PORTA, a.portaT), wx = s * (W * (1 + f * 0.25)); v.world(t1.set(wx, 0.86, zp + 0.1), H.E); v.world(t1.set(wx, 0.95, zp - 0.22), H.D); e.b.segura('E', H.E); e.b.segura('D', H.D); if (a.portaT > 0.6) { const w = v.world(t1.set(s * (W + 0.42 + f * 0.75), 0, zp), t1), k = 1 - Math.exp(-9 * dt); e.pos.x += (w.x - e.pos.x) * k; e.pos.z += (w.z - e.pos.z) * k; } if (a.portaT < PORTA) return q;
    this.larga(e); a.portaT = 0; const B = pl.b, vivo = anima(v) && B.sent?.v === v, de = vivo && foto(B, v), eF = vivo && B.sent.e; if (vivo && B.pas) B.pas = null; pl.exit(vivo ? { s, x: W + 0.55, z: zp - 0.3, yaw: s * 1.2 } : undefined); if (vivo && pl.st === 'foot') new Passagem(B, v, { s, de, eF, dentro: false, dur: 0.55, dobra: 0.8 }); pl.speed = 0; const yaw = Math.atan2(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z); pl.yaw = yaw; pl.b.toca('puxado', { cola: 0.05 }); if (this.agarra(e, 0.4)) { this.deCarro = true; pl.agarrado.vx = Math.sin(yaw) * 1.4; pl.agarrado.vz = Math.cos(yaw) * 1.4; } return q;
  }
  ladoPorta(v) { for (const s of [1, -1]) { const d = t2.set(s, 0, 0).applyQuaternion(v.quat); if (!this.g.phys.cast(v.pos.x, v.pos.y + 0.9, v.pos.z, d.x, d.y, d.z, v.S.W / 2 + 0.9, G.RAY_STATIC)) return s; } return 1; }

  // Volta ao carro-patrulha e entra; sem carro, vai-se embora a pé
  volta(e, dt) {
    const g = this.g, a = e.ag, q = this.q, u = a.u, v = u?.v, P = g.focus, longe = e.pos.distanceTo(P); this.combate?.oponente(e, false); a.pose.tonto = e.lu?.ko ? clamp(1.1 - a.t / 5, 0, 1) : 0; if ((longe > 34 && !g.traffic.visible(e.pos.x, e.pos.y, e.pos.z)) || longe > 95 || a.t > 40) { this.tira(e); return q; } if (e.lu?.ko && a.t < 1.2) return q;
    if (this.pol.level > 0 && a.ve && !e.lu?.ko && a.t > 2.5 && !(g.player.car?.speed > 5) && longe < 32) { this.muda(a, 'corre'); return q; } if (!v || v.removed || v.dead || v.driver !== u.d || v.pos.distanceTo(e.pos) > 60) { a.u = null; if (!a.vai) { const y = Math.atan2(e.pos.x - P.x, e.pos.z - P.z) + rnd(-0.5, 0.5); a.vai = [Math.sin(y), Math.cos(y)]; } q.tx = a.vai[0] * 3; q.tz = a.vai[1] * 3; q.sp = 1.5; return q; }
    a.fora = v.body; const l = v.local(e.pos, t2), W = v.S.W / 2, p = v.world(t1.set((l.x >= 0 ? 1 : -1) * (W + 0.45), 0, 0.15), t1), dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = Math.hypot(dx, dz); if (d < 0.5 && v.speed < 1.5) { this.som('chapa', 0.3, p); g.audio.porta?.('carro'); this.tira(e); return q; } q.tx = dx; q.tz = dz; q.sp = e.lu?.ko ? 1.1 : d < 1.2 ? 1.6 : this.pol.level > 0 ? 4.6 : 2.2; return q;
  }
  // Uma maka na rua: vai lá, separa e manda circular
  ronda(e, dt) {
    const g = this.g, a = e.ag, q = this.q, o = this.pol.oc, C = this.combate; if (this.pol.level > 0) { this.muda(a, 'corre'); return q; } if (!o || a.t > 45) { this.muda(a, 'volta'); return q; } let x = o.x, z = o.z, alvo = null; if (C) for (const p of C.lutam) if (p !== e && !p.gone && p.lu.hostil && Math.hypot(p.pos.x - o.x, p.pos.z - o.z) < 25) { alvo = p; x = p.pos.x; z = p.pos.z; break; } const dx = x - e.pos.x, dz = z - e.pos.z, d = Math.hypot(dx, dz); if (d > 2.6 && !a.falou) { q.tx = dx; q.tz = dz; q.sp = alvo ? 4.6 : 2.4; return q; } q.yaw = Math.atan2(dx, dz);
    if (!a.falou) { a.falou = a.t; this.falaT = 0; this.diz(e, FALA.ronda); this.apito(e); e.b.toca('empurrao', { cola: 0.12, vel: 0.8 }); if (C) for (const p of [...C.lutam]) if (p.lu.hostil && p.lu.alvo !== g.player && p.pos.distanceTo(e.pos) < 12) C.desiste(p); } if (a.t - a.falou > 3.2) { o.feito = true; this.muda(a, 'volta'); } return q;
  }
}
