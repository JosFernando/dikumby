// O que diz quem vai à boleia. {para}: o sítio já com a preposição («à Samba»). O resto das marcas é como em falas.js:
// {mana|mano} quem ouve, [Obrigada|Obrigado] quem fala, {eu} o nome de quem fala.
// Cada sítio: [para onde se diz que se vai, e porquê]
export const SITIOS = {
  oficina: ['à oficina do Tio Beto', 'Vou buscar a minha mota à oficina.'],
  porto: ['ao porto', 'Entro ao turno daqui a pouco.'],
  farol: ['ao Farol da Ilha', 'Combinei ver o pôr-do-sol lá em cima.'],
  marginal: ['à Marginal', 'Vou andar a pé à beira-mar.'],
  mercado: ['ao mercado das Ingombotas', 'Vou buscar kiabo fresco, antes que acabe.'],
  fortaleza: ['à Fortaleza', 'Vou mostrar a Fortaleza a uns visitantes.'],
  ilha: ['à Ilha', 'A minha prima abriu lá uma barraca de peixe.'],
  mutamba: ['à Mutamba', 'Vou tratar de um papel. Depois pedem outro.'],
  ginga: ['ao Kinaxixi', 'Trabalho num escritório lá no largo.'],
  bungo: ['à estação do Bungo', 'Vou apanhar o comboio.'],
  coqueiros: ['aos Coqueiros', 'Há treino e eu é que levo as bolas.'],
  palacio: ['à Cidade Alta', 'Vou entregar um requerimento.'],
  assembleia: ['à Assembleia', 'Trabalho lá, na limpeza.'],
  catambor: ['ao Prenda', 'A minha mãe fez calulu. Tenho de chegar cedo!'],
  samba: ['à Mabunda', 'Vou ao peixe. Quem chega cedo escolhe.'],
  sambizanga: ['ao Sambizanga', 'O meu irmão joga hoje. Vou gritar por ele.'],
  hoji: ['ao Hoji-ya-Henda', 'Vou comprar um pano. Trago sempre quatro.'],
  cazenga: ['ao Cazenga', 'Moro lá, ao pé do tanque grande.'],
  saopaulo: ['ao São Paulo', 'Tenho uma bancada lá no mercado.'],
  cidadela: ['à Cidadela', 'Hoje há basquetebol!'],
  congolenses: ['aos Congolenses', 'Vou buscar o rádio que deixei a arranjar.'],
  independencia: ['ao Largo da Independência', 'Marquei com uns amigos ao pé da estátua.'],
  aeroporto: ['ao aeroporto', 'A minha irmã chega hoje, com três malas.'],
  mussulo: ['ao cais do Mussulo', 'Tenho de apanhar o barco.'],
  talatona: ['a Talatona', 'Tenho uma entrevista de emprego!'],
  benfica: ['ao Benfica', 'Vendo esculturas no artesanato.'],
  miradouro: ['ao Miradouro da Lua', 'Vou tirar a fotografia do casamento.'],
  estadio: ['ao estádio 11 de Novembro', 'Vou guardar lugar para a família. Somos dezanove!'],
  kilamba: ['ao Kilamba', 'Moro no sétimo andar, sem elevador.'],
  viana: ['a Viana', 'Trabalho lá, na zona industrial.'],
  zango: ['ao Zango', 'Estou a fazer lá a minha casa, bloco a bloco.'],
  cacuaco: ['a Cacuaco', 'O meu tio tem lá um barco.'],
  mulenvos: ['aos Mulenvos', 'Vou estudar a casa de uma colega.'],
  bita: ['ao Bita', 'Comprei lá um terreno.'],
  camama: ['ao Camama', 'Dou aulas de costura.'],
  sequele: ['ao Sequele', 'Mudei-me para lá há pouco tempo.'],
  rangel: ['ao Rangel', 'Vou cortar o cabelo.'],
  chicala: ['à Chicala', 'Vou ajudar a puxar a rede. Quem puxa, come.'],
};

