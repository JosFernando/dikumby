// O movimento de cada pessoa, apertado: em vez de umas duzentas letras de texto, dezanove bytes a pé e trinta e oito ao volante. É o que passa
// pela internet dez ou vinte vezes por segundo; o resto (nome, figura, frases, gestos) segue por texto, e só quando muda.
// Este ficheiro serve o jogo (js/nuvem.js) e o servidor: online/api/_pacote.js é uma cópia igual, que online/construir.mjs refaz.
//   pé:    hora do aparelho (4) · sinais, com o bit 15 a dizer se vem carro (2) · x y z em milímetros (3 × 3) · para onde olha (2) · velocidade (2)
//   carro: rotação (6) · velocidade nos três eixos (3 × 2) · volante (1) · luzes e pedais (2) · rotações (1) · estado (1) · derrapagem (1) · rodopio (1)
export const PE = 19, CARRO = 38;
const T1 = Math.PI * 2, R2 = Math.SQRT2, prende = (v, a, b) => v > a ? v < b ? v : b : a; // um valor que não é número dá o mínimo
const p2 = (d, o, v) => { d[o] = v & 255; d[o + 1] = v >> 8 & 255; }, l2 = (d, o) => d[o] | d[o + 1] << 8, i2 = (d, o) => (l2(d, o) << 16) >> 16, p3 = (d, o, v) => { d[o] = v & 255; d[o + 1] = v >> 8 & 255; d[o + 2] = v >> 16 & 255; }, l3 = (d, o) => d[o] | d[o + 1] << 8 | d[o + 2] << 16;
const mm = (v, z, n) => Math.round(prende(v + z, 0, n) * 1000), i8 = (v, k) => Math.round(prende(v, -127 / k, 127 / k) * k) & 255, u8 = (v, k) => Math.round(prende(v, 0, 255 / k) * k);

// e: o estado como sempre foi, { t, p: [x, y, z, yaw], s, a, c: [tipo, cor, nome, qx, qy, qz, qw, vx, vy, vz, volante, sinais, rpm, vida, derrapa, wy] }. Devolve quantos bytes escreveu
export function aperta(e, d, o = 0) {
  const [x, y, z, w] = e.p, c = e.c, t = Math.round(prende(e.t, 0, 4294967295)); p2(d, o, t & 65535); p2(d, o + 2, t / 65536 & 65535); p2(d, o + 4, (e.a & 1023) | (c ? 32768 : 0)); p3(d, o + 6, mm(x, 960, 2560)); p3(d, o + 9, mm(y, 40, 940)); p3(d, o + 12, mm(z, 1040, 2560)); p2(d, o + 15, Math.round(((w || 0) / T1 + 100.5) * 65536) & 65535); p2(d, o + 17, Math.round(prende(e.s, 0, 90) * 100));
  if (!c) return PE; const q = [c[3], c[4], c[5], c[6]]; let m = 0; for (let i = 1; i < 4; i++) if (Math.abs(q[i]) > Math.abs(q[m])) m = i; const s = q[m] < 0 ? -1 : 1, L = []; for (let i = 0; i < 4; i++) if (i !== m) L.push(Math.round(prende(q[i] * s * R2 + 1, 0, 2) * 16383.5));
  p2(d, o + 19, L[0] | (m & 1) << 15); p2(d, o + 21, L[1] | (m >> 1) << 15); p2(d, o + 23, L[2]); for (let i = 0; i < 3; i++) p2(d, o + 25 + i * 2, Math.round(prende(c[7 + i], -300, 300) * 100)); d[o + 31] = i8(c[10], 180); p2(d, o + 32, c[11] & 1023); d[o + 34] = u8(c[12], 1 / 40); d[o + 35] = u8(c[13] + 50, 1); d[o + 36] = u8(c[14], 85); d[o + 37] = i8(c[15], 14); return CARRO;
}
// Quantos bytes tem o que começa em o, e se cabe no que chegou
export const mede = (d, o = 0) => d.length < o + PE ? 0 : d[o + 5] & 128 ? (d.length < o + CARRO ? 0 : CARRO) : PE;
export const ondeX = (d, o = 0) => l3(d, o + 6) / 1000 - 960, ondeZ = (d, o = 0) => l3(d, o + 12) / 1000 - 1040;
// O contrário. Do carro vêm só os treze números que mudam a toda a hora: o tipo, a cor e o nome seguiram por texto
export function abre(d, o = 0) {
  const a = l2(d, o + 4), r = { t: l2(d, o) + l2(d, o + 2) * 65536, p: [ondeX(d, o), l3(d, o + 9) / 1000 - 40, ondeZ(d, o), Math.round((l2(d, o + 15) / 65536 - 0.5) * T1 * 1e4) / 1e4], s: l2(d, o + 17) / 100, a: a & 1023, c: null }; if (!(a & 32768)) return r;
  const A = l2(d, o + 19), B = l2(d, o + 21), C = l2(d, o + 23), m = A >> 15 | (B >> 15) << 1, L = [A & 32767, B & 32767, C & 32767].map(v => Math.round((v / 16383.5 - 1) / R2 * 1e5) / 1e5), q = []; for (let i = 0, j = 0; i < 4; i++) q.push(i === m ? 0 : L[j++]); q[m] = Math.round(Math.sqrt(Math.max(0, 1 - q[0] ** 2 - q[1] ** 2 - q[2] ** 2 - q[3] ** 2)) * 1e5) / 1e5;
  const i1 = o => (d[o] << 24) >> 24; r.c = [...q, i2(d, o + 25) / 100, i2(d, o + 27) / 100, i2(d, o + 29) / 100, Math.round(i1(o + 31) / 0.18) / 1000, l2(d, o + 32) & 1023, d[o + 34] * 40, d[o + 35] - 50, Math.round(d[o + 36] / 0.85) / 100, Math.round(i1(o + 37) / 0.14) / 100]; return r;
}
