// A rua responde ao jogador: os carros param por quem está no meio da estrada, quem é assaltado grita «gatuno!» e a
// vizinhança corre atrás, e depois de uma pancada o condutor sai do carro para discutir.
import { tiraDe } from '../carros/sentado.js';
import { anima, apeia, comCondutor } from '../carros/embarque.js';
import { POSE } from '../gente/poses.js';
import { guia, porta, entra } from '../gente/passos.js';
import { Assalto, Carteira } from '../gente/assalto.js';
import { G } from '../physics.js';
import { clamp, fmtKz } from '../util.js';
const { hypot, abs, max, min, round, atan2 } = Math, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0], cem = v => max(100, round(v / 100) * 100), VIA = 2.3; // meia largura que os carros guardam a quem anda na estrada
const F = {
  via: ['Sai da estrada!', 'Isto é via, não é passeio!', 'Queres morrer?!', 'A estrada não é sala!', 'Passa lá, que eu tenho pressa!', 'Viste o trânsito que fizeste?', 'Deixa passar, faz favor!', 'O passeio é ali ao lado!'],
  pede: ['Passa o kumbu!', 'O kumbu, depressa!', 'Sem barulho. Passa o kumbu!'],
  da: ['Toma, toma! Não me faças mal!', 'É tudo o que tenho…', 'Leva, leva!'],
  nega: ['Nem penses!', 'Trabalhei para isto! Não levas nada!', 'Comigo não!'],
  gatuno: ['GATUNO! AGARRA GATUNO!', 'Gatuno! Gatuno!', 'Socorro! É gatuno!', 'Agarra! Agarra gatuno!'],
  corre: ['Pára aí!', 'Agarra gatuno!', 'Não vais fugir!', 'Cerca, cerca!', 'Fecha a rua!', 'Devolve isso!'],
  outros: ['Foi por ali!', 'Que vergonha!', 'Chamem a polícia!', 'Já não se pode andar na rua!'],
  devolve: ['Assim. E que não se repita!', 'Para a próxima não é só susto.', 'Trabalhar cansa menos que correr!'],
  carro: ['O meu carro! Gatuno!', 'Gatuno! Devolve o meu carro!', 'Agarra! É o meu carro!'],
  sai: ['Epá! Estás a ver isto?!', 'O meu carro, pá!', 'Quem te deu a carta?!', 'Olha-me só para esta chapa!', 'Vinhas a olhar para onde?!'],
  toque: ['Então? Olha este risco!', 'Só me faltava esta! Como resolvemos?'], chapa: ['Isto não é um toque! Quem paga a chapa?', 'O carro nem está pago! E agora?'],
  perdoa: ['Está bem. Ninguém se magoou.', 'Pronto, acontece. Vai com calma.', 'Deixa lá, é só chapa.'], naoperdoa: ['Desculpa não endireita chapa!', 'Desculpa não paga o bate-chapas!'],
  pago: ['Assim, sim. Fica resolvido.', 'Com isto já se arranja.', 'Gente séria resolve assim.'],
  cede: ['Minha? … Pronto, travei tarde.', 'Também não vi bem. Siga.'], briga: ['Minha?! Estás a brincar!', 'Ai é? Diz-me isso ao pé!'], policia: ['Ai é? Fala com a polícia!', 'Vou já ligar. Tens os papéis em dia?'],
  foge: ['Volta aqui! Vi a matrícula!', 'Foge, foge! Luanda é pequena!', 'Isso, foge! Ainda te encontro!'], volta: ['Vou-me embora, que há trânsito.', 'Vamos lá, que já é tarde.'],
  meu: ['Desculpa! Os travões falharam.', 'A culpa foi minha. Distraí-me.'], obrigado: ['Assim é que é. Obrigado!', 'És boa pessoa. Boa viagem!'],
  susto: ['Estás bem?! Não te vi!', 'Magoei-te? Eu travei, juro!'], alivio: ['Ainda bem! Que susto.', 'Graças a Deus. Anda pelo passeio.'], hospital: ['Toma, para a clínica. Desculpa!', 'Tens razão. Leva isto.'], nega2: ['Tu é que estavas no meio da estrada!', 'Pagar? Atiraste-te para a frente!'],
  dois: ['A prioridade era minha!', 'Tu é que vinhas a voar!', 'Onde é que compraste a carta?', 'E agora, quem paga?', 'Olha o que fizeste!', 'Eu fiz pisca!', 'Fizeste pisca onde?', 'O meu cunhado é bate-chapas…'], fim2: ['Deixa lá isso. Siga.', 'Vamos embora, que já há plateia.'],
};

