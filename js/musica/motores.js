// Motores, pneus, vento, buzinas e sirenes. Cada motor foi gravado parado, a meia rotação e em alta: a rotação passa de uma gravação
// para a seguinte e só acerta a velocidade no meio, para não soar a fita acelerada. A carga abre o som.
import { clamp, lerp } from '../util.js';

// l gravações [som, rotação a que foi gravada], r0/r1 rotação mínima e máxima, g volume, lp filtro sem e com carga, raio até onde se ouve; lento: hélices e pedais, sem caixa
export const MOTOR = {
  carro: { l: [['e_carro_r', 950], ['e_carro', 2000], ['e_carro_a', 3800]], r0: 780, r1: 6400, g: 0.95, lp: [1500, 9000], raio: 62, ad: 0.05 },
  desportivo: { l: [['e_desp_r', 900], ['e_desp', 2900], ['e_desp_a', 5600]], r0: 950, r1: 8300, g: 1.1, lp: [1800, 11000], raio: 95, ad: 0.09, turbo: 0.55, estala: 1 },
  velho: { l: [['e_velho_r', 850], ['e_velho', 2300]], r0: 720, r1: 5000, g: 0.8, lp: [1600, 8000], raio: 70, treme: 0.02, ad: 0.04 },
  camiao: { l: [['e_diesel_r', 740], ['e_diesel_a', 2100]], r0: 560, r1: 2500, g: 1.05, lp: [1200, 7000], raio: 95, turbo: 1, ar: 1 },
  autocarro: { l: [['e_diesel_r', 740], ['e_diesel_a', 2100]], r0: 600, r1: 2700, g: 0.9, lp: [1000, 6000], raio: 85, turbo: 0.6, ar: 1 },
  mota: { l: [['e_mota_r', 1400], ['e_mota', 4000], ['e_mota_a', 7500]], r0: 1350, r1: 8800, g: 0.95, lp: [2000, 10000], raio: 70, treme: 0.015 },
  barco: { l: [['e_barco', 2400]], r0: 1300, r1: 4300, g: 0.75, lp: [1200, 7000], raio: 130, agua: 1 },
  jetski: { l: [['e_mota_r', 1400], ['e_mota', 4000], ['e_mota_a', 7500]], r0: 1450, r1: 7200, g: 0.8, lp: [1400, 6500], raio: 110, agua: 1 },
  heli: { l: [['e_rotor', 1]], lento: [0.6, 1.05], g: 1.5, lp: [2600, 8000], raio: 460 },
  aviao: { l: [['e_aviao', 1]], lento: [0.6, 1.4], g: 1.2, lp: [2000, 8000], raio: 620 },
  bicicleta: { l: [['e_bici', 1]], lento: [0.4, 1.6], g: 0.12, lp: [9000, 9000], raio: 15, livre: 1 },
  electrico: { l: [['e_electrico', 1]], lento: [0.5, 1.5], g: 0.25, lp: [4000, 9000], raio: 26 },
};
const DE = { sport: 'desportivo', candongo: 'velho', pickup: 'velho', camiao: 'camiao', autocarro: 'autocarro', bus: 'autocarro', mota: 'mota', moto: 'mota', barco: 'barco', jetski: 'jetski', heli: 'heli', aviao: 'aviao', bicicleta: 'bicicleta', bici: 'bicicleta' };
const tipoDe = v => { const t = v.som?.tipo; if (t && MOTOR[t]) return t; return v.boat ? 'barco' : DE[v.kind] || (v.sp !== undefined && !v.S ? 'mota' : 'carro'); };
// Buzinas: gravação, velocidade e volume; cada carro tem a sua altura. A do barco é a sirene de nevoeiro, que toca uma vez até ao fim
const BUZINA = { carro: ['z_carro', 1, 0.8], desportivo: ['z_carro', 1.14, 0.75], velho: ['z_carro', 0.88, 0.85], camiao: ['z_camiao', 0.82, 1.1], autocarro: ['z_camiao', 0.95, 1], mota: ['z_mota', 1.22, 0.5], jetski: ['z_mota', 1.34, 0.5], electrico: ['z_carro', 1.08, 0.7], aviao: ['z_camiao', 1.05, 0.7], heli: ['z_camiao', 1.05, 0.7] };
const semente = v => v._sm ??= (() => { let h = 0; for (const c of String(v.id ?? v.plate ?? Math.random())) h = h * 31 + c.charCodeAt(0) | 0; return ((h >>> 0) % 1000) / 1000; })();

