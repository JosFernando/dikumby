// Cores médias de cada aparência (pele, roupa de cima, de baixo, cabelo, comprimento da manga e da bainha), tiradas
// da malha e da textura verdadeiras. É com isto que a figura distante se parece com a pessoa que lá está.
import * as THREE from 'three';
import { LOOKS, geoFor, matFor, panoTexture, juntas, medida, emVez } from '../people.js';
import { ficha as retrato } from '../perfil/povo.js';
const lin = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; lin[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }
// Vestidos e saias curtas que já vêm na malha: altura da bainha
const SAIAS = { p5: 0.56, p11: 0.52 };
const C = new THREE.Color(), pix = {}, panos = {}, fichas = {}, LADO = 128;
// Três canais (raiz quadrada, 8 bits) num só número
export const junta = (r, g, b) => { const q = v => Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 255))); return q(r) * 65536 + q(g) * 256 + q(b); };
export const cor = h => { C.set(h); return junta(C.r, C.g, C.b); };
function pixeis(id, tex) { if (pix[id]) return pix[id]; const c = document.createElement('canvas'); c.width = c.height = LADO; const x = c.getContext('2d', { willReadFrequently: true }), m = tex.userData.mini; /* a cópia pequena vem de pernas para o ar */ if (m) x.setTransform(1, 0, 0, -1, 0, LADO); x.drawImage(m || tex.image, 0, 0, LADO, LADO); return pix[id] = x.getImageData(0, 0, LADO, LADO).data; }
function pano(k) { if (panos[k]) return panos[k]; const d = panoTexture().image.data, o = [0, 0, 0], n = 256 * 256; let q = 0; for (let i = 0; i < n; i += 37) { const j = (k * n + i) * 4; o[0] += lin[d[j]]; o[1] += lin[d[j + 1]]; o[2] += lin[d[j + 2]]; q++; } return panos[k] = o.map(v => v / q * 0.86); }
const soma = () => ({ c: [0, 0, 0], n: 0 }), mete = (s, r, g, b, w) => { s.c[0] += r * w; s.c[1] += g * w; s.c[2] += b * w; s.n += w; }, media = (s, alt) => s.n > 0.5 ? s.c.map(v => v / s.n) : alt;

