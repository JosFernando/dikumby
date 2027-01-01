// O trabalho da obra feito pelas próprias mãos, sozinho ou com a malta: marcar, cavar, encher, levantar parede, cobrir, pôr portas, ligar a luz, pintar.
// Cada etapa parte do ponto onde a obra vai (S.p) e a casa cresce à medida que se trabalha. Quem guarda as contas é js/mod/lote.js.
import { ritmo } from '../missoes/ritmo.js';
import { cil } from '../missoes/guiao.js';
import { gesto } from '../gente/gestos.js';
import { trabalha } from '../gente/ferramentas.js';
import { POSE } from '../gente/poses.js';
import { DOIS_BLOCOS, diz, pick } from '../trilhos/comum.js';
import { col, shade } from '../geo.js';
import { fmtKz } from '../util.js';
import { ANDAIME, BETONEIRA, CASA, CORES_CASA, FASES, PILHA, PORTA_X } from './obra_fases.js';
const { PI, min, max, round, floor } = Math, { x0, x1, z0, z1, base } = CASA, FRENTE = z1 + 0.66;
export const MESTRE = 'Mestre Tonecas', LUZ = { contrato: 2000, puxada: 500 };

// ---------- O que se leva nas mãos ----------
export const BALDE = g => { g.lathe(0, 0, [[0.001, 0], [0.12, 0], [0.16, 0.27], [0.15, 0.27], [0.13, 0.22], [0.001, 0.22]], 12, col('#23272a')); g.lathe(0, 0, [[0.139, 0.225], [0.001, 0.235]], 12, col('#8f8b82')); g.tube([[-0.155, 0.26, 0], [-0.1, 0.36, 0], [0, 0.4, 0], [0.1, 0.36, 0], [0.155, 0.26, 0]], 0.006, 5, col('#8f9599')); };
export const BARROTES = g => { for (const [y, z] of [[0, -0.06], [0, 0.06], [0.11, 0]]) g.box(-0.95, y, z - 0.05, 0.95, y + 0.1, z + 0.05, shade('#8a6238', 0.9 + y), null, true); };
export const CHAPA = g => { for (let i = 0; i < 6; i++) g.box(-0.72 + i * 0.24, (i % 2) * 0.02, -0.4, -0.72 + (i + 1) * 0.24 - 0.004, 0.022 + (i % 2) * 0.02, 0.4, shade('#a3a9ac', 0.92 + (i % 3) * 0.05), null, true); };
export const PORTA = g => { g.box(-0.43, 0, -0.03, 0.43, 1.64, 0.03, col('#6b3f26'), null, true); for (const y of [0.16, 0.9]) g.box(-0.31, y, 0.03, 0.31, y + 0.58, 0.042, col('#7d4c30')); g.box(0.33, 0.78, 0.03, 0.37, 0.84, 0.09, col('#d8b24a'), null, true); };
export const JANELA = g => { g.box(-0.5, 0, -0.03, 0.5, 0.82, 0.03, col('#23303a'), null, true); for (const s of [-1, 1]) { g.box(s * 0.5 - 0.035, 0, -0.05, s * 0.5 + 0.035, 0.82, 0.05, col('#e9e3d2'), null, true); g.box(-0.5, s > 0 ? 0.76 : 0, -0.05, 0.5, s > 0 ? 0.82 : 0.06, 0.05, col('#e9e3d2'), null, true); } for (let i = 1; i < 5; i++) g.box(-0.5 + i * 0.2 - 0.008, 0, 0.03, -0.5 + i * 0.2 + 0.008, 0.8, 0.055, col('#4a4f52')); };
export const MUDA = g => { cil(g, 0, 0, 0, 0.13, 0.22, col('#23272a'), 12); g.tube([[0, 0.2, 0], [0.02, 0.62, 0.01], [0, 0.86, 0]], 0.014, 6, col('#6b5138')); for (let i = 0; i < 9; i++) { const a = i * 2.4, h = 0.5 + (i % 5) * 0.1; g.sphere(Math.cos(a) * 0.12, h, Math.sin(a) * 0.12, 0.12, 0.05, 0.08, shade('#4f8a3a', 0.8 + (i % 3) * 0.15), null, 7, 5); } };
export const PEDRA = g => { g.sphere(0, 0.09, 0, 0.17, 0.1, 0.14, col('#8b8478'), null, 8, 6); };

