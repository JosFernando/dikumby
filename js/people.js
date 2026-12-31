// Pessoas: figuras digitalizadas (Microsoft Rocketbox, licença MIT) com 17 ossos,
// roupa tingida no shader, panos e lenços gerados aqui, animação procedural e ragdoll com juntas.
import * as THREE from 'three';
import { GB, col } from './geo.js';
import { clamp, lerp, rng } from './util.js';
import { ficheiro, folha as abreFolha, imagem, leve } from './ficheiros.js';
import { carregaPecas, temFino, temPerto, trazFino, trazPerto } from './perfil/pecas.js';
import { juntasDe } from './perfil/monta.js';
import { veste, troca, costuraDe, chegouFino, chegouPerto } from './perfil/malha.js';
import { tinta, usaPano } from './perfil/tinta.js';
import { le, escreve, acerta, MODELOS, CABELO } from './perfil/aspecto.js';
import { povo, escolhe, soNovas } from './perfil/povo.js';
import { trocaAntigas } from './perfil/antigas.js';

const N = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'];
const PAR = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
const I = Object.fromEntries(N.map((n, i) => [n, i]));
export { I as OSSOS, N as NOMES_OSSOS, PAR };

// t: pares [cima, baixo] de cores para tingir a roupa (null mantém a original); pano: padrão usado na saia e no lenço
const V = ['#e9e4d8', '#c8391f', '#e0a530', '#2f7f86', '#3d7a4b', '#1d1f26', '#6f97b8', '#d98b86', '#5b3f8a', '#d9d2bd'];
export const LOOKS = {
  kiala: { t: [['#d9531e', '#27405a'], ['#e0a530', '#27405a'], ['#2f7f86', '#27405a'], ['#e9e4d8', '#3a2f26'], ['#c8391f', '#1d1f26'], ['#5b3f8a', '#27405a']] }, beto: { t: [['#2c5d73', '#2c5d73']] }, policia: { t: [['#1b3164', '#141f3f']] },
  cobrador: { of: 'p2', t: [['#e0a530', null]], cap: '#1c4f9c' }, kupapata: { of: 'p8', t: [['#c8391f', null]], cap: '#e0a530', helmet: true },
  zunga1: { t: [['#e9e4d8', null], ['#e0a530', null], ['#c8391f', null]], skirt: 0.62, scarf: true, panos: [0, 3, 6], bag: ['fruta', 'banana', 'pao'] },
  zunga2: { t: [[null, null], ['#2f7f86', null], ['#e9e4d8', null]], skirt: 0.5, scarf: true, panos: [1, 2, 7], bag: ['agua', 'ginguba', 'peixe'] },
  zunga3: { t: [[null, null], ['#d98b86', null], ['#f0c84a', null]], skirt: 0.58, scarf: true, baby: true, panos: [4, 5, 0], bag: ['banana', 'roupa', 'fruta'] },
  mama1: { of: 'zunga1', t: [['#c8391f', null], ['#2f7f86', null]], skirt: 0.6, scarf: true, panos: [2, 7, 5] }, mama2: { of: 'zunga3', t: [['#e9e4d8', null], ['#5b3f8a', null]], skirt: 0.62, scarf: true, panos: [6, 1, 3] },
};
{ const r = rng(77); for (let k = 0; k < 14; k++) { const o = LOOKS['p' + k] = { t: [[null, null]] }; for (let j = 0; j < 2; j++) o.t.push([r.pick(V), r.chance(0.4) ? r.pick(['#27303a', '#6b5a44', '#8a8372', '#1d1d20']) : null]); if (k === 10) o.t = [['#b8261c', '#17181c'], ['#e0a530', '#2f6f43'], [null, null]]; if (k === 13) { o.t = [[null, null], ['#c8391f', null], ['#2f7f86', null]]; o.panos = [1, 4, 7]; o.dress = 1; } if (k === 1) o.panos = [2, 5], o.skirt = 0.44; if (k === 4 || k === 8) o.cap = r.pick(V); } }

povo(LOOKS); // mais setenta e tal pessoas, feitas com as peças do guarda-roupa
// Quem está no menu antes de haver perfil
LOOKS.base = { a: acerta({ ...le(MODELOS[0][2]), cabelo: CABELO.findIndex(c => c.id === 'afro'), cimaC: 9, baixoC: 33 }), t: [[null, null]], perto: 1 };