export default class Rua {
  constructor(g) {
    const n = g.n; this.g = g; this.F = F; this.tv = this.tf = 0; this.C = this.maka = this.par = null; this.makaT = this.parT = 0;
    n.dica({ id: 'gatuno', grupo: 'Rua', titulo: 'Gatuno!', txt: 'Quem é assaltado grita e a rua corre atrás de ti. Foge ou <b>devolve</b>.' });
    n.dica({ id: 'maka', grupo: 'Rua', titulo: 'Bateste?', txt: 'Pára e fala. Uma desculpa ou uns kwanzas resolvem.' });
    n.dica({ id: 'viaPe', grupo: 'Rua', titulo: 'No meio da estrada', txt: 'Os carros param por ti, mas precisam de espaço.' });
    n.ouve('toque', (v, o, dv) => this.toque(v, o, dv)); n.ouve('atropelado', v => this.atropelo(v)); n.ouve('roubouCarro', (v, e) => this.levaCarro(v, e));
  }
  carrega() { this.C = null; const M = this.maka, P = this.par; this.maka = this.par = null; if (M) this.arruma(M); if (P) { this.arruma({ o: P.a, D: P.A, e: P.ea }); this.arruma({ o: P.b, D: P.B, e: P.eb }); } }
  diz(e, L, seg = 2.4, alt = 1.95) { return this.g.vida.fala.diz(e, typeof L === 'string' ? L : pick(L), seg, alt); }
  dist(e) { const p = this.g.player, P = (p.car || p).pos; return hypot(e.pos.x - P.x, e.pos.z - P.z); }
  update(dt) {
    const g = this.g; if ((this.tv -= dt) < 0) { this.tv = 0.12; this.naVia(); } this.apitam(dt); if (this.C) this.corrida(dt, this.C); if (this.maka) this.discute(dt, this.maka); if (this.par) this.discutem(dt, this.par); this.mira();
  }

  // ---------- No meio da estrada ----------
  // js/traffic.js lê player.via: quanto espaço os carros têm de deixar a quem anda no alcatrão
  naVia() { const g = this.g, p = g.player; p.via = 0; if (p.car || g.n.dentro || g.cut) return; const E = g.traffic.roads.nearestEdge(p.pos.x, p.pos.z); if (E && E.d < E.e.hw - 0.3 && abs(E.y - p.pos.y) < 2.2) p.via = VIA; }
  apitam(dt) {
    const g = this.g, p = g.player; if ((this.tf -= dt) > 0) return; this.tf = 0.4; if (!p.via) return; let b = null, m = 18; for (const v of g.vehicles) { const a = v.ai; if (!a || v.driver !== a || a.mode !== 'traffic' || a.quem !== p || v.speed > 1.2 || !(a.wait > 1.4)) continue; const d = this.dist(v); if (d < m) { m = d; b = v; } } if (!b) return;
    this.tf = g.tel?.calado ? rnd(9, 15) : rnd(2.4, 4.6); this.diz({ pos: b.pos }, F.via, 2.4, b.S.H + 0.45); g.aiHorn = rnd(0.2, 0.5); g.n.ensina('viaPe');
  }

