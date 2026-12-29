// O que é cada letreiro: que género de casa, a que horas abre, quem lá está. E a boca da loja: que pedaço de parede é a porta,
// para calhar por cima da montra ou da janela que o desenho da fachada já lá pinta (js/materials.js, M.facade).
import { rng } from '../util.js';
import { h1 } from './catalogo.js';
import { TIPO } from './frente.js';

const DIA = [6, 22], LOJA = [8, 20];
// t: género (ver salas.js); k: o que se vê da rua; abre: horas (fim acima de 24: fecha de madrugada); fds: fecha ao domingo
const R = (t, k, nome, abre, o = {}) => ({ t, k: TIPO[k], nome, abre, ...o });
export const RAMOS = {
  1: R('cantina', 'prateleiras', 'Cantina da Avó', DIA), 24: R('cantina', 'prateleiras', 'Cantina Mamã Zefa', DIA), 32: R('cantina', 'prateleiras', 'Cantina do Mwata', DIA), 18: R('cantina', 'prateleiras', 'Mercado do Bairro', DIA, { tema: 'mercearia' }), 25: R('cantina', 'prateleiras', 'Recargas e Gelados', [7, 22]), 37: R('cantina', 'prateleiras', 'Gelo e Água Fresca', DIA),
  3: R('cantina', 'prateleiras', 'Padaria Boa Onda', [5.5, 21], { tema: 'padaria' }), 8: R('cantina', 'prateleiras', 'Peixaria da Ilha', [6, 19], { tema: 'peixaria' }), 14: R('cantina', 'prateleiras', 'Gelados Múcua', [9, 23], { tema: 'gelados' }), 21: R('cantina', 'prateleiras', 'Frutas da Zunga', [6, 20], { tema: 'frutas' }),
  2: R('farmacia', 'prateleiras', 'Farmácia Kianda', [7, 23]),
  6: R('comida', 'comida', 'Casa do Funje', [10, 23], { mesa: 'c' }), 28: R('comida', 'comida', 'Mufete da Tia Ana', [10, 23], { mesa: 'c' }), 46: R('comida', 'comida', 'Funje & Calulu', [10, 22], { mesa: 'c' }), 29: R('comida', 'comida', 'Frango Grelhado', [10, 24], { mesa: 'd' }), 13: R('comida', 'comida', 'Café Quissama', [6.5, 21], { mesa: 'b' }), 7: R('comida', 'comida', 'Bar O Imbondeiro', [11, 26], { mesa: 'e', bar: 1 }),
  4: R('salao', 'salao', 'Salão Estrela', LOJA), 30: R('salao', 'salao', 'Barbearia do Zé', [7.5, 21], { homem: 1 }), 31: R('salao', 'salao', 'Tranças da Nela', LOJA),
  12: R('roupa', 'roupa', 'Moda Samakaka', [8.5, 20], { tem: ['mercado', 'boutique', 'praia', 'desporto'] }), 16: R('roupa', 'roupa', 'Alfaiate Muxima', [8, 19], { tem: ['boutique', 'trabalho'] }),
  17: R('oficina', 'oficina', 'Recauchutagem 24h', [0, 24]), 33: R('oficina', 'oficina', 'Pneus Usados', [7, 20]), 45: R('oficina', 'oficina', 'Peças Auto', LOJA), 47: R('oficina', 'oficina', 'Lavagem Auto', [6, 20], { lava: 1 }),
  5: R('hotel', 'balcao', 'Hotel Welwitschia', [0, 24]), 9: R('telefones', 'balcao', 'Telemóveis Kuia', LOJA), 10: R('livros', 'prateleiras', 'Livraria Palanca', [8, 19]), 11: R('banco', 'balcao', 'Banco da Baía', [8, 16]), 19: R('ginasio', 'balcao', 'Ginásio Guerreiro', [5.5, 22]), 20: R('cinema', 'balcao', 'Cine Atlântico', [13, 25]), 22: R('discos', 'prateleiras', 'Discos Semba', [9, 20]), 39: R('fotos', 'balcao', 'Cópias e Fotos', [7.5, 19]),
  // Os do comércio de bairro (js/mod/comercio.js). tema: o que a cantina vende (js/lojas/temas.js)
  48: R('cantina', 'prateleiras', 'Flores do Kwanza', [7, 20], { tema: 'flores' }), 49: R('cantina', 'prateleiras', 'Brinquedos Kandengue', LOJA, { tema: 'brinquedos' }), 50: R('cantina', 'prateleiras', 'Talho do Kota', [7, 19], { tema: 'talho' }), 51: R('cantina', 'prateleiras', 'Cantina da Esquina', DIA), 53: R('cantina', 'prateleiras', 'Padaria Sol Nascente', [5.5, 21], { tema: 'padaria' }),
  64: R('cantina', 'prateleiras', 'Gelados Imbondeiro', [9, 23], { tema: 'gelados' }), 69: R('cantina', 'prateleiras', 'Mini-mercado da Banda', DIA, { tema: 'mercearia' }), 70: R('cantina', 'prateleiras', 'Frutas da Huíla', [6, 20], { tema: 'frutas' }), 71: R('cantina', 'prateleiras', 'Peixaria Cachucho', [6, 19], { tema: 'peixaria' }),
  52: R('farmacia', 'prateleiras', 'Farmácia Mulemba', [0, 24]), 54: R('comida', 'comida', 'Pastelaria Doce Coco', [6.5, 21], { mesa: 'b' }), 61: R('comida', 'comida', 'Café da Mutamba', [6.5, 22], { mesa: 'b' }), 62: R('comida', 'comida', 'Churrasco Brasa Viva', [10, 24], { mesa: 'd' }), 63: R('comida', 'comida', 'Muamba & Companhia', [10, 23], { mesa: 'c' }),
  55: R('roupa', 'roupa', 'Panos da Samba', [8.5, 20], { tem: ['mercado', 'boutique'] }), 56: R('roupa', 'roupa', 'Sapataria Pé Leve', [8.5, 20], { tem: ['desporto', 'trabalho', 'praia'] }), 57: R('roupa', 'roupa', 'Desporto Palanca', [8.5, 20], { tem: ['desporto', 'praia'] }),
  58: R('salao', 'salao', 'Salão Ginga', LOJA), 59: R('salao', 'salao', 'Barbearia Risca Certa', [7.5, 21], { homem: 1 }), 60: R('telefones', 'balcao', 'Telefones Bué', LOJA), 65: R('ginasio', 'balcao', 'Ginásio Força Kwanza', [5.5, 22]), 66: R('livros', 'prateleiras', 'Livraria Sekulu', [8, 19]), 67: R('moveis', 'balcao', 'Móveis Kubico', [8.5, 20]), 68: R('ferragem', 'prateleiras', 'Ferragem Bom Alicerce', [6.5, 19]),
};
// Cores de cada loja: parede de dentro, faixa (também a grade da porta e os aros), chão
const CORES = [['#e2e6df', '#0e7f8f', '#b7b2a4'], ['#eadfc4', '#c8391f', '#a89a82'], ['#dfe9ee', '#2a6fb0', '#b8a98c'], ['#f0e2b8', '#d98a1a', '#a89a82'], ['#e3e8d8', '#2f8f5a', '#b9b4a6'], ['#e8dcc8', '#7a4a9a', '#a08f78'], ['#f1e4da', '#b0506a', '#a39a8c'], ['#e6e2d2', '#4a5a66', '#9f9a8c']];

