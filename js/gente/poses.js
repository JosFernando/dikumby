// Poses da gente da rua. A mesma conta serve o esqueleto (de perto) e a figura barata (de longe), para não haver salto ao trocar.
// Canais: 0 coxaE 1 joelhoE 2 coxaD 3 joelhoD · 4 braçoE 5 abreE 6 cotoveloE · 7 braçoD 8 abreD 9 cotoveloD
//         10 tronco para a frente · 11 torção · 12 cabeça para baixo · 13 cabeça de lado · 14 altura · 15 desvio · 16 anca de lado
import { clamp, lerp } from '../util.js';
import { forja, le, tres } from '../passada.js';
import { noSitio } from './maos.js';
const { sin, cos, abs, max, min, floor, pow, PI } = Math;
export const N = 17;
export const POSE = { nada: 0, olha: 1, danca: 2, senta: 3, marcha: 4, aplaude: 5, festeja: 7, encolhe: 8, filma: 9, conversa: 10, trabalha: 11, chao: 12, telefona: 13, mesa: 14, lava: 15, empurra: 16, pesca: 17, socorre: 18, sombrinha: 19, engraxa: 20, pila: 21, estica: 22, varre: 23, aponta: 24, acena: 25, canta: 26, guarda: 27, tabuleiro: 28, abana: 29, carrega: 30, rola: 31, come: 32, batuca: 33, discute: 34, ri: 35, cartaz: 36, le: 37, bengala: 38, guia: 39, par: 40, puxa: 41, enche: 42, mexe: 43, mostra: 44, luta: 45, palmas: 46, festas: 47, pesos: 48, braco: 49, tapa: 50, ajoelha: 51, manda: 52, siga: 53,
  // Passos de dança com nome (js/noite/danca.js) e gente da noite
  mola: 54, troca: 55, quatro: 56, montra: 57, patrao: 58, ginasio: 59, acelera: 60, torneira: 61, troco: 62, sacode: 63, afro: 64, sembaG: 65, sembaP: 66, congela: 67, pescoco: 68, bebe: 69, dj: 70, porteiro: 71, brinde: 72, ombros: 73, ponta: 74, balcao: 75, fogao: 76,
  // Para a fotografia: posa vai mudando sozinha; de foto + 0 a foto + 5 são as mesmas seis, paradas
  posa: 77, bolsos: 78, selfie: 79, fotografa: 80, foto: 81, boleia: 87, degrau: 88, baliza: 89, mergulho: 90, bloqueia: 91 };
export const DANCAS = [54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 68, 73, 74];
// Impulso suave: fica em zero e de vez em quando sobe a um
const pulso = (x, k) => pow(max(0, sin(x)), k), sobe = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };

// O passo: as mesmas curvas de corpo.js (passada.js), numa perna de tamanho médio. p: fase, m: amplitude, r: corrida
const MEIA = forja({ u: { x: 0, y: -0.42, z: 0 }, f: { x: 0, y: -0.395, z: 0 } }, 0.915, 0.1), pE = new Float32Array(4), pD = new Float32Array(4);
export function anda(p, m, r, B) {
  le(MEIA, r, p / (2 * PI), pE); le(MEIA, r, p / (2 * PI) + 0.5, pD); B[0] = pE[0] * m; B[1] = lerp(0.05, pE[1], m); B[2] = pD[0] * m; B[3] = lerp(0.05, pD[1], m);
  const c = cos(p), f = cos(p - 0.15), braco = (f, i, sd) => { B[i] = -tres(r, -0.05 + 0.34 * f, -0.2 + 0.46 * f, -0.14 + 0.76 * f) * m; B[i + 1] = sd * lerp(0.09, tres(r, 0.08, 0.15, 0.17), m); B[i + 2] = -lerp(0.2, tres(r, 0.3 + 0.13 * f, 1.42 + 0.14 * f, 1.4 + 0.24 * f), m); }; braco(-f, 4, 1); braco(f, 7, -1);
  B[10] = 0.02 + tres(r, 0.02, 0.1, 0.2) * m; B[11] = tres(r, 0.07, 0.13, 0.2) * c * m; B[12] = 0; B[13] = 0; B[14] = pE[3] * m; B[15] = tres(r, 0.02, 0.012, 0.008) * sin(p + 0.3) * m; B[16] = tres(r, 0.055, 0.05, 0.05) * sin(p + 0.44) * m;
}
// Peso de uma perna para a outra, para ninguém ficar em sentido
function balanca(B, w, k = 1) { const e = max(0, w) * 0.22 * k, d = max(0, -w) * 0.22 * k; B[1] = 0.05 + e; B[0] = -e * 0.55; B[3] = 0.05 + d; B[2] = -d * 0.55; B[15] = w * 0.03 * k; B[16] = w * 0.035 * k; }
// Leva a mão a um ponto: dy acima do ombro, dz à frente do corpo, dx para o lado (0 = ao meio), i: 4 esquerda ou 7 direita.
// Medidas médias dos dois esqueletos: ombro a 19 cm do meio, braço 27 cm, antebraço e palma 33 cm
function alcanca(B, i, dy, dz, dx = 0) { const f = B[10], z = dz + 0.035 - 0.245 * sin(f * 0.55) - 0.1 * sin(f), d = clamp(Math.hypot(z, dy), 0.12, 0.588), g = PI - Math.acos(clamp((0.1807 - d * d) / 0.1769, -1, 1)); B[i] = -(Math.atan2(z, -dy) - Math.acos(clamp((d * d - 0.0371) / (0.536 * d), -1, 1)) + f); B[i + 2] = 0.1 - g; const x = 0.13 + Math.asin(clamp((0.19 - dx) / (0.268 + 0.33 * max(0.1, cos(g))), -0.7, 0.8)); B[i + 1] = i === 4 ? -x : x; }
// Pernas para o lado (só no esqueleto): os passos de dança escrevem aqui, noCorpo lê. assentaB desce a anca até o pé mais baixo tocar no chão
let abE = 0, abD = 0; const pernas = (B, e, a, b, d, c, f) => { B[0] = e; B[1] = a; abE = b; B[2] = d; B[3] = c; abD = f; }, assentaB = (B, salto = 0) => { const h = (t, k, a) => (0.43 * cos(t) + 0.42 * cos(t + k)) * cos(a); B[14] = max(h(B[0], B[1], abE), h(B[2], B[3], abD)) - 0.85 + salto; }, seco = u => { const t = clamp(u / 0.32, 0, 1); return t * t * (3 - 2 * t); }, golpe = u => pow(max(0, 1 - u), 3);
const dois = (B, x, z, e) => { B[4] = B[7] = x; B[5] = z; B[8] = -z; B[6] = B[9] = e; };

