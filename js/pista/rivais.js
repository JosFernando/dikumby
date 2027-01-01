// Quem corre na Liga das Ruas: o feitio de cada um ao volante, o carro que leva em cada classe e o que diz. Tudo gente adulta e inventada.
// arte: até que ponto aproveita a pista · gana: quanto se mete por espaços pequenos · nitro: a pressa de o gastar · falha: segundos entre enganos
import { clamp } from '../util.js';
import { S_MOTA, pegaMota } from './motas.js';
const { max, random, floor } = Math, pick = L => L[floor(random() * L.length)];
export const NADIA = 'Nádia Relâmpago';
export const RIVAIS = [
  { nome: 'Gegé Turbina', look: ['jov5', 1], cor: '#c8321f', carro: ['hatchv', 'sedan', 'rua'], arte: 0.95, gana: 0.75, nitro: 0.95, falha: 26, diz: { antes: ['Ouves este motor? Canta melhor do que eu.', 'O turbo veio ontem. Pagas tu a poeira.'], passa: ['Turbina a passar!', 'Encosta, avilo!'], ganha: ['Eu avisei. A turbina não mente.'], perde: ['O turbo estava constipado, juro!'] } },
  { nome: 'Kina Nitro', look: ['jov2', 0], cor: '#7a2ea0', carro: ['hatch', 'cupe', 'brisa'], arte: 0.96, gana: 0.6, nitro: 1, falha: 34, diz: { antes: ['Guardo o nitro para o fim. Ou não.', 'Na recta falamos.'], passa: ['Adeus! Fica bem!', 'Cheira a nitro? Sou eu.'], ganha: ['Nitro até à meta. É sempre assim.'], perde: ['Gastei tudo na primeira recta…'] } },
  { nome: 'Bibi Derrapa', look: ['jov3', 2], cor: '#e6b325', carro: ['kota', 'cupe', 'rua'], arte: 0.94, gana: 0.7, nitro: 0.5, falha: 18, diz: { antes: ['Se me vires de lado, é de propósito.', 'Os pneus são novos. Por enquanto.'], passa: ['De lado também se passa!', 'Olha que estilo!'], ganha: ['E de lado, viste?'], perde: ['Bonito foi. Rápido é que não.'] } },
  { nome: 'Kota Mabiala', look: ['kotaj', 1], cor: '#e9e6df', carro: ['mini', 'break', 'executivo'], arte: 0.93, gana: 0.35, nitro: 0.3, falha: 90, diz: { antes: ['Malembe-malembe também se chega à frente.', 'Corro desde que isto era tudo areal.'], passa: ['Com licença, jovem.', 'Quem não trava não aprende.'], ganha: ['Cabeça fria, meu filho. Cabeça fria.'], perde: ['Conduziste bem. Já o teu avô era assim.'] } },
  { nome: 'Lito Sem-Travão', look: ['jov7', 3], cor: '#1d6fb0', carro: ['salto', 'sedan', 'sport'], arte: 0.99, gana: 0.95, nitro: 0.8, falha: 13, diz: { antes: ['Travão? Isso é para estacionar.', 'Se eu for em frente, desvia-te.'], passa: ['Sai da freeente!', 'Não travo, não travo!'], ganha: ['Vês? Para que é que serve o travão?'], perde: ['Curvas a mais. Quem é que desenhou isto?'] } },
  { nome: 'Suzana Pé-Leve', look: ['jov10', 1], cor: '#0f8f7a', carro: ['ceu', 'electrico', 'electrico'], arte: 0.985, gana: 0.45, nitro: 0.6, falha: 70, diz: { antes: ['Pé leve, mão certa. O resto é barulho.', 'Vê a minha linha e aprende.'], passa: ['Obrigada pela boleia no vento!', 'Por dentro. Sempre por dentro.'], ganha: ['Nem suei.'], perde: ['Boa linha a tua. Vou copiar.'] } },
  { nome: 'Tico Gasolina', look: ['mecan1', 0], cor: '#e07a1a', carro: ['bolinha', 'domingo', 'super'], arte: 0.965, gana: 0.65, nitro: 0.7, falha: 40, diz: { antes: ['Afinei-o esta manhã, com a chave da sorte.', 'Cheira a gasolina? É perfume.'], passa: ['Oficina do Tico, bom dia!', 'Esse teu motor está a pedir óleo!'], ganha: ['Quem arranja, ganha.'], perde: ['Vou ter de abrir este motor outra vez.'] } },
  { nome: NADIA, look: ['uni1', 0], cor: '#f0c419', carro: ['hatch', 'cupe', 'sport'], arte: 1.02, gana: 0.7, nitro: 0.85, falha: 110, diz: { antes: ['Sem regras? Aqui há regras. Eu ganho.', 'Mostra lá o que aprendeste.'], passa: ['O relâmpago vem sempre antes!', 'Pestanejaste.'], ganha: ['Relâmpago é só um. Volta amanhã.'], perde: ['Hoje foste tu o relâmpago. Respeito.'] } },
];
// Três classes, pela força que o carro tem por quilo (com a afinação da oficina a contar)
export const CLASSES = [{ id: 'b', nome: 'Carros da banda', ate: 0.165, tipo: 'hatch', ponta: 41, arranca: 3.6 }, { id: 'c', nome: 'Carros da cidade', ate: 0.29, tipo: 'cupe', ponta: 50, arranca: 5 }, { id: 'm', nome: 'Máquinas', ate: 9, tipo: 'rua', ponta: 60, arranca: 7 },
  { id: 'k', nome: 'Motas da banda', tipo: 'mota', ponta: 31, arranca: 4.4, mota: true }, { id: 'r', nome: 'Motas rápidas', tipo: 'rapida', ponta: 53, arranca: 7.6, mota: true },
  { id: 't', nome: 'Karts', tipo: 'kart', ponta: 31, arranca: 5, pista: 'kart' }, { id: 'f', nome: 'Monolugares', tipo: 'monolugar', ponta: 82, arranca: 13, pista: 'monolugar' }]; // estas quatro só no autódromo
