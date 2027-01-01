// O trânsito ao longe: carros que são só movimento sobre a faixa, sem corpo físico, desenhados todos de uma vez.
// Ao chegarem perto do jogador passam a carros completos (traffic.js) com o mesmo modelo, cor, matrícula, sítio e velocidade.
import * as THREE from 'three';
import { SPECS, coresDe } from './modelos.js';
import { placaUV, placaAoAcaso, FRASES, DESTINOS } from './atlas.js';
import { escolhe, densidade } from './mistura.js';
import { formaDe } from './capota.js';
import { clamp, damp } from '../util.js';
const rnd = (a, b) => a + (b - a) * Math.random(), raiz = Math.sqrt;
// Quem anda mais devagar ou mais depressa do que os outros
const ANDAR = { autocarro: 0.8, minibus: 0.88, camiao: 0.85, contentor: 0.78, basculante: 0.76, cisterna: 0.76, lixo: 0.6, hatchv: 0.9, kota: 0.86, domingo: 0.86, brisa: 1.15, reboque: 0.88, buggy: 0.9, candongo: 1.12, candongonovo: 1.12, sport: 1.22, super: 1.25, rua: 1.3, policia: 1.1 };
export const andar = t => rnd(10.5, 14.5) * (ANDAR[t] || 1);

