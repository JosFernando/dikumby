// «A casa e o casamento», o dia da boda: leva-se o bolo à mesa e escolhe-se a roupa, entra-se pelo portão com o Sô Adão, trocam-se as alianças e assina-se o
// livro; depois a festa no quintal e, com latas a bater, a casa nova, com o pé direito. Casa-se com quem já aceitou o pedido. Toda a gente é adulta.
import { V, guiado, pede, sentaPessoa, sossego, traz, vaiPara } from '../cap1/cenas.js';
import { chave } from '../cap1/m3_pecas.js';
import { Papelinhos } from '../civica/palco.js';
import { gesto } from '../gente/gestos.js';
import { aoAlcance, mao, maoLivre } from '../gente/maos.js';
import { POSE, noCorpo } from '../gente/poses.js';
import { enfeita } from '../missoes/boda_sitio.js';
import { DOMINGAS, cortesDe } from '../missoes/boda_roupa.js';
import { BET, DED, DOM, texto, traje } from '../missoes/casar_gente.js';
import { passeia, todos } from '../missoes/luz_ajuda.js';
import { aPar } from '../noite/sessao.js';
import { trato } from '../portas/gente.js';
import { ADA, adao, gente } from '../trilhos/comum.js';
import { clamp, damp, smooth, wrapAngle } from '../util.js';
import { agarra, casas, cena, faz, passaMao, pousa, som } from './m1_comum.js';
import { NTU, TU, berma, estaciona, viagem } from './m2_comum.js';
import { G, amor, dela, ela, falas, nome } from './m3_gente.js';
import { naMao } from './m2_mercado.js';
import { ceu, elaDesce } from './m3_mesa.js';
import { BOTAO, COPO } from './m3_pecas.js';
import { kota, ntumba } from './m3_quintal.js';
import { ALIANCA, ALMOFADINHA, Anel, Assina, BOLO, CANETA, Corta, FACA, FATIA, LIVRO_C, Toca } from './m4_pecas.js';
import { ALTO, LESTE, NORTE, OESTE, SUL, chega, comQuem, garante, gestoDe, lugar, naCasa, porta, portaRua } from './m4_comum.js';
import { CAB, CAD, TOPO, acha, casaDela, mesaPosta, naMesa, sentoMe } from './m4_alambamento.js';
import { MESA_EM } from './m4_lar.js';
import { chaoDe, entram, ladoV, limpa, rumo } from './m4_mudanca.js';
import { Roda } from './quarto_pecas.js';
import { ALT_BIOMBO, ALT_BOLO, ALT_LIVRO, ALT_VARAO, BOLO_EM, Boda, CAD_CER, CAD_FES, LIVRO, ROUPA, RUMO_CAD, VARAO, VELHA, ramo } from './m4_quintal.js';
const { PI, sin, cos, atan2, abs, min, max, hypot, random } = Math, MAK = 'Kota Makiesse', CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), A = V(), P = V(), D = V(), F = V(), L1 = V(), CORES = ['#f4f0e6', '#c8391f', '#f0c84a', '#d4567e'];
const eixos = b => { const y = b.root.rotation.y; F.set(sin(y), 0, cos(y)); L1.set(cos(y), 0, -sin(y)); };

// ---------- O que as quatro partes partilham ----------
// Pontos do quintal: at tem a altura do chão batido, no mundo; P2 é para quem anda sozinho
const sitio = m => { const q = cena(m).q; return { q, w0: q.yaw, at: (x, z) => ({ ...q.em(x, z), y: q.y }), P2: (x, z) => q.p(x, z), v: (x, y, z) => q.v(x, y, z) }; };
// Sai-se da sala da família e deixa-se a mesa dela em paz, com o ecrã escuro
const despede = m => { const K = cena(m); K.S.S.q && K.S.S.fecha(true); K.sentada = false; K.mao = null; K.sembaPedido?.para?.(); K.sembaPedido = null; K.fechaPedido?.(); K.mp?.tira(); K.mp = null; K.lugar = null; };
// O quintal enfeitado fica de pé até ao fim da missão
function boda(m) { const K = cena(m); if (K.boda?.on) return K.boda; m.n.m.quintal.t = 0; return K.boda = new Boda(m, K.q, { nomes: `${m.n.nome()} & ${nome(m)}`, op: cortesDe(m.n) }); }
const bolo = (m, falta) => { const K = cena(m), a = K.q.v(BOLO_EM[0], ALT_BOLO, BOLO_EM[1] - 0.06); if (K.bolo) m.tiraCoisa(K.bolo); return K.bolo = m.coisa(BOLO(falta), a.x, a.y, a.z, { yaw: K.q.yaw }); };
// Quem casa connosco, vestido para o dia. Sem H fica no quintal; com H, na sala da casa
function noivo(m, H, x, z, yaw) {
  const K = cena(m), t = m.tr || traje.pede(m), g = G(m), a = amor(m); if (K.par && !K.par.gone) m.some(K.par); if (a.e && !a.e.gone) m.g.peds.remove(a.e); a.e = null; a.tn = m.g.time + 1e6; if (!K.semOutra) { K.semOutra = 1; m.noFim(() => { a.tn = m.g.time + 40; }); }
  const o = { nome: g.nome, face: false, set: { variante: t.q.v || 0, escala: g.escala || (g.f === 'f' ? 0.98 : 1.02), intocavel: true, ...(H && { sala: H.s.id }) } }; if (!H) return K.par = gente(m, K.q, t.q.look, x, z, yaw, o); const c = H.q.em(x, z); return K.par = m.pessoa(t.q.look, c.x, c.z, yaw, { ...o, y: ALTO });
}
// Os convidados. Num telemóvel vêm menos
function lista(m) {
  const K = cena(m); if (K.conv) return K.conv; const M = m.n.m.familia, d = casaDela(m)?.F.P || [], eu = M.pais?.casa?.()?.F.P || [], tel = m.g.tel, E = m.mod.esc, um = (p, o) => p && { nome: trato(p), look: p.look, v: p.v || 0, escala: p.escala || 1, ...o }, C = { mae: um(d[0]), tio: um(d[1]), jov: tel ? null : um(d[2]), mina: um(eu[0], { nome: 'Mãe' }), be: { nome: BET, look: 'beto' }, de: { nome: DED, look: 'dede' }, do: { nome: DOM, look: DOMINGAS } };
  /* a Lueji, se não é com ela que se casa, também foi convidada */ if (!tel && m.d.par !== 'lueji' && E.par !== 'amor') C.lu = { nome: 'Lueji', look: 'luejic' }; return K.conv = C;
}
// Anda pelos pontos e acaba mesmo no último, sem saltos: daqui para a frente as mãos têm de se encontrar
async function vem(m, e, L, v, yaw) { await passeia(m, e, L, v); if (e.gone) return; const [x, z] = L[L.length - 1], x0 = e.pos.x, z0 = e.pos.z, y0 = e.yaw, d = yaw === undefined ? 0 : wrapAngle(yaw - y0); let t = 0; await m.espera(dt => { t += dt || 0; const k = smooth(0, 0.45, t); e.pos.x = x0 + (x - x0) * k; e.pos.z = z0 + (z - z0) * k; e.yaw = y0 + d * k; return e.gone || t > 0.46; }); }
// Põe uma pessoa num sítio do quintal: cria-a da primeira vez
function poe(m, k, x, z, yaw) {
  const K = cena(m), G0 = K.G ||= {}, { q, w0 } = sitio(m); let e = G0[k]; if (!e || e.gone) { if (k === 'nt') e = ntumba(m); else if (k === 'ad') e = K.ad = adao(m, q); else { const c = lista(m)[k]; if (!c) return null; e = gente(m, q, c.look, x, z, yaw, { nome: c.nome, set: { variante: c.v || 0, escala: c.escala || 1, intocavel: true } }); } G0[k] = e; }
  const a = q.em(x, z); e.pos.set(a.x, q.y, a.z); e.chao = q.y; e.ia = null; e.sp = 0; e.st = 'idle'; e.wt = 1e9; e.face = false; e.yaw = w0 + yaw; e.senta = 0; e.sentaK = undefined; e.aposPose = null; e.gesto?.(0, 0); return e;
}
const senta = (m, k, [x, z], yaw) => { const { q, w0 } = sitio(m), e = poe(m, k, x + sin(yaw) * 0.25, z + cos(yaw) * 0.25, yaw); return e ? sentaPessoa(m, e, q.em(x, z), w0 + yaw, 0.44, 0.1, POSE.senta) : null; };
const gentes = (m, f) => { const G0 = cena(m).G || {}; for (const k in G0) { const e = G0[k]; if (e && !e.gone) f(e, k); } };
// O carro do dia, à porta do quintal, com fitas e latas. De quem vive do outro lado da baía não há estrada até ao portão
function carro(m) {
  const K = cena(m), d = berma(m); if (d.longe) return null; let v = K.cr && !K.cr.removed && !K.cr.dead ? K.cr : null; if (!v) { const R = acha(m, m.d.casa); v = R.v || casas(m).garagens.tira(R.q, R.i); if (!v) { v = kota(m, d); K.kota = null; } } m.g.traffic.desocupa(d.x, d.z, 9); estaciona(m, v, d); v.keep = true; if (K.fitas !== v) { K.fitas = v; enfeita(m, v); } v.cenario = true; v.lock = 'Ainda há uma festa a meio'; return K.cr = v;
}
// A música da festa, na coluna do quintal
function musica(m, genero, volume = 0.34) { const K = cena(m), c = K.q.v(4.4, 1.2, 2.2); K.mus?.para?.(); K.mus = m.n.m.musica?.coluna?.({ id: 'boda', x: c.x, y: c.y, z: c.z, genero, raio: 30, volume, corte: 5600 }); if (!K.musF) { K.musF = 1; m.noFim(() => K.mus?.para?.()); } }
// Luz nas caras: quando o quintal está de costas para o sol, o chão claro e as paredes devolvem alguma; assim que escurece, são as luzinhas
function acende(m) {
  const K = cena(m); if (K.lume) return; K.lume = 1; const { v, w0 } = sitio(m), g = m.g, a = v(-1.5, 2.3, 1.7), b = v(1.7, 2.3, 1.6), n = V(sin(w0), 0, cos(w0));
  m.junto(m.espera(() => {
    if (m.n.dentro || !K.boda?.on) return false; const h = g.sky.hour, s = g.sky.sun, sombra = 1 - smooth(0.05, 0.4, s.x * n.x + s.z * n.z), q = K.boda.acesa ? 0.45 + 0.9 * smooth(17.4, 18.5, h < 5 ? 19 : h) : 0, d = 1.15 * sombra * smooth(0.02, 0.2, s.y), C = [1.25 * q + 0.95 * d, 0.9 * q + 0.9 * d, 0.55 * q + 0.8 * d]; if (q + d > 0.02) { g.fx.lume(a.x, a.y, a.z, 7.5, C); g.fx.lume(b.x, b.y, b.z, 7.5, C); } return false;
  }));
}
// Quem recomeça a meio volta a ter a roupa e o par certos
const prepara = async m => { await comQuem(m); await garante(m); traje.pede(m); await traje.veste(m); };
const dois = (m, t, j) => (m.d.junto ? j : t);

