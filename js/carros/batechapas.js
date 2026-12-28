// Bate-chapas: faz as carroçarias noutro fio, para o jogo não parar cada vez que aparece um modelo novo. Recebe { k, t: modelo, nv } e
// devolve os números prontos, que passam de um fio para o outro sem cópias.
import { SPECS } from './modelos.js';
import { inteira } from './obra.js';
onmessage = e => { const { k, t, nv } = e.data; try { const q = inteira(SPECS[t], nv); postMessage({ k, q }, [q.p, q.n, q.u, q.c, q.e, q.i].map(a => a.buffer)); } catch (x) { postMessage({ k, erro: String(x) }); } };
postMessage({ vivo: 1 });
