// O que se tira a quem tem muito, ou se recebe dessa gente: relógios, fios, pastas, joias. Ficam contigo até os usares, venderes ao
// Kota Fardo ou os devolveres a quem são. A pasta que alguém te confia para entregar também anda aqui, com o sítio marcado no mapa.
import * as THREE from 'three';
import { escreve, le } from '../perfil/aspecto.js';
import { RICO } from '../ricos/gente.js';
import { gesto } from '../gente/gestos.js';
import { com } from '../gente/vias.js';
import { el } from '../nucleo.js';
import { clamp, fmtKz } from '../util.js';
const { hypot, round, max, min, random, floor } = Math, cem = v => max(100, round(v / 100) * 100), V = (x, y, z) => new THREE.Vector3(x, y, z), MAX = 24;
// usa: [campo do aspecto, valor], quando se pode trazer no corpo
export const TIPOS = {
  relogio: { t: 'Relógio de ouro', mao: 'relogio', v: [3000, 6000], usa: ['pulso', 1] },
  fio: { t: 'Fio de ouro', mao: 'fio', v: [2000, 4200], usa: ['colar', 3] },
  oculos: { t: 'Óculos de sol dos caros', mao: 'oculos', v: [900, 1900], usa: ['oculos', 3] },
  anel: { t: 'Anel com pedra', mao: 'anel', v: [2600, 5200] },
  fone: { t: 'Telefone topo de gama', mao: 'telefone', v: [1200, 2400] },
  pasta: { t: 'Pasta de pele', mao: 'pasta', v: [2200, 4800] },
  estojo: { t: 'Estojo de joias', mao: 'estojo', v: [3500, 7500] },
};
export const deQuem = (nome, f = 'de') => /^Dona/.test(nome) ? `${f === 'de' ? 'da' : 'à'} ${nome}` : /^(Kota|Mano|Engenheiro)/.test(nome) ? `${f === 'de' ? 'do' : 'ao'} ${nome}` : `${f === 'de' ? 'de' : 'a'} ${nome}`;

export default class Bens {
  constructor(g) {
    this.g = g; this.L = []; this.t = 0; this.r = null; this.dc = 0; this.rd = null; const n = g.n;
    n.app({ id: 'bens', nome: 'Bens', cor: '#b8862a', letra: 'B', ordem: 13, quando: () => this.L.length > 0, conta: () => (this.L.some(q => q.leva) ? 1 : 0), abre: (c, h) => this.pagina(c, h) });
    n.dica({ id: 'bens', grupo: 'Rua', titulo: 'Bens', txt: 'No telemóvel, em <b>Bens</b>, usas o que é teu ou vês quem é o dono. O <b>Kota Fardo</b> compra tudo.' });
  }
  // ---------- Entrar e sair ----------
  novo(k, de, o = {}) { const T = TIPOS[k]; if (!T) return null; const [a, b] = T.v; return { k, v: cem(a + random() * (b - a)), de, d: this.dia, ...o }; }
  poe(q) { if (!q) return null; if (this.L.length >= MAX) { const i = this.L.findIndex(x => !x.leva && !x.uso); if (i >= 0) this.L.splice(i, 1); } this.L.push(q); this.g.n.ensina?.('bens'); return q; }
  tira(q) { const i = this.L.indexOf(q); if (i < 0) return false; if (q.uso) this.usa(q, false); this.L.splice(i, 1); if (q.leva) this.marca(); return true; }
  // O dia do calendário, igual para todos quando se joga online
  get hoje() { const g = this.g, C = g.comum; return C?.on ? C.dias : g.n.m.perfil?.dia ?? 0; }
  // Os dias que esta pessoa jogou: é por eles que se contam prazos e memórias. Entrar ou sair da cidade online muda o calendário, mas não estes
  get dia() { const h = this.hoje, k = this.rd === null ? 0 : h - this.rd; this.rd = h; if (k > 0 && k < 20) this.dc += min(k, 3); return this.dc; }
  // Roubado a esta pessoa e ainda por devolver
  de(id) { return this.L.filter(q => q.de === id && !q.dado && !q.leva); }
  conta(L = this.L) { return L.reduce((a, q) => a + q.v, 0); }
  // Traz no corpo alguma coisa desta pessoa?
  mostra(id) { return this.L.some(q => q.uso && q.de === id && !q.dado); }
  oferta(q) { return q.falso ? 150 : cem(q.v * 0.55); }
  // Tudo menos o que falta entregar
  get livres() { return this.L.filter(q => !q.leva); }
  total(L) { return L.reduce((a, q) => a + this.oferta(q), 0); }
  // Quando se vende uma coisa confiada, quem a confiou fica a saber
  vende(L) { let kz = 0, falsos = 0; for (const q of [...L]) { kz += this.oferta(q); if (q.falso) falsos++; if (q.leva) this.traiu(q); this.tira(q); } return { kz, falsos }; }
  traiu(q) { this.g.n.m.ricos?.traiu(q.de, q.v); }