// ---------- 11. A roupa do dia ----------
// Tira o cabide do varão e fica com ele na mão direita, ao alto
class DoVarao {
  constructor(o) { this.o = o; this.p0 = o.position.clone(); this.w0 = o.rotation.y; this.t = 0; }
  passo(b, dt) { if (this.feito) return; const { o, p0, w0 } = this, t = this.t += dt, r = b.root.position, y = b.root.rotation.y, u = smooth(0.7, 1.4, t); eixos(b); b.bones[4].rotateX(-0.22 * smooth(0, 0.4, t) * (1 - u)); D.set(r.x, r.y + CABIDE.h + 0.022, r.z).addScaledVector(L1, CABIDE.l + 0.025).addScaledVector(F, CABIDE.f + 0.085); o.position.lerpVectors(p0, D, u); o.position.y += sin(PI * u) * 0.05; o.rotation.set(0, w0 + wrapAngle(y - w0) * u, 0); A.copy(o.position).addScaledVector(L1, -0.025).addScaledVector(F, -0.085); A.y -= 0.022; aoAlcance(b, 'D', A); mao(b, 'D', A, smooth(0, 0.5, t), P.copy(L1).addScaledVector(BAIXO, 0.25), D.copy(F).addScaledVector(CIMA, 0.1), 0.15, true); b.fecha?.(t > 0.6 ? 2 : 0); if (t >= 1.5) this.feito = true; }
}
const CABIDE = { l: -0.3, f: 0.24, h: 1.4 };
const OPS = { vestido: ['O vestido branco', 'Branco. Hoje ninguém come molho ao pé de ti.', 'Xé! Até a papaieira se endireitou.'], fato: ['O fato', 'Fato. Ficas com cara de quem assina papéis.', 'Olha só! Assim até o banco te empresta.'], samakaka: ['A samakaka', 'Samakaka! Assim até o portão bate palmas.', 'Isto é que é pano! Anda sozinho.'] };
async function aRoupa(m) {
  const K = cena(m), { g, n, p } = m, L = K.L; await comQuem(m); await garante(m); const { q, w0, at, P2, v } = sitio(m), T = t => texto(m, t), op = cortesDe(n), cab = {}; let ad, nt, bl;
  await m.corta([dois(m, 'Uma semana depois', 'Um sábado de sol'), 'Quintal do Sô Adão, o dia da festa'], () => {
    despede(m); limpa(m); K.G = {}; K.bolo = null; if (K.v && !K.v.removed) K.v.remove(); K.v = null; m.hora(13.4); const a = at(1.95, 2.7); m.poeJogador(a.x, a.z, w0 + NORTE, q.y); g.focus.copy(p.pos); const B = boda(m); B.poe('dia'); acende(m);
    ad = poe(m, 'ad', 3.55, 0.35, SUL + 0.5); ad.face = true; nt = poe(m, 'nt', -2.45, 0.5, OESTE - 0.4); op.forEach((k, i) => { const c = v(VARAO[0] + (i - (op.length - 1) / 2) * 0.52, ALT_VARAO, VARAO[1]); cab[k] = m.coisa(ROUPA(k, op.length > 2), c.x, c.y, c.z, { yaw: w0 }); cab[k].quer = c; }); const c = v(4.6, 0.46, 1.25); bl = m.coisa(BOLO(false), c.x, c.y, c.z, { yaw: w0 }); carro(m);
  });
  L.ve([1.15, 1.5, 1.4], [3.9, 0.95, 0.72], 43, { dura: 0.01, livre: true }); ad.gesto(POSE.aponta, 1.6); await m.falas([[ADA, 'O bolo chegou. Veio de candongueiro, coitado.'], [ADA, 'Leva-o à mesa do fundo. E não corras, que ele já sofreu.']]); L.solta();
  // O bolo, com as duas mãos
  const solta = () => { p.peso = 1; }; m.noFim(solta); await agarra(m, bl, at(3.98, 1.25), 'Pegar no bolo', 'Pega no bolo, em cima do banco', w0 + LESTE); p.peso = 0.72; m.junto(m.fala(NTU, 'Abram alas! Vai aí uma semana de ovos!')); const db = v(BOLO_EM[0], ALT_BOLO, BOLO_EM[1] - 0.06); await pousa(m, db, at(-3.0, 1.66), 'Pousar o bolo', 'Leva o bolo à mesa da toalha branca', { yaw: w0, rumo: w0 + SUL, r: 1 }); solta(); K.bolo = bl; som(m, 'o_toque', 0.3, bl);
  // A roupa, à frente do varão
  await m.usa(nt, 'Falar com a Mana Ntumba', 0, { r: 2.1, alt: 1.6, txt: 'Vai ter com a Mana Ntumba, ao varão' }); m.obj(''); nt.face = false; nt.yaw = w0 + OESTE + 0.3; L.ve([-3.0, 1.6, 1.95], [-3.2, 1.06, -0.1], 50, { livre: true }); await guiado(m, G0 => vaiPara(m, G0, at(-3.9, 0.72), w0 + LESTE + 0.35, 1.5)); nt.gesto(POSE.mostra, 2.4);
  await m.falas([[NTU, 'Vais casar com essa roupa de ontem?']]); const k = await m.escolha('traje', nt, NTU, ['Está tudo lavado e passado. O que é que vestes?'], op.map(x => ({ t: OPS[x][0], v: x }))) || op[0]; m.mod.esc.traje = k; m.tr = null; traje.pede(m); await m.falas([[NTU, OPS[k][1]]]);
  const o = cab[k], oc = q.local(o.position.x, o.position.z); await pede(m, 'cabide', 'Tirar do varão'); await faz(m, at(oc[0] + 0.3, 0.3), w0 + NORTE, () => new DoVarao(o), { vel: 1.4 }); som(m, 'o_metal', 0.25, o); const larga = naMao(m, p, o, { k: CABIDE, gira: p.yaw }); L.solta();
  // Atrás do biombo: só se vê a cabeça, e depois nem isso
  await m.usa(at(-2.12, 0.06), 'Vestir', 0, { r: 0.7, txt: 'Vai vestir-te atrás do biombo' }); m.obj(''); L.ve([0, 1.5, 3.05], [-1.2, 1.1, 0.0], 40, { livre: true }); let velha;
  await guiado(m, async G0 => {
    await vaiPara(m, G0, at(-2.2, -0.16), w0 + LESTE + 0.5, 1.3); await vaiPara(m, G0, at(-1.17, -0.42), w0 + SUL, 1.3); larga(); maoLivre(p.b, 'D'); m.tiraCoisa(o); let u = 0, alvo = 0, t = 0; /* quase sempre só se vê a cabeça, e um braço perdido; baixa-se no instante da troca */ let br = 0, a1 = 0; G0.apos = (b, dt) => { t += dt; u = damp(u, alvo, 9, dt); br = damp(br, a1, 5, dt); b.bones[1].rotateZ(sin(t * 4.2) * 0.1 * (1 - u)); b.bones[4].rotateX(0.2 * (1 - u)); if (br > 0.01) { A.copy(v(-0.92 + sin(t * 5) * 0.07, 1.84 + cos(t * 6.3) * 0.05, -0.3)); mao(b, 'E', A, br, P.set(0, 0, 1), CIMA, 0.5); } if (u > 0.01) noCorpo(b, POSE.mexe, u, t, 0.3); }; await m.dorme(0.5); som(m, 'pano', 0.3); { const a = v(-0.69, ALT_BIOMBO + 0.006, 0.17); velha = m.coisa(VELHA, a.x, a.y, a.z, { yaw: w0 - 0.27 }); }
    await m.falas([[NTU, 'Já está?']]); a1 = 1; await m.falas([[TU, 'Falta um braço.'], [NTU, 'Teu ou da roupa?']]); a1 = 0; alvo = 1; som(m, 'pano', 0.3); await m.dorme(0.6); await traje.veste(m); alvo = 0; await m.dorme(0.7); maoLivre(p.b, 'E');
  }); L.solta();
  // A volta, à luz, e o botão que faltava
  let la = false; m.junto(passeia(m, nt, [P2(-2.95, 1.5), P2(-2.25, 2.35), P2(-1.6, 2.85), P2(0.1, 2.35)], 1.7, w0 + NORTE).then(() => { la = true; })); m.junto(m.fala(NTU, 'Anda cá para a luz, que eu quero ver isso.')); await m.vai(at(0, 1.25).x, at(0, 1.25).z, { txt: 'Mostra a roupa à Mana Ntumba', r: 0.8, pe: true, y: q.y, alt: 1.6 }); m.obj('');
  L.ve([1.5, 1.52, 3.0], [-0.02, 0.98, 1.3], 42, { livre: true }); await guiado(m, async G0 => {
    await vaiPara(m, G0, at(-0.02, 1.2), w0 + SUL, 1.4); await m.espera(() => la); nt.yaw = w0 + NORTE; await pede(m, 'volta', 'Dar uma volta'); const a = at(-0.02, 1.2); let t = 0; await m.espera(dt => { t += dt || 0; G0.cola(a.x, a.z, w0 + 2 * PI * smooth(0, 2.9, t), t < 2.8 ? 0.45 : 0); return t > 3; }); nt.gesto(POSE.aplaude, 2.4); await m.falas([[NTU, OPS[k][2]]]);
  });
  nt.gesto(0, 0); await m.falas([[NTU, 'Espera lá. Falta aqui um botão.'], [TU, 'Tenho um. Anda comigo há meses.']]); await chega(m, nt, 0.92); L.ve([1.42, 1.46, 1.95], [0.02, 1.12, 1.9], 40, { livre: true }); const bt = m.coisa(BOTAO(12), 0, -50, 0); bt.visible = false; await passaMao(m, nt, bt, { dou: true, pe: 0.001, alto: 1.12 }); m.tiraCoisa(bt);
  await chega(m, nt, 0.62); await guiado(m, async G0 => { const w = p.yaw, c = V(p.pos.x + sin(w) * 0.15 + cos(w) * 0.04, p.pos.y + 1.2, p.pos.z + cos(w) * 0.15 - sin(w) * 0.04); G0.apos = b => b.bones[4].rotateX(0.24); som(m, 'o_pano', 0.25); await gestoDe(m, nt, new Toca(c, { seg: 3, dobra: 0.16, abre: 0.12, gira: 0.5, baixo: 0 })); });
  await m.falas([[NTU, 'Pronto. Agora já não falta nada.'], [ADA, T(dois(m, 'Está na hora. Hoje entras pelo portão, como gente grande.', 'Está na hora. Os convidados já perguntaram pelo bolo.'))]]); L.solta(); m.tiraCoisa(velha); m.d.vestiu = 1;
}

