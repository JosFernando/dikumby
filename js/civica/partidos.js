// Eleições para a Câmara da Baía: as três listas, quem as encabeça, o que prometem, o que dizem na praça e as contas dos votos.
// Partidos, pessoas e instituições são todos inventados. Só dados e contas: nada aqui mexe no mundo.
import { PARTIDOS } from '../anuncios.js';
const { min, max, round } = Math;
export const IDS = ['imbondeiro', 'luz', 'alianca'];
export const CAMARA = 'Câmara da Baía', COMISSAO = 'Comissão Eleitoral da Baía';

// medidas: [título, o que muda, tipo, factor]. O tipo é o que o resto do jogo pergunta (ver preco() em js/mod/civica.js)
export const LISTAS = {
  imbondeiro: { ...PARTIDOS.imbondeiro, id: 'imbondeiro', num: 1, quem: 'Avelino Raiz', nome1: 'Avelino', look: 'sobao', v: 0, oficio: 'Quarenta anos de oficina no Prenda', anuncio: 'votaimbondeiro', genero: 'semba', camisa: '#5b2f7a',
    medidas: [['Oficinas do bairro', 'Reparar a viatura custa menos 25 %'], ['Menos paragens', 'Há metade das operações stop']],
    discurso: [['Boa tarde, minha gente! Não vim de helicóptero. Vim de candongueiro, em pé.', 'riso'], ['Carro parado não põe pão na mesa. Oficinas de bairro, com preço na parede!', 'aplauso'], ['E o trânsito é para andar!', 'aplauso'], ['Raiz funda, sombra para todos!', 'onda']] },
  luz: { ...PARTIDOS.luz, id: 'luz', num: 2, quem: 'Judite Candeia', nome1: 'Judite', look: 'kotae', v: 0, oficio: 'Vinte anos à frente da cantina do bairro', anuncio: 'votaluz', genero: 'kuduro', camisa: '#e2a21c',
    medidas: [['Um candeeiro em cada poste', 'Os musseques ficam com luz na rua'], ['Panela cheia', 'A comida de rua fica 20 % mais barata']],
    discurso: [['Boa tarde, vizinhança! Quem é que hoje teve água? Levante a mão. Pois.', 'riso'], ['Quero um candeeiro em cada poste.', 'aplauso'], ['E gás a preço justo para quem cozinha.', 'aplauso'], ['Água, luz e respeito. Já!', 'onda']] },
  alianca: { ...PARTIDOS.alianca, id: 'alianca', num: 3, quem: 'Baltazar Cais', nome1: 'Baltazar', look: 'kotal', v: 0, oficio: 'Mestre de barco, agora de gravata', anuncio: 'votaalianca', genero: 'kizomba', camisa: '#0b7f86',
    medidas: [['Catamarã para todos', 'A travessia da baía é de graça'], ['O mar paga', 'O peixe e as regatas rendem mais 25 %']],
    discurso: [['Boa tarde! Temos o mar à porta e andamos de costas para ele.', 'aplauso'], ['O catamarã é como a sombra: para todos e sem bilhete.', 'aplauso'], ['Já fiz as contas e os desenhos. Falo de barcos a dormir.', 'riso'], ['Obra feita, obra vista!', 'onda']] },
};

// ---------- Perguntas da praça: cada lista responde bem a uma, assim-assim a outra e mal à terceira ----------
// [resposta, como reage a praça, pontos na sondagem]
export const PERGUNTAS = [
  { id: 'gasosa', t: 'Quem acaba com a gasosa?', txt: 'E a gasosa? Quem acaba com isso?', r: {
    imbondeiro: ['Recibo em papel, sempre. Quem pedir por fora explica-se.', 'aplauso', 1.6],
    luz: ['Número bem grande no colete. Assim sabe-se quem pediu.', 'aplauso', 0.8],
    alianca: ['É um tema… delicado. Vamos criar uma comissão.', 'riso', -0.9] } },
  { id: 'agua', t: 'Quando é que chega a água?', txt: 'E a água, quando chega ao bairro?', r: {
    imbondeiro: ['Primeiro os canos, depois a torneira.', 'aplauso', 0.8],
    luz: ['Amanhã de manhã, para todos!', 'riso', -0.9],
    alianca: ['Dois furos e um tanque por bairro. Já estão no mapa.', 'aplauso', 1.6] } },
  { id: 'dinheiro', t: 'Com que dinheiro?', txt: 'Muito bonito. Mas com que dinheiro?', r: {
    imbondeiro: ['Isso… isso logo se vê.', 'riso', -0.9],
    luz: ['Com o que já se paga. Contas à porta da Câmara, todos os meses.', 'aplauso', 1.6],
    alianca: ['Está em quatro páginas, com números. Corrijam-me à caneta.', 'aplauso', 0.8] } },
];
// Quem recebe um panfleto: [resposta, quanto conta]
export const PANFLETO = {
  sim: ['Este leva o meu voto. E o da minha tia.', 'Até que enfim, alguém que explica.', 'Isto faz falta na minha rua.', 'Dá-me mais dois, para o trabalho.'],
  talvez: ['Vou ler no candongueiro.', 'Prometer, todos prometem. Deixa cá.', 'Tem letra pequena? Leio em casa.', 'Ainda não decidi. O voto é meu.'],
  nao: ['Já escolhi, obrigado. Mas boa sorte.', 'Não. Esse já me prometeu água uma vez.', 'Papel? Eu quero é luz na rua.', 'Hoje não, tenho as mãos cheias.'],
};
export const RUA_VOTO = ['Já votaste? Mostra lá o dedo!', 'A fila anda bem. Até trouxe banco.', 'Votei, pintei o dedo, agora é funge.', 'O voto é secreto, wi. Nem à minha mãe.', 'Leva o cartão. Sem ele não há boletim.', 'Uma cruz só! O meu primo pôs três.'];
export const RUA_DEPOIS = { imbondeiro: ['Ganhou o Imbondeiro. Vamos ver se dá sombra.', 'Os travões já ficaram mais baratos.'], luz: ['Ontem jantei com a rua acesa. Uma festa!', 'Ganhou a Luz no Bairro. E já se nota!'], alianca: ['Fui ao Mussulo sem pagar. Nem acreditei.', 'Ganhou a Aliança. O meu tio não se cala.'] };

