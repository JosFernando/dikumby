// Gente arranjada: sessões de fotografias à beira-mar e mesas de esplanada. As cenas estão em oficios.js; aqui escolhe-se
// quem calha, onde há espaço, e está o que lá se pode fazer: posar, pegar na máquina, ou sentar-se e pagar uma rodada.
import { POSE } from './poses.js';
import * as F from './falas.js';
import { Barra } from './guia.js';
import { el } from '../nucleo.js';
import { haMalha } from '../people.js';
import { clamp, rng } from '../util.js';
const { sin, cos, hypot, atan2, abs, PI, min, max, round } = Math, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0], CAD = 0.395;

// ---------- Quem calha hoje ----------
// De dia roupa leve, ao cair da tarde vestidos de festa. A escolha fica guardada na cena até mudar a parte do dia
const ELAS = [['elega4', 'elega5', 'elega6', 'elega7', 'elega8', 'elega1'], ['elega1', 'elega2', 'elega3', 'elega6', 'elega8', 'elega7', 'elega2', 'elega3']], ELES = [['elego1', 'elego3', 'elego5', 'elego2'], ['elego1', 'elego2', 'elego3', 'elego4', 'elego5']];
export const noite = g => g.sky.hour > 17.4 || g.sky.hour < 5 ? 1 : 0;
export function elenco(c, C) {
  const k = noite(C.g); if (c.elk === k) return c.el; c.elk = k; const R = rng(c.id * 131 + 7 + k), L = [], tira = A => { const B = A.filter(l => !L.includes(l)); return R.pick(B.length ? B : A); }; for (let i = 0; i < 3; i++) L.push(tira((i === 0 || R.chance(0.56) ? ELAS : ELES)[k])); return c.el = L;
}
// Só abre quando os corpos já estão feitos: fazê-los de repente prendia o jogo
export const pode = (c, C) => haMalha(elenco(c, C));

// ---------- Sítios à beira-mar com espaço ----------
// Dos sítios s vai-se até à água e recua-se para terra. f(x, y, z, yaw): yaw aponta da água para terra, que é para onde olha quem posa
export function beira(C, R, sitios, por, agua, f) {
  const c = C.g.city; for (const s of sitios) {
    if (!s) continue; let n = 0; for (let i = 0; i < 46 && n < por; i++) {
      const x0 = s.x + R.range(-50, 50), z0 = s.z + R.range(-190, 190), a = R.range(0, 2 * PI), X = sin(a), Z = cos(a); if (agua(x0, z0)) continue; let t = 0; while (t < 200 && !agua(x0 + X * t, z0 + Z * t)) t += 2.5; if (t >= 200) continue; let u = t - 2.5; for (let j = 0; j < 6; j++) { const m = (u + t) / 2; if (agua(x0 + X * m, z0 + Z * m)) t = m; else u = m; }
      const bx = x0 + X * u, bz = z0 + Z * u; let nx = 0, nz = 0; for (let j = 0; j < 16; j++) { const b = j * PI / 8; if (agua(bx + sin(b) * 1.6, bz + cos(b) * 1.6)) { nx += sin(b); nz += cos(b); } } const l = hypot(nx, nz); if (l < 0.5) continue; nx /= l; nz /= l;
      // chão direito desde quem posa até quem fotografa: num cais é logo ali, na praia é preciso subir até à areia plana
      for (const recuo of [1.4, 3, 5, 8, 13, 18, 23, 30, 38]) { const x = bx - nx * recuo, z = bz - nz * recuo, y = c.ground(x, z); if (![0.4, 1.6, 2.8, 4].every(d => abs(c.ground(x - nx * d, z - nz * d) - y) < 0.09)) continue; if (f(x, y, z, atan2(-nx, -nz))) { n++; break; } }
    }
  }
}

// ---------- Clique ----------
export function clique(g, p, k, luz) {
  g.audio.burst(0.03, 5200, 2600, 0.07 * k, 'bandpass', 1.1); g.audio.burst(0.04, 2300, 1000, 0.06 * k, 'bandpass', 0.9, 0.06); if (!luz) return; const y = p.y + 1.72; g.fx.luz(p.x, y, p.z, 11, [2.6, 2.65, 2.9], 0.12); g.fx.spark.add({ x: p.x, y, z: p.z, vx: 0, vy: 0, vz: 0, l: 0.13, s0: 0.75, s1: 0.2, r: 5, g: 5, b: 5.6, a: 1 });
}
const eu = o => o.e && !o.e.gone && !o.saiu && o.e.st !== 'rag', visor = S => { const m = el('div', 'gente-mira'); document.querySelector('#hud').append(m); S.limpa.push(() => m.remove()); return m; };

