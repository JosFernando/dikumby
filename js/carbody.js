// Carroçarias: junta a ficha do modelo (carros/modelos.js) com o gerador (formas, carro, pormenores, pesados) e guarda
// as geometrias por modelo e nível. Níveis: 0 perto (com interior e vidro transparente), 1 médio, 2 longe (com rodas).
import { PECAS } from './carros/banda.js';
import * as THREE from 'three';
import { SPECS, coresDe } from './carros/modelos.js';
import { Malha, corpo } from './carros/carro.js';
import { luzes, pormenores } from './carros/pormenores.js';
import { camiao, autocarro, buggy } from './carros/pesados.js';
import { rodaPerto } from './carros/rodas.js';

const OBRA = { camiao, autocarro, buggy };
// Escreve em cada bocado de chapa pintada de que peça é (16 + número), para uma porta poder ter outra cor
function numera(geo, P) { const W = geo.attributes.aMat.array, I = geo.index.array; for (const n in PECAS) { const r = P[n]; if (r) for (let i = r[0], e = r[0] + r[1]; i < e; i++) { const k = I[i] * 4; if (W[k + 2] === 1 && W[k + 3] === 0) W[k + 3] = 16 + PECAS[n]; } } }
// Em passos, para poder ser feita aos bocados entre dois fotogramas
function* obra(S, nv) {
  const g = new Malha(); let K; if (S.obra) { yield; K = OBRA[S.obra](g, S, nv); } else { K = corpo(g, S, nv); yield; luzes(g, S, nv, K); yield; pormenores(g, S, nv, K); }
  yield; const geo = g.fecha(), u = geo.userData; if (nv < 2 && !S.obra) numera(geo, u.pecas); u.deck = K.deck; u.roof = K.roof; u.Hm = S.H; u.nivel = nv; u.zA = K.zA; u.portas = S.portas; u.lug = K.lug || []; u.vol = K.vol || null; u.y0 = K.y0 ?? null; geo.computeBoundingSphere(); return geo;
}
export function buildCar(S, nv = 0) { const it = obra(S, nv); for (;;) { const r = it.next(); if (r.done) return r.value; } }

const GEO = new Map(), FILA = new Map();
const guarda = (tipo, nv, g) => { g.userData.tipo = tipo; GEO.set(tipo + nv, g); FILA.delete(tipo + nv); return g; };
export const temGeo = (tipo, nv) => GEO.has(tipo + nv);
export const carGeo = (tipo, nv = 0) => { const k = tipo + nv; let g = GEO.get(k); if (!g) { const it = FILA.get(k); if (it) for (;;) { const r = it.it.next(); if (r.done) { g = guarda(tipo, nv, r.value); break; } } else g = guarda(tipo, nv, buildCar(SPECS[tipo], nv)); } return g; };
// Encomendas: trabalha(ms) adianta-as todos os fotogramas, primeiro as de prazo mais curto (o prazo é a distância à câmara)
export const pedeGeo = (tipo, nv, prazo = 400) => { const k = tipo + nv; if (GEO.has(k)) return; const o = FILA.get(k); if (o) { if (prazo < o.prazo) o.prazo = prazo; } else FILA.set(k, { tipo, nv, prazo, it: obra(SPECS[tipo], nv) }); };
const urgente = () => { let q = null; for (const o of FILA.values()) if (!q || o.prazo < q.prazo) q = o; return q; };
export function trabalha(ms = 3, ate = 1e9) { if (!FILA.size) return false; const t = performance.now(); let q = urgente(); while (q && q.prazo <= ate) { const r = q.it.next(); if (r.done) { guarda(q.tipo, q.nv, r.value); q = urgente(); } if (performance.now() - t > ms) break; } return true; }

// Geometria que usa os mesmos dados de outra, mas só um troço dos índices (ou índices próprios)
export function troco(g, ini, n, indice) { const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(indice || g.index); o.setDrawRange(ini, n); o.boundingSphere = g.boundingSphere; o.userData = g.userData; return o; }
export const buildWheel = () => rodaPerto('raios5');
export { SPECS, coresDe };
