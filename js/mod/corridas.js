// A Liga das Ruas: oito circuitos pela cidade e o Autódromo da Banda (de carro ou de mota), com arco à partida, rivais de verdade e três maneiras de correr (js/pista/*.js). As ruas fecham
// para a prova, por isso não há polícia nem trânsito. Quem ganha sobe de nível no circuito; quem ganha o nível 3 fica com a Coroa dele.
// n.m.corridas: PISTAS, T { circuito+classe: segundos }, V { circuito: [vitórias por nível, pódios no 1, no 2] }, coroas(), perto()
import { Arco } from '../pista/arco.js';
import { MEDALHA, MODOS, Prova } from '../pista/prova.js';
import { PISTAS, dura, ponto, relogio, traca } from '../pista/tracado.js';
import { guardaFantasma } from '../pista/guia.js';
import { CLASSES, RIVAIS, classe, metas, serve } from '../pista/rivais.js';
import { meta } from '../pista/autodromo.js';
import { POSE } from '../gente/poses.js';
import { clamp, fmtKz } from '../util.js';
const { abs, min, max, hypot, floor, ceil, round, random, atan2 } = Math, cem = v => round(v / 50) * 50, COR = '#f0652f', RAIO = 13, NIVEIS = ['', 'Malta da banda', 'Gente rápida', 'Pela Coroa'], ESPERA = 30, DIA = 3;
const inteiro = (x, a, b) => (Number.isFinite(x) ? clamp(floor(x), a, b) : a), km = m => `${(m / 1000).toFixed(1).replace('.', ',')} km`;
// Onde fica a partida de cada circuito (o mesmo que o traçado dá, para o mapa a saber sem o fazer)
const PARTIDA = { marginal: [-340, -60], talatona: [770, 1190], kilamba: [1350, 715], hoji: [695, -400], zango: [1540, -215], ilha: [-640, -488], expresso: [1000, -850], grande: [-339, 540] }; { const m = meta(); for (const d of PISTAS) if (d.linha) PARTIDA[d.id] = [m.x, m.z]; }
const RUAS = PISTAS.filter(d => !d.irma), GEMEAS = PISTAS.filter(d => d.irma), GEMEA = GEMEAS[0], AUT = RUAS.find(d => d.linha), tipoP = d => d?.pista || !!d?.motas, ENTRA = [1490, 545];
// O que se pode levar para a pista do autódromo: gem é a pista gémea onde se corre, cl a classe do carro que a casa empresta
const LEVA = [{ id: 'kart', nome: 'Kart', desc: 'Pequeno, rente ao chão e vivo nas curvas', valor: 'Fácil', gem: 'kartodromo' }, { id: 'formula', nome: 'Monolugar', desc: 'Asas, pneus largos e travões de sobra', valor: 'Difícil', gem: 'formula' }, { id: 'super', nome: 'Supercarro', desc: 'As máquinas: muita força atrás', valor: 'Difícil', cl: 2 }, { id: 'turismo', nome: 'Carro da cidade', desc: 'Rápido e fácil de segurar', valor: 'Médio', cl: 1 }, { id: 'banda', nome: 'Carro da banda', desc: 'Pequenos e valentes, todos colados', valor: 'Fácil', cl: 0 }, { id: 'mota', nome: 'Mota', desc: 'De capacete e joelho perto do chão', valor: 'Médio', gem: 'motodromo' }];

