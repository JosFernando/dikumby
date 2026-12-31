// O Caminho-de-Ferro de Luanda, do Bungo a Viana pela borda da baía, pela Boavista, pela Textang e pela Filda, como na cidade verdadeira
// (traçado tirado dos dados © colaboradores do OpenStreetMap, ODbL, e encolhido como o resto do mapa). Só contas, sem three.js:
// servem o terreno, o casario, o mapa e o comboio.
import { clamp, lerp } from '../util.js';

// Vértices [x, z, raio da curva]: rectas ligadas por arcos
const V = [[-170, -398], [-170, -514, 30], [289, -514, 34], [290, -584, 90], [318, -664, 90], [354, -733, 40], [414, -737.5, 90], [478, -712, 90], [1092, -712, 42], [1092, -480, 34], [1200, -480]];
// Altura da cabeça do carril [x, z, y]: a zero no cais, em aterro à beira-mar, ao nível das estradas nas passagens
const Y = [[-170, -398, 0.36], [-170, -469, 0.36], [-170, -474.5, 0.05], [-170, -485.6, 0.05], [-169.6, -488, 0.2], [240, -514, 0.2], [291, -600, 1.5], [318, -664, 1.9], [345, -715, 2.8], [410, -737.5, 5.5], [425, -734, 5.55], [478, -712, 8], [560, -712, 8.05], [688, -712, 7.91], [702, -712, 7.91], [760, -712, 8.05], [975, -712, 8.1], [1033, -712, 9.58], [1047, -712, 9.58], [1092, -640, 12.3], [1092, -583, 12.75], [1092, -567, 12.75], [1092, -505, 14.03], [1112, -480, 14.03], [1127, -480, 14.03], [1133, -480, 14.36], [1200, -480, 14.36]];
export const PASSO = 2.5, BITOLA = 0.72, LARGO = 1.45; // passo dos pontos, meia bitola e meia largura da carruagem

function desenha() {
  const P = [], poe = (x, z) => { const u = P[P.length - 1]; if (!u || Math.hypot(u[0] - x, u[1] - z) > 1e-3) P.push([x, z]); }, recta = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / PASSO)); for (let k = 0; k <= n; k++) poe(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)); }; let de = V[0];
  for (let i = 1; i < V.length - 1; i++) {
    const [x, z, R] = V[i], a = V[i - 1], b = V[i + 1], la = Math.hypot(a[0] - x, a[1] - z), lb = Math.hypot(b[0] - x, b[1] - z), ux = (a[0] - x) / la, uz = (a[1] - z) / la, vx = (b[0] - x) / lb, vz = (b[1] - z) / lb, ang = Math.acos(clamp(ux * vx + uz * vz, -1, 1)), t = R / Math.tan(ang / 2), A = [x + ux * t, z + uz * t], B = [x + vx * t, z + vz * t], bx = ux + vx, bz = uz + vz, bl = Math.hypot(bx, bz) || 1, h = R / Math.sin(ang / 2), cx = x + bx / bl * h, cz = z + bz / bl * h;
    recta(de, A); const a0 = Math.atan2(A[1] - cz, A[0] - cx); let da = Math.atan2(B[1] - cz, B[0] - cx) - a0; da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI; const n = Math.max(2, Math.round(Math.abs(da) * R / PASSO)); for (let k = 1; k <= n; k++) { const q = a0 + da * k / n; poe(cx + Math.cos(q) * R, cz + Math.sin(q) * R); } de = B;
  } recta(de, V[V.length - 1]); return P;
}
const P2 = desenha(), LS = [0]; for (let i = 1; i < P2.length; i++) LS.push(LS[i - 1] + Math.hypot(P2[i][0] - P2[i - 1][0], P2[i][1] - P2[i - 1][1]));
export const COMPRIDA = LS[LS.length - 1];
// Quadrículas de 32 m com os troços da linha, para saber depressa se um sítio está perto dela
const QD = 32, grade = new Map(), ch = (x, z) => (Math.floor(x / QD) + 500) * 2000 + Math.floor(z / QD) + 500;
for (let i = 1; i < P2.length; i++) { const x = (P2[i][0] + P2[i - 1][0]) / 2, z = (P2[i][1] + P2[i - 1][1]) / 2, k = ch(x, z); let L = grade.get(k); if (!L) grade.set(k, L = []); L.push(i); }
// Ponto da linha mais perto de (x, z) até `max` metros (no máximo 32): { s, d, lado } ou null; lado > 0 à direita de quem vai para Viana
export function perto(x, z, max = 20) {
  let m = max * max, r = null; const I = Math.floor(x / QD), J = Math.floor(z / QD);
  for (let a = I - 1; a <= I + 1; a++) for (let b = J - 1; b <= J + 1; b++) { const L = grade.get((a + 500) * 2000 + b + 500); if (L) for (const i of L) { const p = P2[i - 1], q = P2[i], dx = q[0] - p[0], dz = q[1] - p[1], l = dx * dx + dz * dz, t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / l, 0, 1), ex = x - p[0] - dx * t, ez = z - p[1] - dz * t, d = ex * ex + ez * ez; if (d < m) { m = d; r = { s: LS[i - 1] + Math.sqrt(l) * t, d: 0, lado: dx * ez - dz * ex }; } } }
  if (r) r.d = Math.sqrt(m); return r;
}
const longeDe = (x, z) => { let m = 1e9, s = 0; for (let i = 0; i < P2.length; i++) { const d = Math.hypot(P2[i][0] - x, P2[i][1] - z); if (d < m) { m = d; s = LS[i]; } } return s; };
// Perfil: cúbica monótona pelos pontos dados, sem lombas a mais
const AY = Y.map(([x, z, y]) => [longeDe(x, z), y]), MY = AY.map((a, k) => { if (!k || k === AY.length - 1) return 0; const u = (a[1] - AY[k - 1][1]) / (a[0] - AY[k - 1][0]), v = (AY[k + 1][1] - a[1]) / (AY[k + 1][0] - a[0]); return u * v <= 0 ? 0 : 2 * u * v / (u + v); });
function altura(s) { let k = 1; while (k < AY.length - 1 && AY[k][0] < s) k++; const [a, p] = AY[k - 1], [b, q] = AY[k], h = b - a, t = clamp((s - a) / h, 0, 1), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * h * MY[k - 1] + (3 * t2 - 2 * t3) * q + (t3 - t2) * h * MY[k]; }
export const FIO = P2.map(([x, z], i) => [x, altura(LS[i]), z, LS[i]]);
// Sítio na linha a s metros do Bungo: ponto, direcção (tx, ty, tz)
export function naLinha(s, o = {}) {
  s = clamp(s, 0, COMPRIDA); let a = 0, b = LS.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (LS[m] <= s) a = m; else b = m; } const p = FIO[a], q = FIO[b], l = LS[b] - LS[a], t = (s - LS[a]) / l;
  o.s = s; o.x = lerp(p[0], q[0], t); o.y = lerp(p[1], q[1], t); o.z = lerp(p[2], q[2], t); const p0 = FIO[Math.max(0, a - 1)], q1 = FIO[Math.min(FIO.length - 1, b + 1)], ax = q[0] - p0[0], ay = q[1] - p0[1], az = q[2] - p0[2], bx = q1[0] - p[0], by = q1[1] - p[1], bz = q1[2] - p[2]; /* direcção macia entre troços */ let dx = lerp(ax, bx, t), dy = lerp(ay, by, t), dz = lerp(az, bz, t); const L = Math.hypot(dx, dy, dz) || 1; o.tx = dx / L; o.ty = dy / L; o.tz = dz / L; return o;
}
// Na Textang a linha abre em duas, para se cruzarem os dois comboios: afastamento do eixo (positivo = direita de quem vai para Viana)
export const DESVIO = { meio: 30, ate: 62, larg: 2.2 };
export function desvio(s, sentido) { const e = ESTACOES[1], d = Math.abs(s - e.s); if (d >= DESVIO.ate) return 0; const t = d <= DESVIO.meio ? 1 : 1 - (d - DESVIO.meio) / (DESVIO.ate - DESVIO.meio); return sentido * DESVIO.larg * t * t * (3 - 2 * t); }
// Largura a deixar livre dos lados do eixo: a normal, e a das estações
export const folgaEm = s => { let f = 3.4; for (const e of ESTACOES) if (Math.abs(s - e.s) < e.hl + 9) f = 9; else if (e.id === 'textang' && Math.abs(s - e.s) < DESVIO.ate) f = 5.6; return f; };
// Está no caminho do comboio? r = raio do que se quer pôr ali
export const tapaLinha = (x, z, r = 0, extra = 0) => { const q = perto(x, z, 31); return !!q && q.d < r + extra + folgaEm(q.s); };

