// A passagem de ano na Marginal: um palco de costas para a baía, kuduro, a contagem decrescente no ecrã, no céu e no jogo de cada pessoa, e o
// fogo de artifício sobre a água quando dá a meia-noite. js/comum.js diz a que segundo ela é; tudo o resto são contas iguais em todos os
// jogos. De uns para os outros só passa quem está a dançar, em que lugar, e quantos foguetes já lançou.
// Espectaculo é o que se vê, para toda a gente, esteja onde estiver na cidade. Ano é a parte de quem lá vai: dançar, lançar foguetes e a prenda.
import * as THREE from 'three';
import { ANO, acaso, anoNovo, badalada, cifra, titulo } from '../comum.js';
import { Montagem, Papelinhos, palco } from '../civica/palco.js';
import { Tribuna } from '../civica/campanha.js';
import { dancar } from '../noite/sessao.js';
import { gesto } from '../gente/gestos.js';
import { arreda } from './sitio.js';
import { DANCAS, POSE } from '../gente/poses.js';
import { SEA, SOMA, U } from '../materials.js';
import { col } from '../geo.js';
import { clamp, damp, dampAngle, fmtKz, rng } from '../util.js';
import { TEL } from '../versao.js';
import { CORES, Drones, Fogos } from './fogos.js';
import { festa } from '../musica/faixas.js';

const { PI, abs, atan2, ceil, cos, exp, floor, hypot, max, min, random, round, sin } = Math, TAU = PI * 2, SERIF = '"Lilita One","Arial Black",Impact,sans-serif';
// O palco (a frente dá para a estrada), o meio da roda, a caixa dos foguetes, as barcaças de onde sai o fogo e o desenho dos drones
export const PALCO = { x: -363.2, y: 0.16, z: 74.5, yaw: PI / 2 }, DANCA = { x: -357.4, z: 74.5 }, CAIXA = { x: -363.8, z: 85.2 }, BAIA = { x: -497, z: 50 }, LUZES = { x: -490, y: 32, z: 147 }, FOGUETES = 6, RODA = 1.35;
// O que já lá está, para ninguém ficar em cima: palmeiras, bancos e candeeiros
const TEM = [[-352, 63], [-352, 76], [-352, 89], [-363, 81], [-361.5, 63], [-361.5, 89], [-364.3, 68], [-364.3, 94], [-349.7, 78]];
const CSS = '#contagem{position:absolute;left:0;right:0;top:12%;z-index:3;text-align:center;font:400 min(25vh,210px)/1 "Lilita One","Arial Black",Impact,sans-serif;color:#ffd75e;text-shadow:0 .03em 0 #a33a08,0 .05em .22em rgba(0,0,0,.65);pointer-events:none}#contagem[hidden]{display:none}.toque #contagem{top:17%;font-size:26vh}#contagem.novo{top:7%;font-size:min(12vh,96px)}.toque #contagem.novo{top:15%;font-size:13vh}.toque #hud:has(#contagem:not([hidden])) :is(#evento,.passo){visibility:hidden}';

// ---------- O guião do fogo ----------
// Uma lista de tiros, a contar da meia-noite: poucos antes (nenhum no último minuto), a abertura, uma parte animada, uma calma só com
// salgueiros, a subida e o final. Se a festa for curta, encolhe tudo por igual. É a mesma para toda a gente; fica: não se salta em nenhum aparelho
export function guiao(e) {
  const M0 = badalada(e), h = cifra(e.i), L = [], antes = (M0 - e.t0) / 1000, resto = (e.t1 - M0) / 1000 - 6, K = Object.keys(CORES), S = [['bola', 0.34], ['duas', 0.54], ['palma', 0.7], ['estala', 0.84], ['anel', 0.92], ['salgueiro', 1]]; let n = 0;
  const a = k => acaso(h, n * 16 + k), cor = k => CORES[K[floor(a(k) * K.length)]], tiro = (t, o = {}) => { n++; const u = a(1), k = o.k || S.find(q => u < q[1])[0], doce = k === 'salgueiro' || k === 'palma', z = o.z ?? BAIA.z - 66 + a(6) * 128; L.push({ t, k, cor: doce ? (a(9) < 0.7 ? CORES.ouro : CORES.prata) : cor(2), cor2: cor(3), x: -478 - a(4) * 40, y: 56 + 40 * exp(-(((z - 66) / 40) ** 2)) + a(5) * 28, z, v: 0.86 + a(7) * 0.3, cauda: 0.55 + a(14) * 0.9, muda: k === 'bola' && a(8) < 0.35, sobe: 1.35 + a(10) * 0.45, sorte: a(11), ...o }); };
  for (let t = 24 - antes; t < -62; t += 34 + acaso(h, 7000 + n) * 14) tiro(t, { fica: true });
  for (let j = 0; j < 7; j++) tiro(0.04 + abs(j - 3) * 0.13, { k: j % 2 ? 'palma' : 'bola', cor: j % 2 ? CORES.ouro : CORES.vermelho, z: BAIA.z - 64 + j * 21, y: 72 + (j % 2) * 14 + 26 * exp(-(((j - 3) / 1.6) ** 2)), v: 1.12, cauda: 1.2, muda: false, fica: true }); tiro(1.6, { k: 'sol', cor: CORES.laranja, cor2: CORES.ouro, x: -492, y: 100, z: BAIA.z + 8, v: 1.5, fica: true });
  const c = clamp((resto - 6) / 172, 0.1, 1), leva = (de, ate, p0, p1, o) => { for (let t = de; t < ate;) { tiro(t * c, o?.()); t += max(0.17 / c, (p0 + (p1 - p0) * (t - de) / (ate - de)) * (0.7 + 0.6 * acaso(h, 9000 + n))); } };
  const fila = (t, p, q, volta) => { for (let j = 0; j < 7; j++) tiro(t * c + j * 0.14, { k: 'bola', cor: CORES[j % 2 ? q : p], z: BAIA.z - 64 + (volta ? 6 - j : j) * 21, y: 42 + 9 * sin(j * PI / 6), v: 0.6, cauda: 1.5, sobe: 1.1, muda: false }); };
  leva(3.4, 75, 0.74, 0.52); for (const [t, p, q, v] of [[8.5, 'ouro', 'vermelho', 0], [28, 'azul', 'prata', 1], [41, 'verde', 'ouro', 0], [63, 'rosa', 'turquesa', 1], [112, 'ouro', 'laranja', 0], [131, 'prata', 'roxo', 1]]) fila(t, p, q, v);
  for (let j = 0; j < 3; j++) tiro((14 + j * 0.35) * c, { k: 'coracao', cor: CORES.vermelho, z: BAIA.z - 42 + j * 42, y: 72 + (j === 1 ? 26 : 0), v: 1.15, fica: true }); tiro(47 * c, { k: 'sol', cor: CORES.laranja, x: -492, y: 98, z: BAIA.z + 8, v: 1.35, fica: true });
  leva(76, 104, 1.5, 1.15, () => ({ k: 'salgueiro', v: 1.15, cauda: 1 })); leva(105, 150, 0.74, 0.36); leva(150, 165, 0.27, 0.2, () => ({ cor: a(12) < 0.5 ? CORES.vermelho : CORES.ouro, k: a(13) < 0.5 ? 'bola' : 'palma' })); for (let j = 0; j < 5; j++) tiro(166.8 * c + abs(j - 2) * 0.14, { k: 'salgueiro', cor: CORES.ouro, z: BAIA.z - 64 + j * 32, y: 82 + 26 * exp(-(((j - 2) / 1.3) ** 2)), v: 1.4, cauda: 1.15, fica: true });
  for (let t = 192 * c; t < resto; t += 20 + acaso(h, 8000 + n) * 15) tiro(t, { fica: true }); return L.filter(o => o.t < resto).sort((p, q) => p.t - q.t);
}

