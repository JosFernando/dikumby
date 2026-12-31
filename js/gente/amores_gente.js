// Quem se pode conhecer melhor. Oito pessoas com vida própria: onde andam a cada hora, de que gostam, o que perguntam.
// E as conversas que servem a qualquer pessoa que deixe o número. Toda a gente aqui é adulta e pode sempre dizer que não.
// Nas falas: {ela|ele} acerta-se por quem ouve (o jogador), [ela|ele] por quem fala. Resposta: [texto, quanto agrada, o que se ouve].
import { POSE } from './poses.js';

// onde: [das, às, sítio, pose, objecto na mão]. vida: [o que conta, o que fica escrito na ficha]. mora: perto de que sítio se vai buscar
export const GENTE = {
  ndapa: {
    nome: 'Ndapa', look: 'elega4', v: 0, f: 'f', anos: 29, faz: 'arquitecta', feitio: 'sabio', mora: 'ginga', cor: '#b0703a', prenda: 'livro', sitio: 'miradouro', nao: 'atraso', onde: [[8, 12.5, 'ginga', POSE.le, 'livro'], [15, 18.6, 'marginal', POSE.olha], [19, 22.5, 'mutamba', POSE.telefona, 'telefone']],
    oi: ['Estás a tapar-me o prédio. Não faz mal, ele não foge.', 'Eu estava a contar as varandas. Perdi-me por tua causa.'],
    vida: [['Passo os dias a desenhar casas para os outros. A minha ainda está no papel.', 'Desenha casas. A dela ainda está no papel'], ['Se combinamos às cinco, às cinco e um já estou a ir embora. Não é maldade, é relógio.', 'Não perdoa atrasos'], ['As flores murcham em dois dias. Um livro aguenta três mudanças de casa.', 'Prefere um livro a um ramo de flores'], ['Há um miradouro para lá do Benfica onde a terra parece a Lua. É o único sítio onde eu me calo.', 'O sítio dela é o Miradouro da Lua']],
    Q: [
      ['Dão-te um terreno vazio. O que é que lá pões primeiro?', [['Uma árvore, e a casa à volta dela', 1, 'À volta da árvore! Podes vir trabalhar comigo.'], ['Um muro bem alto', -0.3, 'Muro… e quem é que vai bater à tua porta?'], ['Lugar para quatro carros', -0.1, 'E tu dormes onde? Na bagageira?']]],
      ['Qual é para ti a casa mais bonita de Luanda?', [['A tua, que ainda está no papel', 1, 'Ouviste mesmo o que eu te contei. Não estava à espera.'], ['Os prédios antigos da Baixa', 0.6, 'Com as varandas todas. Só lhes falta quem cuide.'], ['A mais alta que houver', -0.2, 'Alto não é bonito. Alto é só alto.']], 0],
      ['Quero tirar uma parede à minha sala. Que me dizes?', [['Vê primeiro o que é que ela segura', 1, 'Essa resposta vale um diploma.'], ['Deita abaixo e depois logo se vê', -0.3, 'Depois vê-se o quê? O vizinho de cima?'], ['Pinta-a de amarelo e deixa-a ficar', 0.5, 'Barato e alegre. Estou a gostar.']]],
      ['Ontem cheguei vinte minutos antes da hora. Achas grave?', [['Eu já lá estava há vinte e um', 1, 'Ah! Então somos dois relógios.'], ['Mais cedo também é fora de horas', 0.4, 'Isso é filosofia de quem dorme bem.'], ['Eu chego sempre depois de toda a gente', -0.6, 'Ainda bem que avisas. Trago um livro.']], 1],
    ],
    la: ['Olha. Isto ninguém desenhou, foi só chuva e tempo.', 'Shiu. Agora é a parte em que a gente não diz nada.'],
  },
  weza: {
    nome: 'Weza', look: 'elega2', v: 0, f: 'f', anos: 27, faz: 'DJ', feitio: 'alegre', mora: 'saopaulo', cor: '#8c2f7a', prenda: 'mucua', sitio: 'danca', nao: 'silencio', onde: [[11, 14.6, 'congolenses', POSE.filma, 'telefone'], [16.6, 20, 'ilha', POSE.danca], [20.6, 27, 'clube', POSE.telefona, 'telefone']],
    oi: ['Espera, espera… Ouves este gerador? Está quase em cento e vinte e oito batidas.', 'Tu andas no tempo ou fora dele? Deixa ver os pés.'],
    vida: [['De noite sou a DJ Cacimba. De dia sou a filha da Dona Alzira e lavo a loiça.', 'À noite é a DJ Cacimba'], ['Gravo sons da rua: o cobrador, o gerador, a chuva no zinco. Depois ponho-lhes um bombo por baixo.', 'Grava os sons da rua e faz música com eles'], ['Podem dar-me jóias. Mas se me derem uma mucua, eu caso com a mucua.', 'Perde-se por uma mucua'], ['Um encontro sem dançar é uma reunião.', 'Para ela, sair é dançar']],
    Q: [
      ['Fecha os olhos. Que som é que esta cidade faz?', [['Um cobrador a chamar para São Paulo', 1, 'Paulo, Paulo, Paulo! Já tenho esse gravado.'], ['Muita buzina', 0.3, 'Buzina em lá menor. Quase todas.'], ['Barulho, só barulho', -0.4, 'Barulho? Isso é a orquestra a afinar!']]],
      ['Pista vazia, ninguém se mexe. O que é que se faz?', [['Vou eu para o meio', 1, 'Assim é que se salva uma noite!'], ['Pede-se um semba antigo', 0.7, 'E os kotas levantam-se todos. Esperteza!'], ['Espera-se que alguém comece', -0.3, 'Se toda a gente esperar, a gente dança em Março.']]],
      ['Que nome de palco é que me davas?', [['O teu já é bom: DJ Cacimba', 1, 'Fizeste o trabalho de casa! Ponto para ti.'], ['Rainha do Bombo', 0.5, 'Vou guardar para o meu primeiro disco.'], ['Weza chega bem', 0.2, 'A minha mãe também acha.']], 0],
      ['Aumento o volume ou deixo os vizinhos dormir?', [['Convida os vizinhos', 1, 'Problema resolvido! E trazem as cadeiras.'], ['Baixa, amanhã é dia de trabalho', 0.2, 'Coração mole. Está bem, só um bocadinho.'], ['Aumenta até o reboco cair', 0.5, 'Tu és um perigo. Gosto.']]],
    ],
    la: ['Esta! Esta é a música. Não digas nada, dança.', 'Se me pisares, eu perdoo. À segunda, cobro.'],
  },
  luena: {
    nome: 'Luena', look: 'elega7', v: 0, f: 'f', anos: 28, faz: 'estilista', feitio: 'vaidoso', mora: 'congolenses', cor: '#3f6f8c', prenda: 'pano', sitio: 'mesa', nao: 'desleixo', onde: [[8, 13, 'saopaulo', POSE.mostra, 'pano'], [16, 19.4, 'marginal', POSE.posa], [20, 23.5, 'mutamba', POSE.telefona, 'telefone']],
    oi: ['Não te mexas. Esse corte assim… hum. Podes mexer-te.', 'Quem é que te vestiu hoje? Foste tu? Está bem, está bem.'],
    vida: [['Comecei a coser bonecas de trapo no quintal. Hoje coso vestidos e as bonecas ainda me fazem companhia.', 'Começou por coser bonecas de trapo'], ['Samakaka verdadeira conta-se pelos desenhos. Eu conto-os todos antes de cortar.', 'Conta os desenhos do pano antes de o cortar'], ['Dêem-me um pano bonito e esqueçam as flores.', 'Um bom pano vale mais do que flores'], ['Eu penso melhor sentada numa esplanada, a ver as pessoas passar vestidas.', 'Gosta de uma mesa de esplanada']],
    Q: [
      ['Casamento no Kilamba, trinta graus. Que levas vestido?', [['Linho claro e a cabeça fresca', 1, 'Linho! Finalmente alguém que pensa na pele.'], ['Fato preto, custe o que custar', 0.1, 'Vais ser a primeira pessoa a derreter na fotografia.'], ['O que estiver lavado', -0.4, 'Finjo que não ouvi isso.']]],
      ['Tenho um pano para um só vestido. Para quem o faço?', [['Para a tua mãe', 1, 'Pois foi. E ela chorou e disse que estava largo.'], ['Para ti, que mereces', 0.7, 'Eu? Nunca faço nada para mim. Vou pensar nisso.'], ['Para quem pagar mais', -0.1, 'Falas como a minha contabilista.']]],
      ['Lembras-te de como é que eu comecei?', [['A coser bonecas de trapo', 1, 'Lembras-te mesmo! Um dia mostro-tas.'], ['Numa escola de moda', -0.3, 'Escola? A minha escola foi o quintal. Já te tinha dito.'], ['Com uma tesoura emprestada', 0.3, 'Isso também é verdade, mas não te contei. Adivinhaste.']], 0],
      ['Que cor é que nunca usarias?', [['Nenhuma. É tudo questão de como se usa', 1, 'Casa com essa frase. Eu faço o fato.'], ['Laranja', 0.1, 'Com a tua pele? Desperdício!'], ['Todas menos preto', -0.1, 'Então nem um lencinho? Vamos trabalhar nisso.']]],
    ],
    la: ['Repara naquela senhora de amarelo. Aquilo é andar com a rua toda atrás.', 'Uma mesa, uma sombra e gente a passar. Não preciso de televisão.'],
  },
  mirela: {
    nome: 'Mirela', look: 'elega6', v: 0, f: 'f', anos: 30, faz: 'instrutora de mergulho', feitio: 'timido', mora: 'chicala', cor: '#1f7f8c', prenda: 'flores', sitio: 'praia', nao: 'lixo', onde: [[6.5, 11.5, 'ilha', POSE.estica], [14, 17.6, 'samba', POSE.olha], [18, 21, 'ilha', POSE.olha]],
    oi: ['Desculpa, estou a contar as ondas. Vêm sete pequenas e uma grande.', 'Eu falo melhor debaixo de água. Lá ninguém espera resposta.'],
    vida: [['Ensino a mergulhar. A primeira lição é não ter pressa de respirar.', 'Ensina a mergulhar, sem pressas'], ['Já vi uma tartaruga dormir encostada a um pneu. Tirei o pneu. Ela não agradeceu.', 'Limpa o fundo da baía quando pode'], ['Lá em baixo é tudo azul. Por isso é que eu gosto tanto de flores.', 'Gosta de flores: no fundo do mar é tudo azul'], ['Para mim, a melhor sala da cidade é a praia da Ilha ao fim da tarde.', 'O sítio dela é a praia da Ilha']],
    Q: [
      ['Vês um saco de plástico na areia. Que fazes?', [['Apanho-o e levo-o até ao caixote', 1, 'É assim que se salva uma tartaruga. Uma de cada vez.'], ['Digo a alguém que o apanhe', -0.1, 'Esse alguém costumo ser eu.'], ['Nada. O mar leva', -0.6, 'Leva. E depois sou eu que o encontro lá em baixo.']]],
      ['Tens medo do mar?', [['Tenho-lhe respeito', 1, 'É a resposta certa. Quem não tem respeito não mergulha comigo.'], ['Medo nenhum!', 0, 'Toda a gente diz isso até à primeira onda.'], ['Tenho, mas contigo ia', 0.8, 'Então vamos devagar. Primeiro até aos joelhos.']]],
      ['Sabes o que é que eu vi encostado a um pneu?', [['Uma tartaruga a dormir', 1, 'Contei-te isso há tanto tempo… Que bom.'], ['Um polvo', 0, 'Polvos também há. Mas não era esse.'], ['Um mecânico', 0.4, 'Ah! Essa apanhou-me.']], 1],
      ['Se ficássemos os dois calados, era estranho?', [['Não. Ouve-se melhor o mar', 1, 'Então cala-te. Com carinho.'], ['Um bocadinho', 0.1, 'Passa. Conta até sete ondas.'], ['Eu falo por dois', 0.2, 'Já tinha reparado.']]],
    ],
    la: ['Daqui a um bocado a água fica cor de cobre. Espera.', 'Tira os sapatos. Assim não se conhece a Ilha.'],
  },
  matondo: {
    nome: 'Matondo', look: 'elego5', v: 0, f: 'm', anos: 31, faz: 'músico de semba', feitio: 'sabio', mora: 'rangel', cor: '#7a5a2a', prenda: 'livro', sitio: 'danca', nao: 'telefone', onde: [[10, 13.6, 'independencia', POSE.canta], [16, 19, 'mutamba', POSE.palmas], [20, 25, 'ilha', POSE.canta]],
    oi: ['Estava à procura de uma rima para «saudade» que não fosse «cidade».', 'Chegaste mesmo no refrão. Entra na segunda volta.'],
    vida: [['O meu avô tocava dikanza. Eu fiquei com a dikanza e com a teimosia.', 'Toca a dikanza do avô'], ['Escrevo as letras em cadernos. Já enchi dezoito e só gosto de quatro.', 'Tem dezoito cadernos de letras'], ['Dêem-me um livro e eu faço-lhe uma música.', 'Faz músicas a partir de livros'], ['O semba explica-se dançando. O resto é conversa.', 'Prefere uma pista de dança a uma mesa']],
    Q: [
      ['Falta-me um verso: «Luanda acorda devagar, e…»', [['«…o mar é que lhe abre a janela»', 1, 'Dá cá esse verso! Ponho o teu nome no caderno.'], ['«…o candongueiro já buzinou»', 0.8, 'Isso não é um verso, é uma reportagem. Fica!'], ['«…eu acordo à mesma hora»', -0.1, 'Verdade, mas ninguém dança isso.']]],
      ['Semba dança-se com quê?', [['Com os joelhos e com juízo', 1, 'Isso dizia o meu avô, palavra por palavra.'], ['Com sapatos caros', -0.3, 'Os sapatos caros ficam sentados a ver.'], ['Com quem souber', 0.4, 'E quem não sabe aprende. Anda.']]],
      ['Quem é que me deixou a dikanza?', [['O teu avô', 1, 'Foi. Obrigado por teres guardado isso.'], ['Um amigo', -0.2, 'Não, não. Família é outra coisa.'], ['Encontraste-a na praça', -0.3, 'Na praça só se encontram contas por pagar.']], 0],
      ['Toca o telefone a meio de uma canção. E agora?', [['Que toque. A canção primeiro', 1, 'Há esperança para esta cidade.'], ['Atendo baixinho', -0.3, 'Baixinho também estraga o refrão.'], ['Ponho a gravar para ouvir depois', 0.4, 'Depois já não é a mesma. Mas agradeço.']]],
    ],
    la: ['Ouve a dikanza. Não lhe respondas com a boca, responde com os pés.', 'Aqui ninguém dança mal. Há é quem ainda não tenha começado.'],
  },
  valdir: {
    nome: 'Valdir', look: 'elego3', v: 0, f: 'm', anos: 27, faz: 'treinador', feitio: 'vaidoso', mora: 'samba', cor: '#3a7a4a', prenda: 'fruta', sitio: 'praia', nao: 'preguica', onde: [[6, 10, 'marginal', POSE.estica], [12, 15.6, 'cidadela', POSE.pesos], [17, 20, 'ilha', POSE.estica]],
    oi: ['Costas direitas! Assim. Já pareces outra pessoa.', 'Vieste correr ou vieste ver correr?'],
    vida: [['Fui um miúdo que tinha falta de ar. Hoje ensino os outros a respirar.', 'Em miúdo tinha falta de ar'], ['Acordo às cinco. O sol e eu temos um acordo.', 'Levanta-se com o sol'], ['Bolo não. Uma manga madura já me faz sorrir o dia todo.', 'Troca qualquer bolo por fruta'], ['Na areia da Ilha treina-se a dobrar e cansa-se metade.', 'Gosta de estar na areia da Ilha']],
    Q: [
      ['Escadas ou elevador?', [['Escadas, e com as compras', 1, 'Quando é que começas? Amanhã às seis?'], ['Elevador, se houver luz', 0.4, 'Se houver luz! Boa. Então são escadas.'], ['Fico no rés-do-chão', -0.2, 'Tens resposta para tudo menos para os abdominais.']]],
      ['O que é que se come antes de correr?', [['Uma banana e água', 1, 'Pronto, já não tenho nada para te ensinar.'], ['Funge com moamba', 0.2, 'E depois corres para a cama!'], ['Nada, corro em jejum', -0.2, 'E eu vou contigo, para te apanhar.']]],
      ['Porque é que eu faço isto, afinal?', [['Porque em miúdo te faltava o ar', 1, 'Pouca gente se lembra dessa parte. Obrigado.'], ['Porque gostas do espelho', 0.1, 'Também! Mas essa é a segunda razão.'], ['Pelo dinheiro', -0.4, 'Se fosse pelo dinheiro vendia gelo.']], 0],
      ['Amanhã às cinco e meia, na Marginal. Vens?', [['Levo a água', 1, 'Agora é que eu quero ver!'], ['Vou, se me ligares', 0.5, 'Ligo três vezes. À quarta vou lá buscar-te.'], ['Às cinco e meia ainda é ontem', 0, 'Ah! Essa vai para a parede do ginásio.']]],
    ],
    la: ['Respira. Não, assim não: até à barriga.', 'Descalça-te. A areia é o melhor ginásio que Deus fez.'],
  },
  braulio: {
    nome: 'Bráulio', look: 'elego2', v: 0, f: 'm', anos: 33, faz: 'cozinheiro', feitio: 'zongola', mora: 'congolenses', cor: '#a8452c', prenda: 'flores', sitio: 'mesa', nao: 'desperdicio', onde: [[6, 10.5, 'samba', POSE.mostra], [12, 15, 'saopaulo', POSE.carrega, 'saco'], [18, 24, 'ilha', POSE.conversa]],
    oi: ['Cheira aqui. Diz-me só se isto é gindungo ou se é castigo.', 'Tens cara de quem ainda não almoçou. Eu reparo nessas coisas.'],
    vida: [['Aprendi a cozinhar em cima de um banco, porque não chegava à panela da minha avó.', 'Aprendeu na panela da avó, em cima de um banco'], ['Nunca deito fora uma espinha. Uma espinha é um caldo à espera.', 'Não suporta comida desperdiçada'], ['Ninguém oferece flores a um homem. Eu, por mim, gostava.', 'Gostava que lhe oferecessem flores'], ['Depois de um dia inteiro a servir, sabe-me bem que me sirvam a mim.', 'Gosta que o levem a uma esplanada']],
    Q: [
      ['O segredo de uma boa moamba é…', [['Não ter pressa com o dendém', 1, 'Quem te ensinou isso? Quero conhecer essa pessoa.'], ['Muito gindungo', 0.3, 'Isso é para esconder os erros.'], ['Comprar feita', -0.4, 'Vou fazer de conta que passou um carro e não ouvi.']]],
      ['Sobrou funge. Que se faz?', [['Frita-se ao mata-bicho', 1, 'Isso! Com um ovo por cima e a janela aberta.'], ['Dá-se ao vizinho', 0.7, 'Bom coração. E bom vizinho.'], ['Vai para o lixo', -0.7, 'Ai. Senti isso aqui, no peito.']]],
      ['Onde é que eu punha os pés quando aprendi a cozinhar?', [['Em cima de um banco', 1, 'O banco ainda existe! Guardo-o na cozinha.'], ['No chão, como toda a gente', -0.2, 'No chão não chegava à panela. Já te contei!'], ['Fora da cozinha da tua avó', 0.5, 'Muitas vezes, sim. À pancada de colher.']], 0],
      ['Se eu abrisse um restaurante, que nome lhe punha?', [['«A Panela da Avó»', 1, 'Vou chorar. Não olhes.'], ['«Bráulio Grill»', 0.1, 'Parece uma marca de fogões.'], ['«Come e cala»', 0.6, 'Ah! Esse é que enchia.']]],
    ],
    la: ['Hoje quem se senta sou eu. Que luxo!', 'Este peixe está bom. Eu fazia melhor, mas está bom.'],
  },
  elisio: {
    nome: 'Elísio', look: 'elego1', v: 0, f: 'm', anos: 34, faz: 'piloto de avioneta', feitio: 'timido', mora: 'ginga', cor: '#3f5a8c', prenda: 'mucua', sitio: 'miradouro', nao: 'gritos', onde: [[8, 12, 'aeroporto', POSE.olha], [14.5, 18.6, 'fortaleza', POSE.olha], [19.5, 23, 'ginga', POSE.telefona, 'telefone']],
    oi: ['Desculpa. Estava a ver de onde sopra o vento. É hábito.', 'Lá de cima, esta rua é do tamanho de um fósforo.'],
    vida: [['Levo correio e galinhas para as províncias. As galinhas são quem mais se queixa.', 'Leva correio e galinhas para as províncias'], ['No ar ninguém grita. Por isso é que eu voo.', 'Não gosta de gritos'], ['A minha mãe punha-me mucua no bolso antes de cada viagem. Ainda procuro no bolso.', 'A mucua lembra-lhe a mãe'], ['O Miradouro da Lua visto do ar parece uma folha amarrotada. Visto do chão, parece uma igreja.', 'O sítio dele é o Miradouro da Lua']],
    Q: [
      ['Se pudesses aterrar agora em qualquer lado, onde era?', [['Ao pé das quedas de Kalandula', 1, 'Molhava-se o avião todo. Vamos?'], ['Aqui mesmo', 0.8, 'Aqui… Está bem. Aqui também serve.'], ['Bem longe disto tudo', -0.1, 'Longe também tem buracos na estrada.']]],
      ['Quem é que mais se queixa nos meus voos?', [['As galinhas', 1, 'Ah! Já sabes a minha vida toda.'], ['Os passageiros', 0, 'Quais passageiros? Só levo sacos… e galinhas.'], ['Tu', 0.5, 'Também. Mas eu queixo-me baixinho.']], 0],
      ['Tens medo de voar?', [['Contigo aos comandos, não', 1, 'Agora sou eu que fiquei com medo.'], ['Um bocado', 0.4, 'Faz bem. O medo confere os parafusos.'], ['Avião é para quem tem pressa', -0.1, 'A minha avioneta chega depois do autocarro.']]],
      ['Hoje o vento está de onde?', [['Do mar, como sempre à tarde', 1, 'Do mar. Muito bem. Um dia fazes a descolagem.'], ['Do lado da churrasqueira', 0.6, 'Isso também é informação importante.'], ['Que vento?', -0.1, 'Este. Este que te está a despentear.']]],
    ],
    la: ['Assim, do chão, é que se vê bem. Lá de cima passa depressa.', 'Quando for velho, venho para aqui ver os outros aterrar.'],
  },
  // Entra pela história (js/missoes/fuga.js) e só depois dela
  lueji: {
    historia: true, nome: 'Lueji', look: 'luejic', v: 0, f: 'f', anos: 29, faz: 'faz as contas da kixikila', feitio: 'sabio', mora: 'saopaulo', cor: '#c8391f', prenda: 'mucua', sitio: 'praia', nao: 'atraso', onde: [[6.5, 10, 'marginal', POSE.olha], [11, 15, 'saopaulo', POSE.le, 'livro'], [16.5, 20, 'ilha', POSE.conversa]],
    oi: ['Chegaste. Guardei-te um bocado de sombra.', 'Hoje não há grades. Só há sol.'],
    vida: [['Passei anos a contar o dinheiro dos outros. Agora conto o nosso.', 'Era da caixa 3 do Banco da Baía'], ['A minha avó chamava dikumby ao sol. Eu ainda lhe dou os bons-dias.', 'Dá os bons-dias ao sol, como a avó'], ['A minha mãe deitava mucua no leite. Sabe-me a sábado.', 'A mucua sabe-lhe a sábado'], ['Depois da Comarca, só gosto de sítios sem paredes. A praia não tem nenhuma.', 'Gosta da praia, que não tem paredes']],
    Q: [
      ['Como é que se chama o sol em casa da minha avó?', [['Dikumby', 1, 'Isso! E a esta hora já ela estava de pé.'], ['Astro-rei', 0.1, 'A minha avó não falava como a rádio.'], ['Calor', 0.3, 'Também, a partir do meio-dia.']], 1],
      ['Trinta e duas pessoas, dez mil cada uma. Quanto dá a kixikila?', [['Trezentos e vinte mil', 1, 'Certo. Já podes assinar o caderno.'], ['Dá para uma festa', 0.5, 'Dá. E depois quem paga à Dona Rosalina?'], ['Trinta e dois mil', -0.3, 'Falta-te um zero. É assim que o banco faz.']]],
      ['Se tivesses de me esconder um bilhete, onde o punhas?', [['Dentro do calulu', 1, 'A minha mãe é que não pode saber!'], ['No sapato', 0.8, 'Esse truque é meu. Está bem, empresto-to.'], ['Mandava por telefone', -0.2, 'E o Dom Falcato lia primeiro que eu.']]],
      ['O que é que fazias com uma vida sossegada?', [['Trabalho, casa e domingo na praia', 1, 'Repete isso. Devagar, que eu quero decorar.'], ['Dormia até tarde', 0.4, 'E eu abria a janela às seis. Prepara-te.'], ['Outro assalto', -0.5, 'Não. Uma grade na vida chega-me.']]],
    ],
    la: ['Aqui ouve-se o mar e mais nada. Lá dentro ouvia-se o gerador.', 'Vês? Nem uma parede até ao Brasil.'],
  },
};
// As que se conhecem na rua, sem história nenhuma
export const IDS = Object.keys(GENTE).filter(id => !GENTE[id].historia);

