// O casamento na praia: o arco com flores virado ao mar, a passadeira, as cadeiras, e do lado sul a mesa do bolo, o DJ e a
// pista com luzinhas. Monta-se quando a missão precisa e some-se no fim. Contas do sítio: x para norte, z para terra; o mar fica
// em -z. A areia aqui é plana e não há nada construído à volta.
import * as THREE from 'three';
import { Montagem } from '../civica/palco.js';
import { cadeira, coluna, garrafa, gambiarra, mesaR } from '../gente/moveis.js';
import { col, shade } from '../geo.js';
const { sin, cos, PI, random } = Math;
export const PRAIA = { x: -670, z: 246, yaw: PI / 2 }, ALTAR = [0, -5.1], ENTRADA = [0, 10.5], PISTA = [-10.5, 0.4], BOLO = [-6.6, -4.6], DJ = [-12.6, -4.9], RAMO = [-3.6, 6.2];
// Um ponto da praia: para a esquerda de quem olha a terra (x) e para dentro (z)
export const la = (x, z) => ({ x: PRAIA.x + z, z: PRAIA.z - x });
export const LUGARES = []; for (let r = 0; r < 4; r++) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) LUGARES.push([s * (1.62 + k * 0.66), -1.7 + r * 1.12]);
const BR = '#f4f0e6', OU = '#c99a3a', FLO = ['#f4f0e6', '#c8391f', '#f0c84a', '#f4f0e6', '#d4567e', '#f4f0e6'], VERDE = '#3f7a3a';

// Um ramo de flores à volta de um ponto: folhas por baixo, flores por cima
function flores(a, x, y, z, r, n, semente = 0) { for (let k = 0; k < n; k++) { const q = k * 2.4 + semente, u = Math.sqrt((k + 0.5) / n) * r, h = (1 - (u / r) ** 2) * r * 0.55, px = x + sin(q) * u, pz = z + cos(q) * u; if (k % 3 === 0) a.sphere(px * 0.6 + x * 0.4, y - r * 0.22, pz * 0.6 + z * 0.4, r * 0.42, r * 0.26, r * 0.42, col(VERDE), null, 6, 4); const c = FLO[(k + semente) % FLO.length | 0], R = 0.055 + (k % 4) * 0.012; a.sphere(px, y + h, pz, R, R * 0.75, R, col(c), null, 7, 5); } }
export const ramo = g => { for (let k = 0; k < 5; k++) g.tube([[(k - 2) * 0.012, -0.16, 0], [(k - 2) * 0.03, 0, 0]], 0.008, 4, col(VERDE)); flores(g, 0, 0.03, 0, 0.13, 13, 1); };