// k: pose, t: segundos, s: semente 0..1, b: batidas da música, B: canais (já vem com o passo; cada pose muda só o que precisa)
export function pose(k, t, s, b, B) {
  const w = sin(t * 0.6 + s * 20), c5 = floor(s * 4.999); abE = abD = 0; comM = false; if (k > 76 && k < 87) { retrato(k, t, s, w, B); return; } if (k > 53 && k < 77) { danca(k, t, s, b, B); return; }
  switch (k) {
    case 1: balanca(B, w); B[13] = sin(t * 0.37 + s * 9) * 0.5; if (c5 === 1) { B[4] = -0.62; B[5] = -0.4; B[6] = -1.75; B[7] = -0.55; B[8] = 0.36; B[9] = -1.85; } else if (c5 === 2) { B[4] = 0.38; B[5] = 0.66; B[6] = -1.3; } else if (c5 === 3) { B[7] = 0.14; B[8] = -0.24; B[9] = -0.62; B[4] = 0.1; B[5] = 0.22; B[6] = -0.6; } else { B[4] = -0.05 + w * 0.05; B[6] = -0.25; B[7] = 0.03 - w * 0.05; B[9] = -0.22; } break;
    case 2: { // kuduro: joelhos soltos, anca a marcar o tempo; a cada oito batidas muda o passo
      const a = b * PI, m = (floor(b / 8 + s * 4)) % 4, s1 = sin(a), s2 = sin(a * 2), up = abs(s1), kl = m === 1 ? 0.95 + s1 * 0.55 : 0.55 + max(0, s1) * 1.1, kr = m === 1 ? 0.95 - s1 * 0.55 : 0.55 + max(0, -s1) * 1.1;
      B[14] = -(0.09 + up * 0.05 + (m === 1 ? 0.1 : 0)); B[15] = s1 * 0.07; B[16] = s1 * 0.13; B[0] = -kl * 0.62; B[1] = kl; B[2] = -kr * 0.62; B[3] = kr; B[10] = 0.16 + s2 * 0.12; B[11] = -s1 * 0.4; B[12] = s2 * 0.13; B[13] = s1 * 0.3;
      if (m === 2) { B[4] = -2.5 + s2 * 0.35; B[5] = 0.35; B[6] = -0.7 - s2 * 0.5; B[7] = -2.5 - s2 * 0.35; B[8] = -0.35; B[9] = -0.7 + s2 * 0.5; } else if (m === 3) { B[4] = -1.1 + s2 * 0.2; B[5] = -0.2; B[6] = -1.5 + s1 * 0.5; B[7] = -1.1 - s2 * 0.2; B[8] = 0.2; B[9] = -1.5 - s1 * 0.5; } else { B[4] = -0.7 + s1 * 0.75; B[5] = 0.42; B[6] = -1.35 - s1 * 0.4; B[7] = -0.7 - s1 * 0.75; B[8] = -0.42; B[9] = -1.35 + s1 * 0.4; } break; }
    case 3: B[0] = B[2] = -1.45; B[1] = B[3] = 1.35; B[10] = 0.06 + w * 0.03; alcanca(B, 4, -0.36, 0.3, 0.11); alcanca(B, 7, -0.36, 0.27, 0.11); B[13] = sin(t * 0.33 + s * 11) * 0.45; if (c5 === 2) { B[7] = -0.95; B[8] = 0.22; B[9] = -1.95; B[10] = 0.2; } break;
    case 4: { const q = sin(b * PI); if (s > 0.82) { dois(B, -2.35, 0.12, -0.7); } else if (s > 0.35) { B[7] = -2.45 + q * 0.3; B[8] = -0.2; B[9] = -0.55 - q * 0.25; } else { dois(B, -0.85, -0.2 + q * 0.1, -1.25); } B[13] = sin(t * 0.5 + s * 14) * 0.35; break; }
    case 46: B[0] = B[2] = -1.45; B[1] = B[3] = 1.35; B[10] = 0.08; dois(B, -0.8, -0.32 + (0.5 + 0.5 * sin(t * (8 + s * 3) + s * 40)) * 0.24, -1.25); B[13] = sin(t * 0.4 + s * 9) * 0.3; break; // palmas sentado
    case 87: { /* pedir boleia: braço estendido para a rua, a mão a bater para baixo; de vez em quando descansa */ const r = pulso(t * 0.42 + s * 9, 0.5), q = 0.5 + 0.5 * sin(t * 6.2 + s * 20); balanca(B, w, 0.6); B[7] = lerp(-0.12, -0.78 - q * 0.16, r); B[8] = lerp(-0.16, -0.98 - q * 0.14, r); B[9] = lerp(-0.3, -0.12 - q * 0.42, r); B[4] = 0.04; B[5] = 0.12; B[6] = -0.3; B[11] = -0.14 * r; B[13] = -0.12 + sin(t * 0.5 + s * 9) * 0.1; break; }
    case 5: { const q = 0.5 + 0.5 * sin(t * (8 + s * 3) + s * 40); balanca(B, w, 0.6); dois(B, -0.82, -0.3 + q * 0.24, -1.28); B[10] = 0.05; B[14] += -q * 0.012; break; }
    case 7: { const j = abs(sin(t * (4.6 + s) + s * 6)); B[14] = j * 0.24; B[1] = B[3] = 0.1 + (1 - j) * 0.6; B[0] = B[2] = -(1 - j) * 0.35; dois(B, -2.75 + sin(t * 9 + s * 8) * 0.22, 0.34, -0.3); B[12] = -0.15; break; }
    case 8: { // de cócoras: uns tapam a cabeça, outros agarram os joelhos e espreitam
      const q = s < 0.6; B[0] = B[2] = -1.85; B[1] = B[3] = 2.42; B[14] = -0.6; B[11] = 0; B[13] = 0; B[15] = sin(t * 31) * 0.004; B[16] = 0; if (q) { B[10] = 0.8; B[12] = 0.4; dois(B, -2.2, -0.55, -1.6); } else { B[10] = 0.5; B[12] = -0.1; B[13] = sin(t * 1.3 + s * 40) * 0.75; alcanca(B, 4, -0.24, 0.42, 0.1); alcanca(B, 7, -0.24, 0.42, 0.1); } break; }
    case 51: { // de joelhos, para quem traz saia ou pano
      const q = s < 0.6; B[0] = B[2] = -0.6; B[1] = B[3] = 2.12; B[14] = -0.49; B[11] = 0; B[13] = 0; B[15] = sin(t * 31) * 0.004; B[16] = 0; if (q) { B[10] = 0.92; B[12] = 0.4; dois(B, -2.2, -0.55, -1.6); } else { B[10] = 0.34; B[12] = -0.05; B[13] = sin(t * 1.3 + s * 40) * 0.75; alcanca(B, 4, -0.4, 0.3, 0.1); alcanca(B, 7, -0.4, 0.3, 0.1); } break; }
    case 50: pose(3, t, s, b, B); B[10] = 0.6; B[12] = 0.38; B[13] = sin(t * 1.1 + s * 30) * 0.2; dois(B, -2.2, -0.55, -1.6); break; // sentado, com os braços por cima da cabeça
    case 9: balanca(B, w, 0.5); B[7] = -1.2; B[8] = 0.2; B[9] = -0.8; if (s > 0.45) { B[4] = -1.1; B[5] = -0.32; B[6] = -1.0; } B[12] = 0.04; B[11] = sin(t * 0.5 + s * 7) * 0.06; break;
    case 10: { const q = pulso(t * 1.15 + s * 30, 0.7), r = pulso(t * 1.15 + s * 30 + PI, 0.7) * 0.7; balanca(B, w, 0.8); B[7] = lerp(-0.08, -0.7 + sin(t * 5) * 0.22, q); B[8] = -0.12; B[9] = lerp(-0.28, -1.25 + sin(t * 4.1 + 1) * 0.35, q); B[4] = lerp(-0.05, -0.62 + sin(t * 4.6) * 0.2, r); B[5] = 0.12; B[6] = lerp(-0.25, -1.2 + sin(t * 3.7) * 0.3, r); B[12] = sin(t * 3.1 + s * 9) * 0.07; B[13] = sin(t * 0.8 + s * 5) * 0.14; break; }
    case 11: { const q = sin(t * 7 + s * 9); B[10] = 0.26; B[4] = -0.92 + q * 0.1; B[5] = -0.22; B[6] = -1.02 + q * 0.14; B[7] = -0.92 - q * 0.1; B[8] = 0.22; B[9] = -1.02 - q * 0.14; B[12] = 0.32; break; }
    case 12: if (s < 0.5) { B[0] = B[2] = -1.5; B[1] = B[3] = 0.06; } else { B[0] = B[2] = -2.25; B[1] = B[3] = 1.62; } B[14] = -0.78; B[10] = s < 0.5 ? -0.12 : 0.18; if (s < 0.5) dois(B, 0.48, 0.2, -0.08); else dois(B, -1.0, -0.14, -0.75); B[13] = sin(t * 0.4 + s * 9) * 0.4; break;
    case 13: balanca(B, w, 0.8); B[7] = -0.98; B[8] = -0.5; B[9] = -2.32; B[12] = 0.08; B[13] = -0.12 + sin(t * 0.5) * 0.1; { const q = pulso(t * 0.9 + s * 9, 1); B[4] = lerp(-0.05, -0.6 + sin(t * 5) * 0.2, q); B[6] = lerp(-0.3, -1.2, q); } break;
    case 89: { /* guarda-redes à espera: joelhos dobrados, braços abertos, o peso a passar de um pé para o outro */ const q = sin(t * 3.1 + s * 9), e = max(0, q), d = max(0, -q); pernas(B, -0.5 - e * 0.1, 0.92 + e * 0.16, 0.24, -0.5 - d * 0.1, 0.92 + d * 0.16, 0.24); assentaB(B); B[10] = 0.32; B[15] = q * 0.05; B[16] = q * 0.04; B[4] = B[7] = -0.42; B[5] = 0.72; B[8] = -0.72; B[6] = B[9] = -0.7; B[12] = -0.22; B[13] = 0; break; }
    case 90: pernas(B, -0.12, 0.18, 0.05, -0.6, 1.1, 0.12); B[14] = 0; B[10] = 0; B[11] = 0; dois(B, -2.82, 0.14, -0.22); B[12] = -0.12; B[13] = 0; break; // todo esticado, a atirar-se à bola
    case 91: pernas(B, -1.2, 2.05, 0.22, -1.2, 2.05, 0.22); assentaB(B); B[10] = 0.62; B[11] = 0; alcanca(B, 4, -0.5, 0.3, 0.07); alcanca(B, 7, -0.5, 0.3, 0.07); B[12] = 0.05; B[13] = 0; break; // agachado, a tapar a bola rasteira
    case 88: B[0] = B[2] = -1.9; B[1] = B[3] = 1.6; B[10] = 0.36 + w * 0.03; alcanca(B, 4, -0.31, 0.43, 0.1); alcanca(B, 7, -0.31, 0.41, 0.1); B[12] = -0.16; B[13] = sin(t * 0.31 + s * 11) * 0.5; break; // sentado baixo, num degrau ou lancil: os braços nos joelhos
    case 14: { const q = sobe(sin(t * 1.1 + s * 25) * 3 - 1.6); B[0] = B[2] = -1.45; B[1] = B[3] = 1.35; B[10] = 0.3 + q * 0.12; dois(B, -0.72, -0.16, -1.15); B[7] = lerp(-0.72, -1.2, q); B[9] = lerp(-1.15, -0.5, q); B[12] = 0.3; B[13] = sin(t * 0.3 + s * 9) * 0.25; break; }
    case 15: { const a = t * 5.5 + s * 6; B[0] = B[2] = -0.3; B[1] = B[3] = 0.42; B[14] = -0.04; B[10] = 0.42; B[7] = -1.3 + sin(a) * 0.35; B[8] = 0.06 + cos(a) * 0.3; B[9] = -0.45 + sin(a + 1) * 0.2; B[4] = -0.7; B[5] = 0.12; B[6] = -0.85; B[12] = 0.1; break; }
    case 16: dois(B, -0.52, 0.05, -0.42); B[10] = 0.24; B[12] = -0.12; break;
    case 17: { const q = pulso(t * 0.45 + s * 40, 26); balanca(B, w, 0.4); B[10] = 0.04 - q * 0.26; alcanca(B, 7, -0.25 + q * 0.12, 0.29, 0.03); alcanca(B, 4, -0.13 + q * 0.17, 0.48 - q * 0.03, 0.01); B[13] = sin(t * 0.21 + s * 9) * 0.3; break; }
    case 18: B[0] = -1.5; B[1] = 1.52; B[2] = 0.08; B[3] = 1.68; B[14] = -0.42; B[10] = 0.5; dois(B, -1.0 + sin(t * 6) * 0.14, -0.1, -0.5); B[12] = 0.2; break;
    case 19: B[7] = -0.55; B[8] = 0.1; B[9] = -2.05; break;
    case 20: { const q = sin(t * 11); B[0] = B[2] = -1.72; B[1] = B[3] = 1.95; B[14] = -0.56; B[10] = 0.5; B[4] = -1.02 + q * 0.22; B[5] = -0.12; B[6] = -0.55; B[7] = -1.02 - q * 0.22; B[8] = 0.12; B[9] = -0.55; B[12] = 0.1; break; }
    case 21: { const q = pow(0.5 + 0.5 * sin(t * 4.4 + s * 6), 0.6); B[10] = lerp(0.34, 0, q); const h = lerp(-0.42, 0.15, q); alcanca(B, 7, h, 0.4, -0.01); alcanca(B, 4, h + 0.13, 0.4, -0.01); B[1] = B[3] = lerp(0.34, 0.1, q); B[0] = B[2] = -B[1] * 0.6; B[14] = -0.03 * (1 - q); B[12] = 0.12; break; }
    case 22: { const f = floor(t / 5 + s * 3) % 3, q = 0.5 + 0.5 * sin(t * 2.2 + s * 5); if (f === 0) { dois(B, -2.9, 0.1, -0.15); B[16] = sin(t * 1.4) * 0.2; B[11] = sin(t * 1.4) * 0.15; } else if (f === 1) { B[10] = 0.35 + q * 0.85; dois(B, -1.3, 0.02, -0.1); } else { const j = abs(sin(t * 4.2)); B[5] = lerp(0.12, 2.5, j); B[8] = -B[5]; B[4] = B[7] = -0.1; B[6] = B[9] = -0.12; B[14] = j * 0.07; } break; }
    case 23: { const q = sin(t * 3 + s * 6); B[4] = -0.78 + q * 0.18; B[5] = -0.3; B[6] = -0.7; B[7] = -0.55 + q * 0.18; B[8] = 0.05; B[9] = -0.45; B[11] = q * 0.28; B[10] = 0.26; B[12] = 0.2; balanca(B, q * 0.6); break; }
    // Trânsito: braço direito no ar e o esquerdo a mostrar a berma; mandar seguir com a mão a varrer
    case 52: { const q = sin(t * 2.4 + s); balanca(B, w, 0.3); B[7] = -2.72; B[8] = -0.1; B[9] = -0.12; B[4] = -0.35; B[5] = 1.3 + q * 0.09; B[6] = -0.1; B[10] = -0.03; B[13] = q * 0.08; break; }
    case 53: { const q = sin(t * 5 + s); balanca(B, w, 0.5); B[7] = -1.25; B[8] = -0.35 + q * 0.45; B[9] = -0.7 + q * 0.4; B[4] = 0.1; B[5] = 0.12; B[13] = 0.25; break; }
    case 24: balanca(B, w, 0.4); B[7] = -1.5; B[8] = -0.12; B[9] = -0.06; B[4] = 0.3; B[5] = 0.6; B[6] = -1.25; B[13] = sin(t * 1.4) * 0.3; break;
    case 25: { const q = sin(t * 7 + s * 5); balanca(B, w, 0.6); B[7] = -2.35; B[8] = -0.3 + q * 0.26; B[9] = -0.6 + q * 0.2; break; }
    case 26: { const q = sin(t * 1.7 + floor(s * 2) * 0.4); balanca(B, q, 1.2); B[4] = -1.05 - q * 0.12; B[7] = -1.05 + q * 0.12; B[5] = 0.3; B[8] = -0.3; B[6] = B[9] = -1.0; B[12] = -0.14; B[13] = q * 0.12; if (c5 > 2) dois(B, -0.8, -0.28 + 0.16 * max(0, sin(t * 6.8)), -1.3); break; }
    case 27: balanca(B, w, 0.4); dois(B, 0.52, -0.26, -0.34); B[13] = sin(t * 0.32 + s * 9) * 0.7; break;
    case 28: B[7] = -0.55; B[8] = -0.3; B[9] = -2.3; break;
    case 29: balanca(B, w); B[7] = -0.85; B[8] = 0.08; B[9] = -1.75 + sin(t * 10) * 0.28; B[12] = -0.12; B[13] = sin(t * 0.3 + s * 7) * 0.4; break;
    case 30: dois(B, -0.72, 0.02, -1.05); B[10] = -0.07; break;
    case 31: dois(B, -1.38, 0.02, -0.18); B[10] = 0.55; B[12] = -0.3; break;
    case 32: { const q = sobe(sin(t * 1.3 + s * 17) * 3 - 1.4); balanca(B, w, 0.8); B[7] = lerp(-0.45, -1.12, q); B[8] = lerp(-0.05, 0.26, q); B[9] = lerp(-1.25, -2.05, q); B[4] = -0.6; B[5] = -0.1; B[6] = -1.3; B[12] = 0.3 * (1 - q); B[13] = sin(t * 0.5 + s * 5) * 0.12 * q; break; }
    case 33: { const q = sin(b * PI * 2); dois(B, -0.9, -0.06, -1.0); B[4] += q * 0.3; B[7] -= q * 0.3; B[12] = 0.1 + abs(q) * 0.08; break; }
    case 34: { const q = sin(t * 6.2 + s * 4), r = pulso(t * 0.8 + s * 6, 0.5); B[0] = -0.12; B[2] = 0.12; B[7] = lerp(-0.3, -1.25 + q * 0.38, r); B[8] = -0.18; B[9] = lerp(-1.0, -0.55 + q * 0.3, r); B[4] = lerp(0.3, -0.95 - q * 0.3, 1 - r); B[5] = lerp(0.6, 0.15, 1 - r); B[6] = -1.15; B[10] = 0.12; B[12] = -0.06 + q * 0.05; B[13] = q * 0.12; break; }
    case 35: { const q = sin(t * 13); balanca(B, w); dois(B, -0.42, -0.2, -1.55); B[10] = 0.24 + q * 0.05; B[12] = -0.22 + q * 0.04; break; }
    case 36: balanca(B, w); dois(B, -2.3 + sin(b * PI) * 0.08, 0.1, -0.75); break;
    case 37: balanca(B, w, 0.6); dois(B, -0.6, -0.2, -1.55); B[12] = 0.34; break;
    case 39: case 40: { // a par, com um palmo de respeito: quem guia e quem segue dão o mesmo passo, um ao espelho do outro
      const e = k === 39 ? 1 : -1, q = sin(b * PI * 0.5) * e, f = max(0, q), h = max(0, -q); B[15] = q * 0.055; B[16] = -q * 0.09; B[1] = 0.16 + f * 0.34; B[0] = -B[1] * 0.52; B[3] = 0.16 + h * 0.34; B[2] = -B[3] * 0.52; B[14] = -0.035 - abs(cos(b * PI * 0.5)) * 0.012; B[11] = q * 0.07; B[13] = e > 0 ? 0.24 : -0.3; B[12] = 0.06;
      if (e > 0) { B[7] = -0.78; B[8] = 0.3; B[9] = -0.95; B[4] = -1.02; B[5] = 0.72; B[6] = -0.95; } else { B[4] = -1.22; B[5] = -0.02; B[6] = -0.75; B[7] = -1.02; B[8] = -0.72; B[9] = -0.95; } break; }
    case 44: balanca(B, w, 0.5); B[10] = -0.05; alcanca(B, 7, 0.08 + sin(t * 1.7) * 0.012, 0.47, 0.1); B[4] = -0.12; B[5] = 0.12; B[6] = -0.35; B[12] = -0.04; B[13] = 0.12; break;
    case 45: { const q = clamp(b, 0, 1); B[10] = -0.08 - q * 0.26; B[1] = B[3] = 0.25 + q * 0.3; B[0] = B[2] = -B[1] * 0.75; B[14] = -0.03 - q * 0.05; alcanca(B, 7, -0.22 + q * 0.14 + sin(t * 23) * 0.012 * q, 0.3, 0.03); alcanca(B, 4, -0.1 + q * 0.18, 0.47, 0.01); B[13] = 0.1; break; } // peixe na linha: b é a força com que puxa
    case 41: dois(B, -0.55, -0.1, -0.35); B[10] = -0.26; B[1] = B[3] = 0.35; B[0] = B[2] = -0.4; B[14] = -0.05; break;
    case 42: B[0] = B[2] = -1.2; B[1] = B[3] = 1.5; B[14] = -0.32; B[10] = 0.5; dois(B, -0.8 + sin(t * 2.2) * 0.04, -0.14, -0.5); B[12] = 0.2; break;
    case 43: { const a = t * 2.1 + s * 6; B[0] = B[2] = -1.72; B[1] = B[3] = 1.95; B[14] = -0.56; B[10] = 0.42; B[7] = -1.0 + sin(a) * 0.13; B[8] = 0.1 + cos(a) * 0.14; B[9] = -0.62 + sin(a + 0.6) * 0.1; B[4] = -0.95; B[5] = -0.2; B[6] = -1.25; B[12] = 0.16; B[13] = sin(t * 0.31 + s * 7) * 0.3; break; }
    case 47: { const q = sin(t * 4.6); B[0] = -1.5; B[1] = 1.72; B[2] = -0.5; B[3] = 1.9; B[14] = -0.47; B[10] = 0.44; alcanca(B, 7, -0.27 + q * 0.03, 0.5 + q * 0.06, 0.02); B[4] = -0.95; B[5] = -0.06; B[6] = -0.75; B[12] = 0.14; break; } // de cócoras, a mão no pêlo
    case 49: B[4] = -0.32; B[5] = 0.36; B[6] = -1.5; break; // o braço oferecido a quem precisa
    case 48: dois(B, 0.02, 0.17, -0.08); B[10] = 0.07; B[16] = w * 0.02; break; // um peso em cada mão
    case 38: B[7] = -0.35 + B[7] * 0.4; B[8] = -0.03; B[9] = -0.27; B[10] = 0.17; B[12] = -0.1; break;
  }
}