// ---------- Posar: três fotografias, a pose é contigo ----------
const POSES = [POSE.foto, POSE.foto + 1, POSE.foto + 2, POSE.foto + 3, POSE.foto + 4, POSE.foto + 5, POSE.festeja, POSE.acena];
export function sessao(J, c, e) {
  const { g, G } = J, n = g.n, C = G.cenas, I = g.input; return J.faz('sessao', c, async (S, guia) => {
    const fot = c.o.find(o => o.foto && eu(o))?.e || e, L = c.o.filter(o => eu(o) && o.e !== fot); if (!n.paga(1000, 'Sessão de fotografias')) return; n.ensina('gente:sessao');
    // Quem posava chega-se para o lado e fica a ver; quem fotografa ocupa o seu lugar
    L.forEach((o, i) => S.vai(o.e, [C.em(c, (i % 2 ? -1 : 1) * (1.85 + (i >> 1) * 0.6), 1.5 + (i >> 1) * 0.5)], 1.4, c.yaw + (i % 2 ? 1 : -1) * PI / 2, () => o.e.gesto(pick([POSE.olha, POSE.ri, POSE.conversa]), 1e9))); S.vai(fot, [C.em(c, 0, 3.15)], 1.5, c.yaw + PI, () => fot.gesto(POSE.fotografa, 1e9, 'fotog'));
    const cam = C.em(c, 0.16, 2.75), alvo = C.em(c, 0, 0.55), asp = g.camera.aspect || 1.6, F1 = clamp(2 * Math.atan(max(1.02 / 2.2, 0.75 / 2.2 / asp)) * 180 / PI, 38, 58); S.foco((P, A) => { P.set(cam.x, c.y + 1.38, cam.z); A.set(alvo.x, c.y + 0.98, alvo.z); return F1; }, 1);
    guia.sem = 0.5; await S.anda(alvo, c.yaw, 1.8); const mira = visor(S), usadas = new Set(); let i = 0; guia.pose = POSES[0]; S.diz(fot, F.MODELO.manda, 2.6);
    for (let k = 0; k < 3; k++) {
      await S.ate((dt, t) => { const d = (I.pressed('KeyD', 'ArrowRight') ? 1 : 0) - (I.pressed('KeyA', 'ArrowLeft') ? 1 : 0); if (d) { i = (i + d + POSES.length) % POSES.length; guia.pose = POSES[i]; g.audio.ui(0); } g.hud.prompt('<b>A</b> <b>D</b> Mudar a pose · <b>E</b> Fotografar'); return t > 0.7 && I.pressed('KeyE', 'Enter', 'M0') || t > 20; }); I.hit.KeyE = I.hit.M0 = 0;
      const nova = !usadas.has(i); usadas.add(i); await S.seg(0.35); clique(g, fot.pos, 1, noite(g)); G.mom.dispara(`${G.conv.nome} · fotografia ${k + 1} de 3`, 3.2); if (k < 2) S.diz(fot, nova ? F.MODELO.boa : F.MODELO.muda, 2.2); await S.seg(1.1);
    }
    mira.remove(); const bem = usadas.size === 3; for (const o of L) if (eu(o)) o.e.gesto(POSE.aplaude, 2.6); S.diz(fot, bem ? F.MODELO.fim : F.MODELO.fimIgual, 3.4); G.pes.muda(fot, 0.5, 'foto'); guia.pose = POSE.ri; await S.seg(1.6); guia.pose = 0; await S.anda(C.em(c, -0.9, 1.9), c.yaw, 1.7); g.stats.poses = (g.stats.poses || 0) + usadas.size; J.banga(bem ? 'Três poses, três fotografias!' : 'Ficaste bem na fotografia. Banga!');
  });
}

