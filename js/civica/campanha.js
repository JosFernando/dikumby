// Campanha de segunda a sexta: a banca de cada lista, o comício da tarde e três trabalhos pagos (cartazes, panfletos e carro de som).
// Ajudar uma lista não prende o voto de ninguém. Sábado e domingo não há campanha: as bancas saem da rua.
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { POSE } from '../gente/poses.js';
import { traje } from '../gente/multidao.js';
import { gesto } from '../gente/gestos.js';
import { painel, folha, colar, muda } from './cartaz.js';
import { LISTAS, IDS, PERGUNTAS, PANFLETO } from './partidos.js';
import { banca, palco, fundoLista } from './palco.js';
const { sin, cos, hypot, atan2, min, max, random, floor, round } = Math, alea = L => L[floor(random() * L.length)];
const ONDE = { imbondeiro: [[-126, 300], 'mutamba', 'Mutamba'], luz: [[525, -345], 'saopaulo', 'São Paulo'], alianca: [[-345, 60], 'marginal', 'Marginal'] };
export const COMICIO = { 1: 'imbondeiro', 2: 'luz', 3: 'alianca' }, HC = [16, 19];
const GENTE = ['p0', 'p2', 'p3', 'p5', 'p8', 'p9', 'p12', 'mama1', 'mama3', 'mama5', 'zunga2', 'avo1', 'avo2', 'jov2', 'jov5', 'jov8', 'jov11', 'kotaj', 'igreja2', 'func5'];

// Reserva os terreiros quando a cidade se constrói: um disco para o comício e outro, ao lado, para a banca
export function terreiros(c) {
  c.campanha = {}; for (const id of IDS) { const [[x, z]] = ONDE[id]; let q = null, R = 0; for (R of [8.5, 7, 5.6]) if (q = c.acha(x, z, R, 110)) break; if (!q) { console.warn('campanha: sem terreiro para', id); continue; }
    let m = 1e9, e = [q.x, q.z + 1]; for (const s of c.edges) for (let i = 1; i < s.pts.length; i++) { const a = s.pts[i - 1], b = s.pts[i], dx = b[0] - a[0], dz = b[2] - a[2], t = max(0, min(1, ((q.x - a[0]) * dx + (q.z - a[2]) * dz) / (dx * dx + dz * dz || 1))), X = a[0] + dx * t, Z = a[2] + dz * t, D = hypot(X - q.x, Z - q.z); if (D < m) { m = D; e = [X, Z]; } }
    const yaw = atan2(e[0] - q.x, e[1] - q.z); (c.livre ||= []).push([q.x, q.z, R]); const b = c.acha(q.x + sin(yaw) * 4, q.z + cos(yaw) * 4, 2.5, 50) || c.acha(x, z, 2.2, 90); let by = yaw; if (b) { c.livre.push([b.x, b.z, 2.9]); m = 1e9; for (const s of c.edges) for (let i = 1; i < s.pts.length; i++) { const a = s.pts[i - 1], p = s.pts[i], dx = p[0] - a[0], dz = p[2] - a[2], t = max(0, min(1, ((b.x - a[0]) * dx + (b.z - a[2]) * dz) / (dx * dx + dz * dz || 1))), X = a[0] + dx * t, Z = a[2] + dz * t, D = hypot(X - b.x, Z - b.z); if (D < m) { m = D; by = atan2(X - b.x, Z - b.z); } } }
    c.campanha[id] = { x: q.x, z: q.z, y: q.y, R, yaw, banca: b && { x: b.x, z: b.z, y: b.y, yaw: by } }; c.lamps.push([q.x, q.z, R + 5, 1, 0.9, 0.72]); }
}

