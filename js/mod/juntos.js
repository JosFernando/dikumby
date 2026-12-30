// A rua de todos: quem está perto uns dos outros vê os mesmos carros e a mesma gente, a fazer o mesmo e no mesmo sítio.
// Cada carro e cada pessoa tem um dono, o jogador que o põe a andar; os outros têm uma cópia que o segue (js/juntos/sombras.js). Quem se mete com
// um que não é seu passa a ser o dono; quem se vai embora deixa os seus a quem fica. O andamento vai em bytes (js/juntos/fio.js), só quando
// deixa de ser o que os outros adivinham. O que cada um é vai uma vez, por texto (js/juntos/fichas.js):
//   ['c' ou 'p', lugar, número, vez, …o que é]    isto é meu, e no andamento tem este lugar        ['?', tipo, …lugares]    o que é isto que me mandas?
//   ['m', lugar] a mota acabou, ['m', lugar, 1] fiquei com a tua        ['q', tipo, x, z, …força] parti isto        ['t', cor, …sítio, …força] mota no chão
//   ['s', carro, …sítio, …rotação]  o carro que larguei ficou aqui
//   ['-', número, vez]  acabou        ['x', número, vez]  levou-o um jogador        ['>', número, vez, para quem]  fica com ele
// Se dois se acham donos do mesmo, manda a vez mais alta; com a vez igual, o nome mais baixo.
import { CARRO, PESSOA, MOTA, PARADA, CABE, CABECA, TRAVA, SIRENE, TORTO, FIXO, SEM, CAIDO, COCORAS, TEM, cabeca, leCabeca, poe, mede, le, preve } from '../juntos/fio.js';
import { Ficha } from '../juntos/sombras.js';
import { MotaDe } from '../juntos/motas.js';
import { uidBom, inteiro, lookBom, carro, leCarro, gente, leGente } from '../juntos/fichas.js';
import { Leve } from '../carros/fluxo.js';
import { OBJECTOS } from '../gente/aderecos.js';
import { temMalha } from '../people.js';
const { abs, atan2, hypot, max, min, round, random } = Math, NADA = [], MAO = new Map(OBJECTOS.map((o, i) => [o, i])), sorteia = () => { let s = ''; while (s.length < 5) s += (random() * 36 | 0).toString(36); return s; };
const CALADO = 4200, PERDIDO = 7000, TEXTO = 2300, PONTO = { x: 0, y: 0, z: 0 }, volta16 = d => ((d + 32768) % 65536 + 65536) % 65536 - 32768;

export default class Juntos {
  constructor(g) {
    this.g = g; g.juntos = this; this.F = new Map(); this.de = new Map(); this.meus = [new Map(), new Map()]; this.livres = [new Map(), new Map()]; this.roda = [0, 0]; this.viz = []; this.on = false; this.eu = ''; this.t = this.tO = this.tPe = 0; this.T = 0; this.marca = 0; this.sai = []; this.para = new Map(); this.B = new Uint8Array(TEXTO + 40); this.conta = { bin: 0, txt: 0, reg: 0, bB: 0, bT: 0 }; this.fx = this.fz = null; this.ateT = 0; this.mot = new Map(); this.nMot = 0; this.larguei = []; this.ajeita = []; this.quebra = 0;
    g.n?.ouve('jogadorSaiu', a => { for (const J of this.F.values()) if (J.de === a.id) J.ouvi = J.espera = -1e9; });
  }
  agora() { return performance.now(); }
  get ponte() { const R = this.g.rede, P = R?.ponte; return R?.on && P?.rua && R.eu ? P : null; }

  // ---------- Quem anda por perto ----------
  // De cada um: até onde vê carros e gente (ju) e onde está. As versões antigas não dizem nada, e ficam de fora
  outros() { const L = [], T = this.T; for (const a of this.g.rede.amigos.values()) { const j = a.e?.mod?.ju; const s = max(a.visto, this.de.get(a.id)?.ouvi || 0); if (!Array.isArray(j) || T - s > 16000) continue; /* quem está quieto dá sinal de longe em longe */ const c = inteiro(j[0], 0, 400, 0), p = inteiro(j[1], 0, 200, 0); if (c) L.push({ id: a.id, a, x: a.e.x, z: a.e.z, c, p, s, desde: +j[2] || 0 }); } return L; }
  // Há outro jogador da mesma rua a menos de r metros? Quem lá está não vê carros nem pessoas a aparecer ou a sumir-se do nada
  aVista(x, z, r = 110) { if (this.on) for (const v of this.viz) if (abs(v.x - x) < r && abs(v.z - z) < r && hypot(v.x - x, v.z - z) < r) return true; return false; }
  // Cheguei agora ao pé de alguém: espera-se pela rua dele antes de encher a minha
  aguarda() {
    const f = this.g.focus; if (!this.on || this.fx === null) return false; if (hypot(f.x - this.fx, f.z - this.fz) > 60) { this.fx = f.x; this.fz = f.z; this.T = this.agora(); this.viz = this.outros(); this.ateT = this.aVista(f.x, f.z, 330) ? this.T + 1400 : 0; } return this.agora() < this.ateT;
  }