// ---------- Percurso: faixa, cruzamento, faixa seguinte ----------
export class Rota {
  constructor(T) { this.T = T; this.g = T.game; this.mode = 'traffic'; this.pts = []; }
  join(e, from, lane, i0 = 0) { this.pts = this.T.roads.lane(e, from, lane).slice(i0); this.e = e; this.from = from; this.lane = lane; this.to = this.T.roads.other(e, from); this.gate = { n: this.to, p: this.pts[this.pts.length - 1], e, from, lane }; }
  // Escolhe a rua seguinte. As filas de fora e de dentro só viram para o seu lado; os grandes evitam ruas apertadas
  segue(N, n, l) {
    const R = this.T.roads, c = this.g.city, S = this.v?.S || this.S, grande = S && S.L > 6.6, ln = this.e?.ln || 1, fila = this.lane || 0; let ne = null, tot = 0;
    for (const id of N.e) {
      const e = c.edges[id]; if (e === this.e) continue; const a = R.lane(e, n, 0)[0]; if (!a) continue; let w = 1;
      if (l) { const dot = a.dx * l.dx + a.dz * l.dz, cr = l.dx * a.dz - l.dz * a.dx; if (dot > 0.9) w = e.main ? 5.2 : 3.4; /* quem vai a algum lado segue em frente: curvas umas atrás das outras e voltas para trás não têm sentido */ if (ln > 1 && cr > 0.4 && fila < ln - 1) w *= 0.03; if (ln > 1 && cr < -0.4 && fila > 0) w *= 0.03; if (grande && dot < 0.5) w *= 0.35; if (dot < -0.6) w *= 0.008; else if (dot < -0.25) w *= 0.35; }
      if (e.main) w *= 1.6; if (this.T.cortadas.get(e.id) > this.g.time) w *= 0.02; if (grande && e.ln < 2) w *= 0.25; if (c.nodes[R.other(e, n)].dead) w *= grande ? 0.004 : 0.03; /* rua sem saída: só lá vai quem não tem outra */ if (e.dirt) w *= grande ? 0.03 : S?.velho || S?.travel > 0.24 ? 1 : 0.25; tot += w; if (Math.random() * tot < w) ne = e;
    } return ne || this.e;
  }
  extend() {
    const R = this.T.roads, c = this.g.city, n = this.to, N = c.nodes[n]; if (!N) return this.perdido(); let ne = null; if (this.plan?.length) { const nx = this.plan.shift(); for (const id of N.e) if (R.other(c.edges[id], n) === nx) { ne = c.edges[id]; break; } } else if (this.plan) return false;
    if (!ne && this.coluna) ne = this.coluna.get(n) || null; if (!ne && this.field) { let m = 1e9; for (const id of N.e) { const e = c.edges[id], d = this.field[R.other(e, n)] + e.len + (e === this.e ? 120 : 0); if (d < m) { m = d; ne = e; } } if (this.ateLa && this.field[n] < 1) { const r = this.rua; this.field = this.rua = null; ne = r && r !== this.e && (r.a === n || r.b === n) ? r : null; } }
    const l = this.pts[this.pts.length - 1]; if (!ne) ne = this.segue(N, n, l); this.coluna?.set(n, ne);
    // A direito mantém-se a ordem das faixas (ninguém cruza o vizinho); à direita entra-se na de fora, à esquerda na de dentro
    let lane = 0; if (this.mode === 'traffic' && ne.ln > 1 && !this.coluna) { const a = R.lane(ne, n, 0)[0], cr = l && a ? l.dx * a.dz - l.dz * a.dx : 0, ln = this.e?.ln || 1, f = this.lane || 0; lane = cr > 0.4 ? ne.ln - 1 : cr < -0.4 ? 0 : ln < 2 ? (Math.random() * ne.ln) | 0 : f === ln - 1 && ne.ln > ln ? f + ((Math.random() * (ne.ln - ln + 1)) | 0) : Math.min(f, ne.ln - 1); }
    const L = R.lane(ne, n, this.faixas && ne.ln > 1 ? lane = this.faixaPara(ne, n, lane) : lane); if (!L.length) return false; const last = l || L[0], cr = last.dx * L[0].dz - last.dz * L[0].dx, G0 = this.gate; this.pts.push(...R.turn(last, L[0], N.dead), ...L); if (G0) { G0.vira = N.dead ? 1 : cr > 0.35 ? 2 : cr < -0.35 ? 1 : 0; G0.sai = L[0]; G0.ne = ne.id; G0.nl = lane; }
    this.prevGate = G0; this.from = n; this.lane = lane; this.e = ne; this.to = R.other(ne, n); this.gates = this.gates || []; if (G0) this.gates.push(G0); this.gate = { n: this.to, p: L[L.length - 1], e: ne, from: n, lane }; return true;
  }
  // Um condutor sem rua (uma barreira que passou a perseguir, um carro que era de outro jogador): entra na faixa mais perto, virado para onde já vai
  perdido() {
    const R = this.T.roads, v = this.v, P = v ? v.pos : this.p, hx = v ? v.fwd.x : this.hx, hz = v ? v.fwd.z : this.hz, E = P && R.nearestEdge(P.x, P.z); if (!E) return false; const de = E.dx * hx + E.dz * hz >= 0 ? E.e.a : E.e.b, l = (E.e.ln || 1) - 1, L = R.lane(E.e, de, l); if (L.length < 2) return false;
    let i = 0; while (i < L.length - 2 && (L[i].x - P.x) * L[i].dx + (L[i].z - P.z) * L[i].dz < 5) i++; this.gates = []; this.prevGate = undefined; this.inside = undefined; this.join(E.e, de, l, i); return true;
  }
  // Faixa que serve à curva que vem a seguir no plano: à direita a de fora, à esquerda a de dentro; no fim, a do passeio
  faixaPara(e, de, lane) {
    const R = this.T.roads, c = this.g.city, P = this.plan || [], fora = e.ln - 1; let s = 0; for (let k = 0; k < P.length; k++) { const n = R.other(e, de), id = c.nodes[n].e.find(i => R.other(c.edges[i], n) === P[k]); if (id === undefined) return lane; const x = c.edges[id], a = R.lane(e, de, 0).at(-1), b = R.lane(x, n, 0)[0]; if (!a || !b) return lane; const cr = a.dx * b.dz - a.dz * b.dx; if (cr > 0.4) return fora; if (cr < -0.4 || a.dx * b.dx + a.dz * b.dz < -0.6) return 0; if ((s += e.len) > 420) return lane; e = x; de = n; } return fora;
  }
  // O outro (H: a rua onde ele está) vai na minha faixa, ou vem juntar-se a ela no próximo cruzamento?
  junta(H, dg) { const G = this.aqui; return !!H && H.n === G.n && H.from === G.from && (H.lane === G.lane || (dg < 38 && G.nl !== undefined && H.ne === G.ne && H.nl === G.nl)); }
  // Rua onde se está agora (a rota já pode ir umas ruas à frente)
  get aqui() { return this.gates?.[0] || this.gate; }
  // Passa para outra faixa da mesma rua: devolve os pontos a partir de `avanco` metros à frente de (x, z), ou nada se não der
  outraFaixa(nova, x, z, avanco) {
    const G0 = this.aqui; if (this.inside !== undefined || (this.plan && !this.faixas) || this.coluna || G0?.from === undefined || nova < 0 || nova >= G0.e.ln) return null; const L = this.T.roads.lane(G0.e, G0.from, nova); let i = 0; while (i < L.length && (L[i].x - x) * L[i].dx + (L[i].z - z) * L[i].dz < avanco) i++; if (L.length - i < 4 || (avanco < 0 && !i && (L[0].x - x) * L[0].dx + (L[0].z - z) * L[0].dz > 0)) return null;
    /* as ruas do plano que já estavam escolhidas voltam para a lista */ if (this.plan && this.gates?.length) this.plan.unshift(...this.gates.slice(1).map(G => G.n), this.gate.n);
    this.gates = []; this.e = G0.e; this.from = G0.from; this.lane = nova; this.to = G0.n; this.gate = { n: G0.n, p: L[L.length - 1], e: G0.e, from: G0.from, lane: nova }; return L.slice(i);
  }
  // Velocidade própria: rua, chuva e hora de ponta (na avenida larga anda-se aos soluços)
  ritmo() { const g = this.g, e = this.aqui?.e || this.e; let k = g.sky.wet > 0.4 ? 0.85 : 1; if (!e || this.prioridade) return k; if (!this.mota && g.comum?.regra('fila')) k *= 0.3; k *= e.ln > 2 ? 1.32 : e.ln > 1 ? 1.2 : e.main ? 1.05 : e.dirt ? 0.62 : 0.9; if (this.T.ponta && e.ln > 1) k *= clamp(0.64 + 0.42 * Math.sin(g.time * 0.23 + e.id * 1.7), 0.26, 1); return this.medo > g.time ? Math.max(1.5, k * 1.5) : k; }
  // Cruzamento sem semáforo: passa um de cada vez, ou vários se vão todos a direito na mesma rua. Quem tem alguém entre si e
  // a linha não reserva nada; ao fim de uns segundos a rua que cruza tem a sua vez. Devolve verdadeiro se é para esperar
  vez(N, G0, dg, gap) {
    const t = this.g.time, st = G0.p, fr = gap > dg - 1, act = N.res && t - N.resT < 1.6; if (N.res === this) { if (fr) N.resT = t; else if (!act) N.res = null; return false; }
    const al = N.rx * st.dx + N.rz * st.dz, mesma = Math.abs(al) > 0.8, farto = t - N.d0 > 8 && t - N.quer < 1.2; /* quem vira à direita para outra rua não se cruza com ninguém: pode ir ao mesmo tempo */ if (act && !mesma && G0.vira === 2 && G0.ne !== undefined && G0.ne !== N.rs && fr) return false; /* atrás dele, ou de frente a fazer a mesma manobra */ if (act && !(mesma && (al > 0.8 || (N.rv === 1) === (G0.vira === 1)) && !farto)) { if (!mesma) N.quer = t; return true; } if (act || !fr) return false; if (mesma && farto) return true;
    N.res = this; N.resT = t; if (!mesma) N.d0 = t; N.rx = st.dx; N.rz = st.dz; N.rv = G0.vira; N.rs = G0.ne; return false;
  }
  // Não se entra no cruzamento se a fila do outro lado chega cá (com paciência limitada)
  cheia(G0, dt) {
    if ((this.nc = (this.nc || 0) - 1) <= 0) { this.nc = this.v ? 7 : 2; const s = G0.sai, S = this.v?.S || this.S; this.ch = false; if (s) { const ve = (p, L, sp, hx, hz) => { if (sp > 1.4 || hx * s.dx + hz * s.dz < 0.4) return false; const dx = p.x - s.x, dz = p.z - s.z, a = dx * s.dx + dz * s.dz; return a > -L / 2 - 1 && a < S.L + 1.2 + L / 2 && Math.abs(dx * s.dz - dz * s.dx) < 1.6; }; for (const v of this.g.vehicles) if (v !== this.v && v.driver && ve(v.pos, v.S.L, v.speed, v.fwd.x, v.fwd.z)) { this.ch = true; break; } if (!this.ch) for (const c of this.T.fluxo.L) if (c !== this && ve(c.p, c.S.L, c.sp, c.hx, c.hz)) { this.ch = true; break; } } }
    this.tch = this.ch ? (this.tch || 0) + dt : 0; return this.ch && this.tch < 30;
  }
  // Virar à esquerda com o sinal aberto: espera por quem vem de frente. Dois que viram à esquerda passam um pelo outro; no amarelo já só conta quem não vai parar
  esquerda(N, G0, am) {
    if ((this.nq = (this.nq || 0) - 1) > 0) return this.esq; this.nq = this.v ? 5 : 1; const st = G0.p, vem = (p, sp, hx, hz, A, preso) => { if (hx * st.dx + hz * st.dz > -0.75) return false; const a = (p.x - N.x) * hx + (p.z - N.z) * hz; if (a > N.r * 0.7 || (A?.n === G0.n && A.vira === 1)) return false; return am ? sp > 2.5 && a > -(N.r + 5 + Math.max(0, sp - 5) * 1.4) : a > -(N.r + 8 + Math.max(12, sp * 2.7)) && (sp > 1 || preso < 9); };
    this.esq = false; for (const v of this.g.vehicles) { if (v === this.v || !v.driver || v.boat) continue; const a = v.driver === v.ai ? v.ai : null; if (vem(v.pos, v.speed, v.fwd.x, v.fwd.z, a?.aqui, a?.wait || 0)) return this.esq = true; }
    for (const m of this.g.motos || []) if (m.d !== this && vem(m.pos, m.sp, m.fwd.x, m.fwd.z, m.d.aqui, m.sp < 0.5 ? 99 : 0)) return this.esq = true;
    for (const c of this.T.fluxo.L) if (c !== this && !c.mota && vem(c.p, c.sp, c.hx, c.hz, c.aqui, c.preso || 0)) return this.esq = true; return false;
  }
  // Ao sair de cena deixa livre o cruzamento que tinha reservado
  larga(novo = null) { const N1 = this.inside !== undefined && this.g.city.nodes[this.inside], N2 = this.aqui && this.g.city.nodes[this.aqui.n]; for (const N of [N1, N2]) if (N && N.res === this) N.res = novo; }
}

