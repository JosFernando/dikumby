// Gente de corpo inteiro sentada nos carros: quem conduz, quem vai à boleia, quem está ao volante do carro ao lado.
// A pessoa que se vê pelo vidro é a mesma que anda na rua, com a mesma cara e a mesma roupa. Mais ao longe continua a
// figura simples (gente.js), pintada com as cores dessa pessoa.
import * as THREE from 'three';
import { carGeo, temGeo } from '../carbody.js';
import { clamp, damp, lerp, wrapAngle } from '../util.js';
import { prepara, agarra, braco, perna, pega, noAro, junta, inclina } from '../veiculos/maos.js';
import { ficha } from '../gente/cores.js';
import { quem } from '../gente/quem.js';
import { temMalha } from '../people.js';
const { sin, cos, atan2, hypot, min, max, PI } = Math, V = () => new THREE.Vector3(), t = V(), pick = a => a[(Math.random() * a.length) | 0], rnd = (a, b) => a + (b - a) * Math.random(), SIT = { sit: true, speed: 0 }, SITG = { sit: true, speed: 0, fecha: 3 }, NADA = {};

// ---------- Quem é ----------
const PESADOS = ['estiv1', 'mecan1', 'mecan2', 'mecan3', 'obra1', 'obra2', 'p8', 'p0'], PRACA = ['p0', 'p1', 'p4', 'p9', 'p12', 'p13'], FINOS = ['p6', 'p7', 'func1', 'func2', 'func3', 'p11'];
const POR = { policia: ['policia'], policiaSUV: ['policia'], valores: ['segur1'], executivo: FINOS, limusina: FINOS, taxi: PRACA, candongo: PRACA, candongonovo: PRACA, autocarro: PRACA, minibus: PRACA, bombeiros: ['mecan3', 'obra2'], ambulancia: ['func1', 'p1'] };
for (const k of ['camiao', 'contentor', 'basculante', 'cisterna', 'lixo', 'reboque']) POR[k] = PESADOS;
// Quem não vai ao volante: estudantes de bata (nada de violento lhes toca), quem leva cesto ou carga à cabeça, quem anda a treinar ou de fato de banho
const NAO = /^(alun|zunga|mama|corre|bola|praia|peixe|pesca|sobao|robot|avo)/;
// O dono da ficha o (v.cond, ou um passageiro de v.asp.gente). Escolhe-se à primeira vez que alguém precisa de saber
export function pessoa(g, v, o, guia) {
  if (o.P) return o.P; let look, i = (Math.random() * 6) | 0, L = guia && POR[v.kind]; if (L) look = pick(L); else for (let k = 0; k < 7 && !look; k++) { const q = quem(g, v.pos.x, v.pos.z, { tipo: 'povo' }); if (!NAO.test(q.look) && !/\|/.test(q.look) && !ficha0(q.look, q.v)?.cesto) { look = q.look; i = q.v; } }
  return o.P = { look: look || 'p1', v: i, escala: rnd(0.95, 1.04) };
}
export const condutor = (g, v) => pessoa(g, v, v.cond ||= { pele: (Math.random() * 6) | 0, roupa: (Math.random() * 10) | 0 }, true);
// Alguém da rua que entra: fica a mesma pessoa lá dentro
export const lugarPara = (e, i) => { const o = [i, (Math.random() * 6) | 0, (Math.random() * 10) | 0]; o.P = { look: e.look, v: e.v, escala: e.escala }; return o; };
// Põe na rua quem vai ao volante de v, com o corpo que já se via lá dentro se o houver
export function tiraDe(g, v, pos, yaw, set = {}) {
  const P = condutor(g, v), b = g.desenho?.vol?.entrega(v); let e; if (b) { levanta(b); b.root.position.copy(pos); b.root.rotation.set(0, yaw, 0); e = g.peds.recebe(b, pos, yaw, set); } else e = g.peds.spawn({ pos, look: P.look, set: { yaw, variante: P.v, escala: P.escala, ...set } }); return e;
}
const ficha0 = (l, v) => { try { return ficha(l, v); } catch { return null; } };
// Cores para a figura simples (pele e roupa). Ler a textura de uma aparência custa: uma nova por fotograma, no máximo
let lida = -1; const crua = (n, k) => { const q = x => (x / 255) ** 2; return new THREE.Color(q(n >> 16 & 255) * k, q(n >> 8 & 255) * k, q(n & 255) * k); };
export function tinta(g, P) { if (P.pele || P.semCor) return P; if (lida === g.time) return null; lida = g.time; const f = ficha0(P.look, P.v); if (!f) { P.semCor = true; return P; } P.pele = crua(f.k[0], 1.05); P.roupa = crua(f.k[1], 0.5); return P; }

