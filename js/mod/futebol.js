// Futebol a sério em sete campos de Luanda: jogo amigável contra a equipa da casa, ou a Taça dos Bairros, de três jogos seguidos em três
// campos. Controla-se a equipa toda, menos a baliza. O jogo está em js/bola/*.js; aqui ficam os campos, o menu à beira da linha, os prémios e o que se guarda.
// n.m.futebol: CAMPOS, V { campo: vitórias }, fase (0–2 da Taça), tacas, perto()
import { EQUIPAS, camisola } from '../bola/gente.js';
import { com } from '../gente/vias.js';
import { POSE } from '../gente/poses.js';
import { clamp, fmtKz } from '../util.js';
const { hypot, min, max, floor, round, atan2, random, abs } = Math, COR = '#3f8f4f', cem = v => round(v / 50) * 50, DIA = 3, NIVEIS = ['Fáceis', 'A sério', 'Duros'], PREMIO = [500, 900, 1500], TACA = [{ campo: 'sambizanga', rival: 'furia', nv: 0, kz: 1500, t: 'Quartos de final' }, { campo: 'coqueiros', rival: 'mabangas', nv: 1, kz: 3000, t: 'Meia-final' }, { campo: 'onze', rival: 'poeira', nv: 1, kz: 8000, t: 'Final', dura: 150 }];
const inteiro = (x, a, b) => (Number.isFinite(x) ? clamp(floor(x), a, b) : a);
// d: onde se fala com quem organiza, à beira da linha (metros para leste do meio). r: de que lado fica a câmara (1: a oeste)
export const CAMPOS = [
  { id: 'coqueiros', bairro: 'Coqueiros', casa: 'mabangas', solo: 'relva', d: 28.6, x: -283.5, z: 420 }, { id: 'sambizanga', bairro: 'Sambizanga', casa: 'furia', solo: 'terra', d: -29.6, x: 521, z: -517.5 }, { id: 'cidadela', bairro: 'Cidadela', casa: 'comboio', solo: 'relva', d: -24.6, x: 636, z: -172.5 }, { id: 'kilamba', bairro: 'Kilamba', casa: 'elevador', solo: 'relva', d: 11.6, x: 1437, z: 763 },
  { id: 'zango', bairro: 'Zango', casa: 'vento', solo: 'terra', d: -14.1, x: 1510, z: -220 }, { id: 'praia', bairro: 'Ilha', casa: 'caranguejos', solo: 'areia', d: 11.6, x: -668, z: -70 }, { id: 'onze', bairro: 'Estádio', casa: 'poeira', solo: 'relva', d: -32.6, x: 1404, z: 445, porta: [1333, 445] },
];
// As bolas que a cidade deixa no meio destes campos passam para a beira da linha: durante o jogo só rola uma
export function constroi(c) { for (const q of c.campos || []) { if (!CAMPOS.some(k => k.id === q.id)) continue; let k = 0; for (const p of c.props) if (p[0] === 'ball' && abs(p[1] - q.x) < q.B + 1 && abs(p[3] - q.z) < q.L + 1) { const s = CAMPOS.find(w => w.id === q.id).d > 0 ? 1 : -1; p[1] = q.x + s * (q.B + 1.9); p[3] = q.z + 3.2 + k++ * 1.1; } } }

