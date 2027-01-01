// Os serviços, ponto por ponto: o que se faz em cada um, por ordem. O objectivo traz por cima o nome do serviço (js/avisos.js) e é pelo texto que
// se sabe em que ponto se vai. Serve ao cartão do ecrã («Boleia · 1 de 2») e ao painel dos passos (js/passos.js).
// [nome, o que se faz, como começa o objectivo]
const R = {
  Boleia: [
    ['Ir buscar', 'Vai até onde a pessoa está e pára ao pé dela. Ela abre a porta e senta-se.', /^Vai buscar/],
    ['Levar', 'Leva-a ao sítio que ela disse. Com pancadas e travagens, não há kumbu no fim.', /^Leva/],
  ],
  Candongueiro: [
    ['Apanhar', 'Pára junto a quem está a acenar na berma e espera que suba pela porta de correr.', /^(Pára junto|Espera que suba)/],
    ['Deixar', 'Leva a pessoa ao destino antes que o tempo acabe e pára no sítio marcado.', /^(Leva|Pára para desce|Espera que desça)/],
  ],
  Kupapata: [
    ['Apanhar o cliente', 'Pára a mota mesmo ao pé dele e espera que suba.', /^Pára junto/],
    ['Levar', 'Sem sustos: travar a fundo, deitar muito a mota e bater gasta-lhe a paciência.', /^(Leva|Pára para)/],
  ],
  'Frete de mota': [
    ['Apanhar a carga', 'Pára a mota junto da carga e espera que a prendam.', /^Pára junto/],
    ['Entregar', 'Leva-a inteira. Cada pancada estraga a carga e baixa o pagamento.', /^(Entrega|Pára para)/],
  ],
  'Carga escondida': [
    ['Pegar na carga', 'A carga está no chão, ao pé do Kota Fardo.', /^Pega/],
    ['Meter no carro', 'Leva-a nos braços até à mala de um carro parado.', /^Mete/],
    ['Levar ao comprador', 'Um S no mapa é uma operação stop: dá a volta.', /^Leva/],
    ['Tirar do carro', 'Pára ao pé do comprador, sai e tira a carga.', /^(Pára|Tira)/],
    ['Entregar', 'Leva a carga nos braços até ao comprador e recebe o kumbu.', /^Entrega/],
  ],
  Encontro: [
    ['Ir ter', 'Vai ao sítio combinado. Quem está à espera acena quando te vê.', /^(Vai ter com|Vai buscar)/],
    ['Ir juntos', 'Vão os dois ao sítio que escolheram.', /^Vai com/],
    ['Levar a casa', 'No fim, leva a pessoa à porta de casa.', /^Leva/],
  ],
  'Polícia': [
    ['Encostar', 'Encosta à direita e pára. Fugir dá estrelas.', /encosta/i],
    ['Esperar', 'Fica no carro. O agente vem à janela pedir os documentos.', /^Espera/],
  ],
  Stand: [
    ['Experimentar', 'O carro é teu por uns minutos. Dá a volta que quiseres.', /^Volta de ensaio/],
    ['Devolver', 'Leva o carro de volta ao stand.', /^Acabou/],
  ],
};
// As missões antigas da oficina são seis, e cada uma diz ao jogo onde vai só pelo texto. «só às vezes»: aparece apenas quando é preciso
const O = [
  [['Atender o telefone', 'O Tio Beto está ao telefone.', /telefone/], ['Atravessar de chata', 'Leva a chata do pontão até ao cais da Corimba.', /chata/, 1], ['Entrar no carro', 'O Múcua laranja do Tio Beto está à tua espera.', /^(Entra|Volta)/], ['Ir à oficina', 'Segue as setas até à Oficina Tio Beto e pára lá dentro.', /^Conduz/]],
  [['Ir ao porto', 'Chega ao porto de carro antes que feche.', /^Vai ao Porto/], ['Entregar a caixa', 'Volta à oficina com a caixa. Cada pancada conta.', /^Entrega/]],
  [['Entrar na carrinha', 'É a Imbondeiro 4x4, ao pé da oficina.', /^(Entra|Volta)/], ['Ir ter com o candongueiro', 'Está avariado perto do porto.', /^Vai ter/], ['Prender o cabo', 'Encosta a traseira da carrinha e prende o cabo ao candongueiro.', /^Encosta/], ['Rebocar', 'Leva-o devagar até à oficina. Se o cabo se soltar, prende-o outra vez.', /^Reboca/]],
  [['Arranjar um carro', 'Traz um carro para a grelha.', /grelha/], ['Ganhar a corrida', 'Passa nos oito pontos e chega primeiro ao farol.', /^Corrida/]],
  [['Encontrar o jipe', 'Um jipe preto, no porto.', /^Encontra/], ['Levar o jipe', 'Entra nele. Os papéis estão lá dentro.', /^(Leva o Palanca|Volta|Entra)/], ['Despistar a polícia', 'São três estrelas: sai da vista deles até se apagarem.', /^Três estrelas/], ['Entregar os papéis', 'Leva os papéis à Fortaleza, no mesmo jipe.', /^Leva os papéis/]],
  [['Arranjar um carro', 'A Nádia empresta-te o Vento GT.', /^Entra/, 1], ['Ir à avenida', 'O Falcato saiu da Baixa num desportivo branco.', /^Corre/], ['Parar o Falcato', 'Bate no carro dele até ele parar. Não o deixes fugir.', /^Bate/]],
];
// { nome, i, L: [[nome, o que se faz]…] } do que se está a fazer, ou null. p: o nome por cima do objectivo; t: o objectivo; v: qual das missões da oficina
export function roteiro(p, t, v) {
  const so = (p || '').split(' · ')[0], T = v >= 0 ? O[v] : R[so]; if (!T || !t) return null; const a = T.findIndex(q => q[2].test(t)); if (a < 0) return null; const L = T.filter((q, i) => !q[3] || i === a); return { nome: so, i: L.indexOf(T[a]), L };
}