// Uma voz de motor: até três gravações → filtro → volume → lado
class Voz {
  constructor(A, max = 3) { const C = A.ctx; this.A = A; this.max = max; this.f = C.createBiquadFilter(); this.f.type = 'lowpass'; this.f.Q.value = 0; this.g = C.createGain(); this.g.gain.value = 0; this.p = C.createStereoPanner(); this.f.connect(this.g).connect(this.p); this.k = []; this.tipo = ''; this.v = null; this.calo = 0; }
  veste(tipo) {
    if (this.tipo === tipo && this.k.length) return true; const A = this.A, T = MOTOR[tipo], L = T.l.length > this.max ? (this.max === 1 ? [T.l[T.l.length >> 1]] : T.l.slice(0, this.max)) : T.l, B = A.banco.m; let falta = 0; for (const [n] of L) if (!B.has(n)) falta = 1; if (falta) { A.forja.pede(L.map(q => q[0]), true); return false; }
    this.despe(); for (const [n, base] of L) { const q = B.get(n), s = A.ctx.createBufferSource(), g = A.ctx.createGain(), [a, b] = q.l; s.buffer = q.b; s.loop = true; s.loopStart = a; s.loopEnd = b; g.gain.value = 0; s.connect(g).connect(this.f); s.start(0, a + Math.random() * (b - a)); this.k.push({ s, g, base }); } this.tipo = tipo; return true;
  }
  // Rotação (ou velocidade, nas hélices) e afinação: escolhe as duas gravações vizinhas e quanto se ouve de cada uma
  roda(R, afina, t) {
    const K = this.k, S = this.A.S, n = K.length; let i = 0; while (i < n - 1 && R >= K[i + 1].base) i++; const a = K[i], b = K[i + 1], x = b && R > a.base ? Math.log(R / a.base) / Math.log(b.base / a.base) : 0, m = clamp((x - 0.2) / 0.6, 0, 1) * Math.PI / 2;
    for (let j = 0; j < n; j++) { const k = K[j], v = j === i ? Math.cos(m) : j === i + 1 ? Math.sin(m) : 0; S(k.g.gain, v < 0.002 ? 0 : v, t); if (v > 0.002) { const r = R / k.base; S(k.s.playbackRate, clamp(n > 1 ? r : r ** 0.8, 0.5, 2.1) * afina, t); } }
  }
  despe() { for (const k of this.k) { try { k.s.stop(); } catch { /* ainda não tinha começado */ } k.s.disconnect(); k.g.disconnect(); } this.k.length = 0; this.tipo = ''; }
}

