// Capítulo 3, missão 1: «O quarto». O Sô Adão dá a chave e quem joga roda-a na fechadura; lá dentro estão três meses de pó. Abrem-se as portadas,
// varre-se e apanha-se o lixo, monta-se a cama peça a peça, pendura-se a roupa, toma-se banho, dorme-se até ao fim da tarde e sai-se para o quintal
// conhecer os vizinhos à volta de uma mão de dominó. Nada se salta. O quarto é o mesmo onde depois se mora (js/mod/casas.js).
import { PORTAS, NOME_PORTA, FRENTE } from '../mod/quintal.js';
import { ALTO } from '../interior.js';
import { mao, maoLivre } from '../gente/maos.js';
import { inclina } from '../gente/gestos.js';
import { chave } from '../cap1/m3_pecas.js';
import { V, guiado, vaiPara } from '../cap1/cenas.js';
import { ADA, adao } from '../trilhos/comum.js';
import { em, passeia, todos } from '../missoes/luz_ajuda.js';
import { fmtKz, lerp, smooth } from '../util.js';
import { Apanha, Aperta, Atira, CHAVE_FENDAS, COLCHA, COLCHAO, COMP, Duas, Estende, LARG, LENCOL_CAMA, PA, Pendura, RIPAS_CHAO, Roda, Rola, Tampa, Varre, aoAlto, comPa, ALMOFADA } from './quarto_pecas.js';
import { ALM, CAMA, MALA_FIM, MONTE, PARAF, SUJO, VARAO, ganchos } from './quarto_sala.js';
import { agarra, casas, cena, conta, emObras, faz, noQuarto, poeira, pousa, qual, som } from './m1_comum.js';
import { osVizinhos } from './m1_vizinhos.js';
const { sin, cos, atan2, hypot, PI, min, max, abs } = Math, TU = 'Tu', OESTE = -PI / 2, LESTE = PI / 2, NORTE = PI, CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), A = V(), B = V(), F = V(), L1 = V();
// ---------- 1. A chave ----------
// Da mão de um para a mão do outro: quem dá estende-a virada para baixo, quem recebe põe a palma por baixo
async function passaMao(m, e, o, { seg = 2.3 } = {}) {
  const { p } = m, a = atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z), M = V((p.pos.x + e.pos.x) / 2, p.pos.y + 1.1, (p.pos.z + e.pos.z) / 2), P = V(), D = V(), C = V(), X = V(); let t = 0; e.face = false; e.yaw = a + PI; const onde = (b, y, l, f, h, v) => v.set(b.root.position.x, b.root.position.y + h, b.root.position.z).addScaledVector(F.set(sin(y), 0, cos(y)), f).addScaledVector(L1.set(cos(y), 0, -sin(y)), l);
  await guiado(m, async G => {
    G.cola(p.pos.x, p.pos.z, a, 0); G.yaw = a; const u = () => smooth(0.15, 0.8, t) * (1 - smooth(seg - 0.75, seg - 0.15, t)), passa = () => smooth(1.05, 1.3, t);
    e.aposPose = b => { const w = u(), y = e.yaw; onde(b, y, -0.16, 0.2, 1.02, C); X.copy(M).addScaledVector(CIMA, 0.045).addScaledVector(F.set(sin(y), 0, cos(y)), -0.05); C.lerp(X, w); inclina(b, 0.06 * w); mao(b, 'D', C, max(0.25, w) * (1 - smooth(seg - 0.3, seg, t)), P.copy(BAIXO).addScaledVector(F, 0.3), D.copy(F).addScaledVector(BAIXO, 0.35), lerp(0.12, 0.6, passa()), true); if (passa() < 0.5) { o.visible = true; o.position.copy(C).addScaledVector(CIMA, -0.05).addScaledVector(F, 0.05); o.rotation.set(PI / 2, y, 0, 'YXZ'); } };
    G.apos = (b, dt) => { t += dt; const w = u(); onde(b, a, -0.16, 0.2, 1.0, B); X.copy(M).addScaledVector(CIMA, -0.035).addScaledVector(F.set(sin(a), 0, cos(a)), -0.05); B.lerp(X, w); inclina(b, 0.05 * w); b.bones[4].rotateX(0.22 * w); mao(b, 'D', B, w, P.copy(CIMA).addScaledVector(F, 0.1), D.copy(F), lerp(0.85, 0.15, passa()), true); if (passa() >= 0.5) { o.position.copy(B).addScaledVector(CIMA, 0.03).addScaledVector(F, 0.05); o.rotation.set(PI / 2, a + PI, 0, 'YXZ'); if (!o.passou) { o.passou = 1; som(m, 'o_fecho', 0.4); } } };
    await m.espera(() => t >= seg);
  }); e.aposPose = null; if (e._b) maoLivre(e._b, 'D'); e.face = true;
}
async function aChave(m) {
  const K = cena(m), { q, L } = K, { g, p } = m, e = adao(m, q), C = casas(m), i = qual(m), px = PORTAS[i], no = (x, z) => { const a = q.em(x, z); return { x: a.x, y: q.y, z: a.z }; }, par = (x, z) => { const a = q.em(x, z); return [a.x, a.z]; }, tinha = m.d.tinha ??= C.tem('banda'), nome = NOME_PORTA[i]; emObras(m);
  m.junto(passeia(m, e, [par(1.7, 0.1), par(px - 0.8, 0.1)], 1.2, q.yaw + 0.9).then(() => { e.face = true; })); m.junto(m.fala(ADA, tinha ? 'Anda ver. Arranjei o telhado.' : 'Anda. É a do canto.'));
  await m.vai(no(px, 0.95), { txt: `Vai com o Sô Adão até à ${nome.slice(2)}`, r: 1.3, alt: 1.8 }); await m.usa(e, 'Falar com o Sô Adão', 0, { r: 2.9, alt: 1.6 }); m.obj('');
  L.ve([px + 1.55, 1.5, 2.15], [px - 0.3, 1.22, 0.2], 41, { ate: [px + 1.35, 1.48, 2.0], seg: 9 }); const cheia = C.c.banda.renda, baixa = Math.round(cheia * 0.75 / 50) * 50;
  const r = tinha ? await m.escolha('trato', e, ADA, ['O teu quarto metia água. Arranjei-o de ponta a ponta.', 'Os móveis estão desmontados. A renda é a mesma.'], [{ t: 'Então é montar tudo outra vez.', v: 'kumbu' }, { t: 'E o pó, Sô Adão, também é meu?', v: 'vassoura' }])
    : await m.escolha('trato', e, ADA, ['A primeira quinzena está paga.', 'A Mamã Joaquina tratou disso.'], [{ t: `E depois? São ${fmtKz(cheia)} por semana?`, v: 'kumbu' }, { t: 'E se eu varrer o quintal?', v: 'vassoura' }]);
  await m.falas(tinha ? [[ADA, r === 'kumbu' ? 'Quem monta uma vez, monta duas.' : 'O pó é de quem lá mora.']] : r === 'kumbu' ? [[ADA, 'Contas certas, amizade comprida.']] : [[ADA, `Varres ao sábado e pagas ${fmtKz(baixa)}.`], [ADA, 'Mas quero ver o chão a brilhar!']]); m.d.renda = tinha || r === 'kumbu' ? cheia : baixa;
  // A chave
  L.solta(); const k = chave(g); g.scene.add(k); k.visible = false; m.noFim(() => { k.removeFromParent(); k.geometry?.dispose(); }); await m.usa(e, 'Receber a chave', 0, { r: 2.4, alt: 1.6, txt: 'Recebe a chave' }); m.obj('');
  L.ve([px - 1.4, 1.56, 1.95], [px - 0.44, 1.2, 0.28], 41, { livre: true, dura: 0.6 }); await guiado(m, async G => { const a = no(px - 0.1, 0.52); await vaiPara(m, G, a, atan2(e.pos.x - a.x, e.pos.z - a.z), 1.4); }); await passaMao(m, e, k); k.visible = false; L.solta();
  m.junto(m.fala(ADA, 'Duas voltas. E depois empurras.')); const f = em(q.porta(i), 0, 0.66), cf = q.v(px + 0.33, 0.93, FRENTE + 0.055), dentro = V(-sin(q.yaw), 0, -cos(q.yaw)), pe = no(px + 0.12, FRENTE + 0.5); await m.usa({ x: f.x, y: q.y, z: f.z }, 'Rodar a chave', 0, { r: 1.2, txt: `Abre a ${nome.slice(2)}` }); m.obj('');
  L.ve([px + 0.95, 1.24, FRENTE + 0.62], [px + 0.24, 0.98, FRENTE + 0.1], 38, { livre: true, dura: 0.7 }); k.visible = true; await faz(m, pe, q.yaw + PI, () => new Roda(k, cf, dentro, { cada: n => { som(m, n < 3 ? 'o_fecho' : 'o_metal', 0.5); if (n === 2) L.ve([px - 1.25, 1.5, 1.15], [px + 0.1, 1.12, FRENTE], 40, { dura: 0.01 }); if (n === 3) g.audio.porta?.('madeiraAbre', cf.x, cf.y, cf.z); } }));
  // Lá dentro: às escuras, a porta abre-se e a luz entra primeiro
  await m.corta(null, async () => { k.visible = false; L.solta(); const Q = await noQuarto(m, 1, { x: 1.5, z: 2.3, yaw: NORTE }); Q.porta = 0; p.b.root.visible = false; Q.L.ve([-1.95, 1.3, -1.75], [1.35, 1.1, 3.0], 47, { ate: [-1.7, 1.34, -1.45], seg: 6, livre: true }); });
  const Q = m.Q, dq = Q.q; p.preso = true; await m.dorme(0.5); g.audio.porta?.('madeiraAbre', p.pos.x, p.pos.y, p.pos.z + 1); await conta(m, 2.1, u => { Q.porta = smooth(0, 1, u); p.b.root.visible = false; }); p.b.root.visible = true; p.preso = false;
  Q.L.ve([-0.75, 1.5, -1.05], [1.4, 1.12, 2.1], 44, { ate: [-0.5, 1.5, -0.75], olhaAte: [1.3, 1.16, 1.5], seg: 3.5, livre: true, dura: 0.01 }); await guiado(m, async G => { const a = dq.em(1.5, 2.5); G.cola(a.x, a.z, NORTE, 0); await m.dorme(0.25); await vaiPara(m, G, dq.em(1.25, 1.2), NORTE - 0.3, 1.05); }); await m.falas([[TU, 'Três meses? Parecem três anos.']]); Q.L.solta();
}

