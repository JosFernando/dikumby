// Lavar carros na rua: esfregar cinco lados, uma mão de cada vez, com um olho na espuma e outro na fiscalização.
// Se o fiscal vier e o balde estiver à vista, leva-o. Ninguém se zanga: fica apreendido e acabou-se o dia.
import * as THREE from 'three';
import { POSE } from './poses.js';
import * as F from './falas.js';
import { Barra } from './guia.js';
import { objecto } from './aderecos.js';
import { traje } from './multidao.js';
import { clamp, damp } from '../util.js';
const { hypot, abs, PI, min, max, round, atan2 } = Math, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0];
export const FISCAL = traje('p6', '#c4b48a', '#33382f');
// À volta de um carro, do lado onde está (x, z). a: ao comprido (+ para a frente), o: para fora da chapa. y: virado para a chapa
export function aLado(v, x, z) {
  const l = hypot(v.fwd.x, v.fwd.z) || 1, fx = v.fwd.x / l, fz = v.fwd.z / l, X = v.pos.x, Z = v.pos.z, s = (x - X) * fz - (z - Z) * fx > 0 ? 1 : -1, nx = fz * s, nz = -fx * s, W = v.S.W / 2; return { L: v.S.L / 2, W, yaw: atan2(-nx, -nz), frente: atan2(fx, fz), em: (a, o) => ({ x: X + fx * a + nx * (W + o), z: Z + fz * a + nz * (W + o) }), de: (x, z) => [(x - X) * fx + (z - Z) * fz, (x - X) * nx + (z - Z) * nz - W] };
}