let DATA = null, MED = {}, PANO = null, LIB = null, COMO = null; const ESPERA = new Set(), pausa = ms => new Promise(r => setTimeout(r, ms));
// O que faz falta para abrir: as peças do guarda-roupa, os panos e as juntas das figuras antigas (a malha e as folhas
// destas pedem-se depois, uma a uma: ver traz)
export async function loadPeople(renderer, M, Q, tick) {
  LIB = M; COMO = { base: leve(Q) ? 'assets/m/' : 'assets/gente/', nor: Q.normals, fino: !leve(Q), aberto: false, poupa: leve(Q) && !window.__leve, novas: !window.__leve }; if (COMO.novas) { trocaAntigas(LOOKS); soNovas(); }
  const [meta, im] = await Promise.all([COMO.novas ? { F: {}, M: {} } : ficheiro('assets/b/gente.json', 'json'), imagem('assets/panos.webp'), carregaPecas(renderer, Q, tick, () => primeiras(Q.peds > 14 ? 14 : 6))]); DATA = meta.F; MED = meta.M; for (const n in DATA) Object.assign(DATA[n], { ok: false, falhou: false, vem: null, b: null, ab: [], map: null, nor: null });
  const c = document.createElement('canvas'); c.width = 256; c.height = 2048; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); PANO = new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, 256, 2048).data.buffer), 256, 256, 8); PANO.colorSpace = THREE.SRGBColorSpace; PANO.wrapS = PANO.wrapT = THREE.RepeatWrapping; PANO.minFilter = THREE.LinearMipmapLinearFilter; PANO.magFilter = THREE.LinearFilter; PANO.generateMipmaps = true; PANO.anisotropy = 4; PANO.needsUpdate = true; usaPano(PANO);
  if (window.__leve || window.__tudo) { await Promise.all([...Object.keys(DATA).map(traz), dePerto(), COMO.fino && trazFino()]); } else dePerto(); // ensaios: tudo cá antes de começar
  // Sem costureiro, as primeiras fazem-se já aqui
  for (let k = 0; costura.modo === 'casa' && costura.fila.size; k++) { costura.adianta(40); await tick?.(Math.min(0.99, 0.85 + k * 0.01)); }
}
// Chegou o que é de perto: quem já estava feito com as peças de longe refaz-se por trás, sem sair do sítio (a chave leva um ~)
async function dePerto() { if (temPerto()) return; if (!await trazPerto()) { if (!COMO.vezes || COMO.vezes < 5) { COMO.vezes = (COMO.vezes || 0) + 1; setTimeout(dePerto, 4000); } return; } chegouPerto(); for (const [id, o] of LONGES) if (geos[id]) costura.pede(id + '~', { ...o, nv: 1, troca: id }, 50); LONGES.clear(); }
// Algumas pessoas prontas para a primeira rua: encomendam-se assim que há peças, e fazem-se noutro fio enquanto a cidade se levanta
function primeiras(n) { for (let k = 0; k < n; k++) { const p = escolhe({ x: -356, z: 8, hora: 17 }); if (p?.novo) pede(p.look, 99); } }
// ---------- Figuras antigas: a malha e as folhas de cada uma vêm quando alguém precisa delas ----------
export function traz(n) {
  const D = DATA?.[n]; if (!D || D.ok) return Promise.resolve(!!D); const folha = (u, srgb) => abreFolha(COMO.base + u, { srgb, mini: srgb ? 128 : 0 });
  return D.vem ||= (async () => { try { [D.b, D.map, D.nor] = await Promise.all([ficheiro('assets/b/' + n + '.bin'), folha(n + '.webp', true), COMO.nor || n === 'kiala' ? folha(n + '_n.webp', false) : null]); D.ok = true; } catch { D.vem = null; D.falhou = true; return false; } for (const q of [...ESPERA]) if (q.n === n) { ESPERA.delete(q); q.f(); } return true; })();
}
// No computador elas só chegam com o menu aberto: o programa gráfico delas fica feito com os outros, numa pessoa que nunca aparece
export function amostra() {
  if (COMO.novas) return null; const f = srgb => { const c = document.createElement('canvas'); c.width = c.height = 4; const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 2; return t; }, m = new THREE.SkinnedMesh(new THREE.BufferGeometry(), LIB.person({ map: f(true), nor: COMO.nor ? f(false) : null, pano: PANO, top: null, bot: null, lum: [1, 1], waist: 1, k: 0, acc: '#ffffff', dress: 0 })); m.receiveShadow = true; return m;
}
// Com o menu já aberto: o corpo de perto de quem joga (só no computador), quem já faz falta, e depois as outras, sem pressa. A Kiala antiga só vem se alguém a usar
const ORDEM = ['policia', 'p2', 'zunga1', 'zunga3', 'p8', 'zunga2', 'beto', 'p0', 'p1', 'p4', 'p9', 'p12', 'p13', 'p3', 'p5', 'p6', 'p7', 'p10', 'p11'];
export async function trazResto() {
  COMO.aberto = true; if (COMO.poupa) return; for (const q of ESPERA) if (DATA[q.n]) traz(q.n); if (COMO.fino && !temFino() && await trazFino()) { chegouFino(); for (const id of GROSSAS) { geos[id]?.dispose(); delete geos[id]; } GROSSAS.clear(); for (const q of [...ESPERA]) if (q.n === 'fino') { ESPERA.delete(q); q.f(); } }
  for (const n of ORDEM) { await traz(n); await pausa(120); }
}
// Enquanto uma figura não chega, faz as vezes dela alguém parecido do guarda-roupa; f corre quando a verdadeira cá estiver
const PARECE = { policia: 'segur1', beto: 'mecan2', kiala: 'base', p2: 'lotad', p8: 'lavad', zunga1: 'zunga4', zunga2: 'zunga5', zunga3: 'zunga4' }, mulher = n => DATA[n].J[5][0] < 0.19;
export function emVez(look, f) {
  const o = LOOKS[look], n = o.of || look; if (o.a) { if (o.av && f && COMO.fino && !temFino()) ESPERA.add({ n: 'fino', f }); return look; } if (DATA[n].ok) return look; if (f) { ESPERA.add({ n, f }); if (COMO.aberto) traz(n); } return PARECE[n] || (mulher(n) ? 'mama4' : 'lotad');
}
// Um nível de uma figura antiga, já aberto: por vértice, posição (×12000) e pano em int16, normal em int8, uv em uint16, 4 ossos e 4 pesos; depois os índices
function abre(D, l) {
  if (D.ab[l]) return D.ab[l]; const [o, nv, ni] = D.lods[l], bin = D.b, i16 = new Int16Array(bin, o, nv * 12), i8 = new Int8Array(bin, o, nv * 24), u8 = new Uint8Array(bin, o, nv * 24), u16 = new Uint16Array(bin, o, nv * 12), p = new Float32Array(nv * 3), f = new Float32Array(nv), nr = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
  for (let k = 0; k < nv; k++) { for (let j = 0; j < 3; j++) { p[k * 3 + j] = i16[k * 12 + j] / 12000; nr[k * 3 + j] = i8[k * 24 + 8 + j] / 127; } f[k] = i16[k * 12 + 3]; uv[k * 2] = u16[k * 12 + 6] / 65535; uv[k * 2 + 1] = u16[k * 12 + 7] / 65535; for (let j = 0; j < 4; j++) { si[k * 4 + j] = u8[k * 24 + 16 + j]; sw[k * 4 + j] = u8[k * 24 + 20 + j] / 255; } }
  return D.ab[l] = { p, f, nr, uv, si, sw, ix: new Uint16Array(bin, o + nv * 24, ni) };
}
// O que se mediu na malha e na folha de cada figura antiga, para a gente ao longe ter as cores certas sem as ir buscar (ver gente/cores.js)
export const medida = look => MED[LOOKS[look].base || look];
export const panoTexture = () => PANO;

