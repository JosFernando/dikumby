// Boleias. Há quem levante a mão na berma; a outros oferece-se lugar, na conversa ou com uma buzinadela. Entram, sentam-se ao nosso
// lado (veiculos/companhia.js), contam a vida, queixam-se da condução e, à chegada, agradecem como podem. Quem gostou deixa o número.
import { Companhia } from '../veiculos/companhia.js';
import { guia } from '../gente/passos.js';
import { POSE } from '../gente/poses.js';
import { tira } from '../gente/falas.js';
import * as B from '../gente/boleias_falas.js';
import { PLACES } from '../city.js';
import { fmtKz } from '../util.js';
const { hypot, abs, max, round, random, atan2 } = Math, rnd = (a, b) => a + random() * (b - a), SEMPRE = 1e9;
// Quem está a trabalhar, a estudar ou com carga à cabeça não anda à boleia; e a certos carros ninguém levanta a mão
const NAO = /^(alun|zunga|mama|corre|bola|praia|peixe|pesca|sobao|robot|medic|enferm|poli|segur|fiscal|transit|kupapata|cobrador|lotad|ardina)/, SERVICO = /^(policia|ambulancia|valores|autocarro|minibus|camiao|taxi|candongo)/;
const saudacao = h => (h > 4.5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18.4 ? 'Boa tarde' : 'Boa noite'), curto = t => { const s = t.replace(/^(à|às|ao|aos|a) /, ''); return s[0].toUpperCase() + s.slice(1); }, metros = d => (d < 950 ? `${max(1, round(d / 10)) * 10} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`);

export default class Boleias {
  constructor(g) {
    this.g = g; const n = g.n; this.C = new Companhia(g); this.c = null; this.at = null; this.esp = 40; this.tb = 0; this.ult = []; this.W = []; this.viu = new WeakMap(); this.meu = null;
    n.dica({ id: 'boleia', grupo: 'Cidade', titulo: 'Dar boleia', txt: 'Quem levanta a mão quer boleia: encosta e carrega em <b>E</b>. Para a oferecer, buzina ao pé de alguém.', toque: 'Quem levanta a mão quer boleia: encosta e toca em Dar boleia.' });
    n.ouve('comeca', () => this.limpa()); n.ouve('entrouCarro', v => { this.meu = v; }); n.ouve('crime', (tipo, o) => { const c = this.c; if (c?.fase === 'viaja' && o?.autor === g.player && o.serio && g.player.car === c.v) c.quer ||= 'gente'; });
    (n.m.gente.extras ||= []).push((e, p) => this.opcao(e, p));
  }
  get G() { return this.g.n.m.gente; }
  limpa() { this.C.limpa(); this.limpaCaminho(); this.marcas(); if (this.c?.obj) this.g.hud.objective(''); this.c = this.at = null; this.esp = rnd(35, 60); }
  marcas() { const n = this.g.n; n.marca('bol:pede'); n.marca('bol:destino'); }
  // Uma frase, já com o sítio, a hora e o género de quem fala
  l(L, p, q) { const t = tira(L).replaceAll('{para}', q?.para || '').replaceAll('{oi}', saudacao(this.g.sky.hour)); return this.G.conv.af(t, { pes: p }); }
  balao(e, L, q, seg = 3.2) { if (e && !e.gone) this.g.vida.fala.diz(e, this.l(L, e.pes || this.G.pes.de(e), q), seg); }

  // ---------- Quem, em que carro e para onde ----------
  pode(v) { const g = this.g, n = g.n, M = g.missions, X = n.m.taxi?.c; return !!v && !v.dead && !M.run && !M.taxi && !g.police.level && !n.act && !n.dentro && !g.cut && !g.dying && !g.rede?.corrida && (!X || X.acabou) && !n.m.amores?.d; }
  // Gente que pode largar o que está a fazer. post: também quem está parado numa roda
  serve(e, roda) { return !e.gone && !e.keep && !e.gr && !e.friend && !e.officer && !e.ia && !e.sala && !e.senta && !e.preso && !e.cesto && !e.crianca && !e.intocavel && !e.favor && !e.cruz && !e.lider && !e.corre && !e.serve && (roda || !e.roda) && (e.st === 'walk' || e.st === 'idle') && !e.b.basin && !NAO.test(e.look) && !(e.pes?.rel < -0.6) && !this.g.peds.list.some(f => f.lider === e); }
  destino(P, de = 300, ate = 1000) {
    const g = this.g, R = g.traffic.roads, L = []; for (const k in B.SITIOS) { const s = PLACES[k]; if (!s || this.ult.includes(k)) continue; const d = hypot(s.x - P.x, s.z - P.z); if (d > de && d < ate) L.push([k, s, d, random()]); } L.sort((a, b) => a[3] - b[3]);
    for (const [k, s, d] of L) { const E = R.nearestEdge(s.x, s.z); if (!E || E.d > 80 || E.e.dead) continue; const [para, porque] = B.SITIOS[k]; return { k, para, porque, nome: curto(para), x: E.x, z: E.z, d }; } return ate < 1500 ? this.destino(P, de, 1700) : null;
  }

