// O mapa de Luanda em dados: costa, planalto, grelhas de ruas, estradas, nomes e bairros.
// Feito a partir da geografia verdadeira (dados © colaboradores do OpenStreetMap, licença ODbL) e encolhido:
// o centro está a cerca de 1:2,3 e as distâncias para fora do centro são mais apertadas, sempre pela ordem real.
// O norte do jogo (−z) é o rumo da Marginal: 56° a contar do norte verdadeiro.
import { clamp, lerp, smooth, sampleSpline } from './util.js';
import { HIPER } from './marcas.js';

export const SEA = -1.8;                                   // nível médio do mar
export const OX = -960, OZ = -1040, LADO = 2560;           // canto noroeste e lado do mundo, em metros
export const FX = OX + LADO, FZ = OZ + LADO;               // cantos opostos: 1600, 1520
export const N = 400, CELL = LADO / N;                     // malha do terreno
export const NORTE = 56 * Math.PI / 180;                   // rumo verdadeiro de −z
export const uvMundo = p => `((${p}-vec2(${OX.toFixed(1)},${OZ.toFixed(1)}))/${LADO.toFixed(1)})`; // GLSL

// 1 na baía de Luanda, entre a Ilha e a Marginal, e 0 no resto do mar, com a mudança à boca da baía. É só aí que a Grande Kalema mexe na água
export const baia = (x, z) => x < -665 || x > -110 || z < -545 || z > 470 ? 0 : smooth(-665, -640, x) * (1 - smooth(-140, -110, x)) * smooth(-545, -400, z) * (1 - smooth(430, 470, z));
export const BAIA_GLSL = 'float baia(vec2 p){ return smoothstep(-665.,-640.,p.x)*smoothstep(-110.,-140.,p.x)*smoothstep(-545.,-400.,p.y)*smoothstep(470.,430.,p.y); }';

// ---------- Centro ----------
export const AV = [-340, -230, -120, 0, 120, 230, 340], ST = [-480, -360, -240, -120, 0, 120, 240, 360, 480];
export const CX0 = -366, CX1 = 366, CZ0 = -504, CZ1 = 504, QUAY = [-300, -624, 258, -504];