// ---------- Quem se deixa fotografar: o peso numa perna, uma mão na anca, no bolso ou nos óculos ----------
// w: perna que leva o peso · t: torção · c: cabeça [baixo, lado] · E e D: braço [frente, abre, cotovelo], que serve de longe · mE e mD: onde a mão assenta de perto (noSitio, em maos.js)
const ANCA = [0.38, 0.66, -1.3], SOLTO = [0.05, 0.13, -0.24], BOLSO = [0.24, 0.2, -0.78], OCULOS = [-1.35, 0.1, -2.15], FOTO = [
  { w: 1, t: 0.2, c: [-0.05, -0.28], E: ANCA, D: SOLTO, mE: 1, mD: 0 }, { w: -1, t: 0, c: [-0.12, 0.06], E: ANCA, D: ANCA, mE: 1, mD: 1 }, { w: 1, t: -0.24, c: [-0.06, 0.3], E: ANCA, D: [-2.1, 0.62, -2.1], mE: 1, mD: 3 },
  { w: -1, t: 0.12, c: [-0.07, -0.12], E: [-0.62, -0.4, -1.75], D: [-0.55, -0.36, -1.85], mE: 0, mD: 0 }, { w: -1, t: -0.28, c: [0.02, 0.5], E: BOLSO, D: SOLTO, mE: 2, mD: 0 }, { w: 1, t: 0.26, c: [0.02, -0.2], E: SOLTO, D: OCULOS, mE: 0, mD: 4 }];
