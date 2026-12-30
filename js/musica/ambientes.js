// O som de fundo da cidade: mar, vento, chuva, trânsito ao longe, mercado, recreio, grilos, gerador, obras, sino e galos,
// conforme a zona, a hora e o tempo. E o eco dos sítios fechados.
import { clamp, lerp, smooth } from '../util.js';
const ALTO = 320, SEA = -1.8, rnd = (a, b) => a + Math.random() * (b - a), limpo = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// O carácter de cada zona: gente, trânsito, verde, obras, mato, quintais (galos, geradores), escola
const NADA = { gente: 0.15, carros: 0.3, verde: 0.35, obra: 0, mato: 0, quintal: 0.15, escola: 0, porto: 0, praia: 0 };
const Z = [
  [/mussulo/, { praia: 1, verde: 0.5, gente: 0.12, carros: 0 }], [/ilha do cabo|chicala|corimba|bispo/, { praia: 1, gente: 0.3, carros: 0.35, quintal: 0.2 }], [/porto de luanda|bungo/, { porto: 1, carros: 0.6, gente: 0.12, obra: 0.4 }], [/fortaleza|miradouro|falesia/, { mato: 0.8, verde: 0.7, gente: 0.05, carros: 0.1 }],
  [/hoji|sao paulo|congolenses|nelito|ingombotas/, { gente: 1, carros: 0.7, quintal: 0.5, escola: 0.2, obra: 0.2 }], [/mutamba|baixa|valodia|combatentes|kinaxixi/, { gente: 0.5, carros: 1, verde: 0.1, obra: 0.35 }], [/marginal/, { gente: 0.2, carros: 0.9, praia: 0.6, verde: 0.3 }],
  [/ingombota|maculusso|coqueiros|cruzeiro|maianga|clotilde|vila alice|martires|independencia/, { gente: 0.35, carros: 0.7, verde: 0.3, escola: 0.5, quintal: 0.25 }], [/kilamba|nova vida|talatona|zango|camama|ctt|precol/, { gente: 0.2, carros: 0.5, verde: 0.45, obra: 0.8, escola: 0.6, quintal: 0.1 }],
  [/alvalade|miramar|cidade alta|azul|futungo/, { gente: 0.12, carros: 0.4, verde: 0.9, escola: 0.4 }], [/quicama|serra|expressa/, { mato: 1, verde: 0.8, gente: 0.05, carros: 0.2 }], [/benfica/, { gente: 0.45, carros: 0.55, verde: 0.45, obra: 0.35, praia: 0.2, quintal: 0.25 }], [/aeroporto/, { gente: 0.3, carros: 0.85, verde: 0.1 }], [/estadio|cidadela/, { gente: 0.4, carros: 0.5, verde: 0.2 }],
  [/viana|cacuaco|mabor|kikolo|cuca/, { gente: 0.5, carros: 0.7, obra: 0.7, quintal: 0.6, escola: 0.3 }], [/cazenga|sambizanga|rangel|catambor|marcal|golf|palanca|cassequel|rocha|samba|boavista|triangulo|tala|patricio|calemba|popular|terra nova|prenda|operario|morro/, { gente: 0.7, carros: 0.4, quintal: 1, escola: 0.6, obra: 0.25, verde: 0.2 }],
];
const classe = nome => { const s = limpo(nome); for (const [r, c] of Z) if (r.test(s)) return { ...NADA, ...c }; return NADA; };

