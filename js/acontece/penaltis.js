// Penáltis na rua: uma a três balizas lado a lado, cada uma com o seu guarda-redes, e cinco chutos para cada um. A mira anda sozinha: carrega-se
// uma vez para escolher o lado e outra para a altura. Em cada baliza bate uma pessoa de cada vez, e os chutos dela vêem-se nos ecrãs de todos.
// Se estiver tudo ocupado há fila, por ordem de chegada; quem não aparece na sua vez perde-a.
import * as THREE from 'three';
import { cifra, acaso } from '../comum.js';
import { TIPOS } from '../gente/oficios.js';
import { POSE, noCorpo } from '../gente/poses.js';
import { Guia } from '../gente/guia.js';
import { sitioBola, arreda, LARGA } from './sitio.js';
import { clamp, damp, fmtKz, smooth } from '../util.js';

const { hypot, sin, cos, acos, atan2, abs, min, max, round, floor, PI, random } = Math;
// Medidas da baliza e do sítio, nas contas da cena: z para quem chuta
export const BALIZA = 1.6, TRAVE = 2.0, LINHA = -3.3, MARCA = 3.1; const N = 5, TUDO = N * 2;
// Um chuto, em segundos: a corrida, o toque na bola, o voo e o que ela faz depois. FECHA: a que distância do fim já não se começa uma série
const CORRE = 0.3, TOQUE = 0.5, VOO = 0.46, DEPOIS = 1.75, FECHA = 26000, PARADO = 45;
const RES = ['golo', 'angulo', 'defesa', 'poste', 'fora'], DIZ = { golo: ['Goooolo!', 'Lá dentro! Nem viu!', 'Que chuto, wi!'], angulo: ['No ângulo! No ângulo!', 'Foi buscar a teia de aranha!', 'Isso não se defende!'], defesa: ['Que mãos!', 'O homem tem cola nas luvas!', 'Defendeu! Defendeu!'], poste: ['Ao poste! Ai, ai, ai…', 'A trave também joga!'], fora: ['Essa foi para o Mussulo!', 'A baliza é aqui, ó!', 'Quem chutou vai buscar!'] };
const alea = L => L[(random() * L.length) | 0], lados = [-1, 0, 1];
// O que dá um chuto a esse sítio da baliza: golo, ângulo, poste ou fora
export const cai = (x, y) => abs(x) > BALIZA + 0.09 || y > TRAVE + 0.09 ? 'fora' : abs(x) > BALIZA - 0.09 || y > TRAVE - 0.09 ? 'poste' : abs(x) > 1.02 && y > 1.28 ? 'angulo' : 'golo';
// Chega lá o guarda-redes, se se atirar para esse lado (−1, 0 ou 1)?
export const chega = (lado, x, y) => lado ? abs(x - lado * 0.92) < 0.6 && y < 1.66 : abs(x) < 0.56 && y < 1.9;

