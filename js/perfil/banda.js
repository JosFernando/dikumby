// A banda de cada pessoa: onde o jogo começa, e o ecrã que a escolhe no mapa.
import { el } from '../nucleo.js';
import { zona } from '../mapa.js';
import { Vista, gestos, lugares } from '../carta.js';
import { chapa, escrito, COR, LETRA } from '../mapa2d.js';
import { BAIRROS } from './quem.js';

// [x, z, rumo, carro x, carro z]: um passeio com a vista livre à frente e atrás, longe de bancas, paragens e motas, e com lugar para um carro sete metros à frente
const PARTIDA = {
  Sambizanga: [510, -583.1, -1.571, 503, -579.5], Rangel: [838, -336.9, 1.571, 845, -340.5], Cazenga: [965, -468.1, -1.571, 958, -464.5], Maianga: [238.1, 428, -3.142, 234.5, 421], Samba: [264.9, 941.3, 1.391, 272.4, 939], Prenda: [448.5, 627.3, 2.239, 451.8, 620.2],
  Ingombota: [-221.9, -270, -3.142, -225.5, -277], Miramar: [111.9, -408, 0, 115.5, -401], 'Bairro Operário': [292, -351.9, 1.571, 299, -355.5], 'Marçal': [683.9, -285, 0, 687.5, -278], 'São Paulo': [500, -336.9, 1.571, 507, -340.5], 'Hoji-ya-Henda': [715, -583.1, -1.571, 708, -579.5],
  Palanca: [975, -123.1, -1.571, 968, -119.5], Cassequel: [866, 123.1, 1.571, 873, 119.5], Catambor: [559.1, 432.2, -0.274, 560.7, 439.9], 'Rocha Pinto': [661.5, 907.1, -0.064, 664.6, 914.3], 'Vila Alice': [624, -106.9, 1.571, 631, -110.5], Maculusso: [238.1, 136, -3.142, 234.5, 129],
  Kinaxixi: [150, -128.1, -1.571, 143, -124.5], Coqueiros: [-278, 368.1, 1.571, -271, 364.5], 'Praia do Bispo': [-223.1, 744, 0, -219.5, 751], Chicala: [-480.2, 443.1, -1.986, -488.1, 443.5], 'Ilha do Cabo': [-631.9, -181.4, 3.142, -635.5, -188.4], Mussulo: [219.9, 1285, 2.142, 504.2, 1067.7, -2.147],
  Corimba: [512, 1068.5, -2.147, 504.2, 1067.7], Golfe: [989, 106.9, -1.571, 982, 110.5], Talatona: [840, 1138.1, 1.571, 847, 1134.5], Benfica: [837.4, 1408.7, -1.699, 830, 1411.4], Kilamba: [1435, 726.1, 1.571, 1442, 722.5], Viana: [1201.9, -499, 0, 1205.5, -492],
  Zango: [1472.9, -154, 0, 1476.5, -147], Cacuaco: [814, -841.9, 1.571, 821, -845.5], Mulenvos: [1082, -725.9, 1.571, 1089, -729.5], Bita: [1336, 1073.1, 1.571, 1343, 1069.5],
};
export const MARGINAL = 'Marginal';
// Do Mussulo não se sai de carro: há uma chata ao lado do pontão, de proa para a baía (na ponta não pode ser, que é lá que atraca o catamarã), e o
// cais da Corimba fica em frente
const CHATA = [264.3, 1262.3, 0.571], CORIMBA = [410, 1111];

