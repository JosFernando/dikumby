// As garagens das casas, na rua e a sério: o portão sobe, entra-se a conduzir, trava-se, sai-se do carro e fecha-se o portão à mão.
// Para tirar é o contrário. Cada casa tem a sua, sempre no mesmo sítio (medidos com a cidade montada: dev/jan/x_garagens.mjs).
// Fechado o portão, o carro passa para a lista da casa (casas.c[id].gar); assim cabem dois ou três na mesma garagem.
import * as THREE from 'three';
import { Montagem } from '../civica/palco.js';
import { Guia } from '../gente/guia.js';
import { mao } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { GB, col, shade } from '../geo.js';
import { nomeDe } from '../marcas.js';
import { clamp, damp, lerp, smooth } from '../util.js';
import { R, G } from '../physics.js';

const { sin, cos, PI, abs, max, min, round, hypot, sqrt } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), A = V(), P = V(), D = V(), N1 = V();
// Meia largura por dentro, fundo, altura do vão e do tecto. A frente é z = 0 e olha para +z
const L2 = 2.0, FUNDO = 6.35, VAO = 2.4, TECTO = 2.86, MV = 1.72, N = 5;
export const CABE = { L: 5.45, H: 2.32, W: 2.35 };
export const SITIOS = {
  prenda: [284, 594.6, -1.571, { parede: '#d9b48a', portao: '#3d7a52', nome: 'GARAGEM 3', tecto: 'zinco' }],
  kilamba: [1390.8, 703.1, 0, { parede: '#e6e0d0', portao: '#2f6db0', nome: 'BLOCO K · GARAGEM' }],
  marginal: [-352.5, -5.8, 1.571, { parede: '#f1efe8', portao: '#59646c', nome: 'PARQUE DA COBERTURA' }],
  zango: [1548, -146.1, -1.571, { parede: '#e2c9a0', portao: '#a8492e', nome: 'GARAGEM 27', tecto: 'zinco', propria: 1 }],
  camama: [1130.4, 954.9, PI, { parede: '#e2c9a0', portao: '#a8492e', nome: 'GARAGEM 114', tecto: 'zinco', propria: 1 }],
  benfica: [871.4, 1344.8, PI, { parede: '#e2c9a0', portao: '#a8492e', nome: 'GARAGEM 8', tecto: 'zinco', propria: 1 }],
};
let LAMINA = null; // uma das cinco lâminas do portão, com nervuras, a fechar o vão de lado a lado
const lamina = () => LAMINA ||= (() => { const b = new GB(), h = VAO / N; b.box(-MV, 0, -0.02, MV, h - 0.012, 0.02, [1, 1, 1], null, true); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.box(-MV + 0.05, 0.05 + i * h / 4, s > 0 ? 0.02 : -0.034, MV - 0.05, 0.05 + i * h / 4 + 0.055, s > 0 ? 0.034 : -0.02, [0.86, 0.86, 0.86], null, true); return b.build(); })();

export const PORTAO = { VAO, N };
export class Garagem {
  mv = MV; // meia largura do vão
  constructor(g, id, [x, z, yaw, o]) {
    this.g = g; this.id = id; this.x = x; this.z = z; this.yaw = yaw; this.o = o; this.C = cos(yaw); this.S = sin(yaw); this.a = 0; this.quer = 0; let y = -99; for (const a of [-2.2, 0, 2.2]) for (const b of [0, -3.2, -6.4]) { const [X, Z] = this.p(a, b); y = max(y, g.city.ground(X, Z)); } this.y = y + 0.03;
  }
  p(x, z) { return [this.x + this.C * x + this.S * z, this.z - this.S * x + this.C * z]; }
  local(X, Z) { const a = X - this.x, b = Z - this.z; return [this.C * a - this.S * b, this.S * a + this.C * b]; }
  em(x, z, y = 0) { const [X, Z] = this.p(x, z); return V(X, this.y + y, Z); }
  d(q) { return hypot(q.x - this.x, q.z - this.z); }