// Cada grelha: ruas em x e z, meia largura de cada uma (9 = avenida de duas faixas por sentido), altura, folga até à
// borda [O, N, E, S], o que se constrói em cada quarteirão (linhas = j, colunas = i) e o bairro a que pertence.
export const GRELHAS = [
  { id: 'centro', y: 0, x: AV, z: ST, hx: [9, 6, 6, 9, 6, 6, 6], hz: [6, 6, 6, 6, 9, 6, 6, 6, 6], folga: [26, 24, 26, 24], sinais: 'centro',
    nx: ['Avenida Marginal', 'Rua Rainha Ginga', 'Rua da Missão', 'Rua Amílcar Cabral', 'Avenida Lenine', 'Rua Comandante Kwenha', 'Avenida Kwame Nkrumah'],
    nz: ['Avenida Kima Kyenda', 'Rua Ndunduma', 'Alameda Manuel Van-Dúnem', 'Rua Cónego Manuel das Neves', 'Avenida Rei Katyavala', 'Avenida Che Guevara', 'Avenida de Portugal', 'Rua Joaquim Kapango', 'Rua Friedrich Engels'],
    tipos: [
      ['porto', 'bungo', 'armazens', 'miramar', 'miramar', 'musseque'],
      ['front', 'baixa', 'baixa', 'miramar', 'media', 'musseque'],
      ['front', 'nazare', 'baixa', 'media', 'media', 'media'],
      ['front', 'baixa', 'baixa', 'baixa', 'ginga', 'media'],
      ['front', 'ferro', 'parque', 'baixa', 'media', 'media'],
      ['banco', 'baixa', 'baixa', 'oficina', 'media', 'media'],
      ['front', 'mutamba', 'carmo', 'mercado', 'media', 'media'],
      ['coqueiros', 'se', 'baixa', 'bairro', 'media', 'media']],
    bairro: [
      ['porto', 'bungo', 'bungo', 'miramar', 'miramar', 'operario'],
      ['ingombota', 'ingombota', 'ingombota', 'cruzeiro', 'cruzeiro', 'operario'],
      ['ingombota', 'ingombota', 'ingombota', 'kinaxixi', 'kinaxixi', 'valodia'],
      ['baixa', 'baixa', 'baixa', 'kinaxixi', 'kinaxixi', 'valodia'],
      ['baixa', 'baixa', 'baixa', 'maculusso', 'maculusso', 'maculusso'],
      ['baixa', 'mutamba', 'mutamba', 'ingombotas', 'maculusso', 'maculusso'],
      ['coqueiros', 'mutamba', 'mutamba', 'ingombotas', 'maculusso', 'maculusso'],
      ['coqueiros', 'coqueiros', 'mutamba', 'ingombotas', 'maianga', 'maianga']] },

  { id: 'leste', y: 8, x: [470, 580, 695, 810, 925, 1040], z: [-690, -575, -460, -345, -230, -115, 0, 115, 230], hx: [6, 6, 9, 6, 6, 6], hz: [6, 6, 6, 6, 6, 6, 9, 6, 6], folga: [14, 14, 14, 14], sinais: 'main',
    nx: ['Avenida dos Combatentes', 'Avenida Ho Chi Minh', 'Avenida Hoji-ya-Henda', 'Rua Soba Mandume', 'Rua dos Comandos', 'Avenida Van-Dúnem Loy'],
    nz: ['Avenida Ngola Kiluanje', 'Rua Lueji Ankonda', 'Rua do Kikombo', 'Rua dos Açores', 'Avenida Cidade de Coimbra', 'Rua 1.º de Agosto', 'Estrada de Catete', 'Rua Alves de Pinho', 'Rua da Mucaba'],
    tipos: [
      ['musseque', 'bairro', 'hoji', 'industria', 'musseque'],
      ['campo', 'musseque', 'cervejeira', 'bairro', 'musseque'],
      ['musseque', 'bairro', 'bairro', 'bairro', 'musseque'],
      ['saopaulo', 'hospital', 'bairro', 'bairro', 'musseque'],
      ['media', 'cidadela', 'congolenses', 'bairro', 'bairro'],
      ['media', 'media', 'bairro', 'bairro', 'bairro'],
      ['media', 'independencia', 'touros', 'bairro', 'musseque'],
      ['vivendas', 'heroinas', 'media', 'bairro', 'musseque']],
    terra: { x: [[4, 0, 4], [1, 0, 2], [4, 6, 8]], z: [[1, 3, 5], [2, 3, 5], [3, 4, 5], [1, 0, 1]] }, // ruas de terra: [linha, de, até]
    bairro: [
      ['sambizanga', 'sambizanga', 'hoji', 'mabor', 'cazenga'],
      ['sambizanga', 'sambizanga', 'cuca', 'patricio', 'cazenga'],
      ['sambizanga', 'ctt', 'precol', 'rangel', 'cazengapop'],
      ['saopaulo', 'marcal', 'triangulo', 'rangel', 'talahady'],
      ['combatentes', 'cidadela', 'nelito', 'terranova', 'palanca'],
      ['clotilde', 'vilaalice', 'nelito', 'popular', 'palanca'],
      ['maculusso', 'independencia', 'calemba', 'cassequel', 'golf'],
      ['alvalade', 'alvalade', 'martires', 'cassequel', 'golf']] },

  { id: 'sul', y: 9, x: [-215, -120, -30, 60, 165, 270], z: [590, 690, 790], hx: [6, 6, 6, 6, 6, 6], hz: [6, 6, 6], folga: [14, 14, 14, 14], sinais: '',
    nx: ['Rua da Praia do Bispo', 'Calçada da Cidade Alta', 'Rua do Palácio', 'Rua da Maianga', 'Rua dos Heróis', 'Rua do Prenda'], nz: ['Rua António Barroso', 'Avenida Revolução de Outubro', 'Rua Comandante Arguelles'],
    tipos: [['palacio', 'ministerios', 'ministerios', 'assembleia', 'media'], ['mausoleu', 'mausoleu2', 'media', 'josina', 'escola']],
    bairro: [['alta', 'alta', 'alta', 'alta', 'maianga'], ['bispo', 'bispo', 'azul', 'maianga', 'maianga']] },

  { id: 'talatona', y: 12, x: [770, 870, 970], z: [1130, 1230, 1330], hx: [9, 6, 9], hz: [6, 9, 6], folga: [14, 14, 14, 14], sinais: 'main',
    nx: ['Avenida Samora Machel', 'Rua Reino do Bailundo', 'Avenida Van-Dúnem Loy'], nz: ['Rua da Marimba', 'Alameda dos Reinos', 'Rua da Kizomba'],
    tipos: [['centrocomercial', 'escritorios'], ['condominio', 'vivendas']], bairro: [['talatona', 'talatona'], ['talatona', 'talatona']] },

  { id: 'golfe', y: 12, x: [1010, 1080, 1150], z: [440, 530, 620], hx: [6, 6, 6], hz: [6, 6, 6], folga: [14, 14, 14, 14], sinais: '',
    nx: ['Estrada do Golfe', 'Rua da Pracinha', 'Rua Nova Vida'], nz: ['Rua do Asa Branca', 'Rua do Kimbango', 'Avenida Nova Vida'],
    tipos: [['musseque', 'bairro'], ['vivendas', 'vivendas']], bairro: [['golf2', 'golf2'], ['novavida', 'novavida']], terra: { x: [[1, 0, 1]], z: [] } },

  { id: 'kilamba', y: 16, x: [1290, 1375, 1460, 1545], z: [630, 715, 800, 885], hx: [6, 6, 6, 6], hz: [6, 9, 6, 6], folga: [14, 14, 14, 14], sinais: '',
    nx: ['Avenida Comandante Pedalé', 'Rua Mini-Ya-Lukene', 'Rua Kimpa Vita', 'Rua Ekuikui II'], nz: ['Rua Vale do Pembe', 'Alameda do Kilamba', 'Rua Rio Longa', 'Rua Rio Cunene'],
    tipos: [['kilamba', 'kilamba', 'kilamba'], ['kilamba', 'kilambapraca', 'kilamba'], ['kilamba', 'kilamba', 'kilamba']],
    quadras: [['Quarteirão Marimba', 'Quarteirão Ngoma', 'Quarteirão Batuque'], ['Quarteirão Olombendo', 'Quarteirão Rio Kwanza', 'Quarteirão Serra da Kanda'], ['Quarteirão Quedas de Kalandula', 'Quarteirão Vale do Pembe', 'Quarteirão Miradouro da Lua']],
    bairro: [['kilamba', 'kilamba', 'kilamba'], ['kilamba', 'kilamba', 'kilamba'], ['kilamba', 'kilamba', 'kilamba']] },

  { id: 'viana', y: 14, x: [1120, 1210, 1300], z: [-680, -575, -460], hx: [6, 6, 6], hz: [6, 9, 6], folga: [14, 14, 14, 14], sinais: '',
    nx: ['Rua da Sanzala', 'Rua 11 de Novembro', 'Rua de Cabo Verde'], nz: ['Rua do Polo Industrial', 'Estrada de Catete', 'Rua da Estação'],
    tipos: [['industria', 'prisao'], ['vianavila', 'bairro']], bairro: [['viana', 'viana'], ['viana', 'viana']] },

  { id: 'zango', y: 14, x: [1420, 1480, 1540], z: [-330, -250, -170, -90], hx: [5, 5, 5], hz: [5, 5, 6, 5], folga: [14, 14, 14, 14], sinais: '',
    nx: ['Rua do Zango I', 'Rua do Zango II', 'Rua do Zango III'], nz: ['Rua da Escola', 'Rua do Poço', 'Estrada do Zango', 'Rua da Praça'],
    tipos: [['zango', 'zango'], ['zango', 'zangopraca'], ['zango', 'zango']], bairro: [['zango', 'zango'], ['zango', 'zango'], ['zango', 'zango']], terra: { x: [[0, 0, 3], [2, 0, 3]], z: [[0, 0, 2], [1, 0, 2], [3, 0, 2]] } },

  { id: 'cacuaco', y: 4, x: [760, 850, 940], z: [-930, -850], hx: [6, 6, 6], hz: [6, 6], folga: [14, 12, 14, 14], sinais: '',
    nx: ['Rua das Salinas', 'Rua do Peixe', 'Rua do Kikolo'], nz: ['Rua da Praia', 'Estrada de Cacuaco'], tipos: [['cacuacopraia', 'bairro']], bairro: [['cacuaco', 'cacuaco']] },

  { id: 'mulenvos', y: 11, x: [1040, 1112, 1184], z: [-794, -734], hx: [6, 6, 6], hz: [6, 6], folga: [14, 14, 14, 14], sinais: '',
    nx: ['Rua do Aterro', 'Rua dos Mulenvos de Cima', 'Rua dos Mulenvos de Baixo'], nz: ['Rua da Reciclagem', 'Estrada do Mulenvos'], tipos: [['aterro', 'musseque']], bairro: [['mulenvos', 'mulenvos']], terra: { x: [[1, 0, 1]], z: [[0, 0, 2]] } },

  { id: 'bita', y: 18, x: [1300, 1385, 1470], z: [985, 1065, 1145], hx: [6, 6, 6], hz: [6, 6, 6], folga: [14, 14, 14, 14], sinais: '',
    nx: ['Rua do Bita Tanque', 'Rua do Bita Progresso', 'Rua do Bita Vacaria'], nz: ['Rua do Furo de Água', 'Estrada do Bita', 'Rua da Vacaria'],
    tipos: [['autoconst', 'zango'], ['bairro', 'etabita']], bairro: [['bita', 'bita'], ['bita', 'bita']], terra: { x: [[0, 0, 2], [2, 0, 2]], z: [[0, 0, 2], [2, 0, 2]] } },

  { id: 'camama', y: 13, x: [1060, 1135], z: [800, 870, 940], hx: [6, 6], hz: [6, 6, 6], folga: [14, 14, 14, 14], sinais: '',
    nx: ['Rua do Campus', 'Rua da Cidade Universitária'], nz: ['Rua da Biblioteca', 'Estrada do Camama', 'Rua do Jardim'], tipos: [['universidade'], ['bairro']], bairro: [['camama'], ['camama']] },

  { id: 'sequele', y: 9, x: [1440, 1510, 1580], z: [-900, -830], hx: [6, 6, 6], hz: [6, 6], folga: [14, 14, 14, 14], sinais: '',
    nx: ['Rua 1 do Sequele', 'Alameda do Sequele', 'Rua 3 do Sequele'], nz: ['Rua da Centralidade', 'Estrada do Sequele'], tipos: [['kilamba', 'kilamba']], quadras: [['Sequele, Bloco 3', 'Sequele, Bloco 7']], bairro: [['sequele', 'sequele']] },
];
export const G = Object.fromEntries(GRELHAS.map(g => [g.id, g]));

