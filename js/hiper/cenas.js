// Com o carrinho: tirar da prateleira para o cesto, pô-lo de volta, e a conta na caixa — descarregar para o tapete, a caixa passa
// tudo, paga-se de mão em mão, e os sacos voltam para o cesto. Os gestos comuns são os das lojas (js/lojas/balcao.js).
import * as THREE from 'three';
import { NaLoja, Compra, FALA } from '../lojas/balcao.js';
import { TAMPO, SITIO } from '../lojas/sala.js';
import { COISA, malha, naMao } from '../lojas/lista.js';
import { inclina } from '../gente/gestos.js';
import { ALTO } from '../interior.js';
import { clamp, damp, dampAngle, smooth, wrapAngle } from '../util.js';
import { Carrinho, chegaA, geoSaco, ASAS, LADO } from './carrinho.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, random, ceil } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
const A = V(), P = V(), D = V(), F = V(), L = V(), C = V(), PRAT = { d: 2.5, a: 0.95, f: 56, s: -1 }, CAIXA = { d: 2.9, a: 1.15, f: 54, s: 1 };
const eixos = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); }, em = (o, R, f, l, h) => o.set(R.x + F.x * f + L.x * l, R.y + h, R.z + F.z * f + L.z * l);

// O que está mais à mão de quem empurra: ao lado do cesto ou logo à frente dele; conta para que lado se olha
function aFrente(s, c) {
  const g = s.g, X = c.x - s.O.x, Z = c.z - s.O.z, cam = g.player.cam.yaw; eixos(c.yaw); const olha = sin(cam) * L.x + cos(cam) * L.z, perto = !!c.volta && c.ult; let b = null, m = 1.5;
  for (const q of s.prod) { const dx = q.pe[0] - X, dz = q.pe[1] - Z, f = dx * F.x + dz * F.z, l = dx * L.x + dz * L.z; if (abs(l) > 1.5 || f > 1.35 || f < -1.2 || (f > 0.75 && abs(l) > 0.8)) continue; const k = abs(f + 0.15) + abs(l) * 0.22 - (abs(l) > 0.3 ? Math.sign(l) * olha * 0.5 : 0) - (perto === q ? 1.2 : 0); if (k < m) { m = k; b = q; } } return b;
}

