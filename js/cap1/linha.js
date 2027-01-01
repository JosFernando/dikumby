// Capítulo 1, «O Assalto»: só o que é preciso para pôr quem dá as missões no sítio e no mapa. Os passos de cada missão estão num
// ficheiro à parte, que só se vai buscar quando quem joga chega ao pé (q.traz). Está aberto a toda a gente desde 1 de Janeiro
// de 2027: é com isto que um jogo novo começa. Os ensaios continuam a servir para saltar direito a uma parte (window.__cap1 = 1,
// ou a morada do jogo com ?ensaio=cap1, que começa logo ao fim da tarde, no quintal, ao pé de quem dá a missão; ?ensaio=cap1b começa na
// segunda, de manhã, na rua da banda; ?ensaio=cap1c na terceira, na oficina do Tio Beto; ?ensaio=cap1d na quarta, à porta do banco).
import { banda } from '../missoes/golpe.js';
const PRONTO = true, CEDO = h => h >= 4.5 && h < 12;
const W = typeof window === 'undefined' ? null : window, ENSAIO = /[?&]ensaio=cap1([bcd]?)(&|$)/.exec(globalThis.location?.search || '');
// O quintal da banda de quem joga; a pessoa espera ao pé do fogareiro
const noQuintal = (x, z, w) => (c, n) => { const q = n.m.quintal.meu; return { ...q.em(x, z), yaw: q.yaw + w }; };

// Encostado à berma da estrada mais perto de a, do lado de a: enc metros para dentro do alcatrão (negativo: já no passeio), ad metros mais à frente
export function berma(g, a, enc = 1.45, ad = 0) { const q = g.traffic.roads.nearestEdge(a.x, a.z), e = q.e, l = Math.hypot(q.dx, q.dz) || 1, s = (a.x - q.x) * -q.dz + (a.z - q.z) * q.dx < 0 ? -1 : 1, dx = q.dx / l * s, dz = q.dz / l * s, k = e.hw - enc; return { x: q.x - dz * k + dx * ad, z: q.z + dx * k + dz * ad, yaw: Math.atan2(dx, dz), e }; }
// O passeio da rua da banda de quem joga. Quem vive nas ilhas encontra-se do lado de cá da baía
const naRua = (c, n) => { const g = n.g, q = n.m.quintal.meu, a = q.em(2, 9); let b = berma(g, a, -1.3); if (Math.hypot(b.x - a.x, b.z - a.z) > 60) b = berma(g, n.sitio('corimba', 'samba'), -1.3); return { x: b.x, z: b.z, yaw: b.yaw + Math.PI / 2 }; };

const kumbu = {
  id: 'c1m1', t: 'O kumbu das vizinhas', quem: 'Mamã Joaquina', look: 'mama5', v: 0, exacto: true, at: noQuintal(-2.45, 0.42, 0.85), premio: 1500, salas: ['sede'], fim: 'Já sabes onde está',
  /* quem já tinha jogado o assalto antigo volta ao princípio, que agora se conta passo a passo */ antes: g => g.n.m.missoes.feitas.golpe ? ['Lembras-te do dinheiro da kixikila?', 'Anda comigo a esse dia, do princípio ao fim.'] : ['O dinheiro da kixikila desapareceu do banco.', 'É a poupança de três vizinhas. Preciso de ti.', CEDO(g.sky.hour) ? 'Come qualquer coisa e vamos ver isso.' : 'Hoje dormes aqui. Amanhã vamos ver isso.'], sim: 'Conta comigo, mamã', nao: 'Agora não posso',
  traz: () => import('./m1_kumbu.js'),
};
const preparos = {
  id: 'c1m2', t: 'Os preparos', quem: 'Dedé', look: 'dede', v: 0, at: naRua, premio: 800, hora: [7, 16.5], cedo: 'A esta hora o porto já fechou. Vamos de manhã.', fim: 'Está tudo pronto',
  antes: ['Bom dia! O Kota Fardo tem a nossa encomenda.', 'Depois vamos ao Tio Beto arranjar carro.'], sim: 'Vamos lá', nao: 'Agora não', traz: () => import('./m2_preparos.js'),
};

// O Dedé espera na oficina, ao pé do carro da fuga
const banco = {
  id: 'c1m3', t: 'Banco da Baía', quem: 'Dedé', look: 'dede', v: 0, exacto: true, at: () => ({ x: 26.9, z: 163.7, yaw: -Math.PI / 2 }), premio: 600, salas: ['sede'], hora: [7.5, 12.5], cedo: 'A esta hora o banco está fechado. Vem de manhã, antes do almoço.', fim: 'O saco está na mala. Falta sair daqui', segue: 'c1m4',
  antes: (g, H) => (H || g.n.m.missoes).esc.assalto === 'calada' ? ['É hoje. Hoje somos da manutenção.', 'Fardas, ferramenta e cara de sono.'] : ['É hoje. Máscaras na cara, ninguém se magoa.', 'O carro está pronto. E tu, estás?'], sim: 'É hoje', nao: 'Ainda não', traz: () => import('./m3_banco.js'),
};

