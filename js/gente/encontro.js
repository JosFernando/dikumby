// Um encontro do princípio ao fim: ir buscar a pessoa (ou ela vai lá ter), ir de carro ou a pé, o que se faz quando se chega, e
// levá-la a casa. Quem diz se correu bem é ela: a que horas se chegou, como se conduziu, o que se respondeu, o sítio, a conta.
// Sem sítio marcado é só companhia: alguém que vem dar uma volta connosco. Toda a gente é adulta e pode ir-se embora quando quiser.
import * as T from './amores_gente.js';
import { POSE } from './poses.js';
import { tira } from './falas.js';
import { AoLado, berma, vago } from './aolado.js';
import { DOIS } from './bancas.js';
import { aPar } from '../noite/sessao.js';
import { PLACES } from '../city.js';
import { clamp, fmtKz } from '../util.js';
const { hypot, sin, cos, atan2, PI, max, min, abs, round, random } = Math, CAD = 0.395, SEMPRE = 1e9, pick = a => a[(random() * a.length) | 0], rnd = (a, b) => a + random() * (b - a);
const baralha = L => L.map(o => [random(), o]).sort((a, b) => a[0] - b[0]).map(o => o[1]);
export const entre = (h, a, b) => (h >= a && h < b) || (h + 24 >= a && h + 24 < b);

// ---------- Aonde se pode ir ----------
// Ao longo da água, o sítio livre mais perto de quem lá vai ter
const agua = (g, x, Z, de, ate, yaw) => { let b = (de + ate) / 2, m = 1e9; for (let z = de; z <= ate; z += 4) { const d = abs(z - Z); if (d < m && vago(g, x, z, 1.35)) { m = d; b = z; } } return { x, z: b, y: g.city.ground(x, b), yaw }; };
const mesa = (g, P) => { const C = g.n.m.gente.cenas; let b = null, m = 1e9; for (const c of C.L) if (c.tipo === 'mesadois' && !c.ocupada) { const d = hypot(c.x - P.x, c.z - P.z); if (d < m) { m = d; b = c; } } return b && { ...C.em(b, 0, 3.2), y: b.y, yaw: b.yaw + PI, c: b }; };
// h: das, às (passa das 24). onde(g, P) → { x, z, y, yaw para onde se olha, c: cena }. para: como se diz para onde se vai
export const PROG = {
  marginal: { nome: 'Ver o mar na Marginal', para: 'à Marginal', faz: 'Ver o mar', h: [5.5, 25], onde: (g, P) => agua(g, -362.4, P.z, -210, 310, -PI / 2) },
  mesa: { nome: 'Uma mesa para dois', para: 'a uma esplanada', faz: 'Sentar à mesa', h: [11, 25.5], onde: mesa },
  praia: { nome: 'Pé na areia da Ilha', para: 'à praia da Ilha', faz: 'Ficar na areia', h: [7, 19.5], onde: (g, P) => agua(g, -686.5, P.z, 46, 96, -PI / 2) },
  miradouro: { nome: 'Miradouro da Lua', para: 'ao Miradouro da Lua', faz: 'Ver a Lua cá em baixo', h: [8, 19.5], onde: g => { const m = g.city.miradouro || { x: 1236, z: 1365, y: 35.7 }; return { x: m.x + 3, z: m.z - 0.6, y: m.y, yaw: 0 }; } },
  danca: { nome: 'Dançar semba na Ilha', para: 'ao Bar Mô Kamba', faz: 'Dançar', h: [17, 27], onde: g => { const b = g.city.bares?.[0]; if (!b) return null; for (const [u, v] of [[-7.6, 0], [-7.6, 3], [-7.6, -3], [-9, 5], [-9, -5], [6.5, 6], [6.5, -6]]) if (vago(g, b.x + u, b.z + v, 1.9)) return { x: b.x + u, z: b.z + v, y: g.city.ground(b.x + u, b.z + v), yaw: -PI / 2 }; return { x: b.x - 7.6, z: b.z, y: g.city.ground(b.x - 7.6, b.z), yaw: -PI / 2 }; } },
};
// Que programas dão para agora: abertos já e durante a hora e meia que se leva a lá chegar
export const abertos = h => Object.keys(PROG).filter(k => entre(h, ...PROG[k].h) && entre((h + 1.5) % 24, PROG[k].h[0], PROG[k].h[1] + 1.2));

