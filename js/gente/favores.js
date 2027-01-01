// Pequenos favores: gente que acena na rua porque precisa de uma mão. Aqui escolhe-se quem pede, onde e a que horas,
// mostra-se no mapa, dão-se as ferramentas a cada favor e arruma-se tudo no fim. O que se faz em cada um está em
// favores_rua.js (levar, empurrar, encher) e em favores_gente.js (juntar, ouvir, encontrar).
import * as THREE from 'three';
import { GB, col } from '../geo.js';
import { Perto, clamp } from '../util.js';
import { SEA } from '../materials.js';
import { G as RAIOS } from '../physics.js';
import { POSE, noCorpo } from './poses.js';
import { zona } from '../bairros.js';
import { tipoZona } from './quem.js';
import { actores } from './actores.js';
import { objecto } from './aderecos.js';
import { Guia, Barra } from './guia.js';
import { RUA } from './favores_rua.js';
import { GENTE } from './favores_gente.js';
const { sin, cos, hypot, atan2, abs, min, max } = Math, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0], V = (x, y, z) => new THREE.Vector3(x, y, z);
const TODOS = [...RUA, ...GENTE];
export const NAO = ['Pronto, fica para outra.', 'Tá bem. Estou aqui.', 'Não faz mal. Há-de aparecer alguém.'];

export class Favores {
  constructor(G) { this.G = G; this.g = G.g; this.vivos = []; this.ult = []; this.restos = []; this.act = null; this.t = 4; this.n = 0; this.ini = 40; this.W = []; this.bolas = []; this.fios = []; this.TODOS = TODOS; }

  // ---------- Sítios ----------
  escondido(x, y, z) { return !this.g.traffic.visible(x, y, z) || this.g.peds.tapada(x, z); }
  fachadas(x, z, r) { if (!this.fp) { this.fp = new Perto(40); for (const f of this.g.city.fachadas) if (f.larg > 3.4 && f.kind !== 'mausoleu') this.fp.poe(f, f.x, f.z); } return this.fp.em(x, z, r); }
  // Encostado a uma parede, com w × d metros livres à frente. Serve de cena: C.em(q, a, b) dá pontos no mundo
  parede(P, a, b, w = 1.6, d = 1.3, esc = true, voltas = 16) {
    const L = this.fachadas(P.x, P.z, b); for (let k = 0; k < voltas && L.length; k++) { const f = pick(L), folga = f.larg / 2 - w / 2 - 0.3; if (folga < 0) continue; const u = rnd(-1, 1) * min(folga, 9), x = f.x + f.nz * u, z = f.z - f.nx * u, D = hypot(x - P.x, z - P.z); if (D < a || D > b || esc && !this.escondido(x + f.nx, f.y, z + f.nz)) continue; const yaw = atan2(f.nx, f.nz); if (!this.G.cenas.cabe(x, f.y, z, yaw, w, d, 'favor')) continue; return { x, z, y: f.y, yaw, s: sin(yaw), c: cos(yaw), f }; } return null;
  }
  // No meio do passeio, virado para a rua. L e u: a volta do quarteirão e onde se está nela
  passeio(P, a, b, esc = true, voltas = 22) { const Z = this.g.peds.z, L = Z.quad.em(P.x, P.z, b); for (let k = 0; k < voltas && L.length; k++) { const l = pick(L), q = this.noPasseio(l, rnd(0, l.per)), D = q ? hypot(q.x - P.x, q.z - P.z) : 0; if (!q || D < a || D > b || esc && !this.escondido(q.x, q.y, q.z)) continue; return q; } return null; }
  // No mesmo quarteirão, entre a e b metros mais à frente (ou atrás)
  adiante(o, a, b) { for (let k = 0; k < 14; k++) { const d = rnd(a, b) * (k % 2 ? 1 : -1), q = this.noPasseio(o.L, o.u + d); if (q) { q.anda = d; return q; } } return null; }
  noPasseio(L, u) {
    const g = this.g, D = g.peds, w = L[2] - L[0], h = L[3] - L[1]; u = ((u % L.per) + L.per) % L.per; for (const c of [0, w, w + h, 2 * w + h, L.per]) if (abs(u - c) < 4) return null; const p = D.z.ponto(L, u), { x, z, dx, dz } = p, y = g.city.ground(x, z); if (y < SEA + 0.3 || D.ocupado(x, z, 1.1)) return null; for (const s of g.city.stops) if (hypot(s[0] - x, s[1] - z) < 6) return null; for (const c of this.G.cenas.vivas) if (hypot(c.x - x, c.z - z) < 5) return null; for (const l of g.n.lugares) if (!l.sala && hypot((l.pos || l).x - x, (l.pos || l).z - z) < 4) return null;
    const yaw = atan2(dz, -dx); return { L, u, x, z, y, dx, dz, yaw, s: sin(yaw), c: cos(yaw) };
  }
  em(q, a, b) { return this.G.cenas.em(q, a, b); }
  // f(dt) corre depois do favor até dar verdadeiro (o cabrito que fica a pastar, por exemplo)
  fio(f) { this.fios.push(f); }

