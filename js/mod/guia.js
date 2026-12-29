// Guia: dicas que aparecem da primeira vez que a pessoa chega perto de cada coisa. Ficam todas na lista «Guia».
import { SEA } from '../materials.js';
export default class Guia {
  constructor(g) {
    this.g = g; const n = g.n, perto = (L, r) => { const P = g.player.pos; for (const e of L) if (Math.hypot(e.pos.x - P.x, e.pos.z - P.z) < r) return true; return false; }, pe = () => !g.player.car && !g.dentro;
    const D = (id, titulo, txt, toque, quando, grupo = 'Primeiros passos') => n.dica({ id, titulo, txt, toque, quando, grupo });
    D('andar', 'Andar por Luanda', '<b>W A S D</b> andar, <b>Rato</b> olhar, <b>Shift</b> correr, <b>Espaço</b> saltar. <b>M</b> abre o mapa.', 'Polegar esquerdo para andar, a fundo para correr. Arrasta o ecrã para olhar.', () => g.time > 2);
    D('carro', 'Carros', '<b>F</b> entra e sai. Se o carro tiver dono e um agente vir, ganhas uma estrela.', 'Toca em Entrar. Se o carro tiver dono e um agente vir, ganhas uma estrela.', () => pe() && !!g.player.nearestCar());
    D('volante', 'Ao volante', '<b>W S</b> acelerar e travar, <b>A D</b> direcção, <b>Espaço</b> travão de mão, <b>Shift</b> nitro, <b>R</b> rádio.', 'A alavanca vira. Acelerar e travar estão à direita. Parado, o travar recua.', () => g.player.car?.wheels && !g.player.alheio);
    D('setas', 'Setas do caminho', '<b>Ponto</b> esconde ou mostra as setas do chão. O caminho fica sempre no mapa.', 'Toca no objectivo, em cima, e depois em Setas. O caminho fica sempre no mapa.');
    D('zunga', 'Zungueiras', 'Têm fruta, água, pão e peixe. <b>E</b> compra: comer dá saúde e fôlego.', 'Toca no aviso para comprar. Comer dá saúde e fôlego.', () => pe() && perto(g.peds.list.filter(e => g.vida.produto(e)), 5), 'Rua');
    D('kupapata', 'Pilotos', 'O piloto leva-te a qualquer lado. <b>E</b> chama-o quando passar.', 'O piloto leva-te a qualquer lado. Toca no aviso quando ele passar.', () => pe() && perto(g.motos, 11), 'Rua');
    D('candongueiro', 'Candongueiros', 'Os táxis azuis e brancos param aqui. <b>E</b> escolhe o destino.', 'Os táxis azuis e brancos param aqui. Toca no aviso e escolhe o destino.', () => pe() && g.city.stops.some(s => Math.hypot(s[0] - g.player.pos.x, s[1] - g.player.pos.z) < 6), 'Rua');
    D('cao', 'Vira-latas', '<b>E</b> faz festas. Um cão que gosta de ti vem atrás.', 'Toca no aviso para fazer festas. Um cão que gosta de ti vem atrás.', () => pe() && perto(g.dogs.list, 3), 'Rua');
    D('mare', 'Estrelas de crime', 'São cinco no máximo. Sai da vista da polícia até o aro do mapa esvaziar.', '', () => g.police.level > 0, 'Polícia');
    D('nadar', 'Na água', '<b>Shift</b> nada mais depressa e gasta fôlego. <b>Espaço</b> salta para sair.', 'A fundo nadas mais depressa e gastas fôlego. <b>Saltar</b> tira-te da água.', () => g.player.swim, 'Mar');
    D('barco', 'Barcos', '<b>F</b> sobe a bordo. Fora do porto há mais ondas.', 'Toca em <b>Entrar</b> para subir a bordo. Fora do porto há mais ondas.', () => pe() && g.lancha && g.lancha.pos.distanceTo(g.player.pos) < 9 && g.lancha.pos.y < SEA + 3, 'Mar');
  }
}
