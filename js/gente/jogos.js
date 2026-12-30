// Ofícios que se experimentam com as próprias mãos: engraxar, pilar, lavar carros, pescar, jogar dominó, encher o táxi.
// E o que se compra a quem trabalha na rua: um brilho, um corte, um prato, o jornal, a raspadinha, um remendo no pneu.
// Tudo passa por faz(): uma actividade de cada vez, com o corpo do jogador guiado, câmara própria e arrumação no fim.
import { POSE } from './poses.js';
import * as F from './falas.js';
import { Guia, Ritmo } from './guia.js';
import { aprumo } from './aderecos.js';
import { actores } from './actores.js';
import { clamp, fmtKz } from '../util.js';
import { el } from '../nucleo.js';
import { lavar } from './lavar.js';
import { pesca } from './pesca.js';
import { domino } from './domino.js';
import { lota } from './lota.js';
import { sessao, fotografa, rodada } from './moda.js';
import { maoLivre } from './maos.js';
const { sin, cos, hypot, atan2, abs, min, max, PI, round, floor, sign } = Math, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0];
const FIM = { fim: true }, CAD = 0.395, BANCO = 0.41, ALTO = 0.105;
const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

// O desenho que melhor diz com o nome do que se comprou
export class Jogos {
  constructor(G) { this.G = G; const g = this.g = G.g; this.ult = null; this.W = []; g.n.ouve('entrouCarro', v => { if (v && !v.boat) this.ult = v; }); }
  // O carro do jogador: o último que conduziu, ou um dos seus, se estiver por perto
  meuCarro(x, z, r = 24) { const g = this.g, ok = v => v && !v.removed && !v.boat && !v.dead && !v.remoto && hypot(v.pos.x - x, v.pos.z - z) < r; if (ok(this.ult)) return this.ult; for (const v of g.vehicles) if (v.owned && ok(v)) return v; return null; }