export class Encontro {
  // M: Amores. a: contacto. prog: chave de PROG, ou null (só companhia). modo: 'busca' (vai-se buscar), 'la' (cada um por si), 'ja' (e está aqui)
  constructor(M, a, prog, modo, e = null) {
    const g = this.g = M.g, J = g.player.pos; Object.assign(this, { M, a, prog, modo, e: null, ao: null, t: 0, tp: 0, pts: 0, guiou: 0, foi: {}, tf: rnd(7, 12), ate: 0, q: null, w: null, d0: 0, som: null });
    this.P = PROG[prog] || null; const casa = PLACES[a.mora]; if (modo === 'busca') { this.w = casa && berma(g, casa.x, casa.z); if (!this.w) this.modo = modo = 'la'; } if (this.P) this.q = this.P.onde(g, this.w || J); if (this.P && !this.q) { this.falhou = true; return; }
    if (modo === 'ja') { this.fase = prog ? 'vai' : 'passeio'; this.junta(e); if (prog) this.aponta(); return; }
    if (modo === 'la') { const { x, z, yaw, y } = this.q; this.w = { x: x + cos(yaw) * 0.55, z: z - sin(yaw) * 0.55, y, yaw }; } this.fase = 'busca'; this.d0 = hypot(J.x - this.w.x, J.z - this.w.z); this.lim = (125 + this.d0 / 5.5) * (a.g?.nao === 'atraso' ? 0.85 : 1); this.aponta();
  }
  get acabou() { return this.fase === 'fim' && this.fechou; }
  get nome() { return this.M.G.pes.chama(this.a.p); }
  af(t) { return this.M.G.conv.af(t, { pes: this.a.p }); }
  l(L) { return this.af(tira(L)); }
  // Para onde aponta o caminho: a pessoa à espera, o sítio, ou a casa dela
  aponta() {
    const g = this.g, n = g.n, f = this.fase, q = this.alvo = f === 'busca' ? this.w : f === 'vai' ? this.q : f === 'volta' ? this.w : null; if (!q) { n.marca('am:destino'); this.anel && (this.anel.visible = false); this.semRota(); this.diz0(''); return; }
    g.setRoute(q.x, q.z, true); this.rota = [q.x, q.z]; n.marca('am:destino', { x: q.x, z: q.z, simb: 'coracao', letra: '♥', cor: '#e8486a', nome: f === 'busca' ? `${this.a.p.nome} espera aqui` : f === 'vai' ? this.P.nome : `Casa ${this.a.p.f === 'f' ? 'da' : 'do'} ${this.a.p.nome}` });
    const m = this.anel ||= this.M.anel ||= g.missions.makeMarker('#e8486a'), r = f === 'vai' ? 1.7 : 1.3; m.visible = f !== 'busca'; m.position.set(q.x, q.y + 0.03, q.z); m.scale.set(r, 1.7, r); this.diz0(f === 'busca' ? (this.modo === 'la' ? `Vai ter com ${this.nome} ${this.P.para}` : `Vai buscar ${this.nome} ${this.M.para(this.a.mora)}`) : f === 'vai' ? `Vai com ${this.nome} ${this.P.para}` : `Leva ${this.nome} a casa, ${this.M.para(this.a.mora)}`);
  }
  // O caminho e o objectivo só se apagam se ainda forem os nossos
  semRota() { const g = this.g, r = this.rota, u = g.goalM; this.rota = null; if (r && u && u[0] === r[0] && u[1] === r[1] && !g.missions.run) g.setRoute(); }
  diz0(t) { if (t === (this.ob || '')) return; this.ob = t; if (!this.g.missions.run) this.g.hud.objective(t, 'Encontro'); }
  // Fala: em legenda quando se vai no mesmo carro, em balão quando se anda a pé
  diz(L, seg) { const g = this.g, t = this.l(L), q = this.ao?.quem || this.e; if (this.ao?.noCarro && this.ao.noCarro === g.player.car) { if (g.n.falando) return 2; g.hud.diz(this.M.G.pes.chama(this.a.p, false), t); this.ate = g.time + (seg = g.hud.leg.dura(t)); } else if (q) { g.vida.fala.diz(q, t, seg ||= clamp(1.8 + t.length * 0.055, 2.4, 5.5)); this.ate = g.time + seg; } return seg || 2; }

