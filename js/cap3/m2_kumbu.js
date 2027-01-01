// Capítulo 3, missão 2: «O primeiro kumbu». De manhã há três propostas no quintal: a obra com o Sô Adão, o mercado com a Mana Ntumba, e uma caixa
// de que o Mano Zau não diz o que tem. Quem joga escolhe a pé, indo ter com a pessoa; só então se vão buscar os passos desse caminho. No fim do dia
// volta-se a casa e guarda-se o dinheiro no cofre do quarto: roda-se o disco, abre-se a porta, põem-se os maços lá dentro e fecha-se.
import { ALTO } from '../interior.js';
import { MACO } from '../cap1/m4_pecas.js';
import { Muda, V, guiado, pede, vaiPara } from '../cap1/cenas.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { noCorpo, POSE } from '../gente/poses.js';
import { col, shade } from '../geo.js';
import { segredo } from '../missoes/segredo.js';
import { paraSala, passeia } from '../missoes/luz_ajuda.js';
import { ADA, adao, gente } from '../trilhos/comum.js';
import { clamp, fmtKz, lerp, smooth } from '../util.js';
import { CASA } from './quarto_sala.js';
import { casas, cena, emObras, noQuarto, rua, som } from './m1_comum.js';
import { GRADE, NTU, TU, ZAU, qualDeles } from './m2_comum.js';
const { sin, cos, atan2, PI, min, max, round } = Math, NORTE = PI, LESTE = PI / 2, OESTE = -PI / 2, CIMA = V(0, 1, 0), A = V(), B = V(), C = V(), F = V(), L1 = V();

// ---------- Os três caminhos ----------
// Cada um tem o seu ficheiro, com os passos do meio. A primeira parte e a última são as mesmas para todos
const VIAS = { obra: () => import('./m2_obra.js'), banca: () => import('./m2_obra.js'), encomenda: () => import('./m2_obra.js') /* FALTA: m2_banca.js e m2_encomenda.js */ };
export async function poeVia(q, via) { const M = await (VIAS[via] || VIAS.obra)(); q.passos = [ESCOLHA, ...M.passos, GUARDAR]; return q.passos; }

