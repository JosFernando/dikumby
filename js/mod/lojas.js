// Cantinas e mini-mercados: entra-se, tira-se da prateleira para o saco e paga-se ao balcão, de mão em mão. Quem sai sem
// pagar ouve gritar «gatuno»; quem assalta a caixa ouve o alarme, e a casa não se esquece.
import * as THREE from 'three';
import { el } from '../nucleo.js';
import { LOJAS, LOJA, COISA } from '../lojas/lista.js';
import { ergue, mexe, TAM, SAIDA, SITIO, FR0, TAMPO, doFr, noFr } from '../lojas/sala.js';
import { caixa } from '../roubos/pecas.js';
import { Saco, Tira, Compra, Caixa, arruma, obriga, FALA } from '../lojas/balcao.js';
import { limpa, naFrente } from '../missoes/luz_sitios.js';
import { TEMAS } from '../lojas/temas.js';
import { POSE } from '../gente/poses.js';
import { gesto } from '../gente/gestos.js';
import { ALTO, Sala } from '../interior.js';
import { atende, trato } from '../portas/gente.js';
import { col, shade } from '../geo.js';
import { clamp, fmtKz, wrapAngle } from '../util.js';
const { sin, cos, abs, min, max, hypot, atan2, PI, random, round, floor } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = a => a[(random() * a.length) | 0], rnd = (a, b) => a + (b - a) * random(), CABE = 8, MEMORIA = 5, MUSICA = ['semba', 'kizomba', 'rebita', 'quilapanga', 'afrohouse', 'kazukuta'];
const CSS = `#lojasaco{align-self:center;background:rgba(14,20,24,.76);padding:5px 14px;border-radius:4px;font:600 17px/1.25 var(--ui);color:var(--salt)}#lojasaco b{font-weight:800;color:#ffc46b;margin-left:8px;font-variant-numeric:tabular-nums}.toque #lojasaco{font-size:15px;padding:3px 11px}`;
const DIZ = {
  entra: ['Boas! Fica à vontade.', 'Entra, entra. Está tudo fresco.', 'A casa é tua! O que vai ser?', 'Boas! Tira o que quiseres e paga aqui.'],
  tu: ['Tu?! Primeiro pagas o que levaste!', 'Olha quem voltou… Primeiro paga o que deves!'], quites: ['Está bem. Assim já nos entendemos.', 'Pronto. Conta saldada.'],
  arma: ['Epá, guarda isso! Aqui há gente!', 'Ei, ei! Isso aqui dentro não!'], fiado: ['Fiado? Está ali escrito: hoje não.', 'Amanhã, talvez. Hoje paga-se.'], ha: ['Bebidas no frigorífico, o resto na estante, o pão é aqui.', 'O pão chegou agora. E a gasosa está a gelar.'],
  nada: ['Então fica à vontade.', 'Quando quiseres, estou aqui.'], fora: ['Ei! Não pagaste isso!', 'GATUNO! Volta aqui com isso!', 'Agarra! Levou-me a loja no saco!'], devolve: ['Assim, sim. Para a próxima, paga antes.'],
  pau: ['Rua! A polícia já vem a caminho!', 'Achas que tenho medo? Rua!'], grito: ['Aiué! Mamã!', 'É assalto! Baixa-te!', 'Socorro!'], rua: 'O segurança pôs-te na rua',
};

