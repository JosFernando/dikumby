// A cidade que vota: de sete em sete dias escolhe-se quem governa a Câmara da Baía. Partidos, pessoas e instituições são inventados.
// Semana: segunda a sexta campanha, sábado reflexão, domingo voto (7h–18h), contagem (18h–20h) e festa. Do voto só se guardam totais.
import { CSS, cartao, registo, icone, retrato } from '../civica/boletim.js';
import { LISTAS, IDS, MESAS, CAMARA, COMISSAO, SOND0, RUA_VOTO, RUA_DEPOIS, empurra, acerta, deriva, inteiros, urnas, soma, vence, eUrna } from '../civica/partidos.js';
import { Assembleia, ergue } from '../civica/assembleia.js';
import { Campanha, terreiros, COMICIO } from '../civica/campanha.js';
import { Largo } from '../civica/apuramento.js';
import { Candeeiros } from '../civica/candeeiros.js';
import { GB, col } from '../geo.js';
import { LISTA } from './casas.js';
import * as THREE from 'three';
import { el } from '../nucleo.js';
import { PLACES } from '../mapa.js';
import { rng } from '../util.js';
const { min, max, floor, round, random, hypot } = Math, alea = L => L[floor(random() * L.length)], num = v => v.toLocaleString('pt-PT'), DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const APP = `
.eleic .agora{padding:.8rem .9rem;border-radius:.9rem;background:#123f73;color:#fff;margin-bottom:.7rem}.eleic .agora b{display:block;font-family:var(--sign);font-weight:400;font-size:1.35rem;line-height:1.1}.eleic .agora span{display:block;font-size:.98rem;opacity:.92;margin-top:.2rem}
.eleic .lista{display:grid;grid-template-columns:3.3rem 1fr;gap:0 .7rem;align-items:center;width:100%;padding:.55rem .6rem;margin:.35rem 0;border:0;border-radius:.8rem;background:#f1ede2;color:#1c1410;text-align:left;font:inherit;cursor:pointer}.eleic .lista canvas{width:3.3rem;height:3.3rem;border-radius:.6rem;grid-row:1/4}.eleic .lista b{font-size:1.06rem;line-height:1.15}.eleic .lista small{font-size:.92rem;opacity:.8}.eleic .lista i{display:block;height:.42rem;border-radius:.3rem;background:#d9d2c1;margin-top:.3rem;position:relative;overflow:hidden}.eleic .lista i::before{content:"";position:absolute;inset:0;width:var(--v);background:var(--c);border-radius:inherit}
.eleic .medida{padding:.55rem .75rem;border-left:.3rem solid var(--c);background:#f1ede2;border-radius:.2rem .7rem .7rem .2rem;margin:.35rem 0}.eleic .medida,.eleic .medida b,.eleic .medida small{color:#1c1410}.eleic .medida b,.eleic .medida small{display:block}.eleic .medida small{font-size:.95rem;opacity:.85}.eleic .res{width:100%;border-collapse:collapse;font-size:1rem;font-variant-numeric:tabular-nums}.eleic .res td{padding:.28rem .2rem;border-bottom:1px solid rgba(28,20,16,.12)}.eleic .res td:nth-child(n+2){text-align:right}`;

export default class {
  constructor(g) {
    this.g = g; const n = g.n; n.estilo('civica', CSS + APP); this.zera(); this.ass = new Assembleia(this); this.camp = new Campanha(this); this.largo = new Largo(this); this.luzes = new Candeeiros(g); this.tr = 0; this.tf = 20;
    n.app({ id: 'eleicoes', nome: 'Eleições', ordem: 33, icone, sub: CAMARA, conta: () => (this.vota && this.reg && !this.votou ? 1 : 0), abre: (c, h) => this.app(c, h) }); n.ouve('comeca', () => { this.d0 = this.dia; this.v0 = this.g.time; this.aplica(); });
    n.dica({ id: 'eleicoes', titulo: 'Dia de voto', grupo: 'Cidade', txt: 'Ao domingo vota-se para a Câmara da Baía. Regista-te numa assembleia (✓ no mapa). A aplicação <b>Eleições</b> diz-te o resto.', quando: () => this.vota && this.g.time - (this.v0 || 0) > 40 });
  }
  zera() { this.sond = { ...SOND0 }; this.reg = null; this.votou = false; this.tinta = false; this.U = null; this.gov = null; this.ult = null; this.tar = {}; this.nd = 1; this.mand = 0; this.votos = 0; this.d0 = undefined; }

