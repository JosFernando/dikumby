// Papéis do stand: o contrato que se assina com o rato ou com o dedo, o carimbo, o mural das marcas e a carteira de
// documentos do telemóvel. Só desenho e folhas; as contas estão em js/mod/stand.js.
import * as THREE from 'three';
import { el } from '../nucleo.js';
import { clamp, fmtKz } from '../util.js';
import { LISTA } from '../mod/casas.js';
import { MARCAS, desenhaEmblema, emblemaURL, nomeDe, marcaDe, modeloDe } from '../marcas.js';
const { round, hypot, min } = Math;

export const CSS = `
#nmenu .sheet.stand{position:relative;width:min(446px,100%);padding:22px 24px 18px}
.stand .fala{margin:0 0 10px;padding:9px 13px;border-left:4px solid var(--lat2);background:rgba(9,22,29,.42);font:600 17px/1.28 var(--ui)}.stand .fala b{display:block;color:#ffc9a6;font-size:15px}
.stand .chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px}.stand .chips button{min-height:36px;padding:3px 13px;font-size:16px;border-radius:18px}.stand .chips button.sim{background:var(--foam);color:var(--ink)}
.stand .row{padding:8px 14px}.stand .row img{width:42px;height:42px;flex:none}.stand .row strong{line-height:1.1}
.stand .cab{display:flex;align-items:center;gap:14px;margin:4px 0 6px}.stand .cab img{width:62px;height:62px;flex:none}.stand .cab strong{display:block;font:400 29px/1.02 var(--sign)}.stand .cab em{display:block;font:800 23px/1.15 var(--ui);color:#ffc9a6;font-style:normal;font-variant-numeric:tabular-nums}.stand .cab em s{opacity:.6;font-size:17px;font-weight:600;margin-left:8px}
.stand .txt{font:500 16.5px/1.32 var(--ui);margin:0 0 8px}.stand .txt small{display:block;opacity:.78;font-size:15px;margin-top:3px}
.stand dl.bar{display:grid;grid-template-columns:auto 1fr auto;gap:4px 12px;align-items:center;margin:8px 0 10px;font:600 15.5px/1.2 var(--ui)}.stand dl.bar dt{opacity:.86}.stand dl.bar dd{margin:0}.stand dl.bar dd:not(.v){height:8px;border-radius:4px;background:rgba(247,241,227,.16);overflow:hidden}.stand dl.bar i{display:block;height:100%;background:var(--foam);border-radius:4px}.stand dl.bar .v{text-align:right;font-variant-numeric:tabular-nums}
.stand .cores{display:flex;flex-wrap:wrap;gap:9px;margin:2px 0 6px}.stand .cores button{width:42px;height:42px;min-height:0;padding:0;border-radius:50%;border:3px solid rgba(247,241,227,.34)}.stand .cores button.sim{border-color:#fff;box-shadow:0 0 0 3px var(--foam)}
#nmenu .sheet.papel{justify-self:end;width:min(476px,100%);padding:22px 26px 18px;border-radius:3px;background:linear-gradient(100deg,#f6efdc,#efe6cf);color:#231b12;box-shadow:0 24px 70px rgba(0,0,0,.55),inset 0 0 60px rgba(120,88,40,.14);position:relative;overflow:hidden}
.papel h2{font:700 27px/1.1 Georgia,'Times New Roman',serif;border-bottom:3px double #231b12;padding-bottom:8px}.papel .sub2{font:italic 15px/1.3 Georgia,serif;color:#5a4a36;opacity:1;margin-top:6px}
.papel .carro{display:flex;align-items:center;gap:12px;margin:0 0 6px}.papel .carro img{width:46px;height:46px}.papel .carro strong{font:700 21px/1.1 Georgia,serif}.papel .carro em{margin-left:auto;padding:2px 9px;border:2px solid #231b12;border-radius:4px;background:#fbfaf5;font:800 16px/1.3 var(--ui);font-style:normal;letter-spacing:.04em;white-space:nowrap}
.papel dl{display:grid;grid-template-columns:auto 1fr;margin:0;font:600 16.5px/1.25 var(--ui)}.papel dt,.papel dd{margin:0;padding:2.5px 0;border-bottom:1px dotted rgba(35,27,18,.45)}.papel dt{color:#6b5a44;padding-right:14px}.papel dd{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}.papel dl .tot{font-size:20px}
.papel ol{margin:7px 0 7px;padding-left:20px;font:400 14.5px/1.36 Georgia,serif;color:#3a2f22}.papel .moco{font:600 13.5px/1.3 var(--ui);color:#17479c;margin:8px 0 0}
.papel .assina{position:relative;margin-top:4px;width:min(100%,336px);border-bottom:2px solid #231b12}.papel .assina canvas{display:block;width:100%;height:auto;aspect-ratio:300/92;touch-action:none!important;cursor:crosshair;background:rgba(255,255,255,.5);border-radius:4px 4px 0 0}.papel .assina span{position:absolute;left:12px;bottom:6px;font:italic 15px Georgia,serif;color:#8a7657;pointer-events:none}
.papel .pena{display:flex;gap:8px;margin:7px 0 0}.papel .pena button{min-height:36px;padding:4px 14px;font-size:15.5px}
.papel button{background:rgba(35,27,18,.11);color:#231b12}.papel button:hover:not(:disabled){background:rgba(35,27,18,.2)}.papel button.go{background:rgba(35,27,18,.11);color:#231b12}.papel button.go:hover:not(:disabled){background:rgba(35,27,18,.2)}.papel nav{display:flex;gap:10px;flex-direction:row-reverse;justify-content:flex-start;margin-top:14px}.papel nav .sela{background:var(--lat);color:#fff}.papel nav .sela:hover:not(:disabled){background:var(--lat2)}
.papel .carimbo{position:absolute;left:50%;top:44%;padding:4px 22px 6px;border:6px double #b3261a;border-radius:9px;color:#b3261a;font:400 50px/1.05 var(--sign);white-space:nowrap;transform:translate(-50%,-50%) rotate(-13deg);mix-blend-mode:multiply;pointer-events:none;animation:carimbo .26s cubic-bezier(.3,1.5,.6,1) both}
@keyframes carimbo{from{transform:translate(-50%,-50%) rotate(-13deg) scale(2.7);opacity:0}}
.toque #nmenu .sheet.papel{width:min(780px,100%);padding:12px 18px 10px}.toque .papel h2{font-size:20px;padding-bottom:4px}.toque .papel .sub2{position:absolute;right:20px;top:15px;margin:0;font-size:13.5px}.toque .papel .corpo{margin-top:6px!important}.toque .papel .assina{width:100%}.toque .papel nav button{min-height:40px;padding:4px 18px;font-size:17px}.toque .papel .corpo{display:grid;grid-template-columns:1.05fr 1fr;gap:18px}.toque .papel dl{font-size:15px}.toque .papel dt,.toque .papel dd{padding:2.5px 0}.toque .papel dl .tot{font-size:17px}.toque .papel ol{font-size:12.5px;margin:6px 0}.toque .papel .carro strong{font-size:17px}.toque .papel .carro img{width:34px;height:34px}.toque .papel .carro em{font-size:14px}.toque .papel nav{margin-top:8px}.toque .papel .carimbo{font-size:40px}
.toque #nmenu .sheet.stand{width:min(400px,54vw);padding:12px 14px 10px}.toque .stand .fala{font-size:15px;padding:6px 10px}.toque .stand .chips button{min-height:34px;padding:2px 11px;font-size:15px}.toque .stand .row{padding:6px 10px;margin-top:6px}.toque .stand .row img{width:34px;height:34px}.toque .stand .row small{font-size:14px}.toque .stand .cab img{width:44px;height:44px}.toque .stand .cab strong{font-size:22px}.toque .stand .cab em{font-size:19px}.toque .stand .txt{font-size:15px;margin-bottom:4px}.toque .stand h2{font-size:22px}.toque .stand .sub2{position:absolute;right:16px;top:17px;margin:0;font-size:15.5px}.toque #nmenu .stand .corpo{margin-top:6px}.toque .stand .fala b{display:inline;margin-right:6px;font-size:inherit}.toque .stand .fala{margin-bottom:6px}.toque .stand .chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:4px 0}.toque .stand .chips button{flex:none}.toque .stand .chips,.toque .stand .chips *{touch-action:pan-x pan-y}.toque .stand dl.bar{gap:2px 10px;margin:4px 0 6px;font-size:14.5px}.toque .stand .cores button{width:38px;height:38px}.toque .stand nav{margin-top:7px}.toque .stand nav button{min-height:38px;padding:3px 16px;font-size:16.5px}
.fone .bi{position:relative;display:grid;grid-template-columns:92px 1fr;gap:12px;margin:4px 0 12px;padding:12px 13px 10px;border-radius:14px;color:#1d2b22;background:repeating-radial-gradient(circle at 88% 12%,rgba(38,98,66,.09) 0 2px,transparent 2px 9px),linear-gradient(120deg,#e9f0dc,#d7e6d8 60%,#efe3c4);text-shadow:none}.fone .bi canvas.cara{width:92px;height:108px;object-fit:cover;border-radius:7px;background:#b9c9b6}
.fone .bi b{grid-column:1/-1;font:800 13px/1 var(--ui);letter-spacing:.06em;color:#2a5a40}.fone .bi small{display:block;font:600 11.5px/1.1 var(--ui);color:#55705f;margin-top:4px}.fone .bi strong{display:block;font:700 17px/1.12 var(--ui)}.fone .bi canvas.ass{width:128px;height:38px;margin:2px 0 -4px -4px}
.fone .lin img{width:40px;height:40px;flex:none}.fone .lin .mat{display:inline-block;padding:0 6px;border-radius:3px;background:#f3f3ef;color:#16181b;font:800 13px/1.4 var(--ui)}`;