// ---------- A escolha ----------
// Uma caixa de cartão com fita
export const CAIXA_ZAU = g => { g.box(-0.24, 0, -0.17, 0.24, 0.27, 0.17, col('#b58a56'), null, true); g.box(-0.242, 0.262, -0.026, 0.242, 0.2725, 0.026, col('#d9c9a0')); for (const s of [-1, 1]) g.box(min(s * 0.24, s * 0.2425), 0.15, -0.026, max(s * 0.24, s * 0.2425), 0.27, 0.026, col('#d9c9a0'), null, true); g.box(-0.13, 0.07, 0.17, 0.05, 0.17, 0.1715, col('#8e6a3e')); };
async function aEscolha(m) {
  const K = cena(m), { q, L } = K, pt = (x, z) => q.em(x, z), no = (x, y, z) => { const a = q.v(x, y, z); return [a.x, a.y, a.z]; }, e = adao(m, q); K.ad = e;
  const ntu = gente(m, q, 'mama3', -1.15, 2.55, LESTE, { nome: NTU }), zau = gente(m, q, 'elego3', 2.45, 3.5, NORTE + 0.3, { nome: ZAU }); K.ntu = ntu; K.zau = zau; ntu.face = zau.face = false;
  K.grades = [m.coisa(GRADE('#c8452f'), ...no(-1.05, 0, 3.15), { yaw: q.yaw + 0.1 }), m.coisa(GRADE('#2f7f86'), ...no(-1.04, 0.245, 3.16), { yaw: q.yaw + 0.02 })]; K.caixa = m.coisa(CAIXA_ZAU, ...no(2.45, 1, 3.3)); m.comCoisa(zau, K.caixa);
  // Quem joga fica no meio do quintal, e a câmara faz de olhos dele: um de cada vez
  const c = pt(0.3, 1.45); await guiado(m, async G => {
    await vaiPara(m, G, c, q.yaw + 0.9, 1.6); e.face = false; e.yaw = q.yaw - 0.75; const de = (x, z, alvo, fov, h = 1.38, lado = 0) => L.ve([x, 1.56, z], o => o.set(alvo.pos.x, alvo.pos.y + h, alvo.pos.z).addScaledVector(F.set(cos(q.yaw), 0, -sin(q.yaw)), lado), fov, { dura: 0.01 });
    de(0.95, 2.6, e, 38, 1.45); await m.falas([[ADA, 'A carrinha sai às sete. Na obra falta um par de mãos.'], [ADA, 'Bloco, massa e muro. Paga-se ao fim do dia.']]);
    G.yaw = q.yaw - LESTE * 0.8; de(0.62, 1.95, ntu, 37); ntu.gesto?.(POSE.conversa, 7); await m.falas([[NTU, 'Ou vens comigo ao mercado, e vendemos ao portão.'], [NTU, 'Quem compra bem, vende a rir.']]);
    G.yaw = q.yaw + 0.8; de(1.3, 1.5, zau, 37, 1.34); await m.falas([[ZAU, 'Eu pago o dobro. É só levar uma caixa.']]); G.yaw = q.yaw + 1.6; de(0.95, 2.6, e, 38, 1.45); await m.falas([[ADA, 'O dobro de quê? De dores de cabeça?']]);
  }); L.solta(); ntu.face = zau.face = e.face = true;
  const r = await qualDeles(m, [{ a: e, t: 'Ir com o Sô Adão', via: 'obra' }, { a: ntu, t: 'Ir com a Mana Ntumba', via: 'banca' }, { a: zau, t: 'Ouvir o Mano Zau', via: 'encomenda' }], 'Escolhe com quem vais trabalhar');
  m.d.via = m.mod.esc.caminho = r.via; try { await poeVia(m.q, r.via); } catch { m.falha('Sem rede. Tenta outra vez daqui a pouco'); } m.vivo();
  if (r.via === 'obra') { await m.falas([[ADA, 'Boa. Hoje dói, amanhã é parede.']]); m.junto(m.fala(NTU, 'Leva chapéu! E volta com os dedos todos!')); } else if (r.via === 'banca') { await m.falas([[NTU, 'Assim é que é! Traz bolsos fundos.'], [ADA, 'Pronto. Os blocos que se carreguem.']]); } else await m.falas([[TU, 'E o que é que a caixa tem?'], [ZAU, 'Vês? Já começámos mal.'], [ADA, 'Eu não ouvi nada. Nem quero.']]);
  if (r.via !== 'banca') m.junto(passeia(m, ntu, [q.p(-0.2, 2.9), q.p(-3.5, 0.3)], 1.2, q.yaw)); if (r.via !== 'encomenda') m.junto(passeia(m, zau, [q.p(2.1, 5.4), q.p(7.5, 6.2)], 1.3).then(() => { m.tiraCoisa(K.caixa); m.some(zau); }));
}

