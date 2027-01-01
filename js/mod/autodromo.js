// O Autódromo da Banda fora das provas: quem lá entra com o que for pode dar as voltas que quiser. Ao passar o risco da meta o relógio começa
// sozinho; uma volta só conta se a pista for feita toda. O desenho está em js/pista/autodromo.js e as provas são da Liga (js/mod/corridas.js).
import { mede, relogio, situa } from '../pista/tracado.js';
import { CLASSES, classe, serve } from '../pista/rivais.js';
import { el } from '../nucleo.js';
import { LARGOS } from '../mapa.js';
import { Plateia } from '../pista/plateia.js';
export { constroi } from '../pista/autodromo.js';
// A Noite das Máquinas (js/pista/maquinas.js) só se carrega de noite e ao pé
const NOITE = [19.2, 23.6], MEIO = { x: 1514.6, z: 492 };
const { round, max, hypot, abs } = Math, A = LARGOS.autodromo.r, B = LARGOS.autodromo2.r, dentro = (x, z) => x > A[0] && x < A[2] && z > A[1] && z < A[3] || x > B[0] && x < B[2] && z > B[1] && z < B[3];
const CSS = `#volta{position:absolute;left:22px;top:16px;display:grid;grid-template-columns:auto auto;gap:0 14px;align-items:baseline;padding:7px 14px 8px;border-radius:6px;background:rgba(14,20,24,.7);color:#f7f1e3;font:600 16px/1.3 var(--ui);font-variant-numeric:tabular-nums}
#hud:has(#volta:not([hidden])) #mostrador:not(.aberto){opacity:0}#volta[hidden]{display:none}#volta b{grid-column:1/-1;font-size:32px;line-height:1.05;letter-spacing:-.4px}#volta span{opacity:.8}#volta i{font-style:normal;text-align:right}#volta .bom{color:#6fe0a0;opacity:1}
.toque #volta{left:var(--lx);top:var(--ly);padding:4px 10px 5px;font-size:13px;border-radius:10px}.toque #volta b{font-size:23px}.cena #volta,.menu #volta,.cine:not(.toque) #volta{visibility:hidden}`;

export default class Autodromo {
  constructor(g) {
    this.g = g; const n = this.n = g.n; this.T = {}; this.N = { d: -1, g: {}, m: 0, w: 0, b: 0, a: 0 }; this.q = null; this.t = 0; this.tn = 3; this.entrada = { x: 1490, z: 545 };
    n.dica({ id: 'maquinas', grupo: 'Desporto', titulo: 'Noite das Máquinas', txt: 'Todas as noites no autódromo, das 19h30 às 23h30: carros bonitos, arranques a dois e apostas.' });
    n.dica({ id: 'autodromo', grupo: 'Desporto', titulo: 'Autódromo da Banda', txt: 'Passa o risco da meta e a volta começa a contar sozinha. Para correr de kart, monolugar, carro ou mota, pára ao pé do arco.', quando: () => !!this.q });
  }
  get melhorTxt() { const L = Object.values(this.T); return L.length ? relogio(Math.min(...L)) : ''; }
  // Só conta com um veículo que também servisse para uma prova
  update(dt) {
    const g = this.g, L = this.n.m.corridas, v = g.player.car, F = g.focus; this.povo(dt, F, L?.prova); this.noite(dt, F, L?.prova); if (!dentro(F.x, F.z) || !L || L.prova || !v || v.driver !== 'player' || this.n.act || g.missions.run || !(serve(v) || serve(v, true) || v.S?.pista)) return this.larga(); const P = L.P.get('autodromo'); if (!P) return;
    if (this.v !== v || !this.q) { this.v = v; this.q = {}; situa(P, this.q, v.pos.x, v.pos.z); this.cl = CLASSES[classe(v)]; this.ini = null; this.ult = 0; this.fora = 0; this.u = this.q.volta; }
    const q = this.q, w = mede(P, q, v.pos.x, v.pos.z); this.fora = w.d > P.w[w.i] + 9 ? this.fora + dt : 0; if (this.fora > 1.5 || q.volta < this.u) { /* saiu da pista ou anda ao contrário: recomeça */ this.ini = null; this.fora = 0; situa(P, q, v.pos.x, v.pos.z); this.u = q.volta; }
    if (q.volta > this.u) { this.u = q.volta; const T = g.time; if (this.ini !== null) this.fez(round((T - this.ini) * 100) / 100); this.ini = T; } if ((this.t -= dt) < 0) { this.t = 0.1; this.mostra(); }
  }
  // O encontro da noite: a marca no mapa, o convite (uma vez só) e o módulo, quando se está perto
  noite(dt, F, liga) {
    const g = this.g, n = this.n, h = g.sky.hour, on = h >= NOITE[0] && h < NOITE[1]; this.maq?.update(dt, liga); if ((this.tn -= dt) > 0) return; this.tn = 0.7; const d = n.m.bens?.dia ?? 0; if (d !== this.N.d && !this.maq?.prova) { this.N.d = d; this.N.g = {}; this.N.m = 0; }
    if (on !== !!this.sinal) { this.sinal = on; n.marca('maquinas', on ? { x: MEIO.x, z: MEIO.z, nome: 'Noite das Máquinas · até às 23h30', letra: 'M', cor: '#7a2ea0', longe: 700 } : null); } if (!on) return;
    if (!this.maq && !this.pede && hypot(F.x - MEIO.x, F.z - MEIO.z) < 300) { this.pede = true; import('../pista/maquinas.js').then(m => { this.maq = new m.Maquinas(this); }, () => { this.tn = 20; this.pede = false; }); }
    if (!this.N.a && h > 19.5 && h < 22 && (g.stats.missoes || 0) + (g.stats.corridas || 0) + (n.m.perfil?.dia || 0) > 1 && !g.missions.run && !n.act && n.livre({ carro: true, sala: false }) && !(g.police.level > 0)) { this.N.a = 1; n.m.telemovel?.mensagem({ de: 'Tico Gasolina', id: 'tico', txt: 'Hoje há Noite das Máquinas no autódromo, das sete e meia às onze e meia. Traz o carro lavado!' }); }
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

  guarda() { return { t: this.T, n: this.N }; }
  carrega(o) { this.T = {}; for (const c of CLASSES) { const t = o?.t?.[c.id]; if (Number.isFinite(t) && t > 15 && t < 3600) this.T[c.id] = t; } const q = o?.n || {}, I = (x, b) => (Number.isFinite(x) ? max(0, Math.min(b, x)) : 0); this.N = { d: Number.isFinite(q.d) ? q.d : -1, g: {}, m: I(q.m, 1), w: I(q.w, 1e6), b: I(q.b, 600), a: I(q.a, 1) }; for (const k in q.g || {}) if (/^[a-z]{2,12}$/.test(k)) this.N.g[k] = 1; }
}