export class Ambientes {
  constructor(A) {
    this.A = A; const l = (n, t, f, q, b = A.amb) => A.laco(n, t, f, q, b); this.mar = l('a_mar', 'lowpass', 1500, 0); this.vento = l('a_vento', 'lowpass', 1200, 0); this.zumbe = l('a_transito', 'lowpass', 900, 0); this.chuva = l('a_chuva', 'highpass', 300, 0); this.telha = l('a_chapa', 'lowpass', 6000, 0); this.povo = l('a_povo', 'lowpass', 3600, 0); this.miudos = l('a_miudos', 'lowpass', 3500, 0); this.grilos = l('a_grilo', 'highpass', 600, 0); this.cigarras = l('a_cigarra', 'highpass', 1200, 0); this.gera = l('a_gerador', 'lowpass', 1800, 0); this.obra = l('a_obra', 'lowpass', 1500, 0); this.sala = l('a_sala', 'lowpass', 1200, 0, A.out);
    this.c = NADA; this.z = undefined; this.k = 0; this.agua = 0; this.lado = 0; this.t1 = { gaivota: 3, onda: 1, buzina: 6, obra: 5, pregao: 4, galo: 3, cao: 9, navio: 30, passaro: 6 }; this.hora = -1; this.v = {}; for (const k in NADA) this.v[k] = NADA[k]; this.d = new Float32Array(16).fill(400); this.i = 0;
  }
  // Onde está a água: uma sondagem por fotograma, à roda de quem ouve
  sonda(g, E) {
    const i = this.i = (this.i + 1) % 16, a = i * 0.7854 + (i > 7 ? 0.39 : 0), R = i > 7 ? [14, 45, 120] : [28, 75, 190], C = g.city; let d = 400; for (const r of R) { const x = E.x + Math.sin(a) * r, z = E.z + Math.cos(a) * r; if (!C.inCity(x, z) && C.height(x, z) < SEA - 0.15) { d = r; break; } } this.d[i] = d;
    if (i === 15) { let m = 400, sx = 0, sz = 0; for (let j = 0; j < 16; j++) { const q = this.d[j]; if (q < m) m = q; const b = j * 0.7854 + (j > 7 ? 0.39 : 0), w = 1 / q; sx += Math.sin(b) * w; sz += Math.cos(b) * w; } this.agua = m >= 400 ? 0 : clamp(1.15 - m / 190, 0, 1) ** 1.5; const n = Math.hypot(sx, sz) || 1; this.sx = sx / n; this.sz = sz / n; }
  }
  update(dt, g) {
    const A = this.A, E = A.ouve, t = g.time, sky = g.sky, h = sky.hour, sala = g.n?.dentro, para = g.paused ? 0 : 1, V = this.v; if (g.city?.height && !sala) this.sonda(g, E);
    const nome = g.vida?.zona; if (nome !== this.z) { this.z = nome; this.c = classe(nome); } for (const k in V) V[k] += (this.c[k] - V[k]) * Math.min(1, dt * 0.45);
    const dia = smooth(5.8, 7.6, h) * (1 - smooth(18.4, 20.2, h)), noite = 1 - dia, chove = sky.rain || 0, alto = clamp((E.y - 10) / 55, 0, 1), fora = sala ? 0 : 1, sp = g.player?.car?.speed || 0, seca = 1 - chove;
    const mov = lerp(0.18, 1, dia) * (h > 6.5 && h < 9 || h > 16 && h < 19.5 ? 1.15 : 1);
    this.mar.vol(fora * para * this.agua * (0.78 + 0.16 * Math.sin(t * 0.31)) * (1 + chove * 0.3), 0.4); this.mar.corte(900 + 500 * (0.5 + 0.5 * Math.sin(t * 0.31)) + 7000 * clamp(this.agua * 1.6 - 0.6, 0, 1), 0.4);
    const raj = 0.5 + 0.5 * Math.sin(t * 0.21) * Math.sin(t * 0.077 + 2); this.vento.vol(fora * para * 3.8 * (0.025 + 0.12 * alto + 0.09 * V.mato + 0.07 * this.agua + 0.08 * chove) * (0.45 + raj), 0.5); this.vento.corte(700 + 1400 * raj + 900 * alto, 0.5);
    this.zumbe.vol(fora * para * V.carros * mov * 0.5 * (1 - alto * 0.3), 0.6); this.zumbe.corte(700 + 1500 * V.carros, 0.6); this.chuva.vol(fora * para * chove * (A.dentroCarro ? 0.72 : 1.05), 0.3); this.telha.vol(para * chove * (sala ? 0.1 : A.dentroCarro ? 0.12 : V.quintal * 0.05), 0.3); this.telha.corte(sala ? 1400 : A.dentroCarro ? 2400 : 6000, 0.4); this.telha.vel(A.dentroCarro ? 0.62 : 0.9, 0.3);
    const feira = V.gente * smooth(6.5, 9, h) * (1 - smooth(17.5, 21, h)) + V.gente * 0.18 * noite; this.povo.vol(para * (sala ? clamp((sala.gente?.length || 0) / 9, 0, 0.6) * 0.4 : feira * 0.24 * (0.3 + 0.7 * seca)), 0.6); this.povo.corte(sala ? 4000 : 1800 + 3200 * V.gente, 0.6);
    const util = A.semana ? !A.semana().fds : true, recreio = util && (h > 9.6 && h < 10.6 || h > 12 && h < 13 || h > 15 && h < 16.2) ? 1 : 0; this.miudos.vol(fora * para * V.escola * recreio * 0.115 * seca, 1.2);
    this.grilos.vol(fora * para * noite * clamp(V.verde + V.mato + V.quintal * 0.4, 0, 1) * 0.036 * seca * (1 - this.agua * 0.5), 0.8); this.cigarras.vol(fora * para * smooth(9.5, 11.5, h) * (1 - smooth(16, 18, h)) * clamp(V.verde * 0.6 + V.mato, 0, 1) * 0.03 * seca, 0.8);
    this.obra.vol(fora * para * (util ? 1 : 0.2) * V.obra * smooth(7, 8, h) * (1 - smooth(16.5, 17.5, h)) * seca * 0.13, 0.8);
    // geradores: cada quarteirão de quintais tem ou não tem o seu, sempre os mesmos
    const cx = Math.floor(E.x / 70), cz = Math.floor(E.z / 70), q = Math.abs(Math.sin(cx * 127.1 + cz * 311.7) * 43758.5) % 1, gx = (cx + 0.2 + q * 0.6) * 70 - E.x, gz = (cz + 0.3 + (q * 7 % 1) * 0.5) * 70 - E.z, gd = Math.hypot(gx, gz) + 1; this.gera.vol(fora * para * (q < 0.16 + 0.4 * noite ? 1 : 0) * V.quintal * A.longe(gd, 55) * 0.5, 0.5); this.gera.pan(A.lado(gx, gz, gd), 0.2); this.gera.vel(0.96 + q * 0.12, 0.3);
    this.sala.vol(sala && para ? 0.09 : 0, 0.4); if (para && !sala && g.state !== 'load') this.solta(dt, g, E, h, dia, noite, chove, V, t);
    // sino às horas certas do dia, só nos bairros antigos
    const H = Math.floor(h); if (H !== this.hora) { if (this.hora >= 0 && para && !sala && (H === 7 || H === 12 || H === 18) && V.carros > 0.3 && V.mato < 0.3) { const n = H === 18 ? 6 : H, a = Math.random() * 6.28; for (let i = 0; i < n; i++) A.toca('a_sino', { x: E.x + Math.sin(a) * 130, y: E.y + 14, z: E.z + Math.cos(a) * 130, raio: 420, v: 0.6, r: 0.94, quando: i * 1.7, bus: A.amb }); } this.hora = H; }
  }
  // Sons soltos, ao acaso mas com razão de ser
  solta(dt, g, E, h, dia, noite, chove, V, t) {
    const A = this.A, T = this.t1, B = A.amb, vez = (k, a, b, p) => { T[k] -= dt; if (T[k] > 0) return false; T[k] = rnd(a, b); return p > 0 && Math.random() < p; }, onde = (d, y = 0) => { const a = Math.random() * 6.28; return { x: E.x + Math.sin(a) * d, y: E.y + y, z: E.z + Math.cos(a) * d }; };
    if (vez('onda', 3.2, 6.5, clamp(this.agua * 1.7 - 0.7, 0, 1))) A.toca('a_onda', { v: 0.32 * clamp(this.agua * 1.6 - 0.6, 0.15, 1), r: rnd(0.8, 1.15), pan: clamp(A.lado(this.sx * 30, this.sz * 30, 30) + rnd(-0.3, 0.3), -0.8, 0.8), bus: B });
    if (vez('gaivota', 4, 13, dia * clamp(this.agua * 1.3, 0, 1) * (1 - chove))) A.toca('a_gaivota', { ...onde(rnd(22, 70), 14), raio: 130, v: 0.5, r: rnd(0.85, 1.12), bus: B });
    if (vez('buzina', 3.5, 11, V.carros * lerp(0.25, 0.9, dia))) { const r = rnd(0.62, 1.2), o = onde(rnd(70, 150)); A.toca('a_buzina', { ...o, raio: 240, v: 0.4, r, bus: B }); if (Math.random() < 0.35) A.toca('a_buzina', { ...o, raio: 240, v: 0.4, r, quando: 0.32 / r, bus: B }); }
    if (vez('obra', 5, 14, V.obra * smooth(7, 8, h) * (1 - smooth(16.5, 17.5, h)) * (1 - chove))) { const o = onde(rnd(45, 95), 5); if (Math.random() < 0.4) A.toca('a_rebarba', { ...o, raio: 170, v: 0.42, r: rnd(0.85, 1.1), bus: B }); else { const n = 3 + Math.floor(Math.random() * 6), p = rnd(0.34, 0.5), r = rnd(0.8, 1.15); for (let i = 0; i < n; i++) A.toca('a_martelo', { ...o, raio: 170, v: rnd(0.35, 0.5), r: r * rnd(0.98, 1.02), quando: i * p + Math.random() * 0.03, bus: B }); } }
    if (vez('pregao', 6, 17, V.gente * dia * (1 - chove * 0.7))) { let o = null; for (const e of g.peds?.list || []) if (g.vida?.produto?.(e) && Math.abs(e.pos.x - E.x) + Math.abs(e.pos.z - E.z) < 55) { o = { x: e.pos.x, y: e.pos.y + 1.5, z: e.pos.z }; if (Math.random() < 0.5) break; } A.toca('a_pregao', { ...(o || onde(rnd(28, 60))), raio: 85, v: 0.5, r: rnd(0.92, 1.18), bus: B }); }
    if (vez('galo', 5, 16, h > 4.4 && h < 7.6 ? V.quintal : h > 7.6 && h < 11 ? V.quintal * 0.12 : 0)) A.toca('a_galo', { ...onde(rnd(30, 90)), raio: 160, v: 0.4, r: rnd(0.85, 1.12), bus: B });
    if (vez('cao', 8, 26, noite * clamp(V.quintal + V.verde * 0.4, 0, 1))) { const o = onde(rnd(50, 110)), n = 2 + Math.floor(Math.random() * 4), r = rnd(0.75, 1.1); for (let i = 0; i < n; i++) A.toca('a_cao', { ...o, raio: 170, v: 0.4, r: r * rnd(0.96, 1.04), quando: i * rnd(0.3, 0.55), bus: B }); }
    if (vez('navio', 45, 120, Math.max(V.porto, V.praia * 0.35))) A.toca('f_navio', { ...onde(190), raio: 620, v: 0.75, r: rnd(0.85, 1.05), bus: B });
    if (vez('passaro', 2.5, 9, clamp(V.verde + V.mato, 0, 1) * smooth(5.4, 6.4, h) * (1 - smooth(17.8, 18.8, h)) * (1 - chove))) A.toca('a_passaro', { ...onde(rnd(10, 32), 5), raio: 60, v: 0.5, r: rnd(0.85, 1.3), bus: B });
  }
}

