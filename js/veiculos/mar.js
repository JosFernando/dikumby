// Vida na baía: o catamarã de passageiros que liga dois cais, as boias dos canais, e encalhar e empurrar um barco.
// Os cais e o caminho por água funda procuram-se sozinhos, por isso serve para qualquer mapa.
import { perto } from './agua.js';
import * as THREE from 'three';
import { SEA } from '../materials.js';
import { recuo, waveHeight } from '../water.js';
import { Body } from '../people.js';
import { Boat } from '../barco.js';
import { GB } from '../geo.js';
import { clamp, damp, wrapAngle, smooth, fmtKz } from '../util.js';
import { V } from './base.js';
import { daqui } from './sitios.js';
import { geoBoia } from './desafios.js';

const hip = Math.hypot, t1 = V(), t2 = V(), rnd = (a, b) => a + (b - a) * Math.random(), pick = L => L[Math.floor(Math.random() * L.length)];
export const BILHETE = 1500;
// O bilhete de hoje: 1 500 Kz, ou nada quando a Câmara oferece a travessia
const bilhete = g => g.n.preco('catamara', BILHETE);
// Bancos do catamarã: o jogador fica no convés aberto de trás, os outros espalham-se
export const LUGAR = [1.95, 1.36, -5.72]; const BANCOS = [[-1.6, 1.36, -4.62], [1.15, 1.36, -4.62], [-1.9, 1.36, -6.82], [1.6, 1.36, -0.04], [-1.2, 1.36, 0.96], [-1.8, 1.36, -2.04]];
const DIZ = ['Mussulo, Mussulo! O barco é bom, só não te mexas muito.', 'Olha a cidade daqui. Parece que nunca há engarrafamento.', 'Se vires um golfinho, a viagem fica ao mesmo preço.', 'Segura o chapéu, que o vento da baía não devolve.', 'De carro ainda estavas a sair da garagem.'];
let VERDE = null, VERM = null, POITA = null, CABO = null;
function geoCabo() { const g = new GB(); g.tube([[0, 0, 0], [0, -0.09, 0.5], [0, 0, 1]], 0.014, 4, [0.42, 0.36, 0.25]); return g.build(); }
// Bóia de fundeio: bola laranja com cinta branca e argola em cima
function geoPoita() { const g = new GB(), o = [0.85, 0.2, 0.02]; g.lathe(0, 0, [[0.03, -0.3], [0.17, -0.25], [0.29, -0.08], [0.31, 0.02]], 12, o); g.lathe(0, 0, [[0.312, 0.02], [0.3, 0.1]], 12, [0.86, 0.84, 0.78]); g.lathe(0, 0, [[0.3, 0.1], [0.2, 0.22], [0.05, 0.26]], 12, o); g.tube([[-0.06, 0.24, 0], [-0.05, 0.33, 0], [0, 0.36, 0], [0.05, 0.33, 0], [0.06, 0.24, 0]], 0.012, 5, [0.3, 0.3, 0.32]); return g.build(); }

export class Mar {
  constructor(g, M) { this.g = g; this.M = M; this.cat = null; this.via = null; this.boias = []; this.pronto = false; this.it = this.procura(); this.avE = 0; (g.fx.extra ||= []).push(br => this.brilha(br)); }
  fundo(x, z, p) { const c = this.g.city; return Math.max(c.height(x, z), c.inCity(x, z) ? c.ground(x, z) : -99) < SEA - p; }
  dentro(x, z, m) { const W = this.M.mundo; return x > W.x0 + m && x < W.x1 - m && z > W.z0 + m && z < W.z1 - m; }

