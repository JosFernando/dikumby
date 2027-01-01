// Assuntos: a pessoa puxa conversa, pergunta uma coisa, ouve a resposta e, da próxima vez, lembra-se dela.
// Carrega-se só quando se fala com alguém. Em cada assunto: a, a primeira frase; o, as respostas [texto, simpatia, resposta, mais escolhas];
// v, o que diz na vez seguinte conforme a resposta dada. Quem: j jovem, a adulto, k kota. {f|m} é quem joga, [f|m] é quem fala.
const A = (id, quem, a, o, v, r = {}) => ({ id, quem, a, o, v, ...r });
export const ASSUNTOS = [
  A('comida', 'jak', 'Já comeste hoje? Estás com cara de fome.', [
    ['Comi funge ao almoço', 0.1, 'Funge é que é! E com quê?', [['Com calulu', 0.25, 'Calulu? Agora quem tem fome sou eu.'], ['Com kizaka', 0.2, 'Kizaka da boa cura qualquer tristeza.'], ['Só com molho', 0.1, 'Só molho? Anda cá a casa no domingo.']]],
    ['Ainda não comi nada', 0.1, 'Aka! A rua cansa mais de barriga vazia.', [['Onde é que se come bem?', 0.1, 'Segue o fumo da grelha. Nunca falha.'], ['Como mais tarde', 0, 'Mais tarde é agora, {mana|mano}.']]],
    ['Estou de dieta', 0.05, 'Dieta? Nesta banda? Boa sorte!']],
    ['Então, hoje também houve funge?', 'Já comeste, ou continuas a enganar a barriga?', 'E a dieta? Vi-te a olhar para a grelha.']),
  A('origem', 'jak', 'Tu não és daqui da rua, pois não?', [
    ['Moro noutro bairro', 0.1, 'E lá também falta a luz à hora da novela?', [['Falta sempre!', 0.2, 'Então somos família.'], ['Temos gerador', 0, 'Olha {a rica|o rico}! Convida.']]],
    ['Cheguei há pouco tempo', 0.1, 'Bem-vind{a|o}! Aqui aprende-se depressa.', [['Que conselho me dás?', 0.2, 'Cumprimenta toda a gente. Abre mais portas que a chave.'], ['Ainda me perco nas ruas', 0.1, 'Normal. Até o taxista se perde.']]],
    ['Sou da banda, sim', 0.1, 'Ya? Então sabes quem faz o melhor pão.', [['A padaria da esquina', 0.1, 'Errado. É a minha vizinha, mas não digas.'], ['Não faço ideia', 0.05, 'Ah! Então ainda tens muito que andar.']]]],
    ['Como vai o teu bairro? Já há luz?', 'Então, já te habituaste à cidade?', 'Olha {a|o} da banda! Já provaste o tal pão?']),
  A('lotaria', 'ja', 'Se te saísse a lotaria, o que fazias primeiro?', [
    ['Comprava uma casa', 0.1, 'Com quintal?', [['Com quintal e mangueira', 0.2, 'Então guarda-me um lugar à sombra.'], ['Um apartamento bem alto', 0.1, 'Alto e com o elevador parado. Força nas pernas!']]],
    ['Ajudava a família', 0.3, 'Bonito. E nunca mais ninguém te largava!'],
    ['Comprava um carro de luxo', 0.1, 'Para andar em que estrada?', [['Na Marginal, devagar', 0.15, 'Devagar, para toda a gente ver. Percebi.'], ['No autódromo, a fundo', 0.1, 'Avisa antes, que eu saio da frente.']]]],
    ['E a casa com que sonhavas, já saiu?', 'Como está a tua família?', 'Ainda vens a pé? E o carro de luxo?']),
  A('bola', 'jak', 'Viste o jogo ontem? Ainda estou sem voz!', [
    ['Vi! Que golaço', 0.2, 'O guarda-redes ainda anda à procura da bola!'],
    ['Perdi. Quem ganhou?', 0.1, 'Ninguém. Empate e três dedos pisados.', [['Então foi bom jogo', 0.1, 'Foi o melhor empate da minha vida.'], ['Só isso?', -0.05, 'Só? Tu não percebes nada de bola.']]],
    ['Não ligo a futebol', 0, 'Como é que dormes à noite?', [['Muito bem, por acaso', 0.15, 'Ah! Então o problema é meu.'], ['Gosto mais de basquete', 0.2, 'Basquete! Nisso mandamos nós em África.']]]],
    ['Logo há jogo outra vez. Vens ver?', 'Desta vez viste o jogo?', 'Continuas sem ver a bola? Que paz.']),
  A('mensagem', 'j', 'Achas que lhe mando mensagem ou espero?', [
    ['Manda já', 0.15, 'E se não responder?', [['Mandas outra vez', -0.05, 'Isso é conselho ou castigo?'], ['Vives a tua vida', 0.25, 'Falaste como a minha avó. Gostei.']]],
    ['Espera um bocado', 0.1, 'Estou à espera desde o Carnaval.', [['Então já chega', 0.2, 'Tens razão. Vou escrever. Ai, as mãos!'], ['Espera pelo próximo', 0.1, 'Ah, ah! Não tens pena nenhuma.']]],
    ['Liga, que é mais bonito', 0.2, 'Ligar? Já estou a tremer.']],
    ['Mandei a mensagem! Respondeu com um coração.', 'Ainda espero. Mas agora com calma.', 'Liguei! Falámos duas horas. Lá se foi o saldo.']),
  A('bumba', 'jak', 'E tu, andas a bumbar ou à procura?', [
    ['Estou a trabalhar', 0.1, 'Boa. E o patrão paga a horas?', [['Paga, sim', 0.1, 'Então não o largues.'], ['Paga quando se lembra', 0.15, 'Oferece-lhe um calendário nos anos.']]],
    ['Ando à procura', 0.1, 'Na praça precisam sempre de quem carregue.', [['Vou lá ver', 0.2, 'Vai cedo. Às sete já está tudo escolhido.'], ['Quero coisa melhor', 0, 'Toda a gente quer. Começa por uma.']]],
    ['Trabalho para mim', 0.2, '{Patroa|Patrão}! Então hoje a gasosa é tua.']],
    ['E o patrão, já pagou?', 'Já arranjaste bumba?', 'Como vai o negócio, {patroa|patrão}?']),
  A('galo', 'ak', 'Também ouviste o galo às três da manhã?', [
    ['Ouvi! Que raiva', 0.15, 'Fazemos dele um caldo?', [['Coitado do galo', 0.15, 'Coitado de mim, que me levanto às cinco!'], ['Eu levo o jindungo', 0.25, 'Ah, ah! Assim é que se fala.']]],
    ['Durmo como uma pedra', 0.1, 'Que inveja. Vendes-me esse sono?'],
    ['O galo é meu', -0.05, 'É teu? Então temos assunto sério.', [['Estava a brincar', 0.2, 'Ufa! Já ia chamar a comissão de moradores.'], ['Vou ensinar-lhe as horas', 0.25, 'Compra-lhe um relógio. Eu ajudo a pagar.']]]],
    ['O galo voltou a cantar às três!', 'Dormiste outra vez como uma pedra?', 'E o teu galo, já sabe as horas?'], { h: [5, 12] }),
  A('mota', 'ja', 'Tens coragem de andar de mota neste trânsito?', [
    ['Todos os dias', 0.05, 'E de capacete?', [['Sempre', 0.25, 'Assim é que é. Cabeça só há uma.'], ['Às vezes…', -0.05, 'Às vezes não chega, {mana|mano}.']]],
    ['Nem pensar', 0.1, 'Nem eu. Prefiro chegar tarde e inteir[a|o].'],
    ['Só com um piloto de confiança', 0.1, 'E conheces algum?', [['O da placa', 0.05, 'Esse? Esse voa!'], ['Ando à procura', 0.1, 'Escolhe o que tem dois capacetes.']]]],
    ['Ainda andas de mota? E o capacete?', 'Continuas a pé? Fazes bem.', 'Já tens piloto de confiança?']),
  A('danca', 'ja', 'Sabes dançar kizomba ou só finges?', [
    ['Danço bem', 0.1, 'Quem dança bem não diz. Mostra.', [['Então logo mostro', 0.2, 'Fica combinado. Levo os sapatos bons.'], ['Hoje doem-me os pés', 0.05, 'Ah! A desculpa de quem finge.']]],
    ['Só finjo', 0.2, 'Ah, ah! Ao menos dizes a verdade. É só ouvir o baixo.'],
    ['Prefiro kuduro', 0.1, 'Kuduro é para joelhos novos.', [['Os meus aguentam', 0.1, 'Fala comigo daqui a vinte anos.'], ['Então ensina-me semba', 0.25, 'Semba é com o coração. Os pés vão atrás.']]]],
    ['Então, quando é que mostras essa kizomba?', 'Já ouves o baixo ou continuas a fingir?', 'Como vão esses joelhos?']),
  A('influencia', 'a', 'O meu filho quer ser influenciador. Que faço?', [
    ['Deixa-o tentar', 0.1, 'E quem paga os dados?', [['Ele que lave o carro', 0.2, 'Boa! Lava o carro e filma.'], ['Tu, claro', 0.05, 'Eu sabia que a conta era minha.']]],
    ['Primeiro a escola', 0.25, 'Foi o que eu disse. Fez um vídeo a imitar-me.'],
    ['Segue-o também', 0.2, 'Já segui. Pus um coração e bloqueou-me.']],
    ['O meu filho já tem doze seguidores. Dez são primos.', 'O meu filho passou de classe! Agora filma.', 'Desbloqueou-me! Precisa de saldo.']),
  A('antigo', 'k', 'No meu tempo isto era tudo mato, sabias?', [
    ['Conta, conta', 0.25, 'Ia-se à Ilha a pé e voltava-se com peixe.', [['E quem cozinhava?', 0.2, 'A rua toda. Ninguém comia de porta fechada.'], ['E o mato, tinha bichos?', 0.2, 'Tinha. O pior era o meu irmão.']]],
    ['Era um tempo bom', 0.15, 'Bom e duro. Agora é duro e com internet.'],
    ['Prefiro agora', 0, 'É porque ainda não te doem os joelhos.']],
    ['Vieste ouvir mais histórias? Chega cá.', 'Olha quem gosta do tempo antigo!', 'E o teu tempo novo, está a correr bem?']),
  A('conselho', 'k', 'Queres um conselho de graça?', [
    ['Quero, sim', 0.25, 'Não emprestes o que te faz falta amanhã.', [['Aprendi isso tarde', 0.2, 'Todos aprendemos tarde. Por isso é que aviso.'], ['E se for um amigo?', 0.25, 'Então dá. Emprestar é que estraga amizades.']]],
    ['Depende do conselho', 0.1, 'Bebe água. Este serve a toda a gente.'],
    ['Já tenho muitos', 0, 'E algum serviu?', [['Ainda não', 0.15, 'Então faltava o meu: tem paciência.'], ['Todos!', 0.05, 'Mentira! Mas gostei da cara.']]]],
    ['Seguiste o meu conselho?', 'Tens bebido água?', 'Já te serviu algum conselho?']),
  A('som', 'ak', 'O meu vizinho põe música até às quatro. E agora?', [
    ['Fala com ele', 0.15, 'Falei. Convidou-me para a festa.', [['E foste?', 0.2, 'Fui. O pior é que estava boa.'], ['Que vizinho simpático', 0.1, 'Simpático e com colunas novas.']]],
    ['Põe a tua mais alta', 0.1, 'Agora somos dois e a rua não dorme.'],
    ['Algodão nos ouvidos', 0.1, 'Boa. Mas depois não ouço a água a chegar!']],
    ['O vizinho baixou o som. Até estranhei.', 'Ganhei a guerra do som. Perdi o sono.', 'O algodão resultou! Perdi foi a água.']),
  A('agua', 'jak', 'A tua casa tem água hoje?', [
    ['Tem', 0.05, 'Corre e enche tudo, que isso não dura.'],
    ['Nem uma gota', 0.1, 'Somos dois. Já tens bidão?', [['Tenho três', 0.15, 'Três? Isso é riqueza.'], ['Só um, e furado', 0.2, 'Aiué! Passa lá em casa, que te empresto um.']]],
    ['Tenho tanque', 0.05, 'Então já sei onde vou lavar a roupa!']],
    ['Encheste os bidões, como eu disse?', 'Já voltou a água à tua casa?', 'E o tanque, ainda cheio? Levo a roupa?']),
  A('roupa', 'ja', 'Diz a verdade: esta roupa fica-me bem?', [
    ['Estás um espectáculo', 0.35, 'Ai! Já ganhei a semana.'],
    ['A cor é que é forte', 0.05, 'É para me verem da Ilha.', [['Então resulta', 0.2, 'Ah, ah! Era essa a ideia.'], ['Até da Lua se vê', 0.1, 'Que língua! Mas ri-me.']]],
    ['Já te vi melhor', -0.2, 'Hum. E eu a pensar que nos dávamos bem.', [['Estava a brincar', 0.25, 'Não se brinca com a minha banga.'], ['Quem gosta diz a verdade', 0.15, 'Tens razão. Vou trocar de sapatos.']]]],
    ['Olha quem tem bom gosto!', 'Hoje vim mais discret[a|o], por tua causa.', 'Troquei os sapatos. E agora?']),
  A('sogra', 'a', 'A minha sogra vem passar o fim de semana.', [
    ['Que bom!', 0.05, 'Tu não conheces a minha sogra.', [['Cozinha mal?', 0.1, 'Cozinha bem de mais! Engordo e ela reclama.'], ['Fala muito?', 0.15, 'Até a dormir, {mana|mano}. Até a dormir!']]],
    ['Força!', 0.2, 'Obrigad[a|o]. Alguém precisa de ajuda no sábado?'],
    ['Leva-a à Ilha', 0.25, 'Peixe grelhado e ela fica contente. Génio!']],
    ['A sogra já foi. Deixou comida para um mês.', 'Sobrevivi à sogra. Com saudades, até.', 'Levei a sogra à Ilha. Quer ir outra vez!']),
  A('kixikila', 'ak', 'Conheces a nossa kixikila? Somos doze.', [
    ['Como é que funciona?', 0.15, 'Todos os meses cada um põe, e um leva o bolo.', [['E se alguém foge?', 0.15, 'Foge? Conhecemos a mãe de toda a gente.'], ['Parece-me bem', 0.15, 'É bem. Mas só com gente que se conhece.']]],
    ['Já estou noutra', 0.1, 'E quem leva o bolo este mês?', [['Eu!', 0.2, 'Então paga aí uma gasosa!'], ['A vizinha, como sempre', 0.15, 'Há sempre uma vizinha.']]],
    ['Não confio nisso', 0, 'Fazes bem. Só se faz com quem se conhece.']],
    ['A kixikila este mês é minha! Estou ric[a|o].', 'E a tua kixikila, já te calhou o bolo?', 'Continuas a guardar o kumbu no colchão?']),
  A('luz', 'jak', 'A luz foi-se outra vez na tua rua?', [
    ['Foi, às sete em ponto', 0.15, 'Sempre à hora da novela! É de propósito.'],
    ['Não, hoje há luz', 0.1, 'Não digas alto, que eles ouvem.'],
    ['Tenho candeeiro', 0.15, 'Com candeeiro até o feijão sabe melhor.']],
    ['Então, já voltou a luz?', 'Ainda tens luz? Não digas a ninguém.', 'E o candeeiro, ainda tem petróleo?'], { h: [18, 4] }),
  A('praia', 'ja', 'Domingo vou à Ilha. Quem leva a geleira?', [
    ['Levo eu', 0.2, 'Com quê lá dentro?', [['Gasosa e água', 0.2, 'Boa. Eu levo a grelha e a fome.'], ['Só gelo', 0.1, 'Só gelo? Vens fazer companhia ao peixe?']]],
    ['Leva tu', 0, 'Sempre eu! Então tu levas a sombra.'],
    ['Não sei nadar', 0.15, 'Nem eu. Vou é comer.']],
    ['Domingo esperei pela tua geleira!', 'A sombra que ias levar fez-me falta.', 'Então, já aprendeste a nadar?']),
  A('carro', 'ja', 'Se pudesses escolher um carro, qual era?', [
    ['Um jipe grande', 0.1, 'Para os buracos, não é?', [['Para os buracos', 0.15, 'Com um jipe, o buraco é que tem medo.'], ['Para a banga', 0.15, 'Ah, ah! Ao menos confessas.']]],
    ['Um desportivo', 0.1, 'E as lombas? Ficas lá em cima a baloiçar!'],
    ['Um candongueiro', 0.2, 'Boa! Esse paga-se sozinho.']],
    ['E o jipe, já o compraste?', 'Vi um desportivo preso numa lomba. Lembrei-me de ti.', 'Então, {patroa|patrão} do candongueiro?']),
  A('cao', 'jak', 'Há um cão que me segue desde a semana passada.', [
    ['Já te adoptou', 0.2, 'E quem é que alimenta quem?', [['Ele a ti', 0.15, 'Por acaso já me trouxe um chinelo.'], ['Tu a ele', 0.2, 'Já come melhor do que eu.']]],
    ['Tens de lhe dar um nome', 0.25, 'Chamo-lhe Troco. Aparece sempre no fim.'],
    ['Não lhe ligues', 0, 'Não liguei três dias. Agora dorme-me à porta.']],
    ['O cão ficou comigo. Ressona mais do que eu.', 'O Troco manda cumprimentos!', 'O cão ganhou. Já tem cama.']),
  A('estudo', 'j', 'Estudar à noite ou trabalhar de dia?', [
    ['Os dois', 0.1, 'E dormir, quando?', [['No candongueiro', 0.2, 'Já faço isso! Acordo sempre na paragem errada.'], ['Ao domingo', 0.1, 'Ao domingo a minha mãe lava o tapete às seis.']]],
    ['Estuda primeiro', 0.2, 'Foi o que a minha mãe disse, de chinelo na mão.'],
    ['Trabalha e junta', 0.1, 'Juntar é que é difícil. O kumbu tem pernas.']],
    ['Faço os dois. Já falo a dormir.', 'Passei a Matemática! Com dez, mas passei.', 'Já juntei metade. A outra metade fugiu.']),
  A('novela', 'ak', 'Não me contes o fim da novela!', [
    ['Ele casa com a outra', -0.15, 'Xé! Eu pedi! Já não te falo.', [['Estava a inventar', 0.3, 'Ufa! Ia ter uma coisa.'], ['Desculpa, saiu-me', 0.1, 'Saiu-te e estragou-me a semana.']]],
    ['Nem sei qual é', 0, 'É a das nove! A rua pára toda.'],
    ['Da minha boca não sai nada', 0.25, 'Gente séria! Assim dá gosto.']],
    ['Vi o fim. Ele casou com a outra. Tu sabias!', 'Já viste a novela das nove?', 'Vi o fim! Agora já podes falar.']),
  A('tomate', 'ak', 'Viste o preço do tomate?', [
    ['Vi e fui-me embora', 0.15, 'Agora come-se com os olhos.'],
    ['Planta em casa', 0.15, 'Plantei. A galinha da vizinha comeu tudo.', [['Come a galinha', 0.15, 'Ah, ah! Isso dá guerra de muro.'], ['Pede-lhe ovos em troca', 0.3, 'Ora aí está! Diplomacia.']]],
    ['Não cozinho', 0, 'E comes o quê, vento?']],
    ['O tomate arreou! Aproveita hoje.', 'A vizinha já me dá três ovos por dia.', 'Então, já aprendeste a fazer um molho?']),
  A('cara', 'jak', 'Conheço a tua cara. De onde é?', [
    ['Do mercado, talvez', 0.1, 'Isso! Discutimos o último ananás.', [['E quem ganhou?', 0.15, 'Ganhou a vendedora.'], ['O ananás era meu', 0.15, 'Era de quem chegou primeiro!']]],
    ['Da televisão', 0.15, 'A sério? Então dá cá um autógrafo.'],
    ['Não me parece', 0, 'Então tens uma cara muito comum.']],
    ['{A|O} do ananás! Sem rancor?', 'Olha a estrela da televisão!', 'Agora já conheço mesmo a tua cara.']),
  A('transito', 'ja', 'Quanto tempo levaste no trânsito hoje?', [
    ['Duas horas', 0.1, 'Só? Tiveste sorte.'],
    ['Vim a pé', 0.2, 'Foste quem chegou primeiro, aposto.'],
    ['A minha alma ainda lá está', 0.25, 'Ah, ah! A minha ficou no Primeiro de Maio.']],
    ['Hoje foram quantas horas de trânsito?', 'Ainda a pé? Essas pernas valem ouro.', 'A tua alma já chegou?']),
  A('musica', 'jak', 'Que som é que andas a ouvir?', [
    ['Kuduro', 0.1, 'Então andas com energia. E os vizinhos?', [['Dançam comigo', 0.2, 'Essa é a melhor rua da cidade.'], ['Batem na parede', 0.1, 'Batem no compasso, ao menos?']]],
    ['Semba antigo', 0.2, 'Bom gosto! O meu pai chorava com semba.'],
    ['Kizomba', 0.15, 'Com kizomba até a rua anda mais devagar.']],
    ['Ainda no kuduro? Que energia!', 'Ontem ouvi um semba e lembrei-me de ti.', 'Tens aí mais kizomba da boa?']),
  A('elevador', 'ja', 'Moro no oitavo e o elevador morreu.', [
    ['É boa ginástica', 0.1, 'Com a botija de gás às costas?', [['Sobe-a com uma corda', 0.2, 'Já tentei. Ficou na varanda do quinto.'], ['Muda-te para baixo', 0.05, 'Lá em baixo entra a rua toda.']]],
    ['Queixa-te ao administrador', 0.1, 'Ele mora no primeiro. Não sente nada.'],
    ['Fica em casa', 0, 'E o pão, sobe sozinho?']],
    ['Já subo ao oitavo sem parar!', 'O administrador mudou-se para o nono. Há elevador!', 'O pão continua a não subir sozinho.']),
  A('casamentos', 'ja', 'Tenho três casamentos no mesmo dia!', [
    ['Vai aos três', 0.15, 'E o estômago?', [['Em cada um, um prato', 0.25, 'Entrada, prato e bolo. Génio!'], ['Leva marmita', 0.2, 'Ah, ah! Pensas como a minha tia.']]],
    ['Escolhe a melhor comida', 0.15, 'É o da prima. Mas a música é fraca.'],
    ['Fica a descansar', 0, 'E as prendas que já comprei?']],
    ['Fui aos três! Ainda não tenho fome.', 'A prima casou. E o bolo valeu a pena.', 'Mandei as prendas pelo candongueiro.']),
  A('emprestas', 'jak', 'Se te pedem kumbu emprestado, emprestas?', [
    ['Empresto', 0.15, 'E se a pessoa desaparece?', [['Fico sem os dois', 0.15, 'Pois é. Sai cara, essa amizade.'], ['Vou falar com a mãe', 0.25, 'Ah, ah! Essa é infalível.']]],
    ['Não empresto', 0, 'Enche o bolso e esvazia a mesa.'],
    ['Depende de quem é', 0.15, 'Resposta de quem já perdeu kumbu.']],
    ['Já te pagaram o que emprestaste?', 'Ainda ninguém te deve nada? Que sossego.', 'Ontem emprestei. Lembrei-me de ti tarde de mais.']),
  A('desejo', 'jak', 'Na baía, ao nascer do sol, pede-se um desejo.', [
    ['E cumpre-se?', 0.15, 'O meu cumpriu: um dia sem trânsito.', [['A sério?', 0.15, 'Era feriado. Mas contou!'], ['Vou experimentar', 0.25, 'Vai cedo. Às seis já lá está o sol.']]],
    ['Já pedi um', 0.15, 'Então não contes, que estraga.'],
    ['Acordo sempre tarde', 0.1, 'Então pede um despertador.']],
    ['Foste ver o nascer do sol?', 'E o teu desejo, já se cumpriu?', 'Já acordas mais cedo?']),
  A('entrevista', 'j', 'Amanhã tenho uma entrevista. Dá-me uma dica!', [
    ['Chega antes da hora', 0.2, 'Com este trânsito, tenho de sair hoje.'],
    ['Olha nos olhos e fala claro', 0.25, 'Olhos, claro, respira. Ya. Eu consigo.'],
    ['Leva fato', 0.1, 'Tenho o do meu tio. Cabem lá dois.', [['Vai com o teu estilo', 0.2, 'Isso! E com os sapatos engraxados.'], ['Aperta-o com alfinetes', 0.2, 'Se espirro, fico sem casaco!']]]],
    ['Fiquei com o lugar! Cheguei antes do porteiro.', 'Fiquei com o lugar! Olhei nos olhos de todos.', 'A entrevista correu bem. O fato é que não.']),
  A('mae', 'j', 'A minha mãe já ligou sete vezes. Atendo?', [
    ['Atende já!', 0.2, 'Se for por causa da loiça, a culpa é tua.'],
    ['Manda mensagem', 0.05, 'Ela responde às mensagens com chamadas.'],
    ['Corre para casa', 0.2, 'Por dentro já estou a correr.']],
    ['Era por causa da loiça. Eu avisei.', 'A minha mãe agora manda áudios de dez minutos.', 'Cheguei a casa a tempo. Havia bolo!']),
  A('muro', 'ak', 'No sábado pintamos o muro da rua. Vens?', [
    ['Venho', 0.35, 'Boa! Traz roupa velha. Há caldo no fim.', [['De que cor?', 0.1, 'Azul, se a rua toda concordar.'], ['O caldo convenceu-me', 0.2, 'Convence sempre toda a gente.']]],
    ['Sábado não posso', 0, 'Pronto. Guardo-te um bocado de muro.'],
    ['Quem paga a tinta?', 0.05, 'Cada um traz um resto. Vai sair um arco-íris.']],
    ['O muro ficou lindo. Já lá passaste?', 'Ainda está lá o teu bocado de muro.', 'O muro ficou às riscas. E ficou bonito!']),
  A('calulu', 'ak', 'Sabes o segredo de um bom calulu?', [
    ['O peixe seco', 0.15, 'É metade do segredo. E a outra metade?', [['Quiabo e paciência', 0.35, 'Alguém te ensinou bem!'], ['Jindungo à mão cheia', 0.1, 'À mão cheia? Queres matar a visita?']]],
    ['O óleo de palma', 0.15, 'Certo. Mas sem pressa, que ele queima.'],
    ['Comprar feito', 0, 'Ai! Não digas isso à tua avó.']],
    ['Já fizeste o calulu com paciência?', 'Não queimaste o óleo, pois não?', 'Ainda compras o calulu feito?']),
  A('kalandula', 'jak', 'Já foste ver as quedas de Kalandula?', [
    ['Já. Que beleza!', 0.15, 'Vim de lá molhad[a|o] e feliz. E a estrada?', [['Comprida, mas boa', 0.1, 'Com ginguba e música passa depressa.'], ['Dormi o caminho todo', 0.05, 'Perdeste metade da viagem!']]],
    ['Ainda não', 0.1, 'Vai! A água parece fumo a subir.'],
    ['Prefiro o mar', 0.1, 'Então tens o Mussulo. Mas um dia vai lá.']],
    ['Quando voltas a Kalandula? Leva-me!', 'Já marcaste a viagem a Kalandula?', 'E o mar, como estava?']),
  A('gasosa', 'ja', 'Pediram-me uma gasosa e eu dei mesmo uma gasosa.', [
    ['E o agente?', 0.2, 'Bebeu-a, riu-se e mandou-me seguir.'],
    ['Fizeste bem', 0.15, 'Papéis em dia e cara séria. O resto é conversa.'],
    ['Que coragem!', 0.15, 'Coragem? Eu estava a tremer.']],
    ['O agente da gasosa já me cumprimenta!', 'Tens os papéis em dia, não tens?', 'Hoje já não tremi. Era só a carta.']),
  A('trancas', 'j', 'Tranças ou cabelo solto para sábado?', [
    ['Tranças', 0.15, 'São cinco horas sentada, mas duram um mês.'],
    ['Solto', 0.15, 'Solto e com o vento da Ilha. Estou a ver!'],
    ['Ficas bem com tudo', 0.3, 'Ai, tu sabes falar!']],
    ['Fiz as tranças! Doeu, mas valeu.', 'Fui de cabelo solto. Levei com o vento todo.', 'Ainda te lembras do que me disseste? Eu lembro.'], { f: 1 }),
  A('barba', 'j', 'Faço a barba ou deixo crescer?', [
    ['Faz', 0.1, 'Fico com cara de quem ainda pede mesada.'],
    ['Deixa crescer', 0.15, 'Cresce só de um lado. Falta o outro.'],
    ['Pergunta ao barbeiro', 0.15, 'Ele diz sempre que sim. É o negócio dele.']],
    ['Fiz a barba. Pediram-me o bilhete à porta.', 'O outro lado da barba já chegou!', 'O barbeiro disse que sim. Como eu disse.'], { f: 0 }),
  A('candongueiro', 'jak', 'O candongueiro deixou-me longe e diz que foi à porta.', [
    ['À porta de quem?', 0.25, 'À do mecânico dele!'],
    ['Amanhã paga menos', 0.1, 'O cobrador tem memória de elefante.'],
    ['Andar faz bem', 0, 'Com duas melancias ao colo?']],
    ['Hoje deixou-me mesmo à porta! Milagre.', 'Paguei menos. Ainda me olha de lado.', 'As melancias mandam-te cumprimentos.']),
  A('noite', 'jak', 'À noite, a cidade até parece outra, não achas?', [
    ['Mais bonita', 0.15, 'E mais fresca. É quando a gente respira.'],
    ['Mais perigosa', 0.05, 'Anda onde há luz e gente. E telemóvel no bolso.'],
    ['Igual, mas às escuras', 0.1, 'Ah, ah! Falta-te poesia.']],
    ['Outra vez a passear à noite?', 'Andas pela luz, como te disse?', 'Já achaste poesia nesta rua?'], { h: [19, 5] }),
  A('mar', 'ak', 'O mar hoje está com vontade de conversar.', [
    ['E o que diz ele?', 0.2, 'Que quem tem pressa não apanha peixe.'],
    ['Está bom para nadar?', 0.1, 'Perto da areia, sim. Lá fora puxa.'],
    ['Enjoo só de olhar', 0.1, 'Então come o peixe de costas para ele.']],
    ['O mar perguntou por ti.', 'Foste nadar? Perto da areia, espero.', 'Já olhas para o mar sem enjoar?'], { z: /ilha|mussulo|samba|benfica|marginal/i }),
  A('iguais', 'ja', 'Aqui os prédios são todos iguais. Já erraste a porta?', [
    ['Já, e abri!', 0.2, 'E quem lá estava?', [['Uma família a jantar', 0.2, 'E ficaste para jantar, espero!'], ['Um cão enorme', 0.2, 'Assim aprende-se o número de cor.']]],
    ['Nunca', 0, 'Espera pela noite. Ainda são mais iguais.'],
    ['Vou pela cor', 0.1, 'E quando pintarem, vais pelo cheiro?']],
    ['Hoje acertaste na porta?', 'Ainda não erraste? Vais ver.', 'Pintaram o meu prédio. E agora?'], { z: /kilamba|zango/i }),
  A('trela', 'ja', 'Nesta zona até os cães andam de trela e perfume.', [
    ['E tu, tens cão?', 0.1, 'Tenho um gato. Acha que é o senhorio.'],
    ['É outra vida', 0.05, 'É a mesma vida com ar condicionado.'],
    ['Prefiro o meu bairro', 0.15, 'Também eu. Aqui ninguém pede sal.']],
    ['O gato subiu-me a renda.', 'O ar condicionado avariou. Voltámos à vida normal.', 'Como vai o teu bairro? Ainda pedem sal?'], { z: /talatona|patriota/i }),
  A('mujimbo', 'jak', 'Aqui toda a gente sabe tudo de toda a gente.', [
    ['E de mim, o que se diz?', 0.15, 'Que andas muito e paras pouco.'],
    ['Isso é bom ou mau?', 0.15, 'É bom quando adoeces. É mau quando namoras.'],
    ['Eu não ouvi nada', 0.15, 'Gente discreta. Vais durar aqui muito tempo.']],
    ['Já perguntaram por ti esta manhã.', 'Andas a namorar? Não digo a ninguém…', 'Continuas sem ouvir nada, não é?'], { z: /rangel|sambizanga|cazenga|hoji|viana|cacuaco|maianga/i }),
];
const dentro = (h, [a, b]) => a < b ? h >= a && h < b : h >= a || h < b, LETRA = { jovem: 'j', adulto: 'a', kota: 'k' };
// Um assunto para esta pessoa, a esta hora e neste bairro, que ela ainda não tenha puxado. Os do bairro e os da hora têm preferência
export function escolhe(p, hora, ultimos = []) {
  const ja = p.assuntos ||= {}, q = LETRA[p.idade] || 'a', L = ASSUNTOS.filter(a => a.quem.includes(q) && !(a.id in ja) && (!a.h || dentro(hora, a.h)) && (!a.z || a.z.test(p.zona || '')) && (a.f === undefined || (p.f === 'f') === !!a.f)); if (!L.length) return null;
  const N = L.filter(a => !ultimos.includes(a.id)), M = N.length ? N : L, E = M.filter(a => a.z || a.h); return E.length && Math.random() < 0.35 ? E[(Math.random() * E.length) | 0] : M[(Math.random() * M.length) | 0];
}
// O que a pessoa diz quando te volta a ver, uma vez por cada assunto
export function volta(p) { const f = p.fio; if (!f || f.dito) return null; f.dito = true; return ASSUNTOS.find(a => a.id === f.id)?.v?.[f.i] || null; }