// ---------- O cofre ----------
// O do quarto é uma peça só. Enquanto se mexe nele, o lugar fica para este, que abre: a porta roda do lado direito de quem está à frente
const OC = { x: -2.92, z: -0.33, w: 0.5, h: 0.56, d: 0.46 }, NUM = [19, 82];
const CORPO = g => { const { w, h, d } = OC, c = col('#3a4046'), e = 0.035, X = w / 2, Z = d / 2, q = shade('#3a4046', 0.55); g.box(-X, 0, -Z, X, e, Z, c, null, true); g.box(-X, h - e, -Z, X, h, Z, c); g.box(-X, e, -Z, X, h - e, -Z + e, c); for (const s of [-1, 1]) g.box(min(s * X, s * (X - e)), e, -Z, max(s * X, s * (X - e)), h - e, Z, c); g.box(-X + e, e, -Z + e, X - e, e + 0.004, Z - 0.02, q); g.box(-X + e, 0.285, -Z + e, X - e, 0.3, Z - 0.05, shade('#4a5259', 0.8), null, true); g.quad([-X + e, e, -Z + e + 0.002], [X - e, e, -Z + e + 0.002], [X - e, h - e, -Z + e + 0.002], [-X + e, h - e, -Z + e + 0.002], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], q); };
const FOLHA = g => { const c = col('#4a5259'); g.box(-0.43, 0, -0.012, 0, 0.47, 0.022, c, null, true); g.box(-0.4, 0.03, 0.022, -0.03, 0.44, 0.026, shade('#4a5259', 0.86)); g.box(-0.4, 0.05, -0.03, -0.05, 0.42, -0.012, shade('#4a5259', 0.7), null, true); for (const y of [0.07, 0.38]) g.box(-0.012, y, -0.02, 0.014, y + 0.06, 0.03, col('#8b9196'), null, true); };
const DISCO = g => { g.m = null; const c = col('#c9ced1'); for (const [r, z0, z1, k] of [[0.062, 0, 0.012, 0.75], [0.046, 0.012, 0.034, 1]]) { const n = 20; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, s = k * (i % 2 ? 1 : 0.84); g.quad([cos(a) * r, sin(a) * r, z0], [cos(b) * r, sin(b) * r, z0], [cos(b) * r, sin(b) * r, z1], [cos(a) * r, sin(a) * r, z1], [cos((a + b) / 2), sin((a + b) / 2), 0], [[0, 0], [1, 0], [1, 1], [0, 1]], shade('#c9ced1', s)); g.quad([0, 0, z1], [cos(a) * r, sin(a) * r, z1], [cos(b) * r, sin(b) * r, z1], [0, 0, z1], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], c); } } g.box(-0.004, 0.02, 0.034, 0.004, 0.044, 0.0355, col('#b3261a')); };
const PEGA = g => { g.box(-0.013, -0.013, 0, 0.013, 0.013, 0.04, col('#8b9196'), null, true); g.box(-0.016, -0.1, 0.034, 0.016, 0.018, 0.054, col('#c9b06a'), null, true); };
class Cofre {
  constructor(m, s, tem) {
    const a = s.mundo(OC.x, 0, OC.z); this.m = m; this.o = m.coisa(CORPO, a.x, ALTO, a.z, { yaw: LESTE }); const filho = (f, x, y, z, pai) => { const k = m.coisa(f, 0, 0, 0); pai.add(k); k.position.set(x, y, z); return k; };
    this.porta = filho(FOLHA, 0.215, 0.045, OC.d / 2, this.o); this.disco = filho(DISCO, -0.17, 0.27, 0.026, this.porta); this.pega = filho(PEGA, -0.35, 0.27, 0.026, this.porta); this.pega.rotation.z = -PI / 2; this.a = 0;
    /* o que já lá estava de outros dias */ for (let i = 0; i < tem; i++) filho(MACO(i), (i % 3 - 1) * 0.125, 0.04 + Math.floor(i / 3) * 0.027, -0.05 + (i % 2) * 0.02, this.o).rotation.y = PI / 2 + (i % 3) * 0.06;
  }
  abre(k) { this.a = k; this.porta.rotation.y = k * 1.95; }
  // Onde fica o maço k da prateleira de cima
  lugar(k) { this.o.updateWorldMatrix(true, false); return this.o.localToWorld(V((k % 2 ? 0.07 : -0.07), 0.302 + Math.floor(k / 2) * 0.027, 0.06)); }
}
// De joelhos à frente do cofre. alvo(b, mão) põe a mão direita; w sobe e desce devagar
class Joelhos {
  constructor(apoio) { this.apoio = apoio; /* onde a mão esquerda se encosta */ this.w = 0; this.t = 0; this.fim = false; this.k = 0; }
  passo(b, dt) { this.t += dt; this.w = clamp(this.w + (this.fim ? -dt : dt) * 1.25, 0, 1); const w = smooth(0, 1, this.w); noCorpo(b, POSE.ajoelha, w, this.t, 0.3); inclina(b, 0.16 * w); this.k = clamp(this.k + (this.alvo ? dt : -dt) * 2.6, 0, 1); if (this.alvo) this.ult = this.alvo; const k = smooth(0, 1, this.k); if (this.apoio) { const y = b.root.rotation.y; mao(b, 'E', this.apoio, w, B.set(0, -1, 0), C.set(sin(y), 0, cos(y)), 0.45, true); if (this.fim && w < 0.02) maoLivre(b, 'E'); } if (k > 0 && this.ult) { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L1.set(cos(y), 0, -sin(y)); this.ult(b, k, dt); } else if (!this.m) maoLivre(b, 'D'); if (this.m) { this.m.passo(b, dt); if (this.m.feito) this.m = null; } }
  get feito() { return this.fim && this.w <= 0; }
}
// Em casa: o quarto onde se mora, tal e qual; quem já lá não mora entra no que o Sô Adão guardou como estava
async function emCasa(m, P) {
  const H = casas(m), c = H.c.banda, n = m.n; if (!H.tem('banda') || c.fora) { emObras(m); const Q = await noQuarto(m, 5, P); m.d.alheio = 1; return Q.s; }
  const s = H.sala('banda'); c.obra = 2; if (s.montada && n.dentro !== s) s.desmonta(); m.noFim(() => { delete c.obra; if (n.dentro === s) s.refaz().then(() => H.chegou('banda', s)); else if (s.montada) s.desmonta(); }); const r = await paraSala(m, CASA, rua(m), P); return r;
}
async function guardar(m) {
  const K = cena(m), { q, L, S } = K, { n, p } = m, H = casas(m), j = m.d.jorna = round(m.d.jorna || 2400), pt = (x, z) => q.em(x, z), e = K.ad && !K.ad.gone ? K.ad : K.ad = adao(m, q), via = m.d.via;
  // No quintal
  let ja = 0;
  if (m.comp?.some(k => k.e === e)) m.companheiro(e, false); { const a = pt(0.7, 1.5); if (m.dist(e) > 40) { e.pos.set(a.x, q.y, a.z); e.chao = q.y; e.face = true; ja = 1; } else m.junto(passeia(m, e, [q.p(2.0, 5)], 1.35).then(() => { e.chao = q.y; return passeia(m, e, [q.p(1.3, 3.3), [a.x, a.z]], 1.35, q.yaw + 0.6); }).then(() => { e.face = true; ja = 1; })); }
  const d0 = pt(1.8, 1.9); await m.vai({ x: d0.x, y: q.y, z: d0.z }, { txt: 'Entra no quintal', r: 1.5 }); m.obj(''); { const a = pt(1.85, 2.2); L.ve([-0.6, 1.55, 3.2], [1.3, 1.2, 1.75], 42, { dura: 0.6, ate: [-0.35, 1.52, 3.05], seg: 12, livre: true }); await guiado(m, G => vaiPara(m, G, a, atan2(pt(0.7, 1.5).x - a.x, pt(0.7, 1.5).z - a.z), 1.5)); let s = 0; await m.espera(dt => (s += dt || 0) > 5 || ja); } await m.falas(via === 'obra' ? [[ADA, 'Agora ouve: bolso cheio chama dedos.'], [TU, 'Então guardo onde?']] : [[ADA, 'Então? Esse bolso vem mais pesado?'], [TU, via === 'banca' ? 'Pesado e bem vendido.' : 'Pesado. Mas não perguntes.']]);
  await m.falas([[ADA, 'No teu quarto há um cofre. Abre com 19 e 82.'], [TU, '82? O ano em que casou?'], [ADA, 'O ano do meu primeiro fato. Foi mais caro.']]); L.solta();
  // No quarto
  const r0 = rua(m); await m.usa({ x: r0.x, y: q.y, z: r0.z }, 'Entrar no quarto', 0, { r: 1.3, txt: 'Entra no teu quarto', alt: 1.9 }); m.obj(''); let s; await m.corta(null, async () => { s = await emCasa(m, { x: 1.3, z: 1.2, yaw: NORTE + 0.5 }); const c = H.c.banda.cofre || 0; K.cofre = new Cofre(m, s, m.d.alheio ? 0 : c > 0 ? min(6, 1 + Math.floor(c / 2500)) : 0); });
  const X = K.cofre, mu = (x, z) => { const a = s.mundo(x, 0, z); return { x: a.x, y: ALTO, z: a.z }; }, v = (x, y, z) => { const a = s.mundo(x, 0, z); return [a.x, ALTO + y, a.z]; }, LW = s === m.Q?.s ? m.Q.L : L, ver = (de, ol, f, o) => LW === L ? L.ve(c => c.set(...v(...de)), c => c.set(...v(...ol)), f, o?.ate ? { ...o, ate: c => c.set(...v(...o.ate)) } : o) : LW.ve(de, ol, f, o), larga = () => LW.solta();
  const pe = mu(-2.17, -0.33); await m.usa(pe, 'Abrir o cofre', 0, { r: 1.25, txt: 'Abre o cofre, ao pé da cama', alt: 0.9 }); m.obj(''); ver([-2.02, 1.12, 1.18], [-2.66, 0.4, -0.3], 42, { dura: 0.6 });
  const quanto = await guiado(m, async G => {
    await vaiPara(m, G, pe, OESTE, 1.3); G.cola(pe.x, pe.z, OESTE, 0); G.yaw = OESTE; const J = new Joelhos(X.o.localToWorld(V(-0.12, OC.h + 0.015, 0.12))); G.apos = (b, dt) => J.passo(b, dt); await m.dorme(0.9);
    // A mão no disco: os dedos rodam com ele
    let giro = 0, v0 = 0; const noDisco = (b, w) => { X.disco.localToWorld(A.set(0, 0, 0.03)); mao(b, 'D', A, w, B.copy(F), C.copy(CIMA).applyAxisAngle(F, sin(giro) * 0.75 - 0.3), 0.3, true); }, naPega = (b, w) => { X.pega.localToWorld(A.set(0, -0.045, 0.05)); mao(b, 'D', A, w, B.copy(F).addScaledVector(L1, 0.15), C.copy(L1).addScaledVector(CIMA, 0.2), 0.15, true); };
    J.alvo = noDisco; m.obj('Roda o disco até 19, e depois até 82'); await segredo(m, { numeros: NUM, aoRodar: x => { let d = x - v0; if (d > 50) d -= 100; else if (d < -50) d += 100; v0 = x; giro -= d * 0.0628; X.disco.rotation.z = giro; }, aoCerto: i => { if (!i) m.junto(m.fala(TU, 'Dezanove. Falta o 82.')); }, aoErro: k => { if (k === 1) m.junto(m.fala(TU, '19 e 82. O ano do fato.')); } }); m.obj('');
    // O puxador e a porta
    J.alvo = naPega; await m.dorme(0.5); let t = 0; som(m, 'o_fecho', 0.5); await m.espera(dt => { t += dt || 0; X.pega.rotation.z = lerp(-PI / 2, 0, smooth(0, 0.45, t)); return t > 0.55; }); m.g.audio.porta?.('ferro'); t = 0; await m.espera(dt => { t += dt || 0; X.abre(smooth(0, 1.3, t)); if (t > 0.75) J.alvo = null; return t > 1.35; });
    // Quanto fica
    const k = await m.conversa(null, TU, [`São ${fmtKz(j)}. Quanto é que fica aqui?`], [{ t: 'Tudo. Longe da vista, longe da festa.', v: 1 }, { t: 'Metade. A outra metade é para viver.', v: 0.5 }, { t: 'Um quarto. Também mereço!', v: 0.25 }]), N = k === 1 ? 4 : k === 0.5 ? 2 : 1;
    for (let i = 0; i < N; i++) {
      await pede(m, 'maco', i ? 'Pôr mais um maço' : 'Pôr um maço no cofre', { quando: () => { m.obj(`Guarda o kumbu: ${i} de ${N}`); return true; } }); m.obj(''); const b0 = p.b.root, y = b0.rotation.y, o = m.coisa(MACO(i), b0.position.x + sin(y) * 0.2 - cos(y) * 0.24, ALTO + 0.5, b0.position.z + cos(y) * 0.2 + sin(y) * 0.24, { yaw: OESTE + PI / 2 }); som(m, 'o_papel', 0.4); const M = J.m = new Muda(o, X.lugar(i), { seg: 1.5, alto: 0.08, dobra: 0.14, aoLargar: () => som(m, 'o_papel', 0.5) }); await m.espera(() => M.feito);
    }
    // Fecha-se, e roda-se o disco para ninguém saber
    J.alvo = naPega; t = 0; await m.dorme(0.45); await m.espera(dt => { t += dt || 0; X.abre(1 - smooth(0, 1.1, t)); return t > 1.15; }); som(m, 'chapa', 0.5, X.o.position); t = 0; await m.espera(dt => { t += dt || 0; X.pega.rotation.z = lerp(0, -PI / 2, smooth(0, 0.4, t)); return t > 0.45; }); som(m, 'o_fecho', 0.5); J.alvo = noDisco; await m.dorme(0.45); t = 0; await m.espera(dt => { t += dt || 0; giro += (dt || 0) * 6 * (1 - smooth(0.5, 0.9, t)); X.disco.rotation.z = giro; return t > 0.9; }); J.alvo = null; J.fim = true; await m.espera(() => J.feito); return k;
  }); larga();
  const fica = round(j * quanto / 50) * 50; m.d.cofre = fica; m.g.hud.toast(`${fmtKz(fica)} ${m.d.alheio ? 'bem guardados' : 'no cofre do quarto'}`, 'bom');
  // O fim do dia, sentado na cama
  const fam = m.escolheu('plano') === 'familia', fecho = async () => { await m.falas([[TU, 'Um dia inteiro cabe numa caixa de ferro.'], fam ? [TU, 'Casa, companhia e, quem sabe, um berço.'] : [TU, 'Renda paga, cabeça leve.']]); m.junto(m.falas([['Mana Ntumba, lá fora', 'Vizinhança! Sábado há música na esplanada!'], ['Mana Ntumba, lá fora', 'Leva companhia. Ou arranja-a lá!']])); await m.dorme(5.5); };
  if (m.d.alheio || H.c.banda.niv.cama) { const b = mu(-1.28, -1.45), a = mu(-1.84, -1.45); await m.usa(b, 'Sentar na cama', 0, { r: 1.25, txt: 'Senta-te um bocado na cama' }); m.obj(''); ver([0.5, 1.25, -0.55], [-1.75, 0.85, -1.6], 42, { ate: [0.2, 1.22, -0.8], seg: 12 }); await S.senta({ x: a.x, z: a.z, y: ALTO, h: 0.52, yaw: LESTE, px: b.x, pz: b.z }); som(m, 'pano', 0.2); await fecho(); await S.levanta(); larga(); } else await fecho();
  if (!m.d.alheio && fica) { H.c.banda.cofre = (H.c.banda.cofre || 0) + n.ganho(fica); m.d.guardado = fica; }
}
const ESCOLHA = { nome: 'A escolha', faz: aEscolha }, GUARDAR = { nome: 'Guardar o kumbu', prepara: m => { const q = cena(m).q, a = q.em(2, 5.2); m.hora(17.2); m.poeJogador(a.x, a.z, q.yaw + PI); }, faz: guardar };
// O que se leva no bolso: a jorna, menos o que ficou no cofre
export const premio = m => max(0, round(m.d.jorna || 0) - round(m.d.guardado || 0));
export const passos = [ESCOLHA, { nome: 'O trabalho', faz: m => m.falha('Ficou por escolher') }, GUARDAR];
