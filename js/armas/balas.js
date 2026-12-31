// Tiros: por onde passa a bala, o que apanha, e o que se vê e se ouve. A bala é instantânea; o risco de luz é só para se ver.
// O dano em pessoas entra todo por combate.fere(). Bichos, bebés e o recreio da escola não entram nestas contas: a bala nem os vê.
import * as THREE from 'three';
import { G } from '../physics.js';
import { clamp, smooth } from '../util.js';
import { BLINDAGEM } from './lista.js';
import { Restos } from './restos.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), t1 = V(), t2 = V(), t3 = V(), t4 = V(), O = V(), D = V(), qa = new THREE.Quaternion(), EZ = V(0, 0, 1), rnd = (a, b) => a + (b - a) * Math.random();
// Tudo menos corpos caídos: quem já está no chão não leva mais
const TIRO = ((0xffff << 16) | 7) >>> 0;
// Recta contra um poste vertical (x, z, de y0 a y1, raio r): distância a que entra, ou -1
function poste(o, d, x, z, y0, y1, r) {
  const ox = o.x - x, oz = o.z - z, a = d.x * d.x + d.z * d.z, b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - r * r; if (a < 1e-6) return c < 0 && d.y < 0 && o.y > y1 ? o.y - y1 : -1; const k = b * b - a * c; if (k < 0) return -1; const s = Math.sqrt(k); let t = (-b - s) / a; if (t < 0) { if ((-b + s) / a < 0) return -1; t = 0; } const y = o.y + d.y * t; if (y >= y0 && y <= y1) return t; const u = (-b + s) / a, h = y > y1 ? y1 : y0, w = d.y ? (h - o.y) / d.y : -1; return w >= t && w <= u ? w : -1;
}
const bola = (o, d, x, y, z, r) => { const a = x - o.x, b = y - o.y, c = z - o.z, t = a * d.x + b * d.y + c * d.z, k = a * a + b * b + c * c - t * t; return t < 0 || k > r * r ? -1 : t - Math.sqrt(r * r - k); };

