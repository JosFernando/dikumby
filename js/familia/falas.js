// O que se diz em família: o pedido, a casa a dois, os filhos, a escola e as visitas.
// {mulher|homem} muda com quem ouve (quem joga), [mulher|homem] com quem fala, <mulher|homem> com a pessoa de quem se fala, e <nome> é o nome dela.
// {os}, {dois} e {juntos} dizem-se do par: no feminino se forem duas mulheres.
// Balões até 45 letras, escolhas até 40. Uma escolha é [o que se diz, quanto ajuda (de −1 a 1), o que se ouve de volta].

// ---------- Pedir a mão ----------
export const PEDE = {
  diz: ['Quero pedir a tua mão', 'E se casássemos à moda da banda?'],
  cedo: ['Gosto que penses nisso. Mas temos saído pouco, não achas?', 'Primeiro leva-me a passear outra vez. Depois falamos.'],
  estou: ['Estou! Que voz é essa? Passa-se alguma coisa?', 'Olha quem é! Diz lá.'], voz: ['Ai, és {uma querida|um querido}. Liga sempre!', 'Também gosto da tua. Até logo!'],
  sim: ['A sério?! Então faz-se como deve ser: com a minha família à mesa.', 'Ai, o meu coração! Mas olha que é preciso falar com o meu tio.'],
  lista: ['O costume pede quatro coisas: a carta, um pano para a minha mãe, três gasosas e o envelope.', 'O meu tio já tem a lista feita: carta, pano, três gasosas e envelope.'],
  onde: ['Recebem das oito da manhã às nove e meia da noite. Vou lá estar.', 'Vai de dia, que à noite a minha mãe já dorme. Espero-te lá.'],
  falta: ['Ainda falta {falta}. Vê a lista na aplicação Família.', 'Falta {falta}. Sem isso o meu tio nem abre a boca!'],
  tudo: ['Já tens tudo! Vai lá a casa, que eles estão à espera.', 'Está tudo? Então respira fundo e bate à porta.'],
};
// A carta escreve-se na loja: uma abertura e uma promessa. O tio lê-a em voz alta
export const ABRE = [
  ['Com respeito', 'À digna família: com todo o respeito, venho pedir a mão <da|do> <nome>.', ['Bem escrito. Vê-se que há educação.', 'Letra direita e palavra direita. Gosto.']],
  ['Com o coração', 'À família <da|do> <nome>: desde que <a|o> conheço, os meus dias têm mais luz.', ['Ai, já me puseste a chorar.', 'Lê isso outra vez, mano. Devagar.']],
  ['Com graça', 'À família <da|do> <nome>: prometo comer tudo o que me puserem no prato!', ['Come tudo? Então vamos dar-nos bem!', 'Ah! Ah! Pelo menos avisa.']],
];
export const PROMETE = [
  ['Trabalhar', 'Prometo trabalhar e nunca deixar faltar o pão.', 'Pão não falta a quem se levanta cedo.'],
  ['Ouvir', 'Prometo ouvir primeiro e falar depois.', 'Isso é mais difícil do que parece. Boa sorte!'],
  ['Cuidar', 'Prometo cuidar <dela|dele> na saúde, na doença e na falta de luz.', 'Na falta de luz! Essa é nova. E é verdade.'],
];
export const LOJA = { ola: ['É para um pedido? Aqui trata-se de tudo.', 'Cheira-me a casamento! O que é que falta?'], mais: ['Mais alguma coisa da lista?', 'Está quase. O que falta?'], carta: ['Uma carta de pedido? Que bonito! Como é que começa?', 'E o que é que prometes?', 'Está pronta, com envelope e tudo. Felicidades!'], pano: ['É para a mãe? Então leva o melhor da casa.', 'Pano de pedido escolhe-se com calma. Este é o tal.'] };
export const PORTA = {
  missao: ['Vejo que estás a meio de um serviço. Acaba isso e volta, com calma.'],
  vim: 'Vim fazer o pedido', falo: 'Vim falar do pedido', entra: ['Então entra! Já estávamos à tua espera.', 'Entra, entra. Está tudo à mesa.'],
  falta: ['Ainda falta {falta}. O costume é o costume.', 'Com {falta} por trazer, o mais velho não começa.'], tarde: ['A esta hora não se faz pedido. Vem de dia.'],
  sogros: ['{Minha filha|Meu filho}! Entra, a casa é tua.', '{nome}! Já almoçaste?', 'Estava a falar de ti. Bem, claro!'], primeira: ['Ah, és tu! <nome> não fala de outra coisa.', 'Então é esta a cara! Chega à luz.'],
};
// À mesa com a família. quem: 'tio' ou 'mae'
export const CERIMONIA = {
  ola: ['tio', 'Senta-te. Nesta casa fala-se de frente. Ao que vens?', [
    ['Venho pedir a mão <da|do> <nome>.', 1, 'Gosto de quem vai direito ao assunto.'], ['Cheirou-me a funge lá da rua…', 0.3, 'Ah! O funge fica para o fim. E a carta?'], ['Estou com as pernas a tremer, tio.', 0.8, 'Também tremi. E já lá vão trinta anos.']]],
  carta: 'Então dá cá a carta, que eu leio. Silêncio, que isto é sério!',
  pano: ['Que pano! Este vai já para a costureira.', 'Vira, vira… É do bom. Tens olho para isto!', 'Olha o brilho! A vizinha vai morrer de inveja.'],
  gasosa: 'Três gasosas. Uma para mim, uma para mim… e outra para a família.',
  conta: ['tio', 'Agora o envelope. Quatro… quatro e quinhentos… Falta uma nota!', [
    ['Conte outra vez, tio, com calma.', 0.8, 'Olha, estava colada! Cinco mil certos.'], ['Essa ficou no táxi!', 1, 'Ah! Ah! Afinal estava colada. Está certo.'], ['Caiu na panela da moamba?', 0.6, 'Seria a mais cara da banda! Estava colada.']]],
  fim: ['Então está dito! Bem-{vinda|vindo} à família!', 'Palavra dada. A partir de hoje és da casa!'], mae: ['Já tenho mais {uma filha|um filho}!', 'Dá cá um candando, {filha|filho}!'],
  pergunta: ['<nome>, a palavra é tua. Queres?', 'Eu já perguntei muito. <nome>, diz tu.'], quero: ['Quero. Já queria no primeiro dia.', 'Quero, sim. E ainda bem que vieste.'], custou: ['Quero. Mas ainda tens de aprender umas coisas!'],
};
export const QUESTOES = [
  { id: 'casa', quem: 'mae', t: 'E onde é que vão morar?', R: [['{casa}', 1, 'Assim uma mãe dorme descansada.'], ['Aqui, com a mamã!', 0, 'Aqui?! Já fazemos fila para o banho!'], ['Onde <ela|ele> quiser.', 0.6, 'Boa resposta. Mas a renda quem paga?']] },
  { id: 'funge', quem: 'mae', t: 'Quem é que vai cozinhar lá em casa?', R: [['Quem chegar primeiro.', 1, 'Assim é que é. Panela não tem dono.'], ['Eu mexo o funge!', 0.9, 'Mexes? Um dia provo para acreditar.'], ['<nome>, claro.', -0.7, 'Claro? <nome> não é cozinha. Pensa nisso.']] },
  { id: 'maka', quem: 'tio', t: 'E quando houver maka entre {os} {dois}?', R: [['Conversamos até passar.', 1, 'Isso. Maka que dorme acorda maior.'], ['Peço conselho ao tio.', 0.8, 'A porta está aberta. Traz gasosa.'], ['Vou dar uma volta.', -0.3, 'Dá a volta, mas volta.']] },
  { id: 'bumba', quem: 'tio', t: 'E a bumba, como vai?', R: [['Faço de tudo um pouco. Não paro.', 1, 'Quem não pára, chega.'], ['Estou a começar devagar.', 0.6, 'Devagar, mas todos os dias.'], ['Tenho sorte ao jogo!', -0.6, 'Sorte é peixe. Um dia há, outro não há.']] },
  { id: 'visita', quem: 'mae', t: 'Depois não desaparecem, pois não?', R: [['Domingo é dia de vir cá.', 1, 'Vou já pôr mais água no feijão.'], ['Só se houver moamba.', 0.7, 'Há sempre. Eu é que escondo.'], ['Logo se vê.', -0.4, 'Logo se vê… Eu é que vejo!']] },
  { id: 'feitio', quem: 'tio', t: '<nome> acorda com mau feitio. Já sabias?', R: [['Levo-lhe um chá e espero.', 1, 'Já percebeste tudo. Tens futuro.'], ['Eu também acordo assim!', 0.7, 'Então boa sorte aos vizinhos.'], ['Não sabia! Ainda vou a tempo?', 0.1, 'Ah! Ah! Agora já provaste a gasosa.']] },
];

