// Quem mora em cada casa e quem atende em cada loja. Sai tudo do número da casa: é a mesma família, com os mesmos nomes e a mesma sala,
// para toda a gente que joga. Só adultos: crianças só há na família de cada jogador, e ficam em casa ou na escola.
import { rng } from '../util.js';
import { NF, NM } from '../gente/pessoas.js';
import { zona } from '../mapa.js';
const { floor, sin } = Math;
export const acaso = (a, b) => { const x = sin(a * 12.9898 + b * 4.137) * 43758.5453; return x - floor(x); };
// Que pintura tem a casa por dentro (índice em TINTAS, js/casas/plantas.js): a porta aberta e a sala têm de dizer o mesmo
export const tinta = H => floor(H.sd * 977) % 6;

// Quem pode morar ali, por sexo e idade (js/perfil/povo.js). Ninguém fardado nem estudante de bata
const V = {
  f: { jovem: ['jov1', 'jov2', 'jov4', 'jov10', 'jov11', 'jov12', 'tranc'], adulto: ['mama3', 'mama4', 'mama5', 'func3', 'func4', 'func5', 'elega1', 'elega3', 'elega6', 'igreja1', 'prof'], kota: ['avo1', 'kotab', 'costur', 'zunga6', 'igreja3'] },
  m: { jovem: ['jov5', 'jov6', 'jov7', 'jov8', 'jov9', 'barbeir', 'mecan2'], adulto: ['func1', 'func2', 'func6', 'obra1', 'estiv1', 'mecan1', 'elego1', 'elego3', 'pesca1'], kota: ['avo2', 'kotaj', 'pesca3'] },
};
const FEITIOS = { jovem: ['alegre', 'alegre', 'vaidoso', 'apressado', 'timido', 'zongola'], adulto: ['alegre', 'desconfiado', 'apressado', 'zongola', 'resmungao', 'sabio', 'timido'], kota: ['sabio', 'sabio', 'resmungao', 'zongola', 'alegre'] };
// Uma pessoa com nome e feitio, igual às da rua (js/gente/pessoas.js) mas que não anda por aí: fixo
export function pessoa(q, f, idade, o = {}) {
  const N = f === 'f' ? NF : NM, T = a => a[floor(q() * a.length)];
  return { nome: T(N), look: T(V[f][idade]), v: floor(q() * 6), escala: 0.94 + q() * 0.1, f, idade, feitio: T(FEITIOS[idade]), oficio: null, zona: null, tz: 'bairro', rel: 0, tipo: 'casa', lembra: {}, saudou: false, sabe: false, vezes: 0, dono: null, visto: 0, humor: q() * 0.6 - 0.1, fixo: true, ...o };
}

