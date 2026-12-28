// Capítulo 1 · Chegar à banda: arranjar um quarto no quintal do Sô Adão. Honesto: levantar-lhe o muro. Esperto: a palavra do Tio Zeca, à custa de
// umas trocas com a vizinhança. Fora da lei: entrar de noite no quarto vazio e aguentar o despejo.
import { ritmo } from '../missoes/ritmo.js';
import { Vigias } from '../missoes/vigias.js';
import { FRENTE, MURO, NOME_PORTA, PORTAS, BLOCO } from '../mod/quintal.js';
import { gesto } from '../gente/gestos.js';
import { col, shade } from '../geo.js';
import { fmtKz } from '../util.js';
import { ADA, DUD, FEF, ZEC, DOIS_BLOCOS, PI, aVista, adao, baralha, demora, diz, gente, pick, quintal, ronda } from './comum.js';
const QUARTO = 'casa:banda';

// ---------- Honesto: a obra do senhorio ----------
const BLOCO1 = g => g.box(-0.205, 0, -0.08, 0.205, 0.195, 0.08, shade('#9b968d', 0.96), null, true);
const LONA = g => { g.box(-0.3, 0, -0.16, 0.3, 0.1, 0.16, col('#2f6db0'), null, true); g.box(-0.28, 0.1, -0.14, 0.28, 0.15, 0.14, col('#3b7cc4'), null, true); }, ESTENDIDA = g => { g.box(-2.15, 0.02, -0.02, 2.15, 1.42, 0.02, col('#2f6db0'), null, true); g.box(-2.15, 1.4, -0.26, 2.15, 1.43, 0.26, col('#3b7cc4'), null, true); for (const x of [-1.4, 0, 1.4]) g.box(x - 0.02, 0.02, 0.02, x + 0.02, 1.42, 0.035, col('#25588f')); };
// Onde assentam os seis blocos do jogo, da esquerda para a direita, por cima do que já estava feito
const CAMA = [[-1.72, 3], [-1.3, 3], [-0.88, 3], [-0.46, 3], [-0.04, 3], [0.38, 3]];
const assentes = (m, q, n) => { for (let i = 0; i < n; i++) { const [x, f] = CAMA[i], a = q.v(x, f * BLOCO.h, MURO); m.coisa(BLOCO1, a.x, a.y, a.z, { yaw: q.yaw }); } };
const TAREFAS = ['Esses blocos não vão andar sozinhos.', 'Mais dois. A coluna agradece amanhã.', 'O rapaz de ontem ficou a meio. Tu não.', 'Últimos! E devagar, que são caros.'];

