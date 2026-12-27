// História «Luz no bairro», capítulos 9 e 10: um posto de saúde às escuras e um contabilista que só fala com quem dança.
// Quem escurece o bairro é js/mod/apagao.js; os lugares estão em luz_sitios.js. Tudo inventado.
import * as THREE from 'three';
import { col } from '../geo.js';
import { POSE } from '../gente/poses.js';
import { cil } from './guiao.js';
import { objecto } from '../gente/aderecos.js';
import { dancar, qualNota } from '../noite/sessao.js';
import { em, vira, beira, brilho, relogio, paraSala, paraRua, semFicarDentro, naSala, passeia, ALTO, V } from './luz_ajuda.js';
const { PI, sin, cos, hypot, random, min, max, floor, round } = Math;
const JUD = 'Mana Judite', ALI = 'Enfermeira Alice', QUI = 'Mestre Quim', NAD = 'Nádia Relâmpago', SIM = 'Simão Vírgula', DAR = 'Dário', DOU = 'Doutor Comissão', BIC = 'Bicudo', MEI = 'Meia-Dose';

const lugar = (c, k, x, z, yaw = 0) => c.luz?.[k] || { x, z, y: c.ground(x, z), yaw }, posto = c => lugar(c, 'posto', 836, -354), quim = c => lugar(c, 'quim', 750, -584);
export const haLuz = c => !!(c.luz?.posto?.ger && c.luz?.cabine && c.luz?.quim);

// ================= 9 · Quando a luz foi =================
// O posto com gerador: é o que fica aceso quando o bairro inteiro se apaga
export const abrigo = c => { const p = posto(c), q = (u, d, h, s, a) => { const k = em(p, u, d); return { x: k.x, y: p.y + h, z: k.z, s, a }; }; return { x: p.x, z: p.z + 1.4 * cos(p.yaw), r: 17, ger: p.ger, pontos: [q(-0.42, -0.96, 1.65, 0.85, 0.5), q(0.42, -0.96, 1.65, 0.85, 0.5), q(0, -0.6, 2.62, 2.6, 0.2)] }; };
// Põe (ou volta a pôr) o bairro às escuras; a luz volta sozinha se a missão acabar a meio
function escurece(m, calado = true) { const A = m.n.m.apagao, p = posto(m.c), h = m.g.sky.hour; if (h > 4.6 && h < 21.8) m.hora(22.1); if (!A || m.escuro) return; m.escuro = 1; A.abriga(null); A.apaga(p.x, p.z, 175, { seg: Infinity, dono: 'luz', calado }); m.noFim(() => { if (A.c?.dono === 'luz' && A.c.fase !== 'volta') A.volta(5); A.abriga(m.mod.esc.posto ? abrigo(m.c) : null); }); }
const roupa = { variante: 0 }, judite = m => { if (m.jud && !m.jud.gone) return m.jud; const q = em(posto(m.c), -1.9, 1.9); return m.jud = m.quem && !m.quem.gone ? m.quem : m.pessoa('kotae', q.x, q.z, 0, { nome: JUD, set: roupa }); };
const alice = (m, u = 1.7, d = 1.1) => { if (m.ali && !m.ali.gone) return m.ali; const p = posto(m.c), q = em(p, u, d); return m.ali = m.pessoa('enferm', q.x, q.z, p.yaw, { nome: ALI, set: roupa }); };
// Velas atrás dos vidros da porta, enquanto não houver melhor
function velas(m) { const g = m.g, p = posto(m.c), L = [[-0.5, -0.98, 1.5], [0.36, -0.98, 1.56], [0.5, -0.98, 1.44]].map(([u, d, h]) => ({ ...em(p, u, d), h })); return brilho(m, b => { for (const [i, q] of L.entries()) { const f = 0.8 + 0.2 * sin(g.time * 9 + i * 4) * sin(g.time * 5.3 + i); b.add({ x: q.x, y: p.y + q.h, z: q.z, l: 0.05, s0: 0.62 * f, s1: 0.62 * f, r: 1.9, g: 0.95, b: 0.3, a: 0.5 }); } }); }
// Corda do gerador: um fecho a correr e o motor a tossir. pega: desta vez fica a trabalhar
function corda(g, q, pega) { const A = g.audio, v = max(0.15, A.longe?.(hypot(q.x - g.focus.x, q.z - g.focus.z), 40) ?? 1); A.burst?.(0.2, 700, 2100, 0.3 * v, 'bandpass', 1.4); for (let i = 0; i < (pega ? 9 : 3); i++) { const t = 0.2 + i * (pega ? 0.13 - i * 0.008 : 0.19); A.tone?.(74 + i * (pega ? 5 : -7), 40, 0.13, 0.3 * v, 'sawtooth', t); A.burst?.(0.09, 420, 120, 0.22 * v, 'lowpass', 0.8, t); } for (let i = 0; i < (pega ? 5 : 3); i++) g.fx.smoke?.add?.({ x: q.x + 0.36, y: q.y + 0.1, z: q.z - 0.3, vx: 0.3 * random(), vy: 0.7 + random() * 0.4, vz: 0.2, l: 1.5, s0: 0.12, s1: 0.9, r: 0.16, g: 0.16, b: 0.17, a: 0.4 }); }
const regulador = b => { b.box(-0.055, 0, -0.03, 0.055, 0.085, 0.03, col('#2b2f33'), null, true); b.box(-0.045, 0.085, -0.022, 0.045, 0.095, 0.022, col('#9aa0a6'), null, true); for (const [x, c] of [[-0.03, '#c8391f'], [0, '#e2b13c'], [0.03, '#2f8a4a']]) b.tube([[x, 0.02, 0.03], [x * 1.6, 0, 0.07], [x * 2.4, -0.05, 0.075]], 0.006, 5, col(c), null); };