  // ---------- Quem precisa de ajuda agora ----------
  pode(T) { const g = this.g, h = g.sky.hour, H = T.h; return (!H || (H[0] < H[1] ? h >= H[0] && h < H[1] : h >= H[0] || h < H[1])) && (T.chuva || g.sky.rain < 0.3); }
  gere() {
    const g = this.g, n = g.n, P = g.focus, M = g.missions; for (let i = this.restos.length; i--;) { const m = this.restos[i], d = hypot(m.position.x - P.x, m.position.z - P.z); if (d > 45 || !g.traffic.visible(m.position.x, m.position.y, m.position.z)) { this.apaga(m); this.restos.splice(i, 1); } }
    for (const o of [...this.vivos]) { if (o === this.act?.o) continue; const e = o.p.e, d = hypot(o.x - P.x, o.z - P.z); if (!e || e.gone || d > 170 || (!this.pode(o.T) && e !== this.G.conv.com && (d > 45 || this.escondido(o.x, o.y, o.z)))) { this.tira(o); continue; } this.cuida(o, d); }
    if (n.dentro || M.run || n.act || g.police.level || g.rede?.corrida || g.time < this.ini || this.vivos.length > 1) return; const z = tipoZona(P.x, P.z), L = []; let s = 0; for (const T of TODOS) { const w = T.z?.[z] ?? 1; if (!w || !this.pode(T) || this.ult.includes(T.id) || this.vivos.some(o => o.T === T)) continue; s += w; L.push([T, w]); } if (!L.length) { this.ult.shift(); return; } let r = Math.random() * s; for (const [T, w] of L) if ((r -= w) <= 0) { let q = null; try { q = T.onde(this, P); } catch (x) { n.erro('favor ' + T.id, x); } if (q) this.abre(T, q); break; }
  }
  // Põe na rua quem pede. quem: [aparência…]; q: o lugar
  abre(T, q) {
    const g = this.g, C = this.G.cenas, [a, b, r = 0] = (typeof T.pes === 'function' ? T.pes(q) : T.pes) || [0, 0], w = C.em(q, a, b), o = { ...q, T, n: ++this.n, m: [], t: rnd(1, 4) }, p = o.p = { x: w.x, z: w.z, yaw: q.yaw + r, senta: T.senta || 0 }; p.mira = { x: p.x + sin(p.yaw) * 6, z: p.z + cos(p.yaw) * 6 };
    const e = p.e = g.peds.spawn({ pos: V(p.x, g.city.ground(p.x, p.z), p.z), look: pick(T.look), set: { keep: true, meu: true, st: 'idle', wt: 1e9, yaw: p.yaw, fixo: true, medroso: true, semCesto: true, semChapeu: true, idade: T.idade || 'adulto', posto: { papel: 'favor' }, base: 1.3 } }); if (!e) return null; e.L = null; e.fita = p.mira; e.senta = p.senta; e.sem = 0.3; if (T.pose) e.gesto(T.pose, 1e9, T.mao || null);
    e.favor = { o, T, aviso: 'Ajudar', pede: T.pede, diz: typeof T.diz === 'function' ? T.diz(o) : T.diz, sim: T.sim, ok: T.ok, nao: T.nao || NAO }; try { T.monta?.(this, o); } catch (x) { g.n.erro('favor ' + T.id, x); } this.vivos.push(o); this.ult.push(T.id); if (this.ult.length > 5) this.ult.shift(); g.n.marca('favor:' + o.n, { x: p.x, z: p.z, letra: '?', cor: '#f3b33d', nome: T.nome, longe: 120 }); return o;
  }
  // Mais alguém no mesmo lugar (a família do retrato, a mesa do dominó): a, b e r no lugar q
  gente(o, look, a, b, r = 0, { pose, mao, senta = 0, ...set } = {}) {
    const g = this.g, w = this.em(o, a, b), yaw = o.yaw + r, p = { x: w.x, z: w.z, yaw, senta, pose, mao, mira: { x: w.x + sin(yaw) * 6, z: w.z + cos(yaw) * 6 } }, e = p.e = g.peds.spawn({ pos: V(w.x, g.city.ground(w.x, w.z), w.z), look, set: { keep: true, meu: true, fixo: true, medroso: true, st: 'idle', wt: 1e9, yaw, semCesto: true, semChapeu: true, idade: 'adulto', posto: { papel: 'favor' }, base: 1.3, ...set } });
    if (!e) return null; e.L = null; e.fita = p.mira; e.senta = senta; if (pose) e.gesto(pose, 1e9, mao || null); (o.extra ||= []).push(p); return p;
  }
  // Cada um no seu lugar, com a sua pose; quem fugiu volta quando acalma. Devolve verdadeiro se está lá
  poisa(p, pose, mao, olha) {
    const e = p.e, T = this.g.time; if (!e || e.gone || e === this.G.conv.com || e.ia || (e.st !== 'idle' && e.st !== 'walk')) return false; if (hypot(e.pos.x - p.x, e.pos.z - p.z) > 0.35) { if (T - (p.fora ||= T) > 2.5) { p.fora = 0; this.G.cenas.casa(null, p); } return false; }
    p.fora = 0; e.st = 'idle'; e.L = null; e.wt = 1e9; e.face = olha; if (!olha && e.fita !== p.mira) e.fita = p.mira; if (p.senta && !e.senta) e.senta = p.senta; if (!e.pq && pose) e.gesto(pose, 1e9, mao || null); return true;
  }
  cuida(o, d) {
    const g = this.g, e = o.p.e, T = o.T, J = g.player; for (const p of o.extra || []) this.poisa(p, p.pose, p.mao, false); if (!this.poisa(o.p, T.pose, T.mao, d < 9 && !T.senta)) return; if (d < 26 && g.time > o.t && !g.n.falando && !g.n.act && (!J.car || J.speed < 9)) { o.t = g.time + rnd(6, 10); if (!e.senta) e.gesto(POSE.acena, 1.9); g.vida.fala.diz(e, this.G.conv.linha(T.chama, e), 2.8); if (d < 18) g.n.ensina('gente:favor'); }
  }
  apaga(m) { m.removeFromParent(); m.traverse?.(q => { if (!q.userData.emprestada) q.geometry?.dispose(); }); }
  // Os outros também vão à sua vida
  dispersa(o) { for (const p of o.extra || []) { const e = p.e; if (!e || e.gone || p.fica) continue; if (this.escondido(o.x, o.y, o.z)) this.g.peds.remove(e); else this.G.cenas.solta(e); } o.extra = null; }
  // Vai-se embora sem favor nenhum
  tira(o) { const i = this.vivos.indexOf(o); if (i >= 0) this.vivos.splice(i, 1); this.g.n.marca('favor:' + o.n, null); const e = o.p.e; if (e && !e.gone) { e.favor = null; if (this.escondido(o.x, o.y, o.z)) this.g.peds.remove(e); else this.G.cenas.solta(e); } this.dispersa(o); o.T.fim?.(this, o); this.restos.push(...o.m); o.m = []; }
  // Quem trabalha com o que levava emprestado fica com ele outra vez
  entrega(k, o) { if (this.G.andantes?.recebe(k, o)) o.entregue = true; }
  // Quem precisa de ajuda por perto (para o jornal e para o faro do cão)
  lista(P, k = 4) { return this.vivos.filter(o => o !== this.act?.o && o.p.e && !o.p.e.gone).map(o => ({ titulo: o.T.nome, onde: zona(o.x, o.z)?.[0] || 'Luanda', d: hypot(o.x - P.x, o.z - P.z), x: o.p.x, z: o.p.z })).sort((a, b) => a.d - b.d).slice(0, k); }

