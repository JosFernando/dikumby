// Tudo o que se diz na rua. Só textos e um baralho que não repete a mesma fala duas vezes seguidas.
// {a|b} escolhe pelo jogador (mulher|homem); [a|b] escolhe por quem fala (mulher|homem);
// {nome} nome do jogador, {eu} nome de quem fala, {zona} bairro, {dia} dia da semana.

// ---------- Primeira palavra de quem é abordado ----------
export const ABRE = {
  jovem: ['Ya? Diz lá.', 'Comé? Precisas de algo?', 'Fala, {mana|wi}.', 'Hum? É comigo?', 'Tou a ouvir, {mana|mano}.', 'Xé, que susto! Diz.', 'É comigo? Então fala.', 'Ya, {mana|wi}. Manda vir.', 'Diz rápido, que o táxi já vem.', 'Qual é a cena?', 'Tou sem rede, mas ouço-te.'],
  adulto: ['Sim? Diga.', 'Faz favor, {mana|mano}.', 'Pois não? Fala só.', 'Diz, {mana|mano}. Tenho um minuto.', 'Hã? Ah, diz lá.', 'Estou a ouvir.', 'Precisa de ajuda?', 'Boas. O que se passa?', 'Estava distraíd[a|o]. Diz lá.', 'Se for rápido, melhor.', 'Olá, {mana|mano}. Vens de longe?'],
  kota: ['Diz, {minha filha|meu filho}.', 'Fala mais alto, que já ouço mal.', 'Fala, {filha|filho}. Conversa é de graça.', 'Primeiro o bom dia, depois a conversa.', 'Sim, {filha|filho}? O que te traz cá?', 'Estou aqui. Diz.', 'Chega mais perto, {filha|filho}.', 'Tens cara de quem quer perguntar.', 'Diz. Tempo é coisa que não me falta.'],
};
// Quem já te conhece e gosta de ti
export const CONHECE = {
  jovem: ['Olha {a|o} {nome}! Comé, {mana|wi}?', '{nome}! Dá cá um candando.', 'Xé, {nome}, andas sumid{a|o}!', 'Olha quem vem com a banga toda!', '{nome}! Hoje a gasosa é por tua conta?', '{nome}! Estava a falar de ti agora.', 'Comé, {nome}? Onde tens andado?'],
  adulto: ['{nome}! Como vai isso?', 'Olha {a|o} {nome}! Que bom ver-te.', 'Estava a perguntar por ti, {nome}.', '{nome}, {minha irmã|meu irmão}! Tudo na paz?', 'Outra vez por cá? Assim é que é.', 'Boas, {nome}! E as novidades?', '{nome}! A família está boa?'],
  kota: ['{nome}, {filha|filho}! Deus te acompanhe.', 'Olha {a|o} {nome}. Gente educada não se esquece.', '{nome}! Já comeste hoje?', 'Ah, és tu. Senta aqui com {a|o} [velha|velho].', '{nome}! Estás mais magr{a|o}. Come.', '{nome}! Já ganhei o dia.'],
};
// Quem ficou magoado
export const MAGOA = {
  encontrao: ['Tu outra vez? Ainda me dói o ombro.', 'Olha quem anda aos encontrões.', 'Já me atropelaste uma vez. E agora?', 'Chega para lá. Hoje já me empurraram.'],
  bateu: ['Não te chegues. Lembro-me da tua cara.', 'Ainda tenho a marca.', 'Contigo não quero conversa.', 'Mãos quietas, ouviste? Eu grito.'],
  insulto: ['Vens dizer mais disparates?', 'Contigo não tenho paciência.', 'Já me faltaste ao respeito. Chega.'],
  quase: ['Quase me atropelaste. Aprende a conduzir!', 'És tu {a|o} do carro! Ainda tou a tremer.'],
};
export const DESCULPA = {
  sim: ['Pronto, já passou. Olha por onde andas.', 'Está desculpad{a|o}. A tua mãe educou-te.', 'Ya, sem makas. Acontece.', 'Aceito. Mas pagas a gasosa.', 'Tá bem. Também tenho dias maus.'],
  nao: ['Desculpa não tira a dor. Dá-me tempo.', 'Vou pensar. Agora deixa-me.', 'Falar é fácil. Quero ver atitude.', 'Hoje não. Amanhã talvez.'],
};

// ---------- Responder a um cumprimento ----------
export const OI = {
  manha: {
    jovem: ['Bom dia! Já mataste o bicho?', 'Bom dia, {mana|mano}. Vou bumbar.', 'Bom dia. Ainda tou a dormir.', 'Bom dia! O galo da vizinha não me larga.', 'Bom dia! Tou atrasad[a|o] outra vez.', 'Bom dia, {mana|wi}. Café primeiro.', 'Bom dia! Hoje vai correr bem.'],
    adulto: ['Bom dia, {mana|mano}. Tudo na paz?', 'Bom dia, vizinh{a|o}. E a família?', 'Bom dia. O sol acordou antes de mim.', 'Bom dia! O engarrafamento já começou.', 'Bom dia. Já deixei os miúdos na escola.', 'Bom dia! Cheira a pão, não cheira?', 'Bom dia, {mana|mano}. Dormiste bem?'],
    kota: ['Bom dia, {filha|filho}. Já tomaste o mata-bicho?', 'Bom dia. Assim é que se cumprimenta.', 'Bom dia, {filha|filho}. Dormi pouco, mas bem.', 'Bom dia. Quem cumprimenta tem sorte.', 'Bom dia, {filha|filho}. Mais um dia ganho.', 'Bom dia. Acordei antes do galo.'],
  },
  tarde: {
    jovem: ['Boa tarde! Que calor, hã?', 'Boa tarde, {mana|mano}. Tá-se.', 'Boa tarde! Falta uma gasosa fresca.', 'Boa tarde. Tou a ver a banda passar.', 'Boa tarde, {mana|wi}. Que fome!', 'Boa tarde! Já saíste da bumba?'],
    adulto: ['Boa tarde, {mana|mano}. E a luta?', 'Boa tarde. Vai-se malembe-malembe.', 'Boa tarde! Este dia não acaba.', 'Boa tarde. Bonita educação.', 'Boa tarde! Ainda há dia pela frente.', 'Boa tarde, vizinh{a|o}. Que calor!'],
    kota: ['Boa tarde, {filha|filho}. A tua mãe ensinou-te bem.', 'Boa tarde. Hoje daqui não saio.', 'Boa tarde, {filha|filho}. Os ossos é que se queixam.', 'Boa tarde, {filha|filho}. Senta um bocado.', 'Boa tarde. A sombra chega para dois.'],
  },
  noite: {
    jovem: ['Boa noite! Ainda é cedo.', 'Boa noite, {mana|mano}. Vais à farra?', 'Boa noite! Ouves o som ali ao fundo?', 'Boa noite. Hoje não há despertador.', 'Boa noite, {mana|wi}. Qual é o plano?', 'Boa noite! A banda ainda está acordada.'],
    adulto: ['Boa noite. Já vai para casa?', 'Boa noite, {mana|mano}. Cuidado com os buracos.', 'Boa noite. Hoje bumbei por dois.', 'Boa noite. O funge já me chama.', 'Boa noite, vizinh{a|o}. Tudo em ordem?', 'Boa noite! Que fresquinho bom.'],
    kota: ['Boa noite, {filha|filho}. Não te demores.', 'Boa noite. No meu tempo contavam-se histórias.', 'Boa noite, {filha|filho}. Agasalha-te.', 'Boa noite. Já rezei por todos.', 'Boa noite, {filha|filho}. Fecha bem a porta.'],
  },
};
// Enganar-se no tratamento
export const TROCA = {
  kotaInformal: ['Wi é o teu colega! Fala como deve ser.', 'Hum! Podia ser [tua avó|teu avô].', '«Comé»? Diz «bom dia, mô kota».', 'Não ouvi nada. Tenta outra vez.'],
  jovemFormal: ['«Consigo»? Tenho vinte e dois anos!', 'Ché, tanta cerimónia!', 'Kota, eu? Vês cabelos brancos?', 'Assim até me sinto importante.'],
};
// O que o jogador pode dizer para cumprimentar: formal e à vontade
export const CUMPRE = {
  manha: { formal: ['Bom dia, mô kota. Dormiu bem?', 'Bom dia. Tudo bem consigo?'], solto: ['Comé, {mana|wi}? Bom dia!', 'Bom dia! Tás fixe?'] },
  tarde: { formal: ['Boa tarde, mô kota. E a família?', 'Boa tarde. Tudo bem consigo?'], solto: ['Comé, {mana|wi}? Tás fixe?', 'Boa tarde! Tudo na paz?'] },
  noite: { formal: ['Boa noite, mô kota. Está tudo bem?', 'Boa noite. Tudo bem consigo?'], solto: ['Comé, {mana|wi}? Boa noite!', 'Boa noite! Que tal a banda?'] },
};

// ---------- Tempo que faz ----------
export const TEMPO = {
  chuva: ['Chuva não respeita sapato novo.', 'Vai alagar tudo outra vez.', 'Hoje quem vende botas enriquece.', 'Corre, que abriram a torneira!', 'Lá em casa já há três bacias no chão.', 'Com esta água, carro baixo não passa.', 'Chuva boa é à noite, para dormir.', 'O meu guarda-chuva só guarda o cabo.', 'Cuidado com os fios, {mana|mano}!', 'Chove e o táxi desaparece.', 'Com chuva a corrida custa mais.', 'Tapa a cabeça, que te constipas.'],
  sol: ['Este sol está a cobrar dívidas.', 'Sombra hoje vale mais que kumbu.', 'Com este calor, só água fresca.', 'Vai pela sombra, {mana|mano}.', 'Hoje durmo dentro da geleira.', 'O alcatrão está a derreter.', 'Chapéu, {mana|mano}! Chapéu!', 'Quem inventou o gelo é santo.', 'Até a sombra está quente.'],
  cacimbo: ['Chegou o cacimbo. Já uso o casaco!', 'Assim fresquinho é que é bom.', 'Este céu engana: não chove.', 'Tempo de cacimbo, tempo de caldo.', 'Cacimbo de manhã, sol ao meio-dia.', 'Hoje o banho é com água quente.', 'Que neblina! Nem vejo o prédio.'],
  poca: ['Cuidado com a poça, que é funda.', 'A chuva foi, os buracos ficaram.', 'Sapato novo hoje fica em casa.', 'Salta a poça, {mana|mano}!', 'Olha o carro, que te molha!'],
  nublado: ['O céu está a pensar.', 'Chove ou não chove? Decide!', 'Dia assim é bom para andar a pé.', 'Nuvem sem chuva é só conversa.', 'Deixei a roupa no estendal. Será que chove?'],
};

