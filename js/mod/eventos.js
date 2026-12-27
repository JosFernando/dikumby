// O que está a acontecer na cidade: caça ao kumbu, chuva de kumbu, carrinha furada, malas perdidas, festa, corrida e penáltis na rua, ganhos
// a dobrar, modos especiais e faltas de luz.
// Começa e acaba no mesmo segundo para toda a gente: js/comum.js diz o quê, quando e onde, e cada jogo faz as mesmas contas (onde caem os
// maços, por onde passa a corrida, quem dança na festa). Cada um tem o seu ficheiro em js/acontece; a caça e a festa estão aqui.
// À vista há uma coisa só, uma etiqueta ao pé do dinheiro com o que está a dar e o tempo que falta. O resto está na lista de quem está na
// cidade, que se abre com K ou a tocar na etiqueta. A jogar só não há nada disto.
import * as THREE from 'three';
import { el } from '../nucleo.js';
import { icone } from '../icones.js';
import { GB, col } from '../geo.js';
import { em } from '../gente/moveis.js';
import { acaso, cifra, titulo } from '../comum.js';
import { com } from '../gente/vias.js';
import { TIPOS } from '../gente/oficios.js';
import { POSE } from '../gente/poses.js';
import { dancar } from '../noite/sessao.js';
import { clamp, fmtKz } from '../util.js';
import { TEL } from '../versao.js';
import { NORMAL, dizRegras, junta } from '../regras.js';
import { conta, longe, maco, macos, colunas, tilinta } from '../acontece/macos.js';
import { Chuva } from '../acontece/chuva.js';
import { Corrida } from '../acontece/corrida.js';
import { Carrinha } from '../acontece/carrinha.js';
import { Mala } from '../acontece/mala.js';
import { Penaltis } from '../acontece/penaltis.js';