export class Sitio {
  constructor(m) { this.m = m; this.g = m.g; const g = m.g, y = this.y = m.chao(PRAIA.x, PRAIA.z), A = this.A = new Montagem(g, PRAIA.x, y, PRAIA.z, PRAIA.yaw); g.traffic.desocupa(PRAIA.x, PRAIA.z, 26); this.festa = new Montagem(g, PRAIA.x, y, PRAIA.z, PRAIA.yaw); this.cerimonia(A); A.acaba().mostra(true); this.mesas(this.festa); this.festa.acaba().mostra(true); m.noFim(() => { A.tira(); this.festa.tira(); }); }
  // Altura do chão num ponto do sítio, contada a partir do meio: a areia desce uns centímetros para o lado da estrada
  h(x, z) { const q = la(x, z); return this.m.chao(q.x, q.z) - this.y; }
  cerimonia(A) {
    const a = A.a, tab = '#a67c4a';
    // Estrado baixo no altar e passadeira de pano com barra de samakaka
    for (let k = 0; k < 13; k++) A.caixa(0, 0, -6.9 + k * 0.22, 5.2, 0.07, 0.205, shade(tab, 0.9 + (k * 7 % 5) * 0.05)); A.solido(0, 0, -5.58, 5.2, 0.07, 2.9);
    for (let z = -4.1; z < 9.4; z += 0.9) { const h = this.h(0, z + 0.45); a.box(-0.72, h, z, 0.72, h + 0.03, z + 0.905, col('#efe8d8'), null, true); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) a.box(s * 0.66 - 0.05, h + 0.03, z + k * 0.225 + 0.02, s * 0.66 + 0.05, h + 0.034, z + k * 0.225 + 0.19, col(['#c8391f', '#17181c', '#f0c84a', '#17181c'][k]), null, true); }
    // Arco de madeira com panos caídos e flores em cima
    for (const s of [-1, 1]) for (const z of [-6.55, -5.95]) A.tubo([[s * 1.75, 0, z], [s * 1.75, 2.62, z]], 0.05, tab); for (const z of [-6.55, -5.95]) A.tubo([[-1.95, 2.6, z], [1.95, 2.6, z]], 0.045, tab); for (const s of [-1.75, 0, 1.75]) A.tubo([[s, 2.62, -6.7], [s, 2.62, -5.8]], 0.035, tab);
    for (const s of [-1, 1]) { const P = []; for (let k = 0; k <= 8; k++) { const t = k / 8; P.push([s * (1.75 * (1 - t) + 0.02), 2.6 - sin(t * PI) * 0.34 * (1 - t * 0.3), -5.93]); } A.tubo(P, 0.055, BR, 5); for (let k = 0; k < 4; k++) A.tubo([[s * (1.68 + k * 0.05), 2.55, -5.93], [s * (1.62 + k * 0.07), 1.3, -5.9 - (k % 2) * 0.05], [s * (1.7 + k * 0.05), 0.14, -5.92]], 0.045, shade(BR, 0.94 + (k % 2) * 0.06), 5); }
    for (const [x, r, n] of [[-1.75, 0.3, 20], [-0.95, 0.22, 13], [0, 0.34, 24], [0.95, 0.22, 13], [1.75, 0.3, 20]]) flores(a, x, 2.68, -6.05, r, n, Math.round(x * 3 + 7)); for (const s of [-1, 1]) flores(a, s * 1.78, 0.42, -5.72, 0.26, 16, s + 3);
    // Cadeiras em quatro filas, com laço nas da coxia
    LUGARES.forEach(([x, z], i) => { const h = this.h(x, z), k = a.m; a.m = new THREE.Matrix4().makeTranslation(0, h, 0); cadeira(a, x, z, PI, BR); if (i % 3 === 0) { const s = Math.sign(x), X = x - s * 0.24; a.sphere(X, 0.76, z + 0.2, 0.05, 0.05, 0.05, col('#c8391f'), null, 6, 5); a.tube([[X, 0.76, z + 0.2], [X - s * 0.03, 0.42, z + 0.24]], 0.016, 4, col('#c8391f')); } a.m = k; });
    for (let r = 0; r < 4; r++) for (const s of [-1, 1]) A.solido(s * 2.28, this.h(s * 2.28, -1.7 + r * 1.12), -1.7 + r * 1.12, 1.86, 0.5, 0.42);
    // Lanternas ao longo da passadeira
    for (let z = -3; z < 9; z += 2.2) for (const s of [-1, 1]) { const h = this.h(s, z), X = s * (z > 3 ? 1.05 : 0.98); if (z < 2.6) continue; a.tube([[X, h, z], [X, h + 0.75, z]], 0.018, 5, col('#2c2620')); A.caixa(X, h + 0.75, z, 0.13, 0.19, 0.13, '#ffd79a', { neon: 1.5 }); a.box(X - 0.08, h + 0.94, z - 0.08, X + 0.08, h + 0.965, z + 0.08, col('#2c2620'), null, true); }
  }
  mesas(A) {
    const a = A.a, [px, pz] = PISTA, H = this.h(px, pz);
    // Pista de tábuas, baixa, com postes e gambiarras
    for (let k = 0; k < 22; k++) A.caixa(px, H - 0.02, pz - 3.05 + k * 0.29, 6.3, 0.075, 0.275, shade('#8a6238', 0.88 + (k * 5 % 7) * 0.04)); A.solido(px, H - 0.02, pz, 6.3, 0.075, 6.4);
    const P = [[px - 3.6, pz - 3.7], [px + 3.6, pz - 3.7], [px + 3.6, pz + 3.7], [px - 3.6, pz + 3.7]]; for (const [x, z] of P) { A.tubo([[x, this.h(x, z), z], [x, H + 3.3, z]], 0.045, '#6b4a30'); A.solido(x, H, z, 0.1, 2.4, 0.1); } const L = P.map(([x, z]) => [x, H + 3.25, z]); gambiarra(a, A.n, [...L, L[0]]); gambiarra(a, A.n, [L[0], [px, H + 3.05, pz], L[2]]); gambiarra(a, A.n, [L[1], [px, H + 3.05, pz], L[3]]);
    // Mesa do bolo: três andares, com a barra de samakaka em cada um
    const [bx, bz] = BOLO, h = this.h(bx, bz); a.m = new THREE.Matrix4().makeTranslation(bx, h, bz); mesaR(a, 0, 0, 0.62, 0.76, BR, '#6b4a30'); a.lathe(0, 0, [[0.62, 0.76], [0.66, 0.5], [0.64, 0.3]], 20, col(BR)); let y = 0.765; for (const [r, e] of [[0.33, 0.2], [0.235, 0.18], [0.145, 0.16]]) { a.lathe(0, 0, [[0.001, y], [r, y], [r, y + e - 0.02], [r - 0.02, y + e], [0.001, y + e]], 22, col('#fbf6ea')); for (let k = 0; k < 24; k++) { const q = k / 24 * 6.283; a.sphere(sin(q) * r, y + 0.03, cos(q) * r, 0.018, 0.018, 0.018, col(['#c8391f', '#17181c', '#f0c84a'][k % 3]), null, 5, 4); } y += e; } flores(a, 0, y + 0.02, 0, 0.1, 9, 2); for (const [x, z, c] of [[0.42, 0.22, '#c4511a'], [0.46, -0.16, '#2f8f4a'], [-0.44, 0.2, '#c4511a']]) garrafa(a, x, z, 0.765, c); a.m = null; A.solido(bx, h, bz, 1.1, 0.78, 1.1);
    // Bancada do DJ com colunas
    const [dx, dz] = DJ, d = this.h(dx, dz); A.caixa(dx, d, dz + 0.55, 1.7, 0.92, 0.5, '#23262b', { solido: true }); A.caixa(dx, d + 0.92, dz + 0.55, 1.2, 0.07, 0.4, '#101215'); for (const s of [-0.3, 0.3]) a.lathe(dx + s, dz + 0.55, [[0.001, d + 1.0], [0.15, d + 1.0], [0.15, d + 0.985]], 18, col('#3a3f46')); A.caixa(dx, d + 0.3, dz + 0.81, 1.5, 0.1, 0.02, '#ffb648', { neon: 1.4 }); a.m = new THREE.Matrix4().makeTranslation(0, d, 0); for (const s of [-1.55, 1.55]) coluna(a, dx + s, dz + 0.5, 0, 1.15); a.m = null; for (const s of [-1.55, 1.55]) A.solido(dx + s, d, dz + 0.5, 0.56, 1.2, 0.45);
    // Mesas altas para os convidados, fora da pista
    for (const [x, z] of [[px - 4.6, pz + 1.6], [px - 4.4, pz - 1.6], [px + 0.6, pz + 5], [px - 2.4, pz + 5.1]]) { const e = this.h(x, z); a.m = new THREE.Matrix4().makeTranslation(x, e, z); mesaR(a, 0, 0, 0.36, 1.04, BR, '#6b4a30'); flores(a, 0, 1.08, 0, 0.09, 8, 4); garrafa(a, 0.2, 0.1, 1.04, '#c4511a'); garrafa(a, -0.18, 0.14, 1.04, '#2f8f4a'); a.m = null; A.solido(x, e, z, 0.5, 1.05, 0.5); }
  }
}

