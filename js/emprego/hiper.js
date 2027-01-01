// Trabalhar no hipermercado: arrumar prateleiras, estar na caixa e, com o tempo, chefiar a secção. Tudo se passa dentro da loja.
import { ritmo } from '../missoes/ritmo.js';
import { cil } from '../missoes/guiao.js';
import { HIPERS } from '../hiper/lista.js';
import { CAIXAS } from '../hiper/sala.js';
import { COISA, malha } from '../lojas/lista.js';
import { noFr } from '../lojas/sala.js';
import { gesto } from '../gente/gestos.js';
import { POSE } from '../gente/poses.js';
import { baralha, diz, pick } from '../trilhos/comum.js';
import { col, shade } from '../geo.js';
import { ALTO } from '../interior.js';
import { fmtKz } from '../util.js';
import { colega, doRitmo, farda, gorjeta, nota, pergunta, veste } from './comum.js';
const { PI, min, max, round, floor, hypot, atan2, sin, cos } = Math, TAMPO = 0.99;
export const CHEFE = { hiperk: ['Dona Filomena', 'func5'], hiperv: ['Sô Adriano', 'func6'] };
export const CAIXOTE = g => { g.box(-0.27, 0, -0.19, 0.27, 0.32, 0.19, col('#a8804e'), null, true); g.box(-0.275, 0.14, -0.195, 0.275, 0.18, 0.195, col('#d9c79a')); g.box(-0.06, 0.2, 0.19, 0.06, 0.27, 0.196, col('#c8391f')); };
export const LATAS = g => { for (let i = 0; i < 9; i++) { const a = i * 2.3, r = 0.12 + (i % 4) * 0.13; g.m = null; cil(g, cos(a) * r, 0, sin(a) * r, 0.045, 0.11, shade(i % 2 ? '#b3261a' : '#1f5f8a', 0.9 + (i % 3) * 0.08), 8); } };
const GRADE = g => { g.box(-0.24, 0, -0.17, 0.24, 0.24, 0.17, col('#c8391f'), null, true); for (let i = 0; i < 12; i++) cil(g, -0.17 + (i % 4) * 0.113, 0.2, -0.1 + floor(i / 4) * 0.1, 0.035, 0.1, col(i % 3 ? '#5b3a22' : '#2f6f4a'), 7); };
// Onde está cada coisa, como dizem as placas penduradas: o corredor certo primeiro
export const ONDE = [['o arroz', 1], ['a fuba', 1], ['o feijão', 1], ['a massa', 1], ['o óleo de palma', 2], ['a sardinha em lata', 2], ['as bolachas', 3], ['a gasosa', 3], ['o leite', 4], ['os ovos', 4], ['o detergente', 4], ['as fraldas', 5], ['as bonecas', 5], ['as flores', 5]];

export const noChao = (s, x, z) => ({ x: s.O.x + x, z: s.O.z + z, y: ALTO }), eu = (m, s) => [m.p.pos.x - s.O.x, m.p.pos.z - s.O.z];
const gente = (m, s, look, x, z, yaw, nome, set) => m.pessoa(look, s.O.x + x, s.O.z + z, yaw, { nome, y: ALTO, set: { sala: s.id, intocavel: true, ...set } });
// Dentro da loja não se usa m.poeJogador, que leva sempre para a rua
function poeDentro(m, s, x, z, yaw) { const p = m.p; p.place(s.O.x + x, ALTO + 0.05, s.O.z + z, yaw); p.cam.yaw = yaw; p.cam.t = null; }
// Entrar ao serviço: fecha-se o ecrã à porta, aparece-se lá dentro já de farda. Quem repete uma parte já lá está
export async function entra(m, H, x, z, yaw, txt) {
  const id = 'loja:' + H.id, n = m.n, F = m.farda ||= farda(n, H.id); if (n.dentro?.id === id && m.fardado) return n.dentro; const sala = n.salas.get(id);
  await m.corta(txt, async () => { if (n.dentro?.id !== id) await sala.entra({ calado: true, em: [x, z, yaw] }); poeDentro(m, sala, x, z, yaw); await veste(m, F); }); if (n.dentro !== sala) m.falha('Saíste da loja'); m.sala = sala; return sala;
}
// Quem sai da loja a meio larga o turno
export function presente(m, H) { if (m.presente) return; m.presente = true; m.escuta('saiu', id => { if (id === 'loja:' + H.id && !m.fim) m.saiuJa = true; }); m.junto(m.espera(() => { if (m.saiuJa) { m.M.fail?.('Saíste a meio do turno'); return true; } return false; })); }
export const chefe = (m, s, H, x, z, yaw) => { const [nome, look] = CHEFE[H.id]; if (!m.ch || m.ch.gone) m.ch = gente(m, s, look, x, z, yaw, nome); return m.ch; };

