// O som do jogo: gravações (musica/sons.js) passadas por uma mesa de mistura. Aqui estão a mesa, os efeitos soltos e a posição de quem ouve;
// os motores estão em musica/motores.js, o ambiente em musica/ambientes.js e a música e a rádio em mod/musica.js.
import { clamp, lerp } from './util.js';
import { Banco, Sons, VERSOES } from './musica/sons.js';
import { Motores } from './musica/motores.js';
import { Ambientes, Eco, sala } from './musica/ambientes.js';
import { ESTACOES } from './musica/estacoes.js';
export const STATIONS = [...ESTACOES.map(e => `${e.nome} · ${e.sub}`), 'Rádio desligada'];
// Primeiro o que se ouve logo; o resto da cidade vem a seguir
const JA = ['u_toque', 'u_abre', 'u_fecha', 's_alc1', 's_alc2', 's_alc3', 's_alc4', 's_ter1', 's_ter2', 's_ter3', 's_ter4', 'd_abre', 'd_fecha', 'm_arranca', 'm_caixa', 'e_carro', 'e_carro_r', 'e_carro_a', 'p_rola', 'p_vento', 'o_toque', 'o_baque', 'o_pano', 'o_papel', 'o_tique', 'n_ks', 'g_ar', 'g_soco1', 'g_soco2', 'v_chapa1', 'v_chapa2', 'a_buzina', 'z_carro', 'p_chia', 'u_ganha', 'u_perde', 'u_kumbu', 'u_erro', 's_mos1', 's_mos2', 's_mos3', 's_mos4', 's_are1', 's_are2', 's_are3', 's_are4', 'g_soco3', 'g_soco4', 'o_sopro', 'o_metal', 'n_mr', 'b_sino', 'b_quad'];
const rnd = (a, b) => a + Math.random() * (b - a);
const db = x => 10 ** (x / 20);
// Chão: o que cada nome de superfície soa
const CHAO = [[/mosaico|ladrilho|tijoleira|marmore|azulejo/, 's_mos', 0.8], [/agua|water|mar/, 's_agu', 1], [/sand|areia|praia/, 's_are', 0.8], [/dirt|terra|mato|quintal/, 's_ter', 0.9], [/grass|relva|erva|jardim/, 's_erv', 0.7], [/wood|madeira|deck|pier|soalho|taco/, 's_mad', 1], [/metal|chapa|zinco|contentor|grade/, 's_met', 0.8]];
const TIRO = [[/vazi|seco|click|sem/, 't_vazio', 0.35, 0], [/ca[cç]ad|cano|12|espingarda/, 't_cano', 4.1, 1], [/fuz|metr|longo|auto|rifle/, 't_longo', 3.4, 0.9], [/silen/, 't_vazio', 0.6, 0]];
// [som, volume]
const GOLPE = { soco: ['g_soco', 1.05], pontape: ['g_pontape', 1.25], joelho: ['g_pontape', 1.15], cotovelo: ['g_soco', 1.1], bastao: ['g_bastao', 0.75], pau: ['g_bastao', 0.75], taco: ['g_bastao', 0.75], ferro: ['g_ferro', 1], chave: ['o_metal', 0.9], cano: ['g_ferro', 1], chapa: ['v_chapa1', 0.75], lata: ['d_chapa', 0.6], guarda: ['g_guarda', 0.5], bloqueio: ['g_guarda', 0.5], queda: ['g_queda', 0.8], chao: ['g_queda', 0.8], corpo: ['g_queda', 0.8], ar: ['g_ar', 0.6], falha: ['g_ar', 0.6], vento: ['g_ar', 0.6], agarra: ['g_guarda', 0.35], empurrao: ['g_guarda', 0.55], vidro: ['v_vidro', 0.6], garrafa: ['v_vidro', 0.6] };
const PORTA = { carro: [['d_abre', 0.4, 0], ['d_fecha', 0.6, 0.62]], carroAbre: [['d_abre', 0.4, 0]], carroFecha: [['d_fecha', 0.6, 0]], capo: [['d_abre', 0.34, 0]], mala: [['d_abre', 0.4, 0]], ptd: [['d_abre', 0.3, 0]], madeira: [['d_pau', 0.42, 0], ['d_pauf', 0.55, 0.62]], madeiraAbre: [['d_pau', 0.42, 0]], madeiraFecha: [['d_pauf', 0.55, 0]], abre: [['d_pau', 0.42, 0]], fecha: [['d_pauf', 0.55, 0]], chapa: [['d_chapa', 0.6, 0]], ferro: [['d_chapa', 0.55, 0]], portao: [['d_chapa', 0.65, 0], ['d_chapa', 0.4, 0.5]], loja: [['d_loja', 0.4, 0], ['d_pauf', 0.3, 0.9]], cofre: [['d_cofre', 0.6, 0]], elevador: [['d_loja', 0.3, 0]], gaveta: [['o_fecho', 0.3, 0]], casa: [['d_pau', 0.42, 0], ['d_pauf', 0.55, 0.62]] };
const VOZ = { esforco: ['w_esf', 0.85], dor: ['w_dor', 1.05], susto: ['w_susto', 1.6], riso: ['w_riso', 0.8], claque: ['w_claque', 0.9], apito: ['w_apito', 1.3] };

