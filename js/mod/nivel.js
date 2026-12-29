// Níveis e kumbu à vista. O nível sai do que já se fez: missões, trabalho, família, passeios e conquistas. Nada disto se guarda duas
// vezes: conta-se pelos números que o jogo já tem, e por isso quem joga há mais tempo aparece logo no nível que merece.
// Cada nível novo paga uma prenda e faz render mais 1 % no trabalho, nas missões e nos eventos (até 30 %).
import { el } from '../nucleo.js';
import { clamp, fmtKz } from '../util.js';
import { TEL } from '../versao.js';
import { tela } from '../tela.js';
import * as THREE from 'three';

const { min, max, floor, sqrt, round, hypot, sin, cos } = Math, $ = s => document.querySelector(s), t1 = new THREE.Vector3();
export const MAX = 30, pontosPara = L => 50 * L * (L - 1), nivelDe = x => clamp(floor((1 + sqrt(1 + max(0, x) * 0.08)) / 2 + 1e-9), 1, MAX);
const premio = L => min(5000, 100 * L), soma = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0), km = m => floor((m || 0) / 1000);
// Quanto vale cada coisa. O que é mau (assaltos, pancada) conta pouco e só até certo ponto
const CONTAS = [
  ['Missões', ({ g, S, H }) => { let v = (g.missions?.done | 0) * 400 + soma(S.bisc) * 40; for (const k in H?.feitas || {}) v += k === 'golpe' || k === 'fuga' || k === 'casamento' || k === 'aurora' ? 500 : 150; return v; }],
  ['Trabalho', ({ S }) => 30 * ((S.taxi | 0) + (S.kupapata | 0) + (S.carretos | 0) + (S.sessoes | 0)) + 20 * ((S.boleias | 0) + (S.lavou | 0) + (S.recados | 0) + (S.marmitas | 0)) + 40 * (S.favores | 0) + 25 * (S.campanha | 0) + 40 * (S.turnos | 0) + 15 * (S.lotou | 0) + 12 * ((S.engraxou | 0) + (S.pilao | 0)) + 6 * (S.peixes | 0)],
  ['Família', ({ S, F }) => 100 * min(3, S.namoros | 0) + 500 * min(1, S.pedidos | 0) + 800 * min(1, S.casamentos | 0) + 400 * min(1, S.lares | 0) + 600 * min(4, S.filhos | 0) + 40 * min(50, S.encontros | 0) + 10 * min(200, S.cozinhou | 0) + 20 * min(50, S.pais | 0) + 300 * min(4, S.casas | 0) + 15 * min(100, F?.dias | 0)],
  ['Passeios', ({ g, S, c }) => 10 * km(c?.pe) + 3 * km(c?.roda) + 5 * km(c?.barco) + 15 * (c?.bairros?.length | 0) + 10 * (c?.salas?.length | 0) + 8 * (c?.carros?.length | 0) + 30 * (g.missions?.found?.size | 0) + 30 * min(100, c?.dias | 0) + 8 * min(100, S.viagens | 0)],
  ['Desafios', ({ S, P }) => 60 * (S.corridas | 0) + 50 * (S.desafios | 0) + 5 * (S.golos | 0) + 60 * Object.keys(P?.feitos || {}).length + 25 * min(40, S.escapes | 0) + 5 * min(40, S.assaltos | 0) + 4 * min(50, P?.c?.ko | 0)],
];
const CSS = `
#kumbu{display:flex;align-items:center;justify-content:flex-end;gap:9px}#nivel{--k:0;position:relative;flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font:800 18px/1 var(--ui);font-variant-numeric:tabular-nums;color:#fff6de;text-shadow:none;background:radial-gradient(closest-side,#12303c 76%,transparent 79%),conic-gradient(#ffc93c calc(var(--k)*1turn),rgba(14,20,24,.62) 0)}#nivel.tres{font-size:15px}
#nivel.sobe{animation:nivel 1.5s ease-out}@keyframes nivel{0%{transform:scale(1);box-shadow:0 0 0 0 rgba(255,201,60,.95)}30%{transform:scale(1.4)}100%{transform:scale(1);box-shadow:0 0 0 26px rgba(255,201,60,0)}}
.toque #kumbu{order:2;gap:6px;position:relative;pointer-events:auto}.toque #kumbu::after{content:"";position:absolute;inset:-9px -4px}.toque #nivel{width:25px;height:25px;font-size:13px}.toque #nivel.tres{font-size:11px}
#nomes p i{order:-1;font:800 13px/1.35 var(--ui);min-width:19px;padding:0 4px;margin-right:6px;border-radius:99px;background:#ffc93c;color:#1c1410;text-align:center}#nomes p i:empty{display:none}#nomes p small{position:absolute;left:50%;bottom:calc(100% + 2px);transform:translateX(-50%);font:700 14px/1 var(--ui);padding:3px 7px 4px;border-radius:9px;background:rgba(14,20,24,.66);color:#ffe9b0;font-variant-numeric:tabular-nums}#nomes p small:empty{display:none}
#nomes p.bolso{box-shadow:none;padding:3px 9px 4px;border-radius:10px;font-size:16px;font-weight:700;color:#ffe9b0;background:rgba(14,20,24,.6);font-variant-numeric:tabular-nums}#nomes p.bolso::before,#nomes p.bolso::after{display:none}
.toque #nomes p i{font-size:10.5px;min-width:15px;margin-right:4px;padding:0 3px}.toque #nomes p small{font-size:11.5px}.toque #nomes p.bolso{font-size:12.5px}
#presentes li>i.niv{grid-area:1/1;place-self:end;margin:0 -4px -2px 0;z-index:1;font:800 11px/1.3 var(--ui);min-width:15px;padding:0 3px;border-radius:99px;background:#ffc93c;color:#1c1410;text-align:center;font-variant-numeric:tabular-nums}#presentes li>.rosto{grid-area:1/1}#presentes li>span{grid-area:1/2}#presentes li>em{grid-area:1/3}#presentes li>i.niv:empty{display:none}
.gentes .pessoa strong i.niv{background:#ffc93c}.gentes .pessoa small.kz{display:flex;gap:8px;color:inherit}.gentes .pessoa small.kz u{color:#ffe08a}
.pf-nivel{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:4px 14px;margin:14px 0 2px;padding:11px 14px;border-radius:12px;background:rgba(247,241,227,.09)}.pf-nivel>b{grid-row:1/3;font:800 34px/1 var(--ui);min-width:58px;height:58px;display:grid;place-items:center;border-radius:50%;background:#ffc93c;color:#1c1410}.pf-nivel strong{font-size:19px;line-height:1.15}.pf-nivel small{font-size:15.5px;line-height:1.25;opacity:.9}.pf-nivel>i{grid-column:1/-1;height:8px;margin-top:5px;border-radius:9px;background:rgba(247,241,227,.18);overflow:hidden}.pf-nivel>i b{display:block;height:100%;border-radius:9px;background:#ffc93c}
@media (max-height:620px),(max-width:1000px){body:not(.toque) #nivel{width:29px;height:29px;font-size:15px}}
@media (prefers-reduced-motion:reduce){#nivel.sobe{animation:none}}`;