// ---------- 1. Prateleiras ----------
// Um caixote do armazém para a prateleira vazia, e arrumar com a frente direita
export async function repor(m, s, q, i, de, { j = i, cada: diz1, para } = {}) {
  const nome = COISA[q.id].n.toLowerCase(), a = noChao(s, 9.6 + (j % 2) * 1.1, -4.4 + (j > 1 ? 0.8 : 0)), c = m.coisa(CAIXOTE, a.x, a.y, a.z, { yaw: 0.2 }); await m.pega(c, { texto: 'Pegar no caixote', txt: `Caixote ${i + 1} de ${de}: ${nome}`, r: 2 });
  const nx = sin(q.py), nz = cos(q.py), P = noChao(s, q.pe[0], q.pe[1]), pe = { ...P, yaw: q.py }; await m.poe({ x: P.x + nz * 0.62, y: ALTO, z: P.z - nx * 0.62, yaw: q.py }, { texto: 'Pousar o caixote', txt: `Leva o caixote ao corredor: ${nome}`, r: 2 });
  await m.usa(pe, 'Abrir o caixote', 0, { r: 1.5, txt: 'Põe-te em frente à prateleira vazia' }); const alvo = { x: s.O.x + q.p[0], y: ALTO + q.p[1], z: s.O.z + q.p[2] }, w = atan2(alvo.x - m.p.pos.x, alvo.z - m.p.pos.z); m.p.yaw = w; const M = q.M.filter(k => !k.visible);
  const r = await ritmo(m, { vezes: max(1, M.length), texto: 'Arrumar', txt: 'Arruma quando estiver no verde: rótulo para a frente', vel: 2.1 + (i % 3) * 0.12, largo: 0.24, para, cada: async (ok, v) => { m.p.yaw = w; gesto(m.g, 'pega', { seg: 0.9, alvo }); await m.dorme(0.55); if (v && M[ok - 1]) M[ok - 1].visible = true; if (v) diz1?.(ok / max(1, M.length)); m.g.audio.golpe?.('corpo', v ? 0.1 : 0.3, alvo.x, alvo.y, alvo.z); } });
  if (r.certos || r.tortos) nota(m, doRitmo(r), 1.5); m.tiraCoisa(c);
}
// As prateleiras deste turno: nos corredores, longe umas das outras, sem o que se vende ao balcão
const vazias = (m, s, quantas) => vaziasDe(m, baralha(s.prod), quantas);
export function vaziasDe(m, todas, quantas) {
  const L = todas.filter(q => q.M.length >= 2 && Math.abs(q.pe[0]) < 7.6 && q.pe[1] > -9 && q.pe[1] < 1.4), R = []; for (const q of L) { if (R.length === quantas) break; if (!R.some(o => o.id === q.id || hypot(o.pe[0] - q.pe[0], o.pe[1] - q.pe[1]) < 3)) R.push(q); } for (const q of R) { q.tR = -900 /* ninguém repõe por nós */; for (const k of q.M) k.visible = false; } m.noFim(() => { for (const q of R) { q.tR = 0; for (const k of q.M) k.visible = true; } }); return R;
}
export async function cliente(m, s, faz) {
  const [x, z] = eu(m, s), L = [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].map(([a, b]) => [x + a, z + b]).filter(([a, b]) => Math.abs(a) < 13.4 && b > -9.6 && b < 3); let b = L[0] || [x, z + 1.5], mv = -1; for (const q of L) { const P = noChao(s, x, z), l = hypot(q[0] - x, q[1] - z), h = m.g.phys.cast(P.x, ALTO + 0.8, P.z, (q[0] - x) / l, 0, (q[1] - z) / l, l + 0.4); if (!h && Math.random() > mv) { b = q; mv = 0.5; } }
  const look = pick(['mama3', 'func1', 'jov4', 'kotab', 'costur', 'jov9']), e = gente(m, s, look, b[0], b[1], atan2(x - b[0], z - b[1]), 'Cliente'); await faz(e); e.keep = false; m.junto(m.dorme(3.5).then(() => m.some(e))); return e;
}
function prateleiras(H) {
  return [
    ['O armazém', async m => { const s = await entra(m, H, 7.7, -5.4, PI / 2, ['Farda vestida', 'As prateleiras não se enchem sozinhas']); presente(m, H); const e = chefe(m, s, H, 9.1, -4.0, -PI * 0.75), [nome] = CHEFE[H.id]; m.vaz ||= vazias(m, s, 3); await m.fala(nome, 'Três prateleiras vazias e a loja cheia. Vamos a isso!'); e.gesto?.(POSE.aponta, 2); await repor(m, s, m.vaz[0], 0, 3); }],
    ['Quem procura, pergunta', async m => { const s = await entra(m, H, 7.7, -5.4, PI / 2); presente(m, H); m.vaz ||= vazias(m, s, 3); const [que, c] = pick(ONDE), O = baralha([1, 2, 3, 4, 5].filter(k => k !== c)).slice(0, 2); m.obj('Alguém precisa de ajuda. As placas dizem o que há em cada corredor'); await cliente(m, s, async e => { await pergunta(m, e, 'Cliente', [`Desculpe, onde é que está ${que}?`], [`No corredor ${c}`, ...O.map(k => `No corredor ${k}`)], { bem: 'Obrigado! Aqui toda a gente sabe tudo.', mal: 'Já lá fui, e não há. Eu procuro, deixe estar.' }); }); await repor(m, s, m.vaz[1], 1, 3); }],
    ['Validades', async m => {
      const s = await entra(m, H, 7.7, -5.4, PI / 2); presente(m, H); m.vaz ||= vazias(m, s, 3); const [nome] = CHEFE[H.id], f = { x: s.O.x - 6.4, z: s.O.z - 10.55, y: ALTO }; await m.usa(f, 'Ver as datas do leite', 1.4, { txt: 'Vai ao frio, ao fundo da loja, e vê as datas do leite', gesto: 'mexe', barra: 'A ler as etiquetas', r: 1.8 });
      await pergunta(m, null, 'Três pacotes de leite', ['Um acabou ontem, um acaba amanhã, outro para o mês que vem.', 'O que fazes?'], ['Tiro o de ontem e ponho o de amanhã à frente', 'Ponho o do mês que vem à frente', 'Baralho tudo. Ninguém lê isso'], { peso: 1.5 }); await repor(m, s, m.vaz[2], 2, 3); const e = chefe(m, s, H, 9.1, -4.0, -PI * 0.75); m.ch.yaw = atan2(m.p.pos.x - e.pos.x, m.p.pos.z - e.pos.z);
      await m.falaCom(e, [m.d.nS / m.d.nT > 0.8 ? 'Frentes direitas, rótulos à vista. Isto parece um postal!' : 'Está cheio. Direito, direito, não está… mas está cheio.'], ['Amanhã há mais'], { quem: nome, txt: 'Diz à chefia que acabaste' });
    }],
  ];
}