export function lavar(J, c, e) {
  const { g, G } = J, n = g.n, C = G.cenas, v = c.v; if (!v || v.removed || v.driver) { g.vida.fala.diz(e, 'O dono já levou o carro. Vem aí outro!', 3); return false; }
  return J.faz('lavar', c, async (S, guia) => {
    const Q = aLado(v, c.x, c.z), { L, W } = Q, d0 = v.mat.userData.uDirt.value = max(0.55, v.mat.userData.uDirt.value), I = g.input, P = [[-L * 0.55, 0.42, Q.yaw], [0.05, 0.42, Q.yaw], [L * 0.6, 0.42, Q.yaw], [L + 0.46, -W, Q.frente + PI], [-L - 0.46, -W, Q.frente]], nomes = ['A porta de trás', 'As portas', 'O guarda-lamas', 'O capô', 'A bagageira']; let feito = 0, fiscal = null, visto = false, escondido = false, apreendido = false, aviso = 1 + ((Math.random() * 3) | 0), t0 = g.time, ult = '', passou = false, lugar = 0;
    const pe = (a, o) => { const p = Q.em(a, o); p.y = g.city.ground(p.x, p.z); return p; }, mostra = on => { escondido = !on; if (c.balde) c.balde.visible = on; g.audio.burst(0.14, on ? 700 : 500, 200, 0.16); }; S.limpa.push(() => { if (c.balde) c.balde.visible = !apreendido; });
    // A câmara fica ao comprido do passeio: vê-se o lado do carro e quem vem lá ao fundo
    const cam = i => i < 3 ? [L + 2.5, 2.05, 1.95, -0.5, 0.3, 0.86] : i === 3 ? [L + 3.4, 2.4, 2.05, L * 0.4, -0.2, 0.8] : [-L - 3.4, 2.4, 2.05, -L * 0.4, -0.2, 0.8], K = cam(0); S.foco((A, B, dt) => { const T = cam(lugar); for (let k = 0; k < 6; k++) K[k] = damp(K[k], T[k], 2.4, dt); const a = Q.em(K[0], K[1]), b = Q.em(K[3], K[4]); A.set(a.x, c.y + K[2], a.z); B.set(b.x, c.y + K[5], b.z); return 46; });
    { const J = g.player.pos, [a, o] = Q.de(J.x, J.z), s = a < 0 ? -1 : 1; if (o < 0.25) { if (abs(a) < L + 0.6) await S.anda(pe(s * (L + 0.85), min(o, -2 * W - 0.4)), undefined, 2.8); await S.anda(pe(s * (L + 0.85), 0.6), undefined, 2.8); } } // pela ponta do carro, nunca através dele
    S.vai(e, [pe(-L - 1.1, 1.25)], 1.7, Q.yaw - 0.4, () => e.gesto(POSE.olha, 1e9)); n.ensina('gente:lavar'); S.B = new Barra(nomes[0], { cor: '#36c5d8' });
    // O fiscal vem pelo passeio, devagar, com ar de quem já viu tudo
    const chega = () => { const a = pe(-16, 1.55), f = g.peds.spawn({ pos: { x: a.x, y: a.y, z: a.z }, look: FISCAL, set: { keep: true, meu: true, fixo: true, idade: 'adulto', mudo: true, semChapeu: true } }); if (!f) return; fiscal = f; S.diz(e, F.JOGO.fiscalAviso, 2.8); g.audio.assobio?.(0.7); S.vai(f, [pe(-L - 0.7, 1.7)], 1.8, Q.yaw, () => { f.perto = g.time; f.gesto(POSE.guarda, 1e9); }); }, volta = (f, v) => S.vai(f, [pe(-18, 1.6)], v, undefined);
    const vigia = () => {
      if (!fiscal || passou) return false; const f = fiscal, d = hypot(f.pos.x - v.pos.x, f.pos.z - v.pos.z), mexe = guia.pose === POSE.lava && g.time - S.esf < 0.5; if (!visto && d < 5.6 && (!escondido || mexe && d < 4)) { visto = true; f.gesto(POSE.aponta, 4); } if (!f.perto) return false;
      if (visto) { S.diz(f, F.JOGO.fiscalLeva, 3.6); apreendido = true; mostra(false); volta(f, 1.6); f.gesto(0, 1e9, 'balde'); passou = true; return true; } passou = true; S.diz(f, F.JOGO.fiscalPassa, 3); g.n.daqui(2.4, () => { if (S.vivo()) S.diz(e, F.JOGO.fiscalFoi, 2.8); }); g.n.daqui(1.6, () => { if (S.vivo()) volta(f, 1.5); }); return false;
    };
    S.limpa.push(() => { const f = fiscal; if (!f || f.gone) return; S.gente.delete(f); f.ia = null; f.longe = false; C.solta(f); g.peds.volta(f, true); });
    for (let i = 0; i < P.length && !apreendido; i++) {
      const [a, b, r] = P[i]; lugar = i; if (i === 3) await S.anda(pe(L + 0.55, 0.5), undefined, 2.6); if (i === 4) { await S.anda(pe(L + 0.55, 0.55), undefined, 2.8); await S.anda(pe(-L - 0.55, 0.55), undefined, 2.8); } await S.anda(pe(a, b), r, 2.4); guia.pose = POSE.lava; guia.segura('pano'); if (i === aviso) chega(); let q = 0;
      await S.ate(dt => {
        if (vigia()) return true; if (fiscal && !passou || escondido) { g.hud.prompt(escondido ? passou ? '<b>S</b> Tirar o balde' : 'Quieto… deixa-o passar' : '<b>S</b> Esconder o balde'); if (I.pressed('KeyS')) { if (!escondido) { mostra(false); guia.pose = POSE.olha; guia.segura(null); } else if (passou) { mostra(true); guia.pose = POSE.lava; guia.segura('pano'); } } if (escondido) return false; } else g.hud.prompt('<b>A</b> Esfregar · <b>D</b> Esfregar');
        for (const k of ['A', 'D']) if (I.pressed('Key' + k)) { q += k === ult ? 0.035 : 0.105; ult = k; S.esf = g.time; J.espuma({ x: g.player.pos.x, z: g.player.pos.z }, v); if (fiscal && !passou && guia.pose !== POSE.lava) { guia.pose = POSE.lava; guia.segura('pano'); } } q = max(0, q - dt * 0.02); S.B.poe(min(1, q), undefined, nomes[i]); v.mat.userData.uDirt.value = d0 * (1 - (i + min(1, q)) / P.length); return q >= 1;
      }, 60); if (!apreendido) { feito++; const p = pe(a, b); J.brilha({ x: p.x, y: c.y + 0.9, z: p.z }, 6, 0.35); } guia.pose = 0; guia.segura(null);
    }
    S.B.fecha(); S.B = null; const t = g.time - t0; if (apreendido) { await S.seg(1.4); S.diz(e, F.JOGO.baldeFoi, 3.4); if (feito) n.ganha(feito * 100, 'O que já estava lavado'); G.pes.muda(e, -0.2); c.apreendido = g.time; await S.seg(1.6); return false; }
    v.mat.userData.uDirt.value = 0; const kz = 600 + round(clamp((58 - t) / 30, 0, 1) * 8) * 50; J.brilha({ x: v.pos.x, y: v.pos.y + 1.1, z: v.pos.z }, 16, 1.1); g.audio.success(); n.ganha(kz, 'Carro lavado'); g.stats.lavou = (g.stats.lavou || 0) + 1; G.pes.muda(e, 0.6, 'ajudou'); S.diz(e, F.JOGO.lavouBem, 3.4); G.reac.foi('biscate'); g.save(); await S.anda(pe(-L - 0.4, 0.9), undefined, 2.4); await S.seg(0.8);
  });
}
// O balde da cena é uma malha à parte, para poder ser escondido ou apreendido
export function poeBalde(c, C) { const m = c.balde = objecto(C.g, 'balde'), p = C.em(c, -c.T.balde[0], c.T.balde[1]); m.rotation.set(0, 0, 0); m.position.set(p.x, c.y + 0.43, p.z); m.castShadow = true; C.g.scene.add(m); return m; }
export function tiraBalde(c) { c.balde?.removeFromParent(); c.balde = null; }