// Terrenos planos sem ruas: [x0, z0, x1, z1, altura, superfície]
export const LARGOS = {
  cais: { r: QUAY, y: 0, s: 'pave' },
  aeroporto: { r: [722, 330, 962, 1086], y: 10, s: 'pave' },
  estadio: { r: [1310, 370, 1476, 520], y: 15, s: 'pave' },
  benfica: { r: [836, 1434, 900, 1464], y: 5, s: 'dirt' },
  mabunda: { r: [262, 966, 322, 996], y: 2.2, s: 'dirt' },
  refinaria: { r: [556, -862, 636, -826], y: 3, s: 'pave' },
  salinas: { r: [966, -980, 1050, -922], y: 2, s: 'dirt' },
  // Os dois hipermercados, cada um com o seu parque (js/hiper)
  hiperk: { r: [1392, 903, 1500, 967], y: 16.4, s: 'pave' },
  hiperv: { r: [1024, 640, 1128, 702], y: 11.7, s: 'pave' },
  // O Autódromo da Banda, a norte e a nascente do estádio (js/pista/autodromo.js)
  autodromo: { r: [1374, 130, 1580, 366], y: 15, s: 'dirt' },
  autodromo2: { r: [1480, 366, 1580, 614], y: 15, s: 'dirt' },
};
// Entradas de carro: da estrada (via) ao ponto (x, z) logo à entrada de um largo
export const ACESSOS = [{ via: 'xxi1', x: 724, z: 436, hw: 6 }, { via: 'xxi2', x: 724, z: 524, hw: 6 }, { via: 'xxi2', x: 724, z: 655, hw: 5 }, { via: 'samba', x: 304, z: 968, hw: 4 }, { via: 'cacuaco1', x: 598, z: -828, hw: 4.5 }, { via: 'exp7', x: 1004, z: -924, hw: 4.5 }, { via: 'bita2', x: 1394, z: 935, hw: 6 }, { via: 'loy2', x: 1026, z: 671, hw: 6 }, { via: 'exp3', x: 1482, z: 545, hw: 6 }];