// ---------- Lugares ----------
const LUG = new Map();
// Medidas do lugar i: assento, altura até ao forro, chão, até onde chegam os pés e, para quem guia, o volante [x, y, z, raio, inclinação]
export function lugar(v, i = 0) {
  const id = v.kind + '|' + i; let L = LUG.get(id); if (L !== undefined) return L; if (!v.asp || !temGeo(v.kind, 0)) return null; const S = v.S, u = carGeo(v.kind, 0).userData, l = u.lug?.[i]; if (!l) { LUG.set(id, null); return null; }
  const frente = i === 0 || (i === 1 && Math.abs(l[2] - u.lug[0][2]) < 0.3 && S.L < 8.4 && !S.obra?.startsWith?.('auto')), tecto = u.roof ? u.roof(clamp(l[2] - 0.15, S.rr, S.rf)) : l[1] + 1.12;
  LUG.set(id, L = { x: l[0], y: l[1], z: l[2], alto: tecto - l[1] - 0.045, chao: u.y0 ?? l[1] - 0.44, pes: frente ? min(0.72, (u.zA ?? l[2] + 0.92) - l[2] - 0.15) : 0.44, vol: i ? null : u.vol, fora: S.W / 2 - Math.abs(l[0]), frente }); return L;
}
export const sentados = (v, i) => !!v.reais && v.game.time - (v.reais[i] ?? -9) < 0.3;

