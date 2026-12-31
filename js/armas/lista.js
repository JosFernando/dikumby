// As armas do jogo. São todas inventadas: nomes de rios, bichos e sítios, desenhadas para aqui.
//   grupo: sector da roda (0 mãos, 1 de perto, 2 pistolas, 3 rajada, 4 caçadeira, 5 espingarda, 6 precisão, 7 de atirar)
//   mun: tipo de munição; pente: quantas cabem; max: quantas se levam; cad: segundos entre tiros; auto: basta segurar
//   abre: abertura do cone a apontar (radianos); mexe: quanto abre a andar; recuo: [cima, lado]; rec: segundos a recarregar
//   pesa: multiplica a velocidade a pé com ela na mão; lic: só se vende a quem tem licença; noite: só o contacto a vende
export const GRUPOS = ['Mãos livres', 'De perto', 'Pistolas', 'Rajada', 'Caçadeira', 'Espingarda', 'Precisão', 'De atirar'];
//   max: quantas se levam ao todo; quem compra o que falta até lá paga menos por cada uma
export const MUNICAO = {
  curta: { nome: 'Munição curta', lote: 45, preco: 1200, max: 360 }, grossa: { nome: 'Munição grossa', lote: 30, preco: 1300, max: 180 }, cartucho: { nome: 'Cartuchos', lote: 16, preco: 1500, max: 96 }, longa: { nome: 'Munição longa', lote: 45, preco: 3200, max: 360, noite: true },
};
export const LISTA = [
  { id: 'maos', nome: 'Mãos livres', desc: 'Murros, pontapés e bassula.', grupo: 0, tipo: 'mao' },
  // De perto: quem trata delas é a luta (mod/combate.js), que lê «corpo»
  { id: 'cassetete', nome: 'Cassetete', desc: 'Curto e pesado. Deita abaixo sem grande estrago.', grupo: 1, tipo: 'perto', preco: 2500, corpo: { guarda: 'bastao', golpes: ['bastonada'], dano: 1.1, alcance: 0.28, tipo: 'bastao' } },
  { id: 'chave', nome: 'Chave de rodas', desc: 'Ferro de oficina. Também serve para mudar pneus.', grupo: 1, tipo: 'perto', preco: 1200, corpo: { guarda: 'bastao', golpes: ['bastonada'], dano: 1.3, alcance: 0.24, tipo: 'bastao' } },
  { id: 'catana', nome: 'Catana', desc: 'De capinar. Só de a ver, muita gente foge.', grupo: 1, tipo: 'perto', preco: 1800, assusta: 1, corpo: { guarda: 'bastao', golpes: ['bastonada'], dano: 1.8, alcance: 0.42, tipo: 'lamina' } },
  { id: 'bengo', nome: 'Bengo 9', desc: 'Pistola de serviço. Quinze tiros, certeira de perto.', grupo: 2, tipo: 'pistola', preco: 18000, lic: true, mun: 'curta', pente: 15, max: 360, dano: 26, cad: 0.16, alcance: 75, abre: 0.007, mexe: 0.018, recuo: [0.019, 0.007], rec: 1.5, forca: 0.85, derruba: 0.24, som: 'pistola', pesa: 1 },
  { id: 'cunene', nome: 'Cunene 6', desc: 'Revólver antigo. Só seis, mas cada uma conta.', grupo: 2, tipo: 'pistola', preco: 14000, lic: true, mun: 'grossa', pente: 6, max: 180, dano: 52, cad: 0.42, alcance: 85, abre: 0.005, mexe: 0.02, recuo: [0.042, 0.012], rec: 2.5, forca: 1.2, derruba: 0.55, som: 'revolver', pesa: 1 },
  { id: 'marimbondo', nome: 'Marimbondo', desc: 'Pequena e barulhenta. Gasta tudo num instante.', grupo: 3, tipo: 'rajada', preco: 32000, noite: true, mun: 'curta', pente: 30, max: 360, dano: 17, cad: 0.075, auto: true, alcance: 55, abre: 0.014, mexe: 0.024, recuo: [0.0085, 0.008], rec: 1.8, forca: 0.6, derruba: 0.1, som: 'pistola', longa: true, pesa: 0.98 },
  { id: 'pacaca', nome: 'Pacaça 12', desc: 'Caçadeira. De perto ninguém fica de pé.', grupo: 4, tipo: 'cacadeira', preco: 26000, lic: true, mun: 'cartucho', pente: 6, max: 96, dano: 12, bagos: 9, cad: 0.85, bomba: true, alcance: 32, abre: 0.05, mexe: 0.012, recuo: [0.055, 0.014], rec: 0.52, umAUm: true, forca: 1.5, derruba: 0.8, som: 'caçadeira', longa: true, pesa: 0.95 },
  { id: 'quissama', nome: 'Quissama 20', desc: 'Coronha de madeira. Longe e certa, em rajadas curtas.', grupo: 5, tipo: 'espingarda', preco: 58000, noite: true, mun: 'longa', pente: 20, max: 360, dano: 32, cad: 0.115, auto: true, alcance: 140, abre: 0.006, mexe: 0.02, recuo: [0.0135, 0.0065], rec: 2.1, forca: 1, derruba: 0.28, som: 'fuzil', longa: true, pesa: 0.93 },
  { id: 'namibe', nome: 'Namibe 8', desc: 'De ferrolho e com óculo. Para quem tem paciência.', grupo: 6, tipo: 'precisao', preco: 72000, noite: true, mun: 'longa', pente: 5, max: 360, dano: 95, cad: 1.25, bomba: true, alcance: 260, abre: 0.0006, mexe: 0.03, recuo: [0.06, 0.012], rec: 2.6, forca: 1.6, derruba: 0.95, som: 'fuzil longo', longa: true, oculo: 13, pesa: 0.92 },
  // De atirar: gastam-se uma a uma
  { id: 'pedra', nome: 'Pedra', desc: 'Há sempre uma no chão. Parte vidros.', grupo: 7, tipo: 'atira', preco: 0, max: 15, dano: 14, forca: 0.7, derruba: 0.2, cad: 0.7 },
  { id: 'petardo', nome: 'Petardo', desc: 'Faz barulho e mais nada. Todos olham para lá.', grupo: 7, tipo: 'atira', preco: 150, max: 12, dano: 0, cad: 0.7, pavio: 2.2 },
  { id: 'fumo', nome: 'Lata de fumo', desc: 'Uma nuvem branca. Lá dentro ninguém te vê.', grupo: 7, tipo: 'atira', preco: 1600, noite: true, max: 8, dano: 0, cad: 0.7, pavio: 1.4 },
  // As que vieram depois. A ordem desta lista vai pela rede: as novas entram sempre no fim
  { id: 'keve', nome: 'Keve 10', desc: 'Pistola pesada. Oito tiros que se fazem ouvir.', grupo: 2, tipo: 'pistola', preco: 27000, lic: true, mun: 'grossa', pente: 8, max: 180, dano: 40, cad: 0.24, alcance: 85, abre: 0.006, mexe: 0.02, recuo: [0.034, 0.01], rec: 1.7, forca: 1.15, derruba: 0.42, som: 'revolver', pesa: 1 },
  { id: 'lucala', nome: 'Lucala 2', desc: 'Dois canos curtos. Dois tiros e acabou a conversa.', grupo: 4, tipo: 'cacadeira', preco: 17000, lic: true, mun: 'cartucho', pente: 2, max: 96, dano: 13, bagos: 11, cad: 0.34, alcance: 20, abre: 0.078, mexe: 0.012, recuo: [0.07, 0.02], rec: 1.55, forca: 1.7, derruba: 0.95, som: 'caçadeira', longa: true, pesa: 0.98 },
  { id: 'catumbela', nome: 'Catumbela 45', desc: 'Curta e mansa: bate mais devagar, mas não foge da mão.', grupo: 3, tipo: 'rajada', preco: 41000, noite: true, mun: 'grossa', pente: 25, max: 180, dano: 24, cad: 0.105, auto: true, alcance: 70, abre: 0.009, mexe: 0.02, recuo: [0.0082, 0.005], rec: 1.9, forca: 0.8, derruba: 0.18, som: 'pistola', longa: true, pesa: 0.97 },
  { id: 'cuando', nome: 'Cuando 30', desc: 'Leve e direita. Já traz o ponto vermelho em cima.', grupo: 5, tipo: 'espingarda', preco: 76000, noite: true, mun: 'longa', pente: 30, max: 360, dano: 27, cad: 0.09, auto: true, alcance: 150, abre: 0.0055, mexe: 0.018, recuo: [0.0108, 0.0055], rec: 1.9, forca: 0.9, derruba: 0.22, som: 'fuzil', longa: true, pesa: 0.95, fab: 1 },
  { id: 'cubango', nome: 'Cubango 60', desc: 'Tambor de sessenta. Pesa, e com ela ninguém corre.', grupo: 5, tipo: 'espingarda', preco: 118000, noite: true, mun: 'longa', pente: 60, max: 360, dano: 30, cad: 0.1, auto: true, alcance: 150, abre: 0.011, mexe: 0.034, recuo: [0.0125, 0.0085], rec: 3.6, forca: 1.1, derruba: 0.3, som: 'fuzil', longa: true, pesa: 0.82 },
  { id: 'moxico', nome: 'Moxico 10', desc: 'Óculo e dez tiros seguidos, sem mexer no ferrolho.', grupo: 6, tipo: 'precisao', preco: 92000, noite: true, mun: 'longa', pente: 10, max: 360, dano: 58, cad: 0.36, alcance: 230, abre: 0.0014, mexe: 0.028, recuo: [0.036, 0.011], rec: 2.2, forca: 1.35, derruba: 0.6, som: 'fuzil longo', longa: true, oculo: 18, pesa: 0.92 },
  { id: 'maboque', nome: 'Maboque', desc: 'Redondo como o fruto. Três segundos e rebenta: afasta-te.', grupo: 7, tipo: 'atira', preco: 4500, noite: true, max: 6, dano: 130, forca: 1.8, derruba: 1, cad: 0.8, pavio: 3, raio: 6.5 },
  { id: 'pau', nome: 'Pau de funge', desc: 'O da avó. Mexe o funge e endireita quem se porta mal.', grupo: 1, tipo: 'perto', preco: 700, corpo: { guarda: 'bastao', golpes: ['bastonada'], dano: 1.2, alcance: 0.45, tipo: 'bastao' } },
];
// Acessórios que se compram para cada arma. bit: como ficam guardados; o ponto e a luneta ocupam o mesmo sítio
export const ACESSORIOS = {
  ponto: { bit: 1, nome: 'Ponto vermelho', desc: 'Mira aberta: aponta mais depressa e os tiros abrem menos.', preco: 6500, fora: 2 }, luneta: { bit: 2, nome: 'Luneta', desc: 'Aproxima três vezes. Para longe.', preco: 14000, fora: 1 },
  pente: { bit: 4, nome: 'Carregador grande', desc: 'Mais meia dúzia de tiros sem recarregar.', preco: 9000 }, abafador: { bit: 8, nome: 'Abafador', desc: 'Ouve-se menos: só chama gente quem está mesmo ao pé.', preco: 12000, noite: true },
};
export const ACEITA = { bengo: 13, cunene: 1, marimbondo: 13, pacaca: 1, quissama: 15, namibe: 8, keve: 13, catumbela: 13, cuando: 15, cubango: 3, moxico: 12 };
// A arma como ela é com os acessórios que tem. Herda de quem está em LISTA e só muda o que os acessórios mudam
const FEITAS = new Map();
export function comX(id, x = 0) {
  const a = ARMA[id]; x &= ACEITA[id] | 0; if (!a || !x) return a; const k = id + x; let o = FEITAS.get(k); if (o) return o; o = Object.create(a); o.x = x; FEITAS.set(k, o);
  if (x & 1) { o.abre = a.abre * (a.bagos ? 0.86 : 0.72); o.mexe = a.mexe * 0.8; o.ponto = true; } if (x & 2) o.oculo = 22; if (x & 4) o.pente = Math.round(a.pente * (a.pente > 20 ? 1.5 : 1.6)); if (x & 8) { o.abafa = true; o.alcance = a.alcance * 0.94; o.recuo = [a.recuo[0] * 0.88, a.recuo[1] * 0.88]; } return o;
}
export const ARMA = Object.fromEntries(LISTA.map(a => [a.id, a]));
export const deFogo = a => !!a?.mun;
// Coletes: quanto aguentam e quanto pesam a correr
export const COLETES = [null, { nome: 'Colete leve', desc: 'Por baixo da roupa quase não se nota.', aguenta: 50, preco: 4000, pesa: 1 }, { nome: 'Colete médio', desc: 'O que os seguranças usam.', aguenta: 90, preco: 9000, pesa: 0.98 }, { nome: 'Colete pesado', desc: 'Aguenta muito, mas corre-se menos.', aguenta: 140, preco: 18000, noite: true, pesa: 0.95 }, { nome: 'Colete de placas', desc: 'Placas de aço e gola alta: até na cabeça ajuda.', aguenta: 200, preco: 34000, noite: true, pesa: 0.9, gola: 0.45 }];
// Blindagem do carro: parte do dano que não passa, vidro que não parte, pneus que aguentam, e o peso que se paga
export const BLINDAGEM = [{ nome: 'Sem blindagem', corta: 0, massa: 1 }, { nome: 'Blindagem leve', desc: 'Chapa nas portas. Trava mais de metade dos tiros.', corta: 0.55, preco: 15000, massa: 1.05 }, { nome: 'Blindagem média', desc: 'Portas, motor e vidros grossos.', corta: 0.78, vidro: true, preco: 34000, massa: 1.1 }, { nome: 'Blindagem pesada', desc: 'Tudo, até os pneus, e quebra-mato à frente.', corta: 0.9, vidro: true, pneu: true, preco: 68000, massa: 1.17 }, { nome: 'Blindagem de valores', desc: 'Aço grosso como nas carrinhas do banco. Quase nada passa.', corta: 0.965, vidro: true, pneu: true, preco: 125000, massa: 1.24 }];
