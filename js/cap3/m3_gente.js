// Quem é «alguém especial»: a escolha (oito pessoas da cidade e a Lueji, ou quem já anda com quem joga), o nome, a maneira de falar com ela, e a mesma
// cara na rua do princípio ao fim da missão. Toda a gente é adulta. Com quem já disse que é menor, tudo se passa entre amigos: um lanche e mais nada.
import * as T from '../gente/amores_gente.js';
import { retrato } from '../civica/boletim.js';
import { el } from '../nucleo.js';
import { gente } from '../trilhos/comum.js';
import { cena } from './m1_comum.js';
import { NTU, TU } from './m2_comum.js';
const { max, min } = Math;
export const A = m => m.n.m.amores, menor = m => !!m.n.m.telemovel?.dito?.menor;
// Quem não é da lista (um namoro que nasceu na rua) fala com as conversas que servem a toda a gente
const geral = a => ({ nome: a.p.nome, look: a.p.look, v: a.p.v || 0, f: a.p.f, escala: a.p.escala, mora: a.mora, oi: ['Estava mesmo a pensar em ti.', 'Chegaste! Então, como é?'], vida: T.VIDA.slice(0, 4).map(t => [t, '']), Q: T.PERGUNTAS.slice(0, 4), la: T.LA });
export const G = m => T.GENTE[m.d.par] || (A(m).L.get(m.d.par) ? geral(A(m).L.get(m.d.par)) : T.GENTE[m.d.par = 'luena']);
export const nome = m => G(m).nome, ela = (m, f, h) => (G(m).f === 'f' ? f : h), amor = m => (G(m), A(m).L.get(m.d.par) || (T.GENTE[m.d.par].historia ? A(m).daHistoria(m.d.par, m.mod.esc.par === 'amor' && !menor(m)) : A(m).nomeada(m.d.par)));
// {ela|ele} afina-se por quem joga, [ela|ele] por quem se escolheu
/* antes da escolha ainda não há pessoa: perguntar por ela aqui decidia-a sozinha */
export const tx = (m, t) => m.n.m.gente.conv.af(t, { pes: m.d.par || m.passo ? amor(m).p : { f: 'f', nome: '' } }), dela = (m, t) => m.fala(nome(m), tx(m, t));
// falas([['dela' ou um nome, texto]…])
export const falas = (m, L) => m.falas(L.map(([q, t]) => [q === 'dela' ? nome(m) : q, tx(m, t)]));
export const A1 = m => ela(m, 'a', 'o');
// 'casa' para quem já vive junto ou está noivo, 'namoro', 'novo' para quem ainda se está a conhecer, 'amigo' para quem é menor
export const tom = m => { const f = amor(m).fase; return menor(m) ? 'amigo' : f >= 4 ? 'casa' : f === 3 ? 'namoro' : 'novo'; };
export const qual = (m, L) => L[tom(m)] ?? L.novo;

