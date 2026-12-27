// Construções que se montam e desmontam: bancas de campanha, palco, ecrã grande e papelinhos.
// Só existem no mundo (malha e colisores) enquanto estão à vista; mostra(false) tira-as sem as deitar fora.
import * as THREE from 'three';
import { R, G } from '../physics.js';
import { GB, col, shade } from '../geo.js';
import { anuncio, simbolo } from '../anuncios.js';
import { LISTAS } from './partidos.js';
const { sin, cos, PI, random, floor, min, max } = Math;
const SERIF = '"Lilita One","Arial Black",Impact,sans-serif', UI = '"Saira Condensed","Arial Narrow",Arial,sans-serif';

export class Montagem {
  constructor(g, x, y, z, yaw = 0) { this.g = g; this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.C = cos(yaw); this.S = sin(yaw); this.grupo = new THREE.Group(); this.grupo.position.set(x, y, z); this.grupo.rotation.y = yaw; this.a = new GB(); this.n = new GB(); this.b = new GB(); this.sol = []; this.cols = []; this.lixo = []; this.on = false; }
  // Local -> mundo
  p(x, z) { return [this.x + this.C * x + this.S * z, this.z - this.S * x + this.C * z]; }
  mundo(x, y, z) { const q = this.p(x, z); return new THREE.Vector3(q[0], this.y + y, q[1]); }
  caixa(x, y, z, w, h, d, cor, { yaw = 0, solido = false, neon = 0 } = {}) { const b = neon ? this.n : this.a, c = (Array.isArray(cor) ? cor : col(cor)).map(v => v * (neon || 1)); if (yaw) { b.m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z); b.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, c, null, true); b.m = null; } else b.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, c, null, true); if (solido) this.solido(x, y, z, w, h, d); }
  tubo(P, r, cor, l = 6) { this.a.tube(P, r, l, Array.isArray(cor) ? cor : col(cor)); }
  solido(x, y, z, w, h, d) { this.sol.push([x, y + h / 2, z, w / 2, h / 2, d / 2]); }
  // Cartaz do atlas dos anúncios, centrado em (x, y, z), virado para yaw
  cartaz(nome, x, y, z, w, h, yaw = 0) { const [u0, v0, u1, v1] = anuncio(nome), a = cos(yaw) * w / 2, d = -sin(yaw) * w / 2; this.b.quad([x - a, y - h / 2, z - d], [x + a, y - h / 2, z + d], [x + a, y + h / 2, z + d], [x - a, y + h / 2, z - d], [sin(yaw), 0, cos(yaw)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [1, 1, 1]); }
  // Tela pintada: desenha(ctx, w, h). Devolve a malha, com pinta(f) para a voltar a pintar
  quadro(x, y, z, yaw, w, h, desenha, { brilho = 0, px = 128 } = {}) { const c = document.createElement('canvas'); c.width = Math.round(px * w); c.height = Math.round(px * h); desenha(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.g.M.quadro(t, brilho)); m.position.set(x, y, z); m.rotation.y = yaw; this.grupo.add(m); this.lixo.push(t, m.geometry, m.material); return Object.assign(m, { pinta: f => { f(c.getContext('2d'), c.width, c.height); t.needsUpdate = true; } }); }
  acaba() { const M = this.g.M; for (const [b, mat, s] of [[this.a, M.prop, true], [this.n, M.neon, false], [this.b, M.board, false]]) if (b.count) { const m = new THREE.Mesh(b.build(), mat); m.castShadow = s; m.receiveShadow = s; this.grupo.add(m); this.lixo.push(m.geometry); } this.a = this.n = this.b = null; return this; }
  mostra(on) {
    if (on === this.on) return; this.on = on; const g = this.g, W = g.phys.world; if (on) { g.scene.add(this.grupo); const s = sin(this.yaw / 2), c = cos(this.yaw / 2); for (const [x, y, z, a, b, d] of this.sol) { const q = this.p(x, z), k = W.createCollider(R.ColliderDesc.cuboid(a, b, d).setTranslation(q[0], this.y + y, q[1]).setRotation({ x: 0, y: s, z: 0, w: c }).setCollisionGroups(G.STATIC).setFriction(0.8)); g.city.tags?.set(k.handle, 'pave'); this.cols.push(k); } }
    else { this.grupo.removeFromParent(); for (const k of this.cols) { g.city.tags?.delete(k.handle); W.removeCollider(k, false); } this.cols = []; }
  }
  tira() { this.mostra(false); for (const o of this.lixo) o.dispose?.(); this.lixo = []; }
}