export default class Nivel {
  constructor(g) {
    this.g = g; this.n = 1; this.x = 0; this.visto = 0; this.t = 0; this.tb = 0; const n = g.n, m = $('#money'); n.estilo('nivel', CSS);
    if (m) { const w = el('div'), r = this.r = el('span'); w.id = 'kumbu'; r.id = 'nivel'; r.setAttribute('role', 'img'); m.replaceWith(w); w.append(r, m); if (TEL) { w.setAttribute('role', 'button'); w.setAttribute('aria-label', 'O teu nível e o teu kumbu'); w.onclick = () => { if (g.state === 'play' && !g.cut && !g.menuOpen && !g.dying) n.m.perfil?.abre?.(); }; } }
    const N = $('#nomes'); if (N) { this.B = el('p', 'bolso'); this.B.hidden = true; N.append(this.B); }
    n.ouve('comeca', () => { this.t = 0; this.conta(); if (!this.visto) { this.visto = this.n; /* quem já jogava antes de haver níveis: diz-se uma vez onde ficou, sem prendas atrasadas */ if (this.n > 1) n.daqui(40, () => g.avisos?.poe({ k: 'feito', t: `Já estás no nível ${this.n}`, txt: 'O que já fizeste conta para o nível' })); } this.pinta(); });
  }
  guarda() { return { n: max(1, this.visto) }; }
  carrega(o) { this.visto = Number.isFinite(o?.n) ? clamp(o.n | 0, 1, MAX) : 0; this.n = 1; this.x = 0; this.Q = null; }
  // ---------- As contas ----------
  partes() { const g = this.g, m = g.n.m, o = { g, S: g.stats || {}, H: m.missoes, P: m.perfil, c: m.perfil?.c, F: m.familia?.s }; return CONTAS.map(([nome, f]) => { let v = 0; try { v = round(f(o)) || 0; } catch { /* um contador que ainda não existe */ } return [nome, v]; }); }
  conta() { this.x = this.partes().reduce((a, p) => a + p[1], 0); this.n = nivelDe(this.x); }
  get k() { const a = pontosPara(this.n), b = pontosPara(this.n + 1); return this.n >= MAX ? 1 : clamp((this.x - a) / (b - a), 0, 1); }
  get falta() { return this.n >= MAX ? 0 : max(0, pontosPara(this.n + 1) - this.x); }
  // Quanto rende a mais o que se ganha a trabalhar (js/nucleo.js, ganho)
  get rende() { return 1 + min(30, max(0, min(this.n, this.visto || 1) - 1)) / 100; }
  pinta() { const r = this.r; if (!r) return; const k = round(this.k * 100) / 100, s = `${this.n}|${k}`; if (s === this.rs) return; this.rs = s; r.textContent = this.n; r.style.setProperty('--k', k); r.setAttribute('aria-label', `Nível ${this.n}`); }
  sobe() {
    const g = this.g, a = this.visto; let kz = 0; for (let L = a + 1; L <= this.n; L++) kz += premio(L); this.visto = this.n; g.player.money += kz; g.avisos?.poe({ k: 'feito', t: `Nível ${this.n}`, txt: `+${fmtKz(kz)} e o trabalho rende mais`, som: () => g.audio.success?.() }); const r = this.r; if (r) { r.classList.remove('sobe'); void r.offsetWidth; r.classList.add('sobe'); } g.n.avisa('nivel', this.n); g.save?.();
  }
  update(dt) {
    const g = this.g; if ((this.t -= dt) > 0) return; this.t = 1.5; this.conta(); this.pinta();
    /* a festa espera que se acabe a missão, a cena ou a conversa */ if (this.visto && this.n > this.visto && !g.cut && !g.missions.run && !g.dying && !g.n.falando && !g.n.vista && !g.n.act) this.sobe();
  }
  // ---------- O que cada pessoa da rua traz no bolso ----------
  // Só se vê de perto, parado ou a passo, por cima de quem está mesmo à frente. É o mesmo dinheiro que sai num assalto
  quem() {
    const g = this.g, n = g.n, p = g.player, R = n.m.rua; if (!R?.kz || g.opt.nomes === false || p.st !== 'foot' || p.car || p.emb || p.swim || p.speed > 2.6 || g.cut || g.menuOpen || g.dying || n.vista || n.falando || n.act || n.dentro || g.missions.run || g.police.level) return null;
    const y = p.cam.yaw, sx = sin(y), sz = cos(y); let b = null, m = 4.6; for (const e of g.peds.emRedor(p.pos.x, p.pos.z, 4.6, this.L ||= [])) { const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, d = hypot(x, z) || 1, v = d * (e === this.Q ? 0.75 : 1); if (v < m && (x * sx + z * sz) / d > 0.6 && Math.abs(e.pos.y - p.pos.y) < 1.5 && (e.rico || R.alveja(e))) { m = v; b = e; } } return b;
  }
  depois() {
    const g = this.g, B = this.B; if (!B) return; const T = performance.now(); if (T > this.tb) { this.tb = T + 160; const e = this.quem(); if (e !== this.Q) { this.Q = e; this.q0 = T; } }
    let e = this.Q, on = !!e && !e.gone && !g.missions.run && !g.n.vista && T - this.q0 > 420; if (on) { t1.set(e.pos.x, e.pos.y + 1.98 * (e._b?.root?.scale.x || 1), e.pos.z).project(g.camera); on = t1.z < 1 && Math.abs(t1.x) < 0.98 && Math.abs(t1.y) < 0.98 && !g.vida.fala.ocupa?.(e); } if (B.hidden === on) B.hidden = !on; if (!on) return;
    const t = (e.rico ? `${e.rico.nome} · ` : '') + fmtKz(g.n.m.rua.kz(e)); if (t !== this.bt) this.bt = B.textContent = t; B.style.transform = `translate(${((t1.x * 0.5 + 0.5) * tela.w).toFixed(1)}px,${((0.5 - t1.y * 0.5) * tela.h).toFixed(1)}px) translate(-50%,-100%)`;
  }
  // ---------- No perfil ----------
  quadro() {
    const c = el('div', 'pf-nivel'), b = el('i'), q = el('b'), P = this.partes().filter(p => p[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(p => p[0].toLowerCase()), r = round((this.rende - 1) * 100); q.style.width = this.k * 100 + '%'; b.append(q);
    c.append(el('b', '', String(this.n)), el('strong', '', this.n >= MAX ? 'Nível mais alto' : `Faltam ${this.falta} pontos para o nível ${this.n + 1}`), el('small', '', [P.length ? `O que mais te deu: ${P.join(', ')}.` : 'Sobe com missões, trabalho, família e passeios.', r > 0 ? `O trabalho rende-te mais ${r} %.` : ''].filter(Boolean).join(' ')), b); return c;
  }
}
