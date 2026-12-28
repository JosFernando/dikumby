// O construtor de geometria sem o three: só faz contas e devolve listas de números. Assim serve também a quem trabalha noutro fio
// (carros/batechapas.js), onde o three não existe. Na página, quem lhe dá corpo é geo.js.
const X = [1, 0, 0], Y = [0, 1, 0], nor = (x, y, z) => { const k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); return [x * k, y * k, z * k]; }, vez = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// Cores: aqui só números e '#rrggbb' (ou '#rgb'); os nomes e o resto são com o three (geo.js põe a conta dele em tintas.outra)
const cc = new Map(), linear = v => v < 0.04045 ? v * 0.0773993808 : Math.pow(v * 0.9478672986 + 0.0521327014, 2.4), tres = n => [linear((n >> 16 & 255) / 255), linear((n >> 8 & 255) / 255), linear((n & 255) / 255)];
export const tintas = { outra: null };
const conta = h => { if (typeof h === 'number') return tres(Math.floor(h)); if (typeof h === 'string') { if (/^#[\da-f]{6}$/i.test(h)) return tres(parseInt(h.slice(1), 16)); if (/^#[\da-f]{3}$/i.test(h)) return [1, 2, 3].map(k => linear(parseInt(h[k], 16) / 15)); } if (!tintas.outra) throw new Error('cor que não sei fazer: ' + h); return tintas.outra(h); };
export const col = h => { if (Array.isArray(h)) return h; let c = cc.get(h); if (!c) cc.set(h, c = conta(h)); return c; };
export const shade = (h, k) => col(h).map(v => v * k);
// Altura somada a tudo o que se constrói: os quarteirões escrevem-se como se a rua estivesse a zero (ver City.comNivel)
export const nivel = { y: 0 };

export class Tijolos {
  constructor(name = null, size = 4) { this.name = name; this.size = size; this.cat = null; this.p = []; this.n = []; this.u = []; this.c = []; this.e = []; this.i = []; this.m = null; }
  get count() { return this.p.length / 3; }
  vert(x, y, z, nx, ny, nz, u, v, c, e) {
    if (this.m) { const m = this.m.elements, w = 1 / (m[3] * x + m[7] * y + m[11] * z + m[15]), X = (m[0] * x + m[4] * y + m[8] * z + m[12]) * w, Y = (m[1] * x + m[5] * y + m[9] * z + m[13]) * w, Z = (m[2] * x + m[6] * y + m[10] * z + m[14]) * w, q = nor(m[0] * nx + m[4] * ny + m[8] * nz, m[1] * nx + m[5] * ny + m[9] * nz, m[2] * nx + m[6] * ny + m[10] * nz); x = X; y = Y; z = Z; nx = q[0]; ny = q[1]; nz = q[2]; }
    this.p.push(x, y + nivel.y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); if (this.name) for (let k = 0; k < this.size; k++) this.e.push(e ? e[k] : 0); return this.p.length / 3 - 1;
  }
  quad(a, b, c, d, n, uv, cl, e) { const [x, y, z] = n, q0 = this.vert(a[0], a[1], a[2], x, y, z, uv[0][0], uv[0][1], cl, e), q1 = this.vert(b[0], b[1], b[2], x, y, z, uv[1][0], uv[1][1], cl, e), q2 = this.vert(c[0], c[1], c[2], x, y, z, uv[2][0], uv[2][1], cl, e), q3 = this.vert(d[0], d[1], d[2], x, y, z, uv[3][0], uv[3][1], cl, e); this.i.push(q0, q1, q2, q0, q2, q3); }
  // Parede de A para B (exterior à direita de quem olha de fora); uv em metros
  wall(ax, az, bx, bz, y0, y1, cl, e, v0 = 0) { if (this.cat !== null && v0 === 0 && e) this.cat.parede(this, ax, az, bx, bz, y0, y1, cl, e); const dx = bx - ax, dz = bz - az, l = Math.sqrt(dx * dx + dz * dz); this.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [-dz / l, 0, dx / l], [[0, v0], [l, v0], [l, v0 + y1 - y0], [0, v0 + y1 - y0]], cl, e); }
  top(x0, z0, x1, z1, y, cl, e) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], cl, e); }
  box(x0, y0, z0, x1, y1, z1, cl, e, bottom = false) {
    this.wall(x0, z1, x1, z1, y0, y1, cl, e); this.wall(x1, z1, x1, z0, y0, y1, cl, e); this.wall(x1, z0, x0, z0, y0, y1, cl, e); this.wall(x0, z0, x0, z1, y0, y1, cl, e); this.top(x0, z0, x1, z1, y1, cl, e);
    if (bottom) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], cl, e);
  }
  cbox(x, y, z, w, h, d, cl, e) { this.box(x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2, cl, e, true); }
  // Sólido de revolução em torno de Y: prof = [[r,y],...]
  lathe(x, z, prof, seg, cl, e, star = 0) {
    const base = [];
    for (let k = 0; k < prof.length; k++) { const [r, y] = prof[k], a = prof[Math.max(0, k - 1)], b = prof[Math.min(prof.length - 1, k + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1, c = prof[k][2] ? col(prof[k][2]) : cl; base.push(this.count);
      for (let j = 0; j <= seg; j++) { const t = j / seg * Math.PI * 2, s = star ? 1 - star * (j % 2) : 1, cx = Math.cos(t), cz = Math.sin(t); this.vert(x + cx * r * s, y, z + cz * r * s, cx * dy / l, -dr / l, cz * dy / l, j / seg, y, c, e); } }
    for (let k = 0; k < prof.length - 1; k++) for (let j = 0; j < seg; j++) { const a = base[k] + j, b = a + 1, c = base[k + 1] + j, d = c + 1; this.i.push(a, c, b, b, c, d); }
  }
  sphere(x, y, z, rx, ry, rz, cl, e, ws = 10, hs = 7) {
    const b = this.count; for (let i = 0; i <= hs; i++) { const v = i / hs * Math.PI; for (let j = 0; j <= ws; j++) { const u = j / ws * Math.PI * 2, nx = Math.sin(v) * Math.cos(u), ny = Math.cos(v), nz = Math.sin(v) * Math.sin(u); const q = nor(nx / rx, ny / ry, nz / rz); this.vert(x + nx * rx, y + ny * ry, z + nz * rz, q[0], q[1], q[2], j / ws, i / hs, cl, e); } }
    for (let i = 0; i < hs; i++) for (let j = 0; j < ws; j++) { const a = b + i * (ws + 1) + j, c = a + ws + 1; this.i.push(a, a + 1, c, a + 1, c + 1, c); }
  }
  // Tubo ao longo de pontos com raios
  tube(pts, rad, seg, cl, e) {
    const base = [];
    pts.forEach((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)]; const t = nor(b[0] - a[0], b[1] - a[1], b[2] - a[2]), up = Math.abs(t[1]) > 0.92 ? X : Y, v = vez(up, t), s = nor(v[0], v[1], v[2]), b2 = vez(t, s); const r = Array.isArray(rad) ? rad[k] : rad; base.push(this.count);
      for (let j = 0; j <= seg; j++) { const q = j / seg * Math.PI * 2, c = Math.cos(q), d = Math.sin(q), nx = s[0] * c + b2[0] * d, ny = s[1] * c + b2[1] * d, nz = s[2] * c + b2[2] * d; this.vert(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r, nx, ny, nz, j / seg, k, typeof cl === 'function' ? cl(k) : cl, e); } });
    for (let k = 0; k < pts.length - 1; k++) for (let j = 0; j < seg; j++) { const a = base[k] + j, b = a + 1, c = base[k + 1] + j, d = c + 1; this.i.push(a, b, c, b, d, c); }
  }
}
