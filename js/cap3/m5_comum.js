// O que as partes de «A criança» partilham: a casa de quem joga já arrumada, com o canto do berço vazio, o carro do Kota Makiesse, e como a criança chega
// (um bebé na barriga, ou os papéis da adopção). A outra pessoa é a das missões anteriores. Toda a gente é adulta; a criança só anda ao colo.
import { V } from '../cap1/cenas.js';
import { paraRua } from '../missoes/luz_ajuda.js';
import { arruma } from '../trilhos/comum.js';
import { casas, cena } from './m1_comum.js';
import { A, G } from './m3_gente.js';
import { CASA, comQuem, porta } from './m4_comum.js';
const { max } = Math;
// Onde se monta o berço em cada casa (meio do chão, cabeça para norte). via: por onde se vai até lá a partir da porta; lados e cama: onde a outra pessoa
// pousa o que traz, e de onde; vem: o caminho dela com a cama nos braços
export const CANTO_B = {
  prenda: { c: [0.5, 0.62], sul: [[-1.0, 2.55], [0.5, 2.35], [0.5, 1.62]], norte: [[-0.55, 2.3], [-0.62, 0.1], [-0.3, -0.42], [0.5, -0.5]], lados: { c: [-0.98, 0.35], pe: [-0.5, 0.35], via: [[-1.0, 2.5], [-0.5, 1.7]] }, cama: { c: [-4.0, 2.72], pe: [-3.36, 2.72], yaw: 0, rumo: -Math.PI / 2, via: [] }, sai: [[0.5, 2.35], [-1.0, 2.55]], entra: [-2.4, 2.9], chega: [-0.55, 1.7] },
  kilamba: { c: [1.2, -3.9], sul: [[-1.35, 1.0], [0.9, 0.95], [1.35, 0.7], [1.35, -1.6], [1.2, -2.9]], norte: [[1.0, -2.75], [0.28, -2.95], [0.1, -4.75], [1.2, -4.98]], lados: { c: [-0.24, -4.15], pe: [0.24, -4.15], via: [[-1.35, 1.0], [0.9, 0.95], [1.35, 0.7], [1.3, -1.6], [0.5, -3.1]] }, cama: { c: [2.72, -2.3], pe: [2.08, -2.3], yaw: 0, rumo: Math.PI / 2, via: [[-1.35, 1.0], [0.9, 0.95], [1.35, 0.7], [1.5, -1.6]] }, sai: [[1.35, -1.6], [1.35, 0.7], [0.9, 0.95], [-1.35, 1.0]], entra: [-1.35, 4.2], chega: [0.5, -3.1] },
};
// A casa da família, se já há uma; senão, a da missão anterior; senão, a do Prenda. Não se assina nada: só se entra
export const lar = m => m.d.casa ||= (() => { const C = casas(m), F = m.n.m.familia, e = m.mod.esc.casa; return [F?.s.casa, e].find(i => i && CASA[i] && C.tem(i)) || (CASA[e] ? e : 'prenda'); })();
// A casa como ela é, sem botões, com o quarto da criança livre. Tudo volta ao que era se a missão parar
export function canto(m) {
  const id = lar(m), J = m.semM ||= new Set(), C = casas(m); if (J.has(id)) return id; J.add(id); const s = C.sala(id), c = C.c[id], minha = C.tem(id), niv = { ...c.niv }; c.obra = 2; c.sem = []; c.miudos = 1; for (const k of ['cama', 'sofa', 'cozinha', 'deco']) c.niv[k] = max(1, c.niv[k] || 0); if (s.montada && m.n.dentro !== s) s.desmonta();
  m.noFim(() => { const c = C.c[id]; delete c.obra; delete c.sem; delete c.miudos; if (!minha && !C.tem(id)) Object.assign(c.niv, niv); s.fechada = false; if (m.n.dentro === s) { m.n.vista = null; const a = porta(m, id); paraRua(m, a, a.yaw); } if (s.montada) s.desmonta(); }); return id;
}
// Como a criança chega. misto: o casal pode ter um bebé; eu: é quem joga que o traz na barriga
export const misto = m => { const a = A(m).L.get?.(m.d.par) || A(m).namoro, c = m.n.m.gente.conv; return c.eleM === (G(m).f === 'f') && !!a; };
export const modo = m => m.d.modo ||= m.mod.esc.vem === 'barriga' && misto(m) ? (m.n.m.gente.conv.eleM ? 'barriga' : 'eu') : 'papeis';
// Com o ecrã escuro, sai de cena a etapa anterior
export function limpa(m) { const K = cena(m); arruma(m); K.par = null; K.porta = null; K.lugar = null; if (K.kota && !K.kota.removed) K.kota.remove(); K.kota = null; if (K.v && !K.v.removed) K.v.remove(); K.v = null; K.b = null; }
export const comeca = async m => { await comQuem(m); return canto(m); };
// A tinta do desenho que se pintou, e o tom de pele e o nome da criança, iguais em todas as partes
export const quemE = m => { const f = m.n.m.familia?.filhos, d = m.d; d.s ||= Math.random() < 0.5 ? 'f' : 'm'; d.pele ??= f?.pele?.() ?? 4; return { s: d.s, p: d.pele }; };
export const ele = (m, f, h) => (quemE(m).s === 'f' ? f : h);
export const P3 = (q, a, y = 0) => V(...Object.values(q.v(a[0], y, a[1])));