// Tudo o que é preciso para começar numa banda. Nada, se o nome não existir
export function ondeE(nome, c) {
  const p = PARTIDA[nome]; if (!p) return null; const [x, z, yaw, cx, cz, cy = yaw] = p, y = c.ground(x, z) + 0.05, s = Math.sin(yaw), k = Math.cos(yaw); let missao = [x + s * 4, z + k * 4];
  for (const d of [12, 9, -11, 16, -15, -8]) { const q = c.acha(x + s * d, z + k * d, 1.2, 4, 0.35); if (q && Math.hypot(q.x - x, q.z - z) > 6 && Math.hypot(q.x - cx, q.z - cz) > 3.4) { missao = [q.x, q.z]; break; } }
  return { nome, legenda: zona(x, z)?.[1] || '', x, y, z, yaw, carro: { x: cx, z: cz, yaw: cy }, missao, ...(nome === 'Mussulo' && { chata: { x: CHATA[0], z: CHATA[1], yaw: CHATA[2] }, cais: CORIMBA }) };
}
export const temBanda = n => !!PARTIDA[n];

// ---------- O ecrã da escolha ----------
// o: { escolhida, nome, marginal, ok, volta, aviso, muda(nome), pronto(nome), desiste() }. Quem o abre trata do teclado, ou pede-o com o.teclas
export class EscolheBanda {
  constructor(g, o) {
    this.g = g; this.o = o; this.L = Object.entries(PARTIDA).map(([nome, p]) => ({ nome, x: p[0], z: p[1], leg: zona(p[0], p[1])?.[1] || '' })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt')); if (o.marginal) this.L.unshift({ nome: MARGINAL, x: -356, z: 8, leg: 'Onde a malta se junta' }); this.valor = this.L.some(b => b.nome === o.escolhida) ? o.escolhida : '';
    const s = this.el = el('section', 'fim banda'), m = el('div', 'folha'), q = el('div', 'lado'); s.setAttribute('role', 'dialog'); s.setAttribute('aria-label', 'De que banda és?'); this.tela = el('canvas'); m.append(this.tela, el('small', '', 'Baseado em dados © colaboradores do OpenStreetMap (ODbL)')); q.append(el('h2', '', 'De que banda és?'), el('p', 'nota', 'O jogo começa lá. Toca no mapa ou escolhe na lista.'));
    const l = this.lista = el('div', 'lista'); l.setAttribute('role', 'group'); l.setAttribute('aria-label', 'Bandas'); for (const b of this.L) { const e = b.b = el('button'); e.type = 'button'; e.append(el('strong', '', b.nome), el('small', '', b.leg)); e.onclick = () => this.escolhe(b.nome); l.append(e); }
    const n = el('nav'), a = this.ok = el('button', 'go', o.ok || 'Entrar na cidade'), v = el('button', '', o.volta || 'Voltar'); a.type = v.type = 'button'; a.onclick = () => { if (this.valor) o.pronto(this.valor); }; v.onclick = () => o.desiste(); n.append(a, v); q.append(l); if (o.aviso) q.append(el('p', 'cuidado', o.aviso)); q.append(n); s.append(m, q);
    this.v = new Vista(0, 0, 0.3); this.v.min = 0.09; this.dpr = Math.min(2, devicePixelRatio || 1); gestos(this.tela, this.v, () => { this.voo = 0; this.pede(); }, (x, y) => this.toca(x, y)); this.aoMudar = () => { this.cabeTudo(); this.pede(); }; addEventListener('resize', this.aoMudar);
    if (o.teclas) { this.tecla = e => { if (e.key !== 'Escape') return; e.preventDefault(); e.stopImmediatePropagation(); o.desiste(); }; addEventListener('keydown', this.tecla, true); }
  }
  // Chama-se depois de o ecrã estar na página
  abre() { this.cabeTudo(); this.marca(); const b = this.L.find(b => b.nome === this.valor)?.b; b?.scrollIntoView({ block: 'center' }); (b || this.lista.firstChild).focus({ preventScroll: true }); this.desenha(); return this; }
  fecha() { removeEventListener('resize', this.aoMudar); if (this.tecla) removeEventListener('keydown', this.tecla, true); cancelAnimationFrame(this.af); this.voo = 0; this.el.remove(); }
  // A cidade inteira dentro da folha, seja qual for o ecrã
  cabeTudo() { const v = this.v, w = this.tela.clientWidth || 1, h = this.tela.clientHeight || 1; v.w = w; v.h = h; v.x = v.z = 0; v.k = 1; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of this.L) { const [x, y] = v.P(q.x, q.z); a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } const [x, z] = v.inv((a + c) / 2, (b + d) / 2); v.k = Math.max(v.min, Math.min((w - 90) / (c - a), (h - 74) / (d - b))); v.x = x; v.z = z; this.k0 = v.k; }
  marca() { for (const b of this.L) b.b.setAttribute('aria-pressed', b.nome === this.valor); this.ok.disabled = !this.valor; }
  escolhe(nome, noMapa) {
    const b = this.L.find(q => q.nome === nome); if (!b) return; if (nome !== this.valor) { this.valor = nome; this.marca(); this.g.audio.ui?.(0); this.o.muda?.(nome); } if (noMapa) b.b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const v = this.v, k = Math.max(v.k, this.k0 * 2.1); if (noMapa || matchMedia('(prefers-reduced-motion:reduce)').matches) { if (!noMapa) { v.x = b.x; v.z = b.z; v.k = k; } this.pede(); return; } const de = { x: v.x, z: v.z, k: v.k }, t0 = performance.now(); this.voo = t0;
    const passo = () => { if (this.voo !== t0) return; const q = Math.min(1, (performance.now() - t0) / 420), e = 1 - (1 - q) ** 3; v.x = de.x + (b.x - de.x) * e; v.z = de.z + (b.z - de.z) * e; v.k = de.k * (k / de.k) ** e; this.desenha(); if (q < 1) this.af = requestAnimationFrame(passo); else this.voo = 0; }; passo();
  }
  toca(x, y) { let m = 90, b = null; for (const q of this.L) { const [a, c] = this.v.P(q.x, q.z), d = Math.hypot(a - x, c - y); if (d < m) { m = d; b = q; } } if (b) this.escolhe(b.nome, true); }
  pede() { if (this.ped) return; this.ped = true; this.af = requestAnimationFrame(() => { this.ped = false; if (this.el.isConnected) this.desenha(); }); }
  desenha() {
    const v = this.v, c = v.papel(this.tela, this.g.city, this.dpr, null), { w, h } = v, tel = !!this.g.tel, oc = [], cabe = lugares(w, h, oc), L = [...this.L].sort((a, b) => (b.nome === this.valor) - (a.nome === this.valor)), P = new Map(L.map(b => [b, v.P(b.x, b.z)])), eu = b => b.nome === this.valor; c.textAlign = 'center'; c.textBaseline = 'middle';
    /* o nome da banda escolhida escreve-se sempre, por baixo da casa; os pontos que ele tapa ficam por desenhar */ const tapa = new Set(), e = L[0]; if (e && eu(e)) { const [x, y] = P.get(e), f = tel ? 18 : 22; c.font = `800 ${f}px ${LETRA}`; const l = c.measureText(e.nome).width / 2, s = f * 0.55, Y = y + 6 + s; oc.push([x, y - 20, 17, 24], [x, Y, l + 1, s]); for (const b of L) { const [a, d] = P.get(b); if (b !== e && ((Math.abs(a - x) < l + 5 && Math.abs(d - Y) < s + 5) || (Math.abs(a - x) < 19 && d < y && d > y - 46))) tapa.add(b); } e.Y = Y; }
    for (const b of L) if (!eu(b) && !tapa.has(b)) cabe(...P.get(b), 6, 6);
    for (const b of L) { if (tapa.has(b)) continue; if (eu(b)) { c.font = `800 ${tel ? 18 : 22}px ${LETRA}`; escrito(c, b.nome, P.get(b)[0], b.Y, '#a92f0c', COR.claro, 5); continue; } const [x, y] = P.get(b), f = tel ? 13 : 15; c.font = `700 ${f}px ${LETRA}`; const l = c.measureText(b.nome).width / 2, r = 8, s = f * 0.55; for (const [a, d] of [[0, r + s], [r + l + 2, 0], [-r - l - 2, 0], [0, -r - s]]) if (cabe(x + a, y + d, l + 1, s)) { escrito(c, b.nome, x + a, y + d, '#3a2a20', COR.claro, 3.5); break; } }
    for (const b of [...L].reverse()) { if (tapa.has(b)) continue; const [x, y] = P.get(b); if (eu(b)) { chapa(c, x, y, { simb: 'casa', cor: '#d9531e', s: 1.55, alvo: 1 }); continue; } c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, tel ? 6.5 : 6, 0, 7); c.fill(); c.fillStyle = b.nome === MARGINAL ? '#1660e0' : '#d9531e'; c.beginPath(); c.arc(x, y, 4.2, 0, 7); c.fill(); }
  }
}

