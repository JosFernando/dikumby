// Quem tem muito kumbu em Luanda: doze pessoas inventadas, cada uma com o seu feitio, os seus seguranças e o seu carro com motorista.
// O dia delas está escrito aqui: a mesma hora do mesmo dia dá o mesmo sítio a toda a gente. Quem as põe na rua é js/mod/ricos.js.
import { PLACES } from '../mapa.js';
import { meioDaRua } from '../acontece/base.js';
import { rng, TAU } from '../util.js';
const { hypot, cos, sin, abs, atan2, min, PI } = Math;

// jeito: frio (nunca corre nem pede), medroso (foge e dá tudo), duro (também tem arma), esperto (entrega uma imitação), generoso (manda baixar as armas)
export const RICOS = [
  { id: 'palmira', nome: 'Dona Palmira', quem: 'Palmira Quintas, dona de hotéis', look: 'rica1', jeito: 'frio', carro: ['executivo', '#14161a'], segs: 2, kz: [6000, 9500], bens: ['fio', 'pasta'],
    ola: ['Bom dia. Fala depressa, tenho reunião.', 'Os hotéis não dormem. Eu também não.', 'Tudo bem? Diz ao que vens.'], sabe: ['Comecei a lavar pratos. Aprende um ofício.', 'Guarda metade do que ganhas. Sempre.'] },
  { id: 'belarmino', nome: 'Kota Belarmino', quem: 'Belarmino, dono de traineiras', look: 'rico2', jeito: 'duro', carro: ['fortaleza', '#e9e6df'], segs: 2, kz: [5000, 8500], bens: ['relogio', 'fio'],
    ola: ['Epá, que é que mandas?', 'Cheira a peixe? É cheiro a dinheiro!', 'Fala alto, que o mar pôs-me surdo.'], sabe: ['Comecei com uma chata furada, wi.', 'No mar e no negócio, respeita a maré.'] },
  { id: 'nayr', nome: 'Nayr Cassoma', quem: 'Nayr Cassoma, estilista', look: 'rica3', jeito: 'generoso', carro: ['restinga', '#0f4f57'], segs: 1, kz: [4500, 7500], bens: ['oculos', 'relogio'],
    ola: ['Ai, que estilo! Quem te vestiu?', 'Olá! Gostas deste pano? Fui eu que desenhei.', 'Diz, diz! Adoro conversa de rua.'], sabe: ['Pano bom e cabeça levantada. Mais nada.', 'Quem veste a banda, a banda não esquece.'] },
  { id: 'zacarias', nome: 'Engenheiro Zacarias', quem: 'Zacarias Vunge, das obras', look: 'rico4', jeito: 'medroso', carro: ['suv', '#3a4048'], segs: 3, kz: [6500, 10000], bens: ['fone', 'pasta', 'relogio'],
    ola: ['Hã?! Ah, boa tarde. Que susto.', 'Não te aproximes de repente, por favor.', 'Sim? É sobre a obra?'], sabe: ['Faz tudo com planta. E com capacete.', 'Durmo mal. Conto sacos de cimento.'] },
  { id: 'esmeralda', nome: 'Dona Esmeralda', quem: 'Esmeralda Tchissola, joalheira', look: 'rica5', jeito: 'esperto', carro: ['kalandula', '#5a1f3a'], segs: 2, kz: [4000, 7000], bens: ['estojo', 'anel', 'fio'],
    ola: ['Que lindo dia para fazer negócio.', 'Vens comprar ou só vens olhar?', 'Eu reconheço o ouro. E as pessoas.'], sabe: ['Nem tudo o que brilha paga a renda.', 'Desconfia de quem vende barato.'] },
  { id: 'didas', nome: 'Mano Didas', quem: 'Didas, dono de discotecas', look: 'rico6', jeito: 'duro', carro: ['negra', '#0a0a0c'], segs: 2, kz: [6000, 9500], bens: ['fio', 'relogio', 'fone'],
    ola: ['Mô wi! Hoje há festa, ouviste?', 'Fala. Mas fala com ritmo.', 'Se é para entrar de borla, a resposta é não.'], sabe: ['Na noite, quem fala muito dorme cedo.', 'Paga bem ao DJ e trata bem a porta.'] },
  { id: 'leopoldo', nome: 'Kota Leopoldo', quem: 'Leopoldo, dos terrenos', look: 'rico7', jeito: 'generoso', carro: ['suv', '#8a7a55'], segs: 1, kz: [5000, 8000], bens: ['relogio', 'fio'],
    ola: ['Bom dia! A família está boa?', 'Chega aqui. Já comeste hoje?', 'Senta… ah, não há cadeira. Fala.'], sabe: ['Terra não foge. Compra terra.', 'O meu avô dizia: malembe-malembe.'] },
  { id: 'constanca', nome: 'Dona Constança', quem: 'Constança Mbala, dona de camiões', look: 'rica8', jeito: 'duro', carro: ['bravo', '#4d5a3c'], segs: 2, kz: [5500, 9000], bens: ['relogio', 'pasta'],
    ola: ['Diz rápido, que tenho camiões a sair.', 'Bom dia. Conduzes pesados? Não? Pena.', 'Estrada má não me assusta. Conversa fiada, sim.'], sabe: ['Comprei o primeiro camião a prestações.', 'Quem não faz a revisão, faz a pé.'] },
  { id: 'edgar', nome: 'Mano Edgar', quem: 'Edgar Tchipenda, produtor de música', look: 'rico8', jeito: 'generoso', carro: ['trovoada', '#2b2b30'], segs: 3, kz: [7000, 11000], bens: ['fio', 'relogio', 'fone'],
    ola: ['Cantas? Toda a gente canta. Canta lá.', 'Ouve este beat na minha cabeça… Esquece.', 'Wi! Tens cara de refrão.'], sabe: ['Um êxito são três anos e três minutos.', 'Assina só o que leste até ao fim.'] },
  { id: 'ilda', nome: 'Mana Ilda', quem: 'Ilda Camussamba, dona de ginásios', look: 'rica9', jeito: 'frio', carro: ['raio', '#f2efe6'], segs: 1, kz: [4500, 7500], bens: ['oculos', 'fone'],
    ola: ['Costas direitas! Assim. Agora fala.', 'Já fizeste a tua corrida de hoje?', 'Bom dia. Eu estou de pé desde as quatro.'], sabe: ['Um bocado por dia. Todos os dias.', 'Água, sono e contas em ordem.'] },
  { id: 'tome', nome: 'Kota Tomé', quem: 'Tomé Kangamba, das pedreiras', look: 'rico9', jeito: 'duro', carro: ['fortaleza', '#3b3f3a'], segs: 3, kz: [6500, 10500], bens: ['anel', 'relogio', 'fio'],
    ola: ['Fala. Mas fala com peso.', 'Metade dos prédios daqui saiu das minhas pedras.', 'Jovem, cuidado com o pé. Isto é granito.'], sabe: ['Pedra parte-se com jeito, não com força.', 'Paga aos teus antes de te pagares a ti.'] },
  { id: 'sheila', nome: 'Sheila Mukuna', quem: 'Sheila Mukuna, apresentadora', look: 'rica10', jeito: 'esperto', carro: ['batuque', '#c8321f'], segs: 2, kz: [5000, 8500], bens: ['oculos', 'anel', 'fone'],
    ola: ['Estamos no ar! Estou a brincar. Diz.', 'Conheces-me da televisão, não é?', 'Fotografia? Só do lado esquerdo.'], sabe: ['Sorri sempre para a câmara que não vês.', 'Fala menos do que sabes.'] },
];
export const RICO = Object.fromEntries(RICOS.map(r => [r.id, r]));

