// Capítulo 1, missão 3: «Banco da Baía». Da oficina do Tio Beto à rua, outra vez, com o saco cheio. Há duas maneiras, escolhidas em «Os
// preparos»: à bruta (máscaras, a Bengo só para meter respeito e o berbequim) ou pela calada (farda da manutenção, a luz que vai abaixo e
// o disco de ouvido). As duas têm os mesmos oito passos e nenhum se salta: abrir a mala, vestir, conduzir, dar e receber, assinar, furar,
// rodar o volante, encher o saco, atirar-se por baixo da grade. Ninguém dispara e ninguém se magoa. Tudo inventado, sem instruções a sério.
import { col, shade } from '../geo.js';
import { mao, maoLivre } from '../gente/maos.js';
import { gesto, inclina } from '../gente/gestos.js';
import { POSE } from '../gente/poses.js';
import { semAlca } from '../gente/carga.js';
import { Vehicle } from '../vehicle.js';
import { Rende, Roubo, VALOR, chao, desarma, gentes, quieto, rendem } from '../bancos/assalto.js';
import { Cofre } from '../roubos/cofre.js';
import { berbequim } from '../roubos/pecas.js';
import { DED, LUE, ZE, espalha, porBaixo, rumo, semFicar } from '../missoes/golpe.js';
import { PORTA, S0 } from '../missoes/golpe_sala.js';
import { comVista, naSala, paraRua, paraSala, passeia } from '../missoes/luz_ajuda.js';
import { segredo } from '../missoes/segredo.js';
import { BERBEQUIM, CARROS, FARDA, SACO, SACO_A, beto, cena, oficina } from './m2_preparos.js';
import { CARAS, CORTINA, E, F, FERRAMENTA, ROUPA, Veste, agacha, alavanca, assina, chave, eixos, embrulho, encomendaFardas, fardaDele, folha, malaAberta, mascara, mascarado, mostra, quadro, soUm, testa, veste, volante } from './m3_pecas.js';
import { Planos, V, guiado, sossego, vaiPara } from './cenas.js';
import { fmtKz, lerp, smooth, wrapAngle } from '../util.js';
const { sin, cos, atan2, hypot, PI, min, max, abs } = Math, LESTE = PI / 2, OESTE = -PI / 2, SUL = PI, NORTE = 0, BET = 'Tio Beto', GER = 'Gerente';
const A = V(), B = V(), P = V(), D = V(), CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0);
const FORA = { x: -327.4, z: 177.7, yaw: OESTE }, RUA = { x: -332.75, z: 171.5, yaw: PI }, CARRO = { x: 31, z: 160.9, yaw: LESTE }, FOGE = 46;
const bruta = m => (m.d.modo ||= m.mod.esc.assalto === 'calada' ? 'calada' : 'bruta') === 'bruta', tipoDe = esc => CARROS[esc.carro] ? esc.carro : 'kota', aros = (v, t) => { for (const k of v.wheels || []) k.aro = CARROS[t].aro; };
const dia = m => { const h = m.g.sky.hour; m.hora(h > 8 && h < 13 ? h : 9.6); };

// ---------- O que todos os passos usam ----------
// O que está na oficina antes de se falar com o Dedé: o carro escolhido, já com as rodas novas
export function cenario(g) {
  if (g.n.m.missoes.m?.q?.id === 'c1m3') return { usada: true, tira() {} }; /* a missão já corre e já tem o seu carro */ const t = tipoDe(g.n.m.missoes.esc), y = g.city.ground(CARRO.x, CARRO.z) + 0.1; g.traffic.desocupa(CARRO.x, CARRO.z); const v = new Vehicle(g, t, CARROS[t].cor, V(CARRO.x, y, CARRO.z), LESTE, { rosto: 0, dirt: 0.2 }); v.keep = true; v.ctl.hand = 1; if (v.asp?.gente) v.asp.gente = []; aros(v, t); v.lock = 'É o carro da fuga. Fala com o Dedé primeiro.';
  return { v, usada: false, tira() { if (!this.usada && !v.removed && g.player.car !== v) v.remove(); } };
}
function carro(m, a) {
  const K = cena(m); if (K.v && !K.v.removed) return K.v; const t = tipoDe(m.mod.esc); let v = m.q.monta?.v; if (v && !v.removed && !v.dead) { m.q.monta.usada = true; m.M.temp.push(v); if (a) v.teleport(a.x, m.chao(a.x, a.z) + 0.12, a.z, a.yaw); } else { a ||= CARRO; m.g.traffic.desocupa(a.x, a.z, 7); v = m.carroEm(t, a.x, a.z, CARROS[t].cor, { yaw: a.yaw, op: { dirt: 0.2 } }); if (v.asp?.gente) v.asp.gente = []; }
  aros(v, t); v.lock = null; v.owned = true; v.ctl.hand = 1; soUm(m, v); m.cuida(v, 'O carro da fuga ficou pelo caminho'); return K.v = v;
}
// O que vai na mala, arrumado de maneira a ver-se tudo: o saco ao fundo; o berbequim, ou a ferramenta e as fardas, à beira
function mala(m, farda) {
  const K = cena(m), v = carro(m), poe = (f, x, z, y = 0) => { const o = m.jaNoCarro(v, m.coisa(f, 0, 0, 0)); o.position.x += x; o.position.z += z; o.position.y += y; return o; }; if (K.saco) return; const br = bruta(m); K.saco = poe(SACO, br ? 0.2 : 0, br ? 0.06 : 0.17); K.obra = poe(br ? BERBEQUIM : FERRAMENTA, br ? -0.24 : -0.25, -0.14); if (farda) K.farda = poe(FARDA, 0.25, -0.13);
}
const naMala = m => { const K = cena(m); return [K.saco, K.obra, K.farda].filter(o => o?.parent === K.v?.mesh); };
// O Dedé, com a roupa que tiver nesta altura
const lookDele = m => m.d.farda ? fardaDele() : 'dede';
function dede(m, a) { const K = cena(m); if (K.dd && !K.dd.gone) return K.dd; if (!a && m.quem && !m.quem.gone && !m.d.farda) return K.dd = m.quem; a ||= { x: m.p.pos.x + 1.5, z: m.p.pos.z, yaw: 0 }; return K.dd = m.pessoa(lookDele(m), a.x, a.z, a.yaw || 0, { nome: DED, y: a.y }); }
const comDede = (m, on = true) => { const K = cena(m), e = dede(m); m.companheiro(e, on); const k = on && m.comp.find(k => k.e === e); if (k) k.quem = e => { K.dd = e; if (K.m2 && !K.semCara) mascarado(m, e, K.m2); }; };
const sede = m => m.n.salas.get('sede'), sala = m => { const K = cena(m); return K.P ||= new Planos(m, null); };
// Pontos do banco para a câmara
const pt = (s, x, y, z) => { const q = s.mundo(x, y, z); return o => o.copy(q); }, noChao = (s, x, z) => { const q = s.mundo(x, 0, z); return { x: q.x, y: q.y, z: q.z }; }, daqui = (s, q) => [q.x - s.O.x, q.z - s.O.z];
const diz = (m, e, t, seg = 2.6) => { if (e && !e.gone) m.g.vida.fala.diz(e, t, seg); };
// Alguém vai até (x, z) da sala pelas portas certas
async function leva(m, s, e, [x, z], v = 1.9, yaw) { const L = []; let [a, c] = daqui(s, e.pos); for (let i = 0; i < 9; i++) { const [X, Z] = rumo(a, c, x, z); L.push([X + s.O.x, Z + s.O.z]); if (hypot(X - x, Z - z) < 0.05) break; [a, c] = [X, Z]; } await passeia(m, e, L, v, yaw); }
const poeEm = (s, e, x, z, yaw) => { if (!e || e.gone) return; const q = s.mundo(x, 0, z); e.pos.set(q.x, e.pos.y, q.z); e.yaw = yaw; e.face = false; quieto(e); };
// A marca mostra a porta seguinte, não a parede
const marca = (m, s, [x, z]) => { const [a, c] = daqui(s, m.p.pos), [X, Z] = rumo(a, c, x, z), q = s.mundo(X, 0, Z); m.marcaEm({ x: q.x, y: q.y, z: q.z }, 0.8, 1.8); };
const chega = (m, s, a, txt, r = 1.2, f) => { m.obj(txt); return m.espera(dt => { if (m.n.dentro !== s) return true; marca(m, s, a); f?.(dt || 0); const [x, z] = daqui(s, m.p.pos); return hypot(x - a[0], z - a[1]) < r; }).then(() => { m.semMarca(); m.obj(''); }); };
// Uma tecla num ponto da sala
const aqui = (m, s, a, texto, txt, { r = 1.2, quando, tecla } = {}) => { m.obj(txt); return m.espera(() => { marca(m, s, a); const [x, z] = daqui(s, m.p.pos), d = hypot(x - a[0], z - a[1]); return d < r && (!quando || quando()) && m.n.livre() && m.n.accao('m:' + texto, texto, { d: d - 4, tecla: tecla || 'E' }); }).then(() => { m.semMarca(); m.obj(''); m.g.audio.ui?.(1); }); };

