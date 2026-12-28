// Oficina das carroçarias: quem as faz é o bate-chapas (batechapas.js); o prazo de cada uma é a distância à câmara
import { SPECS } from './modelos.js';
import { obra } from './obra.js';
import { Oficina } from '../oficina.js';
export const oficinaDe = (pronta, tem) => new Oficina({ nome: 'chapa', url: new URL('./batechapas.js', import.meta.url).href, ordem: o => ({ t: o.tipo, nv: o.nv }), faz: o => obra(SPECS[o.tipo], o.nv), pronta: (o, q) => pronta(o.tipo, o.nv, q), tem });
