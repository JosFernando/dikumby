// Gente que vai connosco no carro: vem até à porta, abre-a, senta-se ao nosso lado, olha para quem conduz e desce quando chega.
// Serve às boleias e aos encontros (mod/boleias.js). O corpo é o da rua: a mesma pessoa, com a mesma cara e a mesma roupa.
import * as THREE from 'three';
import { carGeo, temGeo } from '../carbody.js';
import { foto, nomePorta, naPorta, puxador, anima, ladoDaPorta, Passagem } from '../carros/embarque.js';
import { senta, levanta, lugar, lugarPara } from '../carros/sentado.js';
import { atras, beira } from './passageiro.js';
import { despe } from '../gente/aderecos.js';
import { guia } from '../gente/passos.js';
import { clamp } from '../util.js';
const { abs, hypot, PI, atan2, random, sign, exp } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), t1 = V(), t2 = V(), H = V(), rumo = v => atan2(v.fwd.x, v.fwd.z), PARADO = { tx: 0, tz: 0, sp: 0 };

export class Companhia {
  constructor(g) { this.g = g; this.L = []; g.companhia = this; }
  // Este carro leva alguém ao lado?
  cabem(v) { return !!v?.wheels && !v.boat && !v.voa && !v.assento && !v.remoto && !v.leva && !v.dead && !v.removed && !v.S.portasBus && temGeo(v.kind, 0) && carGeo(v.kind, 0).userData.lug?.length > 1; }
  // Quem vai em v, já sentado
  em(v) { return this.L.filter(k => k.v === v && k.st === 'dentro'); }
  // O melhor lugar livre: ao lado de quem conduz, atrás à direita, atrás à esquerda. Nunca pela porta de quem vai ao volante
  livre(v, atrasSo) {
    if (!this.cabem(v)) return null; const g = this.g, n = carGeo(v.kind, 0).userData.lug.length, cheio = new Set(this.L.filter(k => k.v === v).map(k => k.i)), O = []; for (const o of v.asp?.gente || []) cheio.add(o[0]); for (const a of g.rede?.amigos?.values?.() || []) if (a.b?.sent?.v === v) cheio.add(a.b.sent.i);
    for (let i = 1; i < n; i++) { const l = !cheio.has(i) && lugar(v, i); if (!l) continue; const tras = atras(v, i); if (!tras && l.z < lugar(v, 0).z - 0.4) continue; /* sem porta atrás ninguém vai para o banco de trás */ const s = !tras || v.S.candongo || abs(l.x) < 0.12 ? -1 : sign(l.x); O.push({ i, tras, s, z: beira(v, tras) || l.z, o: tras ? (s < 0 ? 1 : 2) : 0 }); }
    if (atrasSo && O.some(o => o.tras)) O.splice(0, 1e3, ...O.filter(o => o.tras)); O.sort((a, b) => a.o - b.o || a.i - b.i); return O.find(o => (v.S.candongo && o.tras) || ladoDaPorta(g, v, o.s, o.z) === o.s) || (O[0] ? { ...O[0], ja: true } : null);
  }