// Mãos pousadas nesta pose: [sítio, peso, outro sítio, peso], a esquerda e a direita; quem as põe é noCorpo, logo a seguir
const ME = [0, 0, 0, 0], MD = [0, 0, 0, 0]; let comM = false; const pousa = (M, a, b, m) => { M[0] = a; M[1] = a ? (b ? 1 : 1 - m) : 0; M[2] = b === a ? 0 : b; M[3] = m; if (b === a) M[1] = a ? 1 : 0; comM = true; };
function retrato(k, t, s, w, B) {
  if (k === 80) { // de olho na máquina: umas vezes de pé, outras com os joelhos dobrados
    const v = sobe(sin(t * 0.55 + s * 14) * 3 - 0.9); balanca(B, w, 0.5); B[1] = 0.12 + v * 0.62; B[3] = 0.12 + v * 0.62; B[0] = B[2] = -B[1] * 0.58; B[14] = -0.005 - v * 0.075; B[10] = 0.06 + v * 0.1; B[11] = sin(t * 0.7 + s * 5) * 0.07; alcanca(B, 7, 0.15, 0.27, 0.035); alcanca(B, 4, 0.06, 0.27, -0.012); pousa(ME, 5, 5, 0); pousa(MD, 0, 0, 0); B[12] = 0.02 - v * 0.08; B[13] = 0.03; return; }
  if (k === 79) { // selfie: o telemóvel ao alto na mão direita, a outra mão na anca ou a dizer olá
    const v = sobe(sin(t * 0.8 + s * 8) * 3 - 0.8); balanca(B, w > 0 ? 1 : -1, 0.8); B[10] = 0.02; B[11] = 0.1; alcanca(B, 7, 0.16, 0.5, 0.1); B[4] = lerp(ANCA[0], -0.95, v); B[5] = lerp(ANCA[1], 0.5, v); B[6] = lerp(ANCA[2], -2.0, v); pousa(ME, 1, 0, v); pousa(MD, 0, 0, 0); B[12] = -0.08; B[13] = -0.14 + sin(t * 0.9 + s * 6) * 0.05; return; }
  if (k === 78) { const um = s < 0.4; balanca(B, w, 1.25); B[10] = -0.02; for (let j = 0; j < 3; j++) { B[4 + j] = BOLSO[j]; B[7 + j] = (um ? SOLTO : BOLSO)[j] * (j === 1 ? -1 : 1); } pousa(ME, 2, 2, 0); pousa(MD, um ? 0 : 2, um ? 0 : 2, 0); B[12] = -0.03; B[13] = sin(t * 0.38 + s * 9) * 0.5; return; }
  const n = FOTO.length, x = t / 4.6 + s * 17, i = floor(x), z = floor(s * 97), pa = k > 80, m = pa ? 0 : sobe((x - i - 0.86) / 0.14), a = pa ? FOTO[(k - 81) % n] : FOTO[(i * 5 + z) % n], c = pa ? a : FOTO[(i * 5 + 5 + z) % n], L = (p, q) => p + (q - p) * m, W = L(a.w, c.w);
  balanca(B, W, 1.35); B[15] = W * 0.034; B[16] = W * 0.055; B[10] = -0.025; B[11] = L(a.t, c.t); B[12] = L(a.c[0], c.c[0]) + sin(t * 0.9 + s * 9) * 0.02; B[13] = L(a.c[1], c.c[1]) + sin(t * 0.6 + s * 5) * 0.04; for (let j = 0; j < 3; j++) { B[4 + j] = L(a.E[j], c.E[j]); B[7 + j] = L(a.D[j], c.D[j]) * (j === 1 ? -1 : 1); } pousa(ME, a.mE, c.mE, m); pousa(MD, a.mD, c.mD, m);
}

