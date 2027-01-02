// Peões: a gente da rua. Andam nos passeios, atravessam nas passadeiras, desviam-se, param a conversar, abrigam-se da
// chuva, fogem, escondem-se, caem e levantam-se. Perto têm esqueleto (corpo.js); ao longe são figuras instanciadas
// (gente/figuras.js). Quem está ao pé de quem procura-se por quadrados (gente/passeios.js).
import * as THREE from 'three';
import { Body, temMalha } from './people.js';
import { clamp, damp, dampAngle, lerp, Perto, smooth } from './util.js';
import { G } from './physics.js';
import { SEA } from './materials.js';
import { Figuras } from './gente/figuras.js';
import { aquece, cor } from './gente/cores.js';
import { POSE, noCorpo, naFigura } from './gente/poses.js';
import { abre, ciclo } from './passada.js';
import { Passeios, Quadros, carreiro, foraDaEstrada } from './gente/passeios.js';
import { Peao, V } from './gente/peao.js';
import { Rodeios } from './gente/rodeios.js';
import { veste, despe, aprumo, PANOS_CHUVA } from './gente/aderecos.js';
import { quem, quantos } from './gente/quem.js';
const q0 = (q, e) => { q.v = e.base * e.pressa; q.livre = true; };
const rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0], { sin, cos, hypot, atan2, abs, sign, min, max } = Math;

// Por qualidade: malha simples a partir de, figura a partir de, máximo de esqueletos, até onde nasce gente (metros), quantos por cada Q.peds
const NIV = { movel: [15, 24, 9, 80, 4], baixa: [18, 30, 14, 92, 5.2], media: [26, 40, 22, 110, 4.6], alta: [34, 55, 34, 130, 3.8], ultra: [45, 75, 50, 150, 3.4] };
const CORES_S = PANOS_CHUVA.map(cor), ANCA = 0.36;