// O saco azul: fechado às costas, de boca aberta na mão. O que já se levou fica marcado em m.d (gav, mac, val: um bit por coisa)
class Saque extends Roubo {
  constructor(m, s) { const K = cena(m); if (m.peso) { semAlca(m.peso.m); m.peso = null; } super(m, s, { saco: K.saco || (K.saco = m.coisa(SACO, 0, 0, 0)), aberto: m.coisa(SACO_A, 0, -50, 0), esc: [0.86, 0.3] }); this.kz = m.d.kz || 0; for (const k of ['gav', 'mac', 'val']) m.d[k] ||= 0; this.boca.removeFromParent(); this.saco.visible = true; this.costas(); }
}
// O berbequim já está no chão, na mala aberta; quando acaba fica preso ao cofre até se tirar
class Broca extends Cofre {
  constructor(m, R, peca, de) { super(m, R); this.peca = peca; this.de = de; this.cedeu = 'Já cedeu! Vamos lá ver isso.'; m.noFim(() => this.peca.removeFromParent()); }
  tem(id) { return id === 'berbequim'; } limpa() {} abre() { this.e = 'feito'; this.g.audio.golpe?.('chapa', 0.6, ...this.R.w(2.1, 1.1, -5).toArray()); }
}

// Entra-se, ou recomeça-se lá dentro, com tudo como estava nesta altura. k: o passo
async function noBanco(m, k, P) {
  const K = cena(m), g = m.g, n = m.n; dia(m); semFicar(m); m.semPolicia(); if (!bruta(m) && !m.fardado) { m.d.farda = 1; await veste(m); } sede(m)?.banco?.normal(); const s = await paraSala(m, 'sede', { ...FORA }, P), b = s.banco, G = b.G; b.normal(); b.presa = true; let t = 0; await m.espera(dt => !!G.ze.e && !!G.lueji.e || (t += dt || 0) > 3); K.saco = m.coisa(SACO, 0, 0, 0); const R = K.R = new Saque(m, s), Z = K.Z = gentes(b); armas(m, s);
  if (bruta(m)) { K.m1 = mascarado(m, m.p, mascara(g, ...CARAS[0])); rendem(m, R, Z, true); if (Z.ze) { Z.ze.larga?.(); chao(Z.ze); } } else if (k >= 4) { b.portinhola(true, true); escurece(m, s); recolhidos(m, s); testas(m); }
  if (k >= 4) b.portinhola(true, true); for (let i = 0; i < 4; i++) if (m.d.gav >> i & 1) { const o = b.gav[i]; o.uA = o.u = 1; o.notas.visible = false; } for (let i = 0; i < 6; i++) if (m.d.mac >> i & 1) b.macos[i].visible = false; if (k >= 5) { b.cofre(true, true); valores(m, R); } if (k >= 6) b.porta17(true, true); return s;
}
const armas = (m, s) => { s.def.armas = true; m.noFim(() => { s.def.armas = false; }); };
// O Dedé dentro do banco. obra: traz a mala do berbequim (ou a ferramenta) nos braços
function dedeDentro(m, s, x, z, yaw, obra) { const K = cena(m); if (K.dd && !K.dd.gone) m.some(K.dd); const e = K.dd = naSala(m, s, lookDele(m), x, z, yaw, { nome: DED }); e.intocavel = true; if (bruta(m) && K.cara2) K.m2 = mascarado(m, e, mascara(m.g, ...CARAS[1])); if (obra) m.comCoisa(e, K.obra = m.coisa(bruta(m) ? BERBEQUIM : FERRAMENTA, 0, 0, 0)); return e; }
// O que há de valor nas outras salas: vê-se desde que o cofre se abre, leva-se na fuga
function valores(m, R) { if (R.V.length) return; Object.keys(VALOR).forEach((k, i) => { const q = VALOR[k], o = q.m(m.g); o.position.copy(R.w(...q.p)); m.g.scene.add(o); o.visible = !(m.d.val >> i & 1); R.V.push({ ...q, m: o, k, i }); }); }