const $ = s => document.querySelector(s), { hypot, round, floor, min, max, abs, sin, cos, sqrt, atan2 } = Math, VAGA = 120000, AVISO = 60000, FICA = 16000;
const CARA = { cabaz: ['saco', '#ffc93c'], dobro: ['medalha', '#7fe3a0'], festa: ['musica', '#ff8460'], apagao: ['lanterna', '#bdeef4'], chuva: ['paraquedas', '#ffc93c'], corrida: ['carro', '#ffb070'], modo: ['nitro', '#d9b8ff'], carrinha: ['van', '#ffd75e'], mala: ['mochila', '#7fdcea'], bola: ['pontape', '#a5e07a'] }, SIMB = { corrida: 'bandeira', carrinha: 'van', mala: 'alvo', bola: 'bola' }, PESO = { cabaz: 0, festa: 0, corrida: 0, chuva: 0, carrinha: 0, mala: 0, bola: 0, modo: 1, dobro: 1, apagao: 2 };
// Regras de que vale a pena avisar quem está a jogar: as que mudam o que se pode fazer. O resto vê-se
const AVISA = new Set([...Object.keys(NORMAL), 'policia', 'kz', 'fogo', 'texto']), CALA = new Set(['auto', 'leve', 'cabe']);
const grande = t => t[0].toUpperCase() + t.slice(1);
const CSS = `
#evento{position:relative;justify-self:end;display:grid;grid-template-columns:30px 1fr auto;align-items:center;gap:0 9px;width:238px;margin-top:9px;padding:7px 11px 7px 9px;border:0;border-radius:12px;background:rgba(13,34,44,.93);color:var(--salt);font:700 17px/1.12 var(--ui);text-align:left;text-shadow:none;letter-spacing:0;pointer-events:auto;cursor:pointer}#evento[hidden]{display:none}
#evento i{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--c);color:var(--ink)}#evento i .ic{width:19px;height:19px}#evento div{min-width:0}#evento b,#evento small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#evento b{font-weight:800}#evento small{font-size:15px;font-weight:500;color:#bdeef4}
#evento em{display:grid;justify-items:end;gap:3px;font-style:normal;font-variant-numeric:tabular-nums;font-size:18px;font-weight:800}#evento kbd{font:800 12.5px/1.3 var(--ui);background:var(--salt);color:var(--ink);border-radius:3px;padding:0 6px}
@media (max-height:620px),(max-width:1000px){#evento{width:200px;margin-top:6px;font-size:15.5px}}#hud:has(#frases:not([hidden])) #evento{visibility:hidden}
.toque #evento{order:1;width:auto;grid-template-columns:auto auto;gap:0 6px;margin:0;padding:3px 11px 3px 4px;border-radius:99px;background:rgba(14,20,24,.62);box-shadow:inset 0 0 0 1.5px var(--c);font-size:15.5px}.toque #evento::after{content:"";position:absolute;inset:-10px -4px}.toque #evento i{width:23px;height:23px}.toque #evento i .ic{width:15px;height:15px}.toque #evento em{font-size:15.5px}.toque #evento div,.toque #evento kbd{display:none}.toque #evento.novo{grid-template-columns:auto auto auto}.toque #evento.novo div{display:block}.toque #evento small{display:none}.toque #evento.diz{grid-template-columns:auto auto auto}.toque #evento.diz div,.toque #evento.diz small{display:block}.toque #evento.diz b{display:none}.toque #evento.diz small{font-size:15.5px;font-weight:800;color:var(--c)}
.gentes .acontece{grid-column:1/-1;display:grid;gap:9px}.acontece .agora{display:grid;grid-template-columns:52px 1fr auto;align-items:start;gap:4px 14px;padding:13px 15px;border-radius:12px;background:rgba(13,34,44,.88);text-align:left}.acontece .agora>i{grid-row:span 2;display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:var(--c);color:var(--ink)}.acontece .agora>i .ic{width:31px;height:31px}
.acontece strong{display:block;font-size:22px;line-height:1.1;font-weight:800}.acontece .agora>em{font:800 24px/1.1 var(--ui);font-style:normal;font-variant-numeric:tabular-nums;text-align:right}.acontece .agora>em small{display:block;font-size:14px;font-weight:500;opacity:.85}.acontece small.onde{display:block;margin-top:2px;font-size:17px;color:#bdeef4}.acontece .txt{grid-column:2/-1;margin:3px 0 0;font-size:17px;line-height:1.3;max-width:78ch;text-wrap:pretty}.acontece .txt b{color:#ffe0c2}
.acontece nav{grid-column:2/-1;margin-top:7px}.acontece nav:empty{display:none}.acontece .vem{margin:0;padding:0 3px;font-size:16.5px;line-height:1.3;text-align:left;opacity:.92}
.toque .acontece{gap:7px}.toque .acontece .agora{grid-template-columns:38px 1fr auto;gap:2px 11px;padding:9px 12px}.toque .acontece .agora>i{width:38px;height:38px}.toque .acontece .agora>i .ic{width:22px;height:22px}.toque .acontece strong{font-size:18px}.toque .acontece .agora>em{font-size:19px}.toque .acontece small.onde,.toque .acontece .txt,.toque .acontece .vem{font-size:14.5px}.toque .acontece .txt,.toque .acontece nav{grid-column:1/-1}`;