// ---------- Novidades (mujimbos) ----------
export const NOVAS = {
  geral: [
    'Vão alcatroar a rua da minha tia. Dizem.', 'Na Ilha apareceu um peixe maior que um táxi!',
    'A Placa tem chefe novo. Ganhou quem grita mais.', 'O bolo da kixikila é da tia Zita este mês.',
    'O Atlético do Rangel empatou outra vez.', 'Abriu uma barraca de mufete. Vai cedo!',
    'A Folha traz três páginas de vagas.', 'Dizem que os búzios da Ilha cantam.',
    'Vi uma mota com um colchão e a sogra.', 'O vizinho comprou gerador. Agora tem amigos.',
    'Os Unidos da Maré já ensaiam o Carnaval.', 'Andam a pintar o muro. Está a ficar bonito.',
    'Um cabrito roubou pão na cantina!', 'O tomate arreou. Aproveita!',
    'A escola pede livros usados. Tens algum?', 'Falta água na rua de cima.', 'A dona Fefa abriu um salão no quintal.', 'O cobrador casou com a passageira!', 'Há um papagaio que imita buzinas.', 'O Nando voltou do Lubango com batata.', 'O gás subiu. Outra vez.', 'Vi um candongueiro vazio. Juro!', 'Há um kuduro novo a bater na banda.', 'A Folha trouxe palavras cruzadas. Erradas.', 'Alguém achou um telefone e devolveu!', 'Andam a dar aulas de graça na escola.', 'Abriu um curso de costura no bairro.', 'O cão do talho fugiu com o chouriço.', 'A avó do terceiro andar ganhou à sueca.', 'O mecânico casa a filha no sábado.',
  ],
  baixa: ['Na Mutamba o trânsito não anda.', 'Abriu um banco novo na Baixa.', 'O elevador voltou a andar? Mujimbo!', 'Na Baixa já não há onde estacionar.', 'Há fila no banco desde as seis.', 'Vão pintar os prédios velhos. Já era tempo.', 'O café da esquina subiu para trezentos.'],
  bairro: ['Hoje houve luz o dia todo. Desconfiei.', 'Logo há farra ali num quintal.', 'A bola caiu no quintal da dona Fefa. Já era.', 'A rua está a juntar kumbu para a vala.', 'A vizinha fez bolo. Faz-te amig{a|o} dela.', 'Logo há jogo no campo de terra.', 'Já vem aí a cisterna. Prepara o balde.', 'Puseram um candeeiro novo. E acende!', 'O miúdo da frente passou de classe.'],
  mar: ['O mar hoje está manso.', 'De manhã a Marginal é só gente a correr.', 'Chegou carapau fresco à Ilha.', 'Os pescadores saíram às quatro.', 'Hoje viram-se golfinhos ao largo!', 'A maré está a subir.'],
  porto: ['Chegou um navio cheio de carros.', 'Hoje há trabalho no porto.', 'Está um navio à espera há três dias.', 'Caiu um contentor. Eram só sapatos.', 'O guindaste avariou. Toca a carregar.'],
  calmo: ['Aqui é calmo. Só o portão faz barulho.', 'Vi um macaco a comer papaia no jardim!', 'Aqui o jardineiro sabe tudo.', 'O vizinho tem um cão maior do que ele.'],
  ermo: ['Para aqui só vem quem se perdeu.', 'Fica longe da beira, que a terra cede.', 'Aqui só há vento e capim.', 'De noite, aqui, vêem-se as estrelas todas.', 'Aquele embondeiro tem mais de cem anos.'],
};
// Conforme a hora e o dia
export const HORA = {
  madrugada: ['A esta hora só anda quem pesca.', 'Fala baixo, que há gente a dormir.', 'Já vai cantar o galo e eu sem dormir.', 'O padeiro já acendeu o forno.', 'A esta hora só passa quem se perdeu.', 'O primeiro táxi sai às cinco.', 'Que silêncio. Até se ouve o mar.'],
  manha: ['De manhã a Mutamba é um formigueiro.', 'Quem chega cedo ao mercado escolhe.', 'Os miúdos já foram todos para a escola.', 'O pão quente acaba às oito.', 'O engarrafamento acordou primeiro.', 'Já há fila na padaria.', 'De manhã tudo parece fácil.', 'Quem apanhou o primeiro táxi já chegou.'],
  meio: ['A esta hora só trabalha o sol.', 'Hora de almoço. Até a buzina descansa.', 'Se vires uma sombra, guarda-me lugar.', 'O sol está mesmo em cima.', 'Cheira a calulu na rua toda.', 'Ao meio-dia ninguém atende.', 'Agora é funge. Depois conversamos.', 'Nem o cão sai da sombra.'],
  tarde: ['Daqui a pouco começa o regresso.', 'Ao fim da tarde a cidade fica bonita.', 'Já há damas ali à sombra.', 'Às cinco a Mutamba enche.', 'Já se ouve a bola no campo.', 'Os miúdos já saíram da escola.', 'Quem saiu às quatro fez bem.', 'Hoje o pôr-do-sol vai ser bonito.'],
  noite: ['Ouves? Já se bate o funge.', 'À noite a Ilha cheira a peixe grelhado.', 'Hoje há música até tarde.', 'Já há novela em todas as janelas.', 'A esta hora o táxi custa mais.', 'A brisa só chega à noite.', 'Já cheira a frango no carvão.', 'Vê onde pisas, que há pouca luz.'],
};
export const DIAS = {
  0: ['Domingo é mufete e família.', 'É domingo. Missa ou praia?', 'Ao domingo até o trânsito descansa.', 'Domingo à tarde já dói segunda.', 'Hoje almoça-se em casa da avó.'],
  1: ['Segunda-feira devia pagar extra.', 'Segunda. A cabeça ficou no domingo.', 'Segunda: pão, café e coragem.', 'O fim-de-semana passou a correr.'],
  2: ['Terça. Já ninguém fala do domingo.', 'À terça a praça tem mais escolha.', 'Terça é dia de arrumar o que falta.'],
  3: ['Quarta é o meio da ladeira.', 'Metade da semana já foi.', 'À quarta há sempre bola em algum lado.'],
  4: ['Quinta já cheira a sexta.', 'Só falta um dia. Aguenta!', 'À quinta é que se marca a farra.'],
  5: ['Sexta-feira! Já engraxei o sapato.', 'É sexta. Depois das oito, sou da farra.', 'Sexta é dia de camisa bonita.', 'Hoje ninguém trabalha depois das três.'],
  6: ['Sábado é dia de funge. Cheira já?', 'Sábado há sempre alambamento.', 'Sábado há casamento em cada rua.', 'Hoje a música começa cedo.'],
};
// O que o jogador andou a fazer (chave = o que aconteceu)
export const FEITOS = {
  missao: ['Já se fala de ti, {nome}.', 'Ontem falaram de ti. E bem!', 'Foste tu? A banda toda já sabe.', 'Quem resolve assim não passa fome.'],
  biscate: ['Foste tu que ajudaste? Bonito.', 'A quem bumba assim nada falta.', 'Quem ajuda nunca fica de mãos vazias.', 'Vi-te a bumbar. Força aí!'],
  policia: ['Os azuis procuram alguém. És tu?', 'Muita sirene hoje, hã?', 'Se é contigo, eu não vi nada.', 'Os azuis passaram aqui a voar.'],
  fugiu: ['Alguém deu berrida à polícia!', 'Que fuga foi aquela? Eras tu?', 'Nem o vento apanhava aquele carro!', 'Perderam-te na curva, foi?'],
  detido: ['Ouvi que foste à esquadra. Está tudo bem?', 'Uma noite na esquadra ensina, né?', 'Já saíste? A tua mãe sabe?', 'Esquadra não é hotel, {mana|mano}.'],
  morto: ['Não estavas na clínica? Descansa.', 'Já de pé? Come um caldo.', 'Que susto nos deste!', 'Estiveste na clínica, não foi? Força.'],
  acidente: ['Houve uma batida ali. Só chapa, graças a Deus.', 'Há quem conduza como se a rua fosse dele.', 'Que estoiro! Ouviu-se na outra rua.', 'Devagar, {mana|mano}. A pressa parte chapa.'],
  salto: ['Vi um carro a voar! Juro.', 'Um ruca saltou mais alto que o meu muro.', 'Aquele carro tem asas?', 'Se foste tu, ensina-me. Ou não.'],
  luta: ['Houve porrada na rua. Por nada.', 'Dois à bulha e vinte a filmar.', 'Viste a bulha? Voou até chinelo.', 'Briga de rua só dá trabalho à enfermeira.'],
  caiu: ['Alguém caiu ali. Ao menos ajudaram.', 'Caiu uma pessoa no passeio.', 'Já se levantou. Foi só o susto.'],
  roupa: ['Roupa nova? Tá bala.', 'Mudaste de roupa! Quase não te conheci.', 'Que corte! É de costureira da banda?', 'Assim até a rua se endireita.'],
  luz: ['A luz voltou e a rua bateu palmas.', 'Já posso carregar o telefone!', 'A arca voltou a cantar.'], domino: ['Há uma dupla nova no dominó. Cuidado.', 'Limpaste a mesa ao kota? Que coragem!', 'Dizem que no dominó não perdoas.'], favor: ['Ouvi que ajudas a vizinhança. Bonito.', 'A rua fala bem de ti, {nome}.', 'A vizinha não pára de falar de ti.'],
  golo: ['Aquele golo na pelada foi teu? Que pé!', 'O guarda-redes ainda procura a bola.', 'Ainda estão a discutir aquele golo.'],
  cao: ['Esse cão vai sempre contigo?', 'Vi-te com o cão. É bem educado.', 'Esse cão come melhor do que eu!'],
  venceu: ['Ouvi que ganhaste à porrada. Calma!', 'Dizem que a tua direita é pesada.', 'Quem te ensinou a lutar assim?'],
  ganhou: ['Ganhaste a aposta? Pagas a gasosa!', 'Dizem que ninguém te ganha.'], perdeu: ['Perder também ensina, {mana|mano}.', 'Ficaste para trás? Acontece.'],
  corrida: ['Vi-te na corrida! Voaste!', 'Na curva ias de lado. Que susto!', 'Correste bem. E os travões, vivem?'],
  danca: ['Vi-te dançar. Tens mel nos pés!', 'Aquela roda foi tua, {mana|mano}!', 'Ensina-me aquele passo!'],
  casa: ['Casa nova? Quando é a festa?', 'Já tens casa! Parabéns, {mana|mano}.', 'Chave na mão. Que bom ver isso!'],
  carro: ['Que ruca é esse? É mesmo teu?', 'Carro novo! Dás-me boleia?', 'Cheira a novo até aqui!'],
  roubo: ['Levaram um carro. Assim, à vista!', 'Esse carro não era de outra pessoa?', 'O dono do carro ainda vai a correr.'],
  votou: ['Já votaste? Eu também. Segredo!', 'Olha esse dedo pintado! Muito bem.'], boleia: ['Deste boleia a alguém? Bonito.', 'Carro com lugar é carro amigo.'],
  tirou: ['Puxaste alguém do carro? Xé!', 'Aquilo não se faz, {mana|mano}!'], tirado: ['Levaram-te o carro? Aiué, força!', 'Para a próxima, arranca mais depressa!'],
  paraquedas: ['Vi alguém cair do céu. Eras tu?', 'Pára-quedas? Eu nem de escada!'], achado: ['Achaste alguma coisa no mar? Divide!', 'Dizem que há tesouro no fundo da baía.'],
  carta: ['Já tens carta! Respeita a passadeira.', 'Passaste no exame! Parabéns!'], kumbu: ['Apanhaste kumbu na rua? Que sorte!', 'Esse bolso vem cheio, hã?'],
  arvore: ['Deitaram a árvore abaixo. E a sombra?', 'Aquela árvore viu nascer a rua.'],
};

// ---------- Bairros ----------
export const ZONAS = {
  Marginal: ['Na Marginal o vento é de graça.', 'A Marginal é o quintal de todos.', 'Daqui a baía é de todos.'],
  Mutamba: ['Todos os candongueiros passam na Mutamba.', 'Se te perderes, espera na Mutamba.', 'Na Mutamba ninguém anda, é empurrado.'],
  Ingombota: ['Na Ingombota cada prédio tem história.', 'Estes azulejos sabem segredos.'],
  Kinaxixi: ['No Kinaxixi havia uma lagoa.', 'Kinaxixi: sobes a pensar, desces a suar.'],
  'Cidade Alta': ['Aqui em cima fala-se baixo.', 'Na Cidade Alta até as árvores se alinham.'],
  Alvalade: ['Alvalade é sossego com jardim.', 'Aqui os cães têm nome completo.'],
  Kilamba: ['No Kilamba os prédios são iguais. Decora o teu.', 'Sétimo andar. O elevador? Esquece.', 'Aqui os miúdos andam de bicicleta.'],
  Maianga: ['A Maianga tem sombra e tem subida.', 'Na Maianga vinha-se encher o pote.'],
  Samba: ['Na Samba o mar entra pela janela.', 'Aqui sobe a maré e sobe o trânsito.'],
  Rangel: ['O Rangel é família.', 'Quem é do Rangel dança antes de andar.', 'Aqui cada esquina tem um craque da bola.'],
  Sambizanga: ['O Sambizanga tem um poeta em cada beco.', 'Aqui a gente cumprimenta. Sempre.', 'No Sambizanga até a parede dança.'],
  'Vila Alice': ['Vila Alice: casa baixa, mangueira alta.', 'Aqui ainda se põe a cadeira à porta.'],
  Cazenga: ['No Cazenga ninguém come sozinho.', 'O Cazenga acorda às quatro.', 'Aqui conserta-se tudo.'],
  Catambor: ['O Catambor é pequeno, mas tem voz.', 'Aqui as escadas são o ginásio.'],
  Boavista: ['Da Boavista vê-se o porto inteiro.', 'Cuidado com a barreira, que escorrega.'],
  'Porto de Luanda': ['Aqui manda o apito do navio.', 'No porto toda a gente espera.'],
  'Ilha do Cabo': ['Na Ilha cumprimenta-se o mar primeiro.', 'Deste lado é piscina, do outro é mar.', 'Sou da Ilha. Nadei antes de andar.'],
  Chicala: ['Na Chicala o peixe vai do barco à brasa.', 'Aqui o mar dá e o mar tira.'],
  'Fortaleza de São Miguel': ['Cá de cima a cidade parece arrumada.', 'Estes muros viram coisas tristes.'],
  'Miradouro da Lua': ['Fica atrás da linha, que a beira cai.', 'Foi a chuva que fez isto tudo.'],
  'Praia do Bispo': ['Na Praia do Bispo ainda há barcos.', 'Daqui vê-se a Ilha a acordar.'],
  Baixa: ['Na Baixa, gravata e poeira andam juntas.', 'Estacionar na Baixa é uma lotaria.', 'Aqui um café demora uma reunião.'],
  Coqueiros: ['Nos Coqueiros ouve-se o golo da rua.', 'Aqui há mais bola do que coqueiros.'],
  Bungo: ['No Bungo ainda se ouve o comboio.', 'Quem dorme no Bungo não precisa de galo.'],
  'Bairro Azul': ['No Bairro Azul já só as portas são azuis.', 'Aqui a brisa chega antes do táxi.'],
  Miramar: ['No Miramar vê-se a baía toda.', 'Aqui paga-se a vista, a casa é oferta.'],
  Cruzeiro: ['No Cruzeiro todos se conhecem pelo nome.', 'Pergunta por mim no Cruzeiro. Todos sabem.'],
  Maculusso: ['No Maculusso há sempre uma obra.', 'Aqui os prédios já viram muita coisa.'],
  'Largo das Ingombotas': ['Neste largo marca-se tudo: encontro e negócio.', 'Espera por mim no largo. Já estou a chegar!'],
  Mussulo: ['No Mussulo o relógio fica no barco.', 'Aqui o coqueiro é o teu chapéu.', 'Pressa? Isso ficou do outro lado da água.'],
  'Bairro Operário': ['O Bairro Operário deu música ao país.', 'No B.O. até o vento afina.'],
  'Valódia': ['Na Valódia compra-se de tudo, até pressa.', 'Aqui a montra muda, a pechincha não.'],
  Prenda: ['Nos lotes do Prenda todos se cruzam.', 'No Prenda a varanda é sala de visitas.'],
  'Morro Bento': ['No Morro Bento o trânsito ensina paciência.', 'Daqui já cheira a mar e a gasóleo.'],
  Corimba: ['Na Corimba o pargo vem da canoa.', 'Peixe fresco? Só na Corimba.'],
  Kikolo: ['No mercado do Kikolo há de tudo.', 'No Kikolo, quem não regateia ofende.'],
  'São Paulo': ['No São Paulo compras do alfinete à geleira.', 'Segura a carteira e aproveita o preço.'],
  Combatentes: ['Nos Combatentes a noite começa cedo.', 'Aqui a esplanada nunca fica sozinha.'],
  'Vila Clotilde': ['Aqui as árvores são mais velhas que nós.', 'A Vila Clotilde ainda sabe estar calada.'],
  Aeroporto: ['O avião passa e a conversa pára.', 'Aqui há mais abraços do que malas.'],
  'Rocha Pinto': ['No Rocha Pinto a rua é mercado.', 'Aqui atravessar a estrada é desporto.'],
  'Bairro dos CTT': ['Aqui as cartas já não chegam.', 'Dos correios ficou o nome e a sombra.'],
  'Marçal': ['O Marçal sabe o que é um bom semba.', 'No Marçal até o chinelo marca o compasso.'],
  Cidadela: ['Quando há jogo, a Cidadela treme.', 'Bilhete não tenho, mas ouço o golo daqui.'],
  'Largo da Independência': ['Foi aqui que a bandeira subiu.', 'Este largo é de todos nós.'],
  Futungo: ['No Futungo a brisa chega primeiro.', 'Daqui o Mussulo parece perto.'],
  Cacuaco: ['Cacuaco tem mar, sal e peixe seco.', 'O melhor cacusso? Vem a Cacuaco provar.'],
  'Hoji-ya-Henda': ['No Hoji-ya-Henda até a rua vende.', 'Entraste com pressa? Sais com sacos.'],
  Cuca: ['Na Cuca o táxi enche num instante.', 'Desce na Cuca e pergunta por mim.'],
  Precol: ['Na Precol há sempre uma bola na rua.', 'Aqui joga-se descalço e ganha-se.'],
  'Triângulo': ['Três caminhos e um só engarrafamento.', 'No Triângulo, erra a saída e dás a volta.'],
  'Nelito Soares': ['No Nelito ainda se joga à porta.', 'Aqui o dominó tem hora marcada.'],
  Calemba: ['Aqui a rua conhece-te pelo passo.', 'No Calemba o vizinho é meio parente.'],
  'Mártires': ['Nos Mártires cada rua tem número.', 'Rua doze, casa quatro. É só bater.'],
  Benfica: ['O artesanato vende-se à beira da estrada.', 'Uma máscara ou um pensador? Leva os dois.'],
  Talatona: ['Muro alto e relva cortada.', 'Em Talatona até a poeira pede licença.', 'Aqui o café custa um almoço.'],
  Mabor: ['A fábrica deu o nome ao bairro.', 'No Mabor, quem não vende conserta.'],
  'Patrício': ['Aqui a vizinha sabe antes de ti.', 'No Patrício a porta está sempre no trinco.'],
  'Terra Nova': ['Na Terra Nova há sempre um trumuno.', 'Aqui o campo é de terra e o golo é de ouro.'],
  'Bairro Popular': ['No Popular a farra é na rua.', 'Cadeira cá fora, coluna alta: é o Popular.'],
  Cassequel: ['No Cassequel cada beco tem um atalho.', 'Segue o cheiro da ginguba e chegas.'],
  'Cazenga Popular': ['Aqui a panela é grande porque a gente é muita.', 'No Cazenga, bom dia diz-se duas vezes.'],
  'Tala-Hady': ['Aqui a escola enche cedo.', 'No Tala-Hady há sempre quem ajude.'],
  Palanca: ['No Palanca a rumba toca alto.', 'Aqui falam-se três línguas na mesma frase.'],
  Golfe: ['No Golfe ninguém joga golfe!', 'Golfe? Aqui só se for com bola de meia.'],
  Camama: ['No Camama cresce casa todos os dias.', 'Blocos, areia e fé: assim se faz o Camama.'],
  Mulenvos: ['Aqui o vento vem de longe.', 'Nos Mulenvos o céu é maior.'],
  'Golfe II': ['A rua acaba, a conversa não.', 'Golfe dois: longe de tudo, perto de todos.'],
  'Nova Vida': ['Aqui as ruas têm número e sossego.', 'Relva, silêncio e um gerador ao fundo.'],
  Viana: ['Viana é longe, mas tem de tudo.', 'Em Viana há fábrica e há comboio.', 'Saio de Viana às cinco para chegar às oito.'],
  'Via Expressa': ['Aqui é só passar. Cuidado!', 'Usa a pedonal! Estes não travam.'],
  Bita: ['No Bita cada mês nasce uma rua.', 'Aqui o terreno ainda tem capim e sonho.'],
  'Estádio 11 de Novembro': ['Quando Angola joga, isto enche.', 'Aqui já gritei até ficar sem voz.'],
  Sequele: ['O Sequele é calmo. Até demais.', 'Sequele: o vizinho novo leva sempre bolo.'],
  Zango: ['Zango um, dois, três ou quatro? Diz lá.', 'No Zango a banda é nova e o abraço é antigo.', 'Aqui todos ajudam a levantar a parede.'],
};

