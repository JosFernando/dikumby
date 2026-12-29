// Os filhos: um bebé que nasce ou uma criança adoptada, o berço e o quarto, brincar, trabalhos de casa, histórias à noite, a escola de manhã.
// Só existem dentro de casa e do recreio da escola e são figuras de multidão (js/gente/multidao.js), que nada na rua alcança. Crescem com os
// dias da família: dois dias de berço, depois ano e meio por dia, até aos doze.
import * as THREE from 'three';
import * as T from './falas.js';
import { ALTO } from '../interior.js';
import { GB, col, shade } from '../geo.js';
import { LOOKS } from '../people.js';
import { le, faz, PELES } from '../perfil/aspecto.js';
import { regra, arruma } from '../perfil/quem.js';
import { NF, NM } from '../gente/pessoas.js';
import { POSE } from '../gente/poses.js';
import { naCama } from '../gente/assento.js';
import { levantado } from '../gente/deitado.js';
import { Guia, Ritmo } from '../gente/guia.js';
import { traje } from '../gente/multidao.js';
import { ESCOLA } from '../gente/escola.js';
import { AoLado } from '../gente/aolado.js';
import { troca } from '../gente/troca.js';
import { tira } from '../gente/falas.js';
import { choro } from '../missoes/luz_noite.js';
import { LISTA } from '../mod/casas.js';
import { peca } from '../casas/mobilia.js';
import { trato } from '../portas/gente.js';
import { baralha } from './pedido.js';
import { el } from '../nucleo.js';
import { clamp, damp, smooth } from '../util.js';
const { PI, sin, cos, min, max, hypot, atan2, random, floor, round, abs } = Math, pausa = ms => new Promise(r => setTimeout(r, ms)), pick = L => L[floor(random() * L.length)], E0 = [0, 0, 0, 0], OESTE = -PI / 2;
// Quantos cabem e onde se põem o berço e as camas, em cada planta: [x, z, volta], cabeceira para trás
export const CABE = { quarto: 1, t1: 2, t3: 3, cobertura: 3 }, CAMAS = { quarto: [[2.72, -0.43, 0, 1]], t1: [[0.5, 0.62, 0], [2.8, 0.4, OESTE]], t3: [[1.2, -4.75, 0], [2.45, -4.75, 0], [-0.05, -4.75, 0]], cobertura: [[-5, -4.95, 0], [-3.6, -4.95, 0], [-6.4, -4.95, 0]] };
const BRINQUEDOS = ['boneca', 'carrinho', 'piao'], COLCHA = ['#d9a441', '#36848c', '#b8506a'], TONS = 9;
// Três maneiras de vestir para cada um; o corpo é o mesmo, miúdo e direito, e a pele sai aos pais
const MIUDO = o => ({ corpo: 'm', altura: 3, largura: 2, forca: 0, curvas: 0, rosto: 2, nariz: 3, labios: 4, queixo: 2, ...o }), VESTE = {
  f: [MIUDO({ cabelo: 'puxos', cima: 'tee', cimaC: 'amarelo-banana', cimaP: 'pintas', cimaD: 'branco sal', baixo: 'calcao', baixoC: 'ganga', pes: 'lona', pesC: 'branco sal', pesD: 'rosa-forte', brincos: 1 }), MIUDO({ cabelo: 'birotes', cima: 'curta', cimaC: 'mar', baixo: 'calcao', baixoC: 'rosa-velho', pes: 'chinelos', pesC: 'rosa-forte', pesD: 'branco sal', brincos: 1 }), MIUDO({ cabelo: 'nago', cima: 'panos', cimaP: 'pano sol', baixo: 'calcao', baixoC: 'telha', pes: 'chinelos', pesC: 'café', pesD: 'mostarda', brincos: 1 })],
  m: [MIUDO({ cabelo: 'curta', cima: 'tee', cimaC: 'vermelho', cimaP: 'riscas deitadas', cimaD: 'branco sal', baixo: 'calcao', baixoC: 'caqui', pes: 'corrida', pesC: 'branco sal', pesD: 'azul' }), MIUDO({ cabelo: 'twists', cima: 'clube', cimaC: 'azul', cimaP: 'riscas em pé', cimaD: 'branco sal', baixo: 'desporto', baixoC: 'branco sal', pes: 'chinelos', pesC: 'azul-marinho', pesD: 'branco sal' }), MIUDO({ cabelo: 'degrade', cima: 'polo', cimaC: 'capim', cimaD: 'branco sal', baixo: 'calcao', baixoC: 'ganga escura', pes: 'skate', pesC: 'preto', pesD: 'branco sal' })] };
for (const s in VESTE) VESTE[s].forEach((o, i) => { LOOKS[`miud${s}${i}`] ||= { a: le(faz(o)), v: Array.from({ length: TONS }, (_, k) => ({ pele: k + 1 })), t: Array.from({ length: TONS }, () => [null, null]), perto: 1 }; });
const look = f => `miud${f.s}${f.v % 3}`, num = (x, a, b, d) => (Number.isFinite(x) ? clamp(round(x), a, b) : d);

// O cobertor por cima de quem dorme, à medida (esc) de quem lá está: sobe no corpo, sobe mais nos pés e cai para os lados
function coberta(c, esc, cor) {
  const zf = -0.72 + 1.74 * esc, z0 = zf - 1.2 * esc, z1 = min(0.785, zf + 0.15), N = 14, M = 20, branco = col('#f6f2e8'), h = (x, z) => { const t = (z - z0) / (zf - z0); return ((0.27 - 0.1 * smooth(0.3, 0.75, t)) + 0.13 * smooth(0.72, 0.93, t)) * esc * 1.15 * (1 - smooth(zf + 0.02, z1, z)) * (1 - smooth(0.12, 0.388, abs(x))); }, i0 = c.count;
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const x = (i / N - 0.5) * 0.776, z = z0 + (z1 - z0) * j / M, e = 0.012, nx = (h(x - e, z) - h(x + e, z)) / (2 * e), nz = (h(x, max(z0, z - e)) - h(x, z + e)) / (z - max(z0, z - e) + e), l = hypot(nx, 1, nz); c.vert(x, h(x, z), z, nx / l, 1 / l, nz / l, i / N, j / M, j < 2 ? branco : cor, null); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = i0 + j * (N + 1) + i, b = a + N + 1; c.i.push(a, b, b + 1, a, b + 1, a + 1); }
}

export class Filhos {
  constructor(M) { this.M = M; this.g = M.g; this.n = M.g.n; this.X = []; this.B = []; this.H = null; this.t = 0; const n = this.n; n.ouve('bateu', () => this.H?.ao?.noCarro && this.diz0(T.FILHO.bate, 6)); for (const k of ['morto', 'detido']) n.ouve(k, () => this.H?.ao && this.foiTaxi()); n.ouve('saiu', id => { if (id === 'casa:' + M.s.casa) { this.larga(); M.lar.deixa(); if (this.H?.fase === 'busca') this.n.daqui(0.1, () => this.junta()); } }); }
  get S() { return this.M.s; }
  get F() { return this.M.s.F; }
  get planta() { return LISTA[this.S.casa]?.planta || 'quarto'; }
  get cabem() { return CABE[this.planta]; }
  // Dias de família que tem, anos que parece, altura
  dias(f) { return max(0, this.S.dias - f.d); }
  anos(f) { const k = this.dias(f); return f.a ? min(12, 5 + k * 1.5) : k < 2 ? 0 : min(12, 2 + (k - 2) * 2.5); }
  bebe(f) { return this.anos(f) < 2; }
  escala(f) { return 0.52 + clamp((this.anos(f) - 2) / 10, 0, 1) * 0.27; }
  nome(f) { return f.n || (f.s === 'f' ? 'a bebé' : 'o bebé'); }
  p(f) { return { nome: this.nome(f), f: f.s }; }
  // Do que se diz a quem é pequeno: três idades
  fase(f) { const a = this.anos(f); return a < 6 ? 0 : a < 9 ? 1 : 2; }
  util() { const d = this.M.G.dia(); return d > 0 && d < 6; }
  naEscola(f, h = this.g.sky.hour) { return this.anos(f) >= 5 && this.util() && h >= 7.5 && h < 12.9; }
  dorme(f, h = this.g.sky.hour) { return h >= 20.9 || h < 6.4; }

