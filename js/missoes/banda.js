// Vida na banda: histórias curtas de vizinhos. Podem fazer-se por qualquer ordem.
import * as THREE from 'three';
import { GB, col, shade } from '../geo.js';
import { mat, LISO } from '../pecas.js';
import { sitio } from '../city.js';
import { anuncio } from '../anuncios.js';
import { el } from '../nucleo.js';
import { caixaMoco } from './caixa.js';
import { cil } from './guiao.js';
const hyp = (a, b) => Math.sqrt(a * a + b * b);

// ---------- Cantina da Mana Zita, no Rangel: contentor pintado com balcão, prateleiras e toldo ----------
function cantina(c) {
  const p = sitio('rangel', 'saopaulo'); if (!p) return; let s = null, e = null; for (const [dx, dz] of [[26, -22], [-28, 24], [40, 40], [-46, -36], [0, 0]]) if (s = c.acha(p.x + dx, p.z + dz, 2.7, 34)) break; if (!s) { console.warn('cantina: sem lugar'); return; }
  let m = 1e9; for (const q of c.edges) for (let i = 1; i < q.pts.length; i++) { const a = q.pts[i - 1], b = q.pts[i], dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((s.x - a[0]) * dx + (s.z - a[2]) * dz) / (dx * dx + dz * dz || 1))), X = a[0] + dx * t, Z = a[2] + dz * t, D = hyp(X - s.x, Z - s.z); if (D < m) { m = D; e = [X, Z]; } }
  const yaw = Math.atan2(e[0] - s.x, e[1] - s.z), g = c.dgb(s.x, s.z), m0 = g.m, y = s.y, W = 4.2, D = 2.3, az = '#1f7a8c', sol = '#e9b44c', B = (x0, y0, z0, x1, y1, z1, k) => g.box(x0, y + y0, z0, x1, y + y1, z1, typeof k === 'string' ? col(k) : k, LISO, true), r = c.r; g.m = mat(s.x, 0, s.z, yaw);
  const P = (x, z) => [s.x + Math.cos(yaw) * x + Math.sin(yaw) * z, s.z - Math.sin(yaw) * x + Math.cos(yaw) * z]; B(-W / 2 - 0.1, -0.5, -D / 2 - 0.1, W / 2 + 0.1, 0.1, D / 2 + 0.55, '#9c9488');
  B(-W / 2, 0.1, -D / 2, W / 2, 2.45, -D / 2 + 0.07, az); for (const q of [-1, 1]) { B(q > 0 ? W / 2 - 0.07 : -W / 2, 0.1, -D / 2, q > 0 ? W / 2 : -W / 2 + 0.07, 2.45, D / 2, shade(az, 0.86)); for (let k = 0; k < 7; k++) B(q > 0 ? W / 2 : -W / 2 - 0.03, 0.15, -D / 2 + 0.16 + k * 0.32, q > 0 ? W / 2 + 0.03 : -W / 2, 2.4, -D / 2 + 0.27 + k * 0.32, shade(az, 0.72)); }
  B(-W / 2, 0.1, D / 2 - 0.08, W / 2, 1.02, D / 2, az); B(-W / 2, 0.42, D / 2, W / 2, 0.62, D / 2 + 0.012, sol); B(-W / 2, 1.02, D / 2 - 0.5, W / 2, 1.07, D / 2 + 0.22, '#8a5a34'); B(-W / 2, 2.2, D / 2 - 0.08, W / 2, 2.45, D / 2, az); for (const q of [-1, 1]) B(q * (W / 2 - 0.05) - 0.05, 1.05, D / 2 - 0.08, q * (W / 2 - 0.05) + 0.05, 2.3, D / 2, shade(az, 0.8));
  B(-W / 2 - 0.18, 2.45, -D / 2 - 0.16, W / 2 + 0.18, 2.53, D / 2 + 0.3, '#8f969b'); for (let k = 0; k < 10; k++) { const a = -W / 2 - 0.1 + k * (W + 0.2) / 10, b = a + (W + 0.2) / 10, q = col(k % 2 ? '#f3ead6' : '#c8391f'); g.quad([a, y + 2.02, D / 2 + 1.15], [b, y + 2.02, D / 2 + 1.15], [b, y + 2.4, D / 2 + 0.02], [a, y + 2.4, D / 2 + 0.02], [0, 0.94, 0.34], [[0, 0], [1, 0], [1, 1], [0, 1]], q, LISO); g.quad([b, y + 2.01, D / 2 + 1.15], [a, y + 2.01, D / 2 + 1.15], [a, y + 2.39, D / 2 + 0.02], [b, y + 2.39, D / 2 + 0.02], [0, -0.94, -0.34], [[0, 0], [1, 0], [1, 1], [0, 1]], q.map(v => v * 0.45), LISO); g.quad([a, y + 1.86, D / 2 + 1.15], [b, y + 1.86, D / 2 + 1.15], [b, y + 2.02, D / 2 + 1.15], [a, y + 2.02, D / 2 + 1.15], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], q, LISO); }
  for (const q of [-1, 1]) g.tube([[q * (W / 2 - 0.1), y + 1.98, D / 2 + 1.12], [q * (W / 2 - 0.1), y + 0.1, D / 2 + 1.12]], 0.025, 6, [0.5, 0.5, 0.52], LISO);
  // Prateleiras cheias, garrafas no balcão e a grade das gasosas cá fora
  const COR = ['#d8a530', '#c8391f', '#f0e8d6', '#2f6db0', '#3f8a3a', '#e07a2a', '#8a2a6b']; for (const v of [0.75, 1.25, 1.72]) { B(-W / 2 + 0.07, v, -D / 2 + 0.07, W / 2 - 0.07, v + 0.03, -D / 2 + 0.38, '#8a5a34'); for (let x = -W / 2 + 0.16; x < W / 2 - 0.24;) { const w = r.range(0.1, 0.24), h = r.range(0.14, 0.34), k = r.pick(COR); if (w < 0.14) { cil(g, x + w / 2, y + v + 0.03, -D / 2 + 0.22, w * 0.42, h, col(k), 8, LISO); } else B(x, v + 0.03, -D / 2 + 0.1, x + w - 0.02, v + 0.03 + h, -D / 2 + 0.32, k); x += w + r.range(0, 0.03); } }
  for (let k = 0; k < 5; k++) { const x = -W / 2 + 0.35 + k * 0.17; cil(g, x, y + 1.07, D / 2 - 0.3, 0.035, 0.17, col(k % 2 ? '#c8391f' : '#e8a13a'), 8, LISO); cil(g, x, y + 1.24, D / 2 - 0.3, 0.014, 0.08, col('#dfe6e4'), 6, LISO); } B(1.2, 1.07, D / 2 - 0.42, 1.72, 1.27, D / 2 - 0.1, '#b98a4a'); for (let k = 0; k < 5; k++) g.sphere(1.3 + k * 0.085, y + 1.29, D / 2 - 0.26 + (k % 2) * 0.07, 0.07, 0.05, 0.1, shade('#c98a43', r.range(0.85, 1.1)), LISO, 7, 5);
  for (const [x, z, k] of [[-W / 2 - 0.55, D / 2 + 0.25, '#b3261a'], [-W / 2 - 0.55, D / 2 - 0.25, '#2f6db0']]) for (let j = 0; j < 2; j++) B(x - 0.22, 0.1 + j * 0.3, z - 0.18, x + 0.22, 0.37 + j * 0.3, z + 0.18, k); B(W / 2 + 0.3, 0.1, D / 2 + 0.1, W / 2 + 1.5, 0.5, D / 2 + 0.46, '#6b4a2e');
  g.m = m0; const nx = Math.sin(yaw), nz = Math.cos(yaw), [lx, lz] = P(0, D / 2 + 0.34); c.letreiro('CANTINA DA MANA ZITA', lx, y + 2.78, lz, nx, nz, 3.7, { h: 0.42, fundo: '#e9b44c', cor: '#5b1f12' });
  const [ix, iz] = P(0, 0.4); c.neonGB.sphere(ix, y + 2.3, iz, 0.08, 0.08, 0.08, [2.4, 1.8, 0.9], null, 7, 5); const [fx, fz] = P(0, 2); c.lamps.push([fx, fz, 7, 1, 0.78, 0.46]);
  const solido = (x, z, w, d, h) => { const [X, Z] = P(x, z); c.solidR(X, Z, w, d, y - 0.5, y + h, yaw); }; solido(0, -D / 2 + 0.04, W / 2, 0.05, 2.5); for (const q of [-1, 1]) solido(q * (W / 2 - 0.03), 0, 0.05, D / 2, 2.5); solido(0, D / 2 - 0.1, W / 2, 0.24, 1.07); solido(0, 0, W / 2 + 0.18, D / 2 + 0.2, 0.1); { const [X, Z] = P(0, 0); c.solidR(X, Z, W / 2 + 0.18, D / 2 + 0.2, y + 2.45, y + 2.53, yaw); } (c.livre ||= []).push([s.x, s.z, 4.4]);
  c.cantina = { x: s.x, z: s.z, y, yaw, P, W, D };
}
// Cartaz da Moco que a Mana Zita pendura depois de arrumar os cadernos
let cartaz = null;
function penduraCartaz(g, on) { const C = g.city.cantina; if (!C) return; if (!cartaz && on) { const b = new GB(), [u0, v0, u1, v1] = anuncio('mocoB'), w = 0.62, h = 0.93; b.quad([-w, -h, 0], [w, -h, 0], [w, h, 0], [-w, h, 0], [0, 0, 1], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [1, 1, 1]); const f = new GB(); f.box(-w - 0.04, -h - 0.04, -0.05, w + 0.04, h + 0.04, -0.005, col('#0a1420'), null, true); cartaz = new THREE.Group(); cartaz.add(new THREE.Mesh(b.build(), g.M.board), new THREE.Mesh(f.build(), g.M.prop)); const [x, z] = C.P(C.W / 2 + 0.05, -0.1); cartaz.position.set(x, C.y + 1.35, z); cartaz.rotation.y = C.yaw + Math.PI / 2; g.scene.add(cartaz); } if (cartaz) cartaz.visible = !!on; }

