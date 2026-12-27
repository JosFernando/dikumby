// Motores, pneus, vento, buzinas e sirenes. Cada tipo tem o seu laço de explosões; a rotação dá a velocidade do laço,
// a carga abre o som e o escape tem uma ressonância fixa, para o motor não soar a fita acelerada.
import { clamp, lerp } from '../util.js';

// l laço, c ciclos por segundo no laço, r0/r1 rotação mínima e máxima, g volume, lp filtro sem e com carga, res ressonância do escape [Hz, dB], raio até onde se ouve
export const MOTOR = {
  carro: { l: 'e_carro', c: 12, r0: 780, r1: 6400, g: 0.5, lp: [430, 3300], res: [235, 6], raio: 62, ad: 0.05 },
  desportivo: { l: 'e_desp', c: 12, r0: 950, r1: 8300, g: 0.56, lp: [560, 5600], res: [330, 7], raio: 95, ad: 0.09, turbo: 0.55, estala: 1 },
  velho: { l: 'e_velho', c: 11, r0: 720, r1: 5000, g: 0.56, lp: [560, 2600], res: [185, 5], raio: 70, treme: 0.03, ad: 0.04 },
  camiao: { l: 'e_diesel', c: 8, r0: 560, r1: 2500, g: 0.72, lp: [430, 2300], res: [112, 7], raio: 95, turbo: 1, ar: 1 },
  autocarro: { l: 'e_diesel', c: 8, r0: 600, r1: 2700, g: 0.64, lp: [380, 1900], res: [128, 6], raio: 85, turbo: 0.6, ar: 1 },
  mota: { l: 'e_mota', c: 24, r0: 1350, r1: 8800, g: 0.42, lp: [800, 5000], res: [520, 7], raio: 70, treme: 0.02 },
  barco: { l: 'e_barco', c: 18, r0: 760, r1: 5000, g: 0.52, lp: [380, 2100], res: [150, 6], raio: 130, agua: 1 },
  jetski: { l: 'e_mota', c: 24, r0: 1450, r1: 7200, g: 0.44, lp: [520, 3400], res: [300, 7], raio: 110, agua: 1 },
  heli: { l: 'e_rotor', lento: [0.35, 1.02], g: 1.05, lp: [900, 2600], res: [90, 5], raio: 460, silvo: [1450, 0.028] },
  aviao: { l: 'e_aviao', lento: [0.42, 1.75], g: 0.95, lp: [620, 3000], res: [140, 5], raio: 620 },
  bicicleta: { l: 'e_bici', lento: [0.12, 1.9], g: 0.1, lp: [7000, 7000], res: [3000, 0], raio: 15, livre: 1 },
  electrico: { l: 'e_rotor', lento: [0.2, 0.9], g: 0.05, lp: [240, 300], res: [200, 0], raio: 26, silvo: [320, 0.05, 2600] },
};
const DE = { sport: 'desportivo', candongo: 'velho', pickup: 'velho', camiao: 'camiao', autocarro: 'autocarro', bus: 'autocarro', mota: 'mota', moto: 'mota', barco: 'barco', jetski: 'jetski', heli: 'heli', aviao: 'aviao', bicicleta: 'bicicleta', bici: 'bicicleta' };
const tipoDe = v => { const t = v.som?.tipo; if (t && MOTOR[t]) return t; return v.boat ? 'barco' : DE[v.kind] || (v.sp !== undefined && !v.S ? 'mota' : 'carro'); };
// Buzinas: notas, forma, filtro; cada carro tem a sua altura
const BUZINA = { carro: [[392, 494], 'square', 1900, 0.085], desportivo: [[466, 587], 'square', 2300, 0.08], velho: [[349, 415], 'sawtooth', 1500, 0.11], camiao: [[174, 220, 261], 'sawtooth', 1300, 0.13], autocarro: [[196, 247], 'sawtooth', 1400, 0.12], mota: [[587, 622], 'square', 2600, 0.05], barco: [[98, 131, 147], 'sawtooth', 700, 0.2], jetski: [[622, 740], 'square', 2600, 0.05], electrico: [[440, 554], 'triangle', 2600, 0.1], aviao: [[233, 294], 'sawtooth', 1200, 0.08], heli: [[233, 294], 'sawtooth', 1200, 0.08] };
const semente = v => v._sm ??= (() => { let h = 0; for (const c of String(v.id ?? v.plate ?? Math.random())) h = h * 31 + c.charCodeAt(0) | 0; return ((h >>> 0) % 1000) / 1000; })();

