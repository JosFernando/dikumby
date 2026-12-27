// A dança: setas que correm para o aro ao tempo da música que está mesmo a tocar, e o corpo a fazer cada passo.
// Um passo (toque) dura oito tempos. A última seta é a estrela: cai no tempo um do compasso seguinte e vale o dobro.
import { POSE, noCorpo } from '../gente/poses.js';
import { el } from '../nucleo.js';
import { clamp, lerp } from '../util.js';
const { sin, abs, max, min, floor, ceil, exp, PI, random } = Math;
const P = POSE, TAU = PI * 2;

// Passo: [nome, pose, nível, géneros, [fácil, médio, difícil], como se faz]. Um desenho tem 16 meios-tempos: E esquerda, D direita,
// C cima, B baixo; letra pequena seguida de traços é para segurar. O primeiro fica vazio: é lá que cai a estrela do passo anterior
export const TOQUES = {
  pescoco: ['Pescoço Curto', P.pescoco, 1, 'k', ['..C...C...C...C.', '..C.C.B...C.C.B.', '..C.CCB...C.CCB.'], 'Ombros nas orelhas, pulsos moles, queixo no ar.'],
  mola: ['Mola', P.mola, 1, 'k', ['..E...D...E...D.', '..E...D...E.D.B.', '..E.B.D.B.E.D.BB'], 'Estica, junta, estica. Fecha com dois golpes de anca.'],
  troca: ['Troca', P.troca, 1, 'ka', ['....E.......D...', '..E.E.....D.D...', '..E.EC....D.DC..'], 'O calcanhar pousa e o corpo pára.'],
  sacode: ['Sacode o Pó', P.sacode, 1, 'kas', ['..D...D...E...E.', '..D.D.E.E.D.E...', '..DD..EE..DD.EE.'], 'Uma mão limpa o ombro. A poeira é dos outros.'],
  troco: ['Conta o Troco', P.troco, 2, 'kas', ['..B...B...E...D.', '..B.B.E...B.B.D.', '..BB.BE...BB.BD.'], 'Dedos no maço, meia-volta de tronco, e outra.'],
  patrao: ['Passo de Patrão', P.patrao, 2, 'kas', ['..C...C...C...C.', '..E.C.D.C.E.C.D.', '..E.CD.C..E.CD.C'], 'Joelho alto e queixo levantado. A rua é tua.'],
  montra: ['Montra', P.montra, 2, 'k', ['..B...E...B...D.', '..B.B.E...B.B.D.', '..BB.BBE..BB.BBD'], 'Tronco de boneco de loja, pernas a correr.'],
  ginasio: ['Ginásio', P.ginasio, 2, 'ka', ['..B.......B.....', '..B...E.D.B...E.', '..B.B.ED..B.B.DE'], 'Braços em roda, toca o pé, pausa, três rápidos.'],
  torneira: ['Fecha a Torneira', P.torneira, 3, 'ks', ['..D...B...E...B.', '..D.D.B...E.E.B.', '..DDD.B.C.EEE.B.'], 'A mão roda e o corpo desce a apertar.'],
  acelera: ['Acelera a Mota', P.acelera, 3, 'k', ['..C...E...C...D.', '..C.C.E.C.C.D...', '..CC.E.CC.D.CC.E'], 'Punhos no guiador, um pé cruza o outro.'],
  quatro: ['Quatro Pernas', P.quatro, 4, 'k', ['..E.......D.....', '..E.C.C...D.C.C.', '..E.CC.B..D.CC.B'], 'Num pé só, a outra perna faz um quatro.'],
  afro: ['Chão Batido', P.afro, 1, 'a', ['..E...D...E...D.', '..E.B.D.B.E.B.D.', '..E.BD.B..E.BD.B'], 'Peso em baixo, ombros a rolar, passo de lado.'],
  ombros: ['Ombro a Ombro', P.ombros, 1, 'ast', ['..E...D...E...D.', '..E.D...E.D.....', '..E.D.E...D.E.D.'], 'Só o balanço, sem pressa nenhuma.'],
  ponta: ['Mão no Ar', P.ponta, 1, 'akt', ['..C.......C.....', '..C...C...C.C...', '..C.C.C.B.C.C.C.'], 'Um braço marca o tempo, o resto vai atrás.'],
};
// A par: quem dança segura o tempo comprido e deixa a perna ir
export const PARES = {
  base1: ['Base um', 0, 1, 's', ['..E...D...E...D.', '..E...D...E...D.', '..E.D...E.D.....'], 'Muda o peso de um pé para o outro.'],
  base3: ['Base três', 0, 1, 's', ['..E...D...e---..', '..E.D.e---D.E...', '..E.D.e---D.E.d-'], 'Um, dois, três. No quatro deixa ficar.'],
  saida: ['Saída', 0, 2, 's', ['..E...c-----....', '..E.D.c-----E...', '..E.D.c---E.D.b-'], 'Abre caminho ao lado e anda a par.'],
  volta: ['Volta', 0, 3, 's', ['..d-----....E...', '..d-----E...D.E.', '..d---e---C.E.D.'], 'Uma volta larga, sem largar a mão.'],
  paragem: ['Paragem seca', 0, 3, 's', ['..E...D...b-----', '..E.D.E.D.b-----', '..E.DE.D..b---C.'], 'Anda, anda, anda. Congela um tempo e retoma.'],
};
const GEN = { kuduro: 'k', kazukuta: 'k', afrohouse: 'a', rap: 'a', semba: 's', rebita: 's', kizomba: 's', tarraxinha: 't', quilapanga: 's' }, BPM = { k: 138, a: 121, s: 100, t: 88 };
export const familia = g => GEN[g] || 'k';
const LADO = { E: ['ArrowLeft', 'KeyA'], D: ['ArrowRight', 'KeyD'], C: ['ArrowUp', 'KeyW'], B: ['ArrowDown', 'KeyS'] }, COR = { E: '#36c5d8', D: '#ff7a3d', C: '#ffd24a', B: '#7fe08a' }, GIRO = { E: PI, D: 0, C: -PI / 2, B: PI / 2 };

