// Maços de kumbu: a forma de um, as colunas de luz que os mostram de longe e as contas por palavras. Serve à caça (js/mod/eventos.js) e à chuva.
import * as THREE from 'three';
import { col } from '../geo.js';
import { em } from '../gente/moveis.js';

export const conta = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const longe = d => d < 950 ? `${Math.max(10, Math.round(d / 10) * 10)} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`;
export const macos = n => `${n} ${n === 1 ? 'maço' : 'maços'}`;
// Três molhos de notas, atados
export const maco = g => { for (const [x, y, z, r, c] of [[-0.2, 0, 0, 0.15, '#2f7f6a'], [0.22, 0, 0.06, -0.4, '#8d4f93'], [0.02, 0.18, 0.02, 0.7, '#c9742a']]) em(g, x, z, r, () => { g.cbox(0, 0.09, 0, 0.46, 0.17, 0.23, col(c)); g.cbox(0, 0.09, 0, 0.09, 0.178, 0.238, col('#f4efe2')); }, y); };
// Uma coluna de luz por cada ponto [x, y, z], tudo numa peça só
export const colunas = L => { const a = new THREE.CylinderGeometry(0.75, 0.75, 9, 14, 1, true).translate(0, 4.5, 0), P = a.attributes.position, N = a.attributes.normal, U = a.attributes.uv, I = a.index.array, n = P.count, p = new Float32Array(n * 3 * L.length), m = new Float32Array(n * 3 * L.length), u = new Float32Array(n * 2 * L.length), i = new Uint16Array(I.length * L.length); L.forEach(([x, y, z], k) => { for (let j = 0; j < n; j++) { p[(k * n + j) * 3] = P.getX(j) + x; p[(k * n + j) * 3 + 1] = P.getY(j) + y; p[(k * n + j) * 3 + 2] = P.getZ(j) + z; } m.set(N.array, k * n * 3); u.set(U.array, k * n * 2); for (let j = 0; j < I.length; j++) i[k * I.length + j] = I[j] + k * n; }); a.dispose(); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(p, 3)); b.setAttribute('normal', new THREE.BufferAttribute(m, 3)); b.setAttribute('uv', new THREE.BufferAttribute(u, 2)); b.setIndex(new THREE.BufferAttribute(i, 1)); return b; };
// O tilintar de quem apanha
export const tilinta = g => { g.audio.tone?.(990, 1320, 0.1, 0.1, 'triangle'); g.audio.tone?.(1480, 1760, 0.13, 0.09, 'triangle', 0.08); };
