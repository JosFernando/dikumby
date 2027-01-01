// Trabalhar na obra do Calemba: servente, oficial e chefe. A casa é a mesma para todos os turnos e sobe uma fase de cada vez,
// com o mesmo trabalho de mãos de js/casas/obra_passos.js. Quem chega a chefe deixa a colher e passa a mandar.
import { ritmo } from '../missoes/ritmo.js';
import { gesto } from '../gente/gestos.js';
import { POSE } from '../gente/poses.js';
import { BETONEIRA, CASA, CORES_CASA, FASES, Terreno } from '../casas/obra_fases.js';
import { MESTRE, missaoDaFase, noPosto, postos } from '../casas/obra_passos.js';
import { diz, pick } from '../trilhos/comum.js';
import { col, shade } from '../geo.js';
import { fmtKz } from '../util.js';
import { doRitmo, farda, nota, pergunta, veste } from './comum.js';
const { PI, min, max, floor } = Math, FRENTE = CASA.z1 + 0.66;
export const SITIO = { nome: 'Calemba', x: 781.1, z: 19.3, yaw: PI, preco: 0 };
const NOVA = { id: 'calemba', f: 1, p: 0, mat: 1, modo: null, tel: 'zinco', cor: 4, luz: 'contrato', papel: 1, outro: 2, pede: 0, pediu: 1, fez: 'maos', gasto: 0 };

// A obra do patrão, com o feitio que js/casas/obra_passos.js espera: K.S (estado) e K.T (terrenos)
export class Obra {
  constructor(g) { this.g = g; this.emprego = true; this.S = { ...NOVA }; this.T = { calemba: new Terreno(g, 'calemba', SITIO) }; }
  get t() { return this.T.calemba; }
  cara() { const S = this.S; return { f: S.f, p: S.p, tel: S.tel, cor: S.cor, luz: S.luz, mat: 1, meu: 1, andaime: S.andaime, de: S.de, fe: S.fe }; }
  sujo() { if (this.t.M) this.t.mostra(this.cara()); }
  // A cor é a que o dono quer esta semana
  escolheCor() { const S = this.S; S.cor = (S.cor + 1 + floor(Math.random() * (CORES_CASA.length - 1))) % CORES_CASA.length; return this.g.n.conversa(MESTRE, `O dono quer ${CORES_CASA[S.cor].nome.toLowerCase()}. Ontem queria outra. Pinta antes que mude!`); }
  // Fim de turno: a fase está feita. Depois da última começa outra casa igual, no mesmo chão
  avanca(sorte = Math.random()) { const S = this.S; S.andaime = 0; if (S.f >= 4) { S.f = 5; S.p = 0; } else { S.f++; S.p = 0; S.tel = S.f === 2 && sorte < 0.5 ? 'laje' : S.tel; } this.sujo(); return S.f; }
  // A casa pronta foi vendida: volta tudo ao cordel
  recomeca() { const c = this.S.cor; Object.assign(this.S, NOVA, { f: 0, cor: c, tel: 'zinco' }); this.sujo(); }
  fecha() {} entrega() {} acabada() {}
}

// ---------- O que se leva ----------
const MARMITAS = g => { for (let i = 0; i < 5; i++) g.box(-0.2, i * 0.08, -0.16, 0.2, i * 0.08 + 0.074, 0.16, i % 2 ? col('#dfe4e6') : col('#c3cace'), null, true); g.box(-0.205, 0.4, -0.03, 0.205, 0.412, 0.03, col('#2f7a55')); };
const SACO = g => { g.box(-0.26, 0, -0.18, 0.26, 0.13, 0.18, shade('#b9b2a2', 0.95 + Math.random() * 0.08), null, true); g.box(-0.14, 0.13, -0.09, 0.14, 0.134, 0.09, col('#2f5f8a')); };