// ---------- Prateleira ----------
export class TiraCarro extends NaLoja {
  constructor(p, L0, s, c, q, volta) {
    const o = V(s.O.x + q.p[0], ALTO + q.p[1], s.O.z + q.p[2]); super(p, L0, s, { pos: o, st: 'idle', escala: 1 }); this.c = c; this.mE = c.mE; this.mD = c.mD; this.q = q; this.o = COISA[q.id]; this.volta = !!volta; const i = volta ? q.M.findIndex(m => !m.visible) : q.M.findIndex(m => m.visible); this.m = q.M[max(0, i)]; this.a = this.S(V(), this.m.position.x, this.m.position.y + this.o.h * 0.52, this.m.position.z); this.cF = this.a.clone(); this.vis = V(); /* mais baixo do que a anca: dobra-se os joelhos */ this.fundo = clamp((0.82 - (this.a.y - ALTO)) / 0.5, 0, 0.9); this.inc = c.inc || 0; /* o que está mais ao fundo pede que se debruce mais */ this.dobra = 0.2 + clamp((hypot(q.p[0] - q.pe[0], q.p[2] - q.pe[1]) - 0.42) * 1.3, 0, 0.3); this.f = 'chega'; c.volta = 1; c.ult = q; this.abre();
  }
  get foco() { return this.cF; } get plano() { return PRAT; }
  // O carrinho chega-se para lá se estiver onde a pessoa tem de ficar
  abre() {
    const { c, s, q } = this, X = q.pe[0] + s.O.x, Z = q.pe[1] + s.O.z; eixos(c.yaw); const dx = X - c.x, dz = Z - c.z, l = dx * L.x + dz * L.z, f = dx * F.x + dz * F.z; this.cx = c.x; this.cz = c.z; if (abs(l) > LADO - 0.04 || abs(f) > 0.86) return;
    const T = [[-Math.sign(l || 1) * (LADO - abs(l)), 0], [0, f - 0.9], [Math.sign(l || 1) * (LADO + abs(l)), 0]].map(([a, b]) => [c.x + L.x * a + F.x * b, c.z + L.z * a + F.z * b]).sort((a, b) => hypot(a[0] - c.x, a[1] - c.z) - hypot(b[0] - c.x, b[1] - c.z)); for (const [x, z] of T) if (c.livre(x, c.y, z, c.yaw)) { this.cx = x; this.cz = z; return; }
  }
  // Anda até ao sítio sem passar por cima do cesto
  vai(dt) { const { c, s, q, p } = this, X = q.pe[0] + s.O.x, Z = q.pe[1] + s.O.z; c.x = damp(c.x, this.cx, 9, dt); c.z = damp(c.z, this.cz, 9, dt); c.poe(); eixos(c.yaw); const dx = X - c.x, dz = Z - c.z, [x, z, fim] = c.rumo(dx * L.x + dz * L.z, dx * F.x + dz * F.z), e = this.ate(dt, x - s.O.x, z - s.O.z, q.py, 2.6, fim ? 0 : 0.3); return fim ? e : 1 + e; }
  passo(dt, locked) { Object.getPrototypeOf(NaLoja.prototype).passo.call(this, dt * 1.24, locked); }
  ate(dt, x, z, yaw, v, r) { return chegaA(this, dt, this.s.O.x + x, this.s.O.z + z, yaw, v, r); }
  corpo(dt, fecha = 0, inc = 0.06, olha = this.a) { this.pose(dt, { olha, fecha, dir: this.dir, colhe: this.f === 'mete' || this.f === 'doCarro' ? 0 : this.fundo * (this.f === 'chega' ? 0.4 : 1) }); this.maos(dt, inc); }
  parado(dt, yaw = this.q.py) { return this.ate(dt, this.q.pe[0], this.q.pe[1], yaw); }
  chega(dt) { const d = this.vai(dt); if (d < 0.5) this.naCoisa(9); else { this.mE.solta(8); this.mD.solta(8); } this.corpo(dt); if ((d < 0.09 && abs(wrapAngle(this.q.py - this.p.yaw)) < 0.35) || (this.ft > 2 && d < 0.35)) this.muda(this.volta ? 'doCarro' : 'mao'); else if (this.ft > 2.2) this.larga(); }
  naCoisa(k = 16) { eixos(this.p.yaw); if (this.volta && this.f === 'chega') { this.mD.solta(8); return; } if (this.q.id === 'pao' || this.o.w > 0.24) { A.copy(this.a); A.y += this.o.h * 0.5; this.mD.vai(A, P.copy(BAIXO), D.copy(F), k); } else { A.copy(this.a).addScaledVector(L, -(this.o.w / 2 + 0.008)).addScaledVector(F, -0.012); this.mD.vai(A, P.copy(L).addScaledVector(F, 0.15), D.copy(F).addScaledVector(L, 0.25), k); } }
  // As coisas pesadas levam-se com as duas mãos
  outra(k = 14) { if (this.o.w < 0.17 && this.o.h < 0.26) { this.mE.solta(8); return; } eixos(this.p.yaw); this.p.b.bones[10].localToWorld(A.set(0, -0.09, 0)); A.addScaledVector(L, this.o.w + 0.03); this.mE.vai(A, P.copy(L).negate().addScaledVector(CIMA, 0.4), D.copy(F), k); }
  mao(dt) { const t = this.ft; this.parado(dt); this.naCoisa(); this.corpo(dt, t > 0.16 ? 2 : 0, this.dobra); if ((this.fD < 0.08 && t > 0.13) || t > 0.6) { this.m.visible = false; this.pegaNa(); this.g.audio.burst?.(0.05, 2400, 1200, 0.07, 'bandpass', 1.2); this.muda('mete'); } }
  pegaNa() { this.item = naMao(this.g, this.q.id, 'D'); this.p.b.bones[10].add(this.item); }
  // Meia volta para o cesto: a coisa entra por cima
  aoCesto(dt, k, h) { const { c, p } = this; c.sitio(C, k, h); this.vis.copy(C); this.parado(dt, atan2(C.x - p.pos.x, C.z - p.pos.z)); eixos(p.yaw); A.copy(C); this.mD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.5), D.copy(F).addScaledVector(BAIXO, 0.5), 13); }
  mete(dt) { const t = this.ft, k = this.k ??= max(0, this.c.vaga()); this.aoCesto(dt, k, t < 0.28 ? 0.74 : 0.52); if (this.item) this.outra(); else this.mE.solta(8); this.corpo(dt, this.item ? 2 : 0, 0.36 * smooth(0.1, 0.4, t), this.vis); if ((t > 0.34 && this.fD < 0.09 || t > 0.62) && this.item) { this.item.getWorldPosition(C); this.soltaCoisa(); this.c.cai(this.c.mete(this.q.id), C); this.L.meteu(this.s, this.q.id); this.g.audio.golpe?.('corpo', 0.1, this.c.x, this.c.y + 0.6, this.c.z); this.g.audio.burst?.(0.07, 2300, 1300, 0.05, 'bandpass', 2.4); this.feitoT = t; } if (this.feitoT && t > this.feitoT + 0.1) { this.c.aoPunho(0.75); this.acaba(); } }
  doCarro(dt) { const t = this.ft, i = this.c.itens.findLast(q => q.id === this.q.id), k = this.k ??= i?.k ?? 0; this.aoCesto(dt, k, t < 0.2 || this.item ? 0.6 : 0.24); this.corpo(dt, this.item ? 2 : 0, this.item ? 0.2 : 0.5, this.vis); if ((t > 0.34 && this.fD < 0.12 || t > 0.62) && !this.item) { if (!this.c.tira(this.q.id)) { this.larga(); return; } this.L.tirou(this.s, this.q.id); this.pegaNa(); this.feitoT = t; this.g.audio.burst?.(0.07, 2100, 1200, 0.05, 'bandpass', 2.2); } if (this.feitoT && t > this.feitoT + 0.12) this.muda('poe'); }
  poe(dt) { const t = this.ft; this.parado(dt); this.naCoisa(14); this.outra(); this.corpo(dt, t < 0.34 ? 2 : 0, this.dobra); if ((this.fD < 0.08 && t > 0.24) || t > 0.8) { this.soltaCoisa(); this.m.visible = true; this.g.audio.burst?.(0.04, 900, 500, 0.07, 'bandpass', 1.1); this.c.aoPunho(0.5); this.acaba(); } }
  // As mãos ficam com o carrinho, que as leva de volta à barra
  soltaMaos() { this.c.inc = this.inc; if (this.p.b.rag) this.c.larga(true); }
  larga() { if (this.acabou) return; const tinha = !!this.item; this.soltaCoisa(); if (tinha) { if (this.volta) this.m.visible = true; else { this.c.mete(this.q.id); this.L.meteu(this.s, this.q.id); } } this.c.aoPunho(0); this.acaba(); }
}