  // ---------- Base: toma conta do jogador, corre f(S) e arruma tudo, acabe como acabar ----------
  async faz(nome, c, f) {
    const { g, G } = this, n = g.n, J = g.player, guia = new Guia(g); let fim = false; if (!n.comeca(nome, () => { fim = true; })) { g.hud.toast('Acaba primeiro o que estás a fazer'); return false; } if (c) c.ocupada = true;
    const S = {
      guia, c, R: null, B: null, limpa: [], vivo: () => !fim && !g.dying && J.st !== 'rag' && !g.cut,
      // Espera até f(dt, t) dar verdadeiro (ou passarem max segundos); se a actividade for interrompida, sai de tudo
      ate: async (f, m = 1e9) => { let t = 0, v = null; const r = await G.cada(dt => { if (!S.vivo()) return 'parou'; t += dt; v = f ? f(dt, t) : null; return v || t >= m ? 'sim' : 0; }); if (r !== 'sim') throw FIM; return v; },
      seg: s => S.ate(null, s), anda: async (p, yaw, v) => { guia.vai(p.x, p.z, yaw, v); await S.ate(() => guia.la, 7); },
      foco: (f, d = 0.9) => G.olho.usa(f, guia, d), brilha: (p, k = 5, r = 0.12) => this.brilha(p, k, r),
    }; Object.assign(S, actores(G, (f, m) => S.ate(f, m)));
    this.S = S; guia.liga(); let r = false; try { r = await f(S, guia) ?? true; } catch (x) { if (x !== FIM) n.erro('jogos', x); } finally {
      for (const q of S.limpa) try { q(); } catch (x) { n.erro('jogos', x); } S.R?.fecha(); S.B?.fecha(); for (const e of [...S.gente]) S.larga(e); G.olho.solta(guia); guia.larga(); if (c) c.ocupada = false; if (n.act?.nome === nome) n.acaba();
      this.S = null;
    } return r;
  }
  // Uns pontos de luz: sapato engraxado, carro lavado, peixe fora de água
  brilha(p, k = 5, r = 0.12) { const f = this.g.fx.spark; for (let i = 0; i < k; i++) f.add({ x: p.x + rnd(-r, r), y: p.y + rnd(0, r), z: p.z + rnd(-r, r), vx: rnd(-0.1, 0.1), vy: rnd(0.1, 0.5), vz: rnd(-0.1, 0.1), l: rnd(0.4, 0.9), s0: 0.05, s1: 0.012, r: 1.6, g: 1.45, b: 0.9, a: 0.95 }); this.g.audio.tone?.(1500, 2300, 0.14, 0.035, 'sine'); this.g.audio.tone?.(2200, 3100, 0.16, 0.025, 'sine', 0.08); }
  // Sair a brilhar: dez minutos em que toda a gente repara
  banga(txt) { const g = this.g; this.G.banga = g.time + 600; g.hud.toast(txt || 'Banga! A rua repara em ti dez minutos', 'bom'); g.n.ensina('gente:banga'); g.save(); }
  // Quem está sentado no lugar do cliente levanta-se e vai à vida dele
  despacha(S, c, o, pts) { const C = this.G.cenas; o.saiu = true; S.vai(o.e, pts.map(p => C.em(c, ...p)), 1.6, undefined, () => { const e = o.e; S.gente.delete(e); e.ia = null; C.solta(e); }); }
  // Arranja um freguês: quem passa a pé, ou alguém que aparece da esquina
  cliente(S, c, r = 17) {
    const g = this.g, D = g.peds, C = this.G.cenas; S.usou ||= new Set(); let b = null, m = r; for (const e of D.emRedor(c.x, c.z, r, this.W)) { if (e.keep || e.st !== 'walk' || e.lider || e.roda || e.cruz || e.corre || e.officer || e.ia || e.chapeu || (e.cesto && !e.semCesto) || S.usou.has(e) || D.list.some(o => o.lider === e)) continue; const d = hypot(e.pos.x - c.x, e.pos.z - c.z); if (d < m) { m = d; b = e; } }
    for (let k = 0; !b && k < 16; k++) { const p = C.em(c, (k % 2 ? 1 : -1) * rnd(9, 15), rnd(2.2, 3.4)), y = g.city.ground(p.x, p.z); if (abs(y - c.y) > 0.3 || D.ocupado(p.x, p.z, 0.8) || (k < 11 && g.traffic.visible(p.x, y + 0.8, p.z) && !D.tapada(p.x, p.z))) continue; b = D.spawn({ pos: { x: p.x, y, z: p.z }, look: pick(['p0', 'p2', 'p6', 'p8', 'p11', 'p12', 'p9', 'p1']), set: { idade: pick(['jovem', 'adulto', 'adulto', 'kota']) } }); }
    if (b) { b.keep = b.meu = true; S.usou.add(b); } return b;
  }