// Uma baliza: a cena, o guarda-redes, a bola e o chuto que estiver no ar, seja de quem for
class Pista {
  constructor(J, i, n) {
    const q = J.q, a = (i - (n - 1) / 2) * LARGA, s = sin(q.yaw), c = cos(q.yaw), quem = n === 1 ? 0 : i === 0 ? 1 : i === n - 1 ? 2 : 3; this.J = J; this.g = J.g; this.i = i; this.b = null; this.k = null; this.tc = 0; this.tapada = false;
    this.c = { id: (1500 + cifra(J.e.i) % 20000 * 3 + i) * 4 + quem, tipo: 'penaltis', T: TIPOS.penaltis, x: q.x + a * c, y: q.y, z: q.z - a * s, yaw: q.yaw, s, c, lugar: { viva: null }, pes: [], o: null, partido: -1e9, medo: -1e9, ocupada: true };
    this.m = { lado: 0, t: 9, ang: 0, px: 0, alto: 0, pose: POSE.mergulho }; this.apos = (b, dt) => this.mergulha(b, dt);
  }
  em(a, b) { const c = this.c; return { x: c.x + a * c.c + b * c.s, z: c.z - a * c.s + b * c.c }; }
  dela(x, z) { const c = this.c, u = x - c.x, v = z - c.z; return [u * c.c - v * c.s, u * c.s + v * c.c]; }
  get guarda() { const e = this.c.o?.[0]?.e; return e && !e.gone ? e : null; }
  // Está tudo no lugar para se bater: a baliza em pé, o guarda-redes na linha e nenhum carro no meio
  get pronta() { const c = this.c, R = this.guarda, o = c.o?.[0]; return !!(c.viva && !c.saindo && c.m && R && R.st === 'idle' && hypot(R.pos.x - o.x, R.pos.z - o.z) < 0.7 && !this.tapada); }
  poe(x, y, z) { const p = this.em(x, z); this.b?.position.set(p.x, this.c.y + y, p.z); }
  update(dt, d, C, T) {
    const g = this.g, c = this.c, e = this.J.e; if (!c.viva && !c.saindo && d < 80 && (T > e.t0 || d > 40 || !g.traffic.visible(c.x, c.y + 0.8, c.z))) { if (g.time > (this.J.tb || 0)) { this.J.tb = g.time + 0.35; C.abre(c); } /* uma de cada vez, para não prender a imagem */ } else if (c.viva && !c.saindo && !c.m && g.time - c.partido > 25) C.monta(c);
    if (c.viva && !this.b) { this.b = g.n.m.gente.mult.bola(); this.poe(0, 0.11, MARCA); } if (this.b) this.b.visible = c.viva && !!c.m && d < 120; if (!c.viva) { this.k = null; return; }
    const R = this.guarda, o = c.o[0]; if (R) { if (R.aposPose !== this.apos) R.aposPose = this.apos; } else if ((this.tr = (this.tr ?? 12) - dt) < 0) { this.tr = 12; o.saiu = false; C.nasce(c, o); /* fugiu de vez: vem outro */ }
    if ((this.tc -= dt) < 0) { this.tc = 0.5; this.tapada = false; if (d < 60) for (const v of g.vehicles) { const P = v.pos; if (abs(P.x - c.x) > 16 || abs(P.z - c.z) > 16 || abs(P.y - c.y) > 2.5) continue; const l = v.S.L * 0.34, r = v.S.W / 2 + 0.2; for (const k of [-l, 0, l]) { const [a, b] = this.dela(P.x + v.fwd.x * k, P.z + v.fwd.z * k); if (abs(a) < LARGA / 2 - 0.3 + r && b > -4.4 - r && b < MARCA + 1.9 + r) this.tapada = true; } } }
    this.anima(dt);
  }
  // k: { x, y, lado, res, b (o corpo de quem chuta) }. O tempo é o mesmo em todos os ecrãs: corre, toca, a bola voa e depois cai
  chuta(k) { this.k = { ...k, t: 0 }; this.poe(0, 0.11, MARCA); }
  anima(dt) {
    const k = this.k, g = this.g; if (!k || !this.b) return; const t0 = k.t, t = k.t += dt, passou = s => t0 < s && t >= s; if (passou(CORRE)) k.b?.()?.toca?.('chuto');
    if (passou(TOQUE)) { const c = this.c, d = hypot(c.x - g.focus.x, c.z - g.focus.z); if (d < 60) g.audio.burst(0.07, 210, 90, 0.4 / (1 + d * 0.08)); this.atira(k); }
    const u = t - TOQUE, x = k.x, y = k.y; if (u < 0) return; if (u < VOO) { const w = u / VOO; this.poe(x * w, 0.11 + (y - 0.11) * w + sin(w * PI) * 0.16, MARCA + (LINHA - MARCA) * w); this.b.rotation.x -= dt * 16; return; } if (!k.foi) { k.foi = true; this.festeja(k); }
    /* fica na rede, volta do poste ou das mãos, ou vai-se embora */ const w = u - VOO, s = Math.sign(x) || 1; if (w > DEPOIS) { this.k = null; this.poe(0, 0.11, MARCA); return; }
    if (k.res === 'golo' || k.res === 'angulo') this.poe(x * 0.97, max(0.11, y - 4.9 * w * w), LINHA - min(0.62, w * 5)); else if (k.res === 'fora') this.poe(x + x * w * 1.6, max(0.11, y + w * 1.5 - 4.9 * w * w), LINHA - w * 11); else this.poe(x + s * w * 1.5, max(0.11, y + 0.7 * w - 4.9 * w * w), LINHA + 0.1 + w * (k.res === 'poste' ? 3.4 : 2.1));
  }
  // Para onde vão as mãos: à bola, se a defende; senão, para o lado que escolheu. O corpo inclina-se o que for preciso para lá chegar
  atira(k) {
    const q = this.m, l = k.lado, perto = k.res === 'defesa'; q.lado = l; q.t = 0; if (l) { const hx = perto ? abs(k.x) : 0.95 + random() * 0.3, hy = perto ? k.y : 0.45 + random() * 0.8; q.alto = 0.1 + hy * 0.12; q.ang = acos(clamp((hy - q.alto) / 1.9, 0.1, 0.95)); q.px = clamp(hx - 1.9 * sin(q.ang), -0.72, 0.5); q.pose = POSE.mergulho; }
    else { const hy = perto ? k.y : k.y > 1 ? 1.7 : 0.4; q.ang = 0; q.px = 0; q.pose = hy > 0.95 ? POSE.mergulho : POSE.bloqueia; q.alto = hy > 0.95 ? max(0, hy - 1.95) + 0.16 : 0; }
  }
  mergulha(b, dt) {
    const q = this.m, c = this.c, u = q.t += min(0.05, dt || 0.016), k = smooth(0, 0.3, u) * (1 - smooth(1.25, 1.75, u)), x = q.lado * q.px * k + sin(this.g.time * 1.9 + this.i * 2.1) * 0.2 * (1 - k), r = b.root; r.rotation.z = -q.lado * q.ang * k; r.position.x += x * c.c; r.position.z -= x * c.s; r.position.y += q.alto * (q.lado ? k : sin(clamp(u / 0.62, 0, 1) * PI)); if (k > 0.02) noCorpo(b, q.pose, k, this.g.time, 0.3);
  }
  // Quem está a ver
  festeja(k) {
    const g = this.g, c = this.c, bom = k.res === 'golo' || k.res === 'angulo', d = hypot(c.x - g.focus.x, c.z - g.focus.z); if (d > 45) return; const G = g.n.m.gente, L = (c.o || []).slice(1).map(o => o.e).filter(e => e && !e.gone); if (bom) G.mult.clamor(4 + d, k.res === 'angulo' ? 1 : 0.7); for (const e of L) if (e.st === 'idle') e.gesto(bom ? (random() < 0.5 ? POSE.festeja : POSE.aplaude) : POSE.ri, 1.7); if (L.length && (k.eu || random() < 0.4)) g.vida.fala.diz(alea(L), alea(DIZ[k.res]), 1.9);
  }
  tira() { const c = this.c, C = this.g.n.m.gente?.cenas, R = this.guarda; if (R) { R.aposPose = null; if (R._b) R._b.root.rotation.z = 0; } if (this.b) { this.b.removeFromParent(); this.b = null; } this.k = null; if (c.viva && !c.saindo) C?.parte(c); }
}