export class Balas {
  constructor(g) { this.g = g; this.X = new Restos(g); this.alvos = new Set(); this.riscos = []; this.nr = 0; this.nm = 0; this.sussT = 0; }
  // Um corpo de pé: { t, zona } ou nada. q: jogador, peão ou amigo em rede
  corpo(o, d, q, max) {
    const P = q.pos, s = q.isPlayer ? 1 : q.escala || 1, tc = (P.x - o.x) * d.x + (P.y + 0.95 - o.y) * d.y + (P.z - o.z) * d.z; if (tc < -1.2 || tc > max + 1.2) return null; const ex = o.x + d.x * tc - P.x, ey = o.y + d.y * tc - P.y - 0.95, ez = o.z + d.z * tc - P.z; if (ex * ex + ey * ey + ez * ez > 1.4) return null;
    const b = q.isPlayer ? q.b : q._b || (q.ped ? null : q.b), senta = q.senta ? 0.62 : 1; let cx = P.x, cy = P.y + 1.62 * s * senta, cz = P.z; if (b?.bones && !b.rag && b.root?.visible !== false) { b.bones[4].getWorldPosition(t4); if (t4.distanceToSquared(P) < 5) { cx = t4.x; cy = t4.y + 0.09 * s; cz = t4.z; } }
    let t = bola(o, d, cx, cy, cz, 0.15 * s); if (t >= 0 && t < max) return { t, zona: 'cabeca' }; const mx = (cx + P.x) / 2, mz = (cz + P.z) / 2; t = poste(o, d, mx, mz, P.y + 0.84 * s * senta, cy - 0.12 * s, 0.215 * s); if (t >= 0 && t < max) return { t, zona: 'tronco' }; t = poste(o, d, P.x, P.z, P.y + 0.05, P.y + 0.86 * s * senta, 0.17 * s); return t >= 0 && t < max ? { t, zona: 'pernas' } : null;
  }
  serve(e, quem) { return e !== quem && !e.gone && e.st !== 'rag' && !e.crianca && !e.intocavel && !e.lu?.ko; }
  // O primeiro obstáculo de uma recta. so: 'olho' quando é só para saber para onde se aponta (não se escolhe quem está atrás do ombro)
  raio(o, d, max, quem, fora) {
    const g = this.g, h = g.phys.cast(o.x, o.y, o.z, d.x, d.y, d.z, max, TIRO, fora || quem?.car?.body || null, true); let t = h ? h.timeOfImpact : max, r = { t, h, n: h?.normal || null, dono: h ? g.phys.owner.get(h.collider.handle) : null, e: null, zona: null };
    for (const e of g.peds.list) { if (!this.serve(e, quem)) continue; const c = this.corpo(o, d, e, r.t); if (c) r = { t: c.t, h: null, n: null, dono: null, e, zona: c.zona }; } const pl = g.player; if (quem !== pl && !pl.car && pl.st !== 'rag' && !g.dying) { const c = this.corpo(o, d, pl, r.t); if (c) r = { t: c.t, h: null, n: null, dono: null, e: pl, zona: c.zona }; }
    if (g.rede?.on) for (const a of g.rede.malta()) { if (a === quem || a.v || !a.b?.root.visible) continue; const c = this.corpo(o, d, a, r.t); if (c) r = { t: c.t, h: null, n: null, dono: null, e: null, amigo: a, zona: c.zona }; }
    for (const A of this.alvos) { const x = A.raio(o, d, r.t); if (x >= 0 && x < r.t) r = { t: x, h: null, n: A.n, dono: null, e: null, alvo: A, zona: null }; } if (d.y < -1e-4) { const m = g.city.inCity(o.x + d.x * r.t, o.z + d.z * r.t) ? -99 : -1.75, x = (m - o.y) / d.y; if (x > 0 && x < r.t) r = { t: x, h: null, n: null, dono: null, e: null, agua: true }; } return r;
  }
  // de: donde sai (V); para: ponto a que se aponta (V); quem: autor; a: arma; cone: abertura; boca: ponta do cano (V) para o que se vê
  tiro({ de, para, quem, a, cone = 0, boca, mudo, fogo = 1 }) {
    const g = this.g, eu = quem === g.player, n = a.bagos || 1, A = new Map(), B = boca || de; t1.subVectors(para, de).normalize(); const fx = t1.x, fy = t1.y, fz = t1.z; let P1 = null; for (let i = 0; i < n; i++) {
      const c = cone * Math.sqrt(Math.random()), w = Math.random() * 6.283, h = Math.hypot(fx, fz) || 1e-3; D.set(fx + (Math.cos(w) * fz / h + Math.sin(w) * -fy * fx / h) * c, fy + Math.sin(w) * h * c, fz + (Math.cos(w) * -fx / h + Math.sin(w) * -fy * fz / h) * c).normalize(); O.copy(de); const max = a.alcance * 1.7, r = this.raio(O, D, max, quem), P = V(O.x + D.x * r.t, O.y + D.y * r.t, O.z + D.z * r.t), q = 1 - 0.55 * smooth(a.alcance * 0.45, a.alcance * 1.15, r.t); P1 ||= P; if (i < 3 && r.t > 5) this.risco(B, P, a);
      if (r.e) { const k = A.get(r.e) || { d: 0, n: 0, z: {} }; k.d += a.dano * q * (r.zona === 'cabeca' ? (a.bagos ? 1.5 : 2.3) : r.zona === 'pernas' ? 0.62 : 1); k.n++; k.z[r.zona] = (k.z[r.zona] || 0) + 1; k.P = P; A.set(r.e, k); } else if (r.amigo) { r.amigo.b.reage?.({ zona: r.zona, x: D.x, z: D.z, forca: 0.4 }); g.fx.poeira(P, 1, 0.3); if (eu && g.n.m.fogo?.acerta(r.amigo, { dano: a.dano * q * (r.zona === 'cabeca' ? (a.bagos ? 1.5 : 2.3) : r.zona === 'pernas' ? 0.62 : 1), zona: r.zona, tipo: a.bagos ? 'chumbo' : 'bala', x: D.x, z: D.z, forca: a.forca || 1, derruba: (a.derruba || 0.2) * (r.zona === 'pernas' ? 1.5 : 1) })) { this.aoAcertar?.(r.amigo, null, r.zona); if (i === 0) g.audio.toca?.('g_bala', { v: 0.5, r: 1, x: P.x, y: P.y, z: P.z, raio: 60 }); } } else if (r.alvo) { r.alvo.acerta(P, quem, a); this.furo(P, r.alvo.n, 0.7); } else if (r.agua) g.fx.splash(P, 3, 0.25); else if (r.h) this.coisa(r, P, D, a, q, quem, i);
    }
    for (const [e, k] of A) { const z = Object.keys(k.z).sort((x, y) => k.z[y] - k.z[x])[0], f = Math.min(1.9, (a.forca || 1) * (a.bagos ? 0.35 + k.n * 0.16 : 1)); this.pessoa(e, k, z, f, de, quem, a); } if (!mudo) this.clarao(B, fx, fy, fz, a, a.abafa ? 0.3 : fogo); g.audio.tiro(a.som, B.x, B.y, B.z, a.abafa ? 0.3 : 1); const t = g.time; if ((t > (this.avT || 0) || eu) && !a.abafa) { this.avT = t + 0.25; g.n.avisa('disparo', de.x, de.z, quem, P1); } if (!eu) this.passou(de, P1); return { P: P1, gente: A };
  }
  pessoa(e, k, zona, forca, de, quem, a) {
    const g = this.g, C = g.n.m.combate; if (!C?.fere) return; const der = clamp((a.derruba || 0.2) * (a.bagos ? k.n / a.bagos * 1.3 : 1) * (zona === 'pernas' ? 1.5 : zona === 'cabeca' ? 1.3 : 1), 0, 1); const r = C.fere(e, { dano: k.d, tipo: a.bagos ? 'chumbo' : 'bala', zona, de: { x: de.x, z: de.z }, forca, derruba: der, autor: quem }); g.fx.poeira(k.P, 2, 0.35, [0.62, 0.58, 0.54]); g.audio.golpe?.('soco', 0.5, k.P.x, k.P.y, k.P.z); if (zona === 'pernas' && r?.dano > 0 && !e.officer) e.coxoT = g.time + 14; /* quem leva na perna fica a coxear */ if (quem === g.player) this.aoAcertar?.(e, r, zona); return r;
  }
  // De que é feito o sítio onde a bala bateu (os nomes são os de js/armas/restos.js)
  chaoDe(r, P, n) { const g = this.g; if (n && n.y < 0.7) return 'parede'; if (g.n.dentro) return 'pave'; const t = String(g.city.surface(P.x, P.z, g.city.tags?.get(r.h?.collider?.handle)) || 'pave'); return /sand|areia/.test(t) ? 'sand' : /dirt|terra|grass|relva/.test(t) ? 'dirt' : /asph/.test(t) ? 'asphalt' : 'pave'; }
  // Chapa, vidro, pneu, objecto solto ou parede
  coisa(r, P, d, a, q, quem, i) {
    const g = this.g, o = r.dono, n = r.n, cam = g.camera.position.distanceTo(P); if (o?.wheels) { this.carro(o, P, d, n, a, q, quem); return; } if (o?.prop) { const k = a.dano * (a.bagos ? 0.35 : 1); if (o.fixed) { if (o.d.break ? o.d.break < 900 : o.d.mass < 30) g.props.break(o, { x: d.x * k * 1.4, y: k * 0.4, z: d.z * k * 1.4 }, P); } else o.body.applyImpulseAtPoint({ x: d.x * k * 0.9, y: d.y * k * 0.9 + 2, z: d.z * k * 0.9 }, P, true); if (cam < 60) this.X.impacto(P, n || { x: -d.x, y: -d.y, z: -d.z }, o.d.metal || o.d.mass > 60 ? 'ferro' : 'madeira', a.bagos ? 0.4 : 0.8, P.y - 0.8); return; }
    if (r.h && g.n.m.estragos?.bala(r, P, d, a, q, quem) || cam > 90) return; this.X.impacto(P, n, this.chaoDe(r, P, n), a.bagos ? 0.5 : 1, n && n.y > 0.7 ? P.y : g.city.ground(P.x, P.z)); if (n) this.furo(P, n, a.bagos ? 0.6 : 1); if (i === 0 && cam < 45) g.audio.burst(0.05, 2600, 700, 0.12 / (1 + cam * 0.1), 'bandpass');
  }
  carro(v, P, d, n, a, q, quem) {
    const g = this.g, S = v.S, l = v.local(P, t2), cam = g.camera.position.distanceTo(P), bl = BLINDAGEM[v.blinda || 0] || BLINDAGEM[0], k = a.dano * q; g.fx.sparks(P, a.bagos ? 1 : 3, v.vel); if (cam < 70) g.audio.burst(0.07, 2100, 380, 0.24 / (1 + cam * 0.07), 'bandpass'); if (v.remoto && quem === g.player) { if (g.n.m.fogo?.noCarro(v.remoto, k)) this.aoFurar?.(v, P); } if (v.remoto || v.dead) return; const roda = v.wheels?.findIndex(w => Math.abs(l.z - w.z) < S.R * 1.02 && l.y < S.R * 1.9 && w.side === Math.sign(l.x) && Math.abs(l.x) > S.W * 0.3) ?? -1;
    if (roda >= 0 && !bl.pneu && !v.boat && Math.random() < (a.bagos ? 0.3 : 0.75)) v.fura(roda); else if (!v.boat && S.roof && l.y > S.H * 0.6 && !bl.vidro) { t3.set(n?.x || 0, 0, n?.z || 0).applyQuaternion(qa.copy(v.quat).invert()); const nome = t3.z > 0.45 ? 'v_pb' : t3.z < -0.45 ? 'v_vt' : 'v_' + (l.z > 0 ? 'f' : 't') + (l.x > 0 ? 'e' : 'd'); v.asp?.parte?.(nome); g.audio.golpe?.('vidro', 0.6, P.x, P.y, P.z); } else if (n && Math.random() < (a.bagos ? 0.12 : 0.35)) v.dent?.(P, n, 0.9 + (a.forca || 1) * 0.5);
    v.health -= k * 0.3 * (l.z > S.L * 0.22 ? 1.5 : 1) * (1 - bl.corta); if (!v.driver && v.temAlarme) v.alarme = 9; const ai = v.ai; if (ai && v.driver === ai) { ai.medo = g.time + 9; ai.wait = 0; } if (quem === g.player) { v.moved = true; this.aoFurar?.(v, P); } if (v.driver === 'player' && quem !== g.player) this.dentro(v, l, a, q, quem, bl);
  }
  // Quem vai ao volante leva só o que passa a chapa e os vidros
  dentro(v, l, a, q, quem, bl) { const C = this.g.n.m.combate; if (l.y < v.S.H * 0.42 || Math.random() > (bl.vidro ? 0.22 : 0.42)) return; C?.fere(this.g.player, { dano: a.dano * q * 1.1 * (1 - bl.corta), tipo: 'bala', zona: 'tronco', de: quem.pos, forca: 0.6, derruba: 0, autor: quem }); }
  // Assobio de uma bala que passa perto
  passou(de, P) { const g = this.g, c = g.player.pos, t = g.time; if (t < this.sussT) return; t1.subVectors(P, de); const l = t1.length() || 1; t1.divideScalar(l); const k = clamp(t2.set(c.x - de.x, c.y + 1.4 - de.y, c.z - de.z).dot(t1), 0, l), d = t2.addScaledVector(t1, -k).length(); if (d < 2.4 && k > 3) { this.sussT = t + 0.12; g.audio.burst(0.09, 3800, 1200, 0.16 / (0.5 + d), 'bandpass'); } }

