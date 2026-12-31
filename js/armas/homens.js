// Gente armada: agentes que sacam da pistola quando a coisa é séria e adversários com arma de fogo. Uns e outros avisam
// antes, disparam em rajadas curtas, à vez, e falham mais quem se mexe. Quem guarda a arma e fica parado deixa de levar tiros.
import { maoFora } from '../carros/sentado.js';
import * as THREE from 'three';
import { G } from '../physics.js';
import { GB, col } from '../geo.js';
import { clamp, wrapAngle } from '../util.js';
import { ARMA } from './lista.js';
import { monta } from './modelos.js';
import { NaMao } from './mao.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0], t1 = V(), t2 = V(), t3 = V(), DE = V();
const FALA = {
  larga: ['Larga a arma! Mãos no ar!', 'Arma no chão! Já!', 'Polícia! Larga isso!', 'Mãos onde eu as veja!'], carro: ['Pára o carro! Mãos no volante!', 'Desliga o motor e sai!'], fogo: ['Está a disparar! Cubram-se!', 'Tiros! Tiros!', 'Cuidado com esse!'], recarga: ['A recarregar!', 'Cobre-me aí!'], rende: ['Assim está melhor. Quieto aí!', 'Não te mexas!', 'Ninguém dispara! Está a render-se.'],
};
// Quanto tira cada bala de quem não é o jogador, já com a distância e a sorte fora da conta
const FERE = { bengo: 9, cunene: 15, marimbondo: 6, pacaca: 3.4, quissama: 9, namibe: 28 };
// Por nível: quantos disparam ao mesmo tempo, tiros por rajada, pausa entre rajadas e abertura
const NIVEL = [null, { juntos: 1, raj: [1, 2], ritmo: [1.5, 2.6], cone: 0.05 }, { juntos: 1, raj: [1, 2], ritmo: [1.4, 2.4], cone: 0.048 }, { juntos: 2, raj: [1, 3], ritmo: [1.3, 2.2], cone: 0.044 }, { juntos: 2, raj: [2, 3], ritmo: [1.1, 2], cone: 0.04 }, { juntos: 3, raj: [2, 4], ritmo: [0.9, 1.7], cone: 0.036 }];

export class Homens {
  constructor(A) { this.A = A; this.g = A.g; this.L = new Set(); this.q = { tx: 0, tz: 0, sp: 0, yaw: undefined, k: 11 }; this.rendT = 0; }
  // Põe uma arma na mão de alguém. fator: quanto fere em relação ao normal
  arma(e, id, fator = 1) {
    const a = ARMA[id]; if (!a?.mun) return null; const f = e.fogo ||= new NaMao(this.g); if (f.id !== id) f.poe(id); if (!e.fw || e.fw.id !== id) e.fw = { id, a, av: { ...a, dano: (FERE[id] || a.dano * 0.4) * fator, derruba: a.bagos ? 0.35 : 0.05, forca: (a.forca || 1) * 0.7 }, mag: a.pente, raj: 0, prox: rnd(0.5, 1), al: V(), on: false, n: 0, aviso: 0, gira: 0, giraT: 0, ve: false, veT: 0, ultT: -9, usoT: this.g.time }; this.L.add(e); return f;
  }
  desarma(e) { const f = e.fogo; if (e.ag?.pose) e.ag.pose.abriga = 0; if (e.lu?.pose) e.lu.pose.abriga = 0; if (f) { f.tira(); e.fogo = null; } e.fw = null; this.L.delete(e); if (e.ag?.pose) e.ag.pose.dir = 0; if (e.lu?.pose) e.lu.pose.dir = 0; }
  // Arma em baixo; passado um bocado, volta ao coldre
  baixa(e, ja) { const f = e.fogo, w = e.fw; if (!f) return; f.mira = false; f.temAlvo = false; w.on = false; w.raj = 0; if (e.ag) e.ag.pose.dir = e.ag.pose.abriga = 0; if (ja || this.g.time - w.usoT > 3.5) this.desarma(e); }
  diz(e, L, p = 1) { const t = this.g.time; if (t < (this.falaT || 0) || Math.random() > p) return; if (this.g.vida?.fala?.diz(e, pick(L), 2.2)) this.falaT = t + 1.4; }
  // Quem cai sem sentidos larga o que tinha na mão
  cai(e) { const w = e.fw; if (!w || !e.fogo) { /* o coldre de um agente também tem uma */ if (e.officer && !e.coldre && !e.sala) { e.coldre = 1; this.A.cai('bengo', e.pos, 15); } return; } if (e.officer) e.coldre = 1; const n = w.a.umAUm ? 4 : Math.max(3, Math.round(w.a.pente * rnd(0.4, 1))); this.A.cai(w.id, e.pos, n); this.desarma(e); if (e.lu) e.lu.arma = null; }
  update(dt) {
    const g = this.g, pl = g.player, A = this.A, t = g.time; for (const e of [...this.L]) { if (e.gone) { this.desarma(e); continue; } if (e.st === 'rag') e.fogo.descai(); else if (!e.officer && !e.lu?.hostil) this.cai(e); /* desistiu: larga a arma e foge */ }
    // Rendeu-se: arma guardada, parado e sem disparar há um instante
    const quieto = !A.visivel && (pl.car ? pl.car.speed < 0.7 : pl.speed < 0.5 && pl.st === 'foot') && t - A.ultTiro > 1; const r0 = this.rendT; this.rendT = quieto ? this.rendT + dt : 0; if (r0 < 1.1 && this.rendT >= 1.1) for (const e of this.L) if (e.officer && e.fw?.aviso) { this.falaT = 0; this.diz(e, FALA.rende); break; }
  }
  aFazer(e) { let n = 0; for (const o of this.L) if (o !== e && o.fw?.raj > 0) n++; return n; }