// ---------- Pegar na máquina: carregar no instante em que a pose está feita e a imagem nítida ----------
// Com quem vive disto são cinco e paga-se à peça; entre amigos são três, e quem emprestou o telefone corre para o meio
export function fotografa(J, c, e) {
  const { g, G } = J, n = g.n, C = G.cenas, I = g.input; return J.faz('fotografa', c, async (S, guia) => {
    const o0 = c.o.find(o => o.foto && eu(o)), pro = c.v === 0 && !!o0, dono = pro ? o0.e : e, L = c.o.filter(o => eu(o) && !(pro && o === o0)), N = pro ? 5 : 3; if (!L.length) return; n.ensina('gente:fotografa');
    if (pro) S.vai(dono, [C.em(c, 1.4, 3.3)], 1.4, c.yaw + PI - 0.3); else if (o0) S.vai(o0.e, [C.em(c, -1.15, 1.6), C.em(c, -1.02, 0.62)], 2.6, c.yaw + 0.1); for (const o of L) if (o !== o0) { S.pega(o.e); o.e.yaw = o.yaw; } await S.seg(0.5); await S.anda(C.em(c, 0, 3.05), c.yaw + PI, 1.9); guia.sem = 0.3; guia.segura(pro ? 'fotog' : 'camara'); guia.pose = pro ? POSE.fotografa : POSE.filma;
    const cam = C.em(c, 0.05, 2.6), alvo = C.em(c, 0, 0.5), asp = g.camera.aspect || 1.6, F1 = clamp(2 * Math.atan(max(1.08 / 2.1, 1.35 / 2.1 / asp)) * 180 / PI, 40, 66); S.foco((P, A) => { P.set(cam.x, c.y + 1.4, cam.z); A.set(alvo.x, c.y + 0.99, alvo.z); return F1; }, 0.9); for (const o of L) o.e.fita = cam;
    const nit = el('div', 'gente-nit'), mira = visor(S), B = S.B = new Barra('Nitidez', { zona: [0.62, 0.9] }); document.querySelector('#hud').prepend(nit); S.limpa.push(() => nit.remove()); S.diz(dono, pro ? F.MODELO.ensina : F.MODELO.pede, 3.4);
    // Cada pose: mexem-se, param, e a nitidez sobe e desce; o melhor instante é logo que param, com a barra no verde
    let boas = 0, notas = 0; for (let k = 0; k < N; k++) {
      const parados = rnd(1.1, 2.2), dura = max(0.95, 2.1 - k * 0.24), vel = 2 + k * 0.42, fase = rnd(0, 6); let nota = -1, pos = false; for (const o of L) if (eu(o) && !o.e.longe) o.e.gesto(pick([POSE.ri, POSE.conversa, POSE.olha]), 1e9);
      await S.ate((dt, t) => {
        if (!pos && t > parados) { pos = true; const q = (Math.random() * 6) | 0; L.forEach((o, i) => { if (eu(o)) o.e.gesto(POSE.foto + (q + i * 2) % 6, 1e9); }); g.audio.tone(880, 1180, 0.09, 0.05, 'triangle'); } const f = 0.5 + 0.5 * sin(t * vel + fase), certo = pos && f > 0.62 && f < 0.9; mira.classList.toggle('certa', certo); if (!g.tel) nit.style.backdropFilter = `blur(${(round(clamp((abs(f - 0.76) - 0.14) * 11, 0, 5) * 2) / 2).toFixed(1)}px)`; B.poe(f, undefined, pos ? (certo ? 'Agora!' : 'Espera pela nitidez') : 'Estão a mudar de pose…'); g.hud.prompt('<b>E</b> Fotografar');
        if (t > 0.25 && I.pressed('KeyE', 'Enter', 'M0')) { I.hit.KeyE = I.hit.M0 = 0; nota = !pos ? 0 : certo ? 1 - 0.45 * min(1, (t - parados) / dura) : 0.35; return true; } return t > parados + dura;
      }); mira.classList.remove('certa');
      if (nota >= 0) { clique(g, g.player.pos, 1, noite(g)); G.mom.dispara(nota > 0.5 ? (pro ? 'Esta vai para a capa' : 'Esta é para guardar') : nota > 0.2 ? 'Um bocadinho desfocada' : 'Apanhada a meio de um espirro', 2.6)?.classList.add('dir'); notas += nota; if (nota > 0.5) boas++; const q = L.filter(eu); if (q.length) S.diz(pick(q).e, nota > 0.5 ? F.MODELO.gosta : F.MODELO.desgosta, 2); } else S.diz(dono, F.MODELO.tarde, 1.8); await S.seg(0.9);
    }
    S.B = null; B.fecha(); mira.remove(); nit.remove(); guia.segura(null); guia.pose = 0; for (const o of L) if (eu(o)) { o.e.gesto(boas * 2 > N ? POSE.aplaude : POSE.ri, 2.6); if (!pro) G.pes.muda(o.e, 0.15 + boas * 0.1, 'ajudou'); }
    if (pro) { const kz = round((200 + boas * 260 + notas * 60) / 50) * 50; S.diz(dono, boas >= 4 ? F.MODELO.mestre : boas >= 2 ? F.MODELO.serve : F.MODELO.curso, 3.6); await S.seg(1.2); await S.anda(C.em(c, -0.9, 3.4), c.yaw + PI, 1.7); n.ganha(kz, `${boas} ${boas === 1 ? 'fotografia boa' : 'fotografias boas'} em ${N}`); G.pes.muda(dono, 0.25 + boas * 0.08, 'ajudou'); g.stats.sessoes = (g.stats.sessoes || 0) + 1; G.reac.foi('biscate'); }
    else { S.diz(dono, boas > 1 ? F.MODELO.amigos : F.MODELO.curso, 3.4); await S.seg(1.4); await S.anda(C.em(c, -0.9, 3.4), c.yaw + PI, 1.7); } g.save();
  });
}

