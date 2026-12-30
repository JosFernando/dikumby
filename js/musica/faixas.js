// Os géneros da banda e as músicas do jogo: todas gravadas (lista_discos.js). As bandas sonoras (uso) não aparecem na lista de músicas.
import { DISCOS, cena } from './discos.js';
export const GENEROS = [
  { id: 'kuduro', nome: 'Kuduro', cor: '#ff5a1f', cor2: '#ffd23c', txt: 'Batida rápida, para gastar a sola' },
  { id: 'kizomba', nome: 'Kizomba', cor: '#8c2f5b', cor2: '#f2a65a', txt: 'Devagar, a dois, de noite' },
  { id: 'semba', nome: 'Semba', cor: '#c8361d', cor2: '#f5c542', txt: 'O pai de todos, com dikanza e guitarra' },
  { id: 'afrohouse', nome: 'Afro-house', cor: '#0f7c80', cor2: '#ffb45e', txt: 'Fim de tarde e pista até de manhã' },
  { id: 'tarraxinha', nome: 'Tarraxinha', cor: '#40306e', cor2: '#e0607e', txt: 'Grave fundo, passo curto' },
  { id: 'kazukuta', nome: 'Kazukuta', cor: '#1f8a4c', cor2: '#ffd800', txt: 'Carnaval: latas, bombo e apito' },
  { id: 'rebita', nome: 'Rebita', cor: '#7a4a1e', cor2: '#f0dcae', txt: 'Massemba de salão, com concertina' },
  { id: 'quilapanga', nome: 'Quilapanga', cor: '#2c6e2f', cor2: '#e8d05a', txt: 'Guitarras e ngomas do Norte' },
  { id: 'rap', nome: 'Rap da banda', curto: 'Rap', cor: '#26313d', cor2: '#7fd1c7', txt: 'Rima da esquina, batida gorda' },
];
export const FAIXAS = DISCOS.filter(d => !d.uso);
export const faixa = id => FAIXAS.find(f => f.id === id);
export const doGenero = g => FAIXAS.filter(f => f.g === g);
// Numa coluna de rua, de quintal ou de pista: as do género primeiro e, sendo poucas, as dos ritmos mais chegados. Na festa grande toca-se de tudo, à vez
const PARENTES = { kuduro: ['afrohouse', 'rap'], afrohouse: ['kuduro', 'kizomba'], kizomba: ['tarraxinha', 'semba'], tarraxinha: ['kizomba'], semba: ['rebita', 'kazukuta'], rebita: ['semba', 'kazukuta'], kazukuta: ['rebita', 'semba'], quilapanga: ['semba', 'kazukuta'], rap: ['kuduro', 'afrohouse'] };
export const mistura = g => { const L = doGenero(g); for (const p of PARENTES[g] || []) { if (L.length > 3) break; L.push(...doGenero(p)); } return L; };
export const festa = () => { const G = ['kuduro', 'semba', 'afrohouse', 'kizomba', 'kuduro', 'rebita', 'semba', 'kazukuta', 'rap', 'kizomba', 'quilapanga'], n = {}, L = []; for (const g of G) { const D = doGenero(g), i = n[g] = (n[g] ?? -1) + 1; if (D[i]) L.push(D[i]); } return L; };
// Camas: o fundo baixinho por baixo de quem fala na rádio, às voltas enquanto for preciso. Sem uma própria, serve a música do menu ou a da noite
const cama = (uso, outra) => { const d = cena(uso)[0] || cena(outra)[0]; return d ? { ...d, cama: 1 } : null; };
export const CAMAS = { rua: cama('cama_rua', 'menu'), mansa: cama('cama_mansa', 'noite') };