const honesto = {
  nome: 'A obra do senhorio', txt: 'O muro do Sô Adão está a meio. Quem o acabar fica com a chave.', tempo: 'Uns 6 minutos', ganho: 'Duas semanas sem renda e 2 000 Kz', risco: 'Nenhum, só dores nas costas', kz: 2000,
  sai: { r: -2, txt: 'O muro ficou a meio, e o Sô Adão viu' }, fim: { r: 8, s: -5, c: ['adao'] },
  etapas: [
    { nome: 'Blocos ao ombro', async faz(m) {
      const q = quintal(m), A = adao(m, q), F = gente(m, q, 'kotae', -3.6, 0.6, 1.2, { nome: FEF }); await m.fala(ADA, 'O muro não se paga com conversa. Os blocos estão lá fora.');
      for (let i = m.d.blocos || 0; i < 4; i++) { const a = q.em(-4.35 + (i % 2) * 0.3, 4.95), o = m.coisa(DOIS_BLOCOS, a.x, a.y + 0.42 - (i > 1 ? 0.2 : 0), a.z, { yaw: q.yaw }); await m.pega(o, { texto: 'Pegar em dois blocos', txt: `Leva blocos para dentro: ${i} de 4 viagens`, r: 2.2 }); const b = q.em(-2.7 + i * 0.75, 2.85); m.junto(m.dorme(1.2).then(() => diz(m, i % 2 ? F : A, TAREFAS[i]))); await m.poe({ ...b, yaw: q.yaw }, { texto: 'Pousar os blocos', txt: 'Entra pelo portão e pousa-os ao pé do muro', r: 1.9 }); m.d.blocos = i + 1; }
      await m.fala(FEF, 'Aiué, há gente que ainda trabalha!');
    } },
    { nome: 'Assentar a direito', prepara(m) { const q = quintal(m), a = q.em(-0.6, 1.6); m.poeJogador(a.x, a.z, q.yaw, a.y); }, async faz(m) {
      const q = quintal(m), A = adao(m, q), P = q.em(-0.6, 2.95); await m.usa(P, 'Pegar na colher de pedreiro', 0, { txt: 'Vai ao muro e pega na colher', r: 1.6 }); await m.fala(ADA, 'Bloco torto é parede torta. Carrega quando estiver no verde.'); const d = m.p; d.yaw = q.yaw;
      const r = await ritmo(m, { vezes: 6, texto: 'Assentar o bloco', txt: 'Assenta quando a agulha estiver no verde', cada: async (ok, nota) => {
        d.yaw = q.yaw; gesto(m.g, 'mexe', { seg: 0.9, alvo: P }); if (nota) { const [x, f] = CAMA[ok - 1], a = q.v(x, f * BLOCO.h, MURO); m.coisa(BLOCO1, a.x, a.y, a.z, { yaw: q.yaw + (nota === 1 ? 0.05 : 0) }); m.g.audio.golpe?.('chave', 0.35, a.x, a.y, a.z); } else diz(m, A, pick(['Isso está de lado!', 'Tira e põe outra vez.', 'Olha o fio, olha o fio!']));
        // A meio do trabalho aparece o dinheiro fácil
        if (ok === 3 && nota && !m.d.tentou) { m.d.tentou = 1; d.preso = true; const a = q.em(1.9, 5.6), D = m.pessoa('jov8', a.x, a.z, q.yaw + PI, { nome: DUD }), b = q.em(0.9, 4.45); await Promise.race([m.anda(D, b.x, b.z, { v: 1.7 }), m.dorme(4)]); const e = await m.conversa(D, DUD, ['Xé, tu aí a carregar cimento de borla?', 'Há um quarto vazio lá ao fundo. À noite ninguém vê.'], [{ t: 'Este muro é a minha chave. Vai na paz', v: 0 }, { t: 'Vazio, dizes tu? Conta lá isso', v: 1 }]); if (e === 1) m.muda('lei'); m.fama({ r: 4 }); await m.fala(DUD, 'Tu é que sabes. Depois não digas que não avisei.'); m.junto(m.anda(D, ...Object.values(q.em(9, 9)).slice(0, 2), { v: 1.5 })); }
      } }); m.d.tortos = r.tortos; await m.fala(ADA, r.tortos > 3 ? 'Está de pé. Bonito não está, mas está de pé.' : 'Direitinho! Já fizeste isto antes, tu.');
    } },
    { nome: 'A chuva não espera', prepara(m) { const q = quintal(m), a = q.em(1, 1.4); m.poeJogador(a.x, a.z, q.yaw, a.y); }, async faz(m) {
      const q = quintal(m), A = adao(m, q); assentes(m, q, 6); m.tempo('chuva'); m.g.audio.thunder?.(); await m.fala(ADA, 'Chuva! Se o cimento apanha água, vai-se tudo!'); const l = q.em(4.2, 0.35), o = m.coisa(LONA, l.x, l.y, l.z, { yaw: q.yaw + 1.2 }); m.relogio(75, 'A chuva levou o cimento todo'); diz(m, A, 'A lona! Ao pé do tambor!');
      await m.pega(o, { texto: 'Pegar na lona', txt: 'Corre: a lona está ao pé do tambor da água', r: 2 }); const a = q.em(-1.15, 2.8); await m.poe({ ...a, yaw: q.yaw }, { texto: 'Estender a lona', txt: 'Estende a lona por cima do muro', r: 2 }); m.tiraCoisa(o); const e = q.v(-1.15, 0, MURO - 0.12); m.coisa(ESTENDIDA, e.x, e.y, e.z, { yaw: q.yaw });
      for (const [x, t] of [[-2.9, 'Prende a ponta da esquerda, que o vento levanta-a'], [0.55, 'Falta a ponta da direita']]) await m.usa(q.em(x, 2.95), 'Prender a ponta', 1.5, { txt: t, r: 1.4, gesto: 'mexe', barra: 'A atar a corda' }); m.semRelogio(); m.g.audio.success?.(); await m.fala(ADA, 'Nem o meu sobrinho corria assim. E ele foge bem!'); await m.fala(ADA, 'Entra, bebe um chá. Amanhã falamos da chave.');
    } },
    { nome: 'A chave', async prepara(m) { const q = quintal(m), a = q.em(0.4, 1.2); m.poeJogador(a.x, a.z, q.yaw + PI / 2, a.y); m.hora(7.1); }, async faz(m) {
      const q = quintal(m); await m.corta(['No dia seguinte', 'O cimento secou direito'], () => { m.mod.esc.muro = 1; m.n.m.quintal.t = 0; m.hora(7.1); m.g.sky.weather = 'limpo'; const a = q.em(0.4, 1.2); m.poeJogador(a.x, a.z, q.yaw + PI / 2, a.y); }); m.tempo('limpo'); const A = adao(m, q); gente(m, q, 'kotae', -3.4, 1.9, 1.4, { nome: FEF }); m.d.porta = 2;
      await m.falaCom(A, ['Olha para isto. O muro mais direito da rua.', m.d.tentou ? 'Vi o Dudu a falar contigo ontem. E vi que ficaste.' : 'Quem trabalha assim não me estraga o quarto.', 'Duas semanas sem renda. Depois são 600 por semana.'], ['Fechado, Sô Adão!', 'E o rádio, pode ser até às onze?'], { quem: ADA, txt: 'O Sô Adão está a olhar para o muro. Fala com ele' }); const c = m.coisa('chave', A.pos.x, A.pos.y + 1, A.pos.z); await m.recebe(A, c); await m.dorme(0.5); m.largaPeso(); await m.fala(ADA, 'É tua. A porta verde, ao fundo.');
    } },
  ],
};