// ---------- Elogiar ----------
export const ELOGIO = {
  diz: ['Essa roupa está bala. Quem te veste?', 'Tens cara de quem trabalha.', 'Que sorriso bonito!', 'Tens banga, hã? Vê-se de longe.', 'Gosto da tua calma.', 'Pareces artista. Já te vi na televisão?', 'Contigo a rua fica mais alegre.', 'Que cabelo bem tratado!', 'Tens bom coração. Vê-se logo.'],
  dizKota: ['Mô kota, que elegância!', 'Esta rua respeita-o muito, mô kota.', 'A idade só lhe deu classe.', 'Quero chegar assim à sua idade!'],
  sim: ['Aiué, fico sem jeito! Obrigad[a|o].', 'Ouviram? {Ela|Ele} é que disse!', 'Ganhei o dia, {mana|mano}.', 'Obrigad[a|o]. Já dá para a semana.', 'Ya, eu sei. Mas diz outra vez.', 'Para com isso, que eu coro.', 'Assim até trabalho melhor!'],
  kota: ['Ai, {filha|filho}, se me visses há vinte anos!', 'Obrigad[a|o]. Os ouvidos gostaram.', 'Tens boca de mel.', 'Isso é para eu te dar almoço?'],
  frio: ['Obrigad[a|o]. E o que queres vender?', 'Está bem. Mas elogio não paga renda.', 'Tá, tá. Tens lábia.'],
};

// ---------- Brincar: [pergunta ou piada, remate] ----------
export const PIADAS = [
  ['Quando é que o candongueiro está cheio?', 'Nunca. Falta sempre um!'], ['Qual é o bicho mais pontual de Luanda?', 'O galo do vizinho. Vem duas horas antes!'],
  ['O que disse o buraco ao pneu?', '«Entra, a casa é tua.»'], ['O que disse o gerador à luz?', '«Vai lá, que eu faço barulho.»'],
  ['Porque é que o funge não vai à praia?', 'Porque já é bom sem areia!'], ['Como se conhece um kota?', 'Diz «já vou» e fica duas horas.'],
  ['O elevador é como o meu primo.', 'Amanhã é que começa a trabalhar!'], ['Qual é o desporto da Mutamba?', 'Correr atrás do táxi!'],
  ['Porque é que a ginguba foi à escola?', 'Para deixar de ser casca!'], ['O meu carro é ecológico.', 'Passa mais tempo parado do que a andar!'],
  ['O que disse a maré à Marginal?', '«Volto já.» E volta sempre!'], ['O médico mandou-me fugir do sal.', 'Agora fujo do mar!'],
  ['Sabes a dieta do fim do mês?', 'Só se come com os olhos!'], ['O meu despertador é forte.', 'É a vizinha, com coluna nova!'], ['Porque é que o pneu foi ao médico?', 'Andava em baixo!'], ['O que faz a zungueira na Lua?', 'Vende água. Lá não há!'], ['Qual é o cúmulo da pressa?', 'Empurrar o táxi cheio!'], ['Porque é que o mar é salgado?', 'Os peixes não sabem cozinhar!'], ['O que é que cai em pé e corre deitado?', 'A chuva na Mutamba!'], ['O meu carro fala muito.', 'Faz barulho em todas as línguas!'], ['Porque é que o galo canta de olhos fechados?', 'Já sabe a letra!'], ['Qual é o peixe que mais cresce?', 'O que fugiu!'],
];
export const RI = {
  sim: ['Ahahah! Essa vou contar em casa!', 'Aiué, a minha barriga! Pára!', 'Eh eh eh! Vai para a rádio!', 'Boa! Ganhei o dia.', 'Ahah! Tens mais?', 'Pára, que já me dói a cara!', 'Ahah! Essa é da tua avó, não é?'],
  meio: ['Eh… já ouvi pior.', 'Hum. Ri-me por dentro.', 'Essa é do tempo do meu avô.', 'Contada pelo meu tio tinha mais graça.'],
  nao: ['…Era para rir?', 'Aka! Vai mas é estudar.', 'Não percebi. Explica lá.', 'Guarda essa para a tua prima.', 'Ri tu primeiro, que eu vou atrás.'],
  repete: ['Essa já me contaste.', 'Outra vez a mesma? {Mana|Mano}…'],
};

// ---------- Provocar ----------
export const PROVOCA = {
  diz: ['Sai da frente, que ocupas o passeio!', 'Tanta banga e o sapato sujo?', 'Andas tão devagar! Pareces cágado.', 'Falas muito e não dizes nada.', 'Vestiste-te às escuras?', 'Esse penteado perdeu uma aposta?', 'Até o cágado já te passou.'],
  ri: ['Ahah! Já te viste ao espelho?', 'Falou {a rainha|o rei} da banga!', 'Tens graça. Pouca, mas tens.', 'Olha quem fala!', 'Boa! Levaste a tarde a pensar nessa?'],
  calmo: ['Quem discute é porque não almoçou.', 'Não vou nisso. Passa bem.', 'Palavras leva-as o vento.', 'Hoje não me tiras a paz.', 'Vai com calma, que o calor é para todos.'],
  zanga: ['Repete isso na minha cara!', 'Estás a falar com quem?', 'Xé! Tu não me conheces!', 'Não tenho medo de boca grande!', 'Vais engolir isso!'],
  zanga2: ['Chega! Agora é a sério!', 'Acabou a conversa. Bora!', 'Quem me procura encontra-me!'],
  medo: ['Não quero makas. Deixa-me passar.', 'Tá bem, tá bem! Já vou.', 'Por favor, só vou para casa.'],
  kota: ['A tua mãe sabe que falas assim?', 'Eu rezo por ti, {filha|filho}. De longe.', 'Já vi muito valente cair.'],
  gozo: ['Ficaste sem resposta?', 'Então? Comeste a língua?'],
};
// Meio da discussão: acalmar ou deitar lenha
export const ACALMA = { diz: ['Desculpa. Falei sem pensar.', 'Calma, estava a brincar.', 'Tens razão. Deixa lá.'], sim: ['Está bem. Mas brincadeira tem hora.', 'Pronto. Cada um na sua paz.', 'Desta vez passa.'], nao: ['Agora pedes desculpa?', 'Vai, antes que me arrependa.'] };

// ---------- Dar kumbu ----------
export const KUMBU = {
  sim: ['Deus te aumente, {mana|mano}.', 'Obrigad[a|o]! Não me esqueço.', 'Aiué, chegou na hora certa.', 'Estamos juntos. Um dia pago-te.', 'Deus te pague, {filha|filho}.', 'Hoje o meu jantar é por tua conta!'],
  nao: ['Obrigad[a|o], mas dá a quem precisa mais.', 'Eu ainda bumbo. Dá à dona da esquina.', 'Kumbu sem trabalho? Não, obrigad[a|o].', 'Compra antes um pão e reparte.', 'Guarda, que o mês ainda vai a meio.'],
  muito: ['Tanto? {Mana|Mano}, assim choro.', 'É para a escola do meu cassule! Obrigad[a|o]!', 'Nem sei o que dizer. Dá cá um candando.'],
};

// ---------- Fotografia e dança ----------
export const FOTO = {
  sim: ['Bora! Apanha o meu lado bom.', 'Espera, deixa-me arranjar a roupa.', 'Uma foto? Bora!', 'Só se depois me mostrares.', 'Junta-te, que me cortas a cabeça!', 'Bora! Mas conta até três.'],
  kota: ['Espera, que ponho o lenço direito.', 'Tenho de ficar quiet[a|o]? Já está?'],
  nao: ['Hoje não, que estou com má cara.', 'Não gosto de fotos. Tira ao mar.', 'Desculpa, a trabalhar não.'],
  fim: ['Ficou bala! Manda-me.', 'Que banga! Vou pôr na parede.', 'Outra! Eu pisquei!', 'Aqui até o prédio ficou bonito.', 'Parecemos família. Gostei.', 'Esta vai para a sala da minha mãe.'],
};
export const DANCA = {
  sim: ['Só uma música, e com respeito.', 'Agora? Aqui na rua? Bora!', 'Se me pisares, pagas o sapato.', 'Já estava a bater o pé!', 'Dá cá a mão. Eu ensino-te um passo.'],
  kota: ['Eu ganhei concursos de rebita!', 'Devagarinho, por causa dos joelhos.'],
  nao: ['Hoje não, {mana|mano}.', 'Agora não, que estou a vender.', 'Dançar sem música? Não dá.', 'Fica para sexta.', 'Hoje os pés estão de folga.'],
  bom: ['Xé! Tu tens carga nesses pés!', 'Isso é que é dançar!', 'Aiué, há bué que não dançava!', 'Contigo dançava até de manhã!'],
  mau: ['Pisaste-me três vezes. Mas gostei.', '{Mana|Mano}, o teu pé é surdo.', 'Digamos que foi um ensaio.', 'O ritmo ia para ali e tu para acolá.'],
};

// ---------- Direcções ----------
export const VIA = {
  abre: ['Olha, é fácil.', 'Sei, sim. Ouve bem.', 'Hum, deixa ver… Já sei.', 'Perguntaste à pessoa certa.', 'Chegas num instante.', 'Isso é fácil. Vê só.'],
  fecha: ['Não há como te perderes.', 'Se te perderes, pergunta outra vez.', 'Vai pela sombra.', 'Já te marquei no mapa.', 'Diz que vais da parte [da|do] {eu}.', 'Quando sentires o cheiro a peixe, passaste.'],
  perto: ['É já aqui ao lado!', 'Está mesmo aí à frente, {mana|mano}.'],
  longe: ['Ainda é longe. Vai de candongueiro.', 'A pé? Leva água, que é longe.', 'É longe. Chama um piloto.', 'Leva um pão para o caminho!'],
  nao: ['Para esses lados não ando.', 'Nunca lá fui. Pergunta a um piloto.'],
};

