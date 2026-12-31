// Caixas de armas: arcas de chapa escondidas em becos de toda a cidade, uma por zona. Cada pessoa abre as suas; o que lá está dentro volta a haver
// passado um quarto de hora. Não é preciso licença nem kumbu: é preciso dar com elas. No mapa têm um desenho próprio enquanto estão cheias.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { R, G } from '../physics.js';
import { smooth, clamp } from '../util.js';
import { ARMA, MUNICAO } from './lista.js';
import { monta } from './modelos.js';
import { gesto } from '../gente/gestos.js';
const REPOE = 900, agora = () => Math.floor(Date.now() / 1000), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// x, z, para onde está virada, arma e o que vem com ela. As mais fortes estão mais longe do centro
const LISTA = [
  [95.6, -583.8, -1.57, 'pacaca'], [-637.9, -590.4, 0.79, 'cunene', 'petardo', 4], [-614, -200.4, -1.57, 'bengo'], [-154.6, 216.9, 1.57, 'bengo'], [177.3, -29.4, 1.57, 'bengo', 'petardo', 4], [-163.2, -317.7, 3.14, 'keve'], [-322.3, 373.7, 1.96, 'bengo'], [496.8, 651.5, 1.18, 'cunene', 'fumo', 1],
  [276.9, 908.3, 2.75, 'bengo'], [512.5, -607.9, 0, 'catumbela'], [787.1, -547, -2.36, 'bengo', 'fumo', 2], [956.9, -430, 3.14, 'lucala'], [546.2, -374.1, 3.14, 'cunene', 'petardo', 6], [719.8, -142.6, 3.14, 'keve'], [772.6, -198.1, 0, 'marimbondo'], [433.7, 993.8, 0, 'cunene'],
  [803.8, 1170.4, 0.79, 'marimbondo'], [849.6, 1442.7, 0, 'lucala', 'maboque', 1], [1245.6, 1327.9, -1.3, 'namibe'], [1343.3, 464.6, 0.79, 'pacaca', 'maboque', 1], [1334.4, 689.3, -1.57, 'bengo'], [1186.9, -513.9, 3.14, 'catumbela'], [1500.5, -188.8, 0.79, 'cunene'], [789.9, -824.9, 0, 'bengo'],
  [1085.3, -655.9, 0, 'quissama'], [1419.2, 1120.8, 1.57, 'cuando', 'maboque', 2], [1076.9, 918.1, 3.14, 'cubango'], [1475.1, -849.4, 3.14, 'moxico', 'maboque', 2], [871.4, -400.8, 3.14, 'cunene'], [-547.8, 477.6, -2.36, 'bengo'], [56.2, 317.6, 1.57, 'cunene'],
];
// Assenta no canto mais baixo do chão que tem por baixo
const chao = (c, x, z, a) => Math.min(...[[0.4, 0.17], [-0.4, 0.17], [0.4, -0.17], [-0.4, -0.17]].map(([l, f]) => c.ground(x + Math.cos(a) * l + Math.sin(a) * f, z - Math.sin(a) * l + Math.cos(a) * f))) + 0.015;
const L = 0.48, H = 0.4, D = 0.22, F = 0.018; let GEO = null;
// A arca: fundo aberto por cima, tampa à parte, com o eixo atrás. +z é a frente
function geo() {
  if (GEO) return GEO; const c = col('#46522f'), c2 = shade(c, 0.6), a = col('#8f938a'), o = col('#d9661f'), b = new GB(), t = new GB();
  b.box(-L, 0.03, -D, L, 0.05, D, c2); for (const s of [-1, 1]) { b.box(s > 0 ? L - F : -L, 0.03, -D, s > 0 ? L : -L + F, H, D, c); b.box(-L, 0.03, s > 0 ? D - F : -D, L, H, s > 0 ? D : -D + F, c); }
  for (const x of [-0.3, 0.3]) { b.box(x - 0.022, 0.02, D, x + 0.022, H, D + 0.008, a); b.box(x - 0.03, H - 0.09, D + 0.008, x + 0.03, H - 0.02, D + 0.022, a); t.box(x - 0.022, 0.05, 0, x + 0.022, 0.058, 2 * D + 0.01, a); }
  b.box(-0.17, 0.15, D, 0.17, 0.25, D + 0.004, o); for (const s of [-1, 1]) { b.tube([[s * (L + 0.004), 0.27, -0.07], [s * (L + 0.035), 0.24, -0.05], [s * (L + 0.035), 0.24, 0.05], [s * (L + 0.004), 0.27, 0.07]], 0.009, 6, a); for (const z of [-1, 1]) b.box(s * (L - 0.05) - 0.04, 0, z * (D - 0.05) - 0.04, s * (L - 0.05) + 0.04, 0.03, z * (D - 0.05) + 0.04, c2); }
  t.box(-L - 0.008, 0, -0.006, L + 0.008, 0.05, 2 * D + 0.01, c, null, true); t.box(-L + 0.02, -0.006, 0.02, L - 0.02, 0, 2 * D - 0.02, c2, null, true); return GEO = { b: b.build(), t: t.build() };
}

