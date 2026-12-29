// O mercado cheio: uma vendedeira atrás de cada banca e fregueses que andam de uma para outra pelos corredores.
// São figuras baratas das multidões. Quem fica ao pé do jogador passa a ser gente verdadeira (fala, vende, foge) com a
// mesma cara e a mesma roupa, e volta a figura quando ele se afasta; as vendedeiras são os postos de vida.js.
import { POSE } from './poses.js';
import { rng } from '../util.js';
const { hypot, abs, floor, round, sin, cos, random, PI } = Math, rnd = (a, b) => a + (b - a) * random(), pick = a => a[(random() * a.length) | 0];
const POR_BANCA = { movel: 0.4, baixa: 0.8, media: 1.05, alta: 1.4, ultra: 1.7 }, TALHAO = 46; // fregueses por banca; lado de cada grupo
const VENDE = [POSE.mostra, POSE.conversa, POSE.guarda, POSE.olha, POSE.ri, POSE.conversa], COMPRA = [POSE.olha, POSE.conversa, POSE.aponta, POSE.guarda, POSE.ri, POSE.olha];
const FREGUES = ['p0', 'p1', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p8', 'p9', 'p11', 'p11', 'p12', 'p13', 'p13', 'mama1', 'mama2'];

export class Mercado {
  constructor(G) { this.G = G; this.g = G.g; this.L = []; this.V = []; this.t = 0; this.feito = false; }
  monta() {
    /* as mesmas vendedeiras e os mesmos fregueses em todos os jogos */ const random = rng(88003), rnd = (a, b) => a + (b - a) * random(), pick = a => a[(random() * a.length) | 0], g = this.g, D = g.peds, C = new Map(), y = p => g.city.ground(p.x, p.z), W = []; for (const p of g.vida.postos) if (p.papel === 'venda') { p.v = (random() * 6) | 0; p.esc = rnd(0.95, 1.04); const k = floor(p.x / TALHAO) + ':' + floor(p.z / TALHAO); if (!C.has(k)) C.set(k, []); C.get(k).push(p); }
    for (const [k, P] of C) {
      const S = P.map(p => [p.x, y(p), p.z, p.yaw, p.look, p.v, p.esc]), fr = []; for (const p of P) { const s = sin(p.yaw), c = cos(p.yaw); for (const u of [-0.62, 0.62]) { const x = p.x + s * 2.02 + c * u, z = p.z + c * 2.02 - s * u; if (!D.z.obs.em(x, z, 1, W).some(o => abs(o.x - x) < o.hx + 0.22 && abs(o.z - z) < o.hz + 0.22 && hypot(o.x - p.x - s * 0.95, o.z - p.z - c * 0.95) > 0.5)) fr.push({ x, z, yaw: p.yaw + PI, p, q: null }); } }
      const n = Math.min(fr.length - 2, round(P.length * (POR_BANCA[g.qname] || 0.8))), livres = [...fr]; for (let i = 0; i < n; i++) { const f = livres.splice((random() * livres.length) | 0, 1)[0]; S.push([f.x, y(f), f.z, f.yaw, pick(FREGUES), (random() * 6) | 0, rnd(0.94, 1.05)]); f.i = S.length - 1; }
      const cx = P.reduce((a, p) => a + p.x, 0) / P.length, cz = P.reduce((a, p) => a + p.z, 0) / P.length, grupo = this.G.mult.grupo({ id: 'mercado:' + k, x: cx, z: cz, raio: P.reduce((a, p) => Math.max(a, hypot(p.x - cx, p.z - cz)), 6) + 3, pose: 'conversa', lugares: S, quando: g => g.sky.hour > 5.3 && g.sky.hour < 20 }), M = { G: grupo, fr };
      grupo.g.forEach((e, i) => { const p = P[i]; e.tk = rnd(0, 9); e.kk = pick(p ? VENDE : COMPRA); e.h0 = 5.4 + e.sem * (p ? 0.9 : 2.4); e.h1 = (p ? 18.2 : 17) + ((e.sem * 7) % 1) * 1.6; if (p) { e.pv = p; p.fig = e; } else { const f = e.fr = fr.find(f => f.i === i); f.q = e; e.idade = /^mama/.test(e.look) ? 'kota' : pick(['adulto', 'adulto', 'jovem']); } }); this.L.push(M);
    }
  }
  // De uma banca para outra pelos corredores, nunca por cima da fruta. u: de lado, v: em frente das bancas
  caminho(A, B) {
    const s = sin(A.p.yaw), c = cos(A.p.yaw), u = q => q.x * c - q.z * s, v = q => q.x * s + q.z * c, w = (a, b) => [a * c + b * s, b * c - a * s], va = v(A.p) + 5.3, vb = v(B.p) + 5.3, R = [w(u(A), va)]; if (abs(va - vb) > 2) { const m = u(A.p) + (u(B) >= u(A) ? 4.5 : -4.5); R.push(w(m, va), w(m, vb)); } R.push(w(u(B), vb), [B.x, B.z]); return R;
  }
  // Figura -> pessoa: a mesma cara, no mesmo sítio, já com esqueleto para não piscar
  acorda(e) {
    const g = this.g, D = g.peds, pes = this.G.pes, k = e.pk, w = e.pw; e.fora = true; if (e._b) D.desencarna(e); const q = D.novo(e.look, e.v, e.escala, e.pos.x, e.pos.y, e.pos.z, { st: 'idle', wt: 1e9, yaw: e.yaw, keep: true, meu: true, fixo: true, medroso: true, semChapeu: true, base: 1.3, off: 0, idade: e.idade }); q.sem = e.sem; q.pi = e.pi; q.ph = e.ph; if (e.kk && !e.rt) { q.gesto(e.kk, 1e9); q.pk = k; q.pw = w; } if (e.quem) pes.liga(q, e.quem); else e.quem = pes.de(q); q.corpo(); e.vivo = q; e.acordou = g.time; this.V.push(e);
  }
  vivas(T, P, conv) {
    const D = this.g.peds; for (let i = this.V.length - 1; i >= 0; i--) {
      const e = this.V[i], q = e.vivo, d = hypot(q.pos.x - P.x, q.pos.z - P.z); if (q === conv || (!q.gone && (q.st === 'rag' || q.st === 'ergue' || q.face || q.ia))) continue;
      if (q.gone) e.volta = T + rnd(60, 140); else if (q.st !== 'idle' || hypot(q.pos.x - e.pos.x, q.pos.z - e.pos.z) > 0.7) { if (d < 5 && q.st === 'idle') continue; this.G.cenas.solta(q); e.volta = T + rnd(60, 140); } /* fugiu ou foi empurrada: segue a vida dela e o lugar fica vago um tempo */ else if (d > 14 || (e.rt && T - e.acordou > 4)) { D.remove(q); e.fora = false; e.yaw = q.yaw; e.descansa = T + 9; } else continue; e.vivo = null; this.V.splice(i, 1);
    }
  }
  update(dt) {
    if (!this.feito) { if (!this.g.vida?.postos) return; this.feito = true; this.monta(); } if ((this.t -= dt) > 0) return; this.t = 0.2;
    const g = this.g, D = g.peds, T = g.time, h = g.sky.hour, chove = g.sky.rain > 0.5, J = g.player, P = J.pos, ape = !J.car && J.st === 'foot' && !g.n.dentro; if (this.V.length) this.vivas(T, P, this.G.conv.com);
    for (const M of this.L) { const G = M.G; if (!G.viva || G.d > 150) continue; for (const e of G.g) {
      if (e.vivo) continue; const pe = e.pv?.e, quer = h > e.h0 && h < e.h1 && !(chove && !e.pv) && !(e.volta > T) && !pe;
      if (!!e.fora === quer) { if (pe || e.eraPe || hypot(e.hx - P.x, e.hz - P.z) > 70 || !g.traffic.visible(e.hx, 1, e.hz)) { e.fora = !quer; if (e._b && !quer) D.desencarna(e); if (quer) { e.foge = 0; e.pos.x = e.hx; e.pos.z = e.hz; e.yaw = e.hyaw; } } } e.eraPe = !!pe; if (e.fora || e.foge > 0) continue;
      const d = hypot(e.pos.x - P.x, e.pos.z - P.z); if (e.rt) { if (hypot(e.pos.x - e.hx, e.pos.z - e.hz) < (e.rt.length ? 0.9 : 0.42)) { const w = e.rt.shift(); if (w) { e.hx = w[0]; e.hz = w[1]; } else { e.rt = null; e.hyaw = e.fr.yaw; e.kk = pick(COMPRA); e.tk = T + rnd(7, 24); } } if (ape && d < 1.8 && this.V.length < 5 && !(e.descansa > T)) this.acorda(e); continue; }
      if (T > e.tk) { e.tk = T + rnd(6, 16); const B = !e.pv && random() < 0.42 && pick(M.fr); if (B && !B.q && B !== e.fr) { const L = this.caminho(e.fr, B); e.fr.q = null; B.q = e; e.fr = B; e.rt = L; const w = L.shift(); e.hx = w[0]; e.hz = w[1]; continue; } e.kk = pick(e.pv ? VENDE : COMPRA); } if (ape && !e.pv && d < 3.4 && this.V.length < 5 && !(e.descansa > T)) this.acorda(e);
    } }
  }
}
