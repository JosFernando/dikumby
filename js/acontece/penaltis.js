// Penáltis na rua: uma baliza, um guarda-redes e cinco chutos. A mira anda sozinha de um lado para o outro e carrega-se uma vez para escolher o
// lado e outra para escolher a altura: quem arriscar o canto marca mais, mas a baliza não é maior por isso. Conta a melhor série de cada um.
import * as THREE from 'three';
import { cifra, acaso } from '../comum.js';
import { TIPOS } from '../gente/oficios.js';
import { POSE, noCorpo } from '../gente/poses.js';
import { Guia } from '../gente/guia.js';
import { clamp, damp, fmtKz, smooth } from '../util.js';

const { hypot, sin, cos, atan2, abs, min, max, round, PI, random } = Math;
// Medidas da baliza e do sítio, nas contas da cena: z para quem chuta
export const BALIZA = 1.6, TRAVE = 2.0, LINHA = -3.3, MARCA = 3.1; const N = 5, TUDO = N * 2;
const DIZ = { golo: ['Goooolo!', 'Lá dentro! Nem viu!', 'Que chuto, wi!'], angulo: ['No ângulo! No ângulo!', 'Foi buscar a teia de aranha!', 'Isso não se defende!'], defesa: ['Que mãos!', 'O homem tem cola nas luvas!', 'Defendeu! Defendeu!'], poste: ['Ao poste! Ai, ai, ai…', 'A trave também joga!'], fora: ['Essa foi para o Mussulo!', 'A baliza é aqui, ó!', 'Quem chutou vai buscar!'] };
const alea = L => L[(random() * L.length) | 0];
// O que dá um chuto a esse sítio da baliza: golo, ângulo, poste ou fora
export const cai = (x, y) => abs(x) > BALIZA + 0.09 || y > TRAVE + 0.09 ? 'fora' : abs(x) > BALIZA - 0.09 || y > TRAVE - 0.09 ? 'poste' : abs(x) > 1.02 && y > 1.28 ? 'angulo' : 'golo';
// Chega lá o guarda-redes, se se atirar para esse lado (−1, 0 ou 1)?
export const chega = (lado, x, y) => lado ? abs(x - lado * 0.92) < 0.6 && y < 1.66 : abs(x) < 0.56 && y < 1.9;