// ---------- Juntar os trapos ----------
export const JUNTOS = {
  diz: 'Vamos viver juntos?', malas: ['Vou buscar as malas. Espera-me em casa!', 'Dá-me só tempo de arrumar a mala!'], sem: ['Agora falta o cubico. Eu ajudo na renda!', 'Só falta um tecto. No Rangel há um quarto barato.'],
  chaves: ['Já temos chaves?! Vou buscar as malas!', 'Casa! Não acredito! Estou a caminho com a mala.'], volta: ['Outra casa? Leva as panelas, que eu levo o resto.', 'Já me tinha habituado à outra. Bora, estou a caminho.'],
  chega: ['Então é aqui… A nossa casa.', 'É pequena, mas é nossa. Onde ponho a mala?'], R: [['Entra com o pé direito!', 1, 'Já entrei com os dois!'], ['Falta tudo, menos nós.', 1, 'O resto vem devagar.'], ['O lado da janela é teu.', 0.8, 'Já estás a ganhar pontos.']],
  semCasa: ['Fiquei sem casa! Estou na minha mãe até arranjares outra.', 'Então entregaste as chaves e não dizias nada? Estou na minha mãe.'],
};

// ---------- Em casa ----------
export const OLA = {
  manha: ['Bom dia. Há chá ao lume.', 'Dormiste bem? Ressonaste um bocado.', 'Hoje acordaste {bonita|bonito}.', 'O galo já cantou três vezes.'], tarde: ['Chegaste! Estava a pensar em ti.', 'Fecha a porta, que entra calor.', 'Tira os sapatos, que varri agora.', 'Como está a rua?'],
  noite: ['Ainda bem que vieste. Senta um bocado.', 'Já ia ligar-te.', 'Ouve: até os grilos se calaram.', 'Hoje ninguém nos tira de casa.'], triste: ['Ah. Vieste.', 'Esta casa anda muito calada.', 'Ainda sabes o caminho, afinal.'], feliz: ['Olha só quem ilumina a casa!', 'Contigo cá até a luz fica.', 'Vem cá, dá um candando!'],
};
// Como foi o dia: [conta, escolhas]
export const DIA = [
  ['Falhou a luz a meio da bumba. Fiz tudo à mão.', [['E ficou bem feito?', 1, 'Melhor que à máquina!'], ['Amanhã levas uma lanterna.', 0.7, 'Leva antes um gerador!'], ['Isso não custa nada.', -0.5, 'Para ti, que estavas à sombra.']]],
  ['No táxi vim ao lado de uma galinha. Viva!', [['E pagou lugar?', 1, 'Pagou! E ia mais calma que o cobrador.'], ['Era para o nosso jantar?', 0.7, 'Olhou-me nos olhos. Não consegui.'], ['Não ligo a galinhas.', -0.3, 'Então nem te conto o fim.']]],
  ['Elogiaram-me à frente de toda a gente!', [['Mereces! Vamos festejar?', 1, 'Bora! Mas pagas tu.'], ['Já não era sem tempo.', 0.8, 'Foi o que eu disse. Baixinho.'], ['E o aumento?', 0.2, 'Perguntei. Acabou logo a reunião.']]],
  ['Procurei a chave uma hora. Estava na minha mão.', [['Acontece aos sábios.', 1, 'Vou escrever isso na parede.'], ['Ontem fui eu, com os óculos.', 0.7, 'Tu nem usas óculos!'], ['Que distracção…', -0.4, 'Olha quem fala!']]],
  ['A vizinha voltou a perguntar quando é a festa.', [['Diz que é todos os dias.', 1, 'E ela traz logo a cadeira!'], ['Fazemos uma no sábado.', 0.8, 'Então compra já o gelo.'], ['Que se meta na vida dela.', -0.2, 'Coitada, ela traz sempre bolo.']]],
  ['Regateei uma manga e saí de lá com três.', [['Partilhas comigo?', 0.9, 'Já comi duas. Guardei-te a melhor.'], ['Ensina-me esse truque!', 1, 'É elogiar o pano da zungueira.'], ['Pagaste demais.', -0.6, 'Paguei a conversa, que valeu mais.']]],
  ['O cobrador pôs a nossa música no táxi.', [['E cantaste?', 1, 'O táxi todo cantou!'], ['Temos uma música?', -0.5, 'Vais dormir a pensar nisso.'], ['Põe-na agora.', 0.9, 'Então dá cá a mão.']]],
  ['Hoje custou. Só queria chegar a casa.', [['Senta-te. Eu faço o chá.', 1, 'Era mesmo disto que eu precisava.'], ['Conta-me tudo.', 0.9, 'Já passou. Contigo passa depressa.'], ['Amanhã passa.', 0, 'Passa. Mas hoje ainda dói.']]],
  ['A minha mãe ligou três vezes. Era por causa do sal.', [['Tem saudades tuas.', 1, 'Tem. Domingo vamos lá.'], ['E qual é a maka do sal?', 0.7, 'Diz que o meu é pouco. Sempre!'], ['Não atendas à terceira.', -0.6, 'À terceira é quando ela chora!']]],
  ['Vi um barco a sair da baía. Fiquei a olhar.', [['Um dia vamos {juntos}.', 1, 'Então começa a juntar kumbu.'], ['Para onde ia?', 0.6, 'Para longe. Mas voltei para casa.'], ['Barco enjoa.', -0.3, 'Tu enjoas até no elevador.']]],
  ['O elevador parou comigo e com o meu chefe.', [['E de que falaram?', 1, 'De futebol. Quarenta minutos!'], ['Coitado do chefe!', 0.7, 'Ah! Ah! Foi o que ele disse.'], ['Vai pela escada.', 0, 'São nove andares…']]],
  ['Ensinei uma receita à colega. Pôs açúcar no feijão!', [['Perdoa-se tudo menos isso.', 1, 'Já lhe tirei a colher.'], ['Se calhar até fica bom.', 0.3, 'Vais tu provar, então.'], ['E tu, puseste sal?', 0.6, 'Pouco. Não contes à minha mãe.']]],
  ['Ofereceram-me um lugar melhor, mas é mais longe.', [['O que é que te apetece?', 1, '[Obrigada|Obrigado] por perguntares primeiro.'], ['Eu vou-te buscar.', 0.9, 'Todos os dias? Vou guardar essa.'], ['É mais kumbu, aceita.', 0.1, 'Kumbu não me faz companhia no táxi.']]],
  ['Encontrei a tua primeira mensagem no telemóvel.', [['E o que dizia?', 0.6, 'Nada de jeito. Mas guardei-a.'], ['Demorei uma hora a escrevê-la.', 1, 'Nota-se. Tinha três erros!'], ['Apaga isso!', -0.2, 'Nunca. É prova.']]],
];
export const TCHAU = ['Não demores.', 'Traz pão, se te lembrares.', 'Até já. Vou ficar com o sofá todo!', 'Vai e volta {inteira|inteiro}.', 'Leva a chave!'];
export const PENSA = ['Estás a pensar em quê?', 'Ficaste sem bateria?', 'Diz. Ou então abraça.', 'Se for para ficar calado, chega-te para cá.'];
export const CANSA = ['Já te contei tudo. Agora conta tu.', 'Hoje já falámos muito. Ficamos só aqui.', 'Deixa-me descansar a língua.'];
export const MESA = {
  chama: ['Senta-te, que já está no prato.', 'Chegas mesmo na hora. À mesa!'], diz: ['Está bom? Pus menos sal.', 'Come devagar, ninguém to tira.', 'Amanhã cozinhas tu!', 'Este prato é da minha avó.', 'Assim é que a casa parece casa.', 'Guardei-te o melhor bocado.'],
  filhos: ['<nome>, os cotovelos!', 'Quem lava a loiça hoje?', '<nome>, come a couve também.', 'Conta lá, <nome>, o que aprendeste hoje?'], fim: ['Barriga cheia, casa contente.', 'Agora a loiça. Um lava, outro seca.'], miudo: ['Está bom! Há mais?', 'A couve olhou para mim.', 'Posso comer com a mão? É funge!', 'Guardei o melhor para o fim.', 'Hoje na escola ninguém sabia o que era um pangolim.', 'Eu já consigo comer sem entornar. Quase.'],
};
export const DANCA = { sim: ['Aqui, entre as cadeiras? Bora!', 'Espera, deixa-me tirar os chinelos.'], fim: ['Ainda te lembras dos passos!', 'Pisaste-me só duas vezes. Recorde!'] };
export const TV = ['Chega-te para lá, que o sofá é para {dois}.', 'Aposto que foi o irmão.', 'Este filme já vimos, não vimos?', 'Baixa um bocado, que o vizinho dorme.', 'Olha a cara daquele! É o teu primo?'];
export const SOLTA = ['Alguém viu o meu carregador?', 'A torneira pinga outra vez.', 'Que calor! Abre essa janela.', 'Amanhã tenho de comprar sabão.', 'Vou só fechar os olhos cinco minutos.', 'Esta parede pede um quadro.', 'Ouves? Está a tocar semba lá em baixo.'];
export const SONO = ['Hum… Que horas são?', 'Apaga a luz e deita-te.', 'Cinco minutos só…'];
export const CAIXA = {
  sub: 'Daqui saem a comida, a água, a luz e a renda.', bom: ['Boa! Assim o mês chega ao fim.', 'Vou guardar o recibo.'], pouco: ['A caixa está quase vazia. Ajudas?', 'Hoje foi arroz com arroz. Pões qualquer coisa?'],
};
export const HUMOR = [[80, 'Casa feliz'], [60, 'Casa em paz'], [40, 'Falta conversa'], [20, 'Casa calada'], [0, 'Casa triste']];
// Uma mensagem por dia, no telemóvel
export const RECADO = {
  bom: ['Deixei comida no forno. É só aquecer.', 'Se vires pão quente, traz dois.', 'A vizinha trouxe bolo. Corre, que eu não prometo nada.', 'Hoje saio cedo. Jantamos {juntos}?', 'Pintaram a porta do lado. A nossa é mais bonita.', 'Lembrei-me de ti na fila da água. É elogio.'],
  longe: ['Ainda moras cá ou só tens a chave?', 'O teu prato está tapado desde ontem.', 'Os vizinhos perguntam por ti. Eu também.'], caixa: ['A caixa está vazia e o gás acabou. Passas por cá?', 'Hoje foi arroz com arroz. Precisamos de encher a caixa.'], filhos: ['<nome> perguntou por ti três vezes.', '<nome> fez um desenho teu. Tens o nariz enorme.', '<nome> só dorme se fores tu a contar a história.'],
  malas: ['Vou uns dias para casa da minha mãe. Preciso de pensar.'], bebe: ['Já escolheste o nome? Eu tenho nove.', 'A minha mãe já fez três pares de meias.', 'A minha mãe mandou o berço. Foi meu!'], visita: ['A minha mãe vem cá hoje. Traz pão!', 'Domingo é dia de mãe. Ela chega às onze.'], papeis: ['Os papéis estão quase. Já varri o quarto duas vezes.', 'Ligaram de lá. Falta só uma assinatura!'],
};
// Quando se vai buscar a pessoa a casa da mãe
export const PAZ = { pede: 'Vim buscar <a|o> <nome>', mae: ['Está lá dentro. Fala com o coração, não com a boca.'], ola: ['Então? Vieste.'], R: [['Fiz mal. A casa sem ti é só paredes.', 1, 'Custou-te dizer isso? Vamos para casa.'], ['Vou estar mais presente.', 0.8, 'Vou cobrar-te todos os dias. Bora.'], ['O gás acabou.', 0.3, 'És impossível! Anda, vamos lá.']] };

