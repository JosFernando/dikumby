// Mota de kupapata que não é conduzida: a que fica caída no chão depois de uma pancada (props.js) e a que vida.js
// desenha. O modelo é o da Kissonde 150 do jogador e está em veiculos/modmotas.js.
import { GB } from './geo.js';
import { motaPintada } from './veiculos/modmotas.js';
export const CORES = ['#b3261a', '#1f4f8a', '#1c1d1f'];
export const motoGB = (cor, g = new GB()) => motaPintada('mota', cor, g);