  // ---------- Assaltar ----------
  // Parado em frente a alguém, de guarda feita ou a apontar: assaltar. Atrás de quem vai distraído: a mão no bolso.
  // Os dois corpos mexem-se em js/gente/assalto.js. A tecla é a mesma de entrar na corrida ou dançar na roda, e essas ganham: ninguém rouba sem querer
  mira() {
    const g = this.g, n = g.n, C = n.m.combate, p = g.player, duro = g.input.aim || C?.guardaOn; if (!C || g.dying || n.act || this.C || !n.livre() || (!duro && g.missions.run)) { this.aQ = null; return; } const e = this.alvo(duro ? 2.4 : 1.9); if (!e) { this.aQ = null; return; }
    const x = p.pos.x - e.pos.x, z = p.pos.z - e.pos.z, costas = !duro && (x * Math.sin(e.yaw) + z * Math.cos(e.yaw)) / (hypot(x, z) || 1) < -0.35; if (e !== this.aQ || costas !== this.cQ || (!duro && p.speed > (costas ? 4.2 : 0.8))) { this.aQ = e; this.cQ = costas; this.tQ = g.time; } if (!duro && g.time - this.tQ < (costas ? 0.25 : 0.55)) return;
    if (costas) { if (n.accao('carteira', 'Meter a mão no bolso', { tecla: 'G', d: 9 })) this.carteira(e); } else if (n.accao('assalta', 'Assaltar', { tecla: 'G', d: duro ? 0.2 : 9 })) this.assalta(e).catch(q => n.erro('rua', q));
  }
  // Nem quem está sentado, nem à porta de igrejas, escolas e hospitais
  alveja(e) { return this.pode(e) && !e.senta && !/^(medic|enferm)/.test(e.look) && !this.g.city.sagrado(e.pos.x, e.pos.z); }
  pode(e) { const C = this.g.n.m.combate; return !e.assaltado && !e.gone && !e.ia && !e.keep && !e.officer && !e.sala && !e.gr && !e.friend && (e.st === 'walk' || e.st === 'idle') && !!C?.podeFerir(e) && !e.lu?.hostil; }
  alvo(r = 2.2) { const g = this.g, p = g.player, y = p.cam.trava || g.input.aim ? p.cam.yaw : p.yaw, sx = Math.sin(y), sz = Math.cos(y); let b = null, m = r; for (const e of g.peds.emRedor(p.pos.x, p.pos.z, r, [])) { const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, d = hypot(x, z) || 1; if (d < m && (x * sx + z * sz) / d > 0.35 && this.alveja(e)) { m = d; b = e; } } return b; }
  traz(e) { const [a, b] = { formal: [900, 4200], venda: [300, 1500], mama: [300, 1300], jovem: [200, 1100], kota: [200, 1200], desporto: [100, 500] }[e.tipo] || [150, 1300]; return cem(rnd(a, b)); }
  // O que esta pessoa tem no bolso: decide-se uma vez, e é o que se vê por cima dela (js/mod/nivel.js) e o que sai num assalto
  kz(e) { return e.kz ??= this.traz(e); }
  assalta(e) { const g = this.g, p = g.player; if (!g.n.m.combate || !this.pode(e) || e.senta || p.emb || p.car || p.swim || p.st !== 'foot') return Promise.resolve(); e.assaltado = true; g.stats.assaltos = (g.stats.assaltos || 0) + 1; return new Promise(r => { p.emb = new Assalto(p, e, this, r); }); }
  carteira(e) { const p = this.g.player; if (!this.pode(e) || p.emb || p.car || p.st !== 'foot') return; p.emb = new Carteira(p, e, this); }
  // Grito de alarme: quem está por perto e tem pernas corre atrás; os outros apontam; alguém liga para a polícia
  gatuno(v, kz = 0, quantos = 6, L = F.gatuno, crime = { grau: 0.7, serio: true, porque: 'Assaltaste alguém na rua' }) {
    const g = this.g, n = g.n, C = n.m.combate, X = v.pos.x, Z = v.pos.z, Q = []; if (!C) return; n.ensina('gatuno'); const c = this.C ||= { E: new Set(), kz: 0, t: 0, ft: 1.5 }; c.kz += kz; c.t = 0; const grita = () => { if (!v.gone && v.st !== 'rag') { this.diz(v, L, 2.8); g.audio.voz?.('esforco', v.pos.x, v.pos.y + 1.6, v.pos.z, v.mulher ? 1.3 : 0.4); } }; n.daqui(0.3, grita); n.daqui(3, grita);
    for (const e of g.peds.emRedor(X, Z, 36, [])) if (e !== v && this.pode(e)) Q.push(e); Q.sort((a, b) => hypot(a.pos.x - X, a.pos.z - Z) - hypot(b.pos.x - X, b.pos.z - Z)); let k = 0, q = 0;
    for (const e of Q) { const lu = C.ficha(e); if (k < quantos && !lu.venda && !e.senta && lu.coragem > 0.28 && !(e.cesto && !e.semCesto)) { const i = k++; n.daqui(0.5 + i * 0.3 + rnd(0, 0.3), () => { if (this.C === c && !c.paz && this.pode(e) && C.hostil(e, { estilo: 'rua', grupo: 'gatuno', forca: 0.7, coragem: 0.95, fala: i < 3 ? pick(F.corre) : '' })) c.E.add(e); }); } else if (q < 3) { q++; n.daqui(0.8 + q * 0.7, () => { if (this.pode(e) && g.peds.atende(e, X, Z, 5, POSE.aponta)) this.diz(e, F.outros, 2.4); }); } }
    const visto = L !== F.carro && C.testemunha(v.pos, v); if (visto) n.daqui(visto === 'policia' ? 0.6 : rnd(4, 6.5), () => { if (this.C === c && !c.paz) n.avisa('crime', 'assalto', { x: X, z: Z, autor: g.player, ...crime }); }); return k;
  }
  corrida(dt, c) {
    const g = this.g, n = g.n, p = g.player; c.t += dt; if (g.dying) { if (c.kz) p.money = max(0, p.money - c.kz); this.C = null; return; } let m = 1e9; for (const e of c.E) { if (e.gone || !e.lu?.hostil) { c.E.delete(e); continue; } m = min(m, this.dist(e)); }
    if (c.t > 7 && !c.E.size) { this.C = null; if (c.kz) g.hud.toast(`Ninguém te apanhou. Levaste ${fmtKz(c.kz)}`, 'alerta'); return; } if ((c.ft -= dt) < 0 && c.E.size) { c.ft = rnd(1.3, 2.6); this.diz(pick([...c.E]), F.corre, 1.8); }
    if (c.kz && m < 3.4 && !p.car && p.st === 'foot' && !n.falando && n.accao('devolve', 'Devolver o dinheiro', { d: 0.1 })) this.devolve(c);
  }
  devolve(c) { const g = this.g, C = g.n.m.combate, L = [...c.E], k = min(c.kz, max(0, Math.floor(g.player.money))); if (k) g.n.paga(k, 'Devolvido'); g.n.avisa('devolveu', k); c.paz = true; this.C = null; for (const e of L) C.calma(e); if (L[0]) this.diz(L[0], F.devolve, 3); g.stats.devolveu = (g.stats.devolveu || 0) + 1; }
  // Tirar um carro a quem o conduz: o dono levanta-se e chama a rua toda
  levaCarro(v, e) { const g = this.g; if (!e || v.S.police || g.missions.run) return; g.n.daqui(1.6, () => { if (e.gone) return; const sai = () => { if (e.gone) return; if (e.st === 'rag' || e.st === 'ergue') { g.n.daqui(0.6, sai); return; } if (this.dist(e) < 60) this.gatuno(e, 0, 4, F.carro); }; sai(); }); }