export default class Corridas {
  constructor(g) {
    this.g = g; const n = this.n = g.n, eu = this; this.PISTAS = PISTAS; this.T = {}; this.V = {}; this.hj = { d: -1, n: {} }; this.P = new Map(); this.cl = 1; this.clm = 4; this.gem = ''; this.qual = ''; this.cla = 2; this.t = 0; this.velhos = [];
    for (const d of RUAS) { const [x, z] = PARTIDA[d.id], A = d.id === GEMEA.irma; n.marca('corrida:' + d.id, { x, z, letra: 'Cr', cor: COR, get longe() { return eu.V[d.id] || A ? 700 : 420; }, get nome() { const q = eu.grelha(d.id) || A && eu.gemeas(); return q ? `${d.nome} · parte daqui a ${max(1, ceil(q.S - eu.agora))} s` : A ? `${d.nome} · karts, monolugares, carros e motas` : `Liga das Ruas · ${d.nome}`; } }); }
    n.dica({ id: 'liga', grupo: 'Desporto', titulo: 'Liga das Ruas', txt: 'Circuitos nas ruas e um autódromo, com rivais, eliminação e contra-relógio. Entra-se ao pé do arco, com o teu carro ou um emprestado.', quando: () => !!this.aqui });
  }
  get agora() { return this.g.comum.agora / 1000; }
  get dia() { return this.n.m.bens?.dia ?? 0; }
  // No autódromo corre-se em várias classes; cada uma é uma pista gémea, com a sua ficha
  get motas() { return this.gem === GEMEA.id; }
  set motas(v) { this.gem = v ? GEMEA.id : ''; }
  gemeas() { for (const d of GEMEAS) { const q = this.grelha(d.id); if (q) return q; } return null; }
  // O traçado de um circuito. O das gémeas é o do autódromo, com outra ficha
  pista(d) { const P = this.P.get(d.irma || d.id); return P && d.irma ? (P.gem ||= {})[d.id] ||= { ...P, def: d } : P; }
  indice(id) { return PISTAS.findIndex(d => d.id === id); }
  tempo(id, c) { return this.T[id + CLASSES[c].id] || 0; }
  coroas() { return PISTAS.filter(d => this.V[d.id]?.[2] > 0).length; }
  vitorias(id) { return (this.V[id] || []).slice(0, 3).reduce((a, b) => a + b, 0); }
  // O nível 2 abre com um pódio no 1; o 3, com uma vitória no 2. A Grande Volta pede vitórias em quatro circuitos
  aberto(id, k) { const v = this.V[id] || [0, 0, 0, 0]; return k === 1 || k === 2 && (v[3] > 0 || v[1] > 0) || k === 3 && v[1] > 0; }
  fechada(id) { return id === 'grande' && PISTAS.filter(d => d.id !== 'grande' && this.vitorias(d.id) > 0).length < 4; }
  premio(P, nivel, pos, modo) { const m = P.fecha ? P.L * P.def.voltas : P.L; return cem((500 + 0.42 * m) * [0, 1, 1.6, 2.4][nivel] * ([1, 0.6, 0.4][pos - 1] ?? 0.1) * (modo === 'elimina' ? 0.9 : 1)); }
  // O circuito onde dá mais jeito ir agora: o mais perto onde ainda falta alguma coisa
  perto() { const F = this.g.focus, q = d => hypot(PARTIDA[d.id][0] - F.x, PARTIDA[d.id][1] - F.z), L = PISTAS.filter(d => !this.fechada(d.id)), A = L.filter(d => !(this.V[d.id]?.[2] > 0)), d = (A.length ? A : L).sort((a, b) => q(a) - q(b))[0]; return { x: PARTIDA[d.id][0], z: PARTIDA[d.id][1], d }; }