  // ---------- Quem vem a caminho ----------
  // Fala-se de filhos com a casa em paz e lugar para mais uma cama
  pode() { const S = this.S; return !!this.M.juntos && S.dias >= 1 && S.humor >= 55 && !S.esp && !this.H && S.nao <= S.dias; }
  opcoes() {
    if (!this.pode()) return null; const M = this.M, S0 = this.S, a = M.a; return { t: this.F.length ? T.FILHO.volta : 'Falar de filhos', v: S => {
      if (this.F.length >= this.cabem) { S.txt = M.l(T.FILHO.cheio); S0.nao = S0.dias + 2; return; } const misto = M.G.conv.eleM === (a.p.f === 'f'), R = T.FILHO.R; S.txt = M.l(T.FILHO.ideia); const vem = (k, d, L) => S => { S0.esp = { k, d: S0.dias + d }; M.humor(8); this.n.m.amores.sobe(a, 3); S.e.gesto(POSE.ri, 2.6); S.txt = M.l(L); this.g.save(); };
      S.ops = [...(misto ? [{ t: R.bebe, v: vem('bebe', 2, T.FILHO.bebe) }] : []), { t: R.papeis, v: vem('papeis', 2, T.FILHO.papeis) }, { t: R.nao, v: S => { S0.nao = S0.dias + 3; S.txt = M.l(T.FILHO.nao); } }];
    } };
  }
  // A pele fica entre a dos dois
  pele() { const c = (l, v) => { const o = LOOKS[l]; return o?.a ? (o.v ? { ...o.a, ...o.v[(v || 0) % o.v.length] } : o.a).pele ?? 4 : 3; }, J = this.g.player, p = this.M.a?.p; return clamp(round((c(J.look, J.b?.variant) + (p ? c(p.look, p.v) : 4)) / 2) - 1, 0, TONS - 1); }
  nomes(s) { const usados = this.F.map(f => f.n); return baralha((s === 'f' ? NF : NM).filter(n => !usados.includes(n) && n !== this.M.a?.p.nome && n !== this.n.nome())).slice(0, 5); }
  // Um dia passou
  dia() { const S = this.S, e = S.esp; for (const f of this.F) f.c = 0; if (!e || S.dias < e.d || !this.M.juntos) return; if (e.k === 'papeis') { S.esp = null; const s = random() < 0.5 ? 'f' : 'm', f = this.poeFilho(s, { a: 1, n: this.nomes(s)[0], c: floor(random() * TONS) }); this.n.daqui(4, () => this.M.recado(T.FILHO.chega, { x: this.p(f) })); } else this.quer = 1; }
  poeFilho(s, o = {}) { const S = this.S, L = this.F.filter(f => f.s === s).map(f => f.v % 3), v = [0, 1, 2].find(i => !L.includes(i)) ?? 0, f = { n: '', s, d: S.dias, v, p: o.c ?? this.pele(), a: 0, novo: 1, ...o }; delete f.c; this.F.push(f); const c = this.M.casas.sala(S.casa); if (c?.montada && this.n.dentro !== c) c.desmonta(); this.g.stats.filhos = (this.g.stats.filhos || 0) + 1; this.g.save(); return f; }

  // ---------- Está na hora ----------
  get fora() { return !!this.H && this.H.fase !== 'busca'; }
  get posto() { return this.g.city.luz?.posto; }
  em(u, d) { const p = this.posto; return { x: p.x + cos(p.yaw) * u + sin(p.yaw) * d, z: p.z - sin(p.yaw) * u + cos(p.yaw) * d }; }
  diz0(L, seg = 0) { const H = this.H, g = this.g; if (!H?.ao || g.time < (H.cala || 0)) return; H.cala = g.time + 5; H.fala = seg || 13 + random() * 9; const q = H.ao.quem; if (q) g.vida.fala.diz(q, this.M.l(L), 2.6, 1.95); }
  livre() { const g = this.g, n = this.n, A = n.m.amores; return !n.act && !n.falando && !g.cut && !g.dying && !g.missions.run && !g.police.level && !A?.d && !n.m.boleias?.c && !(n.m.taxi?.c && !n.m.taxi.c.acabou); }
  hora() {
    const { g, n, M } = this, a = M.juntos, S = this.S; this.quer = 0; if (!a || !this.posto) return; S.esp = null; const eu = !M.G.conv.eleM, H = this.H = { a, eu, fase: eu ? 'eu' : 'busca', t: 0, fala: 5 }; M.lar.forca = 'pe'; g.save();
    n.m.amores.escreve(a, [M.ele(tira(eu ? T.FILHO.horaEu : T.FILHO.hora))], eu ? { opcoes: ['Vamos!'], faz: () => { if (this.H !== H) return ''; if (!this.livre()) { g.hud.toast('Acaba primeiro o que tens em mãos', 'alerta'); return 'Despacha-te, que eu espero à porta!'; } n.m.telemovel?.fecha?.(); this.nascer(); return ''; } } : { opcoes: [T.FILHO.vou, T.FILHO.taxi], faz: v => { if (this.H !== H || H.fase !== 'busca') return ''; if (v === 1 || v === T.FILHO.taxi) { this.foiTaxi(true); return M.l(T.FILHO.dtaxi); } this.aponta(); return ''; } }); g.hud.toast(eu ? 'Está na hora! Responde no telemóvel' : `Está na hora! Vai buscar ${a.p.nome} a casa`, 'bom'); if (!eu) this.aponta(); if (n.dentro === M.lar.sala && M.lar.e) M.diz(M.lar.e, eu ? T.FILHO.horaEu : ['Está na hora! A mala está à porta.', 'É agora! Vamos sair!'], a.p, 3);
  }
  // Marca no mapa aonde se vai
  aponta() { const H = this.H, g = this.g, F = H.fase === 'busca' ? this.M.casas.F[this.S.casa] : this.em(0, 2); if (!F) return; this.n.marca('fam:hora', { x: F.x, z: F.z, simb: H.fase === 'busca' ? 'casa' : 'coracao', letra: '!', cor: '#e8486a', nome: H.fase === 'busca' ? `Buscar ${H.a.p.nome}` : 'Posto de saúde' }); if (!this.n.dentro || H.fase !== 'busca') g.userGoal(F.x, F.z); H.al = [F.x, F.z]; }
  semAlvo() { const g = this.g, a = this.H?.al; this.n.marca('fam:hora'); if (a && g.goalUser && hypot(g.goalUser[0] - a[0], g.goalUser[1] - a[1]) < 3) g.userGoal(); }
  // Sai de casa connosco, ou está à porta com a mala
  junta() {
    const { g, n, M } = this, H = this.H, J = g.player, A = n.m.amores; if (H?.fase !== 'busca' || n.dentro || H.ao) return; const F = M.casas.F[this.S.casa], y = J.yaw, perto = hypot(J.pos.x - F.x, J.pos.z - F.z) < 5, x = perto ? J.pos.x + cos(y) * 0.95 : F.x + F.nx * 0.4, z = perto ? J.pos.z - sin(y) * 0.95 : F.z + F.nz * 0.4, e = A.nasce(H.a, { x, y: g.city.ground(x, z), z, yaw: y }); if (!e) return; M.lar.saiu();
    H.ao = new AoLado(g, n.m.boleias.C, e, { maos: () => false, diz: k => this.diz0(k === 'sem' ? ['Nesse não! Preciso de um banco a sério.', 'Arranja um carro, por favor!'] : ['Espera por mim!', 'Não corras tanto!']), sentou: () => this.diz0(T.FILHO.caminho, 9), desceu: () => { }, perdeu: () => this.foiTaxi() }); H.fase = 'leva'; H.t = 0; this.aponta(); g.hud.toast('Leva-a ao Posto de Saúde do Rangel'); this.diz0(T.FILHO.caminho, 9);
  }
  // Vai pelos seus meios; nós, lá ter
  foiTaxi(calado) { const H = this.H, a = H?.a; if (!H || H.fase === 'porta') return; const ao = H.ao; H.ao = null; if (ao && !ao.fim) ao.tira(e => { if (e && !e.gone) this.g.peds.remove(e); }); a.e = null; H.fase = 'posto'; H.t = 0; this.M.lar.saiu(); this.aponta(); if (!calado) this.g.hud.toast(`${a.p.nome} foi de táxi. Vai lá ter ao posto de saúde`); }
  passaHora(dt) {
    const { g, n } = this, H = this.H, J = g.player, F = this.M.casas.F[this.S.casa]; H.t += dt; H.ao?.update(dt); if (!this.H || H.fase === 'porta') return; if (!this.M.a || this.M.a !== H.a || !F) { this.semAlvo(); H.ao?.tira(e => e && !e.gone && g.peds.remove(e)); this.H = null; return; }
    if ((H.fala -= dt) < 0) { if (H.fase === 'leva') this.diz0(T.FILHO.caminho); else H.fala = 30; } if ((this.th = (this.th || 0) - dt) > 0) return; this.th = 0.3; if (H.fase === 'eu') { if (H.t > 240 && this.livre()) this.nascer(); return; }
    if (H.fase === 'busca') { if (!n.dentro && !J.car && hypot(J.pos.x - F.x, J.pos.z - F.z) < 9 || !n.dentro && J.car && J.speed < 9 && hypot(J.pos.x - F.x, J.pos.z - F.z) < 24) this.junta(); else if (H.t > 600) this.foiTaxi(); return; }
    const p = this.em(0, 1.6), d = hypot(J.pos.x - p.x, J.pos.z - p.z); if (!n.dentro && !J.car && J.st === 'foot' && d < 5.5 && this.livre() && (H.fase === 'posto' || H.ao?.e && !H.ao.k && hypot(H.ao.pos.x - J.pos.x, H.ao.pos.z - J.pos.z) < 9)) { this.nascer(); return; } if (H.fase === 'posto' && H.t > 480) this.semNos();
  }
  // Não aparecemos: correu bem na mesma, e fica à espera em casa
  semNos() { const s = random() < 0.5 ? 'f' : 'm'; this.semAlvo(); this.H = null; const f = this.poeFilho(s); this.M.recado(T.FILHO.foto, { x: this.p(f) }); }
  // À porta do posto: tudo se passa lá dentro. Ouve-se o primeiro choro, e vai-se para casa
  async nascer() {
    const { g, n, M } = this, H = this.H, J = g.player, p = this.posto, a = H.a, A = n.m.gente; if (n.dentro) await n.sai(); let fim = false; if (g.cut || J.car && J.emb || !n.comeca('nascer', () => { fim = true; })) return; const f0 = H.fase; H.fase = 'porta'; this.semAlvo(); const s = random() < 0.5 ? 'f' : 'm', y = p.y, q = [], vivo = () => !fim && !g.dying, poe = (look, u, d, yaw, o = {}) => { const k = this.em(u, d), e = g.peds.spawn({ pos: { x: k.x, y, z: k.z }, look, set: { keep: true, friend: true, intocavel: true, st: 'idle', wt: 1e9, yaw, ...o } }); if (e) q.push(e); return e; };
    try {
      g.cut = true; g.fade(1); await pausa(460); if (J.car) J.exit({ ja: true }); const ao = H.ao; H.ao = null; if (ao) { const e = ao.k?.e || ao.e; ao.solta(); if (e && !e.gone) g.peds.remove(e); } a.e = null; M.lar.saiu(); const k = this.em(0.25, 2.7); J.place(k.x, y + 0.05, k.z, p.yaw + PI); J.cam.t = null; const enf = poe('enferm', 0.15, 0.95, p.yaw), par = H.eu ? poe(a.p.look, 1.25, 2.1, p.yaw + PI + 0.5, { variante: a.p.v, escala: a.p.escala }) : null, V = (u, d, h) => { const w = this.em(u, d); return new THREE.Vector3(w.x, y + h, w.z); }, de = V(-2.1, 4.3, 1.75), olha = V(0.15, 0.9, 1.3); A.olho.usa((P, O) => { P.copy(de); O.copy(olha); return 46; }, this, 0.05); if (H.eu && par) par.gesto(POSE.bolsos, 1e9);
      await pausa(120); g.cut = false; g.fade(0); await n.espera(0.7); const diz = (e, nome, t) => (vivo() ? n.conversa(nome, [M.txt(t, { f: 'f' })], null, { corpo: M.corpo(e), livre: true }) : null); await diz(enf, 'Enfermeira', H.eu ? 'Entrem, entrem! Já está tudo pronto.' : tira(T.FILHO.posto)); if (!vivo()) return;
      g.cut = true; g.fade(1); await pausa(700); const c = this.em(0, -0.9); for (let i = 0; i < 3; i++) { g.audio.tone?.(1180, 1160, 0.05, 0.05, 'sine'); await pausa(480); } choro(g, c.x, c.z, 5); await pausa(1500); if (!vivo()) return; g.audio.porta?.('abre', c.x, y + 1, c.z); g.cut = false; g.fade(0); await n.espera(0.5); enf?.gesto(POSE.aplaude, 2.4); await diz(enf, 'Enfermeira', s === 'f' ? T.FILHO.menina : T.FILHO.menino); await diz(enf, 'Enfermeira', tira(T.FILHO.bem)); if (!vivo()) return;
      this.poeFilho(s); this.H = null; g.cut = true; g.fade(1); await pausa(480); for (const e of q) if (!e.gone) g.peds.remove(e); q.length = 0; A.olho.solta(this); if (n.act?.nome === 'nascer') n.acaba('fim'); this.traCarro(); const F = M.casas.F[this.S.casa]; J.place(F.x, F.y + 0.05, F.z, F.yaw); J.cam.t = null; g.focus.copy(J.pos); g.cut = false; await n.entra('casa:' + this.S.casa, { calado: true });
    } finally { A.olho.solta(this); for (const e of q) if (!e.gone) g.peds.remove(e); if (n.act?.nome === 'nascer') n.acaba('fim'); if (g.cut && !n.dentro && !g.dying) { g.cut = false; g.fade(0); } if (this.H === H) { H.fase = f0 === 'eu' ? 'eu' : 'posto'; H.t = 0; if (!g.dying) this.aponta(); } }
  }
  // O carro em que se veio vai ter a casa
  traCarro() { const { g, n } = this, P = this.em(0, 3), F = this.M.casas.F[this.S.casa], fr = n.m.frota; let v = null, m = 40; for (const c of g.vehicles) { if (c.dead || c.remoto || c.driver || !(c.meu || g.meusV?.includes?.(c) || fr?.minhas?.some(e => e.v === c))) continue; const d = hypot(c.pos.x - P.x, c.pos.z - P.z); if (d < m) { m = d; v = c; } } if (!v || !fr) return; const L = fr.lugarLivre(v.S, F, 3, 70); if (L) v.teleport(L.x, L.y ?? g.city.ground(L.x, L.z) + 0.4, L.z, L.yaw); }

