// Capítulo 2, «A Fuga»: a Lueji está na Comarca e vai-se buscá-la. Aqui está só o que é preciso para pôr quem dá as missões no sítio e no
// mapa; os passos de cada uma vão-se buscar quando quem joga chega ao pé (q.traz). Enquanto o capítulo não estiver todo feito não se oferece
// a ninguém: PRONTO passa a verdadeiro quando o capítulo se abrir a toda a gente (ensaio: window.__cap2 = 1, ou ?ensaio=cap2 na morada).
const PRONTO = false, W = typeof window === 'undefined' ? null : window, ENSAIO = /[?&]ensaio=cap2([bcd]?)(&|$)/.exec(globalThis.location?.search || ''), ANTES = ['c1m1', 'c1m2', 'c1m3', 'c1m4'];
// Cada letra da morada do ensaio começa noutra missão: ?ensaio=cap2 na primeira, cap2b na segunda, cap2c na terceira, cap2d na quarta.
// O quintal da banda de quem joga; a pessoa espera ao pé do fogareiro
const noQuintal = (x, z, w) => (c, n) => { const q = n.m.quintal.meu; return { ...q.em(x, z), yaw: q.yaw + w }; };

const visita = {
  id: 'c2m1', t: 'Hora da visita', quem: 'Mamã Joaquina', look: 'mama5', v: 0, exacto: true, at: noQuintal(-2.45, 0.42, 0.85), premio: 500, salas: ['parla'], hora: [6, 12.5], cedo: 'A visita é de tarde. Amanhã cedo fazemos a marmita.', fim: 'Falta um cabo',
  antes: ['Bom dia. Está tudo na mesa.', 'A Lueji não vai comer sopa de água. Ajuda-me.'], sim: 'Vamos a isso, mamã', nao: 'Agora não posso', traz: () => import('./m1_visita.js'),
};
// Na oficina, ao fim da tarde: de dia há clientes
const cabo = {
  id: 'c2m2', t: 'O cabo do Tio Beto', quem: 'Tio Beto', look: 'beto', v: 0, exacto: true, at: () => ({ x: 23.4, z: 167.6, yaw: -Math.PI / 2 }), premio: 600, hora: [17, 21], cedo: 'De dia há clientes. Passa cá ao fim da tarde.', fim: 'Dez em ponto', segue: 'c2m3',
  antes: ['O Dedé ligou. Disse «cabo» e desligou.', 'Não me contes nada. Diz-me só o peso.'], sim: 'É pesado, tio', nao: 'Volto já', traz: () => import('./m2_cabo.js'),
};
// Na rua de trás da Comarca, ao pé do cone. Quem vem da missão anterior nem dá por ela começar
const holofote = {
  id: 'c2m3', t: 'O holofote', quem: 'Dedé', look: 'dede', v: 0, exacto: true, at: () => ({ x: 1246.6, z: -680.4, yaw: Math.PI }), premio: 700, hora: [21.5, 24], cedo: 'De dia vê-se tudo. Às dez da noite, aqui.', fim: 'Ela está cá fora', segue: 'c2m4',
  antes: ['O gerador já tossiu. Ela está à espera.', 'O cabo está na caixa da carrinha.'], sim: 'Vamos buscá-la', nao: 'Ainda não', traz: () => import('./m3_holofote.js'),
};
// Na mesma rua, já com ela cá fora: quem vem da missão anterior continua ao volante
const sol = {
  id: 'c2m4', t: 'O nascer do sol', quem: 'Dedé', look: 'dede', v: 0, exacto: true, at: () => ({ x: 1229.5, z: -685.4, yaw: Math.PI / 2 }), premio: 900, perdoa: 1, hora: [21.5, 24], cedo: 'Só saímos daqui de noite. Às dez, no mesmo sítio.', fim: 'Capítulo 2 completo',
  antes: ['Ela já está na carrinha. E a grade também.', 'Cacuaco, praia, chata. Por esta ordem.'], sim: 'Vamos embora', nao: 'Ainda não', traz: () => import('./m4_mar.js'),
  noticia: ['Fugiu a grade da Comarca', 'A Comarca da Terra Vermelha acordou sem a grade da vala. A direcção garante que não falta mais nada. O Banco da Baía retirou a queixa contra a funcionária da caixa 3 e diz que foi erro do sistema.'],
  depois: (g, H) => g.n.m.amores?.daHistoria('lueji', H.esc.par === 'amor'),
};