// ---------- Cruzamentos fora das grelhas ----------
export const NOS = {
  boavista: [400, -700], kikolo: [650, -812], bispo: [-190, 885], samba: [232, 925], prenda: [470, 600], aero: [700, 480], rocha: [668, 985], corimba: [462, 1046], futungo: [650, 1180],
  benfica: [860, 1420], lua: [1110, 1330, '', 25], miradouro: [1236, 1352, 'fim'], ringk: [1215, 715], ringg: [1238, 465], estadio: [1322, 445, 'fim'], ringz: [1370, -170], ringv: [1372, -575], ringb: [1196, 910], ringc: [996, 870], rings: [1346, -722], farol: [-640, -548, 'fim'],
};
// ---------- Estradas ----------
// de/para: 'grelha:i,j' ou nome de um nó. p = pontos intermédios. ln = faixas por sentido, hw = meia largura
// beira = o que cresce à beira da estrada: casas, armazens, comercio, verde, praia, nada
export const VIAS = [
  { id: 'ilha', nome: 'Avenida Murtala Mohammed', de: 'centro:0,8', para: 'farol', hw: 6, ln: 1, beira: 'nada', p: [[-400, 474], [-480, 452], [-560, 405], [-615, 330], [-640, 230], [-640, 100], [-640, -100], [-640, -300], [-640, -470]] },
  // Subidas da Baixa para o planalto
  { id: 'sub0', nome: 'Rua Lueji Ankonda', de: 'centro:6,0', para: 'leste:0,2', hw: 6, ln: 1, beira: 'verde', p: [[376, -480], [434, -460]] },
  { id: 'sub1', nome: 'Rua do Kikombo', de: 'centro:6,1', para: 'leste:0,3', hw: 6, ln: 1, beira: 'comercio', p: [[376, -360], [434, -345]] },
  { id: 'sub2', nome: 'Avenida Ngola Kiluanje', de: 'centro:6,2', para: 'leste:0,4', hw: 6, ln: 1, beira: 'comercio', p: [[376, -240], [434, -230]] },
  { id: 'sub3', nome: 'Avenida Hoji-ya-Henda', de: 'centro:6,3', para: 'leste:0,5', hw: 6, ln: 1, beira: 'comercio', p: [[376, -120], [434, -115]] },
  { id: 'sub4', nome: 'Avenida Rei Katyavala', de: 'centro:6,4', para: 'leste:0,6', hw: 9, ln: 2, main: true, beira: 'comercio', p: [[376, 0], [434, 0]] },
  { id: 'sub5', nome: 'Avenida Che Guevara', de: 'centro:6,5', para: 'leste:0,7', hw: 6, ln: 1, beira: 'comercio', p: [[376, 120], [434, 115]] },
  { id: 'sub6', nome: 'Avenida Revolução de Outubro', de: 'centro:6,6', para: 'leste:0,8', hw: 6, ln: 1, beira: 'comercio', p: [[376, 240], [434, 230]] },
  // Da Baixa para a Cidade Alta e a Maianga
  { id: 'cal1', nome: 'Calçada da Cidade Alta', de: 'centro:2,8', para: 'sul:1,0', hw: 6, ln: 1, beira: 'verde', p: [[-120, 516], [-120, 560]] },
  { id: 'cal2', nome: 'Rua Amílcar Cabral', de: 'centro:3,8', para: 'sul:3,0', hw: 6, ln: 1, beira: 'verde', p: [[2, 516], [58, 560]] },
  { id: 'cal3', nome: 'Rua dos Heróis', de: 'centro:4,8', para: 'sul:4,0', hw: 6, ln: 1, beira: 'verde', p: [[122, 516], [163, 560]] },
  { id: 'cal4', nome: 'Rua do Prenda', de: 'centro:5,8', para: 'sul:5,0', hw: 6, ln: 1, beira: 'verde', p: [[232, 516], [268, 560]] },
  // Beira-mar para sul
  { id: 'novamarginal', nome: 'Nova Marginal', de: 'centro:0,8', para: 'bispo', hw: 9, ln: 2, main: true, beira: 'praia', p: [[-340, 514], [-334, 590], [-318, 680], [-282, 780], [-238, 845]] },
  { id: 'novamarginal2', nome: 'Nova Marginal', de: 'bispo', para: 'samba', hw: 9, ln: 2, main: true, beira: 'praia', p: [[-110, 922], [0, 934], [120, 930]] },
  { id: 'bispo', nome: 'Rua da Praia do Bispo', de: 'sul:0,2', para: 'bispo', hw: 6, ln: 1, beira: 'casas', p: [[-213, 816], [-197, 842], [-177, 861]] },
  { id: 'azul', nome: 'Rua da Samba', de: 'sul:4,2', para: 'samba', hw: 6, ln: 1, beira: 'casas', p: [[165, 822], [196, 878]] },
  { id: 'samba', nome: 'Estrada da Samba', de: 'samba', para: 'corimba', hw: 9, ln: 2, main: true, beira: 'comercio', p: [[300, 940], [384, 992]] },
  { id: 'corimba', nome: 'Estrada da Corimba', de: 'corimba', para: 'futungo', hw: 6, ln: 1, beira: 'casas', p: [[530, 1090], [596, 1136]] },
  { id: 'futungo', nome: 'Estrada do Futungo', de: 'futungo', para: 'benfica', hw: 6, ln: 1, beira: 'casas', p: [[690, 1250], [722, 1334], [784, 1402]] },
  { id: 'futungo2', nome: 'Alameda dos Reinos', de: 'futungo', para: 'talatona:0,1', hw: 6, ln: 1, beira: 'verde', p: [[694, 1202], [734, 1230]] },
  // Prenda, aeroporto e Rocha Pinto
  { id: 'prenda1', nome: 'Avenida Revolução de Outubro', de: 'sul:5,1', para: 'prenda', hw: 6, ln: 1, beira: 'casas', p: [[306, 690], [378, 672], [432, 630]] },
  { id: 'prenda2', nome: 'Rua do Prenda', de: 'centro:6,8', para: 'prenda', hw: 6, ln: 1, beira: 'casas', p: [[376, 482], [424, 506], [456, 552]] },
  { id: 'prenda3', nome: 'Avenida Revolução de Outubro', de: 'prenda', para: 'aero', hw: 6, ln: 1, beira: 'casas', p: [[540, 594], [610, 552], [664, 502]] },
  { id: 'hochiminh', nome: 'Avenida Ho Chi Minh', de: 'leste:1,8', para: 'prenda', hw: 6, ln: 1, beira: 'comercio', p: [[580, 268], [580, 350], [562, 450], [512, 540]] },
  { id: 'xxi1', nome: 'Avenida 21 de Janeiro', de: 'leste:2,8', para: 'aero', hw: 9, ln: 2, main: true, beira: 'comercio', p: [[695, 268], [696, 340], [698, 410]] },
  { id: 'xxi2', nome: 'Avenida 21 de Janeiro', de: 'aero', para: 'rocha', hw: 9, ln: 2, main: true, beira: 'casas', p: [[698, 580], [690, 720], [676, 860]] },
  { id: 'xxi3', nome: 'Avenida 21 de Janeiro', de: 'rocha', para: 'talatona:0,0', hw: 9, ln: 2, main: true, beira: 'casas', p: [[664, 1040], [676, 1096], [726, 1130]] },
  { id: 'ugp', nome: 'Estrada da UGP', de: 'rocha', para: 'corimba', hw: 6, ln: 1, beira: 'casas', p: [[600, 1000], [520, 1026]] },
  // Golfe, Nova Vida e Talatona
  { id: 'loy1', nome: 'Avenida Van-Dúnem Loy', de: 'leste:5,8', para: 'golfe:0,0', hw: 6, ln: 1, beira: 'casas', p: [[1040, 268], [1022, 330], [1010, 404]] },
  { id: 'loy2', nome: 'Avenida Van-Dúnem Loy', de: 'golfe:0,2', para: 'ringc', hw: 6, ln: 1, beira: 'comercio', p: [[1010, 658], [1002, 780]] },
  { id: 'loy3', nome: 'Avenida Van-Dúnem Loy', de: 'ringc', para: 'talatona:2,0', hw: 6, ln: 1, beira: 'casas', p: [[990, 940], [974, 1080]] },
  { id: 'camama1', nome: 'Estrada do Camama', de: 'ringc', para: 'camama:0,1', hw: 6, ln: 1, beira: 'comercio', p: [[1028, 870]] },
  { id: 'camama2', nome: 'Estrada do Camama', de: 'camama:1,1', para: 'ringb', hw: 6, ln: 1, beira: 'comercio', p: [[1160, 878]] },
  { id: 'golfe', nome: 'Estrada do Golfe', de: 'golfe:2,0', para: 'ringg', hw: 6, ln: 1, beira: 'armazens', p: [[1186, 440], [1212, 456]] },
  // Via Expressa: três faixas por sentido
  { id: 'exp1', nome: 'Via Expressa', de: 'benfica', para: 'lua', hw: 12.4, ln: 3, main: true, beira: 'armazens', p: [[960, 1412], [1044, 1380]] },
  { id: 'exp2', nome: 'Via Expressa', de: 'lua', para: 'ringb', hw: 12.4, ln: 3, main: true, beira: 'armazens', p: [[1158, 1236], [1182, 1100], [1192, 1000]] },
  { id: 'exp2b', nome: 'Via Expressa', de: 'ringb', para: 'ringk', hw: 12.4, ln: 3, main: true, beira: 'verde', p: [[1202, 830]] },
  { id: 'exp3', nome: 'Via Expressa', de: 'ringk', para: 'ringg', hw: 12.4, ln: 3, main: true, beira: 'verde', p: [[1224, 600]] },
  { id: 'exp4', nome: 'Via Expressa', de: 'ringg', para: 'ringz', hw: 12.4, ln: 3, main: true, beira: 'armazens', p: [[1262, 340], [1310, 190], [1354, 30], [1370, -90]] },
  { id: 'exp5', nome: 'Via Expressa', de: 'ringz', para: 'ringv', hw: 12.4, ln: 3, main: true, beira: 'verde', p: [[1372, -300], [1374, -450]] },
  { id: 'exp6', nome: 'Via Expressa', de: 'ringv', para: 'rings', hw: 12.4, ln: 3, main: true, beira: 'armazens', p: [[1368, -650]] },
  { id: 'exp7', nome: 'Via Expressa', de: 'rings', para: 'cacuaco:2,1', hw: 12.4, ln: 3, main: true, beira: 'armazens', p: [[1304, -778], [1210, -830], [1090, -850], [980, -850]] },
  { id: 'sequele', nome: 'Estrada do Sequele', de: 'rings', para: 'sequele:0,1', hw: 6, ln: 1, beira: 'verde', p: [[1384, -756], [1410, -820], [1425, -830]] },
  { id: 'bita1', nome: 'Estrada do Bita', de: 'ringb', para: 'bita:0,1', hw: 6, ln: 1, beira: 'casas', p: [[1228, 946], [1258, 1026], [1278, 1062]] },
  { id: 'bita2', nome: 'Rua do Bita Progresso', de: 'kilamba:1,3', para: 'bita:1,0', hw: 6, ln: 1, beira: 'verde', p: [[1376, 912], [1384, 958]] },
  { id: 'lua', nome: 'Estrada do Miradouro', de: 'lua', para: 'miradouro', hw: 6, ln: 1, beira: 'verde', p: [[1156, 1346], [1196, 1352]] },
  { id: 'kilamba', nome: 'Alameda do Kilamba', de: 'ringk', para: 'kilamba:0,1', hw: 9, ln: 2, main: true, beira: 'verde', p: [[1252, 715]] },
  { id: 'estadio', nome: 'Estrada do Estádio', de: 'ringg', para: 'estadio', hw: 6, ln: 1, beira: 'verde', p: [[1276, 452]] },
  { id: 'zango', nome: 'Estrada do Zango', de: 'ringz', para: 'zango:0,2', hw: 6, ln: 1, beira: 'verde', p: [[1396, -170]] },
  // Estrada de Catete até Viana, e o norte
  { id: 'catete', nome: 'Estrada de Catete', de: 'leste:5,6', para: 'viana:1,2', hw: 9, ln: 2, main: true, beira: 'comercio', p: [[1078, 0], [1124, -44], [1150, -150], [1170, -280], [1207, -400]] },
  { id: 'catete2', nome: 'Estrada de Catete', de: 'viana:2,1', para: 'ringv', hw: 9, ln: 2, main: true, beira: 'verde', p: [[1336, -575]] },
  { id: 'cazenga', nome: 'Rua dos Comandos', de: 'leste:5,1', para: 'viana:0,1', hw: 6, ln: 1, beira: 'casas', p: [[1080, -575]] },
  { id: 'mulenvos1', nome: 'Estrada do Mulenvos', de: 'leste:5,0', para: 'mulenvos:0,1', hw: 6, ln: 1, beira: 'nada', p: [[1040, -712]] },
  { id: 'mulenvos2', nome: 'Estrada do Mulenvos', de: 'mulenvos:2,1', para: 'viana:1,0', hw: 6, ln: 1, beira: 'nada', p: [[1186, -714], [1208, -702]] },
  { id: 'boavista1', nome: 'Rua da Boavista', de: 'centro:6,0', para: 'boavista', hw: 6, ln: 1, beira: 'armazens', p: [[340, -512], [352, -580], [384, -650]] },
  { id: 'boavista2', nome: 'Avenida Ngola Kiluanje', de: 'boavista', para: 'leste:0,0', hw: 6, ln: 1, beira: 'verde', p: [[432, -692]] },
  { id: 'cacuaco1', nome: 'Estrada de Cacuaco', de: 'boavista', para: 'kikolo', hw: 6, ln: 1, beira: 'armazens', p: [[440, -760], [540, -794]] },
  { id: 'cacuaco2', nome: 'Estrada de Cacuaco', de: 'kikolo', para: 'cacuaco:0,1', hw: 6, ln: 1, beira: 'casas', p: [[704, -842]] },
  { id: 'kikolo', nome: 'Avenida Hoji-ya-Henda', de: 'leste:2,0', para: 'kikolo', hw: 6, ln: 1, beira: 'comercio', p: [[695, -728], [684, -776]] },
];