// ---------- As casas ----------
const RICA = /^(vivendas|miramar|condominio|vianavila|hoji|autoconst|kilambapraca)$/;
// Quem é quem lá em casa, dito por quem abre a porta: LACO[tipo][quem fala][de quem se fala]
const LACO = {
  casal: [[, 'o meu marido'], ['a minha mulher']],
  avo: { f: [[, 'a minha neta|o meu neto'], ['a minha avó']], m: [[, 'a minha neta|o meu neto'], ['o meu avô']] },
  jovens: [[, 'a minha irmã|o meu irmão'], ['a minha irmã|o meu irmão']],
  tres: [[, 'o meu marido', 'a minha mãe|o meu pai'], ['a minha mulher', , 'a minha sogra|o meu sogro'], ['a minha filha', 'o meu genro']],
};
export function familia(C, i) {
  const H = C.casas[i] || C.ap.get(i), q = rng(17 + floor(H.sd * 2e9)), area = H.a * H.b, rica = RICA.test(H.kind), planta = rica ? 't3' : H.st === 6 || area < 48 ? 'quarto' : 't1', x = q(), tipo = x < 0.33 ? 'casal' : x < 0.56 ? 'avo' : x < 0.7 ? 'jovens' : x < 0.84 ? 'so' : 'tres';
  const lugar = zona(H.x, H.z)?.[0] || '', sexo = () => (q() < 0.55 ? 'f' : 'm'), P = [], poe = (f, idade) => P.push(pessoa(q, f, idade, { casa: i, zona: lugar, oficio: idade === 'jovem' ? null : 'quintal', tz: rica ? 'calmo' : 'bairro' }));
  if (tipo === 'casal') { poe('f', 'adulto'); poe('m', 'adulto'); } else if (tipo === 'avo') { poe(q() < 0.7 ? 'f' : 'm', 'kota'); poe(sexo(), 'jovem'); } else if (tipo === 'jovens') { poe(sexo(), 'jovem'); poe(sexo(), 'jovem'); } else if (tipo === 'so') poe(sexo(), q() < 0.4 ? 'kota' : 'adulto'); else { poe('f', 'adulto'); poe('m', 'adulto'); poe(sexo(), 'kota'); }
  P.forEach((p, k) => { p.k = k; for (let j = 0; P.some((o, m) => m < k && (o.nome === p.nome || o.look === p.look)) && j < 9; j++) { const o = pessoa(q, p.f, p.idade); p.nome = o.nome; p.look = o.look; } if (p.idade !== 'kota' && q() < 0.68) p.fora = [6.5 + floor(q() * 3), 15 + floor(q() * 4)]; }); if (P[1]?.fora && P.every(p => p.fora) && q() < 0.7) delete P[0].fora;
  const n = (a, b) => a + (q() < 0.5 ? 1 : 0) * (b - a), niv = rica ? { cama: n(1, 2), sofa: n(1, 2), tv: n(1, 2), som: 1, fresco: n(1, 2), cozinha: n(1, 2), deco: n(1, 2) } : planta === 't1' ? { cama: 1, sofa: 1, tv: 1, som: n(0, 1), fresco: n(0, 1), cozinha: 1, deco: n(0, 1) } : { cama: n(0, 1), sofa: n(0, 1), tv: n(0, 1), som: n(0, 1), fresco: 0, cozinha: n(0, 1), deco: n(0, 1) };
  return { i, H, zona: lugar, tipo, P, planta, niv, tinta: tinta(H), rica, prato: floor(q() * 97), som: floor(q() * 5), sd: H.sd };
}
// «o meu marido», «a minha neta»: como a pessoa a trata a pessoa b
export function laco(F, a, b) { let L = LACO[F.tipo]; if (!L) return ''; if (F.tipo === 'avo') L = L[F.P[0].f]; const [f, m] = (L[a]?.[b] || '').split('|'); return m && F.P[b].f === 'm' ? m : f; }
// Quem está em casa a esta hora: de duas em duas horas muda, e é igual para todos. dia: número do dia
export function emCasa(F, dia, h) { if (F.sempre) return [...F.P]; const b = floor(h / 2); return F.P.filter((p, k) => { if (h < 5.5 || h >= 22.5) return true; const x = acaso(F.i * 3.1 + k * 7.7, dia * 12 + b); return p.fora && h >= p.fora[0] && h < p.fora[1] ? x < 0.1 : x < (p.idade === 'kota' ? 0.94 : 0.86); }); }
export const refeicao = h => (h >= 11.3 && h < 14.6 ? 'almoço' : h >= 18.4 && h < 21.6 ? 'jantar' : h >= 6 && h < 8.6 ? 'mata-bicho' : '');