// ---------- Quem fala em cima de um palco, com a praça a reagir ----------
export class Tribuna {
  // M: a montagem do palco; G: grupo de gente à frente (ou null)
  constructor(C, M, grupo, publico) { this.C = C; this.g = C.g; this.M = M; this.G = grupo; this.pub = publico; this.e = {}; this.fila = []; this.t = 0; this.quem = null; }
  sobe(k, look, variante, x, z, yaw = 0, nome = '') { const M = this.M, p = M.mundo(x, M.h, z), e = this.g.peds.spawn({ pos: p, look, set: { keep: true, friend: true, st: 'idle', chao: p.y, variante, fixo: true, wt: 1e9 } }); if (!e) return null; e.yaw = M.yaw + yaw; e.nomeT = nome; e.intocavel = true; e.parado = POSE.guarda; this.e[k] = e; return e; }
  desce() { for (const k in this.e) if (!this.e[k].gone) this.g.peds.remove(this.e[k]); this.e = {}; this.fila = []; this.quem = null; }
  get d() { const P = this.g.focus; return this.g.n.dentro ? 1e3 : hypot(P.x - this.pub.x, P.z - this.pub.z); }
  // Junta à fila: [chave de quem fala, texto, reacção?, faz?]
  junta(...L) { this.fila.push(...L); }
  corta(...L) { this.fila = L; this.t = min(this.t, 0.4); }
  update(dt) {
    if ((this.t -= dt) > 0) return; const g = this.g, d = this.d; if (this.reac) { const [r, k] = this.reac; this.reac = null; this.reage(r, d, k); this.t = r === 'nada' ? 0.4 : 2.1; return; } const e0 = this.quem && this.e[this.quem]; if (e0 && !e0.gone) e0.gesto(e0.parado, 1e9); const q = this.fila.shift(); if (!q) { if (this.quem) { this.quem = null; g.n.m.civica && this.mudou?.(null); } return; } const [k, txt, reac, faz] = q, e = this.e[k], seg = g.hud.leg.dura(txt) + 0.2; this.quem = k; this.mudou?.(k); if (e && !e.gone) { e.gesto(this.fala_ = random() < 0.4 ? POSE.manda : random() < 0.6 ? POSE.conversa : POSE.aponta, seg); if (d < 60) { g.vida?.fala?.diz?.(e, txt, seg, 2.15); if (d < 24 && !g.missions.run && !g.n.falando && !g.menuOpen && !g.player.car) { g.hud.say(e.nomeT, txt); this.disse = g.time + seg; } } } this.t = seg; if (reac) this.reac = [reac, 1]; faz?.();
  }
  // A legenda não fica pendurada quando se vai embora
  arruma() { const g = this.g; if (this.disse && (g.time > this.disse || this.d > 30)) { this.disse = 0; if (!g.missions.run && !g.n.falando) g.hud.say(); } }
  reage(r, d, k = 1) { const g = this.g, m = g.n.m.gente; if (r === 'nada') return; this.G?.reage?.(r === 'riso' ? 'riso' : r === 'onda' ? 'onda' : 'aplauso', r === 'onda' ? 5 : 3); if (d < 90) { if (r === 'riso') g.audio.burst?.(0.7, 900, 1300, 0.13 * k / (1 + d * 0.05), 'bandpass', 1.4); else m?.mult?.clamor?.(d, r === 'onda' ? 1.1 : 0.6); } }
}