// ---------- Esperto: uma mão lava a outra ----------
// tem: o que cada vizinho dá. Entre as mangas e as pilhas há duas trocas certas e duas que não levam a lado nenhum (mas desfazem-se)
const COISAS = ['meio quilo de sal', 'um pacote de velas', 'um pano novo', 'uma garrafa de óleo', 'um molho de jimboa', 'um cadeado', 'um saco de carvão'];
const GENTE = [['Mamã Fina', 'mama3', 'A'], ['Beto Sapateiro', 'kotaj', 'O'], ['Tia Mingota', 'zunga2', 'A'], ['Mestre Quim', 'mecan1', 'O'], ['Kota Bento', 'pesca3', 'O']];
const CLUBE = ['Penálti para os Leões do Prenda!', 'Atira… e é golo! GOLO!', 'A Ilha inteira está em pé!'];
// O que a vizinhança sabe do Sô Adão, e que serve para o convencer
const MUJIMBO = ['O Adão levantou aquele quintal sozinho, bloco a bloco.', 'O Adão não atura rádio alto depois das dez.', 'Elogia a papaieira do Adão e ganhas o homem.'];
const SACO = g => { g.sphere(0, 0.15, 0, 0.15, 0.15, 0.13, col('#c9a565'), null, 10, 8); g.box(-0.05, 0.27, -0.04, 0.05, 0.36, 0.04, col('#a98546')); };
const zeca = (m, q) => { const e = gente(m, q, 'avo2', -0.6, 6.6, 0.5, { nome: ZEC }), a = q.em(0.35, 6.75); m.coisa('radio', a.x, a.y, a.z, { yaw: q.yaw + 0.4, k: 1.1 }); return e; };

