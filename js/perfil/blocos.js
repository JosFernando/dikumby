// Os blocos das peças (corpos, rostos, roupa, cabelos) e como se abrem. Só números: serve ao jogo e ao costureiro, que trabalha noutro fio.
// D = o registo (pecas.json, com o tamanho de cada bloco). K = os três ficheiros: pecas.bin (o que se vê ao longe: chega para abrir), perto.bin (vem logo a
// seguir) e fino.bin (o corpo e a roupa de quem joga, no computador). Q e O: em qual está cada bloco e onde começa
let D = null, K = [null, null, null], Q = null, O = null; const NV = new Map();
export const dados = () => D, crus = () => ({ D, B: K[0], P: K[1], F: K[2] }), temFino = () => !!K[2], temPerto = () => !!K[1];
export function poeBlocos(d, b) { D = d; K = [b, null, null]; NV.clear(); const n = d.b.length, A = [0, 0, 0]; Q = new Uint8Array(n).fill(2, d.corte); O = new Uint32Array(n); for (let k = 0; k < d.perto.length; k += 2) Q.fill(1, d.perto[k], d.perto[k] + d.perto[k + 1]); for (let i = 0; i < n; i++) { O[i] = A[Q[i]]; A[Q[i]] += d.b[i]; } }
export function poePerto(b) { K[1] = b; }
export function poeFino(b) { K[2] = b; }
const blo = i => K[Q[i]].subarray(O[i], O[i] + D.b[i]); export const bloco = blo;
export function d16(i, n, k, T = Int16Array) { const b = blo(i), N = n * k, o = new T(N); for (let c = 0; c < k; c++) { let v = 0, q = c * n; for (let j = 0; j < n; j++, q++) { v = (v + (b[q] | b[q + N] << 8)) & 0xffff; o[j * k + c] = v; } } return o; }
export function d8(i, n, k, T = Uint8Array) { const b = blo(i), o = new T(n * k); for (let c = 0; c < k; c++) { let v = 0, q = c * n; for (let j = 0; j < n; j++, q++) { v = (v + b[q]) & 255; o[j * k + c] = v; } } return o; }
function ind(i, N) { const b = blo(i), o = new Uint16Array(N); let hw = 0; for (let q = 0; q < N; q++) { const c = b[q] | b[q + N] << 8; o[q] = hw - c; if (!c) hw++; } return o; }
const metros = a => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] / 12000; return o; };
// Um nível de uma peça, já aberto (fica guardado). r = registo do json
export function nivel(r) {
  let d = NV.get(r); if (d) return d; const n = r.nv; d = { nv: n, nt: r.nt, p: metros(d16(r.p, n, 3)), n: d8(r.n, n, 3, Int8Array), f: d8(r.f, n, 4), u: d16(r.u, n, 2, Uint16Array), t: d16(r.t, n, 2), j: d8(r.j, n, 4), w: d8(r.w, n, 4), i: ind(r.i, r.nt * 3) }; if (r.P) { d.P = r.P.map(b => metros(d16(b, n, 3))); d.N = r.N.map(b => d8(b, n, 3, Int8Array)); } NV.set(r, d); return d;
}
export const tapa = (i, t) => { const b = blo(i); return (b[t >> 3] >> (t & 7)) & 1; };
