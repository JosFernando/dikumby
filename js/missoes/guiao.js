// Ferramentas de guião: o que uma missão pode pedir ao jogo. Tudo o que se cria aqui desaparece sozinho no fim,
// corra bem ou mal. Uma missão é uma lista de passos; cada passo é um ponto de onde se pode recomeçar.
// Regras: esperar só com espera/dorme/vai/fala… (nunca setTimeout); nada de coordenadas à mão fora do centro
// (usar m.sitio, m.livre, m.estrada); tudo o que é de outros módulos chama-se com ?. e tem sempre alternativa.
import * as THREE from 'three';
import { Driver } from '../traffic.js';
import { GB, col } from '../geo.js';
import { clamp, damp, dampAngle } from '../util.js';
import { lugar, lugarPara } from '../carros/sentado.js';
import { tempo } from '../legendas.js';
import { gesto, gestoDe } from '../gente/gestos.js';
import { Carga, nasCostas, segura, semAlca } from '../gente/carga.js';
import { Muda } from '../mod/trilhos.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hyp = (a, b) => Math.sqrt(a * a + b * b), suave = t => t * t * (3 - 2 * t);
const T = Math.PI * 2;
// Cilindro em pé com tampas: base em y, altura h
export const cil = (g, x, y, z, r, h, cor, seg = 10, e) => g.lathe(x, z, [[0.001, y], [r, y], [r, y + h], [0.001, y + h]], seg, cor, e);

// Objectos que se apanham, levam e entregam: (GB) => geometria com a base em y = 0
export const COISAS = {
  caixa: g => { g.box(-0.24, 0, -0.18, 0.24, 0.3, 0.18, col('#a8804e'), null, true); g.box(-0.245, 0.13, -0.185, 0.245, 0.17, 0.185, col('#d9c79a')); },
  envelope: g => { g.box(-0.16, 0, -0.11, 0.16, 0.025, 0.11, col('#d8c08a'), null, true); g.box(-0.03, 0.02, -0.03, 0.03, 0.035, 0.03, col('#a3202a')); },
  sacola: g => { const v = col('#2e3b34'), e = col('#1d2521'), n = col('#4f8f6a'); g.m = new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0, 0.15, 0); g.lathe(0, 0, [[0.001, -0.275], [0.1, -0.272], [0.138, -0.245], [0.15, -0.18], [0.155, 0], [0.15, 0.18], [0.138, 0.245], [0.1, 0.272], [0.001, 0.275]], 16, v); for (const y of [-0.17, 0.15]) g.lathe(0, 0, [[0.152, y], [0.158, y + 0.004], [0.158, y + 0.026], [0.152, y + 0.03]], 16, e); g.m = null; g.box(-0.21, 0.296, -0.012, 0.21, 0.309, 0.012, col('#c9b37a')); for (const z of [-0.075, 0.075]) g.tube([[-0.15, 0.26, z * 1.2], [-0.12, 0.35, z * 0.6], [0, 0.385, z * 0.35], [0.12, 0.35, z * 0.6], [0.15, 0.26, z * 1.2]], 0.011, 6, e); g.box(-0.05, 0.302, -0.05, 0.03, 0.335, -0.02, n); g.box(0.04, 0.3, 0.0, 0.12, 0.33, 0.035, n); },
  saco: g => { g.sphere(0, 0.2, 0, 0.2, 0.22, 0.17, col('#6d5a3c'), null, 12, 9); g.box(-0.05, 0.38, -0.04, 0.05, 0.5, 0.04, col('#57472f')); },
  peca: g => { cil(g, 0, 0, 0, 0.13, 0.22, col('#5b6066'), 12); cil(g, 0, 0.22, 0, 0.05, 0.12, col('#a9adb1'), 10); },
  cabaz: g => { cil(g, 0, 0, 0, 0.23, 0.2, col('#b98a4a'), 14); g.sphere(-0.08, 0.24, 0.04, 0.09, 0.09, 0.09, col('#c8391f'), null, 9, 7); g.sphere(0.08, 0.24, -0.03, 0.1, 0.09, 0.1, col('#e2b13c'), null, 9, 7); g.box(-0.03, 0.2, -0.16, 0.04, 0.46, -0.09, col('#2f6b3a')); g.box(-0.21, 0.16, -0.02, 0.21, 0.2, 0.02, col('#b3202a')); },
  bidao: g => { g.box(-0.16, 0, -0.1, 0.16, 0.42, 0.1, col('#e8d86a'), null, true); g.box(-0.05, 0.42, -0.03, 0.05, 0.5, 0.03, col('#2a4f9e')); },
  urna: g => { g.box(-0.22, 0, -0.16, 0.22, 0.42, 0.16, col('#e9eef2'), null, true); g.box(-0.1, 0.42, -0.015, 0.1, 0.43, 0.015, col('#20262b')); g.box(-0.225, 0.3, -0.165, 0.225, 0.34, 0.165, col('#2a6bb0')); },
  radio: g => { g.box(-0.24, 0, -0.08, 0.24, 0.26, 0.08, col('#23272c'), null, true); cil(g, -0.12, 0.06, 0.081, 0.01, 0.01, col('#8a9096'), 6); g.box(0.02, 0.05, 0.08, 0.2, 0.2, 0.09, col('#d68b2a')); g.box(0.2, 0.26, -0.01, 0.215, 0.62, 0.005, col('#b8bcc0')); },
  estrela: g => { for (let i = 0; i < 5; i++) { const a = i / 5 * T; g.box(-0.05 + Math.sin(a) * 0.16, 0.24 + Math.cos(a) * 0.16 - 0.05, -0.03, 0.05 + Math.sin(a) * 0.16, 0.24 + Math.cos(a) * 0.16 + 0.05, 0.03, col('#f2c230')); } g.sphere(0, 0.24, 0, 0.12, 0.12, 0.05, col('#ffd95a'), null, 10, 8); },
  antena: g => { g.box(-0.02, 0, -0.02, 0.02, 1.5, 0.02, col('#b8bcc0')); for (let i = 0; i < 4; i++) g.box(-0.3 + i * 0.04, 0.8 + i * 0.18, -0.01, 0.3 - i * 0.04, 0.82 + i * 0.18, 0.01, col('#9aa0a6')); },
  camara: g => { g.box(-0.09, 0, -0.04, 0.09, 0.12, 0.04, col('#1d2125'), null, true); cil(g, 0, 0.02, 0.04, 0.035, 0.05, col('#3b4147'), 10); },
  caderno: g => { g.box(-0.1, 0, -0.14, 0.1, 0.03, 0.14, col('#1f4f8a'), null, true); g.box(-0.09, 0.005, -0.13, 0.105, 0.025, 0.135, col('#f1ead6')); },
  chave: g => { cil(g, 0, 0, 0, 0.05, 0.015, col('#e2b13c'), 12); g.box(0.03, 0, -0.012, 0.17, 0.015, 0.012, col('#e2b13c')); },
  mala: g => { g.box(-0.26, 0, -0.08, 0.26, 0.36, 0.08, col('#3a2a20'), null, true); g.box(-0.07, 0.36, -0.015, 0.07, 0.42, 0.015, col('#23170f')); },
  panela: g => { cil(g, 0, 0, 0, 0.24, 0.22, col('#8d9499'), 16); cil(g, 0, 0.22, 0, 0.25, 0.02, col('#b9bfc4'), 16); g.box(-0.03, 0.24, -0.03, 0.03, 0.28, 0.03, col('#23272c')); },
  prenda: g => { g.box(-0.17, 0, -0.17, 0.17, 0.26, 0.17, col('#b3202a'), null, true); g.box(-0.175, 0, -0.03, 0.175, 0.265, 0.03, col('#ffd95a')); g.box(-0.03, 0, -0.175, 0.03, 0.265, 0.175, col('#ffd95a')); g.sphere(0, 0.29, 0, 0.07, 0.04, 0.05, col('#ffd95a'), null, 8, 6); },
  figura: g => { cil(g, 0, 0, 0, 0.1, 0.3, col('#7b5233'), 10); g.sphere(0, 0.38, 0, 0.075, 0.08, 0.075, col('#5b3a22'), null, 9, 7); g.box(-0.11, 0.12, -0.02, 0.11, 0.2, 0.12, col('#e6dcc3')); },
};