// ---------- Banca de campanha: tenda de quatro águas, mesa com panfletos, bandeiras e a cara da lista ----------
export function banca(g, id, x, y, z, yaw) {
  const L = LISTAS[id], M = new Montagem(g, x, y, z, yaw), c1 = col(L.cor), c2 = col(L.cor2), W = 2.7, D = 2.1, H = 2.25;
  for (const a of [-1, 1]) for (const d of [-1, 1]) { M.tubo([[a * W / 2, 0, d * D / 2], [a * W / 2, H, d * D / 2]], 0.028, '#d5d8da'); M.solido(a * W / 2, 0, d * D / 2, 0.08, H, 0.08); M.caixa(a * W / 2, 0, d * D / 2, 0.2, 0.05, 0.2, '#3a3d40'); }
  // Tecto em pirâmide, com aba recortada às duas cores
  const w = W / 2 + 0.12, d = D / 2 + 0.12, T = [0, H + 0.85, 0], K = [[-w, H, -d], [w, H, -d], [w, H, d], [-w, H, d]]; for (let i = 0; i < 4; i++) { const A = K[i], B = K[(i + 1) % 4], n = [(A[0] + B[0]) / 2, 0.9, (A[2] + B[2]) / 2], l = Math.hypot(...n), N = n.map(v => v / l), cor = i % 2 ? c1 : shade(L.cor, 0.86); M.a.quad(B, A, T, T, N, [[0, 0], [1, 0], [0.5, 1], [0.5, 1]], cor); M.a.quad(A, B, T, T, N.map(v => -v), [[0, 0], [1, 0], [0.5, 1], [0.5, 1]], cor.map(v => v * 0.5)); for (let k = 0; k < 8; k++) { const f = (a, b, t) => a + (b - a) * t, P = t => [f(A[0], B[0], t), H, f(A[2], B[2], t)], p = P(k / 8), q = P((k + 1) / 8), m = P((k + 0.5) / 8), o = [N[0], 0, N[2]], cc = k % 2 ? c2 : c1; M.a.quad([q[0], H - 0.2, q[2]], [p[0], H - 0.2, p[2]], p, q, o, [[0, 0], [1, 0], [1, 1], [0, 1]], cc); M.a.quad([p[0], H - 0.2, p[2]], [q[0], H - 0.2, q[2]], q, p, o.map(v => -v), [[0, 0], [1, 0], [1, 1], [0, 1]], cc.map(v => v * 0.55)); void m; } }
  // Mesa virada para a rua (+z), com toalha, montes de panfletos, autocolantes e a caixa das t-shirts
  M.caixa(0, 0.74, 0.55, 1.9, 0.04, 0.68, '#efe9da'); M.caixa(0, 0.12, 0.885, 1.9, 0.63, 0.015, L.cor); for (const a of [-1, 1]) { M.caixa(a * 0.945, 0.12, 0.55, 0.015, 0.63, 0.66, shade(L.cor, 0.8)); M.caixa(a * 0.88, 0, 0.3, 0.04, 0.74, 0.04, '#6b6f73'); } M.solido(0, 0, 0.55, 1.9, 0.78, 0.68); M.quadro(0, 0.44, 0.9, 0, 0.56, 0.56, (c, q, h) => { c.fillStyle = L.cor; c.fillRect(0, 0, q, h); simbolo(c, id, q * 0.12, h * 0.12, q * 0.76); }, { px: 230 });
  for (const [a, h] of [[-0.6, 0.09], [-0.36, 0.05], [-0.12, 0.12]]) { M.caixa(a, 0.78, 0.6, 0.16, h, 0.22, '#f6f3ea'); M.caixa(a, 0.78 + h, 0.6, 0.15, 0.004, 0.21, L.cor); } M.caixa(0.5, 0.78, 0.52, 0.42, 0.24, 0.34, '#b98a54'); for (let k = 0; k < 3; k++) M.caixa(0.4 + k * 0.1, 0.98, 0.52, 0.08, 0.09, 0.26, k % 2 ? L.cor2 : L.cor);
  for (const a of [-1, 1]) M.cartaz(L.anuncio, a * 0.74, 1.42, -D / 2 + 0.05, 0.86, 1.29); M.caixa(0, 0.72, -D / 2 + 0.01, 2.5, 1.4, 0.03, '#e9e4d6'); M.solido(0, 0.3, -D / 2, 2.5, 1.9, 0.08);
  // Bandeiras de pé, uma de cada lado
  for (const a of [-1, 1]) { const X = a * (W / 2 + 0.62), Z = D / 2 + 0.25; M.tubo([[X, 0, Z], [X, 2.9, Z], [X + a * 0.12, 3.05, Z], [X + a * 0.42, 3.05, Z]], 0.016, '#e8eaec', 5); M.caixa(X, 0, Z, 0.42, 0.05, 0.42, '#3a3d40'); M.solido(X, 0, Z, 0.12, 2.4, 0.12); const m = M.quadro(X + a * 0.27, 1.95, Z, 0, 0.5, 2.1, (c, q, h) => { c.fillStyle = L.cor; c.fillRect(0, 0, q, h); c.fillStyle = L.cor2; c.fillRect(0, h * 0.9, q, h * 0.1); simbolo(c, id, q * 0.12, h * 0.05, q * 0.76); c.save(); c.translate(q / 2, h * 0.6); c.rotate(-PI / 2); c.fillStyle = L.cor2 === '#ffffff' ? '#fff' : L.cor2; c.font = `400 ${q * 0.46}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`LISTA ${L.num}`, 0, 0, h * 0.5); c.restore(); }, { px: 120 }); m.material.side = THREE.DoubleSide; }
  return Object.assign(M.acaba(), { id });
}

// ---------- Palco: estrado, escada, fundo, colunas de som e projectores. frente = +z ----------
export function palco(g, x, y, z, yaw, { w = 7, d = 3.4, h = 0.85, cor = '#1f2a33', fundo, brilho = 0, pulpitos = [0], larg = 5.6, alt = 2.7, cores = [] } = {}) {
  const M = new Montagem(g, x, y, z, yaw), pau = '#6a4a30'; M.w = w; M.d = d; M.h = h; M.caixa(0, 0, 0, w, h - 0.06, d, cor); M.caixa(0, h - 0.06, 0, w + 0.06, 0.06, d + 0.06, pau); for (let k = 1; k < 7; k++) M.caixa(-w / 2 + k * w / 7, h - 0.001, 0, 0.012, 0.003, d, '#4a3220'); M.solido(0, 0, 0, w, h, d); for (let k = 0; k < 3; k++) { const q = h * (3 - k) / 4; M.caixa(w / 2 + 0.17 + k * 0.32, 0, -d / 2 + 0.7, 0.34, q, 1.1, pau); M.solido(w / 2 + 0.17 + k * 0.32, 0, -d / 2 + 0.7, 0.34, q, 1.1); }
  // Treliça e projectores
  for (const a of [-1, 1]) { const X = a * (w / 2 - 0.22), Z = -d / 2 + 0.25; for (const [p, q] of [[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]]) M.tubo([[X + p, h, Z + q], [X + p, h + 3.5, Z + q]], 0.018, '#b9bdc0', 5); for (let k = 0; k < 7; k++) M.tubo([[X - 0.1, h + k * 0.5, Z + 0.1], [X + 0.1, h + 0.25 + k * 0.5, Z + 0.1], [X - 0.1, h + 0.5 + k * 0.5, Z + 0.1]], 0.01, '#9a9ea1', 4); M.solido(X, h, Z, 0.26, 3.5, 0.26); } { const Z = -d / 2 + 0.25; for (const q of [-0.1, 0.1]) M.tubo([[-w / 2 + 0.1, h + 3.45, Z + q], [w / 2 - 0.1, h + 3.45, Z + q]], 0.02, '#b9bdc0', 5); for (let k = 0; k < 6; k++) { const X = -w / 2 + 0.9 + k * (w - 1.8) / 5; M.tubo([[X, h + 3.42, Z + 0.1], [X, h + 3.2, Z + 0.24]], 0.02, '#17191c', 5); M.caixa(X, h + 3.06, Z + 0.28, 0.2, 0.2, 0.24, '#17191c'); M.caixa(X, h + 3.08, Z + 0.405, 0.16, 0.16, 0.01, cores[k % (cores.length || 1)] || '#fff1d0', { neon: 2.6 }); } }
  M.tela = M.quadro(0, h + 0.35 + alt / 2, -d / 2 + 0.42, 0, larg, alt, fundo || ((c, q, r) => { c.fillStyle = cor; c.fillRect(0, 0, q, r); }), { brilho, px: 118 }); M.caixa(0, h + 0.3, -d / 2 + 0.36, larg + 0.14, alt + 0.1, 0.06, '#111417');
  // Púlpitos com microfone de pescoço
  M.pulp = pulpitos.map((X, i) => { const Z = d / 2 - 1.05, c = Array.isArray(X) ? X[1] : '#7a5636', n = Array.isArray(X) ? X[2] : ''; X = Array.isArray(X) ? X[0] : X; M.caixa(X, h, Z, 0.56, 1.0, 0.36, c); M.caixa(X, h + 1.0, Z, 0.64, 0.04, 0.44, '#2a1f16'); M.solido(X, h, Z, 0.6, 1.04, 0.4); M.tubo([[X + 0.12, h + 1.04, Z + 0.1], [X + 0.12, h + 1.2, Z + 0.1], [X + 0.05, h + 1.3, Z - 0.02]], 0.007, '#1a1c1e', 5); M.a.sphere(X + 0.04, h + 1.305, Z - 0.035, 0.022, 0.022, 0.026, col('#1a1c1e'), null, 7, 5); if (n) M.quadro(X, h + 0.55, Z + 0.185, 0, 0.42, 0.5, (k, q, r) => { k.fillStyle = c; k.fillRect(0, 0, q, r); k.fillStyle = '#fff'; k.font = `400 ${r * 0.8}px ${SERIF}`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(n, q / 2, r * 0.54); }, { px: 160 }); return { x: X, z: Z - 0.5, i }; });
  // Duas torres de som, no chão, à frente do palco
  M.som = []; for (const a of [-1, 1]) { const X = a * (w / 2 + 0.55), Z = d / 2 - 0.3; for (let k = 0; k < 2; k++) { M.caixa(X, k * 0.92, Z, 0.72, 0.9, 0.6, '#15171a'); for (const [q, r] of [[0.32, 0.24], [0.7, 0.13]]) { M.a.m = new THREE.Matrix4().makeRotationX(PI / 2).setPosition(X, k * 0.92 + q, Z + 0.3); M.a.lathe(0, 0, [[0.001, 0.012], [r * 0.4, 0.002], [r, 0.02], [r + 0.02, 0.001]], 14, col('#34383c')); M.a.m = null; } } M.solido(X, 0, Z, 0.72, 1.84, 0.6); M.som.push(M.mundo(X, 1.3, Z)); }
  return M.acaba();
}
// Fundo do comício de uma lista
export function fundoLista(id) { const L = LISTAS[id]; return (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, L.cor); g.addColorStop(1, shadeHex(L.cor, 0.62)); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalAlpha = 0.1; c.fillStyle = L.cor2; for (let k = 0; k < 9; k++) { c.beginPath(); c.moveTo(w * 0.24, h * 0.5); const a = k * 0.7; c.lineTo(w * 0.24 + cos(a) * w, h * 0.5 + sin(a) * w); c.lineTo(w * 0.24 + cos(a + 0.3) * w, h * 0.5 + sin(a + 0.3) * w); c.fill(); } c.globalAlpha = 1; simbolo(c, id, h * 0.13, h * 0.13, h * 0.74); c.fillStyle = L.cor2; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const X = h * 1.02, T = (t, y, s, f = SERIF) => { let k = s; do { c.font = `${f === SERIF ? 400 : 700} ${k}px ${f}`; k--; } while (c.measureText(t).width > w - X - h * 0.12 && k > 9); c.fillText(t, X, y); }; T(L.nome.toUpperCase(), h * 0.38, h * 0.24); T(L.lema, h * 0.6, h * 0.14, UI); T(`Lista ${L.num} · ${L.quem}`, h * 0.82, h * 0.13, UI); }; }
export const shadeHex = (h, k) => '#' + [1, 3, 5].map(i => Math.round(min(255, parseInt(h.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');

// ---------- Papelinhos ----------
const CP = ['#f2a51f', '#36c5d8', '#d9531e', '#f7f1e3', '#2fae5b'];
export class Papelinhos {
  constructor(g) { this.g = g; this.L = []; this.t = 0; this.o = new THREE.Object3D(); }
  // Chuva de papéis sobre um disco de raio r durante seg segundos
  chove(x, y, z, r, seg = 12, cores = CP) { this.para(); const N = 34; this.x = x; this.y = y; this.z = z; this.r = r; this.t = seg; this.cores = cores; for (const c of cores) { const b = new GB(); b.cbox(0, 0, 0, 0.1, 0.004, 0.065, col(c)); const m = new THREE.InstancedMesh(b.build(), this.g.M.prop, N); m.frustumCulled = false; m.q = Array.from({ length: N }, () => this.novo({}, true)); this.g.scene.add(m); this.L.push(m); } }
  novo(q, ja) { const a = random() * 6.283, r = this.r * Math.sqrt(random()); q.x = this.x + sin(a) * r; q.z = this.z + cos(a) * r; q.y = this.y + 5 + random() * (ja ? 7 : 2); q.v = 0.9 + random() * 0.8; q.a = random() * 6; q.b = random() * 6; q.w = 2 + random() * 5; q.chao = 0; return q; }
  update(dt) { if (!this.L.length) return; this.t -= dt; const o = this.o, y0 = this.y + 0.02; let vivos = 0; for (const m of this.L) { m.q.forEach((q, i) => { if (q.y > y0) { q.y = max(y0, q.y - q.v * dt); q.a += q.w * dt; q.b += q.w * 0.7 * dt; q.x += sin(q.a) * 0.5 * dt; q.z += cos(q.b) * 0.5 * dt; o.rotation.set(q.a, q.b, 0); vivos++; } else { q.chao += dt; o.rotation.set(0, q.b, 0); if (q.chao > 2.5 && this.t > 0) this.novo(q); if (this.t > 0) vivos++; } o.position.set(q.x, q.y, q.z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; } if (this.t < -20 || !vivos && this.t < -12) this.para(); }
  para() { for (const m of this.L) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } this.L = []; }
}