// ---------- Costa: polígono da terra firme (fechado pelo lado de terra) ----------
export const COSTA = [[262, -504], [262, -624], [312, -700], [384, -776], [500, -850], [640, -914], [780, -976], [940, -1010], [1080, -1048], [1080, -1500], [3200, -1500], [3200, 1512],
  [1600, 1512], [1440, 1500], [1300, 1480], [1150, 1470], [1020, 1478], [900, 1484], [806, 1470], [740, 1424], [676, 1346], [612, 1276], [548, 1200], [474, 1126], [400, 1066], [316, 1032], [200, 984], [70, 986], [-60, 980], [-176, 934], [-286, 846], [-346, 730], [-374, 622], [-384, 524], [-366, 504], [-366, -504]];
// A Ilha e a restinga do Mussulo: linhas de areia com meia largura
export const ILHA = [[-340, 480], ...VIAS[0].p, [-640, -548]];
export const MUSSULO = [[64, 1092], [108, 1150], [160, 1226], [212, 1306], [262, 1392], [306, 1472], [350, 1560]];
export const MUSSULO_L = [20, 34, 44, 40, 46, 42, 40]; // meia largura em cada ponto
export const FORTE = [-455, 585];                       // morro da Fortaleza de São Miguel
export const FALESIA = [1050, 1366, 1420, 1476];        // Miradouro da Lua
export const ENCOSTA = [386, 262, 548, 452];            // casas pela encosta: Catambor e Prenda