// ---------- Ofícios: primeira palavra e conversa sobre o trabalho ----------
export const OFICIO = {
  venda: { abre: ['Chega aqui, {freguesa|freguês}. Está fresquinho!', 'Leva dois, faço-te bom preço.', 'Ainda não estreei hoje. Ajuda só.', 'Olha à vontade, mas não apertes a fruta!', 'Prova primeiro, paga depois.', 'Hoje está tudo fresco, {filha|filho}.'], conta: ['Ando com esta bacia desde as seis.', 'Quem não canta não vende.', 'Quando uma não vende, as outras ajudam.', 'Com esta bacia já formei dois filhos.', 'A minha freguesa mais velha faz noventa.', 'De manhã vendo caro, à tarde vendo tudo.'], obrigado: ['Obrigada, {filha|filho}. Volta sempre!', 'Kuia bué, vais ver!', 'Deus te pague, {freguesa|freguês}.', 'Toma mais uma, de oferta.', 'Estreaste o meu dia! Vai com sorte.'], fecha: ['Já arreei tudo, {mana|mano}.', 'Assim nem ganho para a água.', 'Já chega de regatear. É esse o preço!'] },
  kinguila: { abre: ['Pssiu! Chega aqui. Vais trocar?', 'Hoje o câmbio está bom.', 'Senta à sombra. Dinheiro conta-se com calma.', 'Quanto queres trocar, {mana|mano}?'], conta: ['Kínguila é quem espera. E eu espero.', 'O dólar sobe, a vida também.', 'Nota rasgada não aceito.', 'Sei o câmbio antes da rádio.', 'Conto notas até a dormir.'], conto: ['Conta à minha frente. Não quero makas.', 'Conta duas vezes, que é para os dois.'] },
  engraxador: { abre: ['Vai um brilho, {mana|mô kota}?', 'Esse sapato pede socorro.', 'Dois minutos e sais com banga.', 'Põe o pé aqui. É já!'], conta: ['O sapato diz tudo da pessoa.', 'Primeiro o pó, depois a graxa, no fim o lustro.', 'Já engraxei um noivo atrasado.', 'Vejo a rua toda de baixo para cima.'] },
  lavador: { abre: ['Lavo já, {mana|mô kota}? Mil, e brilha.', 'Esse ruca traz meia banda em cima.', 'Quinhentos só, para abrir o dia.', 'Deixa aí e vai dar uma volta.'], conta: ['Se vier o fiscal, o balde não é meu.', 'Começa-se por cima. A água desce sozinha.', 'Lavo carros e ando de candongueiro.', 'Já achei uma aliança debaixo do banco.'] },
  roboteiro: { abre: ['Olha o carro! Com licença!', 'Diz o peso, que eu digo o preço.', 'Cinco caixas? Com este sol?', 'Levo já! Para onde é?'], conta: ['Este carro fui eu que fiz.', 'O segredo é o equilíbrio.', 'Já levei um sofá com a dona em cima.', 'De manhã carrego, à tarde conto.'] },
  saldo: { abre: ['Saldo! De duzentos, de quinhentos!', 'Queres falar com alguém? Leva saldo.', 'Raspa só e fala logo!', 'Estás sem saldo? Resolvo já.'], conta: ['Vendo conversa em cartões.', 'No fim do mês só dão toque.', 'À noite é que toda a gente quer saldo.'] },
  trancista: { abre: ['Senta e não mexas a cabeça.', 'Esse cabelo pede obra, {mana|mano}.', 'Hoje faço-te uma coroa.'], conta: ['Trança fina leva o dia, mas dura um mês.', 'A mão trabalha e a boca também.', 'Cada trança leva um mujimbo.'] },
  damas: { abre: ['Senta, {menina|puto}. Aqui não há pressa.', 'Xiu! Ele está a pensar.', 'Queres jogar ou dar palpite?'], conta: ['Já comi duas tampinhas e nada de almoço.', 'Ganho-lhe desde o ano passado.', 'Nas damas, quem se cala está a perder.', 'Este tabuleiro é mais velho do que tu.'] },
  pescador: { abre: ['Fala baixo, que o peixe ouve.', 'Hoje não pica nada.', 'Senta-te. Mas sem barulho.'], conta: ['A baía não gosta de barulho.', 'O carapau é como o kumbu: vem e vai.', 'Pesco desde canuco, com o meu avô.', 'O maior peixe é sempre o que fugiu.'] },
  seguranca: { abre: ['Boa. Vem tratar de quê?', 'Pode falar, mas não encoste à porta.', 'Está tudo em ordem por aqui.'], conta: ['Doze horas em pé. Que sono.', 'Conheço toda a gente que entra aqui.', 'Faço cara séria, mas penso no almoço.', 'De noite conto estrelas para não dormir.'] },
  estudante: { abre: ['Diz rápido, que tenho aulas na faculdade.', 'O professor ainda não chegou. Diz lá.', 'Emprestas-me uma caneta?'], conta: ['Tenho frequência amanhã. Aiué.', 'Estudo engenharia. Quero fazer pontes.', 'O estágio é bonito, mas cansa.', 'Decorei tudo ontem. Já esqueci metade.', 'Estudo no táxi. É a minha biblioteca.'] },
  varredora: { abre: ['Bom dia. Olha os pés, que estou a varrer.', 'Cuidado, não pises o monte!', 'Passa, {filha|filho}, mas pela beira.'], conta: ['Varro às cinco, às seis já está igual.', 'A rua é de todos. Eu só arrumo.', 'Um dia achei mil Kz. Eram meus!'] },
  quintal: { abre: ['Entra, {filha|filho}. A panela é grande.', 'Já comeste? Não mintas.', 'Lava as mãos e senta-te.'], conta: ['O segredo do funge é o braço.', 'Aqui janta quem chega.', 'Sobra sempre para mais um.'] },
  musico: { abre: ['Abre a roda, abre a roda!', 'Esse pé já bate. Entra!', 'Bate palmas, que falta gente!'], conta: ['Esse toque inventei-o eu!', 'A coluna é emprestada, a alegria é nossa.', 'Aprendi a tocar em latas de leite.'] },
  corredor: { abre: ['Dá só um segundo… uff. Diz.', 'Se paro, arrefeço. Fala depressa!', 'Corre comigo e vai falando!'], conta: ['Corro cinco quilómetros e como por dez.', 'De manhã a Marginal é de quem corre.', 'O mais difícil é sair da cama.'] },
  kupapata: { abre: ['Deixo-te mesmo no portão, {mana|mô kota}.', 'Capacete na cabeça, que há controlo.', 'Para onde é, {mana|mano}?'], conta: ['Rua alagada não entro.', 'Conheço atalhos que o mapa não tem.', 'O trânsito é dos outros. Eu passo.'] },
  policia: { abre: ['Documentos em dia? Boa viagem.', 'Circule, {senhora|senhor}. Está tudo calmo.', 'Boas. Precisa de ajuda?'], conta: ['Se vir alguma coisa, avise.', 'Conduza devagar.', 'Hoje a rua está calma.'] },
  lotador: { abre: ['Mutamba, Mutamba! Falta um!', 'Encosta, que este sai já!', 'Precisas de táxi ou de conversa?', 'Vais para onde? Arranjo-te lugar!'], conta: ['Carro cheio, duzentos para mim.', 'Esta placa é o meu escritório.', 'Tenho mais voz que muito cantor.', 'Conheço os motoristas todos pelo nome.'] },
  barbeiro: { abre: ['A seguir és tu! Degradê ou só aparar?', 'Senta. Tenho mão leve.', 'Esse corte já pede reforma.'], conta: ['Nesta cadeira já se fez um casamento.', 'No primeiro dia de aulas corto de graça.', 'O segredo é a mão leve.', 'Já cortei o cabelo a três gerações.'] },
  grelha: { abre: ['Chega, chega! O carapau está no ponto.', 'O cheiro é de graça. O peixe não.', 'Falta um bocadinho. Espera só!'], conta: ['O molho é da minha avó.', 'Carvão bom e peixe fresco. Mais nada.', 'Quem vira o peixe cedo, estraga o peixe.', 'Quem sente o cheiro já não vai embora.'] },
  pneus: { abre: ['Pneu, câmara, remendo! Que se passa?', 'Esse carro vinha a coxear.', 'Pára aí, que te vejo o pneu.'], conta: ['Os buracos da rua são meus sócios.', 'Já tirei um garfo de um pneu.', 'O compressor é velho, mas trabalha.', 'De noite é que aparecem os furos.'] },
  ardina: { abre: ['Olha a Folha do Cacimbo! Fresquinha!', 'Jornal, {mana|mô kota}? É só duzentos.', 'Já sabes a última? Está na Folha!'], conta: ['Vendo as notícias e leio-as primeiro.', 'Notícia boa vende menos.', 'Começo às cinco. A notícia não dorme.'] },
  fe: { abre: ['A paz, {irmã|irmão}. Entra, há lugar.', 'Hoje o coro está bonito.', 'A paz contigo. Vieste cantar?'], conta: ['Domingo sem igreja não é domingo.', 'Depois do culto há almoço. Aparece.', 'Quem canta reza duas vezes.'] },
  modelo: { abre: ['Para a fotografia, este lado é melhor.', 'Também vieste ver o pôr-do-sol?', 'Gostas do pano? É samakaka, do Sul.', 'Espera, que o vento está a favor!'], conta: ['Ser modelo é esperar.', 'Desfilei primeiro na sala da minha avó.', 'Toda a gente vê a roupa. Eu sinto o alfinete.', 'De dia faço contas, à tarde faço poses.', 'Esta roupa fui eu que cosi.'] },
  fotografo: { abre: ['Afasta-te um bocado, que me tapas o sol.', 'Queres uma fotografia? Faço-te preço.', 'A luz está boa. Bora!', 'Chega-te mais à direita.'], conta: ['O segredo é a luz. E a bateria.', 'Em casamentos já vi muito bolo.', 'Toda a gente tem um lado bom.', 'O pôr-do-sol não repete a pose.'] },
  esplanada: { abre: ['Se há cadeira livre, há conversa.', 'Estamos aqui desde cedo.', 'Chega-te à sombra, {mana|mano}.', 'Senta-te connosco. Há lugar.'], conta: ['Trabalho cedo para descansar à tarde.', 'Desenho casas. Todos pedem varanda.', 'Vendo viagens, mas a melhor é esta.', 'Tenho um salão na Maianga.', 'Vim por dez minutos. Já lá vão duas horas.'] },
};

// ---------- Novidade pedida a quem está ocupado, despedidas, sem conversa ----------
export const ADEUS = { bom: ['Vai com Deus, {mana|mano}.', 'Estamos juntos!', 'Até já, {nome}. Aparece!', 'Vai pela sombra!', 'Beijinho à família.', 'Tá-se. Cuida-te.', 'Vai e volta!', 'Fica na paz, {nome}.', 'Malembe-malembe, {mana|mano}.'], neutro: ['Tá bem. Até logo.', 'Ya, fica bem.', 'Passa bem.', 'Então vai lá.', 'Até à próxima.', 'Vá, tchau.'], mau: ['Já vais tarde.', 'Hum. Adeus.', 'E não voltes tão cedo.', 'Boa viagem. E demora-te.'] };
export const OCUPA = ['Agora não posso, {mana|mano}.', 'Outra hora, está bem?', 'Desculpa, vou bazar.', 'Por hoje já chega de conversa!', 'Deixa-me trabalhar, senão não almoço.', 'Tenho o táxi à espera!', 'Estou com pressa, desculpa.', 'A minha mãe está a chamar-me.', 'Logo conversamos melhor.'];
export const ESPERA = ['Então? Perdeste a língua?', 'Se não dizes nada, vou andando.', 'Vamos ficar a olhar um para o outro?', 'Hum? Estás a pensar?', 'Ficaste sem bateria?'];

// ---------- Quem te conhece, ao passar ----------
export const PASSA = { bom: ['{nome}! Comé?', 'Olha {a|o} {nome}!', 'Estamos juntos, {nome}!', 'Boa, {nome}! Tudo na paz?', '{nome}, passa lá em casa!', 'Comé, {nome}? Há bué que não te via!', '{nome}! Hoje há farra?', 'Força aí, {nome}!', 'Olha quem é {ela|ele}!'], mau: ['Xé, lá vem ess{a|e} outra vez.', 'Cuidado, que ess{a|e} empurra.', 'Hum. Muda de passeio.', 'Não me esqueci, ouviste?', 'Vai pelo outro lado, vai.', 'Eu conheço essa cara.'] };

// ---------- Reacções ----------
export const REAGE = {
  encontrao: ['Ei! Olha por onde andas!', 'Aka! O passeio não é só teu!', 'Então? Eu também existo!', 'Cuidado, {mana|mano}!', 'Xé! Com calma!', 'Pediste licença? Não ouvi.', 'Tens pressa? Levanta-te mais cedo!', 'Ai! Isso era o meu braço!', 'Olha os ovos! Cuidado!', 'Assim nem chego inteir[a|o].'], encontraoKota: ['Ai, {filha|filho}, devagar!', 'No meu tempo pedia-se licença.', 'Ai, os meus ossos!', 'Respeita os cabelos brancos!'], encontraoBom: ['Opa, {nome}! Não faz mal.', 'Calma, {nome}, há passeio para todos.', 'És tu, {nome}? Passa, passa.'],
  susto: ['Mamã! Quase me matava!', 'Está doid{a|o}?!', 'Isto é passeio, não é pista!', 'Aiué, o meu coração!', 'Vai aprender a conduzir!', 'Quem te deu a carta?!', 'Travões, {mana|mano}! Travões!', 'Vi a vida toda a passar!', 'Isso tem travão ou não?'], fuga: ['Corre, corre!', 'Aiué, mamã!', 'Foge, wi!', 'Socorro!', 'Xé, vamos bazar!', 'Não olhes para trás!', 'Por ali, por ali!', 'Lá ficou a chinela!'], esconde: ['Baixa-te!', 'Quieto, que ele não nos vê.', 'Eu não estou aqui, não estou aqui…', 'Xiu! Nem respires.'],
  queda: ['Ché! Caiu feio.', 'Está tudo bem aí?', 'Ai, Jesus! Alguém ajude!', 'Dêem espaço!', 'Viste? Do nada!', 'Dá-lhe a mão!', 'Aiué! Essa até a mim doeu!', 'Não mexam! Primeiro, respirar!'], brilho: ['Xé, que sapato é esse?', 'Essa banga toda é para quem?', 'Olha o brilho! Cega qualquer um.', 'Hoje estás no ponto, {mana|mano}!', 'Vais a um casamento?', 'Assim paras o trânsito!'],
  tiros: ['Isso foi tiro!', 'Todos para dentro!', 'Baixem a cabeça!'],
  filma: ['Vai já para o grupo da família!', 'Ninguém vai acreditar!', 'Filma, filma!', 'Xé, estás a ver isto?!', 'Hoje já tenho vídeo!', 'Espera, não gravei! Repete!', 'Isto vai para a rádio!', 'Grava deitado, não de pé!'], plateia: ['Ché! O que se passa ali?', 'Alguém chame a mãe deles!', 'Vocês não têm vergonha?', 'Separem isso!', 'Chega! Isso não leva a nada!', 'Por causa de quê, afinal?', 'Dêem as mãos e acabou!'],
  ajuda: ['Calma, calma. Estou aqui.', 'Consegues mexer as pernas?', 'Respira. Já passou.', 'Deixem respirar!', 'Alguém traga água!', 'Devagar. Dá cá a mão.', 'Sabes como te chamas?'], ajudado: ['Obrigad[a|o]… acho que estou bem.', 'Ai, as minhas costas. Obrigad[a|o].', 'Já estou bem. Que vergonha.', 'Já passou. Obrigad[a|o], família.', 'Fico a dever um almoço.'], levanta: ['Ai… o que foi isto?', 'Aiué, o meu joelho!', 'Quem apagou a luz?', 'Isto vai deixar marca.', 'Estou inteir[a|o]? Acho que sim.', 'Quem pôs o chão aqui?'],
  testemunha: ['Está lá? É da polícia?', 'Alô? Mandem alguém, depressa!', 'Sim, aqui na rua! Vi tudo!', 'Estou a ver tudo daqui!'], testemunhaFim: ['Já vêm a caminho.', 'Está avisado. Não me metam nisto.', 'Pronto. Agora é com eles.'], cala: ['Pronto, já desligo! Não vi nada.', 'Foi engano, senhor agente.', 'Já desliguei! Vê, vê!'],
  cao: ['Olha o cão, que bonito!', 'Esse morde ou só promete?', 'Ó bicho, anda cá!', 'Olha a cauda dele! Que alegria.'], buzina: ['Já ouvi, já ouvi!', 'Buzina não abre caminho!', 'Passa por cima, se conseguires!', 'Calma! Também eu tenho pressa!'], tosse: ['Tanta poeira, meu Deus.', 'Cof, cof! Que poeirada!'],
  luzfoi: ['Ché! A luz foi outra vez!', 'Quem tem vela?', 'Liga o gerador, vizinho!', 'Lá se foi a novela!', 'Cuidado com o degrau!'], luzveio: ['A luz veio!', 'Liga já a arca!', 'Aleluia, há luz!', 'Voltou! Carrega os telefones!', 'Palmas para a luz!'],
};