  // ---------- Engraxador ----------
  brilho(c, e) {
    const { g, G } = this, n = g.n, C = G.cenas; return this.faz('brilho', c, async (S, guia) => {
      const o = c.o.find(q => q.oficio === 'engraxador'), dono = o.e || e, cli = c.o.find(q => q !== o && q.e && !q.saiu); if (!n.paga(500, 'Um brilho')) return; if (cli) this.despacha(S, c, cli, [[0.75, 1.5], [2, 2.1]]); S.vai(dono, [C.em(c, 0.95, 1.55)], 1.4, c.yaw - 2.2); S.foco((P, A) => { const p = C.em(c, 2.05, 3.05), a = C.em(c, 0.08, 0.9); P.set(p.x, c.y + 1.5, p.z); A.set(a.x, c.y + 0.92, a.z); return 43; });
      await S.anda(C.em(c, -0.15, 1.3), c.yaw, 1.8); if (cli) await S.ate(() => hypot(cli.e.pos.x - c.x, cli.e.pos.z - c.z) > 1.4, 2.5); guia.alto = 0.1; guia.senta = ALTO + 0.1; guia.pose = POSE.senta; await S.anda(C.em(c, 0, 0.47), c.yaw, 1.7); await S.leva(dono, [C.em(c, 0, 1.6)], 1.3, c.yaw + PI); dono.gesto(POSE.engraxa, 1e9, 'escova');
      const p = G.pes.de(dono), L = [G.conv.novidade(dono, p), G.conv.novidade(dono, p)]; let k = 0; await S.ate((dt, t) => { if (k < 2 && t > 0.8 + k * 4.2) S.diz(dono, L[k++], 3.9); g.hud.prompt('<b>E</b> Levantar'); return t > 3 && g.input.pressed('KeyE'); }, 9.2);
      const s = C.em(c, 0, 1.12); S.brilha({ x: s.x, y: c.y + 0.36, z: s.z }, 9, 0.16); S.diz(dono, F.JOGO.brilhoFim, 3); G.pes.muda(dono, 0.5, 'cliente'); dono.gesto(POSE.olha, 1e9); S.vai(dono, [C.em(c, 0.95, 1.55)], 1.4, c.yaw - 1.6); await S.seg(0.9); guia.senta = guia.alto = 0; guia.pose = 0; await S.anda(C.em(c, -0.5, 1.75), c.yaw, 1.6); g.stats.brilhos = (g.stats.brilhos || 0) + 1; this.banga('Um brilho! Dez minutos de banga');
    });
  }
  // Engraxar: acertar na graxa pelo que o freguês diz e dar à escova no tempo
  engraxar(c, e) {
    const { g, G } = this, n = g.n, C = G.cenas; return this.faz('engraxar', c, async (S, guia) => {
      const o = c.o.find(q => q.oficio === 'engraxador'), dono = o.e || e, ass = C.em(c, 0, 0.47), pe = C.em(c, 0, 1.12); let ganho = 0, boas = 0, q = null, oq = c.o.find(x => x !== o && x.e && !x.saiu); S.vai(dono, [C.em(c, -1.05, 1.45)], 1.4, c.yaw + 2.2, () => dono.gesto(POSE.olha, 1e9));
      await S.anda(C.em(c, 0, 1.62), c.yaw + PI, 1.8); guia.pose = POSE.guarda; S.foco((P, A) => { const p = C.em(c, 2.05, 3.1), a = C.em(c, -0.05, 0.95); P.set(p.x, c.y + 1.55, p.z); A.set(a.x, c.y + 0.9, a.z); return 44; }); n.ensina('gente:engraxar');
      for (let k = 0; k < 3; k++) {
        if (oq) { q = oq.e; S.usou = new Set([q]); oq = null; S.senta(q, ass, c.yaw, ALTO); } else { q = this.cliente(S, c); if (!q) { S.diz(dono, 'Hoje a rua está fraca. Chega.'); break; } if (k) S.diz(g.player, pick(['Um brilho! Quem quer um brilho?', 'Olha o sapato triste! Senta aqui!']), 2); await S.leva(q, [C.em(c, 0.85, 1.75), C.em(c, 0.5, 1.15)], 2.6, c.yaw); if (q.gone || q.st === 'rag') continue; S.senta(q, ass, c.yaw, ALTO); await S.seg(0.6); }
        const [fala, certa] = F.tira(F.JOGO.graxa), r = await S.pergunta(q, fala, F.JOGO.latas.map((t, i) => ({ t, v: i }))); if (!S.vivo()) throw FIM; const bem = r === certa; if (r === null) S.diz(dono, 'Decide-te! Vai só a escova.');
        guia.pose = POSE.engraxa; guia.segura('escova'); const N = 14 + k * 2, T = Array.from({ length: N }, (_, i) => (i + (Math.random() < 0.22 ? 1 : 0)) % 2 ? 'D' : 'A'); S.R = new Ritmo(g, { teclas: T, bpm: 104 + k * 14, cada: 1, ini: 3.6, titulo: `Freguês ${k + 1} de 3` }); let mal = 0;
        await S.ate(dt => { g.hud.prompt('<b>A</b> Puxa · <b>D</b> Volta'); const v = S.R.update(dt); if (v) { g.audio.burst(0.1, v === 2 ? 2700 : 2000, 1500, 0.09, 'bandpass', 1.1); if (v === 2) S.brilha({ x: pe.x, y: c.y + 0.34, z: pe.z }, 1, 0.12); mal = 0; } else if (v === 0) { g.audio.burst(0.12, 300, 120, 0.14); if (++mal === 2) { S.diz(q, F.JOGO.ai, 2); q.gesto(POSE.discute, 1); } } return S.R.fim; }, 30);
        const nota = S.R.nota; S.R.fecha(); S.R = null; guia.segura(null); guia.pose = POSE.guarda; const v = round(500 * (0.35 + nota * 0.65) * (bem ? 1 : 0.5) / 2 / 25) * 25, gorj = nota > 0.72 && bem ? pick([100, 150, 200]) : 0; ganho += v + gorj; if (nota > 0.6 && bem) boas++;
        S.diz(q, nota < 0.3 ? F.JOGO.engraxaMau : !bem ? F.JOGO.engraxaTroca : nota > 0.72 ? F.JOGO.engraxaBom : F.JOGO.engraxaMeio, 3.2); if (nota > 0.6 && bem) S.brilha({ x: pe.x, y: c.y + 0.36, z: pe.z }, 10, 0.18); g.audio.ui(1); g.hud.toast(`${gorj ? 'Com gorjeta' : 'A tua parte'}: ${fmtKz(v + gorj)}`, gorj ? 'bom' : undefined); await S.seg(1.6);
        const f = q, po = f.posto; if (po && f.cena === c) this.despacha(S, c, po, [[0.8, 1.5], [2.2, 2.2]]); else S.vai(f, [C.em(c, 0.8, 1.5), C.em(c, 2.2, 2.4)], 1.6, undefined, () => S.larga(f)); await S.seg(0.8); if (k < 2 && !await S.pergunta(dono, boas > k ? pick(['Tens mão para isto! Vem outro?', 'Xé, tiras-me os fregueses! Mais um?']) : pick(['Já vi pior. Mais um freguês?', 'Devagar se chega lá. Outra vez?']), [{ t: 'Venha o próximo', v: true }, { t: 'Chega por hoje', v: false }], 9)) break;
      }
      if (ganho) n.ganha(ganho, 'Engraxar sapatos'); G.pes.muda(dono, 0.3 + boas * 0.3, 'ajudou'); g.stats.engraxou = (g.stats.engraxou || 0) + boas; S.diz(dono, boas > 1 ? F.JOGO.donoBom : F.JOGO.donoMeio, 3); G.reac.foi('biscate'); guia.pose = 0; g.save(); await S.anda(C.em(c, 0.5, 2.3), c.yaw + PI, 1.7);
    });
  }

