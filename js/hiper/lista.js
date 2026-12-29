// Os dois hipermercados: um no Kilamba, outro na Nova Vida. Nomes, cores, horas e o que lá há por corredor.
import { HIPER } from '../marcas.js';

// lote: largo do mapa (js/mapa.js); zE: a entrada de carros e a porta estão nesta linha; cor, cor2: a fachada, o letreiro e as fardas
export const HIPERS = [
  { id: 'hiperk', lote: 'hiperk', zE: 935, nome: HIPER.kilamba, cor: '#0f7a3d', cor2: '#f6c21c', claro: '#eef3ea', chao: '#c9c8c0', abre: [7, 23], semente: 1, musica: 'semba', slogan: 'O preço da praça, o fresco da casa', caixas: [['Mana Nzola', 'func5', 0], ['Mano Quim', 'func6', 1]], seg: 'Chefe Damião', vende: 'Mano Edgar' },
  { id: 'hiperv', lote: 'hiperv', zE: 671, nome: HIPER.novavida, cor: '#0e6b7c', cor2: '#f28c28', claro: '#eaf1f3', chao: '#c4c7c8', abre: [8, 23], semente: 2, musica: 'kizomba', slogan: 'Fresquinho como manhã de cacimbo', caixas: [['Mana Isaura', 'func4', 0], ['Mano Osório', 'func3', 0]], seg: 'Chefe Paulino', vende: 'Mana Celeste' },
];
// O que entra na promoção: uma coisa por dia, igual para toda a gente
export const PROMO = ['arroz', 'frango', 'gasosa', 'oleo', 'leite', 'peixef', 'fuba', 'ovos', 'fraldas', 'feijao', 'mucua', 'sabao', 'massa', 'bolachas'];