// ---------- Passos de dança: cada um dura oito tempos e começa no tempo um ----------
function danca(k, t, s, b, B) {
  const q = ((b % 8) + 8) % 8, i = floor(q), u = q - i, a = b * PI, s1 = sin(a), s2 = sin(a * 2), g = golpe(u); B[10] = 0.1; B[11] = B[12] = B[13] = B[15] = B[16] = 0;
  switch (k) {
    case 54: { // mola: uma perna estica de lado, junta, estica a outra; fecha com dois golpes de anca
      const l = i % 4 < 2 ? -1 : 1, o = i > 3 ? 0 : i % 2 ? 1 - seco(u) : seco(u), E = l > 0 ? o : 0, D = l > 0 ? 0 : o, h = i > 3 ? g : 0, x = i % 2 ? 1 : -1; pernas(B, -0.3 - D * 0.42, 0.5 + D * 0.75 - E * 0.38, E * 0.66, -0.3 - E * 0.42, 0.5 + E * 0.75 - D * 0.38, D * 0.66); assentaB(B, i > 3 ? 0 : sin(PI * u) * 0.06); B[15] = -l * o * 0.1; B[16] = -l * o * 0.12 + x * h * 0.24; B[11] = -l * o * 0.25 - x * h * 0.2;
      B[4] = -0.95 + h * 0.3; B[5] = 0.42 - l * o * 0.75; B[6] = -0.9 + o * 0.55 - h * 0.7; B[7] = -0.95 + h * 0.3; B[8] = -0.42 - l * o * 0.75; B[9] = -0.9 + o * 0.55 - h * 0.7; B[13] = -l * o * 0.35; B[12] = s2 * 0.08; break; }
    case 55: { // troca: a perna estica, o calcanhar pousa, os braços vão com ela. Pára. Muda de lado
      const l = i % 4 < 2 ? 1 : -1, o = i % 2 ? 1 : seco(u), v = i % 2 ? 0 : sin(PI * min(1, u * 2)), E = l > 0 ? o : 1 - o, D = 1 - E; pernas(B, -0.34 - D * 0.55, 0.42 + D * 1.05 - E * 0.36, E * 0.72, -0.34 - E * 0.55, 0.42 + E * 1.05 - D * 0.36, D * 0.72); assentaB(B, v * 0.05); const z = E - D; B[15] = -z * 0.13; B[16] = -z * 0.1; B[11] = z * 0.42; B[13] = z * 0.7; B[10] = 0.12;
      B[4] = -0.55 - D * 0.75; B[5] = E * 1.25 - D * 0.5; B[6] = -0.12 - D * 0.75; B[7] = -0.55 - E * 0.75; B[8] = -D * 1.25 + E * 0.5; B[9] = -0.12 - E * 0.75; break; }
    case 56: { // quatro pernas: em equilíbrio num pé, a outra perna desenha um quatro; troca a meio
      const l = i < 4 ? 1 : -1, m = i % 4, o = m === 3 ? 1 - seco(u) : m ? 1 : seco(u), E = l > 0 ? o : 0, D = l > 0 ? 0 : o, h = abs(sin(a)) * 0.07 * o; pernas(B, -0.16 - E * 1.02 - D * 0.22, 0.3 + E * 1.65 + D * 0.34, E * 0.62, -0.16 - D * 1.02 - E * 0.22, 0.3 + D * 1.65 + E * 0.34, D * 0.62); assentaB(B, h); B[15] = -l * o * 0.09; B[16] = l * o * 0.09; B[11] = l * o * 0.2 + s1 * 0.12; B[4] = -0.5 - s2 * 0.12; B[5] = 1.0 + s1 * 0.2; B[6] = -0.95; B[7] = -0.5 + s2 * 0.12; B[8] = -1.0 + s1 * 0.2; B[9] = -0.95; B[13] = -l * 0.25; B[12] = 0.1 + s2 * 0.06; break; }
    case 57: { // montra: tronco e braços de boneco de loja, pernas a correr
      const f = sin(a * 2), e = floor(b / 2) % 4; pernas(B, -0.32 - max(0, f) * 0.62, 0.55 + max(0, f) * 0.95, 0.12, -0.32 - max(0, -f) * 0.62, 0.55 + max(0, -f) * 0.95, 0.12); assentaB(B); B[10] = 0; B[15] = f * 0.03; const v = [[-1.5, 0.05, -1.5, -0.25, -0.35, -0.1], [-0.25, 0.4, -0.1, -1.5, -0.05, -1.5], [-0.9, 0.75, -1.55, -0.9, -0.75, -1.55], [-0.1, 0.9, -1.5, -2.5, -0.2, -0.9]][e]; for (let j = 0; j < 6; j++) B[4 + j] = v[j]; B[13] = [0.75, -0.75, 0, 0.5][e]; B[11] = [0.2, -0.2, 0, -0.25][e]; break; }
    case 58: { // passo de patrão: joelho alto, anca para o lado dele, queixo levantado
      const E = max(0, s1), D = max(0, -s1); pernas(B, -0.12 - E * 1.15, 0.22 + E * 1.3, E * 0.16, -0.12 - D * 1.15, 0.22 + D * 1.3, D * 0.16); assentaB(B); B[15] = s1 * 0.06; B[16] = s1 * 0.2; B[11] = -s1 * 0.32; B[10] = -0.05; B[12] = -0.16; B[13] = s1 * 0.15; B[4] = -0.2 + s1 * 0.62; B[5] = 0.34; B[6] = -0.75; B[7] = -0.2 - s1 * 0.62; B[8] = -0.34; B[9] = -0.75; break; }
    case 59: { // ginásio: toca o pé, pausa, toca, pausa, três passos rápidos; braços em roda à altura da barriga
      const m = i % 4, r = m < 2 ? 0 : 1, o = r ? 0 : golpe(abs(u - 0.18)), f = sin(a * 2) * r, l = m % 2 ? -1 : 1, E = l > 0 ? o : 0, D = l > 0 ? 0 : o; pernas(B, -0.55 - E * 0.35 - max(0, f) * 0.45, 0.95 - E * 0.4 + max(0, f) * 0.5, 0.24 + E * 0.25, -0.55 - D * 0.35 - max(0, -f) * 0.45, 0.95 - D * 0.4 + max(0, -f) * 0.5, 0.24 + D * 0.25); assentaB(B); B[15] = f * 0.05; B[16] = f * 0.08; B[11] = f * 0.14 + (E - D) * 0.12; dois(B, -0.72 - g * 0.12, 0.5, -1.3); B[10] = 0.04; B[12] = g * 0.14; break; }
    case 60: { // acelera a mota: punhos no guiador a subir e a descer, um pé cruza por cima do outro aos saltinhos
      const v = 0.5 + 0.5 * sin(a * 4), c = i % 2, o = seco(u), x = c ? 1 - o : o, l = i % 4 < 2 ? 1 : -1; pernas(B, -0.42 - (l < 0 ? x * 0.2 : 0), 0.72, l > 0 ? -x * 0.2 : 0.12, -0.42 - (l > 0 ? x * 0.2 : 0), 0.72, l < 0 ? -x * 0.2 : 0.12); assentaB(B, sin(PI * u) * 0.08); B[15] = l * x * 0.05; B[16] = l * x * 0.1; B[10] = 0.22; dois(B, -1.02 + v * 0.16, 0.34, -0.72 - v * 0.3); B[11] = l * (x - 0.5) * 0.3; B[12] = -0.06 + g * 0.1; B[13] = l * 0.22; break; }
    case 61: { // fecha a torneira: a mão roda, o corpo desce a apertar e sobe de repente
      const m = q % 4 / 4, d = m < 0.8 ? m / 0.8 : 1 - seco((m - 0.8) * 1.6), j = -0.3 - d * 0.62, c = 0.45 + d * 1.15, l = q < 4 ? 1 : -1, r = b * PI * 2; pernas(B, j, c, 0.2, j, c, 0.2); assentaB(B); B[11] = l * (0.15 + d * 0.25) + sin(r) * 0.05; B[16] = sin(a) * 0.1; B[10] = 0.2 + d * 0.12; B[12] = 0.12; const L = [-1.12 + sin(r) * 0.12, 0.04 + cos(r) * 0.12, -0.5 + d * 0.15], M = [0.35, 0.55, -1.35]; if (l > 0) { B[7] = L[0]; B[8] = L[1]; B[9] = L[2]; B[4] = M[0]; B[5] = M[1]; B[6] = M[2]; } else { B[4] = L[0]; B[5] = -L[1]; B[6] = L[2]; B[7] = M[0]; B[8] = -M[1]; B[9] = M[2]; } break; }
    case 62: { // conta o troco: dedos no maço à frente do peito, meia-volta de tronco, e outra
      const l = i % 4 < 2 ? 1 : -1, o = i % 2 ? 1 : seco(u), z = l * (o * 2 - 1); pernas(B, -0.4 - max(0, s1) * 0.4, 0.7 + max(0, s1) * 0.55, 0.14, -0.4 - max(0, -s1) * 0.4, 0.7 + max(0, -s1) * 0.55, 0.14); assentaB(B); B[11] = z * 0.62; B[13] = -z * 0.42; B[15] = s1 * 0.05; B[16] = s1 * 0.13; B[12] = 0.22; B[4] = -0.95; B[5] = -0.22; B[6] = -1.4; B[7] = -0.95 + sin(a * 4) * 0.07; B[8] = 0.24; B[9] = -1.35 - sin(a * 4) * 0.12; break; }
    case 63: { // sacode o pó: uma mão limpa o ombro do outro lado, duas vezes, e troca
      const l = i % 4 < 2 ? 1 : -1, x = 0.5 + 0.5 * sin(a * 4); pernas(B, -0.42 - max(0, s1) * 0.25, 0.75 + max(0, s1) * 0.35, 0.2, -0.42 - max(0, -s1) * 0.25, 0.75 + max(0, -s1) * 0.35, 0.2); assentaB(B); B[15] = s1 * 0.07; B[16] = s1 * 0.15; B[11] = -l * 0.22; B[13] = l * 0.5; B[12] = 0.1; const A = [-1.35 + x * 0.1, 0.62, -2.0 + x * 0.35], C = [-0.15, 0.28, -0.45 - x * 0.1]; if (l > 0) { B[7] = A[0]; B[8] = A[1]; B[9] = A[2]; B[4] = C[0]; B[5] = C[1]; B[6] = C[2]; } else { B[4] = A[0]; B[5] = -A[1]; B[6] = A[2]; B[7] = C[0]; B[8] = -C[1]; B[9] = C[2]; } break; }
    case 64: { // afro house: passo de lado com o peso em baixo, ombros a rolar, braços cruzados à frente
      const l = i % 4 < 2 ? 1 : -1, o = i % 2 ? 1 - seco(u) * 0.75 : seco(u), E = l > 0 ? o : 0, D = l > 0 ? 0 : o, r = sin(a * 2 + 0.6), x = s1; pernas(B, -0.5 - D * 0.18, 0.86 + D * 0.24 - E * 0.4, 0.1 + E * 0.42, -0.5 - E * 0.18, 0.86 + E * 0.24 - D * 0.4, 0.1 + D * 0.42); assentaB(B, max(0, s2) * 0.02); B[15] = (E - D) * 0.08; B[16] = -(E - D) * 0.13; B[11] = x * 0.34; B[10] = 0.2 + r * 0.09; B[4] = -0.62 + x * 0.6; B[5] = 0.34 - max(0, -x) * 0.7; B[6] = -1.05 - r * 0.22; B[7] = -0.62 - x * 0.6; B[8] = -0.34 + max(0, x) * 0.7; B[9] = -1.05 + r * 0.22; B[12] = 0.06 + r * 0.1; B[13] = x * 0.2; break; }
    case 65: case 66: { // semba a par: passada mais larga e mais viva do que a kizomba, com paragem seca no fim
      const v = q > 6.4 ? floor(b / 8) * 8 + 6.4 : b, P0 = k === 65 ? 39 : 40; pose(P0, t, s, v * 2, B); B[15] *= 1.7; B[16] *= 1.35; B[14] -= 0.02; if (q > 6.4) { B[10] = k === 65 ? 0.2 : -0.22; B[12] = k === 65 ? 0.12 : -0.18; } break; }
    case 67: { // pára tudo: uma perna esticada, uma mão no joelho, a outra no céu, e nem um cabelo a mexer
      const l = s < 0.5 ? 1 : -1; pernas(B, l > 0 ? -0.2 : -1.15, l > 0 ? 0.08 : 2.0, l > 0 ? 0.86 : 0.25, l > 0 ? -1.15 : -0.2, l > 0 ? 2.0 : 0.08, l > 0 ? 0.25 : 0.86); assentaB(B); B[15] = -l * 0.12; B[11] = l * 0.3; B[13] = l * 0.55; B[12] = -0.22; B[10] = 0.12; const A = [-2.75, 0.35, -0.12], C = [-0.55, 0.3, -0.75]; if (l > 0) { B[4] = A[0]; B[5] = A[1]; B[6] = A[2]; B[7] = C[0]; B[8] = -C[1]; B[9] = C[2]; } else { B[7] = A[0]; B[8] = -A[1]; B[9] = A[2]; B[4] = C[0]; B[5] = C[1]; B[6] = C[2]; } break; }
    case 68: { // pescoço curto: ombros nas orelhas, pulsos moles, queixo no ar e passinhos
      const f = sin(a * 2), E = max(0, f), D = max(0, -f); pernas(B, -0.36 - E * 0.22, 0.62 + E * 0.4, 0.08, -0.36 - D * 0.22, 0.62 + D * 0.4, 0.08); assentaB(B, abs(f) * 0.015); B[10] = -0.02 + s1 * 0.09; B[12] = -0.24 + g * 0.1; B[13] = sin(a * 0.5) * 0.45; B[15] = f * 0.03; B[16] = s1 * 0.09; B[4] = 0.12; B[5] = 0.95 + g * 0.1; B[6] = -1.15 - g * 0.15; B[7] = 0.12; B[8] = -0.95 - g * 0.1; B[9] = -1.15 - g * 0.15; break; }
    case 73: { // ombros: quem está na pista sem dar tudo, peso de um pé para o outro
      const v = 0.6 + s * 0.6; pernas(B, -0.12 - max(0, s1) * 0.22 * v, 0.24 + max(0, s1) * 0.4 * v, 0.07, -0.12 - max(0, -s1) * 0.22 * v, 0.24 + max(0, -s1) * 0.4 * v, 0.07); assentaB(B); B[15] = s1 * 0.045 * v; B[16] = s1 * 0.1 * v; B[11] = -s1 * 0.2 * v; B[10] = 0.05; B[4] = -0.45 + s1 * 0.16; B[5] = 0.2; B[6] = -1.2 + s2 * 0.12; B[7] = -0.45 - s1 * 0.16; B[8] = -0.2; B[9] = -1.2 - s2 * 0.12; B[12] = 0.04 + s2 * 0.06; B[13] = sin(b * 0.4 + s * 9) * 0.35; break; }
    case 74: { // mão no ar: um braço a marcar o tempo, o outro solto
      const l = s < 0.5 ? 1 : -1; pernas(B, -0.22 - max(0, s1) * 0.25, 0.44 + max(0, s1) * 0.42, 0.12, -0.22 - max(0, -s1) * 0.25, 0.44 + max(0, -s1) * 0.42, 0.12); assentaB(B, g * 0.02); B[15] = s1 * 0.05; B[16] = s1 * 0.12; B[11] = l * 0.12 - s1 * 0.12; B[12] = -0.08 + s2 * 0.07; const A = [-2.55 + g * 0.32, 0.18, -0.35 - g * 0.3], C = [-0.35 + s1 * 0.2, 0.26, -0.9]; if (l > 0) { B[7] = A[0]; B[8] = -A[1]; B[9] = A[2]; B[4] = C[0]; B[5] = C[1]; B[6] = C[2]; } else { B[4] = A[0]; B[5] = A[1]; B[6] = A[2]; B[7] = C[0]; B[8] = -C[1]; B[9] = C[2]; } break; }
    case 69: { const v = sobe(sin(t * 0.9 + s * 17) * 3 - 1.5), w = sin(t * 0.6 + s * 20); balanca(B, w, 0.8); B[14] = 0; B[10] = 0.02 - v * 0.05; B[7] = lerp(-0.5, -1.28, v); B[8] = lerp(-0.08, 0.3, v); B[9] = lerp(-1.3, -2.12, v); B[4] = -0.1; B[5] = 0.14; B[6] = -0.35; B[12] = -v * 0.24; B[13] = sin(t * 0.45 + s * 5) * 0.4 * (1 - v); break; }
    case 76: { // ao fogão, de pé: mexe a panela com uma mão, a outra na tampa, e olha para quem está à espera
      const a = t * 2.3 + s * 6, v = sobe(sin(t * 0.42 + s * 11) * 3 - 1.4); balanca(B, sin(t * 0.7 + s * 9), 0.7); B[10] = 0.17 - v * 0.09; B[7] = -0.98 + sin(a) * 0.12; B[8] = 0.12 + cos(a) * 0.13; B[9] = -0.72 + sin(a + 0.6) * 0.1; B[4] = -0.62; B[5] = -0.02; B[6] = -0.98; B[12] = 0.34 - v * 0.34; B[13] = v * sin(t * 0.3 + s * 7) * 0.5; break; }
    case 75: { // ao balcão: limpa um copo, levanta a cabeça de vez em quando e vai no balanço da música
      const a = t * 4.4 + s * 6, v = sobe(sin(t * 0.55 + s * 13) * 3 - 1.2), w = sin(t * 1.5 + s * 9); balanca(B, w * 0.5, 0.5); B[10] = 0.12 - v * 0.08; B[4] = -0.86; B[5] = -0.34; B[6] = -1.5; B[7] = -0.94 + sin(a) * 0.07; B[8] = 0.34 + cos(a) * 0.09; B[9] = -1.42 + sin(a + 0.7) * 0.12; B[12] = 0.36 - v * 0.38; B[13] = v * sin(t * 0.4 + s * 5) * 0.6; break; }
    case 70: { // DJ: uma mão no disco, a outra nos botões ou no auscultador; a cabeça não falha um tempo
      const v = sobe(sin(b * 0.2 + s * 9) * 4 - 2.4), e = sobe(sin(b * 0.13 + s * 5) * 5 - 3.4); B[0] = B[2] = -0.1; B[1] = B[3] = 0.2 + g * 0.12; assentaB(B); B[15] = s1 * 0.03; B[16] = s1 * 0.05; B[10] = 0.16; alcanca(B, 7, -0.26, 0.4 + sin(a * 2) * 0.02, 0.18); alcanca(B, 4, -0.26, 0.38, 0.2 + sin(b * 0.7) * 0.07); if (v > 0.01) { B[4] = lerp(B[4], -1.0, v); B[5] = lerp(B[5], 0.55, v); B[6] = lerp(B[6], -2.35, v); } if (e > 0.01) { B[7] = lerp(B[7], -2.7 + g * 0.35, e); B[8] = lerp(B[8], -0.12, e); B[9] = lerp(B[9], -0.3, e); } B[12] = 0.2 + g * 0.2 - e * 0.25; B[13] = v * 0.25 + sin(b * 0.1) * 0.2; break; }
    case 71: { const w = sin(t * 0.4 + s * 20); abE = abD = 0.12; B[0] = B[2] = 0; B[1] = B[3] = 0.04; B[14] = -0.012; B[10] = -0.03; B[15] = w * 0.012; alcanca(B, 4, -0.52, 0.16, -0.02); alcanca(B, 7, -0.5, 0.19, -0.01); B[13] = sin(t * 0.35 + s * 9) * 0.6; break; }
    case 72: { const w = sin(t * 0.6 + s * 20), v = 0.5 + 0.5 * sin(t * 2.2 + s * 4); balanca(B, w, 0.6); B[14] = 0; B[7] = -2.0 - v * 0.16; B[8] = -0.1; B[9] = -0.55; B[4] = -0.1; B[5] = 0.16; B[6] = -0.4; B[12] = -0.12; break; }
  }
}