// ---------- As frentes, na cidade ----------
export function constroi(c) {
  c.lojas = {};
  for (const l of LOJAS) {
    let f = null, u = 0; for (let k = 0; k < 6; k++) { [f, u] = limpa(c, { perto: l.perto, bairro: l.bairro, larg: 5.4, alt: 3, W: 2.4, D: 5, max: 460 }); if (!f || !c.sagrado?.(f.frente.x, f.frente.z, 6)) break; } if (!f) { f = c.fachada({ perto: l.perto, bairro: l.bairro, larg: 5, alt: 2.8, max: 700 }); u = 0; } if (!f) { console.warn('lojas: sem parede para ' + l.nome); continue; }
    const F = { ...f.frente }, B = (...a) => c.naFachada(f, ...a), esc = l.toldo, L = f.larg / 2 - 0.1; c.portaria(f, { u, letreiro: l.placa, fundo: l.fundo, cor: l.cor, porta: '#48636a', aro: '#e8e2d2', larg: 1.3, montra: true, toldo: l.toldo, patamar: min(2.5, f.larg / 2 - abs(u)), neon: l.id === 'marecheia' ? l.toldo : undefined });
    // À porta: grades vazias, saco de carvão, botijas azuis, quadro do que há hoje, cadeira de plástico de quem lá passa a tarde
    const cabe = (a, b) => max(abs(a), abs(b)) < L; if (cabe(u - 1.5, u - 1.02)) { for (let j = 0; j < 3; j++) { B(u - 1.5, u - 1.04, j * 0.27, j * 0.27 + 0.25, 0.14, 0.48, j % 2 ? '#1c62b8' : '#c8391f'); B(u - 1.505, u - 1.035, j * 0.27 + 0.09, j * 0.27 + 0.14, 0.135, 0.485, shade(j % 2 ? '#1c62b8' : '#c8391f', 0.6)); } }
    if (cabe(u + 1, u + 1.6)) { B(u + 1.02, u + 1.58, 0.18, 1.02, 0.3, 0.33, '#5b3a22'); B(u + 1.06, u + 1.54, 0.24, 0.98, 0.33, 0.336, '#1d2b26'); for (let j = 0; j < 4; j++) B(u + 1.11, u + 1.35 + (j * 7 % 3) * 0.05, 0.84 - j * 0.15, 0.87 - j * 0.15, 0.336, 0.339, ['#f0b429', '#f7f1e3', '#f7f1e3', '#8fd0c0'][j]); for (const s of [1.05, 1.53]) B(u + s, u + s + 0.03, 0, 0.2, 0.28, 0.35, '#5b3a22'); }
    const g = c.dgb(f.x, f.z); if (cabe(u - 2.4, u - 1.8)) for (let i = 0; i < 2; i++) { const q = naFrente(f, u - 1.86 - i * 0.36, 0.3); g.lathe(q.x, q.z, [[0.001, f.y], [0.14, f.y + 0.02], [0.15, f.y + 0.1], [0.15, f.y + 0.42], [0.09, f.y + 0.53], [0.001, f.y + 0.54]], 10, col('#2a6fb0'), [9, 1, 1, 0.3]); g.lathe(q.x, q.z, [[0.07, f.y + 0.53], [0.075, f.y + 0.62], [0.05, f.y + 0.62]], 8, shade('#2a6fb0', 0.7), [9, 1, 1, 0.3]); }
    const p = naFrente(f, u, 1.9); c.lamps.push([p.x, p.z, 7.5, 1, 0.9, 0.72]); (c.livre ||= []).push([p.x, p.z, 2.3]); c.lojas[l.id] = { ...F, nx: f.nx, nz: f.nz, f };
  }
}