// ---------- Na berma ----------
export const PEDE = ['Boleia! Vou {para}!', '{Mana|Mano}, dás-me boleia {para}?', 'Psst! Levas-me {para}?', 'Uma boleia {para}, faz favor!'];
export const JUNTO = ['{oi}! Vou {para}. Levas-me?', 'Os táxis passam cheios. Levas-me {para}?', 'Espero há meia hora. Dás-me boleia {para}?', '{oi}! Levas-me {para}?'];
export const JUNTO_CHUVA = ['Que chuva! Levas-me {para}?', 'Já tenho água nos sapatos. Boleia {para}?'];
export const JUNTO_NOITE = ['A esta hora não passa nada. Levas-me {para}?', 'Perdi o último táxi. Boleia {para}?'];
export const PASSOU = ['Ya, boa viagem…', 'Epá, nem um aceno!', 'Vai lá, vai. O mundo dá voltas.', 'Deve ir com pressa. Vão todos.'];
export const DESISTE = ['Já apanhei outro transporte. Fica para a próxima!', 'Cansei-me de esperar. Vou de candongueiro.'];
export const DEMORA = ['Então?! Afinal não?', 'Ei! Eu ainda não entrei!', 'Foi-se embora sem mim. Aka!'];

// ---------- A quem se oferece ----------
export const SIM = ['A sério? Vou {para}. Dá-te jeito?', 'Caíste do céu! Vou {para}.', 'Por acaso vou {para}. Levas-me?'];
export const NAO = ['[Obrigada|Obrigado], mas moro já ali.', 'Deixa estar, faz-me bem andar.', 'Hoje não. Quero andar a pé.', 'Não te conheço. Não leves a mal.'];
export const TRABALHO = ['Agora não posso, estou a trabalhar.', 'Não posso deixar isto aqui sozinho.'];
export const BORA = ['Então vamos! Vou já para o carro.', 'Bora! Qual é o teu? Já vi.', 'Espera, que entro do outro lado.'];
export const SIM_JA = ['Boleia? Aceito! Vou {para}.', 'Boleia? Bora! Vou {para}!'];
export const BUZINA = ['Sim?', 'É comigo?', 'Diz, diz.', 'Oi?'];