  // ---------- A pista mais perto: traçado, arco, gente ----------
  update(dt) {
    const g = this.g, n = this.n, F = g.focus; if (this.prova) this.prova.update(dt); if (this.it) { const t = performance.now(); let r; do r = this.it.next(); while (!r.done && performance.now() - t < ((g.player.car?.speed || 0) > 6 ? 1.2 : this.dist < 130 ? 7 : 3)); /* a conduzir, o traçado faz-se em migalhas */ if (r.done) { if (r.value) { this.P.set(this.itId, r.value); while (this.P.size > 3) { const k = [...this.P.keys()].find(k => k !== this.itId && k !== this.arcoId); if (!k) break; this.P.delete(k); } } else this.mau = this.itId; this.it = null; } }
    if ((this.t -= dt) < 0) { this.t = 0.4; let b = null, m = 1e9; for (const d of RUAS) { const [x, z] = PARTIDA[d.id], q = hypot(x - F.x, z - F.z); if (q < m) { m = q; b = d; } } /* no autódromo, quem chega de mota corre de mota, e de kart, de kart */ const A = b === AUT; if (A) { const c = g.player.car, k = c ? GEMEAS.find(d => serve(c, tipoP(d)))?.id || '' : null; if (k !== this.vim) { this.vim = k; if (k !== null && k !== this.gem) { this.gem = k; this.qual = ''; } } } this.d = A && GEMEAS.find(d => d.id === this.gem) || b; this.dist = m; const P = this.P.get(b.id); if (!P && m < 460 && !this.it && this.mau !== b.id && !this.prova) { this.itId = b.id; this.it = traca(g, b); } if (P && m < 380 && this.arcoId !== b.id && !this.prova) this.monta(P); if (this.arco && !this.prova && (m > 470 || this.arcoId !== b.id)) this.desmonta(); this.malta(m); if (!this.prova) this.velhos = this.velhos.filter(v => !this.velho(v)); this.oferta = this.grelha(b.id) || A && this.gemeas(); }
    this.aqui = null; const au = this.arcoId === AUT.id; if (this.prova || !this.arco || this.dist > (au ? 90 : 60) || n.act || g.missions.run || !n.livre({ carro: true, sala: false }) || n.dentro) return; const q = this.q, D = hypot(q.x - F.x, q.z - F.z), c = g.player.car; /* no autódromo escolhe-se logo à entrada, ou em qualquer sítio perto do arco, mas não a quem anda a dar voltas */ if (D > RAIO && !(au && (D < 32 || hypot(ENTRA[0] - F.x, ENTRA[1] - F.z) < 22) && !(c?.speed > 7))) return; if (c && (c.boat || c.voa || c.remoto || c.leva || c.driver !== 'player')) return; this.aqui = this.d;
    const o = this.oferta, f = o && o.S - this.agora; if (o && f > 4) { if (n.accao('liga', `Entrar na grelha de ${o.a.nome}${au ? ` · ${CLASSES.find(c => c.pista && c.pista === PISTAS.find(d => d.id === o.id)?.pista)?.nome.toLowerCase() || 'carros'}` : ''} · ${ceil(f)} s`, { tecla: 'G', d: 0.55 })) this.junta(o); return; } if (n.accao('liga', au ? `Correr no ${AUT.nome}` : `Liga das Ruas · ${this.d.nome}`, { tecla: 'G', d: 0.62 })) au ? this.tipos() : this.abre();
  }
  monta(P) {
    this.desmonta(); const g = this.g, c = g.city, p = ponto(P, 0), i = p.i, q = this.q = { x: P.cx[i], z: P.cz[i], y: c.ground(P.cx[i], P.cz[i]), yaw: p.yaw, W: P.w[i] + 3 }; const S = [];
    /* chapas de setas nos cantos, do lado de fora e um pouco antes do meio */ for (const k of P.cantos) { const j = P.i_(k.i - 1), lc = (P.x[j] - P.cx[j]) * P.tz[j] - (P.z[j] - P.cz[j]) * P.tx[j], s = k.k > 0 ? -1 : 1, d = s * (P.w[j] + 5.2) - lc, a = P.i_(k.i - 4), z = c.acha(P.x[j] + P.tz[j] * d + P.tx[j] * 4, P.z[j] - P.tx[j] * d + P.tz[j] * 4, 1, 7, 0.2); if (z && !this.naPista(P, z.x, z.z, 1.6)) S.push({ x: z.x, z: z.z, y: z.y, yaw: atan2(-P.tx[a], -P.tz[a]), m: k.k > 0 ? -1 : 1 }); }
    this.arco = new Arco(g, q, { nome: P.def.linha ? 'AUTÓDROMO DA BANDA' : 'LIGA DAS RUAS', cor: COR, setas: S.slice(0, 16) }); this.arcoId = P.def.id;
  }
  naPista(P, x, z, f) { for (let i = 0; i < P.n; i++) if (hypot(P.cx[i] - x, P.cz[i] - z) < P.w[i] + 1.9 + f) return true; return false; }
  desmonta() { this.arco?.tira(); this.arco = null; this.arcoId = ''; }
  // Quem manda na partida e quem vê: aparecem de dia, perto do arco
  malta(m) {
    const g = this.g, h = g.sky.hour, on = this.arco && m < 95 && !this.n.dentro && h >= 7 && h < 23; if (on && !this.G) {
      const P = this.P.get(this.arcoId), i = 0, lc = (P.x[i] - P.cx[i]) * P.tz[i] - (P.z[i] - P.cz[i]) * P.tx[i], poe = (s, lado, look, set) => { const p = ponto(P, s, lado * (P.w[i] + 4.1) - lc), z = g.city.acha(p.x, p.z, 0.6, 5, 0.3); if (!z || this.naPista(P, z.x, z.z, 0.5)) return; const yaw = atan2(P.cx[i] - z.x, P.cz[i] - z.z), e = g.peds.spawn({ pos: { x: z.x, y: z.y, z: z.z }, look, set: { yaw, keep: true, friend: true, fica: true, ...set } }); if (e) { e.yaw = yaw; e.ia = () => ({ tx: 0, tz: 0, sp: 0, yaw, livre: true }); this.G.push(e); } };
      this.G = []; poe(1.5, 1, 'func5', {}); const n = g.Q.peds > 20 ? 6 : g.Q.peds > 12 ? 4 : 2; ['jov1', 'jov6', 'p3', 'jov8', 'jov4', 'p5'].slice(0, n).forEach((l, j) => poe(-3 - j * 2.1, j % 2 ? 1 : -1, l, {}));
    } else if (!on && this.G && (m > 120 || !this.arco || h < 7)) { for (const e of this.G) if (!e.gone) g.peds.remove(e); this.G = null; }
    if (this.G) { const pr = this.prova; for (const e of this.G) if (!e.gone && random() < (pr ? 0.35 : 0.05)) e.gesto?.(pr ? [POSE.festeja, POSE.palmas, POSE.aplaude, POSE.filma][floor(random() * 4)] : [POSE.conversa, POSE.aponta, POSE.ri][floor(random() * 3)], 3); }
  }
  // Os carros emprestados que ficaram na rua
  sobra(v) { v.keep = false; v.abandoned = true; if (!this.velhos.includes(v)) this.velhos.push(v); }
  velho(v) { const g = this.g; if (v.removed || v === g.player.car) return v.removed; if (hypot(v.pos.x - g.focus.x, v.pos.z - g.focus.z) < 45 || g.traffic.visible(v.pos.x, v.pos.y, v.pos.z)) return false; v.remove(); return true; }