export default class Lojas {
  constructor(g) {
    const n = g.n, C = g.city.lojas || {}; this.g = g; this.manda = {}; /* os testes: { vazia: true } tira os clientes */ this.mem = {}; this.mochila = {}; this.saco = new Saco(g); this.s = null; this.al = null; this.F = FALA; n.estilo('lojas', CSS);
    for (const l of LOJAS) {
      const F = C[l.id]; if (!F) continue; const aberta = () => this.aberta(l);
      n.interior(this.def(l, { x: F.x, z: F.z, y: F.y, yaw: F.yaw, r: 1.7, semPolicia: true, quando: aberta, texto: () => `Entrar · ${l.nome}`, marca: { letra: 'Lj', cor: l.toldo, nome: l.nome, longe: 210 } }));
      n.lugar({ id: 'fechada:' + l.id, x: F.x, z: F.z, y: F.y, r: 1.5, quando: () => !aberta(), texto: `Fechado · abre às ${l.abre[0]}h`, faz: () => { gesto(g, 'mexe', { seg: 0.9, alvo: V(F.x - F.nx * 1.1, F.y + 1.3, F.z - F.nz * 1.1) }); g.audio.golpe?.('corpo', 0.2, F.x, F.y + 1.3, F.z); } });
      this.arromba(l, F, 1.1, 1.5, aberta);
    }
    n.dica({ id: 'loja', grupo: 'Lojas', titulo: 'Tira e paga ao balcão', txt: 'Tira o que quiseres da estante ou do frigorífico e paga <b>ao balcão</b>.' });
    n.dica({ id: 'despensa', grupo: 'Lojas', titulo: 'Compras para casa', txt: 'Arruma-as na cozinha de casa: cozinhas sem pagar, até acabarem as doses.' });
    n.dica({ id: 'comida', grupo: 'Lojas', titulo: 'O que levas para comer', txt: 'Está na mochila: <b>H</b>. Comer e beber dá vida e fôlego.', toque: 'Está na mochila: <b>Mais</b> e depois <b>Mochila</b>. Dá vida e fôlego.' });
    n.ouve('saiu', (id, s) => this.naRua(id, s)); n.ouve('devolveu', k => this.quites(k)); for (const q of ['morto', 'detido']) n.ouve(q, () => this.larga());
  }
  // De noite, com a porta fechada: arrombar (js/mod/roubos.js). fora: a que distância da parede está o sítio da porta
  arromba(l, F, fora, r, aberta) {
    const n = this.g.n; n.lugar({ id: 'arromba:' + l.id, x: F.x, z: F.z, y: F.y, r, tecla: 'G', semPolicia: true, quando: () => !aberta() && !!n.m.roubos?.pode(), texto: 'Arrombar a porta', faz: () => n.m.roubos.porta(l, { x: F.x - F.nx * fora, y: F.y, z: F.z - F.nz * fora, nx: F.nx, nz: F.nz, w: 0.65 }, async () => { const s = n.salas.get('loja:' + l.id); if (!s || n.dentro) return; s.vazia = true; if (!await s.entra()) s.vazia = false; }) });
  }
  // ---------- A sala ----------
  // l.sala: planta própria (js/hiper): { tam, saida, vao, ergue, mexe }
  def(l, porta) { const Z = l.sala || {}, E = Z.ergue || ergue; return { id: 'loja:' + l.id, nome: l.nome, legenda: l.legenda || `Ao balcão: ${l.quem}`, semMissao: true, armas: true, loja: l, porta, tam: Z.tam || TAM, saida: [Z.saida ?? SAIDA], vao: Z.vao || 1.3, cores: { chao: l.chao, parede: l.parede, tecto: '#e9ebe6' }, pisos: { chao: 'mosaico' }, luz: Z.luz || [0.27, 0.27, 0.265], corPorta: l.corPorta || '#48636a', sairTexto: () => (this.s?.itens.length && !this.s.vazia ? 'Sair sem pagar' : 'Sair'), constroi: (k, s) => E(k, s, l, this), entra: s => this.chega(s), saiu: s => this.sai(s), update: (s, dt) => this.dentro(s, dt) }; }
  // Qualquer cantina com letreiro (js/mod/portas.js, que a deita abaixo à saída): as cores são as dela, e ao balcão está sempre a mesma pessoa
  daRua(q) {
    const p = atende(q), porta = { x: q.x, z: q.z, y: q.y, yaw: q.yaw }; this.g.city.lojas[q.id] = { ...porta, nx: q.nx, nz: q.nz };
    return new Sala(this.g.n, this.def({ id: q.id, nome: q.nome, quem: trato(p), look: p.look, v: p.v, caixa: [1800 + 100 * floor(q.sd * 12), 4000 + 100 * floor(q.sd * 30)], parede: q.parede, faixa: q.faixa, chao: q.chao, toldo: q.toldo, abre: q.abre, tema: q.tema, ha: TEMAS[q.tema]?.ha, musica: MUSICA[q.i % MUSICA.length] }, porta));
  }
  // ---------- Contas ----------
  get dia() { return this.g.n.m.perfil?.dia ?? 0; }
  aberta(l) { const h = this.g.sky.hour, [a, b] = l.abre; return h >= a && h < b; }
  nome(s) { return s.def.loja.nome; }
  custa(id, s) { return this.g.n.preco('loja', s?.def.loja.preco?.(id) ?? COISA[id].p); }
  total(s) { return s.itens.reduce((a, id) => a + this.custa(id, s), 0); }
  cabe(s) { return s.carro ? s.carro.CABE : CABE; }
  de(id) { const m = this.mem[id]; if (m && this.dia - m.d > MEMORIA) { delete this.mem[id]; return null; } return m || null; }
  avisada(id) { const m = this.de(id); return !!m?.r && this.dia - m.d <= 2; }
  naGaveta(s) { const l = s.def.loja; return s.kz ||= round((this.avisada(l.id) ? rnd(300, 900) : rnd(...l.caixa)) / 100) * 100; }
  guarda() { const m = Object.keys(this.mem), k = Object.keys(this.mochila); return m.length || k.length ? { m: Object.fromEntries(m.map(q => [q, [this.mem[q].d, this.mem[q].k, this.mem[q].r ? 1 : 0]])), s: { ...this.mochila } } : undefined; }
  carrega(o) { this.larga(); this.mem = {}; this.mochila = {}; for (const id in o?.m || {}) if ((LOJA[id] || /^r\d{1,4}$|^hiper[kv]$/.test(id)) && Array.isArray(o.m[id])) { const [d, k, r] = o.m[id]; this.mem[id] = { d: +d || 0, k: clamp(+k || 0, 0, 99999), r: r ? 1 : 0 }; } for (const id in o?.s || {}) if (COISA[id]) this.mochila[id] = clamp(o.s[id] | 0, 0, 99); }
  larga() { this.saco.fecha(true); if (this.s) { this.s.itens = []; this.s.pagos = []; } this.al = null; this.chip(); this.radio?.para(); this.radio = null; }
  diz(e, L, seg = 2.4) { if (e && !e.gone) this.g.vida.fala.diz(e, typeof L === 'string' ? L : pick(L), seg, 1.95); }
  // Uma linha só, enquanto há coisas no saco
  chip(s) {
    const k = s?.itens.length || 0, c = this.c; if (!k) { if (c) c.hidden = true; return; } if (!c) { this.c = el('p'); this.c.id = 'lojasaco'; document.querySelector('#low')?.prepend(this.c); } const L = [...new Set(s.itens)].map(id => { const q = s.itens.filter(x => x === id).length; return (q > 1 ? q + ' × ' : '') + COISA[id].n; }); this.c.hidden = false; this.c.textContent = L.length > 3 ? `${k} coisas no ${s.carro ? 'carrinho' : 'saco'}` : L.join(', '); this.c.append(el('b', '', fmtKz(this.total(s))));
  }
  meteu(s, id) { s.itens.push(id); this.chip(s); }
  tirou(s, id) { const i = s.itens.lastIndexOf(id); if (i >= 0) s.itens.splice(i, 1); this.chip(s); if (!s.itens.length && !s.pagos.length) this.dobra = this.g.time + 1.2; }
  pagou(s, itens, total) { const g = this.g; s.pagos.push(...itens); s.itens = []; g.stats.compras = (g.stats.compras || 0) + 1; g.n.avisa('comprou', 'cantina', total); this.chip(s); }

