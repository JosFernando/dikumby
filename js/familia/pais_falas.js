// O que dizem o pai e a mãe de quem joga. {mulher|homem} muda com quem ouve; {nome} é o de quem joga; <nome> é a pessoa de quem se fala.
export const PRIMEIRA = { f: ['{nome}?! Ai, meu Deus! Entra, entra!', 'Cinco anos! Deixa-me olhar para ti.'], m: ['{nome}! Ó mulher, anda cá ver isto!', 'A tua mãe vai chorar. Eu não. Entra.'] };
export const VOLTA = { f: ['Chegou {a minha filha|o meu filho}!', 'Entra, que arrefece.', 'Já comeste? Não mintas.', 'Estava mesmo a pensar em ti.'], m: ['Olha quem se lembrou do pai!', 'Entra. O jogo começa já.', 'Vieste pela saudade ou pela panela?'] };
export const SUMIU = { f: ['Tantos dias sem dar sinal! O telefone avariou?', 'Pensei que tinhas emigrado outra vez!'], m: ['Quem é? Ah, já me lembro.', 'Faz favor de se identificar.'] };
export const NOITE = { f: ['A esta hora? Entra. Fala baixo.', 'Aconteceu alguma coisa? Entra!'], m: ['Isto são horas? Entra, vá.', 'Chiu! A tua mãe já ressona. Entra.'] };
export const ENTRA = { f: ['Limpa os pés, que lavei o chão!', 'Vá, entra. Deixa-me ver essa cara.'], m: ['Entra, entra. A cadeira do canto é tua.', 'Entra e diz bem da comida.'] };
export const CHEGADA = ['Senta-te aqui e conta-me tudo.', 'Tens onde dormir? Tens trabalho? Tens alguém?'];
export const FOME = ['Isso resolve-se já.', 'Às horas da refeição, senta-te à mesa connosco. Há sempre um prato.'];
export const CASA = ['No mapa, a chave verde é casa vazia.', 'À porta está um micheiro. Pede desconto, que eles incham o preço!', 'Para arrendar pagas três semanas à cabeça. No Rangel é mais barato.'];
export const TRABALHO = ['Bate às portas e pergunta se precisam de ajuda.', 'Num táxi azul e branco, fazes de candongueiro.', 'Trabalho não mata. Preguiça também não, mas deixa-te sem jantar.'];
export const MISSAO = ['É coisa de «{t}».', 'Vai ter com {quem}. Não chama por nada.', 'E não venhas para casa com nódoas de óleo!'];
// O amor, conforme o ponto em que vai: ninguém ainda; a sair; namoro; noivado ou casa a dois
export const AMOR = [
  { f: ['Conversa! E ouve mais do que falas.', 'No mapa, os corações são de quem gosta de conversar.', 'Flores ajudam. O teu pai trouxe-me um peixe. Resultou!'], m: ['Eu levei um peixe à tua mãe.', 'Ela riu-se, e estamos nisto há trinta anos.', 'Procura os corações no mapa. E leva flores, que é mais seguro.'] },
  { f: ['Eu sabia! Esse sorriso não engana.', 'E <ela|ele> come de tudo? É importante.', 'Saiam mais umas vezes e depois fala-se de namoro.'], m: ['<nome>? É família de quem?', 'Se te faz rir, já é meio caminho.'] },
  { f: ['Então faz-se como deve ser!', 'Carta, pano para a mãe, três gasosas e o envelope.', 'A lista está no telemóvel, em Família. De chorar trato eu.'], m: ['Casar? Senta-te. Tu, não: eu é que preciso.', 'Leva a carta, o pano, as gasosas e o envelope.', 'E não te rias quando os tios perguntarem pelas cabras.'] },
  { f: ['Graças a Deus. E netos?', 'Não é pressa. É só perguntar.', 'Então, e netos?'], m: ['Muito bem. Quem é que manda na televisão?', 'Aí se vê o casamento.'] },
];
export const NETOS = { f: ['Ai, que saudades! Já comeram hoje?', 'Têm os teus olhos.', 'E, infelizmente, o teu feitio.'], m: ['Quando é que os ensino a jogar às damas?', 'Diz-lhes que o avô não deixa ganhar.'] };
export const PEDE = { casa: { f: 'Mãe, como é que arranjo casa?', m: 'Pai, como é que arranjo casa?' }, trabalho: 'Preciso de ganhar algum.', amor: 'Como é que se arranja alguém?', sair: 'Ando a sair com <nome>.', casar: 'Quero casar com <nome>.', bem: 'Eu e <nome> estamos bem.', netos: 'Os teus netos mandam beijos.', missao: 'Sabes quem anda a chamar-me?' };
export const KUMBU = { f: ['Toma. É para comida, ouviste?', 'E não digas ao teu pai.'], m: ['Toma lá. No meu tempo a mesada era um conselho.', 'E não contes à tua mãe.'], ja: ['Outra vez? Hoje já levaste!', 'Isto é uma casa, não é uma caixa automática!'] };
export const PRENDA = { f: ['Não era preciso! Ainda bem que trouxeste.', 'Ai, {minha filha|meu filho}. Isto vai já para a mesa.'], m: ['Esconde! Se a tua mãe vê, reparte.', 'Obrigado. Isto é que é educação.'] };
export const HISTORIAS = {
  f: [['Conheci o teu pai num baile de sábado.', 'Pisou-me os dois pés.', 'Casei para o ensinar a dançar. Ainda pisa.'], ['Em {pequena|pequeno} fugias para o quintal da vizinha.', 'Ela tinha mangas e eu tinha vergonha.', 'Hoje pago-lhe em bolos.'], ['A tua avó vendia peixe na Ilha.', 'Levava a bacia à cabeça e dava conselhos pelo caminho.', 'Os conselhos eram de graça. O peixe, não.'], ['O primeiro funge que fiz ganhou tantas bolas…', 'O teu avô chamou-lhe pelada.', 'Hoje ninguém na rua faz melhor!']],
  m: [['Em 75, à meia-noite, fomos todos para o largo.', 'Ninguém dormiu. A tua avó dançou até de manhã.', 'No dia seguinte tínhamos sono e país novo.'], ['Fui cobrador de machimbombo dez anos.', 'Conheço todas as paragens e todas as desculpas.', '«O troco é já, kota»: essa fui eu que inventei.'], ['O Beto e eu montámos um carro com peças de sete.', 'Andava bem. Travar é que era à sorte.', 'Vendemo-lo a um primo que não fez perguntas.'], ['Joguei a guarda-redes no bairro.', 'Defendi um penálti com a cara.', 'O dente nunca apareceu, mas ganhámos.']],
};
// O que se ouve lá em casa, no lugar das falas de qualquer vizinho (js/portas/casa.js)
export const DIZ = {
  abre: { f: ['Diz, {filha|filho}.', 'Senta aqui ao pé de mim.', 'Conta. Mas conta tudo!', 'Que cara é essa? Diz lá.'], m: ['Fala, que eu oiço. Com um ouvido só.', 'Diz. Mas não tapes a televisão.', 'Então, {filha|filho}? Há novidades?', 'É dinheiro ou é conselho?'] },
  adeus: { f: ['Vai, mas volta com fome.', 'Agasalha-te!', 'Já vais? Ainda agora chegaste!'], m: ['Vai lá. E fecha a porta devagar.', 'Vai pela sombra.', 'Não vás sem comer!'] },
  espera: { f: ['Ficaste sem fala? Bebe água.', 'Diz, que mãe não adivinha. Quase nunca.'], m: ['Perdeste o fio à conversa? Acontece-me sempre.', 'Se é para olhar, olha para a televisão.'] },
  chega: { f: ['Senta-te, {filha|filho}. Estás em casa.', 'O teu quarto ainda está como o deixaste.'], m: ['Senta-te, que a televisão ainda pega.', 'Estava a guardar-te esse lugar.'] },
  casa: { f: ['Essa roupa precisa de ferro.', 'Dorme mais. Estás com olheiras.', 'A vizinha perguntou por ti. Duas vezes!', 'O teu pai faz dieta. Às escondidas da panela.'], m: ['Esta televisão só eu é que sei arranjar.', 'A tua mãe esconde o açúcar. Eu sei onde.', 'No meu tempo ia-se a pé e chegava-se cedo.', 'Se a minha equipa perder hoje, não falem comigo.'] },
  come: { 'mata-bicho': { f: ['Chegaste para o mata-bicho! Senta-te.'], m: ['Senta-te. Há chá, pão e novidades.'] }, almoço: { f: ['Almoço na mesa! Lava as mãos.'], m: ['Senta-te já, antes que eu repita.'] }, jantar: { f: ['Ficas para jantar. Não é uma pergunta.'], m: ['Fica. A tua mãe cozinhou para dez.'] } },
  aMesa: { f: ['Come mais. Estás {magra|magro}!', 'Fiz a contar contigo. Fiz sempre.', 'Esse osso é teu. Eu sei que gostas.'], m: ['Devias vir mais vezes: hoje há carne!', 'Deixa um bocado, que eu ainda repito.', 'A tua mãe pôs sal para três.'] },
  comeu: { f: ['Leva uma marmita. E devolve a caixa!'], m: ['Agora uma soneca. É lei cá em casa.'] },
  cozinha: { f: ['Mexe para o mesmo lado, como te ensinei!', 'Mais força nesse braço!'], m: ['Mexe tu, que a mim ela não deixa.', 'Cuidado, que isso salta!'] }, cozido: { f: ['No ponto! Saíste a mim.'], m: ['No ponto! Saíste a mim.'] },
  tv: { f: ['Este actor é um malandro.', 'Deixa ver, que ela vai descobrir tudo!'], m: ['Baixa isso, que os vizinhos ouvem.', 'Fora de jogo! Fora de jogo!'] },
  sai: { f: ['Vai com Deus. E liga!', 'Leva um casaco. Não está frio, mas leva.'], m: ['Volta no domingo.', 'Cuidado com os candongueiros!'] },
};
export const SMS = {
  primeira: { txt: ['Já aterraste e não dizes nada?', 'Passa cá em casa, que há funge.'], ops: [['Vou já, mãe!', ['Traz pão!', 'Já pus mais um prato.'], 1], ['Mais logo, prometo', ['Promessas não enchem barriga. Espero por ti.', 'Logo é logo! Eu conto as horas.']]] },
  sumiu: { txt: ['Tantos dias sem notícias. Estás bem?', 'A panela pergunta por ti.'], ops: [['Vou aí hoje', ['Então vou já pôr a panela ao lume.', 'Traz fome!'], 1], ['Estou bem, mãe', ['Se estás bem, vem dizer-mo à porta.', 'Bem é cá em casa.']]] },
};
export const RAPIDAS = [['Tudo bem por aí?', ['Tudo. Só falta a tua visita.', 'Tudo. O teu pai está a arranjar o rádio outra vez. Reza por ele.']], ['Já comi, mãe', ['Comeste o quê? Manda fotografia.', 'Pão com nada não conta!']], ['Preciso de um conselho', ['Vem cá a casa. Por escrito não tem graça.', 'Conselho dá-se à mesa. Aparece!']]];