// Passagens de nível: s, estrada e meia largura a tapar. O nome é o da rua verdadeira (mapa.js)
const PN = [[-170, -480, 'Avenida Kima Kyenda', 6], [417.4, -735.5, 'Estrada de Cacuaco', 6], [695, -712, 'Avenida Hoji-ya-Henda', 6], [1040, -712, 'Estrada do Mulenvos', 6], [1092, -575, 'Rua dos Comandos', 5], [1120, -480, 'Rua da Sanzala', 6]];
export const PASSAGENS = PN.map(([x, z, nome, hw], i) => ({ i, nome, hw, s: perto(x, z, 30).s, x, z }));
// Estações: s do meio do cais; lado do cais (1 à direita de quem vai para Viana; na Textang há um de cada lado) e meio comprimento
export const ESTACOES = [{ id: 'bungo', nome: 'Bungo', x: -170, z: -432, lado: -1, hl: 27 }, { id: 'textang', nome: 'Textang', x: 582, z: -712, lado: 1, hl: 27 }, { id: 'filda', nome: 'Filda', x: 930, z: -712, lado: 1, hl: 27 }, { id: 'viana', nome: 'Viana', x: 1166, z: -480, lado: -1, hl: 27 }].map(e => ({ ...e, s: perto(e.x, e.z, 30).s }));
// Linha de resguardo do Bungo, a poente do cais do meio, até se juntar à outra no cais do porto: [x, y, z]
export const RESGUARDO = (() => { const L = []; for (let z = -398; z > -484; z -= 4) L.push([-179.9, z > -469 ? 0.36 : z > -474.5 ? 0.36 - (-469 - z) / 5.5 * 0.31 : 0.05, z]); for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI / 2; L.push([-149.9 - 30 * Math.cos(a), 0.05 + 0.15 * Math.min(1, k / 5), -484 - 30 * Math.sin(a)]); } L.push([-140, 0.2, -514]); return L; })();
