// O que está parado na cidade, arrumado por quadrados: quem procura um lugar livre olha só para o que há à volta, e não para a cidade inteira.
// As listas só crescem; o que lá entrou desde a última pergunta arruma-se na seguinte
import { Perto } from './util.js';
const { min, max } = Math, PONTO = p => [p[0], p[2], p[0], p[2]], PLANTA = v => [v[0], v[1], v[0], v[1]];
// A área que cada coisa de cada lista ocupa: [x0, z0, x1, z1]
const AREA = {
  boxes: b => [b[0], b[2], b[3], b[5]], obbs: b => { const r = b[2] + b[3]; return [b[0] - r, b[1] - r, b[0] + r, b[1] + r]; }, cyls: k => [k[0] - k[3], k[2] - k[3], k[0] + k[3], k[2] + k[3]], props: p => [p[1], p[3], p[1], p[3]],
  palms: PONTO, trees: PONTO, baobabs: PONTO, parking: PONTO, vendors: PLANTA, stops: PLANTA, comidas: PLANTA, livre: l => [l[0] - l[2], l[1] - l[2], l[0] + l[2], l[1] + l[2]], postos: p => [p.x, p.z, p.x, p.z],
  edges: ({ a, b }) => [min(a[0], b[0]), min(a[2], b[2]), max(a[0], b[0]), max(a[2], b[2])]
};
// Uma estrada guarda-se aos troços: { e, a, b, i (o primeiro é o 0) }
const PECAS = { edges: e => e.pts.slice(1).map((b, i) => ({ e, a: e.pts[i], b, i })) };
export class Vizinhos {
  constructor(dono) { this.dono = dono; this.q = {}; }
  // O que a lista «nome» tem no quadrado de meio lado r à volta de (x, z), e ainda o que lhe fica encostado: quem pergunta mede ao certo
  em(nome, x, z, r) {
    const L = this.dono[nome]; if (!L) return []; let q = this.q[nome]; if (!q || q.L !== L || q.n > L.length) q = this.q[nome] = { L, n: 0, P: new Perto(40) };
    for (; q.n < L.length; q.n++) for (const o of PECAS[nome] ? PECAS[nome](L[q.n]) : [L[q.n]]) { const [a, b, c, d] = AREA[nome](o); q.P.poe(o, a, b, c, d); } return q.P.em(x, z, r);
  }
}
