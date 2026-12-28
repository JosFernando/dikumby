// A vida a dois em casa. Quem vive connosco tem as suas horas: cozinha de manhã, sai para a bumba, volta ao fim da tarde, senta-se à mesa, vê televisão
// e dorme. Com ela conversa-se, come-se, dança-se, vê-se um filme, sai-se à rua e junta-se kumbu na caixa da casa.
import * as THREE from 'three';
import * as T from './falas.js';
import { Chao, leva } from './chao.js';
import { ALTO } from '../interior.js';
import { mesaJantar } from '../casas/mobilia.js';
import { LISTA } from '../mod/casas.js';
import { Mesa, MESAS, PE, CADEIRA, lugares } from '../portas/mesa.js';
import { refeicao, trato } from '../portas/gente.js';
import { PRATOS } from '../noite/pratos.js';
import { aPar } from '../noite/sessao.js';
import { POSE } from '../gente/poses.js';
import { naCama } from '../gente/assento.js';
import { levantado } from '../gente/deitado.js';
import { tira } from '../gente/falas.js';
import { baralha } from './pedido.js';
import { fmtKz } from '../util.js';
const { PI, sin, cos, max, min, hypot, atan2, random, floor } = Math, SEMPRE = 1e9, pausa = ms => new Promise(r => setTimeout(r, ms)), pick = L => L[floor(random() * L.length)];
// Domingo e fim-de-semana ficam em casa mais tempo; nos outros dias sai-se de manhã, vem-se almoçar e volta-se a sair
const DIA = [[0, 'cama'], [5.7, 'cozinha'], [7.3, 'mesa'], [8.4, 'fora'], [12, 'cozinha'], [12.8, 'mesa'], [14.3, 'fora'], [17.2, 'cozinha'], [18.8, 'mesa'], [20.2, 'sofa'], [22.9, 'cama']];
const FOLGA = [[0, 'cama'], [6.8, 'cozinha'], [8.4, 'mesa'], [9.6, 'sofa'], [11.4, 'cozinha'], [12.8, 'mesa'], [14.4, 'sofa'], [17.4, 'cozinha'], [18.8, 'mesa'], [20.2, 'sofa'], [23.2, 'cama']];
const as = (L, h) => { let r = L[0][1]; for (const [a, k] of L) if (h >= a) r = k; return r; };

export class Lar {
  constructor(M) { this.M = M; this.g = M.g; this.n = M.g.n; this.e = null; this.ja = null; this.forca = null; this.t = 0; }
  get S() { return this.M.s; }
  // A sala, se estivermos na casa da família
  get sala() { const s = this.n.dentro, id = this.S.casa; return id && s?.id === 'casa:' + id ? s : null; }
  get planta() { return LISTA[this.S.casa]?.planta; }
  get o() { return this.M.casas.o[this.S.casa]; }
  fora(h = this.g.sky.hour) { const d = this.M.G.dia(); return as(d === 0 || d === 6 ? FOLGA : DIA, h) === 'fora'; }
  // Onde estará a esta hora; nada se saiu, ou se foi para casa da mãe
  lugar(h = this.g.sky.hour) { const a = this.M.juntos; if (!a) return null; if (this.forca) return this.forca; const d = this.M.G.dia(), k = as(d === 0 || d === 6 ? FOLGA : DIA, h); return k === 'fora' ? null : k; }
  // Coordenadas de cada sítio na sala: { x, z, yaw, senta, pose, coisa }
  ponto(q) {
    const o = this.o, pl = this.planta, S = o.sofa, c = o.cozinha; if (q === 'cozinha') return { x: c[0] + { quarto: -0.55, t1: 0.75, t3: 0.8, cobertura: 1 }[pl], z: c[1], yaw: c[1] > 0 ? 0 : PI, pose: POSE.fogao }; if (q === 'mesa') { const l = o.lug[2]; return { x: l[0], z: l[1], yaw: l[2], senta: CADEIRA, pose: refeicao(this.g.sky.hour) ? POSE.mesa : POSE.le, coisa: refeicao(this.g.sky.hour) ? null : 'livro' }; }
    if (q === 'sofa') { const [x, z] = S.P(...o.dois); return { x, z, yaw: S.yaw, senta: S.baixa, pose: 0 }; } if (q === 'cama') { const B = o.cama, [x, z] = B.P(B.larg * -0.245, -0.03); return { x, z, yaw: B.yaw, cama: B }; } const [x, z] = PE[pl]; return { x, z, yaw: 0, pose: 0 };
  }

