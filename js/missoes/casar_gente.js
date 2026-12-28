// Quem vai ao casamento: a tua família, a família de quem casa contigo e os da história. E a roupa de cada um.
import { temMalha } from '../people.js';
import { trato } from '../portas/gente.js';
import { dePar, deQuemJoga, encomenda } from './boda_roupa.js';
import { DED, JOA } from './golpe.js';
export { DED, JOA }; export const DOM = 'Kota Domingas', BET = 'Tio Beto', AZUL = '#2b78bd';
export const par = m => m.n.m.familia.a, nomePar = m => par(m)?.p.nome || 'O teu par', texto = (m, t) => m.n.m.familia.txt(t);
// Rumo, no mundo, de quem está em (ax, az) da praia e olha para (bx, bz)
export const rumoDe = (ax, az, bx, bz) => Math.atan2(bz - az, ax - bx);
// Gente da missão não se mete em conversas de rua
export const solta = e => { if (e) { e.serve = () => []; e.semCesto = true; } return e; };

// Onde fica cada um: no altar, à volta do arco; na festa, entre as cadeiras e a pista
const ALT_EU = [[-2.2, -4.9], [-2.95, -4.45], [-3.6, -3.8], [-1.75, -3.95]], ALT_PAR = [[2.2, -4.9], [2.95, -4.45], [3.6, -3.8], [3.3, -3.1]], FES = [[-5, -2.6], [-4.4, -1.2], [-5.4, 0.6], [-4.7, 2.2], [-6, 4.3], [-4.5, 3.6], [-6.1, -2], [-5.7, 2.9]];
export function familias(m) {
  const M = m.n.m.familia, a = M.a, casa = M.pais?.casa?.(), sogros = M.pedido?.casa?.(a), k = m.escolheu('traje'), eu = (casa?.F.P || []).map(p => ({ nome: trato(p), look: p.look, v: p.v || 0, escala: p.escala })), dele = (sogros?.F.P || []).map((p, i) => ({ nome: trato(p), look: p.look, v: p.v || 0, escala: p.escala, tio: i === 1, jovem: i === 2, solteiro: i === 2 })), J = { nome: JOA, look: 'mama5', v: 0 }, haJ = dele.some(p => p.nome === JOA);
  if (!eu.length) eu.push({ ...J }); else if (!haJ) dele.push({ ...J }); const d = dePar({ look: 'dede', v: 0 }, k === 'samakaka' ? 'samakaka' : 'fato', true); eu.push({ nome: BET, look: 'beto', v: 0, solteiro: true }, { nome: DED, look: d.look, v: 0, solteiro: true, jovem: true });
  eu.slice(0, 4).forEach((p, i, L) => { p.altar = ALT_EU[p.nome === DED ? 3 : i]; void L; }); dele.slice(0, 4).forEach((p, i) => { p.altar = ALT_PAR[i]; }); const T = [...eu.slice(0, 4), ...dele.slice(0, 4)]; T.forEach((p, i) => { p.festa = FES[i]; }); return T;
}

// A roupa dos noivos: encomenda-se quando se escolhe, veste-se com o ecrã escuro e tira-se no fim, corra bem ou mal
export const traje = {
  pede(m) { const k = m.escolheu('traje') || 'fato'; m.tr = { k, eu: deQuemJoga(m.n, k), q: dePar(par(m).p, k) }; encomenda([m.tr.eu?.look, m.tr.q.look]); return m.tr; },
  async veste(m) {
    const t = m.tr || this.pede(m), p = m.p; let s = 0; await m.espera(dt => { s += dt || 0; const a = !t.eu || temMalha(t.eu.look, 12), b = temMalha(t.q.look, 12); return a && b || s > 7; }); if (!m.trOn) { m.trOn = true; m.noFim(() => this.despe(m)); } if (t.eu && p.look !== t.eu.look) { p.vestir(0, t.eu.look); p.traje = t.eu.av; }
  },
  par: m => (m.tr || traje.pede(m)).q,
  despe(m) { const p = m.p; if (!p.traje) return; p.traje = null; m.n.m.perfil?.poeCorpo?.(); },
};