// O que se mede na malha e na folha verdadeiras de uma figura antiga: cores médias, manga, bainha e volume do cabelo.
// A tabela vem feita em assets/b/gente.json (campo M); isto só corre para uma figura que lá não esteja
export function mede(look) {
  if (emVez(look) !== look) return null;
  const src = LOOKS[look].of || look, G = geoFor(look, 1).attributes, px = pixeis(src, matFor(look, 0).map), J = juntas(look), n = G.position.count, y0 = J[0][1] + 0.045, F = soma(), H = soma(), T = soma(), B = soma(), S = soma(), mg = Array.from({ length: 8 }, () => [0, 0]), pn = Array.from({ length: 12 }, () => [0, 0]); let vol = 0;
  for (let i = 0; i < n; i++) {
    const f = G.aCloth.array[i]; if (f > 2.5 && f < 3.5) continue; const x = G.position.array[i * 3], y = G.position.array[i * 3 + 1], z = G.position.array[i * 3 + 2], u = G.uv.array[i * 2], w = G.uv.array[i * 2 + 1], a = (Math.min(LADO - 1, Math.max(0, ((1 - (w - Math.floor(w))) * LADO) | 0)) * LADO + Math.min(LADO - 1, ((u - Math.floor(u)) * LADO) | 0)) * 4, r = lin[px[a]], g = lin[px[a + 1]], b = lin[px[a + 2]], al = px[a + 3] / 255;
    if (f > 1.5) { if (y > J[4][1] + 0.1) vol = Math.max(vol, Math.abs(x)); if (f < 2.5 && al > 0.42) mete(H, r, g, b, 1); continue; }
    if (f > 0.5 || f > 6.5) { const h = y - J[4][1]; if (h > 0.1) vol = Math.max(vol, Math.abs(x)); if (h > 0.02 && h < 0.13 && z > J[4][2] + 0.05) mete(F, r, g, b, 1); else if (h > 0.17 || (h > 0.05 && z < J[4][2] - 0.03)) mete(H, r, g, b, 0.25); continue; }
    const cl = Math.min(1, Math.max(0, (1 - al) * 1.55)); let bo = 0, bw = 0; for (let j = 0; j < 4; j++) { const q = G.skinWeight.array[i * 4 + j]; if (q > bw) { bw = q; bo = G.skinIndex.array[i * 4 + j]; } }
    if (bo >= 5 && bo <= 10) { const k = Math.min(7, Math.max(0, ((J[5][1] + 0.05 - y) / 0.58 * 8) | 0)); mg[k][0] += cl; mg[k][1]++; if (cl > 0.6) mete(T, r, g, b, 0.5); continue; }
    if (y < 0.06) { mete(S, r, g, b, 1); continue; } if (y > y0) { if (cl > 0.5) mete(T, r, g, b, cl); } else { const k = Math.min(11, ((y0 - y) / y0 * 12) | 0); pn[k][0] += cl; pn[k][1]++; if (cl > 0.5) mete(B, r, g, b, cl); }
  }
  let manga = 0, bainha = 0.1; for (let k = 0; k < 8; k++) if (mg[k][1]) { if (mg[k][0] / mg[k][1] < 0.45) break; manga = (k + 1) * 0.25; } for (let k = 0, d = 0; k < 12; k++) if (pn[k][1]) { const c = pn[k][0] / pn[k][1]; if (c < 0.45) { if (!d) bainha = y0 * (1 - k / 12); break; } bainha = y0 * (1 - (k + 1) / 12); }
  return [media(F, [0.1, 0.05, 0.03]), media(T, [0.4, 0.4, 0.4]), media(B, [0.06, 0.07, 0.1]), media(H, [0.012, 0.01, 0.009]), media(S, [0.02, 0.02, 0.02]), manga, bainha, vol];
}
// Ficha visual: { sexo, manga 0..2, bainha (m), saia (m), k: [pele, cima, baixo, cabelo] já empacotados, cesto }
export function ficha(look, v = 0) {
  const o = LOOKS[look]; if (!o) return null; const id = look + '|' + v % 12; if (fichas[id]) return fichas[id]; if (o.a) return fichas[id] = retrato(o, v); const src = o.of || look, t = o.t[v % o.t.length], M = medida(look) || mede(look); if (!M) return null; const [pele, mT, mB, mH, sap] = M; let [, , , , , manga, bainha, vol] = M;
  const tinta = (h, alt) => { if (!h) return alt; C.set(h); return [C.r * 0.95, C.g * 0.95, C.b * 0.95]; }; let cima = tinta(t[0], mT), baixo = tinta(t[1], mB), cab = mH.map(q => q * 0.6), saia = 0;
  if (SAIAS[src]) saia = Math.max(0.3, SAIAS[src]); const pk = o.panos ? pano(o.panos[v % o.panos.length]) : null; if (o.dress) { cima = pk; baixo = pk; saia = 2.5; } if (o.skirt) { baixo = pk; saia = 2.92 - o.skirt; } if (o.scarf) cab = pk; if (o.cap) cab = tinta(o.cap);
  const claro = Math.min(3, Math.floor(Math.sqrt((sap[0] + sap[1] + sap[2]) / 3) * 4.2)), fem = juntas(look)[5][0] < 0.19 ? 1 : 0;
  return fichas[id] = { sexo: fem, manga: Math.min(1.95, manga) + claro * 4 + (vol > 0.155 ? 3 : vol > 0.125 ? 2 : vol > 0.103 ? 1 : 0) * 16, bainha: Math.max(0.06, bainha), saia, k: [junta(...pele), junta(...cima), junta(...baixo), junta(...cab)], cesto: o.bag ? o.bag[v % o.bag.length] : null };
}
// Lê as fichas aos poucos, uma por chamada, para nenhuma travar o jogo quando aparecer alguém ao longe
const fila = []; let feita = false;
export function aquece() { if (!feita) { feita = true; for (const l in LOOKS) if (!/^(kiala|beto)$/.test(l)) for (let v = 0; v < Math.min(6, LOOKS[l].t.length * (LOOKS[l].bag ? 1 : 1)); v++) fila.push([l, v]); } const q = fila.pop(); if (q) try { ficha(...q); } catch { /* fica para quando for precisa */ } return fila.length; }
