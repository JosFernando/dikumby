// Provas dos transportes: argolas no ar, salto e aterragem de precisão, regata, voltas em duas rodas e as
// primeiras aulas de voo. Uma de cada vez, com medalha, prémio e recorde gravado (M.recorde).
import * as THREE from 'three';
import { GB } from '../geo.js';
import { G } from '../physics.js';
import { SEA } from '../materials.js';
import { waveHeight } from '../water.js';
import { Body } from '../people.js';
import { Boat } from '../barco.js';
import { clamp, damp, wrapAngle, fmtKz } from '../util.js';
import { V } from './base.js';
import { circuito, marcos } from './circuito.js';

const hip = Math.hypot, t1 = V(), t2 = V(), t3 = V(), Z1 = V(0, 0, 1), MEDALHA = ['sem medalha', 'bronze', 'prata', 'ouro'], CORM = ['', '#c98a4b', '#cfd6da', '#ffd25a'];
const tempo = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`, metros = m => `${m < 10 ? m.toFixed(1).replace('.', ',') : Math.round(m)} m`;

// sitio = onde se pede; v = o que se empresta; paga = bronze, prata, ouro; ritmo = [segundos fixos, m/s para ouro, prata, bronze];
// metros = distâncias para ouro, prata, bronze
export const PROVAS = {
  argolas: { nome: 'Argolas no Céu', sitio: 'ar', v: 'heli', desc: 'Dez argolas de helicóptero, contra o relógio', paga: [1500, 3500, 7000], ritmo: [9, 15.5, 11, 6.5], obj: 'Passa por dentro da argola laranja', fala: 'Dez argolas e voltas a casa. Suave nos comandos.' },
  rasantes: { nome: 'Argolas rasantes', sitio: 'ar', v: 'aviao', pista: true, desc: 'Oito argolas de avião, numa volta larga', paga: [1800, 4000, 8000], ritmo: [5, 37, 31, 20], obj: 'Passa por dentro da argola laranja', fala: 'Baixinho e a direito. Se falhares uma, dá a volta.' },
  salto: { nome: 'Salto de precisão', sitio: 'ar', desc: 'Saltas do avião e pousas no alvo', paga: [1200, 3000, 6000], metros: [3, 8, 16], obj: 'Abre a vela e pousa no alvo', fala: 'Porta aberta! Cai, abre a vela e procura o fumo laranja.' },
  pouso: { nome: 'Aterragem de precisão', sitio: 'ar', v: 'aviao', pista: true, desc: 'Toca na pista em cima da barra laranja', paga: [1200, 3000, 6000], metros: [12, 30, 60], obj: 'Toca na pista em cima da barra laranja', fala: 'Corta o gás, segue as argolas e toca na barra laranja.' },
  regata: { nome: 'Regata da Baía', sitio: 'cais', v: 'chata', desc: 'Duas voltas às boias contra três pescadores', paga: [1200, 2500, 5000], ritmo: [4, 9.6, 8.4, 6.5], obj: 'Contorna as boias', fala: 'Duas voltas às boias. Quem perder paga o peixe!' },
  kinga: { nome: 'Volta da Kinga', sitio: 'praca', v: 'bicicleta', desc: 'Uma volta ao bairro a pedalar', paga: [600, 1400, 3000], ritmo: [4, 6.2, 5.1, 3.9], alvo: 640, passo: 58, raio: 7, obj: 'Segue os marcos', fala: 'Uma volta ao bairro, a pé. Guarda fôlego para o fim!' },
  onca: { nome: 'Volta da Onça', sitio: 'praca', v: 'rapida', desc: 'A volta grande, na mota rápida', paga: [1200, 2600, 5500], ritmo: [6, 21.5, 17, 11.5], alvo: 1700, passo: 95, raio: 8.5, obj: 'Segue os marcos', fala: 'A Onça não gosta de esperar. Olho nos cruzamentos.' },
};

// ---------- Formas ----------
// Aro de luz: n gomos com a cor de cada um; eixo em Z
function aro(g, R, r, n, m, cor) { for (let i = 0; i < n; i++) { const b = g.count, c = cor(i); for (const q of [i, i + 1]) { const a = q / n * 6.28319, x = Math.cos(a), y = Math.sin(a); for (let j = 0; j <= m; j++) { const e = j / m * 6.28319, u = Math.cos(e), w = Math.sin(e); g.vert(x * (R + r * u), y * (R + r * u), r * w, x * u, y * u, w, 0, 0, c); } } for (let j = 0; j < m; j++) { const p = b + j, q = p + m + 1; g.i.push(p, q, p + 1, p + 1, q, q + 1); } } }
const ARO = []; function geoAro(k) { if (ARO[k]) return ARO[k]; const g = new GB(); if (!k) { aro(g, 1, 0.052, 28, 7, i => i % 4 < 2 ? [2.5, 0.52, 0.02] : [1.9, 1.75, 1.5]); aro(g, 0.885, 0.012, 40, 4, () => [2.6, 0.9, 0.05]); } else aro(g, 1, 0.034, 28, 5, i => i % 4 < 2 ? [0.5, 1.7, 2.1] : [1.5, 1.7, 1.75]); return ARO[k] = g.build(); }
// Boia de marcação: bojo de borracha, corpo às riscas e luz em cima. Origem na linha de água
export function geoBoia(c = [0.86, 0.24, 0.03]) { const w = [0.86, 0.84, 0.78], g = new GB(); g.lathe(0, 0, [[0.02, -0.62], [0.42, -0.5], [0.56, -0.16], [0.56, 0.06], [0.47, 0.17], [0.3, 0.2]], 14, [0.05, 0.055, 0.06]); g.lathe(0, 0, [[0.36, 0.18], [0.31, 0.5]], 14, c); g.lathe(0, 0, [[0.31, 0.5], [0.26, 0.82]], 14, w); g.lathe(0, 0, [[0.26, 0.82], [0.2, 1.16], [0.14, 1.2]], 14, c); g.lathe(0, 0, [[0.035, 1.18], [0.035, 1.46]], 6, [0.2, 0.2, 0.2]); g.lathe(0, 0, [[0.02, 1.44], [0.085, 1.47], [0.085, 1.58], [0.02, 1.62]], 8, [0.95, 0.8, 0.3]); return g.build(); }
let BOIA = null, BARRA = null;
function geoBarra() { if (BARRA) return BARRA; const g = new GB(), l = [0.88, 0.27, 0.02], w = [0.88, 0.86, 0.8]; g.top(-5, -1.1, 5, 1.1, 0.055, l); for (const s of [-1, 1]) { g.top(-5, s * 1.5 - 0.16, 5, s * 1.5 + 0.16, 0.055, w); g.top(-5, s * 12 - 0.15, 5, s * 12 + 0.15, 0.055, w); g.top(-3.4, s * 30 - 0.12, 3.4, s * 30 + 0.12, 0.055, l); } return BARRA = g.build(); }

const RODA = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]], NADA = { sobe: 0, my: 0, st: 0, guina: 0, gas: 0 };

export class Desafios {
  constructor(g, M) {
    this.g = g; this.M = M; this.d = null; this.a = null; this.rep = null; this.sobras = []; this.fumT = 0; (g.fx.extra ||= []).push((br, dt) => this.brilha(br, dt));
    g.n.ouve('paraquedas', o => { const d = this.d; if (d?.k !== 'salto' || d.st !== 'corre') return; d.st = 'fim'; const D = hip(o.x - d.alvo.x, o.z - d.alvo.z); if (!o.aberta || g.player.st === 'rag') { this.falha('Isso não foi pousar, foi cair'); return; } this.premia(d, D, D <= 3 ? 3 : D <= 8 ? 2 : D <= 16 ? 1 : 0, `A ${metros(D)} do centro${o.suave ? ', e com leveza' : ''}`); });
  }
  id(k, s) { return k + '.' + s.id + (this.g.city.aeroporto ? '.n' : ''); }
  lista(s) { return Object.keys(PROVAS).filter(k => PROVAS[k].sitio === s.tipo && (!PROVAS[k].pista || s.pista)); }

  // ================= Balcão =================
  itens(s) { const L = this.lista(s), R = this.M.recorde, q = L.filter(k => R[this.id(k, s) + 'M']).length; return L.length ? [{ nome: 'Desafios', desc: L.map(k => PROVAS[k].nome).join(' · '), valor: q ? `${q} de ${L.length} com medalha` : 'Medalhas ›', fica: true, faz: () => this.folha(s) }] : []; }
  folha(s) {
    const g = this.g, R = this.M.recorde; g.n.menu({ titulo: 'Desafios', sub: 'O veículo é emprestado. A primeira medalha de cada cor paga por inteiro', itens: () => this.lista(s).map(k => { const P = PROVAS[k], id = this.id(k, s), r = R[id], m = R[id + 'M'] || 0; return { nome: P.nome, desc: P.desc + (r === undefined ? '' : `. Recorde: ${P.metros ? metros(r) : tempo(r)}`), valor: m ? `Medalha de ${MEDALHA[m]}` : `até ${fmtKz(P.paga[2])}`, cor: m ? CORM[m] : undefined, ok: !g.missions.run && !g.n.act && !g.police.level, faz: () => this.comeca(k, s) }; }) });
  }
  comeca(k, s) {
    const g = this.g, n = g.n; n.fechaTudo(); g.resume(); if (!n.comeca('desafio', m => this.fim(m))) { g.hud.toast('Acaba primeiro o que tens a meio', 'alerta'); return; } g.missions.endTaxi?.(); this.rep = null; g.player.preso = true; g.fade(1);
    const d = this.d = { k, P: PROVAS[k], s, id: this.id(k, s), st: 'prepara', t: 0, i: 0, fora: 0, pts: [], v: null }; d.it = this[k === 'kinga' || k === 'onca' ? 'ruas' : k](d, s);
  }

  // ================= Preparar o percurso =================
  // Altura do que houver por baixo, telhados e copas incluídos
  topo(x, z, r = 0) { const ph = this.g.phys; let m = SEA; for (const [a, b] of RODA) { const h = ph.cast(x + a * r, 260, z + b * r, 0, -1, 0, 300, G.RAY_STATIC); if (h) m = Math.max(m, 260 - h.timeOfImpact); if (!r) break; } return m; }
  tapado(A, B, baixo = 3) { t1.set(B.x - A.x, B.y - A.y, B.z - A.z); const D = t1.length(); if (D < 1) return false; t1.divideScalar(D); for (const o of [0, -baixo]) if (this.g.phys.cast(A.x, A.y + o, A.z, t1.x, t1.y, t1.z, D, G.RAY_STATIC)) return true; return false; }
  dentro(x, z, m) { const W = this.M.mundo; return x > W.x0 + m && x < W.x1 - m && z > W.z0 + m && z < W.z1 - m; }
  // Põe as argolas à altura certa: acima do que houver, sem degraus bruscos e com caminho livre de uma para a outra
  sobe(L, P0, folga, teto, r, inc) {
    const n = L.length; L.forEach((A, i) => { A.r = r; A.y = Math.min(teto, A.y + r + folga + (i * 5 % 3) * 4); }); this.alisa(L, inc);
    for (let i = 0; i < n; i++) { const A = i ? L[i - 1] : P0, B = L[i]; for (let k = 0; k < 9 && this.tapado(A, B); k++) { if (i) A.y = Math.min(teto, A.y + 9); B.y = Math.min(teto, B.y + 9); } } this.alisa(L, inc); return this.mede(L, P0);
  }
  alisa(L, inc) { for (let k = 0; k < 6; k++) for (let i = 0; i < L.length - 1; i++) { const A = L[i], B = L[i + 1], D = hip(B.x - A.x, B.z - A.z) * inc; if (A.y < B.y - D) A.y = B.y - D; if (B.y < A.y - D) B.y = A.y - D; } }
  // O avião não vai a direito de argola em argola: a volta larga que ele dá por fora também tem de ficar livre
  *alarga(L, P0, cx, cz, teto) {
    for (let i = 0; i < L.length; i++) { const A = i ? L[i - 1] : P0, B = L[i]; let falta = 0; for (const t of [0.2, 0.4, 0.6, 0.8]) { const x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t, l = hip(x - cx, z - cz) || 1, y = A.y + (B.y - A.y) * t; for (const o of [-10, 12, 34]) { const k = o * (o > 0 ? 4 * t * (1 - t) : 1); falta = Math.max(falta, this.topo(x + (x - cx) / l * k, z + (z - cz) / l * k, 11) + 12 - y); } } if (falta > 0) { A.y = Math.min(teto, A.y + falta); B.y = Math.min(teto, B.y + falta); } yield; }
  }
  mede(L, P0) {
    const n = L.length; let tam = 0, alto = 0, deg = 0; for (let i = 0; i < n; i++) { const A = i ? L[i - 1] : P0, B = L[i], C = L[i + 1] || { x: B.x * 2 - A.x, z: B.z * 2 - A.z }; B.n = V(C.x - A.x, 0, C.z - A.z).normalize(); tam += hip(B.x - A.x, B.y - A.y, B.z - A.z); alto += B.y / n; if (i) deg = Math.max(deg, Math.abs(B.y - A.y) / hip(B.x - A.x, B.z - A.z)); } return { tam, alto, deg };
  }
  *argolas(d, s) {
    const N = 10, r = 7.5, va = s.vagas.find(v => v.t === 'heli') || s; let best = null, bs = 1e9; for (const R of [118, 96]) { for (let k = 0; k < 12; k++) { const a = k * 0.5236, cx = va.x + Math.sin(a) * R, cz = va.z + Math.cos(a) * R, L = []; let pior = 0; for (let i = 1; i <= N && pior < 1e8; i++) { const b = a + Math.PI + i / N * 6.28319, q = i === N ? R : R * [1, 0.82, 1.1, 0.9, 1.06][i % 5], x = cx + Math.sin(b) * q, z = cz + Math.cos(b) * q; if (!this.dentro(x, z, 80)) { pior = 1e9; break; } const y = this.topo(x, z, r + 2); pior = Math.max(pior, y); L.push({ x, z, y }); } yield; if (pior > 130) continue; const q = this.sobe(L, { x: va.x, y: va.y + 6, z: va.z }, 12, 222, r, 0.35), sc = q.alto + q.deg * 40; if (sc < bs) { bs = sc; best = L; d.tam = q.tam; } yield; } if (best) break; }
    if (!best) return false; d.pts = best; d.modo = 'aros'; const v = d.v = this.pega('heli', s); v.teleport(va.x, va.y + this.M.tipos.heli.alto, va.z, Math.atan2(best[0].x - va.x, best[0].z - va.z)); this.senta(v); return true;
  }
  *rasantes(d, s) {
    const N = 8, r = 13, O = s.pista, K = []; let best = null, bs = 1e9; for (const R of [330, 285]) { for (let k = 0; k < 14; k++) for (const f of [0.25, 0.75, 1.3]) { const a = k * 0.4488, cx = O.x + Math.sin(a) * R * f, cz = O.z + Math.cos(a) * R * f, sent = k % 2 ? 1 : -1, L = []; let pior = 0; for (let i = 0; i < N; i++) { const b = a + sent * i / N * 6.28319, q = R * [1, 1.05, 0.95][i % 3], x = cx + Math.sin(b) * q, z = cz + Math.cos(b) * q; if (!this.dentro(x, z, 110)) { pior = 1e9; break; } const y = this.topo(x, z, r); pior = Math.max(pior, y); L.push({ x, z, y }); } yield; if (pior > 120) continue; const A = L[0], B = L[1], P = L[N - 1], l = hip(B.x - P.x, B.z - P.z), ix = A.x - (B.x - P.x) / l * 330, iz = A.z - (B.z - P.z) / l * 330; if (!this.dentro(ix, iz, 60)) continue; const I = L.ini = { x: ix, z: iz, y: Math.max(this.topo(ix, iz, 14) + 22, A.y + r + 9) }; A.y = Math.max(A.y, I.y - 52); const q = this.sobe(L, I, 9, 250, r, 0.13); if (q.deg > 0.2) continue; I.y = Math.max(I.y, A.y); K.push([q.alto + q.deg * 160, L, cx, cz]); yield; } if (K.length > 2) break; }
    K.sort((a, b) => a[0] - b[0]); for (const [, L, cx, cz] of K.slice(0, 5)) { yield* this.alarga(L, L.ini, cx, cz, 262); L[0].y = Math.max(L[0].y, L.ini.y - 28); this.alisa(L, 0.13); L.ini.y = Math.max(L.ini.y, L[0].y); const q = this.mede(L, L.ini), sc = q.alto + q.deg * 160; if (q.deg < 0.24 && sc < bs) { bs = sc; best = L; d.tam = q.tam; } yield; }
    if (!best) return false; const I = best.ini; d.pts = best; d.modo = 'aros'; const v = d.v = this.pega('aviao', s); this.noAr(v, I.x, I.y, I.z, Math.atan2(best[0].x - I.x, best[0].z - I.z), 38, 0.62); this.senta(v); d.ar = true; return true;
  }
  // Aproximação final a uma pista: por que lado, a que altura e onde se deve tocar
  descida(O, D0 = 820) {
    let best = null, bs = -1; for (const e of [1, -1]) { const x = Math.sin(O.yaw) * e, z = Math.cos(O.yaw) * e, tx = O.x - x * O.L / 2, tz = O.z - z * O.L / 2; for (let D = D0; D > 380; D -= 60) { const ix = tx - x * D, iz = tz - z * D; if (!this.dentro(ix, iz, 60)) continue; for (const inc of [0.1, 0.13, 0.165]) { const I = { x: ix, z: iz, y: O.y + 12 + D * inc }, F = { x: tx, z: tz, y: O.y + 9 }; if (this.tapado(F, I, 4)) continue; const sc = D - inc * 900; if (sc > bs) { bs = sc; best = { x, z, yaw: Math.atan2(x, z), I, F, D, inc, m: { x: tx + x * clamp(O.L * 0.22, 40, 170), z: tz + z * clamp(O.L * 0.22, 40, 170), y: O.y } }; } break; } if (best && best.x === x && best.z === z) break; } } if (!best) return null;
    best.pts = [0.3, 0.58, 0.84].map(k => { const y = best.I.y + (best.F.y - best.I.y) * k; return { x: best.I.x + (best.F.x - best.I.x) * k, y, z: best.I.z + (best.F.z - best.I.z) * k, r: 13 - k * 4, n: V(best.x, 0, best.z) }; }); return best;
  }
  *pouso(d, s) { const A = this.descida(s.pista); yield; if (!A) return false; d.A = A; d.pts = A.pts; d.modo = 'pousa'; const v = d.v = this.pega('aviao', s); this.noAr(v, A.I.x, A.I.y, A.I.z, A.yaw, 34, 0.42); this.senta(v); this.barra(A); d.ar = true; v.tocou = null; return true; }
  barra(A) { const g = this.g, m = this.mBarra ||= new THREE.Mesh(geoBarra(), g.M.prop); m.receiveShadow = true; m.position.set(A.m.x, A.m.y, A.m.z); m.rotation.y = A.yaw; m.visible = true; if (!m.parent) g.scene.add(m); }
  *salto(d, s) {
    const S = this.M.sitios, g = this.g; let T = null; for (const [hx, tol] of [[9, 0.3], [6, 0.5]]) { T = yield* S.chao(s.x, s.z, hx, hx, { r0: 70, raio: 420, passo: 15, arv: 4, prop: 1.2, tol, via: 3 }); if (T) break; } if (!T) return false; const H = Math.min(232, T.y + 225); let I = null; for (let k = 0; k < 12 && !I; k++) { const a = k * 0.5236 + 0.4, x = Math.sin(a), z = Math.cos(a), q = { x: T.x + x * 250, z: T.z + z * 250, y: H }; if (this.dentro(q.x, q.z, 70) && !this.tapado({ x: T.x, y: T.y + 4, z: T.z }, { x: T.x + x * 170, y: T.y + 78, z: T.z + z * 170 }, 0)) I = q; yield; } I ||= { x: T.x + 60, z: T.z + 60, y: H };
    d.alvo = T; d.malha = this.pintaAlvo(T); yield; const yaw = Math.atan2(T.x - I.x, T.z - I.z), fx = Math.sin(yaw), fz = Math.cos(yaw), av = this.M.cria('aviao', { x: I.x + fz * 3.4 + fx * 9, y: I.y + 1.5, z: I.z - fx * 3.4 + fz * 9, yaw }); this.noAr(av, av.pos.x, av.pos.y, av.pos.z, yaw, 36, 0.7); av.driver = 'auto'; av.auto = { ...NADA }; av.lock = 'Vai em voo'; d.modo = 'cai'; d.semConta = true; const p = g.player; if (p.car) this.sai(); this.M.pq.comeca(I.x, I.y, I.z, yaw); this.M.pq.v.set(fx * 24, -1, fz * 24); p.cam.yaw = yaw; p.cam.pitch = 0.5; p.cam.t = null; return true;
  }
  // Alvo pintado que acompanha o chão: disco do ouro e as linhas da prata e do bronze
  pintaAlvo(T) { const g = this.g, B = new GB(), l = [0.88, 0.25, 0.02], w = [0.88, 0.86, 0.8], y = (x, z) => { const h = g.phys.cast(T.x + x, T.y + 5, T.z + z, 0, -1, 0, 9, G.RAY_STATIC), q = h ? T.y + 5 - h.timeOfImpact : T.y; return (Math.abs(q - T.y) > 1.4 ? T.y : q) + 0.07; }, faixa = (a, b, c, n = 40) => { for (let i = 0; i < n; i++) { const p = [i, i + 1].map(k => { const q = k / n * 6.28319; return [Math.cos(q), Math.sin(q)]; }), Q = (r, k) => [T.x + p[k][0] * r, y(p[k][0] * r, p[k][1] * r), T.z + p[k][1] * r]; B.quad(Q(a, 1), Q(b, 1), Q(b, 0), Q(a, 0), [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], c); } }; faixa(0.02, 0.7, w, 20); faixa(0.7, 2.7, l, 28); faixa(2.7, 3, w, 32); faixa(7.75, 8.05, w); faixa(15.7, 16, l, 48); const m = new THREE.Mesh(B.build(), g.M.prop); m.receiveShadow = true; g.scene.add(m); return m; }
  // Volta fechada pelas ruas: três cantos à volta do sítio, com o mínimo de rua repetida
  *ruas(d, s) {
    const g = this.g, P = d.P, best = yield* circuito(g, s.x, s.z, P.alvo); if (!best) return false; d.pts.push(...marcos(g, best, P.passo, P.raio)); d.tam = best.tam; d.linha = best; d.modo = 'marcos'; const [x, z] = best[1], [bx, bz] = best[4], yaw = Math.atan2(bx - x, bz - z), v = d.v = this.pega(P.v, s); let px = x - Math.cos(yaw) * 1.7, pz = z + Math.sin(yaw) * 1.7; for (const o of g.vehicles) if (o !== v && !o.boat && o.driver !== 'player' && hip(o.pos.x - px, o.pos.z - pz) < o.S.L / 2 + 2) { px = x; pz = z; } const h = g.phys.cast(px, g.city.ground(px, pz) + 3, pz, 0, -1, 0, 6, G.RAY_STATIC); v.teleport(px, (h ? g.city.ground(px, pz) + 3 - h.timeOfImpact : g.city.ground(px, pz)) + 0.03, pz, yaw); this.senta(v); return true;
  }
  *regata(d, s) {
    const g = this.g, c = g.city, fundo = (x, z) => this.dentro(x, z, 60) && Math.max(c.height(x, z), c.inCity(x, z) ? c.ground(x, z) : -99) < SEA - 1.5; let best = null; busca: for (const R of [135, 112, 92, 74, 58]) for (const o of [0, 0.5, -0.5, 1, -1, 1.45, -1.45]) { const a = s.yaw + o, X = Math.sin(a), Z = Math.cos(a), b = R * 0.6, cx = s.x + X * (b + 24), cz = s.z + Z * (b + 24), P = q => [cx - Z * Math.sin(q) * R - X * Math.cos(q) * b, cz + X * Math.sin(q) * R - Z * Math.cos(q) * b]; let ok = true; for (let i = 0; i < 30 && ok; i++) { const q = i / 30 * 6.28319, [x, z] = P(q); if (!fundo(x, z) || !fundo(cx + (x - cx) * 1.14, cz + (z - cz) * 1.14) || (i % 3 === 0 && !fundo((x + cx) / 2, (z + cz) / 2))) ok = false; } yield; if (ok) { best = { P, R, b, cx, cz }; break busca; } }
    if (!best) return false; const N = 6, VOLTAS = 2, bo = []; for (let i = 0; i < N; i++) { const [x, z] = best.P((i + 0.75) / N * 6.28319); bo.push([x, z]); } d.boias = bo.map(([x, z]) => { const m = new THREE.Mesh(BOIA ||= geoBoia(), g.M.prop); m.castShadow = true; g.scene.add(m); m.position.set(x, SEA, z); m.scale.setScalar(1.35); return m; }); for (let k = 0; k < VOLTAS; k++) for (const [x, z] of bo) d.pts.push({ x, z, y: SEA, r: 13 }); d.N = N; let tam = 0; for (let i = 0; i < N; i++) tam += hip(bo[i][0] - bo[(i + 1) % N][0], bo[i][1] - bo[(i + 1) % N][1]); d.tam = tam * VOLTAS; d.modo = 'marcos'; d.mar = true; yield;
    // Linha de partida: um pouco antes da primeira boia, quatro barcos lado a lado
    const [px, pz] = best.P(0.08), yaw = Math.atan2(bo[0][0] - px, bo[0][1] - pz), C = Math.cos(yaw), S = Math.sin(yaw), em = k => [px + C * k, pz - S * k]; { const L = [[px, pz]]; for (let i = 0; i < N; i++) { const [a, b] = bo[i], [e, f] = bo[(i + 1) % N], q = Math.ceil(hip(e - a, f - b) / 8); for (let k = 0; k < q; k++) L.push([a + (e - a) * k / q, b + (f - b) * k / q]); } this.M.sitios.arreda(L, 26); } const v = d.v = this.pega('chata', s); { const [x, z] = em(-8.4); v.amarra = null; v.teleport(x, SEA + 0.1, z, yaw); this.senta(v); } d.rivais = []; const cor = ['#1f6f8a', '#e0a530', '#2f7f46'], look = ['p3', 'p7', 'p10'];
    for (let k = 0; k < 3; k++) { yield; const [x, z] = em(-2.8 + k * 5.6), b = this.M.cria('chata', { x, z, yaw, cor: cor[k] }), fora = 3.4 + k * 2.6, u = { v: b, n: 0, base: [10.2, 11.3, 12.6][k], b: new Body(g, look[k], 1) }; b.driver = 'ia'; b.S.forca *= [1, 1.08, 1.18][k]; b.lock = 'Esse barco está em prova'; b.mestre = { i: 0, v: u.base, para: 999, pts: d.pts.map(A => { const dx = A.x - best.cx, dz = A.z - best.cz, l = hip(dx, dz) || 1; return [A.x + dx / l * fora, A.z + dz / l * fora]; }), chegou: () => { u.n++; if (u.n >= d.pts.length && !u.fim) { u.fim = g.time; } } }; b.render = (a, dt) => { Boat.prototype.render.call(b, a, dt); if (u.b.root.visible = b.dCam < 170) b.senta(u.b, dt); }; d.rivais.push(u); } return true;
  }

  // ================= Pôr o jogador ao comando =================
  pega(t, s) { const S = this.M.sitios, p = this.g.player, c = p.car; let v = c?.kind === t && !c.remoto && !c.dead ? c : S.disponivel(s, t); if (!v) for (const [u, a] of S.alug) if (a.t === t && !u.removed && !u.dead && !u.driver) v = u; v ||= this.M.cria(t, S.aoLado(s, t)); if (!S.alug.has(v) && !v.meu) S.passa(s, t, 0, v); v.repair?.(); v.cair = null; return v; }
  sai() { const p = this.g.player, c = p.car; if (!c) return; c.body?.setLinvel({ x: 0, y: 0, z: 0 }, true); c.vel?.set(0, 0, 0); c.speed = 0; p.exit(); }
  senta(v) { const p = this.g.player; if (p.car === v) return; if (p.car) this.sai(); p.place(v.pos.x + 1.2, v.pos.y + 0.3, v.pos.z, 0); p.enter(v, true); }
  // Já a voar, com o motor quente e velocidade
  noAr(v, x, y, z, yaw, vel, gas) { v.teleport(x, y, z, yaw); const f = v.fwd.set(Math.sin(yaw), 0, Math.cos(yaw)); v.vel.copy(f).multiplyScalar(vel); v.body.setLinvel({ x: v.vel.x, y: 0, z: v.vel.z }, true); v.gas = gas; v.power = gas; v.motorOn = 1; v.rot = 1; v.pousado = false; v.altAlvo = y; v.auto = { ...NADA }; }

  // ================= A correr =================
  update(dt) {
    this.arruma(); if (this.a) { this.passoAula(dt); return; } const g = this.g, n = g.n, p = g.player, d = this.d; if (!d) { const r = this.rep; if (r) { if (g.time > r.ate || g.missions.run || n.act || g.police.level) this.rep = null; else if (n.accao('tr:rep', `Repetir: ${PROVAS[r.k].nome}`, { tecla: 'T', d: 1 })) this.comeca(r.k, r.s); } return; }
    d.t += dt; if (d.st === 'prepara') { p.preso = true; if (d.t < 0.55) return; const t0 = performance.now(); let r; do r = d.it.next(); while (!r.done && performance.now() - t0 < 4); if (!r.done) return; if (r.value === false) { g.fade(0); g.hud.toast('Hoje não há caminho livre. Tenta noutro sítio', 'alerta'); n.acaba('semcurso'); return; } this.parte(d); return; }
    const v = d.v, P = d.P; if (d.boias) this.boia(d); if (v) { if (v.removed || v.dead) return this.falha('O veículo não aguentou'); if (p.car !== v) { d.fora += dt; if (d.fora > 1 && !d.avisou) { d.avisou = true; g.hud.objective('Volta para o veículo', P.nome); } if (d.fora > 13) return n.acaba('largou'); } else { if (d.avisou) { d.avisou = false; g.hud.objective(P.obj, P.nome); } d.fora = 0; } }
    if (d.st === 'conta') { const k = 3 - Math.floor(d.t / 0.9); if (v && !v.voa) { const c = v.ctl; c.throttle = c.brake = c.steer = 0; c.hand = 1; } if (k !== d.n) { d.n = k; if (k > 0) { g.hud.big(String(k)); g.audio.tone?.(440, 440, 0.16, 0.2, 'square'); } else { g.hud.big('Vai!'); g.audio.tone?.(880, 880, 0.42, 0.22, 'square'); this.arranca(d); } } return; }
    if (d.st !== 'corre') return; if (d.k !== 'salto' && n.accao('tr:des', 'Desistir', { tecla: 'T', d: 30 })) return n.acaba('desistiu'); this[d.modo](d, dt); if (this.d === d) this.relogio(d, dt);
  }
  parte(d) { const g = this.g, p = g.player, P = d.P; p.preso = false; g.fade(0); p.cam.idle = 9; if (d.v) { p.cam.yaw = Math.atan2(d.v.fwd.x, d.v.fwd.z); p.cam.pitch = 0.18; } this.fala(this.M.sitios.quem(d.s).nome, P.fala); if (d.v?.voa) d.v.auto = { ...NADA }; if (P.ritmo) d.lim = [3, 2, 1].map(k => P.ritmo[0] + d.tam / P.ritmo[k]); d.t = 0; d.n = 4; d.st = 'conta'; this.mostra(d); g.hud.objective(P.obj, P.nome); if (d.semConta) this.arranca(d); }
  arranca(d) { const g = this.g; d.st = 'corre'; d.t0 = g.time; d.t = 0; d.ant = null; if (d.v?.auto) d.v.auto = null; for (const u of d.rivais || []) u.v.mestre.para = 0; }
  fala(q, t) { this.g.hud.diz(q, t); }
  // Atravessar o plano da argola por dentro, seja de que lado for
  aros(d) { const P = d.v.pos, A = d.pts[d.i], a = d.ant ||= P.clone(), r = this.cruza(a, P, A); a.copy(P); if (r < 0) return; if (r < A.r + 1) this.passou(d, A); else if (r < A.r * 5 && !A.mau) { A.mau = true; this.g.hud.toast('Passaste ao lado. Dá a volta e entra', 'alerta'); this.g.audio.ui?.(2); } }
  cruza(a, P, A) { t1.set(A.x, A.y, A.z); const s0 = t2.copy(a).sub(t1).dot(A.n), s1 = t3.copy(P).sub(t1).dot(A.n); if (s0 * s1 > 0 || s0 === s1) return -1; return t2.lerp(t3, s0 / (s0 - s1)).length(); }
  marcos(d) { const A = d.pts[d.i], P = d.v.pos; if (hip(P.x - A.x, P.z - A.z) < A.r) this.passou(d, A); if (d.rivais) for (const u of d.rivais) { const f = d.i - u.n; const rx = d.v.pos.x - u.v.pos.x, rz = d.v.pos.z - u.v.pos.z, fr = rx * u.v.fwd.x + rz * u.v.fwd.z, la = Math.abs(rx * u.v.fwd.z - rz * u.v.fwd.x), tapa = fr > 0 && fr < 11 && la < 2.6; u.v.mestre.v = u.base * clamp(1 + f * 0.05, 0.84, 1.16) * (tapa ? 0.6 : 1); const q = u.v.nitro; u.nit = q > 0.75 || (u.nit && q > 0.06); u.v.nitroOn = u.nit && f > -1 && !u.fim; } }
  passou(d, A) { const g = this.g; d.i++; const k = d.i / d.pts.length; g.audio.tone?.(520 + k * 420, 540 + k * 440, 0.22, 0.2, 'triangle'); g.audio.tone?.((520 + k * 420) * 1.5, (540 + k * 440) * 1.5, 0.3, 0.13, 'triangle', 0.07); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28319, s = d.modo === 'aros' ? 1 : 0, r = s ? A.r : 2.4, cx = s ? A.n.z * Math.cos(a) * r : Math.cos(a) * r, cz = s ? -A.n.x * Math.cos(a) * r : Math.sin(a) * r, cy = s ? Math.sin(a) * r : 0.4; g.fx.spark.add({ x: A.x + cx, y: A.y + cy, z: A.z + cz, vx: cx * 0.5, vy: cy * 0.5 + (s ? 0 : 3.4), vz: cz * 0.5, l: 0.9, s0: 0.5, s1: 0.06, r: 1, g: 0.62, b: 0.18, a: 0.9, grav: s ? 0.6 : 5, drag: 1 }); } this.mostra(d); if (d.i >= d.pts.length) this.chegou(d); }
  chegou(d) { const g = this.g, T = g.time - d.t0; d.st = 'fim'; if (d.rivais) { const pos = 1 + d.rivais.filter(u => u.fim).length; this.premia(d, T, pos < 4 ? 4 - pos : 0, `${pos}.º lugar em ${tempo(T)}`); return; } const [b, p, o] = d.lim; this.premia(d, T, T <= o ? 3 : T <= p ? 2 : T <= b ? 1 : 0, `Tempo: ${tempo(T)}`); }
  // Aterragem: conta o primeiro toque; depois é preciso parar com o avião inteiro

  pousa(d, dt) {
    const g = this.g, v = d.v, A = d.A, P = v.pos, a = d.ant ||= P.clone(), R = d.pts[d.i]; if (R && this.cruza(a, P, R) >= 0) { d.i++; this.mostra(d); g.audio.tone?.(620 + d.i * 90, 640 + d.i * 90, 0.2, 0.15, 'triangle'); } a.copy(P); const lg = (P.x - A.m.x) * A.x + (P.z - A.m.z) * A.z, la = (P.x - A.m.x) * A.z - (P.z - A.m.z) * A.x, O = d.s.pista;
    if (!d.toque && v.tocou) { d.toque = { e: Math.abs(lg), vy: Math.max(0, -(v.tocou.vy || 0)), fora: Math.abs(la) > O.larg / 2 + 2.5 || lg < -clamp(O.L * 0.22, 40, 170) - 6 || lg > O.L, t: 0 }; g.hud.toast(d.toque.fora ? 'Isso já não é pista!' : `Toque a ${metros(d.toque.e)} da barra`, d.toque.fora ? 'mau' : 'bom'); g.hud.objective('Trava e pára com o avião inteiro', this.d?.P.nome); }
    if (d.toque) { const q = d.toque; q.t += dt; if (v.speed < 3 || q.t > 16) { d.st = 'fim'; if (q.fora) return this.falha('A pista era ao lado'); const val = q.e + Math.max(0, q.vy - 1.6) * 7; this.premia(d, val, val <= 12 ? 3 : val <= 30 ? 2 : val <= 60 ? 1 : 0, `A ${metros(q.e)} da barra, a descer ${q.vy.toFixed(1).replace('.', ',')} m/s`); } } else if (lg > O.L + 260) this.falha('Passaste a pista. Corta o gás mais cedo');
  }
  // Salto: quem pousa avisa pelo acontecimento «paraquedas»; aqui só se dá por falhado quem acabou mal
  cai(d, dt) { if (!this.M.pq.st && (d.parou = (d.parou || 0) + dt) > 1.2) this.falha('Falhaste o alvo'); }
  relogio(d, dt) {
    const g = this.g; if ((d.hT = (d.hT || 0) - dt) > 0) return; d.hT = 0.1; const T = g.time - d.t0; if (d.rivais) { const L = d.pts, A = L[d.i], me = d.i * 1e3 - (A ? hip(A.x - d.v.pos.x, A.z - d.v.pos.z) : 0); let pos = 1; for (const u of d.rivais) { const B = L[Math.min(u.n, L.length - 1)]; if (u.fim || u.n * 1e3 - hip(B.x - u.v.pos.x, B.z - u.v.pos.z) > me) pos++; } g.hud.race(pos, 4, T); g.hud.objective(`Volta ${Math.min(2, 1 + Math.floor(d.i / d.N))} de 2 · boia ${d.i % d.N + 1} de ${d.N}`, d.P.nome); return; }
    if (d.lim) { const [b, p, o] = d.lim, m = T <= o ? `ouro até ${tempo(o)}` : T <= p ? `prata até ${tempo(p)}` : T <= b ? `bronze até ${tempo(b)}` : 'só para acabar'; g.hud.race(1, 1, 0, d.i / d.pts.length, g.input.touch.on ? `${d.i} de ${d.pts.length} · ${tempo(T).slice(0, -2)}` : `${d.i} de ${d.pts.length} · ${tempo(T).slice(0, -2)} · ${m}`); return; }
    if (d.k === 'salto') { const p = g.player.pos, D = hip(p.x - d.alvo.x, p.z - d.alvo.z); g.hud.race(1, 1, 0, clamp(1 - D / 260, 0, 1), `Alvo a ${metros(D)}`); return; }
    if (d.k === 'pouso' && !d.toque) { const v = d.v, k = Math.round(v.speed * 3.6); g.hud.race(1, 1, 0, clamp(v.altChao / 100, 0, 1), `${k} km/h · ${v.speed > 36 ? 'depressa de mais' : v.speed < 21 ? 'devagar de mais' : 'boa velocidade'}`); }
  }
  premia(d, val, md, txt) {
    const g = this.g, n = g.n, R = this.M.recorde, P = d.P, ant = R[d.id], m0 = R[d.id + 'M'] || 0, novo = ant === undefined || val < ant, f = P.metros ? metros : tempo; let kz = 0; if (md) kz = md > m0 ? P.paga[md - 1] - (m0 ? P.paga[m0 - 1] : 0) : Math.round(P.paga[md - 1] * 0.25 / 10) * 10; if (md > m0) R[d.id + 'M'] = md; if (novo) R[d.id] = Math.round(val * 100) / 100;
    g.hud.banner(md ? `Medalha de ${MEDALHA[md]}` : P.nome, txt + (ant === undefined ? '' : novo ? ' · novo recorde!' : ` · o teu recorde é ${f(ant)}`), md ? 'bom' : ''); if (md) { g.audio.success?.(); this.confete(); } else g.audio.fail?.(); if (kz) n.recebe(d.k === 'regata' ? n.preco('mar', kz) : kz, P.nome); g.stats.desafios = (g.stats.desafios || 0) + 1; n.avisa('desafio', d.k, md, val); this.rep = { k: d.k, s: d.s, ate: g.time + 18 }; const r = this.rep; n.acaba('fim'); this.rep = r; g.save();
  }
  falha(t) { const g = this.g, d = this.d; if (!d) return; g.hud.toast(t, 'mau'); g.audio.fail?.(); const r = { k: d.k, s: d.s, ate: g.time + 18 }; d.st = 'fim'; g.n.acaba('falhou'); this.rep = r; }
  confete() { const g = this.g, P = g.player.car?.rp || g.player.pos, C = [[1, 0.45, 0.1], [1, 0.85, 0.3], [0.2, 0.8, 0.75], [0.95, 0.95, 0.9]]; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, s = 2 + Math.random() * 5, c = C[i % 4]; g.fx.spark.add({ x: P.x, y: P.y + 2.2, z: P.z, vx: Math.sin(a) * s, vy: 4 + Math.random() * 5, vz: Math.cos(a) * s, l: 1.4 + Math.random(), s0: 0.24, s1: 0.1, r: c[0], g: c[1], b: c[2], a: 0.95, grav: 5, drag: 1.1 }); } }
  fim(m) {
    const g = this.g, d = this.d; this.d = null; if (!d) return; if (d.st === 'prepara') g.fade(0); if (d.v?.auto && d.v.driver === 'player') d.v.auto = null; this.mostra(null); g.hud.timer(); g.hud.race(); g.hud.objective(''); if (this.mBarra) this.mBarra.visible = false; const pq = this.M.pq; if (pq.st) g.player.guia = pq.g_; for (const u of d.rivais || []) this.sobras.push({ u, t: g.time + 9 }); if (d.malha) this.sobras.push({ m: d.malha, t: g.time + 25, geo: true }); for (const b of d.boias || []) this.sobras.push({ m: b, t: g.time + 9 }); if (m === 'desistiu' || m === 'largou') { g.hud.toast('Fica para outro dia. O desafio continua cá'); this.rep = { k: d.k, s: d.s, ate: g.time + 12 }; }
  }
  // O que sobra de uma prova sai de cena quando já ninguém está a olhar
  arruma() { const g = this.g; for (let i = this.sobras.length - 1; i >= 0; i--) { const s = this.sobras[i]; if (g.time < s.t) continue; const o = s.u ? s.u.v.pos : s.geo ? null : s.m.position; if (o && g.time < s.t + 40 && o.distanceTo(g.player.pos) < 150 && g.traffic.visible(o.x, o.y + 1, o.z)) continue; if (s.u) { delete s.u.v.render; s.u.b.dispose(); s.u.v.remove(); } else { g.scene.remove(s.m); if (s.geo) s.m.geometry.dispose(); } this.sobras.splice(i, 1); } }

  // ================= O que se vê =================
  mostra(d) {
    const g = this.g, L = d?.pts || [], ar = d && (d.modo === 'aros' || d.modo === 'pousa' || d.modo === 'aula'), A = L[d?.i || 0]; if (!this.aros_) { if (!d) return; this.aros_ = [0, 1, 1].map(k => { const m = new THREE.Mesh(geoAro(k), g.M.neon); m.visible = false; return m; }); this.pilar = [g.missions.makeMarker('#ffb52e'), g.missions.makeMarker('#36c5d8')]; }
    this.aros_.forEach((m, k) => { const B = ar ? L[d.i + k] : null; m.visible = !!B; if (!B) { m.removeFromParent(); return; } if (!m.parent) g.scene.add(m); m.position.set(B.x, B.y, B.z); m.quaternion.setFromUnitVectors(Z1, B.n); m.userData.r = B.r; m.scale.setScalar(B.r); });
    this.pilar.forEach((m, k) => { const B = !d ? null : d.k === 'salto' ? (k ? null : d.alvo) : ar ? null : L[d.i + k]; m.visible = !!B; if (B) { const alto = d.k === 'salto'; m.position.set(B.x, B.y + 0.05, B.z); m.scale.set(alto ? 2.2 : d.mar ? 3 : k ? 1.8 : 2.8, alto ? 34 : k ? 3 : 6, alto ? 2.2 : d.mar ? 3 : k ? 1.8 : 2.8); } });
    const T = d?.k === 'salto' ? d.alvo : A; if (d && T) { g.n.marca('tr:prova', { x: T.x, z: T.z, letra: '●', cor: '#ffb52e', nome: d.P?.nome || 'Aula' }); if (d.modo === 'marcos' && !d.mar) { const B = L[Math.min(L.length - 1, d.i + 1)]; g.setRoute(B.x, B.z, true); } else g.setRoute(); } else { g.n.marca('tr:prova', null); g.setRoute(); }
  }
  boia(d) { const t = this.g.time; for (let i = 0; i < d.boias.length; i++) { const m = d.boias[i], x = m.position.x, z = m.position.z, h = waveHeight(x, z, t); m.position.y = h + 0.02; m.rotation.x = (waveHeight(x, z + 1, t) - h) * 0.8 + Math.sin(t * 1.7 + i) * 0.05; m.rotation.z = -(waveHeight(x + 1, z, t) - h) * 0.8 + Math.sin(t * 1.3 + i * 2) * 0.06; } if (this.pilar?.[0].visible) this.pilar[0].position.y = SEA - 0.2; }
  brilha(br, dt = 0.016) {
    const g = this.g, d = this.d || this.a; if (this.aros_?.[0].visible) { const m = this.aros_[0], r = m.userData.r, k = 1 + Math.sin(g.time * 5) * 0.025, C = g.camera.position.distanceTo(m.position); m.scale.setScalar(r * k); const s = r * 0.1 + clamp(C / 160, 0, 1.6), n = 12; for (let i = 0; i < n; i++) { const a = i / n * 6.28319 + g.time * 0.5; t1.set(Math.cos(a) * r * k, Math.sin(a) * r * k, 0).applyQuaternion(m.quaternion).add(m.position); br.add({ x: t1.x, y: t1.y, z: t1.z, l: 0.02, s0: s, s1: s, r: 1, g: 0.5, b: 0.12, a: 0.5 + g.sky.night * 0.3, drag: 0, grav: 0 }); } }
    if (d?.boias && g.sky.night > 0.2) d.boias.forEach((m, i) => { if ((g.time * 0.8 + i * 0.17) % 1 < 0.5) br.add({ x: m.position.x, y: m.position.y + 2.1, z: m.position.z, l: 0.02, s0: 0.7, s1: 0.7, r: 1, g: 0.8, b: 0.35, a: 0.8, drag: 0, grav: 0 }); });
    // Fumo laranja no alvo do salto, para se achar lá de cima
    if (d?.k === 'salto' && d.alvo && d.malha && (this.fumT -= dt) < 0) { this.fumT = 0.14; const T = d.alvo, n = 1 - g.sky.night * 0.6; g.fx.smoke.add({ x: T.x + 11, y: T.y + 0.4, z: T.z, vx: 0.5, vy: 3.6 + Math.random(), vz: 0.3, l: 6.5, s0: 0.7, s1: 5.5 + Math.random() * 2, r: 0.95 * n, g: 0.42 * n, b: 0.08 * n, a: 0.4, drag: 0.12, grav: -0.05 }); }
  }

  // ================= Primeira aula de voo =================
  aula(t, s) {
    const g = this.g, n = g.n; n.fechaTudo(); g.resume(); if (!n.comeca('aula', m => this.fimAula(m))) { g.hud.toast('Acaba primeiro o que tens a meio', 'alerta'); return; } g.missions.endTaxi?.(); this.rep = null; g.player.preso = true; g.fade(1); this.a = { t, s, st: 'prepara', T: 0, i: -1, q: 0, k: 0, fora: 0, pts: [], modo: 'aula', quem: this.M.sitios.quem(s).nome };
  }
  passoAula(dt) {
    const g = this.g, n = g.n, p = g.player, a = this.a, S = AULA[a.t]; a.T += dt; if (a.st === 'prepara') { p.preso = true; if (a.T < 0.55) return; a.v = this.pega(a.t, a.s); a.v.auto = null; S.poe(this, a); this.senta(a.v); p.preso = false; p.cam.yaw = Math.atan2(a.v.fwd.x, a.v.fwd.z); p.cam.pitch = 0.18; g.fade(0); a.st = 'voa'; this.passo(a); return; }
    const v = a.v; if (v.dead || v.removed || v.molhado) return n.acaba('bateu'); if (p.car !== v) { if ((a.fora += dt) > 5) return n.acaba('largou'); return; } a.fora = 0; if (n.accao('tr:des', 'Acabar a aula', { tecla: 'T', d: 30 })) return n.acaba('largou'); const e = S.passos[a.i]; if (a.pausa > 0) { a.pausa -= dt; return; } if (e.erro?.(v, a, this)) return; if ((a.q += dt) > 17) { a.q = 0; this.explica(a, e); } if (e.barra) { if ((a.hT = (a.hT || 0) - dt) < 0) { a.hT = 0.1; g.hud.race(1, 1, 0, clamp(e.barra(v, a), 0, 1), this.txt(e.obj)); } } if (e.ok(v, a, dt, this)) { if (a.i + 1 >= S.passos.length) return n.acaba('fim'); g.audio.tone?.(660, 680, 0.14, 0.16, 'triangle'); g.audio.tone?.(990, 1010, 0.22, 0.14, 'triangle', 0.09); this.passo(a); }
  }
  txt(t) { return Array.isArray(t) ? t[this.g.input.touch.on ? 1 : 0] : t; }
  explica(a, e) { this.fala(a.quem, this.txt(e.diz)); }
  passo(a) { const e = AULA[a.t].passos[++a.i], g = this.g; a.q = a.k = 0; a.pts = []; a.ant = null; this.mostra(null); e.faz?.(this, a); if (a.pts.length) { const i = a.i; a.i = 0; this.mostra(a); a.i = i; } g.hud.race(); g.hud.objective(this.txt(e.obj), 'Aula'); this.explica(a, e); }
  fimAula(m) {
    const g = this.g, a = this.a, n = g.n; this.a = null; if (!a) return; if (a.st === 'prepara') g.fade(0); if (a.v?.auto && a.v.driver === 'player') a.v.auto = null; this.mostra(null); g.hud.race(); g.hud.objective(''); if (this.mBarra) this.mBarra.visible = false; if (m === 'fim') { this.M.sitios.aulas[a.t] = 1; g.audio.success?.(); this.confete(); g.hud.banner('Já sabes voar', a.t === 'heli' ? 'Aula de helicóptero feita' : 'Aula de avião feita', 'bom'); n.recebe(1500, 'Prenda do comandante'); this.fala(a.quem, a.t === 'heli' ? 'Aterragem de mestre! É teu por hoje.' : 'Trouxeste-o inteiro! É teu por hoje.'); n.avisa('aula', a.t); g.save(); } else if (m === 'bateu') { g.hud.toast('Acontece a todos. A aula é de graça', 'alerta'); g.hud.say(); } else g.hud.say();
  }
  // Por onde há céu livre à volta de um sítio
  melhorLado(x, z, D) { let b = 0, m = 1e9; for (let k = 0; k < 12; k++) { const a = k * 0.5236, X = Math.sin(a), Z = Math.cos(a); if (!this.dentro(x + X * D * 1.5, z + Z * D * 1.5, 60)) continue; let h = 0; for (let q = 20; q <= D + 20; q += 20) h = Math.max(h, this.topo(x + X * q, z + Z * q, 6)); if (h < m) { m = h; b = a; } } return { a: b, h: m === 1e9 ? 40 : m }; }
}

const quieto = I => Math.abs(I.steer) < 0.1 && !I.hand && !I.run && Math.abs(I.moveY) < 0.1 && !I.k.KeyQ && !I.k.KeyE;
const AULA = {
  heli: {
    poe(D, a) { const va = a.va = a.s.vagas.find(v => v.t === 'heli') || a.s; const L = a.lado = D.melhorLado(va.x, va.z, 115); a.v.teleport(va.x, va.y + D.M.tipos.heli.alto, va.z, L.a); },
    passos: [
      { diz: 'Já cá estamos! Espera que o rotor ganhe força.', obj: 'Espera pelo rotor', ok: v => v.rot > 0.93, barra: v => v.rot },
      { diz: ['Segura Espaço e sobe até doze metros.', 'Segura Subir e vai até doze metros.'], obj: ['Espaço para subir', 'Segura Subir'], ok: v => v.altChao > 11.5, barra: v => v.altChao / 12 },
      { diz: 'Agora larga tudo. Vês? Fica parado no ar.', obj: 'Larga os comandos', ok: (v, a, dt, D) => (a.k = quieto(D.g.input) ? a.k + dt : 0) > 2.4, barra: (v, a) => a.k / 2.4 },
      { diz: ['W vai para a frente, A e D viram. Passa pela argola.', 'O manípulo inclina e vira. Passa pela argola.'], obj: 'Passa por dentro da argola', faz(D, a) { const L = a.lado, x = a.va.x + Math.sin(L.a) * 115, z = a.va.z + Math.cos(L.a) * 115; a.pts = [{ x, z, y: Math.max(L.h + 17, a.va.y + 17), r: 8, n: V(Math.sin(L.a), 0, Math.cos(L.a)) }]; }, ok(v, a, dt, D) { const p = a.ant ||= v.pos.clone(), A = a.pts[0], r = D.cruza(p, v.pos, A); p.copy(v.pos); return r >= 0 && r < A.r + 1.5; } },
      { diz: ['Q e E rodam no sítio. Vira o nariz para a base.', 'Os botões Roda viram-no no sítio. Aponta para a base.'], obj: ['Q e E: vira para a base', 'Roda até teres a base à frente'], faz(D, a) { D.g.n.marca('tr:prova', { x: a.va.x, z: a.va.z, letra: 'H', cor: '#ffb52e', nome: 'Base' }); }, ok: (v, a) => Math.abs(wrapAngle(Math.atan2(a.va.x - v.pos.x, a.va.z - v.pos.z) - Math.atan2(v.fwd.x, v.fwd.z))) < 0.3, barra: (v, a) => 1 - Math.abs(wrapAngle(Math.atan2(a.va.x - v.pos.x, a.va.z - v.pos.z) - Math.atan2(v.fwd.x, v.fwd.z))) / 3.14 },
      { diz: 'Volta para casa e pára por cima do H. Larga cedo, que ele abranda.', obj: 'Pára por cima do H', faz(D, a) { D.g.n.marca('tr:prova', { x: a.va.x, z: a.va.z, letra: 'H', cor: '#ffb52e', nome: 'Base' }); }, ok: (v, a) => hip(v.pos.x - a.va.x, v.pos.z - a.va.z) < 9 && hip(v.vel.x, v.vel.z) < 3.5, barra: (v, a) => 1 - hip(v.pos.x - a.va.x, v.pos.z - a.va.z) / 120 },
      { diz: ['Desce devagar com Shift.', 'Segura Descer, devagar.'], obj: ['Shift para descer', 'Segura Descer'], faz(D, a) { D.g.n.marca('tr:prova', { x: a.va.x, z: a.va.z, letra: 'H', cor: '#ffb52e', nome: 'Base' }); }, ok: v => v.pousado && v.speed < 1.5, barra: v => 1 - v.altChao / 20 },
    ],
  },
  aviao: {
    poe(D, a) { const O = a.s.pista; let e = 1, m = -1; for (const s of [1, -1]) { const x = Math.sin(O.yaw) * s, z = Math.cos(O.yaw) * s; let l = 0; while (l < 1400 && D.dentro(O.x + x * l, O.z + z * l, 60)) l += 40; if (l > m) { m = l; e = s; } } const x = Math.sin(O.yaw) * e, z = Math.cos(O.yaw) * e, q = O.L / 2 - 14; a.yaw = Math.atan2(x, z); a.v.teleport(O.x - x * q, O.y + D.M.tipos.aviao.alto, O.z - z * q, a.yaw); a.v.gas = 0; },
    passos: [
      { diz: ['Motor a trabalhar! Segura W e segue a linha branca.', 'Motor a trabalhar! Segura Acelera e segue a linha branca.'], obj: ['W até ao fundo', 'Segura Acelera'], ok: v => v.speed > 24.5, barra: v => v.speed / 25 },
      { diz: ['Já tens noventa. Puxa com Espaço!', 'Já tens noventa. Segura Subir!'], obj: ['Espaço para levantar', 'Segura Subir'], ok: v => v.altChao > 10, barra: v => v.altChao / 10 },
      { diz: 'Estás a voar! Vai até aos sessenta metros.', obj: 'Sobe até aos 60 m', ok: v => v.altChao > 58, barra: v => v.altChao / 60 },
      { diz: 'Larga tudo. Ele segue a direito sozinho.', obj: 'Larga os comandos', ok: (v, a, dt, D) => (a.k = quieto(D.g.input) ? a.k + dt : 0) > 2.4, barra: (v, a) => a.k / 2.4 },
      { diz: ['Agora A ou D, e dá meia-volta.', 'Agora o manípulo para o lado, e dá meia-volta.'], obj: 'Dá meia-volta', ok: (v, a) => Math.abs(wrapAngle(Math.atan2(v.fwd.x, v.fwd.z) - a.yaw)) > 2.7, barra: (v, a) => Math.abs(wrapAngle(Math.atan2(v.fwd.x, v.fwd.z) - a.yaw)) / 2.7 },
      { diz: ['Falta pousar. S corta o gás; segue as argolas até à pista.', 'Falta pousar. Corta o gás e segue as argolas até à pista.'], obj: ['S corta o gás. Segue as argolas', 'Corta o gás. Segue as argolas'], faz(D, a) { const A = a.A ||= D.descida(a.s.pista); if (!A) return; const g = D.g; g.fade(1); a.pausa = 1.3; a.ig = 0; g.n.daqui(0.6, () => { if (D.a !== a) return; D.noAr(a.v, A.I.x, A.I.y, A.I.z, A.yaw, 33, 0.4); a.v.auto = null; a.v.tocou = null; g.player.cam.yaw = A.yaw; g.fade(0); }); D.barra(A); a.pts = A.pts; }, erro: (v, a, D) => aprox(v, a, D), ok: v => v.altChao < 13 },
      { diz: ['Nariz para cima com Espaço, só um toque.', 'Nariz para cima com Subir, só um toque.'], obj: ['Toca em Espaço e deixa-o cair devagar', 'Toca em Subir e deixa-o cair devagar'], erro: (v, a, D) => aprox(v, a, D), ok: v => v.pousado && v.speed < 24 },
      { diz: ['Rodas no chão! Trava com S até parar.', 'Rodas no chão! Trava com Corta até parar.'], obj: ['S para travar', 'Segura Corta para travar'], ok: v => v.speed < 2.5, barra: v => 1 - v.speed / 24 },
    ],
  },
};
// Falhou a pista: volta ao princípio da descida, sem castigo
function aprox(v, a, D) { const A = a.A, O = a.s.pista; if (!A) return false; const lg = (v.pos.x - A.m.x) * A.x + (v.pos.z - A.m.z) * A.z, la = Math.abs((v.pos.x - A.m.x) * A.z - (v.pos.z - A.m.z) * A.x); if (lg < O.L + 160 && la < 320) return false; D.fala(a.quem, 'Essa passou. Outra vez, com calma.'); a.i = 4; D.passo(a); return true; }