// Fitas e latas no carro dos noivos: fita em V no capô, laço à frente, e latas penduradas atrás que se ouvem a andar
export function enfeita(m, v) {
  const g = m.g, M = new Montagem(g, 0, 0, 0), a = M.a, S = v.S, W = S.W / 2, f = S.L / 2, D = S.deck || [], topo = z => { for (let i = 1; i < D.length; i++) if (z <= D[i][0]) { const [z0, y0] = D[i - 1], [z1, y1] = D[i]; return y0 + (y1 - y0) * (z - z0) / (z1 - z0); } return D.at(-1)?.[1] ?? 0.85; }, V = '#c8391f';
  for (const s of [-1, 1]) { const P = []; for (let k = 0; k <= 6; k++) { const t = k / 6, z = f - 0.12 - t * 1.25; P.push([s * (0.04 + t * (W - 0.24)), topo(z) + 0.035, z]); } M.tubo(P, 0.026, V, 5); a.sphere(s * 0.12, topo(f - 0.1) + 0.05, f - 0.06, 0.12, 0.075, 0.06, col(V), null, 8, 6); M.tubo([[s * 0.03, topo(f) + 0.02, f - 0.02], [s * 0.1, topo(f) - 0.24, f + 0.03]], 0.02, V, 4); }
  for (let k = 0; k < 5; k++) { const x = (k - 2) * 0.24, z = -f - 0.45 - (k * 3 % 4) * 0.16; M.tubo([[x * 0.6, 0.42, -f], [x, 0.2, z + 0.2], [x, 0.1, z]], 0.006, '#d8d2c2', 3); a.lathe(x, z, [[0.001, 0.04], [0.045, 0.04], [0.045, 0.15], [0.001, 0.15]], 9, col(['#c0c4c8', '#c8391f', '#c0c4c8', '#2f8f4a', '#d9a522'][k])); }
  M.acaba(); M.grupo.removeFromParent(); v.mesh.add(M.grupo); M.grupo.position.set(0, 0, 0); let t = 0; const som = dt => { if (v.removed || m.fim) return true; if ((t -= dt || 0) < 0 && v.speed > 1.5) { t = 0.1 + random() * 0.26 / Math.min(2, v.speed / 6); g.audio.burst?.(0.03, 3600 + random() * 1800, 2400, 0.035 * Math.min(1, v.speed / 10), 'bandpass', 5); } return false; }; m.junto(m.espera(som)); m.noFim(() => { M.grupo.removeFromParent(); for (const o of M.lixo) o.dispose?.(); }); return M.grupo;
}
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