  // ---------- Compasso ----------
  update(dt) {
    const g = this.g; this.parados(dt); if ((this.tPe -= dt) < 0) { this.tPe = 0.25; const L = []; if (g.rede?.on) for (const a of g.rede.amigos.values()) if (a.e && !a.e.c && !a.v && !(a.e.a & 128) && a.pos.y < 200) L.push(a.vulto ||= { pos: a.pos, st: 'walk', amigo: a }); g.traffic.pe = L; }
    const P = this.ponte; if (!P) { /* a ligação troca-se de vez em quando: só ao fim de uns segundos é que a rua volta a ser só minha */ if (this.on && (!g.rede?.on || this.agora() - (this.caiT ||= this.agora()) > 6500)) this.desliga(); return; } this.caiT = 0; if (this.eu !== g.rede.eu) { this.desliga(); this.eu = g.rede.eu; this.on = true; this.desde = round((g.comum?.agora ?? Date.now()) / 1000); this.fx = g.focus.x; this.fz = g.focus.z; this.novaT = this.agora(); }
    this.aguarda(); this.fx = g.focus.x; this.fz = g.focus.z; if ((this.t -= dt) > 0) return; g.n.poe('ju', [round(g.traffic.fluxo.r1), g.n.dentro ? 0 : round(g.peds.raio), this.desde]); this.T = this.agora(); const V = this.viz = this.outros();
    let d = 1e9; for (const v of V) d = min(d, hypot(v.x - g.focus.x, v.z - g.focus.z)); this.t = d < 70 ? 0.095 : d < 220 ? 0.14 : 0.24; if (this.novaT && V.length && d < 330) { this.recomeca(V); this.novaT = 0; } else if (this.T - this.novaT > 5000) this.novaT = 0; if ((this.tO -= 1) < 0) { this.tO = 4; this.orfaos(); } if (!g.n.dentro !== !this.dentro) this.porta(V); this.publica(P, V); this.povoa(); this.despacha(P);
  }
  // ---------- O que fica parado ou se parte ----------
  // O carro que acabei de largar: os outros põem-no no sítio certo quando ele pára
  parados(dt) {
    const g = this.g, c = g.player.car, a = this.meuCarro; if (c !== a) { if (a && !a.removed && a.nid && !a.driver && !a.boat && this.on) this.larguei.push({ v: a, t: a.speed > 1 ? 0.25 : 0.8, n: 3 }); this.meuCarro = c; }
    for (let i = this.larguei.length - 1; i >= 0; i--) { const q = this.larguei[i], v = q.v; if (v.driver || v.removed || !this.on) { this.larguei.splice(i, 1); continue; } if ((q.t -= dt) > 0) continue; const p = v.pos, r = v.quat, f = (x, k) => round(x * k) / k, rola = v.speed > 0.4 && (q.r = (q.r || 0) + 1) < 40, m = [v.nid, f(p.x, 100), f(p.y, 100), f(p.z, 100), ...[r.x, r.y, r.z, r.w].map(x => f(x, 1000))]; /* a rolar: vai também a velocidade, para os outros o verem seguir e não aos saltos */ if (rola) { const l = v.body.linvel(), w = v.body.angvel(); q.t = 0.3; this.manda(['r', ...m, f(l.x, 100), f(l.z, 100), f(w.y, 100)]); continue; } q.t = q.r && !q.s ? 0.5 : 1.6; q.s = true; this.manda(['s', ...m]); /* só conta o que se diz com o carro já parado: quem salta em andamento deixa-o a rolar */ if ((v.speed < 0.3 || (q.k = (q.k || 0) + 1) > 12) && --q.n <= 0) this.larguei.splice(i, 1); }
    for (let i = this.ajeita.length - 1; i >= 0; i--) { const q = this.ajeita[i], v = q.v; if (v.driver || v.removed || v.remoto || v.cable || (q.t -= dt) < 0) { this.ajeita.splice(i, 1); continue; } if (q.w) { this.rola(q, dt); continue; } const k = 1 - Math.exp(-(q.k || 7) * dt), b = v.body, p = b.translation(), r = b.rotation(), s = q.q, m = r.x * s[0] + r.y * s[1] + r.z * s[2] + r.w * s[3] < 0 ? -1 : 1, z = [r.x, r.y, r.z, r.w].map((x, j) => x + (s[j] * m - x) * k), l = hypot(...z) || 1; b.setTranslation({ x: p.x + (q.p[0] - p.x) * k, y: p.y + (q.p[1] + 0.02 - p.y) * k, z: p.z + (q.p[2] - p.z) * k }, true); b.setRotation({ x: z[0] / l, y: z[1] / l, z: z[2] / l, w: z[3] / l }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); }
  }
  // O carro que outra pessoa largou em andamento: segue à velocidade que ela diz, com a diferença gasta devagar, e trava sozinho se as notícias pararem
  rola(q, dt) {
    const b = q.v.body, p = b.translation(), l = b.linvel(), w = b.angvel(), r = b.rotation(), K = q.w; q.p[0] += K[0] * dt; q.p[2] += K[1] * dt; const f = Math.exp(-0.5 * dt); K[0] *= f; K[1] *= f; const ex = q.p[0] - p.x, ey = q.p[1] - p.y, ez = q.p[2] - p.z, k = 1 - Math.exp(-14 * dt), lim = x => max(-6, min(6, x)); b.setLinvel({ x: l.x + (K[0] + lim(ex * 3.2) - l.x) * k, y: abs(ey) > 0.6 ? l.y + (ey * 3 - l.y) * k : l.y, z: l.z + (K[1] + lim(ez * 3.2) - l.z) * k }, true);
    const s = q.q, m = r.x * s[0] + r.y * s[1] + r.z * s[2] + r.w * s[3] < 0 ? -1 : 1, yq = Math.atan2(2 * (s[0] * s[2] + s[3] * s[1]), 1 - 2 * (s[0] * s[0] + s[1] * s[1])), y = Math.atan2(2 * (r.x * r.z + r.w * r.y), 1 - 2 * (r.x * r.x + r.y * r.y)); q.q = s.map(x => x * m); let d = yq + (q.g += K[2] * dt) - y; d = Math.atan2(Math.sin(d), Math.cos(d)); b.setAngvel({ x: w.x, y: w.y + (K[2] + lim(d * 5) - w.y) * k, z: w.z }, true); q.v.speed = hypot(K[0], K[1]);
  }
  partiu(o, F) { if (!this.on || !this.viz.length || this.quebra > 24) return; this.quebra++; const f = x => round(x * 10) / 10; this.manda(['q', o.k, f(o.home[0]), f(o.home[2]), round(F.x), round(F.y), round(F.z)]); }
  tombou(m, vx, vz) { if (!this.on || !this.viz.length) return; const f = x => round(x * 10) / 10; this.manda(['t', m.cor, f(m.pos.x), f(m.pos.y), f(m.pos.z), f(m.yaw), f(vx), f(vz)]); }
  // Entrei numa casa: a minha gente fica com quem está na rua. Saí: espera-se pela gente que lá anda
  porta(V) { const g = this.g; if (!(this.dentro = !!g.n.dentro)) { if (this.aVista(g.focus.x, g.focus.z, 330)) this.ateT = this.T + 1400; return; } for (const J of [...this.meus[PESSOA].values()]) { const e = J.o; if (e && this.pessoaMinha(e) === 1 && V.some(v => v.p && hypot(v.x - e.pos.x, v.z - e.pos.z) < v.p * 0.9)) g.peds.remove(e); } }
  // Entrei agora e já cá estava gente: a rua que vale é a deles. O que eu tinha e não se vê vai-se embora
  recomeca(V) {
    if (V.every(v => v.desde > this.desde)) return; const g = this.g, F = g.traffic.fluxo, P = g.focus; this.ateT = this.T + 1400; for (let i = F.L.length - 1; i >= 0; i--) { const c = F.L[i]; if (!c.j && !c.guia && !c.mota && (hypot(c.p.x - P.x, c.p.z - P.z) > 130 || !g.traffic.visible(c.p.x, c.p.y, c.p.z))) F.tira(i); }
    for (const e of [...g.peds.list]) if (!e.j && !e.keep && !e.sala && !e.ia && !e.friend && (!e.visto || e.dc > 60)) g.peds.remove(e);
  }
  desliga() {
    this.on = false; this.eu = ''; this.viz = []; this.novaT = this.ateT = 0; for (const J of [...this.F.values()]) if (!J.de) this.esquece(J); else if (J.o && !J.fixo && this.vejo(J)) { const o = J.o; this.tiraDe(J); o.j = null; if (!J.solta()) this.apaga(o); } else this.some(J); this.F.clear(); this.de.clear(); for (const i of [0, 1]) { this.meus[i].clear(); this.livres[i].clear(); } this.sai.length = 0; this.para.clear(); this.mot.clear(); this.larguei.length = 0; for (const m of [...this.g.vida.motas]) if (m.sombra && !m.minha(true)) this.semMota(m); this.g.n.poe('ju', null);
  }

