// As armas do jogo. São todas inventadas: nomes de rios, bichos e sítios, desenhadas para aqui.
//   grupo: sector da roda (0 mãos, 1 de perto, 2 pistolas, 3 rajada, 4 caçadeira, 5 espingarda, 6 precisão, 7 de atirar)
//   mun: tipo de munição; pente: quantas cabem; max: quantas se levam; cad: segundos entre tiros; auto: basta segurar
//   abre: abertura do cone a apontar (radianos); mexe: quanto abre a andar; recuo: [cima, lado]; rec: segundos a recarregar
//   pesa: multiplica a velocidade a pé com ela na mão; lic: só se vende a quem tem licença; noite: só o contacto a vende
export const GRUPOS = ['Mãos livres', 'De perto', 'Pistolas', 'Rajada', 'Caçadeira', 'Espingarda', 'Precisão', 'De atirar'];
export const MUNICAO = {
  curta: { nome: 'Munição curta', lote: 30, preco: 900 }, grossa: { nome: 'Munição de revólver', lote: 18, preco: 900 }, cartucho: { nome: 'Cartuchos', lote: 12, preco: 1200 }, longa: { nome: 'Munição longa', lote: 30, preco: 2400, noite: true },
};
export const LISTA = [
  { id: 'maos', nome: 'Mãos livres', desc: 'Murros, pontapés e bassula.', grupo: 0, tipo: 'mao' },
  // De perto: quem trata delas é a luta (mod/combate.js), que lê «corpo»
  { id: 'cassetete', nome: 'Cassetete', desc: 'Curto e pesado. Deita abaixo sem grande estrago.', grupo: 1, tipo: 'perto', preco: 2500, corpo: { guarda: 'bastao', golpes: ['bastonada'], dano: 1.1, alcance: 0.28, tipo: 'bastao' } },
  { id: 'chave', nome: 'Chave de rodas', desc: 'Ferro de oficina. Também serve para mudar pneus.', grupo: 1, tipo: 'perto', preco: 1200, corpo: { guarda: 'bastao', golpes: ['bastonada'], dano: 1.3, alcance: 0.24, tipo: 'bastao' } },
  { id: 'catana', nome: 'Catana', desc: 'De capinar. Só de a ver, muita gente foge.', grupo: 1, tipo: 'perto', preco: 1800, assusta: 1, corpo: { guarda: 'bastao', golpes: ['bastonada'], dano: 1.8, alcance: 0.42, tipo: 'lamina' } },
  { id: 'bengo', nome: 'Bengo 9', desc: 'Pistola de serviço. Quinze tiros, certeira de perto.', grupo: 2, tipo: 'pistola', preco: 18000, lic: true, mun: 'curta', pente: 15, max: 150, dano: 25, cad: 0.16, alcance: 75, abre: 0.007, mexe: 0.018, recuo: [0.019, 0.007], rec: 1.5, forca: 0.85, derruba: 0.24, som: 'pistola', pesa: 1 },
  { id: 'cunene', nome: 'Cunene 6', desc: 'Revólver antigo. Só seis, mas cada uma conta.', grupo: 2, tipo: 'pistola', preco: 14000, lic: true, mun: 'grossa', pente: 6, max: 60, dano: 48, cad: 0.42, alcance: 85, abre: 0.005, mexe: 0.02, recuo: [0.042, 0.012], rec: 2.5, forca: 1.2, derruba: 0.55, som: 'revolver', pesa: 1 },
  { id: 'marimbondo', nome: 'Marimbondo', desc: 'Pequena e barulhenta. Gasta tudo num instante.', grupo: 3, tipo: 'rajada', preco: 32000, noite: true, mun: 'curta', pente: 30, max: 150, dano: 16, cad: 0.075, auto: true, alcance: 55, abre: 0.014, mexe: 0.024, recuo: [0.0085, 0.008], rec: 1.8, forca: 0.6, derruba: 0.1, som: 'pistola', longa: true, pesa: 0.98 },
  { id: 'pacaca', nome: 'Pacaça 12', desc: 'Caçadeira. De perto ninguém fica de pé.', grupo: 4, tipo: 'cacadeira', preco: 26000, lic: true, mun: 'cartucho', pente: 6, max: 48, dano: 12, bagos: 8, cad: 0.85, bomba: true, alcance: 32, abre: 0.05, mexe: 0.012, recuo: [0.055, 0.014], rec: 0.52, umAUm: true, forca: 1.5, derruba: 0.8, som: 'caçadeira', longa: true, pesa: 0.95 },
  { id: 'quissama', nome: 'Quissama 20', desc: 'Coronha de madeira. Longe e certa, em rajadas curtas.', grupo: 5, tipo: 'espingarda', preco: 58000, noite: true, mun: 'longa', pente: 20, max: 120, dano: 31, cad: 0.115, auto: true, alcance: 140, abre: 0.006, mexe: 0.02, recuo: [0.0135, 0.0065], rec: 2.1, forca: 1, derruba: 0.28, som: 'fuzil', longa: true, pesa: 0.93 },
  { id: 'namibe', nome: 'Namibe 8', desc: 'De ferrolho e com óculo. Para quem tem paciência.', grupo: 6, tipo: 'precisao', preco: 72000, noite: true, mun: 'longa', pente: 5, max: 120, dano: 88, cad: 1.25, bomba: true, alcance: 260, abre: 0.0006, mexe: 0.03, recuo: [0.06, 0.012], rec: 2.6, forca: 1.6, derruba: 0.95, som: 'fuzil longo', longa: true, oculo: 13, pesa: 0.92 },
  // De atirar: gastam-se uma a uma
  { id: 'pedra', nome: 'Pedra', desc: 'Há sempre uma no chão. Parte vidros.', grupo: 7, tipo: 'atira', preco: 0, max: 12, dano: 14, forca: 0.7, derruba: 0.2, cad: 0.7 },
  { id: 'petardo', nome: 'Petardo', desc: 'Faz barulho e mais nada. Todos olham para lá.', grupo: 7, tipo: 'atira', preco: 150, max: 12, dano: 0, cad: 0.7, pavio: 2.2 },
  { id: 'fumo', nome: 'Lata de fumo', desc: 'Uma nuvem branca. Lá dentro ninguém te vê.', grupo: 7, tipo: 'atira', preco: 1600, noite: true, max: 5, dano: 0, cad: 0.7, pavio: 1.4 },
];
export const ARMA = Object.fromEntries(LISTA.map(a => [a.id, a]));
export const deFogo = a => !!a?.mun;
// Coletes: quanto aguentam e quanto pesam a correr
export const COLETES = [null, { nome: 'Colete leve', desc: 'Por baixo da roupa quase não se nota.', aguenta: 35, preco: 4000, pesa: 1 }, { nome: 'Colete médio', desc: 'O que os seguranças usam.', aguenta: 65, preco: 9000, pesa: 0.98 }, { nome: 'Colete pesado', desc: 'Aguenta muito, mas corre-se menos.', aguenta: 100, preco: 18000, noite: true, pesa: 0.93 }];
// Blindagem do carro: parte do dano que não passa, vidro que não parte, pneus que aguentam, e o peso que se paga
export const BLINDAGEM = [{ nome: 'Sem blindagem', corta: 0, massa: 1 }, { nome: 'Blindagem leve', desc: 'Chapa nas portas. Trava metade dos tiros.', corta: 0.45, preco: 15000, massa: 1.06 }, { nome: 'Blindagem média', desc: 'Portas, motor e vidros grossos.', corta: 0.7, vidro: true, preco: 34000, massa: 1.12 }, { nome: 'Blindagem total', desc: 'Tudo, até os pneus. Pesa e nota-se a travar.', corta: 0.88, vidro: true, pneu: true, preco: 68000, massa: 1.2 }];