// ---------- O corpo: passa de um passo para o outro sem saltos e responde a cada seta ----------
export class Passos {
  constructor(g, sem = 0.3) { this.g = g; this.sem = sem; this.k = this.a = 0; this.w = 1; this.b0 = this.a0 = 0; this.q = { E: 0, D: 0, C: 0, B: 0 }; this.tr = 0; }
  vai(k, b0 = 0) { if (k === this.k && b0 === this.b0) return; this.a = this.k; this.a0 = this.b0; this.k = k; this.b0 = b0; this.w = 0; }
  // O passo que se segue; durante uma paragem fica à espera
  passo(k, b0) { if (this.ate !== undefined) this.fila = [k, b0]; else this.vai(k, b0); }
  congela(b, dura = 0.6) { if (this.ate === undefined) this.fila = [this.k, this.b0]; this.ate = b + dura; this.vai(POSE.congela, b); }
  bate(s, r) { if (r) this.q[s] = r === 2 ? 1 : 0.7; else this.tr = 1; }
  // Depois de Body.pose: c é o corpo, b o tempo da música
  aplica(c, dt, b) {
    if (this.ate !== undefined && b >= this.ate) { const f = this.fila; this.ate = this.fila = undefined; if (f) this.vai(...f); } if (c.rag) return; const g = this.g, q = this.q, o = c.bones; this.w = min(1, this.w + dt / 0.17); if (this.w < 1 && this.a) noCorpo(c, this.a, 1 - this.w, g.time, this.sem, b - this.a0); if (this.k) noCorpo(c, this.k, this.w, g.time, this.sem, b - this.b0); const x = q.E - q.D, h = o[0]; h.position.x += x * 0.05; h.rotation.z -= x * 0.09; o[2].rotation.y += x * 0.22; o[4].rotation.y += x * 0.25;
    if (q.B > 0.01) { for (const [i, j] of [[11, 12], [14, 15]]) { o[i].rotation.x -= q.B * 0.32; o[j].rotation.x += q.B * 0.62; } h.position.y -= q.B * 0.055; } if (q.C > 0.01) h.position.y += sin(min(1, q.C) * PI) * 0.09; if (this.tr > 0) { this.tr -= dt * 2.1; const v = sin(max(0, this.tr) * TAU) * max(0, this.tr); o[1].rotation.x += v * 0.4; o[1].rotation.z += v * 0.22; o[5].rotation.z += abs(v) * 0.9; o[8].rotation.z -= abs(v) * 0.9; } const f = exp(-dt * 8); for (const s in q) q[s] *= f;
  }
}

