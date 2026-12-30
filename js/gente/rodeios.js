// Dar a volta ao que está no meio. Quem vai para um sítio e dá com uma parede, um muro, um carro parado ou uma banca à frente procura o
// caminho mais curto à volta, em quadrados de quase meio metro, e segue-o. Se não houver caminho, sabe-se logo: pára, em vez de ficar ali
// a rodar. A procura faz-se aos bocados, um nada por fotograma, para nunca se dar por ela.
import { R, G } from '../physics.js';
import { SEA } from '../materials.js';

const C = 0.45, N = 64, M = N / 2, T = N * N, { hypot, abs, min, max, round } = Math, Q = { x: 0, y: 0, z: 0, w: 1 }, D2 = Math.SQRT2;
const VIZ = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, D2], [1, -1, D2], [-1, 1, D2], [-1, -1, D2]];

export class Rodeios {
  constructor(g, gente) {
    this.g = g; this.gente = gente; this.fila = []; this.J = null; this.est = new Uint8Array(T); this.alt = new Float32Array(T); this.cus = new Float32Array(T); this.de = new Int16Array(T); this.fim = new Uint8Array(T); this.hi = []; this.hf = []; this.p = { x: 0, y: 0, z: 0 }; this.W = []; this.max = 520; this.feitos = 0;
    // O que se mexe não é parede: um carro a andar já lá não está quando se chegar
    this.conta = c => { const v = g.phys.owner.get(c.handle); return !(v && v.speed > 1.5); };
  }
  // f(caminho ou null): [[x, z], …] até ao sítio ou até ao ponto mais perto dele a que se chega
  pede(e, x, z, f) { this.fila.push({ e, x, z, f }); }
  anda(ms = 1.2) { const t = performance.now() + ms; while (this.J || this.comeca()) { if (!this.J) continue; for (let k = 0; k < 24; k++) if (this.passo()) break; if (performance.now() > t) return; } }
  comeca() {
    const J = this.fila.shift(); if (!J) return false; const e = J.e; if (e.gone || e.st === 'rag') { J.f(null); return true; } this.J = J; J.x0 = e.pos.x; J.z0 = e.pos.z; J.y = e.pos.y; J.solo = !e.sala && e.chao === undefined; J.n = 0; J.gi = (J.x - J.x0) / C + M; J.gj = (J.z - J.z0) / C + M;
    this.est.fill(0); this.fim.fill(0); this.cus.fill(1e9); this.hi.length = this.hf.length = 0; const s = M * N + M; this.est[s] = 1; this.alt[s] = J.y; this.cus[s] = 0; this.de[s] = -1; J.h0 = J.mh = this.h(M, M); J.mi = s; J.s = s; this.mete(s, J.h0);
    /* quem está parado no caminho contorna-se, mas não tapa: chega-se para o lado */ const g = this.gente.em(J.x0, J.z0, 13, this.W); J.gente = []; for (const q of g) if (q !== e && !q.gone && !(q.sp > 0.3) && hypot(q.pos.x - J.x, q.pos.z - J.z) > 0.9) J.gente.push(q.pos.x, q.pos.z); return true;
  }
  h(i, j) { const a = abs(i - this.J.gi), b = abs(j - this.J.gj); return max(a, b) + (D2 - 1) * min(a, b); }
  mete(i, f) { const H = this.hi, F = this.hf; let k = H.length; H.push(i); F.push(f); while (k > 0) { const p = (k - 1) >> 1; if (F[p] <= f) break; H[k] = H[p]; F[k] = F[p]; k = p; } H[k] = i; F[k] = f; }
  tira() { const H = this.hi, F = this.hf, r = H[0], i = H.pop(), f = F.pop(), n = H.length; if (n) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && F[c + 1] < F[c]) c++; if (F[c] >= f) break; H[k] = H[c]; F[k] = F[c]; k = c; } H[k] = i; F[k] = f; } return r; }
  // 1 livre, 2 tapado, 3 alguém parado
  ve(k) {
    const E = this.est; if (E[k]) return E[k]; const J = this.J, x = J.x0 + (k % N - M) * C, z = J.z0 + ((k / N | 0) - M) * C, p = this.p; let y = J.y; if (J.solo) { y = this.g.city.ground(x, z); this.alt[k] = y; if (y < SEA + 0.12) return E[k] = 2; } else this.alt[k] = y;
    p.x = x; p.y = y + 0.88; p.z = z; this.cap ||= new R.Capsule(0.2, 0.31); if (this.g.phys.world.intersectionWithShape(p, Q, this.cap, 8, G.RAY_WHEEL, undefined, undefined, this.conta)) { /* quem começa entalado tem de poder sair */ return E[k] = hypot(x - J.x0, z - J.z0) < 0.8 ? 4 : 2; }
    const L = J.gente; for (let i = 0; i < L.length; i += 2) if (abs(L[i] - x) < 0.4 && abs(L[i + 1] - z) < 0.4) return E[k] = 3; return E[k] = 1;
  }
  passa(a, b) { return this.ve(b) !== 2 && abs(this.alt[a] - this.alt[b]) < 0.6; }
  passo() {
    const J = this.J; if (!this.hi.length || J.n++ > this.max) return this.acaba(); const k = this.tira(); if (this.fim[k]) return false; this.fim[k] = 1; const i = k % N, j = k / N | 0, h = this.h(i, j); if (h < J.mh - 1e-3) { J.mh = h; J.mi = k; } if (h < 0.75) return this.acaba();
    for (const [a, b, c] of VIZ) { const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= N || z >= N) continue; const q = z * N + x; if (this.fim[q] || !this.passa(k, q)) continue; /* nas diagonais não se cortam esquinas */ if (a && b && !(this.passa(k, j * N + x) && this.passa(k, z * N + i))) continue; const s = this.est[q], v = this.cus[k] + c + (s === 3 ? 3 : s === 4 ? 5 : 0); if (v < this.cus[q] - 1e-4) { this.cus[q] = v; this.de[q] = k; this.mete(q, v + this.h(x, z) * 1.02); } } return false;
  }
  // Vê-se de um quadrado ao outro sem nada pelo meio?
  recta(a, b) { const x0 = a % N, z0 = a / N | 0, x1 = b % N, z1 = b / N | 0, n = max(abs(x1 - x0), abs(z1 - z0)) * 2; let q = a; for (let k = 1; k <= n; k++) { const c = round(z0 + (z1 - z0) * k / n) * N + round(x0 + (x1 - x0) * k / n); if (c === q) continue; const s = this.ve(c); if (s !== 1 || abs(this.alt[c] - this.alt[q]) > 0.6) return false; q = c; } return true; }
  acaba() {
    const J = this.J; this.J = null; this.feitos++; const e = J.e, chega = J.mh < 1.2; if (e.gone || (!chega && J.mh > J.h0 - 1.6)) { J.f(null); return true; } this.J = J; const L = []; for (let k = J.mi; k >= 0; k = this.de[k]) L.push(k); L.reverse(); const P = []; let a = 0; while (a < L.length - 1) { let b = min(L.length - 1, a + 24); while (b > a + 1 && !this.recta(L[a], L[b])) b--; P.push([J.x0 + (L[b] % N - M) * C, J.z0 + ((L[b] / N | 0) - M) * C]); a = b; } this.J = null; J.f(P.length ? P : null, chega); return true;
  }
}
