// Lista dos módulos do jogo: cada nome é um ficheiro js/mod/<nome>.js com uma classe por omissão e, se precisar
// de erguer coisas na cidade, uma função constroi(cidade). A ordem é a ordem de actualização.
export const NOMES = [
  'guia',
  'combate', // Lutas: socos, pontapés, guarda, esquiva, agarrar e soltar-se
  'armas', // Armas e objectos na mão: roda, apontar, disparar, arremessar
  'frota', // Variedade do trânsito e serviços com carros
  'transportes', // Motas, bicicletas, barcos, helicóptero e avião espalhados pela cidade
  'musica', // Rádio, músicas por género, ficheiros do jogador e colunas de som na rua
  'perfil', // Quem és: nome, aspecto, roupa e estatísticas
  'telemovel', // Telemóvel com aplicações
  'papo', // Conversa e interacções entre jogadores
  'casas', // Casas onde se entra, casas do jogador e visitas
  'gente', // Conversas, ofícios e pequenos favores das pessoas da rua
  'missoes', // Histórias da cidade: linhas de missões com gente que as dá na rua, escolhas e jornal
  // Os módulos novos entram sempre no fim: cada um ergue as suas coisas com o seu próprio sorteio
  'lei', // Micha, operações stop, carta, viaturas apreendidas e a cela
  'rua', // Carros que param por ti, «gatuno!» e discussões depois das pancadas
  'cao', // Ordens, defesa e truques do cão que anda contigo
  'mar', // Nadar cansa, mergulhar gasta o ar, e há coisas no fundo
  'stand', // Stand Mô Kota: comprar, trocar, encomendar de navio e receber o carro
  'noite', // Clube Maresia, rodas e batalhas de kuduro, balcões, pratos e petiscos
  'civica', // Registo, campanha, voto ao domingo, contagem e o que muda conforme quem ganha
  'apagao', // Cortes de luz à noite: ruas às escuras, geradores, e a luz a voltar casa a casa; os sítios da história nova
  'fogo', // Os jogadores podem magoar-se uns aos outros, se os dois quiserem
  'desafio', // Corridas, luta amigável, piões, saltos e dança entre dois jogadores, com ou sem aposta
  'lojas', // Cantinas e mini-mercados: tirar da prateleira, pagar ao balcão, sair sem pagar ou assaltar a caixa
  'estragos', // O que se parte com pancadas, tiros e explosões: árvores e palmeiras que tombam
  'opiniao', // Opiniões de quem joga e ideias a votos
  'capota', // Descapotáveis: abrir e fechar a capota, e quem a fecha quando chove
  'taxi', // Táxis de aplicativo, táxi da rua e candongueiro: chamar, ir lá dentro até ao destino e pagar
  'boleias', // Dar boleia: quem pede na berma, quem aceita lugar, a conversa pelo caminho
  'entrada', // O menu inicial: jogar online de um toque, o link para os amigos e as salas
  'presentes', // Quem está na cidade: o quadro do canto e a lista inteira
  'eventos', // O que está a acontecer, à mesma hora para toda a gente: caça ao kumbu, ganhos a dobrar, festas e faltas de luz
  'correio', // Recados, prendas e respostas de quem gere o jogo
  'portas', // Entrar nas casas e em todas as lojas com letreiro: portas abertas, bater à porta, quem atende e as salas
  'amores', // Quem se vai conhecendo: gostos, números trocados, encontros e namoro
  'familia', // Pedir a mão, viver juntos, ter filhos: a vida em casa
  'caminho', 'sentar', // O guia: missões, casa, trabalho, amor e pais, com o passo seguinte de cada um
  'lembretes', // As dicas de comandos, de tempos a tempos, e a tecla das setas
  'conta', // A conta de quem joga: criar, entrar, recuperar a senha e escolher entre dois jogos
  'objectos', // Pegar em caixotes, cadeiras, bolas e outras coisas da rua: levar, pousar e atirar
  'nivel', // Níveis: o que já se fez conta, e o kumbu de cada pessoa à vista
  'fama', // O que a banda sabe de ti: respeito, suspeita e contactos
  'trilhos', // Os três caminhos de cada capítulo: escolher, mudar a meio, guardar a etapa
  'historia', // «Formar família», a história principal: toma nota dos capítulos e passa ao seguinte
  'quintal', // O quintal do Sô Adão ao pé de cada banda: três quartos, muro por acabar e mesa de dominó
  'contrabando', // Carga sem papéis: o Kota Fardo, ao pé do porto, a mala do carro e a entrega do outro lado da cidade
  'bens', // O que se tira ou se recebe de quem tem muito: usar, vender, devolver, entregar
  'ricos', // Sete pessoas ricas com seguranças, carro e rotina, que se podem conhecer ou assaltar
  'hiper', // Os dois hipermercados: parque, corredores, carrinho que se empurra, caixas e despensa de casa
  'comercio', // As lojas novas dos bairros: portas, letreiros e toldos nas paredes livres
  'lote', // Construir a própria casa: terrenos à venda, a obra em cinco fases e os pedreiros
  'emprego', // Trabalho com turno e salário: hipermercados, obra e entregas de mota
  'juntos', // A rua de todos: quem está perto uns dos outros vê os mesmos carros e a mesma gente
  'corridas', // A Liga das Ruas: circuitos com arco, rivais, eliminação e contra-relógio
  'ofensiva', // A roleta do dia e os dias seguidos
  'roubos', // As ferramentas dos assaltos: gazua, pé-de-cabra, berbequim e carga; lojas fechadas à noite
  'mochila', // A mochila aberta: o que se leva, à vista, e a mão que o vai buscar
  'hoje', // O teu dia: três tarefas, o cromo escondido e o bairro que paga mais
  'futebol', // Futebol a sério: sete campos, jogo amigável e a Taça dos Bairros
  'bots', // Os quatro jogadores comandados pelo jogo, nas cidades abertas
  'surf', // A escola de surf na Ilha, as ondas e os prémios
  'predios', // As entradas dos prédios de apartamentos: átrio, elevador, corredores e terraço
  'comboio', // A linha do Bungo a Viana e os dois comboios que lá andam
  'patrimonio', // Sítios com história: forte da Barra, Museu da Escravatura, memorial de Kifangondo e o Ilhéu dos Pássaros
  'autodromo', // O Autódromo da Banda, ao lado do Estádio 11 de Novembro: voltas livres e o recorde de cada um
];
// O sorteio com que cada módulo ergue as suas coisas é sempre o mesmo, mesmo que outro módulo saia da lista
export const SEMENTE = { armas: 0, musica: 1, casas: 2, gente: 3, missoes: 5, lei: 6, stand: 7, civica: 8, lojas: 9 };
// ?mods=a,b carrega só esses; ?mods=nenhum não carrega nenhum
export async function carregaModulos() {
  const q = new URLSearchParams(location.search).get('mods'), L = q === null ? NOMES : q.split(',').filter(n => /^[a-z0-9]+$/.test(n) && n !== 'nenhum');
  return Promise.all(L.map(async nome => { try { const m = await import(`./mod/${nome}.js`); return { nome, C: m.default, constroi: m.constroi, semente: SEMENTE[nome] }; } catch (e) { console.error('módulo ' + nome, e); return { nome }; } }));
}