// ---------- Coisas que acontecem numa obra ----------
const fala1 = m => m.obra?.mestre;
const CASOS = [
  ['O almoço', async (m, K, t) => {
    const a = t.em(-0.6, 6.4), b = t.em(BETONEIRA[0] - 1.6, BETONEIRA[1] - 0.6), o = m.coisa(MARMITAS, a.x, a.y, a.z, { yaw: t.yaw }); await m.fala(MESTRE, 'Meio-dia! O almoço chegou ao portão. Quem vai buscar?'); await m.pega(o, { texto: 'Pegar nas marmitas', txt: 'Vai buscar as marmitas ao portão', r: 2 }); await m.poe({ ...b, yaw: t.yaw }, { texto: 'Pousar as marmitas', txt: 'Leva as marmitas para a sombra da betoneira', r: 2 });
    const r = await m.conversa(fala1(m), MESTRE, ['Funje com peixe seco. E falta uma marmita…', 'Quem é que come menos?'], [{ t: 'Divide-se a minha', v: 0 }, { t: 'Quem chegou tarde', v: 1 }, { t: 'Vi migalhas no teu bigode, mestre', v: 2 }]); nota(m, [1, 0.5, 1][r]); if (!r) m.fama({ r: 1 }); await m.fala(MESTRE, ['Assim é que se faz equipa.', 'Então ficas tu a olhar para mim a comer.', 'Isto? Isto é… cimento-cola.'][r]);
  }],
  ['O fiscal', async (m, K, t) => {
    const a = t.em(-1.4, 6.5), e = m.pessoa('func2', a.x, a.z, t.yaw + PI, { nome: 'Fiscal', y: a.y }), r = await m.falaCom(e, ['Boa tarde. Fiscalização da obra.', 'Há ali um capacete no chão. A cabeça dele, onde está?'], [{ t: 'Põe-se já. E obrigado por avisar', v: 0 }, { t: 'Está a arejar, chefe', v: 1 }, { t: `Tome ${fmtKz(300)} para a gasosa`, v: 2, ok: m.n.tem(300) }], { quem: 'Fiscal', txt: 'Está um fiscal ao portão. Vai lá falar' });
    if (r === 2 && m.n.paga(300, 'Gasosa do fiscal', true)) { m.fama({ r: -2, s: 2 }); nota(m, 0.4); await m.fala('Fiscal', 'Não vi nada. Mas o capacete continua no chão!'); } else { nota(m, r ? 0.3 : 1); if (!r) m.fama({ r: 1 }); await m.fala('Fiscal', r ? 'A arejar fica a cabeça, se cair um bloco.' : 'Assim vale a pena passar por cá. Bom trabalho!'); } m.junto(m.anda(e, ...Object.values(t.em(-1.4, 13)).slice(0, 2), { v: 1.6 }).then(() => m.some(e)));
  }],
  ['A massa', async (m, K, t) => {
    const a = t.em(BETONEIRA[0] - 0.75, BETONEIRA[1] + 0.35); await m.fala(MESTRE, 'Vai ver a massa, que me cheira a sopa.'); await m.usa(a, 'Ver a massa', 1.2, { txt: 'Vai à betoneira ver como está a massa', gesto: 'mexe', barra: 'A mexer a massa', r: 1.7 }); const ok = await pergunta(m, null, 'A betoneira', ['A massa escorre da pá como sopa.', 'O que é que lhe falta?'], ['Cimento e areia, e bater mais', 'Água, para correr melhor', 'Um bocadinho de fé'], { peso: 1.5 }); m.g.audio.trecho?.('l_betao', 0.45, 1, 1, 1.6); await m.fala(MESTRE, ok ? 'Isso mesmo. Sabes mais do que muito engenheiro.' : 'Com isso só se fazem castelos na praia! Mais cimento.');
  }],
  ['A vizinha', async (m, K, t) => {
    const a = t.em(1.2, 6.6), e = m.pessoa('mama3', a.x, a.z, t.yaw + PI, { nome: 'Dona Noémia', y: a.y }), r = await m.falaCom(e, ['Ó da obra! O vosso pó está todo na minha roupa!', 'Lavei-a três vezes. Três!'], [{ t: 'Molha-se já o chão, vizinha', v: 0 }, { t: 'É pó novo, de primeira', v: 1 }, { t: 'Fale com o mestre', v: 2 }], { quem: 'Dona Noémia', txt: 'Uma vizinha está zangada ao portão' }); nota(m, [1, 0.4, 0.5][r]); if (!r) m.fama({ r: 2 }); await m.fala('Dona Noémia', ['Ora aí está gente com educação. Amanhã trago-vos múcua.', 'De primeira levas tu uma vassourada!', 'O mestre? Esse foge quando me vê.'][r]);
    if (!r) { const b = t.em(-1.2, 5.4); await m.usa(b, 'Molhar o chão', 1.8, { txt: 'Molha o chão à frente da obra', gesto: 'mexe', barra: 'A assentar o pó', r: 1.6 }); m.g.audio.ruido?.('o_terra', 0.4); } m.junto(m.anda(e, ...Object.values(t.em(3.4, 13)).slice(0, 2), { v: 1.5 }).then(() => m.some(e)));
  }],
];