// ---------- Falas soltas de quem passa ----------
export const SOLTAS = {
  jovem: ['Comé, mô kamba? Tudo na paz?', 'Tou bué fobado. Vamos comer.', 'Espera, tou a chegar.', 'Não arranjes makas, wi.', 'Logo há trumuno no campo.', 'Quem tem carregador? Tou sem bateria.', 'Ya, já te mandei a localização.', 'Hoje vou dripar bonito.', 'A prova é amanhã? Aiué.', 'Vou bazar, wi. Isto está quente.', 'Tou a juntar para uns ténis novos.', 'O meu som já saiu. Ouve lá!', 'Quem joga logo? Falta guarda-redes.', 'Só mais um episódio, dizia eu…', 'A rede caiu outra vez!', 'Hoje o cabelo saiu-me bem.', 'Tou sem saldo e com bué de assunto.'],
  adulto: ['Este engarrafamento come-me a vida.', 'O banco fecha às três!', 'Já deixei o currículo em dez sítios.', 'Mana, a que horas passa a cisterna?', 'Amanhã é dia de propina. Aiué.', 'A arca descongelou outra vez.', 'Vou buscar o cassule à escola.', 'Arranjei emprego! Começo segunda!', 'O tomate subiu outra vez.', 'Assim janto na paragem.', 'Deixei o arroz ao lume!', 'Onde é que eu pus a chave?', 'Falta só o reboco e mudo-me.', 'O pedreiro disse sexta. Qual sexta?', 'Quem me dera uma hora de silêncio.', 'A reunião passou para amanhã. Que alívio!', 'O meu cunhado voltou. Com malas.'],
  kota: ['Estas pernas já andaram muito.', 'No meu tempo isto era tudo capim.', 'Devagar se chega ao mufete.', 'Menino, dá-me o braço até à esquina.', 'A brisa vem do mar. Que bom.', 'Todos com pressa, ninguém chega.', 'Quem anda devagar vê mais.', 'Antigamente conhecia-se a rua toda.', 'A minha bengala sabe o caminho.', 'Um chá e fico como nov[a|o].'],
  noite: ['Ouves o som? É ali para dentro.', 'Vamos, que o último táxi já passa.', 'Olha onde pisas, que falta a tampa.', 'Boa noite para conversar.', 'Amanhã é que eu me arrependo.', 'Já é tarde. Bora para casa.', 'Olha a Lua! Está enorme.', 'Quem ficou com a chave do portão?', 'O som ainda não parou.', 'Vamos pela rua com luz.'],
};

// ---------- Balões de quem conversa: pequenas conversas inteiras ----------
export const PARES = [
  ['Viste o jogo ontem?', 'Nem me fales. O árbitro nem veio.', 'Veio sim. Só não viu nada.'], ['A luz já voltou lá em casa?', 'Voltou. Mas veio de visita.', 'Então já foi outra vez?'],
  ['Pagaste a kixikila?', 'Paguei. Este mês é da tia Zita.', 'Ela já anda a escolher o pano!'], ['O teu primo arranjou emprego?', 'Arranjou! Começa segunda.', 'Graças a Deus!'],
  ['Como se chega ao Benfica daqui?', 'Com paciência.', 'E água.'], ['Cozinhaste o quê hoje?', 'Calulu de peixe.', 'Então hoje almoço contigo.', 'Nem perguntaste!'],
  ['Já viste o preço do pão?', 'Vi. Agora como devagar.'], ['O cobrador ficou com o meu troco.', 'Quanto?', 'Cem. Mas é o princípio!'],
  ['Vão casar! A família aceitou.', 'Xé! E o alambamento?', 'Doze grades, dois panos e um cabrito.', 'Boa sorte!'], ['Tás a emagrecer?', 'É do candongueiro. Vou sempre apertado.'],
  ['Esse sapato é novo?', 'É do fardo, mas não digas nada.', 'A rua toda já ouviu.'], ['O miúdo passou de classe?', 'Passou com catorze!', 'Esse vai longe. Sai à mãe.'],
  ['Domingo há mufete na Ilha.', 'Quem paga?', 'Quem perguntou.'], ['Ouviste o barulho ontem?', 'Era o gerador do vizinho.', 'Pensei que era o fim do mundo.', 'Também eu. Até rezei.'],
  ['O chefe quer-me lá às sete.', 'E tu a que horas chegas?', 'Às sete saio de casa.'], ['Já foste à escola do teu filho?', 'Fui. Dizem que ele fala muito.', 'Sai a ti, né?'],
  ['Vais ao óbito logo?', 'Vou. Levo a minha cadeira.', 'Leva duas. Eu vou contigo.'], ['A água veio hoje?', 'Veio às quatro da manhã.', 'E tu acordaste?', 'Dormi ao pé da torneira.'],
  ['Quanto é que ele pediu pelo carro?', 'Dois milhões.', 'Com motor ou sem motor?'], ['Queres boleia?', 'O teu carro anda?', 'Se empurrares, anda.'],
  ['Estás a rir de quê?', 'Do teu chapéu.', 'Isto é moda!', 'De que ano?'], ['A tua avó está melhor?', 'Está. Já ralha com todos.', 'Então está curada.'],
  ['Compraste os livros?', 'Dois. O outro fica para o mês que vem.'], ['Hoje danças?', 'Eu danço todos os dias.', 'Digo fora da cozinha!'],
  ['O mar hoje está bravo.', 'Então o peixe vai estar caro.', 'E a conversa do peixeiro também.'], ['Perdeste a chave outra vez?', 'Eu não. Ela é que saiu sem mim.'],
  ['Aquele ali não é o Nando?', 'É. Finge que não viste.', 'Porquê?', 'Devo-lhe quinhentos.'], ['Ganhei no dominó!', 'A quem?', 'Ao meu sogro.', 'Então perdeste, wi.'], ['Emprestas-me mil?', 'Até quando?', 'Até eu ter.', 'Então é presente.'], ['O teu carro já está pronto?', 'Está. Só falta o motor.', 'Então está quase!'], ['Já foste ao ginásio?', 'Já paguei.', 'E já foste?', 'Uma coisa de cada vez.'], ['A minha filha quer ser pilota.', 'De mota ou de avião?', 'De avião!', 'Então guarda-me um lugar.'], ['Fizeste o bolo?', 'Fiz. Saiu baixinho.', 'Chama-lhe bolacha.'], ['Ele disse que vinha já.', 'Já, já ou só já?', 'Só já.', 'Então senta-te.'], ['Ouviste o mujimbo?', 'Qual?', 'Não posso dizer.', 'Então porque começaste?'], ['Este telefone é novo?', 'É. Já só falta pagar.'], ['O galo da vizinha sumiu.', 'E domingo cheirava a caldo…', 'Cala-te! Vem aí a vizinha.'], ['O que dizes ao patrão?', 'Que o táxi avariou.', 'Outra vez?', 'É um táxi muito velho.'], ['Já sabes conduzir?', 'Sei. Só não sei travar.', 'Então vou a pé.'], ['Arranjaste casa?', 'Arranjei. Tem vista.', 'Para onde?', 'Para a casa do vizinho.'], ['Quem ganhou a discussão?', 'A minha sogra.', 'E tinha razão?', 'Nem precisa.'], ['Vais ao casamento sábado?', 'Vou. Já nem janto na sexta.'], ['O teu irmão ainda canta?', 'Canta. No banho.', 'E a rua ouve?', 'A rua pede para parar.'], ['Que horas são?', 'Quase cinco.', 'Quase antes ou quase depois?'],
];
export const ZANGA = [['Isso é meu lugar!', 'Tem o teu nome escrito?', 'Tem a minha cadeira em cima!'], ['Tu disseste às três!', 'Três e pouco!', 'São cinco!'], ['A tampinha estava ali!', 'Estava nada! Tu sopraste!'], ['Paga o que deves!', 'Pago sexta!', 'Já disseste isso três vezes!'], ['Esse troco está errado!', 'Conta outra vez!', 'Já contei três vezes!'], ['Tu estavas atrás de mim!', 'Atrás de ti estava o cão!'], ['Riscaste o meu carro!', 'Qual risco? São todos teus!']];
export const MESA = [['Joga, homem!', 'Estou a pensar.', 'Assim nasce o meu neto.'], ['Comi-te duas!', 'Era de propósito.', 'Claro que era.'], ['Quem perde paga a gasosa.', 'Então vai já buscá-la.'], ['Isso é batota!', 'Isso é experiência, puto.'], ['Dobrei!', 'Fiquei sem pedras boas.', 'Chora baixinho.'], ['De quem é a vez?', 'É tua desde ontem.'], ['Passaste outra vez?', 'Passei. E vou passar férias.'], ['Essa pedra é tua?', 'Era. Agora é da mesa.']];
export const TRANCAS = [['Ai! Puxaste!', 'Beleza dói, filha.'], ['Ainda falta muito?', 'Só metade.', 'Disseste isso há uma hora!'], ['Sabes quem vai casar?', 'Conta já!', 'A filha da dona Fefa!'], ['Fininhas ou grossas?', 'Fininhas. Tenho o dia todo.', 'Mas eu não!'], ['Quero igual à da fotografia.', 'A da fotografia tem mais cabelo.', 'Então faz milagre!'], ['Está muito apertado!', 'É para durar o mês todo.']];
export const VIZINHAS = [['A Marlene já não vem à kixikila?', 'Diz que está de dieta.', 'De dieta de quê? De pagar?'], ['Este ano o cacimbo vem frio.', 'Já tirei os cobertores.', 'Eu já tirei o marido do sofá.'], ['Ouviste a música até às três?', 'Ouvi. E dancei.', 'Sozinha?', 'Com a vassoura. Ela não me pisa.'], ['O teu filho está enorme!', 'Come mais do que cresce, mana.'], ['Quanto é que está o tomate?', 'Está tão caro que lhe chamo senhor.'], ['Emprestas-me um copo de óleo?', 'O copo ou o óleo?', 'Os dois. Devolvo o copo.'], ['A novela ontem, viste?', 'Faltou a luz na hora do beijo!', 'Então conta-me como acabou.', 'Se faltou a luz, mulher!'], ['Lavaste os panos hoje?', 'Lavei. Agora vai chover!'], ['A cisterna já passou?', 'Passou a correr.', 'E eu com os baldes vazios!'], ['O que cheira tão bem?', 'É a minha panela.', 'Então já sei onde almoço.'], ['Esse pano é novo?', 'É do alambamento da minha irmã.', 'Ficou-te bem!']];
export const QUINTAL = [['Essa panela cheira até à esquina.', 'Então já vem aí toda a gente.'], ['Põe mais jindungo!', 'Mais? Vais chorar.', 'Quero chorar feliz.'], ['Quem lava a loiça?', 'Quem perguntou.', 'Eu não disse nada!'], ['O funge tem grumos.', 'São surpresas.'], ['Lembras-te do quintal da avó?', 'Lembro. Cabia lá toda a gente.', 'E ainda sobrava uma cadeira.'], ['Guarda um prato para o Nando.', 'O Nando já comeu dois.', 'Então fica com a loiça.'], ['Quem temperou isto?', 'Porquê?', 'Quero dar um abraço.'], ['Falta sal.', 'Falta é quem lave a loiça.'], ['Hoje somos quantos?', 'Doze.', 'E cadeiras?', 'Seis. Come-se por turnos.']];
export const BARBA = [['Corta só um bocadinho.', 'Um bocadinho teu ou meu?'], ['Quem ganha domingo?', 'O Real Poeira.', 'Então corta-me já!'], ['Está torto?', 'Está moderno.', 'Moderno para que lado?'], ['Ouvi dizer que vão tapar os buracos.', 'Com quê? Com promessas?'], ['Fica quieto, que eu espirro.', 'Tu espirras e eu é que não mexo?'], ['O patrão pagou?', 'Pagou em conversa.', 'E tu gastaste logo tudo.'], ['Faz como da última vez.', 'Da última vez choraste.', 'Era de alegria.'], ['Tira só atrás.', 'Atrás já não há nada!']];
export const ALUNOS = [['Estudaste?', 'Abri o livro.', 'E depois?', 'Fechei, que estava calor.'], ['O professor faltou?', 'Não. O táxi é que não andou.'], ['Quanto tiraste em anatomia?', 'Catorze!', 'Xé, copiaste por quem?', 'Por mim, que estudei!'], ['Emprestas-me a bata amanhã?', 'E eu vou vestido de quê?', 'De coragem.'], ['Qual é a capital do Bié?', 'Kuito!', 'Vês? Já sabes metade.'], ['Depois do estágio, campo?', 'Primeiro como. Depois campo.', 'E a tese?', 'Depois logo se vê.'], ['Entendeste a matéria?', 'Entendi o título.'], ['Trouxeste a máquina de calcular?', 'Trouxe. Só não sabe a matéria.']];
export const ESPERAM = [['Esse já vai cheio.', 'Vão todos cheios.'], ['Há quanto tempo esperas?', 'Desde canuco.'], ['Aperta aí, família, cabe mais um!', 'Só se for deitado.'], ['Falta um para sair!', 'Falta sempre um.'], ['Este vai para onde?', 'Para onde ele quiser.'], ['Ele disse dois minutos.', 'Isso foi há vinte.'], ['Tens troco?', 'Tenho paciência. Troco, não.']];