  // ---------- A sala monta-se (js/mod/casas.js, ergue) ----------
  poe(id, k, s, o) {
    const M = this.M, c = M.casas.c[id], pl = LISTA[id].planta, n = pl === 'quarto' ? 1 : pl === 't3' || pl === 'cobertura' ? max(1, c.niv.cozinha) : c.niv.cozinha; o.lug = lugares(pl, n || 1); const nivel = pl === 'cobertura' ? max(1, c.niv.sofa) : c.niv.sofa; o.dois = nivel ? [o.sofa.larg > 2 ? 0.05 : 0.42, 0.14] : [0.42, 0.04]; s.par = null; if (this.S.casa !== id) return; if (nivel) o.sofa.lug = [-0.42, 0.14];
    if (pl === 'quarto') mesaJantar(k, ...MESAS.quarto, 1); else if (pl === 't1' && !n) mesaJantar(k, ...MESAS.t1, 1); s.chao = null;
    k.lugar({ id: 'fam:mesa', x: MESAS[pl][0], z: MESAS[pl][1], r: 1.6, texto: () => (this.S.F.length || this.e ? `${{ 'mata-bicho': 'Mata-bicho', almoço: 'Almoço', jantar: 'Jantar' }[refeicao(this.g.sky.hour)]} em família` : 'Comer'), quando: () => this.podeComer(), faz: () => this.come().catch(e => this.n.erro('familia', e)) });
    const a = M.juntos; if (a) { const p = a.p, x = { look: p.look, variante: p.v, nome: p.nome, r: 1.75, x: 0, z: 0, texto: () => (this.ja === 'cama' ? `Acordar ${p.nome}` : `Falar com ${p.nome}`), faz: e => this.fala(e), quando: () => { const q = this.lugar(); if (!q) return false; this.ja = q; const P = this.ponto(q); Object.assign(x, { x: P.x, z: P.z, yaw: P.yaw, senta: P.senta || 0 }); return true; } }; s.par = x; k.pessoa(x); } s.avo = null; const m = a && M.pedido.casa(a)?.F.P[0]; if (m) { const y = { look: m.look, variante: m.v, nome: m.nome, r: 1.7, x: 0, z: 0, texto: () => `Falar com a ${trato(m)}`, faz: e => M.G.conv.fala(e), quando: () => { if (!this.visita()) return false; const l = o.lug[3]; Object.assign(y, { x: l[0], z: l[1], yaw: l[2], senta: CADEIRA }); return true; } }; y.p = m; s.avo = y; k.pessoa(y); }
    M.filhos.poe(id, k, s, o);
  }
  // Entrou-se em casa
  chegou(id, s) {
    const M = this.M, S = this.S, a = M.a, A = this.n.m.amores; this.eu = s.par; if (S.vem && a && a.fase >= 4 && this.M.casas.tem(id) && !this.M.casas.vis) { S.vem = 0; this.n.daqui(0.1, () => this.muda(id, s).catch(e => this.n.erro('familia', e))); return; } if (S.casa !== id) return;
    if (A?.d?.a === a && a) { /* veio connosco do passeio */ M.larga(); S.hoje.passeio = 1; M.humor(6); if (!this.eu?.e || this.eu.e.gone) { this.forca = 'pe'; this.ja = 'pe'; this.nasce(s, 'pe'); this.n.daqui(16, () => { this.forca = null; }); } } else if (a?.e && !a.e.gone) M.larga();
    const e = this.e = this.eu?.e && !this.eu.e.gone && s.gente.includes(this.eu.e) ? this.eu.e : null; if (e) { this.veste(e); this.poisa(e, this.ja); if (this.ja !== 'cama') this.n.daqui(1.1, () => { if (this.sala === s && !e.gone && !this.n.falando) { M.diz(e, this.ola(), a.p); if (!e.senta) { e.face = true; } } }); } this.t = 5; this.tf = 14 + random() * 10; this.recebe(s); M.filhos.chegou(id, s); if (S.dias < 1 && e) this.n.ensina('familia:casa');
  }
  veste(e) { const a = this.M.a, p = a.p; e.meu = e.intocavel = true; this.M.G.pes.liga(e, p); e.idade = p.idade; p.saudou = true; e.abre1 = () => this.M.l(this.ola()); e.adeus1 = () => this.M.l(T.TCHAU); e.espera1 = () => this.M.l(T.PENSA); e.serve = () => this.opcoes(e); e.wt = SEMPRE; return e; }
  // ---------- A mãe vem ao domingo, das onze às cinco ----------
  visita(h = this.g.sky.hour) { return !!this.M.juntos && this.S.dias >= 1 && this.M.G.dia() === 0 && h >= 11 && h < 17; }
  recebe(s) {
    const M = this.M, y = s.avo, e = this.avo = y?.e && !y.e.gone && s.gente.includes(y.e) ? y.e : null; if (!e) return; const p = y.p; e.meu = e.intocavel = true; e.lar = 1; M.G.pes.liga(e, p); e.idade = 'kota'; p.saudou = true; e.abre1 = () => M.txt(tira(T.VISITA.ola), p); e.serve = () => this.opAvo(e, p); e.wt = SEMPRE; e.gesto(POSE.mesa, SEMPRE); if (!this.S.hoje.avo) this.n.daqui(3.6, () => { if (this.sala === s && !e.gone && !this.n.falando) { M.diz(e, T.VISITA.chega, p); e.gesto(POSE.mesa, SEMPRE); } });
  }
  opAvo(e, p) {
    const M = this.M, S = this.S, H = S.hoje, a = M.a, g = this.g, O = [], bom = (k, v) => { if (!H[k]) { H[k] = 1; M.humor(v); } if (H.avocha && H.avoconta && !H.avo) { H.avo = 1; S.caixa += 1000; this.n.daqui(4.5, () => { if (this.avo === e && !e.gone) M.diz(e, T.VISITA.deixa, p); g.hud.toast(`Na caixa da casa: +${fmtKz(1000)}`, 'bom'); }); } g.save(); }, f = S.F.length && pick(S.F); if (!a) return O;
    if (!H.avocha) O.push({ t: 'Quer um chá?', v: S => { S.txt = M.txt(tira(T.VISITA.cha), p); e.gesto(POSE.bebe, 14, 'copo'); this.n.daqui(14.5, () => { if (!e.gone) e.gesto(POSE.mesa, SEMPRE); }); bom('avocha', 3); } });
    O.push({ t: M.txt(`Como era <a|o> <nome> em <pequena|pequeno>?`, null), v: S => { this.ditas ||= []; if (this.ditas.length >= T.VISITA.conta.length) this.ditas.length = 0; const t = pick(T.VISITA.conta.filter(t => !this.ditas.includes(t))); this.ditas.push(t); S.txt = M.txt(t, p); bom('avoconta', 3); } });
    O.push(f ? { t: M.txt('E <a neta|o neto>?', null, M.filhos.p(f)), v: S => { S.txt = M.txt(tira(T.VISITA.bebe), p, M.filhos.p(f)); } } : { t: 'Que acha da casa?', v: S => { S.txt = M.txt(tira(T.VISITA.diz), p); } }); return O;
  }
  vaiAvo() { const s = this.sala, e = this.avo, y = s?.avo; this.avo = null; if (!s || !e || e.gone) return; this.M.diz(e, T.VISITA.adeus, y.p); e.senta = 0; e.larga(); const [x, z] = s.saidaP; leva(s, this.chao(s), e, x, z + 0.3, { fim: () => { const w = s.mundo(x, 1, z); this.g.audio.porta?.('madeiraFecha', w.x, w.y, w.z); this.g.peds.remove(e); } }); }
  // Aparece já em casa, num sítio (chegou da rua, por exemplo)
  nasce(s, q) { const P = this.ponto(q), a = this.M.a, p = a.p, x = this.eu, w = s.mundo(P.x, 0, P.z), e = this.g.peds.spawn({ pos: w, look: p.look, set: { keep: true, friend: true, st: 'idle', chao: ALTO, sala: s.id, variante: p.v, escala: p.escala, yaw: P.yaw, wt: SEMPRE } }); if (!e || !x) return null; e.dono = x; x.e = e; s.gente.push(e); this.n.lugar({ id: `fam:gente:${s.gente.length}`, sala: s.id, pos: e.pos, x: w.x, z: w.z, r: 1.75, texto: x.texto, quando: () => e.st !== 'rag' && !e.gone, faz: () => this.fala(e) }); return e; }
  // Fica no seu sítio, a fazer o que lá se faz
  poisa(e, q) {
    const P = this.ponto(q), O = this.sala?.O; if (!O || e.gone) return; this.ja = q; e.ia = null; e.pos.x = O.x + P.x; e.pos.z = O.z + P.z; e.yaw = P.yaw; e.senta = P.senta || 0; e.fita = null; e.face = false; e.larga(); if (P.pose) e.gesto(P.pose, SEMPRE, P.coisa || null);
    if (P.cama) { const B = P.cama, t0 = this.g.time; e.naoOlha = true; e.aposPose = b => naCama(b, O.x + P.x, ALTO + B.topo, O.z + P.z, B.yaw, { lado: -1, t: this.g.time, s: 0.6 }); } else if (e.aposPose) this.ergue(e);
  }
  ergue(e) { e.aposPose = null; e.naoOlha = false; if (e._b) { levantado(e._b); e._b.root.rotation.set(0, e.yaw, 0); } }
  chao(s) { return s.chao ||= new Chao(s); }
  // Muda de sítio a pé
  vai(q) { const s = this.sala, e = this.e; if (!s || !e || e.gone) return; if (e.aposPose) { this.ergue(e); const B = this.o.cama, [x, z] = B.P(-B.larg / 2 - 0.3, 0.35), f = s.livreEm(x, z); e.pos.x = s.O.x + f[0]; e.pos.z = s.O.z + f[1]; } const P = this.ponto(q); this.ja = q; this.anda = true; leva(s, this.chao(s), e, P.x, P.z, { yaw: P.yaw, fim: () => { this.anda = false; if (this.sala === s) this.poisa(e, q); } }); }
  sai() { const s = this.sala, e = this.e; if (!s || !e) return; this.M.diz(e, ['Vou à bumba. Até logo!', 'Já vou tarde! Beijinho.', 'Portem-se bem sem mim.'], this.M.a.p); const [x, z] = s.saidaP; this.ja = null; this.anda = true; if (e.aposPose) this.ergue(e); leva(s, this.chao(s), e, x, z + 0.3, { fim: () => { this.anda = false; const w = s.mundo(x, 1, z); this.g.audio.porta?.('madeiraFecha', w.x, w.y, w.z); this.g.peds.remove(e); this.e = null; } }); }
  volta() { const s = this.sala; if (!s) return; const [x, z] = s.saidaP, w = s.mundo(x, 1, z), e = this.nasce(s, 'pe'); if (!e) return; e.pos.x = w.x; e.pos.z = w.z; e.yaw = PI; this.g.audio.porta?.('madeiraAbre', w.x, w.y, w.z); this.e = e; this.veste(e); this.M.diz(e, ['Cheguei! Que calor lá fora.', 'Ó de casa! Cheguei.', 'Trouxe pão quente!'], this.M.a.p); this.vai(this.lugar() || 'cozinha'); }
  // Corre enquanto se está em casa (casas.dentro)
  vive(id, s, dt) {
    if (this.S.casa !== id) return; this.M.filhos.vive(s, dt); const e = this.e, n = this.n, g = this.g, a = this.M.juntos; if (n.act || n.falando || g.cut || this.M.G.conv.com) { if (n.act?.nome === 'sofa') this.tv(dt); return; } if ((this.t -= dt) > 0) return; this.t = 2.5; if (this.avo && !this.visita()) this.vaiAvo(); if (e?.gone) this.e = null; if (this.anda) return; const q = this.lugar();
    if (!this.e) { if (q && a) this.volta(); return; } if (!q) { this.sai(); return; } if (q !== this.ja && hypot(e.pos.x - g.player.pos.x, e.pos.z - g.player.pos.z) > 1.2) { this.vai(q); return; }
    if ((this.tf -= 2.5) <= 0) { this.tf = 22 + random() * 22; if (this.ja !== 'cama') this.M.diz(e, this.ja === 'sofa' && this.o.tv?.ecra ? T.TV : T.SOLTA, a.p); }
  }
  // No sofá, ao lado um do outro
  tv(dt) { if (!this.e || this.ja !== 'sofa') return; this.tq = (this.tq ?? 6) - dt; if (this.tq > 0) return; this.tq = 11 + random() * 8; const H = this.S.hoje; this.M.diz(this.e, T.TV, this.M.a.p, 3); if (!H.tv) { H.tv = 1; this.M.humor(5); this.n.m.amores.sobe(this.M.a, 1); } }
  // Saímos nós: a sala fica montada e à próxima entrada volta a haver gente. saiu(): já não mora cá ninguém
  deixa() { this.e = null; this.avo = null; this.ja = null; this.anda = false; }
  saiu() { this.deixa(); this.eu = null; this.forca = null; }