// ---------- 1. Hoje é o dia ----------
const CORT = { x0: 38.35, x1: 41.25, z: 170.35 };
const PANO = CORTINA(CORT.x1 - CORT.x0);
// Abre a mala com a mão na tampa, vê-se o que lá está e fecha-se
async function espreita(m, v, f) {
  const K = cena(m), g = m.g, L = K.L, a = m.traseira(v), boca = v.asp?.boca?.(), tem = boca && m.maos.sitio(v).tipo === 'mala'; await m.usa(a, 'Abrir a mala', 0, { r: 1.5, alt: 1.2, txt: 'Vê se está tudo na mala do carro' }); m.obj(''); const as = v.asp, tras = v.world(V(0, 0, -v.S.L / 2), V()), alta = boca?.alta, cam = v.world(V(0.62, alta ? 1.66 : 1.34, -v.S.L / 2 - (alta ? 2.05 : 1.62)), V()), ol = v.world(V(0.02, alta ? 0.95 : 0.74, -v.S.L / 2 + 0.4), V());
  await guiado(m, async G => {
    const yaw = atan2(v.fwd.x, v.fwd.z), pe = v.world(V(-0.42, 0, -v.S.L / 2 - 0.44), V()); L.ve(o => o.copy(cam), o => o.copy(ol), 44, { ate: o => o.copy(cam).lerp(ol, 0.12), seg: 5 }); await vaiPara(m, G, pe, yaw, 1.6, 3); let t = 0, fecha = 0;
    G.apos = (b, dt) => { t += dt; eixos(yaw); if (!tem) { inclina(b, 0.2 * smooth(0, 0.6, t)); return; } const w = fecha ? 1 - smooth(fecha + 0.7, fecha + 1, t) : smooth(0, 0.3, t), u = fecha ? 1 - smooth(fecha + 0.05, fecha + 0.6, t) : smooth(0.32, 0.86, t); as.poeTampa?.(u); const al = as.pegaTampa?.(B); if (al) { al.x -= 0.24; v.world(al, A); A.y = min(A.y, m.p.pos.y + 1.96); mao(b, 'D', A, w, P.copy(fecha ? BAIXO : CIMA).addScaledVector(F, 0.3), D.copy(F).addScaledVector(CIMA, 0.2), 0.5, true); } inclina(b, 0.1 + 0.12 * sin(PI * u)); };
    await m.dorme(0.32); if (tem) { as.abre('mala', 60, 1); g.audio.porta?.('abre', tras.x, tras.y + 1, tras.z); } for (const o of naMala(m)) o.visible = true; await m.dorme(0.55); await f(); if (tem) { fecha = t; await m.dorme(0.1); as.fecha('mala'); await m.dorme(0.6); for (const o of naMala(m)) o.visible = false; g.audio.golpe?.('chapa', 0.4, tras.x, tras.y + 1, tras.z); await m.dorme(0.35); }
  }); L.solta();
}
async function hoje(m) {
  const K = cena(m), g = m.g, y = K.q.y; m.semPolicia(); if (!bruta(m)) encomendaFardas(m); sossego(m, { x: 31, z: 163 }, 16); const v = carro(m), dd = dede(m), o = oficina(m); for (const q of [o.farda, o.berb, ...o.tampas]) q.visible = false; mala(m, !bruta(m)); const bt = beto(m, 38.6, 157.6, OESTE); dd.face = true; m.junto(m.anda(bt, 34.4, 162.9, { v: 1.5, r: 0.4, yaw: OESTE }).then(() => m.olha(bt, m.p)));
  const L = K.L, meio = (o, h, s = 0) => o.set((m.p.pos.x + dd.pos.x) / 2 + s, y + h, (m.p.pos.z + dd.pos.z) / 2); m.p.yaw = atan2(dd.pos.x - m.p.pos.x, dd.pos.z - m.p.pos.z); L.ve(o => meio(o, 1.62, -0.7).add(A.set(0, 0, 3.1)), o => meio(o, 1.22, 0.75), 42, { ate: o => meio(o, 1.58, -0.35).add(A.set(0, 0, 2.9)), seg: 7, dura: 0.5 }); await m.falas([[DED, 'Dormiste? Eu também não.'], [BET, 'O carro está pronto. Hoje é o dia.']]); L.solta(); if (hypot(dd.pos.x - 28, dd.pos.z - 163.2) > 1) m.junto(m.anda(dd, 28.2, 163.3, { v: 1.6, r: 0.4, yaw: 2.5 }));
  if (bruta(m)) { const caras = CARAS.map((c, i) => { const o = mascara(g, ...c); o.position.copy(K.obra.position); o.position.x += 0.42 + i * 0.2; o.position.y -= 0.02; o.position.z -= 0.08; o.rotation.set(-1.25, 0.5 - i, 0); o.scale.setScalar(0.9); K.obra.parent.add(o); m.noFim(() => o.removeFromParent()); return o; }); await espreita(m, v, () => m.falas([[DED, 'Saco, máscaras, berbequim. Só falta a coragem.'], ['Tu', 'Essa levo eu.']])); for (const o of caras) o.removeFromParent(); m.obj(''); m.olha(bt, m.p); L.ve(o => o.copy(bt.pos).add(A.set(sin(bt.yaw) * 2.3 + cos(bt.yaw) * 0.5, 1.5, cos(bt.yaw) * 2.3 - sin(bt.yaw) * 0.5)), o => o.copy(bt.pos).add(A.set(0, 1.3, 0)), 33, { dura: 0.6 }); await m.fala(BET, 'Ouçam bem: ninguém se magoa. Nem eles, nem vocês.'); L.solta(); return; }
  // Pela calada: tiram-se as fardas da mala e veste-se atrás da cortina
  await espreita(m, v, () => m.falas([[DED, 'Saco, ferramenta e as fardas. A maior é minha.'], [BET, 'Há uma cortina ao fundo. Vistam-se lá.']])); m.coisa(PANO, CORT.x0, y, CORT.z); await m.tira(v, K.farda, { texto: 'Tirar as fardas', txt: 'Tira as fardas da mala', r: 1.6, alt: 1.2 }); const boca = { x: CORT.x0 - 0.55, y, z: CORT.z - 0.55 }; await m.usa(boca, 'Vestir a farda', 0, { r: 1.5, alt: 1.6, txt: 'Leva as fardas para trás da cortina' }); m.obj(''); m.maos.larga(); m.peso = null; m.tiraCoisa(K.farda); K.farda = null;
  await guiado(m, async G => {
    L.ve([38.95, 1.72, 166.75], [39.75, 1.12, 170.4], 47, { ate: [39.15, 1.68, 167.0], seg: 9 }); G.vai(CORT.x0 - 0.62, CORT.z + 0.15, NORTE, 1.7); let t = 0; await m.espera(dt => G.la || (t += dt || 0) > 3); G.vai(CORT.x0 - 0.5, CORT.z + 0.86, LESTE, 1.7); t = 0; await m.espera(dt => G.la || (t += dt || 0) > 2); G.vai(39.75, CORT.z + 0.84, OESTE, 1.6); t = 0; await m.espera(dt => G.la || (t += dt || 0) > 3);
    /* o Dedé troca-se entretanto, atrás do carro */ m.some(K.dd); K.dd = null; m.d.farda = 1; dede(m, { x: 33.9, z: 158.6, yaw: 0, y }); const pousa = async (c, x) => { g.audio.ruido?.('o_pano', 0.6); const q = m.coisa(ROUPA(c), x, y + 2.0, CORT.z + 0.02); let u = 0; await m.espera(dt => { u += dt || 0; q.position.y = y + 2.0 + 0.22 * (1 - smooth(0, 0.28, u)); q.rotation.z = 0.1 * sin(u * 9) * max(0, 1 - u * 1.6); return u > 0.65; }); };
    await m.dorme(0.5); await pousa('#d9531e', 39.45); await m.dorme(0.45); await pousa('#39434a', 40.25); g.audio.ruido?.('o_fecho', 0.5); await veste(m); await m.dorme(0.7); g.audio.ruido?.('o_fecho', 0.4); m.junto(m.anda(dede(m), 35.9, 169.15, { v: 2.1, r: 0.3, yaw: LESTE })); G.vai(CORT.x0 - 0.5, CORT.z + 0.84, OESTE, 1.6); t = 0; await m.espera(dt => G.la || (t += dt || 0) > 3); G.vai(CORT.x0 - 0.66, CORT.z - 0.9, SUL, 1.7); t = 0; await m.espera(dt => G.la || (t += dt || 0) > 3);
  }); m.olha(dede(m), m.p); m.p.yaw = OESTE; L.ve([36.75, 1.5, 166.0], [36.8, 1.12, 169.4], 42, { ate: [36.8, 1.48, 166.25], seg: 7, dura: 0.5 }); await m.falas([[DED, 'Eu vesti-me atrás do carro. Foi rápido.'], [BET, 'Parecem mesmo da manutenção. Vão devagar.']]); L.solta();
}

// ---------- 2. A caminho da Marginal ----------
async function viagem(m) {
  const K = cena(m), v = carro(m); dede(m).face = true; comDede(m); await m.entra(v, 'Entra no carro da fuga'); v.ctl.hand = 0; const L = bruta(m) ? [[430, DED, 'Revê comigo: máscaras, toda a gente no chão, saco cheio.'], [330, 'Tu', 'E ninguém dispara.'], [270, DED, 'Ninguém. A Lueji está ao balcão e faz de conta.'], [110, DED, 'Encosta já virado para fugir. É ali, à frente da porta.']] : [[430, DED, 'Somos da manutenção. Viemos ver o gerador.'], [330, 'Tu', 'E se perguntarem o nome?'], [270, DED, 'Inventa um. Mas com ar de quem tem sono.'], [110, DED, 'Encosta à frente da porta, como quem vem trabalhar.']];
  m.d.vai = 1; m.junto(m.espera(() => { if (!m.d.vai) return true; const d = m.dist(RUA); while (L.length && d < L[0][0]) { const [, q, t] = L.shift(); if (!L.length || d >= L[0][0]) m.junto(m.fala(q, t)); } return !L.length; })); await m.vai(RUA.x, RUA.z, { r: 3.4, carro: v, parar: true, txt: 'Leva o carro ao Banco da Baía, na Marginal', aviso: 'Leva o carro da fuga' }); m.d.vai = 0; v.ctl.hand = 1; m.junto(m.fala(DED, 'Deixa a chave na ignição. Isto vai ser rápido.')); await m.sai('Sai do carro');
}