  // ================= Procurar a rota =================
  *procura() {
    const S = this.M.sitios, W = this.M.mundo, P = S.L.filter(s => s.tipo === 'cais'); for (const s of P) { this.poeBoias(s); yield; } if (P.length < 2) return; const F = 30, nx = Math.ceil((W.x1 - W.x0) / F), nz = Math.ceil((W.z1 - W.z0) / F), A = new Uint8Array(nx * nz), X = i => W.x0 + (i + 0.5) * F, Z = j => W.z0 + (j + 0.5) * F; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X(i), z = Z(j); A[j * nx + i] = this.dentro(x, z, 50) && this.fundo(x, z, 2) && this.fundo(x + 13, z, 1.8) && this.fundo(x - 13, z, 1.8) && this.fundo(x, z + 13, 1.8) && this.fundo(x, z - 13, 1.8) ? 1 : 0; if (i % 24 === 23) yield; }
    // De cada cais, em largura: distância a todos os outros por água funda
    const cel = s => { const x = s.x + Math.sin(s.yaw) * 60, z = s.z + Math.cos(s.yaw) * 60; let b = -1, m = 90; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (A[j * nx + i]) { const d = hip(X(i) - x, Z(j) - z); if (d < m) { m = d; b = j * nx + i; } } return b; }, C = P.map(cel); yield; const pares = []; for (let a = 0; a < P.length; a++) { if (C[a] < 0) continue; const de = new Int32Array(nx * nz).fill(-2), L = [C[a]]; de[C[a]] = -1; for (let k = 0; k < L.length; k++) { const u = L[k], i = u % nx, j = (u / nx) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const p = i + dx, q = j + dz, n = q * nx + p; if (p < 0 || q < 0 || p >= nx || q >= nz || !A[n] || de[n] !== -2 || (dx && dz && (!A[j * nx + p] || !A[q * nx + i]))) continue; de[n] = u; L.push(n); } if (k % 600 === 599) yield; } for (let b = a + 1; b < P.length; b++) { if (C[b] < 0 || de[C[b]] === -2) continue; const N = []; for (let u = C[b]; u >= 0; u = de[u]) N.push([X(u % nx), Z((u / nx) | 0)]); N.reverse(); let l = 0; for (let k = 1; k < N.length; k++) l += hip(N[k][0] - N[k - 1][0], N[k][1] - N[k - 1][1]); pares.push({ a: P[a], b: P[b], N, l }); } yield; }
    // A travessia mais comprida que ainda não aborrece; se as manobras não couberem, tenta-se o par seguinte
    // Havendo cais no Mussulo, a carreira é a do Mussulo, que é a que toda a gente conhece
    const vale = p => (p.l > 1500 ? 1500 - p.l : p.l) + (/mussulo/i.test(p.a.nome + p.b.nome) ? 2000 : 0); pares.sort((p, q) => vale(q) - vale(p)); for (const p of pares) { const N = this.estica(p.N); yield; let best = null; for (const ha of [1, -1]) for (const hb of [1, -1]) { const r = [this.curva(p.a, ha, p.b, hb, N)]; yield; if (!r[0]) continue; r.push(this.curva(p.b, hb, p.a, ha, [...N].reverse())); yield; if (r[1] && (!best || r[0].L + r[1].L < best[0].L + best[1].L)) { best = r; best.h = [ha, hb]; } } if (!best) continue; this.lugares([p.a, p.b]); for (const s of [p.a, p.b]) { const i = s.vagas.findIndex(v => v.fim); if (i >= 0) { const v = s.vagas[i].v; if (v && !v.driver && !v.removed) v.remove(); s.vagas.splice(i, 1); } } for (const r of best) S.arreda(r.S, 14, true); this.g.docas = [p.a, p.b].map((s, i) => { const d = this.doca(s, best.h[i]), [x, z] = d.em(9, 1.2); return { x, z, yaw: d.yaw, w: 7.5, l: 34 }; }); this.cat = { P: [p.a, p.b], r: best, k: 0, st: 'doca', t: 20, s: 0, v: 0, boat: null, gente: [], x: 0, z: 0, yaw: 0 }; this.onde(); break; }
  }
  doca(s, h) { const X = Math.sin(s.yaw), Z = Math.cos(s.yaw); return { x: s.x + X * 3.25, z: s.z + Z * 3.25, X, Z, hx: Z * h, hz: -X * h, yaw: Math.atan2(Z * h, -X * h), em: (a, b) => [s.x + X * (3.25 + b) + Z * h * a, s.z + Z * (3.25 + b) - X * h * a] }; }
  // Tira os cantos do caminho em grelha enquanto a linha recta for por água funda
  estica(N) { const livre = (a, b) => { const l = hip(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; for (let q = 0; q <= l; q += 9) for (const o of [-9, 0, 9]) if (!this.fundo(a[0] + dx * q - dz * o, a[1] + dz * q + dx * o, 1.9)) return false; return true; }; const R = [N[0]]; let i = 0; while (i < N.length - 1) { let j = N.length - 1; while (j > i + 1 && !livre(N[i], N[j])) j--; const a = N[i], b = N[j], l = hip(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 130)); for (let k = 1; k <= n; k++) R.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); i = j; } return R; }
  // Curva macia de um cais ao outro: sai a direito ao longo da ponta, dá a volta para fora e chega encostado
  curva(A, ha, B, hb, N) {
    const a = this.doca(A, ha), b = this.doca(B, hb), P = [[a.x, a.z], a.em(22, 5), a.em(38, 26)], n0 = N[0], n1 = N[N.length - 1]; if ((n0[0] - a.x) * a.hx + (n0[1] - a.z) * a.hz < 34) P.push(a.em(26, 56)); for (const q of N) if (hip(q[0] - a.x, q[1] - a.z) > 74 && hip(q[0] - b.x, q[1] - b.z) > 74) P.push(q); if ((n1[0] - b.x) * b.hx + (n1[1] - b.z) * b.hz > -34) P.push(b.em(-26, 56)); P.push(b.em(-38, 26), b.em(-22, 5), [b.x, b.z]);
    const c = new THREE.CatmullRomCurve3(P.map(p => V(p[0], 0, p[1])), false, 'centripetal'), L = c.getLength(), n = Math.max(12, Math.round(L / 4)), S = c.getSpacedPoints(n).map(p => [p.x, p.z]); for (let i = 0; i <= n; i++) if (!this.fundo(S[i][0], S[i][1], 1.25)) return null; const Y = S.map((p, i) => { const q = S[Math.min(n, i + 1)], o = S[Math.max(0, i - 1)]; return Math.atan2(q[0] - o[0], q[1] - o[1]); }); Y[0] = a.yaw; Y[n] = b.yaw; const vm = Y.map((y, i) => { const w = Math.abs(wrapAngle(Y[Math.min(n, i + 1)] - Y[Math.max(0, i - 1)])) / (2 * L / n); return clamp(0.22 / Math.max(w, 1e-3), 2.4, 8.8); }); return { S, Y, vm, L, n, u: L / n };
  }

  // ================= A travessia =================
  onde() { const C = this.cat, R = C.r[C.k], f = C.st === 'doca' ? 0 : clamp(C.s / R.u, 0, R.n), i = Math.min(R.n - 1, Math.floor(f)), k = f - i, a = R.S[i], b = R.S[i + 1]; C.x = a[0] + (b[0] - a[0]) * k; C.z = a[1] + (b[1] - a[1]) * k; C.yaw = R.Y[i] + wrapAngle(R.Y[i + 1] - R.Y[i]) * k; }
  update(dt) {
    const g = this.g; if (!this.M.sitios.pronto) return; if (!this.pronto) { const t0 = performance.now(); let r; do r = this.it.next(); while (!r.done && performance.now() - t0 < 1.4); if (r.done) this.pronto = true; return; } this.encalha(dt); this.canal(dt); this.poitas(); const C = this.cat; if (!C) return;
    // O tempo da viagem corre mesmo longe do jogador; o barco só existe perto
    const R = C.r[C.k]; if (C.st === 'doca') { C.v = 0; C.t -= dt; if (C.t < 3.2 && !C.apito) { C.apito = true; this.apita(); } if (C.t <= 0) { C.st = 'vai'; C.s = 0; C.apito = false; C.fala = 7; } } else { const falta = R.L - C.s, i = clamp(Math.floor(C.s / R.u), 0, R.n); let vt = Math.min(R.vm[i], R.vm[Math.min(R.n, i + 5)], Math.sqrt(2 * 0.42 * Math.max(0, falta)) + 0.25, 1.2 + C.s * 0.24); if (recuo(C.x, C.z) < -1) vt = 0; C.v = damp(C.v, vt, 1.4, dt); C.s += C.v * dt; if (C.s >= R.L - 0.15) this.atraca(); } this.onde();
    const d = hip(C.x - g.focus.x, C.z - g.focus.z); if (!C.boat && d < 640) this.poeBarco(); else if (C.boat && d > 720) this.tiraBarco(); if (C.boat?.removed) { C.boat = null; this.tiraGente(); }

    if (this.via) this.viaja(dt);
  }
  // Embarcar na ponta do cais, enquanto o barco está encostado
  lugares(P) { const g = this.g; P.forEach((s, i) => g.n.lugar({ id: 'tr:cat' + i, x: s.x, z: s.z, y: s.y, r: 5.2, nome: 'Catamarã', quando: () => { const C = this.cat; return !!C && !this.via && C.st === 'doca' && C.k === i && C.t > 0.6; }, texto: () => `Embarcar para ${this.curto(P[1 - i])} · ${bilhete(g) ? fmtKz(bilhete(g)) : 'de graça'}`, faz: () => { const k = bilhete(g); if (!k || g.n.paga(k, 'Bilhete do catamarã')) this.embarca(i, false, k); } })); }
  // Um amigo vai a bordo do dele: o nosso anda com ele. Se também cá vamos, só acerta devagar, e só um segue o outro
  segue([k, vai], p, manda) {
    const C = this.cat; if (!C) return; const R = C.r[k], igual = C.k === k && (C.st === 'vai') === !!vai; if (this.via && (!manda || !igual)) return; if (!igual) { C.k = k; C.st = vai ? 'vai' : 'doca'; C.s = 0; C.v = 0; this.sg = 0; } if (!vai) { C.t = Math.max(C.t, 1.5); return; }
    const perto = this.sg && Math.abs(C.s - this.sg) < 60, i0 = perto ? Math.max(0, Math.floor(C.s / R.u) - 14) : 0, i1 = perto ? Math.min(R.n, i0 + 28) : R.n; let b = 0, m = 1e9; for (let i = i0; i <= i1; i++) { const y = R.Y[i], c = Math.cos(y), s = Math.sin(y), d = hip(R.S[i][0] + LUGAR[0] * c + LUGAR[2] * s - p.x, R.S[i][1] - LUGAR[0] * s + LUGAR[2] * c - p.z); if (d < m) { m = d; b = i; } } if (m > 40) return; const s = this.sg = Math.max(0.1, b * R.u), e = s - C.s; if (Math.abs(e) > 30) { if (!this.via) C.s = s; } else if (Math.abs(e) > R.u) C.s += clamp(e, -3, 3) * 0.02;
  }
  curto(s) { const m = /^(Cais|Pontão) (da|do|de) (.+?)( \d+)?$/.exec(s.nome); return m ? `${m[2] === 'da' ? 'a ' : m[2] === 'do' ? 'o ' : ''}${m[3]}${m[4] ? ` (${m[1].toLowerCase()}${m[4]})` : ''}` : s.nome; }
  atraca() { const C = this.cat, W = this.via; C.st = 'doca'; C.k = 1 - C.k; C.s = 0; C.v = 0; C.t = 38; this.apita(0.5); if (!W && C.boat && C.boat.dCam > 60) this.trocaGente(); if (W) this.desembarca(); }
  apita(k = 1) { const g = this.g, C = this.cat, d = hip(C.x - g.camera.position.x, C.z - g.camera.position.z), q = 0.34 * k / (1 + d * 0.02); if (d > 420) return; for (const [f, w] of [[147, 0], [185, 0.02]]) { f > 150 || g.audio.toca?.('f_navio', { v: q * 2.2, r: 1.6 }); } }
  poeBarco() {
    const g = this.g, C = this.cat, b = C.boat = this.M.cria('catamara', { x: C.x, z: C.z, yaw: C.yaw }); if (!b) return; b.driver = 'mestre'; b.lock = 'Só entra a bordo quem tem bilhete'; b.longeDorme = true; b.carreira = true; b.step = dt => this.passo(b, dt); b.render = (a, dt) => { Boat.prototype.render.call(b, a, dt); this.senta(b, dt); }; this.trocaGente();
  }
  tiraBarco() { const C = this.cat, b = C.boat; C.boat = null; this.tiraGente(); if (b && !b.removed) b.remove(); }
  tiraGente() { this.falta = 0; for (const b of this.cat.gente) b.dispose(); this.cat.gente = []; }
  trocaGente() { const g = this.g, C = this.cat; this.tiraGente(); this.falta = Math.min(BANCOS.length, g.Q.peds > 14 ? 5 : 3) + 1; }
  /* só aparecem quando o barco está perto, um por imagem */ embarcaUm() { const g = this.g, C = this.cat, i = C.gente.length, b = new Body(g, i ? pick(['p1', 'p3', 'p5', 'p7', 'p8', 'p10', 'mama1', 'mama2']) : 'p9', rnd(0.95, 1.03)); b.root.visible = false; C.gente.push(b); this.falta--; }
  senta(b, dt) { const C = this.cat, vis = b.dCam < 75; if (this.falta > 0 && b.dCam < 130 && (this.vez = (this.vez | 0) + 1) % 4 === 0) this.embarcaUm(); const S = b.pendura; for (let i = 0; i < C.gente.length; i++) { const p = C.gente[i]; p.root.visible = vis; if (!vis) continue; if (!i) b.senta(p, dt, false); else { b.pendura = BANCOS[i - 1]; b.senta(p, dt, true); } } b.pendura = S; }
  // As ondas são as da física; o caminho é imposto, para encostar sempre no mesmo sítio
  passo(b, dt) {
    const C = this.cat, B = b.body; if (b.pos.distanceToSquared(this.g.focus) > 56000) { b.pp.copy(b.pos); b.pq.copy(b.quat); b.pos.set(C.x, SEA - b.S.lin + 0.1, C.z); b.quat.setFromAxisAngle(t1.set(0, 1, 0), C.yaw); b.fwd.set(Math.sin(C.yaw), 0, Math.cos(C.yaw)); b.vel.copy(b.fwd).multiplyScalar(C.v); b.speed = b.fwdSpeed = C.v; B.setTranslation(b.pos, false); B.setRotation(b.quat, false); return; }
    b.ctl.throttle = C.st === 'vai' ? clamp(C.v / 9, 0.1, 1) : 0; Boat.prototype.step.call(b, dt); const v = B.linvel(), w = B.angvel(), fx = Math.sin(C.yaw), fz = Math.cos(C.yaw), ex = C.x - b.pos.x, ez = C.z - b.pos.z, e = hip(ex, ez), k = e > 2.5 ? 2.5 / e : 1; if (e > 30) { b.teleport(C.x, SEA, C.z, C.yaw); return; } B.setLinvel({ x: fx * C.v + ex * k * 1.3, y: v.y, z: fz * C.v + ez * k * 1.3 }, true); B.setAngvel({ x: w.x, y: clamp(wrapAngle(C.yaw - Math.atan2(b.fwd.x, b.fwd.z)) * 1.6, -0.45, 0.45), z: w.z }, true); b.lemeV = damp(b.lemeV, clamp(w.y * 2.4, -1, 1), 3, dt);
  }

  // ================= Ir a bordo =================
  servicos(s) {
    const C = this.cat, g = this.g, i = C ? C.P.indexOf(s) : -1; if (i < 0) return []; const cá = C.st === 'doca' && C.k === i, R = C.r[C.k], seg = cá ? 0 : C.st === 'doca' ? C.t + R.L / 6.5 : (R.L - C.s) / 6.5; return [{ nome: `Catamarã para ${this.curto(C.P[1 - i])}`, desc: cá ? 'O Luar da Baía está no cais. Sai já contigo' : `O Luar da Baía chega ${seg > 50 ? 'daqui a pouco' : 'já'}. Com bilhete, embarcas quando ele encostar`, ...(bilhete(g) ? { preco: bilhete(g) } : { valor: 'De graça' }), ok: !g.missions.run && !g.n.act && !g.police.level, faz: () => { g.n.fechaTudo(); g.resume(); this.chama(i, bilhete(g)); } }];
  }
  // Bilhete comprado ao balcão: se o barco anda por fora, salta-se a espera
  chama(i, pagou = BILHETE) { const g = this.g, C = this.cat; if (C.st === 'doca' && C.k === i) { this.embarca(i, false, pagou); return; } g.fade(1); g.n.daqui(0.6, () => { this.tiraBarco(); C.st = 'doca'; C.k = i; C.s = 0; C.v = 0; C.t = 12; C.apito = false; this.onde(); this.poeBarco(); this.embarca(i, true, pagou); g.fade(0); }); }
  embarca(i, ja, pagou = BILHETE) {
    const g = this.g, n = g.n, p = g.player, C = this.cat, s = C.P[i]; if (!C.boat) this.poeBarco(); if (!C.boat || !n.comeca('travessia', m => this.fimViagem(m))) { p.money += pagou; g.hud.toast(`Acaba primeiro o que tens a meio${pagou ? '. Devolveram-te o bilhete' : ''}`, 'alerta'); return; }
    g.missions.endTaxi?.(); p.dropCable?.(); this.via = { i, st: ja ? 'vai' : 'sobe', k: 0, t: 0, de: p.pos.clone(), y0: p.yaw, yaw: C.yaw, d: 0 }; p.preso = true; p.guia = this.gv ||= () => { p.grounded = true; p.air = 0; p.swim = false; }; C.t = Math.min(C.t, 5); p.cam.yaw = s.yaw + 0.5; p.cam.pitch = 0.24; p.cam.idle = 0; p.cam.t = null; g.hud.objective(`Travessia para ${this.curto(C.P[1 - i])}`, 'Travessia'); n.ensina('t:travessia'); this.M.sitios.fala(s, pick(['Boa viagem! Cuidado com o degrau.', 'Sobe, sobe, que o mestre não espera!']));
  }
  viaja(dt) {
    const g = this.g, n = g.n, p = g.player, W = this.via, C = this.cat, b = C.boat, I = g.input; W.t += dt; p.preso = true; p.ocupado = g.time + 1; if (!b || b.removed) return n.acaba('fim'); if (W.st === 'espera') return;
    if (n.accao('tr:salta', 'Saltar a travessia', { d: 0, sempre: true })) { W.st = 'espera'; g.fade(1); n.daqui(0.6, () => { if (this.via !== W) return; C.s = C.r[C.k].L; if (C.st === 'doca') C.k = W.i; C.st = 'vai'; this.atraca(); this.onde(); if (C.boat) C.boat.teleport(C.x, SEA, C.z, C.yaw); g.fade(0); }); return; }
    if (W.st === 'vai' && (I.pressed('KeyF') || (I.touch.on && n.accao('tr:borda', 'Ir à água', { d: 0, tecla: 'T', sempre: true })))) { b.ponto(3.6, 1.7, LUGAR[2], t1); const x = t1.x, z = t1.z, y = t1.y; n.acaba('borda'); p.place(x, y, z, Math.atan2(b.lf.x, b.lf.z)); g.hud.toast('Homem ao mar!', 'alerta'); return; }
    const R = p.b.root; b.ponto(...LUGAR, t1); if (W.st === 'sobe') { W.k = Math.min(1, W.k + dt / 1.3); const k = smooth(0, 1, W.k); R.position.lerpVectors(W.de, t1, k); R.position.y += Math.sin(Math.PI * k) * 0.7; R.rotation.set(0, W.y0 + wrapAngle(C.yaw - W.y0) * k, 0); p.b.pose(dt, { speed: 2.2, sit: W.k > 0.86 }); if (W.k >= 1) W.st = 'vai'; }
    b.ponto(LUGAR[0], 1.76, LUGAR[2], t2); p.pos.copy(t2); p.rb.setTranslation({ x: t2.x, y: t2.y - 600, z: t2.z }, false); p.yaw = C.yaw; p.speed = 0; p.vel.set(0, 0, 0); const dy = wrapAngle(C.yaw - W.yaw); W.yaw = C.yaw; p.cam.yaw += dy; if (C.st === 'vai' && (C.fala = (C.fala ?? 7) - dt) < 0) { C.fala = rnd(13, 20); const q = C.gente[0]; if (q) g.vida?.fala?.diz({ pos: q.root.position }, pick(DIZ), 4, 2); }
  }
  desembarca() { const g = this.g, W = this.via; if (!W) return; W.fim = true; g.n.acaba('chegou'); }
  fimViagem(m) { const g = this.g, p = g.player, W = this.via; this.via = null; if (!W) return; g.hud.objective(''); p.cam.t = null; if (m === 'chegou' || m === 'fim') { const s = this.cat.P[m === 'chegou' ? this.cat.k : W.i], [x, z] = daqui(s, 0, -2.4); p.place(x, s.y + 0.06, z, s.yaw + Math.PI); if (m === 'chegou') { g.hud.toast(`Chegaste: ${s.nome}`, 'bom'); g.stats.viagens = (g.stats.viagens || 0) + 1; g.save(); } } }
  // Senta o corpo depois de o barco estar desenhado no sítio, e segue-o de fora (C muda a distância e entra nos olhos)
  depois(dt) {
    const W = this.via, C = this.cat, b = C?.boat, g = this.g; if (!W || !b) return; const p = g.player, B = p.b, c = g.camera, K = p.cam; if (W.st !== 'sobe') { const S = b.pendura; b.pendura = LUGAR; b.senta(B, dt, true); b.pendura = S; } if (K.mode === 2) { B.root.visible = false; return; } B.root.visible = true; if (g.cut) return; const D = W.d = damp(W.d || 5, K.mode === 1 ? 23 : 14.5, 2.2, dt), a = clamp(K.pitch, -0.05, 1.1), cp = Math.cos(a); if (K.idle > 5) { K.yaw += Math.sin(g.time * 0.1) * 0.0006; K.pitch = damp(K.pitch, 0.22, 0.6, dt); } t1.copy(b.rp); t1.y += 3.1; t2.set(t1.x - Math.sin(K.yaw) * cp * D, t1.y + Math.sin(a) * D, t1.z - Math.cos(K.yaw) * cp * D); const y = waveHeight(t2.x, t2.z, g.time) + 0.7; if (t2.y < y) t2.y = y; c.position.copy(t2); c.lookAt(t1); c.fov = damp(c.fov, 56, 3, dt); c.updateProjectionMatrix();
  }

  // ================= Boias do canal =================
  poeBoias(s) { for (const e of [1, -1]) for (const [a, b] of [[15, 58], [19, 44], [15, 74]]) { const [x, z] = daqui(s, e * a, b); if (!this.fundo(x, z, 1.1) || !this.dentro(x, z, 30)) continue; this.boias.push({ x, z, dx: 0, dz: 0, vx: 0, vz: 0, e, m: null, f: Math.random() * 6 }); break; } }
  canal(dt) {
    const g = this.g, F = g.focus, t = g.time; for (const o of this.boias) { const d = hip(o.x - F.x, o.z - F.z); if (d > 270) { if (o.m) { g.scene.remove(o.m); o.m = null; } continue; } if (!o.m) { if (d > 240) continue; o.m = new THREE.Mesh(o.e > 0 ? VERM ||= geoBoia([0.72, 0.05, 0.03]) : VERDE ||= geoBoia([0.03, 0.36, 0.14]), g.M.prop); o.m.castShadow = true; g.scene.add(o.m); }
      // Presa ao fundo por uma corrente: quem lhe bate empurra-a e ela volta
      let ax = -o.dx * 1.5 - o.vx * 0.9, az = -o.dz * 1.5 - o.vz * 0.9; const X = o.x + o.dx, Z = o.z + o.dz; for (const v of g.vehicles) { if (!v.boat || v.voa || Math.abs(v.pos.x - X) > 11 || Math.abs(v.pos.z - Z) > 11) continue; const rx = X - v.pos.x, rz = Z - v.pos.z, f = rx * v.fwd.x + rz * v.fwd.z, l = rx * v.fwd.z - rz * v.fwd.x, L = v.S.L / 2 + 0.5, w = v.S.W / 2 + 0.55; if (Math.abs(f) > L || Math.abs(l) > w) continue; const e = l < 0 ? -1 : 1, k = (w - Math.abs(l)) * 26 + 3; ax += v.fwd.z * e * k + v.vel.x * 1.4; az += -v.fwd.x * e * k + v.vel.z * 1.4; if (!(o.som > t) && v.speed > 1.5) { o.som = t + 0.8; if (d < 60) g.audio.ruido?.('o_agua', 0.4); } }
      o.vx = clamp(o.vx + ax * dt, -9, 9); o.vz = clamp(o.vz + az * dt, -9, 9); o.dx = clamp(o.dx + o.vx * dt, -5, 5); o.dz = clamp(o.dz + o.vz * dt, -5, 5); const h = waveHeight(X, Z, t); o.m.position.set(X, h, Z); o.m.rotation.set((waveHeight(X, Z + 1, t) - h) * 0.7 + o.vz * 0.09 + Math.sin(t * 1.6 + o.f) * 0.05, 0, -(waveHeight(X + 1, Z, t) - h) * 0.7 - o.vx * 0.09 + Math.sin(t * 1.25 + o.f) * 0.06); }
  }
  // Bóias de fundeio, uma por barco ao largo, com o cabo esticado até à proa
  poitas() {
    const g = this.g, c = g.camera.position, t = g.time; for (const s of this.M.sitios.L) if (s.tipo === 'cais') for (const v of s.vagas) {
      if (!v.ancora) continue; const d = hip(v.x - c.x, v.z - c.z), ver = d < (v.bm ? 170 : 150) && s.d < 300 && !v.foge; if (!ver) { if (v.bm) { g.scene.remove(v.bm); g.scene.remove(v.cm); v.bm = v.cm = null; } continue; } if (!v.bm) { v.bm = new THREE.Mesh(POITA ||= geoPoita(), g.M.prop); v.cm = new THREE.Mesh(CABO ||= geoCabo(), g.M.prop); g.scene.add(v.bm, v.cm); }
      const h = waveHeight(v.x, v.z, t); v.bm.position.set(v.x, h + 0.03, v.z); v.bm.rotation.set(Math.sin(t * 1.5 + v.x) * 0.1, 0, Math.sin(t * 1.2 + v.z) * 0.12); const u = v.v, on = !!u && !u.removed && u.amarra?.boia && d < 75; v.cm.visible = on; if (on) { t1.set(v.x, h + 0.27, v.z); u.ponto(0, u.S.proa || u.S.H * 0.62, u.S.L * 0.47, t2); v.cm.position.copy(t1); v.cm.scale.set(1, 1, t1.distanceTo(t2)); v.cm.lookAt(t2); }
    }
  }
  brilha(br) { const g = this.g; if (g.sky.night < 0.2) return; for (const o of this.boias) if (o.m && (g.time * 0.55 + o.f) % 1 < 0.45) { t1.set(0, 1.55, 0).applyEuler(o.m.rotation).add(o.m.position); const s = 0.42 + clamp(t1.distanceTo(g.camera.position) / 130, 0, 1.2); br.add({ x: t1.x, y: t1.y, z: t1.z, l: 0.02, s0: s, s1: s, r: o.e > 0 ? 1 : 0.1, g: o.e > 0 ? 0.1 : 1, b: o.e > 0 ? 0.05 : 0.3, a: 0.85, drag: 0, grav: 0 }); } }

  // ================= Encalhar e empurrar =================
  // Dá-se gás ou marcha atrás e o barco não sai do sítio: está em seco, fora da água, tombado ou entalado. Um botão põe-no na água livre mais perto
  preso(v, dt) {
    const c = v.ctl, quer = c.throttle > 0.3 || c.brake > 0.3, mal = v.sub < 0.45 || v.encalhado > 1.1 || v.up.y < 0.35; v.presoT = quer && v.speed < 0.7 ? Math.min(6, (v.presoT || 0) + dt) : Math.max(0, (v.presoT || 0) - dt * (v.speed > 1.6 ? 5 : 0.3));
    if (v.presoT > (mal ? 1.2 : 3.4) && this.g.n.accao('tr:solta', 'Soltar o barco', { tecla: 'G', d: 0.3 })) this.solta(v);
  }
  solta(b) {
    const g = this.g; if (this.aSoltar) return; this.aSoltar = true; g.fade(1); if (g.cable && (b.cable === g.cable || b.towed || b.towing)) g.player.dropCable();
    g.n.daqui(0.5, () => {
      this.aSoltar = false; g.fade(0); if (b.removed) return; const s = this.M.sitios.perto('cais', b.pos.x, b.pos.z), q = perto(g, b.kind, b.S, b.pos.x, b.pos.z, Math.atan2(b.fwd.x, b.fwd.z), { raio: 56, fora: b, sai: 10 }) || (s && this.M.sitios.naAgua(s, b.kind, b)); if (!q) { g.hud.toast('Não há água livre aqui perto', 'alerta'); return; }
      b.teleport(q.x, SEA + 0.1, q.z, q.yaw); b.encalhado = b.presoT = 0; b.puxa = 0; if (!b.driver) b.amarra = { x: q.x, z: q.z, yaw: q.yaw, folga: 0.6 }; b.body.wakeUp();
    });
  }
  raso(b) { return this.g.city.height(b.pos.x, b.pos.z) > SEA - 0.75; }
  encalha(dt) {
    const g = this.g, p = g.player, v = p.car; if (recuo(p.pos.x, p.pos.z) < -1) return; /* na Kalema não há água para onde os empurrar */ if (v?.boat && !v.voa && !v.remoto && v.driver === 'player') this.preso(v, dt);
    const E = this.emp; if (E) { E.t -= dt; const b = E.b; if (E.t < 0 || b.removed || p.car || p.st !== 'foot') { this.emp = null; p.poseExtra = null; return; } const v0 = b.vel.x * E.x + b.vel.z * E.z, k = b.S.mass * dt * (E.t > 0.2 && v0 < 3.4 ? 8.6 : 1.2); b.body.applyImpulse({ x: E.x * k, y: b.S.mass * dt * 4.4, z: E.z * k }, true); if (Math.random() < 0.3) g.fx.dust?.(t1.copy(p.pos).setY(p.pos.y + 0.1), t2.set(0, 1, 0), [0.6, 0.5, 0.36], 0.4, 0.4); return; }
    if (v || p.st !== 'foot') return; let b = null, m = 1e9; for (const o of g.meusV || []) { if (!o.boat || o.voa || o.remoto || o.driver || o.carreira || o.cenario || o.speed > 2.2) continue; const d = hip(o.pos.x - p.pos.x, o.pos.z - p.pos.z); if (d < o.S.L / 2 + 1.5 && d < m && Math.abs(o.pos.y - p.pos.y) < 2.5 && (this.raso(o) || (!o.lock && o.sub < 0.2))) { m = d; b = o; } } if (!b) return; const mao = this.raso(b) && b.S.mass <= 2500; if (!g.n.accao('tr:empurra', mao ? 'Empurrar o barco' : 'Pôr o barco na água', { tecla: 'G', d: m })) return; if (!mao) { this.solta(b); return; }
    let x = 0, z = 0, q = 1e9; for (let k = 0; k < 16; k++) { const a = k * 0.3927, h = g.city.height(b.pos.x + Math.sin(a) * 9, b.pos.z + Math.cos(a) * 9) + g.city.height(b.pos.x + Math.sin(a) * 18, b.pos.z + Math.cos(a) * 18) * 0.5; if (h < q) { q = h; x = Math.sin(a); z = Math.cos(a); } } this.emp = { b, x, z, t: 1 }; b.amarra = null; p.yaw = Math.atan2(x, z); p.poseExtra = { hold: true, lean: 0.3 }; g.audio.ruido?.('o_agua', 0.5); n_diz(g);
  }
}
const n_diz = g => { if (Math.random() < 0.4) g.vida?.fala?.diz({ pos: g.player.pos }, pick(['Força… mais uma!', 'Anda lá, barquinho!', 'Um, dois… agora!']), 1.8, 2); };
