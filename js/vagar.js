// O que é preciso uma vez e demora a fazer (escolher os lugares das cenas de rua, montar o modelo da bicicleta…): faz-se por trás do menu, nas
// esperas pela placa gráfica (main.js, prepara), para não prender o jogo no momento em que aparece pela primeira vez
export const vagar = {
  L: [],
  // f: um gerador, em que cada yield é uma pausa possível
  poe(f) { this.L.push(f()); },
  // Trabalha uns ms milissegundos. Falso quando já não há nada para fazer
  faz(ms) { const t = performance.now(); while (this.L.length) { let r; try { r = this.L[0].next(); } catch (e) { console.error(e); r = { done: true }; } if (r.done) this.L.shift(); if (performance.now() - t > ms) break; } return this.L.length > 0; }
};
