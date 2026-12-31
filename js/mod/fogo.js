// Fogo amigo: quem está a jogar na mesma cidade pode lutar e magoar-se, com murros, armas e carros. Quem dispara diz em quem
// acertou; quem leva confirma que era possível (distância, ritmo, protecção) e é no jogo de quem leva que a vida desce.
// Cada pessoa pode desligar nas Definições: fica sem magoar ninguém e sem ninguém a magoar.
//   entre(a)  atinge(a)  acerta(a, { dano, zona, tipo, x, z, forca, derruba })  noCarro(a, dano)  porQuem()
// Estado (fa): [ligado, vida de 5 em 5, protegido]. Acontecimentos (dn): golpes [para, dano, zona, tipo, x, z, força, derruba] ou 'ko'
// (gr): como acabou um murro ou pontapé, dito por quem o levou: [de quem, efeito, zona, x, z, força] em centésimos
import { ACOES } from '../golpes.js';
import { Tirar } from '../carros/tirada.js';
import { el } from '../nucleo.js';
import { clamp } from '../util.js';
const { hypot, atan2, sin, cos, min, max, round, floor, abs, random } = Math, ZONAS = ['tronco', 'cabeca', 'pernas'], TIPOS = ['bala', 'chumbo', 'carro'], ARMAS = { cassetete: 1.5, chave: 1.4, catana: 2, pau: 1.4 }, EFEITOS = ['bateu', 'esquivado', 'bloqueado', 'contra', 'tonto', 'caiu'], RITMO = 130; // dano por segundo que uma só pessoa pode fazer