  // ---------- Os meus ----------
  lugar(t) { const M = this.meus[t], L = this.livres[t]; for (let k = 0; k < CABE; k++) { const i = this.roda[t] = (this.roda[t] + 1) % CABE; if (!M.has(i) && !(this.T - L.get(i) < 5000)) return i; } return -1; }
  minha(J) { const i = this.lugar(J.tipo); if (i < 0) return false; J.vaga = i; J.de = ''; J.env = null; J.on = true; J.espera = 0; this.meus[J.tipo].set(i, J); this.F.set(J.uid, J); this.diz(J); return true; }
  solta(J) { if (J.vaga >= 0 && this.meus[J.tipo].get(J.vaga) === J) { this.meus[J.tipo].delete(J.vaga); this.livres[J.tipo].set(J.vaga, this.T); } J.vaga = -1; J.on = false; }
  // Deixa de ser de todos, mas continua a ser meu. Se voltar a sê-lo, é com a vez seguinte
  esquece(J) { this.solta(J); this.F.delete(J.uid); const o = J.o; if (o) { o.j = null; o.jep = J.ep; o.juid = J.uid; } J.o = null; }
  diz(J, id) { const o = J.o; if (!o) return; let L; try { L = J.tipo === PESSOA ? gente(o) : carro(this.g, o); } catch { return; } this.manda([J.tipo === PESSOA ? 'p' : 'c', J.vaga, J.uid, J.ep, ...L], id); }
  manda(x, id) { if (!id) { this.sai.push(x); return; } let L = this.para.get(id); if (!L) this.para.set(id, L = []); L.push(x); }
  cria(tipo, o) {
    let uid = o.juid || (tipo === CARRO && o.asp && /x([0-9a-z]{5})$/.exec(o.nid || '')?.[1]) || sorteia(); if (this.F.has(uid)) uid = sorteia(); const J = new Ficha(this, tipo, uid, ''); J.o = o; o.juid = uid; J.ep = (o.jep || 0) + (o.foi ? 1 : 2); J.dado = this.T - 1e5; if (!this.minha(J)) return null; o.j = J; if (o.asp) this.numera(o, J); return J;
  }
  numera(v, J) { v.nid = String(v.matricula || '').replace(/-/g, '') + 'x' + J.uid; }
  // Que carros e que gente são de partilhar. fixo: os outros vêem-no, mas não se podem meter com ele
  carroMeu(v, U) { const a = v.ai; if (v.remoto || v.boat || v.assento || v.removed || !a || v.driver !== a || a.sombra || v === this.g.player.car /* vou de passageiro: quem o mostra é o meu boneco */) return 0; if (U.has(v) || a.prova) return 2; if (v.keep || v.owned || v.extra || v.lock || a.name || a.chamado || v.chamado || v.leva || (a.mode !== 'traffic' && a.mode !== 'panic')) return v.j ? 2 : 0; return a.guia || a.cena || a.prioridade || v.dead ? 2 : 1; }
  pessoaMinha(e) { if (e.sala || e.crianca || e.gone || e.sombra || !(e.escala >= 0.9)) return 0; if (e.officer) return 2; if (e.keep || e.friend) return e.j ? 2 : 0; return e.ia ? 2 : 1; }
  // Até que ponto interessa aos outros: this.d0 é a distância ao mais próximo; devolve quanto falta para entrar no alcance de alguém
  falta(x, z, V, k) { let f = 1e9; this.d0 = 1e9; for (const v of V) { const d = hypot(v.x - x, v.z - z); if (d < this.d0) this.d0 = d; if (v[k] && d - v[k] < f) f = d - v[k]; } return f; }
  publica(P, V) {
    const g = this.g, M = ++this.marca, X = this.meus, U = new Set(); let novos = 9; this.quebra = max(0, this.quebra - 0.3); if (!V.length) { this.mot.clear(); for (const t of [0, 1]) for (const J of [...X[t].values()]) this.esquece(J); return; }
    for (const u of g.police.units) U.add(u.v); for (const u of g.police.espera || NADA) U.add(u.v); const L = [[], [], []], passa = (t, o, x, z, fixo) => { let J = o.j; const f = this.falta(x, z, V, t ? 'p' : 'c'); if (f > (J ? 30 : 0)) return; if (!J) { if (novos <= 0) return; novos--; if (t === PESSOA && !lookBom(o.look) && !o.intocavel) return; J = this.cria(t, o); if (!J) return; } J.marca = M; J.fx = fixo; J.d0 = this.d0; L[t].push(J); };
    for (const c of g.traffic.fluxo.L) if (!c.sombra && !c.mota) passa(CARRO, c, c.p.x, c.p.z, !!(c.guia || c.cena || c.prioridade)); for (const v of g.vehicles) { const k = this.carroMeu(v, U); if (k) passa(CARRO, v, v.pos.x, v.pos.z, k > 1); } if (!g.n.dentro) for (const e of g.peds.list) { const k = this.pessoaMinha(e); if (k) passa(PESSOA, e, e.pos.x, e.pos.z, k > 1); }
    /* o que deixou de ser de partilhar, ou saiu do alcance de toda a gente */ for (const t of [0, 1]) for (const J of [...X[t].values()]) if (J.marca !== M) { const o = J.o; if (o?.asp && !o.removed && (o.driver === 'player' || !o.driver || o.remoto || o === g.player.car)) { if (!o.remoto) this.manda(['x', J.uid, ++J.ep]); } else this.manda(['-', J.uid, J.ep]); this.esquece(J); }
    /* motas: o lugar chega */ for (const [i, q] of this.mot) if (q.o.removed || this.falta(q.o.pos.x, q.o.pos.z, V, 'c') > 20) { this.mot.delete(i); q.o.jq = null; this.manda(['m', i]); } for (const m of g.vida.motas) if (!m.sombra && !m.removed && this.falta(m.pos.x, m.pos.z, V, 'c') <= 0) { let q = m.jq; if (!q || this.mot.get(q.vaga) !== q) { let k = 0; do this.nMot = (this.nMot + 1) % CABE; while (this.mot.has(this.nMot) && ++k < CABE); q = m.jq = { o: m, tipo: MOTA, vaga: this.nMot, env: null }; this.mot.set(q.vaga, q); } q.d0 = this.d0; L[2].push(q); }
    /* primeiro o que cada um é, depois por onde anda: senão perguntam-me por ele */ this.despacha(P); this.escreve(P, L);
  }
  escreve(P, L) {
    const g = this.g, T = this.T, B = this.B, bx = round(g.focus.x), bz = round(g.focus.z); let o = cabeca(B, T, bx, bz), n = 0; for (const t of [0, 1, 2]) { const i0 = o; let k = 0; o += 2; for (const J of L[t]) { if (o > TEXTO || k > 250) break; const r = t === MOTA ? this.mota(J) : t ? this.corpo(J) : this.roda4(J); if (abs(r.x - bx) > 500 || abs(r.z - bz) > 500 || !this.precisa(J, r, T)) continue; const p = o; o = poe(B, o, t, r, bx, bz); J.env = le(B, p, t, bx, bz); J.env.t = T; k++; } if (!k) { o = i0; continue; } B[i0] = t; B[i0 + 1] = k; n += k; }
    if (n) { P.ruaB(B.slice(0, o)); this.conta.bin++; this.conta.reg += n; this.conta.bB += o; }
  }
  roda4(J) {
    const o = J.o, r = J.r ||= { q: [0, 0, 0, 1], est: 0 }; r.vaga = J.vaga; const f = J.fx ? FIXO : 0; if (!o.asp) { r.x = o.p.x; r.y = o.p.y; r.z = o.p.z; r.yaw = atan2(o.hx, o.hz); r.v = o.sp; r.pit = o.pit; r.fl = f | (o.stop > 0 ? 3 : o.pisca & 3) | (o.tras ? TRAVA : 0) | (o.sirene ? SIRENE : 0); return r; }
    const w = o.fwd, h = hypot(w.x, w.z) || 1, T = o.up.y < 0.93 || o.dead; r.x = o.pos.x; r.y = o.pos.y; r.z = o.pos.z; r.yaw = atan2(w.x, w.z); r.v = T ? o.vel.x * w.x / h + o.vel.z * w.z / h : o.fwdSpeed; r.pit = T ? 0 : w.y / h; r.est = o.dead ? 2 : 0; if (T) { const q = o.quat; r.q[0] = q.x; r.q[1] = q.y; r.q[2] = q.z; r.q[3] = q.w; } r.fl = f | (o.hazard ? 3 : o.pisca & 3) | (o.ai?.tras ? TRAVA : 0) | (o.siren ? SIRENE : 0) | (T ? TORTO : 0) | (o.semCondutor ? SEM : 0); return r;
  }
  mota(J) { const m = J.o, r = J.r ||= {}; r.vaga = J.vaga; r.x = m.pos.x; r.y = m.pos.y; r.z = m.pos.z; r.yaw = m.yaw; r.v = m.sp; r.pit = 0; r.fl = m.cor | (m.para > 0 && m.chama ? PARADA : 0); return r; }
  corpo(J) { const e = J.o, r = J.r ||= {}, m = e.pq && e.mao ? MAO.get(e.mao) : undefined, c = e.st === 'rag'; r.vaga = J.vaga; r.x = e.pos.x; r.y = e.pos.y; r.z = e.pos.z; r.yaw = e.yaw; r.v = c || e.st === 'ergue' || e.bate ? 0 : e.sp; r.pose = c ? 0 : e.pq || 0; r.mao = m ?? 0; r.fl = (J.fx ? FIXO : 0) | (c ? CAIDO : 0) | (e.st === 'cower' ? COCORAS : 0) | (m !== undefined ? TEM : 0); return r; }
  // Já se afastou do que os outros adivinham? Ao pé conta-se ao palmo; longe, ao metro
  precisa(J, r, T) {
    const a = J.env; if (!a) return true; const dt = (T - a.t) / 1000, d = J.d0; if (dt > 2.4 || a.fl !== ((r.fl & ~16) | (J.tipo === CARRO && r.v < -0.05 ? 16 : 0))) return true; const P = preve(a, min(dt, 3.2), PONTO), lim = d < 40 ? 0.12 : d < 90 ? 0.3 : d < 180 ? 0.7 : 1.5, x = r.x - P.x, y = r.y - P.y, z = r.z - P.z; if (x * x + y * y + z * z > lim * lim) return true;
    if (abs(volta16((r.yaw - a.yaw) * 10430.4)) / 10430.4 > (d < 90 ? 0.09 : 0.3) || (J.tipo === PESSOA && (r.pose !== a.pose || r.mao !== a.mao)) || (abs(r.v) < (J.tipo === PESSOA ? 0.02 : 0.1)) !== !a.v) return dt > 0.09; return !!r.est && r.est !== a.est;
  }

