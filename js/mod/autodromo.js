// O Autódromo da Banda fora das provas: quem lá entra com o que for pode dar as voltas que quiser. Ao passar o risco da meta o relógio começa
// sozinho; uma volta só conta se a pista for feita toda. O desenho está em js/pista/autodromo.js e as provas são da Liga (js/mod/corridas.js).
import { mede, relogio, situa } from '../pista/tracado.js';
import { CLASSES, classe, serve } from '../pista/rivais.js';
import { el } from '../nucleo.js';
import { LARGOS } from '../mapa.js';
import { Plateia } from '../pista/plateia.js';
export { constroi } from '../pista/autodromo.js';
const { round, max, hypot, abs } = Math, A = LARGOS.autodromo.r, B = LARGOS.autodromo2.r, dentro = (x, z) => x > A[0] && x < A[2] && z > A[1] && z < A[3] || x > B[0] && x < B[2] && z > B[1] && z < B[3];
const CSS = `#volta{position:absolute;left:22px;top:16px;display:grid;grid-template-columns:auto auto;gap:0 14px;align-items:baseline;padding:7px 14px 8px;border-radius:6px;background:rgba(14,20,24,.7);color:#f7f1e3;font:600 16px/1.3 var(--ui);font-variant-numeric:tabular-nums}
#hud:has(#volta:not([hidden])) #mostrador:not(.aberto){opacity:0}#volta[hidden]{display:none}#volta b{grid-column:1/-1;font-size:32px;line-height:1.05;letter-spacing:-.4px}#volta span{opacity:.8}#volta i{font-style:normal;text-align:right}#volta .bom{color:#6fe0a0;opacity:1}
.toque #volta{left:var(--lx);top:var(--ly);padding:4px 10px 5px;font-size:13px;border-radius:10px}.toque #volta b{font-size:23px}.cena #volta,.menu #volta,.cine:not(.toque) #volta{visibility:hidden}`;

export default class Autodromo {
  constructor(g) {
    this.g = g; const n = this.n = g.n; this.T = {}; this.q = null; this.t = 0; this.entrada = { x: 1490, z: 545 };
    n.dica({ id: 'autodromo', grupo: 'Desporto', titulo: 'Autódromo da Banda', txt: 'Passa o risco da meta e a volta começa a contar sozinha. Para correr de kart, monolugar, carro ou mota, pára ao pé do arco.', quando: () => !!this.q });
  }
  get melhorTxt() { const L = Object.values(this.T); return L.length ? relogio(Math.min(...L)) : ''; }
  // Só conta com um veículo que também servisse para uma prova
  update(dt) {
    const g = this.g, L = this.n.m.corridas, v = g.player.car, F = g.focus; this.povo(dt, F, L?.prova); if (!dentro(F.x, F.z) || !L || L.prova || !v || v.driver !== 'player' || this.n.act || g.missions.run || !(serve(v) || serve(v, true) || v.S?.pista)) return this.larga(); const P = L.P.get('autodromo'); if (!P) return;
    if (this.v !== v || !this.q) { this.v = v; this.q = {}; situa(P, this.q, v.pos.x, v.pos.z); this.cl = CLASSES[classe(v)]; this.ini = null; this.ult = 0; this.fora = 0; this.u = this.q.volta; }
    const q = this.q, w = mede(P, q, v.pos.x, v.pos.z); this.fora = w.d > P.w[w.i] + 9 ? this.fora + dt : 0; if (this.fora > 1.5 || q.volta < this.u) { /* saiu da pista ou anda ao contrário: recomeça */ this.ini = null; this.fora = 0; situa(P, q, v.pos.x, v.pos.z); this.u = q.volta; }
    if (q.volta > this.u) { this.u = q.volta; const T = g.time; if (this.ini !== null) this.fez(round((T - this.ini) * 100) / 100); this.ini = T; } if ((this.t -= dt) < 0) { this.t = 0.1; this.mostra(); }
  }
  // A bancada: poucos num dia qualquer, cheia quando há prova; levantam-se quando alguém passa a abrir na recta
  povo(dt, F, prova) {
    const g = this.g, m = hypot(F.x - 1486, F.z - 478), h = g.sky.hour, on = m < 330 && h >= 6.8 && h < 23.6 && !this.n.dentro; if (on !== !!this.pl) { if (on) this.pl = new Plateia(g); else if (m > 380 || !(h >= 6.8 && h < 23.6)) { this.pl.tira(); this.pl = null; } } if (!this.pl) return; const cor = !!prova?.def.linha; this.pl.cheia(cor); let c = cor ? 0.1 : 0.01; for (const v of g.vehicles) if (v.driver && abs(v.pos.x - 1501) < 9 && abs(v.pos.z - 478) < 80 && v.speed > 16) { c = v.driver === 'player' && cor ? 1 : max(c, 0.6); if (v.driver === 'player' && !(this.gr > g.time)) { this.gr = g.time + 9; g.audio.voz?.('claque', 1488, 18, v.pos.z); } } this.pl.update(dt, c);
  }
  fez(T) {
    const k = this.cl.id, a = this.T[k]; this.ult = T; if (T < 15) return; this.rec = !a || T < a; if (this.rec) this.T[k] = T; const H = this.g.hud; H.toast(this.rec ? a ? `Melhor volta: ${relogio(T)}, menos ${max(0.1, a - T).toFixed(1).replace('.', ',')} s` : `Primeira volta: ${relogio(T)}` : `Volta em ${relogio(T)}`, this.rec ? 'bom' : undefined); if (this.rec) this.g.audio.success?.(); this.n.avisa('voltaLivre', T, k);
  }
  mostra() {
    const e = this.caixa ||= this.faz(), on = this.ini !== null; if (e.hidden === on) e.hidden = !on; if (!on) return; const a = this.T[this.cl.id], x = [relogio(this.g.time - this.ini), this.ult ? relogio(this.ult) : '', a ? relogio(a) : '']; e.b.textContent = x[0]; e.u.textContent = x[1]; e.m.textContent = x[2]; e.lu.hidden = e.u.hidden = !x[1]; e.lm.hidden = e.m.hidden = !x[2]; e.u.className = this.rec && this.ult ? 'bom' : '';
  }
  faz() { this.n.estilo('volta', CSS); const e = el('div'); e.id = 'volta'; e.hidden = true; e.append(e.b = el('b'), e.lu = el('span', '', 'Última'), e.u = el('i'), e.lm = el('span', '', 'Melhor'), e.m = el('i')); document.querySelector('#hud')?.append(e); return e; }
  larga() { if (!this.q) return; this.q = this.v = null; this.ini = null; if (this.caixa) this.caixa.hidden = true; }

  guarda() { return { t: this.T }; }
  carrega(o) { this.T = {}; for (const c of CLASSES) { const t = o?.t?.[c.id]; if (Number.isFinite(t) && t > 15 && t < 3600) this.T[c.id] = t; } }
}