  // ---------- À espera ----------
  nasce() { const g = this.g, { w, a } = this, e = this.e = this.M.nasce(a, w); e.gesto(POSE.telefona, SEMPRE, 'telefone'); this.foi.acena = 0; g.n.marca('am:' + a.id); return e; }
  busca(dt) {
    const g = this.g, J = g.player, { w, a } = this, v = J.car, d = hypot(J.pos.x - w.x, J.pos.z - w.z); if (this.e?.gone) this.e = null; if (!this.e) { if (d < 95 && (d > 32 || !g.traffic.visible(w.x, w.y + 1, w.z) || this.t < 1.5)) this.nasce(); }
    if (this.t > this.lim && !this.foi.avisa) { this.foi.avisa = 1; this.M.escreve(a, T.ESPERA.avisa); } if (this.t > this.lim + (a.g?.nao === 'atraso' ? 55 : 95)) return this.falha('foi'); const e = this.e; if (!e) return;
    if (e.st !== 'idle') { if ((this.medo = (this.medo || 0) + dt) > 7) this.falha('susto'); return; } this.medo = 0; if (d < 26) { e.fita = J.pos; if (!this.foi.acena && !e.senta) { this.foi.acena = 1; e.larga(); e.gesto(POSE.acena, 1.9); } } else { e.fita = null; if (!e.pq) e.gesto(POSE.telefona, SEMPRE, 'telefone'); }
    if ((v ? d < 11.5 && v.speed < 1.3 && !v.leva : d < 3.3) && g.n.livre({ carro: true })) this.encontra();
  }
  encontra() { const f = this.t / this.lim, a = this.a; this.pts += f < 0.62 ? 0.5 : f < 1 ? 0.2 : a.g?.nao === 'atraso' ? -1.2 : -0.7; const e = this.e; this.junta(e); this.diz(f < 1 ? T.ESPERA.cedo : T.ESPERA.tarde); this.fase = this.P ? 'vai' : 'passeio'; this.tp = 0; this.aponta(); }
  // A pessoa passa a andar connosco
  junta(e) {
    const M = this.M, a = this.a; this.e = null; a.e = e; M.veste(e, a);
    this.ao = new AoLado(this.g, M.C, e, { maos: () => a.fase >= 3, diz: k => { if (this.g.time > this.ate) this.diz(T.CARRO[k]); }, sentou: k => { a.e = null; this.vida = k.v.health; this.sp = k.v.speed; if (!this.foi.senta) { this.foi.senta = 1; this.g.n.daqui(0.5, () => { if (!this.fechou) this.diz(T.CARRO.senta); }); } }, desceu: q => { a.e = q; M.veste(q, a); }, perdeu: (porque, q) => this.falha(porque, q) });
  }

