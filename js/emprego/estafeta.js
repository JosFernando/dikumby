// Entregas de mota: a banca «Vai-e-Vem», nos Congolenses. Carrega-se a caixa da mota, segue-se o caminho e entrega-se na mão.
// Quanto mais depressa e mais inteiro chega, maior é a gorjeta. Ninguém falha por se atrasar: ganha menos.
import * as THREE from 'three';
import { cil } from '../missoes/guiao.js';
import { POSE } from '../gente/poses.js';
import { Montagem } from '../civica/palco.js';
import { baralha, diz, pick } from '../trilhos/comum.js';
import { GB, col, shade } from '../geo.js';
import { clamp, fmtKz } from '../util.js';
import { farda, gorjeta, nota, pergunta, veste } from './comum.js';
const { PI, sin, cos, min, max, round, floor, hypot, abs, atan2, random } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);
export const BANCA = { x: 735.9, z: -105.4, yaw: PI }, CELMA = 'Mana Celma', LARANJA = '#e0702a';
export const em = (x, z) => [BANCA.x + cos(BANCA.yaw) * x + sin(BANCA.yaw) * z, BANCA.z - sin(BANCA.yaw) * x + cos(BANCA.yaw) * z];

// ---------- O que se vê ----------
export function ergue(g) {
  const y = g.city.ground(BANCA.x, BANCA.z), M = new Montagem(g, BANCA.x, y, BANCA.z, BANCA.yaw), a = M.a, W = 3.4, D = 2.2, H = 2.45; M.caixa(0, -0.3, 0, W + 0.5, 0.36, D + 0.5, '#8f8b82', { solido: true });
  for (const s of [-1, 1]) for (const d of [-1, 1]) M.tubo([[s * W / 2, 0, d * D / 2], [s * W / 2, H + (d < 0 ? 0.25 : 0), d * D / 2]], 0.035, '#3a3d40'); M.caixa(0, 0.06, -D / 2, W, H, 0.05, shade(LARANJA, 0.86), { solido: true }); for (const s of [-1, 1]) M.caixa(s * W / 2, 0.06, -0.55, 0.05, H - 0.05, 1.1, shade(LARANJA, 0.8), { solido: true });
  for (let i = 0; i < 9; i++) { const x0 = -W / 2 - 0.2 + i * (W + 0.4) / 9, x1 = x0 + (W + 0.4) / 9, c = col(i % 2 ? '#f3ecd8' : LARANJA), z0 = -D / 2 - 0.1, z1 = D / 2 + 0.55, y0 = H + 0.28, y1 = H - 0.06, n = [0, 0.99, 0.12], uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; a.quad([x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0], n, uv, c); a.quad([x1, y1 - 0.015, z1], [x0, y1 - 0.015, z1], [x0, y0 - 0.015, z0], [x1, y0 - 0.015, z0], [0, -0.99, -0.12], uv, c.map(v => v * 0.55)); M.caixa((x0 + x1) / 2, y1 - 0.2, z1, x1 - x0, 0.2, 0.012, i % 2 ? '#f3ecd8' : LARANJA); }
  M.caixa(-0.35, 0.06, 0.35, 2.3, 0.86, 0.55, '#f0e8d6', { solido: true }); M.caixa(-0.35, 0.92, 0.35, 2.42, 0.05, 0.66, '#7d4c30'); M.caixa(-0.35, 0.3, 0.632, 2.3, 0.14, 0.01, LARANJA); for (const y1 of [0.75, 1.35, 1.95]) M.caixa(0, y1, -D / 2 + 0.24, W - 0.3, 0.035, 0.36, '#8a6238'); let k = 0; for (const y1 of [0.785, 1.385]) for (let x = -1.35; x < 1.4; x += 0.42) { const w = 0.24 + (k * 37 % 5) * 0.025, h = 0.2 + (k * 53 % 4) * 0.05; k++; M.caixa(x, y1, -D / 2 + 0.25, w, h, 0.26, shade(k % 3 ? '#a8804e' : '#d9c79a', 0.9 + (k % 4) * 0.05)); M.caixa(x, y1 + h * 0.4, -D / 2 + 0.384, w * 0.5, 0.07, 0.004, '#f6f3ea'); }
  M.quadro(0, H + 0.42, D / 2 + 0.3, 0, 3.2, 0.62, (c, w, h) => { c.fillStyle = LARANJA; c.fillRect(0, 0, w, h); c.fillStyle = '#fff6de'; c.textAlign = 'center'; c.font = '400 50px "Lilita One","Arial Black",sans-serif'; c.fillText('VAI-E-VEM ENTREGAS', w / 2, h * 0.72, w - 30); }, { px: 150 }); for (const s of [-1.4, 1.4]) M.tubo([[s, H - 0.05, D / 2 + 0.27], [s, H + 0.6, D / 2 + 0.27]], 0.02, '#3a3d40', 5);
  precisa(M, 1.75, 1.45, 0, 'PILOTOS', LARANJA); return M.acaba();
}
// Cavalete «Precisa-se», igual nos quatro empregos
export function precisa(M, x, z, yaw, quem, cor) {
  const C = cos(yaw), S = sin(yaw), p = (a, y, b) => [x + C * a + S * b, y, z - S * a + C * b]; for (const s of [-0.34, 0.34]) { M.tubo([p(s, 0, 0.16), p(s, 1.24, 0)], 0.018, '#6b4a30', 5); M.tubo([p(s, 0, -0.3), p(s, 1.2, 0)], 0.016, '#6b4a30', 5); } M.solido(x, 0, z, 0.5, 1.1, 0.4);
  const q = M.quadro(...p(0, 0.76, 0.085), yaw, 0.76, 0.84, (c, w, h) => { c.fillStyle = '#f6f0df'; c.fillRect(0, 0, w, h); c.fillStyle = cor; c.fillRect(0, 0, w, h * 0.27); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '400 34px "Lilita One","Arial Black",sans-serif'; c.fillText('PRECISA-SE', w / 2, h * 0.195, w - 16); c.fillStyle = '#2a211a'; c.font = '400 40px "Lilita One","Arial Black",sans-serif'; c.fillText(quem, w / 2, h * 0.5, w - 18); c.font = '700 19px Arial'; c.fillText('Salário por turno', w / 2, h * 0.68, w - 16); c.fillText('Fala com a chefia', w / 2, h * 0.82, w - 16); }, { px: 230 }); q.rotation.order = 'YXZ'; q.rotation.x = -0.128;
}
// A caixa aberta atrás do banco: fundo, quatro lados e a tampa caída para trás
function bau(g, v) {
  const G = new GB(), c = col(LARANJA), e = col('#23272a'), y = 0.94, z = -0.84, w = 0.23, d = 0.22, h = 0.36; G.box(-w, y - 0.03, z - d, w, y, z + d, e, null, true); for (const [x0, z0, x1, z1] of [[-w, z - d, -w + 0.02, z + d], [w - 0.02, z - d, w, z + d], [-w, z - d, w, z - d + 0.02], [-w, z + d - 0.02, w, z + d]]) G.box(x0, y, z0, x1, y + h, z1, c, null, true); G.box(-w - 0.004, y + 0.1, z - d - 0.004, w + 0.004, y + 0.15, z + d + 0.004, col('#fff6de')); G.box(-w, y + h - 0.3, z - d - 0.045, w, y + h, z - d - 0.02, shade(LARANJA, 0.85), null, true); for (const s of [-1, 1]) G.tube([[s * 0.14, y - 0.03, z + 0.1], [s * 0.12, y - 0.2, z + 0.32]], 0.012, 5, e);
  const m = new THREE.Mesh(G.build(), g.M.prop); m.castShadow = true; v.mesh.add(m); v.bau = [y + 0.005, z]; return m;
}
export const EMB = [['a', '#a8804e'], ['b', '#d9c79a'], ['c', '#c98a4a']].map(([, c]) => g => { g.box(-0.15, 0, -0.13, 0.15, 0.2, 0.13, col(c), null, true); g.box(-0.152, 0.08, -0.132, 0.152, 0.115, 0.132, col(LARANJA)); g.box(-0.05, 0.2, -0.04, 0.05, 0.203, 0.04, col('#f6f3ea')); });
export const PANELA = g => { cil(g, 0, 0, 0, 0.15, 0.16, col('#c9d0d3'), 16); cil(g, 0, 0.16, 0, 0.156, 0.02, col('#aeb6ba'), 16); g.sphere(0, 0.195, 0, 0.025, 0.02, 0.025, col('#23272a'), null, 8, 5); for (const s of [-1, 1]) g.tube([[s * 0.145, 0.11, -0.04], [s * 0.19, 0.12, 0], [s * 0.145, 0.11, 0.04]], 0.011, 5, col('#23272a')); };
const BOLO = g => { g.box(-0.17, 0, -0.17, 0.17, 0.012, 0.17, col('#f6f3ea'), null, true); cil(g, 0, 0.012, 0, 0.14, 0.1, col('#f0c8d0'), 18); cil(g, 0, 0.112, 0, 0.1, 0.075, col('#fff3e2'), 18); for (let i = 0; i < 10; i++) { const a = i * PI / 5; g.sphere(cos(a) * 0.125, 0.118, sin(a) * 0.125, 0.016, 0.014, 0.016, col(i % 2 ? '#c8391f' : '#fff3e2'), null, 6, 4); } g.box(-0.006, 0.187, -0.006, 0.006, 0.25, 0.006, col('#e0b04a')); };