  // ---------- Alguém na berma ----------
  // Uma pessoa que vá a pé do lado direito da rua, mais à frente, chega-se ao lancil e levanta a mão
  procura(v) {
    const g = this.g, T = g.traffic, R = T.roads, D = g.peds, E = R.nearestEdge(v.pos.x, v.pos.z); if (!E || E.d > E.e.hw + 1 || E.e.ln > 2) return false; const h = hypot(E.dx, E.dz) || 1, q = v.fwd.x * E.dx + v.fwd.z * E.dz < 0 ? -1 : 1, fx = E.dx / h * q, fz = E.dz / h * q;
    for (const e of D.emRedor(v.pos.x + fx * 50, v.pos.z + fz * 50, 32, this.W)) {
      if (!this.serve(e) || (this.viu.get(e) || 0) > g.time) continue; const K = R.nearestEdge(e.pos.x, e.pos.z); if (!K || K.e.ln > 2) continue; const l = hypot(K.dx, K.dz) || 1, s = K.dx * fx + K.dz * fz < 0 ? -1 : 1, ux = K.dx / l * s, uz = K.dz / l * s; if (ux * fx + uz * fz < 0.8) continue;
      const rx = -uz, rz = ux, hw = K.e.hw, lado = (e.pos.x - K.x) * rx + (e.pos.z - K.z) * rz, a = (K.x - v.pos.x) * fx + (K.z - v.pos.z) * fz; if (lado < hw - 0.2 || lado > hw + 6.5 || a < 24 || a > 78 || [K.e.a, K.e.b].some(i => { const N = g.city.nodes[i]; return hypot(N.x - K.x, N.z - K.z) < N.r + 9; })) continue;
      for (const k of [0, 2.4, -2.4, 4.8]) { const x = K.x + rx * (hw + 0.5) + ux * k, z = K.z + rz * (hw + 0.5) + uz * k; if (!T.clear(x, z, 3.6) || T.encostado(x - ux * 3, z - uz * 3, ux, uz, 6, 1.4) || D.z.obs?.em(x, z, 0.75, []).length || D.ocupado?.(x, z, 0.5)) continue; const o = this.destino(e.pos); if (!o) return false; this.pede(e, o, { x, z, ux, uz }); return true; }
    } return false;
  }
  prende(e) { if (e.roda) this.g.peds.sai(e); e.lider = e.fita = e.cruz = null; e.keep = true; e.face = false; e.larga(); e.st = 'idle'; e.wt = SEMPRE; guia(e); }
  pede(e, q, K) {
    const g = this.g; this.viu.set(e, g.time + 400); this.prende(e); e.posto = atan2(-K.ux, -K.uz); const c = this.c = { fase: 'berma', e, q, K, p: this.G.pes.de(e), t: 0, par: 0, cheg: false }; e.vai = [{ x: K.x, z: K.z, r: 0.28, v: 2.1 }]; e.chegou = () => { c.cheg = true; e.gesto(POSE.boleia, SEMPRE); };
    g.n.marca('bol:pede', { get x() { return e.pos.x; }, get z() { return e.pos.z; }, simb: 'pessoa', letra: '?', cor: '#e8a33a', nome: `Boleia · ${q.nome}`, longe: 130 }); if (!g.stats.boleias) g.n.ensina('boleia');
  }
  // Alguém que temos no telemóvel pediu boleia: espera na berma K, longe daqui, e só aparece quando se chega perto. vai: ainda se vai a caminho
  chamada(p, K, q) {
    const g = this.g, n = g.n, P = g.focus; this.limpaCaminho(); const c = this.c = { fase: 'longe', e: null, p, K, q, t: 0, obj: true, lim: 150 + hypot(P.x - K.x, P.z - K.z) / 5 }; this.at = null; g.setRoute(K.x, K.z, true); n.marca('bol:pede', { x: K.x, z: K.z, simb: 'pessoa', letra: '?', cor: '#e8a33a', nome: `${p.nome} espera aqui` }); g.hud.objective(`Vai buscar ${this.G.pes.chama(p)}`, 'Boleia'); return c;
  }
  limpaCaminho() { const c = this.c, u = this.g.goalM; if (c?.fase === 'longe' && u && u[0] === c.K.x && u[1] === c.K.z) this.g.setRoute(); }
  desiste(c, L) { const g = this.g, e = c.e; this.limpaCaminho(); this.c = null; this.marcas(); if (!g.missions.run) g.hud.objective(''); this.esp = rnd(40, 80); if (L) g.n.m.amores?.recado(c.p, L); if (e && !e.gone) { e.intocavel = e.meu = false; this.C.solta(e); } }
  longe(c, dt) {
    const g = this.g, J = g.player, v = J.car, { K, p } = c, d = hypot(J.pos.x - K.x, J.pos.z - K.z); if (g.missions.run) return this.desiste(c); if (c.e && (c.e.gone || c.e.st === 'rag')) { c.e = null; return this.desiste(c, B.DEMORA); } if (c.t > c.lim + (d < 60 ? 40 : 0)) return this.desiste(c, B.DESISTE);
    if (!c.e) { if (d < 95 && (d > 30 || !g.traffic.visible(K.x, K.y + 1, K.z) || (c.per = (c.per || 0) + dt) > 1.2 /* chegou-se de repente: mais vale aparecer à vista do que nunca */)) { const e = c.e = g.peds.spawn({ pos: { x: K.x, y: K.y, z: K.z }, look: p.look, set: { variante: p.v, escala: p.escala, idade: p.idade, st: 'idle', wt: SEMPRE, yaw: K.yaw, keep: true, meu: true, intocavel: true } }); this.G.pes.liga(e, p); e.gesto(POSE.telefona, SEMPRE, 'telefone'); } return; }
    const e = c.e, junto = v ? d < 11 && v.speed < 1.2 : false; if (d < 26) { e.fita = J.pos; if (!c.viu) { c.viu = 1; e.larga(); e.gesto(POSE.acena, 1.9); } } if (!junto) { c.par = 0; return; } c.par = (c.par || 0) + dt; if (c.par < 0.35 || !this.C.livre(v) || !g.n.livre({ carro: true })) return; e.fita = null; this.c = null; this.limpaCaminho(); this.embarca(e, v, c.q, { max: 26, longe: 40 });
  }
  // Volta à vida dela
  larga(c, L) { if (this.c === c) this.c = null; this.marcas(); if (L) this.balao(c.e, L, c.q); if (c.e && !c.e.gone) this.C.solta(c.e); this.esp = rnd(50, 95); }
  berma(c, dt) {
    const g = this.g, J = g.player, v = J.car, { e, K, q } = c; if (e.gone || e.st !== 'idle') { this.c = null; this.marcas(); this.esp = rnd(30, 60); return; } if (!v || !this.pode(v) || !this.C.livre(v)) { c.sem = (c.sem || 0) + dt; if (c.sem > 5) this.larga(c); return; } c.sem = 0;
    const dx = K.x - v.pos.x, dz = K.z - v.pos.z, d = hypot(dx, dz), a = dx * K.ux + dz * K.uz, sp = v.speed, junto = d < 9.5 && sp < 1; if (c.cheg) { e.olhar = junto ? v.pos : null; if (junto && e.pq === POSE.boleia) e.larga(); else if (!junto && !e.pq && c.t > 1) e.gesto(POSE.boleia, SEMPRE); }
    if (!c.gritou && d < 38 && a > 0) { c.gritou = true; this.balao(e, B.PEDE, q); g.audio.voz?.('esforco', e.pos.x, e.pos.y + 1.6, e.pos.z, e.mulher ? 1.2 : 0.9); }
    if ((a < -11 && sp > 2) || d > 105 || c.t > 70) { this.larga(c, d < 45 && B.PASSOU); return; } if (!junto) { c.par = 0; return; } c.par += dt; if (c.par > 0.3 && !c.disse) { c.disse = true; const h = g.sky.hour; this.balao(e, g.sky.rain > 0.35 ? B.JUNTO_CHUVA : h > 21 || h < 5 ? B.JUNTO_NOITE : B.JUNTO, q, 4.2); e.gesto(POSE.conversa, 3); }
    if (g.n.accao('boleia', `Dar boleia · ${q.nome}, ${metros(q.d)}`, { d: 2 })) this.embarca(e, v, q);
  }

