// Uma mão de dominó a sério: vinte e oito pedras, sete para cada um, a pares, com o parceiro em frente.
import { POSE } from './poses.js';
import * as F from './falas.js';
import { el } from '../nucleo.js';
const { min, max, PI, floor, ceil } = Math, rnd = (a, b) => a + (b - a) * Math.random(), pick = a => a[(Math.random() * a.length) | 0], CAD = 0.395;
const soma = M => M.reduce((s, p) => s + p[0] + p[1], 0);
export const baralha = (r = Math.random) => { const P = []; for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) P.push([a, b]); for (let i = P.length; i > 1;) { const j = (r() * i--) | 0; [P[i], P[j]] = [P[j], P[i]]; } return [0, 1, 2, 3].map(k => P.slice(k * 7, k * 7 + 7)); };
// Jogadas possíveis: { i: pedra na mão, lado: -1 esquerda, 1 direita }
export function jogadas(M, cad) { if (!cad.length) return M.map((_, i) => ({ i, lado: 1 })); const e = cad[0][0], d = cad[cad.length - 1][1], L = []; M.forEach(([a, b], i) => { if (a === e || b === e) L.push({ i, lado: -1 }); if ((a === d || b === d) && !(e === d)) L.push({ i, lado: 1 }); else if (e === d && (a === d || b === d) && cad.length > 1) L.push({ i, lado: 1 }); }); return L; }
export function poe(M, cad, { i, lado }) { const [p] = M.splice(i, 1); if (!cad.length) { cad.push([...p]); return p; } if (lado < 0) { const e = cad[0][0]; cad.unshift(p[1] === e ? [p[0], p[1]] : [p[1], p[0]]); } else { const d = cad[cad.length - 1][1]; cad.push(p[0] === d ? [p[0], p[1]] : [p[1], p[0]]); } return p; }
// Quem joga pela máquina: larga as dobradas e as pesadas, e guarda os números de que tem mais
export function pensa(M, ops, cad) { let b = ops[0], m = -1e9; for (const o of ops) { const [x, y] = M[o.i], fica = cad.length ? (o.lado < 0 ? cad[0][0] : cad[cad.length - 1][1]) : x, novo = x === fica ? y : x, s = (x + y) * 0.5 + (x === y ? 4 : 0) + M.filter((p, i) => i !== o.i && (p[0] === novo || p[1] === novo)).length * 1.6 + Math.random() * 2.5; if (s > m) { m = s; b = o; } } return b; }

const PINTAS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
class Mesa {
  constructor() { const c = this.c = el('div', 'gente-domino'); this.t = el('p'); this.k = el('canvas'); this.k.width = 1520; this.k.height = 440; c.append(this.t, this.k); document.querySelector('#hud').append(c); this.x = this.k.getContext('2d'); }
  pedra(x, y, w, a, b, deitada, o = {}) {
    const X = this.x, l = deitada ? w * 2 : w, h = deitada ? w : w * 2; X.globalAlpha = o.a ?? 1; X.fillStyle = 'rgba(0,0,0,.45)'; X.fillRect(x + 3, y + 4, l, h); X.fillStyle = o.cor || '#f4eedd'; X.fillRect(x, y, l, h); X.fillStyle = '#5b3a1e'; deitada ? X.fillRect(x + w - 1.5, y + w * 0.14, 3, w * 0.72) : X.fillRect(x + w * 0.14, y + w - 1.5, w * 0.72, 3); X.fillStyle = '#1b1612';
    for (const [n, k] of [[a, 0], [b, 1]]) { const cx = x + (deitada ? w * (k + 0.5) : w / 2), cy = y + (deitada ? w / 2 : w * (k + 0.5)); for (const [p, q] of PINTAS[n]) { X.beginPath(); X.arc(cx + (deitada ? q : p) * w * 0.27, cy + (deitada ? p : q) * w * 0.27, w * 0.088, 0, 7); X.fill(); } } if (o.aro) { X.strokeStyle = o.aro; X.lineWidth = 6; X.strokeRect(x - 3, y - 3, l + 6, h + 6); } X.globalAlpha = 1;
  }
  desenha({ cad, mao, ops, i, texto, pontas }) {
    const X = this.x; X.clearRect(0, 0, 1520, 440); if (this.t.textContent !== texto) this.t.textContent = texto; const w = cad.length > 21 ? 36 : cad.length > 14 ? 42 : 50, larg = 1440, lados = cad.map(([a, b]) => a === b ? w : w * 2), linhas = [[]]; let s = 0; cad.forEach((p, k) => { if (s + lados[k] + 4 > larg) { linhas.push([]); s = 0; } s += lados[k] + 4; linhas[linhas.length - 1].push(k); }); const H = linhas.length * (w * 2 + 8);
    linhas.forEach((L, r) => { const T = L.reduce((q, k) => q + lados[k] + 4, -4), rev = r % 2; let x = linhas.length > 1 ? (rev ? 1520 - 40 : 40) : (1520 - T) / 2; const y = 116 - H / 2 + r * (w * 2 + 8) + w + 4; for (const k of L) { const [a, b] = cad[k], d = a === b, l = lados[k]; if (rev) x -= l; const aro = pontas && (k === 0 && pontas < 0 || k === cad.length - 1 && pontas > 0) ? '#36c5d8' : null; this.pedra(x, d ? y - w : y - w / 2, w, rev && !d ? b : a, rev && !d ? a : b, !d, { aro }); x += rev ? -4 : l + 4; } });
    const W = 70, n = mao.length, x0 = (1520 - n * (W + 22) + 22) / 2, pode = new Set(ops?.map(o => o.i)); mao.forEach(([a, b], k) => { const sel = ops && ops[i]?.i === k; this.pedra(x0 + k * (W + 22), sel ? 258 : 284, W, a, b, false, { a: !ops || pode.has(k) ? 1 : 0.45, aro: sel ? '#d9531e' : null }); });
  }
  fecha() { this.c.remove(); }
}