// ---------- 2. Caixa ----------
/* a caixa onde se está: a 1, ou a 4 num turno a meias */ let C4 = CAIXAS[0]; const noBalcao = (s, x, y, z) => { const [X, Z] = noFr(C4, x, z); return { x: s.O.x + X, y: ALTO + y, z: s.O.z + Z }; };
const TROCOS = [500, 1000, 2000, 5000, 10000], notaPara = v => TROCOS.find(t => t > v) || Math.ceil(v / 5000) * 5000;
// Cada pessoa: quem é, o que traz e o que faz de diferente
export const FREGUESES = [
  { nome: 'Dona Otília', look: 'mama4', L: ['arroz', 'oleo', 'feijao'], ola: 'Bom dia! Devagarinho, que não tenho pressa.' },
  { nome: 'Jovem', look: 'jov9', L: ['gasosa', 'bolachas', 'ginguba'], ola: 'Rápido, que o candongueiro está à espera!' },
  { nome: 'Kota Leandro', look: 'kotaj', L: ['pao', 'leite', 'ovos', 'massa'], ola: 'Ainda me lembro de quando isto era tudo capim.' },
  { nome: 'Cliente', look: 'func1', L: ['agua', 'fruta', 'sabao'], ola: 'Boa tarde. O saco é por conta da casa?' },
  { nome: 'Costureira', look: 'costur', L: ['fuba', 'peixef', 'legumes'], ola: 'Hoje há funje lá em casa.' },
];
export async function atende(m, s, H, F, i, de, extra) {
  const g = m.g, a0 = noBalcao(s, -3.1, 0, 0.42), par = noBalcao(s, 0.35, 0, 0.12), fim = noBalcao(s, 4.6, 0, 0.55), R = PI + C4.r, e = m.pessoa(F.look, a0.x, a0.z, R, { nome: F.nome, y: ALTO, face: false, set: { sala: s.id, intocavel: true } }); m.obj(`Cliente ${i + 1} de ${de}: passa as compras`); await m.anda(e, par.x, par.z, { v: 1.9, r: 0.2, yaw: R, face: false, livre: true }); diz(m, e, F.ola, 3);
  const L = F.L.map((id, k) => { const o = malha(g, id), p = noBalcao(s, -0.1 - k * 0.33, TAMPO, -1.0); o.position.set(p.x, p.y, p.z); o.rotation.y = C4.r; g.scene.add(o); m.malhas.push(o); return o; }), custa = id => round(COISA[id].p * 0.85 / 10) * 10, C = s.caixas[C4.i]; let soma = 0; C.poeVisor?.(0);
  const vai = (o, x, z, seg, alto = 0.12) => { const p0 = o.position.clone(), q = noBalcao(s, x, TAMPO, z); let t = 0; return m.espera(dt => { t = min(1, t + dt / seg); o.position.set(p0.x + (q.x - p0.x) * t, q.y + sin(t * PI) * alto, p0.z + (q.z - p0.z) * t); return t >= 1; }); };
  const r = await ritmo(m, { vezes: L.length, texto: 'Passar', txt: `Cliente ${i + 1} de ${de}: passa cada coisa no leitor`, vel: 2.2 + i * 0.15, largo: 0.22, cada: async (ok, v) => { m.p.yaw = C4.r; const o = L[ok - (v ? 1 : 0)] || L[L.length - 1], c = noBalcao(s, 0.86, TAMPO + 0.05, -1.03); gesto(g, 'pega', { seg: 0.7, alvo: c }); await vai(o, 0.86, -1.03, 0.32); if (!v) { g.audio.tone?.(210, 160, 0.22, 0.05, 'square'); await vai(o, -0.1, -1.0, 0.25, 0.05); return; } soma += custa(F.L[ok - 1]); g.audio.tone?.(1750, 1750, 0.06, 0.045, 'square'); C.poeVisor?.(soma, COISA[F.L[ok - 1]].n); await vai(o, 2.15 + (ok % 2) * 0.16, -1.05, 0.3); for (let k = ok; k < L.length; k++) m.junto(vai(L[k], -0.1 - (k - ok) * 0.33, -1.0, 0.25, 0)); } }); nota(m, doRitmo(r));
  let t = soma; if (extra) t = await extra(e, soma, L) ?? soma; const da = notaPara(t), tr = da - t, errado = [tr + 100, tr - 100 > 0 ? tr - 100 : tr + 200]; e.gesto?.(POSE.mostra, 1.4); m.g.audio.ruido?.('o_papel', 0.25); C.abre?.(1);
  await pergunta(m, e, F.nome, [`São ${fmtKz(t)}. Dá-te uma nota de ${fmtKz(da)}.`, 'Quanto é o troco?'], [fmtKz(tr), ...errado.map(fmtKz)], { bem: pick(['Certinho. Bom trabalho!', 'É isso mesmo.', 'Contas assim dão gosto.']), mal: pick(['Hum… conte lá outra vez.', 'Falta aqui qualquer coisa.', 'O troco está torto!']) }); C.abre?.(0); g.audio.porta?.('gaveta');
  for (const o of L) m.tiraCoisa(o); m.junto((async () => { await m.anda(e, fim.x, fim.z, { v: 1.8, r: 0.5, livre: true }); m.some(e); })()); return e;
}
// Atrás do balcão da caixa n, com a corda tirada
export async function naCaixa(m, H, txt, n = 0, abertas = [n]) { C4 = CAIXAS[n]; const [X, Z] = noFr(C4, 0.6, -1.62), s = await entra(m, H, X, Z, C4.r, txt), a = noBalcao(s, 0.6, 0, -1.62); presente(m, H); if (hypot(m.p.pos.x - a.x, m.p.pos.z - a.z) > 0.6) poeDentro(m, s, X, Z, C4.r); m.p.cam.yaw = C4.r + 0.6; for (const i of abertas) s.caixas[i].abreCaixa?.(true); if (!m.cx1) { m.cx1 = true; m.noFim(() => { if (s.montada) for (const i of abertas) s.caixas[i].abreCaixa?.(false); }); } return s; }
function caixa(H) {
  const poe = (m, txt) => { m.F ||= baralha(FREGUESES).slice(0, 4); return naCaixa(m, H, txt); };
  return [
    ['Abrir a caixa', async m => { const s = await poe(m, ['Caixa 1', 'Hoje abre contigo']); const [nome] = CHEFE[H.id]; await m.fala(nome, 'Sorriso, bom dia, e o troco certo. O resto é o apito.'); await atende(m, s, H, m.F[0], 0, 4); }],
    ['Não chega', async m => {
      const s = await poe(m); await atende(m, s, H, m.F[1], 1, 4, async (e, soma, L) => {
        const id = m.F[1].L[2], v = round(COISA[id].p * 0.85 / 10) * 10, falta = round(v * 0.8 / 50) * 50, r = await m.conversa(e, m.F[1].nome, [`Xé… só tenho ${fmtKz(max(100, soma - falta))}. Contei mal.`], [{ t: `Tirar ${COISA[id].n.toLowerCase()} da conta`, v: 'tira' }, { t: `Pôr ${fmtKz(falta)} do meu bolso`, v: 'dou', ok: m.n.tem(falta) }, { t: 'Então fica tudo aqui', v: 'nao' }]);
        if (r === 'dou' && m.n.paga(falta, 'Ajudar um cliente', true)) { m.fama({ r: 3 }); nota(m, 1); await m.fala(m.F[1].nome, 'Não me esqueço da tua cara. Obrigado!'); return soma; } if (r === 'nao') { m.fama({ r: -2 }); nota(m, 0.1); await m.fala(m.F[1].nome, 'Tudo?! Por tão pouco? Vou falar com a gerência.'); return soma; } nota(m, 0.9); const o = L[2]; if (o) o.visible = false; await m.fala(m.F[1].nome, 'Fica para a próxima. Obrigado pela paciência.'); return soma - v;
      });
    }],
    ['A garrafa escondida', async m => {
      const s = await poe(m); await atende(m, s, H, m.F[2], 2, 4, async (e, soma) => {
        diz(m, e, '…', 1.5); const r = await m.conversa(e, m.F[2].nome, ['(Vê-se o gargalo de uma garrafa por baixo do casaco.)', 'É só isto que está em cima do balcão.'], baralha([{ t: 'E a garrafa, também vai na conta?', v: 'calma' }, { t: 'Gatuno! Segurança!', v: 'grita' }, { t: 'Fazer de conta que não vi', v: 'cala' }])), v = round(COISA.oleo.p * 0.85 / 10) * 10;
        if (r === 'calma') { nota(m, 1, 1.5); m.fama({ r: 1 }); await m.fala(m.F[2].nome, 'Ah! Esta cabeça… Pois claro, conta também.'); return soma + v; } if (r === 'grita') { nota(m, 0.35, 1.5); m.g.audio.golpe?.('corpo', 0.3, m.p.pos.x, ALTO + 1, m.p.pos.z); await m.fala(m.F[2].nome, 'Que vergonha! Toma lá a garrafa, e fala mais baixo.'); return soma; } nota(m, 0, 1.5); await m.fala(CHEFE[H.id][0], 'A câmara viu. E eu vi que tu viste.'); return soma;
      });
    }],
    ['A última da fila', async m => { const s = await poe(m); await atende(m, s, H, m.F[3], 3, 4); if (m.d.nS / m.d.nT > 0.8) { gorjeta(m, 200); await m.fala(m.F[3].nome, 'Fica com isto para a gasosa.'); } await m.fala(CHEFE[H.id][0], m.d.nS / m.d.nT > 0.75 ? 'A caixa bateu certo até à última moeda.' : 'Faltam trocos aqui. Amanhã conta-se duas vezes.'); }],
  ];
}