// ---------- Foi-se ----------
async function escuro(m) {
  const g = m.g, n = m.n, A = n.m.apagao, p = posto(m.c), I = g.input, jud = judite(m), G = { x: p.ger.x, z: p.ger.z, y: p.y + 0.45 }; m.semPolicia(true); m.escuta('apagao', on => { if (on) velas(m); });
  // O temporizador do telhado está marcado para as dez: é a essa hora que tudo se apaga
  await m.corta(['Dez menos dois', 'À porta do posto de saúde'], () => { const q = em(p, -0.5, 3.1); m.poeJogador(q.x, q.z, p.yaw + PI + 0.12); jud.yaw = vira(jud, q); m.hora(21.985); }, 1.3); await m.fala(JUD, 'Olha as horas. Todas as noites é isto.'); await m.dorme(0.5); m.hora(22); escurece(m, false); await m.dorme(1.1); await m.fala(JUD, 'Dez em ponto. Outra vez.');
  const a = em(p, 0, -0.45), b = em(p, 1.7, 1.1); g.audio.porta?.('abre', a.x, p.y + 1, a.z); const ali = m.ali = m.pessoa('enferm', a.x, a.z, p.yaw, { nome: ALI, face: false, set: roupa }); m.junto(m.anda(ali, b.x, b.z, { v: 2.4, r: 0.4 })); await m.fala(ALI, 'O gerador não pega! E há um bebé a nascer!');
  if (A && !A.tocha) { A.pede = true; m.noFim(() => { A.pede = false; }); const t = g.time + 15; m.obj(I.touch?.on ? 'Acende a lanterna: botão em cima, à direita' : 'Acende a lanterna: tecla L'); await m.espera(() => A.tocha || g.time > t); A.pede = false; m.obj(''); m.junto(m.fala(JUD, A.tocha ? 'Isso! Alumia aqui o gerador.' : 'Eu alumio. Anda ver o gerador.')); }
  await m.usa(G, 'Ver o gerador', 1.7, { gesto: 'mexe', txt: 'Vê o que tem o gerador', barra: 'À procura da avaria' });
  const r = await m.conversa(ali, ALI, ['O motor está bom. Falta isto, vês? Um buraco e três fios soltos.', 'É o regulador. É o terceiro posto a quem ele desaparece.'], ['Alguém anda a levá-los', 'Onde se arranja outro?', 'E a mãe, aguenta?']);
  await m.conversa(ali, ALI, ['Também acho. Mas hoje não há tempo.', 'De noite? Só quem trabalha de noite.', 'Aguenta melhor do que nós. As velas é que não.'][r] || 'Depressa, por favor.', null);
  jud.yaw = vira(jud, m.p); await m.conversa(jud, JUD, ['O Mestre Quim, no Hoji-ya-Henda. Tem de tudo.', 'Leva a mota. Temos velas para três minutos.'], null);
}
// ---------- A peça ----------
async function peca(m) {
  const g = m.g, n = m.n, p = posto(m.c), q = quim(m.c), jud = judite(m), MSG = 'As velas acabaram. A mãe foi para outro hospital'; m.semPolicia(true); escurece(m); velas(m); alice(m); const ali = m.ali, D = em(p, 0, -0.4); m.junto(m.anda(ali, D.x, D.z, { v: 1.8, r: 0.5 }).then(() => m.some(ali)));
  const B = beira(m, m.d.peca ? em(q, 2.6, 4) : em(p, 2.4, 4), 0.9), v = m.d.v = m.veiculo('mota', B.x, B.z, B.yaw); if (v) v.lock = null;
  if (!m.d.peca) {
    relogio(m, 200, MSG); const k = em(q, 1.1, 0.35), e = m.pessoa('mecan1', k.x, k.z, q.yaw, { nome: QUI, set: roupa }); e?.gesto?.(POSE.trabalha, 1e9); m.junto((async () => { await m.dorme(2.2); await m.fala(JUD, 'Corre! Eu seguro a vela.'); })());
    await m.vai(em(q, 0, 3), { txt: 'Vai à oficina do Mestre Quim, no Hoji-ya-Henda', r: 5.5 }); e?.larga?.(); await m.falaCom(e, ['A esta hora, só atendo quem sabe o que quer.', 'Peça de gerador. Quantos fios?'], null, { txt: 'Fala com o Mestre Quim' });
    const ja = new Set(); for (;;) { const r = await m.conversa(e, QUI, ja.size ? 'Pensa outra vez. Quantos fios viste?' : 'Conta pelos dedos. Eu espero.', [['Dois', 2], ['Três', 3], ['Quatro', 4]].map(([t, v]) => ({ t, v, ok: !ja.has(v) }))); if (r === 3) break; ja.add(r); g.audio.ui?.(2); await m.conversa(e, QUI, r === 2 ? 'Dois? Isso é campainha de porta.' : 'Quatro? Isso é para barco.', null); }
    const r = await m.conversa(e, QUI, ['Três. É o regulador. Só tenho este.', 'Os outros, levou-os um homem de fato. Pagou o dobro.'], [{ t: 'É para o posto de saúde. Há um parto', v: 1 }, { t: 'E quanto é que custa?', v: 0 }]);
    e?.gesto?.(POSE.mostra, 1.6); await m.conversa(e, QUI, r ? 'E estás aqui a conversar? Toma. Corre!' : ['Mil e quinhentos.', 'É para o posto? Então é zero. Corre!'], null); m.d.peca = 1; g.audio.success?.(); g.hud.toast('Levas o regulador no bolso', 'bom');
  } else relogio(m, 100, MSG);
  await m.vai(em(p, 1, 3.2), { txt: 'Volta ao posto de saúde do Rangel', r: 5 }); m.semRelogio();
}
// ---------- Três fios e uma corda ----------
async function encaixa(m) {
  const g = m.g, A = m.n.m.apagao, p = posto(m.c), G = { x: p.ger.x, z: p.ger.z, y: p.y + 0.45 }; m.semPolicia(true); escurece(m); const fora = velas(m), jud = judite(m), ali = alice(m, 2.3, 0.9); ali.face = true; m.junto(m.fala(ALI, 'Depressa, a última vela está no fim!'));
  await m.usa(G, 'Encaixar o regulador', 2.6, { gesto: 'mexe', txt: 'Encaixa a peça no gerador', barra: 'Vermelho com vermelho…' }); { const q = em({ ...p.ger }, -0.24, 0.24); m.coisa(regulador, q.x, p.y + 0.24, q.z, { yaw: p.yaw }); } m.junto(m.fala(JUD, 'Já está? Agora é a corda!'));
  for (let k = 0; k < 2; k++) { await m.usa(G, k ? 'Puxar com mais força' : 'Puxar a corda', 1.3, { gesto: 'puxa', txt: k ? 'Outra vez, com força' : 'Puxa a corda do gerador', arranca: () => { let t = 0; m.junto(m.espera(dt => { t += dt; if (t < 0.45) return false; corda(g, G, k > 0); return true; })); } }); if (!k) m.junto(m.fala(ALI, 'Tossiu! Já é bom sinal.')); }
  A?.abriga(abrigo(m.c)); await m.dorme(1.3); fora(); g.audio.voz?.('claque', p.x, p.y + 1.6, p.z - 3); await m.fala(ALI, 'Já se vê! Mas só há gasóleo para meia hora.'); const D = em(p, 0, -0.4); m.junto(m.anda(ali, D.x, D.z, { v: 2.2, r: 0.5 }).then(() => m.some(ali)));
  const q = m.c.luz.cabine, P = (x, z, h) => { const k = q.W(x, z); return [k.x, q.y + h, k.z]; }; const larga = faiscas(m, () => ponta(q)); larga.forte = true; jud.yaw = vira(jud, m.p); await m.fala(JUD, 'Meia hora não chega. Falta a luz da rua.');
  await m.cena([{ de: P(7.2, -1.74, 3), ate: P(4.7, -1.5, 3.9), olha: P(0.1, 0.1, 2.75), seg: 5, fala: [JUD, 'Vês ali a faiscar? É o PT 14. Caiu um cabo no telhado.'] }]); larga();
}
// ---------- O PT 14: alavanca, telhado e um relógio que não devia lá estar ----------
const ponta = q => ({ ...q.W(0.62, 0.35), y: q.y + q.H + 0.05 });
// O cabo solto a faiscar de vez em quando; ao longe vê-se o clarão. Devolve quem o cala
function faiscas(m, onde) { const g = m.g, A = g.audio; let t = 0.4, ate = 0; const cala = brilho(m, (b, dt) => { const q = onde(), F = cala?.forte; if ((t -= dt || 0.016) < 0) { t = F ? 0.16 + random() * 0.5 : 0.5 + random() * 2.1; ate = g.time + (F ? 0.13 : 0.07) + random() * 0.08; g.fx.sparks(q, F ? 13 : 7); g.fx.luz?.(q.x, q.y + 1.3, q.z, F ? 34 : 24, [4, 6.4, 10], F ? 0.24 : 0.15); const v = A.longe?.(hypot(q.x - g.focus.x, q.z - g.focus.z), 60) || 0; if (v > 0.01) { A.burst?.(0.06, 5400, 2600, 0.5 * v, 'highpass'); A.tone?.(100, 98, 0.1, 0.25 * v, 'sawtooth'); } } if (g.time < ate) { b.add({ x: q.x, y: q.y + 0.1, z: q.z, l: 0.05, s0: 4.2, s1: 4.2, r: 0.7, g: 1, b: 1.8, a: 0.5 }); b.add({ x: q.x, y: q.y + 0.05, z: q.z, l: 0.05, s0: 0.5, s1: 0.5, r: 3, g: 3.4, b: 4, a: 0.95 }); } }); return cala; }
// Mostrador do temporizador: um relógio de vinte e quatro horas, dois pinos e um selo de chumbo
function mostrador() { const k = document.createElement('canvas'), c = k.getContext('2d'); k.width = 256; k.height = 320; c.fillStyle = '#e9e6dc'; c.fillRect(0, 0, 256, 320); c.strokeStyle = '#8b8d8c'; c.lineWidth = 8; c.strokeRect(4, 4, 248, 312); c.translate(128, 122); c.fillStyle = '#fbfaf4'; c.beginPath(); c.arc(0, 0, 96, 0, 7); c.fill(); c.lineWidth = 5; c.strokeStyle = '#2a2c2e'; c.stroke(); c.fillStyle = '#23262a'; c.font = '700 19px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let h = 0; h < 24; h++) { const a = h / 24 * 2 * PI, s = sin(a), d = -cos(a); if (h % 3 === 0) c.fillText(h, s * 72, d * 72); c.fillRect(s * 88 - 2, d * 88 - 2, 4, 4); } for (const [h, cor] of [[22, '#c8391f'], [5, '#2f8a4a']]) { const a = h / 24 * 2 * PI; c.fillStyle = cor; c.beginPath(); c.arc(sin(a) * 94, -cos(a) * 94, 12, 0, 7); c.fill(); } const a = 22 / 24 * 2 * PI; c.lineWidth = 9; c.strokeStyle = '#23262a'; c.beginPath(); c.moveTo(-sin(a) * 16, cos(a) * 16); c.lineTo(sin(a) * 60, -cos(a) * 60); c.stroke(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#c8391f'; c.font = '800 21px Arial'; c.fillText('DESLIGA 22 H', 128, 240); c.strokeStyle = '#777'; c.lineWidth = 3; c.beginPath(); c.moveTo(40, 262); c.quadraticCurveTo(92, 250, 128, 276); c.stroke(); c.fillStyle = '#8f9498'; c.beginPath(); c.arc(150, 284, 28, 0, 7); c.fill(); c.strokeStyle = '#5f6468'; c.stroke(); c.fillStyle = '#2c3033'; c.font = '800 23px Georgia'; c.fillText('S.G.', 150, 285); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
async function cabo(m) {
  const g = m.g, n = m.n, p = m.p, A = n.m.apagao, c = m.c, q = c.luz.cabine, W = q.W, H = m.mod, alto = () => p.pos.y > q.y + 2.2; m.semPolicia(true); escurece(m); if (A && !A.abrigo) A.abriga(abrigo(c)); const jud = judite(m);
  // Alavanca: caixa cinzenta na parede e um braço vermelho que roda
  const L0 = W(1.1, 1.37), mao = { ...W(1.1, 1.5), y: 0 }, cx = m.coisa(b => { b.box(-0.11, -0.2, 0, 0.11, 0.2, 0.09, col('#7f878c'), null, true); b.box(-0.025, -0.15, 0.09, 0.025, 0.15, 0.1, col('#23272a'), null, true); b.box(-0.09, 0.11, 0.09, -0.04, 0.16, 0.1, col('#c8391f'), null, true); b.box(-0.09, -0.16, 0.09, -0.04, -0.11, 0.1, col('#2f8a4a'), null, true); }, L0.x, q.y + 1.3, L0.z, { yaw: q.yaw }), P1 = W(1.1, 1.46), br = m.coisa(b => { b.box(-0.016, 0, -0.016, 0.016, 0.27, 0.016, col('#b9bfc4'), null, true); b.sphere(0, 0.29, 0, 0.04, 0.05, 0.04, col('#c8391f'), null, 10, 8); }, P1.x, q.y + 1.3, P1.z, { yaw: q.yaw }); br.rotation.order = 'YXZ'; void cx;
  const roda = t => { br.rotation.x = t; mao.y = q.y + 1.3 + cos(t) * 0.29; const z = 1.46 + sin(t) * 0.29, k = W(1.1, z); mao.x = k.x; mao.z = k.z; }, muda = (de, ate) => { let t = 0; m.junto(m.espera(dt => { t += dt; const k = min(1, max(0, (t - 0.3) / 0.45)), s = k * k * (3 - 2 * k); roda(de + (ate - de) * s); if (k < 1) return false; const e = g.audio; e.burst?.(0.06, 1500, 300, 0.4, 'bandpass'); e.tone?.(150, 60, 0.16, 0.3, 'square'); return true; })); }; const CIMA = 0.5, BAIXO = 2.55; roda(m.d.baixa ? BAIXO : CIMA);
  // O cabo: vem do poste, cai no telhado e fica a faiscar enquanto houver corrente
  const S = q.poste || [W(9, -9).x, q.y + 5.1, W(9, -9).z], fio = pts => m.coisa(b => b.tube(pts, 0.018, 5, col('#15181a'), null), 0, 0, 0), T = (x, z, h) => { const k = W(x, z); return [k.x, q.y + h, k.z]; }, arco = (a, b, f) => { const L = []; for (let i = 0; i <= 9; i++) { const t = i / 9; L.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sin(t * PI) * f, a[2] + (b[2] - a[2]) * t]); } return L; }, R = q.H + 0.02; let solto = fio([...arco(S, T(1.5, -1.15, R + 0.05), 1.6), T(1.2, -0.7, R), T(0.75, -0.35, R), T(0.95, 0.05, R), T(0.62, 0.35, R + 0.04)]); let viva = !m.d.baixa; const cala = viva ? faiscas(m, () => ponta(q)) : () => {}; { const k = W(1.17, 1.48); brilho(m, b => { const v = viva ? 0.75 + 0.25 * sin(g.time * 6) : 0.8; b.add({ x: k.x, y: q.y + 1.44, z: k.z, l: 0.05, s0: 0.34, s1: 0.34, r: viva ? 2.2 : 0.3, g: viva ? 0.9 : 1.9, b: viva ? 0.1 : 0.5, a: 0.6 * v }); b.add({ x: k.x, y: q.y + 1.44, z: k.z, l: 0.05, s0: 0.05, s1: 0.05, r: viva ? 5 : 1.4, g: viva ? 3 : 4.6, b: 1, a: 1 }); }); }
  // Quem mexe no cabo com a corrente ligada leva um susto
  m.junto(m.espera(() => { if (!viva) return true; const k = ponta(q); if (alto() && hypot(k.x - p.pos.x, k.z - p.pos.z) < 1.5 && n.accao('m:cabo0', 'Mexer no cabo', { d: -2 })) { g.fx.sparks(k, 26); m.clarao(); g.audio.burst?.(0.16, 6000, 1500, 0.5, 'highpass'); if (p.health > 30) p.hurt?.(14); const a = vira(k, p.pos); p.ragdoll?.(V(sin(a) * 2.2, 2.2, cos(a) * 2.2)); m.junto(m.fala(JUD, 'Eu avisei! Primeiro a alavanca!')); } return false; }));
  if (!m.d.baixa) {
    m.companheiro(jud); m.junto((async () => { await m.dorme(2); for (const t of ['Primeiro baixa a alavanca. Só depois mexes no cabo.', 'Eu gosto de ti com cabelo.']) if (!m.d.baixa) await m.fala(JUD, t); })()); await m.vai(W(1, 3.4), { txt: 'Vai à cabine eléctrica, o PT 14', r: 3.2, pe: true }); m.companheiro(jud, false); { const k = W(-1.9, 3.3); m.junto(m.anda(jud, k.x, k.z, { v: 1.8, yaw: q.yaw + PI })); }
    await m.usa(mao, 'Baixar a alavanca', 1.2, { gesto: 'pega', anel: 0.45, alt: 0.3, txt: 'Baixa a alavanca da cabine', quando: () => !alto(), arranca: () => muda(CIMA, BAIXO) }); viva = false; cala(); m.d.baixa = 1; m.junto(m.fala(JUD, 'Calou-se. Agora sobe pelos caixotes.'));
  }
  if (!alto()) { g.hud.hint('Encosta-te ao caixote e carrega em <b>Espaço</b>', 8, 'Encosta-te ao caixote e toca em Saltar'); m.marcaEm(q.base, 1, 1.4); g.setRoute(q.base.x, q.base.z, true); m.obj('Trepa pelos caixotes até ao telhado'); await m.espera(() => { const d = m.dist(q.base) < 3.4 || p.pos.y > q.y + 0.5; m.marcaEm(d ? { ...q.topo } : q.base, d ? 0.8 : 1, 1.4); return alto() && hypot(p.pos.x - q.topo.x, p.pos.z - q.topo.z) < 2; }); m.semMarca(); }
  // O relógio preso à caixa
  if (!H.esc.relogio) {
    const t = mostrador(), k = W(-0.45, -0.505), r = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), g.M.quadro(t, 0.3)); r.position.set(k.x, q.y + q.H + 0.36, k.z); r.rotation.y = q.yaw; g.scene.add(r); const some = () => { r.removeFromParent(); r.geometry.dispose(); r.material.dispose(); t.dispose(); }; m.noFim(some); const O = { x: k.x, y: q.y + q.H + 0.36, z: k.z };
    await m.usa(O, 'Ver o que está preso à caixa', 0.9, { gesto: 'mexe', r: 1.6, alt: 0.5, anel: 0.5, txt: 'Há uma coisa presa à caixa' }); const ve = p.b.root; const D = W(-0.28, 0.32), D2 = W(-0.36, 0.16); m.noFim(() => { ve.visible = true; });
    await m.cena([{ de: [D.x, O.y + 0.12, D.z], ate: [D2.x, O.y + 0.05, D2.z], olha: [O.x, O.y, O.z], fov: 38, seg: 4.6, fala: [n.nome(), 'Um relógio, marcado para as dez da noite. E um selo: S.G.'], faz: () => { ve.visible = false; } }]); ve.visible = true; jud.yaw = vira(jud, p); jud.face = true;
    const e = await m.escolha('relogio', jud, JUD, ['Um relógio? Num telhado?', 'Então a luz não se vai embora. Alguém a manda embora!'], [{ t: 'Levo-o comigo. Isto é uma prova', v: 'prova' }, { t: 'Parto-o já aqui', v: 'partido' }]); if (e === 'partido') { some(); g.fx.vidro?.(O, 16); g.audio.burst?.(0.12, 3200, 900, 0.4, 'bandpass'); g.audio.burst?.(0.2, 5200, 2600, 0.25, 'highpass', 1, 0.05); m.junto(m.fala(JUD, 'Que rico barulho. Mas não esqueças o selo: S.G.')); } else { some(); g.audio.ui?.(1); g.hud.toast('Guardaste o relógio com o selo S.G.', 'bom'); m.junto(m.fala(JUD, 'Guarda-o bem. Alguém vai ter de o explicar.')); }
  }
  { const k = ponta(q); await m.usa(k, 'Ligar o cabo', 3, { gesto: 'apanha', r: 1.7, alt: 0.5, anel: 0.5, txt: 'Liga o cabo caído', barra: 'A apertar o cabo ao isolador', arranca: () => { let t = 0, i = 0; m.junto(m.espera(dt => { t += dt; if (t > 0.6 + i * 0.32) { i++; g.audio.burst?.(0.03, 2600, 1400, 0.18, 'bandpass'); } return t > 2.8; })); } }); m.tiraCoisa(solto); solto = fio(arco(S, T(1.15, -0.7, q.H - 0.13 + 2.32), 1.4)); fio([T(1.15, -0.7, q.H - 0.13 + 2.32), T(0.8, -0.72, q.H + 1.2), T(0.1, -0.72, q.H + 0.72), T(-0.2, -0.72, q.H + 0.6)]); }
  await m.usa(mao, 'Subir a alavanca', 1.2, { gesto: 'pega', anel: 0.45, alt: 0.3, txt: 'Desce e volta a subir a alavanca', quando: () => !alto(), arranca: () => muda(BAIXO, CIMA) }); m.d.baixa = 0; await luzVeio(m);
}
async function luzVeio(m) {
  const g = m.g, A = m.n.m.apagao, q = m.c.luz.cabine, jud = judite(m), p = posto(m.c), P = (x, z, h) => { const k = q.W(x, z); return [k.x, q.y + h, k.z]; }, J = jud.pos; await m.fala(JUD, 'Um… dois… três!', 1.6); m.junto(A?.volta(9));
  await m.cena([
    { de: P(6.6, -1.7, 1.9), ate: P(6.2, -1.9, 6.4), olha: P(0, 0.6, 2.1), olhaAte: P(-13, 7, 2.4), seg: 4.4 },
    { de: [p.x + 38, p.y + 30, p.z + 74], ate: [p.x + 14, p.y + 36, p.z + 84], olha: [p.x - 6, p.y, p.z - 30], seg: 5.2 },
    { de: [J.x + sin(jud.yaw + 0.5) * 2, J.y + 1.6, J.z + cos(jud.yaw + 0.5) * 2], olha: jud, fov: 44, fala: [JUD, 'Ouves? É a rua toda a gritar.'], faz: () => jud.gesto?.(POSE.festeja, 3) },
  ]);
}
// ---------- Uma menina ----------
// Choro de recém-nascido atrás de uma porta: gritos curtos que sobem, tremem e caem
export function choro(g, x, z, n = 5) { const A = g.audio, C = A.ctx, v = A.longe?.(hypot(x - g.focus.x, z - g.focus.z), 60) ?? 1; if (!A.ok || !C || v < 0.01) return 0; const F = C.createBiquadFilter(), G = C.createGain(); F.type = 'lowpass'; F.frequency.value = 2100; G.gain.value = min(1, v * 2.2); F.connect(G); G.connect(A.out); let t = C.currentTime + 0.05; const t0 = t; for (let i = 0; i < n; i++) { const f = 415 + random() * 50, d = 0.55 + random() * 0.4, T = C.createOscillator(), Q = C.createGain(), a = C.createGain(); T.frequency.value = 7.5 + random() * 2; Q.gain.value = 13; T.connect(Q); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.2, t + 0.06); a.gain.setValueAtTime(0.18, t + d * 0.65); a.gain.linearRampToValueAtTime(0, t + d); a.connect(F); for (const [k, w, forma] of [[1, 0.6, 'sawtooth'], [2, 0.35, 'triangle'], [3.01, 0.16, 'sine']]) { const o = C.createOscillator(), b = C.createGain(); o.type = forma; o.frequency.setValueAtTime(f * k * 0.9, t); o.frequency.linearRampToValueAtTime(f * k * 1.24, t + d * 0.22); o.frequency.linearRampToValueAtTime(f * k * 1.14, t + d * 0.68); o.frequency.exponentialRampToValueAtTime(f * k * 0.82, t + d); Q.connect(o.frequency); b.gain.value = w; o.connect(b); b.connect(a); o.start(t); o.stop(t + d + 0.02); } T.start(t); T.stop(t + d + 0.02); t += d + 0.16 + random() * 0.18; } return t - t0; }
async function nasce(m) {
  const g = m.g, c = m.c, p = posto(c), jud = judite(m), H = m.mod, E = (u, d, yaw, look, v) => { const q = em(p, u, d); return [q.x, p.y, q.z, yaw ?? vira(q, em(p, 0, -0.5)), look, v]; }; m.semPolicia(true); const G = m.multidao({ x: p.x, z: em(p, 0, 2).z, y: p.y, raio: 5, pose: 'conversa', forca: 0.35, lugares: [E(-2.2, 1.2, null, 'mama3', 1), E(-3.3, 2.3, null, 'jov2', 0), E(-1.5, 2.6, null, 'zunga5', 0), E(2.1, 1.5, null, 'avo1', 1), E(2.9, 2.6, null, 'jov8', 2), E(4.2, 1.9, null, 'mama5', 0), E(-4.4, 1.3, null, 'estiv1', 1)] });
  m.companheiro(jud); await m.vai(em(p, 0.2, 3.1), { txt: 'Volta ao posto de saúde', r: 2.6, pe: true, alt: 2.6 }); m.companheiro(jud, false); { const k = em(p, 1.5, 3.2); m.junto(m.anda(jud, k.x, k.z, { v: 1.4 })); } const pose = k => { for (const e of G?.g || []) e.kk = k; }; pose(POSE.olha); await m.dorme(0.8); const D = em(p, 0, -0.9), Z = (u, d, h) => { const k = em(p, u, d); return [k.x, p.y + h, k.z]; };
  await m.cena([{ de: Z(-5.4, 3.2, 2.9), ate: Z(-3.4, 3.4, 2.5), olha: Z(0.1, 0, 1.35), seg: 3.4, fala: ['Vizinhança', 'Chiu! Ouçam…'], faz: () => { let t = 0; m.junto(m.espera(dt => { t += dt; if (t < 1.5) return false; choro(g, D.x, D.z); return true; })); } }, { de: Z(1.3, 2.3, 1.7), ate: Z(0.7, 1.5, 1.62), olha: Z(0, -1, 1.55), fov: 46, seg: 2.4 }]);
  pose(); G?.reage?.('aplauso', 6); g.audio.voz?.('claque', p.x + 3, p.y + 1.6, p.z + 1); await m.dorme(1.2);
  const a = em(p, 0, -0.35), b = em(p, 0.2, 1); g.audio.porta?.('abre', a.x, p.y + 1, a.z); if (m.ali && !m.ali.gone) m.some(m.ali); const ali = m.ali = m.pessoa('enferm', a.x, a.z, p.yaw, { nome: ALI, face: false, set: roupa }); m.junto(m.anda(ali, b.x, b.z, { v: 1.4, r: 0.4 })); await m.dorme(0.8);
  const r = await m.conversa(ali, ALI, ['É uma menina! E grita mais do que o gerador.', 'A mãe já lhe deu nome: Luzia.'], ['Luzia. Fica-lhe mesmo bem', 'E se a luz não tivesse voltado?']); G?.reage?.('golo', 6); await m.conversa(ali, ALI, r === 1 ? 'Nascia na mesma. Nós é que precisamos de ver.' : 'A avó diz que foi ela que acendeu a rua.', null); H.esc.posto = 1; pano(g);
  await m.falaCom(jud, [H.esc.relogio === 'prova' ? 'Esse relógio não subiu ao telhado sozinho.' : 'Relógio não nasce em telhado.', 'Isto não é avaria. Alguém vende a nossa luz.'], ['S.G. Quem será?', 'E agora, o que fazemos?'], { txt: 'Fala com a Mana Judite' }).then(k => m.conversa(jud, JUD, k === 1 ? ['Agora descansa. Amanhã fazemos perguntas.', 'A Nádia conhece meia Luanda. Fala com ela.'] : ['Não sei. Mas quem tem selo tem contas, e alguém que as faça.', 'Pergunta à Nádia. Ela conhece meia Luanda.'], null));
}
// O pano que a vizinhança pendurou por cima da porta. Fica na cidade para sempre
export function pano(g) {
  const p = g.city.luz?.posto; if (!p || g.city.luz.pano) return; const k = document.createElement('canvas'), c = k.getContext('2d'); k.width = 768; k.height = 128; c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, 768, 128); c.fillStyle = '#e6b422'; c.fillRect(0, 0, 768, 9); c.fillRect(0, 119, 768, 9); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 74px "Lilita One","Arial Black",Arial,sans-serif'; c.fillStyle = '#c8391f'; c.fillText('BEM-VINDA, LUZIA!', 384, 67, 640); for (const [x, s] of [[46, 1], [722, 1]]) { c.fillStyle = '#e6b422'; c.beginPath(); c.arc(x, 64, 19 * s, 0, 7); c.fill(); c.strokeStyle = '#e6b422'; c.lineWidth = 5; for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; c.beginPath(); c.moveTo(x + sin(a) * 25, 64 + cos(a) * 25); c.lineTo(x + sin(a) * 34, 64 + cos(a) * 34); c.stroke(); } }
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const G = new THREE.PlaneGeometry(3.3, 0.56, 16, 1), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / 1.65; P.setY(i, P.getY(i) - (1 - x * x) * 0.14); P.setZ(i, 0.05 * sin(x * 7)); } G.computeVertexNormals(); const q = em(p, 0, -1.02), m = g.city.luz.pano = new THREE.Mesh(G, g.M.quadro(t, 0)); m.position.set(q.x, p.y + Math.min(4.2, (p.f?.alt || 4) - 0.6), q.z); m.rotation.y = p.yaw; m.castShadow = false; g.scene.add(m);
}
// Ao carregar um jogo: o que a história já mudou na cidade
export function carregaNoite(g, H) { const A = g.n.m.apagao; if (H.esc.posto) pano(g); else if (g.city.luz?.pano) { const m = g.city.luz.pano; g.city.luz.pano = null; m.removeFromParent(); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } A?.abriga?.(H.esc.posto && haLuz(g.city) ? abrigo(g.city) : null); }