  // ---------- Lá dentro ----------
  chega(s) {
    const g = this.g, l = s.def.loja, m = this.de(l.id), V1 = o => (s.gente.includes(o.e) ? o.e : null); this.s = s; this.saco.fecha(true); s.itens = []; s.pagos = []; s.negou = s.roubada = s.medo = false; s.kz = 0; s.gavQ = 0; s.t = 0; this.dobra = 0; for (const q of s.prod) for (const M of q.M) M.visible = true; for (const q of s.notas) q.visible = true; for (const v of s.vidros) v.q = v.a = 0; s.poeVisor(0); s.dono = V1(s.oDono); s.seg = V1(s.oGuarda); s.cl = s.fregues.map(V1); s.cl.forEach((e, i) => { if (e) e.gesto(s.fregues[i].modo === 'telefona' ? POSE.telefona : POSE.olha, 1e9, s.fregues[i].modo === 'telefona' ? 'telefone' : null); });
    s.zangada = !!m?.k && !s.vazia; l.sala?.chega?.(s); if (s.vazia) { this.noite(s); return; } if (!l.sala) g.n.daqui(0.9, () => { if (g.n.dentro === s && !s.medo) this.diz(s.dono, m?.k ? DIZ.tu : DIZ.entra, 2.6); }); g.n.daqui(3.4, () => { if (g.n.dentro === s) g.n.ensina('loja'); }); this.radio = g.n.m.musica?.coluna?.({ id: 'cantina', sala: s.id, x: s.O.x + (l.sala ? 0 : 2.4), y: ALTO + 2.2, z: s.O.z - 3, genero: l.musica || MUSICA[LOJAS.indexOf(l)] || 'semba', raio: l.sala ? 46 : 22, volume: 0.32, corte: 2600, muro: 1 });
  }
  sai(s) { this.radio?.para(); this.radio = null; this.chip(); s.cx?.removeFromParent(); s.cx = null; }
  // O que está mais à mão: perto de onde se fica a tirar, e virado para lá
  aFrente(s, x, z) { if (s.carro) return s.carro.aFrente(s, x, z); const y = this.g.player.yaw; let b = null, m = 0.95; for (const q of s.prod) { const d = hypot(x - q.pe[0], z - q.pe[1]), a = abs(wrapAngle(atan2(q.p[0] - x, q.p[2] - z) - y)); if (a > 1.25) continue; const k = d + a * 0.3; if (k < m) { m = k; b = q; } } return b; }
  dentro(s, dt) {
    const g = this.g, n = g.n, p = g.player, l = s.def.loja, f = (l.sala?.escolhe?.(s), s.fr || FR0); (l.sala?.mexe || mexe)(s, dt); s.t += dt; if (!p.emb) { if (this.saco.aberto && !this.saco.pouso && !s.carro) this.saco.segue(); if (this.dobra && g.time > this.dobra) { this.dobra = 0; if (!s.itens.length && !s.pagos.length) this.saco.fecha(); } } this.reage(s); if (this.al?.s === s) g.police.seen = 0;
    if (p.emb || !n.livre()) { this.pT = g.time; return; } const x = p.pos.x - s.O.x, z = p.pos.z - s.O.z, e = s.dono, bom = e && !e.gone && e.st === 'idle' && !s.medo, arma = !!n.m.armas?.visivel;
    if ((!s.roubada || s.vazia) && !s.medo) { const q = this.aFrente(s, x, z); if (q) { const o = COISA[q.id], ha = q.M.some(m => m.visible), tem = s.itens.includes(q.id); if (ha && s.itens.length < this.cabe(s) && n.accao('tira:' + q.id, s.vazia ? `Tirar ${o.a}` : `Tirar ${o.a} · ${fmtKz(this.custa(q.id, s))}`, { d: 0.4 })) p.emb = s.carro ? s.carro.cena(s, q) : new Tira(p, this, s, q); else if (tem && (s.carro || q.M.some(m => !m.visible)) && n.accao('volta:' + q.id, 'Pôr de volta', { tecla: 'G', d: 0.4 })) p.emb = s.carro ? s.carro.cena(s, q, true) : new Tira(p, this, s, q, true); if (p.emb) return; } }
    if (s.vazia) { this.gaveta(s, x, z); return; }
    // Ao balcão
    const [bx, bz] = doFr(f, x, z), aoB = bz < (l.sala ? 1.2 : 0.35) && bz > -1 && bx > (l.sala ? -1.6 : -0.2) && bx < 2.3 && (s.carro ? bx < 0.7 : cos(p.yaw - PI - f.r) > 0.35); if (!aoB || p.speed > 0.8) this.pT = g.time; if (!aoB || !e || e.gone) return; const T = this.total(s);
    if (bom && s.zangada) { const k = this.de(l.id)?.k || 0; if (n.accao('divida', `Pagar o que deves · ${fmtKz(k)}`, { d: 0.6 })) this.salda(s, k); } else if (bom && T) { if (n.accao('paga', `Pagar · ${fmtKz(T)}`, { d: 0.6 })) this.compra(s, T); } else if (bom && n.accao('fala', `Falar com ${s.quem || l.quem}`, { d: 0.9 })) this.conversa(s).catch(q => n.erro('lojas', q));
    if (!s.roubada && e.st === 'idle' && (arma || g.time - (this.pT || 0) > 0.9) && !g.missions.run && n.accao('caixa', 'Assaltar a caixa', { tecla: 'G', d: 0.7 })) { /* de mãos vazias ninguém abre a caixa: puxa-se da arma que se leva */ const R = n.m.roubos; if (R && !obriga.jeito && !(arma && R.serve(n.m.armas.id))) { const id = R.arma(); if (!id) R.precisaArma(); else if (n.m.armas.escolhe(id, 1)) s.puxou = g.time + 1; return; } this.assalta(s); }
    if (s.puxou) { if (arma && !s.roubada && e.st === 'idle') { s.puxou = 0; this.assalta(s); } else if (g.time > s.puxou) s.puxou = 0; }
  }
  assalta(s) { const p = this.g.player; s.carro?.larga(); p.emb = new Caixa(p, this, s); }
  compra(s, T) { const g = this.g, p = g.player; if (!g.n.tem(T)) { this.diz(s.dono, FALA.falta, 2.8); g.audio.ui?.(2); g.hud.toast(`Faltam ${fmtKz(T - p.money)}. Põe alguma coisa de volta.`, 'alerta'); return; } const fim = () => { if (s.pagos.length) g.n.ensina(s.pagos.some(q => COISA[q].t === 'casa') ? 'despensa' : 'comida'); }; p.emb = s.carro ? s.carro.compra(s, fim) : new Compra(p, this, s, fim); }
  salda(s, k) { const g = this.g; if (!g.n.paga(k, 'Conta saldada')) return; gesto(g, 'da', { seg: 1.1 }); s.zangada = false; delete this.mem[s.def.loja.id]; this.diz(s.dono, DIZ.quites, 2.6); }
  async conversa(s) {
    const n = this.g.n, l = s.def.loja, e = s.dono, diz = (t, op) => n.conversa(s.quem || l.quem, t, op, { corpo: e, seg: 14 }); let r = await diz(pick(['Boas! O que é que vai ser?', 'Diz lá. Já escolheste?']), [{ t: '«O que é que há?»', v: 1 }, { t: '«Dá para levar fiado?»', v: 2 }, { t: '«Estou só a ver.»', v: 0 }]); if (n.dentro !== s || r === null) return; if (r === 1) await diz(l.ha || pick(DIZ.ha)); else if (r === 2) await diz(pick(DIZ.fiado)); else this.diz(e, DIZ.nada, 2);
  }
  // De noite não está cá ninguém: a caixa do dinheiro ficou em cima do balcão, fechada à chave
  noite(s) {
    const g = this.g, c = s.caixas?.find(q => q.aberta) || s.caixas?.[0], f = c?.fr || FR0, [x, z] = noFr(f, ...SITIO.saco), [px, pz] = noFr(f, SITIO.saco[0], SITIO.cliente[1] + 0.02), m = s.cx = caixa(g); m.position.set(x, TAMPO, z); m.rotation.y = f.r; s.grupo.add(m); s.cxP = [px, pz, f.r + PI];
  }
  gaveta(s, x, z) {
    const n = this.g.n, R = n.m.roubos, l = s.def.loja, m = s.cx, q = s.cxP; if (!m || !R || s.roubada) return; const d = hypot(x - q[0], z - q[1]); if (d < 1.2 && n.accao('caixa', 'Abrir a caixa do dinheiro', { tecla: 'G', d: 0.4 + d * 0.2 })) R.naLoja(s, l, { m, pe: { x: s.O.x + q[0], z: s.O.z + q[1] }, yaw: q[2], kz: round(min(4500, this.naGaveta(s) * 0.7) / 50) * 50 }).then(kz => { if (kz) this.marca(s, 0, 1); }, e => n.erro('lojas', e));
  }
  // Uma arma à vista ali dentro assusta quem lá está
  reage(s) { const A = this.g.n.m.armas, a = A?.visivel ? A.a : null; if (a && a.assusta && !s.medo && !s.avisou && s.t > 1) { s.avisou = true; this.diz(s.dono, DIZ.arma, 2.6); } }

