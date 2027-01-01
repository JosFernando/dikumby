// Carga sem papéis: o Kota Fardo, ao pé do porto, tem mercadoria que chegou sem guia nem factura e precisa de quem a leve à socapa. Pega-se na
// caixa, arruma-se no carro e entrega-se do outro lado da cidade. Numa operação stop podem mandar abrir a mala: ou se tem conversa, ou se paga,
// ou se fica sem nada. Tudo inventado: roupa, telemóveis e gasolina, nunca outra coisa. A regra «contra» diz por quanto se multiplica o que paga.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { SITIOS } from '../comum.js';
import { PLACES } from '../mapa.js';
import { com } from '../gente/vias.js';
import { bidao } from '../gente/moveis.js';
import { Carga } from '../gente/carga.js';
import { meioDaRua } from '../acontece/base.js';
import { clamp, fmtKz } from '../util.js';

const { hypot, atan2, max, min, round, random, floor } = Math, pick = L => L[floor(random() * L.length)], cem = v => max(100, round(v / 100) * 100), V = (x, y, z) => new THREE.Vector3(x, y, z), NOME = 'Kota Fardo', AQUI = [55.7, -471.4], CADEIA = [1255, -601], LARGOU = 22;
const caixa = c => { const g = new GB(), a = col(c), f = col('#d8c08a'); g.cbox(0, 0.19, 0, 0.5, 0.38, 0.38, a); g.cbox(0, 0.382, 0, 0.1, 0.006, 0.382, f); g.cbox(0, 0.19, 0.191, 0.1, 0.3, 0.006, f); g.cbox(0.13, 0.27, 0.193, 0.15, 0.08, 0.004, col('#f4efe2')); return g.build(); };
// dura: quanto aguenta de pancada. esconde: a sorte de passar com conversa
const CARGAS = {
  roupa: { t: 'Roupa de fardo sem guia', quem: 'a roupa', kz: 900, esconde: 0.55, faz: () => { const g = new GB(), a = col('#4f7fa8'); g.cbox(0, 0.2, 0, 0.56, 0.4, 0.4, a); for (const x of [-0.16, 0.16]) g.cbox(x, 0.2, 0, 0.05, 0.412, 0.412, col('#e8e2d0')); g.cbox(0, 0.405, 0, 0.4, 0.03, 0.26, shade(a, 1.25)); return g.build(); } },
  fones: { t: 'Telemóveis sem factura', quem: 'os telemóveis', kz: 1500, esconde: 0.35, faz: () => caixa('#a9814f') },
  gas: { t: 'Bidões de gasolina', quem: 'a gasolina', kz: 2100, esconde: 0.2, fraco: true, faz: () => { const g = new GB(); bidao(g, -0.11, 0, 0, '#e0b52a'); bidao(g, 0.11, 0, 0, '#2a68b0'); g.cbox(0, 0.02, 0, 0.44, 0.04, 0.34, col('#7a5a34')); return g.build(); } }
};
const FALA = { ola: ['Fala baixo. Tenho carga que chegou sem papéis.', 'Ninguém nos viu? Então ouve lá.', 'Paga bem, mas a polícia não pode ver.'], fica: ['Está aí no chão. Mete no carro e bazar.', 'Leva isso com jeito, e nada de conversa.'], fiado: ['Outra vez de mãos a abanar? Traz-me uma coisa inteira.'], entrega: ['Está tudo? Toma lá o teu.', 'Rápido e calado. Gosto assim.', 'Diz ao Kota que chegou bem.'] };