// ================= 10 · Batida certa =================
// Quem faz as contas da Sombra Geradores passa as noites no Clube Maresia e só fala com quem acerta no tempo
const clube = m => m.n.m.noite.clube, frente = c => c.discotecas[0].frente, dono = (s, nome) => s.gente.find(e => e.dono?.nome === nome), PASSA = 0.45, BEM = 0.7;
export const haClube = g => !!(g.n.m.noite?.clube?.sala && g.city.luz?.fundos);
// Enquanto a conversa durar, a casa não fecha
function noiteFora(m) { const S = m.g.sky, v = () => { const h = S.hour; if (h > 4.4 && h < 20) m.hora(h < 12 ? 4.3 : 20.2); return false; }; v(); if (!m.fora_) { m.fora_ = 1; m.junto(m.espera(v)); } }
const ondeNadia = { x: -630.5, z: 136.5 }, nadia = m => { if (m.nad && !m.nad.gone) return m.nad; return m.nad = m.quem && !m.quem.gone ? m.quem : m.pessoa('uni1', ondeNadia.x, ondeNadia.z, PI, { nome: NAD, set: roupa }); };
// Quem está lá dentro esta noite por causa disto: o Simão ao balcão, o Doutor no canto reservado e os dois homens dele
async function casa(m) {
  const g = m.g, n = m.n, C = clube(m), q = frente(m.c); m.semPolicia(true); noiteFora(m); C.favor = true; m.noFim(() => { C.favor = false; if (n.act?.nome === 'danca') n.acaba('fim'); }); semFicarDentro(m, ['clube'], () => ({ x: q.x - 3.4, z: q.z + 1, y: q.y, yaw: q.yaw }));
  let s = n.dentro; if (s?.id !== 'clube') { C.sala.def.legenda = C.noite[1]; s = await paraSala(m, 'clube', q, { x: 0, z: 5.7, yaw: PI }); g.hud.zona('Clube Maresia', C.noite[1]); }
  if (!m.sim || m.sim.gone) { m.sim = naSala(m, s, 'func1', 8.9, 3.15, -1.9, { nome: SIM, set: { fixo: true } }); m.sim.gesto?.(m.d.sumo ? POSE.brinde : POSE.le, 1e9, m.d.sumo ? 'copo' : 'livro'); }
  if (!m.dou || m.dou.gone) m.dou = naSala(m, s, 'chefe', -9.9, -6.72, 0, { nome: DOU, alto: 0.2, senta: 0.41, set: { fixo: true } });
  if (!m.cap) m.cap = [[0, BIC, -5.9], [1, MEI, -2.1]].map(([v, nome, z]) => { const e = naSala(m, s, 'segur1', -7.95, z, PI / 2, { nome, v, alto: 0.2, set: { fixo: true } }); e.gesto?.(POSE.porteiro, 1e9); return e; });
  // A porta da frente: sair a meio é deixar o Simão a falar sozinho. Depois de tapada, ninguém passa
  if (!m.guarda) { m.guarda = 1; const P = s.mundo(0, 0, 7.8); m.junto((async () => { for (;;) { await m.espera(() => n.dentro === s && hypot(P.x - m.p.pos.x, P.z - m.p.pos.z) < 1.9 && !n.falando && !n.act && n.accao('m:frente', 'Sair para a rua', { d: -5 })); if (m.tapada) { await m.fala(BIC, 'Por aqui não. O Doutor quer uma palavrinha.'); continue; } const e = dono(s, 'Segurança'), r = await m.conversa(e, 'Segurança', 'Se saíres agora, o Simão fecha as contas.', ['Fico mais um bocado', 'Saio na mesma']); if (r === 1) m.M.fail('O Simão ficou a falar sozinho'); } })()); }
  return s;
}