// ---------- Desenhos ----------
const sol = (c, x, y, r, cor, raios = 14) => { c.fillStyle = c.strokeStyle = cor; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.lineWidth = r * 0.16; c.lineCap = 'round'; for (let i = 0; i < raios; i++) { const a = i / raios * TAU; c.beginPath(); c.moveTo(x + cos(a) * r * 1.3, y + sin(a) * r * 1.3); c.lineTo(x + cos(a) * r * 1.75, y + sin(a) * r * 1.75); c.stroke(); } };
const letra = (c, t, x, y, k, w, cor, f = SERIF) => { let s = k; do { c.font = `400 ${round(s)}px ${f}`; s *= 0.95; } while (c.measureText(t).width > w && s > 8); c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); };
const noite = (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a0f33'); g.addColorStop(0.55, '#4a1546'); g.addColorStop(1, '#e0561b'); c.fillStyle = g; c.fillRect(0, 0, w, h); };
const fundo = ano => (c, w, h) => { const s = String(ano); noite(c, w, h); sol(c, w / 2, h * 0.7, h * 0.22, '#ffb52e', 18); letra(c, 'LUANDA', w / 2, h * 0.2, h * 0.34, w * 0.92, '#fff6df'); letra(c, s.slice(0, 2), w * 0.17, h * 0.66, h * 0.52, w * 0.3, '#ffd75e'); letra(c, s.slice(2), w * 0.83, h * 0.66, h * 0.52, w * 0.3, '#ffd75e'); }; /* o DJ e a mesa tapam o meio */
// O ecrã grande: as horas que faltam, o algarismo dos últimos dez segundos e o ano novo
export function ecra(c, w, h, f, ano) {
  if (f > 10) { noite(c, w, h); letra(c, 'PASSAGEM DE ANO', w / 2, h * 0.15, h * 0.17, w * 0.92, '#ffe2a6'); const s = ceil(f), H = floor(s / 3600), m = floor(s / 60) % 60, q = String(s % 60).padStart(2, '0'); letra(c, H ? `${H}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}`, w / 2, h * 0.57, h * 0.62, w * 0.94, '#ffffff'); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(w * 0.06, h * 0.91, w * 0.88, h * 0.035); c.fillStyle = '#ffd75e'; c.fillRect(w * 0.06, h * 0.91, w * 0.88 * (1 - (s % 60) / 60), h * 0.035); return; }
  if (f > 0) { const n = ceil(f), g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.6); g.addColorStop(0, n % 2 ? '#ff9a2e' : '#ff5a3c'); g.addColorStop(1, n % 2 ? '#8a1f0a' : '#3a0f3f'); c.fillStyle = g; c.fillRect(0, 0, w, h); letra(c, String(n), w / 2, h * 0.53, h * 1.02, w, '#fff'); return; }
  const k = floor(-f * 2), C = ['#ff5a3c', '#ffd75e', '#36c5d8', '#ffffff']; noite(c, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = C[(i + k) % 4]; c.beginPath(); c.arc(acaso(i, 1) * w, acaso(i, 2) * h, h * (0.008 + 0.014 * acaso(i + k, 3)), 0, TAU); c.fill(); } if (floor(-f / 6) % 2) { sol(c, w * 0.2, h * 0.5, h * 0.2, '#ffb52e'); letra(c, String(ano), w * 0.63, h * 0.53, h * 0.72, w * 0.64, '#ffffff'); } else { letra(c, 'FELIZ', w / 2, h * 0.27, h * 0.42, w * 0.9, '#ffd75e'); letra(c, 'ANO NOVO', w / 2, h * 0.7, h * 0.46, w * 0.92, '#ffffff'); }
}
// Onde fica o público: à volta da roda, no calçadão, com um corredor para se ver quem dança
export const publico = () => { const R = rng(31), L = []; for (const r of [3.5, 4.8, 6.1, 7.5, 8.9, 10.3, 11.7]) { const k = floor(TAU * r / 1.25); for (let i = 0; i < k; i++) { const a = i / k * TAU + r, x = DANCA.x + sin(a) * r + (R() - 0.5) * 0.35, z = DANCA.z + cos(a) * r + (R() - 0.5) * 0.35; if (x < -360.4 || x > -350.9 || (x > DANCA.x && x < -351.6 && abs(z - DANCA.z) < 1.7) || TEM.some(p => hypot(x - p[0], z - p[1]) < 0.95)) continue; L.push([x, PALCO.y, z, atan2(PALCO.x + 1 - x, PALCO.z - z) + (R() - 0.5) * 0.3]); } } return L; }; /* os da frente primeiro */
export const GENTE = ['jov1', 'jov2', 'jov4', 'jov6', 'jov7', 'jov8', 'jov9', 'jov10', 'jov11', 'p2', 'p5', 'p9', 'p12', 'p13', 'mama1', 'mama3', 'elega1', 'elega3', 'elega6', 'elega8', 'elego1', 'elego3', 'elego4', 'noite1', 'noite2', 'kotaj', 'avo1'];
// Quem estiver onde o palco vai aparecer dá um passo para a frente dele. Os carros de quem joga vão para a berma; os da rua vão-se embora
export function desimpede(g) {
  const m = g.n.m, J = g.player, c = J.car, p = c ? c.pos : J.pos; if (p.x < -360 && p.x > -366.5 && p.z > 68.5 && p.z < 80.5 && p.y < 9) { if (!c) J.place(DANCA.x + 1, PALCO.y + 0.05, DANCA.z, J.yaw); else { J.exit?.(); J.place(DANCA.x + 1, PALCO.y + 0.05, DANCA.z, J.yaw); } }
  for (const v of [...g.vehicles]) { if (v.remoto || v === J.car || v.pos.x > -350.2 || v.pos.x < -366.5 || v.pos.z < 62 || v.pos.z > 87.5 || v.pos.y > 9) continue; if (m.frota?.minhas?.some(e => e.v === v)) { const q = m.frota.lugarLivre(v.S, { x: -344, z: PALCO.z }, 3, 140); v.teleport(q.x, g.city.ground(q.x, q.z) + 0.7, q.z, q.yaw); } else v.remove(); }
}
// Quatro focos a varrer o céu, para se ver de longe onde é
export function feixes(g) {
  const G = new THREE.CylinderGeometry(3.4, 0.16, 95, 14, 1, true).translate(0, 47.5, 0), grupo = new THREE.Group(); ['#ff8a3a', '#36c5d8', '#ffd75e', '#ff5a8a'].forEach((k, i) => { const c = col(k), m = new THREE.Mesh(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...SOMA, uniforms: { n: U.uNight, c: { value: new THREE.Vector3(...c) } }, vertexShader: 'varying float d,b; void main(){ d=position.y/95.; vec4 p=modelViewMatrix*vec4(position,1.); b=abs(dot(normalize(normalMatrix*vec3(normal.x,0.,normal.z)),normalize(p.xyz))); gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float n; uniform vec3 c; varying float d,b; void main(){ gl_FragColor=vec4(c*2.,n*.12*pow(clamp(1.-d,0.,1.),1.5)*b*b*b); }' })); m.position.set(PALCO.x - 1.2 + (i % 2) * 0.5, 4.4, PALCO.z + (i - 1.5) * 2.3); m.renderOrder = 58; m.frustumCulled = false; grupo.add(m); }); g.scene.add(grupo); return grupo;
}