  // ---------- Pelo caminho ----------
  // O que se comenta: a condução, a polícia, a rua. No fim conta como se guiou
  viagem(dt) {
    const g = this.g, J = g.player, { ao, foi } = this, v = ao.noCarro, T0 = g.time; if (ao.k) ao.k.olha = T0 < this.ate ? (ao.k.tras ? 0.45 : 0.72) : null;
    if (v && v === J.car) {
      const sp = v.speed, bate = max((this.vida - v.health) / 5, abs(sp - this.sp) / 4.4); this.vida = v.health; this.sp = sp; this.tv = (this.tv || 0) + dt; if (bate > 1 && T0 > (this.tb || 0)) { this.tb = T0 + 5; this.guiou -= bate > 2.4 ? 0.8 : 0.4; this.sustos = (this.sustos || 0) + (bate > 2.4 ? 2 : 1); if (this.sustos > 5) return this.falha('susto'); this.diz(T.CARRO.bate); this.tf = rnd(9, 15); return; }
      this.rap = sp > 25 ? (this.rap || 0) + dt : 0; if (this.rap > 2.2 && T0 > (this.tr || 0)) { this.tr = T0 + 18; this.guiou -= this.a.p.feitio === 'alegre' ? 0 : 0.3; this.diz(T.CARRO.corre); this.tf = rnd(9, 15); return; }
      if (g.police.level) { this.pol = (this.pol || 0) + dt; if (!foi.policia) { foi.policia = 1; this.guiou -= 0.5; this.diz(T.CARRO.policia); return; } if (this.pol > 24) return this.falha('susto'); } else this.pol = 0;
    } else if (g.police.level > 1 && (this.pol = (this.pol || 0) + dt) > 14) return this.falha('susto');
    this.tf -= dt; if (this.tf > 0 || T0 < this.ate || g.n.falando || g.n.act || ao.fim) return; const perto = this.alvo && hypot(J.pos.x - this.alvo.x, J.pos.z - this.alvo.z) < 60; if (perto && this.fase === 'vai' && v && !foi.perto) { foi.perto = 1; this.diz(T.CARRO.perto); this.tf = 14; return; }
    if (perto || (ao.d || 0) > 9 && !v) { this.tf = 5; return; } const p = this.a.p, L = v ? (!foi.bem && this.tv > 30 && this.guiou > -0.1 ? (foi.bem = 1, T.CARRO.bem) : T.CARRO.temas) : random() < 0.4 ? [this.M.G.conv.novidade({ pes: p }, p)] : T.PE; this.diz(L); this.tf = rnd(15, 26);
  }
  vai(dt) {
    const g = this.g, n = g.n, J = g.player, { ao, q, P } = this; if (q.c) this.prepara(q.c); ao.update(dt); if (this.fase !== 'vai' || this.fechou) return; this.viagem(dt); if (this.fase !== 'vai') return; const d = hypot(J.pos.x - q.x, J.pos.z - q.z), v = J.car; if (v) { this.diz0(d < 85 ? `Encosta e desce com ${this.nome}` : `Vai com ${this.nome} ${P.para}`); return; }
    this.diz0(d < 45 ? P.nome : `Vai com ${this.nome} ${P.para}`); if (d < 5.2 && ao.e && !ao.k && !ao.desc && (ao.d || 0) < 7 && n.accao('encontro', `${P.faz} com ${this.nome}`, { d: 0.6 })) this.faz();
  }
  // A mesa tem de lá estar quando se chega: abre-se a cena e guarda-se o lugar
  prepara(c) { const g = this.g, C = this.M.G.cenas, d = hypot(g.focus.x - c.x, g.focus.z - c.z), v = c.lugar?.viva; if (d < 62 && !c.viva && !C.gen && !(v && v !== c)) { c.d = d; C.abre(c); } if (c.viva) c.ocupada = true; }
  passeio(dt) { this.ao.update(dt); if (this.fase !== 'passeio' || this.fechou) return; this.viagem(dt); if (this.fase === 'passeio' && this.t > 540 && !this.ao.noCarro && !this.g.n.falando) { this.diz(T.NAMORO.cansa); this.M.sobe(this.a, this.a.hoje.volta ? 1 : 5); this.a.hoje.volta = 1; this.despacha(); } }
  volta(dt) {
    const g = this.g, J = g.player, { ao, w } = this; ao.update(dt); if (this.fase !== 'volta' || this.fechou) return; this.viagem(dt); if (this.fase !== 'volta') return; const v = J.car, d = hypot(J.pos.x - w.x, J.pos.z - w.z);
    if (v ? d < 15 && v.speed < 1 : d < 5.5 && (ao.d || 0) < 7) { this.M.sobe(this.a, this.guiou > -0.9 ? 3 : 0); this.diz(T.CASA.fim, 4); this.despacha(); }
  }
  // Muda-se de ideias a meio
  muda(prog) { const q = PROG[prog]?.onde(this.g, this.g.player.pos); if (!q) return false; this.solta0(); this.prog = prog; this.P = PROG[prog]; this.q = q; this.fase = 'vai'; this.foi.perto = 0; this.t = 0; this.aponta(); return true; }

