// Os hipermercados por fora: o parque com lugares riscados, abrigos de carrinhos, a pala da entrada, os cartazes e o cais das cargas.
// Escreve-se com o chão a zero; quem chama (constroi) sobe tudo para a altura do largo.
import { GB, col, shade } from '../geo.js';
import { LARGOS } from '../mapa.js';
import { LISO, mat, lugares, lajedo, muro, mastro } from '../pecas.js';
import { carrinho } from './carro.js';
import { fruta } from './arte.js';

const VID = [0.045, 0.06, 0.07], RV = [9, 1, 1, 0.9], TIN = [2, 0, 0, 0], BR = [0.8, 0.8, 0.78];
// As medidas da casa, para quem a vai abrir: XF é a linha da fachada, virada a poente
export const casa = H => { const { r: [x0, z0, x1, z1], y } = LARGOS[H.lote], XF = x1 - 48; return { x0, z0, x1, z1, y, XF, Z: H.zE, porta: { x: XF - 1.3, z: H.zE, y, yaw: -Math.PI / 2 }, abrigos: [-1, 1].map(s => ({ x: x0 + 40.2, z: H.zE + s * 12 })) }; };

export function ergueFora(c, H) {
  const { x0, z0, x1, z1, y: NY, XF, Z } = casa(H), r = c.r, q = c.quadra, f = { x: XF, z: Z, y: 0, nx: -1, nz: 0 }, B = (...a) => c.naFachada(f, ...a), k1 = col(H.cor), k2 = col(H.cor2), al = shade('#c9ced1', 0.95), Z0 = Z - 25, Z1 = Z + 25, X1 = x1 - 4;
  c.quadra = null; c.comNivel(NY, () => {
    // ---- A casa ----
    c.building(XF, Z0, X1, Z1, 8.2, 9, '#e6e4dc', { y: 0, plain: true, fundo: 1.5 }); const F = c.fgb(XF + 2, Z), D = c.dgb(XF, Z);
    F.box(XF - 0.35, 5.7, Z0 - 0.3, X1 + 0.3, 8.75, Z1 + 0.3, k1, LISO, true); F.box(XF - 0.42, 5.35, Z0 - 0.37, X1 + 0.37, 5.72, Z1 + 0.37, k2, LISO, true); F.top(XF + 0.4, Z0 + 0.4, X1 - 0.4, Z1 - 0.4, 8.77, shade('#9b978d', 0.8), LISO);
    F.box(XF - 0.75, 0, Z - 10.4, XF + 3, 11.4, Z - 9.4, k2, LISO); F.box(XF - 0.75, 0, Z + 9.4, XF + 3, 11.4, Z + 10.4, k2, LISO); F.box(XF - 0.6, 5.35, Z - 9.4, XF + 2.4, 11.2, Z + 9.4, k1, LISO, true); for (const s of [-9.9, 9.9]) c.solid(XF - 0.75, 0, Z + s - 0.5, XF + 1, 11, Z + s + 0.5);
    // Entrada: pano de vidro, portas de correr, pala com luz por baixo
    B(-9.3, 9.3, 0.02, 5, 0, 0.05, VID, RV); for (let u = -9; u <= 9.01; u += 1.8) if (Math.abs(u) > 1.6) B(u - 0.05, u + 0.05, 0, 5.05, 0.03, 0.14, al); B(-9.3, 9.3, 2.5, 2.62, 0.03, 0.15, al); B(-9.3, 9.3, 4.98, 5.1, 0.03, 0.15, al); B(-1.7, 1.7, 0.02, 2.5, 0.05, 0.08, [0.12, 0.15, 0.16], RV); for (const u of [-1.7, -0.06, 0.06, 1.7]) B(u - 0.05, u + 0.05, 0, 2.5, 0.08, 0.18, al); B(-1.7, 1.7, 1.02, 1.1, 0.08, 0.13, k2);
    B(-9.4, 9.4, 4.62, 4.98, 0, 4.6, k2); for (const u of [-9, -4.6, 4.6, 9]) { const X = XF - 4.2; F.lathe(X, Z + u, [[0.16, 0], [0.16, 4.64]], 10, al, LISO); c.cyls.push([X, 2.3, Z + u, 0.17, 2.3]); } for (const u of [-6, -2, 2, 6]) for (const d of [1.2, 3.2]) c.naFachada(f, u - 0.9, u + 0.9, 4.56, 4.61, d - 0.12, d + 0.12, [2.1, 2, 1.8], null, c.neonGB); c.solid(XF - 4.6, 4.62, Z - 9.4, XF, 4.98, Z + 9.4);
    for (const s of [-1, 1]) c.naFachada(f, -9.4, 9.4, s > 0 ? 11.2 : 7.3, s > 0 ? 11.3 : 7.4, 0.6, 0.72, k2.map(v => v * 2.2), null, c.neonGB);
    // Montras cegas dos lados, com molduras para os cartazes (js/mod/hiper.js cola-os)
    for (const u of [-21.5, -16, 16, 21.5]) { B(u - 2.3, u + 2.3, 1, 4.7, 0, 0.12, shade(H.cor, 0.7)); c.lamps.push([XF - 2.4, Z + u, 6, 1, 0.95, 0.85]); }
    // Cais das cargas, a norte: dois portões de enrolar, batentes de borracha e uma porta de serviço
    { const n = { x: (XF + X1) / 2 + 6, z: Z0, y: 0, nx: 0, nz: -1 }, N = (...a) => c.naFachada(n, ...a); for (const u of [-5, 1]) { N(u - 1.9, u + 1.9, 0.9, 4.4, 0, 0.1, '#8f959a'); for (let v = 1.1; v < 4.3; v += 0.32) N(u - 1.8, u + 1.8, v, v + 0.05, 0.1, 0.13, '#70767b'); for (const a of [-1.7, 1.7]) N(u + a - 0.12, u + a + 0.12, 0.4, 0.9, 0, 0.25, '#17181a'); } N(5.2, 6.4, 0, 2.2, 0, 0.09, '#4c5a62'); N(-7.2, 3.2, 0.62, 0.86, 0, 0.18, '#e0b030'); }
    for (const [a, b] of [[8, -14], [20, -8], [30, 12], [14, 15]]) { D.box(XF + a, 8.75, Z + b, XF + a + 2.6, 10.1, Z + b + 1.9, shade('#b9bdbf', 0.9), LISO, true); F.lathe(XF + a + 1.3, Z + b + 0.95, [[0.7, 10.1], [0.7, 10.35], [0.02, 10.36]], 12, [0.09, 0.09, 0.1], LISO); }
    // ---- Passeio, passadeira e parque ----
    lajedo(c, XF - 6, Z0, XF, Z1, 1, 0.02); const g = c.ggb((x0 + XF) / 2, Z); g.top(x0 + 0.8, z0 + 0.6, XF - 6.25, z1 - 0.6, 0.011, [0.2, 0.2, 0.21], TIN); for (let k = 0; k < 9; k++) g.top(XF - 12.4, Z - 3.8 + k * 0.9, XF - 6.4, Z - 3.35 + k * 0.9, 0.025, BR, TIN); g.top(XF - 6.25, Z0, XF - 6, Z1, 0.03, k2, TIN);
    for (const s of [-1, 1]) { const W = (a, b) => (s > 0 ? [Z + a, Z + b] : [Z - b, Z - a]), L = (a, b, k) => { const [p, t] = W(a, b); lugares(c, x0 + 11, p, x0 + 38, t, 0, k); }; c.comNivel(-0.165, () => { L(7, 12, 0.42); L(12.1, 17, 0.3); L(22.6, 27.6, 0.16); }); { const [p, t] = W(11.95, 12.12); g.top(x0 + 11, p, x0 + 38, t, 0.022, BR, TIN); }
      // Setas no chão: entra-se pela direita
      const zs = Z + s * 2.6, d = s; for (const X of [x0 + 7, x0 + 22]) { g.quad([X - d * 1.7, 0.024, zs + 0.09], [X + d * 0.4, 0.024, zs + 0.09], [X + d * 0.4, 0.024, zs - 0.09], [X - d * 1.7, 0.024, zs - 0.09], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], BR, TIN); if (d < 0) { const n = g.i.length; const t = g.i.splice(n - 6, 6); g.i.push(t[0], t[2], t[1], t[3], t[5], t[4]); } const a = [X + d * 0.4, 0.024, zs + 0.42], b = [X + d * 1.5, 0.024, zs], e = [X + d * 0.4, 0.024, zs - 0.42]; g.quad(...(d > 0 ? [a, b, e, e] : [e, b, a, a]), [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], BR, TIN); }
      // Abrigo dos carrinhos: quatro prumos, cobertura curva e dois comboios de carrinhos encaixados
      const X = x0 + 40.2, Y = Z + s * 12; for (const a of [-1.5, 1.5]) for (const b of [-4.2, 4.2]) { D.box(X + a - 0.05, 0, Y + b - 0.05, X + a + 0.05, 2.3, Y + b + 0.05, al, LISO); c.cyls.push([X + a, 1.1, Y + b, 0.07, 1.1]); } for (const a of [-1.55, 1.55]) D.box(X + a - 0.03, 0.75, Y - 4.2, X + a + 0.03, 0.85, Y + 4.2, k2, LISO, true); for (let k = 0; k < 6; k++) { const a = -1.8 + k * 0.6, h = v => 2.3 + 0.34 * (1 - (v / 1.8) ** 2); D.quad([X + a, h(a), Y + 4.5], [X + a + 0.6, h(a + 0.6), Y + 4.5], [X + a + 0.6, h(a + 0.6), Y - 4.5], [X + a, h(a), Y - 4.5], [-a * 0.2, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], k1, LISO); D.quad([X + a, h(a) - 0.02, Y - 4.5], [X + a + 0.6, h(a + 0.6) - 0.02, Y - 4.5], [X + a + 0.6, h(a + 0.6) - 0.02, Y + 4.5], [X + a, h(a) - 0.02, Y + 4.5], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], shade(H.cor, 0.5), LISO); }
      for (const a of [-0.7, 0.7]) { const n = a * s > 0 ? 9 : 5; for (let k = 0; k < n; k++) { const m = D.m; D.m = mat(X + a, 0, Y - 3.4 + k * 0.27, 0); carrinho(D, H, LISO, true); D.m = m; } c.solid(X + a - 0.3, 0, Y - 3.9, X + a + 0.3, 1, Y - 3.4 + n * 0.27 + 0.2); } c.lamps.push([X, Y, 9, 1, 0.95, 0.85]);
      for (const X of [x0 + 11, x0 + 24.5]) { c.props.push(['lamp', X, 0, Z + s * 12.05, s > 0 ? Math.PI : 0]); c.lamps.push([X, Z + s * 9.6, 17, 1, 0.92, 0.75]); }
      for (let k = 0; k < 3; k++) c.palms.push([x0 + 4.6, -0.1, Z + s * (13 + k * 7.4), r.range(0.8, 1)]); mastro(c, XF - 7.6, Z + s * 13, 9, 0, s > 0); for (const u of [12.6, 19, 24.4]) { const X = XF - 1.2, Y = Z + s * u; D.lathe(X, Y, [[0.42, 0], [0.5, 0.55], [0.44, 0.55], [0.4, 0.46], [0.02, 0.46, '#4a3524']], 10, shade('#d8d2c4', 0.9), LISO); D.sphere(X, 0.95, Y, 0.46, 0.5, 0.46, shade('#3f7a35', 0.85), LISO, 9, 6); c.cyls.push([X, 0.4, Y, 0.48, 0.5]); }
      c.props.push(['bench', XF - 1.1, 0, Z + s * 11.4 + s * 4.4, Math.PI / 2]);
    }
    // Ilhas verdes nas pontas das filas e muro baixo à volta, com o vão da entrada
    for (const s of [-1, 1]) for (const a of [9.2]) { const X = x0 + a, Y = Z + s * 12; D.box(X - 0.9, 0, Y - 4.9, X + 0.9, 0.16, Y + 4.9, shade('#c9c4b6', 0.9), LISO); c.ggb(X, Y).top(X - 0.75, Y - 4.75, X + 0.75, Y + 4.75, 0.165, [1, 1, 1], [3, 0, 0, 0]); c.trees.push([X, 0.05, Y - 2.6, 0.62], [X, 0.05, Y + 2.6, 0.7]); }
    muro(c, x0 + 0.5, z0 + 0.4, x0 + 0.5, z1 - 0.4, 0.7, '#dcd8cc', { y: 0, topo: H.cor, vaos: [[Z - z0 - 7.4, Z - z0 + 6.6]], fundo: 1.2 }); for (const z of [z0 + 0.4, z1 - 0.4]) muro(c, x0 + 0.5, z, x1 - 0.4, z, 1.5, '#dcd8cc', { y: 0, topo: H.cor, fundo: 1.6 }); muro(c, x1 - 0.4, z0 + 0.4, x1 - 0.4, z1 - 0.4, 1.8, '#dcd8cc', { y: 0, topo: H.cor, fundo: 1.6 });
    // Totem à beira da estrada
    { const X = x0 + 4.4, Y = Z - 9.6, w = 2.1; F.box(X - w, 0, Y - 0.35, X + w, 0.5, Y + 0.35, shade('#8f8a7e', 0.8), LISO); for (const a of [-w + 0.2, w - 0.45]) F.box(X + a, 0.5, Y - 0.16, X + a + 0.25, 4, Y + 0.16, al, LISO); F.box(X - w, 4, Y - 0.3, X + w, 8.6, Y + 0.3, k1, LISO, true); F.box(X - w - 0.05, 8.6, Y - 0.35, X + w + 0.05, 8.85, Y + 0.35, k2, LISO, true); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) fruta(F, X - 1.2 + k * 1.2, 5.05, Y + s * 0.34, k, 0.42); c.solid(X - w, 0, Y - 0.35, X + w, 8.8, Y + 0.35); c.lamps.push([X, Y, 9, 1, 0.95, 0.8]); }
    for (const z of [Z - 6, Z, Z + 6]) c.lamps.push([XF - 3.5, z, 11, 1, 0.96, 0.88]); c.lamps.push([x0 + 46, Z, 16, 1, 0.94, 0.82]);
  }); c.quadra = q; (c.livre ||= []).push([XF - 4, Z, 8]);
}
