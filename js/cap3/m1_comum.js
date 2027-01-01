// O que as seis partes de «O quarto» partilham: o quintal, a porta de cada um, a casa em obras, e os gestos de pegar, pousar e fazer
import { ALTO } from '../interior.js';
import { Planos, Sono, V, guiado, vaiPara } from '../cap1/cenas.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { lerp, smooth } from '../util.js';
import { quintal } from '../trilhos/comum.js';
import { em, paraRua, paraSala } from '../missoes/luz_ajuda.js';
import { CASA, Quarto, feitoEm } from './quarto_sala.js';
const { sin, cos, atan2, PI, min, max } = Math, NORTE = PI, CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), B = V(), F = V(), L1 = V();
export const casas = m => m.n.m.casas;
export const cena = m => m.cap ||= (() => { const q = quintal(m); if (m.g.sky.weather !== 'limpo') m.tempo('limpo'); return { q, L: new Planos(m, q), S: new Sono(m) }; })();
// A porta do quarto: quem já lá mora fica na sua; os outros, na verde
export const qual = m => m.d.porta ??= (() => { const C = casas(m), c = C.c.banda; return C.tem('banda') && c.q === quintal(m).nome && [0, 1, 2].includes(c.p) ? c.p : 2; })();
export const rua = m => em(cena(m).q.porta(qual(m)), 0, 1.15);
// A casa em obras: a porta passa a dar para o quarto vazio, e tudo volta ao que era se a missão parar a meio
export function emObras(m) {
  if (m.obras) return; m.obras = true; const C = casas(m), q = cena(m).q, v = C.c.banda, antes = { tem: C.tem('banda'), q: v.q, p: v.p }; m.d.tinha ??= antes.tem; C.poeBanda(q.nome, qual(m)); C.c.banda.obra = 1; const s = C.sala('banda'); if (s.montada && m.n.dentro !== s) s.desmonta();
  m.noFim(() => { m.Q?.fecha(); m.p.aposPose = null; const c = C.c.banda, s = C.sala('banda'); if (c) delete c.obra; if (!s) return; s.fechada = false; if (m.n.dentro === s) { m.n.vista = null; paraRua(m, rua(m), rua(m).yaw); } if (s.montada) s.desmonta(); if (m.d.pronto) return; if (!antes.tem) { C.despoe('banda'); C.c.banda = C.nova('banda'); } else if (antes.q !== c.q || antes.p !== c.p) C.poeBanda(antes.q, antes.p); });
}
// Dentro do quarto, na parte i, com tudo o que já se fez até lá
export async function noQuarto(m, i, P) { emObras(m); const s = await paraSala(m, CASA, rua(m), P); if (m.Q) m.Q.fecha(); const Q = m.Q = new Quarto(m, s, feitoEm(i)); Q.porta = i === 1 ? 1 : 0; Q.passo(0); m.g.fade(1); return Q; }
export const conta = async (m, seg, f) => { let t = 0; await m.espera(dt => { t += dt || 0; f?.(min(1, t / seg), t); return t >= seg; }); };
// Um gesto do corpo até ao fim: quem joga vai ao sítio, vira-se e faz
export async function faz(m, a, yaw, gesto, { vel = 1.5, cada } = {}) { let o; await guiado(m, async G => { await vaiPara(m, G, a, yaw, vel); G.cola(a.x, a.z, yaw, 0); G.yaw = yaw; o = gesto(); G.apos = (b, dt) => { o.passo(b, dt); cada?.(b, dt, o); }; let t = 0; await m.espera(dt => o.feito || (t += dt || 0) > 12); }); return o; }
// Pegar e pousar coisas grandes, de frente para o sítio. a: o ponto onde se põem os pés, mais ou menos
export async function agarra(m, o, a, texto, txt, yaw) { await m.usa(a, texto, 0, { r: 1.25, txt }); m.obj(''); m.largaPeso(); await m.faz(m.maos.pega(o, { yaw })); if (!m.maos.levo) m.maos.ja(o); m.peso = { m: o, como: 'maos', b: m.p.b, c: m.maos }; return o; }
export async function pousa(m, d, a, texto, txt, { yaw = 0, rumo = NORTE, r = 1 } = {}) { await m.usa(a, texto, 0, { r, txt }); m.obj(''); const o = m.peso?.m; if (!o) return null; await m.faz(m.maos.poe(d, { yaw, rumo })); m.peso = null; if (m.maos.o === o) m.maos.larga(); o.position.set(d.x, d.y, d.z); o.rotation.set(0, yaw, 0); o.visible = true; return o; }
// Sons pequenos, no sítio deles
export const som = (m, q, v = 0.2, o) => { const a = m.g.audio, p = o?.position || o || m.p.pos; if (q === 'chapa' || q === 'chave' || q === 'chao') a.golpe?.(q, v, p.x, p.y, p.z); else if (q === 'pano') a.burst?.(0.22, 900, 380, v, 'bandpass', 0.6); else if (q === 'cerdas') a.burst?.(0.15, 2600, 1500, v, 'bandpass', 0.7); else a.ruido?.(q, v); };
export const poeira = (m, x, y, z, n = 3, v = 0.25) => { const f = m.g.fx?.smoke; if (!f) return; for (let i = 0; i < n; i++) { const a = i * 2.1 + x * 7; f.add({ x: x + sin(a) * 0.12, y: y + 0.04, z: z + cos(a) * 0.12, vx: sin(a) * v, vy: 0.12 + (i % 3) * 0.05, vz: cos(a) * v, l: 1.1 + (i % 2) * 0.5, s0: 0.05, s1: 0.34, r: 0.62, g: 0.55, b: 0.43, a: 0.16, grav: -0.01, drag: 1.6 }); } };
// Da mão de um para a mão do outro: quem dá estende-a virada para baixo, quem recebe põe a palma por baixo. dou: é quem joga que dá, e a pessoa
// que recebe. pe: coisa que vai ao alto (uma garrafa), segura pelo meio, à altura pe. alto: a que altura as mãos se encontram; dobra: quanto se chegam
export async function passaMao(m, e, o, { seg = 2.3, dou = false, pe = 0, alto = 1.1, dobra = 0.06 } = {}) {
  const { p } = m, a = atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z), M = V((p.pos.x + e.pos.x) / 2, p.pos.y + alto, (p.pos.z + e.pos.z) / 2), P = V(), D = V(), C = V(), X = V(); let t = 0; e.face = false; e.yaw = a + PI; const onde = (b, y, l, f, h, v) => v.set(b.root.position.x, b.root.position.y + h, b.root.position.z).addScaledVector(F.set(sin(y), 0, cos(y)), f).addScaledVector(L1.set(cos(y), 0, -sin(y)), l), u = () => smooth(0.15, 0.8, t) * (1 - smooth(seg - 0.75, seg - 0.15, t)), passa = () => smooth(1.05, 1.3, t);
  const leva = (c, y) => { o.visible = true; if (pe) { o.position.copy(c).addScaledVector(L1, 0.045).addScaledVector(F, 0.035); o.position.y -= pe; o.rotation.set(0, y, 0); } };
  const da = (b, y) => { const w = u(); onde(b, y, -0.16, 0.2, 1.02, C); X.copy(M).addScaledVector(CIMA, pe ? 0 : 0.045).addScaledVector(F.set(sin(y), 0, cos(y)), -0.05).addScaledVector(L1, pe ? -0.045 : 0); C.lerp(X, w); inclina(b, dobra * w); mao(b, 'D', C, max(0.25, w) * (1 - smooth(seg - 0.3, seg, t)), pe ? P.copy(L1) : P.copy(BAIXO).addScaledVector(F, 0.3), pe ? D.copy(F).addScaledVector(CIMA, 0.1) : D.copy(F).addScaledVector(BAIXO, 0.35), lerp(0.12, 0.6, passa()), true); if (passa() < 0.5) { leva(C, y); if (!pe) { o.position.copy(C).addScaledVector(CIMA, -0.05).addScaledVector(F, 0.05); o.rotation.set(PI / 2, y, 0, 'YXZ'); } } };
  const recebe = (b, y) => { const w = u(); onde(b, y, -0.16, 0.2, 1.0, B); X.copy(M).addScaledVector(CIMA, pe ? 0 : -0.035).addScaledVector(F.set(sin(y), 0, cos(y)), -0.05).addScaledVector(L1, pe ? -0.045 : 0); B.lerp(X, w); inclina(b, max(0.05, dobra) * w); b.bones[4].rotateX(0.22 * w); mao(b, 'D', B, w, pe ? P.copy(L1) : P.copy(CIMA).addScaledVector(F, 0.1), D.copy(F), lerp(0.85, 0.15, passa()), true); if (passa() >= 0.5) { leva(B, y + PI); if (!pe) { o.position.copy(B).addScaledVector(CIMA, 0.03).addScaledVector(F, 0.05); o.rotation.set(PI / 2, y + PI, 0, 'YXZ'); } if (!o.passou) { o.passou = 1; som(m, 'o_fecho', 0.4); } } };
  o.passou = 0; await guiado(m, async G => {
    G.cola(p.pos.x, p.pos.z, a, 0); G.yaw = a; e.aposPose = b => (dou ? recebe : da)(b, e.yaw); G.apos = (b, dt) => { t += dt; (dou ? da : recebe)(b, a); };
    await m.espera(() => t >= seg);
  }); e.aposPose = null; if (e._b) maoLivre(e._b, 'D'); e.face = true;
}
