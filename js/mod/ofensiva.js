// A roleta do dia e os dias seguidos. Quem entra cada dia tem uma volta grátis; entrar todos os dias faz crescer uma ofensiva, e com ela
// os prémios em dinheiro. Faltar um dia apaga-a, a não ser que haja um escudo guardado. Uma volta por dia, sempre de graça: não se compram
// voltas. O prémio fica guardado mal a roleta começa a rodar, para um recarregar a meio nem o perder nem o repetir.
import { el } from '../nucleo.js';
import { clamp, fmtKz } from '../util.js';

const { min, max, floor, round, random, PI } = Math, DIA = 864e5, KZ = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
// O que há na roleta, pela ordem em que se vê. p: peso no sorteio
export const FATIAS = [
  { kz: 500, p: 26, cor: '#d9531e', tinta: '#fff6de' }, { id: 'dobro', t: 'A dobrar', p: 12, cor: '#0f3d50', tinta: '#fff6de' },
  { kz: 1000, p: 22, cor: '#ffc93c', tinta: '#1c1410' }, { id: 'escudo', t: 'Escudo', p: 9, cor: '#137b8c', tinta: '#fff6de' },
  { kz: 2000, p: 14, cor: '#d9531e', tinta: '#fff6de' }, { id: 'colete', t: 'Colete', p: 8, cor: '#0f3d50', tinta: '#fff6de' },
  { kz: 5000, p: 4, cor: '#ffc93c', tinta: '#1c1410' }, { id: 'outra', t: 'Outra vez', p: 5, cor: '#137b8c', tinta: '#fff6de' },
];
export const DOBRO = 600, ESCUDOS = 2;
// Prendas dos dias redondos: [kumbu, escudo?]. Depois dos 30, outra vez de 30 em 30
export const marco = n => (n === 3 ? [1500, 0] : n === 7 ? [5000, 1] : n === 14 ? [10000, 1] : n > 0 && n % 30 === 0 ? [25000, 1] : null);
const proximo = n => { for (let k = n + 1; ; k++) if (marco(k)) return k; }, dias = n => `${n} ${n === 1 ? 'dia' : 'dias'}`;
const CHAMA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f0652f" d="M12.6 1.5c.7 3.9-1.5 5.7-3.5 8.1C7.3 11.7 5.5 13.7 5.5 16.2 5.5 19.9 8.4 22.5 12 22.5s6.7-2.7 6.7-6.7c0-2.9-1.5-4.9-2.7-6.5-.3 1.5-.9 2.5-1.9 3.1.5-3.9.1-7.6-1.5-10.9z"/><path fill="#ffc93c" d="M12.3 12.2c.2 1.9-1 2.8-1.9 3.9-.7.8-1.2 1.6-1.2 2.6 0 1.6 1.2 2.7 2.8 2.7s2.9-1.1 2.9-2.8c0-1.2-.6-2-1.2-2.8-.2.7-.5 1.1-.9 1.3.2-1.7.1-3.3-.5-4.9z"/></svg>';
const ICO = { escudo: 'M12 2.5 20 5.5v6c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10v-6z', colete: 'M6.5 3h2.7c.3 2.8 5.3 2.8 5.6 0h2.7l1.7 5.2c-1.5.8-2 2.1-2 3.8v9H6.8v-9c0-1.7-.5-3-2-3.8z', outra: 'M19.5 12a7.5 7.5 0 1 1-2.4-5.5M17.5 2.5v4.5H13' };
const CSS = `
#nmenu .sheet.roleta{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto auto 1fr auto;gap:0 clamp(16px,3vw,34px);width:min(860px,100%)}.sheet.roleta>*,.sheet.roleta>.corpo>*{grid-column:2}#nmenu .sheet.roleta>.corpo{display:contents}.sheet.roleta nav{margin-top:14px;display:flex;gap:10px}.sheet.roleta nav button{flex:1;text-align:center}
.sheet.roleta>.corpo>.rl-roda{--l:min(400px,42vw,calc(100vh - 130px));grid-column:1;grid-row:1/6;align-self:center;position:relative;width:var(--l);height:var(--l)}.rl-roda canvas{display:block;width:100%;height:100%;border-radius:50%;will-change:transform}.rl-roda.dorme canvas{filter:saturate(.45) brightness(.72)}
.rl-roda>u{position:absolute;left:50%;top:-2.5%;width:9.5%;height:12.5%;margin-left:-4.75%;background:#fff6de;clip-path:polygon(0 0,100% 0,100% 34%,50% 100%,0 34%);transform-origin:50% 12%;z-index:2}.rl-roda>i{position:absolute;inset:39%;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 50% 38%,#ffe28a,#ffb02e 62%,#f0852f);box-shadow:0 0 0 5px #12303c,0 3px 12px rgba(0,0,0,.45)}.rl-roda>i svg{width:62%;height:62%}
.rl-dias{margin-top:12px}.rl-dias>div{display:flex;align-items:center;gap:10px}.rl-dias>div svg{width:46px;height:46px;flex:none}.rl-dias>div b{font:400 46px/1 var(--sign);font-variant-numeric:tabular-nums}.rl-dias>div span{font-size:20px;line-height:1.05;font-weight:700}
.rl-dias ol{list-style:none;margin:11px 0 0;padding:0;display:grid;grid-template-columns:repeat(7,1fr);gap:6px;max-width:330px}.rl-dias li{aspect-ratio:1;border-radius:50%;display:grid;place-items:center;font:800 17px/1 var(--ui);font-variant-numeric:tabular-nums;background:rgba(247,241,227,.12);color:rgba(247,241,227,.75)}.rl-dias li.ok{background:#f0652f;color:#fff}.rl-dias li.hoje{box-shadow:0 0 0 3px #ffc93c}.rl-dias li.marco:not(.ok){background:none;box-shadow:inset 0 0 0 2.5px #ffc93c;color:#ffc93c}
.rl-diz{margin-top:14px;font-size:18px;line-height:1.28;align-self:start}.rl-diz strong{display:block;font:400 34px/1.05 var(--sign);color:#ffc93c}.rl-diz.ganhou strong{animation:rlg .5s cubic-bezier(.2,1.6,.4,1) both}@keyframes rlg{from{transform:scale(.5);opacity:0}}.rl-diz small{display:block;margin-top:5px;font-size:16.5px;opacity:.88}
.toque .sheet.roleta>.corpo>.rl-roda{--l:min(330px,44vw,calc(var(--alt,100vh) - 58px))}.toque .rl-dias{margin-top:5px}.toque .rl-dias>div svg{width:32px;height:32px}.toque .rl-dias>div b{font-size:33px}.toque .rl-dias>div span{font-size:16px}.toque .rl-dias ol{margin-top:7px;gap:5px;max-width:250px}.toque .rl-dias li{font-size:14px}.toque .rl-diz{margin-top:9px;font-size:15.5px;line-height:1.22}.toque .rl-diz strong{font-size:25px}.toque .rl-diz small{font-size:14px;margin-top:3px}.toque .sheet.roleta nav{margin-top:8px}.toque .sheet.roleta .sub2{font-size:15px}
@media(max-width:620px) and (orientation:portrait){#nmenu .sheet.roleta{grid-template-columns:1fr;grid-template-rows:none;overflow:auto}.sheet.roleta>*,.sheet.roleta>.corpo>*{grid-column:1}.sheet.roleta>.corpo>.rl-roda{grid-row:auto;justify-self:center;--l:min(300px,74vw);margin-top:14px}}
@media(prefers-reduced-motion:reduce){.rl-diz.ganhou strong{animation:none}}`;