// ---------- Quem trabalha ao lado ----------
// Postos de cada fase, no terreno: [x, z, altura, para onde olha, ferramenta, alvo]. Os dois primeiros são a frente; o terceiro, o lado
export function postos(f, p, tel) {
  const N = PI, T = f === 1 ? max(0.55, base + floor(p * 13) * 0.21 + 0.06) : 9 /* a parede que já lá está: a colher anda na última fiada */, P = (x, faz, h = 0) => ({ x, z: h ? ANDAIME.z - 0.06 : FRENTE, h, yaw: N, faz, alvo: [x, min(h + 1.3, max(h + 0.5, T)), z1 + 0.09] }), lado = faz => ({ x: x1 + 0.64, z: -1.2, h: 0, yaw: -PI / 2, faz, alvo: [x1 + 0.02, min(1.3, T), -1.2] });
  if (f === 0) return [{ ...P(-1.7, 'cava'), z: 3.2, alvo: null }, { ...P(1.7, 'cava'), z: 3.2, alvo: null }, { ...lado('cava'), alvo: null }];
  if (f === 1) return [P(-3.7, 'reboca'), p > 0.54 ? P(2.4, 'reboca', ANDAIME.y) : P(0.6, 'reboca'), lado('reboca')].map(q => ({ ...q, fiada: true }));
  if (f === 2) return tel === 'laje' ? [P(-0.4, 'reboca', ANDAIME.y), { x: 2.0, z: 5.9, h: 0, yaw: PI / 2, faz: 'cava', alvo: null }, lado('martela')] : [P(-0.2, 'martela', ANDAIME.y), P(3.3, 'martela', ANDAIME.y), lado('martela')];
  if (f === 3) return [P(PORTA_X, 'martela'), P(2, 'martela'), lado('martela'), { x: x0 - 0.64, z: -4.6, h: 0, yaw: PI / 2, faz: 'martela', alvo: [x0 - 0.02, 1.3, -4.6] }];
  const t = p < 0.5 ? 'reboca' : 'pinta'; return [P(-4, t), P(3.8, t), lado(t)];
}
// Alguém no posto, já com a ferramenta nas mãos. Devolve a função que o larga
export function noPosto(g, t, e, q) { const a = q.alvo && t.em(q.alvo[0], q.alvo[2], 0), y = t.y + q.h; e.chao = y; e.pos.y = y; e.face = false; e.yaw = t.yaw + q.yaw; return trabalha(g, e, q.faz, a ? { x: a.x, y: t.y + q.alvo[1], z: a.z, fiada: q.fiada } : null); }

const AVISO = {
  0: ['Casa começa no cordel. Quatro estacas, bem medidas.', 'Agora os caboucos. Casa sem pé não fica de pé.', 'Betão até cima, e sem poupar.'],
  1: ['Bloco sim, bloco não, e sempre pelo cordel.', 'Parede torta vê-se da estrada. Capricha.'],
  2: ['Os barrotes primeiro. O zinco vem depois.', 'Prego na onda de cima. Em baixo pinga.'], laje: ['Balde a balde, que a laje não tem pressa.', 'Alisa com calma. É por aqui que vais subir um dia.'],
  3: ['A porta é que faz a casa. Segura a direito!', 'Janelas com grade, que a rua tem mãos compridas.'], 4: ['Massa fina e braço comprido.', 'Agora a cor. Essa é contigo.'],
};
export const TORTO = ['Isso está de lado!', 'Olha o fio, olha o fio!', 'Calma. Outra vez.'], BOM = ['É isso mesmo!', 'Assim, sim.', 'Já tens mão para isto.'];