  // ---------- Calendário ----------
  get dia() { return this.g.n.m.musica?.semana?.().dia ?? 5; }
  get hora() { return this.g.sky.hour; }
  get fase() { const d = this.dia, h = this.hora; return d >= 1 && d <= 5 ? 'campanha' : d === 6 ? 'reflexao' : h < 7 ? 'vespera' : h < 18 ? 'voto' : h < 20 ? 'contagem' : 'resultado'; }
  get vota() { return this.fase === 'voto'; }
  get aberto() { return this.hora >= 7 && this.hora < 18; }
  ola() { const h = this.hora; return h >= 19 || h < 5 ? 'Boa noite!' : h < 12 ? 'Bom dia!' : 'Boa tarde!'; }
  update(dt) {
    const g = this.g; if (g.state !== 'play') return; const d = this.dia; if (this.d0 === undefined) this.d0 = d; if (d !== this.d0) { this.mudouDia(this.d0, d); this.d0 = d; } if (d === 0) { const h = this.hora; if (h >= 7 && !this.U) { this.U = this.enche(); this.abriu(); } if (h >= 20 && this.U && !this.contado) this.resultado(); }
    this.camp.update(dt); this.largo.update(dt); this.luzes.update(dt); this.rua(dt);
  }
  mudouDia(de, para) {
    this.nd++; if (de === 0) { if (!this.contado) { this.U ||= this.enche(); this.resultado(true); } this.U = null; this.contado = false; this.votou = false; this.tar = {}; this.sond = deriva(this.sond); } else this.sond = deriva(this.sond); if (this.tinta) this.pinta(false);
    if (para === 1 && this.segue) this.sms('Começou a campanha: segunda na Mutamba, terça em São Paulo, quarta na Marginal, às 16 horas.'); if (para === 5 && this.segue) this.sms('Hoje às 17 horas há debate no Largo da Independência. Podes perguntar.');
  }
  // Só recebe avisos quem já mostrou interesse
  get segue() { return !!this.reg || this.votos > 0 || Object.keys(this.tar).length > 0; }
  sms(txt, o) { this.g.n.m.telemovel?.mensagem?.({ de: 'Comissão Eleitoral', id: 'comissao', cor: '#123f73', letra: '✓', txt, ...o }); }
  abriu() { const m = this.reg && MESAS[this.reg.m]; this.sms(m ? `Urnas abertas até às 18 horas. Votas em ${m[1]}.` : 'Hoje vota-se para a Câmara da Baía, até às 18 horas.', { opcoes: [{ t: m ? `Levar-me a ${m[1]}` : 'Levar-me à mais próxima', v: 1 }], faz: () => { this.leva(this.reg ? this.reg.m : this.perto()); return 'Marcado no mapa. Traz calma e chapéu.'; } }); }
  perto() { const P = this.g.focus, V = this.g.city.voto || []; let k = 0, m = 1e9; V.forEach((q, i) => { if (!q) return; const d = hypot(q.x - P.x, q.z - P.z); if (d < m) { m = d; k = i; } }); return k; }
  leva(i) { const q = this.g.city.voto?.[i]; if (!q) return; this.g.userGoal(q.x + q.nx, q.z + q.nz); this.g.hud.toast(`Assembleia de ${q.nome}: ${this.g.rumo?.frase() || 'segue as setas azuis'}`); }

