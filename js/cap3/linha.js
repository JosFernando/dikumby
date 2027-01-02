// Capítulo 3, «Formar Família»: o quarto, o primeiro kumbu, alguém especial, a casa e o casamento, a criança. Aqui está só o que é preciso para pôr
// quem dá as missões no sítio e no mapa; os passos de cada uma vão-se buscar quando quem joga chega ao pé (q.traz). Enquanto o capítulo não estiver
// todo feito não se oferece a ninguém: PRONTO passa a verdadeiro quando se abrir a toda a gente (ensaio: window.__cap3 = 1, ou ?ensaio=cap3 na morada).
const PRONTO = false, W = typeof window === 'undefined' ? null : window, ENSAIO = /[?&]ensaio=cap3([bcde]?)(&|$)/.exec(globalThis.location?.search || ''), ANTES = ['c1m1', 'c1m2', 'c1m3', 'c1m4', 'c2m1', 'c2m2', 'c2m3', 'c2m4'];
// O quintal da banda de quem joga
const noQuintal = (x, z, w) => (c, n) => { const q = n.m.quintal.meu; return { ...q.em(x, z), yaw: q.yaw + w }; };

const quarto = {
  id: 'c3m1', t: 'O quarto', quem: 'Sô Adão', look: 'kotal', v: 0, exacto: true, at: noQuintal(1.9, 0.9, 0), premio: 800, salas: ['casa:'], deixa: ['banho'], hora: [6.5, 13.5], cedo: 'Agora é tarde para mudanças. Passa cá de manhã.', fim: 'A chave é tua',
  antes: ['Trabalho, casa, sossego. Foi o que disseste à mesa, não foi?', 'Comecemos pela casa. Tenho um quarto a ganhar pó.'], sim: 'Quero ver o quarto', nao: 'Mais logo', traz: () => import('./m1_quarto.js'),
  // Quem já tem o quarto não precisa de o voltar a arranjar na história antiga
  depois: (g, H) => { H.feitas.banda ||= 1; },
};

const kumbu = {
  id: 'c3m2', t: 'O primeiro kumbu', quem: 'Sô Adão', look: 'kotal', v: 0, exacto: true, at: noQuintal(1.9, 0.9, 0), premio: m => q2?.premio?.(m) ?? 2400, salas: ['casa:'], hora: [6, 10.5], cedo: 'A carrinha sai às sete da manhã. Passa cá cedo.', fim: 'Kumbu guardado',
  antes: ['Bom dia! A cama nova deixou-te levantar?', 'Precisas de kumbu. Hoje há três maneiras de o ganhar.'], sim: 'Estou de pé. Quais são?', nao: 'Mais cinco minutos', traz: () => import('./m2_kumbu.js').then(M => (q2 = M)),
};
let q2 = null;

const alguem = {
  id: 'c3m3', t: 'Alguém especial', quem: 'Mana Ntumba', look: 'mama3', v: 0, exacto: true, at: noQuintal(-0.86, 2.3, Math.PI / 2), premio: 700, deixa: ['danca'], hora: [12.5, 16], cedo: 'A roupa só chega depois do almoço. Aparece às duas.', fim: 'Um botão no bolso',
  antes: ['Estás aí sem fazer nada? Óptimo!', 'Tenho uma camisa de samakaka para passar, e a luz foi-se.'], sim: 'Eu passo. Onde está o ferro?', nao: 'Agora não, Mana', traz: () => import('./m3_alguem.js'),
  // Quem já conheceu alguém na história antiga não tem de o voltar a fazer
  depois: (g, H) => { H.feitas.alguem ||= 1; },
};

const casamento = {
  id: 'c3m4', t: 'A casa e o casamento', quem: 'Sô Adão', look: 'kotal', v: 0, exacto: true, at: noQuintal(1.9, 0.9, 0), premio: 1200, salas: ['casa:', 'vizinho:'], deixa: ['danca', 'garagem'], hora: [6.5, 11], cedo: 'Casa vê-se de manhã, com a luz toda. Passa cá cedo.', fim: 'Casa, mesa e aliança',
  antes: ['Este jornal é de ontem. As casas que lá vêm, não.', 'Três meses a contar moedas. Já chega para mais do que um quarto.'], sim: 'Mostra lá esse jornal', nao: 'Hoje não', traz: () => import('./m4_casamento.js'),
  // Casar é assunto de gente crescida: quem disse que é menor de idade não recebe esta missão
  quando: (g, H) => !g.n.m.telemovel?.dito?.menor,
  // Só quando a missão acaba bem é que ficam casados, a viver na casa que escolheram
  depois: (g, H) => { const n = g.n, F = n.m.familia, a = F?.a, C = n.m.casas, id = H.esc.casa; if (!a) return; H.feitas.casamento ||= 1; if (!F.s.cas) { F.s.cas = 1; F.humor(14); n.m.amores.sobe(a, 10); g.stats.casamentos = (g.stats.casamentos || 0) + 1; n.avisa('casamento', a.id); } if (id && C.tem(id)) { a.fase = 5; C.c[id].niv.cama ||= 1; F.mora(id); } g.save(); },
};

// Quem dá as missões muda com a banda de quem joga
const muda = (g, H) => { const b = (g.n.m.quintal?.meu?.nome || '') + (H.esc.quintal || ''); if (H.bandaC3 === b || H.m) return; H.bandaC3 = b; for (const q of CAP3.missoes) { if (!H.sitios.delete(q.id)) continue; g.n.tira('mis:' + q.id); H.largaGente(q.id); H.disp = H.disp.filter(d => d.q !== q); } };
// Os passos vêm pelo caminho, enquanto se anda para lá
const chama = (g, H) => { for (const q of CAP3.missoes) { const e = H.gente.get(q.id); if (q.traz && e && !e.gone && !q.passos && !q.vem) q.vem = q.traz().then(M => { q.passos = M.passos; }).catch(() => { q.vem = null; }); } };
let ens = false; const ensaia = (g, H) => {
  const q = g.n.m.quintal?.meu, p = g.player; if (ens || !q || g.state !== 'play' || g.menuOpen || g.missions.run || H.m || g.n.dentro || g.n.vista || g.dying || p.car || p.emb || p.preso || p.swim || p.sentado) return; ens = true; const i = Math.min(CAP3.missoes.length - 1, 'bcde'.indexOf(ENSAIO[1] || '-') + 1); H.sitios.delete(CAP3.missoes[i].id); for (const x of CAP3.missoes) delete H.feitas[x.id]; for (const k of ANTES) H.feitas[k] = 1; for (let k = 0; k < i; k++) H.feitas[CAP3.missoes[k].id] = 1;
  const a = q.em(2.0, 2.6), w = q.yaw + Math.PI; p.place(a.x, q.y + 0.05, a.z, w); p.cam.yaw = w; p.cam.t = null; g.focus.copy(p.pos); g.sky.so([8.5, 6.8, 13.6, 8][i] ?? 8.5); g.n.avisa?.('ensaio', 'cap3');
};
export const CAP3 = { id: 'cap3', num: 3, nome: 'Formar Família', letra: 'F', guarda: true, cor: '#3d7a52', principal: true, historia: true, /* as que ainda estão em obra */ get faltam() { return 5 - this.missoes.length; }, quando: (g, H) => PRONTO && !!H?.feitas.c2m4 || !!ENSAIO || !!W?.__cap3, passa: (g, H) => { if (!CAP3.quando(g, H)) return; if (ENSAIO) ensaia(g, H); muda(g, H); chama(g, H); }, missoes: [quarto, kumbu, alguem, casamento] };