  // ---------- Conversar em casa ----------
  ola() { const h = this.g.sky.hour, S = this.S; if (S.longe > 1 || S.humor < 28) return T.OLA.triste; if (S.humor > 84 && random() < 0.5) return T.OLA.feliz; return h < 11 ? T.OLA.manha : h < 18 ? T.OLA.tarde : T.OLA.noite; }
  async fala(e) { if (this.ja === 'cama') { this.M.diz(e, T.SONO, this.M.a.p, 2.2); return; } if (this.anda) { e.ia = null; this.anda = false; } const s = e.senta, k = this.ja; e.face = !s; await this.M.G.conv.fala(e); if (e.gone) return; e.face = false; if (!this.n.act && !this.anda && this.ja === k) this.poisa(e, k); }
  opcoes(e) {
    const M = this.M, S = this.S, H = S.hoje, a = M.a, A = this.n.m.amores, O = []; if (!a) return O; const f = M.filhos.opcoes(e); if (f) O.push(f); if (!H.dia) O.push({ t: 'Como foi o teu dia?', v: S => this.dia(S) }); if (this.podeComer()) O.push({ t: 'Vamos comer?', v: S => { S.txt = M.l(T.MESA.chama); S.fim = true; S.depois = () => this.come(); } });
    if (A.tenho().length && !a.hoje.dar) O.push({ t: 'Oferecer uma prenda', v: S => A.oferece(S, a) }); if (!H.danca && O.length < 4) O.push({ t: 'Dançamos?', v: S => { S.txt = M.l(T.DANCA.sim); S.fim = true; S.depois = () => this.danca(e); } }); if (O.length < 4) O.push({ t: 'Vamos sair?', v: S => A.sitioPara(S, a, k => { this.leva(k); }) }); O.push({ t: 'A caixa da casa', v: S => this.caixa(S) }); return O;
  }
  dia(S) { const M = this.M, H = this.S.hoje, a = M.a; if (H.dia) { S.txt = M.l(T.CANSA); return; } H.dia = 1; this.vistos ||= []; if (this.vistos.length > T.DIA.length - 3) this.vistos.length = 0; const L = T.DIA.filter(x => !this.vistos.includes(x)), x = pick(L); this.vistos.push(x); S.txt = M.txt(x[0], a.p); S.ops = baralha(x[1]).map(r => ({ t: M.txt(r[0], null), v: S => { M.humor(4 + r[1] * 7); this.n.m.amores.sobe(a, 1 + r[1] * 2); if (r[1] > 0.5) S.e.gesto(POSE.ri, 2); S.txt = M.txt(r[2], a.p); } })); }
  caixa(S) {
    const M = this.M, g = this.g, W = this.S, a = M.a; S.txt = W.caixa < 300 ? M.l(T.CAIXA.pouco) : `Temos ${fmtKz(W.caixa)}. ${T.CAIXA.sub}`; const por = v => ({ t: `Pôr ${fmtKz(v)}`, ok: this.n.tem(v), v: S => { this.n.paga(v, null, true); W.caixa += v; M.humor(v >= 5000 ? 5 : 2); S.txt = M.l(T.CAIXA.bom); g.save(); } }); S.ops = [por(1000), por(5000), { t: `Tirar ${fmtKz(1000)}`, ok: W.caixa >= 1000, v: S => { W.caixa -= 1000; this.n.recebe(1000, null, true); M.humor(-3); S.txt = M.l(['Leva, mas traz troco.', 'Está bem. Diz-me só para que é.'], a.p); g.save(); } }, { t: 'Está bem assim', v: 'raiz' }];
  }
  // Sair de casa com quem lá mora
  async leva(k) { const g = this.g, n = this.n, A = n.m.amores, a = this.M.a, s = this.sala; if (!s) return; this.S.hoje.passeio = 1; this.M.humor(5); await n.sai(); if (n.dentro || g.dying) return; const J = g.player, y = J.yaw, x = J.pos.x + cos(y) * 0.9, z = J.pos.z - sin(y) * 0.9; const e = A.nasce(a, { x, y: g.city.ground(x, z), z, yaw: y }); this.deixa(); if (!A.sai(a, k, 'ja', e)) { g.peds.remove(e); a.e = null; } }

