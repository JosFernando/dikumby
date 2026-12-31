// O mar: ao fim de um minuto na água o corpo não aguenta mais; em terra ou a bordo recupera-se depressa. Debaixo de água conta também o ar.
// Um carro que cai ao mar bóia uns segundos e vai ao fundo: quem lá vai sai logo a nadar.
// No fundo há coisas perdidas: as bolhas que sobem dizem onde.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { SEA, U } from '../materials.js';
import { waveHeight } from '../water.js';
import { veste } from '../icones.js';
import { clamp, damp, rng, wrapAngle } from '../util.js';
import { foto, Passagem } from '../carros/embarque.js';
import { lugar } from '../carros/sentado.js';
const { sin, cos, hypot, abs, min, max, round, sign, PI } = Math, P0 = new THREE.Vector3(), rnd = (a, b) => a + (b - a) * Math.random();
const FUNDO = 9.5, AR = 46, MINUTO = 60; // metros a que se consegue ir, segundos de ar, segundos que se aguenta na água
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
    this.g = g; this.ar = 1; this.tem = new Set(); this.na = 0; this.tv = 0; this.sub = false; this.tb = 0; this.L = []; const n = g.n, c = g.city;
    n.dica({ id: 'mergulhar', grupo: 'Mar', titulo: 'Mergulhar', txt: 'Segura <b>Z</b> para descer, larga para subir. Na água aguentas um minuto: descansa em terra ou num barco.', toque: 'Segura <b>Mergulhar</b> para descer, larga para subir. Na água aguentas um minuto: descansa em terra ou num barco.', quando: () => g.player.swim && g.stats.tut?.nadar }); n.dica({ id: 'bolhas', grupo: 'Mar', titulo: 'Bolhas à superfície', txt: 'Há qualquer coisa no fundo. Mergulha e carrega em <b>E</b>.', toque: 'Há qualquer coisa no fundo. Mergulha e toca no aviso.' });
    n.estilo('mar', '#ar{position:absolute;left:50%;bottom:calc(var(--sb,0px) + 118px);width:min(260px,44vw);transform:translateX(-50%);font:700 13px/1 var(--txt,inherit);color:#e9fbff;text-shadow:0 1px 3px #0009;text-align:center}#ar i{display:block;height:8px;margin-top:6px;border-radius:5px;background:#04202c99;overflow:hidden}#ar b{display:block;height:100%;width:100%;border-radius:5px;background:linear-gradient(90deg,#59d2e6,#d8fbff)}#ar.pouco b{background:linear-gradient(90deg,#ff6a3d,#ffc46b)}#ar u{display:inline-block;text-decoration:none;margin-left:7px;font-size:15px}#ar.pouco{color:#ffd9c2}#ar[hidden]{display:none}');
    const e = this.eA = document.createElement('div'); e.id = 'ar'; e.hidden = true; e.innerHTML = '<span></span><u>➤</u><i><b></b></i>'; document.querySelector('#hud')?.append(e); this.eB = e.querySelector('b'); this.eT = e.querySelector('span'); this.eS = e.querySelector('u');
    for (const [id, x0, z0, nome, v, txt] of ACHADOS) { let s = null; for (let r = 0; r < 190 && !s; r += 6) for (let i = 0; i < 12 && !s; i++) { const a = i * PI / 6 + r, x = x0 + sin(a) * r, z = z0 + cos(a) * r, h = c.height(x, z); if (h < SEA - 4 && h > SEA - 8 && !c.inCity(x, z)) s = { x, z, y: h }; } if (s) this.L.push({ id, nome, v, txt, ...s }); }
    for (const k of ['morto', 'detido']) n.ouve(k, () => this.fora());
  }
  guarda() { return { a: [...this.tem] }; }
  carrega(o) { this.fora(); this.ar = 1; this.na = 0; this.tem = new Set(Array.isArray(o?.a) ? o.a.filter(k => ACHADOS.some(q => q[0] === k)) : []); for (const a of this.L) if (a.m) a.m.visible = !this.tem.has(a.id); }
  fora() { const J = this.g.player; if (J.aposPose === this.corpo) J.aposPose = null; J.fundoA = 0; this.sub = false; this.botao(false); this.eA.hidden = true; }
  botao(on) { if (this.bot === on) return; this.bot = on; const b = this.g.input.root?.querySelector('.mao.pe [data-k=KeyZ]'); if (b) { veste(b, on ? 'mergulha' : 'esquiva', on ? 'Mergulhar' : 'Esquivar'); b.classList.toggle('mergulha', on); } }

  // Antes de o corpo se mexer: até onde quer ir ao fundo
  antes(dt) {
    const g = this.g, J = g.player, I = g.input; this.carro(dt); if (!J.swim || J.st !== 'foot' || J.car || g.n.dentro) { if (J.fundoA || this.bot) this.fora(); if (J.st === 'rag' && !J.car && !g.n.dentro && !J.guia && J.pos.y < SEA - 0.4 && !g.city.inCity(J.pos.x, J.pos.z)) this.conta(dt); else this.na = max(0, this.na - dt * 8); const cheio = this.ar > 0.995; if (this.eA.hidden !== cheio) this.eA.hidden = cheio; if (cheio && this.ar >= 1) return; this.ar = min(1, this.ar + dt / 3); this.barra(); return; } this.botao(true); if (!J.guia && !J.preso) this.conta(dt);
    const P = J.pos, w = waveHeight(P.x, P.z, g.time), leito = g.city.height(P.x, P.z), prof = w - P.y - 1.28, livre = g.n.livre({ carro: true }), fim = this.na >= MINUTO, quer = fim || livre && (I.k.KeyZ || I.k.KeyX) && this.ar > 0.02 && !g.cable, teto = max(0, min(FUNDO, w - 1.28 - leito - 0.45)); I.hit.KeyZ = I.hit.KeyX = 0;
    J.fundoA = clamp(quer ? max(J.fundoA || 0, min(prof, teto)) + dt * (fim ? 0.8 : I.run ? 2.4 : 1.7) : (J.fundoA || 0) - dt * (I.k.Space ? 3.4 : 1), 0, teto); if (I.k.Space && prof > 0.8) I.jump = false; const sub = this.sub = prof > 0.62, corre = I.run && hypot(I.moveX, I.moveY) > 0.3;
    // Ar: acaba-se mais depressa com esforço. Sem ar, o corpo sobe sozinho e já custa
    if (sub) { this.ar = max(0, this.ar - dt / (corre ? AR * 0.62 : AR)); this.ts = (this.ts || 0) + dt; if ((this.tb -= dt) < 0) { this.tb = rnd(0.35, 1.1); this.bolhas(P.x + sin(J.yaw) * 0.5, P.y + 1.3, P.z + cos(J.yaw) * 0.5, 2 + (this.ar < 0.3 ? 2 : 0)); g.audio.ruido?.('o_agua', 0.12, 0, 1.5); } if (this.ar < 0.25 && !this.av) { this.av = true; g.hud.toast('Já te falta o ar. Sobe!', 'mau'); } if (this.ar <= 0) { J.fundoA = 0; J.hurt(8 * dt); } }
    else { if (this.ts > 5) { g.fx.splash?.(P, 5, 0.6); g.audio.ruido?.('o_agua', 0.35); if (this.ar < 0.4) g.audio.voz?.('esforco', P.x, P.y + 1.5, P.z); } this.ts = 0; this.av = false; this.ar = min(1, this.ar + dt / 3.4); }
    this.eA.hidden = this.ar > 0.995 && !sub && this.na < 8; this.barra(); if (sub && !J.aposPose) { this.inc = 0; J.aposPose = this.corpo ||= (b, dt) => { const v = J.fundoA > 0.3 ? clamp(-J.vy * 0.42, -0.65, 0.95) : 0; this.inc = damp(this.inc, v, 4, dt); if (!b.rag) { b.bones[0].rotation.x += this.inc; b.bones[4].rotation.x -= this.inc * 0.35; } }; } else if (!sub && J.aposPose === this.corpo && abs(this.inc) < 0.04) J.aposPose = null; J.nadaSub = sub;
  }
  // Um minuto na água: avisa a meio e perto do fim; depois o corpo vai ao fundo
  conta(dt) {
    const g = this.g, J = g.player, a = this.na, b = this.na = min(MINUTO + 9, a + dt), passa = t => a < t && b >= t; if (g.dying || g.god) return;
    if (passa(30)) g.hud.toast('Só aguentas mais 30 segundos na água. Sai!', 'alerta'); else if (passa(48)) { g.hud.toast('Já não tens forças. Sai da água já!', 'mau'); g.audio.voz?.('esforco', J.pos.x, J.pos.y + 1.5, J.pos.z); } else if (passa(MINUTO)) g.audio.ruido?.('o_agua', 0.5);
    if (b > 48) J.dmg = max(J.dmg || 0, 0.12 + 0.2 * abs(sin(b * 2.4))); if (b >= MINUTO) { J.health -= dt * 30; J.regen = 5; if (J.health <= 0) { this.na = 0; g.wasted('Um minuto na água foi demais'); } }
  }
  // O carro caiu ao mar: abre-se a porta e sai-se a nadar, sem carregar em nada
  carro(dt) {
    const g = this.g, J = g.player, v = J.car; if (!v || v.boat && !v.voa || v.leva || g.dying || J.emb || g.city.inCity(v.pos.x, v.pos.z)) { this.tv = 0; return; } const w = waveHeight(v.pos.x, v.pos.z, g.time), f = v.voa ? v.agua || 0 : v.ejecta ? (w - v.pos.y) / 0.9 : v.sub;
    if (!(f > 0.4)) { this.tv = 0; return; } if (!this.tv) { g.fx.splash?.({ x: v.pos.x, y: w, z: v.pos.z }, 16, 1.6); g.audio.ruido?.('o_agua', 0.8); } if ((this.tv += dt) < 0.55) return; this.tv = 0; this.salta(v, w);
  }
  salta(v, w) {
    const g = this.g, J = g.player, b = J.b; if (v.ejecta && !v.voa) v.ejecta(v.vel.clone().multiplyScalar(0.4)); else {
      const s0 = v.lf ? sign(v.lf.y || 1) : 1, L = lugar(v, 0), W = v.S.W / 2 + 0.85, dir = v.up.y > 0.3 ? 1 : s0 || 1, p = { x: 0, y: 0, z: 0 }; let s = 1; for (const q of [dir, -dir]) { s = q; v.world({ x: q * W, y: 0.3, z: L?.z ?? 0 }, P0); p.x = P0.x; p.z = P0.z; if (!g.city.inCity(P0.x, P0.z)) break; }
      const de = b.sent && b.sent.v === v ? foto(b, v) : null, eF = b.sent?.e ?? 1; J.exit({ s, x: W, z: L?.z ?? 0, salta: true }); if (J.car) return; if (!g.city.inCity(p.x, p.z)) J.place(p.x, max(g.city.height(p.x, p.z) + 0.05, w - 1.3), p.z); J.vel.set(v.vel.x * 0.4, 0, v.vel.z * 0.4); if (de) new Passagem(b, v, { s, de, eF, dentro: false, livre: 0.3, dobra: 0.7, dur: 0.75 });
    }
    if (v.ctl) { v.ctl.throttle = 0; v.ctl.hand = 0; } this.na = max(this.na, 0); g.fx.splash?.({ x: J.pos.x, y: w, z: J.pos.z }, 10, 1); g.hud.toast('O carro vai ao fundo. Nada para a margem!', 'alerta');
  }
  // Para onde fica a saída mais perto: terra, ou um barco parado
  margem() {
    const g = this.g, c = g.city, P = g.player.pos; let m = 1e9, q = null; for (const v of g.meusV || []) if (v.boat && !v.voa && !v.driver && !v.removed) { const d = hypot(v.pos.x - P.x, v.pos.z - P.z); if (d < 60 && d < m) { m = d; q = [v.pos.x, v.pos.z]; } }
    for (let r = 5; r < 260 && r < m; r += r < 60 ? 5 : 12) for (let i = 0; i < 20; i++) { const a = i * PI / 10, x = P.x + sin(a) * r, z = P.z + cos(a) * r; if (c.inCity(x, z) || c.height(x, z) > SEA - 0.8) return [x, z]; } return q;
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
  // Uma barra só: o ar debaixo de água, o tempo que resta à superfície, e uma seta para a margem
  barra() {
    const g = this.g, r = 1 - this.na / MINUTO, ar = this.sub || this.ar < 0.995 && this.ar < r, k = max(0, ar ? min(this.ar, r) : r), v = round(k * 100), s = max(0, Math.ceil(MINUTO - this.na)), t = ar ? 'Ar' : `Na água: ${s} s`; if (t !== this.t0) this.eT.textContent = this.t0 = t; if (v !== this.v0) { this.v0 = v; this.eB.style.width = v + '%'; this.eA.classList.toggle('pouco', v < 34); }
    if (this.eA.hidden) return; if (!(this.tm > g.time)) { this.tm = g.time + 0.8; this.mg = g.player.swim ? this.margem() : null; } const M = this.mg, S = this.eS; if (S.hidden !== !M) S.hidden = !M; if (M) { const P = g.player.pos, a = round(-wrapAngle(Math.atan2(M[0] - P.x, M[1] - P.z) - g.player.cam.yaw) * 57.3 - 90); if (a !== this.a0) { this.a0 = a; S.style.transform = `rotate(${a}deg)`; } }
  }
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