  // ---------- Oferecer ----------
  // O carro em que se andava por último, se ainda estiver perto
  perto(P, r = 26) { const v = this.meu; return v && !v.removed && !v.driver && !this.c && hypot(v.pos.x - P.x, v.pos.z - P.z) < r && !SERVICO.test(v.kind) && this.C.livre(v) ? v : null; }
  opcao(e, p) { const v = this.pode(this.meu) && this.perto(e.pos); return v && !NAO.test(e.look) && !e.intocavel && !e.officer && !e.crianca ? { t: 'Queres boleia?', v: S => this.oferece(S, v) } : null; }
  // Aceita ou não: conta o feitio, o que já se passou entre os dois, a chuva e a hora
  aceita(e, p) { const g = this.g, h = g.sky.hour; if ((p.semBol || 0) > g.time) return false; const x = 0.4 + this.G.pes.disposto(p) * 0.35 + max(0, p.rel) * 0.14 + (g.sky.rain > 0.3 ? 0.3 : 0) + (h > 21 || h < 5 ? 0.1 : 0); if (random() < x) return true; p.semBol = g.time + 240; return false; }
  oferece(S, v) {
    const { e, p } = S; if (e.serve || e.preso || e.senta || e.cesto || p.fixo || (p.oficio && !['modelo', 'esplanada', 'corredor'].includes(p.oficio))) { S.txt = this.l(B.TRABALHO, p); return; } const q = this.destino(e.pos); if (!q || !this.aceita(e, p)) { S.txt = this.l(B.NAO, p); return; }
    S.txt = this.l(B.SIM, p, q); S.ops = [{ t: `Anda daí, são ${metros(q.d)}`, v: S => { S.txt = this.l(B.BORA, p, q); S.fim = true; S.depois = async () => { if (!v.removed && !v.driver) this.embarca(e, v, q, { max: 26, longe: 36 }); }; } }, { t: 'Fica para a próxima', v: 'raiz' }];
  }
  // Parado ao pé de alguém, uma buzinadela: a pessoa olha, e pode-se oferecer lugar
  buzina(v, dt) {
    const g = this.g, A = this.at; if (A) { const e = A.e; A.t -= dt; if (A.t < 0 || e.gone || e.st !== 'idle' || v.speed > 1.5 || !this.pode(v)) { this.at = null; if (!e.gone) { e.fita = null; e.wt = 0.4; } return; } if (g.n.accao('boleia:of', 'Oferecer boleia', { d: 2.2 })) { this.at = null; e.fita = null; const p = A.p, q = this.destino(e.pos); if (q && this.aceita(e, p)) { this.balao(e, B.SIM_JA, q); this.embarca(e, v, q); } else { this.balao(e, B.NAO, q); e.wt = 2.6; } } return; }
    if (!g.input.horn || v.speed > 1.2 || g.time < this.tb || !this.pode(v)) return; this.tb = g.time + 2.5; if (!this.C.livre(v)) return; let b = null, m = 9.5; for (const e of g.peds.emRedor(v.pos.x, v.pos.z, 9.5, this.W)) { const d = hypot(e.pos.x - v.pos.x, e.pos.z - v.pos.z); if (d < m && this.serve(e, true)) { m = d; b = e; } } if (!b) return;
    if (b.roda) g.peds.sai(b); b.st = 'idle'; b.t = 0; b.wt = 8; b.fita = v.pos; this.at = { e: b, p: this.G.pes.de(b), t: 7 }; g.n.daqui(0.35, () => this.balao(b, B.BUZINA, null, 2));
  }