// Laço contínuo que só gasta quando se ouve: nasce no primeiro volume e desliga-se três segundos depois de calar
class Laco {
  constructor(A, nome, tipo, f, q, bus) { const C = A.ctx; this.A = A; this.nome = nome; this.f = C.createBiquadFilter(); this.f.type = tipo; this.f.frequency.value = f; this.f.Q.value = q; this.g = C.createGain(); this.g.gain.value = 0; this.p = null; this.bus = bus; this.f.connect(this.g); this.g.connect(bus); this.r = 1; this.v = 0; this.t = 0; A.lacos.push(this); }
  vol(v, k = 0.1) { if (v < 0.0004) v = 0; if (v > 0 && !this.s && !this.nasce()) return; if (v === this.v && !v) return; this.v = v; this.A.S(this.g.gain, v, k); if (v) this.t = 0; }
  nasce() { const q = this.A.banco.m.get(this.nome); if (!q) { this.A.forja.pede([this.nome]); return false; } const s = this.A.ctx.createBufferSource(); s.buffer = q.b; s.loop = true; if (q.l) { s.loopStart = q.l[0]; s.loopEnd = q.l[1]; } s.playbackRate.value = this.r; s.connect(this.f); const [a, b] = q.l || [0, q.b.duration * 0.9]; s.start(0, a + Math.random() * (b - a)); this.s = s; return true; }
  corte(f, k = 0.1) { this.A.S(this.f.frequency, f, k); }
  vel(r, k = 0.1) { if (!Number.isFinite(r)) return; this.r = r; if (this.s) this.A.S(this.s.playbackRate, r, k); }
  pan(x, k = 0.1) { if (!this.p) { this.p = this.A.ctx.createStereoPanner(); this.g.disconnect(); this.g.connect(this.p).connect(this.bus); } this.A.S(this.p.pan, x, k); }
  poupa(dt) { if (!this.s || this.v) return; this.t += dt; if (this.t > 3) { this.s.stop(); this.s.disconnect(); this.s = null; } }
}