// ---------- Caderno perdido ----------
const FOLHA = [['Kota Bento', '▒ 450', 'pão e café, três semanas'], ['Tia Mingota', '2 6▒0', 'fuba, óleo e uma vela'], ['Mestre Quim', '2 200', 'menos o arranjo da arca, ▒▒▒▒'], ['Edy', '▒▒▒▒', 'gasosas e saldo. Só se lê «sexta»']];
const CSS = `#nmenu .cadernozita{background:#f3ecd7 repeating-linear-gradient(#f3ecd7 0 37px,#b9cfe0 37px 38px);color:#1b2a52;border-radius:6px 14px 14px 6px;border-left:14px solid #274a86;width:min(620px,100%)}.cadernozita h2{color:#1b2a52;font-family:"Segoe Print","Bradley Hand","Comic Sans MS",cursive;font-size:30px;font-weight:700}.cadernozita .sub2{color:#3b4a70}.cadernozita .corpo div{display:grid;grid-template-columns:1fr auto;gap:2px 18px;padding:7px 0;font-family:"Segoe Print","Bradley Hand","Comic Sans MS",cursive;font-size:21px;line-height:1.35}.cadernozita .corpo small{grid-column:1/-1;font-size:17px;color:#3b4a70}.cadernozita .corpo b{font-weight:700}.cadernozita .corpo i{font-style:normal;filter:blur(3.4px);opacity:.75}.cadernozita .corpo::after{content:"";position:absolute;right:9%;top:24%;width:180px;height:130px;border-radius:50%;background:radial-gradient(rgba(76,110,170,.24),rgba(76,110,170,.09) 60%,transparent 72%);pointer-events:none}`;
const borra = (e, t) => { for (const k of t.split(/(▒[▒ \d]*)/)) if (k) e.append(k.startsWith('▒') ? el('i', '', k.replace(/▒/g, '8')) : k); return e; };
export function abreCaderno(n) { n.estilo('cadernozita', CSS); const h = n.painel({ titulo: 'Fiados da cantina', sub: 'A água levou parte das contas', classe: 'cadernozita', voltar: 'Fechar o caderno', constroi: c => { for (const [a, b, d] of FOLHA) { const l = el('div'); l.append(el('b', '', a), borra(el('span'), b), borra(el('small'), d)); c.append(l); } } }); return h.espera; }