const SERIO = { id: 2, inside: undefined, tin: 0, hx: 0, hz: 1, sp: 0 }; // carro completo ou mota, visto por um de longe

// ---------- Carro ao longe ----------
export class Leve extends Rota {
  constructor(F, tipo, s, o = {}) {
    super(F.T); this.F = F; this.tipo = tipo; this.S = SPECS[tipo]; const cs = coresDe(tipo); this.hex = o.cor || cs[(Math.random() * cs.length) | 0]; this.cor = new THREE.Color(this.hex); this.placa = o.placa || placaAoAcaso(); this.pl = placaUV(this.placa, new THREE.Vector4()); this.frase = o.frase ?? (Math.random() * FRASES.length) | 0; this.destino = o.destino ?? (Math.random() * DESTINOS.length) | 0; this.gente = o.gente; this.cond = o.cond; this.dirt = o.dirt; this.gasto = o.gasto;
    this.limit = o.limit ?? andar(tipo); this.p = { x: 0, y: 0, z: 0 }; this.q = { x: 0, y: 0, z: 0, w: 1 }; this.k = 0; this.u = 0; this.l = 1; this.dx = 0; this.dy = 0; this.dz = 1; this.hx = 0; this.hz = 1; this.pit = 0; this.off = 0; this.offA = 0; this.sp = this.vt = o.sp ?? 8; this.n = (Math.random() * 4) | 0; this.tras = 0; this.pisca = 0; this.stop = 0; this.pp = rnd(4, 40); this.id = Math.random(); this.sirene = false; this.preso = 0; this.d = 0; this.gap = 1e9; this.dj = 0; this.tr = this.furaC = null; this.furaT = 0;
    if (s) { this.join(s.e, s.from, s.lane, s.i); const A = this.pts[0]; this.p.x = A.x; this.p.y = A.y; this.p.z = A.z; this.hx = A.dx; this.hz = A.dz; this.passa(); this.pit = this.dy; this.pose(); }
  }
  // Troço actual entre dois pontos
  passa() { const A = this.pts[this.k], B = this.pts[this.k + 1]; if (!B) return false; const x = B.x - A.x, z = B.z - A.z, l = this.l = raiz(x * x + z * z) || 0.01; this.dx = x / l; this.dz = z / l; this.dy = (B.y - A.y) / l; return true; }
  // Anda sobre a linha; as decisões tomam-se de tantos em tantos fotogramas
  passo(dt) {
    if (this.sombra) return this.sombra.anda(this, dt); /* é de outro jogador: segue-o (js/juntos/sombras.js) */ if (!this.gate) return false; /* ficou sem rua: sai de cena */ if (--this.n < 0) { this.n = Math.min(3 + ((this.id * 3) | 0) + (this.g.eco?.ap > 1 ? 3 : 0), this.d < 130 ? Math.max(0, Math.round(0.22 / dt) - 1) : 9); /* perto de quem joga decide pelo menos de quinto em quinto de segundo, por poucas imagens que haja */ this.decide(dt * (this.n + 1)); } const a = this.vt - this.sp; this.sp += a > 0 ? Math.min(a, (this.S.pesado ? 1.1 : 2.3) * dt) : Math.max(a, -6.5 * dt); if (this.sp < 0.03 && this.vt < 0.03) this.sp = 0;
    this.u += this.sp * dt; while (this.u >= this.l) { this.u -= this.l; this.k++; if (this.pts.length - this.k < 14 && !this.extend() && this.pts.length - this.k < 3) return false; if (!this.passa()) return false; } if (this.k > 48) { this.pts.splice(0, 40); this.k -= 40; }
    const A = this.pts[this.k], r = Math.min(1, dt * (2 + this.sp * 0.75)); this.hx += (this.dx - this.hx) * r; this.hz += (this.dz - this.hz) * r; const h = raiz(this.hx * this.hx + this.hz * this.hz) || 1; this.hx /= h; this.hz /= h; this.pit += (this.dy - this.pit) * r; if (this.off !== this.offA && this.sp > 1) { const o = this.offA - this.off; this.off = Math.abs(o) < 0.01 ? this.offA : this.off + o * Math.min(1, 1.3 * dt); } this.p.x = A.x + this.dx * this.u - this.dz * this.off; this.p.y = A.y + this.dy * this.u; this.p.z = A.z + this.dz * this.u + this.dx * this.off; this.pose(); return true;
  }
  pose() { const q = this.q, c = Math.sqrt(Math.max(0, (1 + this.hz) / 2)), s = c > 1e-3 ? this.hx / (2 * c) : 1, a = -Math.atan(this.pit) / 2, sx = Math.sin(a), cx = Math.cos(a); q.x = c * sx; q.y = s * cx; q.z = -s * sx; q.w = c * cx; }
  decide(dt) {
    const T = this.T, g = this.g, P = this.p, sp = this.sp, S = this.S; let vt = Math.min(this.limit, this.prioridade ? 99 : 17) * this.ritmo(), D = -this.u; for (let i = this.k + 1; i < Math.min(this.k + 9, this.pts.length); i++) { const a = this.pts[i - 1], b = this.pts[i]; D += raiz((b.x - a.x) ** 2 + (b.z - a.z) ** 2); if (b.v < 90) vt = Math.min(vt, raiz(b.v * b.v + 5 * Math.max(0, D - 2))); if (D > 45) break; }
    if (g.comboio?.fech.length && !this.prioridade) vt = g.comboio.trava(P, this.hx, this.hz, S.L / 2, vt); /* cancela do comboio em baixo */ this.pisca = 0; const G0 = this.aqui, st = G0.p, dg = (st.x - P.x) * st.dx + (st.z - P.z) * st.dz; if (dg < -3) { if (this.gates?.length) { const G = this.gates.shift(); this.inside = G.n; this.vi = G.vira || 0; this.tin = g.time; } }
    else if (dg < 40) { if (G0.vira) this.pisca = G0.vira; const N = g.city.nodes[G0.n]; let stop = false; if (this.prioridade) vt = Math.min(vt, 9 + dg * 0.2); else if (N.signal) { const s = T.light(G0.n, Math.abs(st.dx) > Math.abs(st.dz)); stop = s === 0 || (s === 1 && dg > 7) || (dg < 12 && dg > -1 && (this.cheia(G0, dt) || (G0.vira === 1 && this.esquerda(N, G0, s === 1)))); } else if (!N.dead && N.e.length > 2 && dg < 13) stop = (dg > -1 && this.cheia(G0, dt)) || this.vez(N, G0, dg, this.gap); if (stop) vt = Math.min(vt, Math.sqrt(Math.max(0, 5 * (dg - 0.6)))); }
    if (this.inside !== undefined) { const N = g.city.nodes[this.inside], ix = P.x - N.x, iz = P.z - N.z; if (ix * ix + iz * iz > (N.r + 5) ** 2 && ix * this.hx + iz * this.hz > 0) { if (N.res === this) N.res = null; this.inside = undefined; } else if (N.res === this && this.preso < 4) N.resT = g.time; }
    // Candongueiros, autocarros e táxis encostam de vez em quando
    if ((S.candongo || this.tipo === 'autocarro' || this.tipo === 'taxi') && !this.prioridade) { if (this.stop > 0) { this.stop -= dt; this.pisca = 3; if (this.stop > 0.6) vt = 0; if (this.stop <= 0) { this.stop = 0; this.offA = 0; this.pp = rnd(12, 45) * (this.tipo === 'taxi' ? 2 : 1); } } else if ((this.pp -= dt) < 0) { if (dg > 28 && sp > 4 && this.inside === undefined) { this.stop = rnd(5, 9); this.offA = this.encosta(0.9, 14); } else this.pp = 1; } }
    if (T.sirenes.length && !this.prioridade) { const s = T.atras(this, P.x, P.z, this.hx, this.hz); if (s) { if (!(this.cede > 0)) { if (!(G0.e.ln > 1 && G0.lane < G0.e.ln - 1 && dg > 14 && this.muda(G0.lane + 1))) this.offA = this.encosta(1.1, 18); } this.cede = 1.5; vt = Math.min(vt, 3.5); this.pisca = 2; } } if (this.cede > 0 && (this.cede -= dt) <= 0) this.offA = this.stop > 0 ? 0.9 : 0;
    // Quem vai à frente
    const look = 8 + sp * 1.1 + sp * sp * 0.12, raio = look + 9, fx = this.hx, fz = this.hz, L2 = S.L / 2, w2 = S.W / 2; let mq = 1e9, mg = 1e9, quem = null, tr = null; const luz = vt < 0.5, C = this.furaC, vê = (ox, oz, l, w, os, H, o) => {
      if (C !== null && quem !== null && C.has(quem)) return; const dx = ox - P.x, dz = oz - P.z, a = dx * fx + dz * fz, lat = dx * fz - dz * fx; let s = Math.abs(lat); if (a > look + l + L2) return; if (s < 4.2 && this.junta(H, dg)) { /* a virar, cada um vê o outro à sua frente: passa primeiro quem está mais perto da faixa onde se juntam */ if (o.hx * fx + o.hz * fz < 0.96) { const R = H.lane !== G0.lane && G0.sai || G0.p, m = (P.x - R.x) ** 2 + (P.z - R.z) ** 2, d = (ox - R.x) ** 2 + (oz - R.z) ** 2; if (m < d || (m === d && this.id < o.id)) return; } else if (a < -0.3 || (a < 0.3 && o.id < this.id)) return; }
      else { // Quem já vai a atravessar o cruzamento acaba de passar; quem entrou depois espera por ele
        if (o.inside !== undefined && Math.abs(o.hx * fx + o.hz * fz) < 0.75) { if (this.inside === o.inside && (this.tin < o.tin || (this.tin === o.tin && this.id < o.id))) return; const s2 = lat + (o.hx * fz - o.hz * fx) * o.sp * Math.min(2.2, Math.max(0, a) / Math.max(2.5, sp)); s = lat * s2 < 0 ? 0 : Math.min(s, Math.abs(s2)); } if (a < 0.5 || s > w2 + w + 0.2) return;
      }
      mg = Math.min(mg, a - L2 - l); const h = a - L2 - l - 2.8, q = h < 0 ? Math.max(0, os + h * 0.8) : Math.min(os + h * 0.8, raiz(Math.max(0, os) ** 2 + 8.4 * h)); if (q < mq) { mq = q; tr = quem; } };
    let meio = false; for (const o of this.F.L) if (o !== this && Math.abs(o.p.x - P.x) < raio && Math.abs(o.p.z - P.z) < raio) { if (this.prioridade && !o.prioridade && (o.cede > 0 || o.sp < 3)) { if ((o.p.x - P.x) * fx + (o.p.z - P.z) * fz > -4 && Math.abs((o.p.x - P.x) * fz - (o.p.z - P.z) * fx) < 2.4 && (o.p.x - P.x) ** 2 + (o.p.z - P.z) ** 2 < 300) meio = true; continue; } const al = o.hx * fx + o.hz * fz, k = Math.abs(al); quem = o; vê(o.p.x, o.p.z, (o.S.L * k + o.S.W * (1 - k)) / 2, (o.S.W * k + o.S.L * (1 - k)) / 2, o.sp * al, o.aqui, o); }
    for (const v of g.vehicles) { if (v.boat || Math.abs(v.pos.x - P.x) > raio || Math.abs(v.pos.z - P.z) > raio || (!v.driver && !v.abandoned && !v.keep)) continue; const al = v.fwd.x * fx + v.fwd.z * fz, k = Math.abs(al); const a = v.ai && v.driver === v.ai && v.ai.mode === 'traffic' ? v.ai : null; SERIO.inside = a ? a.inside : v.driver ? this.inside ?? G0.n : undefined; SERIO.tin = a ? a.tin || 0 : -1; SERIO.hx = v.fwd.x; SERIO.hz = v.fwd.z; SERIO.sp = v.speed; quem = v; vê(v.pos.x, v.pos.z, (v.S.L * k + v.S.W * (1 - k)) / 2, (v.S.W * k + v.S.L * (1 - k)) / 2, v.vel.x * fx + v.vel.z * fz, a ? a.aqui : null, SERIO); }
    for (const m of g.motos || []) { if (Math.abs(m.pos.x - P.x) > raio || Math.abs(m.pos.z - P.z) > raio) continue; const al = m.fwd.x * fx + m.fwd.z * fz, k = Math.abs(al); SERIO.inside = m.d.inside; SERIO.tin = m.d.tin || 0; SERIO.hx = m.fwd.x; SERIO.hz = m.fwd.z; SERIO.sp = m.sp; quem = m; vê(m.pos.x, m.pos.z, 0.35 + 0.6 * k, 0.95 - 0.6 * k, m.sp * al, null, SERIO); }
    /* o que está caído na estrada: se não sai dali, passa a carro a sério, que esse sabe contornar */ { const q0 = mq; quem = null; SERIO.inside = undefined; for (const o of T.estorvos) { if (Math.abs(o.pos.x - P.x) > raio + 4 || Math.abs(o.pos.z - P.z) > raio + 4) continue; const k = Math.abs(o.fwd.x * fx + o.fwd.z * fz); vê(o.pos.x, o.pos.z, (o.S.L * k + o.S.W * (1 - k)) / 2, (o.S.W * k + o.S.L * (1 - k)) / 2, 0, null, SERIO); } this.empata = mq < q0 && sp < 0.6 ? (this.empata || 0) + dt : 0; }
    // Gente na estrada (só há pessoas perto do jogador). Ao fim de uns segundos à espera, avança devagarinho
    if (this.d < 170 && g.peds) { const ate = look + L2 + 1, ve = (x, y, z) => { const dx = x - P.x, dz = z - P.z, a = dx * fx + dz * fz; if (a < L2 * 0.6 || a > ate || Math.abs(dx * fz - dz * fx) > w2 + 0.6 || Math.abs(y - P.y) > 2.6) return; const h = a - L2 - 2; mg = Math.min(mg, h + 1.4); const q = h < 0 ? 0 : raiz(8.4 * h); if (q < mq) mq = q; pes = true; }; let pes = false; for (const p of g.peds.list) ve(p.pos.x, p.pos.y, p.pos.z); for (const p of T.pe) ve(p.pos.x, p.pos.y, p.pos.z); const J = g.player; if (J && !J.car) ve(J.pos.x, J.pos.y, J.pos.z); this.pg = pes && sp < 0.5 ? (this.pg || 0) + dt : Math.max(0, (this.pg || 0) - dt * 2); if (pes && this.pg > 8 + this.id * 5) { mq = Math.max(mq, 1.6); if (this.pg > 16) this.pg = 0; } }
    if (this.prioridade && !this.mota) { this.offA = meio ? -1.15 : 0; if (meio) vt = Math.min(vt, 9); }
    // Na avenida, quem vai atrás de um lento muda de faixa
    if (G0.e.ln > 1 && mq < vt * 0.6 && mq < 1e8 && dg > 45 && !this.stop && S.L < 6.6 && !this.coluna) { this.farto = (this.farto || 0) + dt; if (this.farto > 1.6) { this.farto = 0; const nova = G0.lane > 0 && Math.random() < 0.6 ? G0.lane - 1 : G0.lane + 1; if (nova < G0.e.ln) this.muda(nova); } } else this.farto = 0;
    // Candongueiros, autocarros e camiões chegam-se à faixa de fora quando há espaço
    if (G0.e.ln > 1 && G0.lane < G0.e.ln - 1 && (S.candongo || S.L > 6.6) && dg > 55 && sp > 3 && !this.stop && this.inside === undefined && !this.coluna && !this.prioridade && (this.td = (this.td ?? rnd(0.5, 3)) - dt) < 0) { this.td = rnd(1.5, 4); this.muda(G0.lane + 1); }
    this.gap = mg; if (mq < vt) vt = mq; this.tr = luz || mq > 0.5 ? null : tr; if (C !== null) { vt = Math.min(vt, 3.2); if ((this.furaT -= dt) <= 0) this.furaC = null; } else if (this.tr && this.preso > 4) this.impasse(dt); this.vt = vt; this.tras = vt < sp - 0.7 || sp < 0.3 ? 1 : 0; this.preso = sp < 0.4 && vt < 0.5 ? this.preso + dt : 0;
  }
  // Impasse: espero por ele, e ele (ou quem ele espera) espera por mim. O primeiro a dar por isso passa devagarinho pelos outros da roda.
  // Quem conduz de verdade nunca entra na conta: não se passa por cima de um jogador
  impasse(dt) {
    if ((this.tim = (this.tim ?? this.id) - dt) > 0) return; this.tim = 0.8; const C = new Set(); let o = this.tr; for (let k = 0; k < 14 && o && o !== this && !C.has(o); k++) { C.add(o); if (o instanceof Leve) o = o.preso > 2 && !o.furaC && !o.sombra ? o.tr : null; else { const a = o.ai || o.d; o = a && (!o.ai || o.driver === a) && (a.wait || 0) > 2 && !(a.fura > 0) ? a.quem : null; } }
    if (o === this) { this.furaC = C; this.furaT = 4; this.preso = 0; }
  }
  // Quanto se pode chegar à direita sem tocar nos estacionados
  encosta(q, L) { const e = this.aqui.e, P = this.p, fx = this.hx, fz = this.hz, T = this.T; q = Math.min(q, e.hw - T.roads.offset(e, this.aqui.lane ?? 0) - this.S.W / 2 - 0.25); return q > 0.2 && !T.encostado(P.x - fz * q, P.z + fx * q, fx, fz, L, this.S.W / 2) ? q : 0; }
  muda(nova) {
    const P = this.p, G0 = this.aqui, dl = this.T.roads.offset(G0.e, nova) - this.T.roads.offset(G0.e, G0.lane), fx = this.hx, fz = this.hz, x = P.x - fz * dl, z = P.z + fx * dl; const ocupa = (ox, oz) => { const dx = ox - x, dz = oz - z, a = dx * fx + dz * fz; return a > -13 && a < 15 && Math.abs(dx * fz - dz * fx) < 1.9; };
    for (const o of this.F.L) if (o !== this && ocupa(o.p.x, o.p.z)) return false; for (const v of this.g.vehicles) if (ocupa(v.pos.x, v.pos.z)) return false; const L = this.outraFaixa(nova, P.x, P.z, -7); if (!L) return false; this.pts = L; this.k = 0; this.passa(); const A = L[0]; this.u = Math.max(0, (P.x - A.x) * this.dx + (P.z - A.z) * this.dz); while (this.u >= this.l && this.k < L.length - 2) { this.u -= this.l; this.k++; this.passa(); } const B = this.pts[this.k]; this.off = -(P.x - B.x) * this.dz + (P.z - B.z) * this.dx; this.offA = 0; this.pisca = dl > 0 ? 2 : 1; return true;
  }
}