export const JEITO = {
  frio: { rende: ['Baixa a voz. Diz quanto queres.', 'Estás a cometer um erro muito caro.'], da: ['Leva. Amanhã compro outro.', 'Fica com isso e desaparece.'], vai: ['Eu não me esqueço de caras.', 'Vais ouvir falar de mim.'] },
  medroso: { rende: ['Não dispares! Eu dou tudo!', 'Aiué! Leva, leva tudo!'], da: ['Toma! Toma isto também!', 'É tudo, juro pela minha mãe!'], vai: ['Nunca mais saio de casa!', 'As minhas pernas não param…'] },
  duro: { rende: ['Está bem! Chega. Ganhaste.', 'Tens coragem. Leva lá isso.'], da: ['Leva. E corre bem depressa.', 'Isto não acaba aqui, wi.'], vai: ['Eu vou-te encontrar!', 'Luanda é pequena, ouviste?!'] },
  esperto: { rende: ['Calma. Está tudo nesta mala.', 'Leva o melhor que tenho. Calma.'], da: ['Cuidado, isso é de família.', 'Leva, leva. Nem quero ver.'], vai: ['Boa sorte a vender isso…', 'Volta sempre, ouviste?'] },
  generoso: { rende: ['Quietos todos! É só dinheiro.', 'Guardem as armas. Eu resolvo.'], da: ['Precisavas assim tanto? Toma.', 'Leva. E come alguma coisa.'], vai: ['Se quiseres trabalho, aparece.', 'Dinheiro vai e vem. A vida não.'] },
};
export const GUARDA = {
  perto: ['Um passo atrás, se faz favor.', 'Com calma. O que é que deseja?', 'Aqui não se fica. Circule.'], outra: ['Já avisei uma vez. Afaste-se.', 'Não vou pedir outra vez.'],
  arma: ['Baixa essa arma! Já!', 'Guarda isso, antes que corra mal.'], conhece: ['Eu conheço essa cara. Para trás!', 'É quem nos assaltou! Atenção!'], usa: ['Isso que trazes não é teu!', 'Olha o que essa pessoa traz posto!'],
  alarme: ['Proteger! Proteger!', 'Para o carro, já!', 'Metam-se à frente!'], socos: ['Agora vais aprender.', 'Eu avisei!'], refem: ['Ninguém dispara! Está muito perto!', 'Calma! Baixa isso devagar!'], sai: ['Vamos embora. Isto não cheira bem.', 'Para o carro, se faz favor.'],
};

