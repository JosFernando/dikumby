// Bebidas, balcões e o que elas fazem: um copo alegra, dois já baralham, e quem bebe não conduz.
import { POSE } from '../gente/poses.js';
import { Guia } from '../gente/guia.js';
const { sin, abs, max, min, floor, random } = Math, alea = L => L[floor(random() * L.length)];
// [id, nome, preço, álcool, vida, energia em segundos, objecto na mão, descrição]
export const BEBIDAS = [['agua', 'Água fresca', 200, -0.6, 4, 15, 'garrafa', 'A melhor amiga de quem dança.'], ['gasosa', 'Gasosa', 300, 0, 8, 30, 'garrafa', 'De laranja, com gelo até cima.'], ['mucua', 'Sumo de múcua', 500, 0, 18, 60, 'copo', 'Fruto do imbondeiro, água e açúcar. Azedinho.'], ['kissangua', 'Kissangua', 400, 0, 14, 60, 'copo', 'De fuba de milho, doce e turva.'], ['loira', 'Maré Loira', 600, 1, 2, 20, 'garrafa', 'Cerveja de garrafa, a sair do gelo.'], ['maruvo', 'Maruvo', 500, 0.9, 4, 20, 'copo', 'Vinho de palma, branco e com espuma leve.'], ['maracuja', 'Batida de maracujá', 1200, 1.4, 4, 20, 'copo', 'Sabe a fruta e engana muita gente.'], ['muzongue', 'Caneca de muzongué', 900, -2.2, 35, 60, 'caneca', 'Caldo de peixe bem quente. Levanta quem bebeu.']];
const VAZIO = [0, 1.1, 2.1, 3], ESTADO = ['', 'Estás alegre: dá para dançar, não dá para conduzir.', 'O chão começa a mexer. Bebe água.', 'Já chega. Água, caldo e ar fresco.'];

export class Copos {
  constructor(N) { this.N = N; this.g = N.g; this.v = 0; this.t = 0; this.h = null; this.k = 0; }
  get grau() { return this.v >= 3 ? 3 : this.v >= 2 ? 2 : this.v >= 1 ? 1 : 0; }
  soma(a) { const g0 = this.grau; this.v = max(0, min(4.5, this.v + a)); const g1 = this.grau; if (g1 > g0) this.g.hud.toast(ESTADO[g1], 'alerta'); else if (g1 < g0 && !g1) this.g.hud.toast('Cabeça limpa outra vez.', 'bom'); }
  // Balanço no andar e no volante
  antes(dt) {
    const g = this.g, I = g.input, h = g.sky.hour; if (this.h !== null && this.v > 0) { let d = h - this.h; if (d < -12) d += 24; if (d > 0) { const a = this.grau; this.v = max(0, this.v - d * 0.8); if (a && !this.grau) g.hud.toast('Já te sentes com a cabeça limpa.', 'bom'); } } this.h = h; const alvo = max(0, min(1, (this.v - 0.7) / 2.6)); this.k += (alvo - this.k) * min(1, dt * 1.5); if (this.k < 0.01 || g.menuOpen || g.cut || g.n.act) return; this.t += dt; const k = this.k, s = sin(this.t * 0.83) * 0.6 + sin(this.t * 1.37 + 1) * 0.4; if (g.player.car) { if (g.player.car.speed > 3) I.steer = max(-1, min(1, (I.steer || 0) + s * k * 0.34)); } else if (abs(I.moveX || 0) + abs(I.moveY || 0) > 0.2) I.moveX = max(-1, min(1, (I.moveX || 0) + s * k * 0.62)); }
  depois() { const c = this.g.camera; if (this.k < 0.02 || !c) return; c.rotateZ(sin(this.t * 0.7) * this.k * 0.045); if (!this.g.player.car && !this.g.n.act) c.rotateX(sin(this.t * 0.52 + 2) * this.k * 0.012); }
  // fator: a discoteca é mais cara que a praia. senha: quem tem uma bebida paga na entrada
  async balcao({ titulo, quem, corpo, fator = 1, senha, comida }) {
    const g = this.g, n = g.n, S = senha; if (n.act) return; const p = v => n.preco('copo', Math.round(v * fator / 50) * 50), dar = async (b, gratis) => { if (b[3] > 0 && this.v >= 2.9) { const r = await n.conversa(quem, 'A casa não te serve mais. Toma uma água, é por minha conta.', [{ t: 'Beber a água', v: 1 }, { t: 'Está bem', v: 0 }], corpo ? { corpo } : {}); if (r === 1) this.bebe(BEBIDAS[0]); return; } if (gratis) S.senha = 0; else if (!n.paga(p(b[2]), b[1])) return; this.bebe(b); };
    n.menu({ titulo, sub: () => this.grau ? ESTADO[this.grau] : S?.senha ? 'A primeira bebida já está paga' : 'Com calma, que a noite é comprida', itens: () => [...BEBIDAS.map(b => { const gr = S?.senha && b[3] >= 0 && b[2] <= 1200; return { nome: b[1], desc: b[7] + (b[3] > 0 ? ' Com álcool.' : ''), valor: gr ? 'Paga na entrada' : p(b[2]).toLocaleString('pt-PT') + ' Kz', ok: gr || n.tem(p(b[2])), faz: () => { dar(b, gr); } }; }), ...(comida ? [{ titulo: 'Para petiscar' }, ...comida()] : [])] }); }
  // Levar o copo à boca, dois goles e pousar
  async bebe(b) {
    if (this.g.troca) await this.g.n.maosLivres(); const g = this.g, n = g.n, J = g.player; if (J.car || J.st !== 'foot' || !n.comeca('beber', () => guia?.larga())) { this.efeito(b); return; } const guia = new Guia(g).liga(); guia.segura(b[6] === 'caneca' ? 'copo' : b[6]); guia.pose = POSE.bebe; const a = g.audio; await n.espera(0.9); for (let i = 0; i < 2; i++) { a.tone?.(210, 120, 0.09, 0.09, 'sine'); a.tone?.(180, 95, 0.09, 0.07, 'sine', 0.16); await n.espera(0.75); } guia.larga(); if (n.act?.nome === 'beber') n.acaba(); this.efeito(b); }
  efeito(b) { const g = this.g, p = g.player; p.health = min(100, p.health + b[4]); p.stam = 1; p.energia = max(p.energia || 0, b[5]); if (b[3]) this.soma(b[3]); this.N.provou?.(b[0]); g.n.avisa('comprou', b[0]); if (b[0] === 'muzongue') g.hud.toast('O caldo assentou. Até vês melhor.', 'bom'); }
}
export { VAZIO };