  // ---------- Mudar de dono ----------
  // Alguém daqui meteu-se com um que era de outro
  reclama(J) { if (J.fixo || !this.on || J.de === '' || !J.o) return false; J.env = null; J.ep++; J.dado = this.T; J.T = null; this.tiraDe(J); this.solta(J); if (!this.minha(J)) { J.de = ''; this.F.delete(J.uid); J.o.j = null; } J.solta(); return true; }
  tiraDe(J) { const S = this.de.get(J.de); if (S && S.v[J.tipo].get(J.vaga) === J) S.v[J.tipo].delete(J.vaga); if (J.de) J.vaga = -1; }
  // O dono foi-se embora, ou deu-mo
  adopta(J, ep) { if (!J.o && !this.faz(J)) return false; this.tiraDe(J); J.vaga = -1; J.ep = ep; J.dado = this.T; J.T = null; if (!this.minha(J)) return false; if (!J.solta()) { this.manda(['-', J.uid, J.ep]); const o = J.o; this.esquece(J); this.apaga(o); return false; } return true; }
  // Outro ficou com um que era meu
  cede(J, id, vaga, ep, D) { const T = J.env || J.T; this.solta(J); J.de = id; J.vaga = vaga; J.ep = ep; J.D = D; J.T = T; J.ouvi = this.T; J.espera = 0; this.dono(id).v[J.tipo].set(vaga, J); this.F.set(J.uid, J); if (J.o) { J.o.j = J; J.segue(); } }
  dono(id) { let S = this.de.get(id); if (!S) this.de.set(id, S = { v: [new Map(), new Map()], off: undefined, pedi: new Map() }); return S; }
  // Um jogador entrou neste carro: deixa de ser do trânsito
  toma(v) { const J = v?.j; if (!J) return; const meu = J.de === ''; if (!meu) { this.tiraDe(J); this.livra(v); } else this.solta(J); if (this.on) this.manda(['x', J.uid, ++J.ep]); this.F.delete(J.uid); v.j = null; v.jep = J.ep; v.juid = J.uid; J.o = null; }
  // Outro jogador já vai ao volante (js/rede.js, pega)
  larga(v) { const J = v.j; if (!J) return; if (J.de) { this.tiraDe(J); this.livra(v); } else this.solta(J); this.F.delete(J.uid); v.j = null; v.jep = J.ep; v.juid = J.uid; J.o = null; }
  livra(v) { const a = v.ai; if (a) a.sombra = undefined; delete v.step; v.body.setGravityScale(1, true); v.semCondutor = false; if (/em serviço$/.test(v.lock || '')) v.lock = null; }
  // Bati com o meu carro num que é de outro: a pancada tem de ser a sério, por isso passa a ser meu
  toque(a, b) { const p = this.g.player.car; if (!this.on || !p || !b || (a !== p && b !== p)) return; const o = a === p ? b : a, J = o.ai?.sombra; if (J && o.vel && hypot(o.vel.x - p.vel.x, o.vel.z - p.vel.z) > 1.1) this.reclama(J); }
  // O jogo vai tirar da rua um que é de todos (chamado antes de sair). sobra: há gente a mais, ninguém precisa dele
  adeus(o, sobra) {
    const J = o.j; if (!J) return; o.j = null; J.o = null; if (J.de) { if (!J.vou) J.pausa = this.T + 6000; return; } const T = this.T, x = J.tipo === PESSOA || o.asp ? o.pos.x : o.p.x, z = J.tipo === PESSOA || o.asp ? o.pos.z : o.p.z; let q = null, m = 1; if (!sobra && !J.fx && J.env && T - J.dado > 6000 && !(o.asp && (o.dead || o.driver === 'player' || !o.driver))) for (const v of this.viz) { const r = T - v.s > 6000 ? 0 : J.tipo === PESSOA ? v.p : v.c, d = r ? hypot(v.x - x, v.z - z) / (r * 0.9) : 9; if (d < m) { m = d; q = v; } }
    const R = J.env, S = q && (J.tipo === PESSOA ? gente(o) : carro(this.g, o)); this.solta(J); if (!q || !this.on) { this.F.delete(J.uid); if (this.on) this.manda(['-', J.uid, J.ep]); return; } J.D = J.tipo === PESSOA ? leGente(S) : leCarro(S); J.T = R; J.de = q.id; J.ep++; J.espera = J.ouvi = T; this.F.set(J.uid, J); this.manda(['>', J.uid, J.ep, q.id]);
  }
  apaga(o) { if (!o) return; const g = this.g, L = g.traffic.fluxo.L; if (o.ped) g.peds.remove(o); else if (o.asp) { o.ai?.larga?.(); o.remove(); } else { const i = L.indexOf(o); if (i >= 0) g.traffic.fluxo.tira(i); } }
  // Tira daqui uma cópia, e a ficha com ela
  some(J) { this.tiraDe(J); this.F.delete(J.uid); const o = J.o; J.vou = true; if (o) { if (o.asp) this.livra(o); o.j = null; J.o = null; if (o.ai) o.ai.sombra = undefined; o.sombra = undefined; this.apaga(o); } }

