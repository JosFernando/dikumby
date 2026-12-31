// As regras e os acontecimentos que quem gere o jogo pode pôr a valer para toda a gente: até onde vai cada regra, que tipos de acontecimento
// há e como se diz tudo por palavras. Lêem-no o jogo (js/comum.js), o painel (online/painel) e o servidor, que fica com uma cópia igual
// (online/construir.mjs escreve online/api/_regras.js). Por isso não importa nada: é só texto e contas.

export const TEMPOS = ['limpo', 'nublado', 'chuva', 'cacimbo'];
// Cada regra: uma lista fechada de valores, ou um intervalo { de, a }. O que não estiver aqui não entra, venha de onde vier.
// Cidade: hora e tempo fixam o céu; transito e gente dizem quanta gente e quantos carros há na rua; policia 0 folga, 1 normal, 2 dura; auto 0
//   tira os acontecimentos que a cidade marca sozinha; stops é de quantas em quantas há operações stop (0 nenhuma), fila 1 deixa os carros a
//   passo, e só as motas passam bem; bots é quantos jogadores comandados pelo jogo andam em cada cidade aberta (sem regra, oito).
// Dinheiro: kz multiplica o que se ganha a trabalhar; precos o que custam as coisas; viagens o que rende levar gente (candongueiro, mota,
//   boleias) e contra o que paga a carga sem papéis.
// Carros: forca do motor, nitro sem fim, dura 1 não se amassam nem ardem, bater 0 os dos jogadores passam uns pelos outros.
// Corpo: corre, salto, peso (a gravidade: 0,17 é a da Lua), cabeca, vida (por quanto se multiplica o que magoa), cura 1 volta depressa.
// Jogadores: fogo 0 ninguém magoa ninguém, armas 0 guardadas, nomes 0 escondidos, texto 0 só frases e gestos.
// Técnica: leve 1 poupa a imagem nos telemóveis; cabe é quantas pessoas entram em cada cidade (só o servidor a usa).
const F = (de, a) => ({ de, a }), tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const REGRAS = {
  hora: F(0, 23.99), tempo: TEMPOS, transito: F(0, 1.5), gente: F(0, 1.5), policia: F(0, 2), stops: F(0, 4), fila: [1], auto: [0], bots: [0, 1, 2, 3, 4, 6],
  kz: F(1, 5), viagens: F(1, 5), contra: F(1, 5), precos: F(0.25, 2),
  forca: F(0.5, 3), nitro: [1], dura: [1], bater: [0],
  corre: F(1, 1.6), salto: F(1, 4), peso: F(0.1, 1), cabeca: F(0.6, 2.5), vida: F(0, 3), cura: [1],
  fogo: [0], armas: [0], nomes: [0], texto: [0],
  leve: [1], cabe: F(4, 60)
};
// O valor, se servir para aquela regra; senão nada
export const certa = (k, v) => { const L = tem(REGRAS, k) ? REGRAS[k] : null; if (!L) return null; if (Array.isArray(L)) return L.includes(v) ? v : null; return typeof v === 'number' && v >= L.de && v <= L.a ? v : null; };
// Como é o mundo quando ninguém pôs regra nenhuma. São estas as que mexem com o próprio jogo e que ele lê a toda a hora (g.mundo)
export const NORMAL = { precos: 1, forca: 1, nitro: 0, dura: 0, bater: 1, corre: 1, salto: 1, peso: 1, cabeca: 1, vida: 1, cura: 0, armas: 1, nomes: 1 };

