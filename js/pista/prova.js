// Uma prova da Liga das Ruas, do momento em que se entra na grelha até ao quadro dos resultados. Três maneiras de correr no mesmo circuito:
// corrida (rivais e voltas), eliminação (de tantos em tantos segundos sai quem for em último) e contra o relógio (só tu e o teu fantasma).
// Quem joga ao mesmo tempo noutro lado e esperou na mesma grelha parte com as mesmas luzes; os rivais são de quem abriu a grelha, e os outros
// vêem-nos pela rua partilhada (js/mod/juntos.js).
import * as THREE from 'three';
import { Vehicle, angMax } from '../vehicle.js';
import { coresDe } from '../carros/modelos.js';
import { clamp, damp } from '../util.js';
import { leve } from '../ficheiros.js';
import { el } from '../nucleo.js';
import { dura, mede, ponto, relogio, situa } from './tracado.js';
import { Piloto } from './piloto.js';
import { PilotoMota, mota, pegaMota } from './motas.js';
import { DuasRodas } from '../veiculos/duasrodas.js';
import { Fantasma, Grava, Linha, guardaFantasma, leFantasma } from './guia.js';
import { CLASSES, RIVAIS, afina, classe, escolhe, fala, forca, metas, pegaDe } from './rivais.js';
const { abs, min, max, hypot, floor, ceil, round, random, sin, cos, atan2 } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const MODOS = { corrida: 'Corrida', elimina: 'Eliminação', relogio: 'Contra o relógio' }, MEDALHA = ['ouro', 'prata', 'bronze'];
const APRESENTA = 3.4, LUZES = 3.6, FOLGA = [0, 0.86, 0.93, 1], EMPRESTA = ['hatch', 'cupe', 'rua'], CASA = ['hatch', 'cupe', 'super'], EMPRESTA_M = ['mota', 'rapida', 'rapida'];
const CAPS = ['#f4efe2', '#1b2430', '#e6b325', '#c8321f', '#2f8f6a', '#f0652f', '#3a63b8'];
const CSS = `#liga{position:absolute;left:22px;top:16px;display:grid;grid-template-columns:auto 1fr;gap:2px 12px;align-items:center;padding:8px 14px 9px;border-radius:6px;background:rgba(14,20,24,.7);color:#f7f1e3;font:600 17px/1.25 var(--ui);font-variant-numeric:tabular-nums;min-width:196px}
#hud:has(#liga) #mostrador:not(.aberto){opacity:0}
#liga>b{grid-row:span 2;font-size:44px;line-height:.95;letter-spacing:-1px}#liga>b small{font-size:.42em;font-weight:700;opacity:.75;letter-spacing:0;margin-left:3px}#liga em{font-style:normal;color:#ffd08a}#liga .bom{color:#6fe0a0}#liga .mau{color:#ff9d86}
#liga ol{grid-column:1/-1;margin:6px 0 0;padding:6px 0 0;list-style:none;border-top:1px solid rgba(247,241,227,.18);font-size:15px}#liga li{display:flex;justify-content:space-between;gap:14px;opacity:.82}#liga li.eu{opacity:1;color:#ffd08a}#liga li.fora{opacity:.4;text-decoration:line-through}
#liga i{grid-column:1/-1;height:5px;border-radius:3px;background:rgba(247,241,227,.2);overflow:hidden;margin-top:4px}#liga i u{display:block;height:100%;background:#36c5d8}
.toque #liga{left:var(--lx);top:var(--ly);padding:4px 10px 6px;font-size:14px;min-width:0;border-radius:10px;gap:0 9px}.toque #liga>b{font-size:30px}.toque #liga ol{display:none}.toque #liga i{height:4px;margin-top:2px}.cena #liga,.menu #liga,.cine:not(.toque) #liga{visibility:hidden}`;

export class Prova {
  // o: { modo, nivel 1–3, v: o carro de quem joga (sem ele, um emprestado), espera: segundos à espera da malta, S e host: entrar na grelha de outra pessoa }
  constructor(L, P, arco, o) {
    this.L = L; this.g = L.g; this.n = L.g.n; this.P = P; this.def = P.def; this.motas = !!P.def.motas; this.arco = arco; this.modo = o.modo; this.nivel = o.nivel || 1; this.v = o.v || null; this.emp = !o.v; this.host = o.host || null; this.espera = o.espera || 0; this.junta = !!(o.host || o.espera); this.S0 = o.S; this.voltas = o.modo === 'relogio' || !P.fecha ? 1 : P.def.voltas; this.meta = P.def.meta || (P.fecha ? P.L * this.voltas : P.L - 45); this.rival = o.rival; this.empresta = o.empresta; this.dois = !!P.def.arranque; this.C = []; this.eu = { nome: this.n.nome(), eu: true, m: 0, fim: 0 }; this.eu.volta = 0; this.st = 'poe'; this.t = 0; this.hT = 0; this.cT = 0; this.fT = 14; this.fora = 0; this.n.estilo('liga', CSS); this.caixa = el('div'); this.caixa.id = 'liga'; this.caixa.hidden = true; document.querySelector('#hud')?.append(this.caixa);
  }
  get rel() { return this.junta ? this.g.comum.agora / 1000 : this.g.time; }
  comeca() { const g = this.g; if (!this.n.comeca('corrida', m => this.fecha(m))) return false; g.missions.endTaxi?.(); g.player.preso = true; g.player.grelha = true; g.fade(1); return true; }

