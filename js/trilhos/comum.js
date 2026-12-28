// Peças partilhadas pelos capítulos com três caminhos
import { cadeira } from '../gente/moveis.js';
import { gesto as gesta } from '../gente/gestos.js';
export const { sin, cos, hypot, atan2, PI, min, max, round } = Math;
export const pick = L => L[Math.floor(Math.random() * L.length)], baralha = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
// O quintal onde esta missão se passa: fica escolhido à primeira e não muda a meio
export function quintal(m) { const T = m.n.m.quintal, q = T.Q[m.d.q] || T.meu; m.d.q = q.nome; T.t = 0; return q; }
// Onde há estrada para trabalhar: em frente ao quintal ou, em quem vive no Mussulo, do lado de cá da baía. longe: é preciso atravessar
export function rua(m, q) { const a = q.em(2, 9), s = m.estrada(a.x, a.z); if (hypot(s.x - a.x, s.z - a.z) < 60) return { ...s, longe: false }; const c = m.sitio('corimba', 'samba'); return { ...m.estrada(c.x, c.z), longe: true }; }
// Com o ecrã escuro, a etapa anterior sai de cena: gente, coisas, luzes da festa e roupa emprestada. Quem deu a missão fica
export function arruma(m) { m.largaPeso(); for (const t of [...m.M.temp]) if (t.ped && t.ped !== m.quem && !t.ped.gone) m.some(t.ped); for (const o of [...m.malhas]) m.tiraCoisa(o); for (const f of m.monte || []) f(); m.monte = []; m.M.guards = []; }
// Para onde olhar ao começar uma etapa: o alvo, se houver vista; senão, o lado mais desimpedido. Ninguém começa com a cara na parede
export function rumoLivre(m, a, alvo) { const y = (a.y ?? m.chao(a.x, a.z)) + 1.4, w0 = alvo ? atan2(alvo.x - a.x, alvo.z - a.z) : 0, vai = (w, l) => m.g.phys.cast(a.x, y, a.z, sin(w), 0, cos(w), l)?.timeOfImpact ?? l; let b = w0, mb = -9; for (let k = 0; k < 24; k++) { const w = w0 + k * PI / 12, n = vai(w, 20) / 20 + vai(w + PI, 4) / 8 + (alvo ? cos(w - w0) * 0.55 : 0); if (n > mb) { mb = n; b = w; } } return b; }
export const poeVista = (m, a, alvo) => m.poeJogador(a.x, a.z, rumoLivre(m, a, alvo), a.y);
// Um passeio a uns 13 metros de onde se vai trabalhar, com o sítio à vista
export function aoPe(m, s, D = 13) { let b = null, mb = -9; const V = m.g.phys; for (const [d, k] of [[D, -1], [D, 1], [D - 3, -1], [D - 3, 1], [D + 4, -1], [D + 4, 1]]) { const e = m.estrada(s.x + sin(s.yaw) * d * k, s.z + cos(s.yaw) * d * k), p = m.livre({ x: e.passeio.x, z: e.passeio.z }, 0.7, 5), l = hypot(s.passeio.x - p.x, s.passeio.z - p.z), y = p.y + 1.4; if (l < 6 || l > D * 2) continue; const h = V.cast(p.x, y, p.z, (s.passeio.x - p.x) / l, 0, (s.passeio.z - p.z) / l, l - 0.5), n = (h ? 0 : 2) + (k < 0 ? 0.3 : 0) - Math.abs(l - D) / 20; if (n > mb) { mb = n; b = p; } } return b; }
// Muda de turno: com o ecrã escuro, a rua fica sem os carros e a gente do turno anterior. Sem nada para arrumar, não há corte nenhum
export async function turno(m, q, txt, h, faz) { const s = rua(m, q), T = m.M.temp, velhos = () => T.filter(t => t.ped ? t.ped !== m.quem && !t.ped.gone : t.wheels && !t.removed); if (!velhos().length && !(s.longe && m.dist(s) > 150)) { if (h) await m.horario(h - 1.5, h + 5, txt); faz?.(s); return s; } await m.corta(txt, () => { if (m.p.car) m.p.exit(); for (const t of velhos()) if (!t.ped) t.remove(); arruma(m); if (h) m.hora(h); poeVista(m, aoPe(m, s) || (s.longe ? s.passeio : q.em(2, 6.5)), s.passeio); faz?.(s); }); return s; }
export async function paraCasa(m, q, txt = ['De volta à ilha', 'A última chata do dia']) { const a = q.em(2, 6); if (m.dist(a) > 260 && rua(m, q).longe) await m.corta(txt, () => m.poeJogador(a.x, a.z, q.yaw + PI)); }
export const ADA = 'Sô Adão', ZEC = 'Tio Zeca', DUD = 'Dudu', FEF = 'Dona Fefa';
// Uma pessoa no quintal, em coordenadas dele. yaw em relação à frente do quintal
export function gente(m, q, look, x, z, yaw, o = {}) { const a = q.em(x, z), dentro = z < 3.95 && Math.abs(x) < 5.2; return m.pessoa(look, a.x, a.z, q.yaw + yaw, { ...(dentro && { y: a.y }), ...o }); }
// O Sô Adão: se foi ele quem deu a missão é a mesma pessoa
export function adao(m, q, x = 1.9, z = 0.9, yaw = 0) { const e = m.quem && !m.quem.gone && m.quem.nomeM === ADA ? m.quem : gente(m, q, 'kotal', x, z, yaw, { nome: ADA }); return e; }
// Balão por cima de alguém, sem parar nada
export const diz = (m, e, t, seg = 2.6) => { if (e && !e.gone) m.g.vida?.fala?.diz(e, t, seg); };
// Sítios à volta do quintal que se vêem do portão (logo, onde se chega a pé): n pontos com pelo menos sep metros entre eles
export function aVista(m, q, n, { de = 8, ate = 30, sep = 6 } = {}) {
  const g = m.g, c = m.c, P = q.em(2, 4.9), L = [], ry = (x, z, h) => { const dx = x - P.x, dz = z - P.z, l = hypot(dx, dz); return !g.phys.cast(P.x, P.y + h, P.z, dx / l, 0, dz / l, l + 0.6); }; for (const r of [0, 1, 2, 3, 4, 5, 6].map(k => de + (ate - de) * k / 6)) for (let k = 0; k < 14; k++) { if (L.length >= n * 3) break; const a = q.yaw + (k % 2 ? 1 : -1) * k * 0.21 + r * 0.05, x = P.x + sin(a) * r, z = P.z + cos(a) * r, y = c.ground(x, z), e = g.traffic.roads.nearestEdge(x, z); if (Math.abs(y - P.y) > 1.1 || c.surface(x, z) === 'sea' || e && e.d < (e.e.hw || 4) + 0.9 || L.some(o => hypot(o.x - x, o.z - z) < sep) || !ry(x, z, 0.55) || !ry(x, z, 1.3) || !c.acha(x, z, 0.5, 1.2)) continue; L.push({ x, z, y }); }
  const R = baralha(L).slice(0, n); for (let k = 0; R.length < n && k < 30; k++) { const a = q.yaw + k * 0.7, e = m.estrada(P.x + sin(a) * (12 + k * 2), P.z + cos(a) * (12 + k * 2)), s = m.livre({ x: e.passeio.x, z: e.passeio.z }, 0.5, 8); if (!R.some(o => hypot(o.x - s.x, o.z - s.z) < 2.5)) R.push(s); } return R;
}
// Vigiar enquanto se faz outra coisa: quando alguém dá por ti, chama apanhado(guarda) e segue
export function ronda(m, W, apanhado) { let parado = false; m.junto((async () => { for (;;) { let a = null; await m.espera(dt => { if (W.acabou) return true; if (parado || m.n.falando || m.g.cut) return false; a = W.update(dt || 1 / 60); return !!a; }); if (W.acabou) return; parado = true; try { await apanhado(a); } finally { parado = false; } } })()); }
// Uma acção com barra que se pode interromper (para() verdadeiro). Devolve se chegou ao fim
export async function demora(m, a, texto, seg, { barra, para, gesto, ...o } = {}) { for (;;) { await m.usa(a, texto, 0, o); const p = m.p, q = a.pos || a; let t = 0, x = false; p.preso = true; p.yaw = atan2(q.x - p.pos.x, q.z - p.pos.z); if (gesto) gesta(m.g, gesto, { seg, alvo: a }); try { await m.espera(dt => { t += dt; if (para?.() || p.st !== 'foot') { x = true; return true; } if (barra) m.g.hud.race(null, null, null, min(1, t / seg), barra); return t >= seg; }); } finally { p.preso = false; if (barra) m.g.hud.race(); } if (!x) return true; await m.dorme(0.4); } }
// Coisas novas para levar nas mãos
export const DOIS_BLOCOS = g => { for (let i = 0; i < 2; i++) { g.box(-0.21, i * 0.2, -0.085, 0.21, i * 0.2 + 0.192, 0.085, [0.33 - i * 0.03, 0.31 - i * 0.03, 0.28 - i * 0.02], null, true); } };
export const banco = (cor = '#c8391f') => g => cadeira(g, 0, 0, 0, cor);
