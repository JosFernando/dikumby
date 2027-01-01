// Que carros andam (ou estão estacionados) em cada sítio e a cada hora. Os bairros mudam de nome e de lugar com o mapa:
// aqui só conta o nome que bairros.js dá à zona.
import { zona } from '../bairros.js';
import { SPECS } from './modelos.js';

// Peso de cada modelo por tipo de bairro
const PESOS = {
  centro: { kalandula: 0.5, restinga: 0.3, batuque: 0.6, fortaleza: 1, negra: 1, raio: 0.9, bravo: 0.8, candongo: 17, candongonovo: 8, taxi: 5, salto: 17, esperto: 9, malinha: 8, cabrito: 2.5, bolinha: 7, vizinho: 6, cubico: 3.5, planalto: 7, domingo: 0.5, ceu: 0.5, brisa: 0.4, hatch: 5, sedan: 6, mini: 1.5, crossover: 5, suv: 5, hatchv: 5, kota: 3.5, break: 4, electrico: 2, executivo: 3, pickup: 5, furgao: 4, autocarro: 3.4, minibus: 2.5, camiao: 1.6, policia: 1.4, sport: 1.2, cupe: 1, suvluxo: 1.8, valores: 0.6, ambulancia: 0.4, lixo: 0.3 },
  popular: { candongo: 26, vizinho: 14, bolinha: 13, salto: 12, esperto: 5, malinha: 7, cabrito: 1.5, cubico: 4, planalto: 2, domingo: 0.4, ceu: 0.2, hatchv: 9, kota: 5, hatch: 4, pickups: 7, mini: 1, jipe: 4, sedan: 4, candongonovo: 5, pickup: 4, cupe: 2.4, furgao: 4, camiao: 2.6, break: 4, cisterna: 1.6, lixo: 0.8, minibus: 2, rua: 0.8, taxi: 2, policia: 0.6 },
  rico: { kalandula: 1.6, restinga: 1.1, trovoada: 0.35, batuque: 1.6, fortaleza: 3.4, negra: 3.6, raio: 2.2, bravo: 2, suv: 12, suvluxo: 11, planalto: 13, crossover: 10, salto: 7, esperto: 6, malinha: 2, cabrito: 5, bolinha: 2, cubico: 2, brisa: 1.8, ceu: 1.6, domingo: 1.1, executivo: 9, sedan: 8, electrico: 4, sport: 3, pickup: 9, mini: 3, hatch: 3, candongonovo: 4, candongo: 3, taxi: 5, super: 0.8, cupe: 1.6, policia: 1.2, furgao: 2, limusina: 0.4 },
  novo: { batuque: 0.5, negra: 0.8, raio: 0.8, bravo: 0.8, fortaleza: 0.4, salto: 18, esperto: 9, malinha: 9, cabrito: 2.5, bolinha: 6, vizinho: 5, cubico: 6, planalto: 6, ceu: 0.6, domingo: 0.3, brisa: 0.3, sedan: 7, hatch: 6, crossover: 7, break: 5, candongonovo: 9, candongo: 9, mini: 2, suv: 5, autocarro: 4, taxi: 5, pickup: 4, hatchv: 6, minibus: 3, electrico: 2.5, furgao: 3, camiao: 1.4, kota: 2, policia: 0.6 },
  porto: { camiao: 12, contentor: 14, basculante: 6, cisterna: 5, pickups: 8, furgao: 9, pickup: 7, candongo: 8, bolinha: 4, vizinho: 3, salto: 5, malinha: 2, planalto: 2, cubico: 1.5, reboque: 2, hatchv: 3, sedan: 3, jipe: 3, valores: 0.8, autocarro: 1.6, minibus: 2 },
  campo: { bravo: 3, planalto: 10, cabrito: 7, bolinha: 3, vizinho: 2, cubico: 1, pickup: 14, jipe: 12, candongo: 10, camiao: 8, basculante: 4, pickups: 8, suv: 5, cisterna: 4, hatchv: 3, candongonovo: 4, contentor: 3, crossover: 3 },
  praia: { kalandula: 1.3, restinga: 2, trovoada: 0.25, batuque: 1.8, fortaleza: 2, negra: 2, raio: 1.3, bravo: 2.2, ceu: 3.2, domingo: 2.6, brisa: 2.4, planalto: 7, cabrito: 6, esperto: 5, salto: 8, malinha: 2, bolinha: 4, vizinho: 3, cubico: 3, suv: 7, crossover: 6, mini: 3, hatch: 3, taxi: 4, buggy: 5, jipe: 6, sport: 4, sedan: 6, suvluxo: 5, candongo: 6, candongonovo: 4, pickup: 5, cupe: 3, electrico: 3, autocarro: 1 },
};
const QUANTOS = { centro: 1.15, popular: 1, rico: 0.95, novo: 0.95, porto: 0.95, campo: 0.4, praia: 0.8 };
const TIPO = [[/porto|industr|viana|cacuaco|boavista/i, 'porto'], [/ilha|mussulo|chicala|cabo/i, 'praia'], [/talatona|miramar|alvalade|cidade alta|benfica|nova vida/i, 'rico'], [/kilamba|zango|sequele|centralidade|camama|precol|ctt/i, 'novo'],
  [/sambizanga|cazenga|rangel|catambor|hoji|samba|golfe|palanca|prenda|musseque|congolenses|s[ãa]o paulo|vila alice|oper[áa]rio|mabor|cuca|patr[íi]cio|mar[çc]al|tri[âa]ngulo|tala-hady|terra nova|popular|calemba|cassequel|rocha|bita|kikolo|nelito|corimba|mulenvos/i, 'popular'], [/serra|miradouro|qui[çs]ama|barra|catete/i, 'campo']];