  // ---------- Quando se chega ----------
  async faz() {
    const { g, a, q, P, ao, M } = this, n = g.n, F = M.G.jogos, e = ao.e; this.fase = 'la'; ao.maos(false); this.anel.visible = false; n.marca('am:destino'); this.semRota(); this.diz0(''); let ok = false; if (a.g?.sitio === this.prog) this.pts += 0.5;
    if (P === PROG.mesa) ok = await F.faz('encontro', q.c, (S, guia) => this.mesa(S, guia, e, q.c)); else if (P === PROG.danca) {
      ok = await F.faz('encontro', null, (S, guia) => this.ver(S, guia, e, { perguntas: 1, acontece: false, foto: false })); if (ok && !this.fechou && !e.gone) { const r = await aPar(g, e, { x: q.x, z: q.z, y: q.y, genero: 'semba', titulo: `Semba com ${this.nome}`, voltas: 5, nivel: 1 + (a.enc > 2 ? 1 : 0), raio: 0.9 }); if (this.fechou) return; if (r) this.pts += r.saiu ? -0.2 : (r.nota - 0.45) * 1.7; if (!e.gone) { ao.prende(e); ok = await F.faz('encontro', null, (S, guia) => this.ver(S, guia, e, { perguntas: 1, acontece: true, foto: true, seguida: true })); } }
    } else ok = await F.faz('encontro', null, (S, guia) => this.ver(S, guia, e));
    this.solta0(); if (this.fechou) return; if (!ok) { if (e.gone || e.st === 'rag') return this.falha('sumiu'); ao.prende(e); this.fase = 'vai'; this.aponta(); return; } this.conta(); await this.despede();
  }
  solta0() { if (this.q?.c) this.q.c.ocupada = false; }
  // A pessoa volta a ficar ao nosso lado quando a actividade acaba, corra como correr
  devolve(S, e) { S.gente.delete(e); if (e.gone) return; e.ia = null; e.longe = false; e.senta = 0; e.larga(); if (this.ao && !this.ao.fim) this.ao.prende(e); }
  async pergunta(S, e) {
    const a = this.a, [t, R] = this.M.questao(a), v = await S.pergunta(e, t, baralha(R.map((r, i) => ({ t: this.M.G.conv.af(r[0], null), v: i }))), 24); if (v === null || v === undefined) { S.diz(e, 'Ficaste sem palavras? Também é uma resposta.', 3); this.pts -= 0.15; await S.seg(2.2); return; }
    const [, ganho, resp] = R[v]; this.pts += ganho * 0.6; e.gesto(ganho > 0.35 ? POSE.ri : ganho < 0 ? POSE.discute : POSE.conversa, 2.4); if (ganho > 0.7) S.brilha({ x: e.pos.x, y: e.pos.y + (e.senta ? 1.3 : 1.7), z: e.pos.z }, 5, 0.16); S.diz(e, resp, clamp(1.8 + resp.length * 0.055, 2.6, 5)); await S.seg(clamp(1.4 + resp.length * 0.045, 2.2, 4)); e.gesto(e.senta ? POSE.senta : POSE.olha, SEMPRE);
  }
  // Quem passa e mete conversa: aparece ao fundo, chega-se, fala e segue
  async visita(S, L, em) {
    const g = this.g, D = g.peds, y0 = this.q.y; for (const s of baralha([1, -1])) { const p = em(s * 8.5, -0.9), y = g.city.ground(p.x, p.z); if (abs(y - y0) > 0.7 || !vago(g, p.x, p.z, 0.5, y)) continue; const Q = L.map(([look, v], i) => { const z = em(s * (8.5 + i * 0.75), -0.9), b = D.spawn({ pos: { x: z.x, y: g.city.ground(z.x, z.z), z: z.z }, look, set: { variante: v, keep: true, meu: true, intocavel: true, st: 'idle', wt: SEMPRE, idade: /^avo/.test(look) ? 'kota' : 'adulto' } }); S.gente.add(b); return b; }); S.limpa.push(() => { for (const b of Q) b.intocavel = false; }); Q.s = s; const olha = b => atan2(this.q.x - b.x, this.q.z - b.z); await Promise.all(Q.map((b, i) => { const f = em(s * (1.6 + i * 0.66), -0.55 + i * 0.12); return S.leva(b, [f], 1.9, olha(f)); })); return Q; } return null;
  }
  async acontece(S, e, em, guia) {
    const { g, M } = this, n = g.n, chove = g.sky.rain > 0.35, viu = M.viu, cao = g.vida.caes?.list?.some(c => hypot(c.pos?.x - e.pos.x, c.pos?.z - e.pos.z) < 13); let L = T.ACONTECE.filter(x => !!x.chuva === chove && (!x.cao || cao) && !viu.has(x.id)); if (!L.length) { viu.clear(); L = T.ACONTECE.filter(x => !!x.chuva === chove && !x.cao); } const x = pick(L); if (!x) return; viu.add(x.id); const Q = x.vem ? await this.visita(S, x.vem, em) : null; if (x.vem && !Q) return;
    const sai = () => Q?.forEach((b, i) => S.vai(b, [em(Q.s * 9, -1 - i * 0.7)], 1.7, undefined, () => { S.gente.delete(b); b.intocavel = false; S.larga(b); })), af = t => M.G.conv.af(t, x.vem ? Q[0] : e); if (x.toca) { for (let k = 0; k < 2; k++) for (const [f, q] of [[880, 0], [1175, 0.14]]) g.audio.tone(f, f, 0.12, 0.09, 'sine', k * 0.5 + q); guia.segura('telefone'); guia.pose = POSE.le; } else if (Q) { Q.forEach((b, i) => b.gesto(i ? POSE.acena : x.leva ? POSE.mostra : POSE.conversa, SEMPRE, x.leva || null)); } else e.gesto(POSE.aponta, 3);
    const v = await n.conversa(x.quem || M.G.pes.chama(this.a.p, false), [af(x.txt)], baralha(x.R.map((o, j) => ({ t: this.M.G.conv.af(o[0], null), v: j, ok: !o[3] || n.tem(o[3]) }))), { livre: true, seg: 20 }); if (!S.vivo()) return; guia.segura(null); guia.pose = e.senta ? POSE.senta : POSE.olha; if (v === null || v === undefined) { sai(); return; }
    const [, ganho, resp, kz] = x.R[v]; this.pts += ganho * 0.5; if (kz && n.paga(kz, null, true)) { guia.pose = POSE.mostra; g.stats.flores = (g.stats.flores || 0) + 1; } if (x.leva && kz) { Q[0].gesto(POSE.conversa, 3); e.gesto(POSE.mostra, 5, x.leva); } else e.gesto(ganho > 0.3 ? POSE.ri : ganho < 0 ? POSE.discute : POSE.conversa, 3); if (x.id === 'casal' && ganho > 0) { guia.pose = POSE.fotografa; g.audio.ruido?.('o_foto', 0.45); }
    S.diz(e, resp, clamp(1.8 + resp.length * 0.055, 2.8, 5)); await S.seg(clamp(1.4 + resp.length * 0.045, 2.4, 4)); sai(); guia.pose = e.senta ? POSE.senta : POSE.olha; e.gesto(e.senta ? POSE.senta : POSE.olha, SEMPRE);
  }
  // Os dois lado a lado com a vista à frente. Primeiro de costas, a ver o que eles vêem; depois de frente, a ver-lhes a cara
  async ver(S, guia, e, { perguntas = 2, acontece = true, foto = true, seguida = false } = {}) {
    const { g, a, q, M } = this, G = M.G, J = g.player, F = { x: sin(q.yaw), z: cos(q.yaw) }, L = { x: cos(q.yaw), z: -sin(q.yaw) }, em = (u, f) => ({ x: q.x + L.x * u + F.x * f, z: q.z + L.z * u + F.z * f }), s = (e.pos.x - J.pos.x) * L.x + (e.pos.z - J.pos.z) * L.z >= 0 ? 1 : -1, y = q.y; let gira = 0; S.limpa.push(() => this.devolve(S, e)); g.n.ensina('gente:amor');
    const costas = (P, A, dt) => { gira += dt * 0.12; const p = em(sin(gira) * 1.5 - s * 0.5, -3.1), m = em(0, 7); P.set(p.x, y + 1.78, p.z); A.set(m.x, y + 1.02, m.z); return 47; }, frente = k => (P, A, dt) => { gira += dt * 0.1; const p = em(k * (1.35 + sin(gira) * 0.35), 2.15), m = em(0, 0); P.set(p.x, y + 1.5, p.z); A.set(m.x, y + 1.24, m.z); return 41; };
    S.foco(costas, 1.3); S.vai(e, [em(s * 0.36, 0)], 1.7, q.yaw - s * 0.3, () => e.gesto(POSE.olha, SEMPRE)); await S.anda(em(-s * 0.36, 0), q.yaw + s * 0.3, 1.8); await S.ate(() => !e.longe, 8); guia.pose = POSE.olha; if (!seguida) { await S.seg(1); S.diz(e, a.g?.la || T.LA, 4.2); await S.seg(3.6); }
    for (let k = 0; k < perguntas; k++) { S.foco(frente(k % 2 ? -s : s), 1.2); await S.seg(0.8); await this.pergunta(S, e); if (acontece && !k) { S.foco(costas, 1.2); await S.seg(0.6); await this.acontece(S, e, em, guia); } }
    if (foto) await this.retrato(S, guia, e, frente(s), q.yaw);
  }
  async retrato(S, guia, e, foco) { const { g, a, M } = this; S.foco(foco, 0.9); guia.pose = pick([POSE.acena, POSE.guarda, POSE.festeja, POSE.selfie]); e.gesto(pick([POSE.foto, POSE.foto + 2, POSE.ri, POSE.acena]), SEMPRE); await S.seg(1.5); M.G.mom.dispara(`${M.G.conv.nome} e ${a.p.nome} · ${this.P.nome}`, 5); await S.seg(1.6); guia.pose = POSE.olha; }
  // À mesa: sentam-se, brinda-se, come-se, conversa-se, e no fim vem a conta
  async mesa(S, guia, e, c) {
    const { g, M, a, q } = this, G = M.G, C = G.cenas, [A, B] = DOIS, yA = c.yaw + A[2], yB = c.yaw + B[2], em = (u, v) => C.em(c, u, v), O = em(0, 1.3), lA = em(-1.25, 2.35), lB = em(1.25, 2.35), serve = c.o?.find(o => o.oficio === 'mesa')?.e, em2 = (u, f) => C.em(c, u, 2.35 - f); let gira = 0; S.limpa.push(() => this.devolve(S, e)); g.n.ensina('gente:amor');
    S.foco((P, B2, dt) => { gira += dt * 0.08; const w = c.yaw + sin(gira) * 0.62; P.set(O.x + sin(w) * 2.75, c.y + 1.62, O.z + cos(w) * 2.75); B2.set(O.x, c.y + 0.98, O.z); return 45; }, 1.2); S.vai(e, [lB], 1.7, yB); await S.anda(lA, yA, 1.8); guia.senta = CAD; guia.pose = POSE.senta; const la = em(A[0], A[1]); await S.anda(la, yA, 1.5); await S.ate(() => !e.longe, 6); await S.leva(e, [em(B[0] + 0.1, B[1] + 0.2)], 1.3, yB); S.senta(e, em(B[0], B[1]), yB, CAD);
    if (serve) { serve.gesto(POSE.tabuleiro, 5, 'tabuleiro'); S.diz(serve, T.MESA.senta, 3.6); } await S.seg(3); const tampo = (u, w) => ({ ...em(u, w), y: c.y + 0.72 }), mesa = g.n.m.noite.mesa.servida(guia, tampo(-0.21, 1.27), { e, ondeE: tampo(0.21, 1.33), n: 3 }); S.limpa.push(mesa.fora); guia.segura('taca'); guia.pose = POSE.brinde; e.gesto(POSE.brinde, 2.4, 'taca'); await S.seg(0.8); for (let k = 0; k < 2; k++) { g.audio.tone(2350 + k * 330, 2310 + k * 320, 0.34, 0.05, 'sine', k * 0.07); g.audio.tone(4700 + k * 600, 4640, 0.17, 0.018, 'sine', k * 0.07); } S.diz(e, T.MESA.brinde, 2.2); await S.seg(1.5); guia.pose = POSE.bebe; await S.seg(1.3); guia.segura(null); guia.pose = POSE.senta;
    S.diz(e, a.g?.sitio === 'mesa' ? a.g.la : T.LA, 4); await S.seg(3.2); await this.pergunta(S, e); guia.pose = POSE.mesa; e.gesto(POSE.mesa, SEMPRE); mesa.come(); await S.ate(() => mesa.fim, mesa.dura); mesa.larga(); guia.pose = POSE.senta; e.gesto(POSE.senta, SEMPRE); await this.acontece(S, e, em2, guia); await this.pergunta(S, e); await this.retrato2(S, guia, e);
    const kz = 1800 + (a.enc > 3 ? 600 : 0), v = await S.pergunta(serve || e, T.CONTA.txt.replace('{kz}', fmtKz(kz)), T.CONTA.R.map((r, i) => ({ t: this.M.G.conv.af(r[0], null) + (r[3] ? ` · ${fmtKz(round(kz * r[3]))}` : ''), v: i, ok: !r[3] || g.n.tem(kz * r[3]) })), 24), r = T.CONTA.R[v ?? 2]; if (r[3]) g.n.paga(round(kz * r[3]), 'Mesa para dois', true); this.pts += r[1] * 0.5; S.diz(e, r[2], 3.6); await S.seg(2.6); g.vida.come(35);
    mesa.fora(); guia.senta = 0; guia.pose = 0; e.senta = 0; S.vai(e, [lB], 1.6, yB); await S.anda(lA, yA, 1.6); await S.ate(() => !e.longe, 5);
  }
  async retrato2(S, guia, e) { const { M, a } = this; guia.pose = POSE.senta; e.gesto(POSE.ri, 2.6); await S.seg(0.9); M.G.mom.dispara(`${M.G.conv.nome} e ${a.p.nome} · ${this.P.nome}`, 5); await S.seg(1.3); }