  // ---------- A malta na mesma grelha ----------
  // Só números, dentro dos limites: [circuito, segundo da partida, metros, fim em décimos, lugar, abriu a grelha?, nível, rivais, metros deles, fins deles]
  pares(id) { const i = this.indice(id), o = [], L = x => (Array.isArray(x) ? x.slice(0, 5) : []); for (const a of this.g.rede.amigos.values()) { const c = a.e?.mod?.cr; if (!Array.isArray(c) || c[0] !== i || !Number.isFinite(c[1])) continue; const N = k => (Number.isFinite(c[k]) ? c[k] : 0); o.push({ a, id, S: c[1], m: clamp(N(2), -99, 2e4), fim: clamp(N(3), 0, 2e4) / 10, gr: inteiro(c[4], 0, 7), host: c[5] === 1, nivel: inteiro(c[6], 1, 3), R: L(c[7]).map(k => inteiro(k, 0, RIVAIS.length - 1)), Rm: L(c[8]).map(k => (Number.isFinite(k) ? clamp(k, -99, 2e4) : 0)), Rf: L(c[9]).map(k => (Number.isFinite(k) ? clamp(k, 0, 2e4) : 0)) }); } return o; }
  // Uma grelha aberta por outra pessoa, ainda com tempo para lá chegar
  grelha(id) { if (!this.g.rede?.on) return null; const t = this.agora; return this.pares(id).filter(q => q.host && q.S - t > 4 && q.S - t < ESPERA + 4).sort((a, b) => a.S - b.S)[0] || null; }
  junta(o) { this.d = PISTAS.find(d => d.id === o.id); this.gem = this.d.irma ? this.d.id : ''; this.vai({ modo: 'corrida', nivel: o.nivel, host: o.a.id, S: o.S }); }