// ---------- Roupa feita à medida do corpo ----------
class Kit { // geometria extra com pesos; w = [osso, peso, osso, peso, …]
  constructor() { this.p = []; this.n = []; this.uv = []; this.f = []; this.si = []; this.sw = []; this.ix = []; }
  get count() { return this.f.length; }
  v(x, y, z, u, v, f, w) { this.p.push(x, y, z); this.n.push(0, 0, 0); this.uv.push(u, v); this.f.push(f); for (let k = 0; k < 4; k++) { this.si.push(w[k * 2] ?? 0); this.sw.push(w[k * 2 + 1] ?? 0); } }
  grid(b, rows, cols) { for (let k = 0; k < rows - 1; k++) for (let j = 0; j < cols - 1; j++) { const a = b + k * cols + j, c = a + cols; this.ix.push(a, a + 1, c, a + 1, c + 1, c); } }
  // normais suaves, com a costura (primeira = última coluna) fundida
  smooth(b, rows, cols) { const P = this.p, N = this.n, i0 = this.ix.length - (rows - 1) * (cols - 1) * 6; for (let t = i0; t < this.ix.length; t += 3) { const [a, c, d] = [this.ix[t], this.ix[t + 1], this.ix[t + 2]].map(q => q * 3), ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [a, c, d]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; } } for (let k = 0; k < rows; k++) { const a = (b + k * cols) * 3, c = a + (cols - 1) * 3; for (let j = 0; j < 3; j++) N[a + j] = N[c + j] = N[a + j] + N[c + j]; } for (let q = b * 3; q < this.n.length; q += 3) { const l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; N[q] /= l; N[q + 1] /= l; N[q + 2] /= l; } }
  ball(x, y, z, rx, ry, rz, f, w, su = 1, a = 10, b = 7) { const b0 = this.count; for (let i = 0; i <= b; i++) for (let j = 0; j <= a; j++) { const t = i / b * Math.PI, q = j / a * 6.28318; this.v(x + Math.sin(t) * Math.cos(q) * rx, y + Math.cos(t) * ry, z + Math.sin(t) * Math.sin(q) * rz, j / a * su, i / b * su, f, w); } this.grid(b0, b + 1, a + 1); this.smooth(b0, b + 1, a + 1); }
}
function shell(K, d, J, lim, off, f, su = 2.2) { // casca à volta do crânio: lenço, boné, capacete
  const c = [0, J[4][1] + 0.115, J[4][2] + 0.028], pts = [], A = 20, Rn = 8; for (let k = 0; k < d.f.length; k++) if (d.f[k] === 1 && d.p[k * 3 + 1] > J[4][1] + 0.02) { const x = d.p[k * 3] - c[0], y = d.p[k * 3 + 1] - c[1], z = d.p[k * 3 + 2] - c[2], l = Math.hypot(x, y, z); if (l > 0.05) pts.push([x / l, y / l, z / l, l]); }
  const b0 = K.count, H = [I.head, 1]; for (let i = 0; i <= Rn; i++) for (let j = 0; j <= A; j++) { const az = j / A * 6.28318, front = Math.cos(az), po = i / Rn * lim(front), dx = Math.sin(po) * Math.sin(az), dy = Math.cos(po), dz = Math.sin(po) * Math.cos(az); let r = 0.09; for (const p of pts) if (p[0] * dx + p[1] * dy + p[2] * dz > 0.965) r = Math.max(r, p[3]); r += typeof off === 'function' ? off(i / Rn, az) : off; K.v(c[0] + dx * r, c[1] + dy * r, c[2] + dz * r, j / A * su, i / Rn * su * 0.5, f, H); }
  const s = K.ix.length; K.grid(b0, Rn + 1, A + 1); for (let q = s; q < K.ix.length; q += 3) { const t = K.ix[q]; K.ix[q] = K.ix[q + 1]; K.ix[q + 1] = t; } K.smooth(b0, Rn + 1, A + 1); return c;
}
function dressUp(d, J, o) {
  const K = new Kit(), arm = k => { let a = 0; for (let j = 0; j < 4; j++) { const b = d.si[k * 4 + j]; if (b >= 5 && b <= 10) a += d.sw[k * 4 + j]; } return a; }; let hide = null;
  if (o.skirt) { const y0 = 1.0, y1 = y0 - o.skirt - 0.08, RN = 11, A = 26, P = []; for (let k = 0; k < d.f.length; k++) if (d.f[k] === 0 && arm(k) < 0.25 && d.p[k * 3 + 1] < y0 + 0.1) P.push(d.p[k * 3], d.p[k * 3 + 1], d.p[k * 3 + 2]); const zc = J[0][2] + 0.004; let prev = null; const b0 = K.count;
    for (let i = 0; i < RN; i++) { const t = i / (RN - 1), y = lerp(y0, y1, t), h = new Float32Array(A); for (let j = 0; j < A; j++) { const c = Math.cos(j / A * 6.28318), s = Math.sin(j / A * 6.28318); let m = 0.06; for (let k = 0; k < P.length; k += 3) if (Math.abs(P[k + 1] - y) < 0.06) m = Math.max(m, P[k] * c + (P[k + 2] - zc) * s); h[j] = m + 0.012 + t * 0.012; if (prev) h[j] = Math.max(h[j], prev[j] - 0.005); } prev = h; const hs = h.map((v, j) => (v * 2 + h[(j + 1) % A] + h[(j + A - 1) % A]) / 4);
      for (let j = 0; j <= A; j++) { const q = j % A, th = q / A * 6.28318, dh = (hs[(q + 1) % A] - hs[(q + A - 1) % A]) / (2 * 6.28318 / A), c = Math.cos(th), s = Math.sin(th), fo = 1 + t * 0.055 * Math.sin(th * 7 + 1.3) + t * 0.03 * Math.sin(th * 13), x = (hs[q] * c - dh * s) * fo, z = (hs[q] * s + dh * c) * fo + zc, wl = 0.84 * Math.pow(t, 0.8), kx = clamp(x / 0.11 * 0.5 + 0.5, 0, 1); K.v(x, y + (i === RN - 1 ? Math.sin(th * 3) * 0.008 : 0), z, j / A * 4, t * o.skirt * 3.6, 4, [I.hips, 1 - wl, I.legL, wl * kx, I.legR, wl * (1 - kx)]); } }
    K.grid(b0, RN, A + 1); K.smooth(b0, RN, A + 1); K.ball(0.05, y0 - 0.02, prev ? 0.115 : 0.1, 0.04, 0.022, 0.02, 4, [I.hips, 1], 0.4); hide = k => d.f[k] === 0 && d.p[k * 3 + 1] < y0 - 0.025 && d.p[k * 3 + 1] > y1 + 0.07 && arm(k) < 0.25; }
  if (o.scarf) { const c = shell(K, d, J, f => 1.42 - f * 0.42, (t, az) => 0.013 + 0.012 * Math.sin(t * 3.1) + 0.0035 * Math.sin(az * 6 + t * 5), 4); K.ball(0, c[1] + 0.075, c[2] + 0.105, 0.045, 0.026, 0.026, 4, [I.head, 1], 0.5); K.ball(0.05, c[1] + 0.1, c[2] + 0.095, 0.04, 0.016, 0.018, 4, [I.head, 1], 0.5); K.ball(-0.05, c[1] + 0.1, c[2] + 0.095, 0.04, 0.016, 0.018, 4, [I.head, 1], 0.5); }
  if (o.cap) { const c = shell(K, d, J, f => o.helmet ? 1.62 - f * 0.45 : 1.32 - f * 0.2, o.helmet ? 0.03 : 0.012, 7); if (!o.helmet) { const b0 = K.count; for (let i = 0; i < 3; i++) for (let j = 0; j <= 10; j++) { const a = (j / 10 - 0.5) * 2.2, r = 0.1 + i * 0.036; K.v(Math.sin(a) * r * 0.86, c[1] + 0.045 - i * 0.008 - Math.abs(Math.sin(a)) * 0.012, c[2] + Math.cos(a) * r, 0, 0, 7, [I.head, 1]); } K.grid(b0, 3, 11); K.smooth(b0, 3, 11); } }
  if (o.baby) { const C = [I.chest, 0.7, I.spine, 0.3], z = J[2][2] - 0.17; K.ball(0, 1.2, z, 0.15, 0.17, 0.1, 4, C, 1.6, 14, 10); K.ball(0.02, 1.395, z - 0.03, 0.066, 0.078, 0.07, 5, C, 1, 10, 8); K.ball(0.02, 1.41, z - 0.045, 0.069, 0.074, 0.068, 6, C, 1, 10, 8); }
  return { K, hide };
}
const geos = {}, mats = {}, usadas = [], tintas = [], GROSSAS = new Set(), LONGES = new Map(); // GROSSAS: malhas de quem joga feitas antes de chegar o corpo fino; LONGES: as de toda a gente feitas antes de chegar o de perto
// Avatares: só estes campos mexem na malha (o resto é tinta), por isso mudar de cor não a refaz. As malhas e tintas
// que não se usam há mais tempo largam a memória da placa (se voltarem a ser precisas, sobem outra vez)
const MALHA = ['corpo', 'altura', 'largura', 'forca', 'curvas', 'rosto', 'nariz', 'labios', 'queixo', 'cabelo', 'oculos', 'brincos', 'colar', 'pulso', 'chapeu', 'cima', 'baixo', 'pes', 'mochila'], malhaDe = o => o.mk ||= 'malha' + MALHA.map(k => o.a[k].toString(36)).join('');
const malha = look => LOOKS[look].a && LOOKS[look].base || look; // a mesma pessoa com outras cores usa a malha dela
function visto(L, k, max, larga) { const i = L.lastIndexOf(k); if (i >= 0) { if (i > L.length - 4) return; L.splice(i, 1); } L.push(k); if (L.length > max) larga(L.shift()); }
const largaMalha = k => { for (let l = 0; l < 2; l++) { geos[k + l]?.dispose(); delete geos[k + l]; } }, largaTinta = k => { mats[k]?.dispose(); delete mats[k]; };
// Quem costura (perfil/costureiro.js) trabalha noutro fio; aqui só chega a malha pronta. Quem joga e os amigos têm no computador um corpo mais fino
// ao perto: uma malha feita antes de essas peças chegarem fica marcada, para ser trocada
const medidaDe = (o, id, lod) => { const fino = !lod && !o.perto, q = { a: o.a, nv: lod || !temPerto() ? 2 : fino && temFino() ? 0 : 1, fino, perto: !lod }; if (fino && !temFino()) GROSSAS.add(id); if (!lod && !temPerto()) LONGES.set(id, q); return q; };
const feita = l => { if (geos[l + 0] && geos[l + 1]) { const i = fila.indexOf(l); if (i >= 0) fila.splice(i, 1); } };
export const costura = costuraDe((o, q) => { if (o.troca) { if (geos[o.troca]) troca(geos[o.troca], q); return; } if (o.perto && o.nv === 2 && temPerto()) { costura.pede(o.k, { ...o, nv: 1 }, o.prazo); return; } if (o.fino && o.nv && temFino()) { costura.pede(o.k, { ...o, nv: 0 }, o.prazo); return; } geos[o.k] = veste(q); feita(o.l); }, k => !!geos[k]);
const encomenda = (look, prazo) => { const o = LOOKS[look], l = o.av ? malhaDe(o) : malha(look), D = o.av ? o : LOOKS[l]; for (const lod of [1, 0]) if (!geos[l + lod]) costura.pede(l + lod, { ...medidaDe(D, l + lod, lod), l }, prazo + (lod ? 0 : 0.5)); };
export function geoFor(look, lod) {
  const o = LOOKS[look], mk = o.av ? malhaDe(o) : malha(look), id = mk + (o.av && lod ? 1 : lod); if (o.av) visto(usadas, mk, 22, largaMalha); if (geos[id]) return geos[id]; if (o.a) { const q = medidaDe(o, id, lod); geos[id] = veste(costura.ja(id, q)); feita(mk); return geos[id]; } const D = DATA[o.of || look], d = abre(D, Math.min(lod, D.lods.length - 1)); let { K, hide } = dressUp(d, D.J, o); /* uma ponta de pele solta por trás do pescoço, que se via nas costas */ if ((o.of || look) === 'kiala') { const h0 = hide; hide = i => Math.abs(d.uv[i * 2] - 0.875) < 0.004 && Math.abs(d.uv[i * 2 + 1] - 0.7) < 0.004 && d.p[i * 3 + 2] < -0.146 && d.p[i * 3 + 1] > 1.33 || !!h0?.(i); } const nv = d.f.length, n = nv + K.count, g = new THREE.BufferGeometry(), F = (a, b, s, T = Float32Array) => { const r = new T(n * s); r.set(a); r.set(b, nv * s); return new THREE.BufferAttribute(r, s); };
  g.setAttribute('position', F(d.p, K.p, 3)); g.setAttribute('normal', F(d.nr, K.n, 3)); g.setAttribute('uv', F(d.uv, K.uv, 2)); g.setAttribute('aCloth', F(d.f, K.f, 1)); g.setAttribute('skinIndex', F(d.si, K.si, 4, Uint16Array)); g.setAttribute('skinWeight', F(d.sw, K.sw, 4)); let ix = d.ix; if (hide) { ix = []; for (let k = 0; k < d.ix.length; k += 3) if (!(hide(d.ix[k]) && hide(d.ix[k + 1]) && hide(d.ix[k + 2]))) ix.push(d.ix[k], d.ix[k + 1], d.ix[k + 2]); } const all = new Uint16Array(ix.length + K.ix.length); all.set(ix); all.set(K.ix.map(v => v + nv), ix.length); g.setIndex(new THREE.BufferAttribute(all, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.7); return geos[id] = g;
}
export function matFor(look, v) { const o = LOOKS[look]; if (o.av) visto(tintas, look, 40, largaTinta); const src = o.of || look, id = o.av ? look : look + (o.v ? v % o.v.length : v); if (mats[id]) return mats[id]; if (o.a) return mats[id] = tinta(o.v ? { ...o.a, ...o.v[v % o.v.length] } : o.a); const t = o.t[v % o.t.length]; return mats[id] = LIB.person({ map: DATA[src].map, nor: DATA[src].nor, pano: PANO, top: t[0], bot: t[1], lum: DATA[src].lum, waist: DATA[src].J[0][1] + 0.045, k: o.panos ? o.panos[v % o.panos.length] : 0, acc: o.cap || '#ffffff', dress: o.dress ? 1 : 0 }); }

// ---------- Gente nova na rua: a malha de cada aspecto faz-se antes de ser precisa, uma de cada vez ----------
const fila = [], pronto = look => { const o = LOOKS[look], l = o.av ? malhaDe(o) : malha(look); if (o.a) return !!geos[l + 0] && !!geos[l + 1]; const D = DATA[o.of || look]; return D.ok || D.falhou; };
const pede = (l, max) => { if (!LOOKS[l].a) { if (COMO.aberto) traz(LOOKS[l].of || l); } else if (fila.length < max && !fila.includes(malha(l)) && !pronto(l)) { fila.push(malha(l)); encomenda(malha(l), 100 + ++vez); } }; let vez = 0;
// Uma cena que precisa de certas pessoas pede as malhas antes de abrir: devolve verdadeiro quando já cá estão todas
export function haMalha(L) { let ok = true; for (const l of L) if (!pronto(l)) { ok = false; pede(l, 9); } return ok; }
// Uma pessoa certa, daqui a nada: verdadeiro se já se pode mostrar; se não, fica pedida e quem pergunta volta a ver no fotograma seguinte.
// prazo: a distância à câmara (a mais perto faz-se primeiro)
export function temMalha(look, prazo = 10) { const l = emVez(look); if (pronto(l)) return true; if (LOOKS[l].a) encomenda(l, prazo); else if (COMO.aberto) traz(LOOKS[l].of || l); return false; }
// Alguém desta lista que já se possa mostrar (se ainda não há ninguém, pede um)
export function quemJa(L) { const P = L.filter(l => pronto(emVez(l))); if (P.length) return P[(Math.random() * P.length) | 0]; temMalha(L[(Math.random() * L.length) | 0]); return null; }
// Sem costureiro, a costura faz-se aqui aos bocadinhos. Devolve verdadeiro enquanto houver encomendas
export function preparaGente(ms = 4) { if (!costura.fila.size) return false; costura.adianta(ms); return true; }
// No menu há tempo de sobra: deixa feita uma primeira fornada para a zona onde se começa, e a rua já nasce variada
let fornada = 0;
export function primeiraFornada(x, z, n) {
  if (preparaGente(9)) return true; if (fornada >= n) return false; const hora = [9, 12.5, 17][fornada % 3]; for (let i = 0; i < 16 && !fila.length; i++) escolhe({ x, z, hora, feito: pronto, pede: l => pede(l, 1) }); fornada++; return true;
}
// Quem há num sítio: mandam o bairro, a hora e o domingo; evita gémeos por perto e prefere quem já tem a malha feita (as que faltam ficam na fila)
const quantos = g => { const L = g.peds?.list || []; return l => { let n = 0; for (const e of L) if ((e.look ?? e._b?.look) === l) n++; return n; }; };
export const quemHa = (g, x, z, tipo, so) => escolhe({ x, z, tipo, so, vezes: quantos(g), hora: g.sky.hour, domingo: !!g.n?.m?.perfil?.domingo, feito: pronto, pede: l => pede(l, 5) });
export const quemPassa = (g, x, z) => quemHa(g, x, z)?.look || 'p' + ((Math.random() * 14) | 0);

// ---------- Bacias e cestos das zungueiras ----------
const loads = {};
// O bebé às costas, atado com o pano: só o pano cheio e a touca, sem corpo
export function trouxa(v) {
  const k = 'bebe' + v % 4; if (loads[k]) return loads[k]; const g = new GB(), [a, b] = [['#c8391f', '#e0a530'], ['#2f7f86', '#e9e4d8'], ['#5b3f8a', '#e0a530'], ['#1f6b45', '#f0c84a']][v % 4], c = col(a), d = col(b);
  g.sphere(0, 0, 0, 0.15, 0.17, 0.1, c, null, 14, 10); for (const y of [-0.075, 0, 0.075]) { const q = Math.sqrt(1 - (y / 0.17) ** 2); g.sphere(0, y, 0, 0.151 * q + 0.001, 0.011, 0.101 * q + 0.001, d, null, 14, 5); }
  g.sphere(0.02, 0.195, -0.03, 0.066, 0.078, 0.07, col('#4a2c1e'), null, 10, 8); g.sphere(0.02, 0.21, -0.045, 0.069, 0.074, 0.068, d, null, 10, 8); return loads[k] = g.build();
}
export function basket(kind) {
  if (loads[kind]) return loads[kind]; const g = new GB(), r = rng(kind.length * 31 + kind.charCodeAt(0)), W = { fruta: '#2a6fb0', banana: '#c23b22', pao: '#d8d2c2', agua: '#3a8f5c', ginguba: '#b9b4a8', peixe: '#8f979c', roupa: '#d8a02a' }[kind], c = col(W); g.lathe(0, 0, [[0.02, 0], [0.19, 0.005], [0.27, 0.105], [0.285, 0.112], [0.265, 0.108], [0.19, 0.03], [0.02, 0.025]], 18, c, null);
  const put = (n, f) => { for (let k = 0; k < n; k++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.2; f(Math.cos(a) * q, 0.085 + (1 - q / 0.2) * 0.07 + r() * 0.02, Math.sin(a) * q, a); } };
  if (kind === 'fruta') put(26, (x, y, z) => { const o = r.pick([['#e08a1e', 0.036], ['#d9a522', 0.042], ['#b5381c', 0.034], ['#7d9a2c', 0.045]]); g.sphere(x, y, z, o[1], o[1], o[1], col(o[0]), null, 8, 6); });
  if (kind === 'banana') for (let h = 0; h < 7; h++) { const a = h * 0.9, q = h ? 0.12 : 0, x = Math.cos(a) * q, z = Math.sin(a) * q; for (let k = 0; k < 6; k++) { const b = a + (k - 2.5) * 0.24; g.tube([[x, 0.12, z], [x + Math.cos(b) * 0.05, 0.15 + (h ? 0 : 0.05), z + Math.sin(b) * 0.05], [x + Math.cos(b) * 0.11, 0.135 + (h ? 0 : 0.05), z + Math.sin(b) * 0.11]], [0.007, 0.017, 0.006], 6, col(h % 3 ? '#e6c02c' : '#9fb02e')); } }
  if (kind === 'pao') put(20, (x, y, z, a) => { g.sphere(x, y, z, 0.065, 0.034, 0.036, col(r.pick(['#c98a43', '#b97534', '#d59a52'])), null, 9, 6); });
  if (kind === 'agua') put(17, (x, y, z) => { g.lathe(x, z, [[0.001, y - 0.05], [0.03, y - 0.05], [0.031, y + 0.06], [0.012, y + 0.1], [0.013, y + 0.12], [0.001, y + 0.12]], 8, [0.42, 0.62, 0.72], null); g.lathe(x, z, [[0.0315, y], [0.0315, y + 0.035]], 8, col('#1c62b8'), null); });
  if (kind === 'ginguba') { g.sphere(0, 0.08, 0, 0.21, 0.07, 0.21, col('#8a5a30'), null, 16, 8); put(60, (x, y, z) => g.sphere(x, y - 0.005, z, 0.013, 0.009, 0.009, col(r.pick(['#a8713d', '#7a4a26', '#c08a52'])), null, 5, 4)); for (let k = 0; k < 5; k++) g.lathe(0.11 * Math.cos(k * 1.25), 0.11 * Math.sin(k * 1.25), [[0.004, 0.1], [0.03, 0.19]], 7, col('#e9e2cf'), null); }
  if (kind === 'peixe') put(15, (x, y, z, a) => { const m = new THREE.Matrix4().makeRotationY(a * 1.7).setPosition(x, y, z); g.m = m; g.sphere(0, 0, 0, 0.085, 0.02, 0.028, [0.5, 0.55, 0.58], null, 9, 6); g.sphere(-0.095, 0, 0, 0.022, 0.006, 0.03, [0.32, 0.36, 0.4], null, 5, 4); g.m = null; });
  if (kind === 'roupa') for (let k = 0; k < 9; k++) { const a = r() * 6.28, q = r() * 0.07; g.m = new THREE.Matrix4().makeRotationY(a).setPosition(Math.cos(a) * q, 0.04 + k * 0.026, Math.sin(a) * q); g.box(-0.14, 0, -0.1, 0.14, 0.028, 0.1, col(V[k % V.length]), null); g.m = null; }
  return loads[kind] = g.build();
}
// Posições de repouso das juntas de uma aparência
export const juntas = look => LOOKS[look].J ||= LOOKS[look].a ? juntasDe(LOOKS[look].a) : DATA[LOOKS[look].of || look].J;
// Aspecto feito à escolha: recebe o texto curto (ver perfil/aspecto.js) e devolve a chave para new Body(g, look)
export function lookDe(av) { const a = le(av); if (!a) return 'p0'; const k = 'av' + escreve(a); LOOKS[k] ||= { a, av: 1, t: [[null, null]], perto: 0 }; return k; }
// O corpo animado (esqueleto, poses, ragdoll) está em corpo.js
export { Body } from './corpo.js';