export const CSS_BANDA = /* css */`
.banda{--ladob:min(460px,44vw);z-index:9;display:grid;grid-template-columns:minmax(0,1fr) var(--ladob);background:#0d303f;color:var(--salt);animation:banda .25s ease-out}@keyframes banda{from{opacity:0}}
.banda .folha{position:relative;min-width:0;min-height:0;overflow:hidden;background:#70b4d1}.banda canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}.banda canvas:active{cursor:grabbing}.banda .folha small{position:absolute;left:var(--bl,env(safe-area-inset-left,0px));bottom:0;padding:1px 6px;font:10px/1.3 Arial;color:#4d392c;background:rgba(255,252,245,.8);pointer-events:none}
.banda .lado{display:flex;flex-direction:column;min-height:0;padding:26px calc(24px + var(--br,env(safe-area-inset-right,0px))) max(20px,var(--bb,env(safe-area-inset-bottom,0px))) 24px}
.banda h2{font:400 clamp(30px,3.4vw,46px)/1 var(--sign)}.banda .nota{margin-top:8px;font-weight:500;font-size:19px;line-height:1.2;opacity:.94}
.banda .lista{flex:1 1 0;min-height:0;overflow:auto;margin:16px -6px 0;padding:0 6px;display:grid;gap:5px;align-content:start;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(247,241,227,.34) transparent}
.banda .lista button{display:block;min-height:52px;padding:6px 14px 7px;border-radius:7px;background:rgba(247,241,227,.09)}.banda .lista button:hover{background:rgba(247,241,227,.2)}.banda .lista strong{display:block;font-size:20px;line-height:1.1}.banda .lista small{display:block;font-weight:500;font-size:16px;line-height:1.15;opacity:.88}
.banda .lista button[aria-pressed=true]{background:#e9e0cb;color:var(--ink)}.banda .lista button[aria-pressed=true] small{opacity:1}
.banda .cuidado{margin-top:12px;padding:8px 12px;border-radius:5px;background:#a83316;font-weight:600;font-size:17px;line-height:1.2}.banda nav{display:flex;gap:9px;margin-top:14px}.banda nav .go{flex:1;text-align:center}
@media (orientation:landscape) and (max-height:480px){.banda{--ladob:min(330px,42vw)}.banda .lado{padding:12px calc(14px + var(--br,env(safe-area-inset-right,0px))) max(10px,var(--bb,env(safe-area-inset-bottom,0px))) 14px}.banda h2{font-size:26px}.banda .nota{font-size:15.5px;margin-top:3px;line-height:1.12}.banda .lista{margin-top:8px;gap:4px}.banda .lista button{min-height:46px;padding:4px 12px 5px}.banda .lista strong{font-size:18px}.banda .lista small{font-size:14px}.banda .cuidado{margin-top:7px;padding:5px 9px;font-size:14px;line-height:1.12}.banda nav{margin-top:8px;gap:7px}.banda nav button{min-height:46px;padding:4px 14px;font-size:18px}}
@media (orientation:portrait){.banda{grid-template-columns:100%;grid-template-rows:minmax(0,45fr) minmax(0,55fr)}.banda .lado{padding:14px 14px max(12px,var(--bb,env(safe-area-inset-bottom,0px)))}.banda h2{font-size:29px}.banda .nota{font-size:17px;margin-top:4px}.banda .lista{margin-top:10px}}
@media (prefers-reduced-motion:reduce){.banda{animation:none}}
`;