  // ---------- Assalto ----------
  assusta(s) { const g = this.g; s.medo = true; s.cl.forEach((e, i) => { if (!e || e.gone) return; g.n.daqui(0.25 + i * 0.3, () => { if (e.gone || n0(g) !== s) return; e.larga(); e.face = false; e.st = 'cower'; e.t = 0; this.diz(e, DIZ.grito, 1.8); g.audio.voz?.('susto', e.pos.x, e.pos.y + 1.5, e.pos.z, e.mulher ? 1.2 : 0.4); }); }); }
  calma(s) { s.medo = false; for (const e of s.cl) if (e && !e.gone && e.st === 'cower') { e.st = 'idle'; e.t = 0; } }
  marca(s, k, r) { const id = s.def.loja.id, m = this.mem[id] ||= { d: this.dia, k: 0, r: 0 }; m.d = this.dia; m.k = min(99999, m.k + k); if (r) m.r = 1; const L = Object.keys(this.mem); if (L.length > 24) delete this.mem[L.filter(q => q !== id).reduce((a, b) => (this.mem[a].d <= this.mem[b].d ? a : b))]; }
  assaltada(s, e, kz, grau) { const g = this.g; s.roubada = true; g.stats.caixas = (g.stats.caixas || 0) + 1; this.marca(s, kz, 1); if (!e.gone) { e.face = false; e.st = 'cower'; e.t = 0; e.mao = null; } this.alarme(s, grau); }
  negou(s, e, grau) { const g = this.g; s.negou = true; this.marca(s, 0, 1); if (!e.gone) { e.mao = 'pau'; e.poseExtra = { guarda: 'bastao' }; e.face = true; this.diz(e, DIZ.pau, 2.6); } this.alarme(s, min(1, grau * 0.7)); if (s.seg && !s.seg.gone) g.n.daqui(1, () => { if (g.n.dentro === s && !g.cut && !g.dying) { g.hud.toast(DIZ.rua, 'alerta'); s.sai(); } }); }
  falhou(s, e, grau) { if (!e.gone) { e.face = false; e.st = 'cower'; e.t = 0; } s.negou = true; this.marca(s, 0, 1); this.alarme(s, grau); }
  // O botão por baixo do balcão: toca logo, a chamada chega uns segundos depois
  alarme(s, grau) { const l = s.def.loja; if (this.al) { this.al.grau = max(this.al.grau, grau); return; } this.al = { s, l, grau, t: 0, som: 0.7, F: this.g.city.lojas[l.id], feito: false }; }
  toca(dt, a) {
    const g = this.g, n = g.n, F = a.F, d = n.dentro === a.s; a.t += dt; if ((a.som -= dt) < 0) { a.som = 0.42; a.vez = !a.vez; const k = d ? 1 : clamp(1 - hypot(g.focus.x - F.x, g.focus.z - F.z) / 70, 0, 1); if (k > 0.02) g.audio.fundo?.('r_alarme', 0.35 * k, 0.6); if (d) { const f = a.s.fo[2], c = a.vez; f.alerta = true; f.cor[0] = 1; f.cor[1] = c ? 0.2 : 0.96; f.cor[2] = c ? 0.14 : 0.88; a.s.luzes(); } }
    if (!a.feito && !g.cut && (a.t > 3.6 || (!d && a.t > 1.2))) { a.feito = true; n.avisa('crime', 'caixa', { x: F.x, z: F.z, grau: a.grau, serio: true, autor: g.player, porque: `Assalto: ${a.l.nome}` }); } if (a.t > 24 || (!d && a.feito && a.t > 14)) { const f = a.s.fo?.[2]; if (f) { f.alerta = false; f.cor[0] = 1; f.cor[1] = 0.96; f.cor[2] = 0.88; } this.al = null; }
  }

