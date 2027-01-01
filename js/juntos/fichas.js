// O que cada carro e cada pessoa da rua é, para os outros fazerem um igual: modelo, cor, chapa e quem vai lá dentro; aparência, tamanho e idade.
// Sai em listas curtas, uma vez só. O que chega de fora passa todo por aqui e por listas fechadas antes de se usar.
import { SPECS } from '../carros/modelos.js';
import { FRASES, DESTINOS, placaValida } from '../carros/atlas.js';
import { pessoa } from '../carros/sentado.js';
import { carGeo, temGeo } from '../carbody.js';
import { LOOKS } from '../people.js';
import { ficha } from '../gente/cores.js';
import { GRUPOS } from '../gente/quem.js';
import { PANOS_CHUVA } from '../gente/aderecos.js';
const { round, random, min, max } = Math, rnd = (a, b) => a + (b - a) * random(), IDADES = ['adulto', 'jovem', 'kota'], TIPOS = Object.keys(GRUPOS), tem = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export const uidBom = u => typeof u === 'string' && /^[0-9a-z]{5}$/.test(u);
export const inteiro = (v, a, b, d = a) => Number.isFinite(v) ? min(b, max(a, round(v))) : d;
const num = (v, a, b, d = a) => Number.isFinite(v) ? min(b, max(a, v)) : d;

// ---- Quem vai no carro ----
// look.variante.tamanho; os passageiros levam o lugar à frente. Só gente grande: o tamanho nunca desce de uma pessoa adulta
const diz = P => `${P.look}.${P.v}.${round(P.escala * 100)}`, temFicha = (l, v) => { try { return !!ficha(l, v); } catch { return false; } };
export const lookBom = l => tem(LOOKS, l) && !/^(av|base|alun|robot)/.test(l) && !LOOKS[l].av;
const le = L => { const v = inteiro(+L[1], 0, 5); return lookBom(L[0]) && temFicha(L[0], v) ? { look: L[0], v, escala: inteiro(+L[2], 90, 110, 100) / 100 } : null; };
const cores = P => ({ pele: (random() * 6) | 0, roupa: (random() * 10) | 0, P }), banco = (i, P) => { const o = [i, (random() * 6) | 0, (random() * 10) | 0]; o.P = P; return o; };
// Quantos vão lá dentro decide-se quando o carro passa a ser de todos, com as contas de quando ele chega perto (traffic.js, encarna)
function lota(kind, S) {
  const n = S.lugares || 4, N = temGeo(kind, 0) ? carGeo(kind, 0).userData.lug.length : n, q = S.candongo ? rnd(4, 13) | 0 : kind === 'autocarro' || kind === 'minibus' ? rnd(6, 20) | 0 : random() < 0.5 ? 0 : min(n - 1, rnd(1, 3) | 0), L = [];
  for (let i = 1; i < N && L.length < q; i++) if (random() < (q - L.length) / (N - i)) L.push([i, (random() * 6) | 0, (random() * 10) | 0]); return L;
}

// ---- Carros ----
// o: um carro de longe (Leve) ou completo (Vehicle). O que nele ainda estava por decidir decide-se agora, e fica nele também
export function carro(g, o) {
  const leve = !o.asp, kind = leve ? o.tipo : o.kind, A = { kind, pos: leve ? o.p : o.pos }; let dirt, gasto, gente;
  if (leve) { const S = o.S; dirt = o.dirt ??= S.brio ? random() * 0.07 : (S.velho ? 0.3 : 0.12) + random() * 0.4; gasto = o.gasto ??= S.velho ? [0.2 + random() * 0.65, 0.08, 0.2 + random() * 0.5, random() * 40] : [random() < 0.07 ? 0.12 : 0, 0.25 + random() * 0.4, random() * 0.07, random() * 40]; gente = o.gente ??= lota(kind, S); o.ocupado ??= random() < 0.5; } else { dirt = o.mat.userData.uDirt.value; gasto = o.asp.novoG; gente = o.asp.gente || []; }
  const c = o.cond ||= { pele: (random() * 6) | 0, roupa: (random() * 10) | 0 }; return [kind, leve ? o.hex : o.color, leve ? o.placa : o.matricula, inteiro(o.frase, 0, FRASES.length - 1), inteiro(o.destino, 0, DESTINOS.length - 1), round(num(dirt, 0, 1) * 100), gasto.map(v => round(v * 100) / 100), round((leve ? o.limit : o.ai?.limit ?? 12) * 10), diz(pessoa(g, A, c, true)), gente.map(q => q[0] + '.' + diz(pessoa(g, A, q))).join(';'), o.ocupado ? 1 : 0];
}
// O contrário: o que é preciso para fazer um Leve, ou nada se não bate certo
export function leCarro(L) {
  if (!Array.isArray(L) || !tem(SPECS, L[0]) || typeof L[1] !== 'string' || !/^#[0-9a-f]{6}$/i.test(L[1]) || !placaValida(L[2])) return null; const G = Array.isArray(L[6]) ? L[6] : [], c = le(String(L[8] || '').split('.')), gente = [], vistos = new Set();
  for (const s of String(L[9] || '').split(';').slice(0, 24)) { const q = s.split('.'), i = inteiro(+q[0], 0, 40), P = i && !vistos.has(i) && le(q.slice(1)); if (P) { vistos.add(i); gente.push(banco(i, P)); } }
  return { tipo: L[0], cor: L[1], placa: L[2], frase: inteiro(L[3], 0, FRASES.length - 1), destino: inteiro(L[4], 0, DESTINOS.length - 1), dirt: inteiro(L[5], 0, 100) / 100, gasto: [num(G[0], 0, 1), num(G[1], 0, 1), num(G[2], 0, 1), num(G[3], 0, 40)], limit: inteiro(L[7], 50, 250, 120) / 10, cond: c ? cores(c) : null, gente, ocupado: !!L[10] };
}

// ---- Pessoas ----
export const gente = e => [e.look, e.v, round(e.escala * 100), round((e.base || 1.3) * 100), max(0, IDADES.indexOf(e.idade)), TIPOS.indexOf(e.tipo), (e.temS ? 1 : 0) | (e.temP ? 2 : 0) | (e.semCesto ? 4 : 0) | (e.intocavel ? 8 : 0) | (e.officer ? 16 : 0), e.corS || 0];
export function leGente(L) {
  if (!Array.isArray(L)) return null; const P = le([/^alun/.test(L[0]) && tem(LOOKS, L[0]) ? '' : L[0], L[1], L[2]]), al = !P && /^alun[ao]\d*$/.test(L[0]) && tem(LOOKS, L[0]); if (!P && !al) return null; const f = inteiro(L[6], 0, 31);
  return { look: P ? P.look : L[0], v: inteiro(L[1], 0, 5), escala: inteiro(L[2], 90, 110, 100) / 100, base: inteiro(L[3], 60, 340, 130) / 100, idade: IDADES[inteiro(L[4], 0, 2)], tipo: TIPOS[inteiro(L[5], -1, TIPOS.length - 1)], temS: !!(f & 1), temP: !!(f & 2), semCesto: !!(f & 4), intocavel: al || !!(f & 8), agente: !!(f & 16), corS: inteiro(L[7], 0, PANOS_CHUVA.length) };
}