// K: o módulo do lote. como: 'maos' ou 'malta' (metade do trabalho). Devolve [quem dá, missão] para n.m.missoes.corre
export function missaoDaFase(K, como) {
  const S = K.S, t = K.T[S.id], f = S.f, malta = como === 'malta', F = FASES[f], passos = PASSOS[f](K, t, S, malta);
  return [{ nome: 'A tua obra', cor: '#d98a2a', letra: 'O' }, { id: 'obra', t: F.nome, quem: 'A obra', avulsa: true, premio: 0, fim: f === 4 ? 'Casa feita!' : 'Fase feita!', passos: passos.map(([nome, faz]) => ({ nome, async faz(m) { if (K.S !== S) m.falha('A obra parou'); const T = equipa(m, K, t, S, malta); await faz(m, T); } })), depois: () => { if (f === 4) K.entrega(); else K.fecha(como); } }];
}
// O mestre ao pé da placa, a dar ordens, e a malta nos postos dela
function equipa(m, K, t, S, malta) {
  const E = m.obra ||= {}; if (!E.mestre || E.mestre.gone) { const a = t.em(-4.3, 5.3); E.mestre = m.pessoa('obra1', a.x, a.z, t.yaw + 0.4, { nome: MESTRE, y: a.y }); }
  if (malta && !E.L) { E.L = [['obra2', 'Nela Cordel', S.f === 3 ? 3 : 0], ['jov7', 'Mano Tchivinda', 2]].map(([look, nome, i]) => { const q = postos(S.f, S.p, S.tel)[i], a = t.em(q.x, q.z), e = m.pessoa(look, a.x, a.z, t.yaw + q.yaw, { nome, y: t.y + q.h }); if (e) m.noFim(noPosto(m.g, t, e, q)); return e; }); m.junto((async () => { for (;;) { await m.dorme(13 + Math.random() * 9); if (!m.n.falando) diz(m, pick(E.L), pick(['Bora, que isto é a brincar!', 'Quem trouxe a gasosa fresca?', 'Um dia fazemos a minha!', 'Olha o ritmo, família!'])); } })()); }
  return E;
}
const cresce = (K, S, p) => { if (p > S.p) { S.p = min(1, p); K.sujo(); } };
const vira = (m, w) => { m.p.yaw = w; };
// Trabalho com jeito num sítio: vai lá, pega na ferramenta e acerta n vezes. a cada acerto a obra vai de p0 a p1
async function jeito(m, K, t, S, T, { x, z, w = PI, n, p0, p1, texto, pede, txt, ge, alvo, seg = 1.5, larg = 0.22, vel = 2.1, aqui }) {
  const a = t.em(x, z), W = t.yaw + w, al = alvo && t.em(alvo[0], alvo[2]), A = al && { x: al.x, y: t.y + alvo[1], z: al.z, fiada: S.f === 1 }, u0 = floor((S.p - p0) / (p1 - p0) * n + 0.01); if (u0 >= n) return; if (!aqui) await m.usa(a, pede, 0, { txt, r: 1.3 }); vira(m, W); let bons = 0;
  const r = await ritmo(m, { vezes: n - max(0, u0), texto, txt: 'Carrega quando a agulha estiver no verde', vel, largo: larg, cada: async (ok, nota) => { vira(m, W); gesto(m.g, ge, { seg, alvo: A }); await m.dorme(seg * 0.8); if (nota) { cresce(K, S, p0 + (p1 - p0) * (max(0, u0) + ok) / n); if (nota === 2 && ++bons === 2) diz(m, T.mestre, pick(BOM)); } else diz(m, T.mestre, pick(TORTO)); } }); m.aoRitmo?.(r);
}
// Levar qualquer coisa de um monte para onde faz falta
export async function leva(m, t, fazer, de, para, txt, { pega = 'Pegar', poe = 'Pousar', h = 0, w = 0, fica } = {}) { const a = t.em(de[0], de[1]), o = m.coisa(fazer, a.x, a.y + h, a.z, { yaw: t.yaw + w }); await m.pega(o, { texto: pega, txt, r: 2 }); const b = t.em(para[0], para[1]); await m.poe({ ...b, yaw: t.yaw + (para[2] || 0) }, { texto: poe, txt, r: 1.7 }); if (!fica) m.tiraCoisa(o); return o; }
// Subir e descer do andaime
export async function sobe(m, t, x = ANDAIME.x) { await m.usa(t.em(0.4, 4.1), 'Subir ao andaime', 0, { txt: 'Sobe ao andaime', r: 1.7 }); await m.corta(null, () => { const a = t.em(x, ANDAIME.z - 0.04); m.poeJogador(a.x, a.z, t.yaw + PI, t.y + ANDAIME.y); }); }
export const desce = (m, t) => m.corta(null, () => { const a = t.em(0.4, 4.6); m.poeJogador(a.x, a.z, t.yaw + PI, a.y); });