export class Audio {
  constructor() {
    this.ok = false; this.vol = 0.8; this.music = 0.55; this.st = 0; this.som = { musica: 0.8, ambiente: 0.8, efeitos: 1, vozes: 1, graves: 0, agudos: 0, voz: false }; this.lacos = []; this.fontes = new Set(); this.vivos = 0; this.ouve = { x: 0, y: 0, z: 0, s: 0, c: 1 }; this.radio = null; this.musica = null; this.painel = false; this.dentroCarro = false; this.cv = {}; this.lento = 1;
    this.S = (p, v, k = 0.06) => { if (!Number.isFinite(v)) return; const u = p._u; if (u !== undefined && Math.abs(u - v) <= 0.0025 * Math.abs(u) + 1e-5) return; p._u = v; p.setTargetAtTime(v, this.ctx.currentTime, k); };
    this.banco = new Banco(); this.forja = new Sons(this.banco); this.fundos = new Map(); this.uv_ = {};
  }
  // ---------- Mesa ----------
  // C só vem de fora nas medições (OfflineAudioContext)
  start(C) {
    if (this.ok) { this.acorda(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!C && !X) return; try { C = this.ctx = C || new X({ latencyHint: 'balanced' }); } catch (e) { console.error('som', e); return; }
    const G = (v, para) => { const g = C.createGain(); g.gain.value = v; if (para) g.connect(para); return g; }, som = this.som; this.fraco = this.opt?.q === 'baixa';
    // geral → limitador → tecto. O compressor do navegador dá ganho por conta própria; a entrada já desconta isso
    const cmp = this.cmp = C.createDynamicsCompressor(); cmp.threshold.value = -7; cmp.knee.value = 5; cmp.ratio.value = 14; cmp.attack.value = 0.002; cmp.release.value = 0.16; const tecto = C.createWaveShaper(), n = 2049, cur = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 1.5, a = Math.abs(x); cur[i] = Math.sign(x) * (a < 0.72 ? a : 0.72 + 0.16 * Math.tanh((a - 0.72) / 0.16)); } tecto.curve = cur; const m15 = G(1 / 1.5); this.geral = G(this.vol); this.geral.connect(cmp); cmp.connect(G(db(-3.6), m15)); m15.connect(tecto); tecto.connect(C.destination);
    this.ui_ = G(1, this.geral); this.out = G(som.efeitos, this.geral); this.voz_ = G(som.vozes, this.geral); this.abafa = C.createBiquadFilter(); this.abafa.type = 'lowpass'; this.abafa.frequency.value = 20000; this.abafa.Q.value = 0.3; this.abafa.connect(this.geral); this.fora = G(som.efeitos, this.abafa); this.amb = G(som.ambiente, this.abafa); this.falas = G(som.vozes, this.abafa);
    // música: graves e agudos ao gosto de quem ouve
    this.gr = C.createBiquadFilter(); this.gr.type = 'lowshelf'; this.gr.frequency.value = 150; this.gr.gain.value = som.graves; this.ag = C.createBiquadFilter(); this.ag.type = 'highshelf'; this.ag.frequency.value = 4200; this.ag.gain.value = som.agudos + 1; this.gr.connect(this.ag).connect(this.geral); this.mus = G(1, this.gr); this.fones = G(som.musica, this.mus); /* cabina: por aqui passa a rádio do carro, para se ouvir abafada quando se fica cá fora */ const cb = this.cabina = { f: C.createBiquadFilter(), g: G(1), p: C.createStereoPanner() }; cb.f.type = 'lowpass'; cb.f.frequency.value = 20000; cb.f.Q.value = 0.4; cb.f.connect(cb.g).connect(cb.p).connect(this.mus); this.radioG = G(this.music, cb.f); this.radioV = G(som.vozes, cb.f); this.colunas = G(som.musica, this.abafa); this.salao = G(som.musica, this.geral); this.ana = C.createAnalyser(); this.ana.fftSize = 512; this.ana.smoothingTimeConstant = 0.72; this.mus.connect(this.ana); const cv = C.createConvolver(); cv.normalize = false; cv.buffer = sala(C, this.fraco ? 0.5 : 0.9); this.rev = G(1); this.rev.connect(cv); cv.connect(cb.f);
    this.forja.pede(JA, true); this.eco = new Eco(this, this.geral); this.mot = new Motores(this); this.ambi = new Ambientes(this); this.ok = true; this.acorda(); /* o segundo pacote vem quando já não atrapalha; quem poupa dados só o traz quando precisar dele */ setTimeout(() => { if (!navigator.connection?.saveData) this.forja.traz('b'); }, this.fraco ? 25e3 : 9e3);
    if (C instanceof (X || Object) && !this.vis) { this.vis = () => { if (document.hidden) setTimeout(() => { if (document.hidden) this.ctx.suspend?.(); }, 350); else this.acorda(); }; document.addEventListener('visibilitychange', this.vis); const t = () => this.acorda(); addEventListener('pointerdown', t, { passive: true }); addEventListener('keydown', t); } this.aoLigar?.();
  }
  acorda() { const c = this.ctx; if (c && c.state !== 'running' && c.resume && !document.hidden) c.resume().catch?.(() => {}); }
  laco(nome, tipo, f, q, bus) { return new Laco(this, nome, tipo, f, q, bus); }
  // ---------- Distância, ar e lado ----------
  longe(d, raio) { const k = 1 - d / raio; if (k <= 0) return 0; const r0 = raio * 0.09 + 1.5; return k * k * r0 / (r0 + d * 0.9); }
  ar(d) { return Math.max(520, 19000 * Math.exp(-d / 62)); }
  lado(dx, dz, d) { const E = this.ouve; return clamp(-(dx * E.c - dz * E.s) / (d + 4), -0.85, 0.85); }
  // A amostra de um som; dos que têm várias versões sai uma ao acaso, nunca a mesma duas vezes seguidas
  acha(nome, ja = true) { const k = VERSOES[nome], m = this.banco.m; if (!k) { const q = m.get(nome); if (!q) this.forja.pede([nome], ja); return q; } let i = 1 + Math.floor(Math.random() * k); if (i === this.uv_[nome]) i = i % k + 1; let q = m.get(nome + i); if (!q) { const L = []; for (let j = 1; j <= k; j++) L.push(nome + j); this.forja.pede(L, ja); for (let j = 1; j <= k && !q; j++) if ((q = m.get(nome + j))) i = j; } this.uv_[nome] = i; return q; }
  // Toca uma amostra. v volume, r velocidade, x/y/z sítio no mundo com raio, quando atraso (s), eco 0..1, bus, pan, f filtro
  toca(nome, { v = 1, r = 1, x, y, z, raio = 45, pan = 0, quando = 0, eco = 0.25, bus, f = 0 } = {}) {
    if (!this.ok || this.vivos > 46 || this.ctx.state === 'suspended') return null; const q = this.acha(nome); if (!q) return null; let g = v, lado = pan; if (this.lento < 1 && bus !== this.ui_) r *= 0.5 + 0.5 * this.lento; const C = this.ctx, E = this.ouve; if (x !== undefined) { const dx = x - E.x, dy = (y ?? E.y) - E.y, dz = z - E.z, d = Math.hypot(dx, dy, dz); g *= this.longe(d, raio); if (g < 0.0009) return null; lado = this.lado(dx, dz, d); const a = this.ar(d); if (a < 14000) f = f ? Math.min(f, a) : a; quando += d > 40 ? Math.min(1.2, d / 343) : 0; }
    /* uma conta estragada cala este som e mais nada: antes parava quem o pediu */ if (!Number.isFinite(g + r + quando + lado + f)) return null; const s = C.createBufferSource(), a = C.createGain(), t = C.currentTime + quando; s.buffer = q.b; s.playbackRate.value = r; a.gain.value = g; let u = s; if (f) { const b = C.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = 0.4; u.connect(b); u = b; } u.connect(a); let w = a; if (Math.abs(lado) > 0.02) { w = C.createStereoPanner(); w.pan.value = lado; a.connect(w); } w.connect(bus || (x !== undefined ? this.fora : this.out)); if (eco && this.eco.k > 0.01) { const e = C.createGain(); e.gain.value = eco * 2; w.connect(e).connect(this.ecoE); } this.vivos++; s.onended = () => { this.vivos--; w.disconnect(); }; s.start(t); return s;
  }
  // ---------- Os sons do costume (a mesma API de sempre) ----------
  set(p, v, k = 0.06) { if (!Number.isFinite(v)) return; p._u = undefined; p.setTargetAtTime(v, this.ctx.currentTime, k); }
  // Quanto do som cabe em um décimo de segundo, que é o que o ouvido conta como volume: g é a força com que começa e dur o tempo que leva a calar-se
  peso(g, dur) { const t = dur / Math.log(Math.max(2.7, g / 0.0008)); return Math.sqrt(Math.min(1, 5 * t * (1 - Math.exp(-0.2 / t)))); }
  // Barulhinhos do dia-a-dia, ditos pela duração (s), pela altura (Hz, do princípio ao fim) e pela força: escolhe-se a gravação que melhor lhes serve
  burst(dur, f0, f1, g, type = 'lowpass', q = 0.7, when = 0) {
    if (!this.ok || !(g > 0)) return; const f = Math.sqrt(f0 * Math.max(40, f1)), larga = type === 'lowpass' ? f * 1.11 : type === 'highpass' ? 22050 - f : f / q * 1.57, v = Math.min(1.4, g * Math.sqrt(Math.min(1, larga / 22050)) * this.peso(g, dur) * 13), seco = type === 'lowpass'; let n, ref;
    if (f > 2100) { n = dur <= 0.08 ? 'o_tique' : dur <= 0.4 ? 'o_papel' : 'o_sopro'; ref = 3000; } else if (f > 1200) { n = dur <= 0.052 || seco && dur <= 0.08 ? 'o_toque' : dur <= 0.45 ? 'o_papel' : 'o_sopro'; ref = 1700; } else if (f > 560) { n = dur <= 0.052 || seco && dur <= 0.1 ? 'o_toque' : dur <= 0.45 ? 'o_pano' : 'o_sopro'; ref = 850; } else if (f > 330) { n = dur > 0.45 ? 'o_sopro' : dur > 0.2 || type === 'bandpass' && dur > 0.09 ? 'o_pano' : seco && dur > 0.07 ? 'o_baque' : 'o_toque'; ref = n === 'o_baque' ? 280 : 620; } else { n = dur > 0.35 && g > 0.12 ? 'g_queda' : 'o_baque'; ref = 180; }
    this.toca(n, { v, r: clamp((f / ref) ** 0.4, 0.55, 1.7) * rnd(0.94, 1.06), quando: when, eco: 0.3 });
  }
  // Notas, bipes e zumbidos, pela altura do princípio e do fim
  tone(f0, f1, dur, g, type = 'sine', when = 0, out) {
    if (!this.ok || !(g > 0)) return; const p = this.peso(g, dur), v = Math.min(1.5, g * (type === 'square' ? 1 : type === 'sine' ? 0.7 : 0.58) * p * 13), bus = out || this.ui_;
    if (type === 'triangle' && f0 >= 260) { const s = this.toca('n_ks', { v, r: f0 / 440, quando: when, bus, eco: 0 }); if (s && Math.abs(f1 / f0 - 1) > 0.1) s.playbackRate.exponentialRampToValueAtTime(f1 / 440, this.ctx.currentTime + when + dur); return; }
    if (f0 >= 260) { this.trecho(type === 'sine' ? 'b_sino' : 'b_quad', v * (type === 'sine' ? 1 : 0.8), f0 / (type === 'sine' ? 1000 : 277), f1 / (type === 'sine' ? 1000 : 277), dur, when, bus); return; }
    if (dur > 0.45 && f1 > f0 * 0.8) { this.trecho('a_gerador', v * 0.6, clamp(f0 / 90, 0.6, 1.8), clamp(f1 / 90, 0.6, 1.8), dur, when, bus); return; }
    this.toca(dur > 0.45 && g > 0.06 ? 'g_queda' : 'o_baque', { v, r: clamp((f0 / 120) ** 0.5, 0.6, 1.6), quando: when, bus, eco: 0 });
  }
  // Um bocado de um som contínuo: r0 e r1 são a velocidade no princípio e no fim
  trecho(nome, v = 0.5, r0 = 1, r1 = r0, dur = 0.5, quando = 0, bus) {
    if (!this.ok || this.vivos > 46 || this.ctx.state === 'suspended' || !(v > 0.0005) || !Number.isFinite(v + r0 + r1 + dur + quando)) return null; const q = this.acha(nome); if (!q) return null; const C = this.ctx, t = C.currentTime + quando, s = C.createBufferSource(), a = C.createGain(), G = a.gain, [l0, l1] = q.l || [0, q.b.duration]; s.buffer = q.b; s.loop = !!q.l; s.loopStart = l0; s.loopEnd = l1; s.playbackRate.setValueAtTime(Math.max(0.05, r0), t); if (r1 !== r0) s.playbackRate.exponentialRampToValueAtTime(Math.max(0.05, r1), t + dur);
    G.setValueAtTime(0, t); G.linearRampToValueAtTime(v, t + Math.min(0.006, dur * 0.2)); G.setValueAtTime(v, t + dur * 0.45); G.linearRampToValueAtTime(0, t + dur); s.connect(a).connect(bus || this.out); this.vivos++; s.onended = () => { this.vivos--; a.disconnect(); }; s.start(t, l0); s.stop(t + dur + 0.02); return s;
  }
  // Um som pelo nome, sem mais contas: volume, atraso e velocidade
  ruido(nome, v = 0.3, quando = 0, r = 1) { return this.toca(nome, { v, r: r * rnd(0.95, 1.05), quando, eco: 0.3 }); }
  // Um som contínuo enquanto alguém o for pedindo: cala-se seg depois do último pedido (duche, teclado, fritura, alarme)
  fundo(nome, v = 0.3, seg = 0.4, r = 1) { if (!this.ok) return; let o = this.fundos.get(nome); if (!o) this.fundos.set(nome, o = { l: this.laco(nome, 'lowpass', 16000, 0, this.out), t: 0 }); o.t = seg; o.l.vol(v, 0.06); o.l.vel(r, 0.06); }
  crash(k) {
    if (!this.ok) return; k = clamp(k, 0, 1); this.aoBater?.(k); const i = k < 0.28 ? 1 : k < 0.62 ? 2 : 3, r = rnd(0.88, 1.12); this.toca('v_chapa' + i, { v: 0.3 + k * 1.05, r, eco: 0.5 }); if (k > 0.45) { this.toca('v_vidro', { v: 0.2 + k * 0.4, r: rnd(0.9, 1.15), quando: 0.03 }); this.toca('g_queda', { v: k * 0.7, r: 0.6 }); }
    if (k > 0.75) this.toca('v_vidro', { v: 0.24, r: rnd(1.1, 1.3), quando: rnd(0.25, 0.5) });
  }
  hit() { this.toca('g_soco', { v: 0.7, r: rnd(0.9, 1.1) }); }
  thunder(perto = 0.6, quando = 0) { if (!this.ok) return; if (perto > 0.35) this.toca('x_trov1', { v: 0.45 + perto * 0.8, r: rnd(0.85, 1.05), quando, bus: this.amb, f: 1500 + perto * 9000 }); this.toca('x_trov2', { v: 0.75, r: rnd(0.8, 1.1), quando: quando + (perto > 0.35 ? 0.25 : 0), bus: this.amb, pan: rnd(-0.4, 0.4) }); }
  boom(x, y, z) { this.toca('x_boom', { v: 6, r: rnd(0.92, 1.05), x, y, z, raio: 420, eco: 0.6 }); this.toca('t_cauda', { v: 1.6, r: 0.7, x, y, z, raio: 700, quando: 0.12 }); }
  // Passo: s diz a superfície; sem nada, vê-se o que está debaixo dos pés
  step(s, v = 1) { if (!this.ok) return; const g = this.g; let n = String(s || ''); if (g && !n) n = this.chao(g); else if (g && n === 'sand' && g.player && !g.city.inCity(g.player.pos.x, g.player.pos.z) && g.player.pos.y < -1.3) n = 'agua'; const c = CHAO.find(q => q[0].test(n)), k = clamp((g?.player?.speed || 3) / 6.7, 0.45, 1); this.pe = !this.pe; this.toca(c ? c[1] : 's_alc', { v: 0.15 * v * (c ? c[2] : 0.8) * (0.5 + k * 0.6), r: rnd(0.92, 1.08) * (0.92 + k * 0.12), pan: this.pe ? -0.08 : 0.08, eco: 0.5 }); if (g?.sky?.wet > 0.5 && !g.n?.dentro && !c) this.toca('s_agu', { v: 0.06, r: rnd(1.1, 1.4) }); }
  chao(g) { const p = g.player?.pos; if (!p) return ''; const sala = g.n?.dentro; if (sala) return String(sala.def.pisos?.chao || 'mosaico'); if (this.xp === (p.x | 0) && this.zp === (p.z | 0)) return this.sup; this.xp = p.x | 0; this.zp = p.z | 0; let tag; try { const h = g.phys?.cast?.(p.x, p.y + 0.6, p.z, 0, -1, 0, 1.4); tag = h && g.city.tags?.get(h.collider?.handle); this.sup = h && !tag && g.city.inCity(p.x, p.z) ? 'pave' : String(g.city.surface?.(p.x, p.z, tag) || ''); } catch { this.sup = ''; } return this.sup; }
  latido(v, e = 1) { if (!this.ok) return; const r = 1.05 / e * rnd(0.95, 1.05), n = Math.random() < 0.3 ? 3 : 2; for (let i = 0; i < n; i++) this.toca('a_cao', { v: 0.7 * v, r: r * rnd(0.96, 1.05), quando: i * rnd(0.19, 0.28) }); }
  assobio(v) { this.toca('w_assobio', { v: 0.75 * v, r: rnd(0.96, 1.04), bus: this.voz_, eco: 0.3 }); }
  // Avisos do jogo: sempre iguais, para se aprenderem de ouvido. nota: kissange (ks) ou marimba (mr), pela nota musical
  nota(ins, n, v, quando = 0) { return this.toca(ins === 'mr' ? 'n_mr' : 'n_ks', { v, r: 2 ** ((n - (ins === 'mr' ? 64.2 : 69)) / 12), quando, bus: this.ui_, eco: 0 }); }
  ui(k = 0) { this.toca(['u_toque', 'u_abre', 'u_fecha', 'u_erro'][k] || 'u_toque', { v: k ? 0.34 : 0.28, bus: this.ui_, eco: 0 }); }
  success() { this.toca('u_ganha', { v: 0.5, bus: this.ui_, eco: 0 }); }
  fail() { this.toca('u_perde', { v: 0.5, bus: this.ui_, eco: 0 }); }
  // ---------- As funções novas do contrato ----------
  tiro(tipo = 'pistola', x, y, z, k = 1) { if (!this.ok) return; const [, nome, v, cauda] = TIRO.find(q => q[0].test(String(tipo).toLowerCase())) || [0, 't_pistola', 3.1, 0.7]; if (/recarr|recarga/.test(tipo)) { this.toca('t_vazio', { v: 0.35, r: 0.8, x, y, z, raio: 20 }); this.toca('g_ferro', { v: 0.12, r: 1.9, x, y, z, raio: 20, quando: 0.28 }); this.toca('t_vazio', { v: 0.4, r: 0.65, x, y, z, raio: 20, quando: 0.5 }); return; } if (/explo|granad|foguet|bomba/.test(tipo)) { this.boom(x, y, z); return; } this.toca(nome, { v: v * k, r: rnd(0.95, 1.05) * (k < 0.5 ? 1.35 : 1), x, y, z, raio: nome === 't_vazio' ? 22 : k < 0.5 ? 90 : 330, eco: k < 0.5 ? 0.2 : 0.7 }); if (cauda && k > 0.5 && !(this.eco.k > 0.12)) this.toca('t_cauda', { v: 1.1 * cauda, r: rnd(0.9, 1.1), x, y, z, raio: 620, quando: 0.03 }); }
  golpe(tipo = 'soco', forca = 0.7, x, y, z) { const q = GOLPE[String(tipo).normalize('NFD').replace(/[̀-ͯ]/g, '')] || GOLPE.soco, k = clamp(forca ?? 0.7, 0.15, 1.3); this.toca(tipo === 'chapa' && k < 0.45 ? 'o_metal' : q[0], { v: q[1] * (0.4 + 0.75 * k), r: rnd(0.93, 1.07) * (1.12 - 0.16 * k), x, y, z, raio: 38 }); if (k > 0.85 && q[0] !== 'g_ar') this.toca('g_queda', { v: 0.22 * k, r: 1.25, x, y, z, raio: 38 }); }
  porta(tipo = 'madeira', x, y, z) { for (const [n, v, t] of PORTA[tipo] || PORTA.madeira) this.toca(n, { v, r: rnd(0.94, 1.06), x, y, z, raio: 30, quando: t, eco: 0.5 }); }
  voz(tipo, x, y, z, agudo = 0) { const q = VOZ[tipo]; if (!q || !this.ok) return; const t = this.ctx.currentTime; if (t - (this.cv[tipo] || 0) < 0.11) return; this.cv[tipo] = t; const a = agudo === true ? 1 : +agudo || 0, multidao = tipo === 'claque'; this.toca(q[0], { v: q[1], r: (tipo === 'apito' ? 1 : 1 + 0.5 * clamp(a, 0, 1.4)) * (multidao ? rnd(0.97, 1.03) : rnd(0.92, 1.08)), x, y, z, raio: tipo === 'apito' || multidao ? 90 : 48, bus: x === undefined ? this.voz_ : this.falas, eco: 0.5 }); }
  ligar(v) { if (this.ok && v) this.mot.ligar(v); }
  // Qualquer coisa que ande e faça barulho: { pos | rp, som: { tipo, rot, carga } }. Devolve a função que a tira
  fonte(o) { this.fontes.add(o); return () => this.fontes.delete(o); }
  station(d = 1) { return this.radio ? this.radio(d) : 'Rádio sem sinal'; }
  // ---------- Por fotograma ----------
  // Um erro numa parte do som não pode parar o jogo nem calar as outras; trinta seguidos desligam-na
  parte(k, dt, g) { const o = this[k], f = this.falhas ||= {}; if (!o || f[k] > 30) return; try { if (k === 'musica') o.motor(dt, g); else o.update(dt, g); f[k] = 0; } catch (e) { f[k] = (f[k] || 0) + 1; if (f[k] < 3) console.error('som: ' + k, e); else if (f[k] > 30) console.error(`som: ${k} desligado`); } }
  update(dt, g) {
    if (!this.ok) return; const S = this.S, som = this.som, p = g.player, pv = p?.car, cam = g.camera, E = this.ouve, pausa = g.paused; this.g = g; const F = g.n?.vista || g.state !== 'play' || !p ? cam.position : pv ? pv.rp || pv.pos : p.pos; { const x = lerp(cam.position.x, F.x, 0.45), y = lerp(cam.position.y, F.y + 1.5, 0.45), z = lerp(cam.position.z, F.z, 0.45); if (Number.isFinite(x + y + z)) { E.x = x; E.y = y; E.z = z; } } const yaw = g.camYaw || 0; E.s = Math.sin(yaw); E.c = Math.cos(yaw);
    this.dentroCarro = !!pv && !pv.boat && !pv.asp?.aberta && !/mota|bici|jetski|barco/.test(pv.som?.tipo || pv.kind || ''); const mergulha = !g.n?.dentro && g.city?.inCity && cam.position.y < -1.9 && !g.city.inCity(cam.position.x, cam.position.z), sala = g.n?.dentro, lento = this.lento = !pausa && g.ritmo > 0 && g.ritmo < 0.95 && !g.rede?.on ? Math.max(0.15, g.ritmo) : 1, corte = Math.min(lento < 1 ? 900 + 5200 * lento : 20000, mergulha ? 420 : sala ? 1100 : this.dentroCarro ? (p.cam?.mode === 2 ? 2400 : 7500) : 20000);
    S(this.geral.gain, this.vol, 0.05); S(this.out.gain, som.efeitos * (pausa ? 0.25 : 1), 0.1); S(this.fora.gain, som.efeitos * (pausa ? 0.12 : sala ? 0.35 : 1), 0.12); S(this.amb.gain, som.ambiente * (pausa ? 0.2 : sala ? 0.6 : this.dentroCarro ? 0.62 : 1) * (this.auscultadores ? 0.6 : 1), 0.15); S(this.voz_.gain, som.vozes, 0.1); S(this.falas.gain, som.vozes * (pausa ? 0.2 : sala ? 0.4 : 1), 0.1); S(this.abafa.frequency, corte, 0.12); S(this.mus.gain, pausa && !this.painel ? 0.3 : 1, 0.15); S(this.fones.gain, som.musica * 0.9, 0.08); S(this.radioG.gain, this.music * 1.1, 0.08); S(this.radioV.gain, som.vozes * this.music * 1.1, 0.08); const al = som.musica * (pausa && !this.painel ? 0.25 : 1) * (this.auscultadores ? 0.4 : 1); S(this.colunas.gain, al, 0.15); S(this.salao.gain, al, 0.15); S(this.gr.gain, som.graves, 0.1); S(this.ag.gain, som.agudos + 1, 0.1);
    if (g.sky.thunder) { const t = g.sky.thunder; g.sky.thunder = null; this.thunder(clamp(1.25 - t / 2.6, 0.1, 1), t); } this.parte('eco', dt, g); this.parte('mot', dt, g); this.parte('ambi', dt, g); this.parte('musica', dt, g); for (const o of this.fundos.values()) if (o.t > 0 && (o.t -= dt) <= 0) o.l.vol(0, 0.12); this.tl = (this.tl || 0) + dt; if (this.tl > 0.5) { for (const l of this.lacos) l.poupa(this.tl); this.tl = 0; }
  }
}
