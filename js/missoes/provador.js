// O Guarda Bonifácio prova tudo o que entra na Comarca: leva à boca com a mão, mastiga, abana-se com as duas quando arde e acaba com a
// cabeça no barril. Serve à fuga antiga (fuga.js) e ao capítulo 2 (cap2/m1_visita.js).
import * as THREE from 'three';
import { col } from '../geo.js';
import { mao } from '../gente/maos.js';
import { smooth } from '../util.js';
import { passeia } from './luz_ajuda.js';
const { PI, sin, cos, min, random } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), LESTE = PI / 2;
// Prova com a mão, como se come o funge (tigela, boca, mastiga), e depois abana a boca com as duas
const F0 = V(), L0 = V(), A0 = V(), A1 = V(), P1 = V(), D1 = V(), BO = V(), rumoDe = b => { const y = b.root.rotation.y; F0.set(sin(y), 0, cos(y)); L0.set(cos(y), 0, -sin(y)); }, eixo = (o, f, l, u) => o.set(F0.x * f + L0.x * l, u, F0.z * f + L0.z * l).normalize();
export const prova = (m, e, T) => { let t = 0; const bola = m.coisa(g => g.sphere(0, 0, 0, 0.021, 0.019, 0.021, col('#e9dcc0'), null, 8, 6), 0, 0, 0); bola.position.set(0.03, -0.152, 0.014); (e.b || e._b)?.bones[10].add(bola); e.aposPose = (b, dt) => { t += dt; rumoDe(b); const v = smooth(0.45, 0.95, t), d = smooth(1.45, 1.95, t); b.bones[1].rotateX(0.2 * (1 - v)); if (t > 1.25) { bola.visible = false; b.bones[4].rotateX(sin(t * 15) * 0.04 * (1 - smooth(2.7, 3.2, t))); } b.bones[4].localToWorld(BO.set(0, 0.05, 0.125)); eixo(D1, 0.8 - 1.3 * v, 0.1 + 0.62 * v, -0.6 + 1.0 * v); eixo(P1, -0.2 - 0.5 * v, 0.4 - 0.55 * v, -0.75 + 1.05 * v); A0.set(T.x, T.y, T.z).lerp(BO, v).addScaledVector(D1, -0.1); A0.y += sin(v * PI) * 0.06; const r = b.root.position; A1.set(r.x + F0.x * 0.3 - L0.x * 0.13, r.y + 1.1, r.z + F0.z * 0.3 - L0.z * 0.13); mao(b, 'D', A0.lerp(A1, d), smooth(0, 0.2, t), P1, D1, 0.8); }; };
export const abana = e => { let t = 0; e.aposPose = (b, dt) => { t += dt; rumoDe(b); const w = smooth(0, 0.15, t); b.bones[4].rotateY(sin(t * 13) * 0.17 * w); b.bones[1].rotateX(-0.07 * w); b.bones[4].localToWorld(BO.set(0, 0.03, 0.115)); for (const [q, s] of [['D', -1], ['E', 1]]) { const k = sin(t * 23 + s); A0.copy(BO).addScaledVector(F0, 0.15 + 0.035 * k).addScaledVector(L0, s * 0.1); A0.y += -0.07 + 0.05 * k; mao(b, q, A0, w, eixo(P1, -0.85, -s * 0.3, -0.2), eixo(D1, 0.12, -s * 0.5, 0.85), 0.9); } }; };
// Cabeça no barril: dobra-se pela cintura e fica
export const mergulha = (m, e) => { let k = 0; e.yaw = LESTE; e.aposPose = b => { k = min(1, k + 0.05); const s = sin(m.g.time * 7) * 0.05 * k; b.bones[1].rotation.x += 0.8 * k + s; b.bones[2].rotation.x += 0.55 * k; b.bones[4].rotation.x += 0.35 * k; }; };
// O gindungo a fazer efeito: primeiro vapor pelas orelhas, depois corre pela rota até ao barril B = { x, y, z } e mete lá a cabeça
export function ardor(m, e, B, rota) {
  const g = m.g, X = g.fx.extra ||= []; let fogo = 1; const fumo = (x, y, z, o) => g.fx.smoke.add({ x, y, z, vx: 0, vz: 0, r: 0.95, g: 0.94, b: 0.92, ...o }), f = (_, dt = 0.016) => {
    if (e.gone) return; if (fogo === 1) { for (const s of [-1, 1]) if (random() < dt * 34) fumo(e.pos.x + s * 0.12 * cos(e.yaw), e.pos.y + 1.63, e.pos.z - s * 0.12 * sin(e.yaw), { vx: s * (0.7 + random() * 0.4) * cos(e.yaw), vz: -s * 0.7 * sin(e.yaw), vy: 0.5, l: 0.55, s0: 0.03, s1: 0.24, a: 0.5, drag: 1.6 }); }
    else if (fogo === 3) { if (random() < dt * 1.6) { g.fx.splash({ x: B.x, y: B.y + 0.92, z: B.z }, 4, 0.22); g.audio.ruido?.('o_agua', 0.4); } } else if (random() < dt * 22) fumo(e.pos.x, e.pos.y + 1.72, e.pos.z, { vy: 1.1, l: 0.7, s0: 0.1, s1: 0.55, a: 0.4, drag: 1 });
  }, para = () => { const i = X.indexOf(f); if (i >= 0) X.splice(i, 1); }; X.push(f); m.noFim(para); abana(e); g.audio.voz?.('susto', e.pos.x, e.pos.y + 1.6, e.pos.z, 0.2);
  return { corre: async vel => { fogo = 2; e.aposPose = null; g.audio.voz?.('susto', e.pos.x, e.pos.y + 1.6, e.pos.z, 0.4); await passeia(m, e, rota, vel || 5.2); fogo = 3; mergulha(m, e); }, para: () => { para(); e.aposPose = null; } };
}
