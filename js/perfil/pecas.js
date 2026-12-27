// Leitura das peças (corpos, rostos, roupa, cabelos): malhas compactadas em pecas.bin e fino.bin, e folhas de textura em camadas.
import * as THREE from 'three';
import { ficheiro, imagem, leve } from '../ficheiros.js';

let D = null, B = null, FINO = null; const NV = new Map(); export const TX = { roupa: null, relevo: null, rosto: null };
export const dados = () => D;
const espera = () => new Promise(r => setTimeout(r));
export async function carregaPecas(renderer, Q, tick) {
  const F = leve(Q) ? 'assets/m/' : 'assets/gente/', [j, b, l, m, n, c] = await Promise.all([ficheiro('assets/b/pecas.json', 'json'), ficheiro('assets/b/pecas.bin'), ...['l', 'm', 'n', 'c'].map(k => imagem(`${F}pecas_${k}.webp`))]); D = j; B = new Uint8Array(b); FINO = null; NV.clear();
  const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }), rec = (im, sx, sy, w, h) => { cv.width = w; cv.height = h; x.setTransform(1, 0, 0, -1, 0, h); x.drawImage(im, sx, sy, w, h, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
  // Uma pilha de folhas na placa; a cópia que ficava na memória vai-se embora
  const K = j.camadas, pilha = (d, w, h, k, f, an = 4) => { const e = new THREE.DataArrayTexture(d, w, h, k); e.format = f; e.colorSpace = THREE.NoColorSpace; e.wrapS = e.wrapT = THREE.ClampToEdgeWrapping; e.minFilter = THREE.LinearMipmapLinearFilter; e.magFilter = THREE.LinearFilter; e.generateMipmaps = true; e.anisotropy = an; e.unpackAlignment = 1; e.needsUpdate = true; renderer.initTexture(e); e.image.data = null; e.onUpdate = null; return e; };
  const w = l.width, h = Math.round(l.height / K), R = new Uint8Array(w * h * 2 * K); for (let k = 0; k < K; k++) { const a = rec(l, 0, k * h, w, h); let o = k * w * h * 2; for (let i = 0; i < a.length; i += 4, o += 2) R[o] = a[i]; const b = rec(m, 0, k * h, w, h); o = k * w * h * 2 + 1; for (let i = 0; i < b.length; i += 4, o += 2) R[o] = b[i]; if (k % 3 === 2) await espera(); } TX.roupa = pilha(R, w, h, K, THREE.RGFormat, 8); await tick?.(0.5);
  const nw = n.width, nh = Math.round(n.height / K), NN = new Uint8Array(nw * nh * 2 * K); for (let k = 0; k < K; k++) { const a = rec(n, 0, k * nh, nw, nh); let o = k * nw * nh * 2; for (let i = 0; i < a.length; i += 4, o += 2) { NN[o] = a[i]; NN[o + 1] = a[i + 1]; } } TX.relevo = pilha(NN, nw, nh, K, THREE.RGFormat); await espera();
  const fs = c.width >> 1, C = new Uint8Array(fs * fs * 4 * 14); for (let k = 0; k < 14; k++) { C.set(rec(c, (k % 2) * fs, (k >> 1) * fs, fs, fs), k * fs * fs * 4); if (k % 4 === 3) await espera(); } TX.rosto = pilha(C, fs, fs, 14, THREE.RGBAFormat, 8); await tick?.(0.8);
}
// O corpo e a roupa de perto (só para quem joga) vêm depois, com o menu já aberto; até lá serve o nível a seguir
export const temFino = () => !!FINO; let pf = null;
export const trazFino = () => pf ||= ficheiro('assets/b/fino.bin').then(b => { FINO = new Uint8Array(b); return true; }, () => { pf = null; return false; });
// ---------- Blocos ----------
const blo = i => { const a = D.b[i], z = D.b[i + 1], c = D.b[D.corte]; return i < D.corte ? B.subarray(a, z) : FINO.subarray(a - c, z - c); }; export const bloco = blo;
export function d16(i, n, k, T = Int16Array) { const b = blo(i), N = n * k, o = new T(N); for (let c = 0; c < k; c++) { let v = 0, q = c * n; for (let j = 0; j < n; j++, q++) { v = (v + (b[q] | b[q + N] << 8)) & 0xffff; o[j * k + c] = v; } } return o; }
export function d8(i, n, k, T = Uint8Array) { const b = blo(i), o = new T(n * k); for (let c = 0; c < k; c++) { let v = 0, q = c * n; for (let j = 0; j < n; j++, q++) { v = (v + b[q]) & 255; o[j * k + c] = v; } } return o; }
function ind(i, N) { const b = blo(i), o = new Uint16Array(N); let hw = 0; for (let q = 0; q < N; q++) { const c = b[q] | b[q + N] << 8; o[q] = hw - c; if (!c) hw++; } return o; }
const metros = a => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] / 12000; return o; };
// Um nível de uma peça, já aberto (fica guardado). r = registo do json
export function nivel(r) {
  let d = NV.get(r); if (d) return d; const n = r.nv; d = { nv: n, nt: r.nt, p: metros(d16(r.p, n, 3)), n: d8(r.n, n, 3, Int8Array), f: d8(r.f, n, 4), u: d16(r.u, n, 2, Uint16Array), t: d16(r.t, n, 2), j: d8(r.j, n, 4), w: d8(r.w, n, 4), i: ind(r.i, r.nt * 3) }; if (r.P) { d.P = r.P.map(b => metros(d16(b, n, 3))); d.N = r.N.map(b => d8(b, n, 3, Int8Array)); } NV.set(r, d); return d;
}
export const tapa = (i, t) => { const b = blo(i); return (b[t >> 3] >> (t & 7)) & 1; };