// ---------- O que se diz à porta e lá dentro ----------
// {mulher|homem} muda com quem ouve; [mulher|homem] com quem fala; {nome} é o de quem joga (js/gente/falas.js, afina)
export const DIZ = {
  quem: ['Quem é?', 'Já vai, já vai!', 'Quem bate?', 'Só um minuto!', 'Calma! Já vou!', 'Está aberto! Ah, não está. Já vou.'],
  noite: ['A esta hora?! Vai dormir!', 'Isto são horas?!', 'Volta de manhã!', 'A esta hora só abro à família!', 'Vai dormir, {filha|filho}!'],
  abre: { jovem: ['Boas! Quem procuras?', 'Diz lá.', 'Ya? O que foi?', 'Tou a ouvir.'], adulto: ['Sim? O que foi?', 'Boas. Precisas de alguma coisa?', 'Diz, {mana|mano}.', 'Quem procuras?'], kota: ['Chega à luz, que eu vejo mal.', 'Diz, {minha filha|meu filho}.', 'És {filha|filho} de quem?', 'Quem bate assim é família.'] },
  volta: ['{nome}! Entra, entra.', '{Olha quem é ela!|Olha quem é ele!}', 'Já cá fazias falta.', 'Estava mesmo a falar de ti!', '{nome}, a casa é tua.'],
  seco: ['Não compramos nada.', 'Se é para vender, não quero.', 'Diz depressa, que tenho lume aceso.', 'E tu és quem, afinal?'],
  entra: ['Entra. Não repares na desarrumação.', 'Quem vem por bem, entra.', 'A casa é pequena, mas cabes.', 'Entra, {filha|filho}. Está fresco cá dentro.', 'Vem. Estava mesmo a precisar de conversa.'],
  semModos: ['Nem um bom dia? Primeiro cumprimenta-se!', 'Entrar? Ainda nem disseste boa tarde.', 'Calma. Primeiro diz-me quem és.'],
  aberta: ['Está aberta! Já vou.', 'Entra na sombra, que já vou!', 'Quem chama?'],
  naoEntra: ['Hoje não dá, {mana|mano}. Outro dia.', 'Desculpa, mas não te conheço.', 'Tenho a casa virada. Volta amanhã.', 'Falamos aqui à porta, está bem?'],
  policia: ['Com a polícia atrás de ti? Aqui não!', 'Ouvi a sirene. Não quero makas.'], arma: ['Epá! Guarda isso longe da minha porta!', 'Com isso na mão não entras!'],
  agua: ['Espera aí, que vou buscar.', 'Água não se nega a ninguém.', 'Claro. Está um calor!'], aguaDada: ['Está fresca. Bebe devagar.', 'Foi do pote. Que tal?', 'Bebe, bebe. Há mais.'], aguaJa: ['Outra vez? Olha que a água é da cisterna!', 'Já bebeste hoje. Deixa para nós.'],
  ajudaNao: ['Hoje está tudo feito. Mas [obrigada|obrigado]!', 'Nada, {mana|mano}. Já ajudas em perguntar.', 'Agora não. Passa amanhã.'],
  chega: ['Senta-te onde quiseres.', 'Fica à vontade. A casa é tua.', 'Olha o degrau! Isso, entra.', 'Põe-te à vontade, {mana|mano}.'],
  casa: ['Queres um chá?', 'Este calor não perdoa.', 'A vizinha hoje está calada. Desconfio.', 'Logo há música na rua.', 'Já ouviste o mujimbo do dia?', 'Gosto da casa assim, com gente.'],
  come: { 'mata-bicho': ['Chegaste a tempo do mata-bicho!', 'Senta-te. Há chá e pão.'], almoço: ['Chegaste mesmo à hora do almoço!', 'Lava as mãos, que vamos comer.', 'Onde comem dois, comem três.'], jantar: ['Fica para jantar. Não aceito um não.', 'A panela é grande. Senta-te.'] },
  aMesa: ['Está bom de sal?', 'Come mais. Estás {magra|magro}!', 'O segredo é não ter pressa.', 'Esse prato era da minha avó.', 'Cá em casa ninguém come sozinho.', 'Deixa um bocado para quem chega tarde.'], comeu: ['Barriga cheia, coração contente.', 'Volta sempre. Há sempre um prato a mais.'],
  cozinha: ['Mexe para o mesmo lado, senão ganha bolas!', 'Mais força nesse braço!', 'Isso. Agora deixa levantar.', 'Quem te ensinou a mexer funge?'], cozido: ['Está no ponto. Vamos a isso!', 'Tens mão para isto, {mana|mano}.'],
  sai: ['Vai com Deus.', 'Volta sempre!', 'Já vais? Manda cumprimentos.', 'Fecha a porta, que entram mosquitos.'],
  prenda: ['Não era preciso! [Obrigada|Obrigado].', 'Assim fico sem jeito. [Obrigada|Obrigado]!', 'Isto vai já para a mesa.'],
  tv: ['Deixa ver, que isto está a acabar.', 'Este actor é um malandro.', 'Baixa o som, que os vizinhos ouvem.', 'Agora vem a melhor parte.'],
  fora: ['{Laco} foi trabalhar.', '{Laco} saiu, já volta.', '{Laco} anda por aí.'],
  apanha: ['Mas o que é isto?! GATUNO!', 'Quem és tu na minha casa?! GATUNO!', 'Socorro! Está gente em casa! GATUNO!'], ladrao: ['Tu?! Na minha porta?! Rua!', 'Ainda tens coragem? Vou chamar a polícia!'],
};
// Perguntas da casa para quem vem de visita: junta-se ao «Meter conversa…» lá dentro
export const CASA = [
  ['Moram aqui há muito tempo?', ['Desde que isto era só capim.', 'Dez anos. Fui eu que pintei as paredes.', 'Desde o casamento da minha prima.', 'Há pouco. Ainda há caixas por abrir.']],
  ['Como é viver neste bairro?', ['Todos se conhecem. É bom e é mau.', 'De noite é música até às duas.', 'Quando falta a luz, sai tudo para a porta.', 'A água é que custa. O resto arranja-se.']],
  ['Quem é que cozinha cá em casa?', ['Eu! E ninguém reclama.', 'Quem chega primeiro acende o lume.', 'Ao domingo é a família toda na cozinha.', 'Depende. Se for funge, sou eu.']],
];