// A roda, desenhada uma vez; depois só se roda a tela inteira
export function pinta(c, valor = i => FATIAS[i].kz) {
  const R = c.width / 2, C = c.getContext('2d'), a = PI * 2 / FATIAS.length; C.clearRect(0, 0, c.width, c.height); C.save(); C.translate(R, R); C.fillStyle = '#12303c'; C.beginPath(); C.arc(0, 0, R, 0, PI * 2); C.fill();
  FATIAS.forEach((f, i) => {
    C.save(); C.rotate(i * a); C.beginPath(); C.moveTo(0, 0); C.arc(0, 0, R * 0.92, -PI / 2 - a / 2, -PI / 2 + a / 2); C.closePath(); C.fillStyle = f.cor; C.fill(); C.lineWidth = R * 0.012; C.strokeStyle = 'rgba(255,246,222,.55)'; C.stroke();
    C.fillStyle = C.strokeStyle = f.tinta; C.textAlign = 'center'; C.textBaseline = 'middle'; const t = (s, y, px, letra = '"Saira Condensed","Arial Narrow",Arial,sans-serif', p = 800) => { C.font = `${p} ${R * px}px ${letra}`; C.fillText(s, 0, -R * y); };
    if (f.kz) { t(KZ(valor(i)), 0.715, 0.165); t('Kz', 0.565, 0.1); } else { if (f.id === 'dobro') t('×2', 0.735, 0.2); else { const k = R * 0.0105; C.save(); C.translate(-12 * k, -R * 0.735 - 12 * k); C.scale(k, k); C.lineWidth = f.id === 'outra' ? 2.8 : 1; C.lineJoin = C.lineCap = 'round'; const P = new Path2D(ICO[f.id]); if (f.id === 'outra') C.stroke(P); else C.fill(P); C.restore(); } t(f.t, 0.545, 0.098); }
    C.restore();
  });
  // As luzes do aro, uma em cada risca e outra a meio
  for (let i = 0; i < 16; i++) { const b = i * PI / 8 + PI / 16 * 2; C.beginPath(); C.arc(Math.sin(b) * R * 0.96, -Math.cos(b) * R * 0.96, R * 0.017, 0, PI * 2); C.fillStyle = i & 1 ? '#fff6de' : '#ffc93c'; C.fill(); } C.restore();
}
const icone = (C, t) => { const R = t / 2, k = ['#d9531e', '#ffc93c', '#137b8c', '#fff6de', '#d9531e', '#ffc93c', '#137b8c', '#fff6de']; C.fillStyle = '#12303c'; C.fillRect(0, 0, t, t); k.forEach((c, i) => { C.beginPath(); C.moveTo(R, R); C.arc(R, R, R * 0.76, i * PI / 4, (i + 1) * PI / 4); C.closePath(); C.fillStyle = c; C.fill(); }); C.beginPath(); C.arc(R, R, R * 0.24, 0, PI * 2); C.fillStyle = '#12303c'; C.fill(); C.beginPath(); C.moveTo(R - R * 0.16, R * 0.1); C.lineTo(R + R * 0.16, R * 0.1); C.lineTo(R, R * 0.48); C.closePath(); C.fillStyle = '#fff'; C.fill(); };