// ---------- Na caixa ----------
// Tudo no referencial da caixa: x ao longo do balcão, para a porta; z para quem compra. O carrinho fica a par do balcão e a pessoa entre os dois
const PARA = [0.3, 0.24], TAPETE = [-0.06, -0.42], ENSACA = [1.94, -0.42], AOCESTO = [0.92, -0.44], SACOS = [2.0, -1.0], LEITOR = 0.86;
export class CompraCarro extends Compra {
  constructor(p, L0, s, c, fim) {
    super(p, L0, s, fim); this.c = c; this.mE = c.mE; this.mD = c.mD; c.volta = 1; const n = this.itens.length; this.trip = min(5, ceil(n / 2)); this.cada = ceil(n / this.trip); this.pousados = 0; this.fila = []; this.passados = 0; this.sac = []; this.nS = clamp(ceil(n / 6), 1, 4); this.dS = clamp(3.4 / n, 0.15, 0.46); this.tS = 0; this.yC = wrapAngle(this.fr.r + PI / 2); this.gr = new THREE.Group(); this.gr.position.copy(this.S(A, 0, 0, 0)); this.gr.rotation.y = this.fr.r; this.g.scene.add(this.gr); this.f = 'encosta'; this.c0 = [c.x, c.z, c.yaw]; /* o lado do cesto virado para o balcão */ this.lA = 0.14; this.inc = c.inc || 0;
  }
  get plano() { return CAIXA; }
  corpo(dt, inc = 0) { this.pose(dt, { olha: this.ve(), dir: this.f === 'encosta' ? 0 : this.dir, fecha: (this.nota ? 2 : 0) | (this.punhos || 0) }); this.maos(dt, inc); /* a última coisa ainda escorrega até ao saco enquanto se paga */ if (this.f !== 'descarrega' && this.fila.length) this.tapete(dt); }
  ve() { return /^(regista|gaveta)$/.test(this.f) ? this.S(this.vis, 0.9, TAMPO + 0.2, -1.1) : this.f === 'descarrega' && this.olho ? this.vis.copy(this.olho) : this.f === 'ensaca' ? this.vis.copy(this.olho || this.e.pos) : this.cara(this.e, this.vis); }
  // O carrinho entra no corredor da caixa empurrado por quem compra
  encosta(dt) {
    const { c, p } = this, t = this.ft, u = smooth(0, 1, t / 0.85); this.S(C, PARA[0], 0, PARA[1]); const [x0, z0, y0] = this.c0; c.x = x0 + (C.x - x0) * u; c.z = z0 + (C.z - z0) * u; c.yaw = y0 + wrapAngle(this.yC - y0) * u; c.poe(); c.punho(A); const R0 = p.pos, dx = A.x - R0.x, dz = A.z - R0.z, m = p.desloca(dx * min(1, dt * 14), -2 * dt, dz * min(1, dt * 14)); p.speed = dt > 0 ? min(3, hypot(m.x, m.z) / dt) : 0; p.vel.set(0, 0, 0); p.yaw = dampAngle(p.yaw, c.yaw, 14, dt); this.punhos = 3; c.barra(16); this.corpo(dt, 0.05); c.rodas(dt, p.speed); this.olhaPara(); if (!this.saudou) { this.saudou = true; this.diz(FALA.tudo, 1.6); } if (t > 0.95) { this.punhos = 0; this.muda('descarrega'); this.vz = 0; this.fase = 'vai'; this.tt = 0; }
  }
  // Da pessoa até um ponto junto ao balcão, a contornar o carrinho
  ir(dt, x, z, yaw, v = 2.8) { const c = this.c; this.S(C, x, 0, z); eixos(c.yaw); const dx = C.x - c.x, dz = C.z - c.z, [X, Z, fim] = c.rumo(dx * L.x + dz * L.z, dx * F.x + dz * F.z), e = chegaA(this, dt, X, Z, yaw, v, fim ? 0 : 0.3); return fim ? e : 1 + e; }
  // Do cesto para o tapete, às braçadas; a caixa já vai passando
  descarrega(dt) {
    const { c, p } = this, g = this.g; this.tt += dt; const t = this.tt; const longe = this.ir(dt, TAPETE[0], TAPETE[1], this.fase === 'poe' ? this.R0 + 0.25 : this.R0 - 2.3);
    if (this.fase === 'vai') { this.mE.solta(9); this.mD.solta(9); this.olho = c.sitio(this.o1 ||= V(), 7, 0.1); if (longe < 0.12 && t > 0.2) { this.fase = 'tira'; this.tt = 0; } }
    else if (this.fase === 'tira') { const q = c.itens[c.itens.length - 1]; c.sitio(C, q ? q.k : 7, 0.3); /* ao que está do lado de cá, que os braços não chegam ao fundo */ A.set(C.x - p.pos.x, 0, C.z - p.pos.z); if (A.length() > 0.56) { A.setLength(0.56); C.x = p.pos.x + A.x; C.z = p.pos.z + A.z; } this.olho = (this.o1 ||= V()).copy(C); eixos(p.yaw); A.copy(C).addScaledVector(L, -0.1); this.mD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.6), D.copy(F).addScaledVector(BAIXO, 0.6), 15); A.copy(C).addScaledVector(L, 0.12); this.mE.vai(A, P.copy(L).negate().addScaledVector(BAIXO, 0.6), D.copy(F).addScaledVector(BAIXO, 0.6), 15); if (t > 0.26 && this.fD < 0.21 || t > 0.6) { this.nasMaos = []; for (let i = 0; i < this.cada && c.itens.length; i++) { const w = c.itens[c.itens.length - 1]; c.tira(w.id); this.nasMaos.push(w.id); } this.seguraDuas(); g.audio.burst?.(0.08, 2000, 1000, 0.06, 'bandpass', 1.6); this.fase = 'poe'; this.tt = 0; } }
    else if (this.fase === 'poe') { this.olho = this.S(this.o1 ||= V(), -0.5, TAMPO, -1.02); eixos(p.yaw); const h = t < 0.2 ? 0.3 : 0.12; this.S(A, -0.34, TAMPO + h, -0.98); this.mD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.3), D.copy(F).addScaledVector(BAIXO, 0.3), 13); this.S(A, -0.66, TAMPO + h, -0.98); this.mE.vai(A, P.copy(L).negate().addScaledVector(BAIXO, 0.3), D.copy(F).addScaledVector(BAIXO, 0.3), 13); if (t > 0.3 && this.fD < 0.12 || t > 0.6) { this.largaDuas(); for (const [i, id] of this.nasMaos.entries()) this.noTapete(id, -0.34 - (i % 2) * 0.3 - (i >> 1) * 0.12); this.nasMaos = null; g.audio.golpe?.('corpo', 0.08, p.pos.x, p.pos.y + 1, p.pos.z); this.fase = c.itens.length ? 'tira' : 'fim'; this.tt = 0; } }
    else { this.mE.solta(8); this.mD.solta(8); this.olho = null; if (this.passados >= this.itens.length) { this.s.poeVisor(this.total); this.muda('pede'); return; } if (t > 0.35) this.ir(dt, 0.4, TAPETE[1], this.R0); }
    this.punhos = this.nasMaos ? 3 : 0; this.corpo(dt, this.fase === 'tira' ? 0.4 : this.fase === 'poe' ? 0.18 : 0.02); this.tapete(dt);
  }
  seguraDuas() { const [a, b] = this.nasMaos; if (a) { this.nD = naMao(this.g, a, 'D'); this.p.b.bones[10].add(this.nD); } if (b) { this.nE = naMao(this.g, b, 'E'); this.p.b.bones[7].add(this.nE); } }
  largaDuas() { this.nD?.removeFromParent(); this.nE?.removeFromParent(); this.nD = this.nE = null; }
  noTapete(id, x) { const o = COISA[id], m = malha(this.g, id), n = this.pousados++, z = -0.97 - (n % 2) * 0.17; if (o.h > 0.24) m.rotation.set(0, 0, PI / 2); m.position.set(x + (o.h > 0.24 ? o.h / 2 : 0), TAMPO + (o.h > 0.24 ? o.w * 0.3 : 0), z); this.gr.add(m); this.fila.push({ id, m, x, f: 'fila', t: 0, dx: o.h > 0.24 ? o.h / 2 : 0 }); }
  // O tapete puxa para o leitor; cada coisa passa, apita e escorrega até ao saco
  tapete(dt) {
    const s = this.s, a = this.g.audio; this.tS -= dt; let lim = 0.3; const vivo = this.fila.find(q => q.f === 'mao');
    for (const q of this.fila) {
      if (q.f === 'fila') { const v = min(0.95 * dt, max(0, lim - q.x)); q.x += v; lim = q.x - 0.13; q.m.position.x = q.x + q.dx; if (q.x > 0.2 && !vivo && this.tS <= 0) { q.f = 'mao'; q.t = 0; this.tS = this.dS; this.act = q; } }
      else if (q.f === 'mao') { q.t += dt / this.dS; const u = min(1, q.t); q.m.position.x = q.dx + q.x + (LEITOR + 0.12 - q.x) * smooth(0, 0.85, u); q.m.position.y = max(q.m.position.y, TAMPO + 0.05 * sin(u * PI)); if (u > 0.55 && !q.bip) { q.bip = true; this.soma += this.L.custa(q.id, s); s.poeVisor(this.soma, COISA[q.id].n); a.tone?.(1750, 1750, 0.06, 0.045, 'square'); } if (u >= 1) { q.f = 'corre'; q.t = 0; q.x0 = q.m.position.x; q.y0 = q.m.position.y; this.passados++; } }
      else if (q.f === 'corre') { q.t += dt * 2.6; const u = min(1, q.t), k = min(this.nS - 1, (this.meteu ||= 0) / 6 | 0), X = SACOS[0] + k * 0.2; q.m.position.x = q.x0 + (X - q.x0) * u; q.m.position.y = q.y0 + (u > 0.6 ? sin((u - 0.6) / 0.4 * PI) * 0.36 : 0); if (u >= 1) { q.f = 'fim'; q.m.removeFromParent(); this.meteu++; a.burst?.(0.05, 1500, 600, 0.05, 'bandpass', 0.8); if (!this.sac[k]) { const m = this.sac[k] = new THREE.Mesh(geoSaco(this.c.H, k), this.g.M.prop); m.castShadow = true; m.position.set(X, TAMPO, SACOS[1] - 0.02 * k); m.rotation.y = PI / 2; this.gr.add(m); } } }
    }
  }
  la(dt) { return this.ir(dt, SITIO.cliente[0], -0.42, this.R0); }
  pede(dt) { if (this.la(dt) > 0.3 && this.ft < 0.5 && !this.feito) { this.ft = 0; this.tt += dt; this.corpo(dt); this.olhaPara(); if (this.tt < 2.2) return; } super.pede(dt); }
  // Um saco em cada mão, meia volta, e para dentro do cesto
  leva(dt) { this.muda('ensaca'); this.ensaca(dt); }
  ensaca(dt) {
    const { c, p } = this, g = this.g; if (!this.disse2) { this.disse2 = true; this.tt = 0; this.fase = 'pega'; this.diz((FALA.obrigado[(random() * FALA.obrigado.length) | 0]).replace('Obrigado', this.e.mulher ? 'Obrigada' : 'Obrigado'), 2.4); } this.tt += dt; const t = this.tt, V1 = this.sac.filter(m => m?.parent === this.gr), dois = V1.length > 1; this.olhaPara();
    if (this.fase === 'pega') { const d = this.ir(dt, ENSACA[0], ENSACA[1], this.R0); eixos(p.yaw); const X = V1[0]?.position.x ?? SACOS[0], Y = V1[1]?.position.x; this.olho = this.S(this.o1 ||= V(), X, TAMPO + 0.3, SACOS[1]); if (d < 0.4) { this.S(A, X, TAMPO + ASAS + 0.02, SACOS[1]); this.mE.vai(A, P.copy(L).negate().addScaledVector(BAIXO, 0.3), D.copy(BAIXO).addScaledVector(F, 0.5), 13); if (dois) { this.S(A, Y, TAMPO + ASAS + 0.02, SACOS[1]); this.mD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.3), D.copy(BAIXO).addScaledVector(F, 0.5), 13); } else this.mD.solta(8); } if (d < 0.14 && t > 0.3 && this.fE < 0.16 || t > 1.7) { this.nas = []; for (const [i, m] of V1.slice(0, 2).entries()) { g.scene.attach(m); this.nas.push([m, i ? 10 : 7]); } this.fase = 'vira'; this.tt = 0; g.audio.burst?.(0.12, 3000, 1300, 0.06, 'highpass', 0.6); } this.punhos = 0; }
    else if (this.fase === 'vira') { const d = this.ir(dt, AOCESTO[0], AOCESTO[1], this.R0 + 2.35); eixos(c.yaw); C.set(c.x + F.x * 0.3 + L.x * this.lA, c.y, c.z + F.z * 0.3 + L.z * this.lA); if (d > 0.3) this.tt = min(this.tt, 0.12); this.olho = (this.o1 ||= V()).copy(C).setY(c.y + 0.9); eixos(p.yaw); const h = d > 0.3 || t < 0.34 ? 1.34 : 1.04, k = 12; A.copy(C); A.y = c.y + h; A.addScaledVector(L, 0.1); this.mE.vai(A, P.copy(L).negate().addScaledVector(BAIXO, 0.3), D.copy(BAIXO).addScaledVector(F, 0.5), k); if (this.nas.length > 1) { A.copy(C); A.y = c.y + h; A.addScaledVector(L, -0.16); this.mD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.3), D.copy(BAIXO).addScaledVector(F, 0.5), k); } this.punhos = 3; if (t > 0.6) { for (const [m] of this.nas) { m.removeFromParent(); c.ensaca(this.metidos = (this.metidos ?? -1) + 1); } this.nas = null; g.audio.golpe?.('corpo', 0.12, c.x, c.y + 0.6, c.z); this.punhos = 0; if (this.sac.some(m => m?.parent === this.gr)) { this.fase = 'pega'; this.tt = 0; } else { c.aoPunho(0.1); this.acaba(); return; } } }
    this.corpo(dt, this.fase === 'vira' ? (this.tt > 0.3 ? 0.36 : 0.08) : 0.16); this.pendura();
  }
  pendura() { if (this.nas) for (const [m, o] of this.nas) { this.p.b.bones[o].localToWorld(A.set(0, -0.09, 0)); m.position.set(A.x, A.y - ASAS, A.z); m.rotation.set(0, this.p.yaw + PI / 2, 0); } }
  soltaMaos() { this.c.inc = this.inc; if (this.p.b.rag) this.c.larga(true); }
  // Desistiu: o que ainda não está pago volta ao cesto; o que está, vai em sacos para lá
  larga() { if (this.acabou) return; this.c.aoPunho(0); this.acaba(); }
  acaba() {
    if (this.acabou) return false; const c = this.c; this.largaDuas(); for (const [m] of this.nas || []) m.removeFromParent(); this.nas = null; this.gr.removeFromParent(); if (this.pago) { c.esvazia(); for (let k = (this.metidos ?? -1) + 1; k < this.nS; k++) c.ensaca(k); } else { c.esvazia(); for (const id of this.itens) c.mete(id); } return super.acaba();
  }
  // ---- Quem está à caixa ----
  vitima(b, dt) {
    const f = this.f; if (f !== 'descarrega') { if (f === 'encosta' || f === 'ensaca') { this.vE.solta(8); if (f === 'ensaca' && this.tt > 0.1 && this.tt < 1 && !this.metidos) { eixos(b.root.rotation.y); em(A, b.root.position, 0.3, -0.24, 1.36); this.vD.vai(A, P.copy(F), D.copy(CIMA).addScaledVector(L, sin(this.t * 16) * 0.3), 12); } else this.vD.solta(8); this.fV = this.vE.faz(b, dt); this.vD.faz(b, dt); return; } super.vitima(b, dt); return; }
    eixos(b.root.rotation.y); const q = this.fila.find(w => w.f === 'mao'), n = this.fila.find(w => w.f === 'fila'); if (q || n) { const m = (q || n).m.position; this.S(A, q ? m.x - 0.05 : max(0.22, min(m.x, 0.34)), TAMPO + 0.1, -1.14); this.vD.vai(A, P.copy(L).addScaledVector(BAIXO, 0.5), D.copy(F).addScaledVector(BAIXO, 0.35), 19); this.olhaPara(q ? m.x : 0.3, TAMPO + 0.05, -1.05); } else { this.vD.solta(8); this.olhaPara(); }
    if (q && q.t > 0.5) { this.S(A, 1.22, TAMPO + 0.1, -1.12); this.vE.vai(A, P.copy(L).negate().addScaledVector(BAIXO, 0.6), D.copy(F).addScaledVector(L, -0.2), 14); } else { this.S(A, 1.12, TAMPO + 0.06, -1.24); this.vE.vai(A, P.copy(BAIXO), D.copy(F), 10); } inclina(b, 0.09); this.fV = this.vE.faz(b, dt); this.vD.faz(b, dt);
  }
}
// O que as lojas pedem a quem leva o cesto (js/mod/lojas.js)
Object.assign(Carrinho.prototype, {
  aFrente(s) { return aFrente(s, this); },
  cena(s, q, volta) { return new TiraCarro(this.g.player, this.g.n.m.lojas, s, this, q, volta); },
  compra(s, fim) { return new CompraCarro(this.g.player, this.g.n.m.lojas, s, this, fim); },
});