// ---------- 3. À porta do banco ----------
// O que se tirou da mala vai para as costas: o ombro direito passa-lhe a alça por cima
async function aoOmbro(m, o) { const c = m.maos; if (c.o !== o) { m.leva(o, 'costas'); return; } m.peso = null; c.fila = [{ n: 'ombro', T: 0.8 }]; c.segue(); await m.espera(() => c.o !== o); m.peso = { m: o, como: 'costas', b: m.p.b }; }
async function porta(m) {
  const K = cena(m), g = m.g, n = m.n, v = carro(m); let dd = dede(m); comDede(m, false); dd = K.dd; mala(m); const a = m.traseira(v); m.junto(m.anda(dd, a.x - 1.3 * sin(v.yaw ?? 0) + 1.25, a.z + 0.7, { v: 1.8, r: 0.4 }).then(() => m.olha(dd, m.p))); const obra = bruta(m) ? ['Tirar o berbequim', 'Abre a mala e tira o berbequim', 'Dar ao Dedé', 'Dá a mala do berbequim ao Dedé'] : ['Tirar a ferramenta', 'Abre a mala e tira a caixa da ferramenta', 'Dar ao Dedé', 'Dá a ferramenta ao Dedé'];
  await m.tira(v, K.obra, { texto: obra[0], txt: obra[1], r: 1.6, alt: 1.2 }); await m.da(dd, { texto: obra[2], txt: obra[3], r: 1.9 }); m.junto(m.fala(DED, bruta(m) ? 'Isto pesa! O saco é contigo.' : 'Ferramenta na mão, ninguém pergunta nada.')); await m.tira(v, K.saco, { texto: 'Tirar o saco', txt: 'Tira o saco e põe-no às costas', r: 1.6, alt: 1.2 }); await aoOmbro(m, K.saco); comDede(m);
  semFicar(m); sede(m)?.banco?.normal(); m.obj('Entra no Banco da Baía'); await m.espera(() => { m.marcaEm({ x: PORTA.x - 0.9, y: PORTA.y, z: PORTA.z }, 1.1, 2.4); g.setRoute(PORTA.x, PORTA.z, true); return n.dentro?.id === 'sede'; }); m.semMarca(); m.obj(''); comDede(m, false); const s = n.dentro, b = s.banco; b.normal(); b.presa = true; armas(m, s); if (K.obra) m.tiraCoisa(K.obra); await (bruta(m) ? assalto : visita)(m, s);
}
// À bruta: as máscaras, a Bengo e o salão no chão
async function assalto(m, s) {
  const K = cena(m), { g, n, p } = m, W = n.m.armas, L = sala(m), R = K.R = new Saque(m, s), Z = K.Z = gentes(s.banco), { ze } = Z; m.semPolicia(); const dd = dedeDentro(m, s, 1.15, 9.1, SUL, true); m.junto(leva(m, s, dd, [0.98, 7.75], 2.1, SUL)); const m1 = K.m1 = mascara(g, ...CARAS[0]), m2 = K.m2 = mascara(g, ...CARAS[1]); K.cara2 = 1; for (const o of [m1, m2]) m.noFim(() => o.removeFromParent());
  await guiado(m, async G => {
    const k = R.w(-0.1, 0, 7.7); G.vai(k.x, k.z, SUL, 2.6); L.ve(pt(s, -0.35, 1.62, 5.35), pt(s, 0.42, 1.42, 7.7), 42, { ate: pt(s, -0.05, 1.58, 5.6), seg: 4, dura: 0.35, livre: true, cine: true }); let e = 0; await m.espera(dt => (e += dt || 0) > 3 || G.la && abs(wrapAngle(p.yaw - SUL)) < 0.12); diz(m, ze, 'Ó jovens, o Carnaval já foi!', 2.6); const meu = new Veste(g, m1), dele = new Veste(g, m2, 0.25); G.apos = (b, dt) => meu.passo(b, dt);
    /* para pôr a dele, o Dedé pousa a mala do berbequim aos pés */ const o = K.obra; let t = 0; o.dono = null; dd.aposPose = null; if (dd._b) for (const l of ['E', 'D']) maoLivre(dd._b, l); const ch = R.w(1.45, 0, 7.45), de = o.position.clone(); m.junto(m.espera(dt => { t += dt || 0; const u = smooth(0, 0.35, t); o.position.lerpVectors(de, ch, u); o.quaternion.setFromAxisAngle(CIMA, SUL); return t > 0.36; })); dd.aposPose = (b, dt) => dele.passo(b, dt); await m.espera(() => meu.feito && (dele.feito || !dd._b)); dd.aposPose = null; if (!m2.parent) mascarado(m, dd, m2); G.apos = null;
    if (!W.inv.bengo) { W.da('bengo', 12); m.d.emp = 1; m.noFim(() => { if (m.d.emp) W.tira('bengo'); }); } W.escolhe('bengo', 1); g.audio.tiro?.('recarga', p.pos.x, p.pos.y + 1.2, p.pos.z); const alvo = p.forcaMira = R.w(-1.6, 1.35, 3); L.ve(pt(s, 2.75, 2.1, 10.2), pt(s, -2.0, 1.0, 5.4), 58, { ate: pt(s, 2.35, 2.0, 9.9), seg: 4, dura: 0.01, livre: true, cine: true }); m.junto(m.fala(n.nome(), 'Isto é um assalto! Toda a gente no chão!')); await m.dorme(0.5); rendem(m, R, Z); let q = 0; n.daqui(1.9, () => diz(m, dd, 'Com calma! Ninguém se magoa!', 2.4)); await m.espera(dt => { q += dt || 0; alvo.copy(R.w(-1.6 + 2.6 * smooth(0.8, 2.6, q), 1.35, 3)); return q > 3.2; });
  }); L.solta(); p.forcaMira = null; if (ze) { await desarma(m, R, ze, () => { g.audio.tone?.(1400, 1400, 0.3, 0.06, 'square'); m.junto(m.fala(ZE, 'O alarme! Ah… está avariado desde Agosto.')); }); }
  // O Dedé fica com a pistola do guarda
  const o = R.pistola; if (o?.parent) { await leva(m, s, dd, [0.75, 8.35], 2.2, NORTE); gesto(g, 'olha'); dd.gesto(POSE.mexe, 0.9); await m.dorme(0.5); o.removeFromParent(); m.junto(m.fala(DED, 'Isto fica comigo. E sem balas.')); await m.dorme(0.5); } W.escolhe('maos', 1);
}
// Pela calada: conversa com o Sô Zé, assina-se a folha e a portinhola abre-se por dentro
const MESA = [-3.3, 10.42];
async function visita(m, s) {
  const K = cena(m), L = sala(m), Z = K.Z = gentes(s.banco), ze = Z.ze, dd = dedeDentro(m, s, 0.5, 8.75, 0.9, true); K.R = new Saque(m, s); if (!ze) return; ze.larga?.(); m.junto(leva(m, s, dd, [0.62, 8.5], 1.4, 0.75)); await m.usa(ze, 'Falar com o Sô Zé', 0, { r: 2.2, alt: 1.6, txt: 'Fala com o segurança, à porta' }); m.obj(''); ze.yaw = atan2(m.p.pos.x - ze.pos.x, m.p.pos.z - ze.pos.z); const pe = s.mundo(1.62, 0, 8.85);
  await guiado(m, async G => { L.ve(pt(s, -0.55, 1.68, 9.75), pt(s, 1.55, 1.34, 9.2), 47, { ate: pt(s, -0.35, 1.64, 9.7), seg: 9, livre: true }); await vaiPara(m, G, pe, 0.2, 1.6, 2.5); const r = await m.conversa(ze, ZE, ['Bom dia. Vêm fazer o quê?'], [{ t: 'Viemos ver o gerador.', v: 'g' }, { t: 'Mandaram-nos por causa da luz.', v: 'l' }]); await m.falas(r === 'g' ? [[ZE, 'O gerador? Isso está morto há três meses.'], [DED, 'Por isso é que viemos só agora.']] : [[ZE, 'A luz? Mas hoje há luz!'], [DED, 'É para continuar a haver, kota.']]); await m.fala(ZE, 'Está bem. Assina ali a folha das visitas.'); }); L.solta();
  const q = s.mundo(MESA[0], 1.139, MESA[1]), f = folha(m, q.x, q.y, q.z, NORTE, 'Mestre Tomada'), pes = s.mundo(MESA[0] + 0.02, 0, 9.98); await m.usa({ x: pes.x, y: pes.y, z: pes.z }, 'Assinar a folha', 0, { r: 1.2, alt: 1.2, txt: 'Assina a folha, na mesa ao lado da porta' }); m.obj(''); await assina(m, L, f, pes, NORTE, [pt(s, -2.62, 1.86, 9.72), pt(s, -3.3, 1.16, 10.38), pt(s, -2.74, 1.8, 9.8)]);
  L.ve(pt(s, -4.75, 1.62, 8.3), pt(s, -2.35, 1.34, 9.75), 44, { ate: pt(s, -4.55, 1.6, 8.35), seg: 7, dura: 0.01, livre: true }); poeEm(s, ze, -1.1, 9.35, OESTE); m.junto(leva(m, s, ze, [-1.95, 9.45], 1.3, OESTE + 0.4)); m.p.yaw = LESTE - 0.35; await m.fala(ZE, '«Mestre Tomada»? Com esse nome, só podia.'); m.junto(m.espera(dt => { ze.yaw += wrapAngle(-2.9 - ze.yaw) * min(1, (dt || 0) * 6); return abs(wrapAngle(-2.9 - ze.yaw)) < 0.05; })); await m.fala(ZE, 'Ó Lueji! Abre aí ao pessoal da manutenção!'); L.solta();
}