  // ---------- Fazer ----------
  // Um objecto só deste favor, desenhado em coordenadas do lugar q (ou soltas, com q = { x, y, z, yaw })
  malha(o, f, q = o, sombra = false) { const g = this.g, a = new GB(), l = new GB(); f(a, l); const m = new THREE.Mesh(a.build(), g.M.prop); m.position.set(q.x, q.y ?? g.city.ground(q.x, q.z), q.z); m.rotation.y = q.yaw || 0; m.castShadow = sombra; m.receiveShadow = true; if (l.count) m.add(new THREE.Mesh(l.build(), g.M.bulb)); g.scene.add(m); o.m.push(m); return m; }
  // Uma fruta (ou outra coisa redonda) que cai, salta e rola até parar
  rola(p, v, cor, r = 0.052) { const g = this.g, a = new GB(); a.sphere(0, 0, 0, r, r * 0.94, r, col(cor), null, 8, 6); const m = new THREE.Mesh(a.build(), g.M.prop); m.position.set(p.x, p.y, p.z); m.castShadow = false; g.scene.add(m); this.bolas.push({ m, v: { ...v }, t: 0, r, y: g.city.ground(p.x, p.z) }); }
  bola(b, dt) { const g = this.g, p = b.m.position, v = b.v; b.t += dt; v.y -= 9.8 * dt; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; const y = (Math.floor(b.t * 8) !== b.k ? (b.k = Math.floor(b.t * 8), b.y = g.city.ground(p.x, p.z)) : b.y) + b.r; if (p.y < y) { p.y = y; if (v.y < -0.9) { g.audio.burst(0.05, 420, 160, 0.05); v.y *= -0.42; } else v.y = 0; const k = Math.exp(-0.9 * dt * 4); v.x *= k; v.z *= k; } b.m.rotation.x += v.z / b.r * dt; b.m.rotation.z -= v.x / b.r * dt; return b.t > 12; }
  async faz(f, e) {
    const { o, T } = f, g = this.g, n = g.n; if (this.act || !this.vivos.includes(o) || e.gone) return false; if (g.police.level) { this.g.vida.fala.diz(e, 'Com a polícia atrás de ti? Volta depois!', 3); return false; } const era = [e.fixo, e.mudo]; let kz = 0;
    const ok = await n.biscate('favor:' + T.id, T.nome, async M => { const A = this.ajudas(M, o, e); this.act = A; e.favor = null; e.mudo = true; n.marca('favor:' + o.n, null); try { kz = await T.faz(A, o, e); return kz; } finally { A.arruma(); this.act = null; } });
    if (this.vivos.includes(o) && ok === false && e.favor) return false; e.mudo = era[1]; if (!e.gone) { if (ok) { this.G.pes.muda(e, 0.9, 'ajudou'); if (e.st === 'idle' && !e.senta) e.gesto(POSE.acena, 2.2); } else this.G.pes.muda(e, -0.1); } if (ok) { this.G.reac.foi('favor', g.player.pos); g.stats.favores = (g.stats.favores || 0) + 1; g.save(); }
    const i = this.vivos.indexOf(o); if (i >= 0) this.vivos.splice(i, 1); T.fim?.(this, o, ok); this.restos.push(...o.m); o.m = []; this.ini = g.time + 25; n.daqui(ok ? 3 : 1, () => { if (!e.gone && e.meu && !o.entregue) this.G.cenas.solta(e); this.dispersa(o); }); return ok;
  }
  ajudas(M, o, e) {
    const { g, G } = this, n = g.n, J = g.player, D = g.peds, C = G.cenas; let guia = null, maos = []; const A = {
      F: this, M, g, G, n, J, D, C, I: g.input, o, e, B: null, R: null, limpa: [], nossos: new Set(), aPe: false, foge: false,
      // Acaba mal, aqui e agora (M.fail só interrompe quem está à espera)
      falha: async m => { const p = M.sleep(9); M.fail(m); await p; },
      // Espera até f(dt, t) dar verdadeiro, ou até max segundos
      ate: (f, m = 1e9) => { let t = 0; return M.wait(dt => { t += dt; let v = null; try { v = f ? f(dt, t) : null; } catch (x) { n.erro('favor ' + o.T.id, x); M.fail('Algo correu mal'); return 0; } return v || t >= m ? { v } : 0; }).then(r => r.v); },
      seg: s => A.ate(null, s),
      toma: () => { if (!guia) { guia = A.guia = new Guia(g); guia.liga(); } return guia; }, devolve: () => { guia?.larga(); guia = A.guia = null; }, anda: async (p, yaw, v = 2.3) => { A.toma().vai(p.x, p.z, yaw, v); await A.ate(() => guia.la, 9); },
      pessoa: (look, p, set = {}) => { const q = D.spawn({ pos: V(p.x, p.y ?? g.city.ground(p.x, p.z), p.z), look, set: { keep: true, meu: true, fixo: true, medroso: true, st: 'idle', wt: 1e9, yaw: p.yaw || 0, semCesto: true, semChapeu: true, mudo: true, idade: 'adulto', posto: { papel: 'favor' }, base: 1.3, ...set } }); if (!q) M.fail('Hoje não veio ninguém'); q.L = null; q.fita = { x: p.x + sin(q.yaw) * 6, z: p.z + cos(q.yaw) * 6 }; A.nossos.add(q); return q; },
      // Marca no chão, no mapa e no caminho; sem x tira tudo
      alvo: (x, z, nome, r = 1.5) => { if (x === undefined) { M.mark.visible = false; g.setRoute(); n.marca('favor:alvo', null); return; } M.mark.position.set(x, g.city.ground(x, z), z); M.mark.scale.set(r, 2.6, r); M.mark.visible = true; n.marca('favor:alvo', { x, z, letra: '•', cor: '#ffb52e', nome, longe: 600 }); if (hypot(J.pos.x - x, J.pos.z - z) > 55) g.setRoute(x, z, true); else g.setRoute(); },
      longe: q => hypot(J.pos.x - (q.pos || q).x, J.pos.z - (q.pos || q).z), barra: (t, op) => { A.B?.fecha(); return A.B = new Barra(t, op); }, foco: (f, d = 0.9) => G.olho.usa(f, A, d), desfoca: () => G.olho.solta(A), deLado: (q, { d = 2.3, y = 1.1, alto = 0.6, atras = 0, fov = 48, dura = 0.9 } = {}) => { const a = J.pos, l = hypot(q.x - a.x, q.z - a.z) || 1, ux = (q.x - a.x) / l, uz = (q.z - a.z) / l, k = atras ? -atras : l / 2, X = a.x + ux * k, Z = a.z + uz * k, c = g.camera.position; let s = 1, m = -1, D = d; for (const w of [1, -1]) { const h = g.phys.cast(X, a.y + 1, Z, uz * w, 0, -ux * w, d + 0.4, RAIOS.RAY_CAM), v = h ? h.timeOfImpact : d + 0.4, b = v + ((c.x - X) * uz - (c.z - Z) * ux) * w * 0.05; if (b > m) { m = b; s = w; D = max(0.8, min(d, v - 0.3)); } } const P0 = [X + uz * s * D, a.y + y, Z - ux * s * D], Q0 = atras ? [q.x, a.y + alto, q.z] : [X, a.y + alto, Z]; A.foco((P, Q) => { P.set(...P0); Q.set(...Q0); return fov; }, dura); }, malha: (f, q, s) => this.malha(o, f, q, s), some: m => { const i = o.m.indexOf(m); if (i >= 0) o.m.splice(i, 1); this.apaga(m); },
      // O que o jogador leva nas mãos e a pose por cima do andar; sem nada, larga
      leva: (k, dir, esq) => { for (const m of maos) m.removeFromParent(); maos = []; const b = J.b; for (const [nm, i] of [[dir, 10], [esq, 7]]) if (nm) { const m = objecto(g, nm); if (m) { b.bones[i].add(m); maos.push(m); } } A.kp = k || 0; let w = 0; J.aposPose = k ? (c, dt) => { w = min(1, w + dt * 4); for (const m of maos) if (m.parent === null || !c.bones.includes(m.parent)) c.bones[maos.indexOf(m) ? 7 : 10].add(m); noCorpo(c, A.kp, w, g.time, 0.3); } : null; },
      // E ao pé de alguém ou de alguma coisa: aparece com os outros avisos, mas ganha
      tecla: (txt, c = 'KeyE') => { g.hud.prompt(txt); if (!A.I.hit[c]) return false; A.I.hit[c] = 0; return true; },
      conta: (q, falas) => n.conversa(typeof q === 'string' ? q : G.pes.chama(G.pes.de(q), false), [].concat(falas).map(t => G.conv.af(t, q?.ped ? q : null)), null, { livre: true }), balao: (q, t, s) => A.diz(q, t, s), faixa: t => g.hud.objective(t, 'Favor'), brilha: (p, k) => G.jogos.brilha(p, k),
      arruma: () => { for (const f of A.limpa) try { f(); } catch (x) { n.erro('favor', x); } A.B?.fecha(); A.R?.fecha(); A.leva_(); A.desfoca(); A.devolve(); for (const q of [...A.gente]) A.larga(q); for (const q of A.nossos) if (!q.gone) { q.mudo = false; C.solta(q); } A.alvo(); },
    }; const act = actores(G, (f, m) => A.ate(f, m)), { leva, ...resto } = act; Object.assign(A, resto); A.gente = act.gente; A.passo = leva; A.leva_ = () => A.leva(0);
    M.guards.push(() => !A.foge && (e.gone || e.st === 'rag') ? 'Assim não se ajuda ninguém' : g.police.level > 0 ? 'Com a polícia atrás, o favor acabou' : hypot(g.focus.x - o.x, g.focus.z - o.z) > (o.T.raio || 260) ? 'Foste-te embora a meio' : null); return A;
  }
  // Com as mãos ocupadas não se entra em carros
  antes() { const A = this.act; if (!A?.aPe) return; const I = this.g.input; if (I.hit.KeyF) { I.hit.KeyF = 0; if (this.g.player.nearestCar?.()) this.g.hud.toast(A.aPe === true ? 'Com isto nas mãos não se conduz' : A.aPe); } }
  update(dt) { this.t -= dt; if (this.t < 0) { this.t = 1.1; this.gere(); } for (const o of this.vivos) o.T.vive?.(this, o, dt); for (let i = this.bolas.length; i--;) if (this.bola(this.bolas[i], dt)) { this.apaga(this.bolas[i].m); this.bolas.splice(i, 1); } for (const f of [...this.fios]) { let r = true; try { r = f(dt); } catch (x) { this.g.n.erro('favor', x); } if (r) this.fios.splice(this.fios.indexOf(f), 1); } }
}
export { TODOS, clamp, max };
