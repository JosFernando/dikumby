// Quem anda por onde e a que horas: aparência, idade, passo, e se vai sozinho, em grupo ou está parado à conversa.
import { zona } from '../bairros.js';
import { quemHa } from '../people.js';
import { traje } from './multidao.js';
const rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0];
const TIPO = {}; for (const [t, L] of Object.entries({ baixa: 'baixa mutamba ingombota ingombotas kinaxixi maculusso coqueiros bungo valodia independencia martires alta combatentes', calmo: 'alvalade miramar talatona kilamba novavida sequele camama vilaalice clotilde cruzeiro maianga azul futungo benfica estadio autodromo fortaleza cidadela ctt', mar: 'marginal ilha chicala mussulo bispo corimba', porto: 'porto boavista aeroporto', ermo: 'lua expressa mulenvos' })) for (const k of L.split(' ')) TIPO[k] = t; // por bairro (nomes em mapa.js); os outros são 'bairro'
export const tipoZona = (x, z) => TIPO[zona(x, z)?.id] || 'bairro';
// Quanta gente há na rua: [hora, quantidade]; a noite da Ilha e da Baixa demora mais a esvaziar
const DIA = [[0, 0.24], [4.4, 0.2], [5.6, 0.5], [7, 1.1], [9, 1.12], [12, 1], [13.2, 0.78], [15, 0.85], [16.8, 1.18], [19, 1.1], [21, 0.75], [23, 0.4], [24, 0.24]], ZONA = { baixa: 1.15, bairro: 1.15, calmo: 0.85, mar: 1, porto: 0.5, ermo: 0.2 };
export function afluencia(h) { h = ((h % 24) + 24) % 24; for (let i = 1; i < DIA.length; i++) if (h <= DIA[i][0]) { const [a, p] = DIA[i - 1], [b, q] = DIA[i]; return p + (q - p) * (h - a) / (b - a); } return DIA[0][1]; }
export function quantos(g, x, z) { const t = tipoZona(x, z), h = g.sky.hour, noite = h > 20 || h < 3 ? (t === 'mar' || t === 'baixa' ? 1.35 : 1) : 1; return afluencia(h) * ZONA[t] * noite * (g.sky.rain > 0.5 ? 0.55 : g.sky.rain > 0.2 ? 0.8 : 1); }

// Aparências por tipo de gente. Cada uma: [look, idade]
export const GRUPOS = {
  formal: [['p6', 'adulto'], ['p7', 'adulto'], ['p11', 'adulto'], ['p6', 'adulto'], ['p1', 'adulto']],
  jovem: [['p2', 'jovem'], ['p5', 'jovem'], ['p9', 'jovem'], ['p4', 'jovem'], ['p12', 'jovem'], ['p10', 'jovem'], ['p13', 'jovem'], ['p3', 'jovem']],
  povo: [['p0', 'adulto'], ['p1', 'adulto'], ['p2', 'jovem'], ['p4', 'jovem'], ['p8', 'adulto'], ['p9', 'jovem'], ['p12', 'jovem'], ['p13', 'jovem'], ['p11', 'adulto']],
  venda: [['zunga1', 'adulto'], ['zunga2', 'adulto'], ['zunga3', 'adulto']], mama: [['mama1', 'kota'], ['mama2', 'adulto']], kota: [['p0', 'kota'], ['p8', 'kota'], ['mama1', 'kota']], desporto: [['p10', 'jovem'], [traje('p10', '#d9531e', '#15161a'), 'jovem'], [traje('p10', '#2f7f86', '#23262b'), 'adulto'], [traje('p9', '#e8739f', '#1d1f24'), 'jovem'], [traje('p3', '#f2c53d', '#23262b'), 'jovem'], ['p4', 'jovem']],
};
const PESOS = { baixa: { formal: 3.4, jovem: 2.6, povo: 2.4, venda: 1.5, mama: 0.5, kota: 0.4 }, calmo: { formal: 1.4, jovem: 3, povo: 3, venda: 1.2, mama: 0.7, kota: 0.6 }, bairro: { formal: 0.3, jovem: 2.8, povo: 4, venda: 2.2, mama: 1.2, kota: 0.8 }, mar: { formal: 0.7, jovem: 4, povo: 2.4, venda: 1.4, mama: 0.4, kota: 0.4, desporto: 0.4 }, porto: { formal: 0.4, jovem: 1.6, povo: 5, venda: 1.2, mama: 0.2 }, ermo: { jovem: 2, povo: 2, kota: 1 } };
const PASSO = { formal: [1.3, 1.65], jovem: [1.15, 1.55], povo: [1.05, 1.45], venda: [0.9, 1.15], mama: [0.85, 1.05], kota: [0.68, 0.88], desporto: [2.7, 3.3] };
// com: a pessoa com quem anda ou conversa (para não juntar quem não se junta)
const ELEGE = /^eleg[ao]\d/, PAR = ['elega1', 'elega2', 'elega3', 'elega4', 'elega5', 'elega6', 'elega7', 'elega8', 'elego1', 'elego2', 'elego3', 'elego4', 'elego5'];
export function quem(g, x, z, com) {
  const t = tipoZona(x, z), h = g.sky.hour, W = PESOS[t]; let tipo, s = 0; const peso = k => { let w = W[k] || 0; if (k === 'formal') w *= h > 6.3 && h < 19.5 ? 1 : 0.15; if (k === 'venda') w *= h > 5.5 && h < 20 ? 1 : 0.12; if (k === 'mama' || k === 'kota') w *= h > 6 && h < 20.5 ? 1 : 0.15; if (k === 'desporto') w *= h > 5 && h < 8.6 ? 13 : h > 16.5 && h < 19.5 ? 8 : 0.2; if (com) { if (k === 'desporto' || (k === 'venda') !== (com.tipo === 'venda')) w = 0; if (k === com.tipo) w *= 3; } return w; };
  for (const k in W) s += peso(k); let r = Math.random() * s; for (const k in W) { r -= peso(k); if (r <= 0) { tipo = k; break; } } tipo ||= com?.tipo || 'povo'; let [look, idade] = pick(GRUPOS[tipo]); const c = quemHa(g, x, z, tipo); if (c && c.look !== com?.look) { look = c.look; idade = c.idade; } else if (com && look === com.look) [look, idade] = pick(GRUPOS[tipo]); if (com && ELEGE.test(com.look) && !ELEGE.test(look) && Math.random() < 0.8) { const q = quemHa(g, x, z, null, l => PAR.includes(l) && l !== com.look); if (q) { look = q.look; idade = q.idade; } }
  const p = PASSO[tipo], corre = tipo === 'desporto' && !com; let n = 1, parado = false; if (!com && !corre) { const q = Math.random(), noite = h > 20 || h < 5; if (q < (tipo === 'venda' ? 0.1 : noite ? 0.32 : 0.2)) { parado = true; n = 2 + (Math.random() < 0.35 ? 1 : 0) + (Math.random() < 0.12 ? 1 : 0); } else if (q < (tipo === 'venda' ? 0.2 : 0.4)) n = Math.random() < 0.76 ? 2 : 3; else if (q < 0.48) parado = true; if (n === 1 && ELEGE.test(look) && Math.random() < 0.55) n = Math.random() < 0.72 ? 2 : 3; }
  return { look, v: (Math.random() * 6) | 0, escala: idade === 'kota' ? rnd(0.92, 0.98) : rnd(0.94, 1.06), base: rnd(p[0], p[1]), idade, tipo, corre, parado, n };
}