// ---------- Todos os carros ao longe ----------
const ALVO = { movel: 32, baixa: 70, media: 110, alta: 160, ultra: 220 }, ALCANCE = { movel: 175, baixa: 215, media: 255, alta: 300, ultra: 340 };
export class Fluxo {
  constructor(T) { this.T = T; this.g = T.game; this.L = []; this.n0 = ALVO[T.game.qname] || 60; this.t = 0; this.ruas = []; this.pes = []; this.frente = []; this.soma = 0; this.cx = 1e9; this.cz = 1e9; this.r1 = ALCANCE[T.game.qname] || 215; }
  // Ruas à volta, com peso pelo comprimento e pelas faixas. Só se refaz quando o jogador anda mais de 45 m
  vizinhanca() {
    const P = this.g.focus, V = this.g.player?.car?.vel, px = P.x + (V ? clamp(V.x * 2.2, -130, 130) : 0), pz = P.z + (V ? clamp(V.z * 2.2, -130, 130) : 0); if (Math.hypot(px - this.cx, pz - this.cz) < 45) return; this.cx = px; this.cz = pz; const eu = this.T.roads.nearestEdge(P.x, P.z), el = eu ? Math.hypot(eu.dx, eu.dz) || 1 : 1, ex = eu ? eu.dx / el : 0, ez = eu ? eu.dz / el : 1, vistos = new Set(); this.ex = ex; this.ez = ez; this.ruas.length = this.pes.length = this.frente.length = 0; this.soma = 0; this.metros = 0;
    for (const s of this.T.roads.segs.em(px, pz, this.r1)) { const e = s.e; if (vistos.has(e)) continue; vistos.add(e); if (e.len < 26) continue; const A = e.pts[0], B = e.pts[e.pts.length - 1], la = Math.abs((A[0] - P.x) * ez - (A[2] - P.z) * ex), lb = Math.abs((B[0] - P.x) * ez - (B[2] - P.z) * ex);
      // A rua do jogador, até onde a vista alcança, leva mais carros do que as que ficam atrás dos prédios
      this.soma += Math.min(e.len, 700) * (e.ln || 1) * (e.main ? 1.6 : 1) * (e.dirt ? 0.35 : 1) * (la < 26 && lb < 26 ? 2.8 : la < 26 || lb < 26 ? 1.5 : 1); this.metros += Math.min(e.len, 500) * 2 * (e.ln || 1) * (e.dirt ? 0.4 : 1); this.ruas.push(e); this.pes.push(this.soma);
      if (V && (la < 26 || lb < 26) && Math.max((A[0] - P.x) * V.x + (A[2] - P.z) * V.z, (B[0] - P.x) * V.x + (B[2] - P.z) * V.z) > 0) this.frente.push(e); }
  }
  // Um sítio na faixa. novo: em qualquer lado (arranque); senão, longe ou fora da vista
  sitio(novo, filtra) {
    this.vizinhanca(); const R = this.T.roads, P = this.g.focus, V = this.g.player?.car?.vel, n = this.ruas.length, Fr = this.frente; if (!n) return null; const corre = !novo && !filtra && Fr.length && V && V.x * V.x + V.z * V.z > 50;
    for (let k = 0; k < 10; k++) {
      const r = Math.random() * this.soma; let a = 0, b = n - 1; while (a < b) { const m = (a + b) >> 1; if (this.pes[m] < r) a = m + 1; else b = m; } const e = corre && k < 6 ? Fr[(Math.random() * Fr.length) | 0] : this.ruas[a]; if (filtra && !filtra(e)) continue; const from = Math.random() < 0.5 ? e.a : e.b, lane = (Math.random() * (e.ln || 1)) | 0, L = R.lane(e, from, lane); if (L.length < 4) continue; const i = (Math.random() * (L.length - 3)) | 0, p = L[i], dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz);
      if (d < (novo ? 26 : this.r1 * 0.55) || d > this.r1 + 15) continue; if (!novo) { if (V && V.x * V.x + V.z * V.z > 60 && dx * V.x + dz * V.z < 0 && Math.random() < 0.75) continue; if (d < this.r1 * 0.86 && this.T.visible(p.x, p.y, p.z)) continue; } if (this.g.juntos?.aVista(p.x, p.z)) continue; if (!this.livre(p.x, p.z, 12)) continue; return { e, from, lane, i, p };
    } return null;
  }
  livre(x, z, r) { for (const c of this.L) if (Math.abs(c.p.x - x) < r && Math.abs(c.p.z - z) < r) return false; for (const v of this.g.vehicles) if (Math.abs(v.pos.x - x) < r && Math.abs(v.pos.z - z) < r) return false; return true; }
  nasce(novo) {
    const s = this.sitio(novo); if (!s) return null; let t = escolhe(s.p.x, s.p.z, this.g.sky.hour), S = SPECS[t]; if (S.L > 6.6 && (s.e.dirt || (s.e.ln < 2 && !s.e.main))) { t = 'furgao'; S = SPECS[t]; } if ((S.candongo || S.L > 6.6) && s.e.ln > 1 && s.lane < s.e.ln - 1) { const p = this.T.roads.lane(s.e, s.from, s.e.ln - 1)[s.i]; if (p && this.livre(p.x, p.z, 10)) { s.lane = s.e.ln - 1; s.p = p; } }
    const c = new Leve(this, t, s); c.sp = Math.min(8, c.limit); this.L.push(c); return c;
  }
  quantos() { const g = this.g, P = g.focus; if (g.fechada) return 0; /* rua fechada para uma prova da Liga */ const k = densidade(P.x, P.z, g.sky.hour); return Math.round(Math.min(this.n0 * k, (this.metros ?? 1e9) / (k > 1.2 ? 30 : 40)) * (g.density ?? 1) * (g.comum?.regra('transito') ?? 1) * (this.T.calmo ?? 1)); }
  tira(i, sobra) { const c = this.L[i]; if (c.j) this.g.juntos.adeus(c, sobra); c.larga(); this.L.splice(i, 1); }
  update(dt) {
    const P = this.g.focus, L = this.L, ve = c => this.T.visible(c.p.x, c.p.y, c.p.z), JU = this.g.juntos?.on ? this.g.juntos : null, deles = c => !!c.sombra || !!JU?.aVista(c.p.x, c.p.z); /* os que outro jogador tem à frente não se vão embora do nada */ for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; /* imagem sim, imagem não: ao longe só segue em frente (desenha) */ const m = c.sombra ? 1 : this.g.eco?.de2(c.d) || 1; if (m > 1 && (c.im = (c.im ?? c.id * 9 | 0) + 1) % m) { c.dj += dt; continue; } let fora = !c.passo(dt + c.dj); c.dj = 0; if (!fora) { const dx = c.p.x - P.x, dz = c.p.z - P.z; c.d = raiz(dx * dx + dz * dz); if (c.sombra) continue; fora = c.d > (c.guia ? 640 : this.r1 + 50) || (c.preso > 24 && !c.guia && !ve(c)); } if (fora) this.tira(i); }
    this.t -= dt; if (this.t < 0) {
      this.t = 0.22; const w = this.quantos(); /* rua fechada: um carro que outro jogador me passou também sai da pista */ if (this.g.fechada) for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (!c.sombra && !c.guia && !c.coluna) this.tira(i); } if (JU?.aguarda()) return; if (!this.cheio) { for (let k = 0; k < 140 && L.length < w; k++) this.nasce(true); this.cheio = true; } else if (L.length < w) { for (let k = Math.min(5, Math.ceil((w - L.length) / w * 14)); k > 0; k--) this.nasce(false); } const V = this.g.player?.car?.vel, vv = V ? Math.hypot(V.x, V.z) : 0;
      if (vv > 9) { // A andar depressa, quem ficou bem para trás vai aparecer lá à frente
        let k = -1, m = 95; for (let i = 0; i < L.length; i++) { const c = L[i], q = ((P.x - c.p.x) * V.x + (P.z - c.p.z) * V.z) / vv; if (!c.guia && q > m && !ve(c) && !deles(c)) { m = q; k = i; } } if (k >= 0) this.tira(k); }
      else if (L.length >= w) { // Quem anda perdido por ruas que não se vêem dá o lugar a outro na rua do jogador
        const demais = L.length > w + 3; for (let z = demais ? Math.min(6, Math.ceil((L.length - w) / 8)) : Math.random() < 0.4 ? 1 : 0; z > 0; z--) { let k = -1, m = demais ? 0 : 75; for (let i = 0; i < L.length; i++) { const c = L[i]; if (c.guia || c.d < 110) continue; const q = demais ? c.d : Math.abs((c.p.x - P.x) * this.ez - (c.p.z - P.z) * this.ex); if (q > m && !ve(c) && !deles(c)) { m = q; k = i; } } if (k < 0) break; this.tira(k, demais); } }
    }
  }
  limpa() { for (const c of this.L) { if (c.j) this.g.juntos.adeus(c); c.larga(); } this.L.length = 0; this.cheio = false; this.cx = 1e9; }
  // O jogador mudou de sítio de repente (viagem, missão, renascer): a rua nova enche-se logo, como no arranque
  salta() { this.cheio = false; this.cx = 1e9; this.t = -1; }
  adiante(c) { const o = this.ad ||= { x: 0, y: 0, z: 0 }, s = c.sp * c.dj; o.x = c.p.x + c.hx * s; o.y = c.p.y + c.pit * s; o.z = c.p.z + c.hz * s; return o; }
  desenha(longe) { const g = this.g, noite = g.sky.night > 0.25 || g.sky.rain > 0.4, f = noite ? 1 : 0, t = g.time; for (const c of this.L) if (!c.mota) longe.poe(formaDe(c.tipo, c.S, c.placa, g.sky), c.dj ? this.adiante(c) : c.p, c.q, c.cor, c.pl, f, c.tras ? 1 : f * 0.28, c.pisca && (t + c.id) % 0.86 < 0.45 ? c.pisca : 0, c.sirene && (t * 7 | 0) & 1 ? 1 : 0); }
}