// ---------- Caça ao kumbu ----------
// De dois em dois minutos caem maços à volta do sítio, onde haja chão livre. O que um apanha some para todos: cada um manda aos outros a
// conta do que já foi (um número com um bit por maço) e junta à sua o que os outros dizem
class Caca {
  constructor(M, e, o) { this.M = M; this.g = M.g; this.e = e; this.h = cifra(e.i); this.vaga = -1; this.mask = 0; this.s = o?.s | 0; this.L = []; this.antes = o; this.ult = floor((e.t1 - e.t0 - 30000) / VAGA); }
  get todos() { return this.L.filter(p => p && !(this.mask >> p.k & 1)).length; }
  abre(v) { this.limpa(); this.vaga = v; this.k = 0; this.L = []; this.mask = this.antes?.v === v ? this.antes.m : 0; this.antes = null; }
  // Um por imagem, para não prender o jogo. No mar não cai nada: tira-se à sorte outra vez, sempre a mesma sorte para todos
  cai(k) { const c = this.g.city, e = this.e, h = (this.h + this.vaga * 977) | 0; for (let j = 0; j < 5; j++) { const a = acaso(h, k * 16 + j * 2) * 6.28319, r = 16 + sqrt(acaso(h, k * 16 + j * 2 + 1)) * 118, x = e.x + sin(a) * r, z = e.z + cos(a) * r; if (c.surface(x, z) === 'sea') continue; const p = c.acha(x, z, 0.8, 16, 0.5); if (p && !this.L.some(q => q && hypot(q.x - p.x, q.z - p.z) < 6)) return { ...p, k }; } return null; }
  limpa() { this.m?.removeFromParent(); this.b?.removeFromParent(); this.m?.geometry.dispose(); this.b?.geometry.dispose(); this.m = this.b = null; for (let k = 0; k < 30; k++) this.g.n.marca('kumbu:' + k); }
  refaz() {
    const g = this.g, e = this.e, L = this.L.filter(p => p && !(this.mask >> p.k & 1)); this.limpa(); if (!L.length) return; const a = new GB(); for (const p of L) em(a, p.x - e.x, p.z - e.z, p.k * 1.7, () => maco(a), p.y); const m = this.m = new THREE.Mesh(a.build(), g.M.prop), b = this.b = g.missions.makeMarker('#ffc93c'); m.castShadow = true; m.position.set(e.x, 0, e.z); g.scene.add(m); b.geometry.dispose(); b.geometry = colunas(L.map(p => [p.x - e.x, p.y, p.z - e.z])); b.position.set(e.x, 0, e.z); b.visible = true;
    for (const p of L) g.n.marca('kumbu:' + p.k, { x: p.x, z: p.z, nome: 'Maço de kumbu', cor: '#ffc93c', letra: '•', longe: 170 });
  }
  update() {
    const g = this.g, e = this.e, J = g.player, v = min(floor((g.comum.agora - e.t0) / VAGA), this.ult); if (v < 0) return; if (v !== this.vaga) this.abre(v); if (this.k < e.q) { this.L[this.k] = this.cai(this.k); if (++this.k === e.q) this.sujo = true; return; }
    for (const a of g.rede.amigos.values()) if (a.ev?.[0] === this.M.cod && a.ev[1] === v && (a.ev[2] & ~this.mask)) { this.mask |= a.ev[2]; this.sujo = true; } if (this.sujo) { this.sujo = false; this.refaz(); }
    if (g.n.dentro || J.st === 'rag' || g.dying || g.cut) return; const c = J.car, P = c ? c.pos : J.pos, R = c ? 3.1 : 1.8; for (const p of this.L) if (p && !(this.mask >> p.k & 1) && abs(p.x - P.x) < R && abs(p.z - P.z) < R && hypot(p.x - P.x, p.z - P.z) < R && abs(p.y - P.y) < 2.8) this.apanha(p);
  }
  apanha(p) { const g = this.g; this.mask |= 1 << p.k; this.s++; this.sujo = true; g.n.recebe(this.e.kz, '', true); tilinta(g); g.fx.dust?.({ x: p.x, y: p.y + 0.3, z: p.z }, 2); this.M.manda(); }
  get estado() { return [this.vaga, this.mask, this.s]; }
  get resta() { return this.todos || this.k < this.e.q ? this.e.t1 : this.vaga < this.ult ? this.e.t0 + (this.vaga + 1) * VAGA : 0; }
  // O que diz a segunda linha da etiqueta
  sub(d) { const s = this.s ? macos(this.s) : ''; if (this.k >= this.e.q && !this.todos) return this.resta ? `${s || 'Já foi tudo'} · mais em ${conta(this.resta - this.g.comum.agora)}` : s || 'Já foi tudo apanhado'; return [s, d > 170 ? this.M.fica(d) : `faltam ${this.todos}`].filter(Boolean).join(' · '); }
  get txt() { const e = this.e; return `Há maços de kumbu à volta, com uma luz amarela por cima. Cada um vale ${fmtKz(e.kz)}; quem apanhar mais leva outros ${fmtKz(e.kz * 5)}.`; }
  nota(s) { return macos(s); } get premio() { return this.e.kz * 5; }
  tira() { this.limpa(); }
}