const memo = new Map();
export function bairro(x, z) { const n = zona(x, z)?.[0]; if (!n) return 'centro'; let t = memo.get(n); if (!t) { t = 'centro'; for (const [r, k] of TIPO) if (r.test(n)) { t = k; break; } memo.set(n, t); } return t; }

// Horas: noite, manhã de ponta, dia, tarde de ponta, serão
export const periodo = h => h < 5 || h >= 22.5 ? 'noite' : h < 9.2 ? 'manha' : h < 16.3 ? 'dia' : h < 19.6 ? 'tarde' : 'serao';
export const ponta = h => h > 6.3 && h < 9.2 || h > 16.3 && h < 19.6;
const HORA = { noite: { candongo: 0.3, candongonovo: 0.4, camiao: 0.4, contentor: 0.5, autocarro: 0.05, minibus: 0.1, taxi: 2, salto: 1.6, sport: 2, rua: 5, policia: 2.5, lixo: 6, furgao: 0.3, basculante: 0.1, valores: 0 }, manha: { candongo: 1.5, candongonovo: 1.5, autocarro: 1.6, minibus: 1.7, lixo: 2.4 }, dia: {}, tarde: { candongo: 1.4, candongonovo: 1.4, autocarro: 1.5 }, serao: { candongo: 0.8, taxi: 1.5, salto: 1.3, brisa: 1.6, sport: 1.5, camiao: 0.6, rua: 2, kalandula: 1.6, restinga: 1.7, trovoada: 2, batuque: 1.8 } };
const DENS = { noite: 0.42, manha: 1.4, dia: 1, tarde: 1.45, serao: 0.85 };
export const densidade = (x, z, h) => (QUANTOS[bairro(x, z)] || 1) * DENS[periodo(h)];

// Não ficam parados na rua: os de serviço e os grandes (camiões só na zona do porto)
const SO_ANDA = new Set(['autocarro', 'minibus', 'limusina', 'policia', 'policiaSUV', 'ambulancia', 'bombeiros', 'valores', 'lixo', 'super', 'trovoada', 'contentor', 'basculante', 'cisterna', 'camiao', 'reboque']);
const tabelas = new Map();
function tabela(b, p, parado) {
  const k = b + p + (parado ? 1 : 0); let t = tabelas.get(k); if (t) return t; t = { n: [], w: [], s: 0 }; const H = HORA[p] || {}; for (const m in PESOS[b]) { if (!SPECS[m] || (parado && SO_ANDA.has(m) && !(b === 'porto' && m === 'camiao'))) continue; const w = PESOS[b][m] * (parado ? (m.startsWith('candongo') ? 0.35 : 1) : H[m] ?? 1); if (w <= 0) continue; t.s += w; t.n.push(m); t.w.push(t.s); } tabelas.set(k, t); return t;
}
// r: número entre 0 e 1 (para as vagas é sempre o mesmo por lugar)
export function escolhe(x, z, h, parado = false, r = Math.random()) { const t = tabela(bairro(x, z), periodo(h), parado), v = r * t.s; for (let i = 0; i < t.w.length; i++) if (v < t.w[i]) return t.n[i]; return t.n[0]; }