  // ---------- O canto deles ----------
  // O berço já não serve, ou chegou mais alguém: a casa monta-se outra vez com as camas certas
  get certo() { const s = this.M.casas?.sala(this.S.casa); if (!s?.montada) return true; const L = this.F.slice(0, this.cabem); return L.length === this.B.length && L.every((f, i) => this.B[i].f === f && !!this.B[i].berco === this.bebe(f)); }
  async arruma() {
    const { g, n } = this, id = this.S.casa, C = this.M.casas, s = C.sala(id); if (n.dentro !== s) { s.desmonta(); return; } if (this.mexe || g.cut || g.dying || n.act || n.falando || n.pilha.length || C.cena || this.M.G.conv.com || this.H) return; this.mexe = true; const L = this.F.filter((f, i) => this.B[i]?.berco && !this.bebe(f)).map(f => f.n); try { await s.refaz(); if (n.dentro !== s) return; C.chegou(id, s); if (L.length) g.hud.toast(`${L.join(' e ')} já ${L.length > 1 ? 'dormem' : 'dorme'} em cama!`, 'bom'); } finally { this.mexe = false; }
  }
  poe(id, k, s) {
    const g = this.g, L = CAMAS[LISTA[id].planta]; this.B = []; this.F.slice(0, CABE[LISTA[id].planta]).forEach((f, i) => { const [x, z, yaw, lado] = L[i], q = peca(k, x, z, yaw), b = this.B[i] = { f, q, x, z, yaw, lado }; if (this.bebe(f)) this.berco(k, s, b, g); else this.cama(k, s, b, g, COLCHA[i]); });
  }
  cama(k, s, b, g, cor) {
    const p = b.q, tr = { tipo: 'madeira' }, m = '#a9743f'; for (const a of [-1, 1]) for (const c of [-1, 1]) p.cx(a * 0.37, 0, c * 0.76, 0.07, 0.17, 0.07, shade(m, 0.7)); p.cx(0, 0.15, 0, 0.84, 0.11, 1.64, m, tr); p.cx(0, 0.15, -0.81, 0.84, 0.62, 0.05, m, tr); p.cx(0, 0.15, 0.81, 0.84, 0.38, 0.05, m, tr); p.gb(g => { for (const x of [-0.22, 0, 0.22]) g.sphere(x, 0.79, -0.81, 0.055, 0.055, 0.035, col(cor), E0, 10, 7); }); p.fo(0, 0.24, 0, 0.77, 0.16, 1.54, '#ece6d8', 0.04); p.al(0, 0.375, -0.58, 0.5, 0.11, 0.3, '#f6f2e8'); p.fo(0, 0.37, 0.28, 0.812, 0.058, 0.972, cor, 0.025, 0); p.cx(0, 0.41, -0.16, 0.8, 0.03, 0.12, '#f6f2e8'); for (const a of [-1, 1]) p.cx(a * 0.4, 0.25, 0.28, 0.015, 0.16, 0.96, cor); p.so(0, 0, 0, 0.86, 0.42, 1.66);
    // A bola e os cubos aos pés da cama; o cobertor só se vê com alguém lá dentro
    p.gb(g => { g.sphere(0.27, 0.11, 1.0, 0.11, 0.11, 0.11, col('#e8e2d4'), E0, 12, 8); for (const [a, c, e] of [[0.2, 1.08, '#1c1c1e'], [0.33, 0.93, '#1c1c1e'], [0.27, 1.0, '#c8391f']]) g.sphere(a, 0.13, c, 0.045, 0.09, 0.045, col(e), E0, 7, 5); [['#c8391f', -0.3, 0], ['#36848c', -0.17, 0], ['#d9a441', -0.24, 0.1]].forEach(([e, a, h]) => g.cbox(a, 0.05 + h, 0.96, 0.1, 0.1, 0.1, col(e), E0)); }); b.topo = 0.4; const c = new GB(); coberta(c, this.escala(b.f), col(cor)); const w = b.manta = k.malha(c.build(), g.M.prop, b.x, 0.412, b.z, b.yaw); w.visible = false; w.castShadow = false;
  }
  // Berço de baloiço com o embrulho lá dentro
  berco(k, s, b, g) {
    const c = new GB(), m = col('#b98550'), e = shade('#b98550', 0.75); for (const z of [-0.45, 0.45]) { c.cbox(0, 0.42, z, 0.5, 0.36, 0.035, m); for (const x of [-0.24, 0.24]) c.cbox(x, 0.32, z, 0.045, 0.6, 0.045, e); const A = []; for (let i = 0; i <= 8; i++) { const a = (i / 8 - 0.5) * 1.15; A.push([sin(a) * 0.62, 0.64 - cos(a) * 0.62, z]); } c.tube(A, 0.022, 6, e); } for (const x of [-0.25, 0.25]) { c.cbox(x, 0.6, 0, 0.035, 0.035, 0.9, m); c.cbox(x, 0.27, 0, 0.035, 0.035, 0.9, m); for (let i = -4; i <= 4; i++) c.cbox(x, 0.435, i * 0.1, 0.014, 0.32, 0.014, m); } c.cbox(0, 0.26, 0, 0.48, 0.03, 0.88, e); c.cbox(0, 0.31, 0, 0.44, 0.08, 0.84, col('#f6f2e8')); c.sphere(0, 0.36, -0.28, 0.15, 0.045, 0.09, col('#ffffff'), null, 12, 7);
    const o = b.berco = k.malha(c.build(), g.M.prop, b.x, 0, b.z, b.yaw); o.castShadow = true; const n = new GB(), pele = col(PELES[b.f.p % TONS + 1]), pano = col(b.f.s === 'f' ? '#e8b64a' : '#5fa9b5'); n.sphere(0, 0.09, 0.09, 0.115, 0.1, 0.235, pano, null, 16, 11); n.sphere(0, 0.115, -0.16, 0.079, 0.079, 0.083, pele, null, 16, 12); n.sphere(0, 0.112, -0.182, 0.086, 0.083, 0.078, pano, null, 16, 11); n.sphere(0, 0.196, -0.142, 0.011, 0.009, 0.011, pele, null, 7, 5); for (const x of [-1, 1]) { n.cbox(x * 0.028, 0.1905, -0.163, 0.021, 0.003, 0.004, [0.02, 0.012, 0.01]); n.sphere(x * 0.043, 0.176, -0.128, 0.016, 0.01, 0.016, pele.map((v, i) => v * (i ? 0.92 : 1.18)), null, 7, 5); } n.cbox(0, 0.1905, -0.112, 0.02, 0.003, 0.005, [0.16, 0.05, 0.045]);
    const h = b.bebe = new THREE.Mesh(n.build(), g.M.prop); h.position.set(0, 0.35, -0.03); o.add(h); s.descarta.push(h.geometry); peca(k, b.x, b.z, b.yaw).so(0, 0, 0, 0.6, 0.6, 1); b.w = 0; k.lugar({ id: 'fam:berco:' + this.B.indexOf(b), x: b.x, z: b.z, r: 1.35, texto: () => (b.chora ? `Embalar ${this.nome(b.f)}` : `Ver ${this.nome(b.f)}`), quando: () => !this.n.act, faz: () => this.embala(b).catch(e => this.n.erro('familia', e)) });
  }