const esperto = {
  nome: 'Uma mão lava a outra', txt: 'O Tio Zeca dá a palavra por ti, se lhe arranjares pilhas para o rádio.', tempo: 'Uns 5 minutos', ganho: 'Renda mais baixa, 1 500 Kz e contactos', risco: 'Pouco: uma troca mal feita faz-te andar às voltas', kz: 1500,
  ajuda: g => (g.n.m.fama?.tem('zita') ? 'A Mana Zita já falou bem de ti por aqui' : ''),
  sai: { r: -1, txt: 'O Tio Zeca ficou sem o relato' }, fim: { r: 4, s: -2, c: { zeca: 1, adao: 1, quim: 1 } },
  etapas: [
    { nome: 'De mangas a pilhas', async faz(m) {
      const q = quintal(m), Z = zeca(m, q), n = m.n, L = baralha(COISAS), P = aVista(m, q, 5), T = [['mangas', L[0]], [L[0], L[1]], [L[1], 'quatro pilhas'], ['mangas', L[2]], [L[2], 'mangas']], X = baralha([0, 1, 2, 3, 4]).map((t, i) => { const s = P[i], e = m.pessoa(GENTE[i][1], s.x, s.z, Math.atan2(q.x - s.x, q.z - s.z), { nome: GENTE[i][0] }); return { e, nome: GENTE[i][0], quer: T[t][0], tem: T[t][1], ouvi: 0, fez: 0 }; }); let mao = 'mangas', muj = 0;
      await m.falaCom(Z, ['Hoje joga o meu clube, e o rádio morreu.', 'Arranja-me quatro pilhas e eu falo com o Adão por ti.', 'Dinheiro não tenho. Tenho mangas. Troca-as por aí.'], ['Dá cá as mangas, tio'], { quem: ZEC, txt: 'O Tio Zeca está ao pé do portão, com o rádio' }); let o = m.coisa('cabaz', Z.pos.x, Z.pos.y + 1, Z.pos.z, { k: 0.8 }); await m.recebe(Z, o);
      const texto = () => `Tens ${mao}. Pergunta à vizinhança quem troca o quê`; m.obj(texto()); let alvo = null; while (mao !== 'quatro pilhas') {
        await m.espera(() => { alvo = null; let d0 = 2.8, falta = null, f0 = 1e9; for (const x of X) { const d = m.dist(x.e); if (d < d0) { d0 = d; alvo = x; } if (!x.ouvi && d < f0) { f0 = d; falta = x; } } if (falta) { m.marcaEm(falta.e, 0.9, 2.4); m.g.setRoute(falta.e.pos.x, falta.e.pos.z, true); } else { m.semMarca(); m.g.setRoute(); } return !!alvo && n.accao('troca', `Falar com ${alvo.nome}`, { d: -2 }); });
        const x = alvo; x.ouvi = 1; const r = await m.conversa(x.e, x.nome, [x.fez && x.tem !== 'mangas' ? `Agora tenho ${x.tem}. Queria ${x.quer}.` : `Tenho ${x.tem}. Trocava por ${x.quer}.`], [{ t: `Trocar: dou ${mao}`, v: 1, ok: mao === x.quer }, { t: 'Vou ver o que arranjo', v: 0 }]); if (!r) { m.obj(texto()); continue; }
        await m.da(x.e); m.tiraCoisa(o); const novo = x.tem; x.tem = mao; x.quer = novo; mao = novo; x.fez++; o = m.coisa(mao === 'mangas' ? 'cabaz' : SACO, x.e.pos.x, x.e.pos.y + 1, x.e.pos.z, { k: 0.8 }); await m.recebe(x.e, o); if (muj < 3) { await m.fala(x.nome, MUJIMBO[muj]); m.d['muj' + muj] = 1; muj++; } m.obj(texto());
      } m.semMarca(); m.d.mujs = muj;
    } },
    { nome: 'O jogo no rádio', prepara(m) { const q = quintal(m), a = q.em(1.6, 8.2); m.poeJogador(a.x, a.z, q.yaw + PI); }, async faz(m) {
      const q = quintal(m), Z = zeca(m, q); if (!m.peso) m.leva(m.coisa(SACO, m.p.pos.x, m.p.pos.y, m.p.pos.z, { k: 0.7 })); await m.da(Z, { texto: 'Dar as pilhas ao Tio Zeca', txt: 'Leva as quatro pilhas ao Tio Zeca', r: 2.4 }); m.largaPeso(); const a = q.em(0.35, 6.75), C = m.n.m.musica?.coluna?.({ id: 'mis-zeca', x: a.x, y: a.y + 0.3, z: a.z, genero: 'semba', raio: 22, volume: 0.5 }); m.noFim(() => C?.para?.()); await m.dorme(0.8);
      for (const f of CLUBE) await m.fala('Rádio', f); m.g.audio.voz?.('claque', a.x, a.y + 1, a.z); Z.gesto?.(7, 4); await m.fala(ZEC, 'GANHÁMOS! Anda, que hoje até ao Adão dou um abraço!'); m.companheiro(Z); const A = adao(m, q); await m.perto(A, 3.4, 'Vai com o Tio Zeca falar com o Sô Adão', { quando: () => m.dist(Z) < 9 && !m.p.car });
      // Três coisas que se dizem ao senhorio: a vizinhança já te disse o que ele gosta de ouvir
      let k = 0; await m.fala(ZEC, `Adão, ${m.n.nome()} é gente minha. Ouve lá.`); const R = [[['Muita gente me pede este quarto. Porquê tu?'], [['Quero começar pelo que o kota fez aqui: bloco a bloco', 1], ['Porque o quarto é barato', 0], ['Porque o Tio Zeca mandou', 0]]], [['E barulho? Que eu às dez estou a dormir.'], [['Às dez o rádio dorme também', 1], ['Só faço festa à sexta', 0], ['O kota não ouve bem, pois não?', 0]]], [['Hum. E mais alguma coisa?'], [['Essa papaieira… nunca vi uma tão bonita', 1], ['A renda não pode baixar?', 0], ['O muro está torto', 0]]]]; for (const [f, op] of R) k += await m.conversa(A, ADA, f, baralha(op).map(([t, v]) => ({ t, v }))); m.companheiro(Z, false); m.d.boas = k; m.d.renda = k > 1 ? 450 : 550; m.d.porta = 2;
      await m.fala(ADA, k > 2 ? 'Este sabe falar! A papaieira… até me arrepiei.' : k ? 'Está bem. O Zeca não me mente há trinta anos.' : 'Pelo Zeca. Só pelo Zeca, ouviste?'); await m.fala(ADA, `São ${fmtKz(m.d.renda)} por semana. A porta verde, ao fundo.`); const c = m.coisa('chave', A.pos.x, A.pos.y + 1, A.pos.z); await m.recebe(A, c); await m.dorme(0.5); m.largaPeso(); await m.fala(ZEC, 'Agora deves-me um jogo inteiro no rádio.');
    } },
  ],
};

