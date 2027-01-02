// O bebé embrulhado e o berço de baloiço, às peças e inteiro. Servem à casa da família (js/familia/filhos.js) e à missão «A criança» (js/cap3/).
// A criança está deitada ao longo de z, com a cabeça para −z e a cara para +y. O berço tem a cabeceira em −z e a origem no chão.
import { col, shade } from '../geo.js';
import { PELES } from '../perfil/aspecto.js';
const { sin, cos } = Math, TONS = 9, M = '#b98550', m = col(M), e = shade(M, 0.75);
// s: 'f' ou 'm'; p: o tom da pele
export const BEBE = (s, p = 4) => n => {
  const pele = col(PELES[p % TONS + 1]), pano = col(s === 'f' ? '#e8b64a' : '#5fa9b5'); n.sphere(0, 0.09, 0.09, 0.115, 0.1, 0.235, pano, null, 16, 11); n.sphere(0, 0.115, -0.16, 0.079, 0.079, 0.083, pele, null, 16, 12); n.sphere(0, 0.112, -0.182, 0.086, 0.083, 0.078, pano, null, 16, 11); n.sphere(0, 0.196, -0.142, 0.011, 0.009, 0.011, pele, null, 7, 5);
  for (const x of [-1, 1]) { n.cbox(x * 0.028, 0.1905, -0.163, 0.021, 0.003, 0.004, [0.02, 0.012, 0.01]); n.sphere(x * 0.043, 0.176, -0.128, 0.016, 0.01, 0.016, pele.map((v, i) => v * (i ? 0.92 : 1.18)), null, 7, 5); } n.cbox(0, 0.1905, -0.112, 0.02, 0.003, 0.005, [0.16, 0.05, 0.045]);
};
// As peças do berço. Uma ponta: a tábua, os dois pés e a meia-lua em que balança
export const RAIO_B = 0.62;
export const PONTA = (c, z = 0) => { c.cbox(0, 0.42, z, 0.5, 0.36, 0.035, m); for (const x of [-0.24, 0.24]) c.cbox(x, 0.32, z, 0.045, 0.6, 0.045, e); const A = []; for (let i = 0; i <= 8; i++) { const a = (i / 8 - 0.5) * 1.15; A.push([sin(a) * 0.62, 0.64 - cos(a) * 0.62, z]); } c.tube(A, 0.022, 6, e); };
export const LADO = (c, x = 0) => { c.cbox(x, 0.6, 0, 0.035, 0.035, 0.9, m); c.cbox(x, 0.27, 0, 0.035, 0.035, 0.9, m); for (let i = -4; i <= 4; i++) c.cbox(x, 0.435, i * 0.1, 0.014, 0.32, 0.014, m); };
export const FUNDO = c => { c.cbox(0, 0.26, 0, 0.48, 0.03, 0.88, e); };
export const COLCHAO_B = c => { c.cbox(0, 0.31, 0, 0.44, 0.08, 0.84, col('#f6f2e8')); c.sphere(0, 0.36, -0.28, 0.15, 0.045, 0.09, col('#ffffff'), null, 12, 7); };
export const BERCO = c => { PONTA(c, -0.45); PONTA(c, 0.45); LADO(c, -0.25); LADO(c, 0.25); FUNDO(c); COLCHAO_B(c); };
