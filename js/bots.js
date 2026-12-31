// Os oito jogadores que o próprio jogo comanda nas cidades abertas. Aqui estão só as contas: quem são, a que horas entram e saem, e por onde
// andam. Tudo sai do relógio da cidade, por isso cada jogo (e o painel de quem gere) chega ao mesmo resultado sem mandar nada pela rede.
// Quem lhes dá corpo é js/mod/bots.js.
import { acaso, cifra, programa } from './comum.js';
import { PARTIDA } from './perfil/bandas.js';

export const BOTS = 8, ETAPA = 3e5 /* cinco minutos em cada sítio, com o caminho incluído */;
const VOLTA = 6e6, { floor, hypot, min, max } = Math;
// Nomes como os que as pessoas escolhem. Cada lugar tem os seus: nunca há dois iguais ao mesmo tempo
const NOMES = [
  ['Kelson', 'Djamila', 'Wilmar24', 'Helder J', 'Ariclene', 'Katya', 'Délcio', 'Marisa', 'Joelson', 'Zizi', 'Nuno.S', 'Erica', 'Abel', 'Vânia'],
  ['Edmara', 'Mauro_L', 'Leidy', 'Yannick', 'Pascoal', 'Emerson', 'Iara', 'Luzolo', 'Irina', 'Kilson', 'Hélio', 'Nzuzi', 'Teresinha', 'Paulino'],
  ['Carlinha', 'Ivan_k', 'Suzeth', 'Telma.C', 'Stélvio', 'Nelma', 'Walter.B', 'Fábio_A', 'Belmira', 'Tarcísio', 'Solange', 'Júnior M', 'Lukeny', 'Dina'],
  ['Gerson_7', 'Vado', 'Ruth_M', 'Paizinho', 'Evandro', 'Fredy_9', 'Rosária', 'Álvaro', 'Ngunza', 'Zinha', 'Claudete', 'Mizé', 'Orlando K', 'Lili_z'],
  ['Osvaldo', 'Jéssica_P', 'Bruno.D', 'Nsimba', 'Marinela', 'Cláudio77', 'Tânia', 'Edson G', 'Mbiavanga', 'Patrícia', 'Hermenegildo', 'Kátia_R', 'Aldair', 'Rufina'],
  ['Yola22', 'Nelson_F', 'Miranda', 'Sérgio.K', 'Domingos V', 'Leonilde', 'Zé Pedro', 'Euclides', 'Sandra M', 'Kiame', 'Berta_L', 'Tomás', 'Celeste', 'Adriano9'],
  ['Dorivaldo', 'Mónica.S', 'Kiesse', 'Rui_B', 'Filomena', 'Gelson', 'Aurora', 'Vicente J', 'Tatiana', 'Muhongo', 'Raquel_N', 'Jacinto', 'Stela', 'Benvindo'],
  ['Anacleto', 'Noémia', 'Fidel_T', 'Laurinda', 'Mateus.C', 'Deolinda', 'Kudia', 'Ricardo_Z', 'Sílvia', 'Zola', 'Eunice', 'Armindo', 'Virgínia', 'Quintino'],
];
const ELAS = new Set('Djamila Ariclene Katya Marisa Zizi Erica Vânia Edmara Leidy Iara Irina Teresinha Carlinha Suzeth Telma.C Nelma Belmira Solange Dina Ruth_M Rosária Zinha Claudete Mizé Lili_z Jéssica_P Marinela Tânia Patrícia Kátia_R Rufina Yola22 Miranda Leonilde Sandra Berta_L Celeste Mónica.S Filomena Aurora Tatiana Raquel_N Stela Noémia Laurinda Deolinda Sílvia Eunice Virgínia'.split(' '));
const CARROS = ['hatch', 'sedan', 'hatchv', 'esperto', 'malinha', 'jipe', 'pickup', 'crossover', 'cupe', 'suv', 'kota', 'cabrito'], CORES = ['#eeeae0', '#20242a', '#8d9196', '#b3261e', '#1f4e8c', '#2f6b4f', '#c9b48a', '#5b1f2a', '#d8a21e'];
// Onde não se chega de carro por terra, ou onde não há volta a dar
const FORA = new Set(['Mussulo', 'Corimba', 'Chicala']), SITIOS = Object.entries(PARTIDA).filter(([n]) => !FORA.has(n)).map(([nome, p]) => ({ nome, x: p[0], z: p[1], yaw: p[2], cx: p[3], cz: p[4] }));
// Os acontecimentos a que gostam de ir, e quantos deles vão
const GOSTA = { festa: 3, festao: 6, carnaval: 6, ano: 6, bola: 3, corrida: 2, meta: 1, camiao: 2, quente: 1 }, LONGE = 1500;
export const FARRA = new Set(['festa', 'festao', 'carnaval', 'ano']);