// ---------- 12. As alianças ----------
// De mãos dadas: a minha direita na esquerda de quem casa comigo. sobe(1): ao alto
function deMaos(m, e) {
  const p = m.p, T1 = V(), T2 = V(), T3 = V(), T4 = V(); let k = 0, on = true, alto = 0, a1 = 0;
  // Palma com palma, os dedos para baixo; ao erguer, passam pela frente e ficam a apontar para o céu
  const poe2 = (b, l) => { const a = p.b.root.position, c = e.pos, eu = b === p.b ? 1 : -1, h = sin(PI * alto), y = b.root.rotation.y; T4.set(sin(y), 0, cos(y)); T2.set((c.x - a.x) * eu, 0, (c.z - a.z) * eu).normalize(); T1.set((a.x + c.x) / 2, min(a.y, c.y) + 0.86 + alto * 0.78, (a.z + c.z) / 2).addScaledVector(T4, 0.07 + 0.2 * h + 0.05 * alto).addScaledVector(T2, -0.014); aoAlcance(b, l, T1); T3.set(0, alto * 2 - 1, 0).addScaledVector(T4, 0.3 + 0.7 * h); mao(b, l, T1, k, T2, T3, 0.3, true); };
  p.aposPose = (b, dt) => { const d = dt || 0.016; k = min(1, k + d * 2.2); alto = damp(alto, a1, 4, d); poe2(b, 'D'); }; e.aposPose = b => poe2(b, 'E'); const fecha = () => { if (!on) return; on = false; p.aposPose = null; if (!e.gone) e.aposPose = null; maoLivre(p.b, 'D'); if (e._b) maoLivre(e._b, 'E'); }; m.noFim(fecha); return { sobe: x => { a1 = x; }, fecha };
}
const VOTOS = [{ t: 'Estar. Nos dias bons e nos outros.', v: 'estar' }, { t: 'Dividir tudo. Até o comando da televisão.', v: 'dividir' }, { t: 'Ouvir primeiro e responder depois.', v: 'ouvir' }], RESP = { estar: 'Então já somos dois a estar.', dividir: 'O comando fica comigo à sexta.', ouvir: 'Ouviram todos? Há testemunhas.' };
async function asAliancas(m) {
  const K = cena(m), { g, n, p } = m, L = K.L; await comQuem(m); await garante(m); const { q, w0, at, P2, v } = sitio(m), T = t => texto(m, t), eu = n.nome(), C = lista(m), M$ = C.mae?.nome || 'Mamã'; let e, ad, nt, dn, de, alm, an1, an2, liv; const conf = new Papelinhos(g); m.noFim(() => conf.para());
  await m.corta(['Cinco menos um quarto', T(dois(m, 'Os convidados já se sentaram', 'A festa que faltava'))], async () => {
    despede(m); m.largaPeso(); await traje.veste(m); for (const o of [...m.malhas]) if (o !== K.bolo) m.tiraCoisa(o); m.hora(16.7); const B = boda(m); B.poe('cer'); acende(m); if (!K.bolo) bolo(m); if (K.par && !K.par.gone) m.some(K.par); K.par = null; g.focus.set(q.x, q.y, q.z);
    await Promise.all([['mae', 0], ['tio', 1], ['mina', 2], ['nt', 3]].map(([k, i]) => senta(m, k, CAD_CER[i], RUMO_CAD))); nt = K.G.nt;
    ad = poe(m, 'ad', 1.3, 3.5, NORTE); dn = poe(m, 'do', 1.65, -0.43, SUL); dn.gesto(POSE.le, 1e9, 'livro'); de = poe(m, 'de', 2.85, 0.45, OESTE); poe(m, 'be', 3.6, 0.95, OESTE - 0.2); poe(m, 'jov', 4.05, 1.5, OESTE - 0.5); poe(m, 'lu', 3.45, 0.25, OESTE);
    alm = m.coisa(ALMOFADINHA, 0, -50, 0); an1 = m.coisa(ALIANCA, -0.032, 0.066, 0); an2 = m.coisa(ALIANCA, 0.032, 0.066, 0); alm.add(an1); alm.add(an2); traz(m, de, alm, 1); const c = v(LIVRO[0], ALT_LIVRO + 0.009, LIVRO[1] + 0.02); liv = m.coisa(LIVRO_C, c.x, c.y, c.z, { yaw: w0 }); carro(m);
    const a = q.em(2.0, 5.1), b = q.em(1.3, 5.0); m.poeJogador(a.x, a.z, w0 + NORTE); ad.pos.set(b.x, m.chao(b.x, b.z), b.z); ad.chao = undefined;
  });
  musica(m, 'kizomba', 0.3); sossego(m, q.em(2, 6), 6);
  // O Sô Adão vai ao teu passo, do lado de dentro da passadeira
  ad.ia = k => { const [, z] = q.local(p.pos.x, p.pos.z), c = q.em(1.22, clamp(z + 0.15, 1.0, 5.1)), dx = c.x - k.pos.x, dz = c.z - k.pos.z, d = hypot(dx, dz); k.tr = 9; k.rodeio = 0; k.st = 'idle'; k.wt = 1e9; k.chao = q.local(k.pos.x, k.pos.z)[1] < 3.9 ? q.y : undefined; return d < 0.15 ? { sp: 0, yaw: w0 + NORTE, k: 5 } : { tx: dx, tz: dz, sp: min(3, 0.45 + d * 1.7), k: 7 }; };
  g.audio.voz?.('claque', at(0, 1.7).x, q.y + 1.3, at(0, 1.7).z); L.ve([2.0, 1.56, 2.35], [1.66, 1.28, 5.05], 42, { livre: true, dura: 0.01 }); ad.face = true; await m.falas([[ADA, 'Endireita as costas. O portão é baixo, tu não.'], [ADA, 'Vieste para aqui com uma mala. Lembras-te?'], [TU, 'E com a renda em atraso.'], [ADA, 'Isso eu já tinha esquecido. Obrigadinho.']]); ad.face = false; L.solta(); { const a = at(2.0, 0.95); await m.vai(a.x, a.z, { txt: 'Caminha até ao arco', r: 0.55, pe: true, y: q.y, alt: 2.1 }); } m.obj(''); ad.ia = null;
  // A porta do fundo abre-se, e vem aí quem casa contigo
  const frente = o => L.ve([1.65, 1.52, 3.05], [1.65, 1.16, 0.2], 42, { livre: true, ...o }); let H, soltaE;
  await guiado(m, async G0 => {
    frente(); m.junto(passeia(m, ad, [P2(1.25, 1.4), P2(3.3, 1.75)], 1.4, w0 + OESTE - 0.5)); await vaiPara(m, G0, at(2.04, 0.5), w0 + OESTE, 1.3); await m.fala(DOM, 'Falta metade do casamento. Chamem a outra parte.'); g.audio.porta?.('madeiraAbre', at(-3.3, -0.9).x, q.y + 1, at(-3.3, -0.9).z); await m.dorme(0.4);
    e = noivo(m, null, -3.3, -0.36, SUL); e.face = false; let chegou = false; L.ve([-2.05, 1.56, 2.55], o => o.set(e.pos.x, q.y + 1.12, e.pos.z), 35, { livre: true, dura: 0.01 }); m.junto(vem(m, e, [P2(-2.6, 0.06), P2(-0.7, 0.1), P2(0.55, 0.32), P2(1.27, 0.5)], 1.05, w0 + LESTE).then(() => { chegou = true; })); m.junto(m.fala(K.conv.mina ? 'Mãe' : NTU, 'Eu disse que não chorava. Menti.')); await m.espera(() => chegou || q.local(e.pos.x, e.pos.z)[0] > -0.8); frente({ dura: 0.01 }); await m.espera(() => chegou); e.face = false; e.yaw = w0 + LESTE; await dela(m, T(dois(m, 'Desculpa o atraso. Foram cinco metros difíceis.', 'Outra vez? Está bem. Gostei da primeira.'))); dn.gesto(0, 0);
    await m.falas([[DOM, 'Boa tarde. Pediram-me para ser breve.'], [DOM, 'Quem tiver alguma coisa contra, fale agora.']]); L.ve([1.5, 1.5, 1.5], [3.15, 1.25, 0.55], 44, { livre: true, dura: 0.01 }); await m.falas([[DED, 'Eu tenho fome.']]); frente({ dura: 0.01 }); gentes(m, (x, k) => { if (k === 'be' || k === 'jov' || k === 'lu') x.gesto(POSE.ri, 2.6); }); await m.falas([[DOM, 'Isso resolve-se a seguir.'], [DOM, T(dois(m, 'Continuemos.', 'No livro já estão casad{os}. Hoje é para a família ver.'))]]);
    // Os votos
    L.ve([0.85, 1.54, 1.7], [2.0, 1.34, 0.5], 40, { livre: true, dura: 0.01 }); const voto = await m.escolha('voto', dn, DOM, [`${eu}, à frente desta gente toda: o que é que prometes?`], VOTOS) || 'estar'; L.ve([2.45, 1.54, 1.7], [1.3, 1.34, 0.5], 40, { livre: true, dura: 0.01 }); e.gesto(POSE.ri, 2.2); await falas(m, [['dela', RESP[voto]], ['dela', 'E eu prometo deixar sempre a luz da porta acesa.']]); frente({ dura: 0.01 }); await m.falas([[DOM, 'Está ouvido. As alianças, se faz favor.'], [DED, 'Estão aqui! Dormi com elas debaixo da almofada.']]);
    // Uma aliança de cada vez, com a mão a tremer
    const M = v(1.65, 1.07, 0.5), perto = () => L.ve([1.65, 1.44, 2.05], [1.65, 1.17, 0.5], 42, { livre: true, dura: 0.01, ate: [1.65, 1.4, 1.75], olhaAte: [1.65, 1.12, 0.5], seg: 5 }), plim = () => g.audio.tone?.(1480, 2100, 0.14, 0.09, 'triangle'); await pede(m, 'anel', 'Pôr a aliança'); perto(); an1.visible = false; { const o = m.coisa(ALIANCA, 0, -50, 0), R = new Anel(o, M, { aoPor: plim }); e.aposPose = b => R.recebe(b); G0.apos = (b, dt) => R.da(b, dt); await m.espera(() => R.feito); G0.apos = null; e.aposPose = null; if (e._b) maoLivre(e._b, 'E'); m.tiraCoisa(o); }
    await dela(m, 'Agora a tua. Dá cá a mão, que está a tremer.'); an2.visible = false; { const o = m.coisa(ALIANCA, 0, -50, 0), R = new Anel(o, M, { aoPor: plim }); G0.apos = b => R.recebe(b); await gestoDe(m, e, { passo: (b, dt) => R.da(b, dt), get feito() { return R.feito; } }); G0.apos = null; maoLivre(p.b, 'E'); m.tiraCoisa(o); }
    // O livro: assina quem joga, assina quem casa com quem joga
    de.leva = null; alm.visible = false; await m.falas([[DOM, 'Agora o livro. Sem assinatura, isto é só um lanche.']]); m.junto(vem(m, dn, [P2(1.08, -0.58)], 0.9, w0 + 0.7)); const cn = m.coisa(CANETA, 0, -50, 0), dir = V(cos(w0), 0, -sin(w0)), y = ALT_LIVRO + 0.043, livro = (x, z = 0.1) => v(x, y, z), ca = o => L.ve([2.2, 1.9, -0.74], [1.66, 1.1, 0.3], 50, { livre: true, ...o }); cn.visible = false;
    await vaiPara(m, G0, at(1.94, 0.5), w0 + NORTE, 1.1); await pede(m, 'assina', 'Assinar o livro'); ca({ dura: 0.01 }); const A1 = new Assina(cn, livro(1.69), dir, { segura: livro(1.6, 0.04), cada: () => som(m, 'o_papel', 0.1, cn) }); G0.apos = (b, dt) => A1.passo(b, dt); await m.espera(() => A1.feito); G0.apos = null; await vem(m, e, [P2(1.36, 0.5)], 1, w0 + NORTE); await gestoDe(m, e, new Assina(cn, livro(1.49), dir, { segura: livro(1.42, 0.04), seg: 2.8, cada: () => som(m, 'o_papel', 0.1, cn) })); m.tiraCoisa(cn); await m.falas([[DOM, T('Está escrito, assinado e a tinta é boa.')]]);
    // Virados para toda a gente, de mãos dadas
    frente({ dura: 0.01 }); const vai = vem(m, e, [P2(1.3, 0.86)], 1.1, w0 + SUL); await vaiPara(m, G0, at(1.94, 0.86), w0 + SUL, 1.1); await vai;
  });
  p.preso = true; H = deMaos(m, e); let ch = true; m.junto(m.espera(dt => { conf.update(dt || 0); return !ch; })); m.noFim(() => { ch = false; }); await m.falas([[DOM, T(dois(m, 'Estão casad{os}. Podem bater palmas, que é de graça!', 'Continuam casad{os}! Podem bater palmas, que é de graça!'))]]);
  H.sobe(1); { const c = v(1.65, 0, 1.3); conf.chove(c.x, c.y, c.z, 2.3, 13, CORES); } gentes(m, (x, k) => x.gesto(k === 'de' || k === 'be' || k === 'jov' || k === 'lu' ? POSE.festeja : POSE.aplaude, 1e9)); g.audio.voz?.('claque', at(1, 2).x, q.y + 1.3, at(1, 2).z); g.audio.success?.(); g.hud.banner(T('Casad{os}!'), `${eu} e ${nome(m)}`, 'bom'); frente({ ate: [1.65, 1.6, 3.45], olhaAte: [1.65, 1.44, 0.3], seg: 1.6 }); await m.dorme(1.2); n.m.gente.mom.dispara(`${eu} e ${nome(m)} · O casamento`, 3.4); await m.dorme(3.6);
  await falas(m, [['dela', 'E agora?'], [DOM, 'Agora saiam da frente, que há bolo.']]); H.fecha(); ch = false; conf.para(); p.preso = false; L.solta(); m.d.casou = 1;
}

