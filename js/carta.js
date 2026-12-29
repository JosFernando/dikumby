// O mapa grande: arrasta-se, aproxima-se, escolhe-se o que se quer ver e marca-se o destino.
import { clamp } from './util.js';
import { OX, OZ, LADO, NORTE, NOMES, BAIRROS, PLACES, zona } from './mapa.js';
import { LETRA, COR, casas, ruas, rota, chapa, seta, escrito, simboloDe, familiaDe, FAMILIAS } from './mapa2d.js';
import { corDe } from './rumo.js';
const $ = s => document.querySelector(s), CN = Math.cos(NORTE), SN = Math.sin(NORTE), hyp = Math.hypot;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };

// O norte verdadeiro fica para cima: as ruas do centro aparecem inclinadas, como no mapa da cidade
export class Vista {
  constructor(x = 0, z = 0, k = 1) { this.x = x; this.z = z; this.k = k; this.w = this.h = 1; this.min = 0.17; this.max = 4.5; }
  P(x, z) { const a = (x - this.x) * this.k, b = (z - this.z) * this.k; return [this.w / 2 + a * CN - b * SN, this.h / 2 + a * SN + b * CN]; }
  inv(px, py) { const a = (px - this.w / 2) / this.k, b = (py - this.h / 2) / this.k; return [this.x + a * CN + b * SN, this.z - a * SN + b * CN]; }
  anda(dx, dy) { this.x = clamp(this.x - (dx * CN + dy * SN) / this.k, OX, OX + LADO); this.z = clamp(this.z - (dy * CN - dx * SN) / this.k, OZ, OZ + LADO); }
  zum(k, px = this.w / 2, py = this.h / 2) { const [x, z] = this.inv(px, py); this.k = clamp(k, this.min, this.max); const [a, b] = this.inv(px, py); this.x += x - a; this.z += z - b; }
  // Rectângulo do mundo que se vê (com folga, por estar rodado)
  janela() { const L = [[0, 0], [this.w, 0], [0, this.h], [this.w, this.h]].map(p => this.inv(...p)), X = L.map(p => p[0]), Z = L.map(p => p[1]); return { x0: Math.min(...X), z0: Math.min(...Z), x1: Math.max(...X), z1: Math.max(...Z) }; }
  // Para lá do fim do mundo a terra e o mar continuam: estica-se a última linha da folha
  fora(c, m, J) {
    const X = OX + LADO, Z = OZ + LADO, F = 6000, S = m.width; if (J.x0 > OX && J.z0 > OZ && J.x1 < X && J.z1 < Z) return; c.drawImage(m, 0, 0, 1, S, OX - F, OZ, F + 1, LADO); c.drawImage(m, S - 1, 0, 1, S, X - 1, OZ, F, LADO); c.drawImage(m, 0, 0, S, 1, OX, OZ - F, LADO, F + 1); c.drawImage(m, 0, S - 1, S, 1, OX, Z - 1, LADO, F);
    c.drawImage(m, S - 1, 0, 1, 1, X - 1, OZ - F, F, F + 1); c.drawImage(m, S - 1, S - 1, 1, 1, X - 1, Z - 1, F, F); c.drawImage(m, 0, S - 1, 1, 1, OX - F, Z - 1, F + 1, F);
  }
  // Acerta a tela ao tamanho que tem na página e desenha o papel. Devolve o pincel, já em pontos da página
  papel(e, city, d, caminho, cor) {
    const w = this.w = e.clientWidth || 1, h = this.h = e.clientHeight || 1, k = this.k, c = e.getContext('2d'); if (e.width !== Math.round(w * d) || e.height !== Math.round(h * d)) { e.width = Math.round(w * d); e.height = Math.round(h * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = COR.mar; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.rotate(NORTE); c.scale(k, k); c.translate(-this.x, -this.z); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; const J = this.janela(); this.fora(c, city.map, J); c.drawImage(city.map, OX, OZ, LADO, LADO);
    if (k > 0.6) { casas(c, city, J); ruas(c, city, J); } else ruas(c, city, J, 3.4 / k, 2); rota(c, caminho, k, 7, cor); c.restore(); return c;
  }
}
// Textos sem sobreposição: o que chega primeiro fica com o lugar
export function lugares(w, h, ocupado = []) { return (x, y, a, b) => { if (x + a < 0 || x - a > w || y + b < 0 || y - b > h) return false; for (const q of ocupado) if (Math.abs(q[0] - x) < q[2] + a && Math.abs(q[1] - y) < q[3] + b) return false; ocupado.push([x, y, a, b]); return true; }; }
export function nomesDosBairros(c, v, cabe, { forte, menos = 0.52 } = {}) {
  c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [id, x, z, s] of [...NOMES].sort((a, b) => (b[0] === forte) - (a[0] === forte) || b[3] - a[3])) { if (s * (0.45 + v.k) < menos && id !== forte) continue; const f = clamp(13 + s * 9 * Math.sqrt(v.k + 0.15), 13, 32), [px, py] = v.P(x, z), t = BAIRROS[id][0].toUpperCase(); c.font = `800 ${f}px ${LETRA}`; c.letterSpacing = f * 0.07 + 'px'; const l = c.measureText(t).width / 2; if (cabe(px, py, l + 4, f * 0.62)) escrito(c, t, px, py, id === forte ? '#b8330f' : '#4d392c', COR.claro, 5); } c.letterSpacing = '0px';
}
// Dedos e rato: arrastar, dois dedos ou roda para aproximar; um toque parado chama toca(x, y)
export function gestos(c, v, mudou, toca) {
  const ds = new Map(); let m = 0, pin = 0; const meio = () => { const [a, b] = [...ds.values()]; return b ? [(a.x + b.x) / 2, (a.y + b.y) / 2, hyp(a.x - b.x, a.y - b.y)] : [a.x, a.y, 0]; }, em = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  c.addEventListener('pointerdown', e => { if (ds.size > 1) return; m = ds.size ? 99 : 0; ds.set(e.pointerId, { x: e.clientX, y: e.clientY }); pin = meio()[2]; try { c.setPointerCapture(e.pointerId); } catch { /* ponteiro já largado */ } });
  c.addEventListener('pointermove', e => { const d = ds.get(e.pointerId); if (!d) return; const [ax, ay] = meio(); d.x = e.clientX; d.y = e.clientY; const [bx, by, l] = meio(); m += Math.abs(bx - ax) + Math.abs(by - ay); if (m < 5 && !pin) return; v.anda(bx - ax, by - ay); if (pin > 10 && l > 10) { const r = c.getBoundingClientRect(); v.zum(v.k * l / pin, bx - r.left, by - r.top); pin = l; } mudou(); });
  const sai = e => { if (!ds.delete(e.pointerId)) return; pin = 0; if (ds.size || m >= 8 || e.type !== 'pointerup') return; toca(...em(e)); }; c.addEventListener('pointerup', sai); c.addEventListener('pointercancel', sai);
  c.addEventListener('wheel', e => { e.preventDefault(); v.zum(v.k * (e.deltaY < 0 ? 1.2 : 0.833), ...em(e)); mudou(); }, { passive: false });
}
const km = d => (d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(d / 10) * 10) + ' m');
// Sítios com nome próprio (os que só repetem o nome do bairro não precisam de chapa)
const SITIO = { oficina: 'ferramenta', porto: 'porto', farol: 'olho', marginal: 'palmeira', mercado: 'banca', fortaleza: 'monumento', mutamba: 'van', ginga: 'monumento', bungo: 'van', coqueiros: 'bola', palacio: 'monumento', assembleia: 'monumento', mausoleu: 'monumento', samba: 'barco', sambizanga: 'bola', hoji: 'banca', saopaulo: 'banca', cidadela: 'bola', congolenses: 'banca', independencia: 'monumento', aeroporto: 'aviao', mussulo: 'barco', benfica: 'banca', miradouro: 'olho', estadio: 'bola' };