  // ---------- Registo e voto ----------
  async registo(i) {
    const g = this.g, n = g.n, M = MESAS[i], num9 = String(100000000 + floor(random() * 899999999)).replace(/(\d{3})(?=\d)/g, '$1 '), d = { nome: n.nome(), morada: LISTA[n.m.casas?.morada]?.nome || 'Sem morada certa', zona: M[1], mesa: 'Assembleia de ' + M[1], num: num9, foto: c => n.m.perfil?.foto?.(c, null, 'retrato') }; const ok = await registo(n, d); if (ok) { this.reg = { m: i, n: num9 }; g.audio.success?.(); g.hud.toast('Cartão de eleitor guardado em Documentos.', 'bom'); n.avisa('registado'); g.save?.(); } return ok;
  }
  podeVotar(i) { return this.vota && !!this.reg && this.reg.m === i && !this.votou; }
  // Quantos boletins já entraram na urna i, a esta hora
  deitados(i) { if (!this.U || this.dia !== 0) return 0; const u = this.U[i], k = min(1, max(0, (this.hora - 7) / 11)); return round((soma([u]).todos) * (k * k * (3 - 2 * k))); }
  // Nas cidades da internet as urnas enchem-se do mesmo modo em casa de todos: ganha a mesma lista. A solo contam as sondagens de cada um
  enche() { const C = this.g.comum; if (!C?.on) return urnas(this.sond); const s = Math.floor(C.dias / 7), r = rng(9100 + s); return urnas(acerta(Object.fromEntries(IDS.map(i => [i, 26 + r() * 16]))), r); }
  maisUm() { this.g.audio.burst?.(0.06, 900, 500, 0.06); }
  // O papel passa a número e perde-se: não fica escrito em quem se votou
  conta(i, r) { const u = (this.U ||= this.enche())[i]; if (r?.v === 'valido') u.v[IDS[r.i]]++; else u[r?.v === 'nulo' ? 'nu' : 'br']++; this.votou = true; this.votos++; const s = this.g.stats; s.votos = (s.votos || 0) + 1; }
  fimDoVoto() { const g = this.g; g.hud.banner('Voto entregue', 'A contagem é às 18 horas, no Largo da Independência', 'bom'); g.audio.success?.(); g.n.avisa('votou'); g.save?.(); }
  mexe(id, k) { this.sond = empurra(this.sond, id, k); }
  // Dedo com tinta até ao dia seguinte
  pinta(on) { this.tinta = !!on; this.pingo?.removeFromParent(); this.bT = null; if (!on) return; if (!this.pingo) { const b = new GB(); b.sphere(0, 0, 0, 0.0112, 0.0175, 0.0112, col('#3a1a6e'), null, 9, 7); this.pingo = new THREE.Mesh(b.build(), this.g.M.prop); } this.cola(); }
  cola() { const b = this.g.player.b, o = b?.bones?.[10]; if (!o || this.bT === b) return; this.bT = b; this.pingo.position.set(0.053, -0.143, 0.032); this.pingo.rotation.set(0, 0, 1.05); o.add(this.pingo); }

  // ---------- Resultado e medidas ----------
  resultado(tarde) {
    const g = this.g, t = soma(this.U), v = vence(t), L = LISTAS[v]; this.contado = true; this.mand++; this.ult = { v, ...t, n: this.mand }; this.gov = v; this.sond = acerta(Object.fromEntries(IDS.map(i => [i, (this.sond[i] + t[i] / max(1, t.imbondeiro + t.luz + t.alianca) * 100) / 2]))); this.aplica(); const tx = `${L.nome} fica à frente da Câmara da Baía, com ${(t[v] / max(1, t.imbondeiro + t.luz + t.alianca) * 100).toFixed(1).replace('.', ',')} % dos votos. A partir de hoje: ${L.medidas.map(m => m[1][0].toLowerCase() + m[1].slice(1)).join('; ')}.`;
    g.n.m.missoes?.publica?.(`Ganhou a lista ${L.num}: ${L.nome}`, tx); if (!tarde && !g.n.dentro && !g.missions.run && !g.n.act && !g.menuOpen) g.hud.banner(`Ganhou a lista ${L.num}`, `${L.nome} · ${L.lema}`, 'bom'); g.save?.();
  }
  aplica() { this.luzes.liga(this.gov === 'luz'); }
  // O que o resto do jogo pergunta: tipo de preço e valor; devolve o valor com a medida em vigor
  preco(tipo, v) { const G = this.gov, r = x => round(x / 10) * 10; return tipo === 'oficina' && G === 'imbondeiro' ? r(v * 0.75) : tipo === 'stop' && G === 'imbondeiro' ? v * 2 : tipo === 'comida' && G === 'luz' ? r(v * 0.8) : tipo === 'catamara' && G === 'alianca' ? 0 : tipo === 'mar' && G === 'alianca' ? r(v * 1.25) : v; }

