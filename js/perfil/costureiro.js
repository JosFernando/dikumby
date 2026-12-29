// Costureiro: faz a malha das pessoas noutro fio (corpo, rosto, roupa por camadas, cabelo), para a rua ganhar gente nova sem o jogo parar.
// Primeiro recebe as peças ({ D, B, F }); depois { k, a: aspecto, nv } e devolve os números prontos, que passam de um fio para o outro sem cópias.
import { poeBlocos, poeFino, poePerto } from './blocos.js';
import { inteira } from './monta.js';
onmessage = e => { const x = e.data; if (x.D) poeBlocos(x.D, x.B); if (x.P) poePerto(x.P); if (x.F) poeFino(x.F); if (!x.k) return; try { const q = inteira(x.a, x.nv); postMessage({ k: x.k, q }, [q.p, q.n, q.f, q.u, q.t, q.j, q.w, q.i].map(a => a.buffer)); } catch (r) { postMessage({ k: x.k, erro: String(r) }); } };
postMessage({ vivo: 1 });