// Uma voz de motor: laço → ressonância → filtro → volume → lado
class Voz {
  constructor(A) { const C = A.ctx; this.A = A; this.r = C.createBiquadFilter(); this.r.type = 'peaking'; this.r.Q.value = 1.1; this.f = C.createBiquadFilter(); this.f.type = 'lowpass'; this.f.Q.value = 0.4; this.g = C.createGain(); this.g.gain.value = 0; this.p = C.createStereoPanner(); this.r.connect(this.f).connect(this.g).connect(this.p); this.tipo = ''; this.v = null; this.calo = 0; }
  veste(tipo) {
    if (this.tipo === tipo && this.s) return true; const A = this.A, T = MOTOR[tipo], q = A.banco.m.get(T.l); if (!q) { A.forja.pede([T.l], true); return false; } this.despe(); const s = this.s = A.ctx.createBufferSource(); s.buffer = q.b; s.loop = true; if (q.l) { s.loopStart = q.l[0]; s.loopEnd = q.l[1]; } s.connect(this.r); s.start(0, Math.random() * 0.9); this.r.frequency.value = T.res[0]; this.r.gain.value = T.res[1]; this.tipo = tipo;
    if (T.silvo) { this.o = A.ctx.createOscillator(); this.o.type = 'triangle'; this.o.frequency.value = T.silvo[0]; this.og = A.ctx.createGain(); this.og.gain.value = 0; this.o.connect(this.og).connect(this.p); this.o.start(); } return true;
  }
  despe() { if (this.s) { try { this.s.stop(); } catch { /* ainda não tinha começado */ } this.s.disconnect(); this.s = null; } if (this.o) { this.o.stop(); this.o.disconnect(); this.og.disconnect(); this.o = this.og = null; } this.tipo = ''; }
}

