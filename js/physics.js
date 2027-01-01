// Mundo Rapier + registo de objectos + eventos de impacto.
import RAPIER from '../vendor/rapier.js';
export const R = RAPIER;
const g = (m, f) => ((m << 16) | f) >>> 0;
export const G = { STATIC: g(1, 0xffff), VEH: g(2, 0xffff), PROP: g(4, 0xffff), CHAR: g(8, 1 | 2 | 4), RAG: g(16, 1 | 2 | 4 | 16), /* carro a desempatar um cruzamento: só bate no que é fixo */ FANT: g(32, 1 | 4), /* o vão da caixa aberta de uma pickup: só existe para os outros carros, que assim não lhe entram lá para dentro */ MIOLO: g(64, 2), RAY_WHEEL: g(0xffff, 1 | 2), RAY_CAM: g(0xffff, 1), RAY_ALL: g(0xffff, 1 | 2 | 4 | 16), RAY_STATIC: g(0xffff, 1) };
/* o passo certo; as máquinas lentas andam a metade (passo()) */
export const DT = 1 / 120;

export class Physics {
  static async create() { await RAPIER.init(); return new Physics(); }
  constructor() { this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); this.world.timestep = DT; /* Sem corpos moles: evita que o Rapier percorra todos os colisores da cidade em cada passo */ this.world.mapNewSoftBodies = () => {}; /* O mesmo ao tirar um corpo: os colisores dele já saem um a um da lista, e voltar a ver os 26 mil da cidade parava o jogo cada vez que alguém se levantava do chão ou um carro saía da rua */ this.world.colliders.unmapRemovedColliders = () => {}; this.events = new RAPIER.EventQueue(true); this.owner = new Map(); this.impact = null; this.dt = DT; this.acc = 0; this.alpha = 0; this.steps = 0; this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); }
  passo(d) { this.dt = this.world.timestep = d; }
  own(col, o) { this.owner.set(col.handle, o); }
  disown(col) { this.owner.delete(col.handle); }
  cast(ox, oy, oz, dx, dy, dz, max, groups = G.RAY_STATIC, body = null, normal = false) { const r = this.ray; r.origin.x = ox; r.origin.y = oy; r.origin.z = oz; r.dir.x = dx; r.dir.y = dy; r.dir.z = dz; return normal ? this.world.castRayAndGetNormal(r, max, true, undefined, groups, undefined, body || undefined) : this.world.castRay(r, max, true, undefined, groups, undefined, body || undefined); }
  step() {
    this.world.step(this.events); this.steps++;
    this.events.drainContactForceEvents(e => { const h1 = e.collider1(), h2 = e.collider2(), a = this.owner.get(h1), b = this.owner.get(h2); if (!a && !b) return; const f = e.totalForceMagnitude(), c1 = this.world.getCollider(h1), c2 = this.world.getCollider(h2); if (!c1 || !c2) return; let P = null, Nn = null;
      this.world.contactPair(c1, c2, (m, fl) => { if (P || !m.numSolverContacts()) return; const p = m.solverContactPoint(0), n = m.normal(); if (p) { P = { x: p.x, y: p.y, z: p.z }; const s = fl ? -1 : 1; Nn = { x: n.x * s, y: n.y * s, z: n.z * s }; } }); /* o último dado é o colisor parado em que se bateu, se houver */ if (P) this.impact?.(a, b, f * this.dt, P, Nn, a && b ? -1 : a ? h2 : h1); });
  }
}