const DEVEM = [
  { nome: 'Kota Bento', look: 'kotal', d: [-52, 26], falas: ['O caderno molhou-se? Que pena…', 'Devo quatrocentos e cinquenta. Só.'], op: [{ t: 'Três semanas por 450? Falta um número', v: 1 }, { t: 'Se o kota diz, fica escrito', v: 0 }], sim: 'Pronto! Mil quatrocentos e cinquenta.', nao: 'Boa gente, assim é que é.' },
  { nome: 'Tia Mingota', look: 'zunga2', d: [48, 40], falas: ['Dois mil e seiscentos: fuba, óleo e uma vela.', 'O caderno molhou-se. A minha cabeça não.'], op: [{ t: 'Bate certo. Fica apontado', v: 1 }, { t: 'O caderno diz outra coisa', v: 0 }], sim: 'Diz à Zita que pago amanhã.', nao: 'Então o caderno que mo diga na cara!' },
  { nome: 'Mestre Quim', look: 'mecan1', d: [-30, -58], falas: ['Eu, dever? Quem lhe arranjou a arca fui eu!', 'São dois mil e duzentos, menos mil da arca. Faz a conta.'], op: [{ t: 'Então ficam 1 200', v: 1 }, { t: 'Então ficam 3 200', v: 0 }, { t: 'Então não deve nada', v: 0 }], sim: 'Mil e duzentos. Certo!', nao: 'Conta outra vez: são mil e duzentos.' },
];
const PRECOS = { pao: ['Pão', 100, '#d9a05b'], gasosa: ['Gasosa', 400, '#e4572e'], fuba: ['Fuba, 1 kg', 800, '#efe3c2'], oleo: ['Óleo', 1800, '#e9b44c'], sabao: ['Sabão', 500, '#7fb7d8'], vela: ['Vela', 150, '#f6f1e4'] };
const PEDIDOS = [{ quem: 'Dona Fina', txt: 'Quatro pães e uma gasosa, faz favor.', leva: { pao: 4, gasosa: 1 } }, { quem: 'Beto Sapateiro', txt: 'Duas de fuba e um óleo.', leva: { fuba: 2, oleo: 1 } }, { quem: 'Vizinha do 12', txt: 'Sabão, duas velas e… dois pães.', leva: { sabao: 1, vela: 2, pao: 2 } }];