  // ---------- À mesa, todos ----------
  podeComer() { const r = refeicao(this.g.sky.hour), H = this.S.hoje; return !!r && !H['m' + r[0]] && !this.n.act; }
  async come() {
    const { g, n, M } = this, s = this.sala, S = this.S, R = refeicao(g.sky.hour), N = n.m.noite?.mesa, a = M.juntos; let fim = false; if (!s || !R || !N || g.cut || !n.comeca('mesa', () => { fim = true; })) return; const LP = PRATOS.filter(p => (R === 'mata-bicho' ? /^(mikondo|micates|bombo|banana)$/ : /^(muamba|calulu|feijao|kizaca|mufete|muzongue)$/).test(p.id)), p = LP[(S.dias * 3 + (R === 'jantar' ? 1 : 0)) % LP.length], X = new Mesa(g, s, this.planta, this.o.lug); let e = this.e && !this.e.gone ? this.e : null, K = [];
    try {
      g.cut = true; g.fade(1); await pausa(420); if (e?.aposPose) this.ergue(e); this.anda = false; if (e) X.senta(e, 2, p); const avo = this.avo && !this.avo.gone ? this.avo : null; if (avo) X.senta(avo, 3, p); K = M.filhos.senta(X, p, avo ? [1, 4, 5] : e ? [3, 1, 4, 5] : [2, 3, 1, 4]); X.prato(p, 0); X.joga(0); X.ve('todos'); await pausa(90); g.cut = false; g.fade(0); const vivo = () => !fim && n.dentro === s && !g.dying;
      const B = baralha(T.MESA.diz), C = baralha(T.MESA.miudo), par = (L, x) => g.hud.diz(a.p.nome, M.txt(L, a.p, x)), miudo = () => { const f = pick(K); g.hud.diz(f.p.nome, M.txt(C.pop(), f.p)); };
      for (let i = 0; i < 4 && vivo(); i++) { await n.espera(i ? 2.6 : 1); if (!vivo()) break; if (i === 3) { if (e) par(tira(T.MESA.fim)); else if (K.length) miudo(); } else if (i === 1 && K.length && e) par(tira(T.MESA.filhos), pick(K).p); else if (i === 2 && avo) g.hud.diz(trato(s.avo.p), M.txt(tira(T.VISITA.mesa), s.avo.p)); else if (K.length && (i === 2 || !e)) miudo(); else if (e) par(B.pop()); for (const q of [0, 0.3]) g.audio.burst?.(0.06, 2600 - q * 1200, 1700, 0.045, 'bandpass', 1.4, q); } if (vivo()) await n.espera(1.6);
      if (n.dentro === s && !g.dying) { S.hoje['m' + R[0]] = 1; S.hoje.comeu = 1; M.humor(e ? 8 : 3); if (e) n.m.amores.sobe(a, 2); M.filhos.gosta(1); S.caixa = max(0, S.caixa - 40); N.efeito(p); g.stats.familia = (g.stats.familia || 0) + 1; g.save(); }
    } finally { if (g.cut && !g.dying) { g.cut = false; g.fade(0); } X.fim(); M.filhos.levanta(); if (n.act?.nome === 'mesa') n.acaba('fim'); if (e && !e.gone && this.sala === s) this.poisa(e, this.lugar() || 'mesa'); }
  }
  // Um pé de dança no meio da sala
  async danca(e) {
    const { g, n, M } = this, s = this.sala, a = M.a; if (!s || e.gone) return; const c = this.chao(s).largo(g.player.pos.x - s.O.x, g.player.pos.z - s.O.z) || [0, 0, 0.6], x = s.O.x + c[0], z = s.O.z + c[1]; let yaw = 0, m = 0; for (let k = 0; k < 16; k++) { const w = k * PI / 8, d = this.vista(x, z, w); if (d > m) { m = d; yaw = w; } } if (e.senta) { e.senta = 0; e.larga(); } this.ja = 'danca'; const som = n.m.musica?.coluna?.({ id: 'lar', sala: s.id, x, y: ALTO + 1, z, genero: 'semba', raio: 16, volume: 0.4, corte: 7000 }), r = await aPar(g, e, { x, z, y: ALTO, cam: yaw, genero: 'semba', titulo: `Semba com ${a.p.nome}`, voltas: 5, nivel: 1, raio: min(0.8, max(0.15, c[2] - 0.45)) }); som?.para?.(); if (n.dentro !== s) return; if (r && !r.saiu) { this.S.hoje.danca = 1; M.humor(5 + r.nota * 6); n.m.amores.sobe(a, 1 + r.nota * 2); M.diz(e, T.DANCA.fim, a.p); } this.n.daqui(2.6, () => { if (this.sala === s && !e.gone && !n.act) this.vai(this.lugar() || 'pe'); });
  }
  vista(x, z, w) { const c = this.g.phys.cast(x, ALTO + 1.45, z, sin(w), 0, cos(w), 4); return c ? c.timeOfImpact : 4; }