// ---------- Recados: pequenos favores entre vizinhos ----------
// leva: entregar na outra casa; traz: ir lá buscar e voltar; compra: trazer da cantina (id em js/lojas/lista.js)
export const RECADOS = [
  { t: 'leva', m: 'panela', o: 'a panela emprestada', pede: 'Levas esta panela {aQuem}? Emprestou-ma no sábado.', da: 'A minha panela! Já fazia falta.' },
  { t: 'leva', m: 'pano', o: 'o pano dobrado', pede: 'Entregas este pano {aQuem}? Diz que é o da festa.', da: 'Que cor linda! Era mesmo este.' },
  { t: 'leva', m: 'marmita', o: 'o funge', pede: 'Leva este prato {aQuem}, antes que arrefeça.', da: 'Ainda está quente! Deus te pague.' },
  { t: 'leva', m: 'chavecarro', o: 'as chaves', pede: 'Podes levar estas chaves {aQuem}? É urgente.', da: 'As chaves! Já ia dormir na rua.' },
  { t: 'traz', m: 'telefone', o: 'o carregador', pede: 'Vais buscar o meu carregador {aQuem}? Tenho 3 % de bateria.', da: 'O carregador? Está aqui. Diz que [obrigada|obrigado].', fim: 'Salvaste-me o telefone!' },
  { t: 'traz', m: 'balde', o: 'o balde grande', pede: 'Pedes {aQuem} o meu balde grande? Hoje há água.', da: 'Toma. Diz que o lavei e tudo.', fim: 'Boa! Vou já encher antes que acabe.' },
  { t: 'traz', m: 'vassoura', o: 'a vassoura', pede: 'Vais buscar a minha vassoura {aQuem}? Emprestei-a na terça.', da: 'Ai, a vassoura! Estava ali atrás da porta.', fim: 'Já posso varrer o quintal. És um anjo!' },
  { t: 'compra', id: 'pao', pede: 'Trazes-me um pão quente da cantina?', fim: 'Ainda quente! Fica com o troco.' },
  { t: 'compra', id: 'agua', pede: 'Trazes-me uma água fresca? A torneira secou.', fim: 'Ai, que bem que sabe. [Obrigada|Obrigado]!' },
  { t: 'compra', id: 'sardinha', pede: 'Falta-me uma lata de sardinha para o jantar.', fim: 'Era mesmo isto. Fica com o troco.' },
  { t: 'compra', id: 'pensos', pede: 'Cortei-me na cozinha. Trazes uns pensos?', fim: 'Já nem dói. [Obrigada|Obrigado], {mana|mano}.' },
];