export class Penaltis {
  constructor(M, e, o) {
    this.M = M; this.g = M.g; this.e = e; this.cedo = true; this.s = o?.s | 0; this.pago = o?.p | 0; const g = this.g, c = g.city; let q = sitioBola(c, e.x, e.z); if (!q) { const p = c.acha(e.x, e.z, 3.6, 95, 0.25) || { x: e.x, z: e.z }; q = { x: p.x, z: p.z, y: c.ground(p.x, p.z), yaw: floor(acaso(cifra(e.i), 9) * 4) * PI / 2, n: 1 }; }
    this.q = q; this.P = Array.from({ length: q.n }, (_, i) => new Pista(this, i, q.n)); this.chega = this.em(0, 9); this.meio = this.em(0, MARCA + 1); this.est = 0; this.pista = 0; this.desde = 0; this.nk = 0; this.tiro = [0, 0, 0, 0]; this.vi = new Map(); this.ta = 0;
    this.P.forEach((P, i) => { const p = P.em(0, MARCA + 0.6); g.n.lugar({ id: 'bola:chuta' + i, x: p.x, z: p.z, r: 2.9, tecla: 'G', texto: () => this.ha ? 'Bater cinco penáltis' : 'Entrar na fila', quando: () => !g.n.act && !g.player.car && this.est === 0 && P.c.viva && this.aberto, faz: () => this.entra() }); });
  }
  // No meio de todas as balizas
  em(a, b) { const q = this.q, s = sin(q.yaw), c = cos(q.yaw); return { x: q.x + a * c + b * s, z: q.z - a * s + b * c }; }
  get aberto() { const T = this.g.comum.agora, e = this.e; return T >= e.t0 && T < e.t1 - FECHA; }
  // Quem salta para cá nunca cai em cima de uma baliza
  fora(x, z) { const q = this.q, s = sin(q.yaw), c = cos(q.yaw), u = x - q.x, v = z - q.z, a = u * c - v * s, b = u * s + v * c; return abs(a) < q.n * LARGA / 2 + 1.2 && b < MARCA + 4.4 && b > -5.5; }
  update(dt) {
    const g = this.g, C = g.n.m.gente?.cenas, F = g.focus, T = g.comum.agora; if (!C || C.gen || g.n.dentro) return; const d = hypot(this.q.x - F.x, this.q.z - F.z); for (const P of this.P) P.update(dt, d, C, T);
    if (d < 90 && (this.ta -= dt) < 0) { this.ta = 2; arreda(g, this.q, this.q.n * LARGA / 2 + 1, -4.7, 7.9); } this.outros(d); this.espera(dt); if (d < 20) this.afasta(dt); if ((this.th = (this.th || 0) - dt) < 0) { this.th = 0.2; this.ha = this.livres().length > this.fila().length; }
  }