// ---------- 2. Três meses de pó ----------
async function oPo(m) {
  const Q = m.Q, { q, L } = Q, { g, p } = m, pt = (x, z) => q.em(x, z), o = Q.o.vassoura, chao = ALTO + 0.004;
  // As portadas: as duas mãos puxam as folhas e o sol entra
  await m.usa(pt(-2.42, -2.25), 'Abrir as portadas', 0, { r: 1.3, txt: 'Abre a janela, que aqui não se vê nada' }); m.obj(''); L.ve([-0.75, 1.62, -0.55], [-2.3, 1.42, -2.75], 46, { ate: [-0.45, 1.66, -0.25], olhaAte: [-2.2, 1.2, -2.4], seg: 6 });
  let t = 0, abriu = 0; const P = V(), D = V(); await faz(m, pt(-2.42, -2.36), NORTE, () => ({ get feito() { return t > 3.6; }, passo(b, dt) { t += dt; const u = smooth(0.75, 2.5, t), w = smooth(0.15, 0.65, t) * (1 - smooth(1.55, 2.0, t)); Q.portadas(u); if (u > 0.03 && !abriu) { abriu = 1; g.audio.porta?.('madeiraAbre', p.pos.x, p.pos.y + 1, p.pos.z); Q.escuro = 0; Q.raio = 1; } for (const s of [1, -1]) { Q.puxador(s, A); mao(b, s > 0 ? 'D' : 'E', A, w, P.set(0, 0, -1), D.copy(CIMA), 0.25, true); } b.bones[4].rotateX(-0.12 * smooth(1.2, 2, t)); } }));
  poeira(m, pt(-2.1, -1.9).x, ALTO + 0.9, pt(-2.1, -1.9).z, 8, 0.12); await m.falas([[TU, 'Agora sim. Muito bom dia, quarto.']]); L.solta();
  // A vassoura
  await m.usa(pt(2.75, -0.55), 'Pegar na vassoura', 0, { r: 1.3, txt: 'Pega na vassoura' }); m.obj(''); m.n.m.armas?.escolhe?.('maos', 1); let k = 0; await faz(m, pt(2.55, -0.55), LESTE, () => ({ get feito() { return k >= 1; }, passo(b, dt) { k = min(1, k + dt / 0.75); aoAlto(o, b, ALTO, smooth(0, 1, k)); } })); const leva = () => { p.aposPose = b => aoAlto(o, b, ALTO); }; leva();
  m.junto(m.dorme(4).then(() => m.fala(ADA, 'Isso é varrer ou é levantar voo?')));
  const varre = async i => {
    const [x, z] = SUJO[i], dx = MONTE[0] - x, dz = MONTE[1] - z, d = hypot(dx, dz), ux = dx / d, uz = dz / d, lim = (v, a) => min(a, max(-a, v)); const lado = s => [lim(x + ux * 1.8 + s * uz * 1.2, 2.75), lim(z + uz * 1.8 - s * ux * 1.2, 2.6)], [c0, c1] = lado(1)[0] > 1.15 && lado(1)[1] > -0.5 ? lado(-1) : lado(1); L.ve([c0, 1.68, c1], [x - ux * 0.15, 0.84, z - uz * 0.15], 53, { dura: 0.6 });
    await faz(m, pt(lim(x - ux * 0.6, 2.8), lim(z - uz * 0.6, 2.55)), atan2(ux, uz), () => new Varre(o, ALTO, { seg: 3.3, cada: (_, B) => { som(m, 'cerdas', 0.09); poeira(m, B.x, ALTO, B.z, 2, 0.35); } }), { cada: (_, _dt, v) => { Q.po.poe(i, v.k || 0); } }); Q.po.poe(i, 1); leva(); L.solta();
  };
  const teia = async () => { L.ve([-0.9, 1.35, -0.65], [-2.75, 1.95, -2.55], 46, { dura: 0.6 }); const o2 = Q.o.teia; await faz(m, pt(-2.62, -2.42), atan2(-0.55, -0.55), () => new Varre(o, ALTO, { seg: 2.6, alto: 2.35, cada: () => { som(m, 'cerdas', 0.06); o2.scale.multiplyScalar(0.55); o2.position.y -= 0.05; poeira(m, o2.position.x + 0.2, ALTO + 2.3, o2.position.z + 0.2, 2, 0.1); } })); Q.tira('teia'); leva(); L.solta(); };
  await todos(m, [...SUJO.map(([x, z], i) => ({ a: pt(x, z), t: 'Varrer aqui', r: 1.35, f: () => varre(i) })), { a: pt(-2.55, -2.35), t: 'Tirar a teia de aranha', r: 1.1, f: teia }], n => (n < 4 ? `Limpa o quarto: faltam ${5 - n} sítios` : 'Limpa o quarto: falta um sítio'));
  // O monte vai para a pá e a pá para o saco
  const pa = Q.poe('pa', PA, 1.95, 0, -0.5, 0.4), mt = pt(...MONTE); await m.usa(mt, 'Apanhar o lixo', 0, { r: 1.5, txt: 'Apanha o lixo com a pá' }); m.obj('');
  await guiado(m, async G2 => { await vaiPara(m, G2, pt(1.75, 0.05), atan2(1.95 - 1.75, -0.5 - 0.05), 1.7); let u = 0; const p0 = pa.position.clone(), C = V(); G2.apos = (b, dt) => { u += dt; const w = smooth(0.1, 0.5, u) * (1 - smooth(0.95, 1.3, u)); inclina(b, 1.05 * w); aoAlto(o, b, ALTO); C.set(b.root.position.x, ALTO + 0.86, b.root.position.z).addScaledVector(F.set(sin(p.yaw), 0, cos(p.yaw)), 0.32).addScaledVector(L1.set(cos(p.yaw), 0, -sin(p.yaw)), 0.17); pa.position.lerpVectors(p0, C, smooth(0.5, 1.25, u)); mao(b, 'E', A.copy(pa.position).addScaledVector(CIMA, 0.08), smooth(0.05, 0.45, u), BAIXO, F, 0.15, true); }; await m.espera(() => u > 1.3); G2.apos = b => comPa(pa, o, b, ALTO); await vaiPara(m, G2, pt(MONTE[0], MONTE[1] - 0.5), 0, 1.5); });
  L.ve([-0.95, 1.5, 2.35], [MONTE[0], 0.58, MONTE[1] - 0.25], 48, { dura: 0.6 }); await faz(m, pt(MONTE[0], MONTE[1] - 0.5), 0, () => new Apanha(o, pa, V(mt.x, chao, mt.z), ALTO, { cada: u => { som(m, 'cerdas', 0.1); Q.po.apanha(u); } })); Q.po.apanha(1); L.ve([0.3, 1.58, -0.75], [2.25, 0.92, -0.35], 50, { dura: 0.8 });
  await guiado(m, async G2 => { let u = -1, v = 0; G2.apos = (b, dt) => { if (u >= 0) u += dt; comPa(pa, o, b, ALTO, u < 0 ? 0 : smooth(0.1, 0.6, u) * (1 - smooth(1.3, 1.7, u))); }; await vaiPara(m, G2, pt(2.2, -0.02), NORTE, 1.5); u = 0; await m.espera(() => { if (u > 0.5 && !v) { v = 1; som(m, 'pano', 0.14); poeira(m, pt(2.2, -0.5).x, ALTO + 0.45, pt(2.2, -0.5).z, 5, 0.15); } return u > 1.75; });
    /* arruma a pá no chão e encosta a vassoura */ await vaiPara(m, G2, pt(2.5, -0.1), LESTE, 1.4); let w = 0; const v0 = V(), vq = o.quaternion.clone(), a = q.v(3.03, 0, -0.1), q1 = o.quaternion.clone().setFromEuler(new o.rotation.constructor(-0.12, -PI / 2, 0, 'YXZ')), p0 = pa.position.clone(), pf = q.v(2.85, 0, 0.16), pq = pa.quaternion.clone(), pq1 = pq.clone().setFromAxisAngle(CIMA, 0.5); v0.copy(o.position); vq.copy(o.quaternion); G2.apos = (b, dt) => { w += dt; const c = smooth(0.1, 0.8, w), d = smooth(0.7, 1.5, w), s = 1 - smooth(1.5, 1.8, w); o.position.lerpVectors(v0, a, c); o.quaternion.slerpQuaternions(vq, q1, c); A.set(0, 0.98, 0).applyQuaternion(o.quaternion).add(o.position); mao(b, 'D', A, 1 - smooth(0.85, 1.15, w), L1.set(cos(p.yaw), 0, -sin(p.yaw)), F.set(sin(p.yaw), 0, cos(p.yaw)), 0.15, true); inclina(b, 1.05 * smooth(0.6, 1.3, w) * (1 - smooth(1.45, 2, w))); pa.position.lerpVectors(p0, pf, d); pa.quaternion.slerpQuaternions(pq, pq1, d); mao(b, 'E', A.copy(pa.position).addScaledVector(CIMA, 0.08), s, BAIXO, F, 0.15, true); }; await m.espera(() => w > 2.05); }); p.aposPose = null; L.solta();
  // A porta fecha-se, que a rua também tem pó
  await m.usa(pt(1.5, 2.3), 'Fechar a porta', 0, { r: 1.2, txt: 'Fecha a porta' }); m.obj(''); L.ve([-0.6, 1.5, 0.3], [1.5, 1.1, 2.9], 46, { dura: 0.6 }); let z = 0; await faz(m, pt(1.35, 1.95), 0.55, () => ({ get feito() { return z > 1.9; }, passo(b, dt) { z += dt; const u = smooth(0.4, 1.35, z); Q.porta = 1 - u; const a = Q.porta0; a.updateWorldMatrix(true, false); a.localToWorld(A.set(1.06, 1.1, -0.04)); const d = hypot(A.x - p.pos.x, A.z - p.pos.z); mao(b, 'E', A, smooth(0.05, 0.4, z) * (1 - smooth(1.4, 1.75, z)) * (1 - smooth(0.72, 0.95, d)), P.set(0, 0, 1), D.copy(CIMA), 0.8, true); } })); Q.porta = 0; g.audio.porta?.('madeira', p.pos.x, p.pos.y, p.pos.z + 1); L.solta();
}