export const LADOS = [[1.7, 3.2, PI, 'da frente'], [1.7, -5.45, PI, 'de trás'], [-4.15, -2.6, -PI / 2, 'da esquerda'], [4.15, -2.6, PI / 2, 'da direita']];
const PASSOS = [
  // ---------- Fundação ----------
  (K, t, S, malta) => [
    ['Marcar a casa', async (m, T) => {
      if (S.p >= 0.33) return; await m.fala(MESTRE, AVISO[0][0]); if (malta && S.p < 0.16) cresce(K, S, 0.165); const Q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      for (let i = min(4, round(S.p / 0.33 * 4)); i < 4; i++) { const a = t.em(...Q[i]); await m.usa(a, 'Espetar a estaca', 1.9, { gesto: 'martela', txt: `Marca os cantos da casa: ${i} de 4 estacas`, barra: 'A espetar a estaca', r: 1.6 }); cresce(K, S, 0.33 * (i + 1) / 4 + 0.0001); }
      await m.fala(MESTRE, 'Dez por oito e meio. Já se vê a sala daqui.');
    }],
    ['Abrir os caboucos', async (m, T) => {
      if (S.p >= 0.66) return; await m.fala(MESTRE, AVISO[0][1]); for (let i = max(0, floor((S.p - 0.3301) / 0.33 * 4 + 0.01)); i < (malta ? 2 : 4); i++) { const [x, z, w, onde] = LADOS[i]; await jeito(m, K, t, S, T, { x, z, w, n: 2, p0: 0.3301 + 0.33 * i / 4, p1: 0.3301 + 0.33 * (i + 1) / 4, texto: 'Cavar', pede: 'Pegar na pá', txt: `Abre o cabouco ${onde}`, ge: 'cava', seg: 1.7, larg: 0.26 }); }
      if (malta) { diz(m, T.L?.[0], 'Os dois dos lados já estão!'); } cresce(K, S, 0.6601);
    }],
    ['Encher de betão', async (m, T) => {
      if (S.p >= 1) return; await m.fala(MESTRE, AVISO[0][2]); await m.usa(t.em(BETONEIRA[0] - 0.75, BETONEIRA[1] + 0.35), 'Ligar a betoneira', 1.3, { txt: 'Liga a betoneira', gesto: 'mexe', barra: 'A misturar', r: 1.6 }); m.g.audio.trecho?.('l_betao', 0.45, 1, 1, 1.8); const n = malta ? 2 : 4;
      for (let i = floor((S.p - 0.66) / 0.34 * n + 0.02); i < n; i++) { const [x, z, , onde] = LADOS[i]; await leva(m, t, BALDE, [BETONEIRA[0] - 0.5, BETONEIRA[1] + 0.95], [x, z], `Leva o betão para o lado ${onde}: ${i} de ${n} baldes`, { pega: 'Encher o balde', poe: 'Despejar o balde' }); m.g.audio.ruido?.('o_terra', 0.5); cresce(K, S, 0.66 + 0.34 * (i + 1) / n); }
      await m.fala(MESTRE, 'Isto agora seca de noite. Amanhã aguenta um prédio.');
    }],
  ],
  // ---------- Paredes ----------
  (K, t, S, malta) => { const R = malta ? 2 : 4; return Array.from({ length: R }, (_, i) => [['Primeiras fiadas', 'Até à janela', 'Em cima do andaime', 'As últimas fiadas'][malta ? i * 2 : i], async (m, T) => {
    const p0 = i / R, p1 = (i + 1) / R, alto = i >= R / 2, X = 0.1 + (i % 2) * 0.9; if (S.p >= p1 - 0.001) return; if (!i) await m.fala(MESTRE, AVISO[1][0]); if (alto && !S.andaime) await m.corta('Andaime montado', () => { S.andaime = 1; K.sujo(); const a = t.em(X, 5.2); m.poeJogador(a.x, a.z, t.yaw + PI); }); if (alto && i === R / 2) await m.fala(MESTRE, AVISO[1][1]);
    await leva(m, t, DOIS_BLOCOS, [PILHA[0] - 0.4, PILHA[1] + 0.5], [X + 0.8, alto ? 3.9 : 3.35], 'Leva blocos do monte para a parede', { pega: 'Pegar em dois blocos', poe: 'Pousar os blocos', fica: true }); if (alto) await sobe(m, t, X + 0.4);
    await jeito(m, K, t, S, T, { x: X, z: FRENTE, n: 4, p0, p1, texto: 'Assentar o bloco', pede: 'Pegar na colher', txt: 'Assenta os blocos ao longo do cordel', ge: i ? 'reboca' : 'apanha', alvo: [X, i ? base + 13 * p0 * 0.21 + 0.4 : 0.4, z1 + 0.09], seg: 1.4, aqui: alto }); if (alto) await desce(m, t);
    if (i === R - 1) await m.fala(MESTRE, 'Treze fiadas. Se cair, caio eu com ela!');
  }]); },
  // ---------- Cobertura ----------
  (K, t, S, malta) => S.tel === 'laje' ? [
    ['Betão para cima', async (m, T) => { if (S.p >= 0.3) return; await m.fala(MESTRE, AVISO.laje[0]); const n = malta ? 2 : 4; for (let i = floor(S.p / 0.3 * n + 0.02); i < n; i++) { await leva(m, t, BALDE, [2.9, 5.35], [0.9, 3.75], `Leva betão para o andaime: ${i} de ${n} baldes`, { pega: 'Encher o balde', poe: 'Prender à corda' }); m.g.audio.ruido?.('o_metal', 0.3); cresce(K, S, 0.3 * (i + 1) / n + 0.0001); } }],
    ['Alisar a laje', async (m, T) => { if (S.p >= 0.7) return; await sobe(m, t, 1.4); diz(m, T.mestre, AVISO.laje[1]); await jeito(m, K, t, S, T, { x: 1.4, z: FRENTE, n: malta ? 3 : 5, p0: 0.3, p1: 0.7, texto: 'Alisar', ge: 'reboca', alvo: [1.4, ANDAIME.y + 1.5, z1 + 0.09], seg: 1.6, aqui: true }); }],
    ['Secar', async (m, T) => { if (S.p >= 1) return; await m.corta(['Uns dias depois', 'A laje secou sem uma racha'], () => { cresce(K, S, 1); const a = t.em(0.4, 5.6); m.poeJogador(a.x, a.z, t.yaw + PI, a.y); }); await m.fala(MESTRE, 'Laje é laje. Amanhã já dá para outro andar!'); }],
  ] : [
    ['Barrotes e chapas', async (m, T) => { if (S.p >= 0.35) return; await m.fala(MESTRE, AVISO[2][0]); const n = malta ? 2 : 4; for (let i = floor(S.p / 0.35 * n + 0.02); i < n; i++) { const pau = i < n / 2; await leva(m, t, pau ? BARROTES : CHAPA, [PILHA[0] - 0.6, PILHA[1] + (pau ? 1.35 : 0.75)], [1 + i * 0.5, 3.8], pau ? 'Leva os barrotes para o andaime' : 'Leva as chapas de zinco para o andaime', { pega: pau ? 'Pegar nos barrotes' : 'Pegar na chapa', poe: 'Passar para cima' }); cresce(K, S, pau ? 0.25 * (i + 1) / (n / 2) : 0.25 + 0.1 * (i + 1 - n / 2) / (n / 2)); } }],
    ['Pregar o zinco', async (m, T) => { if (S.p >= 0.85) return; await sobe(m, t, 1.4); diz(m, T.mestre, AVISO[2][1]); await jeito(m, K, t, S, T, { x: 1.4, z: FRENTE, n: malta ? 3 : 5, p0: 0.35, p1: 0.851, texto: 'Pregar', ge: 'martela', alvo: [1.4, ANDAIME.y + 1.6, z1 + 0.09], seg: 1.8, larg: 0.2, vel: 2.4, aqui: true }); await desce(m, t); }],
    ['Pedras contra o vento', async (m, T) => { if (S.p >= 1) return; await leva(m, t, PEDRA, [-5.6, 1.5], [0.4, 3.9], 'Leva uma pedra para prender o zinco', { pega: 'Pegar na pedra', poe: 'Atirar para cima' }); cresce(K, S, 1); m.g.audio.golpe?.('chave', 0.6, m.p.pos.x, m.p.pos.y + 3, m.p.pos.z); await m.fala(MESTRE, 'Tem tecto, tem casa. O resto é vaidade.'); }],
  ],
  // ---------- Portas, água e luz ----------
  (K, t, S, malta) => [
    ['A porta', async (m, T) => { if (S.p >= 0.25) return; await m.fala(MESTRE, AVISO[3][0]); await leva(m, t, PORTA, [PILHA[0] - 0.4, PILHA[1] - 0.6], [PORTA_X, 3.3, PI], 'Leva a porta para o vão', { pega: 'Pegar na porta', poe: 'Encostar ao aro' }); cresce(K, S, 0.02); await jeito(m, K, t, S, T, { x: PORTA_X, z: FRENTE + 0.05, n: 3, p0: 0.02, p1: 0.25, texto: 'Prender a dobradiça', pede: 'Pegar no martelo', txt: 'Prende a porta ao aro', ge: 'martela', alvo: [PORTA_X, 1.3, z1 + 0.09], seg: 1.8 }); m.g.audio.porta?.('madeira'); }],
    ['As janelas', async (m, T) => { if (S.p >= 0.5) return; await m.fala(MESTRE, AVISO[3][1]); const n = malta ? 1 : 2, X = [2, x1 + 0.7], Z = [FRENTE + 0.3, -2.4]; for (let i = S.p >= 0.37 && n > 1 ? 1 : 0; i < n; i++) { await leva(m, t, JANELA, [PILHA[0] + 0.5, PILHA[1] + 0.3], [X[i], Z[i], i ? PI / 2 : 0], `Leva a janela ${i ? 'do lado' : 'da frente'}`, { pega: 'Pegar na janela', poe: 'Encaixar no vão' }); m.g.audio.golpe?.('chave', 0.5, m.p.pos.x, m.p.pos.y + 1, m.p.pos.z); cresce(K, S, 0.25 + 0.25 * (i + 1) / n); } }],
    ['A água', async (m, T) => { if (S.p >= 0.75) return; await m.usa(t.em(PILHA[0] - 1.3, PILHA[1] + 0.9), 'Subir o tanque com a malta', 2, { txt: 'Sobe o tanque para cima dos pilares', gesto: 'agarra', barra: 'Um, dois, e força!', r: 1.8 }); cresce(K, S, 0.75); await m.usa(t.em(x1 + 0.9, -3.4), 'Ligar o cano', 2.2, { txt: 'Liga o cano do tanque', gesto: 'mexe', barra: 'A apertar o cano', r: 1.5 }); m.g.audio.ruido?.('o_chave', 0.4); await m.fala(MESTRE, 'Água em casa. Adeus, bidões!'); }],
    ['A luz', async (m, T) => {
      if (S.p >= 1) return; const a = t.em(-0.4, 4.2), e = m.pessoa('mecan2', a.x, a.z, t.yaw + 0.3, { nome: 'Mano Voltagem', y: a.y }); if (K.emprego) { await m.falaCom(e, ['Voltagem, às ordens. O contrato já está assinado.', 'Agora é ligar sem apanhar choque.'], ['Vamos a isso'], { quem: 'Mano Voltagem', txt: 'Fala com o electricista' }); } else { const v = await m.falaCom(e, ['Voltagem, às ordens. Trato da luz desta rua toda.', 'Com contrato é mais caro. A puxada é mais rápida.'], [{ t: `Contrato com papéis: ${fmtKz(LUZ.contrato)}`, v: 'contrato', ok: m.n.tem(LUZ.contrato) }, { t: `Uma puxada, e ninguém viu: ${fmtKz(LUZ.puxada)}`, v: 'puxada', ok: m.n.tem(LUZ.puxada) }, { t: 'Vou buscar kumbu e já volto', v: '' }], { quem: 'Mano Voltagem', txt: 'Fala com o electricista' });
      if (!v) m.falha('Falta pagar a luz'); if (!m.n.paga(LUZ[v], v === 'contrato' ? 'Contrato da luz' : 'Puxada da luz')) m.falha('Falta kumbu para a luz'); S.luz = v; S.gasto += LUZ[v]; if (v === 'puxada') { m.fama({ s: 4 }); await m.fala('Mano Voltagem', 'Se a luz falhar mais vezes, eu não estive cá.'); } else await m.fala('Mano Voltagem', 'Assina aqui. Assim ninguém te bate à porta.'); }
      await m.usa(t.em(PORTA_X + 1.05, FRENTE + 0.1), 'Ligar o quadro', 1.6, { txt: 'Liga o quadro da luz, ao lado da porta', gesto: 'mexe', barra: 'A ligar os fios', r: 1.4 }); cresce(K, S, 1); m.g.audio.trecho?.('e_electrico', 0.3, 0.5, 0.5, 0.5); await m.dorme(0.5); m.g.audio.voz?.('claque', m.p.pos.x + 6, m.p.pos.y + 1, m.p.pos.z + 8); await m.fala('A rua toda', 'Luuuz!');
    }],
  ],
  // ---------- Reboco, pintura e a chave ----------
  (K, t, S, malta) => [
    ['Rebocar', async (m, T) => { if (S.p >= 0.5) return; await m.fala(MESTRE, AVISO[4][0]); await jeito(m, K, t, S, T, { x: 0.1, z: FRENTE, n: malta ? 3 : 5, p0: 0, p1: 0.5, texto: 'Rebocar', pede: 'Pegar na talocha', txt: 'Reboca a parede da frente', ge: 'reboca', alvo: [0.1, 1.3, z1 + 0.1], seg: 1.7 }); }],
    ['A cor da casa', async (m, T) => { if (S.p >= 0.6) return; if (!K.emprego) await m.fala(MESTRE, AVISO[4][1]); await K.escolheCor(); m.vivo(); await jeito(m, K, t, S, T, { x: 0.6, z: FRENTE + 0.06, n: malta ? 3 : 5, p0: 0.5, p1: 0.9, texto: 'Pintar', pede: 'Pegar no rolo', txt: `Pinta a parede: ${CORES_CASA[S.cor].nome.toLowerCase()}`, ge: 'pinta', alvo: [0.6, 1.3, z1 + 0.1], seg: 1.8, vel: 1.9 }); }],
    ['A mangueira do quintal', async (m, T) => { if (S.p >= 1) return; await leva(m, t, MUDA, [PILHA[0] - 0.9, PILHA[1] - 0.9], [4.4, 4.7], 'Planta a mangueira ao canto do quintal', { pega: 'Pegar na mangueira', poe: 'Pousar na cova', fica: true }); await m.usa(t.em(4.4, 5.5), 'Tapar a cova', 1.7, { txt: 'Tapa a cova com terra', gesto: 'cava', barra: 'A tapar', r: 1.4 }); cresce(K, S, 1); await m.fala(MESTRE, 'Daqui a uns anos há manga para a rua toda.'); }],
    passoDaChave(K, t),
  ],
];