export default class Contrabando {
  constructor(g) {
    this.g = g; this.n = g.n; this.c = null; this.e = this.r = null; this.t = 0; this.F = {}; const n = g.n; this.carga = new Carga(g);
    n.ouve('detido', () => { if (this.c) this.perde('A polícia ficou com a carga.'); }); n.ouve('morto', () => { if (this.c) this.perde('Perdeste a carga.'); });
    n.dica({ id: 'contra', grupo: 'Trabalho', titulo: 'Carga sem papéis', txt: 'O <b>Kota Fardo</b>, ao pé do porto, paga bem a quem leva carga às escondidas. Foge das operações stop.' });
  }
  get vezes() { return clamp(this.g.comum?.regra('contra') || 1, 1, 5); }
  // O sítio dele: no passeio, ao pé do porto
  get P() { return this.p0 ||= (() => { const c = this.g.city, p = c.acha(AQUI[0], AQUI[1], 1.4, 40, 0.8) || { x: AQUI[0], z: AQUI[1] }, E = this.g.traffic.roads.nearestEdge(p.x, p.z); return { x: p.x, z: p.z, y: c.ground(p.x, p.z), yaw: E ? atan2(E.x - p.x, E.z - p.z) : 0 }; })(); }
  // A linha dele na lista de trabalhos do telemóvel
  get ficha() { const P = this.P, k = this.g.stats?.contrabando || 0; return { t: 'Carga sem papéis', d: `${fmtKz(this.paga('roupa'))} a ${fmtKz(this.paga('gas'))}. Fala com o ${NOME}, ao pé do porto. Se a polícia te mandar parar, pode correr mal.`, v: k ? `${k}×` : '', onde: { x: P.x, z: P.z }, feito: k > 0 }; }
  naMala(v) { const c = this.c; return !!c && c.fase === 'viagem' && c.v === v; }
  paga(k) { return cem(CARGAS[k].kz * this.vezes); }

  // ---------- As duas pessoas ----------
  pessoa(q, look, nome) { const g = this.g, e = g.peds.spawn({ pos: V(q.x, g.city.ground(q.x, q.z), q.z), look, set: { keep: true, friend: true, st: 'idle', yaw: q.yaw || 0, wt: 1e9 } }); if (e) { e.yaw = q.yaw || 0; e.nomeM = nome; e.intocavel = true; } return e; }
  some(e) { if (e && !e.gone) this.g.peds.remove(e); return null; }
  gente() {
    const g = this.g, P = this.P, F = g.focus, d = hypot(P.x - F.x, P.z - F.z); if (!this.e && d < 95 && !g.traffic.visible(P.x, P.y + 1, P.z)) this.poeKota(); else if (!this.e && d < 28) this.poeKota(); else if (this.e && (this.e.gone || d > 125)) { if (!this.e.gone) this.some(this.e); this.e = null; this.n.tira('contra:kota'); }
    const c = this.c, D = c?.fase !== 'chao' && c?.D; if (D && !this.r && hypot(D.x - F.x, D.z - F.z) < 100) this.r = this.pessoa(D, 'jov7', 'Quem recebe'); if (this.r && (this.r.gone || !D)) this.r = this.some(this.r);
  }
  poeKota() { const n = this.n, P = this.P, e = this.e = this.pessoa(P, 'kotal', NOME); if (!e) return; n.lugar({ id: 'contra:kota', pos: e.pos, x: P.x, z: P.z, r: 2.7, texto: () => this.c ? 'Desistir da carga' : 'Falar com o Kota Fardo', quando: () => !e.gone && !this.g.missions.run && (!this.c || this.c.fase === 'chao'), semPolicia: true, faz: () => this.c ? this.perde('') : this.fala() }); }
  marca() {
    const n = this.n, P = this.P, c = this.c, x = this.vezes > 1; n.marca('contra', !c && { x: P.x, z: P.z, nome: `${NOME}: carga sem papéis${x ? `, paga ${this.vezes === 3 ? 'o triplo' : this.vezes === 2 ? 'o dobro' : `×${String(this.vezes).replace('.', ',')}`}` : ''}`, letra: '!', cor: '#8a6a34', longe: x ? 4000 : 340 }); this.mv = this.vezes;
    n.marca('contra:D', c?.fase === 'viagem' && { x: c.D.x, z: c.D.z, nome: `Entregar ${CARGAS[c.k].quem}`, letra: '!', cor: '#e2662d', longe: 4000 });
  }

