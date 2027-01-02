// Capítulo 3, missão 3: «Alguém especial». Oito partes num só dia: a tarde no quintal (m3_quintal.js), o jantar na Ilha (m3_mesa.js) e a noite (m3_noite.js)
import { QUINTAL } from './m3_quintal.js';
import { MESA3 } from './m3_mesa.js';
import { NOITE } from './m3_noite.js';
export const passos = [...QUINTAL, ...MESA3, ...NOITE];
