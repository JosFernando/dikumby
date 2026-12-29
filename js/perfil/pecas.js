// Leitura das peças (corpos, rostos, roupa, cabelos): malhas compactadas em pecas.bin e fino.bin, e folhas de textura em camadas.
import * as THREE from 'three';
import { ficheiro, imagem, leve } from '../ficheiros.js';
import { poeBlocos, poeFino, poePerto } from './blocos.js';
export * from './blocos.js';

export const TX = { roupa: null, relevo: null, rosto: null };
const espera = () => new Promise(r => setTimeout(r));
// aoChegar: os blocos já cá estão (faltam as folhas): quem costura a gente pode começar
export async function carregaPecas(renderer, Q, tick, aoChegar) {
  const F = leve(Q) ? 'assets/m/' : 'assets/gente/', [j, b, l, m, n, c] = await Promise.all([ficheiro('assets/b/pecas.json', 'json'), ficheiro('assets/b/pecas.bin'), ...['l', 'm', 'n', 'c'].map(k => imagem(`${F}pecas_${k}.webp`))]); poeBlocos(j, new Uint8Array(b)); aoChegar?.();
  const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }), rec = (im, sx, sy, w, h) => { cv.width = w; cv.height = h; x.setTransform(1, 0, 0, -1, 0, h); x.drawImage(im, sx, sy, w, h, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
  // Uma pilha de folhas na placa; a cópia que ficava na memória vai-se embora
  const K = j.camadas, pilha = (d, w, h, k, f, an = 4) => { const e = new THREE.DataArrayTexture(d, w, h, k); e.format = f; e.colorSpace = THREE.NoColorSpace; e.wrapS = e.wrapT = THREE.ClampToEdgeWrapping; e.minFilter = THREE.LinearMipmapLinearFilter; e.magFilter = THREE.LinearFilter; e.generateMipmaps = true; e.anisotropy = an; e.unpackAlignment = 1; e.needsUpdate = true; renderer.initTexture(e); e.image.data = null; e.onUpdate = null; return e; };
  const w = l.width, h = Math.round(l.height / K), R = new Uint8Array(w * h * 2 * K); for (let k = 0; k < K; k++) { const a = rec(l, 0, k * h, w, h); let o = k * w * h * 2; for (let i = 0; i < a.length; i += 4, o += 2) R[o] = a[i]; const b = rec(m, 0, k * h, w, h); o = k * w * h * 2 + 1; for (let i = 0; i < b.length; i += 4, o += 2) R[o] = b[i]; if (k % 3 === 2) await espera(); } TX.roupa = pilha(R, w, h, K, THREE.RGFormat, 8); await tick?.(0.5);
  const nw = n.width, nh = Math.round(n.height / K), NN = new Uint8Array(nw * nh * 2 * K); for (let k = 0; k < K; k++) { const a = rec(n, 0, k * nh, nw, nh); let o = k * nw * nh * 2; for (let i = 0; i < a.length; i += 4, o += 2) { NN[o] = a[i]; NN[o + 1] = a[i + 1]; } } TX.relevo = pilha(NN, nw, nh, K, THREE.RGFormat); await espera();
  const fs = c.width >> 1, C = new Uint8Array(fs * fs * 4 * 14); for (let k = 0; k < 14; k++) { C.set(rec(c, (k % 2) * fs, (k >> 1) * fs, fs, fs), k * fs * fs * 4); if (k % 4 === 3) await espera(); } TX.rosto = pilha(C, fs, fs, 14, THREE.RGBAFormat, 8); await tick?.(0.8);
}
// O corpo e a roupa de perto vêm com o menu a abrir, e os mais finos (só para quem joga, no computador) depois; até lá serve o nível a seguir
let pf = null, pp = null;
export const trazPerto = () => pp ||= ficheiro('assets/b/perto.bin').then(b => { poePerto(new Uint8Array(b)); return true; }, () => { pp = null; return false; });
export const trazFino = () => pf ||= ficheiro('assets/b/fino.bin').then(b => { poeFino(new Uint8Array(b)); return true; }, () => { pf = null; return false; });