// ---------- Sondagem ----------
export const SOND0 = { imbondeiro: 34, luz: 33, alianca: 33 };
const LIM = [10, 60];
// Dá k pontos a uma lista, tirados às outras duas conforme o que têm. Devolve a sondagem nova (soma sempre 100)
export function empurra(s, id, k) { const o = { ...s }, a = max(LIM[0], min(LIM[1], o[id] + k)) - o[id], T = IDS.filter(i => i !== id), t = T.reduce((x, i) => x + o[i], 0); o[id] += a; for (const i of T) o[i] = max(4, o[i] - a * o[i] / t); return acerta(o); }
export function acerta(s) { const o = {}, t = IDS.reduce((x, i) => x + (Number.isFinite(s?.[i]) ? max(1, s[i]) : 1), 0); for (const i of IDS) o[i] = (Number.isFinite(s?.[i]) ? max(1, s[i]) : 1) / t * 100; return o; }
// A cidade muda de ideias sozinha, um bocadinho por dia, e puxa sempre para o meio
export function deriva(s, R = Math.random) { const o = {}; for (const i of IDS) o[i] = s[i] + (R() - 0.5) * 3.2 + (33.3 - s[i]) * 0.06; return acerta(o); }
// Percentagens inteiras que somam cem
export function inteiros(s) { const L = IDS.map(i => [i, Math.floor(s[i]), s[i] % 1]); let f = 100 - L.reduce((x, q) => x + q[1], 0); for (const q of [...L].sort((a, b) => b[2] - a[2])) if (f-- > 0) q[1]++; return Object.fromEntries(L.map(q => [q[0], q[1]])); }

// ---------- Urnas ----------
// Cinco assembleias: [id, nome, onde se procura a porta, gente nos cadernos, para que lado puxa o bairro]
export const MESAS = [
  ['mutamba', 'Mutamba', [-126, 300], 2140, { alianca: 4, luz: -3 }], ['saopaulo', 'São Paulo', [525, -345], 2310, { imbondeiro: 3, alianca: -3 }], ['rangel', 'Rangel', [866, -345], 1690, { luz: 5, alianca: -3 }],
  ['kilamba', 'Kilamba', [1418, 715], 1875, { alianca: 4, imbondeiro: -4 }], ['viana', 'Viana', [1210, -515], 1540, { imbondeiro: 2, luz: -1, alianca: -1 }],
];
// Quem vota em cada mesa, tirado da sondagem. Só há totais: nunca se sabe de quem é cada voto. A sondagem falha por quatro pontos, mais ou menos: nada está decidido antes de abrir as urnas
export function urnas(s, R = Math.random) {
  const erro = Object.fromEntries(IDS.map(i => [i, (R() + R() - 1) * 5.5]));
  return MESAS.map(([, , , n, puxa]) => { const vai = round(n * (0.6 + R() * 0.17)), br = round(vai * (0.011 + R() * 0.012)), nu = round(vai * (0.014 + R() * 0.016)), p = acerta(Object.fromEntries(IDS.map(i => [i, s[i] + erro[i] + (puxa[i] || 0) + (R() - 0.5) * 5]))), v = {}; let r = vai - br - nu; const t = r; IDS.forEach((i, k) => { v[i] = k === 2 ? r : round(t * p[i] / 100); r -= v[i]; }); return { v, br, nu }; });
}
export function soma(U) { const o = { imbondeiro: 0, luz: 0, alianca: 0, br: 0, nu: 0, todos: 0 }; for (const m of U) { for (const i of IDS) { o[i] += m.v[i]; o.todos += m.v[i]; } o.br += m.br; o.nu += m.nu; o.todos += m.br + m.nu; } return o; }
// Em caso de empate ganha a lista com o número mais baixo no boletim, como está escrito no edital
export const vence = t => IDS.reduce((a, b) => (t[b] > t[a] ? b : a));
export const eUrna = u => !!u && typeof u === 'object' && !!u.v && IDS.every(i => Number.isInteger(u.v[i]) && u.v[i] >= 0 && u.v[i] < 1e5) && Number.isInteger(u.br) && Number.isInteger(u.nu);