  // ---------- Em casa ----------
  chegou(id, s) {
    this.larga(); this.F.forEach((f, i) => { if (!this.B[i] || this.bebe(f)) return; const b = this.B[i], fora = this.naEscola(f), sono = this.dorme(f), [x, z] = this.pe(b, s), w = { x: s.O.x + x, z: s.O.z + z }, G = this.M.G.grupo({ id: 'filho:' + i, sala: s.id, x: w.x, z: w.z, raio: 0.5, lugares: [[w.x, ALTO, w.z, b.yaw, look(f), f.p, this.escala(f)]], crianca: true, pose: 'lar' }), e = G.g[0], X = { i, f, b, G, e, L: [], q: '', t: 1 + random() * 3, s }; e.kk = 0; e.intocavel = true; e.fora = fora; this.X.push(X); if (sono) this.deita(X); else if (!fora) { X.q = 'chao'; if (!f.novo) this.n.daqui(0.9 + i * 0.5, () => this.corre(X)); } this.n.lugar({ id: 'filho:' + i, sala: s.id, pos: e.pos, x: w.x, z: w.z, r: 1.4, texto: () => (X.q === 'cama' ? `Ao pé de ${f.n}` : `Brincar com ${f.n}`), quando: () => !e.fora && !this.n.act && !f.novo, faz: () => this.fala(X).catch(x => this.n.erro('familia', x)) }); });
    const novo = this.F.findIndex((f, i) => f.novo && this.B[i]); if (novo >= 0) this.n.daqui(0.35, () => this.apresenta(novo, s).catch(e => this.n.erro('familia', e))); else if (this.pode() && this.S.humor >= 60 && this.F.length < this.cabem && !this.S.hoje.ideia) { this.S.hoje.ideia = 1; this.n.daqui(9, () => { const e = this.M.lar.e; if (e && !this.n.falando && !this.n.act && this.M.lar.sala) this.M.diz(e, T.FILHO.ideia, this.M.a.p, 3.4); }); }
  }
  larga() { for (const X of this.X) { X.G.tira(); this.n.tira('filho:' + X.i); } this.X = []; }
  // O sítio aos pés da cama
  pe(b, s) { const C = this.M.lar.chao(s), [x, z] = b.q.P(b.berco ? 0.75 : -0.1, b.berco ? 0 : 1.35), k = C.cel(x, z); return k < 0 ? [x, z] : C.ponto(k); }
  // Vai a pé até (x, z), coordenadas da sala; fim() à chegada
  anda(X, x, z, { yaw, v = 1.5, fim } = {}) { const s = X.s, e = X.e; X.L = this.M.lar.chao(s).caminho(e.pos.x - s.O.x, e.pos.z - s.O.z, x, z); X.fim = fim; X.yaw = yaw; e.vq = v; e.kk = 0; e.km = null; this.levanta1(X); }
  levanta1(X) { const e = X.e; if (e.aposPose) { e.aposPose = null; e.naoOlha = false; if (e._b) levantado(e._b); const [x, z] = this.pe(X.b, X.s); e.pos.x = e.hx = X.s.O.x + x; e.pos.z = e.hz = X.s.O.z + z; e._b?.root.rotation.set(0, e.yaw, 0); if (X.b.manta) X.b.manta.visible = false; } if (e.senta) { e.senta = 0; e.st = 'idle'; } e.hy = ALTO; }
  passos(X) { const e = X.e, O = X.s.O, q = X.L[0]; if (!q) return; e.hx = O.x + q[0]; e.hz = O.z + q[1]; const d = hypot(e.pos.x - e.hx, e.pos.z - e.hz); e.anda = true; if (d < (X.L.length > 1 ? 0.24 : 0.16)) { X.L.shift(); if (!X.L.length) { e.vq = 0; if (X.yaw !== undefined) e.hyaw = X.yaw; const f = X.fim; X.fim = null; f?.(); } } }
  // Alguém chegou: a correr à porta
  corre(X) { const { g, n } = this, s = X.s, J = g.player; if (n.dentro !== s || n.act || n.falando || X.e.fora || X.q === 'cama') return; const x = J.pos.x - s.O.x, z = J.pos.z - s.O.z, a = atan2(X.e.pos.x - J.pos.x, X.e.pos.z - J.pos.z), d = 0.95 + X.i * 0.2; X.q = 'ola'; X.t = 8; this.anda(X, x + sin(a + X.i * 0.6) * d, z + cos(a + X.i * 0.6) * d, { v: 2.6, fim: () => { this.vira(X); X.e.kk = POSE.acena; const h = g.sky.hour, aula = X.aula || this.anos(X.f) >= 5 && this.util() && h > 12.9 && h < 20 && random() < 0.4; X.aula = false; this.fala1(X, aula ? T.ESCOLA.notas : T.MIUDO.ola[this.fase(X.f)]); this.n.daqui(2.2, () => { if (X.q === 'ola') X.e.kk = 0; }); } }); }
  vira(X, P = this.g.player.pos) { const e = X.e; e.hyaw = atan2(P.x - e.pos.x, P.z - e.pos.z); }
  fala1(X, L, seg) { const e = X.e; if (e.fora) return; const t = this.M.txt(typeof L === 'string' ? L : tira(L), this.p(X.f)); this.g.vida.fala.diz(e, t, seg || clamp(1.6 + t.length * 0.05, 2, 4), 1.95 * this.escala(X.f) + 0.15); }
  gosta(v) { if (this.F.length) this.M.humor(v); }
  deita(X) { const e = X.e, b = X.b, O = X.s.O, esc = this.escala(X.f), [x, z] = b.q.P(0, -0.72 + 0.81 * esc); X.L = []; X.fim = null; X.q = 'cama'; e.kk = 0; e.km = null; e.senta = 0; e.vq = 0; const [px, pz] = b.q.P(0, 0); e.pos.x = e.hx = O.x + px; e.pos.z = e.hz = O.z + pz; e.hyaw = e.yaw = b.yaw; e.hy = ALTO; e.naoOlha = true; e.aposPose = q => naCama(q, O.x + x, ALTO + b.topo, O.z + z, b.yaw, { r: 0, t: this.g.time, s: 0.8, alm: 0.05 }); if (b.manta) b.manta.visible = true; }

  // O dia-a-dia: brincam, lêem, andam de um lado para o outro, vão para a cama e voltam da escola
  vive(s, dt) {
    const { g, n } = this; for (const b of this.B) if (b?.berco) this.balanca(b, dt); for (const X of this.X) {
      const e = X.e, f = X.f; if (X.s !== s) continue; if (e.fora) { if (!this.naEscola(f) && !this.dorme(f) && !n.act) { /* voltou da escola */ const [x, z] = s.saidaP; e.fora = false; e.pos.x = e.hx = s.O.x + x; e.pos.z = e.hz = s.O.z + z; e.hyaw = e.yaw = PI; g.audio.porta?.('madeiraAbre', e.pos.x, ALTO + 1, e.pos.z); X.q = 'chao'; X.aula = true; this.corre(X); } continue; }
      this.passos(X); if (X.mao || n.act || n.falando || g.cut) continue; if (X.q !== 'cama' && this.dorme(f) && !X.L.length) { if (X.q !== 'sono') { X.q = 'sono'; this.fala1(X, T.MIUDO.sono); const [x, z] = this.pe(X.b, s); this.anda(X, x, z, { v: 1, fim: () => this.deita(X) }); } continue; } if (X.q === 'cama') { if (!this.dorme(f)) { this.levanta1(X); X.q = 'chao'; X.t = 1; } continue; } if (this.naEscola(f) && !X.L.length) { const [x, z] = s.saidaP; X.q = 'sai'; this.fala1(X, ['Vou para a escola! Até logo!', 'A avó já está lá em baixo!']); this.anda(X, x, z + 0.2, { fim: () => { e.fora = true; g.peds.desencarna(e); } }); continue; }
      const d = hypot(e.pos.x - g.player.pos.x, e.pos.z - g.player.pos.z); if (X.L.length) continue; if (d < 1.5 && !e.kk) this.vira(X); if ((X.t -= dt) > 0) continue; X.t = 9 + random() * 12; if (random() < 0.36 && d < 4.5) { this.vira(X); this.fala1(X, T.MIUDO.solta); continue; } this.brinca(X, s);
    }
  }
  brinca(X, s) { const C = this.M.lar.chao(s), e = X.e, r = random(), [bx, bz] = this.pe(X.b, s); let p = [bx, bz]; if (r > 0.4) { const L = C.cantos(5); const k = r > 0.7 ? C.largo(random() * 4 - 2, random() * 4 - 2, 0.3) : pick(L); if (k) p = k; } const q = pick([[POSE.ajoelha, null], [POSE.le, 'livro'], [POSE.danca, null], [0, null], [POSE.olha, null]]); this.anda(X, p[0], p[1], { v: 1.2 + random() * 0.8, yaw: random() * 6.28, fim: () => { if (X.q === 'chao' || X.q === 'ola') { e.kk = q[0]; e.km = q[1]; X.q = 'chao'; } } }); }
  // O berço mexe-se quando se embala; de vez em quando chora
  balanca(b, dt) { const g = this.g, n = this.n; b.w = damp(b.w, b.emb ? 1 : 0, 2, dt); b.berco.rotation.z = sin((b.fa ?? g.time * 2) * 1) * 0.13 * b.w; b.bebe.position.y = 0.35 + (b.chora ? abs(sin(g.time * 9)) * 0.007 : sin(g.time * 1.9) * 0.0015); b.t = (b.t ?? 16 + random() * 20) - dt; if (b.t > 0 || n.act || n.falando || g.cut || b.f.novo) return; if (!b.chora) { b.chora = 1; b.vez = 0; } b.t = 5.5; const w = this.M.lar.sala; if (w) choro(g, w.O.x + b.x, w.O.z + b.z, 3); if (++b.vez === 2) { const e = this.M.lar.e; if (e) this.M.diz(e, T.BEBE.chora, this.M.a?.p); } if (b.vez > 7) { b.chora = 0; b.t = 90 + random() * 90; } }

