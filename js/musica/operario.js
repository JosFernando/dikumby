// Operário: fabrica as amostras noutro fio, para o jogo nunca parar à espera do som. Recebe { faz: [nomes], ja } e devolve as contas prontas.
import { faz, R } from './sintese.js';
import { E } from './efeitos.js';
const fila = [], feitas = new Set(); let anda = 0; // um pedido com pressa repete nomes que já estavam na fila: cada um só se faz uma vez
const passo = () => { let n = fila.shift(); while (n && feitas.has(n)) n = fila.shift(); if (!n) { anda = 0; return; } feitas.add(n); try { const x = faz(n, R[n] ? R : E); postMessage({ n, ...x }, [x.a.buffer]); } catch (e) { postMessage({ n, erro: String(e) }); } setTimeout(passo, 0); };
onmessage = e => { const L = e.data.faz || []; if (e.data.ja) fila.unshift(...L); else fila.push(...L); if (!anda) { anda = 1; setTimeout(passo, 0); } };
postMessage({ vivo: 1 });
