// Encher o candongueiro: chamar pela rota, deixar subir quem vai para esses lados e poupar a viagem a quem não vai.
import { POSE } from './poses.js';
import * as F from './falas.js';
import { Barra } from './guia.js';
import { Vehicle } from '../vehicle.js';
import { Driver, kindColor } from '../traffic.js';
const { hypot, atan2, abs, PI, min, max, sin, cos } = Math, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0];
const ROTAS = [['Mutamba', 'São Paulo', 'Cazenga'], ['Mutamba', 'Maianga', 'Samba'], ['São Paulo', 'Sambizanga', 'Rangel'], ['Maianga', 'Alvalade', 'Benfica'], ['Kinaxixi', 'Rangel', 'Congolenses']];
const TODOS = ['Mutamba', 'São Paulo', 'Cazenga', 'Maianga', 'Samba', 'Sambizanga', 'Rangel', 'Alvalade', 'Benfica', 'Kinaxixi', 'Congolenses', 'Ilha', 'Kilamba', 'Viana', 'Talatona', 'Cacuaco'];

const NA = ['Mutamba', 'Maianga', 'Samba', 'Ilha'], EM = ['Viana', 'Talatona', 'Cacuaco'];
// «na Mutamba», «no Cazenga», «nos Congolenses», «em Viana»
export const lugar = (n, para) => { const a = EM.includes(n) ? '' : n === 'Congolenses' ? 'os' : NA.includes(n) ? 'a' : 'o'; return para ? `para ${a ? a + ' ' : ''}${n}` : a ? `n${a} ${n}` : `em ${n}`; };