  // ---------- Tranças e barbeiro ----------
  arranja(c, preco, nome, e) {
    const { g, G } = this, n = g.n, C = G.cenas, barba = c.tipo === 'barbeiro'; return this.faz('arranja', c, async (S, guia) => {
      const o = c.o.find(q => q.oficio === (barba ? 'barbeiro' : 'trancista')), dono = o?.e || e, cli = c.o.find(q => q.e && !q.saiu && hypot(q.x - C.em(c, 0, barba ? 0.8 : 1.02).x, q.z - C.em(c, 0, barba ? 0.8 : 1.02).z) < 0.3); if (!n.paga(preco, nome)) return; if (cli) this.despacha(S, c, cli, barba ? [[-0.7, 1.1], [-1.6, 2.1]] : [[-0.4, 1.6], [-1.6, 2.2]]);
      const l = barba ? C.em(c, 0, 0.8) : C.em(c, 0, 1.02), y = barba ? c.yaw + PI : c.yaw; S.foco(barba ? (P, A) => { const p = C.em(c, -1.5, 1.95), a = C.em(c, 0.05, 0.85); P.set(p.x, c.y + 1.5, p.z); A.set(a.x, c.y + 1.02, a.z); return 42; } : (P, A) => { const p = C.em(c, 0.9, 3.1), a = C.em(c, 0, 0.9); P.set(p.x, c.y + 1.35, p.z); A.set(a.x, c.y + 0.98, a.z); return 40; });
      if (cli) await S.ate(() => hypot(cli.e.pos.x - l.x, cli.e.pos.z - l.z) > 0.8, 2.5); await S.anda(C.em(c, barba ? -0.62 : -0.35, barba ? 1.05 : 1.6), y, 1.8); guia.senta = barba ? CAD : BANCO; guia.pose = POSE.senta; await S.anda(l, y, 1.6); S.pega(dono); dono.ia = () => ({ yaw: o ? o.yaw : dono.yaw, k: 8 }); dono.gesto(POSE.trabalha, 1e9, barba ? 'maquina' : null); S.diz(dono, G.conv.novidade(dono, G.pes.de(dono)), 3.6); await S.seg(3.8);
      g.fade(1); await S.seg(0.9); g.sky.avanca(barba ? 0.5 : 1.2); S.diz(dono, G.conv.novidade(dono, G.pes.de(dono)), 3); await S.seg(0.5); g.fade(0); await S.seg(1.1); S.diz(dono, barba ? F.JOGO.barbaFim : F.JOGO.trancaFim, 3.2); G.pes.muda(dono, 0.6, 'cliente'); S.brilha({ x: l.x, y: c.y + 1.35, z: l.z }, 8, 0.2); await S.seg(1); guia.senta = 0; guia.pose = 0; await S.anda(C.em(c, -0.75, barba ? 1.7 : 1.75), c.yaw, 1.6); this.banga(`${nome}. A rua toda vai reparar`);
    });
  }
  // ---------- Comer qualquer coisa ----------
  prato(preco, energia, nome, e) {
    const { g, G } = this, n = g.n; return this.faz('prato', e.cena || null, async (S, guia) => { if (!n.paga(preco, nome)) return; const P = g.player.pos, M = n.m.noite.mesa, p = M.de(nome), G2 = M.prato(p), gf = M.garfo(G2); guia.pose = 0; g.scene.add(G2); const fora = () => { guia.apos = null; gf.larga(); maoLivre(g.player.b, 'E'); maoLivre(g.player.b, 'D'); G2.removeFromParent(); M.larga_(G2); }; let ido = false; S.limpa.push(() => { if (!ido) { ido = true; fora(); } }); guia.apos = (b, dt) => { M.segura(b, G2); gf.faz(b, dt); }; await S.ate(() => gf.fim, gf.dura + 3); ido = true; fora(); g.vida.come(energia); g.stats.pratos = (g.stats.pratos || 0) + 1; g.hud.toast(`${nome}: barriga cheia, pernas leves`, 'bom'); G.pes.muda(e, 0.35, 'comprou'); S.diz(e, F.JOGO.prato, 3); S.brilha({ x: P.x, y: P.y + 1.1, z: P.z }, 3); });
  }
  // ---------- Raspadinha, jornal, palpite: dentro da própria conversa ou num painel ----------
  raspa(S) {
    const { g, G } = this, n = g.n, { e } = S; if (!n.paga(200)) { S.txt = 'Sem kumbu não há sorte.'; return; } g.audio.burst(0.35, 5200, 3000, 0.1, 'bandpass', 0.8); g.stats.raspas = (g.stats.raspas || 0) + 1; const r = Math.random(); if (r < 0.04) { n.recebe(2000, 'Raspadinha'); g.audio.success(); S.txt = this.G.conv.linha(F.JOGO.raspaMuito, e); G.pes.muda(e, 0.5); this.G.reac.assiste(e.pos.x, e.pos.z, 3, e, POSE.aplaude, F.JOGO.raspaPlateia); } else if (r < 0.24) { n.recebe(500, 'Raspadinha'); S.txt = G.conv.linha(F.JOGO.raspaSim, e); } else S.txt = [G.conv.linha(F.JOGO.raspaNao, e), G.conv.novidade(e, S.p)]; S.ops = [{ t: 'Outra raspadinha · 200 Kz', ok: n.tem(200), v: Q => this.raspa(Q) }, { t: 'Chega de sorte por hoje', v: 'adeus' }];
  }
  palpite(S) {
    const { G } = this, { e, p } = S, [t, a, b, c] = F.tira(F.JOGO.palpite); S.txt = t; S.ops = [[a, 0.75], [b, 0.4], [c, 0.12]].map(([t, k]) => ({ t, v: () => { const outro = e.cena?.o.find(o => o.oficio === 'damas' && o.e && o.e !== e)?.e; if (Math.random() < k) { G.pes.muda(e, 0.4, 'ajudou'); if (outro) { outro.gesto(POSE.discute, 2); G.g.n.daqui(1.2, () => G.g.vida.fala.diz(outro, G.conv.linha(F.JOGO.palpiteOutro, outro), 2.8)); } S.txt = G.conv.linha(F.JOGO.palpiteBom, e); } else { G.pes.muda(e, -0.1); S.txt = G.conv.linha(F.JOGO.palpiteMau, e); } G.conv.cansa(S); } })).sort(() => Math.random() - 0.5);
  }
  jornal(e) {
    const { g, G } = this, n = g.n; if (!n.paga(200)) return; G.pes.muda(e, 0.2, 'comprou'); g.stats.jornais = (g.stats.jornais || 0) + 1; const J = F.JOGO.jornal, S = g.sky, f = G.feitos[0], h = floor(S.hour), P = g.player.pos;
    n.painel({ titulo: 'Folha do Cacimbo', sub: `${DIAS[G.dia()]}, ${h} horas · 200 Kz`, classe: 'gente-jornal', constroi: c => {
      const L = [...(f && J.feitos[f.tipo] ? [J.feitos[f.tipo]] : []), F.tira(J.capa), F.tira(J.capa)].slice(0, 2); for (const [t, x] of L) c.append(el('h3', '', G.conv.af(t, null)), el('p', '', G.conv.af(x, null)));
      const q = el('div', 'duas'); q.append(el('p', '', `Câmbio de rua: uma nota vale ${fmtKz(G.cambio())}.`), el('p', '', S.rain > 0.3 ? 'Tempo: chuva. Levanta os móveis!' : S.weather === 'cacimbo' ? 'Tempo: cacimbo. Tira o casaco do armário.' : 'Tempo: sol forte até às quatro.')); c.append(q);
      const V = G.favores?.lista?.(P, 4) || []; if (V.length) { c.append(el('h3', '', 'Precisa-se')); for (const v of V) { const b = el('button', 'row'), s = el('span'); s.append(el('strong', '', v.titulo), el('small', '', `${v.onde} · ${v.d < 90 ? 'já aqui ao lado' : 'a ' + round(v.d / 50) * 50 + ' m'}`)); b.append(s, el('em', '', 'Marcar')); b.onclick = () => { g.userGoal(v.x, v.z); g.hud.toast('Marcado no mapa', 'bom'); n.volta(); }; c.append(b); } }
      const [a, b] = F.PIADAS[(Math.random() * F.PIADAS.length) | 0]; c.append(el('h3', '', 'Para rir na paragem'), el('p', '', `${a} ${b}`));
    } });
  }