// ---------- 13. A festa no quintal ----------
async function aFesta(m) {
  const K = cena(m), { g, n, p } = m, L = K.L; await comQuem(m); await garante(m); const { q, w0, at, P2, v } = sitio(m), T = t => texto(m, t), C = lista(m); let e, rm;
  await m.corta(['Ao cair da tarde', 'A festa no quintal'], async () => {
    despede(m); await traje.veste(m); m.largaPeso(); for (const o of [...m.malhas]) if (o !== K.bolo) m.tiraCoisa(o); m.hora(17.7); const B = boda(m); B.poe('fes', true); acende(m); if (!K.bolo) bolo(m); g.focus.set(q.x, q.y, q.z); e = K.par && !K.par.gone ? K.par : noivo(m, null, 0.5, 0.5, SUL); e.aposPose = null; { const a = q.em(0.55, 0.45); e.pos.set(a.x, q.y, a.z); e.chao = q.y; e.ia = null; e.yaw = w0 + SUL; e.face = true; e.gesto(0, 0); }
    await Promise.all([['mae', 0], ['tio', 1], ['mina', 2]].map(([k, i]) => senta(m, k, CAD_FES[i], NORTE))); poe(m, 'ad', 3.35, 0.2, SUL - 0.5); poe(m, 'nt', -0.45, 0.12, SUL - 0.2); poe(m, 'do', 3.95, 0.55, OESTE + 0.3); convivio(m); K.G.nt.gesto(POSE.come, 1e9, 'pao');
    const c = v(LIVRO[0], ALT_LIVRO + 0.17, LIVRO[1]); rm = m.coisa(ramo, c.x, c.y, c.z, { yaw: w0 }); carro(m); const a = at(2.0, 2.9); m.poeJogador(a.x, a.z, w0 + NORTE - 0.3, q.y);
  });
  musica(m, 'semba', 0.4); ceu(m, 18.8, 170); m.junto(dela(m, 'A minha mãe já vai no terceiro prato.'));
  await todos(m, [
    { a: at(-3.05, 3.02), t: 'Cortar o bolo', r: 1, alt: 1.5, f: () => oBolo(m, e) },
    { a: at(1.2, 1.55), t: 'Abrir a dança', r: 0.9, alt: 1.9, f: () => aDanca(m, e) },
    { a: at(1.65, 0.5), t: 'Atirar o ramo', r: 0.75, alt: 1.7, f: () => oRamo(m, e, rm) },
  ], k => ['Corta o bolo, abre a dança e atira o ramo', 'Ainda faltam duas coisas', 'Só falta uma coisa'][k]);
  // O Kota Makiesse vem avisar
  m.obj(''); const mk = m.pessoa('avo2', ...P2(1.9, 6.2), w0 + NORTE, { nome: MAK }); mk.face = false; K.mk = mk; L.ve([-0.9, 1.62, 0.4], [1.75, 1.08, 2.95], 44, { livre: true }); m.junto((async () => { await passeia(m, mk, [P2(1.9, 4.3)], 1.5, w0 + NORTE); mk.chao = q.y; await vem(m, mk, [P2(1.8, 3.0)], 1.5, w0 + NORTE); })()); { const a = q.local(e.pos.x, e.pos.z); e.face = false; m.junto(vem(m, e, [...(a[0] < -1 ? [P2(-1.6, 2.68), P2(-0.2, 2.35)] : []), P2(1.65, 1.42)], 1.7, w0 + SUL + 0.1)); }
  await guiado(m, G0 => vaiPara(m, G0, at(2.32, 1.3), w0 + SUL - 0.25, 1.7)); await m.dorme(0.6); await falas(m, [[MAK, berma(m).longe ? 'O barco está à espera. E não gosta de esperar.' : 'O carro está à porta. As latas também.'], [C.mae?.nome || 'Mamã', 'Vão, vão. A loiça é connosco.'], ['dela', 'Ouviste? Fujamos, antes que ela mude de ideias.']]); L.solta(); m.d.festa = 1;
}
// Onde está quem não dança
function convivio(m) { for (const [k, x, z, w] of [['de', -2.35, 0.35, SUL + 0.2], ['be', 3.9, 1.55, OESTE], ['jov', -3.75, 1.15, LESTE - 0.3], ['lu', -3.9, 0.35, LESTE]]) poe(m, k, x, z, w)?.gesto(k === 'de' ? POSE.come : POSE.batuca, 1e9, k === 'de' ? 'pao' : undefined); }
// O bolo, a quatro mãos
async function oBolo(m, e) {
  const K = cena(m), { g, n } = m, { w0, at, P2, v } = sitio(m), L = K.L; e.face = false; L.ve([-1.95, 1.62, 0.72], [-3.0, 1.0, 2.62], 44, { livre: true }); let la = false; m.junto(vem(m, e, [P2(0.75, 2.5), P2(-1.6, 2.68), P2(-2.25, 2.9), P2(-2.68, 3.02)], 1.8, w0 + NORTE).then(() => { la = true; })); const fc = m.coisa(FACA, 0, -50, 0); fc.visible = false;
  await guiado(m, async G0 => {
    await vaiPara(m, G0, at(-3.26, 3.02), w0 + NORTE, 1.3); await m.espera(() => la); await pede(m, 'corta', 'Cortar a primeira fatia'); const C = new Corta(fc, v(BOLO_EM[0], ALT_BOLO + 0.012, BOLO_EM[1] - 0.06), w0 + NORTE, { cada: () => som(m, 'o_toque', 0.25, fc) }); e.aposPose = b => C.junta(b, 'E'); G0.apos = (b, dt) => C.passo(b, dt); await m.espera(() => C.feito); G0.apos = null; e.aposPose = null; if (e._b) maoLivre(e._b, 'E'); bolo(m, true);
    g.audio.voz?.('claque', at(-2, 1).x, at(0, 0).y + 1.3, at(-2, 1).z); await vem(m, e, [P2(-2.36, 2.95)], 1, w0 + OESTE);
  });
  m.tiraCoisa(fc); const f = m.coisa(FATIA, ...v(-2.86, ALT_BOLO, 2.62).toArray()); await passaMao(m, e, f, { dou: true, pe: 0.01, alto: 1.06 }); m.tiraCoisa(f); e.face = true; e.gesto(POSE.come, 3.2, 'pao'); gesto(g, 'come', { seg: 3.1, coisa: 'pao' }); g.vida.come?.(25); await falas(m, [['dela', 'Está bom! Afinal o candongueiro só lhe fez bem.'], [DED, 'Isto é bolo ou é almofada? Deixa-me confirmar outra vez.']]); if (!n.dentro) L.solta(); e.gesto(0, 0);
}
async function aDanca(m, e) {
  const K = cena(m), { g, p } = m, { q, w0, at, P2, v } = sitio(m), L = K.L, C = lista(m), c = at(1.25, 1.75); e.face = false; const roda = (x, k) => { if (!x.senta) x.face = false; x.gesto(k === 'mae' || k === 'tio' || k === 'mina' ? POSE.aplaude : POSE.batuca, 1e9); }; L.ve([2.1, 1.55, 4.9], [1.25, 1.05, 1.6], 42, { livre: true });
  await guiado(m, async G0 => { const a = q.local(e.pos.x, e.pos.z); m.junto(passeia(m, e, [...(a[0] < -1 ? [P2(-1.6, 2.68), P2(0.2, 2.45)] : []), P2(1.25, 1.25)], 1.6, w0 + SUL)); await vaiPara(m, G0, at(1.25, 2.2), w0 + NORTE, 1.5); let t = 0; await m.espera(dt => (t += dt || 0) > 7 || hypot(e.pos.x - at(1.25, 1.25).x, e.pos.z - at(1.25, 1.25).z) < 0.3); await dela(m, 'Abram a roda, que eu piso!'); }); gentes(m, roda); L.solta();
  const r = await aPar(g, e, { x: c.x, z: c.z, y: q.y, genero: 'semba', titulo: 'A primeira dança', voltas: 3, raio: 0.75, cam: w0 + 0.33, gira: 0.16, longe: 3.5 }); { const A0 = p.pos, B0 = e.pos, x = (A0.x + B0.x) / 2, z = (A0.z + B0.z) / 2; L.ve([2.1, 1.55, 4.7], o => o.set(x, q.y + 1.1, z), 40, { livre: true, dura: 0.4 }); } m.vivo(); e.larga?.(); e.chao = q.y; e.ia = null; const nota = r?.nota ?? 0.5; m.d.danca = nota; if (nota > 0.75) m.premio(300); g.audio.voz?.('claque', c.x, q.y + 1.3, c.z); gentes(m, x => x.gesto(POSE.aplaude, 4));
  await falas(m, nota > 0.7 ? [[C.mina ? 'Mãe' : ADA, 'Aprendeu comigo.'], [C.mae?.nome || 'Mamã', 'Comigo é que foi.']] : nota > 0.4 ? [['dela', 'Duas pisadelas e um pedido de desculpa. Aceito.']] : [[ADA, 'Já vi portões dançar melhor. Mas nenhum com tanta vontade.']]); L.solta(); e.face = false; m.junto(passeia(m, e, [P2(0.55, 0.45)], 1.4, w0 + SUL));
}
// O ramo atira-se de costas: a força decide a quem calha
async function oRamo(m, e, rm) {
  const K = cena(m), { g, n, p } = m, { q, w0, at, P2, v } = sitio(m), L = K.L, X = ['de', ...(K.G.lu ? ['lu'] : ['be']), ...(K.G.jov ? ['jov'] : K.G.lu ? ['be'] : [])].filter(k => K.G[k] && !K.G[k].gone), S0 = [[1.0, 2.45], [1.8, 2.85], [2.55, 2.4]]; e.face = false;
  await faz(m, at(1.65, 0.62), w0 + NORTE, () => new Toca(v(1.65, ALT_LIVRO + 0.06, 0.06), { seg: 1.5, abre: 0.2, ao: () => som(m, 'o_papel', 0.2) })); m.junto(m.fala(DED, 'Afastem-se, que este ramo tem o meu nome!')); rm.visible = false;
  await m.corta(null, () => { X.forEach((k, i) => { poe(m, k, S0[i][0], S0[i][1], NORTE + (1.65 - S0[i][0]) * -0.25).gesto(POSE.festeja, 1e9); }); const a = q.em(2.65, 0.55); e.ia = null; e.pos.set(a.x, q.y, a.z); e.yaw = w0 + SUL - 0.5; e.gesto(POSE.aplaude, 1e9); const b = at(1.65, 0.68); p.place(b.x, q.y + 0.04, b.z, w0 + NORTE); p.cam.yaw = w0 + NORTE; });
  p.preso = true; rm.visible = true; m.leva(rm, 'mao'); L.ve([-0.5, 1.85, 0.3], [1.6, 1.15, 1.72], 50, { livre: true, dura: 0.01 }); m.obj('Atira o ramo quando a força estiver a meio'); let t = 0, f = 0;
  try {
    await m.espera(dt => { t += dt || 0; f = 0.5 - 0.5 * cos(t * 2.5); g.hud.race(null, null, null, f, 'Força'); return t > 0.6 && n.accao('m:ramo', 'Atirar o ramo', { d: -3, sempre: true }); }); g.hud.race(); m.obj(''); const longe = f > 0.76, curto = f < 0.3, k = curto || longe ? null : X[min(X.length - 1, Math.floor((f - 0.3) / 0.46 * X.length))], x = k && K.G[k], de = v(1.55, 1.75, 0.8), a = x ? V(x.pos.x, x.pos.y + 1.5, x.pos.z) : longe ? v(1.9, 0.1, 5.6) : v(1.7, 0.08, 1.5), h = 0.9 + f * 1.3;
    m.peso = null; rm.removeFromParent(); g.scene.add(rm); p.b.segura?.('D', null); gesto(g, 'acena', { seg: 0.9 }); g.audio.burst?.(0.14, 900, 2200, 0.06, 'bandpass'); let u = 0; await m.espera(dt => { u = min(1, u + (dt || 0) / (0.75 + f * 0.6)); rm.position.lerpVectors(de, a, u); rm.position.y += 4 * h * u * (1 - u); rm.rotation.x += (dt || 0) * 7; return u >= 1; });
    for (const j of X) K.G[j].gesto(j === k ? POSE.festeja : POSE.aplaude, 1e9); if (x) { g.audio.voz?.('claque', a.x, a.y, a.z); m.d.ramo = k; } const N = x?.nomeM; await m.fala(x ? N : DED, x ? { de: 'É meu! Agora só falta a outra metade!', be: 'Isto é para mim? Vou pôr na carrinha!', lu: 'Eu só vinha comer! Agora seguro isto para sempre?', jov: 'Apanhei! Mamã, não olhes assim para mim!' }[k] : longe ? 'Passou o portão! Alguém na rua vai casar sem saber!' : 'Caiu no chão. Cinco segundos ainda vale!'); await dela(m, 'Se for por aqui, para o ano há outra festa.');
  } finally { g.hud.race(); p.preso = false; p.cam.t = null; m.tiraCoisa(rm); L.solta(); } await m.corta(null, () => { convivio(m); const a = q.em(0.55, 0.45); e.pos.set(a.x, q.y, a.z); e.yaw = w0 + SUL; e.gesto(0, 0); });
}