  // ---------- O que se vê ----------
  clarao(B, x, y, z, a, k = 1) {
    const fx = this.g.fx, s = (a.longa ? 0.5 : 0.36) * (a.bagos ? 1.4 : 1) * k; fx.luz?.(B.x + x * 0.4, B.y + 0.15, B.z + z * 0.4, 9 + s * 14, [4.2 * k, 2.6 * k, 1.1 * k], 0.075); const olho = clamp(this.g.camera.position.distanceTo(B) / 1.6, 0.42, 1); this.X.clarao(B, x, y, z, a, k * olho); fx.glow?.add({ x: B.x + x * 0.08, y: B.y + y * 0.08, z: B.z + z * 0.08, l: 0.05, s0: s * 0.6 * olho, s1: s * olho, r: 3, g: 1.9, b: 0.7, a: 0.6, drag: 0, grav: 0 });
    for (let i = 0; i < (a.bagos ? 4 : 2); i++) fx.smoke?.add({ x: B.x, y: B.y, z: B.z, vx: x * rnd(1, 3.4) + rnd(-0.3, 0.3), vy: y * 2 + rnd(0.1, 0.5), vz: z * rnd(1, 3.4) + rnd(-0.3, 0.3), l: rnd(0.35, 0.75), s0: 0.05, s1: a.bagos ? 0.55 : 0.32, r: 0.72, g: 0.72, b: 0.72, a: 0.22, drag: 3.4, grav: -0.25 });
  }
  risco(A, B, a) {
    const g = this.g; if (!this.mr) { this.mr = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); this.gr = new THREE.BoxGeometry(1, 1, 1); this.gr.translate(0, 0, 0.5); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(this.gr, this.mr); m.visible = false; m.frustumCulled = false; g.scene.add(m); this.riscos.push({ m, t: 9, l: 0, A: V(), d: V() }); } }
    const r = this.riscos[this.nr = (this.nr + 1) % this.riscos.length]; r.A.copy(A); r.d.subVectors(B, A); r.l = r.d.length() || 1; r.d.divideScalar(r.l); r.t = 0; r.v = 320; r.m.quaternion.setFromUnitVectors(EZ, r.d); r.c = Math.min(a.longa ? 9 : 6, r.l * 0.6); r.e = a.bagos ? 0.008 : 0.013;
  }
  furo(P, n, k = 1) {
    const g = this.g, N = 60; if (!this.im) { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); if (x) { const f = x.createRadialGradient(16, 16, 1, 16, 16, 15); f.addColorStop(0, 'rgba(6,5,5,1)'); f.addColorStop(0.32, 'rgba(14,12,11,.95)'); f.addColorStop(0.45, 'rgba(60,54,48,.55)'); f.addColorStop(1, 'rgba(70,64,58,0)'); x.fillStyle = f; x.fillRect(0, 0, 32, 32); } const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; const m = this.im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: T, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N); m.frustumCulled = false; m.count = 0; m.renderOrder = 2; g.scene.add(m); this.M = new THREE.Matrix4(); }
    const m = this.im, s = 0.075 * k; t3.set(n.x, n.y, n.z).normalize(); qa.setFromUnitVectors(EZ, t3); this.M.compose(t4.copy(P).addScaledVector(t3, 0.006), qa, t3.set(s, s, s)); const i = this.nm++ % N; m.setMatrixAt(i, this.M); m.count = Math.min(N, this.nm); m.instanceMatrix.needsUpdate = true;
  }
  // O tiro de um amigo em rede: vê-se e ouve-se, e mais nada
  soVista(B, P, a) { const g = this.g; t1.subVectors(P, B); const l = t1.length() || 1; t1.divideScalar(l); this.clarao(B, t1.x, t1.y, t1.z, a); g.audio.tiro(a.som, B.x, B.y, B.z); if (l > 5) this.risco(B, P, a); const r = this.raio(t2.copy(B).clone(), t1.clone(), Math.min(l + 1.5, a.alcance * 1.7)); if (r.n && r.t > l - 1.5) { g.fx.poeira(P, 2, 0.5, [0.6, 0.56, 0.5]); if (!r.dono) this.furo(P, r.n, a.bagos ? 0.6 : 1); } this.passou(B, P); }
  update(dt) { this.X.update(dt); for (const r of this.riscos) { if (r.t > 0.4) { if (r.m.visible) r.m.visible = false; continue; } const a = r.t * r.v, b = Math.min(r.l, a + r.c); r.t += dt; if (a >= r.l) { r.t = 9; r.m.visible = false; continue; } r.m.visible = true; r.m.position.copy(r.A).addScaledVector(r.d, a); r.m.scale.set(r.e, r.e, Math.max(0.05, b - a)); } }
}
