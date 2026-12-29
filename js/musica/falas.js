// O que se diz na rádio. Cada fala é [quem, texto] ou uma conversa [[quem, texto], …]. Chavetas trocam-se na hora: {faixa} {artista} {hora} {em} {Em} {de} {nome} {valor} {n}.
// Regras da casa: humor sem humilhar ninguém, nada de política a sério, nenhuma marca nem pessoa verdadeira.

// Conversa de cada locutor
export const CONVERSA = {
  buzina: [
    'Fala, banda! Aqui é o Puto Buzina, e quem baixar o volume paga a corrida a dobrar!',
    'Fui cobrador cinco anos. Mutamba, Mutamba, Mutamba, tá a sair!',
    'Mandaram-me falar baixo. Mô kamba, baixo só o preço do pão de ontem!',
    'Tou bué fobado. Quem trouxer uma magoga escolhe a música!',
    [['buzina', 'Temos ouvinte em linha! Comé, wi, falas de onde?'], ['ouvinte', 'Do táxi, última fila. Diz ao motorista que eu vou ficar!'], ['buzina', 'Motorista, aperta no poste! Vai ficar um!']],
    'Kuduro não se dança com vergonha. Vergonha fica no kubico!',
    'Três músicas seguidas, sem parar. Aqui a linha é directa!',
    'A minha mãe diz que eu grito. Mamoite, isto não é gritar, é emissão!',
    'Ontem dancei tanto que o sapato pediu demissão. Hoje é chinelo!',
    'O carro da frente não anda? Dança primeiro, buzina depois.',
    [['ouvinte', 'Puto Buzina, põe kizomba para a minha tia!'], ['buzina', 'Kizomba é na outra porta, wi. Mas a tia que venha!']],
    'O gerador trabalha há seis horas e nunca pediu aumento.',
    'Tás parado? Mexe só o ombro. Já tá. Já és da casa.',
  ],
  yola: [
    'Kianda FM, sempre à hora de respirar fundo. Eu sou a Mila Cacimbo.',
    'A Marta, do Kilamba, diz que o marido dança mal, mas dança. É amor.',
    'A planta do estúdio chama-se Dona Rosa. Com semba cresce, com kizomba dança.',
    'Kizomba é ouvir com os pés. Se pisares, pede desculpa e continua.',
    [['yola', 'Lê-se aqui: «Mila, como é que se pede para dançar?»'], ['yola', 'Com a mão aberta e sem pressa. E se disserem que não, agradece.']],
    'Há músicas que a baía decora e devolve com a maré.',
    'Vai devagar. Quem te espera prefere-te atrasado do que na notícia.',
    'Uma carta sem nome diz só: «Desculpa». Se é para ti, liga-lhe.',
    'Pusemos uma vela por causa da luz. O estúdio parece apaixonado.',
    'A Dona Rosa deu uma folha nova. Festejámos com uma kizomba.',
    [['ouvinte', 'Mila, a minha avó quer saber se és mesmo assim calma.'], ['yola', 'Diz-lhe que não. É a cadeira, que range se eu me mexer.']],
    'Aperta o cinto, abre a janela e deixa a cidade passar por ti.',
    'Se alguém te guardou o último pedaço de bolo, não percas essa pessoa.',
  ],
  duda: [
    'Duda Maresia, em directo da Ilha. Tenho areia no computador e um sorriso.',
    'O sol tá a descer e eu tou a subir o volume. É a física da praia, wi.',
    'Uma gaivota levou-me a sandes em directo. Já é produtora executiva.',
    'House bom é como onda: vês chegar de longe e já tás dentro.',
    'A água hoje tá boa. Quem o diz é o meu pé esquerdo.',
    [['ouvinte', 'Duda, posso levar o som para a praia?'], ['duda', 'Podes. Mas leva um saco e traz o lixo de volta.']],
    'Nandinho tá a dançar em cima da chata. Nandinho, olha o motor!',
    'Alguém perdeu um chinelo azul, número quarenta e dois? Tá aqui.',
    'Há a Luanda do barulho, e há este bocadinho do fim da tarde.',
    'Fecho os olhos, conto quatro, e a esplanada inteira já dançou.',
    'Peixe a grelhar, bumbo a bater. Não preciso de mais mambos.',
    'O microfone apanhou maresia. Se eu soar enferrujado, é estilo.',
    [['duda', 'Pergunta do dia: mar da baía ou contra-costa?'], ['ouvinte', 'Contra-costa. Mas a minha mãe diz que é a baía.'], ['duda', 'Mãe tem sempre razão. Próxima música.']],
  ],
  belito: [
    'Boa tarde, minha gente. Kota Belito no gira-discos.',
    'O semba é património do mundo. A minha avó já sabia, e sem papel.',
    'Semba dança-se com o joelho educado. Não é para saltar.',
    'Este disco tem um risco. Foi a minha comadre, que passou a dançar.',
    [['ouvinte', 'Kota Belito, isto é música de velho!'], ['belito', 'Também o vinho e os bons amigos, meu filho. Senta-te e aprende.']],
    'No meu tempo, a festa acabava quando a tia apagava o candeeiro.',
    'Dikanza bem tocada até dá os bons-dias em kimbundu.',
    'O telemóvel tem mil músicas. E quantas é que sabes assobiar?',
    'Um abraço ao mercado e à dona da canjica!',
    'Já toquei em casamento, baptizado e falta de luz. Às escuras ouve-se melhor.',
    'Quem tem um kota em casa, peça-lhe uma história. Elas acabam.',
    [['belito', 'Esta é para dançar com a vassoura, se não houver par.'], ['ouvinte', 'E a vassoura não se queixa, kota?'], ['belito', 'Só se lhe pisares o cabo.']],
    'Limpem os sapatos. Isto é semba, não é paragem de táxi.',
  ],
  dino: [
    'Dino… Malembe. Cheguei… atrasado. A música… esperou.',
    'Quem tem pressa… come cru. Quem tem calma… come sobremesa.',
    'Um caracol passou-me na Marginal. Buzinei-lhe… com respeito.',
    'Malembe-malembe também se chega. E com o cabelo no sítio.',
    [['ouvinte', 'Dino, podes falar mais depressa?'], ['dino', 'Posso… Mas depois… o que é que eu fazia… à tarde?']],
    'O grave desta faixa… vem a pé. Dá-lhe tempo.',
    'Tenho uma notícia… em primeira mão… Esqueci-me.',
    'Semáforo vermelho… não é castigo. É para ouvir o refrão.',
    'Fiz dieta de barulho. Já perdi… três buzinas.',
    'O relógio do estúdio parou às quatro. Não o mandei arranjar.',
    'Dança perto, conversa baixo, conduz devagar.',
    [['dino', 'O que é que demora mais: a obra da rua ou a minha frase?'], ['ouvinte', 'A obra!'], ['dino', 'Ainda bem… Já me sinto… um foguete.']],
  ],
  kaluxa: [
    'Atenção, turma! Mestre Kaluxa! Aqui é Carnaval todo o ano!',
    'Unidos da Maré, Esquina 9: ensaio é ensaio. Quem se atrasa leva a bandeira!',
    'Kazukuta é pé no chão, bengala no ar e história na barriga.',
    'A nossa costureira fez quarenta fatos em nove dias. Palmas!',
    [['ouvinte', 'Mestre, posso tocar caixa este ano?'], ['kaluxa', 'Podes. Mas primeiro são duas semanas de tampa de panela!']],
    'Rebita é salão, minha gente. Quem manda é o mestre-sala. Sou eu.',
    'Umbigada faz-se a compasso e com boa educação.',
    'Perdemos o ano passado por meio ponto. Meio ponto!',
    'Um apito, avança. Dois, pára. Três, engasguei-me.',
    'Concertina afinada, sapato engraxado, e Luanda é tua.',
    'Estás no trânsito? Marca o passo: direita, esquerda!',
    [['kaluxa', 'Júri em casa, que nota dão ao meu bom-dia?'], ['ouvinte', 'Nove e meio, mestre.'], ['kaluxa', 'Meio! Outra vez o meio!']],
  ],
  nsimba: [
    'Bom caminho! Mana Nsimba, vinte anos de camião e agora na rádio.',
    'Na estrada, travão é amigo. Pressa é vizinha invejosa.',
    'Três ngomas, um baixo, e a minha tia a bater palma: quilapanga.',
    'Quem leva café e quicuanga nunca está perdido. Faz só tempo.',
    [['ouvinte', 'Mana Nsimba, o meu carro bebe muito.'], ['nsimba', 'Bebe mais do que tu, e tu é que conduzes. Leva-o ao mecânico.']],
    'Dizia a minha avó: a ponte vê-se antes de entrar.',
    'Camionistas do porto: parem dez minutos, bebam água.',
    'Já atravessei um rio com o motorista a pé à frente do camião.',
    'O ngoma grande responde ao pequeno. Não mudes, estão a conversar.',
    'Dois pneus novos valem mais do que um rádio. E eu vivo da rádio.',
    'A saudade do Uíge cura-se com ginguba torrada.',
    [['nsimba', 'O que é que se dá a um camião cansado?'], ['ouvinte', 'Folga, mana?'], ['nsimba', 'Óleo, meu filho. Folga dá-se ao motorista.']],
  ],
  filo: [
    'Esquina FM, Filó Rima. Papel, caneta e a cidade para corrigir.',
    'Rap é a esquina a pensar alto. Eu só ponho o microfone.',
    'Escrevi um verso no recibo da água. Melhorou a conta.',
    'Quem rima «amor» com «amor» lava a loiça do estúdio.',
    [['ouvinte', 'Filó, fiz dezasseis linhas sobre o meu candongueiro.'], ['filo', 'Manda. Se couberem dezoito, é candongueiro de certeza.']],
    'Quem acorda às quatro para vender pão, essa é a rima.',
    'O bairro pediu luz, água e estúdio. O estúdio já temos.',
    'Bati à porta e abriram com um prato de comida. É a minha banda.',
    'Não grites, articula. A verdade ouve-se melhor devagar.',
    'Hoje a batida é de lata e tampa de panela. A ideia é que não é.',
    'Se ouvires o teu nome num verso meu, é porque fizeste bem.',
    [['filo', 'Desafio: uma frase sobre a chuva, sem dizer chuva.'], ['ouvinte', 'O quintal hoje aprendeu a nadar.'], ['filo', 'Ché! Contratado.']],
  ],
};