  // ---------- Apontar e disparar ----------
  // o: { fogo, juntos, raj, ritmo, cone }. O ponto para onde aponta vem sempre um pouco atrás: quem corre de lado leva menos
  luta(e, dt, o) {
    const g = this.g, A = this.A, pl = g.player, f = e.fogo, w = e.fw, a = w.a, t = g.time, c = pl.car, P = (c || pl).pos; w.usoT = t; t1.set(P.x, P.y + (c ? c.S.H * 0.66 : pl.st === 'rag' ? 0.3 : pl.abriga ? 0.8 : 1.2), P.z); const ps = e.ag?.pose || e.lu?.pose; if (ps) ps.abriga = f.R ? 1 : 0; /* quem recarrega baixa-se */ if (!w.on) { w.on = true; w.al.copy(t1); } w.al.lerp(t1, 1 - Math.exp(-5.5 * dt)); f.alvo.copy(w.al); f.temAlvo = true; f.mira = true; f.oculta = false; w.prox -= dt;
    if (!o.fogo) { w.raj = 0; w.prox = Math.max(w.prox, 0.3); return; } if (f.R || w.prox > 0 || f.k < 0.85 || g.dying || g.cut) return; if (w.mag <= 0) { w.mag = a.umAUm ? 3 : a.pente; f.recarrega(a.umAUm ? a.rec * 2 : a.rec); g.audio.tiro('recarga', e.pos.x, e.pos.y + 1.3, e.pos.z); w.prox = a.rec + 0.4; w.raj = 0; this.diz(e, FALA.recarga, 0.4); return; }
    if (w.raj <= 0) { if (this.aFazer(e) >= o.juntos) { w.prox = rnd(0.2, 0.5); return; } w.raj = Math.round(rnd(...o.raj)); }
    // Ninguém dispara através de um colega, de quem passa ou de uma parede
    DE.set(e.pos.x, e.pos.y + 1.5 * (e.escala || 1), e.pos.z); t2.subVectors(w.al, DE); const D = t2.length() || 1; t2.divideScalar(D); const r = A.B.raio(DE, t2, D, e); const atras = pl.abriga && !r.e && !r.amigo && r.t > D * 0.45 && r.t < D - 0.4; if (atras && Math.random() < 0.72) { /* está abrigado: dá a volta a passo largo, sempre para o mesmo lado, até o ver */ w.fl ||= pick([-1, 1]); w.gira = w.fl; w.giraT = 1.1; w.corre = t + 1; w.prox = 0.45; w.raj = 0; return; } if (!atras) w.fl = 0; if (!atras && ((r.e && r.e !== pl) || r.amigo || (r.t < D - 1.3 && !r.e && r.dono !== c))) { w.prox = 0.35; w.raj = 0; w.gira = w.gira ? -w.gira : pick([-1, 1]); w.giraT = 1.1; return; }
    const S = c ? c.vel : pl.vel, lat = Math.abs(S.x * t2.z - S.z * t2.x), cone = o.cone * (w.n < 2 ? 2.4 : 1) * (1 + 0.17 * Math.min(9, lat)) * (A.T.tapa(e.pos, P) ? 4 : 1) * (0.75 + D * 0.022); w.n++; w.raj--; w.mag--; w.ultT = t; w.prox = w.raj > 0 ? Math.max(a.cad * 1.3, 0.13) : rnd(...o.ritmo); A.B.tiro({ de: DE.clone(), para: w.al.clone(), quem: e, a: w.av, cone, boca: f.ponta(V()) || undefined }); f.dispara(); if (D < 26 && a.id !== 'cunene') A.B.X.capsula(t3.set(e.pos.x, e.pos.y + 1.36 * (e.escala || 1), e.pos.z).addScaledVector(t2, 0.36), e.yaw, a, e.pos.y);
  }
  vePl(e, w, dt) { if ((w.veT -= dt) < 0) { w.veT = 0.25; const g = this.g, T = (g.player.car || g.player).pos, dx = T.x - e.pos.x, dy = T.y + 1.1 - e.pos.y - 1.5, dz = T.z - e.pos.z, l = Math.hypot(dx, dy, dz) || 1; w.ve = !g.phys.cast(e.pos.x, e.pos.y + 1.5, e.pos.z, dx / l, dy / l, dz / l, l - 0.6, G.RAY_STATIC) && !this.A.T.tapa(e.pos, T); } return w.ve; }
  // Passos de lado e para trás, sempre virado para o alvo
  passo(e, w, S, ux, uz, m, dt, desl) { if ((w.giraT -= dt) < 0) { w.giraT = rnd(1, 2.8); w.gira = pick([1, -1, 0, 0]); } const l = w.gira * (w.corre > this.g.time ? 2.3 : 0.95), x = ux * m - uz * l, z = uz * m + ux * l, v = Math.hypot(x, z); if (v > 0.05) desl(x, z); S.speed = v; S.dir = v > 0.3 ? wrapAngle(Math.atan2(x, z) - e.yaw) : 0; }