// ---------- À porta ----------
async function porta(m) {
  const g = m.g, n = m.n, C = clube(m), q = frente(m.c), nad = nadia(m), N = n.m.noite; m.semPolicia(true); noiteFora(m); C.favor = true; m.noFim(() => { C.favor = false; });
  if (!m.d.deu) { await m.conversa(nad, NAD, ['Toma, para a entrada. E não o pises na pista.', 'Tem dois calos e as contas todas na cabeça.'], null); m.d.deu = 1; n.recebe(1000, 'A Nádia paga a entrada'); }
  if (N.copos.v >= 1) { nad.gesto?.(POSE.mostra, 1.6); await m.conversa(nad, NAD, 'E bebe água primeiro. Cerveja e números não se somam.', null); N.copos.v = 0.5; }
  m.junto(m.fala(NAD, 'Espero-te à porta, com o motor a trabalhar.')); m.obj('Entra no Clube Maresia'); m.marcaEm({ x: q.x, z: q.z, y: q.y }, 1.3); g.setRoute(q.x, q.z);
  await m.espera(() => n.dentro?.id === 'clube' && !g.cut); m.semMarca(); m.obj('');
}

// ---------- Um, dois, três, quatro ----------
async function danca(m, q) {
  const g = m.g, n = m.n, C = clube(m); let r = null, fim = false; dancar(g, { x: q.x, z: q.z, y: ALTO + 0.05, genero: n.m.musica?.batida?.()?.genero || C.genero_, titulo: 'Um, dois, três, quatro', voltas: 6, nivel: min(2, C.N.nivel), cam: 0, publico: C.pub }).then(v => { r = v; fim = true; }, e => { n.erro('dança', e); fim = true; });
  await m.espera(() => fim); if (r && !r.saiu) { C.pub?.reage?.('aplauso', 3); g.hud.banner(qualNota(r.nota)[1].toUpperCase(), `${round(r.nota * 100)} % no tempo · série de ${r.maior}`, r.nota >= PASSA ? 'bom' : ''); C.N.dancou?.(r); } return r;
}
async function batida(m) {
  const s = await casa(m), sim = m.sim, d = m.d, q = s.mundo(0, 0, -0.9);
  if (!d.ola) {
    const r = await m.falaCom(sim, ['Já sei ao que vens. Números.', 'Não falo de números com quem não conta até quatro.'], ['Eu pago uma rodada', 'Sei contar até à meia-noite'], { txt: 'Procura o Simão Vírgula, ao fundo do balcão' });
    await m.conversa(sim, SIM, [r ? 'À meia-noite já ninguém conta.' : 'Rodadas contam-se por mesa. Eu conto por batida.', 'A pista está ali. Um, dois, três, quatro.'], null); d.ola = 1;
  }
  while (!(d.nota >= PASSA) && !((d.maus || 0) >= 3)) {
    await m.usa(q, 'Dançar', 0, { r: 1.9, anel: 1.5, alt: 0.7, txt: 'Dança no meio da pista, sem perder o tempo' }); m.obj(''); const r = await danca(m, q); if (!r) { await m.dorme(0.5); continue; }
    if (r.saiu) { m.junto(m.fala(SIM, 'Parar a meio também é contar. Mal.')); await m.dorme(0.6); continue; } d.nota = max(d.nota || 0, r.nota); if (r.nota >= PASSA) break;
    d.maus = (d.maus || 0) + 1; if (d.maus < 3) m.junto(m.fala(SIM, d.maus === 1 ? 'Contaste até três e meio. Outra vez.' : 'Agora contaste até cinco. Isso é valsa.'));
  }
  await m.dorme(0.8); await m.falaCom(sim, [...(d.nota >= PASSA ? ['Quatro certos, e nenhum a mais.', 'Já te posso confiar um número.'] : ['Tens o coração no sítio. O pé é que não.', 'Anda cá, que já me doem os olhos.']), 'Contas a seco fazem-me soluços. Um sumo de múcua, sem gelo.'], null, { txt: 'Volta ao Simão, ao fundo do balcão' });
}