// ---------- Prendas ----------
// As três primeiras compram-se nas bancas de flores; as outras são as que se trazem na mochila. [nome, preço, coisa na mão]
export const PRENDAS = { flores: ['Ramo de flores', 800, 'flores'], livro: ['Livro', 1500, 'livro'], pano: ['Pano samakaka', 2500, 'pano'], mucua: ['Mucua', 0, 'fruta'], fruta: ['Fruta', 0, 'fruta'], bolachas: ['Bolachas', 0, 'caixa'], ginguba: ['Ginguba', 0, 'saco'], kissangua: ['Kissangua', 0, 'garrafa'] };
export const BANCA = ['flores', 'livro', 'pano'];
export const DADO = {
  amor: ['Como é que tu soubeste? Era mesmo isto.', 'Para mim? A sério? Isto vai para o sítio das coisas boas.', 'Acertaste em cheio. Agora fico sem saber o que dizer.'],
  bom: ['Que bonito! Não precisavas.', 'Obrigad[a|o]! Já ganhei o dia.', 'Trouxeste isto por minha causa? Que atenção.'],
  assim: ['Obrigad[a|o]. É simpático da tua parte.', 'Hum, obrigad[a|o]. Vou guardar.', 'Que lembrança! Obrigad[a|o].'],
  outra: ['Outra vez? Assim habituo-me mal.', 'Hoje já me deste uma coisa. Guarda para outro dia.'],
};