// ---------- Festa de rua ----------
// Um DJ com as colunas na rua e uma roda à volta. Quem lá vai dança à vista de todos; com mais gente da cidade ao pé, rende mais
class Festa {
  constructor(M, e, o) {
    this.M = M; this.g = M.g; this.e = e; this.cedo = true; this.s = o?.s | 0; this.pago = o?.p | 0; const g = this.g, c = g.city, q = c.acha(e.x, e.z, 4.3, 70, 0.5) || c.acha(e.x, e.z, 3, 90, 0.3) || { x: e.x, z: e.z }, d = hypot(e.x - q.x, e.z - q.z), yaw = d > 3 ? atan2(e.x - q.x, e.z - q.z) : acaso(cifra(e.i), 9) * 6.28; this.q = q; q.y = c.ground(q.x, q.z);
    this.c = { id: 5000 + cifra(e.i) % 100000, tipo: 'festarua', T: TIPOS.festarua, x: q.x - sin(yaw) * 3.5, y: q.y, z: q.z - cos(yaw) * 3.5, yaw, s: sin(yaw), c: cos(yaw), lugar: { viva: null }, pes: [], o: null, partido: -1e9, medo: -1e9, ocupada: true }; this.meio = { x: q.x + sin(yaw) * 0.7, z: q.z + cos(yaw) * 0.7 };
    g.n.lugar({ id: 'festa:danca', x: this.meio.x, z: this.meio.z, r: 4.2, tecla: 'G', texto: 'Dançar na roda', quando: () => !g.n.act && !g.player.car && !!this.c.viva && g.comum.agora >= e.t0 && g.comum.agora < e.t1 - 8000, faz: () => this.danca() });
  }
  update() {
    const g = this.g, C = g.n.m.gente?.cenas, c = this.c, P = g.focus, T = g.comum.agora; if (!C || C.gen || g.n.dentro) return; const d = hypot(c.x - P.x, c.z - P.z); if (!c.viva && !c.saindo && d < 80 && (T > this.e.t0 || d > 40 || !g.traffic.visible(c.x, c.y + 0.8, c.z))) C.abre(c); else if (c.viva && !c.m && g.time - c.partido > 25) C.monta(c);
  }
  ao(r = 14) { let k = 0; for (const a of this.g.rede.amigos.values()) if (a.e && hypot(a.pos.x - this.meio.x, a.pos.z - this.meio.z) < r) k++; return k; }
  async danca() {
    const g = this.g, n = g.n, c = this.c, m = this.meio, J = g.player.pos, a = atan2(J.x - m.x, J.z - m.z), L = (c.o || []).map(o => o.e).filter(e => e && !e.gone); if (n.act || !c.viva) return; const outros = this.ao();
    const res = await dancar(g, { x: m.x + sin(a) * 1.15, z: m.z + cos(a) * 1.15, y: this.q.y, cam: c.yaw, arco: 0.24, D: 3.9, genero: c.som?.genero || TIPOS.festarua.sons[c.v], titulo: titulo(this.e), voltas: 8, nivel: n.m.noite?.nivel || 1, onde: [c.x, c.z], publico: { g: L, forca: 0.5, reage: (k, s) => { for (const e of L) if (!e.gone && e.st === 'idle') e.gesto(POSE.aplaude, s || 1.6); } } }); if (!res || res.saiu) return;
    n.m.noite?.fecho(res, '', 0); const v = round(res.nota * 100), kz = res.nota > 0.3 ? round(n.ganho(res.nota * this.e.kz * (1 + 0.25 * min(4, max(outros, this.ao())))) / 50) * 50 : 0; if (kz > this.pago) { n.recebe(kz - this.pago, 'Festa de rua'); this.pago = kz; } if (v > this.s) { this.s = v; this.M.manda(); }
  }
  get estado() { return [0, 0, this.s]; }
  get resta() { return this.e.t1; }
  sub(d) { return d > 40 ? this.M.fica(d) : this.s ? `${this.s} % no tempo` : `Entra na roda e dança`; }
  get txt() { return `Um DJ pôs as colunas na rua. Dança na roda: quanto melhor, mais ganhas, até ${fmtKz(this.e.kz)}. Com mais gente rende mais.`; }
  nota(s) { return `${s} %`; } get premio() { return 1000; }
  tira() { const C = this.g.n.m.gente?.cenas, c = this.c; this.g.n.tira('festa:danca'); if (c.viva && !c.saindo) C?.parte(c); }
}
const JOGO = { cabaz: Caca, festa: Festa, chuva: Chuva, corrida: Corrida, carrinha: Carrinha, mala: Mala, bola: Penaltis };