// ---------- 3. A cama ----------
async function aCama(m) {
  const Q = m.Q, { q, L, S } = Q, { g, p } = m, pt = (x, z) => q.em(x, z), no = (x, y, z) => q.v(x, y, z), { x, z, cab, pes, oeste, leste } = CAMA, W = V(-1, 0, 0), de = (a, b, f = 46, o) => L.ve(a, b, f, { dura: 0.6, ...o }), O = Q.o;
  await m.falas([[TU, 'Cabeceira, pés, travessas. Isto é como um puzzle.']]);
  // As quatro peças da armação
  await agarra(m, O.cabeceira, pt(-2.5, 1.72), 'Pegar na cabeceira', 'Monta a cama: começa pela cabeceira', OESTE); Q.mole('cabeceira'); await pousa(m, no(x, 0, cab), pt(x, -2.1), 'Encostar à parede', 'Leva a cabeceira para debaixo da janela'); som(m, 'chao', 0.25); Q.solido('cabeceira', x, 0.48, cab, 0.77, 0.48, 0.05);
  await agarra(m, O.pes, pt(-2.45, 1.72), 'Pegar nos pés da cama', 'Agora os pés da cama', OESTE); await pousa(m, no(x, 0, pes), pt(x, -0.25), 'Pôr aqui', 'Põe-nos virados para a cabeceira'); som(m, 'chao', 0.2);
  const fenda = m.coisa(CHAVE_FENDAS, 0, -50, 0), aperta = async (l, j) => { const c = PARAF[l][j], o = Q.parafusa(l, j), P0 = o.position.clone(); o.position.x += 0.022; const z0 = c[2] + (j ? -0.1 : 0.12); await faz(m, pt(c[0] + 0.6, z0), OESTE, () => new Aperta(fenda, P0.clone().setX(P0.x + 0.006), W, { seg: 2.1, cada: u => { som(m, 'o_tique', 0.3); o.position.x = P0.x + 0.022 * (1 - min(1, u * 1.3)); o.rotateZ(1); } })); o.position.copy(P0); };
  await agarra(m, O.t1, pt(-2.15, 1.66), 'Pegar numa travessa', 'As travessas prendem uma à outra', OESTE); await pousa(m, no(oeste, 0.1, z), pt(-2.5, z), 'Encaixar a travessa', 'Encaixa a travessa do lado da parede', { rumo: OESTE }); som(m, 'chave', 0.25);
  await m.usa(pt(-2.5, z), 'Apertar os parafusos', 0, { r: 1.2, txt: 'Aperta os parafusos' }); m.obj(''); de([-1.2, 1.3, -0.6], [-2.75, 0.56, -2.25], 50); await aperta(0, 0); de([-1.15, 1.3, -2.45], [-2.75, 0.56, -1.2], 50); await aperta(0, 1); L.solta();
  await guiado(m, G => vaiPara(m, G, pt(-1.05, z), OESTE, 1.3)); await agarra(m, O.t2, pt(-2.05, 1.66), 'Pegar na outra travessa', 'Falta a travessa de fora', OESTE); await pousa(m, no(leste, 0.1, z), pt(-1.1, z), 'Encaixar a travessa', 'Encaixa-a deste lado', { rumo: OESTE }); som(m, 'chave', 0.25);
  await m.usa(pt(-1.05, z), 'Apertar os parafusos', 0, { r: 1.2, txt: 'Aperta os parafusos' }); m.obj(''); de([0.35, 1.3, -1.0], [-1.4, 0.58, -2.3], 50); await aperta(1, 0); de([0.3, 1.3, -2.2], [-1.4, 0.58, -1.2], 50); await aperta(1, 1); L.solta();
  // As ripas e o colchão desenrolam-se dos pés para a cabeça
  const rola = async (o, pano, y, raio, comp, op) => { const a = no(x, y, pes - 0.03), R = new Rola(o, pano, a, NORTE, { comp, raio, ...op }); return faz(m, pt(x, pes + 0.4), NORTE, () => R); };
  await agarra(m, O.ripas, pt(-1.75, 1.66), 'Pegar nas ripas', 'Agora as ripas, que seguram o colchão', OESTE); Q.mole('ripas'); await pousa(m, no(x, 0.247, pes - 0.108), pt(x, -0.25), 'Pôr as ripas', 'Põe as ripas aos pés da cama'); await m.usa(pt(x, -0.3), 'Desenrolar', 0, { r: 1.2, txt: 'Desenrola as ripas até à cabeceira' }); m.obj(''); de([-0.35, 1.5, -0.55], [-2.3, 0.3, -1.7], 48); await rola(O.ripas, Q.poe('ripasC', RIPAS_CHAO, 0, 0, 0), 0.247, 0.13, 1.94, { som: () => som(m, 'chave', 0.08) }); Q.tira('ripas'); L.solta();
  await agarra(m, O.colchao, pt(-1.25, 1.66), 'Pegar no colchão', 'O colchão ainda vem enrolado', OESTE); Q.mole('colchao'); await pousa(m, no(x, 0.27, pes - 0.125), pt(x, -0.2), 'Pôr o colchão', 'Põe o colchão em cima das ripas'); await m.usa(pt(x, -0.3), 'Soltar as fitas', 0, { r: 1.2, txt: 'Solta as fitas e afasta-te' }); m.obj(''); de([-0.25, 1.5, -0.3], [-2.3, 0.42, -1.7], 48); await rola(O.colchao, Q.poe('colchaoC', COLCHAO, 0, 0, 0), 0.27, 0.2, COMP, { esp: 0.35, seg: 3.3, aoAbrir: () => { som(m, 'pano', 0.3); poeira(m, no(x, 0, z).x, ALTO + 0.4, no(x, 0, z).z, 5, 0.3); } }); Q.tira('colchao'); Q.solida(); L.solta(); await m.falas([[TU, 'Eish! Este vinha com pressa.']]);
  // A roupa da cama
  const cx = pt(-1.02, 2.05), estende = async (k, f, y = 0.27) => { const o = m.peso?.m; L.ve([-0.1, 1.75, -0.35], [-2.35, 0.65, -1.5], 48, { dura: 0.6 }); await faz(m, pt(x, pes + 0.38), NORTE, () => { if (o) { m.largaPeso(); m.tiraCoisa(o); for (const n of ['dLencol', 'dColcha']) if (Q.o[n] === o) delete Q.o[n]; } return new Estende(Q.poe(k, f, x, y, z - COMP / 2), { pes: true, som: () => som(m, 'pano', 0.3) }); }); L.solta(); };
  await agarra(m, O.dLencol, cx, 'Tirar o lençol da caixa', 'A roupa da cama está na caixa', 0); await m.usa(pt(x, -0.3), 'Estender o lençol', 0, { r: 1.2, txt: 'Estende o lençol' }); m.obj(''); await estende('lencol', LENCOL_CAMA);
  await agarra(m, O.alms, pt(0.42, 2.1), 'Pegar nas almofadas', 'Agora as almofadas', 0); await m.usa(pt(-1.3, -2.3), 'Pôr as almofadas', 0, { r: 1.2, txt: 'Põe as almofadas à cabeceira' }); m.obj(''); de([0.1, 1.66, -0.55], [-1.95, 0.82, -2.35], 50); { const par = m.peso?.m; if (par) { const c = par.position.clone(), w = par.rotation.y; m.largaPeso(); Q.tira('alms'); const a = Q.poe('alm0', ALMOFADA, 0, 0, 0), b2 = Q.poe('alm1', ALMOFADA, 0, 0, 0); a.position.copy(c); b2.position.copy(c).setY(c.y + 0.145); a.rotation.y = b2.rotation.y = w; await faz(m, pt(-1.4, -2.42), OESTE, () => new Duas(a, no(...ALM[0]), { seg: 1.7, yaw: 0, larg: 0.25, topo: 0.06, alto: 0.1, dobra: 0.5, aoLargar: () => som(m, 'pano', 0.12) }), { cada: () => b2.position.copy(a.position).setY(a.position.y + 0.145) }); await faz(m, pt(-1.4, -2.42), OESTE, () => new Atira(b2, no(...ALM[1]), { aoCair: () => som(m, 'pano', 0.25) })); } } L.solta();
  await agarra(m, O.dColcha, cx, 'Tirar a colcha da caixa', 'Falta a colcha', 0); await m.usa(pt(x, -0.3), 'Estender a colcha', 0, { r: 1.2, txt: 'Estende a colcha' }); m.obj(''); await estende('colcha', COLCHA(Q.pl.T.colcha));
  // A mesinha com o candeeiro
  await agarra(m, O.mesinha, pt(-0.28, 2.15), 'Pegar na mesinha', 'E a mesinha de cabeceira', 0); Q.mole('mesinha'); await pousa(m, no(-1.34, 0, -2.6), pt(-1.25, -1.95), 'Pôr ao lado da cama', 'Põe a mesinha ao lado da cama'); Q.solido('mesinha', -1.34, 0.24, -2.6, 0.23, 0.24, 0.2); await m.usa(pt(-1.25, -2.0), 'Acender o candeeiro', 0, { r: 1.2, txt: 'Experimenta o candeeiro' }); m.obj(''); let t = 0, ac = 0; const lamp = no(-1.34, 0.6, -2.6); await faz(m, pt(-1.28, -2.02), NORTE, () => ({ get feito() { return t > 1.25; }, passo(b, dt) { t += dt; const w = smooth(0, 0.45, t) * (1 - smooth(0.8, 1.2, t)); inclina(b, 0.34 * w); mao(b, 'D', A.copy(lamp).setZ(lamp.z + 0.08), w, B.set(0, 0, -1), F.set(0, 0.3, -1), 0.3, true); if (t > 0.6 && !ac) { ac = 1; som(m, 'o_tique', 0.6); Q.acende(true); } } }));
  // E experimenta-se
  await m.usa(pt(-1.3, -1.45), 'Experimentar a cama', 0, { r: 1.2, txt: 'Senta-te na tua cama' }); m.obj(''); L.ve([0.5, 1.25, -0.55], [-1.75, 0.85, -1.6], 42, { ate: [0.25, 1.22, -0.75], seg: 6 }); const a = no(-1.84, 0, -1.45), pp = pt(-1.28, -1.45); let s = -1; await S.senta({ x: a.x, z: a.z, y: ALTO, h: 0.52, yaw: LESTE, px: pp.x, pz: pp.z }, (b, dt) => { if (s < 0) return; s += dt; b.root.position.y += abs(sin(s * 5.2)) * 0.05 * max(0, 1 - s / 1.5); }); s = 0; som(m, 'pano', 0.2); await m.falas([[TU, 'Não range. Montagem de mestre!']]); await S.levanta(); L.solta(); await m.falas([[ADA, 'Já vi camas piores feitas por carpinteiros!']]);
}

