// «O que fazer»: a lista que o telemóvel mostra. Cada linha diz o que é, onde fica e, quando se sabe, se já está feita.
// onde(g, n) → { x, z } ou nada; ok(g, n) → verdadeiro quando já está feito; quando(g, n) esconde o que não se aplica.
import { PLACES } from '../city.js';
import { aberta } from '../portas/ramos.js';
import { fmtKz } from '../util.js';
import { doses } from '../casas/compras.js';
import { HIPER } from '../marcas.js';
const P = k => () => PLACES[k] && { x: PLACES[k].x, z: PLACES[k].z };
// A marca do mapa mais próxima cuja chave começa por um destes nomes
const marca = (...L) => g => { let b, m = 1e9; for (const [k, q] of g.marcas) { if (!L.some(l => k.startsWith(l))) continue; if (q.quando && !q.quando(g)) continue; const d = Math.hypot(q.x - g.focus.x, q.z - g.focus.z); if (d < m) { m = d; b = { x: q.x, z: q.z }; } } return b; };
const paragem = g => { let b, m = 1e9; for (const s of g.city.stops) { const d = Math.hypot(s[0] - g.focus.x, s[1] - g.focus.z); if (d < m) { m = d; b = { x: s[0], z: s[1] }; } } return b; };
// A festa de rua que está a tocar mais perto e a barraca de comida mais próxima
const perto = (g, L) => { let b, m = 1e9; for (const q of L) { const d = Math.hypot(q.x - g.focus.x, q.z - g.focus.z); if (d < m) { m = d; b = { x: q.x, z: q.z }; } } return b; };
const festa = g => { const L = [...(g.n.m.musica?.col || [])].filter(([k]) => k.startsWith('festa')).map(([, c]) => c), A = L.filter(c => !c.quando || c.quando(g)); return perto(g, A.length ? A : L); };
const comida = g => perto(g, (g.city.comidas || []).map(([x, z]) => ({ x, z })));
// A loja deste género que fica mais perto, de preferência uma que esteja aberta a esta hora; e a porta de casa mais próxima
const loja = (...T) => g => { const L = (g.n.m.portas?.L || []).filter(l => T.includes(l.t) || T.includes(l.tema)), A = L.filter(l => aberta(l, g.sky.hour)); return perto(g, A.length ? A : L); };
const casa = g => { for (const r of [24, 80, 260]) { const q = g.city.portas?.perto(g.focus.x, g.focus.z, r, 1)[0]; if (q) return { x: q.x, z: q.z }; } };

const hiper = k => g => { const p = g.city.hiper?.[k]?.porta; return p && { x: p.x, z: p.z }; };

