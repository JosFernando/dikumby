// Construtor de geometria com atributos extra por vértice.
import * as THREE from 'three';
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color();
const cc = new Map();
export const col = h => { if (Array.isArray(h)) return h; let c = cc.get(h); if (!c) { _c.set(h); c = [_c.r, _c.g, _c.b]; cc.set(h, c); } return c; };
export const shade = (h, k) => col(h).map(v => v * k);
// Altura somada a tudo o que se constrói: os quarteirões escrevem-se como se a rua estivesse a zero (ver City.comNivel)
export const nivel = { y: 0 };

export class GB {
  constructor(name = null, size = 4) { this.name = name; this.size = size; this.cat = null; this.p = []; this.n = []; this.u = []; this.c = []; this.e = []; this.i = []; this.m = null; }
  get count() { return this.p.length / 3; }
  vert(x, y, z, nx, ny, nz, u, v, c, e) {
    if (this.m) { _v.set(x, y, z).applyMatrix4(this.m); _n.set(nx, ny, nz).transformDirection(this.m); x = _v.x; y = _v.y; z = _v.z; nx = _n.x; ny = _n.y; nz = _n.z; }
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
    const b = this.count; for (let i = 0; i <= hs; i++) { const v = i / hs * Math.PI; for (let j = 0; j <= ws; j++) { const u = j / ws * Math.PI * 2, nx = Math.sin(v) * Math.cos(u), ny = Math.cos(v), nz = Math.sin(v) * Math.sin(u); _n.set(nx / rx, ny / ry, nz / rz).normalize(); this.vert(x + nx * rx, y + ny * ry, z + nz * rz, _n.x, _n.y, _n.z, j / ws, i / hs, cl, e); } }
    for (let i = 0; i < hs; i++) for (let j = 0; j < ws; j++) { const a = b + i * (ws + 1) + j, c = a + ws + 1; this.i.push(a, a + 1, c, a + 1, c + 1, c); }
  }
  // Tubo ao longo de pontos com raios
  tube(pts, rad, seg, cl, e) {
    const base = [], up = new THREE.Vector3(), t = new THREE.Vector3(), s = new THREE.Vector3(), b2 = new THREE.Vector3();
    pts.forEach((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)]; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); up.set(0, 1, 0); if (Math.abs(t.y) > 0.92) up.set(1, 0, 0); s.crossVectors(up, t).normalize(); b2.crossVectors(t, s); const r = Array.isArray(rad) ? rad[k] : rad; base.push(this.count);
      for (let j = 0; j <= seg; j++) { const q = j / seg * Math.PI * 2, c = Math.cos(q), d = Math.sin(q), nx = s.x * c + b2.x * d, ny = s.y * c + b2.y * d, nz = s.z * c + b2.z * d; this.vert(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r, nx, ny, nz, j / seg, k, typeof cl === 'function' ? cl(k) : cl, e); } });
    for (let k = 0; k < pts.length - 1; k++) for (let j = 0; j < seg; j++) { const a = base[k] + j, b = a + 1, c = base[k + 1] + j, d = c + 1; this.i.push(a, b, c, b, d, c); }
  }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.name) g.setAttribute(this.name, new THREE.Float32BufferAttribute(this.e, this.size)); g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