// A apresentar a música, ao jeito de cada um
export const ANUNCIA = {
  buzina: ['Levanta o bafo! {faixa}, com {artista}!', 'Agora ninguém sai: {artista} e «{faixa}»!', '{faixa}! Quem ficar parado paga gasosa. Da garrafa, tá?'], yola: ['Para quem vai a pensar em alguém: {artista}, «{faixa}».', 'Agora, devagarinho, {faixa}. É de {artista}.', 'Fica mais um bocado. {artista} canta «{faixa}».'],
  duda: ['Olha a onda a chegar: {faixa}, {artista}.', 'Pé na areia, {artista} nas colunas. Chama-se «{faixa}».', '{faixa}. Guarda-me um lugar na esplanada.'], belito: ['Com os cumprimentos da casa: {artista}, em «{faixa}».', 'Esta conheço-a de cor. {faixa}, por {artista}.', 'Arredem as cadeiras do quintal: {faixa}!'],
  dino: ['Vem aí… {faixa}. De… {artista}. Sem… correrias.', '{artista}… «{faixa}». Podem… fechar os olhos. Quem conduz não.', 'Agora… {faixa}… Já começou? Já começou.'], kaluxa: ['Formação! {artista} na avenida com «{faixa}»!', 'Bandeira ao alto: {faixa}, de {artista}!', 'Mestre-sala, a postos. Toca {faixa}!'],
  nsimba: ['Mete a terceira e aumenta o som: {faixa}, com {artista}.', '{artista} faz-nos companhia. «{faixa}», minha gente.', 'Esta tocava na minha cabina: {faixa}.'], filo: ['Cabeça para a frente: {artista}, «{faixa}».', 'Ouve bem a letra: {faixa}.', '{faixa}. De {artista}. Sem publicidade a meio.'],
};
export const SAIU = ['Foi {artista}, com «{faixa}».', 'Acabaste de ouvir «{faixa}».', '«{faixa}», de {artista}. Que mambo bom.', 'E assim se despede {artista}.'];

