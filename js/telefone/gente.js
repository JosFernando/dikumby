// Quem está na agenda, o que se lhe pode pedir por mensagem, e as mensagens que chegam com o andar da história.
import { nomeDe } from '../marcas.js';
import { LISTA } from '../mod/casas.js';
import { PLACES } from '../city.js';
import { proximo } from './coisas.js';
import { fmtKz } from '../util.js';
const um = L => L[(Math.random() * L.length) | 0], FRETE = 1500, AGENTES = { rangel: ['Dona Micas das Chaves', '#8a4a86', 'M'], prenda: ['Tino Comissão', '#3d6fb0', 'T'], kilamba: ['Kota Zeferino', '#5a7a3a', 'Z'], marginal: ['Yara Panorama', '#b8456a', 'Y'] };

export const CONTACTOS = (g, fone) => {
  const dist = p => Math.hypot(p.x - g.focus.x, p.z - g.focus.z), leva = s => g.userGoal(s.x, s.z), marca = l => { let b = null, m = 1e9; for (const [k, q] of g.marcas) if (k.startsWith(l) && dist(q) < m) { m = dist(q); b = q; } return b; };
  // Um dos teus carros vem ter contigo: o rapaz da oficina demora um bocado e deixa-o num lugar livre
  const traz = e => {
    const M = g.n.m.frota, v = e?.v; if (!e) return ''; if (g.police.level) return 'Com a polícia atrás de ti? Despista-os primeiro.'; if (v && !v.removed) { if (v.driver) return 'Mas tu estás dentro dele!'; if (v.dead) return 'Esse ardeu todo. O reboque leva-o para a oficina.'; if (dist(v.pos) < 45) return 'Está mesmo ao pé de ti!'; }
    if (!g.n.paga(FRETE, 'Tio Beto · levar o carro', true)) return `São ${fmtKz(FRETE)}: gasóleo e gorjeta.`; const nome = nomeDe(e.f.t);
    g.n.daqui(16, () => { if (M.traz(e)) fone.mensagem({ de: 'Tio Beto', id: 'beto', txt: `O ${nome} já está perto. No mapa é um carro amarelo.` }); else { g.n.recebe(FRETE, 'Tio Beto · devolução'); fone.mensagem({ de: 'Tio Beto', id: 'beto', txt: 'Não houve onde encostar. Devolvi-te o kumbu.' }); } }); return 'Certo. O rapaz sai já com ele.';
  };
  const L = [
    { id: 'beto', nome: 'Tio Beto', cor: '#c2571f', letra: 'B', sub: 'Oficina', rapidas: () => {
      const T = g.n.m.frota?.minhas || [], R = [{ t: 'O que é que faço agora?', faz: () => { const q = proximo(g)[0], s = q?.onde(g, g.n); if (!s) return 'Hoje já chega. Vai descansar.'; leva(s); return `«${q.t}». ${q.d} Marquei no mapa.`; } }];
      if (T.length === 1) R.push({ t: `Traz-me o ${nomeDe(T[0].f.t)}`, faz: () => traz(T[0]) }); else if (T.length) R.push({ t: 'Traz-me um dos meus carros', faz: () => { g.n.daqui(0.8, () => fone.mensagem({ de: 'Tio Beto', id: 'beto', txt: 'Qual deles?', opcoes: T.slice(0, 6).map((e, i) => ({ t: nomeDe(e.f.t), v: i })), faz: i => traz(T[i]) })); return ''; } });
      R.push({ t: 'Onde fica a oficina?', faz: () => { leva(PLACES.oficina); return 'Marquei-te no mapa. Vem com calma.'; } }); return R;
    } },
    { id: 'kupapata', nome: 'Kilson Piloto', cor: '#d89a1c', letra: 'K', sub: 'Mota-táxi: vai aonde os carros não passam', rapidas: () => [{ t: 'Preciso de uma mota aqui', faz: () => {
      if (g.n.dentro) return 'Sai para a rua, que eu não subo escadas.'; if (g.player.car) return 'Mas tu já tens rodas!'; if (g.police.level) return 'Com a polícia atrás de ti? Nem pensar.'; if (g.missions.run) return 'Acaba primeiro o que tens em mãos.'; const m = g.vida.pede(); return m === 1 ? 'Já vai um a caminho! Espera na berma.' : m ? 'Estou aí num instante. Espera na berma.' : 'Aí não passa estrada. Chega-te a uma rua.';
    } }] },
    { id: 'nadia', nome: 'Nádia Relâmpago', cor: '#7a2f8c', letra: 'N', sub: 'Corre todas as noites', quando: () => g.missions.done > 3, rapidas: () => [{ t: 'Onde é que se corre hoje?', faz: () => {
      const [k, t] = um([['tr:praca', 'Na praça das motas há a Volta da Onça e a Volta da Kinga.'], ['tr:cais', 'Nos pontões há regata: duas voltas às boias.'], ['tr:voos', 'No ar! Argolas, rasantes e aterragens.']]), s = marca(k); if (s) leva(s); return s ? t + ' Marquei-te no mapa.' : t;
    } }] },
    { id: 'zefa', nome: 'Dona Zefa', cor: '#2a7f8c', letra: 'Z', sub: 'Dona do candongueiro mais velho da Baixa', quando: () => g.missions.done > 2, rapidas: () => [{ t: 'Onde é que se come bem?', faz: () => {
      let b = null, m = 1e9; for (const q of g.city.comidas || []) { const d = dist({ x: q[0], z: q[1] }); if (d < m) { m = d; b = q; } } if (!b) return 'Em minha casa, sempre!'; leva({ x: b[0] + (b[2] || 0) * 2, z: b[1] + (b[3] || 0) * 2 }); return `Vai a «${b[4]}», da minha parte. Está no mapa.`;
    } }, { t: 'Um beijo, Dona Zefa', faz: () => um(['Vai com Deus. E come!', 'Outro. E olha essa estrada!', 'Um dia destes vens cá almoçar.']) }] },
  ];
  for (const k in AGENTES) { const [nome, cor, letra] = AGENTES[k], C = LISTA[k], M = () => g.n.m.casas, porta = () => M()?.F?.[k]; L.push({ id: 'casa-' + k, nome, cor, letra, sub: C.nome, quando: () => !!porta(), rapidas: () => M().tem(k) ? [{ t: 'Marca-me o caminho para casa', faz: () => { leva(porta()); return 'Está marcado. Qualquer coisa, é só dizer.'; } }] : [
    { t: 'Fala-me do cubico', faz: () => `${C.txt} São ${fmtKz(C.renda)} por semana, ou ${fmtKz(C.preco)} para ficar com ele.` }, { t: 'Quero ir ver', faz: () => { leva(porta()); return 'Estou à porta. O preço conversa-se cara a cara.'; } }] }); }
  return L;
};