// ---------- Três perguntas ----------
const PERGUNTAS = {
  sg: ['Quem é S.G.?', ['Sombra Geradores. De noite corta a luz, de dia vende geradores.', 'O negócio perfeito: o cliente nunca desliga.']],
  dono: ['Quem é que manda?', ['Chamam-lhe General Sombra. De general, só o nome.', 'Vende segurança a quem ele assusta.']],
  postos: ['E os geradores dos postos de saúde?', ['Foram pagos. Dezoito. Nas contas chegaram todos.', 'Nos postos, nenhum. Estão no porto, no contentor 88.']],
};
async function numeros(m) {
  const g = m.g, d = m.d, s = await casa(m), sim = m.sim, T = (x, y, z) => { const q = s.mundo(x, y, z); return [q.x, q.y, q.z]; }, W = L => L.map(([x, z]) => { const q = s.mundo(x, 0, z); return [q.x, q.z]; });
  if (!d.sumo) {
    const dar = dono(s, DAR), r = await m.falaCom(dar, ['Múcua sem gelo? É para o Simão.', 'São quinhentos. Ele diz sempre que paga amanhã.'], [{ t: 'Eu pago', v: 1, preco: 500 }, { t: 'Põe na conta dele', v: 0 }], { quem: DAR, txt: 'Pede um sumo de múcua ao Dário, no balcão', usa: { r: 3.2 } });
    await m.conversa(dar, DAR, r ? 'Quinhentos certos. Até a gaveta estranhou.' : 'A conta dele já tem três vírgulas. Leva lá.', null); m.leva(objecto(g, 'copo'), 'copo'); await m.usa(sim, 'Dar o sumo', 0.5, { r: 2.4, alt: 1.6, gesto: 'da', txt: 'Leva o sumo ao Simão' }); m.largaPeso(); sim.larga?.(); sim.gesto?.(POSE.brinde, 1e9, 'copo'); d.sumo = 1;
  } else await m.usa(sim, `Falar com ${SIM}`, 0, { r: 2.7, alt: 1.6, txt: 'Volta ao Simão, ao fundo do balcão' });
  await m.fala(SIM, 'Agora sim. Não olhes já para trás.');
  await m.cena([{ de: T(-4.7, 2.15, -1.6), ate: T(-6.3, 1.75, -3.7), olha: T(-9.9, 1.2, -6.6), fov: 42, seg: 6.4, fala: [SIM, 'Olhaste. É o Doutor Comissão, com três carimbos no bolso.'] }]);
  const ja = new Set(); while (ja.size < 3) { const k = await m.conversa(sim, SIM, ['Três perguntas. À quarta chamo a conta.', 'Faltam duas.', 'Falta uma.'][ja.size], Object.keys(PERGUNTAS).filter(k => !ja.has(k)).map(k => ({ t: PERGUNTAS[k][0], v: k }))); ja.add(k); await m.conversa(sim, SIM, PERGUNTAS[k][1], null); }
  // O Doutor deu pela conversa: os dois homens descem do canto e vão tapar a porta
  const vao = () => { for (const [i, e] of m.cap.entries()) { e.larga?.(); e.fixo = false; m.junto((async () => { await passeia(m, e, W([[-7.5, -4.2]]), 1.9); e.chao = ALTO; e.pos.y = ALTO; await passeia(m, e, W([[-6.6, -4.1], [-7.9, -0.8], [-7.9, 4.6], [-5.6, 7.15], [i ? -0.78 : 0.78, 7.3]]), 2.1, PI); e.fixo = true; e.gesto?.(POSE.porteiro, 1e9); })()); } };
  await m.cena([{ de: T(-7.1, 1.75, -3.6), ate: T(-7.6, 1.65, -4.4), olha: T(-9.9, 1.25, -6.7), fov: 36, seg: 3.6, fala: [DOU, 'Quem são aqueles, ao lado do meu contabilista?'], faz: vao }, { de: T(-4.9, 1.6, 6.1), ate: T(-3.4, 1.7, 6.3), olha: m.cap[0], seg: 4.4, fov: 44, faz: () => { g.fx.luz?.(...T(-6.4, 2.9, 5.6), 9, [1.7, 1.15, 0.85], 6); } }]);
  m.tapada = true; await m.fala(SIM, 'Viram-nos. E taparam a porta da frente.');
  const e = await m.escolha('simao', sim, SIM, ['O Doutor já me viu contigo.', 'Amanhã fico sem mesa e sem calculadora.'], [{ t: 'Vens comigo. Ficas em lugar seguro', v: 'protege' }, { t: 'Toma, e desaparece uns dias', v: 'paga', preco: d.pagou ? 0 : 3000 }, { t: 'Assina o que disseste, ou conto-lhe eu', v: 'ameaca' }]); if (e === 'paga') d.pagou = 1;
  await m.conversa(sim, SIM, { protege: 'Há anos que ninguém me dizia isso.', paga: ['Três mil. Já está somado.', 'Vou ver uma prima a Benguela.'], ameaca: ['Ah. Também és dessa conta.', 'Pronto. Assino. Mas amanhã não te conheço.'] }[e], null);
  m.junto(m.fala(DAR, 'Psst! Pela porta do pessoal, ao fundo do balcão!')); if (e !== 'ameaca') { sim.fixo = false; sim.larga?.(); m.junto(passeia(m, sim, W([[7.5, 2.8], [7.5, -6.2], [8.6, -7.4]]), 2.7, PI * 0.6).then(() => { if (e === 'paga') m.some(sim); })); }
  const D = s.mundo(9.6, 0, -7.75); await m.usa({ x: D.x, y: ALTO, z: D.z }, 'Sair pela porta do pessoal', 0, { r: 1.5, txt: 'Sai pela porta do pessoal, ao fundo do balcão' });
}

