// Os prédios de apartamentos têm entrada: porta de vidro e alumínio com pala, campainhas e luz. Lá dentro (js/predios/predio.js, que só se
// carrega à primeira visita) há átrio com porteiro, elevador, escadas, um corredor por andar com portas onde se bate, e o terraço lá em cima.
import { col, shade } from '../geo.js';
import { leve } from '../ficheiros.js';
import { acaso } from '../portas/gente.js';
const { abs, sin, cos, floor, round, hypot, max, min, atan2 } = Math, GR = 32, ck = (i, j) => (i + 200) * 4096 + j + 200;
// Quarteirões onde os prédios altos são casa de gente. Bancos, ministérios, igrejas e escolas não entram
const MORA = /^(media|baixa|front|hoji|congolenses|vivendas|prenda|saopaulo|comercio|ginga|kilamba|sequele|bungo2|condominio|vianavila|carmo2|mutamba|ingombota|maianga|alvalade)$/, ALTO_MIN = 8.6, VAO = 1.75;
const EMPURRA = 0.28;

// ---------- O que se constrói na rua ----------
const SEG7 = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'], TRACO = [[-0.06, 0.06, 0.2, 0.225], [0.045, 0.07, 0.1, 0.225], [0.045, 0.07, 0, 0.125], [-0.06, 0.06, 0, 0.025], [-0.07, -0.045, 0, 0.125], [-0.07, -0.045, 0.1, 0.225], [-0.06, 0.06, 0.1, 0.125]];
function ergue(c, f, u, num, tel) {
  const P = [9, 1, 1, 0.3], B = (a, b, v0, v1, d0, d1, cor, e = P, gb) => c.naFachada(f, u + a, u + b, v0, v1, d0, d1, cor, e, gb), sd = acaso(round(f.x), round(f.z)), aro = ['#d8d0c0', '#c9bfa8', '#8f8a80', '#e4ddcc'][floor(sd * 4)], cor = ['#7a2f22', '#23506b', '#2f6a4a', '#a8742a', '#4a4f55'][floor(sd * 47) % 5], AL = '#9aa0a4';
  B(-1.34, -1.06, 0, 2.98, 0, 0.13, aro); B(1.06, 1.34, 0, 2.98, 0, 0.13, aro); B(-1.06, 1.06, 2.66, 2.98, 0, 0.13, aro); B(-1.06, 1.06, 0.02, 2.3, 0.02, 0.05, [0.05, 0.07, 0.085], [9, 1, 1, 0.9]); B(-1.02, 1.02, 2.38, 2.62, 0.03, 0.06, [1.05, 0.86, 0.55], null, c.neonGB);
  B(-0.045, 0.045, 0.03, 2.3, 0.05, 0.1, AL); B(-1.06, 1.06, 2.3, 2.38, 0.03, 0.11, AL); B(-1.06, 1.06, 0.03, 0.26, 0.05, 0.085, AL); for (const s of [-1, 1]) { B(min(s * 1.06, s * 0.99), max(s * 1.06, s * 0.99), 0.03, 2.3, 0.05, 0.1, AL); B(min(s * 0.16, s * 0.12), max(s * 0.16, s * 0.12), 0.82, 1.42, 0.1, 0.16, '#d8dde0'); }
  if (!f.hall) { B(-1.75, 1.75, 3.0, 3.13, 0, 1.12, shade('#cfc7b8', 0.9)); B(-1.78, 1.78, 2.94, 3.17, 1.12, 1.18, cor); } // na ranhura do Kilamba já há varanda por cima
  B(1.12, 1.28, 1.2, 1.56, 0.13, 0.16, '#2b2f33'); if (!tel) { for (let k = 0; k < 6; k++) B(1.15 + (k % 2) * 0.06, 1.19 + (k % 2) * 0.06, 1.25 + (k >> 1) * 0.07, 1.28 + (k >> 1) * 0.07, 0.16, 0.168, '#c9ced2'); const t = String(num), w = 0.2; [...t].forEach((q, i) => { const x = (i - (t.length - 1) / 2) * w; for (let k = 0; k < 7; k++) if (SEG7[+q][k] === '1') { const T = TRACO[k]; B(x + T[0], x + T[1], 2.71 + T[2], 2.71 + T[3], 0.13, 0.145, '#2a2620'); } }); }
  c.degraus(f, u, 1.5);
}
// Onde cabe a porta ao longo da parede: longe dos letreiros e das bocas das lojas. Começa ao meio
function sitio(c, f, coisas) {
  const L = f.larg / 2 - VAO - 0.1, oc = []; if (L < 0) return f.hall ? 0 : null; for (const p of [...c.placas, ...(c.tarde || [])]) poe(p.x, p.z, (p.w || 4) / 2 + 0.3); for (const s of c.sinais) poe(s[0], s[1], 2.2); for (const p of coisas) if (p[2] < f.y + 2.2 && p[3] > f.y + 0.45) poe(p[0], p[1], p[4] - 0.5);
  function poe(x, z, m) { const d = (x - f.x) * f.nx + (z - f.z) * f.nz; if (abs(d) > 2.6) return; const u = (x - f.x) * f.nz - (z - f.z) * f.nx; if (abs(u) < f.larg / 2 + 3) oc.push([u - m - VAO, u + m + VAO]); }
  for (let k = 0; k * 0.5 <= L; k++) for (const s of k ? [1, -1] : [1]) { const u = s * k * 0.5; if (!oc.some(q => u > q[0] && u < q[1])) return u; } return null;
}
export function constroi(c) {
  const tel = leve(c.Q), G = new Map(), coisas = [...c.boxes.filter(b => b[3] - b[0] < 2.4 && b[5] - b[2] < 2.4).map(b => [(b[0] + b[3]) / 2, (b[2] + b[5]) / 2, b[1], b[4], max(b[3] - b[0], b[5] - b[2]) / 2]), ...c.obbs.filter(b => b[2] < 1.2 && b[3] < 1.2).map(b => [b[0], b[1], b[4], b[5], max(b[2], b[3])]), ...c.props.map(p => [p[1], p[3], p[2], p[2] + 1, 0.45])]; /* postes, caixas e bancos que ficavam à frente da porta */ c.predios = []; for (const f of c.fachadas) { if (!f.b && !f.hall || !MORA.test(f.kind) || !(f.hall || f.alt >= ALTO_MIN && f.alt < 75 && f.st < 4) || f.st === 4 || !f.hall && f.usada || c.sagrado(f.x, f.z)) continue; if (!f.hall && /^(kilamba|sequele)$/.test(f.kind)) continue; const k = f.hall ? `${round(f.x)},${round(f.z)}` : f.b.join(); (G.get(k) || G.set(k, []).get(k)).push(f); }
  for (const L of G.values()) {
    L.sort((a, b) => a.folga + (a.des || 0) * 3 - b.folga - (b.des || 0) * 3 || b.larg - a.larg); for (const f of L) { const u = sitio(c, f, coisas); if (u === null) continue; const x = f.x + f.nz * u, z = f.z - f.nx * u, sd = acaso(round(x), round(z)), num = 1 + floor(sd * 148); ergue(c, f, u, num, tel); f.usada = true; f.frente = { x: x + f.nx * 1.15, z: z + f.nz * 1.15, y: f.y, yaw: atan2(f.nx, f.nz) };
      const andares = max(2, f.hall ? floor(f.alt / 3.1) : round(f.alt / f.fh)) - 1; c.predios.push({ i: c.predios.length, x, y: f.y, z, nx: f.nx, nz: f.nz, sd, num, andares: min(andares, 14), kind: f.kind, bairro: f.bairro, b: f.hall ? null : f.b, topo: f.topo ?? f.y + f.alt, tralha: f.tralha || [], cor: f.cor, hall: !!f.hall }); break; }
  }
}