  // ---------- Conversa de rua ----------
  rua(dt) { if ((this.tr -= dt) > 0) return; this.tr = 14 + random() * 16; const g = this.g, f = this.fase; if (g.n.dentro || g.n.falando || g.missions.run || !(f === 'voto' || this.gov && f === 'campanha' && random() < 0.35)) return; const P = g.focus, L = g.peds.emRedor(P.x, P.z, 15, this.W ||= []).filter(e => (e.st === 'walk' || e.st === 'idle') && !e.officer && !e.friend && !e.crianca); if (L.length) g.vida?.fala?.diz?.(alea(L), alea(f === 'voto' ? RUA_VOTO : RUA_DEPOIS[this.gov]), 3.4); }
  // Salta dias inteiros, com o ecrã apagado, passando por todas as meias-noites
  async espera(dia, hora) {
    const g = this.g, n = g.n; if (g.comum?.on) { g.hud.toast('Nas cidades online o dia é igual para todos: não se adianta'); return false; } if (g.police.level || g.missions.run || n.act || g.player.car || n.dentro || g.dying) { g.hud.toast(g.player.car ? 'Estaciona e sai do carro primeiro' : n.dentro ? 'Sai para a rua primeiro' : 'Agora não dá para esperar', 'alerta'); return false; } n.fechaTudo(); g.resume(); g.cut = true; g.fade(1); try { await n.espera(0.9); for (let k = 0; k < 8 && this.dia !== dia; k++) { const d = this.dia; g.sky.hour = 23.96; await n.espera(0.12); g.sky.hour = 0.03; for (let i = 0; i < 20 && this.dia === d; i++) await n.espera(0.05); await n.espera(0.1); } g.sky.hour = hora; g.sky.envT = 99; await n.espera(0.6); } finally { g.cut = false; g.fade(0); } g.hud.banner(DIAS[this.dia][0].toUpperCase() + DIAS[this.dia].slice(1), hora < 12 ? 'Amanheceu na cidade' : 'O dia já vai alto'); g.save?.(); return true;
  }

