// A repetição dos golos: guarda os últimos segundos da jogada e volta a mostrá-los devagar, com a câmara lá dentro do campo.
// O motor pára enquanto isto corre; no fim a bola vai ao meio como iria sem repetição.
import { clamp, damp, lerp, wrapAngle } from '../util.js';
import { G } from '../physics.js';
const { hypot, min, max } = Math, SEG = 3.4, CADA = 0.024, N = Math.ceil(SEG / CADA), ST = ['livre', 'carrinho', 'cai', 'levanta', 'agarra', 'mergulha'];

export class Repete {
  constructor(j) { this.j = j; const M = j.M; this.M = M; this.K = 5 + M.P.length * 5; this.F = Array.from({ length: N }, () => new Float32Array(this.K)); this.i = 0; this.n = 0; this.t = 0; this.u = 0; this.ev = []; this.on = false; this.vez = 0; }
  // Um fotograma do que se passou (tempo, bola, quem a tem e, de cada um, sítio, direcção, velocidade e estado)
  grava(dt) {
    this.t += dt; if ((this.u += dt) < CADA) return; this.u = min(this.u - CADA, CADA); const M = this.M, b = M.b, f = this.F[this.i]; this.i = (this.i + 1) % N; this.n = min(N, this.n + 1); f[0] = this.t; f[1] = b.x; f[2] = b.y; f[3] = b.z; f[4] = b.dono ? M.P.indexOf(b.dono) : -1; let k = 5; for (const p of M.P) { f[k++] = p.x; f[k++] = p.z; f[k++] = p.yaw; f[k++] = p.sp; f[k++] = ST.indexOf(p.st); }
  }
  // O que fez cada um (pontapés, cabeçadas, voos da baliza), para o voltar a fazer
  nota(quem, faz, chuto) { if (this.on) return; this.ev.push([this.t, quem, faz, chuto]); if (this.ev.length > 60) this.ev.splice(0, 20); }
  limpa() { this.n = 0; this.ev.length = 0; }
  // de: segundos antes do golo; ate: depois
  comeca(golo, de = 1.9, ate = 0.55) {
    if (this.n < 30) return false; const L = this.L = []; for (let i = 0; i < this.n; i++) L.push(this.F[(this.i - this.n + i + N * 2) % N]); this.a = max(L[0][0], golo - de); this.b = min(L[L.length - 1][0], golo + ate); if (this.b - this.a < 0.8) return false; this.golo = golo; this.x = this.a; this.p = 0; this.on = true; this.E = this.ev.filter(e => e[0] >= this.a - 0.02 && e[0] <= this.b); this.ie = 0; this.sitio(); return true;
  }
  // De onde se vê: atrás de quem rematou, atrás da rede, ou rente à relva ao lado da área. Nunca do lado de lá de uma parede
  sitio() {
    const M = this.M, j = this.j, s = M.s(0), g = j.g; let c = null; for (const e of this.E) if (e[3]) c = e; const f = this.em(c ? c[0] : this.golo - 0.5), h = c ? M.P.indexOf(c[1]) : -1, x = h < 0 ? f[1] : f[5 + h * 5], z = h < 0 ? f[3] : f[6 + h * 5], dx = -x, dz = s * M.L - z, l = hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, lado = x > 0 ? -1 : 1, Q = [];
    Q.push({ x: x - ux * 5.2 + uz * 2.1 * s * lado, z: z - uz * 5.2 - ux * 2.1 * s * lado, y: 1.85, fov: 43, vx: ux * 0.9, vz: uz * 0.9 }, { x: lado * 2.3, z: s * (M.L + 4.4), y: 1.7, fov: 40, vx: -lado * 0.25, vz: 0 }, { x: lado * min(M.B - 0.4, 8.5), z: s * (M.L - 5.5), y: 0.75, fov: 42, vx: 0, vz: s * 0.35 });
    for (let i = 0; i < 3; i++) { const q = Q[(this.vez + i) % 3], w = j.sitio(q.x, q.z), a = j.sitio(clamp(q.x, -M.B, M.B) * 0.8, clamp(q.z, -M.L + 1, M.L - 1)), y = j.q.y + 1.3, d = hypot(w.x - a.x, w.z - a.z); if (d > 0.3 && g.phys.cast(a.x, y, a.z, (w.x - a.x) / d, 0, (w.z - a.z) / d, d + 0.4, G.RAY_CAM)) continue; this.C = q; this.vez = this.vez + i + 1; break; } this.C ||= Q[0]; this.al = null;
  }
  // O fotograma do instante t: o de trás, com a parte que falta em this.w
  em(t) { const L = this.L; let i = 0; while (i < L.length - 2 && L[i + 1][0] <= t) i++; this.q = L[i + 1] || L[i]; this.w = clamp((t - L[i][0]) / (this.q[0] - L[i][0] || 1), 0, 1); return L[i]; }
  // Anda para a frente e põe o motor como estava. Dá a velocidade (1: a normal), ou 0 quando acabou
  anda(dt) {
    const M = this.M, b = M.b, v = this.x > this.golo - 0.75 && this.x < this.golo + 0.12 ? 0.36 : 0.62; this.v = damp(this.v || v, v, 9, dt); this.p += dt; this.x += dt * this.v; if (this.x >= this.b) { this.on = false; return 0; } const f = this.em(this.x), q = this.q, w = this.w, x0 = b.x, y0 = b.y, z0 = b.z; b.x = lerp(f[1], q[1], w); b.y = lerp(f[2], q[2], w); b.z = lerp(f[3], q[3], w); const k = dt * this.v || 1; b.vx = (b.x - x0) / k; b.vy = (b.y - y0) / k; b.vz = (b.z - z0) / k; if (hypot(b.vx, b.vz) > 45) b.vx = b.vy = b.vz = 0; b.dono = f[4] < 0 ? null : M.P[f[4]];
    let i = 5; for (const p of M.P) { p.x = lerp(f[i], q[i], w); p.z = lerp(f[i + 1], q[i + 1], w); p.yaw = f[i + 2] + wrapAngle(q[i + 2] - f[i + 2]) * w; p.sp = lerp(f[i + 3], q[i + 3], w); p.st = ST[f[i + 4]] || 'livre'; i += 5; } while (this.ie < this.E.length && this.E[this.ie][0] <= this.x) this.E[this.ie++][2](); return this.v;
  }
  olho(c, dt) { const j = this.j, q = this.C, b = this.M.b, y0 = j.q.y, w = j.sitio(q.x + q.vx * this.p, q.z + q.vz * this.p), a = j.sitio(b.x, b.z), al = this.al ||= j.ca.clone().set(a.x, y0 + b.y, a.z), k = this.p < 0.05 ? 1 : 1 - Math.exp(-9 * dt); al.x += (a.x - al.x) * k; al.y += (y0 + max(0.5, b.y * 0.85) - al.y) * k; al.z += (a.z - al.z) * k; c.position.set(w.x, max(y0 + q.y, j.chao(w.x, w.z) + 0.5), w.z); if (c.fov !== q.fov) { c.fov = q.fov; c.updateProjectionMatrix(); } c.lookAt(al); }
}