  // ---------- O menu da partida ----------
  pronto() { const g = this.g; if (g.police.level > 0) return 'Com a polícia atrás de ti, ninguém te abre a grelha'; if (this.g.n.act) return 'Acaba primeiro o que estás a fazer'; return ''; }
  // No autódromo manda a escolha: o carro que se traz só entra na pista se foi ele o escolhido (ou se já é o da casa, da mesma classe)
  carro() { const c = this.g.player.car, d = this.d; return c && c.driver === 'player' && serve(c, tipoP(d)) && c.health > 30 && !c.dead && !(d === AUT && this.qual && this.qual !== 'meu' && !(c.daLiga && classe(c) === this.cla)) ? c : null; }
  // A entrada do autódromo: com que é que se corre hoje
  tipos() {
    const g = this.g, n = this.n, nao = this.pronto(); if (nao) return void g.hud.toast(nao, 'alerta'); const c = g.player.car, meu = c && c.driver === 'player' && !c.daLiga && serve(c) && c.health > 30 && !c.dead;
    n.menu({ titulo: AUT.nome, sub: 'Com que é que corres hoje?', vivo: true, itens: [...(meu ? [{ nome: c.S.nome || 'O teu carro', desc: `O que trouxeste · ${CLASSES[classe(c)].nome.toLowerCase()}`, valor: 'O teu', fica: true, faz: () => this.leva({ id: 'meu', cl: classe(c) }) }] : []), ...LEVA.map(e => ({ nome: e.nome, desc: e.desc, valor: e.valor, activo: this.qual === e.id, fica: true, faz: () => this.leva(e) }))] });
  }
  leva(e) { this.qual = e.id; this.gem = e.gem || ''; if (e.cl !== undefined) this.cla = e.cl; this.d = GEMEAS.find(d => d.id === this.gem) || AUT; this.abre(); }
  abre() {
    const g = this.g, n = this.n, d = this.d, P = this.pista(d), nao = this.pronto(); if (nao) return void g.hud.toast(nao, 'alerta'); if (!P) return; if (this.fechada(d.id)) { const f = 4 - PISTAS.filter(x => x.id !== 'grande' && this.vitorias(x.id) > 0).length; return void n.menu({ titulo: d.nome, sub: `Ainda fechada: ganha em mais ${f === 1 ? 'um circuito' : `${f} circuitos`}`, vivo: true, itens: [this.outros()] }); }
    const v = this.V[d.id] || [0, 0, 0, 0], c = this.carro(), k = c ? classe(c) : d.motas ? this.clm : d.pista ? CLASSES.findIndex(x => x.pista === d.pista) : d === AUT && this.qual ? this.cla : this.cl, t = this.tempo(d.id, k), M = metas(dura, P, k), i = t ? M.findIndex(m => t <= m) : -1, so = c ? `${c.S.nome || (d.motas ? 'A tua mota' : 'O teu carro')} · ${CLASSES[k].nome.toLowerCase()}` : d.motas ? 'A Liga empresta-te uma mota' : d.pista ? `A casa empresta-te o ${d.pista} e o capacete` : d === AUT && this.qual ? `Levas um carro da casa · ${CLASSES[k].nome.toLowerCase()}` : g.player.car ? 'O teu não serve para a Liga: levas um emprestado' : 'A Liga empresta-te um carro';
    n.menu({ titulo: d.nome, sub: `${km(P.L)}${P.fecha ? ` · ${d.voltas} ${d.voltas > 1 ? 'voltas' : 'volta'}` : ''} · ${d.d}`, vivo: true, itens: () => [
      { nome: MODOS.corrida, desc: 'Contra rivais. Quem chega primeiro leva o prémio', valor: v[2] > 0 ? 'Coroa ganha' : `Nível ${this.aberto(d.id, 3) ? 3 : this.aberto(d.id, 2) ? 2 : 1}`, fica: true, faz: () => this.niveis('corrida') },
      ...(P.fecha && P.L < 2500 ? [{ nome: MODOS.elimina, desc: 'De tantos em tantos segundos sai quem for em último', fica: true, faz: () => this.niveis('elimina') }] : []),
      { nome: MODOS.relogio, desc: t ? `O teu melhor: ${relogio(t)}. Corres contra o teu fantasma` : `Ouro até ${relogio(M[0])}, bronze até ${relogio(M[2])}`, valor: t ? (i >= 0 ? MEDALHA[i][0].toUpperCase() + MEDALHA[i].slice(1) : 'Sem medalha') : '', fica: true, faz: () => { n.fechaTudo(); this.vai({ modo: 'relogio' }); } },
      { titulo: so }, ...(d.linha ? [{ nome: 'Mudar de classe', desc: 'Kart, monolugar, supercarro, mota…', fica: true, faz: () => this.tipos() }] : []), this.outros() ] });
  }
  outros() { return { nome: 'Os outros circuitos', desc: 'Onde ficam e o que já ganhaste', valor: `${this.coroas()} de ${PISTAS.length} Coroas`, fica: true, faz: () => this.lista() }; }
  lista() { const g = this.g, n = this.n; n.menu({ titulo: 'Liga das Ruas', sub: 'Toca num circuito para o marcar no mapa', vivo: true, itens: PISTAS.map(d => { const [x, z] = PARTIDA[d.id], m = hypot(x - g.focus.x, z - g.focus.z), v = this.V[d.id]; return { nome: d.nome, desc: `${d.bairro} · ${d.d}`, valor: this.fechada(d.id) ? 'Fechada' : v?.[2] > 0 ? 'Coroa' : this.vitorias(d.id) ? `${this.vitorias(d.id)} vitórias`.replace(/^1 vitórias/, '1 vitória') : m > 950 ? km(m) : `${round(m / 10) * 10} m`, faz: () => { n.fechaTudo(); g.userGoal(x, z); g.hud.toast(`${d.nome}: marcado no mapa`, 'bom'); } }; }) }); }
  niveis(modo) {
    const g = this.g, n = this.n, d = this.d, P = this.pista(d), on = modo === 'corrida' && !d.motas /* as motas dos rivais só se vêem em casa de quem as tem */ && g.rede.on && g.rede.gente().length > 0, corre = (nivel, espera) => { n.fechaTudo(); this.vai({ modo, nivel, espera }); }, v = this.V[d.id] || [0, 0, 0, 0];
    n.menu({ titulo: MODOS[modo], sub: `${d.nome} · o prémio é para quem ganha`, vivo: true, itens: [1, 2, 3].map(k => { const a = this.aberto(d.id, k), pg = this.premio(P, k, 1, modo) * (this.jaHoje(d.id) ? 0.5 : 1); return { nome: `Nível ${k} · ${NIVEIS[k]}`, desc: a ? (v[k - 1] ? `Já ganhaste ${v[k - 1] === 1 ? 'uma vez' : `${v[k - 1]} vezes`}` : k === 3 ? 'A Nádia Relâmpago corre sempre' : 'Ainda por ganhar') : k === 2 ? 'Abre com um pódio no nível 1' : 'Abre com uma vitória no nível 2', valor: a ? fmtKz(cem(pg)) : 'Fechado', ok: a, fica: true, faz: () => corre(k, 0) }; }).concat(on ? [{ titulo: 'Com a malta da cidade' }, { nome: 'Abrir a grelha', desc: `Quem estiver por perto tem ${ESPERA} segundos para entrar`, valor: 'Nível 1', fica: true, faz: () => corre(1, ESPERA) }] : []) });
  }
  jaHoje(id) { return this.hj.d === this.dia && (this.hj.n[id] || 0) >= DIA; }
  vai(o) { const g = this.g, P = this.pista(this.d), nao = this.pronto(); if (nao || !P || this.prova) return void (nao && g.hud.toast(nao, 'alerta')); this.id = this.d.id; this.ult = o; const p = new Prova(this, P, this.arco, { ...o, v: this.carro() || this.velhos.find(v => !v.removed && serve(v, tipoP(this.d)) && !(this.d === AUT && this.qual && classe(v) !== this.cla) && !v.dead && v.health > 40 && !(v.driver && v.driver !== 'player') && o.modo === 'relogio') || null }); if (!p.comeca()) { p.caixa.remove(); return; } this.prova = p; this.pol = g.police.on; g.police.on = false; }