// ---------- Esplanada: a cadeira livre é sempre a que está de costas para a rua ----------
export const LUGARES = [[-0.8, 1.4, PI / 2], [0.8, 1.4, -PI / 2], [0, 0.6, 0], [0, 2.2, PI]];
export function rodada(J, c, e) {
  const { g, G } = J, n = g.n, C = G.cenas, I = g.input; return J.faz('rodada', c, async (S, guia) => {
    const L = c.o.filter(eu); if (!L.length || !n.paga(1500, 'Uma rodada na esplanada')) return; const [x, z, r] = LUGARES[3], lado = C.em(c, 0.78, 2.45), olhos = C.em(c, 0, 1.4), yaw = c.yaw + r; n.ensina('gente:rodada'); await S.anda(lado, yaw, 1.8); guia.senta = CAD; guia.pose = POSE.senta; await S.anda(C.em(c, x, z), yaw, 1.5);
    let gira = 0; S.foco((P, A, dt) => { gira += dt * 0.09; const a = c.yaw + 0.66 + sin(gira) * 0.3; P.set(olhos.x + sin(a) * 2.6, c.y + 1.66, olhos.z + cos(a) * 2.6); A.set(olhos.x, c.y + 0.93, olhos.z); return 44; }, 1); S.diz(pick(L).e, F.MODELO.senta, 2.8); await S.seg(1.6);
    // Brinde: os copos todos ao alto ao mesmo tempo
    guia.segura('taca'); guia.pose = POSE.brinde; for (const o of L) if (eu(o)) o.e.gesto(POSE.brinde, 2.6, 'taca'); await S.seg(0.75); for (let k = 0; k < 3; k++) { g.audio.tone(2350 + k * 320, 2300 + k * 300, 0.35, 0.05, 'sine', k * 0.06); g.audio.tone(4700 + k * 500, 4650, 0.18, 0.02, 'sine', k * 0.06); } S.diz(pick(L).e, F.MODELO.brinde, 2.2); await S.seg(1.7); guia.pose = POSE.bebe; await S.seg(1.6); guia.segura(null); guia.pose = POSE.senta; g.vida.come(6);
    // Duas perguntas de mesa: cada resposta agrada mais ou menos a quem perguntou
    let soma = 0; const Q = [...F.PERGUNTAS]; for (let k = 0; k < 2; k++) {
      const vivos = L.filter(eu); if (!vivos.length) break; const o = vivos[k % vivos.length], [p, R] = Q.splice((Math.random() * Q.length) | 0, 1)[0]; o.e.gesto(POSE.conversa, 1e9); const v = await S.pergunta(o.e, p, R.map(([t], j) => ({ t, v: j })), 18); if (v === null || v === undefined) { S.diz(o.e, F.MODELO.calado, 2.4); await S.seg(1.2); continue; } const [, ganho, resp] = R[v]; soma += ganho; G.pes.muda(o.e, ganho, 'mesa'); for (const q of vivos) if (q !== o) q.e.gesto(POSE.ri, 2.4); S.diz(o.e, resp, 3.4); await S.seg(2.6);
    }
    for (const o of L) if (eu(o)) { G.pes.muda(o.e, 0.25, 'rodada'); o.e.gesto(pick([POSE.conversa, POSE.ri]), 8); } await S.ate((dt, t) => { g.hud.prompt('<b>E</b> Levantar'); return t > 0.4 && I.pressed('KeyE') || t > 14; }); I.hit.KeyE = 0; const q = L.filter(eu); if (q.length) S.diz(pick(q).e, soma > 0.5 ? F.MODELO.volta : F.MODELO.adeus, 3); guia.senta = 0; guia.pose = 0; await S.anda(lado, yaw, 1.6); g.stats.rodadas = (g.stats.rodadas || 0) + 1; g.save();
  });
}