  // ---------- À mesa ----------
  senta(X, p, L) { const K = []; for (const Q of this.X) { const i = L[K.length]; if (i === undefined || !X.lug[i] || Q.e.fora || Q.q === 'cama' || Q.q === 'sono') continue; const c = X.lug[i], e = Q.e, O = Q.s.O, esc = this.escala(Q.f), a = 0.915 * esc - 0.475; Q.L = []; Q.q = 'mesa'; Q.mao = 1; e.vq = 0; this.levanta1(Q); e.pos.x = e.hx = O.x + c[0] + sin(c[2]) * 0.05; e.pos.z = e.hz = O.z + c[1] + cos(c[2]) * 0.05; e.yaw = e.hyaw = c[2]; e.senta = max(0.012, a); e.hy = e.pos.y = ALTO + max(0, 0.012 - a); e.ks = POSE.mesa; X.prato(p, i); K.push({ p: this.p(Q.f), X: Q }); } return K; }
  levanta() { for (const X of this.X) if (X.q === 'mesa') { this.levanta1(X); X.mao = 0; X.e.ks = null; X.e.pos.y = ALTO; X.q = 'chao'; X.t = 0.5; } }

  // ---------- Falar com eles ----------
  async fala(X) {
    const { n, M } = this, f = X.f, H = this.S.hoje, e = X.e, nome = f.n, h = this.g.sky.hour, corpo = { pos: e.pos, b: e._b }, tx = L => M.txt(typeof L === 'string' ? L : tira(L), this.p(f)), fala = (t, o) => n.conversa(nome, [].concat(t), o, { corpo, seg: 24 }); if (X.q === 'cama') { const o = [...(H.conta ? [] : [{ t: 'Contar uma história', v: 'conta' }]), { t: 'Dorme bem', v: 'x' }], v = await fala(tx(H.conta ? T.MIUDO.sono : T.CONTA.pede), o); if (v === 'conta') await this.conta(X); return; }
    if (X.n > 2 && this.g.time - X.tn < 100) { this.vira(X); this.fala1(X, T.MIUDO.cansa); return; } X.L = []; X.fim = null; X.mao = 1; this.vira(X); e.hx = e.pos.x; e.hz = e.pos.z; e.kk = 0; e.km = null; X.q = 'chao'; try {
      if (!f.c && this.anos(f) >= 4) { f.c = 1; const q = this.pergunta(), v = await fala(tx(q[0]), q[1].map((r, i) => ({ t: tx(r[0]), v: i }))); if (v === null) return; const r = q[1][v]; M.humor(1 + r[1] * 3); e.kk = r[1] > 0.5 ? POSE.festeja : 0; await fala(tx(r[2])); e.kk = 0; }
      const escola = this.anos(f) >= 5 && this.util() && h >= 6.2 && h < 7.5 && !H.escola && ESCOLA.feita, O = [{ t: T.BRINCA.palmas, v: 'palmas' }, { t: T.BRINCA.esconde, v: 'esconde' }, ...(escola ? [{ t: T.ESCOLA.vamos, v: 'escola' }] : []), ...(this.anos(f) >= 6 && !H.estudo ? [{ t: 'Os trabalhos de casa', v: 'estudo' }] : []), ...(!H.boneca && BRINQUEDOS.some(k => n.m.lojas?.mochila[k] > 0) ? [{ t: 'Trouxe-te uma prenda', v: 'boneca' }] : []), ...(H.cinco ? [] : [{ t: 'Dá cá mais cinco!', v: 'cinco' }]), { t: 'Até já', v: 'x' }], v = await fala(tx(h > 13 && h < 20 && O.some(o => o.v === 'estudo') && random() < 0.6 ? T.ESTUDA.ajuda : T.BRINCA.que), O); X.mao = 0; if (v === 'x' || !v) return; X.n = this.g.time - (X.tn ?? -999) < 100 ? (X.n || 0) + 1 : 1; X.tn = this.g.time; await this[v](X); X.tn = this.g.time;
      if (v !== 'escola' && n.dentro === X.s && random() < 0.5) n.daqui(0.8, () => { if (n.dentro === X.s && !n.falando && !n.act) this.fala1(X, T.MIUDO.bom); });
    } finally { X.mao = 0; X.t = 4; }
  }
  pergunta() { this.feitas ||= []; if (this.feitas.length >= T.PORQUE.length) this.feitas.length = 0; const q = pick(T.PORQUE.filter(p => !this.feitas.includes(p))); this.feitas.push(q); return q; }
  brincou(v) { const H = this.S.hoje; H.brincou = 1; this.M.humor(v); this.g.save(); }
  // Frente a frente num sítio desafogado: devolve o ponto e de onde se vê
  frente(X, d = 0.95) { const s = X.s, J = this.g.player, C = this.M.lar.chao(s), k = C.largo((X.e.pos.x + J.pos.x) / 2 - s.O.x, (X.e.pos.z + J.pos.z) / 2 - s.O.z, 0.3) || [0, 0, 1]; let yaw = 0, m = -1; for (let i = 0; i < 12; i++) { const w = i * PI / 6, v = min(this.M.lar.vista(s.O.x + k[0], s.O.z + k[1], w), 3.2); if (v > m + 0.05) { m = v; yaw = w; } } const lado = yaw + PI / 2, x = s.O.x + k[0], z = s.O.z + k[1]; return { x, z, yaw, J: [x + sin(lado) * d / 2, z + cos(lado) * d / 2, lado + PI], M: [x - sin(lado) * d / 2 - s.O.x, z - cos(lado) * d / 2 - s.O.z, lado], P: new THREE.Vector3(x + sin(yaw) * min(m - 0.25, 2.5), ALTO + 1.35, z + cos(yaw) * min(m - 0.25, 2.5)), A: new THREE.Vector3(x, ALTO + 0.86, z) }; }
  // Prende os dois frente a frente enquanto corre(R) dura
  async jogo(X, nome, d, corre) {
    const { g, n } = this, s = X.s, e = X.e; let fim = false; if (g.cut || !n.comeca(nome, () => { fim = true; })) return; const Q = this.frente(X, d), G = new Guia(g).liga(), vivo = () => !fim && n.dentro === s && !g.dying; X.mao = 1; try { G.vai(Q.J[0], Q.J[1], Q.J[2], 1.7); this.anda(X, Q.M[0], Q.M[1], { yaw: Q.M[2], v: 1.7 }); n.m.gente.olho.usa((P, A) => { P.copy(Q.P); A.copy(Q.A); return 48; }, this, 0.6); const lim = g.time + 5; await n.m.gente.cada(() => !vivo() || g.time > lim || G.la && !X.L.length); e.hyaw = Q.M[2]; if (vivo()) await corre({ G, vivo, Q }); } finally { n.m.gente.olho.solta(this); G.larga(); X.mao = 0; e.kk = 0; e.km = null; X.t = 3; if (n.act?.nome === nome) n.acaba('fim'); }
  }
  palmas(X) {
    const { g, n } = this, f = X.f, e = X.e; return this.jogo(X, 'palmas', 0.92, async ({ G, vivo }) => {
      G.pose = POSE.aplaude; e.kk = POSE.aplaude; const R = new Ritmo(g, { teclas: Array.from({ length: 12 }, () => 'E'), bpm: round(78 + this.anos(f) * 3), cada: 1, ini: 4, titulo: `Palmas com ${f.n}` }), lim = g.time + 24; try { await n.m.gente.cada(dt => { if (!vivo() || g.time > lim) return true; g.hud.prompt('<b>E</b> Bater palmas'); const r = R.update(dt); if (r) { g.audio.burst?.(0.05, r > 1 ? 1900 : 1500, 900, 0.2, 'bandpass', 0.9); if (r > 1 && random() < 0.25) g.audio.voz?.('riso', e.pos.x, ALTO + 1, e.pos.z, 1.7); } return R.fim; }); } finally { R.fecha(); } if (!vivo()) return; const b = R.nota > 0.5; G.pose = 0; e.kk = b ? POSE.festeja : 0; this.brincou(b ? 6 : 3); await n.conversa(f.n, [this.M.txt(tira(b ? T.BRINCA.palmasFim : ['Quase! Outra vez?', 'Eu ensino-te. É fácil!']), this.p(f))], null, { corpo: { pos: e.pos, b: e._b }, livre: true }); });
  }
  cinco(X) { const { g, n } = this, e = X.e, f = X.f, alto = ALTO + 1.38 * this.escala(f) + 0.12; return this.jogo(X, 'cinco', 0.8, async ({ vivo, Q }) => { const P = new THREE.Vector3(Q.x, alto, Q.z), J = g.player.b; let t = 0, som = false; try { await n.m.gente.cada(dt => { t += dt; const k = t < 0.6 ? 0 : 1; P.y = alto - 0.1 + min(1, t / 0.6) * 0.12; if (t > 0.15 && t < 1.15) { J.segura('D', P, 0.05); e._b?.segura?.('D', P, 0.05); } if (k && !som) { som = true; g.audio.burst?.(0.06, 2100, 700, 0.3, 'bandpass', 0.8); } return !vivo() || t > 1.15; }); } finally { J.segura('D', null); e._b?.segura?.('D', null); } if (!vivo()) return; this.S.hoje.cinco = 1; this.M.humor(2); e.kk = POSE.festeja; this.fala1(X, T.MIUDO.cinco, 2); await n.espera(1.3); }); }
  // O brinquedo passa de mão em mão: a boneca de pano, o carrinho de lata ou o pião
  boneca(X) { const { g, n } = this, e = X.e, M = n.m.lojas.mochila, b = BRINQUEDOS.find(k => M[k] > 0); if (!b) return; X.mao = 1; return new Promise(r => { let q = null; q = troca(g, e, [[b, 1]], () => { X.mao = 0; const deu = !!q && q.k > 0; if (deu) { if (--M[b] < 1) delete M[b]; this.S.hoje.boneca = 1; this.brincou(6); e.kk = POSE.festeja; X.t = 3; this.fala1(X, b === 'boneca' ? T.BONECA : T.BRINQUEDO, 3); } else g.hud.toast('Chega mais perto'); r(); }); }); }
  // Às escondidas: conta-se até três às escuras e procura-se pelos cantos da casa. O riso denuncia
  sitios(s) { const o = this.M.lar.o, C = this.M.lar.chao(s), [mx, mz] = o.lug[2], L = [['debaixo da cama', o.cama.P(-o.cama.larg / 2 - 0.35, 0.4), 'Espreitar debaixo da cama'], ['atrás do sofá', o.sofa.P(o.sofa.larg / 2 + 0.3, 0.3), 'Espreitar atrás do sofá'], ['no guarda-roupa', o.roupa, 'Abrir o guarda-roupa'], ['na casa de banho', o.banho, 'Espreitar atrás da cortina'], ['na cozinha', o.cozinha, 'Abrir o armário da cozinha'], ['debaixo da mesa', [mx, mz], 'Espreitar debaixo da mesa']]; return L.filter(q => q[1]).map(([k, q, t]) => { const c = C.cel(q[0] ?? q.x, q[1] ?? q.z), p = c < 0 ? null : C.ponto(c); return p && { k, t, x: s.O.x + p[0], z: s.O.z + p[1], l: p }; }).filter(Boolean); }
  async esconde(X) {
    const { g, n, M } = this, s = X.s, e = X.e, f = X.f, J = g.player; let fim = false; if (g.cut || !n.comeca('esconde', () => { fim = true; })) return; const L = this.sitios(s), vivo = () => !fim && n.dentro === s && !g.dying; let A = pick(L.filter(q => hypot(q.x - J.pos.x, q.z - J.pos.z) > 1.8)) || pick(L), erros = 0, tr = 2.5, t = 0, achou = false; X.mao = 1; X.L = []; try {
      g.cut = true; g.fade(1); await pausa(420); g.hud.diz(n.nome(), T.BRINCA.conta[0]); e.fora = true; g.peds.desencarna(e); await pausa(1900); g.cut = false; g.fade(0); if (!vivo()) return; g.hud.toast(`${f.n} escondeu-se. Segue o riso!`);
      await n.m.gente.cada(dt => {
        if (!vivo() || achou) return true; t += dt; if ((tr -= dt) < 0) { tr = 4.2 + random() * 2; g.audio.voz?.('riso', A.x, ALTO + 0.6, A.z, 1.75); } let b = null, m = 1.25; for (const q of L) { if (q.ja) continue; const d = hypot(q.x - J.pos.x, q.z - J.pos.z); if (d < m) { m = d; b = q; } } if (!b || !n.accao('esconde:' + b.k, b.t, { d: -1 + m * 0.1 })) return t > 70 || erros >= 4; g.audio.porta?.('madeira', b.x, ALTO + 0.8, b.z); if (b === A) { achou = true; return true; } b.ja = 1; erros++; const d = hypot(b.x - A.x, b.z - A.z); g.vida.fala.diz(d < 3 ? { x: A.x, y: ALTO + 1, z: A.z } : { x: b.x, y: ALTO + 1.2, z: b.z }, M.txt(tira(d < 3 ? T.BRINCA.morno : T.BRINCA.frio), this.p(f)), 2, 0.4); return erros >= 4; });
      if (!vivo()) return; e.fora = false; e.pos.x = e.hx = A.x; e.pos.z = e.hz = A.z; this.vira(X); e.yaw = e.hyaw; e.kk = POSE.festeja; g.audio.voz?.('riso', A.x, ALTO + 0.8, A.z, 1.7); if (achou && erros < 2) g.audio.success?.(); this.brincou(achou ? 6 - erros * 0.5 : 5); await n.conversa(f.n, [M.txt(tira(achou ? T.BRINCA.achou : T.BRINCA.ganhou), this.p(f))], null, { corpo: { pos: e.pos, b: e._b }, livre: true });
    } finally { if (g.cut && !g.dying) { g.cut = false; g.fade(0); } e.fora = false; e.kk = 0; X.mao = 0; X.t = 4; if (n.act?.nome === 'esconde') n.acaba('fim'); }
  }
  // Três perguntas do caderno
  async estudo(X) {
    const { g, n, M } = this, f = X.f, e = X.e, corpo = { pos: e.pos, b: e._b }, fala = (t, o) => n.conversa(f.n, [].concat(t), o, { corpo, seg: 30 }); X.mao = 1; e.kk = POSE.le; e.km = 'livro'; let certas = 0; this.lidas ||= []; if (this.lidas.length > T.ESTUDO.length - 3) this.lidas.length = 0; try { for (const [p, R] of baralha(T.ESTUDO.filter(q => !this.lidas.includes(q[0]))).slice(0, 3)) { this.lidas.push(p); const v = await fala(p, baralha(R.map((t, i) => ({ t, v: i })))); if (v === null) return; if (v === 0) certas++; g.audio.ui?.(v ? 2 : 1); await fala(M.txt(tira(v ? T.ESTUDA.errado : T.ESTUDA.certo).replace('{certa}', R[0]), this.p(f))); } this.S.hoje.estudo = 1; this.brincou(2 + certas); e.kk = POSE.festeja; e.km = null; await fala(M.txt(certas === 3 ? T.ESTUDA.fim[1] : T.ESTUDA.fim[0], this.p(f))); } finally { X.mao = 0; e.kk = 0; e.km = null; }
  }
  // Uma história ao pé da cama: quem conta escolhe por onde vai
  async conta(X) {
    const { g, n, M } = this, s = X.s, b = X.b; let fim = false; if (g.cut || !n.comeca('conta', () => { fim = true; })) return; const C = M.lar.chao(s), c = C.cel(...b.q.P(-0.75, -0.1)), [x, z] = c < 0 ? this.pe(b, s) : C.ponto(c), G = new Guia(g).liga(), vivo = () => !fim && n.dentro === s && !g.dying, [cx, cz] = b.q.P(0, -0.35), h = pick(T.HISTORIAS.filter(q => q !== this.ultima)); this.ultima = h; try {
      G.vai(s.O.x + x, s.O.z + z, atan2(cx - x, cz - z), 1.5); const lim = g.time + 4; await n.m.gente.cada(() => !vivo() || G.la || g.time > lim); if (!vivo()) return; G.pose = POSE.le; G.segura('livro'); const q = M.casas.camara(s, (cx + x) / 2, 0.85, (cz + z) / 2, (x - cx) * 0.5 + sin(b.yaw) * 1.2, (z - cz) * 0.5 + cos(b.yaw) * 1.2, 2.5, 1.7); n.m.gente.olho.usa((P, A) => { P.copy(q.P); A.copy(q.A); return 48; }, this, 0.7); g.hud.zona(h.n, 'Uma história');
      for (const [t, R] of h.P) { const v = await n.conversa(n.nome(), [t], R && R.map((r, i) => ({ t: r[0], v: i })), { livre: true, seg: 40 }); if (!vivo() || v === null) return; if (R) { await n.conversa(n.nome(), [R[v][1]], null, { livre: true }); if (!vivo()) return; } } this.S.hoje.conta = 1; this.brincou(7); const e = M.lar.e; if (e && !e.gone && M.lar.ja !== 'cama') M.diz(e, T.CONTA.fim, M.a?.p); else g.hud.toast(`${X.f.n} já dorme`, 'bom');
    } finally { n.m.gente.olho.solta(this); G.larga(); if (n.act?.nome === 'conta') n.acaba('fim'); }
  }
  // Embalar devagar, ao compasso de uma cantiga
  async embala(b) {
    const { g, n, M } = this, s = M.lar.sala, f = b.f; if (!s) return; if (!b.chora) { M.diz({ x: s.O.x + b.x, y: ALTO + 0.9, z: s.O.z + b.z }, f.n ? [`${f.n} dorme. Que sossego!`, 'Chiu… Está a sonhar.', 'Tem a mão fechada, como quem guarda um segredo.'] : ['Chiu… Está a dormir.'], null, 2.6); return; } let fim = false; if (g.cut || !n.comeca('embala', () => { fim = true; })) return; const C = M.lar.chao(s), c = C.cel(...b.q.P(0.72, 0.1)), [x, z] = c < 0 ? this.pe(b, s) : C.ponto(c), G = new Guia(g).liga(), vivo = () => !fim && n.dentro === s && !g.dying; let R = null;
    try {
      G.vai(s.O.x + x, s.O.z + z, atan2(b.x - x, b.z - z), 1.5); const lim = g.time + 4; await n.m.gente.cada(() => !vivo() || G.la || g.time > lim); if (!vivo()) return; G.pose = POSE.mexe; const q = M.casas.camara(s, b.x, 0.5, b.z, (x - b.x) * 0.55 + sin(b.yaw), (z - b.z) * 0.55 + cos(b.yaw), 1.9, 1.75); n.m.gente.olho.usa((P, A) => { P.copy(q.P); A.copy(q.A); return 46; }, this, 0.7); b.emb = 1; R = new Ritmo(g, { teclas: Array.from({ length: 8 }, () => 'E'), bpm: 50, cada: 1, ini: 3, titulo: T.BEBE.titulo }); let k = -1; const ate = g.time + 26;
      await n.m.gente.cada(dt => { if (!vivo() || g.time > ate) return true; b.fa = R.b * PI; g.hud.prompt('<b>E</b> Embalar'); R.update(dt); const i = floor(R.i / 2); if (i !== k && i < 4) { k = i; g.hud.diz(n.nome(), T.BEBE.canta[i]); } return R.fim; }); if (!vivo()) return; const bem = R.nota > 0.4; if (bem) { b.chora = 0; b.t = 120 + random() * 120; g.audio.success?.(); this.brincou(5); } else b.t = 3; const e = M.lar.e; if (e) M.diz(e, bem ? T.BEBE.dorme : T.BEBE.custa, M.a?.p); else g.hud.toast(bem ? 'Adormeceu' : 'Ainda não adormeceu. Mais devagar', bem ? 'bom' : 'alerta');
    } finally { R?.fecha(); b.emb = 0; b.fa = undefined; n.m.gente.olho.solta(this); G.larga(); if (n.act?.nome === 'embala') n.acaba('fim'); }
  }