// ---------- As traseiras ----------
// Acaba quando os dois ficam no chão, quando se rendem ou quando chegas ao carro da Nádia
async function confronto(m, F, v, foge) {
  const g = m.g, C = m.n.m.combate, conta = ['Um!', 'Dois! Certos, e zero a haver.']; let k = 0; m.obj(foge ? 'Corre para o carro da Nádia' : 'Livra-te dos homens do Doutor ou corre para o carro');
  await m.espera(() => { let alvo = null, md = 1e9; for (const f of F) { if (f.fora === 'longe' && !f.e.gone) { f.fora = ''; f.ataca?.(); } if (f.e.gone) f.fora ||= 'foi'; if (f.fora) { if (!f.dito) { f.dito = 1; if (m.leal) m.junto(m.fala(SIM, conta[k])); k++; } continue; } const D = m.dist(f.e); if (D < md) { md = D; alvo = f.e; } } if (foge || !alvo) m.marcaEm(v, 2.4, 3); else m.marcaEm(alvo, 0.8, 1.4); g.setRoute(v.pos.x, v.pos.z, true); return !alvo || m.dist(v) < 6; });
  m.semMarca(); m.obj(''); m.paz = true; const L = F.filter(f => !f.fora && !f.e.gone); for (const f of L) { C?.calma?.(f.e, 'idle'); f.e.face = false; } if (L.length) { m.junto(m.fala(L[0].e.nomeM, 'Deixa. Amanhã há mais noite.')); foraDaqui(m, L.map(f => f.e)); }
}
const foraDaqui = (m, L) => { for (const [i, e] of L.entries()) { const q = em(fundos(m.c), 12 + i * 2, -3 - i); m.junto(m.anda(e, q.x, q.z, { v: 1.7, r: 1 }).then(() => m.some(e))); } }, fundos = c => c.luz.fundos;
async function traseiras(m) {
  const g = m.g, n = m.n, p = m.p, c = m.c, C = clube(m), k = m.escolheu('simao'), f = fundos(c), H = (u, d, h) => { const q = em(f, u, d); return [q.x, f.y + h, q.z]; }, nad = nadia(m), B = beira(m, { x: -630.5, z: 141 }, 1.35), v = m.carroEm('sport', B.x, B.z, '#0b6f86', { yaw: B.yaw }); m.semPolicia(true); noiteFora(m); C.favor = false; v.lock = null;
  if (n.dentro) { g.fade(1); await m.dorme(0.5); paraRua(m, em(f, 0, 1.75), f.yaw); for (const e of [m.sim, m.dou, ...(m.cap || [])]) m.some(e); g.fade(0); } g.audio.porta?.('fecha', f.x, f.y + 1, f.z); m.leal = k === 'protege'; { const q = em(f, -1.3, 1.5); if (m.leal) m.sim = m.pessoa('func1', q.x, q.z, f.yaw, { nome: SIM, set: roupa }); } nad.yaw = PI * 0.75;
  // Vieram pela esquina de cima: a de baixo fica livre para quem quiser correr
  const F = m.inimigos([[0, BIC, 9.6, 2.2, 60, 'boxe'], [1, MEI, 10.8, 3.4, 48, 'rua']].map(([v, nome, u, d, vida, estilo]) => { const q = em(f, u, d); return { look: 'segur1', v, nome, x: q.x, z: q.z, yaw: 0, vida, estilo, forca: 0.95, coragem: 0.92, foge: false, fala: '' }; }), { espera: true, grupo: 'doutor' }), [bic, mei] = F.map(f => f.e); for (const [i, e] of [bic, mei].entries()) { const q = em(f, i ? 1.3 : 3, i ? 6.3 : 4.5); e.face = false; m.junto(m.anda(e, q.x, q.z, { v: 1.5, r: 0.4 })); }
  await m.cena([{ de: H(2.6, 0.7, 2.5), ate: H(1.2, 1.1, 2.3), olha: [f.x + 60, f.y + 5, f.z - 14], olhaAte: [f.x + 60, f.y + 3.2, f.z - 6], seg: 4.6, fala: [BIC, 'Boa noite. Bonita vista, não é?'] }, { de: H(-2.6, 2.6, 1.75), ate: H(-2.1, 3.1, 1.7), olha: bic, fov: 40, seg: 3.4 }]);
  if (m.leal) m.junto(m.fala(SIM, 'São dois. Já contei.')); await m.dorme(0.3); p.yaw = vira(p, bic);
  const r = await m.conversa(bic, BIC, 'O Doutor quer saber que contas andas a fazer.', [{ t: 'Contas de dança. Um, dois, três, quatro', v: 'danca' }, { t: 'As tuas. E não batem certo', v: 'luta' }, { t: 'Olha, o Doutor está ali a chamar', v: 'foge' }]);
  if (r === 'danca' && (m.d.nota || 0) >= BEM) { await m.conversa(bic, BIC, ['Eu vi. A minha mãe dançava assim.', 'Nós não te vimos. Boa noite.'], null); m.junto(m.fala(MEI, 'Ensinas-me aquele passo? Outro dia, está bem.')); foraDaqui(m, [bic, mei]); }
  else {
    if (r === 'danca') await m.conversa(bic, BIC, 'Aquilo não era dançar. Era procurar uma moeda.', null);
    if (r === 'foge') { for (const e of [bic, mei]) { e.face = false; e.yaw = PI; } m.junto(m.fala(MEI, 'Onde? Não estou a ver ninguém.')); m.junto((async () => { await m.dorme(3.2); if (m.paz) return; for (const f of F) if (!f.fora) f.ataca?.(); await m.fala(BIC, 'Ei! Volta aqui!'); })()); } else { m.junto(m.fala(BIC, r === 'luta' ? 'Olha, fala como um recibo. Agarra-o!' : 'Meia-Dose, mostra-lhe a saída.')); for (const f of F) f.ataca?.(); }
    if (m.leal) m.companheiro(m.sim); await confronto(m, F, v, r === 'foge');
  }
  if (m.leal && !m.comp.length) m.companheiro(m.sim);
  const o = await m.falaCom(nad, m.leal ? ['Entras sem ninguém e sais com um contabilista.', 'Há noites que correm bem.'] : 'Então? Dançaste ou fugiste?', ['Contentor 88, no porto', 'General Sombra. Diz-te alguma coisa?'], { txt: 'Vai ter com a Nádia, junto à estrada' });
  await m.conversa(nad, NAD, [...(o ? ['Só de nome. Quem o viu mudou de bairro.', 'E a mercadoria está no 88. Bom.'] : ['O 88? É o mais longe das luzes.']), 'Por terra, o porto tem três portões e quatro cães.', 'Por mar só tem água. Amanhã à noite, no pontão.'], null);
  if (m.leal) { m.companheiro(m.sim, false); await m.conversa(nad, NAD, ['E o homem das vírgulas fica com a minha tia.', 'Ninguém encontra a casa da minha tia. Nem o carteiro.', [SIM, 'E quantos degraus tem a escada?'], [NAD, 'Entra no carro, Simão.']], null); const q = { x: v.pos.x + 1.4, z: v.pos.z }; await Promise.all([m.anda(m.sim, q.x, q.z, { v: 2, r: 0.8 }), m.anda(nad, q.x, q.z + 1.2, { v: 2, r: 0.8 })]); m.some(m.sim); } else await m.anda(nad, v.pos.x + 1.4, v.pos.z, { v: 2, r: 0.8 });
  if (p.car === v) p.exit(); m.some(nad); g.audio.porta?.('fecha', v.pos.x, v.pos.y, v.pos.z); v.lights = true;
  await m.cena([{ de: [v.pos.x + 5.6, v.pos.y + 1.5, v.pos.z + 7.5], ate: [v.pos.x + 4.4, v.pos.y + 2.1, v.pos.z + 5], olha: v, seg: 5, faz: () => { m.condutor(v, { x: -640, z: -330 }, { limite: 18, timido: false }); } }]);
}

