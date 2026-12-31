// Desafios entre dois jogadores: um propõe, o outro aceita, e só então começa. Cada um mede o seu resultado no seu jogo e
// mostra-o ao outro; no fim os dois fazem a mesma conta. Na luta amigável só contam os golpes entre os dois que aceitaram
// (js/mod/fogo.js confirma-os) e ninguém vai para a clínica.
//   pode(a)  escolhe(a)  propoe(a, tipo, aposta)  larga()
// Estado partilhado (ds): [sessão, para quem, tipo, aposta, fase, valor, x, z, ms até ao início]
import { PLACES } from '../mapa.js';
import { dancar } from '../noite/sessao.js';
import { fmtKz } from '../util.js';
const $ = s => document.querySelector(s), { hypot, atan2, sin, cos, min, max, round, random, floor, ceil, abs } = Math, PEDE = 1, ACEITA = 2, CORRE = 3, FIM = 4, SAIU = 5, agora = () => performance.now(), APOSTAS = [0, 500, 2000], GENEROS = ['kuduro', 'afrohouse', 'semba', 'kizomba'];
export const TIPOS = [
  { id: 'pe', nome: 'Corrida a pé', desc: 'Uns 130 metros. Ganha quem chegar primeiro', conta: 4, lim: 80, raio: 3.4 },
  { id: 'carro', nome: 'Corrida de carro', desc: 'Daqui até outro bairro, com ou sem carro', conta: 15, lim: 260, raio: 10.5 },
  { id: 'luta', nome: 'Luta amigável', desc: 'Só entre os dois, e ninguém vai para a clínica', conta: 4, lim: 90 },
  { id: 'pioes', nome: 'Piões', desc: 'Um minuto a derrapar. Ganha quem fizer mais pontos', conta: 15, lim: 60 },
  { id: 'salto', nome: 'Salto mais comprido', desc: 'Minuto e meio para o melhor salto', conta: 15, lim: 90 },
  { id: 'danca', nome: 'Batalha de dança', desc: 'A mesma música. Ganha a melhor nota', conta: 4, lim: 95 },
];
const seg = s => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, '0')}`;

export default class Desafio {
  constructor(g) {
    const n = g.n; this.g = g; this.D = null; this.pede = new Map(); this.recusa = new Map(); this.outra = null; this.tv = 0;
    n.recebeDe('ds', (a, x) => this.chega(a, x)); n.ouve('jogadorSaiu', a => this.saiu(a)); for (const e of ['morto', 'detido', 'missao', 'biscate']) n.ouve(e, () => this.larga());
    n.dica({ id: 'desafio', grupo: 'Amigos', titulo: 'Desafios', txt: 'Ao pé de alguém a jogar, <b>E</b> abre as opções: corridas, luta, piões, saltos e dança.', toque: 'Ao pé de alguém a jogar, toca no botão com o nome: corridas, luta, piões, saltos e dança.' });
  }
  carrega() { this.D && this.larga(true); }
  // ---------- Propor e aceitar ----------
  livre() { const g = this.g; return g.rede.on && !this.D && !g.missions.run && !g.n.act && !g.police.level && !g.dying && !g.n.dentro; }
  pode(a) { const e = a?.ds; return !a?.bot && this.livre() && !!a.e && !(e && e.fase >= ACEITA && e.fase <= CORRE) && hypot(a.pos.x - this.g.focus.x, a.pos.z - this.g.focus.z) < 140; }
  escolhe(a) {
    const g = this.g, n = g.n, vai = (t, v) => { n.fechaTudo(); g.resume(); this.propoe(a, t, v); };
    n.menu({ titulo: 'Desafiar', sub: `${a.nome} tem de aceitar`, vivo: true, classe: 'lado', itens: TIPOS.map((t, i) => ({ nome: t.nome, desc: t.desc, fica: true, faz: () => n.menu({ titulo: t.nome, sub: `Contra ${a.nome}. A aposta sai dos dois; quem ganha leva tudo`, vivo: true, classe: 'lado', itens: APOSTAS.map(v => ({ nome: v ? fmtKz(v) : 'Sem aposta', ok: !v || n.tem(v), faz: () => vai(i, v) })) }) })) });
  }
  propoe(a, tipo, aposta = 0) {
    const g = this.g; if (!this.pode(a)) { g.hud.toast(`${a.nome} está longe ou tem outra coisa a fazer`); return false; } const t = TIPOS[tipo], s = t.raio ? this.meta(tipo) : null; if (t.raio && !s) { g.hud.toast('Aqui não há rua para correr. Tentem noutro sítio'); return false; }
    this.outra = null; this.D = { id: Math.random().toString(36).slice(2, 8), a, tipo, t, aposta, fase: PEDE, val: 0, dele: 0, faseD: 0, meu: true, x: s ? s[0] : 0, z: s ? s[1] : 0, fim: agora() + 26000 }; this.publica(); g.hud.toast(`Desafio mandado a ${a.nome}: ${t.nome.toLowerCase()}`, 'bom'); g.audio.ui?.(1); return true;
  }
  aceita(a, p) {
    const g = this.g; this.pede.delete(a.id); if (!this.livre()) return; if (p.aposta && !g.n.tem(p.aposta)) { g.hud.toast(`Não tens ${fmtKz(p.aposta)} para esta aposta`, 'alerta'); return; } this.outra = null;
    this.D = { id: p.id, a, tipo: p.tipo, t: TIPOS[p.tipo], aposta: p.aposta, fase: ACEITA, val: 0, dele: 0, faseD: PEDE, meu: false, x: p.x, z: p.z, fim: agora() + 9000 }; this.publica();
  }
  // Onde acaba a corrida: sempre em cima de uma rua
  meta(tipo) {
    const g = this.g, F = g.focus, R = g.traffic.roads; if (tipo === 1) { const L = Object.values(PLACES).filter(p => { const d = hypot(p.x - F.x, p.z - F.z); return d > 420 && d < 1500; }); for (let i = 0; i < 12 && L.length; i++) { const p = L[floor(random() * L.length)], e = R.nearestEdge(p.x, p.z); if (e && e.d < 60) return [round(e.x), round(e.z)]; } return null; }
    for (let i = 0; i < 30; i++) { const q = random() * 6.283, d = 115 + random() * 40, e = R.nearestEdge(F.x + sin(q) * d, F.z + cos(q) * d); if (!e || e.d > 30) continue; const l = hypot(e.x - F.x, e.z - F.z); if (l > 90 && l < 180 && abs(e.y - g.city.ground(F.x, F.z)) < 6) return [round(e.x), round(e.z)]; } return null;
  }
  publica() { const D = this.D; this.g.n.poe('ds', D ? [D.id, D.a.id, D.tipo, D.aposta, D.fase, round(D.val), D.x, D.z, D.fase === CORRE && D.parte > agora() ? max(0, round((D.parte - agora()) / 50) * 50) : 0] : null); }
  // ---------- O que chega do outro ----------
  chega(a, x) {
    if (!Array.isArray(x)) { a.ds = null; this.pede.delete(a.id); if (this.D?.a === a && this.D.fase < FIM && this.D.faseD >= ACEITA) this.acabou('saiu'); return; } const [id, para, tipo, aposta, fase, val, mx, mz, ms] = x, g = this.g; if (typeof id !== 'string' || id.length > 8 || !TIPOS[tipo] || !APOSTAS.includes(aposta) || ![fase, val, mx, mz, ms].every(Number.isFinite)) return;
    a.ds = { fase }; if (para !== g.rede.eu) return; const D = this.D;
    if (fase === PEDE) { if (g.n.m.papo?.mudos.has(a.id) || agora() < (this.recusa.get(a.id) || 0) || !this.livre() || hypot(a.pos.x - g.focus.x, a.pos.z - g.focus.z) > 200) return; this.pede.set(a.id, { id, tipo, aposta, x: mx, z: mz, a, fim: agora() + 25000 }); this.recusa.set(a.id, agora() + 12000); g.audio.tone?.(520, 780, 0.16, 0.14, 'triangle'); g.hud.toast(`${a.nome} desafia: ${TIPOS[tipo].nome.toLowerCase()}${aposta ? `, ${fmtKz(aposta)}` : ''}`, 'bom'); g.n.ensina('desafio'); return; }
    if (!D || D.a !== a || D.id !== id) return; D.faseD = fase; D.dele = val;
    if (D.meu && D.fase === PEDE && fase === ACEITA) this.arranca(D.t.conta * 1000); else if (!D.meu && D.fase === ACEITA && fase === CORRE) this.arranca(max(1500, min(20000, ms || D.t.conta * 1000))); else if (fase === SAIU && D.fase < FIM) this.acabou('saiu');
  }
  saiu(a) { this.pede.delete(a.id); if (this.D?.a === a) { if (this.D.fase >= CORRE && this.D.fase < SAIU) this.acabou('saiu'); else { this.D = null; this.publica(); } } if (this.outra?.a === a) this.outra = null; }
  // ---------- Decorrer ----------
  arranca(ms) {
    const g = this.g, D = this.D, C = g.n.m.combate; if (D.aposta && !g.n.paga(D.aposta, 'Aposta', true)) { this.larga(); return; } D.pago = D.aposta; D.fase = CORRE; D.parte = agora() + ms; D.n = null; D.foi = false; D.saude = g.player.health;
    if (D.t.raio) { this.marca ||= g.missions.makeMarker('#ffc93c'); this.marca.position.set(D.x, g.city.ground(D.x, D.z), D.z); this.marca.scale.set(D.t.raio * 0.86, 6, D.t.raio * 0.86); this.marca.visible = true; g.setRoute(D.x, D.z); } if (D.t.id === 'luta' && C) { C.treino = D; g.player.health = 100; } g.hud.banner(D.t.nome, `Tu contra ${D.a.nome}${D.aposta ? ` · ${fmtKz(D.aposta * 2)} em jogo` : ''}`); this.publica();
  }
  update(dt) {
    const g = this.g, n = g.n, T = agora(); if (!g.rede.on) { if (this.D) this.larga(true); return; }
    for (const [i, p] of this.pede) { if (T > p.fim || !g.rede.amigos.has(i) || !this.livre()) { this.pede.delete(i); continue; } if (n.accao('desafio', `Aceitar: ${TIPOS[p.tipo].nome.toLowerCase()} contra ${p.a.nome}${p.aposta ? ` (${fmtKz(p.aposta)})` : ''}`, { d: 0.2, tecla: 'G' })) this.aceita(p.a, p); break; }
    const O = this.outra; if (O && !this.D) { if (T > O.fim || !this.pode(O.a)) { if (T > O.fim) this.outra = null; } else if (n.accao('desforra', `Desforra com ${O.a.nome}`, { d: 0.6, tecla: 'G' })) this.propoe(O.a, O.tipo, O.aposta); }
    const D = this.D; if (!D) return; if (D.fase === PEDE || D.fase === ACEITA) { if (T > D.fim) { g.hud.toast(D.meu ? `${D.a.nome} não respondeu ao desafio` : 'O desafio não chegou a começar'); this.D = null; this.publica(); } return; } if (D.fase !== CORRE && D.fase !== FIM) return;
    const s = (T - D.parte) / 1000; if (s < 0) { const k = ceil(-s); if (k !== D.n) { D.n = k; if (k < 4) { g.hud.big(k); g.audio.tone?.(440, 440, 0.12, 0.2, 'square'); } else g.hud.hint(D.tipo === 0 || D.t.id === 'danca' || D.t.id === 'luta' ? `Começa daqui a ${k} segundos.` : `${D.t.nome} em ${k} segundos. Apanha um carro!`, 1.3); } return; }
    if (!D.foi) { D.foi = true; g.hud.big('Já!'); g.audio.tone?.(880, 880, 0.35, 0.2, 'square'); this.salto = null; D.v0 = 0; if (D.t.id === 'danca') this.danca(D); }
    if (D.fase === CORRE) this.mede(D, dt, s); if (this.D !== D) return; if ((this.tv -= dt) < 0) { this.tv = 0.33; if (D.fase === CORRE) this.publica(); this.quadro(D, s); }
    if (D.fase === FIM) { if (D.faseD === FIM) this.acabou(); else if (s > D.t.lim + 14) this.acabou('saiu'); }
  }
  mede(D, dt, s) {
    const g = this.g, p = g.player, k = D.t.id, v = p.car && !p.alheio ? p.car : null;
    if (D.t.raio) { D.val = max(1, hypot(p.pos.x - D.x, p.pos.z - D.z)); if (k === 'pe' && p.car) { g.hud.toast('A pé! Saíste da corrida', 'alerta'); this.fecha(0); return; } if (D.val < D.t.raio && p.st !== 'rag') { this.fecha(round(s * 1000)); return; } if (s > D.t.lim) this.fecha(0); return; }
    if (k === 'luta') { const a = D.a, d = hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z); D.val = max(0, round(p.health)); if (p.health <= 1.5) { this.fecha(0); return; } if (D.faseD === FIM || s > D.t.lim) { this.fecha(D.val); return; } if (d > 26 || p.car) { D.fora = (D.fora || 0) + dt; if (D.fora > 6) this.fecha(0); } else D.fora = 0; return; }
    if (k === 'pioes') { if (v && !v.boat && v.contacts > 1 && v.speed > 7) { const l = abs(atan2(v.vel.x * v.fwd.z - v.vel.z * v.fwd.x, v.vel.dot(v.fwd))); if (l > 0.24 && l < 1.9) D.val += v.speed * dt * l * 1.4; } if (s > D.t.lim) this.fecha(round(D.val)); return; }
    if (k === 'salto') { if (v && !v.boat && !v.voa && v.airT > 0.25) this.salto ||= { x: v.pos.x, z: v.pos.z }; else if (this.salto) { if (v && v.up.y > 0.4) { const d = hypot(v.pos.x - this.salto.x, v.pos.z - this.salto.z); if (d > 4 && d > D.val) { D.val = round(d * 10) / 10; g.hud.toast(`${D.val.toFixed(0)} metros!`, 'bom'); } } this.salto = null; } if (s > D.t.lim && !this.salto) this.fecha(round(D.val * 10)); }
  }
  async danca(D) { const g = this.g, p = g.player, r = await dancar(g, { x: p.pos.x, z: p.pos.z, y: p.pos.y, genero: GENEROS[D.id.charCodeAt(0) % GENEROS.length], titulo: `Contra ${D.a.nome}`, voltas: 6, nivel: 1 }).catch(() => null); if (this.D === D && D.fase === CORRE) this.fecha(r && !r.saiu ? max(1, round(r.nota * 100)) : 0); }
  fecha(val) { const D = this.D; if (!D || D.fase !== CORRE) return; D.fase = FIM; D.val = val; this.publica(); if (this.marca) this.marca.visible = false; if (D.t.raio && !this.g.missions.run) this.g.setRoute(); }
  // ---------- Quadro e resultado ----------
  mostra(D, v, fim) { const k = D.t.id; if (D.t.raio) return fim ? v ? (v / 1000).toFixed(1).replace('.', ',') + ' s' : 'não chegou' : round(v) + ' m'; if (k === 'salto') return round(fim ? v / 10 : v) + ' m'; return k === 'danca' && !fim ? '…' : String(round(v)); }
  quadro(D, s) { const e = $('#race'), F = D.fase === FIM; e.hidden = false; e.textContent = `Tu ${this.mostra(D, D.val, F)}  ·  ${D.a.nome} ${this.mostra(D, D.dele, D.faseD === FIM)}${D.t.id === 'danca' ? '' : `  ·  ${seg(max(0, D.t.raio ? s : D.t.lim - s))}`}`; }
  acabou(motivo) {
    const g = this.g, D = this.D, n = g.n; if (!D) return; const menor = !!D.t.raio, a = D.val, b = D.dele, r = motivo === 'saiu' ? 2 : a === b ? 0 : menor ? (!b || (a && a < b) ? 1 : -1) : a > b ? 1 : -1; this.limpa(D); g.stats.desafios = (g.stats.desafios || 0) + (r > 0 ? 1 : 0);
    if (r === 2) { if (D.pago) n.recebe(D.pago, 'Aposta de volta'); g.hud.toast(`${D.a.nome} saiu do desafio${D.pago ? '. Ficas com a tua aposta' : ''}`); } else if (r === 1) { n.recebe(D.pago ? D.pago * 2 : 300, 'Desafio ganho'); g.audio.success?.(); g.hud.banner('Ganhaste!', `${this.mostra(D, a, true)} contra ${this.mostra(D, b, true)}`, 'bom'); } else if (r === 0) { if (D.pago) n.recebe(D.pago, 'Aposta de volta'); g.hud.banner('Empate', `${this.mostra(D, a, true)} para cada lado`); } else { g.hud.banner(`Ganhou ${D.a.nome}`, `${this.mostra(D, b, true)} contra ${this.mostra(D, a, true)}`); }
    if (r !== 2) this.outra = { a: D.a, tipo: D.tipo, aposta: D.aposta, fim: agora() + 16000 }; n.avisa('desafioAcabou', { tipo: D.t.id, ganhou: r === 1, contra: D.a.nome }); n.daqui(2.5, () => { if (!this.D) this.publica(); });
  }
  limpa(D) { const g = this.g, C = g.n.m.combate, p = g.player; this.D = null; if (this.marca) this.marca.visible = false; if (!g.missions.run) { if (D.t.raio && D.fase >= CORRE) g.setRoute(); g.hud.race(); } if (C?.treino === D) { C.treino = null; if (!g.dying) p.health = max(p.health, min(100, D.saude || 60), 40); } }
  // Sair a meio: o outro fica a saber
  larga(calado) { const D = this.D; if (!D) return; const ia = D.fase === CORRE || D.fase === FIM; D.fase = SAIU; this.publica(); this.limpa(D); D.fase = SAIU; if (ia && !calado) this.g.hud.toast('Saíste do desafio', 'alerta'); if (calado || !this.g.rede.on) this.g.n.poe('ds', null); else this.g.n.daqui(2.5, () => { if (!this.D) this.publica(); }); }
}