// ---------- Cores por extenso ----------
export function nomeCor(hex) {
  const v = parseInt(String(hex).slice(1), 16) || 0, r = (v >> 16) / 255, g = (v >> 8 & 255) / 255, b = (v & 255) / 255, a = Math.max(r, g, b), i = min(r, g, b), d = a - i, l = (a + i) / 2, s = d && d / (1 - Math.abs(2 * l - 1)); if (l < 0.13) return 'preto'; if (s < 0.14 || d < 0.05) return l > 0.8 ? 'branco' : l > 0.62 ? 'prateado' : 'cinzento';
  const h = (a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; if (l > 0.8 && s < 0.45) return h > 20 && h < 75 ? 'cor de osso' : 'branco'; if (h < 16 || h > 340) return l < 0.3 ? 'bordô' : 'vermelho'; if (h < 42) return s < 0.45 || l < 0.36 ? 'castanho' : 'laranja'; if (h < 68) return s < 0.42 ? 'bege' : 'amarelo'; if (h < 160) return l < 0.32 ? 'verde-escuro' : 'verde'; if (h < 195) return 'azul-petróleo'; if (h < 250) return l < 0.3 ? 'azul-escuro' : 'azul'; return 'roxo';
}

// ---------- Assinatura ----------
// { t: nome } escrita pelo jogo, ou { p: [[x, y, x, y…]…] } desenhada numa folha de 300 por 92. Fica pequena na gravação
const LG = 300, AL = 92, MAXP = 420;
export function valida(S) {
  if (!S || typeof S !== 'object') return null; if (typeof S.t === 'string' && S.t.trim()) return { t: S.t.trim().slice(0, 24) }; if (!Array.isArray(S.p)) return null; let n = 0; const p = [];
  for (const L of S.p) { if (!Array.isArray(L) || L.length < 4 || L.length % 2 || !L.every(Number.isFinite)) continue; n += L.length; if (n > MAXP) break; p.push(L.map((v, i) => round(clamp(v, 0, i % 2 ? AL : LG)))); } return p.length ? { p } : null;
}
export function rabisca(c, S, x, y, l, a, cor = '#1b2f6b') {
  if (!S) return; c.save(); c.translate(x, y); c.scale(l / LG, a / AL); c.strokeStyle = c.fillStyle = cor; c.lineWidth = 2.7; c.lineCap = c.lineJoin = 'round';
  if (S.t) { c.font = 'italic 46px "Segoe Script","Brush Script MT","Snell Roundhand","Comic Sans MS",cursive'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const w = c.measureText(S.t).width || 1; c.translate(LG / 2, 55); c.rotate(-0.05); c.save(); c.scale(min(1, 262 / w), 1); c.fillText(S.t, 0, 0); c.restore(); const m = min(w, 262) / 2; c.beginPath(); c.moveTo(-m, 15); c.quadraticCurveTo(m * 0.3, 3, m * 1.05, 10); c.quadraticCurveTo(m * 0.4, 13, -m * 0.2, 23); c.stroke(); }
  else for (const L of S.p) { const n = L.length; c.beginPath(); c.moveTo(L[0], L[1]); for (let i = 2; i < n - 2; i += 2) c.quadraticCurveTo(L[i], L[i + 1], (L[i] + L[i + 2]) / 2, (L[i + 1] + L[i + 3]) / 2); c.lineTo(L[n - 2], L[n - 1] + (n === 4 && L[0] === L[2] ? 0.1 : 0)); c.stroke(); } c.restore();
}
// O sítio de assinar. muda(S ou null) sempre que há ou deixa de haver assinatura
function campo(nome, velha, muda) {
  const d = el('div'), A = el('div', 'assina'), c = el('canvas'), dica = el('span', '', 'Assina aqui'), P = el('div', 'pena'), eu = el('button', '', velha ? 'Usar a de sempre' : 'Assinar por mim'), lim = el('button', '', 'Apagar'); eu.type = lim.type = 'button'; c.width = LG * 2; c.height = AL * 2; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Espaço para a assinatura'); const x = c.getContext('2d'); let S = { p: [] }, L = null, n = 0, tam = 0, livre = true;
  const pinta = () => { x.clearRect(0, 0, c.width, c.height); rabisca(x, L ? { p: [...S.p, L] } : S, 0, 0, c.width, c.height); dica.hidden = !!(L || S.t || S.p?.length); }, diz = () => muda(S.t || tam > 40 ? S : null), em = e => { const r = c.getBoundingClientRect(); return [round((e.clientX - r.left) / (r.width || 1) * LG), round((e.clientY - r.top) / (r.height || 1) * AL)]; };
  c.onpointerdown = e => { if (!livre) return; e.preventDefault(); e.stopPropagation(); try { c.setPointerCapture(e.pointerId); } catch { /* ponteiro sintético */ } if (S.t || !S.p) { S = { p: [] }; n = tam = 0; } const q = em(e); L = [...q, ...q]; n += 4; pinta(); };
  c.onpointermove = e => { if (!L) return; for (const v of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [a, b] = em(v), k = hypot(a - L[L.length - 2], b - L[L.length - 1]); if (k < 3.2 || n > MAXP - 2) continue; L.push(clamp(a, 0, LG), clamp(b, 0, AL)); n += 2; tam += k; } pinta(); };
  c.onpointerup = c.onpointercancel = () => { if (!L) return; S.p.push(L); L = null; pinta(); diz(); };
  eu.onclick = () => { if (!livre) return; S = velha || { t: nome }; L = null; pinta(); diz(); }; lim.onclick = () => { if (!livre) return; S = { p: [] }; L = null; n = tam = 0; pinta(); diz(); }; A.append(c, dica); P.append(eu, lim); d.append(A, P); pinta(); d.fecha = () => { livre = false; eu.disabled = lim.disabled = true; }; return d;
}

// ---------- Contrato ----------
// d: { num, t tipo, c cor, m matrícula, nome, linhas: [[rótulo, valor]…], total: [rótulo, valor], clausulas, carimbo, botao }. Devolve a assinatura, ou null
export function contrato(n, d, velha) {
  return new Promise(ok => {
    let S = null, feito = null, h2 = null; const q = modeloDe(d.t), v = el('button', 'sela', d.botao || 'Assinar e pagar'); v.type = 'button'; v.disabled = true;
    const h = n.painel({ titulo: 'Contrato de compra e venda', sub: `Stand Mô Kota · Mutamba · folha n.º ${d.num}`, classe: 'papel', vivo: true, claro: true, voltar: 'Não assinar', constroi: c => {
      const A = el('div'), B = el('div'), K = el('div', 'carro'), im = el('img'), D = el('dl'), O = el('ol'); im.src = emblemaURL(q.marca, 96); im.alt = marcaDe(q.marca).nome; K.append(im, el('strong', '', nomeDe(d.t)), el('em', '', d.m)); for (const [a, b] of [['Comprador', d.nome], ['Cor', nomeCor(d.c)], ...d.linhas]) D.append(el('dt', '', a), el('dd', '', b)); D.append(el('dt', 'tot', d.total[0]), el('dd', 'tot', d.total[1])); for (const t of d.clausulas) O.append(el('li', '', t));
      B.append(campo(d.nome, velha, s => { S = s; v.disabled = !s || !!feito; }), el('p', 'moco', 'Factura emitida com Moco · app.moco.ao')); A.append(K, D); if (n.g.input.touch.on) { B.append(O); c.append(A, B); } else c.append(A, O, B); h2 = B.firstChild;
    }, fim: () => ok(feito) });
    v.onclick = () => { if (!S || feito) return; feito = S; v.disabled = true; h2?.fecha?.(); const k = el('div', 'carimbo', d.carimbo || 'PAGO'), a = n.g.audio; k.setAttribute('role', 'status'); setTimeout(() => { h.folha.append(k); a.ruido?.('o_baque', 0.5); a.ruido?.('o_papel', 0.4); }, 260); setTimeout(() => h.fecha(), 1350); }; h.nav.append(v);
  });
}

// ---------- Mural das marcas e ecrã do escritório ----------
export function mural(c, l, a) {
  const g = c.createLinearGradient(0, 0, 0, a); g.addColorStop(0, '#173a58'); g.addColorStop(1, '#0f2638'); c.fillStyle = g; c.fillRect(0, 0, l, a); c.fillStyle = '#ffd9a8'; c.font = `400 ${a * 0.12}px "Lilita One",Impact,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AS MARCAS DA CASA', l / 2, a * 0.13); const nc = 7, w = l / (nc + 0.4), H = a * 0.4;
  MARCAS.forEach((m, i) => { const x = w * (0.7 + i % nc), y = a * 0.4 + ((i / nc) | 0) * H; desenhaEmblema(c, m.id, x, y, min(w, H) * 0.34); c.fillStyle = '#f1ece0'; c.font = `600 ${a * 0.052}px "Saira Condensed",Arial,sans-serif`; c.fillText(m.nome, x, y + H * 0.42); });
}
export function ecraMoco(c, l, a) {
  c.fillStyle = '#f5f7fb'; c.fillRect(0, 0, l, a); const g = c.createLinearGradient(0, 0, l, 0); g.addColorStop(0, '#2f8de0'); g.addColorStop(1, '#003fb7'); c.fillStyle = g; c.fillRect(0, 0, l, a * 0.17); c.fillStyle = '#fff'; c.font = `800 ${a * 0.1}px "Saira Condensed",Arial,sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Moco', l * 0.05, a * 0.09); c.font = `600 ${a * 0.06}px "Saira Condensed",Arial,sans-serif`; c.textAlign = 'right'; c.fillText('Factura · Stand Mô Kota', l * 0.95, a * 0.09);
  c.textAlign = 'left'; ['Berlina usada', 'Transferência de matrícula', 'Tapetes novos'].forEach((t, i) => { const y = a * (0.31 + i * 0.13); c.fillStyle = '#33405a'; c.font = `600 ${a * 0.068}px "Saira Condensed",Arial,sans-serif`; c.fillText(t, l * 0.05, y); c.fillStyle = '#d6dde8'; c.fillRect(l * 0.05, y + a * 0.055, l * 0.9, 1.5); c.fillRect(l * 0.78, y - a * 0.022, l * 0.17, a * 0.045); });
  c.fillStyle = '#0050ff'; c.beginPath(); c.roundRect ? c.roundRect(l * 0.55, a * 0.78, l * 0.4, a * 0.14, a * 0.03) : c.rect(l * 0.55, a * 0.78, l * 0.4, a * 0.14); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `800 ${a * 0.075}px "Saira Condensed",Arial,sans-serif`; c.fillText('Emitir factura', l * 0.75, a * 0.855);
}

// ---------- Carteira de documentos (telemóvel) ----------
// st: o módulo do stand. Bilhete, carta, licença, viaturas e encomenda
export function carteira(st, c, h) {
  const g = st.g, n = g.n, F = n.m.telemovel, P = n.m.perfil, bi = el('div', 'bi'), cara = el('canvas', 'cara'), d = el('div'), as = el('canvas', 'ass'), H = t => c.append(el('h3', '', t)), l = (o, f) => c.append(F.linha({ classe: 'curto', ...o }, f)); cara.width = cara.height = 192; try { P?.foto?.(cara); } catch { /* sem retrato */ } as.width = 256; as.height = 76; rabisca(as.getContext('2d'), st.a || { t: n.nome() }, 0, 0, 256, 76);
  d.append(el('small', '', 'Nome'), el('strong', '', n.nome()), el('small', '', 'Morada'), el('strong', '', LISTA[n.m.casas?.morada]?.nome || 'Sem morada certa'), el('small', '', 'Assinatura'), as); bi.append(el('b', '', 'BILHETE DE IDENTIDADE · DIKUMBY'), cara, d); c.append(bi); n.m.civica?.cartao?.(c);
  H('Licenças'); const lei = n.m.lei, arm = n.m.armas, S = g.city.lei?.escola, Z = g.marcas.get('savana'); l({ t: 'Carta de condução', d: lei?.carta ? 'Válida para ligeiros e motas' : 'Ainda não tens. A escola fica na Mutamba', v: lei?.carta ? 'Em dia' : 'Em falta' }, !lei?.carta && S ? () => F.leva(S, 'Escola de condução') : null); l({ t: 'Licença de porte de arma', d: arm?.lic ? 'Passada pela Casa Savana' : 'Tira-se na Casa Savana, com exame', v: arm?.lic ? 'Em dia' : 'Em falta' }, !arm?.lic && Z ? () => F.leva({ x: Z.x, z: Z.z }, 'Casa Savana') : null);
  if (st.e) { H('Encomenda'); l({ t: nomeDe(st.e.t), d: st.estado(), v: st.e.m }, () => { const s = st.sitioEnc(); if (s) F.leva(s, nomeDe(st.e.t)); }); }
  const T = n.m.frota?.minhas || []; H('Viaturas'); if (!T.length) c.append(el('p', '', 'Nenhuma em teu nome. No Stand Mô Kota arranja-se.')); for (const e of T) { const f = e.v && !e.v.removed ? n.m.frota.ficha(e.v) : e.f, p = st.p.find(q => q.m === f.m), b = F.linha({ t: nomeDe(f.t), d: p ? `Faltam ${p.n} ${p.n > 1 ? 'prestações' : 'prestação'} de ${fmtKz(p.v)}` : `Livrete em teu nome · ${nomeCor(f.c)} · estado ${f.h ?? 100}%`, classe: 'curto' }, () => F.leva(e.v && !e.v.removed ? { x: e.v.pos.x, z: e.v.pos.z } : { x: f.x, z: f.z }, nomeDe(f.t))), im = el('img'); im.src = emblemaURL(modeloDe(f.t).marca, 96); im.alt = ''; b.prepend(im); b.append(el('span', 'mat', f.m)); b.lastChild.style.flex = 'none'; c.append(b); }
  if (st.d > 0) { H('Contas por acertar'); l({ t: 'Stand Mô Kota', d: 'Paga-se no stand ou por mensagem', v: fmtKz(st.d) }); }
}
// Ícone da aplicação: um cartão com risca e retrato
export function icone(c, t) { const g = c.createLinearGradient(0, 0, 0, t); g.addColorStop(0, '#4f8f6b'); g.addColorStop(1, '#235a43'); c.fillStyle = g; c.fillRect(0, 0, t, t); const k = t / 24; c.save(); c.scale(k, k); c.fillStyle = '#f3efdf'; c.beginPath(); c.roundRect ? c.roundRect(3.5, 6, 17, 12.4, 1.8) : c.rect(3.5, 6, 17, 12.4); c.fill(); c.fillStyle = '#d9531e'; c.fillRect(3.5, 8, 17, 1.7); c.fillStyle = '#5d7d6c'; c.beginPath(); c.arc(7.8, 12.6, 1.5, 0, 7); c.fill(); c.beginPath(); c.arc(7.8, 16.9, 2.5, Math.PI, 0); c.fill(); c.fillStyle = '#93a598'; for (const [y, w] of [[11.6, 7], [13.8, 5.4], [16, 6.4]]) c.fillRect(12, y, w, 1); c.restore(); }
// Pequena textura desenhada para pendurar na parede
export function tela(desenha, l, a) { const c = document.createElement('canvas'); c.width = l; c.height = a; desenha(c.getContext('2d'), l, a); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