  // ---------- O que chega ----------
  chega(id, B) {
    if (!this.on || B.length <= CABECA + 1) return; const a = this.g.rede.amigos.get(id); if (!a?.e) return; const T = this.agora(), S = this.dono(id), H = leCabeca(B, 2); S.ouvi = T; const d = volta16(T % 65536 - H.t - (S.off ?? 0)); if (S.off === undefined || abs(d) > 1500) S.off = (S.off ?? 0) + d; else S.off += min(d, 0.4); const lag = S.off === undefined ? 0 : max(0, volta16(T % 65536 - H.t - S.off)), t = T - min(600, lag) - 45; let o = H.o, quero = null; this.T = T;
    while (o + 2 < B.length) { const tipo = B[o], n = B[o + 1]; o += 2; if (tipo > MOTA) return; for (let k = 0; k < n; k++) { const r = le(B, o, tipo, H.bx, H.bz); if (!r) return; o += mede(B, o, tipo); if (hypot(r.x - a.e.x, r.z - a.e.z) > 760) continue; if (tipo === MOTA) { this.motaDe(S, id, r, t); continue; } const J = S.v[tipo].get(r.vaga); if (J) { J.novo(r, t); continue; } const p = S.pedi.get(tipo * 256 + r.vaga) || 0; if (T - p > 1000) { S.pedi.set(tipo * 256 + r.vaga, T); ((quero ||= [[], []])[tipo]).push(r.vaga); } } }
    if (quero) for (const t2 of [0, 1]) if (quero[t2].length) this.manda(['?', t2, ...quero[t2].slice(0, 60)], id);
  }
  // Uma mota de outro. Só aparece quando está ao meu alcance
  motaDe(S, id, r, t) { const M = S.m ||= new Map(), m = M.get(r.vaga), g = this.g, V = g.vida; if (m && !m.removed) { m.novo(r, t); return; } const d = hypot(r.x - g.focus.x, r.z - g.focus.z); if (d > 200 || g.fechada || g.n.dentro || V.motas.length > (g.Q.motas ?? 3) * 2 + 3 || !temMalha('kupapata')) return; const n = new MotaDe(this, id, r.vaga, r, t); M.set(r.vaga, n); V.motas.push(n); }
  semMota(m) { this.de.get(m.de)?.m?.delete(m.vaga); m.remove(); }
  ouve(id, L) {
    if (!this.on || !Array.isArray(L) || !this.g.rede.amigos.has(id)) return; this.T = this.dono(id).ouvi = this.agora(); for (const x of L.slice(0, 60)) if (Array.isArray(x)) try { this.recado(id, x); } catch (e) { this.g.n.erro('juntos', e); }
  }
  recado(id, x) {
    const k = x[0], S = this.dono(id), T = this.T; if (k === '?') { const t = x[1] === 1 ? 1 : 0; for (const i of x.slice(2, 62)) { const J = this.meus[t].get(i); if (J) this.diz(J, id); } return; }
    if (k === 'c' || k === 'p') {
      const tipo = k === 'p' ? PESSOA : CARRO, vaga = inteiro(x[1], 0, CABE - 1, -1), uid = x[2], ep = inteiro(x[3], 1, 1e6, 0), D = vaga >= 0 && uidBom(uid) && ep ? (tipo ? leGente : leCarro)(x.slice(4)) : null; if (!D) return; S.pedi.delete(tipo * 256 + vaga); let J = this.F.get(uid); if (J && J.tipo !== tipo) return;
      if (J && J.de !== id) { /* dois donos */ const outro = J.de || this.eu, ganha = ep > J.ep || (ep === J.ep && id < outro); if (J.de === '') { if (ganha && J.fx) { J.ep = ep + 1; this.diz(J); return; } if (!ganha) { this.diz(J, id); return; } this.ocupa(S, tipo, vaga); this.cede(J, id, vaga, ep, D); return; } if (!ganha) return; this.tiraDe(J); J.vaga = -1; }
      this.ocupa(S, tipo, vaga, J); if (!J) { const v = tipo === CARRO && this.igual(uid); J = new Ficha(this, tipo, uid, id); this.F.set(uid, J); if (v) { J.o = v; v.j = J; J.D = D; J.vaga = vaga; J.segue(); } } else if (J.vaga >= 0 && S.v[tipo].get(J.vaga) === J) S.v[tipo].delete(J.vaga); J.de = id; J.vaga = vaga; J.ep = ep; J.D = D; J.ouvi = T; J.espera = 0; S.v[tipo].set(vaga, J); return;
    }
    if (k === 'm') { const i = inteiro(x[1], 0, CABE - 1, -1); if (x[2] === 1) { const q = this.mot.get(i); if (q) { this.mot.delete(i); q.o.jq = null; if (!q.o.removed) q.o.remove(); } } else { const m = S.m?.get(i); if (m) this.semMota(m); } return; }
    if (k === 'q' || k === 't' || k === 's' || k === 'r') { this.deixou(k, x, id); return; }
    const J = this.F.get(x[1]), ep = inteiro(x[2], 1, 1e6, 0); if (!J || !ep) return;
    if (k === '-') { if (J.de !== id || ep < J.ep) return; if (J.o && !J.fixo && this.vejo(J)) this.adopta(J, ep + 1); else this.some(J); }
    else if (k === 'x') { if (J.tipo !== CARRO || (J.de !== id && ep <= J.ep) || (J.de === '' && J.fx)) return; this.entrega(J, ep); }
    else if (k === '>') { if (J.de !== id || ep <= J.ep || typeof x[3] !== 'string') return; if (x[3] === this.eu) { if (!this.adopta(J, ep)) this.some(J); return; } this.tiraDe(J); J.vaga = -1; J.de = x[3]; J.ep = ep; J.espera = J.ouvi = T; }
  }
  // O que outro partiu, a mota que ele viu cair, o carro que ele largou
  deixou(k, x, id) {
    const g = this.g, f = g.focus, A = this.g.rede.amigos.get(id)?.e, N = x.slice(2); if (!A || !N.every(Number.isFinite)) return; const S = this.dono(id), T = this.T; S.b = min(30, (S.b ?? 30) + (T - (S.bT ?? T)) * 0.004); S.bT = T; if (S.b < 1) return; S.b--; const perto = (X, Z, r) => hypot(X - A.x, Z - A.z) < 260 && hypot(X - f.x, Z - f.z) < r;
    if (k === 'q') { const t = typeof x[1] === 'string' && Object.hasOwn(g.props.types, x[1]) && g.props.types[x[1]]; if (!t || x.length !== 7 || !perto(x[2], x[3], 190)) return; for (const o of t.items) if (o.fixed && abs(o.home[0] - x[2]) < 0.12 && abs(o.home[2] - x[3]) < 0.12) { const F = x.slice(4).map(v => max(-4000, min(4000, v))); g.props.break(o, { x: F[0], y: F[1], z: F[2] }, { x: o.home[0], y: o.home[1] + 0.8, z: o.home[2] }, true); return; } return; }
    if (k === 't') { const c = inteiro(x[1], 0, 2, -1); if (c < 0 || x.length !== 8 || !perto(x[2], x[4], 170)) return; const o = g.props.queda('mota' + c, x[2], x[3] + 0.15, x[4], x[5]); o?.body.setLinvel({ x: max(-25, min(25, x[6])), y: 2.2, z: max(-25, min(25, x[7])) }, true); return; }
    const R = k === 'r'; if (typeof x[1] !== 'string' || x.length !== (R ? 12 : 9) || !perto(x[2], x[4], 400)) return; for (const v of g.vehicles) if (v.nid === x[1] && !v.driver && !v.remoto && !v.boat && v !== g.player.car) { const d = hypot(v.pos.x - x[2], v.pos.y - x[3], v.pos.z - x[4]), l = hypot(...x.slice(5, 9)); if (l < 0.9 || l > 1.1 || d > 30) return; const i = this.ajeita.findIndex(q => q.v === v), q = { v, p: x.slice(2, 5), q: x.slice(5, 9), t: 0.8 }; if (R) { const s = hypot(x[9], x[10]), c = s > 40 ? 40 / s : 1; q.w = [x[9] * c, x[10] * c, max(-3, min(3, x[11]))]; q.g = 0; q.t = 1.1; /* o caminho andado enquanto a notícia vinha */ q.p[0] += q.w[0] * 0.12; q.p[2] += q.w[1] * 0.12; v.ctl.hand = 0; } else if (d <= 0.12) return; else { q.k = d > 1 ? 3.5 : 7; q.t = d > 1 ? 1.4 : 0.8; v.ctl.hand = 1; } if (i >= 0) this.ajeita[i] = q; else this.ajeita.push(q); return; }
  }
  // O lugar deste dono passou para outro objecto: o que lá estava acabou
  ocupa(S, tipo, vaga, J) { const q = S.v[tipo].get(vaga); if (q && q !== J) this.some(q); }
  // Já cá havia o mesmo carro (um táxi que largou outro jogador, por exemplo)
  igual(uid) { const g = this.g; for (const v of g.vehicles) if (!v.j && !v.remoto && v !== g.player.car && !v.keep && !v.boat && !v.assento && v.nid?.endsWith('x' + uid)) { if (v.driver && v.driver !== v.ai) return null; if (!v.driver) { new g.traffic.Driver(g.traffic, v); v.abandoned = false; } return v; } return null; }
  // Um jogador levou-o. Se era completo fica ali parado, à espera de que o carro dele o venha buscar (js/rede.js, pega)
  entrega(J, ep) { const v = J.o; if (!v?.asp) { this.some(J); return; } if (v.remoto) { this.larga(v); return; } if (J.de) { this.tiraDe(J); this.livra(v); } else this.solta(J); this.F.delete(J.uid); J.o = null; v.j = null; v.jep = ep; v.juid = J.uid; v.ai?.larga?.(); v.driver = v.ai = v.cond = null; v.hazard = v.siren = v.keep = false; v.abandoned = true; const c = v.ctl; c.throttle = c.brake = c.steer = 0; c.hand = 1; }
  // Está à frente dos meus olhos? Então não desaparece: passa a ser meu
  vejo(J) { const o = J.o, p = o.p || o.pos, f = this.g.focus, d = hypot(p.x - f.x, p.z - f.z); return d < 70 && !this.g.n.dentro && (J.tipo === PESSOA ? o.visto : this.g.traffic.visible(p.x, p.y, p.z)); }
  // Donos que se calaram: fica com o carro quem estiver mais perto dele
  orfaos() {
    const T = this.T, g = this.g; for (const J of [...this.F.values()]) {
      if (!J.de) continue; const a = g.rede.amigos.get(J.de), calado = J.espera ? T - J.espera > 2500 : !a || T - J.ouvi > (T - a.visto > 1500 ? CALADO : 5200); if (!calado) { J.orfao = 0; continue; } J.orfao ||= T; if (J.fixo || T - J.orfao > PERDIDO) { this.some(J); continue; }
      if (!J.o || !J.T) { if (T - J.orfao > 1500) this.some(J); continue; } const p = J.o.p || J.o.pos, f = g.focus; let eu = true; const m = hypot(p.x - f.x, p.z - f.z); for (const v of this.viz) if (v.id !== J.de) { const d = hypot(p.x - v.x, p.z - v.z); if (d < m - 1 || (abs(d - m) <= 1 && v.id < this.eu)) { eu = false; break; } } if (eu) this.adopta(J, J.ep + 1);
    }
  }

