// A roleta do dia e a ofensiva (os dias seguidos). Quem entra cada dia tem uma volta grátis; entrar todos os dias faz crescer a ofensiva, e com
// ela os prémios em dinheiro. O desafio do dia dá mais uma volta. Faltar apaga a chama, a não ser que haja um escudo guardado; e no dia em que se
// volta, o desafio ainda a acende outra vez. Sempre de graça: não se compram voltas. O prémio fica guardado mal a roleta começa a rodar, para um
// recarregar a meio nem o perder nem o repetir.
import { el } from '../nucleo.js';
import { clamp, fmtKz } from '../util.js';

const { min, max, floor, round, random, abs, sin, cos, atan2, PI } = Math, DIA = 864e5, VEZES28 = 2 ** 28 - 1, KZ = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
// O que há na roleta, pela ordem em que se vê. p: peso no sorteio; esc: a cor junto ao meio
export const FATIAS = [
  { kz: 500, p: 18, cor: '#e8622a', esc: '#b23c12', tinta: '#fff6de' }, { id: 'roupa', t: 'Roupa', p: 9, cor: '#17566f', esc: '#0b2f3f', tinta: '#fff6de' },
  { kz: 1000, p: 17, cor: '#ffd257', esc: '#efa31f', tinta: '#1c1410' }, { id: 'dobro', t: 'A dobrar', p: 9, cor: '#1a93a6', esc: '#0c5a69', tinta: '#fff6de' },
  { kz: 2000, p: 12, cor: '#e8622a', esc: '#b23c12', tinta: '#fff6de' }, { id: 'escudo', t: 'Escudo', p: 7, cor: '#17566f', esc: '#0b2f3f', tinta: '#fff6de' },
  { kz: 5000, p: 4, cor: '#ffd257', esc: '#efa31f', tinta: '#1c1410' }, { id: 'colete', t: 'Colete', p: 6, cor: '#1a93a6', esc: '#0c5a69', tinta: '#fff6de' },
  { id: 'boleia', t: 'Viagens', p: 6, cor: '#e8622a', esc: '#b23c12', tinta: '#fff6de' }, { id: 'folego', t: 'Fôlego', p: 5, cor: '#17566f', esc: '#0b2f3f', tinta: '#fff6de' },
  { id: 'surpresa', t: 'Surpresa', p: 3, cor: '#ffd257', esc: '#efa31f', tinta: '#1c1410' }, { id: 'outra', t: 'Outra vez', p: 4, cor: '#1a93a6', esc: '#0c5a69', tinta: '#fff6de' },
];
const N = FATIAS.length, PASSO = 360 / N, /* prémio por entregar guardado quando a roda ainda tinha oito fatias */ ANTES = [0, 3, 2, 5, 4, 7, 6, 11], GRANDE = f => f.kz >= 5000 || f.id === 'surpresa', CARRO = 'hatchv', BOLEIAS = 3;
export const DOBRO = 600, ESCUDOS = 2, VOLTAS = 2;
// Prendas dos dias redondos: [kumbu, escudo?]. Depois dos 30, de dez em dez, e a maior de 30 em 30
export const marco = n => (n === 3 ? [1500, 0] : n === 7 ? [5000, 1] : n === 14 ? [10000, 1] : n === 21 ? [12000, 1] : n > 0 && n % 30 === 0 ? [25000, 1] : n > 30 && n % 10 === 0 ? [10000, 1] : null);
const proximo = n => { for (let k = n + 1; ; k++) if (marco(k)) return k; }, anterior = n => { for (let k = n; k > 0; k--) if (marco(k)) return k; return 0; }, dias = n => `${n} ${n === 1 ? 'dia' : 'dias'}`, soma = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
// O desafio do dia: o mesmo para toda a gente. Conta-se pelos números que o jogo já tem (v), ou pelo que se ouve acontecer (ev)
export const DESAFIOS = [
  { id: 'pe', t: 'Anda 1 500 metros a pé', q: 1500, un: 'm', v: (g, c) => c.pe }, { id: 'obra', t: 'Faz uma missão, um biscate ou uma corrida', q: 1, v: (g, c, S) => (g.missions?.done | 0) + soma(S.bisc) + Object.keys(g.n.m.missoes?.feitas || {}).length + (S.corridas | 0) + (S.race ? 1 : 0) },
  { id: 'roda', t: 'Conduz 4 quilómetros', q: 4000, un: 'm', v: (g, c) => c.roda }, { id: 'foto', t: 'Tira uma fotografia com alguém da rua', q: 1, v: (g, c, S) => S.fotos | 0 },
  { id: 'danca', t: 'Dança durante 45 segundos', q: 45, un: 's', v: (g, c) => c.danca }, { id: 'compra', t: 'Compra qualquer coisa numa loja ou a uma zungueira', q: 1, ev: 'comprou' },
];
const CHAMA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fora" d="M12.6 1.5c.7 3.9-1.5 5.7-3.5 8.1C7.3 11.7 5.5 13.7 5.5 16.2 5.5 19.9 8.4 22.5 12 22.5s6.7-2.7 6.7-6.7c0-2.9-1.5-4.9-2.7-6.5-.3 1.5-.9 2.5-1.9 3.1.5-3.9.1-7.6-1.5-10.9z"/><path class="meio" d="M12.3 12.2c.2 1.9-1 2.8-1.9 3.9-.7.8-1.2 1.6-1.2 2.6 0 1.6 1.2 2.7 2.8 2.7s2.9-1.1 2.9-2.8c0-1.2-.6-2-1.2-2.8-.2.7-.5 1.1-.9 1.3.2-1.7.1-3.3-.5-4.9z"/></svg>';
// A chama muda de cor com os dias: laranja, dourada aos 7, verde-mar aos 14, violeta aos 30
export const nivelChama = n => (n >= 30 ? 3 : n >= 14 ? 2 : n >= 7 ? 1 : 0);
export const chama = n => { const e = el('i', 'chama c' + nivelChama(n)); e.innerHTML = CHAMA; return e; };
const ICO = { escudo: 'M12 2.5 20 5.5v6c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10v-6z', colete: 'M6.5 3h2.7c.3 2.8 5.3 2.8 5.6 0h2.7l1.7 5.2c-1.5.8-2 2.1-2 3.8v9H6.8v-9c0-1.7-.5-3-2-3.8z', outra: 'M19.5 12a7.5 7.5 0 1 1-2.4-5.5M17.5 2.5v4.5H13', prenda: 'M4 11h7v10H5.500a1.500 1.500 0 0 1-1.500-1.500zM13 11h7v8.500a1.500 1.500 0 0 1-1.500 1.500H13zM3 6.500h8V9.500H3zM13 6.500h8V9.500h-8zM12 6.200C10 6.200 7 5.700 7 3.900 7 1.800 10.800 2 12 5.200 13.200 2 17 1.800 17 3.900c0 1.800-3 2.300-5 2.300z', roupa: 'M8.500 3 2.800 6l1.800 4.600 2.400-.8V21h10V9.800l2.400.8L21.200 6l-5.700-3c-.6 1.700-1.900 2.600-3.500 2.600S9.100 4.700 8.500 3z', folego: 'M13.500 2.500 5 13.300h6l-1 8.200 9-11.300h-6.200z', boleia: 'M7.300 5.600A1.600 1.600 0 0 1 8.800 4.500h6.400a1.600 1.600 0 0 1 1.500 1.100l1.800 4.900 1.500 1.400V19h-3v-1.800H7V19H4v-7.100l1.500-1.400zM7.700 10.200h8.600L15.100 6.600H8.900zM6.900 12.500a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400zM17.100 12.500a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400z' }; ICO.surpresa = ICO.prenda;
const svg = (k, risca) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path ${risca ? 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"' : 'fill="currentColor"'} d="${ICO[k] || k}"/></svg>`, CERTO = svg('M5 12.8 10 17.6 19.2 7', 1);
const CSS = `
.chama{display:inline-block;--f:#f0652f;--m:#ffc93c}.chama.c1{--f:#f59a1b;--m:#fff0a8}.chama.c2{--f:#17a08f;--m:#d6fff0}.chama.c3{--f:#8a55d6;--m:#ffd9f2}.chama svg{display:block;width:100%;height:100%}.chama .fora{fill:var(--f)}.chama .meio{fill:var(--m);transform-box:fill-box;transform-origin:50% 100%}.apagada .chama{--f:#5d7078;--m:#8fa0a6}
#nmenu .sheet.roleta{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto auto auto auto 1fr auto;gap:0 clamp(18px,3vw,36px);width:min(940px,100%)}.sheet.roleta>*,.sheet.roleta>.corpo>*{grid-column:2}#nmenu .sheet.roleta>.corpo{display:contents}.sheet.roleta nav{margin-top:14px;display:flex;gap:10px}.sheet.roleta nav button{flex:1;text-align:center}
.sheet.roleta>.corpo>.rl-roda{--l:min(440px,43vw,calc(100vh - 124px));grid-column:1;grid-row:1/8;align-self:center;position:relative;width:var(--l);height:var(--l)}.sheet.roleta .rl-roda,.sheet.roleta .rl-roda *{touch-action:none;-webkit-user-select:none;user-select:none}.rl-roda.pronta{cursor:grab}.rl-roda.pronta:active{cursor:grabbing}
.rl-roda canvas,.rl-roda>svg{position:absolute;inset:0;display:block;width:100%;height:100%;border-radius:50%}.rl-roda canvas.gira{inset:6.2%;width:87.6%;height:87.6%;will-change:transform}.rl-roda.dorme canvas.gira{filter:saturate(.4) brightness(.62)}
.rl-roda::after{content:"";position:absolute;inset:6.2%;border-radius:50%;pointer-events:none;background:radial-gradient(circle at 34% 22%,rgba(255,255,255,.26),transparent 46%);box-shadow:inset 0 0 0 2px rgba(255,220,140,.55),inset 0 6px 22px rgba(0,0,0,.42)}
.rl-luz circle{fill:#8a6a3a}.rl-luz .a circle,.rl-luz .b circle{fill:#fff3c4}.rl-luz .b{opacity:.18}.rl-roda.anda .rl-luz .a{animation:rlp .34s steps(1) infinite}.rl-roda.anda .rl-luz .b{animation:rlp .34s steps(1) -.17s infinite}.rl-roda.festa .rl-luz .a{animation:rlp .2s steps(1) 9}.rl-roda.festa .rl-luz .b{animation:rlp .2s steps(1) -.1s 9}.rl-roda.dorme .rl-luz .a{opacity:.18}@keyframes rlp{0%{opacity:1}50%{opacity:.12}}
.rl-roda>u{position:absolute;left:50%;top:-3.2%;width:13%;height:16%;margin-left:-6.5%;transform-origin:50% 26%;z-index:2}.rl-roda>u svg{display:block;width:100%;height:100%;overflow:visible}
.rl-roda>i{position:absolute;inset:39.5%;z-index:1;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 42% 30%,#fff0b8,#ffc23c 48%,#e5791d);box-shadow:0 0 0 4px #7a3b12,0 0 0 8px #ffce5c,0 4px 14px rgba(0,0,0,.55)}.rl-roda>i svg{width:64%;height:64%}.rl-roda.pronta>i{animation:rlc 1.6s ease-in-out infinite}@keyframes rlc{50%{transform:scale(1.09)}}
.sheet.roleta.chove{overflow:hidden!important}.rl-conf{position:absolute;inset:0;pointer-events:none;z-index:3}.rl-conf b{position:absolute;left:50%;top:50%;width:9px;height:14px;margin:-7px;border-radius:2px;opacity:0;animation:rlf var(--d) cubic-bezier(.12,.7,.35,1) both}@keyframes rlf{0%{opacity:1;transform:translate(0,0) rotate(0) scale(.4)}55%{opacity:1;transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1)}100%{opacity:0;transform:translate(calc(var(--x)*1.12),calc(var(--y) + 130px)) rotate(calc(var(--r)*1.8)) scale(.9)}}
.rl-dias{margin-top:12px}.rl-dias>div{display:flex;align-items:center;gap:10px}.rl-dias>div .chama{width:54px;height:54px;flex:none;transform-origin:50% 90%}.rl-dias>div>b{font:400 52px/1 var(--sign);font-variant-numeric:tabular-nums}.rl-dias>div>span{font-size:20px;line-height:1.05;font-weight:700}.rl-dias>div>span small{display:block;margin-top:3px;font-size:15.5px;font-weight:600;opacity:.8}.rl-dias>div>em{margin-left:auto;display:flex;gap:4px;font-style:normal}.rl-dias>div>em i{width:26px;height:26px;color:rgba(247,241,227,.22)}.rl-dias>div>em i.on{color:#5fd4e2}.rl-dias>div>em svg{display:block;width:100%;height:100%}
.rl-dias:not(.apagada) .chama .meio{animation:rlm 1.3s ease-in-out infinite}@keyframes rlm{50%{transform:scale(.84,1.12)}}.rl-dias.sobe>div .chama{animation:rls .85s cubic-bezier(.2,1.5,.4,1)}@keyframes rls{0%{transform:scale(.55)}45%{transform:scale(1.35) rotate(-6deg)}}.rl-dias.sobe>div>b{animation:rlg .5s cubic-bezier(.2,1.6,.4,1)}
.rl-dias ol{list-style:none;margin:10px 0 0;padding:0;display:grid;grid-template-columns:repeat(7,1fr);gap:6px;max-width:380px}.rl-dias li{display:grid;justify-items:center;gap:3px;font:700 14px/1 var(--ui);color:rgba(247,241,227,.75)}.rl-dias li i{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(247,241,227,.12);color:rgba(247,241,227,.4)}.rl-dias li svg{width:62%;height:62%}.rl-dias li.ok i{background:#f0652f;color:#fff}.rl-dias li.guardado i{background:#147f90;color:#dffaff}.rl-dias li.hoje{color:#fff}.rl-dias li.hoje i{box-shadow:0 0 0 3px #ffc93c}.rl-dias li.prenda i{background:none;box-shadow:inset 0 0 0 2.5px #ffc93c;color:#ffc93c}.rl-dias.sobe li.hoje i{animation:rlg .5s cubic-bezier(.2,1.6,.4,1)}
.rl-meta{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:2px 10px;margin-top:11px;font-size:16.5px;line-height:1.2;max-width:460px}.rl-meta>i{grid-row:1/3;width:26px;height:26px;color:#ffc93c}.rl-meta>i svg{display:block;width:100%;height:100%}.rl-meta em{font-style:normal;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap;opacity:.9}.rl-meta u{grid-column:2/4;height:7px;border-radius:9px;background:rgba(247,241,227,.17);overflow:hidden;text-decoration:none}.rl-meta u b{display:block;height:100%;border-radius:9px;background:#ffc93c;transform-origin:0 50%}.rl-meta.feito em{color:#7fe3a1}.rl-meta.feito u b{background:#7fe3a1}.rl-meta.feito>i{color:#7fe3a1}
.rl-diz{margin-top:12px;font-size:17.5px;line-height:1.26;align-self:end}.rl-diz strong{display:block;font:400 36px/1.05 var(--sign);color:#ffc93c;font-variant-numeric:tabular-nums}.rl-diz.ganhou strong{animation:rlg .5s cubic-bezier(.2,1.6,.4,1) both}@keyframes rlg{from{transform:scale(.5);opacity:0}}.rl-diz .mais{width:fit-content;margin-top:7px;padding:4px 10px 5px;border-radius:8px;background:#ffc93c;color:#1c1410;font-size:16.5px;font-weight:700}.rl-diz.ganhou .mais{animation:rlg .5s .35s cubic-bezier(.2,1.6,.4,1) both}
@media(max-height:640px){body:not(.toque) .sheet.roleta .rl-dias>div>b{font-size:42px}body:not(.toque) .sheet.roleta .rl-dias>div .chama{width:42px;height:42px}}
.toque #nmenu .sheet.roleta{padding:11px 18px 12px;overflow:auto;gap:0 20px}.toque .sheet.roleta>.corpo>.rl-roda{--l:min(350px,45vw,calc(var(--alt,100vh) - 48px))}.toque .rl-dias{margin-top:3px}.toque .rl-dias>div{gap:7px}.toque .rl-dias>div .chama{width:34px;height:34px}.toque .rl-dias>div>b{font-size:34px}.toque .rl-dias>div>span{font-size:16px}.toque .rl-dias>div>span small{display:inline;font-size:13.5px;margin-left:7px}.toque .rl-dias>div>em i{width:20px;height:20px}.toque .rl-dias ol{margin-top:5px;gap:4px;max-width:300px}.toque .rl-dias li{font-size:12px;gap:2px}.toque .rl-dias li i{width:24px;height:24px}
.toque .rl-meta{margin-top:6px;font-size:14px;gap:1px 8px;max-width:none}.toque .rl-meta>i{width:21px;height:21px}.toque .rl-meta u{height:5px}.toque .rl-diz{margin-top:6px;font-size:14.5px;line-height:1.2}.toque .rl-diz strong{font-size:25px}.toque .rl-diz .mais{font-size:13.5px;margin-top:3px;padding:2px 8px 3px}.toque .sheet.roleta nav{margin-top:8px}.toque .sheet.roleta nav button{min-height:42px;padding-top:6px;padding-bottom:6px}.toque .sheet.roleta .sub2{font-size:14px;margin-top:2px}.toque .sheet.roleta h2{font-size:25px}
@media(min-height:372px) and (min-width:760px){.toque .rl-dias>div .chama{width:42px;height:42px}.toque .rl-dias>div>b{font-size:42px}.toque .rl-dias>div>span{font-size:18px}.toque .rl-dias>div>span small{font-size:14.5px}.toque .rl-dias>div>em i{width:24px;height:24px}.toque .rl-dias ol{max-width:340px;margin-top:7px}.toque .rl-dias li{font-size:13px}.toque .rl-dias li i{width:27px;height:27px}.toque .rl-meta{margin-top:8px;font-size:15.5px}.toque .rl-meta>i{width:24px;height:24px}.toque .rl-diz{font-size:16px}.toque .rl-diz strong{font-size:32px}.toque .rl-diz .mais{font-size:15px}}
@media(max-width:720px){.toque .rl-dias>div>span small{display:none}.toque .rl-dias>div>em{margin-left:6px}.toque .rl-dias>div>span{white-space:nowrap}}
@media(max-height:350px){.toque .sheet.roleta .sub2,.toque .rl-diz .esc{display:none}.toque .rl-dias li{font-size:11px}.toque .rl-dias li i{width:21px;height:21px}}
@media(max-width:620px) and (orientation:portrait){#nmenu .sheet.roleta{grid-template-columns:1fr;grid-template-rows:none;overflow:auto}.sheet.roleta>*,.sheet.roleta>.corpo>*{grid-column:1}.sheet.roleta>.corpo>.rl-roda{grid-row:auto;justify-self:center;--l:min(300px,74vw);margin-top:14px}}
#t-eu>.fogo{flex:none;margin-left:auto;display:flex;align-items:center;gap:3px;font:400 25px/1 var(--sign);font-variant-numeric:tabular-nums}#t-eu>.fogo .chama{width:25px;height:25px}.gentes .pessoa strong i.dias{display:inline-flex;align-items:center;gap:1px;background:none;color:#ffd98a;padding:0;font-variant-numeric:tabular-nums}.gentes .pessoa strong i.dias .chama{width:15px;height:15px;background:none;padding:0;margin:0}
@media(prefers-reduced-motion:reduce){.sheet.roleta *,.sheet.roleta{animation:none!important}}`;

// ---------- O desenho ----------
const LETRA = '"Saira Condensed","Arial Narrow",Arial,sans-serif';
// A roda, desenhada uma vez; depois só se roda a tela inteira. sai: a fatia que saiu fica acesa e as outras apagam-se
export function pinta(c, valor = i => FATIAS[i].kz, sai = -1) {
  const R = c.width / 2, C = c.getContext('2d'), a = PI * 2 / FATIAS.length; C.setTransform(1, 0, 0, 1, 0, 0); C.clearRect(0, 0, c.width, c.height); C.translate(R, R);
  FATIAS.forEach((f, i) => {
    C.save(); C.rotate(i * a); C.beginPath(); C.moveTo(0, 0); C.arc(0, 0, R * 0.995, -PI / 2 - a / 2, -PI / 2 + a / 2); C.closePath(); const G = C.createRadialGradient(0, 0, R * 0.16, 0, 0, R); G.addColorStop(0, f.esc); G.addColorStop(0.62, f.cor); G.addColorStop(1, f.cor); C.fillStyle = G; C.fill(); C.lineWidth = R * 0.014; C.strokeStyle = 'rgba(255,226,160,.8)'; C.stroke();
    C.fillStyle = C.strokeStyle = f.tinta; C.textAlign = 'center'; C.textBaseline = 'middle'; const t = (s, y, px) => { C.font = `800 ${R * px}px ${LETRA}`; C.fillText(s, 0, -R * y); };
    if (f.kz) { t(KZ(valor(i)), 0.775, 0.15); t('Kz', 0.645, 0.09); } else { if (f.id === 'dobro') t('×2', 0.785, 0.18); else { const k = R * 0.0092; C.save(); C.translate(-12 * k, -R * 0.79 - 12 * k); C.scale(k, k); C.lineWidth = f.id === 'outra' ? 2.8 : 1; C.lineJoin = C.lineCap = 'round'; const P = new Path2D(ICO[f.id]); if (f.id === 'outra') C.stroke(P); else C.fill(P, 'evenodd'); C.restore(); } t(f.t, 0.638, 0.079); }
    if (sai >= 0 && sai !== i) { C.beginPath(); C.moveTo(0, 0); C.arc(0, 0, R, -PI / 2 - a / 2, -PI / 2 + a / 2); C.closePath(); C.fillStyle = 'rgba(8,22,29,.62)'; C.fill(); } C.restore();
  });
  if (sai >= 0) { C.save(); C.rotate(sai * a); C.beginPath(); C.moveTo(0, 0); C.arc(0, 0, R * 0.98, -PI / 2 - a / 2, -PI / 2 + a / 2); C.closePath(); C.lineWidth = R * 0.034; C.lineJoin = 'round'; C.strokeStyle = '#fff6de'; C.stroke(); C.restore(); }
  /* os pinos que batem na seta, um em cada risca */ for (let i = 0; i < N; i++) { const b = (i + 0.5) * a, x = sin(b) * R * 0.955, y = -cos(b) * R * 0.955; C.beginPath(); C.arc(x, y + R * 0.008, R * 0.026, 0, PI * 2); C.fillStyle = 'rgba(0,0,0,.4)'; C.fill(); C.beginPath(); C.arc(x, y, R * 0.022, 0, PI * 2); C.fillStyle = '#ffeec2'; C.fill(); }
}
// O aro, que não roda: triângulos como os dos panos do sul, em preto, vermelho e amarelo
function aro(c) {
  const R = c.width / 2, C = c.getContext('2d'), N = 48; C.translate(R, R); C.fillStyle = '#17100c'; C.beginPath(); C.arc(0, 0, R, 0, PI * 2); C.fill();
  for (let i = 0; i < N; i++) { const b = i * PI * 2 / N, d = PI / N, p = (r, x) => [sin(x) * r * R, -cos(x) * r * R]; for (const [cor, A] of [[i & 1 ? '#c8391f' : '#ffc93c', [p(0.985, b - d), p(0.985, b + d), p(0.915, b)]], ['#fff1d0', [p(0.893, b), p(0.893, b + d * 2), p(0.925, b + d)]]]) { C.fillStyle = cor; C.beginPath(); A.forEach((q, k) => C[k ? 'lineTo' : 'moveTo'](...q)); C.closePath(); C.fill(); } }
  for (const [r, w, cor] of [[0.992, 0.016, '#ffce5c'], [0.885, 0.02, '#ffce5c'], [0.872, 0.012, '#7a3b12']]) { C.beginPath(); C.arc(0, 0, R * r, 0, PI * 2); C.lineWidth = R * w; C.strokeStyle = cor; C.stroke(); }
}
const LUZES = (() => { const L = [[], []]; for (let i = 0; i < N * 2; i++) { const b = (i + 0.5) * PI / N; L[i & 1].push(`<circle cx="${(50 + sin(b) * 47).toFixed(2)}" cy="${(50 - cos(b) * 47).toFixed(2)}" r="1.35"/>`); } return `<g>${L.flat().join('')}</g><g class="a">${L[0].join('')}</g><g class="b">${L[1].join('')}</g>`; })();
const SETA = '<svg viewBox="0 0 40 50" aria-hidden="true"><path d="M20 49 6.500 22A15 15 0 1 1 33.500 22z" fill="rgba(0,0,0,.35)" transform="translate(0 2)"/><path d="M20 48 6.500 21A15 15 0 1 1 33.500 21z" fill="#fff1d0" stroke="#7a3b12" stroke-width="2.500" stroke-linejoin="round"/><circle cx="20" cy="14" r="6" fill="#c8391f"/></svg>';
const SOL = '<svg viewBox="0 0 24 24" fill="none" stroke="#5a2a0c" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path fill="#5a2a0c" stroke="none" d="M6.500 15.500a5.500 5.500 0 0 1 11 0z"/><path d="M3 19h18M12 3.500v2.500M4.500 7.500 6.300 9M19.500 7.500 17.700 9"/></svg>';
const icone = (C, t) => { const R = t / 2, k = ['#e8622a', '#17566f', '#ffd257', '#1a93a6', '#e8622a', '#17566f', '#ffd257', '#1a93a6']; C.fillStyle = '#17100c'; C.fillRect(0, 0, t, t); k.forEach((c, i) => { C.beginPath(); C.moveTo(R, R); C.arc(R, R, R * 0.8, i * PI / 4 - PI / 8, (i + 1) * PI / 4 - PI / 8); C.closePath(); C.fillStyle = c; C.fill(); C.lineWidth = t * 0.012; C.strokeStyle = '#ffe2a0'; C.stroke(); }); C.beginPath(); C.arc(R, R, R * 0.26, 0, PI * 2); C.fillStyle = '#ffc23c'; C.fill(); C.lineWidth = t * 0.035; C.strokeStyle = '#7a3b12'; C.stroke(); C.beginPath(); C.moveTo(R * 0.8, R * 0.06); C.lineTo(R * 1.2, R * 0.06); C.lineTo(R, R * 0.44); C.closePath(); C.fillStyle = '#fff1d0'; C.fill(); C.lineWidth = t * 0.02; C.stroke(); };
const ESCALA = [62, 64, 67, 69, 71, 74, 76, 79];

export default class Ofensiva {
  constructor(g) {
    this.g = g; this.t = 0; this.zera(); const n = g.n; n.estilo('ofensiva', CSS); n.app({ id: 'roleta', nome: 'Roleta', ordem: 2.5, icone, conta: () => this.roda, directo: () => { n.m.telemovel?.fecha(); this.abre(); } });
    for (const D of DESAFIOS) if (D.ev) n.ouve(D.ev, () => { if (this.dentro && this.desafio === D && !this.f) this.b++; });
    n.ouve('comeca', () => {
      /* quem está a começar agora primeiro joga; quem volta vê-a assim que assenta */ this.esp = g.missions?.done > 0 || (n.m.perfil?.c?.pe || 0) > 300 ? 6 : 90; this.vista = false; this.t = 0; const r = this.entrega(); if (r) n.daqui(8, () => g.avisos?.poe({ k: 'feito', t: r.t, txt: 'Da tua última volta na roleta' })); if (this.b < 0) this.b = this.valorDe(); this.ve(); this.dentro = true;
    });
  }
  // d: último dia em que se entrou; n: dias seguidos; m: o máximo; e: escudos; roda: voltas por dar; por: prémio sorteado e por entregar; mk/me: prendas
  // de dias redondos por entregar; dob: segundos que faltam do kumbu a dobrar; v: voltas dadas; H/G: os últimos 28 dias, um por bit (o 0 é o dia d), com
  // os que se entrou e os que um escudo guardou; b: por onde ia a conta do desafio quando o dia começou (ou quantas vezes já aconteceu); f: desafio feito;
  // rq: a ofensiva que ontem se apagou e que o desafio de hoje ainda acende
  zera() { this.d = this.n = this.m = this.e = this.roda = this.mk = this.me = this.dob = this.v = this.H = this.G = this.b = this.f = this.rq = this.bol = 0; this.por = null; this.nota = ''; this.dentro = false; this.esp = 6; this.vista = false; this.festa = 0; }
  guarda() { return this.d ? { d: this.d, n: this.n, m: this.m, e: this.e, r: this.roda, p: this.por, ...(this.por && { w: N }), ...(this.bol && { t: this.bol }), k: this.mk, x: this.me, b: round(this.dob), v: this.v, h: this.H, g: this.G, c: round(this.b), f: this.f, q: this.rq } : undefined; }
  carrega(o) {
    this.zera(); if (!o || !(o.d > 0)) return; const i = (v, a, b) => (Number.isFinite(v) ? clamp(floor(v), a, b) : a); this.d = i(o.d, 0, 1e6); this.n = i(o.n, 1, 9999); this.m = max(this.n, i(o.m, 0, 9999)); this.e = i(o.e, 0, ESCUDOS); this.roda = i(o.r, 0, VOLTAS); this.mk = i(o.k, 0, 1e5); this.me = i(o.x, 0, 1); this.dob = i(o.b, 0, DOBRO); this.v = i(o.v, 0, 1e6); this.bol = i(o.t, 0, 9); { const k = o.w === N ? o.p?.i : ANTES[o.p?.i]; this.por = FATIAS[k] ? { i: k, kz: i(o.p.kz, 0, 1e5) } : null; }
    /* jogo de antes do calendário: os dias seguidos foram todos com entrada */ this.H = Number.isFinite(o.h) ? i(o.h, 1, VEZES28) | 1 : 2 ** min(28, this.n) - 1; this.G = i(o.g, 0, VEZES28); this.f = i(o.f, 0, 1); this.rq = i(o.q, 0, 9999); this.b = Number.isFinite(o.c) ? max(0, o.c) : -1;
  }

  // ---------- Os dias ----------
  // O dia de Luanda, pela hora que o servidor acertou
  get agora() { return (this.g.comum?.agora ?? Date.now()) + 36e5; }
  get hoje() { return floor(this.agora / DIA); }
  get falta() { return DIA - this.agora % DIA; }
  // Dia novo? Conta-o, gasta os escudos dos dias em falta e abre a roleta. Relógio atrasado não apaga nada nem dá voltas a mais
  ve() {
    const h = this.hoje; if (h <= this.d) { if (this.d > h + 1) this.d = h; return false; } const f = this.d ? h - this.d - 1 : 0, guardou = this.d && f && f <= this.e; this.nota = ''; this.rq = 0; this.H = (f > 26 ? 1 : this.H * 2 ** (f + 1) % 2 ** 28 + 1) || 1; this.G = f > 26 ? 0 : this.G * 2 ** (f + 1) % 2 ** 28 + (guardou ? 2 ** (f + 1) - 2 : 0); const antes = this.n;
    if (!this.d) this.n = 1; else if (f <= this.e) { this.e -= f; this.n++; if (f) this.nota = `Faltaste ${dias(f)}: ${f === 1 ? 'o escudo guardou' : 'os escudos guardaram'} a tua ofensiva.`; } else { if (this.n > 2) { if (f <= 3) this.rq = this.n; this.nota = this.rq ? `A ofensiva de ${this.n} dias apagou-se. Faz o desafio de hoje e volta a acender.` : `A ofensiva de ${this.n} dias acabou. Hoje começa outra.`; } this.n = 1; }
    this.d = h; this.m = max(this.m, this.n); this.roda = min(VOLTAS, this.roda + 1); this.f = 0; this.b = this.valorDe(); this.festa = this.n > antes ? this.n : 0; this.premeia(); this.g.save?.(); return true;
  }
  premeia() { const p = marco(this.n); if (p) { this.mk += p[0]; if (p[1]) this.me = 1; } }
  // Cada dia seguido vale mais 10 % no dinheiro da roleta, até ao décimo
  valor(i) { return round(FATIAS[i].kz * (1 + 0.1 * (clamp(this.n, 1, 10) - 1)) / 50) * 50; }
  get vezes() { return this.dob > 0 ? 2 : 1; }
  // Como está um dia do calendário: 'ok', 'guardado', 'nao', 'futuro'
  dia(k) { const a = this.d - k; return a < 0 ? 'futuro' : a > 27 ? 'nao' : floor(this.H / 2 ** a) % 2 ? 'ok' : floor(this.G / 2 ** a) % 2 ? 'guardado' : 'nao'; }

  // ---------- O desafio do dia ----------
  get desafio() { return DESAFIOS[this.n < 2 && !this.rq ? 0 : this.d % DESAFIOS.length]; }
  // O desafio de outro dia: serve às tarefas de js/mod/hoje.js, que nunca tratam do mesmo assunto
  desafioDe(d) { return d === this.d ? this.desafio : DESAFIOS[d % DESAFIOS.length]; }
  valorDe() { const D = this.desafio, g = this.g, c = g.n.m.perfil?.c; if (!D || D.ev || !c) return 0; try { return D.v(g, c, g.stats || {}) || 0; } catch { return 0; } }
  get feito() { const D = this.desafio; return this.f ? D.q : clamp(D.ev ? this.b : this.valorDe() - this.b, 0, D.q); }
  // Cumprido: mais uma volta, e a ofensiva que se tinha apagado volta a acender
  cumpre() {
    if (this.f || !this.d) return false; const g = this.g, q = this.rq; this.f = 1; this.roda = min(VOLTAS + 1, this.roda + 1); let txt = 'Tens mais uma volta na roleta'; if (q) { this.n = q + 1; this.m = max(this.m, this.n); this.rq = 0; this.nota = ''; this.festa = this.n; this.premeia(); txt = `A tua ofensiva voltou: ${dias(this.n)} seguidos`; } g.avisos?.poe({ k: 'feito', t: 'Desafio do dia feito', txt, som: () => g.audio.success?.(), toca: () => this.abre() }); g.save?.(); return true;
  }

  // ---------- A volta ----------
  sorteia(x = random()) { if (!(this.roda > 0)) return null; let s = x * FATIAS.reduce((a, f) => a + f.p, 0), i = 0; while (i < FATIAS.length - 1 && (s -= FATIAS[i].p) >= 0) i++; this.roda--; this.v++; this.por = { i, kz: FATIAS[i].kz ? this.valor(i) : 0 }; this.g.save?.(); return this.por; }
  // Entrega o que saiu e as prendas dos dias redondos que estavam à espera. Devolve o que se há-de dizer
  entrega() {
    const P = this.por, g = this.g, n = g.n; if (!P) return null; this.por = null; const f = FATIAS[P.i], r = { i: P.i, kz: 0, t: '', d: '', mais: '' };
    if (f.kz) { r.kz = P.kz; r.t = `+${fmtKz(P.kz)}`; r.d = this.mk ? '' : 'Já está no teu bolso.'; n.recebe(P.kz, null, true); }
    else if (f.id === 'dobro') { this.dob = DOBRO; r.t = 'Kumbu a dobrar'; r.d = '10 minutos: missões, biscates e corridas rendem o dobro.'; }
    else if (f.id === 'escudo') { if (this.e < ESCUDOS) { this.e++; r.t = 'Mais um escudo'; r.d = 'Se faltares um dia, a tua ofensiva não se perde.'; } else { n.recebe(2000, null, true); r.kz = 2000; r.t = `+${fmtKz(2000)}`; r.d = 'Já tinhas os dois escudos: ficas com o valor.'; } }
    else if (f.id === 'colete') { const A = n.m.armas; g.vida?.come?.(100); A?.poeColete?.(max(1, A.col?.n || 0)); r.t = 'Colete e saúde'; r.d = 'Colete novo por baixo da roupa e a saúde em cheio.'; }
    else if (f.id === 'roupa') this.daRoupa(r);
    else if (f.id === 'boleia') { this.bol = min(9, this.bol + BOLEIAS); r.t = `${BOLEIAS} viagens pagas`; r.d = 'Pede carro no Bazei ou no VemSó: estas são oferta.'; }
    else if (f.id === 'folego') { g.player.energia = max(0, g.player.energia || 0) + 600; g.player.stam = 1; r.t = 'Pernas de aço'; r.d = '10 minutos a correr sem te cansares.'; }
    else if (f.id === 'surpresa') this.abreCaixa(r);
    else { this.roda++; r.t = 'Outra vez!'; r.d = 'Tens mais uma volta.'; }
    if (this.mk) { r.mais = `Prenda dos ${dias(this.n)}: +${fmtKz(this.mk)}${this.me ? ' e um escudo' : ''}`; n.recebe(this.mk, null, true); if (this.me) this.e = min(ESCUDOS, this.e + 1); this.mk = this.me = 0; } g.save?.(); return r;
  }

  // Uma peça de roupa que ainda não se tem, ou o dinheiro dela
  daRoupa(r, lim = 12000) {
    const n = this.g.n, F = n.m.perfil, L = (F?.roupas || []).filter(p => p.parte !== 'conjunto' && p.preco <= lim && p.id !== 'cima.banho' && !F.tem(p.id)), p = L[floor(random() * L.length)]; if (p && F.da(p.id, true)) { r.t = p.nome; r.d = 'É roupa nova: já está no teu guarda-roupa.'; return; }
    r.kz = 3000; r.t = `+${fmtKz(3000)}`; r.d = 'Já tens a roupa toda: ficas com o valor.'; n.recebe(3000, null, true);
  }
  // A caixa surpresa: um carro usado, um conjunto de roupa inteiro ou dinheiro a sério
  abreCaixa(r, x = random()) {
    const g = this.g, n = g.n, F = n.m.perfil, T = n.m.frota; if (x < 0.25 && T && !T.minhas?.some(e => (e.v?.kind || e.f?.t) === CARRO) && T.entrega(CARRO)) { r.t = 'Um carro para ti!'; r.d = 'Está estacionado aqui perto, com um C no mapa. É velho, mas pega.'; return; }
    if (x < 0.55) { const L = (F?.roupas || []).filter(p => p.parte === 'conjunto' && p.id !== 'conj.praia' && !F.tem(p.id)), p = L[floor(random() * L.length)]; if (p && F.da(p.id, true)) { r.t = p.nome; r.d = 'Um conjunto de roupa inteiro, já no teu guarda-roupa.'; return; } }
    r.kz = 10000; r.t = `+${fmtKz(10000)}`; r.d = 'A caixa vinha cheia de kumbu.'; n.recebe(10000, null, true);
  }
  // Uma viagem de aplicação chegou ao fim: gasta uma das que a roleta deu. Devolve quantas ainda há, ou -1 se não havia nenhuma
  boleia() { return this.bol > 0 ? --this.bol : -1; }

  // ---------- No ecrã ----------
  abre() {
    const g = this.g, n = g.n; if (g.state !== 'play' || this.h) return; this.vista = true; this.ve(); const calmo = !!globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches, E = { ang: 0, vai: 0, raf: 0, r: null, T: [], calmo }, daqui = (ms, f) => E.T.push(setTimeout(() => { if (this.h === h) f(); }, ms));
    const h = this.h = n.painel({
      titulo: 'Roleta do dia', classe: 'roleta', voltar: 'Fechar', sub: () => this.quando(),
      constroi: (c, h) => { h.W = this.fazRoda(h, E); h.D = el('div', 'rl-dias'); h.P = el('div', 'rl-meta'); h.Q = el('div', 'rl-meta'); h.x = el('div', 'rl-diz'); h.x.setAttribute('aria-live', 'polite'); c.append(h.W, h.D, h.P, h.Q, h.x); this.escreve(h, E); },
      fim: () => { cancelAnimationFrame(E.raf); E.T.forEach(clearTimeout); clearInterval(E.i); this.h = null; this.festa = 0; const x = this.entrega(); /* fechou com a roda ainda a andar: o prémio é na mesma de quem jogou */ if (x) g.avisos?.poe({ k: 'feito', t: x.t, txt: x.mais || x.d }); },
    }); h.E = E; h.daqui = daqui;
    const b = h.b = el('button', 'go', 'Rodar'); b.type = 'button'; b.onclick = () => this.lanca(h, E); h.nav.prepend(b); const H = n.m.hoje; if (H) { const q = h.b2 = el('button', '', 'O teu dia'); q.type = 'button'; q.onclick = () => { n.fechaPilha(); H.abre(); }; h.nav.prepend(q); } this.escreve(h, E); if (!g.input.touch.on && !b.hidden) b.focus({ preventScroll: true }); E.i = setInterval(() => { const s = h.folha.querySelector('.sub2'), t = this.quando(); if (s && s.textContent !== t) s.textContent = t; if (!E.vai && this.desafio && h.qf !== floor(this.feito)) this.meta2(h); }, 1000);
    /* dia novo: o número sobe à vista, e o dia de hoje acende-se */ if (this.festa > 1 && !calmo) { const N = this.festa, B = h.D.querySelector('b'), L = h.D.querySelector('.hoje'); B.textContent = N - 1; L?.classList.remove('ok'); daqui(650, () => { B.textContent = this.n; L?.classList.add('ok'); h.D.classList.add('sobe'); g.audio.nota?.('mr', 69, 0.3); g.audio.nota?.('ks', 81, 0.28, 0.09); }); daqui(1700, () => h.D.classList.remove('sobe')); } this.festa = 0;
  }
  quando() { if (this.roda > 1) return `Tens ${this.roda} voltas grátis`; if (this.roda || this.por) return 'Uma volta grátis por cada dia que entras'; const m = max(1, round(this.falta / 6e4)), H = floor(m / 60); return `A próxima volta abre daqui a ${H ? `${H} h ${String(m % 60).padStart(2, '0')}` : `${m} min`}`; }
  // A roda: o aro parado, a tela que gira, a seta e o meio. Também se lança com o dedo ou com o rato
  fazRoda(h, E) {
    const W = el('div', 'rl-roda'), L = min(960, round(440 * min(2, globalThis.devicePixelRatio || 1))), A = document.createElement('canvas'), q = h.q = document.createElement('canvas'), l = el('div'), u = h.u = el('u'), s = el('i'); A.width = A.height = L; aro(A); q.className = 'gira'; q.width = q.height = round(L * 0.876); pinta(q, i => this.valor(i), E.r ? E.r.i : -1); q.setAttribute('role', 'img'); q.setAttribute('aria-label', 'Roleta com doze prémios'); q.style.transform = `rotate(${E.ang}deg)`;
    l.innerHTML = `<svg class="rl-luz" viewBox="0 0 100 100" aria-hidden="true">${LUZES}</svg>`; u.innerHTML = SETA; s.innerHTML = SOL; W.append(A, l.firstChild, q, s, u); let D = null; const ang = e => { const r = W.getBoundingClientRect(); return atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / PI; };
    W.onpointerdown = e => { if (E.vai || !this.roda || e.button > 0) return; D = { a: ang(e), t: performance.now(), v: 0, s: 0 }; try { W.setPointerCapture(e.pointerId); } catch { /* o dedo já saiu */ } };
    W.onpointermove = e => { if (!D || E.vai) return; const a = ang(e), T = performance.now(), d = ((a - D.a + 540) % 360) - 180, dt = max(1, T - D.t); D.a = a; D.t = T; D.s += abs(d); D.v += (d / dt * 1000 - D.v) * min(1, dt / 45); this.gira(h, E, E.ang + d); };
    W.onpointerup = W.onpointercancel = e => { const q = D; D = null; if (!q || E.vai || e.type === 'pointercancel') return; const v = performance.now() - q.t > 90 ? 0 : q.v; if (abs(v) > 90) this.lanca(h, E, clamp(v, -2600, 2600)); else if (q.s < 7) this.lanca(h, E); }; return W;
  }
  // Põe a roda num ângulo; ao passar cada pino a seta salta e ouve-se uma nota
  gira(h, E, a) {
    const g = this.g, k = floor(a / PASSO + 0.5), T = performance.now(); if (E.k === undefined) E.k = floor(E.ang / PASSO + 0.5); if (k !== E.k) { E.dedo = k > E.k ? -24 : 24; E.k = k; const d = T - (E.tt || 0); if (d > 42) { E.tt = T; E.nt = (E.nt || 0) + 1; if (!g.audio.nota?.('ks', ESCALA[E.nt % 8], 0.16)) g.audio.tone?.(1500, 1150, 0.028, 0.05, 'triangle'); if (d > 95) g.input.treme?.(0.04); } } E.ang = a; h.q.style.transform = `rotate(${a.toFixed(2)}deg)`; h.u.style.transform = `rotate(${(E.dedo || 0).toFixed(1)}deg)`; E.dedo = (E.dedo || 0) * 0.8;
  }
  // v: graus por segundo com que o dedo a largou; sem isso, a mão do botão
  lanca(h, E, v = 0) {
    if (E.vai || !this.roda || this.h !== h) return; const g = this.g; if (E.r) { E.r = null; pinta(h.q, i => this.valor(i)); } const P = this.sorteia(); E.vai = 1; this.escreve(h, E); h.W.classList.remove('festa'); E.ang %= 360; E.k = undefined;
    const s = v < 0 ? -1 : 1, a0 = E.ang - (v || E.calmo ? 0 : 13), alvo = -P.i * PASSO + (random() - 0.5) * PASSO * 0.72, d = (s * (alvo - a0) % 360 + 360) % 360 + 360 * (v ? clamp(round(abs(v) / 260), 3, 8) : 5), X = 3.3, D = E.calmo ? 350 : v ? clamp(X * d / abs(v) * 1000, 3200, 6400) : 4700, R = v || E.calmo ? 0 : 230, i0 = E.ang; let t0 = 0;
    const anda = T => {
      if (this.h !== h) return; t0 ||= T; const t = T - t0; if (t < R) { this.gira(h, E, i0 - 13 * sin(t / R * PI / 2)); E.raf = requestAnimationFrame(anda); return; } const k = clamp((t - R) / D, 0, 1); this.gira(h, E, a0 + s * d * (1 - (1 - k) ** X)); if (k < 1) { E.raf = requestAnimationFrame(anda); return; }
      E.vai = 0; h.u.style.transform = ''; const r = E.r = this.entrega(); if (r) pinta(h.q, i => this.valor(i), r.i); h.W.classList.add('festa'); const grande = r && (GRANDE(FATIAS[r.i]) || r.mais); if (grande || r?.kz >= 1500) g.audio.success?.(); else g.audio.ui?.(1); g.input.treme?.(grande ? 1 : 0.4); this.escreve(h, E); if (!E.calmo) { this.papeis(h, grande ? 46 : 24); if (r?.kz) this.contaKz(h, r); } if (!g.input.touch.on) (this.roda ? h.b : h.nav.lastChild).focus({ preventScroll: true });
    }; E.raf = requestAnimationFrame(anda);
  }
  papeis(h, n) { const W = el('div', 'rl-conf'), C = ['#ffc93c', '#e8622a', '#1a93a6', '#fff1d0', '#c8391f']; for (let i = 0; i < n; i++) { const b = el('b'), a = random() * PI * 2, r = 110 + random() * 170; b.style.cssText = `background:${C[i % 5]};--x:${round(cos(a) * r)}px;--y:${round(sin(a) * r - 40)}px;--r:${round(random() * 720 - 360)}deg;--d:${(1.1 + random() * 0.8).toFixed(2)}s`; W.append(b); } h.W.append(W); h.folha.classList.add('chove'); h.daqui(2100, () => { W.remove(); if (!h.W.querySelector('.rl-conf')) h.folha.classList.remove('chove'); }); }
  // O dinheiro a subir até ao que saiu
  contaKz(h, r) { const s = h.x.querySelector('strong'), t0 = performance.now(), D = 750; if (!s) return; const f = () => { if (!s.isConnected) return; const k = clamp((performance.now() - t0) / D, 0, 1); s.textContent = k < 1 ? `+${fmtKz(round(r.kz * (1 - (1 - k) ** 2) / 50) * 50)}` : r.t; if (k < 1) requestAnimationFrame(f); }; f(); }
  // Tudo o que está escrito ao lado da roda. A roda não se refaz: só muda de estado
  escreve(h, E) {
    const r = E.r, n = this.n, D = h.D, a = el('div'), o = el('ol'), W = h.W, tx = el('span', '', n === 1 ? 'dia seguido' : 'dias seguidos'), S = el('em'); W.classList.toggle('dorme', !this.roda && !r && !E.vai); W.classList.toggle('pronta', this.roda > 0 && !E.vai); W.classList.toggle('anda', E.vai > 0);
    D.textContent = ''; D.classList.toggle('apagada', this.rq > 0); if (this.m > n) tx.append(el('small', '', `Recorde: ${this.m}`)); for (let i = 0; i < ESCUDOS; i++) { const e = el('i', i < this.e ? 'on' : ''); e.innerHTML = svg('escudo'); S.append(e); } S.title = `Escudos guardados: ${this.e} de ${ESCUDOS}. Cada um guarda a ofensiva num dia em que faltes`; S.setAttribute('aria-label', S.title); a.append(chama(n), el('b', '', String(n)), tx, S);
    const s0 = this.d - (this.d + 3) % 7; 'STQQSSD'.split('').forEach((L, i) => { const k = s0 + i, e = this.dia(k), p = e === 'futuro' && marco(n + k - this.d), li = el('li', (p ? 'prenda' : e) + (k === this.d ? ' hoje' : '')), c = el('i'); c.innerHTML = p ? svg('prenda') : e === 'ok' ? CERTO : e === 'guardado' ? svg('escudo') : ''; li.append(L, c); o.append(li); }); o.setAttribute('aria-label', `Esta semana. Dia ${n} da ofensiva`); D.append(a, o);
    const m = proximo(n), M = marco(m), p0 = anterior(n); this.linhaMeta(h.P, 'prenda', `Aos ${m} dias: ${fmtKz(M[0])}${M[1] ? ' e um escudo' : ''}`, m - n === 1 ? 'amanhã' : `faltam ${m - n}`, (n - p0) / (m - p0)); this.meta2(h);
    const x = h.x; x.textContent = ''; x.className = 'rl-diz' + (r ? ' ganhou' : ''); if (r) { x.append(el('strong', '', r.t)); if (r.d) x.append(el('span', '', r.d)); if (r.mais) x.append(el('div', 'mais', r.mais)); } else x.append(el('span', '', E.vai ? 'Está a rodar…' : this.nota || (n > 1 ? `Hoje o dinheiro da roleta vale mais ${(min(n, 10) - 1) * 10} %.` : 'Cada dia seguido faz crescer o dinheiro da roleta.')), ...(!E.vai && !this.nota && this.e ? [el('span', 'esc', ` ${this.e > 1 ? 'Cada escudo guarda' : 'O escudo guarda'} a ofensiva num dia em que faltes.`)] : []));
    if (h.b) { h.b.hidden = !this.roda || E.vai > 0; h.b.textContent = r ? 'Rodar outra vez' : 'Rodar'; if (h.b2) { h.b2.hidden = !h.b.hidden || E.vai > 0; h.b2.className = 'go'; h.nav.lastChild.className = ''; } else h.nav.lastChild.className = h.b.hidden ? 'go' : ''; const s = h.folha.querySelector('.sub2'); if (s) s.textContent = this.quando(); }
  }
  meta2(h) { const D = this.desafio, v = floor(this.feito); h.qf = v; this.linhaMeta(h.Q, 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4.500a5.500 5.500 0 1 1 0 11 5.500 5.500 0 0 1 0-11zm0 3.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', `Desafio: ${D.t[0].toLowerCase()}${D.t.slice(1)}`, this.f ? 'feito' : v > 0 ? `${KZ(v)} de ${KZ(D.q)}${D.un ? ' ' + D.un : ''}` : '+1 volta', v / D.q, this.f); }
  linhaMeta(e, ic, t, v, k, ok) { e.textContent = ''; e.className = 'rl-meta' + (ok ? ' feito' : ''); const i = el('i'), u = el('u'), b = el('b'); i.innerHTML = ok ? CERTO : svg(ic); b.style.transform = `scaleX(${clamp(k, 0.02, 1).toFixed(3)})`; u.append(b); e.append(i, el('span', '', t), el('em', '', v), u); }

  // Uma linha em «O que fazer»
  quadro(c) { const F = this.g.n.m.telemovel, D = this.desafio; if (!F) return; c.append(F.linha({ t: 'Roleta do dia', d: this.roda ? (this.roda > 1 ? `Tens ${this.roda} voltas grátis à espera` : 'Tens uma volta grátis à espera') : this.dob > 0 ? `Kumbu a dobrar: faltam ${max(1, round(this.dob / 60))} min` : !this.f ? `Mais uma volta: ${D.t[0].toLowerCase()}${D.t.slice(1)}` : 'Volta amanhã para não perderes a ofensiva', v: dias(this.n), classe: 'curto' }, () => { F.fecha(); this.abre(); })); }
  // A chama no menu inicial, ao lado do nome: a ofensiva que ainda está de pé
  noMenu(b) { let e = b.querySelector('.fogo'); const s = this.dentro ? this : this.g.saved?.mod?.ofensiva, f = this.hoje - (s?.d | 0) - 1, n = s?.d && f <= (s.e | 0) ? s.n | 0 : 0; if (n < 2) { e?.remove(); return; } if (!e) { e = el('span', 'fogo'); b.append(e); } e.textContent = ''; e.append(chama(n), String(n)); e.title = f >= 0 ? `${dias(n)} seguidos. Entra hoje para não a perderes` : `${dias(n)} seguidos`; e.setAttribute('aria-label', e.title); }

  update(dt) {
    const g = this.g, n = g.n; if (!this.dentro) return; if (this.dob > 0 && (this.dob -= dt) <= 0) { this.dob = 0; g.avisos?.poe({ k: 'feito', t: 'Acabou o kumbu a dobrar', txt: 'Amanhã há outra volta na roleta' }); }
    if ((this.t -= dt) > 0) return; this.t = 1; if (this.ve() && this.vista) g.avisos?.poe({ k: 'feito', t: `${dias(this.n)} seguidos`, txt: 'Dia novo: tens uma volta na roleta, no telemóvel', toca: () => this.abre() }); if (!this.f && this.feito >= this.desafio.q && !g.cut && !g.missions.run && !n.act) this.cumpre();
    /* sozinha só abre uma vez, com a pessoa parada e sem nada a meio */ if (this.vista || !this.roda || (globalThis.navigator?.webdriver && !globalThis.__roleta) || !n.livre() || g.missions.run || g.police.level || n.act || n.vista || n.pilha.length || (g.player.speed || 0) > 1.2) return; if ((this.esp -= 1) <= 0) this.abre();
  }
}
