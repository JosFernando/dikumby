// Bater à porta de qualquer casa: três pancadas, «Quem é?», a porta abre e aparece quem lá mora. Conversa-se à porta, pede-se água, leva-se um recado
// ao vizinho, entra-se, come-se à mesa com a família. Quem não encontra ninguém pode forçar a porta… e pode ser apanhado.
import * as THREE from 'three';
import { Sala, ALTO } from '../interior.js';
import { PLANTAS, TINTAS } from '../casas/plantas.js';
import { mesaJantar } from '../casas/mobilia.js';
import { vista, luzJanela, emissao } from '../casas/vistas.js';
import { familia, emCasa, laco, refeicao, trato, acaso, DIZ, CASA, RECADOS } from './gente.js';
import { PRATOS } from '../noite/pratos.js';
import { COISA } from '../lojas/lista.js';
import { afina, tira } from '../gente/falas.js';
import { Mesa, MESAS, PE, CADEIRA, lugares } from './mesa.js';
import { Guia, Ritmo } from '../gente/guia.js';
import { POSE } from '../gente/poses.js';
import { gesto } from '../gente/gestos.js';
import { troca } from '../gente/troca.js';
import { clamp, lerp } from '../util.js';
const { sin, cos, abs, min, max, hypot, atan2, floor, round, random, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pick = a => a[floor(random() * a.length)], pausa = ms => new Promise(r => setTimeout(r, ms));
const CABEM = 40, MUSICA = ['semba', 'kizomba', 'rebita', 'kazukuta', 'afrohouse'], TINTA = ['#5b3a22', '#23607c', '#7d7c78', '#1f6a4c']; // as portas pintadas (catalogo.js, CORES), para a porta por dentro

export class Vizinhos {
  constructor(M) { this.M = M; this.g = M.g; this.n = M.n; this.mem = {}; this.P = null; this.R = null; this.t = 0; this.fam = new Map(); this.arromba = null; const n = this.n; n.dica({ id: 'casa', grupo: 'Casas', titulo: 'Bate à porta', txt: 'Em qualquer casa: bate, espera e fala com quem abrir. Quem te conhece <b>convida-te a entrar</b>.' }); for (const q of ['morto', 'detido']) n.ouve(q, () => this.larga()); }
  get dia() { const C = this.g.comum; return C?.on ? C.dias : this.g.n.m.perfil?.dia ?? 0; }
  familia(i) { const X = this.n.m.familia?.deles(i); if (X) return X; /* a família de quem namora connosco */ let F = this.fam.get(i); if (!F) { if (this.fam.size > 60) this.fam.clear(); this.fam.set(i, F = familia(this.M.C, i)); const m = this.de(F); if (m) for (const p of F.P) { p.rel = m.rel; p.sabe = m.v > 0; p.saudou = m.v > 0; } } return F; }
  // ---------- Memória: o que esta casa se lembra de ti ----------
  // { rel, v visitas, a água, c comida, k cozinha, r recado (dia em que foi), s roubo, t quando }
  id(F) { return `${round(F.H.x)}_${round(F.H.z)}`; }
  de(F) { return this.mem[this.id(F)] || null; }
  nota(F, o = {}) { const k = this.id(F), m = this.mem[k] ||= { rel: 0, v: 0, a: -1, c: -1, k: -1, r: -1, s: -99, t: 0 }, { rel = 0, ...x } = o; Object.assign(m, x); m.t = ++this.t; m.rel = clamp(m.rel + rel, -3, 3); if (rel) for (const p of F.P) p.rel = clamp(p.rel + rel, -3, 3); const L = Object.keys(this.mem); if (L.length > CABEM) delete this.mem[L.reduce((a, b) => (this.mem[a].t < this.mem[b].t ? a : b))]; return m; }
  guarda() { const L = Object.entries(this.mem); return L.length ? L.map(([k, m]) => [k, +m.rel.toFixed(1), m.v, m.s]) : undefined; }
  carrega(L) { this.larga(); this.mem = {}; this.fam.clear(); if (!Array.isArray(L)) return; for (const a of L.slice(0, CABEM)) if (Array.isArray(a) && /^-?\d{1,5}_-?\d{1,5}$/.test(a[0])) this.mem[a[0]] = { rel: clamp(+a[1] || 0, -3, 3), v: clamp(a[2] | 0, 0, 999), a: -1, c: -1, k: -1, r: -1, s: Number.isFinite(a[3]) ? a[3] : -99, t: ++this.t }; }
  larga() { this.fecha(true); if (this.R) this.acabaRecado(); this.arromba = null; }
  txt(L, p) { const G = this.n.m.gente.conv; return afina(typeof L === 'string' ? L : tira(Array.isArray(L) ? L : L?.[p?.f || 'f']), { eleM: G.eleM, euF: p?.f === 'f', nome: G.nome, eu: p?.nome || '', zona: p?.zona || 'bairro' }); }
  diz(alvo, L, p, seg = 2.4) { const t = this.txt(L, p); if (alvo && !alvo.gone) this.g.vida.fala.diz(alvo, t, seg, 1.95); return t; }

  // ---------- À porta ----------
  // Aviso da porta que está mais à mão; chamado em cada fotograma com o jogador a pé
  aviso(q) {
    const g = this.g, n = this.n, ab = this.M.abertas.has(q.k); if (this.P) return; const A = this.arromba; if (A && A.k === q.k && g.time < A.ate && n.accao('porta:forca', 'Forçar a porta', { tecla: 'G', d: q.d })) { this.forca(q); return; }
    if (n.accao('porta:casa', ab ? 'Chamar à porta' : 'Bater à porta', { d: q.d + 0.2 })) this.bate(q, ab);
  }
  ponto(q, f = 0, y = 1.5) { return { x: q.x + q.nx * f, y: q.y + y, z: q.z + q.nz * f }; }
  bate(q, ab = false) {
    const g = this.g, F = this.familia(q.casa), h = g.sky.hour, noite = h >= 22.5 || h < 5.5, m = this.de(F), para = this.R?.para === F.i, eu = this.R?.de === F.i; let L = emCasa(F, this.dia, h); if (!L.length && (para || eu || ab)) L = [F.P[F.P.length - 1]]; const amigo = (m?.rel || 0) >= 1, zanga = (m?.rel || 0) <= -1 && this.dia - (m.s ?? -99) <= 3;
    if (ab) gesto(g, 'acena', { seg: 1 }); else { gesto(g, 'mexe', { seg: 1, alvo: V(q.x, q.y + 1.35, q.z) }); this.n.daqui(0.16, () => g.audio.ruido?.('d_bate', 0.6)); }
    const abre = L.length && !zanga && (!noite || amigo || para || F.meus), p = L.length ? (abre && F.P.length > 1 && L.find(p => p.idade === 'kota' && random() < 0.5)) || pick(L) : null; this.P = { q, F, p, L, ab, abre, noite, zanga, t: 0, fase: 'bate', seg: L.length ? 1.2 + random() * 0.9 : 2.7 }; g.stats.bateu = (g.stats.bateu || 0) + 1;
  }
  // Fecha a porta e manda quem abriu para dentro. ja: sem mais nada
  fecha(ja) {
    const P = this.P, g = this.g, M = this.M; if (!P) return; if (ja || !P.e) { if (P.e && !P.e.gone) g.peds.remove(P.e); if (M.viva === P.q) M.larga(); this.P = null; return; } P.fase = 'recolhe'; P.t = 0; P.e.larga?.(); P.e.face = false;
  }
  update(dt) {
    const g = this.g, n = this.n, M = this.M, P = this.P; if (this.R && g.time > this.R.ate && !P) { /* vinte minutos sem lá aparecer */ const F = this.familia(this.R.de); g.hud.toast(`${trato(this.R.quem)} já não espera pelo recado`); this.nota(F, { rel: -0.2 }); this.acabaRecado(); } if (!P) return; if (n.dentro && n.dentro !== P.q.sala) return; const { q, F, p } = P, J = g.player, d = hypot(J.pos.x - q.x, J.pos.z - q.z); P.t += dt;
    if (P.e && (P.e.gone || P.e.st === 'rag' || P.e.st === 'flee' || P.e.st === 'cower') && P.fase !== 'vai') { /* levou pancada ou assustou-se: a porta fica aberta e segue a vida */ P.e.keep = false; P.e.serve = P.e.abre1 = null; P.e = null; this.P = null; M.fechaEm(1.6); return; }
    switch (P.fase) {
      case 'bate': if (P.t < P.seg) return; if (!P.L.length) { this.P = null; if (d < 5) { g.hud.toast('Ninguém abre. Deve ter saído toda a gente'); this.arromba = { k: q.k, ate: g.time + 9 }; } return; }
        if (d > 7) { this.P = null; return; } this.diz(this.ponto(q, 0.1), P.zanga ? DIZ.ladrao : !P.abre ? DIZ.noite : P.ab ? DIZ.aberta : DIZ.quem, p, 1.9); P.fase = P.abre ? 'quem' : 'nada'; P.t = 0; return;
      case 'nada': if (P.t > 1.2) this.P = null; return;
      case 'quem': if (P.t < 1.05) return; M.abre(q, P.ab ? 1 : 0); if (!P.ab) g.audio.porta?.('madeiraAbre', q.x, q.y + 1, q.z); { const e = g.peds.spawn({ pos: V(q.x - q.nx * 0.55, q.y, q.z - q.nz * 0.55), look: p.look, set: { keep: true, meu: true, st: 'idle', yaw: atan2(q.nx, q.nz), variante: p.v, escala: p.escala, wt: 1e9, semCesto: true, ...(q.sala && { chao: ALTO, sala: q.sala.id }) } }); if (!e) { this.P = null; M.fechaEm(0.2); return; } P.e = e; n.m.gente.pes.liga(e, p); e.idade = p.idade; e.face = true; e.abre1 = () => this.primeira(P); e.serve = () => this.aPorta(P); if (F.sempre) e.lar = 1; /* gente da família: só as conversas da casa */ } P.fase = 'abre'; P.t = 0; return;
      case 'abre': case 'recolhe': { const vai = P.fase === 'abre', k = clamp(P.t / 0.75, 0, 1), s = k * k * (3 - 2 * k), f = vai ? lerp(-0.55, 0.34, s) : lerp(0.34, -0.6, s); if (!P.ab) M.folha(vai ? min(1, P.t / 0.5) : 1); P.e.pos.x = q.x + q.nx * f; P.e.pos.z = q.z + q.nz * f; if (vai) { P.e.yaw = atan2(q.nx, q.nz); if (k >= 1) { if (d > 3.4) { this.diz(P.e, 'Ué. Não está ninguém.', p, 2); P.fase = 'recolhe'; P.t = -1.4; return; } P.fase = 'fala'; this.atende(P).catch(x => n.erro('portas', x)); } } else if (k >= 1) { g.peds.remove(P.e); P.e = null; this.P = null; if (P.ab) M.larga(); else M.fechaEm(0); } return; }
    }
  }
  primeira(P) { const g = this.g, { F, p } = P, m = this.de(F), A = this.n.m.armas; if (A?.visivel) return this.txt(DIZ.arma, p); if (g.police.level) return this.txt(DIZ.policia, p); if (F.sempre) return F.trata.primeira(p); if (P.voltou) return this.txt(P.voltou, p); if ((m?.rel || 0) >= 0.6 || m?.v > 1) return this.txt(DIZ.volta, p); return this.txt(p.feitio === 'resmungao' || p.feitio === 'desconfiado' ? DIZ.seco : DIZ.abre[p.idade], p); }
  async atende(P) {
    const g = this.g, n = this.n, { q, F, p, e } = P; P.entra = false; if (!n.act && !n.falando) await n.m.gente.conv.fala(e); if (this.P !== P || e.gone || e.st === 'rag') return; g.n.ensina('casa'); if (P.entra && !g.dying && !g.police.level) { P.fase = 'vai'; const ped = P.pedido; if (await this.entra(F, q, p, e)) { if (F.sempre) F.trata.dentro(F, this.n.dentro, ped); return; } if (this.P !== P) return; } this.fecha();
  }
  // As escolhas à porta de casa
  aPorta(P) {
    const g = this.g, n = this.n, { F, p, e } = P, o = [], m = this.de(F), R = this.R; if (g.police.level || n.m.armas?.visivel) return o; if (F.sempre) return F.trata.aPorta(P); const f = this.doRecado(F, p, e); if (f) o.push(f);
    o.push({ t: (m?.v || 0) > 0 ? 'Posso entrar?' : 'Posso entrar um bocado?', v: S => { const d = n.m.gente.pes.disposto(p) + (m?.v ? 0.6 : 0) + (p.saudou ? 0.3 : 0); if (g.missions.run) { S.txt = 'Acaba primeiro o que tens em mãos. Depois vens.'; return; } if (d < -0.2) { S.txt = this.txt(p.saudou ? DIZ.naoEntra : DIZ.semModos, p); return; } P.entra = true; S.txt = this.txt(DIZ.entra, p); S.fim = true; } });
    if (!R && !f) o.push({ t: 'Precisam de alguma ajuda?', v: S => this.pedeAjuda(S, F, p) }); if (o.length < 3 && m?.a !== this.dia) o.push(this.agua(F, p, e)); return o;
  }
  agua(F, p, e) { const g = this.g; return { t: 'Dás-me um pouco de água?', v: S => { const m = this.nota(F); if (m.a === this.dia) { S.txt = this.txt(DIZ.aguaJa, p); return; } this.nota(F, { a: this.dia, rel: 0.1 }); S.txt = [this.txt(DIZ.agua, p), this.txt(DIZ.aguaDada, p)]; troca(g, e, [['agua', -1]], de => { gesto(g, 'bebe', { coisa: 'agua', de }); g.vida.come(20); }); } }; }

  // ---------- Recados ----------
  aQuem(p) { return (p.f === 'f' ? 'à ' : 'ao ') + trato(p); }
  pedeAjuda(S, F, p) {
    const g = this.g, m = this.nota(F), C = this.M.C, H = F.H; if (m.r === this.dia || acaso(F.i, this.dia * 3 + 1) > 0.86) { S.txt = this.txt(DIZ.ajudaNao, p); return; } let k = floor(acaso(F.i, this.dia) * RECADOS.length), r = RECADOS[k], para = -1; if (r.t === 'compra' && !this.M.cantina(H.x, H.z)) r = RECADOS[k = floor(acaso(F.i, this.dia + 9) * 7)]; /* a esta hora não há cantina aberta */
    if (r.t !== 'compra') { const L = []; C.casas.forEach((o, i) => { if (!o.n || i === F.i) return; const d = hypot(o.x - H.x, o.z - H.z); if (d > 45 && d < 230 && abs(o.y - H.y) < 12 && C.entrada(i)) L.push(i); }); if (!L.length) { S.txt = this.txt(DIZ.ajudaNao, p); return; } para = pick(L); }
    const Q = para >= 0 ? this.familia(para) : null, w = Q?.P[Q.P.length - 1], kz = r.t === 'compra' ? round((COISA[r.id].p * 2 + 250) / 50) * 50 : round((250 + hypot(Q.H.x - H.x, Q.H.z - H.z) * (r.t === 'traz' ? 3.6 : 2.2)) / 50) * 50;
    S.txt = this.txt(r.pede.replace('{aQuem}', w ? this.aQuem(w) : ''), p); S.ops = [{ t: 'Conta comigo', v: () => { this.R = { k, t: r.t, de: F.i, para, kz, fase: 0, ate: g.time + 1200, quem: p, w }; this.nota(F, { r: this.dia, rel: 0.2 }); S.txt = this.txt(['Estamos juntos! Fico à espera.', 'És cá dos nossos.', '[Obrigada|Obrigado], {mana|mano}!'], p); S.fim = true; if (r.t === 'leva') this.recebe(p, r); const R = this.R; this.n.daqui(0.7, () => { if (this.R === R) this.aponta(); }); } }, { t: 'Agora não posso', v: () => { S.txt = this.txt(['Sem makas. Fica para outra vez.', 'Pronto, eu cá me arranjo.'], p); } }];
  }
  recebe(p, r) { const e = p.dono; if (e && !e.gone) troca(this.g, e, [[r.m || 'saco', -1]]); }
  // Marca no mapa onde se vai a seguir
  // A porta de uma casa; se agora não tiver nenhuma à vista (deitada abaixo, em obras), serve o sítio dela
  onde(i) { const C = this.M.C, o = C.casas[i], P = this.g.player.pos; return C.entrada(i) || { x: o?.x ?? P.x, z: o?.z ?? P.z, nx: 0, nz: 0 }; }
  aponta() { const R = this.R, g = this.g, r = RECADOS[R.k], C = this.M.C; if (R.t === 'compra') { const l = this.M.cantina(g.focus.x, g.focus.z); g.hud.toast(`Recado: compra ${COISA[r.id].a} e volta a ${trato(R.quem)}`); if (l) this.alvo(l.x, l.z, l.nome); return; } /* já com a compra na mão, volta-se a casa (ver traz) */ const vai = R.fase === 0 ? R.para : R.de, q = this.onde(vai), w = R.fase === 0 ? R.w : R.quem; this.alvo(q.x + q.nx, q.z + q.nz, this.casaDe(w)); g.hud.toast(R.t === 'leva' || R.fase ? `Leva ${r.o} ${this.aQuem(w)}` : `Vai buscar ${r.o} ${this.aQuem(w)}`); }
  casaDe(p) { return `Casa ${p.f === 'f' ? 'da' : 'do'} ${trato(p)}`; }
  // Saiu de uma loja: se já leva o que foi buscar, o mapa aponta para casa de quem pediu
  comprou() { const R = this.R; if (R?.t !== 'compra' || R.fase || !(this.n.m.lojas?.mochila[RECADOS[R.k].id] > 0)) return; const q = this.onde(R.de); R.fase = 1; this.alvo(q.x + q.nx, q.z + q.nz, this.casaDe(R.quem)); this.g.hud.toast(`Já tens. Volta ${this.aQuem(R.quem)}`, 'bom'); }
  alvo(x, z, nome) { const g = this.g; this.n.marca('recado', { x, z, nome, cor: '#ffc46b', letra: 'R' }); g.userGoal(x, z); this.al = [x, z]; }
  acabaRecado() { const g = this.g, a = this.al; this.n.marca('recado'); this.R = null; this.al = null; if (a && g.goalUser && hypot(g.goalUser[0] - a[0], g.goalUser[1] - a[1]) < 3) g.userGoal(); }
  // Uma escolha a mais para quem está metido no recado: entregar, ir buscar, dar o que se comprou
  doRecado(F, p, e) {
    const R = this.R, g = this.g, n = this.n; if (!R) return null; const r = RECADOS[R.k], paga = S => { const Q = this.familia(R.de); this.nota(F, { rel: 0.5 }); if (Q !== F) this.nota(Q, { rel: 0.6 }); g.stats.recados = (g.stats.recados || 0) + 1; const kz = R.kz; this.acabaRecado(); n.daqui(0.9, () => n.ganha(kz, 'Recado feito')); n.avisa('biscate', 'recado'); S.fim = true; };
    if (R.t === 'compra' && F.i === R.de) { const M = n.m.lojas?.mochila; return M?.[r.id] > 0 ? { t: `Entregar ${COISA[r.id].a}`, v: S => { if (--M[r.id] < 1) delete M[r.id]; troca(g, e, [[r.id, 1], ['notas', -1]]); S.txt = this.txt(r.fim, p); paga(S); } } : null; }
    if (F.i === R.para && R.fase === 0) return R.t === 'leva' ? { t: `Entregar ${r.o}`, v: S => { troca(g, e, [[r.m || 'saco', 1], ['notas', -1]]); S.txt = this.txt(r.da, p); paga(S); } } : { t: `Vim buscar ${r.o}`, v: S => { troca(g, e, [[r.m || 'saco', -1]]); S.txt = this.txt(r.da, p); S.fim = true; R.fase = 1; this.nota(F, { rel: 0.2 }); n.daqui(0.8, () => { if (this.R === R) this.aponta(); }); } };
    return R.fase === 1 && F.i === R.de ? { t: `Entregar ${r.o}`, v: S => { troca(g, e, [[r.m || 'saco', 1], ['notas', -1]]); S.txt = this.txt(r.fim, p); paga(S); } } : null;
  }

  // ---------- Lá dentro ----------
  sala(F, q) {
    const g = this.g, P = PLANTAS[F.planta], T = TINTAS[F.tinta], H = F.H, kota = F.P.find(p => p.idade === 'kota') || F.P[0]; return new Sala(this.n, { id: 'vizinho:' + F.i, nome: this.casaDe(kota), legenda: F.zona, semMissao: true, sairTexto: 'Sair', tam: P.tam, saida: P.saida, pisos: P.pisos, vao: 1.2, corPorta: TINTA[q.cor] || TINTA[0], porta: { x: H.x, z: H.z, y: H.y, yaw: atan2(q.nx, q.nz) }, cores: { chao: P.chao, parede: T.a, tecto: '#efe9dc' }, luz: s => this.ambiente(s), volta: q.sala && (() => q.predio.volta(q)), constroi: (k, s) => this.ergue(F, k, s), entra: s => this.chegou(F, s), update: (s, dt) => this.dentro(F, s, dt) });
  }
  ambiente(s) { const h = this.g.sky.hour, d = clamp(1 - abs(h - 12.4) / 6.4, 0, 1), k = s.escuro ? 0.2 : 1; return [(0.19 + d * 0.11) * k + d * 0.05, (0.177 + d * 0.11) * k + d * 0.055, (0.163 + d * 0.102) * k + d * 0.06]; }
  async entra(F, q, p, e) {
    const g = this.g, n = this.n, s = this.sala(F, q); F.abriu = p; F.vazia = !p; if (q.sala && !await q.predio.deixa()) return false; n.salas.set(s.id, s); const v = s.entra(); n.daqui(0.36, () => { if (e && !e.gone) g.peds.remove(e); }); if (!await v) { n.salas.delete(s.id); if (q.sala) await q.predio.volta(q); return false; } if (e && !e.gone) g.peds.remove(e); if (this.P) this.P.e = null; this.P = null; this.q = q; g.stats.visitas = (g.stats.visitas || 0) + 1; return true;
  }
  ergue(F, k, s) {
    const g = this.g, n = this.n, h = g.sky.hour, mesa = max(1, F.niv.cozinha), o = s.oc = PLANTAS[F.planta].faz(k, s, { niv: F.niv, tinta: F.tinta, hora: () => g.sky.hour, chuva: () => g.sky.rain, meu: false }); if (F.planta === 'quarto') mesaJantar(k, ...MESAS.quarto, 1); o.lug = lugares(F.planta, F.planta === 'quarto' ? 1 : mesa); o.f0 = new Map(s.focos.map(f => [f, f.k])); o.hp = h; s.vela = k.foco(...(F.planta === 'quarto' ? [-0.5, 1.15, -0.72] : [MESAS[F.planta][0], 1.15, MESAS[F.planta][1]]), 4.5, '#ffb45a', 0); if (F.niv.sofa) o.sofa.lug = [-0.42, 0.14]; const m = this.nota(F), S = o.sofa, L = F.vazia || F.meus && (h >= 22.5 || h < 5.5) ? [] : emCasa(F, this.dia, h); /* em casa dos pais, à noite, só está de pé quem abriu a porta */ if (F.abriu && !L.includes(F.abriu)) L.unshift(F.abriu); if (F.abriu) L.sort((a, b) => (b === F.abriu) - (a === F.abriu));
    // Quem está em casa, cada um na sua vida
    const ref = refeicao(h), sul = o.cozinha[1] > 0 ? 0 : PI, livres = ref ? ['mesa', 'mesa2', 'cozinha'] : (h > 10 && h < 11.3) || (h > 16.8 && h < 18.4) ? ['cozinha', 'sofa', 'mesa'] : ['sofa', 'mesa', 'cozinha']; s.quem = L.map((p, i) => {
      const faz = i ? livres[i - 1] : 'pe', b = { look: p.look, variante: p.v, nome: trato(p), amigo: false, p, papel: faz, r: 1.7, texto: `Falar com ${this.n.m.gente.pes.chama({ ...p, sabe: true })}`, faz: e => this.conversa(F, p, e) }; if (faz === 'pe') return k.pessoa({ ...b, x: PE[F.planta][0], z: PE[F.planta][1], yaw: 0, olha: true }); if (faz === 'sofa') { const [x, z] = S.P(F.niv.sofa ? (S.larg > 2 ? 0.05 : 0.42) : 0.42, F.niv.sofa ? 0.14 : 0.04); return k.pessoa({ ...b, x, z, yaw: S.yaw, senta: S.baixa }); }
      if (faz === 'cozinha') return k.pessoa({ ...b, x: o.cozinha[0] + (F.planta === 'quarto' ? -0.55 : 0.75), z: o.cozinha[1], yaw: sul }); const c = o.lug[faz === 'mesa' ? 2 : 3]; return k.pessoa({ ...b, x: c[0], z: c[1], yaw: c[2], senta: CADEIRA });
    });
    const Pl = (nome, q, r, texto, faz, op) => q && k.lugar({ id: `viz:${nome}`, x: q[0] ?? q.x, z: q[1] ?? q.z, r, texto, faz, ...op }), gente = () => s.gente.some(e => !e.gone && e.st === 'idle');
    Pl('sofa', S, 1.45, () => (F.niv.tv && !s.escuro ? 'Ver televisão' : 'Sentar'), () => n.m.casas.senta(null, { s, o, luz: () => !s.escuro, janelas: () => this.janelas(F, s) })); Pl('mesa', MESAS[F.planta], 1.5, () => (m.pronto ? 'Provar o que cozinhaste' : refeicao(g.sky.hour) === 'mata-bicho' ? 'Tomar o mata-bicho com eles' : 'Comer com a família'), () => this.come(F, s).catch(x => n.erro('portas', x)), { quando: () => gente() && (m.pronto || (refeicao(g.sky.hour) && m.c !== this.dia)) });
    Pl('cozinha', o.cozinha, 1.2, 'Ajudar na cozinha', () => this.ajuda(F, s).catch(x => n.erro('portas', x)), { quando: () => gente() && m.k !== this.dia && !m.pronto }); if (o.roupa) Pl('gavetas', o.roupa, 1.15, 'Mexer nas gavetas', () => this.mexe(F, s, 0), { tecla: 'G', quando: () => !(s.mexeu & 1) && m.s !== this.dia }); Pl('lata', o.cozinha, 1.15, 'Espreitar a lata do pão', () => this.mexe(F, s, 1), { tecla: 'G', quando: () => !(s.mexeu & 2) && m.s !== this.dia && !gente() }); s.mexeu = 0;
  }
  chegou(F, s) {
    const g = this.g, n = this.n, h = g.sky.hour, o = s.oc, D = F.diz || DIZ, pes = n.m.gente.pes, m = this.nota(F, { v: this.nota(F).v + 1, rel: 0.15 }); s.t = 0; s.tt = 0; s.tj = 0; s.fala = 9 + random() * 6; s.neon = s.grupo.children.filter(x => x.material === g.M.neon); this.luz(F, s); this.janelas(F, s);
    for (const q of s.quem) { const e = q.e; if (!e) continue; pes.liga(e, q.p); q.p.sabe = true; q.p.saudou ||= m.v > 1; e.idade = q.p.idade; e.serve = (e, p) => this.laDentro(F, s, e, p); if (F.sempre) e.lar = 1; if (F.diz?.abre) { /* só a família tem despedidas suas; os vizinhos dizem as da rua */ e.abre1 = () => this.txt(D.abre, q.p); e.adeus1 = () => this.txt(D.adeus, q.p); e.espera1 = () => this.txt(D.espera, q.p); } if (q.papel === 'cozinha') e.gesto(POSE.fogao, 1e9); else if (q.papel.startsWith('mesa')) e.gesto(refeicao(h) ? POSE.mesa : q.p.idade === 'jovem' ? POSE.telefona : POSE.le, 1e9, refeicao(h) ? null : q.p.idade === 'jovem' ? 'telefone' : 'jornal'); } const e0 = s.quem[0]?.e;
    if (F.vazia) { s.volta = 26 + random() * 34; } else if (e0) n.daqui(0.9, () => { if (n.dentro !== s) return; const R = refeicao(h); this.diz(e0, R && m.c !== this.dia ? D.come[R] : D.chega, F.abriu, 2.8); e0.gesto?.(POSE.mostra, 2); });
    if (F.niv.som && !s.escuro && !F.vazia && h > 6.5 && h < 22.5) s.radio = n.m.musica?.coluna?.({ id: 'vizinho', sala: s.id, x: s.O.x + (o.som?.[0] ?? 0), y: ALTO + 1, z: s.O.z + (o.som?.[1] ?? 0), genero: MUSICA[F.som], raio: 16, volume: F.niv.tv ? 0.14 : 0.26, corte: 2300, muro: 1 });
  }
  janelas(F, s) { const g = this.g, o = s.oc, h = g.sky.hour; o.hp = h; o.janelas.forEach(j => { j.q.pinta((c, W, H) => vista(c, W, H, { tipo: j.tipo, hora: h, chuva: g.sky.rain, sem: j.sem })); if (j.l) { const [cor, f] = luzJanela(h), k = s.k.cor(cor); j.l.cor = k; j.l.k = f; o.f0.set(j.l, f); } }); s.luzes(); }
  // Falta de luz no bairro: apagam-se os candeeiros e a televisão, acende-se a vela
  luz(F, s) { const o = s.oc, q = !!this.n.m.apagao?.em?.(F.H.x, F.H.z); if (s.escuro === q) return; s.escuro = q; s.focos = s.focos.filter(f => f !== s.vela); for (const f of s.focos) if (!o.janelas.some(j => j.l === f)) f.k = q ? 0 : o.f0.get(f); s.vela.k = q ? 0.8 : 0; s.focos[q ? 'unshift' : 'push'](s.vela); /* só os primeiros focos dão luz */ for (const m of s.neon || []) m.visible = !q; s.tt = 0; s.luzes?.(); }
  dentro(F, s, dt) {
    const g = this.g, n = this.n, o = s.oc, T = g.time; s.t += dt; if ((s.tj -= dt) <= 0) { s.tj = 2.5; if (abs(g.sky.hour - o.hp) > 0.34) this.janelas(F, s); this.luz(F, s); }
    if (o.tv?.ecra && (s.tt -= dt) <= 0) { const c2 = n.m.casas?.cena; s.tt = c2 ? 0.12 : 0.5; o.tt = (o.tt || 0) + s.tt; o.tv.ecra.pinta((c, W, H) => { if (s.escuro || (F.vazia && !c2)) { c.fillStyle = '#050608'; c.fillRect(0, 0, W, H); return; } emissao(c, W, H, { t: o.tt, noticia: n.m.missoes?.folha?.[0]?.t || 'Marginal cheia para ver o nascer do sol', graus: round(24 + 7 * sin((g.sky.hour - 8) / 24 * 6.283)), chuva: g.sky.rain }); }); }
    if (F.vazia && (s.volta -= dt) <= 0 && !g.cut) { s.volta = 1e9; this.apanha(F, s); } if (n.act || n.falando || g.cut || F.vazia) return;
    // De vez em quando alguém diz uma coisa
    if ((s.fala -= dt) <= 0) { s.fala = 13 + random() * 14; const L = s.quem.filter(q => q.e && !q.e.gone && q.e.st === 'idle'); if (!L.length) return; const q = pick(L), O = F.P.find(p => !L.some(x => x.p === p)), h = g.sky.hour; if (O && !s.disse && random() < 0.5) { s.disse = true; const l = laco(F, q.p.k, O.k); if (l) { this.diz(q.e, tira(DIZ.fora).replace('{Laco}', l[0].toUpperCase() + l.slice(1)), q.p, 2.8); return; } } const D = F.diz || DIZ; this.diz(q.e, q.papel === 'sofa' && F.niv.tv && !s.escuro ? D.tv : refeicao(h) && q.papel.startsWith('mesa') ? D.aMesa : D.casa, q.p, 2.6); }
  }
  conversa(F, p, e) { return this.n.m.gente.conv.fala(e); }
  laDentro(F, s, e, p) {
    if (F.trata?.la) return F.trata.la(F, s, e, p); const g = this.g, n = this.n, o = [], f = this.doRecado(F, p, e), M = n.m.lojas?.mochila || {}; if (f) o.push(f); if (!this.R) o.push({ t: 'Precisam de alguma ajuda?', v: S => this.pedeAjuda(S, F, p) }); o.push(this.agua(F, p, e)); const k = ['pao', 'fruta', 'peixe', 'banana', 'mucua', 'bolachas', 'sardinha', 'gasosa'].find(k => M[k] > 0); if (k && !this.R) o.push({ t: `Trouxe ${COISA[k].a} para a casa`, v: S => { if (--M[k] < 1) delete M[k]; troca(g, e, [[k, 1]]); this.nota(F, { rel: 0.5 }); S.txt = this.txt(DIZ.prenda, p); } });
    const q = pick(CASA); o.push({ t: q[0], v: S => { S.txt = this.txt(q[1], p); n.m.gente.pes.muda(e, 0.1); } }); return o.slice(0, 4);
  }

  // ---------- À mesa ----------
  async come(F, s) {
    const g = this.g, n = this.n, N = n.m.noite?.mesa, m = this.nota(F), o = s.oc, R = refeicao(g.sky.hour) || 'almoço'; let fim = false; if (!N || g.cut || !n.comeca('mesa', () => { fim = true; })) return; const LP = PRATOS.filter(p => (R === 'mata-bicho' ? /^(mikondo|micates|bombo|banana)$/ : /^(muamba|calulu|feijao|kizaca|mufete|muzongue)$/).test(p.id)), p = LP[(F.prato + this.dia) % LP.length], L = s.gente.filter(e => !e.gone && e.st === 'idle').slice(0, 3), T = new Mesa(g, s, F.planta, o.lug);
    try {
      g.cut = true; g.fade(1); await pausa(420); L.forEach((e, i) => T.senta(e, i ? (i === 1 ? 3 : 1) : 2, p)); T.prato(p, 0); T.joga(0); T.ve(); await pausa(80); g.cut = false; g.fade(0);
      const q = () => { const e = pick(L); return e && !e.gone ? e : null; }; for (let i = 0; i < 3 && !fim; i++) { await n.espera(i ? 2.5 : 1); if (fim || n.dentro !== s) break; const e = q(); if (e) g.hud.diz(trato(e.pes), this.txt(i === 2 ? (F.diz || DIZ).comeu : (F.diz || DIZ).aMesa, e.pes)); g.audio.ruido?.('o_come', 0.35); } if (!fim) await n.espera(1.6);
      if (n.dentro === s && !g.dying) { m.pronto = false; this.nota(F, { c: this.dia, rel: 0.5 }); N.efeito(p); F.trata?.comeu?.(); g.stats.mesas = (g.stats.mesas || 0) + 1; }
    } finally { if (g.cut && !g.dying) { g.cut = false; g.fade(0); } T.fim(); if (n.act?.nome === 'mesa') n.acaba('fim'); }
  }
  // Mexer a panela no tempo certo: quem ajuda come do que fez
  async ajuda(F, s) {
    const g = this.g, n = this.n, J = g.player, o = s.oc, m = this.nota(F), e = s.gente.find(e => !e.gone && e.st === 'idle'), sul = o.cozinha[1] > 0 ? 0 : PI; let fim = false, R = null; if (!e || !n.comeca('cozinha', () => { fim = true; })) return; const G = new Guia(g).liga(), ate = async (f, seg) => { const t = g.time + seg; while (!f() && !fim && n.dentro === s && g.time < t) await n.espera(0.04); };
    try {
      G.vai(s.O.x + o.cozinha[0], s.O.z + o.cozinha[1], sul, 1.7); await ate(() => G.la, 4); if (fim) return; G.pose = POSE.mexe; G.segura('colher'); const cx = n.m.casas.camara(s, o.cozinha[0], 1.15, o.cozinha[1], cos(sul) * 0.9 + (o.cozinha[0] > 0 ? -0.5 : 0.5), -cos(sul) * -0.9, 2.1, 1.7); n.m.gente.olho.usa((P, A) => { P.copy(cx.P); A.copy(cx.A); return 50; }, this); g.hud.diz(trato(e.pes), this.txt((F.diz || DIZ).cozinha, e.pes)); R = new Ritmo(g, { teclas: Array.from({ length: 10 }, () => 'E'), bpm: 92, cada: 1, ini: 4, titulo: 'Mexe o funge' });
      const lim = g.time + 16; await n.m.gente.cada(dt => { if (fim || n.dentro !== s || g.time > lim) return true; g.hud.prompt('<b>E</b> Mexer'); const r = R.update(dt); if (r) g.audio.ruido?.('o_verte', 0.12); return R.fim; }); if (fim || n.dentro !== s) return; const bem = R.nota > 0.45; m.k = this.dia; m.pronto = bem; this.nota(F, { rel: bem ? 0.5 : 0.15 }); g.hud.diz(trato(e.pes), this.txt(bem ? (F.diz || DIZ).cozido : ['Ganhou bolas! Deixa, que eu acabo.', 'O fumo dá sabor… acho eu.'], e.pes)); if (bem) g.audio.success?.();
    } finally { R?.fecha(); n.m.gente.olho.solta(this); G.larga(); if (n.act?.nome === 'cozinha') n.acaba('fim'); }
  }

  // ---------- Sem ninguém ver ----------
  forca(q) {
    const g = this.g, n = this.n, F = this.familia(q.casa), J = g.player; this.arromba = null; gesto(g, 'mexe', { seg: 2.3, alvo: V(q.x, q.y + 1, q.z) }); n.daqui(0.3, () => g.audio.ruido?.('o_metal', 0.2)); n.daqui(2.35, async () => {
      if (g.dying || J.car || hypot(J.pos.x - q.x, J.pos.z - q.z) > 2.4 || n.dentro && n.dentro !== q.sala) return; g.audio.golpe?.('corpo', 0.6, q.x, q.y + 1, q.z); g.audio.porta?.('madeiraAbre', q.x, q.y + 1, q.z); this.M.abre(q, 1); let viu = false; for (const e of g.peds.emRedor(q.x, q.z, 15)) if (!e.gone && (!q.sala || e.sala === q.sala.id) && (e.st === 'walk' || e.st === 'idle') && !e.intocavel && !e.officer) viu = true; if (viu) n.avisa('crime', 'casa', { x: q.x, z: q.z, grau: 0.35, serio: false, autor: J, porque: 'Arrombaste uma casa' }); g.stats.arrombou = (g.stats.arrombou || 0) + 1; await this.entra(F, q, null, null);
    });
  }
  mexe(F, s, k) {
    const g = this.g, n = this.n, J = g.player, o = s.oc, a = k ? o.cozinha : o.roupa, q = V(s.O.x + a[0], ALTO + 1, s.O.z + a[1] + (a[1] > 0 ? 0.6 : -0.6)); if (!gesto(g, 'mexe', { seg: 1.8, alvo: q })) return; s.mexeu |= 1 << k; g.audio.burst?.(0.2, 900, 400, 0.08, 'bandpass', 1); n.daqui(1.7, () => {
      if (n.dentro !== s) return; const viu = s.gente.find(e => !e.gone && e.st === 'idle' && hypot(e.pos.x - J.pos.x, e.pos.z - J.pos.z) < 7 && random() < 0.6); s.kz = (s.kz || 0); if (viu) { this.gatuno(F, s, viu); return; } const kz = round((F.rica ? 900 + random() * 2600 : 200 + random() * 900) / 50) * 50; s.kz += kz; n.recebe(kz, k ? 'Dinheiro na lata do pão' : 'Dinheiro na gaveta'); this.nota(F, F.vazia ? {} : { rel: -0.3 }); if (s.mexeu === 3) this.nota(F, { s: this.dia });
    });
  }
  // Os donos chegam e dão com alguém lá dentro
  apanha(F, s) { const g = this.g, p = F.P[0], [x, z] = s.saidaP, P = s.mundo(x, 0, z), e = g.peds.spawn({ pos: P, look: p.look, set: { keep: true, meu: true, st: 'idle', chao: ALTO, sala: s.id, variante: p.v, yaw: PI, wt: 1e9, semCesto: true } }); g.audio.porta?.('madeiraAbre', P.x, P.y + 1, P.z); if (!e) return; this.n.m.gente.pes.liga(e, p); e.idade = p.idade; e.face = true; s.gente.push(e); this.gatuno(F, s, e); }
  gatuno(F, s, e) {
    const g = this.g, n = this.n, kz = s.kz || 0; this.nota(F, { s: this.dia, rel: -2 }); this.diz(e, DIZ.apanha, e.pes, 2.6); g.audio.voz?.('susto', e.pos.x, e.pos.y + 1.5, e.pos.z, e.mulher ? 1.2 : 0.4); e.larga?.(); e.gesto?.(POSE.discute, 9); s.fugiu = { p: e.pes, kz }; n.daqui(2.1, () => { if (n.dentro === s && !g.cut && !g.dying) { g.hud.toast('Rua daqui para fora!', 'alerta'); s.sai(); } });
  }
  // De volta à rua: a sala deita-se abaixo, a porta fecha-se devagar
  saiu(s) {
    const g = this.g, n = this.n, q = this.q, F = this.familia(+s.id.slice(8)), f = s.fugiu; s.radio?.para(); if (q) { if (!this.M.abertas.has(q.k)) { this.M.abre(q, 1); this.M.fechaEm(1.5); } if (!f && !F.vazia && F.abriu) this.diz(this.ponto(q, 0.05), (F.diz || DIZ).sai, F.abriu, 2); } F.abriu = null; F.vazia = false; if (!f || !q) return;
    n.daqui(0.8, () => { if (g.dying || n.dentro) return; const p = f.p, pos = V(q.x + q.nx * 0.3, q.y, q.z + q.nz * 0.3), e = g.peds.spawn({ pos, look: p.look, set: { variante: p.v, st: 'idle', yaw: atan2(q.nx, q.nz), semCesto: true } }); if (!e) return; e.idade = p.idade; e.assaltado = true; n.m.rua?.gatuno(e, f.kz, 3, DIZ.apanha, { grau: 0.45, serio: false, porque: 'Mexeste no que não era teu' }); });
  }
}