export class Espectaculo {
  constructor(g, e) { this.g = g; this.e = e; this.M0 = badalada(e); this.ano = anoNovo(e); this.L = guiao(e); this.i = 0; this.t = (g.comum.agora - this.M0) / 1000; this.d = 1e9; this.ult = -99; this.tl = 0; this.agua = []; this.seg = null; this.dito = {}; this.fogos = new Fogos(g); this.drones = new Drones(g, LUZES.x, LUZES.y, LUZES.z, 3.6); this.F = feixes(g); this.pap = new Papelinhos(g); this.barcacas(); [...this.fogos.m, this.drones.p, this.F.children[0]].forEach((o, i) => g.n.daqui(0.8 + i * 0.7, () => { if (o.parent) try { g.renderer.compile(o, g.camera, g.scene); } catch { /* fica para quando aparecer */ } })); g.audio.forja?.pede?.(['f_sobe', 'f_abre', 'f_crepita', 'f_navio'], true); /* os sons do fogo vêm antes do primeiro foguete */ g.n.estilo('ano', CSS); }
  // viva: ainda está marcada. Devolve false quando já não há nada para mostrar
  update(dt, viva) {
    const g = this.g, T = g.comum.agora, P = g.focus, dentro = !!g.n.dentro, e = this.e; this.t = (T - this.M0) / 1000; this.d = dentro ? 1e9 : hypot(P.x - ANO.x, P.z - ANO.z); if (!viva && !this.fim) this.fim = T; const ha = viva && T >= e.t0, fica = this.P && this.d < 90 && (viva || T - this.fim < 150000);
    if (fica || (ha && this.d < (this.P ? 230 : 205))) { if (!this.P) this.monta(); } else if (this.P) this.desmonta(); this.B.mostra(ha && hypot(P.x - BAIA.x, P.z - BAIA.z) < 640); this.ceu(dt, ha, !dentro && U.uNight.value > 0.3); if (this.P) this.praca(dt, ha); if (ha) this.conta(); else if (this.n) this.n.hidden = true; return viva || !!this.P || T - this.fim < 6000;
  }
  tira() { this.desmonta(); this.fogos.tira(); this.drones.tira(); this.F.removeFromParent(); this.F.children[0].geometry.dispose(); for (const m of this.F.children) m.material.dispose(); this.B.tira(); this.pap.para(); this.n?.remove(); const W = this.g.water?.fogo; if (W) W.uFgN.value = 0; }