// O mesmo construtor para a cidade: escreve logo em memória compacta (36 bytes por vértice em vez de 60)
// e larga-a depois de a placa gráfica ter a sua cópia. Só serve para malhas paradas.
const VAZIO = new Uint8Array(0), half = THREE.DataUtils.toHalfFloat, larga = a => a.onUpload(function () { this.array = VAZIO; });
const cresce = (A, T, n) => { const B = new T(n); B.set(A); return B; }, tom = v => v >= 1 ? 255 : v * 255 + 0.5;
export class GC extends GB {
  constructor(name = null, size = 4) { super(name, size); this.k = 0; this.cap = 0; this.P = new Float32Array(0); this.V = new Float32Array(0); this.O = new Int8Array(0); this.C = new Uint8Array(0); this.E = new Uint16Array(0); this._e = null; this._h = [0, 0, 0, 0]; }
  get count() { return this.k; }
  vert(x, y, z, nx, ny, nz, u, v, c, e) {
    const M = this.m; if (M) { const m = M.elements, X = x, Y = y, Z = z, p = nx, q = ny, r = nz; x = m[0] * X + m[4] * Y + m[8] * Z + m[12]; y = m[1] * X + m[5] * Y + m[9] * Z + m[13]; z = m[2] * X + m[6] * Y + m[10] * Z + m[14]; nx = m[0] * p + m[4] * q + m[8] * r; ny = m[1] * p + m[5] * q + m[9] * r; nz = m[2] * p + m[6] * q + m[10] * r; }
    const k = this.k++; if (k >= this.cap) this.abre(k + 1);
    const a = k * 3, b = k * 4, l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1), P = this.P, O = this.O, C = this.C; P[a] = x; P[a + 1] = y + nivel.y; P[a + 2] = z; this.V[k * 2] = u; this.V[k * 2 + 1] = v; O[b] = Math.round(nx * l); O[b + 1] = Math.round(ny * l); O[b + 2] = Math.round(nz * l);
    C[b] = tom(c[0]); C[b + 1] = tom(c[1]); C[b + 2] = tom(c[2]); C[b + 3] = 255;
    if (this.name) { const h = this.meios(e), E = this.E; E[b] = h[0]; E[b + 1] = h[1]; E[b + 2] = h[2]; E[b + 3] = h[3]; }
    return k;
  }
  abre(q) { let n = Math.max(256, this.cap * 2); while (n < q) n *= 2; this.cap = n; this.P = cresce(this.P, Float32Array, n * 3); this.V = cresce(this.V, Float32Array, n * 2); this.O = cresce(this.O, Int8Array, n * 4); this.C = cresce(this.C, Uint8Array, n * 4); if (this.name) this.E = cresce(this.E, Uint16Array, n * 4); }
  meios(e) { const h = this._h; if (e !== this._e || !e) { this._e = e; for (let q = 0; q < 4; q++) h[q] = e ? half(e[q] || 0) : 0; } return h; }
  // Quatro vértices de uma vez (é quase tudo o que a cidade tem): normal, cor e estilo calculados uma só vez
  quad(a, b, c, d, n, uv, cl, e) {
    const k = this.k; if (k + 4 > this.cap) this.abre(k + 4); this.k = k + 4; const M = this.m, m = M && M.elements, P = this.P, V = this.V, O = this.O, C = this.C, E = this.name && this.E, h = E && this.meios(e), Y0 = nivel.y; let nx = n[0], ny = n[1], nz = n[2];
    if (m) { const p = nx, q = ny, r = nz; nx = m[0] * p + m[4] * q + m[8] * r; ny = m[1] * p + m[5] * q + m[9] * r; nz = m[2] * p + m[6] * q + m[10] * r; }
    const l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1), ox = Math.round(nx * l), oy = Math.round(ny * l), oz = Math.round(nz * l), r0 = tom(cl[0]), g0 = tom(cl[1]), b0 = tom(cl[2]);
    for (let q = 0; q < 4; q++) {
      const p = q === 0 ? a : q === 1 ? b : q === 2 ? c : d, x = p[0], y = p[1], z = p[2], j = k + q, i = j * 3, o = j * 4, w = uv[q];
      if (m) { P[i] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13] + Y0; P[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; } else { P[i] = x; P[i + 1] = y + Y0; P[i + 2] = z; }
      V[j * 2] = w[0]; V[j * 2 + 1] = w[1]; O[o] = ox; O[o + 1] = oy; O[o + 2] = oz; C[o] = r0; C[o + 1] = g0; C[o + 2] = b0; C[o + 3] = 255; if (E) { E[o] = h[0]; E[o + 1] = h[1]; E[o + 2] = h[2]; E[o + 3] = h[3]; }
    } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  build() {
    const n = this.k, g = new THREE.BufferGeometry(), I = (a, s, norm) => new THREE.InterleavedBufferAttribute(larga(new THREE.InterleavedBuffer(a, 4)), s, 0, norm);
    const P = new THREE.BufferAttribute(this.P.slice(0, n * 3), 3); g.setAttribute('position', P); g.setAttribute('normal', I(this.O.slice(0, n * 4), 3, true)); g.setAttribute('uv', larga(new THREE.BufferAttribute(this.V.slice(0, n * 2), 2))); g.setAttribute('color', I(this.C.slice(0, n * 4), 3, true));
    if (this.name) g.setAttribute(this.name, larga(new THREE.Float16BufferAttribute(this.E.slice(0, n * 4), 4))); g.setIndex(larga(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i), 1))); g.computeBoundingSphere(); g.computeBoundingBox(); larga(P); this.P = this.V = this.O = this.C = this.E = null; this.i = []; return g;
  }
}