  // ---------- A escola ----------
  // Leva-se até ao portão; do lado de lá das grades é com a setora
  async escola(X) {
    const { g, n, M } = this, f = X.f, s = X.s, J = g.player, L = [130.1, 277.8]; if (!ESCOLA.feita || !this.livre() && !n.act) return; const dados = [look(f), f.p, this.escala(f)]; await s.sai({ x: L[0], z: L[1], y: g.city.ground(...L) + 0.05, yaw: PI / 2 }); let fim = false; if (n.dentro || g.dying || !n.comeca('escola', () => { fim = true; })) return; const vivo = () => !fim && !g.dying, U = traje(dados[0], '#f1f1ec', '#26314a'), Y = g.city.ground(133, 277.8), K = M.G.grupo({ id: 'filho:escola', x: 133, z: 277.8, raio: 1, lugares: [[132.55, Y, 277.8, OESTE, U, dados[1], dados[2]]], crianca: true, pose: 'lar' }), e = K.g[0], G = new Guia(g).liga(); e.kk = 0; e.intocavel = true; try {
      G.vai(130.35, 277.8, PI / 2, 1.5); n.m.gente.olho.usa((P, A) => { P.set(128.3, Y + 1.95, 276.1); A.set(132.6, Y + 0.95, 278); return 50; }, this, 0.05, true); await n.espera(0.9); if (!vivo()) return; G.pose = POSE.acena; await n.conversa(n.nome(), [M.txt(T.ESCOLA.porta[0], null)], null, { livre: true }); if (!vivo()) return; e.kk = POSE.acena; await n.conversa(f.n, [M.txt(tira(T.ESCOLA.miudo), this.p(f))], null, { livre: true, corpo: { pos: e.pos, b: e._b } }); if (!vivo()) return; e.kk = 0; e.vq = 2.7; e.hx = ESCOLA.portas[1].x - 2.6; e.hz = ESCOLA.portas[1].z; await n.espera(1.5); g.hud.diz('Setora', tira(T.ESCOLA.setora)); await n.espera(2); this.S.hoje.escola = 1; M.humor(5); g.stats.escola = (g.stats.escola || 0) + 1; g.save(); if (!vivo()) return;
      G.pose = 0; const v = await n.escolhe([{ t: 'Voltar para casa', v: 1 }, { t: 'Ficar por aqui', v: 0 }], 20); if (v && vivo()) { const F = M.casas.F[this.S.casa]; g.cut = true; g.fade(1); await pausa(450); n.m.gente.olho.solta(this); G.larga(); if (n.act?.nome === 'escola') n.acaba('fim'); J.place(F.x, F.y + 0.05, F.z, F.yaw + PI); J.cam.t = null; g.focus.copy(J.pos); g.cut = false; g.fade(0); }
    } finally { n.m.gente.olho.solta(this); G.larga(); if (n.act?.nome === 'escola') n.acaba('fim'); if (g.cut && !g.dying) { g.cut = false; g.fade(0); } n.daqui(7, () => K.tira()); }
  }