// ---------- Bancas e comícios ----------
export class Campanha {
  constructor(C) {
    this.C = C; const g = this.g = C.g, n = g.n, S = g.city.campanha || {}; this.L = {}; for (const id of IDS) { const s = S[id]; if (!s) continue; const L = LISTAS[id], q = this.L[id] = { id, s, L }; if (s.banca) this.banca(q); const sai = [sin(s.yaw), cos(s.yaw)]; q.pub = { x: s.x + sai[0] * 2.6, z: s.z + sai[1] * 2.6 }; n.lugar({ id: 'comicio:' + id, x: s.x - sai[0] * (s.R - 6.4), z: s.z - sai[1] * (s.R - 6.4), y: s.y, r: 5.5, texto: 'Fazer uma pergunta', quando: () => this.no(id) && !!this.tr && !this.perg, faz: () => this.pergunta(id) }); n.marca('comicio:' + id, { x: s.x, z: s.z, letra: String(L.num), cor: L.cor, nome: `Comício · ${L.nome}`, longe: 420, quando: () => this.no(id) }); }
  }
  // De quem é o comício de hoje: segunda, terça e quarta uma lista cada; à quinta, quem vai atrás na sondagem
  hoje(dia = this.C.dia) { return COMICIO[dia] || (dia === 4 ? IDS.reduce((a, b) => this.C.sond[b] < this.C.sond[a] ? b : a) : null); }
  no(id) { const C = this.C; return C.fase === 'campanha' && this.hoje() === id && C.hora >= HC[0] && C.hora < HC[1]; }
  banca(q) {
    const g = this.g, n = g.n, C = this.C, { id, L, s: { banca: b } } = q, aberta = () => C.fase === 'campanha' && C.hora >= 8 && C.hora < 20.5; q.M = banca(g, id, b.x, b.y, b.z, b.yaw); const p = (x, z, yaw, look, v) => { const w = q.M.p(x, z); return [w[0], b.y, w[1], b.yaw + yaw, look, v]; }, t = l => traje(l, L.camisa), G = n.m.gente?.grupo?.({ id: 'banca:' + id, x: b.x, z: b.z, y: b.y, raio: 3, pose: 'conversa', quando: aberta, lugares: [p(-0.45, -0.25, 0, t(id === 'luz' ? 'jov3' : 'jov6'), 1), p(0.55, -0.3, 0.2, t('p4'), 2), p(-2.3, 2.1, 0.5, t('jov9'), 3), p(-1.4, 2.9, 3.7, 'mama3', 2)] }); if (G) { G.g[0].kk = POSE.balcao; G.g[2].kk = POSE.acena; } const w = q.M.p(0, 1.75);
    n.lugar({ id: 'banca:' + id, x: w[0], z: w[1], y: b.y, r: 1.9, texto: `Falar na banca · ${L.nome}`, quando: aberta, semPolicia: true, marca: { letra: String(L.num), cor: L.cor, nome: `Banca · ${L.nome}`, longe: 380 }, faz: () => this.menu(id), dica: { titulo: 'Campanha', txt: 'Cada lista tem uma banca. Ouve o que prometem, ou ganha uns trocos a colar cartazes. O teu voto é só teu.', r: 9 } }); n.m.musica?.coluna?.({ id: 'banca:' + id, x: b.x, y: b.y + 2, z: b.z, genero: L.genero, raio: 34, volume: 0.6, quando: aberta });
  }
  // ---------- A banca ----------
  menu(id) {
    const C = this.C, g = this.g, n = g.n, L = LISTAS[id], dias = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'], dc = +Object.keys(COMICIO).find(k => COMICIO[k] === id), T = (tipo, nome, desc, kz, faz) => { const feito = C.tar[id + tipo] === C.nd; return { nome, desc: feito ? 'Já ajudaste hoje. Volta amanhã.' : desc, valor: feito ? '✓' : '+' + kz.toLocaleString('pt-PT') + ' Kz', ok: !feito, faz: () => { n.fechaTudo(); g.resume(); faz(); } }; };
    return n.menu({ titulo: L.nome, sub: `«${L.lema}» · ${round(C.sond[id])} % na sondagem`, voltar: 'Seguir caminho', itens: [{ titulo: 'O que promete' }, ...L.medidas.map(([t, d]) => ({ nome: t, desc: d, ok: true, fica: true, valor: '' })), { titulo: 'Ajudar na campanha' }, T('c', 'Colar cartazes', 'Cinco painéis da Comissão, aqui à volta', 1500, () => this.corre(id, 'c', cartazes)), T('p', 'Dar panfletos', 'Oito pessoas: um bom-dia e um panfleto', 1000, () => this.corre(id, 'p', panfletos)), T('s', 'Conduzir o carro de som', 'Seis ruas, devagar', 3000, () => this.corre(id, 's', som)), { titulo: 'E depois' }, { nome: `Quem é ${L.quem}?`, desc: L.oficio, faz: () => { n.fechaTudo(); g.resume(); n.conversa('Banca', [`${L.quem} encabeça a lista ${L.num}. ${L.oficio}.`, C.dia < dc ? `Fala ${dc === C.dia ? 'hoje' : 'na ' + dias[dc]} às 16 horas, aqui ao lado.` : this.no(id) ? 'Está a falar agora, aqui ao lado!' : 'Sexta há debate no Largo da Independência, às 17 horas.', 'E no domingo vota em quem quiseres.']); } }] });
  }
  async corre(id, tipo, f) { const C = this.C, g = this.g, L = LISTAS[id], q = f(this, id, L), ok = await g.n.m.missoes.corre({ nome: `Campanha · ${L.nome}`, letra: String(L.num), cor: L.cor }, { ...q, id: 'camp-' + tipo, quem: 'Banca', avulsa: true }); if (ok) { C.tar[id + tipo] = C.nd; g.stats.campanha = (g.stats.campanha || 0) + 1; C.mexe(id, tipo === 's' ? 1.6 : 1.1); g.save?.(); } return ok; }

