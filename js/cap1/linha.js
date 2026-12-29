// Capítulo 1, «O Assalto»: só o que é preciso para pôr quem dá as missões no sítio e no mapa. Os passos de cada missão estão num
// ficheiro à parte, que só se vai buscar quando quem joga chega ao pé (q.traz). Enquanto o capítulo não estiver todo feito não se
// oferece a ninguém: PRONTO passa a verdadeiro quando as quatro missões estiverem prontas (nos ensaios: window.__cap1 = 1,
// ou a morada do jogo com ?ensaio=cap1, que começa logo ao fim da tarde, no quintal, ao pé de quem dá a missão).
import { banda } from '../missoes/golpe.js';
const PRONTO = false, CEDO = h => h >= 4.5 && h < 12;
const W = typeof window === 'undefined' ? null : window, ENSAIO = /[?&]ensaio=cap1(&|$)/.test(globalThis.location?.search || '');
// O quintal da banda de quem joga; a pessoa espera ao pé do fogareiro
const noQuintal = (x, z, w) => (c, n) => { const q = n.m.quintal.meu; return { ...q.em(x, z), yaw: q.yaw + w }; };

const kumbu = {
  id: 'c1m1', t: 'O kumbu das vizinhas', quem: 'Mamã Joaquina', look: 'mama5', v: 0, exacto: true, at: noQuintal(-2.45, 0.42, 0.85), premio: 1500, salas: ['sede'], fim: 'Já sabes onde está',
  antes: g => ['O dinheiro da kixikila desapareceu do banco.', 'É a poupança de três vizinhas. Preciso de ti.', CEDO(g.sky.hour) ? 'Come qualquer coisa e vamos ver isso.' : 'Hoje dormes aqui. Amanhã vamos ver isso.'], sim: 'Conta comigo, mamã', nao: 'Agora não posso',
  traz: () => import('./m1_kumbu.js'),
};

// Quem dá as missões muda com a banda de quem joga
const muda = (g, H) => { const b = banda(g.n).nome + (H.esc.quintal || ''); if (H.bandaC === b || H.m) return; H.bandaC = b; for (const q of CAP1.missoes) { if (!H.sitios.delete(q.id)) continue; g.n.tira('mis:' + q.id); H.largaGente(q.id); H.disp = H.disp.filter(d => d.q !== q); } };
// A cozinha do quintal, o luando e o balde só lá estão enquanto a Mamã Joaquina lá estiver
const monta = (g, H) => { for (const q of CAP1.missoes) { if (!q.traz) continue; const e = H.gente.get(q.id), perto = H.m?.q === q || !!e && !e.gone; if (perto && !q.passos && !q.vem) q.vem = q.traz().then(M => { q.passos = M.passos; q.cenario = M.cenario; }).catch(() => { q.vem = null; }); if (q.cenario && perto !== !!q.monta) { if (perto) q.monta = q.cenario(g); else { q.monta.tira(); q.monta = null; } } } };
let ens = false; const ensaia = (g, H) => {
  const q = g.n.m.quintal?.meu, p = g.player; if (ens || !q || g.state !== 'play' || g.menuOpen || g.missions.run || H.m || g.n.dentro || g.n.vista || g.dying || p.car || p.emb || p.preso || p.swim || p.sentado) return; ens = true; delete H.feitas.c1m1; H.sitios.delete('c1m1'); const a = q.em(-0.5, 2.0); p.place(a.x, q.y + 0.05, a.z, q.yaw - 2.2); p.cam.yaw = q.yaw - 2.2; p.cam.t = null; g.focus.copy(p.pos); g.sky.so(19.6); g.n.avisa?.('ensaio', 'cap1');
};
export const CAP1 = { id: 'cap1', nome: 'O Assalto', letra: 'A', guarda: true, cor: '#c8391f', principal: true, historia: true, quando: () => PRONTO || ENSAIO || !!W?.__cap1, passa: (g, H) => { if (!CAP1.quando()) return; if (ENSAIO) ensaia(g, H); muda(g, H); monta(g, H); }, missoes: [kumbu] };
