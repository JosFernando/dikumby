// A obra de uma carroçaria, em passos: junta a ficha do modelo (modelos.js) com o gerador (formas, carro, pormenores, pesados) e
// devolve só números, sem three, para poder ser feita noutro fio (batechapas.js). Níveis: 0 perto (com interior e vidro
// transparente), 1 médio, 2 longe (com rodas).
import { PECAS } from './formas.js';
import { Malha, corpo } from './carro.js';
import { luzes, pormenores } from './pormenores.js';
import { camiao, autocarro, buggy } from './pesados.js';
import { kart, monolugar } from './corrida.js';

const PESADAS = { camiao, autocarro, buggy, kart, monolugar };
// Escreve em cada bocado de chapa pintada de que peça é (16 + número), para uma porta poder ter outra cor
function numera(q) { const W = q.e, I = q.i, P = q.pecas; for (const n in PECAS) { const r = P[n]; if (r) for (let i = r[0], e = r[0] + r[1]; i < e; i++) { const k = I[i] * 4; if (W[k + 2] === 1 && W[k + 3] === 0) W[k + 3] = 16 + PECAS[n]; } } }
// chapa e tecto são os pontos das curvas (alturas da cintura e do tecto ao longo do carro)
export function* obra(S, nv) {
  const g = new Malha(); let K; if (S.obra) { yield; K = PESADAS[S.obra](g, S, nv); } else { K = corpo(g, S, nv); yield; luzes(g, S, nv, K); yield; pormenores(g, S, nv, K); }
  yield; const q = g.fecha(), F = K.F.S; if (nv < 2 && !S.obra) numera(q); q.chapa = F.deck; q.tecto = F.roof && !F.aberto ? F.roof : null; q.zA = K.zA; q.lug = K.lug || []; q.vol = K.vol || null; q.y0 = K.y0 ?? null; return q;
}
export const inteira = (S, nv) => { const it = obra(S, nv); for (;;) { const r = it.next(); if (r.done) return r.value; } };