const aoPe = (m, q, yaw) => m.poeJogador(q.x, q.z, yaw ?? 0);
export const NOITE = [
  { id: 'luzfoi', t: 'Quando a luz foi', quem: JUD, look: 'kotae', at: c => { const q = em(posto(c), -1.9, 1.9); return { x: q.x, z: q.z }; }, hora: [19.5, 4], cedo: 'De dia não se percebe. Volta à noite.', sim: 'Conta comigo', nao: 'Hoje não posso', premio: 2500, fim: 'A luz veio!', quando: g => haLuz(g.city), depois: g => g.n.daqui(24, () => g.n.m.telemovel?.mensagem?.({ de: 'Nádia Relâmpago', txt: 'A Judite contou-me do selo S.G. Vou perguntar por aí e ligo-te.' })),
    antes: ['Soltaram-me ontem. Já não cabiam mais panelas.', 'Fica comigo à porta. Está quase na hora de a luz ir, e há uma mãe lá dentro.'],
    noticia: ['Nasceu às escuras, chama-se Luzia', 'Faltou a luz no posto do Rangel, mas não faltou gente. A menina tem três quilos e duzentos e já manda na rua.'],
    passos: [{ nome: 'Foi-se', faz: escuro }, { nome: 'A peça do gerador', prepara: m => { const q = m.d.peca ? em(quim(m.c), 1, 3) : em(posto(m.c), 1, 2.6); aoPe(m, q, m.d.peca ? quim(m.c).yaw : posto(m.c).yaw); escurece(m); }, faz: peca }, { nome: 'Três fios e uma corda', prepara: m => { aoPe(m, em(posto(m.c), 2, 2.6), posto(m.c).yaw + PI); escurece(m); }, faz: encaixa }, { nome: 'O PT 14', prepara: m => { const q = m.c.luz.cabine; m.d.baixa = 0; aoPe(m, q.W(1, 5), q.yaw + PI); escurece(m); }, faz: cabo }, { nome: 'Uma menina', prepara: m => aoPe(m, em(posto(m.c), 0, 9), posto(m.c).yaw + PI), faz: nasce }] },
  { id: 'batida', t: 'Batida certa', quem: NAD, look: 'uni1', at: () => ({ ...ondeNadia, yaw: -PI / 2 }), hora: [20.2, 3], cedo: 'O Clube abre às oito da noite. Quem nós queremos só vem depois.', sim: 'Então danço', nao: 'Hoje tenho os pés cansados', premio: 3000, fim: 'Contas certas', quando: haClube, salas: ['clube'], deixa: ['danca'],
    antes: (g, H) => [H.esc.relogio === 'partido' ? 'A Judite contou-me do relógio e do selo: S.G.' : 'A Judite mostrou-me o relógio. Tem um selo: S.G.', 'Quem tem selo tem contas. E eu sei quem as faz.', 'Simão Vírgula. Passa as noites aqui e só fala com quem dança.'],
    noticia: ['Noite cheia no Clube Maresia', 'O DJ Kalunga jura que a pista abanou. O balcão vendeu mais sumo de múcua do que cerveja.'],
    depois: (g, H) => { const T = g.n.m.telemovel; g.n.daqui(26, () => T?.mensagem?.({ de: NAD, txt: 'A lancha está pronta. Pontão da Ilha, depois das nove da noite. Traz roupa escura.' })); if (H.esc.simao === 'paga') g.n.daqui(75, () => T?.mensagem?.({ de: SIM, txt: 'Benguela é bonita. Já está tudo somado.' })); },
    passos: [{ nome: 'À porta', faz: porta }, { nome: 'Um, dois, três, quatro', faz: batida }, { nome: 'Três perguntas', faz: numeros }, { nome: 'As traseiras', prepara: m => { if (!m.n.dentro) { const q = em(fundos(m.c), 0, 1.75); aoPe(m, q, PI / 2); } }, faz: traseiras }] },
];
