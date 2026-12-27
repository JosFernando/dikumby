// As estações de rádio e quem fala nelas. Tudo inventado: nomes, vozes e frequências.
// voz: [altura em Hz, sílabas por segundo, balanço da frase 0..1, rouquidão 0..1]
export const GENTE = {
  buzina: { nome: 'Puto Buzina', voz: [152, 7.4, 0.9, 0.3] }, yola: { nome: 'Mila Cacimbo', voz: [186, 4.7, 0.5, 0.1] }, duda: { nome: 'Duda Maresia', voz: [128, 5.3, 0.6, 0.15] }, belito: { nome: 'Kota Belito', voz: [104, 4.6, 0.7, 0.5] },
  dino: { nome: 'Dino Malembe', voz: [90, 3.4, 0.35, 0.35] }, kaluxa: { nome: 'Mestre Kaluxa', voz: [117, 5.6, 0.95, 0.45] }, nsimba: { nome: 'Mana Nsimba', voz: [198, 5.5, 0.8, 0.2] }, filo: { nome: 'Filó Rima', voz: [208, 6.5, 0.7, 0.12] },
  tina: { nome: 'Tina Microfone', voz: [214, 6.1, 0.55, 0.05] }, zeca: { nome: 'Zeca Rotunda', voz: [142, 7, 0.8, 0.25] }, cacimba: { nome: 'Dona Cacimba', voz: [176, 4.7, 0.7, 0.55] }, anuncio: { nome: 'Publicidade', voz: [136, 6.4, 0.9, 0.1] }, ouvinte: { nome: 'Ouvinte', voz: [165, 6.2, 0.8, 0.3] }, eu: { nome: 'Tu', voz: [130, 5.6, 0.6, 0.15] },
};
export const ESTACOES = [
  { id: 'candonga', nome: 'Rádio Candonga', sub: 'batida rápida', mhz: 88.9, g: 'kuduro', cor: '#e8501f', cor2: '#ffb52e', dj: 'buzina', faixas: ['kd1', 'kd3', 'kd2', 'ah2', 'kd4'], cama: 'rua' },
  { id: 'kianda', nome: 'Kianda FM', sub: 'noites lentas', mhz: 92.3, g: 'kizomba', cor: '#36c5d8', cor2: '#6d5bd0', dj: 'yola', faixas: ['kz2', 'kz1', 'kz4', 'tx2', 'kz3'], cama: 'mansa' },
  { id: 'onda', nome: 'Onda da Baía', sub: 'house de fim de tarde', mhz: 95.7, g: 'afrohouse', cor: '#f0a13a', cor2: '#0e6f86', dj: 'duda', faixas: ['ah1', 'ah3', 'ah2', 'kd2'], cama: 'rua' },
  { id: 'quintal', nome: 'Rádio Quintal', sub: 'semba de domingo', mhz: 98.7, g: 'semba', cor: '#c23b22', cor2: '#e9c46a', dj: 'belito', faixas: ['sb1', 'sb3', 'rb2', 'sb2', 'sb4'], cama: 'mansa' },
  { id: 'malembe', nome: 'Malembe FM', sub: 'tarraxinha sem pressa', mhz: 100.8, g: 'tarraxinha', cor: '#7a3b8f', cor2: '#e76f8a', dj: 'dino', faixas: ['tx1', 'tx3', 'kz2', 'tx2'], cama: 'mansa' },
  { id: 'entrudo', nome: 'Rádio Entrudo', sub: 'Carnaval o ano inteiro', mhz: 103.1, g: 'kazukuta', cor: '#d9a016', cor2: '#1f8a5b', dj: 'kaluxa', faixas: ['kk1', 'rb1', 'kk3', 'kk2', 'rb3'], cama: 'rua' },
  { id: 'mbanza', nome: 'Rádio Mbanza', sub: 'quilapanga e estrada', mhz: 105.6, g: 'quilapanga', cor: '#2f7d4f', cor2: '#f2c14e', dj: 'nsimba', faixas: ['qp1', 'qp3', 'rb2', 'qp2'], cama: 'mansa' },
  { id: 'esquina', nome: 'Esquina FM', sub: 'rap da banda', mhz: 107.7, g: 'rap', cor: '#3d4f6b', cor2: '#d9f24b', dj: 'filo', faixas: ['rp1', 'rp2', 'kd4'], cama: 'rua' },
  { id: 'minha', nome: 'Minha', sub: 'as tuas músicas', mhz: 110, g: null, cor: '#1c1410', cor2: '#f7f1e3', dj: null, faixas: [], cama: null },
];
export const estacao = id => ESTACOES.find(e => e.id === id);
// Uma mistura comprida da pasta «musicas» ganha a sua própria estação, sem locutor. Devolve null se já não houver sítio no mostrador
const VAGAS = [90.6, 94, 97.2, 101.9, 104.4, 106.6], CORES = [['#b8322a', '#f2c14e'], ['#1f6f8b', '#f0a13a'], ['#6b3fa0', '#36c5d8'], ['#2f7d4f', '#e9c46a'], ['#c0561c', '#7ad0c0'], ['#3d4f6b', '#e76f8a']];
export function estacaoDe(f) { const k = ESTACOES.filter(e => e.pasta).length; if (k >= VAGAS.length || estacao(f.id)) return null; const e = { id: f.id, nome: f.artista || f.nome, sub: f.artista ? f.nome : 'da tua pasta de músicas', mhz: VAGAS[k], g: f.g, cor: CORES[k][0], cor2: CORES[k][1], dj: null, faixas: [f.id], cama: null, pasta: true }; ESTACOES.push(e); return e; }