// ---------- A pose ----------
// Senta o corpo b no lugar i do carro v. o: { guia: false para quem não leva as mãos ao volante, olha: rumo da cabeça, mira: { s, dir, longa } }
export function senta(b, v, i, dt, o) {
  o ||= NADA; /* quem já não está assustado passa null */
  const L = lugar(v, i); if (!L || b.rag) return false; const r = b.root, B = b.bones; let M = b.sent;
  if (!M || M.v !== v || M.i !== i) { const e = M ? M.e : r.scale.x; M = b.sent = { v, i, e, o: V(), rc: 0, k: 1, dl: 0, sw: 0, pt: 0, ol: 0, cx: 0, br: 0, y: undefined, s: v.fwdSpeed || 0, fase: Math.random() * 9, m: 0 }; for (const m of b.meshes) m.castShadow = false; }
  /* de capota em baixo endireita-se um pouco, mas os olhos ficam por trás do pára-brisas */ const cima = L.alto + (v.asp.aberta ? 0.08 : 0), alto = M.alto = v.S.capota ? damp(M.alto ?? cima, cima, 3, dt) : L.alto;
  (v.reais ||= [])[i] = v.game.time; const e = M.e, tr = (B[1].position.y + B[2].position.y + B[3].position.y + B[4].position.y) * e, topo = 0.255 * e, hy = b.hy * e, n0 = 0.085 + tr * cos(0.2) + topo, n1 = -0.03 + tr * cos(0.72) + topo, u = clamp((n0 * 0.96 - alto) / ((n0 - n1) * 0.96), 0, 1), n = lerp(n0, n1, u), k = alto >= n0 ? 1 : clamp(alto / n, 0.86, 1), rc = v.S.recl ?? (alto > 1.18 ? 0.13 : lerp(0.2, 0.72, u)), y0 = lerp(0.085, -0.03, u);
  M.k = k; M.rc = rc; r.scale.setScalar(e * k); const zA = L.z + max(-0.02, -0.12 + 0.46 * sin(rc)), yA = L.y + y0 * k; M.o.set(L.x, yA - hy * k, zA); poe0(b, v); r.visible = true;
  // O corpo sente as curvas e as travagens
  const g = v.game, yaw = atan2(v.fwd.x, v.fwd.z), dq = max(dt, 1e-3), w = M.y === undefined ? 0 : clamp(wrapAngle(yaw - M.y) / dq, -3, 3), ac = clamp((v.fwdSpeed - M.s) / dq, -30, 14); M.y = yaw; M.s = v.fwdSpeed; M.sw = damp(M.sw, clamp(w * v.fwdSpeed * 0.013, -0.15, 0.15), 4, dt); M.pt = damp(M.pt, clamp(-ac * 0.011, -0.08, 0.2), 5, dt); M.m += dt;
  const guia = i === 0 && o.guia !== false && L.vol, re = guia && v.gear === -1 && v.fwdSpeed < -0.4, st = v.wheels ? (v.wheels[0].steer + v.wheels[1].steer) / 2 : 0; M.dl = damp(M.dl, clamp(st * 2.7, -1.6, 1.6), 9, dt); M.ol = damp(M.ol, o.olha ?? (re ? -1.05 : guia ? clamp(st * 1.15, -0.55, 0.55) + sin(g.time * 0.43 + M.fase) * 0.09 : sin(g.time * 0.31 + M.fase) * 0.34 + sin(g.time * 0.13 + M.fase * 2) * 0.3), re ? 6 : 4, dt); M.re = damp(M.re || 0, re ? 1 : 0, 6, dt);
  b.pose(dt, guia && !o.gazua && !o.luta && !o.mira && (v.driver === 'player' || g.camera.position.distanceToSquared(v.rp) < 90) ? SITG : SIT); b.a.sit = 1; const al = guia ? M.al ||= 0 : 0; const tw = -M.re * 0.4 + clamp(M.ol, -0.6, 0.6) * 0.16, mira = o.mira, ab = mira ? mira.s * 0.2 : 0; M.ab = damp(M.ab || 0, ab, 10, dt); const luta = o.luta ? sin(g.time * 15 + M.fase) * 0.1 : 0, gz = M.gz = damp(M.gz || 0, o.gazua ? 1 : 0, 9, dt), li = M.sw - M.ab + luta;
  B[0].rotation.set(-rc * 0.62, 0, li * 0.2); B[1].rotation.set(-rc * 0.3 + M.pt * 0.6 + al * 0.6, tw * 0.4, li * 0.4); B[2].rotation.set(-rc * 0.08 + M.pt * 0.4 + al * 0.4, tw * 0.6, li * 0.4); B[3].rotation.set(rc * 0.32 - M.pt * 0.2, 0, -li * 0.3); B[4].rotation.set(rc * 0.62 - M.pt * 0.35 + 0.02 - al * 0.8, clamp(M.ol, -1.2, 1.2), -li * 0.5); if (gz > 0.01) { B[2].rotateX(gz * 0.3); B[4].rotateX(gz * 0.4); } /* v.baixa: toda a gente se encolhe; quem guia deita-se para o meio do carro, os outros dobram-se para a frente */ const bx = M.bx = damp(M.bx || 0, v.baixa || 0, 5, dt); if (bx > 0.01) { const lado = i === 0 ? L.x >= 0 ? 1 : -1 : 0, fr = lado ? 0.42 : 0.84; B[1].rotateX(bx * fr); B[2].rotateX(bx * fr * 0.7); B[1].rotateZ(bx * lado * 0.66); B[2].rotateZ(bx * lado * 0.42); B[4].rotateX(bx * 0.2); } prepara(b);
  // Mãos: no volante, na manete das mudanças quando a caixa muda, ou pousadas nas pernas
  if (guia && bx < 0.25) {
    const [x, y, z, R, inc] = L.vol, manual = !v.S.ele && v.driver === 'player'; if (manual && v.shiftT > 0) M.cx = 0.42; else M.cx -= dt; M.br = damp(M.br, M.cx > 0 ? 1 : 0, 13, dt);
    for (const s of [1, -1]) {
      if (mira && mira.s === s) { naJanela(b, v, L, s, mira); continue; } if (o.luta && o.s === s) { ponto(v, L.x + s * 0.4, L.y + 0.45 + sin(g.time * 17) * 0.07, zA + 0.3 + cos(g.time * 13) * 0.08, t); braco(b, s, t, 0.35); continue; } if (gz > 0.5) { ponto(v, x + s * 0.06 + sin(g.time * 21 + s) * 0.012, y - R - 0.05 + sin(g.time * 27 + s) * 0.01, z + 0.03, t); braco(b, s, t, 0.5); continue; } const a = (s > 0 ? 0.3 : PI - 0.3) - M.dl * 0.62, h = R - 0.005; ponto(v, x + cos(a) * h, y + sin(a) * h * cos(inc), z + sin(a) * h * sin(inc), t); if (s < 0 && M.br > 0.01) { ponto(v, L.x - 0.33, L.y + 0.15, zA + 0.36, t2); t.lerp(t2, M.br); } noAro(b, s, t, v.rq, a, inc, s < 0 ? M.br : 0, 0.55); if (s > 0 || M.br < 0.05) junta();
    } M.al = inclina(al, 0.42); // endireita-se do encosto o que for preciso para os braços chegarem
  } else for (const s of [1, -1]) { if (mira && mira.s === s) { naJanela(b, v, L, s, mira); continue; } ponto(v, L.x + s * 0.12, yA + 0.14 * k, zA + 0.27, t); braco(b, s, t, 0.42); pega(b, s, -0.35, 0, 0.25); }
  // Pés: acelerador e travão, ou o chão
  const c = v.ctl, gas = guia ? clamp(c?.throttle || 0, 0, 1) : 0, tr2 = guia ? clamp(c?.brake || 0, 0, 1) : 0; M.pd = damp(M.pd || 0, tr2 > 0.05 && v.gear !== -1 ? 1 : 0, 14, dt); for (const s of [1, -1]) { const pd = guia && s < 0; ponto(v, L.x + (pd ? lerp(-0.13, -0.03, M.pd) : s * 0.13), L.chao + 0.085, L.z + L.pes - (s > 0 ? 0.04 : 0), t); perna(b, s, t, 0.13, pd ? -0.42 + 0.2 * max(gas, tr2) : L.frente ? -0.3 : -0.02); }
  /* a meio de entrar: o corpo ainda vem da rua (embarque.js) */ if (b.pas) { if (b.pas.v === v && b.pas.dentro) b.pas.aplica(dt); else b.pas = null; } return true;
}
const t2 = V(), ombro = V(), q = new THREE.Quaternion();
const ponto = (v, x, y, z, o) => o.set(x, y, z).applyQuaternion(v.rq).add(v.rp);
// Põe a raiz no sítio onde o carro se vê agora (o desenho vai entre dois passos da física)
export function poe(b, v) { if (b.pas?.v === v) b.pas.poe(); else poe0(b, v); }
function poe0(b, v) { const r = b.root; r.position.copy(b.sent.o).applyQuaternion(v.rq).add(v.rp); r.quaternion.copy(v.rq); }
// Deixa de estar sentado: volta ao tamanho e às sombras de quem anda a pé
export function levanta(b) { const M = b.sent; if (!M) return; if (b.pas?.dentro) b.pas = null; b.root.scale.setScalar(M.e); b.sent = null; for (const m of b.meshes) m.castShadow = true; }
// Braço estendido com a arma: pela janela do lado de quem guia, por dentro do carro para o outro lado
export function naJanela(b, v, L, s, m) { b.bones[s > 0 ? 5 : 8].getWorldPosition(ombro); t.copy(maoFora(b, v, s, m.dir)); agarra(b, s, t, 0.2, 0, 0); pega(b, s, -0.1, 0, 0); }
// Onde fica a mão que segura a arma, no mundo (o ombro já tem de estar no sítio)
export function maoFora(b, v, s, dir, o = t2) {
  b.bones[s > 0 ? 5 : 8].getWorldPosition(ombro); if (s < 0) return o.copy(ombro).addScaledVector(dir, 0.5); q.copy(v.rq).invert(); const l = o.copy(ombro).sub(v.rp).applyQuaternion(q), d = ombro2.copy(dir).applyQuaternion(q), x = max(v.S.W / 2 + 0.1 - l.x, 0.05), z = clamp(d.z * 0.4, -0.18, 0.42), f = hypot(x, z), c = f > 0.52 ? 0.52 / f : 1; l.x += x * c; l.z += z * c; l.y += clamp(d.y * 0.3, -0.05, 0.2) + 0.05; return o.applyQuaternion(v.rq).add(v.rp);
}
const ombro2 = V();