// ---------- 4. Do lado de lá do balcão ----------
const PORTI = [5.9, 3], PAINEL = [7.29, 1.42, -7.6];
// As gavetas, uma a uma; a da Lueji tem a chave da caixa 17
async function gavetas(m, s, R, extra) {
  const K = cena(m), { g, n, p } = m, b = s.banco, L = sala(m), X = b.gav.map((o, i) => ({ o, i, x: o.onde[0], z: o.onde[1] })); let tx = '', mostrar = 0, tiro = n.m.armas?.ultTiro; const falta = () => X.filter(q => !(m.d.gav >> q.i & 1));
  for (;;) {
    await m.espera(dt => {
      dt = dt || 0; if (n.dentro !== s) return true; if (n.m.armas?.ultTiro > tiro) { tiro = n.m.armas.ultTiro; m.junto(m.fala(DED, 'Não dispares! Combinámos!')); } const outro = extra?.(dt); if (R.mexe(dt)) { m.semMarca(); return false; } if (mostrar) return true; const Q = falta(); if (!Q.length && (!extra || outro === true)) return true; const [px, pz] = daqui(s, p.pos); let q = null, md = 1e9; for (const o of Q) { const d = hypot(o.x - px, o.z - pz); if (d < md) { md = d; q = o; } }
      const alvo = outro?.alvo && (outro.ja || !q) ? outro : null, t = alvo ? alvo.txt : q ? `Esvazia as gavetas · faltam ${Q.length}` : ''; if (t !== tx) m.obj(tx = t); if (alvo) marca(m, s, alvo.alvo); else if (q) marca(m, s, [q.x, q.z]); if (!n.livre()) return false; if (alvo?.tecla && hypot(alvo.alvo[0] - px, alvo.alvo[1] - pz) < 1.4 && n.accao('as:' + alvo.tecla, alvo.tecla, { d: -5 })) alvo.faz();
      if (q && md < 0.85 && n.accao('as:gav' + q.i, 'Esvaziar a gaveta', { d: md - 5 })) { const o = q.o; o.uA = 1; g.audio.porta?.('abre', ...R.w(q.x, 0.9, 2.5).toArray()); R.tira({ p: R.w(q.x, 0.94, 2.5), kz: o.kz, vezes: o.kz > 400 ? 2 : 1, tira: k => { if (o.kz <= 400 || k) o.notas.visible = false; }, feito: () => { m.d.gav |= 1 << q.i; if (q.i === 2) mostrar = 1; } }); } return false;
    });
    if (!mostrar) break; mostrar = 0; m.semMarca(); m.obj(''); if (!m.d.chave) { m.d.chave = 1; const c = chave(g); p.yaw = NORTE; await mostra(m, L, c, { de: R.w(-2.4, 0.96, 2.55), fala: ['Tu', 'A chave da caixa 17. Valeu, Lueji.'], seg: 1.4 }); c.removeFromParent(); g.audio.ruido?.('o_chave', 0.5); } tx = '';
  } m.semMarca(); m.obj('');
}
async function balcao(m) { const s = m.n.dentro; if (s?.id !== 'sede') m.falha('O banco já fechou'); await (bruta(m) ? furar : apagar)(m, s); }
const MALA = [2.92, -4.12], VOLTA_DD = [0.35, -3.7];
async function furar(m, s) {
  const K = cena(m), { g, n, p } = m, R = K.R, b = s.banco, G = b.G, L = sala(m), lue = G.lueji.e; let dd = K.dd; await m.fala(DED, 'Lueji! Quer dizer… menina! A portinhola!');
  // A Lueji vai abrir de mãos no ar, a fazer de conta
  if (lue && !lue.gone) { lue.rende ||= new Rende(lue); const vem = leva(m, s, lue, [5.9, 2.12], 2.4, NORTE); m.junto(vem); m.junto(m.fala(LUE, 'Não me faças mal! É por aqui!')); await chega(m, s, [5.9, 3.95], 'Vai à portinhola, à direita do balcão', 1.3); await vem; L.ve(pt(s, 4.35, 1.7, 4.75), pt(s, 5.9, 1.3, 2.6), 44, { dura: 0.6, livre: true }); lue.rende.larga(); lue.gesto(POSE.mexe, 0.7); await m.dorme(0.35); b.portinhola(true); g.audio.porta?.('abre', ...s.mundo(5.9, 1, 3).toArray()); await m.fala(LUE + ' (baixinho)', 'Grita mais comigo! O chefe está a olhar.'); m.junto(m.fala(LUE + ' (baixinho)', 'A chave da 17 está na minha gaveta.')); lue.rende = new Rende(lue); L.solta(); m.junto(leva(m, s, lue, [3.2, 1.45], 1.6, NORTE)); } else b.portinhola(true);
  // O Dedé leva a mala do berbequim até ao cofre e abre-a no chão
  m.junto(m.fala(DED, 'Traz o saco. O cofre é por ali.')); const o = K.obra; let pronto = 0; m.junto((async () => { if (o.parent === g.scene && !o.dono) { await leva(m, s, dd, [1.45, 8.0], 2.4, SUL); dd.gesto(POSE.mexe, 0.8); await m.dorme(0.4); m.comCoisa(dd, o); } await leva(m, s, dd, [2.5, -3.75], 3.4, SUL); await pousa(m, s, dd, o); pronto = 1; })()); await chega(m, s, S0.cofre, 'Vai ao cofre com o Dedé', 1.9); await m.espera(() => pronto);
  const mb = K.mb = malaAberta(g), q = s.mundo(MALA[0], 0, MALA[1]); mb.position.copy(q); mb.rotation.y = SUL; g.scene.add(mb); m.noFim(() => mb.removeFromParent()); m.tiraCoisa(o); K.obra = null; const peca = berbequim(g); peca.position.set(q.x - 0.17, q.y + 0.09, q.z - 0.02); peca.rotation.set(0, LESTE, PI / 2, 'YXZ'); g.scene.add(peca); let t = 0; dd.gesto(POSE.mexe, 1.1); await m.espera(dt => { t += dt || 0; mb.abre(smooth(0.2, 0.8, t)); return t > 0.9; });
  const C = K.C = new Broca(m, R, peca, peca.position.clone()); C.e = ''; await aqui(m, s, [S0.cofre[0] + 0.5, S0.cofre[1]], 'Pôr o berbequim no cofre', 'Pega no berbequim e encosta-o ao cofre', { r: 1.5 }); C.fura(); await m.espera(dt => { C.anda(dt || 0); return C.e === 'fura'; }); m.junto(leva(m, s, dd, VOLTA_DD, 1.4, 2.3)); m.junto(m.falas([[DED, 'Eu fico com a broca. Tu, as gavetas!']]));
  let avisou = 0; await gavetas(m, s, R, dt => { C.anda(dt); if (C.e === 'fura') g.hud.race(null, null, null, 1 - C.t / 26, 'Berbequim'); if (C.e === 'feito') { g.hud.race(); return true; } if (C.e === 'presa') { if (!avisou) { avisou = 1; diz(m, dd, 'Encravou! Anda cá puxar!', 3); } return { ja: 1, alvo: [S0.cofre[0] + 0.55, S0.cofre[1]], txt: 'A broca encravou. Volta ao cofre', tecla: 'Soltar a broca', faz: () => C.solta() }; } return { alvo: S0.cofre, txt: C.e === 'poe' ? 'Com as duas mãos, sem pressa' : 'Espera pelo berbequim ao pé do cofre' }; }); g.hud.race();
}
// Pousa a mala deitada no chão, ao lado do cofre
async function pousa(m, s, e, o) { if (!o.parent) return; o.dono = null; const de = o.position.clone(), q0 = o.quaternion.clone(), ch = s.mundo(MALA[0], 0.1, MALA[1]), q1 = q0.clone().setFromAxisAngle(CIMA, SUL).multiply(q0.clone().setFromAxisAngle(A.set(1, 0, 0), -LESTE)); ch.z += 0.15; ch.y -= 0.0; let t = 0; e.gesto(POSE.mexe, 1.2); await m.espera(dt => { t += dt || 0; const u = smooth(0.1, 0.7, t); o.position.lerpVectors(de, ch, u); o.quaternion.slerpQuaternions(q0, q1, u); return t > 0.85; }); m.g.audio.golpe?.('chao', 0.3, ch.x, ch.y, ch.z); }