  // ---------- Pô-los na rua ----------
  faz(J) {
    const g = this.g, D = J.D, T = J.T; if (!D || !T) return null; const P = J.onde(); if (J.tipo === PESSOA) { const e = g.peds.novo(D.look, D.v, D.escala, P.x, P.y, P.z, { yaw: T.yaw, base: D.base, idade: D.idade, tipo: D.tipo, st: 'idle', wt: 1e9 }); Object.assign(e, { temS: D.temS, temP: D.temP, corS: D.corS }); if (D.semCesto) e.semCesto = true; if (D.intocavel || D.agente || J.fixo) e.intocavel = true; J.o = e; e.j = J; J.segue(); return e; }
    /* o mesmo carro ainda leva um jogador, ou ele acabou de o largar aqui */ for (const v of g.vehicles) if (!v.j && v.nid?.endsWith('x' + J.uid)) { if (v.remoto || v === g.player.car) return null; const q = this.igual(J.uid); if (!q) return null; J.o = q; q.j = J; J.segue(); return q; }
    const F = g.traffic.fluxo, c = new Leve(F, D.tipo, null, { cor: D.cor, placa: D.placa, frase: D.frase, destino: D.destino, gente: D.gente, cond: D.cond || undefined, dirt: D.dirt, gasto: D.gasto, limit: D.limit, sp: abs(T.v) }); c.ocupado = D.ocupado; c.p.x = P.x; c.p.y = P.y; c.p.z = P.z; c.hx = T.sx; c.hz = T.sz; c.pit = T.pit; c.d = hypot(P.x - g.focus.x, P.z - g.focus.z); c.pose(); J.o = c; c.j = J; J.segue(); F.L.push(c); return c;
  }
  povoa() {
    const g = this.g, T = this.T, f = g.focus, F = g.traffic.fluxo, R = [F.r1, g.n.dentro ? -40 : g.peds.raio], tem = [0, 0], Q = [[], []], C = [[], []]; for (const J of this.F.values()) {
      /* rua fechada para uma prova: do trânsito dos outros só entra quem também corre */ if (!J.de || !J.T) continue; const t = J.tipo, fora = g.fechada && t === CARRO && !J.fixo, P = J.o ? J.o.p || J.o.pos : J.onde(), d = hypot(P.x - f.x, P.z - f.z); if (J.o) { if (fora || d > R[t] + (t ? 14 : 50)) { const o = J.o; J.vou = true; this.apaga(o); J.vou = false; } else { tem[t]++; J.dq = d; C[t].push(J); } } else if (!fora && d < R[t] + (t ? 5 : 30) && !(J.pausa > T) && !J.velho && !J.orfao && J.D) { J.dq = d; Q[t].push(J); }
    }
    const lim = [max(12, F.quantos() * 1.7), max(10, (g.peds.quer || 30) * 1.5)]; for (const t of [0, 1]) { const L = Q[t]; if (!L.length) continue; if (L.length > 1) L.sort((a, b) => a.dq - b.dq); const n = this.ateT > T ? 14 : t ? 4 : 7; let i = 0; for (; i < L.length && i < n && tem[t] < lim[t]; i++, tem[t]++) { if (!t) this.arreda(L[i]); this.faz(L[i]); }
      /* já não cabe mais ninguém, e quem falta está mais perto do que quem cá está: troca-se com o mais distante, de preferência com um que não se vê */
      if (i < L.length && i < n && L[i].dq < (t ? 45 : 90)) { const M = C[t].sort((a, b) => b.dq - a.dq); for (let k = 0, m = 0; k < M.length && m < 3 && i < L.length && M[k].dq > L[i].dq + 12; k++) { const J = M[k], o = J.o, p = o.p || o.pos; if (J.fixo || (J.dq < (t ? 50 : 130) && (t ? o.visto : g.traffic.visible(p.x, p.y, p.z)))) continue; J.vou = true; this.apaga(o); J.vou = false; if (!t) this.arreda(L[i]); this.faz(L[i]); i++; m++; } } }
  }
  // Um meu que ainda ninguém viu está no mesmo sítio: dá o lugar
  arreda(J) { const P = J.onde(), F = this.g.traffic.fluxo; for (let i = F.L.length - 1; i >= 0; i--) { const c = F.L[i]; if (!c.sombra && !c.guia && !c.mota && abs(c.p.x - P.x) < 6 && abs(c.p.z - P.z) < 6 && (c.d > 110 || !this.g.traffic.visible(c.p.x, c.p.y, c.p.z))) F.tira(i, true); } }

  // ---------- Correio ----------
  despacha(P) { const vai = (L, id) => { let q = [], n = 40; const fecha = () => { if (q.length) { this.conta.txt++; this.conta.bT += n; P.ruaJ(q, id); } q = []; n = 40; }; for (const x of L) { const l = JSON.stringify(x).length + 1; if (q.length > 39 || n + l > TEXTO) fecha(); q.push(x); n += l; } fecha(); }; if (this.sai.length) { vai(this.sai); this.sai = []; } if (this.para.size) { for (const [id, L] of this.para) vai(L, id); this.para.clear(); } }
}