  // ---------- De volta à rua ----------
  naRua(id, s) {
    if (!s?.def?.loja || this.s !== s) return; const g = this.g, n = g.n, l = s.def.loja, itens = s.itens, F = g.city.lojas[l.id]; this.s = null; s.itens = []; for (const q of [...itens, ...s.pagos]) this.mochila[q] = min(99, (this.mochila[q] || 0) + 1); const algo = itens.length + s.pagos.length; s.pagos = []; if (s.roubada || this.al) g.peds.scare?.(g.player.pos, 12);
    if (algo) arruma(this.saco); else this.saco.fecha(true); if (!itens.length || s.roubada || s.vazia) return;
    // Saiu sem pagar: quem está ao balcão vem à porta gritar
    const kz = itens.reduce((a, q) => a + COISA[q].p, 0); this.marca(s, kz, 0); this.ult = { id: l.id, t: g.time }; g.stats.semPagar = (g.stats.semPagar || 0) + 1; n.daqui(1.5, () => { if (g.dying || n.dentro || !F || hypot(g.player.pos.x - F.x, g.player.pos.z - F.z) > 45) return; const pos = V(F.x - F.nx * 0.62, F.y, F.z - F.nz * 0.62), e = g.peds.spawn({ pos, look: l.look, set: { variante: l.v, st: 'idle', yaw: F.yaw } }); if (!e) return; e.assaltado = true; g.audio.porta?.('abre', pos.x, pos.y + 1, pos.z); n.m.rua?.gatuno(e, kz, 3, DIZ.fora, { grau: 0.45, serio: false, porque: 'Saíste de uma loja sem pagar' }); });
  }
  // Devolveu o dinheiro na rua a quem corria atrás: a conta da loja fica saldada
  quites() { const u = this.ult; if (!u || this.g.time - u.t > 240) return; this.ult = null; const m = this.mem[u.id]; if (m && !m.r) delete this.mem[u.id]; }