// ---------- 4. A roupa ----------
const NOMES = [['a camisa', 'Camisa de domingo.'], ['o pano', ''], ['as calças', 'Calças de trabalho.']];
async function aRoupa(m) {
  const Q = m.Q, { q, L } = Q, { p } = m, pt = (x, z) => q.em(x, z), no = (x, y, z) => q.v(x, y, z), mx = -1.98, mz = -1.2, fica = pt(-1.25, mz), a1 = -1.95;
  await agarra(m, Q.o.mala, pt(0.42, 2.1), 'Pegar na mala', 'A Mamã Joaquina mandou-te uma mala', 0); await pousa(m, no(mx, CAMA.topo, mz), fica, 'Pôr a mala na cama', 'Abre-a em cima da cama', { yaw: LESTE, rumo: OESTE }); som(m, 'pano', 0.15); await m.usa(fica, 'Abrir a mala', 0, { r: 1.2, txt: 'Abre a mala' }); m.obj(''); L.ve([-2.75, 1.66, 0.55], [-1.72, 1.0, -1.3], 44, { dura: 0.6 }); await faz(m, pt(-1.47, mz), OESTE, () => new Tampa(Q.tampa, 0, a1, { som: () => som(m, 'o_fecho', 0.4) })); await m.falas([[TU, 'Tudo dobrado. Ela não sabe fazer de outra maneira.']]); L.solta();
  for (const [i, [n, f]] of NOMES.entries()) {
    const d = Q.dobras[i]; await agarra(m, d, fica, `Tirar ${n}`, `Arruma a roupa: ${n}`, OESTE);
    if (i === 1) { const y = p.yaw; F.set(sin(y), 0, cos(y)); L1.set(cos(y), 0, -sin(y)); const c = V(p.pos.x, ALTO + 1.55, p.pos.z).addScaledVector(F, 1.05).addScaledVector(L1, -0.95), o = V(p.pos.x, ALTO + 1.3, p.pos.z).addScaledVector(F, 0.16); p.preso = true; L.ve(v => v.copy(c), v => v.copy(o), 42, { livre: true, dura: 0.7 }); await m.falas([[TU, 'O pano bom dela… o dos casamentos.'], [TU, 'Esta mamã.']]); p.preso = false; L.solta(); } else m.junto(m.fala(TU, f));
    const gx = ganchos[i], alvo = no(gx, VARAO.y, VARAO.z); await m.usa(pt(gx, -2.05), `Pendurar ${n}`, 0, { r: 1.15, txt: `Pendura ${n} no varão` }); m.obj(''); L.ve([gx + 1.55, 1.55, -0.85], [gx, 1.32, -2.5], 42, { dura: 0.6 }); await faz(m, pt(gx + 0.06, -2.13), NORTE, () => { m.largaPeso(); d.visible = false; const o = Q.pendura(i); return new Pendura(o, alvo, o.rotation.y, { som: () => som(m, 'o_metal', 0.25) }); }); L.solta();
  }
  await m.usa(fica, 'Fechar a mala', 0, { r: 1.2, txt: 'Fecha a mala e arruma-a' }); m.obj(''); await faz(m, pt(-1.47, mz), OESTE, () => new Tampa(Q.tampa, a1, 0, { som: () => som(m, 'o_fecho', 0.3) })); await agarra(m, Q.o.mala, fica, 'Pegar na mala', 'Arruma a mala ao lado do varão', OESTE); await pousa(m, no(MALA_FIM[0], 0, MALA_FIM[1]), pt(MALA_FIM[0], -1.9), 'Arrumar a mala', 'Arruma a mala ao lado do varão'); som(m, 'chao', 0.15);
}