export default class {
  constructor(g) {
    this.g = g; this.t = 0; this.A = this.J = null; this.cod = 0; this.novoT = 0; const n = g.n; n.estilo('eventos', CSS);
    const p = this.p = el('button'), d = el('div'); p.id = 'evento'; p.type = 'button'; p.hidden = true; d.append(this.nome = el('b'), this.sub = el('small')); const r = el('em'); r.append(this.tempo = el('span'), this.kbd = el('kbd')); p.append(this.ic = el('i'), d, r); p.onclick = () => { if (g.state === 'play') n.m.presentes?.abre(); }; const q = $('#presentes'); if (q) q.before(p); else $('#right').append(p);
    n.recebeDe('ev', (a, x) => { a.ev = Array.isArray(x) && x.length > 3 && x.every(v => typeof v === 'number') ? [x[0], x[1], x[2] | 0, clamp(round(x[3]), 0, 9999)] : null; });
    n.dica({ id: 'eventos', grupo: 'Amigos', titulo: 'O que está a acontecer', txt: 'Há sempre qualquer coisa a acontecer na cidade. <b>K</b> mostra o que é e leva-te lá.', toque: 'Há sempre qualquer coisa a acontecer na cidade. Toca na etiqueta, ao pé do dinheiro.', quando: () => !!this.A && g.comum.agora > this.A.t0 + 20000 && g.time - (g.rede.chegou || 0) > 60 });
  }
  guarda() { const e = this.A, J = this.J; return e && J && (J.s || J.mask) ? { i: e.i, v: J.vaga | 0, m: J.mask | 0, s: J.s, p: J.pago | 0 } : null; }
  carrega(o) { this.meu = o && typeof o.i === 'string' ? o : null; }