// ---------- Filhos ----------
export const FILHO = {
  ideia: ['Estive a pensar… E se fôssemos mais cá em casa?', 'Esta casa pede mais barulho. Que dizes?'], volta: 'Ainda pensas em aumentar a família?', R: { bebe: 'Um bebé? Vamos a isso!', papeis: 'E se adoptássemos?', nao: 'Ainda não. Falamos depois.' },
  bebe: ['Ai, o meu coração! Vou já contar à minha mãe.', 'Bebé! Então o quarto tem de ficar pronto.'], papeis: ['Há tanta criança à espera de um colo. Trato já dos papéis.', 'Sim! Amanhã vou lá pedir a ficha.'], nao: ['Sem pressa. A casa também é boa assim.', 'Está bem. Um dia voltamos a falar.'], cheio: ['Gostava… Mas aqui já não cabe nem uma cadeira. Era preciso outra casa.'],
  hora: ['Está na hora! Vem já para casa!', 'É hoje! Traz o carro, depressa!'], horaEu: ['É hoje! Já chamei o táxi. Vamos os dois!'], vou: 'Vou já!', taxi: 'Vai de táxi, eu vou lá ter', dtaxi: ['Está bem! Mas corre, que isto não espera.'],
  caminho: ['Calma, calma… Mas depressa!', 'Cuidado com os buracos!', 'Respira tu também!', 'Já escolheste o nome?', 'Se for de noite, chama-se Lua!'], bate: ['Ai! Isto não é uma corrida!', 'Devagar, que somos três!'],
  posto: ['Daqui para a frente é connosco. Espera aqui.', 'Chegaram a tempo. Agora respira!'], menina: 'É uma menina!', menino: 'É um rapaz!', bem: ['Correu tudo bem. Já podem ir para casa.'], olha: ['Olha só… tem as tuas orelhas.', 'Tão <pequenina|pequenino>. E já manda em nós.'], nome: 'Que nome lhe damos?', nascido: ['És {mamã|papá}!', 'Agora há quem te chame {mamã|papá}.'],
  foto: ['Nasceu! Correu tudo bem. Vem conhecer <a|o> <nome>!'], chega: ['Está tudo assinado. <nome> já está em casa!'],
};
export const NOVO = { pede: 'Esta é a minha casa agora?', R: [['É a nossa casa.', 1, 'Então posso escolher a cama?'], ['É. E o frigorífico também.', 0.9, 'Tem mucua lá dentro?'], ['Vem ver o teu canto.', 0.8, 'Nunca tive um canto só meu.']] };
export const BEBE = { chora: ['É a tua vez. Eu fui há pouco.', 'Ouves? Alguém quer colo.', 'Embala devagar. Resulta sempre.'], dorme: ['Dormiu. Agora ninguém respira!', 'Tens mão para isto.'], custa: ['Ainda está a olhar para ti.', 'Mais devagar, que assim acorda.'], titulo: 'Embala devagar', canta: ['Dorme, dorme, devagar,', 'que a noite vem do mar.', 'O vento já se calou,', 'e a lua aqui ficou.'] };
export const MIUDO = {
  ola: [['{Mamã|Papá}! {Mamã|Papá} chegou!', 'Trouxeste-me alguma coisa?', 'Olha o que eu desenhei! És tu!'], ['Já fiz os trabalhos. Quase todos!', 'Chegaste cedo! Vamos brincar?', 'Hoje corri mais do que todos!'], ['Olá, {mamã|papá}. O dia correu bem?', 'Já arrumei o meu canto. Vai ver!', 'Posso ajudar a cozinhar?']],
  bom: ['És {a melhor mãe|o melhor pai} da banda!', 'Outra vez! Outra vez!', 'Amanhã também?'], cinco: ['Toma lá!', 'Mais alto! Eu chego!', 'Ai! Que mão dura!'], cansa: ['Agora vou desenhar.', 'Espera, estou a meio de uma coisa.'], solta: ['Porque é que a lua anda atrás de nós?', 'Eu não parti nada!', 'Posso ter um cão?', 'Tenho um dente a abanar!', 'Quando for grande vou pilotar aviões.', 'Ouves o meu estômago?'], sono: ['Só mais uma história…', 'Não tenho sono nenhum…'],
};
// O que os miúdos perguntam: tudo se pode responder a brincar ou a sério
export const PORQUE = [
  ['Porque é que o mar é salgado?', [['Os rios trazem o sal das pedras.', 1, 'Tantos rios! Vou contar à setora.'], ['Porque os peixes temperam-se.', 0.8, 'Ah! Ah! Então já vêm prontos!'], ['Não sei. Vamos descobrir?', 1, 'Sim! Eu levo a lupa.']]],
  ['Porque é que o imbondeiro é tão gordo?', [['Guarda água lá dentro.', 1, 'É um pote com folhas!'], ['Comeu o funge todo.', 0.8, 'Então eu também vou ficar assim!'], ['Nasceu assim.', 0.1, 'Isso não é resposta…']]],
  ['Porque é que tens de ir trabalhar?', [['Para comprarmos coisas boas.', 0.7, 'Eu dou-te o meu mealheiro!'], ['Para voltar e ter o que contar.', 1, 'Então conta já!'], ['Hoje fico contigo.', 1, 'Boa! Vou buscar a bola!']]],
  ['As zungueiras não ficam com o pescoço cansado?', [['Ficam. Por isso são fortes.', 1, 'Vou experimentar com um livro.'], ['Têm uma mola secreta.', 0.7, 'Onde? Mostra!'], ['Pergunta-lhes amanhã.', 0.6, 'Vou perguntar a todas!']]],
  ['Quando é que eu fico grande?', [['Um bocadinho por noite.', 1, 'Então vou já dormir!'], ['Quando comeres couve.', 0.6, 'Prefiro ficar [pequena|pequeno].'], ['Não tenhas pressa.', 0.9, 'Mas quero conduzir!']]],
  ['Porque é que a luz vai embora?', [['Às vezes a rede cansa-se.', 0.8, 'Tem de dormir a sesta.'], ['Para vermos as estrelas.', 1, 'Então que vá todas as noites!'], ['Não mexas na tomada!', 0.2, 'Eu nem toquei!']]],
  ['O que é que fazias quando eras da minha idade?', [['Carrinhos de lata.', 1, 'Ensinas-me? Ensinas?'], ['Fugia do banho.', 0.8, 'Eu também! Somos iguais!'], ['Estudava muito.', 0.2, 'A avó disse que não.']]],
  ['Posso levar o lanche a um colega que não tem?', [['Claro. Leva dois.', 1, 'Um para ele e outro para mim!'], ['Que coração bonito.', 0.9, 'É o meu. Está aqui, vês?'], ['Come tu primeiro.', -0.2, 'Mas ele também tem fome…']]],
];
// Trabalhos de casa: a primeira resposta é a certa (baralham-se)
export const ESTUDO = [
  ['Quanto é 7 vezes 8?', ['56', '54', '63']], ['Quanto é metade de 250?', ['125', '120', '115']], ['Quantos minutos tem hora e meia?', ['90', '60', '120']], ['Quanto é 12 menos 5 mais 3?', ['10', '4', '20']], ['Qual é o plural de «pão»?', ['Pães', 'Pãos', 'Pões']], ['Como se escreve?', ['Mochila', 'Muxila', 'Mochilha']],
  ['Que rio dá o nome à nossa moeda?', ['O Kwanza', 'O Cunene', 'O Bengo']], ['Em que dia é a independência?', ['11 de Novembro', '4 de Abril', '25 de Maio']], ['Em que província ficam as quedas de Kalandula?', ['Malanje', 'Namibe', 'Cabinda']], ['Que animal dá o nome à selecção de futebol?', ['A palanca negra', 'O leão', 'O elefante']], ['Que árvore guarda água no tronco?', ['O imbondeiro', 'A mangueira', 'A palmeira']], ['Que planta do Namibe pode viver mil anos?', ['A welwitschia', 'A bananeira', 'O milho']],
  ['Que rainha do Ndongo e da Matamba resistiu a Portugal?', ['A rainha Ginga', 'A rainha de Sabá', 'Cleópatra']], ['De que se faz o funge de bombó?', ['De mandioca', 'De arroz', 'De trigo']], ['Quantos lados tem um hexágono?', ['Seis', 'Cinco', 'Oito']], ['Que ilha se vê da baía de Luanda?', ['A Ilha do Cabo', 'A Ilha do Príncipe', 'A Ilha da Madeira']],
];
export const ESTUDA = { ajuda: 'Ajudas-me com os trabalhos?', certo: ['Isso! Era o que eu ia dizer!', 'Certo! Vou escrever já.'], errado: ['Hum… A setora riscou isso. É «{certa}».', 'Não é «{certa}»? Vou pôr essa.'], fim: ['Acabámos! Vou ter boa nota.', 'Três seguidas! Sabes mesmo muito!'] };
// Histórias da noite: cada passo conta e pergunta; as respostas mudam o que se segue, todas acabam bem
export const HISTORIAS = [
  { n: 'A lebre e o poço', P: [['No tempo da seca, a lebre encontrou um poço. Era tão fundo que só se via uma estrela.', [['Chamou os amigos.', 'Vieram a tartaruga, o macaco e até o leão, que tinha vergonha de pedir.'], ['Guardou segredo.', 'Mas a sede dos outros não a deixou dormir, e de manhã foi chamá-los.']]], ['Só havia uma corda curta. Quem é que a segurava?', [['O leão, que é forte.', 'O leão segurou com os dentes e calou-se, coisa que nunca tinha feito.'], ['Todos ao mesmo tempo.', 'Puxaram tão certos que a corda parecia comprida.']]], ['E o balde subiu cheio, com a estrela lá dentro.', null]] },
  { n: 'A menina que guardou a lua', P: [['Uma noite, a lua caiu numa bacia de roupa. A menina tapou-a com um pano.', [['Para a esconder.', 'Mas o quarto ficou claro como o dia, e a vizinhança toda bateu à porta.'], ['Para ela não ter frio.', 'A lua riu-se: ninguém lhe tinha tapado os pés antes.']]], ['Lá fora, os pescadores não achavam o caminho.', [['Levou a bacia à praia.', 'Foi devagarinho, para não entornar nem uma gota de luz.'], ['Gritou-lhes da janela.', 'E eles seguiram a voz dela até à areia.']]], ['Então a menina atirou a água ao céu. A lua ficou lá, com uma dobra do pano.', null]] },
  { n: 'O imbondeiro que falava', P: [['Havia um imbondeiro que só falava uma vez por ano. Nesse dia, a aldeia inteira ficou calada.', [['Um miúdo espirrou.', 'O imbondeiro disse: «Saúde!» E lá se foi a conversa do ano.'], ['O vento parou também.', 'O imbondeiro ficou tão contente com o silêncio que se esqueceu do que ia dizer.']]], ['No ano seguinte, perguntaram-lhe o segredo de viver tanto.', [['«Beber muita água.»', 'Correram todos para o rio, e foi a maior festa da estação.'], ['«Não ter pressa.»', 'E o sapo, que ia a correr, sentou-se pela primeira vez.']]], ['Dizem que ainda lá está, à espera de uma boa pergunta.', null]] },
];
export const CONTA = { pede: 'Contas-me uma história?', fim: ['Já dorme. Que voz boa tu tens.', 'Adormeceu antes do fim. Como sempre.'] };
// Brincar: palmas ao ritmo e às escondidas
// Quando chegam compras a casa, e quando há uma prenda
export const COMPRAS = ['Compraste tudo! Hoje há comida a sério.', 'Agora sim, esta despensa tem respeito.', 'Trouxeste óleo de palma? Então há moamba!', 'Isto dá para a semana toda. Obrigado eu!'], BONECA = ['Para mim?! Vai dormir comigo!', 'Já tem nome: é a Ginguba!', 'Posso levá-la para a escola? Posso?'], BRINQUEDO = ['Para mim?! Vou já mostrar na rua!', 'Este é o mais rápido da banda!', 'Ensinas-me a brincar com isto?'];
export const BRINCA = { que: 'A que é que brincamos?', palmas: 'Às palmas', esconde: 'Às escondidas', palmasFim: ['Não falhaste nenhuma!', 'És {rápida|rápido}!', 'Outra vez, mais depressa!'], conta: ['Um… dois… três… já vou!'], frio: ['Está frio, frio…', 'Aqui não há ninguém!'], morno: ['Hi hi hi…', 'Não estou aqui!'], achou: ['Encontraste-me! Espreitaste!', 'Oh! Era o melhor sítio!'], ganhou: ['Ganhei! Estava aqui este tempo todo!'] };
export const ESCOLA = {
  vamos: 'Vamos para a escola', porta: ['Porta-te bem! Até logo!'], miudo: ['Já vejo os meus amigos! Até logo!', 'Um beijinho, mas rápido, que estão a ver!'], setora: ['Bom dia! Hoje vamos ler ao ar livre.', 'Chegaram antes do sino. Assim gosto!'],
  notas: ['Li em voz alta e ninguém se riu!', 'Ajudei um colega com as contas.', 'A setora diz que falo muito. Mas falo bem!', 'Tive a melhor nota em Matemática!', 'Plantámos um feijão. Já tem duas folhas!', 'Fui [capitã|capitão] da equipa no recreio!'],
};
// A mãe de quem vive contigo, de visita ao domingo
export const VISITA = {
  chega: ['Vim ver se andam a comer.', 'Trouxe moamba. A minha!', 'Entra, entra! Fecha a porta, que vem pó.'], ola: ['Então, {minha filha|meu filho}? Senta-te aqui.', 'Domingo é para a família. Senta-te.'], diz: ['Este chão está limpo. Aprovado.', 'Faltam cortinas. Mas não digo nada.', 'Na minha altura não havia sofá.', 'Andam a comer pouco. Vê-se na cara.', 'A casa cheira a gente feliz.'],
  bebe: ['Dá cá <a menina|o menino>, que avó é para isso.', '<nome> tem os meus olhos. Vê-se logo.'], conta: ['Aos seis anos fugiu de casa. Foi até à esquina e voltou para jantar.', 'Tinha medo de galinhas. Ainda tem, mas disfarça.', 'Cantava na rua com uma colher de pau. Muito mal!', 'Escondia a couve no vaso. A planta é que cresceu!'], cha: ['Quero. Sem açúcar, que o médico pergunta.', 'Boa ideia. Mas eu é que o faço.'],
  mesa: ['O sal está bom. Estou admirada.', 'No meu tempo comia-se calado.', 'Come mais, que estás {magra|magro}.'], deixa: ['Deixei uma coisa na caixa. Não discutas.'], adeus: ['Vou andando, antes que escureça.', 'Vou indo. Domingo há mais!'],
};