  // ---------- Entrar ----------
  // A pessoa e dá a volta ao carro e entra. fim(k) quando está sentada, fim(null) se desistiu. o.max: segundos que espera; o.longe: metros;
  // o.corre: a que velocidade vai; o.fica: o carro é dela, não sai por quem joga estar longe
  vem(e, v, fim, o = {}) {
    const q = this.livre(v, o.atras), g = this.g; if (!q || !e || e.gone || e.st === 'rag') return null; const nome = nomePorta(q.s, q.tras), k = { ...q, v, e, fim, b: null, st: 'vem', t: 0, olha: null, gone: false, porta: v.asp?.tem?.(nome) ? nome : null, pes: g.n.m.gente.pes.de(e), max: 16, longe: 18, ...o };
    if (e.roda) g.peds.sai(e); e.lider = e.fita = e.cruz = null; e.keep = true; e.face = false; e.larga(); e.st = 'idle'; e.wt = 1e9; e.poseExtra = e.aposPose = null; guia(e); this.L.push(k); this.caminho(k); return k;
  }
  // Do lado de lá do carro passa-se pela frente ou por trás, conforme o que estiver mais à mão
  caminho(k) {
    const { v, e, s } = k, g = this.g, W = v.S.W / 2 + 0.62, C = v.S.L / 2 + 0.75, l = v.local(e.pos, t2), lx = l.x, lz = l.z, de = lx < 0 ? -1 : 1, fz = lz < 0 ? -1 : 1, vel = k.corre || (hypot(lx, lz) > 9 || g.sky.rain > 0.4 ? 3.2 : 2), P = (x, z, r) => { const p = v.world(t1.set(x, 0, z), t1); return { x: p.x, z: p.z, v: vel, r }; };
    e.vai = []; if (de !== s) { if (abs(lz) < C) e.vai.push(P(de * (W + 0.15), fz * C, 0.5)); e.vai.push(P(s * (W + 0.15), fz * C, 0.5)); } else if (abs(lx) < W && abs(lz) > C - 0.3) e.vai.push(P(s * (W + 0.15), fz * C, 0.5)); e.vai.push(P(s * W, k.z, 0.3)); k.x0 = v.pos.x; k.z0 = v.pos.z;
    e.chegou = () => { if (k.st === 'vem') { k.st = 'abre'; k.t = 0; } };
  }
  desiste(k, porque) { const i = this.L.indexOf(k), e = k.e; if (i < 0) return; this.L.splice(i, 1); k.gone = true; if (k.abriu && k.porta && !k.v.removed) k.v.asp?.fecha(k.porta); if (e && !e.gone) { if (e._b) { e.b.segura('E', null); e.b.segura('D', null); } e.ia = null; if (e.vai) e.vai = []; } k.fim?.(null, porque); }
  abre(k, dt) {
    const { v, e, s, porta, tras } = k; if (v.speed > 1.6) { if (k.abriu && porta) { v.asp.fecha(porta); e._b && e.b.segura(s > 0 ? 'E' : 'D', null); } k.abriu = false; k.st = 'vem'; k.mexeu = true; k.t = 0; guia(e); return; }
    if (k.ja || !anima(v) || !e._b || e._b.rag) return this.passa(k, false); if (!k.abriu) { k.abriu = true; if (porta) v.porta(porta, 9, 1); e.ia = () => ({ ...PARADO, yaw: rumo(v) - s * PI / 2, k: 10 }); }
    const a = porta ? v.asp.pecas.get(porta)?.a ?? 0 : 1, w = v.world(t1.set(s * (v.S.W / 2 + 0.5 + a * 0.1), 0, k.z - a * 0.06), t1), q = 1 - exp(-9 * dt); e.pos.x += (w.x - e.pos.x) * q; e.pos.z += (w.z - e.pos.z) * q; if (porta) { const m = puxador(v, tras ? 1 : 0); e.b.segura(s > 0 ? 'E' : 'D', naPorta(v, porta, s * m[0], m[1], m[2], H), 0.05); } if ((a > 0.7 && k.t > 0.32) || k.t > 1) this.passa(k, true);
  }
  // O corpo passa da rua para o banco. Se não se vê (carro longe, porta tapada), aparece já sentado
  passa(k, vis) {
    const { v, e, s, i, tras } = k, g = this.g, D = g.peds, q = k.q = lugarPara(e, i); k.P = q.P; k.idade = e.idade; k.tipo = e.tipo; k.st = 'entra'; k.t = 0; (v.asp.gente ||= []).push(q);
    if (vis) { const b = e.b, L = lugar(v, i), corre = !!v.S.candongo && tras; b.segura('E', null); b.segura('D', null); const de = foto(b, v); despe(b); e._b = null; D.corpos--; D.remove(e); k.b = b; new Passagem(b, v, { s, de, porta: corre ? null : k.porta, k: tras ? 1 : 0, dur: L.x * s < 0 ? 0.98 : 0.8, dobra: clamp(0.55 + (1.42 - L.y - L.alto) * 1.1, 0.4, 0.95), fim: () => this.sentou(k) }); } else { if (k.porta && k.abriu) v.asp.fecha(k.porta); D.remove(e); g.audio.porta?.('carro'); }
    k.e = null; k.pes.dono = k; /* assim ninguém volta a pôr esta pessoa na rua enquanto cá vai */
  }
  sentou(k) { if (k.st !== 'entra') return; k.st = 'dentro'; k.t = 0; k.fora = 0; if (k.porta && !k.v.removed) k.v.asp?.fecha(k.porta); k.fim?.(k); }