// ---------- Servente e oficial ----------
export const HOJE = ['Hoje abre-se o chão. Costas direitas!', 'Dia de parede. Bloco sim, bloco não.', 'Hoje tapa-se a casa. Olho no céu.', 'Portas, água e luz. Já parece casa.', 'Reboco e tinta. Hoje toda a gente é artista.'];
async function chega(m, K, t, r) {
  const F = m.farda ||= farda(m.n, r === 2 ? 'chefe' : 'obra'), a = t.em(-1.6, 6.3); await m.corta([r === 2 ? 'Capacete branco' : 'Farda vestida', r === 2 ? 'Hoje a obra é contigo' : 'Capacete na cabeça, botas nos pés'], async () => { await veste(m, F); m.poeJogador(a.x, a.z, t.yaw + PI, a.y); });
}
const pronto = (m, r) => { m.aoRitmo = q => nota(m, doRitmo(q)); return r; };

// ---------- Chefe de obra ----------
const EQUIPA = [['obra2', 'Nela Cordel', 'Tenho olho para o prumo, e o andaime não me assusta.'], ['jov7', 'Mano Tchivinda', 'Levo dois sacos de uma vez. Alturas é que não!'], ['estiv1', 'Kota Salvador', 'A massa é comigo. Trinta anos de betoneira.']];
// A equipa nos postos da fase, conforme a obra vai subindo
function aosPostos(m, K, t) {
  for (const f of m.larga || []) f(); m.larga = []; if (!m.eq || m.eq.some(e => e.gone)) m.eq = EQUIPA.map(([look, nome]) => { const a = t.em(0, 5.6); return m.pessoa(look, a.x, a.z, t.yaw, { nome, y: a.y }); }); if (!m.arruma) { m.arruma = true; m.noFim(() => { for (const f of m.larga || []) f(); }); }
  const S = K.S, Q = postos(S.f, S.p, S.tel), B = { x: BETONEIRA[0] - 0.8, z: BETONEIRA[1] + 0.45, h: 0, yaw: PI / 2, faz: 'cava', alvo: null }, L = [Q[S.f === 1 && S.p > 0.47 ? 1 : 0], Q[2] || Q[1], B]; m.eq.forEach((e, i) => { const q = L[i], a = t.em(q.x, q.z); e.pos.x = a.x; e.pos.z = a.z; m.larga.push(noPosto(m.g, t, e, q)); });
}
const patrao = (m, t) => { if (!m.me || m.me.gone) { const a = t.em(-4.7, 5.7); m.me = m.pessoa('obra1', a.x, a.z, t.yaw + 0.5, { nome: MESTRE, y: a.y }); } };
const sobe = (K, p) => { const S = K.S; if (p > S.p) { S.p = min(1, p); K.sujo(); } };
const DONA = [
  { t: ['Fiz contas. E se levasse menos cimento?', 'Ninguém nota, pois não?'], L: [['Nota a casa, quando cair. Não assino', 1, { r: 2 }], ['Um saco a menos, e dividimos', 0.15, { r: -4, s: 4 }, 1200], ['Então leve uma tenda, dona', 0.7]], R: ['Hum. Pronto. Você é que sabe de casas.', 'É assim que se poupa! Ninguém ouviu nada.', 'Uma tenda?! …Está bem, já percebi.'] },
  { t: ['Sonhei que a janela era do outro lado.', 'Dá para mudar, não dá? É só uma janela.'], L: [['Mostro-lhe quanto custa, e decide', 1, { r: 1 }], ['Muda-se já, dona', 0.45], ['Volte a dormir, a ver se muda o sonho', 0.3]], R: ['Tanto?! Afinal a janela está linda ali.', 'Que bom! Amanhã falamos da porta…', 'Olhe que eu conheço o seu patrão!'] },
  { t: ['Isto tem de estar pronto na sexta-feira.', 'Vem cá o meu cunhado, que tem casa com piscina.'], L: [['Na sexta não. Bem feito, sim', 1, { r: 1 }], ['Prometido, sexta está pronto', 0.3], ['O cunhado que traga uma colher', 0.8]], R: ['Ele que espere. Bem feito é bem feito.', 'Sexta! Vou já telefonar-lhe.', 'Ha! Essa eu quero ver.'] },
];
function chefia(K, t) {
  const S = K.S, E0 = async m => { m.farda ||= farda(m.n, 'chefe'); await veste(m, m.farda); patrao(m, t); };
  return [
    ['Distribuir a malta', async m => {
      await chega(m, K, t, 2); patrao(m, t); const E = m.eq = EQUIPA.map(([look, nome], i) => { const a = t.em(-1.7 + i * 1.5, 4.7); return m.pessoa(look, a.x, a.z, t.yaw, { nome, y: a.y }); }); await m.fala(MESTRE, 'Hoje mandas tu. Ouve-os primeiro, que eles sabem.'); for (let i = 0; i < 3; i++) { E[i].gesto?.(POSE.conversa, 3); await m.fala(EQUIPA[i][1], EQUIPA[i][2]); } await m.lida?.(6);
      const N = i => EQUIPA[i][1], a = await pergunta(m, E[1], 'A equipa', ['Quem é que sobe ao andaime?'], [N(0), N(1), N(2)], { peso: 1 }); if (!a) await m.fala(N(1), 'Lá de cima anda tudo à roda! Troca comigo, Nela.'); const b = await pergunta(m, E[2], 'A equipa', ['E quem fica com a betoneira?'], [N(2), N(0), N(1)], { peso: 1 }); await m.fala(N(2), b ? 'Deixa comigo. Sai massa que nem manteiga.' : 'Pois… e eu fico a ver estragarem-me a massa.'); await m.corta(null, () => { aosPostos(m, K, t); sobe(K, 0.12); });
    }],
    ['O fio de prumo', async m => {
      await E0(m); if (S.p < 0.6) { aosPostos(m, K, t); const a = t.em(0.1, FRENTE + 0.1), w = t.yaw + PI, al = t.em(0.1, CASA.z1 + 0.1), alvo = { x: al.x, y: t.y + (S.f ? 1.3 : 0.4), z: al.z }; await m.usa(a, 'Pegar no fio de prumo', 0, { txt: 'Vê se a obra está direita, com o fio de prumo', r: 1.4 }); let ap = S.p; const r = await ritmo(m, { vezes: 5, texto: 'Está direito', txt: 'Carrega quando o fio parar no verde', vel: 2.7, largo: 0.17, cada: async (ok, v) => { m.p.yaw = w; gesto(m.g, 'mexe', { seg: 1.1, alvo }); await m.dorme(0.7); if (v) { sobe(K, 0.12 + ok * 0.1); if (S.f === 1 && ap < 0.47 && S.p >= 0.47) { ap = S.p; aosPostos(m, K, t); } diz(m, pick(m.eq), pick(['Direito, chefia!', 'Pode subir?', 'Mais uma fiada!', 'Bora, bora!'])); } else diz(m, m.eq[0], 'Um dedo para a esquerda!'); } }); nota(m, doRitmo(r), 1.5); }
    }],
    ['A dona da obra', async m => {
      await E0(m); aosPostos(m, K, t); const D = DONA[m.d.dona ??= floor(Math.random() * DONA.length)], a = t.em(-1.2, 6.4), e = m.pessoa('func4', a.x, a.z, t.yaw + PI, { nome: 'Dona Ondina', y: a.y }), L = D.L.map(([txt], v) => ({ t: txt, v })), r = await m.falaCom(e, D.t, L, { quem: 'Dona Ondina', txt: 'Chegou a dona da casa. Fala com ela' }), [, v, F, kz] = D.L[r]; nota(m, v, 1.5); if (F) m.fama(F); if (kz) m.d.gor = (m.d.gor || 0) + kz; await m.fala('Dona Ondina', D.R[r]); sobe(K, 0.8); m.junto(m.anda(e, ...Object.values(t.em(-1.2, 13)).slice(0, 2), { v: 1.6 }).then(() => m.some(e)));
    }],
    ['Contar o cimento', async m => {
      await E0(m); aosPostos(m, K, t); const N = m.d.sacos ??= 6 + floor(Math.random() * 4), a0 = t.em(-2.2, 5.4), P = []; for (let i = 0; i < N; i++) { const a = t.em(-2.75 + (i % 3) * 0.56, 5.4); P.push(m.coisa(SACO, a.x, a.y + floor(i / 3) * 0.135, a.z, { yaw: t.yaw })); } const v = t.em(-2.2, 6.4); await m.usa({ x: v.x, z: v.z, y: a0.y }, 'Contar os sacos', 0, { txt: 'Conta os sacos de cimento que sobraram', r: 1.3 }); m.p.yaw = t.yaw + PI;
      const ok = await pergunta(m, null, 'A guia do cimento', ['A guia diz que tinham de sobrar dez.', 'Quantos sacos estão aqui?'], [`${N} sacos`, `${N + 1} sacos`, `${N - 1} sacos`], { peso: 1.5 }); await m.fala(ok ? 'Kota Salvador' : MESTRE, ok ? 'Eh… emprestei uns ao vizinho. Vou já buscá-los!' : 'Conta outra vez, e desta vez sem o dedo a tremer.'); await m.corta(['Fim da tarde', `${FASES[S.f].nome}: feito`], () => { sobe(K, 1); for (const o of P) m.tiraCoisa(o); m.hora(max(m.g.sky.hour, 16.5)); }); await m.fala(MESTRE, m.d.nS / m.d.nT > 0.75 ? 'Obra direita, gente contente. O patrão vai ouvir falar de ti.' : 'Ficou de pé. Para a primeira já não é mau.');
    }],
  ];
}

