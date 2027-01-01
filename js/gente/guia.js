// O corpo do jogador quando uma cena toma conta dele: anda até um ponto, vira-se, faz uma pose, leva coisas na mão.
// Também aqui: as notas que correm para um aro (carregar no tempo certo), usadas a dançar, a engraxar e noutros ofícios.
import * as THREE from 'three';
import { noCorpo } from './poses.js';
import { objecto } from './aderecos.js';
import { el } from '../nucleo.js';
import { damp, dampAngle, clamp, lerp, smooth } from '../util.js';
import { G as FG } from '../physics.js';
const { hypot, atan2, abs, min } = Math;

export class Guia {
  constructor(g) { this.g = g; this.x = this.z = this.yaw = undefined; this.vel = 2.3; this.pose = 0; this.k = 0; this.w = 0; this.sp = 0; this.la = true; this.sem = 0.3; this.senta = 0; this.alto = 0; }
  // Toma conta do jogador; larga() devolve-o como estava
  liga() { const J = this.g.player; this.y0 = J.pos.y; J.preso = true; J.danca = false; J.vel.set(0, 0, 0); J.guia = dt => this.passo(dt); this.on = true; return this; }
  larga() { if (!this.on) return; this.on = false; const J = this.g.player; this.segura(null); J.guia = null; J.preso = false; if (J.st === 'foot') J.place(J.pos.x, J.pos.y + 0.03, J.pos.z); J.b.root.rotation.set(0, J.yaw, 0); }
  vai(x, z, yaw, vel = 2.3) { this.x = x; this.z = z; if (yaw !== undefined) this.yaw = yaw; this.vel = vel; this.la = false; this.colado = 0; }
  // Posição exacta neste fotograma, com o passo de quem vai a sp metros por segundo (empurrar um carro, levar um carrinho)
  cola(x, z, yaw, sp) { const J = this.g.player; this.x = undefined; this.yaw = undefined; this.la = true; J.pos.x = x; J.pos.z = z; J.yaw = yaw; this.colado = sp; }
  // Roda a câmara do jogador para trás de quem olha para yaw, sem lhe tirar o rato
  olha(yaw, seg = 1.3) { this.vy = yaw; this.tv = seg; }
  // Objecto na mão direita (aderecos.js)
  segura(nome) { const J = this.g.player; if (this.mao) { this.mao.removeFromParent(); this.mao = null; } if (nome && (this.mao = objecto(this.g, nome))) J.b.bones[10].add(this.mao); this.nome = nome; J.b.maoN = nome || ''; }
  passo(dt) {
    const g = this.g, J = g.player, b = J.b; if (this.tv > 0) { this.tv -= dt; J.cam.yaw = dampAngle(J.cam.yaw, this.vy, 4.5, dt); } let sp = this.colado || 0; if (this.x !== undefined && !this.la) { const dx = this.x - J.pos.x, dz = this.z - J.pos.z, d = hypot(dx, dz); if (d < 0.05 || (this.t0 = (this.t0 || 0) + dt) > 7) { this.la = true; this.t0 = 0; } else { sp = min(this.vel, d * 5 + 0.35); const m = min(d, sp * dt); J.pos.x += dx / d * m; J.pos.z += dz / d * m; if (d > 0.3) J.yaw = dampAngle(J.yaw, atan2(dx, dz), 10, dt); } }
    if (this.la && this.yaw !== undefined) J.yaw = dampAngle(J.yaw, this.yaw, 8, dt); if (this.mao && b !== this.b0) { b.bones[10].add(this.mao); } this.b0 = b; { const h = this.fixo === undefined && g.phys.cast(J.pos.x, J.pos.y + 0.9, J.pos.z, 0, -1, 0, 2.4, FG.RAY_STATIC); if (this.fixo !== undefined) this.y0 = this.fixo; /* sentado numa cadeira metida debaixo da mesa: conta o chão da sala */ else if (h) this.y0 = J.pos.y + 0.9 - h.timeOfImpact; else if (!g.n.dentro) { const y = g.city.ground(J.pos.x, J.pos.z); if (abs(y - this.y0) < 1.2) this.y0 = y; } J.pos.y = damp(J.pos.y, this.y0, 14, dt); } J.rb.setTranslation({ x: J.pos.x, y: J.pos.y + 0.88, z: J.pos.z }, true);
    this.sp = damp(this.sp, sp, 12, dt); J.speed = 0; if (this.sp > 0.4 && (this.pe = (this.pe || 0) + this.sp * dt) > 0.75) { this.pe = 0; g.audio.step(); } b.root.visible = true; b.root.position.set(J.pos.x, J.pos.y - this.senta + this.alto, J.pos.z); b.root.rotation.set(0, J.yaw, 0); { const s = { speed: this.sp, sit: this.senta > 0 }, M = J.forcaMira && J.mao?.a ? J.mao : null; M?.antes(b, dt, s); b.pose(dt, s); M?.depois(b, dt); } if (this.k !== this.pose) { this.w = damp(this.w, 0, 14, dt); if (this.w < 0.12 || !this.k) this.k = this.pose; } else if (this.k) this.w = min(1, damp(this.w, 1.02, 8, dt)); if (this.k) noCorpo(b, this.k, this.w, g.time, this.sem, this.batida ?? g.peds.batida); this.apos?.(b, dt);
  }
}

