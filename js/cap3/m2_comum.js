// O que os três caminhos de «O primeiro kumbu» partilham: a carrinha do Sô Adão, quem vai ao lado, a viagem que se pode despachar, e o kumbu que
// passa de uma mão para a outra.
import { soUm } from '../cap1/m3_pecas.js';
import { MACO } from '../cap1/m4_pecas.js';
import { adao, rua } from '../trilhos/comum.js';
import { col, shade } from '../geo.js';
import { clamp, lerp, smooth, wrapAngle } from '../util.js';
import { serve, traz } from '../cap1/cenas.js';
import { passeia } from '../missoes/luz_ajuda.js';
import { cena, passaMao, som } from './m1_comum.js';
const { sin, cos, atan2, abs, hypot, min, max } = Math;
export const TU = 'Tu', NTU = 'Mana Ntumba', ZAU = 'Mano Zau';
// Onde a carrinha espera: à beira da estrada mais perto do quintal. Quem vive no Mussulo atravessa primeiro a baía
export const berma = m => cena(m).berma ||= rua(m, cena(m).q);
export const parado = v => { v.body.setLinvel({ x: 0, y: 0, z: 0 }, true); v.body.setAngvel({ x: 0, y: 0, z: 0 }, true); v.ctl.hand = 1; };
export const estaciona = (m, v, d) => { v.teleport(d.x, m.chao(d.x, d.z) + 0.12, d.z, d.yaw); parado(v); };
export function carrinha(m, d = berma(m), { cor = '#7f97a3', msg = 'A carrinha do Sô Adão ficou em sucata' } = {}) {
  const K = cena(m); if (K.v && !K.v.removed) return K.v; m.g.traffic.desocupa(d.x, d.z, 12); const v = K.v = m.carroEm('pickups', d.x, d.z, cor, { yaw: d.yaw, op: { dirt: 0.45 } }); soUm(m, v); m.cuida(v, msg); v.ctl.hand = 1; return v;
}
// Quem vai connosco, sentado no carro, não está na rua: pedir por ele outra vez não pode criar um segundo
export const noCarro = (m, e) => !!e && m.comp.some(k => k.e === e && k.dentro);
// O Sô Adão anda connosco, a pé e no banco do lado
export function comAdao(m, on = true) { const K = cena(m); if (noCarro(m, K.ad)) { if (on) return K.ad; m.companheiro(K.ad, false); return K.ad; } const e = K.ad && !K.ad.gone ? K.ad : K.ad = adao(m, K.q); /* fora do quintal o chão é o da rua */ e.chao = undefined; e.ty = 0; m.companheiro(e, on); const k = on && m.comp.find(k => k.e === e); if (k) k.quem = e => { K.ad = e; }; return e; }
// Ao volante até d { x, z, yaw }. Quem vai ao lado conversa; longe do destino pode despachar-se a viagem (T)
export async function viagem(m, v, d, { txt, falas, corte = ['Mais tarde'], entra = 'Entra na carrinha do Sô Adão', aviso = 'Volta para a carrinha', r = 6, antes } = {}) {
  const { g, n, p } = m, K = cena(m); let fim = false, vai = false; if (p.car !== v) await m.entra(v, entra); K.kr = d; v.ctl.hand = 0; antes?.();
  if (falas) m.junto((async () => { await m.dorme(1.4); for (const [q, t] of falas) { if (fim || vai) return; await m.fala(q, t); await m.dorme(0.7); } })());
  m.junto((async () => { await m.espera(() => fim || p.car === v && !g.cut && !n.falando && p.st !== 'foot' && m.dist(d) > 110 && n.accao('cap:salta', 'Despachar a viagem', { tecla: 'T', d: -1, sempre: true })); if (fim) return; vai = true; await m.corta(corte, () => estaciona(m, v, d)); v.ctl.hand = 0; })());
  await m.vai(d.x, d.z, { txt, r, carro: v, parar: true, aviso }); fim = true; K.kr = null; v.ctl.hand = 1; await encosta(m, v, d);
}
// Ficou torto ou longe do passeio: se falta pouco, o carro acaba de encostar à vista de todos; se falta muito, encosta-se com o ecrã escuro
export async function encosta(m, v, d) { const dx = v.pos.x - d.x, dz = v.pos.z - d.z, f = sin(d.yaw) * dx + cos(d.yaw) * dz, l = cos(d.yaw) * dx - sin(d.yaw) * dz; if (abs(l) < 0.5 && abs(f) < 1.2 && abs(wrapAngle(atan2(v.fwd.x, v.fwd.z) - d.yaw)) < 0.16) return;
  const w0 = atan2(v.fwd.x, v.fwd.z), dw = wrapAngle(d.yaw - w0), L = hypot(dx, dz); if (L < 4.5 && abs(dw) < 0.8 && abs(l) < 2.6) {
    const x0 = v.pos.x, z0 = v.pos.z, T = 0.7 + max(L * 0.32, abs(dw) * 1.6); let t = 0; v.ctl.hand = 0; v.ctl.throttle = v.ctl.brake = 0;
    await m.espera(dt => { if (v.removed || !dt) return !!v.removed; t += dt; const k = smooth(0, 1, min(1, t / T)), a = atan2(v.fwd.x, v.fwd.z), q = 1 / max(dt, 0.016); v.ctl.steer = clamp(dw * 0.9, -0.6, 0.6) * (k < 0.5 ? 1 : -0.5); v.body.setLinvel({ x: clamp((lerp(x0, d.x, k) - v.pos.x) * q, -5, 5), y: v.body.linvel().y, z: clamp((lerp(z0, d.z, k) - v.pos.z) * q, -5, 5) }, true); v.body.setAngvel({ x: 0, y: clamp(wrapAngle(w0 + dw * k - a) * q, -1.6, 1.6), z: 0 }, true); return t > T + 0.15; });
    v.ctl.steer = 0; if (!v.removed) parado(v); return;
  }
  await m.corta(null, () => estaciona(m, v, d)); }