// ---------- 3. Chefe de secção ----------
function chefia(H) {
  const poe = async (m, txt) => { const s = await entra(m, H, 4.0, 2.2, PI, txt); presente(m, H); return s; };
  return [
    ['Ronda dos preços', async m => {
      const s = await poe(m, ['Crachá novo', 'Hoje mandas tu na secção']); await m.fala(CHEFE[H.id][0], 'A etiqueta diz uma coisa e a caixa diz outra. Vê três prateleiras.'); const L = m.P ||= baralha(s.prod.filter(q => Math.abs(q.pe[0]) < 7.6 && q.pe[1] > -9 && q.pe[1] < 1.4)).slice(0, 3), mau = m.d.mau ??= floor(Math.random() * 3);
      for (let i = m.d.et || 0; i < 3; i++) { const q = L[i], P = noChao(s, q.pe[0], q.pe[1]), alvo = { x: s.O.x + q.p[0], y: ALTO + q.p[1], z: s.O.z + q.p[2] }, v = s.def.loja.normal(q.id), w = i === mau || Math.random() < 0.3 ? v + pick([-100, 100, 150]) : v; await m.usa(P, 'Ler a etiqueta', 0, { r: 1.5, txt: `Confere os preços: ${i} de 3 prateleiras` }); m.p.yaw = atan2(alvo.x - P.x, alvo.z - P.z); gesto(m.g, 'mexe', { seg: 1.2, alvo }); const certo = w === v, r = await m.conversa(null, COISA[q.id].n, [`Na etiqueta: ${fmtKz(w)}. Na caixa: ${fmtKz(v)}.`], [{ t: 'Está certa', v: 1 }, { t: 'Trocar a etiqueta', v: 0 }]); nota(m, !!r === certo ? 1 : 0); m.g.hud.toast(!!r === certo ? (certo ? 'Preço conferido' : 'Etiqueta corrigida') : certo ? 'Essa já estava certa…' : 'Ficou o preço errado', !!r === certo ? 'bom' : 'alerta'); m.d.et = i + 1; }
    }],
    ['O fornecedor', async m => {
      const s = await poe(m), N = m.d.grades ||= 7 + floor(Math.random() * 4), G = []; for (let i = 0; i < N; i++) { const a = noChao(s, 10.6 + (i % 3) * 0.58, -3.6 + floor(i / 3) % 2 * 0.42), y = floor(i / 6) * 0.31; G.push(m.coisa(GRADE, a.x, a.y + y, a.z)); } const e = gente(m, s, 'estiv1', 9.4, -2.6, -PI / 2, 'Fornecedor');
      const r = await m.falaCom(e, ['Bom dia, chefia! São doze grades de gasosa, como na guia.', 'Assina aqui e eu sigo viagem.'], [{ t: 'Primeiro conto eu', v: 0 }, { t: 'Assino já, confio em si', v: 1 }], { quem: 'Fornecedor', txt: 'Chegou mercadoria. Fala com o fornecedor, ao pé do armazém' }); if (r) { nota(m, 0.1, 2); await m.fala('Fornecedor', 'Assim é que é! Até para a semana!'); }
      else { m.obj('Conta as grades empilhadas e volta a falar com o fornecedor'); await m.dorme(2.5); await m.usa(e, 'Dizer quantas são', 0, { r: 2.7 }); const ok = await pergunta(m, e, 'Fornecedor', ['Então? Quantas são?'], [`São ${N} grades`, `São ${N + 1} grades`, `São ${N - 1} grades`], { peso: 2 }); if (ok) { const k = await m.conversa(e, 'Fornecedor', ['Epá… devem ter caído na lomba.', `E se eu deixar ${fmtKz(1500)} para a gasosa da chefia?`], [{ t: 'Escreve o número certo na guia', v: 0 }, { t: `Guardar os ${fmtKz(1500)}`, v: 1 }]); if (k) { m.d.gor = (m.d.gor || 0) + 1500; m.fama({ r: -4, s: 4 }); nota(m, 0.3); await m.fala('Fornecedor', 'Chefia inteligente vai longe.'); } else { m.fama({ r: 3 }); nota(m, 1); await m.fala('Fornecedor', 'Pronto, pronto. Está escrito: ' + N + '.'); } } else await m.fala('Fornecedor', 'Contas dessas também eu faço!'); }
      m.junto(m.anda(e, s.O.x + 7.6, s.O.z + 2.4, { v: 1.5 }).then(() => m.some(e)));
    }],
    ['Barulho na caixa', async m => {
      const s = await poe(m), a = noChao(s, 0.9, 6.2), b = noChao(s, 2.4, 6.6), A = m.pessoa('mama3', a.x, a.z, PI / 2, { nome: 'Cliente', y: ALTO, set: { sala: s.id, intocavel: true } }), B = m.pessoa(colega(H.id, { corpo: 'm', altura: 6, largura: 2, pele: 4, rosto: 1, cabelo: 'degrade' }), b.x, b.z, -PI / 2, { nome: 'Kleber', y: ALTO, face: false, set: { sala: s.id, intocavel: true } }); A.gesto?.(POSE.discute, 1e9); B.gesto?.(POSE.encolhe, 1e9);
      const r = await m.falaCom(A, ['Este rapaz cobrou-me o frango duas vezes!', 'E diz que a máquina é que sabe!'], [{ t: 'Vamos ver o talão juntos', v: 0 }, { t: 'A máquina nunca se engana', v: 1 }, { t: 'Leve o frango de graça', v: 2 }], { quem: 'Cliente', txt: 'Há discussão ao pé das caixas. Vai lá ver' }); A.larga?.(); nota(m, [1, 0, 0.6][r], 2); await m.fala('Cliente', ['Duas vezes, está aqui! Obrigada. Assim volto.', 'Então fico eu com a máquina e vocês com o frango!', 'De graça? Até me esqueci de que estava zangada!'][r]); m.junto(m.anda(A, s.O.x - 1, s.O.z + 9.6, { v: 1.6 }).then(() => m.some(A)));
      const k = await m.falaCom(B, ['Desculpa, chefia. É o meu segundo dia.', 'Vão-me mandar embora?'], [{ t: 'Toda a gente erra. Eu mostro-te', v: 0 }, { t: 'Mais uma e estás na rua', v: 1 }], { quem: 'Kleber', txt: 'Fala com o rapaz da caixa' }); nota(m, k ? 0.3 : 1); m.fama({ r: k ? -1 : 2 }); await m.fala('Kleber', k ? 'Sim… chefia.' : 'Obrigado. Amanhã nem um erro!'); B.larga?.();
      const l = noChao(s, 1.0, 1.7), o = m.coisa(LATAS, l.x, l.y, l.z); m.g.audio.golpe?.('chave', 0.7, l.x, l.y + 0.4, l.z); await m.dorme(0.5); await m.usa(o, 'Apanhar as latas', 2.4, { txt: 'Caiu uma pilha de latas. Chefe também se baixa', gesto: 'apanha', barra: 'A apanhar latas', r: 1.6 }); m.tiraCoisa(o); nota(m, 1); await m.fala(CHEFE[H.id][0], m.d.nS / m.d.nT > 0.75 ? 'Uma secção assim governa-se sozinha. Mas não digas a ninguém.' : 'Há dias piores. Este foi quase.');
    }],
  ];
}
export function turno(E, r, onde) { const H = HIPERS.find(h => h.id === onde) || HIPERS[0], P = [prateleiras, caixa, chefia][r](H); return [{ nome: H.nome, cor: H.cor, letra: 'Hi' }, { t: ['Repor prateleiras', 'Turno na caixa', 'Chefe de secção'][r], salas: ['loja:' + H.id], passos: P.map(([nome, faz]) => ({ nome, faz })) }]; }