// Câmara emprestada: entra e sai devagar e não atravessa paredes. usa(f): f(P, A, dt) escreve a posição e o ponto para onde
// olha e devolve a abertura; o: ponto de onde a câmara não se pode separar por uma parede. solta() devolve-a ao jogador
export class Olho {
  constructor(g) { this.g = g; this.P = new THREE.Vector3(); this.A = new THREE.Vector3(); this.C = new THREE.PerspectiveCamera(); this.p0 = new THREE.Vector3(); this.q0 = new THREE.Quaternion(); this.k = 0; this.d = 1; this.meu = (c, dt) => this.ve(c, dt); }
  // livre: a câmara fica onde f a pôs, mesmo com grades ou paredes pelo meio
  usa(f, dono, dura = 0.7, livre = false) { const n = this.g.n, c = this.g.camera; if (n.vista && n.vista !== this.meu) return false; this.p0.copy(c.position); this.q0.copy(c.quaternion); this.f0 = c.fov; this.k = 0; this.dura = dura; this.f = f; this.dono = dono; this.d = 1; this.sai = 0; this.livre = livre; n.vista = this.meu; return true; }
  solta(dono) { const n = this.g.n, c = this.g.camera; if (n.vista !== this.meu || dono && this.dono !== dono) return; n.vista = null; this.p0.copy(c.position); this.q0.copy(c.quaternion); this.f0 = c.fov; this.sai = 0.45; }
  ve(c, dt) {
    const g = this.g, P = this.P, A = this.A; if (g.paused) return; g.input.look?.(); this.k = min(1, this.k + dt / this.dura); const fov = this.f(P, A, dt) || 45; if (!Number.isFinite(P.x + P.y + P.z + A.x + A.y + A.z)) return; const x = P.x - A.x, y = P.y - A.y, z = P.z - A.z, l = Math.sqrt(x * x + y * y + z * z) || 1, h = !this.livre && g.phys.cast(A.x, A.y, A.z, x / l, y / l, z / l, l + 0.25, FG.RAY_CAM), q = h ? clamp((h.timeOfImpact - 0.25) / l, 0.25, 1) : 1; this.d = q < this.d ? q : damp(this.d, q, 3, dt); P.set(A.x + x * this.d, A.y + y * this.d, A.z + z * this.d); const C = this.C; C.position.copy(P); C.up.set(0, 1, 0); C.lookAt(A); const w = smooth(0, 1, this.k); c.position.lerpVectors(this.p0, P, w); c.quaternion.slerpQuaternions(this.q0, C.quaternion, w); c.fov = lerp(this.f0, fov, w); c.updateProjectionMatrix();
  }
  // Depois da câmara do jogador: apaga o salto da saída
  depois(dt) { if (!(this.sai > 0)) return; this.sai -= dt; const c = this.g.camera, w = smooth(0, 1, clamp(this.sai / 0.45, 0, 1)); if (this.p0.distanceTo(c.position) > 12) { this.sai = 0; return; } c.position.lerp(this.p0, w); c.quaternion.slerp(this.q0, w); c.fov = lerp(c.fov, this.f0, w); c.updateProjectionMatrix(); }
}