  // ---------- Agentes ----------
  // Chamado por js/agentes.js enquanto o agente anda atrás do jogador; nada quer dizer «faz o que ias fazer»
  agente(e, dt, lv) {
    const g = this.g, pl = g.player, A = this.A, a = e.ag, t = g.time, C = g.n.m.combate, perigo = A.perigo(), c = pl.car; if (!C || !(lv >= 4 || perigo) || pl.swim || pl.agarrado || pl.st === 'sobe' || pl.st === 'rag' || g.n.dentro || g.dying || (c && lv < 4 && perigo < 2)) { this.baixa(e); return null; }
    const P = (c || pl).pos, dx = P.x - e.pos.x, dz = P.z - e.pos.z, D = Math.hypot(dx, dz) || 1e-3, ux = dx / D, uz = dz / D, q = this.q, S = a.pose; if (!a.ve || D > 46) { this.baixa(e); return null; }
    const f = e.fogo || this.arma(e, this.qual(lv)), w = e.fw; f.oculta = false; if (a.bastao) a.bastao.visible = false; q.tx = q.tz = q.sp = 0; q.yaw = Math.atan2(dx, dz); q.k = 11; S.guarda = S.agarra = S.carga = 0; S.dir = 0;
    // Rendeu-se: os dois mais perto guardam a arma e vão buscá-lo, os outros continuam a apontar
    if (this.rendT > 1.1 && !(c && c.speed > 1)) { let antes = 0; for (const o of this.L) if (o !== e && o.officer && o.ag?.ve && o.pos.distanceToSquared(P) < D * D) antes++; if (antes < 2) { this.baixa(e, true); return null; } this.luta(e, dt, { fogo: false }); S.speed = 0; return q; }
    const [perto, longe] = c ? [8, 26] : [6.5, 16]; if (D > longe) { f.mira = false; w.on = false; w.prox = Math.max(w.prox, 0.5); q.tx = dx; q.tz = dz; q.sp = 4.8; q.yaw = undefined; S.speed = e.sp; return q; }
    this.passo(e, w, S, ux, uz, D < perto ? -1.5 : 0, dt, (x, z) => { if (!g.police.ag.agua(e, x, z)) C.desliza(e, x * dt, z * dt); });
    if (!w.aviso) { w.aviso = t; w.prox = 1.3; this.falaT = 0; this.diz(e, perigo === 2 ? FALA.fogo : c ? FALA.carro : FALA.larga); g.n.ensina('armaCerco'); } const paciencia = lv >= 4 ? 1.4 : perigo === 2 ? 0.9 : A.mira ? 1.8 : 4.5, fogo = t - w.aviso > paciencia; if (fogo && lv < 3 && !this.teimou) { this.teimou = true; g.police.crime(0.5, 'Não largaste a arma', true); g.n.daqui(20, () => { this.teimou = false; }); } this.luta(e, dt, { fogo, ...NIVEL[clamp(lv, 1, 5)] }); return q;
  }
  qual(lv) { const r = Math.random(); return lv >= 5 ? (r < 0.4 ? 'quissama' : r < 0.65 ? 'marimbondo' : r < 0.78 ? 'pacaca' : 'bengo') : lv >= 4 && r < 0.3 ? 'marimbondo' : 'bengo'; }