// ---------- A chave ----------
export function passoDaChave(K, t) {
  return ['A chave', async m => {
    const S = K.S, A = m.n.m.familia?.juntos || m.n.m.amores?.namoro, par = A?.p; m.obra = {}; let T, V, U, P;
    await m.corta(['A casa está de pé', 'E a rua veio ver'], () => { for (const q of [...m.M.temp]) if (q.ped && !q.ped.gone) m.some(q.ped); for (const o of [...m.malhas]) m.tiraCoisa(o); K.acabada(); m.hora(16.2); const Q = (look, x, z, w, nome, set) => { const a = t.em(x, z); return m.pessoa(look, a.x, a.z, t.yaw + w, { nome, y: a.y, set }); }; T = Q('obra1', PORTA_X + 0.1, 4.6, 0, MESTRE); V = Q('kotab', 0.6, 5.3, -0.5, 'Vizinha Bebiana'); U = Q('obra2', -4.4, 5.2, 0.5, 'Nela Cordel'); if (par) P = Q(par.look, -0.7, 4.7, -0.3, par.nome, { variante: par.v }); const a = t.em(PORTA_X, 8.7); m.poeJogador(a.x, a.z, t.yaw + PI, a.y); });
    await m.falaCom(T, ['Olha bem para ela. Há um mês era capim.', S.fez === 'pedreiros' ? 'Pagaste a horas. Isso também é obra.' : 'E tem as tuas mãos em cada parede.'], ['Foi trabalho de todos. A porta está aberta', 'Nem acredito. É minha mesmo?'], { quem: MESTRE, txt: 'Entra pelo portão e fala com o Mestre Tonecas' });
    for (const e of [V, U, P]) e?.gesto?.(POSE.aplaude, 5); m.g.audio.voz?.('claque', m.p.pos.x + 4, m.p.pos.y + 1, m.p.pos.z + 3); if (P) await m.fala(par.nome, m.n.m.familia?.juntos ? 'Aiué… Isto é nosso? Deixa-me ver a cozinha!' : 'Uma casa tua! E quando é que me convidas?'); else await m.fala('Vizinha Bebiana', 'Vizinhança nova! Sábado há funje em minha casa.');
    const c = m.coisa('chave', T.pos.x, T.pos.y + 1, T.pos.z); await m.recebe(T, c); await m.dorme(0.6); m.largaPeso(); await m.fala(MESTRE, 'É tua. E esta ninguém te aluga.');
  }];
}
// Quando foram os pedreiros a acabar, só falta ir lá receber a chave
export const missaoDaChave = K => [{ nome: 'A tua obra', cor: '#d98a2a', letra: 'O' }, { id: 'obra', t: 'A chave da casa', quem: 'A obra', avulsa: true, premio: 0, fim: 'Casa feita!', passos: [(([nome, faz]) => ({ nome, faz }))(passoDaChave(K, K.T[K.S.id]))], depois: () => K.entrega() }];