  // ---------- Qual é o acontecimento que conta ----------
  // Um de cada vez: primeiro aqueles em que se participa. Um minuto antes já se anuncia
  escolhe() { const C = this.g.comum, T = C.agora, L = C.programa.filter(e => e.t1 > T); return L.filter(e => e.t0 <= T).sort((a, b) => PESO[a.k] - PESO[b.k] || a.t0 - b.t0)[0] || L.find(e => e.t0 > T && e.t0 - T < AVISO) || null; }
  onde(e) { return this.J?.q || (e.x === null ? null : e); }
  dist(e = this.A) { const o = e && this.onde(e), F = this.g.focus; return o ? hypot(o.x - F.x, o.z - F.z) : 0; }
  // O nome do sítio; o que anda (a carrinha) diz por onde vai agora
  lugar(e) { const o = e.i === this.A?.i && this.J?.movel && this.J.q || e; return o.x === null ? '' : grande(com('em', this.g.rede.lugar(o.x, o.z))); }
  fica(d) { return [this.lugar(this.A), d > 40 && longe(d)].filter(Boolean).join(' · '); }
  troca(e) {
    const g = this.g, n = g.n; if (this.A) this.fecha(); this.A = e; this.cod = e ? cifra(e.i) % 1e6 : 0; this.comecou = false; if (!e) return; const K = JOGO[e.k]; if (K) { this.J = new K(this, e, this.meu?.i === e.i ? this.meu : null); if (this.J.s) this.manda(); }
    const [ic, c] = CARA[e.k]; this.ic.innerHTML = icone(ic); this.p.style.setProperty('--c', c); this.nome.textContent = titulo(e); this.p.setAttribute('aria-label', `${titulo(e)}. Ver o que se passa`); this.marcaJ(); this.chama();
  }
  // O sítio no mapa: a corrida só sabe onde é a partida depois de marcar as ruas
  marcaJ() { const e = this.A, o = e && this.onde(e); if (o && e.k !== 'apagao') this.g.n.marca('evento', { x: o.x, z: o.z, nome: titulo(e), cor: CARA[e.k][1], letra: e.k === 'festa' ? '♪' : 'K', simb: SIMB[e.k], longe: 4000 }); }
  // Carros emprestados que ficaram para trás: vão-se embora quando ninguém está a olhar
  sobra(v) { (this.velhos ||= []).push(v); }
  arruma() { const g = this.g, F = g.focus; if (this.velhos?.length) this.velhos = this.velhos.filter(v => { if (v.removed) return false; const P = v.pos, d = hypot(P.x - F.x, P.z - F.z); if (v.driver === 'player' || g.player.car === v || d < 35 || (d < 130 && g.traffic.visible(P.x, P.y + 0.8, P.z))) return true; v.remove(); return false; }); }
  // No telemóvel a etiqueta mostra o nome uns segundos e depois encolhe
  chama() { this.novoT = this.g.time + 7; this.g.audio.ui?.(1); }
  // Acabou (ou mudou): quem participou fica a saber como ficou, dois segundos depois, para chegar a conta dos outros
  fecha() {
    const g = this.g, e = this.A, J = this.J, cod = this.cod; this.A = this.J = null; g.n.tira('evento'); J?.tira(); if (!J?.s) { g.n.poe('ev', null); return; } const s = J.s; if (e.k === 'mala' || (s > 2 && (e.k === 'cabaz' || e.k === 'chuva' || e.k === 'carrinha'))) g.n.m.gente?.reac.foi('kumbu');
    g.n.daqui(2.2, () => { const L = this.quadro(cod), k = 1 + L.filter(p => p.s > s).length, ha = L.length + 1, um = k === 1 && ha > 1; if (um) g.n.recebe(J.premio, 'Primeiro lugar'); if (g.state === 'play' && !g.cut) g.hud.banner(titulo(e), ha < 2 ? J.nota(s) : um ? `1.º lugar em ${ha} · ${J.nota(s)}` : `${k}.º lugar em ${ha} · Ganhou ${L[0].nome}, com ${J.nota(L[0].s)}`, 'bom'); });
    g.n.daqui(FICA / 1000, () => { if (!this.J?.s) g.n.poe('ev', null); });
  }
  larga() { const J = this.J; if (this.A) { this.meu = this.guarda(); this.A = this.J = null; this.cod = 0; J?.tira(); this.g.n.tira('evento'); this.g.n.poe('ev', null); } this.p.hidden = true; }
  manda() { const J = this.J; if (J) this.g.n.poe('ev', [this.cod, ...J.estado]); }
  // Os outros que estão nisto, com o que já fizeram
  quadro(cod = this.cod) { const L = []; for (const a of this.g.rede.amigos.values()) if (a.ev?.[0] === cod && a.ev[3] > 0) L.push({ nome: a.nome, s: a.ev[3] }); return L.sort((a, b) => b.s - a.s); }