  // ---------- Entrar ----------
  embarca(e, v, q, o = {}) {
    const g = this.g, p = this.G.pes.de(e), ant = this.c; this.marcas(); const c = this.c = { fase: 'entra', e, v, q, p, t: 0 }; c.k = this.C.vem(e, v, (k, porque) => { if (this.c !== c) return; if (k) this.parte(c, k); else { this.c = null; this.marcas(); this.esp = rnd(40, 80); if (porque === 'longe') this.balao(e, B.DEMORA, q); if (e && !e.gone && e.st === 'idle') this.C.solta(e); } }, { ...o, saiu: (x, porque) => this.saiu(c, x, porque) });
    if (!c.k) { this.c = ant; this.larga(c); } else { e.gesto(POSE.nada, 0.1); this.ult.push(q.k); if (this.ult.length > 6) this.ult.shift(); }
  }
  entra() {}
  parte(c, k) {
    const g = this.g, n = g.n, { p, q, v } = c, H = v.asp, L = p.levei ? B.OUTRA_VEZ : B.SOBE; c.fase = 'viaja'; c.t = 0; c.fila = [this.l(L, p, q)]; p.sabe = true; p.levei = (p.levei || 0) + 1; const K = H?.aberta ? B.CARRO.aberto : v.S.velho && random() < 0.7 ? B.CARRO.velho : /^(sport|super|cupe|musculo|roadster|brisa)/.test(v.kind) ? B.CARRO.bala : v.health < 55 ? B.CARRO.amolgado : null; if (K) c.fila.push(this.l(K, p, q)); c.fila.push(q.porque);
    Object.assign(c, { tf: 0.5, cal: 0, prox: rnd(7, 12), vida: v.health, sp: v.speed, susto: 0, nota: 0, rap: 0, par: 0, tp: 0, tr: 0, d0: hypot(v.pos.x - q.x, v.pos.z - q.z), dm: 1e9, foi: {}, temas: 0 }); g.setRoute(q.x, q.z, true); n.marca('bol:destino', { x: q.x, z: q.z, simb: 'alvo', letra: '•', cor: '#e8a33a', nome: `${p.nome} fica aqui` }); c.obj = true; g.hud.objective(`Leva ${this.G.pes.chama(p)} ${q.para}`, 'Boleia');
  }

