// Notas ao vento: um punhado de kumbu atirado da janela. Voam, rodopiam, pousam na rua e somem-se ao fim de uns segundos;
// quem anda por perto larga o que está a fazer e corre a apanhá-las. Só enfeite e distracção: ninguém fica rico com isto.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { POSE } from '../gente/poses.js';
const { sin, cos, hypot, random, max, min, PI } = Math, CORES = ['#6fa37a', '#c08a55', '#a86f8c'], N = 26, DURA = 9, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
let GEO = null;
const geo = () => GEO ||= CORES.map(c => { const b = new GB(); b.box(-0.1, 0, -0.045, 0.1, 0.004, 0.045, col(c), null, true); b.box(-0.035, -0.001, -0.03, 0.035, 0.005, 0.03, col('#efe6cf'), null, true); return b.build(); });
const GRITA = ['Kumbu!', 'É dinheiro!', 'Apanha, apanha!', 'Xé, notas!', 'Está a chover kumbu!', 'Essa é minha!'];

// De onde: { x, y, z }; vel: velocidade de quem atira. chao(x, z) dá a altura do chão
export function atira(g, de, vel = { x: 0, z: 0 }, { chama = 22, quantos = 6 } = {}) {
  const L = [], X = (g.fx.extra ||= []), chao = (x, z) => g.city.ground(x, z), malhas = geo().map(k => { const m = new THREE.InstancedMesh(k, g.M.prop, N); m.frustumCulled = false; m.count = N; g.scene.add(m); return m; }); let t = 0;
  for (let i = 0; i < N * CORES.length; i++) { const a = random() * 2 * PI, f = 1 + random() * 3.2; L.push({ x: de.x, y: de.y, z: de.z, vx: vel.x * 0.35 + cos(a) * f, vy: 2 + random() * 3.4, vz: vel.z * 0.35 + sin(a) * f, a: random() * 6.3, r: 3 + random() * 6, f: random() * 6.3, k: i % CORES.length, no: false }); }
  const corre = [], passo = (_, dt) => {
    t += dt; const j = [0, 0, 0]; for (const o of L) {
      if (!o.no) { const k = Math.exp(-1.7 * dt); o.vx *= k; o.vz *= k; o.vy = max(o.vy - 7 * dt, -1.15 - 0.5 * sin(o.f + t * 5)); o.x += (o.vx + sin(o.f + t * 3.1) * 0.9) * dt; o.z += (o.vz + cos(o.f + t * 2.7) * 0.9) * dt; o.y += o.vy * dt; const y = chao(o.x, o.z) + 0.02; if (o.y < y && o.vy < 0) { o.y = y; o.no = true; } }
      const s = t > DURA - 1 ? max(0.001, DURA - t) : 1; E.set(o.no ? 0 : sin(o.f + t * o.r) * 1.2, o.a + (o.no ? 0 : t * o.r * 0.4), o.no ? 0 : cos(o.f + t * o.r * 0.8) * 1.2); M4.compose(P.set(o.x, o.y, o.z), Q.setFromEuler(E), S.setScalar(s)); malhas[o.k].setMatrixAt(j[o.k]++, M4);
    } for (const m of malhas) m.instanceMatrix.needsUpdate = true; if (t >= DURA) tira();
  }, tira = () => { const i = X.indexOf(passo); if (i < 0) return; X.splice(i, 1); for (const m of malhas) { g.scene.remove(m); m.dispose(); } for (const e of corre) if (!e.gone && e.ia === e.kumbu) { e.ia = null; e.wt = 1.5; e.t = 0; } };
  X.push(passo); g.audio.burst?.(0.35, 3200, 1400, 0.12, 'highpass');
  // Os que estão por perto e não têm mais que fazer
  const D = de, perto = g.peds.emRedor(D.x, D.z, chama, []).filter(e => e.st !== 'rag' && !e.friend && !e.keep && !e.ia && !e.intocavel && !e.crianca && !e.sala && !e.senta).sort((a, b) => hypot(a.pos.x - D.x, a.pos.z - D.z) - hypot(b.pos.x - D.x, b.pos.z - D.z)).slice(0, quantos);
  perto.forEach((e, i) => { const o = L[(i * 11 + 5) % L.length]; e.st = 'idle'; e.wt = 1e9; e.face = false; e.kumbu = e.ia = () => { const dx = o.x - e.pos.x, dz = o.z - e.pos.z, d = hypot(dx, dz); if (d < 0.7 && o.no) { if (!e.apanhou) { e.apanhou = true; e.gesto?.(POSE.apanha ?? POSE.ajoelha, 2.2); } return { sp: 0, yaw: Math.atan2(dx, dz), k: 6 }; } return { tx: dx, tz: dz, sp: min(4.2, 1.2 + d), k: 7 }; }; e.apanhou = false; corre.push(e); if (i < 3) g.vida?.fala?.diz(e, GRITA[(random() * GRITA.length) | 0], 2.2); });
  return { tira, perto, get vivo() { return t < DURA; } };
}