const SEMNOME = /^(Guarda|Passageir|Client|Homem|Mulher|Senhora?|Vizinh|Jovem|Rapaz|Moça|Pol[ií]c|Agente|Patrão|Comprador|Estudante|Médic|Enfermeir)/;
export class Guiao {
  constructor(mod, L, q) { this.mod = mod; this.g = mod.g; this.n = mod.g.n; this.M = mod.g.missions; this.L = L; this.q = q; this.d = {}; this.sais = []; this.malhas = []; this.comp = []; this.fim = false; this.passo = 0; this.bonus = 0; this.fl = 0; }
  // Ouve um acontecimento do jogo só enquanto a missão dura
  escuta(nome, f) { const L = this.n.ouvintes[nome] ||= []; L.push(f); this.noFim(() => { const i = L.indexOf(f); if (i >= 0) L.splice(i, 1); }); }
  // ---------- Atalhos de leitura ----------
  get p() { return this.g.player; }
  get c() { return this.g.city; }
  get carro() { const v = this.g.player.car; return v && !v.boat && !v.voa && !v.remoto ? v : null; }
  get barcoMeu() { const v = this.g.player.car; return v?.boat && !v.remoto ? v : null; }
  chao(x, z) { return this.c.ground(x, z); }
  dist(a) { const q = a.pos || a, P = this.p.car ? this.p.car.pos : this.p.pos; return hyp(q.x - P.x, q.z - P.z); }
  noFim(f) { this.sais.push(f); return f; }
  vivo() { if (this.fim) throw this.M.novaFalha(''); }
  falha(txt) { throw this.M.novaFalha(txt); }
  // Largar este caminho e entrar noutro ('honesto', 'esperto' ou 'lei'), na etapa i (js/mod/trilhos.js)
  muda(c, i = 0) { throw new Muda(c, i); }
  // Dinheiro recebido a meio de um caminho: conta uma vez só, mesmo que se repita a etapa
  ganha(chave, kz, motivo) { const T = this.n.m.trilhos; return T ? T.paga(this.q, chave, kz, motivo) : 0; }
  // Respeito, suspeita e contactos: m.fama({ r: 3, s: -2, c: ['zeca'] })
  fama(o) { this.n.m.fama?.muda(o); }
  // ---------- Esperar ----------
  espera(f) { return this.fim ? Promise.reject(this.M.novaFalha('')) : this.M.wait(f); }
  dorme(s) { const t = this.g.time + s; return this.espera(() => this.g.time > t); }
  // Corre em paralelo sem prender o guião (falas de fundo, sustos). Os erros de fim de missão não contam
  junto(p) { Promise.resolve(p).catch(() => {}); return p; }
  // O primeiro que acabar ganha: await m.primeiro({ a: promessa, b: promessa }) → 'a' ou 'b'
  primeiro(o) { return Promise.race(Object.entries(o).map(([k, p]) => p.then(() => k))); }
  obj(t) { this.M.obj(t || ''); }
  // ---------- Falar ----------
  // Legenda que não prende ninguém. A anterior acaba de se ler antes de entrar esta; J (ou um toque) passa à frente
  async fala(quem, txt, seg = 0) {
    const g = this.g, G = g.hud.leg, id = ++this.fl; this.vivo(); if (G.aLer) { await this.lida(7, () => id !== this.fl); if (id !== this.fl) return; }
    const L = g.hud.say(quem, txt, seg), t0 = g.time + 0.3; if (this.n.ensina) this.n.ensina('saltar-fala'); await this.espera(() => G.L !== L || g.time > L.fim || (g.time > t0 && g.input.pressed('KeyJ') && !G.vira())); G.tira(L);
  }
  // Espera que a legenda que está no ecrã acabe de se ler
  async lida(max = 5, f) { const g = this.g, t = g.time + max; if (g.hud.leg.aLer) await this.espera(() => !g.hud.leg.aLer || g.time > t || g.input.pressed('KeyJ') || f?.()); }
  async falas(L) { for (const [q, t, s] of L) await this.fala(q, t, s); }
  // Conversa frente a frente, com escolhas. Repete se for interrompida. Devolve o índice (ou o v) escolhido
  async conversa(e, quem, falas, opcoes, o = {}) { for (;;) { this.vivo(); const r = await this.n.conversa(quem, falas, opcoes, { corpo: e, seg: o.seg || 45 }); this.vivo(); if (r !== null) return r; await this.dorme(0.6); if (e && this.dist(e) > 4) await this.perto(e, 2.6, o.txt || `Volta para junto de ${quem}`); } }
  // Vai ter com a pessoa, carrega em E e fala
  async falaCom(e, falas, opcoes, o = {}) { const quem = o.quem || e.nomeM || 'Alguém'; this.obj(o.txt || `Fala com ${quem}`); await this.usa(e, o.texto || `Falar com ${quem}`, 0, { r: 2.7, alt: 1.6, ...o.usa }); const r = await this.conversa(e, quem, falas, opcoes, o); this.obj(''); return r; }
  // Escolha que fica na história: m.escolha('envelope', …) grava em esc.envelope
  async escolha(id, e, quem, falas, opcoes, o) { const r = await this.conversa(e, quem, falas, opcoes, o); this.mod.esc[id] = r; return r; }
  escolheu(id) { return this.mod.esc[id]; }
  // ---------- Ir a sítios ----------
  // Primeiro sítio com nome que exista: m.sitio('kilamba', 'mutamba') → { x, z, nome }
  sitio(...L) { return this.n.sitio(...L) || { x: 0, z: 0, nome: 'Baixa' }; }
  // Lugar plano e livre perto de um ponto (ou de um sítio com nome)
  livre(a, z, R = 1.2, max = 60) { let x = a; if (typeof a === 'string') { const s = this.sitio(a); x = s.x; z = s.z; } else if (typeof a === 'object') { R = z || 1.2; x = a.x; z = a.z; } return this.c.acha(x, z, R, max) || { x, z, y: this.chao(x, z) }; }
  // Ponto na berma direita da rua mais próxima, virado para onde o trânsito vai: { x, z, y, yaw, e, passeio: { x, z } }
  estrada(x, z, enc = 1.6) { const R = this.g.traffic.roads, q = R.nearestEdge(x, z), e = q.e, i = clamp(q.i || 1, 1, e.pts.length - 1), a = e.pts[i - 1], b = e.pts[i], l = hyp(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l, k = e.hw - enc; const s = { x: q.x - dz * k, z: q.z + dx * k, yaw: Math.atan2(dx, dz), e, passeio: { x: q.x - dz * (e.hw + 1.7), z: q.z + dx * (e.hw + 1.7) } }; s.y = this.chao(s.x, s.z); return s; }
  estradaDe(...nomes) { const s = this.sitio(...nomes); return this.estrada(s.x, s.z); }
  // o: { txt, r, parar, carro: true|veículo, pe, barco, quando(), aviso, alt, y }
  vai(x, z, o = {}) { const g = this.g; if (typeof x === 'object') { o = z || {}; z = x.z; x = x.x; } if (o.txt) this.obj(o.txt); const M = this.M, r = o.r || 4, y = o.y ?? this.chao(x, z), mk = M.mark; mk.position.set(x, y, z); mk.scale.set(r, o.alt || 3.4, r); mk.visible = true; g.setRoute(x, z); let av = 0; return this.espera(() => { const P = g.focus; if (hyp(P.x - x, P.z - z) > r + 0.6 || Math.abs(P.y - y) > 7) return false; const falta = o.pe && this.p.car ? 'Sai do veículo' : o.carro && !(o.carro === true ? this.carro : this.p.car === o.carro) ? (o.aviso || 'Precisas de vir de carro') : o.barco && !this.barcoMeu ? 'Precisas de vir de barco' : o.quando && !o.quando() ? o.aviso : 0; if (falta !== 0) { if (falta && g.time > av) { av = g.time + 7; g.hud.toast(falta, 'alerta'); } return false; } if (o.parar && this.p.speed > 2) return false; mk.visible = false; g.setRoute(); g.audio.ui(1); return true; }); }
  semMarca() { this.M.mark.visible = false; this.g.setRoute(); }
  // Marca que acompanha uma pessoa, um carro ou um ponto
  marcaEm(a, r = 1.1, alt) { const q = a.pos || a, m = this.M.mark; m.position.set(q.x, q.y ?? this.chao(q.x, q.z), q.z); m.scale.set(r, alt || r * 1.7, r); m.visible = true; }
  // Chegar perto de alguém ou de alguma coisa que se mexe
  async perto(a, r = 4, txt, o = {}) { if (txt) this.obj(txt); const g = this.g; await this.espera(() => { const q = a.pos || a; if (a.gone) this.falha(o.perdeu || 'Perdeste-o de vista'); this.marcaEm(a, o.marca || 1.1); g.setRoute(q.x, q.z, true); return this.dist(a) < r && (!o.quando || o.quando()); }); this.semMarca(); }
  async entra(v, txt) { this.obj(txt || 'Entra no carro'); const g = this.g; await this.espera(() => { this.marcaEm(v, 2.4, 3); g.setRoute(v.pos.x, v.pos.z, true); return this.p.car === v; }); this.semMarca(); this.obj(''); }
  async sai(txt = 'Sai do veículo') { this.obj(txt); await this.espera(() => !this.p.car); this.obj(''); }
  // ---------- Fazer coisas com E ----------
  // a: pessoa, objecto ou { x, z, y }; seg > 0 demora, com barra; o: { r, gesto, tecla, carro, txt, quando, arranca() }
  async usa(a, texto, seg = 0, o = {}) {
    const g = this.g, p = this.p, r = o.r || 1.9, id = 'm:' + texto; if (o.txt) this.obj(o.txt);
    for (;;) {
      await this.espera(() => { const q = a.pos || a, d = hyp(q.x - p.pos.x, q.z - p.pos.z); if (o.marca !== false) this.marcaEm(a, o.anel || 1, o.alt); if (o.rota !== false && !this.n.dentro) g.setRoute(q.x, q.z, true); if (a.gone) this.falha(o.perdeu || 'Perdeste-o de vista'); return d < r && (q.y === undefined || Math.abs(q.y - p.pos.y) < 2.3) && (!p.car || o.carro) && (!o.quando || o.quando()) && this.n.accao(id, texto, { d: d - 4, tecla: o.tecla || 'E' }); });
      if (!seg) break; let t = 0, x = 0; p.preso = true; o.arranca?.(); const q = a.pos || a; if (!p.car) { p.yaw = Math.atan2(q.x - p.pos.x, q.z - p.pos.z); if (o.gesto) gesto(g, o.gesto, { seg, alvo: a }); else if (o.gesto === undefined) a._b ? gesto(g, 'da', { seg, alvo: a }) : gestoDe(g, q, seg); }
      try { await this.espera(dt => { t += dt; g.hud.race(null, null, null, clamp(t / seg, 0, 1), o.barra || texto); if (p.st === 'rag' || g.dying) x = 1; return x || t >= seg; }); } finally { p.preso = false; g.hud.race(); } if (!x) break; await this.dorme(0.5);
    } this.semMarca(); g.audio.ui(1);
  }
  // Põe um objecto no mundo. tipo de COISAS ou função (GB) => void
  coisa(tipo, x, y, z, o = {}) { const g = new GB(); (typeof tipo === 'function' ? tipo : COISAS[tipo] || COISAS.caixa)(g); const m = new THREE.Mesh(g.build(), this.g.M.prop); m.position.set(x, y ?? this.chao(x, z), z); m.rotation.y = o.yaw || 0; m.scale.setScalar(o.k || 1); m.castShadow = true; this.g.scene.add(m); this.malhas.push(m); m.pos = m.position; m.tipo = tipo; return m; }
  tiraCoisa(m) { const i = this.malhas.indexOf(m); if (i >= 0) this.malhas.splice(i, 1); m.parent?.remove(m); m.geometry?.dispose(); }
  // Vai lá, baixa-te e apanha. Devolve o objecto se o.leva, senão some-se para o bolso
  async apanha(tipo, x, z, o = {}) { const m = this.coisa(tipo, x, o.y, z, o), r = await this.pega(m, { r: 1.7, texto: o.texto || 'Apanhar', txt: o.txt, como: o.leva ? o.como || 'maos' : 'bolso', ...o.usa }); this.g.audio.success?.(); return r; }
  // Levar à frente do peito com as duas mãos (como: 'maos'), às costas ('costas'), numa mão ('mao') ou um copo cheio, direito e à frente ('copo', com objecto() de aderecos.js)
  leva(m, como = 'maos') { if (como === 'maos') { this.largaPeso(); this.maos.ja(m); this.peso = { m, como, b: this.p.b, c: this.maos }; return; } if (como === 'costas') { this.largaPeso(); nasCostas(m, this.p.b, this.g.M.prop); this.peso = { m, como, b: this.p.b }; return; } const b = this.p.b, copo = como === 'copo', osso = b.bones[copo || como === 'mao' ? 10 : 2]; this.largaPeso(); m.parent?.remove(m); if (!copo) { m.position.set(...(como === 'mao' ? [0, -0.36, 0.04] : [0, -0.08, 0.36])); m.rotation.set(0, 0, 0); } osso.add(m); this.peso = { m, como, b }; if (copo) { const w = V(); this.peso.passo = () => { if (this.p.car || this.p.st !== 'foot') { b.segura?.('D', null); return; } b.bones[2].updateWorldMatrix(true, false); w.set(-0.15, -0.02, 0.34).applyMatrix4(b.bones[2].matrixWorld); b.segura?.('D', w); }; } }
  // ---------- Com as mãos, do princípio ao fim ----------
  // Cada um espera que o gesto acabe: chegar, baixar-se, pegar, erguer; abrir a mala, arrumar, fechar. o: { texto, txt, r, …usa } para pedir primeiro o E
  get maos() { if (!this.carga) { const c = this.carga = new Carga(this.g); this.noFim(() => { const o = c.larga(); if (o) this.tiraCoisa(o); }); } return this.carga; }
  async faz(f) { const p = this.p; p.preso = false; await this.espera(f); }
  async pede(a, o) { if (o?.texto) { const { texto, seg, como, dentro, yaw, ...r } = o; await this.usa(a, texto, 0, r); } }
  // Pega numa coisa que está no mundo. como: 'maos' (fica nos braços), 'mao', 'costas' ou 'bolso' (guarda-se e desaparece)
  async pega(o, q = {}) { await this.pede(o, q); this.largaPeso(); const como = q.como || 'maos', uma = como === 'mao' || como === 'bolso'; await this.faz(this.maos.pega(o, { uma, bolso: como === 'bolso', costas: como === 'costas' })); if (como === 'maos') { if (!this.maos.levo) this.maos.ja(o); this.peso = { m: o, como, b: this.p.b, c: this.maos }; return o; } this.maos.larga(); if (como === 'bolso') { this.tiraCoisa(o); return null; } this.leva(o, como); return o; }
  // Alguém com a coisa ao peito, à espera; e quem joga recebe-a das mãos dessa pessoa
  comCoisa(e, o) { return segura(this.g, e, o); }
  async recebe(e, o, q = {}) { await this.pede(e, q); this.largaPeso(); e.face = false; e.yaw = Math.atan2(this.p.pos.x - e.pos.x, this.p.pos.z - e.pos.z); await this.dorme(0.3); await this.faz(this.maos.recebe(e, o)); if (!this.maos.levo) this.maos.ja(o); o.dono = null; e.face = true; this.peso = { m: o, como: 'maos', b: this.p.b, c: this.maos }; return o; }
  // Pousa o que leva em { x, y, z, yaw }
  async poe(a, q = {}) { await this.pede(a, q); const o = this.peso?.m; if (!o || !this.peso.c) return this.largaPeso(a.x, a.z); await this.faz(this.maos.poe({ x: a.x, y: a.y ?? this.chao(a.x, a.z), z: a.z }, { yaw: q.yaw ?? a.yaw })); if (this.peso?.m === o) this.peso = null; if (this.maos.o === o) this.maos.larga(); o.visible = true; return o; }
  // Arruma no carro o que leva. A coisa viaja lá dentro
  async guarda(v, q = {}) { await this.pede(this.traseira(v), q); const o = this.peso?.m; if (!o) return null; if (!this.peso.c) { this.largaPeso(this.p.pos.x, this.p.pos.z); this.maos.ja(o); } this.peso = null; await this.faz(this.maos.guarda(v, q.dentro)); if (this.maos.o === o) this.maos.larga(); if (o.parent !== v.mesh) { v.mesh.add(o); o.position.set(0, (v.S.sill || 0.5), -v.S.L * 0.14); o.quaternion.identity(); } return o; }
  // O mesmo sem gesto nenhum, para os recomeços
  jaNoCarro(v, o) { return this.maos.jaNoCarro(v, o); }
  // Uma coisa na mão de outra pessoa, que a leva consigo
  naMaoDe(e, o, x = 0, y = -0.13, z = 0.03) { const b = e?._b; if (!b) { this.tiraCoisa(o); return null; } o.removeFromParent(); b.bones[10].add(o); o.position.set(x, y, z); o.rotation.set(0, 0, 0); b.fecha?.(2); return o; }
  // E tira-o de lá
  async tira(v, o, q = {}) { await this.pede(this.traseira(v), q); this.largaPeso(); await this.faz(this.maos.tira(v, o, q.dentro)); if (!this.maos.levo) this.maos.ja(o); this.peso = { m: o, como: 'maos', b: this.p.b, c: this.maos }; return o; }
  // Entrega a uma pessoa, que estende os braços e fica com a coisa
  async da(e, q = {}) { await this.pede(e, q); const o = this.peso?.m; if (!o) return null; if (!this.peso.c) { this.largaPeso(this.p.pos.x, this.p.pos.z); this.maos.ja(o); } this.peso = null; await this.faz(this.maos.da(e)); if (this.maos.o === o) this.maos.larga(); return o; }
  // O sítio de onde se chega à mala (ou ao banco de trás) de um carro, a andar com ele
  traseira(v) { const s = this.maos.sitio(v), P = V(); return { get x() { return v.world(s.pe, P).x; }, get y() { return v.pos.y; }, get z() { return v.world(s.pe, P).z; } }; }
  largaPeso(x, z) { const q = this.peso; if (!q) return null; if (q.c) { this.peso = null; q.c.larga(); if (x === undefined) { this.tiraCoisa(q.m); return null; } q.m.position.set(x, this.chao(x, z), z); q.m.rotation.set(0, 0, 0); return q.m; } this.peso = null; semAlca(q.m); q.b.segura?.('E', null); q.b.segura?.('D', null); q.m.parent?.remove(q.m); if (q.como === 'copo') return null; if (x === undefined) { this.tiraCoisa(q.m); return null; } q.m.position.set(x, this.chao(x, z), z); this.g.scene.add(q.m); return q.m; }
  // Leva o que tens nas mãos até a (pessoa ou { x, z }) e entrega
  async entrega(a, texto = 'Entregar', o = {}) { if (this.peso?.c) { const { seg, gesto: _, ...r } = o, q = { r: 2.2, ...r, texto }; if (a._b) await this.da(a, q); else this.tiraCoisa(await this.poe(a, q)); return; } await this.usa(a, texto, o.seg ?? 0.5, { r: 2.2, gesto: 'da', ...o }); this.largaPeso(); }
  // ---------- Pessoas ----------
  // o: { nome, st, fixo, amigo, vida, set }
  pessoa(look, x, z, yaw = 0, o = {}) { const g = this.g, e = g.peds.spawn({ pos: V(x, o.y ?? this.chao(x, z), z), look, set: { keep: true, friend: o.amigo !== false, st: o.st || 'idle', yaw, face: o.face !== false, wt: 1e9, /* quem tem nome próprio tem sempre a mesma cara e a mesma roupa */ ...(o.nome && !SEMNOME.test(o.nome) && { variante: 0, escala: 1 }), ...(o.y !== undefined && { chao: o.y }), ...o.set } }); if (!e) return null; e.yaw = yaw; e.nomeM = o.nome; this.M.temp.push({ ped: e }); return e; }
  some(e) { if (e && !e.gone) this.g.peds.remove(e); }
  olha(e, a) { const q = a?.pos || a || this.p.pos; e.face = !a; e.yaw = Math.atan2(q.x - e.pos.x, q.z - e.pos.z); }
  // Vai a pé até um ponto (contorna paredes e gente). Longe da vista, ou preso num canto, adianta caminho
  async anda(e, x, z, o = {}) {
    const g = this.g, chao = (X, Z) => e.chao ?? this.chao(X, Z) /* dentro de uma sala o chão é o dela */; let t = 0, px = e.pos.x, pz = e.pos.z; e.face = false; e.st = 'idle'; e.ia = () => { const dx = x - e.pos.x, dz = z - e.pos.z; return { tx: dx, tz: dz, sp: Math.min(o.v || 1.5, 0.5 + hyp(dx, dz)), k: 6, livre: o.livre /* caminho já medido: vai a direito */ }; };
    try { await this.espera(dt => { if (e.gone || e.st === 'rag') return true; const dx = x - e.pos.x, dz = z - e.pos.z, D = hyp(dx, dz); if (D < (o.r || 0.9)) return true; t += dt; if (t > 4) { if (hyp(e.pos.x - px, e.pos.z - pz) < 0.6) { if (hyp(x - g.focus.x, z - g.focus.z) > 25) e.pos.set(x, chao(x, z), z); else { const X = e.pos.x + dx / D * Math.min(D, 1.6), Z = e.pos.z + dz / D * Math.min(D, 1.6); e.pos.set(X, chao(X, Z), Z); } } t = 0; px = e.pos.x; pz = e.pos.z; } return false; }); } finally { e.ia = null; }
    if (!e.gone && e.st !== 'rag') { e.st = 'idle'; e.wt = 1e9; e.t = 0; e.sp = 0; if (o.yaw !== undefined) e.yaw = o.yaw; e.face = o.face !== false; }
  }
  // Alguém foge a pé pelas ruas: depressa ao princípio, cada vez mais cansado. Acaba quando lhe deitas a mão ou quando cai
  // o: { txt, folego, vel, max, perdeu, falas: [[quem, texto]…] }
  async correAtras(e, o = {}) {
    const g = this.g, R = g.traffic.roads, N = g.city.nodes, E = g.city.edges, F = o.folego || 26, vel = o.vel || 5.5; let t = 0, P = [], i = 0, k = 0, muda = 0; const eu = () => this.p.car ? this.p.car.pos : this.p.pos; this.obj(o.txt || 'Corre atrás dele');
    const rota = () => { const q = eu(), ax = e.pos.x - q.x, az = e.pos.z - q.z, A = hyp(ax, az) || 1; let b = -1, m = -1e9; for (const n of N) { const dx = n.x - e.pos.x, dz = n.z - e.pos.z, D = hyp(dx, dz); if (D < 90 || D > 280) continue; const s = (dx * ax + dz * az) / (D * A) + Math.random() * 0.4; if (s > m) { m = s; b = n.id; } } const a = R.nearestEdge(e.pos.x, e.pos.z)?.e; P = []; i = 0; if (b < 0 || !a) return;
      const u = [a.a, a.b].sort((p, r) => ((N[r].x - e.pos.x) * ax + (N[r].z - e.pos.z) * az) - ((N[p].x - e.pos.x) * ax + (N[p].z - e.pos.z) * az))[0], L = R.caminho(u, b); let ant = [e.pos.x, e.pos.z]; const poe = (pts, hw) => { for (const q of pts) { const dx = q[0] - ant[0], dz = q[2] - ant[1], l = hyp(dx, dz); if (l < 3) continue; const w = Math.max(0.5, hw - 0.7); P.push([q[0] - dz / l * w - dx / l * hw * 0.5, q[2] + dx / l * w - dz / l * hw * 0.5]); ant = [q[0], q[2]]; } }; poe([[N[u].x, 0, N[u].z]], a.hw); for (let j = 1; j < L.length; j++) { const d = N[L[j - 1]].e.map(id => E[id]).find(q => R.other(q, L[j - 1]) === L[j]); if (d) poe(d.a === L[j - 1] ? d.pts : [...d.pts].reverse(), d.hw); } };
    e.keep = true; e.face = false; e.st = 'idle'; e.friend = true; e.ia = () => { const q = eu(), D = hyp(e.pos.x - q.x, e.pos.z - q.z); if (i >= P.length && g.time > muda) { muda = g.time + 1; rota(); } const w = P[i], c = t < 3 ? 1.06 : 1 - 0.45 * clamp((t - 3) / F, 0, 1), sp = vel * c * (D > 48 ? 0.55 : D > 30 ? 0.82 : 1); if (!w) return { tx: e.pos.x - q.x, tz: e.pos.z - q.z, sp }; const dx = w[0] - e.pos.x, dz = w[1] - e.pos.z; if (hyp(dx, dz) < 2.4) i++; return { tx: dx, tz: dz, sp, k: 8 }; };
    try { await this.espera(dt => { t += dt; if (e.gone) this.falha(o.perdeu || 'Fugiu-te'); if (e.st === 'rag') return true; const D = this.dist(e); this.marcaEm(e, 0.8, 1.7); g.setRoute(e.pos.x, e.pos.z, true); if (D > (o.max || 95)) this.falha(o.perdeu || 'Fugiu-te'); if (o.falas && k < o.falas.length && t > 2.5 + k * 6 && D < 30) this.junto(this.fala(...o.falas[k++])); return D < 1.5 && !this.p.car; }); } finally { e.ia = null; this.semMarca(); this.obj(''); }
    if (e.st !== 'rag') { e.st = 'idle'; e.wt = 1e9; e.sp = 0; e.face = true; gesto(this.g, 'agarra', { seg: 1.1, alvo: e }); } await this.espera(() => e.gone || (e.st !== 'rag' && e.st !== 'ergue')); if (e.gone) this.falha(o.perdeu || 'Fugiu-te'); e.st = 'idle'; e.wt = 1e9; e.face = true;
  }
  // Companheiro: anda ao teu lado e entra contigo no carro
  companheiro(e, on = true) { const i = this.comp.findIndex(k => k.e === e); if (!on) { if (i >= 0) { const k = this.comp.splice(i, 1)[0]; if (k.dentro) this.apeia(k); if (!k.e.gone) { k.e.lider = null; k.e.st = 'idle'; k.e.wt = 1e9; } } return; } if (i < 0) this.comp.push({ e, look: e.look, nome: e.nomeM, lado: this.comp.length % 2 ? -1.1 : 1.1, lid: { pos: this.p.pos, yaw: 0, sp: 0, st: 'walk' } }); }
  // Quem nos acompanha vê-se sentado no carro, no melhor lugar que houver
  noBanco(k, v) { const G = v.asp?.gente, q = this.g.companhia?.livre?.(v), e = k.e; if (!G || k.ja || (k.ja = G.some(o => o.P?.look === e.look)) || !q) return; k.q = lugarPara(e, q.i); k.carro = v; k.porta = Math.sign(lugar(v, q.i)?.x || 0); G.push(k.q); }
  doBanco(k) { const G = k.carro?.asp?.gente, i = G ? G.indexOf(k.q) : -1; if (i >= 0) G.splice(i, 1); k.q = k.carro = null; k.ja = false; }
  apeia(k) { const p = this.p, v = this.ultimoCarro, s = (k.q && k.porta) || -Math.sign(k.lado), x = (v?.pos.x ?? p.pos.x) + (v ? v.fwd.z : 1) * 1.9 * s, z = (v?.pos.z ?? p.pos.z) - (v ? v.fwd.x : 0) * 1.9 * s; this.doBanco(k); const { v: variante, escala, intocavel } = k.e, e = this.pessoa(k.look, x, z, p.yaw, { nome: k.nome, set: { variante, escala, intocavel } }); if (e) { if (k.quem) k.quem(e); k.e = e; } k.dentro = false; }
  veCompanheiros() { const p = this.p, v = p.car; for (const k of this.comp) { if (v && !v.remoto) { if (!k.dentro) { if (hyp(k.e.pos.x - v.pos.x, k.e.pos.z - v.pos.z) < 14 || p.speed > 5) { this.some(k.e); k.dentro = true; this.noBanco(k, v); this.g.audio.porta?.('fecha'); } } else if (k.carro && k.carro !== v) { this.doBanco(k); this.noBanco(k, v); } else if (!k.q && !k.ja && (k.tq = (k.tq || 0) + 1) % 12 === 0) this.noBanco(k, v); /* o carro pode ainda não ter o feitio completo */ continue; } if (k.dentro) { if (p.st === 'foot') this.apeia(k); continue; } const e = k.e; if (e.gone || e.st === 'rag') continue; k.lid.yaw = p.yaw; k.lid.sp = p.speed || 0; e.lider = k.lid; e.lado = k.lado; e.face = false; if (e.st === 'idle') { e.st = 'walk'; e.wt = 0; } if (hyp(e.pos.x - p.pos.x, e.pos.z - p.pos.z) > 22) { const a = p.yaw + Math.PI, X = p.pos.x + Math.sin(a) * 3, Z = p.pos.z + Math.cos(a) * 3; e.pos.set(X, this.chao(X, Z), Z); } } }
  // Multidão barata (ver js/gente/multidao.js); some-se no fim
  multidao(o) { const G = this.n.m.gente?.grupo?.({ id: 'mis' + this.sais.length, ...o }); if (G) this.noFim(() => G.tira?.()); return G; }
  // ---------- Confusões ----------
  // L: [{ look, v, nome, x, z, estilo, vida, forca, coragem, arma, fala }] → lista de adversários já a caminho
  inimigos(L, o = {}) { const C = this.n.m.combate, F = []; for (const d of L) { const e = this.pessoa(d.look || 'p1', d.x, d.z, d.yaw || 0, { nome: d.nome, amigo: false, set: { friend: false, ...(d.v !== undefined && { variante: d.v }) } }); if (!e) continue; const f = { e, fora: '' }; F.push(f); if (!C?.hostil) { f.fora = 'sem luta'; continue; } const ataca = () => C.hostil(e, { estilo: d.estilo || 'rua', vida: d.vida, forca: d.forca, coragem: d.coragem ?? 0.9, arma: d.arma, grupo: o.grupo || 'missao', fala: d.fala, foge: d.foge, aoFim: r => { f.fora = r || 'fim'; } }); f.ataca = ataca; if (!o.espera) ataca(); } return F; }
  // Espera que todos fiquem fora de combate. Perder os sentidos falha a missão por si (g.dying)
  async vence(F, txt) { if (txt) this.obj(txt); const g = this.g; await this.espera(() => { let n = 0, alvo = null, m = 1e9; for (const f of F) { if (f.fora === 'longe' && !f.e.gone) { f.fora = ''; f.ataca?.(); } if (f.e.gone) f.fora ||= 'foi'; if (f.fora) continue; n++; const d = this.dist(f.e); if (d < m) { m = d; alvo = f.e; } } if (alvo) this.marcaEm(alvo, 0.8, 1.4); if (F.length > 1) g.hud.race(null, null, null, 1 - n / F.length, `Faltam ${n}`); return !n; }); this.semMarca(); g.hud.race(); this.obj(''); await this.dorme(0.6); }
  // Acende estrelas e só avança quando despistares a polícia
  async policia(nivel, txt = 'Despista a polícia') { const P = this.g.police; P.on = true; P.heat = Math.max(P.heat, Math.min(5, nivel)); P.seen = 0; P.quando = this.g.time; this.obj(txt); await this.dorme(1.5); await this.espera(() => P.level === 0); this.obj(''); }
  semPolicia(on = true) { const P = this.g.police; if (on) P.clearAll?.(); P.on = !on; }
  // ---------- Veículos ----------
  // Carro na berma, pronto a usar; o: { yaw, meu, vida, ...opções do Vehicle }
  carroEm(tipo, x, z, cor, o = {}) { const s = o.yaw === undefined ? this.estrada(x, z) : { x, z, yaw: o.yaw }; const v = this.M.car(tipo, s.x, s.z, s.yaw, cor, o.op); if (o.meu !== false) v.owned = true; if (o.vida) v.health = o.vida; return v; }
  cuida(v, msg) { this.M.guard(v, msg); return v; }
  // Mota, barco, helicóptero, avião, bicicleta, a partir do módulo dos transportes
  veiculo(tipo, x, z, yaw = 0, o = {}) { const v = this.n.m.transportes?.cria?.(tipo, { x, z, yaw, ...o }); if (v) { v.keep = true; this.M.temp.push(v); } return v; }
  // Põe alguém a conduzir v até ao cruzamento mais perto de dest. Devolve o condutor (d.finished quando chega)
  condutor(v, dest, { limite = 20, jeito = 0.88, modo = 'race', timido = true, poe = false } = {}) {
    const g = this.g, R = g.traffic.roads, N = g.city.nodes, e = R.nearestEdge(v.pos.x, v.pos.z).e, fim = R.nearestEdge(dest.x, dest.z).e, a = N[fim.a], b = N[fim.b], alvo = hyp(a.x - dest.x, a.z - dest.z) < hyp(b.x - dest.x, b.z - dest.z) ? fim.a : fim.b, F = R.field(alvo), para = F[e.a] < F[e.b] ? e.a : e.b, de = R.other(e, para), L = R.lane(e, de, 0);
    let i = 0, m = 1e9; L.forEach((q, k) => { const d = hyp(q.x - v.pos.x, q.z - v.pos.z); if (d < m) { m = d; i = k; } }); if (poe) { const q = L[Math.min(i, L.length - 2)], w = L[Math.min(i + 1, L.length - 1)]; v.teleport(q.x, this.chao(q.x, q.z) + 0.1, q.z, Math.atan2(w.x - q.x, w.z - q.z)); }
    const d = new Driver(g.traffic, v); d.mode = modo; d.limit = limite; d.skill = jeito; d.shy = timido; d.join(e, de, 0, Math.min(i + 2, L.length - 1)); d.plan = R.caminho(para, alvo).slice(1); v.ctl.hand = 0; v.o.full = true; v.frail ||= 1.5; return d;
  }
  // Persegue um carro até ele parar: por pancadas, por chegar ao fim ou por o empatares
  async persegue(v, o = {}) { const g = this.g, d = v.driver || v.ai, h0 = v.health, lim = o.limite || d?.limit || 24; this.obj(o.txt || 'Não o deixes fugir'); let quieto = 0; await this.espera(dt => { const D = this.dist(v); g.setRoute(v.pos.x, v.pos.z, true); this.marcaEm(v, 2, 5); if (d) d.limit = D > 150 ? lim * 0.42 : D > 80 ? lim * 0.68 : lim; const k = clamp((v.health - (o.ate ?? h0 * 0.45)) / (h0 - (o.ate ?? h0 * 0.45)), 0, 1); g.hud.race(null, null, null, k, o.nome || 'Fugitivo'); if (D > (o.max || 340)) this.falha(o.perdeu || 'Fugiu-te'); if (d?.finished) { if (o.chegou === 'falha') this.falha(o.perdeu || 'Conseguiu fugir'); return true; } quieto = v.speed < 1.4 && D < 12 ? quieto + dt : 0; return k <= 0 || v.dead || quieto > 2.2 || (v.up?.y < 0.2 && v.speed < 2); }); this.semMarca(); g.hud.race(); if (d) d.mode = 'park'; this.obj(''); }
  // Segue de longe: nem colado nem perdido. Acaba quando o condutor chega, ou ao fim de seg
  async segue(a, o = {}) { const g = this.g, mi = o.min || 14, ma = o.max || 90; let s = 0, l = 0, t = 0; this.obj(o.txt || 'Segue-o sem dares nas vistas'); await this.espera(dt => { const D = this.dist(a); t += dt; g.setRoute((a.pos || a).x, (a.pos || a).z, true); if (o.marca !== false) this.marcaEm(a, 1.6, 4); if (D < mi) { s += dt; l = 0; } else if (D > ma) { l += dt; s = Math.max(0, s - dt); } else { s = Math.max(0, s - dt * 0.6); l = Math.max(0, l - dt); } g.hud.race(null, null, null, clamp(Math.max(s / 5, l / 8), 0, 1), D < mi ? 'Perto de mais' : D > ma ? 'Longe de mais' : 'Desconfiança'); if (s > 5) this.falha(o.viu || 'Ele deu por ti'); if (l > 8) this.falha(o.perdeu || 'Perdeste-o de vista'); return (a.driver || a.ai)?.finished || (o.seg && t > o.seg) || (o.ate && o.ate()); }); this.semMarca(); g.hud.race(); this.obj(''); }
  // ---------- Fotografia, relógio, som ----------
  // Enquadrar e tirar: o alvo tem de estar à frente da câmara e à distância certa
  async foto(a, texto = 'Fotografar', o = {}) { const g = this.g, w = V(); let mal = 0; this.obj(o.txt || 'Aponta a câmara e fotografa'); const id = 'm:foto' + texto; await this.espera(dt => { const q = a.pos || a, D = this.dist(a); if (o.rota !== false) g.setRoute(q.x, q.z, true); this.marcaEm(a, 0.9, 1.6); if (D > (o.max || 26) || D < (o.min || 0)) return false; const y = q.y ?? this.chao(q.x, q.z), H = o.alt ?? 1; let ok = false; for (const h of [H, H * 0.5, Math.min(H, 1.6)]) { w.set(q.x, y + h, q.z).project(g.camera); if (w.z < 1 && Math.abs(w.x) < 0.62 && Math.abs(w.y) < 0.8) { ok = true; break; } } /* basta apanhar o pé, o meio ou o cimo */ if (!ok && (mal += dt || 0) > 5) { mal = -20; g.hud.toast(D > 20 ? 'Vira a câmara para lá' : 'Afasta-te um pouco e vira a câmara para lá'); } return ok && this.n.accao(id, texto, { d: 0.5, tecla: o.tecla || 'E' }); }); this.semMarca(); this.clarao(); g.audio.ui?.(1); this.obj(''); this.n.avisa('foto', this.q.id, texto); }
  clarao() { let e = document.getElementById('clarao'); if (!e) { e = document.createElement('div'); e.id = 'clarao'; e.style.cssText = 'position:fixed;inset:0;background:#fff;pointer-events:none;opacity:0;z-index:40'; document.body.append(e); } e.style.transition = 'none'; e.style.opacity = 0.85; void e.offsetWidth; e.style.transition = 'opacity .45s'; e.style.opacity = 0; const A = this.g.audio; A.burst?.(0.03, 5200, 2400, 0.16, 'highpass'); A.burst?.(0.045, 3600, 1500, 0.12, 'highpass', 0.7, 0.07); }
  relogio(seg, msg) { this.M.timer(seg, msg); }
  semRelogio() { this.M.clock = null; this.g.hud.timer(); }
  // ---------- Cinema ----------
  // Planos: { de: [x,y,z], ate, olha: [x,y,z] | pessoa, olhaAte, seg, fov, fala: [quem, txt], faz() }. E ou J passa à frente
  // Com base (um carro), os pontos contam a partir dele: x para a esquerda, z para a frente; a câmara vai com o carro
  // Quem está à frente da câmara fica fora deste plano: quem passa na rua, e mesmo alguém da história se tapar quem fala. e.corta, até ao plano seguinte
  foraDoPlano(s, a, b, o, fora) {
    const g = this.g, tg = Math.tan((s.fov || g.camera.fov) * Math.PI / 360) * (g.camera.aspect || 1.8), raio = s.olha?.pos ? 0.4 : 1.15;
    for (const e of g.peds.list) {
      if (e.gone || e.corta || e === s.olha || e === s.olhaAte || !e.pos || s.fala && e.nomeM === s.fala[0] || Math.hypot(e.pos.x - o.x, e.pos.z - o.z) < raio) continue; const folga = e.nomeM ? 0.4 : e.sp > 0.3 || e.speed > 0.3 ? 1.5 : 0.7;
      for (const c of [a, b]) { const dx = o.x - c.x, dz = o.z - c.z, D = Math.hypot(dx, dz); if (D < 0.4 || Math.abs(e.pos.y + 1 - c.y) > 2.6) continue; const x = e.pos.x - c.x, z = e.pos.z - c.z, u = (x * dx + z * dz) / D, w = Math.abs(x * dz - z * dx) / D; if (u > -0.35 && (u < (e.nomeM ? 0.95 : 1.7) && w < Math.max(0, u) * tg + 0.4 || u < D - 0.3 && w < folga)) { e.corta = true; fora.push(e); break; } }
    }
  }
  async cena(planos, { base } = {}) {
    await this.lida(4); const g = this.g, n = this.n, ant = n.vista, a = V(), b = V(), o1 = V(), o2 = V(), p = V(), o = V(), le = (d, q) => Array.isArray(q) ? d.set(q[0], q[1], q[2]) : q?.pos ? d.set(q.pos.x, q.pos.y + (q.wheels ? 0.9 : 1.45), q.pos.z) : q ? d.set(q.x, q.y ?? this.chao(q.x, q.z) + 1.4, q.z) : d; const f0 = g.camera.fov; let rumo = base ? Math.atan2(base.fwd.x, base.fwd.z) : 0; const CIMA = V(0, 1, 0), nele = q => q.applyAxisAngle(CIMA, rumo).add(base.rp || base.pos); g.cut = true; this.semMarca(); g.hud.objective(''); let salta = false; const fora = [], voltam = () => { for (const e of fora) e.corta = false; fora.length = 0; };
    try { for (const s of planos) { if (salta) { s.faz?.(); continue; } s.faz?.(); le(a, s.de); le(b, s.ate || s.de); voltam(); if (!base && s.olha) { le(o1, s.olha); this.foraDoPlano(s, a, b, o1, fora); } let t = 0; const G = g.hud.leg, L = s.fala ? g.hud.say(s.fala[0], s.fala[1], s.seg) : null, seg = L ? L.fim - g.time : s.seg || 3; n.vista = (cam, dt) => { const k = suave(clamp(t / seg, 0, 1)); p.lerpVectors(a, b, k); le(o1, s.olha); if (s.olhaAte) { le(o2, s.olhaAte); o.lerpVectors(o1, o2, k); } else o.copy(o1); if (base) { rumo = dampAngle(rumo, Math.atan2(base.fwd.x, base.fwd.z), 5, dt || 0); nele(p); if (Array.isArray(s.olha)) nele(o); } cam.position.copy(p); cam.lookAt(o); const fv = s.fov || f0; if (cam.fov !== fv) { cam.fov = fv; cam.updateProjectionMatrix(); } }; await this.espera(dt => { t += dt; if (t > 0.5 && g.input.pressed('KeyE', 'KeyJ', 'Enter', 'Space')) { if (L) return !G.vira(); salta = true; return true; } return L ? G.L !== L || g.time > L.fim : t >= seg; }); if (L) G.tira(L); } } finally { voltam(); n.vista = ant || null; g.cut = false; if (g.camera.fov !== f0) { g.camera.fov = f0; g.camera.updateProjectionMatrix(); } g.player.cam.t = null; }
  }
  // Escurece, faz a mudança, mostra uma frase no escuro e volta a abrir
  async corta(txt, faz, seg = 1.6) { const g = this.g; await this.lida(4); this.vivo(); if (txt) seg = Math.max(seg, tempo(g, Array.isArray(txt) ? txt.join(' ') : txt, 0.7, 1.8)); g.fade(1); await this.dorme(0.7); await faz?.(); if (txt) { g.hud.banner(txt[0] || txt, Array.isArray(txt) ? txt[1] : ''); await this.dorme(seg); } else await this.dorme(0.35); g.player.cam.t = null; g.fade(0); await this.dorme(0.4); }
  poeJogador(x, z, yaw = 0, y) { const p = this.p; if (p.car) p.exit?.(); if (this.n.dentro) this.n.sai?.({ ja: true }); p.place(x, (y ?? this.chao(x, z)) + 0.05, z, yaw); p.cam.yaw = yaw; p.cam.t = null; }
  hora(h) { this.g.sky.so(h); }
  // Se não estiver dentro do horário [de, a], passa o tempo com o ecrã escuro
  async horario(de, a, txt) { const h = this.g.sky.hour, ok = de < a ? h >= de && h < a : h >= de || h < a; this.g.sky.so(); /* a noite não acaba a meio da missão só porque na cidade amanheceu */ if (!ok) await this.corta(txt || 'Mais tarde', () => this.hora(de + 0.05)); }
  tempo(t) { const S = this.g.sky; if (S.weather !== undefined) { const ant = S.weather; S.so(); S.weather = t; this.noFim(() => { S.weather = ant; }); } }
  // ---------- O que fica ----------
  noticia(titulo, txt) { this.mod.publica(titulo, txt); }
  premio(kz) { this.bonus += kz; }
  // ---------- Fim ----------
  passa(dt) { if (this.p.car) this.ultimoCarro = this.p.car; this.peso?.passo?.(); if (this.comp.length) this.veCompanheiros(dt); for (const m of this.malhas) if (m.parent === this.g.scene && m.flutua) m.rotation.y += dt; }
  limpa() { this.fim = true; for (const f of this.sais.reverse()) try { f(); } catch (e) { this.n.erro('missão ' + this.q.id, e); } this.sais = []; this.largaPeso(); for (const m of [...this.malhas]) this.tiraCoisa(m); for (const k of [...this.comp]) this.companheiro(k.e, false); /* quem ficou dentro de uma sala não se vai embora sozinho */ for (const t of this.M.temp) if (t.ped?.sala) this.some(t.ped); const g = this.g; if (g.cut) g.cut = false; if (this.p.preso && !this.n.falando) this.p.preso = false; g.hud.race(); g.hud.say(); if (g.ritmo !== undefined) g.ritmo = 1; }
}