  // ---------- Chegou mais alguém ----------
  // À roda do berço ou da cama nova: onde fica quem joga (eu), a outra pessoa (par) e a criança (x, z), e os dois planos (V) da câmara
  roda(b, s) {
    const C = this.M.lar.chao(s), K = this.M.casas, P = (x, z) => b.q.P(x, z), [ox, oz] = P(0, 0), livre = p => C.livre(...P(...p)), dist = c => c.P.distanceTo(c.A), cam = (p, y, D, d, h, f) => { const [x, z] = P(...p); let m = null, r = -1; for (const [dx, dz, v = 1] of D) { const [ax, az] = P(dx, dz), c = K.camara(s, x, y, z, ax - ox, az - oz, d, h), k = dist(c) * v; if (k > r) { r = k; m = c; } } m.f = f; return m; }, ponto = (x, y, z) => { const [a, c] = P(x, z); return new THREE.Vector3(s.O.x + a, ALTO + y, s.O.z + c); };
    if (b.berco) {
      const Q = (b.lado ? [[[-0.62, -1.0], [0.1, -0.95]]] : [[[-0.76, 0.05], [0.76, 0.05]], [[-0.76, 0.05], [0, -0.95]], [[0.76, 0.05], [0, -0.95]], [[-0.76, 0.05], [0.62, 0.8]], [[0.76, 0.05], [-0.62, 0.8]], [[-0.76, -0.1], [-0.7, 0.7]], [[0.76, -0.1], [0.7, 0.7]]]), q = Q.find(q => q.every(livre)), [x, z] = P(0, -0.05);
      /* Entre duas camas não cabe ninguém dos lados: ficam os dois aos pés do berço e a câmara vê-os por cima da cama do lado */
      if (!q && !b.lado) { let V = null; for (const z of [0.95, 1.15]) for (const x of [0, 0.25, -0.25, 0.5, -0.5]) V ||= [[x - 0.42, z], [x + 0.42, z]].every(livre) ? [[x - 0.42, z], [x + 0.42, z]] : null; V ||= [[-0.42, 1.1], [0.42, 1.1]]; return { eu: P(...V[0]), par: P(...V[1]), x, z, V: [cam([V[0][0] / 2 + V[1][0] / 2, 0.42], 1.02, [[-1, -0.42], [1, -0.42]], 2.3, 1.74, 48), { P: ponto(0.04, 1.24, 0.68), A: ponto(0, 0.46, -0.12), f: 46 }] }; }
      const [eu, par] = q || Q[0]; return { eu: P(...eu), par: P(...par), x, z, V: [b.lado ? cam([-0.06, -0.48], 1.0, [[-0.82, 0.574]], 2.05, 1.72, 48) : cam([0, -0.05], 0.98, [[0, 1, 1.08], [0.4, 1], [-0.4, 1]], 2.6, 1.78, 48), { P: ponto(0.04, 1.24, 0.68), A: ponto(0, 0.46, -0.12), f: 46 }] };
    }
    // De frente para a criança: aos pés da cama ou de um dos lados. d: para onde ficam os adultos; o: a que distância da cama está ela
    let m = null, v = -1; for (const [dx, dz, o, z0] of b.lado ? [[-1, 0, 0.82, 0.1]] : [[0, 1, 1.2, 0], [-1, 0, 0.82, 0.3], [1, 0, 0.82, 0.3]]) for (const l of [0, -0.35, 0.35, -0.6, 0.6]) for (const e of [0.5, 0.4]) { const c = [dx * o, dz * o + z0], em = (a, w) => [c[0] + dx * a - dz * w, c[1] + dz * a + dx * w], A = em(0.95, l - e), B = em(0.95, l + e); if (![c, A, B, em(1.25, l - e), em(1.25, l + e)].every(livre)) continue; const q = cam(c, 0.86, [[em(1, l)[0] - c[0], em(1, l)[1] - c[1]]], 2.4, 1.6, 50), k = dist(q) - Math.abs(l) * 0.8 + e + (dz ? 0.35 : 0); if (k > v) { v = k; m = { c, A, B, q, meio: em(0.95, l), dx, dz }; } }
    if (!m) { const p = this.pe(b, s), k = C.largo(p[0], p[1], 0.6) || p, c = K.camara(s, p[0], 0.86, p[1], k[0] - p[0] || 1, k[1] - p[1], 2.3, 1.6); c.f = 52; return { eu: k, par: k, x: p[0], z: p[1], V: [c, c] }; }
    const [x, z] = P(...m.c), { dx, dz } = m; return { eu: P(...m.A), par: P(...m.B), x, z, V: [m.q, cam(m.meio, 1.12, [[-dx + dz * 0.5, -dz + dx * 0.5], [-dx - dz * 0.5, -dz - dx * 0.5], [-dx * 0.7 + dz * 0.9, -dz * 0.7 + dx * 0.9], [-dx * 0.7 - dz * 0.9, -dz * 0.7 - dx * 0.9]], 2.5, 1.62, 48)] };
  }
  async apresenta(i, s) {
    const { g, n, M } = this, f = this.F[i], b = this.B[i], X = this.X.find(x => x.f === f), L = M.lar, a = M.a; if (!f?.novo || n.dentro !== s || g.cut || n.act || n.falando) return; let fim = false; if (!n.comeca('chegou', () => { fim = true; })) return; const vivo = () => !fim && n.dentro === s && !g.dying, G = new Guia(g).liga(), ped = L.e && !L.e.gone ? L.e : null; let plano = 0;
    try {
      const R = this.roda(b, s), [ax, az] = R.eu, [ex, ez] = R.par; g.cut = true; g.fade(1); await pausa(420); const a0 = atan2(R.x - ax, R.z - az); g.player.place(s.O.x + ax, ALTO + 0.05, s.O.z + az, a0); G.yaw = a0; if (ped) { ped.ia = null; if (ped.aposPose) L.ergue(ped); ped.senta = 0; ped.larga(); ped.pos.x = s.O.x + ex; ped.pos.z = s.O.z + ez; ped.yaw = atan2(R.x - ex, R.z - ez); ped.fita = { x: s.O.x + R.x, y: ALTO + (b.berco ? 0.55 : 1), z: s.O.z + R.z }; L.ja = 'pe'; L.anda = false; } n.m.gente.olho.usa((P, A) => { const c = R.V[plano]; P.copy(c.P); A.copy(c.A); return c.f; }, this, 0.05);
      if (X) { X.mao = 1; X.L = []; X.e.pos.x = X.e.hx = s.O.x + R.x; X.e.pos.z = X.e.hz = s.O.z + R.z; X.e.hyaw = X.e.yaw = atan2((ax + ex) / 2 - R.x, (az + ez) / 2 - R.z); } await pausa(120); g.cut = false; g.fade(0); await n.espera(0.8);
      if (f.a && X) { const c = { pos: X.e.pos, b: X.e._b }, R = T.NOVO.R, v = await n.conversa(f.n, [T.NOVO.pede], R.map((r, k) => ({ t: r[0], v: k })), { corpo: c, livre: true, seg: 40 }); if (!vivo()) return; const r = R[v ?? 0]; X.e.kk = POSE.festeja; plano = 1; M.humor(4 + r[1] * 4); await n.conversa(f.n, [r[2]], null, { corpo: c, livre: true }); X.e.kk = 0; } else { if (ped && a) await M.fala(a.p, ped, M.l(T.FILHO.olha, a.p, this.p(f))); if (!vivo()) return; plano = 1; f.n = await this.batiza(f, ped, vivo); plano = 0; }
      f.novo = 0; g.save(); if (!vivo()) return; g.hud.banner(M.txt(T.FILHO.nascido[0], null), f.n, 'bom'); g.audio.success?.(); if (ped) ped.gesto(POSE.ri, 3); M.humor(10); n.m.gente.mom.dispara(`${f.n} · ${f.a ? 'Bem-vindo a casa' : 'O primeiro dia'}`.replace('Bem-vindo', f.s === 'f' ? 'Bem-vinda' : 'Bem-vindo'), 5); await n.espera(2.2); n.ensina('familia:filhos');
    } finally { if (!f.n) f.n = this.nomes(f.s)[0]; f.novo = 0; n.m.gente.olho.solta(this); G.larga(); if (X) { X.mao = 0; X.e.kk = 0; } if (ped && !ped.gone) ped.fita = null; if (g.cut && !g.dying) { g.cut = false; g.fade(0); } if (n.act?.nome === 'chegou') n.acaba('fim'); g.save(); const outro = this.F.some((x, k) => x.novo && this.B[k]); if (outro && n.dentro === s) n.daqui(1, () => this.apresenta(this.F.findIndex((x, k) => x.novo && this.B[k]), s)); }
  }
  // Um dos nomes da banda, ou outro escrito à mão
  async batiza(f, ped, vivo) {
    const { n, M } = this, a = M.a, L = this.nomes(f.s), O = [...L.map(t => ({ t, v: t })), { t: 'Escrever outro', v: 0 }], quem = a ? trato(a.p) : n.nome(); const v = await n.conversa(quem, [T.FILHO.nome], O, { corpo: ped && M.corpo(ped), livre: true, seg: 60 }); if (v) return v; if (v === null || !vivo()) return L[0]; let nome = ''; const h = n.painel({ titulo: T.FILHO.nome, sub: 'Entre 2 e 14 letras', vivo: true, voltar: 'Escolher por mim', constroi: (c, h) => { const F = el('form', 'fam-nome'), i = el('input'), b = el('button', 'go', 'É este'), e = el('p', 'erro', ''); i.type = 'text'; i.maxLength = 14; i.autocomplete = 'off'; i.spellcheck = false; i.value = nome; i.setAttribute('aria-label', 'Nome'); b.type = 'submit'; i.oninput = () => { const t = arruma(i.value); if (t !== i.value) i.value = t; e.textContent = ''; }; F.onsubmit = x => { x.preventDefault(); const t = i.value.trim(), r = regra(t); if (r) { e.textContent = r; return; } nome = t; h.fecha(); }; F.append(i, b, e); c.append(F); if (!this.g.input.touch.on) setTimeout(() => i.focus(), 60); } }); await h.espera; return nome || L[0];
  }

