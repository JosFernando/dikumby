// O mar: à superfície nada-se muito tempo, mas cansa, e boiar descansa. Debaixo de água é o ar que conta.
// No fundo há coisas perdidas: as bolhas que sobem dizem onde.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { SEA, U } from '../materials.js';
import { waveHeight } from '../water.js';
import { veste } from '../icones.js';
import { clamp, damp, rng } from '../util.js';
const { sin, cos, hypot, abs, min, max, round, PI } = Math, rnd = (a, b) => a + (b - a) * Math.random();
const FUNDO = 9.5, AR = 46; // metros a que se consegue ir, segundos de ar
// Onde procurar um sítio com fundo certo, o que lá está e o que dão por ele
const ACHADOS = [
  ['macuta', -470, 250, 'Uma macuta antiga', 6000, 'Moeda de cobre, do tempo das macutas.'], ['relogio', -520, -20, 'Um relógio de bolso', 5200, 'Parou às três e dez. De que dia, ninguém sabe.'],
  ['garrafa', -430, -330, 'Uma garrafa com um papel', 2500, '«Diz à Marta que cheguei bem.» Não tem data.'], ['ancora', -640, 330, 'Uma âncora de canoa', 3000, 'Está comido, mas ainda se lê: Kianda.'],
  ['missanga', -560, 640, 'Um fio de missangas', 3400, 'O mar levou o fio e deixou as contas.'], ['radio', -330, 760, 'Um rádio de pilhas', 1800, 'Ainda deita areia ao ritmo do semba.'],
  ['cofre', -120, 930, 'Uma caixa de folha', 9000, 'Notas que já não valem e uma aliança que vale.'], ['estatua', 250, 1210, 'Uma máscara de pau-preto', 7500, 'Foi ao fundo e gostou.'],
  ['helice', -250, -470, 'Uma hélice pequena', 2800, 'De um barco que voltou para casa a remos.'], ['buzio', -760, -200, 'Um búzio do tamanho de um pão', 4200, 'Encosta ao ouvido: ouve-se a Marginal.'],
];

export default class Mar {
  constructor(g) {
    this.g = g; this.ar = 1; this.tem = new Set(); this.cans = 0; this.sub = false; this.tb = 0; this.L = []; const n = g.n, c = g.city;
    n.dica({ id: 'mergulhar', grupo: 'Mar', titulo: 'Mergulhar', txt: 'Segura <b>Z</b> para descer, larga para subir. Tens ar para 45 segundos. À superfície, bóia para descansar.', toque: 'Segura <b>Mergulhar</b> para descer, larga para subir. Tens ar para 45 segundos. À superfície, bóia para descansar.', quando: () => g.player.swim && g.stats.tut?.nadar }); n.dica({ id: 'bolhas', grupo: 'Mar', titulo: 'Bolhas à superfície', txt: 'Há qualquer coisa no fundo. Mergulha e carrega em <b>E</b>.', toque: 'Há qualquer coisa no fundo. Mergulha e toca no aviso.' });
    n.estilo('mar', '#ar{position:absolute;left:50%;bottom:calc(var(--sb,0px) + 118px);width:min(260px,44vw);transform:translateX(-50%);font:700 13px/1 var(--txt,inherit);color:#e9fbff;text-shadow:0 1px 3px #0009;text-align:center}#ar i{display:block;height:8px;margin-top:6px;border-radius:5px;background:#04202c99;overflow:hidden}#ar b{display:block;height:100%;width:100%;border-radius:5px;background:linear-gradient(90deg,#59d2e6,#d8fbff)}#ar.pouco b{background:linear-gradient(90deg,#ff6a3d,#ffc46b)}#ar[hidden]{display:none}');
    const e = this.eA = document.createElement('div'); e.id = 'ar'; e.hidden = true; e.innerHTML = 'Ar<i><b></b></i>'; document.querySelector('#hud')?.append(e); this.eB = e.querySelector('b');
    for (const [id, x0, z0, nome, v, txt] of ACHADOS) { let s = null; for (let r = 0; r < 190 && !s; r += 6) for (let i = 0; i < 12 && !s; i++) { const a = i * PI / 6 + r, x = x0 + sin(a) * r, z = z0 + cos(a) * r, h = c.height(x, z); if (h < SEA - 4 && h > SEA - 8 && !c.inCity(x, z)) s = { x, z, y: h }; } if (s) this.L.push({ id, nome, v, txt, ...s }); }
    for (const k of ['morto', 'detido']) n.ouve(k, () => this.fora());
  }
  guarda() { return { a: [...this.tem] }; }
  carrega(o) { this.fora(); this.ar = 1; this.tem = new Set(Array.isArray(o?.a) ? o.a.filter(k => ACHADOS.some(q => q[0] === k)) : []); for (const a of this.L) if (a.m) a.m.visible = !this.tem.has(a.id); }
  fora() { const J = this.g.player; if (J.aposPose === this.corpo) J.aposPose = null; J.fundoA = 0; this.cans = 0; this.sub = false; this.botao(false); this.eA.hidden = true; }
  botao(on) { if (this.bot === on) return; this.bot = on; const b = this.g.input.root?.querySelector('.mao.pe [data-k=KeyZ]'); if (b) { veste(b, on ? 'mergulha' : 'esquiva', on ? 'Mergulhar' : 'Esquivar'); b.classList.toggle('mergulha', on); } }