// ---------- Já lá dentro ----------
export const SOBE = ['Que alívio! Eu sou [a|o] {eu}.', 'Muito [obrigada|obrigado]! Chamo-me {eu}.', 'Que banco bom! Eu sou [a|o] {eu}.', 'Salvaste-me o dia! Sou [a|o] {eu}.'];
export const OUTRA_VEZ = ['Olha, {nome}! Outra vez tu!', 'Eu sabia que ias passar, {nome}!'];
export const CARRO = {
  velho: ['Carro velho é que é bom!', 'Este carro já viu muita coisa.'],
  bala: ['Que carro! Posso mexer?', 'Isto é um carro ou é um foguete?'],
  aberto: ['Sem tecto! Lá se vai o penteado.', 'Agora a rua toda me vai ver!'],
  amolgado: ['A porta fecha? Fecha. Bom sinal.', 'Isto bateu ou já veio assim?'],
};
// Histórias em duas partes, para o meio do caminho
export const CONTA = [
  ['Estou a aprender a conduzir.', 'O instrutor pediu transferência.'],
  ['Ontem esperei duas horas pelo táxi.', 'E quando chegou, vinha cheio!'],
  ['O galo da vizinha canta às três.', 'Já lhe ofereci um relógio!'],
  ['Comprei estes sapatos por quinhentos.', 'Lá dentro vinham duzentos!'],
  ['Luanda tem dois donos: o sol e o pó.', 'Assim dizia o meu avô.'],
  ['Estou a juntar para uma arca.', 'Quero vender gelo e água fresca.'],
  ['Canto no coro aos domingos.', 'Mas puseram-me atrás de uma coluna.'],
  ['Eu já tive um carro igual a este.', 'Igual, só faltava o motor.'],
  ['Estou a aprender inglês no telemóvel.', 'Já sei pedir água e a conta.'],
  ['No domingo fiz funge para dezasseis.', 'Apareceram trinta!'],
  ['Dizem que este ano não chove.', 'Quem diz isso nunca o lavou.'],
  ['Perdi três guarda-chuvas este mês.', 'Se calhar nenhum era meu.'],
  ['Ganhei um prémio na raspadinha.', 'Era outra raspadinha. Vazia!'],
  ['O que me faz falta é silêncio.', 'Mas não aguento dois minutos!'],
  ['Casa boa é casa com quintal.', 'A minha tia tem galinhas no nono andar!'],
  ['No meu prédio há reunião todo o mês.', 'Fala-se do elevador e sobe-se a pé.'],
];
export const REAGE = {
  pancada: ['Aiué! Os meus joelhos!', 'Epá! Não viste o poste?', 'Cuidado! Ainda tenho contas para pagar!', 'Ai, a minha testa!'],
  chega: ['Pára, pára! O resto eu faço a pé!', 'Encosta! Pedi boleia, não aventura.', 'Chega! Deixa-me sair!'],
  medo: ['Devagar! O sítio não foge!', 'Olha que eu tenho família!', 'Isto não é uma pista!', 'Vamos levantar voo?'],
  gosta: ['É disso que eu gosto! Pisa!', 'Assim chego antes de sair!', 'Que banga de carro, {mana|mano}!'],
  voa: ['Estamos a voar?! Estamos a voar!', 'O meu estômago ficou lá atrás!'],
  policia: ['Isso atrás é para nós? Deixa-me sair!', 'A polícia?! Encosta. Eu não te conheço.'],
  gente: ['Atropelaste alguém! Pára, eu saio!', 'Não. Isto não. Deixa-me sair já.'],
  chuva: ['Começou a chover!', 'Ainda bem que me apanhaste.'],
  parado: ['Estamos à espera de alguém?', 'Queres que eu saia para empurrar?', 'Vamos dormir aqui?'],
  cansa: ['Olha, vou a pé. [Obrigada|Obrigado]!', 'Já vi que hoje não dá. Fico aqui.'],
  volta: ['Não é por ali que se vai {para}?', 'Este caminho é novo para mim…', 'Isto é um atalho ou é um passeio?'],
  longe: ['Estamos cada vez mais longe. Deixa-me sair.'],
  perto: ['É já ali à frente.', 'Já estou a ver o sítio!', 'Mais um bocadinho e estamos lá.'],
  aqui: ['É aqui! Encosta aí, faz favor.', 'Pára, pára, é mesmo aqui!', 'Chegámos! Encosta onde der.'],
  passou: ['Ei, era ali atrás!', 'Passámos! Era ali, era ali!'],
  missao: ['Tens assuntos sérios. Eu fico aqui.', 'Isso parece urgente. Eu apanho outro.'],
};

// ---------- À chegada ----------
export const FIM = {
  paga: ['Toma, para a gasolina. [Obrigada|Obrigado]!', 'Não é muito, mas é de coração.', 'Guarda isto. Boleia boa paga-se.'],
  nada: ['Não tenho trocado. Fico a dever!', 'Vai com cuidado, {mana|mano}. [Obrigada|Obrigado]!', 'Fico a dever-te uma.'],
  come: ['Leva isto. Come pelo caminho!', 'Toma, é da horta.'],
  mal: ['Cheguei inteir[a|o]!', 'Para a próxima vou a pé.'],
  rapido: ['Já?! Que rápido! Toma, para a gasolina.', 'Cheguei a horas! Toma, é para ti.'],
};
export const NUMERO = ['Sou [a|o] {eu}, da boleia. Guarda o meu número!', '{eu}, da boleia. Se precisares, escreve.'];