  // ---------- Contas feitas ----------
  conta() { const { g, a, M } = this, v = 2.45 + this.pts + clamp(this.guiou + (this.tv > 25 && this.guiou === 0 ? 0.3 : 0), -1.3, 0.3) + (a.hoje.dar ? 0.3 : 0), h = this.h = clamp(round(v), 1, 5); a.enc++; a.ult = M.abs; M.sobe(a, [-6, 2, 8, 14, 20][h - 1]); g.hud.banner('♥'.repeat(h) + '♡'.repeat(5 - h), `${a.p.nome} · ${T.FASES[a.fase]}`); g.stats.encontros = (g.stats.encontros || 0) + 1; g.n.avisa('encontro', a.id, h); g.save(); }
  async despede() {
    const { g, a, M, ao, h } = this, n = g.n, G = M.G; this.fase = 'conversa'; ao.fica(g.player.pos); await n.espera(1.2); let falas = [this.l(T.FIM[h - 1])]; if (h < 2) { if (this.fechou) return; this.diz([falas[0]], 3.4); this.despacha(); return; } if (random() < 0.4) falas.push(this.l(T.CASA.pede));
    for (; ;) {
      if (this.fechou || !ao.e) return; const O = [{ t: 'Levo-te a casa', v: 'casa' }]; if (M.podePedir(a) && !this.foi.pediu) O.push({ t: this.l(T.PEDIDO.diz), v: 'pede' }); const fam = n.m.familia, mao = fam?.a === a && a.fase === 3 && !a.so; if (mao && !this.foi.mao) O.push({ t: fam.s.ped ? 'Como está a nossa lista?' : fam.dizMao(), v: 'mao' }); O.push({ t: 'Vamos dar uma volta', v: 'volta' }, { t: h > 2 ? 'Até à próxima!' : 'Vai com calma', v: 'adeus' }); ao.e.gesto(POSE.conversa, 3);
      const r = await n.conversa(G.pes.chama(a.p, false), falas, O, { corpo: ao.e, seg: 26, livre: true }); if (this.fechou) return; if (r === 'pede') { this.foi.pediu = 1; falas = [this.l(M.pede(a))]; continue; } if (r === 'mao') { this.foi.mao = 1; falas = fam.s.ped ? fam.lista(a) : fam.pedeMao(a); continue; }
      if (r === 'casa') { const s = PLACES[a.mora], w = s && berma(g, s.x, s.z); if (w && hypot(w.x - g.player.pos.x, w.z - g.player.pos.z) > 45) { this.w = w; this.fase = 'volta'; this.sustos = 0; this.guiou = 0; this.foi.perto = 1; ao.segue(); this.diz(T.NAMORO.anda); this.aponta(); return; } this.diz(T.CASA.fim); this.despacha(); return; }
      if (r === 'volta') { this.fase = 'passeio'; this.prog = this.P = null; this.t = 0; ao.segue(); this.aponta(); this.diz(T.NAMORO.anda); return; } this.diz(T.NAMORO.adeus, 3); this.despacha(); return;
    }
  }
  // Cada um segue a sua vida. Acena e vai andando
  despacha() { if (this.fechou) return; const g = this.g, M = this.M, a = this.a, ao = this.ao; this.fecha(); if (!ao) return; ao.tira(e => { if (!e || e.gone) return; a.e = e; e.lider = null; e.st = 'idle'; e.wt = SEMPRE; e.fita = g.player.pos; e.larga(); e.gesto(POSE.acena, 1.8); g.n.daqui(2.1, () => { if (e.gone) return; e.fita = null; e.intocavel = e.meu = false; e.serve = null; M.C.solta(e); }); }); }
  // Correu mal, ou meteu-se outra coisa pelo meio
  falha(porque, q) {
    if (this.fechou) return; const { g, a, M } = this, e = q || this.ao?.e || this.e, perto = e && !e.gone && hypot(e.pos.x - g.focus.x, e.pos.z - g.focus.z) < 25, L = { foi: T.ESPERA.foi, deixou: T.ZANGA.deixou, susto: T.ZANGA.susto, crime: T.ZANGA.crime, sumiu: T.PERDEU, outra: T.DEIXA }[porque] || T.DEIXA, v = { foi: -8, deixou: -8, susto: -10, crime: -12 }[porque] || 0; if (v) { M.sobe(a, v); a.z = M.abs + (porque === 'foi' ? 5 : 10); }
    if (perto) { this.diz(L, 3.6); } else g.n.daqui(2.5, () => M.escreve(a, L)); if (this.e && !this.ao) { const w = this.e; this.fecha(); a.e = w; g.n.daqui(1.5, () => { if (!w.gone) { w.intocavel = w.meu = false; w.serve = null; M.C.solta(w); } }); return; } this.despacha();
  }
  fecha() { this.fechou = true; this.fase = 'fim'; this.solta0(); this.alvo = null; this.aponta(); this.M.acabou(this); }

  update(dt) { this.t += dt; const f = this.fase; if (f === 'busca' || f === 'vai' || f === 'volta' || f === 'passeio') { if (this.g.missions.run && !this.g.n.act) return this.falha('outra'); this[f](dt); } else if (f === 'conversa' && this.ao && !this.ao.fim && !this.g.n.falando) this.ao.update(dt); }
}