  // ---------- A grelha ----------
  // Lugar k, contado da frente: um de cada lado, desencontrados, medidos a partir do meio da rua
  lugar(k) { const P = this.P; if (this.dois) { /* lado a lado, com o nariz no risco */ const p = ponto(P, -3.1), o = k ? 2.6 : -2.6; return { x: p.x + p.tz * o, z: p.z - p.tx * o, yaw: p.yaw }; } const p = ponto(P, -(6 + k * 5.4)), i = p.i, lc = (P.x[i] - P.cx[i]) * P.tz[i] - (P.z[i] - P.cz[i]) * P.tx[i], o = (k % 2 ? -1 : 1) * min(2.4, P.w[i] * 0.55) - lc; return { x: p.x + p.tz * o, z: p.z - p.tx * o, yaw: p.yaw }; }
  alto(x, z) { const g = this.g, y = g.city.ground(x, z), h = g.phys.cast(x, y + 3, z, 0, -1, 0, 6); return (h ? y + 3 - h.timeOfImpact : y) + 0.07; }
  poe() {
    const g = this.g, p = g.player, P = this.P, juntos = this.modo === 'corrida' && this.junta; g.fechada = true; /* a rua fecha: nem trânsito nem motas */ for (const v of [...g.vehicles]) { const a = v.ai; if (a && v.driver === a && !a.sombra && !v.keep && (a.mode === 'traffic' || a.mode === 'panic')) { a.larga(); v.remove(); } } g.traffic.fluxo.limpa(); for (const m of [...g.vida.motas]) if (m.sombra) g.juntos?.semMota(m); else m.remove();
    for (let d = 2; d < 60; d += 8) { const o = ponto(P, -d); g.traffic.desocupa(o.x, o.z, 8); }
    let v = this.v; const motas = this.motas; if (!v) { const k = motas ? EMPRESTA_M[this.modo === 'relogio' ? (this.L.clm ?? 4) - 3 : this.nivel - 1] : this.empresta || P.def.pista || (P.def.linha && this.L.qual ? CASA[this.L.cla] : EMPRESTA[this.modo === 'relogio' ? max(0, this.L.cl ?? 0) : this.nivel - 1]), q = this.lugar(0), p0 = V(q.x, this.alto(q.x, q.z), q.z); if (motas) v = new DuasRodas(g, k, p0, q.yaw, ['#c8321f', '#174f9c', '#e6b325'][floor(random() * 3)]); else { const c = coresDe(k); v = new Vehicle(g, k, c[floor(random() * c.length)], p0, q.yaw, { dirt: 0 }); } this.v = v; v.keep = v.daLiga = true; } v.liga = true; this.f = forca(v); this.cl = classe(v);
    const quantos = this.dois ? 1 : this.modo === 'relogio' || this.host || (juntos && !g.juntos?.on) ? 0 : juntos ? 2 : g.tel || leve(g.Q) ? 3 : g.Q.cars < 14 ? 4 : 5, R = this.rival ? [this.rival] : quantos ? escolhe(this.nivel, quantos) : [], n = R.length, meu = juntos ? this.vaga() : this.modo === 'elimina' ? n >> 1 : n; this.gr = meu;
    let k = 0; for (const r of R) { while (k === meu || juntos && k < 4) k++; const q = this.lugar(k++), p0 = V(q.x, this.alto(q.x, q.z), q.z), u = motas ? mota(g, CLASSES[this.cl].tipo, r, k, p0, q.yaw) : new Vehicle(g, r.carro[this.cl] || CLASSES[this.cl].tipo, r.cor, p0, q.yaw, { full: true, goma: this.cl === 2 ? 1.42 : 1.3 /* nas máquinas, tanta goma como quem joga */, dirt: 0.05 }); u.keep = u.tough = u.liga = true; if (!motas) { u.corCap = CAPS[k % CAPS.length]; u.tune = r.tune ? r.tune(u.S, this.f) : afina(u.S, this.f, this.nivel); u.cond = { pele: 0, roupa: 0, P: { look: r.look[0], v: r.look[1], escala: 1 } }; } const a = new (motas ? PilotoMota : Piloto)(g.traffic, u, P, { ...r, arte: r.arte * FOLGA[this.nivel] }); if (this.dois) { a.manha = a.lado = -2.6; a.recta = true; } this.C.push({ nome: r.nome, r, v: u, a, m: a.m, fim: 0 }); }
    this.C.push(this.eu); const l = this.lugar(meu), y = this.alto(l.x, l.z); if (v.cable) p.dropCable(); if (p.car && p.car !== v) this.arruma(p.car); if (this.emp) v.repair?.(); v.teleport(l.x, y, l.z, l.yaw); if (p.car !== v) { p.place(l.x + 1.2, y + 0.3, l.z, 0); (g.told ||= {}).car = 1; p.enter(v, true); } p.preso = false; p.cam.yaw = l.yaw; p.cam.pitch = 0.18; situa(P, this.eu, l.x, l.z); v.nitro = 1; v.ctl.hand = 1;
    if (this.modo === 'relogio') { this.metas = metas(dura, P, this.cl); const f = leFantasma(this.chave); if (f) { this.fan = new Fantasma(g, f); this.preve(f); } this.grava = new Grava(); this.melhor = this.L.tempo(this.def.id, this.cl); } if (this.modo === 'elimina') this.cada = clamp(round(P.L / 24), 16, 28);
    this.linha = new Linha(g, P, motas ? pegaMota(v.S) * 0.95 : pegaDe(v.S.mu, this.cl === 2 ? 1.5 : 1.36, v.S.pista ? 1.9 : 1.42) * (v.S.pista === 'monolugar' ? 1.14 : 0.98)); g.linha = () => this.trecho(); this.aT = 0; this.S = this.host ? this.S0 : this.rel + (this.espera || APRESENTA + LUZES); this.st = 'mostra'; this.t = 0; { const h = document.querySelector('#hint'); if (h) h.hidden = true; } this.conta0 = this.S - this.rel; if (!this.junta || this.conta0 > 7) this.apresenta(l); g.fade(0); g.hud.banner(this.def.nome, this.modo === 'relogio' ? `${MODOS.relogio} · ouro ${relogio(this.metas[0])}` : this.modo === 'elimina' ? `Eliminação · sai um de ${this.cada} em ${this.cada} segundos` : this.dois ? `${this.meta} metros contra ${this.rival.nome}` : `${this.voltas > 1 ? this.voltas + ' voltas · ' : ''}${(this.meta / 1000).toFixed(1).replace('.', ',')} km`); this.publica();
  }
  // O carro em que se chegou fica à espera fora da pista: no autódromo, no pátio das boxes
  arruma(c) { const g = this.g, P = this.P; if (this.L.arruma) return this.L.arruma(c); if (!c.wheels || c.boat) return; for (const d of [7, 11, 16, -7, -11, -16]) { const q = P.def.linha ? { x: 1514 + abs(d), z: P.cz[0] + d * 2, yaw: 0 } : ponto(P, 6, (d > 0 ? P.w[0] : -P.w[0]) + d), z = g.city.acha(q.x, q.z, 2.4, 12, 0.5); if (!z || this.L.naPista(P, z.x, z.z, 2.5)) continue; c.teleport(z.x, this.alto(z.x, z.z) + 0.1, z.z, q.yaw); c.ctl.hand = 1; c.ctl.throttle = 0; return; } }
  // A câmara passa pela grelha antes de ir para trás do carro
  apresenta(l) {
    const g = this.g, n = this.n, P = this.P, t0 = g.time, y = P.y[0], yaw = l.yaw, look = V(0, 0, 0), dura = this.junta ? 5 : APRESENTA; const f = n.vista = (c) => { const u = (g.time - t0) / dura; if (u >= 1 || this.st === 'fim' || g.menuOpen) { if (n.vista === f) n.vista = null; g.player.cam.yaw = yaw; return; } const s = u * u * (3 - 2 * u), lado = 6.9 - s * 0.5, d = 11 - s * (this.C.length * 5.4 + 10), q = ponto(P, d, 0, {}); c.position.set(q.x + q.tz * lado, y + 1.35 + s * 1.6, q.z - q.tx * lado); const e = ponto(P, d - 8 + s * 6, -1.2, {}); look.set(e.x, y + 0.8, e.z); c.lookAt(look); };
    const r = this.C.filter(c => c.r); if (r.length) { const q = r.find(c => c.nome === 'Nádia Relâmpago') || r[floor(random() * r.length)]; g.hud.diz(q.nome, fala(q.r, 'antes'), 3.2); }
  }
  get chave() { return this.def.id + CLASSES[this.cl].id; }
  // Em que segundo ia o fantasma em cada metro, para se saber quanto se leva de avanço
  preve(f) { const P = this.P, q = {}, M = this.fm = []; for (let i = 0; i < f.p.length; i += 3) { const x = f.p[i] / 10, z = f.p[i + 1] / 10; i ? mede(P, q, x, z) : situa(P, q, x, z); M.push(max(q.m, M[M.length - 1] ?? -99)); } this.fi = 0; }
  avanco(m, T) { const M = this.fm; if (!M) return null; while (this.fi < M.length - 1 && M[this.fi + 1] < m) this.fi++; const a = M[this.fi], b = M[this.fi + 1] ?? a + 1; return T - (this.fi + clamp((m - a) / (b - a || 1), 0, 1)) * 0.25; }

