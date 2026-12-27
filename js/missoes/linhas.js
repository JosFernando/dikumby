// Todas as linhas de história, pela ordem em que aparecem nas listas. Uma linha:
// { id, nome, letra, cor, principal?, solta?, quando?(g, H), constroi?(cidade), carrega?(g, H), missoes: [...] }
// principal: aparece no mapa todo; solta: as missões não esperam umas pelas outras. A forma das missões está em js/mod/missoes.js
import { BANDA } from './banda.js';
import { LUZ } from './luz.js';
export const LINHAS = [LUZ, BANDA];
