// Quem és: regras do nome, bairro de origem, frase do vidro de trás, tratamento e as falas que mudam com isso.
export const BAIRROS = ['Sambizanga', 'Rangel', 'Cazenga', 'Maianga', 'Samba', 'Prenda', 'Ingombota', 'Miramar', 'Bairro Operário', 'Marçal', 'São Paulo', 'Hoji-ya-Henda', 'Palanca', 'Cassequel', 'Catambor', 'Rocha Pinto', 'Vila Alice', 'Maculusso', 'Kinaxixi', 'Coqueiros', 'Praia do Bispo', 'Chicala', 'Ilha do Cabo', 'Mussulo', 'Corimba', 'Golfe', 'Talatona', 'Benfica', 'Kilamba', 'Viana', 'Zango', 'Cacuaco', 'Mulenvos', 'Bita'];
export const FRASES_VIDRO = ['Devagar também chega', 'Pobre mas fixe', 'Fome não tem feriado', 'Deus sabe', 'Inveja mata', 'Obrigado, mãe', 'Hoje não dou boleia', 'Quem não anda não vê', 'Sorriso é passaporte', 'Primeiro o funge', 'Banga não paga multa', 'O sol nasce para todos', 'Vou já, estou a chegar', 'Mar grande, barco pequeno', 'Kota avisou', 'A maré também volta'];
export const NOMES_ELA = ['Kiala', 'Weza', 'Yara', 'Nzinga', 'Luena', 'Tchissola', 'Mbali', 'Neusa', 'Jandira', 'Katia', 'Nayma', 'Zuleica', 'Marlene', 'Dulce', 'Edna', 'Ndapandula'], NOMES_ELE = ['Nelo', 'Tino', 'Zito', 'Kiluanje', 'Dinho', 'Bessa', 'Yuri', 'Gelson', 'Mingo', 'Kalunga', 'Hélder', 'Quim', 'Ndulo', 'Sebas', 'Lito', 'Tchipilica'];
export const ALCUNHAS = ['Pé Leve', 'Sorriso', 'Mestre', 'Relâmpago', 'Kota Jovem', 'Trinta', 'Bom Vento', 'Mão Certa', 'Cinco Ventos', 'Sem Pressa', 'Kandengue', 'Banga', 'Pára-Choques', 'Sal Grosso', 'Meia-Noite', 'Maré'];
const FEIO = /(puta|caralh|foda|foder|merda|cabr[aã]o|cona\b|paneleir|macac[oa]\b|preto de|nazi|hitler|viol(ar|o)\b)/i;
// Mais palavras, postas no painel: chegam com as regras da cidade (js/comum.js). Comparam-se sem acentos
let MAIS = null; const simples = t => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '');
export const poeFeias = L => { const P = (Array.isArray(L) ? L : []).filter(p => typeof p === 'string' && p.trim().length > 1).slice(0, 80).map(p => simples(p.trim()).slice(0, 24).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); MAIS = P.length ? new RegExp(P.join('|'), 'i') : null; };
export const feio = t => FEIO.test(t) || !!MAIS?.test(simples(t));
const LETRA = /\p{L}/gu;
// Nome: 2 a 14 caracteres, letras primeiro, sem insultos. Devolve o texto arrumado
const MINUSCULA = /(?<= )(Da|De|Do|Das|Dos|E)(?= )/g;
export const arruma = (t, max = 14) => String(t ?? '').normalize('NFC').replace(/[^\p{L}\p{N} .'_-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, max).replace(/(^|[ -])\p{Ll}/gu, m => m.toUpperCase()).replace(MINUSCULA, m => m.toLowerCase());
export function regra(t, { vazio = false } = {}) {
  const v = arruma(t).trim(); if (!v) return vazio ? '' : 'Falta o nome.'; if (v.length < 2 || (v.match(LETRA) || []).length < 2) return 'Pelo menos duas letras.'; if (!/^\p{L}/u.test(v)) return 'Começa por uma letra.'; if (feio(v)) return 'Esse não dá. Escolhe outro.'; return '';
}
export const arrumaFrase = t => String(t ?? '').normalize('NFC').replace(/[^\p{L}\p{N} .,!?'’:;()-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, 34);
export const regraFrase = t => (feio(t) ? 'Essa não cabe no vidro. Escolhe outra.' : '');

// ---------- As falas da história, para quem não se chama Kiala ou prefere ser tratado por ele ----------
const ELE = [
  [/\bminha filha\b/g, 'meu filho'], [/\bMinha filha\b/g, 'Meu filho'], [/\ba sobrinha do Beto\b/g, 'o sobrinho do Beto'], [/\bsobrinha\b/g, 'sobrinho'], [/\bUma mecânica\? Mandaram uma MECÂNICA\b/g, 'Um mecânico? Mandaram um MECÂNICO'], [/\buma mecânica\b/g, 'um mecânico'], [/\ba mecânica\b/g, 'o mecânico'], [/\bminha menina\b/g, 'meu rapaz'], [/\brapariga\b/g, 'rapaz'], [/\bRapariga\b/g, 'Rapaz'], [/\bpreço de amiga\b/g, 'preço de amigo'], [/\bminha irmã\b/g, 'meu irmão'], [/\bmenina\b/g, 'rapaz'], [/\bminha querida\b/g, 'meu querido'], [/\bmana\b/g, 'mano'], [/\bmadrinha\b/g, 'padrinho'],
  [/\bbem-vinda\b/g, 'bem-vindo'], [/\bBem-vinda\b/g, 'Bem-vindo'], [/\bA Kiala\b/g, 'O Kiala'], [/\ba Kiala\b/g, 'o Kiala'], [/\bda Kiala\b/g, 'do Kiala'], [/\bà Kiala\b/g, 'ao Kiala'], [/\bna Kiala\b/g, 'no Kiala'], [/\bpela Kiala\b/g, 'pelo Kiala'],
];
// O que cada um diz de si próprio: só muda quando é o jogador a falar. A Dona Zefa diz sempre «obrigada»
const DE_SI = [[/\bobrigada\b/g, 'obrigado'], [/\bObrigada\b/g, 'Obrigado'], [/\bcansada\b/g, 'cansado'], [/\bsozinha\b/g, 'sozinho'], [/\bpronta\b/g, 'pronto']];
export function trocaFala(t, nome, ele, deSi = true) { if (typeof t !== 'string' || !t) return t; if (ele) for (const [a, b] of deSi ? [...ELE, ...DE_SI] : ELE) t = t.replace(a, b); return nome && nome !== 'Kiala' ? t.replace(/\bKiala\b/g, () => nome) : t; }

// ---------- Falas pequenas que vêm do perfil ----------
const p = L => L[(Math.random() * L.length) | 0];
// Quem te reconhece no teu bairro
export const VIZINHOS = { quem: ['Vizinha', 'Kota da esquina', 'Tia Zefa', 'Mano Beny', 'Dona Rosa', 'Man Toy', 'Candengue'], diz: (n, a, b, ele) => p([`Olha quem ${ele ? 'é ele' : 'é ela'}! ${a || n}, ${b} não te esqueceu.`, `Aiué, ${n}! Cresceste. Come alguma coisa, estás ${ele ? 'magro' : 'magra'}.`, `${a || n}! ${ele ? 'O nosso' : 'A nossa'} de ${b} voltou!`, `${n}, a tua mãe sabe que andas por aqui?`, `Xé, ${a || n}! Tanto tempo. Tudo fixe na banda?`, `Passa lá em casa logo, ${n}. Há funge para mais um prato.`]) };
export const AO_CHEGAR = (n, b) => p([`Cheirinho de casa. ${b} é ${b}.`, 'Estes buracos conheço-os todos pelo nome.', 'Aqui até os cães me conhecem.', `Voltei à banda. Que ninguém diga que esqueci ${b}.`]);