// ---------- Acontecimentos ----------
// dobro ganhos a dobrar · cabaz a caça ao kumbu · chuva de kumbu · festa de rua · corrida de rua · modo várias regras de uma vez, com o seu
// tempo · apagao falta de luz · carrinha a dos valores, que perde maços pelo caminho · mala malas perdidas · bola penáltis na rua · ano a
// passagem de ano, sempre na Marginal · meta a corrida relâmpago · buzio o búzio dourado · quente a mala quente · procurado · camiao o do
// dinheiro · kalema o mar que foge, sempre na baía, do lado da Ilha · mare o chão é maré, sempre na Boavista · infiltrado a mala que vai para a
// Fortaleza · geradores o apagão total · festao a maior festa da banda e carnaval o desfile, os dois na Marginal
export const FEITIOS = ['dobro', 'cabaz', 'apagao', 'festa', 'modo', 'corrida', 'chuva', 'carrinha', 'mala', 'bola', 'ano', 'meta', 'buzio', 'quente', 'procurado', 'camiao', 'kalema', 'mare', 'infiltrado', 'geradores', 'festao', 'carnaval'];
// Os que se passam num sítio. Sem sítio marcado, calha-lhes um, o mesmo para toda a gente (a falta de luz precisa sempre de sítio)
export const COM_SITIO = ['cabaz', 'festa', 'corrida', 'carrinha', 'mala', 'bola', 'meta', 'buzio', 'quente', 'camiao', 'geradores'];
// O que pagam se quem marca não disser outra coisa (na passagem de ano, a prenda de quem lá está à meia-noite), e quantos: maços de cada vez,
// voltas à pista, malas, minutos de festa depois da meia-noite, metas, búzios. Na mala quente é por segundo; no camião, por saco
export const PAGAM = { cabaz: 300, chuva: 200, dobro: 2, festa: 2000, corrida: 3000, carrinha: 250, mala: 2500, bola: 2000, ano: 2027, meta: 1500, buzio: 8000, quente: 40, procurado: 4000, camiao: 700, kalema: 300, mare: 2500, infiltrado: 5000, geradores: 1200, festao: 3000, carnaval: 2500 }, QUANTOS = { cabaz: [3, 30, 12], corrida: [1, 5, 1], mala: [1, 8, 5], ano: [1, 30, 5], meta: [1, 12, 3], buzio: [1, 8, 2] };
// Regras que não entram num modo: mexem com a ligação ou com a imagem, não com o jogo
const FORA = new Set(['cabe', 'leve', 'auto', 'bots']);
// As regras de um modo, já verificadas; nada se não sobrar nenhuma
export const doModo = o => { if (!o || typeof o !== 'object') return null; const R = {}; let n = 0; for (const k in REGRAS) { if (FORA.has(k) || !tem(o, k)) continue; const v = certa(k, o[k]); if (v !== null) { R[k] = v; n++; } } return n ? R : null; };
// Modos que a cidade marca sozinha, de vez em quando: só os que não estragam o que cada um está a fazer
export const MODOS = [
  { n: 'Carros malucos', R: { forca: 1.6, nitro: 1 } },
  { n: 'Cabeças grandes', R: { cabeca: 1.8 } },
  { n: 'Saldos na banda', R: { precos: 0.5 } },
  { n: 'Super-salto', R: { salto: 2.4, corre: 1.25 } },
  { n: 'Cabecinhas', R: { cabeca: 0.65 } },
  { n: 'Dia leve', R: { peso: 0.42, salto: 1.3 } },
  { n: 'Corpo de ferro', R: { vida: 0.4, cura: 1 } },
  { n: 'Estrada livre', R: { transito: 0.35, nitro: 1 } },
  { n: 'Chapa dura', R: { dura: 1, forca: 1.3 } },
  { n: 'Pernas de corredor', R: { corre: 1.5, cura: 1 } },
  { n: 'Operação stop', R: { stops: 4, policia: 1.6, contra: 3 } },
  { n: 'Trânsito louco', R: { transito: 1.5, fila: 1 } },
  { n: 'Hora do candongueiro', R: { viagens: 2 } }
];

