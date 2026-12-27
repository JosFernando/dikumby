// Carros da banda: cada um com a sua cara. A porta que veio de outro carro, o remendo de betume à espera de tinta, a roda sem
// tampão, o farol cego, a mola cortada com jantes de respeito, a frase no vidro e o autocolante na porta.
// Sai tudo de um número (a semente, tirada do modelo, da matrícula e da cor): o mesmo carro é sempre o mesmo, de longe e de perto.
import * as THREE from 'three';
// Peças da chapa que podem ter cor própria. O número vai escrito nos vértices (carbody.js) e a cor em uPec (materials.js)
export const PECAS = { capo: 1, mala: 2, pfe: 3, pfd: 4, pte: 5, ptd: 6, pcf: 7, pct: 8 };
export const sementeDe = (tipo, placa, cor) => { const t = `${tipo}|${placa}|${cor}`; let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h ^ h >>> 15) >>> 0 || 1; };
const sorteio = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Quanto acontece a cada modelo: chapa de outra cor, betume, tampões, mola cortada, farol cego, frase no vidro, autocolante na porta
const CASOS = {
  hatchv: [0.34, 0.42, 0.42, 0.16, 0.16, 0.42, 0.3], vizinho: [0.3, 0.36, 0.36, 0.2, 0.14, 0.4, 0.5], bolinha: [0.3, 0.34, 0.34, 0.2, 0.14, 0.36, 0.46], kota: [0.2, 0.28, 0.3, 0.22, 0.1, 0.3, 0.18], cupe: [0.1, 0.18, 0, 0.42, 0.05, 0.2, 0.04],
  pickups: [0.28, 0.36, 0, 0, 0.14, 0.2, 0], jipe: [0.1, 0.18, 0, 0, 0.08, 0, 0], candongo: [0.2, 0.34, 0, 0, 0.14, 0, 0], furgao: [0.14, 0.2, 0, 0, 0.08, 0, 0], camiao: [0, 0.3, 0, 0, 0.12, 0, 0],
  hatch: [0.05, 0.06, 0.14, 0.07, 0.03, 0.2, 0.08], sedan: [0.04, 0.05, 0.07, 0.08, 0.02, 0.12, 0.05], break: [0.05, 0.07, 0, 0, 0.03, 0.18, 0.08], salto: [0.03, 0.04, 0.18, 0.03, 0.03, 0.14, 0.62], cubico: [0.02, 0.03, 0.06, 0.05, 0.02, 0.24, 0.1],
};
const OUTRAS = ['#e6e2d6', '#8e9397', '#2b3f66', '#7c1f1d', '#2c5a3c', '#c49a34', '#39393b', '#b7ae98', '#4d7ba0', '#8a4c2c'], VIDRO = [0, 1, 2, 4, 5, 6, 7, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19], JANTES = [['multi', [1.15, 1.15, 1.17]], ['profunda', [1.12, 1.12, 1.14]], ['turbina', [1.05, 0.8, 0.36]], ['multi', [0.14, 0.14, 0.15]], ['profunda', [1.05, 0.82, 0.4]]].map(([a, c]) => [a, new THREE.Color(...c)]), ACO = new THREE.Color(0.62, 0.62, 0.64);
export const APPS = ['a:bazei', 'a:vemso'];
// null: carro sem nada de especial
export function cara(tipo, S, s) {
  const Q = CASOS[tipo]; if (!Q || !s) return null; const r = sorteio(s), q = L => L[(r() * L.length) | 0], [chapa, betume, tampa, mola, cego, frase, porta] = Q, c = { pec: [], man: [], rodas: null, jante: null, baixa: 0, cego: 0, sem: false, frase: -1, porta: null };
  if (r() < chapa) { const N = ['capo', 'mala', 'pfe', 'pfd', 'pfe', 'pfd', ...(S.portas?.length > 1 ? ['pte', 'ptd', 'pte', 'ptd'] : [])], k = r() < 0.3 ? 2 : 1, cor = q(OUTRAS); for (let i = 0; i < k; i++) { const n = q(N); if (!c.pec.some(e => e[0] === n)) c.pec.push([n, i && r() < 0.6 ? q(OUTRAS) : cor]); } c.sem = r() < 0.17; }
  if (r() < betume) { const n = 1 + ((r() * 2.7) | 0); for (let i = 0; i < n; i++) c.man.push([(r() - 0.5) * S.L * 0.84, 0.36 + r() * 0.46, (r() < 0.5 ? -1 : 1) * (0.13 + r() * r() * 0.26), r() * 40]); }
  if (r() < mola) { c.baixa = 0.032 + r() * 0.022; c.jante = q(JANTES); } else if (r() < tampa) { const velho = S.aro === 'calota'; c.rodas = [0, 1, 2, 3].map(() => r() < (velho ? 0.55 : 0.3) ? ACO : null); if (!c.rodas.some(Boolean)) c.rodas[(r() * 4) | 0] = ACO; }
  if (r() < cego) c.cego = r() < 0.5 ? 1 : 2; if (r() < frase) c.frase = q(VIDRO); if (r() < porta) c.porta = tipo === 'salto' ? q(APPS) : (tipo === 'vizinho' || tipo === 'bolinha') && r() < 0.62 ? 'a:gira' : q(['a:vende', 'a:familia', 'a:familia', 'a:banda', 'a:banda']);
  return c;
}