// ---------- 5. O banho ----------
async function oBanho(m) {
  const Q = m.Q, { q, L } = Q, { g } = m, C = casas(m), c = C.c.banda, pt = (x, z) => q.em(x, z), S = Q.S; await m.falas([[TU, 'Pó até nas orelhas. Banho, já!']]); (c.desp ||= {}).sabao = max(1, c.desp.sabao || 0);
  for (;;) { const b0 = g.stats.banhos || 0; await m.usa(pt(2, 1.3), 'Tomar banho', 0, { r: 1.5, txt: 'Toma banho atrás da cortina' }); m.obj(''); L.solta(); C.o.banda.agua = 2; await C.banho('banda'); m.vivo(); if ((g.stats.banhos || 0) > b0) break; await m.dorme(0.5); }
  await m.falas([[TU, 'Água fria, cabeça fresca. Obra feita.']]); if (g.sky.hour > 16.6 || g.sky.hour < 6) return;
  // A primeira sesta na cama nova: as horas passam no céu e a mancha de sol vai-se embora do chão
  for (;;) { await m.usa(pt(-1.3, -1.45), 'Deitar um bocado', 0, { r: 1.4, txt: 'Descansa um bocado na cama nova' }); m.obj(''); const s = S.S.sala(true), l = s && S.S.leito(s); if (!l || typeof l === 'string') { await m.dorme(0.4); continue; } s.L = l; S.S.senta(s, 2); let t = 0; await m.espera(dt => (t += dt || 0) > 14 || S.S.u >= 1 || !S.S.q); if (S.S.q) break; }
  L.ve([0.6, 1.75, 0.2], [-2.3, 0.6, -1.9], 46, { ate: [0.1, 1.6, -0.2], seg: 9 }); await S.dorme(17.2, 9, { galo: false }); m.junto(m.fala('Voz do quintal', 'Vizinhança! O dominó está na mesa!')); m.chamou = 1; await m.dorme(0.8); await S.levanta(); L.solta();
}
const noChao = (i, x, z, yaw = NORTE) => m => noQuarto(m, i, { x, z, yaw });
export const passos = [
  { nome: 'A chave', faz: aChave },
  { nome: 'Três meses de pó', prepara: noChao(1, 1.3, 1.3), faz: oPo },
  { nome: 'A cama', prepara: noChao(2, 0.6, 0.6), faz: aCama },
  { nome: 'A roupa', prepara: noChao(3, 0.3, 0.9), faz: aRoupa },
  { nome: 'O banho', prepara: noChao(4, 0.4, 0.2), faz: oBanho },
  { nome: 'Os vizinhos', prepara: noChao(5, 0.3, 0.4, 0), faz: osVizinhos },
];