  update(dt) {
    const g = this.g, C = g.comum; if (!C.on) { this.rk = this.ra = undefined; if (this.A || !this.p.hidden) this.larga(); return; } const J = this.J; if (J && (C.agora >= this.A.t0 || J.cedo)) J.update(dt);
    if ((this.t -= dt) > 0) return; this.t = 0.25; const e = this.escolhe(); if (e?.i !== this.A?.i) this.troca(e); this.pinta(); this.arruma(); this.avisaRegras();
  }
  // Uma linha quando as regras mudam (ou à chegada, se já houver alguma), e nunca a meio de uma cena ou de uma missão
  avisaRegras() {
    const g = this.g, R = g.comum.fixas, K = Object.keys(R).filter(k => AVISA.has(k)).sort(), t = K.map(k => k + R[k]).join(); if (t === this.rk) return; const a = this.ra; if (a === undefined ? g.time - (g.rede.chegou || 0) < 9 : false) return; if (g.state !== 'play' || g.cut || g.missions.run || g.n.falando || g.dying) return;
    this.rk = t; this.ra = Object.fromEntries(K.map(k => [k, R[k]])); const novas = K.filter(k => a?.[k] !== R[k]), D = dizRegras(Object.fromEntries(novas.map(k => [k, R[k]]))).slice(0, 4); if (D.length) g.hud.toast(`${a === undefined ? 'Regras de agora' : D.length > 1 ? 'Regras novas' : 'Regra nova'}: ${junta(D)}`); else if (a && !K.length && Object.keys(a).length) g.hud.toast('As regras voltaram ao normal');
  }
  // Todas as que estão postas, para a lista (K)
  regras() { const R = this.g.comum.fixas, D = dizRegras(Object.fromEntries(Object.keys(R).filter(k => !CALA.has(k)).map(k => [k, R[k]]))); return D.length ? `Regras de agora: ${junta(D)}.` : ''; }
  pinta() {
    const e = this.A, p = this.p, g = this.g; if (p.hidden === !!e) p.hidden = !e; if (!e) return; const T = g.comum.agora, ja = T >= e.t0, d = this.dist(); if (ja && !this.comecou) { this.comecou = true; if (T - e.t0 < 5000) this.chama(); }
    const v = g.time < this.novoT, u = TEL && ja && !v ? this.J?.curto || '' : '', t = conta((ja ? this.J?.resta || e.t1 : e.t0) - T), s = u || !ja ? u || 'Está quase a começar' : this.J ? this.J.sub(d) : e.k === 'dobro' ? 'Missões e biscates' : e.k === 'modo' ? grande(dizRegras(e.R).join(' · ')) : this.fica(d); if (this.tempo.textContent !== t) this.tempo.textContent = t; if (this.sub.textContent !== s) this.sub.textContent = s; if (p.classList.contains('diz') !== !!u) p.classList.toggle('diz', !!u); if (p.classList.contains('novo') !== v) p.classList.toggle('novo', v); if (!TEL) { const k = g.input.cm?.diz?.('KeyK') || 'K'; if (this.kbd.textContent !== k) this.kbd.textContent = k; }
  }

