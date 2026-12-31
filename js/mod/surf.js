// Surf na contracosta da Ilha: a escola na areia, as três marés, os prémios e o que se guarda. A ida ao mar está em js/surf/*.js e só se
// descarrega quando alguém pega numa prancha.
// n.m.surf: melhor (onda, 0–10), prova [pontos por maré], ondas, x, z
import { POSE } from '../gente/poses.js';
import { GB, col, shade } from '../geo.js';
import { R, G as FG } from '../physics.js';
import { clamp, fmtKz } from '../util.js';
const { hypot, min, max, floor, round, random, PI } = Math, COR = '#1f8fa6', X = -689, Z = -230, DIA = 3, cem = v => round(v / 50) * 50, vg = v => v.toFixed(1).replace('.', ',');
export const MARES = [{ nome: 'Mar pequeno', desc: 'Ondas de metro e meio. Para aprender', alt: 1.6, kz: 600 }, { nome: 'Mar médio', desc: 'Dois metros e parede a sério', alt: 2.2, kz: 1200 }, { nome: 'Mar grande', desc: 'Quase três metros, e tubos', alt: 2.9, kz: 2400 }];
const CORES = [['Branca e laranja', '#f4efe2', '#e2563c'], ['Azul e branca', '#2f7fa8', '#f4efe2'], ['Amarela e preta', '#efc23a', '#26221e'], ['Verde e creme', '#3d8a63', '#f0e6cf']], METAS = [[15, 1], [12, 0.7], [8, 0.4]];
const num = (x, a, b) => (Number.isFinite(x) ? clamp(x, a, b) : a);

export default class Surf {
  constructor(g) {
    this.g = g; const n = this.n = g.n, eu = this, s = g.city.acha?.(X, Z, 2.6, 12, 0.4) || { x: X, z: Z }; this.x = s.x; this.z = s.z; this.y = g.city.ground(s.x, s.z); this.zera(); this.t = 0; this.s = null; this.cols = new Set(); n.recebeDe('su', (a, x) => { a.surf = Array.isArray(x) && x.length === 4 && x.every(Number.isInteger) && x[0] >= 0 && x[0] < 5 ? x : null; });
    this.p = { x: this.x + 0.9, z: this.z + 4 }; n.marca('surf', { x: this.p.x, z: this.p.z, letra: 'Su', cor: COR, longe: 520, nome: 'Surf · Ilha de Luanda' });
    n.lugar({ id: 'surf', x: this.p.x, z: this.p.z, r: 2.6, tecla: 'G', anel: true, semPolicia: true, texto: () => 'Surf · Ilha de Luanda', quando: () => !n.act && !g.missions.run && !eu.s, faz: () => eu.abre() });
    n.dica({ id: 'surf', grupo: 'Desporto', titulo: 'Surf na Ilha', txt: 'Pega numa prancha na escola, rema até ao pico e levanta-te quando a onda te empurrar.', quando: () => this.dist < 40 && !this.s });
  }
  // Outro jogador com a prancha (js/surf/colega.js): só se descarrega quando há alguém a surfar por perto
  corpoAmigo(a, B, dt) { const s = a.surf; if (!this.Colega) { this.Colega ??= 0; if (this.Colega === 0) { this.Colega = false; import('../surf/colega.js').then(m => { this.Colega = m.Colega; }).catch(() => { this.Colega = null; }); } return; } let c = a.prancha; if (c && c.ic !== s[2]) { c.tira(); this.cols.delete(a); c = null; } if (!c) { const C = CORES[s[2]] || CORES[0]; c = a.prancha = new this.Colega(this.g, C[1], C[2]); c.ic = s[2]; this.cols.add(a); } c.passo(a, B, dt, s); }
  colegas() { for (const a of this.cols) if (!a.surf || !a.b || a.v || !this.g.rede?.amigos?.has(a.id)) { a.prancha?.tira(); a.prancha = null; this.cols.delete(a); } }
  zera() { this.melhor = 0; this.prova = [0, 0, 0]; this.nOndas = 0; this.cor = 0; this.ensinou = 0; this.hj = { d: -1, n: 0 }; }
  get dia() { return this.n.m.bens?.dia ?? 0; }
  perto() { return { x: this.p.x, z: this.p.z }; }