  // ---------- O serviço ----------
  async fala() {
    const g = this.g, n = this.n, e = this.e, B = n.m.bens, L = Object.keys(CARGAS), k = await n.conversa(NOME, pick(this.falhou ? FALA.fiado : FALA.ola), [...L.map(k => ({ t: `${CARGAS[k].t} · ${fmtKz(this.paga(k))}`, v: k })), B?.livres.length && { t: `Vender os meus bens · ${fmtKz(B.total(B.livres))}`, v: 'bens' }, B?.entrega && { t: `Vender a pasta fechada · ${fmtKz(B.oferta(B.entrega))}`, v: 'pasta' }, { t: 'Hoje não', v: '' }].filter(Boolean), { corpo: e }); if (k === 'bens' || k === 'pasta') return this.compra(k === 'bens' ? B.livres : [B.entrega]); if (!k || this.c || !CARGAS[k] || g.missions.run) return; const D = this.destino(); if (!D) return;
    const a = (e.yaw || 0) + 0.7, x = e.pos.x + Math.sin(a) * 1.15, z = e.pos.z + Math.cos(a) * 1.15, o = new THREE.Mesh(this.F[k] ||= CARGAS[k].faz(), g.M.prop); o.castShadow = true; o.position.set(x, g.city.ground(x, z), z); o.rotation.y = a; g.scene.add(o); this.c = { k, o, D, fase: 'chao', kz: CARGAS[k].kz * this.vezes, inteira: 1, v: null, fora: 0 }; this.falhou = false; this.marca(); e.gesto && n.daqui(0.1, () => !e.gone && g.vida?.fala?.diz(e, pick(FALA.fica), 3)); if (!this.carro(16)) g.hud.toast('Vais precisar de um carro aqui ao pé.');
  }
  // Também compra o que se tirou a quem tem muito (js/mod/bens.js), sem perguntar de onde vem
  async compra(L) { const n = this.n, { kz, falsos } = n.m.bens.vende(L); await n.conversa(NOME, falsos ? [falsos > 1 ? 'Enganaram-te: isto é latão pintado!' : 'Uma destas peças é latão pintado!', 'Dou-te isto, e é pelo susto.'] : pick(['Bonito. Não digas de onde veio.', 'Isto já tem comprador. Toma lá.', 'Pesa bem. É do bom.']), null, { corpo: this.e }); n.recebe(kz, 'Vendido'); n.m.fama?.muda({ s: 2 }); this.g.save?.(); }
  // Do outro lado da cidade, numa rua a sério e longe de igrejas e escolas
  destino() {
    const g = this.g, c = g.city, P = this.P, L = SITIOS.map(k => PLACES[k]).filter(p => { const d = hypot(p.x - P.x, p.z - P.z); return d > 480 && d < 1500; }); for (let i = 0; i < 30 && L.length; i++) { const o = pick(L), E = g.traffic.roads.nearestEdge(o.x + (random() - 0.5) * 160, o.z + (random() - 0.5) * 160), m = E && meioDaRua(c, E.e); if (!m || c.sagrado?.(m.x, m.z, 40) || hypot(m.x - CADEIA[0], m.z - CADEIA[1]) < 190) continue; /* nem à porta da cadeia */ const s = random() < 0.5 ? -1 : 1, q = c.acha(m.x - m.dz * s * (m.hw + 1.7), m.z + m.dx * s * (m.hw + 1.7), 0.6, 5, 0.4); if (!q || hypot(q.x - m.x, q.z - m.z) > m.hw + 7) continue; return { x: q.x, z: q.z, yaw: atan2(m.x - q.x, m.z - q.z), nome: g.rede.lugar(q.x, q.z) }; } return null;
  }
  // O carro onde a carga cabe: perto, parado, de quatro rodas e que não seja de mais ninguém
  carro(R = 3.4) { const g = this.g, P = g.player.pos; let b = null, m = R; for (const v of g.vehicles) { if (!v.asp || v.remoto || v.dead || v.S.police || v.S.emerg || v.lock || v.boat || v.kind === 'heli' || v.wheels?.length < 4 || v.speed > 1 || (v.driver && v.driver !== 'player')) continue; const d = hypot(v.pos.x - P.x, v.pos.z - P.z) - v.S.L * 0.42; if (d < m) { m = d; b = v; } } return b; }
  gesto(f, fim) { this.f = f; this.fim = fim; }
  update(dt) {
    const g = this.g, n = this.n, J = g.player; if (g.state !== 'play') return; if ((this.t -= dt) < 0) { this.t = 0.5; if (!n.dentro) this.gente(); if (this.mv !== this.vezes || !this.mv) this.marca(); if (this.c) this.vigia(); this.ponto(); } const c = this.c; if (!c) return; if (this.f) { if (this.f(dt)) { const h = this.fim; this.f = this.fim = null; h?.(); } return; }
    if (g.missions.run || n.dentro || g.dying || g.cut || n.falando) return; const P = J.pos, pe = !J.car && J.st === 'foot' && !J.swim;
    if (c.fase === 'chao') { const o = c.o.position; if (pe && !J.colo && hypot(o.x - P.x, o.z - P.z) < 1.9 && n.accao('contra:o', 'Pegar na carga', { d: 0.2 })) this.gesto(this.carga.pega(c.o), () => { if (!this.carga.levo) this.carga.ja(c.o); c.fase = 'mao'; this.ponto(); }); }
    else if (c.fase === 'mao') this.naMao(c, pe, dt); else if (c.fase === 'viagem') this.viagem(c, dt, pe);
  }
  naMao(c, pe, dt) {
    const g = this.g, n = this.n, J = g.player, r = this.r, volta = c.v && r; if (!this.carga.levo) { /* caiu-lhe das mãos */ const o = this.carga.larga() || c.o; if (o.parent !== g.scene) g.scene.attach(o); o.position.set(J.pos.x + 0.6, g.city.ground(J.pos.x + 0.6, J.pos.z), J.pos.z); o.rotation.set(0, 0, 0); c.fase = 'chao'; this.ponto(); return; }
    if (volta && !r.gone && hypot(r.pos.x - J.pos.x, r.pos.z - J.pos.z) < 2.4) { if (n.accao('contra:da', 'Entregar a carga', { d: 0.1 })) this.gesto(this.carga.da(r), () => this.entregou()); return; }
    const v = pe && this.carro(1.9); if (v && !(volta && hypot(c.D.x - J.pos.x, c.D.z - J.pos.z) < 26) && n.accao('contra:v', 'Pôr no carro', { d: 0.25 })) this.gesto(this.carga.guarda(v), () => { c.v = v; c.fase = 'viagem'; c.hp = v.health; v.keep = v.moved = true; c.fora = 0; c.pe = false; this.ponto(); this.marca(); this.rota(); g.avisos?.poe?.({ txt: `Leva a carga ${com('a', c.D.nome)}. Se vires um S no mapa, dá a volta.`, gr: 'contra' }); });
  }
  rota() { const g = this.g, c = this.c; if (c?.fase === 'viagem' && !g.missions.run && !n1(g)) g.setRoute(c.D.x, c.D.z); }
  viagem(c, dt, pe) {
    const g = this.g, n = this.n, J = g.player, v = c.v, D = c.D, d = hypot(v.pos.x - D.x, v.pos.z - D.z); if (CARGAS[c.k].fraco && v.health < c.hp - 4) { c.inteira = max(0.4, c.inteira - 0.12); if (!c.av) { c.av = true; g.avisos?.poe?.({ txt: 'Com jeito! Cada pancada entorna gasolina.', gr: 'contra' }); } } c.hp = v.health;
    if (d < 24 && J.car === v && !c.pe) { c.pe = true; g.hud.toast('Pára, sai e tira a carga do carro'); } if (pe && d < 24 && hypot(v.pos.x - J.pos.x, v.pos.z - J.pos.z) < v.S.L * 0.5 + 1.7 && v.speed < 0.6 && !J.colo && n.accao('contra:t', 'Tirar a carga', { d: 0.15 })) this.gesto(this.carga.tira(v, c.o), () => { if (!this.carga.levo) this.carga.ja(c.o); c.fase = 'mao'; g.setRoute(); });
  }
  // O cartão do ecrã diz sempre em que ponto vai a carga. Com uma missão ou a polícia a falar, espera
  ponto() {
    const g = this.g, A = g.avisos, c = this.c, N = 'Carga escondida'; if (!A) return; let t = ''; if (c && !g.missions.run && !g.n.act) { const D = c.D, J = g.player, q = c.v?.pos, perto = q && hypot(q.x - D.x, q.z - D.z) < 24, a = com('a', D.nome); t = c.fase === 'chao' ? 'Pega na carga' : c.fase === 'mao' ? perto ? 'Entrega a carga a quem está à espera' : 'Mete a carga no carro' : perto ? J.car ? 'Pára e sai do carro' : 'Tira a carga do carro' : `Leva a carga ${a}`; }
    if (A.obR === N ? A.obQ !== t : t && !A.obQ) g.hud.objective(t, N);
  }
  // De meio em meio segundo: o carro ainda existe? Ficou para trás?
  vigia() { const g = this.g, c = this.c, v = c.v, J = g.player; if (c.fase === 'viagem') { if (v.removed || v.dead || v.lock) return this.perde(v.lock ? 'O carro foi-se com a carga lá dentro.' : 'Perdeste a carga.'); if (hypot(v.pos.x - J.pos.x, v.pos.z - J.pos.z) > 160) { if ((c.fora += 0.5) > LARGOU) return this.perde('Deixaste a carga para trás.'); } else c.fora = 0; if (!g.missions.run && !g.goalM && !n1(g)) this.rota(); } else if (c.fase === 'chao' && hypot(c.o.position.x - J.pos.x, c.o.position.z - J.pos.z) > 90) this.perde(''); }
  entregou() {
    const g = this.g, n = this.n, c = this.c, S = g.stats, kz = n.ganho(round(c.kz * c.inteira / 10) * 10); S.contrabando = (S.contrabando || 0) + 1; const r = this.r; if (r && !r.gone) { g.vida?.fala?.diz(r, pick(FALA.entrega), 3); r.keep = false; n.daqui(5, () => { if (!r.gone) { r.friend = r.intocavel = false; g.peds.volta?.(r); } n.daqui(20, () => this.fora(c.o)); }); } this.r = null; n.recebe(kz, 'Carga entregue'); g.audio.success?.(); n.m.fama?.muda({ s: 3 }); if (c.v) c.v.keep = false; this.c = null; this.f = null; g.setRoute(); this.ponto(); this.marca(); g.save?.();
  }
  fora(o) { if (!o) return; if (this.carga.o === o) this.carga.larga(); o.dono = null; o.removeFromParent(); }
  perde(txt) { const c = this.c, g = this.g; if (!c) return; this.c = null; this.f = this.fim = null; this.fora(c.o); if (c.v) { c.v.keep = false; c.v.cheio = false; } this.r = this.some(this.r); if (!g.missions.run) g.setRoute(); this.ponto(); this.falhou = c.fase !== 'chao'; if (txt) { g.hud.toast(txt, 'alerta'); g.audio.fail?.(); } this.marca(); }