// Pela calada: a luz vai abaixo no quadro do gerador, e o banco vai para a entrada às apalpadelas
const SALAO = [[-2.3, 6.4], [0.9, 6.0], [2.7, 7.4], [3.9, 5.6]], daCasa = m => { const G = m.n.dentro.banco.G; return [G.gerente, G.caixa2, G.lueji, G.outra].map(o => o?.e).filter(e => e && !e.gone); };
const recolhidos = (m, s) => daCasa(m).forEach((e, i) => { e.larga(); e.mao = null; e.senta = 0; poeEm(s, e, ...SALAO[i], [0.4, -0.5, 2.6, -2][i]); });
function escurece(m, s) { const K = cena(m), b = s.banco; b.poe('escuro'); if (K.luzes) return; K.luzes = 1; const cor = s.k.cor('#ffe9b8'); m.junto(m.espera(() => { if (m.n.dentro !== s || b.modo !== 'escuro') { K.luzes = 0; return true; } const p = m.p, y = p.yaw, [x, z] = daqui(s, p.pos); Object.assign(s.focos[1], { x: x + sin(y) * 1.5, y: 1.25, z: z + cos(y) * 1.5, raio: 4.2, cor, k: K.t1 ? 0.95 : 0 }); const e = K.dd; if (e && !e.gone) { const [a, c] = daqui(s, e.pos); Object.assign(s.focos[2], { x: a + sin(e.yaw) * 1.4, y: 1.25, z: c + cos(e.yaw) * 1.4, raio: 3.4, cor, k: K.t2 ? 0.75 : 0 }); } return false; })); }
function testas(m) { const K = cena(m), g = m.g, poe = (e, k) => { if (K[k]?.parent) return; const o = K[k] = testa(g); m.noFim(() => o.removeFromParent()); m.junto(m.espera(() => { const b = e.b || e._b; if (e.gone) return true; if (!b?.bones?.[4]) return false; b.bones[4].add(o); return true; })); }; poe(m.p, 't1'); if (K.dd && !K.dd.gone) poe(K.dd, 't2'); }
async function apagar(m, s) {
  const K = cena(m), { g, n } = m, R = K.R, b = s.banco, G = b.G, L = sala(m), lue = G.lueji.e, dd = K.dd; if (lue && !lue.gone) { lue.larga(); lue.mao = null; const vem = leva(m, s, lue, [5.9, 2.12], 1.7, NORTE); m.junto(vem); await chega(m, s, [5.9, 3.95], 'Vai à portinhola, à direita do balcão', 1.3); await vem; L.ve(pt(s, 4.35, 1.7, 4.75), pt(s, 5.9, 1.3, 2.6), 44, { dura: 0.6, livre: true }); lue.gesto(POSE.mexe, 0.7); await m.dorme(0.35); b.portinhola(true); await m.fala(LUE, 'Bom dia. O gerador é ao fundo.'); m.junto(m.fala(LUE + ' (baixinho)', 'A chave da 17 está na minha gaveta.')); L.solta(); m.junto(leva(m, s, lue, [S0.lueji[0], S0.lueji[1]], 1.5, NORTE).then(() => { if (!lue.gone && b.modo === 'dia') lue.gesto(POSE.digita, 1e9); })); } else b.portinhola(true);
  // O quadro da luz, ao pé do gerador
  const qd = quadro(g), qp = s.mundo(...PAINEL); qd.position.copy(qp); qd.rotation.y = LESTE; g.scene.add(qd); m.noFim(() => qd.removeFromParent()); m.junto(leva(m, s, dd, [9.15, -6.6], 2.0, OESTE - 0.5)); const pe = s.mundo(PAINEL[0] + 0.62, 0, PAINEL[2]); await aqui(m, s, [PAINEL[0] + 0.62, PAINEL[2]], 'Baixar a alavanca', 'Vai ao gerador: corredor do cofre, à direita', { r: 1.15 });
  qd.aoBaixar = () => { b.poe('escuro'); g.audio.tone?.(240, 36, 1.2, 0.2, 'sawtooth'); n.daqui(0.1, () => { if (n.dentro === s) { b.poe('dia'); n.daqui(0.14, () => { if (n.dentro === s) escurece(m, s); }); } }); }; L.ve(pt(s, 9.35, 1.72, -6.25), pt(s, 7.45, 1.34, -7.6), 44, { seg: 4, livre: true }); await m.fala(DED, 'É essa. Baixa devagarinho.'); await alavanca(m, qd, pe, OESTE); await m.dorme(0.5); testas(m); g.audio.ruido?.('o_fecho', 0.4); await m.fala(DED, 'Boa noite, banco.'); L.solta();
  const Q = K.Z, fora = daCasa(m); m.junto(espalha(m, [[Q.fila[0], 'Aiué, a luz!', 0.5], [Q.sent[1], 'Outra vez!', 0.9], [G.caixa2.e, 'Ficámos sem sistema.', 1.4], [G.gerente.e, 'Toda a gente para a entrada, com calma!', 2.2], [Q.ze, 'Os da manutenção já estão a ver disso!', 2.4]])); fora.forEach((e, i) => { e.larga(); e.mao = null; e.senta = 0; m.junto(leva(m, s, e, SALAO[i], 1.7, [0.4, -0.5, 2.6, -2][i])); }); m.junto(leva(m, s, dd, VOLTA_DD, 2.2, 2.6));
  await m.dorme(1.2); m.junto(m.fala(DED, 'Agora as gavetas. Eu espero-te no cofre.')); await gavetas(m, s, R);
}

// ---------- 5. O cofre ----------
const NUMS = ['Um! Ouvi. Quer dizer… acho que ouvi.', 'Dois! Agora devagarinho.', 'Três! Nasceste para isto.'];
async function cofre(m) {
  const K = cena(m), { g, n, p } = m, s = n.dentro; if (s?.id !== 'sede') m.falha('O banco já fechou'); const b = s.banco, L = sala(m), dd = K.dd, [cx, cz] = S0.cofre;
  if (bruta(m)) {
    // Tira-se o berbequim da porta e volta para a mala
    const C = K.C, o = C.peca, de = s.mundo(2.12, 1.12, -4.98), ch = C.de; await aqui(m, s, [cx + 0.55, cz], 'Tirar o berbequim', 'Tira o berbequim da porta', { r: 1.5 }); const pe = s.mundo(2.12, 0, -4.34); L.ve(pt(s, 0.35, 1.75, -3.0), pt(s, 2.3, 0.85, -4.7), 46, { dura: 0.6, livre: true }); await guiado(m, async G => {
      await vaiPara(m, G, pe, SUL, 1.8, 3); let t = 0; G.apos = (c, dt) => { t += dt; eixos(SUL); const w = smooth(0, 0.35, t) * (1 - smooth(1.95, 2.25, t)), u = smooth(0.4, 0.95, t), d = smooth(1.05, 1.8, t); B.copy(de).addScaledVector(F, -0.24 * u); if (d > 0) B.lerp(ch, d); o.position.copy(B); o.rotation.set(0, lerp(0, LESTE, d), d * LESTE, 'YXZ'); if (d > 0.02) agacha(c, d * w, A.copy(B).addScaledVector(CIMA, 0.1), g.time); else { inclina(c, 0.12 * w); mao(c, 'D', A.copy(B).addScaledVector(F, -0.35).addScaledVector(CIMA, -0.13), w, P.copy(E).addScaledVector(F, 0.35), D.copy(E).addScaledVector(F, 0.7), 0.4, true); mao(c, 'E', A.copy(B).addScaledVector(F, -0.25).addScaledVector(E, 0.075), w, P.copy(E).negate(), D.copy(F).addScaledVector(BAIXO, 0.25), 0.4, true); } }; await m.espera(() => t > 2.3);
    }); L.solta(); const gm = guardaMala(m, s); m.junto(gm); await aqui(m, s, [cx, cz], 'Rodar o volante', 'Agora o volante, com as duas mãos', { r: 1.3 }); await gm;
  } else {
    await aqui(m, s, [cx, cz], 'Encostar o ouvido ao cofre', 'Vai ter com o Dedé à porta redonda', { r: 1.4 }); const c = s.mundo(1.36, 0.06, -4.4), PA = V(0, 0, -1), CI = V(0, 1, 0.15).normalize(); await guiado(m, G => vaiPara(m, G, c, SUL, 1.6, 2)); p.preso = true; p.vel.set(0, 0, 0); m.noFim(() => { p.preso = false; }); const f = p.aposPose = q => { const a = 0.25 + 0.55 * sin(b.roda * 1.6); mao(q, 'D', A.set(s.O.x + 1.5 + cos(a) * 0.4, p.pos.y + 1.15 + sin(a) * 0.4, s.O.z - 4.93), 1, PA, CI, 0.35); mao(q, 'E', B.set(s.O.x + 1.0, p.pos.y + 1.36, s.O.z - 5.0), 1, PA, CI, 0.9); }; m.noFim(() => { if (p.aposPose === f) p.aposPose = null; }); const fc = Object.assign(s.focos[3], { x: 2.3, y: 1.9, z: -3.9, raio: 3.6, cor: s.k.cor('#a9c8f0'), k: 0.85 }); let v0 = 0; m.junto(m.fala(DED, 'Vi isto num filme. São três estalos.')); L.solta();
    try { await comVista(m, s.mundo(3.35, 1.75, -2.6).toArray(), s.mundo(1.75, 1.25, -5.1).toArray(), 46, () => segredo(m, { aoRodar: v => { let d = v - v0; if (d > 50) d -= 100; else if (d < -50) d += 100; v0 = v; b.roda -= d * 0.0628; }, aoCerto: i => m.junto(m.fala(DED, NUMS[i])), aoErro: k => m.junto(m.fala(DED, k % 2 ? 'Malembe-malembe! Volta atrás.' : 'Ouve primeiro, roda depois.')) })); } finally { if (p.aposPose === f) p.aposPose = null; p.preso = false; for (const l of ['E', 'D']) maoLivre(p.b, l); fc.k = 0.3; }
  }
  // Os dois modos acabam iguais: três puxões no volante e a porta redonda a abrir-se
  L.ve(pt(s, 3.3, 1.8, -2.75), pt(s, 1.6, 1.2, -5), 46, { ate: pt(s, 3.0, 1.75, -2.8), seg: 3, dura: 0.5, livre: true }); await volante(m, s); poeEm(s, dd, 3.25, -3.0, -2.5); L.ve(pt(s, -1.35, 1.7, -2.75), pt(s, 1.9, 1.2, -5.4), 54, { ate: pt(s, -1.1, 1.65, -3.0), seg: 4, dura: 0.01, livre: true, cine: true }); await guiado(m, async G => { const q = s.mundo(-0.15, 0, -4.4); m.p.pos.set(q.x, m.p.pos.y, q.z); m.p.yaw = 2.1; G.vai(q.x, q.z, 2.1, 2.6); g.audio.porta?.('ferro', ...s.mundo(1.5, 1.2, -5.2).toArray()); g.audio.tone?.(70, 44, 1.1, 0.25, 'sawtooth'); b.cofre(true); await m.dorme(2.1); }); valores(m, K.R); if (dd && !dd.gone) await m.fala(DED, 'Aka! Nunca vi tanto kumbu junto.'); L.solta(); p.cam.yaw = 2.6; p.cam.t = null;
}
// O Dedé fecha a mala do berbequim e fica com ela
async function guardaMala(m, s) { const K = cena(m), e = K.dd, mb = K.mb; if (!e || e.gone || !mb?.parent) return; await leva(m, s, e, [3.1, -3.55], 2, SUL); e.gesto(POSE.mexe, 1.1); let t = 0; await m.espera(dt => { t += dt || 0; mb.abre(1 - smooth(0.2, 0.7, t)); return t > 0.8; }); mb.removeFromParent(); K.C.peca.removeFromParent(); K.obra = m.coisa(BERBEQUIM, mb.position.x, mb.position.y, mb.position.z); m.comCoisa(e, K.obra); await leva(m, s, e, VOLTA_DD, 1.8, 2.3); }