  // ---------- Pilar a dois: uma mão bate, a outra sobe ----------
  pilao(c, e) {
    const { g, G } = this, n = g.n, C = G.cenas; return this.faz('pilao', c, async (S, guia) => {
      const ela = c.o[0].e || e, ex = C.em(c, 0.07, 1.19); if (ela.eixo) { const x0 = ela.eixo; ela.eixo = C.em(c, -0.07, 1.17); S.limpa.push(() => { ela.eixo = x0; }); } S.pega(ela); ela.ia = () => ({ yaw: c.yaw, k: 8 }); ela.gesto(POSE.pila, 1e9, 'pau'); await S.anda(C.em(c, 0, 1.6), c.yaw + PI, 1.8); guia.segura('pau'); guia.pose = POSE.pila; guia.apos = () => { if (guia.mao) aprumo({ maoM: guia.mao, root: g.player.b.root }, ex); }; S.foco((P, A) => { const p = C.em(c, 2.5, 2.5), a = C.em(c, 0, 1.15); P.set(p.x, c.y + 1.55, p.z); A.set(a.x, c.y + 0.92, a.z); return 42; });
      // As duas mãos batem desencontradas: a fase do jogador é a dela mais meia volta
      const sem = ela.sem + (ela.pi * 4.4 + PI) / 6; guia.sem = sem % (PI / 3); const bat = () => (g.time * 4.4 + guia.sem * 6 - PI * 1.5) / (2 * PI), b0 = floor(bat()); S.R = new Ritmo(g, { teclas: Array.from({ length: 12 }, () => 'E'), bpm: 42.02, cada: 1, ini: 3, titulo: 'Pilão a dois · E quando o teu pau cai' }); n.ensina('gente:pilao'); let k0 = -1;
      await S.ate(dt => { const b = bat() - b0, k = floor(b); if (k !== k0) { k0 = k; if (k > 0) { g.audio.tone(128, 66, 0.13, 0.17, 'sine'); g.fx.dust({ x: ex.x, y: c.y + 0.62, z: ex.z }, 1, [0.85, 0.82, 0.74], 0.3, 0.3); } } g.hud.prompt('<b>E</b> Bater'); const r = S.R.update(dt, b); if (r) { g.audio.burst(0.07, 900, 220, 0.16); if (S.R.seguidos === 5) S.diz(ela, 'Isso! Assim até a fuba canta.', 2.4); } else if (r === 0) { g.audio.burst(0.05, 2600, 1500, 0.12, 'bandpass', 1.6); if (S.R.falhas === 2) S.diz(ela, 'Ai! Não me batas na borda!', 2); } return S.R.fim; }, 30);
      const bom = S.R.nota > 0.5; S.R.fecha(); S.R = null; guia.segura(null); guia.pose = POSE.olha; S.diz(ela, bom ? F.JOGO.pilaoBom : F.JOGO.pilaoMau, 3.4); G.pes.muda(ela, bom ? 0.8 : 0.3, 'ajudou'); g.stats.pilao = (g.stats.pilao || 0) + (bom ? 1 : 0); if (bom) { n.ganha(200, 'Ajuda no pilão'); g.vida.come(20); } await S.seg(1.4);
    });
  }