  ergue() {
    const g = this.g, o = this.o, k = this.k = new Montagem(g, this.x, this.y, this.z, this.yaw), c = (...q) => k.caixa(...q), W = L2 + 0.16, esc = shade(o.parede, 0.62), s2 = { solido: true };
    /* chão de cimento, com rampa até à rua */ k.caixa(0, -0.7, -FUNDO / 2 + 0.05, W * 2, 0.7, FUNDO + 0.3, '#a9a59b', s2); for (let i = 1; i < 8; i++) { const zr = 0.2 + i * 0.42, yr = min(...[-1.6, 0, 1.6].map(x => { const [X, Z] = this.p(x, zr); return g.city.ground(X, Z) - this.y; })), alto = -i * 0.045; if (alto < yr + 0.012) break; k.caixa(0, alto - 0.5, zr - 0.21, MV * 2 + 0.3, 0.5, 0.43, shade('#a9a59b', 0.96 - (i % 2) * 0.05), s2); }
    /* paredes, padieira e tecto */ for (const s of [-1, 1]) { c(s * (L2 + 0.08), 0, -FUNDO / 2, 0.16, TECTO, FUNDO, o.parede, s2); c(s * (L2 + 0.165), 0, -FUNDO / 2, 0.012, 0.5, FUNDO, esc); c(s * (MV + (W - MV) / 2 + 0.01), 0, 0.02, W - MV, TECTO, 0.2, o.parede, s2); c(s * (MV + (W - MV) / 2 + 0.01), 0, 0.125, W - MV, 0.5, 0.012, esc); c(s * (MV - 0.03), 0, -0.1, 0.06, VAO, 0.05, '#7b8084'); } c(0, 0, -FUNDO + 0.08, W * 2, TECTO, 0.16, o.parede, s2); c(0, VAO, 0.02, W * 2, TECTO - VAO + 0.16, 0.2, o.parede, s2);
    if (o.tecto === 'zinco') { for (let i = 0; i < 12; i++) c(-W - 0.12 + (i + 0.5) * (W * 2 + 0.24) / 12, TECTO + 0.02 + (i % 2) * 0.022, -FUNDO / 2 + 0.1, (W * 2 + 0.24) / 12 + 0.01, 0.03, FUNDO + 0.6, shade(i % 5 === 3 ? '#a8623a' : '#9aa1a5', 0.86 + (i * 7 % 5) * 0.05)); k.solido(0, TECTO, -FUNDO / 2, W * 2, 0.08, FUNDO); } else { c(0, TECTO, -FUNDO / 2 + 0.05, W * 2 + 0.2, 0.18, FUNDO + 0.5, '#cfcac0', s2); c(0, TECTO + 0.18, 0.24, W * 2 + 0.2, 0.1, 0.08, esc); }
    /* carris por onde o portão corre, e a lâmpada */ for (const s of [-1, 1]) { k.tubo([[s * (MV + 0.05), 0, -0.13], [s * (MV + 0.05), VAO - 0.1, -0.13], [s * (MV + 0.05), VAO + 0.12, -0.32], [s * (MV + 0.05), VAO + 0.14, -2.75]], 0.022, '#8d9296', 5); } c(0, TECTO - 0.07, -FUNDO / 2 - 0.6, 0.12, 0.05, 1.3, '#f4f0e2', { neon: 1.5 });
    /* o que há em todas as garagens: prateleira ao fundo, pneus, bidão, vassoura e a mancha de óleo */ for (const h of [0.75, 1.35]) c(-0.9, h, -FUNDO + 0.31, 1.9, 0.035, 0.3, '#8a6238'); for (const x of [-1.82, 0.02]) c(x, 0, -FUNDO + 0.31, 0.05, 1.75, 0.28, '#6b4a2e'); k.solido(-0.9, 0, -FUNDO + 0.31, 1.95, 1.7, 0.32); for (const [x, h, w, a, cor] of [[-1.5, 0.785, 0.3, 0.2, '#b3261a'], [-1.08, 0.785, 0.16, 0.24, '#2f6db0'], [-0.55, 0.785, 0.42, 0.16, '#5b6066'], [-1.35, 1.385, 0.36, 0.22, '#b98a54'], [-0.6, 1.385, 0.2, 0.26, '#d8a52a'], [-0.25, 1.385, 0.14, 0.18, '#3d7a52']]) c(x, h, -FUNDO + 0.31, w, a, 0.2, cor);
    for (let i = 0; i < 3; i++) k.a.lathe(1.5, -FUNDO + 0.55, [[0.17, 0.02 + i * 0.19], [0.3, 0.02 + i * 0.19], [0.33, 0.08 + i * 0.19], [0.33, 0.14 + i * 0.19], [0.3, 0.19 + i * 0.19], [0.17, 0.19 + i * 0.19]], 16, shade('#23262a', 1 + i * 0.12)); k.solido(1.5, 0, -FUNDO + 0.55, 0.6, 0.6, 0.6); k.tubo([[1.93, 0.02, -2.6], [1.95, 1.35, -2.66]], 0.014, '#a9794a', 5); c(1.9, 0, -2.6, 0.08, 0.13, 0.36, '#c9a24a');
    for (const [x, z, w, d2] of [[0.1, -2.1, 0.7, 0.5], [-0.15, -2.35, 0.4, 0.36]]) c(x, 0.001, z, w, 0.003, d2, '#6d6a63'); for (const s of [-1, 1]) c(s * 1.42, 0.001, -FUNDO / 2 + 0.2, 0.07, 0.004, FUNDO - 1.6, '#e3b93a'); c(0, 0.001, -FUNDO + 0.95, 2.9, 0.004, 0.09, '#e3b93a');
    k.quadro(0, VAO + (TECTO - VAO) / 2 + 0.05, 0.126, 0, 2.5, 0.36, (x, w, h) => { x.fillStyle = '#16313a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e9c46a'; x.lineWidth = 3; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `400 ${h * 0.56}px "Lilita One","Arial Black",sans-serif`; x.fillText(o.nome, w / 2, h * 0.54, w - 26); }, { px: 120, brilho: 0.25 });
    k.acaba(); this.portao();
  }
  // As cinco lâminas e a barra por onde se lhes pega
  portao() { const g = this.g, k = this.k, m = this.mat = g.M.prop.clone(); m.color.set(this.o.portao); this.F = Array.from({ length: N }, () => { const f = new THREE.Mesh(lamina(), m); f.castShadow = f.receiveShadow = true; f.scale.x = this.mv / MV; k.grupo.add(f); return f; }); this.pega = new THREE.Mesh(G0(), g.M.prop); this.F[1].add(this.pega); this.pega.scale.x = MV / this.mv; this.poe(); }
  // As lâminas sobem pelo carril e deitam-se debaixo do tecto. a: 0 fechado, 1 aberto
  // A câmara de quem entra ao volante passa pelo sítio das lâminas abertas: enquanto lá estiver, não se desenham
  espreita() { if (!this.F) return; const c = this.g.camera.position, [x, z] = this.local(c.x, c.z), v = !(this.a > 0.85 && Math.abs(x) < this.mv + 0.4 && z < 0.9 && z > -VAO - 0.9 && c.y > this.y + VAO - 0.8 && c.y < this.y + VAO + 1.2); if (this.F[0].visible !== v) for (const f of this.F) f.visible = v; }
  poe() { const h = VAO / N, s0 = this.a * (VAO + 0.16); this.F.forEach((f, i) => { const s = s0 + i * h, e = clamp((s + h - (VAO - 0.06)) / h, 0, 1); if (s < VAO - 0.06) { f.position.set(0, s, -0.13 - e * 0.05); f.rotation.x = -e * 0.55; } else { const r = s - (VAO - 0.06), w = smooth(0, h * 0.9, r); f.position.set(0, VAO - 0.06 + min(0.13, r * 0.5), -0.17 - max(0, r - 0.05)); f.rotation.x = -lerp(0.55, PI / 2, w); } }); }
  // Onde se agarra: a barra, enquanto está à altura do peito; daí para cima é a aresta de baixo que se empurra (ou se puxa)
  agarra(o) { const s = this.a * (VAO + 0.16), cima = s > 1; o.set(0, cima ? this.F[0].position.y : this.F[1].position.y + 0.4, cima ? this.F[0].position.z + 0.02 : -0.05); return cima; }
  tranca(on) { const W = this.g.phys.world; if (on === !!this.col) return; if (on) { const q = this.em(0, -0.13, VAO / 2), s = sin(this.yaw / 2), c = cos(this.yaw / 2); this.col = W.createCollider(R.ColliderDesc.cuboid(this.mv, VAO / 2, 0.05).setTranslation(q.x, q.y, q.z).setRotation({ x: 0, y: s, z: 0, w: c }).setCollisionGroups(G.STATIC)); } else { W.removeCollider(this.col, false); this.col = null; } }
  mostra(on) { if (on && !this.k) this.ergue(); if (!this.k || on === this.k.on) return; this.k.mostra(on); if (!on) { this.a = this.quer = 0; this.poe(); } this.tranca(on && this.a < 0.55); }
  // Há alguém ou alguma coisa debaixo do portão?
  tapado() { const g = this.g, p = g.player, q = (o, r) => { const [x, z] = this.local(o.x, o.z); return abs(x) < this.mv + r && abs(z + 0.13) < r; }; if (!p.car && q(p.pos, 0.36)) return true; for (const v of g.vehicles) if (this.d(v.pos) < 9) { const [x, z] = this.local(v.pos.x, v.pos.z), f = abs(v.fwd.x * this.S + v.fwd.z * this.C), l = sqrt(max(0, 1 - f * f)), a = v.S.L / 2, b = v.S.W / 2; if (abs(x) < this.mv + a * l + b * f && abs(z + 0.13) < a * f + b * l + 0.05) return true; } return false; }
  // O carro que está lá dentro, inteiro, para cá do portão
  get carro() { for (const v of this.g.vehicles) { if (v.removed || v.boat || v.voa || this.d(v.pos) > 8 || abs(v.pos.y - this.y) > 2.4) continue; const [x, z] = this.local(v.pos.x, v.pos.z), f = abs(v.fwd.x * this.S + v.fwd.z * this.C); if (abs(x) < 1.3 && z < -0.26 - v.S.L / 2 * f && z > -FUNDO) return v; } return null; }
  update(dt) {
    if (this.a !== this.quer) { const v = this.mao ? 0 : 0.5; if (v) { if (this.quer < this.a && this.tapado()) this.quer = 1; this.a = this.quer > this.a ? min(1, this.a + dt * v) : max(0, this.a - dt * v); if ((this.som = (this.som || 0) - dt) < 0) { this.som = 0.16; this.g.audio.fundo?.('d_portao', 0.4, 0.3); } } this.poe(); if (this.a === this.quer) this.g.audio.porta?.('ferro', this.x, this.y + 1, this.z); }
    this.tranca(this.a < 0.55); if (this.a > 0.05 && this.g.focus && this.d(this.g.focus) < 26) { this.espreita(); const q = this.em(0, -3.4, 2.3); this.g.fx.lume(q.x, q.y, q.z, 7.5, [1.15 * this.a, 1.02 * this.a, 0.78 * this.a]); }
  }
}
let PEGA = null; const G0 = () => PEGA ||= (() => { const b = new GB(); b.box(-0.42, 0.385, 0.06, 0.42, 0.413, 0.088, col('#d5d8da'), null, true); for (const s of [-1, 1]) b.box(s * 0.4 - 0.015, 0.385, 0.02, s * 0.4 + 0.015, 0.413, 0.075, col('#9aa0a4'), null, true); return b.build(); })();