  // ---------- Dormir (casas.dorme) ----------
  deita() { const e = this.e; if (!this.sala || !this.M.juntos) return; if (!e || e.gone) { this.forca = 'cama'; this.e = this.nasce(this.sala, 'cama'); if (this.e) this.veste(this.e); } if (this.e) { this.anda = false; this.poisa(this.e, 'cama'); } this.forca = null; }
  acorda() { const e = this.e, q = this.lugar(); if (!e || e.gone) return; if (!q) { this.g.peds.remove(e); this.e = null; return; } this.ergue(e); this.poisa(e, q); }

  // ---------- Juntar os trapos ----------
  // A mala à porta, a primeira frase, o candando
  async muda(id, s) {
    const { g, n, M } = this, C = M.casas, S = this.S, a = M.a; if (!a || n.dentro !== s || g.cut) { S.vem = 1; return; } let fim = false; if (!n.comeca('mudanca', () => { fim = true; })) { S.vem = 1; return; } const oferta = C.c[id].niv.cama < 1; let e = null;
    try {
      S.casa = id; a.fase = 5; if (oferta) C.c[id].niv.cama = 1; this.saiu(); this.forca = 'pe'; await s.refaz(); if (n.dentro !== s) return; C.chegou(id, s); e = this.e; if (!e) return; const [px, pz] = s.saidaP, w = s.mundo(px, 0, pz - 0.15); e.larga(); e.pos.x = w.x; e.pos.z = w.z; e.yaw = PI; e.gesto(POSE.carrega, SEMPRE, 'caixa'); g.audio.porta?.('madeiraAbre', w.x, ALTO + 1, w.z); const f = s.livreEm(px * 0.8, pz - 1.7); g.player.place(s.O.x + f[0], ALTO + 0.05, s.O.z + f[1], atan2(w.x - s.O.x - f[0], w.z - s.O.z - f[1])); g.player.cam.t = null; const cx = C.camara(s, (px + f[0]) / 2, 1.15, (pz + f[1]) / 2, -px * 0.7 - 1.1, -0.35, 2.7, 1.6); n.m.gente.olho.usa((P, A) => { P.copy(cx.P); A.copy(cx.A); return 48; }, this, 0.4);
      await n.espera(0.9); const R = baralha(T.JUNTOS.R), v = await M.pergunta(a.p, e, M.l(T.JUNTOS.chega), R), r = R[v ?? 0]; if (fim || n.dentro !== s) return; e.gesto(POSE.ri, 2.4); await M.fala(a.p, e, M.txt(r[2], a.p)); if (oferta && n.dentro === s) await M.fala(a.p, e, 'Um colchão no chão para dois? O meu tio já mandou uma cama!'); if (fim || n.dentro !== s) return; g.hud.banner('Vivem ' + M.ele('{juntos}'), `${n.nome()} e ${a.p.nome} · ${LISTA[id].nome}`, 'bom'); g.audio.success?.(); n.m.amores.sobe(a, 6); g.stats.lares = (g.stats.lares || 0) + 1; n.m.gente.mom.dispara(`${n.nome()} e ${a.p.nome} · A nossa casa`, 5); S.hoje.dia = 0; await n.espera(1.2);
    } finally { this.forca = null; n.m.gente.olho.solta(this); if (n.act?.nome === 'mudanca') n.acaba('fim'); g.save(); if (e && !e.gone && this.sala === s) this.vai(this.lugar() || 'cozinha'); if (S.casa === id) n.daqui(3, () => n.ensina('familia:casa')); }
  }
}