// ---------- As setas ----------
export class Compasso {
  // o: { nivel 1..5, genero (para quando não há música), voltas, titulo, par, onde: [x, z] da coluna, lista: só estes passos, auto(i): 0..1 = quem dança a volta i é o outro, com esta pontaria }
  constructor(g, o = {}) {
    this.g = g; this.o = o; this.nivel = clamp(o.nivel || 1, 1, 5); this.L = o.par ? PARES : TOQUES; this.b = 0; this.bpm = 0; this.F = []; this.i = 0; this.nf = 0; this.combo = this.maior = this.certas = this.total = this.pontos = this.maximo = 0; this.carga = 0.3; this.fim = false; this.ev = []; this.usadas = []; this.solto = 0; this.graca = 0; this.dz = 0; this.pega = null; this.t = 0; this.ultimo = 0; this.st = { E: 0, D: 0, C: 0, B: 0 };
    const c = this.c = el('div', 'nd'), t = el('div', 'nd-topo'); this.nome = el('b', '', o.titulo || ''); this.diz = el('span'); this.conta = el('em'); t.append(this.nome, this.diz, this.conta); this.tela = el('canvas'); const k = el('div', 'nd-carga'); this.barra = el('i'); k.append(this.barra); c.append(t, this.tela, k); document.querySelector('#hud').append(c); document.body.classList.add('a-dancar'); this.cx = this.tela.getContext('2d'); this.mede(); this.re = () => this.mede(); addEventListener('resize', this.re);
    if (g.input.touch.on) { const I = g.input; this.T = ['e', 'd'].map((l, i) => { const q = el('div', 'nd-teclas ' + l); for (const s of i ? 'CD' : 'EB') { const b = el('button'); b.style.setProperty('--c', COR[s]); b.style.setProperty('--r', GIRO[s] + 'rad'); b.append(el('i')); b.setAttribute('aria-label', { E: 'Esquerda', D: 'Direita', C: 'Cima', B: 'Baixo' }[s]); const v = on => e => { e.preventDefault(); const K = LADO[s][0]; if (on) I.hit[K] = 1; I.k[K] = on; b.classList.toggle('on', !!on); }; b.addEventListener('pointerdown', v(1)); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, v(0)); q.append(b); } document.querySelector('#hud').append(q); return q; }); }
    this.relogio(0); this.b0 = ceil((this.b + 3) / 4) * 4; g.compasso = this;
  }
  mede() { const r = this.tela.getBoundingClientRect(), d = min(2, devicePixelRatio || 1); this.W = r.width || 600; this.H = r.height || 78; this.tela.width = this.W * d; this.tela.height = this.H * d; this.d = d; }
  // O tempo vem da música; sem ela, conta-se de cabeça e batem-se palmas
  relogio(dt) {
    const o = this.o, m = this.g.n.m.musica?.batida?.(o.onde?.[0], o.onde?.[1]), ha = m && m.forca > 0; this.ha = !!ha; const bpm = ha ? m.bpm : BPM[o.par ? 's' : familia(o.genero)]; this.bpm = bpm; this.spb = 60 / bpm; const q = floor(this.b); this.b += dt / this.spb; if (this.graca > 0) this.graca -= dt / this.spb;
    if (ha) { const f = ((m.passo ?? 0) + (m.fase || 0)) / 4, d = ((f - this.b) % 4 + 6) % 4 - 2; if (!this.t && !dt) this.b += d; else if (abs(d) < 0.35) { this.dz = 0; this.b += d * min(1, dt * 5); } else if ((this.dz += dt) > 0.2) { this.dz = 0; this.b += d; this.graca = 2.5; } } else if (dt && floor(this.b) !== q) this.palmas(floor(this.b));
  }
  palmas(b) { const a = this.g.audio, s = this.spb; if (this.o.par) { a.tone?.(120, 48, 0.14, 0.2, 'sine'); if (b % 2) a.burst?.(0.05, 2600, 900, 0.1, 'bandpass', 1.2, s / 2); } else { a.tone?.(150, 48, 0.12, 0.26, 'sine'); a.burst?.(0.05, 2600, 900, 0.12, 'bandpass', 1.2, b % 2 ? s / 2 : s * 0.75); } }
  // ---------- Que passo vem a seguir ----------
  escolhe() {
    const o = this.o, L = this.L, fam = o.par ? 's' : familia(o.genero || this.g.n.m.musica?.batida?.()?.genero), n = this.nivel, K = (o.lista || Object.keys(L)).filter(k => L[k] && L[k][2] <= n + 0.5 && (o.par || o.lista || L[k][3].includes(fam))), V = K.length ? K : Object.keys(L).slice(0, 3); let b = V[0], m = -1; for (const k of V) { const u = this.usadas.lastIndexOf(k), d = u < 0 ? 9 : this.usadas.length - u, v = d + random() * 2.2 + (L[k][2] >= n - 1 ? 0.8 : 0); if (v > m) { m = v; b = k; } } this.usadas.push(b); return b;
  }
  faz() {
    const n = this.nivel, id = this.o.escolhe?.(this.nf) || this.escolhe(), T = this.L[id], tier = n <= 1 ? 0 : n === 2 ? (random() < 0.5 ? 0 : 1) : n === 3 ? 1 : n === 4 ? (random() < 0.5 ? 1 : 2) : 2, D = T[4][tier], b0 = this.b0 + this.nf * 8, N = [], auto = this.o.auto?.(this.nf); for (let i = 0; i < 16; i++) { const c = D[i], s = c.toUpperCase(); if (!'EDCB'.includes(s) || c === '.' || c === '-') continue; let l = 0; if (c !== s) while (D[i + 1 + l] === '-') l++; N.push({ b: b0 + i / 2, k: s, l: l / 2, r: null }); }
    const F = { id, T, b0, N, i: this.nf, auto, star: { b: b0 + 8, k: 'EDCB'[floor(random() * 4)], l: 0, r: null, e: true } }; const u = N[N.length - 1]; if (u && u.k === F.star.k && F.star.b - u.b < 1) F.star.k = { E: 'D', D: 'E', C: 'B', B: 'C' }[u.k]; N.push(F.star); if (auto !== undefined) for (const q of N) q.auto = random() < auto ? (random() < auto ? 2 : 1) : 0; this.nf++; this.F.push(F); return F;
  }
  get frase() { let q = this.F[0]; for (const f of this.F) if (this.b >= f.b0 - 0.2) q = f; return q; }
  // ---------- Cada fotograma ----------
  update(dt) {
    this.ev.length = 0; if (this.fim) return this.ev; this.t += dt; this.relogio(dt); const I = this.g.input, b = this.b, V = this.o.voltas || 8; while (this.nf < V && this.b0 + this.nf * 8 < b + 9) this.faz(); const A = this.atual; for (const f of this.F) if (b >= f.b0 && f !== A && (!A || f.i > A.i)) { this.atual = f; this.nome.textContent = f.T[0]; this.ev.push({ t: 'passo', f }); this.aviso(f.auto === undefined ? f.T[5] : '', 0); break; }
    // As teclas deste fotograma; no comando, o manípulo conta como seta quando passa de meio
    const H = []; for (const s in LADO) if (I.pressed(...LADO[s])) { H.push(s); for (const k of LADO[s]) I.hit[k] = 0; } const mx = I.moveX || 0, my = I.moveY || 0, G = { E: mx < -0.6, D: mx > 0.6, C: my > 0.6, B: my < -0.6 }; for (const s in G) { const tec = LADO[s].some(k => I.k[k]); if (G[s] && !this.st[s] && !tec && !H.includes(s)) H.push(s); this.st[s] = G[s] ? 1 : 0; } const segura = s => LADO[s].some(k => I.k[k]) || G[s];
    for (const f of this.F) for (const n of f.N) { if (n.r !== null) continue; const D = (b - n.b) * this.spb; if (n.auto !== undefined) { if (D >= 0) this.julga(f, n, n.auto); continue; } if (this.graca > 0 && D > 0) { this.julga(f, n, 1); continue; } if (D > 0.2) this.julga(f, n, 0); }
    for (const s of H) { let q = null, m = 0.2; for (const f of this.F) for (const n of f.N) { if (n.r !== null || n.auto !== undefined) continue; const D = abs(b - n.b) * this.spb; if (D < m) { m = D; q = [f, n]; } } if (!q) { if (this.atual && this.atual.auto === undefined) { this.carga = max(0, this.carga - 0.012); this.combo = 0; } this.ev.push({ t: 'solta', k: s }); continue; } const n = q[1]; this.julga(q[0], n, n.k !== s ? 0 : m < 0.08 ? 2 : 1); if (n.l && n.r) this.pega = { f: q[0], n, s, fim: n.b + n.l }; }
    const p = this.pega; if (p) { if (b >= p.fim - 0.3) { p.n.segurou = 1; this.soma(2); this.carga = min(1, this.carga + 0.03); this.pega = null; } else if (!segura(p.s) && !this.g.__segura) { p.n.largou = 1; this.pega = null; this.maximo += 2; this.aviso('Largaste cedo', 0); } }
    while (this.F.length && this.F[0].N.every(n => n.r !== null) && b > this.F[0].b0 + 8.4) { const f = this.F.shift(), k = f.N.filter(n => n.r).length / f.N.length; f.k = k; this.ev.push({ t: 'frase', f, k }); if (f.i >= V - 1) { this.fim = true; this.ev.push({ t: 'fim' }); } } this.desenha(dt); return this.ev;
  }
  soma(v) { this.pontos += v; this.maximo += v; }
  julga(f, n, r) {
    n.r = r; n.tr = this.b; const meu = n.auto === undefined, w = n.e ? 2 : 1; if (meu) { this.total++; this.maximo += 2 * w; if (r) { this.pontos += r * w; this.certas++; this.combo++; this.maior = max(this.maior, this.combo); const rep = this.usadas.slice(0, -1).slice(-2).includes(f.id) ? 0.5 : 1; this.carga = min(1, this.carga + (r === 2 ? 0.032 : 0.02) * w * rep); } else { this.combo = 0; this.carga = max(0, this.carga - 0.055); } this.aviso(n.e ? (r === 2 ? 'Parou no tempo!' : r ? 'Boa paragem' : 'Passou do tempo') : r === 2 ? 'Mesmo no tempo!' : r ? 'Boa' : 'Fora de tempo', r); } this.ev.push({ t: 'nota', r, k: n.k, e: !!n.e, meu, n }); this.pulso = r ? 1 : -1; this.pcor = r ? COR[n.k] : '#ff5a4a';
  }
  aviso(t, r) { this.diz.textContent = t; this.diz.className = r === 2 ? 'o' : ''; }
  get nota() { return this.maximo ? this.pontos / this.maximo : 0; }
  // ---------- Desenho ----------
  desenha(dt) {
    const c = this.cx, W = this.W, H = this.H, d = this.d, b = this.b, X = 52, Y = H / 2, px = 250 * this.spb * (W < 460 ? 0.8 : 1), R = min(24, H * 0.34, px * 0.24); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); const f = b - floor(b); for (let q = ceil(b - X / px); (q - b) * px + X < W; q++) { const x = X + (q - b) * px, m = (q - this.b0) % 8 === 0; c.fillStyle = m ? 'rgba(247,241,227,.5)' : (q - this.b0) % 4 === 0 ? 'rgba(247,241,227,.26)' : 'rgba(247,241,227,.12)'; c.fillRect(x - (m ? 1.5 : 0.75), 8, m ? 3 : 1.5, H - 16); }
    this.pulso = (this.pulso || 0) * exp(-dt * 7); const pu = this.pulso; c.lineWidth = 3.5; c.strokeStyle = abs(pu) > 0.08 ? this.pcor : 'rgba(247,241,227,.92)'; c.beginPath(); c.arc(X, Y, R + 4 + exp(-f * 5) * 2.5 + max(0, pu) * 7, 0, TAU); c.stroke(); if (pu > 0.08) { c.globalAlpha = pu * 0.5; c.fillStyle = this.pcor; c.fill(); c.globalAlpha = 1; }
    for (const F of this.F) for (const n of F.N) { const x = X + (n.b - b) * px; if (x > W + 30) break; if (n.l && !(n.r !== null && !this.pega)) { const x1 = X + (n.b + n.l - b) * px, x0 = max(X, x); if (x1 > x0) { c.globalAlpha = 0.5; c.fillStyle = COR[n.k]; c.fillRect(x0, Y - 7, x1 - x0, 14); c.globalAlpha = 1; } } let k = 1, y = Y; if (n.r !== null) { const v = (b - n.tr) * this.spb / 0.28; if (v > 1) continue; if (n.r) { k = 1 - v; y -= v * 20; } else k = 1 - v; } else if (x < -20) continue; this.seta(c, n.r ? X : x, y, R * (n.r ? 1 + (1 - k) * 0.5 : 1), n, k); }
    this.barra.style.transform = `scaleX(${this.carga.toFixed(3)})`; if (this.uc !== this.combo) { this.uc = this.combo; this.conta.textContent = this.combo > 3 ? '×' + this.combo : ''; } const q = this.carga > 0.75; if (q !== this.uq) { this.uq = q; this.c.classList.toggle('quente', q); }
  }
  seta(c, x, y, r, n, k) {
    c.save(); c.translate(x, y); c.globalAlpha = k * (n.auto !== undefined ? 0.45 : 1); c.fillStyle = n.r === 0 ? '#6b625a' : COR[n.k]; if (n.e) { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2 ? r * 1.02 : r * 1.32; c.lineTo(Math.cos(a) * q, sin(a) * q); } c.closePath(); } else { c.beginPath(); c.arc(0, 0, r, 0, TAU); } c.fill(); c.lineWidth = n.e ? 3 : 2; c.strokeStyle = n.e ? '#fff7de' : 'rgba(20,12,8,.55)'; c.stroke(); c.rotate(GIRO[n.k]); c.fillStyle = '#17100c'; c.beginPath(); c.moveTo(r * 0.62, 0); c.lineTo(-r * 0.02, -r * 0.56); c.lineTo(-r * 0.02, -r * 0.2); c.lineTo(-r * 0.56, -r * 0.2); c.lineTo(-r * 0.56, r * 0.2); c.lineTo(-r * 0.02, r * 0.2); c.lineTo(-r * 0.02, r * 0.56); c.closePath(); c.fill(); c.restore();
  }
  fecha() { this.fim = true; if (this.g.compasso === this) this.g.compasso = null; this.c.remove(); for (const t of this.T || []) t.remove(); document.body.classList.remove('a-dancar'); removeEventListener('resize', this.re); const I = this.g.input; for (const s in LADO) for (const k of LADO[s]) I.k[k] = I.hit[k] = 0; }
}