// Notas que correm para um aro. teclas: uma letra por nota. update(dt) devolve 2 (mesmo no tempo), 1 (bem), 0 (falhou) ou null
export class Ritmo {
  constructor(g, { teclas, bpm = 100, cada = 1, ini = 4, titulo = '' }) {
    this.g = g; this.T = teclas; this.spb = 60 / bpm; this.cada = cada; this.ini = ini; this.b = 0; this.i = 0; this.pontos = 0; this.certos = 0; this.falhas = 0; this.seguidos = 0; this.fim = false; g.n.jogada = true; this.usa = [...new Set(teclas)]; const c = this.c = el('div', 'gente-ritmo'); if (titulo) c.append(el('strong', '', titulo)); const p = el('p'); this.aro = el('b'); p.append(this.aro); this.N = Array.from({ length: 6 }, () => { const n = el('i'); n.hidden = true; p.append(n); return n; }); this.p = el('span', '', ''); c.append(p, this.p); document.querySelector('#hud').append(c);
  }
  tempo(i) { return this.ini + i * this.cada; }
  update(dt, b) {
    if (this.fim) return null; const g = this.g, I = g.input; if (b === undefined) this.b += dt / this.spb; else this.b = b; let r = null, k = null; for (const t of this.usa) if (I.hit['Key' + t]) { I.hit['Key' + t] = 0; k = t; } const D = (this.b - this.tempo(this.i)) * this.spb; // segundos depois da nota
    if (k !== null) { if (D > -0.3) { const q = abs(D); r = k === this.T[this.i] && q < 0.2 ? (q < 0.09 ? 2 : 1) : 0; } } else if (D > 0.2) r = 0; if (r !== null) { this.i++; if (r) { this.pontos += r; this.certos++; this.seguidos++; } else { this.falhas++; this.seguidos = 0; } this.aro.className = ''; void this.aro.offsetWidth; this.aro.className = r === 2 ? 'optimo' : r ? 'bom' : 'mau'; this.p.textContent = r === 2 ? 'Mesmo no tempo!' : r ? 'Boa' : 'Fora de tempo'; if (this.i >= this.T.length) this.fim = true; }
    for (let j = 0; j < 6; j++) { const n = this.N[j], i = this.i + j, f = (this.tempo(i) - this.b) * this.spb; if (i >= this.T.length || f > 2.4) { n.hidden = true; continue; } n.hidden = false; if (n.t !== i) { n.t = i; n.textContent = this.usa.length > 1 ? this.T[i] : ''; } n.style.transform = `translateX(${(f * 150).toFixed(1)}px)`; } return r;
  }
  get nota() { return this.pontos / (this.T.length * 2); }
  fecha() { this.c.remove(); this.fim = true; this.g.n.jogada = false; }
}
export const CSS = `.gente-ritmo{position:absolute;left:50%;bottom:92px;width:min(460px,78vw);margin-left:calc(min(460px,78vw)/-2);text-align:center;font:700 18px/1.2 var(--ui);color:var(--salt);text-shadow:0 1px 3px rgba(0,0,0,.8)}
.gente-ritmo strong{display:block;text-align:left}.gente-ritmo>span{position:absolute;right:0;top:0;color:var(--sun,#ffd24a)}
.gente-ritmo p{position:relative;height:52px;margin:6px 0;background:linear-gradient(90deg,rgba(14,20,24,.82),rgba(14,20,24,.55) 70%,rgba(14,20,24,0));border-left:4px solid var(--lat);overflow:hidden}
.gente-ritmo p>b{position:absolute;left:40px;top:5px;width:42px;height:42px;border:4px solid var(--salt);border-radius:50%;box-sizing:border-box}
.gente-ritmo p>i{position:absolute;left:45px;top:10px;width:32px;height:32px;border-radius:50%;background:var(--lat2);color:#fff;font:800 19px/32px var(--ui);font-style:normal}
.gente-ritmo b.optimo{animation:gopt .3s}.gente-ritmo b.bom{animation:gbom .3s}.gente-ritmo b.mau{animation:gmau .3s}
@keyframes gopt{0%{transform:scale(1.5);border-color:#ffd24a;background:rgba(255,210,74,.6)}}@keyframes gbom{0%{transform:scale(1.25);border-color:#7fe08a}}@keyframes gmau{0%,60%{transform:translateX(-5px);border-color:#ff5a4a}30%{transform:translateX(5px)}}
.gente-foto{position:absolute;right:26px;top:150px;margin:0;padding:9px 9px 0;background:#fbfaf5;box-shadow:0 8px 26px rgba(0,0,0,.45);transform:rotate(-3deg);animation:gfoto .45s cubic-bezier(.2,1.4,.5,1);z-index:3}.gente-foto canvas{display:block;width:280px;height:186px;background:#33424a}.gente-foto figcaption{font:600 17px/1.15 var(--ui);color:#1c1410;text-shadow:none;padding:7px 4px 9px;max-width:276px}.gente-foto.sai{transition:transform .5s,opacity .5s;transform:rotate(4deg) translateX(130%);opacity:0}
@keyframes gfoto{0%{transform:rotate(9deg) translateY(-60px) scale(.8);opacity:0}}
.gente-clarao{position:fixed;inset:0;background:#fff;z-index:4;pointer-events:none;animation:gclarao .55s ease-out forwards}@keyframes gclarao{0%{opacity:.95}100%{opacity:0}}
.gente-mira{position:absolute;inset:13% 24%;pointer-events:none;background:linear-gradient(#fff,#fff) 0 0/34px 3px,linear-gradient(#fff,#fff) 0 0/3px 34px,linear-gradient(#fff,#fff) 100% 0/34px 3px,linear-gradient(#fff,#fff) 100% 0/3px 34px,linear-gradient(#fff,#fff) 0 100%/34px 3px,linear-gradient(#fff,#fff) 0 100%/3px 34px,linear-gradient(#fff,#fff) 100% 100%/34px 3px,linear-gradient(#fff,#fff) 100% 100%/3px 34px;background-repeat:no-repeat;opacity:.85;text-align:center;font:400 74px/1 var(--sign);color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.6);display:grid;place-items:center}
.gente-mira.certa{box-shadow:inset 0 0 0 2px rgba(127,224,138,.85),0 0 0 1px rgba(127,224,138,.35);opacity:1}.gente-nit{position:absolute;inset:0;pointer-events:none}
.gente-barra{position:absolute;left:50%;bottom:104px;width:300px;margin-left:-150px;text-align:center;font:700 17px/1.2 var(--ui);color:var(--salt);text-shadow:0 1px 3px rgba(0,0,0,.8)}.gente-barra div{position:relative;height:14px;margin-top:6px;background:rgba(14,20,24,.8);border-radius:2px;overflow:hidden}.gente-barra i{position:absolute;left:0;top:0;bottom:0;width:0;background:var(--foam)}.gente-barra u{position:absolute;top:-2px;bottom:-2px;background:rgba(127,224,138,.45)}.gente-barra em{position:absolute;top:0;bottom:0;width:5px;margin-left:-2px;background:var(--salt)}
.gente-domino{position:absolute;left:50%;bottom:112px;width:min(740px,94vw);margin-left:calc(min(740px,94vw)/-2);text-align:center}.gente-domino p{margin:0 0 5px;font:700 17px/1.2 var(--ui);color:var(--salt);text-shadow:0 1px 3px rgba(0,0,0,.85)}.gente-domino canvas{display:block;width:100%;background:linear-gradient(rgba(46,30,18,.82),rgba(46,30,18,.5));border-radius:6px}.toque .gente-domino{bottom:78px;width:min(560px,62vw);margin-left:calc(min(560px,62vw)/-2)}
.sheet.gente-jornal{background:#ece5d2;color:#211b15;width:min(620px,100%);text-shadow:none}.gente-jornal h2{font:700 44px/1 Georgia,'Times New Roman',serif;border-bottom:3px double #211b15;padding-bottom:8px}.gente-jornal .sub2{font:italic 15px/1.3 Georgia,serif;color:#5a4f42}.gente-jornal h3{font:700 23px/1.15 Georgia,serif;margin:16px 0 4px;color:#211b15}.gente-jornal .corpo p{font:400 17px/1.4 Georgia,serif;margin:0 0 6px;color:#2c251e}.gente-jornal .duas{columns:2;column-gap:22px;border-top:1px solid #a89b85;margin-top:14px;padding-top:10px}.gente-jornal .duas p{break-inside:avoid}.gente-jornal .row{background:rgba(33,27,21,.1);color:#211b15}.gente-jornal .row em{color:#9c3a17}
.gente-album{display:grid;grid-template-columns:1fr 1fr;gap:10px}.gente-album figure{margin:0;background:#fbfaf5;padding:5px 5px 0}.gente-album canvas{width:100%;display:block}.gente-album figcaption{font:600 14px/1.15 var(--ui);color:#1c1410;text-shadow:none;padding:4px 2px 6px}
#escolhas.duas{grid-template-columns:1fr 1fr;width:min(720px,100%)}#escolhas.duas button{font-size:17px;min-height:38px;text-align:left}
.toque .gente-ritmo{bottom:120px}.toque .gente-ritmo p{height:44px}.toque .gente-ritmo p>b{top:1px}.toque .gente-ritmo p>i{top:6px}.toque .gente-barra{bottom:124px}.toque .gente-foto{right:auto;left:calc(146px + var(--sl,0px));top:58px}.toque .gente-foto.sai{transform:rotate(-7deg) translateX(-140%)}.toque .gente-foto.dir{left:auto;right:120px}.toque .gente-foto.dir.sai{transform:rotate(4deg) translateX(130%)}.toque .gente-foto canvas{width:190px;height:126px}.toque .gente-foto figcaption{font-size:14px;max-width:186px}`;
// Barra pequena: equilíbrio, água no bidão, calor da marmita
export class Barra {
  constructor(titulo, { cor, zona } = {}) { const c = this.c = el('div', 'gente-barra'); this.t = el('span', '', titulo); const d = el('div'); this.i = el('i'); if (cor) this.i.style.background = cor; if (zona) { const u = el('u'); u.style.left = zona[0] * 100 + '%'; u.style.width = (zona[1] - zona[0]) * 100 + '%'; d.append(u); } this.m = el('em'); this.m.hidden = true; d.append(this.i, this.m); c.append(this.t, d); document.querySelector('#hud').append(c); }
  // v: cheio 0..1; m: ponteiro 0..1
  poe(v, m, texto, cor) { if (v !== null && v !== undefined) this.i.style.width = clamp(v, 0, 1) * 100 + '%'; if (m !== undefined) { this.m.hidden = false; this.m.style.left = clamp(m, 0, 1) * 100 + '%'; } if (texto !== undefined && this.t.textContent !== texto) this.t.textContent = texto; if (cor) this.i.style.background = cor; }
  fecha() { this.c.remove(); }
}