export default class Ofensiva {
  constructor(g) {
    this.g = g; this.t = 0; this.zera(); const n = g.n; n.estilo('ofensiva', CSS); n.app({ id: 'roleta', nome: 'Roleta', ordem: 2.5, icone, conta: () => (this.roda ? 1 : 0), directo: () => { n.m.telemovel?.fecha(); this.abre(); } });
    n.ouve('comeca', () => {
      /* quem está a começar agora primeiro joga; quem volta vê-a assim que assenta */ this.esp = g.missions?.done > 0 || (n.m.perfil?.c?.pe || 0) > 300 ? 6 : 90; this.vista = false; this.t = 0; const r = this.entrega(); if (r) n.daqui(8, () => g.avisos?.poe({ k: 'feito', t: r.t, txt: 'Da tua última volta na roleta' })); this.ve(); this.dentro = true;
    });
  }
  // d: último dia em que se entrou; n: dias seguidos; m: o máximo; e: escudos; roda: há volta por dar; por: prémio sorteado e por entregar;
  // mk/me: prendas de dias redondos por entregar; dob: segundos que faltam do kumbu a dobrar; v: voltas dadas
  zera() { this.d = this.n = this.m = this.e = this.roda = this.mk = this.me = this.dob = this.v = 0; this.por = null; this.nota = ''; this.dentro = false; this.esp = 6; this.vista = false; }
  guarda() { return this.d ? { d: this.d, n: this.n, m: this.m, e: this.e, r: this.roda, p: this.por, k: this.mk, x: this.me, b: round(this.dob), v: this.v } : undefined; }
  carrega(o) { this.zera(); if (!o || !(o.d > 0)) return; const i = (v, a, b) => (Number.isFinite(v) ? clamp(floor(v), a, b) : a); this.d = i(o.d, 0, 1e6); this.n = i(o.n, 1, 9999); this.m = max(this.n, i(o.m, 0, 9999)); this.e = i(o.e, 0, ESCUDOS); this.roda = i(o.r, 0, 1); this.mk = i(o.k, 0, 1e5); this.me = i(o.x, 0, 1); this.dob = i(o.b, 0, DOBRO); this.v = i(o.v, 0, 1e6); this.por = o.p && FATIAS[o.p.i] ? { i: o.p.i, kz: i(o.p.kz, 0, 1e5) } : null; }