// ---------- Bairros: nome e legenda ----------
export const BAIRROS = {
  porto: ['Porto de Luanda', 'Contentores e guindastes'], bungo: ['Bungo', 'Onde a linha do comboio encontra a baía'], miramar: ['Miramar', 'Embaixadas com vista para o porto'], operario: ['Bairro Operário', 'O B.O.: casas baixas e muita memória'], marginal: ['Marginal', 'Avenida à beira da baía'],
  ingombota: ['Ingombota', 'Baixa histórica'], cruzeiro: ['Cruzeiro', 'Ruas com sombra e quintais'], kinaxixi: ['Kinaxixi', 'O largo da Rainha Ginga'], valodia: ['Valódia', 'Prédios altos, lojas e trânsito'], baixa: ['Baixa', 'Bancos, sobrados e torres'], maculusso: ['Maculusso', 'Prédios baixos e boas padarias'],
  mutamba: ['Mutamba', 'O coração da cidade'], ingombotas: ['Largo das Ingombotas', 'Oficinas, mercado e semba'], coqueiros: ['Coqueiros', 'O estádio, a Sé e ruas estreitas'], maianga: ['Maianga', 'Escadinhas, hospitais e quintais'],
  sambizanga: ['Sambizanga', 'Terra de músicos e craques'], hoji: ['Hoji-ya-Henda', 'O mercado que nunca pára'], mabor: ['Mabor', 'Fábricas e bairros novos'], cazenga: ['Cazenga', 'Musseque de terra vermelha'], cazengapop: ['Cazenga Popular', 'Becos, música e bola'], cuca: ['Cuca', 'O bairro da cervejeira'], patricio: ['Patrício', 'Quintais e oficinas de rua'],
  ctt: ['Bairro dos CTT', 'Casas iguais, vizinhos antigos'], precol: ['Precol', 'Ruas direitas e campos de bola'], rangel: ['Rangel', 'Berço do kuduro e do semba'], saopaulo: ['São Paulo', 'O mercado e a igreja'], marcal: ['Marçal', 'Musseque de gente das artes'], triangulo: ['Triângulo', 'Entre três avenidas'], talahady: ['Tala-Hady', 'Lagoas, becos e quintais'],
  combatentes: ['Combatentes', 'Lojas até onde a vista alcança'], cidadela: ['Cidadela', 'O estádio das grandes noites'], nelito: ['Nelito Soares', 'Congolenses, panos e peças'], terranova: ['Terra Nova', 'Casas baixas e quintais'], palanca: ['Palanca', 'Rumba, panos e boa mesa'], clotilde: ['Vila Clotilde', 'Vivendas e escolas'], vilaalice: ['Vila Alice', 'Prédios baixos e quitandas'], popular: ['Bairro Popular', 'Neves Bendinha, ruas de vizinhos'],
  independencia: ['Largo da Independência', 'Onde o país nasceu à meia-noite'], calemba: ['Calemba', 'À volta da Praça de Touros'], cassequel: ['Cassequel', 'Oficinas e pombos-correio'], golf: ['Golfe', 'Bairro grande, coração maior'], alvalade: ['Alvalade', 'Jardins, hotéis e prédios'], martires: ['Mártires', 'Restaurantes até tarde'],
  alta: ['Cidade Alta', 'O palácio e as calçadas'], bispo: ['Praia do Bispo', 'O memorial junto ao mar'], azul: ['Bairro Azul', 'Entre a cidade e a Samba'], samba: ['Samba', 'Canoas, peixe fresco e brisa'], prenda: ['Prenda', 'Lotes altos e becos pela encosta'], catambor: ['Catambor', 'Casas de bloco pela encosta'], aeroporto: ['Aeroporto', 'Aviões por cima dos telhados'], rocha: ['Rocha Pinto', 'Casas até à beira da pista'], corimba: ['Corimba', 'Daqui saem os barcos para o Mussulo'], morro: ['Morro Bento', 'Bairro novo, vista antiga'], futungo: ['Futungo', 'Coqueiros e barrocas sobre a baía'],
  talatona: ['Talatona', 'Torres novas e condomínios'], benfica: ['Benfica', 'O mercado do artesanato'], golf2: ['Golfe II', 'Becos, praças e bola'], novavida: ['Nova Vida', 'Casas iguais e jardins'], camama: ['Camama', 'O campus e as urbanizações novas'], estadio: ['Estádio 11 de Novembro', 'Noventa minutos de cada vez'], autodromo: ['Autódromo da Banda', 'Uma volta de cada vez'], kilamba: ['Kilamba', 'Prédios às cores, ruas largas'], viana: ['Viana', 'Fábricas, comboio e gente'], zango: ['Zango', 'Casas novas em terra vermelha'], cacuaco: ['Cacuaco', 'Salinas, pesca e mercado'], mulenvos: ['Mulenvos', 'O aterro, a reciclagem e muita luta'], bita: ['Bita', 'Terra vermelha e casas a crescer'], sequele: ['Sequele', 'A centralidade do norte'], kikolo: ['Kikolo', 'A caminho do grande mercado'], boavista: ['Boavista', 'O bairro por cima do porto'],
  ilha: ['Ilha do Cabo', 'Praia, grelhados e brisa'], chicala: ['Chicala', 'Entre a Ilha e a cidade'], fortaleza: ['Fortaleza de São Miguel', 'A cidade vista de cima'], mussulo: ['Mussulo', 'Areia branca, coqueiros e sossego'], lua: ['Miradouro da Lua', 'Falésias que parecem de outro planeta'], expressa: ['Via Expressa', 'Seis faixas à volta da cidade'],
};
// Zonas fora das grelhas: [bairro, x0, z0, x1, z1]; a primeira que servir ganha
const FORA = [['autodromo', 1374, 130, 1580, 366], ['autodromo', 1480, 366, 1580, 614], ['kilamba', 1384, 895, 1504, 971], ['novavida', 1016, 632, 1134, 710] /* os hipermercados */, ['ilha', -760, -680, -560, 300], ['chicala', -640, 300, -372, 500], ['fortaleza', -580, 490, -346, 700], ['porto', -310, -640, 262, -486], ['marginal', -368, -486, -331, 486], ['mussulo', 20, 1060, 400, 1520], ['estadio', 1296, 356, 1490, 534], ['lua', 1040, 1290, 1440, 1500], ['talatona', 740, 1066, 970, 1096], ['aeroporto', 715, 320, 970, 1096],
  ['catambor', 366, 244, 560, 470], ['prenda', 290, 470, 600, 720], ['bispo', -350, 560, 0, 960], ['azul', 0, 800, 190, 960], ['samba', 190, 800, 420, 1020], ['corimba', 420, 1010, 600, 1160], ['rocha', 560, 780, 720, 1060], ['morro', 420, 720, 720, 1010], ['futungo', 590, 1060, 756, 1300], ['benfica', 700, 1300, 1040, 1500], ['aeroporto', 560, 240, 722, 780],
  ['boavista', 262, -790, 456, -480], ['miramar', 340, -480, 456, -300], ['kikolo', 440, -900, 746, -700], ['cacuaco', 700, -1040, 1100, -760], ['valodia', 340, -300, 456, 60], ['maculusso', 340, 60, 456, 244], ['mulenvos', 1000, -838, 1250, -700], ['sequele', 1390, -980, 1600, -700], ['bita', 1244, 930, 1600, 1290], ['cazenga', 1050, -800, 1110, -100], ['viana', 1050, -900, 1360, -200], ['zango', 1380, -420, 1600, 40], ['golf', 1050, -200, 1280, 420], ['camama', 990, 620, 1200, 1290], ['kilamba', 1230, 580, 1600, 1010], ['expressa', 1160, -900, 1420, 1400]];