  // ---------- Usar no corpo ----------
  usa(q, on = !q.uso) {
    const g = this.g, U = TIPOS[q.k].usa, P = g.n.m.perfil; if (!U || !P) return; const [k, v] = U, a = { ...(le(P.av) || P.aspecto()) }; if (on) { for (const o of this.L) if (o !== q && o.uso && TIPOS[o.k].usa?.[0] === k) { q.antes = o.antes; o.uso = false; delete o.antes; } q.antes ??= a[k]; q.uso = true; a[k] = v; } else { q.uso = false; if (a[k] === v) a[k] = q.antes || 0; delete q.antes; } const t = escreve(a); if (t !== P.av) P.visto(t);
  }

  // ---------- No telemóvel ----------
  pagina(c, h) {
    const g = this.g, F = g.n.m.telemovel, D = {}; c.append(el('p', '', 'O que trazes contigo. O Kota Fardo, ao pé do porto, compra tudo sem fazer perguntas.')); for (const q of this.L) (D[q.leva ? 'leva' : q.dado ? 'meu' : 'outros'] ||= []).push(q);
    const refaz = () => { c.textContent = ''; this.pagina(c, h); }, linha = q => { const T = TIPOS[q.k], n = RICO[q.de]?.nome; if (q.leva) return c.append(F.linha({ t: `${T.t} por entregar`, d: `Leva-a ${com('a', q.leva.nome)}. Pagam-te ${fmtKz(q.leva.kz)}. Toca para marcar no mapa`, v: '' }, () => F.leva(q.leva, 'Entrega'))); c.append(F.linha({ t: T.t, d: [q.dado ? n ? `Prenda ${deQuem(n)}` : 'É teu' : n ? `É ${deQuem(n)}` : '', T.usa ? q.uso ? 'Trazes posto. Toca para tirar' : 'Toca para usar' : ''].filter(Boolean).join('. '), v: fmtKz(q.v) }, T.usa ? () => { this.usa(q); g.save?.(); refaz(); } : null)); };
    for (const [k, t] of [['leva', 'Para entregar'], ['meu', 'Teus'], ['outros', 'Têm dono']]) if (D[k]) { c.append(el('h3', '', t)); D[k].forEach(linha); }
  }

