// Dar ordens a quem está na rua enquanto dura uma actividade ou um favor: pegar numa pessoa, levá-la por uns pontos,
// sentá-la, pô-la a falar. larga() devolve-a ao que fazia: à sua cena, ou ao passeio.
import { POSE } from './poses.js';
import * as F from './falas.js';
import { clamp } from '../util.js';
const { hypot, min } = Math;

// ate(f(dt, t), max): como se espera (num ofício ou num biscate, conforme quem chama)
export function actores(G, ate) {
  const g = G.g, n = g.n, D = g.peds, C = G.cenas, S = {
    gente: new Set(),
    pega: e => { S.gente.add(e); if (e.roda) D.sai(e); e.larga(); e.fita = null; e.face = false; e.lider = null; e.cruz = null; e.st = 'idle'; e.t = 0; e.wt = 1e9; },
    // Por uns pontos fora, depois virada para yaw. ja(): ao chegar
    vai: (e, pts, sp = 1.5, yaw, ja) => { S.pega(e); e.senta = 0; e.longe = true; let i = 0, t = 0; e.ia = (q, dt) => { t += dt; for (; i < pts.length; i++) { const p = pts[i], x = p.x - e.pos.x, z = p.z - e.pos.z, d = hypot(x, z); if (d > (i < pts.length - 1 ? 0.4 : 0.12) && t < 15) return { tx: x, tz: z, sp: min(sp, 0.45 + d * 1.6), k: 8 }; } if (e.longe) { e.longe = false; if (t >= 15) { const p = pts[pts.length - 1]; e.pos.x = p.x; e.pos.z = p.z; } ja?.(); } return { yaw: yaw ?? e.yaw, k: 8 }; }; },
    leva: async (e, pts, sp, yaw) => { S.vai(e, pts, sp, yaw); await ate(() => !e.longe || e.gone || e.st === 'rag', 16); },
    senta: (e, p, yaw, s) => { S.pega(e); e.pos.x = p.x; e.pos.z = p.z; e.longe = false; e.senta = s; e.gesto(POSE.senta, 1e9); e.ia = () => ({ yaw, k: 12 }); },
    larga: e => { S.gente.delete(e); if (e.gone) return; e.ia = null; e.longe = false; const o = e.posto; if (o && !o.saiu && e.cena?.o?.includes(o)) { e.senta = 0; C.casa(e.cena, o); } else { e.senta = 0; if (e.st === 'idle') { C.solta(e); if (!e.L) D.volta(e, true); } } },
    // O que se diz: em balão, com o género acertado
    diz: (e, t, seg) => { if (!e || e.gone) return ''; t = G.conv.af(typeof t === 'string' ? t : F.tira(t), e?.ped ? e : null); g.vida.fala.diz(e, t, seg || clamp(1.6 + t.length * 0.05, 2, 5), e === g.player ? 1.9 : undefined); return t; },
    pergunta: (e, falas, ops, seg = 14) => n.conversa(e ? G.pes.chama(G.pes.de(e), false) : G.conv.nome, [].concat(falas).map(t => G.conv.af(t, e)), ops, { livre: true, seg }),
  }; return S;
}