  // ---------- Quem está em cada baliza, e a fila ----------
  // O que cada pessoa manda: [baliza + 1, desde quando, pontos, 0 a ver · 1 a bater · 2 na fila, chutos já dados, e o último: x, y, lado, resultado]
  get estado() { return [this.est === 1 ? this.pista + 1 : 0, this.desde, this.s, this.est, this.nk, ...this.tiro]; }
  outros(d) {
    const g = this.g, cod = this.M.cod; for (const a of g.rede.amigos.values()) {
      const v = a.ev; if (v?.[0] !== cod || !(v[4] > 0)) { this.vi.delete(a.id); continue; } const o = this.vi.get(a.id); if (!o) { this.vi.set(a.id, { nk: v[5], p: v[1], e: v[4], t: g.time }); continue; } if (o.p !== v[1] || o.e !== v[4]) { o.p = v[1]; o.e = v[4]; o.t = g.time; } if (o.nk === v[5]) continue; o.nk = v[5]; o.t = g.time;
      const P = this.P[v[1] - 1]; if (P?.c.viva && d < 90 && !(this.est === 1 && this.pista === P.i)) P.chuta({ x: clamp(v[6] / 100, -3, 3) || 0, y: clamp(v[7] / 100, 0, 3) || 0, lado: clamp(round(v[8]), -1, 1) || 0, res: RES[clamp(v[9] | 0, 0, 4)], b: () => a.b });
    }
  }
  // Os que contam para uma coisa ou outra. Quem ficou parado tempo de mais (a página escondida, a rede em baixo) deixa de prender o lugar
  gente(est) { const g = this.g, L = this.est === est ? [{ id: g.rede.eu || '', p: this.pista + 1, t: this.desde, eu: true }] : []; for (const a of g.rede.amigos.values()) { const v = a.ev; if (v?.[0] === this.M.cod && v[4] === est && g.time - (this.vi.get(a.id)?.t ?? g.time) < (est === 1 ? PARADO : 400)) L.push({ id: a.id, p: v[1], t: v[2], nome: a.nome }); } return L.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)); }
  dono(i) { return this.gente(1).find(q => q.p === i + 1); }
  fila() { return this.gente(2); }
  livres() { const L = this.gente(1); return this.P.filter(P => P.pronta && !L.some(q => q.p === P.i + 1)); }
  toma(est, pista = 0) { if (!this.est) this.desde = max(0, floor((this.g.comum.agora - this.e.t0) / 100)); this.est = est; /* quem vem da fila conta desde que lá entrou */ this.pista = pista; this.M.manda(); }
  larga() { this.est = 0; this.tv = 0; this.M.manda(); }
  // Carregou em G: vai para a baliza livre mais perto, ou para a fila
  entra() {
    const g = this.g, J = g.player.pos, L = this.livres(), n = this.fila().length; if (L.length > n) { L.sort((a, b) => hypot(a.c.x - J.x, a.c.z - J.z) - hypot(b.c.x - J.x, b.c.z - J.z)); return this.serie(L[0]); } if (!this.P.some(P => P.pronta) && !this.gente(1).length) { g.hud.toast('O guarda-redes já volta. Tenta daqui a pouco.'); return; }
    this.toma(2); this.tv = 0; g.hud.toast(`Está tudo ocupado. ${this.lugarNaFila()}: fica por aqui.`);
  }
  lugarNaFila() { return `És a ${1 + max(0, this.fila().findIndex(q => q.eu))}.ª pessoa da fila`; }
  // Na fila: quando chega a vez, começa logo. Quem se afasta sai, quem não pode bater nessa altura perde a vez
  espera(dt) {
    const g = this.g, n = g.n, J = g.player; if (this.est !== 2) return; const d = hypot(this.meio.x - J.pos.x, this.meio.z - J.pos.z), sai = t => { this.larga(); g.hud.toast(t); }; if (!this.aberto) return sai('Já não há tempo para mais penáltis.'); if (d > 26) return sai('Saíste da fila dos penáltis.');
    const k = this.fila().findIndex(q => q.eu), P = this.livres()[k]; if (!P) { this.tv = 0; return; } if ((this.tv = (this.tv || 0) + dt) < 0.5) return; if (this.tv > 9) return sai('Perdeste a vez nos penáltis.'); if (n.act || J.car || J.st !== 'foot' || !n.livre({ sala: false })) return; g.hud.toast('É a tua vez!', 'bom'); g.audio.ui?.(1); this.serie(P).catch(e => n.erro('penaltis', e));
  }
  // Quem não está a bater sai devagar da frente de quem está
  afasta(dt) {
    const g = this.g, J = g.player, p = J.pos; if (J.car || J.guia || J.st !== 'foot' || g.n.act || J.swim) return; for (const o of this.gente(1)) { const P = this.P[o.p - 1]; if (!P || o.eu) continue; const [a, b] = P.dela(p.x, p.z); if (abs(a) > 2.2 || b < LINHA - 0.7 || b > MARCA + 4.4 || abs(p.y - P.c.y) > 1.2) continue; const t = (P.i - (this.q.n - 1) / 2) * LARGA + a, l = t < 0 ? -1 : 1, v = l * 1.7 * dt; J.desloca(P.c.c * v, 0, -P.c.s * v); return; }
  }

  // ---------- Cinco chutos ----------
  async serie(P) {
    const g = this.g, n = g.n, G = n.m.gente, I = g.input, J = g.player, guia = new Guia(g), L = []; let fim = false, pts = 0;
    /* acabe como acabar, o que já se marcou conta */ if (n.act || !P?.pronta || !n.comeca('penaltis', () => { fim = true; larga(); this.est = 0; this.contas(L, pts); })) return;
    const mira = new THREE.Group(), cor = new THREE.MeshBasicMaterial({ color: '#ff7a2e', depthTest: false, transparent: true, side: THREE.DoubleSide }), preto = new THREE.MeshBasicMaterial({ color: '#1c1410', depthTest: false, transparent: true, opacity: 0.75, side: THREE.DoubleSide }), aros = [[new THREE.RingGeometry(0.115, 0.275, 34), preto, 9], [new THREE.RingGeometry(0.145, 0.245, 34), cor, 10], [new THREE.CircleGeometry(0.045, 14), cor, 10]].map(([q, m, o]) => { const a = new THREE.Mesh(q, m); a.renderOrder = o; mira.add(a); return a; }); mira.visible = false;
    const vira = (x, y) => { const p = P.em(x, LINHA + 0.1); mira.position.set(p.x, P.c.y + y, p.z); mira.rotation.y = P.c.yaw; }, larga = () => { G.olho.solta(guia); guia.larga(); g.scene.remove(mira); for (const a of aros) a.geometry.dispose(); cor.dispose(); preto.dispose(); g.hud.race(); };
    g.scene.add(mira); guia.liga(); this.toma(1, P.i);
    G.olho.usa((A, B) => { const p = P.em(0.95, MARCA + 4.3), a = P.em(-0.05, LINHA); A.set(p.x, P.c.y + 1.95, p.z); B.set(a.x, P.c.y + 0.5, a.z); return 43; }, guia, 1);
    const espera = (f, m = 1e9) => { let t = 0; return G.cada(dt => { t += dt; if (fim || J.st === 'rag' || g.dying) return 'parou'; if (!P.c.viva || !P.c.m || !P.guarda) return 'foise'; if (I.pressed('KeyF')) { I.hit.KeyF = 0; return 'saiu'; } return f?.(dt, t) || (t >= m ? 'fim' : 0); }); };
    const conta = k => g.hud.race(1, 1, 0, k / N, `Penáltis · ${L.map(r => r === 'angulo' ? '★' : r === 'golo' ? '●' : '○').join(' ') || 'cinco chutos'}`), toca = () => { if (!I.pressed('KeyE', 'Space')) return 0; I.hit.KeyE = I.hit.Space = 0; g.audio.tone?.(700, 900, 0.06, 0.08, 'triangle'); return 'sim'; };
    /* a caminho da bola. Se alguém lá chegou primeiro, passa-se à baliza do lado ou à fila */ let r; for (;;) { const p = P.em(-0.85, MARCA + 1.3); guia.vai(p.x, p.z, P.c.yaw + PI, 3.3); r = await espera((dt, t) => { const o = this.dono(P.i); return t > 0.3 && o && !o.eu ? 'outro' : guia.la ? 'la' : 0; }, 6); if (r !== 'outro') break; const Q = this.livres()[0]; if (!Q) { n.acaba('fila'); this.est = 2; this.M.manda(); g.hud.toast(`Alguém chegou primeiro. ${this.lugarNaFila()}.`); return; } P = Q; this.pista = Q.i; this.M.manda(); }
    if (!g.stats.penaltis) g.hud.hint('A mira anda sozinha. <b>E</b> escolhe o lado; outra vez <b>E</b>, a altura.', 7, 'A mira anda sozinha. Toca uma vez para o lado e outra para a altura.');
    for (let k = 0; k < N && (r === 'la' || r === 'fim'); k++) {
      const p = P.em(-0.85, MARCA + 1.3), v = 1.75 + k * 0.32, pressa = () => this.fila().length ? 6 : 14; conta(k); guia.vai(p.x, p.z, P.c.yaw + PI, 2.6); let x = 0, y = 0.85, f = random() * 6.28; mira.visible = true; I.hit.KeyE = 0;
      r = await espera((dt, t) => { x = sin(f + t * v) * (BALIZA + 0.42); vira(x, y); g.hud.prompt('<b>E</b> Este lado · <b>F</b> Sair'); return toca(); }, pressa()); if (r !== 'sim' && r !== 'fim') break; f = -PI / 2;
      r = await espera((dt, t) => { y = 1.2 + sin(f + t * v * 1.12) * 1.1; vira(x, y); g.hud.prompt('<b>E</b> Chutar · <b>F</b> Sair'); return toca(); }, pressa()); if (r !== 'sim' && r !== 'fim') break; mira.visible = false; g.hud.prompt('');
      /* o guarda-redes escolhe um lado: acerta mais vezes à medida que a série avança */ const bom = abs(x) < 0.5 ? 0 : Math.sign(x), lado = random() < 0.4 + k * 0.05 ? bom : alea(lados.filter(q => q !== bom)); let res = cai(x, y); if ((res === 'golo' || res === 'angulo') && chega(lado, x, y)) res = 'defesa';
      P.chuta({ x, y, lado, res, b: () => J.b, eu: true }); this.nk++; this.tiro = [round(x * 100), round(y * 100), lado, RES.indexOf(res)]; this.M.manda(); const b = P.em(-0.17, MARCA + 0.5); guia.vai(b.x, b.z, P.c.yaw + PI, 4.2); r = await espera(() => P.k && !P.k.foi ? 0 : 'fim'); if (r !== 'fim') break;
      const ganhou = res === 'angulo' ? 2 : res === 'golo' ? 1 : 0; L.push(ganhou > 1 ? 'angulo' : ganhou ? 'golo' : '-'); pts += ganhou; conta(k + 1); g.hud.big({ golo: 'Golo!', angulo: 'No ângulo!', defesa: 'Defendeu!', poste: 'Ao poste!', fora: 'Para fora!' }[res], 'alto'); if (ganhou) g.audio.success?.(); else g.audio.tone?.(res === 'poste' ? 880 : 200, res === 'poste' ? 860 : 120, res === 'poste' ? 0.4 : 0.18, 0.14, res === 'poste' ? 'triangle' : 'sine'); r = await espera(null, DEPOIS);
    }
    if (!fim) n.acaba('fim'); if (r === 'foise') g.hud.toast('Os penáltis pararam. Já voltam.');
  }
  // Paga o que faltar até à melhor série. Quem saiu sem chutar não gastou nada
  contas(L, pts) {
    const g = this.g, n = g.n; if (L.length) { const golos = L.filter(q => q !== '-').length, kz = round(n.ganho(this.e.kz * pts / TUDO) / 50) * 50, melhor = pts > this.s; g.stats.penaltis = (g.stats.penaltis || 0) + 1; if (golos) { g.stats.golos = (g.stats.golos || 0) + golos; if (golos > 2) n.m.gente.reac.foi('golo', g.player.pos); } if (melhor) this.s = pts; if (kz > this.pago) { n.recebe(kz - this.pago, 'Penáltis'); this.pago = kz; } g.hud.toast(`${golos} ${golos === 1 ? 'golo' : 'golos'} em ${L.length}${melhor ? '' : ` · o teu melhor é ${this.nota(this.s)}`}`, golos > 2 ? 'bom' : undefined); }
    this.M.manda();
  }

  // ---------- O que se lê ----------
  get resta() { return this.e.t1; }
  get curto() { return this.est === 2 ? `Fila: ${1 + max(0, this.fila().findIndex(q => q.eu))}` : ''; }
  sub(d) { return d > 40 ? this.M.fica(d) : this.est === 2 ? this.lugarNaFila() : this.s ? `${this.M.lugarDe(this.s)}${this.nota(this.s)}` : this.ha ? 'Vai para trás da bola' : 'Está tudo ocupado: há fila'; }
  get txt() { const n = this.q.n; return `${n > 1 ? `Há ${n > 2 ? 'três' : 'duas'} balizas na rua, cada uma com o seu guarda-redes.` : 'Há uma baliza na rua e um guarda-redes com fama.'} Cinco chutos: cada golo vale um ponto, no ângulo vale dois. Paga até ${fmtKz(this.e.kz)}, e quem fizer mais pontos leva outros ${fmtKz(this.premio)}.`; }
  nota(s) { return `${s} ${s === 1 ? 'ponto' : 'pontos'}`; }
  get premio() { return max(500, round(this.e.kz / 100) * 50); }
  tira() { const g = this.g; for (const P of this.P) g.n.tira('bola:chuta' + P.i); if (g.n.act?.nome === 'penaltis') g.n.acaba('tempo'); this.est = 0; for (const P of this.P) P.tira(); this.vi.clear(); }
}