  // ---------- Depois da pancada ----------
  serve(o) { const g = this.g, D = o?.ai; return g.state === 'play' && !!D && o.driver === D && D.mode === 'traffic' && !o.boat && !o.dead && !o.S.police && !o.S.emerg && !o.keep && !o.remoto && !D.serv && !g.dying && !g.cut && !g.missions.run && !g.rede?.corrida; }
  pode2(o) { const g = this.g, n = g.n; return !this.maka && g.time > this.makaT && !g.police.level && !n.act && !n.dentro && !n.falando && !n.m.lei?.op && this.serve(o); }
  toque(v, o, dv) {
    const g = this.g; if (v.driver === 'player') { if (dv > 1.4 && this.pode2(o) && Math.random() < (dv > 2.4 ? 1 : 0.5)) { const x = o.pos.x - v.pos.x, z = o.pos.z - v.pos.z, l = hypot(x, z) || 1, eu = (v.vel.x * x + v.vel.z * z) / l, ele = -(o.vel.x * x + o.vel.z * z) / l; this.comeca(o, { dv, meu: ele > max(1.5, eu * 1.5) }); } return; }
    if (this.par || g.time < this.parT || dv < 1.6 || this.dist(o) > 60 || !this.serve(v) || !this.serve(o) || this.maka?.o === v || this.maka?.o === o) return; this.parT = g.time + 40; for (const q of [v, o]) this.segura(q); this.par = { a: v, b: o, A: v.ai, B: o.ai, t: 0, fase: 'espera', ft: 0 };
  }
  atropelo(v) { if (v.speed > 3 && this.pode2(v)) this.comeca(v, { dv: v.speed * 0.4, ferido: true }); }
  segura(o) { const D = o.ai; D.stop = 0; D.larga?.(); D.gates = []; D.mode = 'park'; o.hazard = true; o.keep = true; }
  comeca(o, q) { this.segura(o); this.maka = { o, D: o.ai, t: 0, fase: 'espera', ft: 0.2, ...q }; }
  lado(v, s) { const g = this.g, w = porta(v, s, 1).sub(v.pos), l = w.length() || 1; return g.phys.cast(v.pos.x, v.pos.y + 0.8, v.pos.z, w.x / l, 0, w.z / l, l, G.RAY_STATIC) ? -s : s; }
  // O condutor sai: o carro fica com os quatro piscas e sem ninguém lá dentro
  condutor(o) {
    const g = this.g, s = this.lado(o, 1); if (anima(o) && comCondutor(o)) { const e = apeia(g, o, s, { face: false }, { dur: 0.95 }); if (!e) return null; guia(e); const ia = e.ia; e.ia = (q, dt) => (e.aposPose && e._b?.pas ? { tx: 0, tz: 0, sp: 0, yaw: e.yaw } : ia(q, dt)); o.driver = null; o.ai = null; return e; }
    const P = porta(o, s); P.y = g.city.ground(P.x, P.z); const e = tiraDe(g, o, P, atan2(o.fwd.x, o.fwd.z), { keep: true, st: 'idle', face: false }); if (!e) return null; guia(e); o.driver = null; o.ai = null; g.audio.porta?.('carro'); return e; }
  // Volta tudo ao que era: carro com condutor e outra vez no trânsito
  arranca(o, D) { if (o.removed || o.driver) return; o.driver = D; o.ai = D; o.hazard = o.keep = false; D.stop = 0; D.wait = 0; this.g.police.transito({ v: o, d: D }); }
  arruma(M) { const g = this.g, { o, e, D } = M; if (e && !e.gone) { if (g.traffic.visible(e.pos.x, e.pos.y, e.pos.z) && this.dist(e) < 70) { e.keep = false; e.ia = null; e.olhar = null; e.larga(); if (e.st === 'idle') g.peds.volta(e); } else g.peds.remove(e); } if (!o.removed) { if (o.driver === D) { o.hazard = o.keep = false; D.stop = 0; g.police.transito({ v: o, d: D }); } else this.arranca(o, D); } }
  fim(M) { if (this.maka === M) this.maka = null; this.makaT = this.g.time + 40; }
  discute(dt, M) {
    const g = this.g, n = g.n, p = g.player, { o, e, D } = M; M.t += dt; if (o.removed || o.dead || g.dying || g.missions.run || n.dentro || this.dist(o) > 95) { this.fim(M); this.arruma(M); return; }
    if (M.fase === 'espera') { if ((o.speed < 0.7 && M.t > (M.ferido ? 0.5 : 0.9)) || M.t > 4) { M.e = this.condutor(o); M.t = 0; if (M.e) { M.fase = 'anda'; n.ensina('maka'); } else { this.fim(M); this.arruma(M); } } return; }
    if (o.driver === 'player') { this.fim(M); if (!e.gone) { e.keep = false; e.ia = null; e.olhar = null; this.gatuno(e, 0, 4, F.carro); } return; } if (e.gone) { if (o.entrando) return; this.fim(M); this.arranca(o, D); return; } if (e.st === 'rag' || e.st === 'ergue' || e.lu?.meu) { if (M.fase !== 'luta') { M.fase = 'luta'; M.t = 0; } return; }
    if (M.fase === 'luta') { M.fase = 'volta'; if (e.ia === null || !e.vai) guia(e); this.volta(M); return; } const c = p.car, d = this.dist(e), sp = c ? c.speed : 0;
    if (M.fase === 'anda') {
      const q = c ? porta(c, this.lado(c, 1), 0.75, 0.35) : p.pos, a = hypot(q.x - e.pos.x, q.z - e.pos.z), w = e.vai[0] || (e.vai[0] = {}); e.olhar = (c || p).pos; w.x = q.x; w.z = q.z; w.r = c ? 0.5 : 1.45; w.v = M.ferido ? 3.4 : 2.5; if ((M.ft -= dt) < 0) { M.ft = g.tel?.calado ? rnd(7, 11) : rnd(2.2, 3.6); this.diz(e, M.ferido ? F.susto : M.meu ? F.meu : F.sai, 2.2); if (d < 7 && !M.ferido && !M.meu) e.gesto(POSE.discute, 1.4); }
      if (d > 26 || (sp > 6 && d > 8) || M.t > 28) { this.fugiu(M); return; } if (a < (c ? 1 : 1.9) && sp < 1.5 && p.st !== 'rag' && n.livre({ carro: true })) { M.fase = 'fala'; e.vai = []; M.t = 0; this.fala(M).catch(x => { n.erro('rua', x); this.volta(M); }); } return;
    }
  }
  fugiu(M) { const { e } = M, g = this.g; e.vai = []; if (!M.meu) { this.diz(e, F.foge, 3); e.gesto(POSE.aponta, 2.4); g.n.avisa('crime', 'fuga', { x: e.pos.x, z: e.pos.z, grau: M.ferido ? 0.05 : 0.35, autor: g.player, porque: 'Fugiste de um acidente' }); } M.fase = 'espreita'; g.n.daqui(2.4, () => this.volta(M)); }
  volta(M) { const { o, e, D } = M, g = this.g; if (this.maka !== M) return; if (e.gone) { this.fim(M); this.arranca(o, D); return; } M.fase = 'volta'; entra(g, e, o, this.lado(o, 1), () => { this.fim(M); this.arranca(o, D); }); }
  async fala(M) {
    const g = this.g, n = g.n, S = g.stats, { o, e } = M, quem = e.mulher ? 'Condutora' : 'Condutor', diz = (t, op) => n.conversa(quem, t, op, { corpo: e, seg: 16, livre: !!M.ferido }), vivo = () => this.maka === M && !e.gone && e.st !== 'rag'; S.makas = (S.makas || 0) + 1; if (!M.ferido && !M.meu) { e.gesto(POSE.discute, 3); g.n.m.gente?.reac?.assiste(e.pos.x, e.pos.z, 4, e); } let r;
    if (M.ferido) {
      const k = cem(rnd(700, 2600)); r = await diz(pick(F.susto), [{ t: '«Foi só o susto.»', v: 0 }, { t: '«E o hospital, quem o paga?»', v: 1 }, { t: '«Vê por onde andas!»', v: 2 }]); if (!vivo()) return; if (r === null) return this.volta(M); if (r === 1) { if (Math.random() < 0.65) { await diz(pick(F.hospital)); n.recebe(k, 'Para o hospital'); } else { e.gesto(POSE.discute, 2); await diz(pick(F.nega2)); } } else if (r === 2) await diz(Math.random() < 0.6 ? 'Tens razão. Vou com calma.' : pick(F.nega2)); else await diz(pick(F.alivio)); return this.volta(M);
    }
    if (M.meu) { const k = cem(clamp(500 + M.dv * M.dv * 120, 600, 9000)); r = await diz(pick(F.meu), [{ t: `Aceitar ${fmtKz(k)} para a chapa`, v: 1 }, { t: '«Deixa lá, acontece.»', v: 0 }, { t: '«Os travões são para usar!»', v: 2 }]); if (!vivo()) return; if (r === 1) { n.recebe(k, 'Para a chapa'); await diz('Está certo. Quem bate, paga.'); } else await diz(r === 2 ? 'Eu sei, eu sei…' : pick(F.obrigado)); return this.volta(M); }
    let k = cem(clamp(600 + M.dv * M.dv * 150, 800, 14000)), pediu = false; const op = () => [!pediu && { t: 'Pedir desculpa', v: 0 }, { t: `Pagar o estrago · ${fmtKz(k)}`, v: 1, ok: n.tem(k) }, { t: '«A culpa foi tua!»', v: 2 }, { t: 'Ir embora', v: 3 }].filter(Boolean); r = await diz(pick(M.dv > 4 ? F.chapa : F.toque), op());
    for (;;) {
      if (!vivo()) return; if (r === 0) { pediu = true; if (Math.random() < (M.dv < 3.2 ? 0.7 : 0.3)) { await diz(pick(F.perdoa)); break; } e.gesto(POSE.discute, 2.4); r = await diz(pick(F.naoperdoa), op()); continue; } if (r === 1) { if (!n.paga(k, 'Estrago')) { r = 3; continue; } await diz(pick(F.pago)); break; }
      if (r === 2) { const x = Math.random(); if (x < 0.36) { await diz(pick(F.cede)); break; } if (x < 0.7) { await diz(pick(F.briga)); if (!vivo()) return; M.fase = 'luta'; M.t = 0; e.larga(); n.m.combate?.hostil(e, { estilo: 'rua', comecou: false, fala: '' }); return; } e.gesto(POSE.telefona, 5, 'telefone'); await diz(pick(F.policia)); n.avisa('crime', 'acidente', { x: e.pos.x, z: e.pos.z, grau: 0.35, autor: g.player, porque: 'Queixa de um acidente' }); break; }
      this.fugiu(M); return; // foi-se embora, ou não respondeu
    } if (vivo()) this.volta(M);
  }