// ---------- 6. A casa-forte ----------
async function forte(m) {
  const K = cena(m), { g, n, p } = m, s = n.dentro; if (s?.id !== 'sede') m.falha('O banco já fechou'); const b = s.banco, R = K.R, L = sala(m); if (K.dd && !K.dd.gone) m.junto(leva(m, s, K.dd, VOLTA_DD, 1.8, OESTE)); m.junto(m.fala(DED, 'Enche tu, que eu vigio o corredor.')); let tx = '';
  const X = b.macos.map((o, i) => ({ o, i, x: o.onde[0], z: o.onde[1] })); await m.espera(dt => {
    dt = dt || 0; if (R.mexe(dt)) { m.semMarca(); return false; } const Q = X.filter(q => !(m.d.mac >> q.i & 1)); if (!Q.length) return true; const [px, pz] = daqui(s, p.pos); let q = null, md = 1e9; for (const k of Q) { const d = hypot(k.x - px, k.z - pz); if (d < md) { md = d; q = k; } } const t = `Enche o saco · faltam ${Q.length}`; if (t !== tx) m.obj(tx = t); marca(m, s, [q.x, q.z]);
    if (n.livre() && md < 1 && n.accao('as:mac' + q.i, 'Meter no saco', { d: md - 5 })) { const o = q.o; R.tira({ p: R.w(o.position.x, o.position.y + 0.1, o.position.z), kz: 500, vezes: 2, tira: k => { o.scale.y = k ? 1 : 0.5; if (k) o.visible = false; }, feito: () => { m.d.mac |= 1 << q.i; } }); } return false;
  }); m.semMarca(); if (!m.d.kix) await caixa17(m, s, R, L);
}
// A caixa 17, com a chave da gaveta: roda-se, abre-se, e lá dentro está o embrulho das vizinhas
const FECHO = [-2.86, 1.93, -10.94];
async function caixa17(m, s, R, L) {
  const { g, p } = m, b = s.banco; await aqui(m, s, S0.c17, 'Abrir a caixa 17 com a chave', 'A caixa 17 é ao fundo. Leva a chave', { r: 1.1 }); const pe = s.mundo(-2.98, 0, -10.56), f = s.mundo(...FECHO), c = chave(g); L.ve(pt(s, -1.7, 1.72, -9.55), pt(s, -3.0, 1.72, -10.75), 42, { ate: pt(s, -1.85, 1.74, -9.7), seg: 5, livre: true });
  await guiado(m, async G => { await vaiPara(m, G, pe, SUL, 1.6, 3); g.scene.add(c); let t = 0, ab = 0; G.apos = (q, dt) => { t += dt; eixos(SUL); const w = smooth(0, 0.45, t) * (1 - smooth(1.75, 2.05, t)), u = smooth(0.2, 0.7, t), r = smooth(0.95, 1.3, t), ax = smooth(1.35, 1.75, t); B.copy(f).addScaledVector(F, lerp(-0.34, -0.05, u)); B.y -= 0.35 * (1 - u); if (ax) B.addScaledVector(E, -0.12 * ax).addScaledVector(F, -0.1 * ax); c.position.copy(B); c.rotation.set(-LESTE, 0, r * 1.4, 'YXZ'); c.visible = t > 0.1 && t < 1.9; mao(q, 'D', A.copy(B).addScaledVector(F, -0.03), w, P.copy(E).addScaledVector(CIMA, -0.2), D.copy(F).addScaledVector(CIMA, 0.35), 0.25, true); if (r > 0.5 && !ab) { ab = 1; g.audio.ruido?.('o_chave', 0.6); } if (ax > 0.1 && ab === 1) { ab = 2; b.porta17(true); g.audio.porta?.('ferro', f.x, f.y, f.z); } }; await m.espera(() => t > 2.1); }); c.removeFromParent();
  const o = embrulho(g); m.noFim(() => o.removeFromParent()); p.yaw = LESTE; await mostra(m, L, o, { duas: 1, fica: 1, lado: -1, de: s.mundo(-3.05, 1.84, -10.95), alt: 1.18, seg: 2.4, fov: 40, fala: ['Tu', 'O kumbu das vizinhas. Está cá todo.'] }); const ch = o.position.clone(); R.tira({ p: ch, kz: 0, coisa: o }); await m.espera(dt => !R.mexe(dt || 0)); o.visible = false; m.d.kix = 1;
}