  // ---------- Os dias ----------
  // O dia de Luanda, pela hora que o servidor acertou
  get agora() { return (this.g.comum?.agora ?? Date.now()) + 36e5; }
  get hoje() { return floor(this.agora / DIA); }
  get falta() { return DIA - this.agora % DIA; }
  // Dia novo? Conta-o, gasta os escudos dos dias em falta e abre a roleta. Relógio atrasado não apaga nada nem dá voltas a mais
  ve() {
    const h = this.hoje; if (h <= this.d) { if (this.d > h + 1) this.d = h; return false; } const f = this.d ? h - this.d - 1 : 0; this.nota = '';
    if (!this.d) this.n = 1; else if (f <= this.e) { this.e -= f; this.n++; if (f) this.nota = `Faltaste ${dias(f)}: ${f === 1 ? 'o escudo guardou' : 'os escudos guardaram'} a tua ofensiva.`; } else { if (this.n > 2) this.nota = `A ofensiva de ${this.n} dias acabou. Hoje começa outra.`; this.n = 1; }
    this.d = h; this.m = max(this.m, this.n); this.roda = 1; const p = marco(this.n); if (p) { this.mk += p[0]; if (p[1]) this.me = 1; } this.g.save?.(); return true;
  }
  // Cada dia seguido vale mais 10 % no dinheiro da roleta, até ao décimo
  valor(i) { return round(FATIAS[i].kz * (1 + 0.1 * (clamp(this.n, 1, 10) - 1)) / 50) * 50; }
  get vezes() { return this.dob > 0 ? 2 : 1; }