  // ---------- Na operação stop (chamado por lei.js, a meio dos papéis) ----------
  // Devolve '' se passou, 'foge' ou 'apanhado'
  async revista(o, fala, meu) {
    const g = this.g, n = this.n, c = this.c, F = n.m.fama, K = CARGAS[c.k], dura = g.comum?.regra('policia') > 1; if (random() > clamp((o.tipo === 'posto' ? 0.62 : 0.42) + (F?.suspeita || 0) / 260 + (dura ? 0.12 : 0), 0, 0.95)) return ''; const k = cem(c.kz * 0.4 * (F?.micha ?? 1));
    let r = await fala('Mais uma coisa: abra a mala, se faz favor.', [{ t: '«É roupa da minha tia, chefe»', v: 'conversa' }, { t: `Dar uma micha · ${fmtKz(k)}`, v: 'micha', ok: n.tem(k) }, { t: 'Abrir a mala', v: 'abre' }, { t: 'Arrancar!', v: 'foge' }]); if (!meu()) return ''; if (r === 'foge') return 'foge';
    if (r === 'micha' && random() > 0.15 && n.paga(k, 'Micha')) { g.stats.michas = (g.stats.michas || 0) + 1; await fala('Eu não vi nada. Siga, siga.'); return ''; } if (r === 'conversa' && random() < clamp(K.esconde + (F?.respeito || 0) / 260 - (F?.suspeita || 0) / 300, 0.05, 0.9)) { await fala(pick(['Da tia, é? Está bem. Boa viagem.', 'Também tenho uma tia dessas. Siga.'])); return ''; }
    if (r) await fala(r === 'abre' ? 'Muito bem.' : 'Não me convence. Abra lá isso.'); if (!meu()) return ''; o.v.asp?.abre?.('mala', 4, 1); await n.espera(1.1); if (!meu()) return ''; const m = min(cem(c.kz * 0.35), floor(g.player.money / 100) * 100); await fala(`E a guia de ${K.quem.replace(/^(a|os) /, '')}? Isto fica connosco${m ? `, e são ${fmtKz(m)} de multa` : ''}.`); if (m) n.paga(m, 'Multa'); F?.muda({ s: 5 }); g.stats.multas = (g.stats.multas || 0) + 1; this.perde(''); this.falhou = true; return 'apanhado';
  }
}
// Já há outra coisa a mandar no caminho do mapa? A corrida relâmpago e o que se passa agora têm vez
const n1 = g => !!(g.n.act || g.n.m.eventos?.J?.pus);