  // ---------- Quem mais está na mesma grelha ----------
  pares() { return this.junta ? this.L.pares(this.def.id).filter(q => !this.S || abs(q.S - this.S) < 0.6) : []; }
  vaga() { const T = new Set(this.L.pares(this.def.id).filter(q => abs(q.S - (this.S0 ?? -1)) < 0.6).map(q => q.gr)); let k = 0; while (T.has(k)) k++; return min(k, 7); }
  publica() { if (!this.junta || this.st === 'fim2') return this.n.poe('cr', null); const I = this.C.filter(c => c.r); this.n.poe('cr', [this.L.indice(this.def.id), round(this.S * 10) / 10, round(this.eu.m), round(this.eu.fim * 10), this.gr, this.host ? 0 : 1, this.nivel, I.map(c => RIVAIS.indexOf(c.r)), I.map(c => round(c.m)), I.map(c => round(c.fim * 10))]); }
  // O que os outros dizem de si, e o que quem abriu a grelha diz dos rivais
  ouve() {
    const Q = this.pares(), ja = new Set(); for (const q of Q) { let c = this.C.find(c => c.id === q.a.id); if (!c) this.C.push(c = { id: q.a.id, am: q.a, nome: q.a.nome, m: 0, fim: 0 }); c.m = q.m; c.fim = q.fim; ja.add(c); if (this.host && q.host) q.R.forEach((r, i) => { const R = RIVAIS[r]; if (!R) return; let e = this.C.find(x => x.longe && x.nome === R.nome); if (!e) this.C.push(e = { nome: R.nome, longe: true, m: 0, fim: 0 }); e.m = q.Rm[i] || 0; e.fim = (q.Rf[i] || 0) / 10; ja.add(e); }); }
    for (const c of this.C) if ((c.am || c.longe) && !ja.has(c) && !c.fim) c.sumiu = (c.sumiu || 0) + 1; this.C = this.C.filter(c => !(c.sumiu > 20)); for (const c of ja) c.sumiu = 0;
  }

