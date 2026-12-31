// Capítulo 1, «O Assalto»: só o que é preciso para pôr quem dá as missões no sítio e no mapa. Os passos de cada missão estão num
// ficheiro à parte, que só se vai buscar quando quem joga chega ao pé (q.traz). Enquanto o capítulo não estiver todo feito não se
// oferece a ninguém: PRONTO passa a verdadeiro quando as quatro missões estiverem prontas (nos ensaios: window.__cap1 = 1,
// ou a morada do jogo com ?ensaio=cap1, que começa logo ao fim da tarde, no quintal, ao pé de quem dá a missão; ?ensaio=cap1b começa na
// segunda, de manhã, na rua da banda).
import { banda } from '../missoes/golpe.js';
const PRONTO = false, CEDO = h => h >= 4.5 && h < 12;
const W = typeof window === 'undefined' ? null : window, ENSAIO = /[?&]ensaio=cap1(b?)(&|$)/.exec(globalThis.location?.search || '');
// O quintal da banda de quem joga; a pessoa espera ao pé do fogareiro
const noQuintal = (x, z, w) => (c, n) => { const q = n.m.quintal.meu; return { ...q.em(x, z), yaw: q.yaw + w }; };

// Encostado à berma da estrada mais perto de a, do lado de a: enc metros para dentro do alcatrão (negativo: já no passeio), ad metros mais à frente
export function berma(g, a, enc = 1.45, ad = 0) { const q = g.traffic.roads.nearestEdge(a.x, a.z), e = q.e, l = Math.hypot(q.dx, q.dz) || 1, s = (a.x - q.x) * -q.dz + (a.z - q.z) * q.dx < 0 ? -1 : 1, dx = q.dx / l * s, dz = q.dz / l * s, k = e.hw - enc; return { x: q.x - dz * k + dx * ad, z: q.z + dx * k + dz * ad, yaw: Math.atan2(dx, dz), e }; }
// O passeio da rua da banda de quem joga. Quem vive nas ilhas encontra-se do lado de cá da baía
const naRua = (c, n) => { const g = n.g, q = n.m.quintal.meu, a = q.em(2, 9); let b = berma(g, a, -1.3); if (Math.hypot(b.x - a.x, b.z - a.z) > 60) b = berma(g, n.sitio('corimba', 'samba'), -1.3); return { x: b.x, z: b.z, yaw: b.yaw + Math.PI / 2 }; };

const kumbu = {
  id: 'c1m1', t: 'O kumbu das vizinhas', quem: 'Mamã Joaquina', look: 'mama5', v: 0, exacto: true, at: noQuintal(-2.45, 0.42, 0.85), premio: 1500, salas: ['sede'], fim: 'Já sabes onde está',
  antes: g => ['O dinheiro da kixikila desapareceu do banco.', 'É a poupança de três vizinhas. Preciso de ti.', CEDO(g.sky.hour) ? 'Come qualquer coisa e vamos ver isso.' : 'Hoje dormes aqui. Amanhã vamos ver isso.'], sim: 'Conta comigo, mamã', nao: 'Agora não posso',
  traz: () => import('./m1_kumbu.js'),
};
const preparos = {
  id: 'c1m2', t: 'Os preparos', quem: 'Dedé', look: 'dede', v: 0, at: naRua, premio: 800, hora: [7, 16.5], cedo: 'A esta hora o porto já fechou. Vamos de manhã.', fim: 'Está tudo pronto',
  antes: ['Bom dia! O Kota Fardo tem a nossa encomenda.', 'Depois vamos ao Tio Beto arranjar carro.'], sim: 'Vamos lá', nao: 'Agora não', traz: () => import('./m2_preparos.js'),
};

// Quem dá as missões muda com a banda de quem joga
const muda = (g, H) => { const b = banda(g.n).nome + (H.esc.quintal || ''); if (H.bandaC === b || H.m) return; H.bandaC = b; for (const q of CAP1.missoes) { if (!H.sitios.delete(q.id)) continue; g.n.tira('mis:' + q.id); H.largaGente(q.id); H.disp = H.disp.filter(d => d.q !== q); } };
// A cozinha do quintal, o luando e o balde só lá estão enquanto a Mamã Joaquina lá estiver
const monta = (g, H) => { for (const q of CAP1.missoes) { if (!q.traz) continue; const e = H.gente.get(q.id), perto = H.m?.q === q || !!e && !e.gone; if (perto && !q.passos && !q.vem) q.vem = q.traz().then(M => { q.passos = M.passos; q.cenario = M.cenario; }).catch(() => { q.vem = null; }); if (q.cenario && perto !== !!q.monta) { if (perto) q.monta = q.cenario(g); else { q.monta.tira(); q.monta = null; } } } };
let ens = false; const ensaia = (g, H) => {
  const q = g.n.m.quintal?.meu, p = g.player; if (ens || !q || g.state !== 'play' || g.menuOpen || g.missions.run || H.m || g.n.dentro || g.n.vista || g.dying || p.car || p.emb || p.preso || p.swim || p.sentado) return; ens = true; const b = !!ENSAIO[1]; H.sitios.delete(b ? 'c1m2' : 'c1m1'); delete H.feitas.c1m1; delete H.feitas.c1m2; let a = q.em(-0.5, 2.0), y = q.y, w = q.yaw - 2.2; if (b) { H.feitas.c1m1 = 1; const s = H.onde(preparos); a = g.city.acha(s.x + Math.cos(s.yaw) * 2.6, s.z - Math.sin(s.yaw) * 2.6, 0.6, 6) || s; y = g.city.ground(a.x, a.z); w = Math.atan2(s.x - a.x, s.z - a.z); } p.place(a.x, y + 0.05, a.z, w); p.cam.yaw = w; p.cam.t = null; g.focus.copy(p.pos); g.sky.so(b ? 9 : 19.6); g.n.avisa?.('ensaio', 'cap1');
};
export const CAP1 = { id: 'cap1', nome: 'O Assalto', letra: 'A', guarda: true, cor: '#c8391f', principal: true, historia: true, quando: () => PRONTO || ENSAIO || !!W?.__cap1, passa: (g, H) => { if (!CAP1.quando()) return; if (ENSAIO) ensaia(g, H); muda(g, H); monta(g, H); }, missoes: [kumbu, preparos] };
