// As músicas do jogo: compostas de raiz, em texto. Nenhuma melodia, letra ou batida vem de gravações que existam.
// Como se lê uma faixa:
//  c  canais: nome: [instrumento, volume em dB, lado, sala, eco, { extras }]
//  h  harmonias: compassos separados por |
//  d  desenhos: percussão com 16 letras por compasso; '~' melodia em graus da escala com duração em semicolcheias (3':2),
//     '~(-2)' junta a terceira abaixo; '#' arpejo (número = nota do acorde), '=' acordes,
//     '_' baixo (1 raiz, 5 quinta, 8 oitava, v quinta abaixo, c e k aproximação à raiz seguinte, - segura)
//  v  viradas (último compasso da secção); cala = canais que se calam na segunda metade
//  f  forma: [secção, compassos, harmonia, desenhos, { v virada, p prato, sobe, desce, f filtro, tr tom acima, g dB }]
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
export const FAIXAS = [];
const T = f => { FAIXAS.push(f); return f; };

// ==================== KUDURO ====================
T({ id: 'kd1', nome: 'Cobrador Não Dorme', artista: 'Puto Faísca', g: 'kuduro', bpm: 140, tom: 57, modo: 'menor', bomba: 0.3,
  c: { bombo: ['bk', 3], seco: ['bd', -1], tb: ['kt', -7.5, 0.12], pl: ['pe', -4.5, 0, 0.2], sh: ['sk', -10, -0.25], rp: ['rp', -10, 0.35], vb: ['vb', -13, 0.4, 0.3], bx: ['bs', -3], ld: ['ld', -5, -0.08, 0.18, 0.18, { o: 57 }], l2: ['pk', -10, 0.28, 0.15, 0.2], gr: ['gr', -12, 0.1, 0.35], co: ['co', -7.5, 0, 0.4], ng: ['ng', -7, -0.2, 0.15], ap: ['ap', -18, 0.2, 0.3] },
  h: { A: 'Am | Am | F | G', B: 'F | G | Am | Am', C: 'Am' },
  d: {
    bombo: 'x.......x.......', 'bombo/r': 'x...x...x...x...', seco: '....x.......x...', 'seco/r': '....x..x....x...', tb: 'M.GM..A.M.G.M..G', 'tb/2': 'M.GM..A.M.G.M..G | M.GM..A.AA..S.M.', 'tb/q': 'M..M..A.M.M.A.S. | M..M..A.S.A.MMGG',
    pl: 'x...............', 'pl/r': '....x.......x..o', 'pl/q': 'x..x..xx..xx....', sh: '..xx......xxx.xx', 'sh/r': 'x.xxx.xxx.xxx.xx', rp: '..R.......r.....', vb: '................ | ............x...',
    gr: '................ | ......E.......O.', 'gr/q': '......E.......E. | ......O.......I.', ng: 'G..bA.t.G.mbA.tt | G..bA.t.GgmmAaTT', ap: 'W.......w.w.w... | ................',
    bx: '_1..1..1...5.7.8. | 1..1..1...5.4.3.', 'bx/r': '_1.8.1.8.1.8.5.7.',
    ld: "~1':2 -:1 1':2 -:1 7:2 5:2 -:1 5:2 -:1 4:2 | 5:2 -:1 5:2 -:1 4:2 3:2 -:1 1:2 -:1 3:2 | 1':2 -:1 1':2 -:1 7:2 6:2 -:1 6:2 -:1 5:2 | 7:2 -:1 7:2 -:1 6:2 5:2 -:1 4:2 -:1 2:2",
    'ld/r': "~(-2)1':1 1':1 -:1 3':2 -:1 1':2 6:2 -:1 1':2 -:1 6:2 | 2':1 2':1 -:1 4':2 -:1 2':2 7:2 -:1 2':2 -:1 7:2 | 3':1 3':1 -:1 5':2 -:1 3':2 1':2 -:1 3':2 -:1 2':2 | 1':3 -:1 5:2 -:2 1':3 -:1 7:2 5:2",
    l2: '#..2..3.4..3..2..', co: "~-:4 3':3 -:1 1':3 -:5 | -:4 4':3 -:1 2':3 -:5 | -:4 5':3 -:1 3':3 -:5 | -:4 1':3 -:1 5:3 -:5" },
  v: { a: { cala: 'sh rp bx', bombo: 'x.......x.x.xxxx', tb: 'M.GM..A.S.A.MMGG' }, b: { cala: 'ld co bx bombo', pl: 'x..x..xx..xx....', tb: 'M..M..A.AAAASSSS' } },
  f: [['entrada', 4, 'C', 'sh gr ng', { f: [900, 6000] }], ['entrada', 4, 'C', 'sh rp tb gr', { v: 'a', sobe: 1 }], ['tema', 8, 'A', 'bombo seco tb sh rp bx pl vb', { p: 0.8 }], ['tema', 8, 'A', 'bombo seco tb/2 sh rp bx pl ld vb gr', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r seco/r tb sh/r bx/r pl/r ld/r co l2', { p: 1, v: 'b' }], ['quebra', 4, 'C', 'tb/q pl/q gr/q ap', { sobe: 1, desce: 0.8 }], ['tema', 8, 'A', 'bombo seco tb/2 sh rp bx pl ld l2 vb', { p: 1, v: 'a' }], ['refrão', 8, 'B', 'bombo/r seco/r tb sh/r bx/r pl/r ld/r co l2 rp', { p: 1, v: 'b' }], ['ponte', 8, 'C', 'ng sh tb gr ap bombo', { sobe: 1, v: 'a' }], ['refrão', 16, 'B', 'bombo/r seco/r tb/2 sh/r bx/r pl/r ld/r co l2 gr', { p: 1 }], ['saída', 4, 'C', 'tb sh gr ng', { desce: 0.7 }]] });

T({ id: 'kd2', nome: 'Poeira no Ar', artista: 'DJ Faz Poeira', g: 'kuduro', bpm: 144, tom: 52, modo: 'menor', bomba: 0.25,
  c: { bombo: ['bk', 2], seco: ['bd', -1.5], cg: ['cg', -6, 0.25, 0.1], cr: ['cx', -4, 0, 0.2], sh: ['sk', -10.5, -0.3], la: ['la', -8.5, 0.4, 0.15], mr: ['mr', -3.5, -0.12, 0.2, 0.12], m2: ['mr', -3, 0.3, 0.25], hu: ['hu', -7.5, 0.05, 0.1], bx: ['bs', -2], gr: ['gr', -12.5, 0, 0.35], pk: ['pk', -8, 0.2, 0.2, 0.25], cu: ['cu', -12, 0, 0.5, 0, { o: 60 }], tb: ['kt', -3, -0.1] },
  h: { A: 'Em | Em | D | Em', B: 'C | D | Em | Bm', P: 'Em' },
  d: {
    bombo: 'x..x..x.....x...', 'bombo/r': 'x..x..x.x..x..x.', seco: '......x...x...x.', cg: 'h.tHb.tL.hHt.Hl. | h.tHb.tL.hHtHHLL', 'cg/2': 'HbtHbtHbtHbtHbLL', cr: '....x..o....x...', 'cr/r': '....x..o.o..x..o', sh: 'x.x.x.x.x.x.x.x.', 'sh/r': 'xoxoxoxoxoxoxoxo', la: '..A..a....A..a..', tb: 'G.....A...M.....',
    mr: "~1:1 1:1 5:1 -:1 4:1 -:1 3:1 4:1 -:1 4:1 3:1 -:1 1:1 -:1 7,:2 | 1:1 1:1 5:1 -:1 4:1 -:1 3:1 5:1 -:1 5:1 4:1 -:1 3:1 -:1 4:2 | 7:1 7:1 5:1 -:1 4:1 -:1 2:1 4:1 -:1 4:1 2:1 -:1 7,:1 -:1 2:2 | 1:1 1:1 5:1 -:1 4:1 -:1 3:1 1:1 -:1 7,:1 1:1 -:1 1:1 -:1 1:2",
    'mr/r': '#1.2.3..2.3.4.3..', m2: "~5:3 4:3 3:2 4:3 3:3 1:2 | 5:3 4:3 3:2 1:3 7,:3 1:2 | 4:3 2:3 7,:2 2:3 4:3 5:2 | 5:3 4:3 3:2 1:8", 'm2/r': "~6:2 -:1 1':2 -:1 6:2 5:2 -:1 3:2 -:1 5:2 | 7:2 -:1 2':2 -:1 7:2 5:2 -:1 4:2 -:1 5:2 | 1':2 -:1 3':2 -:1 1':2 7:2 -:1 5:2 -:1 7:2 | 2':2 -:1 7:2 -:1 5:2 4:2 -:1 2:2 -:1 4:2",
    hu: '~1:3 2:3 1:2 1:3 2:3 1:2 | 1:3 2:3 1:1 1:1 2:2 1:2 2:2 1:2', bx: '_1.....1...8.1... | 1.....1...5.7...', 'bx/r': '_1..1..8.1..5..7.',
    gr: '................ | ....O.......E...', 'gr/q': 'E.....E.....I... | O.....O.....E.E.', pk: '#..1.....3...2...', cu: '=x---------------' },
  v: { a: { cala: 'mr bx', cg: 'HbtHbtHbtHbtLLLL', bombo: 'x..x..x.x..x..x.' }, b: { cala: 'm2 bx cu', bombo: 'x..x..x.x.x.x.x.', cr: '....x..o.oxxxxxx' } },
  f: [['entrada', 4, 'P', 'hu sh', { f: [600, 3000] }], ['entrada', 4, 'P', 'hu sh cg la mr', { v: 'a' }], ['tema', 8, 'A', 'bombo seco cg cr sh la mr bx tb', { p: 0.8 }], ['tema', 8, 'A', 'bombo seco cg cr sh la mr m2 bx gr tb', { v: 'b' }], ['refrão', 8, 'B', 'bombo/r seco cg cr/r sh/r m2/r mr/r bx/r pk cu', { p: 1, v: 'a' }], ['quebra', 8, 'P', 'hu cg/2 gr/q la', { f: [500, 7000], sobe: 1 }], ['tema', 8, 'A', 'bombo seco cg cr sh la mr m2 bx tb', { p: 1, v: 'b' }], ['refrão', 16, 'B', 'bombo/r seco cg cr/r sh/r m2/r mr/r bx/r pk cu gr', { p: 1, v: 'a' }], ['ponte', 4, 'P', 'cg/2 bombo hu gr/q', { sobe: 1 }], ['refrão', 8, 'B', 'bombo/r seco cg cr/r sh/r m2/r mr/r bx/r pk cu', { p: 1 }], ['saída', 4, 'P', 'hu sh cg gr', { desce: 0.7 }]] });

T({ id: 'kd3', nome: 'Toque de Banda', artista: 'Mana Bélinha & Os Rapidinhos', g: 'kuduro', bpm: 137, tom: 50, modo: 'menor', bomba: 0.25,
  c: { bombo: ['bk', 3], seco: ['bd', -1.5], tb: ['kt', -5, -0.1], cm: ['cm', -3.5, 0.1, 0.12], pl: ['pg', -3.5, 0, 0.25], sh: ['sc', -11, -0.3], ag: ['ag', -13, 0.4, 0.15], bx: ['bs', -3.5], mt: ['mt', -7.5, 0.08, 0.25], m2: ['mt', -9.5, -0.3, 0.3], co: ['co', -8, 0, 0.35, 0.08, { o: 50 }], gr: ['gr', -14, 0.15, 0.3], og: ['og', -11, -0.2, 0.2], ap: ['ap', -19, 0.3, 0.3] },
  h: { A: 'Dm | Gm | A7 | Dm', B: 'Bb | C | Dm | A7', P: 'Dm' },
  d: {
    bombo: 'x.....x.x.......', 'bombo/r': 'x...x...x...x..o', seco: '...x....x..x....', 'seco/r': '..x...x...x...x.', tb: 'G..G..M.....A.M. | G..G..M...A.S.A.', cm: '....x.rr....x.r. | ....x.rr..r.x.rr', 'cm/m': 'x.rrx.rrx.rrxrrr', pl: '....x.......x...', 'pl/q': 'x...x...x..x.x..', sh: 'x.oxx.oxx.oxx.ox', ag: 'B..A..A.B.A..A..', gr: '................ | ............E.O.', ap: 'W...w.w......... | ................',
    bx: '_1.8.1.8.1.8.5.8.', 'bx/r': '_1..18..1..5.8.7.',
    mt: "~(-2)-:4 5:1 5:1 -:1 5:1 6:2 5:2 4:2 5:2 | -:4 4:1 4:1 -:1 4:1 6:2 4:2 1:2 4:2 | -:4 2':1 2':1 -:1 2':1 4':2 2':2 #7:2 2':2 | 1':3 -:1 5:2 4:2 3:2 -:2 1:2 -:2",
    'mt/r': "~(-2)6:3 1':3 6:2 1':3 6:3 4:2 | 7:3 2':3 7:2 2':3 7:3 5:2 | 1':3 3':3 1':2 3':3 1':3 5:2 | 2':3 #7:3 5:2 #7:3 2':3 #7:2",
    m2: '=....x.......x.x.', co: "~5:2 5:2 3:2 5:4 -:6 | -:8 4:2 4:2 6:4 | 5:2 5:2 4:2 2:4 -:6 | -:8 3:2 2:2 1:4", 'co/r': "~(-2)3':6 2':2 1':4 -:4 | 4':6 3':2 2':4 -:4 | 5':4 4':2 3':2 1':4 -:4 | 2':4 4':4 #7:4 -:4", og: '=..x...x...x...x.' },
  v: { a: { cala: 'mt co bx', cm: 'x.rrx.rrxxxxxxxx', tb: 'G..G..M.A.A.SSSS' }, b: { cala: 'bx og mt co', bombo: 'x..x..x.x.......', cm: '........xrxrxxxx' } },
  f: [['entrada', 4, 'P', 'cm/m ap'], ['entrada', 4, 'P', 'cm/m tb sh gr', { v: 'a' }], ['tema', 8, 'A', 'bombo seco tb cm sh bx pl ag mt', { p: 0.8 }], ['conversa', 8, 'A', 'bombo seco tb cm sh bx pl ag co og', { v: 'b' }], ['refrão', 8, 'B', 'bombo/r seco/r cm sh bx/r pl mt/r co/r og', { p: 1, v: 'a' }], ['quebra', 4, 'P', 'pl/q cm/m gr ap', { desce: 0.7, sobe: 1 }], ['tema', 8, 'A', 'bombo seco tb cm sh bx pl ag mt', { p: 1 }], ['conversa', 8, 'A', 'bombo seco tb cm sh bx pl co og gr m2', { v: 'b' }], ['refrão', 8, 'B', 'bombo/r seco/r tb cm sh bx/r pl mt/r co/r og', { p: 1, v: 'a' }], ['refrão', 8, 'B', 'bombo/r seco/r tb cm sh bx/r pl mt/r co/r og gr', { tr: 2, p: 1 }], ['saída', 4, 'P', 'cm/m ap gr', { tr: 2, desce: 0.6 }]] });

T({ id: 'kd4', nome: 'Gerador Ligado', artista: 'Os Três da Rua 9', g: 'kuduro', bpm: 142, tom: 55, modo: 'menor', bomba: 0.4,
  c: { bombo: ['bk', 3], seco: ['bd', -1.5], pl: ['pe', -4, 0, 0.2], rp: ['rp', -14, 0.35], ch: ['ch', -7.5, -0.2], tb: ['kt', -6.5, 0.15], bx: ['bs', -2], b2: ['b8', -6], ld: ['ld', -2.5, 0, 0.12, 0.15, { o: 55 }], pk: ['pk', -8.5, -0.25, 0.15, 0.22], gr: ['gr', -12.5, 0, 0.4], pu: ['pu', -6.5, 0.2, 0.1], vb: ['vb', -13, 0.4, 0.3], pa: ['pa', -15.5, 0, 0.4] },
  h: { A: 'Gm | Gm | Eb | D7', B: 'Eb | F | Gm | Gm', P: 'Gm' },
  d: {
    bombo: 'x.....x...x.....', 'bombo/r': 'x...x...x...x...', 'bombo/m': 'x...............', seco: '....x.......x..x', pl: '....x.......x...', 'pl/q': '........x.......', rp: 'r.rRr.rRr.rRr.rR', ch: '..x...x...x...x.', 'ch/r': 'x.a.x.a.x.a.x.a.', tb: '..MM..A...MM..S. | ..MM..A...AA..GG', pu: '........U....... | ........D...d.u.', gr: 'E............... | ................', 'gr/q': 'E.....E.O....... | E.....E.I.......', vb: '................ | ........x.......',
    bx: '_1.1...1.1...1.7. | 1.1...1.1...4.3.', 'bx/r': '_1...8...1...8.7.', b2: '_1-------5---7---',
    ld: "~5:1 -:1 5:1 -:1 6:1 5:1 -:2 3:1 -:1 3:1 -:1 4:1 3:1 -:2 | 5:1 -:1 5:1 -:1 6:1 5:1 -:2 1':1 -:1 7:1 -:1 5:1 4:1 -:2 | 6:1 -:1 6:1 -:1 7:1 6:1 -:2 3:1 -:1 3:1 -:1 5:1 3:1 -:2 | 5:1 -:1 5:1 -:1 6:1 5:1 -:2 4:1 -:1 2:1 -:1 #7,:1 2:1 -:2",
    'ld/r': "~1':4 -:2 1':1 2':1 3':2 2':2 1':2 6:2 | 2':4 -:2 2':1 3':1 4':2 3':2 2':2 7:2 | 3':4 -:2 3':1 4':1 5':2 4':2 3':2 2':2 | 1':6 -:2 5:2 4:2 5:2 7:2",
    pk: '#1.23.21.3.21.43.', pa: '=x---------------' },
  v: { a: { cala: 'ld bx pk', bombo: 'x.....x...x.x.x.', seco: '....x.......xxxx', tb: '..MM..A.SSAAMMGG' }, b: { cala: 'ld pk pa', bombo: 'x...x...xxxxxxxx' } },
  f: [['entrada', 4, 'P', 'rp pu gr tb bombo/m', { f: [1300, 7000] }], ['entrada', 4, 'P', 'rp pu tb ch pl', { v: 'a', sobe: 1 }], ['tema', 8, 'A', 'bombo seco rp ch bx tb pl vb', { p: 0.9 }], ['tema', 8, 'A', 'bombo seco rp ch bx tb pl ld gr', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r seco pl ch/r bx/r ld/r pk pa tb', { p: 1, v: 'b' }], ['quebra', 8, 'P', 'bombo/m b2 pl/q pu gr/q pk', { desce: 1, f: [600, 9000], sobe: 1 }], ['tema', 8, 'A', 'bombo seco rp ch bx tb pl ld vb gr', { p: 1, v: 'a' }], ['refrão', 8, 'B', 'bombo/r seco pl ch/r bx/r ld/r pk pa tb', { p: 1 }], ['refrão', 8, 'B', 'bombo/r seco pl ch/r rp bx/r ld/r pk pa tb gr', { p: 0.8, v: 'b' }], ['tema', 8, 'A', 'bombo seco rp ch bx tb pl ld pu', { p: 1, v: 'a' }], ['saída', 4, 'P', 'bombo/m b2 rp pu gr', { desce: 1 }]] });

// ==================== KIZOMBA ====================
T({ id: 'kz1', nome: 'Fica Mais Um Bocado', artista: 'Nelo da Contra-Costa', g: 'kizomba', bpm: 90, tom: 57, modo: 'menor', bal: 'suave', eco: 3,
  c: { bombo: ['bz', 3], cx: ['cx', -3.5, 0, 0.18], ar: ['ar', -7, 0.25, 0.15], ch: ['ch', -8, -0.2], sh: ['sk', -5.5, 0.3], bx: ['bx', 0], tc: ['tc', -12, -0.18, 0.2], pa: ['pa', -16, 0, 0.35], gt: ['gt', -9, 0.32, 0.2, 0.2], vz: ['vz', -6, 0, 0.3, 0.12], co: ['co', -13, 0, 0.4], fl: ['fl', -9.5, -0.2, 0.35, 0.2, { o: 57 }] },
  h: { A: 'Am9 | Fmaj7 | C6 | G', B: 'Dm9 | G | Cmaj7 | E7', C: 'Fmaj7 | G | Em7 | Am7 | Fmaj7 | G | E7 | E7' },
  d: {
    bombo: 'x.......o..o....', 'bombo/r': 'x.....o.x..o....', cx: '....x.......x...', ar: 'x..x..x.x..x..x.', ch: 'x.x.x.x.x.x.x.x.', sh: '.x.x.x.x.x.x.x.x',
    bx: '_1------1..5-5... | 1------1..5-4.c. | 1------1..5-5... | 1------1..5.3.c.', 'bx/r': '_1-----5-1--.5-c. | 1-----5-1--.5-7.',
    tc: '=x-----..o----... | x-----..o--.x--.', 'tc/r': '=x---..x--..x--..', pa: '=x---------------', gt: '#1.3.5.4.6.5.4.3.', 'gt/2': '#..5.6.5.4...3.2.',
    vz: "~-:4 5:2 5:2 6:2 5:2 3:4 | 1':3 7:3 6:2 5:4 -:4 | -:4 5:2 5:2 6:2 5:2 3:2 2:2 | 2:6 3:2 2:4 -:4 | -:4 5:2 5:2 6:2 5:2 3:4 | 1':3 7:3 6:2 1':6 -:2 | -:2 1':2 7:2 5:2 4:2 3:2 4:2 5:2 | 4:2 2:6 -:8",
    'vz/r': "~4':3 3':3 2':2 1':4 1':2 3':2 | 2':6 7:2 4:4 -:4 | 3':3 2':3 7:2 5:4 5:2 7:2 | 2':6 #7:6 -:4 | 4':3 3':3 2':2 1':4 3':2 4':2 | 4':6 2':2 7:4 -:4 | 3':3 2':3 7:2 5:4 3:2 5:2 | 5:4 #7:4 2':4 -:4",
    co: "~(-2)1':12 -:4 | 2':12 -:4 | 5:12 -:4 | #7:12 -:4", 'fl/x': "~-:16 | -:12 1':1 2':1 3':2 | 5':4 -:12 | -:12 2':1 3':1 4':2 | 3':4 -:12 | -:14 5':2 | 3':4 -:12 | -:8 2':2 4':2 7:4",
    fl: "~-:2 3':2 5':4 4':2 3':2 1':4 | 2':6 4':2 2':6 -:2 | -:2 2':2 5':4 4':2 2':2 7:4 | 1':12 -:4 | -:2 3':2 5':4 6':2 5':2 3':4 | 4':6 2':2 4':6 -:2 | 5':4 4':2 3':2 2':4 #7:4 | 2':12 -:4" },
  v: { a: { cala: 'bx', bombo: 'x.......o..ox.x.', cx: '....x.......x.ox' }, b: { cx: '....x......xx.xx', bombo: 'x.......x.......' } },
  f: [['entrada', 4, 'A', 'gt tc pa sh'], ['tema', 8, 'A', 'bombo cx ar ch sh bx tc pa gt vz', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r cx ar ch sh bx/r tc/r pa gt/2 vz/r co', { p: 0.4, v: 'b' }], ['tema', 8, 'A', 'bombo cx ar ch sh bx tc gt vz fl/x', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r cx ar ch sh bx/r tc/r pa gt/2 vz/r co', { p: 0.4, v: 'b' }], ['ponte', 8, 'C', 'ar sh bx tc pa fl gt', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r cx ar ch sh bx/r tc/r pa gt/2 vz/r co', { p: 0.4 }], ['saída', 4, 'A', 'gt tc pa sh ar bx']] });

T({ id: 'kz2', nome: 'Lua na Marginal', artista: 'Yara do Cacimbo', g: 'kizomba', bpm: 85, tom: 50, modo: 'menor', bal: 'suave', eco: 3,
  c: { bombo: ['bz', 3], cx: ['ar', -6, 0.05, 0.3], pl: ['pm', -7, -0.1, 0.35], ch: ['ch', -6, -0.25], sc: ['sc', -9, 0.35], cg: ['cg', -3.5, -0.35, 0.2], bx: ['bx', 0], tc: ['tc', -9.5, -0.12, 0.25, 0.1], pa: ['pa', -14.5, 0, 0.4], sx: ['sx', -7, 0.08, 0.32, 0.15, { o: 50 }], cu: ['cu', -11.5, 0, 0.45, 0, { o: 50 }], gt: ['gt', -10, 0.35, 0.25, 0.2] },
  h: { A: 'Dm9 | Bbmaj7 | Gm9 | A7', B: 'Bbmaj7 | C | Fmaj7 | Dm7 | Gm7 | C7 | Fmaj7 | A7', C: 'Gm9 | A7 | Dm9 | Dm9' },
  d: {
    bombo: 'x......o..x.....', 'bombo/r': 'x..o...x..x..o..', cx: '...x..x....x..x.', 'cx/r': '...x..x...x.x...', pl: '....x.......x...', ch: '..x...x...x...x.', sc: 'xoxoxoxoxoxoxoxo', cg: '......h....h.H.. | ......h..l.lL...',
    bx: '_1-------1.5-..7. | 1-------1.5-..c.', 'bx/r': '_1---1.5-..8-5.c. | 1---1.5-..5-3.c.', tc: '=..x---.x-....x-.', 'tc/r': '=x--.x--.x--.x-..', pa: '=x---------------', gt: '#..4...5...6.5...',
    sx: "~1':6 7:2 5:4 -:4 | 6:3 5:3 4:2 5:6 -:2 | -:2 4:2 6:2 1':2 2':4 1':4 | #7:6 2':2 5:4 -:4 | 1':6 2':2 3':4 -:4 | 1':3 7:3 6:2 5:6 -:2 | -:2 4:2 5:2 6:2 1':3 7:3 6:2 | 5:8 #7:4 -:4",
    'sx/r': "~5':4 4':2 3':2 1':6 -:2 | 2':4 3':2 4':2 2':6 -:2 | 3':4 2':2 1':2 7:4 5:4 | 1':8 -:4 5:2 6:2 | 1':3 2':3 1':2 4:6 -:2 | 2':3 1':3 7:2 4:6 -:2 | 5:2 7:2 1':2 3':2 5':6 -:2 | 5':3 4':3 3':2 2':4 #7:4",
    cu: "~(-2)3':14 -:2 | 2':14 -:2 | 7:14 -:2 | 3':14 -:2 | 1':14 -:2 | 2':14 -:2 | 7:14 -:2 | #7:14 -:2", 'cu/c': "~(-2)1':14 -:2 | #7:14 -:2 | 3':14 -:2 | 3':14 -:2" },
  v: { a: { cala: 'bx', cg: '......h.HHLLlLtt', bombo: 'x......o..x...x.' } },
  f: [['entrada', 4, 'A', 'tc pa gt sc'], ['tema', 8, 'A', 'bombo cx pl ch sc bx tc pa sx', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r cx/r pl ch sc cg bx/r tc/r pa cu sx/r', { p: 0.35 }], ['tema', 8, 'A', 'bombo cx pl ch sc cg bx tc gt sx', { v: 'a' }], ['ponte', 4, 'C', 'cg sc pa tc cu/c bx'], ['refrão', 8, 'B', 'bombo/r cx/r pl ch sc cg bx/r tc/r pa cu sx/r gt', { p: 0.35, v: 'a' }], ['tema', 4, 'A', 'bombo cx pl ch sc bx tc pa sx'], ['saída', 4, 'C', 'tc pa gt sc bx cu/c']] });

T({ id: 'kz3', nome: 'Candando', artista: 'Os Manos Kyame', g: 'kizomba', bpm: 95, tom: 53, modo: 'maior', bal: 'suave', eco: 3,
  c: { bombo: ['bz', 3], cx: ['cx', -3.5, 0, 0.15], ar: ['ar', -7, 0.3, 0.15], ch: ['ch', -8, -0.2], dk: ['dk', -12.5, 0.3], bx: ['bx', 0], gt: ['gt', -7, 0.28, 0.18, 0.12], g2: ['gt', -10.5, -0.35, 0.2], tc: ['tc', -14.5, -0.1, 0.2], pa: ['pa', -17.5, 0, 0.35], fl: ['fl', -7, 0.05, 0.28, 0.12, { o: 65 }], co: ['co', -9.5, 0, 0.35, 0, { o: 53 }], vz: ['vz', -6.5, 0, 0.28, 0.1, { o: 53 }] },
  h: { A: 'F | C/E | Dm7 | Bb', B: 'Bb | C | Am7 | Dm7 | Gm7 | C7 | F | F', C: 'Dm | Am | Bb | C7' },
  d: {
    bombo: 'x.......x..o....', 'bombo/r': 'x..o....x..o..o.', cx: '....x.......x...', ar: '...x..x....x..x.', ch: 'x.x.x.x.x.x.x.x.', dk: 'd.uid.uid.uid.ui',
    bx: '_1--.1...5-..5.c. | 1--.1...5-..3.2.', 'bx/r': '_1--.5-..8--.5-c.', gt: '#1.3.4.3.5.3.4.3. | 2.4.5.4.6.4.5.4.', 'gt/r': '#..3..4.5..4..3..', g2: '=..x..x....x..x..', tc: '=x-------x---....', pa: '=x---------------',
    fl: "~3':2 5':2 3':2 2':2 1':4 -:4 | 2':2 3':2 2':2 7:2 5:4 -:4 | 1':2 3':2 1':2 7:2 6:4 -:4 | 4':3 3':3 2':2 1':4 -:4 | 3':2 5':2 3':2 5':2 6':4 5':4 | 5':3 3':3 2':2 5:4 -:4 | 6:2 1':2 3':2 5':2 4':2 3':2 1':4 | 2':3 1':3 6:2 1':4 -:4",
    vz: "~5:4 3:2 5:2 1':4 -:4 | 7:3 6:3 5:2 2:4 -:4 | 6:4 5:2 3:2 6:4 -:4 | 6:2 5:2 4:2 5:2 6:4 -:4 | 5:4 3:2 5:2 1':4 2':4 | 2':3 1':3 7:2 5:4 -:4 | 1':4 7:2 6:2 5:4 3:4 | 4:3 5:3 6:2 1':4 -:4",
    'vz/r': "~4':3 3':3 1':2 6:4 -:4 | 2':3 1':3 7:2 5:4 -:4 | 3':3 5':3 3':2 1':2 7:2 5:4 | 1':3 3':3 1':2 6:6 -:2 | 6:2 1':2 2':2 4':2 3':4 2':4 | 2':3 4':3 2':2 7:4 5:4 | 1':6 2':2 3':4 5':4 | 1':12 -:4",
    co: "~(-2)6:3 -:1 6:3 -:9 | 7:3 -:1 7:3 -:9 | 5:3 -:1 5:3 -:9 | 1':3 -:1 1':3 -:9 | 4':3 -:1 4':3 -:9 | 2':3 -:1 2':3 -:9 | 3':3 -:1 3':3 -:9 | 5:8 -:8" },
  v: { a: { cala: 'bx gt', cx: '....x...x.x.xxxx' } },
  f: [['entrada', 4, 'A', 'gt dk pa ar'], ['tema', 8, 'A', 'bombo cx ar ch dk bx gt pa fl', { v: 'a' }], ['tema', 8, 'A', 'bombo cx ar ch dk bx gt tc vz'], ['refrão', 8, 'B', 'bombo/r cx ar ch dk bx/r gt/r g2 tc pa vz/r co', { p: 0.4, v: 'a' }], ['ponte', 8, 'C', 'bombo ar ch dk bx tc pa g2 gt'], ['refrão', 8, 'B', 'bombo/r cx ar ch dk bx/r gt/r g2 tc pa vz/r co', { p: 0.4, v: 'a' }], ['refrão', 8, 'B', 'bombo/r cx ar ch dk bx/r gt/r g2 tc pa vz/r co', { p: 0.4, tr: 2 }], ['saída', 4, 'A', 'gt dk pa ar fl', { tr: 2 }]] });

T({ id: 'kz4', nome: 'Carta Sem Selo', artista: 'Tina Kalema', g: 'kizomba', bpm: 88, tom: 52, modo: 'menor', bal: 'suave', eco: 4,
  c: { bombo: ['bz', 3], cx: ['ar', -6, 0, 0.3], sh: ['sc', -9.5, 0.25], cg: ['cg', -3.5, -0.3, 0.2], bx: ['bx', 0.5], vl: ['vl', -5, 0.15, 0.22, 0.08], v2: ['vl', -8.5, -0.35, 0.25], pa: ['pa', -15.5, 0, 0.4], vz: ['vz', -6.5, 0, 0.32, 0.1, { o: 52 }], cu: ['cu', -12.5, 0, 0.45, 0, { o: 52 }], ks: ['ks', -9.5, 0.4, 0.3, 0.25] },
  h: { A: 'Em | Em/D | Cmaj7 | B7', B: 'Am7 | D7 | Gmaj7 | Cmaj7 | Am7 | B7 | Em | Em', C: 'C | D | Em | Em | C | D | B7 | B7' },
  d: {
    bombo: 'x.........x.....', 'bombo/r': 'x.....o...x..o..', cx: '....x.......x...', sh: 'x.xox.xox.xox.xo', cg: '..h...B...hHb.B. | ..h...B..lLh..B.',
    bx: '_1---------5-..1. | 1---------5-..c.', 'bx/r': '_1-----1.5---..c. | 1-----1.5---3.c.', vl: '#1.3.4.5.4.3.5.4. | 1.3.4.6.5.3.4.3.', 'vl/r': '#1..3..5.4..3..5.', v2: '=x---..o-..x-..o-', pa: '=x---------------', ks: '#....7..6.....8..',
    vz: "~3:4 4:2 5:6 -:4 | 5:2 4:2 3:2 4:2 2:4 -:4 | 3:4 2:2 1:6 -:4 | 2:4 4:2 #7,:6 -:4 | 5:4 6:2 5:6 -:4 | 1':2 7:2 5:2 4:2 5:4 -:4 | 3:2 5:2 7:2 6:2 5:4 3:4 | 2:4 #7,:4 2:6 -:2",
    'vz/r': "~1':6 7:2 1':2 3':2 1':4 | 2':4 1':2 7:2 4:4 -:4 | 7:6 5:2 7:2 2':2 7:4 | 6:4 5:2 3:2 5:4 -:4 | 1':3 7:3 1':2 3':4 4':4 | 4':4 2':4 #7:4 2':4 | 1':8 5:4 3:4 | 1:10 -:6",
    cu: "~(-2)3':14 -:2 | 2':14 -:2 | 2':14 -:2 | 1':14 -:2 | 3':14 -:2 | #7:14 -:2 | 3':14 -:2 | 5:14 -:2", 'cu/c': "~(-2)1':14 -:2 | 2':14 -:2 | 3':14 -:2 | 5:14 -:2 | 1':14 -:2 | 2':14 -:2 | #7:14 -:2 | 4':14 -:2" },
  v: { a: { cala: 'bx', cg: '..h.B.hHhHL.LlTT' } },
  f: [['entrada', 4, 'A', 'vl ks'], ['tema', 8, 'A', 'bombo cx sh bx vl vz pa'], ['refrão', 8, 'B', 'bombo/r cx sh cg bx/r vl/r v2 pa cu vz/r', { p: 0.3, v: 'a' }], ['tema', 8, 'A', 'bombo cx sh cg bx vl v2 vz ks'], ['ponte', 8, 'C', 'sh cg bx pa cu/c ks vl', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r cx sh cg bx/r vl/r v2 pa cu vz/r', { p: 0.3 }], ['saída', 4, 'A', 'vl ks pa bx']] });

// ==================== SEMBA ====================
T({ id: 'sb1', nome: 'Domingo no Quintal', artista: 'Conjunto Mulemba Velha', g: 'semba', bpm: 112, tom: 55, modo: 'maior', bal: 'semba',
  c: { bombo: ['bz', -2.5], cg: ['cg', -4, -0.25, 0.12], dk: ['dk', -10, 0.3, 0.08], ng: ['ng', -5, -0.4, 0.12], pl: ['pg', -3.5, 0.1, 0.25], bx: ['bx', -1.5], gt: ['gt', -6, 0.18, 0.2], g2: ['gt', -9.5, -0.35, 0.15, 0, { gate: 0.7 }], vz: ['vz', -6, 0, 0.25, 0, { o: 55 }], co: ['co', -7, 0, 0.32, 0, { o: 55 }], gr: ['gr', -13, 0.2, 0.35] },
  h: { A: 'G | G | C | D7', B: 'C | D7 | G Em | Am D7', S: 'G | C | D7 | G' },
  d: {
    bombo: 'o......xx......x', cg: '....B.hH....B.hH | ....B.hH..b.B.hH', dk: 'DiudDiudDiudDiud', 'dk/r': 'DiudDiudDiudDudu', ng: '..........m.A.m. | G.....t.....A.TT', pl: '....p.......p...', 'pl/r': 'x...x...x...x...',
    bx: '_1--5-.8.5-.5-.c. | 1--5-.8.5-.3-.c.', 'bx/r': '_1--1-.5.8-.5-.c.', g2: '=..x..x.x..x..x..',
    gt: "~(-2)3':2 3':1 5':2 3':1 2':2 1':2 2':1 3':2 1':1 5:2 | 6:2 5:1 6:2 1':1 2':2 3':2 2':1 1':2 6:1 5:2 | 6:2 6:1 1':2 6:1 1':2 4':2 3':1 1':2 6:1 1':2 | 2':2 2':1 4':2 2':1 1':2 7:2 6:1 7:2 2':1 5:2",
    'gt/a': '#3.45.4.63.45.4.3 | 4.35.4.64.53.4.3', 'gt/s': "~(-2)5':1 3':1 5':1 3':1 -:1 5':1 3':1 1':1 5':1 3':1 5':1 3':1 -:1 2':1 1':2 | 6':1 4':1 6':1 4':1 -:1 6':1 4':1 1':1 6':1 4':1 6':1 4':1 -:1 3':1 1':2 | 4':1 2':1 4':1 2':1 -:1 4':1 2':1 7:1 4':1 2':1 4':1 2':1 -:1 1':1 7:2 | 3':2 1':1 5:2 1':1 3':2 5':2 3':1 2':1 1':4",
    vz: "~5:2 1':2 1':1 2':2 3':3 2':2 1':4 | -:16 | 6:2 1':2 1':1 2':2 1':3 6:2 5:4 | -:16 | 5:2 1':2 1':1 2':2 3':3 4':2 5':4 | -:16 | 4':3 3':3 1':2 6:4 1':4 | 2':3 1':3 7:2 5:4 -:4",
    co: "~(-2)-:16 | -:2 3':2 3':1 2':2 1':1 2':2 3':2 -:4 | -:16 | -:2 2':2 2':1 1':2 7:1 1':2 2':2 -:4 | -:16 | -:2 5':2 5':1 4':2 3':1 2':2 3':2 -:4 | -:16 | -:16",
    'co/r': "~(-2)1':3 1':3 2':2 1':4 -:4 | 2':3 2':3 3':2 2':4 -:4 | 3':3 3':3 2':2 1':2 2':2 3':4 | 4':3 3':3 2':2 7:2 1':2 2':4 | 1':3 1':3 2':2 1':4 -:4 | 2':3 2':3 3':2 2':2 4':2 3':2 2':2 | 3':3 5':3 3':2 1':4 3':4 | 4':3 2':3 4':2 2':2 7:2 2':4",
    gr: '................ | ................ | ................ | ............U...' },
  v: { a: { cala: 'bx g2', cg: 'H.hHL.lLH.HLTTHH', ng: 'G..m..A.G.mmAATT' }, b: { cala: 'co', dk: 'DiudDiudD...D...', cg: 'HhHhLlLlHHLLTTTT' } },
  f: [['entrada', 4, 'A', 'gt dk'], ['entrada', 4, 'A', 'gt dk g2 cg bx', { v: 'a' }], ['tema', 8, 'A', 'bombo cg dk bx g2 gt/a vz co ng'], ['refrão', 8, 'B', 'bombo cg dk/r bx/r g2 gt/a co/r ng pl', { v: 'a' }], ['tema', 8, 'A', 'bombo cg dk bx g2 gt/a vz co ng'], ['refrão', 8, 'B', 'bombo cg dk/r bx/r g2 gt/a co/r ng pl gr', { v: 'b' }], ['ponte', 8, 'S', 'bombo cg dk bx/r g2 gt/s ng pl/r gr', { v: 'a' }], ['refrão', 8, 'B', 'bombo cg dk/r bx/r g2 gt/a co/r ng pl'], ['refrão', 8, 'B', 'bombo cg dk/r bx/r g2 gt/a co/r ng pl gr', { v: 'a' }], ['saída', 4, 'A', 'gt dk g2 cg bx bombo']] });

T({ id: 'sb2', nome: 'O Fato do Kota', artista: 'Banda Estrela do Catambor', g: 'semba', bpm: 118, tom: 50, modo: 'maior', bal: 'semba',
  c: { bombo: ['bz', -1], cx: ['ar', -8.5, 0.1, 0.15], cg: ['cg', -5.5, -0.25, 0.12], dk: ['dk', -10, 0.32, 0.08], ag: ['ag', -13, 0.4, 0.15], bx: ['bx', -1.5], g2: ['gt', -9.5, -0.35, 0.15, 0, { gate: 0.65 }], og: ['og', -11.5, 0.2, 0.2], mt: ['mt', -6.5, 0.05, 0.22], co: ['co', -7, 0, 0.3, 0, { o: 50 }], sx: ['sx', -7.5, -0.1, 0.25, 0, { o: 50 }], pl: ['pg', -3.5, 0, 0.25], gt: ['gt', -10, 0.25, 0.18] },
  h: { A: 'D | D | A7 | A7 | A7 | A7 | D | D', B: 'G | D | A7 | D D7', C: 'Bm | F#7 | Bm | E7 | G | D | A7 | A7' },
  d: {
    bombo: 'x..o....x..o..o.', 'bombo/r': 'x..o..o.x..o..xo', cx: '...x..x....x..x.', cg: 'b.hHb.h.L.hHb.t.', dk: 'd.uDd.u.d.uDd.uu', ag: 'B..A..A.B..A.A..', 'ag/r': 'B.AA.A.B.AA.A.A.', pl: '....x.......x...',
    bx: '_1--5-.8.5-.5-.1. | 1--5-.8.5-.6-.c.', 'bx/r': '_1-.1..5.8-.5..c.', g2: '=..x..x.x..x..x..', og: '=..o..x.....x.o..', gt: '#4.56.5.46.54.5.6 | 5.46.5.45.64.5.4',
    mt: "~(-2)5:1 5:2 3:1 5:2 1':2 -:2 5:1 6:1 5:2 3:2 | 5:1 5:2 3:1 5:2 1':4 -:6 | 4:1 4:2 2:1 4:2 7:2 -:2 4:1 5:1 4:2 2:2 | 4:1 4:2 2:1 4:2 5:4 -:6 | 5:2 7:1 5:1 7:2 2':2 -:2 1':1 7:1 5:2 4:2 | 2':3 1':3 7:2 5:4 -:4 | 1':2 5:1 3:1 5:2 1':2 2':2 1':2 7:2 6:2 | 5:3 3:3 1:2 1:4 -:4",
    'mt/r': "~(-2)-:6 6:1 1':1 -:8 | -:6 3':1 3':1 -:8 | -:6 2':1 2':1 -:4 7:2 2':2 | 1':2 -:2 1':1 -:1 1':2 -:8",
    co: "~5:3 5:3 6:2 5:4 3:4 | 1':3 7:3 6:2 5:4 -:4 | 4:3 4:3 5:2 4:4 2:4 | 7:3 6:3 5:2 4:4 -:4 | 4:3 4:3 5:2 7:4 5:4 | 2':3 1':3 7:2 5:4 -:4 | 1':3 7:3 6:2 5:2 6:2 5:4 | 3:3 2:3 1:2 1:4 -:4",
    'co/r': "~(-2)6:2 6:2 1':2 6:2 1':4 -:4 | 5:2 5:2 1':2 5:2 3':4 -:4 | 2':2 2':2 1':2 7:2 2':4 -:4 | 1':3 3':3 1':2 1':4 -:4",
    sx: "~6:4 1':2 3':2 1':4 6:4 | #1':4 7:2 #1':2 3':4 #1':4 | 3':3 2':3 1':2 6:4 -:4 | 7:3 6:3 #4:2 3:4 -:4 | 6:3 1':3 2':2 4':4 3':4 | 3':3 1':3 5:2 3:4 5:4 | 5:2 7:2 2':2 4':2 3':2 2':2 1':2 7:2 | 5:8 7:4 2':4" },
  v: { a: { cala: 'bx g2 og', cg: 'H.HL.LH.HLTTHHLL', cx: '....x..xx.xxxxxx' }, b: { cala: 'mt co bx', cg: '....B.hHHHHHLLLL' } },
  f: [['entrada', 8, 'A', 'dk mt bx g2 cg ag', { v: 'a' }], ['tema', 8, 'A', 'bombo cx cg dk ag bx g2 og co gt'], ['refrão', 8, 'B', 'bombo/r cx cg dk ag/r bx/r g2 og co/r mt/r pl', { p: 0.4, v: 'b' }], ['tema', 8, 'A', 'bombo cx cg dk ag bx g2 og mt', { v: 'a' }], ['ponte', 8, 'C', 'bombo cx cg dk bx g2 og sx', { v: 'a' }], ['tema', 8, 'A', 'bombo cx cg dk ag bx g2 og co gt'], ['refrão', 8, 'B', 'bombo/r cx cg dk ag/r bx/r g2 og co/r mt/r pl', { p: 0.4, v: 'b' }], ['refrão', 8, 'B', 'bombo/r cx cg dk ag/r bx/r g2 og co/r mt/r pl', { p: 0.4, tr: 2 }], ['saída', 8, 'A', 'dk mt bx g2 cg ag bombo', { tr: 2 }]] });

T({ id: 'sb3', nome: 'Zungueira da Manhã', artista: 'Mestre Kaluxa e os Sete da Ilha', g: 'semba', bpm: 104, tom: 57, modo: 'menor', bal: 'semba', eco: 3,
  c: { bombo: ['bz', -2], cg: ['cg', -3, -0.28, 0.15], dk: ['dk', -10, 0.32, 0.1], sc: ['sc', -6.5, -0.3], bx: ['bx', -1], vl: ['vl', -6.5, 0.22, 0.2], v2: ['vl', -9.5, -0.35, 0.2, 0, { gate: 0.8 }], fl: ['fl', -8.5, -0.12, 0.32, 0.12, { o: 57 }], vz: ['vz', -6, 0, 0.28], co: ['cu', -11, 0, 0.4], ng: ['ng', -1, 0.1, 0.2] },
  h: { A: 'Am | Dm | E7 | Am', B: 'F | C | G | E7', C: 'Dm | Am | E7 | Am' },
  d: {
    bombo: 'o......xx......x', cg: '....B.h.....B.hH | ..b.B.hH..b.B.h.', dk: 'd.udd.udd.udd.ud', 'dk/r': 'DiudDiudDiudDiud', sc: '..x...x...x...x.', ng: 'g.......m....a.. | g.......m..a.at.',
    bx: '_1--5-.8.5-.5-.c. | 1--v-.1.5-.3-.c.', 'bx/r': '_1--5-.1.8-.5-.c.', vl: '#1.34.3.51.34.5.4 | 1.34.3.54.35.4.3', v2: '=..x..x....x..x..',
    fl: "~-:4 5':3 6':1 5':4 3':4 | -:4 4':3 5':1 4':4 1':4 | -:2 2':2 4':3 2':1 #7:4 5:4 | 1':12 -:4 | -:4 3':3 4':1 5':8 | 6':3 5':3 4':2 1':4 -:4 | 5':2 4':2 3':2 2':2 #7:4 2':4 | 1':12 -:4",
    'fl/s': "~4':3 5':1 6':4 5':2 4':2 1':4 | 3':3 4':1 5':4 4':2 3':2 1':4 | 2':3 3':1 4':4 3':2 2':2 #7:4 | 1':14 -:2",
    vz: "~-:2 5:2 5:1 6:2 5:1 3:4 -:4 | -:2 4:2 4:1 5:2 4:1 1:4 -:4 | -:2 2:2 2:1 3:2 2:1 #7,:2 2:2 4:4 | 3:3 2:3 1:6 -:4 | -:2 1':2 1':1 7:2 5:1 6:2 5:2 -:4 | -:2 6:2 6:1 5:2 4:1 5:2 4:2 -:4 | -:2 4:2 5:1 4:2 2:1 #7:2 5:2 2':4 | 1':10 -:6",
    'vz/r': "~1':3 1':3 3':2 1':4 6:4 | 5:3 7:3 5:2 3:4 5:4 | 7:3 7:3 2':2 7:4 4:4 | 2':3 1':3 #7:2 5:4 -:4 | 1':3 1':3 3':2 4':2 3':2 1':4 | 3':3 5':3 3':2 1':2 7:2 5:4 | 4':3 3':3 2':2 7:4 2':4 | 2':3 1':3 #7:2 #7:4 -:4",
    co: "~(-2)1':14 -:2 | 5:14 -:2 | 2':14 -:2 | #7:14 -:2" },
  v: { a: { cala: 'bx v2', cg: '..h.B.hHL.l.HhTT' } },
  f: [['entrada', 4, 'A', 'vl dk'], ['entrada', 4, 'A', 'vl dk fl bx sc'], ['tema', 8, 'A', 'bombo cg dk sc bx vl v2 vz', { v: 'a' }], ['refrão', 8, 'B', 'bombo cg dk/r sc bx/r vl v2 vz/r co ng'], ['tema', 8, 'A', 'bombo cg dk sc bx vl v2 fl ng', { v: 'a' }], ['tema', 8, 'A', 'bombo cg dk sc bx vl v2 vz'], ['refrão', 8, 'B', 'bombo cg dk/r sc bx/r vl v2 vz/r co ng', { v: 'a' }], ['refrão', 8, 'B', 'bombo cg dk/r sc bx/r vl v2 vz/r co ng'], ['saída', 4, 'C', 'vl dk fl/s bx sc']] });

T({ id: 'sb4', nome: 'Funje de Sábado', artista: 'Nandinho & o Pessoal da Chata', g: 'semba', bpm: 121, tom: 60, modo: 'maior', bal: 'semba',
  c: { bombo: ['bz', -1.5], cx: ['cx', -6, 0, 0.12], cg: ['cg', -7, -0.28, 0.12], dk: ['dk', -9, 0.3, 0.08], la: ['la', -8, 0.42, 0.12], bx: ['bx', -1.5], cn: ['cn', -7.5, 0.12, 0.22], g2: ['gt', -9.5, -0.35, 0.15, 0, { gate: 0.65 }], gt: ['gt', -10.5, 0.25, 0.18], co: ['co', -8, 0, 0.3, 0, { o: 48 }], gr: ['gr', -13.5, 0.15, 0.3], pl: ['pg', -4, 0, 0.25] },
  h: { A: 'C Am | Dm G7', B: 'F G7 | C Am | Dm G7 | C', S: 'C | F | G7 | C' },
  d: {
    bombo: 'x.....o.x......x', 'bombo/r': 'x...x...x...x..x', cx: '...o..x....o..x.', cg: 'H.h.B.H.h.h.B.LL | H.h.B.H.h.t.LLHH', dk: 'uiDiuiDiuiDiuiDd', la: 'A..a..a.A..a..a.', pl: '....x.......x...', 'pl/r': 'x...x...x..x..x.',
    bx: '_1--5-.1.1--5-.1. | 1--5-.1.1--5-.c.', 'bx/r': '_1-.1..5.1-.1..c.', g2: '=..x..x.x..x..x..', gt: '#3.45.4.53.45.6.5',
    cn: "~(-2)3':2 3':1 2':1 3':2 5':2 3':2 1':1 2':1 3':2 1':2 | 4':2 4':1 3':1 4':2 2':2 7:2 2':1 1':1 7:2 5:2 | 1':2 1':1 7:1 1':2 3':2 1':2 6:1 7:1 1':2 3':2 | 2':3 4':3 2':2 7:2 2':2 5:4",
    'cn/s': "~(-2)5':1 5':1 3':2 5':1 5':1 3':2 1':2 3':2 5':4 | 6':1 6':1 4':2 6':1 6':1 4':2 1':2 4':2 6':4 | 5':1 4':1 2':2 4':1 4':1 2':2 7:2 2':2 4':4 | 3':2 2':1 1':3 5:2 1':4 -:4",
    co: "~-:16 | -:4 4':2 2':2 7:2 2':2 5:4 | -:16 | -:4 2':2 4':2 2':2 1':2 7:4", 'co/r': "~(-2)1':2 1':2 1':2 6:2 7:2 7:2 2':4 | 3':2 3':2 3':2 1':2 3':2 1':2 6:4 | 4':2 4':2 4':2 2':2 4':2 2':2 7:4 | 3':3 2':3 1':2 1':4 -:4",
    gr: '................ | ............E.E.' },
  v: { a: { cala: 'bx g2 cn', cg: 'H.HL.LH.HLHLTTTT', cx: 'x..x..x.xxxxxxxx' } },
  f: [['entrada', 4, 'A', 'cn dk la'], ['entrada', 4, 'A', 'cn dk la bx g2 cg', { v: 'a' }], ['tema', 8, 'A', 'bombo cx cg dk la bx g2 cn', { p: 0.3 }], ['tema', 8, 'A', 'bombo cx cg dk la bx g2 gt co gr', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r cx cg dk la bx/r g2 gt co/r pl', { p: 0.4 }], ['ponte', 8, 'S', 'bombo cg dk la bx/r g2 cn/s pl/r gr', { v: 'a' }], ['tema', 8, 'A', 'bombo cx cg dk la bx g2 cn co gt', { p: 0.3, v: 'a' }], ['refrão', 8, 'B', 'bombo/r cx cg dk la bx/r g2 gt co/r pl', { p: 0.4 }], ['refrão', 8, 'B', 'bombo/r cx cg dk la bx/r g2 gt co/r pl gr', { tr: 2, p: 0.4, v: 'a' }], ['saída', 4, 'A', 'cn dk la bx bombo g2', { tr: 2 }]] });

// ==================== AFRO-HOUSE ====================
T({ id: 'ah1', nome: 'Onda Grande', artista: 'DJ Maresia da Ilha', g: 'afrohouse', bpm: 122, tom: 53, modo: 'menor', bal: 'suave', bomba: 0.45, eco: 3,
  c: { bombo: ['bh', 3], pl: ['pe', -5, 0, 0.3], ch: ['ch', -7.5, 0.12], sk: ['sk', -10, -0.35], cg: ['cg', -5, 0.3, 0.18], ng: ['ng', -4.5, -0.3, 0.2], ag: ['ag', -10.5, 0.45, 0.2, 0.1], bx: ['bs', -1.5, 0, 0, 0, { o: 29 }], mr: ['mr', -3, -0.15, 0.25, 0.15], pa: ['pa', -12, 0, 0.35], co: ['co', -8, 0, 0.42, 0.1, { o: 53 }], cu: ['cu', -10.5, 0, 0.5, 0, { o: 53 }], ks: ['ks', -10, 0.38, 0.3, 0.3] },
  h: { A: 'Fm9 | Fm9 | Dbmaj7 | Eb', B: 'Dbmaj7 | Eb | Fm9 | Cm7', P: 'Dbmaj7 | Cm7 | Fm9 | Fm9' },
  d: {
    bombo: 'x...x...x...x...', pl: '....x.......x...', ch: '..a...a...a...a.', 'ch/r': 'x.A.x.a.x.A.x.ao', sk: 'x.xxx.xxx.xxx.xx', cg: '...h..H....l..L. | ...h..H..t.l.lL.', 'cg/r': 'b.hh.bH.b.hl.bLt', ng: 'G.....m...A...m. | G.....m...A.a.T.', ag: '..A..b....A..A.b',
    bx: '_1..1....1...7.5. | 1..1....1.5.7.c.', 'bx/r': '_1..1.1..8..1.7.. | 1..1.1..5..7.8..',
    mr: "~1:1 -:1 3:1 5:1 -:1 4:1 -:1 3:1 5:1 -:1 4:1 3:1 -:1 1:1 7,:2 | 1:1 -:1 3:1 5:1 -:1 4:1 -:1 3:1 7:1 -:1 5:1 4:1 -:1 3:1 4:2", 'mr/r': "~6:1 -:1 1':1 3':1 -:1 1':1 -:1 6:1 1':1 -:1 3':1 1':1 -:1 6:1 5:2 | 7:1 -:1 2':1 4':1 -:1 2':1 -:1 7:1 2':1 -:1 4':1 2':1 -:1 7:1 6:2 | 1':1 -:1 3':1 5':1 -:1 3':1 -:1 1':1 3':1 -:1 5':1 3':1 -:1 1':1 7:2 | 7:1 -:1 2':1 5':1 -:1 2':1 -:1 7:1 2':1 -:1 4':1 2':1 -:1 7:1 5:2",
    pa: '=x---------------', 'pa/s': '=..x---..x---..x-', co: "~(-2)5:3 -:1 5:2 4:2 3:4 -:4 | -:16 | 3:3 -:1 5:2 4:2 3:4 -:4 | -:16", 'co/r': "~(-2)1':8 3':4 1':4 | 2':8 4':4 2':4 | 3':8 5':4 3':4 | 2':12 -:4", cu: "~(-2)3':14 -:2 | 2':14 -:2 | 1':14 -:2 | 5':14 -:2", ks: '#7..5..8..6..9.7.' },
  v: { a: { cala: 'bombo bx', cg: 'HhHhLlLlHHLLTTTT', ng: 'G..m..A.G.m.AATT' } },
  f: [['entrada', 8, 'A', 'bombo ch sk mr', { f: [350, 5000] }], ['entrada', 8, 'A', 'bombo ch sk cg ng pl mr ag', { v: 'a' }], ['tema', 8, 'A', 'bombo ch sk cg ng pl mr ag bx pa', { p: 0.6 }], ['tema', 8, 'A', 'bombo ch/r sk cg ng pl mr bx pa co', { v: 'a', sobe: 2 }], ['quebra', 8, 'P', 'pa cu ks sk mr', { f: [500, 9000], sobe: 2, desce: 0.7 }], ['refrão', 16, 'B', 'bombo ch/r sk cg/r ng pl mr/r bx/r pa/s co/r ks', { p: 0.9, v: 'a' }], ['ponte', 4, 'A', 'ng cg/r sk co ag', { sobe: 1 }], ['refrão', 8, 'B', 'bombo ch/r sk cg/r ng pl mr/r bx/r pa/s co/r ks', { p: 0.9 }], ['saída', 4, 'A', 'bombo sk cg mr pa', { f: [6000, 500] }]] });

T({ id: 'ah2', nome: 'Cinco da Matina', artista: 'Sala Ngoma', g: 'afrohouse', bpm: 119, tom: 60, modo: 'menor', bal: 'norte', bomba: 0.35, eco: 3,
  c: { bombo: ['bh', 3], ar: ['ar', -7, 0.2, 0.25, 0.15], ch: ['ch', -4.5, -0.15], sc: ['sc', -10, 0.35], ng: ['ng', -3.5, -0.15, 0.16], cg: ['cg', -3, 0.35, 0.15], bx: ['bs', -1.5, 0, 0, 0, { o: 31 }], ks: ['ks', -5, 0.1, 0.25, 0.18, { o: 60 }], tc: ['tc', -11.5, -0.25, 0.3, 0.15, { lp: 1800 }], vz: ['vz', -6, 0, 0.35, 0.18, { o: 48 }], co: ['co', -9, 0, 0.42, 0, { o: 48 }], pa: ['pa', -16.5, 0, 0.4], gr: ['gr', -12.5, 0.2, 0.45], fe: ['fe', -16.5, 0.4, 0.2] },
  h: { A: 'Cm7 | Cm7 | Abmaj7 | Gm7', B: 'Fm9 | Gm7 | Cm7 | Cm7' },
  d: {
    bombo: 'x...x...x...x...', ar: '...x..x....x..x.', ch: '..x...x...x...x.', 'ch/r': '..a...a...a..xa.', sc: 'x.oxx.oxx.oxx.ox', ng: 'G..mA.tG.mA.bAtT | G..mA.tG.mA.A.T.', 'ng/s': 'GtmAGtmAGtmAGmAT | G.GmA.AmG.mAATTT', cg: '....h.b...l.h.b. | ....h.b..Hl.L.bt', fe: 'x..x..x.x..x..x.',
    bx: '_1.....1...8.7.5. | 1.....1...5.7.c.', 'bx/r': '_1..1..8...7.5.7.',
    ks: "~5:2 1':1 5:2 3':1 2':2 1':1 5:2 7:1 5:2 3:2 | 5:2 1':1 5:2 3':1 2':2 1':1 7:2 5:1 4:2 3:2", 'ks/r': "~1':2 6:1 1':2 4':1 3':2 1':1 6:2 1':1 6:2 4:2 | 2':2 7:1 2':2 4':1 2':2 7:1 5:2 7:1 5:2 4:2 | 3':2 1':1 3':2 5':1 4':2 3':1 1':2 7:1 5:2 1':2 | 3':2 1':1 3':2 5':1 4':2 3':1 1':2 7:1 1':4",
    tc: '=...x--..x--...x-', pa: '=x---------------',
    vz: "~-:6 5:2 5:2 4:2 5:4 | 3:3 4:3 3:2 1:4 -:4 | -:6 6:2 6:2 5:2 3:4 | 4:3 5:3 4:2 2:4 -:4 | -:6 1':2 1':2 7:2 5:4 | 5:3 7:3 5:2 3:4 -:4 | -:6 3:2 5:2 6:2 1':4 | 7:3 5:3 4:2 5:4 -:4",
    co: "~(-2)-:12 5:2 5:2 | 3:4 -:8 5:2 5:2 | 3:4 -:12 | -:16", 'co/r': "~(-2)1':4 1':2 6:2 4:4 -:4 | 2':4 2':2 7:2 5:4 -:4 | 3':4 3':2 2':2 1':4 -:4 | -:8 3':2 2':2 1':4", gr: '................ | ............O...' },
  v: { a: { ng: 'G.GmA.AmGGMMAATT', cala: 'bombo bx tc' } },
  f: [['entrada', 8, 'A', 'ks sc fe', { f: [600, 9000] }], ['entrada', 8, 'A', 'bombo ks sc ng ar ch', { v: 'a' }], ['tema', 8, 'A', 'bombo ks sc ng cg ar ch bx vz', { p: 0.5 }], ['refrão', 8, 'B', 'bombo ks/r sc ng cg ar ch/r bx/r co/r tc pa', { p: 0.7, v: 'a' }], ['quebra', 8, 'A', 'ng/s sc co gr fe', { desce: 0.6, sobe: 1 }], ['tema', 8, 'A', 'bombo ks sc ng cg ar ch/r bx vz tc', { p: 0.7, v: 'a' }], ['refrão', 16, 'B', 'bombo ks/r sc ng cg ar ch/r bx/r co/r tc pa gr', { p: 0.8, v: 'a' }], ['saída', 6, 'A', 'ks sc ng fe pa']] });

T({ id: 'ah3', nome: 'Pôr do Sol no Mussulo', artista: 'Brisa & Kutona', g: 'afrohouse', bpm: 116, tom: 57, modo: 'menor', bal: 'suave', bomba: 0.3, eco: 3,
  c: { bombo: ['bh', 3], pl: ['pm', -7, 0.1, 0.35], ch: ['ch', -5, -0.2], sk: ['sk', -9.5, 0.3], cg: ['cg', -4, -0.35, 0.2], bx: ['bx', -1], gt: ['gt', -6.5, 0.22, 0.25, 0.22], g2: ['gm', -10.5, -0.35, 0.15, 0.1], tc: ['tc', -12, -0.12, 0.25], pa: ['pa', -12.5, 0, 0.4], fl: ['fl', -7, 0.05, 0.38, 0.2, { o: 57 }], cu: ['cu', -9.5, 0, 0.5], mr: ['mr', -7, 0.4, 0.3, 0.2] },
  h: { A: 'Am9 | Em7 | Fmaj7 | G6', B: 'Dm9 | Em7 | Fmaj7 | G', C: 'Fmaj7 | G | Am9 | Am9' },
  d: {
    bombo: 'x...x...x...x...', pl: '....x.......x...', ch: '..x...x...x...x.', 'ch/r': '..a...a...a...a.', sk: 'x.xox.xox.xox.xo', cg: '..h...h..Hl...L. | ..h...h..Hl.L.t.',
    bx: '_1-..1-..5-..7-.. | 1-..1-..8-5.3.c.', 'bx/r': '_1-1..5-.8-..5-c.', gt: '#1.3.5.3.6.5.3.5. | 2.4.5.4.6.5.4.3.', 'gt/r': '#4.5.7.5.6.5.4.5.', g2: '#3.33.3.33.3.33.3', tc: '=..x---..x-..x---', pa: '=x---------------',
    fl: "~-:4 5':4 3':4 2':4 | 1':6 7:2 5:4 -:4 | -:4 3':4 1':4 3':4 | 2':10 -:6 | -:4 5':4 6':2 5':2 3':4 | 2':6 4':2 5':4 -:4 | -:2 3':2 5':4 3':2 1':2 5:4 | 7:6 2':2 7:4 -:4",
    'fl/r': "~4':6 3':2 1':4 -:4 | 5':6 4':2 2':4 -:4 | 6':4 5':2 3':2 1':4 3':4 | 2':4 4':4 5':4 -:4",
    cu: "~(-2)1':14 -:2 | 2':14 -:2 | 3':14 -:2 | 4':14 -:2", 'cu/c': "~(-2)3':14 -:2 | 2':14 -:2 | 3':14 -:2 | 5:14 -:2", mr: '#..6..5....4..5..' },
  v: { a: { cala: 'bombo bx', cg: 'h.h.l.l.H.H.L.TT' } },
  f: [['entrada', 8, 'A', 'gt pa sk', { f: [500, 10000] }], ['tema', 8, 'A', 'bombo sk ch cg gt pa bx', { v: 'a' }], ['tema', 8, 'A', 'bombo sk ch cg pl gt pa bx fl g2'], ['refrão', 8, 'B', 'bombo sk ch/r cg pl gt/r pa bx/r fl/r tc cu g2', { p: 0.5, v: 'a' }], ['ponte', 8, 'C', 'pa cu/c gt mr sk tc', { sobe: 2, f: [900, 12000] }], ['tema', 8, 'A', 'bombo sk ch cg pl gt pa bx fl g2 mr', { p: 0.5 }], ['refrão', 16, 'B', 'bombo sk ch/r cg pl gt/r pa bx/r fl/r tc cu g2 mr', { p: 0.6, v: 'a' }], ['saída', 4, 'A', 'gt pa sk cg']] });

// ==================== TARRAXINHA ====================
T({ id: 'tx1', nome: 'Devagarinho', artista: 'Neide Calema', g: 'tarraxinha', bpm: 88, tom: 60, modo: 'menor', bal: 'suave', bomba: 0.3, eco: 3,
  c: { bombo: ['bh', 2], bx: ['b8', -1.5], pl: ['pe', -4, 0, 0.25], sh: ['sk', -6.5, 0.3], cl: ['cl', -15, -0.4, 0.3, 0.3], pk: ['pk', -3.5, 0.15, 0.25, 0.3, { lp: 3200 }], tc: ['tc', -14, -0.2, 0.3], pa: ['pa', -15.5, 0, 0.4], vz: ['vz', -7, 0, 0.32, 0.15], cu: ['cu', -11.5, 0, 0.45], ks: ['ks', -8.5, 0.35, 0.3, 0.3] },
  h: { A: 'Cm9 | Abmaj7 | Fm9 | G7', B: 'Abmaj7 | Bb | Cm9 | Gm7' },
  d: {
    bombo: 'x.........x.....', 'bombo/r': 'x.....x...x.....', bx: '_1--------.1--5--', 'bx/r': '_1-----1--.5--7--', pl: '....x.......x...', sh: '..x...x...x...x.', 'sh/r': '..x.o.x...x.o.xo', cl: '......x......x..',
    pk: "~5:2 -:1 5:1 7:2 5:2 3:2 -:2 4:2 3:2 | 3:2 -:1 3:1 5:2 3:2 1:2 -:2 7,:2 1:2 | 4:2 -:1 4:1 6:2 5:2 4:2 -:2 3:2 1:2 | 2:2 -:1 2:1 4:2 2:2 #7,:2 -:2 2:2 5:2", 'pk/r': '#4..6..5.4..3..5.', tc: '=x-----..x----...', pa: '=x---------------',
    vz: "~-:8 5:2 4:2 3:4 | 3:6 4:2 5:4 -:4 | -:8 4:2 3:2 1:4 | 2:6 4:2 2:4 -:4 | -:4 1':4 7:2 5:2 3:4 | 1':3 7:3 5:2 3:4 -:4 | -:4 6:4 5:2 4:2 1:4 | 2:4 4:4 5:4 -:4",
    'vz/r': "~1':6 7:2 5:4 3:4 | 2':6 1':2 7:4 4:4 | 3':6 2':2 1':4 5:4 | 7:4 5:4 2:4 -:4", cu: "~(-2)3':14 -:2 | 2':14 -:2 | 3':14 -:2 | 7:14 -:2", ks: '#..7...6..8...5..' },
  v: { a: { cala: 'bx', pl: '....x.......x.xo', sh: '..x...x.xoxoxoxo' } },
  f: [['entrada', 4, 'A', 'pk pa cl sh', { f: [500, 8000] }], ['tema', 8, 'A', 'bombo bx pl sh cl pk pa', { v: 'a' }], ['tema', 8, 'A', 'bombo bx pl sh cl pk tc vz', { p: 0.3 }], ['refrão', 8, 'B', 'bombo/r bx/r pl sh/r cl pk/r pa cu vz/r ks', { p: 0.4, v: 'a' }], ['quebra', 4, 'A', 'pk pa cl ks', { f: [500, 6000], sobe: 1 }], ['refrão', 8, 'B', 'bombo/r bx/r pl sh/r cl pk/r pa cu vz/r ks', { p: 0.4, v: 'a' }], ['tema', 4, 'A', 'bombo bx pl sh cl pk tc pa'], ['saída', 4, 'A', 'pk pa cl sh bx']] });

T({ id: 'tx2', nome: 'Sombra na Parede', artista: 'DJ Cacimbo', g: 'tarraxinha', bpm: 82, tom: 54, modo: 'menor', bal: 'suave', bomba: 0.25, eco: 4,
  c: { bombo: ['bk', 2, 0, 0, 0, { lp: 1800 }], bx: ['b8', -2, 0, 0, 0, { o: 30 }], pl: ['pm', -4, 0.05, 0.35], ar: ['ar', -7, 0.35, 0.3, 0.2], sh: ['sc', -8, -0.3], vb: ['vb', -14.5, 0.4, 0.4], tc: ['tc', -7, -0.1, 0.3, 0.2, { lp: 2600 }], hu: ['hu', -8, 0.25, 0.25, 0.2], cu: ['cu', -10.5, 0, 0.5, 0, { o: 54 }], sx: ['sx', -8.5, 0.1, 0.4, 0.2, { o: 54 }], gt: ['gt', -9, 0.35, 0.3, 0.25] },
  h: { A: 'F#m7 | F#m7 | Dmaj7 | C#m7', B: 'Bm7 | C#m7 | Dmaj7 | E' },
  d: {
    bombo: 'x..x......x.....', 'bombo/r': 'x..x..x...x..o..', bx: '_1-1------.1----- | 1-1------.5--7--', 'bx/r': '_1-1--5---.1--7--', pl: '....x.......x...', ar: '..x..x.....x..x.', sh: 'x...x...x...x...', 'sh/r': 'x.x.x.x.x.x.x.x.', vb: '................ | ................ | ................ | ............x...',
    tc: "~1:3 5:3 3:2 5:4 -:4 | 1:3 5:3 3:2 7,:4 -:4 | 6,:3 3:3 1:2 5:4 -:4 | 5,:3 2:3 7,:2 4:4 -:4", 'tc/r': '=x---..x---..x---', hu: '~-:8 1:2 2:2 1:4 | -:16', cu: "~(-2)3:14 -:2 | 5:14 -:2 | 3:14 -:2 | 4:14 -:2", 'cu/r': "~(-2)1':14 -:2 | 7:14 -:2 | 1':14 -:2 | 2':14 -:2",
    sx: "~-:4 5:2 7:2 1':6 -:2 | 7:3 5:3 4:2 3:6 -:2 | -:4 3:2 5:2 1':4 3':4 | 2':6 7:2 5:6 -:2", 'sx/r': "~4:4 6:4 1':6 -:2 | 2':4 7:4 5:6 -:2 | 3':4 1':4 5:4 3:4 | 4:4 7:4 2':6 -:2", gt: '#....5...6....4..' },
  v: { a: { cala: 'bx', pl: '....x.......x..x', ar: '..x..x..xxxxoooo' } },
  f: [['entrada', 4, 'A', 'tc sh cu'], ['tema', 8, 'A', 'bombo bx pl ar sh tc vb hu', { v: 'a' }], ['tema', 8, 'A', 'bombo bx pl ar sh tc vb sx gt'], ['refrão', 8, 'B', 'bombo/r bx/r pl ar sh/r tc/r cu/r sx/r', { p: 0.35, v: 'a' }], ['quebra', 4, 'A', 'tc cu hu sh', { sobe: 1 }], ['refrão', 8, 'B', 'bombo/r bx/r pl ar sh/r tc/r cu/r sx/r gt', { p: 0.35 }], ['saída', 4, 'A', 'tc sh cu bx hu']] });

T({ id: 'tx3', nome: 'Só Mais Esta', artista: 'Grupo Luar do Rangel', g: 'tarraxinha', bpm: 93, tom: 59, modo: 'menor', bal: 'suave', bomba: 0.3, eco: 3,
  c: { bombo: ['bh', 1.5], bx: ['b8', -2, 0, 0, 0, { o: 28 }], cx: ['cx', -3, 0, 0.2], pl: ['pe', -4, 0, 0.3], sh: ['sk', -7, 0.3], cg: ['cg', -2.5, -0.35, 0.2, 0.1], ks: ['ks', -2.5, 0.12, 0.25, 0.22, { o: 59 }], gt: ['gt', -7, 0.35, 0.25, 0.15], pa: ['pa', -14.5, 0, 0.4], co: ['co', -9, 0, 0.4, 0.1, { o: 47 }], ld: ['ld', -9.5, -0.15, 0.3, 0.3, { o: 59, lp: 2400 }], og: ['og', -17.5, -0.2, 0.3] },
  h: { A: 'Bm7 | G | D | F#m7', B: 'G | A | Bm7 | Bm7' },
  d: {
    bombo: 'x.....x...x.....', 'bombo/r': 'x.....x.x.x..o..', bx: '_1-----1---5---.. | 1-----1---7---..', 'bx/r': '_1-----1-5---8-..', cx: '....x.......x...', pl: '....x.......x...', sh: '..x...x...x...x.', 'sh/r': 'x.x.x.x.x.x.x.x.', cg: '..h..h....h..H.. | ..h..h..l.h.L.t.',
    ks: "~1':3 7:3 5:2 7:3 5:3 3:2 | 1':3 6:3 5:2 3:4 5:4 | 7:3 5:3 3:2 5:3 7:3 5:2 | 2':3 7:3 5:2 2:4 5:4", 'ks/r': '#5.6..7.5.6..8.7.', gt: '#..3...4...5...4.', pa: '=x---------------', og: '=x--.....x--.....',
    co: "~(-2)-:8 3':2 2':2 1':4 | -:8 1':2 7:2 6:4 | -:8 7:2 5:2 3:4 | -:8 2':2 1':2 7:4", 'co/r': "~(-2)1':4 1':2 3':2 1':4 -:4 | 2':4 2':2 4':2 2':4 -:4 | 3':4 3':2 5':2 3':4 -:4 | 1':8 -:8",
    ld: "~3':6 1':2 6:4 -:4 | 2':6 4':2 7:4 -:4 | 5':6 3':2 1':4 -:4 | 1':2 7:2 5:4 3:4 -:4" },
  v: { a: { cala: 'bx', cg: 'h.h.H.H.l.l.LLTT', cx: '....x...x...x.xo' } },
  f: [['entrada', 4, 'A', 'ks pa sh', { f: [700, 9000] }], ['tema', 8, 'A', 'bombo bx cx sh cg ks gt pa', { v: 'a' }], ['tema', 8, 'A', 'bombo bx cx pl sh cg ks gt co og', { p: 0.3 }], ['refrão', 8, 'B', 'bombo/r bx/r cx pl sh/r cg ks/r pa co/r ld', { p: 0.4, v: 'a' }], ['quebra', 4, 'A', 'ks cg pa sh', { sobe: 1 }], ['tema', 8, 'A', 'bombo bx cx pl sh cg ks gt co og', { p: 0.3, v: 'a' }], ['refrão', 8, 'B', 'bombo/r bx/r cx pl sh/r cg ks/r pa co/r ld gt', { p: 0.4 }], ['saída', 4, 'A', 'ks pa sh bx']] });

// ==================== KAZUKUTA (Carnaval) ====================
T({ id: 'kk1', nome: 'Esquina 9 Vem a Descer', artista: 'Kazukuta da Esquina 9', g: 'kazukuta', bpm: 98, tom: 55, modo: 'mixo', bal: 'rua',
  c: { bombo: ['br', 3], cm: ['cm', -3, 0.12, 0.12], la: ['la', -4, -0.28, 0.12], l2: ['la', -6, 0.38, 0.15, 0, { r: 0.86 }], rp: ['rp', -9, 0.25], ng: ['ng', -4, 0.1, 0.1], pl: ['pg', -3.5, 0, 0.25], ap: ['ap', -17.5, 0.2, 0.25], mt: ['mt', -7, 0.05, 0.22, 0, { o: 55 }], tu: ['mt', -3.5, 0, 0.1, 0, { o: 43, lp: 700, seco: 1 }], co: ['co', -7, 0, 0.3, 0, { o: 55 }], gr: ['gr', -13, -0.15, 0.35] },
  h: { A: 'G | F | C | G', B: 'G | G | D7 | G', P: 'G' },
  d: {
    bombo: 'X.......x..a....', 'bombo/r': 'X..a....x..a..A.', cm: 'x..rx..rx.r.x.rr', la: 'A..b..A.B..a..A.', 'la/r': 'A.ab.aA.B.ab.aAa', l2: '..C.c...C...c.C.', rp: 'r.r.r.r.r.r.r.r.', 'rp/r': 'r.irr.irr.irr.iR', ng: 'G..m..A.G..m.aA. | G..m..A.G.mmAATT', pl: 'x.......x.......', 'pl/r': 'x...x...x.x.x...', ap: 'W............... | ................ | ........w.w.w... | ................', 'ap/q': 'w.w.w...W.......',
    tu: "~1:3 -:1 5,:3 -:1 1:3 -:1 5,:2 -:2 | 7,:3 -:1 4,:3 -:1 7,:3 -:1 4,:2 -:2 | 4,:3 -:1 1:3 -:1 4,:3 -:1 6,:2 -:2 | 1:3 -:1 5,:3 -:1 1:3 -:1 5,:2 -:2", 'tu/r': "~1:3 -:1 5,:3 -:1 1:3 -:1 5,:2 -:2 | 1:3 -:1 5,:3 -:1 1:3 -:1 6,:2 -:2 | 5,:3 -:1 2:3 -:1 5,:3 -:1 2:2 -:2 | 1:3 -:1 5,:3 -:1 1:3 -:1 5,:2 -:2",
    mt: "~(-2)5:2 5:1 6:1 5:2 3:2 5:2 1':2 -:4 | 7:2 7:1 1':1 7:2 4:2 7:2 2':2 -:4 | 1':2 1':1 2':1 1':2 6:2 4:2 6:2 -:4 | 5:2 3':2 2':2 1':2 1':4 -:4", 'mt/r': "~(-2)3':3 3':3 2':2 1':4 5:4 | 3':3 3':3 2':2 1':2 2':2 3':4 | 4':3 4':3 3':2 2':2 1':2 2':4 | 3':3 2':3 1':2 1':4 -:4",
    co: "~(-2)1':3 1':3 1':2 7:2 6:2 5:4 | 7:3 7:3 7:2 1':2 7:2 4:4 | 6:3 6:3 6:2 1':2 6:2 4:4 | 5:3 3:3 5:2 5:4 -:4", 'co/r': "~(-2)-:8 5:2 5:2 1':4 | -:8 3':2 2':2 1':4 | -:8 2':2 2':2 4':4 | -:8 3':2 2':2 1':4", gr: '................ | ............E.E. | ................ | ............O...' },
  v: { a: { cala: 'rp', la: 'AAbbAAbbAAAABBBB', cm: 'x.rrx.rrxxxxxxxx', ng: 'G.mmA.mmGGMMAATT', ap: 'W.......w.w.w.w.' } },
  f: [['entrada', 4, 'P', 'bombo rp la ap'], ['entrada', 4, 'P', 'bombo cm rp la l2 ng ap', { v: 'a' }], ['tema', 8, 'A', 'bombo cm rp la l2 ng tu mt pl gr', { p: 0.4 }], ['conversa', 8, 'A', 'bombo cm rp la l2 ng tu co', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r cm rp/r la/r l2 ng tu/r mt/r co/r pl', { p: 0.5, v: 'a' }], ['quebra', 4, 'P', 'bombo la/r pl/r ap/q gr ng'], ['tema', 8, 'A', 'bombo cm rp la l2 ng tu mt co', { p: 0.4, v: 'a' }], ['refrão', 8, 'B', 'bombo/r cm rp/r la/r l2 ng tu/r mt/r co/r pl gr', { p: 0.5 }], ['saída', 4, 'P', 'bombo rp la ng cm ap gr']] });

T({ id: 'kk2', nome: 'União na Avenida', artista: 'União Sol do Musseque', g: 'kazukuta', bpm: 114, tom: 60, modo: 'maior', bal: 'rua',
  c: { bombo: ['br', 1.5], cm: ['cm', -1.5, 0.1, 0.12], la: ['la', -8, -0.35, 0.12], ag: ['ag', -12.5, 0.4, 0.15], sc: ['sc', -10.5, -0.2], dk: ['dk', -11, 0.3], pl: ['pg', -3.5, 0, 0.25], ap: ['ap', -19, -0.2, 0.25], bx: ['bx', -3.5], mt: ['mt', -7, 0.08, 0.22, 0, { o: 60 }], m2: ['mt', -9.5, -0.3, 0.25], co: ['co', -7, 0, 0.3, 0, { o: 48 }], gr: ['gr', -13.5, 0.15, 0.35] },
  h: { A: 'C | G7 | G7 | C | C7 | F | G7 | C', B: 'F | C | G7 | C', P: 'C' },
  d: {
    bombo: 'x......aX......a', 'bombo/r': 'x..a...aX..a..aA', cm: 'x.rrx.rrx.rrx.rr', 'cm/r': 'xrrrxrrrxrrrxrxr', la: 'A..a..a.A..a..a.', ag: 'B..A..A.B.A..A..', sc: 'x.xxx.xxx.xxx.xx', dk: 'DiudDiudDiudDiud', pl: '....x.......x...', ap: 'W............... | ................ | ................ | ............w.w.', 'ap/q': 'W...w.w.W...w.w.',
    bx: '_1--...5.1--..5.. | 1--...5.1--.3.c.', 'bx/r': '_1--.5--.8--.5.c.', m2: '=..x..x.x..x..x..',
    mt: "~(-2)3':3 3':1 3':2 2':2 1':2 5:2 1':4 | 2':3 2':1 2':2 1':2 7:2 5:2 7:4 | 4':3 4':1 4':2 3':2 2':2 1':2 7:2 2':2 | 1':2 7:2 1':2 3':2 5':4 -:4 | 5':3 5':1 5':2 4':2 3':2 1':2 5:4 | 6:2 1':2 4':2 3':2 4':4 1':4 | 5':2 4':2 3':2 2':2 1':2 7:2 6:2 7:2 | 1':3 5:3 3:2 1:4 -:4",
    co: "~3':3 3':3 2':2 1':4 -:4 | 2':3 1':3 7:2 5:4 -:4 | 2':3 2':3 1':2 7:4 -:4 | 1':3 2':3 1':2 5:4 -:4 | 3':3 4':3 5':2 3':4 -:4 | 4':3 3':3 1':2 6:4 -:4 | 4':3 3':3 2':2 7:4 -:4 | 1':12 -:4",
    'co/r': "~(-2)4':3 4':3 4':2 1':2 4':2 1':4 | 5':3 5':3 5':2 3':2 5':2 3':4 | 4':3 4':3 4':2 2':2 4':2 2':4 | 3':3 2':3 1':2 1':4 -:4", 'mt/r': "~(-2)-:12 6:2 1':2 | -:12 5:2 1':2 | -:12 7:2 2':2 | -:8 1':1 1':1 1':2 1':4",
    gr: '................ | ............E.O.' },
  v: { a: { cala: 'bx m2', cm: 'xxrrxxrrxxxxxxxx', bombo: 'x...x...xaxaAAAA', ap: 'W.......w.w.w.w.' } },
  f: [['entrada', 4, 'P', 'cm bombo ap sc'], ['tema', 8, 'A', 'cm bombo ap sc la ag bx mt m2', { p: 0.4, v: 'a' }], ['conversa', 8, 'A', 'cm bombo sc la ag dk bx m2 co pl'], ['refrão', 8, 'B', 'cm/r bombo/r sc la ag dk bx/r m2 co/r mt/r pl', { p: 0.5, v: 'a' }], ['quebra', 4, 'P', 'cm/r bombo/r ap/q gr la'], ['tema', 8, 'A', 'cm bombo ap sc la ag bx mt m2 pl', { p: 0.4 }], ['refrão', 8, 'B', 'cm/r bombo/r sc la ag dk bx/r m2 co/r mt/r pl gr', { p: 0.5, v: 'a' }], ['tema', 8, 'A', 'cm bombo ap sc la ag dk bx mt co m2 pl', { tr: 2, p: 0.5, v: 'a' }], ['refrão', 8, 'B', 'cm/r bombo/r sc la ag dk bx/r m2 co/r mt/r pl gr', { tr: 2, p: 0.5 }], ['saída', 4, 'P', 'cm bombo ap/q sc gr', { tr: 2 }]] });

T({ id: 'kk3', nome: 'Bloco da Maré', artista: 'Unidos da Maré', g: 'kazukuta', bpm: 104, tom: 50, modo: 'dorico', bal: 'rua',
  c: { bombo: ['br', 2.5], ng: ['ng', -2.5, -0.12, 0.12], cg: ['cg', -3.5, 0.32, 0.12], pu: ['pu', -6.5, 0.2, 0.12], la: ['la', -8.5, -0.38, 0.12], sc: ['sc', -9, 0.3], ag: ['ag', -14.5, -0.25, 0.15], pl: ['pg', -4, 0, 0.25], ap: ['ap', -18, 0.25, 0.25], cn: ['cn', -11, 0.15, 0.22, 0, { o: 50 }], bx: ['bx', -4], vz: ['vz', -6, 0, 0.22, 0, { o: 50 }], co: ['co', -7, 0, 0.3, 0, { o: 50 }], gr: ['gr', -13, 0.1, 0.35] },
  h: { A: 'Dm | G | Dm | G', B: 'F | C | G | Dm', P: 'Dm' },
  d: {
    bombo: 'x...a..aX...a...', 'bombo/r': 'x..aa..aX..aa.A.', ng: 'G..mA..mG.m.A.aT | G..mA..mG.mmA.TT', 'ng/s': 'G.mmA.mmG.mmATAT | GtGtMtMtAtAtTTTT', cg: '..h..h..H..h.lL.', pu: 'U...d...U.d.D... | U...d...U.d.D.d.', la: 'a.bAa.bAa.bAa.bA', sc: 'x.oxx.oxx.oxx.ox', ag: 'B.A.AB.AB.A.AB.A', pl: '....x..x....x...', 'pl/r': 'x...x..x..x.x...', ap: 'W............... | ................ | ................ | ................', 'ap/q': 'W.......w..w..w.',
    bx: '_1--.5.8.1--.5.7. | 1--.5.8.1--.5.c.', cn: '=....x-..x-....x-', 'cn/r': "~(-2)3':2 3':1 4':1 5':2 4':2 3':4 -:4 | 2':2 2':1 3':1 4':2 2':2 7:4 -:4 | 1':2 1':1 2':1 4':2 1':2 6:4 -:4 | 1':3 7:3 5:2 1':4 -:4",
    vz: "~1':2 1':1 2':2 3':1 2':2 1':2 7:2 5:4 | 6:3 5:3 4:2 6:4 -:4 | -:16 | -:16 | 5':2 5':1 4':2 3':1 4':2 3':2 1':2 5:4 | 6:3 1':3 2':2 1':4 -:4 | -:16 | -:16", co: "~(-2)-:16 | -:16 | 3':3 3':3 2':2 1':4 -:4 | 4':3 3':3 2':2 1':4 -:4", 'co/r': "~(-2)3':4 3':2 4':2 5':4 3':4 | 2':4 2':2 3':2 4':4 2':4 | 4':4 3':2 1':2 6:4 1':4 | 3':3 2':3 1':2 1':4 -:4",
    gr: '................ | ................ | ............U... | ................' },
  v: { a: { cala: 'la ag', ng: 'GGmmAAmmGMATGMAT', bombo: 'x.a.x.a.x.a.xxxx', ap: 'W.......w.w.w...' } },
  f: [['entrada', 4, 'P', 'bombo sc pu ap'], ['entrada', 4, 'P', 'bombo sc pu ng la cg', { v: 'a' }], ['tema', 8, 'A', 'bombo sc pu ng la cg ag bx vz co cn'], ['refrão', 8, 'B', 'bombo/r sc pu ng la cg ag bx co/r cn/r pl', { p: 0.4, v: 'a' }], ['tema', 8, 'A', 'bombo sc pu ng la cg ag bx vz co cn gr', { v: 'a' }], ['quebra', 6, 'P', 'ng/s sc pu pl/r ap/q'], ['refrão', 8, 'B', 'bombo/r sc pu ng la cg ag bx co/r cn/r pl', { p: 0.4, v: 'a' }], ['refrão', 8, 'B', 'bombo/r sc pu ng la cg ag bx co/r cn/r pl gr', { p: 0.4 }], ['saída', 4, 'P', 'bombo sc pu ng ap']] });

// ==================== REBITA / MASSEMBA ====================
T({ id: 'rb1', nome: 'Umbigada de Salão', artista: 'Os Cavalheiros da Rebita', g: 'rebita', bpm: 104, tom: 55, modo: 'maior', bal: 'salao',
  c: { bombo: ['br', -1], ng: ['ng', -3, -0.2, 0.18], dk: ['dk', -8.5, 0.28, 0.1], fe: ['fe', -15.5, 0.42, 0.15], pl: ['pg', -4, -0.1, 0.3], bx: ['bx', -2], cn: ['cn', -6.5, 0.08, 0.24, 0, { o: 55 }], c2: ['cn', -12.5, -0.25, 0.2], vl: ['vl', -9, -0.35, 0.2, 0, { gate: 0.8 }], co: ['co', -10, 0, 0.35, 0, { o: 55 }], gr: ['gr', -13, 0.2, 0.35] },
  h: { A: 'G | D7 | D7 | G', B: 'C | G | D7 | G', C: 'Em | B7 | Em | Em | Am | Em | B7 | D7' },
  d: {
    bombo: 'x.......x.......', ng: '....b...G...b... | ....b...G...M.A.', 'ng/r': 'G...b..mG...M.A. | G...b..mG.m.MAAT', dk: 'DiudDiudDiudDiud', fe: 'x.o.x.o.x.o.x.o.', pl: '................ | ................ | ................ | ............x.x.',
    bx: '_1--.....5--..... | 1--.....5--...c.', 'bx/r': '_1--...1.5--...5. | 1--...1.5--.3.c.', vl: '=....x.......x...', 'vl/r': '=..x.x.x...x.x.x.', c2: '=..x...x...x...x.',
    cn: "~(-2)5:2 1':2 3':2 3':1 2':1 1':2 3':2 5':4 | 4':2 4':1 3':1 2':2 1':2 7:2 2':2 4':4 | 4':2 4':1 3':1 2':2 1':2 7:2 6:2 5:4 | 1':2 3':1 2':1 1':2 7:2 1':4 -:4", 'cn/r': "~(-2)6:2 1':2 4':2 3':1 2':1 1':2 4':2 6':4 | 5':2 5':1 4':1 3':2 2':2 1':2 3':2 5':4 | 4':2 4':1 5':1 4':2 3':2 2':2 1':2 7:2 2':2 | 1':4 5:2 3:2 1:4 -:4",
    'cn/c': "~3':2 1':1 3':1 2':2 1':2 6:2 1':2 3':4 | 2':2 7:1 2':1 3':2 2':2 #5:2 7:2 2':4 | 1':2 6:1 1':1 3':2 2':2 1':2 7:2 6:4 | 3:2 6:1 7:1 1':2 7:2 6:4 -:4 | 4':2 2':1 4':1 3':2 2':2 1':2 2':2 6:4 | 3':2 1':1 3':1 2':2 1':2 6:2 7:2 1':4 | 2':2 7:1 2':1 3':2 2':2 7:2 #5:2 7:4 | 7:2 1':2 2':2 1':2 7:2 6:2 5:4", co: "~(-2)1':4 -:2 1':2 4':4 -:4 | 3':4 -:2 3':2 1':4 -:4 | 2':4 -:2 2':2 4':4 -:4 | 3':4 1':4 -:8", gr: '................ | ................ | ................ | ............U...' },
  v: { a: { cala: 'bx vl', ng: 'G...b...M.A.MAAT', pl: '............x.x.' } },
  f: [['entrada', 4, 'A', 'dk cn'], ['tema', 8, 'A', 'dk bombo ng fe bx vl cn c2', { v: 'a' }], ['refrão', 8, 'B', 'dk bombo ng/r fe bx/r vl/r cn/r c2 pl', { v: 'a' }], ['tema', 8, 'A', 'dk bombo ng fe bx vl cn c2 pl'], ['ponte', 8, 'C', 'dk bombo ng fe bx vl/r cn/c c2', { v: 'a' }], ['refrão', 8, 'B', 'dk bombo ng/r fe bx/r vl/r cn/r c2 co pl gr'], ['refrão', 8, 'B', 'dk bombo ng/r fe bx/r vl/r cn/r c2 co pl', { v: 'a' }], ['saída', 4, 'A', 'dk cn bx bombo ng']] });

T({ id: 'rb2', nome: 'Sapato Engraxado', artista: 'Tio Kapitango e a Concertina', g: 'rebita', bpm: 98, tom: 60, modo: 'maior', bal: 'salao',
  c: { bombo: ['bz', -1.5], ng: ['ng', -5, 0.18, 0.16], dk: ['dk', -8.5, -0.28, 0.1], ag: ['ag', -11.5, 0.4, 0.2], pl: ['pg', -3.5, 0.1, 0.3], bx: ['bx', -1.5], cn: ['cn', -7, -0.06, 0.22, 0, { o: 60 }], vl: ['vl', -7, 0.32, 0.2], v2: ['vl', -11, -0.35, 0.2, 0, { gate: 0.75 }], vz: ['vz', -6, 0, 0.25, 0, { o: 48 }], co: ['co', -12, 0, 0.35, 0, { o: 48 }] },
  h: { A: 'C | C | G7 | G7 | G7 | G7 | C | C', B: 'F | C | G7 | C C7', P: 'C' },
  d: {
    bombo: 'x.......x.......', ng: '......m.G.....m. | ......m.G...MAA.', dk: 'd.udd.udd.udd.ud', 'dk/r': 'DiudDiudDiudDiud', ag: 'B...A...B...A...', pl: '................ | ............x.x.', 'pl/r': '....x.......x...',
    bx: '_1--.....v--..... | 1--.....5--.3.c.', 'bx/r': '_1--..5..8--..5.. | 1--..5..8--.5.c.', vl: '#1.3.4.3.5.4.3.4. | 1.3.4.6.5.4.3.4.', v2: '=....x.......x...',
    cn: "~1':3 5:1 3':2 1':2 5':3 3':1 1':4 | 6':2 5':2 4':1 3':1 2':2 3':4 -:4 | 2':3 7:1 4':2 2':2 5':3 4':1 2':4 | 4':2 3':2 2':1 1':1 7:2 5:4 -:4 | 7:2 1':2 2':2 4':2 6':2 5':2 4':2 2':2 | 5':3 4':3 2':2 7:4 -:4 | 1':2 3':2 5':2 3':2 6':2 5':2 3':2 1':2 | 1':4 5:2 3:2 1:4 -:4",
    'cn/r': "~(-2)4':2 4':1 5':1 6':2 4':2 1':2 4':2 6':4 | 5':2 5':1 4':1 3':2 5':2 3':2 1':2 3':4 | 4':2 4':1 3':1 2':2 1':2 7:2 2':2 4':4 | 3':3 2':3 1':2 1':4 -:4",
    vz: "~5:3 6:1 5:2 3:2 5:4 -:4 | 1':3 7:1 6:2 5:2 3:4 -:4 | 4:3 5:1 4:2 2:2 7:4 -:4 | 6:3 5:1 4:2 3:2 2:4 -:4 | 7:3 1':1 7:2 5:2 4:4 -:4 | 6:3 5:1 4:2 2:2 5:4 -:4 | 1':3 2':1 3':2 1':2 5:4 6:2 5:2 | 3:3 2:1 1:4 -:8",
    co: "~(-2)4':3 4':1 1':4 -:8 | 3':3 3':1 5':4 -:8 | 2':3 2':1 4':4 -:8 | 3':3 2':1 1':4 -:8" },
  v: { a: { cala: 'bx', ng: 'G...m.m.G.m.MAAT', pl: '............x.x.' } },
  f: [['entrada', 4, 'P', 'vl dk'], ['tema', 8, 'A', 'vl dk bombo ng bx cn v2', { v: 'a' }], ['tema', 8, 'A', 'vl dk bombo ng bx vz v2 pl ag'], ['refrão', 8, 'B', 'vl dk/r bombo ng bx/r cn/r v2 co pl/r', { v: 'a' }], ['tema', 8, 'A', 'vl dk bombo ng bx cn v2 pl ag', { v: 'a' }], ['refrão', 8, 'B', 'vl dk/r bombo ng bx/r cn/r v2 co pl/r'], ['refrão', 4, 'B', 'vl dk/r bombo ng bx/r cn/r v2 co pl/r', { v: 'a' }], ['saída', 4, 'P', 'vl dk bx bombo']] });

T({ id: 'rb3', nome: 'Baile da Avó Minga', artista: 'Clube Recreativo Brisa da Ilha', g: 'rebita', bpm: 110, tom: 50, modo: 'menor', bal: 'salao',
  c: { bombo: ['br', -1], ng: ['ng', -4.5, -0.22, 0.16], cg: ['cg', 0, 0.35, 0.15], dk: ['dk', -10, 0.25, 0.1], fe: ['fe', -14.5, -0.4, 0.15], pl: ['pg', -4, 0, 0.3], bx: ['bx', -2.5], cn: ['cn', -7, 0.1, 0.24, 0, { o: 50 }], c2: ['cn', -12, -0.3, 0.2], gt: ['gt', -11.5, -0.25, 0.2], vl: ['vl', -10, 0.35, 0.2, 0, { gate: 0.75 }], co: ['co', -11.5, 0, 0.35, 0, { o: 50 }], sx: ['sx', -6.5, -0.12, 0.26, 0.12, { o: 62 }], fl: ['fl', -11.5, -0.15, 0.3, 0, { o: 62 }] },
  h: { A: 'Dm | A7 | A7 | Dm | Gm | Dm | A7 | Dm', B: 'Bb | F | A7 | Dm', P: 'Dm' },
  d: {
    bombo: 'x.......x.......', ng: 'G..b..m.G..b.... | G..b..m.G...M.A.', cg: '..h...h...h...h.', dk: 'DiuDiuDiDiuDiuDi', 'dk/r': 'DiudDiuDDiudDuDu', fe: '..x...x...x...x.', pl: '................ | ............x.x.', 'pl/r': 'x.......x.......',
    bx: '_1--...5.v--..... | 1--...5.v--...c.', 'bx/r': '_1-1..5..8-5..5.. | 1-1..5..8-5.3.c.', vl: '=....x.x.....x.x.', c2: '=..x...x...x...x.', gt: '#4.5.6.5.4.5.7.5.',
    cn: "~(-2)1':2 1':1 2':1 3':2 5':2 4':2 3':2 5':4 | 4':2 4':1 3':1 2':2 #7:2 5:2 #7:2 2':4 | 2':2 2':1 3':1 4':2 6':2 5':2 4':2 2':4 | 3':2 2':2 1':2 5:2 1':4 -:4 | 4':2 4':1 5':1 6':2 4':2 1':2 4':2 6':4 | 5':2 5':1 4':1 3':2 1':2 5:2 1':2 3':4 | 2':2 2':1 3':1 4':2 2':2 #7:2 5:2 #7:2 2':2 | 1':4 5:2 3:2 1:4 -:4",
    sx: "~5:3 4:1 3:2 5:2 1':4 -:2 1':2 | 2':3 1':1 #7:2 5:2 4:4 -:4 | 4:3 5:1 6:2 5:2 #7:4 -:2 #7:2 | 1':3 5:1 3:2 1:2 5:4 -:4 | 6:3 5:1 4:2 6:2 1':2 2':2 6:4 | 5:3 3:1 1:2 3:2 5:6 -:2 | #7:3 1':1 2':2 3':2 4':2 2':2 #7:4 | 1':6 5:2 3:2 1:2 -:4", 'sx/r': "~1':6 6:2 3:8 | 5:6 3:2 7:8 | #7:6 2':2 4':8 | 1':12 -:4",
    'cn/r': "~(-2)6':3 5':1 4':2 3':2 1':4 3':4 | 5':3 4':1 3':2 1':2 5:4 3':4 | 4':3 3':1 2':2 #7:2 5:4 2':4 | 3':3 2':1 1':4 -:8", fl: "~-:8 5:2 1':2 3':4 | -:8 #7:2 2':2 4':4 | -:8 2':2 4':2 5':4 | -:8 3':2 2':2 1':4", co: "~(-2)1':4 1':2 2':2 1':4 -:4 | 3':4 3':2 4':2 3':4 -:4 | 2':4 2':2 3':2 2':4 -:4 | 1':6 -:10" },
  v: { a: { cala: 'bx vl', ng: 'G..b..m.M.M.AAAT' } },
  f: [['entrada', 4, 'P', 'dk ng gt bx'], ['tema', 8, 'A', 'dk bombo ng bx vl gt sx', { v: 'a' }], ['refrão', 8, 'B', 'dk/r bombo ng cg fe bx/r vl cn/r c2 gt pl/r'], ['tema', 8, 'A', 'dk bombo ng cg bx vl gt sx fl', { v: 'a' }], ['refrão', 8, 'B', 'dk/r bombo ng cg fe bx/r vl cn/r c2 gt co pl/r', { v: 'a' }], ['tema', 8, 'A', 'dk bombo ng cg bx c2 cn fl pl'], ['refrão', 8, 'B', 'dk/r bombo ng cg fe bx/r vl cn/r c2 co sx/r pl/r', { v: 'a' }], ['saída', 4, 'P', 'dk ng gt bx bombo']] });

// ==================== QUILAPANGA ====================
T({ id: 'qp1', nome: 'Estrada do Norte', artista: 'Banda Nsanga', g: 'quilapanga', bpm: 122, tom: 62, modo: 'maior', bal: 'norte',
  c: { bombo: ['bz', -1], cm: ['cm', -3.5, 0.05, 0.12], ng: ['ng', -7, -0.18, 0.12], cg: ['cg', -6.5, 0.35, 0.12], cl: ['cl', -15.5, 0.4, 0.2], sk: ['sk', -10, -0.35], ch: ['ch', -6, 0.15], bx: ['bx', -2.5], gt: ['gt', -6.5, 0.24, 0.18, 0.06, { o: 62 }], g2: ['gm', -7, -0.35, 0.12], g3: ['gt', -9.5, -0.12, 0.18, 0, { gate: 0.6 }], co: ['co', -9, 0, 0.32, 0, { o: 50 }], vz: ['vz', -6, 0, 0.26, 0, { o: 50 }] },
  h: { A: 'D | G | D | A', B: 'G | D | A | D', S: 'D | G | A | G' },
  d: {
    bombo: 'x...x...x...x...', 'bombo/r': 'x..xx...x..xx...', cm: '....r..x....r.xr', 'cm/r': 'x.rx..rx..r.x.x.', ng: 'G..mA..mG.A.m.aT | G..mA..mG.Am.mAT', cg: '.h.h.h.H.h.h.l.L', cl: 'x..x..x...x.x...', sk: 'x.xxx.xxx.xxx.xx', ch: '..x...x...x...x.',
    bx: '_1..1.5.8..5.6.5. | 1..1.5.8..5.3.c.', 'bx/r': '_1.55.8.51..5.6.8', g2: '#1.21.3.21.3.21.3', g3: '=..x..x.x..x..x..',
    gt: "~(-2)5:1 3:1 5:1 6:1 5:1 3:1 5:2 1':1 7:1 6:1 5:1 6:2 5:2 | 4:1 6:1 4:1 6:1 1':1 6:1 4:2 1':1 7:1 6:1 5:1 6:2 4:2 | 3:1 5:1 3:1 5:1 1':1 5:1 3:2 5:1 6:1 5:1 3:1 2:2 3:2 | 2:1 5:1 2:1 5:1 7:1 5:1 2:2 2':1 1':1 7:1 6:1 5:2 2:2",
    'gt/b': '#6.8.7.6.8.7.6.5.', 'co/s': "~(-2)3':2 -:2 3':2 -:10 | 4':2 -:2 4':2 -:10 | 2':2 -:2 2':2 -:10 | 1':2 -:2 1':2 -:10",
    'gt/s': "~(-2)3':1 1':1 5:1 1':1 3':1 1':1 5:1 1':1 3':1 1':1 5:1 1':1 3':2 2':2 | 4':1 1':1 6:1 1':1 4':1 1':1 6:1 1':1 4':1 1':1 6:1 1':1 4':2 3':2 | 2':1 7:1 5:1 7:1 2':1 7:1 5:1 7:1 2':1 7:1 5:1 7:1 2':2 3':2 | 4':1 1':1 6:1 1':1 4':1 1':1 6:1 1':1 1':2 7:2 6:2 1':2",
    vz: "~1':2 1':1 2':2 3':3 2':2 1':2 5:4 | 6:2 6:1 1':2 6:3 5:2 4:2 6:4 | 5:2 5:1 6:2 5:3 3:2 2:2 3:4 | 2:2 5:1 7:2 5:3 5:4 -:4", co: "~(-2)-:16 | -:8 6:2 1':2 4':4 | -:16 | -:8 2':2 1':2 7:4", 'co/r': "~(-2)4':3 4':3 3':2 1':4 4':4 | 3':3 3':3 2':2 1':4 5:4 | 2':3 2':3 1':2 7:4 2':4 | 1':3 2':3 1':2 1':4 -:4" },
  v: { a: { cala: 'bx g3', ng: 'GmGmAmAmGMGMAATT', cm: 'x.rrx.rrxxxxxxxx' } },
  f: [['entrada', 4, 'A', 'gt sk cl'], ['entrada', 4, 'A', 'gt g2 sk cl ng bx', { v: 'a' }], ['tema', 8, 'A', 'bombo cm ng cg cl sk ch bx g2 g3 gt'], ['tema', 8, 'A', 'bombo cm ng cg cl sk ch bx g2 g3 vz co', { v: 'a' }], ['refrão', 8, 'B', 'bombo cm ng cg cl sk ch bx/r g2 g3 co/r', { p: 0.3, v: 'a' }], ['sebene', 16, 'S', 'bombo/r cm/r ng cg cl sk ch bx/r g2 gt/s', { p: 0.3, v: 'a' }], ['refrão', 8, 'B', 'bombo cm ng cg cl sk ch bx/r g2 g3 co/r gt/b', { p: 0.3 }], ['sebene', 8, 'S', 'bombo/r cm/r ng cg cl sk ch bx/r g2 gt/s co/s', { p: 0.3, v: 'a' }], ['saída', 4, 'A', 'gt g2 sk cl ng bx']] });

T({ id: 'qp2', nome: 'Café no Monte', artista: 'Makiese & Filhos', g: 'quilapanga', bpm: 115, tom: 57, modo: 'maior', bal: 'norte', eco: 3,
  c: { bombo: ['bz', -0.5], ng: ['ng', -5, -0.2, 0.14], cl: ['cl', -15.5, -0.4, 0.25], sc: ['sc', -8.5, 0.3], pl: ['pg', -3.5, 0, 0.3], bx: ['bx', -1.5], ks: ['ks', -5.5, 0.2, 0.22, 0.12, { o: 57 }], k2: ['ks', -8, -0.3, 0.25, 0.1], vl: ['vl', -8.5, -0.12, 0.2], fl: ['fl', -8.5, 0.08, 0.35, 0.1, { o: 57 }], vz: ['vz', -6.5, 0, 0.28, 0, { o: 57 }], co: ['co', -11, 0, 0.36, 0, { o: 57 }] },
  h: { A: 'A | D | E | A', B: 'D | A | E | A', C: 'F#m | D | A | E' },
  d: {
    bombo: 'x......xx.......', ng: 'g..m..a.g..m..a. | g..m..a.g.m.aAt.', 'ng/r': 'G..m..A.G..m.aAT', cl: 'x..x..x..x..x.x.', sc: 'x..x..x..x..x.x.', 'sc/r': 'x.xx.xx.x.xx.xx.', pl: '....x.......x...',
    bx: '_1-....5.1-..5... | 1-....5.1-..3.c.', 'bx/r': '_1-.5-.8-.5-.5-c.', ks: '#4.56.45.64.56.7. | 4.56.45.67.65.4.', k2: '#1..2..3..1..2.3.', vl: '=x--.x--.x--.x-..', 'vl/r': '=x.ox.ox.ox.x.o..',
    vz: "~-:4 3:2 5:2 6:2 5:2 3:4 | 4:3 6:3 1':2 6:4 -:4 | -:4 7:2 7:2 6:2 5:2 2:4 | 3:3 2:3 1:2 1:4 -:4 | -:4 5:2 1':2 2':2 1':2 5:4 | 6:3 1':3 6:2 4:4 -:4 | -:2 7:2 7:2 2':2 1':2 7:2 5:4 | 1':10 -:6",
    'vz/r': "~4':3 3':3 1':2 6:4 -:4 | 3':3 1':3 5:2 1':4 -:4 | 2':3 2':3 1':2 7:4 5:4 | 1':12 -:4", fl: "~1':3 2':3 1':2 6:4 -:4 | 6:3 1':3 2':2 1':4 6:4 | 5:3 1':3 3':2 5':4 3':4 | 2':8 7:4 -:4", co: "~(-2)1':3 -:1 1':3 -:1 6:4 -:4 | 1':3 -:1 1':3 -:1 5:4 -:4 | 7:3 -:1 7:3 -:1 2':4 -:4 | 3':8 -:8" },
  v: { a: { cala: 'bx vl', ng: 'G.mmA.mmG.G.AATT' } },
  f: [['entrada', 4, 'A', 'ks sc cl'], ['entrada', 4, 'A', 'ks k2 sc cl vl bx', { v: 'a' }], ['tema', 8, 'A', 'bombo ng sc cl ks k2 vl bx vz'], ['refrão', 8, 'B', 'bombo ng/r sc/r cl ks vl/r bx/r vz/r co pl', { v: 'a' }], ['ponte', 8, 'C', 'bombo ng sc cl k2 vl bx fl ks', { v: 'a' }], ['tema', 8, 'A', 'bombo ng sc cl ks k2 vl bx vz'], ['refrão', 8, 'B', 'bombo ng/r sc/r cl ks vl/r bx/r vz/r co pl', { v: 'a' }], ['refrão', 8, 'B', 'bombo ng/r sc/r cl ks k2 vl/r bx/r vz/r co pl'], ['saída', 4, 'A', 'ks k2 sc cl vl']] });

T({ id: 'qp3', nome: 'Três Ngomas', artista: 'Os Ngomas da Mbanza', g: 'quilapanga', bpm: 126, tom: 53, modo: 'maior', bal: 'norte',
  c: { bombo: ['br', 0.5], ng: ['ng', -2, -0.3, 0.14], n2: ['ng', -1.5, 0.3, 0.14, 0, { r: 1.12 }], cg: ['cg', -2.5, 0.05, 0.12], ag: ['ag', -9, 0.35, 0.18], sc: ['sc', -9.5, -0.35], pl: ['pg', -4.5, 0, 0.3], hu: ['hu', -6.5, -0.1, 0.15, 0, { o: 53 }], bx: ['bx', -1.5], mr: ['mr', -8, 0.2, 0.22], co: ['co', -7, 0, 0.34, 0, { o: 53 }], vz: ['vz', -6, 0.05, 0.28, 0, { o: 53 }], gr: ['gr', -14, 0.15, 0.4] },
  h: { A: 'F | F | Bb | C', B: 'Bb | F | C | F', P: 'F' },
  d: {
    bombo: 'x.....a.x..a....', ng: 'G..G.mA.G..G.mAT', 'ng/s': 'G.mAG.mAG.mAGAGA | T..T..T.G.G.A.A.', n2: '..a..a..M.a..a.t | ..a..a..M.a.aAT.', 'n2/s': '.mA..mA..mA.mAmA | T..T..T.a.a.TTTT', cg: 'h.bh.bh.b.h.bhl.', ag: 'B..A..B.A..B..A.', sc: 'x..x..x..x..x..x', 'sc/r': 'x.xxx.xxx.xxx.xx', pl: 'x..x..x.x..x..x.', 'pl/r': 'x...x...x...x...',
    hu: '~1:3 2:3 1:2 1:2 2:2 1:4 | 1:3 2:3 1:1 2:1 1:2 2:2 1:4', bx: '_1..1..5.8..5..c.', mr: "~5:1 6:1 1':1 5:1 6:1 1':1 2':1 1':1 6:1 5:1 6:1 1':1 6:1 5:1 3:2 | 5:1 6:1 1':1 5:1 6:1 1':1 3':1 2':1 1':1 6:1 5:1 6:1 5:1 3:1 5:2 | 4:1 6:1 1':1 4:1 6:1 1':1 4':1 3':1 1':1 6:1 4:1 6:1 1':1 6:1 4:2 | 2:1 5:1 7:1 2:1 5:1 7:1 2':1 1':1 7:1 5:1 2:1 5:1 6:1 5:1 2:2",
    vz: "~5:3 6:3 1':2 1':4 -:4 | 3':3 2':3 1':2 6:2 5:6 | -:16 | -:16 | 1':3 2':3 3':2 5':4 3':4 | 2':3 1':3 6:2 1':4 -:4 | -:16 | -:16", co: "~(-2)-:16 | -:16 | 4':3 4':3 3':2 1':4 -:4 | 2':3 2':3 1':2 7:4 -:4", 'co/r': "~(-2)1':3 1':3 2':2 4':4 1':4 | 3':3 3':3 2':2 1':4 5:4 | 2':3 2':3 1':2 7:4 5:4 | 1':3 6:3 5:2 5:4 -:4", 'co/q': "~(-2)5:2 5:2 -:4 5:2 5:2 -:4 | 5:2 6:2 1':4 -:8", gr: '................ | ............O.E.' },
  v: { a: { ng: 'G.G.G.G.GGGGAAAA', n2: '.m.m.m.mMMMMTTTT', cala: 'bx mr' } },
  f: [['entrada', 4, 'P', 'ng ag'], ['entrada', 4, 'P', 'ng n2 ag sc hu bombo', { v: 'a' }], ['tema', 8, 'A', 'bombo ng n2 cg ag sc hu bx vz co', { v: 'a' }], ['refrão', 8, 'B', 'bombo ng n2 cg ag sc/r bx mr co/r pl', { p: 0.3, v: 'a' }], ['quebra', 8, 'P', 'ng/s n2/s ag sc gr pl/r co/q', { v: 'a' }], ['tema', 8, 'A', 'bombo ng n2 cg ag sc hu bx mr vz co', { v: 'a' }], ['refrão', 8, 'B', 'bombo ng n2 cg ag sc/r bx mr co/r pl', { p: 0.3 }], ['refrão', 8, 'B', 'bombo ng n2 cg ag sc/r bx mr co/r pl gr', { p: 0.3, v: 'a' }], ['quebra', 4, 'P', 'ng/s n2/s ag sc pl/r', { v: 'a' }], ['refrão', 4, 'B', 'bombo ng n2 cg ag sc/r bx mr co/r pl', { p: 0.4 }], ['saída', 4, 'P', 'ng ag hu sc']] });

// ==================== RAP ====================
T({ id: 'rp1', nome: 'Kumbu Contado', artista: 'Kota Verso', g: 'rap', bpm: 91, tom: 50, modo: 'menor', bal: 'arrasta', eco: 3,
  c: { bombo: ['bp', 2.5], cx: ['cr', 2.5, 0, 0.12], ch: ['ch', -8, 0.15], dk: ['dk', -6, -0.35], bx: ['bx', 0], ks: ['ks', -3, 0.18, 0.2, 0.15, { o: 62 }], tc: ['tc', -13.5, -0.25, 0.2, 0, { lp: 2200 }], gt: ['gm', -7.5, -0.3, 0.15, 0.1], sx: ['sx', -9, 0.05, 0.3, 0.2, { o: 50 }], mt: ['mt', -11, 0.25, 0.25], co: ['co', -12.5, 0, 0.35, 0, { o: 50 }], gr: ['gr', -12, -0.1, 0.35], vb: ['vb', -14, 0.4, 0.3], hu: ['hu', -9.5, 0.3, 0.2] },
  h: { A: 'Dm7 | Dm7 | Gm7 | A7', B: 'Bbmaj7 | A7 | Dm7 | C' },
  d: {
    bombo: 'x......x..x..... | x......x..x..x..', 'bombo/r': 'x.o....x.xx..... | x......x..x.x.o.', cx: '....x.......x...', 'cx/r': '....x..o.o..x..o', ch: 'x.x.x.x.x.x.x.xo', 'ch/r': 'x.xxx.x.x.xxx.a.', dk: '..d...u...d...ud',
    bx: '_1-..1..5..1-.7.. | 1-..1..5..8-7.c.', 'bx/r': '_1-..5-1...8-.5.. | 1-..5-1...3-5.c.',
    ks: "~5:2 1':2 -:1 7:1 5:2 3:2 4:2 -:2 5:2 | 5:2 1':2 -:1 3':1 1':2 7:2 5:2 -:4 | 4:2 6:2 -:1 1':1 6:2 4:2 1:2 -:2 4:2 | 2:2 4:2 -:1 5:1 4:2 2:2 #7,:2 -:4", 'ks/r': '#5..6..7.8..7..6.', tc: '=x---....x-..x-..', gt: '#..2.3..2..3.2.4.',
    sx: "~-:4 1':3 7:1 5:4 -:4 | 3':3 1':1 5:4 -:8 | -:4 6:3 5:1 4:4 -:4 | #7:3 2':1 5:4 -:8", mt: '=............x.x. | ................', co: "~(-2)3':4 1':4 -:8 | 2':4 #7:4 -:8 | 1':4 3':4 -:8 | 2':4 7:4 -:8", gr: '................ | ............E... | ................ | ........O...E...', vb: '................ | ............x...', hu: '~1:2 -:2 2:1 1:1 -:2 1:2 -:6' },
  v: { a: { cala: 'bx', cx: '....x..x.xx.x.xx', ch: 'x.x.x.x.........' } },
  f: [['entrada', 4, 'A', 'ks dk hu', { f: [700, 9000] }], ['verso', 12, 'A', 'bombo cx ch dk bx ks tc vb', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r cx/r ch/r dk bx/r ks/r co tc mt gr', { p: 0.5, v: 'a' }], ['verso', 12, 'A', 'bombo cx ch dk bx ks gt sx hu', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r cx/r ch/r dk bx/r ks/r co tc mt gr', { p: 0.5 }], ['saída', 4, 'A', 'ks dk hu bx']] });

T({ id: 'rp2', nome: 'Porta Azul', artista: 'Mana Prosa', g: 'rap', bpm: 76, tom: 53, modo: 'menor', bal: 'suave', eco: 3,
  c: { bombo: ['bp', 3], cx: ['pe', -0.5, 0, 0.25], ar: ['ar', -7.5, 0.3, 0.2], ch: ['ch', -8, -0.15], ng: ['ng', -3.5, 0.25, 0.2], bx: ['b8', -2.5, 0, 0, 0, { o: 29 }], vl: ['vl', -3.5, 0.15, 0.25, 0.12], cu: ['cu', -12, 0, 0.5, 0, { o: 53 }], pa: ['pa', -15.5, 0, 0.4], tc: ['tc', -12, -0.2, 0.3, 0.2, { lp: 2400 }], vz: ['vz', -10.5, 0, 0.4, 0.25, { o: 53 }], hu: ['hu', -8.5, -0.3, 0.25, 0.15], gr: ['gr', -12, 0, 0.5] },
  h: { A: 'Fm | Db | Bbm | C7', B: 'Db | Eb | Fm | Fm' },
  d: {
    bombo: 'x.....x...x..... | x.....x..x....x.', 'bombo/r': 'x..x..x...x..x..', cx: '....x.......x...', ar: '..............x. | ........x.....xx', ch: 'xxxxx.xxxxxxx.xx | xxxxx.xxxx.xxxxo', 'ch/r': 'x.xxx.xxx.xxxxxx | xxx.xxx.xxxxa...', ng: '................ | ..........m.A.Tt',
    bx: '_1-----1--.5----- | 1-----1--.8---5-', 'bx/r': '_1--1--5---8--7--', vl: '#1.3.4.5.6.5.4.3.', 'vl/r': '#2.4.5.6.7.6.5.4.', pa: '=x---------------', tc: '=....x-....x-....', 
    cu: "~(-2)5:14 -:2 | 3:14 -:2 | 4:14 -:2 | 2:14 -:2", 'cu/r': "~(-2)1':14 -:2 | 2':14 -:2 | 3':14 -:2 | 1':14 -:2", vz: "~-:8 1':3 7:1 5:4 | -:8 3':3 1':1 6:4 | -:8 4':3 3':1 1':4 | -:8 2':3 7:1 5:4", 'vz/r': "~3':4 1':2 3':2 5':4 3':4 | 4':4 2':2 4':2 2':4 7:4 | 5':6 3':2 1':4 -:4 | 5:2 7:2 1':8 -:4", hu: '~1:2 -:2 2:2 1:2 -:8 | -:16', gr: '................ | ................ | ................ | ............O...' },
  v: { a: { cala: 'bx', cx: '....x...x.x.xxxx' } },
  f: [['entrada', 4, 'A', 'vl hu', { f: [900, 9000] }], ['verso', 8, 'A', 'bombo cx ch ar bx vl cu ng', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r cx ch/r ar bx/r vl/r pa cu/r vz/r tc', { p: 0.5, v: 'a' }], ['verso', 8, 'A', 'bombo cx ch ar bx vl tc vz hu gr', { v: 'a' }], ['refrão', 8, 'B', 'bombo/r cx ch/r ar bx/r vl/r pa cu/r vz/r tc', { p: 0.5 }], ['saída', 4, 'A', 'vl hu cu bx']] });

export const faixa = id => FAIXAS.find(f => f.id === id);
export const doGenero = g => FAIXAS.filter(f => f.g === g);
// Volume final de cada faixa, medido para todas ficarem a −18 LUFS (dB)
const NIVEL = { kd1: 2.1, kd2: 1.5, kd3: 1.1, kd4: 1.5, kz1: 2.3, kz2: 2.5, kz3: 2.1, kz4: 2.8, sb1: 2.2, sb2: 2.2, sb3: 2, sb4: 2.4, ah1: 1.8, ah2: 1.8, ah3: 1.7, tx1: 2.8, tx2: 2.4, tx3: 2, kk1: 1.7, kk2: 1.9, kk3: 1.4, rb1: 2.8, rb2: 3.3, rb3: 2.7, qp1: 1.8, qp2: 2, qp3: 1.3, rp1: 2, rp2: 2 };
for (const f of FAIXAS) f.nivel = NIVEL[f.id] ?? 2;
// Um género que já tenha músicas gravadas larga as que são compostas em código
{ const G = new Set(DISCOS.filter(d => !d.uso).map(d => d.g)); if (G.size) FAIXAS.splice(0, FAIXAS.length, ...DISCOS.filter(d => !d.uso), ...FAIXAS.filter(f => !G.has(f.g))); }

// Camas: o fundo baixinho por baixo de quem fala na rádio. Não aparecem na lista de músicas
const cama = f => ({ artista: '', cama: 1, ...f });
export const CAMAS = {
  rua: cama({ id: 'cama_rua', nome: 'Cama da rua', g: 'kuduro', bpm: 116, tom: 57, modo: 'menor', bal: 'rua', bomba: 0.25, nivel: 0,
    c: { bombo: ['bz', -2], sh: ['sk', -8, 0.25], cg: ['cg', -5, -0.3, 0.12, 0.1], bx: ['bs', -4], pk: ['pk', -8, 0.2, 0.25, 0.25, { o: 69 }], cl: ['cl', -14, -0.3, 0.2] },
    h: { A: 'Am7 | Am7 | F | G' }, d: { bombo: 'x.....x.x.....x.', sh: 'x.ox.ox.x.ox.ox.', cg: '..h..h.l..h.L.t. | ..h..hh...h.LLt.', bx: '_1--..1-...5-..7. | 1--..1-...8-..5.', pk: '#1..3...2..4...3. | 1..3...2..5...4.', cl: '....x.......x..x' },
    f: [['fundo', 8, 'A', 'bombo sh cg bx cl'], ['fundo', 8, 'A', 'bombo sh cg bx pk cl'], ['fundo', 8, 'A', 'bombo sh cg bx'], ['fundo', 8, 'A', 'bombo sh cg bx pk']] }),
  mansa: cama({ id: 'cama_mansa', nome: 'Cama mansa', g: 'semba', bpm: 92, tom: 62, modo: 'maior', bal: 'suave', nivel: 0,
    c: { bombo: ['bz', -4], dk: ['dk', -10, 0.25], ks: ['ks', -6, -0.15, 0.3, 0.2], bx: ['bx', -4], vl: ['vl', -9, 0.3, 0.2], cg: ['cg', -8, -0.3, 0.12] },
    h: { A: 'D | Bm7 | G | A7' }, d: { bombo: 'x.......x.....o.', dk: 'D..ud..uD..ud.u.', ks: '#1.3.4.2.5.3.4.2. | 1.3.4.2.5.4.3.2.', bx: '_1-----5-1---3-.. | 1-----5-8---5-..', vl: '=....x.......x...', cg: '..h..h....h..l..' },
    f: [['fundo', 8, 'A', 'dk ks bx cg'], ['fundo', 8, 'A', 'bombo dk ks bx vl cg'], ['fundo', 8, 'A', 'dk ks bx vl'], ['fundo', 8, 'A', 'bombo dk ks bx vl cg']] }),
};
// Com fundos gravados, são esses que ficam por baixo da conversa
for (const k in CAMAS) { const d = cena('cama_' + k)[0]; if (d) CAMAS[k] = { ...d, cama: 1 }; }