  // ---------- No céu ----------
  ceu(dt, ha, ve) {
    const g = this.g, F = this.fogos, t = this.t, c = g.camera.position, longe = hypot(c.x - BAIA.x, c.z - BAIA.z) > 480;
    while (this.i < this.L.length && this.L[this.i].t - 1.9 < t) { const o = this.L[this.i++]; if (!ha || o.t < t - 0.2 || (TEL && !o.fica && o.t - this.ult < 0.42)) continue; this.ult = o.t; o.clarao = o.t - (this.uc ?? -9) > 0.36 ? 1 : 0.2; if (o.clarao === 1) this.uc = o.t; F.tiro(longe ? this.ca(o) : { ...o, de: [BAIA.x, BAIA.z + 40 * clamp(round((o.z - BAIA.z) / 40), -1, 1)] }); }
    for (const o of F.update(t, ve)) if (ve) this.abriu(o, longe);
    this.drones.mostra(ha ? this.letras() : '', this.cor, t > -61 && t < 0 ? 0.55 : 2); this.drones.update(dt, g.time, ve && !longe); this.F.visible = ve && this.d < 900 && ha; if (this.F.visible) this.F.children.forEach((m, i) => { m.rotation.set(sin(g.time * 0.31 + i * 2.1) * 0.34, 0, 0.3 + cos(g.time * 0.23 + i * 1.7) * 0.3); });
    const W = g.water?.fogo; if (W) { let n = 0; this.agua = this.agua.filter(o => g.time - o.q < 1.6); if (!longe) for (const o of this.agua.slice(-4)) { const k = (1 - (g.time - o.q) / 1.6) ** 2 * o.v; W.uFg.value[n].set(o.x, o.y, o.z); W.uFgC.value[n++].set(...o.cor).multiplyScalar(k); } W.uFgN.value = n; }
  }
  // Para quem está noutro bairro, o fogo é o mesmo mas abre ali à frente, para os lados da Marginal: naquela noite há fogo em toda a cidade
  ca(o) { const c = this.g.camera.position, a = atan2(BAIA.x - c.x, BAIA.z - c.z), s = sin(a), k = cos(a), f = 190 - (o.x - BAIA.x), u = BAIA.z - o.z, p = (f, u) => [c.x + s * f + k * u, c.z + k * f - s * u], [x, z] = p(f, u); return { ...o, x, z, y: max(c.y, 0) + o.y - 2, de: p(190, u * 0.5) }; }
  abriu(o, longe) {
    const g = this.g, A = g.audio, c = g.camera.position, d = hypot(o.x - c.x, o.y - c.y, o.z - c.z), m = o.v * (longe ? 0.55 : 1); /* no máximo três clarões por segundo, para não encandear ninguém */ if (g.time - this.tl > 0.36) { this.tl = g.time; g.fx.luz(o.x, o.y, o.z, 430, o.cor.map(v => (v + 0.5) * 0.62 * m), 0.75); } this.agua.push({ ...o, q: g.time });
    if (g.time - (this.tb || 0) > 0.11) this.tb = g.time; else return; A.toca?.('f_abre', { v: 3 * m, r: 1.32 - o.v * 0.32 + random() * 0.12, x: o.x, y: o.y, z: o.z, raio: 900, eco: 0.5 }); if (o.k === 'estala' || (o.k === 'salgueiro' && random() < 0.6)) A.toca?.('f_crepita', { v: 0.26 * m, r: 0.9 + random() * 0.25, pan: A.lado ? A.lado(o.x - c.x, o.z - c.z, d) * 0.7 : 0, quando: min(1.2, d / 343) + (o.k === 'estala' ? 0.95 : 1.6), bus: A.amb, f: 5200 });
  }
  // Um foguete lançado da caixa do calçadão por quem lá está
  foguete(n, quem) { const g = this.g, h = cifra(String(quem)), r = k => acaso(h, n * 8 + k), K = ['bola', 'estala', 'duas', 'anel', 'coracao', 'palma'], C = Object.values(CORES); this.fogos.tiro({ t: this.t + 1.45, k: K[floor(r(1) * K.length)], cor: C[floor(r(2) * C.length)], cor2: C[floor(r(3) * C.length)], x: -398 - r(4) * 26, y: 34 + r(5) * 13, z: CAIXA.z + (r(6) - 0.5) * 38, de: [CAIXA.x, CAIXA.z], v: 0.6, sobe: 1.35, sorte: r(7) }); g.audio.toca?.('f_sobe', { v: 1.1, r: 0.92 + r(1) * 0.2, x: CAIXA.x, y: 2, z: CAIXA.z, raio: 160, eco: 0.4 }); g.fx.dust?.({ x: CAIXA.x, y: 1, z: CAIXA.z }, 4); }
  // O que os drones escrevem: antes, os minutos que faltam e uns desenhos; no último minuto, os segundos; depois, o ano
  letras() { const t = this.t; if (t < -61) { const k = floor(this.g.comum.seg / 9) % 4; this.cor = [CORES.prata, CORES.laranja, CORES.ouro, CORES.rosa][k]; return [`${ceil(-t / 60)} MIN`, 'sol', 'LUANDA', 'coracao'][k]; } if (t < 0) { const s = ceil(-t); this.cor = s > 10 ? CORES.prata : s % 2 ? CORES.ouro : CORES.laranja; return String(s); } const k = t < 9 ? 0 : floor((t - 9) / 8 + 1) % 4; this.cor = [CORES.ouro, CORES.turquesa, CORES.laranja, CORES.rosa][k]; return [String(this.ano), 'FELIZ|ANO NOVO', 'sol', 'coracao'][k]; }
  // Três barcaças fundeadas na baía, com uma luz encarnada cada uma
  barcacas() { const B = this.B = new Montagem(this.g, BAIA.x, SEA, BAIA.z, 0); for (const z of [-40, 0, 40]) { B.caixa(0, -0.7, z, 9, 1.5, 5, '#2a3036', { solido: true }); B.caixa(0, 0.8, z, 8.6, 0.08, 4.6, '#6a5138'); for (let k = 0; k < 8; k++) B.caixa(-3 + (k % 4) * 2, 0.88, z + (k < 4 ? -1 : 1), 0.7, 0.9, 0.7, '#3b4046'); B.tubo([[4.1, 0.8, z], [4.1, 3.1, z]], 0.04, '#b9bdc0', 5); B.caixa(4.1, 3.1, z, 0.22, 0.22, 0.22, '#ff3a22', { neon: 4 }); } B.acaba(); }

