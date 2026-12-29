// Dá corpo aos números de uma pessoa (monta.js) e trata das encomendas ao costureiro, que os faz noutro fio
import * as THREE from 'three';
import { Oficina } from '../oficina.js';
import { crus } from './blocos.js';
import { inteira, passos } from './monta.js';

export function veste(o) {
  const g = new THREE.BufferGeometry(), A = (n, b, k, N) => g.setAttribute(n, new THREE.BufferAttribute(b, k, N)); A('position', o.p, 3, false); A('normal', o.n, 4, true); A('uv', o.u, 2, true); A('aT', o.t, 2, true); A('aF', o.f, 4, false); A('skinIndex', o.j, 4, false); A('skinWeight', o.w, 4, true); g.setIndex(new THREE.BufferAttribute(o.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.7); return g;
}
export const monta = (a, nv) => veste(inteira(a, nv));
// Cada encomenda leva o aspecto (a) e o nível de detalhe (nv: 0 fino, 1 perto, 2 longe). Ao chegar, o costureiro recebe a sua cópia das peças
let costura = null;
export const costuraDe = (pronta, tem) => costura = new Oficina({ nome: 'costura', url: new URL('./costureiro.js', import.meta.url).href, abre: w => w.postMessage(crus()), ordem: o => ({ a: o.a, nv: o.nv }), faz: o => passos(o.a, o.nv), pronta, tem });
// As peças de perto e as finas chegaram depois dele: também lhe fazem falta
export const chegouPerto = () => costura?.w?.postMessage({ P: crus().P }), chegouFino = () => costura?.w?.postMessage({ F: crus().F });
// A mesma pessoa com melhor malha: muda-se por dentro, e quem já a tem vestida nem dá por isso
export function troca(g, q) { const n = veste(q); g.dispose(); for (const k in n.attributes) g.setAttribute(k, n.attributes[k]); g.setIndex(n.index); }
