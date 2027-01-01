// Capítulo 2, «A Fuga»: a Lueji está na Comarca e vai-se buscá-la. Aqui está só o que é preciso para pôr quem dá as missões no sítio e no
// mapa; os passos de cada uma vão-se buscar quando quem joga chega ao pé (q.traz). Enquanto o capítulo não estiver todo feito não se oferece
// a ninguém: PRONTO passa a verdadeiro quando as quatro missões estiverem prontas (ensaio: window.__cap2 = 1, ou ?ensaio=cap2 na morada).
const PRONTO = false, W = typeof window === 'undefined' ? null : window, ENSAIO = /[?&]ensaio=cap2([bcd]?)(&|$)/.exec(globalThis.location?.search || ''), ANTES = ['c1m1', 'c1m2', 'c1m3', 'c1m4'];
// O quintal da banda de quem joga; a pessoa espera ao pé do fogareiro
const noQuintal = (x, z, w) => (c, n) => { const q = n.m.quintal.meu; return { ...q.em(x, z), yaw: q.yaw + w }; };

const visita = {
  id: 'c2m1', t: 'Hora da visita', quem: 'Mamã Joaquina', look: 'mama5', v: 0, exacto: true, at: noQuintal(-2.45, 0.42, 0.85), premio: 500, salas: ['parla'], hora: [6, 12.5], cedo: 'A visita é de tarde. Amanhã cedo fazemos a marmita.', fim: 'Falta um cabo',
  antes: ['Bom dia. Está tudo na mesa.', 'A Lueji não vai comer sopa de água. Ajuda-me.'], sim: 'Vamos a isso, mamã', nao: 'Agora não posso', traz: () => import('./m1_visita.js'),
};

// A mesa posta e a cozinha do quintal só lá estão enquanto a Mamã Joaquina lá estiver
const monta = (g, H) => { for (const q of CAP2.missoes) { if (!q.traz) continue; const e = H.gente.get(q.id), perto = H.m?.q === q || !!e && !e.gone; if (perto && !q.passos && !q.vem) q.vem = q.traz().then(M => { q.passos = M.passos; q.cenario = M.cenario; }).catch(() => { q.vem = null; }); if (q.cenario && perto !== !!q.monta) { if (perto) q.monta = q.cenario(g); else { q.monta.tira(); q.monta = null; } } } };
// Quem dá as missões muda com a banda de quem joga
const muda = (g, H) => { const b = (g.n.m.quintal?.meu?.nome || '') + (H.esc.quintal || ''); if (H.bandaC2 === b || H.m) return; H.bandaC2 = b; for (const q of CAP2.missoes) { if (!H.sitios.delete(q.id)) continue; g.n.tira('mis:' + q.id); H.largaGente(q.id); H.disp = H.disp.filter(d => d.q !== q); } };
let ens = false; const ensaia = (g, H) => {
  const q = g.n.m.quintal?.meu, p = g.player; if (ens || !q || g.state !== 'play' || g.menuOpen || g.missions.run || H.m || g.n.dentro || g.n.vista || g.dying || p.car || p.emb || p.preso || p.swim || p.sentado) return; ens = true; H.sitios.delete('c2m1'); for (const x of CAP2.missoes) delete H.feitas[x.id]; for (const k of ANTES) H.feitas[k] = 1; H.esc.saque ||= 4700; H.esc.jura ||= 'promessa';
  const a = q.em(-0.5, 2.0), w = q.yaw - 2.2; p.place(a.x, q.y + 0.05, a.z, w); p.cam.yaw = w; p.cam.t = null; g.focus.copy(p.pos); g.sky.so(7.5); g.n.avisa?.('ensaio', 'cap2');
};
export const CAP2 = { id: 'cap2', num: 2, nome: 'A Fuga', letra: 'A', guarda: true, cor: '#2f6f86', principal: true, historia: true, quando: (g, H) => PRONTO && !!H?.feitas.c1m4 || !!ENSAIO || !!W?.__cap2, passa: (g, H) => { if (!CAP2.quando(g, H)) return; if (ENSAIO) ensaia(g, H); muda(g, H); monta(g, H); }, missoes: [visita] };