export const forca = v => v.S.torque * (v.tune || 1) / v.S.mass;
export const classe = v => { if (v.assento) return v.kind === 'rapida' ? 4 : 3; if (v.S.pista) return CLASSES.findIndex(c => c.pista === v.S.pista); const f = forca(v); return CLASSES.findIndex(c => f <= c.ate); };
// Serve para a Liga: quatro rodas, e nada de camiões, autocarros nem carros de serviço. q: true = motas, 'kart' ou 'monolugar' = só desses
export const serve = (v, q) => typeof q === 'string' ? v?.S?.pista === q && !v.remoto && !v.leva : q ? !!v && (v.kind === 'mota' || v.kind === 'rapida') && !v.remoto && !v.leva : !!v && !v.boat && !v.voa && !v.moto && !v.S?.pista && v.wheels?.length === 4 && v.S.L < 5.6 && !v.S.police && !v.S.poli && !v.remoto && !v.leva;
// Cinco (ou menos) para esta corrida. No nível 3 a Nádia corre sempre; no 1, nunca
export function escolhe(nivel, quantos) { const L = RIVAIS.filter(r => (nivel === 1 ? r.nome !== NADIA && r.arte < 0.985 : nivel === 2 ? r.nome !== NADIA : true)), o = []; if (nivel === 3) o.push(L.splice(L.findIndex(r => r.nome === NADIA), 1)[0]); while (o.length < quantos && L.length) o.push(L.splice(floor(random() * L.length), 1)[0]); return o; }
// Quanto se afina o carro do rival para andar a par do de quem joga: f é a força por quilo dele
export const afina = (S, f, nivel) => clamp(f / (S.torque / S.mass) * [0, 0.94, 1.02, 1.1][nivel], 0.75, 2.4);
export const fala = (r, k) => pick(r.diz[k]);
export const pegaDe = (mu, goma = 1.32, tecto = 1.42) => Math.sqrt(goma * Math.min(tecto, mu) * 0.92);
// Os três tempos do contra-relógio, em segundos: o do ouro é o de um bom piloto da classe, sem enganos
export const metas = (dura, P, c) => { const C = CLASSES[c], t = P.def.t?.[c] ?? dura(P, (C.mota ? pegaMota(S_MOTA[C.tipo]) : pegaDe([0.96, 0.99, 1.24, 0, 0, 1.3, 1.9][c], 1.32, 1.9)) * 0.95, C.ponta, C.arranca) * 1.08; return [1.05, 1.17, 1.38].map(k => max(10, Math.round(t * k * 2) / 2)); };