// ---------- Quem está ao volante dos carros à volta ----------
// Os condutores mais perto passam a ter corpo verdadeiro: quem se chega ao vidro vê uma pessoa, e é essa que sai do carro
const SEM_VOLANTE = { guia: false }, VAGAS = { movel: 1, baixa: 2, media: 3, alta: 5, ultra: 8 };
export class AoVolante {
  constructor(g) { this.g = g; this.L = new Map(); this.max = VAGAS[g.qname] ?? 2; this.t = 0; this.novo = 0; this.F = []; this.B = new Map(); }
  serve(v) { return !v.removed && !v.dead && !v.S.capacete && v.asp?.n === 0 && !v.boat && !v.assento && (!v.remoto || v.chofer) && (v.driver ? v.driver !== 'player' : v.entrando) && !v.semCondutor && !!lugar(v, 0); }
  update(dt) {
    const g = this.g, C = g.camera.position, J = g.player; this.t -= dt; if (this.t < 0) {
      this.t = 0.2; const F = this.F; F.length = 0; const R = J.car ? 9 : 11; if (!g.n?.dentro) for (const v of g.vehicles) { if (!this.serve(v)) continue; const d = v.rp.distanceTo(C), rel = J.car ? hypot(v.vel.x - J.car.vel.x, v.vel.z - J.car.vel.z) : v.speed; if (d < R * (this.L.has(v) ? 1.3 : 1) && (rel < 6 || this.L.has(v))) { v.dVol = v.susto || v.entrando || v.leva ? -9 : d - (this.L.has(v) ? 1.5 : 0); F.push(v); } } F.sort((a, b) => a.dVol - b.dVol); F.length = min(F.length, this.max);
      for (const [v, b] of this.L) if (!F.includes(v)) this.tira(v, b); if (g.time - this.novo > 0.35) for (const v of F) if (!this.L.has(v) && temMalha(condutor(g, v).look, v.dVol)) { this.novo = g.time; this.corpo(v); break; }
    }
    for (const [v, b] of this.L) { if (!this.serve(v)) { this.tira(v, b); continue; } /* na máquina apertada o corpo refaz a pose de duas em duas imagens; entre elas só acompanha o carro */ if (g.eco?.ap > 1 && !v.susto && !v.atento && b.sent?.v === v && (b.par = !b.par)) { b.dtA = dt; poe(b, v); continue; } v.asp && senta(b, v, 0, dt + (b.dtA || 0), v.susto || v.atento || NADA); b.dtA = 0; if (b.capacete) b.capacete.visible = false; }
    /* os amigos fizeram a pose no passo da física: aqui só acompanham o sítio onde o carro se desenha */ if (g.rede?.amigos) for (const a of g.rede.amigos.values()) if (a.b?.sent) poe(a.b, a.b.sent.v);
    /* e quem vai à boleia */ g.companhia?.desenha(dt); this.companheiros(dt);
  }
  // Quem nos acompanha numa missão (o.inteiro) vai ao nosso lado de corpo inteiro, com a cara e a roupa que tinha na rua
  companheiros(dt) {
    const g = this.g, v = g.player.car, G = v?.asp?.n === 0 && !v.removed && !v.dead ? v.asp.gente : null; for (const [o, k] of this.B) if (k.v !== v || !G?.includes(o)) { this.B.delete(o); if (k.v.reais) k.v.reais[o[0]] = -9; levanta(k.b); g.peds.guarda(k.b); } if (!G) return;
    for (const o of G) { if (!o.inteiro || !o.P) continue; let k = this.B.get(o); if (!k) { if (!lugar(v, o[0]) || !temMalha(o.P.look, 1)) continue; this.B.set(o, k = { v, b: g.peds.tiraCorpo(o.P.look, o.P.v, o.P.escala) }); } k.b.root.visible = senta(k.b, v, o[0], dt, SEM_VOLANTE); }
  }
  // O corpo de quem conduz v (faz-se se ainda não houver)
  corpo(v) { let b = this.L.get(v); if (b) return b; const P = condutor(this.g, v); b = this.g.peds.tiraCorpo(P.look, P.v, P.escala); this.L.set(v, b); return b; }
  // Entrega o corpo a quem o vai pôr na rua: deixa de ser nosso
  entrega(v) { const b = this.L.get(v); if (b) { this.L.delete(v); v.reais && (v.reais[0] = -9); } return b || null; }
  tira(v, b) { this.L.delete(v); if (v.reais) v.reais[0] = -9; levanta(b); this.g.peds.guarda(b); }
}