  // ---------- Pelo caminho ----------
  diz(c, L, ja) { const t = this.l(L, c.p, c.q); if (ja) { c.fila.length = 0; c.tf = 0; c.fila.push(t); } else c.fila.push(t); c.cal = 0; }
  fala(c, dt) {
    const g = this.g; c.tf -= dt; if (c.tf > 0 || !c.fila.length || g.n.falando || g.cut) { if (c.tf <= 0) c.cal += dt; return; } const t = this.G.conv.af(c.fila.shift(), { pes: c.p }); if (g.player.car === c.v) { g.hud.diz(this.G.pes.chama(c.p, false), t); c.tf = g.hud.leg.dura(t) + 0.4; } else c.tf = 1;
  }
  viaja(c, dt) {
    const g = this.g, J = g.player, { v, k, p, q } = c, T = g.time, dentro = J.car === v, d = hypot(v.pos.x - q.x, v.pos.z - q.z), sp = v.speed, F = c.foi, uma = (id, L) => { if (!F[id]) { F[id] = 1; this.diz(c, L); return true; } return false; };
    this.fala(c, dt); /* olha para quem conduz enquanto fala */ k.olha = c.tf > 0.6 && dentro ? (k.tras ? (k.s < 0 ? 0.45 : 0.1) : 0.72) : null;
    if (dentro) {
      const bate = max((c.vida - v.health) / 5, abs(sp - c.sp) / 4.2); if (bate > 1 && T > c.tp) { c.tp = T + 5; c.susto += bate > 2.4 ? 2 : 1; c.nota -= 0.5; if (c.susto > 3) c.quer ||= 'chega'; else this.diz(c, B.REAGE.pancada, true); } c.vida = v.health; c.sp = sp;
      c.rap = sp > 24 ? c.rap + dt : max(0, c.rap - dt); if (c.rap > 2.2 && T > c.tr) { c.tr = T + 16; const medo = p.idade === 'kota' || /timido|desconfiado|sabio|resmungao/.test(p.feitio); c.nota += medo ? -0.4 : 0.3; this.diz(c, medo ? B.REAGE.medo : B.REAGE.gosta, true); } if ((v.airT || 0) > 0.75 && T > c.tp) { c.tp = T + 6; this.diz(c, B.REAGE.voa, true); }
      if (g.police.level) c.quer ||= 'policia'; if (g.missions.run) c.quer ||= 'missao'; if (g.sky.rain > 0.4 && c.d0 > 0 && !F.chuva && c.t > 6) uma('chuva', B.REAGE.chuva);
      c.par = sp < 0.7 && d > 34 ? c.par + dt : 0; if (c.par > 30) uma('parado', B.REAGE.parado); if (c.par > 75) c.quer ||= 'cansa'; if (d < c.dm) c.dm = d; if (d > c.dm + 240) uma('volta', B.REAGE.volta); if (d > c.dm + 650) c.quer ||= 'longe';
      if (d < 130 && c.d0 > 200) uma('perto', B.REAGE.perto); if (d < 34 && uma('aqui', B.REAGE.aqui)) c.tf = 0; if (F.aqui && d > 62 && uma('passou', B.REAGE.passou)) c.tf = 0;
      /* sem assunto: uma história, uma novidade do bairro, o trabalho */ if (c.cal > c.prox && d > 120 && c.temas < 5) { c.prox = rnd(9, 17); c.cal = 0; const S = c.temas++ % 2 ? null : tira(B.CONTA); if (S) c.fila.push(...S); else c.fila.push(this.G.conv.novidade({ pes: p }, p)); }
    }
    if (d < 27 && sp < 0.9) { this.chega(c); return; } if (!c.quer) return; if (c.quer === 'missao' && !dentro) { this.chega(c, true); return; } if (!c.avisou) { c.avisou = T; this.diz(c, B.REAGE[c.quer], true); this.fala(c, dt); } if (sp < 1.6 && T > c.avisou + 0.8) this.chega(c, true);
  }