const caderno = {
  id: 'caderno', t: 'Caderno perdido', quem: 'Mana Zita', look: 'mama4', exacto: true, premio: m => 3000 + (m.d.certas || 0) * 500,
  at: c => { const C = c.cantina; if (!C) return { x: 866, z: -345 }; const [x, z] = C.P(0.2, 0.15); return { x, z, y: C.y + 0.1, yaw: C.yaw }; },
  antes: ['O meu caderno dos fiados caiu naquela poça.', 'Quatro pessoas devem-me, e as contas apagaram-se.', 'Pergunta-lhes quanto devem. Mas não acredites em tudo!'], sim: 'Dá cá o caderno', nao: 'Volto mais logo',
  noticia: ['No Rangel já não se fia no caderno', 'A cantina da Mana Zita já faz as contas no telemóvel.'],
  passos: [
    { nome: 'As contas da rua', async faz(m) {
      const C = m.c.cantina || m.sitio('rangel'); await m.apanha('caderno', ...(C.P ? C.P(1.4, 1.75) : [C.x + 2, C.z + 2]), { texto: 'Pegar no caderno', txt: 'Pega no caderno molhado' }); await abreCaderno(m.n); m.d.certas = 0; const feitos = new Set(), P = DEVEM.map((d, i) => { const e = m.estrada(C.x + d.d[0], C.z + d.d[1]), q = m.livre(e.passeio.x, e.passeio.z, 0.6, 14); return { d, i, e: m.pessoa(d.look, q.x, q.z, 0, { nome: d.nome }) }; });
      while (feitos.size < P.length) { // por qualquer ordem: marca-se sempre o mais perto
        const f = P.filter(p => !feitos.has(p.i)).sort((a, b) => m.dist(a.e) - m.dist(b.e))[0], linha = FOLHA[f.i]; const r = await m.falaCom(f.e, f.d.falas, f.d.op, { quem: f.d.nome, txt: `Pergunta a ${f.d.nome}. No caderno: ${linha[1].replace(/▒/g, '?')} (${linha[2].replace(/▒/g, '?')})` }); m.d.certas += r; await m.fala(f.d.nome, r ? f.d.sim : f.d.nao); feitos.add(f.i); }
    } },
    { nome: 'O Edy e a sexta-feira', prepara(m) { const C = m.c.cantina || m.sitio('rangel'), e = m.estrada(C.x + 20, C.z); m.poeJogador(e.passeio.x, e.passeio.z, 0); }, async faz(m) {
      const C = m.c.cantina || m.sitio('rangel'), s = m.estrada(C.x + 74, C.z - 30), q = m.livre(s.passeio.x, s.passeio.z, 0.6, 16), e = m.pessoa('jov5', q.x, q.z, 0, { nome: 'Edy' }); await m.perto(e, 7, 'Falta o Edy: no caderno só se lê «sexta»', { quando: () => !m.p.car }); await m.fala('Edy', 'Caderno? Qual caderno? Eu nem como pão!', 1.6);
      await m.correAtras(e, { txt: 'O Edy fugiu! Corre atrás dele (Shift)', folego: 20, vel: 5.6, perdeu: 'O Edy fugiu pelo beco', falas: [['Edy', 'Não sou eu! Sou um primo!'], ['Edy', 'Ai… devia ter comido o pão!']] });
      const r = await m.conversa(e, 'Edy', ['Está bem! Três mil. Ia pagar na sexta!'], ['Qual sexta?', 'Paga agora e ninguém fica a saber']); await m.fala('Edy', r ? 'Toma. Diz que eu estava a fazer exercício.' : 'Não disse qual sexta! Toma lá.'); m.d.certas++; m.premio(500);
    } },
    { nome: 'Chega de cadernos', prepara(m) { const C = m.c.cantina, [x, z] = C ? C.P(1, 3) : [866, -340]; m.poeJogador(x, z, C ? C.yaw + Math.PI : 0); }, async faz(m) {
      const C = m.c.cantina || { ...m.sitio('rangel'), yaw: 0, P: (a, b) => [866 + a, -345 + b] }, z = m.quem && !m.quem.gone ? m.quem : m.pessoa('mama4', ...C.P(0.2, 0.15), C.yaw, { nome: 'Mana Zita', y: C.y + 0.1 }); const certo = m.d.certas ?? 4;
      await m.falaCom(z, [certo > 3 ? 'Quatro contas certas! Que olho.' : 'Uns disseram a verdade, outros não. Já não é mau.', 'Amanhã compro outro caderno.'], ['Chega de cadernos. Dá cá o telemóvel'], { quem: 'Mana Zita', txt: 'Leva as contas à Mana Zita' });
      await m.fala('Mana Zita', 'A Moco? Mostra lá, que há gente à espera.'); const fila = ['p5', 'mama2', 'jov8'].map((k, i) => { const q = m.livre({ x: C.P(-0.9 - i * 0.95, 2.3 + i * 0.25)[0], z: C.P(-0.9 - i * 0.95, 2.3 + i * 0.25)[1] }, 0.35, 3); return m.pessoa(k, q.x, q.z, C.yaw + Math.PI, { nome: PEDIDOS[i].quem, face: false }); });
      await m.usa({ x: C.P(0.9, 1.75)[0], z: C.P(0.9, 1.75)[1] }, 'Pôr os produtos na Moco', 2, { r: 1.7, txt: 'Vai ao balcão e pega no telemóvel', barra: 'A arrumar as prateleiras no telemóvel', gesto: 'agarra' });
      let r = null; for (let k = 0; !r; k++) { if (k) await m.usa({ x: C.P(0.9, 1.75)[0], z: C.P(0.9, 1.75)[1] }, 'Voltar à caixa', 0, { r: 1.7, txt: 'A fila está à espera. Volta à caixa' }); r = await caixaMoco(m.n, { quem: 'Mana Zita', precos: PRECOS, pedidos: PEDIDOS }); m.vivo(); } m.premio(r.erros ? 300 : 800); for (const e of fila) m.junto(m.anda(e, e.pos.x + (Math.random() - 0.5) * 30, e.pos.z + 16, { v: 1.4 }));
      penduraCartaz(m.g, true); const a = C.P(6.4, 3.2), b = C.P(4.6, 2.4), o = C.P(1.2, 0); await m.cena([{ de: [a[0], C.y + 2, a[1]], ate: [b[0], C.y + 1.75, b[1]], olha: [o[0], C.y + 1.45, o[1]], seg: 6, fala: ['Mana Zita', r.seg < 45 ? 'Três clientes tão depressa? Eu ainda procurava a caneta!' : 'E sem somar de cabeça! Que maravilha.'] }]);
      await m.conversa(z, 'Mana Zita', ['Já pendurei o cartaz. Chega de cadernos!', 'A partir de hoje, o teu pão é por conta da casa.'], ['Até já, mana']);
    } },
  ],
  depois(g) { penduraCartaz(g, true); },
};