// ---------- A mota ----------
const base = m => { const s = m.estrada(BANCA.x, BANCA.z), [x, z] = em(0, 2.9); return { s, x, z }; };
function mota(m, aqui) {
  if (m.v && !m.v.removed && m.v.health > 0) return m.v; const s = aqui || base(m).s, v = m.veiculo('mota', s.x, s.z, s.yaw, { cor: LARANJA }); if (!v) m.falha('Não há mota livre'); v.owned = true; m.v = v; bau(m.g, v); m.cuida(v, 'A mota ficou desfeita'); m.noFim(() => { v.bau = null; }); return v;
}
// Sítios de entrega: passeios com estrada ao lado, a uma distância que dá gosto fazer, longe uns dos outros e de sítios de respeito
export function destinos(m, n, { de = 150, ate = 380 } = {}, D = []) {
  const c = m.c, q = D[D.length - 1] || base(m).s, L = []; for (let k = 0; k < 160 && L.length < n; k++) {
    const r = de + (ate - de) * random(), a = random() * 2 * PI, e = m.estrada(BANCA.x + sin(a) * r, BANCA.z + cos(a) * r), d = hypot(e.x - BANCA.x, e.z - BANCA.z); if (d < de * 0.8 || d > ate * 1.15 || k < 120 && hypot(e.x - q.x, e.z - q.z) > ate * 1.1 /* a volta segue, não anda para trás e para a frente */ || (e.e?.hw || 0) < 2.6 || c.sagrado?.(e.x, e.z, 25)) continue; const p = m.livre({ x: e.passeio.x, z: e.passeio.z }, 0.7, 5); if (abs(p.y - e.y) > 0.9 || hypot(p.x - e.x, p.z - e.z) > 8 || c.surface(p.x, p.z) === 'sea') continue; if ([0.45, 1.25].some(h => m.g.phys.cast(e.x, max(e.y, p.y) + h, e.z, (p.x - e.x) / hypot(p.x - e.x, p.z - e.z), 0, (p.z - e.z) / hypot(p.x - e.x, p.z - e.z), hypot(p.x - e.x, p.z - e.z) + 0.4))) continue; if ([...D, ...L].some(o => hypot(o.x - p.x, o.z - p.z) < 85)) continue; L.push({ x: p.x, z: p.z, y: p.y, rua: e });
  } for (const o of L) o.d = 0; let u = q; for (const o of L) { o.d = hypot(o.x - u.x, o.z - u.z) * 1.35; u = o; } return L;
}
const GENTE = [['Sô Barbosa', 'kotaj'], ['Dona Genoveva', 'mama4'], ['Mana Tomásia', 'func3'], ['Sô Gaspar', 'func6'], ['Dona Eugénia', 'kotab'], ['Mano Anselmo', 'jov6'], ['Kota Baptista', 'kotal'], ['Mana Leonor', 'jov2']];
const OBRIGADO = [['Já? Nem tive tempo de pôr a mesa!', 'Isto veio a voar!'], ['Obrigado. Ainda está bom.', 'Chegou, é o que interessa.'], ['Pensei que vinhas a pé.', 'O vizinho já almoçou, jantou e dormiu.']];