  // ---------- Alguém trata do carro enquanto o jogador espera ao pé ----------
  async servico(c, e, v, o) {
    const { g, G } = this, n = g.n, C = G.cenas, po = e.posto; if (c.ocupada || !v || v.removed || !n.paga(o.preco, o.nome)) return false; c.ocupada = true; if (e.roda) g.peds.sai(e); e.larga(); e.face = false; e.fita = null; e.senta = 0; e.st = 'idle'; e.t = 0; e.wt = 1e9; let i = 0, t = 0, som = 0, fuga = false; const p0 = { x: v.pos.x, z: v.pos.z }, d0 = v.mat.userData.uDirt.value, lado = sign((e.pos.x - v.pos.x) * v.fwd.z - (e.pos.z - v.pos.z) * v.fwd.x) || 1, P = [0.34, 0, -0.36].map(k => ({ x: v.pos.x + v.fwd.x * v.S.L * k + v.fwd.z * lado * (v.S.W / 2 + 0.5), z: v.pos.z + v.fwd.z * v.S.L * k - v.fwd.x * lado * (v.S.W / 2 + 0.5) }));
    e.ia = (q, dt) => { const p = P[i]; if (!p) return { yaw: e.yaw }; const x = p.x - e.pos.x, z = p.z - e.pos.z, d = hypot(x, z); if (d > 0.18 && t === 0) return { tx: x, tz: z, sp: min(1.9, 0.5 + d * 1.6), k: 8 }; if (t === 0) e.gesto(o.pose, 1e9, o.mao || null); t += dt; som -= dt; if (som < 0) { som = o.cada || 0.3; if (e.dc < 26) o.som?.(p, t); } if (t > o.seg / 3) { t = 0; i++; e.larga(); o.passo?.(i / 3, d0); } return { yaw: atan2(v.pos.x - e.pos.x, v.pos.z - e.pos.z), k: 9 }; };
    const r = await G.cada(() => { if (e.gone || e.st !== 'idle' || v.removed) return 'x'; if (hypot(v.pos.x - p0.x, v.pos.z - p0.z) > 1.6) { fuga = true; return 'x'; } return i >= 3 ? 'ok' : 0; }); c.ocupada = false; if (e.gone) return false; e.ia = null; if (po && !po.saiu) C.casa(c, po);
    if (r !== 'ok') { if (fuga) g.vida.fala.diz(e, G.conv.af('Ei! Ainda não acabei! Volta aqui!', e), 3); return false; } o.fim(); G.pes.muda(e, 0.4, 'cliente'); g.vida.fala.diz(e, G.conv.linha(o.diz, e), 3.4); this.brilha({ x: v.pos.x, y: v.pos.y + 0.9, z: v.pos.z }, 12, 0.9); g.save(); return true;
  }
  remenda(c, e) { const v = this.meuCarro(c.x, c.z, 26), a = this.g.audio; if (!v) return; return this.servico(c, e, v, { preco: 1000, nome: 'Um jeito ao carro', seg: 9, pose: POSE.engraxa, cada: 0.45, som: () => { a.tone(rnd(700, 1100), 600, 0.05, 0.05, 'triangle'); if (Math.random() < 0.3) a.burst(0.5, 3000, 2400, 0.03, 'bandpass', 0.7); }, fim: () => { v.health = min(100, v.health + 45); v.burn = 0; }, diz: F.JOGO.remendo }); }
  lavarMeu(c, e) { const { g } = this, v = this.meuCarro(c.x, c.z, 26); if (!v) return; return this.servico(c, e, v, { preco: 1000, nome: 'Lavagem', seg: 10, pose: POSE.lava, mao: 'pano', cada: 0.24, som: p => this.espuma(p, v), passo: (k, d0) => { v.mat.userData.uDirt.value = d0 * (1 - k); }, fim: () => { v.mat.userData.uDirt.value = 0; g.stats.lavagens = (g.stats.lavagens || 0) + 1; }, diz: F.JOGO.lavado }); }
  // Espuma e água onde a mão esfrega
  espuma(p, v) { const g = this.g, x = p.x + (v.pos.x - p.x) * 0.3, z = p.z + (v.pos.z - p.z) * 0.3; g.audio.burst(0.12, 3000, 1500, 0.05, 'bandpass', 0.8); for (let k = 0; k < 2; k++) g.fx.smoke.add({ x: x + rnd(-0.3, 0.3), y: v.pos.y + rnd(0.5, 1), z: z + rnd(-0.3, 0.3), vx: rnd(-0.2, 0.2), vy: rnd(-0.5, 0.1), vz: rnd(-0.2, 0.2), l: rnd(0.5, 0.9), s0: 0.07, s1: 0.2, r: 0.95, g: 0.97, b: 1, a: 0.55, grav: 0.8, drag: 0.6 }); }
  lavar(c, e) { return lavar(this, c, e); }
  pesca(c, e) { return pesca(this, c, e); }
  domino(c, e) { return domino(this, c, e); }
  lota(c, e) { return lota(this, c, e); }
  sessao(c, e) { return sessao(this, c, e); }
  fotografa(c, e) { return fotografa(this, c, e); }
  rodada(c, e) { return rodada(this, c, e); }
}
export { FIM };