  // ---------- Adversários ----------
  // Chamado por js/mod/combate.js quando o adversário tem lu.arma
  adversario(e, dt, lu, car, D, ux, uz) {
    const id = lu.arma; if (!ARMA[id]?.mun) return null; const g = this.g, C = g.n.m.combate, pose = lu.pose, q = C.q; if (!lu.alvo?.isPlayer) return null; const f = e.fogo?.id === id ? e.fogo : this.arma(e, id, lu.forca || 1), w = e.fw; pose.guarda = 0; pose.bloqueio = pose.carga = pose.agarra = 0; q.tx = q.tz = q.sp = 0; q.k = 10; q.yaw = Math.atan2(ux, uz); f.oculta = false; lu.vistoT = g.time;
    if ((!this.vePl(e, w, dt) && D > 3) || D > 22) { f.mira = false; w.on = false; pose.dir = 0; q.tx = ux * D; q.tz = uz * D; q.sp = D > 24 ? 5 : 3.6; q.yaw = undefined; pose.speed = e.sp; lu.vx = ux * e.sp; lu.vz = uz * e.sp; return q; }
    const R = w.a.bagos ? 6 : w.a.grupo === 6 ? 17 : 10, m = clamp((D - R) * 0.7, -1.8, 2.2); if ((w.giraT -= dt) < 0) { w.giraT = rnd(0.9, 2.4); w.gira = pick([1, -1, 1, -1, 0]); } const l = w.gira * (w.corre > g.time ? 2.5 : g.player.speed > 3 ? 1.5 : 1.1), mm = Math.abs(m) < 0.35 ? 0 : m, x = ux * mm - uz * l, z = uz * mm + ux * l; C.anda(e, x, z, dt); pose.speed = Math.hypot(lu.vx, lu.vz); pose.dir = pose.speed > 0.3 ? wrapAngle(Math.atan2(lu.vx, lu.vz) - e.yaw) : 0; this.luta(e, dt, { fogo: lu.t > (lu.espera || 0) + 1.1, juntos: 2, raj: w.a.auto ? [2, 5] : [1, 2], ritmo: [1, 2.3], cone: 0.05 }); C.vemGolpe = g.time; return q;
  }

  // ---------- Disparar da janela ----------
  // O braço sai do lado para onde se olha. out: ponta do cano
  janela(v, a, dir, out) {
    const S = v.S, s = dir.x * v.fwd.z - dir.z * v.fwd.x >= 0 ? 1 : -1, b = this.g.player.b; if (b?.sent?.v === v) { /* com o braço da própria personagem */ maoFora(b, v, s, dir, t3); this.bracoDe(v.pos, t3, dir, a); this.J.m.visible = false; return out.copy(t3).addScaledVector(dir, a.longa ? 0.34 : 0.22); } const z = S.roof?.length ? clamp(S.roof[S.roof.length - 1][0] - 0.35, -0.6, 0.7) : 0.2; v.world(t1.set(s * (S.W / 2 - 0.03), S.H * 0.7, z), t1); t2.set(s * 0.5, 0.06, 0).applyQuaternion(v.quat).addScaledVector(dir, 0.75).normalize(); t3.copy(t1).addScaledVector(t2, 0.46); this.bracoDe(t1, t3, dir, a); return out.copy(t3).addScaledVector(dir, a.longa ? 0.34 : 0.22);
  }
  bracoDe(A, B, dir, a) {
    const g = this.g, J = this.J ||= { r: new THREE.Group(), id: null }; if (!J.m) { const G = new GB(), m = col('#2c3440'), p = col('#5a3a28'); G.tube([[0, 0, 0], [0, -0.012, 0.2], [0, 0, 0.36]], [0.052, 0.046, 0.036], 8, m); G.sphere(0, 0, 0.42, 0.042, 0.05, 0.058, p, null, 8, 6); J.m = new THREE.Mesh(G.build(), g.M.prop); J.m.castShadow = true; J.r.add(J.m); g.scene.add(J.r); }
    if (J.id !== a.id) { J.w?.removeFromParent(); J.w = monta(g, a.id); J.r.add(J.w); J.id = a.id; } J.r.position.set(0, 0, 0); J.m.visible = true; J.m.position.copy(A); J.m.lookAt(B); J.w.position.copy(B); J.w.lookAt(t1.copy(B).add(dir)); J.r.visible = true; J.t = g.time;
  }
  // O braço acompanha o carro enquanto se aponta, e recolhe
  naJanela(v, a, dir) { const J = this.J; if (!v) { if (J?.r.visible) J.r.visible = false; return; } this.janela(v, a, dir, DE); }
}