export default class Fogo {
  constructor(g) {
    const n = g.n; this.g = g; this.prot = 0; this.L = new Map(); this.tE = this.tb = 0; this.quem = this.ko = null; this.caiu = false; g.opt.fogo ??= true; this.tc = new Tirar(g, this);
    n.recebeDe('fa', (a, x) => { a.fa = Array.isArray(x) ? { on: x[0] === 1, vida: clamp(+x[1] || 0, 0, 100), prot: x[2] === 1 } : null; }); n.recebeDe('dn', (a, ...L) => L[0] === 'ko' ? this.pus(a, L[1], L[2]) : this.leva(a, L), true);
    n.ouve('golpeAmigo', (a, nome, vel, mult, der) => this.golpe(a, nome, vel, mult, der)); n.recebeDe('gr', (a, ...L) => this.reagiu(a, L), true); n.ouve('atropelado', v => { if (v?.remoto) this.quem = { a: v.remoto, t: g.time }; }); n.ouve('morto', () => this.cai()); n.ouve('comeca', () => this.protege(8)); n.ouve('solto', () => this.protege(10));
    n.estilo('fogo', '#nomes p u{position:absolute;left:10px;right:10px;bottom:-6px;height:4px;border-radius:2px;background:rgba(14,20,24,.7);overflow:hidden;text-decoration:none}#nomes p u i{display:block;height:100%;background:var(--salt)}#nomes p.prot{opacity:.6}');
    n.dica({ id: 'fogo', grupo: 'Amigos', titulo: 'Fogo amigo', txt: 'Murros, tiros e carros também magoam os outros jogadores. Para desligar: <b>Definições</b>, «Amigos».' });
  }
  ligado() { return this.g.rede.on && this.g.opt.fogo !== false && this.g.comum?.regra('fogo') !== 0; }
  entre(a) { return this.ligado() && !!a?.fa?.on; } // tem de estar ligado dos dois lados
  atinge(a) { return this.entre(a) && this.g.time >= this.prot; }
  protege(s) { this.prot = this.g.time + s; }
  // ---------- Quem acerta ----------
  acerta(a, o) {
    if (!this.entre(a) || a.fa.prot || this.g.n.m.combate?.treino) return false; if (a.bot) return this.g.n.m.bots.dano(a, o.dano, o.derruba); this.prot = 0; const k = this.L.get(a.id) || { d: 0 }; k.d += o.dano; k.z = max(0, ZONAS.indexOf(o.zona)); k.t = max(0, TIPOS.indexOf(o.tipo)); k.x = o.x; k.y = o.z; k.f = max(k.f || 0, o.forca || 0.5); k.r = max(k.r || 0, o.derruba || 0); this.L.set(a.id, k); return true;
  }
  noCarro(a, dano) { return this.acerta(a, { dano, tipo: 'carro', x: 0, z: 0, forca: 0.5 }); }
  // ---------- Quem leva ----------
  aguenta(a, dano) { const T = this.g.time, B = a.orc ||= { v: RITMO, t: T }; B.v = min(RITMO, B.v + (T - B.t) * RITMO); B.t = T; dano = min(dano, B.v, 80); if (!(dano > 0)) return 0; B.v -= dano; this.quem = { a, t: T }; return dano; }
  leva(a, L) {
    const g = this.g, p = g.player, C = g.n.m.combate; if (!C || C.treino || !this.atinge(a) || g.dying || g.cut || g.n.dentro || hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) > 280) return;
    for (const q of L.slice(0, 4)) { if (!Array.isArray(q) || q[0] !== g.rede.eu || !q.slice(1, 8).every(Number.isFinite)) continue; const dano = this.aguenta(a, q[1]), tipo = TIPOS[q[3]] || 'bala', v = p.car; if (!dano) continue; if (tipo === 'carro') { if (!v || v.remoto) continue; v.health -= dano * 0.35; if (random() < 0.3) C.fereJogador({ dano: dano * 0.6, tipo: 'bala', zona: 'tronco', de: a.pos, forca: 0.5, derruba: 0, autor: a, exacto: true }); continue; } const x = clamp(q[4], -1, 1), z = clamp(q[5], -1, 1); C.fereJogador({ dano, tipo, zona: ZONAS[q[2]] || 'tronco', de: { x: p.pos.x - x * 3, z: p.pos.z - z * 3 }, forca: clamp(q[6], 0, 1.9), derruba: clamp(q[7], 0, 1), autor: a, exacto: true }); }
  }
  // Murro, pontapé ou pancada: conta se chega mesmo cá. Na luta amigável só valem os de quem aceitou
  golpe(a, nome, vel = 1, mult = 1, der = 0) {
    const g = this.g, C = g.n.m.combate, ac = ACOES[nome], tr = C?.treino, vale = () => { const t = C.treino; return t ? t === tr && t.a === a && t.foi && t.fase === 3 : !tr && this.atinge(a) && !g.dying && !g.cut; }; if (!C || !ac?.dano || nome === 'projecta' || !vale() || !(vel > 0)) return; const t = performance.now(); if (t - (a.glT || 0) < 170) return; a.glT = t;
    g.n.daqui((ac.bate || 0.2) / vel, () => { const p = g.player; if (!vale() || !a.b || a.b.rag || p.car) return; const x = p.pos.x - a.pos.x, z = p.pos.z - a.pos.z, d = hypot(x, z), arma = ARMAS[a.fogo?.id] || 1; if (d > (ac.alcance || 0.9) + (arma > 1 ? 1.15 : 0.75) || abs(p.pos.y - a.pos.y) > 1.3 || (x * sin(a.yaw) + z * cos(a.yaw)) / (d || 1) < 0.2) return; const dano = this.aguenta(a, min(34, ac.dano * arma * mult)); if (!dano) return; const forca = min(1.3, (ac.forca || 0.5) * (mult > 1.2 ? 1.2 : 1)); if (!tr) a.lutaT = g.time + 8; const r = C.fereJogador({ dano, tipo: ac.som === 'pontape' ? 'pontape' : arma > 1 ? 'bastao' : 'soco', zona: ac.zona, forca, derruba: max(ac.derruba || 0, der) * (tr ? 0.6 : 1), autor: a, de: a.pos }), ef = g.dying ? 'caiu' : r.efeito === 'bateu' && g.time < (C.tontoJ || 0) ? 'tonto' : r.efeito, i = EFEITOS.indexOf(ef); if (i >= 0) g.n.evento('gr', a.id, i, max(0, ZONAS.indexOf(ac.zona)), round(x / (d || 1) * 100), round(z / (d || 1) * 100), round(forca * 100)); });
  }
  // Como acabou o golpe, no jogo de quem o levou: toda a gente vê o mesmo no corpo dele. Quem bateu já o viu estremecer; falta-lhe a queda ou a guarda que se abriu
  reagiu(a, L) {
    const g = this.g, C = g.n.m.combate, b = a.b, T = g.time, [de, i, z] = L, eu = de === g.rede.eu, q = eu ? null : g.rede.amigos.get(de), ef = EFEITOS[i | 0], zona = ZONAS[z | 0] || 'tronco', x = clamp(+L[3] / 100 || 0, -1, 1), y = clamp(+L[4] / 100 || 0, -1, 1), f = clamp(+L[5] / 100 || 0.5, 0.1, 1.4); if (!C || !b || a.v || (!eu && !q) || !ef) return;
    if (ef === 'caiu') a.puxado = { s: 0, t: T, x: x * (1.2 + f * 1.6), z: y * (1.2 + f * 1.6) }; else if (ef === 'tonto') { a.tontoT = T + 1.1; b.toca('quebra', { cola: 0.06 }); }
    if (eu) { if (!C.vale(a)) return; a.lutaT = T + 8; if (ef === 'contra') C.aberto(); else if (ef === 'esquivado' && C.pr?.alvo === a) C.desfaz(); return; } const P = a.pos; if (ef === 'esquivado') { C.som('vento', 0.6, P); return; } if (ef === 'contra' || ef === 'bloqueado') { C.som('bloqueio', f, P); b.reage?.({ zona: 'tronco', x, z: y, forca: 0.35 + f * 0.3 }); if (ef === 'contra') q.b?.toca('quebra', { cola: 0.06 }); return; }
    C.som(ACOES[q.golpe]?.som === 'pontape' ? 'pontape' : 'soco', f, P); g.fx.pancada?.({ x: P.x, y: P.y + (zona === 'cabeca' ? 1.6 : zona === 'pernas' ? 0.55 : 1.15), z: P.z }, f, x, y); if (ef === 'bateu') C.reaccao(b, a.yaw, zona, x, y, f);
  }
  // ---------- Fora de combate ----------
  // Quem perde contra outro jogador fica uns segundos no chão e levanta-se ali mesmo. À segunda seguida contra a mesma pessoa acorda na clínica, longe dela
  aqui() {
    const g = this.g, n = g.n, p = g.player, a = this.culpado(), T = g.time; if (!a || p.car || p.emb || p.swim || n.dentro || g.missions.run || g.police.level > 0) return false; const antes = a.venceuT; a.venceuT = T; if (T - (antes ?? -999) < 180) { if (!this.avisei) { this.avisei = true; n.daqui(9, () => g.hud.toast('Não queres lutar? Desliga o fogo amigo em Definições')); } return false; }
    g.dying = true; n.fechaTudo(); n.acaba('fim'); p.dropCable(); g.hud.banner(`${a.nome} pôs-te no chão`, 'Já te levantas', 'mau'); g.audio.fail(); n.daqui(0.08, () => { if (p.st === 'foot') p.ragdoll(p.vel.clone().setY(0.6), undefined, { tensao: 0.15, min: 3 }); }); n.daqui(4.2, () => { p.health = max(p.health, 55); p.dmg = 0; g.dying = false; }); return true;
  }
  culpado() { const q = this.quem; return q && this.g.time - q.t < 9 && this.g.rede.amigos.has(q.a.id) ? q.a : null; }
  porQuem() { return this.culpado()?.nome; }
  cai() { const p = this.g.player, a = this.culpado(); if (!a) return; const kz = min(500, floor(max(0, p.money) * 0.05 / 10) * 10); p.money -= kz; this.ko = ['ko', a.id, kz]; }
  pus(a, id, kz) { const g = this.g, T = g.time; if (id !== g.rede.eu || !this.entre(a) || T < (a.koT || 0)) return; a.koT = T + 12; g.stats.vencidos = (g.stats.vencidos || 0) + 1; kz = clamp(round(+kz || 0), 0, 500); if (kz) g.n.recebe(kz, `Tirado a ${a.nome}`); g.hud.toast(`Puseste ${a.nome} fora de combate`, 'bom'); g.n.avisa('venceuJogador', a); }
  // ---------- Ciclo ----------
  // Ao pé de outro jogador, o murro vira-se para quem está à frente
  antes(dt) {
    const g = this.g, p = g.player, I = g.input; const C = g.n.m.combate; if (!g.rede.on || p.car || p.st !== 'foot' || !(I.hit.M0 || I.k.M0 || C?.guardaOn) || g.n.m.armas?.a?.mun || C?.trancado || C?.r) return; let b = null, m = 2.9; for (const a of g.rede.malta()) { if (a.v || !a.b || a.b.rag || !this.entre(a) && g.n.m.combate?.treino?.a !== a) continue; const x = a.pos.x - p.pos.x, z = a.pos.z - p.pos.z, d = hypot(x, z); if (d < m && (x * sin(p.yaw) + z * cos(p.yaw)) / (d || 1) > -0.2) { m = d; b = a; } }
    if (!b) return; for (const e of g.peds.emRedor(p.pos.x, p.pos.z, m, [])) if (e.lu?.hostil) return; const y = atan2(b.pos.x - p.pos.x, b.pos.z - p.pos.z); p.yaw += atan2(sin(y - p.yaw), cos(y - p.yaw)) * min(1, dt * 10);
  }
  update(dt) {
    const g = this.g, n = g.n, T = g.time, p = g.player; this.tc.update(dt); if (!g.rede.on) { if (this.posto) { this.posto = false; n.poe('fa', null); } return; } this.posto = true; if (g.dying) this.caiu = true; else if (this.caiu) { this.caiu = false; this.quem = null; this.protege(10); }
    if (T > this.tE && (this.ko || this.L.size)) { this.tE = T + 0.1; if (this.ko) { n.evento('dn', ...this.ko); this.ko = null; } else { n.evento('dn', ...[...this.L].slice(0, 4).map(([i, k]) => [i, round(k.d * 10) / 10, k.z, k.t, round(k.x * 100) / 100, round(k.y * 100) / 100, round(k.f * 10) / 10, round(k.r * 100) / 100])); this.L.clear(); } }
    if ((this.tb -= dt) > 0) return; this.tb = 0.2; n.poe('fa', [this.ligado() ? 1 : 0, round(clamp(p.health, 0, 100) / 5) * 5, T < this.prot ? 1 : 0]);
    for (const a of g.rede.malta()) { const on = this.entre(a) && (a.fa.vida < 100 || T < (a.lutaT ?? -9)), w = on ? a.fa.vida : -1, pr = this.entre(a) && a.fa.prot; if (a.barW !== w) { a.barW = w; if (on && !a.bar) { a.bar = el('u'); a.bar.append(el('i')); a.etq.append(a.bar); } if (a.bar) { a.bar.hidden = !on; if (on) a.bar.firstChild.style.width = w + '%'; } if (on && !this.dito) { this.dito = true; n.ensina('fogo'); } } if (a.prV !== pr) { a.prV = pr; a.etq?.classList.toggle('prot', !!pr); } }
  }
}