export const aberta = (l, h) => { const [a, b] = l.abre; return (h >= a && h < b) || h + 24 < b; };
// A que horas abre, para o aviso à porta
export const horas = l => `abre às ${Math.floor(l.abre[0])}h${l.abre[0] % 1 ? '30' : ''}`;

// Que pedaço de parede é a porta: { x, y, z, nx, nz, w (meia largura), h, rolo }
export function boca(p) {
  if (p.f) return { x: p.f.x, y: p.y0, z: p.f.z, nx: p.f.nx, nz: p.f.nz, w: p.rolo[0], h: 1.95, rolo: true };
  const M = p.m; if (!M) return { x: p.x - p.nx * 0.17, y: p.y0, z: p.z - p.nz * 0.17, nx: p.nx, nz: p.nz, w: 1, h: Math.min(2.2, p.y - p.h / 2 - p.y0 - 0.08), rolo: false };
  const n = Math.max(1, Math.round(M.l / M.bw)), c = M.l / n, y = Math.max(M.y0, p.y0), cima = p.y - p.h / 2 - y - 0.1, casa = M.st > 4.5 && M.st < 6.5, s = M.sd * 17; let j = Math.min(n - 1, Math.max(0, Math.floor(M.u / c))), w, h;
  if (casa) { let m = 9; for (let k = 0; k < n; k++) { const d = Math.abs((k + 0.5) * c - M.u) / c, q = d + (h1(Math.fround(k + s), Math.fround(s)) < 0.34 ? 0 : 0.35); if (d < 0.8 && q < m) { m = q; j = k; } } w = Math.min(1.3, 0.37 * c - 0.03); h = Math.min(2.2, cima); } else if (M.st < 3.5) { w = Math.min(1.75, 0.44 * c - 0.07); h = Math.min(0.74 * M.fh - 0.07, cima); } else { w = 1.3; h = Math.min(2.4, cima); }
  const u = (j + 0.5) * c; return { x: M.x + M.dx * u, y, z: M.z + M.dz * u, nx: M.nx, nz: M.nz, w, h: Math.max(1.8, h), rolo: false };
}

// As lojas todas da rua, já com porta, cores e horário. Quem está ao balcão escolhe-se ao entrar (gente.js)
export function lojasDaRua(c) {
  const L = []; c.placas.forEach((p, i) => { const r = RAMOS[p.i]; if (!r || c.sagrado(p.x, p.z)) return; const b = boca(p), q = rng(7919 + i * 31), [parede, faixa, chao] = CORES[(q() * CORES.length) | 0]; L.push({ ...r, n: L.length, i, id: 'r' + i, placa: p.i, bairro: p.bairro, b, x: b.x + b.nx * 1.1, z: b.z + b.nz * 1.1, y: b.y, nx: b.nx, nz: b.nz, yaw: Math.atan2(b.nx, b.nz), parede, faixa, chao, toldo: faixa, D: 3.4 + q() * 1.2, sd: q() }); }); return L;
}