  // ---------- Cada passo ----------
  update(dt) {
    const g = this.g, n = this.n, v = this.v, p = g.player, H = g.hud; this.t += dt; if (this.st === 'poe') { p.preso = true; if (this.t > 0.5) this.poe(); return; }
    if (this.st === 'fim' || this.st === 'fim2') return this.arrefece(dt); if (v.removed || v.dead) return n.acaba('carro');
    if (p.car !== v) { if ((this.sem = (this.sem || 0) + dt) > 0.8 && !this.avisou) { this.avisou = true; H.objective(this.motas ? 'Volta para a mota' : 'Volta para o carro', 'Corrida'); } if (this.sem > (this.motas ? 20 : 10)) return n.acaba('largou'); /* quem caiu da mota não tem de ir a pé atrás dela */ if (this.motas && this.sem > 1.4 && p.st === 'foot' && !p.b.rag && n.accao('pista', 'Voltar à mota', { d: -4 })) { v.levanta?.(); this.volta(); p.enter(v, true); } } else { if (this.avisou) { this.avisou = false; H.objective(''); } this.sem = 0; }
    if (n.accao('tr:des', 'Desistir', { tecla: 'T', d: 30 })) return n.acaba('desistiu'); if (this.junta && (this.pT = (this.pT || 0) - dt) < 0) { this.pT = 0.5; this.ouve(); this.publica(); }
    const f = this.S - this.rel, w = mede(this.P, this.eu, v.pos.x, v.pos.z); this.linha.passa(this.eu.s, v.speed, g.rumo?.on !== false && this.st === 'corre' && !this.dois); v.corre = this.st === 'corre';
    if (this.st === 'mostra') {
      const c = v.ctl, k = ceil(f), gas = g.input.throttle; if (gas > 0.3) this.pe ??= f; else this.pe = undefined; c.throttle = c.steer = 0; c.brake = 0; c.hand = 1; if (k !== this.nn) { this.nn = k; if (k > 0 && k < 4) { H.semTitulo?.(); this.arco?.luz(4 - k); H.big(String(k), 'alto'); g.audio.tone?.(440, 440, 0.16, 0.2, 'square'); } else if (k > 4 && this.espera) { const o = this.pares().length; this.escreve(null, `Parte daqui a ${k} s`, o ? `${o + 1} na grelha` : 'À espera da malta'); } } if (f > 0) return; this.parte(); return;
    }
    for (const q of this.C) if (q.a) { if (q.a.para && !q.fora && !q.fim && -f > q.sai) { q.a.para = false; q.a.arranque = 1.1; } q.m = q.a.m; if (q.v.dead && !q.fora) q.fora = true; if (!q.fora) this.anima(q, dt); } this.vento(dt); if (p.car === v) { this.manobra(dt); if (this.dois) this.direito(v, w); } this.T = -f; if (this.pat > 0) { this.pat -= dt; v.ctl.throttle = min(v.ctl.throttle, 0.3); }
    if (this.grava) this.grava.passa(this.T, v); if (this.fan) this.fan.passa(this.T); if (this.modo === 'elimina') this.corta(); this.rumo(dt, w); for (const q of this.C) if (q.a && !q.fim && !q.fora && this.modo !== 'elimina' && q.m >= this.meta) { q.fim = this.T; q.a.limite = 14; if (!this.P.fecha) q.a.para = true; }
    if (this.st === 'corre' && this.modo !== 'elimina' && this.eu.m >= this.meta) return this.chega(this.T); if ((this.hT -= dt) < 0) { this.hT = 0.12; this.mostra(); }
  }
  parte() {
    const g = this.g, H = g.hud, v = this.v; this.st = 'corre'; this.T = 0; if (this.n.vista) this.n.vista = null; H.semTitulo?.(); H.big('Vai!', 'alto'); g.player.grelha = false; this.arco?.luz(4); g.audio.tone?.(880, 880, 0.42, 0.22, 'square'); v.ctl.hand = 0; for (const q of this.C) if (q.a) q.sai = 0.05 + random() * 0.4; this.lug = 0;
    /* arranque: quem carrega no acelerador mesmo antes do verde sai disparado; quem já lá estava há muito fica a patinar */ if (this.pe !== undefined) { if (this.pe < 0.45) { const m = v.body.mass(), w = v.fwd; v.body.applyImpulse({ x: w.x * m * 3.6, y: 0, z: w.z * m * 3.6 }, true); this.faz('Arranque perfeito'); this.perfeito = true; } else if (this.pe > 1.1) { this.pat = 0.8; this.faz('Rodas a patinar'); if (!g.input.touch.on) H.toast('Carrega no acelerador só no fim da contagem'); } } this.publica();
  }
  // Cada rival anda um bocadinho mais ou menos conforme a distância a quem joga; e fala, de vez em quando, ao passar
  anima(q, dt) {
    const d = q.m - this.eu.m, a = q.a; a.fio = this.modo === 'elimina' || this.nivel < 3 ? clamp(1 - (d > 0 ? max(0, d - 35) / 260 : (d + 25 < 0 ? (d + 25) / 420 : 0)), [0, 0.86, 0.92, 0.96][this.nivel], 1.1) : clamp(1 - (d > 60 ? (d - 60) / 700 : d < -40 ? (d + 40) / 500 : 0), 0.95, 1.07);
    const f = d > 0; if (q.f !== undefined && f !== q.f && this.g.time - (this.fala || 0) > 22 && this.T > 6 && abs(d) < 12 && f) { this.fala = this.g.time; this.g.hud.diz(q.nome, fala(q.r, 'passa'), 2.4); } q.f = f;
  }
  // Cone de ar: colado atrás de outro carro, empurra-se menos vento e o nitro volta mais depressa
  vento(dt) {
    const L = this.C.filter(q => (q.v || q.eu || q.am) && !q.fora); for (const q of L) { const v = q.eu ? this.v : q.v; if (!v) continue; let k = 0; if (v.speed > 17) for (const o of L) { const u = o.eu ? this.v : o.v || o.am?.v; if (!u?.pos || u === v || !u.fwd) continue; const x = u.pos.x - v.pos.x, z = u.pos.z - v.pos.z, a = x * v.fwd.x + z * v.fwd.z, l = abs(x * v.fwd.z - z * v.fwd.x); if (a > 3.5 && a < 24 && l < 1.5 && u.fwd.x * v.fwd.x + u.fwd.z * v.fwd.z > 0.93) k = max(k, clamp((24 - a) / 14, 0, 1)); } v.cone = damp(v.cone || 0, k, k > (v.cone || 0) ? 2.4 : 3.5, dt); if (v.cone > 0.4) v.nitro = min(1, v.nitro + dt * 0.09 * v.cone); }
  }
  // Conduzir com estilo enche o nitro: derrapar, passar rente a outro carro e ganhar lugares. O que se fez lê-se no quadro da prova, sem avisos no meio da pista
  manobra(dt) {
    const g = this.g, v = this.v, sp = v.speed, be = abs(atan2(v.vel.x * v.fwd.z - v.vel.z * v.fwd.x, max(0.1, v.fwdSpeed))), D = this.der ||= { m: 0, t: 0 }; if (this.feito && g.time > this.feito[1]) this.feito = null;
    if (sp > 11 && v.fwdSpeed > 7 && be > 0.19 && be < 1.35 && v.up.y > 0.6 && !(this.fora > 0)) { D.m += sp * dt; D.t = 0.5; v.nitro = min(1, v.nitro + dt * (0.14 + 0.16 * clamp((be - 0.19) / 0.4, 0, 1))); } else if (D.t > 0 && (D.t -= dt) <= 0) { if (D.m > 18) this.faz(`Derrapagem de ${round(D.m)} m`); D.m = 0; }
    const i = this.ordem().indexOf(this.eu) + 1; if (this.lug && i < this.lug && this.T > 4 && sp > 8) { v.nitro = min(1, v.nitro + 0.16); this.faz('Ultrapassagem!'); } this.lug = i;
    for (const q of this.C) { const u = q.v || q.am?.v; if (!u?.pos || !u.fwd || u === v) continue; const x = u.pos.x - v.pos.x, z = u.pos.z - v.pos.z, a = abs(x * v.fwd.x + z * v.fwd.z), l = abs(x * v.fwd.z - z * v.fwd.x), r = (v.S.W + (u.S?.W || 0.8)) / 2; if (a < 1.6 && l < r + 0.75 && l > r * 0.9 && sp > 14 && abs(sp - (u.speed || 0)) > 2.5 && !(q.rente > g.time)) { q.rente = g.time + 4; v.nitro = min(1, v.nitro + 0.1); this.faz('Passou rente!'); } }
  }
  // No arranque a dois, quem não mexe no volante segue direito pela sua faixa: o que conta é o acelerador e o nitro
  direito(v, w) { const sp = max(0, v.fwdSpeed); if (abs(v.ctl.steer) > 0.08 || sp < 2) return; const A = ponto(this.P, w.s + 9 + sp * 0.5, 2.6, this.qd ||= {}), dx = A.x - v.pos.x, dz = A.z - v.pos.z, al = atan2(dx * v.fwd.z - dz * v.fwd.x, dx * v.fwd.x + dz * v.fwd.z); v.ctl.steer = clamp(atan2(2 * (v.S.zf - v.S.zr) * sin(al), hypot(dx, dz) || 1) / angMax(sp), -0.35, 0.35); }
  faz(t) { this.feito = [t, this.g.time + 1.7]; }
  ordem() { return [...this.C].sort((a, b) => (a.fora || 0) - (b.fora || 0) || (a.fora ? b.saiu - a.saiu : 0) || (a.fim && b.fim ? a.fim - b.fim : a.fim ? -1 : b.fim ? 1 : b.m - a.m)); }
  // Eliminação: o relógio chega ao fim e sai quem vai em último
  corta() {
    const V = this.C.filter(q => !q.fora), f = this.cada * (this.C.length - V.length + 1) + 8 - this.T; this.falta = f; if (f < 5.05 && ceil(f) !== this.tic) { this.tic = ceil(f); if (this.tic > 0) this.g.audio.tone?.(620, 620, 0.09, 0.14, 'square'); } if (f > 0) return; const u = V.sort((a, b) => a.m - b.m)[0]; u.fora = true; u.saiu = this.T; this.tic = 0;
    if (u.eu) return this.chega(this.T); u.a.para = true; u.v.hazard = true; this.g.hud.toast(`${u.nome} sai da prova`); this.g.audio.tone?.(300, 180, 0.3, 0.14, 'square'); if (V.length === 2) this.chega(this.T);
  }
  // Fora da pista, preso, virado ou ao contrário
  rumo(dt, w) {
    const g = this.g, v = this.v, P = this.P, i = w.i, c = v.fwd.x * P.tx[i] + v.fwd.z * P.tz[i], longe = w.d > P.w[i] + 9; this.contra = c < -0.35 && v.fwdSpeed > 4 ? (this.contra || 0) + dt : 0; if (this.contra > 1.3 && g.time - (this.ct || 0) > 2.6) { this.ct = g.time; g.hud.big('Sentido contrário', 'alto'); }
    this.fora = longe || v.up.y < 0.3 || v.caida || v.speed < 0.8 && this.T > 4 ? this.fora + dt : 0; if (this.fora > 1.6 && this.n.accao('pista', 'Voltar à pista', { d: -4 })) this.volta();
    /* os que já saíram e os que ficaram para trás não estorvam: somem-se quando ninguém os vê */ for (const q of this.C) if (q.a && q.fora && !q.v.removed && this.T - (q.saiu || 0) > 2.5 && (!g.traffic.visible(q.v.pos.x, q.v.pos.y, q.v.pos.z) || hypot(q.v.pos.x - v.pos.x, q.v.pos.z - v.pos.z) > 120)) q.v.remove();
  }
  volta() { const v = this.v, P = this.P, p = ponto(P, this.eu.s, 0); let l = 0; for (const u of this.g.vehicles) if (u !== v && hypot(u.pos.x - p.x, u.pos.z - p.z) < 5) l = 3; const q = ponto(P, this.eu.s, l), h = v.health; v.teleport(q.x, P.y[q.i] + 0.15, q.z, q.yaw); v.health = h; this.fora = 0; this.g.player.cam.yaw = q.yaw; this.g.audio.ui?.(1); }