export const CSS_DANCA = `.nd{position:absolute;left:50%;bottom:96px;width:min(640px,86vw);transform:translateX(-50%);color:var(--salt);font:700 18px/1.2 var(--ui);text-shadow:0 1px 3px rgba(0,0,0,.8)}
.nd-topo{display:flex;align-items:baseline;gap:14px;min-height:32px}.nd-topo b{font:400 27px/1 var(--sign);white-space:nowrap}.nd-topo span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.92}.nd-topo span.o{color:#ffd24a}.nd-topo em{font:400 26px/1 var(--sign);color:#ffd24a}
.nd canvas{display:block;width:100%;height:78px;background:linear-gradient(90deg,rgba(14,20,24,.86),rgba(14,20,24,.6) 75%,rgba(14,20,24,.15));border-radius:6px 6px 0 0}
.nd-carga{height:9px;background:rgba(14,20,24,.8);border-radius:0 0 6px 6px;overflow:hidden}.nd-carga i{display:block;height:100%;background:var(--foam);transform-origin:0 0;transform:scaleX(.3);transition:background .3s}.nd.quente .nd-carga i{background:#ffd24a}
.nd-teclas{position:absolute;bottom:max(16px,var(--bb,env(safe-area-inset-bottom,0px)));display:flex;gap:12px;z-index:5}.nd-teclas.e{left:max(16px,var(--bl,env(safe-area-inset-left,0px)))}.nd-teclas.d{right:max(16px,var(--br,env(safe-area-inset-right,0px)))}
.nd-teclas button{width:76px;height:76px;border-radius:50%;border:3px solid var(--c);background:rgba(14,20,24,.62);display:grid;place-items:center;padding:0;touch-action:none;-webkit-tap-highlight-color:transparent}.nd-teclas button.on{background:var(--c)}
.nd-teclas i{width:0;height:0;border:17px solid transparent;border-left:26px solid var(--c);border-right:0;transform:rotate(var(--r))}.nd-teclas button.on i{border-left-color:#17100c}
.a-dancar #touch,.a-dancar #rua{display:none!important}.a-dancar #low{bottom:22px;z-index:3}.a-dancar #hint{position:absolute;left:50%;bottom:186px;transform:translateX(-50%);width:max-content;max-width:min(640px,86vw)}.toque .nd{bottom:18px;width:min(440px,calc(100vw - 390px))}.toque .nd canvas{height:64px}.toque .nd-topo b{font-size:20px}.toque .nd-topo{gap:8px;font-size:15px;min-height:24px}.a-dancar.toque #low{left:0;right:0;top:0;bottom:0;width:auto;transform:none;display:block}.a-dancar.toque #say{position:absolute;left:50%;top:calc(46px + var(--bt,env(safe-area-inset-top,0px)));transform:translateX(-50%);width:max-content;max-width:52vw}.nd-teclas button{pointer-events:auto}
.nd-placar{position:absolute;left:50%;top:18px;transform:translateX(-50%);width:min(560px,80vw);display:grid;grid-template-columns:1fr auto 1fr;gap:4px 12px;align-items:center;color:var(--salt);font:700 18px/1.15 var(--ui);text-shadow:0 1px 3px rgba(0,0,0,.8)}.nd-placar b{font:400 22px/1 var(--sign)}.nd-placar b:last-of-type{text-align:right}.nd-placar span{color:#ffd24a}
.nd-placar div{grid-column:1/-1;height:12px;border-radius:6px;background:#0e4256;overflow:hidden}.nd-placar i{display:block;height:100%;width:50%;background:var(--lat2);transition:width .35s}
.toque .nd-placar{left:calc(136px + var(--bl,env(safe-area-inset-left,0px)));right:calc(142px + var(--br,env(safe-area-inset-right,0px)));top:calc(38px + var(--bt,env(safe-area-inset-top,0px)));width:auto;transform:none;font-size:15px}.toque .nd-placar b{font-size:18px}.toque .nd-placar div{height:10px}
@media (prefers-reduced-motion:reduce){.nd-placar i{transition:none}}`;
