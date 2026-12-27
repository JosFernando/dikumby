// Duas cenas de rua para quem sai com alguém: a banca de flores, livros e panos, e a mesa para dois à beira da água ou à porta
// das casas da Baixa. As medidas são as de oficios.js: metros a partir do pé da parede, +z para a rua.
import * as M from './moveis.js';
import { POSE } from './poses.js';
import { traje } from './multidao.js';
import { beira, noite } from './moda.js';
import { BANCA, PRENDAS } from './amores_gente.js';
import { col } from '../geo.js';
import { sitio } from '../city.js';
import { SEA } from '../materials.js';
import { fmtKz, rng } from '../util.js';
const { PI, sin, cos, atan2, hypot, min } = Math, CAD = 0.395, entre = (h, a, b) => (a < b ? h >= a && h < b : h >= a || h < b);
// Os dois lugares da mesa: [x, z, para onde se olha]
export const DOIS = [[-0.72, 1.3, PI / 2], [0.72, 1.3, -PI / 2]];
const SERVE = [traje('p2', '#f0efe8', '#2b2f36'), 'func3'];
// À volta de cada sítio, a parede mais perto onde caiba
const paredes = (C, R, tipo, W, D, L, r, nao) => { const c = C.g.city; for (const k of L) { const s = sitio(k); if (!s) continue; const F = c.fachadas.filter(f => !f.usada && f.larg > W + 1 && f.kind !== 'mausoleu' && hypot(f.x - s.x, f.z - s.z) < r).sort((a, b) => hypot(a.x - s.x, a.z - s.z) - hypot(b.x - s.x, b.z - s.z)).slice(0, 26); for (const f of F) { if (nao && c.sagrado?.(f.x, f.z, 10)) continue; const u = R.range(-1, 1) * min(f.larg / 2 - W / 2 - 0.4, 6), x = f.x + f.nz * u, z = f.z - f.nx * u, yaw = atan2(f.nx, f.nz); if (C.cabe(x, f.y, z, yaw, W, D) && C.poe(tipo, x, f.y, z, yaw, { f })) break; } } };
const ramo = (g, x, z, y, cor, R) => { for (let k = 0; k < 9; k++) { const a = k * 2.4, d = 0.03 + (k % 4) * 0.028, X = x + sin(a) * d, Z = z + cos(a) * d, h = y + 0.2 + (k % 3) * 0.045; g.tube([[x, y, z], [X, h, Z]], 0.005, 3, col('#3f6b34')); g.sphere(X, h + 0.02, Z, 0.034, 0.028, 0.034, col(cor[k % cor.length]), null, 6, 4); } };