  // ---------- Uma pasta por entregar ----------
  get entrega() { return this.L.find(q => q.leva); }
  marca() { const q = this.entrega, n = this.g.n; n.marca('bens:leva', q && { x: q.leva.x, z: q.leva.z, nome: 'Entregar a pasta', letra: '!', cor: '#b8862a', longe: 4000 }); }
  update(dt) {
    const g = this.g, n = g.n; if (g.state !== 'play') return; const q = this.entrega; if ((this.t -= dt) < 0) { this.t = 0.5; if (!q) { if (this.r) this.some(); return; } if (!g.marcas.has('bens:leva')) this.marca(); const D = q.leva, F = g.focus, d = hypot(D.x - F.x, D.z - F.z); if (this.dia > q.d + 1) { this.traiu(q); delete q.leva; this.marca(); g.hud.toast('Não entregaste a pasta a tempo. O dono não gostou.', 'alerta'); return; } if (!this.r && d < 90 && !n.dentro && !g.missions.run) this.poeQuem(D); else if (this.r && (this.r.gone || d > 120)) this.some(); }
    const r = this.r; if (!q || !r || r.gone || g.missions.run || !n.livre({ sala: false })) return; if (hypot(r.pos.x - g.player.pos.x, r.pos.z - g.player.pos.z) < 2.5 && n.accao('bens:leva', 'Entregar a pasta', { d: 0.2 })) this.entregou(q, r);
  }
  poeQuem(D) { const g = this.g, e = this.r = g.peds.spawn({ pos: V(D.x, g.city.ground(D.x, D.z), D.z), look: 'func1', set: { keep: true, friend: true, st: 'idle', yaw: D.yaw || 0, wt: 1e9, variante: 1 } }); if (e) { e.yaw = D.yaw || 0; e.nomeM = 'Quem recebe a pasta'; e.intocavel = true; } }
  some() { const e = this.r; this.r = null; if (e && !e.gone) this.g.peds.remove(e); }
  entregou(q, r) {
    const g = this.g, n = g.n, kz = n.ganho(q.leva.kz); gesto(g, 'da', { seg: 1, alvo: r }); delete q.leva; this.L.splice(this.L.indexOf(q), 1); this.marca(); if (g.goalM && !g.missions.run) g.setRoute(); r.mao = 'pasta'; g.vida?.fala?.diz(r, ['Chegou fechada. Assim dá gosto.', 'Obrigado. Diz que está tudo em ordem.'][floor(random() * 2)], 3);
    n.recebe(kz, 'Pasta entregue'); g.audio.success?.(); g.stats.pastas = (g.stats.pastas || 0) + 1; n.m.fama?.muda({ r: 3 }); n.m.ricos?.confia(q.de); this.r = null; n.daqui(6, () => { if (!r.gone) { r.friend = r.intocavel = r.keep = false; g.peds.volta?.(r); } }); g.save?.();
  }

  // ---------- Guardar ----------
  guarda() { return this.L.length || Object.keys(this.g.n.m.ricos?.S || {}).length ? { n: this.dia, L: this.L.map(q => ({ k: q.k, v: q.v, de: q.de, d: q.d, ...(q.falso && { f: 1 }), ...(q.dado && { o: 1 }), ...(q.uso && { u: 1, a: q.antes || 0 }), ...(q.leva && { e: [round(q.leva.x * 10) / 10, round(q.leva.z * 10) / 10, q.leva.kz, q.leva.nome] }) })) } : undefined; }
  carrega(o) {
    this.some(); this.L = []; const N = (v, a, b, d = 0) => (Number.isFinite(v) ? clamp(v, a, b) : d); this.dc = floor(N(o?.n, 0, 1e6)); this.rd = null; if (Array.isArray(o?.L)) for (const q of o.L.slice(0, MAX)) { if (!q || !Object.hasOwn(TIPOS, q.k)) continue; const x = { k: q.k, v: round(N(q.v, 0, TIPOS[q.k].v[1], 0)), de: Object.hasOwn(RICO, q.de) ? q.de : '', d: min(this.dc, floor(N(q.d, 0, 1e6))) }; if (q.f) x.falso = true; if (q.o) x.dado = true; if (q.u && TIPOS[q.k].usa) { x.uso = true; x.antes = floor(N(q.a, 0, 9)); } if (Array.isArray(q.e) && Number.isFinite(q.e[0]) && Number.isFinite(q.e[1])) x.leva = { x: N(q.e[0], -3000, 3000), z: N(q.e[1], -3000, 3000), kz: round(N(q.e[2], 0, 8000)), nome: String(q.e[3] || 'à morada').slice(0, 60) }; this.L.push(x); } this.marca();
  }
}
