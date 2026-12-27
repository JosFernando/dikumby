// Direcções por palavras: pega no caminho verdadeiro das ruas e conta-o como se conta na rua,
// com quarteirões, esquerdas e direitas, e o que lá está à esquina.
import { PLACES } from '../city.js';
import { zona } from '../bairros.js';
import { wrapAngle } from '../util.js';
const { hypot, atan2, round, abs } = Math;
const FEM = /^(Nova Marginal|Marginal|Praia|Terra Nova|Cuca|Corimba|Valódia|Mabor|Precol|Via|Fortaleza|Ilha|Oficina|Savana|Assembleia|Baixa|Mutamba|Samba|Cidade|Estação|Igreja|Praça|Chicala|Barraca|Boavista|Maianga|Vila|Quiçama|Serra|Ingombota|Roulotte|Cantina|Tasca|Esquina|Casa|Loja|Barbearia|Escola|Clínica|Avenida|Rua|Banca|Mamã|Tia|Dona|Avó)/, SEM = /^(Viana|Cacuaco|Talatona|Alvalade|Luanda)\b/, VARIOS = /^(Coqueiros|Combatentes|Congolenses|Mártires|Mulenvos)\b/;
export const arti = n => SEM.test(n) ? '' : VARIOS.test(n) ? 'os' : FEM.test(n) ? 'a' : 'o';
const J = { em: { a: 'na ', o: 'no ', os: 'nos ', '': 'em ' }, a: { a: 'à ', o: 'ao ', os: 'aos ', '': 'a ' }, de: { a: 'da ', o: 'do ', os: 'dos ', '': 'de ' }, por: { a: 'pela ', o: 'pelo ', os: 'pelos ', '': 'por ' }, para: { a: 'para a ', o: 'para o ', os: 'para os ', '': 'para ' } };
export const com = (prep, n) => J[prep][arti(n)] + n;
const NUM = ['', 'um quarteirão', 'dois quarteirões', 'três quarteirões', 'quatro quarteirões', 'cinco quarteirões', 'seis quarteirões'], ORD = ['primeira', 'segunda', 'terceira', 'quarta', 'quinta'];

// Coisas que toda a gente conhece e servem de referência
let refs = null;
function referencias(g) { if (refs) return refs; refs = []; for (const k in PLACES) { const p = PLACES[k]; refs.push({ x: p.x, z: p.z, r: 58, n: p.nome, k }); } for (const c of g.city.comidas || []) refs.push({ x: c[0], z: c[1], r: 34, n: c[4] }); for (const s of g.city.stops) refs.push({ x: s[0], z: s[1], r: 26, n: 'paragem do candongueiro', art: 'a' }); if (g.city.fountain) refs.push({ x: g.city.fountain[0], z: g.city.fountain[2], r: 60, n: 'chafariz', art: 'o' }); return refs; }
export function marco(g, x, z, menos) { let o = null, m = 1; for (const r of referencias(g)) { if (r.k && r.k === menos) continue; const d = hypot(r.x - x, r.z - z) / r.r; if (d < m) { m = d; o = r; } } return o; }
const aoPe = r => 'ao pé ' + (r.art ? J.de[r.art] : J.de[arti(r.n)]) + r.n;

// Sítios que se podem perguntar: os mais perto primeiro
export function sitios(g, x, z, n = 6) { return Object.entries(PLACES).map(([k, p]) => ({ k, ...p, d: hypot(p.x - x, p.z - z) })).filter(p => p.d > 45).sort((a, b) => a.d - b.d).slice(0, n); }

// Devolve { falas: [...], yaw (para onde se aponta), dist }
export function explica(g, x, z, alvo) {
  const R = g.traffic.roads.route(x, z, alvo.x, alvo.z), P = [[x, z]]; for (const q of R) { const u = P[P.length - 1]; if (hypot(q[0] - u[0], q[1] - u[1]) > 7) P.push([q[0], q[1]]); } const T = []; let dist = 0;
  for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l = hypot(dx, dz), a = atan2(dx, dz), u = T[T.length - 1]; dist += l; if (u && abs(wrapAngle(a - u.a)) < 0.5) { u.l += l; u.x = P[i][0]; u.z = P[i][1]; u.a = a; } else if (l < 11 && T.length) { u.x = P[i][0]; u.z = P[i][1]; } else T.push({ a, a0: a, l, x: P[i][0], z: P[i][1] }); }
  const yaw = T[0]?.a0 ?? atan2(alvo.x - x, alvo.z - z), F = [], quanto = l => l < 75 ? `uns ${Math.max(10, round(l / 10) * 10)} metros` : NUM[Math.min(6, round(l / 118))] || 'um quarteirão'; if (dist < 90 || !T.length) return { perto: true, yaw, dist, falas: [`É já aí à frente, a ${quanto(hypot(alvo.x - x, alvo.z - z))}.`] };
  const V = T.slice(0, 4), curtas = []; V.forEach((t, i) => { const s = T[i + 1], r = marco(g, t.x, t.z, alvo.k), onde = r ? aoPe(r) : null; if (i === 0) curtas.push(`Segues por aqui em frente, ${quanto(t.l)}`); if (!s) return; const lado = wrapAngle(s.a0 - t.a) > 0 ? 'esquerda' : 'direita'; curtas.push(i === 0 ? `e viras à ${lado}${onde ? ' ' + onde : ''}.` : `Depois ${quanto(t.l)} e ${lado}${onde ? ', ' + onde : ''}.`); });
  if (T.length === 1) curtas.push('sempre a direito.'); else if (T.length > 4) curtas.push(`A partir daí é ir ${com('por', zona(T[4].x, T[4].z)?.[0] || 'caminho')} e perguntar outra vez.`); let a = ''; for (const c of curtas) { if ((a + ' ' + c).length > 120) { F.push(a); a = c; } else a = a ? a + ' ' + c : c; } if (a) F.push(a);
  const r = marco(g, alvo.x, alvo.z, alvo.k), min = Math.max(1, round(dist / 190)); const o = arti(alvo.nome); F.push(`${o ? o.toUpperCase() + ' ' : ''}${alvo.nome} fica ${r && r.n !== alvo.nome ? aoPe(r) : com('em', zona(alvo.x, alvo.z)?.[0] || 'Luanda')}. ${min > 1 ? `São uns ${min} minutos a pé` : 'É um minuto a pé'}. Já te marquei no mapa.`); return { yaw, dist, falas: F, voltas: T.length - 1 };
}