  // ---------- Telemóvel ----------
  agora() { const d = this.dia, f = this.fase, falta = (7 - d) % 7, H = COMICIO[d] || d === 4 ? this.camp.hoje() : null; return f === 'campanha' ? ['Campanha', `${falta === 1 ? 'Falta um dia' : `Faltam ${falta} dias`} para votar. ${d === 5 ? this.hora < 20 ? 'Hoje às 17 h há debate no Largo da Independência.' : '' : H && this.hora < 19 ? `Hoje às 16 h fala ${LISTAS[H].quem}, lista ${LISTAS[H].num}.` : d === 4 ? 'Amanhã às 17 h há debate no Largo da Independência.' : 'Amanhã às 16 h há mais um comício.'}`] : f === 'reflexao' ? ['Dia de reflexão', 'Hoje não há campanha. Amanhã vota-se, das 7h às 18h.'] : f === 'vespera' ? ['É hoje!', 'As assembleias abrem às 7 horas.'] : f === 'voto' ? [this.votou ? 'Já votaste' : 'Vota-se até às 18 h', this.votou ? 'A contagem começa às 18 horas.' : this.reg ? `A tua assembleia é a de ${MESAS[this.reg.m][1]}.` : 'Ainda te podes registar.'] : f === 'contagem' ? ['A contar', 'O ecrã grande está no Largo da Independência.'] : ['Contagem fechada', this.gov ? `Ganhou ${LISTAS[this.gov].nome}.` : '']; }
  app(c) {
    c.classList.add('eleic'); const g = this.g, n = g.n, F = n.m.telemovel, H = t => c.append(el('h3', '', t)), l = (o, f) => c.append(F.linha({ classe: 'curto', ...o }, f)), [a, b] = this.agora(), A = el('div', 'agora'); A.append(el('b', '', a), el('span', '', b)); c.append(A); const V = g.city.voto || [], P = g.focus, longe = q => { const d = hypot(q.x - P.x, q.z - P.z); return d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : round(d) + ' m'; };
    if (this.reg) { const q = V[this.reg.m]; l({ t: 'Cartão ' + this.reg.n, d: 'Votas em ' + MESAS[this.reg.m][1], v: this.votou ? 'Votou' : q ? longe(q) : '' }, q ? () => { F.fecha(); this.leva(this.reg.m); } : null); } else { const k = this.perto(), q = V[k]; if (q) l({ t: 'Ainda sem registo', d: `Faz-se em ${q.nome}, das 7h às 18h`, v: longe(q) }, () => { F.fecha(); this.leva(k); }); }
    if (!g.comum?.on && !this.vota && !(this.dia === 0 && this.hora >= 18)) l({ t: 'Esperar pelo dia de voto', d: 'O tempo passa até domingo, às 8 horas' }, () => { F.fecha(); this.espera(0, 8); }); if (!g.comum?.on && this.dia === 0 && this.hora < 17.9 && this.hora >= 7) l({ t: 'Esperar pela contagem', d: 'O tempo passa até às 18 horas' }, () => { F.fecha(); this.espera(0, 17.95); });
    H('As listas'); const s = inteiros(this.sond); for (const id of IDS) { const L = LISTAS[id], k = el('button', 'lista'), v = el('canvas'), i = el('i'); k.type = 'button'; v.width = v.height = 160; retrato(n, L.look, L.v, v, 160); i.style.setProperty('--v', min(100, s[id] / 0.6) + '%'); i.style.setProperty('--c', L.cor); k.append(v, el('b', '', `${L.num} · ${L.nome}`), el('small', '', `${L.quem} · ${s[id]} % na sondagem`), i); k.onclick = () => this.verLista(id); c.append(k); }
    if (this.gov) { H('Em vigor até domingo'); for (const [t, d] of LISTAS[this.gov].medidas) { const m = el('div', 'medida'); m.style.setProperty('--c', LISTAS[this.gov].cor); m.append(el('b', '', t), el('small', '', d)); c.append(m); } }
    if (this.ult) { H('Última votação'); const T = el('table', 'res'), t = this.ult, V2 = max(1, t.imbondeiro + t.luz + t.alianca); for (const id of [...IDS].sort((x, y) => t[y] - t[x])) { const r = el('tr'); r.append(el('td', '', LISTAS[id].nome), el('td', '', num(t[id])), el('td', '', (t[id] / V2 * 100).toFixed(1).replace('.', ',') + ' %')); T.append(r); } const r = el('tr'); r.append(el('td', '', 'Brancos e nulos'), el('td', '', num(t.br + t.nu)), el('td', '', '')); T.append(r); c.append(T); }
    H('Onde se vota'); V.forEach((q, i) => { if (q) l({ t: q.nome, d: this.reg?.m === i ? 'A tua assembleia' : 'Registo todos os dias, voto ao domingo', v: longe(q) }, () => { F.fecha(); this.leva(i); }); });
  }
  verLista(id) { const L = LISTAS[id], F = this.g.n.m.telemovel, dc = +Object.keys(COMICIO).find(k => COMICIO[k] === id), s = this.g.city.campanha?.[id]; return F.folha({ titulo: L.nome, sub: `Lista ${L.num} · «${L.lema}»`, constroi: c => { c.classList.add('eleic'); const v = el('canvas'); v.width = v.height = 256; v.style.cssText = 'width:8rem;height:8rem;border-radius:1rem;display:block;margin:0 auto .6rem'; retrato(this.g.n, L.look, L.v, v, 256); c.append(v, el('p', '', `${L.quem}. ${L.oficio}.`), el('h3', '', 'Se ganhar')); for (const [t, d] of L.medidas) { const m = el('div', 'medida'); m.style.setProperty('--c', L.cor); m.append(el('b', '', t), el('small', '', d)); c.append(m); } c.append(el('h3', '', 'Ouvir ao vivo')); if (s) c.append(F.linha({ t: `Comício de ${DIAS[dc]}`, d: 'Das 16h às 19h', classe: 'curto', v: 'Ir' }, () => F.leva(s, 'Comício'))); if (s?.banca) c.append(F.linha({ t: 'Banca de campanha', d: 'Segunda a sexta, das 8h às 20h30', classe: 'curto', v: 'Ir' }, () => F.leva(s.banca, 'Banca'))); } }); }
  // Cartão de eleitor para a carteira de documentos
  cartao(c) { if (!this.reg) return false; const n = this.g.n, M = MESAS[this.reg.m], k = el('canvas', 'votacard'), cara = el('canvas'); k.width = 900; k.height = 567; cara.width = cara.height = 192; const d = { nome: n.nome(), num: this.reg.n, mesa: 'Assembleia de ' + M[1], zona: M[1] }, p = () => cartao(k.getContext('2d'), 900, 567, d, cara); try { n.m.perfil?.foto?.(cara, null, 'retrato'); } catch { /* sem retrato */ } p(); for (const t of [120, 500, 1400]) setTimeout(p, t); k.setAttribute('role', 'img'); k.setAttribute('aria-label', `Cartão de eleitor, número ${d.num}, ${d.mesa}`); c.append(k); return true; }