  // ---------- O que se vê ----------
  // No mapa, a linha da pista: a volta toda no princípio, depois o que falta até lá à frente
  trecho() { if (this.g.time < this.aT) return this.Lm; this.aT = this.g.time + 0.5; const P = this.P, o = []; for (let i = 0; i <= P.n; i += 3) { const j = P.i_(i); o.push([P.x[j], P.z[j]]); } return this.Lm = o; }
  escreve(pos, a, b, lista, bar) { const e = this.caixa; e.hidden = false; e.textContent = ''; const h = el('b'); if (pos) { h.append(`${pos[0]}.º`, el('small', '', `de ${pos[1]}`)); e.append(h); } const s = el('span', '', a), t = el('span', b?.[1] || '', typeof b === 'string' ? b : b?.[0] || ''); if (!pos) s.style.gridColumn = t.style.gridColumn = '1/-1'; e.append(s, t); if (bar !== undefined) { const i = el('i'), u = el('u'); u.style.width = `${round(clamp(bar, 0, 1) * 100)}%`; i.append(u); e.append(i); } if (lista) { const l = el('ol'); for (const q of lista) { const x = el('li', q.eu ? 'eu' : q.fora ? 'fora' : ''); x.append(el('span', '', q.nome), el('span', '', q.d)); l.append(x); } e.append(l); } }
  mostra() {
    const T = this.T, m = this.eu.m, v = this.v; if (this.modo === 'relogio') { const d = this.avanco(m, T), i = this.metas.findIndex(l => T <= l); return this.escreve(null, relogio(T), d !== null ? [`${d < 0 ? '−' : '+'}${abs(d).toFixed(1).replace('.', ',')} s`, d < 0 ? 'bom' : 'mau'] : i < 0 ? 'Só para acabar' : `${MEDALHA[i][0].toUpperCase() + MEDALHA[i].slice(1)} até ${relogio(this.metas[i])}`, null, m / this.meta); }
    const O = this.ordem(), i = O.indexOf(this.eu), vivos = O.filter(q => !q.fora).length, vm = max(9, v.speed), L = O.map(q => ({ nome: q.nome, eu: q.eu, fora: q.fora, d: q.fora ? '' : q === this.eu ? '' : q.fim ? relogio(q.fim) : `${q.m > m ? '−' : '+'}${(abs(q.m - m) / vm).toFixed(1).replace('.', ',')}` }));
    if (this.modo === 'elimina') return this.escreve([i + 1, vivos], `Sai o último em ${max(0, ceil(this.falta))} s`, i === vivos - 1 ? ['És tu, acelera!', 'mau'] : relogio(T).slice(0, -2), L, this.falta / this.cada);
    this.escreve([i + 1, O.length], this.voltas > 1 ? `Volta ${clamp(floor(m / this.P.L) + 1, 1, this.voltas)} de ${this.voltas}` : this.dois ? `${max(0, round((this.meta - m) / 10) * 10)} m` : `${max(0, (this.meta - m) / 1000).toFixed(1).replace('.', ',')} km`, this.der?.m > 12 ? [`Derrapagem · ${round(this.der.m)} m`, 'bom'] : this.feito ? [this.feito[0], 'bom'] : v.cone > 0.5 ? ['Cone de ar', 'bom'] : relogio(T).slice(0, -2), L, m / this.meta);
  }