  // ---------- Dois condutores um com o outro ----------
  discutem(dt, M) {
    const g = this.g, { a, b, A, B } = M; M.t += dt; const acaba = () => { this.par = null; this.parT = g.time + 60; this.arruma({ o: a, D: A, e: M.ea }); this.arruma({ o: b, D: B, e: M.eb }); }; if (a.removed || b.removed || a.dead || b.dead || a.driver === 'player' || b.driver === 'player' || g.missions.run || this.dist(a) > 110 || M.ea?.gone || M.eb?.gone && M.fase !== 'volta' || [M.ea, M.eb].some(e => e && (e.st === 'rag' || e.lu?.meu))) { if (M.fase !== 'volta' || a.removed || b.removed) { acaba(); return; } }
    if (M.fase === 'espera') { if (M.t < 1.3) return; M.ea = this.condutor(a); M.eb = this.condutor(b); if (!M.ea || !M.eb) { acaba(); return; } const x = (M.ea.pos.x + M.eb.pos.x) / 2, z = (M.ea.pos.z + M.eb.pos.z) / 2, l = hypot(M.ea.pos.x - x, M.ea.pos.z - z) || 1; for (const e of [M.ea, M.eb]) { const k = 0.75 / l; e.vai = [{ x: x + (e.pos.x - x) * k, z: z + (e.pos.z - z) * k, r: 0.6, v: 2.1 }]; } M.ea.olhar = M.eb.pos; M.eb.olhar = M.ea.pos; M.fase = 'anda'; M.t = 0; g.n.m.gente?.reac?.assiste(x, z, 3, M.ea); return; }
    if (M.fase === 'anda') { if (M.t > 7 || hypot(M.ea.pos.x - M.eb.pos.x, M.ea.pos.z - M.eb.pos.z) < 2.3) { M.fase = 'maka'; M.t = 0; M.seg = rnd(10, 15); M.ea.vai = []; M.eb.vai = []; } return; }
    if (M.fase === 'maka') { if ((M.ft -= dt) < 0) { M.ft = rnd(1.7, 2.6); M.vez = !M.vez; const e = M.vez ? M.ea : M.eb; this.diz(e, M.t > M.seg - 2.5 ? F.fim2 : F.dois, 2.1); e.gesto(POSE.discute, 1.9); } if (M.t > M.seg) { M.fase = 'volta'; M.t = 0; let falta = 2; const f = (o, D) => () => { this.arranca(o, D); if (!--falta && this.par === M) { this.par = null; this.parT = g.time + 60; } }; entra(g, M.ea, a, this.lado(a, 1), f(a, A)); entra(g, M.eb, b, this.lado(b, 1), f(b, B)); } return; }
    if (M.t > 16) acaba();
  }
}