// ---------- 14. Com o pé direito ----------
// Um passo de cada vez: a perna levanta-se, dobra e pousa à frente. lado: a perna; vai: quanto se anda
class Passada {
  constructor(G0, a, yaw, lado, vai = 0.42, seg = 1.15) { Object.assign(this, { G0, a, yaw, lado, vai, seg }); this.t = 0; }
  passo(b, dt) { if (this.feito) return; const t = this.t += dt, u = clamp(t / this.seg, 0, 1), s = sin(PI * min(1, u * 1.15)), k = smooth(0.25, 0.95, u) * this.vai, i = this.lado === 'E' ? 11 : 14; b.bones[i].rotateX(-0.85 * s); b.bones[i + 1].rotateX(1.05 * s); this.G0.cola(this.a.x + sin(this.yaw) * k, this.a.z + cos(this.yaw) * k, this.yaw, 0); if (u >= 1) this.feito = true; }
}
const preparaCasa = async m => { await prepara(m); const K = cena(m), { q, w0 } = sitio(m), a = q.em(1.9, 2.6); g0(m); const B = boda(m); B.poe('fes', true); acende(m); if (!K.bolo) bolo(m, true); m.hora(18.9); m.poeJogador(a.x, a.z, w0 + SUL, q.y); noivo(m, null, 0.9, 2.3, SUL); poe(m, 'ad', 3.35, 0.2, SUL - 0.5); poe(m, 'nt', -0.45, 0.12, SUL - 0.2); const mk = K.mk = m.pessoa('avo2', ...q.p(2.5, 1.5), w0 + SUL, { nome: MAK, y: q.y }); mk.face = true; await Promise.all([['mae', 0], ['tio', 1], ['mina', 2]].map(([k, i]) => senta(m, k, CAD_FES[i], NORTE))); carro(m); };
const g0 = m => { const { q } = sitio(m); m.g.focus.set(q.x, q.y, q.z); };
async function oPeDireito(m) {
  const K = cena(m), { g, n, p } = m, L = K.L; await comQuem(m); const id = await garante(m), C = casas(m), { q, w0, P2 } = sitio(m), T = t => texto(m, t), d = berma(m); let e = K.par, v = K.cr; if (!e || e.gone) { await m.corta(null, () => preparaCasa(m)); e = K.par; v = K.cr; }
  if (!d.longe) {
    // Até ao carro, com a festa toda a dizer adeus
    e.face = false; e.ia = null; e.chao = undefined; m.companheiro(e, true); gentes(m, x => x.gesto(POSE.acena, 1e9)); if (K.mk && !K.mk.gone) { K.mk.chao = undefined; const a = chaoDe(v, ladoV(v) + 0.9, 1.4); m.junto(passeia(m, K.mk, [P2(1.9, 4.6), [a.x, a.z]], 1.7).then(() => { if (!K.mk.gone) K.mk.face = true; })); } v.lock = undefined; const a = chaoDe(v, -ladoV(v) - 1.2, -0.6); await m.vai(a.x, a.z, { txt: 'Sai pelo portão e vai até ao carro', r: 2.2, pe: true }); m.obj(''); m.companheiro(e, false); await entram(m, v, K.par); e = null; m.junto(m.fala(MAK, 'Devagar! As latas são emprestadas!'));
    m.cuida(v, 'O carro do casamento ficou em sucata'); await viagem(m, v, lugar(m, id), { txt: 'Leva o carro até à casa nova', entra: 'Entra no carro', aviso: 'Volta para o carro', corte: ['Já de noite', 'À porta de casa'], falas: [[nome(m), 'Ouves as latas?'], [TU, 'Ouço. A rua toda ouve.'], [nome(m), 'É para ninguém dizer que não foi convidado.'], [TU, 'O Sô Adão chorou?'], [nome(m), 'Disse que era o fumo. Não havia fumo nenhum.']] });
    v.ctl.hand = 1; K.boda?.tira(); K.mus?.para?.(); gentes(m, x => m.some(x)); if (K.mk && !K.mk.gone) m.some(K.mk); if (g.sky.hour < 19.6 && g.sky.hour > 6) ceu(m, 19.6, 20); await m.sai('Sai do carro'); v.cenario = true; e = await elaDesce(m, v);
  } else await m.corta(['Já de noite', 'De chata até Luanda, e a pé até casa'], () => { K.boda?.tira(); K.mus?.para?.(); gentes(m, x => m.some(x)); if (K.mk && !K.mk.gone) m.some(K.mk); m.hora(19.6); const a = porta(m, id, 0.2, 3.2), b = porta(m, id, -1.1, 3.0); m.poeJogador(a.x, a.z, a.yaw + PI, a.y); g.focus.copy(p.pos); noivo(m, null, 0, 0, 0); e = K.par; e.chao = undefined; e.pos.set(b.x, b.y, b.z); });
  // A porta, a chave e o pé
  const Fp = C.F[id], nx = V(Fp.nx, 0, Fp.nz), t = V(Fp.nz, 0, -Fp.nx), b = porta(m, id, -0.95, 1.05), ponto = (u, y, k) => o => o.set(Fp.px, Fp.y + y, Fp.pz).addScaledVector(t, u).addScaledVector(nx, k), ch = chave(g); g.scene.add(ch); ch.visible = false; m.noFim(() => { ch.removeFromParent(); ch.geometry?.dispose(); }); e.face = false; e.ia = null; { const c = porta(m, id, -0.8, 2.6); m.junto(passeia(m, e, [[c.x, c.z], [b.x, b.z]], 1.5, atan2(-nx.x, -nx.z) - 0.5)); }
  { const c = V(Fp.px, Fp.y + 2.3, Fp.pz).addScaledVector(nx, 1.1); let on = true; K.luzP = () => { on = false; }; m.junto(m.espera(() => { if (on) g.fx.lume(c.x, c.y, c.z, 6, [1.5, 1.12, 0.72]); return !on; })); }
  await m.usa(porta(m, id, 0, 0.1), 'Abrir a porta de casa', 0, { r: 1.5, txt: 'Abre a porta da vossa casa' }); m.obj(''); const R0 = portaRua(m, id), cf = V(Fp.px, Fp.y + 0.98, Fp.pz).addScaledVector(nx, 0.1).addScaledVector(t, 0.54), pe = { x: Fp.px + nx.x * 0.66 + t.x * 0.28, z: Fp.pz + nx.z * 0.66 + t.z * 0.28 }; L.ve(ponto(1.5, 1.55, 1.75), o => o.copy(cf).addScaledVector(nx, 0.1).addScaledVector(CIMA, 0.1), 42, { livre: true }); ch.visible = true; await faz(m, pe, atan2(-nx.x, -nx.z), () => new Roda(ch, cf, nx.clone().negate(), { cada: k => som(m, k < 3 ? 'o_fecho' : 'o_metal', 0.5) })); ch.visible = false; g.audio.porta?.('madeiraAbre', Fp.px, Fp.y + 1, Fp.pz);
  await guiado(m, async G0 => {
    const y = atan2(-nx.x, -nx.z), a = { x: Fp.px + nx.x * 1.25 + t.x * 0.1, z: Fp.pz + nx.z * 1.25 + t.z * 0.1 }; m.junto(R0.mexe(1)); await vaiPara(m, G0, a, y, 1.0); const baixo = o => L.ve(ponto(1.55, 0.42, 1.35), ponto(0.05, 0.3, 0.72), 42, { livre: true, ...o }), anda = async (lado, de, vai) => { const s = new Passada(G0, de, y, lado, vai); G0.apos = (bo, dt) => s.passo(bo, dt); await m.espera(() => s.feito); G0.apos = null; return { x: de.x + sin(y) * vai, z: de.z + cos(y) * vai }; };
    baixo(); await pede(m, 'pe', 'Entrar'); await anda('E', a, 0.34); await dela(m, 'Pára! Esse é o esquerdo.'); await anda('E', { x: a.x + sin(y) * 0.34, z: a.z + cos(y) * 0.34 }, -0.34); await pede(m, 'pe', 'Entrar com o pé direito'); som(m, 'chao', 0.15); await anda('D', a, 0.42); g.audio.success?.(); L.ve(ponto(1.5, 1.5, 2.2), ponto(0, 1.1, 0.4), 42, { livre: true, dura: 0.5 }); m.junto(dela(m, 'Agora sim. Com licença, casa!')); await vaiPara(m, G0, { x: Fp.px + nx.x * 0.42, z: Fp.pz + nx.z * 0.42 }, y, 0.9);
  });
  // À mesa, com o bolo que sobrou
  let H, E; await m.corta(['Nessa noite', 'A vossa casa'], async () => { K.luzP?.(); L.solta(); R0.tira(); m.hora(20.2); const Me = MESA_EM[id], [cx, cz] = Me.c, U = [cos(Me.yaw), -sin(Me.yaw)], W = [sin(Me.yaw), cos(Me.yaw)], X = (u, w) => [cx + U[0] * u + W[0] * w, cz + U[1] * u + W[1] * w], a = X(-0.5, -1.6); H = await naCasa(m, id, { x: a[0], z: a[1], yaw: atan2(cx - a[0], cz - a[1]) }); E = K.mp = mesaPosta(m, H.q, Me.c, Me.yaw); const b = X(-0.86, 0.62); e = noivo(m, H, b[0], b[1], Me.yaw + PI); await sentaPessoa(m, e, E.pu(-CAB[0], CAB[1]), Me.yaw + PI, CAD, 0.15, POSE.senta); for (const w of [-0.2, 0.2]) { naMesa(m, E, FATIA, -CAB[0] + 0.1, w * 1.15, { yaw: Me.yaw + PI / 2 }); naMesa(m, E, COPO(w < 0 ? '#d9711f' : '#b3261a'), -CAB[0] - 0.13, w * 0.8, { y: TOPO + 0.055 }); } naMesa(m, E, VELA, 0.08, 0); });
  const c = E.vu(0.08, TOPO + 0.19, 0); let on = true; m.noFim(() => { on = false; }); m.junto(m.espera(() => { if (on && n.dentro === H.s) g.fx.lume(c.x, c.y, c.z, 3.4, [1.3 + 0.12 * sin(g.time * 9), 0.86, 0.42]); return !on; })); H.L.segue(x => x.copy(E.vu(-1.55, 1.75, -1.5)), 48); await sentoMe(m, E, -CAB[0], { txt: 'Senta-te à mesa, ao pé de quem casou contigo' }); H.L.ve(x => x.copy(E.vu(1.35, 1.42, -0.16)), x => x.copy(E.vu(-0.32, 0.96, 0)), 42, { livre: true, dura: 0.01, ate: x => x.copy(E.vu(1.05, 1.34, -0.1)), seg: 16 });
  await falas(m, [['dela', 'Estás a ouvir?'], [TU, 'O quê?'], ['dela', 'Nada. É a nossa casa, calada.'], [TU, 'Amanhã já há barulho.'], ['dela', 'Amanhã. Hoje come o teu bolo.']]); m.junto(gestoDe(m, e, { t: 0, passo() { this.feito = true; } })); n.m.gente.mom.dispara(`${n.nome()} e ${nome(m)} · Em casa`, 3); await m.dorme(2.6);
  // Uns dias depois, já à hora da cidade: a casa é dos dois
  await m.corta(['Uns dias depois', T('Uma casa, duas chaves')], () => { on = false; H.L.solta(); K.S.S.q && K.S.S.fecha(true); K.sentada = false; E.tira(); K.mp = null; m.some(K.par); K.par = null; traje.despe(m); H.s.fechada = false; m.hora(g.sky.comum?.hora?.() ?? 9); const a = porta(m, id, 0, 1.5); m.poeJogador(a.x, a.z, a.yaw, a.y); g.focus.copy(p.pos); }); m.d.fimBoda = 1;
}
const VELA = g => { g.lathe(0, 0, [[0.001, 0], [0.05, 0], [0.052, 0.008], [0.02, 0.014], [0.001, 0.014]], 14, [0.85, 0.82, 0.74]); g.tube([[0, 0.01, 0], [0, 0.13, 0]], 0.014, 9, [0.95, 0.92, 0.84]); g.sphere(0, 0.152, 0, 0.0075, 0.02, 0.0075, [3, 1.9, 0.7], null, 7, 6); };
export const BODA = [{ nome: 'A roupa do dia', prepara: async m => { await comQuem(m); await garante(m); }, faz: aRoupa }, { nome: 'As alianças', prepara, faz: asAliancas }, { nome: 'A festa no quintal', prepara, faz: aFesta }, { nome: 'Com o pé direito', prepara: preparaCasa, faz: oPeDireito }];
