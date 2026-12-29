// A rua de todos, em bytes: cada carro, mota e pessoa em doze números. Quem os põe a andar só os manda quando deixam de estar onde os
// outros os adivinham (a mesma conta dos dois lados: preve), por isso um carro a direito quase não gasta nada.
// Mensagem: [3, hora ×2, base x ×2, base z ×2] e depois, por cada tipo, [tipo, quantos, registos…]. O servidor mete o lugar de quem manda a seguir ao 3.
export const CARRO = 0, PESSOA = 1, MOTA = 2, CABE = 250, CABECA = 7;
// Carros: PISCA nos dois primeiros bits (0 nada, 1 esquerda, 2 direita, 3 os quatro). TORTO traz mais cinco bytes: a rotação e o estado
export const TRAVA = 4, SIRENE = 8, RE = 16, TORTO = 32, FIXO = 64, SEM = 128;
// Motas: a cor nos dois primeiros bits, e PARADA quando o piloto está à espera de alguém
export const PARADA = 4;
// Pessoas (o FIXO serve também para elas). TEM traz mais um byte: o que leva na mão
export const CAIDO = 1, COCORAS = 2, TEM = 4, FOGE = 8;
const K = 64, G = 180 / Math.PI, i16 = v => Math.max(-32768, Math.min(32767, Math.round(v))), u8 = v => Math.max(0, Math.min(255, Math.round(v)));
const poe16 = (B, o, v) => { B[o] = v & 255; B[o + 1] = (v >> 8) & 255; }, le16 = (B, o) => (B[o] | B[o + 1] << 8) << 16 >> 16;
export const cabeca = (B, t, bx, bz) => { B[0] = 3; poe16(B, 1, Math.round(t) & 65535); poe16(B, 3, i16(bx)); poe16(B, 5, i16(bz)); return CABECA; };
// o: onde começa a hora (1 à saída, 2 à chegada, porque o servidor mete lá o lugar)
export const leCabeca = (B, o = 2) => ({ t: B[o] | B[o + 1] << 8, bx: le16(B, o + 2), bz: le16(B, o + 4), o: o + 6 });
// r: { vaga, fl, x, y, z, yaw, v, pit, q: [x, y, z, w], est, pose, mao }
export function poe(B, o, tipo, r, bx, bz) {
  B[o] = r.vaga; let fl = r.fl; if (tipo !== PESSOA) fl = r.v < -0.05 ? fl | RE : fl & ~RE; B[o + 1] = fl; poe16(B, o + 2, i16((r.x - bx) * K)); poe16(B, o + 4, i16((r.z - bz) * K)); poe16(B, o + 6, i16(r.y * K)); let a = r.yaw % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; poe16(B, o + 8, i16(a * 10000)); o += 10;
  if (tipo === PESSOA) { B[o++] = u8(r.v * 25); B[o++] = r.pose | 0; if (fl & TEM) B[o++] = r.mao | 0; return o; } B[o++] = u8(Math.abs(r.v) * 5); B[o++] = u8(Math.atan(r.pit || 0) * G * 3 + 128); if (fl & TORTO) { for (let i = 0; i < 4; i++) B[o++] = u8((r.q[i] || 0) * 127 + 128); B[o++] = r.est | 0; } return o;
}
export const mede = (B, o, tipo) => tipo === PESSOA ? (B[o + 1] & TEM ? 13 : 12) : B[o + 1] & TORTO ? 17 : 12;
export function le(B, o, tipo, bx, bz) {
  if (o + 12 > B.length || o + mede(B, o, tipo) > B.length) return null; const fl = B[o + 1], r = { vaga: B[o], fl, x: bx + le16(B, o + 2) / K, z: bz + le16(B, o + 4) / K, y: le16(B, o + 6) / K, yaw: le16(B, o + 8) / 10000, v: 0, pit: 0, q: null, est: 0, pose: 0, mao: 0 };
  if (tipo === PESSOA) { r.v = B[o + 10] / 25; r.pose = B[o + 11]; if (fl & TEM) r.mao = B[o + 12]; } else { r.v = B[o + 10] / 5 * (fl & RE ? -1 : 1); r.pit = Math.tan((B[o + 11] - 128) / 3 / G); if (fl & TORTO) { const q = [0, 1, 2, 3].map(i => (B[o + 12 + i] - 128) / 127), l = Math.hypot(...q); r.q = l > 0.5 ? q.map(v => v / l) : [0, 0, 0, 1]; r.est = B[o + 16]; } }
  r.sx = Math.sin(r.yaw); r.sz = Math.cos(r.yaw); return r;
}
// Onde estará daqui a dt segundos, se seguir como ia
export const preve = (r, dt, p) => { const d = r.v * dt; p.x = r.x + r.sx * d; p.y = r.y + r.pit * d; p.z = r.z + r.sz * d; return p; };