// A mesa posta e a cozinha do quintal só lá estão enquanto a Mamã Joaquina lá estiver
const monta = (g, H) => { for (const q of CAP2.missoes) { if (!q.traz) continue; const e = H.gente.get(q.id), perto = H.m?.q === q || !!e && !e.gone; if (perto && !q.passos && !q.vem) q.vem = q.traz().then(M => { q.passos = M.passos; q.cenario = M.cenario; }).catch(() => { q.vem = null; }); if (q.cenario && perto !== !!q.monta) { if (perto) q.monta = q.cenario(g); else { q.monta.tira(); q.monta = null; } } } };
// Quem dá as missões muda com a banda de quem joga
const muda = (g, H) => { const b = (g.n.m.quintal?.meu?.nome || '') + (H.esc.quintal || ''); if (H.bandaC2 === b || H.m) return; H.bandaC2 = b; for (const q of CAP2.missoes) { if (!H.sitios.delete(q.id)) continue; g.n.tira('mis:' + q.id); H.largaGente(q.id); H.disp = H.disp.filter(d => d.q !== q); } };
let ens = false; const ensaia = (g, H) => {
  const q = g.n.m.quintal?.meu, p = g.player; if (ens || !q || g.state !== 'play' || g.menuOpen || g.missions.run || H.m || g.n.dentro || g.n.vista || g.dying || p.car || p.emb || p.preso || p.swim || p.sentado) return; ens = true; const i = Math.min(CAP2.missoes.length - 1, 'bcd'.indexOf(ENSAIO[1] || '-') + 1), alvo = CAP2.missoes[i]; H.sitios.delete(alvo.id); for (const x of CAP2.missoes) delete H.feitas[x.id]; for (const k of ANTES) H.feitas[k] = 1; for (let k = 0; k < i; k++) H.feitas[CAP2.missoes[k].id] = 1; H.esc.saque ||= 4700; H.esc.jura ||= 'promessa'; if (i) { H.esc.marmita ||= 'calma'; H.esc.sono ||= 1; H.esc.ronda = 1; } if (i > 1) { H.esc.beto ||= 'vale'; H.esc.agua ||= 'fuga'; H.esc.cabo = 1; } if (i > 2) { H.esc.gancho ||= 'um'; H.esc.livre = 1; }
  let a = q.em(-0.5, 2.0), y = q.y, w = q.yaw - 2.2; if (i) { const s = H.onde(alvo); a = { x: s.x - 3, z: s.z + 1.2 }; y = g.city.ground(a.x, a.z); w = Math.atan2(s.x - a.x, s.z - a.z); } p.place(a.x, y + 0.05, a.z, w); p.cam.yaw = w; p.cam.t = null; g.focus.copy(p.pos); g.sky.so([7.5, 17.6, 22][Math.min(2, i)]); g.n.avisa?.('ensaio', 'cap2');
};
export const CAP2 = { id: 'cap2', num: 2, nome: 'A Fuga', letra: 'A', guarda: true, cor: '#2f6f86', principal: true, historia: true, quando: (g, H) => PRONTO && !!H?.feitas.c1m4 || !!ENSAIO || !!W?.__cap2, passa: (g, H) => { if (!CAP2.quando(g, H)) return; if (ENSAIO) ensaia(g, H); muda(g, H); monta(g, H); }, missoes: [visita, cabo, holofote, sol] };