export default class Predios {
  constructor(g) {
    this.g = g; const n = this.n = g.n; this.L = g.city.predios || []; this.G = new Map(); for (const q of this.L) { const k = ck(floor(q.x / GR), floor(q.z / GR)); (this.G.get(k) || this.G.set(k, []).get(k)).push(q); } this.P = null; this.emp = 0; this.t = 0; this.aqui = null;
    n.dica({ id: 'predio', grupo: 'Casas', titulo: 'Entra no prédio', txt: 'A porta está aberta. Lá dentro há <b>elevador</b>, vizinhos em cada andar e, em muitos, um <b>terraço</b>.' });
  }
  // O prédio com porta mais perto de um sítio
  perto(P = this.g.player.pos, r = 1e9) { let m = r, b = null; for (const q of this.L) { const d = hypot(q.x - P.x, q.z - P.z); if (d < m) { m = d; b = q; } } return b && { x: b.x + b.nx * 1.6, z: b.z + b.nz * 1.6, q: b, d: m }; }
  tapa(x, z, r) { const i = floor(x / GR), j = floor(z / GR); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of this.G.get(ck(i + a, j + b)) || []) if (hypot(q.x + q.nx - x, q.z + q.nz - z) < r + 1.6) return true; return false; }
  async abre(q) {
    if (this.indo) return; this.indo = true; const g = this.g, n = this.n; try { if (this.P) { this.P.fecha(); this.P = null; } const { Predio } = await import('../predios/predio.js'); if (!n.livre({ sala: false })) return; const P = new Predio(this, q); if (await P.entra()) { this.P = P; g.stats.predios = (g.stats.predios || 0) + 1; } else P.fecha(); } catch (e) { n.erro('predios', e); } finally { this.indo = false; }
  }
  update(dt) {
    const g = this.g, n = this.n, J = g.player; if (this.P) { this.P.anda(dt); if (this.P.fim) { this.P = null; } if (this.P) return; } if (n.dentro) return;
    if ((this.t -= dt) <= 0) { this.t = 0.3; const p = this.perto(J.pos, 9); this.aqui = p && abs(J.pos.y - p.q.y) < 3 ? p.q : null; if (p && p.d < 5 && this.aqui && !J.car) n.ensina('predio'); }
    const q = this.aqui; if (!q || !n.livre({ sala: false }) || g.police.level || g.missions.run || n.act) { this.emp = 0; return; } const dx = J.pos.x - q.x, dz = J.pos.z - q.z, d = dx * q.nx + dz * q.nz, u = dx * q.nz - dz * q.nx; if (!(d > -0.1 && d < 1.9 && abs(u) < 1.3 && abs(J.pos.y - q.y) < 1.1)) { this.emp = 0; return; }
    if (n.accao('predio:entra', 'Entrar no prédio', { d: 0.4 + d * 0.4 })) { this.abre(q); return; } if (d < 0.66 && abs(u) < 0.95 && n.m.portas?.anda(-q.nx, -q.nz)) { if ((this.emp += dt) > EMPURRA) { this.emp = 0; this.abre(q); } } else this.emp = 0;
  }
}
