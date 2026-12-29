// O carrinho que se empurra: as duas mãos na barra, o cesto que se enche à vista, roda-se devagar e não passa onde não cabe.
// Quem o leva tem-no em g.player.colo (o jogador anda pela função «anda» daqui). Largado, fica de pé onde está, com peso e rodas.
// As cenas que o usam (tirar da prateleira, passar na caixa) estão em js/hiper/cenas.js.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { R, G } from '../physics.js';
import { Leva } from '../gente/assalto.js';
import { maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { COISA, malha } from '../lojas/lista.js';
import { clamp, damp, dampAngle, smooth, wrapAngle } from '../util.js';
import { carrinho, CC } from './carro.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, random, sqrt } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = a => a[(random() * a.length) | 0];
const A = V(), P = V(), D = V(), F = V(), L = V(), BAIXO = V(0, -1, 0), OBST = ((0xffff << 16) | 7) >>> 0;
const eixos = y => { F.set(sin(y), 0, cos(y)); L.set(cos(y), 0, -sin(y)); };
// Passos curtos à volta do carrinho: arranca e pára com jeito, anda de lado quando é perto, e o corpo vira-se sem rodopiar. Devolve quanto falta
export function chegaA(q, dt, x, z, yaw, v = 2.3, resto = 0, w = 5.8) {
  const p = q.p || q.g.player, R = p.pos, dx = x - R.x, dz = z - R.z, d = hypot(dx, dz), k = d > 0.004 ? min(v, sqrt(9 * (d + resto)), (d + resto) * 11) / d : 0, u = q.uv ||= { x: 0, z: 0 }, a = 1 - Math.exp(-24 * dt); u.x += (dx * k - u.x) * a; u.z += (dz * k - u.z) * a; const m = p.desloca(u.x * dt, -2 * dt, u.z * dt); p.vel.set(0, 0, 0); p.speed = dt > 0 ? hypot(m.x, m.z) / dt : 0;
  /* a anca vira-se um pouco para onde se vai; só os últimos passos são de lado */ const y = d > 1.15 ? atan2(dx, dz) : yaw + clamp(wrapAngle(atan2(dx, dz) - yaw), -0.95, 0.95) * smooth(0.12, 0.55, d), r = wrapAngle(y - p.yaw), g = r * (1 - Math.exp(-10 * dt)), l = w * dt; p.yaw += clamp(g, -l, l); q.dir = p.speed > 0.2 ? wrapAngle(atan2(m.x, m.z) - p.yaw) : 0; return hypot(x - R.x, z - R.z);
}
// ATRAS: a que distância do meio do carrinho anda quem o empurra; EIXO: o ponto à frente do corpo à volta do qual os dois rodam
export const ATRAS = 0.98, EIXO = 0.42, CABE = 24, LADO = 0.62;
const LUGAR = []; for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) for (let i = 0; i < 3; i++) LUGAR.push([(i - 1) * 0.165, CC.chao + 0.012 + j * 0.175, 0.3 - k * 0.2]);
const SACO = [[0.13, 0.2], [-0.13, 0.2], [0.13, -0.12], [-0.13, -0.12]];

const GEO = {};
export const geoCarro = H => GEO[H.id] ||= (() => { const b = new GB(); carrinho(b, H, null, false); return b.build(); })();
// O saco das compras da casa: papel na cor dela, duas asas, e o que lá vai a espreitar. Origem no fundo
export const ASAS = 0.44, geoSaco = (H, n = 0) => GEO[H.id + n] ||= (() => {
  const b = new GB(), w = 0.13, d = 0.075, h = 0.31, k = col(H.cor), k2 = col(H.cor2); b.box(-w, 0, -d, w, h, d, k, null, true); b.box(-w - 0.001, h * 0.5, -d - 0.001, w + 0.001, h * 0.72, d + 0.001, k2, null); b.box(-w + 0.006, h - 0.004, -d + 0.006, w - 0.006, h + 0.002, d - 0.006, [0.03, 0.03, 0.03], null);
  for (const z of [-d, d]) b.tube([[-0.055, h - 0.03, z], [-0.05, ASAS - 0.03, z * 0.5], [0, ASAS, 0], [0.05, ASAS - 0.03, z * 0.5], [0.055, h - 0.03, z]], 0.006, 5, shade('#c9a878', 0.9));
  const C = [['#c8391f', '#f0b429'], ['#7a5232', '#6f9a35'], ['#f4f6f8', '#e0962c'], ['#2f6f4a', '#c98a43']][n % 4]; b.box(-0.09, h, -0.04, -0.03, h + 0.075, 0.04, col(C[0]), null, true); b.lathe(0.05, 0, [[0.032, h], [0.032, h + 0.07], [0.012, h + 0.1], [0.001, h + 0.1]], 8, col(C[1]), null); b.sphere(0.005, h + 0.015, 0.025, 0.035, 0.035, 0.035, col(C[1]), null, 7, 5); return b.build();
})();