// Uma grade de plástico, aberta por cima
export const GRADE = cor => g => { const c = col(cor), e = 0.012, w = 0.26, d = 0.18, h = 0.24; g.box(-w, 0, -d, w, e, d, shade(c, 0.8), null, true); for (const [y, a] of [[0.03, 0.05], [0.105, 0.05], [0.18, 0.06]]) { for (const s of [-1, 1]) { g.box(-w, y, min(s * d, s * (d - e)), w, y + a, max(s * d, s * (d - e)), c, null, true); g.box(min(s * w, s * (w - e)), y, -d, max(s * w, s * (w - e)), y + a, d, shade(c, 0.9), null, true); } } for (const x of [-w, w - 0.02]) for (const z of [-d, d - 0.02]) g.box(x, 0, z, x + 0.02, h, z + 0.02, shade(c, 0.86), null, true); };
// Espera que quem joga vá ter com uma destas pessoas ou sítios. L: [{ a, t, via }]. Há uma seta em cada uma
export async function qualDeles(m, L, txt) {
  const M0 = m.M.mark, X = L.map(() => { const o = M0.clone(); o.visible = true; m.g.scene.add(o); return o; }), fora = () => { for (const o of X) o.removeFromParent(); }; m.noFim(fora); cena(m).vias = L; m.obj(txt); let k = -1, t = 0;
  await m.espera(dt => { t += dt || 0; M0.visible = false; let md = 2.3, i = -1; for (const [j, q] of L.entries()) { const e = q.a; X[j].position.set(e.pos.x, e.pos.y, e.pos.z); X[j].scale.set(0.8, 2 + sin(t * 3 + j) * 0.06, 0.8); const d = m.dist(e); if (d < md) { md = d; i = j; } } if (i >= 0 && !m.p.car && m.n.accao(`t:via${i}`, L[i].t, { d: md - 4 })) k = i; return k >= 0; });
  fora(); m.semMarca(); m.obj(''); return L[k];
}
// Um maço de notas que passa da mão de alguém para a de quem joga, e vai para o bolso
export async function paga(m, e, n = 1) { const o = m.coisa(MACO(n), 0, -50, 0); o.visible = false; await passaMao(m, e, o); m.tiraCoisa(o); som(m, 'o_pano', 0.3); }
// Com o que se leva ainda nos braços, vai até ao ponto certo e vira-se
export async function aoSitio(m, a, yaw, vel = 1.4) { const p = m.p; let t = 0; p.preso = false; await m.espera(dt => { t += dt || 0; const x = a.x - p.pos.x, z = a.z - p.pos.z, d = Math.hypot(x, z); if (d > 0.05) p.vaiA = { x: a.x, z: a.z, v: vel }; const w = wrapAngle(yaw - p.yaw); if (d < 0.5) p.yaw += w * Math.min(1, (dt || 0) * 11); return d < 0.08 && abs(w) < 0.1 || t > 2.2; }); }
// O que se leva sai dos braços sem gesto, para outro gesto lhe pegar no mesmo sítio
export function dosBracos(m) { const o = m.peso?.m; m.peso = null; m.maos.larga(); return o; }
export const nosBracos = (m, o) => { m.maos.ja(o); m.peso = { m: o, como: 'maos', b: m.p.b, c: m.maos }; return o; };
// Quem trabalha connosco também carrega, sem se meter à frente. L: por onde passa, em pontos do mundo; longeDe: espera que quem joga saia dali
const longeDe = (m, a, d = 1.9) => { let t = 0; return m.espera(dt => Math.hypot(m.p.pos.x - a.x, m.p.pos.z - a.z) > d || (t += dt || 0) > 6); };
export const atras = (v, lado = 0, mais = 0.46) => { const a = v.world({ x: lado, y: 0, z: v.S.bed[0] - mais }, v.mesh.position.clone()); return { x: a.x, z: a.z }; };
// Vai buscar a coisa o, de onde quer que ela esteja (no chão ou na caixa da carrinha), e fica com ela ao peito
export async function elaPega(m, e, o, a, L, yaw) { await longeDe(m, a); await passeia(m, e, [...L, [a.x, a.z]], 1.45, yaw); m.g.scene.attach(o); traz(m, e, o, 1); await m.dorme(0.8); return o; }
// Arruma na caixa da carrinha aquilo que traz ao peito
export async function elaArruma(m, e, o, v, L, lado, alto = 0, quando) { const a = atras(v, lado); await passeia(m, e, L, 1.3); if (quando) await m.espera(quando); await longeDe(m, a); await passeia(m, e, [[a.x, a.z]], 1.25, atan2(v.fwd.x, v.fwd.z)); await serve(m, e, o, v.world({ x: lado, y: v.S.bed[2] + 0.02 + alto, z: v.S.bed[0] + 0.5 }, v.mesh.position.clone()), atan2(v.fwd.x, v.fwd.z), { larg: 0.26 }); v.mesh.attach(o); }