  // ---------- Chegar ----------
  // cedo: saiu antes do sítio, por vontade própria
  chega(c, cedo) {
    const g = this.g, n = g.n, { p, k, q, v } = c, P = this.G.pes, bem = !cedo && c.susto < 3 && c.nota > -0.9, d = c.d0; let kz = 0, L = B.FIM.mal; if (bem) { const x = random(), M = n.m.lojas; if (c.t < d / 11 && d > 260) { L = B.FIM.rapido; kz = 1.25; } else if (x < 0.55) { L = B.FIM.paga; kz = 1; } else if (x < 0.75 && M?.mochila && (M.mochila.fruta || 0) + (M.mochila.ginguba || 0) < 6) { L = B.FIM.come; const t = random() < 0.5 ? 'fruta' : 'ginguba'; M.mochila[t] = (M.mochila[t] || 0) + 1; } else L = B.FIM.nada; kz = kz && n.ganho(round((150 + d * 0.45) * kz * (this.g.comum?.regra('viagens') || 1) / 50) * 50); }
    if (!cedo) { c.fila.length = 0; c.tf = 0; c.fila.push(this.l(L, p, q)); this.fala(c, 0); } if (kz) { n.recebe(kz, null, true); g.hud.toast(`Boleia · +${fmtKz(kz)}`, 'bom'); } P.muda({ pes: p }, bem ? 0.9 : cedo && /missao|cansa/.test(c.quer) ? 0 : -0.35, bem ? 'boleia' : 'susto'); if (bem) { g.stats.boleias = (g.stats.boleias || 0) + 1; n.avisa('boleia', p, kz); n.m.amores?.boleia(p); }
    p.passou = g.time + 150; this.fecha(c); this.C.desce(k, { fim: e => { if (!e || e.gone) return; e.fita = g.player.pos; if (bem) e.gesto(POSE.acena, 1.7); n.daqui(bem ? 2 : 0.4, () => { e.fita = null; this.C.solta(e); }); } }); if (v.speed < 2) g.save?.();
  }
  fecha(c) { const g = this.g; if (this.c === c) this.c = null; this.marcas(); if (c.obj) g.hud.objective(''); const u = g.goalM; if (u && u[0] === c.q.x && u[1] === c.q.z) g.setRoute(); this.esp = rnd(75, 150); }
  // Saiu sem chegar: o carro ardeu, virou-se, ou ficou-se ali à espera
  saiu(c, e, porque) { this.fecha(c); if (porque === 'esquecido' && e && !e.gone) { this.balao(e, B.DEMORA, c.q); this.g.n.daqui(1, () => this.C.solta(e)); } }

  update(dt) {
    const g = this.g, v = g.player.car, c = this.c; this.C.passo(dt); if (c) { c.t += dt; this[c.fase](c, dt); return; } if (!v || v.leva || v.remoto) { this.at = null; return; } this.buzina(v, dt); if (this.at) return;
    this.esp -= dt; if (this.esp > 0) return; this.esp = 1.4; const h = g.sky.hour, s = v.speed; if (h < 5.4 || h > 23.6 || s < 3 || s > 21 || SERVICO.test(v.kind) || !this.pode(v) || !this.C.livre(v)) return; this.procura(v);
  }
}