  // ---------- Comício ----------
  update(dt) {
    const C = this.C, g = this.g, P = g.focus, dentro = !!g.n.dentro; for (const id in this.L) { const q = this.L[id]; if (q.M) { const d = hypot(P.x - q.M.x, P.z - q.M.z); q.M.mostra(C.fase === 'campanha' && !dentro && d < (q.M.on ? 240 : 220)); } }
    const id = this.hoje(), q = id && this.L[id], d = q ? hypot(P.x - q.s.x, P.z - q.s.z) : 1e9; if (q && this.no(id) && !dentro && d < (this.tr ? 190 : 170)) { if (!this.tr) this.abre(id, q); } else if (this.tr) this.fecha(); if (!this.tr) return; this.tr.arruma(); this.tr.update(dt); if (!this.tr.fila.length && !this.tr.quem && (this.pausa -= dt) < 0) { this.pausa = 9; const L = LISTAS[id]; this.tr.junta(...L.discurso.map(([t, r]) => ['cand', t, r])); if (!this.perg) this.tr.junta(['cand', 'Quem quiser perguntar, pergunte!', 'nada']); }
  }
  abre(id, q) {
    const g = this.g, { s, L } = q, sx = sin(s.yaw), sz = cos(s.yaw), a = s.R - 2.5; if (!q.P) q.P = palco(g, s.x - sx * a, s.y, s.z - sz * a, s.yaw, { w: s.R > 8 ? 6.4 : 5.2, d: 2.9, cor: L.cor, fundo: fundoLista(id), larg: s.R > 8 ? 5 : 4, alt: 2.1, cores: [L.cor2, '#fff1d0'], pulpitos: [[0, L.cor, String(L.num)]] }); q.P.mostra(true); const n = s.R > 8 ? 30 : 20, G = this.G = g.n.m.gente?.grupo?.({ id: 'comicio', x: q.pub.x, z: q.pub.z, y: s.y, raio: s.R > 8 ? 5.6 : 4.2, n, pose: 'olha', forca: 0.6, virado: { x: q.P.x, z: q.P.z }, looks: [...GENTE, traje('jov3', L.camisa), traje('p4', L.camisa), traje('jov6', L.camisa), traje('p13', L.camisa)] }); this.tr = new Tribuna(this.C, q.P, G, q.pub); this.tr.sobe('cand', L.look, L.v, 0, q.P.pulp[0].z, 0, L.quem); this.pausa = 1.5; if (this.pd !== this.C.nd) { this.pd = this.C.nd; this.perg = null; } this.cid = id;
    g.n.m.musica?.coluna?.({ id: 'comicio', x: q.P.x, y: s.y + 2, z: q.P.z, genero: L.genero, raio: 60, volume: 0.8, quando: () => !!this.tr && !this.tr.quem && !this.tr.fila.length });
  }
  fecha() { const q = this.L[this.cid]; this.tr?.desce(); if (this.tr?.disse) this.g.hud.leg.solta(); this.tr = null; this.G?.tira?.(); this.G = null; q?.P?.mostra(false); this.g.n.m.musica?.apaga?.('comicio'); }
  pergunta(id) {
    const g = this.g, n = g.n, L = LISTAS[id]; return n.menu({ titulo: 'Fazer uma pergunta', sub: `${L.quem} responde à frente de todos. Só dá para uma.`, voltar: 'Só ouvir', itens: PERGUNTAS.map(p => ({ nome: p.t, desc: `«${p.txt}»`, faz: () => { this.perg = p.id; const [t, r, k] = p.r[id]; this.tr?.corta(['cand', t, r, () => { this.C.mexe(id, k); g.n.daqui(3, () => g.hud.toast(k > 1 ? 'Boa resposta. A sondagem também gostou.' : k > 0 ? 'A praça bateu palmas.' : 'A praça riu-se. Custou votos.', k > 0 ? 'bom' : 'radio')); }]); gesto(g, 'acena', { seg: 2.4 }); g.vida?.fala?.diz?.({ pos: g.player.pos }, p.txt, 3, 2.1); if (this.tr) this.tr.t = 3; } })) });
  }
}