export class Motores {
  constructor(A) {
    this.A = A; const C = A.ctx; this.eu = new Voz(A); this.eu.p.connect(A.out); this.eu.p.connect(A.ecoE); this.v = Array.from({ length: A.fraco ? 2 : 4 }, () => { const x = new Voz(A); x.p.connect(A.fora); return x; }); this.t = 0; this.L = []; this.turbo = 0; this.carga = 0; this.marcha = 0; this.rot = 0; this.fulgor = 0; this.arranque = 0;
    const laco = (n, tipo, f, q, bus = A.out) => A.laco(n, tipo, f, q, bus); this.chia = laco('p_chia', 'highpass', 300, 0.4); this.terra = laco('p_terra', 'lowpass', 4200, 0.4); this.rola = laco('r_branco', 'bandpass', 420, 0.5); this.agua = laco('r_branco', 'bandpass', 900, 0.35); this.vento = laco('r_branco', 'lowpass', 420, 0.5); this.ad = laco('r_branco', 'bandpass', 700, 1.4);
    // apito do turbo e da caixa
    this.o = C.createOscillator(); this.o.type = 'sine'; this.og = C.createGain(); this.og.gain.value = 0; this.o.connect(this.og).connect(A.out); this.o.start();
    // buzina do jogador e sirene mais próxima
    const B = this.buz = { g: C.createGain(), f: C.createBiquadFilter(), o: [], tipo: '' }; B.g.gain.value = 0; B.f.type = 'lowpass'; B.f.frequency.value = 1900; B.f.connect(B.g).connect(A.out); B.g.connect(A.ecoE); for (let i = 0; i < 3; i++) { const o = C.createOscillator(), g = C.createGain(); o.connect(g).connect(B.f); o.start(); B.o.push({ o, g }); }
    const S = this.sir = { o: C.createOscillator(), o2: C.createOscillator(), f: C.createBiquadFilter(), g: C.createGain(), p: C.createStereoPanner() }; S.o.type = 'sawtooth'; S.o2.type = 'square'; S.f.type = 'bandpass'; S.f.frequency.value = 1150; S.f.Q.value = 0.9; S.g.gain.value = 0; S.o.connect(S.f); S.o2.connect(S.f); S.f.connect(S.g).connect(S.p).connect(A.fora); S.o.start(); S.o2.start();
    this.heli = { pos: null, som: { tipo: 'heli', rot: 0.85, carga: 0.5 } };
  }
  // Escolhe os motores que se ouvem: os mais fortes no sítio de quem ouve, sem ordenar a cidade toda
  escolhe(g) {
    const A = this.A, pv = g.player?.car, E = A.ouve, L = this.L, max = this.v.length; let n = 0; const ve = v => { if (v === pv || v.dead || v.removed) return; const p = v.rp || v.pos; if (!p) return; const T = MOTOR[tipoDe(v)], dx = p.x - E.x, dy = p.y - E.y, dz = p.z - E.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > T.raio * T.raio) return; const k = T.g / (1 + d2 / (T.raio * T.raio * 0.03)) * (this.v.some(x => x.v === v) ? 1.25 : 1); let i = n; while (i > 0 && L[i - 1].k < k) i--; if (i >= max) return; if (n < max) { L[n] ||= {}; n++; } const u = L[n - 1]; for (let j = n - 1; j > i; j--) L[j] = L[j - 1]; L[i] = u; u.v = v; u.k = k; };
    for (const v of g.vehicles) if (v.driver && (v.som || v.rpm > 100 || v.remoto || v.boat)) ve(v); if (g.motos) for (const m of g.motos) ve(m); for (const f of A.fontes) ve(f); const h = g.police?.heli; if (h?.on) { this.heli.pos = h.pos; ve(this.heli); }
    for (const x of this.v) { let fica = 0; for (let i = 0; i < n; i++) if (L[i].v === x.v) fica = 1; if (!fica) x.v = null; } for (let i = 0; i < n; i++) { const v = L[i].v; let tem = 0; for (const x of this.v) if (x.v === v) tem = 1; if (tem) continue; for (const x of this.v) if (!x.v && !(x.calo > 0)) { x.v = v; x.novo = 1; break; } }
  }
  // Rotação e carga de um veículo qualquer, 0..1
  le(v, T) { const s = v.som; let rot = s?.rot, carga = s?.carga; if (rot === undefined) rot = v.rpm > 0 && v.S?.red ? (v.rpm - 700) / (v.S.red - 700) : v.boat ? Math.abs(v.power || 0) : v.sp !== undefined ? v.sp / 17 : (v.speed || 0) / 32; if (carga === undefined) carga = v.load ?? (v.boat ? Math.abs(v.power || 0) : v.sp !== undefined ? 0.35 + 0.4 * clamp(v.sp / 12, 0, 1) : 0.4); this.r_ = clamp(rot, 0, 1.08); this.c_ = clamp(carga, 0, 1); this.hz_ = (T.lento ? lerp(T.lento[0], T.lento[1], this.r_) : (T.r0 + this.r_ * (T.r1 - T.r0)) / 120 / T.c) * (0.5 + 0.5 * this.A.lento); }
  update(dt, g) {
    const A = this.A, S = A.S, pv = g.player?.car, para = g.paused || g.state !== 'play' && g.state !== 'menu', E = A.ouve, t = g.time; this.t -= dt; if (this.t < 0) { this.t = 0.16; if (!para) this.escolhe(g); }
    // Os outros
    for (const x of this.v) {
      if (x.calo > 0) { x.calo -= dt; if (x.calo <= 0 && !x.v) x.despe(); } const v = x.v; if (!v || para) { if (x.som) { S(x.g.gain, 0, 0.06); if (x.og) S(x.og.gain, 0, 0.06); x.som = 0; x.calo = 0.4; } continue; } const tp = tipoDe(v), T = MOTOR[tp]; if (!x.veste(tp)) continue; const p = v.rp || v.pos, dx = p.x - E.x, dy = p.y - E.y, dz = p.z - E.z, d = Math.hypot(dx, dy, dz) + 0.01; this.le(v, T); const vr = x.novo ? 0 : clamp((d - (x.d || d)) / Math.max(dt, 0.008), -60, 60); x.vr = x.novo ? 0 : lerp(x.vr || 0, vr, 0.25); x.d = d;
      const k = A.longe(d, T.raio), treme = T.treme ? 1 + Math.sin(t * 23 + semente(v) * 50) * T.treme * (1 - this.r_) : 1, rate = this.hz_ * (0.94 + semente(v) * 0.12) * treme * 343 / (343 + x.vr); S(x.s.playbackRate, Math.max(0.05, rate), 0.05); S(x.f.frequency, Math.min(lerp(T.lp[0], T.lp[1], 0.25 + this.c_ * 0.6) * (0.75 + 0.5 * this.r_), A.ar(d)), 0.08); S(x.g.gain, T.g * 0.7 * (T.livre ? this.r_ > 0.05 && this.c_ < 0.1 ? 1 : 0 : 0.45 + 0.35 * this.c_ + 0.3 * this.r_) * k, x.novo ? 0.2 : 0.07); S(x.p.pan, A.lado(dx, dz, d), 0.06); if (x.og) { S(x.o.frequency, lerp(T.silvo[0], T.silvo[2] || T.silvo[0] * 1.25, this.r_), 0.1); S(x.og.gain, T.silvo[1] * k * (0.3 + this.r_), 0.1); } x.som = 1; x.novo = 0;
    }
    this.meu(dt, g, pv, para); this.sirene(dt, g, para);
  }
  // O motor de quem conduz, com caixa, turbo, escape, pneus e vento
  meu(dt, g, pv, para) {
    const A = this.A, S = A.S, x = this.eu, mudo = para ? 0 : 1, sp = pv ? pv.speed ?? Math.abs(pv.vel?.length?.() || 0) : 0, t = g.time; this.arranque = Math.max(0, this.arranque - dt);
    if (pv && !pv.dead) {
      const tp = tipoDe(pv), T = MOTOR[tp]; if (x.veste(tp)) {
        this.le(pv, T); let rot = this.r_, carga = this.c_, hz = this.hz_; if (this.arranque > 0.32) { S(x.g.gain, 0, 0.02); } else {
          if (this.arranque > 0) { const k = this.arranque / 0.32; hz *= 1 + 0.9 * k * k; carga = Math.max(carga, 0.5 * k); } const corte = pv.contacts === 0 && carga > 0.5 && rot > 0.97 ? (Math.sin(t * 90) > 0 ? 0.35 : 1) : 1, treme = T.treme ? 1 + Math.sin(t * 21) * T.treme * (1 - rot) : 1; this.dip = Math.max(0, (this.dip || 0) - dt * 7); const nit = pv.nitroOn ? 1.06 : 1;
          S(x.s.playbackRate, Math.max(0.05, hz * treme * nit), 0.028); S(x.f.frequency, lerp(T.lp[0], T.lp[1], carga * 0.85 + 0.15 * rot) * (0.7 + 0.6 * rot) * (A.dentroCarro ? 0.62 : 1), 0.045); S(x.g.gain, T.g * (T.livre ? (sp > 0.6 && carga < 0.1 ? 1 : 0) : (0.42 + 0.36 * carga + 0.22 * rot) * (1 - 0.55 * this.dip) * corte) * mudo * (g.player.cam?.mode === 2 ? 0.8 : 0.72), 0.04); if (x.og) { S(x.o.frequency, lerp(T.silvo[0], T.silvo[2] || T.silvo[0] * 1.25, rot), 0.08); S(x.og.gain, T.silvo[1] * (0.3 + rot) * mudo, 0.1); } x.som = 1;
        }
        this.ad.vol((T.ad || 0) * carga * (0.3 + rot) * mudo, 0.05); this.ad.corte(380 + rot * 1100, 0.05);
        // turbo: enche devagar com carga e rotação, sopra quando se larga
        if (T.turbo) { const q = carga * clamp(rot * 1.6, 0, 1); this.turbo += (q - this.turbo) * Math.min(1, dt * (q > this.turbo ? 2.2 : 7)); S(this.o.frequency, 1900 + this.turbo * 5200, 0.05); S(this.og.gain, this.turbo * 0.017 * T.turbo * mudo, 0.05); if (this.carga > 0.55 && carga < 0.25 && this.turbo > 0.45 && !para) A.toca('m_turbo', { v: 0.2 * this.turbo * T.turbo, r: 0.9 + Math.random() * 0.2 }); } else S(this.og.gain, 0, 0.1);
        if (T.estala && this.carga > 0.6 && carga < 0.15 && rot > 0.55 && !para) { const n = 1 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) A.toca('m_estalo', { v: 0.16 + Math.random() * 0.2, r: 0.8 + Math.random() * 0.5, quando: 0.05 + i * (0.06 + Math.random() * 0.09), eco: 0.5 }); }
        if (pv.shifted) { pv.shifted = 0; if (!T.lento) { this.dip = 1; A.toca('m_caixa', { v: T.ar ? 0.34 : 0.2, r: T.ar ? 0.7 : 0.9 + Math.random() * 0.2 }); if (T.turbo && this.turbo > 0.6) A.toca('m_turbo', { v: 0.16, r: 1.15 }); } }
        if (T.ar) { if (this.sp > 3 && sp < 1.2 && !this.soprou) { this.soprou = 1; A.toca('m_ar', { v: 0.3 }); } if (sp > 5) this.soprou = 0; } this.carga = carga; this.rot = rot;
      }
      // pneus
      let chia = 0, solto = 0, toca = 0; if (pv.wheels && !pv.boat) for (const w of pv.wheels) { if (!w.hit) continue; toca = 1; if (w.surf === 'asphalt' || w.surf === 'pave' || w.surf === undefined) { if (w.slip > chia) chia = w.slip; } else solto = 1; }
      const mol = g.sky.wet || 0; this.chia.vol(clamp(chia * 0.75 - 0.05, 0, 0.5) * (1 - mol * 0.8) * mudo, 0.045); this.chia.vel(0.78 + clamp(sp / 45, 0, 0.5) + clamp(chia, 0, 1) * 0.16, 0.06); this.terra.vol(solto * clamp(sp / 17, 0, 1) * 0.55 * mudo, 0.06); this.terra.vel(0.7 + clamp(sp / 30, 0, 0.8), 0.08); this.rola.vol(toca * (1 - solto) * clamp(sp / 32, 0, 1) ** 1.3 * (0.2 + mol * 0.32) * mudo, 0.08); this.rola.corte(260 + sp * 11 + mol * 1700, 0.1);
      const T2 = MOTOR[tp]; this.agua.vol(T2.agua ? clamp(sp / 15, 0, 1) * 0.42 * mudo : 0, 0.1); if (T2.agua) this.agua.corte(480 + sp * 45 + Math.sin(t * 5.3) * 120, 0.1);
    } else { if (x.som) { S(x.g.gain, 0, 0.09); if (x.og) S(x.og.gain, 0, 0.09); x.som = 0; x.calo = 0.5; } if (x.calo > 0) { x.calo -= dt; if (x.calo <= 0) x.despe(); } for (const l of [this.chia, this.terra, this.rola, this.agua, this.ad]) l.vol(0, 0.08); S(this.og.gain, 0, 0.1); this.turbo = 0; this.carga = 0; }
    this.sp = sp; const ar = pv && MOTOR[tipoDe(pv)], aberto = ar && (ar === MOTOR.mota || ar.agua || ar === MOTOR.bicicleta) ? 1.5 : 1, queda = !pv && g.player && !g.player.grounded ? clamp((-(g.player.vy || 0) - 9) / 30, 0, 1) : 0; this.vento.vol((clamp(sp / 55, 0, 1.1) ** 1.6 * 0.62 * aberto + queda * 0.5) * mudo, 0.12); this.vento.corte(280 + sp * 21 * aberto + queda * 900, 0.12);
    // buzina
    const toca = pv && g.input.horn && mudo ? 1 : 0, tb = pv ? tipoDe(pv) : ''; if (toca && !this.tocava) { if (tb === 'bicicleta') { A.toca('ag', { v: 0.3, r: 1.9 }); A.toca('ag', { v: 0.3, r: 1.9, quando: 0.13 }); } else { const [N, forma, f, vol] = BUZINA[tb] || BUZINA.carro, k = 0.95 + semente(pv) * 0.12; this.buz.f.frequency.value = f; this.buz.vol = vol; this.buz.o.forEach((o, i) => { o.o.type = forma; o.o.frequency.value = (N[i] || N[0]) * k; o.g.gain.value = N[i] ? 1 / N.length : 0; }); } } this.tocava = toca; S(this.buz.g.gain, toca && tb !== 'bicicleta' ? (this.buz.vol || 0.085) * 1.5 : 0, 0.012);
    // buzinadela de quem vem atrás
    if (g.aiHorn > 0) { if (!this.aiB) { this.aiB = 1; const L = this.v.filter(q => q.v?.S && q.v.driver && q.d < 60), q = L[0]; if (q) { const p = q.v.rp || q.v.pos, tq = tipoDe(q.v), gr = tq === 'camiao' || tq === 'autocarro'; A.toca('a_buzina', { x: p.x, y: p.y, z: p.z, raio: 90, v: 0.55, r: (gr ? 0.5 : 0.86) + semente(q.v) * 0.25, eco: 0.4 }); if (Math.random() < 0.4) A.toca('a_buzina', { x: p.x, y: p.y, z: p.z, raio: 90, v: 0.5, r: (gr ? 0.5 : 0.86) + semente(q.v) * 0.25, quando: 0.45 }); } } g.aiHorn = Math.max(0, g.aiHorn - dt); } else this.aiB = 0;
  }
  sirene(dt, g, para) {
    const A = this.A, S = A.S, E = A.ouve, s = this.sir, t = g.time; this.ts = (this.ts || 0) - dt; if (this.ts < 0) { this.ts = 0.2; let m = 1e9; this.sv = null; for (const v of g.vehicles) if (v.siren) { const p = v.rp || v.pos, d = (p.x - E.x) ** 2 + (p.z - E.z) ** 2; if (d < m) { m = d; this.sv = v; } } }
    const v = this.sv; if (!v || !v.siren || para) { if (s.on) { S(s.g.gain, 0, 0.12); s.on = 0; } return; } const p = v.rp || v.pos, dx = p.x - E.x, dz = p.z - E.z, d = Math.hypot(dx, dz) + 0.01, vr = clamp((d - (s.d ?? d)) / Math.max(dt, 0.008), -60, 60); s.vr = lerp(s.vr || 0, vr, 0.2); s.d = d; const f = (t % 9 < 5.5 ? 760 + 330 * Math.sin(t * 2.4) : 900 + 380 * Math.sin(t * 17)) * 343 / (343 + s.vr); S(s.o.frequency, f, 0.02); S(s.o2.frequency, f * 1.006, 0.02); S(s.g.gain, 0.3 * A.longe(d, 260), 0.06); S(s.f.frequency, Math.min(1150, A.ar(d)), 0.1); S(s.p.pan, A.lado(dx, dz, d), 0.06); s.on = 1;
  }
  // Rodar a chave: motor de arranque, e só depois o motor pega
  ligar(v) { const A = this.A, tp = tipoDe(v), T = MOTOR[tp], t = A.ctx.currentTime; if (T.lento || tp === 'electrico' || (this.ligado === v && t - this.tLigado < 2.5)) return; this.ligado = v; this.tLigado = t; const r = T.ar ? 0.72 : tp === 'mota' ? 1.35 : tp === 'velho' ? 0.9 : 1.05; if (A.toca('m_arranca', { v: 0.34, r })) this.arranque = 0.72 / r + 0.32; }
}
export const amostrasMotor = tipo => [MOTOR[tipo].l]; export { tipoDe };
