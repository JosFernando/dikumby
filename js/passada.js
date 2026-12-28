// Andar, trotar e correr como gente. As curvas da perna que vai no ar vêm de medidas de marcha humana, de 5 em 5 % do ciclo
// (0 = o calcanhar toca o chão), em graus e contra o mundo: coxa (+ à frente), joelho (+ dobrado) e pé (+ ponta para baixo).
// A perna que apoia é calculada: o pé fica parado no chão enquanto a anca passa por cima dele. Assim ninguém escorrega.
import { clamp, lerp } from './util.js';
const G = Math.PI / 180, N = 64, TAU = Math.PI * 2, { sin, cos, hypot, max, min, abs, sqrt, pow } = Math;
// O pé roda sobre o calcanhar ao pousar e sobre a ponta ao despegar: distância de cada um ao tornozelo
const PONTA = 0.16, CALCANHAR = 0.05;
// v: velocidade a que foi medido; ciclo: metros por ciclo (dois passos); de, ate: onde o pé pousa e onde larga, contado da anca;
// larga: a parte do ciclo com o pé no chão nas curvas medidas; anca: [altura média, balanço, em que altura do ciclo está mais baixa]
const FEITIO = [
  { v: 1.4, ciclo: 1.37, de: 0.285, ate: -0.535, larga: 0.62, anca: [-0.019, 0.014, 0.05], coxa: [22, 20, 17, 13, 8, 3.5, -1, -5, -8.5, -11.5, -12.5, -10.5, -4, 4.5, 12, 18.5, 23, 25.5, 26, 24], joelho: [4, 11, 17, 18.5, 17, 13.5, 10, 7.5, 6.5, 7.5, 12, 23, 38, 53, 62, 61, 51, 35, 17, 5.5], pe: [-17, -5, 0, 0, 0, 0, 0, 1, 4, 9, 17.5, 36, 56, 66, 61, 48, 30, 9, -8, -17] },
  { v: 3.3, ciclo: 2.35, de: 0.23, ate: -0.56, larga: 0.38, anca: [-0.055, 0.03, 0.165], coxa: [31, 29.5, 25, 18, 9.5, 1, -7.5, -13, -14, -10, -3, 6, 16, 25, 32.5, 37.5, 40, 40, 38, 34.5], joelho: [16, 29, 39, 42, 39, 32, 23, 17, 19, 32, 51, 70, 84, 91, 90, 80, 64, 45, 27, 16], pe: [-9, 0, 0, 0, 0, 5, 21, 41, 54, 57, 60, 66, 69, 66, 57, 43, 24, 5, -8, -12] },
  { v: 6.7, ciclo: 3.6, de: 0.25, ate: -0.6, larga: 0.3, anca: [-0.055, 0.02, 0.105], coxa: [37, 32, 22, 9.5, -4, -16, -22, -22.5, -17, -7, 6, 20, 34, 46, 55, 60, 60.5, 57, 50.5, 43.5], joelho: [22, 33, 38, 35, 27, 19, 17, 29, 52, 78, 99, 113, 118, 114, 102, 84, 63, 43, 28, 21], pe: [-4, 0, 1, 6, 20, 41, 56, 70, 80, 88, 93, 94, 87, 73, 52, 29, 7, -6, -10, -7] }
];
// Curva fechada que passa por todos os pontos
const curva = L => { const n = L.length; return c => { const t = (c - Math.floor(c)) * n, k = Math.floor(t) % n, u = t - Math.floor(t), a = L[(k + n - 1) % n], b = L[k], q = L[(k + 1) % n], d = L[(k + 2) % n]; return b + 0.5 * u * (q - a + u * (2 * a - 5 * b + 4 * q - d + u * (3 * (b - q) + d - a))); }; };
// Metros por ciclo à velocidade v, para uma perna de tamanho normal
export const ciclo = v => v < 1.4 ? 1.37 * pow(max(v, 0.08) / 1.4, 0.55) : v < 2 ? 1.37 + (v - 1.4) * 0.5 : v < 3.3 ? 1.67 + (v - 2) * 0.523 : v < 6.7 ? 2.35 + (v - 3.3) * 0.368 : 3.6 + (v - 6.7) * 0.22;
// Do pé assente para o tornozelo, com a ponta (f > 0) ou o calcanhar (f < 0) a fazer de eixo: [avanço, altura]
const eixo = (f, h, o) => { const b = f > 0 ? PONTA : -CALCANHAR, s = sin(f), c = cos(f); o[0] = b - b * c + h * s; o[1] = b * s + h * c; return o; };
export { eixo };
// As curvas de um esqueleto. k: a perna como corpo.js a mede (u osso de cima, f osso de baixo), hy: altura da anca, h: altura do tornozelo
export function forja(k, hy, h) {
  const lu = hypot(k.u.y, k.u.z), lf = hypot(k.f.y, k.f.z), ru = Math.atan2(-k.u.z, -k.u.y), rf = Math.atan2(-k.f.z, -k.f.y), lm = (lu + lf) * 0.997, E = hy / 0.93, o = [0, 0];
  return FEITIO.map(M => {
    const D = (M.de - M.ate) / M.ciclo, coxa = curva(M.coxa), joelho = curva(M.joelho), pe = curva(M.pe), T = new Float32Array((N + 1) * 4), anca = c => (M.anca[0] - M.anca[1] * cos(2 * TAU * (c - M.anca[2]))) * E, livre = c => { const t = coxa(c) * G, s = t - joelho(c) * G; return [lu * sin(t) + lf * sin(s), -lu * cos(t) - lf * cos(s)]; };
    // O tornozelo com o pé no chão, contado da anca; se a perna não chega, o calcanhar levanta mais cedo
    const chao = c => { const z = (M.de - M.ciclo * c) * E, y = hy + anca(c); let f = pe(c / D * M.larga) * G; for (let i = 0; i < 60; i++) { eixo(f, h, o); if (c < D * 0.4 || hypot(z + o[0], y - o[1]) < lm) break; f += G; } return [z + o[0], o[1] - y, f]; };
    const fim = chao(D), ini = chao(0), a = livre(M.larga), b = livre(1);
    for (let i = 0; i <= N; i++) {
      const c = i / N; let z, y, f; if (c <= D) [z, y, f] = chao(c); else if (i === N) [z, y, f] = ini; else { const u = (c - D) / (1 - D), t = M.larga + u * (1 - M.larga), q = livre(t), w = u * u * (3 - 2 * u); z = q[0] + lerp(fim[0] - a[0], ini[0] - b[0], w); y = q[1] + lerp(fim[1] - a[1], ini[1] - b[1], w); f = lerp(pe(t) * G + (fim[2] - pe(M.larga) * G) * (1 - w), pe(t) * G, w); }
      const d = clamp(hypot(z, y), 0.3, lm), g = Math.acos(clamp((d * d - lu * lu - lf * lf) / (2 * lu * lf), -1, 1)), t = Math.atan2(z, -y) + Math.asin(clamp(lf * sin(g) / d, -1, 1)); T[i * 4] = -t - ru; T[i * 4 + 1] = g + ru - rf; T[i * 4 + 2] = f; T[i * 4 + 3] = anca(c);
    }
    return { T, D, v: M.v, ciclo: M.ciclo, de: M.de };
  });
}
// Lê as curvas f (de forja) na altura c do ciclo, com a mistura r (0 passeio, 0,36 trote, 1 corrida): coxa, joelho, pé, anca.
// Misturam-se apoio com apoio e voo com voo, que não duram o mesmo em cada andamento
export function le(f, r, c, o) {
  const q = r < 0.36, a = f[q ? 0 : 1], b = f[q ? 1 : 2], w = q ? r / 0.36 : (r - 0.36) / 0.64, D = lerp(a.D, b.D, w); c -= Math.floor(c); const u = c < D ? c / D : (c - D) / (1 - D), ta = (c < D ? u * a.D : a.D + u * (1 - a.D)) * N, tb = (c < D ? u * b.D : b.D + u * (1 - b.D)) * N, ia = min(N - 1, ta | 0), ib = min(N - 1, tb | 0), ua = ta - ia, ub = tb - ib, A = a.T, B = b.T, i = ia * 4, j = ib * 4;
  for (let k = 0; k < 4; k++) { const x = A[i + k] + (A[i + 4 + k] - A[i + k]) * ua, y = B[j + k] + (B[j + 4 + k] - B[j + k]) * ub; o[k] = x + (y - x) * w; } return o;
}
export const apoio = (f, r) => r < 0.36 ? lerp(f[0].D, f[1].D, r / 0.36) : lerp(f[1].D, f[2].D, (r - 0.36) / 0.64);
export { FEITIO, N as PASSOS };
// Metros por ciclo com que as curvas foram feitas, na mistura r; quanto a perna abre a andar devagar; e um valor para cada andamento
export const natural = (f, r) => r < 0.36 ? lerp(f[0].ciclo, f[1].ciclo, r / 0.36) : lerp(f[1].ciclo, f[2].ciclo, (r - 0.36) / 0.64);
export const abre = v => v < 0.06 ? 0 : v < 1.4 ? pow(v / 1.4, 0.55) : 1;
export const tres = (r, a, b, c) => r < 0.36 ? lerp(a, b, r / 0.36) : lerp(b, c, (r - 0.36) / 0.64);
