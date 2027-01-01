// Carroçarias: guarda as geometrias por modelo e nível. As contas são feitas em carros/obra.js, quase sempre noutro fio
// (carros/oficina.js). Níveis: 0 perto (com interior e vidro transparente), 1 médio, 2 longe (com rodas).
import * as THREE from 'three';
import { SPECS, coresDe } from './carros/modelos.js';
import { curva } from './carros/formas.js';
import { inteira } from './carros/obra.js';
import { oficinaDe } from './carros/oficina.js';
import { rodaPerto } from './carros/rodas.js';

// Dá corpo aos números de uma obra
function veste(S, nv, q) {
  const g = new THREE.BufferGeometry(), a = (nome, v, n) => g.setAttribute(nome, new THREE.BufferAttribute(v, n)), [x, y, z, r] = q.esfera; a('position', q.p, 3); a('normal', q.n, 3); a('uv', q.u, 2); a('color', q.c, 3); a('aMat', q.e, 4); g.setIndex(new THREE.BufferAttribute(q.i, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r); g.boundingBox = new THREE.Box3(new THREE.Vector3(...q.caixa[0]), new THREE.Vector3(...q.caixa[1]));
  g.userData = { pecas: q.pecas, vidros: q.vidros, nOp: q.nOp, total: q.total, deck: curva(q.chapa), roof: q.tecto ? curva(q.tecto) : false, Hm: S.H, nivel: nv, zA: q.zA, portas: S.portas, lug: q.lug, vol: q.vol, y0: q.y0 }; return g;
}
export const buildCar = (S, nv = 0) => veste(S, nv, inteira(S, nv));

const GEO = new Map(), guarda = (tipo, nv, q) => { const g = veste(SPECS[tipo], nv, q); g.userData.tipo = tipo; GEO.set(tipo + nv, g); return g; };
export const temGeo = (tipo, nv) => GEO.has(tipo + nv);
export const oficina = oficinaDe(guarda, k => GEO.has(k));
export const carGeo = (tipo, nv = 0) => GEO.get(tipo + nv) || guarda(tipo, nv, oficina.ja(tipo + nv, { tipo, nv }));
export const pedeGeo = (tipo, nv, prazo = 400) => { const k = tipo + nv; if (!GEO.has(k)) oficina.pede(k, { tipo, nv }, prazo); };
export const trabalha = (ms, ate) => oficina.adianta(ms, ate);
// Todos os modelos, os mais vulgares primeiro. Pede-se logo ao carregar: enquanto a cidade se faz aqui, o bate-chapas faz os carros
const VULGARES = ['candongo', 'salto', 'bolinha', 'vizinho', 'hatch', 'sedan', 'planalto', 'suv', 'pickup', 'hatchv', 'candongonovo', 'taxi', 'crossover', 'mini', 'kota', 'policia', 'jipe', 'furgao', 'break', 'camiao'];
export function encomenda() { VULGARES.forEach((t, i) => { pedeGeo(t, 2, 500 + i); pedeGeo(t, 1, 600 + i * 2); }); Object.keys(SPECS).forEach((t, i) => { if (SPECS[t].pista) return; /* os do autódromo só se fazem quando lá se vai */ pedeGeo(t, 2, 560 + i); pedeGeo(t, 1, 720 + i); }); }

// Geometria que usa os mesmos dados de outra, mas só um troço dos índices (ou índices próprios)
export function troco(g, ini, n, indice) { const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(indice || g.index); o.setDrawRange(ini, n); o.boundingSphere = g.boundingSphere; o.userData = g.userData; return o; }
export const buildWheel = () => rodaPerto('raios5');
export { SPECS, coresDe };
