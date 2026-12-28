// Tamanho do ecrã, guardado. Ler innerWidth a meio de um quadro obriga o navegador a refazer logo a página toda só para responder;
// quem faz contas em todos os quadros lê daqui.
export const tela = { w: 0, h: 0 };
const mede = () => { tela.w = innerWidth; tela.h = innerHeight; }; mede(); addEventListener('resize', mede);