  // ---------- A volta ----------
  sorteia(x = random()) { if (!this.roda) return null; let s = x * FATIAS.reduce((a, f) => a + f.p, 0), i = 0; while (i < FATIAS.length - 1 && (s -= FATIAS[i].p) >= 0) i++; this.roda = 0; this.v++; this.por = { i, kz: FATIAS[i].kz ? this.valor(i) : 0 }; this.g.save?.(); return this.por; }
  // Entrega o que saiu e as prendas dos dias redondos que estavam à espera. Devolve o que se há-de dizer
  entrega() {
    const P = this.por, g = this.g, n = g.n; if (!P) return null; this.por = null; const f = FATIAS[P.i], r = { i: P.i, t: '', d: '', mais: '' };
    if (f.kz) { r.t = `+${fmtKz(P.kz)}`; r.d = 'Já está no teu bolso.'; n.recebe(P.kz, null, true); }
    else if (f.id === 'dobro') { this.dob = DOBRO; r.t = 'Kumbu a dobrar'; r.d = '10 minutos: missões, biscates e corridas rendem o dobro.'; }
    else if (f.id === 'escudo') { if (this.e < ESCUDOS) { this.e++; r.t = 'Mais um escudo'; r.d = 'Se faltares um dia, a tua ofensiva não se perde.'; } else { n.recebe(2000, null, true); r.t = `+${fmtKz(2000)}`; r.d = 'Já tinhas os dois escudos: ficas com o valor.'; } }
    else if (f.id === 'colete') { const A = n.m.armas; g.vida?.come?.(100); A?.poeColete?.(max(1, A.col?.n || 0)); r.t = 'Colete e saúde'; r.d = 'Colete novo por baixo da roupa e a saúde em cheio.'; }
    else { this.roda = 1; r.t = 'Outra vez!'; r.d = 'Tens mais uma volta.'; }
    if (this.mk && !this.roda) { r.mais = `${dias(this.n)} seguidos: +${fmtKz(this.mk)}${this.me ? ' e um escudo' : ''}`; n.recebe(this.mk, null, true); if (this.me) this.e = min(ESCUDOS, this.e + 1); this.mk = this.me = 0; } g.save?.(); return r;
  }

