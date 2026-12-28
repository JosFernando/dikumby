// Todas as linhas de história, pela ordem em que aparecem nas listas. Uma linha:
// { id, nome, letra, cor, principal?, solta?, quando?(g, H), constroi?(cidade), salas?(n), passa?(g, H), carrega?(g, H), missoes: [...] }
// principal: aparece no mapa todo; solta: as missões não esperam umas pelas outras. A forma das missões está em js/mod/missoes.js
// ERGUE é a ordem de construção: as antigas primeiro, porque os números ao acaso da cidade têm de sair sempre iguais.
import { BANDA } from './banda.js';
import { LUZ } from './luz.js';
import { GOLPE } from './kixikila.js';
export const LINHAS = [GOLPE, LUZ, BANDA], ERGUE = [LUZ, BANDA, GOLPE];