  // ---------- A escola: quatro paus, um telhado de palha e as pranchas em pé ----------
  monta() {
    const b = new GB(), UV = [[0, 0], [1, 0], [1, 1], [0, 1]], W = '#8a6a48', P = '#c9a566', y = 0; for (const [x, z] of [[-1.5, -1.9], [1.5, -1.9], [-1.5, 1.9], [1.5, 1.9]]) b.cbox(x, y + 1.2, z, 0.12, 2.5, 0.12, col(W)); b.cbox(-1.5, 1.0, 0, 0.07, 0.09, 3.8, col(W)); b.cbox(-1.5, 1.95, 0, 0.07, 0.09, 3.8, col(W));
    for (const s of [-1, 1]) { const n = [s * 0.42, 0.9, 0]; b.quad([s * 2.1, 2.2, -2.4 * s], [s * 2.1, 2.2, 2.4 * s], [0, 3.15, 2.4 * s], [0, 3.15, -2.4 * s], n, UV, col(P)); b.quad([0, 3.1, -2.4 * s], [0, 3.1, 2.4 * s], [s * 2.1, 2.15, 2.4 * s], [s * 2.1, 2.15, -2.4 * s], [-s * 0.42, -0.9, 0], UV, col(shade(P, 0.62))); for (let i = 0; i < 62; i++) { const z = -2.42 + i * 0.079, h = 0.15 + (i * 37 % 11) * 0.008; b.cbox(s * 2.1, 2.2 - h / 2, z, 0.025, h, 0.072, col(shade(P, 0.72 + (i * 53 % 7) * 0.045))); } }
    b.cbox(0.3, 0.42, 1.35, 1.5, 0.06, 0.55, col('#a8845a')); for (const x of [-0.3, 0.9]) b.cbox(x, 0.2, 1.35, 0.07, 0.42, 0.45, col(W)); /* a tabuleta */ for (const z of [-1, 1]) b.cbox(1.82, 2.5, z, 0.05, 0.5, 0.05, col(W)); b.cbox(1.86, 2.78, 0, 0.05, 0.5, 2.7, col('#1f8fa6')); b.cbox(1.895, 2.78, 0, 0.02, 0.38, 2.54, col('#f4efe2'));
    return b.build();
  }
  async ergue() {
    if (this.obra || this.aErguer) return; this.aErguer = true; let T, prancha; try { T = await import('three'); ({ prancha } = await import('../surf/prancha.js')); } catch { return; } finally { this.aErguer = false; } if (this.obra) return; const g = this.g, o = new T.Group(); o.position.set(this.x, this.y, this.z); this.obra = o; const casa = new T.Mesh(this.monta(), g.M.prop); casa.castShadow = casa.receiveShadow = true; o.add(casa);
    CORES.forEach(([, a, c], i) => { const p = prancha(g, a, c); p.rotation.order = 'YXZ'; p.rotation.set(-PI / 2 + 0.12, -PI / 2, 0); p.position.set(-1.28, 1.06, -1.35 + i * 0.9); o.add(p); });
    const t = this.letras(T); if (t) { t.position.set(1.909, 2.78, 0); t.rotation.y = PI / 2; o.add(t); } g.scene.add(o);
    const rb = this.rb = g.phys.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(this.x, this.y, this.z)); for (const [x, y, z, a, h, d] of [[-1.45, 1.1, 0, 0.16, 1.1, 2], [1.5, 1.2, -1.9, 0.07, 1.2, 0.07], [1.5, 1.2, 1.9, 0.07, 1.2, 0.07], [0.3, 0.25, 1.35, 0.75, 0.24, 0.28]]) g.phys.world.createCollider(R.ColliderDesc.cuboid(a, h, d).setTranslation(x, y, z).setCollisionGroups(FG.STATIC).setFriction(0.8), rb);
  }
  letras(T) { try { const c = document.createElement('canvas'); c.width = 512; c.height = 76; const C = c.getContext('2d'); if (!C) return null; C.fillStyle = '#f4efe2'; C.fillRect(0, 0, 512, 76); C.fillStyle = '#0e4256'; C.font = '700 50px "Lilita One", "Saira Condensed", sans-serif'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillText('ESCOLA DE SURF', 256, 41); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(2.5, 0.37), new T.MeshLambertMaterial({ map: t })); } catch { return null; } }
  desmonta() { const o = this.obra; if (!o) return; this.obra = null; o.removeFromParent(); o.traverse(m => { m.geometry?.dispose(); if (m.material?.map) { m.material.map.dispose(); m.material.dispose(); } }); if (this.rb) { this.g.phys.world.removeRigidBody(this.rb); this.rb = null; } }

  update(dt) {
    const g = this.g; if (this.s) this.s.update(dt); if (this.s?.st === 'leva' && this.n.act?.nome === 'surf') { const P = g.player.pos; if (hypot(P.x - this.p.x, P.z - this.p.z) < 3 && this.s.t > 2.5 && this.n.accao('surf:da', 'Entregar a prancha', { d: 0.6, tecla: 'G' })) return void this.n.acaba('entregou'); }
    if (this.cols.size) this.colegas(); if ((this.t -= dt) > 0) return; this.t = 0.5; const F = g.focus, d = this.dist = hypot(F.x - this.p.x, F.z - this.p.z); if (d < 210) this.ergue(); else if (d > 300 && !this.s) this.desmonta(); this.mestre(d);
  }
  depois() { this.s?.depois(); }
  // Quem toma conta da escola, à sombra
  mestre(d) { const g = this.g, h = g.sky.hour, on = d < 90 && !this.n.dentro && h >= 5.8 && h < 18.8; if (on && !this.e) { const x = this.x + 0.6, z = this.z + 2.7, yaw = 0.25, e = g.peds.spawn({ pos: { x, y: g.city.ground(x, z), z }, look: 'pesca2', set: { yaw, keep: true, friend: true, fica: true, chao: true, fixo: true } }); if (e) { e.yaw = yaw; e.ia = () => ({ tx: 0, tz: 0, sp: 0, yaw, livre: true }); this.e = e; } } else if (this.e && (this.e.gone || (!on && (d > 120 || h < 5.8 || h >= 18.8)))) { if (!this.e.gone) g.peds.remove(this.e); this.e = null; } else if (this.e && random() < 0.05) this.e.gesto?.([POSE.conversa, POSE.aponta, POSE.ri][floor(random() * 3)], 3); }

  // ---------- O menu ----------
  pronto() { const g = this.g; if (g.police.level > 0) return 'Com a polícia atrás de ti, ninguém te dá uma prancha'; if (this.n.act || this.s) return 'Acaba primeiro o que estás a fazer'; if (g.player.car) return 'Sai do carro primeiro'; if (g.sky.hour < 5.8 || g.sky.hour >= 18.5) return 'De noite ninguém entra no mar. Volta de manhã'; if (g.sky.rain > 0.7) return 'Com esta chuva não se entra. Espera que passe'; return ''; }
  abre() {
    const g = this.g, n = this.n, nao = this.pronto(); if (nao) return void g.hud.toast(nao, 'alerta'); const meia = this.jaHoje();
    n.menu({ titulo: 'Escola de Surf', sub: 'Três ondas, de 0 a 10. Contam as duas melhores', vivo: true, itens: () => [...MARES.map((m, i) => ({ nome: m.nome, desc: `${m.desc}${this.prova[i] ? ` · o teu melhor: ${vg(this.prova[i])}` : ''}`, valor: `até ${fmtKz(cem(m.kz * (meia ? 0.5 : 1)))}`, faz: () => this.vai(i, false) })), { nome: 'Surfar à vontade', desc: 'Mar médio, as ondas que quiseres, sem prova', valor: this.melhor ? `Melhor onda ${vg(this.melhor)}` : '', faz: () => this.vai(1, true) }, { nome: 'Prancha', desc: 'Toca para trocar', valor: CORES[this.cor][0], fica: true, faz: h => { this.cor = (this.cor + 1) % CORES.length; h?.refaz?.(); } }, { titulo: `Prémio inteiro com 15 pontos, 70 % com 12, 40 % com 8${meia ? '. Hoje já ganhaste três: vale metade' : ''}` }] });
  }
  jaHoje() { return this.hj.d === this.dia && this.hj.n >= DIA; }
  async vai(i, livre) {
    const g = this.g; if (this.aVir || this.pronto()) return; this.aVir = true; let S; try { S = (await import('../surf/sessao.js')).Sessao; } catch { return void g.hud.toast('Não deu para começar. Vê a internet e tenta outra vez.', 'alerta'); } finally { this.aVir = false; } const nao = this.pronto(); if (nao) return void g.hud.toast(nao, 'alerta'); const c = CORES[this.cor], s = new S(this, { nv: i, alt: MARES[i].alt, livre, ondas: 3, cor: c[1], risca: c[2], ic: this.cor }); if (!s.comeca()) return; this.s = s; }

  // ---------- Resultados ----------
  umaOnda(v) { this.nOndas++; if (v > this.melhor) { if (this.melhor && v >= 5) this.g.hud.toast(`A tua melhor onda de sempre: ${vg(v)}`, 'bom'); this.melhor = v; } }
  resultado(s) {
    const n = this.n, g = this.g, i = s.o.nv, p = round(s.soma * 10) / 10, k = METAS.find(q => p >= q[0])?.[1] || 0; let kz = MARES[i].kz * k * (this.jaHoje() ? 0.5 : 1); if (k) { if (this.hj.d !== this.dia) this.hj = { d: this.dia, n: 0 }; this.hj.n++; } const novo = p > this.prova[i]; if (novo) this.prova[i] = p; kz = cem(n.ganho(kz)); if (kz) n.recebe(kz, 'Surf'); n.avisa('surf', p, i, k); g.hud.banner?.(`${vg(p)} pontos`, k ? `${k === 1 ? 'Prémio inteiro' : 'Ganhaste'}: ${fmtKz(kz)}` : 'Com 8 já ganhas alguma coisa. Vai mais uma', k ? 'bom' : ''); if (k) g.audio.success?.(); g.hud.hint('As próximas ondas são à vontade. Para sair, rema até à areia', 7); g.guarda?.(); }
  acabou(s, m) { if (this.s !== s) return; this.s = null; this.t = 0; this.g.guarda?.(); if (m === 'longe') this.g.hud.toast('Deixaste a prancha na praia'); }

  guarda() { return { m: this.melhor, p: this.prova, o: this.nOndas, c: this.cor, e: this.ensinou, h: this.hj }; }
  carrega(o) { this.zera(); if (!o || typeof o !== 'object') return; this.melhor = num(o.m, 0, 10); this.prova = [0, 1, 2].map(i => num(o.p?.[i], 0, 20)); this.nOndas = floor(num(o.o, 0, 99999)); this.cor = floor(num(o.c, 0, CORES.length - 1)); this.ensinou = o.e ? 1 : 0; if (Number.isFinite(o.h?.d)) this.hj = { d: o.h.d, n: floor(num(o.h.n, 0, 99)) }; }
}