const DIZ = { gente: ['Cuidado com o carrinho!', 'Ei, os meus pés!', 'Desculpa, já saio daqui.', 'Passa, passa.'], parque: 'O carrinho não sai do parque' };

export class Carrinho {
  constructor(g, H, x, y, z, yaw) {
    this.g = g; this.H = H; this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.v = this.w = 0; this.itens = []; this.sacos = []; this.m = new THREE.Mesh(geoCarro(H), g.M.prop); this.m.castShadow = this.m.receiveShadow = true; this.m.name = 'carrinho ' + H.id; g.scene.add(this.m); this.mE = new Leva('E'); this.mD = new Leva('D'); this.mE.corpo = this.mD.corpo = true; this.mE.v = this.mD.v = 4.6; this.corpo = null; this.meu = false; this.parque = null; this.som = 0; this.S = new R.Cuboid(0.31, 0.38, 0.5); this.SS = [this.S, new R.Cuboid(0.26, 0.36, 0.43), new R.Cuboid(0.2, 0.34, 0.35), new R.Cuboid(0.13, 0.32, 0.25)]; this.s0 = this.SS[3]; this.poe();
  }
  get CABE() { return CABE; }
  get cheio() { return this.itens.length >= CABE; }
  // ---------- O que lá vai ----------
  poe() { this.m.position.set(this.x, this.y, this.z); this.m.rotation.set(0, this.yaw, 0); }
  vaga() { const u = new Set(this.itens.map(q => q.k)); for (let k = 0; k < CABE; k++) if (!u.has(k)) return k; return -1; }
  // Onde fica uma coisa dentro do cesto: as altas vão deitadas
  assenta(m, id, k) { const o = COISA[id], [x, y, z] = LUGAR[k], s = k * 2.4; if (o.h > 0.19) { m.rotation.set(PI / 2, 0, sin(s) * 0.16); m.position.set(x, y + 0.045 + (o.w > 0.15 ? 0.02 : 0), z - o.h / 2 + (z < -0.1 ? 0.1 : 0)); } else { m.rotation.set(0, sin(s) * 0.5, 0); m.position.set(x, y, z); } }
  mete(id) { const k = this.vaga(); if (k < 0) return null; const m = malha(this.g, id), q = { id, m, k }; this.assenta(m, id, k); this.m.add(m); this.itens.push(q); return q; }
  // Largada por cima do rebordo: cai até ao seu lugar
  cai(q, de) { if (!q) return; this.m.updateMatrixWorld(); q.p1 = q.m.position.clone(); q.p0 = this.m.worldToLocal(de.clone()); q.m.position.copy(q.p0); q.t = 0; this.caem = true; }
  mexe(dt) { if (!this.caem) return; let a = false; for (const q of this.itens) if (q.p0) { q.t += dt / 0.2; const u = min(1, q.t); q.m.position.lerpVectors(q.p0, q.p1, u); q.m.position.y = q.p0.y + (q.p1.y - q.p0.y) * u * u; if (u >= 1) q.p0 = null; else a = true; } this.caem = a; }
  tira(id) { for (let i = this.itens.length - 1; i >= 0; i--) if (this.itens[i].id === id) { const q = this.itens.splice(i, 1)[0]; q.m.removeFromParent(); return q; } return null; }
  // O ponto do mundo por cima do lugar onde vai entrar a próxima coisa (ou onde está uma que lá está)
  sitio(o, k, h = 0.2) { const [x, y, z] = LUGAR[clamp(k, 0, CABE - 1)]; eixos(this.yaw); return o.set(this.x + L.x * x + F.x * z, this.y + y + h, this.z + L.z * x + F.z * z); }
  ensaca(k) { const m = new THREE.Mesh(geoSaco(this.H, k), this.g.M.prop); m.castShadow = true; const n = this.sacos.length, [x, z] = SACO[n % 4]; m.position.set(x, CC.chao + 0.012 + (n > 3 ? 0.2 : 0), z); m.rotation.y = PI / 2 + sin(n * 3) * 0.2; this.m.add(m); this.sacos.push(m); }
  esvazia() { for (const q of this.itens) q.m.removeFromParent(); this.itens = []; }
  semSacos() { for (const m of this.sacos) m.removeFromParent(); this.sacos = []; }