export default class Futebol {
  constructor(g) {
    this.g = g; const n = this.n = g.n, eu = this; this.CAMPOS = CAMPOS; this.V = {}; this.fase = 0; this.tacas = 0; this.golos = 0; this.jogos = 0; this.hj = { d: -1, n: 0 }; this.sabe = 0; this.jeitos = 0; this.t = 0; this.j = null;
    for (const q of CAMPOS) { const c = g.city.campos?.find(k => k.id === q.id); q.ok = !!c; if (!c) continue; Object.assign(q, { nome: c.nome, B: c.B, L: c.L, x: c.x, z: c.z, r: 1, y: g.city.ground(c.x, c.z), liso: q.id !== 'praia' }); n.marca('futebol:' + q.id, { x: q.x + q.d, z: q.z, letra: 'Fu', cor: COR, get longe() { return eu.daTaca(q) || eu.V[q.id] ? 700 : 420; }, get nome() { return `Futebol · ${q.nome}${eu.daTaca(q) ? ` · ${TACA[eu.fase].t}` : ''}`; } }); for (const [k, p] of [['', [q.x + q.d, q.z]], ['p', q.porta]]) if (p) n.lugar({ id: `futebol:${q.id}${k}`, x: p[0], z: p[1], r: k ? 4.5 : 2.6, tecla: 'G', anel: true, semPolicia: true, texto: () => `Jogar à bola · ${q.nome}`, quando: () => !n.act && !g.missions.run && !eu.j, faz: () => eu.abre(q) }); }
    n.dica({ id: 'futebol', grupo: 'Desporto', titulo: 'Futebol a sério', txt: 'Controlas a equipa toda, menos a baliza. Fala com a equipa da casa à beira da linha.', quando: () => this.dist < 45 && !this.j });
  }
  get dia() { return this.n.m.bens?.dia ?? 0; }
  daTaca(q) { return TACA[this.fase].campo === q.id && (this.fase > 0 || this.jogos > 0); }
  // Onde se fala com quem organiza
  beira(q) { const x = q.x + q.d, a = this.g.city.acha?.(x, q.z, 0.5, 5, 0.2) || { x, z: q.z, y: this.g.city.ground(x, q.z) }; return { x: a.x, z: a.z, y: a.y ?? this.g.city.ground(a.x, a.z), yaw: q.d > 0 ? -Math.PI / 2 : Math.PI / 2 }; }
  get vitorias() { return Object.values(this.V).reduce((a, b) => a + b, 0); }
  equipa() { const b = this.n.m.perfil?.bairro; return b ? `Amigos ${com('de', b)}` : EQUIPAS.minha.nome; }
  // O campo que mais jeito dá: o da Taça, se já vai a meio; senão, o mais perto
  perto() { const F = this.g.focus, q = this.fase > 0 ? this.campo(TACA[this.fase].campo) : [...CAMPOS].filter(q => q.ok).sort((a, b) => hypot(a.x - F.x, a.z - F.z) - hypot(b.x - F.x, b.z - F.z))[0]; return q && { x: q.x + q.d, z: q.z, q }; }
  campo(id) { return CAMPOS.find(q => q.id === id && q.ok); }

  antes(dt) { this.j?.antes(dt); }
  update(dt) {
    const g = this.g; this.j?.update(dt); if ((this.t -= dt) > 0) return; this.t = 0.4; const F = g.focus; let b = null, m = 1e9; for (const q of CAMPOS) { if (!q.ok) continue; const d = min(hypot(q.x + q.d - F.x, q.z - F.z), q.porta ? hypot(q.porta[0] - F.x, q.porta[1] - F.z) : 1e9); if (d < m) { m = d; b = q; } } this.dist = m; this.q = b; this.malta(b, m);
  }
  // Duas pessoas da equipa da casa à espera de adversário, de dia
  malta(q, m) {
    const g = this.g, h = g.sky.hour, on = q && m < 85 && !this.j && !this.n.dentro && h >= 6.5 && h < 22.5; if (on && !this.G) {
      this.G = []; this.Gq = q.id; const s = this.beira(q); [[-2.1, 1], [2.3, 4]].forEach(([dz, k], i) => { const z = g.city.acha(s.x, s.z + dz, 0.4, 3, 0.2); if (!z) return; const yaw = atan2(-Math.sign(q.d), i ? -0.4 : 0.4), e = g.peds.spawn({ pos: { x: z.x, y: z.y, z: z.z }, look: camisola(EQUIPAS[q.casa], k, 1), set: { yaw, keep: true, friend: true, fica: true, semChapeu: true } }); if (e) { e.yaw = yaw; e.ia = () => ({ tx: 0, tz: 0, sp: 0, yaw, livre: true }); this.G.push(e); } });
    } else if (this.G && (!on && (m > 110 || this.j || h >= 22.5 || h < 6.5) || this.Gq !== q?.id)) { for (const e of this.G) if (!e.gone) g.peds.remove(e); this.G = null; } if (this.G) for (const e of this.G) if (!e.gone && random() < 0.06) e.gesto?.([POSE.conversa, POSE.aponta, POSE.ri, POSE.estica][floor(random() * 4)], 3);
  }