  // ---------- Os segundos ----------
  get livre() { const g = this.g; return g.state === 'play' && !g.paused && !g.missions.run && !g.cut && !g.dying && !g.n.falando; }
  conta() {
    const s = ceil(-this.t), era = this.seg; if (s === era) return; this.seg = s; const g = this.g, perto = this.d < 90; if (s > 0 && s <= 10) { if (this.livre) this.numero(s); if (perto) { if (s === 10) this.G?.reage?.('onda', 10.5); g.n.m.gente?.mult?.clamor?.(this.d + 14, 0.35 + (10 - s) * 0.07); } } else if (this.n && !this.n.hidden && !(this.tn > g.time)) this.n.hidden = true;
    if (s <= 0 && era !== null && era > 0 && era < 4) this.badala();
  }
  letreiro(txt, novo) { if (!this.n) { this.n = document.createElement('div'); this.n.id = 'contagem'; this.n.setAttribute('aria-live', 'off'); document.querySelector('#hud').append(this.n); } const n = this.n; n.className = novo ? 'novo' : ''; n.hidden = false; n.textContent = txt; if (this.g.avisos) this.g.avisos.silencio = performance.now() + (novo ? 4600 : 1600); return n; }
  numero(s) {
    const g = this.g, A = g.audio, n = this.letreiro(String(s)); n.style.color = s % 2 ? '#ffd75e' : '#ffffff'; n.animate?.([{ transform: 'scale(1.45)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.16 }, { transform: 'scale(.96)', opacity: 1, offset: 0.72 }, { transform: 'scale(.9)', opacity: 0 }], { duration: 990, fill: 'forwards' });
    A.tone?.(s < 4 ? 880 : 660, s < 4 ? 880 : 660, 0.16, 0.16, 'triangle');
  }
  // Meia-noite
  badala() {
    const g = this.g, A = g.audio; if (g.state === 'play') { if (!g.missions.run && !g.cut) { const n = this.letreiro('Feliz ano novo!', true); n.style.color = '#ffd75e'; this.tn = g.time + 4.4; n.animate?.([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.1 }, { transform: 'scale(1)', opacity: 1, offset: 0.86 }, { transform: 'scale(1.04)', opacity: 0 }], { duration: 4300, fill: 'forwards' }); } A.success?.(); A.tone?.(1320, 1320, 0.5, 0.2, 'triangle'); } [[-560, 20, 0.8, 0.2], [-600, 150, 1, 0.9], [-470, 330, 1.26, 1.7]].forEach(([x, z, r, q]) => A.toca?.('f_navio', { v: this.d < 700 ? 2.2 : 0.9, r, x, y: 6, z, raio: 1500, quando: q, eco: 0.6 }));
    if (this.P && this.d < 230) { if (this.G) { this.G.pose = 'festeja'; this.G.forca = 1; } this.pap.chove(ANO.x, PALCO.y, ANO.z, 9.5, 30, ['#ff5a3c', '#ffd75e', '#f7f1e3', '#36c5d8']); if (this.d < 120) g.n.m.gente?.mult?.clamor?.(this.d, 1.8); }
  }

  // ---------- Na praça ----------
  monta() {
    const g = this.g, n = g.n, m = n.m, h = 0.85; desimpede(g);
    this.P = palco(g, PALCO.x, PALCO.y, PALCO.z, PALCO.yaw, { w: 7, d: 3.4, h, cor: '#15181c', larg: 5.4, alt: 2.5, pulpitos: [], brilho: 0.75, cores: ['#ff7a3a', '#ffd75e', '#36c5d8'], fundo: fundo(this.ano) }); const X = this.X = new Montagem(g, PALCO.x, PALCO.y, PALCO.z, PALCO.yaw);
    // Mesa do DJ, com dois pratos e o sol à frente
    X.caixa(0, h, -0.3, 2.1, 0.9, 0.6, '#1b1d22', { solido: true }); X.caixa(0, h + 0.9, -0.3, 2.2, 0.04, 0.7, '#2c3038'); for (const a of [-0.6, 0.6]) X.a.lathe(a, -0.3, [[0.001, h + 0.985], [0.19, h + 0.98], [0.2, h + 0.94], [0.001, h + 0.94]], 20, [0.05, 0.05, 0.055]); X.a.cbox(0, h + 0.97, -0.3, 0.36, 0.06, 0.4, [0.09, 0.09, 0.1]); for (let k = 0; k < 8; k++) X.caixa(-0.12 + (k % 4) * 0.08, h + 1, -0.38 + ((k / 4) | 0) * 0.14, 0.04, 0.02, 0.04, ['#ff5a3c', '#36c5d8', '#ffd75e', '#7fe3a0'][k % 4], { neon: 2 }); X.quadro(0, h + 0.45, 0.012, 0, 2.04, 0.84, (c, w, q) => { c.fillStyle = '#1a0f2c'; c.fillRect(0, 0, w, q); sol(c, w * 0.17, q / 2, q * 0.22, '#ffb52e'); letra(c, 'DJ MARÉ CHEIA', w * 0.63, q * 0.54, q * 0.4, w * 0.64, '#fff6df'); }, { brilho: 0.6, px: 150 });
    // O ecrã grande, por cima da treliça
    for (const a of [-3.3, 3.3]) { X.tubo([[a, h, -1.62], [a, 7.7, -1.62]], 0.06, '#8d9296', 6); X.tubo([[a, 7.4, -1.62], [a * 1.02, 0.1, -1.72]], 0.03, '#6b6f73', 5); } X.caixa(0, 4.42, -1.56, 7.3, 3.36, 0.16, '#0d0f12'); this.led = X.quadro(0, 6.1, -1.46, 0, 7, 3.1, (c, w, q) => ecra(c, w, q, -this.t, this.ano), { brilho: 1.15, px: TEL ? 64 : 104 }); this.tp = 0;
    // Dois cartazes, um de cada lado, e a caixa dos foguetes
    for (const [a, k] of [[-5.35, 'mocoA'], [5.35, 'mocoB']]) { X.caixa(a, 0.5, 1.05, 1.34, 2.02, 0.08, '#e9edf0', { solido: true }); X.cartaz(k, a, 1.51, 1.1, 1.24, 1.86); for (const b of [-0.5, 0.5]) X.caixa(a + b, 0, 1.05, 0.06, 0.5, 0.3, '#3a3d40'); }
    { const a = PALCO.z - CAIXA.z, b = CAIXA.x - PALCO.x; X.caixa(a, 0, b, 1.25, 0.62, 0.66, '#8a5a2c', { solido: true }); X.caixa(a, 0.62, b, 1.31, 0.05, 0.72, '#5c3a1a'); for (let k = 0; k < 8; k++) X.tubo([[a - 0.45 + (k % 4) * 0.3, 0.6, b + (k < 4 ? -0.15 : 0.15)], [a - 0.45 + (k % 4) * 0.3, 1.08 + (k % 3) * 0.05, b + (k < 4 ? -0.15 : 0.15)]], 0.045, ['#d9342b', '#f2b632', '#2a68b0', '#e9e4d8'][k % 4], 7); X.quadro(a, 0.32, b + 0.34, 0, 1.15, 0.4, (c, w, q) => { c.fillStyle = '#b3261e'; c.fillRect(0, 0, w, q); letra(c, 'FOGUETES', w / 2, q * 0.54, q * 0.7, w * 0.9, '#ffe9a8'); }, { brilho: 0.5, px: 150 }); }
    X.acaba(); this.P.mostra(true); X.mostra(true); if (this.d < 130 && g.comum.agora - this.e.t0 < 4000) this.pap.chove(PALCO.x + 3, PALCO.y, PALCO.z, 5.5, 6); this.ta = 0; const Q = g.qname, N = TEL ? 34 : { baixa: 46, media: 60 }[Q] || 80;
    this.G = m.gente?.grupo?.({ id: 'ano', x: -355.6, z: ANO.z, y: PALCO.y, raio: 12, n: N, pose: this.t >= 0 && this.t < 45 ? 'festeja' : 'danca', forca: 0.65, virado: { x: PALCO.x, z: PALCO.z }, lugares: publico().slice(0, N + 6), folga: 1.1, looks: GENTE, quando: () => !this.fim }) || null;
    const T = this.tr = new Tribuna({ g }, this.P, this.G, ANO), sobe = (k, look, v, x, z, y, nome, pose) => { const e = T.sobe(k, look, v, x, z, y, nome); if (e) { e.parado = pose; e.gesto(pose, 1e9); } return e; }; sobe('dj', 'elego5', 2, 0, -0.98, 0, 'DJ Maré Cheia', POSE.dj); sobe('mila', 'elega3', 1, 2.35, 0.75, -0.15, 'Mila Cacimbo', POSE.canta); this.corpo = [['jov6', -2.7], ['jov10', -1.5], ['jov1', 1.15]].slice(0, TEL ? 2 : 3).map(([k, x], i) => sobe('b' + i, k, i + 1, x, 0.95, 0, '', POSE.danca)).filter(Boolean); this.cp = -1; this.pausa = 6;
    this.som = m.musica?.coluna?.({ id: 'ano', x: PALCO.x + 2, y: 2.4, z: PALCO.z, genero: 'kuduro', lista: festa(), raio: 120, volume: 1.5, quando: () => !!this.P && !this.fim && !(this.t > -10.6 && this.t < 0.4) }) || null;
  }
  desmonta() { if (!this.P) return; this.tr?.desce(); if (this.tr?.disse) this.g.hud.leg.solta?.(); this.G?.tira?.(); this.P.tira(); this.X.tira(); this.g.n.m.musica?.apaga?.('ano'); this.pap.para(); this.P = this.X = this.tr = this.G = this.led = this.som = null; this.corpo = []; }
  praca(dt, ha) {
    const g = this.g, t = this.t, T = this.tr, G = this.G; if (this.d < 90 && t > -35 && t < 70 && g.avisos) g.avisos.calmaAte = max(g.avisos.calmaAte, performance.now() + 3000); this.pap.update(dt); if ((this.ta -= dt) < 0) { this.ta = 2; arreda(g, PALCO, 12.5, -2, 13); } T.arruma(); T.update(dt); if (G) { if (t >= 0 && t < 45 && G.pose !== 'festeja') { G.pose = 'festeja'; G.forca = 1; } else if ((t < 0 || t >= 45) && G.pose === 'festeja') { G.pose = 'danca'; G.forca = 0.75; } }
    if ((this.tp -= dt) < 0) { const k = this.fim ? 'fim' : t < 0 ? String(ceil(-t)) : 'n' + floor(t * 2); this.tp = 0.1; if (k !== this.tk) { this.tk = k; if (!this.fim) this.led.pinta((c, w, h) => ecra(c, w, h, -t, this.ano)); } }
    const B = g.n.m.musica?.batida?.(PALCO.x, PALCO.z); if (B && this.d < 110) { /* as luzes do palco batem com a música, e quem dança lá em cima muda de passo ao mesmo tempo */ const c = [[1.6, 0.55, 0.2], [0.25, 1, 1.15], [1.5, 1.05, 0.3], [1.35, 0.3, 0.75]][(B.compasso >> 1 & 3)], k = (0.55 + 0.75 * B.forca * (1 - (B.fase % 1)) ** 2) * U.uNight.value; g.fx.lume(PALCO.x + 4.4, 5, PALCO.z, 26, c.map(v => v * k)); if (B.forca && B.compasso >> 1 !== this.cp) { this.cp = B.compasso >> 1; const p = DANCAS[floor(acaso(this.cp, 5) * DANCAS.length)]; for (const e of this.corpo) if (!e.gone && T.quem === null) e.gesto(p, 1e9); } }
    // Quem está a olhar parado vira os olhos para a baía quando chega a hora
    const J = g.player, C = J.cam; if (this.livre && this.d < 45 && !J.car && !g.n.act && !g.menuOpen && !C.trava && t > -12 && t < 12 && C.idle > 2.5) { C.yaw = dampAngle(C.yaw, -PI / 2, 1.3, dt); C.pitch = damp(C.pitch, -0.27, 1.3, dt); }
    if (T.fila.length || T.quem || (this.pausa -= dt) > 0) return; this.pausa = 2; const diz = (k, txt, r, seg) => { if (!this.dito[k]) { this.dito[k] = 1; T.junta(['mila', txt, r]); this.pausa = seg || 30; return true; } return false; };
    if (this.fim) { if (t > 0) diz('fim', 'Foi bonito. Bom ano a todos, e voltem devagar!', 'aplauso'); return; } if (!ha) return; if (t < -100) { if (this.d < 60) for (const [k, x] of [['a', 'Boa noite, Marginal! Quem dança, vem ao meio!'], ['b', 'Há foguetes na caixa, ao lado do palco!'], ['c', 'Olhem para a baía: hoje o céu é nosso!']]) if (diz(k, x, 'aplauso', 45)) return; } else if (t < -40) diz('m', 'Está quase! Guardem lugar virado para a baía!', 'onda', 12); else if (t < -13) diz('q', 'Preparem a voz, vamos contar juntos!', 'onda', 8); else if (t > 7 && t < 60) diz('n', `Feliz ${this.ano}, Luanda!`, 'onda', 25); else if (t > 60) diz('o', 'A festa continua! DJ, mais kuduro!', 'aplauso', 60);
  }
}

// ---------- A parte de quem lá vai ----------
export class Ano {
  constructor(M, e, o) {
    this.M = M; this.g = M.g; this.e = e; this.cedo = true; this.M0 = badalada(e); this.s = o?.s | 0; this.pago = o?.p | 0; this.mask = o?.m | 0; this.vaga = o?.v | 0; this.lu = 0; this.tf = 0; this.viu = new Map(); this.chega = { x: -354.5, z: 91.5 }; const g = this.g, viva = () => g.comum.agora >= e.t0 && g.comum.agora < e.t1 - 6000, S = () => M.show?.P;
    g.n.lugar({ id: 'ano:danca', x: DANCA.x, z: DANCA.z, r: 3.6, tecla: 'G', texto: 'Dançar kuduro', quando: () => !g.n.act && !g.player.car && !!S() && viva() && !(this.falta > 0 && this.falta < 50), faz: () => this.danca() });
    g.n.lugar({ id: 'ano:foguete', x: CAIXA.x + 1.2, z: CAIXA.z, r: 1.9, tecla: 'G', texto: 'Lançar um foguete', quando: () => !g.n.act && !g.player.car && !!S() && viva() && this.vaga < FOGUETES && g.time > this.tf, faz: () => this.foguete() });
  }
  get falta() { return (this.M0 - this.g.comum.agora) / 1000; }
  fora(x, z) { return (z > 60.5 && z < 88) || x > -350.2 || x < -364.6; }
  update() {
    const g = this.g, cod = this.M.cod, e = this.e; for (const a of g.rede.amigos.values()) { const v = a.ev; if (v?.[0] !== cod) continue; const era = this.viu.get(a.id); this.viu.set(a.id, v[2]); if (era === undefined || v[2] <= era) continue; for (let k = max(era, v[2] - 2) + 1; k <= v[2]; k++) this.M.show?.foguete(k, a.id); }
    // Cinco minutos antes, uma chamada (uma só) a quem anda por outro lado
    if (!this.cham && this.falta < 300) { this.cham = 1; if (this.falta > 200 && this.M0 - e.t0 > 6e5 && g.state === 'play' && !g.missions.run && !g.cut && hypot(g.focus.x - ANO.x, g.focus.z - ANO.z) > 200) this.M.anuncia({ t: 'Faltam 5 minutos para a meia-noite', txt: `A contagem e o fogo de artifício são na Marginal. ${this.M.ir}`, i: 'fogos', cor: '#ffd75e', gr: 'evento' }); }
    // A prenda de quem está na festa à meia-noite, ou chega enquanto ela dura
    if (e.kz && !(this.mask & 1) && g.comum.agora >= this.M0 && g.comum.agora < e.t1 && g.state === 'play' && !g.missions.run && !g.dying && hypot(g.focus.x - ANO.x, g.focus.z - ANO.z) < 160) { this.mask |= 1; g.stats.ano = (g.stats.ano || 0) + 1; g.n.daqui(4.6, () => g.n.recebe(e.kz, 'Feliz ano novo')); this.M.manda(); }
  }
  foguete() { const g = this.g; if (g.time < this.tf || this.vaga >= FOGUETES) return; this.tf = g.time + 6; const J = g.player; J.yaw = atan2(CAIXA.x - J.pos.x, CAIXA.z - J.pos.z); gesto(g, 'mexe', { seg: 1.4, alvo: new THREE.Vector3(CAIXA.x, PALCO.y + 0.95, CAIXA.z) }); g.audio.burst?.(0.35, 3800, 5200, 0.05, 'highpass', 0.8); g.n.daqui(0.9, () => { if (this.M.J !== this || !this.M.show) return; this.vaga++; this.M.manda(); this.M.show.foguete(this.vaga, g.rede.eu || 'eu'); }); }
  // Seis lugares à volta do meio e seis atrás, do lado da estrada; cada pessoa começa a procurar num diferente
  sitio(j) { const a = j < 6 ? j * PI / 3 + PI / 6 : PI / 2 + (j - 8.5) * 0.34, r = j < 6 ? RODA : 2.75 + (j & 1) * 0.8; return { x: DANCA.x + sin(a) * r, z: DANCA.z + cos(a) * r }; }
  vago() { const g = this.g, J = g.player.pos, A = [...g.rede.amigos.values()], cod = this.M.cod, i0 = cifra(g.rede.eu || 'eu') % 6, livre = j => { const p = this.sitio(j); return !A.some(a => (a.ev?.[0] === cod && a.ev[1] === j + 1) || (a.b?.root.visible && hypot(a.pos.x - p.x, a.pos.z - p.z) < 0.7)); }; void J; for (let k = 0; k < 12; k++) { const j = k < 6 ? (i0 + k) % 6 : 6 + (i0 + k) % 6; if (livre(j)) return j; } return i0; }
  ao(r = 16) { let k = 0; for (const a of this.g.rede.amigos.values()) if (a.e && hypot(a.pos.x - DANCA.x, a.pos.z - DANCA.z) < r) k++; return k; }
  async danca() {
    const g = this.g, n = g.n, S = this.M.show; if (n.act || !S?.P) return; const outros = this.ao(), j = this.vago(), p = this.sitio(j); this.lu = j + 1; this.M.manda(); let res = null; try { res = await dancar(g, { x: p.x, z: p.z, y: PALCO.y, cam: PI / 2, arco: 0.2, D: 3.9, genero: 'kuduro', titulo: titulo(this.e), voltas: 8, nivel: n.m.noite?.nivel || 1, onde: [PALCO.x + 2, PALCO.z], publico: S.G || undefined }); } finally { this.lu = 0; this.M.manda(); }
    if (!res || res.saiu) return; n.m.noite?.fecho(res, '', 0); const v = round(res.nota * 100), kz = res.nota > 0.3 && !this.e.ensaio ? round(n.ganho(res.nota * 2000 * (1 + 0.25 * min(4, max(outros, this.ao())))) / 50) * 50 : 0; if (kz > this.pago) { n.recebe(kz - this.pago, 'Dança na Marginal'); this.pago = kz; } if (v > this.s) { this.s = v; this.M.manda(); }
  }
  // Quem salta para cá aparece virado para o palco
  get olha() { return PALCO; }
  get estado() { return [this.lu, this.vaga, this.s]; }
  get resta() { return this.falta > 0 ? this.M0 : this.e.t1; }
  sub(d) { return this.falta <= 0 ? (d > 90 ? this.M.fica(d) : 'Feliz ano novo!') : d > 40 ? this.M.fica(d) : this.falta < 50 ? 'Olha para a baía!' : 'Dança ou lança foguetes'; }
  get txt() { const k = this.e.kz, ja = this.falta <= 0; return `${ja ? 'Kuduro e fogo de artifício sobre a baía.' : 'Palco, kuduro, contagem decrescente e fogo de artifício sobre a baía.'}${k && !(this.mask & 1) ? ` Quem lá ${ja ? 'chegar antes do fim' : 'estiver à meia-noite'} recebe ${fmtKz(k)}.` : ''} Há foguetes para lançar numa caixa ao lado do palco.`; }
  nota(s) { return `${s} % a dançar`; } get premio() { return this.e.ensaio ? 0 : 2000; }
  tira() { const n = this.g.n; n.tira('ano:danca'); n.tira('ano:foguete'); }
}