// Um turno: r é o degrau (0 servente, 1 oficial, 2 chefe). Devolve [quem dá, missão]
export function turno(E, r) {
  const K = E.obra, t = K.t; if (K.S.f >= 5) K.recomeca(); const f = K.S.f; let P;
  if (r === 2) P = chefia(K, t); else {
    P = missaoDaFase(K, r ? 'maos' : 'malta')[1].passos.filter(p => p.nome !== 'A chave').map(p => [p.nome, p.faz]); const c = CASOS[(E.T.obra || 0) % CASOS.length], [n0, f0] = P[0]; P[0] = [n0, async m => { await chega(m, K, t, r); m.junto(m.fala(MESTRE, HOJE[f])); await f0(m); }]; P.splice(max(1, P.length - 1), 0, [c[0], async m => { const v = m.obra?.mestre; if (!v || v.gone) { const a = t.em(-4.3, 5.3); (m.obra ||= {}).mestre = m.pessoa('obra1', a.x, a.z, t.yaw + 0.4, { nome: MESTRE, y: a.y }); } await c[1](m, K, t); }]);
    const [nu, fu] = P[P.length - 1]; P[P.length - 1] = [nu, async m => { await fu(m); await m.falaCom(m.obra.mestre, [m.d.nS / m.d.nT > 0.8 ? 'Direito, limpo e a horas. Assim dá gosto!' : 'Está feito. Torto aqui e ali, mas está feito.'], ['Até amanhã, mestre'], { quem: MESTRE, txt: 'Diz ao mestre que acabaste' }); }];
  }
  return [{ nome: 'Obra do Calemba', cor: '#d98a2a', letra: 'O' }, { t: `Turno na obra: ${FASES[f].nome.toLowerCase()}`, passos: P.map(([nome, faz]) => ({ nome, prepara: async m => { m.farda ||= farda(m.n, r === 2 ? 'chefe' : 'obra'); await veste(m, m.farda); if (r === 2 && (!m.eq || m.eq.some(e => e.gone))) aosPostos(m, K, t); }, faz: m => { pronto(m); return faz(m); } })) }];
}
export const depois = E => E.obra.avanca();
