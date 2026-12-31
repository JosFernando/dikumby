// Leva um condutor do trânsito até um sítio certo: planeia as ruas, chega-se à faixa do passeio, encosta e fica parado à espera.
// Quem conduz continua a ser o Driver de traffic.js, com os semáforos, as prioridades e as buzinas do costume.
import { clamp } from '../util.js';
const { hypot, abs, min, max, sqrt } = Math;
// O mesmo peso que estradas.js dá a cada estrada
export const custo = e => e.len / (e.ln > 2 ? 1.6 : e.main ? 1.25 : 1);
const VOLTAR = 150; // inverter a marcha num cruzamento só quando a volta ao quarteirão for maior do que isto

export class Rumo {
  constructor(g, v) { this.g = g; this.v = v; this.d = v.ai; this.T = g.traffic; this.R = g.traffic.roads; this.A = null; this.L = []; this.S = []; this.k = 0; this.parou = false; this.tf = 0; this.esp = 0; this.perdido = 0; this.preso = 0; this.falta = 0; const d = this.d; d.guia = true; d.faixas = true; d.pp = 1e9; v.keep = true; }
  // Onde se encosta na rua e, vindo de `de`: na faixa do passeio, com folga para os dois cruzamentos
  ponto(e, de, x, z) { const L = this.R.lane(e, de, (e.ln || 1) - 1), n = L.length; if (n < 2) return null; let k = 0, m = 1e9; for (let i = 0; i < n; i++) { const q = (L[i].x - x) ** 2 + (L[i].z - z) ** 2; if (q < m) { m = q; k = i; } } const a = min(2, n - 1); k = clamp(k, a, max(a, n - 3)); const p = L[k], t = clamp((x - p.x) * p.dx + (z - p.z) * p.dz, -3, 3); return { x: p.x + p.dx * t, y: p.y, z: p.z + p.dz * t, dx: p.dx, dz: p.dz, k }; }
  // Metros a que um ponto da faixa está à frente do carro (negativo: já ficou para trás)
  frente(e, de, P) { const L = this.R.lane(e, de, (e.ln || 1) - 1), v = this.v; let k = 0, m = 1e9; L.forEach((p, i) => { const q = hypot(p.x - v.pos.x, p.z - v.pos.z); if (q < m) { m = q; k = i; } }); const p = L[k]; if (!p) return -1; if (abs(P.k - k) < 2) return (P.x - v.pos.x) * P.dx + (P.z - v.pos.z) * P.dz; let s = 0; for (let i = min(k, P.k); i < max(k, P.k); i++) s += hypot(L[i + 1].x - L[i].x, L[i + 1].z - L[i].z); return P.k > k ? s : -s; }
  // Cruzamentos por onde passar desde o fim do que já está traçado até ao ponto P da rua e, no sentido de→ate. null se não há caminho.
  // Conta o que custa cada curva: virar à esquerda num semáforo pode levar mais tempo do que dar uma volta pela direita
  caminho(e, de, ate, P) {
    const { d, R, v } = this, N = this.g.city.nodes, E = this.g.city.edges, longe = d.gates?.length; if (d.e === e && d.from === de) { const a = longe ? 1 + P.k * 6 : this.frente(e, de, P); if (a > (longe ? 0 : 13 + v.speed * 1.7)) return { k: a, nos: [] }; }
    const dir = (x, n) => { const p = x.pts, a = x.a === n, i = a ? 0 : p.length - 1, j = a ? 1 : i - 1, h = hypot(p[j][0] - p[i][0], p[j][2] - p[i][2]) || 1; return [(p[j][0] - p[i][0]) / h, (p[j][2] - p[i][2]) / h]; };
    const fim = 2 * e.id + (de === e.a ? 0 : 1), K = new Map(), H = [], poe = (k, s, x, n, ant) => { const o = K.get(s); if (o && o.k <= k) return; const q = { k, s, x, n, ant, f: false }; K.set(s, q); let i = H.push(q) - 1; while (i) { const j = (i - 1) >> 1; if (H[j].k <= k) break; H[i] = H[j]; i = j; } H[i] = q; };
    const tira = () => { const q = H[0], u = H.pop(); if (H.length) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= H.length) break; if (j + 1 < H.length && H[j + 1].k < H[j].k) j++; if (H[j].k >= u.k) break; H[i] = H[j]; i = j; } H[i] = u; } return q; };
    let q = { k: 0, x: d.e, n: d.to, ant: null }; for (let i = 0; q && i < 9000; i++) {
      const n = q.n, [ax, az] = dir(q.x, n); for (const id of N[n].e) { const x = E[id], [bx, bz] = dir(x, n), cr = az * bx - ax * bz, dt = -ax * bx - az * bz, c = (x === q.x ? VOLTAR : dt < -0.6 ? VOLTAR * 0.7 : N[n].signal ? (cr < -0.4 ? 62 : cr > 0.4 ? 16 : 20) : N[n].e.length > 2 ? (cr < -0.4 ? 26 : 8) : 0) + (this.T.cortadas.get(id) > this.g.time ? 600 : 0); poe(q.k + c, 2 * id + (n === x.a ? 0 : 1), x, R.other(x, n), q); }
      do q = tira(); while (q && K.get(q.s) !== q); if (!q) return null; if (q.s === fim) { const nos = [], k = q.k + P.k * 6 / (e.main ? 1.25 : 1); for (let u = q; u.ant; u = u.ant) nos.unshift(u.n); return { k, nos }; } q.k += custo(q.x);
    } return null;
  }
  // Destino novo. so: quanto vale a pena andar a mais para parar do lado certo da rua (quem lá está não precisa de atravessar)
  vai(x, z, { so = 70 } = {}) {
    const { R, d } = this, B = R.nearestEdge(x, z); if (!B || (!d.e && !d.perdido())) return false; const e = B.e, h = hypot(B.dx, B.dz) || 1, lado = (z - B.z) * B.dx / h - (x - B.x) * B.dz / h; let m = null; for (const [de, ate, s] of [[e.a, e.b, 1], [e.b, e.a, -1]]) { const P = this.ponto(e, de, B.x, B.z), a = P && this.caminho(e, de, ate, P); if (!a) continue; a.k += abs(lado) < 1 || lado * s > 0 ? 0 : so; if (!m || a.k < m.k) m = { ...a, e, de, ate, P }; }
    if (!m) return false; if (d.serv?.nosso) this.solta(); this.A = m; this.dest = { x, z, so }; this.parou = false; this.esp = 0; d.plan = m.nos.slice(); d.coluna = d.field = null; this.traca(); return true;
  }
  // Encosta já aqui, na rua onde vai. Falso se está num cruzamento ou mesmo em cima dele: pergunta-se outra vez daí a nada
  aqui(folga = 9) {
    const { d, v, R } = this, G = d.aqui; if (d.inside !== undefined || !G?.e || d.mode !== 'traffic') return false; const L = R.lane(G.e, G.from, (G.e.ln || 1) - 1), a = folga + v.speed * 1.5 + v.speed * v.speed * 0.09; let k = 0; while (k < L.length && (L[k].x - v.pos.x) * L[k].dx + (L[k].z - v.pos.z) * L[k].dz < a) k++; if (k > L.length - 2 || !L[k]) return v.speed < 1 && d.dg < 14 ? this.jaqui() : false; const p = L[k]; if (hypot(p.x - v.pos.x, p.z - v.pos.z) > a + 14) return false;
    this.A = { e: G.e, de: G.from, ate: G.n, P: { ...p, k }, nos: [] }; this.parou = false; this.esp = 0; this.encosta(a); return true;
  }
  jaqui() { const P = this.v.pos, f = this.v.fwd; this.d.serv = { x: P.x, z: P.z, meio: true, fase: 0, t: 0, seg: 1e9, nosso: true }; return true; }
  // Pára junto ao passeio; com carros estacionados no sítio fica na faixa, de quatro piscas
  encosta() { const { d, T, v, A: { P } } = this, m = v.S.W / 2, x = P.x - P.dz * d.fd, z = P.z + P.dx * d.fd, meio = !(d.fd >= 0.4) || T.encostado(x - P.dx * 12, z - P.dz * 12, P.dx, P.dz, 19, m); this.esp = 0; d.passa = null; d.serv = { x: P.x, z: P.z, meio, fase: 0, t: 0, seg: 1e9, nosso: true }; }
  // Arranca outra vez
  solta() { const s = this.d.serv; if (s?.nosso) { if (s.fase) s.seg = 0; else this.d.serv = null; if (this.v.S.candongo) this.v.asp?.fecha?.('ptd'); } this.v.hazard = false; this.parou = false; }
  // A linha que o carro vai mesmo fazer, do sítio onde está até onde encosta
  traca() {
    const { R, d, v, A } = this, c = this.g.city, L = this.L = [[v.pos.x, v.pos.z]], poe = p => L.push([p.x, p.z]); d.pts.forEach(poe); let n = d.to, u = d.pts[d.pts.length - 1] || { x: v.pos.x, y: v.pos.y, z: v.pos.z, dx: v.fwd.x, dz: v.fwd.z }, i0 = 0; for (const nx of A.nos) { const id = c.nodes[n].e.find(i => R.other(c.edges[i], n) === nx); if (id === undefined) break; const x = c.edges[id], K = R.lane(x, n, (x.ln || 1) - 1); if (!K.length) { n = nx; continue; } i0 = L.length; if (Math.abs(u.dx) + Math.abs(u.dz) > 0.1) R.turn(u, K[0], c.nodes[n].dead).forEach(poe); K.forEach(poe); u = K[K.length - 1]; n = nx; }
    let k = L.length - 1, m = 1e9; for (let i = i0; i < L.length; i++) { const q = (L[i][0] - A.P.x) ** 2 + (L[i][1] - A.P.z) ** 2; if (q < m) { m = q; k = i; } } L.length = k + 1; L.push([A.P.x, A.P.z]); const S = this.S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); this.k = 0; this.total = S[S.length - 1]; this.falta = this.total; this.perdido = 0;
  }
  // Quantos metros faltam. Só olha para a frente: a mesma rua pode aparecer duas vezes na linha
  mede(dt) {
    const { L, S, v } = this, P = v.pos; let b = this.k, m = 1e9; for (let i = this.k; i < min(L.length, this.k + 16); i++) { const q = (L[i][0] - P.x) ** 2 + (L[i][1] - P.z) ** 2; if (q < m) { m = q; b = i; } } this.k = b; const n = L[b + 1], p = L[b]; let a = 0; if (n) { const dx = n[0] - p[0], dz = n[1] - p[1], l = hypot(dx, dz) || 1; a = clamp(((P.x - p[0]) * dx + (P.z - p[1]) * dz) / l, -l, l); } this.falta = max(0, this.total - S[b] - a); this.perdido = m > 1100 ? this.perdido + dt : 0;
  }
  // O que falta da linha, para o mapa
  linha() { const P = this.v.pos; return [[P.x, P.z], ...this.L.slice(this.k + 1)]; }
  get ultima() { const d = this.d, A = this.A; return !!A && !d.plan?.length && !d.gates?.length && d.e === A.e && d.from === A.de; }
  // Em cada passo, depois do trânsito. Verdadeiro enquanto há quem conduza
  passo(dt) {
    const { v, d, T } = this; if (v.removed || v.dead || v.driver !== d) return false; d.pp = 1e9; if (!this.A) return true; const s = d.serv, sp = v.speed; if (this.L.length) this.mede(dt);
    if (this.parou) return true; this.preso = sp < 0.5 ? this.preso + dt : 0;
    if (s?.nosso) {
      if (s.fase && s.seg > 0) { this.parou = true; this.preso = 0; this.falta = 0; return true; }
      /* acabou-se a linha a um passo do sítio: já se chegou */ if (d.finished && !s.fase && sp < 0.8) { s.fase = 1; s.t = 0; v.hazard = true; return true; }
      /* alguém parado no sítio: fica-se logo atrás, que daqui já se vai a pé */ const a = (s.x - v.pos.x) * v.fwd.x + (s.z - v.pos.z) * v.fwd.z; if (sp < 0.4 && a < 30) { if ((this.esp += dt) > 1.7) { s.x = v.pos.x; s.z = v.pos.z; } } else this.esp = 0; return true;
    }
    if ((d.finished || d.virou || this.perdido > 2.5) && this.dest) { d.finished = d.virou = false; this.vai(this.dest.x, this.dest.z, this.dest); return true; }
    if (this.ultima) { const a = this.frente(this.A.e, this.A.de, this.A.P); if (a < -5) { if (!this.aqui(6)) this.vai(this.dest.x, this.dest.z, this.dest); return true; } if (a < 46 && d.inside === undefined) { const l = d.aqui.lane ?? 0, n = this.A.e.ln || 1; if (l >= n - 1 || a < 16) { this.encosta(); return true; } } }
    // Chega-se a tempo à faixa da próxima curva
    if ((this.tf -= dt) < 0) { this.tf = 0.6; const G = d.aqui, n = G?.e?.ln || 1; if (n > 1 && !d.passa && d.inside === undefined && !(d.cede > 0) && sp > 2) { const l = G.lane ?? 0, q = this.ultima || G.vira === 2 ? n - 1 : G.vira === 1 ? 0 : l; if (q !== l && d.dg > 24) d.muda(l + Math.sign(q - l)); } } return true;
  }
  // Põe o carro a uns metros do fim, na faixa certa e já a rolar: a chegada vê-se sempre
  salta(m = 42) {
    const { v, d, T, R, A } = this, l = (A.e.ln || 1) - 1, L = R.lane(A.e, A.de, l); let i = A.P.k, s = 0; while (i > 0 && s < m) { s += hypot(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z); i--; } const p = L[i], q = L[i + 1] || A.P; T.desocupa(p.x, p.z, 9); d.larga(); v.teleport(p.x, p.y + 0.14, p.z, Math.atan2(q.x - p.x, q.z - p.z)); d.gates = []; d.plan = []; d.serv = d.passa = null; d.inside = undefined; d.side = d.rev = d.stuck = d.wait = d.stop = 0; d.finished = false; d.join(A.e, A.de, l, i + 1); v.body.setLinvel({ x: p.dx * 6, y: 0, z: p.dz * 6 }, true); for (const k of v.wheels) k.omega = 6 / v.S.R; A.nos = []; this.traca(); this.parou = false; this.esp = this.preso = 0; return p;
  }
  // Devolve-o ao trânsito
  larga() { const { v, d } = this; this.solta(); d.guia = false; d.faixas = false; d.plan = null; v.keep = false; d.pp = 20 + Math.random() * 25; this.A = null; }
}

// Um carro parado na rua, sem ninguém a mandar nele, ganha motorista e segue viagem. Falso se está fora da estrada
export function poeNoTransito(g, v) {
  const T = g.traffic, R = T.roads, E = R.nearestEdge(v.pos.x, v.pos.z); if (!E || E.d > E.e.hw + 3 || v.dead || v.up.y < 0.6 || v.boat) return false; const h = hypot(E.dx, E.dz) || 1, de = (E.dx * v.fwd.x + E.dz * v.fwd.z) / h >= 0 ? E.e.a : E.e.b, l = E.e.ln > 1 && E.d > R.offset(E.e, 0) + 1.7 ? E.e.ln - 1 : 0, L = R.lane(E.e, de, l); if (!L.length) return false; let i = 0; while (i < L.length - 1 && (L[i].x - v.pos.x) * L[i].dx + (L[i].z - v.pos.z) * L[i].dz < 5) i++;
  v.driver = null; const d = new T.Driver(T, v, E.e, de, l, i); v.abandoned = v.keep = v.hazard = false; v.ctl.hand = 0; d.pp = 25; return d;
}