export class Garagens {
  constructor(g, casas) {
    this.g = g; this.K = casas; this.L = Object.entries(SITIOS).map(([id, s]) => new Garagem(g, id, s)); this.t = 0; const n = g.n;
    for (const q of this.L) { const [ax, az] = q.p(0, 1), [bx, bz] = q.p(0, 3.6);
      n.lugar({ id: 'garagem:' + q.id, x: ax, z: az, y: q.y, r: 2.5, tecla: 'T', texto: () => this.textoPe(q), quando: () => !!q.k?.on && !this.ocupado && !q.mao && (q.a === q.quer) && !!this.casa(q) && !g.missions.run, faz: () => this.aPe(q) });
      n.marca('garagem:' + q.id, { x: ax, z: az, longe: 260, letra: 'G', cor: '#2f8f6b', nome: 'A tua garagem', quando: () => !!this.casa(q) });
      n.lugar({ id: 'guardar:' + q.id, x: bx, z: bz, r: 15, tecla: 'T', modo: 'carro', texto: () => this.textoCarro(q), quando: () => !!q.k?.on && !this.ocupado && !!this.casa(q) && !!this.textoCarro(q) && !g.missions.run && !g.police.level, faz: () => this.deCarro(q) }); }
  }
  // De que casa é: as da casa própria seguem o terreno em que ela está
  casa(q) { const K = this.K, id = q.o.propria ? K.c.propria?.l === q.id ? 'propria' : null : q.id; return id && K.tem(id) ? id : null; }
  de(id) { const l = this.K.c[id]?.l; return this.L.find(q => q.id === (id === 'propria' ? l : id)) || null; }
  // A garagem de uma casa do jogador, se estiver à mão
  get perto() { const F = this.g.player.pos; return this.L.find(q => q.k?.on && this.casa(q) && q.d(F) < 30); }
  lista(q) { return this.K.c[this.casa(q)].gar; }
  ha(q) { return this.lista(q).length < this.K.lugares(this.casa(q)); }
  serve(v) { const g = this.g; return !(v.cable || v.towed || v.S.L > CABE.L || v.S.H > CABE.H || v.S.W > CABE.W || v.S.police || v.remoto || v.leva || v.boat || v.voa || g.police.units?.some(u => u.v === v)); }
  textoCarro(q) { const v = this.g.player.car; if (!v || v.boat || v.voa) return ''; if (q.carro === v) return ''; if (q.quer) return 'Fechar a garagem'; return this.ha(q) ? 'Abrir a garagem' : 'Garagem cheia'; }
  textoPe(q) { const n = this.lista(q).length; if (q.a > 0.5) return q.carro ? 'Fechar e guardar o carro' : 'Fechar a garagem'; return n ? n > 1 ? `Tirar um carro · ${n} guardados` : `Tirar o carro · ${nomeDe(this.lista(q)[0].t)}` : 'Abrir a garagem'; }