// Sala pequena com madeira e gente: o eco por onde passa a música que se ouve de perto
export function sala(ctx, seg = 1.25, brilho = 5200) {
  let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, sr = ctx.sampleRate, n = Math.round(seg * sr), b = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) { const a = b.getChannelData(c), pre = Math.round(0.014 * sr); let y = 0, e = 0; for (let i = pre; i < n; i++) { const t = (i - pre) / sr, k = 1 - Math.exp(-6.283 * (900 + brilho * Math.exp(-t / 0.22)) / sr); y += k * ((r() * 2 - 1) * Math.exp(-6.9 * t / seg) - y); a[i] = y; } for (const [t, g] of [[0.017, 0.5], [0.023, 0.42], [0.031, 0.36], [0.041, 0.3], [0.053, 0.24]]) a[Math.round((t + c * 0.0017 + r() * 0.002) * sr)] += g * (r() < 0.5 ? 1 : -1) * 0.25; for (let i = 0; i < n; i++) e += a[i] * a[i]; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) a[i] *= e; } return b;
}
// ---------- Eco: quatro atrasos em roda com filtro. Fora de portas está fechado; num túnel ou numa sala abre-se ----------
export class Eco {
  constructor(A, bus) {
    const C = A.ctx, G = v => { const g = C.createGain(); g.gain.value = v; return g; }; this.A = A; this.e = A.ecoE = G(0); this.d = []; this.fb = []; this.lp = []; const sai = G(0.5); for (let i = 0; i < 4; i++) { const d = C.createDelay(0.4), f = C.createBiquadFilter(), g = G(0.5), p = C.createStereoPanner(); f.type = 'lowpass'; f.frequency.value = 3200; f.Q.value = 0.3; p.pan.value = [-0.7, 0.7, -0.35, 0.35][i]; d.delayTime.value = [0.021, 0.029, 0.037, 0.045][i]; this.e.connect(d); d.connect(f).connect(g); f.connect(p).connect(sai); this.d.push(d); this.lp.push(f); this.fb.push(g); } for (let i = 0; i < 4; i++) this.fb[i].connect(this.d[(i + 1) % 4]); sai.connect(bus); this.k = 0; this.t = 0; this.tam = 0; this.alvo = 0;
  }
  // Sente o sítio: há tecto? há paredes dos dois lados?
  update(dt, g) {
    const A = this.A, S = A.S; this.t -= dt; if (this.t < 0) {
      this.t = 0.3; const sala = g.n?.dentro; let k = 0, tam = 9, vivo = 0.55, brilho = 3000; if (sala) { const [L, F, H] = sala.def.tam || [10, 8, 3.2]; tam = clamp((L + F) / 2, 4, 40); k = clamp(0.1 + tam * 0.011 + (H - 3) * 0.03, 0.1, 0.5); vivo = clamp(0.32 + tam * 0.011 + H * 0.012, 0.35, 0.8); brilho = 3600; } else if (g.phys?.cast && g.player) {
        const P = g.player.car ? g.player.car.pos : g.player.pos, y = P.y + (g.player.car ? 2.1 : 2), a = g.player.car ? g.player.car.fwd : null, cima = g.phys.cast(P.x, y, P.z, 0, 1, 0, 9); if (cima) { const fx = a ? a.x : Math.sin(g.player.yaw || 0), fz = a ? a.z : Math.cos(g.player.yaw || 0), n = Math.hypot(fx, fz) || 1, e = g.phys.cast(P.x, y - 0.5, P.z, fz / n, 0, -fx / n, 11), d = g.phys.cast(P.x, y - 0.5, P.z, -fz / n, 0, fx / n, 11); k = e && d ? 0.5 : e || d ? 0.24 : 0.1; vivo = e && d ? 0.74 : 0.5; tam = e && d ? 11 : 8; }
      } this.alvo = k; if (Math.abs(tam - this.tam) > 0.8 || this.vivo !== vivo) { this.tam = tam; this.vivo = vivo; for (let i = 0; i < 4; i++) { S(this.d[i].delayTime, clamp(tam / 343 * [0.83, 1.13, 1.47, 1.81][i], 0.006, 0.38), 0.05); S(this.fb[i].gain, vivo, 0.1); S(this.lp[i].frequency, brilho, 0.1); } }
    } this.k += (this.alvo - this.k) * Math.min(1, dt * 5); S(this.e.gain, this.k < 0.01 ? 0 : this.k, 0.08);
  }
}
export { ALTO, classe };