// ---------- 7. A grade ----------
async function grade(m) {
  const K = cena(m), { g, n, p } = m, s = n.dentro; if (s?.id !== 'sede') m.falha('O banco já fechou'); const b = s.banco, G = b.G, R = K.R, Q = K.Z, A2 = g.audio, br = bruta(m); valores(m, R); b.poe('alarme'); A2.tone?.(240, 38, 1.1, 0.2, 'sawtooth'); A2.burst?.(0.2, 900, 120, 0.25); if (!br) for (const e of [...Q.fila, ...Q.sent, G.caixa2.e]) if (e && !e.gone) { e.senta = 0; e.mao = null; e.gesto?.(POSE.encolhe, 1e9); }
  let fugiu = 0; const grita = async L => { for (const [q, t] of L) { if (fugiu || m.fim) return; await m.fala(q, t); } }; m.junto(grita([[DED, 'Um alarme? Dentro da caixa?!'], [DED, br ? 'O Falcato nem no banco dele confia!' : 'Quem é que põe pilhas num alarme?!'], [DED, 'Vou pôr o carro a trabalhar. Corre!']])); m.junto(espalha(m, [[Q.fila[1], 'Não quero confusão!', 3.4], [G.gerente.e, 'A grade! Fechem a grade!', 1.5], [Q.ze, 'Com este joelho não corro atrás de ninguém.', 3], [Q.sent[0], 'Levem tudo menos a minha senha!', 2.6]]));
  const dd = K.dd; if (dd && !dd.gone) m.junto((async () => { await m.dorme(1.6); await leva(m, s, dd, [0.1, 9.9], 5.4, NORTE); m.some(dd); if (K.obra?.parent && !m.fim) m.tiraCoisa(K.obra); K.dd = null; })()); const lue = G.lueji.e && !G.lueji.e.gone ? G.lueji.e : naSala(m, s, 'lueji', 3.2, 1.45, 0, { nome: LUE }), H = V(), PB = V(0, 0, 1); let segura = 0;
  m.junto((async () => { await m.dorme(2.5); lue.rende?.larga(); lue.rende = null; lue.gesto?.(0, 0); lue.senta = 0; await leva(m, s, lue, S0.botao, 5, 0); segura = 1; lue.aposPose = c => mao(c, 'E', H.set(s.O.x + 1.86, s.mundo(0, 1.27, 0).y, s.O.z + 10.85), 1, PB, CIMA, 0.7); await grita([[LUE, 'Eu seguro a grade! Passa por baixo!']]); })()); m.noFim(() => { if (!lue.gone) lue.aposPose = null; });
  // O relógio anda; pelo caminho leva-se o que houver
  let t = FOGE, sirene = 0, tx = '', perto = 0; const saida = [0, 9.9]; b.gv = 0.6 / 13; b.grade(0.6); await m.espera(dt => {
    dt = dt || 0; t -= dt; g.hud.timer(max(0, t)); if (g.time > sirene) { sirene = g.time + 0.5; A2.fundo?.('r_alarme', 0.3, 0.7); } if (t <= 2.4) { b.gv = 0.4; b.grade(1); } else if (b.gk > 0.59) b.gA = b.gk = 0.6 + sin(g.time * 11) * (segura ? 0.007 : 0.003); if (t <= 0) m.falha('A grade fechou contigo lá dentro'); if (R.mexe(dt)) { m.semMarca(); return false; }
    const kz = `Foge por baixo da grade · ${fmtKz(Math.round(R.kz))}`; if (kz !== tx) m.obj(tx = kz); marca(m, s, saida); const [x, z] = daqui(s, p.pos); if (n.livre()) for (const v of R.V) { if (m.d.val >> v.i & 1) continue; const d = hypot(v.de[0] - x, v.de[1] - z); if (d < 1 && n.accao('as:val' + v.k, v.nome, { d: d - 5 })) { R.tira({ p: v.m.position.clone(), kz: v.kz, coisa: v.m, feito: () => { m.d.val |= 1 << v.i; if (v.diz) m.junto(m.fala('Tu', v.diz)); } }); break; } } if (!perto && z > 3.2) { perto = 1; m.junto(grita([[LUE, 'Atira-te! Por baixo!']])); } return z > 9.15 && abs(x) < 1.5;
  }).finally(() => { fugiu = 1; g.hud.timer(); }); m.semMarca(); m.obj(''); await porBaixo(m, s, lue, [], ['Vai! Leva o kumbu às vizinhas!', m.escolheu('par') === 'amor' ? 'E vem buscar-me, ouviste? Prometeste-me um gelado.' : 'E vem buscar-me, ouviste?']);
  g.fade(1); await m.dorme(0.6); lue.aposPose = null; p.b.root.visible = true; p.preso = false; b.normal(); const sc = K.saco; semAlca(sc); sc.removeFromParent(); K.R = null; naRua(m); g.fade(0); await m.dorme(0.3);
}
// A porta do banco, por fora: o saco às costas, o carro onde ficou e o Dedé à espera na mala aberta
function naRua(m) {
  const K = cena(m), p = m.p; paraRua(m, FORA, OESTE); p.preso = false; p.b.root.visible = true; const v = carro(m, RUA); v.ctl.hand = 1; m.g.traffic.desocupa(-333.7, 160, 26); if (K.dd && !K.dd.gone) m.some(K.dd); K.dd = null; const s = v.world(V(1.25, 0, -v.S.L / 2 + 0.25), V()); dede(m, { x: s.x, z: s.z, yaw: atan2(FORA.x - s.x, FORA.z - s.z) }); if (bruta(m)) { K.m2 = mascarado(m, K.dd, mascara(m.g, ...CARAS[1])); if (!K.m1?.parent) K.m1 = mascarado(m, p, mascara(m.g, ...CARAS[0])); } K.saco ||= m.coisa(SACO, 0, 0, 0); K.saco.scale.setScalar(0.86 + 0.3 * min(1, (m.d.kz || 0) / 7000)); m.g.scene.add(K.saco); K.saco.visible = true; m.leva(K.saco, 'costas'); p.carga = 0.86; m.noFim(() => { p.carga = 0; });
}

// ---------- 8. O motor a trabalhar ----------
async function motor(m) {
  const K = cena(m), { g, p } = m, v = carro(m), dd = dede(m); sossego(m, v.pos, 9); v.asp?.abre?.('mala', 40, 1); m.junto(m.fala(DED, 'Mete aqui! Depressa!')); let si = 0; const calar = { on: 1 }; m.junto(m.espera(() => { if (!calar.on) return true; if (g.time > si) { si = g.time + 1.15; g.audio.fundo?.('r_sirene', 0.1 + 0.05 * calar.on, 1.3); } return false; }));
  await m.guarda(v, { texto: 'Guardar o saco na mala', txt: 'Guarda o saco na mala do carro', r: 1.8, alt: 1.2 }); p.carga = 0; m.mod.esc.saque = m.d.kz || 0; m.mod.esc.kix = 1; comDede(m); await m.entra(v, 'Entra no carro'); K.semCara = 1; for (const o of [K.m1, K.m2]) o?.removeFromParent(); m.n.m.frota?.semCartao?.(); g.traffic.desocupa(-333.7, 160, 26); await m.dorme(0.5); const h = v.S.H || 1.5; p.preso = true; m.noFim(() => { p.preso = false; });
  await m.cena([{ de: [-0.35, h * 0.86, v.S.L / 2 + 1.0], ate: [-0.2, h * 0.86, v.S.L / 2 + 0.8], olha: [0, h * 0.7, 0], seg: 4, fov: 38, fala: [DED, 'E a Lueji?'] }, { de: [1.0, h * 0.88, v.S.L / 2 + 0.4], olha: [0.3, h * 0.72, 0], seg: 4, fov: 36, fala: ['Tu', 'Vamos buscá-la. Prometi.'] }, { de: [-3.4, 1.5, v.S.L / 2 + 2.6], ate: [-3.0, 1.35, v.S.L / 2 + 2.2], olha: [0, 0.8, 0], seg: 4, fov: 46, fala: [DED, 'Então pisa fundo, que eles vêm aí!'] }], { base: v }); p.preso = false; calar.on = 0;
}

// ---------- Os recomeços: tudo no sítio, sem repetir o que já se viu ----------
const naOficina = async m => { dia(m); m.poeJogador(27.3, 163.4, LESTE); carro(m); mala(m); if (!bruta(m)) { m.d.farda = 1; encomendaFardas(m); await veste(m); } dede(m, { x: 28.9, z: 163.6, yaw: OESTE }); };
const aPorta = async m => { dia(m); const v = carro(m, RUA); mala(m); if (!bruta(m)) { m.d.farda = 1; await veste(m); } const a = v.world(V(-1.6, 0, -v.S.L / 2 - 0.6), V()); m.poeJogador(a.x, a.z, PI); const d = v.world(V(1.4, 0, -v.S.L / 2 - 0.7), V()); dede(m, { x: d.x, z: d.z, yaw: OESTE }); };
export const passos = [
  { nome: 'Hoje é o dia', faz: hoje },
  { nome: 'A caminho da Marginal', prepara: naOficina, faz: viagem },
  { nome: 'À porta do banco', prepara: aPorta, faz: porta },
  { nome: 'Do lado de lá do balcão', prepara: async m => { cena(m).cara2 = 1; const s = await noBanco(m, 3, { x: 0.2, z: 7.7, yaw: SUL, cam: SUL }); dedeDentro(m, s, 1.4, 7.6, SUL, true); }, faz: balcao },
  { nome: 'O cofre', prepara: async m => { const K = cena(m); K.cara2 = 1; m.d.gav = 15; m.d.chave = 1; const s = await noBanco(m, 4, { x: 0.6, z: -3.7, yaw: 2.6, cam: 2.6 }); dedeDentro(m, s, ...VOLTA_DD.map((q, i) => q - (i ? 0 : 0.8)), 2.3, !bruta(m)); if (bruta(m)) { const q = s.mundo(MALA[0], 0, MALA[1]); K.mb = malaAberta(m.g); K.mb.position.copy(q); K.mb.rotation.y = SUL; K.mb.abre(1); m.g.scene.add(K.mb); m.noFim(() => K.mb.removeFromParent()); const o = berbequim(m.g); o.position.copy(s.mundo(2.12, 1.12, -4.98)); m.g.scene.add(o); K.C = new Broca(m, K.R, o, V(q.x - 0.17, q.y + 0.09, q.z - 0.02)); K.C.e = 'feito'; } else testas(m); }, faz: cofre },
  { nome: 'A casa-forte', prepara: async m => { cena(m).cara2 = 1; m.d.gav = 15; m.d.chave = 1; const s = await noBanco(m, 5, { x: 1.5, z: -4.4, yaw: SUL, cam: SUL }); dedeDentro(m, s, ...VOLTA_DD, OESTE, true); if (!bruta(m)) testas(m); }, faz: forte },
  { nome: 'A grade', prepara: async m => { cena(m).cara2 = 1; m.d.gav = 15; m.d.mac = 63; m.d.kix = m.d.chave = 1; m.d.kz = max(m.d.kz || 0, 4700); m.d.val = 0; const s = await noBanco(m, 6, { x: -2.4, z: -9.4, yaw: 0.6, cam: 0.6 }); dedeDentro(m, s, ...VOLTA_DD, OESTE, true); if (!bruta(m)) testas(m); }, faz: grade },
  { nome: 'O motor a trabalhar', prepara: async m => { dia(m); m.d.kix = 1; m.d.kz ||= 4700; if (!bruta(m)) { m.d.farda = 1; await veste(m); } naRua(m); }, faz: motor },
];