  // ---------- No ecrã ----------
  abre() {
    const g = this.g, n = g.n; if (g.state !== 'play' || this.h) return; this.vista = true; this.ve(); let r = null, vai = 0, raf = 0, ang = 0;
    const h = this.h = n.painel({
      titulo: 'Roleta do dia', classe: 'roleta', voltar: 'Fechar', sub: () => (this.roda || this.por ? 'Uma volta grátis por cada dia que entras' : `A próxima volta abre daqui a ${this.falta > 5.4e6 ? `${round(this.falta / 36e5)} horas` : `${max(1, round(this.falta / 6e4))} minutos`}`),
      constroi: (c, h) => {
        const W = el('div', 'rl-roda'), q = document.createElement('canvas'), L = min(840, round(400 * min(2, globalThis.devicePixelRatio || 1))); q.width = q.height = L; pinta(q, i => this.valor(i)); q.setAttribute('role', 'img'); q.setAttribute('aria-label', 'Roleta com oito prémios'); q.style.transform = `rotate(${ang}deg)`; W.classList.toggle('dorme', !this.roda && !r && !vai); const s = el('i'), u = el('u'); s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#12303c" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path fill="#12303c" stroke="none" d="M6.5 15.5a5.5 5.5 0 0 1 11 0z"/><path d="M3 19h18M12 3.5v2.5M4.5 7.5 6.3 9M19.5 7.5 17.7 9"/></svg>'; W.append(q, u, s);
        const D = el('div', 'rl-dias'), a = el('div'), o = el('ol'), p0 = floor((max(1, this.n) - 1) / 7) * 7; a.innerHTML = CHAMA; a.append(el('b', '', String(this.n)), el('span', '', this.n === 1 ? 'dia seguido' : 'dias seguidos')); for (let k = p0 + 1; k <= p0 + 7; k++) o.append(el('li', [k <= this.n ? 'ok' : '', k === this.n ? 'hoje' : '', marco(k) ? 'marco' : ''].filter(Boolean).join(' '), String(k))); o.setAttribute('aria-label', `Dia ${this.n} da ofensiva`); D.append(a, o);
        const x = el('div', 'rl-diz' + (r ? ' ganhou' : '')); x.setAttribute('aria-live', 'polite'); if (r) { x.append(el('strong', '', r.t), el('span', '', r.d)); if (r.mais) x.append(el('small', '', r.mais)); } else { const m = proximo(this.n), M = marco(m); x.append(el('span', '', this.nota || (this.n > 1 ? `Hoje o dinheiro da roleta vale mais ${(min(this.n, 10) - 1) * 10} %.` : 'Entra todos os dias: o dinheiro da roleta vai crescendo.')), el('small', '', `Aos ${m} dias seguidos: ${fmtKz(M[0])}${M[1] ? ' e um escudo' : ''}. Escudos guardados: ${this.e} de ${ESCUDOS}.`)); }
        c.append(W, D, x); h.q = q; h.u = u; if (h.b) { h.b.hidden = !this.roda || vai > 0; h.nav.lastChild.className = h.b.hidden ? 'go' : ''; }
      },
      fim: () => { cancelAnimationFrame(raf); this.h = null; const x = this.entrega(); /* fechou com a roda ainda a andar: o prémio é na mesma de quem jogou */ if (x) g.avisos?.poe({ k: 'feito', t: x.t, txt: x.d }); },
    });
    const b = h.b = el('button', 'go', 'Rodar'); b.type = 'button'; h.nav.prepend(b); h.refaz(); if (!g.input.touch.on && !b.hidden) b.focus({ preventScroll: true });
    b.onclick = () => {
      if (vai || !this.roda) return; const P = this.sorteia(); r = null; vai = 1; h.refaz(); const a0 = ang % 360, fim = a0 + 360 * 5 + ((-P.i * 45 - a0 + (random() - 0.5) * 32) % 360 + 360) % 360, calmo = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches, D = calmo ? 350 : 4300; let t0 = 0, k0 = floor((a0 + 22.5) / 45), dedo = 0;
      const anda = T => { if (this.h !== h) return; t0 ||= T; const k = clamp((T - t0) / D, 0, 1), e = 1 - (1 - k) ** 3.4; ang = a0 + (fim - a0) * e; h.q.style.transform = `rotate(${ang}deg)`; const c = floor((ang + 22.5) / 45); if (c !== k0) { k0 = c; dedo = -20; g.audio.tone?.(1500, 1150, 0.028, 0.05, 'triangle'); } h.u.style.transform = `rotate(${dedo}deg)`; dedo *= 0.8; if (k < 1) { raf = requestAnimationFrame(anda); return; } vai = 0; r = this.entrega(); if (r?.i === 6 || r?.mais) g.audio.success?.(); else g.audio.ui?.(1); h.refaz(); if (!g.input.touch.on) (this.roda ? b : h.nav.lastChild).focus({ preventScroll: true }); }; raf = requestAnimationFrame(anda);
    };
  }
  // Uma linha em «O que fazer»
  quadro(c) { const F = this.g.n.m.telemovel; if (!F) return; c.append(F.linha({ t: 'Roleta do dia', d: this.roda ? 'Tens uma volta grátis à espera' : this.dob > 0 ? `Kumbu a dobrar: faltam ${max(1, round(this.dob / 60))} min` : 'Volta amanhã para não perderes a ofensiva', v: dias(this.n), classe: 'curto' }, () => { F.fecha(); this.abre(); })); }

  update(dt) {
    const g = this.g, n = g.n; if (!this.dentro) return; if (this.dob > 0 && (this.dob -= dt) <= 0) { this.dob = 0; g.avisos?.poe({ k: 'feito', t: 'Acabou o kumbu a dobrar', txt: 'Amanhã há outra volta na roleta' }); }
    if ((this.t -= dt) > 0) return; this.t = 1; if (this.ve() && this.vista) g.avisos?.poe({ k: 'feito', t: `${dias(this.n)} seguidos`, txt: 'Dia novo: tens uma volta na roleta, no telemóvel' });
    /* sozinha só abre uma vez, com a pessoa parada e sem nada a meio */ if (this.vista || !this.roda || (globalThis.navigator?.webdriver && !globalThis.__roleta) || !n.livre() || g.missions.run || g.police.level || n.act || n.vista || n.pilha.length || (g.player.speed || 0) > 1.2) return; if ((this.esp -= 1) <= 0) this.abre();
  }
}