// ---------- Esqueleto verdadeiro: aplica-se depois de Body.pose, com peso w ----------
const A = new Float32Array(N), P = new Float32Array(N), L = [11, 12, 14, 15], PERNAS = [0, 1, 2, 3, 14, 15, 16], solta = (a, p) => { for (const i of PERNAS) p[i] = a[i]; }; // quem anda não larga o passo
export function noCorpo(c, k, w, t, s, b = t * 2.3) {
  if (w < 0.004 || !k || c.rag) return; const o = c.bones, r = i => o[i].rotation; A.fill(0); for (let i = 0; i < 4; i++) A[i] = r(L[i]).x; A[4] = r(5).x; A[5] = r(5).z; A[6] = r(6).x; A[7] = r(8).x; A[8] = r(8).z; A[9] = r(9).x; A[12] = r(4).x; A[13] = r(4).y; P.set(A); pose(k, t, s, b, P); if (c.a.amp > 0.15 || c.a.sit > 0.5) solta(A, P);
  const m = i => A[i] + (P[i] - A[i]) * w; if (P[0] !== A[0] || P[1] !== A[1] || P[2] !== A[2] || P[3] !== A[3]) { for (let i = 0; i < 4; i++) r(L[i]).x = m(i); r(13).x = -r(11).x * 0.35 - r(12).x * 0.3; r(16).x = -r(14).x * 0.35 - r(15).x * 0.3; if (k === 18) r(16).x = lerp(r(16).x, -0.5, w); else if (k === 8) r(13).x = r(16).x = lerp(r(13).x, -0.45, w); else if (k === 51) r(13).x = r(16).x = lerp(r(13).x, 1.05, w); else if (k === 12 && s >= 0.5) r(13).x = r(16).x = lerp(r(13).x, 0.63, w); if (abE) r(11).z += abE * w; if (abD) r(14).z -= abD * w; }
  o[5].rotation.set(m(4), 0, m(5)); r(6).x = m(6); o[8].rotation.set(m(7), 0, m(8)); r(9).x = m(9); r(1).x += P[10] * 0.55 * w; r(2).x += P[10] * 0.45 * w; r(1).y += P[11] * 0.4 * w; r(2).y += P[11] * 0.6 * w; r(4).x = m(12); r(4).y = m(13); o[0].position.y += P[14] * w; o[0].position.x += P[15] * w; r(0).z += P[16] * w;
  if (comM) { comM = false; for (const [M, l] of [[ME, 'E'], [MD, 'D']]) { if (M[0]) noSitio(c, l, M[0], w * M[1]); if (M[2]) noSitio(c, l, M[2], w * M[3]); } }
}
// ---------- Figura distante: escreve os 17 canais em v a partir de q ----------
export function naFigura(v, q, ph, m, r, k, w, t, s, b, cesto) {
  anda(ph, m, r, A); if (cesto) { A[7] = -2.62; A[8] = -0.42; A[9] = -0.62; } if (k && w > 0.004) { P.set(A); if (m < 0.05) for (let i = 10; i < N; i++) P[i] = 0; pose(k, t, s, b, P); if (m > 0.15) solta(A, P); for (let i = 0; i < N; i++) v[q + i] = A[i] + (P[i] - A[i]) * w; } else { if (m < 0.1) A[13] = sin(t * 0.37 + s * 9) * 0.22; v.set(A, q); }
}
