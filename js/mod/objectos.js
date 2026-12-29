// Pegar em coisas com as mãos: caixotes, grades, bidões, pneus, cadeiras, cones, baldes do lixo, bolas e fruta da rua.
// Quem pára virado para uma vê «G Pegar». O corpo baixa-se com os pés firmes, as mãos vão aos lados da coisa e erguem-na. Leva-se a andar;
// G pousa-a (em cima de outra também serve) e o clique atira-a. O que vai nas mãos está desligado da física: quem manda nele são as mãos.
//   g.player.colo = { o, K, leva, quieto, pesado, lento, pose }   o que se tem nas mãos, ou null
//   pega(o)  pousa()  atira()  cai()        corpoAmigo(a, b, dt): o mesmo nas mãos de outro jogador (estado «ob» da rede)
import * as THREE from 'three';
import { R, G } from '../physics.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina, gesto } from '../gente/gestos.js';
import { clamp, lerp, smooth, damp, dampAngle, wrapAngle } from '../util.js';
const { sin, cos, abs, min, max, hypot, atan2, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q4 = () => new THREE.Quaternion();
const CIMA = V(0, 1, 0), F = V(), L = V(), C = V(), PA = V(), P = V(), M = V(), PL = V(), DE = V(), D = V(), X = V(), Y = V(), Z = V(), t1 = V(), t2 = V(), QA = Q4(), Q = Q4(), QY = Q4(), q1 = Q4(), MA = new THREE.Matrix4(), VEL = V(), UM = { x: 0, y: 0, z: 0, w: 1 };
// Cidade, carros e objectos, sem corpos; e o grupo de uma coisa acabada de largar, que ainda não choca com quem a largou
const TUDO = ((0xffff << 16) | 7) >>> 0, SEMGENTE = ((4 << 16) | (0xffff & ~8)) >>> 0;

// no: como se diz · cy: altura do centro · r: meia largura · h: meia altura pousada · p: onde vai o centro [esquerda, alto, frente] · pe: a que distância se baixa
// m: mãos a contar do centro [lado, alto, frente] · uma: leva-se numa só mão · baixa e dobra: quanto cedem os joelhos e o tronco · y: por onde se lhe pega no chão
// lento: a que passo se anda com ela · v e sobe: velocidade e inclinação com que sai · dano, forca, derruba: a quem apanha com ela · t: [baixar, erguer] em segundos
export const COMO = {
  crate: { no: 'no caixote', cy: 0.36, r: 0.4, h: 0.36, p: [0, 1, 0.585], pe: 0.72, m: [0.405, 0.06, -0.3], y: 0.42, baixa: 1, dobra: 0.12, lento: 0.6, pesado: 1, faces: 2, pilha: 1, v: 4.3, sobe: 0.34, dano: 24, forca: 1.1, derruba: 0.85, t: [0.42, 0.74], som: 'pau' },
  barrel: { no: 'no bidão', cy: 0.44, r: 0.3, h: 0.44, p: [0, 1.03, 0.48], pe: 0.6, m: [0.285, 0.1, -0.1], y: 0.54, baixa: 0.85, dobra: 0.06, lento: 0.52, pesado: 1, v: 3.7, sobe: 0.34, dano: 26, forca: 1.15, derruba: 0.9, t: [0.42, 0.78], som: 'lata' },
  bin: { no: 'no balde do lixo', cy: 0.47, r: 0.3, h: 0.47, p: [0, 1.03, 0.48], pe: 0.6, m: [0.29, 0.1, -0.1], y: 0.57, baixa: 0.75, dobra: 0.05, lento: 0.72, pesado: 1, v: 5, sobe: 0.3, dano: 20, forca: 1, derruba: 0.7, t: [0.38, 0.62], som: 'plast' },
  chair: { no: 'na cadeira', cy: 0.42, r: 0.25, h: 0.42, p: [0, 0.86, 0.43], pe: 0.5, m: [0.245, 0.215, -0.06], y: 0.63, baixa: 0.42, dobra: 0.1, lento: 0.9, lados: 1, fecha: 3, cai: 1, pilha: 1, v: 8.5, sobe: 0.22, dano: 14, forca: 0.7, derruba: 0.35, t: [0.3, 0.46], som: 'plast' },
  grade: { no: 'na grade', cy: 0.15, r: 0.22, h: 0.15, p: [0, 0.98, 0.37], pe: 0.5, m: [0.215, 0.05, -0.02], y: 0.2, baixa: 1, dobra: 0.08, lento: 0.85, lados: 1, pilha: 1, v: 6.5, sobe: 0.26, dano: 17, forca: 0.85, derruba: 0.5, t: [0.36, 0.56], som: 'plast' },
  tyre: { no: 'no pneu', cy: 0, r: 0.35, h: 0.12, p: [0, 0.99, 0.31], pe: 0.55, m: [0.335, 0.03, -0.02], y: 0.12, baixa: 1, dobra: 0.1, lento: 0.8, pe_: 1, pilha: 1, v: 6, sobe: 0.28, dano: 18, forca: 0.9, derruba: 0.6, t: [0.38, 0.62], som: 'mole' },
  ball: { no: 'na bola', cy: 0, r: 0.2, h: 0.2, p: [0, 1.04, 0.33], pe: 0.46, m: [0.19, 0, 0], y: 0.2, baixa: 1, dobra: 0.08, lento: 1, solta: 1, v: 13, sobe: 0.2, dano: 5, forca: 0.35, derruba: 0, t: [0.28, 0.42], som: 'bola' },
  cone: { no: 'no cone', cy: 0.3, r: 0.18, h: 0.3, uma: 1, p: [-0.32, 0.625, 0.05], pe: 0.42, m: [0, 0.27, 0], y: 0.57, baixa: 0.5, dobra: 0.12, lento: 1, ao: 0.1, v: 11, sobe: 0.16, dano: 9, forca: 0.55, derruba: 0.1, t: [0.27, 0.36], som: 'plast' },
  bidao: { no: 'no bidão', cy: 0.2, r: 0.16, h: 0.2, uma: 1, p: [-0.29, 0.64, 0.03], pe: 0.4, m: [0, 0.235, 0], y: 0.44, baixa: 0.72, dobra: 0.16, lento: 0.86, ao: 0.05, vira: 1, v: 6.5, sobe: 0.24, dano: 16, forca: 0.8, derruba: 0.45, t: [0.3, 0.44], som: 'plast' },
  fruit: { no: 'na fruta', cy: 0, r: 0.083, h: 0.083, uma: 1, palma: 1, p: [-0.19, 1.16, 0.33], pe: 0.34, m: [0, -0.085, 0], y: 0.08, baixa: 1, dobra: 0, lento: 1, solta: 1, v: 15, sobe: 0.16, dano: 4, forca: 0.3, derruba: 0, t: [0.27, 0.36], som: 'mole' },
};
export const eixos = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };
const eixo = v => { const a = abs(v.x), b = abs(v.y), c = abs(v.z); if (a >= b && a >= c) v.set(Math.sign(v.x) || 1, 0, 0); else if (b >= c) v.set(0, Math.sign(v.y) || 1, 0); else v.set(0, 0, Math.sign(v.z) || 1); return v; };
// Como a coisa vai virada nas mãos, vista de quem a leva: o jeito mais perto daquele em que estava
function jeito(K, o, yaw, out) {
  const r = o.body.rotation(); q1.setFromAxisAngle(CIMA, -yaw).multiply(Q.set(r.x, r.y, r.z, r.w)); if (K.solta) return out.copy(q1);
  X.set(1, 0, 0).applyQuaternion(q1); Y.set(0, 1, 0).applyQuaternion(q1); if (K.pe_) Y.set(0, 0, Y.z < 0 ? -1 : 1); else if (K.faces === 2) eixo(Y); else Y.set(0, 1, 0);
  X.addScaledVector(Y, -X.dot(Y)); if (X.lengthSq() < 0.01) X.set(abs(Y.x) > 0.7 ? 0 : 1, 0, abs(Y.x) > 0.7 ? 1 : 0).addScaledVector(Y, -(abs(Y.x) > 0.7 ? Y.z : Y.x)); if (K.lados) X.set(X.x < 0 ? -1 : 1, 0, 0); else if (K.faces) eixo(X); else if (K.vira) X.set(0, 0, X.z < 0 ? -1 : 1); else X.normalize(); Z.crossVectors(X, Y); return out.setFromRotationMatrix(MA.makeBasis(X, Y, Z));
}
// Onde vai o centro da coisa e virada para onde: acompanha o peito, que desce, balança e se dobra com o corpo
function aoPeito(b, K, rel, dt) {
  const r = b.root, y = r.rotation.y, o = b.bones, J = b.J[2], a = b.a, s = r.scale.x; eixos(y); q1.copy(o[0].quaternion); t1.copy(o[1].position).applyQuaternion(q1).add(o[0].position); q1.multiply(o[1].quaternion); t1.add(t2.copy(o[2].position).applyQuaternion(q1)); const dx = t1.x - J[0], dy = t1.y - J[1] + (b.hy - 0.93) * 0.7, dz = t1.z - J[2];
  const bal = K.ao ? a.amp * cos(b.ph - 0.15) * K.ao : 0, px = (K.p[0] + dx * 0.8) * s, py = (K.p[1] + dy) * s, pz = (K.p[2] + dz * (K.uma && !K.palma ? 0.3 : 0.9) + bal) * s; QY.setFromAxisAngle(CIMA, y); QA.copy(QY); if (bal) QA.multiply(q1.setFromAxisAngle(X.set(1, 0, 0), -bal * 1.1)); QA.multiply(rel);
  C.copy(r.position).addScaledVector(L, px).addScaledVector(F, pz); C.y += py; PA.copy(C).sub(t1.set(0, K.cy, 0).applyQuaternion(QA));
}