// ---------- Por palavras ----------
const v1 = v => String(Math.round(v * 100) / 100).replace('.', ','), horas = h => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`;
const vezes = v => v === 2 ? 'o dobro' : v === 3 ? 'o triplo' : `${v1(v)} vezes`;
const DIZ = {
  hora: v => `relógio parado às ${horas(v)}`,
  tempo: v => ({ limpo: 'céu limpo', nublado: 'céu nublado', chuva: 'chuva sem parar', cacimbo: 'cacimbo' })[v],
  transito: v => v === 0 ? 'ruas sem carros' : v < 1 ? 'pouco trânsito' : v > 1 ? 'muito trânsito' : 'trânsito normal',
  gente: v => v === 0 ? 'ruas sem gente' : v < 1 ? 'pouca gente na rua' : v > 1 ? 'ruas cheias de gente' : 'gente normal na rua',
  policia: v => v === 0 ? 'polícia de folga' : v < 1 ? 'polícia distraída' : v > 1 ? 'polícia dura' : 'polícia normal',
  stops: v => v === 0 ? 'sem operações stop' : v < 1 ? 'poucas operações stop' : v > 1 ? 'polícia a parar carros em todo o lado' : 'operações stop normais',
  fila: () => 'filas em toda a parte: só as motas passam bem',
  auto: () => 'sem os acontecimentos da cidade',
  kz: v => v === 1 ? 'ganhos normais' : v === 2 ? 'ganhos a dobrar' : `ganhos ×${v1(v)}`,
  viagens: v => v === 1 ? 'viagens ao preço normal' : `levar gente rende ${vezes(v)}`,
  contra: v => v === 1 ? 'contrabando ao preço normal' : `contrabando a pagar ${vezes(v)}`,
  precos: v => v === 0.5 ? 'preços a metade' : v < 1 ? `preços ${Math.round((1 - v) * 100)} % mais baixos` : v > 1 ? `tudo ${Math.round((v - 1) * 100)} % mais caro` : 'preços normais',
  forca: v => v < 1 ? 'carros mais fracos' : v === 2 || v === 3 ? `carros com ${vezes(v)} da força` : v > 1 ? 'carros mais fortes' : 'força normal',
  nitro: () => 'nitro sem fim',
  dura: () => 'carros que não se amassam',
  bater: () => 'os carros dos jogadores passam uns pelos outros',
  corre: v => v > 1 ? 'pernas mais rápidas' : 'corrida normal',
  salto: v => v >= 2 ? 'saltos gigantes' : v > 1 ? 'saltos altos' : 'saltos normais',
  peso: v => v < 0.3 ? 'gravidade da Lua' : v < 1 ? 'tudo mais leve' : 'peso normal',
  cabeca: v => v > 1 ? 'cabeças grandes' : v < 1 ? 'cabeças pequenas' : 'cabeças normais',
  vida: v => v === 0 ? 'nada magoa' : v < 1 ? 'tudo magoa menos' : v > 1 ? 'tudo magoa mais' : 'dano normal',
  cura: () => 'a vida volta depressa',
  fogo: () => 'ninguém magoa ninguém',
  armas: () => 'armas guardadas',
  nomes: () => 'nomes escondidos',
  texto: () => 'só frases e gestos',
  leve: () => 'imagem poupada nos telemóveis',
  cabe: v => `até ${v} pessoas por cidade`
};
export const dizRegra = (k, v) => tem(DIZ, k) && certa(k, v) !== null ? DIZ[k](v) : '';
// Todas as de uma lista { regra: valor }, por ordem
export const dizRegras = R => Object.keys(REGRAS).filter(k => R && tem(R, k)).map(k => dizRegra(k, R[k])).filter(Boolean);
// «a, b e c»
export const junta = L => L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} e ${L[L.length - 1]}`;

// ---------- Agenda ----------
// O que se repete: em cada um dos dias marcados (D: um bit por dia, o primeiro é o domingo), à hora h (minutos desde a meia-noite, hora de
// Luanda), durante dura minutos. Cada dia dá um acontecimento com nome próprio (o da agenda e o dia), para se poder tirar só esse. Se à mesma
// hora houver mais do que uma coisa (mais), cada uma das outras leva uma letra no fim
const HORA = 36e5, DIA = 864e5;
export const diaDe = T => Math.floor((T + HORA) / DIA), semanaDe = d => (d + 4) % 7; /* 1 de Janeiro de 1970 foi quinta-feira */
export const vezesDe = (a, T, ate) => { const L = []; if (!a?.on || !a.e) return L; for (let d = diaDe(T) - 1; L.length < 12; d++) { const t0 = d * DIA - HORA + a.h * 6e4, t1 = t0 + a.dura * 6e4; if (t0 >= ate) break; if (t1 <= T || t0 < (a.t || 0) - 6e4 || !(a.D >> semanaDe(d) & 1) || a.fora?.includes(d)) continue; [a.e, ...(a.mais || [])].forEach((e, j) => L.push({ ...e, i: a.i + d.toString(36) + ' bcd'[j].trim(), t0, t1, ag: a.i, dia: d })); } return L; };
// Ao contrário: de que dia é o acontecimento i da agenda a. Zero se não for dela
export const diaNaAgenda = (a, i) => { const m = i.startsWith(a.i) && /^([a-z0-9]{3})[bcd]?$/.exec(i.slice(a.i.length)); return m ? parseInt(m[1], 36) : 0; };
// Os dias por palavras: «todos os dias», «de segunda a sexta», «à terça e ao sábado»
const DIAS = ['ao domingo', 'à segunda', 'à terça', 'à quarta', 'à quinta', 'à sexta', 'ao sábado'];
export const dizDias = D => (D & 127) === 127 ? 'todos os dias' : D === 62 ? 'de segunda a sexta' : D === 65 ? 'ao fim-de-semana' : junta([1, 2, 3, 4, 5, 6, 0].filter(d => D >> d & 1).map(d => DIAS[d]));