// ---------- Trabalho de casa: cinco sítios de Luanda, com história verdadeira ----------
const SITIOS = [
  { id: 'ginga', t: 'Largo do Kinaxixi', at: ['ginga'], alt: 4, facto: ['Njinga Mbande, rainha do Ndongo e da Matamba, século dezassete.', 'Numa audiência negaram-lhe cadeira. Sentou-se nas costas de alguém da comitiva e negociou.'] },
  { id: 'independencia', t: 'Largo da Independência', at: ['independencia'], alt: 5, facto: ['Aqui se proclamou a independência, à meia-noite.', 'Onze de Novembro de 1975.'] },
  { id: 'memorial', t: 'Memorial da Praia do Bispo', at: ['mausoleu'], alt: 26, facto: ['Homenageia Agostinho Neto, primeiro presidente, médico e poeta.', 'A torre tem cento e vinte metros. Vê-se de quase toda a cidade.'] },
  { id: 'fortaleza', t: 'Fortaleza de São Miguel', at: ['fortaleza'], alt: 5, facto: ['Começou a ser erguida em 1576, com a fundação da cidade.', 'Hoje é museu, com os canhões e a melhor vista.'] },
  { id: 'bungo', t: 'Estação do Bungo', at: ['bungo'], alt: 4, facto: ['Daqui parte o comboio de Luanda, desde o século dezanove.', 'A linha foi crescendo e hoje chega a Malanje.'] },
];
const PROVA = [['Em que ano foi a independência?', ['1961', '1975', '1992'], 1], ['Quantos metros tem a torre do Memorial?', ['120', '60', '300'], 0], ['O comboio do Bungo chega até…', ['Benguela', 'Cabinda', 'Malanje'], 2]];
const trabalho = {
  id: 'trabalho', t: 'Trabalho de casa', quem: 'Nelo', look: 'uni1', at: ['ginga', -26, 24], premio: m => 2000 + (m.d.nota || 0) * 900 + (m.d.luz || 0) * 200,
  antes: ['Desculpa: tens câmara no telemóvel? O meu caiu no tanque!', 'Amanhã apresento um trabalho sobre cinco sítios de Luanda.', 'Fotografa-os por mim e ouve o que diz o guia.'], sim: 'Diz-me quais são', nao: 'Hoje não vai dar',
  noticia: ['Trabalho sobre Luanda põe a sala de pé', 'Cinco fotografias, cinco histórias. O professor ficou com uma.'],
  passos: [
    { nome: 'As cinco fotografias', async faz(m) {
      const feitos = new Set(); m.d.luz = 0; await m.fala('Nelo', 'Vai pela ordem que quiseres.'); while (feitos.size < SITIOS.length) {
        const s = SITIOS.filter(q => !feitos.has(q.id)).map(q => ({ q, p: m.sitio(...q.at) })).sort((a, b) => m.dist(a.p) - m.dist(b.p))[0], y = m.chao(s.p.x, s.p.z); await m.foto({ x: s.p.x, y, z: s.p.z }, `Fotografar · ${s.q.t}`, { txt: `Fotografia ${feitos.size + 1} de ${SITIOS.length}: ${s.q.t}`, max: 110, min: 9, alt: s.q.alt }); feitos.add(s.q.id); const h = m.g.sky.hour; if ((h > 16.6 && h < 18.6) || (h > 5.6 && h < 7.2)) { m.d.luz++; m.g.hud.toast('Que luz! +200 Kz', 'bom'); } for (const f of s.q.facto) await m.fala('Guia do telemóvel', f); }
    } },
    { nome: 'As perguntas do professor', prepara(m) { const s = m.sitio('ginga'), e = m.estrada(s.x - 26, s.z + 24); m.poeJogador(e.passeio.x, e.passeio.z, 0); }, async faz(m) {
      const s = m.mod.onde(m.q), e = m.quem && !m.quem.gone ? m.quem : m.pessoa('uni1', s.x, s.z, s.yaw, { nome: 'Nelo' }); await m.falaCom(e, ['Trouxeste? Eu pergunto e tu respondes.', 'Se tu souberes, eu também fico a saber.'], ['Pergunta à vontade'], { quem: 'Nelo', txt: 'Volta ao Nelo, no Kinaxixi' }); m.d.nota = 0;
      for (const [p, L, certa] of PROVA) { const r = await m.conversa(e, 'Nelo', [p], L); if (r === certa) m.d.nota++; await m.fala('Nelo', r === certa ? ['Certo! Vou apontar.', 'Isso mesmo!', 'Certo outra vez! Devias ir à faculdade.'][m.d.nota - 1] : `Não: ${L[certa]}. Ainda bem que perguntei.`); }
      await m.conversa(e, 'Nelo', [m.d.nota === 3 ? 'Três em três! Se eu tiver vinte, dez são teus.' : 'Chega e sobra. Obrigada!'], ['Boa sorte para amanhã']);
    } },
  ],
};

export const BANDA = { id: 'banda', nome: 'Vida na banda', letra: 'B', cor: '#1f7a8c', solta: true, constroi: cantina, carrega: (g, H) => penduraCartaz(g, !!H.feitas.caderno), missoes: [caderno, trabalho] };