// O mesmo para as coisas das missões (js/gente/carga.js): devolve o centro e a rotação
export function noPeito(b, K, rel, dt, c, q) { aoPeito(b, K, rel, dt); c.copy(C); q.copy(QA); }

export default class Objectos {
  constructor(g) {
    this.g = g; const n = this.n = g.n; this.q = null; this.voam = []; this.L = []; this.cand = null; this.tc = this.par = 0; this.num = 0; this.gancho = (b, dt) => this.corpo(b, dt);
    n.dica({ id: 'pegar', grupo: 'Tu', titulo: 'Com as mãos cheias', primeiro: true, txt: '<b>G</b> pousa. <b>Clique</b> atira; com o <b>botão direito</b> vês onde vai cair.', toque: '<b>Pousar</b> larga e <b>Atirar</b> lança. Com a <b>mira</b> vês onde cai.' });
    n.recebeDe('ob', (a, v) => this.deAmigo(a, v)); n.ouve('jogadorSaiu', a => this.largaDe(a)); n.ouve('entrou', () => this.cai());
  }
  // ---------- Escolher ----------
  pode() { const g = this.g, p = g.player; return this.n.livre({ sala: false }) && p.grounded && !p.aposPose && !p.agarrado && !p.guia && !p.man && !p.danca && !(p.rolaT > 0) && !g.cable && !this.n.act && !g.input.emLuta && !this.q && !p.colo; }
  serve(o) { return !!COMO[o.k] && !o.fixed && !o.broken && !o.presa && o.lig; }
  // O que está à frente, ao alcance de quem dá meio passo; o que estiver atrás de uma parede ou com alguém sentado em cima não conta
  acha() {
    const g = this.g, p = g.player, A = p.pos; eixos(p.yaw); let mel = null, m = 9; for (const o of g.props.all) {
      const K = COMO[o.k]; if (!K) continue; const x = o.pos.x - A.x, z = o.pos.z - A.z; if (abs(x) > 1.7 || abs(z) > 1.7 || !this.serve(o)) continue; const dy = o.pos.y - (K.cy ? 0 : K.h) - A.y; if (dy > 1.02 || dy < -0.45) continue;
      const d = hypot(x, z), c = d > 0.05 ? (x * F.x + z * F.z) / d : 1, folga = d - K.r; if (folga > 0.82 || c < 0.45) continue; const v = o.body.linvel(); if (abs(v.x) + abs(v.y) + abs(v.z) > 0.7) continue; const s = folga + (1 - c) * 0.9 + (o.k === 'fruit' ? 0.05 : 0); if (s >= m) continue;
      const h = g.phys.cast(A.x, A.y + 1.05, A.z, x, max(0.1, dy + K.y) - 1.05, z, 1, G.RAY_STATIC); if (h && h.timeOfImpact < 0.9) continue; if (o.k === 'chair' && this.ocupada(o)) continue; m = s; mel = o;
    }
    // Numa pilha tira-se sempre a de cima, se lá se chegar
    for (let i = 0; i < 5 && mel; i++) { const t = this.emCima(mel); if (!t) break; mel = t.pos.y - A.y > 1.05 || !this.serve(t) ? null : t; } return mel;
  }
  emCima(o) { for (const p of this.g.props.all) { const y = p.pos.y - o.pos.y; if (p !== o && !p.fixed && !p.presa && y > 0.1 && y < 1 && hypot(p.pos.x - o.pos.x, p.pos.z - o.pos.z) < 0.3) return p; } return null; }
  ocupada(o) { const g = this.g; for (const e of g.peds.emRedor(o.pos.x, o.pos.z, 0.45, this.L)) if (e.senta || e.pose === 3 || abs(e.pos.y - o.pos.y) > 0.2) return true; if (g.rede?.on) for (const a of g.rede.amigos.values()) if (a.e?.m?.sen && hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z) < 0.5) return true; return false; }

  // ---------- Pegar ----------
  pega(o) {
    if (!this.pode() || !this.serve(o)) return false; const g = this.g, pl = g.player, K = COMO[o.k]; g.n.m.armas?.escolhe('maos', 1); o.presa = pl; const q = this.q = { o, K, fase: 'chega', t: 0, tl: 0, rel: Q4(), de: { p: V(), q: Q4() }, para: { p: V(), q: Q4() }, pose: {}, dobra: 0, w: 0, cima: 0, leva: false, quieto: true, pesado: false, lento: 1, olho: V() };
    this.centro(o, K, C); const x = pl.pos.x - C.x, z = pl.pos.z - C.z; let a = atan2(x, z); if (K.faces || K.lados) { const r = o.body.rotation(), y0 = atan2(2 * (r.x * r.z + r.w * r.y), 1 - 2 * (r.x * r.x + r.y * r.y)), d = wrapAngle(a - y0); a = y0 + Math.round(d / (PI / 2)) * PI / 2; }
    q.yaw = wrapAngle(a + PI); eixos(q.yaw); const lado = K.uma ? 0.13 : 0; q.x = C.x - F.x * K.pe + L.x * lado; q.z = C.z - F.z * K.pe + L.z * lado; q.cima = smooth(0.1, 0.8, C.y - K.h - pl.pos.y); q.olho.copy(C); pl.colo = q; pl.aposPose = this.gancho; pl.largaCoisa(); this.cand = null; this.n.avisa('pegou', o); return true;
  }
  centro(o, K, out) { const r = o.body.rotation(); return out.set(0, K.cy, 0).applyQuaternion(q1.set(r.x, r.y, r.z, r.w)).add(o.body.translation()); }
  poe(o, p, q) { o.body.setTranslation(p, false); o.body.setRotation(q, false); this.g.props.write(o); }
  grupo(o, k) { for (let i = 0, n = o.body.numColliders(); i < n; i++) o.body.collider(i).setCollisionGroups(k); }
  // Volta à física, com a velocidade que levar. Só torna a chocar com quem a tinha quando estiver longe dele
  solta(o, v, w, quem) {
    const b = o.body; o.presa = null; o.dorme = false; this.grupo(o, SEMGENTE); this.g.props.liga(o, true); b.enableCcd(true); b.setLinvel(v, true); b.setAngvel(w || { x: 0, y: 0, z: 0 }, true); this.g.props.write(o); this.voam = this.voam.filter(p => p.o !== o); const p = { o, K: COMO[o.k], t: 0, quem, sem: true, som: 0, tocou: new Set(), v: V(v.x, v.y, v.z) }; this.voam.push(p); return p;
  }
  fim() { const pl = this.g.player, q = this.q; this.q = null; if (pl.colo === q) pl.colo = null; if (pl.aposPose === this.gancho) pl.aposPose = null; for (const l of ['E', 'D']) if (!pl.b.rag) maoLivre(pl.b, l); this.n.m.armas?.T?.arco?.(false); }
  // Larga já: caiu, entrou num carro, começou uma cena…
  cai() { const q = this.q; if (!q) return; const pl = this.g.player, o = q.o; if (q.naMao) { const p = this.solta(o, { x: pl.vel.x * 0.8, y: 0.2, z: pl.vel.z * 0.8 }, { x: 0, y: 0, z: 0 }, pl); p.meu = true; this.diz(p); } else if (o.presa === pl) o.presa = null; this.fim(); }

  // ---------- Pousar ----------
  // O sítio livre mais à mão: em cima de outra coisa também serve, e coisas iguais ficam certas umas em cima das outras
  onde(q) {
    const g = this.g, pl = g.player, A = pl.pos, K = q.K, W = g.phys.world, r = K.r * 0.72, base = 0.32 + K.r + 0.05; for (const a of K.uma ? [-0.35, 0, 0.35, -0.8] : [0, 0.35, -0.35, 0.8, -0.8]) for (const d of [base, base + 0.2]) {
      const y0 = pl.yaw + a; let x = A.x + sin(y0) * d, z = A.z + cos(y0) * d, alto = -9, dono = null; for (const [i, j] of [[0, 0], [r, r], [-r, r], [r, -r], [-r, -r]]) { const h = g.phys.cast(x + i, A.y + 1.35, z + j, 0, -1, 0, 2.3, TUDO); if (!h) continue; const y = A.y + 1.35 - h.timeOfImpact; if (y > alto) { alto = y; dono = g.phys.owner.get(h.collider.handle); } } if (alto < A.y - 0.75 || alto > A.y + 1.12) continue;
      let yaw = pl.yaw; if (K.pilha && dono?.k === q.o.k && dono.mat[5] > 0.97) { this.centro(dono, K, t1); if (hypot(t1.x - A.x, t1.z - A.z) < 1.25) { x = t1.x; z = t1.z; yaw = atan2(dono.mat[8], dono.mat[10]); } }
      const f = this.forma(K), c = { x, y: alto + K.h + 0.035, z }; if (W.intersectionWithShape(c, UM, f, undefined, TUDO)) continue; if (g.phys.cast(A.x, A.y + 1, A.z, x - A.x, 0, z - A.z, 0.9, G.RAY_STATIC)) continue; return { x, y: alto, z, yaw, igual: dono?.k === q.o.k };
    } return null;
  }
  forma(K) { return K.f ||= new R.Cylinder(max(0.03, K.h - 0.03), max(0.05, K.r * 0.92 - 0.02)); }
  pousa() {
    const q = this.q, pl = this.g.player; if (!q?.leva) return false; const s = this.onde(q); if (!s) { this.g.hud.toast('Aqui não há espaço para pousar'); return false; } const K = q.K; q.fase = 'pousa'; q.t = 0; q.leva = false; q.quieto = true; const Qp = q.para.q;
    if (K.solta) Qp.copy(QY.setFromAxisAngle(CIMA, pl.yaw)).multiply(q.rel); else if (K.pe_) Qp.setFromAxisAngle(CIMA, pl.yaw); else { Qp.setFromAxisAngle(CIMA, s.igual ? s.yaw : pl.yaw); if (!s.igual) Qp.multiply(q.rel); } q.para.p.set(s.x, s.y + K.h + 0.008, s.z).sub(t1.set(0, K.cy, 0).applyQuaternion(Qp)); q.cima = smooth(0.1, 0.8, s.y - pl.pos.y); q.olho.set(s.x, s.y + K.h, s.z); return true;
  }

  // ---------- Atirar ----------
  // De onde sai e com que velocidade: para onde a câmara olha, um pouco para cima, mais o andar de quem atira
  tiro(q, p, v) { const g = this.g, K = q.K, pl = g.player; g.camera.getWorldDirection(D); const h = hypot(D.x, D.z) || 1e-3, a = clamp(atan2(D.y, h) + K.sobe + (g.input.aim ? 0 : 0.03), -1, 1.2); this.centro(q.o, K, p); v.set(D.x / h * cos(a), sin(a), D.z / h * cos(a)).multiplyScalar(K.v); v.x += pl.vel.x * 0.6; v.z += pl.vel.z * 0.6; }
  atira() {
    const q = this.q, g = this.g, pl = g.player; if (!q?.leva) return false; const s = g.n.m.combate?.respeito(pl.pos); if (s) { g.hud.toast(s.motivo || 'Aqui guarda-se respeito.'); return false; } q.fase = 'atira'; q.t = 0; q.leva = false; pl.stam = max(0, pl.stam - (q.K.pesado ? 0.08 : 0.03)); if (q.K.uma) pl.b.toca('lanca', { cola: 0.07 }); else if (q.K.pesado) g.audio.voz?.('esforco', pl.pos.x, pl.pos.y, pl.pos.z); return true;
  }
  larga(q) { const g = this.g, pl = g.player; this.tiro(q, P, VEL); const K = q.K, r = () => Math.random() - 0.5, p = this.solta(q.o, VEL, K.solta ? { x: L.x * -9, y: r() * 3, z: L.z * -9 } : { x: L.x * 2.2 + r(), y: r() * 1.5, z: L.z * 2.2 + r() }, pl); p.meu = true; q.naMao = false; this.diz(p); g.audio.golpe?.('vento', K.pesado ? 0.9 : 0.6, P.x, P.y, P.z); this.n.avisa('atirou', q.o); }

  // ---------- Antes de o jogador se mexer: fases, comandos e o jeito do corpo ----------
  antes(dt) {
    if (this.carga) { this.carga.antes(dt); return; } const g = this.g, n = this.n, pl = g.player, I = g.input, q = this.q; if (!q) { this.procura(dt); return; } const K = q.K, preso = pl.preso || pl.agarrado || pl.guia || pl.emb || pl.car || pl.swim || pl.danca || g.cut || g.dying || g.cable || n.dentro;
    if (preso || (pl.st !== 'foot' && !pl.man?.passo) || pl.rolaT > 0 || pl.aposPose !== this.gancho || (n.m.armas && n.m.armas.id !== 'maos') || q.o.presa !== pl) { this.cai(); return; }
    q.t += dt; const t = q.t, [T1, T2] = K.t, pose = q.pose; let w = 0; pose.olha = undefined;
    if (q.fase === 'chega') {
      const x = q.x - pl.pos.x, z = q.z - pl.pos.z, d = hypot(x, z), dy = abs(wrapAngle(q.yaw - pl.yaw)); pose.olha = q.olho; if (d > 0.07 && t < 0.85) pl.vaiA = { x: q.x, z: q.z, v: 1.5 }; if (d < 0.3 || t > 0.5) pl.yaw = dampAngle(pl.yaw, q.yaw, 13, dt); if ((d < 0.09 && dy < 0.14) || t > 1.15) { q.fase = 'baixa'; q.t = 0; this.centro(q.o, K, C); if (hypot(C.x - pl.pos.x, C.z - pl.pos.z) > K.pe + 0.42) { this.cai(); return; } }
    } else if (q.fase === 'baixa') { w = smooth(0, T1 * 0.95, t); pose.olha = q.olho; pl.yaw = dampAngle(pl.yaw, q.yaw, 13, dt); if (t >= T1) this.agarra(q); }
    else if (q.fase === 'ergue') { w = 1 - smooth(0.06, T2 * 0.94, t); if (t >= T2 * 0.8) { q.leva = true; q.quieto = false; } if (t >= T2) { q.fase = 'leva'; q.t = 0; n.ensina('pegar'); } }
    else if (q.fase === 'pousa') { w = smooth(0, T1 * 0.95, t); pose.olha = q.olho; if (t >= T1 * 1.12) { this.poe(q.o, q.para.p, q.para.q); const p = this.solta(q.o, { x: 0, y: 0, z: 0 }, null, pl); p.meu = true; p.calado = 0.25; q.naMao = false; this.diz(p); this.ruido(q.o, 1.3); q.fase = 'larga'; q.t = 0; } }
    else if (q.fase === 'larga') { const T = T2 * 0.62; w = 1 - smooth(0.03, T, t); if (t > T * 0.75) q.quieto = false; if (t >= T) { this.fim(); return; } }
    else if (q.fase === 'atira') { pl.apronta = true; const S = K.uma ? 0.29 : K.pesado ? 0.4 : 0.31; if (!K.uma) w = 0.22 * smooth(0, S * 0.5, t) * (1 - smooth(S * 0.5, S, t)); if (q.naMao && t >= S) this.larga(q); if (t >= S + 0.3) { this.fim(); return; } }
    if (q.leva) { q.tl += dt; this.manda(q, I); if (this.q !== q) return; } q.w = w; q.dobra = w * K.dobra * (1 - q.cima); const j = w * K.baixa * (1 - q.cima * 0.85); pose.baixa = K.uma ? 0 : j; pose.colhe = K.uma ? j : 0; pose.leva = q.naMao && !K.uma ? 1 - w : 0; pose.fecha = (K.fecha || K.uma && !K.palma) && (q.naMao || q.fase === 'baixa' && t > T1 * 0.7) ? K.fecha || 2 : 0; q.lento = q.leva || q.fase === 'atira' ? K.lento : 1; q.pesado = !!K.pesado;
  }
  // G pousa, o clique atira, E come. A apontar vê-se onde vai cair
  manda(q, I) {
    const g = this.g, n = this.n, pl = g.player; if (!n.livre({ sala: false })) return; if (I.hit.M0) { I.hit.M0 = 0; this.atira(); return; }
    if (q.o.k === 'fruit' && n.accao('comer', 'Comer', { d: 3.5 })) { this.come(q); return; } if (I.touch.on || q.tl < 5 || pl.speed < 0.5) { if (n.accao('pousar', 'Pousar', { tecla: 'G', d: 0.15 })) this.pousa(); } else if (I.hit.KeyG && !n.venc.G) { I.hit.KeyG = 0; this.pousa(); }
  }
  come(q) { const g = this.g, o = q.o; this.fim(); this.sai(o); gesto(g, 'come', { coisa: 'fruta' }); g.player.health = min(100, g.player.health + 8); g.player.stam = min(1, g.player.stam + 0.25); this.n.avisa('comeu', 'fruta'); }
  // Uma coisa que deixou de haver: volta ao sítio dela quando ninguém estiver a ver
  sai(o) { o.presa = null; this.poe(o, { x: o.home[0], y: -60, z: o.home[2] + 400 }, UM); o.sumiu = true; this.n.poe('ob', [o.k, o.i, ++this.num, 'x']); this.obT = this.g.time + 4; }
  procura(dt) {
    const g = this.g, n = this.n, pl = g.player; if (pl.speed > 0.6 || !this.pode() || g.missions?.run?.semMaos) { this.par = 0; this.cand = null; return; } this.par += dt; if (this.par < 0.22) return; if ((this.tc -= dt) <= 0) { this.tc = 0.2; this.cand = this.acha(); }
    const o = this.cand; if (!o || !this.serve(o)) return; if (n.accao('pegar', 'Pegar ' + COMO[o.k].no, { tecla: 'G', d: 9.5 })) this.pega(o);
  }
  // As mãos fecharam-se: a coisa sai da física e passa a seguir o corpo
  agarra(q) { const g = this.g, o = q.o, K = q.K, pl = g.player, r = o.body.rotation(), p = o.body.translation(); q.de.p.set(p.x, p.y, p.z); q.de.q.set(r.x, r.y, r.z, r.w); jeito(K, o, pl.yaw, q.rel); this.voam = this.voam.filter(p => p.o !== o); o.body.setLinvel({ x: 0, y: 0, z: 0 }, false); o.body.setAngvel({ x: 0, y: 0, z: 0 }, false); g.props.liga(o, false); q.naMao = true; q.fase = 'ergue'; q.t = 0; this.acorda(o); this.n.poe('ob', [o.k, o.i, ++this.num]); this.obT = 0; this.ruido(o, 0.8); if (K.pesado) g.audio.voz?.('esforco', pl.pos.x, pl.pos.y, pl.pos.z); }
  // O que estava pousado em cima dela tem de dar por isso
  acorda(o) { for (const p of this.g.props.all) if (p !== o && !p.fixed && p.lig && p.pos.distanceToSquared(o.pos) < 2.6) p.body.wakeUp(); }

  // ---------- Depois da pose: a coisa no sítio e as mãos nela ----------
  corpo(b, dt) {
    const q = this.q; if (!q) return; this.feito = true; const K = q.K, o = q.o, pl = this.g.player, t = q.t; if (b.rag) return; if (q.leva && !K.uma) this.parede(b, q);
    // Com as duas mãos ocupadas os ombros não rodam com o passo; o que pesa puxa o tronco para trás
    this.palma = !K.palma ? 1 : q.fase === 'baixa' || q.fase === 'larga' ? 0 : q.fase === 'ergue' ? smooth(0.25, 0.85, t / K.t[1]) : q.fase === 'pousa' ? 1 - smooth(0.1, 0.8, t / K.t[0]) : 1; const firme = q.naMao ? 1 : q.w; if (!K.uma) { b.bones[1].rotation.y *= 1 - 0.75 * firme; b.bones[2].rotation.y *= 1 - 0.75 * firme; } else if (K.vira && q.naMao) b.bones[1].rotation.z += 0.06 * (1 - q.w); const peso = K.pesado && q.naMao ? 1 - q.w : 0; this.peso = damp(this.peso || 0, peso, 8, dt); const inc = q.dobra - 0.09 * this.peso; if (abs(inc) > 0.002) inclina(b, inc);
    let wm = 1; if (q.fase === 'chega') return; if (q.fase === 'baixa') { wm = smooth(0.12, 1, t / K.t[0]); this.centro(o, K, C); QY.setFromAxisAngle(CIMA, b.root.rotation.y); eixos(b.root.rotation.y); QA.copy(QY); } else if (!q.naMao) { wm = 1 - smooth(0, q.fase === 'larga' ? 0.2 : 0.26, q.fase === 'larga' ? t : max(0, t - 0.31)); this.centro(o, K, C); QY.setFromAxisAngle(CIMA, b.root.rotation.y); eixos(b.root.rotation.y); if (q.fase === 'atira') { C.copy(b.root.position).addScaledVector(F, K.p[2] + 0.2); C.y += K.p[1] + 0.18; } }
    else {
      aoPeito(b, K, q.rel, dt); P.copy(PA); Q.copy(QA); if (q.fase === 'ergue') { const u = clamp(t / K.t[1], 0, 1), e = smooth(0, 1, u), ey = smooth(0, 0.86, u); P.lerpVectors(q.de.p, PA, e); P.y = lerp(q.de.p.y, PA.y, ey); Q.slerpQuaternions(q.de.q, QA, smooth(0.05, 0.9, u)); }
      else if (q.fase === 'pousa') { const u = clamp(t / (K.t[0] * 1.12), 0, 1), e = smooth(0.08, 0.9, u); P.lerpVectors(PA, q.para.p, e); P.y = lerp(PA.y, q.para.p.y, smooth(0.15, 1, u)); Q.slerpQuaternions(QA, q.para.q, smooth(0.05, 0.85, u)); }
      else if (q.fase === 'atira') { if (K.uma) { b.root.updateMatrixWorld(true); b.bones[10].localToWorld(t1.set(0.03, -0.1, 0.02)); P.copy(t1).sub(t2.set(0, K.cy + K.m[1] * (K.palma ? 0 : 1), 0).applyQuaternion(Q)); this.poe(o, P, Q); return; } const S = K.pesado ? 0.4 : 0.31, a = smooth(0, S * 0.5, t), z = smooth(S * 0.5, S, t); P.addScaledVector(F, -0.05 * a + 0.2 * z); P.y += (K.pesado ? 0.02 : 0.1) * a + 0.16 * z; }
      this.poe(o, P, Q); C.copy(P).add(t1.set(0, K.cy, 0).applyQuaternion(Q));
    }
    if (q.fase === 'atira' && K.uma) return; const alto = q.fase !== 'leva' && q.fase !== 'atira' ? this.falta(b, K, C, q.naMao ? Q : null) : 0; q.mais = damp(q.mais || 0, q.fase === 'baixa' ? alto * q.w * q.w : alto * wm, 22, dt); if (q.mais > 0.004) inclina(b, q.mais); this.maos(b, K, wm, C, q.naMao ? Q : null);
  }
  // Quanto é preciso dobrar mais o tronco (em radianos) para os braços chegarem à coisa
  falta(b, K, c, giro) {
    const o = b.bones, r = b.root, s = r.scale.x, i = K.uma ? 8 : 5, R = o[i + 1].position.length() + o[i + 2].position.length() - 0.012; this.pega1(b, K, i === 5 ? 1 : -1, s, c, giro); M.addScaledVector(DE.normalize(), -0.082 * s).addScaledVector(PL.normalize(), -0.02 * s).sub(r.position); const tx = M.dot(L) / s, ty = M.y / s, tz = M.dot(F) / s;
    q1.copy(o[0].quaternion); t1.copy(o[1].position).applyQuaternion(q1).add(o[0].position); q1.multiply(o[1].quaternion); t2.copy(o[2].position).applyQuaternion(q1); q1.multiply(o[2].quaternion); t2.add(X.copy(o[i].position).applyQuaternion(q1)); const dx = tx - t1.x - t2.x; for (let a = 0; a < 0.9; a += 0.06) { const k = cos(a), z = sin(a), y1 = t1.y + t2.y * k - t2.z * z, z1 = t1.z + t2.y * z + t2.z * k; if (hypot(dx, ty - y1, tz - z1) < R) return a; } return 0.9;
  }
  // Onde vai uma palma (M), para onde olha (PL) e para onde apontam os dedos (DE)
  pega1(b, K, k, s, c, giro) {
    const [mx, my, mz] = K.m; if (K.uma) { M.set(0, my, 0); if (giro && !K.palma) M.applyQuaternion(giro); M.add(c); if (K.palma) { /* do chão apanha-se por cima; a subir a palma vira-se para o céu */ const e = this.palma ?? 1; PL.copy(CIMA).multiplyScalar(e * 2 - 1).addScaledVector(L, 0.2 + 4 * e * (1 - e)).normalize(); DE.copy(F).addScaledVector(L, 0.25); M.copy(c).addScaledVector(PL, -K.r); } else { PL.copy(L); DE.set(0, -1, 0).addScaledVector(F, 0.12); M.addScaledVector(DE, 0.03).addScaledVector(L, -0.02); } return; }
    M.copy(c).addScaledVector(L, k * (mx + 0.012) * s).addScaledVector(F, mz * s); M.y += my * s; PL.copy(L).multiplyScalar(-k).addScaledVector(CIMA, 0.1);
    // Os dedos seguem o braço, para o pulso ficar direito
    const o = b.bones, i = k > 0 ? 5 : 8; q1.copy(o[0].quaternion); t1.copy(o[1].position).applyQuaternion(q1).add(o[0].position); q1.multiply(o[1].quaternion); t1.add(t2.copy(o[2].position).applyQuaternion(q1)); q1.multiply(o[2].quaternion); t1.add(t2.copy(o[i].position).applyQuaternion(q1)).multiplyScalar(s); t2.copy(b.root.position).addScaledVector(L, t1.x).addScaledVector(F, t1.z); t2.y += t1.y; DE.copy(M).sub(t2).normalize(); DE.addScaledVector(PL, -DE.dot(PL)).normalize().addScaledVector(F, 0.3); if (K.cai) DE.y -= K.cai;
  }
  // As palmas nos lados da coisa (ou a mão direita na pega dela)
  maos(b, K, w, c, giro) {
    if (w < 0.01) return; const s = b.root.scale.x, ab = K.abre ?? 0.15; if (K.uma) { this.pega1(b, K, -1, s, c, giro); mao(b, 'D', M, w, PL, DE, ab, true); if (this.q?.w > 0.02 && b === this.g.player.b) this.joelho(b, this.q.w * (1 - this.q.cima)); return; } for (const [l, k] of [['E', 1], ['D', -1]]) { this.pega1(b, K, k, s, c, giro); mao(b, l, M, w, PL, DE, ab, true); }
  }
  // Quem se baixa por uma coisa pequena apoia a outra mão no joelho
  joelho(b, w) { const o = b.bones, s = b.root.scale.x; q1.copy(o[0].quaternion); t1.copy(o[11].position).applyQuaternion(q1).add(o[0].position); q1.multiply(o[11].quaternion); t1.add(t2.copy(o[12].position).applyQuaternion(q1)); M.copy(b.root.position).addScaledVector(L, t1.x * s).addScaledVector(F, (t1.z + 0.01) * s); M.y += (t1.y + 0.075) * s; PL.copy(CIMA).negate().addScaledVector(F, -0.25); DE.copy(F).addScaledVector(CIMA, -0.45).addScaledVector(L, -0.2); mao(b, 'E', M, w, PL, DE, 0.7, true); }
  // Uma parede, um carro ou um muro à frente: pára a coisa e não só o corpo
  parede(b, q) {
    const g = this.g, pl = g.player, A = pl.pos, K = q.K, z = K.p[2] + K.r + 0.02; eixos(pl.yaw); let d = z; for (const s of [0, K.r * 0.85, -K.r * 0.85]) for (const y of K.r > 0.3 ? [K.p[1], K.p[1] - K.h * 0.8] : [K.p[1]]) { const h = g.phys.cast(A.x + L.x * s, A.y + y, A.z + L.z * s, F.x, 0, F.z, z, TUDO); if (h && h.timeOfImpact > 0.03) d = min(d, h.timeOfImpact); } if (d >= z) return;
    const e = min(z - d, 0.12); pl.desloca(-F.x * e, 0, -F.z * e); const v = pl.vel.x * F.x + pl.vel.z * F.z; if (v > 0) { pl.vel.x -= F.x * v; pl.vel.z -= F.z * v; } b.root.position.copy(pl.pos);
  }

  // ---------- Depois: o que voa e o que os outros levam ----------
  update(dt) {
    this.carga?.depois(dt); const g = this.g, n = this.n, q = this.q, pl = g.player; if (q && !this.feito) this.corpo(pl.b, dt); this.feito = false; for (const p of [...this.voam]) this.segue(p, dt);
    if (q?.leva && g.input.aim) { this.tiro(q, P, VEL); n.m.armas?.T?.arco(true, P, VEL); } if (this.obT && g.time > this.obT) { this.obT = 0; n.poe('ob', null); }
    if (g.rede?.on) for (const a of g.rede.amigos.values()) { const l = a.leva; if (!l) continue; if (!l.feito) { eixos(a.yaw); const K = l.K; Q.setFromAxisAngle(CIMA, a.yaw).multiply(l.rel); P.set(a.pos.x + L.x * K.p[0] + F.x * K.p[2], a.pos.y + K.p[1], a.pos.z + L.z * K.p[0] + F.z * K.p[2]).sub(t1.set(0, K.cy, 0).applyQuaternion(Q)); this.poe(l.o, P, Q); } l.feito = false; if (a.v || a.b?.rag) this.largaDe(a); }
  }
  // O que foi atirado ou largado: magoa quem apanhar com ele depressa, faz barulho a bater e volta ao normal quando pára
  segue(p, dt) {
    const g = this.g, o = p.o, K = p.K, b = o.body, T = g.time; p.t += dt; if (!o.lig || o.presa) { this.voam.splice(this.voam.indexOf(p), 1); return; } const v = b.linvel(), s = hypot(v.x, v.y, v.z), pl = g.player; if (p.sem) { const x = o.pos.x - pl.pos.x, z = o.pos.z - pl.pos.z; if (p.t > 0.25 && (hypot(x, z) > 0.36 + K.r * 1.42 || o.pos.y > pl.pos.y + 1.85)) { p.sem = false; this.grupo(o, G.PROP); } }
    const dv = hypot(v.x - p.v.x, v.y - p.v.y + 9.81 * dt, v.z - p.v.z); if (dv > 1.5 && p.t > (p.calado || 0.04) && T - p.som > 0.1) { p.som = T; this.ruido(o, dv); if (!p.carro) this.noCarro(p); } p.v.set(v.x, v.y, v.z);
    if (s > 3.4 && p.t < 3.5) this.acerta(p, v, s); if ((b.isSleeping() || p.t > 7) && !p.sem) { b.enableCcd(false); this.voam.splice(this.voam.indexOf(p), 1); if (p.meu) this.diz(p, true); }
  }
  acerta(p, v, s) {
    const g = this.g, o = p.o, K = p.K, c = this.centro(o, K, C), pl = g.player, C_ = g.n.m.combate, toca = (P, yaw) => { const dx = P.x - c.x, dz = P.z - c.z; return hypot(dx, dz) < K.r + 0.27 && c.y > P.y - 0.1 && c.y - K.h < P.y + 1.78 && dx * v.x + dz * v.z > -0.05 * s; }, zona = P => { const y = c.y - P.y; return y > 1.38 ? 'cabeca' : y < 0.7 ? 'pernas' : 'tronco'; }, trava = () => { o.body.setLinvel({ x: v.x * -0.14, y: max(0.4, v.y * 0.3), z: v.z * -0.14 }, true); p.v.set(v.x * -0.14, max(0.4, v.y * 0.3), v.z * -0.14); };
    if (p.quem === pl) for (const e of g.peds.emRedor(c.x, c.z, K.r + 0.6, this.L)) { if (p.tocou.has(e) || e.gone || e.st === 'rag' || !toca(e.pos)) continue; p.tocou.add(e); trava(); g.audio.golpe?.('soco', clamp(K.forca, 0.4, 1), c.x, c.y, c.z); if (!C_ || !C_.podeFerir(e) || (K.dano < 5 && e.keep)) return; const k = clamp(s / K.v, 0.5, 1.15); C_.fere(e, { dano: K.dano * k, tipo: 'pedra', zona: zona(e.pos), de: p.quem.pos, forca: K.forca * k, derruba: K.derruba * k, autor: pl }); return; }
    if (g.rede?.on) for (const a of g.rede.amigos.values()) { if (a === p.quem || p.tocou.has(a) || a.v || !a.b || a.b.rag || !toca(a.pos)) continue; p.tocou.add(a); trava(); g.audio.golpe?.('soco', 0.5, c.x, c.y, c.z); return; }
    // A coisa que outro jogador atirou: só magoa se os dois tiverem o fogo amigo ligado
    if (p.amigo && !p.tocou.has(pl) && pl.st === 'foot' && !pl.car && toca(pl.pos)) { p.tocou.add(pl); trava(); g.audio.golpe?.('soco', 0.6, c.x, c.y, c.z); if (g.n.m.fogo?.atinge(p.quem) && C_) C_.fere(pl, { dano: K.dano * 0.6, tipo: 'pedra', zona: zona(pl.pos), de: p.quem.pos, forca: K.forca, derruba: K.derruba * 0.6, autor: p.quem }); else pl.b.reage({ x: v.x, z: v.z, forca: 0.4 }); }
  }
  // Acabou de bater em alguma coisa: se foi num carro, parte o vidro (em cima) ou amolga a chapa, dispara o alarme e assusta quem vai ao volante
  noCarro(p) {
    const g = this.g, o = p.o, K = p.K, s = p.v.length(), e = o.d.mass * s; if (s < 3 || e < 5) return; this.centro(o, K, C); for (const v of g.vehicles) {
      if (v.removed || v.remoto || v.boat || !v.S || v.pos.distanceToSquared(C) > 60) continue; const S = v.S, l = v.local(C, t2), x = abs(l.x) - S.W / 2, z = abs(l.z) - S.L / 2; if (x > K.r + 0.2 || z > K.r + 0.2 || l.y < -0.4 || l.y > S.H + K.h + 0.35) continue; p.carro = true; t1.copy(C).addScaledVector(X.copy(p.v).normalize(), K.r * 0.8);
      if (l.y > S.H * 0.56 && S.roof && !(v.blinda > 1) && K.dano > 8) { v.asp?.parte?.(abs(l.x) > S.W * 0.36 ? 'v_' + (l.z > 0 ? 'f' : 't') + (l.x > 0 ? 'e' : 'd') : l.z > 0 ? 'v_pb' : 'v_vt'); g.audio.golpe?.('vidro', 0.8, C.x, C.y, C.z); } else { if (e > 40) v.dent?.(t1, X.negate(), min(2.4, e * 0.018)); g.audio.golpe?.('chapa', clamp(e / 90, 0.3, 0.9), C.x, C.y, C.z); }
      if (!v.driver && v.temAlarme) v.alarme = 9; else if (v.ai && v.driver === v.ai) { v.ai.medo = g.time + 5; g.aiHorn = 0.6; } return;
    }
  }
  ruido(o, f) {
    const g = this.g, a = g.audio, p = o.pos, d = g.camera.position.distanceTo(p); if (d > 45) return; const k = clamp(f / 7, 0.12, 1) / (1 + d * 0.09), s = COMO[o.k]?.som; if (s === 'pau') { a.burst?.(0.09, 620, 170, 0.42 * k); a.burst?.(0.05, 1500, 600, 0.12 * k, 'bandpass', 1.2); } else if (s === 'lata') { a.golpe?.('chapa', 0.75 * k, p.x, p.y, p.z); a.tone?.(212, 148, 0.24, 0.09 * k, 'triangle'); } else if (s === 'bola') { a.tone?.(168, 92, 0.1, 0.22 * k, 'sine'); a.burst?.(0.04, 900, 380, 0.13 * k); } else if (s === 'mole') a.burst?.(0.09, 330, 95, 0.36 * k); else { a.burst?.(0.06, 1250, 420, 0.24 * k); a.tone?.(330, 210, 0.05, 0.05 * k, 'triangle'); }
  }

  // ---------- Os outros jogadores ----------
  // [tipo, número, vez]: está-lhe nas mãos. Com posição, jeito e velocidade: acabou de a largar (ou já parou ali). 'x': deixou de haver
  diz(p, parou) { const o = p.o, b = o.body, t = b.translation(), r = b.rotation(), v = parou ? { x: 0, y: 0, z: 0 } : b.linvel(), k = r.w < 0 ? -100 : 100, d = x => Math.round(x * 100) / 100, c = x => Math.round(x * k); if (parou && this.q) return; this.n.poe('ob', [o.k, o.i, ++this.num, d(t.x), d(t.y), d(t.z), c(r.x), c(r.y), c(r.z), d(v.x), d(v.y), d(v.z)]); this.obT = this.g.time + (parou ? 4 : 9); }
  deAmigo(a, v) {
    const g = this.g; if (!Array.isArray(v) || typeof v[0] !== 'string' || !Object.hasOwn(COMO, v[0])) { if (v === undefined || v === null) this.largaDe(a); return; } const o = g.props.types[v[0]]?.items[v[1] | 0]; if (!o || o.fixed || o.broken || !a.pos) return; const l = a.leva;
    if (v.length === 3) { if (l?.o === o) return; if (l) this.largaDe(a); if (this.q?.o === o) { /* os dois ao mesmo tempo: fica quem tem o número mais baixo */ if (String(a.id) > String(g.rede.eu)) return; this.q.naMao = false; this.fim(); g.hud.toast(`${a.nome} pegou primeiro`); } else if (o.presa) return; const r = o.body.rotation(), p = o.body.translation(); a.leva = { o, K: COMO[o.k], t: 0, rel: jeito(COMO[o.k], o, a.yaw, Q4()), de: { p: V(p.x, p.y, p.z), q: new THREE.Quaternion(r.x, r.y, r.z, r.w) } }; if (a.leva.de.p.distanceTo(a.pos) > 4) a.leva.t = 9; o.presa = a; this.voam = this.voam.filter(p => p.o !== o); g.props.liga(o, false); this.acorda(o); return; }
    if (v[3] === 'x') { if (l) { a.leva = null; l.o.presa = null; } if (!o.presa) { this.poe(o, { x: o.home[0], y: -60, z: o.home[2] + 400 }, UM); g.props.liga(o, false); o.sumiu = true; } return; }
    if (v.length !== 12 || v.slice(3).some(x => !Number.isFinite(x)) || (o.presa && o.presa !== a)) return; const [, , , x, y, z, qx, qy, qz, vx, vy, vz] = v; if (hypot(x - a.pos.x, z - a.pos.z) > 45 || hypot(vx, vy, vz) > 24) { if (l) this.largaDe(a); return; } a.leva = null; const parou = !vx && !vy && !vz; if (parou && !l && o.pos.distanceTo(t1.set(x, y, z)) < 0.3) return; const b = o.body, i = qx / 100, j = qy / 100, k = qz / 100; b.setTranslation({ x, y, z }, false); b.setRotation(q1.set(i, j, k, Math.sqrt(max(0, 1 - i * i - j * j - k * k))).normalize(), false); this.solta(o, { x: vx, y: vy, z: vz }, null, a).amigo = !parou;
  }
  largaDe(a) { const l = a?.leva; if (!l) return; a.leva = null; if (l.o.presa === a) this.solta(l.o, { x: 0, y: 0, z: 0 }, null, a); }
  // O corpo do outro com a coisa nas mãos (chamado por rede.js depois da pose dele)
  corpoAmigo(a, b, dt) {
    const l = a.leva; if (!l || b.rag) return; const K = l.K; l.feito = true; this.palma = 1; l.t += dt; if (!K.uma) { b.bones[1].rotation.y *= 0.25; b.bones[2].rotation.y *= 0.25; } if (K.pesado) inclina(b, -0.09); aoPeito(b, K, l.rel, dt); const u = clamp(l.t / 0.6, 0, 1); P.copy(PA); Q.copy(QA); if (u < 1) { P.lerpVectors(l.de.p, PA, smooth(0, 1, u)); Q.slerpQuaternions(l.de.q, QA, smooth(0, 0.9, u)); } this.poe(l.o, P, Q); C.copy(P).add(t1.set(0, K.cy, 0).applyQuaternion(Q)); this.maos(b, K, smooth(0, 0.35, u), C, Q);
  }
}