  depois() { if (this.tinta && this.pingo) this.cola(); }
  guarda() { return { s: Object.fromEntries(IDS.map(i => [i, +this.sond[i].toFixed(2)])), r: this.reg, v: this.votou ? 1 : 0, t: this.tinta ? 1 : 0, u: this.U, g: this.gov, l: this.ult, d: this.nd, w: this.tar, m: this.mand, n: this.votos, c: this.contado ? 1 : 0, k: this.dia }; }
  carrega(o) {
    this.pinta(false); this.zera(); this.contado = false; if (o && typeof o === 'object') { const I = (v, a, b, d) => (Number.isFinite(v) ? min(b, max(a, floor(v))) : d); this.sond = acerta(o.s); if (o.r && Number.isInteger(o.r.m) && MESAS[o.r.m]) this.reg = { m: o.r.m, n: String(o.r.n || '').replace(/[^\d ]/g, '').slice(0, 11) }; this.votou = !!o.v; if (Array.isArray(o.u) && o.u.length === MESAS.length && o.u.every(eUrna)) this.U = o.u; if (IDS.includes(o.g)) this.gov = o.g; const l = o.l; if (l && IDS.includes(l.v) && [...IDS, 'br', 'nu', 'todos'].every(k => Number.isFinite(l[k]))) this.ult = l; this.nd = I(o.d, 1, 1e6, 1); this.mand = I(o.m, 0, 1e6, 0); this.votos = I(o.n, 0, 1e6, 0); this.contado = !!o.c; if (o.w && typeof o.w === 'object') for (const k of Object.keys(o.w).slice(0, 12)) if (/^(imbondeiro|luz|alianca)[cps]$/.test(k)) this.tar[k] = I(o.w[k], 0, 1e6, 0); if (o.t) this.pinta(true); } this.aplica();
  }
}
export function constroi(c) { ergue(c); terreiros(c); const p = PLACES.independencia; if (p) c.lamps.push([p.x - 9, p.z + 27, 17, 1, 0.9, 0.74], [p.x + 9, p.z + 27, 17, 1, 0.9, 0.74]); }