const cel = (a, v) => { if (v < a[0] || v >= a[a.length - 1]) return -1; let i = 0; while (v >= a[i + 1]) i++; return i; };
const ZC = new Map(), zz = (id, r) => { let q = ZC.get(id); if (!q) { const b = BAIRROS[id]; ZC.set(id, q = [b[0], b[1], ...(r || [0, 0, 0, 0])]); q.id = id; } return q; };
// Nome do bairro onde se está: [nome, legenda] (o mesmo objecto para o mesmo bairro), ou null no mar alto
export function zona(x, z) {
  if (x < -331 && x > -368 && z > -486 && z < 486) return zz('marginal');
  for (const g of GRELHAS) { const i = cel(g.x, x), j = cel(g.z, z); if (i >= 0 && j >= 0) return zz(g.bairro[j][i]); }
  for (const q of FORA) if (x >= q[1] && z >= q[2] && x < q[3] && z < q[4]) return zz(q[0]); return null;
}
// Nomes grandes no mapa: [bairro, x, z, tamanho]
export const NOMES = [['ilha', -640, -60, 1.1], ['chicala', -520, 380, .8], ['fortaleza', -455, 640, .7], ['baixa', -240, -40, 1], ['ingombota', -200, -250, .9], ['miramar', 110, -400, .8], ['operario', 285, -350, .75], ['kinaxixi', 120, -130, .9], ['maculusso', 250, 130, .9], ['mutamba', -120, 270, .95], ['coqueiros', -270, 420, .75], ['maianga', 230, 420, .9], ['alta', -90, 640, .9], ['bispo', -170, 745, .75], ['samba', 290, 900, .9], ['prenda', 460, 660, .85], ['catambor', 466, 350, .75],
  ['sambizanga', 530, -560, 1], ['hoji', 750, -650, .95], ['cazenga', 980, -560, 1.05], ['cuca', 752, -520, .7], ['saopaulo', 524, -290, .8], ['rangel', 860, -350, 1], ['cidadela', 637, -172, .75], ['terranova', 866, -180, .8], ['vilaalice', 637, -60, .8], ['palanca', 982, -120, .8], ['cassequel', 866, 140, .85], ['golf', 982, 150, .85], ['alvalade', 560, 190, .85], ['aeroporto', 842, 700, 1], ['rocha', 610, 900, .8], ['corimba', 510, 1070, .75], ['futungo', 700, 1220, .7], ['talatona', 870, 1230, 1.1], ['benfica', 850, 1400, .85],
  ['golf2', 1080, 485, .8], ['novavida', 1080, 590, .75], ['camama', 1098, 850, .9], ['estadio', 1392, 445, .7], ['autodromo', 1470, 240, .7], ['kilamba', 1418, 760, 1.15], ['viana', 1210, -575, 1.1], ['zango', 1480, -210, 1], ['cacuaco', 850, -890, 1], ['mulenvos', 1112, -764, .85], ['bita', 1385, 1065, 1], ['sequele', 1510, -865, .8], ['kikolo', 620, -780, .75], ['boavista', 380, -640, .75], ['mussulo', 210, 1310, 1.1], ['lua', 1230, 1420, .85], ['porto', -20, -560, .9]];