// ---------- Perguntas que qualquer pessoa pode fazer ----------
export const PERGUNTAS = [
  ['O que é que fazes num domingo de chuva?', [['Caldo, manta e rádio', 0.8, 'Convida-me para esse domingo.'], ['Saio na mesma, a chuva passa', 0.5, 'Isso é coragem ou falta de guarda-chuva?'], ['Durmo até segunda', 0.1, 'Sonha por mim também.']]],
  ['Quem é a primeira pessoa a quem contas uma boa notícia?', [['À minha mãe', 0.8, 'Bonito. A minha conta logo à rua toda.'], ['A quem estiver mais perto', 0.4, 'Então hoje calhava-me a mim.'], ['A ninguém, dá azar', 0, 'Azar é não ter com quem festejar!']]],
  ['Qual foi a última vez que te riste a sério?', [['Agora mesmo, contigo', 0.8, 'Malandrice! Mas olha que resultou.'], ['Com a minha família, num almoço', 0.7, 'Esses almoços deviam ser receitados.'], ['Já nem me lembro', -0.1, 'Então tenho trabalho pela frente.']]],
  ['Preferes ter razão ou ter paz?', [['Paz. A razão come-se fria', 0.8, 'Isso devia estar pintado num candongueiro.'], ['Razão, sempre', -0.2, 'Vai ser animado discutir contigo.'], ['Depende da maka', 0.5, 'Resposta de quem já viveu em prédio.']]],
  ['Se a luz faltar agora, o que é que se faz?', [['Conversa-se à luz da vela', 0.9, 'Então que falte.'], ['Liga-se o gerador', 0.3, 'Prático. Barulhento, mas prático.'], ['Reclama-se', 0, 'Reclama-se, e depois vai-se à janela gritar quando ela volta.']]],
  ['Qual é o teu defeito, assim sem mentir?', [['Falo com toda a gente na rua', 0.6, 'Isso não é defeito, é Luanda.'], ['Chego sempre com fome', 0.6, 'Então damo-nos bem. Eu cozinho a mais.'], ['Não tenho nenhum', -0.4, 'Já descobri o primeiro.']]],
  ['Que cheiro é que te leva para casa?', [['Peixe a grelhar na brasa', 0.7, 'Ai, não digas isso a esta hora!'], ['Terra depois da chuva', 0.9, 'Esse. Esse mesmo. Fecha-se os olhos e está-se lá.'], ['O do meu carro', -0.1, 'Então abre as janelas.']]],
  ['Dinheiro na rua, sem dono à vista. Que fazes?', [['Pergunto a quem está à volta', 0.8, 'E aparecem vinte donos. Mas é bonito.'], ['Compro almoço para alguém', 0.7, 'Já gostei. E eu ainda não almocei.'], ['Meto ao bolso e ando depressa', -0.3, 'Pelo menos não mentes.']]],
  ['Como é que imaginas a tua casa daqui a dez anos?', [['Cheia de gente ao domingo', 0.9, 'E uma panela que nunca chega. Vejo-a daqui.'], ['Pequena, mas minha', 0.8, 'Uma porta que se fecha com a nossa chave. É isso.'], ['Noutro país', -0.1, 'E quem é que te faz funge lá?']]],
  ['Se eu te telefonasse às três da manhã, atendias?', [['Ao primeiro toque', 0.9, 'Vou experimentar. Estou a avisar.'], ['Se for maka, vou a correr', 0.8, 'É bom saber isso de alguém.'], ['Às três durmo', 0.1, 'Justo. Deixo recado.']]],
  ['Mais vale sair com muita gente ou com pouca?', [['Com pouca e boa', 0.7, 'Assim ouve-se o que cada um diz.'], ['Com a banda toda!', 0.5, 'Então é preciso um autocarro.'], ['Sozinh{a|o}', -0.2, 'Hoje não te valeu de nada.']]],
  ['O que é que pedias se o mar te respondesse?', [['Que levasse as preocupações', 0.8, 'E que não as trouxesse na maré cheia.'], ['Um peixe grande', 0.5, 'Prático! E metade é para mim.'], ['Nada, tenho medo da resposta', 0.4, 'Eu também me calava.']]],
];