// ---------- Quem está ao balcão de cada loja ----------
const ATENDE = {
  cantina: [['f', 'kota'], ['f', 'adulto'], ['m', 'jovem'], ['m', 'adulto'], ['f', 'jovem']], farmacia: [['f', 'adulto'], ['m', 'adulto']], comida: [['f', 'kota'], ['f', 'adulto'], ['m', 'adulto']], salao: [['f', 'jovem'], ['f', 'adulto']], roupa: [['f', 'adulto'], ['f', 'jovem'], ['m', 'jovem']], oficina: [['m', 'adulto'], ['m', 'jovem']], ferragem: [['m', 'kota'], ['f', 'kota'], ['m', 'adulto']],
  hotel: [['f', 'jovem'], ['m', 'jovem']], telefones: [['m', 'jovem'], ['f', 'jovem']], livros: [['f', 'kota'], ['m', 'kota']], banco: [['f', 'adulto'], ['m', 'adulto']], ginasio: [['m', 'jovem'], ['f', 'jovem']], cinema: [['f', 'jovem'], ['m', 'jovem']], discos: [['m', 'kota'], ['m', 'jovem']], fotos: [['m', 'adulto'], ['f', 'jovem']],
};
// O fato do ofício, quando o há
const FARDA = { salao: { f: ['tranc'] }, oficina: { m: ['mecan1', 'mecan2'] }, farmacia: { f: ['prof', 'func5'], m: ['func6', 'func2'] }, banco: { f: ['func3', 'func5'], m: ['func2', 'func1'] }, hotel: { f: ['func5', 'func3'], m: ['func6', 'func1'] }, comida: { f: ['mama5', 'mama4'] }, ginasio: { m: ['jov8', 'jov6'] } }, SUJA = { f: ['mama3', 'mama4', 'mama5'], m: ['pesca1', 'estiv1', 'obra1', 'jov6'] }; // carne e peixe não se cortam de fato e gravata
export function atende(l) {
  const q = rng(4001 + l.i * 57), L = l.homem ? [['m', 'jovem']] : ATENDE[l.t] || ATENDE.cantina, [f, idade] = L[floor(q() * L.length)], p = pessoa(q, f, idade, { zona: l.bairro }), F = l.homem ? ['barbeir'] : /^(talho|peixaria|frutas)$/.test(l.tema) ? SUJA[f] : FARDA[l.t]?.[f]; if (F) p.look = F[floor(q() * F.length)]; p.feitio = ['alegre', 'alegre', 'zongola', 'sabio'][floor(q() * 4)]; p.sabe = true; return p;
}
// «Dona Bia», «Kota Belito», «Nelo»: o nome que se lê por cima da fala
export const trato = p => (p.chamado ? p.chamado[0] : (p.titulo ? p.titulo + ' ' : p.idade === 'kota' ? (p.f === 'f' ? 'Tia ' : 'Kota ') : p.idade === 'adulto' ? (p.f === 'f' ? 'Dona ' : 'Sr. ') : '') + p.nome);
export const freguesia = (q, n) => Array.from({ length: n }, () => { const f = q() < 0.5 ? 'f' : 'm', i = ['jovem', 'jovem', 'adulto', 'adulto', 'kota'][floor(q() * 5)]; return { look: V[f][i][floor(q() * V[f][i].length)], v: floor(q() * 6), f, idade: i }; });