// ---------- Fora da lei: o quarto vazio ----------
const SOM = [['Ressona-se lá dentro. E bem alto.', 'Alguém fala a dormir: «O troco! O troco!»'], ['Um rádio baixinho. Há gente acordada.', 'Tosse. E uma cama a ranger.'], ['Nada. Nem um grilo.', 'Silêncio. Cheira a pó.']];
const RUA = [[2, 1.2], [-3.2, 0.1]], GRITO = ['Gatuno? Quem anda aí?', 'Xé! Eu vi-te!', 'Vou acender a luz toda!'];
// A Dona Fefa anda de lanterna entre as portas, a mesa e o portão. Quem é visto volta para fora
function fefa(m, q) {
  const R = [[-3.4, 0.35, 1.6, 0], [-0.2, 0.1, 1.2, PI], [2.6, 0.2, 1.6, PI], [3.2, 1.9, 1.2, -1.2], [0.4, 2.6, 2.2, 0], [-2.9, 2.7, 1.4, 1.9]].map(([x, z, p, y]) => { const a = q.em(x, z); return [a.x, a.z, p, q.yaw + y]; }), e = gente(m, q, 'kotae', -3.4, 0.4, 0, { nome: FEF }), W = new Vigias(m, { alcance: 5.2, enche: 1.35, vaza: 0.5, ouve: 5.5, texto: 'A Dona Fefa está a olhar' }); W.w = W.junta(e, R, { vel: 0.95 }); W.sustos = 0;
  ronda(m, W, async () => { W.sustos++; W.susto = true; diz(m, e, GRITO[W.sustos % 3]); m.g.audio.voz?.('susto', e.pos.x, e.pos.y + 1.5, e.pos.z, 1); m.fama({ s: 2 }); await m.corta(null, () => { const a = q.em(1.2 + (W.sustos % 2), 7.4); m.poeJogador(a.x, a.z, q.yaw + PI); W.k = 0; }); W.susto = false; diz(m, e, pick(['Deve ter sido o gato.', 'Hum. Estes ouvidos…', 'Ai se eu apanho alguém!'])); }); return W;
}
const lei = {
  nome: 'O quarto vazio', txt: 'Um dos três quartos está vazio. Entra de noite e segura-te lá dentro.', tempo: 'Uns 5 minutos', ganho: '3 500 Kz e cama já esta noite', risco: 'Alto: polícia, despejo e renda a dobrar', kz: 3500,
  sai: { s: 4, r: -1, txt: 'O Dudu vai contar isto à rua toda' }, fim: { r: -5, s: 14, c: { nando: 0 } },
  etapas: [
    { nome: 'Três portas', async faz(m) {
      await m.horario(21.5, 4, ['Mais tarde', 'A banda foi dormir']); const q = quintal(m); if (m.quem) { m.some(m.quem); m.quem = null; } m.d.vazio ??= Math.floor(Math.random() * 3); const a = q.em(2.2, 8.4), D = m.pessoa('jov8', a.x, a.z, q.yaw + PI, { nome: DUD }); if (!m.d.dudu) { await m.falaCom(D, ['São três quartos. Um está vazio desde Outubro.', 'Qual? Encosta o ouvido às portas e já sabes.', 'E cuidado com a Dona Fefa. Dorme menos do que um mocho.'], ['Encosto o ouvido. Percebi'], { quem: DUD, txt: 'O Dudu está à espera em frente ao portão' }); m.d.dudu = 1; } const W = fefa(m, q); let certo = false; const ouvi = new Set(), S = [0, 1, 2].filter(i => i !== m.d.vazio);
      while (!certo) {
        const falta = [0, 1, 2].filter(i => !ouvi.has(i)), P = i => q.porta(i); m.obj(falta.length ? 'Encosta o ouvido às portas, sem a lanterna te apanhar' : 'Já ouviste as três. Escolhe a do quarto vazio'); let i = -1; await m.espera(() => { i = -1; let d0 = 1.35; for (const k of [0, 1, 2]) { const p = P(k), d = m.dist(p); if (d < d0) { d0 = d; i = k; } } const f = falta.sort((a, b) => m.dist(P(a)) - m.dist(P(b)))[0]; if (f !== undefined) m.marcaEm(P(f), 0.7); else m.semMarca(); return i >= 0 && !W.susto && m.n.accao('ouvir', ouvi.has(i) ? `Forçar ${NOME_PORTA[i]}` : `Encostar o ouvido a ${NOME_PORTA[i].slice(2)}`.replace(' a porta', ' à porta'), { d: -3 }); });
        if (!ouvi.has(i)) { let t = 0, x = false; m.p.preso = true; m.p.yaw = q.yaw + PI; try { await m.espera(dt => { t += dt; m.g.hud.race(null, null, null, Math.min(1, t / 1.8), 'A ouvir'); if (W.susto) x = true; return x || t >= 1.8; }); } finally { m.p.preso = false; m.g.hud.race(); } if (x) { await m.dorme(1.6); continue; } ouvi.add(i); const s = i === m.d.vazio ? 2 : S.indexOf(i); await m.fala(m.n.nome(), pick(SOM[s])); continue; }
        if (i === m.d.vazio) { certo = true; break; } m.g.audio.golpe?.('chapa', 0.7, P(i).x, q.y + 1, P(i).z); diz(m, W.w.e, 'GATUNO! Nesse quarto dorme gente!'); await m.fala('Lá de dentro', 'Quem é?! Olha que eu tenho um pau de funge!'); m.fama({ s: 3 }); W.k = 1; await m.dorme(1.4); await m.espera(() => !W.susto);
      } m.semMarca(); m.d.porta = m.d.vazio;
    } },
    { nome: 'A fechadura', prepara(m) { m.hora(22); const q = quintal(m), a = q.em(1.8, 5.4); m.poeJogador(a.x, a.z, q.yaw + PI); }, async faz(m) {
      await m.horario(21.5, 4, ['Mais tarde', 'A banda foi dormir']); const q = quintal(m); if (m.quem) { m.some(m.quem); m.quem = null; } const W = m.vigias && !m.vigias.acabou ? m.vigias : fefa(m, q), i = m.d.vazio ??= 1, P = q.porta(i); m.d.porta = i; m.obj('Força a fechadura. Se a lanterna vier, larga e esconde-te'); await m.fala(m.n.nome(), 'Fechadura velha. É só falar com ela.');
      await ritmo(m, { vezes: 4, texto: 'Forçar', vel: 2.5, largo: 0.17, ponto: P, solto: true, raio: 1.3, cada: async (ok, nota) => { m.p.yaw = q.yaw + PI; gesto(m.g, 'mexe', { seg: 0.8, alvo: P }); m.g.audio.golpe?.('chave', nota ? 0.25 : 0.7, P.x, q.y + 1, P.z); if (!nota) { W.k = Math.min(0.9, W.k + 0.28); diz(m, W.w.e, 'Que barulho foi este?'); W.w.ouviu = 1.8; W.w.vira = Math.atan2(P.x - W.w.e.pos.x, P.z - W.w.e.pos.z); } } }); m.g.audio.porta?.('madeiraAbre', P.x, q.y + 1, P.z); W.fim(); await m.fala(m.n.nome(), 'Abriu. Entra… e nada de luz.');
    } },
    { nome: 'Às seis da manhã', prepara(m) { m.hora(6.1); const q = quintal(m), i = m.d.porta ?? 2, a = q.em(PORTAS[i], FRENTE + 0.8); m.poeJogador(a.x, a.z, q.yaw, a.y); }, async faz(m) {
      const q = quintal(m), i = m.d.porta ?? 2, em = () => { const a = q.em(PORTAS[i], FRENTE + 0.8); m.poeJogador(a.x, a.z, q.yaw, a.y); }; await m.corta(['Dormiste com um olho aberto', 'Seis da manhã'], () => { m.hora(6.1); em(); }); if (m.quem) { m.some(m.quem); m.quem = null; } const x = PORTAS[i], c = x > 2 ? -1 : 1, A = gente(m, q, 'kotal', x + 0.2, 1.75, PI, { nome: ADA }), F = gente(m, q, 'kotae', x + c * 1.25, 1.5, PI - c * 0.5, { nome: FEF }), V = gente(m, q, 'jov7', x - c * 0.9, 2.2, PI + 0.2, { nome: 'Vizinho' }); m.g.audio.porta?.('madeira', m.p.pos.x, q.y + 1, m.p.pos.z); diz(m, F, 'Eu bem dizia que não era o gato!'); await m.fala(ADA, 'Quem és tu, e o que é que fazes no meu quarto?!');
      const r = await m.conversa(A, ADA, ['Tens até eu contar até três.'], [{ t: 'Fico, e pago a renda a dobrar', v: 'paga' }, { t: 'O quarto estava vazio, kota. Era pena', v: 'goza' }, { t: `Dar-lhe ${fmtKz(1500)} para esquecer`, v: 'gasosa', ok: m.n.tem(1500) }]); m.d.saiu = r;
      if (r === 'gasosa') { m.n.paga(1500, 'Para o Sô Adão esquecer'); m.fama({ s: 3 }); await m.fala(ADA, 'Isto não paga a falta de respeito. Mas ajuda.'); }
      if (r === 'goza') { // segura-se a porta e, se não der, foge-se
        await m.fala(ADA, 'Pena vais ter tu! Vizinhos! GATUNO!'); const P = q.porta(i); A.gesto?.(34, 6); V.gesto?.(34, 6); const s = await ritmo(m, { vezes: 4, texto: 'Segurar a porta', txt: 'Empurram a porta! Segura-a no verde', vel: 2.9, largo: 0.19, cada: async (ok, nota) => { m.g.audio.porta?.('madeira', P.x, q.y + 1, P.z); if (!nota) m.g.player.hurt?.(4, 'queda'); diz(m, pick([A, V]), pick(['Abre isso!', 'Força, vizinho!', 'Mais um empurrão!'])); } }); m.d.segurou = s.tortos < 3 ? 1 : 0; await m.fala(FEF, 'Já chamei a polícia. Vêm aí!'); const b = q.em(2, 6.2); await m.vai(b.x, b.z, { txt: 'Sai pelo portão antes que cheguem', r: 2.2, pe: true }); await m.policia(1, 'Desaparece até a poeira assentar'); m.obj(''); await m.dorme(0.6); await m.fala(DUD, 'O Adão acalmou. Volta lá e fala bem, mas com kumbu.'); const y = q.em(1.9, 0.9); await m.anda(A, y.x, y.z, { v: 2 }).catch(() => {}); A.yaw = q.yaw; m.vivo(); await m.falaCom(A, ['Voltaste. Tens lata, tu.', 'O quarto está vazio há três meses, e isso também me custa.'], ['Pago a renda a dobrar', 'Desculpa, kota. Pago o que for'], { quem: ADA, txt: 'Volta ao quintal e fala com o Sô Adão' }); }
      m.d.renda = 900; await m.fala(ADA, `${fmtKz(900)} por semana, e à cabeça. Falhas uma, vais para a rua.`); m.mod.esc.adao = 'mal'; await m.fala(FEF, 'E eu fico de olho em ti.');
    } },
  ],
};