export class Penaltis {
  constructor(M, e, o) {
    this.M = M; this.g = M.g; this.e = e; this.cedo = true; this.s = o?.s | 0; this.pago = o?.p | 0; const g = this.g, c = g.city, q = c.acha(e.x, e.z, 4.3, 70, 0.4) || c.acha(e.x, e.z, 3.6, 95, 0.25) || { x: e.x, z: e.z }, d = hypot(e.x - q.x, e.z - q.z), yaw = d > 3 ? atan2(e.x - q.x, e.z - q.z) : acaso(cifra(e.i), 9) * 6.28; this.q = q; q.y = c.ground(q.x, q.z);
    this.c = { id: 6000 + cifra(e.i) % 100000, tipo: 'penaltis', T: TIPOS.penaltis, x: q.x, y: q.y, z: q.z, yaw, s: sin(yaw), c: cos(yaw), lugar: { viva: null }, pes: [], o: null, partido: -1e9, medo: -1e9, ocupada: true }; const p = this.em(0, MARCA + 0.6);
    g.n.lugar({ id: 'bola:chuta', x: p.x, z: p.z, r: 3, tecla: 'G', texto: 'Bater cinco penáltis', quando: () => !g.n.act && !g.player.car && !!this.c.viva && g.comum.agora >= e.t0 && g.comum.agora < e.t1 - 12000, faz: () => this.serie() });
  }
  em(a, b) { const c = this.c; return { x: c.x + a * c.c + b * c.s, z: c.z - a * c.s + b * c.c }; }
  poeBola(x, y, z) { const p = this.em(x, z), b = this.b; b.position.set(p.x, this.q.y + y, p.z); }
  update() {
    const g = this.g, G = g.n.m.gente, C = G?.cenas, c = this.c, P = g.focus, T = g.comum.agora; if (!C || C.gen || g.n.dentro) return; const d = hypot(c.x - P.x, c.z - P.z); if (!c.viva && !c.saindo && d < 80 && (T > this.e.t0 || d > 40 || !g.traffic.visible(c.x, c.y + 0.8, c.z))) C.abre(c); else if (c.viva && !c.m && g.time - c.partido > 25) C.monta(c);
    if (c.viva && !this.b) { this.b = G.mult.bola(); this.poeBola(0, 0.11, MARCA); } if (this.b) this.b.visible = c.viva && d < 120;
  }
  // ---------- Cinco chutos ----------
  async serie() {
    const g = this.g, n = g.n, G = n.m.gente, I = g.input, J = g.player, c = this.c, guia = new Guia(g), R = c.o?.[0]?.e; let fim = false; if (n.act || !c.viva || !this.b) return;
    const mira = new THREE.Group(), cor = new THREE.MeshBasicMaterial({ color: '#ff7a2e', depthTest: false, transparent: true, side: THREE.DoubleSide }), aro = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.205, 30), cor), ponto = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), cor); mira.add(aro, ponto); mira.renderOrder = aro.renderOrder = ponto.renderOrder = 9; mira.rotation.y = c.yaw; mira.visible = false; const vira = (x, y) => { const p = this.em(x, LINHA + 0.1); mira.position.set(p.x, this.q.y + y, p.z); };
    const guarda = { lado: 0, t: 9, alto: 0.3 }, larga = () => { G.olho.solta(guia); guia.larga(); g.scene.remove(mira); aro.geometry.dispose(); ponto.geometry.dispose(); cor.dispose(); g.hud.race(); if (R && !R.gone) { R.aposPose = null; if (R._b) R._b.root.rotation.z = 0; } if (this.b) this.poeBola(0, 0.11, MARCA); };
    if (!n.comeca('penaltis', () => { fim = true; larga(); })) return; g.scene.add(mira); guia.liga(); const p0 = this.em(0.35, MARCA + 1.15); guia.vai(p0.x, p0.z, c.yaw + PI, 2.4);
    G.olho.usa((P, A) => { const p = this.em(1.15, MARCA + 3.9), a = this.em(0.1, LINHA + 0.4); P.set(p.x, this.q.y + 2.5, p.z); A.set(a.x, this.q.y + 0.8, a.z); return 44; }, guia, 1);
    /* o guarda-redes: balança na linha e, quando se atira, o corpo todo deita-se para esse lado com os braços esticados */
    if (R) R.aposPose = (b, dt) => { const u = guarda.t += min(0.05, dt || 0.016), k = smooth(0, 0.3, u) * (1 - smooth(1.2, 1.7, u)), l = guarda.lado, w = sin(g.time * 1.9) * 0.22 * (1 - k), x = l * k * 0.62 + w; b.root.rotation.z = -l * k * 1.18; b.root.position.x += x * c.c; b.root.position.z -= x * c.s; b.root.position.y += k * (l ? 0.12 + guarda.alto * 0.34 : guarda.alto * 0.2) * (1 - smooth(0.5, 1, u) * 0.8); if (k > 0.02) noCorpo(b, POSE.festeja, k, g.time, 0.3); };
    const espera = (f, m = 1e9) => { let t = 0; return G.cada(dt => { t += dt; if (fim || J.st === 'rag' || g.dying || !c.viva) return 'parou'; if (I.pressed('KeyF')) { I.hit.KeyF = 0; return 'saiu'; } return f?.(dt, t) || (t >= m ? 'fim' : 0); }); };
    const conta = (k, L) => g.hud.race(1, 1, 0, k / N, `Penáltis · ${L.map(r => r === 'angulo' ? '★' : r === 'golo' ? '●' : '○').join(' ') || 'cinco chutos'}`); const L = []; let pts = 0, r = await espera(() => guia.la, 4);
    if (!g.stats.penaltis) g.hud.hint('A mira anda sozinha. <b>E</b> escolhe o lado; outra vez <b>E</b>, a altura.', 7, 'A mira anda sozinha. Toca uma vez para o lado e outra para a altura.');
    for (let k = 0; k < N && r !== 'parou' && r !== 'saiu'; k++) {
      conta(k, L); this.poeBola(0, 0.11, MARCA); guia.vai(p0.x, p0.z, c.yaw + PI, 2.6); const v = 1.75 + k * 0.32; let x = 0, y = 0.85, f = random() * 6.28; mira.visible = true; cor.color.set('#ff7a2e'); I.hit.KeyE = 0;
      const toca = () => { if (!I.pressed('KeyE', 'Space')) return false; I.hit.KeyE = I.hit.Space = 0; g.audio.tone?.(700, 900, 0.06, 0.08, 'triangle'); return 'sim'; };
      r = await espera((dt, t) => { x = sin(f + t * v) * (BALIZA + 0.42); vira(x, y); g.hud.prompt('<b>E</b> Este lado · <b>F</b> Sair'); return toca(); }); if (r !== 'sim') break; f = -PI / 2;
      r = await espera((dt, t) => { y = 1.2 + sin(f + t * v * 1.12) * 1.1; vira(x, y); g.hud.prompt('<b>E</b> Chutar · <b>F</b> Sair'); return toca(); }); if (r !== 'sim') break; mira.visible = false; g.hud.prompt('');
      /* corre, chuta, e o guarda-redes escolhe um lado: acerta mais vezes à medida que a série avança */
      const b0 = this.em(0.16, MARCA + 0.42); guia.vai(b0.x, b0.z, c.yaw + PI, 4.2); r = await espera(null, 0.3); if (r !== 'fim') break; J.b.toca?.('baixo', { vel: 1.15 }); r = await espera(null, 0.2); if (r !== 'fim') break; g.audio.burst(0.07, 210, 90, 0.4);
      const bom = abs(x) < 0.5 ? 0 : Math.sign(x), lado = random() < 0.4 + k * 0.05 ? bom : alea([-1, 0, 1].filter(q => q !== bom)); let res = cai(x, y); if (R && !R.gone) { guarda.lado = lado; guarda.alto = clamp(y / TRAVE, 0, 1); guarda.t = 0; if ((res === 'golo' || res === 'angulo') && chega(lado, x, y)) res = 'defesa'; }
      const dz = LINHA - MARCA, T = 0.46; r = await espera((dt, t) => { const u = min(1, t / T); this.poeBola(x * u, 0.11 + (y - 0.11) * u + sin(u * PI) * 0.16, MARCA + dz * u); this.b.rotation.x -= dt * 16; return u >= 1 ? 'fim' : 0; }); if (r !== 'fim') break;
      L.push(res === 'angulo' ? 'angulo' : res === 'golo' ? 'golo' : '-'); const ganhou = res === 'angulo' ? 2 : res === 'golo' ? 1 : 0; pts += ganhou; conta(k + 1, L); g.hud.big({ golo: 'Golo!', angulo: 'No ângulo!', defesa: 'Defendeu!', poste: 'Ao poste!', fora: 'Para fora!' }[res]);
      if (ganhou) { G.mult.clamor(4, ganhou > 1 ? 1 : 0.7); g.audio.success?.(); } else g.audio.tone?.(res === 'poste' ? 880 : 200, res === 'poste' ? 860 : 120, res === 'poste' ? 0.4 : 0.18, 0.14, res === 'poste' ? 'triangle' : 'sine'); const P = (c.o || []).slice(1).map(o => o.e).filter(e => e && !e.gone); for (const e of P) if (e.st === 'idle') e.gesto(ganhou ? (random() < 0.5 ? POSE.festeja : POSE.aplaude) : POSE.ri, 1.7); if (P.length) g.vida.fala.diz(alea(P), alea(DIZ[res]), 1.9);
      /* a bola depois: fica na rede, volta do poste ou das mãos, ou vai-se embora */
      const s = Math.sign(x) || 1, ay = y; r = await espera((dt, t) => { if (res === 'golo' || res === 'angulo') this.poeBola(x * 0.97, max(0.11, ay - 4.9 * t * t), LINHA - min(0.62, t * 5)); else if (res === 'fora') this.poeBola(x + (x * t * 1.6), max(0.11, ay + t * 1.5 - 4.9 * t * t), LINHA - t * 11); else this.poeBola(x + s * t * 1.5, max(0.11, ay + 0.7 * t - 4.9 * t * t), LINHA + 0.1 + t * (res === 'poste' ? 3.4 : 2.1)); return 0; }, 1.75);
    }
    const acabou = L.length === N; g.stats.penaltis = (g.stats.penaltis || 0) + 1; if (!fim) n.acaba('fim'); if (!acabou) return; const golos = L.filter(q => q !== '-').length; if (golos) { g.stats.golos = (g.stats.golos || 0) + golos; if (golos > 2) G.reac.foi('golo', J.pos); }
    const kz = round(n.ganho(this.e.kz * pts / TUDO) / 50) * 50, melhor = pts > this.s; if (kz > this.pago) { n.recebe(kz - this.pago, 'Penáltis'); this.pago = kz; } if (melhor) { this.s = pts; this.M.manda(); } g.hud.toast(`${golos} ${golos === 1 ? 'golo' : 'golos'} em ${N}${melhor ? '' : ` · o teu melhor é ${this.nota(this.s)}`}`, golos > 2 ? 'bom' : undefined);
  }
  // ---------- O que se lê ----------
  get estado() { return [0, 0, this.s]; }
  get resta() { return this.e.t1; }
  sub(d) { return d > 40 ? this.M.fica(d) : this.s ? `O teu melhor: ${this.nota(this.s)}` : 'Vai para trás da bola'; }
  get txt() { return `Há uma baliza na rua e um guarda-redes com fama. Cinco chutos: cada golo vale um ponto, no ângulo vale dois. Paga até ${fmtKz(this.e.kz)}, e quem fizer mais pontos leva outros ${fmtKz(this.premio)}.`; }
  nota(s) { return `${s} ${s === 1 ? 'ponto' : 'pontos'}`; }
  get premio() { return max(500, round(this.e.kz / 100) * 50); }
  tira() { const g = this.g, C = g.n.m.gente?.cenas, c = this.c; g.n.tira('bola:chuta'); if (g.n.act?.nome === 'penaltis') g.n.acaba('tempo'); if (this.b) { this.b.removeFromParent(); this.b = null; } if (c.viva && !c.saindo) C?.parte(c); }
}