// Mensagens que chegam sozinhas, uma vez cada uma: m0…m5 depois de cada capítulo, as outras com o que acontece na rua
const beto = txt => ({ de: 'Tio Beto', id: 'beto', txt }), nadia = txt => ({ de: 'Nádia Relâmpago', id: 'nadia', txt }), zefa = txt => ({ de: 'Dona Zefa', id: 'zefa', txt });
export const NOVAS = {
  ola: beto(['Este é o número da oficina, guarda bem.', 'Não sabes para onde ir? Abre «O que fazer».']),
  m0: beto('O carro chegou inteiro! Vai aparecendo.'),
  m1: beto('A caixa de velocidades já está montada. Se precisares do carro à porta, escreve-me.'),
  m2: zefa('O candongueiro já pega! Quando tiveres fome, escreve-me.'),
  m3: nadia('Fica com o meu número. Queres correr a sério? Pergunta-me onde.'),
  m4: beto('Os papéis estão guardados. Olho aberto: o Falcato tem gente em todo o lado.'),
  m5: beto('A rua inteira perguntou por ti. Obrigado, de coração.'),
  licenca: { de: 'Casa Savana', cor: '#6b5a2a', letra: 'S', txt: 'A tua licença está registada. Arma na rua é para guardar.' },
  ganhouCarro: beto('Vi que tens carro novo! Se o deixares longe, eu mando levá-lo.'),
  detido: zefa('Aiué! Foste parar à esquadra? Come e tem juízo.'),
};