  // ---------- Pelo caminho ----------
  passo(dt) {
    const g = this.g, F = g.focus; for (const k of [...this.L]) {
      const { v, e } = k; k.t += dt; if (v.removed || v.dead || (v.up.y < -0.2 && v.speed < 2)) { if (k.e) this.desiste(k, 'carro'); else { const q = this.desce(k, { ja: true }); if (q && v.dead) g.peds.hit(q, { x: (random() - 0.5) * 4, y: 3, z: (random() - 0.5) * 4 }); k.saiu?.(q, v.dead ? 'rebentou' : 'carro'); } continue; }
      if (k.st === 'vem' || k.st === 'abre') {
        if (e.gone || e.st !== 'idle') { this.desiste(k, 'susto'); continue; } if (k.st === 'abre') { this.abre(k, dt); continue; } const d = hypot(e.pos.x - v.pos.x, e.pos.z - v.pos.z); if (d > k.longe || k.t > k.max) { this.desiste(k, 'longe'); continue; }
        if (v.speed > 1.6) { e.vai = []; e.olhar = v.pos; k.mexeu = true; } else if (k.mexeu || hypot(v.pos.x - k.x0, v.pos.z - k.z0) > 0.5) { k.mexeu = false; this.caminho(k); }
      } else if (k.st === 'entra') { if (k.t > 1.6) this.sentou(k); } else { /* sozinho no carro, com quem conduz já longe: sai e segue a pé */ const J = g.player; k.fora = J.car === v || k.fica ? 0 : k.fora + (hypot(F.x - v.pos.x, F.z - v.pos.z) > 25 ? 1 : 0.34) * dt; if (k.fora > 20) { const q = this.desce(k); k.saiu?.(q, 'esquecido'); } }
    }
  }
  // Em cada desenho, como quem vai ao volante (carros/sentado.js)
  desenha(dt) {
    for (const k of this.L) {
      if (k.e || !k.P) continue; const v = k.v; if (v.removed) continue; if (v.asp?.n !== 0) { if (k.b) k.b.root.visible = false; continue; } if (!k.b) k.b = this.g.peds.tiraCorpo(k.P.look, k.P.v, k.P.escala); k.b.root.visible = senta(k.b, v, k.i, dt, { guia: false, olha: k.olha ?? undefined });
    }
  }

  // ---------- Descer ----------
  // Devolve a pessoa outra vez na rua. fim(e) quando já está de pé, ao lado da porta. ja: sem se ver sair
  desce(k, { fim, ja } = {}) {
    const n = this.L.indexOf(k); if (n < 0) return null; if (k.e) { const e = k.e; k.fim = null; this.desiste(k); fim?.(e); return e; } this.L.splice(n, 1); k.gone = true; k.pes.dono = null;
    const { v, i, tras, b } = k, g = this.g, D = g.peds, A = v.asp, corre = !!v.S.candongo && tras, set = { keep: true, st: 'idle', wt: 1e9, idade: k.idade, tipo: k.tipo, ia: () => PARADO }; if (A?.gente) A.gente = A.gente.filter(o => o !== k.q); if (v.reais) v.reais[i] = -9; k.b = null;
    const L = lugar(v, i), ve = !ja && b && L && !v.removed && !v.dead && anima(v) && b.sent?.v === v && v.speed < 3, s = corre ? -1 : ladoDaPorta(g, v, k.s, k.z), lado = s || k.s, p = v.world(V(lado * (v.S.W / 2 + 0.62), 0, k.z), V()); p.y = g.city.ground(p.x, p.z); let e;
    if (ve && s) {
      if (b.pas) b.pas = null; const nome = nomePorta(s, tras), porta = A.tem(nome) ? nome : null, de = foto(b, v), eF = b.sent.e, dur = L.x * s < 0 ? 1.02 : 0.84; levanta(b); if (porta) v.porta(porta, dur + 0.4, 1); e = D.recebe(b, p, rumo(v) + s * 1.15, set); new Passagem(b, v, { s, de, eF, dentro: false, porta: corre ? null : porta, k: tras ? 1 : 0, dur, dobra: clamp(0.5 + (1.42 - L.y - L.alto) * 1.1, 0.35, 0.9) });
      e.aposPose = (b, dt) => { if (b.pas && !b.pas.aplica(dt)) return; e.aposPose = null; e.ia = null; fim?.(e); };
    } else { if (b) { if (b.sent) levanta(b); D.guarda(b); } if (!v.removed) g.audio.porta?.('carro'); e = D.spawn({ pos: p, look: k.P.look, set: { ...set, yaw: rumo(v) + lado * 1.15, variante: k.P.v, escala: k.P.escala } }); g.n.daqui(0.1, () => { e.ia = null; fim?.(e); }); }
    g.n.m.gente.pes.liga(e, k.pes); return e;
  }
  // Volta a ser gente da rua e segue a sua vida
  solta(e) { if (!e || e.gone) return; e.ia = e.vai = e.olhar = null; e.keep = false; e.larga(); e.wt = 0.5; e.t = 0; if (e.st === 'idle' && this.g.peds.volta(e)) e.st = 'walk'; }
  // Todos fora, já (fim do jogo, carregar outra partida)
  limpa() { for (const k of [...this.L]) { k.fim = k.saiu = null; const e = this.desce(k, { ja: true }); if (e) this.g.peds.remove(e); } }
}