// Uma entrega do princípio ao fim. tipo: 'comida' arrefece, 'bolo' amassa-se com pancadas. Devolve o quanto correu bem (0 a 1)
export async function entrega(m, v, D, C, i, de, { tipo = 'encomenda', coisa, o, lim, na = async e => e, fala } = {}) {
  const g = m.g, [nome, look] = C, w = atan2(D.rua.x - D.x, D.rua.z - D.z), e = m.pessoa(look, D.x, D.z, w, { nome, y: D.y }); let tempo = 0, inteiro = 1, chega = false; lim ??= D.d / 6.5 + 22; o ||= m.jaNoCarro(v, m.coisa(coisa || pick(EMB), v.pos.x, v.pos.y, v.pos.z));
  let vel = 0, sac = 0; m.junto(m.espera(dt => {
    if (chega) return true; if (g.cut || m.n.falando) return false; if (m.p.car === v || tempo > 0) tempo += dt; const s = v.speed ?? 0; if (tipo === 'bolo' && g.time > sac && abs(vel) - abs(s) > 3.2) { inteiro = max(0.1, inteiro - 0.24); sac = g.time + 1.2; g.audio.golpe?.('corpo', 0.4, v.pos.x, v.pos.y, v.pos.z); g.hud.toast(inteiro > 0.5 ? 'O bolo abanou!' : 'O bolo já não é o que era…', 'alerta'); } vel = s;
    g.hud.race(null, null, null, tipo === 'bolo' ? inteiro : clamp(1 - tempo / lim, 0, 1), tipo === 'bolo' ? 'Bolo inteiro' : tipo === 'comida' ? 'Ainda quente' : 'A horas'); return false;
  }));
  if (m.p.car !== v) await m.entra(v, `Entrega ${i + 1} de ${de}: sobe para a mota`); await m.vai(D.rua.x, D.rua.z, { txt: `Entrega ${i + 1} de ${de}: ${nome}${tipo === 'bolo' ? '. Devagar nas lombas!' : ''}`, r: 7, parar: true, carro: v, aviso: 'A encomenda está na mota' }); chega = true; g.hud.race(); const bom = tipo === 'bolo' ? inteiro : clamp(1.25 - tempo / lim * 0.75, 0.15, 1);
  diz(m, e, pick(['É aqui! É aqui!', 'Ó piloto, é para mim!', 'Até que enfim!'])); e.gesto?.(POSE.acena, 3); await m.sai('Desce da mota'); await m.tira(v, o, { texto: 'Tirar da caixa', txt: 'Tira a encomenda da caixa da mota', r: 1.7 }); const quem = await na(e, o) || e; await m.da(quem, { texto: 'Entregar', txt: `Entrega em mão: ${quem.nomeM}`, r: 2.3 });
  nota(m, bom, 1.5); const k = bom > 0.8 ? 0 : bom > 0.45 ? 1 : 2; if (fala) await fala(quem, bom); else await m.fala(quem.nomeM, tipo === 'bolo' ? ['Está perfeito! Até tenho pena de o cortar.', 'Descaiu um bocadinho… mas é de comer.', 'Pedi um bolo. Isto é uma açorda!'][k] : pick(OBRIGADO[k])); if (k < 2) gorjeta(m, k ? 50 : 100 + floor(random() * 4) * 50); m.tiraCoisa(o); m.junto(m.dorme(6).then(() => { m.some(e); })); return bom;
}
// Na banca: farda, a mota à porta e a Mana Celma ao balcão
function celma(m) { if (m.ce && !m.ce.gone) return m.ce; const [x, z] = em(-0.35, -0.25), y = m.g.city.ground(BANCA.x, BANCA.z) + 0.06; return m.ce = m.pessoa('celma', x, z, BANCA.yaw, { nome: CELMA, y, set: { intocavel: true } }); }
export async function pega(m, falas, carga, j = 0) {
  const F = m.farda ||= farda(m.n, 'mota'), b = base(m), [x, z] = em(1.0, 2.2 + 0.8 * j); await m.corta(['Farda vestida', 'A mota está à porta, de depósito cheio'], async () => { await veste(m, F); m.poeJogador(x, z, BANCA.yaw + PI); mota(m, j ? /* num turno a meias as motas ficam em fila */ { ...b.s, x: b.s.x - sin(b.s.yaw) * 3.2 * j, z: b.s.z - cos(b.s.yaw) * 3.2 * j } : undefined); celma(m); }); const v = m.v; for (const f of falas) await m.fala(CELMA, f);
  const [bx, bz] = em(-0.9, 1.05), y = m.g.city.ground(BANCA.x, BANCA.z), o = m.coisa(carga, bx, y + 0.06, bz, { yaw: BANCA.yaw }); await m.pega(o, { texto: 'Pegar na encomenda', txt: 'As encomendas estão ao pé do balcão', r: 2 }); await m.guarda(v, { texto: 'Pôr na caixa', txt: 'Arruma a encomenda na caixa da mota', r: 1.8 }); return o;
}
const prepara = async m => { m.farda ||= farda(m.n, 'mota'); await veste(m, m.farda); if (!m.v || m.v.removed) { const s = m.estrada(m.p.pos.x, m.p.pos.z); mota(m, s); } };
export const quem = m => (m.Q ||= baralha(GENTE)), onde = (m, i, n, o) => { m.D ||= []; for (; m.D.length <= i;) { const L = destinos(m, 1, o, m.D); if (!L.length) m.falha('A rua está cortada'); m.D.push(L[0]); } return m.D[i]; };
export async function fecho(m, fala, contas) {
  m.p.car && await m.sai('Desce da mota'); await m.corta(['Fim do turno', 'De volta à banca'], () => { const v = m.v, s = base(m).s, [x, z] = em(-0.35, 2.3); m.poeJogador(x, z, BANCA.yaw + PI); if (v && !v.removed) v.remove?.(); m.v = null; m.M.guards = []; celma(m); }); await contas?.(celma(m)); await m.falaCom(celma(m), [fala()], ['Até amanhã, chefia'], { quem: CELMA, txt: 'Fala com a Mana Celma' });
}
const bem = m => m.d.nS / m.d.nT > 0.75;