  // ---------- No telemóvel ----------
  passo() {
    const S = this.S, F = this.F, h = this.g.sky.hour, a = this.M.a, H = this.H, k = max(1, (S.esp?.d ?? 0) - S.dias), noites = k === 1 ? 'Falta uma noite' : `Faltam ${k} noites`; if (H) return { t: 'Está na hora!', d: H.fase === 'busca' ? `Vai buscar ${H.a.p.nome} a casa.` : H.fase === 'eu' ? 'Responde à mensagem para irem os dois.' : 'Segue para o Posto de Saúde do Rangel.' }; if (S.esp?.k === 'bebe') return { t: 'Vem aí um bebé', d: `${noites}. Dorme em casa e o tempo passa.` }; if (S.esp) return { t: 'Os papéis estão a andar', d: `${noites}. O quarto já está pronto.` };
    const G = F.filter((f, i) => i < this.cabem && !this.bebe(f)), f = G[S.dias % (G.length || 1)]; if (f && this.anos(f) >= 5 && this.util() && h >= 6 && h < 7.5 && !S.hoje.escola) return { t: `Levar ${f.n} à escola`, d: 'Das 6h15 às 7h30. Pede-se na conversa.' }; if (f && h >= 20.5 && !S.hoje.conta) return { t: `Contar uma história a ${f.n}`, d: 'Ao pé da cama, depois das 21h.' }; if (F.length && !S.hoje.brincou) return { t: f ? `Brincar com ${f.n}` : `Embalar ${F[0].n}`, d: f ? 'Palmas, escondidas ou os trabalhos de casa.' : 'Quando chorar, carrega ao ritmo, devagar.' };
    if (!F.length && a && this.pode()) return { t: 'Falar de filhos', d: `Conversa com ${a.p.nome} em casa.` }; return { t: 'Viver em família', d: 'Comam juntos, conversem e dancem. A casa feliz dá energia todos os dias.' };
  }
  app(c, F) { this.F.forEach((f, i) => { const a = floor(this.anos(f)), onde = i >= this.cabem ? 'Em casa da avó: aqui não há cama' : this.naEscola(f) ? 'Na escola até à uma' : this.dorme(f) ? 'A dormir' : 'Em casa'; c.append(F.linha({ t: `${this.nome(f)} · ${a < 2 ? 'bebé' : `${a} anos`}`, d: onde, classe: 'curto' })); }); }

  update(dt) { if (this.H) this.passaHora(dt); this.t -= dt; if (this.t > 0) return; this.t = 1; if (!this.certo) this.arruma().catch(e => this.n.erro('familia', e)); if (this.quer && !this.H && this.livre() && !this.n.pilha.length) this.hora(); }
  // ---------- Guardar ----------
  guarda() { return this.F.map(f => [f.n, f.s === 'f' ? 1 : 0, f.d, f.v, f.p, f.a ? 1 : 0, f.novo ? 1 : 0]); }
  carrega(L) { this.H = null; this.quer = 0; return (Array.isArray(L) ? L.slice(0, 3) : []).filter(Array.isArray).map(q => ({ n: typeof q[0] === 'string' && !regra(q[0]) ? arruma(q[0]).trim() : '', s: q[1] ? 'f' : 'm', d: num(q[2], 0, 1e5, 0), v: num(q[3], 0, 2, 0), p: num(q[4], 0, TONS - 1, 3), a: q[5] ? 1 : 0, novo: q[6] ? 1 : 0 })).map(f => { if (!f.n && !f.novo) f.n = pick(f.s === 'f' ? NF : NM); return f; }); }
}