export const COISAS = [
  { g: 'Ganhar kumbu', d: 'Emprego com salário, táxi, mota e ofícios de rua', L: [
    { t: 'Ter emprego com salário', d: 'Hipermercado, obra ou entregas de mota. Faz-se o turno, recebe-se no fim e sobe-se de posto.', onde: g => g.n.m.emprego?.porta(g.n.m.emprego.J || 'mota'), ok: g => (g.stats.turnos || 0) > 0, valor: (g, n) => n.m.emprego?.cargo() || '' },
    { t: 'Fazer de candongueiro', d: 'Ao volante de um táxi azul e branco, aceita o serviço e leva gente.', onde: paragem },
    { t: 'Trabalhar de piloto', d: 'Fala com quem manda nas praças de motas.', onde: marca('tr:praca') },
    { t: 'Pescar na baía', d: 'Pede a cana a quem está a pescar. De manhã e ao fim da tarde picam melhor.', onde: P('marginal') },
    { t: 'Dar uma mão', d: 'Quem precisa de ajuda acena. No mapa é um ponto de interrogação.', onde: marca('favor:') },
    { t: 'Gente com muito kumbu', d: 'Sete pessoas ricas andam pela cidade com seguranças. Pede-lhes trabalho.', onde: g => g.n.m.ricos?.perto() },
    { t: 'Ofícios de rua', d: 'Engraxar, lavar carros, bater o pilão: fala com quem trabalha.' },
  ] },
  { g: 'De porta em porta', d: 'Casas, cantinas, salão, banco, cinema, hotel', quando: g => !!g.n.m.portas, L: [
    { t: 'Entrar numa casa', d: 'Bate a qualquer porta pintada. Quem lá mora conversa e dá de comer.', onde: casa, valor: g => (g.stats.visitas ? `Visitas: ${g.stats.visitas}` : '') },
    { t: 'Fazer recados aos vizinhos', d: 'Pergunta à porta se precisam de ajuda. Leva-se, traz-se ou compra-se.', onde: casa, valor: g => (g.stats.recados ? `Feitos: ${g.stats.recados}` : '') },
    { t: 'Comprar na cantina', d: 'Pão, água, fruta e pensos. Entra-se a andar.', onde: loja('cantina') },
    { t: 'Comer à mesa', d: 'Casas de funje, frango, café e bar. Escolhes na ementa.', onde: loja('comida') },
    { t: 'Tratar as feridas', d: 'Na farmácia. Também vendem pensos e medem a tensão.', onde: loja('farmacia') },
    { t: 'Arranjar o cabelo', d: 'Salão, barbearia e tranças.', onde: loja('salao') },
    { t: 'Comprar roupa', d: 'Vês cada peça em ti antes de pagar.', onde: loja('roupa') },
    { t: 'Tratar do carro', d: 'Deixa-o à porta da oficina e entra: lavagem, pneus, pintura e nitro.', onde: loja('oficina') },
    { t: 'Guardar kumbu no banco', d: 'Rende um pouco por dia e ninguém to rouba. Das 8h às 16h.', onde: loja('banco'), valor: (g, n) => (n.m.portas.S.kz ? fmtKz(n.m.portas.S.kz) : '') },
    { t: 'Assaltar o Banco da Baía', d: 'Na sede da Marginal, das 8h às 16h. Leva uma arma de fogo e chega-te ao balcão.', onde: () => ({ x: -323, z: 177.7 }), valor: (g, n) => (n.m.portas.S.fechado ? 'Reabre amanhã' : g.stats.bancos ? `${g.stats.bancos}×` : '') },
    { t: 'Treinar no ginásio', d: 'Pesos e saco. Quem treina corre durante mais tempo.', onde: loja('ginasio'), valor: (g, n) => (n.m.portas.S.folego ? `Forma: ${n.m.portas.S.folego.toFixed(1).replace('.', ',').replace(',0', '')} em 10` : '') },
    { t: 'Ver uma fita no cinema', d: 'Três filmes curtos, da uma da tarde à uma da manhã.', onde: loja('cinema') },
    { t: 'Ler os livros da livraria', d: 'Doze livrinhos sobre Angola. Há prémio para quem os ler todos.', onde: loja('livros'), valor: (g, n) => `${n.m.portas.S.lidos.size} de 12`, ok: (g, n) => n.m.portas.S.lidos.size >= 12 },
    { t: 'Dormir no hotel', d: 'A noite toda ou só uma sesta. Aberto a qualquer hora.', onde: loja('hotel') },
    { t: 'Capas, discos e retratos', d: 'Telemóvel com outra cara, música à escolha e fotografias de estúdio.', onde: loja('telefones', 'discos', 'fotos') },
  ] },
  { g: 'Hipermercados e lojas', d: 'Compras para casa, móveis, flores, brinquedos', quando: g => !!g.city.hiper, L: [
    { t: `${HIPER.kilamba}, no Kilamba`, d: 'Leva um carrinho, enche-o e paga na caixa. Das 7h às 23h.', onde: hiper('hiperk') },
    { t: `${HIPER.novavida}, na Nova Vida`, d: 'Fresco, talho, frios e electrodomésticos. Das 8h às 23h.', onde: hiper('hiperv') },
    { t: 'Encher a despensa', d: 'Compra comida, arruma-a na cozinha de casa e cozinha sem pagar.', onde: loja('mercearia', 'talho', 'peixaria'), valor: (g, n) => { const C = n.m.casas, c = C?.minhas.length && C.c[C.morada], k = c ? doses(c) : 0; return k ? `Em casa: ${k} ${k === 1 ? 'dose' : 'doses'}` : ''; } },
    { t: 'Material de construção', d: 'Ferragem Bom Alicerce: cimento, zinco e tinta para a tua obra.', onde: loja('ferragem') },
    { t: 'Mobilar a casa', d: 'Loja de móveis ou balcão do hipermercado. Entregam e montam.', onde: loja('moveis') },
    { t: 'Flores e brinquedos', d: 'Um ramo para quem gostas, um carrinho ou uma boneca para os miúdos.', onde: loja('flores', 'brinquedos') },
    { t: 'Galeria da Nova Vida', d: 'Lojas umas ao lado das outras, por baixo da pala.', onde: () => ({ x: 1045, z: 613 }) },
  ] },
  { g: 'Papéis, casa e compras', d: 'Carta de condução, cubico, carro e oficina', L: [
    { t: 'Tirar a carta de condução', d: 'Sem carta, cada operação stop é uma conversa. A escola é na Mutamba.', onde: marca('escola-conducao'), ok: (g, n) => !!n.m.lei?.carta },
    { t: 'Arranjar um cubico', d: 'Quatro casas livres: no mapa são chaves verdes. O preço regateia-se.', onde: marca('casa:'), ok: (g, n) => !!n.m.casas?.minhas.length },
    { t: 'Construir a tua casa', d: 'Compra um terreno e levanta-a em cinco fases: com as tuas mãos, com pedreiros ou com a malta.', onde: marca('lote:'), ok: (g, n) => !!n.m.lote?.pronta, valor: (g, n) => { const S = n.m.lote?.S; return S && !n.m.lote.pronta ? `Fase ${Math.min(5, S.f + 1)} de 5` : ''; } },
    { t: 'Comprar um carro', d: 'Stand Mô Kota, ao lado da Mutamba.', onde: marca('stand'), ok: (g, n) => (g.stats.stands || 0) > 0 },
    { t: 'Oficina do Tio Beto', d: 'Arranjos, pintura, afinação, nitro e blindagem.', onde: P('oficina') },
    { t: 'Mercado das Ingombotas', d: 'Fruta, peixe, panos e muita conversa.', onde: P('mercado') },
  ] },
  { g: 'Armas', d: 'Caixas escondidas, loja, Faísca e coletes', quando: g => !!g.n.m.armas?.caixas, L: [
    { t: 'Caixas de armas', d: 'Há uma em cada zona, escondida num beco. É de graça e volta a encher num quarto de hora.', onde: marca('caixa:'), valor: (g, n) => `${n.m.armas.caixas.tem.size} de ${n.m.armas.caixas.total}`, ok: (g, n) => n.m.armas.caixas.tem.size >= n.m.armas.caixas.total },
    { t: 'Casa Savana', d: 'Licença, armas, munição e coletes. O exame pede sete alvos em dez.', onde: marca('savana'), ok: (g, n) => !!n.m.armas?.lic },
    { t: 'Faísca, no Sambizanga', d: 'Vende de tudo sem licença, mas mais caro.', onde: marca('faisca') },
  ] },
  { g: 'Terra, mar e ar', d: 'Bola, corridas, barcos, voo e mergulho', L: [
    { t: 'Entrar na pelada', d: 'Jogo no campo de terra, ao pé do Sambizanga.', onde: P('sambizanga') },
    { t: 'Liga das Ruas', d: 'Oito circuitos nas ruas e o autódromo, de kart, monolugar ou carro. Quem não tem leva um emprestado.', onde: g => g.n.m.corridas?.perto(), valor: (g, n) => n.m.corridas && `${n.m.corridas.coroas()} de ${n.m.corridas.PISTAS.length} Coroas`, ok: (g, n) => (n.m.corridas?.coroas() || 0) >= n.m.corridas?.PISTAS.length },
    { t: 'Autódromo da Banda', d: 'Pista própria ao lado do 11 de Novembro, para carros e motas. Podes dar voltas livres ou correr na Liga.', onde: g => g.n.m.autodromo?.entrada, valor: (g, n) => n.m.autodromo?.melhorTxt || '', ok: (g, n) => !!n.m.autodromo?.melhorTxt },
    { t: 'Noite das Máquinas', d: 'No autódromo, das 19h30 às 23h30: carros bonitos, arranques a dois e prémio para o teu.', onde: () => ({ x: 1514, z: 492 }), valor: (g, n) => (n.m.autodromo?.N.w ? `${n.m.autodromo.N.w} ${n.m.autodromo.N.w > 1 ? 'arranques ganhos' : 'arranque ganho'}` : ''), ok: (g, n) => n.m.autodromo?.N.w > 0 },
    { t: 'Futebol e Taça dos Bairros', d: 'Sete campos com árbitro, faltas e penáltis: jogo amigável, ou a Taça em três jogos.', onde: g => g.n.m.futebol?.perto(), valor: (g, n) => n.m.futebol?.tacas ? `${n.m.futebol.tacas} ${n.m.futebol.tacas === 1 ? 'Taça' : 'Taças'}` : n.m.futebol?.vitorias ? `${n.m.futebol.vitorias} ${n.m.futebol.vitorias === 1 ? 'vitória' : 'vitórias'}` : '', ok: (g, n) => (n.m.futebol?.tacas || 0) > 0 },
    { t: 'Andar de comboio', d: 'Do Bungo a Viana, pela borda do porto, com paragem na Textang e na Filda. O bilhete custa 100 Kz.', onde: g => g.n.m.comboio?.perto(), valor: g => g.stats.comboio ? `${g.stats.comboio} ${g.stats.comboio === 1 ? 'viagem' : 'viagens'}` : '', ok: g => g.stats.comboio > 0 },
    { t: 'Sítios com história', d: 'O forte da Barra, o Museu da Escravatura e o memorial de Kifangondo. Lê a placa de cada um.', onde: g => g.n.m.patrimonio?.perto(), valor: g => { const m = g.n.m.patrimonio; return m ? `${m.vistos} de ${m.total}` : ''; }, ok: g => { const m = g.n.m.patrimonio; return !!m && m.vistos >= m.total; } },
    { t: 'Entrar nos prédios', d: 'Átrio, elevador, escadas e vizinhos. Bate às portas ou sobe até ao terraço.', onde: g => g.n.m.predios?.perto(), valor: g => g.stats.predios ? `${g.stats.predios} ${g.stats.predios === 1 ? 'visita' : 'visitas'}` : '', ok: g => g.stats.predios > 0 },
    { t: 'Surf na Ilha', d: 'Rema até ao pico, apanha a onda e faz batidas, tubos e aéreos. Contam as duas melhores de três.', onde: g => g.n.m.surf?.perto(), valor: (g, n) => n.m.surf?.melhor ? `Melhor onda ${n.m.surf.melhor.toFixed(1).replace('.', ',')}` : '', ok: (g, n) => (n.m.surf?.prova || []).some(p => p >= 8) },
    { t: 'Voltas de mota e de bicicleta', d: 'Volta da Onça e Volta da Kinga. Pedem-se nas praças de motas.', onde: marca('tr:praca') },
    { t: 'Regata da Baía', d: 'Duas voltas às boias contra três pescadores. Pede-se nos pontões.', onde: marca('tr:cais') },
    { t: 'Aprender a voar', d: 'A primeira aula é oferta. Depois há argolas e saltos de pára-quedas.', onde: marca('tr:voos') },
    { t: 'Ir ao Mussulo de catamarã', d: 'O Luar da Baía sai do pontão da Mabunda.', onde: () => ({ x: 292, z: 1042 }) },
    { t: 'Mergulhar', d: 'Bolhas à superfície: há qualquer coisa no fundo.', valor: (g, n) => n.m.mar && `${n.m.mar.tem?.size || 0} de 10`, ok: (g, n) => (n.m.mar?.tem?.size || 0) >= 10 },
  ] },
  { g: 'Noite, dança e sabores', d: 'Discoteca, rodas de dança, bar e pratos', quando: g => !!g.n.m.noite?.mesa, L: [
    { t: 'Dançar no Clube Maresia', d: 'Na Ilha, das 20h às 5h. De chinelos não se entra.', onde: g => g.city.discotecas?.[0]?.frente, valor: (g, n) => `Nível ${n.m.noite.nivel} de dança` },
    { t: 'Entrar numa roda de rua', d: 'Junto às colunas das festas. Quem está de braços cruzados aceita apostas.', onde: festa },
    { t: 'Ganhar a Coroa da Pista', d: 'Cinco rivais. O último só aparece no Clube Maresia.', onde: (g, n) => (n.m.noite.batalha.vez >= 4 ? g.city.discotecas?.[0]?.frente : festa(g)), valor: (g, n) => `${n.m.noite.batalha.vez} de 5`, ok: (g, n) => n.m.noite.batalha.vez >= 5 },
    { t: 'Bar Mô Kamba', d: 'Na areia da Ilha, das 11h às 3h: petiscos, sumos e semba.', onde: g => g.city.bares?.[0] },
    { t: 'Provar os 24 pratos', d: 'Roulottes, magoga, mufete e churrasco. A ementa muda com a hora.', onde: comida, valor: (g, n) => `${Object.keys(n.m.noite.mesa.prov).length} de 24`, ok: (g, n) => Object.keys(n.m.noite.mesa.prov).length >= 24 },
  ] },
  { g: 'A cidade decide', d: 'Registo, voto, campanha e debates', quando: g => !!g.n.m.civica?.ass, L: [
    { t: 'Registar-te para votar', d: 'Das 7h às 18h, numa das cinco assembleias (✓ azul no mapa).', onde: (g, n) => { const q = g.city.voto?.[n.m.civica.perto()]; return q && { x: q.x, z: q.z }; }, ok: (g, n) => !!n.m.civica.reg },
    { t: 'Votar ao domingo', d: 'Das 7h às 18h, na assembleia onde te registaste.', onde: (g, n) => { const C = n.m.civica, q = g.city.voto?.[C.reg ? C.reg.m : C.perto()]; return q && { x: q.x, z: q.z }; }, valor: (g, n) => (n.m.civica.votos ? `Votos: ${n.m.civica.votos}` : ''), ok: (g, n) => n.m.civica.votou },
    { t: 'Ajudar numa campanha', d: 'Cartazes, panfletos ou carro de som, de segunda a sexta.', onde: marca('banca:') },
    { t: 'Ouvir e perguntar', d: 'Comícios às 16h, de segunda a quinta. Debate à sexta, às 17h.', onde: (g, n) => marca('comicio:')(g) || P('independencia')() },
  ] },
  { g: 'Quem te acompanha', d: 'O teu cão e a vizinhança', L: [
    { t: 'Ter um cão', d: 'Faz festas a um vira-lata e ele passa a ser teu.', ok: g => !!g.vida?.caes?.meu },
    { t: 'Conhecer a vizinhança', d: 'As pessoas lembram-se de como as tratas.' },
  ] },
  { g: 'Passear', d: 'Os sítios de Luanda que vale a pena ver', L: [
    { t: 'Ir de táxi a ver a cidade', d: 'Pede um carro no telemóvel ou chama um táxi na rua.', onde: paragem, ok: g => !!g.stats.tut?.taxi },
    { t: 'Fortaleza de São Miguel', d: 'No morro entre a Baixa e a Ilha. É a melhor vista da cidade.', onde: P('fortaleza') },
    { t: 'Ilha do Cabo', d: 'Uns sete quilómetros de areia, com a baía de um lado e o mar do outro.', onde: P('ilha') },
    { t: 'Marginal', d: 'Passeio largo e palmeiras à beira da baía.', onde: P('marginal') },
    { t: 'Estação do Bungo', d: 'Daqui sai o comboio para Viana.', onde: P('bungo') },
    { t: 'Sambizanga', d: 'Terra de bola, música e Carnaval, por cima do porto.', onde: P('sambizanga') },
    { t: 'Hoji-ya-Henda', d: 'Armazéns, lojas e a rua com mais buzina do mapa.', onde: P('hoji') },
    { t: 'Kilamba', d: 'Cidade nova em grelha. Cada quarteirão tem as suas cores.', onde: P('kilamba') },
    { t: 'Zango', d: 'Casas por acabar: cada família pinta à sua maneira.', onde: P('zango') },
    { t: 'Miradouro da Lua', d: 'Agulhas de terra vermelha e o mar ao fundo.', onde: P('miradouro') },
    { t: 'Artesanato do Benfica', d: 'Esculturas, panos, máscaras e sandálias.', onde: P('benfica') },
  ] },
];

// O próximo passo, conforme o que já foi feito
export function proximo(g) {
  const n = g.n, M = g.missions, h = n.m.missoes, L = []; const cap = M.capitulo; if (cap && !M.run) L.push({ t: cap.t, d: `${M.rotulo()}.`, onde: () => ({ x: cap.at[0], z: cap.at[1] }) });
  for (const { q } of h?.disp || []) { const s = h.onde(q); L.push({ t: q.t, d: `Falar com ${q.quem} · ${h.zonaDe(q)}`, onde: () => ({ x: s.x, z: s.z }) }); }
  return L.slice(0, 5);
}