export function lota(J, c, e) {
  const { g, G } = J, n = g.n, C = G.cenas, D = g.peds; return J.faz('lota', c, async (S, guia) => {
    const I = g.input, rota = pick(ROTAS), y0 = (x, z) => g.city.ground(x, z); // borda do passeio, a andar da parede para a rua
    let b = 0; while (b < 7 && y0(C.em(c, 0, b).x, C.em(c, 0, b).z) > 0.08) b += 0.15; let v = null, kz = 0; const vz = b + 1.35, P = C.em(c, 0.3, vz), a = c.yaw - PI / 2;
    // O carro chega durante um piscar de olhos; quem estava parado no lugar dele segue viagem
    g.fade(1); await S.seg(0.6); for (const q of [...g.vehicles]) if (hypot(q.pos.x - P.x, q.pos.z - P.z) < 6.5 && q.ai && q.driver === q.ai && !q.keep) q.remove(); if (g.traffic.clear(P.x, P.z, 4.2)) { v = new Vehicle(g, 'candongo', kindColor('candongo'), { x: P.x, y: y0(P.x, P.z) + 0.1, z: P.z }, a, { dirt: 0.3 }); v.keep = true; v.ctl.hand = 1; v.hazard = true; S.limpa.push(() => { if (!v.saiu) { v.keep = false; v.abandoned = true; v.hazard = false; } }); }
    const lug = C.em(c, 1.35, 1.35), porta = C.em(c, 0.1, max(1.2, b - 0.1)); S.vai(e, [C.em(c, 2.5, 1.5)], 1.7, c.yaw - 0.9, () => e.gesto(POSE.acena, 1e9)); guia.vai(lug.x, lug.z, c.yaw + PI * 0.62, 3); S.foco((A, B) => { const p = C.em(c, -1.9, -0.95), q = C.em(c, 1.05, 1.2); A.set(p.x, c.y + 1.85, p.z); B.set(q.x, c.y + 1.02, q.z); return 48; }, 0.2); await S.seg(0.5); g.fade(0); n.ensina('gente:lota');
    S.diz(e, `A rota é ${rota[0]}, ${rota[1]}, ${rota[2]}. Oito lugares!`, 4); S.B = new Barra('', { cor: '#e0a530' }); let dentro = 0, seguidos = 0, erros = 0, t0 = 55; S.limpa.push(() => g.hud.timer()); const fila = c.o.filter(o => o.oficio !== 'lotador' && o.e && !o.saiu).map(o => o.e); S.usou = new Set(fila); guia.pose = POSE.guarda; await S.seg(1.6);
    while (dentro < 8 && t0 > 0) {
      let q = fila.shift(); if (!q) { const p = C.em(c, 4.6, 0.5); q = D.spawn({ pos: { x: p.x, y: y0(p.x, p.z), z: p.z }, look: pick(['p0', 'p1', 'p2', 'p3', 'p6', 'p8', 'p9', 'p11', 'p12', 'p13', 'mama1']), set: { keep: true, meu: true, semCesto: true, mudo: true, idade: pick(['jovem', 'adulto', 'adulto', 'kota']) } }); if (!q) break; S.usou.add(q); }
      S.vai(q, [C.em(c, 2.2, 0.42), C.em(c, 0.6, 0.72), C.em(c, 0.15, 1.9)], 2.9, c.yaw + PI / 2 + 0.5); await S.ate(dt => { t0 -= dt; return !q.longe || q.gone; }, 4); if (q.gone) continue; const certo = Math.random() < 0.6, dest = certo ? pick(rota) : pick(TODOS.filter(t => !rota.includes(t))); q.gesto(POSE.conversa, 1e9); S.diz(q, F.tira(F.JOGO.lotaVou).replace('<sitio>', dest).replace('<para>', lugar(dest, true)).replace('<em>', lugar(dest)), 4.2); S.B.poe(dentro / 8, undefined, `Rota: ${rota.join(' · ')} (${dentro} de 8)`);
      const r = await S.ate((dt, t) => { t0 -= dt; g.hud.timer(t0); g.hud.prompt('<b>A</b> Sobe! · <b>D</b> Não é este'); if (t > 0.35) { if (I.pressed('KeyA')) return 'sobe'; if (I.pressed('KeyD')) return 'nao'; } return t > 5.5 ? 'tarde' : t0 <= 0 ? 'fim' : 0; }); if (r === 'fim') break; guia.pose = r === 'nao' ? POSE.aponta : POSE.acena; n.daqui(0.9, () => { if (guia.on) guia.pose = POSE.guarda; });
      if (r === 'sobe') { if (certo) { dentro++; seguidos++; if (Math.random() < 0.5 || seguidos === 4) S.diz(g.player, pick([`${dest}, ${dest}! Sobe!`, 'Encosta aí, família!', 'Mais um! Cabe sempre mais um!']), 1.7); S.vai(q, [porta], 2.4, c.yaw, () => { S.gente.delete(q); const o = q.posto; if (o) o.saiu = true; D.remove(q); g.audio.burst(0.12, 500, 160, 0.22); if (v?.body) v.body.applyImpulse({ x: 0, y: -260, z: 0 }, true); }); } else { erros++; seguidos = 0; t0 -= 4; S.diz(q, F.JOGO.lotaErro, 2.6); g.audio.ui(2); q.gesto(POSE.discute, 2); S.vai(q, [C.em(c, -3.4, 0.7)], 1.8, undefined, () => S.larga(q)); } }
      else { if (certo) { erros++; seguidos = 0; S.diz(q, r === 'tarde' ? 'Ninguém me responde? Vou a pé!' : 'Mas está escrito na rota! Aka!', 2.6); g.audio.ui(2); } else { seguidos++; if (Math.random() < 0.5) S.diz(q, F.JOGO.lotaObrigado, 2.2); } S.vai(q, [C.em(c, -3.4, 0.7)], 1.8, undefined, () => S.larga(q)); }
      S.B.poe(dentro / 8, undefined, `Rota: ${rota.join(' · ')} (${dentro} de 8)`); await S.ate(dt => { t0 -= dt; return false; }, 0.35);
    }
    g.hud.timer(); S.B.fecha(); S.B = null; await S.seg(0.9); if (dentro >= 8) { kz = 200 + max(0, 4 - erros) * 50; S.diz(e, F.JOGO.lotaCheio, 3.2); g.audio.success(); G.pes.muda(e, 0.7, 'ajudou'); g.stats.lotou = (g.stats.lotou || 0) + 1; G.reac.foi('biscate'); } else { kz = dentro * 15; S.diz(e, F.JOGO.lotaMeio, 3.2); G.pes.muda(e, 0.1); } if (kz) n.ganha(kz, 'Encher o táxi');
    if (v && !v.removed) { let bom = null, m = 14; for (const E of g.traffic.roads.perto(P.x, P.z, 30)) for (const de of [E.a, E.b]) { const L = g.traffic.roads.lane(E, de, (E.ln || 1) - 1); L.forEach((p, i) => { const d = hypot(p.x - P.x, p.z - P.z) + ((p.x - P.x) * v.fwd.x + (p.z - P.z) * v.fwd.z < 2 ? 20 : 0); if (p.dx * v.fwd.x + p.dz * v.fwd.z > 0.9 && d < m) { m = d; bom = [E, de, i]; } }); } g.audio.burst(0.3, 400, 90, 0.3); g.audio.tone?.(420, 420, 0.16, 0.1, 'square'); g.audio.tone?.(420, 420, 0.2, 0.1, 'square', 0.24); if (bom) { v.saiu = true; v.keep = false; v.hazard = false; v.ctl.hand = 0; new Driver(g.traffic, v, bom[0], bom[1], (bom[0].ln || 1) - 1, bom[2]); } }
    g.save(); await S.seg(1.6);
  });
}