// Onde param. Só zonas de rua larga, longe de igrejas, da cadeia e da festa da passagem de ano
const ONDE = ['marginal', 'talatona', 'ginga', 'ilha', 'kilamba', 'mutamba', 'benfica', 'coqueiros', 'estadio', 'chicala', 'independencia', 'viana', 'congolenses', 'miradouro'].filter(k => PLACES[k]);
const TURNOS = [[8, 12.2], [13.2, 17.8], [18.6, 23.4]], FORA = [[1255, -601, 125], [-355.5, 74.5, 75]];
// O ponto da rua mais perto, longe das pontas: há ruas de mais de um quilómetro, e o meio delas fica noutro bairro
const troco = (c, E) => { const e = E.e, a = e.pts[0], b = e.pts[e.pts.length - 1], l = hypot(E.dx, E.dz) || 1; return min(hypot(E.x - a[0], E.z - a[2]), hypot(E.x - b[0], E.z - b[2])) < 26 ? null : { x: E.x, z: E.z, y: c.ground(E.x, E.z), dx: E.dx / l, dz: E.dz / l, hw: e.hw }; };
// A pessoa i, neste dia e a esta hora: { k: sítio, ate: hora a que se vai embora } ou null se está em casa
// Quem recebe na Noite das Máquinas (js/pista/maquinas.js), no autódromo: uma pessoa por noite
export const convida = dia => ((dia * 5 + 1) % RICOS.length + RICOS.length) % RICOS.length;
export function turno(i, dia, h) { const t = TURNOS.findIndex(([a, b]) => h >= a && h < b); if (t === 2 && i === convida(dia)) return h < 19.4 ? null : { t, k: 'maquinas', ate: TURNOS[2][1] }; return t < 0 || (i + dia + t) % 3 === 2 ? null : { t, k: ONDE[(i * 3 + t * 5 + dia * 2) % ONDE.length], ate: TURNOS[t][1] }; }
// O passeio onde estão: meio de uma rua perto do sítio, com lugar para o carro encostar à direita. Igual para toda a gente
const ruas = new Map();
export function rua(g, k) {
  if (ruas.has(k)) return ruas.get(k); if (k === 'maquinas') { /* na via das boxes, à frente do seu carro; aí não há rua nem carro à espera */ const x = 1513.1, z = 505.6, y = g.city.ground(x, z), b = { k, x, z, y, m: { x, z, y, dx: 0, dz: 1, hw: 5 }, dx: 0, dz: 1, lat: 99, yaw: PI * 0.62, nome: 'Autódromo da Banda', festa: true }; ruas.set(k, b); return b; } const c = g.city, R = g.traffic.roads, P = PLACES[k], r = rng(9001 + ONDE.indexOf(k) * 131); let b = null;
  for (let j = 0; j < 70 && !b; j++) {
    const a = r() * TAU, d = 12 + r() * 70 + j * 1.6, s = r() < 0.5 ? 1 : -1, x = P.x + cos(a) * d, z = P.z + sin(a) * d, E = R.nearestEdge(x, z), m = E && !E.e.dirt && E.e.hw >= 4 && E.e.hw < 11 && (E.e.len || 99) > 30 && (E.e.len > 160 ? troco(c, E) : meioDaRua(c, E.e)); if (!m || c.sagrado?.(m.x, m.z, 34) || FORA.some(f => hypot(m.x - f[0], m.z - f[1]) < f[2]) || hypot(m.x - P.x, m.z - P.z) > 190) continue;
    const dx = m.dx * s, dz = m.dz * s, off = R.offset(E.e, (E.e.ln || 1) - 1), larga = m.hw - off > 2.9, lat = larga ? m.hw - 1.12 : m.hw + 0.62, L = lat + 3.5; if (j < 40 && !larga && m.hw < 5) continue; const q = c.acha(m.x - dz * L, m.z + dx * L, 1.3, 2.4, 0.3); if (!q) continue; const y = c.ground(q.x, q.z); if (abs(y - m.y) > 0.7) continue; b = { k, x: q.x, z: q.z, y, m, dx, dz, lat, yaw: atan2(m.x - q.x, m.z - q.z), nome: g.rede?.lugar?.(m.x, m.z) || '' };
  }
  ruas.set(k, b); return b;
}