  // ---------- Comer o que se leva ----------
  // Para a roda (js/armas/roda.js): o que há na mochila que se coma ou beba
  comidas() { return Object.keys(this.mochila).filter(id => this.mochila[id] > 0 && /^(come|bebe|cura)$/.test(COISA[id].t)).map(id => { const o = COISA[id]; return { id: 'come:' + id, come: id, tipo: 'come', nome: o.n, n: this.mochila[id], desc: `${o.t === 'bebe' ? 'Bebe-se' : o.t === 'cura' ? 'Trata feridas' : 'Come-se'} · +${o.en} de vida` }; }); }
  // de: ponto do mundo onde a coisa já está na mão (acabada de receber); sem ele, vai-se buscar à mochila
  consome(id, de, fim) {
    const g = this.g, p = g.player, o = COISA[id]; if (!o || !(this.mochila[id] > 0)) return false; /* só se gasta à primeira dentada: quem for interrompido antes fica com ela. A vida vem aos bocados */ const R = (i, n) => Math.round(o.en * i / n); if (!de && g.n.m.armas?.visivel) g.n.m.armas.escolhe('maos'); if (!gesto(g, o.t, { coisa: id, de, meio: () => { if (--this.mochila[id] < 1) delete this.mochila[id]; if (o.t === 'cura') g.vida.come(o.en); g.n.avisa('comeu', id); }, cada: (i, n) => g.vida.come(R(i + 1, n) - R(i, n), i === n - 1 ? 25 + o.en : 25), fim })) { g.audio.ui?.(2); return false; } return true;
  }
  update(dt) { if (this.al) this.toca(dt, this.al); }
  depois(dt) { this.saco.desenha(dt); }
}
const n0 = g => g.n.dentro;