// ---------- Trabalhos ----------
const VIZ = [[38, 10], [-34, 22], [16, -46], [-52, -28], [60, -34], [-14, 62], [74, 26], [-70, 16]];
export function cartazes(K, id, L) {
  const s = K.L[id].s.banca || K.L[id].s, k = IDS.indexOf(id);
  return { t: 'Cinco painéis', premio: 1500, passos: [{ nome: 'Colar os cartazes', async faz(m) {
    const F = []; for (const [dx, dz] of VIZ) { if (F.length > 4) break; const e = m.estrada(s.x + dx, s.z + dz), q = m.c.acha(e.passeio.x, e.passeio.z, 1.45, 18); if (!q || F.some(f => hypot(f.x - q.x, f.z - q.z) < 16)) continue; F.push({ x: q.x, z: q.z, y: q.y, yaw: atan2(e.x - q.x, e.z - q.z) }); } if (!F.length) m.falha('Os painéis ainda não chegaram');
    const torto = min(2, F.length - 1); F.forEach((f, i) => { f.P = m.coisa(painel, f.x, f.y, f.z, { yaw: f.yaw }); const o = i === torto ? (k + 1) % 3 : -1; IDS.forEach((q, j) => { if (j !== k && j !== o) folha(m, f.P, j, LISTAS[q].anuncio); }); if (o >= 0) { f.tapa = folha(m, f.P, k, LISTAS[IDS[o]].anuncio, 0.038); f.tapa.rotation.z = 0.12; f.oi = o; f.oq = LISTAS[IDS[o]]; } }); const rolos = m.coisa(g => { for (const [a, b] of [[-0.03, 0], [0.03, 0.01], [0, 0.05], [0.01, -0.04]]) g.tube([[a, -0.3, b], [a, 0.3, b]], 0.026, 8, col('#efe9da')); for (const y of [-0.14, 0.14]) g.lathe(0, 0.003, [[0.062, y - 0.012], [0.066, y], [0.062, y + 0.012]], 10, col(L.cor)); }, m.p.pos.x, m.p.pos.y, m.p.pos.z); m.leva(rolos, 'mao'); rolos.position.set(0.02, -0.12, 0.02); rolos.rotation.set(1.2, 0, 0);
    const falta = new Set(F); let n = 0; m.d.mau = 0; await m.fala('Banca', 'Cada lista tem o seu lugar. O nosso é o ' + ['primeiro', 'do meio', 'terceiro'][k] + '. E nas paredes, nada!');
    while (falta.size) { const f = [...falta].sort((a, b) => m.dist(a) - m.dist(b))[0], w = { x: f.x + sin(f.yaw) * 0.85, z: f.z + cos(f.yaw) * 0.85, y: f.y }; let por = false;
      if (f.tapa) { await m.usa(w, 'Ver o painel', 0, { r: 1.7, txt: `Painel ${n + 1} de ${F.length}`, alt: 1.6 }); const r = await m.conversa(null, m.n.nome() || 'Tu', `O nosso lugar está tapado pela lista ${f.oq.num}.`, [{ t: 'Descolar e pôr no sítio dele', v: 1 }, { t: 'Colar por cima de tudo', v: 0 }]); if (r) { rolos.visible = false; await muda(m, f, f.tapa, k, f.oi); rolos.visible = true; m.g.hud.toast(`Alguém viu: «Assim é que se faz.»`, 'bom'); m.premio(300); } else { por = true; m.d.mau = 1; } }
      await m.usa(w, 'Colar o cartaz', 0, { r: 1.7, txt: `Cola o cartaz no nosso lugar: ${n + 1} de ${F.length}`, alt: 1.6 }); m.semMarca(); rolos.visible = false; await colar(m, f, k, L.anuncio, 0.042); if (por) for (const j of [0, 1, 2]) if (j !== k) await colar(m, f, j, L.anuncio, 0.046); rolos.visible = falta.size > 1; if (por) { m.g.audio.fail?.(); m.g.hud.toast('Uma vizinha abana a cabeça: «Que feio.»', 'alerta'); K.C.mexe(id, -1.4); } m.g.audio.burst?.(0.25, 1800, 700, 0.12); falta.delete(f); n++; } } }, { nome: 'Voltar à banca', async faz(m) { await m.vai(s.x + sin(s.yaw || 0) * 2, s.z + cos(s.yaw || 0) * 2, { r: 3, txt: 'Volta à banca', pe: false }); await m.fala('Banca', m.d.mau ? 'Já me contaram do painel tapado. Cada um no seu lugar.' : 'Direitinhos! Toma lá o combinado.'); } }] };
}
export function panfletos(K, id, L) {
  const s = K.L[id].s.banca || K.L[id].s;
  return { t: 'Oito conversas', premio: m => 1000 + (m.d.sim || 0) * 100, passos: [{ nome: 'Dar os panfletos', async faz(m) {
    const g = m.g, dei = new Set(), N = 8, W = []; m.d.sim = 0; await m.fala('Banca', 'Aqui tens oito. Bom dia primeiro, papel depois.'); const rolo = m.coisa(g => { g.cbox(0, 0, 0, 0.018, 0.17, 0.115, col('#f4efe2')); g.cbox(0.0095, 0.03, 0, 0.001, 0.09, 0.105, col(L.cor)); }, m.p.pos.x, m.p.pos.y, m.p.pos.z); m.leva(rolo, 'mao'); rolo.position.set(0.034, -0.13, 0.012);
    for (let n = 0; n < N; n++) { m.obj(`Panfletos: ${n} de ${N}`); let alvo = null, t = 0; await m.espera(dt => { t -= dt; const P = m.p.pos; if (t <= 0) { t = 0.25; alvo = null; let md = 30; for (const e of g.peds.emRedor(P.x, P.z, 30, W)) { if (dei.has(e) || e.gone || e.friend || e.officer || e.crianca || !(e.st === 'walk' || e.st === 'idle')) continue; const d = hypot(e.pos.x - P.x, e.pos.z - P.z); if (d < md) { md = d; alvo = e; } } if (alvo) { m.marcaEm(alvo, 0.6, 1.2); } else m.semMarca(); } if (!alvo || alvo.gone || m.p.car) return false; const d = hypot(alvo.pos.x - P.x, alvo.pos.z - P.z); if (d > 2.4) return false; return m.n.accao('panfleto', 'Dar um panfleto', { d }); });
      const e = alvo; dei.add(e); m.semMarca(); m.p.yaw = atan2(e.pos.x - m.p.pos.x, e.pos.z - m.p.pos.z); e.st = 'idle'; e.t = 0; e.wt = 3.4; e.face = true; gesto(g, 'da', { seg: 1.15, alvo: e }); const x = random() * 100, r = x < K.C.sond[id] * 1.25 ? 'sim' : x < 78 ? 'talvez' : 'nao'; await m.dorme(0.5); if (r !== 'nao') e.gesto?.(POSE.le, 3, 'panfleto'); g.vida?.fala?.diz?.(e, alea(PANFLETO[r]), 3.2); g.audio.burst?.(0.1, 2200, 1200, 0.08); if (r === 'sim') { m.d.sim++; g.audio.success?.(); } await m.dorme(0.9); }
    m.largaPeso(); } }, { nome: 'Voltar à banca', async faz(m) { await m.vai(s.x + sin(s.yaw || 0) * 2, s.z + cos(s.yaw || 0) * 2, { r: 3, txt: 'Volta à banca' }); await m.fala('Banca', m.d.sim > 3 ? `Oito panfletos e ${m.d.sim} sorrisos! Muito bem.` : 'Oito portas, oito respostas. Muito bem.'); } }] };
}
const JINGLE = { imbondeiro: ['Lista um! Sombra para todos!', 'Oficina de bairro, com preço na parede!', 'Boa tarde! No domingo, vai votar!'], luz: ['Lista dois! Água, luz e respeito!', 'Um candeeiro em cada poste, minha gente!', 'Panela cheia, rua acesa! Vai votar!'], alianca: ['Lista três! Obra feita, obra vista!', 'Catamarã para todos, sem bilhete!', 'O mar também é cidade! Vai votar!'] };
export function som(K, id, L) {
  const s = K.L[id].s.banca || K.L[id].s, G = [[90, 20], [130, -90], [20, -150], [-110, -120], [-140, 30], [-40, 110]];
  return { t: 'Carro de som', premio: 3000, passos: [{ nome: 'As seis ruas', async faz(m) {
    const g = m.g, v = m.d.v = m.carroEm('pickup', s.x, s.z, L.cor); m.cuida(v, 'O carro de som ficou sem conserto'); const cx = new THREE.Group(), b = new GB(); for (const a of [-1, 1]) { b.cbox(a * 0.42, 0.3, 0, 0.72, 0.6, 0.7, [0.03, 0.032, 0.036]); for (const z of [-0.36, 0.36]) b.sphere(a * 0.42, 0.3, z, 0.22, 0.22, 0.03, [0.14, 0.15, 0.16], null, 10, 6); } b.lathe(0, 0, [[0.02, 0.62], [0.05, 0.7], [0.2, 0.86], [0.21, 0.86], [0.02, 0.7]], 12, col('#d8dadb')); cx.add(new THREE.Mesh(b.build(), g.M.prop)); cx.position.set(0, v.S?.H ? v.S.H * 0.62 : 1.15, -1.35); v.mesh.add(cx); m.noFim(() => { cx.removeFromParent(); cx.children[0].geometry.dispose(); });
    g.n.m.musica?.coluna?.({ id: 'carrosom', x: v.pos.x, y: v.pos.y + 1.5, z: v.pos.z, pos: v.rp || v.pos, genero: L.genero, raio: 75, volume: 0.9 }); m.noFim(() => g.n.m.musica?.apaga?.('carrosom')); await m.entra(v, 'Entra no carro de som'); await m.fala('Banca', 'Sempre a menos de 45, que é para se ouvir.'); const lento = () => m.p.speed * 3.6 < 45; let t = 0, k = 0; m.junto(m.espera(dt => { if (m.fim) return true; t -= dt; if (t < 0 && m.p.car === v) { t = 8.5; const J = JINGLE[id]; g.vida?.fala?.diz?.({ pos: v.rp || v.pos }, lento() ? J[k++ % J.length] : 'Lis… do… vo… tar!', 3.4, 3); if (!lento()) g.hud.toast('Mais devagar: ninguém percebe nada!', 'alerta'); } return false; }));
    for (let i = 0; i < G.length; i++) { const p = m.estrada(s.x + G[i][0], s.z + G[i][1]); await m.vai(p.x, p.z, { r: 9, carro: v, txt: `Rua ${i + 1} de ${G.length}, sem passar dos 45`, quando: lento, aviso: 'Mais devagar: aqui é a menos de 45' }); m.premio(150); g.audio.success?.(); } } }, { nome: 'Entregar o carro', async faz(m) { const e = m.estrada(s.x, s.z); await m.vai(e.x, e.z, { r: 6, txt: 'Leva o carro de volta à banca', parar: true }); await m.fala('Banca', 'Até a minha avó já canta a música!'); } }] };
}