// ---------- O fim é o mesmo: uma chave no bolso ----------
const TRATO = { honesto: [600, 336], esperto: [450, 168], lei: [900, 168] };
const DENTRO = { honesto: 'As mãos doem, mas a chave é minha.', esperto: 'Umas mangas, quatro pilhas… e um quarto.', lei: 'Há um envelope debaixo do colchão. O outro esqueceu-se dele.' };
const quarto = { nome: 'O teu quarto', prepara(m) { const q = quintal(m), a = q.em(1.6, 2); m.poeJogador(a.x, a.z, q.yaw + PI, a.y); }, async faz(m) {
  const q = quintal(m), E = m.mod.esc, C = m.n.m.casas, c = m.n.m.trilhos.caminho('banda') || 'honesto', [renda, pago] = TRATO[c]; E.quintal = q.nome; E.porta = m.d.porta ?? 2; C.poeBanda(q.nome, E.porta); if (!C.tem('banda')) { await C.assina('banda', 'renda', m.d.renda || renda, true); C.c.banda.pago = pago; } const F = C.F.banda; m.obj(`Abre ${NOME_PORTA[E.porta]}`); await m.espera(() => { if (m.n.dentro?.id === QUARTO) return true; m.marcaEm(F, 0.8); m.g.setRoute(F.x, F.z, true); return false; }); m.semMarca(); m.obj(''); await m.dorme(1); await m.fala(m.n.nome(), DENTRO[c]); await m.fala(m.n.nome(), 'Um colchão, uma janela e uma porta que fecha. Já é um começo.');
} };

export const banda = {
  id: 'banda', t: 'Chegar à banda', objetivo: 'Arranjar um quarto na banda', quem: ADA, look: 'kotal', exacto: true, sim: 'Vou arranjar maneira', nao: 'Volto mais tarde', fim: 'Chaves na mão', salas: [QUARTO],
  at: (c, n) => { const q = n.m.quintal.meu, a = q.em(1.9, 0.9); return { ...a, yaw: q.yaw }; },
  antes: ['Procuras quarto? Tenho um ao fundo do quintal.', 'Mas chave minha não vai parar a qualquer mão.', 'Diz-me lá como é que a vais ganhar.'], volta: ['Ainda por aqui? O quarto continua livre.', 'Acaba o que começaste, ou arranja outra maneira.'],
  premio: m => banda.caminhos[m.n.m.trilhos.caminho('banda')]?.kz || 1500, caminhos: { honesto, esperto, lei }, acaba: [quarto], leva: d => ({ q: d.q, ...(d.tentou && { tentou: 1 }) }),
};