  // ---------- Largado: um corpo com peso, que os carros empurram ----------
  solto() {
    if (this.corpo) return; const g = this.g, W = g.phys.world, b = this.corpo = W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(this.x, this.y + 0.02, this.z).setRotation({ x: 0, y: sin(this.yaw / 2), z: 0, w: cos(this.yaw / 2) }).setLinearDamping(1.1).setAngularDamping(1.6)), d = 18 + this.itens.length * 0.6 + this.sacos.length * 3, o = this.dono = { prop: true, k: 'carrinho', d: { mass: d }, body: b, pos: this.m.position, fixed: false };
    for (const [c, m] of [[R.ColliderDesc.cuboid(0.27, 0.05, 0.48).setTranslation(0, 0.05, 0), 0.6], [R.ColliderDesc.cuboid(CC.w, 0.23, CC.d).setTranslation(0, 0.72, 0), 0.4]]) { const q = W.createCollider(c.setMass(d * m).setFriction(0.35).setCollisionGroups(G.PROP), b); g.phys.own(q, o); }
  }
  preso() { const b = this.corpo; if (!b) return; for (let i = 0; i < b.numColliders(); i++) this.g.phys.disown(b.collider(i)); this.g.phys.world.removeRigidBody(b); this.corpo = this.dono = null; }
  // A imagem segue o corpo; quando lhe pegam volta a ficar de pé
  segue() { const b = this.corpo; if (!b || b.isSleeping()) return; const t = b.translation(), r = b.rotation(); this.x = t.x; this.y = t.y; this.z = t.z; this.yaw = atan2(2 * (r.x * r.z + r.w * r.y), 1 - 2 * (r.x * r.x + r.y * r.y)); this.m.position.set(t.x, t.y, t.z); this.m.quaternion.set(r.x, r.y, r.z, r.w); }
  some() { this.larga(true); this.preso(); this.m.removeFromParent(); this.morto = true; }

  // ---------- Pegar e largar ----------
  punho(o) { eixos(this.yaw); return o.set(this.x - F.x * ATRAS, this.y, this.z - F.z * ATRAS); }
  pega() { const g = this.g, p = g.player; if (this.meu || p.colo) return false; this.segue(); this.preso(); this.poe(); g.n.m.armas?.escolhe?.('maos', 1); p.largaCoisa?.(); p.dropCable?.(); this.meu = true; this.v = this.w = 0; this.volta = 1; this.vt = this.vp = 0; this.q = p.colo = { o: this.m, K: {}, leva: false, quieto: false, pesado: true, lento: 1, pose: {}, carrinho: this, anda: (dt, locked) => this.anda(dt, locked) }; return true; }
  larga(ja) {
    if (!this.meu) return; const p = this.g.player, b = p.b, H = [this.mE, this.mD]; this.meu = false; if (p.colo === this.q) p.colo = null; this.q = null; this.aoLargar?.(); this.aoLargar = null; if (!this.morto && !ja) this.solto(); if (b.rag || p.car || ja) { for (const h of H) { h.on = h.uso = false; h.w = 0; } if (!b.rag) { maoLivre(b, 'E'); maoLivre(b, 'D'); } return; }
    for (const h of H) h.solta(8); if (p.aposPose) return; const f = (c, dt) => { let a = false; if (this.meu) { if (p.aposPose === f) p.aposPose = null; return; } for (const h of H) { h.faz(c, dt); if (h.uso) a = true; } if (!a || c.rag || p.car || p.emb) { maoLivre(c, 'E'); maoLivre(c, 'D'); if (p.aposPose === f) p.aposPose = null; } }; p.aposPose = f;
  }
  // Entrou-se ou saiu-se com ele: aparece à frente de quem o leva
  salta() { const p = this.g.player; this.yaw = p.yaw; eixos(this.yaw); this.x = p.pos.x + F.x * ATRAS; this.z = p.pos.z + F.z * ATRAS; this.y = p.pos.y; this.volta = 0; this.v = this.w = 0; for (const h of [this.mE, this.mD]) h.uso = false; this.poe(); }

  // ---------- Cabe aqui? ----------
  livre(x, y, z, yaw, S = this.S) { const W = this.g.phys.world, p = this.g.player; return !W.intersectionWithShape({ x, y: y + 0.62, z }, { x: 0, y: sin(yaw / 2), z: 0, w: cos(yaw / 2) }, S, undefined, OBST, p.cl); }
  // Quem está à frente do carrinho; quem se pode afastar dá um passo para o lado
  alguem(x, z, yaw, ox, oz) {
    const g = this.g, sn = sin(yaw), cs = cos(yaw); for (const e of g.peds.list) { const dx = e.pos.x - x, dz = e.pos.z - z; if (abs(dx) > 1.1 || abs(dz) > 1.1 || abs(e.pos.y - this.y) > 1.2 || e.st === 'rag') continue; const f = dx * sn + dz * cs, l = dx * cs - dz * sn; if (abs(l) > 0.5 || abs(f) > 0.72) continue; /* já lá estava: só conta se se for mais para cima da pessoa */ if (hypot(e.pos.x - ox, e.pos.z - oz) < hypot(dx, dz) - 1e-4) continue; return e; } return null;
  }
  pode(x, z, yaw, y = this.y) {
    const q = this.parque; if (q && (x < q.x0 + 1.2 || x > q.x1 - 1 || z < q.z0 + 1 || z > q.z1 - 1)) { this.fora = true; return false; } const e = this.alguem(x, z, yaw, this.x, this.z); if (e) { this.quem = e; return false; } const k = this.folga(x, y, z, yaw); /* encravado: só se vai para onde não fique pior */ return !k || k < 9 && k <= this.folga(this.x, y, this.z, this.yaw);
  }
  // 0: cabe à vontade; 1, 2, 3: só uma caixa cada vez mais pequena cabe; 9: nem isso
  folga(x, y, z, yaw) { for (let i = 0; i < 4; i++) if (this.livre(x, y, z, yaw, this.SS[i])) return i; return 9; }

  // ---------- Andar com ele ----------
  anda(dt, locked) {
    const { g } = this, p = g.player, I = g.input, R0 = p.pos; if (p.agarrado || p.swim || p.preso) { this.larga(); p.anda(dt, locked); return; } if (!locked && I.pressed('KeyF')) { const v = p.nearestCar(); this.larga(); if (v) p.embarca(v); else p.anda(dt, locked); return; }
    if (this.volta) { this.regressa(dt, locked); return; }
    const mx = locked ? 0 : I.moveX, my = locked ? 0 : I.moveY, ml = min(1, hypot(mx, my)), corre = I.run && ml > 0.3 && !p.estafado, a = ml > 0.05 ? atan2(-mx, my) + p.cam.yaw : p.yaw, d = wrapAngle(a - p.yaw), peso = 1 + this.itens.length * 0.012 + this.sacos.length * 0.05; this.re = ml > 0.05 && abs(d) > (this.re ? 1.75 : 2.2);
    let vq = 0, wq = 0; if (ml > 0.05) { if (this.re) { vq = -1.05 * ml; wq = clamp(wrapAngle(d + PI) * 2.6, -1.3, 1.3); } else { vq = (corre ? 2.75 : 1.8) * ml * max(0, cos(d)) ** 1.5; wq = clamp(d * 4.2, -2.3, 2.3); } }
    p.stam = clamp(p.stam + (corre && vq > 1.5 ? -dt / 26 : dt / 7), 0, 1); if (p.stam < 0.015) p.estafado = true; else if (p.stam > 0.2) p.estafado = false; this.v = damp(this.v, vq, (abs(vq) < abs(this.v) ? 7 : 4.2) / peso, dt); this.w = damp(this.w, wq, 8 / peso, dt); if (abs(this.v) < 0.01 && !vq) this.v = 0; if (abs(this.w) < 0.01 && !wq) this.w = 0;
    const x0 = R0.x, z0 = R0.z, y0 = R0.y; this.quem = null; this.fora = false; let andou = 0;
    if (this.v || this.w || !p.grounded) {
      // Rodar e andar; só rodar; só andar; e, encostado a uma quina, deslizar um nada para o lado
      const lado = 0.55 * dt, T = [[this.w, this.v, 0], [0, this.v, 0], [this.w, 0, 0], [this.w * 0.4, this.v * 0.6, lado], [this.w * 0.4, this.v * 0.6, -lado], [0, 0, lado * Math.sign(-this.w || 1)], /* sem espaço para virar: puxa-se um nada para trás */ [this.w * 0.8, -0.5, 0], [0, vq > 0 && abs(this.w) > 0.5 ? -0.4 : 0, 0]]; let ok = false;
      for (const [w, v, l] of T) {
        const y = p.yaw + w * dt; eixos(p.yaw); const px = x0 + F.x * EIXO, pz = z0 + F.z * EIXO; eixos(y); const X = px + F.x * (v * dt - EIXO) + L.x * l, Z = pz + F.z * (v * dt - EIXO) + L.z * l, cx = X + F.x * ATRAS, cz = Z + F.z * ATRAS; if (!this.pode(cx, cz, y)) continue;
        const m = p.desloca(X - x0, -2 * dt, Z - z0), qx = R0.x + F.x * ATRAS, qz = R0.z + F.z * ATRAS; if (hypot(m.x - (X - x0), m.z - (Z - z0)) > 2e-4 && !this.pode(qx, qz, y)) { p.desloca(x0 - R0.x, 0, z0 - R0.z); R0.set(x0, y0, z0); p.rb.setTranslation({ x: x0, y: y0 + 0.88, z: z0 }, true); continue; }
        p.yaw = y; ok = true; if (v !== this.v) this.v *= Math.exp(-6 * dt); andou = (R0.x - x0) * F.x + (R0.z - z0) * F.z; break;
      }
      if (!ok) { if (abs(this.v) > 1.1) { this.bate(); } this.v *= Math.exp(-14 * dt); this.w *= Math.exp(-14 * dt); p.desloca(0, -2 * dt, 0); }
      if (this.quem && abs(vq) > 0.3) this.pede(this.quem); if (this.fora && vq && g.time > (this.fT || 0)) { this.fT = g.time + 8; g.hud.toast(DIZ.parque, 'dica'); }
    } else p.desloca(0, -2 * dt, 0);
    p.grounded = p.cc.computedGrounded(); p.air = p.grounded ? 0 : p.air + dt; if (p.air > 0.35) { this.larga(); return; } eixos(p.yaw); this.x = R0.x + F.x * ATRAS; this.z = R0.z + F.z * ATRAS; this.yaw = p.yaw; this.chao(dt); const sp = dt > 0 ? hypot(R0.x - x0, R0.z - z0) / dt : 0; p.speed = sp; p.vel.set(dt > 0 ? (R0.x - x0) / dt : 0, 0, dt > 0 ? (R0.z - z0) / dt : 0); p.swim = false; this.rodas(dt, abs(this.v) + abs(this.w) * 0.5);
    this.poe(); if (sp > 0.3) this.m.rotation.z = sin(g.time * 31) * 0.0018 * min(3, sp); this.corpoDe(dt, max(abs(andou) / max(dt, 1e-4), abs(this.w) * 0.45), this.v < -0.1);
  }
  corpoDe(dt, sp, tras) {
    const g = this.g, p = g.player, b = p.b; p.mostra(dt, { speed: sp > 0.12 ? min(sp, 4) : 0, firme: true, fecha: 3, dir: tras ? PI : 0, cansaco: clamp((0.5 - p.stam) * 2, 0, 1) }); if (b.rag) return; inclina(b, this.inc = damp(this.inc || 0, 0.05 + clamp(this.v, 0, 2.7) * 0.035, 7, dt)); this.barra(15); this.mE.faz(b, dt); this.mD.faz(b, dt); const pa = Math.floor(b.ph / PI + 0.04); if (pa !== p.pa) { p.pa = pa; if (sp > 0.6) g.audio.step(''); }
  }
  // Mãos na barra, palmas para baixo
  barra(k = 15) { eixos(this.yaw); for (const s of [1, -1]) { A.set(this.x + F.x * CC.barra[2] + L.x * 0.17 * s, this.y + CC.barra[1] + 0.012, this.z + F.z * CC.barra[2] + L.z * 0.17 * s); (s > 0 ? this.mE : this.mD).vai(A, P.copy(BAIXO).addScaledVector(F, 0.25), D.copy(F).addScaledVector(L, -0.12 * s), k, 12); } }
  chao(dt) { const p = this.g.player, y = this.g.n.dentro ? p.pos.y : p.chaoEm(this.x, p.pos.y, this.z); this.y = abs(y - this.y) > 0.5 ? p.pos.y : damp(this.y, y, 14, dt); }
  // As rodas: uma delas chia
  rodas(dt, v) { if (v < 0.25 || (this.som -= dt * v) > 0) return; this.som = 0.26; const a = this.g.audio; this.ch = ((this.ch || 0) + 1) % 7; a.burst?.(0.07, 420 + random() * 160, 170, 0.035 + min(0.05, v * 0.018), 'bandpass', 0.9); if (!this.ch) a.tone?.(1500, 1720, 0.07, 0.008, 'sine'); }
  bate() { const g = this.g; if (g.time < (this.bT || 0)) return; this.bT = g.time + 0.6; g.audio.golpe?.('corpo', 0.3, this.x, this.y + 0.6, this.z); g.audio.burst?.(0.16, 2600, 900, 0.09, 'bandpass', 3); }
  pede(e) { const g = this.g; if (g.time < (this.pT || 0)) return; this.pT = g.time + 5; if (!e.gone) { g.vida.fala.diz(e, pick(DIZ.gente), 1.8, 1.95); if (!e.dono?.faz && e.st === 'idle') { const a = atan2(this.x - e.pos.x, this.z - e.pos.z); e.yaw = dampAngle(e.yaw, a, 9, 0.12); } } if (!e.balcao && e.dono?.modo) this.desvia(e); }
  // Quem anda às compras chega-se para o lado e volta quando o carrinho passar
  desvia(e) { if (e.ia || e.desviou) return; const { x, z } = e.pos; eixos(this.yaw); const l = (x - this.x) * L.x + (z - this.z) * L.z, s = l < 0 ? -1 : 1; let X = 0, Z = 0, ok = false; for (const [d, f] of [[s * 0.75, 0], [-s * 0.95, 0], [0, 1.1], [s * 0.5, 0.8]]) { X = x + L.x * d + F.x * f; Z = z + L.z * d + F.z * f; if (this.g.player.livreEm(X, this.y, Z)) { ok = true; break; } } if (!ok) return; e.desviou = true; const y0 = e.yaw; let t = 0; const ia = e.ia = (q, dt) => { t += dt; const V1 = t > 6 && hypot(this.x - x, this.z - z) > 1.6, tx = V1 ? x : X, tz = V1 ? z : Z, d = hypot(tx - q.pos.x, tz - q.pos.z); if (V1 && d < 0.1) { if (q.ia === ia) q.ia = null; q.desviou = false; q.yaw = y0; return null; } return { tx: tx - q.pos.x, tz: tz - q.pos.z, sp: d < 0.08 ? 0 : 1.1, yaw: d < 0.2 ? y0 : undefined, k: 6 }; }; }

  // ---------- Voltar para trás da barra, a contornar o cesto ----------
  local(o = this.o2 ||= {}) { const p = this.g.player.pos; eixos(this.yaw); const x = p.x - this.x, z = p.z - this.z; o.l = x * L.x + z * L.z; o.f = x * F.x + z * F.z; return o; }
  // Por onde se vai do sítio onde se está até um ponto junto ao carrinho, sem passar por cima dele. Devolve [x, z] do próximo passo
  rumo(tl, tf) {
    const q = this.local(), s = abs(q.l) > 0.12 ? Math.sign(q.l) : this.ladoL ||= random() < 0.5 ? -1 : 1, dentroL = abs(q.l) < LADO - 0.08; let l = tl, f = tf; if (tf < -0.7) { if (q.f > 0.62 && dentroL) [l, f] = [s * 0.72, q.f + 0.05]; else if (q.f > -0.72 && !(abs(q.l) < 0.2 && q.f < -0.6)) [l, f] = [s * max(LADO, min(abs(q.l), 0.8)), -0.84]; } else if (q.f < -0.72 && abs(tl) > 0.3) { if (abs(q.l) < LADO - 0.12) [l, f] = [Math.sign(tl) * (LADO + 0.05), min(q.f + 0.25, -0.7)]; }
    eixos(this.yaw); return [this.x + L.x * l + F.x * f, this.z + L.z * l + F.z * f, l === tl && f === tf];
  }
  regressa(dt, locked) {
    const g = this.g, p = g.player, R0 = p.pos, I = g.input; this.vt += dt; const espera = this.pausa > 0 && hypot(I.moveX, I.moveY) < 0.3; this.pausa -= dt; const [x, z, fim] = this.rumo(0, -ATRAS), d = hypot(x - R0.x, z - R0.z); p.air = 0; if (espera) { p.desloca(0, -2 * dt, 0); p.vel.set(0, 0, 0); p.speed = this.dir = 0; if (this.uv) this.uv.x = this.uv.z = 0; } else chegaA(this, dt, x, z, fim ? this.yaw : atan2(x - R0.x, z - R0.z), 2.6, fim ? 0 : 0.3); const perto = fim && d < 0.45; this.vp = p.speed < 0.15 && !espera ? this.vp + dt : 0;
    if (perto && d < 0.4 && abs(wrapAngle(p.yaw - this.yaw)) < 0.7) this.barra(13); else { this.mE.solta(8); this.mD.solta(8); } p.mostra(dt, { speed: p.speed > 0.25 ? min(p.speed, 4) : 0, firme: true, dir: this.dir, fecha: perto ? 3 : 0 }); const b = p.b; if (!b.rag) { this.inc = damp(this.inc || 0, 0.04, 7, dt); if (this.inc > 0.004) inclina(b, this.inc); this.mE.faz(b, dt); this.mD.faz(b, dt); } const pa = Math.floor(b.ph / PI + 0.04); if (pa !== p.pa) { p.pa = pa; if (p.speed > 0.7) g.audio.step(''); } this.poe();
    if (fim && d < 0.05 && abs(wrapAngle(p.yaw - this.yaw)) < 0.12) { this.volta = 0; this.v = this.w = 0; this.ladoL = 0; } else if (this.vt > 4 || this.vp > 0.8) { /* não se chega lá: se for perto, puxa-se o carrinho para si; se não, fica onde está */ if (d < 0.7) { this.salta(); if (!this.livre(this.x, this.y, this.z, this.yaw, this.s0)) this.larga(); } else this.larga(); }
  }
  aoPunho(pausa = 0) { this.volta = 1; this.vt = this.vp = 0; this.pausa = pausa; }
}