// ---------- Estafeta ----------
const estafeta = [
  ['Primeira encomenda', async m => { const C = quem(m)[0], o = await pega(m, ['Três entregas. A caixa vai aberta, por isso nada de cavalinhos!'], EMB[0]); await entrega(m, m.v, onde(m, 0), C, 0, 3, { o }); }],
  ['Sou eu! Não, sou eu!', async m => {
    const v = mota(m), D = onde(m, 1), C = quem(m)[1], B = quem(m)[2]; await entrega(m, v, D, C, 1, 3, { tipo: 'comida', coisa: PANELA, na: async e => {
      const q = m.livre({ x: D.x + cos(e.yaw) * 1.7, z: D.z - sin(e.yaw) * 1.7 }, 0.4, 2.5), f = m.pessoa(B[1], q.x, q.z, e.yaw, { nome: B[0], y: q.y }); await m.usa(e, 'Ler a etiqueta', 0, { r: 3.2, txt: 'Duas pessoas querem a mesma panela. Lê a etiqueta' }); await m.fala('A etiqueta', '«Muamba de galinha. Sem gindungo.»', 3); await m.fala(B[0], 'É minha! Muamba bem picante, como eu gosto!'); await m.fala(C[0], 'Essa é a minha. Gindungo faz-me chorar.');
      const ok = await pergunta(m, null, 'De quem é a panela?', ['A etiqueta diz: sem gindungo.'], [C[0], B[0], 'De quem der mais'], { peso: 1 }); if (!ok) { await m.fala(C[0], 'Ó piloto! Lê lá outra vez!'); await m.fala(B[0], 'Pronto, pronto. Eu só cheirei…'); } m.junto(m.dorme(9).then(() => m.some(f))); return e;
    } });
  }],
  ['O troco', async m => { const v = mota(m), C = quem(m)[3]; await entrega(m, v, onde(m, 2), C, 2, 3, { fala: async e => { const p = 1650 + floor(random() * 4) * 50, da = 2000 + (random() < 0.5 ? 0 : 500), tr = da - p; await pergunta(m, e, e.nomeM, [`São ${fmtKz(p)}, não é? Toma ${fmtKz(da)}.`], [`Troco: ${fmtKz(tr)}`, `Troco: ${fmtKz(tr + 100)}`, 'Hoje não há trocos'], { bem: 'Certo. Assim volto a chamar.', mal: 'Hum… Eu também andei na escola!' }); } }); await fecho(m, () => bem(m) ? 'Três entregas e nenhuma reclamação. Gosto disto!' : 'O telefone não parou… Amanhã mais depressa.'); }],
];
// ---------- Estafeta de confiança ----------
const confianca = [
  ['Funje não espera', async m => { const o = await pega(m, ['Hoje levas o que não pode falhar. Funje quente e um bolo de noivos.', 'O funje primeiro. Frio, é cimento!'], PANELA); await entrega(m, m.v, onde(m, 0), quem(m)[0], 0, 3, { tipo: 'comida', o, lim: onde(m, 0).d / 8.5 + 16 }); }],
  ['O bolo dos noivos', async m => { const v = mota(m); m.obj('O bolo vai na caixa. Sem pancadas!'); await entrega(m, v, onde(m, 1), ['Mana Perpétua', 'mama3'], 1, 3, { tipo: 'bolo', coisa: BOLO }); }],
  ['A morada errada', async m => {
    const v = mota(m), D = onde(m, 2), C = quem(m)[2]; if (!m.d.foi) { if (m.p.car !== v) await m.entra(v, 'Última entrega: sobe para a mota'); await m.vai(D.rua.x, D.rua.z, { txt: `Entrega 3 de 3: ${C[0]}`, r: 7, parar: true, carro: v }); const r = await m.conversa(null, C[0] + ' (ao telefone)', ['Estás aí? Ai, enganei-me na rua…', 'É já ali, dois minutos. Vens cá?'], [{ t: 'Vou aí. Diz-me a rua', v: 1 }, { t: `Vou, mas são mais ${fmtKz(200)}`, v: 2 }, { t: 'A morada era esta. Fica aqui', v: 0 }]); m.d.foi = 1; nota(m, [0.2, 1, 0.8][r]); if (!r) { m.fama({ r: -2 }); await m.fala(CELMA, 'O cliente ligou-me a gritar. Vai lá, faz favor!'); } else if (r === 1) m.fama({ r: 2 }); else m.d.gor = (m.d.gor || 0) + 200; }
    const L = m.D2 ||= destinos(m, 1, { de: 120, ate: 330 }, m.D)[0]; if (L) L.d = hypot(L.x - m.p.pos.x, L.z - m.p.pos.z) * 1.35; await entrega(m, v, L || D, C, 2, 3); await fecho(m, () => bem(m) ? 'O noivo chorou com o bolo. De alegria, desta vez!' : 'O bolo chegou. Em partes, mas chegou.');
  }],
];
// ---------- Chefe de zona: a ordem é que faz o turno ----------
const chefe = [
  ['A volta do dia', async m => {
    m.farda ||= farda(m.n, 'mota'); await pega(m, ['Faltou um piloto. Quatro entregas, e todos têm pressa.', 'Tu é que mandas na volta. Pensa no caminho!'], EMB[1]); const v = m.v, Q = quem(m); for (const o of [...m.malhas]) if (o.parent === v.mesh) m.tiraCoisa(o); m.D = []; onde(m, 3, 4, { de: 110, ate: 270 });
    // Prazos: quem for pela volta mais curta chega a tempo a todos; quem andar para trás e para a frente, não
    let u = v.pos, t = 0; const T = [], falta = new Set([0, 1, 2, 3]); while (falta.size) { const k = [...falta].sort((a, b) => hypot(m.D[a].x - u.x, m.D[a].z - u.z) - hypot(m.D[b].x - u.x, m.D[b].z - u.z))[0], d = hypot(m.D[k].x - u.x, m.D[k].z - u.z) * 1.35; t += d / 7 + 26; T[k] = t; falta.delete(k); u = m.D[k]; }
    m.M4 = { T, F: new Set([0, 1, 2, 3]), t0: m.g.time }; await volta(m, v, Q, 2);
  }],
  ['Metade já está', async m => { const v = mota(m), Q = quem(m); if (!m.M4) { m.D = []; onde(m, 1, 2, { de: 110, ate: 270 }); m.M4 = { T: [90, 180], F: new Set([0, 1]), t0: m.g.time }; } await volta(m, v, Q, 0); }],
  ['Fechar as contas', async m => {
    await fecho(m, () => bem(m) ? 'Quatro clientes, quatro sorrisos. A zona é tua.' : 'Quatro entregas e duas reclamações. Já vi pior. Já FIZ pior!', async e => { const L = Array.from({ length: 4 }, () => 500 + floor(random() * 12) * 100), s = L.reduce((a, b) => a + b, 0); await pergunta(m, e, CELMA, [`As contas da volta: ${L.join(' + ')}.`, 'Quanto é que me entregas?'], [fmtKz(s), fmtKz(s - 100), fmtKz(s + 300)], { bem: 'Bate certo. Nem preciso da máquina.', mal: 'Conta outra vez. A máquina e eu esperamos.', peso: 1.5 }); });
  }],
];
async function volta(m, v, Q, ate) {
  const M = m.M4, g = m.g; while (M.F.size > ate) { const t = g.time - M.t0, L = [...M.F].map(k => ({ k, d: hypot(m.D[k].x - m.p.pos.x, m.D[k].z - m.p.pos.z), r: M.T[k] - t })), k = L.length === 1 ? L[0].k : await m.conversa(null, 'A quem vais agora?', ['Vê a distância e a pressa de cada um.'], L.map(q => ({ t: `${Q[q.k][0]}: ${round(q.d / 10) * 10} m, ${q.r > 15 ? `espera ${max(1, round(q.r / 30)) * 30} s` : 'já está à espera'}`, v: q.k }))); M.F.delete(k); await entrega(m, v, m.D[k], Q[k], 3 - M.F.size, 4, { lim: max(12, M.T[k] - (g.time - M.t0)) }); }
}
export function turno(E, r) { return [{ nome: 'Vai-e-Vem Entregas', cor: LARANJA, letra: 'V' }, { t: ['Três entregas', 'Entregas de confiança', 'Chefe de zona'][r], passos: [estafeta, confianca, chefe][r].map(([nome, faz], i) => ({ nome, prepara, faz })) }]; }