// Quem está no lugar i a esta hora: uma visita de hora e meia, e depois entra outra pessoa. T em milésimos
export function visita(sala, i, T) {
  const c = cifra(sala || 'LND'), o = i * VOLTA / BOTS + c % 9e5, k = floor((T + o) / VOLTA), s = cifra(`${sala}:${i}:${k}`), t0 = k * VOLTA - o + (20 + acaso(s, 1) * 200) * 1000, t1 = (k + 1) * VOLTA - o - (5 + acaso(s, 2) * 70) * 1000;
  return T >= t0 && T < t1 ? { i, k, s, t0, t1, sala } : null;
}
// A mesma pessoa tem sempre a mesma cara, a mesma banda e o mesmo gosto em carros
export function ficha(v) {
  const L = NOMES[v.i], nome = L[(v.k * 5 + cifra(v.sala || '') + v.i) % L.length], p = cifra(nome), D = floor(v.t0 / 864e5) - 20800, banda = SITIOS[floor(acaso(p, 3) * SITIOS.length)];
  return { nome, p, corpo: ELAS.has(nome.split(' ')[0]) ? 1 : 0, id: (cifra(nome + v.s).toString(36) + 'q' + (v.s % 1296).toString(36)).slice(0, 10), banda: banda.nome, nivel: min(28, 2 + floor(acaso(p, 4) * 13) + floor(max(0, D) / 9)), kz: 1200 + floor(acaso(p ^ v.k, 5) ** 2 * 240000), dias: 1 + floor(acaso(p, 6) * 6), carro: k => { const n = cifra(`${nome}${v.k}/${k}`); return { tipo: CARROS[floor(acaso(p + k, 7) * CARROS.length)], cor: CORES[floor(acaso(n, 8) * CORES.length)], n }; } };
}
// Onde está em cada etapa da visita, da primeira até à etapa j: { nome, x, z, e }. e é o acontecimento a que foi; chama diz as etapas em que vai
// ter com quem anda sozinho pela cidade (js/mod/bots.js)
export function caminhada(v, f, j, E = [], sozinha = true, chama = null) {
  const L = [], de = SITIOS.find(s => s.nome === f.banda); let a = de; for (let k = 0; k <= j; k++) {
    if (!k) { L.push(a); continue; } const vem = chama?.(k); if (vem) { L.push(a = vem); continue; } const T = v.t0 + k * ETAPA, P = programa(E, T, 2, sozinha), quer = P.find(e => GOSTA[e.k] > v.i && e.x != null && e.t0 < T + 15e4 && e.t1 > T + 18e4), logo = quer || P.find(e => GOSTA[e.k] > v.i && e.x != null && e.t0 > T && e.t0 < T + 9e5), u = L[k - 1];
    if (quer && u.e?.i === quer.i) { L.push(u); continue; } if (quer && hypot(quer.x - u.x, quer.z - u.z) < LONGE * 1.25) { a = { nome: '', x: quer.x, z: quer.z, e: quer }; L.push(a); continue; }
    /* à escolha entre os sítios perto; se vem aí uma festa, vai-se aproximando */ let C = SITIOS.filter(s => s.nome !== u.nome && hypot(s.x - u.x, s.z - u.z) < LONGE); if (!C.length) C = [...SITIOS].sort((p, q) => hypot(p.x - u.x, p.z - u.z) - hypot(q.x - u.x, q.z - u.z)).slice(0, 3);
    if (logo) { C.sort((p, q) => hypot(p.x - logo.x, p.z - logo.z) - hypot(q.x - logo.x, q.z - logo.z)); a = C[0]; if (hypot(u.x - logo.x, u.z - logo.z) < hypot(a.x - logo.x, a.z - logo.z)) a = u; } else a = acaso(v.s, 40 + k) < 0.14 && u.nome ? u : C[floor(acaso(v.s, 100 + k) * C.length)]; L.push(a);
  } return L;
}
// Para o painel: quem anda nesta cidade agora, sem saber por que ruas
export function quemAnda(sala, T, n = BOTS, E = [], sozinha = true) {
  const L = []; for (let i = 0; i < min(BOTS, n); i++) { const v = visita(sala, i, T); if (!v) { L.push({ i, volta: true }); continue; } const f = ficha(v), j = floor((T - v.t0) / ETAPA), C = caminhada(v, f, j, E, sozinha), a = C[j], u = C[j - 1], anda = !!u && u !== a && T - v.t0 - j * ETAPA < 15e3 + hypot(a.x - u.x, a.z - u.z) * 115; L.push({ i, nome: f.nome, nivel: f.nivel, t0: v.t0, t1: v.t1, x: a.x, z: a.z, sitio: a.nome, e: a.e || null, anda }); } return L;
}
