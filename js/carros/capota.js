// Descapotáveis: quem anda de capota em baixo, e quando. É a matrícula que decide, para um carro não mudar entre o desenho de
// longe e o de perto. Com chuva ninguém a leva aberta, e estacionado quase sempre fica fechado.
const sorte = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return ((h ^ (h >>> 13)) >>> 0) % 997 / 997; };
export function abertaPor(S, placa, ceu, parado = false) {
  if (!S?.capota || !ceu || ceu.rain > 0.12) return false; const h = ceu.hour, k = h > 6.5 && h < 19 ? 0.76 : h > 19 && h < 23.5 ? 0.5 : 0.2; return sorte(placa || '') < k * (parado ? 0.45 : 1);
}
// Nome da forma com que se desenha ao longe
export const formaDe = (tipo, S, placa, ceu, parado) => S.capota && abertaPor(S, placa, ceu, parado) ? tipo + 'A' : tipo;
