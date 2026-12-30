// As estações de rádio e quem fala nelas. Tudo inventado: nomes, vozes e frequências.
// Cada um tem a sua voz gravada (falas.js, lista_falas.js)
export const GENTE = {
  buzina: 'Puto Buzina', yola: 'Mila Cacimbo', duda: 'Duda Maresia', belito: 'Kota Belito', dino: 'Dino Malembe', kaluxa: 'Mestre Kaluxa', nsimba: 'Mana Nsimba', filo: 'Filó Rima',
  tina: 'Tina Microfone', zeca: 'Zeca Rotunda', cacimba: 'Dona Cacimba', anuncio: 'Publicidade', concurso: 'Concurso da rádio', ouvinte: 'Ouvinte', ouvinta: 'Ouvinte',
};
export const ESTACOES = [
  { id: 'candonga', nome: 'Rádio Candonga', sub: 'batida rápida', mhz: 88.9, g: 'kuduro', cor: '#e8501f', cor2: '#ffb52e', dj: 'buzina', faixas: ['ah_fimtarde', 'kk_lata'], cama: 'rua' },
  { id: 'kianda', nome: 'Kianda FM', sub: 'noites lentas', mhz: 92.3, g: 'kizomba', cor: '#36c5d8', cor2: '#6d5bd0', dj: 'yola', faixas: ['tx_malembe', 'sb_saudade'], cama: 'mansa' },
  { id: 'onda', nome: 'Onda da Baía', sub: 'house de fim de tarde', mhz: 95.7, g: 'afrohouse', cor: '#f0a13a', cor2: '#0e6f86', dj: 'duda', faixas: ['kd_chapa', 'kz_varanda'], cama: 'rua' },
  { id: 'quintal', nome: 'Rádio Quintal', sub: 'semba de domingo', mhz: 98.7, g: 'semba', cor: '#c23b22', cor2: '#e9c46a', dj: 'belito', faixas: ['rb_salao', 'kz_candeeiro'], cama: 'mansa' },
  { id: 'malembe', nome: 'Malembe FM', sub: 'tarraxinha sem pressa', mhz: 100.8, g: 'tarraxinha', cor: '#7a3b8f', cor2: '#e76f8a', dj: 'dino', faixas: ['kz_candeeiro', 'kz_varanda'], cama: 'mansa' },
  { id: 'entrudo', nome: 'Rádio Entrudo', sub: 'Carnaval o ano inteiro', mhz: 103.1, g: 'kazukuta', cor: '#d9a016', cor2: '#1f8a5b', dj: 'kaluxa', faixas: ['rb_salao', 'qp_norte', 'sb_domingo'], cama: 'rua' },
  { id: 'mbanza', nome: 'Rádio Mbanza', sub: 'quilapanga e estrada', mhz: 105.6, g: 'quilapanga', cor: '#2f7d4f', cor2: '#f2c14e', dj: 'nsimba', faixas: ['sb_domingo', 'rb_salao', 'kk_lata'], cama: 'mansa' },
  { id: 'esquina', nome: 'Esquina FM', sub: 'rap da banda', mhz: 107.7, g: 'rap', cor: '#3d4f6b', cor2: '#d9f24b', dj: 'filo', faixas: ['kd_poeira', 'ah_fimtarde'], cama: 'rua' },
  { id: 'minha', nome: 'Minha', sub: 'as tuas músicas', mhz: 110, g: null, cor: '#1c1410', cor2: '#f7f1e3', dj: null, faixas: [], cama: null },
];
export const estacao = id => ESTACOES.find(e => e.id === id);
// Uma mistura comprida da pasta «musicas» ganha a sua própria estação, sem locutor. Devolve null se já não houver sítio no mostrador
const VAGAS = [90.6, 94, 97.2, 101.9, 104.4, 106.6], CORES = [['#b8322a', '#f2c14e'], ['#1f6f8b', '#f0a13a'], ['#6b3fa0', '#36c5d8'], ['#2f7d4f', '#e9c46a'], ['#c0561c', '#7ad0c0'], ['#3d4f6b', '#e76f8a']];
export function estacaoDe(f) { const k = ESTACOES.filter(e => e.pasta).length; if (k >= VAGAS.length || estacao(f.id)) return null; const e = { id: f.id, nome: f.artista || f.nome, sub: f.artista ? f.nome : 'da tua pasta de músicas', mhz: VAGAS[k], g: f.g, cor: CORES[k][0], cor2: CORES[k][1], dj: null, faixas: [f.id], cama: null, pasta: true }; ESTACOES.push(e); return e; }