// ---------- Pregões ----------
export const PREGAO = {
  fruta: ['Olha a manga, olha o abacaxi!', 'Fruta docinha, vem provar!', 'Arreou a manga! Três é quinhentos!', 'Papaia, maracujá! Está doce!', 'Manga doce como mel!', 'Olha a papaia, freguesa! É a última!'], banana: ['Banana, olha a banana!', 'Banana-pão, banana madura!', 'Arreou a banana, freguesa!', 'Banana! Dá força para a subida!'], pao: ['Pão quente, pão quente!', 'Pão com ginguba, {mana|mô kota}!', 'Pãozinho a sair agora!', 'Olha o pão! Ainda queima a mão!'],
  agua: ['Água fresca, cinquenta!', 'Água, água, gelada!', 'O sol não perdoa! Água fresca!', 'Geladinha, geladinha!', 'Água! Cinquenta e passa a sede!'], ginguba: ['Arreou! Ginguba torradinha!', 'Ginguba, freguês, ginguba!', 'Torradinha, ainda está quente!', 'Ginguba! Ninguém come só uma!'], peixe: ['Peixe fresco, vizinha! Ainda mexe!', 'Carapau, corvina, vem ver!', 'Olha o olho dele a brilhar!', 'Corvina, garoupa, cachucho!', 'Peixe da Ilha! Chegou agora!'], roupa: ['Roupa de fardo, é escolher!', 'Camisola boa, preço de amiga!', 'Isto é roupa de marca!', 'Calça, camisa, vestido! Escolhe!', 'Abri o fardo agora! Vem ver!'],
  kinguila: ['Pssiu! Vais trocar?', 'Câmbio, câmbio! Bom preço!', 'Só notas novas, {mana|mano}!', 'Troco já, sem fila!'], saldo: ['Saldo, saldo! Duzentos, quinhentos!', 'Olha o saldo! Raspa e fala!', 'Olha o saldo! Liga à namorada!', 'Raspadinha! Hoje sai prémio!', 'Sem saldo não há conversa!'], engraxador: ['Um brilho! Um brilho!', 'Olha o sapato triste! Eu alegro!', 'Chefe, esse sapato pede socorro!', 'Preto, castanho, cor de vinho!', 'Sapato a brilhar, negócio a fechar!'], lavador: ['Lavo já! Mil, e fica a brilhar!', 'Olha a lavagem!', 'Esse carro ainda tem cor?', 'Por dentro e por fora, chefe!', 'Carro limpo até anda mais!'], roboteiro: ['Com licença, com licença!', 'Olha o carro! Olha os pés!', 'Carga pesada! Abre caminho!', 'Frete! Levo tudo!', 'Levo eu! Poupa as costas!'],
  lotador: ['Mutamba! Mutamba! Falta um!', 'São Paulo, São Paulo! Sobe!', 'Encosta, motorista! Tenho três!', 'É já a sair!', 'Cabe mais um! Encolhe a barriga!', 'Último lugar, último lugar!', 'Quem vai? Quem vai? Já arranca!'], grelha: ['Carapau na brasa, a sair!', 'Olha o cheirinho! Vem comer!', 'Banana assada, mandioca, carapau!', 'Quem tem fome não espera!', 'Frango, peixe, banana! Tudo quente!'], ardina: ['Folha do Cacimbo! Olha a Folha!', 'Notícia fresca! Duzentos!', 'Leiam hoje, que amanhã é velho!', 'Cabrito come edital! Está na Folha!', 'Compra, lê e empresta ao vizinho!'], barbeiro: ['Corte na hora! Quem segue?', 'Barba e cabelo! O conselho é grátis!', 'Esse cabelo já pede mapa!', 'Cinco minutos e sais daqui nov{a|o}!'], pneus: ['Enche, remenda, desenrasca!', 'Olha o furo! Cinco minutos e anda!', 'Esse pneu está a chorar, chefe!', 'Ar e remendo! É já aqui!', 'Pneu em baixo? Encosta aqui!'], trancista: ['Tranças, nagô, postiço! Senta aqui!', 'Filha, esse cabelo merece festa!', 'Trança bem feita dura um mês!', 'Vem cá, que a cadeira está livre!'], quintal: ['Venham comer, que esfria!', 'Há funge, há calulu!', 'Quem chega senta! Há para todos!', 'Quem tem prato? Quem tem fome?'],
};

// ---------- Ofícios que se podem experimentar (jogos.js, lavar.js, pesca.js, domino.js, lota.js) ----------
export const JOGO = {
  latas: ['Graxa preta', 'Graxa castanha', 'Graxa cor de vinho', 'Só escova, sem graxa'],
  graxa: [['Tenho entrevista às dez. Quero-os pretos!', 0], ['São cor de café com leite.', 1], ['É da cor do vinho.', 2], ['Isto é camurça! Cuidado!', 3], ['O chefe quer sapato escuro, como carvão.', 0], ['São castanhos. Eram do meu pai.', 1], ['Vermelho-escuro. São únicos na banda!', 2], ['É pele virada. Graxa, nunca!', 3], ['Vou a um óbito. Quero cor de luto.', 0], ['Cor de barro, mas com brilho.', 1]],
  brilhoFim: ['Pronto. Até te vês no sapato!', 'Agora anda devagar, para se ver.', 'Com este brilho a poeira foge.'],
  ai: ['Ai! O meu pé está aí dentro!', 'Ei! Isso é o tornozelo!', 'Calma, isso não é panela!'], engraxaBom: ['Olha só! Vejo a minha cara!', 'Que brilho! Toma lá uma gorjeta.', 'Entrei a andar, saio a desfilar.', 'Tens mão de artista, {mana|mano}!'], engraxaMeio: ['Está bom. Dá para o gasto.', 'Serve. Obrigad[a|o].', 'Brilha pouco, mas brilha.'], engraxaMau: ['Engraxaste a meia!', 'Isso é graxa ou é lama?', 'Eu pago, mas é por pena.'], engraxaTroca: ['Que cor é esta? Pareço palhaço!', 'Eu disse outra cor!', 'Um pé de cada cor? Aka!'],
  donoBom: ['Tens mão! Volta quando quiseres.', 'Xé, assim tiras-me o lugar!'], donoMeio: ['Aprende-se. Eu também sujei meias.', 'Obrigad[a|o]. O próximo sai melhor.'],
  barbaFim: ['Olha esse degradê! A rua vai parar.', 'Pronto. Sais daqui uma estrela.', 'O espelho até sorriu.'], trancaFim: ['Pronto! Tens banga para um mês.', 'Não mexas, deixa ver.', 'Está linda{| a cabeça}. E já sabes os mujimbos.'], prato: ['Assim é que é, prato limpo!', 'Agora já aguentas o trânsito.', 'Queres mais? Ainda há.'],
  raspaNao: ['«Tente outra vez». Como sempre.', 'Nada. Mas o cartão é bonito.', 'Desta vez ganhou a tinta.', 'Zero. A sorte foi almoçar.'], raspaSim: ['Quinhentos! O cartão gosta de ti.', 'Saiu prémio! Pagas uma gasosa?', 'Olha a sorte a chegar!'], raspaMuito: ['Dois mil! Aiué, eu é que devia raspar!', 'Xé! Prémio grande! Venham ver!'], raspaPlateia: ['Ganhou, ganhou!', 'Eu estava à frente na fila!', 'Com essa sorte, pagas o lanche!'],
  palpite: [['O velho apertou-me. O que faço?', 'Avança a do canto. Ele tem de comer', 'Espera e deixa-o cansar', 'Diz que foi o vento'], ['Tenho uma quase a ser dama. Corro?', 'Corre, mas tapa o buraco', 'Corre já, sem olhar', 'Come-a, que parece ginguba'], ['Ele deixou aquela sozinha. Como?', 'Não. É armadilha', 'Come e logo se vê', 'Pergunta-lhe a ele'], ['Só me restam quatro. E agora?', 'Junta-as duas a duas', 'Ataca com todas', 'Pede mais gasosas, para teres tampinhas']],
  palpiteBom: ['Hum… olha que sim! Joguei.', 'De quem és {filha|filho}? Que cabeça!', 'Eu ia fazer isso. Mais ou menos.'], palpiteMau: ['Com esses conselhos perco a casa!', 'Obrigad[a|o], mas perco sozinho.', 'Aka! Estás com ele, é?'], palpiteOutro: ['Quem dá palpite paga gasosa!', 'Dois contra um? Assim não vale!', 'Cala-te, que eu já ia ganhar!'],
  pilaoBom: ['Tens compasso! Quem te ensinou?', 'Que fuba fininha! Leva um bocado.'], pilaoMau: ['Só fizeste barulho. Volta amanhã.', 'Metade foi ao chão, mas obrigada.'],
  remendo: ['Está pronto. Mas foge dos buracos.', 'Apertei tudo. Pode andar.', 'Se cair alguma coisa, não fazia falta.'], lavado: ['Pronto! Agora só falta não chover.', 'Está como novo. Mais ou menos.', 'Brilha tanto que a poeira foge.'],
  fiscalAviso: ['Fiscal! Fiscal! Esconde o balde!', 'Olha o fiscal! O balde!', 'Vem aí a Fiscalização!'], fiscalLeva: ['Fiscalização. O balde fica apreendido.', 'O balde levanta-se na administração.'], fiscalPassa: ['Passeio muito limpo. Continuem.', 'Hum… cheira a sabão. Bom dia.', 'Só a ver a paisagem? Muito bem.'], fiscalFoi: ['Já foi. Tira o balde!', 'Uff! Este tem faro. Continua!', 'Já virou a esquina. Vamos acabar.'], baldeFoi: ['Lá se foi o balde. É o terceiro!', 'Deixa. Amanhã arranjo outro.'], lavouBem: ['Até dá pena sujá-lo!', 'Que brilho! O dono nem o conhece.', 'Tens jeito. Se quiseres bumba, aparece.'],
  pescaEspera: ['Calma. O peixe também pensa.', 'Hoje a água está calma.', 'Só veio cheirar.', 'Não olhes para a bóia com pressa.'], pescaCedo: ['Cedo demais! Assustaste-o.', 'Calma! Ainda estava a provar.', 'Puxaste a água. Peixe, nada.'], pescaTarde: ['Já foi, e levou o isco.', 'Dormiste! E ele almoçou.'], pescaPartiu: ['Partiu! Puxaste com raiva.', 'Isso não é corda de roupa, {mana|mano}!'], pescaFugiu: ['Deste muita folga. Foi-se embora.', 'Fugiu. Vai contar aos netos.'],
  pescaChinela: ['Uma chinela! Falta a outra.', 'Isso não é peixe!'], pescaBota: ['Uma bota, com caranguejo dentro!', 'Uma bota de água. Cheia, ao menos.'], pescaGrande: ['Xé! Isso é peixe ou candongueiro?', 'Alguém chame a rádio!', 'Esse dá para a rua toda!'], pescaDeu: ['Para mim? Hoje a minha casa janta!', 'Na próxima brasa tens cadeira.'], pescaMar: ['Bonito. O mar não se esquece.', 'Fizeste bem. Era pequeno.'], pescaFim: ['Tens paciência. O resto vem.', 'Volta de manhã cedo.'], pescaNada: ['Nada hoje. Mas viste o mar.', 'O mar às vezes só dá vista.'],
  dominoPasso: ['Passo.', 'Passo… malandros!', 'Toc, toc. Passo.', 'Não tenho. Passo.'], dominoDobra: ['Dobrei!', 'Toma dobrada!', 'Olha a carroça!'], dominoJoga: ['Pumba!', 'Chora baixinho.', 'Essa doeu, hã?', 'Joga, que o café arrefece.', 'Eu jogo isto desde canuco.'], dominoGanha: ['Que parceiro! Bate aqui!', 'Vieram às pedras e bateram no muro!', 'Família, a gasosa é deles!'], dominoPerde: ['Quem perde paga a gasosa!', 'Escola! Isto aqui é escola!', 'Chorem para lá!'],
  lotaVou: ['<sitio>! Vai <para>?', 'Há lugar <para>?', 'Eu desço <em>.', 'Boa! Este passa <em>?', 'Tou atrasad[a|o]! Vou <para>!', 'Vou ver a minha tia <em>.', '<sitio>? Diz que sim!', 'O meu patrão espera-me <em>.', 'Este é que me deixa <em>?', 'Tenho de ir <para>.'], lotaErro: ['Mas este não passa lá! Desço já!', 'Aiué, ias levar-me para longe!', 'Deixa-me sair! Não é a minha rota!'], lotaObrigado: ['Obrigad[a|o]. Ia-me enganar.', 'Então espero pelo próximo.', 'Boa, {mana|mano}. Poupaste-me a volta.'], lotaCheio: ['Cheio! Arranca! Tens garganta, {mana|mano}!', 'Oito lugares cheios! Toma duzentos.', 'A Placa Kambas do Asfalto agradece!'], lotaMeio: ['O motorista não espera mais. Vai assim.', 'Faltou gente. Mas toma pela voz.'],
  jornal: {
    capa: [['Elevador anda dois andares', 'Foi festa no prédio da Baixa. Ao terceiro andar parou.'], ['Cabrito come edital', 'O papel proibia animais na rua. O animal não concordou.'], ['Buraco da rua de cima faz anos', 'Os vizinhos levaram bolo. O buraco levou duas jantes.'], ['Kota de oitenta ganha rebita', 'Dançou três horas e pediu mais uma.'], ['Poeira quatro, Mabangas quatro', 'O árbitro perdeu a conta. As duas equipas festejaram.'], ['Zungueiras juntam-se e compram arca', 'Cada uma deu um bocado por semana. Agora há água fresca.'], ['Pescador jura que o peixe era maior', 'Os braços crescem todos os dias. A balança não comenta.'], ['Escola do bairro abre biblioteca', 'Trinta livros, duas estantes e uma fila à porta.'], ['Candongueiro devolve carteira', 'Tinha o ordenado todo lá dentro. O cobrador só quis um abraço.'], ['Mulemba velha fica de pé', 'Os kotas sentaram-se à sombra e não saíram. A estrada desviou.']],
    feitos: { missao: ['«Aquela pessoa resolve»', 'Ninguém diz o nome, mas a rua toda sabe quem foi.'], biscate: ['Biscate salva o dia', 'Uma ajuda na hora certa e ficou tudo arrumado.'], policia: ['Sirenes tiram o sono à cidade', 'Os agentes procuram, a cidade espreita à janela.'], fugiu: ['Polícia perde rasto na curva', 'Dobrou a esquina e ninguém mais o viu.'], detido: ['Noite curta na esquadra', 'Entrou calado, saiu a pedir desculpa.'], acidente: ['Chapa contra chapa', 'Dois carros quiseram o mesmo lugar.'], luta: ['Discussão acaba em abraço', 'Começou por um lugar na fila. Acabou com gasosa para todos.'], salto: ['Carro levanta voo', 'Sem asas nem licença. Quem viu, jura.'], brilho: ['Sapato encandeia trânsito', 'Dois motoristas baixaram a pala. O engraxador não conta o segredo.'], domino: ['Dupla nova faz tremer as mesas', 'Os mais velhos já pediram para ver as mãos.'],
      corrida: ['Rua vira pista por uma volta', 'Ninguém se magoou. As galinhas mudaram de passeio.'], golo: ['Golo no campo de terra', 'A bola entrou e a rede ficou presa nela.'], casa: ['Mais uma chave na banda', 'Os vizinhos já perguntam pela festa.'], kumbu: ['Notas caem do céu', 'A meteorologia não explica. Os bolsos também não.'], danca: ['Roda de dança pára o trânsito', 'Até o agente marcou o compasso com o pé.'],
      carro: ['Carro novo, rua curta', 'Deu três voltas ao quarteirão só para ser visto.'], paraquedas: ['Caiu do céu e pediu água', 'Aterrou, sacudiu a roupa e seguiu a pé.'], luz: ['Luz volta e leva palmas', 'Durou a noite toda. Há quem não acredite.'], favor: ['Vizinhança agradece', 'Pediu-se ajuda na rua e apareceu logo.'], cao: ['Cão passeia pessoa', 'Andaram três bairros. Ele sabia o caminho.'], venceu: ['Bulha com plateia', 'Acabou num aperto de mão e em muitos vídeos.'],
      roubo: ['Carro sai sem o dono', 'O dono correu até à esquina. O carro não esperou.'], votou: ['Fila anda e urna enche', 'Levaram água, cadeira e paciência.'], arvore: ['Árvore cai, sombra foge', 'A rua pede outra no mesmo sítio.'], carta: ['Mais uma carta na estrada', 'O examinador saiu do carro a sorrir. E a tremer.'] },
  },
};