export class Caixas {
  constructor(A) { this.A = A; const g = this.g = A.g, n = g.n; this.L = LISTA.map(([x, z, yaw, id, mais, q], i) => ({ i, x, z, y: chao(g.city, x, z, yaw), yaw, id, mais, q, t: 0 })); this.t = 0; this.tem = new Set(); for (const c of this.L) n.marca('caixa:' + c.i, { x: c.x, z: c.z, letra: 'A', simb: 'arma', cor: '#5b6b2a', nome: `Caixa de armas · ${ARMA[c.id].nome}`, longe: 200, quando: () => this.cheia(c) }); }
  cheia(c) { return agora() - c.t >= REPOE; }
  get total() { return this.L.length; }
  guarda() { const t = {}, a = agora(); for (const c of this.L) if (a - c.t < REPOE) t[c.i] = c.t; return this.tem.size || Object.keys(t).length ? [[...this.tem], t] : undefined; }
  carrega(o) { const a = agora(), q = Array.isArray(o) ? o : []; this.tem = new Set((Array.isArray(q[0]) ? q[0] : []).filter(i => Number.isInteger(i) && this.L[i])); for (const c of this.L) { c.t = clamp(+q[1]?.[c.i] || 0, 0, a); this.tira(c); } }
  // ---------- Pôr e tirar da rua ----------
  poe(c) {
    const g = this.g, q = geo(), o = c.o = new THREE.Group(), m = new THREE.Mesh(q.b, g.M.prop), t = c.tp = new THREE.Mesh(q.t, g.M.prop); t.position.set(0, H, -D); for (const k of [m, t]) { k.castShadow = k.receiveShadow = true; o.add(k); } o.position.set(c.x, c.y, c.z); o.rotation.y = c.yaw; g.scene.add(o); c.k = c.quer = this.cheia(c) ? 0 : 1; this.tampa(c); if (this.cheia(c)) this.recheia(c);
    const b = c.b = g.phys.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(c.x, c.y + H / 2, c.z).setRotation({ x: 0, y: Math.sin(c.yaw / 2), z: 0, w: Math.cos(c.yaw / 2) })); g.phys.world.createCollider(R.ColliderDesc.cuboid(L, H / 2 + 0.02, D).setCollisionGroups(G.STATIC), b);
  }
  recheia(c) { const m = c.m = monta(this.g, c.id); if (!m) return; const s = Math.min(1, 0.84 / (ARMA[c.id].longa ? 1.05 : 0.3)); m.scale.setScalar(s); m.rotation.set(0, Math.PI / 2, Math.PI / 2, 'YXZ'); m.position.set(ARMA[c.id].longa ? -0.12 : -0.04, 0.26, 0.02); c.o.add(m); }
  tira(c) { if (!c.o) return; c.o.removeFromParent(); this.g.phys.world.removeRigidBody(c.b); c.o = c.b = c.m = c.tp = null; }
  tampa(c) { c.tp.rotation.x = -smooth(0, 1, c.k) * 1.28; }
  // ---------- Abrir ----------
  abre(c) {
    const g = this.g, A = this.A, a = ARMA[c.id], n = g.n, P = g.player; if (!this.cheia(c)) return; if (A.inv[c.id] && A.mun[a.mun] >= MUNICAO[a.mun].max && !(c.mais && A.conta(c.mais) < ARMA[c.mais].max)) { g.hud.toast('Já não levas mais munição', 'alerta'); return; }
    if (A.id !== 'maos') A.escolhe('maos', 1); c.t = agora(); c.quer = 1; P.yaw = Math.atan2(c.x - P.pos.x, c.z - P.pos.z); gesto(g, 'apanha', { seg: 1.5, alvo: { x: c.x, y: c.y + 0.42, z: c.z } }); g.audio.porta?.('cofre', c.x, c.y + 0.4, c.z);
    n.daqui(0.85, () => { if (g.dying || g.state !== 'play') { c.t = 0; return; } const nova = !A.inv[c.id], q = A.da(c.id, a.pente * 2), e = c.mais ? A.da(c.mais, c.q) : 0; c.m?.removeFromParent(); c.m = null; this.tem.add(c.i); g.stats.caixasArmas = this.tem.size; const gz = n.m.roubos?.da('gazua') ? ' e uma gazua' : ''; const mais = e ? ` e ${e} ${c.mais === 'petardo' ? (e > 1 ? 'petardos' : 'petardo') : c.mais === 'maboque' ? (e > 1 ? 'maboques' : 'maboque') : e > 1 ? 'latas de fumo' : 'lata de fumo'}` : ''; g.hud.toast(nova ? `${a.nome}, ${a.pente * 2} tiros${mais}${gz}` : `${q} de munição${mais}${gz}`, 'bom'); g.audio.tiro('recarga', c.x, c.y + 0.6, c.z); if (nova && !n.dentro) n.daqui(0.7, () => { if (A.id === 'maos' && !P.car) A.escolhe(c.id); }); n.avisa('caixaArmas', c.i); g.save(); });
  }
  update(dt) {
    const g = this.g, P = g.player, p = P.pos, f = g.focus; if ((this.t -= dt) <= 0) { this.t = 0.4; for (const c of this.L) { const d = Math.hypot(c.x - f.x, c.z - f.z); if (!c.o && d < 90 && !g.n.dentro) this.poe(c); else if (c.o && d > 115) this.tira(c); else if (c.o && !c.m && c.quer && d > 30 && this.cheia(c)) { c.quer = 0; this.recheia(c); } } }
    for (const c of this.L) { if (!c.o) continue; if (c.k !== c.quer) { c.k = clamp(c.k + Math.sign(c.quer - c.k) * dt * 2.4, 0, 1); this.tampa(c); } if (P.car || !this.cheia(c)) continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < 1.7 && Math.abs(c.y - p.y) < 1.2 && g.n.accao('caixa' + c.i, `Abrir a caixa · ${ARMA[c.id].nome}`, { d: d * 0.4 })) this.abre(c); }
  }
}