  // ---------- Resultados ----------
  // Chamada na chegada: guarda, paga e diz o que escrever no meio do ecrã
  regista(p) {
    const g = this.g, n = this.n, id = this.id, v = this.V[id] ||= [0, 0, 0, 0]; if (this.hj.d !== this.dia) this.hj = { d: this.dia, n: {} }; g.stats.corridas = (g.stats.corridas || 0) + 1;
    if (p.modo === 'relogio') {
      const c = p.cl, k = id + CLASSES[c].id, a = this.T[k] || 0, T = round(p.T * 100) / 100, med = p.metas.findIndex(m => T <= m), antes = a ? p.metas.findIndex(m => a <= m) : -1, rec = !a || T < a; if (rec) { this.T[k] = T; guardaFantasma(k, { t: T, k: p.v.kind, p: p.grava.p }); } let kz = 0; const de = antes < 0 ? 3 : antes; if (med >= 0) for (let i = med; i < de; i++) kz += [1800, 1000, 500][i]; if (kz) n.ganha(kz, `Medalha de ${MEDALHA[med]}`); n.avisa('corridaDeRua', T, med, 1);
      return { med, rec, kz, t: med >= 0 ? `Medalha de ${MEDALHA[med]}` : rec && a ? 'Novo recorde teu' : 'Chegaste', d: `${relogio(T)}${a ? rec ? ` · menos ${(a - T).toFixed(1).replace('.', ',')} s` : ` · o teu melhor é ${relogio(a)}` : ''}` };
    }
    const pos = p.pos, primeira = pos === 1 && !v[p.nivel - 1], q = (p.modo === 'elimina' ? pos <= 2 : pos <= 3); if (p.nivel === 1 && q) v[3]++; let kz = n.ganho(this.premio(p.P, p.nivel, pos, p.modo)); if (pos === 1) { if (this.jaHoje(id)) kz *= 0.5; this.hj.n[id] = (this.hj.n[id] || 0) + 1; v[p.nivel - 1]++; n.m.fama?.muda({ r: p.nivel, c: 0 }, true); } kz = cem(kz); if (kz) n.recebe(kz, 'Liga das Ruas'); n.avisa('corridaDeRua', p.T, pos === 1 ? 0 : -1, pos);
    const coroa = primeira && p.nivel === 3; if (coroa) { n.recebe(5000, 'A Coroa do circuito'); g.stats.coroas = this.coroas(); } this.novo = primeira && p.nivel === 2 ? 'Nível 3 aberto: agora é pela Coroa' : p.nivel === 1 && q && v[3] === 1 && !v[1] ? 'Nível 2 aberto neste circuito' : ''; return { pos, kz, coroa, t: coroa ? 'A Coroa é tua!' : pos === 1 ? 'Vitória!' : `${pos}.º lugar`, d: `${p.def.nome} · ${relogio(p.T)}` };
  }
  mostra(p) {
    const n = this.n, r = p.res, fim = () => { if (this.prova === p) { n.acaba('acabou'); } }; let outra = false; const med = p.modo === 'relogio';
    n.menu({ titulo: r.t, sub: r.d, vivo: true, fim: () => { if (outra) { const o = { ...this.ult, host: null, S: undefined, espera: 0 }; fim(); n.daqui(0.05, () => { this.d = p.def; this.vai(o); }); } else fim(); }, itens: [
      ...(med ? p.metas.map((m, i) => ({ nome: `Medalha de ${MEDALHA[i]}`, valor: relogio(m), activo: r.med === i, fica: true })) : p.quadro.map(([a, b, eu], i) => ({ nome: `${i + 1}.º ${a}`, valor: b, activo: !!eu, fica: true }))),
      ...(this.novo && !med ? [{ titulo: this.novo }] : []), { nome: 'Correr outra vez', valor: r.kz ? `+${fmtKz(r.kz)}` : '', faz: () => { outra = true; } } ], voltar: 'Sair da pista' });
  }
  // A prova desmontou-se
  acabou(p, m) { const g = this.g; if (this.prova !== p) return; this.prova = null; this.novo = ''; g.police.on = this.pol !== false; if (m === 'acabou') g.guarda?.(); }

  guarda() { return { t: this.T, v: this.V, h: this.hj }; }
  carrega(o) {
    this.T = {}; this.V = {}; this.hj = { d: -1, n: {} }; if (!o) return; const ids = new Set(PISTAS.map(d => d.id)); for (const k in o.t || {}) if (ids.has(k.slice(0, -1)) && CLASSES.some(c => c.id === k.at(-1)) && Number.isFinite(o.t[k]) && o.t[k] > 5) this.T[k] = min(o.t[k], 3600); for (const k in o.v || {}) if (ids.has(k) && Array.isArray(o.v[k])) this.V[k] = [0, 1, 2, 3].map(i => inteiro(o.v[k][i], 0, 9999)); if (Number.isFinite(o.h?.d)) { this.hj.d = o.h.d; for (const k in o.h.n || {}) if (ids.has(k)) this.hj.n[k] = inteiro(o.h.n[k], 0, 99); } this.g.stats.coroas = this.coroas();
  }
}