// ---------- Lugares (destinos de táxi e nomes no mapa) ----------
export const PLACES = {
  oficina: { x: 17, z: 163, nome: 'Oficina Tio Beto' }, porto: { x: 60, z: -560, nome: 'Porto de Luanda' }, farol: { x: -636, z: -556, nome: 'Farol da Ilha' }, marginal: { x: -345, z: 60, nome: 'Marginal' }, mercado: { x: 62, z: 300, nome: 'Mercado das Ingombotas' }, fortaleza: { x: -400, z: 474, nome: 'Fortaleza de São Miguel' }, ilha: { x: -632, z: -200, nome: 'Ilha do Cabo' },
  mutamba: { x: -126, z: 300, nome: 'Largo da Mutamba' }, ginga: { x: 175, z: -122, nome: 'Largo do Kinaxixi' }, bungo: { x: -175, z: -362, nome: 'Estação do Bungo' }, coqueiros: { x: -285, z: 362, nome: 'Estádio dos Coqueiros' },
  palacio: { x: -167, z: 592, nome: 'Palácio da Cidade Alta' }, assembleia: { x: 112, z: 592, nome: 'Assembleia' }, mausoleu: { x: -167, z: 692, nome: 'Memorial da Praia do Bispo' }, catambor: { x: 470, z: 600, nome: 'Prenda e Catambor' }, samba: { x: 262, z: 930, nome: 'Peixe da Mabunda' },
  sambizanga: { x: 525, z: -575, nome: 'Campo do Sambizanga' }, hoji: { x: 752, z: -575, nome: 'Mercado do Hoji-ya-Henda' }, cazenga: { x: 982, z: -460, nome: 'Cazenga' }, saopaulo: { x: 525, z: -345, nome: 'Mercado do São Paulo' }, cidadela: { x: 637, z: -115, nome: 'Estádio da Cidadela' }, congolenses: { x: 752, z: -115, nome: 'Mercado dos Congolenses' }, independencia: { x: 637, z: 0, nome: 'Largo da Independência' },
  aeroporto: { x: 700, z: 470, nome: 'Aeroporto' }, mussulo: { x: 462, z: 1046, nome: 'Cais do Mussulo' }, talatona: { x: 820, z: 1130, nome: 'Talatona' }, benfica: { x: 850, z: 1416, nome: 'Artesanato do Benfica' }, miradouro: { x: 1226, z: 1352, nome: 'Miradouro da Lua' }, estadio: { x: 1300, z: 448, nome: 'Estádio 11 de Novembro' }, kilamba: { x: 1418, z: 715, nome: 'Kilamba' }, viana: { x: 1210, z: -515, nome: 'Viana' }, zango: { x: 1480, z: -170, nome: 'Zango' }, cacuaco: { x: 805, z: -850, nome: 'Cacuaco' }, mulenvos: { x: 1076, z: -734, nome: 'Mulenvos' }, bita: { x: 1342, z: 1065, nome: 'Bita' }, camama: { x: 1098, z: 870, nome: 'Camama' }, sequele: { x: 1475, z: -830, nome: 'Sequele' }, rangel: { x: 866, z: -345, nome: 'Rangel' }, chicala: { x: -480, z: 448, nome: 'Chicala' },
  hiperk: { x: 1391, z: 935, nome: HIPER.kilamba }, hiperv: { x: 1022, z: 671, nome: HIPER.novavida },
};

// Morros e ilhéus à beira-mar: centro, raio do alto, raio até à água e altura do alto. O forte da Barra, o Museu da Escravatura e o Ilhéu dos Pássaros
export const MORROS = { barra: [502, -849, 18, 36, 9], escravatura: [722, 1416, 14, 32, 7.5], passaros: [520, 1330, 20, 46, 1.2], passaros2: [566, 1374, 7, 24, 0.7] };

// ---------- Relevo ----------
const seg = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); const ex = px - a[0] - dx * t, ez = pz - a[1] - dz * t; return [Math.sqrt(ex * ex + ez * ez), t, ex]; };
export function segDist(px, pz, pts) { let m = 1e9, s = 0, k = 0; for (let i = 0; i < pts.length - 1; i++) { const q = seg(px, pz, pts[i], pts[i + 1]); if (q[0] < m) { m = q[0]; s = q[2]; k = i + q[1]; } } return [m, s, k]; }
// Distância à costa: positiva em terra, negativa no mar
const LADOS = COSTA.map((a, i) => { const b = COSTA[(i || COSTA.length) - 1], dx = b[0] - a[0], dz = b[1] - a[1]; return { ax: a[0], az: a[1], bz: b[1], dx, dz, k: 1 / (dx * dx + dz * dz || 1) }; });
export function costa(x, z) { let m = 1e18, dentro = false; for (let i = 0; i < LADOS.length; i++) { const s = LADOS[i], px = x - s.ax, pz = z - s.az; if ((s.az > z) !== (s.bz > z) && px < s.dx * pz / s.dz) dentro = !dentro; let t = (px * s.dx + pz * s.dz) * s.k; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - s.dx * t, ez = pz - s.dz * t, d = ex * ex + ez * ez; if (d < m) m = d; } m = Math.sqrt(m); return dentro ? m : -m; }

// Zonas planas: uma por grelha, mais os largos
export const PLANOS = [...GRELHAS.map(g => ({ id: g.id, x0: g.x[0] - g.folga[0], z0: g.z[0] - g.folga[1], x1: g.x[g.x.length - 1] + g.folga[2], z1: g.z[g.z.length - 1] + g.folga[3], y: g.y, g, s: 'asphalt' })), ...Object.entries(LARGOS).map(([id, l]) => ({ id, x0: l.r[0], z0: l.r[1], x1: l.r[2], z1: l.r[3], y: l.y, s: l.s }))];
export function plano(x, z) { for (const p of PLANOS) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) return p; return null; }

// Referência de um nó: 'grelha:i,j' ou nome
export function no(ref) { const m = /^(\w+):(\d+),(\d+)$/.exec(ref); if (m) { const g = G[m[1]], i = +m[2], j = +m[3]; return { x: g.x[i], z: g.z[j], g, i, j, y: g.y }; } const q = NOS[ref]; if (!q) throw new Error('nó desconhecido: ' + ref); return { x: q[0], z: q[1], fim: q[2] === 'fim', y: null }; }
// Traçado completo de uma estrada, com pontos de 4 em 4 metros
export function tracado(v, passo = 4) { const a = no(v.de), b = no(v.para); return sampleSpline([[a.x, a.z], ...v.p, [b.x, b.z]], passo); }
export { clamp, lerp, smooth };
