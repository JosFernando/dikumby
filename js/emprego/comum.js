// Peças partilhadas pelos empregos com salário: a farda, a nota de cada turno e os clientes que aparecem.
// A nota vai de 0 a 1 e guarda-se em m.d, por isso não se perde quando se repete uma parte.
import { lookDe, temMalha } from '../people.js';
import { MODELOS, acerta, escreve, faz, le } from '../perfil/aspecto.js';
import { clamp } from '../util.js';
export const PATENTE = [0, 3, 8]; // turnos precisos para cada degrau
const BR = 'branco sal', PR = 'preto', MA = 'azul-marinho';
const FARDAS = {
  hiperk: { cima: 'polo', cimaP: 'liso', cimaC: 'verde', cimaD: 'verde', baixo: 'fato', baixoC: PR, pes: 'sapato', pesC: PR, chapeu: 'bone', chapeuC: 'verde' },
  hiperv: { cima: 'polo', cimaP: 'liso', cimaC: 'petróleo', cimaD: 'petróleo', baixo: 'fato', baixoC: PR, pes: 'sapato', pesC: PR, chapeu: 'bone', chapeuC: 'petróleo' },
  obra: { cima: 'colete', cimaC: 'laranja', cimaD: 'cinza', baixo: 'ganga1', baixoC: 'ganga', pes: 'obra', pesC: 'caramelo', chapeu: 'obras', chapeuC: 'amarelo-banana' },
  chefe: { cima: 'colete', cimaC: 'amarelo-banana', cimaD: BR, baixo: 'ganga1', baixoC: 'ganga escura', pes: 'obra', pesC: 'caramelo', chapeu: 'obras', chapeuC: BR },
  mota: { cima: 'polo', cimaP: 'liso', cimaC: 'laranja', cimaD: 'laranja', baixo: 'ganga1', baixoC: 'ganga escura', pes: 'corrida', pesC: MA },
};
// A mesma cara e o mesmo corpo, com a roupa do trabalho. Encomenda-se logo, para estar cosida quando for precisa
export function farda(n, k) {
  const t = n.m.perfil?.av, a0 = t ? le(t) : { ...le(MODELOS[0][2]), cabelo: le(faz({ corpo: 'f', cabelo: 'afro' })).cabelo }, b = le(faz({ corpo: a0.corpo === 1 ? 'f' : 'm', ...FARDAS[k] })), a = { ...a0 }; for (const q in b) if (/^(cima|baixo|pes|chapeu)/.test(q)) a[q] = b[q]; a.mochila = 0; const av = escreve(acerta(a)), look = lookDe(av); temMalha(look, 12); return { av, look };
}
// Um colega de trabalho, com a farda da casa
export const colega = (k, o) => { const l = lookDe(faz({ ...FARDAS[k], ...o })); temMalha(l, 8); return l; };
export async function veste(m, f) {
  const p = m.p; let s = 0; await m.espera(dt => (s += dt || 0) > 5 || temMalha(f.look, 12)); if (!m.fardado) { m.fardado = true; m.noFim(() => { if (!p.traje) return; p.traje = null; m.n.m.perfil?.poeCorpo?.(); }); } if (p.look !== f.look) { p.vestir(0, f.look); p.traje = f.av; }
}
// ---------- A nota do turno ----------
export function nota(m, v, peso = 1) { m.d.nS = (m.d.nS || 0) + clamp(v, 0, 1) * peso; m.d.nT = (m.d.nT || 0) + peso; }
export const media = m => (m.d.nT ? m.d.nS / m.d.nT : 0.6);
export function gorjeta(m, kz) { m.d.gor = (m.d.gor || 0) + kz; m.g.audio.success?.(); m.g.hud.toast(`Gorjeta: ${kz} Kz`, 'bom'); }
// De uma régua de jeito para a nota: tudo certinho dá 1
export const doRitmo = r => clamp(1 - r.tortos / (r.certos + r.tortos + 0.01) * 1.3, 0, 1);
// Uma pergunta com uma resposta certa: a primeira da lista. Devolve se acertou
export async function pergunta(m, e, quem, falas, L, { bem, mal, peso = 1 } = {}) {
  const O = L.map((t, v) => ({ t, v })); for (let i = O.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [O[i], O[j]] = [O[j], O[i]]; }
  const r = await m.conversa(e, quem, falas, O), ok = r === 0; nota(m, ok ? 1 : 0.2, peso); if (ok ? bem : mal) await m.fala(quem, ok ? bem : mal); return ok;
}