// Trânsito, na mota do Zeca Rotunda. A chave escolhe-se pelo que se passa no jogo
export const TRANSITO = {
  policia: ['Zeca Rotunda! Azul e vermelho a piscar para os lados {de}. Dêem passagem!', 'Sirenes {em}! Encostem à direita.'],
  chuva: ['Zeca Rotunda, à chuva. {Em} a poça já tem nome. Devagar!', 'Chove {em} e o asfalto virou espelho. Guardem distância!'],
  ponta: ['Fila parada {em}. Vi um senhor fazer a barba no semáforo.', 'São {hora} e a estrada {em} tá cheia. Quem sabe uma kikonda?', 'Na placa {de} a fila dá a volta ao quarteirão. Paciência!'],
  livre: ['Zeca Rotunda, {em}. Estrada limpa. Desconfio, mas aproveito.', 'Tudo a andar {em}. Até o buraco da esquina parece menor.', '{hora}. Caminho livre, mas cuidado com quem atravessa.'],
  noite: ['{hora}. {Em} só eu, dois cães e um candongueiro perdido.', 'De noite todos os buracos são pardos. Devagar {em}, banda.'],
  batida: ['Chapa contra chapa {em}! Se foste tu, calma, e troca contactos.', 'Carro bem amolgado para os lados {de}. O bate-chapas agradece.'],
};
// Tempo, pelos joelhos da Dona Cacimba
export const TEMPO = {
  limpo: ['Dona Cacimba, bom dia. O joelho não me dói: céu limpo.', 'Sol de rachar. Bebam água, que cerveja não conta.', 'Céu aberto. Roupa no estendal às dez, dobrada ao meio-dia.'],
  noite: ['Noite boa, com brisa do mar. E mosquitos, claro.', 'O joelho está sossegado. Noite calma, com estrelas.'],
  nublado: ['Nuvens. Um joelho diz que sim, o outro diz que não.', 'Encoberto. Bom para pintar o portão, mau para o estendal.'],
  chuva: ['Eu avisei! Está a chover, tirem a roupa e tapem o gerador!', 'Chuva a sério, minha gente. Limpem a sarjeta da vossa porta.', 'Bacia debaixo da goteira. Isto ainda pinga um bocado.'],
  cacimbo: ['Cacimbo cerrado. Faróis ligados, avós de casaco.', 'Um cacimbo de cortar à faca. Quem tem frio é caluanda.'],
};
// Notícias: a Tina conta o que o jogador andou a fazer. Nunca diz o nome dele: diz «alguém»
export const NOTICIA = {
  cap0: ['Voltou à cidade uma cara conhecida da oficina do Tio Beto.'], cap1: ['Uma caixa vinda do mar anda nas bocas do porto. O que trazia?'], cap2: ['Um reboque parou o trânsito, e meia rua bateu palmas.'], cap3: ['A Marginal tem novo rei, ou nova rainha. A Nádia não comenta.'], cap4: ['Há papéis molhados a secar, e senhores de fato nervosos.'], cap5: ['Dom Falcato deixou de atender o telefone. A maré subiu.'],
  falhou: ['Há planos que não correm bem. Amanhã é outro dia, diz a tia Zita.'], preso: ['Alguém dormiu na esquadra. Visitas a partir das dez, com comida.', 'Perseguição acaba de mãos no ar. Só um retrovisor de luto.'], fuga: ['A polícia procurou, procurou, e encontrou uma rua vazia.', 'Grande corrida {em}. Quem fugia conhecia todos os becos.'],
  hospital: ['Alguém entrou no hospital com um susto e saiu com uma conta.'], bater: ['Um condutor {em} anda a bater em toda a gente. Calma!'], rico: ['Há quem ande com {valor} kwanzas no bolso. Banco ou colchão?'], teso: ['O custo de vida sobe. Há quem ande com menos de {valor} kwanzas.'],
  buzios: ['Já apareceram {n} búzios da Kianda. Dão sorte no mar.'], biscate: ['Alguém fez um favor {em} e nem olhou para o troco.', 'Boa notícia: mais um biscate acabado a horas. Até desconfiámos.'], casa: ['Há vizinho novo na banda. Levem um bolo, ou um bom-dia.'], roupa: ['Viram alguém muito grifado a passar {em}? Que banga!'], comida: ['A magoga desta esquina esgotou. O segredo continua segredo.'],
  amigo: ['Há cara nova {em}. Já perguntou onde se come bem.', 'Chegou mais um kamba à cidade. Quem o vir, cumprimente.'],
  calma: ['Hoje não há notícia nenhuma. Aproveitem, que é raro.', 'O largo ganhou um banco, e o banco já tem dono: o senhor das damas.', 'O gato da Folha teve quatro gatinhos em cima do jornal.', 'Pintaram o muro da paragem. Falta o passeio.', 'Há três noites sem apagão {em}. Batam na madeira, devagar.', 'Um buraco no Bairro Novo da Vala fez dois anos. Houve bolo.', 'A tia Zita ganhou outra vez a kixikila. Pedem recontagem.', 'Fúria do Beco e Real Poeira empataram. O árbitro apanhou o táxi.'],
};
// O que está a acontecer na cidade da internet: a Tina conta, uma vez cada um
export const ACONTECE = {
  cabaz: ['Atenção: há maços de kumbu no chão {em}! Quem chega primeiro, leva.', 'Está a cair kumbu {em}. Corram, mas olhem os carros!'],
  chuva: ['A Dona Cacimba não previu isto: está a chover kumbu!', 'Chapéus ao contrário, banda: cai kumbu na cidade toda!'],
  dobro: ['Hoje o trabalho rende a dobrar. Quem estava de folga, levante-se!', 'Ganhos a dobrar! É a hora de fazer aquele biscate.'],
  festa: ['Há festa de rua {em}! DJ, colunas e uma roda à tua espera.', '{Em} já se dança. Levem água e sapato fechado!'],
  corrida: ['Corrida de rua {em}! Quem tem pé pesado, é agora.', 'Aquecem os motores {em}. Quem só vê, fica no passeio!'],
  carrinha: ['Uma carrinha de valores anda {em} com a porta aberta. Cai um maço em cada curva!', 'Se virem uma carrinha a perder kumbu {em}, não avisem o condutor!'],
  mala: ['Perderam-se malas de kumbu {em}. Quem as achar, não precisa de ligar para cá!', 'Há malas cheias escondidas {em}. Sigam o apito do telefone!'],
  bola: ['Penáltis na rua {em}! O guarda-redes diz que ninguém lhe marca.', '{Em} há baliza, bola e um guarda-redes vaidoso. Vão lá calá-lo!'],
  meta: ['Corrida relâmpago! Há uma meta algures na cidade. Vale tudo menos asas.', 'Quem for a pé, corra. Quem for de carro, também!'],
  buzio: ['Há um búzio de ouro escondido em Luanda. Eu já espreitei debaixo da mesa!', 'Procura-se um búzio dourado. Quem o achar, não o ponha a secar!'],
  quente: ['Anda por aí uma mala que dá kumbu a quem a segura. Mas ninguém a segura muito tempo!', 'A mala quente está {em}. Cuidado, que queima!'],
  procurado: ['Há uma pessoa procurada pela cidade inteira. Se fores tu, desliga o rádio e corre!', 'Procura-se! Quem apanhar, ganha. Quem fugir, ganha mais!'],
  camiao: ['Um camião cheio de kumbu anda às voltas {em}. O dono jura que é tudo salário!', 'O camião do Dom Falcato passou {em}. Parece que ia com pressa!'],
  kalema: ['O mar da baía está a fugir! Quem deixou a torneira aberta?', 'Atenção à baía: o mar foi-se embora, mas volta. E volta zangado!'],
  modo: ['Hoje a cidade acordou diferente. Se não notaram, olhem outra vez!', 'Não ajustem o rádio: hoje a banda está mesmo assim.'],
};
// Publicidade: negócios que só existem aqui
export const ANUNCIO = [
  'Barraca da Avó Minga: magoga quente, gasosa fria e conselho grátis.', 'Stand Mô Kota: esse ruca tá bala! Uma só dona, dois só donos, três no máximo.', 'Barbearia Corte Fino. Entras com pressa, sais com banga.', 'Seguradora Maresia. O mar é bonito, mas não paga a pintura.', 'Banco da Baía. O teu kumbu dorme connosco, e não ressona.',
  'Palanca Shopping. A melhor sombra da cidade fica no segundo andar.', 'Cantina Mana Zita: arroz, óleo, sabão e kilapi com memória.', 'Esplanada Maré Mansa: o peixe já chegou. Só faltas tu.', 'Folha do Cacimbo. Às vezes chega amanhã, mas chega.', 'Oficina do Tio Beto. Se faz barulho, ele ouve.',
  'Bar Mô Kamba: cadeira de plástico, amizade de ferro. Se bebeste, vai de táxi.', 'Come & Anda: o petisco que cabe numa mão.', 'Tia Bebiana: trinta anos de funge sem um grumo.', 'Lavagem do Nandinho: carro, barco e consciência pesada.', 'Placa Kambas do Asfalto: lugar certo, preço certo, cinto apertado!',
  'Clube Brisa da Ilha: rebita às sextas. Traz o sapato engraxado.', 'Clube Calema: a noite começa tarde. Maiores de dezoito.', 'Geradores Boa Hora: quando a luz foge, nós ficamos.', 'Alfaiataria Kota Muatxi: fato à medida, prazo também.', 'Igreja Luz do Quintal: domingo às oito, com coro e cadeiras.',
  // Moco: só frases da própria marca
  'Moco. O teu negócio inteiro, agora num só lugar. Moco ponto a ó!', 'Chega de cadernos e Excel. Moco: gere menos, cresce mais.', 'Clientes que voltam e stock sempre certo. É a Moco.', 'Recomenda a Moco e ganha todos os meses. Moco ponto a ó!',
];
// Concursos em directo. buzina: carregar na buzina n vezes em seg segundos. vai: chegar a um sítio a tempo
export const CONCURSO = {
  abre: { buzina: ['Concurso da Buzina! {n} buzinadelas em {seg} segundos valem {valor} kwanzas. Já!', 'Ouvidos na rua! {n} buzinadelas em {seg} segundos, por {valor} kwanzas. Vai!'], vai: ['Corrida do Ouvinte! {sitio}, em {seg} segundos, por {valor} kwanzas!', 'Um envelope de {valor} kwanzas! Onde? {sitio}. Tens {seg} segundos!'] },
  ganhou: ['Temos vencedor! {valor} kwanzas para esse carro!', 'É isso mesmo! {valor} kwanzas são teus. Gasta com juízo!'], perdeu: ['Acabou o tempo, wi. Para a próxima é teu!', 'Quase! Mas quase não paga funge.'],
};
// Vinhetas: o nome da estação dito de fugida
export const VINHETA = { candonga: 'Rádio Candonga, oitenta e oito ponto nove. Tá a sair!', kianda: 'Kianda FM. A maré que embala.', onda: 'Onda da Baía. Deixa vir.', quintal: 'Rádio Quintal. Traz a tua cadeira.', malembe: 'Malembe FM… Já lá vamos…', entrudo: 'Rádio Entrudo! Não há dia sem apito!', mbanza: 'Rádio Mbanza. O norte no teu espelho.', esquina: 'Esquina FM. Diz bem ou diz melhor.' };
// Os bairros têm artigo: na Mutamba, no Cazenga, nos Coqueiros, em Viana
const artigo = z => /^(Talatona|Viana|Cacuaco|Alvalade|Luanda|Catete)/.test(z) ? 'e' : /^(Coqueiros|Combatentes|Mártires|Congolenses|Mulenvos)/.test(z) ? 'os' : /^(Ilha|Chicala|Fortaleza|Boavista|Marginal|Nova Marginal|Mutamba|Ingombota$|Cidade|Maianga|Samba$|Vila|Serra|Quiçama|Baixa|Praia|Corimba|Cuca|Terra|Mabor|Precol|Via|Valódia|Rua|Avenida|Estrada|Calçada|Alameda)/.test(z) ? 'a' : 'o';
export const onde = z => { const a = artigo(z), em = (a === 'e' ? 'em ' : 'n' + a + ' ') + z; return { zona: z, em, Em: em[0].toUpperCase() + em.slice(1), de: 'd' + a + ' ' + z }; };
// Horas ditas por extenso
const H = ['meia-noite', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'meio-dia'];
export const horas = h => { const a = Math.floor(h) % 24, m = Math.floor((h % 1) * 60 / 15), b = a === 0 ? H[0] : a <= 12 ? H[a] : H[a - 12]; return b + (m === 1 ? ' e um quarto' : m === 2 ? ' e meia' : m === 3 ? ' e quarenta e cinco' : '') + (a && a !== 12 ? a < 6 ? ' da madrugada' : a < 12 ? ' da manhã' : a < 20 ? ' da tarde' : ' da noite' : ''); };
export const contaFalas = () => { let n = 0; const v = x => { if (typeof x === 'string') n++; else if (Array.isArray(x)) { if (x.length === 2 && typeof x[0] === 'string' && typeof x[1] === 'string' && /^[a-z]+$/.test(x[0])) n++; else x.forEach(v); } else if (x && typeof x === 'object') Object.values(x).forEach(v); }; [CONVERSA, ANUNCIA, SAIU, TRANSITO, TEMPO, NOTICIA, ACONTECE, ANUNCIO, CONCURSO, VINHETA].forEach(v); return n; };