  // ---------- O menu à beira da linha ----------
  pronto() { const g = this.g; if (g.police.level > 0) return 'Com a polícia atrás de ti, ninguém começa o jogo'; if (this.n.act || this.j) return 'Acaba primeiro o que estás a fazer'; if (g.player.car) return 'Sai do carro primeiro'; if (g.sky.hour < 6 || g.sky.hour >= 23) return 'A esta hora já não há jogo. Volta de manhã'; return ''; }
  abre(q) {
    const g = this.g, n = this.n, nao = this.pronto(); if (nao) return void g.hud.toast(nao, 'alerta'); const f = TACA[this.fase], aqui = f.campo === q.id, C = this.campo(f.campo), E = EQUIPAS[q.casa];
    n.menu({ titulo: q.nome, sub: `Equipas de ${this.quantos(q)}. Controlas a tua toda, menos a baliza`, vivo: true, itens: () => [
      { nome: 'Jogo amigável', desc: `Contra ${E.nome}. Dois tempos de dois minutos`, valor: this.V[q.id] ? `${this.V[q.id]} ${this.V[q.id] === 1 ? 'vitória' : 'vitórias'}` : '', fica: true, faz: () => this.niveis(q) },
      { nome: `Taça dos Bairros · ${f.t}`, desc: aqui ? `Contra ${EQUIPAS[f.rival].nome}. Quem perde volta aos quartos; empate decide-se nos penáltis` : `Joga-se em: ${C?.nome}. Toca para marcar no mapa`, valor: fmtKz(this.daTacaKz(f)), fica: true, faz: () => { n.fechaTudo(); if (aqui) this.vai(q, { rival: f.rival, nv: f.nv, taca: this.fase, dura: f.dura }); else this.marca(C); } },
      { nome: 'Os outros campos', desc: 'Onde ficam e quem lá joga', fica: true, faz: () => this.lista() }, ...(this.jogos ? [{ titulo: `Até agora: ${this.vitorias} ${this.vitorias === 1 ? 'vitória' : 'vitórias'} em ${this.jogos} ${this.jogos === 1 ? 'jogo' : 'jogos'} · ${this.golos} ${this.golos === 1 ? 'golo' : 'golos'}${this.tacas ? ` · ${this.tacas} ${this.tacas === 1 ? 'Taça' : 'Taças'}` : ''}` }] : []) ] });
  }
  quantos(q) { return q.L < 21 ? 'cinco' : q.L < 32 ? 'seis' : 'sete'; }
  daTacaKz(f) { return cem(f.kz * (this.tacas ? 0.5 : 1)); }
  marca(q) { if (!q) return; this.g.userGoal(q.porta ? q.porta[0] : q.x + q.d, q.porta ? q.porta[1] : q.z); this.g.hud.toast(`${q.nome}: marcado no mapa`, 'bom'); }
  niveis(q) { const n = this.n, meia = this.jaHoje(); n.menu({ titulo: 'Jogo amigável', sub: `${this.equipa()} contra ${EQUIPAS[q.casa].nome}`, vivo: true, itens: NIVEIS.map((t, nv) => ({ nome: t, desc: ['Dão espaço e falham mais passes', 'Correm, marcam e chutam bem', 'Rápidos, colados a ti e entram a matar'][nv], valor: fmtKz(cem(PREMIO[nv] * (meia ? 0.5 : 1))), fica: true, faz: () => { n.fechaTudo(); this.vai(q, { rival: q.casa, nv, taca: -1 }); } })).concat([{ titulo: `Mais 100 Kz por cada golo da tua equipa, até cinco${meia ? '. Já ganhaste três jogos hoje: o prémio é metade' : ''}` }]) }); }
  lista() { const g = this.g, n = this.n, km = m => (m > 950 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${round(m / 10) * 10} m`); n.menu({ titulo: 'Campos de futebol', sub: 'Toca num campo para o marcar no mapa', vivo: true, itens: CAMPOS.filter(q => q.ok).map(q => ({ nome: q.nome, desc: `${EQUIPAS[q.casa].nome} · equipas de ${this.quantos(q)}`, valor: this.V[q.id] ? `${this.V[q.id]} ${this.V[q.id] === 1 ? 'vitória' : 'vitórias'}` : km(hypot(q.x - g.focus.x, q.z - g.focus.z)), faz: () => { n.fechaTudo(); this.marca(q); } })) }); }
  jaHoje() { return this.hj.d === this.dia && this.hj.n >= DIA; }
  /* o jogo em si só se descarrega quando alguém vai jogar */ async vai(q, o) { const g = this.g; let nao = this.pronto(); if (nao) return void g.hud.toast(nao, 'alerta'); this.ult = [q, o]; if (this.aVir) return; this.aVir = true; let Jogo; try { ({ Jogo } = await import('../bola/jogo.js')); } catch { g.hud.toast('Não deu para começar. Vê a internet e tenta outra vez.', 'alerta'); return; } finally { this.aVir = false; } nao = this.pronto(); if (nao) return void g.hud.toast(nao, 'alerta'); const j = new Jogo(this, q, { ...o, nome: this.equipa() }); if (!j.comeca()) return; this.j = j; this.pol = g.police.on; g.police.on = false; }

  // ---------- Resultados ----------
  regista(j) {
    const n = this.n, o = j.o, M = j.M, v = j.v, R = `${j.E0.nome} ${M.golos[0]} – ${M.golos[1]} ${j.E1.nome}${M.pen ? ` (${M.pen[0]}–${M.pen[1]} nos penáltis)` : ''}`; this.jogos++; this.golos += j.meus; if (this.hj.d !== this.dia) this.hj = { d: this.dia, n: 0 }; let kz = 0, t = v > 0 ? 'Vitória!' : v < 0 ? 'Derrota' : 'Empate', novo = '';
    if (v > 0) { this.V[j.q.id] = (this.V[j.q.id] || 0) + 1; n.m.fama?.muda({ r: 1 + o.nv, c: 0 }, true); }
    if (o.taca >= 0) { const f = TACA[o.taca]; if (v > 0) { kz = this.daTacaKz(f); if (o.taca === 2) { this.tacas++; this.fase = 0; t = 'A Taça é nossa!'; novo = 'Campeões da Taça dos Bairros'; n.m.fama?.muda({ r: 6, c: 0 }, true); } else { this.fase = o.taca + 1; const p = TACA[this.fase]; novo = `${p.t}: ${this.campo(p.campo)?.nome}, contra ${EQUIPAS[p.rival].nome}`; } } else { this.fase = 0; novo = 'Fora da Taça. Recomeça-se nos quartos de final'; } }
    else { kz = PREMIO[o.nv] * (v > 0 ? 1 : v === 0 ? 0.4 : 0.15) + 100 * min(5, j.meus); if (this.jaHoje()) kz *= 0.5; if (v > 0) this.hj.n++; }
    kz = cem(n.ganho(kz)); if (kz) n.recebe(kz, 'Futebol'); n.avisa('futebol', v, j.meus, o.taca); this.novo = novo; return { t, d: R, kz };
  }
  mostra(j) {
    const n = this.n, M = j.M, r = j.res, [a, b] = M.est, pc = max(0.01, a.posse + b.posse), L = (nome, x, y) => ({ nome, valor: `${x} – ${y}`, fica: true }), prox = j.o.taca >= 0 ? this.campo(TACA[this.fase].campo) : null; let faz = null;
    n.menu({ titulo: r.t, sub: r.d, vivo: true, fim: () => { if (this.j === j) n.acaba('acabou'); if (faz) n.daqui(0.05, faz); }, itens: [
      ...(this.novo ? [{ titulo: this.novo }] : []), L('Posse de bola', `${round(a.posse / pc * 100)} %`, `${100 - round(a.posse / pc * 100)} %`), L('Remates', a.remates, b.remates), L('Passes certos', a.certos, b.certos), L('Faltas', a.faltas, b.faltas), ...(j.meus ? [{ nome: 'Quem marcou por nós', desc: M.P.filter(p => p.t === 0 && p.golos).sort((x, y) => y.golos - x.golos).map(p => p.nome + (p.golos > 1 ? ` ${p.golos}` : '')).join(' · '), valor: String(j.meus), fica: true }] : []),
      prox ? prox.id === j.q.id ? { nome: 'Jogar outra vez', valor: r.kz ? `+${fmtKz(r.kz)}` : '', faz: () => { const f = TACA[this.fase]; faz = () => this.vai(j.q, { rival: f.rival, nv: f.nv, taca: this.fase, dura: f.dura }); } } : { nome: `Marcar ${prox.nome} no mapa`, valor: r.kz ? `+${fmtKz(r.kz)}` : '', faz: () => { faz = () => this.marca(prox); } } : { nome: 'Jogar outra vez', valor: r.kz ? `+${fmtKz(r.kz)}` : '', faz: () => { faz = () => this.vai(...this.ult); } } ], voltar: 'Sair do campo' });
  }
  acabou(j, m) { const g = this.g; if (this.j !== j) return; this.j = null; this.novo = ''; g.police.on = this.pol !== false; this.t = 0; if (m === 'acabou') g.guarda?.(); }

  guarda() { return { v: this.V, f: this.fase, c: this.tacas, g: this.golos, j: this.jogos, h: this.hj, s2: this.sabe, jt: this.jeitos, o: this.tras ? 1 : 0 }; }
  carrega(o) { this.V = {}; this.fase = this.tacas = this.golos = this.jogos = this.sabe = this.jeitos = this.tras = 0; this.hj = { d: -1, n: 0 }; if (!o || typeof o !== 'object') return; for (const q of CAMPOS) { const v = inteiro(o.v?.[q.id], 0, 9999); if (v) this.V[q.id] = v; } this.fase = inteiro(o.f, 0, 2); this.tacas = inteiro(o.c, 0, 999); this.golos = inteiro(o.g, 0, 99999); this.jogos = inteiro(o.j, 0, 9999); this.sabe = inteiro(o.s2, 0, 1); this.jeitos = inteiro(o.jt, 0, 2); this.tras = o.o ? 1 : 0; if (Number.isFinite(o.h?.d)) this.hj = { d: o.h.d, n: inteiro(o.h.n, 0, 99) }; }
}