  // ---------- A chegada ----------
  chega(T) {
    const g = this.g, n = this.n, e = this.eu; this.st = 'fim'; this.t = 0; this.T = T; if (document.body.classList.contains('toque')) this.caixa.hidden = true; /* no telemóvel, o letreiro do fim aparece no mesmo sítio */ if (this.modo !== 'elimina') { e.fim = T; e.m = this.meta; } this.publica();
    /* os que ainda vêm a caminho: o tempo que vão levar a este andar */ const O = this.ordem(); this.pos = O.indexOf(e) + 1; this.tot = O.length; for (const q of this.C) if (!q.fim && !q.fora && !q.eu) q.vai = T + max(0.3, (this.meta - q.m) / max(8, this.dois ? q.v.speed * 1.05 : q.m / T)); this.quadro = O.map(q => [q.nome, this.modo === 'elimina' ? (q.fora ? relogio(q.saiu) : 'Até ao fim') : q.fim || q.vai ? relogio(q.fim || q.vai) : 'Não acabou', q.eu]);
    this.res = this.L.regista(this); const bom = this.modo === 'relogio' ? this.res.med >= 0 || this.res.rec : this.pos <= 3; g.hud.banner(this.res.t, this.res.d, bom ? 'bom' : ''); bom ? g.audio.success?.() : g.audio.tone?.(420, 300, 0.4, 0.14, 'triangle'); if (this.pos === 1 && this.modo !== 'relogio' || bom && this.modo === 'relogio') this.confete(); const r = O.find(q => q.r && (this.pos === 1 ? q !== e : true)); if (r && this.modo !== 'relogio') n.daqui(1, () => g.hud.diz(r.nome, fala(r.r, this.pos === 1 ? 'perde' : 'ganha'), 3.4));
    /* o carro segue sozinho e abranda, para ninguém dar com a parede a olhar para o resultado */ const v = this.v, d = v.driver, a = v.ai; this.auto = new (this.motas ? PilotoMota : Piloto)(g.traffic, v, this.P, { arte: 0.7, nitro: 0, falha: 1e9 }); v.driver = d; v.ai = a; this.auto.para = false; this.auto.limite = max(12, v.speed * 0.8);
  }
  arrefece(dt) {
    const g = this.g, v = this.v; if (!v.dead && !v.removed && g.player.car === v) { const A = this.auto; A.limite = max(0, A.limite - dt * 5.5); if (A.limite < 2.5) A.para = true; A.update(dt); v.ctl.nitro = false; } for (const q of this.C) if (q.a && !q.v.removed) { q.a.limite = min(q.a.limite ?? 40, 40); if (q.m >= this.meta || q.a.m >= this.meta) { q.a.limite = 9; if (!this.P.fecha) q.a.para = true; } } if (this.fan) this.fan.passa(this.T + this.t);
    if (this.st === 'fim' && this.t > 2.6) { this.st = 'fim2'; this.caixa.hidden = true; this.publica(); this.L.mostra(this); }
  }
  confete() { const g = this.g, P = this.v.pos, C = [[1, 0.45, 0.1], [1, 0.85, 0.3], [0.2, 0.8, 0.75], [0.95, 0.95, 0.9]]; for (let i = 0; i < 46; i++) { const a = random() * 6.283, s = 2 + random() * 5, c = C[i % 4]; g.fx.spark.add({ x: P.x, y: P.y + 2.2, z: P.z, vx: sin(a) * s + this.v.vel.x * 0.6, vy: 4 + random() * 5, vz: cos(a) * s + this.v.vel.z * 0.6, l: 1.4 + random(), s0: 0.24, s1: 0.1, r: c[0], g: c[1], b: c[2], a: 0.95, grav: 5, drag: 1.1 }); } }
  // Tudo volta ao que era. m: 'fim' (morreu, foi preso ou acabou), 'desistiu', 'largou', 'carro'
  fecha(m) {
    const g = this.g, p = g.player, H = g.hud; if (this.fechou) return; this.fechou = true; this.st = 'x'; p.preso = p.grelha = false; g.fechada = false; g.traffic.fluxo.salta(); if (g.linha) g.linha = null; if (this.n.vista) this.n.vista = null; this.caixa.remove(); this.linha?.tira(); this.fan?.tira(); for (const q of this.C) if (q.v && !q.v.removed) q.v.remove(); for (const q of this.C) if (q.am?.v) q.am.v.cone = 0; if (this.v) { this.v.cone = 0; this.v.corre = false; } H.objective(''); this.n.poe('cr', null); this.arco?.luz(0);
    if (this.emp && this.v && !this.v.removed) this.L.sobra(this.v); if (m === 'carro') H.toast(this.motas ? 'A mota não aguentou. Fica para a próxima' : 'O carro não aguentou. Fica para a próxima', 'mau'); else if (m === 'desistiu' || m === 'largou') H.toast('Saíste da prova'); if (g.state === 'play' && !g.dying) g.fade(0); this.L.acabou(this, m);
  }
}