export class Carta {
  constructor(hud) { this.H = hud; this.g = hud.g; this.v = new Vista(0, 0, 1.1); this.e = $('#bigmap'); this.alvos = []; gestos(this.e, this.v, () => this.pede(), (x, y) => this.toca(x, y)); this.monta(); }
  get esconde() { return (this.g.opt.mapa ||= {}); }
  // Botões: o que se quer ver, aproximar, afastar e voltar a quem joga
  monta() {
    const M = $('#map'), f = this.bar = el('nav'); f.id = 'mapbar'; f.setAttribute('aria-label', 'O que o mapa mostra'); for (const [id, nome, simb, cor] of FAMILIAS) { const b = el('button'), c = el('canvas'); b.type = 'button'; b.dataset.f = id; c.width = c.height = 52; chapa(c.getContext('2d'), 26, 26, { s: 2.1, simb, cor }); b.append(c, el('span', '', nome)); b.onclick = () => { const E = this.esconde; if (E[id]) delete E[id]; else E[id] = 1; this.g.audio.ui?.(0); this.g.guardaOpt(); this.marca(); this.pede(); }; f.append(b); }
    const z = el('div'); z.id = 'mapzoom'; for (const [t, d, fz] of [['+', 'Aproximar', () => this.v.zum(this.v.k * 1.5)], ['−', 'Afastar', () => this.v.zum(this.v.k / 1.5)], ['', 'Onde estou', () => this.centra()]]) { const b = el('button', t ? '' : 'eu', t); b.type = 'button'; b.setAttribute('aria-label', d); b.title = d; if (!t) { const c = el('canvas'); c.width = c.height = 44; seta(c.getContext('2d'), 22, 24, 0, 1.35); b.append(c); } b.onclick = () => { fz(); this.g.audio.ui?.(0); this.pede(); }; z.append(b); }
    this.dest = el('p', 'destino'); this.dest.hidden = true; const bt = (t, k, f) => { const x = el('button', k, t); x.type = 'button'; x.onclick = f; return x; }; this.ja = bt('Ir já para lá', 'ja', () => { const g = this.g, p = g.n.m.caminho?.linha?.passo; if (!p?.onde) return; g.toggleMap(); g.n.m.caminho.vai(p); }); this.tira = bt('Tirar', '', () => { this.g.userGoal(); this.nome = ''; this.g.gps(0); this.pede(); }); this.dest.append(el('b'), el('span'), this.ja, this.tira); M.querySelector('header h2').after(this.dest); M.append(f, z);
  }
  marca() { for (const b of this.bar.children) b.setAttribute('aria-pressed', !this.esconde[b.dataset.f]); }
  centra() { const F = this.g.focus; this.v.x = F.x; this.v.z = F.z; }
  // Ao abrir: quem joga ao meio; havendo destino, ficam os dois à vista
  enquadra() {
    const e = this.e, v = this.v, F = this.g.focus, G = this.g.goal, W = e.clientWidth, H = e.clientHeight, tel = this.g.tel; this.centra(); v.k = clamp(Math.min(W, H) / (tel ? 620 : 900), 0.5, 1.4); if (!G) return;
    const dx = G[0] - F.x, dz = G[1] - F.z, a = Math.abs(dx * CN - dz * SN), b = Math.abs(dx * SN + dz * CN), k = Math.min((W - (tel ? 190 : 260)) / (a || 1), (H - (tel ? 196 : 260)) / (b || 1)); v.x = F.x + dx / 2; v.z = F.z + dz / 2; v.k = clamp(k, v.min, v.k); /* a barra de baixo é mais alta do que a de cima */ v.anda(0, tel ? -10 : -8);
  }
  pede() { if (this.mp) return; this.mp = requestAnimationFrame(() => { this.mp = 0; if (!$('#map').hidden) this.desenha(); }); }
  abre(on) { $('#map').hidden = !on; if (!on) return; this.g.gps(0); this.enquadra(); this.marca(); this.desenha(); }
  // Um toque: numa chapa vai para esse sítio; ao pé do destino tira-o; noutro lado marca ali
  toca(px, py) {
    const g = this.g, v = this.v; let m = this.g.tel ? 26 : 18, q = null; for (const a of this.alvos) { const d = hyp(a.px - px, a.py - (a.alvo ? 18 : 0) - py); if (d < m) { m = d; q = a; } } const [x, z] = q ? [q.x, q.z] : v.inv(px, py), G = g.goalUser, U = g.goalGuia;
    /* tocar no que o guia já mostra é querer ir para lá: tira-se o que se tinha marcado */ if ((q && U && hyp(U[0] - x, U[1] - z) < 4) || (G && hyp(G[0] - x, G[1] - z) < 16 / v.k + 14)) { g.userGoal(); this.nome = ''; } else { g.userGoal(clamp(x, OX + 5, OX + LADO - 5), clamp(z, OZ + 5, OZ + LADO - 5)); this.nome = q?.nome || ''; } g.gps(0); g.audio.ui?.(0); this.pede();
  }
  // O que os botões e a barra de cima tapam: ali não vale a pena escrever nada
  tapado() { const b = this.e.getBoundingClientRect(); return [...$('#map').querySelectorAll('nav,#mapzoom,header' + (this.g.tel ? ' p,header button' : ''))].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2, r.width / 2 + 3, r.height / 2 + 3]); }
  desenha() {
    this.diz(this.g.focus); const g = this.g, v = this.v, H = this.H, G = g.goal, cor = !G || g.linha ? COR.rota : corDe(G === g.goalUser ? 'meu' : 'missao'), c = v.papel(this.e, g.city, H.dpr, g.route, cor), { w, h, k } = v, tel = !!g.tel, E = this.esconde, P = (x, z) => v.P(x, z), F = g.focus, cabe = lugares(w, h, this.tapado()), A = this.alvos = [], s0 = tel ? 1.15 : 1;
    // Primeiro reservam-se os lugares das chapas, para os nomes não lhes caírem em cima
    const poe = (x, z, o) => { const [px, py] = P(x, z); if (px < -20 || py < -20 || px > w + 20 || py > h + 30) return; A.push({ x, z, px, py, ...o }); }, L = [];
    if (!E.cidade || !E.carros) for (const id in SITIO) { const p = PLACES[id], of = id === 'oficina'; if (E[of ? 'carros' : 'cidade']) continue; poe(p.x, p.z, { simb: SITIO[id], cor: of ? '#f0652f' : '#6b5a49', nome: p.nome, s: of ? 1 : 0.86, r: k > 0.5 ? 1 : 3 }); }
    if (!E.transportes) { if (k > 0.8) for (const s of g.city.stops) poe(s[0], s[1], { simb: 'van', cor: '#2c6fb3', s: 0.7, r: 4, nome: 'Paragem' }); if (g.lancha) poe(g.lancha.pos.x, g.lancha.pos.z, { simb: 'barco', cor: '#2c6fb3', nome: 'Lancha', r: 3 }); }
    for (const q of g.marcas.values()) if (q.raio && !(q.quando && !q.quando(g))) { const [px, py] = P(q.x, q.z); c.fillStyle = 'rgba(255,201,60,.26)'; c.strokeStyle = q.cor || '#ffc93c'; c.lineWidth = 2.5; c.beginPath(); c.arc(px, py, q.raio * k, 0, 7); c.fill(); c.stroke(); }
    for (const [id, q] of g.marcas) { if (q.quando && !q.quando(g)) continue; const f = familiaDe(id, q), seu = q.letra === '•' || !(q.longe < 1e6) && f !== 'missoes'; if (E[f] && !seu) continue; if (q.so === 'perto' && k < 0.5) continue; poe(q.x, q.z, { simb: simboloDe(id, q), letra: q.letra, cor: q.cor, nome: q.nome, r: seu ? 0 : f === 'missoes' ? 1 : 2 }); }
    const U = !g.goalM && g.goalGuia; if (g.nextAt && !g.missions.run && !(U && hyp(U[0] - g.nextAt[0], U[1] - g.nextAt[1]) < 4)) poe(...g.nextAt, { simb: 'sol', cor: '#19a7bd', nome: g.missions.list[g.missions.done]?.t, r: 1 }); if (g.goalM) poe(...g.goalM, { simb: 'alvo', cor: corDe('missao'), nome: 'Objectivo', alvo: 1, s: 1.3, r: -3 }); if (U) poe(...U, { simb: 'alvo', cor: corDe('guia'), nome: g.n.m.caminho?.linha?.nome || 'Passo seguinte', alvo: 1, s: G === U ? 1.3 : 1, r: -1 }); if (g.goalUser) poe(...g.goalUser, { simb: 'bandeira', cor: COR.rota, nome: this.nome, alvo: 1, s: 1.2, r: -2 });
    A.sort((a, b) => a.r - b.r); const reserva = (de, ate) => { for (const a of A) if (a.r >= de && a.r < ate) { a.s = (a.s || 0.95) * s0; const y = a.py - (a.alvo ? 18 * a.s : 0); a.cabe = a.r < 1 ? (cabe(a.px, y, 11 * a.s, 11 * a.s), true) : cabe(a.px, y, 9 * a.s, 9 * a.s); } }, corte = k < 0.5 ? 2 : 9; reserva(-9, corte);
    nomesDosBairros(c, v, cabe, { forte: zona(F.x, F.z)?.id }); reserva(corte, 9);
    if (k > 0.95) this.nomesDasRuas(c, cabe);
    for (let i = A.length - 1; i >= 0; i--) { const a = A[i]; if (a.cabe) chapa(c, a.px, a.py, a); }
    c.font = `700 ${tel ? 15 : 14}px ${LETRA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const a of A) { if (!a.cabe || !a.nome || a.r === 4 || (a.r > 0 && k < (a.r === 1 ? 0.62 : 0.85))) continue; const y = a.py + (a.alvo ? 9 : 17 * a.s); if (cabe(a.px, y, c.measureText(a.nome).width / 2 + 2, 8)) escrito(c, a.nome, a.px, y); }
    if (g.rede?.on && g.mundo.nomes) for (const a of g.rede.malta()) { const [x, y] = P(a.pos.x, a.pos.z); chapa(c, x, y, { letra: a.nome[0].toUpperCase(), cor: a.cor, s: 1.15 * s0 }); c.font = `800 15px ${LETRA}`; c.textAlign = 'center'; escrito(c, a.nome, x, y - 20 * s0, '#231811'); }
    { const [x, y] = P(F.x, F.z), u = g.player.car, hy = u ? Math.atan2(u.fwd.x, u.fwd.z) : g.player.yaw; c.fillStyle = 'rgba(212,42,28,.2)'; c.beginPath(); c.arc(x, y, 22 * s0, 0, 7); c.fill(); seta(c, x, y, Math.PI - hy + NORTE, 1.1 * s0); }
    this.moldura(c, w, h, k);
  }
  nomesDasRuas(c, cabe) {
    const v = this.v, { w, h, k } = v, vi = new Map(); c.font = `700 ${clamp(10 + k * 2.2, 12, 17)}px ${LETRA}`; for (const q of this.g.city.edges) { if (!q.nome || q.len * k < 90) continue; const n = q.pts.length, i = n >> 1, a = q.pts[Math.max(0, i - 1)], b = q.pts[i], [px, py] = v.P((a[0] + b[0]) / 2, (a[2] + b[2]) / 2); if (px < 20 || py < 20 || px > w - 20 || py > h - 20) continue; const L = vi.get(q.nome) || []; if (L.some(o => hyp(o[0] - px, o[1] - py) < 330)) continue; const l = c.measureText(q.nome).width; if (l > q.len * k * 1.15) continue;
      const A = v.P(a[0], a[2]), B = v.P(b[0], b[2]); let r = Math.atan2(B[1] - A[1], B[0] - A[0]); if (Math.abs(r) > Math.PI / 2) r += Math.PI; const co = Math.abs(Math.cos(r)), si = Math.abs(Math.sin(r)); if (!cabe(px, py, l / 2 * co + 8 * si, l / 2 * si + 8 * co)) continue; L.push([px, py]); vi.set(q.nome, L); c.save(); c.translate(px, py); c.rotate(r); escrito(c, q.nome, 0, 0.5, '#5d4938', COR.claro, 3.5); c.restore(); }
  }
  // Norte, escala e origem dos dados
  moldura(c, w, h, k) {
    const tel = !!this.g.tel, x = tel ? 30 : 34, y = h - (tel ? 88 : 92); c.save(); c.translate(x, y); c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill(); c.fillStyle = '#d42a1c'; c.beginPath(); c.moveTo(0, -8); c.lineTo(5, 5); c.lineTo(-5, 5); c.fill(); c.fillStyle = '#8b7c6c'; c.beginPath(); c.moveTo(0, 17); c.lineTo(5, 5); c.lineTo(-5, 5); c.fill(); c.font = `800 12px ${LETRA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#231811'; c.fillText('N', 0, -13); c.restore();
    const L = [25, 50, 100, 200, 400, 800].find(q => q * k > 56) || 800, a = L * k, X = x + 30; c.fillStyle = '#231811'; c.fillRect(X, y + 9, a, 3); c.fillRect(X, y + 4, 2, 8); c.fillRect(X + a - 2, y + 4, 2, 8); c.font = `700 13px ${LETRA}`; c.textAlign = 'left'; escrito(c, L + ' m', X, y - 4, '#231811', COR.claro, 3);
    c.font = '10px Arial'; const t = 'Baseado em dados © colaboradores do OpenStreetMap (ODbL), encolhidos para o jogo', l = c.measureText(t).width; c.fillStyle = 'rgba(255,252,245,.8)'; c.fillRect(0, h - 15, l + 12, 15); c.fillStyle = '#4d392c'; c.textBaseline = 'middle'; c.fillText(t, 6, h - 7);
  }
  // Em cima: o que se procura agora e a que distância fica. O passo do guia traz o botão que leva já para lá; a marca de quem joga, o que a tira
  diz(F) {
    const g = this.g, G = g.linha ? null : g.goal, d = this.dest, meu = G && G === g.goalUser, guia = G && G === g.goalGuia, L = g.n.m.caminho?.linha; d.hidden = !G; $('#map').classList.toggle('vai', !!G); if (!G) return; d.style.setProperty('--c', corDe(meu ? 'meu' : 'missao')); this.tira.hidden = !meu; this.ja.hidden = !guia || !L?.passo?.onde || g.police.level > 0 || hyp(G[0] - F.x, G[1] - F.z) < 40;
    d.children[0].textContent = meu ? this.nome || zona(G[0], G[1])?.[0] || 'Destino' : guia ? L?.t || 'Passo seguinte' : g.avisos?.obQ || 'Objectivo'; d.children[1].textContent = km(hyp(G[0] - F.x, G[1] - F.z)); }
}