  // ---------- No cimo da lista de quem está na cidade ----------
  texto(e) { return (this.J && e.i === this.A?.i ? this.J.txt : e.k === 'dobro' ? `Até acabar, missões, biscates, corridas e danças rendem ${e.kz === 2 ? 'o dobro' : `${String(e.kz).replace('.', ',')} vezes mais`}.` : e.k === 'apagao' ? 'A rua fica às escuras até a luz voltar.' : e.k === 'modo' ? `Até acabar, para todos: ${junta(dizRegras(e.R))}.` : e.k === 'chuva' ? 'Cai dinheiro do céu, de paraquedas. É só andar na rua e apanhar.' : e.k === 'corrida' ? 'Uma volta às ruas, contra o relógio e contra quem lá estiver.' : e.k === 'festa' ? 'Um DJ na rua e uma roda para dançar.' : e.k === 'carrinha' ? 'Uma carrinha de valores com a porta aberta, a perder maços pelo caminho.' : e.k === 'mala' ? 'Malas de kumbu escondidas à volta. O telefone apita ao pé delas.' : e.k === 'bola' ? 'Uma baliza na rua e cinco chutos para cada um.' : 'Maços de kumbu na rua, para quem chegar primeiro.').replace(/ Kz/g, '\u00a0Kz'); }
  quais() { const C = this.g.comum, T = C.agora; return C.programa.filter(e => e.t1 > T).slice(0, 3).map(e => e.i + (e.t0 <= T ? 1 : 0)).join(); }
  cartao(h) { this.h = h; if (!this.g.comum.on) { this.C = null; return null; } const c = this.C = el('div', 'acontece'); this.monta(); return c; }
  monta() {
    const g = this.g, C = g.comum, T = C.agora, c = this.C, L = C.programa.filter(e => e.t1 > T), V = L.filter(e => e.t0 <= T).sort((a, b) => PESO[a.k] - PESO[b.k]).slice(0, 2), S = L.filter(e => e.t0 > T).slice(0, 2); this.k = this.quais(); c.textContent = ''; this.vivosEl = [];
    for (const e of V) {
      const b = el('div', 'agora'), i = el('i'), t = el('div'), [ic, cor] = CARA[e.k], tempo = el('em'), s = el('span'), onde = el('small', 'onde'), txt = el('p', 'txt'), nav = el('nav'), o = e.i === this.A?.i ? this.onde(e) : e.x === null ? null : e; b.style.setProperty('--c', cor); i.innerHTML = icone(ic); t.append(el('strong', '', titulo(e)), onde); tempo.append(s, el('small', '', 'para acabar')); b.append(i, t, tempo, txt, nav);
      if (o && e.k !== 'apagao') { const bt = (t, f, k = '') => { const b = el('button', k, t); b.type = 'button'; b.onclick = f; nav.append(b); }; bt('Ir já para lá', () => { const p = (e.i === this.A?.i && this.J?.chega) || o; g.n.fechaTudo(); g.resume(); g.rede.salta(p.x, p.z, g.rede.lugar(p.x, p.z)); }, 'go'); bt('Marcar no mapa', () => { g.n.fechaTudo(); g.resume(); g.userGoal(o.x, o.z); }); } c.append(b); this.vivosEl.push({ e, s, onde, txt });
    }
    this.vem = el('p', 'vem'); if (S.length) c.append(this.vem); this.reg = el('p', 'vem'); c.append(this.reg); this.S = S; this.poe();
  }
  poe() {
    const g = this.g, T = g.comum.agora, muda = (e, t) => { if (e.textContent !== t) e.textContent = t; }; for (const { e, s, onde, txt } of this.vivosEl) { muda(s, conta(e.t1 - T)); const d = this.dist(e), eu = e.i === this.A?.i && this.J?.s, Q = e.i === this.A?.i && this.J ? [...this.quadro(), ...(eu ? [{ nome: 'tu', s: eu }] : [])].sort((a, b) => b.s - a.s).slice(0, 4) : []; muda(onde, e.x === null ? 'Em toda a cidade' : `${this.lugar(e)}${d > 40 ? ` · a ${longe(d)}` : ' · aqui ao pé'}`); const t = this.texto(e) + (Q.length ? `\n${Q.map((p, i) => `${i + 1}.º ${p.nome}, ${this.J.nota(p.s)}`).join(' · ')}` : ''); if (txt.t !== t) { txt.t = t; const [a, b] = t.split('\n'); txt.textContent = a; if (b) txt.append(el('br'), el('b', '', b)); } }
    const r = this.regras(); muda(this.reg, r); if (this.reg.hidden !== !r) this.reg.hidden = !r;
    if (this.S.length) muda(this.vem, 'A seguir: ' + this.S.map(e => { const m = max(1, round((e.t0 - T) / 60000)); return `${titulo(e)}${e.x === null ? '' : ` ${com('em', g.rede.lugar(e.x, e.z))}`}, daqui a ${m} ${m === 1 ? 'minuto' : 'minutos'}`; }).join('. Depois: ') + '.');
  }
  actualiza() { if (!this.C?.isConnected) return; if (this.quais() !== this.k) this.monta(); else this.poe(); }
}