// ---------- Gente arranjada: sessões de fotografias e mesas de esplanada ----------
export const MODA = [['Vira um bocadinho para a luz.', 'Assim?', 'Assim! Não respires.'], ['Esta ficou linda!', 'Mostra, mostra!', 'Calma, faltam quarenta.'], ['O pano é samakaka?', 'É. A minha tia é que coseu.', 'Então a tua tia merece palmas.'], ['Espera, o vento levou-me o penteado.', 'Deixa. Fica mais natural.', 'Natural dá trabalho!'], ['Quantas já tirámos?', 'Cento e doze.', 'E boas?', 'Três.'], ['Com o mar ou com a cidade atrás?', 'Com os dois.', 'Só se eu tiver asas.'], ['Sorri!', 'Estou a sorrir por dentro.', 'Por dentro não se vê.'], ['Publica já!', 'Primeiro escolhe-se.'], ['O teu primo não casa sábado?', 'Casa. Isto é o ensaio da roupa.', 'Coitados dos noivos!'], ['Estes sapatos são para fotografias.', 'E para andar?', 'Para andar trouxe chinelas.'], ['Qual é o meu melhor lado?', 'O de fora.', 'Obrigadinho!'], ['Fecha os olhos e abre quando eu disser.', 'Já?', 'Ainda não.', 'Já?', 'Agora pisquei eu.'], ['O que faço às mãos?', 'Esquece que tens mãos.']];
export const ESPLANADA = [['Um brinde!', 'A quê?', 'A estar sentado.'], ['Essa roupa é nova?', 'É. Foi a Tchissola que fez.', 'Apresenta-me a Tchissola.'], ['O mufete demora?', 'O peixe ainda está no mar.'], ['Vais à festa da Ilha?', 'Vou. Mas chego tarde.', 'Tu dás nas vistas até na paragem!'], ['O trânsito hoje estava impossível.', 'Por isso saí ontem.'], ['Pedimos a conta?', 'Pede tu, que tens cara de quem paga.', 'A minha cara está de férias.'], ['Viste aquele carro?', 'Vi quem ia lá dentro.'], ['Já escolheste?', 'Escolhi. Agora vejo o preço.'], ['Que brisa! Isto não tem preço.', 'Tem. Está na ementa.'], ['Ouve esta música!', 'Os teus pés já ouviram.'], ['Amanhã começo a dieta.', 'Amanhã é feriado?', 'Na minha dieta é sempre amanhã.'], ['Isto é que é trabalho.', 'Que trabalho?', 'Descansar com arte.'], ['Pedes sobremesa?', 'Peço, se comeres metade.', 'Metade tua ou minha?']];
export const MODELO = {
  manda: ['Queixo para cima. Isso!', 'Escolhe a pose. Da luz trato eu.', 'Olha para aqui e esquece o resto.'],
  boa: ['Isso! Agora outra pose.', 'Ficou linda! Muda a pose.', 'Foi à primeira. Mais uma!'],
  muda: ['Boa, mas essa já temos. Outra!', 'A mesma pose? Arrisca, {mana|mano}!'],
  fim: ['Três poses diferentes. Que talento!', 'Com estas já se faz uma revista.'],
  fimIgual: ['Ficaram bem! Para a próxima, mais poses.', 'Boas. Parecem gémeas, mas boas.'],
  ensina: ['Espera pela pose e pelo foco!', 'Primeiro a pose, depois o foco.'],
  pede: ['Apanha-nos de corpo inteiro.', 'Espera! Conta até três.'],
  gosta: ['Mostra! Ficou bem?', 'Vai já para o meu perfil!', 'Agora sim!'],
  desgosta: ['Espera, eu estava a falar!', 'Apaga essa!', 'Pisquei os olhos, não foi?'],
  tarde: ['Passou. A luz não espera.', 'Era agora! Vem aí outra.'],
  mestre: ['Xé! Tens olho para isto.', 'Isto é de revista. Fica com o meu contacto!'],
  serve: ['Duas ou três ficaram boas.', 'Para primeiro dia está bom.'],
  curso: ['Vamos chamar-lhe arte.', 'Desfocado está na moda.'],
  amigos: ['Ficou bonita! Kandandu para ti.', 'Obrigadão! Vai para a parede da sala.'],
  senta: ['Senta! Esta cadeira é tua.', 'Chega-te, que cabe mais um.'],
  brinde: ['À nossa!', 'À saúde e à banda!'],
  calado: ['Ficaste em silêncio. Também é resposta.', 'Pensa com calma.'],
  volta: ['Volta amanhã. Guardo-te a cadeira.', 'Contigo a mesa anima. Aparece!'],
  adeus: ['[Obrigada|Obrigado] pela rodada!', 'Até à próxima. Pago eu. Talvez.'],
};
// Perguntas de mesa: [resposta, quanto agrada, o que lhe respondem]
export const PERGUNTAS = [
  ['Mussulo ou Ilha?', [['Mussulo, sem telefone', 0.3, 'Assim é que é! Leva-me no barco.'], ['Ilha, com mufete', 0.3, 'Escolha de quem sabe.'], ['Ficar em casa', 0.1, 'É praia sem água!']]],
  ['Kizomba ou semba?', [['Semba, claro', 0.35, 'Isso! Até os kotas dançam.'], ['Kizomba, devagarinho', 0.3, 'Devagar também se chega.'], ['Eu fico a ver', 0.1, 'Hoje danças, vais ver.']]],
  ['O mufete come-se com quê?', [['Feijão de óleo de palma e banana-pão', 0.4, 'Certo! E com as mãos.'], ['Com batata frita', -0.05, 'Xé! A minha avó ouviu isso.'], ['Com quem se gosta', 0.35, 'Bonita resposta.']]],
  ['Se ganhasses um milhão, compravas o quê?', [['Uma casa para a minha mãe', 0.4, 'Boa resposta!'], ['Um carro descapotável', 0.2, 'E o penteado, aguenta?'], ['Pagar o que devo', 0.3, 'E um milhão chega?']]],
  ['Onde se vê melhor o pôr-do-sol?', [['No Miradouro da Lua', 0.3, 'Ali até o silêncio é bonito.'], ['Nesta cadeira', 0.35, 'E com serviço à mesa!'], ['Na janela do candongueiro', 0.25, 'Se o cobrador deixar!']]],
  ['O que mais te irrita na cidade?', [['O trânsito', 0.2, 'Sais às cinco e chegas às oito!'], ['A luz que vai e vem', 0.25, 'O meu gerador já tem nome.'], ['Nada, eu gosto disto', 0.3, 'Isso é amor à banda.']]],
  ['Chegar cedo ou em grande?', [['Cedo, e ajudar a pôr a mesa', 0.35, 'Gente assim convida-se sempre.'], ['Tarde, e com música', 0.25, 'Avisa, que guardamos lugar.'], ['Chego quando há comida', 0.3, 'Ao menos és honest{a|o}!']]],
  ['Quem cozinha melhor na tua banda?', [['A minha avó, sem discussão', 0.35, 'Avó nunca perde.'], ['Eu', 0.2, 'Traz a panela amanhã!'], ['A tia da esquina', 0.3, 'Há sempre uma tia da esquina!']]],
];