export const MAIS = {
  flores: {
    h: [7, 21], tam: [2.7, 1.95], sol: [[-0.7, 0.62, 0.7, 1.16, 0.74], [-1.2, 1.2, 1.2, 1.62, 0.4]], sombra: true, variantes: 2, cacos: ['#c8391f', '#3f6b34', '#e9d9b0'],
    malha(g, R, v) {
      M.sombrinha(g, 0, 0.62, 2.2, 1.3, v ? ['#f4ead2', '#b8456a'] : ['#2f7f86', '#f3f1e8'], true); M.mesa(g, 0, 0.88, 1.36, 0.52, 0.72, '#8a6238'); g.box(-0.7, 0.16, 1.13, 0.7, 0.72, 1.14, col(v ? '#b8456a' : '#2f7f86'), null, true); for (let k = 0; k < 9; k++) { const x = -0.6 + k * 0.15; g.cbox(x, 0.44, 1.142, 0.05, 0.05, 0.004, col(k % 2 ? '#f4ead2' : '#d9a522')); }
      /* livros em pilha e panos dobrados */ const L = ['#8c2f24', '#23558f', '#d9a441', '#3f6b34', '#efe6d0', '#5a3b2a']; for (let p = 0; p < 2; p++) for (let k = 0; k < 4 - p; k++) g.cbox(-0.5 + p * 0.23, 0.745 + k * 0.034, 0.9 + (k % 2) * 0.012, 0.17, 0.032, 0.235, col(L[(k + p * 3) % 6])); const P = [['#c8391f', '#16110e'], ['#d9a522', '#23558f'], ['#efe6d0', '#8c2f24'], ['#16110e', '#d9a522']]; for (let k = 0; k < 4; k++) { const [a, b] = P[(k + v) % 4]; g.cbox(0.28, 0.75 + k * 0.042, 0.88, 0.4, 0.04, 0.32, col(a)); for (let j = 0; j < 4; j++) g.cbox(0.14 + j * 0.095, 0.75 + k * 0.042, 1.042, 0.04, 0.028, 0.003, col(b)); }
      /* os baldes das flores, à frente */ const C = [['#e8486a', '#f7c4cf'], ['#f2c21a', '#e8762c'], ['#f6f3ea', '#d9b3e0'], ['#c8243a', '#8c1526']]; for (let k = 0; k < 4; k++) { const x = -0.9 + k * 0.6; M.balde(g, x, 1.42, ['#7c97a2', '#2a68b0', '#3f6b34', '#a8a49a'][k], '#5f7a80', 0.32); for (const [a, b] of [[0, 0], [0.07, 0.05], [-0.07, 0.03]]) ramo(g, x + a, 1.42 + b, 0.26, C[(k + v) % 4], R); }
    },
    onde(C) { const R = rng(8123); paredes(C, R, 'flores', 2.7, 1.95, ['mutamba', 'ginga', 'saopaulo', 'congolenses', 'independencia', 'coqueiros', 'hoji', 'rangel', 'samba', 'talatona', 'kilamba', 'viana', 'cazenga', 'camama', 'zango', 'cacuaco'], 190, true); beira(C, R, ['ilha', 'chicala'].map(k => sitio(k)), 1, (x, z) => C.g.city.ground(x, z) < SEA - 0.1, (x, y, z, yaw) => C.cabe(x, y, z, yaw, 2.7, 1.95) && !!C.poe('flores', x, y, z, yaw, {})); },
    gente: () => [{ x: 0.05, z: 0.36, r: 0, look: 'mama5', idade: 'adulto', oficio: 'florista', semCesto: true, pose: [[POSE.mostra, 'flores'], [POSE.conversa], [POSE.mexe], [POSE.mostra, 'pano']], muda: true }],
    abre(c, C) { const n = C.g.n; n.marca('flores:' + c.id, { x: c.x, z: c.z, simb: 'banca', letra: 'F', cor: '#b8456a', nome: 'Flores, livros e panos', longe: 120 }); }, fecha(c, C) { C.g.n.marca('flores:' + c.id); },
    serve(c, o, e, p, C) { const n = C.g.n, A = n.m.amores; if (!A) return []; return BANCA.map(k => { const [nome, kz] = PRENDAS[k]; return { t: `${nome} · ${fmtKz(kz)}`, ok: n.tem(kz) && A.saco[k] < 3, v: S => A.compra(S, k) }; }); },
  },
  // Uma mesa, duas cadeiras e quem sirva. Quem se senta é quem lá vai: o jogador, sozinho ou com companhia
  mesadois: {
    h: [11, 2.5], horas: h => entre(h, 11, 2.5), tam: [2.9, 2.5], lume: [0, 1.7, 1.3, 5.5], sol: [[-0.36, 0.94, 0.36, 1.66, 0.72]], sombra: true, variantes: 3, cacos: ['#efe8d8', '#23262b', '#c8391f'],
    malha(g, R, v, luz) {
      const [ferro, almofada, pano, tampo] = [['#3a2a1e', '#c8391f', ['#f4ead2', '#b3261a'], '#f6f3ea'], ['#23262b', '#2f7f86', ['#2f7f86', '#f3f1e8'], '#efe8d8'], ['#f1efe8', '#d9a522', ['#e0a530', '#f6f3ea'], '#c99a5b']][v]; M.mesaR(g, 0, 1.3, 0.38, 0.72, tampo, ferro); for (const [x, z, r] of DOIS) M.cadeiraF(g, x, z, r, ferro, almofada); M.sombrinha(g, 0, 1.3, 2.35, 1.3, pano, false);
      for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI; luz.sphere(sin(a) * 1.14, 1.95, 1.3 + cos(a) * 1.14, 0.028, 0.038, 0.028, [1, 1, 1], null, 6, 5); } luz.sphere(0, 0.79, 1.2, 0.02, 0.034, 0.02, [1, 1, 1], null, 6, 5); g.lathe(0, 1.2, [[0.001, 0.72], [0.034, 0.72], [0.038, 0.745], [0.026, 0.75], [0.001, 0.75]], 9, col('#8a6238'));
      M.garrafa(g, 0.02, 1.47, 0.72, '#c8dfe0'); g.lathe(-0.02, 1.36, [[0.001, 0.72], [0.022, 0.72], [0.03, 0.8], [0.02, 0.84], [0.001, 0.83]], 8, col('#7c97a2')); ramo(g, -0.02, 1.36, 0.8, ['#e8486a', '#f7c4cf'], R); for (const s of [-1, 1]) { g.lathe(s * 0.21, 1.31, [[0.001, 0.722], [0.075, 0.722], [0.115, 0.738], [0.11, 0.742], [0.07, 0.73], [0.001, 0.73]], 13, col('#f1eee4')); g.sphere(s * 0.21, 0.744, 1.31, 0.05, 0.016, 0.034, col('#b0683a'), null, 7, 4); g.sphere(s * 0.21 + 0.035, 0.742, 1.345, 0.024, 0.012, 0.02, col('#d9a441'), null, 6, 4); g.lathe(s * 0.17, 1.12, [[0.001, 0.722], [0.031, 0.722], [0.03, 0.727], [0.005, 0.732], [0.0045, 0.79], [0.022, 0.81], [0.035, 0.838], [0.033, 0.872], [0.028, 0.872], [0.03, 0.845], [0.001, 0.843]], 9, [0.8, 0.85, 0.86]); }
      M.floreira(g, -1.12, 0.22, 0.6, 0, R);
    },
    onde(C) {
      const c = C.g.city, R = rng(4417), poe = (x, y, z, yaw, o = {}, r = 42) => { if (C.q.em(x, z, r).some(q => (q.tipo === 'mesadois' || q.tipo === 'esplanada') && hypot(q.x - x, q.z - z) < r * (q.tipo === 'mesadois' ? 1 : 0.6)) || !C.cabe(x, y, z, yaw, 2.9, 2.5)) return false; return !!C.poe('mesadois', x, y, z, yaw, o); };
      for (let z = -240; z < 330; z += 95) for (let i = 0; i < 26; i++) { const X = -363.1 + R.range(0, 5), Z = z + R.range(-46, 46); if (poe(X, c.ground(X, Z), Z, PI / 2)) break; } beira(C, R, ['ilha', 'chicala', 'mussulo'].map(k => sitio(k)), 2, (x, z) => c.ground(x, z) < SEA - 0.1, (x, y, z, yaw) => poe(x, y, z, yaw, {}, 60)); paredes(C, R, 'mesadois', 2.9, 2.5, ['mutamba', 'ginga', 'independencia', 'kilamba', 'talatona', 'samba', 'saopaulo'], 210, true);
    },
    gente: (R, c) => [{ x: 1.28, z: 0.42, r: 0.25, look: SERVE[c.v % 2], idade: 'jovem', oficio: 'mesa', semCesto: true, pose: [[POSE.tabuleiro, 'tabuleiro'], [POSE.olha], [POSE.guarda], [POSE.le, 'livro']], muda: true }],
    serve(c, o, e, p, C) { const g = C.g, A = g.n.m.amores; return A ? [{ t: 'Uma mesa, faz favor · 900 Kz', ok: g.n.tem(900) && !c.ocupada, v: S => { S.txt = C.G.conv.linha(noite(g) ? ['Boa noite! A mesa está posta.', 'Sente-se, sente-se. Hoje há garoupa.'] : ['É para já! À sombra ou… à sombra?', 'Sente-se. Hoje há mufete de cacusso.'], S.e); S.fim = true; S.depois = () => A.senta(c); } }] : []; },
    vive(c, dt, C) { if (!c.ocupada || c.d > 14) return; c.tc = (c.tc ?? 4) - dt; if (c.tc < 0) { c.tc = 5 + Math.random() * 7; C.g.audio.tone(2420, 2370, 0.3, 0.016, 'sine'); C.g.audio.tone(4830, 4750, 0.16, 0.006, 'sine', 0.02); } },
  },
};