// ---------- O que se diz, conforme o ponto em que as coisas estão ----------
export const CONVERSA = ['Conversar um bocado', 'Contar e ouvir coisas'], CANSA = ['Já falámos tanto hoje! Deixa alguma coisa para amanhã.', 'Se eu te contar tudo hoje, amanhã digo o quê?', 'Agora tenho mesmo de me despachar. Amanhã há mais.'];
export const NUMERO = {
  pede: ['Dás-me o teu número?', 'Posso ligar-te um dia destes?'], sim: ['Aponta lá. E não ligues só para dizer «olá, tudo bem».', 'Está bem. Mas olha que eu atendo quando posso.', 'Dá cá o telemóvel, que eu escrevo. Pronto, já lá estou.'],
  nao: ['O número? Ainda nem sei se gostas de funge!', 'Vamos conversar mais um bocado primeiro.', 'Calma. As coisas boas não se fazem à pressa.'], msg: ['Sou eu, [a|o] {eu}. Guarda o número!', '{eu} aqui. Agora já não tens desculpa para desaparecer.'],
};
export const CONVITE = {
  sim: ['Bora! Onde é que me levas?', 'Estava a ver que nunca mais perguntavas. Onde?', 'Alinho. Mas quem escolhe o sítio és tu.'], casal: ['Contigo? Sempre. Onde vamos?', 'Já estava com saudades. Diz o sítio.'], amigo: ['Uma volta entre amigos? Bora. Onde?'],
  cedo: ['Ainda mal nos conhecemos. Vamos conversando.', 'Sair já? Conta-me primeiro quem tu és.'], hoje: ['Ainda agora estivemos juntos! Deixa-me ter saudades.', 'Hoje já saímos. Fica para outro dia.'], zanga: ['Depois do que aconteceu? Dá-me tempo.', 'Agora não me apetece. Pensa no que fizeste.'], tarde: ['A esta hora? Já estou de pijama. Amanhã.', 'A estas horas só os cães andam na rua.'], ocupa: ['Estou a meio de uma coisa. Fala-me daqui a bocado.'],
  busca: ['Fico à tua espera {sitio}. Não me deixes criar raízes!', 'Combinado. Estou {sitio}. Vem com calma, mas vem.'], la: ['Então vou andando. Encontramo-nos lá!', 'Combinado. Quem chegar primeiro guarda o lugar.'], ja: ['Agora mesmo? Bora!', 'Então vamos, antes que eu mude de ideias.'],
};
export const ESPERA = { cedo: ['Já vieste? Que bom!', 'Mesmo a horas. Gosto disso.', 'Olha quem chegou!'], tarde: ['Eu já ia a contar os carros vermelhos. Vinte e três.', 'Chegaste! Já tinha feito amizade com o candeeiro.', 'Isto são horas? Anda, vamos.'], avisa: ['Já estou aqui. Vens ou não vens?', 'Estou à espera. Os mosquitos também.'], foi: ['Fartei-me de esperar e vim embora. Fiquei triste contigo.', 'Uma hora à espera! Hoje já não dá.'] };
export const CARRO = { senta: ['Que bom que vieste.', 'Põe música, vá. Mas baixinho, que eu quero conversar.', 'Hoje quem escolhe a estação sou eu.'], bem: ['Conduzes bem. Até dá para pentear.', 'Assim, devagar, é que se vê a cidade.'], bate: ['Ai! Assim não chego com vida!', 'Xé! Olha a estrada!', 'Eu ainda quero jantar hoje!'], corre: ['Vamos perder o quê? Vai mais devagar.', 'Estás com pressa de te livrares de mim?'], policia: ['Porque é que está a polícia atrás de nós?!', 'Eu não me meto nessas coisas! Resolve isso.'], perto: ['Já se vê daqui! Encosta por aí.'], sem: ['Nisso não subo! Arranja um carro.', 'E eu vou onde? No teu colo? Nem pensar.'], espera: ['Espera por mim!', 'Calma, já vou!'], temas: ['Sabes que é a primeira vez hoje que não olho para o relógio?', 'Quando era pequen[a|o], vínhamos por esta rua e eu contava as acácias.', 'Se virares sempre à direita, vais dar ao mesmo sítio. Já experimentei.', 'A minha mãe perguntou-me com quem é que eu ia sair. Eu disse: «Com uma pessoa.»'] };
export const PE = ['Vamos devagar, que ninguém nos corre atrás.', 'Sabes que eu ando mais depressa quando vou sozinh[a|o]?', 'Gosto de andar a pé. Vê-se quem mora aonde.', 'Por aqui passava eu todos os dias. Está tudo mudado.', 'Já reparaste que ninguém anda sozinho nesta cidade? Há sempre alguém a cumprimentar.'];
// Coisas que acontecem a meio: [quem fala (null: a própria pessoa), o que diz, respostas]. chuva: só quando chove
export const ACONTECE = [
  { id: 'flor', quem: 'Zungueira', txt: 'Olha a flor fresca! Uma florzinha para a sua companhia, trezentos kwanzas!', vem: [['mama5', 0]], leva: 'flores', R: [['Uma flor, faz favor · 300 Kz', 0.6, 'Vou pô-la num copo de água. O copo mais bonito que tiver.', 300], ['Hoje não, mamã', 0, 'Não faz mal. Ela volta sempre.'], ['Escolhe tu a que quiseres · 300 Kz', 0.8, 'Esta, que está meio torta. Coitada, também merece.', 300]] },
  { id: 'fone', toca: true, quem: 'O teu telemóvel', txt: 'O Tio Beto está a ligar.', R: [['Desligar. Agora estou contigo', 0.7, 'Desligaste? Olha que isso hoje em dia é uma declaração.'], ['Atender num instante', -0.3, 'Pronto? Já posso voltar a existir?'], ['Pôr no silêncio e mandar um recado', 0.4, 'Boa educação para os dois lados.']] },
  { id: 'casal', vem: [['avo1', 0], ['avo2', 0]], quem: 'Um casal', txt: 'Desculpem! Podiam tirar-nos uma fotografia? Fazemos quarenta anos de casados.', R: [['Claro! Encostem-se bem', 0.6, 'Quarenta anos, viste? E ainda dão a mão.'], ['Tiro, se me disserem o segredo', 0.8, '«Pedir desculpa mesmo com razão.» Guarda essa.'], ['Agora não dá', -0.5, 'Custava alguma coisa? Eram só dois segundos.']] },
  { id: 'amigo', quem: null, txt: 'Olha, vem ali [uma amiga minha|um amigo meu]. Queres que [a|o] apresente?', R: [['Quero, gosto de conhecer a tua gente', 0.7, 'Já lhe disse adeus com a mão. Fica para o próximo almoço.'], ['Hoje queria só a tua companhia', 0.6, 'Está bem. Então escondemo-nos atrás desta conversa.'], ['Tanto faz', -0.3, 'Tanto faz é o contrário de sim.']] },
  { id: 'cao', cao: true, quem: null, txt: 'Aquele cãozinho não tira os olhos de nós. Que é que ele quer?', R: [['Dou-lhe uma festa na cabeça', 0.7, 'Pronto, agora és família dele.'], ['Quer ouvir a conversa', 0.5, 'Então fala mais alto, que ele é mouco de uma orelha.'], ['Xô, xô!', -0.4, 'Coitado! Ele só estava a olhar.']] },
  { id: 'chuva', chuva: true, quem: null, txt: 'Está a pingar!', R: [['Fica debaixo do meu casaco', 0.8, 'E tu? Molhas-te todo o resto? Chega-te para cá.'], ['Corremos os dois!', 0.5, 'Ah! Quem chegar por último paga a roupa!'], ['É só água', 0.2, 'Diz isso ao meu cabelo.']] },
];
export const CONTA = { txt: 'Aqui está a conta: {kz}.', R: [['Pago eu, com gosto', 0.4, 'Então o próximo é por minha conta. Sem discussão.', 1], ['A meias, como bons sócios', 0.4, 'Contas certas, amizade certa.', 0.5], ['Esqueci-me da carteira…', -0.7, 'Que coincidência. Pronto, pago eu. Desta vez.', 0]] };
export const FIM = [['Olha… correu mal. Vou andando.', 'Hoje não foi o nosso dia.'], ['Foi… diferente. Boa sorte para casa.', 'Está bem. Um dia corre melhor.'], ['Gostei de te ver. Até à próxima!', 'Passou-se bem. Liga-me.'], ['Já passou? Nem dei pelas horas.', 'Obrigad[a|o] por hoje. Mesmo.'], ['Há muito tempo que eu não me ria assim.', 'Se me ligares amanhã, eu atendo ao primeiro toque.']];
export const CASA = { pede: ['Levas-me a casa?', 'Se fores para aquele lado, aceito boleia.'], fim: ['É aqui. Obrigad[a|o] pela companhia!', 'Chegámos depressa de mais. Até amanhã?', 'Entrega feita, sem um arranhão. Vai com cuidado.'] };
export const PEDIDO = { diz: ['Queres namorar comigo?'], sim: ['Quero. Estava à espera que perguntasses, para não ter de ser eu!', 'Sim! E agora tens de conhecer a minha mãe. Já não há volta.', 'Quero. Devagar, mas quero.'], nao: ['Gosto muito de ti. Mas ainda não. Dá-me tempo.', 'Vamos continuar assim mais um bocado. Está a ser bom.'], ja: ['Primeiro resolve a tua vida. Eu não sou segunda escolha de ninguém.'] };
export const NAMORO = {
  dia: ['Bom dia! Já comeste? Não me respondas com «um café».', 'Sonhei contigo. Estavas a discutir com uma galinha e a galinha tinha razão.', 'Passei por uma coisa da tua cor e lembrei-me de ti. Era uma parede, mas pronto.', 'Hoje está um dia bom para não fazer nada contigo.', 'Vê se bebes água. E liga-me.'],
  falta: ['Desapareceste! Está tudo bem?', 'Três dias sem uma palavra tua. Estou a contar.', 'Se te perdeste, manda a localização.'], vem: ['Vou já ter contigo.', 'Estou aí num instante.'], naoVem: ['Agora não posso, estou a trabalhar. Logo à noite?'], anda: ['Está bem, vou contigo. Para onde?', 'Bora. Tu guias, eu dou palpites.'], adeus: ['Então até logo. Porta-te bem!', 'Vai. E avisa quando chegares.'], cansa: ['Tenho de ir andando. Isto foi bom.', 'Amanhã é dia de trabalho. Liga-me!'],
  acaba: ['Está bem. Prefiro que mo digas na cara. Cuida de ti.', 'Doeu, mas passa. Obrigad[a|o] pela verdade.'],
};
export const AMIGO = { msg: ['Pensei em ti'], rep: ['E eu em ti. Agora vai trabalhar!', 'Que coisa boa de se ler a meio do dia.', 'Olha que eu guardo estas mensagens.'], frio: ['Obrigad[a|o]… Quem é que fala?', 'Está bem. Bom dia para ti também.'] };
export const ZANGA = { crime: ['Tu fizeste isso à minha frente?! Não contes comigo.', 'Eu não quero nada com essa vida. Vou-me embora.'], deixou: ['Deixaste-me ali no meio da rua! Nem me fales.', 'Fiquei a ver-te ir embora. Muito bonito.'], susto: ['Eu assim não consigo. Encosta, que eu vou a pé.'] };
export const ONDE = { rua: ['Estou {sitio}. Passas por cá? Já te marquei no mapa.', 'Agora? {Sitio}. Está no teu mapa.'], casa: ['Estou em casa, a pôr a vida em ordem.', 'Em casa. Hoje mandou o sofá.', 'Estava a dormir. Quer dizer, já não.'] };
export const BOLEIA = { pede: ['Precisas de boleia?'], sim: ['Olha que vinha mesmo a calhar! Estou {sitio}. Vou {para}.', 'Preciso, sim! Apanha-me {sitio}? Quero ir {para}.'], nao: ['Hoje não preciso, mas obrigad[a|o] por perguntares.', 'Já apanhei o candongueiro. Fica para a próxima!'], buscas: ['Podes vir buscar-me?'], vem: ['Dá-me uns minutos. Vou aí de carro.'], naoVem: ['Agora não tenho carro. Desculpa!', 'Estou no trabalho, não me dá jeito.'] };
// A primeira frase, conforme o que já há entre os dois
export const OLA = [['Olha, és tu outra vez.', 'Já nos cruzámos, não já? Eu nunca esqueço uns sapatos.'], ['Ei! Estava mesmo a precisar de uma cara conhecida.', 'Olha quem é! Senta-te aqui comigo, em pé.'], ['Eu a pensar em ti e tu apareces. Já me aconteceu com um autocarro.', 'Chegaste na hora certa.'], ['Vem cá, que hoje ainda não te dei um abraço.', 'Aí vens tu. O dia já pode começar.', 'Olha o meu amor! Já comeste?']];
export const LA = ['Já viste? E isto é de graça.', 'Aqui até o telemóvel se esquece de tocar.', 'Fica assim um bocado. Não é preciso dizer nada.'];
export const MESA = { senta: ['Boa escolha de mesa! Trago já o mufete.', 'Sejam bem-vindos à nossa casa. Hoje o peixe veio cedo.', 'Uma vela para os dois. A luz é por conta da casa.'], brinde: ['A nós!', 'Ao peixe, que não teve culpa de nada!', 'Ao dia de hoje.'], so: ['Uma pessoa só também merece toalha. Sirvo já.', 'Sente-se à vontade. A cadeira da frente não se queixa.'] };
export const PERDEU = ['Perdemo-nos um do outro! Fui para casa. Liga-me.', 'Onde é que te meteste? Vim andando. Falamos depois.'];
export const DEIXA = ['Vai lá tratar disso. Depois contas-me.', 'Está bem, eu sei ir sozinh[a|o]. Liga-me.'];
// Podes vir buscar-me?
export const BUSCA = { sim: ['Fica aí na berma. Vou já de carro!', 'Dá-me uns minutos. Estou a pegar nas chaves.', 'Não te mexas daí. Vou buscar-te.'], nao: ['Agora não tenho carro. Desculpa!'], ja: ['Hoje já fui teu motorista duas vezes! Amanhã há mais.'] };
export const JA_VOU = ['Está bem, eu espero mais um bocado.', 'Então corre!'], HOJE_NAO = ['Pronto… fica para outro dia.', 'Está bem. Mas para a próxima avisa antes de eu me vestir.'];
export const TROCAM = ['Troca aí! Diz-me o teu, que eu ligo-te já.', 'Bora. Assim já temos a quem ligar quando houver festa.'];
// Quem deixa o número sem ser destas oito pessoas: o que conta de si
export const VIDA = ['Trabalho, casa, trabalho. Hoje a rua soube-me bem.', 'Ando a juntar para um terreno. Já tenho dinheiro para a porta.', 'A minha mãe pergunta por mim dez vezes por dia. Eu finjo que me queixo.', 'Tenho três sobrinhos e nenhum sossego. Não trocava.', 'Aprendi a cozinhar com a rádio. Por isso é que tudo me sai em semba.'];
export const FASES = ['Conhecem-se', 'Amizade', 'Andam a sair', 'Namoro', 'Noivado', 'Vivem juntos'];