// ---------- A escolha ----------
const CSS = `#nmenu .pares3{width:min(900px,100%)}#nmenu .pares3 .corpo{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:4px;grid-auto-rows:max-content}#nmenu .par3{display:grid;grid-template-columns:auto 1fr;gap:2px 11px;align-items:center;align-content:start;padding:10px;border-radius:15px;text-align:left;background:rgba(247,241,227,.09);box-shadow:inset 0 0 0 2px var(--c);color:inherit;white-space:normal;min-height:0;height:auto;font:500 15px/1.25 var(--ui)}#nmenu .par3:hover,#nmenu .par3:focus-visible{background:rgba(247,241,227,.2)}#nmenu .par3 i{grid-row:1/3;width:66px;height:66px;border-radius:50%;background:#33505c;overflow:hidden}#nmenu .par3 canvas{display:block;width:100%;height:100%;transform:scale(1.62);transform-origin:50% 12%}#nmenu .par3 strong{font-size:20px;line-height:1.05;align-self:end}#nmenu .par3 span{font-size:14.5px;opacity:.82;align-self:start}#nmenu .par3 q{grid-column:1/3;margin-top:5px;quotes:'«' '»'}@media(max-height:480px){#nmenu .pares3 .corpo{gap:6px}#nmenu .par3{padding:5px 8px;font-size:12.5px;line-height:1.2}#nmenu .par3 i{width:48px;height:48px}#nmenu .par3 strong{font-size:17px}#nmenu .par3 span{font-size:12.5px;line-height:1.15}#nmenu .par3 q{display:none}}@media(max-width:620px){#nmenu .pares3 .corpo{grid-template-columns:1fr 1fr}}`;
export async function escolhe(m) {
  const n = m.n, L = A(m).L, amigo = menor(m); n.estilo('pares3', CSS); let r = null; m.vivo(); await m.espera(() => !n.falando);
  const h = n.painel({ titulo: amigo ? 'Quem é que convidas para lanchar?' : 'Quem é que te faz olhar duas vezes?', sub: amigo ? 'Uma saída entre amigos, à beira-mar.' : 'Escolhes quem quiseres. Daqui para a frente, a história é com essa pessoa.', classe: 'pares3', voltar: 'Quem calhar', constroi: c => { for (const id of ['lueji', ...T.IDS]) { const q = T.GENTE[id], b = el('button', 'par3'), k = el('canvas'), I = el('i'); b.type = 'button'; b.dataset.par = id; b.style.setProperty('--c', q.cor); k.width = k.height = 192; retrato(n, q.look, q.v, k, 192); I.append(k); b.append(I, el('strong', '', q.nome), el('span', '', `${q.faz}, ${q.anos} anos`), el('q', '', n.m.gente.conv.af(q.oi[0], { pes: L.get(id)?.p || { f: q.f, nome: q.nome } }))); b.onclick = () => { r = id; h.fecha(); }; c.append(b); } } });
  await h.espera; m.vivo(); return r || T.IDS[Math.floor(Math.random() * T.IDS.length)];
}
// A conversa com a Mana Ntumba que acaba num nome. Já escolhido (um recomeço), não se pergunta outra vez
export async function quemE(m, ntu) {
  if (m.d.par) { G(m); return; } const M = A(m), j = M.namoro, n = j && (T.GENTE[j.id]?.nome || j.p.nome), f = j && (j.p.f === 'f');
  if (j && !menor(m) && j.fase >= 4) { m.d.par = j.id; await falas(m, [[NTU, `E ${f ? 'a' : 'o'} ${n}? Há quanto tempo não saem?`], [TU, 'Desde que há contas para pagar.'], [NTU, 'Então é hoje. E nem discutas comigo!']]); return; }
  if (j && !menor(m)) { const v = await m.conversa(ntu, NTU, [`E esse coração? Ainda é ${f ? 'da' : 'do'} ${n}?`], [{ t: `É. Hoje faço-lhe uma surpresa`, v: 1 }, { t: 'Não. Ficámos só amigos', v: 0 }]); if (v !== 0) { m.d.par = j.id; await falas(m, [[NTU, 'Boa! Quem namora também se convida.']]); return; } M.acaba(j); await falas(m, [[NTU, 'Acontece. Coração não é panela, não se remenda.']]); }
  else await falas(m, [[NTU, menor(m) ? 'E tu? Só trabalhas? Precisas de sair com amigos!' : 'E esse coração? Anda sozinho?'], [TU, menor(m) ? 'Por acaso, um lanche à beira-mar sabia bem.' : 'Anda a pé e sem companhia.'], [NTU, 'Conheço meio mundo. De quem é que me falas?']]);
  m.d.par = await escolhe(m); amor(m); await falas(m, [[NTU, `${nome(m)}! ${ela(m, 'Essa', 'Esse')} vem cá hoje. Foi ${ela(m, 'ela', 'ele')} que pediu esta camisa.`]]);
}

// ---------- Em cena ----------
// A pessoa escolhida, uma só de cada vez: enquanto durar a missão não anda outra igual na rua. q: com ele, x e z são do quintal; sem ele, do mundo
export function poePar(m, q, x, z, yaw, o = {}) {
  const K = cena(m); if (K.par && !K.par.gone) return K.par; const g = G(m), a = amor(m); if (a.e && !a.e.gone) m.g.peds.remove(a.e); a.e = null; a.tn = m.g.time + 1e6; if (!K.semOutra) { K.semOutra = 1; m.noFim(() => { a.tn = m.g.time + 40; }); }
  const s = { variante: g.v || 0, escala: g.escala || (g.f === 'f' ? 0.98 : 1.02), intocavel: true, ...o.set }; return K.par = q ? gente(m, q, g.look, x, z, yaw, { nome: g.nome, ...o, set: s }) : m.pessoa(g.look, x, z, yaw, { nome: g.nome, ...o, set: s });
}
// Perguntas que ainda não se fizeram nesta missão. Cada resposta: [texto, quanto agrada, o que se ouve]
const mistura = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
export async function pergunta(m, e) {
  const Q = G(m).Q, a = amor(m), feitas = new Set(String(m.d.fq || '').split(',').filter(Boolean).map(Number)), vale = i => !feitas.has(i) && (Q[i][2] === undefined || a.sabe.includes(Q[i][2])), L = Q.map((_, i) => i).filter(vale), i = L.length ? L[Math.floor(Math.random() * L.length)] : Math.floor(Math.random() * Q.length), q = Q[i]; feitas.add(i); m.d.fq = [...feitas].join(',');
  const v = await m.conversa(e, nome(m), [tx(m, q[0])], mistura(q[1].map((r, k) => ({ t: m.n.m.gente.conv.af(r[0], null), v: k })))), r = q[1][v] || [0, 0, 'Ficaste sem palavras? Também é uma resposta.']; m.d.pts = (m.d.pts || 0) + max(-0.5, min(1, r[1] || 0)); m.d.nq = (m.d.nq || 0) + 1; await dela(m, r[2]); return r[1] || 0;
}
// O que se ouviu fica escrito na ficha da pessoa
export function aprende(m, i) { const a = amor(m); if (T.GENTE[m.d.par] && !a.sabe.includes(i)) a.sabe.push(i); a.p.sabe = a.p.saudou = true; a.p.vezes = max(1, a.p.vezes || 0); }