// ---------- O que se passa agora na cidade: acontecimentos, modos, falta de luz, eleições ----------
// <em>, <Em> e <para> dão o sítio: «na Mutamba», «Na Mutamba», «para a Mutamba»
export const AGORA = {
  cabaz: ['Há maços de kumbu <em>! Corre!', 'Estão a cair maços <em>. Juro!', 'Vou já <para>. Há kumbu no chão!', 'Alguém perdeu kumbu <em>. Muito!', 'Se vires um maço, o primeiro é meu!'],
  chuva: ['Olha para cima! Está a cair kumbu!', 'Nunca vi chuva tão boa!', 'Vira o chapéu ao contrário!', 'Esta chuva não molha, enriquece!', 'O céu hoje recebeu o ordenado!', 'Apanha! Apanha! Atrás de ti!'],
  dobro: ['Hoje pagam a dobrar! Aproveita!', 'Quem bumba agora ganha por dois.', 'A dobrar? Já chamei o meu primo.', 'É agora que se trabalha, {mana|mano}!'],
  festa: ['Há farra <em>! Ouves o som?', 'Bora dançar <em>!', 'O DJ está <em>. Vai lá!', 'Vou <para>. Hoje danço até doer!', '<Em> já ninguém está parado!'],
  corrida: ['Vão correr <em>! Quem é o teu?', 'Há corrida <em>. Sai da estrada!', 'Ouves os motores? É <em>!', 'Se tens carro, vai <para>!', 'Aposto uma gasosa no da frente!'],
  carrinha: ['Viste a carrinha? Vai a perder kumbu!', 'A porta de trás está aberta! Corre!', 'Aquilo não é carro, é um mealheiro furado!', 'Anda <em>. Segue os maços!', 'Hoje o banco faz entregas ao domicílio!'],
  mala: ['Há uma mala de kumbu <em>. Procura!', 'O teu telefone está a apitar, {mana|mano}!', 'Já espreitei atrás do muro. Nada.', 'Quem perde uma mala cheia? Quem?', 'Se achares a mala, lembra-te de mim!'],
  bola: ['Há penáltis <em>! Tens pé?', 'O guarda-redes diz que ninguém lhe marca!', 'No canto, {mana|mano}! No canto!', 'Vou <para> envergonhar esse guarda-redes.', 'Ontem marquei cinco. Pergunta a qualquer um!'],
  meta: ['Onde é a meta? Diz-me depressa!', 'Vai a cidade toda a correr!', 'Eu conheço um atalho. Segue-me!', 'Correr com este calor? Aiué.'],
  buzio: ['Já viste o búzio de ouro?', 'Procurei no quintal. Só achei a galinha.', 'Se apitar o telefone, está perto!', 'O meu primo diz que sabe. Mente.'],
  quente: ['Quem tem a mala? Tu?', 'Essa mala não pára em mão nenhuma!', 'Larga isso, que vêm atrás de ti!', 'A mala dá kumbu. E dá dores de cabeça.'],
  procurado: ['Viste passar alguém a correr?', 'Foi por ali! Ou por ali…', 'Dão bom kumbu a quem o apanhar!', 'Eu não vi nada. Nunca vejo.'],
  camiao: ['Aquele camião leva o kumbu da banda!', 'Batam-lhe até ele parar!', 'Quando abrir a porta, corre!', 'É do Dom Falcato. Só podia.'],
  kalema: ['O mar fugiu! Foi para onde?', 'Quando a sirene tocar, corre!', 'O meu avô contava disto. Ninguém acreditava.', 'Há coisas antigas no fundo da baía!'],
  ferro: ['Caí da mota e nem doeu!', 'Bati no poste. O poste é que chorou.'],
  rijo: ['Bateram-me no carro. Nem um risco!', 'Hoje o bate-chapa fica sem bumba.'],
  apagao: ['Sem luz a conversa é melhor.', 'Olha as estrelas! Só assim se vêem.', 'Carrega o telefone no carro, wi.', 'Quem tem vela tem amigos.', 'A geleira vai chorar esta noite.', 'Volta já. Dizem isso sempre.'],
  peso: ['Estou tão leve! É da dieta?', 'Dei um passo e voei!', 'Segura-te, {mana|mano}, que sobes!', 'Hoje até o kota salta o muro.'],
  cabeca: ['A tua cabeça cresceu ou sou eu?', 'Hoje nenhum chapéu me serve.', 'Tanta cabeça e ninguém pensa!', 'O barbeiro hoje cobra a dobrar.'],
  cabecinha: ['A tua cabeça encolheu!', 'O meu chapéu engoliu-me!'],
  salto: ['Viste? Saltei por cima do carro!', 'Hoje não há muro que chegue.', 'Salta, {mana|mano}! Hoje dá!', 'Fui à varanda sem usar a escada!'],
  corre: ['Hoje as minhas pernas têm motor!', 'Cheguei antes do táxi. A pé!'],
  forca: ['Os carros hoje comeram jindungo!', 'Xé, que motores são esses?', 'Hoje olho três vezes para atravessar.', 'Até o candongueiro parece foguete!'],
  barato: ['Está tudo em saldo! Aproveita!', 'Metade do preço? Levo dois.', 'Hoje até a minha carteira sorri.', 'Compra já, que amanhã sobe.'],
  caro: ['Hoje está tudo caro. Aiué!', 'Com este preço, só cheiro.'],
  folga: ['Hoje os azuis estão de folga.', 'Nem um polícia na rua. Estranho.'],
  dura: ['Hoje os azuis não perdoam nada.', 'Cuidado, há polícia em cada esquina.', 'Hoje nem buzino.'],
  vazio: ['Onde estão os carros todos?', 'Rua vazia! Até dá para jogar à bola.'],
  cheio: ['Tanto carro! Vai-se melhor a pé.', 'Isto não é rua, é estacionamento!'],
  paz: ['Hoje ninguém magoa ninguém. Que paz!', 'Nem as moscas brigam hoje.'],
  campanha: ['Já sabes em quem votas?', 'Todos prometem a mesma estrada.', 'Ontem houve comício. Fiquei rouc[a|o]!', 'Vota, e não te zangues com o vizinho.', 'Já tenho três camisolas de três listas.'],
  reflexao: ['Hoje é para pensar. Amanhã vota-se.', 'Nem um altifalante. Que descanso!'],
  voto: ['Hoje vota-se! Já foste?', 'A fila anda. Leva água.', 'O voto é segredo. Nem à sogra se diz.', 'Já votei. Olha o dedo!'],
  contagem: ['Estão a contar os votos. Que nervos!', 'Aumenta o rádio, que vão dizer!'],
  resultado: ['Já se sabe quem ganhou. Ouviste?', 'Ganhe quem ganhar, tapem os buracos.'],
};
// ---------- O que vêem o jogador fazer ----------
export const VEJO = {
  cao: ['Que cão bonito! Morde?', 'Esse cão anda mais contente do que eu.', 'Quem passeia quem, afinal?', 'O teu cão tem melhor corte do que eu.'],
  luxo: ['Xé, que máquina! É tua?', 'Um carro desses paga-se como?', 'Deixa tirar uma foto ao ruca!', 'Eu dormia dentro desse carro.', 'Esse nem devia apanhar poeira.'],
  capota: ['Assim até o vento tem banga!', 'Sem tejadilho e sem medo!', 'Cuidado com o sol na moleirinha!'],
  chapa: ['Esse carro já chorou muito.', 'Perdeste uma guerra, {mana|mano}?', 'Isso anda ou é empurrado?', 'O bate-chapa vai fazer de ti família!'],
  arma: ['Guarda isso, {mana|mano}! Há gente aqui.', 'Eu vou mas é por ali.', 'Não quero ver isso. Passa bem.', 'Para que é isso? Aqui há famílias.'],
  corre: ['Onde é o fogo?', 'Corre, que o táxi não espera!', 'Estás a treinar ou a fugir?', 'Tanta pressa! A rua não foge.', 'Assim chegas ontem!'],
  mota: ['Capacete, {mana|mano}! Cabeça há só uma.', 'Leva-me ao mercado, piloto!', 'Essa mota ronca bem!'],
  procurado: ['Foge, que vêm aí os azuis!', 'Eu não te vi. Nem te conheço.', 'O que é que fizeste, {mana|mano}?', 'Vai pelos becos, vai!'],
  molhado: ['Caíste ao mar ou choveu só em ti?', 'Vai secar-te, que te constipas!', 'Estás a pingar o passeio todo.'],
  malta: ['Vocês andam sempre juntos?', 'Olha a malta toda reunida!', 'Hoje a banda está cheia de gente nova.', 'Tanta gente! Há festa e eu não sei?'],
  parado: ['Estás à espera de alguém?', 'Perdeste-te, {mana|mano}?', 'Já criaste raízes aí.', 'Se é o táxi, passa na outra rua.'],
  ferido: ['Estás mal, {mana|mano}. Vai à clínica.', 'Senta um bocado. Queres água?', 'Quem te deixou assim?'],
  danca: ['Olha, olha! {Ela|Ele} tem carga!', 'Mexe esses ombros!', 'Ensina-me esse passo!'],
  musica: ['Aumenta isso! Essa bate bem!', 'Que som é esse? Manda-me!', 'Baixa um bocado, que há bebé a dormir!'],
};
// ---------- Falas soltas que só servem a certas horas ou em certos sítios ----------
export const HORAS_SOLTAS = {
  manha: ['Já perdi o primeiro táxi.', 'Quem me acordou foi o gerador.', 'Hoje chego a horas. Vais ver.', 'Ainda nem lavei a cara.', 'Alguém traz manteiga para o pão?', 'Bom dia, rua!'],
  fim: ['Até que enfim! Acabou a bumba.', 'Já me dói tudo. Casa!', 'Vamos, que a novela começa.', 'Que pôr-do-sol, hã?', 'Hoje o trânsito não me apanha.', 'Compro o jantar e subo.'],
};
export const SITIO_SOLTAS = {
  baixa: ['O elevador do prédio? Nem perguntes.', 'Aqui o café é mais caro que o almoço.', 'Reunião no quinto. Vou pela escada.', 'Falta-me um carimbo. Falta sempre.', 'Olha o prédio velho, que bonito.'],
  bairro: ['Vizinha, empresta-me sal!', 'Quem deixou a torneira aberta?', 'O campo hoje é nosso.', 'Já lavei a frente. Não sujes!', 'Traz o carvão, que eu trago o peixe.'],
  mar: ['Cheira a mar e a carvão.', 'Traz a toalha, que vamos à água.', 'Olha a canoa a chegar!', 'Areia no sapato outra vez.', 'Hoje a água está um caldo.'],
  porto: ['Olha o camião! Encosta!', 'Esse navio veio de longe.', 'Falta um papel. Falta sempre um papel.', 'Carga pesada! Dá cá uma mão.'],
  calmo: ['Que silêncio. Ouve-se a rega.', 'O jardineiro cortou a flor errada.', 'Aqui até o cão ladra baixinho.'],
  ermo: ['Tanta poeira! Onde é a estrada?', 'Aqui o telefone não apanha.', 'Ainda falta muito para a paragem?'],
};
// ---------- Conversas de roda que só servem a certas horas, sítios ou acontecimentos ----------
export const PARES_DE = {
  manha: [['Dormiste bem?', 'Dormi depressa.', 'Então hoje andas devagar.'], ['Já mataste o bicho?', 'Com café e pão.', 'E o bicho morreu?', 'Só desmaiou.'], ['A que horas sais de casa?', 'Às cinco.', 'E chegas quando?', 'Depende da Mutamba.'], ['O galo hoje não cantou.', 'Cantou. Tu é que não ouviste.']],
  noite: [['Vais à farra?', 'Vou só dizer olá.', 'Ontem o teu olá acabou às seis.'], ['Fechaste a porta?', 'Fechei.', 'E a janela?', 'Vamos voltar para trás…'], ['Ouves essa música?', 'Ouço desde as seis.', 'Então já sabes a letra!'], ['Que estrela é aquela?', 'É um avião.', 'Desmancha-prazeres!'], ['Vens jantar?', 'O que há?', 'Vens ou não vens?', 'Já lá estou!']],
  chuva: [['Trouxeste guarda-chuva?', 'Trouxe. Ficou no táxi.'], ['Esperamos que passe?', 'A chuva ou o táxi?', 'O que vier primeiro.'], ['Chove lá em casa?', 'Menos do que cá fora.'], ['Tapa a cabeça!', 'Com quê?', 'Com o jornal.', 'Mas ainda não o li!']],
  mar: [['A água está fria?', 'Entra e diz-me tu.'], ['Sabes nadar?', 'Sei boiar.', 'Já é meio caminho.'], ['Que peixe é aquele?', 'É o almoço.', 'Perguntei o nome.', 'Almoço.'], ['Vamos ao Mussulo?', 'De barco?', 'Não, a nado!', 'Então vai tu à frente.']],
  baixa: [['A fila anda?', 'Anda. Para trás.'], ['Trouxeste os papéis?', 'Todos.', 'E a cópia da cópia?', 'Aiué…'], ['O elevador já anda?', 'Dia sim, dia não.', 'E hoje?', 'Boa subida.'], ['Onde deixaste o carro?', 'No Maculusso.', 'Mas viemos à Mutamba!', 'Era o lugar mais perto.']],
  bairro: [['Quem pintou o teu portão?', 'O meu filho.', 'E a parede também?', 'Isso foi sem querer.'], ['A bola partiu o vidro!', 'De quem?', 'Do dono da bola.', 'Então está pago.'], ['Que barulho é esse?', 'É o ensaio.', 'De quê?', 'Ainda ninguém sabe.'], ['A tua panela é grande?', 'Porquê?', 'Somos doze.', 'Hoje não estou em casa!']],
  cabaz: [['Viste os maços de kumbu?', 'Onde?', '<Em>!', 'Segura-me a chinela!'], ['Achei um maço <em>!', 'E divides?', 'Que maço?']],
  kumbu: [['Está a chover kumbu!', 'Tu bebeste?', 'Olha para cima!', 'Aiué, mamã!'], ['Vira o chapéu ao contrário!', 'Porquê?', 'Para encher!']],
  festa: [['Ouves? É <em>.', 'Já tenho os sapatos calçados.'], ['Danças comigo <em>?', 'Se não me pisares.', 'Então levo chinelas.']],
  corrida: [['Quem ganha a corrida?', 'O do carro amarelo.', 'Qual amarelo?', 'O que já passou!'], ['Vens ver a corrida <em>?', 'Vou. Mas atrás do muro!']],
  carrinha: [['Aquela carrinha vai a perder dinheiro!', 'E tu ficas aqui a olhar?', 'Estou de chinelos!', 'Descalça-te!'], ['Apanhaste quantos?', 'Quantos quê?', 'Maços!', 'Fala baixo…']],
  mala: [['Procuras o quê?', 'Uma mala.', 'De quem?', 'Daqui a pouco, minha.'], ['Está a apitar!', 'É a mala?', 'É a minha mãe a ligar.']],
  bola: [['Marcaste?', 'Marquei. No poste.', 'Isso não conta!', 'Mas ouviu-se bem.'], ['Esse guarda-redes é bom?', 'É alto.', 'E é bom?', 'Já te disse: é alto.']],
  dobro: [['Hoje pagam a dobrar.', 'Então hoje não adoeço.'], ['Ganhos a dobrar!', 'E as dívidas também?', 'Essas já dobraram sozinhas.']],
  modo: [['Hoje a cidade está esquisita.', 'Esquisita é boa.'], ['Notaste alguma coisa diferente?', 'Tudo. Mas não digas nada.']],
  apagao: [['Quem apagou a luz?', 'Quem havia de ser…', 'E quando volta?', 'Quando lhe apetecer.'], ['Tens velas?', 'Só uma.', 'Então hoje somos família.']],
  voto: [['Votaste em quem?', 'No segredo.', 'Esse nem estava na lista!'], ['A fila é grande?', 'É. Mas anda.', 'E há sombra?', 'Há conversa.']],
  campanha: [['Já escolheste a lista?', 'Escolhi a que tem música melhor.'], ['O que prometem desta vez?', 'O mesmo, mas mais alto.']],
};

// ---------- Baralho: cada lista sai toda antes de repetir; nunca a mesma fala duas vezes seguidas ----------
const mao = new WeakMap(); let ultima = '';
export function tira(L) {
  if (!L?.length) return ''; let q = mao.get(L); if (!q || !q.length) { q = L.map((_, i) => i); for (let i = q.length; i > 1;) { const j = (Math.random() * i--) | 0; [q[i], q[j]] = [q[j], q[i]]; } if (L.length > 1 && L[q[q.length - 1]] === ultima) q.unshift(q.pop()); mao.set(L, q); } let v = L[q.pop()]; if (v === ultima && L.length > 1) { const k = q.length ? q.pop() : (L.indexOf(v) + 1) % L.length; v = L[k]; } ultima = v; return v;
}
// Acerta o género de quem ouve e de quem fala, e os nomes. Maiúscula na primeira opção vale para as duas
export function afina(t, o = {}) {
  return String(t).replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, f, m) => o.eleM ? m : f).replace(/\[([^[\]|]*)\|([^[\]|]*)\]/g, (_, f, m) => o.euF ? f : m).replace(/\{(\w+)\}/g, (s, k) => o[k] ?? s);
}
export function conta() { let n = 0; const s = new Set(), v = x => { if (typeof x === 'string') { if (x.length > 3) { s.add(x); n++; } } else if (Array.isArray(x)) x.forEach(v); else if (x && typeof x === 'object') Object.values(x).forEach(v); }; [ABRE, CONHECE, MAGOA, DESCULPA, OI, TROCA, CUMPRE, TEMPO, NOVAS, HORA, DIAS, FEITOS, ZONAS, ELOGIO, PIADAS, RI, PROVOCA, ACALMA, KUMBU, FOTO, DANCA, VIA, OFICIO, ADEUS, OCUPA, ESPERA, PASSA, REAGE, SOLTAS, PARES, ZANGA, MESA, TRANCAS, ESPERAM, PREGAO, VIZINHAS, QUINTAL, BARBA, ALUNOS, JOGO, MODA, ESPLANADA, MODELO, PERGUNTAS, AGORA, VEJO, HORAS_SOLTAS, SITIO_SOLTAS, PARES_DE].forEach(v); return s.size; }