  // De dentro do carro: o portão é eléctrico
  deCarro(q) {
    const g = this.g, v = g.player.car; if (q.quer) { q.quer = 0; return; } if (!this.ha(q)) { g.hud.toast('Não cabe mais nenhum'); return; } if (!this.serve(v)) { g.hud.toast('Esse não cabe na garagem', 'alerta'); return; } g.audio.ruido?.('o_tique', 0.35); q.quer = 1; q.para = v; q.avisou = 0;
  }
  async aPe(q) {
    const g = this.g, L = this.lista(q); if (q.a > 0.5) return this.puxa(q, 0); if (!L.length) return this.puxa(q, 1); let i = 0; if (L.length > 1) { i = await g.n.menu({ titulo: 'Garagem', sub: () => `${L.length} de ${this.K.lugares(this.casa(q))} lugares`, itens: () => L.map((f, k) => ({ nome: nomeDe(f.t), desc: `Matrícula ${f.m}${f.meu ? '' : ' · sem papéis em teu nome'}`, cor: f.c, valor: 'Tirar', faz: () => { this.escolha = k; } })) }).espera.then(() => { const k = this.escolha; this.escolha = undefined; return k; }); if (i === undefined || q.a > 0.5 || !L[i]) return; }
    if (!this.tira(q, i)) return; await this.puxa(q, 1);
  }
  // O carro aparece lá dentro, com o portão ainda fechado e já virado para a rua
  tira(q, i) { const g = this.g, M = g.n.m.frota, L = this.lista(q), f = L[i]; if (!f || !M || q.carro) return null; const meu = f.meu, a = q.em(0, -FUNDO / 2 + 0.25), v = M.deFicha(f, { x: a.x, z: a.z, yaw: q.yaw }); if (!v) return null; L.splice(i, 1); v.body.setTranslation({ x: a.x, y: q.y + (v.pos.y - g.city.ground(a.x, a.z)) + 0.04, z: a.z }, true); if (meu) M.minhas.push(M.regista(v)); else { v.abandoned = true; v.keep = true; } q.sai = v; g.save(); return v; }
  // Fechado o portão com um carro lá dentro, está guardado
  guarda(q) { const g = this.g, id = this.casa(q), v = q.carro, M = g.n.m.frota; if (!v || !id || !M || v.driver || g.player.car === v || !this.ha(q) || !this.serve(v)) return false; const [, z] = q.local(g.player.pos.x, g.player.pos.z); if (!g.player.car && q.d(g.player.pos) < 9 && z < 0) return false; const meu = !!v.meu, f = M.ficha(v); if (!f) return false; if (meu) M.tira(v); f.meu = meu ? 1 : 0; this.K.c[id].gar.push(f); v.keep = v.owned = false; v.remove(); g.hud.toast(`${nomeDe(f.t)} na garagem`, 'bom'); g.n.avisa('guardou', f); g.save(); return true; }