export function domino(J, c, e) {
  const { g, G } = J, n = g.n, C = G.cenas; return J.faz('domino', c, async (S, guia) => {
    const I = g.input, sai = c.o[3]; if (sai?.e && !sai.saiu) J.despacha(S, c, sai, [[0.75, 2.05], [2.2, 2.6]]); await S.anda(C.em(c, -0.5, 2.5), c.yaw + PI, 1.8); if (sai?.e) await S.ate(() => hypotO(sai, C.em(c, 0, 1.92)) > 0.7, 2.6); guia.senta = CAD; await S.anda(C.em(c, 0, 1.92), c.yaw + PI, 1.6); guia.pose = POSE.mesa; S.foco((P, A) => { const p = C.em(c, 0.62, 3.0), a = C.em(c, 0, 0.98); P.set(p.x, c.y + 2.05, p.z); A.set(a.x, c.y + 0.62, a.z); return 46; }, 1); n.ensina('gente:domino');
    // Roda-se para a direita de quem joga: eu, a direita, o parceiro em frente, a esquerda
    const Q = [null, c.o[1], c.o[2], c.o[0]], quem = k => Q[k]?.e, nome = k => { const p = quem(k) && G.pes.de(quem(k)); return p ? (p.idade === 'kota' ? 'kota ' : '') + p.nome : 'Vizinho'; }, mesa = new Mesa(); S.limpa.push(() => mesa.fecha()); let mais = true, jogos = 0;
    while (mais) {
      const M = baralha(), cad = []; let vez = M.findIndex(m => m.some(p => p[0] === 6 && p[1] === 6)), pas = 0, ganhou = -1, ult = '', prim = true, i = 0; const placar = () => `Parceiro: ${nome(2)} (${M[2].length}) · Contra: ${nome(1)} (${M[1].length}) e ${nome(3)} (${M[3].length})${ult ? ' · ' + ult : ''}`, pinta = (ops, pontas) => mesa.desenha({ cad, mao: M[0], ops, i, texto: placar(), pontas });
      const bate = f => { g.audio.burst(0.06, 1700, 380, 0.26 * f, 'bandpass', 0.8); g.audio.tone(230, 120, 0.06, 0.1 * f, 'triangle'); g.player.cam.shake = 0.06 * f; }; for (let k = 0; k < 7; k++) { g.audio.burst(0.03, 2400, 1400, 0.05, 'bandpass', 1.2); await S.seg(0.07); } pinta(); await S.seg(0.8);
      for (; ;) {
        let ops = jogadas(M[vez], cad); if (prim) ops = ops.filter(o => M[vez][o.i][0] === 6 && M[vez][o.i][1] === 6); if (!ops.length) { pas++; ult = vez ? `${nome(vez)} passou` : 'Não tens pedra: passas'; pinta(); g.audio.burst(0.05, 700, 260, 0.16); if (vez && quem(vez)) S.diz(quem(vez), F.JOGO.dominoPasso, 1.6); await S.seg(vez ? 1.1 : 1.6); if (pas > 3) break; vez = (vez + 1) % 4; continue; } pas = 0; let o;
        if (!vez) { i = 0; ult = 'É a tua vez'; const muda = () => pinta(ops, cad.length ? ops[i].lado : 0); muda(); o = await S.ate((dt, t) => { const d = (I.pressed('KeyD', 'ArrowRight') ? 1 : 0) - (I.pressed('KeyA', 'ArrowLeft') ? 1 : 0); if (d) { i = (i + d + ops.length) % ops.length; g.audio.ui(0); muda(); } g.hud.prompt(ops.length > 1 ? '<b>A</b> Outra · <b>D</b> Outra · <b>E</b> Jogar' : '<b>E</b> Jogar a única que serve'); if (t > 18 && !S.pressa) { S.pressa = 1; S.diz(quem(1) || quem(2), 'Joga, que já me cresce a barba!', 2.4); } return t > 0.25 && I.pressed('KeyE', 'Enter', 'M0') || t > 32 ? ops[i] : 0; }); I.hit.KeyE = I.hit.M0 = 0; S.pressa = 0; }
        else { await S.seg(rnd(0.75, 1.7)); o = pensa(M[vez], ops, cad); }
        const p = poe(M[vez], cad, o); prim = false; ult = vez ? `${nome(vez)} jogou ${p[0]}-${p[1]}` : `Jogaste ${p[0]}-${p[1]}`; bate(p[0] === p[1] ? 1.3 : 0.9); pinta(); if (vez && Math.random() < 0.3) S.diz(quem(vez), p[0] === p[1] ? F.JOGO.dominoDobra : F.JOGO.dominoJoga, 2); if (!M[vez].length) { ganhou = vez; break; } vez = (vez + 1) % 4; await S.seg(0.35);
      }
      const trancou = ganhou < 0; if (trancou) ganhou = [0, 1, 2, 3].sort((a, b) => soma(M[a]) - soma(M[b]))[0]; const bem = ganhou % 2 === 0; jogos++; bate(2); ult = trancou ? `Trancou! Menos pontos: ${ganhou ? nome(ganhou) : 'tu'}` : ganhou ? `${nome(ganhou)} bateu!` : 'Bateste!'; pinta(); if (!trancou && ganhou === 0) S.diz(g.player, 'Bati!', 1.8); for (const k of bem ? [2] : [1, 3]) quem(k)?.gesto(POSE.festeja, 0.1); S.diz(quem(bem ? 2 : 1), bem ? F.JOGO.dominoGanha : F.JOGO.dominoPerde, 3); const T = g.stats; T.domino = (T.domino || 0) + 1; if (bem) { T.dominoG = (T.dominoG || 0) + 1; g.audio.success(); n.ganha(300, 'Dominó'); if (T.dominoG === 1) G.reac.foi('domino'); } else { g.audio.fail(); if (n.tem(100)) n.paga(100, 'A gasosa da mesa'); } for (const k of [1, 2, 3]) if (quem(k)) G.pes.muda(quem(k), 0.25, 'jogou'); await S.seg(1.8);
      mais = jogos < 4 && await S.pergunta(quem(2), bem ? pick(['Boa dupla! Mais uma?', 'Assim é que se joga. Outra mão?']) : pick(['A sorte muda. Desforra?', 'Foi quase, {mana|mano}. Mais uma?']), [{ t: 'Mais uma mão', v: true }, { t: 'Fico por aqui', v: false }], 10) === true;
    }
    mesa.fecha(); guia.senta = 0; guia.pose = 0; g.save(); await S.anda(C.em(c, -0.6, 2.4), c.yaw + PI, 1.6);
  });
}
const hypotO = (o, p) => Math.hypot(o.e.pos.x - p.x, o.e.pos.z - p.z);