  // Antes de o corpo se mexer: até onde quer ir ao fundo
  antes(dt) {
    const g = this.g, J = g.player, I = g.input; if (!J.swim || J.st !== 'foot' || J.car || g.n.dentro) { if (J.fundoA || this.bot) this.fora(); const cheio = this.ar > 0.995; if (this.eA.hidden !== cheio) this.eA.hidden = cheio; if (cheio && this.ar >= 1) return; this.ar = min(1, this.ar + dt / 3); this.barra(); return; } this.botao(true);
    const P = J.pos, w = waveHeight(P.x, P.z, g.time), leito = g.city.height(P.x, P.z), prof = w - P.y - 1.28, livre = g.n.livre({ carro: true }), quer = livre && (I.k.KeyZ || I.k.KeyX) && this.ar > 0.02 && !g.cable, teto = max(0, min(FUNDO, w - 1.28 - leito - 0.45)); I.hit.KeyZ = I.hit.KeyX = 0;
    J.fundoA = clamp(quer ? max(J.fundoA || 0, min(prof, teto)) + dt * (I.run ? 2.4 : 1.7) : (J.fundoA || 0) - dt * (I.k.Space ? 3.4 : 1), 0, teto); if (I.k.Space && prof > 0.8) I.jump = false; const sub = this.sub = prof > 0.62, corre = I.run && hypot(I.moveX, I.moveY) > 0.3;
    // Ar: acaba-se mais depressa com esforço. Sem ar, o corpo sobe sozinho e já custa
    if (sub) { this.ar = max(0, this.ar - dt / (corre ? AR * 0.62 : AR)); this.ts = (this.ts || 0) + dt; if ((this.tb -= dt) < 0) { this.tb = rnd(0.35, 1.1); this.bolhas(P.x + sin(J.yaw) * 0.5, P.y + 1.3, P.z + cos(J.yaw) * 0.5, 2 + (this.ar < 0.3 ? 2 : 0)); g.audio.burst(0.09, rnd(240, 420), rnd(600, 900), 0.05); } if (this.ar < 0.25 && !this.av) { this.av = true; g.hud.toast('Já te falta o ar. Sobe!', 'mau'); } if (this.ar <= 0) { J.fundoA = 0; J.hurt(8 * dt); } }
    else { if (this.ts > 5) { g.fx.splash?.(P, 5, 0.6); g.audio.burst(0.5, 1700, 500, 0.12, 'bandpass'); if (this.ar < 0.4) g.audio.voz?.('esforco', P.x, P.y + 1.5, P.z); } this.ts = 0; this.av = false; this.ar = min(1, this.ar + dt / 3.4); }
    this.eA.hidden = this.ar > 0.995 && !sub; this.barra(); if (sub && !J.aposPose) { this.inc = 0; J.aposPose = this.corpo ||= (b, dt) => { const v = J.fundoA > 0.3 ? clamp(-J.vy * 0.42, -0.65, 0.95) : 0; this.inc = damp(this.inc, v, 4, dt); if (!b.rag) { b.bones[0].rotation.x += this.inc; b.bones[4].rotation.x -= this.inc * 0.35; } }; } else if (!sub && J.aposPose === this.corpo && abs(this.inc) < 0.04) J.aposPose = null; J.nadaSub = sub;
    // Cansaço à superfície: quem não larga os comandos acaba por engolir água
    if (J.estafado && J.speed > 0.8 && !sub) { this.cans += dt; if (this.cans > 1.5 && !(this.tc > g.time)) { this.tc = g.time + 14; g.hud.toast('Sem forças. Larga os comandos e bóia', 'mau'); } if (this.cans > 32) J.hurt(1.6 * dt); } else this.cans = max(0, this.cans - dt * 3);
  }
  // Debaixo de água vê-se pouco ao longe, e por cima a superfície a ondular, vista por dentro
  depois() {
    const g = this.g, c = g.camera.position, sub = !g.n.dentro && !g.city.inCity(c.x, c.z) && c.y < waveHeight(c.x, c.z, g.time); if (!sub) { if (this.nevoa) { g.sky.fog = U.uFogD.value = this.nevoa; this.nevoa = 0; if (this.teto) this.teto.visible = false; } return; }
    this.nevoa ||= g.sky.fog; g.sky.fog = 0.06; if (!this.teto) this.fazTeto(); const T = this.teto, p = T.geometry.attributes.position, A = p.array, X = round(c.x / 4) * 4, Z = round(c.z / 4) * 4; T.visible = true; T.position.set(X, 0, Z); for (let i = 0; i < A.length; i += 3) A[i + 1] = waveHeight(X + A[i], Z + A[i + 2], g.time) - 0.02; p.needsUpdate = true;
  }
  fazTeto() {
    const N = 26, P = [], C = [], K = [], I = [], r = rng(5); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = (i / N * 2 - 1), z = (j / N * 2 - 1), e = v => Math.sign(v) * v * v * 74 + v * 6; P.push(e(x), 0, e(z)); C.push(0, -1, 0); const k = 0.75 + r() * 0.75; K.push(0.42 * k, 0.72 * k, 0.78 * k); } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(C, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); G.setIndex(I); G.attributes.position.setUsage(THREE.DynamicDrawUsage); const m = this.teto = new THREE.Mesh(G, this.g.M.prop); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; this.g.scene.add(m);
  }
  barra() { const v = Math.round(this.ar * 100); if (v === this.v0) return; this.v0 = v; this.eB.style.width = v + '%'; this.eA.classList.toggle('pouco', v < 28); }
  bolhas(x, y, z, k) { const f = this.g.fx.spark; for (let i = 0; i < k; i++) f.add({ x: x + rnd(-0.12, 0.12), y, z: z + rnd(-0.12, 0.12), vx: rnd(-0.12, 0.12), vy: rnd(0.7, 1.5), vz: rnd(-0.12, 0.12), l: rnd(0.8, 1.7), s0: 0.02, s1: rnd(0.04, 0.08), r: 0.75, g: 0.95, b: 1, a: 0.5 }); }

  // ---------- O que está no fundo ----------
  geo(o) {
    const g = new GB(), c = this.g.city, r = rng(o.id.length * 977 + round(o.x * 7)), y0 = (x, z) => c.height(o.x + x, o.z + z) - o.y; for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 1.4 + r() * 7.5, x = sin(a) * d, z = cos(a) * d, s = 0.16 + r() * r() * 0.75, t = 0.55 + r() * 0.5; g.sphere(x, y0(x, z) + s * 0.12, z, s, s * (0.45 + r() * 0.3), s * (0.7 + r() * 0.5), [0.2 * t, 0.2 * t, 0.17 * t], 0, 7, 5); }
    for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 0.9 + r() * 7, x = sin(a) * d, z = cos(a) * d, h = 0.35 + r() * 1.1, y = y0(x, z) - 0.05, q = r() * 6.28, l = 0.03 + r() * 0.035, dx = sin(q) * l, dz = cos(q) * l, k = 0.5 + r() * 0.7, cor = r() < 0.7 ? [0.05 * k, 0.17 * k, 0.07 * k] : [0.2 * k, 0.07 * k, 0.06 * k]; let px = x, pz = z; for (let j = 0; j < 4; j++) { const e = (u, f) => [u + sin(j * 1.7 + i) * 0.07 * (j + f) / 2, y + h * (j + f) / 4]; const [ax, ay] = e(px, 0), [bx, by] = e(px, 1), w0 = 1 - j * 0.24, w1 = 1 - (j + 1) * 0.24, A = [ax - dx * w0, ay, pz - dz * w0], B = [ax + dx * w0, ay, pz + dz * w0], C = [bx + dx * w1, by, pz + dz * w1], D = [bx - dx * w1, by, pz - dz * w1], n = [cos(q), 0.3, -sin(q)], uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; g.quad(A, B, C, D, n, uv, cor); g.quad(B, A, D, C, [-n[0], 0.3, -n[2]], uv, cor); } }
    const m = col('#5b4a36'), f = col('#7a6b52'), l = col('#c9a24a'); g.cbox(0, 0.1, 0, 0.52, 0.24, 0.36, m); g.cbox(0, 0.245, 0, 0.55, 0.06, 0.39, f); g.cbox(0, 0.17, 0.185, 0.08, 0.1, 0.02, l); for (const s of [1, -1]) g.cbox(s * 0.2, 0.17, 0, 0.035, 0.27, 0.385, l); g.sphere(0.42, 0.02, 0.18, 0.15, 0.1, 0.12, col('#8c8468'), 0, 7, 5); g.sphere(-0.38, 0.02, -0.2, 0.2, 0.13, 0.16, col('#77725c'), 0, 7, 5); return g.build();
  }
  update(dt) {
    const g = this.g, n = g.n, P = g.focus, J = g.player; if ((this.t = (this.t || 0) - dt) > 0 && !J.swim) return; const seg = J.swim ? dt : 0.5; if (!J.swim) this.t = 0.5; if (n.dentro) return;
    for (const a of this.L) {
      const d = hypot(a.x - P.x, a.z - P.z), ha = !this.tem.has(a.id); if (!ha || d > 130) { if (a.m) a.m.visible = false; continue; } if (!a.m) { a.m = new THREE.Mesh(this.geo(a), g.M.prop); a.m.position.set(a.x, a.y, a.z); a.m.castShadow = false; a.m.receiveShadow = true; g.scene.add(a.m); } a.m.visible = true;
      if ((a.tb = (a.tb || 0) - seg) < 0) { a.tb = rnd(0.5, 1.4); const w = waveHeight(a.x, a.z, g.time); if (d < 95) { for (let i = 0; i < 3; i++) g.fx.spark.add({ x: a.x + rnd(-0.3, 0.3), y: w + 0.05, z: a.z + rnd(-0.3, 0.3), vx: rnd(-0.1, 0.1), vy: rnd(0.1, 0.35), vz: rnd(-0.1, 0.1), l: rnd(0.7, 1.3), s0: 0.05, s1: 0.16, r: 1, g: 1, b: 1, a: 0.5 }); g.fx.splash?.({ x: a.x + rnd(-0.4, 0.4), y: w, z: a.z + rnd(-0.4, 0.4) }, 1, 0.25); if (this.sub) this.bolhas(a.x, a.y + 0.4, a.z, 3); } if (d < 34 && J.swim) n.ensina('bolhas'); }
      if (J.swim && this.sub && d < 1.7 && abs(J.pos.y - a.y) < 2.2 && n.accao('mar', `Apanhar: ${a.nome.toLowerCase()}`, { d })) this.apanha(a);
    }
  }
  apanha(a) {
    const g = this.g; this.tem.add(a.id); a.m.visible = false; this.bolhas(a.x, a.y + 0.3, a.z, 10); g.player.money += a.v; g.audio.success(); const k = this.tem.size, T = this.L.length; g.hud.banner(a.nome, `${a.txt} Vale ${a.v.toLocaleString('pt-PT')} Kz. ${k} de ${T}`, 'bom'); if (k === T && !g.stats.fundoTodo) { g.stats.fundoTodo = 1; g.n.daqui(6, () => g.n.recebe(25000, 'O fundo da baía já não te esconde nada')); } g.n.avisa('achado', a.id); g.save();
  }
}