  // À mão: vai até ao portão, agarra a barra e leva-o para cima ou para baixo
  async puxa(q, abre) {
    const g = this.g, n = g.n, p = g.player; if (this.ocupado || p.car || p.st !== 'foot') return; this.ocupado = true; let fim = false, preso = false; if (!n.comeca('garagem', () => { fim = true; })) { this.ocupado = false; return; } const G1 = new Guia(g).liga(), ate = async (f, s) => { const t = g.time + s; while (!f() && !fim && g.time < t) await n.espera(0.03); }; let t = 0, w = 0, solta = 0, hy, hz = 0, hc = 0; const T = abre ? 2.1 : 1.9;
    try {
      const a = q.em(0, 0.44); G1.vai(a.x, a.z, q.yaw + PI, 1.5); await ate(() => G1.la, 6); await ate(() => abs(Math.atan2(sin(p.yaw - q.yaw - PI), cos(p.yaw - q.yaw - PI))) < 0.3, 1); if (fim) return; q.mao = 1; q.quer = abre; const a0 = q.a;
      G1.apos = (b, dt) => {
        if (w > 0.7 || t > 0) { t += dt; q.a = lerp(a0, abre, smooth(0, 1, clamp(t / T, 0, 1))); q.poe(); } const c = q.agarra(A), y = A.y, z = A.z; hy = hy === undefined ? y : damp(hy, y, 16, dt); hz = damp(hz, z, 16, dt); hc = damp(hc, c ? 1 : 0, 14, dt); w = damp(w, solta ? 0 : 1, 9, dt); if (w < 0.01) return;
        const chao = b.root.position.y - q.y, baixo = smooth(1.25, 0.85, hy - chao); if (baixo > 0) inclina(b, 0.42 * w * baixo); for (const l of [1, -1]) { q.k.grupo.localToWorld(P.set(-0.23 * l, min(hy, chao + 2.0), hz)); D.set(-q.S * (0.25 + hc * 0.75), 1 - hc * 0.8, -q.C * (0.25 + hc * 0.75)); N1.set(-q.S * (1 - hc), hc, -q.C * (1 - hc)); mao(b, l > 0 ? 'E' : 'D', P, w, N1, D, 0.35, true); } b.fecha?.(hc < 0.5 && w > 0.6 ? 3 : 0);
      };
      let r = 0; await ate(() => { if (++r % 7 === 0 && t > 0) g.audio.fundo?.('d_portao', 0.4, 0.3); if (!abre && t > 0.3 && q.tapado()) preso = true; return t >= T || preso; }, T + 3); solta = 1; if (preso) { q.quer = 1; g.hud.toast('O carro ainda está debaixo do portão', 'alerta'); } else if (!fim) { q.a = q.quer; q.poe(); g.audio.porta?.('ferro', q.x, q.y + 1, q.z); } await n.espera(0.3);
    } finally { q.mao = 0; G1.apos = null; p.b.fecha?.(0); G1.larga(); if (n.act?.nome === 'garagem') n.acaba('fim'); this.ocupado = false; }
    q.tranca(q.a < 0.55); if (!abre && q.a < 0.02) this.guarda(q); else if (abre && q.sai) g.hud.toast('Entra no carro e sai com calma. O portão fecha-se sozinho');
  }
  update(dt) {
    const g = this.g, F = g.focus; if ((this.t -= dt) <= 0) { this.t = 0.5; for (const q of this.L) { const d = q.d(F), on = d < (q.k?.on ? 190 : 150) && (!q.o.propria || !!this.casa(q)); if (on !== !!q.k?.on) q.mostra(on); } }
    for (const q of this.L) { if (!q.k?.on) continue; q.update(dt); if (q.a < 0.5 || q.mao) { if (q.a === 0 && q.aberta) { q.aberta = 0; this.guarda(q); } continue; } q.aberta = 1; if ((q.tv = (q.tv || 0) - dt) > 0) continue; q.tv = 0.4; const v = q.carro, p = g.player, longe = q.d(p.pos);
      if (v && p.car === v) { if (abs(v.speed) < 0.5 && !q.avisou && q.para === v) { q.avisou = 1; g.hud.toast('Já está. Sai do carro e fecha o portão', 'bom'); } } else if (q.sai) { const u = q.sai; if (u.removed || q.d(u.pos) > 11 && longe > 7 || longe > 14 && p.car !== u) { q.sai = null; q.quer = 0; } } else if (longe > 12 && !(q.para && p.car === q.para && longe < 45)) q.quer = 0; }
  }
}