export class Motores {
  constructor(A) {
    this.A = A; this.eu = new Voz(A, 3); this.eu.p.connect(A.out); this.eu.p.connect(A.ecoE); this.v = Array.from({ length: A.fraco ? 2 : 4 }, () => { const x = new Voz(A, A.fraco ? 1 : 2); x.p.connect(A.fora); return x; }); this.t = 0; this.L = []; this.turbo = 0; this.carga = 0; this.marcha = 0; this.rot = 0; this.fulgor = 0; this.arranque = 0;
    const laco = (n, tipo, f, q, bus = A.out) => A.laco(n, tipo, f, q, bus); this.chia = laco('p_chia', 'highpass', 200, 0); this.terra = laco('p_terra', 'lowpass', 6000, 0); this.rola = laco('p_rola', 'lowpass', 1500, 0); this.agua = laco('p_agua', 'lowpass', 3000, 0); this.vento = laco('p_vento', 'lowpass', 900, 0); this.ad = laco('p_vento', 'bandpass', 900, 0.7);
    // buzinas do jogador e sirene mais próxima
    this.buz = {}; for (const n of ['z_carro', 'z_camiao', 'z_mota']) this.buz[n] = laco(n, 'lowpass', 12000, 0); this.sir = laco('r_sirene', 'lowpass', 9000, 0, A.fora); this.sp_ = {};
    this.heli = { pos: null, som: { tipo: 'heli', rot: 0.85, carga: 0.5 } };
  }
  // Escolhe os motores que se ouvem: os mais fortes no sítio de quem ouve, sem ordenar a cidade toda
  escolhe(g) {
    const A = this.A, pv = g.player?.car, E = A.ouve, L = this.L, max = this.v.length; let n = 0; const ve = v => { if (v === pv || v.dead || v.removed) return; const p = v.rp || v.pos; if (!p) return; const T = MOTOR[tipoDe(v)], dx = p.x - E.x, dy = p.y - E.y, dz = p.z - E.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > T.raio * T.raio) return; const k = T.g / (1 + d2 / (T.raio * T.raio * 0.03)) * (this.v.some(x => x.v === v) ? 1.25 : 1); let i = n; while (i > 0 && L[i - 1].k < k) i--; if (i >= max) return; if (n < max) { L[n] ||= {}; n++; } const u = L[n - 1]; for (let j = n - 1; j > i; j--) L[j] = L[j - 1]; L[i] = u; u.v = v; u.k = k; };
    for (const v of g.vehicles) if (v.driver && (v.som || v.rpm > 100 || v.remoto || v.boat)) ve(v); if (g.motos) for (const m of g.motos) ve(m); for (const f of A.fontes) ve(f); const h = g.police?.heli; if (h?.on) { this.heli.pos = h.pos; ve(this.heli); }
    for (const x of this.v) { let fica = 0; for (let i = 0; i < n; i++) if (L[i].v === x.v) fica = 1; if (!fica) x.v = null; } for (let i = 0; i < n; i++) { const v = L[i].v; let tem = 0; for (const x of this.v) if (x.v === v) tem = 1; if (tem) continue; for (const x of this.v) if (!x.v && !(x.calo > 0)) { x.v = v; x.novo = 1; break; } }
  }
  // Rotação e carga de um veículo qualquer, 0..1
  le(v, T) { const s = v.som; let rot = s?.rot, carga = s?.carga; if (rot === undefined) rot = v.rpm > 0 && v.S?.red ? (v.rpm - 700) / (v.S.red - 700) : v.boat ? Math.abs(v.power || 0) : v.sp !== undefined ? v.sp / 17 : (v.speed || 0) / 32; if (carga === undefined) carga = v.load ?? (v.boat ? Math.abs(v.power || 0) : v.sp !== undefined ? 0.35 + 0.4 * clamp(v.sp / 12, 0, 1) : 0.4); this.r_ = clamp(rot, 0, 1.08); this.c_ = clamp(carga, 0, 1); this.R_ = T.lento ? lerp(T.lento[0], T.lento[1], this.r_) : T.r0 + this.r_ * (T.r1 - T.r0); this.a_ = 0.5 + 0.5 * this.A.lento; }
  update(dt, g) {
    const A = this.A, S = A.S, pv = g.player?.car, para = g.paused || g.state !== 'play' && g.state !== 'menu', E = A.ouve, t = g.time; this.t -= dt; if (this.t < 0) { this.t = 0.16; if (!para) this.escolhe(g); }
    // Os outros
    for (const x of this.v) {
      if (x.calo > 0) { x.calo -= dt; if (x.calo <= 0 && !x.v) x.despe(); } const v = x.v; if (!v || para) { if (x.som) { S(x.g.gain, 0, 0.06); x.som = 0; x.calo = 0.4; } continue; } const tp = tipoDe(v), T = MOTOR[tp]; if (!x.veste(tp)) continue; const p = v.rp || v.pos, dx = p.x - E.x, dy = p.y - E.y, dz = p.z - E.z, d = Math.hypot(dx, dy, dz) + 0.01; this.le(v, T); const vr = x.novo ? 0 : clamp((d - (x.d || d)) / Math.max(dt, 0.008), -60, 60); x.vr = x.novo ? 0 : lerp(x.vr || 0, vr, 0.25); x.d = d;
      const k = A.longe(d, T.raio), treme = T.treme ? 1 + Math.sin(t * 23 + semente(v) * 50) * T.treme * (1 - this.r_) : 1, afina = this.a_ * (0.94 + semente(v) * 0.12) * treme * 343 / (343 + x.vr); x.roda(this.R_, afina, 0.05); S(x.f.frequency, Math.min(lerp(T.lp[0], T.lp[1], 0.25 + this.c_ * 0.6) * (0.75 + 0.5 * this.r_), A.ar(d)), 0.08); S(x.g.gain, T.g * 0.7 * (T.livre ? this.r_ > 0.05 && this.c_ < 0.1 ? 1 : 0 : 0.3 + 0.4 * this.c_ + 0.35 * this.r_) * k, x.novo ? 0.2 : 0.07); S(x.p.pan, A.lado(dx, dz, d), 0.06); x.som = 1; x.novo = 0;
    }
    this.meu(dt, g, pv, para); this.sirene(dt, g, para);
  }
  // O motor de quem conduz, com caixa, turbo, escape, pneus e vento
  meu(dt, g, pv, para) {
    const A = this.A, S = A.S, x = this.eu, mudo = para ? 0 : 1, sp = pv ? pv.speed ?? Math.abs(pv.vel?.length?.() || 0) : 0, t = g.time; this.arranque = Math.max(0, this.arranque - dt);
    if (pv && !pv.dead) {
      const tp = tipoDe(pv), T = MOTOR[tp]; if (x.veste(tp)) {
        this.le(pv, T); let rot = this.r_, carga = this.c_, R = this.R_; if (this.arranque > 0.32) { S(x.g.gain, 0, 0.02); } else {
          if (this.arranque > 0) { const k = this.arranque / 0.32; R *= 1 + 0.9 * k * k; carga = Math.max(carga, 0.5 * k); } const corte = pv.contacts === 0 && carga > 0.5 && rot > 0.97 ? (Math.sin(t * 90) > 0 ? 0.35 : 1) : 1, treme = T.treme ? 1 + Math.sin(t * 21) * T.treme * (1 - rot) : 1; this.dip = Math.max(0, (this.dip || 0) - dt * 7); const nit = pv.nitroOn ? 1.06 : 1;
          x.roda(R * nit, this.a_ * treme, 0.028); S(x.f.frequency, lerp(T.lp[0], T.lp[1], carga * 0.85 + 0.15 * rot) * (0.7 + 0.6 * rot) * (A.dentroCarro ? 0.62 : 1), 0.045); S(x.g.gain, T.g * (T.livre ? (sp > 0.6 && carga < 0.1 ? 1 : 0) : (0.25 + 0.45 * carga + 0.3 * rot) * (1 - 0.55 * this.dip) * corte) * mudo * (g.player.cam?.mode === 2 ? 0.8 : 0.72), 0.04); x.som = 1;
        }
        this.ad.vol((T.ad || 0) * 6 * carga * (0.3 + rot) * mudo, 0.05); this.ad.corte(380 + rot * 1100, 0.05);
        // turbo: enche devagar com carga e rotação, sopra quando se larga
        if (T.turbo) { const q = carga * clamp(rot * 1.6, 0, 1); this.turbo += (q - this.turbo) * Math.min(1, dt * (q > this.turbo ? 2.2 : 7)); if (this.carga > 0.55 && carga < 0.25 && this.turbo > 0.45 && !para) A.toca('m_turbo', { v: 0.2 * this.turbo * T.turbo, r: 0.9 + Math.random() * 0.2 }); }
        if (T.estala && this.carga > 0.6 && carga < 0.15 && rot > 0.55 && !para) { const n = 1 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) A.toca('m_estalo', { v: 0.16 + Math.random() * 0.2, r: 0.8 + Math.random() * 0.5, quando: 0.05 + i * (0.06 + Math.random() * 0.09), eco: 0.5 }); }
        if (pv.shifted) { pv.shifted = 0; if (!T.lento) { this.dip = 1; A.toca('m_caixa', { v: T.ar ? 0.34 : 0.2, r: T.ar ? 0.7 : 0.9 + Math.random() * 0.2 }); if (T.turbo && this.turbo > 0.6) A.toca('m_turbo', { v: 0.16, r: 1.15 }); } }
        if (T.ar) { if (this.sp > 3 && sp < 1.2 && !this.soprou) { this.soprou = 1; A.toca('m_ar', { v: 0.3 }); } if (sp > 5) this.soprou = 0; } this.carga = carga; this.rot = rot;
      }
      // pneus
      let chia = 0, solto = 0, toca = 0; if (pv.wheels && !pv.boat) for (const w of pv.wheels) { if (!w.hit) continue; toca = 1; if (w.surf === 'asphalt' || w.surf === 'pave' || w.surf === undefined) { if (w.slip > chia) chia = w.slip; } else solto = 1; }
      const mol = g.sky.wet || 0; this.chia.vol(clamp(chia * 0.75 - 0.05, 0, 0.5) * 1.7 * (1 - mol * 0.8) * mudo, 0.045); this.chia.vel(0.78 + clamp(sp / 45, 0, 0.5) + clamp(chia, 0, 1) * 0.16, 0.06); this.terra.vol(solto * clamp(sp / 17, 0, 1) * 1.1 * mudo, 0.06); this.terra.vel(0.7 + clamp(sp / 30, 0, 0.8), 0.08); this.rola.vol(toca * (1 - solto) * clamp(sp / 32, 0, 1) ** 1.3 * (0.75 + mol * 0.7) * mudo, 0.08); this.rola.corte(900 + sp * 70 + mol * 6000, 0.1); this.rola.vel(0.8 + clamp(sp / 60, 0, 0.5), 0.1);
      const T2 = MOTOR[tp]; this.agua.vol(T2.agua ? clamp(sp / 15, 0, 1) * 3.6 * mudo : 0, 0.1); if (T2.agua) this.agua.corte(1200 + sp * 160 + Math.sin(t * 5.3) * 200, 0.1);
    } else { if (x.som) { S(x.g.gain, 0, 0.09); x.som = 0; x.calo = 0.5; } if (x.calo > 0) { x.calo -= dt; if (x.calo <= 0) x.despe(); } for (const l of [this.chia, this.terra, this.rola, this.agua, this.ad]) l.vol(0, 0.08); this.turbo = 0; this.carga = 0; }
    this.sp = sp; const ar = pv && MOTOR[tipoDe(pv)], aberto = ar && (ar === MOTOR.mota || ar.agua || ar === MOTOR.bicicleta) ? 1.5 : 1, queda = !pv && g.player && !g.player.grounded ? clamp((-(g.player.vy || 0) - 9) / 30, 0, 1) : 0; this.vento.vol((clamp(sp / 55, 0, 1.1) ** 1.6 * 2.4 * aberto + queda * 1.9) * mudo, 0.12); this.vento.corte(500 + sp * 55 * aberto + queda * 2400, 0.12);
    // buzina
    const toca = pv && g.input.horn && mudo ? 1 : 0, tb = pv ? tipoDe(pv) : ''; if (toca && !this.tocava) { if (tb === 'bicicleta') { for (const q of [0, 0.13]) A.trecho('b_sino', 0.35, 2.35, 2.33, 0.32, q); } else if (tb === 'barco') A.toca('f_navio', { v: 0.8, r: 1.25 }); else { const [n, r, v] = BUZINA[tb] || BUZINA.carro; this.bz = this.buz[n]; this.bz.vel(r * (0.95 + semente(pv) * 0.12), 0.005); this.bv = v; } } this.tocava = toca; if (toca && this.bz) this.bz.vol(this.bv, 0.012); else if (this.bz) { this.bz.vol(0, 0.03); this.bz = null; }
    // buzinadela de quem vem atrás
    if (g.aiHorn > 0) { if (!this.aiB) { this.aiB = 1; const L = this.v.filter(q => q.v?.S && q.v.driver && q.d < 60), q = L[0]; if (q) { const p = q.v.rp || q.v.pos, tq = tipoDe(q.v), gr = tq === 'camiao' || tq === 'autocarro'; A.toca('a_buzina', { x: p.x, y: p.y, z: p.z, raio: 90, v: 0.55, r: (gr ? 0.5 : 0.86) + semente(q.v) * 0.25, eco: 0.4 }); if (Math.random() < 0.4) A.toca('a_buzina', { x: p.x, y: p.y, z: p.z, raio: 90, v: 0.5, r: (gr ? 0.5 : 0.86) + semente(q.v) * 0.25, quando: 0.45 }); } } g.aiHorn = Math.max(0, g.aiHorn - dt); } else this.aiB = 0;
  }
  sirene(dt, g, para) {
    const A = this.A, E = A.ouve, L = this.sir, s = this.sp_; this.ts = (this.ts || 0) - dt; if (this.ts < 0) { this.ts = 0.2; let m = 1e9; this.sv = null; for (const v of g.vehicles) if (v.siren) { const p = v.rp || v.pos, d = (p.x - E.x) ** 2 + (p.z - E.z) ** 2; if (d < m) { m = d; this.sv = v; } } }
    const v = this.sv; if (!v || !v.siren || para) { L.vol(0, 0.12); return; } const p = v.rp || v.pos, dx = p.x - E.x, dz = p.z - E.z, d = Math.hypot(dx, dz) + 0.01, vr = clamp((d - (s.d ?? d)) / Math.max(dt, 0.008), -60, 60); s.vr = lerp(s.vr || 0, vr, 0.2); s.d = d; L.vol(1.4 * A.longe(d, 260), 0.06); L.vel(343 / (343 + s.vr), 0.05); L.corte(Math.min(9000, A.ar(d)), 0.1); L.pan(A.lado(dx, dz, d), 0.06);
  }
  // Rodar a chave: motor de arranque, e só depois o motor pega
  ligar(v) { const A = this.A, tp = tipoDe(v), T = MOTOR[tp], t = A.ctx.currentTime; if (T.lento || tp === 'electrico' || (this.ligado === v && t - this.tLigado < 2.5)) return; this.ligado = v; this.tLigado = t; const r = T.ar ? 0.72 : tp === 'mota' ? 1.35 : tp === 'velho' ? 0.9 : 1.05; if (A.toca('m_arranca', { v: 0.34, r })) this.arranque = clamp((A.banco.m.get('m_arranca')?.b.duration || 0.9) * 0.8, 0.5, 1.1) / r + 0.32; }
}
export const amostrasMotor = tipo => MOTOR[tipo].l.map(q => q[0]); export { tipoDe };
