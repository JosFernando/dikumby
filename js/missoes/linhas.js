// Todas as linhas de história, pela ordem em que aparecem nas listas. Uma linha:
// { id, nome, letra, cor, principal?, solta?, quando?(g, H), constroi?(cidade), salas?(n), passa?(g, H), carrega?(g, H), missoes: [...] }
// principal: aparece no mapa todo; solta: as missões não esperam umas pelas outras. A forma das missões está em js/mod/missoes.js
// ERGUE é a ordem de construção: as antigas primeiro, porque os números ao acaso da cidade têm de sair sempre iguais.
import { BANDA } from './banda.js';
import { LUZ } from './luz.js';
import { GOLPE } from './kixikila.js';
import { casamento } from './casar.js';
import { aurora, muda } from './aurora.js';
import { VIDA } from '../trilhos/linha.js';
import { CAP1 } from '../cap1/linha.js';
import { CAP2 } from '../cap2/linha.js';
import { CAP3 } from '../cap3/linha.js';
// Os dois últimos passos de «Formar família»: abrem quando a vida o permite (js/vida/capitulos.js)
const CASAR = { id: 'casar', nome: 'Formar família', letra: '♥', cor: '#b3203f', principal: true, historia: true, solta: true, passa: muda, missoes: [casamento, aurora] };
export const LINHAS = [CAP1, CAP2, CAP3, GOLPE, VIDA, CASAR, LUZ, BANDA], ERGUE = [LUZ, BANDA, GOLPE, CASAR, VIDA];