// Começa sozinha quando a terceira acaba; quem a deixou a meio encontra o Dedé no passeio do banco
const marginal = {
  id: 'c1m4', perdoa: 1, t: 'Marginal acima', quem: 'Dedé', look: 'dede', v: 0, exacto: true, at: () => ({ x: -329.4, z: 167.6, yaw: 0.9 }), premio: m => m.d.paga || 700, hora: [7.5, 14.5], cedo: 'De noite param toda a gente. Vamos de manhã.', fim: 'Capítulo 1 completo', noticia: ['Caixa do banco detida', 'A funcionária da caixa 3 está na Comarca. Diz que só conta dinheiro.'],
  antes: ['O saco está na mala e a polícia vem aí.', 'Marginal acima, e só paramos no Bungo.'], sim: 'Entra no carro', nao: 'Agora não', traz: () => import('./m4_marginal.js'),
  /* enquanto o segundo capítulo não abre, o Dedé diz o que se passa e aponta para o quarto do Sô Adão */ depois: (g, H) => { if (!H.calcula().some(d => d.L.id === 'cap2')) g.n.daqui(9, () => g.n.m.telemovel?.mensagem({ de: 'Dedé', id: 'dede', cor: '#2f6f86', letra: 'D', txt: `Estou a ver como tirar a Lueji de lá. Dá-me uns dias.${g.n.m.historia?.passou('banda') ? '' : ' E tu? O Sô Adão tem um quarto livre.'}` })); },
};

// Quem dá as missões muda com a banda de quem joga
const muda = (g, H) => { const b = banda(g.n).nome + (H.esc.quintal || ''); if (H.bandaC === b || H.m) return; H.bandaC = b; for (const q of CAP1.missoes) { if (!H.sitios.delete(q.id)) continue; g.n.tira('mis:' + q.id); H.largaGente(q.id); H.disp = H.disp.filter(d => d.q !== q); } };
// A cozinha do quintal, o luando e o balde só lá estão enquanto a Mamã Joaquina lá estiver
const monta = (g, H) => { for (const q of CAP1.missoes) { if (!q.traz) continue; const e = H.gente.get(q.id), perto = H.m?.q === q || !!e && !e.gone; if (perto && !q.passos && !q.vem) q.vem = q.traz().then(M => { q.passos = M.passos; q.cenario = M.cenario; }).catch(() => { q.vem = null; }); if (q.cenario && perto !== !!q.monta) { if (perto) q.monta = q.cenario(g); else { q.monta.tira(); q.monta = null; } } } };
let ens = false; const ensaia = (g, H) => {
  const q = g.n.m.quintal?.meu, p = g.player; if (ens || !q || g.state !== 'play' || g.menuOpen || g.missions.run || H.m || g.n.dentro || g.n.vista || g.dying || p.car || p.emb || p.preso || p.swim || p.sentado) return; ens = true; const b = ENSAIO[1], tarde = b === 'c' || b === 'd', alvo = b === 'd' ? marginal : b === 'c' ? banco : b ? preparos : kumbu; H.sitios.delete(alvo.id); for (const k of ['c1m1', 'c1m2', 'c1m3', 'c1m4']) delete H.feitas[k]; if (tarde) { H.feitas.c1m2 = 1; H.esc.carro ||= 'kota'; H.esc.assalto ||= 'bruta'; } if (b === 'd') { H.feitas.c1m3 = 1; H.esc.saque ||= 4700; H.esc.kix ||= 1; } let a = q.em(-0.5, 2.0), y = q.y, w = q.yaw - 2.2; if (b) { H.feitas.c1m1 = 1; const s = H.onde(alvo); a = tarde ? { x: s.x + (b === 'c' ? -2.6 : 2.2), z: s.z + (b === 'c' ? 0 : 1.6) } : g.city.acha(s.x + Math.cos(s.yaw) * 2.6, s.z - Math.sin(s.yaw) * 2.6, 0.6, 6) || s; y = g.city.ground(a.x, a.z); w = Math.atan2(s.x - a.x, s.z - a.z); } p.place(a.x, y + 0.05, a.z, w); p.cam.yaw = w; p.cam.t = null; g.focus.copy(p.pos); g.sky.so(b ? 9 : 19.6); g.n.avisa?.('ensaio', 'cap1');
};
export const CAP1 = { id: 'cap1', nome: 'O Assalto', letra: 'A', guarda: true, cor: '#c8391f', principal: true, historia: true, quando: () => PRONTO || ENSAIO || !!W?.__cap1, passa: (g, H) => { if (!CAP1.quando()) return; if (ENSAIO) ensaia(g, H); muda(g, H); monta(g, H); }, missoes: [kumbu, preparos, banco, marginal] };