export class Peds {
  constructor(game) {
    this.game = game; this.list = []; this.loops = [...game.city.loops, [-364, -470, -350.5, 470], [-650, -500, -649.6, 220], [-629.6, -500, -629, 220], [22, 262, 100, 344], ...(game.city.trilhos || []).flatMap(P => foraDaEstrada(P, game.traffic.roads)).map(carreiro)]; this.t = 0; this.z = new Passeios(game, this.loops); this.perto = this.z.quad; this.fig = new Figuras(game);
    const N = NIV[game.qname] || NIV.baixa; this.d1 = N[0]; this.d2 = this.r2 = N[1]; this.max0 = this.max = N[2]; this.raio = N[3]; this.fim = N[3] + 38; this.mais = N[4]; this.qg = new Quadros(6); this.rod = new Rodeios(game, this.qg); this.qv = new Quadros(16); this.reserva = new Map(); this.nres = this.corpos = this.novos = this.raios = 0; this.rd = []; this.vez = []; this.fantasmas = []; /* coisas de rodas que ocupam o passeio: { eu: true, pos, sp, yaw, grupo } */ this.W = []; this.W2 = []; this.Wc = []; this.We = []; this.Wf = []; /* um saco por ciclo: quem é atropelado assusta os outros, e a fuga deles também procura à volta */ this.q = { x: 0, z: 0, v: 0, yaw: undefined, k: 7, livre: true }; this.op = { speed: 0, cower: false, sit: false, dance: false }; this.ult = V(1e6); this.tc = 0; this.cheio = 0; this.batida = 0; this.eu = { pos: null, eu: true, sp: 0, yaw: 0, st: 'walk', t: 0 };
    // As figuras só seguem para a placa depois de todos terem posto as suas (peões, multidões): no começo do desenho
    const f = new THREE.Object3D(); f.updateMatrixWorld = () => { if (this.fig.aberta) this.fig.acaba(); }; game.scene.add(f);
  }
  at(L, s) { const p = this.z.ponto(L, s); return [p.x, p.z]; }
  // ---------- Nascer e sumir ----------
  spawn(o = {}) {
    const g = this.game, S = o.set || {}; if (!o.pos) { const n = this.list.length; this.nasce(o.look); return this.list[n] || null; } const x = o.pos.x, z = o.pos.z, look = o.look || quem(g, x, z).look;
    return this.novo(look, S.variante ?? (Math.random() * 6) | 0, S.escala || rnd(0.93, 1.05), x, o.pos.y ?? g.city.ground(x, z), z, { yaw: Math.random() * 6, off: rnd(-0.9, 0.9), dir: Math.random() < 0.5 ? 1 : -1, base: /^(zunga|mama)/.test(look) ? rnd(0.9, 1.15) : rnd(1.1, 1.6), ...S });
  }
  novo(look, v, escala, x, y, z, o) { const e = new Peao(this, look, v, escala, V(x, y, z)); Object.assign(e, o); if (/^alun/.test(look)) e.intocavel = true; /* quem anda de bata e mochila não entra em violência: nada lhe acerta */ e.o = e.od = e.off; e.temS = Math.random() < 0.34; e.temP = e.mulher && Math.random() < 0.2; e.corS = 1 + ((Math.random() * PANOS_CHUVA.length) | 0); this.list.push(e); return e; }
  remove(e, sobra) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); if (e.gone) return; if (e.j) this.game.juntos.adeus(e, sobra); if (e.roda) this.sai(e); const b = e._b; if (b) { this.corpos--; if (e.keep && !e.meu || b.rag) b.dispose(); else { this.guarda(b); e._b = null; } } e.gone = true; e.body = null; }
  nasce(look) {
    const g = this.game, P = g.focus, Z = this.z, Ls = Z.quad.em(P.x, P.z, this.raio); if (!Ls.length) return 0; let soma = 0; const peso = L => L.P ? min(L.per, this.raio * 2) * 0.8 : L.per; for (const L of Ls) soma += peso(L);
    for (let k = 0; k < 16; k++) {
      let r = Math.random() * soma, L = Ls[0]; for (const q of Ls) if ((r -= peso(q)) < 0) { L = q; break; } let s = Math.random() * L.per; if (L.P && L.len > this.raio) { s = Z.junto(L, P.x, P.z) + rnd(-1, 1) * this.raio; if (Z.dj > this.raio || s < 0 || s > L.len) continue; if (Math.random() < 0.5) s = L.per - s; } const p = Z.ponto(L, s), x = p.x, z = p.z, dx = p.dx, dz = p.dz, d = hypot(x - P.x, z - P.z); if (d < 14 || d > this.raio || Math.random() < 0.9 * (d - 38) / (this.raio - 38) || !Z.larg(L, s, 1, 1)) continue; const lo = Z.lo, hi = Z.hi; // mais gente ao pé do que ao longe
      if (this.warm && d < this.raio - 16 && g.traffic.visible(x, 0.2, z) && !this.tapada(x, z)) continue; if (g.juntos?.aVista(x, z, 38) || this.ocupado(x, z, 1.1)) continue;
      const q = quem(g, x, z), con = look ? null : this.traz?.(q, x, z), n = look ? 1 : q.n, y = g.city.ground(x, z), lado = -dz, fund = dx, G0 = []; if (y < SEA + 0.1) continue; // (lado, fund): para dentro do quarteirão
      if (q.parado && n > 1) { const fu = min(0.9, -0.72 - lo); if (fu < -0.6) continue; /* a roda não se mete pela parede */ const cx = x + lado * fu, cz = z + fund * fu; if (this.ocupado(cx, cz, 1.2)) continue; const a0 = Math.random() * 6; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, R = n > 2 ? 0.72 : 0.5, o = i ? quem(g, x, z, q) : q; G0.push(this.novo(o.look, o.v, o.escala, cx + sin(a) * R, y, cz + cos(a) * R, { L, s, off: rnd(-0.9, 0.9), dir: i % 2 ? 1 : -1, base: o.base, idade: o.idade, tipo: o.tipo, st: 'idle', wt: 1e9, yaw: a + Math.PI })); } this.conversa(G0, rnd(14, 60), cx, cz); return n; }
      const dir = ((P.x - x) * dx + (P.z - z) * dz) * (Math.random() < 0.72 ? 1 : -1) > 0 ? 1 : -1, off = clamp(n > 1 ? rnd(-0.3, 0.5) : rnd(-0.9, 0.9), dir > 0 ? lo : -hi, dir > 0 ? hi : -lo), e = this.novo(look || q.look, q.v, q.escala, x + dz * dir * off, y, z - dx * dir * off, { L, s, dir, off, base: q.base, idade: q.idade, tipo: q.tipo, corre: q.corre, st: q.parado ? 'idle' : 'walk', wt: rnd(5, 26), yaw: atan2(dx * dir, dz * dir) }); if (con) this.liga?.(e, con); if (q.parado) { this.poisa(e); return 1; }
      if (n > 1) { const lados = [0.78, -0.78, 0]; G0.push(e); for (let i = 1; i < n; i++) { const o = quem(g, x, z, q), l = lados[i - 1], O = (off + l) * dir, at = O > hi || O < lo ? 1.1 * i : 0 /* onde não cabem lado a lado, nasce atrás */, la = at ? 0 : l, f = this.novo(o.look, o.v, o.escala, e.pos.x + cos(e.yaw) * la - sin(e.yaw) * at, y, e.pos.z - sin(e.yaw) * la - cos(e.yaw) * at, { L, s, dir, off, base: q.base, idade: o.idade, tipo: o.tipo, st: 'walk', yaw: e.yaw }); f.lider = e; f.lado = l; G0.push(f); } this.conversa(G0, 1e9, 0, 0, true); } return n;
    } return 0;
  }
  ocupado(x, z, r) { for (const o of this.z.obs.em(x, z, r + 1.2, this.W2)) if (abs(x - o.x) < o.hx + r * 0.4 && abs(z - o.z) < o.hz + r * 0.4) return true; for (const q of this.qg.em(x, z, r, this.W2)) if (q !== this.eu && hypot(q.pos.x - x, q.pos.z - z) < r) return true; return false; }
  tapada(x, z) { const g = this.game, c = g.camera.position, y = g.city.ground(x, z) + 1.3, dx = x - c.x, dy = y - c.y, dz = z - c.z, d = hypot(dx, dy, dz) || 1; return !!g.phys.cast(c.x, c.y, c.z, dx / d, dy / d, dz / d, d - 0.5, G.RAY_STATIC); }
  gere(dt) {
    const g = this.game, P = g.focus; if (hypot(P.x - this.ult.x, P.z - this.ult.z) > 70) { this.warm = false; this.cheio = 0; } this.ult.copy(P); this.t -= dt; if (this.t > 0) return; this.t = 0.2; this.max = Math.max(4, Math.round(this.max0 * (g.eco?.parte ?? 1))); const JU = g.juntos?.on ? g.juntos : null; let n = 0, longe = null, m = 45; for (const e of this.list) { if (e.keep || e.sala) continue; n++; if (e.dc > m && !e.lider && !e.roda && !e.visto && !e.sombra && !JU?.aVista(e.pos.x, e.pos.z, 60)) { m = e.dc; longe = e; } }
    const quer = Math.round(g.Q.peds * this.mais * quantos(g, P.x, P.z) * (g.density ?? 1) * (g.comum?.regra('gente') ?? 1)); this.quer = quer; if (JU?.aguarda()) return; for (let k = this.warm ? 2 : 9; k > 0 && n < quer; k--) { const v = this.nasce(); if (!v) break; n += v; } if (n >= quer || ++this.cheio > 9) this.warm = true; if (n > quer + 5 && longe) this.remove(longe, true);
  }
  // ---------- Esqueletos: só para quem está perto ----------
  encarna(e, pedido) {
    if (e._b) return e._b; const g = this.game; if (e.gone) { if (!this.fantasma) { this.fantasma = new Body(g, 'base', 1, 0); g.scene.remove(this.fantasma.root); } return this.fantasma; } const b = this.tiraCorpo(e.look, e.v, e.escala), S = e.senta && e.st === 'idle', a = b.a, r = b.root;
    r.scale.setScalar(e.escala); b.ph = e.ph; a.amp = e.amp; a.run = e.run; a.sit = S ? 1 : 0; a.dance = e.danca && e.st === 'idle' ? 1 : 0; r.position.set(e.pos.x, e.pos.y - (S ? e.senta : 0), e.pos.z); if (S) e.sy = e.senta; r.rotation.set(0, e.yaw, 0); r.visible = true; if (e.semCesto && b.load) { b.load.visible = false; b.basin = false; } b.cab0 = e.crianca ? 1.2 : 1; if (e.crianca) b.bones[4].scale.setScalar(1.2); e._b = b; e.usado = pedido ? g.time : -9; this.corpos++; e.lod = 0; veste(g, e, b); this.posa(e, b, 0.0001); return b;
  }
  // Um corpo guardado (ou novo) com esta aparência; devolve-se com guarda(b)
  tiraCorpo(look, v, escala) { const b = this.reserva.get(look + '|' + v)?.pop(); if (b) { this.nres--; this.game.scene.add(b.root); return b; } return new Body(this.game, look, escala, v); }
  desencarna(e) { const b = e._b; if (!b || b.rag || b.aErguer) return; e.ph = b.ph; e.amp = b.a.amp; e.run = b.a.run; e._b = null; this.corpos--; if (e.keep && !e.meu) b.dispose(); else this.guarda(b); }
  guarda(b) {
    despe(b); b.root.rotation.set(0, 0, 0); for (const o of b.bones) for (let i = o.children.length; i--;) { const c = o.children[i]; if (!c.isBone && c !== b.load) o.remove(c); } for (let i = b.root.children.length; i--;) { const c = b.root.children[i]; if (c !== b.bones[0] && !b.meshes.includes(c)) b.root.remove(c); } b.limpa(); b.rest(); b.bones[4].scale.setScalar(1); for (const k in b.a) b.a[k] = 0; if (b.load) b.load.visible = b.basin = true; b.lodk = undefined; b.root.removeFromParent(); if (this.nres > 23) { b.skel.dispose(); return; }
    const id = b.look + '|' + b.variant, F = this.reserva.get(id) || []; F.push(b); this.reserva.set(id, F); this.nres++;
  }
  // Peões feitos à mão por outros ficheiros ({ b, pos, … } metidos na lista) passam a ser como os outros
  recebe(b, pos, yaw, o = {}) { const e = new Peao(this, b.look, b.variant, b.root.scale.x, pos); e.yaw = yaw; e._b = b; this.corpos++; Object.assign(e, o); this.list.push(e); return e; }
  arruma(e) { if (e instanceof Peao || !e.b) return; const b = e.b; delete e.b; Object.setPrototypeOf(e, Peao.prototype); e._b = b; this.corpos++; e.inicia(this, b.look, b.variant, b.root.scale.x); e.temS = false; }
  // ---------- Cada fotograma ----------
  update(dt) {
    const g = this.game, Z = this, J = g.player, dentro = !!g.n?.dentro; this.fig.comeca(); this.novos = 0; this.raios = 14; aquece(); const m = g.n?.m?.musica?.batida?.(); this.batida += dt * (m?.bpm || 138) / 60; if (m) { const f = (m.passo ?? 0) / 4 + (m.fase || 0) / 4, d = ((f - this.batida) % 4 + 6) % 4 - 2; this.batida += d * min(1, dt * 4); } else if (g.vida?.festa > 0.03 && g.audio.ok && !J?.car) { const a = g.audio, b = (a.i16 - (a.next - a.ctx.currentTime) * 138 / 15) / 4, d = ((b - this.batida) % 1 + 1.5) % 1 - 0.5; if (Number.isFinite(d)) this.batida += d * min(1, dt * 4); } /* sem módulo de música, o passo acerta-se pela coluna da festa */
    this.qg.limpa(); this.qv.limpa(); for (const e of this.list) { this.arruma(e); if (!e.sala) this.qg.poe(e, e.pos.x, e.pos.z); } if (J && !J.car && !dentro) { const u = this.eu; u.pos = J.pos; u.sp = J.speed || 0; u.yaw = J.yaw; this.qg.poe(u, J.pos.x, J.pos.z); } if (!dentro) for (const u of this.fantasmas) this.qg.poe(u, u.pos.x, u.pos.z); for (const v of g.vehicles) if (!v.boat && !v.removed) this.qv.poe(v, v.pos.x, v.pos.z);
    if (!dentro) { this.gere(dt); this.carros(dt); this.encontros(dt); this.aparta(dt); } this.tc -= dt; if (this.tc < 0) { this.tc = 0.5; if (!dentro) this.clima(); this.r2 = this.corpos > this.max ? max(12, this.r2 - 2.5) : min(this.d2, this.r2 + 0.8); } this.rodas(dt); this.rod.anda(g.eco?.ap > 1 ? 0.8 : 1.3);
    const L = this.vez; L.length = 0; for (const e of this.list) L.push(e); for (let i = 0; i < L.length; i++) { const e = L[i]; if (dentro && !e.sala) { e.visto = false; continue; } Z.vive(e, dt); }
  }
  // Imagem sim, imagem não (economia.js): verdadeiro se nesta imagem esta pessoa só segue em frente, sem pensar nem mudar de pose
  salta(e, dt) {
    const n = this.game.eco?.de2(e.keep || e.ia || e.officer ? e.dc - 8 : e.dc) || 1; if (n < 2 || e.sala || e.sombra || e.st === 'rag' || e.st === 'ergue' || e.aposPose || e.poseExtra || e.fogo || (e.nav && (e.nav.v || e.nav.tapa || e.nav.ped || e.nav.livre > this.game.time)) /* a dar a volta a uma coisa: cada passo conta */) return false; if ((e.im = (e.im ?? e.pi * 9 | 0) + 1) % n === 0) return false;
    const s = e.sp * (e.dj = (e.dj || 0) + dt), x = e.pos.x + sin(e.yaw) * s, z = e.pos.z + cos(e.yaw) * s, b = e._b; if (b) { b.root.position.x = x; b.root.position.z = z; return true; }
    const F = this.fig, v = F.ve(x, e.pos.y, z); if (v < 0 || !e.visto) return true; const f = e.f; f[0] = x; f[2] = z; F.poe(f, v, 42); return true;
  }
  vive(e, dt) {
    if (e.gone) return; if (this.salta(e, dt)) return; if (e.dj) { dt += e.dj; e.dj = 0; } if (e.sombra && e.sombra.vive(e, dt)) return; /* é de outro jogador */ const P = this.game.focus, d = e.sala ? 0 : hypot(e.pos.x - P.x, e.pos.y - P.y, e.pos.z - P.z); if (e.some && !e.keep && !e.visto && d > 14) return this.remove(e); if (!e.keep && d > this.raio + 8 && (d > this.fim || !e.visto) && !e.lider) return this.remove(e); e.t += dt; if (e.st === 'rag') return this.tomba(e, dt);
    const ap = this.game.eco?.ap > 1; e.ac += dt; if (e.ac > (e.ia || e.officer || e.st === 'flee' || e.dc < (ap ? 17 : 48) ? 0 : e.dc > 80 ? (ap ? 0.17 : 0.11) : ap ? 0.075 : 0.05)) { const q = min(e.ac, 0.3); e.ac = 0; this.age(e, q); if (e.gone || e.st === 'rag') return; } this.mostra(e, dt);
  }
  // Cabeça: para onde vai, a que velocidade, para onde olha
  age(e, dt) {
    const g = this.game, P = g.focus, q = this.q; q.x = q.z = q.v = 0; q.yaw = undefined; q.k = 7; q.livre = true; q.foge = false; const quer = e.ia?.(e, dt); if (e.gone || e.st === 'rag') return; // ia: cabeça própria; devolve { tx, tz, sp, yaw, k } ou nada para seguir o costume
    if (quer && e.st === 'flee' && !e.long && e.t > 0.9) { e.st = 'idle'; e.t = 0; } if (quer && (e.st !== 'flee' || e.long || e.officer)) { q.x = quer.tx || 0; q.z = quer.tz || 0; q.v = quer.sp || 0; q.livre = !!quer.livre; /* em casa o caminho já vem medido */ if (quer.yaw !== undefined) { q.yaw = quer.yaw; q.k = quer.k || 9; } }
    else if (e.donde && (e.st === 'walk' || e.st === 'idle')) this.regressa(e); else if (e.st === 'walk') { if (!e.L) this.volta(e); if (e.L) e.lider ? this.segue(e) : e.cruz ? this.atravessa(e, dt) : this.caminha(e, dt); }
    else if (e.st === 'idle') { if ((e.L || !e.keep) && e.t > (e.wt || 4)) { e.fita = null; e.larga(); if (!e.L && !this.volta(e)) e.t = 0; else { e.st = 'walk'; e.t = 0; } } const J = g.player?.car ? P : g.player?.pos; if (e.face && J) { const x = J.x - e.pos.x, z = J.z - e.pos.z; if (hypot(x, z) < 9) { q.yaw = atan2(x, z); q.k = 4; } } else if (e.fita) { q.yaw = atan2(e.fita.x - e.pos.x, e.fita.z - e.pos.z); q.k = 4; } else if (e.lider) this.segue(e); }
    else if (e.st === 'flee') { q.foge = true; q.x = e.fx; q.z = e.fz; q.v = (e.long ? 5 : 4.4) * (e.idade === 'kota' ? 0.75 : 1); q.livre = false; if (e.t > (e.long ? e.folego || 7 : 0.9)) { const D = e.long && !e.officer && !e.keep && e.susto; e.t = 0; if (e.long && !e.officer) e.cruz = null; e.st = e.L || !e.keep ? 'walk' : 'idle'; if (!e.cruz) this.volta(e); if (D && e.L) { /* recupera o fôlego a olhar para trás e segue para longe dali */ this.longeDe(e, D); e.st = 'idle'; e.wt = rnd(1.4, 3.4); e.fita = { x: D.x, z: D.z }; if (!e.cesto || e.semCesto) e.gesto(POSE.olha, e.wt); } } }
    else if (e.st === 'chase') { q.x = P.x - e.pos.x; q.z = P.z - e.pos.z; q.v = hypot(q.x, q.z) > 1.3 ? 5.5 : 0; q.livre = false; }
    else if (e.st === 'goto') { q.x = e.goal.x - e.pos.x; q.z = e.goal.z - e.pos.z; q.v = hypot(q.x, q.z) > 0.8 ? 2.6 : 0; q.livre = false; if (!q.v) e.arrived = true; }
    else if (e.st === 'abriga' || e.st === 'esconde') { const m = e.meta ||= { x: e.pos.x, z: e.pos.z, yaw: e.yaw, la: true }; /* quem vinha comandado por outro jogador já não sabe para onde ia: fica onde está */ q.x = m.x - e.pos.x; q.z = m.z - e.pos.z; const D = hypot(q.x, q.z), cedo = e.st === 'esconde'; if (D > (cedo ? 0.2 : 0.45) && !m.la) { q.v = min(cedo ? 5 : 3.1, 0.7 + D * 1.6); q.livre = false; if (e.t > 12) { e.st = 'walk'; this.volta(e); } } else { m.la = true; q.yaw = m.yaw; q.k = 5; if (cedo) { e.st = 'cower'; e.t = 0; e.larga(); } else if (!this.chove && e.t > (m.fim ||= e.t + rnd(1, 7))) { e.larga(); e.st = 'walk'; this.volta(e); } else if (!e.pq) e.gesto(POSE.olha, 1e9); } }
    else if (e.st === 'cower') { if (e.meta && e.t > (e.wt || 7)) { e.meta = null; e.st = 'walk'; e.t = 0; this.volta(e); } else if (e.meta) { q.yaw = e.meta.yaw; q.k = 9; } }
    else if (e.st === 'ergue') { e._b?.avanca(e.pos); if (e._b ? !e._b.aErguer || e.t > 6 : e.t > 1.25) { e.t = 0; e.pw = 0; e.pk = 0; e.larga(); if (e.officer) e.st = 'chase'; else if (e.calmo) { e.calmo = false; e.st = 'idle'; e.wt = 4; if (e.L) this.volta(e, true); } else if (e.ia || e.friend) e.st = 'idle'; else { e.st = 'flee'; e.long = false; const l = hypot(e.pos.x - P.x, e.pos.z - P.z) || 1; e.fx = (e.pos.x - P.x) / l; e.fz = (e.pos.z - P.z) / l; } } }
    this.mexe(e, dt); if (q.v > 0.3 && !(e.ia && q.livre) && !(e.tr > 1)) this.avanca(e, dt); e.ty -= dt; if (e.ty < 0) { e.chaoY = e.chao ?? g.city.ground(e.pos.x, e.pos.z); e.ty = e.sp < 0.05 ? 1.5 : e.cruz || e.ia || e.st !== 'walk' ? 0.12 : 0.45; } e.pos.y = damp(e.pos.y, e.chaoY, 14, dt);
  }
  mexe(e, dt) {
    const q = this.q; if (e.coxoT > 0) { /* levou um tiro na perna: coxeia, e correr não corre */ if (e.coxoT < this.game.time || e.st === 'rag') { if (e.st !== 'rag') e.coxoT = 0; } else if (q.v > 0.3) { q.v = min(q.v, 1.9); const b = e._b, n = b ? Math.floor(b.ph / 6.2832) : 0; if (b && n !== e.coxoN) { e.coxoN = n; b.reage({ zona: 'pernas', x: sin(e.yaw), z: cos(e.yaw), forca: 0.42 }); } } } if (q.v > 0 && !q.livre) this.contorna(e, dt); if (q.v > 0) {
      const a = atan2(q.x, q.z), y0 = e.yaw; e.yaw = dampAngle(e.yaw, a, q.k, dt); e.gira = abs(e.yaw - y0) / dt; e.sp = damp(e.sp, q.v, 6, dt); const s = sin(e.yaw), c = cos(e.yaw), r = abs(sin((a - e.yaw) / 2)), v = e.sp * (r > 0.6 ? 0.35 : 1); e.pos.x += s * v * dt; e.pos.z += c * v * dt;
    } else { e.sp = damp(e.sp, 0, 9, dt); e.gira = 0; if (q.yaw !== undefined) { const y0 = e.yaw; e.yaw = dampAngle(e.yaw, q.yaw, q.k, dt); e.gira = abs(e.yaw - y0) / dt; } }
  }
  // Dá às pernas e não sai do sítio (motas arrumadas no passeio, um canto apertado)? Ao fim de segundo e meio procura outro caminho
  avanca(e, dt) {
    const w = e.avz ||= { x: e.pos.x, z: e.pos.z, t: 0, d: 0 }; w.d += e.sp * dt; if ((w.t += dt) < 1.5) return; const m = hypot(e.pos.x - w.x, e.pos.z - w.z), mau = w.d > 0.7 && m < w.d * 0.3; w.x = e.pos.x; w.z = e.pos.z; w.t = w.d = 0; if (!mau) { w.n = 0; return; } const A = e.nav, g = this.game; if (A?.ped) return; w.n = (w.n || 0) + 1; if (A) A.v = null;
    if (e.st === 'walk' && !e.lider && !e.cruz && e.L && !e.ia) { if (w.n > 3) { w.n = 0; e.dir = -e.dir; e.o = -e.o; e.od = e.off = -e.off; this.desiste(e, e.pos.x, e.pos.z); return; } this.segueEm(e, e.s + e.dir * (w.n > 2 ? -5 : 5 + w.n * 2)); }
    else if (!this.q.foge) this.pedeVolta(e, e.pos.x + this.q.x, e.pos.z + this.q.z);
  }
  // Parede, carro parado, água ou queda para esse lado? Devolve a distância a que está, ou 0. Poucos raios por fotograma
  bate(e, a, l) {
    this.raios--; const g = this.game, x = sin(a), z = cos(a), h = g.phys.cast(e.pos.x, e.pos.y + 0.7, e.pos.z, x, 0, z, l, G.RAY_WHEEL); if (h) { const v = g.phys.owner.get(h.collider?.handle); if (!(v?.speed > 1.5)) return max(0.01, h.timeOfImpact ?? h.toi); }
    if (!e.sala && e.chao === undefined && l > 0.6) { const d = min(l, 1.3), y = g.city.ground(e.pos.x + x * d, e.pos.z + z * d); if (y < SEA + 0.12 || y < e.pos.y - 1.7) return d; } return 0;
  }
  // Quem vai para um sítio e dá com qualquer coisa à frente: procura o caminho à volta (gente/rodeios.js) e segue-o. Enquanto não o tem, abranda;
  // se não houver nenhum, fica parado a olhar para lá e volta a tentar daí a pouco. Nunca anda à roda
  contorna(e, dt) {
    const q = this.q, g = this.game; if (q.foge) return this.foge(e, dt); if (e.tr > 1) { /* quem o leva já mediu o caminho */ e.tr -= dt; if (e.nav) { e.nav.v = null; e.nav.tapa = e.nav.sem = 0; } return; } const D = hypot(q.x, q.z), k = D > 0.97 && D < 1.03 ? 6 : 1 /* há quem só diga para que lado vai */, X = e.pos.x + q.x * k, Z = e.pos.z + q.z * k, A = e.nav ||= { v: null, ped: 0, sem: 0, tv: 0, tapa: 0, livre: 0, gx: X, gz: Z };
    if (hypot(X - A.gx, Z - A.gz) > 1 + 0.15 * D * k) { A.gx = X; A.gz = Z; A.sem = 0; A.tv = min(A.tv, g.time + 0.3); if (A.v && A.v.s === undefined) A.v = null; }
    if (A.v && this.segueVolta(e, dt)) return; if (A.livre > g.time) return; const a = atan2(q.x, q.z);
    e.tr -= dt; if (e.tr <= 0 && this.raios > 0) { e.tr = e.sp > 3 ? 0.07 : 0.11; const l = min(D * k - 0.25, 0.75 + e.sp * 0.3); A.tapa = l > 0.1 ? this.bate(e, a, l) : 0; if (!A.tapa) A.sem = 0; else if (!A.ped && g.time > A.tv) this.pedeVolta(e, X, Z); }
    if (A.tapa) { if (A.tapa < 0.5 || A.sem) { q.v = 0; q.yaw = a; q.k = 5; } else q.v *= 0.45; if (A.sem > 2) this.desiste(e, X, Z); }
  }
  pedeVolta(e, X, Z, s, o) {
    const A = e.nav ||= { v: null, ped: 0, sem: 0, tv: 0, tapa: 0, livre: 0, gx: X, gz: Z }, g = this.game; A.ped = 1; this.rod.pede(e, X, Z, (P, chega) => { A.ped = 0; if (e.gone) return; if (P) A.v = { P, i: 0, d: 1e9, t: 0, chega, s, o }; else { A.sem++; A.tv = g.time + min(4, 0.6 + A.sem * 0.8); } });
  }
  // Pelos pontos da volta. false quando acaba (ou quando deixa de dar)
  segueVolta(e, dt) {
    const A = e.nav, V = A.v, q = this.q, g = this.game; let w = V.P[V.i], x = w[0] - e.pos.x, z = w[1] - e.pos.z, d = hypot(x, z); if (d < (V.i < V.P.length - 1 ? 0.42 : 0.3)) { V.d = 1e9; if (++V.i >= V.P.length) { A.v = null; e.tr = 0; /* o sítio está mesmo encostado a alguma coisa (a porta de um carro, um balcão): o último bocado é a direito */ if (hypot(A.gx - e.pos.x, A.gz - e.pos.z) < 1.3) A.livre = g.time + 2.5; return false; } w = V.P[V.i]; x = w[0] - e.pos.x; z = w[1] - e.pos.z; d = hypot(x, z); }
    if (d < V.d - 0.04) { V.d = d; V.t = 0; } else if ((V.t += dt) > 1.5) { A.v = null; A.sem++; A.tv = g.time + 0.5; return false; } q.x = x; q.z = z; q.yaw = undefined; q.k = max(q.k, 7); if (q.v > 2.5 && d < 1.2) q.v = max(2.2, q.v * 0.7); return true;
  }
  // Pede a volta até ao ponto s do passeio, encostado para o lado em que lá houver espaço
  segueEm(e, s) { const Z = this.z, o = Z.larg(e.L, s, e.dir, 1) ? clamp(e.off, Z.lo, Z.hi) : e.off, p = Z.ponto(e.L, s), b = p.dx * e.dir, c = p.dz * e.dir; this.pedeVolta(e, p.x + c * o, p.z - b * o, s, o); }
  // Não há por onde passar. Quem ninguém está a ver chega lá na mesma; quem anda só a passear muda de ideias
  desiste(e, X, Z) {
    const A = e.nav ||= { v: null, ped: 0, sem: 0, tv: 0, tapa: 0, livre: 0, gx: X, gz: Z }, fora = !e.visto || e.dc > 34; if ((e.st === 'goto' || e.vai?.length) && fora && !e.sala) { e.pos.x = X; e.pos.z = Z; e.ty = 0; A.sem = 0; return; } if (e.st === 'walk' && !e.lider && !e.ia) { A.sem = 0; e.cansou = (e.cansou || 0) + 1; if (e.cansou > 2 && !e.keep) e.some = true; e.st = 'idle'; e.t = 0; e.wt = rnd(5, 11); this.poisa(e); }
  }
  // A fugir não se escolhe caminho: vai-se pelo lado que estiver aberto, e fica-se nele até tapar outra vez
  foge(e, dt) {
    e.tr -= dt; if (e.tr > 0 || this.raios <= 0) return; e.tr = 0.09; const a = atan2(e.fx, e.fz), q = this.q; if (!this.bate(e, a, 0.7 + e.sp * 0.24)) return; const s = e.vira || (Math.random() < 0.5 ? 1 : -1); for (const d of [0.6, 1.2, 1.8, 2.5]) for (const k of [s, -s]) if (!this.bate(e, a + d * k, 2.2)) { e.vira = k; e.fx = q.x = sin(a + d * k); e.fz = q.z = cos(a + d * k); return; }
    /* encurralado: agacha-se */ q.v = 0; e.sp = 0; if (!e.officer && !e.ia) { e.st = 'cower'; e.t = 0; e.wt = rnd(4, 7); e.meta = { x: e.pos.x, z: e.pos.z, yaw: e.yaw }; }
  }
  // ---------- Andar no passeio ----------
  caminha(e, dt) {
    const A = e.nav, V = A?.v; if (V) { q0(this.q, e); if (this.segueVolta(e, dt)) return; if (V.s !== undefined && V.i >= V.P.length) { e.s = V.s; e.o = e.od = V.o; e.tapado = 0; e.trocas = 0; } }
    const Z = this.z, p = Z.ponto(e.L, e.s), px = p.x, pz = p.z, dx = p.dx * e.dir, dz = p.dz * e.dir, q = this.q, ax = px + dz * e.o - e.pos.x, az = pz - dx * e.o - e.pos.z, fora = hypot(ax, az); e.tp -= dt;
    if (e.tp < 0) { e.tp = 0.2 + Math.random() * 0.14; if (fora < 3) { const cabe = Z.larg(e.L, e.s, e.dir), r = cabe ? Z.desvio(e, dx, dz, px, pz, e.off, this.qg, this.qv, e.alcance, Z.lo, Z.hi) : null; if (!cabe && !(e.tapado > 0.71)) e.tapado = 0.71; /* há uma parede no meio do passeio: dá-se logo a volta */ if (r === null) e.tapado += 0.27; else { e.od = r; e.tapado = 0; } if (e.susto && this.lembraSusto(e, dx, dz)) return; if (this.decide(e)) return; } }
    let v = e.base * e.pressa; if (e.tapado > 0) { v *= 0.12; if (e.tapado > 0.7 && !e.lider && !A?.ped && !(A?.tv > this.game.time)) { /* o passeio está tapado de lado a lado: dá a volta por fora */ const s = Z.larg(e.L, e.s, e.dir) ? e.s + e.dir * 6.5 : Z.depois(e.L, e.s, e.dir); if (s === null) e.tapado = 9; else this.segueEm(e, s); } if (e.tapado > 1.9) { e.tapado = 0; e.dir = -e.dir; e.o = -e.o; e.od = -e.od; const T = this.game.time; e.trocas = T - (e.troca || -99) < 14 ? (e.trocas || 0) + 1 : 1; e.troca = T; /* preso entre duas coisas: não anda para trás e para a frente, espera */ if (e.trocas > 2) { e.trocas = 0; e.st = 'idle'; e.t = 0; e.wt = rnd(8, 18); this.poisa(e); return; } } } e.o = damp(e.o, e.od, 1.2 + v, dt); if (fora < 2.6) e.s += e.dir * v * dt; const a = Z.ponto(e.L, e.s + e.dir * 1.7), bx = a.dx * e.dir, bz = a.dz * e.dir; q.x = a.x + bz * e.o - e.pos.x; q.z = a.z - bx * e.o - e.pos.z; q.v = v * (fora > 2.6 ? 1.25 : 1); q.livre = fora < 3.2;
  }
  // Meio minuto depois de um susto ainda ninguém passa pelo mesmo sítio; ao fim desse tempo, esquece
  lembraSusto(e, dx, dz) { const D = e.susto; if (this.game.time > D.t) { e.susto = null; return false; } const x = D.x - e.pos.x, z = D.z - e.pos.z, d = hypot(x, z); if (d > 13 || x * dx + z * dz < d * 0.3 || e.reto || e.lider) return false; e.dir = -e.dir; e.o = -e.o; e.od = e.off = -e.off; D.t -= 6; return false; }
  longeDe(e, D) { const p = this.z.ponto(e.L, e.s); if ((e.pos.x - D.x) * p.dx * e.dir + (e.pos.z - D.z) * p.dz * e.dir < 0) { e.dir = -e.dir; e.o = -e.o; e.od = e.off = -e.off; } }
  // De vez em quando: atravessar, parar, voltar para trás, descansar à sombra
  decide(e) {
    if (e.reto) return false; const L = e.L, per = L.per, r = Math.random(); if (!e.corre || r < 0.3) for (const t of L.tr) { let d = e.s - t.s; d -= Math.round(d / per) * per; if (abs(d) > 0.4 + e.sp * 0.16 || e.ult === t) continue; e.ult = t; if (!this.game.fechada && Math.random() < 0.42) { e.cruz = { T: t.T, l: t.l, f: 0, t: 0, v: 0, o: rnd(0.15, 1.35) * (sign(t.T.nz * t.T.dx - t.T.nx * t.T.dz) * (t.l ? -1 : 1) || 1) }; /* cada sentido pela sua direita */ e.larga(); return true; } }
    if (e.corre) return false; if (r < 0.0045) { if (this.chove) return false; e.st = 'idle'; e.t = 0; e.wt = rnd(3, 11); this.poisa(e); return true; } if (r > 0.9985) { e.dir = -e.dir; e.o = -e.o; e.od = e.off = -e.off; }
    if (this.sol && !e.chapeu && r > 0.5 && r < 0.53 && !e.roda) for (const t of this.z.sombras.em(e.pos.x, e.pos.z, 3.4, this.W)) { const x = t.x - e.pos.x, z = t.z - e.pos.z; if (hypot(x, z) < 3.4 && !this.ocupado(t.x - sign(x) * 0.8, t.z - sign(z) * 0.8, 0.7)) { e.st = 'idle'; e.t = 0; e.wt = rnd(9, 30); e.gesto(e.mulher || Math.random() < 0.5 ? POSE.abana : POSE.olha, e.wt, 'leque'); if (e.pq !== POSE.abana) e.mao = null; return true; } } return false;
  }
  // Quem pára sozinho entretém-se: telemóvel, comer qualquer coisa, ver quem passa
  poisa(e) { if (e.cesto && !e.semCesto) { e.gesto(0, 0); return; } const r = Math.random(), s = e.wt || 6; if (r < 0.34) e.gesto(POSE.telefona, s, 'telefone'); else if (r < 0.5) e.gesto(POSE.filma, s, 'camara'); else if (r < 0.62) e.gesto(POSE.come, s, pick(['garrafa', 'copo'])); else e.gesto(POSE.olha, s); }
  atravessa(e, dt) {
    const C = e.cruz, T = C.T, m = C.l ? -1 : 1, q = this.q; C.t += dt; if (C.f === 0) { const k = m * (T.w + 0.75); q.x = T.x + T.nx * k + T.dx * C.o - e.pos.x; q.z = T.z + T.nz * k + T.dz * C.o - e.pos.z; q.v = e.base; if (hypot(q.x, q.z) < 0.45) { C.f = 1; C.t = 0; } else if (C.t > 9) { e.cruz = null; this.volta(e); } }
    else if (C.f === 1) { q.yaw = atan2(-T.nx * m, -T.nz * m); q.k = 5; C.v -= dt; if (C.v < 0) { C.v = 0.3 + Math.random() * 0.3; if (!this.game.fechada && this.z.livre(T, e.base * 1.25, this.qv)) { C.f = 2; C.t = 0; } } if (C.t > 26) { e.cruz = null; this.volta(e); } }
    else { const k = -m * (T.w + 1.7); q.x = T.x + T.nx * k + T.dx * C.o - e.pos.x; q.z = T.z + T.nz * k + T.dz * C.o - e.pos.z; const D = hypot(q.x, q.z), falta = T.sinal ? this.z.vermelho(T.n, T.ew) : 9; q.v = e.base * e.pressa * (falta < D / (e.base * 1.2) ? 1.9 : 1.2); if (D < 0.8 || C.t > (2 * T.w + 3) / e.base + 8) { const d = C.l ? T.a : T.b; e.L = d.L; e.s = d.s; e.dir = Math.random() < 0.5 ? 1 : -1; for (const t of d.L.tr) if (t.T === T) e.ult = t; e.cruz = null; e.tapado = 0; } }
  }
  // Quem vai em grupo segue ao lado de quem guia; onde não cabe, fica atrás
  segue(e) {
    const l = e.lider, q = this.q; if (!l || l.gone || l.st === 'rag' || l.st === 'flee' || l.st === 'cower' || l.st === 'esconde') { this.solta(e); return; } const s = sin(l.yaw), c = cos(l.yaw); e.tp -= 0.016; if (e.tp < 0) { e.tp = 0.4; const x = l.pos.x + c * e.lado + s * 0.7, z = l.pos.z - s * e.lado + c * 0.7; let t = 0; for (const o of this.z.obs.em(x, z, 1.4, this.W)) if (abs(x - o.x) < o.hx + 0.3 && abs(z - o.z) < o.hz + 0.3) t = 1; if (!t) for (const o of this.qg.em(l.pos.x + c * e.lado + s * 1.9, l.pos.z - s * e.lado + c * 1.9, 1.6, this.Wp ||= [])) { if (o === e || o === l || o.grupo && o.grupo === e.grupo || o.gone) continue; const X = o.pos.x - l.pos.x, Z = o.pos.z - l.pos.z, F = X * s + Z * c, A = X * c - Z * s; if (F > -0.3 && F < 4 && abs(A - e.lado) < 0.6 && !((o.sp || 0) > 0.4 && sin(o.yaw) * s + cos(o.yaw) * c > 0.5)) { t = 1; break; } } if (l.nav?.v) t = 1; /* quem guia anda à volta de alguma coisa */ else if (!t && l.L && l.st === 'walk' && !l.cruz) { const o = l.o + e.lado; if (!this.z.larg(l.L, l.s, l.dir, 1) || o > this.z.hi + 0.1 || o < this.z.lo - 0.1) t = 1; } /* não anda a trocar de lugar a toda a hora */ if (t) e.trasT = this.game.time + 2.2; else if (e.trasT > this.game.time) t = 1; e.tras = t; }
    const la = e.tras ? 0 : e.lado, at = e.tras ? 1 : 0.1, x = l.pos.x + c * la - s * at - e.pos.x, z = l.pos.z - s * la - c * at - e.pos.z, D = hypot(x, z), f = x * s + z * c; if (l.sp < 0.25 && D < (e.sp < 0.2 ? 1.05 : 0.7)) { q.yaw = l.fita || l.roda && l.st === 'idle' ? atan2(l.pos.x - e.pos.x, l.pos.z - e.pos.z) : l.yaw; q.k = 4; return; } q.v = clamp(l.sp + f * 1.3, 0.25, max(1.9, l.sp * 1.5)); if (D > 6) q.v = 3.2; if (D > 24) return this.solta(e); q.x = x + s * 1.4; q.z = z + c * 1.4; q.livre = D < 4 && !(e.tras && (l.nav?.v || D > 1.6));
  }
  solta(e) { if (e.roda) this.sai(e); e.lider = null; if (e.st === 'walk' || e.st === 'idle') this.volta(e); }
  // Volta ao passeio mais perto (não atravessa casas: o caminho até lá é vigiado por raios)
  volta(e, fica) { const v = this.z.volta(e.pos.x, e.pos.z, 34); if (!v) return false; e.L = v.L; e.s = v.s; e.o = e.od = e.off = clamp(e.off, -1, 1); if (!fica) e.tapado = 0; return true; }
  // ---------- Conversas: rodas paradas ou grupos que andam ----------
  conversa(g, seg, x, z, anda = false, tipo = '') { const R = { g: [...g], x, z, t: seg, tv: 0, vez: 0, anda, tipo }; for (const e of g) { if (e.roda) this.sai(e); e.roda = e.grupo = R; if (!anda) { e.st = 'idle'; e.t = 0; e.wt = 1e9; e.fita = { x, z }; } } this.rd.push(R); return R; }
  sai(e) { const R = e.roda; if (!R) return; const i = R.g.indexOf(e); if (i >= 0) R.g.splice(i, 1); e.roda = e.grupo = null; if (!R.anda) e.fita = null; }
  desfaz(R) { const i = this.rd.indexOf(R); if (i >= 0) this.rd.splice(i, 1); for (const e of [...R.g]) { this.sai(e); if (e.st === 'idle' && !R.anda) { e.larga(); e.wt = rnd(0.1, 1.5); e.t = 0; } } R.fim = true; }
  rodas(dt) {
    for (let i = this.rd.length; i--;) { const R = this.rd[i]; if (!R) continue; R.t -= dt; R.tv -= dt; for (let k = R.g.length; k--;) { const e = R.g[k]; if (e.gone || (R.anda ? e.st !== 'walk' && e.st !== 'idle' : e.st !== 'idle')) this.sai(e); } if (R.g.length < 2 || R.t < 0) { this.desfaz(R); continue; } if (R.tv > 0) continue;
      R.tv = rnd(1.8, 4.6); let n = (Math.random() * R.g.length) | 0; if (n === R.vez) n = (n + 1) % R.g.length; R.vez = n; if (R.anda && Math.random() < 0.35) continue; for (let k = 0; k < R.g.length; k++) { const e = R.g[k]; if (e.face || (e.cesto && !e.semCesto) || e.chapeu || e.fixo) continue; e.gesto(k === n ? (R.tipo === 'zanga' ? POSE.discute : POSE.conversa) : R.anda ? 0 : Math.random() < 0.2 && R.tipo !== 'zanga' ? POSE.ri : POSE.olha, R.tv + 0.5); } }
  }
  // ---------- Tempo que faz ----------
  clima() {
    const S = this.game.sky, h = S.hour; this.chove = S.rain > 0.3; this.sol = !this.chove && h > 10.8 && h < 15.2 && S.rain < 0.05 && S.weather === 'limpo';
    for (const e of this.list) { if (e.sombra) { e.chapeu = !(e.cesto && !e.semCesto) && (this.chove ? e.temS : this.sol && e.temP) ? e.corS : 0; continue; } if (e.sala || e.officer || e.ia || (e.keep && !e.meu) || (e.cesto && !e.semCesto) || e.semChapeu) { if (e.st === 'walk') e.pressa = this.chove ? 1.35 : 1; continue; } e.chapeu = (this.chove ? e.temS : this.sol && e.temP) ? e.corS : 0; if (e.keep) continue; e.pressa = this.chove ? e.chapeu ? 1.1 : 2.1 : 1; if (this.chove && !e.chapeu && !e.lider && !e.cruz && !e.corre && (e.st === 'walk' || e.st === 'idle') && Math.random() < 0.13) this.abriga(e); }
  }
  // Debaixo de uma varanda ou encostado a uma parede, com as costas secas
  abriga(e) {
    if (!this.fac) { this.fac = new Perto(40); for (const f of this.game.city.fachadas) if (f.larg > 2.6) this.fac.poe(f, f.x, f.z); } let o = null, m = 26; for (const f of this.fac.em(e.pos.x, e.pos.z, 26)) { const d = hypot(f.x - e.pos.x, f.z - e.pos.z); if (d < m && abs(f.y - e.pos.y) < 1.2) { m = d; o = f; } } if (!o) return false;
    for (let k = 0; k < 4; k++) { const u = rnd(-1, 1) * (o.larg / 2 - 0.7), x = o.x + o.nz * u + o.nx * 0.62, z = o.z - o.nx * u + o.nz * 0.62; if (this.ocupado(x, z, 0.75)) continue; if (e.roda) this.sai(e); e.larga(); e.fita = null; e.st = 'abriga'; e.t = 0; e.meta = { x, z, yaw: atan2(o.nx, o.nz) }; return true; } return false;
  }
  // ---------- Carros ----------
  carros(dt) {
    const g = this.game, P = g.focus; for (const v of g.vehicles) { if (v.boat || v.removed) continue; const D = hypot(v.pos.x - P.x, v.pos.z - P.z), vel = v.speed; if (D > this.fim) continue; const F = this.qg.em(v.pos.x, v.pos.z, vel > 5 ? 13 : 4.6, this.Wc); for (let i = 0; i < F.length; i++) {
      const e = F[i]; if (e.eu || e.gone || e.st === 'rag' || e.emCima === v /* está de pé na caixa da carrinha */ || abs(e.pos.y - v.pos.y) > 6 || (e.sombra && v.driver !== 'player')) continue; const dx = e.pos.x - v.pos.x, dz = e.pos.z - v.pos.z, d2 = dx * dx + dz * dz; if (vel > 5 && d2 < 169 && !e.officer && e.st !== 'cower' && e.st !== 'esconde' && (!e.fixo || e.medroso)) { const a = (dx * v.vel.x + dz * v.vel.z) / vel, s = (dx * v.vel.z - dz * v.vel.x) / vel; if (a > 0 && a < vel * 0.9 && abs(s) < 2.1) { const k = sign(s) || 1; if (e.st !== 'flee' || e.long) this.ouve?.('susto', e, v); e.st = 'flee'; e.t = 0; e.long = false; e.fx = v.vel.z / vel * k; e.fz = -v.vel.x / vel * k; e.rodeio = 0; } }
      if (d2 > 20) continue; const a = dx * v.fwd.x + dz * v.fwd.z, s = dx * v.fwd.z - dz * v.fwd.x; if (abs(a) < v.S.L / 2 + 0.28 && abs(s) < v.S.W / 2 + 0.26 && abs(e.pos.y - v.pos.y) < 1.4) { /* roçado pelo lado do carro: afasta-se com um empurrão, não cai */ const roça = a * (v.fwdSpeed < 0 ? -1 : 1) < v.S.L / 2 - 0.6 && vel < 9 && abs(v.vel.x * v.fwd.z - v.vel.z * v.fwd.x) < 1.8; if (roça && vel > 2.4 && !(e.roc > g.time)) { e.roc = g.time + 2; this.ouve?.('susto', e, v); } if (vel > 2.4 && !e.intocavel && !roça) { this.hit(e, { x: v.vel.x * 0.75, y: 1 + vel * 0.1, z: v.vel.z * 0.75 }, { x: v.vel.x * 0.25, y: 1.4, z: v.vel.z * 0.25 }); g.audio.hit(); if (v.driver === 'player') g.onPedHit(e, vel); else if (v.ai && v.driver === v.ai) v.ai.susta?.(); } else { const k = sign(s) || 1, m = e.intocavel ? max(dt * 3, v.S.W / 2 + 0.3 - abs(s)) : dt * 3; e.pos.x += v.fwd.z * k * m; e.pos.z -= v.fwd.x * k * m; } } } }
  }
  // O jogador não atravessa as pessoas: afasta-as com o ombro
  encontros(dt) {
    const g = this.game, J = g.player; if (!J || J.car || J.swim || J.st === 'rag' || g.cut) return; for (const e of this.qg.em(J.pos.x, J.pos.z, 0.6, this.We)) { if (e.eu || e === J.emb?.e /* estão os dois na mesma cena */ || e.gone || e.st === 'rag' || e.sala || abs(e.pos.y - J.pos.y) > 1.3) continue; const x = e.pos.x - J.pos.x, z = e.pos.z - J.pos.z, d = hypot(x, z); if (d > 0.52) continue; if (!e.fixo && !e.senta) { const k = min(0.52 - d, dt * 3.4) / (d || 1); e.pos.x += (x || 0.01) * k; e.pos.z += z * k; } if (e.lod2 === undefined || g.time - e.lod2 > 4) { e.lod2 = g.time; this.ouve?.('encontrao', e, J.speed || 0); } }
  }
  // As pessoas não passam umas por dentro das outras: quem anda abranda, dá um passo para a sua direita e segue
  aparta(dt) {
    const Q = this.Wp ||= []; for (const e of this.list) {
      if (e.gone || e.sala || e.fixo || e.senta || e.ia || e.sombra || e.intocavel || e.dc > 70 || e.st === 'rag' || e.st === 'ergue' || e.st === 'cower' || e.st === 'esconde' && e.meta?.la) continue; const anda = e.sp > 0.2, s = sin(e.yaw), c = cos(e.yaw); let mx = 0, mz = 0, lim = 9; this.qg.em(e.pos.x, e.pos.z, 1, Q);
      for (const q of Q) {
        if (q === e || q.eu || q.gone || q.sala || q.lider === e || abs(q.pos.y - e.pos.y) > 1.2) continue; const x = q.pos.x - e.pos.x, z = q.pos.z - e.pos.z, d = hypot(x, z); if (d > 1.05) continue; const f = x * s + z * c, l = x * c - z * s /* + = à esquerda dele */, junto = q.grupo && q.grupo === e.grupo, R = q.st === 'rag' ? 0.6 : junto ? 0.44 : 0.52;
        if (anda && f > 0.12 && abs(l) < 0.42 && !junto) { const vq = (q.sp || 0) * (sin(q.yaw) * s + cos(q.yaw) * c); lim = min(lim, max(e.st === 'flee' ? 1.6 : 0.45, vq)); }
        if (d >= R) continue; const parado = !anda && (q.sp || 0) > 0.2, k = (R - d) * (parado ? 0.25 : 1); /* para o lado que já leva; se vão um contra o outro, cada um à sua direita */ const u = d > 0.02 ? 1 / d : 0; if (anda && f > -0.1) { const lado = abs(l) > 0.16 ? -sign(l) : -1; mx += c * lado * k; mz -= s * lado * k; } else { mx -= (u ? x * u : s) * k; mz -= (u ? z * u : c) * k; }
      }
      if (e.sp > lim) e.sp = damp(e.sp, lim, 9, dt); const m = hypot(mx, mz); if (m > 0.005) { const p = min(m, dt * (anda ? 1.15 : 0.5)) / m; e.pos.x += mx * p; e.pos.z += mz * p; if (e.L && e.st === 'walk' && !e.cruz && !e.lider) { const P = this.z.ponto(e.L, e.s), ox = (e.pos.x - P.x) * P.dz * e.dir - (e.pos.z - P.z) * P.dx * e.dir; if (abs(ox - e.o) < 0.8) e.o = damp(e.o, ox, 8, dt); } }
    }
  }
  // Quem tem um lugar (balcão, cadeira, porta) e é tirado de lá larga o que fazia. Passado o susto volta a pé e retoma; se o levaram para longe, faz-se à vida
  marcaLar(e) {
    if (e.donde || !e.keep || e.posto || e.gr || e.officer || e.sombra || e.ia || e.guiado || !(e.fixo || e.senta || e.poseExtra || e.aposPose || e.pq && e.pt > 1e6)) return; e.donde = { x: e.pos.x, y: e.pos.y, z: e.pos.z, yaw: e.yaw, senta: e.senta, fixo: e.fixo, pq: e.pq, pt: e.pt, mao: e.mao, fita: e.fita, face: e.face, extra: e.poseExtra, apos: e.aposPose, sala: e.sala, t: 0 }; e.fixo = false; e.poseExtra = null; e.aposPose = null;
  }
  regressa(e) {
    const H = e.donde, g = this.game, d = hypot(H.x - e.pos.x, H.z - e.pos.z); if (e.guiado || e.sala !== H.sala || d > 70 || abs(e.pos.y - H.y) > 12) { e.donde = null; return; } if (e === g.n?.m.gente?.conv?.com) return; e.L = null; e.st = 'idle'; e.wt = 1e9; e.t = 0; if (!H.t) H.t = g.time + rnd(1.2, 3.6); if (g.time < H.t) return; let t = 0; e.larga(); e.fita = null; e.ia = (q, dt) => {
      t += dt; const x = H.x - e.pos.x, z = H.z - e.pos.z, D = hypot(x, z); if (D < 0.16 || t > 26) { e.ia = null; e.donde = null; if (D > 0.16 && e.visto && e.dc < 40) return null; /* não conseguiu lá chegar: fica onde está, sem fingir */ e.pos.x = H.x; e.pos.z = H.z; e.st = 'idle'; e.t = 0; e.senta = H.senta || 0; e.fixo = H.fixo; e.fita = H.fita; e.face = H.face; e.poseExtra ??= H.extra; e.aposPose ??= H.apos; if (H.pq) e.gesto(H.pq, H.pt, H.mao); e.yaw = H.yaw; return null; }
      return { tx: x, tz: z, sp: min(1.7, 0.4 + D * 1.5), k: 9 }; };
  }
  // ---------- Cair, ser ajudado, levantar ----------
  // o: { zona, tensao } para a queda (corpo.js); e.fica: segundos no chão antes de se levantar. Devolve true se caiu
  hit(e, vel, dir, o) { this.arruma(e); if (!(e instanceof Peao) || e.st === 'rag' || e.gone || e.intocavel) return; let n = 0; for (const q of this.list) if (q.st === 'rag') n++; if (n > 5) return; this.marcaLar(e); e.senta = 0; if (e.roda) this.sai(e); e.lider = null; e.fita = null; e.meta = null; e.larga(); e.chapeu = 0; const b = e.corpo(), r = b.root; r.position.copy(e.pos); r.rotation.y = e.yaw; veste(this.game, e, b); e.st = 'rag'; e.t = 0; e.ajuda = null; e.rodeio = 0; e.bate = false; b.ragdoll(vel, dir, o); e.body = b.rag[0].b; this.ouve?.('caiu', e); return true; }
  tomba(e, dt) {
    const g = this.game, b = e._b; if (!b?.rag) { e.st = 'idle'; e.t = 0; e.body = null; return; } const h = b.syncRagdoll(dt); e.pos.set(h.x, h.y - 0.1, h.z); if (h.y < SEA) for (const r of b.rag) r.b.applyImpulse({ x: 0, y: r.b.mass() * 14 * dt, z: 0 }, true); e.visto = b.root.visible = true; const ajuda = e.ajuda && !e.ajuda.gone && e.ajuda.st !== 'rag', lim = ajuda ? 15 : 9; e.quieto = b.ragStill > 0.7; if ((b.ragStill > (e.fica ? 0.7 : 1.6) && e.t > (e.fica || 2.4) && !(ajuda && !e.pronto)) || e.t > max(lim, (e.fica || 0) + 3)) {
      const q = b.levanta({ vel: e.fica ? 0.85 : e.idade === 'kota' ? 0.75 : 1.1, chao: e.chao ?? g.city.ground(e.pos.x, e.pos.z) }); e.body = null; e.pos.set(q.x, q.y, q.z); e.chaoY = q.y; e.yaw = q.yaw; e.calmo = !!e.pronto; e.pronto = false; e.fica = 0; e.st = 'ergue'; e.t = 0; e.sp = 0; e.larga(); e.pk = 0; e.pw = 0; this.mostra(e, dt); }
  }
  // ---------- Medo ----------
  scare(p, r) { for (const e of this.list) { this.arruma(e); if (e.st === 'rag' || e.officer || (e.keep && !e.meu) || (e.fixo && !e.medroso)) continue; const dx = e.pos.x - p.x, dz = e.pos.z - p.z, d = hypot(dx, dz); if (d < r) this.assusta(e, p, d); } }
  assusta(e, p, d = 9) { if (e.st === 'rag' || e.st === 'ergue') return; this.marcaLar(e); e.senta = 0; e.susto = { x: p.x, z: p.z, t: this.game.time + rnd(24, 40) }; if (e.roda) this.sai(e); e.lider = null; e.fita = null; e.larga(); e.cruz = null; e.medo = 1; if (d > 3.5 && !(e.cesto && !e.semCesto) && Math.random() < 0.34 && this.esconde(e, p)) return; const l = hypot(e.pos.x - p.x, e.pos.z - p.z) || 1; e.st = 'flee'; e.t = 0; e.long = true; e.folego = rnd(4.5, 8); e.rodeio = 0; const a = atan2(e.pos.x - p.x, e.pos.z - p.z) + rnd(-0.45, 0.45); e.fx = sin(a); e.fz = cos(a); }
  // Agachar-se atrás de um carro parado, de uma banca ou de um muro baixo, do lado contrário ao perigo
  esconde(e, p) {
    let o = null, m = 13; const ve = (x, z, fx, fz, mc, ml) => { const l = hypot(x - p.x, z - p.z) || 1, ux = (x - p.x) / l, uz = (z - p.z) / l, k = min(mc / max(0.05, abs(ux * fx + uz * fz)), ml / max(0.05, abs(ux * fz - uz * fx))) + 0.52, gx = x + ux * k, gz = z + uz * k, d = hypot(gx - e.pos.x, gz - e.pos.z); if (l > 2.5 && d < m && !this.ocupado(gx, gz, 0.6)) { m = d; o = { x: gx, z: gz, yaw: atan2(p.x - gx, p.z - gz) }; } }; /* encosta-se à borda, seja qual for o lado de onde vem o perigo */ for (const q of this.z.obs.em(e.pos.x, e.pos.z, 11, this.Wf)) if (min(q.hx, q.hz) > 0.24 && max(q.hx, q.hz) < 3) ve(q.x, q.z, 1, 0, q.hx, q.hz); for (const v of this.qv.em(e.pos.x, e.pos.z, 13, this.Wf)) if (v.speed < 0.6) ve(v.pos.x, v.pos.z, v.fwd.x, v.fwd.z, v.S.L / 2, v.S.W / 2);
    if (!o) return false; e.meta = o; e.st = 'esconde'; e.t = 0; e.wt = rnd(6, 11); return true;
  }
  // Pára tudo e fica a olhar (ou a filmar) para um sítio
  atende(e, x, z, seg, k = POSE.olha, mao = null) { if (e.st !== 'walk' && e.st !== 'idle') return false; if (e.roda) this.sai(e); e.lider = null; e.cruz = null; e.st = 'idle'; e.t = 0; e.wt = seg; e.fita = { x, z }; if (!e.cesto || e.semCesto) e.gesto(k, seg, mao); return true; }
  emRedor(x, z, r, out = []) { this.qg.em(x, z, r, out); let n = 0; for (const e of out) if (!e.eu && !e.gone && hypot(e.pos.x - x, e.pos.z - z) < r) out[n++] = e; out.length = n; return out; }
  // ---------- Pôr no ecrã ----------
  posa(e, b, dt) {
    const S = e.senta && e.st === 'idle', o = this.op, c = e.st === 'cower'; o.speed = max(e.sp, e.gira > 0.7 && e.sp < 0.3 ? 0.5 : 0); o.cower = false; o.sit = S && e.sentaK !== undefined ? e.sentaK : S; o.dance = e.danca && e.st === 'idle'; const s = e.poseExtra || e.fogo ? { ...o, ...e.poseExtra } : o; e.fogo?.antes(b, dt, s); b.pose(dt, s); if (e.pw > 0.004) noCorpo(b, e.pk, e.pw, this.game.time + e.pi, e.sem, this.batida); if (c || e.cw > 0.004) { e.cw = damp(e.cw || 0, c ? 1 : 0, c ? 11 : 6, dt); noCorpo(b, e.f[29] > 0.25 ? POSE.ajoelha : POSE.encolhe, e.cw, this.game.time + e.pi, e.sem); } if (e.pc && e.pk === POSE.digita && !c && b.root.visible) e.pc.anima(e, b, dt, this.game.time); /* as cócoras são minhas: o corpo só baixava a anca, com as pernas direitas */ e.aposPose?.(b, dt, e); e.fogo?.depois(b, dt); if (b.maoM?.prumo) aprumo(b, e.eixo); if (e.dc < 8 || e.ca) this.repara(e, b, dt);
  }
  // Quem está ao pé dá pela presença do jogador: a cabeça acompanha-o
  repara(e, b, dt) { const J = this.game.player; let a = 0; if (J && !J.car && e.dc < 8 && !(e.cesto && !e.semCesto) && e.st !== 'cower' && e.st !== 'ergue' && !e.naoOlha && (e.sem > 0.4 || e.face)) { const x = J.pos.x - e.pos.x, z = J.pos.z - e.pos.z, d = hypot(x, z); if (d < 4.6 && d > 0.3) { const w = atan2(sin(atan2(x, z) - e.yaw), cos(atan2(x, z) - e.yaw)); if (abs(w) < 1.6) a = clamp(w, -1.05, 1.05); } } e.ca = damp(e.ca || 0, a, 4.5, dt); if (abs(e.ca) < 0.01) { e.ca = 0; return; } const k = min(1, abs(e.ca) * 4); b.bones[4].rotation.y = lerp(b.bones[4].rotation.y, e.ca * 0.66, k); b.bones[3].rotation.y = e.ca * 0.34; }
  // r e vaga: até onde e se pode ter esqueleto (as multidões mandam os seus)
  mostra(e, dt, r = this.r2, vaga = this.corpos < this.max || e.dc < 9) {
    const g = this.game, F = this.fig, dv = F.ve(e.pos.x, e.pos.y, e.pos.z), d = abs(dv), dc = d * F.k, S = e.senta && e.st === 'idle', sy = e.sy = e.senta || e.sy > 0.002 ? damp(e.sy || 0, S ? e.senta : 0, 13, dt) : 0, fixo = e.aposPose || e.poseExtra || e.sala || e.fogo; e.dc = dc; e.visto = dv > 0 || dc < 7;
    // a pose pedida entra e sai devagar; de uma para outra passa pelo meio
    if (e.pt > 0) e.pt -= dt; else if (e.pq) e.larga(); const quer = e.pq || (e.chapeu && !(e.keep && e.senta) ? POSE.sombrinha : /* sentado sem mais nada: mãos nas coxas (sem isto, o corpo sentado agarra um volante) */ S && !e.poseExtra && !e.aposPose ? POSE.senta : e.bengala ? POSE.bengala : 0); if (e.pk !== quer) { e.pw = damp(e.pw, 0, 13, dt); if (e.pw < 0.12 || !e.pk) { e.pk = quer; } } else if (quer && e.pw < 1) e.pw = min(1, damp(e.pw, 1.02, 6.5, dt));
    if (e._b) { if (!fixo && dc > r + (r > 9 ? 3 : 1) && g.time - e.usado > 1.5) this.desencarna(e); } else if ((fixo || (e.visto && dc < r && this.novos < 2 && vaga)) && (e.sala || temMalha(e.look, dc))) { this.novos++; this.encarna(e); }
    const b = e._b; if (b) { const r = b.root; r.position.set(e.pos.x, e.pos.y - sy, e.pos.z); r.rotation.y = e.yaw; r.visible = dc < 150 && !e.corta; const ch = e.chapeu && e.pk === POSE.sombrinha && e.pw > 0.4 ? e.chapeu : 0; if (b.maoN !== e.mao || b.chN !== ch || b.coN !== e.costas) veste(g, e, b, ch); e.lod += dt; /* no aperto, quem está parado a uns passos muda de pose menos vezes */ const pára = g.eco?.ap > 1 && e.sp < 0.15 && dc > 6 && !e.danca && !fixo ? 0.11 : 0; if (e.lod >= (!e.visto ? 0.2 : max(pára, dc > 38 ? 0.045 : dc > 24 ? 0.02 : 0))) { this.posa(e, b, e.lod); b.detail(dc > this.d1 ? 901 : 0); e.lod = 0; } const so = dc < 15 || !(g.eco?.ap > 1); if (b.faz !== so) { b.faz = so; for (const m of b.meshes) m.castShadow = so; } return; }
    e.amp = damp(e.amp, abre(e.sp), 10, dt); e.run = damp(e.run, clamp((e.sp - 2) / 3.6, 0, 1), 8, dt); e.ph += e.sp / (ciclo(e.sp) * e.escala) * 6.283 * dt; if (dv < 0) return; const f = e.f; f[0] = e.pos.x; f[1] = e.pos.y - sy; f[2] = e.pos.z; f[3] = e.yaw; e.lf += dt; if (e.lf > (dc > 90 ? 0.12 : dc > 50 ? 0.06 : g.eco?.ap > 1 && e.sp < 0.15 && !e.danca ? 0.14 : 0.025)) { e.lf = 0; const c = e.st === 'cower', k = c ? e.f[29] > 0.25 ? POSE.ajoelha : POSE.encolhe : S && e.pk !== POSE.mesa && e.pk !== POSE.palmas && e.pk !== POSE.tapa ? POSE.senta : e.danca && e.st === 'idle' ? POSE.danca : e.pk; naFigura(f, 12, e.ph, e.amp, e.run, k, c || S || e.danca ? 1 : e.pw, g.time + e.pi, e.sem, this.batida, e.cesto && !e.semCesto); if (e.semCesto) f[30] = 0; f[31] = e.chapeu ? CORES_S[e.chapeu - 1] : 0; } F.poe(f, d, 42);
  }
}
export { POSE, ANCA };
